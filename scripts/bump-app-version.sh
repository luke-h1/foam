#!/usr/bin/env bash
set -euo pipefail

root="$(git -C "$(dirname "${BASH_SOURCE[0]}")" rev-parse --show-toplevel)"
cd "$root"

allow_dirty=false
for arg in "$@"; do
  case "$arg" in
    -h | --help) exec bun scripts/bump-app-version.ts --help ;;
    --allow-dirty) allow_dirty=true ;;
  esac
done

if [ "$allow_dirty" = false ] && [ -n "$(git status --porcelain)" ]; then
  echo "The working tree has uncommitted changes. Commit them, or pass --allow-dirty." >&2
  exit 1
fi

if ! git fetch --tags --quiet origin 2>/dev/null; then
  echo "Could not fetch tags from origin. The last release comes from the local tags." >&2
fi

bun scripts/bump-app-version.ts "$@"
node_modules/.bin/oxfmt CHANGELOG.md app.config.ts
