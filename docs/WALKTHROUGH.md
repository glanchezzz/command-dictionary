# Demo walkthrough

This walkthrough uses only invented practice data in `docs/demo-backup.json`. The application never executes snippets. Start with `npm start` and open http://127.0.0.1:3112. Back up any existing personal notebook first; importing adds entries and favorites rather than resetting your data.

1. Search `selecciona` and choose JavaScript. Search also matches examples and ignores accents. Clear the query and language to browse the original catalog; use the page buttons to move through groups of 20.
2. Under **Tu cuaderno, contigo**, choose `docs/demo-backup.json` with **Importar copia**. In a fresh notebook the confirmation should report three new personal commands. Confirm only when those counts make sense.
3. Search `demo` to find the three fictional commands. Select **Solo favoritos** to see the two saved personal examples (the backup also favorites the built-in `addEventListener`). Turn the filter off to see all three.
4. Choose **Editar personal** for `demoResumenPostulaciones()`. Rename it to `demoResumenPostulacionesPorEmpresa()`, add another line to the example and save. Its favorite follows the new identity. Enter inside the example adds a line rather than submitting the form. Required command/description fields must be filled in.
5. Start another edit and choose **Cancelar edición**. Stored data stays unchanged. Invalid or failed saves retain the draft. Built-in entries have no edit/delete controls.
6. Download a JSON backup. It contains personal commands and favorite IDs, not a duplicate of the entire built-in catalog. Import it into a separate browser profile or origin to transfer the notebook; GitHub does not sync this data.
7. Optional: delete a fictional personal command and confirm its name. Its favorite is removed in the same write. Export first if you want a recovery copy.
8. Use **Recargar datos locales** after another tab changes the notebook. Draft fields stay intact. If an edited command changed externally, cancel and reopen the current version before saving. Avoid simultaneous editing in multiple tabs: stale detection is optimistic, not a lock.

## Reproducible automated checks

Run `npm test`. The lifecycle tests use isolated in-memory storage and the same demo fixture to verify import, reload, rename/favorite migration, deletion cleanup, export/fresh restore, repeated-import idempotence and catalog preservation. They do not touch your browser storage or execute the sample code.

## Release verification status

Core local notebook features and data lifecycle are implemented and covered by dependency-free tests. Browser visual checks and browser-level regression automation remain deferred: the native preview was stopped by the user and was not resumed. Native form wiring was checked statically; this is not a claim of browser end-to-end verification. Hosting, accounts, cloud sync and optional collections are outside this local release scope.
