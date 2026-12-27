// Tests for skills/grade/scripts/report.mjs: the HTML view of an opinion and an approval.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { render, markdown, inline, overall } from '../skills/grade/scripts/report.mjs';

const opinion = `# Claude's opinion on tally

A CLI. Graded for me and the team.

## Grades
| Lens | Me | Team | Why, in one line |
| --- | --- | --- | --- |
| Functional | B | C | counts are right |
| Frontend | n/a | n/a | CLI |
| **Overall** | **B** | **C** | capped by Backend |

## How it gets an A+
Where it stands: **C**. One step from B.

- first
- second
`;

test('a report shows the overall grade per audience and keeps the tables', () => {
  const html = render({ agent: 'claude', opinion, approval: '' });
  assert.match(html, /<title>tally: grade report<\/title>/);
  assert.match(html, /class="big g-b">B<\/span><small>Me<\/small>/);
  assert.match(html, /class="big g-c">C<\/span><small>Team<\/small>/);
  assert.match(html, /<tr class="overall">/);
  assert.match(html, /<span class="na">n\/a<\/span>/);
  assert.match(html, /<ul><li>first<\/li><li>second<\/li><\/ul>/);
  assert.deepEqual(overall(opinion), [{ audience: 'Me', grade: 'B' }, { audience: 'Team', grade: 'C' }]);
});

test('text from the subject cannot inject markup, scripts or unsafe links', () => {
  const hostile = '<script>alert(1)</script> <img src=x onerror=alert(1)> [click](javascript:alert(1)) [ok](https://example.com/a?b=1&c=2) `<b>code</b>`';
  const html = inline(hostile);
  assert.doesNotMatch(html, /<script|<img|javascript:/i);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /click/);
  assert.match(html, /<a href="https:\/\/example.com\/a\?b=1&amp;c=2" rel="noopener noreferrer">ok<\/a>/);
  assert.match(html, /<code>&lt;b&gt;code&lt;\/b&gt;<\/code>/);
  const page = render({ agent: 'claude', opinion: `# Claude's opinion on <script>x</script>\n\n\`\`\`\n</code><script>y</script>\n\`\`\`\n`, approval: '' });
  assert.doesNotMatch(page, /<script/i);
  assert.match(page, /Content-Security-Policy" content="default-src 'none'/);
});

test('code fences, headings and quotes render', () => {
  const html = markdown('## Title\n\n```text\na | b\n```\n\n> quoted\n> line\n');
  assert.match(html, /<h2>Title<\/h2>/);
  assert.match(html, /<pre><code>a \| b<\/code><\/pre>/);
  assert.match(html, /<blockquote>quoted line<\/blockquote>/);
});

