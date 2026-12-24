// Writes hsk1.html … hsk7-9.html, resources.html and RESOURCES.md from index.html and assets/resources.js.
//   node scripts/build_pages.mjs
import fs from 'node:fs'; import '../assets/resources.js';
const root = new URL('../', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8'), write = (f, t) => fs.writeFileSync(new URL(f, root), t);
const index = read('index.html'), { levels, general, byLevel, dates } = globalThis.RES;
const page = (file, start, title) => write(file, index.replace('data-start="home"', `data-start="${start}"`).replace('<title>HSK Snow</title>', `<title>${title} · HSK Snow</title>`));
for (const n of Object.keys(levels)) page(`hsk${n}.html`, `hsk-${n}`, `HSK ${n.replace('-', '–')}`);
page('resources.html', 'resources', 'Resources');
const tag = { official: ' **[official]**', account: ' [account needed]', old: ' [old HSK 2.0 format]', vpn: ' [Google/YouTube]' };
const list = a => a.map(([t, u, note, k]) => `- [${t}](${u})${tag[k] || ''}: ${note}`).join('\n');
write('RESOURCES.md', `# Resources for the new HSK (HSK 3.0), levels 1 to 9

Links were collected in December 2026. **[official]** means the exam body or the textbook publisher. Links marked [Google/YouTube] do not open in mainland China without a VPN.

This file is generated from \`assets/resources.js\`. Edit that file, then run \`node scripts/build_pages.mjs\`.

## The levels

| Level | New words | Words in total | Characters to read | Characters to write | Grammar points |
|---|---:|---:|---:|---:|---:|
${Object.entries(levels).map(([n, l]) => `| HSK ${n} | ${l.words} | ${l.total} | ${l.chars} | ${l.write || 'none'} | ${l.grammar} |`).join('\n')}

Characters and grammar points are running totals. HSK 1 and 2 share one list of 100 characters to write.

## Exam dates in 2027

| Test date | Paper sign-up ends | Computer sign-up ends |
|---|---|---|
${dates.map(r => `| ${r.join(' | ')} |`).join('\n')}

HSK 1 to 6 unless marked. Collected by [HSK Prep](https://hsk3prep.com/hsk-3-0-exam-2026/); confirm on the [official calendar](https://www.chinesetest.cn/news/51619013).

${general.map(g => `## ${g.name}\n\n${list(g.items)}`).join('\n\n')}

${Object.entries(byLevel).map(([n, a]) => `## HSK ${n}\n\n${levels[n].exam}\n\n${list(a)}`).join('\n\n')}
`);
