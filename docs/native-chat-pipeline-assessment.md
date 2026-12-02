# Native chat pipeline: what it costs and what it buys

Date: 2026-12-02. Checkout: `main` at `95fef0f9`. No file in the checkout was changed. Jest, builds and devices were not run. Every number below comes from a file in the repo, the bench worktree or a PR comment, and the source is named next to it.

This builds on `docs/live-stream-uikit-assessment.md`. That document concluded that a UIKit screen helps chat only if the pipeline moves to Swift. This document tests that conclusion.

## Verdict

Do not move the pipeline to native. Option A (native pipeline, React Native rows) removes less than 1 % of the JS thread at the highest rate the app accepts, and the repo already measured and rejected this move once. Option B (native rows) attacks the part that is slow under raid load, which is the main thread, but it is a second renderer and a large, unmeasured bet.

The strongest reasons:

1. The pipeline is cheap. The chat performance audit records ingest stages 1 to 5 at about 10.5 µs per message, which is 0.16 % of the JS thread at the 150 msg/s rate limit. The same entry records that copying a 150-message token batch across threads costs as much as tokenising it, or more (`.claude/skills/foam-chat-performance-audit/SKILL.md`, "Already solved" table, row "Move parse, tokenize or collection builds off the JS thread", evaluated 2026-11-13).
2. With no pipeline at all, React Native already holds 59.6 to 60.0 JS fps in release. The nitro bench feeds pre-parsed messages straight into the production `ChatList` and `ChatRowItem`. At 191 msg/s the JS thread runs at 59.61 fps, but the main thread drops to 53.92 fps with 52 long frames (`docs/nitro-ui-trial-port.md`, raid-120-plus-80-burst table). The raid loss is on the main thread, where no pipeline code runs.
3. On a release iPhone 17 Pro with the full pipeline running, the medium flood (60 msg/s) already runs at 59 to 60 JS fps (`SKILL.md`, F14 and F15 entries). There is no JS frame rate left to win at that load.

Confidence: medium-high for option A. The per-message cost was measured on V8 `--jitless`, not on Hermes, and the source report (`.claude/perf/offthread-evaluation.md`) is not in the checkout. Low for option B, which has no measurement inside Foam.

## 1. The pipeline as it is

### Stages

The stage names come from `docs/CONTEXT.md` ("Ingest"), and the marks live in `src/lib/chatPerfMarks.ts`.

| Stage                          | What runs                                                                                                                                                                                                                                                         | Code                                                                                                                                                  |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Socket                         | React Native `WebSocket` to `wss://irc-ws.chat.twitch.tv:443` (or `ws://localhost:6667` in e2e mode). A chunk arrives in `handleMessage`, which calls `client.handleChunk`                                                                                        | `src/components/chat/hooks/use-twitch-chat.ts`, `src/hooks/ws/use-websocket.ts`                                                                       |
| `line_received`                | Line split and PING handling                                                                                                                                                                                                                                      | `src/components/chat/util/irc-client/consumeIrcLines.ts`                                                                                              |
| Parse and route                | `parseIrcMessage`, `parseIrcTags`, `routeIrcMessage` to per-command handlers                                                                                                                                                                                      | `src/utils/chat/irc-protocol/`, `src/components/chat/util/irc-client/createIrcClient.ts`                                                              |
| Message build                  | `createBaseMessage` with `pendingEmoteParse: true`, `createUserNoticeMessage`, CLEARCHAT and CLEARMSG moderation, room state, system messages. Reads `getPreferences()` (`chatTimestampFormat`, `deletedMessageStyle`, `ignoreClearChat`, `showJoinPartMessages`) | `src/components/chat/util/createChatIrcHandlers.ts`, `src/utils/chat/message-handlers/`                                                               |
| Mention haptics and highlights | Mention scan and custom highlight match at ingest, then `triggerMentionHaptic`                                                                                                                                                                                    | `src/components/chat/hooks/use-chat-session.ts`                                                                                                       |
| Delay queue                    | Max 1000. Ramps the user's chat delay                                                                                                                                                                                                                             | `src/components/chat/util/chat-delay/`                                                                                                                |
| `buffered`                     | `MessageBuffer` with a dedup index keyed by `getChatMessageStoreId`                                                                                                                                                                                               | `src/components/chat/util/messageBuffer.ts`                                                                                                           |
| Flush cadence                  | 100 ms iOS, 150 ms Android, 180 ms raid, 250 ms when scrolled up. Commit caps of 8 to 24 per flush on iOS. Flushes wait while the user scrolls or holds a row                                                                                                     | `src/components/chat/util/chat-flush-cadence/`, `src/components/chat/util/chatIngestController.ts`                                                    |
| `drained` and processing       | `finalizeBufferedMessage` runs emote, badge, GIF and cheermote resolution at commit time (`resolveMessageEmoteTokens`, `processEmotes`, `getMessageBadges`)                                                                                                       | `src/components/chat/hooks/use-chat-message-processing.ts`, `src/store/chat/actions/resolveMessageEmoteTokens.ts`, `src/utils/chat/emoteProcessor.ts` |
| `committed`                    | `addMessages` in `startTransition`: dedup, `seq`, cached sender colour, index maps, mention login registration, front-trim, one `chatStore$.messages.set`, deferred MMKV write of recent messages                                                                 | `src/store/chat/actions/messages.ts`                                                                                                                  |
| Enrichment                     | Re-resolution after a 7TV emote set change, visible-row 7TV badge and personal emote hydration, shared-chat badge refresh                                                                                                                                         | `src/store/chat/actions/message-enrichment.ts`, `src/store/chat/actions/visible-asset-hydration.ts`                                                   |
| Render-time filter             | Search, hidden users, hidden phrases, mentions-only. WeakMap caches keyed by message object                                                                                                                                                                       | `src/components/chat/util/visibleMessages.ts`                                                                                                         |

