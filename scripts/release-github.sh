#!/usr/bin/env bash
set -euo pipefail

# Local equivalent of .github/actions/create-release: renders the release notes
# from the changesets, cuts CHANGELOG.md for a production iOS build, then
# creates/updates the native GitHub release.
#
#  ./scripts/release-github.sh internal
#  ./scripts/release-github.sh production --dry-run
#  ./scripts/release-github.sh internal --no-push
#  ./scripts/release-github.sh production --android

variant="${1:-}"
dry_run="false"
no_push="false"
platform="ios"
shift || true

while [ "$#" -gt 0 ]; do
  case "$1" in
    --dry-run) dry_run="true" ;;
    --no-push) no_push="true" ;;
    --android) platform="android" ;;
    *)
      echo "Unknown argument: $1"
      exit 1
      ;;
  esac
  shift
done

case "$variant" in
  internal | testflight | production) ;;
  *)
    echo "Usage: ./scripts/release-github.sh <internal|testflight|production> [--dry-run] [--no-push] [--android]"
    exit 1
    ;;
esac

if [ -z "${GITHUB_RELEASE_TOKEN:-}" ] && [ -f .env ]; then
  GITHUB_RELEASE_TOKEN="$(grep -E '^GITHUB_RELEASE_TOKEN=' .env | head -n 1 | cut -d= -f2- | tr -d '"' | tr -d "'")"
  export GITHUB_RELEASE_TOKEN
fi

if [ "$dry_run" = "false" ] && [ "$no_push" = "false" ] && [ -z "${GITHUB_RELEASE_TOKEN:-}" ]; then
  echo "GITHUB_RELEASE_TOKEN is not set. Add it to your .env (see .env.example)."
  exit 1
fi

repository="$(git remote get-url origin | sed -E 's#(git@github.com:|https://github.com/)##; s#\.git$##')"
version_constant="IOS_VERSION"
tag_prefix=""
if [ "$platform" = "android" ]; then
  version_constant="ANDROID_VERSION"
  tag_prefix="android-"
fi

version="$(sed -n "s/^const ${version_constant} = '\([^']*\)';/\1/p" app.config.ts | head -n 1)"

if [ "$variant" = "production" ]; then
  tag="${tag_prefix}${version}"
  variant_label="Production"
else
  tag="${tag_prefix}${version}-${variant}"
  case "$variant" in
    internal) variant_label="Internal" ;;
    testflight) variant_label="TestFlight" ;;
  esac
fi

cut_release="false"
if [ "$variant" = "production" ] && [ "$platform" != "android" ]; then
  cut_release="true"
fi

git fetch --tags origin 2>/dev/null || true

tag_exists="false"
if git tag -l "$tag" | grep -qx "$tag"; then
  tag_exists="true"
  echo "Tag $tag already exists; will reuse it"
fi

release_notes() {
  bun scripts/release-notes.ts "$@"
}

if [ "$dry_run" = "true" ]; then
  echo "========= DRY MODE =========="
  echo "Tag: $tag"
  echo "App Version: $version"
  echo "Variant: $variant"
  if [ "$cut_release" = "true" ]; then
    echo "Would cut CHANGELOG.md for $version, commit it to main, push tag $tag, and create/update the GitHub release"
  else
    echo "Would push tag $tag and create/update the GitHub release with the pending notes"
  fi
  echo ""
  echo "=== Pending release notes ==="
  release_notes pending
  echo "============================="
  exit 0
fi

if [ "$no_push" = "false" ]; then
  auth_header="$(printf 'luke-h1:%s' "$GITHUB_RELEASE_TOKEN" | base64 | tr -d '\n')"
  authed_push() {
    git -c "http.https://github.com/.extraheader=AUTHORIZATION: basic ${auth_header}" push "https://github.com/${repository}.git" "$@"
  }
fi

built_sha="$(git rev-parse HEAD)"

if [ "$cut_release" = "true" ] && [ "$tag_exists" = "true" ]; then
  git fetch origin main
  main_changelog="$(mktemp)"
  git show origin/main:CHANGELOG.md > "$main_changelog"
  if notes="$(release_notes show --version "$version" --changelog "$main_changelog")"; then
    echo "Tag $tag exists; reusing the notes recorded for $version in CHANGELOG.md on main"
  else
    echo "Tag $tag exists and CHANGELOG.md on main has no section for $version. Bump ${version_constant} in app.config.ts before the next production build. Rendering the pending notes without consuming them."
    notes="$(release_notes pending)"
  fi
  rm -f "$main_changelog"
  cut_release="false"
elif [ "$cut_release" = "true" ]; then
  git fetch origin main
  if ! git merge-base --is-ancestor "$built_sha" origin/main; then
    echo "$built_sha is not on main. A production build only cuts CHANGELOG.md when it was built from main."
    exit 1
  fi
  notes="$(release_notes release --version "$version")"
  bunx oxfmt CHANGELOG.md
else
  echo "Pre-production builds do not cut CHANGELOG.md"
  notes="$(release_notes pending)"
fi

printf '%s\n' "$notes" > .release-notes-body.md

if [ "$no_push" = "true" ]; then
  if [ "$cut_release" = "true" ]; then
    echo "CHANGELOG.md cut for $version and left uncommitted (--no-push)"
  fi
  echo "Skipping commit, tag, push, and GitHub release for $tag (--no-push)"
  exit 0
fi

if [ "$cut_release" = "true" ]; then
  git add -- CHANGELOG.md .changeset
  if ! git diff --cached --quiet -- CHANGELOG.md .changeset; then
    echo "Cutting CHANGELOG.md for $version..."
    git commit -m "chore(changelog): release ${version}" -- CHANGELOG.md .changeset
  fi
  if git diff --quiet origin/main HEAD -- CHANGELOG.md .changeset; then
    echo "main already carries the $version changelog"
  else
    if ! git rebase origin/main; then
      git rebase --abort 2>/dev/null || true
      echo "main moved since this build and the changelog commit does not rebase onto it cleanly; rerun the release"
      exit 1
    fi
    echo "Pushing the $version changelog to main..."
    authed_push HEAD:main
  fi
fi

release_body="## ${variant_label} Native Build: ${tag}

**Deployment Type:** Native Build
**App Version:** \`${version}\`

---

${notes}"

if [ "$tag_exists" = "false" ]; then
  git tag -a "$tag" -m "${variant_label} Native Build: ${tag}" "$built_sha"
  authed_push "refs/tags/${tag}"
fi

latest_args=(--latest=false)
if [ "$variant" = "production" ]; then
  latest_args=(--latest)
fi

printf '%s' "$release_body" > .release-body.md

if GH_TOKEN="$GITHUB_RELEASE_TOKEN" gh release view "$tag" --repo "$repository" > /dev/null 2>&1; then
  GH_TOKEN="$GITHUB_RELEASE_TOKEN" gh release edit "$tag" \
    --repo "$repository" \
    --title "$tag" \
    --notes-file .release-body.md \
    "${latest_args[@]}" > /dev/null
  echo "Updated GitHub release $tag"
else
  GH_TOKEN="$GITHUB_RELEASE_TOKEN" gh release create "$tag" \
    --repo "$repository" \
    --verify-tag \
    --title "$tag" \
    --notes-file .release-body.md \
    "${latest_args[@]}" > /dev/null
  echo "Created GitHub release $tag"
fi

echo "https://github.com/${repository}/releases/tag/${tag}"
