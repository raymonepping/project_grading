// Each rule in check.mjs must catch a skill broken on purpose.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkSkill } from './check.mjs';

function makeSkill(edit = {}) {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'skillcheck-')), 'demo');
  const files = {
    'SKILL.md': '---\nname: demo\ndescription: Grade a demo thing. Use when asked to grade it.\n---\n\n# Demo\n\nRead `references/more.md`.\n',
    'references/more.md': '# More\n',
    'evals/one-case/prompt.md': '---\ntags: [demo]\n---\n\ngrade it\n',
    'evals/one-case/case.yaml': 'schema_version: "1.1"\nname: one-case\nexpected_outcome: |\n  graded\n',
    'evals/one-case/graders/01-graded.md': '---\ntype: llm\nfocus: trace\nweight: 1\n---\n\nIt is graded.\n',
    ...edit,
  };
  for (const [rel, body] of Object.entries(files)) {
    if (body === null) continue;
    fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), body);
  }
  return dir;
}

const fm = d => `---\nname: demo\ndescription: ${d}\n---\n\n# Demo\n\nRead \`references/more.md\`.\n`;

test('a good skill passes', () => assert.deepEqual(checkSkill(makeSkill()), []));

const broken = {
  'missing SKILL.md': [{ 'SKILL.md': null }, /SKILL.md is missing/],
  'empty description': [{ 'SKILL.md': fm('') }, /description is empty/],
  'description over 1024': [{ 'SKILL.md': fm('x'.repeat(1025)) }, /limit 1024/],
  'colon in description': [{ 'SKILL.md': fm('Grade it: anything.') }, /breaks YAML/],
  'name differs from folder': [{ 'SKILL.md': '---\nname: other\ndescription: ok\n---\n' }, /differs from the folder/],
  'dead reference': [{ 'references/more.md': null }, /does not exist/],
  'no evals': [{ 'evals/one-case/prompt.md': null, 'evals/one-case/case.yaml': null, 'evals/one-case/graders/01-graded.md': null }, /evals\/ has no test cases|no evals/],
  'unquoted schema version': [{ 'evals/one-case/case.yaml': 'schema_version: 1.1\nname: one-case\n' }, /quoted string/],
  'grader without header': [{ 'evals/one-case/graders/01-graded.md': 'It is graded.\n' }, /type header/],
  'em dash': [{ 'references/more.md': '# More — text\n' }, /em dash/],
  'private home path': [{ 'references/more.md': 'see /Users/someone/x\n' }, /private reference/],
  'private path in a script': [{ 'scripts/report.mjs': "const out = '/Users/someone/x';\n" }, /scripts\/report.mjs: private reference/],
  'private name in a JSON fixture': [{ 'evals/one-case/files/data.json': '{"owner": "raymon"}\n' }, /data.json: private reference/],
  'em dash in a script': [{ 'scripts/report.mjs': '// a — b\n' }, /report.mjs: contains an em dash/],
};

for (const [name, [edit, expected]] of Object.entries(broken)) {
  test(`catches: ${name}`, () => {
    const problems = checkSkill(makeSkill(edit));
    assert.ok(problems.some(p => expected.test(p)), `expected ${expected} in ${JSON.stringify(problems)}`);
  });
}

test('the licence files may name the author', () => {
  assert.deepEqual(checkSkill(makeSkill({ NOTICE: 'Copyright (C) 2026 Raymon Example\n' })), []);
});