The ingest controller reads four list states on every message or flush: `isAtBottom`, `isScrollingToBottom`, `isUserActivelyScrolling` and `isRowTouchHeld` (`src/components/chat/hooks/use-chat-messages.ts`). The visible-asset hydration pass runs on the list's viewable items (`handleViewableMessagesChange` in `use-chat-message-processing.ts`). Both tie the pipeline to the list.

### Size and tests per area

Source lines exclude tests, fixtures and stories. "Tests" are `test(`/`it(` declarations in test files whose name matches a source file in the group. Counted with a script over `src/` at `95fef0f9`.

| Area                                                  |   Files |      Lines | Matched test files |   Tests |
| ----------------------------------------------------- | ------: | ---------: | -----------------: | ------: |
| Socket and IRC client                                 |       8 |      1,177 |                  6 |      34 |
| IRC protocol and tags                                 |       9 |        494 |                  8 |      52 |
| Message handlers, room state, notices                 |      34 |      1,895 |                 20 |     136 |
| Ingest controller, buffer, delay, cadence, rate limit |      16 |      1,167 |                 12 |     103 |
| Emote, badge, cheermote, GIF and link resolution      |      32 |      2,583 |                 22 |     132 |
| Mentions, colours, highlights                         |      28 |        813 |                 15 |      48 |
| Identity, window and store commit                     |      10 |      1,484 |                  5 |      42 |
| Enrichment, 7TV deltas, cosmetics, 7TV WebSocket      |      12 |      3,825 |                 10 |     108 |
| Render-time filters and body scan                     |       7 |        462 |                  5 |      22 |
| **Total**                                             | **156** | **13,900** |            **103** | **677** |

Not in the total: chat types in `src/types/chat/` (1,152 lines), emote and 7TV sanitisers in `src/utils/emote/` and `src/utils/seven-tv/` (3,030 lines), and the emote fetch services and channel load (2,440 lines). A further 43 test files with 516 tests import pipeline modules as integration tests (overlapping the 677).

The whole repo has 2,427 test declarations in 404 files today. `PERF_REPORT.md` (read with `git show 6649f752^:PERF_REPORT.md`, line 3) records 10,140 executed tests on 2026-08-10, when the static count was 2,232. Parametrised tests account for the difference.

### Consumers beyond the list

