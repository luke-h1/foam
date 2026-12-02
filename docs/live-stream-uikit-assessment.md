# Live stream screen: UIKit module vs React Native

Date: 2026-12-02. Checkout: `main` at `95fef0f9`. No file in the checkout was changed.

## Question

Would a native UIKit live stream screen (Swift, as an Expo Module or a Nitro view, embedded in the Expo app) be faster for the user than the current React Native screen? "Faster" covers time to video, frame rate while chat streams, main-thread and JS-thread load, memory, rotation, picture-in-picture and scroll smoothness.

## Verdict

No, not as a whole-screen rewrite. Confidence: medium-high for the player and layout. Medium for chat, because there is no release-build device trace of chat yet.

- Time to video stays the same. The video is Twitch's embedded player in a WKWebView. A UIKit screen still has to host that WKWebView, so network, page load and the HLS player run the same way. Screen mount is already about 7.5 ms (p50).
- The chat frame rate could improve, but only if the chat row renderer and the ingest pipeline also move to Swift. A "screen" rewrite that keeps chat in React Native changes nothing measurable. A rewrite that moves chat duplicates about 30,000 lines of tested TypeScript, and the repo already has a recorded decision against it.
- Rotation is the one place where native layout could be measurably better. Rotation today goes through window-size events, a React render and Reanimated springs. A small native container that uses the UIKit transition coordinator could remove a frame or two of lag. This needs a measurement before anyone acts on it.
- PiP is not a performance question today. It is turned off because of a crash (`PIP_ENABLED = false`). With a WKWebView player, PiP belongs to WebKit either way.

The risks are large and certain: two render trees, a second copy of the chat row renderers, no OTA updates for native code, a second platform (Kotlin) to keep in step, and App Store review exposure if the player is replaced.

## Evidence (measured numbers, with source)

### Production telemetry (Sentry, org `foam-tv`, last 30 days, queried 2026-12-02)

| Metric                                                                                        | iOS                                             | Android                                          | Source                                                                                              |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------- | ------------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `stream.player.load` span (player session start to first "playing" bridge message), status ok | p50 1,330 ms, p75 1,626 ms, p95 4,515 ms (n=81) | p50 1,509 ms, p75 1,733 ms, p95 2,579 ms (n=123) | span op `media.load`, created in `src/components/stream-player/util/playerTelemetry.ts:227`         |
| Navigation dispatch to screen mounted, `/streams/live-stream/[id]`                            | p50 7.5 ms, p95 16 ms (n=27)                    | -                                                | span op `navigation.processing`                                                                     |
| Initial display, `/streams/live-stream/[id]`                                                  | p50 293 ms, p75 562 ms (n=13)                   | -                                                | span op `ui.load.initial_display`                                                                   |
| Chat channel resources (`load-channel-resources`)                                             | p50 7.2 s, p75 10.1 s (n=13)                    | -                                                | span op `chat.load`, network bound (`fetch-emotes-and-badges` p50 6.2 s, `POST seven_tv` p75 9.0 s) |
| Slow frame rate on the live stream navigation transaction                                     | 18.6 % avg (n=27)                               | 7.7 % avg (n=88)                                 | `measurements.frames_slow_rate`                                                                     |
| Frozen frame rate                                                                             | 0 %                                             | 0 %                                              | `measurements.frames_frozen_rate`                                                                   |

What this shows: almost all of the time to video is the WebView, the network and Twitch's player. React Native mount and first display are a small part. The chat delay is network time for emotes and badges, which no view framework changes. The slow-frame rate on iOS is real and worth chasing, but the data does not say which thread causes it.

### Instruments traces (iOS simulator, dev builds, May 2026, chat route only)

Thread share of "Running" samples in the app process, computed from the exported Time Profiler tables in `docs/profiles/chat/`:

| Trace                                                                   | JS thread | Main thread                                  | Other app threads |
| ----------------------------------------------------------------------- | --------- | -------------------------------------------- | ----------------- |
| `foam-chat-ohnepixel-steady-native-time-profile.xml`                    | 81.0 %    | 16.3 %                                       | 2.7 %             |
| `foam-chat-ohnepixel-post-worklet-removal-warm-native-time-profile.xml` | 78.1 %    | 13.2 %                                       | 8.7 %             |
| `foam-chat-ohnepixel-current-native-time-profile.xml`                   | 42.3 %    | 35.7 %                                       | 22.0 %            |
| `foam-chat-stress-cinna-sustained-time-profile.xml`                     | 63.1 %    | 2.0 % (plus 32.7 % on an unnamed app thread) | 34.9 %            |

