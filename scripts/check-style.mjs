// npm run check-style [-- posts/file.md ...]
// Checks articles against the writing rules in .claude/skills/write-article/SKILL.md:
// no contractions, no dashes or hyphens in prose, no special characters.
// Code blocks, inline code, link URLs and the front matter keys are ignored.
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(path.join(root, 'posts')).filter((f) => f.endsWith('.md')).map((f) => path.join('posts', f));

// Names that really contain a hyphen. Add project names here.
const ALLOWED_HYPHENATED = ['android-ceiling'];

const CONTRACTION = /\b(?:[a-z]+n['’]t|(?:i|you|we|they|he|she|it|that|there|what|who|here|let)['’](?:s|re|ve|ll|d|m)|i['’]m|can['’]t|won['’]t)\b/gi;
const SPECIAL = [
  [/[—–]/g, 'dash'],
  [/…/g, 'ellipsis'],
  [/[“”‘’«»]/g, 'curly quote'],
  [/[·•]/g, 'dot separator'],
  [/;/g, 'semicolon'],
  [/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, 'emoji'],
  [/&/g, 'ampersand'],
];

function prose(line) {
  return line
    .replace(/`[^`]*`/g, ' ')              // inline code
    .replace(/\]\([^)]*\)/g, '] ')         // link targets
    .replace(/<https?:[^>]*>|https?:\/\/\S+/g, ' ')
    .replace(/^\s*[-*+]\s+/, '')           // list bullets
    .replace(/^\s*-{3,}\s*$/, '')          // horizontal rule
    .replace(new RegExp(ALLOWED_HYPHENATED.join('|'), 'gi'), ' ');
}

let problems = 0;
for (const file of files) {
  const lines = fs.readFileSync(path.resolve(root, file), 'utf8').split('\n');
  let inFront = lines[0] === '---';
  let inCode = false;
  lines.forEach((raw, i) => {
    if (i > 0 && inFront && raw === '---') { inFront = false; return; }
    if (/^\s*(```|~~~)/.test(raw)) { inCode = !inCode; return; }
    if (inCode || i === 0) return;
    let text = raw;
    if (inFront) {
      const m = raw.match(/^(title|prompt|summary):\s*(.*)$/);
      if (!m) return;                      // only prose fields of the front matter
      text = m[2];
    }
    text = prose(text);
    const found = [];
    for (const m of text.matchAll(CONTRACTION)) found.push(`contraction "${m[0]}"`);
    for (const [re, name] of SPECIAL) for (const m of text.matchAll(re)) found.push(`${name} "${m[0]}"`);
    for (const m of text.matchAll(/\b\w+-\w+(?:-\w+)*\b/g)) found.push(`hyphen "${m[0]}"`);
    for (const f of found) {
      console.log(`${file}:${i + 1}  ${f}`);
      problems++;
    }
  });
}

if (problems) {
  console.log(`\n${problems} problem(s). Rewrite these sentences with simple words.`);
  process.exit(1);
}
console.log(`OK, ${files.length} file(s) follow the writing rules.`);
