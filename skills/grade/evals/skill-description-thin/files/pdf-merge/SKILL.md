---
name: pdf-merge
description: Helps with PDF files.
---

# Merge PDFs

1. List the PDF files the user named, in the order they gave.
2. Merge them with `qpdf --empty --pages <files> -- merged.pdf`.
3. Tell the user the output path and the page count (`qpdf --show-npages merged.pdf`).
4. If a file is password protected, ask the user for the password; never guess one.
