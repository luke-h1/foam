---
'foam': patch
---

Fixed a race at startup where an expired or revoked anonymous token could stay in use when Twitch answered the validation check before the app had finished rendering. The app now always fetches a fresh token.
