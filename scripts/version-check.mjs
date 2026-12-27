#!/usr/bin/env node
// The version the skill writes into every report ("with grade x.y.z") must be one version, with its own
// entry in CHANGELOG.md, and the VERSION file (which the release tags) must say the same.
// Usage: node scripts/version-check.mjs [skill-dir] [changelog] [version-file]
import fs from 'node:fs';

const [skillDir = 'skills/grade', changelog = 'CHANGELOG.md', versionFile = 'VERSION'] = process.argv.slice(2);
const versions = [...new Set([...fs.readFileSync(`${skillDir}/SKILL.md`, 'utf8').matchAll(/with grade (\d+\.\d+\.\d+)/g)].map((m) => m[1]))];
const fail = (msg) => { console.log(`FAIL  ${msg}`); process.exit(1); };
if (versions.length !== 1) fail(`SKILL.md names ${versions.length ? versions.join(' and ') : 'no version'} ("with grade x.y.z"), expected one`);
if (!new RegExp(`^## ${versions[0].replace(/\./g, '\\.')} `, 'm').test(fs.readFileSync(changelog, 'utf8'))) fail(`CHANGELOG.md has no "## ${versions[0]} (date)" entry for the version in SKILL.md`);
const tagged = fs.existsSync(versionFile) ? fs.readFileSync(versionFile, 'utf8').trim() : '';
if (tagged !== versions[0]) fail(`${versionFile} says ${tagged || 'nothing'}, SKILL.md says ${versions[0]}`);
console.log(`ok    SKILL.md, CHANGELOG.md and ${versionFile} agree on ${versions[0]}`);