| Consumer                                        | What it reads                                                                                                                                                  | Code                                                                                                                                    |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Message list                                    | `useMessages()` then `getVisibleMessages`                                                                                                                      | `src/components/chat/components/ChatMessagePane.tsx`                                                                                    |
| Search, hidden users and phrases, mentions-only | The committed window, WeakMap caches on message and token array identity                                                                                       | `src/components/chat/util/visibleMessages.ts`                                                                                           |
| Row renderer reply lookup                       | `messages$.peek()`                                                                                                                                             | `src/components/chat/hooks/use-chat-row-renderer.tsx`                                                                                   |
| User card message history                       | `chatStore$.messages.peek()`                                                                                                                                   | `src/components/chat/components/UserActionSheet.tsx`                                                                                    |
| Composer mention autocomplete                   | Mention chatter index filled at commit (`registerMentionChatter`)                                                                                              | `src/utils/chat/resolve-mention-login/`, `src/store/chat/actions/mention-login-lookup.ts`                                               |
| Composer emote rail and emote sheet             | The resolved emote sets in the store                                                                                                                           | `src/components/chat/components/chat-composer/EmoteSuggestionRail.tsx`, `src/components/chat/components/emote-sheet/`                   |
| Preferences preview                             | `processEmotes` directly (ADR-0011)                                                                                                                            | `src/screens/preferences/components/ChatPreferencesPreview.tsx`                                                                         |
| Pinned message banner                           | Its own Helix and EventSub data, not the window                                                                                                                | `src/components/chat/hooks/use-pinned-chat-message.ts`                                                                                  |
| Moderation                                      | `removeChatMessageById`, `moderateChatMessagesByLogin` over buffer, delay queue and store                                                                      | `chatIngestController.ts`                                                                                                               |
| 7TV EventAPI                                    | Emote set deltas trigger a scoped reprocess. Paints and badges go to `chatStore$.paints`, `userPaintIds`, `badges`, `userBadgeIds`, which rows read by user id | `src/components/chat/hooks/use-seven-tv-ws.ts`, `src/store/chat/actions/seven-tv-emote-delta.ts`, `src/store/chat/actions/cosmetics.ts` |
| Channel points                                  | Reward titles from tags and EventSub                                                                                                                           | `src/store/chat/actions/channelPointRewardTitleStore.ts`                                                                                |
| Recent messages on rejoin                       | `recentMessagesByChannel` in MMKV, 80 per channel                                                                                                              | `src/store/chat/observables/recent-messages-persistence.ts`                                                                             |
| Unread pill                                     | `incrementChatUnread` per flush                                                                                                                                | `src/store/chat/actions/chat-unread.ts`                                                                                                 |
| Debug log                                       | `chatStore$.messages.peek()`                                                                                                                                   | `src/store/chat/actions/chat-debug-log.ts`                                                                                              |
| Dev chat-perf suite                             | Injects at `onMessage` (after line parse) and reads window length                                                                                              | `src/dev/image-benchmark/hooks/use-synthetic-chat-flood.ts`, `use-chat-perf-suite.ts`                                                   |

Rows read only ten `userstate` fields: `username`, `user-id`, `color`, `login`, `room-id`, `source-room-id`, `returning-chatter`, `reply-parent-msg-id`, `first-msg`, `gifs` (ripgrep over `src/components/chat`, `src/screens` and `src/utils/chat/derive-chat-body`).

## 2. What the JS thread spends on the pipeline

### What the repo records

| Measure                                                                   | Value                                                                      | Build                                 | Source                                                                                                             |
| ------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Ingest stages 1 to 5 (socket, parse, gate, buffer, emote and badge parse) | about 10.5 µs per message, 0.16 % of the JS thread at 150 msg/s            | V8 `--jitless` as a Hermes proxy      | `SKILL.md`, "Already solved" table. The cited report `.claude/perf/offthread-evaluation.md` is not in the checkout |
| Copy of a 150-message token batch across threads                          | `structuredClone` 0.27 to 0.30 ms against a 0.15 to 0.23 ms tokenize       | JIT engines                           | same row                                                                                                           |
| Store commit, 120-message seed plus 80-message burst                      | 0.64 to 0.87 ms per run (3 to 4 µs per message)                            | Reassure, Node, local                 | `.reassure/current.perf`                                                                                           |
| Same, on the CI runner                                                    | 1.96 ms (about 10 µs per message)                                          | Reassure, GitHub runner               | Chat performance comment on PR #998 (`gh pr view 998 --comments`)                                                  |
| Full line-to-commit pipeline, 240 raw PRIVMSG lines                       | 22.94 ms (about 96 µs per line, with jest spies and `renderHook` overhead) | Reassure, GitHub runner               | PR #998 comment, test in `src/components/chat/util/__tests__/chatIngestPipeline.perf-test.ts`                      |
| `resolveMessageEmoteTokens`, 120 lines                                    | 0.52 to 0.55 ms (about 4.5 µs per line)                                    | Reassure, local                       | `.reassure/current.perf`                                                                                           |
| `findBadges`, 120 users                                                   | 0.21 ms                                                                    | Reassure, local                       | `.reassure/current.perf`                                                                                           |
| `messages.set` at the 150 window                                          | about 8.7 µs per flush                                                     | Node, production mode                 | `PERF_REPORT.md` at `6649f752^`, commit `76f1e0d8` row                                                             |
| Render 26 visible `ChatRow`s                                              | 3.9 to 5.3 ms local, 15.4 ms CI                                            | Reassure, react-test-renderer         | `.reassure/current.perf`, PR #998 comment, `src/components/chat/__tests__/Chat.perf-test.tsx`                      |
| React commit per update, pre-parsed rows, production `ChatList`           | median 1.8 ms (stream-60), 1.92 ms (raid-191)                              | Release, iPhone 18 Pro simulator      | `foam-nitro-bench/docs/nitro-ui-trial-port.md`                                                                     |
| JS thread busy, synthetic flood                                           | 56 % at 60 msg/s, 97 % at 120 msg/s                                        | Dev build, simulator                  | `SKILL.md`, "Synthetic flood numbers from 2026-11-14"                                                              |
| JS fps, production JS against dev JS, same flood                          | 52 fps against 10 fps                                                      | `--no-dev --minify` on the dev client | `SKILL.md`, F11                                                                                                    |

