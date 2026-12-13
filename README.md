# Diccionario de Comandos

A Spanish command notebook for JavaScript, Ruby, HTML, CSS and Bash. This continues the original repository and preserves its catalog and dark/orange visual identity.

## Run locally

Requires Node 20 or newer. No packages or global tools need installing.

```sh
npm start
# http://127.0.0.1:3112
npm test
```

The server binds to loopback only and serves the app's HTML/modules, not Git metadata or runtime files. Use the local server rather than opening index.html directly, because browser modules require an HTTP origin.

## Features

- Search command names, descriptions and examples with accent-insensitive, multi-term matching and language filtering.
- Browse 20 results per page with accurate ranges, keyboard-operable controls and a skip link. Filters return to page one; page navigation focuses the results heading.
- Copy commands or examples through native buttons. Snippets are text and are never executed by the app.
- Add and edit validated personal commands; duplicate command/language identities are rejected. Rename or change language without losing favorites. Canceling keeps stored data unchanged; failed saves retain the draft.
- Write multiline examples in a resizable code field. Enter adds a newline there; the native form supports keyboard submission from single-line fields and marks required fields.
- Delete personal commands and their favorite together; the built-in catalog is read-only.
- Save favorites and combine favorites-only with search and language filters.
- Download a versioned JSON backup of personal commands and favorites.
- Import a validated backup or legacy command array. Preview counts before confirming; existing identities win over duplicates.

## Data and privacy

This is a browser-local notebook, not an account service. Storage is specific to the browser and origin (scheme, hostname and port). Keep the same localhost address when returning; changing computers, browsers or ports does not transfer data automatically. Export a backup before changing or clearing browser data.

Legacy `customCommands` arrays are read without overwriting the original key. New changes use one versioned `commandDictionaryState` value so commands and favorites are committed atomically. Corrupt or inaccessible storage blocks mutations and leaves source data untouched; search and copy of built-in commands remain available. Changes from another tab refresh results without clearing your draft. A pre-write snapshot check rejects known stale data (including changes to legacy storage before migration); retry only after reviewing the refreshed notebook. An edited command that changed or disappeared in another tab cannot be overwritten by an old draft. Use **Recargar datos locales** to re-read repaired or externally changed storage. This is optimistic conflict detection, not a lock: localStorage cannot atomically compare and write, so avoid editing simultaneously in multiple tabs. Corrupt external data blocks further writes.

Clipboard access may be denied; the app reports failure and leaves text selectable.

Backups accept at most 1 MiB, 1000 personal commands and 2000 favorite IDs (up to 2100 characters each). The merged result must satisfy the same limits before confirmation; backup and storage validation use the same rules. Imports validate the whole file before persisting, merge without overwriting existing entries, ignore unknown imported favorite IDs, and render strings as text. Import is not a way to execute commands. Backups can include private personal snippets; keep downloaded files private. No data is sent to an API.

## Verification and scope

Dependency-free Node tests cover catalog preservation, literal/normalized search, invalid data, storage failures, atomic favorites, edit/rename favorite migration, pagination boundaries, stale-tab write rejection, backup merge safety and limits, and static-server boundaries. No Ruby, Le Wagon, global Git, or system settings are changed.

Use the [demo walkthrough](docs/WALKTHROUGH.md) and fictional [JSON backup](docs/demo-backup.json) for a repeatable portfolio demonstration. Lifecycle tests verify the complete data workflow without changing browser storage.

The core local implementation is complete. Browser visual/end-to-end verification remains deferred after the preview was stopped; no such verification is claimed. The static page can be hosted separately, but publication/account configuration is not included here. See BACKLOG.md for deferred optional improvements. Local data is not synced to GitHub.
