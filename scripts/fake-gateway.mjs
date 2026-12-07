#!/usr/bin/env node
/**
 * A stand-in for rosbridge plus the ToddlerWatch gateway node, for testing the app
 * without ROS or Gazebo. Speaks the same rosbridge JSON and the same topics.
 *
 * Usage:  node scripts/fake-gateway.mjs [port]      (default 9090)
 *
 * Then open the app with Settings → Developer → Data source set to Auto or Simulation.
 * Type in this terminal to drive the scene:
 *   h  child near the cleaning spray (hazard alert)
 *   l  child out of view (searching, then lost)
 *   t  child back in view
 *   c  camera off / on
 *   q  quit
 * Test scripts can press the same keys by publishing {"type":"debug_key","key":"h"}
 * on /toddlerwatch/command.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { WebSocketServer } from 'ws';

const port = Number(process.argv[2] ?? 9090);
const FRAME_TOPIC = '/camera/rgb/image_raw/compressed';
const frames = ['live-playing.jpg', 'hazard-cleaner.jpg'].map((f) =>
  readFileSync(resolve('src/mocks/images', f)).toString('base64'),
);

const scene = { inView: true, lostAt: 0, cameraOn: true, hazard: false, monitoring: 'active', activity: 'patrolling' };
const clients = new Map(); // socket -> Map(topic -> subscription id)

const wss = new WebSocketServer({ port });
console.log(`Fake gateway on ws://localhost:${port}. Keys: h hazard, l lose child, t track child, c camera, q quit.`);

wss.on('connection', (socket) => {
  console.log('app connected');
  clients.set(socket, new Map());
  socket.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(String(raw));
    } catch {
      return;
    }
    if (msg.op === 'subscribe') clients.get(socket).set(msg.topic, msg.id);
    if (msg.op === 'unsubscribe') clients.get(socket).delete(msg.topic);
    if (msg.op === 'publish' && msg.topic === '/toddlerwatch/command') onCommand(JSON.parse(msg.msg.data));
  });
  socket.on('close', () => {
    clients.delete(socket);
    console.log('app disconnected');
  });
});

function publish(topic, msg) {
  for (const [socket, subs] of clients) {
    if (subs.has(topic)) socket.send(JSON.stringify({ op: 'publish', topic, msg }));
  }
}
const publishJson = (topic, value) => publish(topic, { data: JSON.stringify(value) });

function tracking() {
  if (scene.inView) return 'tracking';
  return Date.now() - scene.lostAt < 5000 ? 'searching' : 'lost';
}

function status() {
  const status = tracking();
  publishJson('/toddlerwatch/status', {
    version: 1,
    monitoring: scene.monitoring,
    child: { name: 'Mia', age_label: '2 yrs' },
    room: 'Playroom (simulated)',
    tracking: { status, confidence: status === 'tracking' ? 0.93 : null, location: scene.hazard ? 'By the shelves' : 'Rug, centre' },
    robot: { name: 'JetHexa', online: true, activity: scene.activity, battery: { level: 0.81, charging: false }, signal: 'strong', camera: scene.cameraOn ? 'ok' : 'unavailable' },
    camera: {
      state: scene.cameraOn ? 'live' : 'unavailable',
      frame_topic: scene.cameraOn ? FRAME_TOPIC : null,
      resolution: '640x480',
      latency_ms: 40,
      tracking_box: status === 'tracking' ? (scene.hazard ? { label: 'Mia', x: 0.15, y: 0.28, width: 0.495, height: 0.52 } : { label: 'Mia', x: 0.3, y: 0.3, width: 0.35, height: 0.5 }) : null,
      hazard_boxes: scene.hazard ? [{ label: 'Cleaning spray', x: 0.7, y: 0.47, width: 0.105, height: 0.345 }] : [],
    },
  });
}

function frame() {
  if (scene.cameraOn) publish(FRAME_TOPIC, { format: 'jpeg', data: frames[scene.hazard ? 1 : 0] });
}

function event(extra) {
  publishJson('/toddlerwatch/events', { occurred_at: Date.now() / 1000, image_base64: frames[scene.hazard ? 1 : 0], ...extra });
}

function onCommand(cmd) {
  // Lets test scripts press the same keys over the socket.
  if (cmd.type === 'debug_key') return onKey(cmd.key);
  console.log('command', cmd.type, cmd.direction ?? cmd.state ?? cmd.event_id ?? '');
  const activity = { move: 'manual', follow_child: 'following', return_to_patrol: 'patrolling', emergency_stop: 'stopped', posture: 'idle' }[cmd.type];
  if (activity) scene.activity = activity;
  if (cmd.type === 'set_monitoring') {
    scene.monitoring = cmd.state;
    scene.activity = cmd.state === 'paused' ? 'idle' : 'patrolling';
  }
  if (cmd.type === 'acknowledge') scene.hazard = false;
  if (cmd.type === 'capture_snapshot') {
    event({ id: `snap-${Date.now()}`, category: 'snapshot', severity: 'info', title: 'Snapshot saved' });
  }
  setTimeout(() => publishJson('/toddlerwatch/command_result', { id: cmd.id, status: 'confirmed' }), 150);
  status();
}

setInterval(status, 1000);
setInterval(frame, 400);

if (process.stdin.isTTY) process.stdin.setRawMode(true);
process.stdin.on('data', (key) => onKey(String(key)));

function onKey(key) {
  switch (key) {
    case 'h':
      scene.hazard = true;
      scene.inView = true;
      event({
        id: `evt-cleaning_spray-${Date.now()}`,
        category: 'hazard',
        severity: 'high',
        title: 'Cleaning spray within reach',
        child_action: 'Reaching for the bottle',
        location: 'By the shelves',
        context: 'Mia is 0.4 m from the cleaning spray.',
        recommendation: 'Go to the playroom and move the cleaning spray out of reach.',
        robot_response: 'Alerted the caregiver.',
        confidence: 0.9,
        boxes: [
          { label: 'Mia', kind: 'child', x: 0.15, y: 0.28, width: 0.495, height: 0.52 },
          { label: 'Cleaning spray', x: 0.7, y: 0.47, width: 0.105, height: 0.345 },
        ],
      });
      console.log('hazard alert sent');
      break;
    case 'l':
      scene.inView = false;
      scene.lostAt = Date.now();
      console.log('child out of view');
      break;
    case 't':
      scene.inView = true;
      console.log('child in view');
      break;
    case 'c':
      scene.cameraOn = !scene.cameraOn;
      console.log(`camera ${scene.cameraOn ? 'on' : 'off'}`);
      break;
    case 'q':
    case '\u0003':
      process.exit(0);
  }
  status();
}
