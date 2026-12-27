---
name: changelog-entry
description: Write a CHANGELOG.md entry for what changed since the last release tag, in Keep a Changelog format (Added, Changed, Fixed). Use when the user asks for a changelog entry, release notes for a version, or "what changed since the last release". Not for commit messages or pull request descriptions.
---

# Changelog entry

1. Find the changes: `git log v1..HEAD --oneline`.
2. Sort each change under Added, Changed or Fixed. Leave out merges and version bumps.
3. Write the entry at the top of CHANGELOG.md as `## <version> (<date>)`, with the user's version number.
4. Show the entry to the user before saving it.