What the repo does not record:

- No release-build Hermes number per message or per flush. The 10.5 µs figure is V8 `--jitless`.
- No recorded `chat.ingest_to_commit` stage timings. `src/lib/chatPerfMarks.ts` emits them behind `EXPO_PUBLIC_PERF_MARKS=1`, but no result file exists in the repo, `bench-results/` or `.claude/perf/`.
- No recorded on-device results for `src/dev/chat-hotspot-bench/scenarios.ts`. Only the Reassure (Node) runs of the same fixtures exist.
- No release-device JS fps for the heavy flood. The release-device entries in `SKILL.md` (F14, F15, F16) give medium-flood JS fps (59 to 60) and process CPU only.

### What the Time Profiler exports show

Hermes frames in these traces carry no JS function names. A search for `emote`, `resolve`, `parseIrc`, `legend`, `reconcile` and `addMessages` in the frame names of `foam-chat-ohnepixel-steady-native-time-profile.xml` and `foam-chat-stress-xqc-time-profile.xml` finds only UIKit, Yoga and Fabric symbols. So the traces cannot split the pipeline from React reconciliation. They can split the JS thread into interpreter, GC and Fabric work. I classified each "Running" JS-thread sample by its leaf-most Hermes, GC, Fabric or Yoga frame (with a one-off script that is not in the repo).

| Trace (all dev builds, simulator, May 2026)                                                | Interpreter (pipeline plus React) | Fabric commit | Fabric layout |     GC |
| ------------------------------------------------------------------------------------------ | --------------------------------: | ------------: | ------------: | -----: |
| `docs/profiles/chat/foam-chat-ohnepixel-steady-native-time-profile.xml`                    |                            57.4 % |        16.3 % |        12.2 % | 10.3 % |
| `docs/profiles/chat/foam-chat-ohnepixel-post-worklet-removal-warm-native-time-profile.xml` |                            57.1 % |        13.7 % |        11.5 % | 14.9 % |
| `docs/profiles/chat/foam-chat-stress-cinna-sustained-time-profile.xml`                     |                            67.6 % |         3.9 % |           0 % | 12.5 % |

At least 24 to 29 % of the JS thread in the steady traces is Fabric commit and layout. That is render work that a native pipeline cannot remove. The pipeline is a part of the interpreter share, together with React reconciliation.

One historical trace pair cuts the other way. In May, a variant ran message processing on a worklet runtime (`chat-message-processor_queue` thread). Over 15.3 s the JS thread had 1,459 running samples in `foam-chat-stress-cinna-sustained-time-profile.xml`, 854 in `foam-chat-stress-cinna-worker-sustained-time-profile.xml` and 423 in `foam-chat-stress-cinna-nitro-sustained-time-profile.xml`. These were live captures with no fixed load, in dev builds, before the August and November ingest work (raid-burst flush 2.4 ms to 0.6 ms, `PERF_REPORT.md` commit `eacbe6e4`; F4, F5, F8, F9 in `SKILL.md`). The repo kept no record of why the worker path was removed, only the `post-worklet-removal` trace names. Treat this pair as the case for the pipeline mattering in dev builds, not as a current number.

### Per-flush bound

Use release numbers where they exist and the measured micro numbers elsewhere.

| Load                   | Messages per flush |         Pipeline (stages 1 to 6) per flush | React commit per flush |
| ---------------------- | -----------------: | -----------------------------------------: | ---------------------: |
| 60 msg/s, 100 ms flush |            about 6 |  6 x (10.5 + 3 to 10) µs = 0.08 to 0.12 ms |          1.8 ms median |
| 191 msg/s raid         |           about 19 | 19 x (10.5 + 3 to 10) µs = 0.26 to 0.39 ms |         1.92 ms median |

