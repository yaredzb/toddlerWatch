# Connecting the app to the Gazebo simulation

The app can show three sources of data. You pick one in **Settings → Developer → Data source**.

| Mode | What the app shows |
| --- | --- |
| **Auto** (default) | Demo data until the gateway sends its first status, then the simulation. It does not switch back to demo data by itself. If the simulation stops, the app shows "Monitoring unavailable". |
| **Simulation** | Always the gateway. Shows a lost connection when the gateway is not running. |
| **Demo** | The built-in demo scenarios. Nothing connects. Picking a demo scenario also selects this mode. |

The demo backend is not removed. Both sources sit behind the same service interfaces (`src/services/types.ts`), so the screens do not know which one is active.

## How it fits together

```
Gazebo Classic ──/gazebo/model_states, camera──►  toddlerwatch_gateway (ROS 1 node)
       ▲                                               │  JSON in std_msgs/String
       └──────────── /cmd_vel ◄────────────────────────┤
                                                       ▼
                                          rosbridge_server (WebSocket :9090)
                                                       ▲
                                                       │  rosbridge JSON
                                                ToddlerWatch app
```

- The app never uses ROS message types except `std_msgs/String` and the camera's `sensor_msgs/CompressedImage`. It needs no ROS install and no native module.
- The JetHexa only supports ROS 1, so the gateway is a ROS 1 node. It runs on Melodic (Python 2.7) and Noetic (Python 3).
- The same contract works for the real robot later: only the source of detections changes (the vision model in place of Gazebo poses).

## Setup on the simulation computer (ROS 1)

1. Install rosbridge:

   ```bash
   sudo apt install ros-$ROS_DISTRO-rosbridge-server
   ```

2. Copy `sim/ros1/toddlerwatch_gateway` from this repository into your catkin workspace and build it:

   ```bash
   cp -r sim/ros1/toddlerwatch_gateway ~/catkin_ws/src/
   chmod +x ~/catkin_ws/src/toddlerwatch_gateway/scripts/gateway_node.py
   cd ~/catkin_ws && catkin_make && source devel/setup.bash
   ```

3. Edit `config/gateway.yaml` to match your world. Get the model names with:

   ```bash
   rostopic echo -n 1 /gazebo/model_states/name
   ```

   The important settings are `robot_model`, `child_model`, `hazard_models`, `camera_topic` and `cmd_vel_topic`.

4. Start Gazebo as usual, then in a second terminal:

   ```bash
   roslaunch toddlerwatch_gateway gateway.launch
   ```

   This starts rosbridge on port 9090 and the gateway node.

5. Find the computer's IP address on the Wi-Fi network (`hostname -I`).

## Setup on the app side

- **Web, on the same computer:** run `npx expo start --web`. The app looks for rosbridge on the same host as the page, so it connects with no settings.
- **Phone with Expo Go or a development build:** the app looks for rosbridge on the computer that runs the Expo dev server. If the simulation runs on another computer, open **Data source** and enter `ws://<simulation-ip>:9090`, or set it before starting:

  ```bash
  # .env in the project root
  EXPO_PUBLIC_ROSBRIDGE_URL=ws://192.168.1.20:9090
  EXPO_PUBLIC_DATA_SOURCE=auto
  ```

- The phone and the simulation computer must be on the same network, and port 9090 must not be blocked by a firewall.

## Testing without ROS

`scripts/fake-gateway.mjs` acts like rosbridge plus the gateway, with the same topics and messages:

```bash
node scripts/fake-gateway.mjs
```

Press `h` for a hazard alert, `l` to lose the child, `t` to find the child again, `c` to turn the camera off or on. Use this to check the app before the simulation is ready.

## Message contract (protocol version 1)

All four topics are `std_msgs/String`, and `data` holds one JSON object.

### `/toddlerwatch/status` (gateway → app, about 1 per second)

This is also the heartbeat. If the app receives nothing for 15 seconds, it shows the data as unavailable. The app records when the message arrived, so the clocks of the two computers do not need to match (simulation time is fine).

