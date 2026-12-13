# Command notebook backlog

## Delivered local scope

- [x] Preserve the original Spanish catalog and dark/orange identity.
- [x] Multi-term, accent-insensitive search across names, descriptions and examples, with language and favorite filters.
- [x] Validated add/edit/rename/delete of personal commands, duplicate protection, favorite migration and deletion cleanup.
- [x] Multiline example editor, keyboard form submission, draft cancellation and retained drafts on failed saves.
- [x] Atomic local persistence, lazy legacy migration, safe handling of blocked/corrupt/full storage.
- [x] Refresh external-tab changes without losing drafts and reject known stale writes.
- [x] Versioned JSON backup/merge with common storage limits and no command execution.
- [x] Accessible pagination, announced ranges, skip link and navigation focus.
- [x] Fictional demo backup, walkthrough and automated full data-lifecycle checks.
- [x] Dependency-free tests and loopback-only local development server.

## Explicitly deferred

- Browser visual verification and browser-level regression coverage: preview was stopped by the user. Data tests and static wiring checks do not replace this.
- Optional tags/named collections. These are not needed to complete the agreed local notebook scope.
- Public hosting/account configuration, authentication and cloud sync.
- Atomic simultaneous-writer coordination across tabs; use one editing tab. The current pre-write guard detects known stale snapshots.

## Boundaries

One local notebook; no accounts, cloud sync or command execution. Preserve Ruby/Le Wagon and all global configuration. Keep future work on E:, retain meaningful tests, and never manufacture commits or backdate work.
