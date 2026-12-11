# Command notebook backlog

## Delivered

- [x] Preserve the original Spanish catalog and visual identity.
- [x] Search names, descriptions and examples; combine multi-term search with language filters.
- [x] Validate personal commands and avoid duplicate identities.
- [x] Handle corrupt, blocked or full browser storage without silent data loss.
- [x] Save favorites and filter them with search.
- [x] Atomically persist the notebook while retaining legacy source storage.
- [x] Export/import versioned JSON backups with validation and safe merging.
- [x] Use dependency-free tests and a loopback-only static development server.

- [x] Refresh external-tab changes without losing drafts and reject known stale writes.

## Next

- [x] Edit/rename personal commands with favorite migration, cancellation and atomic deletion cleanup.
- Add user tags or named collections without disturbing the built-in catalog.
- [x] Paginate large notebooks, announce ranges, add a skip link and restore navigation focus.
- Add browser-level regression coverage for the complete search/save/import flow.
- Add a presentable demo walkthrough and finalize local-release documentation.

## Boundaries

One local notebook; no accounts, cloud sync or command execution. Do not install global tools, change Ruby/Le Wagon settings, manufacture commits, or backdate work. Preserve useful existing content and keep tests with the behavior they validate.
