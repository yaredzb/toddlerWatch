#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
ToddlerWatch gateway node (ROS 1: Melodic with Python 2.7, or Noetic with Python 3).

Connects the ToddlerWatch app to a Gazebo Classic simulation through rosbridge.
The app only sees JSON inside std_msgs/String on four topics (see docs/SIMULATION.md):

  /toddlerwatch/status          gateway -> app   about once a second, also the heartbeat
  /toddlerwatch/events          gateway -> app   one message per event
  /toddlerwatch/command         app -> gateway   commands from the caregiver
  /toddlerwatch/command_result  gateway -> app   one reply per command id

In simulation the "detector" is Gazebo itself: the node reads the true poses of the
child and hazard models from /gazebo/model_states. On the real robot, replace
on_model_states() with the output of the vision model and keep everything else.
"""
from __future__ import division, print_function

import base64
import json
import math
import threading
import time

import rospy
from gazebo_msgs.msg import ModelStates
from geometry_msgs.msg import Twist
from sensor_msgs.msg import BatteryState, CompressedImage
from std_msgs.msg import String

PROTOCOL_VERSION = 1

# Direction from the app -> (linear.x, linear.y, angular.z) as multiples of the speeds.
# A hexapod can step sideways, so left and right are strafes.
DIRECTIONS = {
    'forward': (1, 0, 0),
    'backward': (-1, 0, 0),
    'left': (0, 1, 0),
    'right': (0, -1, 0),
    'turn_left': (0, 0, 1),
    'turn_right': (0, 0, -1),
}


def yaw_of(q):
    return math.atan2(2.0 * (q.w * q.z + q.x * q.y), 1.0 - 2.0 * (q.y * q.y + q.z * q.z))


def pretty(name):
    return name.replace('_', ' ').strip().capitalize()


class Gateway(object):
    def __init__(self):
        p = rospy.get_param
        self.robot_name = p('~robot_name', 'JetHexa')
        self.child_name = p('~child_name', 'Mia')
        self.child_age = p('~child_age_label', '')
        self.room = p('~room', 'Playroom')
        self.robot_model = p('~robot_model', 'jethexa')
        self.child_model = p('~child_model', 'toddler')
        self.hazard_models = list(p('~hazard_models', []))
        self.zones = list(p('~zones', []))
        self.camera_topic = p('~camera_topic', '/camera/rgb/image_raw/compressed')
        self.resolution = p('~camera_resolution', '')
        self.view_range = float(p('~view_range', 3.0))
        self.view_fov = math.radians(float(p('~view_fov_deg', 120.0)))
        self.searching_for = float(p('~searching_seconds', 5.0))
        self.hazard_distance = float(p('~hazard_distance', 0.6))
        self.hazard_cooldown = float(p('~hazard_cooldown', 60.0))
        self.linear_speed = float(p('~linear_speed', 0.15))
        self.angular_speed = float(p('~angular_speed', 0.6))
        self.move_duration = float(p('~move_duration', 0.5))
        status_rate = float(p('~status_rate', 1.0))

        self.lock = threading.Lock()
        self.monitoring = 'active'
        self.activity = 'patrolling'
        self.robot_pose = None  # (x, y, yaw)
        self.child_pose = None  # (x, y)
        self.hazards = {}  # name -> (x, y)
        self.last_seen = None  # wall time the child was last in view
        self.last_hazard_alert = {}  # name -> wall time
        self.last_frame = None  # CompressedImage
        self.last_frame_at = 0.0
        self.battery = None  # (level 0..1, charging)
        self.sim_battery = 0.92
        self.stop_timer = None

        self.status_pub = rospy.Publisher('/toddlerwatch/status', String, queue_size=1)
        self.events_pub = rospy.Publisher('/toddlerwatch/events', String, queue_size=10)
        self.result_pub = rospy.Publisher('/toddlerwatch/command_result', String, queue_size=10)
        self.behaviour_pub = rospy.Publisher('/toddlerwatch/behaviour', String, queue_size=1, latch=True)
        self.cmd_pub = rospy.Publisher(p('~cmd_vel_topic', '/cmd_vel'), Twist, queue_size=1)

        rospy.Subscriber('/toddlerwatch/command', String, self.on_command, queue_size=10)
        rospy.Subscriber('/gazebo/model_states', ModelStates, self.on_model_states, queue_size=1)
        rospy.Subscriber(self.camera_topic, CompressedImage, self.on_frame, queue_size=1, buff_size=2 ** 24)
        battery_topic = p('~battery_topic', '')
        if battery_topic:
            rospy.Subscriber(battery_topic, BatteryState, self.on_battery, queue_size=1)

        rospy.Timer(rospy.Duration(1.0 / status_rate), self.publish_status)
        self.behaviour_pub.publish(String(data=self.activity))
        rospy.loginfo('ToddlerWatch gateway ready. Child model "%s", robot model "%s", camera %s',
                      self.child_model, self.robot_model, self.camera_topic)

    # Inputs

    def on_model_states(self, msg):
        with self.lock:
            for name, pose in zip(msg.name, msg.pose):
                if name == self.robot_model:
                    self.robot_pose = (pose.position.x, pose.position.y, yaw_of(pose.orientation))
                elif name == self.child_model:
                    self.child_pose = (pose.position.x, pose.position.y)
                elif name in self.hazard_models:
                    self.hazards[name] = (pose.position.x, pose.position.y)
        self.check_hazards()

    def on_frame(self, msg):
        with self.lock:
            self.last_frame = msg
            self.last_frame_at = time.time()

    def on_battery(self, msg):
        level = msg.percentage if msg.percentage <= 1.0 else msg.percentage / 100.0
        charging = msg.power_supply_status == BatteryState.POWER_SUPPLY_STATUS_CHARGING
        with self.lock:
            self.battery = (max(0.0, min(1.0, level)), charging)

    # Perception (simulated with true poses)

    def child_in_view(self):
        if not self.robot_pose or not self.child_pose:
            return False, None
        rx, ry, yaw = self.robot_pose
        dx, dy = self.child_pose[0] - rx, self.child_pose[1] - ry
        distance = math.hypot(dx, dy)
        bearing = math.atan2(dy, dx) - yaw
        bearing = math.atan2(math.sin(bearing), math.cos(bearing))
        return distance <= self.view_range and abs(bearing) <= self.view_fov / 2.0, distance

    def zone_of(self, xy):
        if not xy:
            return ''
        for zone in self.zones:
            if zone['x_min'] <= xy[0] <= zone['x_max'] and zone['y_min'] <= xy[1] <= zone['y_max']:
                return zone['name']
        return ''

    def check_hazards(self):
        now = time.time()
        with self.lock:
            if self.monitoring != 'active' or not self.child_pose:
                return
            near = []
            for name, (hx, hy) in self.hazards.items():
                distance = math.hypot(self.child_pose[0] - hx, self.child_pose[1] - hy)
                if distance <= self.hazard_distance and now - self.last_hazard_alert.get(name, 0) > self.hazard_cooldown:
                    self.last_hazard_alert[name] = now
                    near.append((name, distance))
            location = self.zone_of(self.child_pose)
        for name, distance in near:
            label = pretty(name)
            self.publish_event({
                'id': 'evt-{}-{}'.format(name, int(now)),
                'category': 'hazard',
                'severity': 'high',
                'title': '{} within reach'.format(label),
                'child_action': 'Close to the {}'.format(label.lower()),
                'location': location,
                'context': '{} is {:.1f} m from the {}.'.format(self.child_name, distance, label.lower()),
                'recommendation': 'Go to the {} and move the {} out of reach.'.format(self.room.lower(), label.lower()),
                'robot_response': 'Alerted the caregiver.',
                'confidence': 0.9,
            }, with_frame=True)

    # Status

    def publish_status(self, _event=None):
        now = time.time()
        with self.lock:
            in_view, _distance = self.child_in_view()
            if in_view:
                self.last_seen = now
            if in_view:
                tracking = 'tracking'
            elif self.last_seen and now - self.last_seen <= self.searching_for:
                tracking = 'searching'
            else:
                tracking = 'lost'
            camera_live = self.last_frame is not None and now - self.last_frame_at < 3.0
            if self.battery:
                level, charging = self.battery
            else:
                self.sim_battery = max(0.05, self.sim_battery - 0.00002)
                level, charging = self.sim_battery, False
            status = {
                'version': PROTOCOL_VERSION,
                'monitoring': self.monitoring,
                'child': {'name': self.child_name, 'age_label': self.child_age},
                'room': self.room,
                'tracking': {
                    'status': tracking,
                    'confidence': 0.95 if in_view else None,
                    'location': self.zone_of(self.child_pose) if in_view else '',
                },
                'robot': {
                    'name': self.robot_name,
                    'online': self.robot_pose is not None,
                    'activity': self.activity,
                    'battery': {'level': round(level, 3), 'charging': charging},
                    'signal': 'strong',
                    'camera': 'ok' if camera_live else 'unavailable',
                },
                'camera': {
                    'state': 'live' if camera_live else 'unavailable',
                    'frame_topic': self.camera_topic if camera_live else None,
                    'resolution': self.resolution,
                    'tracking_box': None,
                    'hazard_boxes': [],
                },
            }
        self.status_pub.publish(String(data=json.dumps(status)))

    def publish_event(self, event, with_frame=False):
        if with_frame:
            with self.lock:
                frame = self.last_frame
            if frame is not None:
                event['image_base64'] = base64.b64encode(bytes(frame.data)).decode('ascii')
        event.setdefault('occurred_at', time.time())
        self.events_pub.publish(String(data=json.dumps(event)))

    # Commands

    def on_command(self, msg):
        try:
            command = json.loads(msg.data)
            command_id = command['id']
        except (ValueError, KeyError, TypeError):
            rospy.logwarn('Ignoring malformed command: %s', msg.data)
            return
        try:
            error = self.handle(command)
        except Exception as exc:  # report, never crash the gateway
            rospy.logerr('Command %s failed: %s', command.get('type'), exc)
            error = 'The gateway could not run this command.'
        reply = {'id': command_id, 'status': 'failed' if error else 'confirmed'}
        if error:
            reply['reason'] = error
        self.result_pub.publish(String(data=json.dumps(reply)))

    def handle(self, command):
        kind = command.get('type')
        if kind == 'emergency_stop':
            self.drive(0, 0, 0)
            self.set_activity('stopped')
        elif kind == 'move':
            factors = DIRECTIONS.get(command.get('direction'))
            if not factors:
                return 'Unknown direction.'
            self.set_activity('manual')
            self.drive(factors[0] * self.linear_speed, factors[1] * self.linear_speed, factors[2] * self.angular_speed)
        elif kind == 'follow_child':
            self.set_activity('following')
        elif kind == 'return_to_patrol':
            self.set_activity('patrolling')
        elif kind == 'posture':
            self.drive(0, 0, 0)
            self.set_activity('idle')
        elif kind == 'set_monitoring':
            state = command.get('state')
            if state not in ('active', 'paused'):
                return 'Unknown monitoring state.'
            with self.lock:
                self.monitoring = state
            self.set_activity('idle' if state == 'paused' else 'patrolling')
        elif kind == 'acknowledge':
            pass  # The app keeps the acknowledged state; log or store it here if needed.
        elif kind == 'capture_snapshot':
            with self.lock:
                has_frame = self.last_frame is not None
                location = self.zone_of(self.child_pose)
            if not has_frame:
                return 'No camera frame yet.'
            now = time.time()
            self.publish_event({
                'id': 'snap-{}'.format(int(now * 1000)),
                'category': 'snapshot',
                'severity': 'info',
                'title': 'Snapshot saved',
                'location': location,
            }, with_frame=True)
        else:
            return 'Unknown command.'
        return None

    def set_activity(self, activity):
        with self.lock:
            self.activity = activity
        # Behaviour nodes (follow, patrol) can listen here and act on the robot.
        self.behaviour_pub.publish(String(data=activity))

    def drive(self, vx, vy, wz):
        """Short velocity pulse. The app repeats move commands while a button is held."""
        twist = Twist()
        twist.linear.x, twist.linear.y, twist.angular.z = vx, vy, wz
        self.cmd_pub.publish(twist)
        if self.stop_timer:
            self.stop_timer.shutdown()
            self.stop_timer = None
        if vx or vy or wz:
            self.stop_timer = rospy.Timer(rospy.Duration(self.move_duration), lambda _e: self.cmd_pub.publish(Twist()), oneshot=True)


if __name__ == '__main__':
    rospy.init_node('toddlerwatch_gateway')
    Gateway()
    rospy.spin()
