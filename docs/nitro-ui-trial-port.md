# Nitro UI trial port: the chat message list

Date: 2026-12-01. Nitro UI version: `nitro-ui-renderer` 0.2.1.

## What Nitro UI is

[Nitro UI](https://nitro-ui.com) (Margelo and Callstack) is its own React
renderer. It mounts real UIKit and Android views from a React tree,
synchronously on the main thread, and calls Swift and Kotlin through Nitro
Modules. It is not a React Native library and it does not run inside a React
Native app:

- No React Native, no Expo, no Continuous Native Generation. `ios/` and
  `android/` are permanent projects that the `nitro-ui` CLI prepares.
- Its own primitives: `View`, `Text`, `TextInput`, `Image`, `ScrollView`,
  `List` (UICollectionView), `MaskedView`, gesture recognizer objects, and a
  `nitro-ui-navigation` package over React Navigation's router.
- `Text` takes string children only. There is no nested text, no inline
  image attachment and no attributed string API.
- `Image` decodes one frame. Animated WebP shows its first frame.

## Can Foam migrate?

Not as a port. Every host library Foam depends on is a React Native library
and has no Nitro UI build: expo-router, Reanimated, Gesture Handler, Skia
(painted usernames), Legend List, expo-image, keyboard-controller, the
WebView stream player, Sentry, Firebase, expo-updates, MMKV, and the rest of
the 60 native packages in `package.json`. The app has 1,192 source files and
379 of them import `react-native`. A migration is a rewrite of every screen
plus a replacement for each of those libraries, on a renderer at version
0.2.1 that pins a nightly `nitro-core`.

The Nitro UI migration skill that ships with the CLI says to start with a
trial port of one flow and compare it with the React Native build. That is
what this branch does. The flow is the chat message list, which is the app's
hot path and the surface the chat performance work targets.

## What was ported

The Nitro UI app lives next to this checkout in `../FoamNitro`. It is a
`create-nitro-ui` starter with:

- `src/bench/ChatBenchRow.tsx`: one chat row from Nitro UI views. Timestamp,
  badge images, bold coloured username, mention and link colours, text and
  emote images in a wrapping flex row, Montserrat 500 and 700 bundled.
  Because `Text` cannot nest, the row has two modes. `words` gives every word
  its own label so text flows after the username like Foam's single nested
  `Text`. `runs` keeps a text token in one label, which is fewer native views
  but wraps the token as a block.
- `src/bench/remoteImage.ts`: one `ImageLoader` per URL over `fetch`, the
  equivalent of expo-image's memory cache.
- `Modules/AnimatedImage`: an app-local Nitro view, `HybridNativeAnimatedImageView`,
  that decodes every frame of an animated WebP, GIF or APNG with ImageIO
  once per URL and plays it in a `UIImageView`. The renderer has no animated
  image support, and 7TV emotes are mostly animated, so a port needs this.
- `src/bench/useNitroListDriver.ts` and `BenchScreen.tsx`: a `List` over a
  `createListDataSource`, anchored to the newest row like Foam's
  `maintainScrollAtEnd`, driven by the shared scenario runner.

Not ported: paints, replies, notices, moderation, long press, the composer,
scroll position tracking, and everything outside the list.

## How the benchmark works

Both hosts render exactly the same data. `FoamNitro/bench/build-fixture.ts`
turns `src/dev/image-benchmark/irc-fixture-messages.ts` into 130 messages
with 248 emote tokens (108 animated) and writes a typed fixture into both
apps. Emote and badge files are real 7TV global emotes and Twitch badges,
served from `FoamNitro/bench/server.ts` on `localhost:4567` so network is
loopback on both hosts. The same server collects results.

`benchProtocol.ts`, `benchRunner.ts` and `frameProbe.ts` are copied verbatim
into both apps. The window is 150 rows, Foam's committed chat window, and new
rows always enter at the end:

| scenario               | what it does                                                                  |
| ---------------------- | ----------------------------------------------------------------------------- |
| mount-150              | mount an empty list, then a list with 150 rows shown from the newest, 5 times |
| append-1               | slide the window by one row, 40 times                                         |
| burst-20               | slide the window by 20 rows, 15 times                                         |
| stream-60              | 60 messages per second for 10 s                                               |
| raid-120-plus-80-burst | 120 messages per second plus an 80 message burst every second, for 10 s       |

The stream scenarios schedule messages by wall clock. A host that renders
slowly gets bigger batches, not fewer messages, so both hosts deliver the
same total. The report prints messages per second to confirm it.

### One measurement on both hosts

Each app has a small native probe with the same Swift logic
(`modules/bench-probe` here, `Modules/BenchProbe` in the Nitro UI app):

- A zero-size marker view sits in every row. Before an update the bench tells
  the probe which row it waits for. When the main thread applies that row's
  props, the probe stamps the wall-clock time. That is "native mount".
- A `CADisplayLink` on the main thread stamps the display time of the first
  refresh after that mount. That is "presented frame", the headline number.
- The same display link samples frame intervals during the stream scenarios.
  That is the main thread frame rate.

The JavaScript side also records the React commit (a `useLayoutEffect` on
React Native, the microtask after the list snapshot on Nitro UI) and the next
JavaScript `requestAnimationFrame`. Those columns show where each host spends
its time, but they are not comparable across hosts: on Nitro UI JavaScript
runs on the main thread, on React Native it does not.

Two more things were made equal. Foam lays out with Yoga and Nitro UI defaults
to Starlight, so the Nitro UI app ran with both engines
(`bun bench/set-layout-engine.ts yoga`). The Foam route hides its navigation
header so both lists get the same viewport.

Known limit: the display link is idle between isolated updates, and the first
tick after it restarts reports the refresh after next. Isolated updates
(append-1, burst-20, mount-150) can read up to one refresh high on both hosts.

The React Native side is `src/screens/dev-tools/NitroBenchScreen.tsx`. It
renders the production `ChatList` and `ChatRowItem` with timestamps on,
animations on and no paints, over the same fixture. Open it with
`foam://dev-tools/nitro-bench?auto=1` in a development, internal or e2e
build. Results post to the bench server. Add `&emotes=static` to turn emote
animation off and `&list=nitro` for the Nitro hybrid view list.

A physical device cannot reach the Mac on `localhost`. Add
`&server=http%3A%2F%2F<mac-lan-ip>%3A4567` to the link. The screen moves the
fixture's asset URLs and the result posts to that origin. The server listens
on all interfaces. Each result records the device model and iOS version, and
`bun bench/report.ts --device=<text>` keeps only the runs whose device label
contains that text.

Run:

```sh
cd ../FoamNitro && bun bench/server.ts            # assets and results
bun bench/set-layout-engine.ts starlight           # or yoga, then prepare
bun run nitro-ui prepare
bun run ios --device <simulator-udid> --release    # Nitro UI, runs on launch
bun bench/report.ts --device=simulator             # markdown comparison
```

On a physical iPhone, build the development variant in Release for
`generic/platform=iOS` with `xcodebuild`, install it with
`xcrun devicectl device install app`, and open the link with
`xcrun devicectl device process launch --payload-url <link> foam-tv-dev`.
The phone must be unlocked.

## Results

Release builds on the iPhone 18 Pro simulator (iOS 27.1, 60 Hz) on an Apple
Silicon Mac, nothing else running. The iPhone 17 Pro was offline. Three lists
appear in the tables:

- `nitro-ui`: the port in its own app, in `words` or `runs` row mode, with
  Starlight or Yoga. Animated emotes.
- `react-native release-legend-list`: Foam's production Legend List and
  `ChatRowItem`, animated emotes. It ran twice and the runs agree on every
  median within 2 ms except burst-20 p95. `-static` is the same list with
  emote animation off.
- `react-native release-nitro-hybrid-list-static`: a Nitro hybrid view
  inside Foam (see the next section), emote animation off. Compare it with
  `legend-list-static`.

### mount-150

| metric                                  | nitro-ui release-runs-starlight | nitro-ui release-runs-yoga | nitro-ui release-words-starlight | nitro-ui release-words-yoga | react-native release-legend-list | react-native release-legend-list-static | react-native release-nitro-hybrid-list-static |
| --------------------------------------- | ------------------------------: | -------------------------: | -------------------------------: | --------------------------: | -------------------------------: | --------------------------------------: | --------------------------------------------: |
| update to presented frame, median ms    |                           48.81 |                      49.45 |                            64.86 |                       65.16 |                            66.04 |                                   66.08 |                                         16.33 |
| update to presented frame, p95 ms       |                           65.81 |                      49.78 |                            65.86 |                       66.16 |                            83.04 |                                   82.75 |                                         16.67 |
| update to presented frame, max ms       |                           65.81 |                      49.78 |                            65.86 |                       66.16 |                            83.04 |                                   82.75 |                                         16.67 |
| update to native mount, median ms       |                           29.94 |                      30.18 |                             37.8 |                       34.85 |                            89.91 |                                   87.46 |                                          3.55 |
| update to JS commit, median ms          |                            0.27 |                       0.22 |                             0.39 |                        0.24 |                             8.19 |                                    5.06 |                                          1.41 |
| update to JS animation frame, median ms |                           35.24 |                         49 |                             65.3 |                       65.36 |                            95.04 |                                   93.26 |                                         16.55 |

### append-1

| metric                                  | nitro-ui release-runs-starlight | nitro-ui release-runs-yoga | nitro-ui release-words-starlight | nitro-ui release-words-yoga | react-native release-legend-list | react-native release-legend-list-static | react-native release-nitro-hybrid-list-static |
| --------------------------------------- | ------------------------------: | -------------------------: | -------------------------------: | --------------------------: | -------------------------------: | --------------------------------------: | --------------------------------------------: |
| update to presented frame, median ms    |                            38.8 |                      39.44 |                            39.19 |                       39.16 |                            16.03 |                                   16.38 |                                         16.65 |
| update to presented frame, p95 ms       |                           39.81 |                      39.44 |                            56.73 |                       56.49 |                            23.03 |                                   32.72 |                                         16.99 |
| update to presented frame, max ms       |                           41.81 |                      49.44 |                            58.57 |                       59.16 |                             35.7 |                                   32.73 |                                         27.98 |
| update to native mount, median ms       |                           10.16 |                      10.97 |                            12.02 |                       11.65 |                            11.12 |                                   12.37 |                                          3.74 |
| update to JS commit, median ms          |                           19.28 |                      19.06 |                            23.74 |                       22.15 |                             3.88 |                                    4.26 |                                           1.2 |
| update to JS animation frame, median ms |                           39.24 |                      39.27 |                            39.28 |                        39.2 |                            16.45 |                                   16.53 |                                         16.64 |

### burst-20

| metric                                  | nitro-ui release-runs-starlight | nitro-ui release-runs-yoga | nitro-ui release-words-starlight | nitro-ui release-words-yoga | react-native release-legend-list | react-native release-legend-list-static | react-native release-nitro-hybrid-list-static |
| --------------------------------------- | ------------------------------: | -------------------------: | -------------------------------: | --------------------------: | -------------------------------: | --------------------------------------: | --------------------------------------------: |
| update to presented frame, median ms    |                           49.46 |                      49.44 |                            49.18 |                       49.49 |                             32.7 |                                   33.03 |                                         16.63 |
| update to presented frame, p95 ms       |                           65.47 |                      66.44 |                            65.85 |                       82.82 |                            71.27 |                                   99.71 |                                         32.64 |
| update to presented frame, max ms       |                           65.47 |                      66.44 |                            65.85 |                       82.82 |                            71.27 |                                   99.71 |                                         32.64 |
| update to native mount, median ms       |                           22.61 |                      24.01 |                            25.77 |                       25.32 |                            28.75 |                                   30.31 |                                          6.67 |
| update to JS commit, median ms          |                           28.39 |                      28.88 |                            30.17 |                       30.46 |                             4.87 |                                     5.3 |                                          1.29 |
| update to JS animation frame, median ms |                           49.47 |                      49.73 |                            49.58 |                       49.79 |                            50.48 |                                   52.62 |                                         16.59 |

### stream-60

| metric                                  | nitro-ui release-runs-starlight | nitro-ui release-runs-yoga | nitro-ui release-words-starlight | nitro-ui release-words-yoga | react-native release-legend-list | react-native release-legend-list-static | react-native release-nitro-hybrid-list-static |
| --------------------------------------- | ------------------------------: | -------------------------: | -------------------------------: | --------------------------: | -------------------------------: | --------------------------------------: | --------------------------------------------: |
| update to presented frame, median ms    |                           15.46 |                       15.1 |                            14.84 |                       15.48 |                            16.68 |                                      16 |                                          16.6 |
| update to presented frame, p95 ms       |                           32.12 |                       15.1 |                            48.31 |                       48.81 |                            32.36 |                                   32.67 |                                         32.27 |
| update to presented frame, max ms       |                           48.79 |                      31.76 |                            49.51 |                       51.57 |                            33.35 |                                   33.64 |                                         34.29 |
| update to native mount, median ms       |                           10.97 |                      10.95 |                             10.2 |                       10.52 |                            14.06 |                                   13.25 |                                          4.98 |
| update to JS commit, median ms          |                           17.34 |                      17.34 |                            17.86 |                       17.91 |                              1.8 |                                    1.83 |                                           1.3 |
| update to JS animation frame, median ms |                           20.79 |                      20.75 |                            22.25 |                       21.87 |                            20.79 |                                    21.2 |                                         16.59 |
| main thread fps                         |                            59.2 |                       59.5 |                            56.99 |                       56.99 |                            59.62 |                                   59.44 |                                         58.51 |
| main thread long frames (>25 ms)        |                               6 |                          3 |                               21 |                          24 |                                3 |                                       5 |                                            10 |
| main thread p95 frame interval ms       |                           16.67 |                      16.67 |                            16.67 |                       16.67 |                            16.67 |                                   16.67 |                                         16.67 |
| main thread max frame interval ms       |                           35.06 |                       34.7 |                            51.34 |                       50.93 |                            33.33 |                                   33.33 |                                         82.64 |
| JS thread fps                           |                            59.3 |                       59.6 |                            57.09 |                       57.09 |                            60.02 |                                   60.04 |                                         60.02 |
| JS thread long frames (>25 ms)          |                               6 |                          3 |                               21 |                          24 |                                0 |                                       0 |                                             0 |
| messages per second                     |                              59 |                         59 |                               59 |                          59 |                               59 |                                      59 |                                            59 |

### raid-120-plus-80-burst

| metric                                  | nitro-ui release-runs-starlight | nitro-ui release-runs-yoga | nitro-ui release-words-starlight | nitro-ui release-words-yoga | react-native release-legend-list | react-native release-legend-list-static | react-native release-nitro-hybrid-list-static |
| --------------------------------------- | ------------------------------: | -------------------------: | -------------------------------: | --------------------------: | -------------------------------: | --------------------------------------: | --------------------------------------------: |
| update to presented frame, median ms    |                           13.45 |                      14.08 |                            11.83 |                       12.47 |                            32.67 |                                   32.94 |                                         16.85 |
| update to presented frame, p95 ms       |                           46.78 |                      30.75 |                            56.31 |                       51.85 |                            49.51 |                                   66.28 |                                         16.89 |
| update to presented frame, max ms       |                           49.06 |                      47.66 |                            80.07 |                       61.07 |                            82.67 |                                   92.77 |                                          16.9 |
| update to native mount, median ms       |                           11.65 |                      10.75 |                            13.46 |                       12.83 |                            18.24 |                                   20.41 |                                         10.13 |
| update to JS commit, median ms          |                           17.67 |                      16.97 |                            21.45 |                       20.54 |                             1.92 |                                    2.09 |                                          3.57 |
| update to JS animation frame, median ms |                           22.98 |                      21.33 |                            28.97 |                       27.52 |                            33.69 |                                   36.46 |                                         16.49 |
| main thread fps                         |                            57.2 |                       58.4 |                             52.4 |                        53.6 |                            53.92 |                                   53.94 |                                         59.92 |
| main thread long frames (>25 ms)        |                              24 |                         13 |                               60 |                          54 |                               52 |                                      50 |                                             0 |
| main thread p95 frame interval ms       |                           16.67 |                      16.67 |                            35.57 |                       33.33 |                            34.23 |                                   33.46 |                                         16.67 |
| main thread max frame interval ms       |                           51.26 |                      50.25 |                            68.25 |                       55.37 |                               50 |                                   59.83 |                                         16.67 |
| JS thread fps                           |                            57.3 |                       58.5 |                             52.5 |                        53.7 |                            59.61 |                                   59.33 |                                         60.03 |
| JS thread long frames (>25 ms)          |                              24 |                         13 |                               60 |                          54 |                               10 |                                      14 |                                             0 |
| messages per second                     |                             191 |                        191 |                              191 |                         191 |                              191 |                                     191 |                                           191 |

## Reading the numbers

- Isolated updates favour React Native. One appended row reaches the screen
  in one refresh (16 ms median) against 39 ms on Nitro UI, and a 20 row burst
  in 33 ms against 49 ms. The Nitro UI cost is the synchronous commit column:
  binding and laying out the new cells takes 17 to 30 ms on the main thread
  per update, and the frame waits for it.
- Under load the order flips. In the raid scenario Nitro UI presents each
  update in 12 to 14 ms median against 33 ms, holds 57 to 58 fps on the main
  thread in `runs` mode against 54 fps, and drops 13 to 24 long frames
  against 52. Nitro UI's per-update cost does not grow with batch size the
  way the React Native path does, and its JavaScript cannot fall behind its
  own main thread because they are the same thread.
- The 60 message per second stream is a draw: 15 to 17 ms median on both,
  59 fps on both in `runs` mode, 3 to 6 long frames.
- Row mode matters more than layout engine on Nitro UI. `words` (one label per
  word) costs 15 to 40 more long frames than `runs` under load. Starlight and
  Yoga are within noise of each other on every scenario.
- The earlier JavaScript-thread measurement in this document's history said
  React Native was faster everywhere. It measured the React Native frame
  before Fabric had mounted on the main thread, and it let React Native send
  fewer messages when it fell behind. Both biases are gone from these tables.

## A Nitro hybrid view list inside Foam

`modules/nitro-chat-list` is a [Nitro hybrid view](https://nitro.margelo.com/docs/view-components)
built with the `react-native-nitro-modules` Foam already ships: a
`UICollectionView` whose cells draw one `NSAttributedString` per row with
badges and emotes as text attachments, Montserrat from the app bundle, the
same colours and metrics as `ChatRowItem`. JavaScript passes the whole 150
row window as flat descriptors (`rows` prop) through Nitro's prop parsing on
every update. The Swift side diffs the ids, deletes at the front and inserts
at the end in one batch update, keeps the newest row at the bottom, and
stamps the bench probe once the marker row is laid out. The bench route
renders it with `?list=nitro`.

What it does not do: reply context, notices, highlights, paints, long
press, animated emotes. It is the "native rows" experiment from
`docs/native-chat-pipeline-assessment.md`, one step further (the list as
well as the row), and it is a bench prototype, not a production component.

Measured against the Legend List with emote animation off on both:

| scenario    | metric                        | Nitro hybrid list | Legend List |
| ----------- | ----------------------------- | ----------------: | ----------: |
| append-1    | presented frame, median ms    |              16.7 |        16.4 |
| burst-20    | presented frame, median ms    |              16.6 |        33.0 |
| mount-150   | presented frame, median ms    |              16.3 |        66.1 |
| stream 60/s | main thread fps / long frames |         58.5 / 10 |    59.4 / 5 |
| raid 191/s  | presented frame, median ms    |              16.9 |        32.9 |
| raid 191/s  | main thread fps / long frames |          59.9 / 0 |   53.9 / 50 |

Every update reaches the screen in one refresh, including a 150 row mount
and the raid bursts, and the raid runs at 60 fps with no long frames. The JS
commit is 3.6 ms in the raid, which is the cost of building descriptors and
Nitro parsing 150 rows of props; the React Native row path spends 18 ms of
main-thread mount for the same update.

Two things make it a prototype rather than a result. Nitro views have no
intrinsic size, so the native side must own the whole list, which is why it
is a list and not a row inside Legend List. And the rows are simpler than
production rows, so part of the gap is features the prototype skips. The
next step is the one the pipeline assessment names: a dev switch in the real
chat screen, on a physical device, with notices and replies added to the
descriptor before trusting the gap.

## Results on a physical iPhone 17 Pro

Release build of the development variant on an iPhone 17 Pro (iPhone18,1),
iOS 27.2.1, over Wi-Fi to the bench server on the Mac. Screen on, nothing
else running. Each variant ran twice. The two runs agree on every presented
frame median within 2 ms, except burst-20 on the hybrid list (36.8 and 41.5
ms). The table shows the second run. Messages per second are the same on
every run (59 and 191), so all three lists got the same load.

| scenario    | metric                        | Nitro hybrid list | Legend List static | Legend List animated |
| ----------- | ----------------------------- | ----------------: | -----------------: | -------------------: |
| append-1    | presented frame, median ms    |              25.3 |               42.1 |                 42.0 |
| burst-20    | presented frame, median ms    |              41.5 |               92.7 |                 94.1 |
| mount-150   | presented frame, median ms    |              32.6 |              130.1 |                129.9 |
| stream 60/s | presented frame, median ms    |              33.4 |               50.4 |                 50.3 |
| stream 60/s | main thread fps / long frames |          59.8 / 3 |          59.8 / 18 |            60.0 / 21 |
| raid 191/s  | presented frame, median ms    |              33.9 |               50.5 |                 50.7 |
| raid 191/s  | main thread fps / long frames |         58.6 / 41 |          58.8 / 44 |            59.4 / 27 |

Native mount medians, update to the main thread applying the marker row:

| scenario  | Nitro hybrid list | Legend List static | Legend List animated |
| --------- | ----------------: | -----------------: | -------------------: |
| append-1  |              10.1 |               24.0 |                 23.8 |
| burst-20  |              17.3 |               55.5 |                 56.9 |
| mount-150 |              11.9 |              110.7 |                110.1 |
| raid      |              14.7 |               19.3 |                 19.5 |

### Device against the simulator

- The order is the same. The hybrid list presents every scenario sooner than
  the Legend List. On the device the gap is larger: 17 ms on one appended
  row, 51 ms on a 20 row burst and 97 ms on a 150 row mount. On the
  simulator, append-1 was a draw (16.7 against 16.4 ms).
- Everything is slower on the phone. Native mount takes 1.3 to 3.4 times as
  long as on the Mac, and the presented frame median is 9 to 64 ms later.
  The hybrid list no longer reaches the screen in one refresh. It takes 25
  to 42 ms, against 42 to 130 ms for the Legend List.
- Emote animation makes no difference to latency on the device. Static and
  animated Legend List runs agree within 2 ms.
- The raid result does not hold. On the simulator the hybrid list ran the
  raid at 59.9 fps with no long frames. On the phone it has 36 and 41 long
  frames, the same as the static Legend List (40 and 44). The animated
  Legend List had fewer (25 and 27). The prototype sends the whole 150 row
  window through Nitro's prop parser on every update, so its JS commit is
  5.9 ms per raid update against 2.4 ms for the Legend List.
- In the 60 message per second stream the hybrid list is smoother on the
  phone (3 long frames against 18 to 21). On the simulator it was the other
  way (10 against 5).

Read the long frame counts on the device with care. The probe's display link
asks for no frame rate, so ProMotion is free to change it. The longest
intervals on the phone are 20.8, 25 and 41.7 ms, which are the 48, 40 and 24
Hz refresh steps. A long frame on the device can be a lower refresh rate as
well as a missed frame. The presented frame uses the display link's target
time, so a lower refresh rate also delays it.

## How the Nitro hybrid view sits in the Expo app

This section records what the prototype in `modules/nitro-chat-list` does
today. Every claim comes from that module, the generated code under
`nitrogen/generated/`, or `react-native-nitro-modules` 0.37.2 in
`node_modules`.

### Wiring

- `nitro.json` declares the C++ namespace `chatlist`, the iOS module
  `NitroChatList`, and one autolinked view: `NitroChatListView`,
  implemented in Swift by `HybridNitroChatListView`.
- `src/NitroChatList.nitro.ts` is the spec. Nitrogen reads it and writes
  the C++ props, the Swift protocol, the Swift to C++ bridge, the Fabric
  component and a view config JSON into `nitrogen/generated/`. The output is
  checked in and marked `linguist-generated`. Nitrogen is not a dependency of
  the app. To change the spec, run Nitrogen in the module directory and keep
  its version the same as `react-native-nitro-modules`.
- `NitroChatList.podspec` sits at the module root. It loads
  `NitroChatList+autolinking.rb` and calls `add_nitrogen_files`. That adds the
  generated sources, a dependency on the `NitroModules` pod, C++20 and Swift
  to C++ interop (`SWIFT_OBJC_INTEROP_MODE=objcxx`).
- `expo-module.config.json` lists `apple` with no Expo module classes. The
  module has no `ExpoModulesCore` code. `expo-modules-autolinking search`
  finds it in `modules/`. `expo-modules-autolinking resolve` does not list it,
  because it has no Expo module. `expo-modules-autolinking react-native-config`
  lists it with `podspecPath` set to `NitroChatList.podspec`, so the React
  Native autolinking step adds the pod. The worktree's `ios/Podfile.lock`
  from the last prebuild has `NitroChatList (from ../modules/nitro-chat-list)`.
- Registration is native and needs the New Architecture. The generated
  `HybridNitroChatListViewComponent.mm` registers itself with
  `RCTComponentViewFactory` in `+load`, and
  `NitroChatListAutolinking.createNitroChatListView()` creates the Swift
  object for each mount.
- JavaScript gets the view with `getHostComponent('NitroChatListView', ...)`
  in `src/index.ts`. That calls React Native's `NativeComponentRegistry.get`
  with the generated view config.
- The Swift files in `ios/` must not import the `BenchProbe` pod. The
  objcxx interop mode conflicts with the `ExpoModulesCore` headers. The list
  posts a `NotificationCenter` notification and the probe observes it.
- SwiftLint and SwiftFormat skip `modules/*/nitrogen/generated`. Nitrogen
  output breaks the `type_name` and `force_cast` rules.

### Props contract

| prop     | type             | use                                                       |
| -------- | ---------------- | --------------------------------------------------------- |
| `rows`   | `NitroChatRow[]` | the whole visible window, oldest first                    |
| `marker` | `string`, opt.   | the row id the bench waits for; the list stamps the probe |

`NitroChatRow` is `id`, optional `timestamp`, `badges` (image URLs),
`username`, `usernameColor` (`#RRGGBB`) and `tokens`. A token is `kind`
(`text`, `mention`, `link` or `emote`), `text`, and optional `url`, `width`,
`height` and `color`.

`src/dev/nitro-bench/util/toNitroChatRows.ts` builds the rows from Foam's
`AnyChatMessageType`. It caches one row per message object in a `WeakMap`,
so a window update builds only the new rows.

Nitro's view config compares each prop with `a !== b`. A new `rows` array
sends the whole window again, and C++ parses all of it into a
`std::vector<NitroChatRow>` on every update. Swift gets the property setters
and then `afterUpdate()`. `HybridNitroChatListView` applies the rows once per
update in `afterUpdate()`.

The view has no methods and no callbacks. A callback prop has to be wrapped
with Nitro's `callback()` helper, because React Native turns a plain function
prop into `true`.

### Intrinsic size

The generated shadow node is a plain `ConcreteViewShadowNode` with no measure
function. Yoga sizes the view from its style alone. The view cannot tell
Yoga how tall its content is.

So a Nitro view cannot be one chat row inside Legend List: the row height
depends on the text, and JavaScript does not know it. The prototype puts the
whole list in one view with `flex: 1`. Native code measures and lays out
every row, and owns scrolling.

### Android

There is no Android side. `nitro.json` has an `android` namespace, but the
autolinking entry has only `ios`. `nitrogen/generated/` has only `ios/` and
`shared/`. There is no `android/` folder, and `expo-module.config.json` lists
only `apple`. On Android, `?list=nitro` cannot render, because no native view has
the name `NitroChatListView`. The default Legend List path works, and
`BenchMarker` is `null` there, so it renders no marker.

An Android version needs:

1. An `android` entry (`kotlin` and an implementation class) in the
   `nitro.json` autolinking block, then Nitrogen again for the Kotlin specs
   and the CMake and Gradle helpers.
2. `android/build.gradle`, `CMakeLists.txt` and a C++ adapter that load the
   generated library, and `android` in `expo-module.config.json`.
3. A Kotlin `HybridNitroChatListView` that does what `ChatListView.swift`
   does: a `RecyclerView`, one `Spannable` per row with image spans for badges
   and emotes, the same window diff and the same scroll to the end.
4. A Kotlin copy of the bench probe. `modules/bench-probe` is also iOS only.

### What the prototype skips

The rows draw timestamp, badges, username, text, mentions, links and emotes.
These production features are not there:

- Reply context and notices (sub, raid, announcement, system rows).
- Mention and custom highlights, alternating row colours, and the deleted
  message style.
- 7TV paints on usernames.
- Long press, username press, badge press and link press. The view sends no
  events back to JavaScript.
- Animated emotes. `ChatRowImageCache` decodes the first frame only.
- Accessibility: no labels for badges and emotes and no row actions.
- Text selection. Each row is a `UILabel`.
- Font scale and chat density. Sizes are fixed to
  `getChatScale('default', 'comfortable')`.
- Scroll state. Every update scrolls to the end. There is no scrolled-up
  pause, no unread pill and no `isAtBottom` for the ingest controller.
- A bounded image cache. `ChatRowImageCache` keeps every image it decodes,
  and each loaded image rebuilds and reloads every row.

## Conclusion

Nitro UI 0.2.1 cannot host Foam: none of Foam's host libraries run on it and
its `Text` has no nested spans, inline images or animated images. On the one
flow that was ported, measured the same way on both hosts, the production
React Native list is faster for single updates and the Nitro UI port is
faster and smoother under raid load, before any of the chat features it
lacks are added. The port stays in `../FoamNitro` as a reference.

The better lead is inside the Expo app. A Nitro hybrid view list, with the
pipeline, store and chrome untouched in TypeScript, presents every update in
one refresh and holds the raid at 60 fps on the simulator. On an iPhone 17
Pro it still presents every update 17 to 97 ms sooner than the Legend List,
but it drops as many frames in the raid. The next steps are a fixed display
link rate in the probe, a frame trace of the raid on the phone, a smaller
prop update than the whole window, and notices and replies in the
descriptor.
