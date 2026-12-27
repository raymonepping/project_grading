#!/usr/bin/env node
// Turn <agent>_opinion.md and <agent>_approval.md into one self-contained <agent>_report.html beside them.
// The Markdown stays the record; this is a view of it. No dependencies, no network, no scripts or
// external assets in the output, and every piece of text is escaped.
//   node report.mjs <folder> [agent]      (agent defaults to every *_opinion.md in the folder)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const GRADES = ['A+', 'A', 'B+', 'B', 'C', 'D', 'F'];
const gradeClass = (g) => ({ 'A+': 'a', A: 'a', 'B+': 'b', B: 'b', C: 'c', D: 'f', F: 'f' })[g];

// Links survive only when they point somewhere harmless: the web or a relative path.
function safeHref(url) {
  if (/^https?:\/\//i.test(url)) return url;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url) && !url.startsWith('//')) return url;
  return null;
}

// Code spans are set aside first (as \u0000n\u0000), so bold and links can wrap them and never reach inside them.
export function inline(text) {
  const codes = [];
  let s = esc(text.replace(/\u0000/g, '').replace(/`([^`]*)`/g, (_, c) => `\u0000${codes.push(c) - 1}\u0000`));
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const href = safeHref(u.replace(/&amp;/g, '&'));
    return href ? `<a href="${esc(href)}" rel="noopener noreferrer">${t}</a>` : t;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[i])}</code>`);
}

function cell(raw) {
  const plain = raw.replace(/\*\*/g, '').trim();
  if (GRADES.includes(plain)) return `<span class="g g-${gradeClass(plain)}">${esc(plain)}</span>`;
  if (/^n\/a$/i.test(plain)) return '<span class="na">n/a</span>';
  return inline(raw.trim());
}

const splitRow = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map((c) => c.replace(/\\\|/g, '|'));