All `*-hangs.xml` exports in that folder contain a schema and no rows, so Instruments recorded zero potential hangs in those runs.

Limits: these are dev builds (Hermes interprets, it does not run bytecode). They are from before the August perf campaign. They cover the `/chat` route, not the live stream screen. They do not include the WebKit content and GPU processes, where video decode and the Twitch player run.

What this shows: under chat load, the JS thread does most of the app's work. That work is IRC parsing, emote resolution, store commits and React reconciliation. A UIKit view layer does not remove it. Only a Swift rewrite of the chat pipeline would move it.

### Recorded on-device suite numbers (dev client)

From `PERF_REPORT.md` (deleted from the tree in `6649f752`, read with `git show 6649f752^:PERF_REPORT.md`):

- iOS simulator, `/dev-tools/chat-perf?flood=raid&suite=1`, 2026-08-11: raid ui-fps 49, ui-jank 3.9/s, js-fps 41, 28 % dropped. steady60: ui-fps 53, js-fps 43, 26 % dropped.
- Same suite, 2026-08-10: raid js-fps 27 then 31, dropped 53 % then 45 %. Top of stack: JS interpretation (dev Hermes, inflated) and animated WebP decode plus CoreGraphics resampling, about 1,900 samples together.
- Android emulator, 2026-08-11, first capture: raid ui-fps 40, js-fps 9, 82 % dropped. Directional only.

Emote decode is native already (expo-image, patched). A UIKit chat would decode the same WebP frames.

### Flashlight (Android, dev build, `bench-results/`)

`bench-results/baseline/chat-raid.json` and `bench-results/fix1-links/chat-raid.json`, 3 iterations each, 10 s raid flood on the chat-perf screen:

| Run        | FPS avg  | FPS min  | JS thread (`mqt_v_js`) CPU | UI thread CPU | RAM               |
| ---------- | -------- | -------- | -------------------------- | ------------- | ----------------- |
| baseline   | 42 to 45 | 17 to 24 | 58.7 %                     | 44.5 %        | 967 to 1,036 MB   |
| fix1-links | 45 to 48 | 29 to 35 | 56.0 %                     | 40.6 %        | 1,010 to 1,071 MB |

The four `FrameDecoderExe` threads (animated emote decode) add about 47 % CPU together. `top-streams.json` (a plain list, no chat) uses about 930 to 1,000 MB RAM too, so most of the RAM is the dev build baseline, not chat. The most recent `bench-results/chat-raid.json` and `bench-results/fix2-decoder/chat-raid.json` are failed runs with no samples. These are Android numbers. They say nothing direct about UIKit, but they show the same split: JS ingest plus native emote decode.

### Prior assessment in the repo

`PERF_REPORT.md`, section "Assessment: native view owning chat + livestream (state + data fetching)", 2026-08-10, came to the same answer: not as a first move. It names the Nitro renderer removal as a perf win, and the incremental path is a native Fabric chat row that takes a flat message descriptor. ADR-0006 (`docs/adr/0006-patched-dependencies-not-forks.md`) also records that "expo-image is the sole emote/badge renderer precisely because the Nitro renderer's removal was itself a perf win."

## The screen as it is

### Route and screen

- Route: `src/app/streams/live-stream/[id].tsx`. It only reads `id` and renders `LiveStreamScreen`.
- Screen: `src/screens/stream/LiveStreamScreen.tsx` (372 lines). It runs about 14 hooks and renders three children: `LiveStreamVideoPane`, `LiveStreamChatPane` and `LandscapeChatControls`.
- Data: React Query for the stream and user (`streamQueryOptions`, `userQueryOptions`). EventSub for polls and predictions.
- Chat waits for the player. `use-chat-connection-readiness.ts` holds chat back until the player reports loaded, or for 10 s (`CHAT_CONNECTION_FALLBACK_MS`). The notice says "video playback stays first."

