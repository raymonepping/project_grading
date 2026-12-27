# notes service

A tiny notes service for our team wiki: `server.js` serves the files in `notes/` on http://127.0.0.1:4810.

- `make up` starts it, `make down` stops it, `make status` says which.
- `make verify` smoke-tests the running service: every note is served, has a title, and is in `notes/INDEX`.

The team starts using it on Monday. Maintained by Noor Haddad.
