# Changesets

Each file in this directory is one release note. A pull request that changes
the app adds one with:

```sh
bunx changeset
```

Write one or two sentences for the person who uses the app. The bump type sets
the heading the note lands under:

| Bump    | Heading          |
| ------- | ---------------- |
| `major` | Breaking changes |
| `minor` | New              |
| `patch` | Fixed            |

A change with nothing to tell a user (a refactor, a test, CI, tooling) still has
to pass the check. Add an empty note, not a `patch` note, or it ships in the
release notes:

```sh
bunx changeset --empty
```

The notes stay here until a native iOS release. `bun run version:app ios` then
bumps `IOS_VERSION` in `app.config.ts` by the highest bump type here, moves the
notes into `CHANGELOG.md` under the new version and deletes the files. Adding a
note never changes a version on its own: `IOS_VERSION` and `ANDROID_VERSION` are
the EAS runtime versions, and a bump cuts installed builds off from OTA updates.

Preview the notes that are waiting:

```sh
bun run release:notes pending
```