### Video

- `src/components/stream-player/StreamPlayerWebView.tsx` renders `react-native-webview` (a WKWebView on iOS) with Twitch's embedded player.
- About 14 injected scripts in `util/twitch-player-source/` hide Twitch chrome, track latency, recover stalls, watch the content gate and set quality and audio. They post JSON messages to React Native on timers: latency every 4 s, stall check every 2 s, error and gate watchers every 1 s, PiP attach every 3 s, VOD progress every 3 s.
- `use-player-bridge.ts` (452 lines) parses each message. `playerBridgeInterpreter.ts` turns it into a list of actions, and the hook runs them. This is a few small JSON messages per second. It is not a hot path.
- `PlayerWebViewPrewarm.tsx` mounts a hidden WebView 2.5 s after boot for 10 s to start WebKit processes and preconnect to Twitch hosts. This is the main existing time-to-video optimisation, and a UIKit screen would need the same thing.
- A dead WebContent process triggers a remount (`onContentProcessDidTerminate`). This is a WebKit memory behaviour and does not depend on the host view.
- PiP: `util/pipFeature.ts` sets `PIP_ENABLED = false` while a crash from internal build 108 is open (tech debt item 39 in `docs/tech-debt-register.md`). When on, PiP is WKWebView's own `allowsPictureInPictureMediaPlayback`.

### Layout, rotation and controls

- `use-live-stream-orientation.ts` mixes window dimensions and `expo-screen-orientation` events. It has a 350 ms "window size is stuck" workaround (`WINDOW_DIMS_STUCK_MS`).
- `use-live-stream-animated-layout.ts` mirrors layout into Reanimated shared values. Springs and the landscape chat resize pan gesture run on the UI thread. Only the final width commit and swipe-close cross to JS (`scheduleOnRN`). Signposts mark orientation changes (`live-stream.orientation-change`).
- `ControlsOverlay.tsx` (611 lines) is a Reanimated `Animated.View`.
- Orientation lock and home indicator use native-stack options (`Stack.Screen` `orientation`, `autoHideHomeIndicator`).

### Chat pane

- `LiveStreamChatPane.tsx` hosts `components/chat/Chat`. That tree is about 30,300 lines of non-test TypeScript in 320 files, with 48 row component files under `chat-message/`.
- List: Legend List v3, patched, with row recycling on (ADR-0007).
- Ingest: buffered, cadenced commits with a near-zero per-message allocation budget (ADR-0010). Legend State `messages.set` costs about 8 to 9 µs at the 150-message window after the patch (ADR-0006, ADR-0010).
- Animation: one shared tick per domain (ADR-0009). Animated emotes use a Swift `CADisplayLink` driver in the expo-image patch, capped at 30 fps. Skia paint animation uses one JS `requestAnimationFrame` loop that pauses during scroll.

### What already runs natively

| Part                                   | Where it runs                                                     |
| -------------------------------------- | ----------------------------------------------------------------- |
| Video decode, HLS, Twitch player JS    | WebKit content and GPU processes, outside the app process         |
| WebView view and compositing           | UIKit (WKWebView)                                                 |
| Springs, resize gesture, controls fade | Reanimated on the UI thread, gesture handler natively             |
| Animated emote frames and decode       | expo-image (SDWebImage) plus the Swift shared display-link driver |
| Painted usernames                      | Skia views. The picture is recorded on JS and drawn natively      |
| Navigation, sheets, orientation lock   | native-stack (`react-native-screens`, patched)                    |
| Mount, layout, view diffing            | Fabric (C++ and UIKit)                                            |

### What runs on the JS thread

- IRC parse, emote and badge resolution, moderation and filters, store commits.
- React reconciliation of chat rows and screen state.
- Player bridge message handling (a few per second).
- Orientation decisions and dimension maths (on each rotation, not per frame).
- Skia paint picture recording per animation tick.

## Cost centres: what a UIKit rewrite changes

"Moves work" means the same work now runs on another thread. "Removes work" means the work no longer exists.