Pipeline: `SKILL.md` (stages 1 to 5) plus Reassure store commit (`.reassure/current.perf`, PR #998). React commit: `nitro-ui-trial-port.md` (release simulator, pre-parsed rows, no paints). The rate limiter caps live ingest at 150 msg/s (`SKILL.md` ledger stage 3, `src/utils/chat/chatIngestRateLimiter.ts`).

So in release terms the pipeline is roughly 5 to 20 % of the JS work per flush, and about 0.1 to 0.4 % of JS thread time. If Hermes runs this code 2 to 3 times slower than V8 `--jitless`, the share rises to about 10 to 40 % of the per-flush work, and stays under 1.5 % of JS thread time.

## 3. Native boundary design

### Option A: native pipeline, React Native list

Swift owns the socket, line parse, message build, delay queue, buffer, cadence, resolution and the window. JS keeps a mirror of the window in `chatStore$.messages` so every consumer in section 1 works unchanged.

Interface (Nitro, because `react-native-nitro-modules` 0.37.2 is already in `package.json` through MMKV; an Expo Module works the same way with `Events`):

```ts
interface ChatPipeline extends HybridObject<{
  ios: 'swift';
  android: 'kotlin';
}> {
  connect(config: ChatConnectConfig): void;
  disconnect(reason: string): void;
  send(channel: string, text: string, replyParentMsgId?: string): void;
  setPreferences(prefs: PipelinePreferences): void;
  setListState(state: ListState): void;
  setEmoteCollection(channelId: string, collection: ArrayBuffer): void;
  applyEmoteSetDelta(channelId: string, delta: EmoteSetDelta): void;
  setBadgeSets(channelId: string, sets: ArrayBuffer): void;
  setCheermotes(channelId: string, cheermotes: ArrayBuffer): void;
  setUserCosmeticBadges(entries: UserBadgeEntry[]): void;
  injectLines(lines: string): void;
  onFlush(listener: (batch: FlushBatch) => void): void;
  onSystemEvent(listener: (event: ChatSystemEvent) => void): void;
}

interface FlushBatch {
  windowVersion: number;
  appended: MessageDescriptor[];
  frontTrim: number;
  patches: MessagePatch[];
  removedIds: string[];
  unreadDelta: number;
  arrivedInBurst: boolean;
}
```

What crosses and how often:

| Direction    | Payload                                                                              | Rate                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Native to JS | `FlushBatch`                                                                         | One per flush: up to 10/s on iOS, 6.7/s on Android, 4/s when scrolled up (`pickFlushDelay.ts`)            |
| Native to JS | System events: join, part, reconnect, room state, dropped-message reports for Sentry | Rare                                                                                                      |
| JS to native | `setListState` (at bottom, scrolling, touch held, scrolling to bottom)               | On each state change, not per frame. Today the controller reads these refs synchronously on every message |
| JS to native | Preferences, auth token                                                              | On change                                                                                                 |
| JS to native | Emote, badge and cheermote collections                                               | On channel load and on each 7TV delta                                                                     |
| JS to native | `injectLines`                                                                        | Recent-messages replay on join, dev floods, e2e                                                           |

`MessageDescriptor` must carry what `ChatRowItem` and the consumers read today: `id`, `seq`, `committedAt`, `message_id`, `message_nonce`, `sender`, `channel`, `timestamp`, the ten `userstate` fields above plus `badges-raw`, `mod`, `display-name` and `bits`; `message` as a flat token list (kind, content, url, width, height, aspect ratio, provider, emote id, zero-width overlays, mention login and colour, link url, cheermote tier and colour, GIF id, `stvEvents` for emote added and removed rows); resolved `badges`; `cachedSenderColor`; reply fields (`replyParentLogin`, `replyBody`, `parentDisplayName`, `parentColor`); the flags (`isAction`, `isAnnouncement`, `isHighlightedMessage`, `isChannelPointRedemption`, `isSpecialNotice`, `isTwitchSystemNotice`, `isSharedChatDuplicated`, `isHistorical`, `arrivedInBurst`, `moderationNotice`); and `notice_tags` for USERNOTICE variants (`src/types/chat/irc-tags/usernotice.ts`, 226 lines of variant tags). The shape is `AnyChatMessageType` in `src/types/chat/chatMessage.ts`. `FoamNitro/src/bench/benchProtocol.ts` (`BenchChatMessage`) is a smaller precedent of the same flat shape.

Caches:

- Emote and badge images are already shared. expo-image (SDWebImage, patched shared display link) decodes and caches them natively, keyed by URL. Nothing changes.
- Emote collections must exist twice. JS still needs them for the emote sheet, the composer emote rail and the preferences preview. Native needs them to resolve. The audit records that the emote Map build is under 1 ms and its copy costs 15 to 20 times that (`SKILL.md`, same row). A full push happens on channel load; 7TV deltas are small.
- Paints and 7TV badges can stay in JS for this option. Rows look them up by user id from `chatStore$.paints` and `userPaintIds` at render time. Only the commit-time badge lookup (`getUserBadge`) and personal emotes need pushing.
- 7TV EventAPI stays in JS (`use-seven-tv-ws.ts`). Its emote deltas go to `applyEmoteSetDelta`. Native runs the scoped reprocess (`pickEmoteReprocessScope.ts`, threshold 32 names) and sends `patches` in the next flush.

Legend State subscribers: a JS `applyNativeFlush(batch)` appends `appended`, trims `frontTrim` from the front, applies `patches` and calls `chatStore$.messages.set` once, the same as `appendToMessageWindow` in `messages.ts` today. Only new and patched messages cross, so existing message objects keep their identity. That keeps the WeakMap caches in `visibleMessages.ts` and `scanChatBody` valid, which ADR-0010 requires. The JS index maps (`messageIdToIndex`, `messageKeyToIndex`) stay in JS for `getMessageById` and `UserActionSheet`.

What cannot move:

- The preference store. `src/store/preference-store.ts` is the only owner of `preferences$` (AGENTS.md). Native gets a pushed snapshot.
- Auth (`useAuthContext`) and the token refresh reconnect.
- The list state. LegendList owns scroll and viewability in JS. The visible-asset hydration pass depends on viewable items.
- Navigation lifecycle (`beforeRemove` to `resetChannelSession('leave')`, `src/store/chat/actions/channel-session.ts`).
- Haptics. Calls must go through `src/lib/haptics.ts` so the `hapticFeedback` preference applies. A native mention haptic either calls back into JS or reads a pushed preference.
- Sentry reporting (`reportDroppedChatMessages`, `reportUnrenderableNotice`).
- The emote resolver for the preferences preview. ADR-0011 says `processEmotes` is the only resolver and the preview predicts live chat. A Swift resolver is a second implementation, which is the drift ADR-0011 records and deleted. The preview must call native synchronously, or ADR-0011 has to be reopened.

Tests: the 677 direct unit tests and the 516 integration tests would test a JS path that no longer runs in production. The repo has no Swift test target for app code. A parity harness is the minimum: run the deterministic replay corpus (`src/dev/image-benchmark/irc-fixture-messages.ts`, `src/components/chat/util/__tests__/__fixtures__/chatIngestPipeline.fixture.ts`) through the TS pipeline, save the committed descriptors as golden files, and diff the Swift output against them in CI. It catches drift, but it does not replace the behaviour tests (moderation, delay, dedup, cadence under scroll).

### Option B: native pipeline and native rows

B1, a Fabric native component per row. React still reconciles one host component per row. The row draws text, emotes and badges itself (an `NSAttributedString` with `NSTextAttachment` emotes, using the patched expo-image animation driver). Crossing: the descriptor as Fabric props per mounted or recycled row. This is the step `PERF_REPORT.md` names ("a native Fabric chat-row component taking a flat serialized message descriptor").

B2, a native `UICollectionView` owns the list. JS sends nothing per flush. Native owns the window, cadence, scroll, anchoring and recycling. JS keeps a mirror only for consumers. Native emits `onRowLongPress(messageId)`, `onRowPress`, `onScrollStateChange`, `onUnreadChange`, and JS opens sheets through `store/chat/actions/chat-overlays`. Search and filters move native or get pushed as rules.

What option B adds on top of option A:

- A native copy of the row renderer: 102 files, 9,395 lines in `src/components/chat/components/chat-message/`, with 235 tests. This includes Skia painted usernames, cosmetic badges, reply quotes, 20-plus notice kinds and the `chatScale` density and font ramp. AGENTS.md requires every row size to come from `getChatScale`. A native row must read the same ramp, for example from constants generated from `src/components/chat/components/chat-message/util/chatScale.ts`.
- Skia paints are recorded on the JS thread today (`SKILL.md`, F2). A native row needs a native paint renderer.
- Storybook stories (`ChatRow.stories.tsx`, `ChatNotices.stories.tsx`) and the Reassure render tests (`chat-node-kinds.perf-test.tsx`, `Chat.perf-test.tsx`) stop covering the production row.
- Accessibility, long press (`useChatRowLongPress`), text selection and the entrance animation need native versions.

Still in React Native: the sheets (`ChatOverlayLayer`), the composer, navigation, the theme and DESIGN.md tokens, preferences.

## 4. The gain, honestly

Option A removes the pipeline's share of the JS thread and adds a crossing.

- Removed: 0.08 to 0.39 ms per flush, which is 0.1 to 0.4 % of JS thread time at 60 to 191 msg/s (section 2 table).
- Added: materialising `FlushBatch` as JS objects. The audit measured a cross-thread copy at about the same cost as the tokenize it replaces (`SKILL.md`). Nitro creates a fresh JS object per struct, so each new message and each token is still a JS allocation on the JS thread. ADR-0010 sets the per-message allocation budget at "effectively zero"; the descriptor allocation is a new cost that the current path does not have, because today the tokens are allocated once and interned (`SKILL.md`, F4).
- Net: between 0 and about 0.3 ms per flush. Against a 16.67 ms frame and flushes every 100 to 180 ms, that does not change frame rate.

The release measurements agree:

- With the pipeline running, the medium flood holds 59 to 60 JS fps on a release iPhone 17 Pro (`SKILL.md`, F14).
- With no pipeline at all, the JS thread holds 59.61 fps at 191 msg/s on a release simulator, while the main thread falls to 53.92 fps with 52 long frames and a p95 frame interval of 34 ms (`nitro-ui-trial-port.md`). Option A changes nothing on the main thread.

Option B is the only option aimed at the measured loss. The Nitro UI trial is the nearest proxy: native cells bound on the main thread. Under raid it held 57 to 58 fps with 13 to 24 long frames against React Native's 54 fps and 52. For single updates it was slower: 39 ms to the presented frame against 16 ms for one appended row (`nitro-ui-trial-port.md`). That trial had no paints, notices, replies or moderation, and Nitro UI is a different renderer, not a UIKit list inside Foam. So the gain for option B is plausible under raid load and unproven everywhere else.

Uncertainty:

- The 10.5 µs figure is V8 `--jitless`, from a report that is not in the checkout. Hermes may be 2 to 3 times slower. Even at 3 times the bound stays under 1.5 % of the JS thread at 150 msg/s.
- No release-device heavy-flood JS fps exists. If heavy floods drop JS frames in release, the cause could still be React commit work, which option A does not remove.
- The May worker traces showed 41 % fewer JS-thread samples with off-thread processing in dev builds. Dev Hermes inflates JS cost about 5 times (52 fps against 10 fps, `SKILL.md` F11), and the ingest path was cut several times since.
- The nitro bench ran on a simulator at 60 Hz, once per arm for Nitro UI and twice for React Native.

## 5. Cost and risk

### Engineering size

Basis: 13,900 lines in the port set, plus about 1,150 lines of types and the sanitisers the resolver needs. A careful port with parity tests at 400 to 600 lines per engineer-day, plus fixed work for the bridge, the JS mirror and device QA.

| Work                                                                               | Estimate                                                                                                                                            |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Option A, Swift core                                                               | 5 to 7 weeks                                                                                                                                        |
| Bridge, JS mirror, list-state plumbing, parity harness                             | 3 to 4 weeks                                                                                                                                        |
| Device QA (moderation, delay, reconnect, raids, scroll anchoring, recent messages) | 2 weeks                                                                                                                                             |
| **Option A, iOS only**                                                             | **about 10 to 13 weeks**                                                                                                                            |
| Android in Kotlin                                                                  | plus 6 to 9 weeks, or write the core once in C++ (Nitro supports C++ hybrid objects) for about 1.2 times the Swift cost and keep one implementation |
| Option B1 or B2 row renderer, per platform                                         | plus 8 to 12 weeks (9,395 lines of row code, Skia paints, notices)                                                                                  |

### Android parity

Android runs the lower flush budget (`isLowFlushBudgetPlatform.ts`) and the weakest numbers: raid JS fps 9 on a dev emulator (`PERF_REPORT.md`, 2026-08-11) and 56 to 59 % JS thread CPU in Flashlight (`bench-results/baseline/chat-raid.json`, `bench-results/fix1-links/chat-raid.json`). Swift-only would leave Android on the TS pipeline, which means two pipelines with different behaviour. Tech debt item 31 (`docs/tech-debt-register.md`) already notes that Android is hard to test.

### OTA loss

27 commits touched the pipeline folders between 2026-09-01 and 2026-12-02, 6 of them fixes (`git log --since=2026-09-01 -- src/components/chat/util src/utils/chat src/store/chat src/components/chat/hooks`). A native pipeline changes the fingerprint on each of those, so each ships as a store build instead of an OTA (`docs/CONTEXT.md`, "Deploy decision" and "Fingerprint").

### Test coverage

About 1,000 pipeline tests (677 direct, 516 integration, with overlap) would cover a JS path that production no longer runs. A golden-file parity harness keeps the output honest but does not cover state-machine behaviour.

### ADR history

- ADR-0010: the native boundary must keep cadenced commits, one identity, content-keyed collections and the near-zero allocation budget. The descriptor materialisation spends the allocation budget.
- ADR-0011: a Swift resolver is a second resolver.
- ADR-0006: "the Nitro renderer's removal was itself a perf win". `PERF_REPORT.md` also records that a native rewrite "would have bought none of these wins any cheaper", and that the measured hot costs were JS-side and fixable in place.
- `SKILL.md` lists "Move parse, tokenize or collection builds off the JS thread (worklet Worker runtime, JSI or Nitro tokenizer)" as already evaluated and rejected. Reopening it needs a release-device number that contradicts the 0.16 %.

### FoamNitro

`../FoamNitro` is a separate Nitro UI app, not a module. It has no pipeline: `src/bench/chatBench.fixture.ts` holds pre-parsed messages. Its two Nitro modules are `Modules/AnimatedImage` (ImageIO decodes every frame once per URL into a `UIImageView`) and `Modules/BenchProbe` (marker stamps and a `CADisplayLink` frame probe). Nothing in it can host Foam's pipeline. What is reusable:

- The flat descriptor shape (`BenchChatMessage` in `src/bench/benchProtocol.ts`) as a starting point for `MessageDescriptor`.
- The measurement method. The bench worktree already ports the probe into Foam as an Expo Module (`foam-nitro-bench/modules/bench-probe/`) and adds the `foam://dev-tools/nitro-bench?auto=1` route (`src/screens/dev-tools/NitroBenchScreen.tsx`).
- Do not reuse `AnimatedImage` for a Foam native row. It preloads every frame, which the expo-image patch moved away from on purpose (`SKILL.md`, F16 lazy frame fill and F15 96 MB budget).

## 6. Recommendation and first experiment

Do not port the pipeline. Spend the first effort on a measurement that bounds option A for free, then, only if raid frame rate is worth a renderer bet, prototype one native row.

### Experiment 1: bound option A without writing Swift (1 to 2 days)

- Change: add a "pre-parsed replay" mode to the chat-perf flood. Record the committed messages from one normal suite run, then replay the same messages at the same timestamps straight into `addMessages` (or the ingest controller after finalize), skipping the IRC parse, message build and resolution. This is the pipeline-free arm. Its JS gain is the most option A could ever buy, before any crossing cost.
- Tool: the chat-perf dev screen, `foam://dev-tools/chat-perf?suite=1`, on a Release build on the connected iPhone, with the A/B/B/A protocol and discarded warm-up runs from `SKILL.md` ("Release A/B on the connected iPhone"). Turn on `EXPO_PUBLIC_PERF_MARKS=1` in one extra run to record `chat.ingest_to_commit` for the first time.
- Metric: JS fps, JS long frames, dropped frames and ui-jank for the medium and heavy phases (`src/dev/image-benchmark/chat-perf-suite.ts`), plus JS thread CPU.
- Decision rule (ADR-0010): if the heavy-phase JS fps and dropped frames do not move past run-to-run noise over 3 interleaved runs each, close option A for good.

### Experiment 2: one native row, only if raid frame rate still matters (2 to 3 weeks)

- Component: `ChatRowNativeView`, an Expo Module Fabric view in Swift (Expo Modules is the existing pattern in `modules/`). Props: a flat descriptor of timestamp, badges, username colour, text runs, mention and link runs and emote attachments. It draws one `NSAttributedString` with `NSTextAttachment` emotes and uses expo-image's patched animation driver. Sizes come from `getChatScale`.
- Scope: plain-text, mention and static-emote rows only, behind a dev-tools switch, rendered from `renderItem` inside the existing `ChatList`. The pipeline, LegendList and the store stay in TS.
- Tool: the `nitro-bench` route on branch `bench/nitro-ui-chat-list`, which already has the `BenchMarker` probe and the raid-120-plus-80-burst scenario. Run React Native rows against native rows on a physical iPhone in Release.
- Metric: main-thread long frames and p95 frame interval in raid-120-plus-80-burst, and update-to-presented-frame median and p95 in append-1 and burst-20. The current React Native baseline is 52 long frames, 34.23 ms p95 interval and 16 ms append-1 median (`nitro-ui-trial-port.md`).
- Decision rule: the native row must cut main-thread long frames in raid by more than the run-to-run spread, and must not lose the append-1 median. If it does not, stop. A full native list (B2) cannot beat a result its main candidate did not show.

### Before either

The previous assessment's open question still stands: which thread causes the 18.6 % slow-frame rate on the iOS live stream screen. Experiment 1 answers the JS half of it for chat.
