---
'foam': patch
---

Android release builds no longer crash when a screen uses an Apple system color, such as the separator under Settings > About > Dev tools. The resource shrinker stripped the color resources that `@bacons/apple-colors` resolves by name at runtime. A config plugin now keeps them.
