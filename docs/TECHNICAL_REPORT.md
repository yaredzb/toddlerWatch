# ToddlerWatch caregiver application: stage 1 technical report

Graduation Project 1 (GP1). Status as of 7 December 2026.

## 1. Summary

ToddlerWatch is the caregiver application for the *Autonomous Intelligent Toddler Monitoring and Interactive System*. The system has three parts: a JetHexa hexapod robot with a camera, a vision computer that runs the detection and risk model, and this mobile application. The application lets a caregiver see the live camera feed, receive and review hazard alerts, follow where the child is, and control the robot.

Stage 1 covers the complete user interface and the client-side architecture. Every screen runs against a mock backend with ten demonstration scenarios, so the full caregiver experience can be shown before the robot integration exists. Stage 1 does not connect to the robot, the vision model or a cloud backend. That integration is planned for GP2 (Section 12).

The main design rule of this stage is that the application must communicate uncertainty and must never tell the caregiver that the child is safe. Section 6 describes how the supervision model enforces this rule, and Section 10 describes the tests that check it.

| Item | Stage 1 result |
| --- | --- |
| Platform | Expo SDK 54, React Native 0.81, TypeScript (strict) |
| Screens | 11 screens (4 onboarding, 4 tabs, alert detail, settings, developer tools) and 3 navigation layouts |
| Source code | 88 TypeScript files, about 5,350 lines (tests excluded) |
| Automated tests | 96 tests in 16 suites, all passing |
| Static checks | Type check, lint and `expo-doctor` (18 of 18 checks) pass with no warnings |
| Demonstration data | 10 scenarios, 6 AI-generated images |

## 2. Scope

### 2.1 In scope for stage 1

- The caregiver interface for every core function: onboarding, sign-in, consent, notification permission, home status, live view, activity history, alert detail, robot status and control, and settings.
- A design system with tokens and shared components, in light and dark appearance.
- A layered client architecture in which screens depend on service interfaces, not on a specific backend.
- Explicit loading, stale, disconnected, paused and failure states for every view that shows live data.
- Automated tests for the domain logic, the components and two complete screens.
- Documentation, an app icon and a splash screen.

### 2.2 Out of scope for stage 1

The following items were deferred by decision of the project team: safety zones, two-way audio (talk-back), alert settings, a child profile, event filters, and detailed battery and sensor diagnostics. Integration with the real robot, the vision model, cloud storage and push notifications is also out of scope. Section 12 lists all of this work for GP2.

## 3. System context

The application does not communicate with the robot operating system (ROS) directly. A gateway service on the vision computer owns the robot and AI integration and exposes a smaller interface to the application.

```
JetHexa (Jetson, ROS 1) --ROS--> Vision PC: rosbridge, vision and risk model, gateway service
                                   |  events, snapshots, heartbeat --> Supabase (Auth, Postgres, Storage, Realtime)
                                   |  live video (home network)                    |
                                   +<-- commands, Stop (home network) -- ToddlerWatch app <--+
```

*Figure 1. Planned system context. Only the application (right) is implemented in stage 1.*

Four decisions shape this design:

1. **No ROS in the application.** The gateway translates between ROS topics and application messages. The application therefore stays independent of the robot software version.
2. **Live video stays on the home network.** Only alert snapshots leave the home, and they go to cloud storage. This limits exposure of a child's video.
3. **Stop goes directly to the gateway.** The emergency stop command does not wait for the cloud path and is always attempted (Section 9).
4. **A heartbeat defines freshness.** The gateway sends a heartbeat. The application treats any data older than 15 seconds as unavailable.

## 4. Technology stack

