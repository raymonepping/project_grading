// Load data/seed.json into the store, skipping URLs it already has.
const config = require('../src/config');
const { createStore } = require('../src/store');
const { validateLink } = require('../src/validate');
const seed = require('../data/seed.json');

const store = createStore(config.dataFile);
const have = new Set(store.list().map((l) => l.url));
let added = 0;
for (const raw of seed) {
  const { value, errors } = validateLink(raw);
  if (errors) throw new Error(`bad seed entry ${raw.url}: ${errors.join(', ')}`);
  if (!have.has(value.url)) { store.add(value); added += 1; }
}
console.log(`seeded ${added} link(s) into ${config.dataFile}`);