export function markdown(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let para = [];
  const flush = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line)) {
      flush();
      const body = [];
      while (++i < lines.length && !/^```/.test(lines[i])) body.push(lines[i]);
      out.push(`<pre><code>${esc(body.join('\n'))}</code></pre>`);
    } else if (/^#{1,4} /.test(line)) {
      flush();
      const level = line.match(/^#+/)[0].length;
      out.push(`<h${level}>${inline(line.replace(/^#+ /, ''))}</h${level}>`);
    } else if (/^\s*\|/.test(line) && /^\s*\|?[\s:-]+\|/.test(lines[i + 1] || '') && /-/.test(lines[i + 1])) {
      flush();
      const head = splitRow(line);
      const rows = [];
      i += 1;
      while (i + 1 < lines.length && /^\s*\|/.test(lines[i + 1])) rows.push(splitRow(lines[++i]));
      const tr = (r, tag) => `<tr>${r.map((c) => `<${tag}>${tag === 'th' ? inline(c.trim()) : cell(c)}</${tag}>`).join('')}</tr>`;
      const cls = rows.map((r) => (/overall/i.test(r[0] || '') ? ' class="overall"' : ''));
      out.push(`<div class="table"><table><thead>${tr(head, 'th')}</thead><tbody>${rows.map((r, k) => tr(r, 'td').replace('<tr>', `<tr${cls[k]}>`)).join('')}</tbody></table></div>`);
    } else if (/^\s*([-*]|\d+\.) /.test(line)) {
      flush();
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      for (; i < lines.length && /^\s*([-*]|\d+\.) /.test(lines[i]); i++) {
        let item = lines[i].replace(/^\s*([-*]|\d+\.) /, '');
        while (i + 1 < lines.length && /^\s{2,}\S/.test(lines[i + 1]) && !/^\s*([-*]|\d+\.) /.test(lines[i + 1])) item += ' ' + lines[++i].trim();
        items.push(`<li>${inline(item)}</li>`);
      }
      i -= 1;
      out.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`);
    } else if (/^> ?/.test(line)) {
      flush();
      const body = [];
      for (; i < lines.length && /^> ?/.test(lines[i]); i++) body.push(lines[i].replace(/^> ?/, ''));
      i -= 1;
      out.push(`<blockquote>${inline(body.join(' '))}</blockquote>`);
    } else if (!line.trim()) flush();
    else para.push(line.trim());
  }
  flush();
  return out.join('\n');
}

// The overall grades per audience, from the Grades table's Overall row.
export function overall(md) {
  const lines = md.split('\n');
  const at = lines.findIndex((l) => /^\|\s*\**overall/i.test(l));
  if (at < 0) return [];
  let h = at;
  while (h > 0 && /^\s*\|/.test(lines[h - 1])) h -= 1;
  const head = splitRow(lines[h]);
  const row = splitRow(lines[at]);
  // Audience columns only: "Was" holds the previous grade and "Why" the reason, never a current grade.
  // The leading grade counts, so "A (was B+)" reads as A and the audience stays in the header.
  const lead = (c) => ((c || '').replace(/\*\*/g, '').trim().match(/^(A\+|B\+|[ABCDF])(?![\w+])/) || [])[1];
  return head.slice(1).map((aud, k) => ({ audience: aud.trim(), grade: lead(row[k + 1]) }))
    .filter((x) => !/^(was|why)\b/i.test(x.audience) && x.grade);
}

const CSS = `
:root{--ink:#14171c;--muted:#566070;--line:#d9dde3;--paper:#ffffff;--ground:#f3f5f8;--accent:#1d4e89}
*{box-sizing:border-box}
body{margin:0;background:var(--ground);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:64rem;margin:0 auto;padding:2rem 1.25rem 4rem}
header.card{background:var(--ink);color:#fff;border-radius:14px;padding:1.75rem 2rem;display:grid;grid-template-columns:1fr auto;gap:1.5rem;align-items:center}
header.card h1{margin:0 0 .35rem;font-size:1.6rem;line-height:1.2}
header.card p{margin:0;color:#c9d1dc}
header.card code{background:rgba(255,255,255,.14);color:#fff}
.overalls{display:flex;gap:1rem;flex-wrap:wrap}
header.card p.clash{margin-top:.6rem;color:#ffd59a;font-weight:600}
.overalls div{text-align:center;min-width:6.5rem}
.overalls .big{display:block;font-size:2.6rem;font-weight:750;line-height:1;padding:.55rem .75rem;border-radius:10px;background:#fff;color:var(--ink)}
.overalls small{display:block;margin-top:.4rem;color:#c9d1dc;font-size:.8rem}
nav{margin:1.25rem 0;display:flex;gap:1rem;font-size:.95rem}
nav a{color:var(--accent)}
section{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:1.5rem 2rem;margin-top:1.25rem}
section>h1{font-size:1.35rem;margin-top:0}
h2{font-size:1.15rem;margin:1.75rem 0 .5rem;padding-top:1rem;border-top:1px solid var(--line)}
h3{font-size:1rem}
.table{overflow-x:auto;margin:.75rem 0}
table{border-collapse:collapse;width:100%;font-size:.93rem}
th,td{text-align:left;vertical-align:top;padding:.5rem .6rem;border-bottom:1px solid var(--line)}
th{font-weight:650;color:var(--muted);font-size:.82rem;text-transform:none}
tr.overall td{font-weight:650;background:#f7f8fa}
.g{display:inline-block;min-width:2.4em;text-align:center;font-weight:700;border-radius:6px;padding:.05rem .4rem}
.g-a{background:#e3f4ea;color:#14592f}.g-b{background:#e4edf9;color:#1a4478}.g-c{background:#fbf0d9;color:#6e4a00}.g-f{background:#fbe3e1;color:#8a1f17}
.overalls .big.g-a{color:#14592f}.overalls .big.g-b{color:#1a4478}.overalls .big.g-c{color:#6e4a00}.overalls .big.g-f{color:#8a1f17}
.na{color:var(--muted)}
code{font:.88em ui-monospace,SFMono-Regular,Menlo,monospace;background:#eef1f5;border-radius:4px;padding:.05rem .3rem}
pre{background:#eef1f5;border-radius:8px;padding:.8rem 1rem;overflow-x:auto}pre code{background:none;padding:0}
blockquote{margin:1rem 0;padding:.25rem 1rem;border-left:3px solid var(--line);color:var(--muted)}
a{color:var(--accent)}
footer{margin-top:2rem;color:var(--muted);font-size:.85rem}
@media (max-width:640px){header.card{grid-template-columns:1fr;padding:1.25rem}section{padding:1.1rem}}
@media print{body{background:#fff}header.card{background:#fff;color:var(--ink);border:1px solid var(--line)}header.card p,.overalls small{color:var(--muted)}.overalls .big{border:1px solid var(--line)}nav{display:none}section{border:none;padding:0;break-inside:auto}}
`;

export function render({ agent, opinion, approval, lens = '' }) {
  const h1 = (opinion.match(/^# (.+)$/m) || [])[1] || `${agent} report`;
  const subject = h1.replace(/^.*?(opinion|approval) (on|of) /i, '');
  const where = (opinion.match(/^Where it stands: (.+)$/m) || [])[1];
  // The opinion's grades lead, as its "Where it stands" line does; an approval that disagrees is shown, never hidden.
  const fromOpinion = overall(opinion);
  const fromApproval = overall(approval || '');
  const grades = fromOpinion.length ? fromOpinion : fromApproval;
  const key = (gs) => gs.map((g) => `${g.audience} ${g.grade}`).join(', ');
  const clash = fromOpinion.length && fromApproval.length && key(fromOpinion) !== key(fromApproval)
    ? `<p class="clash">The opinion says ${esc(key(fromOpinion))}; the approval says ${esc(key(fromApproval))}. One of them is out of date.</p>` : '';
  const big = grades.map((g) => `<div><span class="big g-${gradeClass(g.grade)}">${esc(g.grade)}</span><small>${esc(g.audience)}</small></div>`).join('');
  const nav = approval ? '<nav><a href="#opinion">Opinion</a><a href="#approval">Approval</a></nav>' : '';
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<title>${esc(subject)}: grade report</title>
<style>${CSS}</style></head>
<body><main>
<header class="card"><div><h1>${inline(subject)}</h1>${where ? `<p>Where it stands: ${inline(where)}</p>` : ''}${clash}</div><div class="overalls">${big}</div></header>
${nav}
<section id="opinion">${markdown(opinion)}</section>
${approval ? `<section id="approval">${markdown(approval)}</section>` : ''}
<footer>Made from ${esc(agent)}_opinion${esc(lens)}.md${approval ? ` and ${esc(agent)}_approval${esc(lens)}.md` : ''}, which stay the record. Regenerate after every revision.</footer>
</main></body></html>
`;
}

// Run as a script: compare real paths, so a space (%20 in the URL) or a symlink still counts.
const isMain = () => { try { return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } };
if (isMain()) {
  const [dir, only] = process.argv.slice(2);
  if (!dir || !fs.existsSync(dir)) { console.error('usage: node report.mjs <folder> [agent]'); process.exit(2); }
  // A graded repo may hold planted links: never read or write through one.
  const isLink = (p) => fs.lstatSync(p).isSymbolicLink();
  if (isLink(path.resolve(dir))) { console.error(`refusing: ${dir} is a symlink; write the grade to a real folder`); process.exit(1); }
  const files = fs.readdirSync(dir);
  const find = (name) => files.find((f) => f.toLowerCase() === name);
  // <agent>_opinion.md, or <agent>_opinion_<lens>.md for a grade of one lens; each gets its own report.
  // Agent and lens may hold underscores (ibm_bob, security_and_privacy): the first "_opinion" splits them.
  const named = /^([a-z0-9_-]+?)_opinion((?:_[a-z0-9-]+)+)?\.md$/i;
  const grades = files.map((f) => f.match(named)).filter(Boolean)
    .map((m) => ({ agent: m[1].toLowerCase(), lens: (m[2] || '').toLowerCase() }))
    .filter((g) => !only || g.agent === only.toLowerCase());
  // An opinion the pattern can't read is named, never skipped in silence.
  for (const f of files.filter((f) => /opinion.*\.md$/i.test(f) && !named.test(f))) {
    console.error(`skipped ${f}: name it <agent>_opinion.md or <agent>_opinion_<lens>.md (letters, digits, - and _)`);
    process.exitCode = 1;
  }
  if (!grades.length) { console.error(`no ${only ? only.toLowerCase() : '<agent>'}_opinion.md in ${dir}`); process.exit(1); }
  for (const { agent, lens } of grades) {
    const op = find(`${agent}_opinion${lens}.md`);
    const ap = find(`${agent}_approval${lens}.md`);
    const link = [op, ap].find((f) => f && isLink(path.join(dir, f)));
    if (link) { console.error(`refusing: ${link} is a symlink`); process.exitCode = 1; continue; }
    const html = render({ agent, lens, opinion: fs.readFileSync(path.join(dir, op), 'utf8'), approval: ap ? fs.readFileSync(path.join(dir, ap), 'utf8') : '' });
    // Write a new file and rename it into place: a planted link at out is replaced, never followed.
    const out = path.join(dir, `${agent}_report${lens}.html`);
    const tmp = path.join(dir, `.${agent}_report${lens}.${process.pid}.tmp`);
    fs.writeFileSync(tmp, html, { flag: 'wx' });
    fs.renameSync(tmp, out);
    console.log(out);
  }
}