| Concern | Choice | Version | Reason |
| --- | --- | --- | --- |
| Framework | Expo with React Native | SDK 54, RN 0.81.5, React 19.1 | One TypeScript code base for Android, iOS and web; cloud builds through EAS |
| Navigation | Expo Router | 6.0 | File-based routes, typed routes and route guards (`Stack.Protected`) |
| Language | TypeScript, strict mode | 5.9 | Compile-time checks for the domain model and service interfaces |
| State | Zustand | 5.1 | Small stores with no provider tree; easy to reset in tests |
| Images | expo-image | 3.0 | Caching and `cover` fitting for camera frames |
| Typeface | Atkinson Hyperlegible Next | 0.4 (font package) | Designed by the Braille Institute for legibility; distinct letter shapes |
| Icons | Material Community Icons | through `@expo/vector-icons` 15 | One consistent outline icon family |
| Haptics | expo-haptics | 15.0 | Tactile confirmation for commands and warnings |
| Testing | Jest with jest-expo; React Native Testing Library | 29.7; 13.3 | Unit, component and screen tests in a simulated React Native environment |

The project was checked with `expo-doctor` (18 of 18 checks pass) and every dependency was installed with `npx expo install`, which selects versions compatible with SDK 54.

## 5. Application architecture

### 5.1 Layers

The source code is organized by responsibility. Dependencies point downward only: a screen may use a feature component, but domain logic never imports a screen.

| Layer | Folder | Responsibility |
| --- | --- | --- |
| Routes | `src/app/` | Screens only. Expo Router turns each file into a route; `_layout.tsx` files define navigators |
| Navigation | `src/navigation/` | Root stack with authentication and consent guards, navigation theme, monitoring subscription |
| Design system | `src/design/` | Tokens (colour, type, spacing, radius) and 21 shared components |
| Features | `src/features/` | Feature components grouped as monitoring, alerts, robot, onboarding and developer tools |
| Domain | `src/domain/` | Types and pure functions: supervision status, event grouping, confidence bands |
| State | `src/state/` | Zustand stores: session, monitoring, robot commands, preferences |
| Services | `src/services/` | Interfaces (`MonitoringSource`, `RobotGateway`, `AuthService`) and the mock implementation |
| Mocks | `src/mocks/` | Fixtures, demonstration scenarios and demonstration images |
| Hooks and utilities | `src/hooks/`, `src/utils/` | Time-aware supervision hook, time formatting, haptics, confirmation helper |

### 5.2 Service interfaces

Screens never call a backend directly. They read from stores, and the stores call three interfaces defined in `src/services/types.ts`:

- `MonitoringSource`: `subscribe` to monitoring snapshots, `acknowledge` an alert, and `setMonitoring` to pause or resume.
- `RobotGateway`: `send` a robot command (movement, behaviour, emergency stop) and `captureSnapshot`.
- `AuthService`: `signIn` and `signOut`.

Every command returns a `CommandResult` with one of three outcomes: `confirmed`, `failed` (with a reason) or `unconfirmed` (no response before the timeout). The interface makes the third outcome explicit, because a robot that does not answer may still have received the command. The user interface treats "unconfirmed" differently from both success and failure (Section 9).

To connect the real system in GP2, the team implements these three interfaces with Supabase and the gateway and returns them from `src/services/index.ts`. The screens and stores do not change.

### 5.3 Mock backend and scenarios

`MockBackend` implements `MonitoringSource` and `RobotGateway` in memory. It sends a heartbeat every 2 seconds, answers commands after 650 ms, and simulates a timeout after 4 seconds. A scenario controls the data and the command behaviour. The ten scenarios are:

| Scenario | What it demonstrates |
| --- | --- |
| Active hazard | A high-risk alert (cleaning spray within reach) waits for acknowledgement |
| Watching | Child in view, fresh data, no open alerts |
| Tracking lost | The robot cannot see the child |
| Connection lost | No heartbeat for 3 minutes; commands time out |
| Camera unavailable | Robot online, camera stream down |
| Monitoring paused | The caregiver paused monitoring |
| Low battery | Robot battery at 12% |
| Commands rejected | Robot commands and acknowledgements fail |
| No events yet | A new session with an empty history |
| Slow start | A long delay before the first data arrives, to show loading states |

A developer screen (Settings, then Developer, then Demo scenario) switches scenarios at run time. It is shown only in development builds. A test checks that in every scenario the live camera frame matches any open alert. This prevents a demonstration in which the alert describes one scene while the live view shows another.

