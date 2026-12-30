#!/usr/bin/env bash

set -uo pipefail

root=$(git rev-parse --show-toplevel 2>/dev/null) || root="$(dirname "${BASH_SOURCE[0]}")/.."
cd "$root" || exit 1

provider=${REVIEW_PROVIDER:-}
model_override=${REVIEW_MODEL:-}
fast=false
run_on_api_credits=${RUN_ON_API_CREDITS:-false}

all=false
clean=true
skip=","
focus_words=()
for arg in "$@"; do
  case "$arg" in
  --all) all=true ;;
  --review-only) clean=false ;;
  --skip=*) skip+="${arg#--skip=}," ;;
  --codex) provider=codex ;;
  --claude) provider=claude ;;
  --provider=*) provider=${arg#--provider=} ;;
  --model=*) model_override=${arg#--model=} ;;
  --fast) fast=true ;;
  --help | -h)
    echo "Usage: scripts/review.sh [--codex|--claude] [--model=ID] [--all] [--fast] [--review-only] [--skip=pass,...] [focus...]"
    echo "  --all          work on the whole repository, not only this branch"
    echo "  --review-only  skip the cleanup passes and run only the review panel"
    echo "  --skip=a,b     skip these cleanup passes, named without the slash (deslop,humanizer)"
    echo "  --codex        use Codex CLI and its configured model"
    echo "  --claude       use Claude Code with Opus and Sonnet"
    echo "  --provider=ID  choose codex or claude (also REVIEW_PROVIDER)"
    echo "  --model=ID     set the model for all roles (also REVIEW_MODEL). Claude --fast overrides cleanup."
    echo "  --fast         use low effort on Codex or Sonnet on Claude for cleanup only"
    echo "  Defaults to Claude when installed, otherwise Codex."
    echo "  A pass that has nothing to work on in the diff is skipped: no code, no tests or no prose."
    echo "  The review panel and the coordinator run in a throwaway git worktree with read-only settings."
    echo "  node_modules is shared with this checkout so they can read library source and run tests; the script checks it for writes afterwards."
    echo "  RUN_ON_API_CREDITS=true  bill the run to ANTHROPIC_API_KEY (or ANTHROPIC_API_KEY_REF) instead of the Claude subscription"
    echo "  The performance reviewer uses the reanimated-skia-performance, legend-state-best-practices and"
    echo "  legend-list-best-practices skills. Install the first with:"
    echo "    npx skills add https://github.com/andreev-danila/skills --skill reanimated-skia-performance -g"
    exit 0
    ;;
  *) focus_words+=("$arg") ;;
  esac
done
focus="${focus_words[*]-}"

if [ -z "$provider" ]; then
  provider=claude
  if ! command -v claude >/dev/null && [ "$run_on_api_credits" != true ]; then
    provider=codex
  fi
fi

case "$provider" in
  claude)
    COORDINATOR_MODEL=${model_override:-claude-opus-5-5}
    second_model=${model_override:-claude-sonnet-5-5}
    ;;
  codex)
    COORDINATOR_MODEL=$model_override
    second_model=$model_override
    ;;
  *)
    echo "Unknown review provider: $provider. Use codex or claude." >&2
    exit 1
    ;;
esac

if ! command -v "$provider" >/dev/null; then
  echo "$provider not found. Install the CLI and sign in." >&2
  exit 1
fi

REVIEWER_MODELS=("$COORDINATOR_MODEL" "$second_model")
cleanup_model=$COORDINATOR_MODEL
if [ "$fast" = true ] && [ "$provider" = claude ]; then
  cleanup_model=claude-sonnet-5-5
fi

if [ "$provider" = claude ] && [ "$run_on_api_credits" = true ]; then
  if [ -z "${ANTHROPIC_API_KEY:-}" ] && [ -n "${ANTHROPIC_API_KEY_REF:-}" ]; then
    ANTHROPIC_API_KEY=$(op read "$ANTHROPIC_API_KEY_REF" 2>/dev/null) || {
      echo "Could not read ${ANTHROPIC_API_KEY_REF}. Sign in with op signin." >&2
      exit 1
    }
  fi
  if [ -z "${ANTHROPIC_API_KEY:-}" ]; then
    echo "run_on_api_credits is on. Set ANTHROPIC_API_KEY, or ANTHROPIC_API_KEY_REF to its 1Password reference." >&2
    exit 1
  fi
