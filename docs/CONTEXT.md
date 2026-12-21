# Context: foam domain language

Domain vocabulary for foam, split by area: the GitHub Actions release pipeline
(`.github/` + `scripts/workflows/`), the live-channel domain, and the chat and
emote domain (`src/`). Architecture terms (module, seam, adapter, depth)
follow the `codebase-design` skill. Terms marked ⚠ carry a naming finding -
two names for one concept, or one name for two.

## Release & CI terms

**Variant** — a build flavour: `production`, `internal`, `testflight`, `preview`.
A variant determines its EAS channel, Sentry dist, human release label, and git
tag suffix. The single source of truth is `scripts/workflows/variant.ts`
(table + `sentryDistFor`/`variantLabel`/`appendVariant`),
exposed to YAML and bash via the thin `variant-cli.ts` entry. Do not re-derive
variant mappings inline in YAML ternaries or bash `case` blocks.

**Distributed build** — an ad hoc IPA or an APK of the `internal` or
`production` variant, uploaded to builds.tightlog.com for install on test
devices. The `internal-preview` and `production-preview` EAS profiles build it.
Run `bun run build:local -- <variant> <platform> --upload` or the
`distribute-build.yml` workflow. Both upload with `scripts/dropper.sh`. ⚠ The
`*-preview` EAS profiles are not the `preview` variant, which is an OTA channel.

**Deploy decision** — the `auto`/`ota`/`build` choice. In `auto`, a changed native
**fingerprint** forces a native `build`; otherwise an `ota`. Pure logic lives in
`scripts/workflows/otaOrNativeDeployDecision.ts`; the `deploy-ota-or-native.ts`
entry is the side-effecting command dispatcher over it.

**Fingerprint** — `expo-updates` hash of the native layer per platform. Compared
against the previous run's cached fingerprint to decide native-vs-OTA. On a pull
request, `detect-fp-changes.yml` compares it against the PR base and comments
whether the PR is OTA compatible.

**Release version** — the `IOS_VERSION` or `ANDROID_VERSION` a deploy ships
under. Bump it with `bun run version:app <ios|android|both>` before a native build.
`deploy-ota-or-native` reads the one for its platform for the release tag,
Sentry release, and (iOS only) the changelog. An Android tag carries an
`android-` prefix. `fingerprint.config.js` skips both versions, so a bump never
changes the fingerprint.

**Bump level** - `major`, `minor` or `patch`: how much a release raises the
release version. The highest level in the pending changesets applies, unless
`--bump` overrides it. With no pending changesets and no `--bump`, the level is
`patch`.

**Changeset** — one release note, written for the user by the pull request that
makes the change. A production native build records the pending changesets in
the changelog under the release version; every other release only previews
them.

**iPhone Duo** — SDK 58. Prefer Expo Router `NativeTabs` / `Stack` so iOS can
move chrome into the edge rail. Set `sidebarAdaptable` on tabs. Keep horizontal
safe-area insets on sheets and scroll roots. On video screens set
`StatusBar verticalBarBehaviorIOS="disabled"`. Use `expo-hinge` for effects,
not layout. Verified on the simulator: the tab bar is a side rail in every
posture except the inner display in portrait, which keeps a bottom bar
(`getBottomTabOverflow` encodes this); the open inner display reports
asymmetric insets (right 84 for the rail, left 0). Do not set `role="search"`
on the search trigger: the system search tab replaces the stack's stacked
search bar with a bottom field it never wires up.

**Critical OTA index** — a monotonic counter bumped when an OTA is marked critical
(`[critical-ota]` commit tag or the `critical_update` input); the app uses it to
force-apply an update.

**S3 cache** — the release pipeline persists fingerprints, the critical OTA index,
and OTA update IDs in S3 between runs. The store is `scripts/workflows/s3Cache.ts`
(`restoreEntries`/`saveEntries`/`requireBucketName`) behind an injectable
`S3Copier` adapter; `createAwsCopier` is the real `aws s3 cp` adapter, and tests
use an in-memory copier. Path prefixes are built by the pure functions in
`otaOrNativeDeployDecision.ts`.

**Tool runner** — `runTool` in `scripts/workflows/github-actions.ts` is the single
seam for shelling out to `aws`/`eas`. Commands take an injectable `ToolRunner` so
their output-to-GitHub-output wiring is testable with a fake; `getCommandErrorMessage`
is the one shared stderr-extraction helper.

## Live channel terms

**Channel activity** — a broadcaster-driven interactive event surfaced in a
channel's chat (a poll or a prediction): fetched once from Helix for its current
state, then kept live over EventSub. Each activity is described by a
`ChannelActivity` descriptor (`fetch` / `isActive` / `normaliseHelix` /
`events[].normalise`) that the `useChannelActivity` orchestration drives. _Avoid_:
"channel event" (too broad — EventSub carries many non-activity events).

