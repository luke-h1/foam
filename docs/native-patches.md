# Native patches, source builds and the bottom sheet

Read this before you edit `src/components/bottom-sheet/`, `patches/`, `package.json` `patchedDependencies` or `expo.autolinking.android.buildFromSource`. A grep makes some of these entries look unused. They are in use.

## Bottom sheets: `@expo/ui`

Every sheet goes through `src/components/bottom-sheet/BottomSheet.native.tsx`. It wraps `@expo/ui/community/bottom-sheet`, which is a SwiftUI `.sheet` on iOS and a Material 3 `ModalBottomSheet` on Android.

Sizing is different on each platform on purpose:

- iOS gets the snap points as real `presentationDetents`. The sheet drags between them and lays itself out again on rotation, and the content flexes to fill it.
- Android's `ModalBottomSheet` has only a partial and an expanded state, so it cannot stop at a fraction such as `0.78`. The wrapper omits detents there, lets the sheet size to its content, and puts the resolved pixel height on the content view.

Material 3 caps the Android sheet at 640dp wide. `@expo/ui` gave the hosted content the full window width, so in landscape the content was wider than the sheet and the sheet clipped both sides (#1040). `patches/@expo%2Fui@58.0.30.patch` caps that width at 640dp in `BottomSheet.android.tsx` and its built `.js`. This part of the patch is JS only, so it does not need the source build.

A flexed child inside a sheet that sizes to its content measures as zero, and the sheet shows blank. For that reason the wrapper applies `flex: 1` only when the sheet has detents.

On Android the sheet is a separate window, so the app's `GestureHandlerRootView` does not get its touches. The wrapper puts a `GestureHandlerRootView` with `unstable_forceActive` around the content. Without `unstable_forceActive` the nested root turns itself off, and every `Button` (pressto, which uses gesture-handler) in a sheet shows its ripple but never fires `onPress`. React Native's own `Pressable`, `TextInput` and scroll views are not affected.

`onDismiss` fires when the dismissal starts, not when it ends, and consumers unmount the sheet when it fires. The wrapper holds the callback until the transition ends. Without that, the native closing animation stops partway.

SDK 58's `@expo/ui` hosts RN views with corrected measurement and touch
routing ([#48969](https://github.com/expo/expo/pull/48969) and related). The
old iOS `ExpoUITouchHandlerHelper` patch from SDK 57 is no longer applied. If
emote-grid taps regress, re-check [expo/expo#48259](https://github.com/expo/expo/pull/48259)
before restoring an iOS hunk.

## Android: the `@expo/ui` and `expo-image` source builds are required

`package.json` sets `expo.autolinking.android.buildFromSource: ["^expo-image$", "^expo-ui$"]`. Each entry makes Android compile that package from source instead of using the RNRepo prebuilt, which is the only way a patch to its native code reaches the build.

- `^expo-ui$` lets `patches/@expo%2Fui@58.0.30.patch` apply. The patch adds `icon = {}` to `SegmentedButtonView.kt`. Without it, the Compose segmented control shows a checkmark that pushes the label off centre.
- `^expo-image$` lets the Android hunks of `patches/expo-image@58.0.19.patch` apply. That patch keeps the shared animation clock, and it also stops a remote image over 5 MB from failing to decode. On iOS the shared animation driver keeps an evicted image's frames for 3 s after its last view leaves the screen, and a view the frame budget cannot admit waits on its current frame and is retried once a second instead of starting a player of its own. Only views on screen hold frames in the budget, so a chat on a screen lower in the stack lets its frames age out, and a view whose frames were evicted while it was off screen takes them again when it returns. Before that, 92% of frame fills in the simulator raid run were refills of emotes that had just scrolled back in. APNG4Android's animated WebP, APNG and AVIF checks read the whole stream, which invalidates Glide's 5 MB mark. The patch turns those checks off and finds the same formats with a bounded read, so animated emotes still play. The decoder class sits in `GlideExtensions.kt` because a bun patch cannot add a new file more than two directories deep.

`patches/react-native-screens@4.30.1.patch` is iOS only, so it does not need a `buildFromSource` entry. The iOS build compiles the patched files from `node_modules`. Two fixes:

- A second form sheet opened while the first is still closing never appears, and that stack stays stuck ([expo/expo#51740](https://github.com/expo/expo/issues/51740)). `auth-sheet` and `feedback` are both on the root stack. The patch retries the modal update when the dismissal ends.
- SF Symbol tab icons can sit in the wrong place after a stack screen, until you tap a tab ([expo/expo#42364](https://github.com/expo/expo/issues/42364)). The patch asks the tab bar to lay out again when the icons are set and when the bar appears.

`patches/expo-router@58.0.33.patch` is JS only. `usePreventZoomTransitionDismissal` sends its bounds to the native view that the zoom link adds. That view can mount after the hook first runs, and the hook did not run again, so the bounds were lost and a swipe right on the live video closed the stream. The patch runs the hook again when the view mounts.

Nothing in `src/` imports `SegmentedButton` by name, so a grep makes the `@expo/ui` patch and its autolinking entry look unused. They are in use: `src/components/segmented-control/SegmentedControl.tsx` imports `@expo/ui/community/segmented-control`, and its `SegmentedControl.android.tsx` renders `SingleChoiceSegmentedButtonRow` and `SegmentedButton` from the Jetpack Compose tree. If you remove the patch or the `buildFromSource` entry, every Android segmented control shows the checkmark again.

Do not add `minSdkVersion` to the `build.gradle` of a module in `modules/`. `expo-module-gradle-plugin` already sets `minSdk` from the root project (`ProjectConfiguration.kt`). A local value would hold the module below the app the next time the app's `minSdkVersion` goes up.

## Android: `react-native-webview` is built from source

`rnrepo.config.json` puts `react-native-webview` on the Android deny list, so the build compiles it from `node_modules` and `patches/react-native-webview@14.0.1.patch` applies.

The patch adds `RNCWebView.setKeepMediaPlayingWhenHidden`. Chromium pauses a playing video when the WebView's window becomes hidden, and no script in the page can stop that or start the video again. While the flag is on, `RNCWebView` reports its window as visible, so the Twitch player keeps playing after the app leaves the foreground.

`modules/background-audio` sets the flag. `useStreamPlayerScreenLifecycle` turns it on when a live or VOD screen gets focus and Background audio is on, and turns it off on blur. If you remove the patch or the deny list entry, the build fails, because `BackgroundAudioModule` calls the patched method.

When Background audio is on and the stream is playing as the app goes to the background, `BackgroundAudioService` starts and shows a media session. The notification shade and Quick Settings then show a player with play and pause. A press sends `onRemoteCommand` to JS, and the screen pauses or plays the player.

On iOS, WebKit pauses a video when the app goes to the background. There is no public setting to stop this, but the page can start the video again. WebKit also suspends the page about 10 seconds after the sound stops, so a stall or an ad break can end playback until the user opens the app.

`BackgroundAudioModule.swift` handles both. While the stream should play, it runs a 5 second script in the page every 2 seconds. The script starts the video again if it is paused. WebKit does not suspend a page that has a pending script, and a background task keeps the app itself running through a short silence. The scripts stop on pause and on stop. They also stop when a call, another app or unplugged headphones pause the stream, because they would start it again. The page can mute itself when WebKit pauses it, so JS passes `isMuted` and the script restores that value. The module finds the WebView through `containerTag`, which stays the same when the WebView remounts.

WebKit also starts the video again when the app comes back, even if the user paused it in the background. `buildTwitchStayPausedScript` refuses that start. It stops when the user presses play, or 2 seconds after the page is visible.

`injectJavaScript` goes through the Fabric command queue, and that queue runs only when the app draws a frame. A backgrounded app draws no frames, so a script sent that way waits until the app comes back. For that reason `StreamPlayer` calls `BackgroundAudio.evaluateJavascript` on Android while the app is not active and the native build has a media session (`BackgroundAudio.hasMediaSession`). It passes the tag of the container `View` that wraps the WebView, because `findNodeHandle` fails on the react-native-webview ref. If the native code finds no WebView, or the build is older, `StreamPlayer` uses `injectJavaScript`.