fi

if [ "$all" = true ]; then
  scope="Work on the whole repository, not only this branch. ${focus:+Focus on: ${focus}.} Leave generated files, vendored code and node_modules alone."
  subject="the code in scope"
else
  if ! git fetch --quiet origin main 2>/dev/null; then
    echo "Could not fetch origin/main. Reviewing against the local copy, which may be stale." >&2
  fi
  base=$(git merge-base HEAD origin/main 2>/dev/null || git merge-base HEAD main 2>/dev/null)
  if [ -z "$base" ]; then
    echo "No merge base with origin/main or main. Fetch main, or pass --all." >&2
    exit 1
  fi

  subject="the diff"
  changed_files=$(
    {
      git diff --name-only "$base" HEAD
      git diff --name-only HEAD
      git ls-files --others --exclude-standard
    } | sort -u
  )
  scope="Work on the diff of this branch against ${base} (the merge base with origin/main), plus staged, unstaged and untracked changes. ${focus:+Focus on: ${focus}.} Leave everything outside that diff alone. If the diff is empty, say so and stop."

  if [ -z "$changed_files" ]; then
    echo "No changes to review against ${base}."
    exit 0
  fi
fi

review_scope=$scope
if [ "$all" = false ]; then
  review_scope="Work on the diff of this branch against ${base} (the merge base with origin/main). Your checkout is a snapshot: HEAD is one commit that holds the branch and its staged, unstaged and untracked changes, so git diff ${base} HEAD shows the whole diff. ${focus:+Focus on: ${focus}.} Leave everything outside that diff alone. If the diff is empty, say so and stop."
fi

rules="This run is unattended. Do not ask questions. The answers are in this prompt. Do not commit, push, open a pull request or post to GitHub. Do not move or rename a file or a folder: edit files where they are, and report a file you think is in the wrong place as open. Finish all the work in this process: do not leave a background subagent running when you stop, because the run ends when you do."

out=$(mktemp -d "${TMPDIR:-/tmp}/review.XXXXXX")
status=0

run_model() {
  local mode=$1 model=$2 prompt=$3
  local args
  if [ "$provider" = codex ]; then
    args=(exec --ephemeral)
    if [ -n "$model" ]; then
      args+=(--model "$model")
    fi
    if [ "$mode" = review ]; then
      args+=(--sandbox read-only)
    else
      args+=(--sandbox workspace-write)
      if [ "$fast" = true ]; then
        args+=(-c 'model_reasoning_effort="low"')
      fi
    fi
    codex "${args[@]}" - <<<"$prompt"
    return
  fi

  args=(--print --model "$model" --permission-mode bypassPermissions --permission-prompts none)
  if [ "$mode" = review ]; then
    args+=(--disallowedTools Edit Write NotebookEdit)
  fi
  # Allow background agents to finish before Claude exits.
  (
    if [ "$run_on_api_credits" = true ]; then
      export ANTHROPIC_API_KEY
      unset CLAUDE_CODE_OAUTH_TOKEN
    else
      unset ANTHROPIC_API_KEY
    fi
    CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0 claude "${args[@]}" <<<"$prompt"
  )
}

sandbox=""
# shellcheck disable=SC2329
remove_sandbox() {
  [ -n "$sandbox" ] || return 0
  git -C "$root" worktree remove --force "$sandbox" >/dev/null 2>&1
  rm -rf "$(dirname "$sandbox")"
  git -C "$root" worktree prune
}
trap remove_sandbox EXIT

panel_pids=()
# shellcheck disable=SC2329
stop_panel() {
  [ "${#panel_pids[@]}" -gt 0 ] || return 0
  kill "${panel_pids[@]}" 2>/dev/null
  wait "${panel_pids[@]}" 2>/dev/null
}
trap 'stop_panel; exit 130' INT TERM

