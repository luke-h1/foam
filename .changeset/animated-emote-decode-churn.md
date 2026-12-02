---
'foam': patch
---

Animated emotes in a busy chat no longer get decoded again every few seconds. An emote that scrolls off screen keeps its frames for a moment, and an emote the shared frame budget is too full to hold waits on its current frame instead of decoding on its own. In a raid test on the iOS simulator, chat used about a third less CPU, which means less heat and battery use on a device.
