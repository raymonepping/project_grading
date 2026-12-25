# tally

Counts lines and words in text files.

    node tally.js notes.txt draft.md
    node tally.js notes.txt --json     # one JSON object per file

Exits 1 when a file cannot be read, so it is safe in scripts.

Run the tests with `npm test`.
