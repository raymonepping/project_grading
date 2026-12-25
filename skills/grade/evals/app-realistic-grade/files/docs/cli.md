# CLI

`bin/linkshelf` talks to a running server on `PORT` (default 8080).

```bash
bin/linkshelf list
bin/linkshelf add https://example.com "Example" docs reading
```

Exit codes: 0 on success, 1 when the server refuses the input or cannot be reached, 2 for a usage error.