## 6. Supervision model

`deriveSupervision` in `src/domain/supervision.ts` reduces everything the application knows into one headline state. The state set has no "safe" value. The strongest claim the application can make is that it is watching with fresh data.

| State | Condition | Headline example |
| --- | --- | --- |
| Connecting | No data received yet | "Connecting to the playroom" |
| Unavailable | Heartbeat older than 15 s, or robot offline | "Monitoring unavailable" |
| Attention | Unacknowledged medium or high alert from the last 30 minutes | "Check on Mia now" |
| Paused | The caregiver paused monitoring | "Monitoring paused" |
| Uncertain | Tracking lost, robot searching, or camera unavailable | "Mia is out of view" |
| Watching | Child tracked, data fresh, no open alerts | "Mia is in view" |

The rules are evaluated in a fixed order:

1. Stale or offline data overrides everything else. Old data cannot support any claim about the present.
2. An open alert comes next, and it still shows while monitoring is paused. Pausing stops new alerts; it does not hide an unread hazard.
3. Paused, then the uncertain states, then watching.

When several alerts are open, the most severe one is shown first, then the most recent. Robot commands are allowed only when the data is fresh and the robot is online (`canSendCommands`). The emergency stop is the one exception.

The wording follows the same rule. Each state says what the system can and cannot see, and the degraded states tell the caregiver to check on the child directly (for example, "Alerts will not reach you. Check on Mia directly."). A test renders the status card for all ten scenarios and checks that the word "safe" never appears.

## 7. Design system

### 7.1 Principles

The visual design aims to look calm and trustworthy rather than playful. The following choices were applied across the interface:

- **Warm neutral surfaces and one accent.** The light theme uses an off-white background (`#F3F1EC`) instead of pure white, with a single teal accent (`#24595D`). Amber and red are reserved for status and safety, so they keep their meaning.
- **Borders instead of shadows.** Surfaces are separated by 1-point borders; there are no drop shadows or gradients.
- **Type carries the hierarchy.** Status is shown with a short coloured label and a large headline, not with icon tiles or tinted panels. Early versions used tinted cards with icon tiles. Project review found these looked generic, and they were removed.
- **Words, not colour alone.** Risk levels appear as text ("High risk"), not only as colour, which also serves colour-blind users.
- **Honest freshness.** Status cards show "Updated just now" or "Updated 3 min ago". An old camera frame is labelled "Last frame 3 min ago" instead of "Live".

### 7.2 Tokens

`src/design/tokens.ts` defines light and dark palettes, a type scale with ten roles (display, title, headline, body, body strong, callout, callout strong, caption, label, metric), a spacing scale, corner radii and layout limits. Content keeps a maximum width of 560 points, so the layout stays readable on tablets. Components read tokens through a theme context; no screen hard-codes a colour.

### 7.3 Components

The design system provides 21 shared components: Text, Icon, Button, IconButton, Card, ListRow and ListGroup, StatusPill, Skeleton, Screen, ScreenHeader and SectionHeader, Banner, EmptyState, Meter, TextField, Switch, Toast, Avatar, Checkbox, CoverFrame, SegmentedControl and ConfirmDialog.

Two components solve problems specific to this application:

- **CoverFrame** lays out a camera frame at its source aspect ratio and crops it with a focus point. Detection boxes are stored as normalized coordinates (0 to 1), so they stay aligned with the child or hazard at any screen size or crop.
- **ConfirmDialog** replaces the operating system and browser confirmation pop-ups with an in-app dialog. It appears as a bottom sheet on phones and as a centred dialog on wider screens. Cancel is always available, and tapping outside the dialog also cancels. Actions that stop protection (sign out, withdraw consent) use the red danger style.

### 7.4 Accessibility

- Interactive controls expose roles, names and states to screen readers (for example, the Save snapshot button reports "busy" while saving).
- Status changes use live regions, so a screen reader announces them.
- Buttons have a minimum height of 44 points.
- The simulated camera motion and the dialog animation stop when the system Reduce Motion setting is on.
- The application follows the system light or dark setting, and the caregiver can override it in Settings.

