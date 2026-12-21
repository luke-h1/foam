# Changelog

## 1.1.0 - 2026-12-21

### New

- On Android, turn on Background audio in Settings -> Other to keep a stream's audio playing when you leave the app or lock the screen.
- On Android, background audio now shows as a media player in the notification shade and Quick Settings, with the stream's name, title and thumbnail. You can pause and resume it from there.

### Fixed

- Fixed a race at startup where an expired or revoked anonymous token could stay in use when Twitch answered the validation check before the app had finished rendering. The app now always fetches a fresh token.
- On Android, Background audio now keeps a stream playing after you leave the app or lock the screen. Before, the stream stopped as soon as the app went to the background.
- Past broadcasts now use Foam's own player controls instead of Twitch's, which were oversized on phones, overlapped the back button and could open the Twitch website inside the player. You get a seek bar, 10-second skip buttons, double-tap on either side of the video to skip, and a playback speed option in the menu.
- Sheets on Android no longer cut off their left and right edges in landscape. This fixes the emote picker and the chat settings sheet. The emote picker is also taller in landscape and puts the provider tabs beside the search box, so more emotes fit on screen.
- Listing alerts from the daily Appeeky refresh now post to Discord, so we see them the day they happen. Before, they stayed in a report. The alerts cover rank drops, lost releases, category drops, low ratings and competitor moves on tracked keywords.
- Removed tests that could not catch a regression and the leftover code that only existed for them. No change to the app.
- Android release builds no longer crash when a screen uses an Apple system color, such as the separator under Settings > About > Dev tools. The resource shrinker stripped the color resources that `@bacons/apple-colors` resolves by name at runtime. A config plugin now keeps them.
- The chat box on Android stays one line tall in landscape. A long placeholder now ends with an ellipsis instead of wrapping.
- Animated emotes in a busy chat are decoded again far less often. An emote that scrolls off screen keeps its frames for a few seconds, and an emote the shared frame budget is too full to hold waits on its current frame instead of decoding on its own. In a raid test on the iOS simulator, chat used about a third less CPU. Less heat and battery use on a device is expected but not yet measured.
- Buttons inside sheets work on Android again, so you can switch between emote tabs in the emote picker.
- Switching between 7TV, Twitch and FFZ emotes now works when the keyboard is open.
- The Android app no longer asks for camera or physical activity permissions. Foam never used either.
- Updated the Expo SDK 58 packages to their latest patch releases, including expo-image and expo-router, to get their fixes.
