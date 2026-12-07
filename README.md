# ToddlerWatch

Caregiver app for the *Autonomous Intelligent Toddler Monitoring and Interactive System* (JetHexa robot + computer vision). Built with Expo SDK 54, Expo Router and TypeScript.

The app runs on a **demo backend** with built-in scenarios, and can also connect to the **Gazebo simulation** (or later the robot) through rosbridge. Switch in **Settings → Developer → Data source**. Supabase and push notifications are not connected yet.

## Run

```powershell
npm ci
npm start          # then press w for web, a for Android, i for iOS
```

Demo sign-in: any email and a password of 6 or more characters.

Switch demo situations (hazard, tracking lost, connection lost, camera down, paused, low battery, failing commands, empty history, slow start) in **Settings → Developer → Demo scenario**. The Developer section only appears in development builds.

## Simulation

`docs/SIMULATION.md` explains how to connect the app to Gazebo: the ROS 1 gateway node in `sim/ros1/toddlerwatch_gateway`, the message contract, and the Auto, Simulation and Demo modes. To try the app without ROS:

```powershell
node scripts/fake-gateway.mjs
```

## Check

```powershell
npm run typecheck
npm run lint
npm test
```

120 tests in 19 suites: domain logic, the demo backend and scenarios, the simulation protocol, backend and source switch, design components, feature components, and the Live and alert detail screens. Component and screen tests use React Native Testing Library and query by accessible role and name.

## Screenshots and report

`docs/TECHNICAL_REPORT.md` describes stage 1 (GP1) and the work planned for GP2. Its figures are in `docs/screenshots`. To capture them again, start the web server (`npx expo start --web --port 8081`) and run:

```powershell
node scripts/capture-screenshots.mjs
```

## System architecture

```
JetHexa (Jetson, ROS 1) ──ROS──► Vision PC: rosbridge, vision + risk model, gateway service
                                     │  events, snapshots, heartbeat ──► Supabase (Auth, Postgres, Storage, Realtime)
                                     │  live video (LAN)                         │
                                     └◄── commands, Stop (LAN) ──── ToddlerWatch app ◄┘
```

- The app never talks ROS. A gateway service on the vision PC owns robot and AI integration.
- Live video stays on the home network. Only alert snapshots go to Supabase.
- Stop goes directly to the gateway over the LAN and is always attempted.
- The gateway sends a heartbeat. The app treats data older than 15 s as unavailable.

## Supervision status

`src/domain/supervision.ts` turns everything the app knows into one headline. There is no "safe" state:

| State | Meaning |
| --- | --- |
| Watching | Child tracked, data fresh, no open alerts |
| Attention | Unacknowledged medium/high alert in the last 30 min |
| Uncertain | Tracking lost, searching, or camera down |
| Paused | Caregiver paused monitoring |
| Unavailable | Heartbeat stale or robot offline. Overrides everything |
| Connecting | No data yet |

## Project structure

```
src/
  app/          Routes only (Expo Router). (onboarding), (tabs), alert/[id], settings, dev
  navigation/   Root stack with auth guards, navigation theme, monitoring subscription
  design/       Tokens (colour, type, spacing, radius) and shared components
  domain/       Types and pure logic: supervision status, event grouping. Unit tested
  features/     UI by feature: monitoring, alerts, robot, onboarding, dev
  services/     Interfaces (MonitoringSource, RobotGateway, AuthService) + mock implementation
  state/        Zustand stores: session, monitoring, robot commands
  hooks/        useNow, useSupervision
  mocks/        Fixtures, demo scenarios, demo image
  utils/        Time formatting, haptics, confirm helper
  test/         Test setup, render helper, scenario fixtures
```

### Connecting the real system

1. Implement `MonitoringSource`, `RobotGateway` and `AuthService` (see `src/services/types.ts`) with Supabase and the gateway.
2. Return them from `src/services/index.ts` for a new `dataSource` value.
3. Screens and stores need no changes.

Live video (WebRTC) and notifications (`expo-notifications`) need a development build (`npx expo run:android` or `eas build --profile development`); Expo Go is not enough.

## Design

- Typeface: Atkinson Hyperlegible Next, designed for legibility.
- Warm neutral surfaces, one teal accent. Amber and red are reserved for status and safety.
- Light and dark themes follow the system, or pick one in Settings → Appearance.
- Borders separate surfaces; no drop shadows. Skeleton loaders for every loading state.

## Demo imagery

Photos in `src/mocks/images` are AI-generated stand-ins (Figma AI) for the robot camera and the JetHexa. The Live feed is simulated with slow camera drift and a moving tracking box over a still frame. Replace them with real captures once the robot is running.

## Planned next

Safety zones, two-way audio, alert settings, child profile, event filters, detailed sensor diagnostics, Supabase and gateway integration, live video, push notifications, testing on physical devices.