A **Channel activity** is driven by exactly one `useChannelActivity` orchestration;
the orchestration is generic and a descriptor is the adapter at that seam.

**Roomstate** — a channel's chat-mode restrictions from Twitch IRC ROOMSTATE
(slow, followers-only, sub-only, emote-only, unique). The **roomstate tracker**
(`components/chat/util/room-state/roomStateTracker.ts`) owns current state, the diff
baseline, and notice/chip derivation from the single `ROOM_STATE_MODES` table in
`store/chat/types/room-state.ts`; `useChatIrcHandlers` feeds it tags and syncs the observable.
Adding a mode is one table entry, not four coordinated edits.

**Channel refresh plan** — the pure freshness decision for a channel's cached
chat resources: full reload vs served-from-cache, and which slices (7TV set id,
subscriber emotes, badges) a served cache still needs. Lives in
`store/chat/actions/channel-refresh-plan.ts` (`planChannelRefresh`);
`loadChannelResourcesInternal` is the side-effecting executor over it, mirroring
the deploy-decision/dispatcher split in the release pipeline.

## Chat domain terms

**Channel (chat-side)** - the Helix entity is `Channel`
(`types/twitch/channel.ts`); the _joined_ channel's chat state has no single
type - it is `chatStore$.currentChannelId` plus a per-channel
`ChannelCacheType` in `channelCaches` (bounded by `MAX_CACHED_CHANNELS`) plus
`ChatTransientChannelState`. Join/part are `joinChannel` / `partChannel` on
`useTwitchChat` (`components/chat/hooks/use-twitch-chat.ts`, over the pure
client in `components/chat/util/irc-client/`). ⚠ "channel" names both
the Helix entity and the chat room; the joined-channel concept has no home
module.

**Stream** - `TwitchStream` (`types/twitch/stream.ts`), the live broadcast as
distinct from the Channel that persists offline. ⚠ UI surfaces say
`LiveStream*` (`LiveStreamScreen`, `LiveStreamCard`) but render
`TwitchStream`; no `LiveStream` type exists.

**Chat message** - `ChatMessageType<TNoticeType, TVariant>`, workhorse alias
`AnyChatMessageType` (`store/chat/types/constants.ts`): `userstate`,
`message: MessageToken[]`, `seq`, `committedAt`, `isHistorical`. IRC command
variants are the `NoticeVariants` union (`usernotice`, `clearchat`,
`clearmsg`, `roomstate`, `notice`, `userstate`, `globalusernotice`), typed
per command in `types/chat/irc-tags/`; USERNOTICE sub-variants (`sub`,
`raid`, ...) are the keys of `UserNoticeVariantMap` (`UserNoticeMsgId`). ⚠ `BufferedMessage`
(`components/chat/util/buffered-message-ops/`) is the same entity pre-commit
(plus `cachedSenderColor`).

**Tags** - IRCv3 metadata. `parseIrcTags` (`utils/chat/irc-protocol/`) yields
a plain string record with no named type; named shapes exist only
post-coercion as the `*Tags` interfaces (`UserStateTags`, `RoomStateTags`,
...). `parseIrcMessage` is the line parser.

**Token** - the parsed span within a message body:
`MessageToken<MessageTokenKind>` (`types/chat/messageToken.ts`) - `text`,
`emote`, `mention`, `link`, `stvEmoteLink`, `twitchClip`, `cheermote`,
`stvEmoteAdded`, `stvEmoteRemoved`, and the Twitch notice kinds.
`MessageToken` is a lookup into a shape map keyed by `type`, so it narrows on
`token.type`.

_Avoid_: "part". The 7TV Extension reserves `Part` for Twitch's own wire
format (`messageParts`) and uses `Token` for the parsed model; foam follows
that split. Renderers are named for the token they draw - `TextToken`,
`EmoteToken`, `MentionToken`, `MediaLinkToken`, `CheermoteToken`,
`NoticeToken` - and `ChatMessageToken` is the dispatcher over them.

**Token kind naming** - `emote` is a rendered emote from any provider;
`stvEmoteLink` is a _pasted 7TV URL_ that draws as a card, never an emote;
`stvEmoteAdded` / `stvEmoteRemoved` are channel emote-set events. The one
resolution path (`processEmotes`, the only resolver since ADR-0011)
emits `'emote'` for every provider; the word/link parse path
(`parseWordLinkTokens`) emits `'stvEmoteLink'`.

Token kinds foam owns are camelCase. The Twitch USERNOTICE kinds
(`submysterygift`, `viewermilestone`, ...) keep the wire spelling because they
are `msg-id` values, not names foam chose.