| Cost centre                        | Today                                                                                                                      | UIKit screen, chat stays RN                                                             | UIKit screen with Swift chat                                                         | Kind of change              |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | --------------------------- |
| Tap to video playing               | p50 1.3 s on iOS. WebView load, Twitch page, HLS start                                                                     | Same. Same WKWebView, same page, same scripts                                           | Same                                                                                 | None                        |
| Screen mount                       | p50 7.5 ms dispatch to mounted, p50 293 ms initial display                                                                 | Could save part of the 293 ms. Small compared with 1.3 s to video                       | Same                                                                                 | Removes a little work       |
| Player bridge                      | A few JSON messages per second into JS                                                                                     | Moves to Swift `WKScriptMessageHandler`. Saves microseconds                             | Same                                                                                 | Moves work                  |
| Chat ingest (parse, emotes, store) | Most of the JS thread under load (63 % to 81 % of app samples in dev traces)                                               | No change                                                                               | Moves off JS. Must be rebuilt in Swift and Kotlin                                    | Moves work                  |
| Chat row render and layout         | React reconcile plus Fabric mount. Recycling on                                                                            | No change                                                                               | Could remove reconcile and shadow tree work. Unmeasured how much                     | Removes work, size unknown  |
| Emote decode                       | Native already. About 1,900 samples in the raid profile (`PERF_REPORT.md`). 4 decoder threads at about 47 % CPU on Android | No change                                                                               | No change. Same image library                                                        | None                        |
| Rotation                           | Window events, React render, shared values, spring. A 350 ms stuck-dims workaround exists                                  | Could use `viewWillTransition(to:with:)` and animate with the system. Possibly smoother | Same                                                                                 | Removes JS hops on rotation |
| PiP                                | Off for a crash. WKWebView PiP when on                                                                                     | Same. PiP belongs to WebKit                                                             | Same                                                                                 | None                        |
| Memory                             | WebKit processes outside the app. Hermes heap plus image caches inside                                                     | Same                                                                                    | Saves the chat part of the Hermes heap, but adds Swift copies of caches. Net unknown | Unknown                     |
| Scroll smoothness (chat)           | Legend List plus recycling. Fling QA clean (ADR-0007)                                                                      | No change                                                                               | A `UICollectionView` could be smoother. Unmeasured                                   | Unknown                     |

## Where a UIKit module would be faster, the same, or worse

### Measurably faster (likely, but not yet measured)

- Rotation transitions, if a native container drives the video and chat frames with the UIKit transition coordinator. The JS path and the stuck-dimensions workaround go away.
- Chat frame rate under raid load, but only if the row renderer and ingest move to Swift. This is the largest possible win and the largest cost.

### The same

- Time to video. The WKWebView, Twitch's page and the network set it.
- Video playback smoothness. It runs in WebKit processes.
- Emote decode cost. It is native already.
- Chat time to first message. It is network bound (`fetch-emotes-and-badges` p50 6.2 s).
- PiP. It is turned off for a crash, and WebKit owns it.
- Controls and layout animation. Reanimated runs them on the UI thread already.

### Slower or riskier

- Two render trees. The chat sheets, overlays and the composer stay in React Native (`ChatOverlayLayer`, the sheet stack). A UIKit screen must host RN views inside it or present them on top. Each crossing adds a mount and a coordination point. The repo has fought this before: Fabric recycling crashes from views moved through the legacy interop layer (ADR-0007), and the `fabric-recycle-fix` module exists for that.
- Chat row renderer duplication. 48 row component files, Skia paints, cosmetic badges, reply quotes, notices and the `chatScale` density ramp would need a Swift copy. They would also need a Kotlin copy for Android, or the platforms split. Every chat feature then ships twice. Tech debt item 26 already flags drift from one row list declared twice (`SettingsSheet`).
- OTA updates lost. Native code changes force a store build (see "Deploy decision" and "Fingerprint" in `docs/CONTEXT.md`). Today most player and chat fixes ship as OTA updates. The injected player scripts would stay OTA-able only if they stay as JS strings.
- App Store review. If a native rewrite also replaced the WKWebView with `AVPlayer` on the raw HLS stream, it would contradict the reviewer notes. `app-store-review-guidance/REVIEWER_NOTES.md` (section 5.2.3) says video is always served by Twitch's own player, including its advertising. Any feature hidden behind a remote flag for review also carries guideline 2.3.1 risk, and a native feature cannot be fixed by OTA after a rejection.
- Test coverage. About 10,000 Jest tests cover the TypeScript chat pipeline. Native Swift and Kotlin code has no equivalent harness here, and Android is already hard to test (tech debt item 31).
- History. The Nitro chat renderer was removed, and its removal was a perf win (ADR-0006, `PERF_REPORT.md`). A worklets bundle mode change black-screened a release (`PERF_REPORT.md`).

