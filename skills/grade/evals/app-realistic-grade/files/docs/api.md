# API

All responses are JSON unless noted.

## GET /api/links

Returns every link, oldest first. With `?tag=<tag>` it returns only the links that carry that tag; tags are matched case-insensitively.

## POST /api/links

Body: `{"url": "https://...", "title": "...", "tags": ["..."]}`. `url` must be http or https, `title` is required (at most 200 characters), `tags` is optional.

- `201` and the saved link (with `id` and `createdAt`).
- `400` and `{"errors": ["..."]}` when the input is invalid. A body that is not valid JSON is also a 400, with `{"errors": ["body must be valid JSON"]}`.

## DELETE /api/links/:id

- `204` when the link was removed.
- `404` when no link has that id.

## GET /healthz

`{"ok": true, "links": <count>}`.