**Chat row** - one message as the list draws it. `ChatRowItem`
(`components/chat/components/chat-message/ChatRowItem.tsx`) is the list item
and owns the entrance animation and row visibility; `ChatRow`
(`chat-row.tsx`) is the row itself, built from `useChatRow`; `ChatRowSurface`
draws the background and owns the long-press target, and `ChatRowBody` picks
the body renderer from the body variant. _Avoid_: "rich chat message" - there
is no plain one.

**Flows inline** - whether a body fits inside a single `Text` instead of
dropping to a wrapping block. `flowsInline`
(`utils/chat/derive-chat-body/flowsInline.ts`) is the one predicate;
`fitsInOneText` on the scan is the structural half, before paint and
moderation are ANDed in. Callers ask it about different things and name what
they asked: `rowFlowsInline` (username and body together), `bodyFlowsInline`
(the body alone, paint ignored) and `quoteFlowsInline` (a reply quote, which
is a different message). Those three are not redundant - do not collapse them
into one value.

**Buffer** - three holding areas, in order: the **delay queue**
(`components/chat/util/chat-delay/chatDelayQueue.ts`, max 1000), the
pre-commit **`MessageBuffer`** (`components/chat/util/messageBuffer.ts`,
dedup index, injectable bound), and the committed window
`chatStore$.messages` (150 via `getMaxChatMessages`, trimmed by
**front-trim**).

**Channel session** - the span between joining and leaving a channel's chat.
It ends through exactly four triggers - `leave` (navigation beforeRemove),
`unmount`, `switch` (in-place channel change), `part` (IRC PART echo for the
current room) - and `resetChannelSession(trigger)`
(`store/chat/actions/channel-session.ts`) is the one owner of the
module-level resets each trigger requires. Hook-armed resources (scroll
timers, buffers, socket refs) are released by their arming hooks, never
here.

**Ingest** - raw line to committed message. The stage names are the perf
marks: `line_received` → `buffered` → `drained` → `committed`
(`lib/chatPerfMarks.ts`). Verbs: the buffer **drains**, the cadence
(`components/chat/util/chat-flush-cadence/`) **flushes**, the store write
(`addMessages`, `store/chat/actions/messages.ts`) **commits**. Front-door
rate limiting is `chatIngestRateLimiter`.

**Ingest controller** - the headless ingest state machine
(`components/chat/util/chatIngestController.ts`): buffer, delay queue, flush
cadence, raid latch, backpressure, unread accounting and moderation
coherence behind one factory. `useChatMessages` is its React lifecycle
adapter; jest drives a raw line into the real store through it with fake
timers.

**Enrichment** - post-commit emote/badge re-resolution over already-parsed
messages (`store/chat/actions/message-enrichment.ts`: `enrichMessageSet`,
`refreshSharedChatBadges`). Parse-time resolution is **processing**
(`utils/chat/emoteProcessor.ts` /
`store/chat/actions/resolveMessageEmoteTokens.ts`). The two words are
deliberate - keep them distinct.

**Message identity** - `utils/chat/message-identity/`: `getChatMessageKey`,
`getChatMessageStoreId`, `getChatMessageListKey`, `isRenderableChatMessage`.
The one rule for what identifies a message; buffer, store dedup index and
list keyExtractor agree (see AGENTS.md).

**Userstate / room state** - the authenticated user's chat state is
`UserStateTags`, held imperatively in `components/chat/util/chat-user-state.ts` behind an
external-store revision (`subscribeChatUserState`); the channel's mode state is
**room state** (`RoomStateTags` → `ParsedRoomState`, tracked by
`createRoomStateTracker` in `components/chat/util/room-state/`). ⚠
`ChatMessageType.userstate` is the _sender's_ per-message tags - same word,
different concept from the user's own USERSTATE.

## Emote & cosmetics terms

**Emote** - `SanitisedEmote` (`types/emote.ts`), a per-provider union over
`SanitisedEmoteBase`; carries `zero_width` and `image_variants`
(`animated` / `static`). The provider sanitisers in
`utils/emote/sanitised/` return `SanitisedEmote` directly.

**Emote collection / emote set** - ⚠ dual naming, both live: ingest says
**collection** (`EmoteCollection`, `getBaseCollectionKey`,
`baseCollectionCache`, content-hash `getEmoteContentId` - all in
`utils/chat/emoteProcessor.ts`) for the resolved per-channel lookup; providers and the
7TV wire say **emote set** (`getSanitisedEmoteSet`, `emote_set.update`) for
the fetched unit.