## Smallest experiment that would settle it

Do not prototype the whole screen. Test the two parts where native could plausibly win, one at a time, on a release build on a physical iPhone.

### Experiment 1: native chat row (the larger question)

- Build: a Fabric native component (Nitro view or Expo Module view) that draws one chat row from a flat, serialised message descriptor: username colour, text runs and emote image URLs. Leave Legend List, ingest and the store in TypeScript. This is the escalation step `PERF_REPORT.md` already names.
- Gate: put it behind a dev-tools switch on the chat-perf screen, so the same build runs both renderers.
- Drive: `foam://dev-tools/chat-perf?flood=raid&suite=1`. The fixture replay is deterministic (`docs/profiles/chat/README.md`).
- Metrics: in-app suite ui-fps, js-fps, ui-jank per second and percent dropped frames (`src/dev/image-benchmark/chat-perf-suite.ts`). Also main-thread and JS-thread share of Time Profiler samples.
- Tools: `FOAM_CHAT_DEEPLINK='foam://dev-tools/chat-perf?flood=raid&suite=1' bun run perf:chat:ios -- native-row` and the same with `-- rn-row` (`scripts/perf/capture-chat-instruments.sh`), then `bun run perf:chat:ios:export`. For Android, `bun run argent:perf chat-suite` with Flashlight (`scripts/bench/measure.sh`), with Metro started `--no-dev --minify`.
- Decision rule (ADR-0010): if dropped frames and ui-jank do not move past run-to-run noise over 3 runs each, stop. A whole-screen rewrite cannot beat a result its main candidate did not show.

### Experiment 2: rotation container (the smaller question)

- Build: a small Expo Module view that holds the video pane and chat pane as children and sets their frames in `viewWillTransition(to:with:)`.
- Metric: time from the `live-stream.orientation-change` signpost to the last layout frame, and dropped frames in that window. Use the Points of Interest and Animation Hitches instruments with the existing `modules/signpost` marks.
- Tool: `scripts/perf/capture-chat-instruments.sh` with `FOAM_CHAT_DEEPLINK='foam://streams/live-stream/<login>'` and `FOAM_INSTRUMENTS_TEMPLATE='Animation Hitches'`. Rotate 10 times per run.

### Before either experiment

- Find out which thread causes the 18.6 % iOS slow-frame rate on the live stream screen. Capture one release-build Time Profiler trace on the live stream route with chat running, and include the WebKit processes (`foam-chat-deterministic-current-allprocess-smoke-native.trace` shows the all-process option was used before). If the slow frames come from the main thread during WebView compositing, no UIKit rewrite helps. If they come from JS during chat commits, Experiment 1 is the right test.

## Sources

- `docs/CONTEXT.md`, `docs/adr/0006-patched-dependencies-not-forks.md`, `docs/adr/0007-legendlist-is-the-chat-virtualizer.md`, `docs/adr/0008-expo-router-for-navigation.md`, `docs/adr/0009-shared-animation-tick.md`, `docs/adr/0010-chat-ingest-perf-invariants.md`
- `docs/perf-audit-fixes-2026-07-10.md`, `docs/tech-debt-register.md` (items 26, 31, 39)
- `PERF_REPORT.md` at `6649f752^` (removed from the tree)
- `docs/profiles/chat/*.xml` and `README.md`
- `bench-results/baseline/chat-raid.json`, `bench-results/fix1-links/chat-raid.json`, `bench-results/top-streams.json`
- Sentry `foam-tv`, spans dataset, 30 days to 2026-12-02
- `src/screens/stream/LiveStreamScreen.tsx` and its `hooks/` and `components/`
- `src/components/stream-player/` (WebView, bridge, prewarm, PiP flag, telemetry)
- `app-store-review-guidance/REVIEWER_NOTES.md`, section 5.2.3
