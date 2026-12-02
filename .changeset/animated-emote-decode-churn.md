---
'foam': patch
---

Animated emotes in a busy chat no longer get decoded again every few seconds. An emote that scrolls off screen keeps its frames for a moment, and an emote the frame budget cannot hold waits on its first frame instead of decoding on its own. Chat uses about a third less CPU in a raid on iOS, which means less heat and battery use.