**Emote provider** - `SanitisedEmote.provider` / `SanitisedBadgeSet.provider`
is the discriminant (`'7tv' | 'bttv' | 'ffz' | 'twitch' | 'emoji'`, plus
`'chatterino'` for badges); `site` is display-only and must not be
pattern-matched. Per-provider service modules (`services/seven-tv-service.ts`,
`services/bttv-emote-service.ts`, `services/ffz-service.ts`, `services/twitch-emote-service.ts`) share
the sanitisers in `utils/emote/sanitised/` (`buildSanitisedEmote` for
`BttvEmoteSource` / `FfzEmoteSource` / `TwitchEmoteSource`,
`buildSevenTvSanitisedEmote` for `SevenTvEmoteSource`), which emit the
discriminant.

**Spelling 7TV** - three forms, each with one job. Paths are `seven-tv`
(`utils/seven-tv/`, `services/seven-tv-service.ts`). Values are `sevenTv` and
types are `SevenTv`. `stv` is the short form kept for token kinds and a few
wire-facing names (`stvEmoteLink`, `StvUser`, `utils/emote/stv/`).

_Avoid_: `seventv` and `Seventv`, which were a fourth and fifth spelling until
they were folded into the three above. Two exceptions stay because they are
data, not names foam chose: the icon key `seventv.badge.missing` and the 7TV
API exception name `SevenTVApiError`. The StreamElements field `sevenTVEmotes`
is likewise a wire name.

**Badge** - `SanitisedBadgeSet` (`types/twitch/badge.ts`) is the
cross-provider badge type despite its path; resolved by `findBadges`
(`utils/chat/findBadges.ts`) from userstate plus per-provider inputs. 7TV
badges bypass `findBadges` and arrive via cosmetics (`chatStore$.badges`).

**Cosmetics** - the umbrella for 7TV paints, badges and entitlements
(`store/chat/actions/cosmetics.ts`, `store/chat/actions/cosmetics-bridge.ts`; types in
`types/seven-tv/cosmetics.ts`: `PaintData`, `PaintLayerData`,
`Entitlement*`). Rendered by `components/chat/components/chat-message/cosmetic-username/`
(`PaintedUsername`).

**Tick** - two shared animation pulses, one per domain: native animated
emotes on iOS ride `SharedAnimationDriver` (one `CADisplayLink` + global
epoch, added by the expo-image patch); Skia paint animation rides
`components/chat/components/chat-message/cosmetic-username/util/sharedPaintAnimationFrames.tsx` (one `requestAnimationFrame` loop in
`SharedPaintAnimationDrivers`, paused while `chatScrollActivity.isActive()`
or the app is in the background). Android has its own phase lock in the same
patch, supervised by a Choreographer callback rather than seeking per tick
(ADR-0009). ⚠ No `SyncedAnimationCoordinator` exists.

**Session** - the chat connection lifecycle (`useChatSession`;
`useChatSurface` is the render-surface half, `useTwitchChat` the IRC
connection under both). _Avoid_: "session" for auth - the authenticated
identity is `AuthContextState.user: UserInfoResponse` and no auth Session
type exists.

## App mechanisms

**Fetch-once guard** — the single-flight + negative-cache + TTL + generation-fence
mechanism behind session-scoped resource fetches
(`src/utils/async/fetchOnceGuard.ts`). The guard owns _mechanism_ only; stamping
policy and value storage stay in each adapter. Adapters: channel cheermotes
(`utils/chat/cheermote-store`), 7TV personal emotes and Twitch subscriber channel
profiles (`store/chat/actions/channel-load`), 7TV user cosmetics
(`store/chat/actions/cosmetics`). `clear()` fences in-flight fetches: their
`stillCurrent()` turns false and `markFetched` no-ops, so a completing fetch can
never re-poison a freshly cleared cache. Do not hand-roll in-flight Sets or
attempted-id negative caches next to a new fetch path; instantiate a guard.

**Message interpreter** — the pure decision layer for a stateful message
bridge: given a parsed inbound message plus a snapshot context of what the
decision actually needs, it returns typed decisions/actions; the owning hook
executes them (store writes, callbacks, timers, logging). Instances: the 7TV
EventAPI interpreter (`utils/seven-tv/sevenTvWsInterpreter.ts`, executed by
`components/chat/hooks/use-seven-tv-ws.ts`) and the player bridge interpreter
(`components/stream-player/util/playerBridgeInterpreter.ts`, executed by
`usePlayerBridge`). Decision logic goes in the interpreter, never back into the
hook's message handler.

## Decisions

See `docs/adr/` — notably ADR-0004 (the role-scoped 1Password secret loaders
stay separate for least-privilege), ADR-0005 (Legend-State vs TanStack Query
ownership rule), ADR-0006 (patches, not forks - the patched surface is
off-limits by default), ADR-0007 (LegendList is the chat virtualizer),
ADR-0009 (one shared animation tick per domain), and ADR-0010 (chat ingest
perf invariants outrank depth).
