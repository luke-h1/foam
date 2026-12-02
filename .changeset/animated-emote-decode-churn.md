---
'foam': patch
---

Animated emotes in a busy chat are decoded again far less often. An emote that scrolls off screen keeps its frames for a few seconds, and an emote the shared frame budget is too full to hold waits on its current frame instead of decoding on its own. In a raid test on the iOS simulator, chat used about a third less CPU. Less heat and battery use on a device is expected but not yet measured.