These features were checked through automated tests and manual review in the browser. A full audit with VoiceOver and TalkBack on real devices has not been done yet (Section 11).

## 8. Screens and user flows

All screenshots were taken from the web build at a phone size of 390 × 844 points with the demonstration backend. The script `scripts/capture-screenshots.mjs` reproduces them.

### 8.1 Onboarding and setup

The welcome carousel explains the product in three slides. Each slide pairs a demonstration photo with a small preview of the real interface: a live status, an alert, and an out-of-view warning. The third slide states the honesty principle directly ("Honest when it can't see"). Setup then takes three steps: sign-in, privacy consent, and notification permission. Navigation guards keep a user out of the main tabs until sign-in and consent are complete.

| ![Welcome](screenshots/01-onboarding-welcome.png) | ![Alerts slide](screenshots/02-onboarding-alerts.png) | ![Honesty slide](screenshots/03-onboarding-robot.png) |
| --- | --- | --- |
| *Figure 2. Welcome* | *Figure 3. Alerts that explain themselves* | *Figure 4. Honest when it can't see* |

| ![Sign in](screenshots/04-sign-in.png) | ![Consent](screenshots/05-consent.png) | ![Notifications](screenshots/06-notifications.png) |
| --- | --- | --- |
| *Figure 5. Sign-in (step 1 of 3)* | *Figure 6. Privacy consent (step 2 of 3)* | *Figure 7. Notification permission (step 3 of 3)* |

The consent step states what the system stores and what it does not: live video stays on the home network, one snapshot per alert is kept, and detection can be wrong. The caregiver must tick "I understand and agree" before continuing.

### 8.2 Home

Home answers one question: "Do I need to look right now?" The status card shows the supervision state, its reason, and how fresh the data is. Below it are the camera preview, robot vitals (activity, battery, connection) and the three most recent events.

| ![Home with alert](screenshots/07-home-alert.png) | ![Home lower part](screenshots/08-home-alert-bottom.png) | ![Home watching](screenshots/23-home-watching.png) |
| --- | --- | --- |
| *Figure 8. Home with an open hazard* | *Figure 9. Recent activity and pause* | *Figure 10. Home while watching* |

When an alert is open, the live preview shows the same scene with detection boxes on the child and the hazard. "Pause monitoring" asks for confirmation because alerts stop while paused; "Resume" acts at once, because it adds protection.

### 8.3 Alert detail

The alert screen explains each detection in a fixed order: severity and category, the snapshot with detection boxes, the one thing to do next, what the child was doing, where, what the robot did, detection confidence, and why the hazard matters. Confidence is given in words and as a percentage ("High · 86%"). For low-confidence detections, the screen shows a warning to check the snapshot before acting. The caregiver acknowledges with "I'm on it"; this action is disabled while offline, with an explanation.

| ![Alert detail](screenshots/09-alert-detail.png) | ![Alert detail lower part](screenshots/10-alert-detail-bottom.png) |
| --- | --- |
| *Figure 11. Alert detail* | *Figure 12. Context, robot response and confidence* |

### 8.4 Live view

The Live tab is for watching only. It shows the camera feed with the tracking box and confidence, the stream resolution and latency, a "Save snapshot" action, where the child is, and the latest alert. A saved snapshot appears in Activity. Movement controls are on the Robot tab, so this screen has one purpose.

| ![Live](screenshots/11-live.png) | ![Live lower part](screenshots/12-live-bottom.png) |
| --- | --- |
| *Figure 13. Live view* | *Figure 14. Tracking card and latest alert* |

In stage 1 the feed is simulated: a still frame with slow camera drift and a tracking box that moves slightly, so the demonstration reads as live video. GP2 replaces this with the real stream.

### 8.5 Activity

Activity lists every event grouped by day, newest first, with a count of alerts that still need review. Each row shows the risk level in words, the time, the location and a snapshot thumbnail.