test('the script writes <agent>_report.html beside the files, for each agent', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-report-'));
  fs.writeFileSync(path.join(dir, 'claude_opinion.md'), opinion);
  fs.writeFileSync(path.join(dir, 'Claude_approval.md'), opinion.replace('opinion on', 'approval of'));
  fs.writeFileSync(path.join(dir, 'codex_opinion.md'), opinion);
  const r = spawnSync(process.execPath, ['skills/grade/scripts/report.mjs', dir], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(fs.existsSync(path.join(dir, 'claude_report.html')));
  assert.ok(fs.existsSync(path.join(dir, 'codex_report.html')));
  assert.match(fs.readFileSync(path.join(dir, 'claude_report.html'), 'utf8'), /id="approval"/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('the header shows current grades only, not the Was column', () => {
  const approval = "# Claude's approval of tally\n\n| Lens | Me | Was |\n| --- | --- | --- |\n| **Overall** | **A** | **B+** |\n";
  assert.deepEqual(overall(approval), [{ audience: 'Me', grade: 'A' }]);
  const html = render({ agent: 'claude', opinion: approval, approval });
  assert.equal((html.match(/class="big /g) || []).length, 1);
});

test('bold around a code span renders, and code stays literal', () => {
  assert.equal(inline('**run `make` first**'), '<strong>run <code>make</code> first</strong>');
  assert.equal(inline('`**not bold**`'), '<code>**not bold**</code>');
});

test('a one-lens grade gets its own report, beside the full one', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-report-'));
  fs.writeFileSync(path.join(dir, 'claude_opinion.md'), opinion);
  fs.writeFileSync(path.join(dir, 'claude_opinion_security.md'), opinion.replace('tally', 'tally security'));
  const r = spawnSync(process.execPath, ['skills/grade/scripts/report.mjs', dir], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(fs.readFileSync(path.join(dir, 'claude_report_security.html'), 'utf8'), /tally security/);
  assert.match(fs.readFileSync(path.join(dir, 'claude_report.html'), 'utf8'), /<title>tally: grade report/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('an Overall cell with a note keeps its audience in the header', () => {
  const md = '| Lens | Me | You |\n| --- | --- | --- |\n| **Overall** | **A (was B+)** | **C** |\n';
  assert.deepEqual(overall(md), [{ audience: 'Me', grade: 'A' }, { audience: 'You', grade: 'C' }]);
});

test('an approval that disagrees with the opinion is shown, not hidden', () => {
  const approval = "# Claude's approval of tally\n\n| Lens | Me | Team |\n| --- | --- | --- |\n| **Overall** | **A+** | **A+** |\n";
  const html = render({ agent: 'claude', opinion, approval });
  assert.match(html, /class="big g-b">B<\/span><small>Me/);
  assert.match(html, /class="clash">The opinion says Me B, Team C; the approval says Me A\+, Team A\+/);
  assert.doesNotMatch(render({ agent: 'claude', opinion, approval: opinion }), /class="clash"/);
});

test('a planted symlink in the grade folder is replaced, never written through', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-report-'));
  const victim = path.join(dir, 'zshrc');
  fs.writeFileSync(victim, 'export KEEP=1\n');
  const grading = path.join(dir, '.grading');
  fs.mkdirSync(grading);
  fs.writeFileSync(path.join(grading, 'claude_opinion.md'), opinion);
  fs.symlinkSync(victim, path.join(grading, 'claude_report.html'));
  const r = spawnSync(process.execPath, ['skills/grade/scripts/report.mjs', grading], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.readFileSync(victim, 'utf8'), 'export KEEP=1\n');
  assert.ok(!fs.lstatSync(path.join(grading, 'claude_report.html')).isSymbolicLink());
  fs.rmSync(dir, { recursive: true, force: true });
});

test('a symlinked grade folder or opinion is refused', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-report-'));
  const real = path.join(dir, 'elsewhere');
  fs.mkdirSync(real);
  fs.writeFileSync(path.join(real, 'claude_opinion.md'), opinion);
  fs.symlinkSync(real, path.join(dir, '.grading'));
  const folder = spawnSync(process.execPath, ['skills/grade/scripts/report.mjs', path.join(dir, '.grading')], { encoding: 'utf8' });
  assert.equal(folder.status, 1);
  assert.match(folder.stderr, /is a symlink/);
  const own = path.join(dir, 'own');
  fs.mkdirSync(own);
  fs.symlinkSync(path.join(real, 'claude_opinion.md'), path.join(own, 'claude_opinion.md'));
  const input = spawnSync(process.execPath, ['skills/grade/scripts/report.mjs', own], { encoding: 'utf8' });
  assert.equal(input.status, 1);
  assert.ok(!fs.existsSync(path.join(own, 'claude_report.html')));
  assert.ok(!fs.existsSync(path.join(real, 'claude_report.html')));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('an underscore in the agent or the lens still gets its report, and an unreadable name fails loudly', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'grade-report-'));
  for (const f of ['claude_opinion.md', 'claude_opinion_security_and_privacy.md', 'ibm_bob_opinion.md']) fs.writeFileSync(path.join(dir, f), opinion);
  const ok = spawnSync(process.execPath, ['skills/grade/scripts/report.mjs', dir], { encoding: 'utf8' });
  assert.equal(ok.status, 0, ok.stderr);
  for (const f of ['claude_report.html', 'claude_report_security_and_privacy.html', 'ibm_bob_report.html']) assert.ok(fs.existsSync(path.join(dir, f)), `no ${f}`);
  fs.writeFileSync(path.join(dir, 'Claude opinion.md'), opinion);
  const loud = spawnSync(process.execPath, ['skills/grade/scripts/report.mjs', dir], { encoding: 'utf8' });
  assert.equal(loud.status, 1);
  assert.match(loud.stderr, /skipped Claude opinion\.md/);
  fs.rmSync(dir, { recursive: true, force: true });
});
