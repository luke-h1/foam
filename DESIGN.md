# Foam design rules

The locked rules for every screen. Load this before you touch UI. Where a rule conflicts with a general design skill, this file wins. The rationale (app audit, backlog) was removed in #915. Read it with `git show 738f49de^:research/foam-design/audit.md`.

## Theme

- One theme: `foam-dark`. `Appearance.setColorScheme('dark')` is set at boot (PR #886). Do not add light-mode branches.
- Android matches iOS colours. No Material You, no dynamic colour. Compose controls are pinned to the iOS-matched palette.

## Colour

All colours come from `theme.color` in `src/styles/themes.ts`. The `local/no-hardcoded-color` lint rule fails on a literal. A real exception gets a disable comment that says why (for example the gradient behind the player controls).

| Token                                 | Use                                                        |
| ------------------------------------- | ---------------------------------------------------------- |
| `background`                          | Every screen                                               |
| `surface`                             | Settings groups, sheets, the chat composer                 |
| `surfaceElevated`                     | A control on a surface, a selected segment                 |
| `fill`                                | Placeholders, skeletons and quiet fields on any background |
| `border`                              | Separators                                                 |
| `text`, `textSecondary`               | All text                                                   |
| `accent`, `accentPressed`, `onAccent` | The primary action, links and progress                     |
| `accentSurface`                       | Tint behind an accent state                                |
| `red`, `redSurface`                   | LIVE, errors and destructive actions                       |
| `scrim`, `ripple`, `textSelection`    | Over video, press feedback, selected text                  |
| `twitch`                              | The Twitch sign-in button and Twitch marks in chat         |

- One accent. One primary action per screen uses it.
- A selected segment is grey (`surfaceElevated`), not the accent. iOS draws its own grey segment, and Android matches it.
- Chat usernames keep their Twitch colours. Notice colours live in `chatNoticeAccents.ts` and are for chat notices only, never for buttons.

## Radius

| Token  | Value | Use                          |
| ------ | ----- | ---------------------------- |
| `sm`   | 6     | Badges and small chips       |
| `md`   | 12    | Thumbnails, inputs, controls |
| `lg`   | 16    | Cards and tiles              |
| `xl`   | 28    | Sheets                       |
| `full` | 999   | Pill buttons and avatars     |

Every rounded rectangle also sets `borderCurve: 'continuous'`. Pills and avatars may skip it. Radii are not scaled on iPad.

## Spacing

- `theme.space4`, `space8`, `space12`, `space16`, `space24`, `space32`, `space48`. Nothing between them. iPad scales them by 1.4.
- Use `gap` instead of margin stacks. ScrollView padding goes in `contentContainerStyle`.
- Anything the user can press is at least `theme.touchTarget` on each side (44 on iOS, 48 on Android), or reaches that size with `hitSlop`.
- Chat row padding, emote size, font size and line height come from `getChatScale` and `getChatTextStyles`. Never a literal in a chat renderer.

## Type

- One family: the system font (SF Pro on iOS, Roboto on Android). Do not bundle or name another text font. Code uses the `mono` variant.
- The ramp is the `type` prop of `Text`: `largeTitle` 34/41, `title` 22/28, `headline` 17/22, `body` 17/22, `subhead` 15/20, `footnote` 13/18, `caption` 12/16. One display size per screen.
- Navigation titles belong to the navigator. Tab roots use `nativeStackTabRootScreenOptions` (large title that collapses). Pushed screens use `nativeStackScreenOptions`.
- A tab root returns its list or `ScrollView` with no wrapper `View` around it, and before any sibling. UIKit collapses the large title and hides the tab bar only for a scroll view it finds there.
- Streams use full-width cards by default where people browse (Top, Category). They use compact rows by default where people look for someone they know (Following, Search).
- Counts, times and prices use `tabular` on `Text`.

## Copy

- Sentence case, as few words as possible. No exclamation marks, no emoji in chrome.
- A button is a verb: "Browse", "Try again", "Sign out".
- No subtitle that repeats the title. A settings row is one line. Add a section footer only when the user needs it to decide (data deletion, legal text, a permission).
- An error says what failed and what to do next.

## Icons

- SF Symbols through `SymbolView` on iOS and the `sfSymbolToAndroid` map for Material Symbols on Android. Tab icons pass `sf` and `md` pairs. No vector-icon packages, no emoji in chrome.

## Shadows and materials

- `boxShadow` only, never `shadow*` or `elevation`. One shadow, `theme.elevation.floating`, for UI that floats over content. Cards and rows are flat.
- Glass is for navigation and floating controls only, behind `isLiquidGlassAvailable()`, with a flat `surfaceElevated` fallback. No glass on cards or list rows. No blur views.
- Separate with space first, then a hairline, then a surface. Do not put a card inside a card.

## Motion

- Platform defaults for tabs, push, sheets and keyboard. Springs only where a finger was involved. Timed motion under 300 ms with a strong ease-out.
- Motion explains a state change. Screens and lists have no entrance animation. Skeletons are static.
- Reanimated animations follow Reduce Motion by default. Every looping animation also reads `useReducedMotion` and stops.
- Chat rows animate in only when the "New message animation" preference is on and the message is not historical.

## Haptics

- Through `src/lib/haptics.ts` only, gated by the haptics preference. One per user action: `selection` on segment and toggle changes, `impact('light')` on send and follow, `impact('medium')` on delete and on a mention (rate-limited to one per 2.5 s). Never in scroll handlers or render loops.

## Controls

- One component per job: `Text`, `Button`, `ActionButton`, `Input`, `EmptyState`, `SettingsSection` with its rows, `BottomSheet`. Look there before you write a new one.
- Native first: `@expo/ui` Form, Switch, Picker, SegmentedControl, context menus, system share sheet and image picker. Chat sheets are custom `@expo/ui` bottom sheets with detents and a grabber, never `ActionSheetIOS`. Toasts stay on sonner-native.
- A setting with a list of choices is one row that shows the current value and opens a menu. Use a segmented control only to switch between two views.

## States

- Every data screen ships loading (static skeleton that matches the final shape, or the system spinner), empty (one line, plus one action when there is one), error (inline, specific, with "Try again") and long content (`numberOfLines` on titles and names).
- Destructive actions confirm with a system alert on both platforms.

## Numbers and text

- Viewer counts `12.4K`, uptime `3h 12m`, dates localised. Usernames and channel names are selectable where copying is useful.