![Activity](screenshots/13-activity.png)

*Figure 15. Activity history*

### 8.6 Robot

The Robot tab shows the robot's status (battery, connection, camera, last update) and its behaviour mode (follow the child, patrol, stand, sit). Manual control places a camera view directly above the direction pad, so the caregiver can see where the robot is heading. The pad moves the robot only while a button is held; releasing it stops the movement. Controls are disabled with an explanation when the robot does not respond.

| ![Robot](screenshots/14-robot.png) | ![Manual control](screenshots/15-robot-manual-control.png) |
| --- | --- |
| *Figure 16. Robot status and behaviour* | *Figure 17. Manual control with camera view* |

### 8.7 Confirmation and settings

| ![Pause confirmation](screenshots/16-confirm-pause.png) | ![Settings](screenshots/17-settings.png) | ![Settings lower part](screenshots/18-settings-bottom.png) |
| --- | --- | --- |
| *Figure 18. In-app confirmation* | *Figure 19. Settings* | *Figure 20. Privacy, developer tools and sign-out* |

Settings holds the safety alert switch, the appearance choice (system, light, dark), privacy information, withdrawal of consent, the developer scenario switch (development builds only) and sign-out.

### 8.8 Degraded states

These screens show how the application behaves when it cannot vouch for what it shows.

| ![Connection lost](screenshots/19-home-connection-lost.png) | ![Live connection lost](screenshots/20-live-connection-lost.png) |
| --- | --- |
| *Figure 21. Connection lost: status, last known battery, old frame* | *Figure 22. Live view with an out-of-date picture* |

| ![Tracking lost](screenshots/21-home-tracking-lost.png) | ![Camera unavailable](screenshots/22-home-camera-unavailable.png) |
| --- | --- |
| *Figure 23. Child out of view* | *Figure 24. Camera unavailable* |

When the connection is lost, the status names the time of the last update, warns that alerts will not reach the caregiver, and asks them to check on the child directly. The camera shows the last frame under a dark overlay with its age. Battery is labelled "Last known", the tracking card shows "Position unknown" instead of an old position, and "Save snapshot" is disabled. The Stop button stays enabled.

### 8.9 Appearance and screen sizes

| ![Dark home](screenshots/24-home-watching-dark.png) | ![Dark live](screenshots/25-live-dark.png) | ![Tablet](screenshots/26-home-tablet.png) |
| --- | --- | --- |
| *Figure 25. Dark appearance, Home* | *Figure 26. Dark appearance, Live* | *Figure 27. Tablet width (768 points)* |

The layout was checked at widths of 320, 390 and 768 points. On narrow phones, the vitals strip uses smaller values so that labels such as "Patrolling" fit. On tablets, the content keeps a 560-point column.

![App icon](screenshots/00-app-icon.png)

*Figure 28. App icon. The same watchful-eye mark appears in the onboarding header. An adaptive Android icon, a monochrome icon for Android 13 themed icons, a favicon and light and dark splash screens use the same mark.*

## 9. Handling commands, failure and uncertainty

| Situation | Behaviour |
| --- | --- |
| Data older than 15 s | Headline becomes "Monitoring unavailable"; camera shows the last frame with its age; position shows as unknown; commands are disabled |
| Command confirmed | Short confirmation message (for example, "Robot stopped") |
| Command failed | Red banner with the reason; state is unchanged |
| Command unconfirmed | Amber banner that says the result is not known (for example, "Stop not confirmed. It may still be moving.") |
| Emergency stop | Always enabled and always sent, even when the data looks stale, because stale data does not mean the robot cannot hear the command |
| Acknowledge while offline | Disabled, with an "Offline" explanation |
| Pause monitoring | Requires confirmation; an open alert still shows while paused |
| Robot movement | Repeats only while the button is held, so releasing the button stops the robot |

## 10. Testing and quality assurance

### 10.1 Automated tests

The test suite has 96 tests in 16 suites. All pass. Tests run with Jest (jest-expo preset) and React Native Testing Library. Component and screen tests query elements by accessible role and name, as a screen reader would, so they also confirm that controls are labelled.