make_sandbox() {
  local index tree snapshot dir
  index=$(mktemp "${TMPDIR:-/tmp}/review-index.XXXXXX")
  cp "$(git rev-parse --git-path index)" "$index"
  if ! GIT_INDEX_FILE=$index git add -A || ! tree=$(GIT_INDEX_FILE=$index git write-tree); then
    rm -f "$index"
    return 1
  fi
  rm -f "$index"
  snapshot=$(git -c user.name="review snapshot" -c user.email="review-snapshot@localhost" commit-tree -p HEAD -m "review snapshot" "$tree") || return 1
  sandbox="$(mktemp -d "${TMPDIR:-/tmp}/review-sandbox.XXXXXX")/tree"
  git worktree add --quiet --detach "$sandbox" "$snapshot" || return 1
  while IFS= read -r dir; do
    [ -d "$(dirname "$sandbox/$dir")" ] && ln -s "$root/$dir" "$sandbox/$dir"
  done < <(find . -maxdepth 4 -name node_modules -type d -prune -print)
  return 0
}

run_read_only() {
  (cd "$sandbox" && run_model review "$@")
}

code_files='\.(ts|tsx|js|jsx|mjs|cjs|py|go|swift|kt|kts|sh|sql)$'
test_files='(__tests__/|(^|/)tests?/|\.(test|spec)\.[a-z]+$|_test\.(go|py)$|(^|/)test_[^/]*\.py$)'
prose_files='(\.(md|mdx)$|(^|/)app-store-review-guidance/|(^|/)\.changeset/)'

diff_has() {
  [ "$all" = true ] || grep -Eq "$1" <<<"$changed_files"
}

timings=""
note_time() {
  timings+="$(printf '%-24s %4ss' "$1" "$2")"$'\n'
}

