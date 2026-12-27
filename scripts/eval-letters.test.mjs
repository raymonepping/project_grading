// Tests for scripts/eval-letters.mjs: the letters a run gave, read from its trace.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradesTable, spread } from './eval-letters.mjs';

const template = '## Grades\n| Lens | Internal (private, producer) | External (public, consumer) | Why, in one line |\n| --- | --- | --- | --- |\n| <lens> | <grade or n/a> | <grade or n/a> | ... |\n';
const scale = '## Grades\n\n| Grade | Means |\n| --- | --- |\n| A+ | Every claim checked |\n';
const own = (fn) => `## Grades\n| Lens | Internal (private, producer) | External (public, consumer) | Why, in one line |\n| --- | --- | --- | --- |\n| Functional | ${fn} | C | totals wrong |\n| Triggering (read, not tested) | B | n/a | thin description |\n| **Overall** | **C** | **C** | capped by Functional |\n`;

test('the last Grades table the run wrote counts, not the template or the scale', () => {
  const rows = gradesTable(scale + template + own('D') + 'later text\n' + own('B+'));
  assert.deepEqual(rows, { Functional: 'B+ / C', Triggering: 'B / n/a', Overall: 'C / C' });
  assert.equal(gradesTable(scale + template), null);
});

test('spread counts steps per audience and ignores n/a', () => {
  assert.equal(spread(['D / D', 'C / C', 'D / D']), 1);
  assert.equal(spread(['B+ / n/a', 'A / n/a']), 1);
  assert.equal(spread(['C / F', 'C / F']), 0);
  assert.equal(spread(['F / A', 'A / A']), 5);
});