```json
{
  "version": 1,
  "monitoring": "active",
  "child": { "name": "Mia", "age_label": "2 yrs" },
  "room": "Playroom",
  "tracking": { "status": "tracking", "confidence": 0.95, "location": "By the shelves" },
  "robot": {
    "name": "JetHexa", "online": true, "activity": "patrolling",
    "battery": { "level": 0.81, "charging": false },
    "signal": "strong", "camera": "ok"
  },
  "camera": {
    "state": "live",
    "frame_topic": "/camera/rgb/image_raw/compressed",
    "resolution": "640x480",
    "latency_ms": 40,
    "tracking_box": { "label": "Mia", "x": 0.15, "y": 0.28, "width": 0.5, "height": 0.52 },
    "hazard_boxes": [{ "label": "Cleaning spray", "x": 0.7, "y": 0.47, "width": 0.1, "height": 0.35 }]
  }
}
```

| Field | Values |
| --- | --- |
| `monitoring` | `active`, `paused` |
| `tracking.status` | `tracking`, `searching`, `lost` |
| `robot.activity` | `patrolling`, `following`, `idle`, `manual`, `returning`, `stopped` |
| `robot.signal` | `strong`, `fair`, `weak` |
| `camera.state` | `live`, `unavailable` |
| boxes | `x`, `y`, `width`, `height` from 0 to 1, relative to the image, origin top left |

Missing or invalid fields fall back to the cautious value (for example tracking `lost`, camera `unavailable`). The app subscribes to `frame_topic` itself, at most 2.5 frames per second.

### `/toddlerwatch/events` (gateway → app, one per event)

```json
{
  "id": "evt-cleaning_spray-1765112345",
  "category": "hazard",
  "severity": "high",
  "title": "Cleaning spray within reach",
  "occurred_at": 1765112345.2,
  "child_action": "Close to the cleaning spray",
  "location": "By the shelves",
  "context": "Mia is 0.4 m from the cleaning spray.",
  "recommendation": "Go to the playroom and move the cleaning spray out of reach.",
  "robot_response": "Alerted the caregiver.",
  "confidence": 0.9,
  "image_base64": "<JPEG as base64>",
  "boxes": []
}
```

`category` is `hazard`, `risky_action`, `tracking`, `robot` or `snapshot`. `severity` is `high`, `medium`, `low` or `info`. High and medium events that are not acknowledged drive the "Check on Mia now" headline. Sending an event again with the same `id` replaces it.

### `/toddlerwatch/command` (app → gateway)

Every command has a unique `id` and a `type`:

| `type` | Extra fields |
| --- | --- |
| `move` | `direction`: `forward`, `backward`, `left`, `right`, `turn_left`, `turn_right`. Repeated every 450 ms while the button is held. |
| `posture` | `posture`: `stand`, `sit` |
| `follow_child`, `return_to_patrol` | none |
| `emergency_stop` | none. Stop the robot first, then reply. |
| `capture_snapshot` | none. Reply, then publish a `snapshot` event with the image. |
| `set_monitoring` | `state`: `active`, `paused` |
| `acknowledge` | `event_id` |

### `/toddlerwatch/command_result` (gateway → app)

```json
{ "id": "cmd-1765112345000-3", "status": "confirmed" }
{ "id": "cmd-1765112345000-4", "status": "failed", "reason": "No camera frame yet." }
```

Reply within 4 seconds. After that the app tells the caregiver the result is unknown ("unconfirmed"). It never says a command worked without this reply.

## What the reference gateway does, and what is left to do

Done in `gateway_node.py`:

- Child "in view" when within `view_range` and inside the camera's field of view, then searching for a few seconds, then lost.
- Hazard alert when the child comes within `hazard_distance` of a hazard model, with the latest camera frame attached.
- Manual drive on `cmd_vel` (short pulses), emergency stop, pause and resume, snapshots.
- Battery from a `BatteryState` topic, or a slow simulated drain.

Left for the team:

- **Follow and patrol behaviour.** The gateway publishes the chosen activity on `/toddlerwatch/behaviour`. A behaviour node should listen there and move the robot.
- **Boxes on the camera image.** `tracking_box` and `hazard_boxes` are empty because projecting Gazebo poses into the image needs the camera model. The real vision model will provide them.
- **Posture.** Accepted and confirmed, but not sent to the robot yet.
- **Real robot.** Replace `on_model_states()` with the vision model's detections. Everything the app sees stays the same.
