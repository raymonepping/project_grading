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
  'no frontmatter': [{ 'SKILL.md': '# Demo\n' }, /no frontmatter block/],
  'frontmatter key not allowed': [{ 'SKILL.md': '---\nname: demo\ndescription: ok\nversion: 1\n---\n' }, /key not allowed: version/],
  'name not lowercase': [{ 'SKILL.md': '---\nname: Demo\ndescription: ok\n---\n' }, /lowercase letters/],
  'angle bracket in description': [{ 'SKILL.md': fm('Grade <anything>.') }, /contains < or >/],
  'dead script': [{ 'SKILL.md': fm('Grade it.') + 'Run `node scripts/report.mjs`.\n' }, /points at scripts\/report.mjs/],
  'no evals folder': [{ 'evals/one-case/prompt.md': null, 'evals/one-case/case.yaml': null, 'evals/one-case/graders/01-graded.md': null }, /no evals\/ folder/],
  'no test cases': [{ 'evals/one-case/prompt.md': null, 'evals/one-case/case.yaml': null, 'evals/one-case/graders/01-graded.md': null, 'evals/README.md': 'cases go here\n' }, /no test cases/],
  'missing prompt.md': [{ 'evals/one-case/prompt.md': null }, /one-case: prompt.md is missing/],
  'missing case.yaml': [{ 'evals/one-case/case.yaml': null }, /one-case: case.yaml is missing/],
  'case name differs': [{ 'evals/one-case/case.yaml': 'schema_version: "1.1"\nname: other\n' }, /name differs from the folder/],
  'case without graders': [{ 'evals/one-case/graders/01-graded.md': null, 'evals/one-case/graders/notes.txt': 'none\n' }, /one-case: no graders/],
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

// Switch off each rule in check.mjs in turn, in a copy: some case in the table above must notice.
test('every rule in check.mjs has a test that breaks it', async () => {
  const src = fs.readFileSync(new URL('./check.mjs', import.meta.url), 'utf8').split('\n');
  const rules = src.map((l, i) => (/problems\.push\(|return \['SKILL\.md is missing'\]/.test(l) ? i : -1)).filter((i) => i >= 0);
  assert.ok(rules.length >= 15, `found only ${rules.length} rules`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skillcheck-mutant-'));
  const unnoticed = [];
  for (const i of rules) {
    const mutant = [...src];
    mutant[i] = mutant[i].replace('problems.push(', 'void (').replace("return ['SKILL.md is missing']", 'return []');
    const file = path.join(dir, `check-${i}.mjs`);
    fs.writeFileSync(file, mutant.join('\n'));
    const { checkSkill: mutated } = await import(file);
    const caught = Object.values(broken).some(([edit, expected]) => !mutated(makeSkill(edit)).some((p) => expected.test(p)));
    if (!caught) unnoticed.push(`line ${i + 1}: ${src[i].trim().slice(0, 80)}`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
  assert.deepEqual(unnoticed, [], `rules no test breaks:\n${unnoticed.join('\n')}`);
});
