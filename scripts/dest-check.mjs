#!/usr/bin/env node
// Refuses an install or uninstall path that resolves into this checkout (through a symlink or ..),
// or that holds the checkout, so make install and make uninstall can never delete the source.
// Usage: node scripts/dest-check.mjs <dest>
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fs.realpathSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'));
const dest = path.resolve(process.argv[2] ?? '');
let base = dest;
const rest = [];
while (!fs.existsSync(base)) { rest.unshift(path.basename(base)); base = path.dirname(base); }
const real = path.join(fs.realpathSync(base), ...rest);
if (real === repo || real.startsWith(repo + path.sep)) {
  console.log(`refusing: ${dest} resolves to ${real}, inside this checkout`);
  process.exit(1);
}
if (repo.startsWith(real + path.sep)) {
  console.log(`refusing: ${dest} resolves to ${real}, which holds this checkout`);
  process.exit(1);
}