| Level | Suites | Tests | What is checked |
| --- | --- | --- | --- |
| Domain logic | supervision, events, time | 28 | State precedence, staleness, attention window, alert ordering, day grouping, confidence bands, time formatting |
| Services and data | MockBackend, scenarios | 15 | Heartbeat, acknowledgement, failure and timeout outcomes, snapshot saving; live frame matches any open alert in all 10 scenarios |
| Design components | Button, Checkbox, ConfirmDialog | 9 | Press, disabled and busy states; dialog confirm, cancel and backdrop cancel |
| Feature components | StatusHero, CameraView, TrackingCard, AlertListItem, EmergencyStop, DirectionPad, MonitoringToggle | 35 | Correct headline per state; no "safe" wording in any scenario; "Last frame" and "No signal" labels; "Position unknown" when stale; risk level in words; stop always enabled; hold-to-move; confirmation before pause |
| Screens | Live, alert detail | 9 | Latest alert and navigation; snapshot saving with confirmation; disabled actions when offline; missing alert handling |

The component tests found two defects, which were fixed:

1. The confirmation dialog could start its opening animation after it had already closed.
2. A demonstration scenario showed the hazard detection box in a live frame that had no hazard.

### 10.2 Static checks

- `npx tsc --noEmit`: no type errors (strict mode).
- `npx expo lint`: no errors or warnings.
- `npx expo-doctor`: 18 of 18 checks pass.

### 10.3 Manual verification

Each screen was reviewed in the web build at 320, 390 and 768 points wide, in light and dark appearance, and in the Connection lost, Tracking lost, Camera unavailable and Active hazard scenarios. The main flows were exercised by hand: onboarding, acknowledging an alert, saving a snapshot, pausing and resuming monitoring, and switching scenarios.

## 11. Limitations of stage 1

1. **No device testing.** The application was verified in the web build only. It has not been run on a physical Android or iOS device. Native behaviour of fonts, safe areas, haptics, the splash screen and the icons is therefore not yet confirmed.
2. **Simulated data.** All data comes from the mock backend. Timings, failure rates and image quality of the real system are unknown.
3. **No end-to-end tests.** Automated tests cover logic, components and two screens, but not a full journey on a device.
4. **No formal accessibility audit.** Screen reader support was checked through role and label tests, not with VoiceOver or TalkBack.
5. **No usability study.** The interface has not yet been evaluated with caregivers.
6. **Demonstration imagery.** The six photos were generated with Figma AI as stand-ins for camera frames and the robot. They are not captures from the JetHexa.

## 12. Work planned for GP2

### 12.1 System integration

- Implement `MonitoringSource`, `RobotGateway` and `AuthService` with Supabase (authentication, Postgres, storage for alert snapshots, realtime events) and the gateway service on the vision computer.
- Replace the simulated feed with the real live video stream over the home network, for example with WebRTC.
- Add push notifications for safety alerts with `expo-notifications`.
- Produce development and release builds with EAS Build, because the video and notification modules need native code that Expo Go does not include.

### 12.2 Deferred features

- Safety zones (areas the child should not enter).
- Two-way audio, so the caregiver can talk to the child through the robot.
- Alert settings (which alerts to receive and when).
- A child profile.
- Event filters in Activity.
- Detailed battery and sensor diagnostics.

### 12.3 Validation

- Test on physical Android and iOS devices, including the splash screen, icons and notifications.
- End-to-end tests of the main journeys on a device, for example with Maestro.
- An accessibility audit with VoiceOver and TalkBack.
- A usability evaluation with caregivers, focused on whether they understand the uncertainty states.
- Measurements of alert latency (from detection to notification) and stop latency on the real system.

## 13. Reproducing this stage

```powershell
npm ci
npm start                 # press w for web, a for Android, i for iOS
npm run typecheck
npm run lint
npm test
node scripts/capture-screenshots.mjs   # with the web server running on port 8081
```

Demonstration sign-in accepts any email address and a password of six or more characters.