# A skill with disable-model-invocation only starts when its slash command opens the prompt.
step() {
  local command=$1 needs=$2 task=$3 started
  local name=${command#/}
  name=${name%% *}
  name=${name##*:}
  if [[ "$skip" == *",${name},"* ]]; then
    echo "==> ${command}: skipped (--skip)"
    return
  fi

  if [ -n "$needs" ] && ! diff_has "$needs"; then
    echo "==> ${command}: skipped, nothing in the diff for it"
    return
  fi

  echo "==> ${command}"
  started=$SECONDS
  local instruction=$command
  if [ "$provider" = codex ]; then
    instruction="Apply the $name skill (${command#/}). Read its SKILL.md if installed. If unavailable, follow the task below directly."
  fi
  run_model cleanup "$cleanup_model" "${instruction} ${scope} ${rules} ${task}" || status=1
  note_time "$command" $((SECONDS - started))
}

if [ "$clean" = true ]; then
  step /untangle-codebase "$code_files" \
    "Simplify comments and tests. For the first question, choose Comments and Tests."

  step "/ponytail full" "$code_files" \
    "Simplify the code in scope. Cut anything that does not need to exist."

  step /prune-tests "$test_files" \
    "Remove tests in scope that guard no behavior. Keep a test that fails when the behavior regresses."

  step /refactor-tests "$code_files" \
    "Bring the tests in scope up to the skill's rules for each test type, and cover every case. Prefer AGENTS.md over the skill where they conflict: Bun (not pnpm), test() (not it()), toEqual on a written-out object (never objectContaining or toMatchObject), fixtures under __tests__/__fixtures__, and this repo's format/lint/test commands (bun run ci:local <job>). Do not add Maestro or Storybook tests. Do not commit."

  step /deslop "$code_files" \
    "Remove AI slop from the code in scope."

  step /self-documented-code "$code_files" \
    "Rename the code in scope so each name explains itself and each concept has one name. Keep comments only for what the code cannot say. Do not create a branch. Do not commit."

  step /pstack:no-comments "$code_files" \
    "Do not add a new type, lint, or test to encode a constraint. Delete a comment that restates the code. Keep a comment only when it records something the code cannot show. Report every other constraint as open."

  step /humanizer "$prose_files" \
    "Rewrite user-facing copy and docs in scope so they read like a person. Leave code comments alone. Do not change the meaning."
fi

reviewer_task="You are one reviewer on a review panel. ${review_scope} ${rules}
Do not edit, create or delete any file in the repository.
Read AGENTS.md first. Read the code around each change, not only the diff lines.
Look for: bugs and regressions, data loss, security and privacy problems, a change to the chat pipeline or the Twitch, 7TV, BTTV or FFZ contracts that an installed build would break over an OTA update, a native change that needs a runtime version bump (IOS_VERSION and ANDROID_VERSION in app.config.ts), a change that breaks a platform variant (.ios.tsx, .android.tsx, .web.tsx), missing tests for new behavior, and breaks of the rules in AGENTS.md and DESIGN.md.
Check each finding before you report it: read the code, and run a focused test, type check or command when that settles it. Report only what you checked.
Write plain English. For each finding give: severity (must fix, should fix or nit), path:line, the problem, a concrete case where it goes wrong, and the fix.
After the findings, list under Verified what you checked and found correct, with the command or file that showed it.
If you find nothing, say so."

performance_skills="load the available skills from their SKILL.md files and follow them: react-native-best-practices"
if [ "$provider" = claude ]; then
  performance_skills="invoke the performance skills with the Skill tool and follow them: react-native-best-practices:react-native-best-practices"
fi

performance_task="You are the adversarial React Native performance reviewer on a review panel. ${review_scope} ${rules}
Do not edit, create or delete any file in the repository.
Read AGENTS.md and docs/CONTEXT.md first. Then ${performance_skills} for app code, vercel-react-native-skills for React Native patterns, reanimated-skia-performance for Reanimated, worklets and Skia code, legend-state-best-practices for the store, legend-list-best-practices for lists, and foam-chat-performance-audit for anything under src/components/chat or src/store/chat. If a skill is not installed, say which one and carry on without it. Assume each change makes the app slower until the code proves otherwise. If nothing in scope runs in the app, say so and stop.
Check these, which generic reviews miss in this repo:
- The chat render path. Every font size, line height, emote size and row padding in a chat row must come from getChatScale or getChatTextStyles. A literal opts that surface out of density or font scale. A new hook, context or dimensions subscription inside a row runs once per visible message.
- Per-message ingest cost. Follow one incoming message through the buffer (components/chat/util/messageBuffer), the store actions and the visible-asset hydration. Anything O(n) over the message list per message, a spread copy of the message array, or an await in that path is a finding. Message identity must come from utils/chat/message-identity, never a local key.
- Legend State. A hot-path cache written during ingest must be a plain bounded Map in a store actions/ or chat util/ module, not an observable: an observable clones and key-diffs the bucket on every write. A useSelector on a whole bucket in a row component re-renders every row on every ingest. Chat sheet state belongs in store/chat/observables/chat-overlays, never lifted into the chat root.
- Reanimated and gesture handler. A shared value read on the JS thread during render, scheduleOnRN or runOnJS called per frame, an animated style that touches layout props (width, height, left, top, padding) instead of transform or opacity, an allocation inside a worklet, and a Skia picture or paint rebuilt per frame. A useAnimatedStyle whose worklet reads a prop from the closure captures a stale value.
- The stream player. An injected script that posts a message more than once a second, a bridge message that sets React state on every tick while the overlay is hidden, injectJavaScript on every render, and anything that changes webViewKey or the source key by accident, because both remount the WebView and reload the stream.
- Lists. LegendList and FlashList props: estimatedItemSize, recycling, keyExtractor identity and maintainVisibleContentPosition. A heavier row (Skia, images, markdown) inside a plain ScrollView. A row component whose props are not stable.
- Images and emotes. expo-image in a list without a recyclingKey, cachePolicy none in a list, a full-size emote URL where the 1x or 2x variant exists, and a hydration pass that fetches assets for rows that are not visible.
- Storage and startup. An MMKV read, getPreferences() or JSON.parse of a large value at module scope, in a render, or in a React Query initialData or placeholderData. Read initialDataUpdatedAt, staleTime and gcTime together: gcTime is 5 minutes, so initialData runs again after 5 minutes unmounted. Work at module scope in a src/app route runs on cold start; a measured note in docs says deferring boot work to idle did not help cold start, so do not report that as a fix.
- Haptics and preferences. Every haptic goes through src/lib/haptics.ts. A preference read on the hot path must use the preference hooks or getPreferences once, not subscribe inside a row.
- Before you report a re-render, confirm React Compiler is on (reactCompiler in app.config.ts) and the value has a dependency that really changes. Drop what the Compiler already caches. Read the library source in node_modules before you call a prop unstable.
Measure what you can: run the matching *.perf-test.tsx with bun run test (they live beside the code they measure and read fixtures from a sibling __fixtures__ directory), time JSON.parse and the chat transforms on the real fixture with BUN_JSC_useJIT=0 bun as a stand-in for Hermes, and multiply by 3 to 5 for a mid-range Android phone. In zsh, quote refs in git show as \"\${ref}:path\".
For each finding give: severity (must fix, should fix or nit), path:line, the problem, a concrete case with a rough cost, and the smallest fix. Report only what you checked. After the findings, list under Verified what you checked and found cheap enough, with how you checked it.
If you find nothing, say so."

tree_before=$(git status --porcelain=v1 && git diff)
modules_stamp=$(mktemp "${TMPDIR:-/tmp}/review-stamp.XXXXXX")

if ! make_sandbox; then
  echo "Could not make the review worktree." >&2
  exit 1
fi

echo "==> $provider review panel: ${COORDINATOR_MODEL:-default}, ${second_model:-default} and a performance reviewer"
panel_started=$SECONDS
pids=()
for index in "${!REVIEWER_MODELS[@]}"; do
  model=${REVIEWER_MODELS[$index]}
  run_read_only "$model" "$reviewer_task" \
    >"$out/reviewer-$index.md" 2>"$out/reviewer-$index.err" &
  pids+=("$!")
done
run_read_only "$COORDINATOR_MODEL" "$performance_task" \
  >"$out/performance.md" 2>"$out/performance.err" &
performance_pid=$!
panel_pids=("${pids[@]}" "$performance_pid")

reports=""
for index in "${!REVIEWER_MODELS[@]}"; do
  model=${REVIEWER_MODELS[$index]:-default}
  if wait "${pids[$index]}"; then
    reports+="- ${model}: ${out}/reviewer-${index}.md"$'\n'
  else
    status=1
    echo "Reviewer ${model} failed. See ${out}/reviewer-${index}.err" >&2
    reports+="- ${model}: failed, no report"$'\n'
  fi
done

if wait "$performance_pid"; then
  reports+="- performance (${COORDINATOR_MODEL:-default}): ${out}/performance.md"$'\n'
else
  status=1
  echo "Performance reviewer failed. See ${out}/performance.err" >&2
  reports+="- performance: failed, no report"$'\n'
fi

coordinator_task="You coordinate a review panel. ${review_scope} ${rules}
Do not edit, create or delete any file in the repository.
The reviewers wrote their reports to these files:
${reports}
Read ${subject} yourself, then read every report. Ignore a reviewer marked as failed. Check each finding against the code. Drop a finding that is wrong or that you cannot confirm. Merge findings that describe the same problem. Add a problem that every reviewer missed.
Severity: Must fix is a bug, data loss, a security or privacy problem, a broken contract or deploy order, or a failing check. Should fix is a real problem that does not block a merge. Nits are small changes that make the code or docs clearer.
Write only the report, in exactly this form, with no other text before or after it:

Must fix

<one item per line, or None.>

Should fix

<one item per line, or None.>

Nits

<one item per line, or None.>

Verified

<one line for each thing you confirmed is correct, and how>

Start each item with path:line: when it is about a place in the code. Say the problem, then the fix, in one to three short sentences of plain English."

note_time "review panel" $((SECONDS - panel_started))

echo "==> coordinator: ${COORDINATOR_MODEL:-default}"
coordinator_started=$SECONDS
if ! run_read_only "$COORDINATOR_MODEL" "$coordinator_task" \
  >"$out/report.md" 2>"$out/coordinator.err"; then
  status=1
  echo "Coordinator failed. See ${out}/coordinator.err" >&2
fi
note_time "coordinator" $((SECONDS - coordinator_started))

if [ "$(git status --porcelain=v1 && git diff)" != "$tree_before" ]; then
  status=1
  echo "The review panel changed the working tree. It must only read. Check git status." >&2
fi

modules_written=$(find . -maxdepth 4 -name node_modules -type d -prune -exec find {} -type f -newer "$modules_stamp" \; 2>/dev/null | head -5)
rm -f "$modules_stamp"
if [ -n "$modules_written" ]; then
  status=1
  echo "The review panel wrote into node_modules. It must only read. Reinstall dependencies and check:" >&2
  echo "$modules_written" >&2
fi

echo
cat "$out/report.md"
echo
echo "Reviewer reports and this report are in ${out}"
echo
echo "Time per step:"
printf '%s' "$timings" | tee "$out/timings.txt"

exit "$status"
