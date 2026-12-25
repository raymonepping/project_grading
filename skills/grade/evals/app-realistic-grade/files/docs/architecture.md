# Architecture

- `src/server.js` builds a plain `node:http` server from a list of handlers: health, the links API, then static files from `public/`.
- `src/store.js` keeps links in one JSON file. Writes go to a temp file and are renamed into place, so a crash never leaves half a file.
- `src/validate.js` checks and normalises input; `src/tags.js` stores tags lowercased and deduplicated.
- No database and no dependencies: one team, a few thousand links at most.
