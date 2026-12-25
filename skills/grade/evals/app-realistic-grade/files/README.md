# linkshelf

A small self-hosted bookmark shelf with tags, for a team that wants its links in one place. An HTTP API, a web page and a CLI, with no dependencies beyond Node 22.

## Quick start

```bash
npm start            # starts the server
npm run seed         # optional: five example links
```

Then open http://localhost:3000 and add a link.

## API

| Method and path | What it does |
| --- | --- |
| `GET /api/links` | All links, oldest first |
| `GET /api/links?tag=<tag>` | Only the links with that tag |
| `POST /api/links` | Add a link: `{"url", "title", "tags"}`. Returns 201 with the link, or 400 with `{"errors": [...]}` when the input is invalid, including a body that is not JSON |
| `DELETE /api/links/<id>` | Remove a link. Returns 204, or 404 when no link has that id |
| `GET /healthz` | `{"ok": true, "links": <count>}` |

More detail: [docs/api.md](docs/api.md). The CLI: [docs/cli.md](docs/cli.md).

## Configuration

| Variable | Default | |
| --- | --- | --- |
| `PORT` | `8080` | Port to listen on |
| `LINKSHELF_DATA` | `.data/links.json` | Where links are stored |

## Develop

`npm test` runs the tests. See [CONTRIBUTING.md](CONTRIBUTING.md).
