/* One small app for every page. The page's data-start says which view opens first; links use #hsk-1, #hsk-1-quiz, #resources. */
{
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const store = {
  get(k, d) { try { return { ...d, ...JSON.parse(localStorage.getItem(k) || '{}') }; } catch (e) { return { ...d }; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private window: keep going without saving */ } }
};
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const LV = ['1', '2', '3', '4', '5', '6', '7-9'], label = n => 'HSK ' + n.replace('-', '–'), main = $('#main');
const S = store.get('hsk-snow-settings', { mode: document.documentElement.dataset.mode, snow: calm ? 'still' : 'falling', amount: 50, voice: 'recorded', speed: 1, sentPy: 'show', sentEn: 'show', auto: false, effects: true, wind: false, volume: 70, front: 'zh', pinyin: false, order: 'list', kinds: ['meaning', 'word', 'pinyin'], count: 10 });
const P = store.get('hsk-snow-progress', {});      // word id -> [box 0..4, day it is due]
if (S.voice === '') S.voice = 'recorded';
const saveS = () => store.set('hsk-snow-settings', S), saveP = () => { store.set('hsk-snow-progress', P); Account.changed(); };
const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5); };
const WAIT = [0, 1, 3, 8, 21];
const LOG = store.get('hsk-snow-log', { days: {}, tests: [], course: {}, name: '' });
const saveL = () => { store.set('hsk-snow-log', LOG); Account.changed(); };
function did(k = 1) { const d = today(); LOG.days[d] = (LOG.days[d] || 0) + k; saveL(); }
function mark(id, ok) { did(); const b = ok ? Math.min(4, (P[id] ? P[id][0] : 0) + 1) : 0; P[id] = [b, today() + WAIT[b]]; saveP(); }

/* ---------- settings panel ---------- */
Sound.options(S);
let windOn = false, redraw = null;
const HELLO = { n: '1', id: 147, set: 0, zh: '你好' };
function apply() {
  document.documentElement.dataset.mode = S.mode; Snow.set(S.snow, +S.amount);
  $$('.seg[data-set]').forEach(g => $$('button', g).forEach(b => b.setAttribute('aria-pressed', S[g.dataset.set] === b.dataset.v)));
  $('#speed-now').textContent = Math.round(S.speed * 100) + '%';
  const q = $('#quick'); if (q) q.textContent = S.mode === 'dark' ? 'Bright' : 'Dark';
}
function voices() {
  const vs = Sound.voices(), sel = $('#s-voice'), was = S.voice;
  sel.replaceChildren(new Option('Recorded audio', 'recorded', false, was === 'recorded'), ...vs.map(v => new Option(v.name.replace(/ - Chinese.*/, ''), v.voiceURI, false, v.voiceURI === was)));
  $('#voice-note').textContent = was === 'recorded' ? 'Works on every device. No Chinese voice needed.' : 'Uses the Chinese voice on this device.';
}
$$('.seg[data-set] button').forEach(b => b.onclick = () => { S[b.parentNode.dataset.set] = b.dataset.v; saveS(); apply(); if (/^sent/.test(b.parentNode.dataset.set) && redraw) redraw(); });
for (const k of ['amount', 'speed', 'volume', 'voice', 'auto', 'effects', 'wind']) {
  const el = $('#s-' + k), box = el.type === 'checkbox'; if (box) el.checked = S[k]; else if (k !== 'voice') el.value = S[k];
  el.addEventListener(k === 'amount' || k === 'volume' ? 'input' : 'change', () => {
    S[k] = box ? el.checked : k === 'voice' ? el.value : +el.value; saveS();
    if (k === 'amount' || k === 'speed') apply(); if (k === 'wind') { windOn = S.wind; Sound.setWind(S.wind); } if (k === 'volume' && S.wind) Sound.setWind(true);
    if (k === 'voice') voices(); if (k === 'speed' || k === 'voice') hear(HELLO, 'w'); if (k === 'effects' && S.effects) Sound.fx('good');
  });
}
addEventListener('pointerdown', () => { if (S.wind && !windOn) { windOn = true; Sound.setWind(true); } });
Sound.onvoices(voices); voices();
/* Play a word ('w') or its sentence ('s') from the recordings, or with the device voice if that is chosen or the file is missing. */
const script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = () => { e.remove(); no(Error(src)); }; document.head.append(e); });
const IDX = {}, index = n => IDX[n] ||= script(`audio/hsk${n}.js`).catch(e => { delete IDX[n]; throw e; });
async function hear(w, what, onstart) {
  const text = what === 's' ? w.ex : w.zh;
  if (S.voice !== 'recorded') { const spoken = Sound.say(text); if (spoken) return spoken; }
  try {
    await index(w.n); const t = AUD[w.n].t[w.id], k = what === 's' ? 2 : 0; if (!t || !t[k + 1]) throw Error('no clip');
    const p = AUD[w.n].p && AUD[w.n].p[w.set];          // optional: several sets joined in one file, as [file, offset]
    return await Sound.clip(`audio/hsk${w.n}/${p ? 'p' + p[0] : String(w.set + 1).padStart(3, '0')}.mp3`, t[k] + (p ? p[1] : 0), t[k + 1], onstart);
  } catch (e) {
    if (e && e.name === 'NotAllowedError' || e && e.name === 'AbortError') return false;     // the browser wants a tap first
    const spoken = Sound.say(text); if (spoken) return spoken;
    toast('This sound could not be loaded. Check your connection and try again.'); return false;
  }
}
let toastT; function toast(m) { const n = $('#off-note'); n.textContent = m; if ($('#panel').hidden) { $('#panel').hidden = false; $('#cfg').setAttribute('aria-expanded', true); } clearTimeout(toastT); toastT = setTimeout(() => n.textContent = '', 9000); }

/* ---------- shared pieces ---------- */
const TONE = { 1: 'M4 4H42', 2: 'M4 16Q24 15 42 4', 3: 'M4 8Q14 19 24 16T42 5', 4: 'M4 4Q26 7 42 17' };
const contour = t => `<svg class="tone" viewBox="0 0 46 20" role="img" aria-label="${t < 5 ? 'tone ' + t : 'neutral tone'}">${TONE[t] ? `<path d="${TONE[t]}" fill="none" stroke="var(--t${t})" stroke-width="3.5" stroke-linecap="round"/>` : '<circle cx="23" cy="11" r="3.5" fill="var(--t5)"/>'}</svg>`;
const glyphs = (w, tones) => { const ch = [...w.zh], n = w.num.split(' '); return `<div class="glyphs ${ch.length > 3 ? 'many' : ''}">${ch.map((c, i) => `<div class="glyph">${tones ? contour(+(n[i] || '5').slice(-1) || 5) : ''}<span class="cell" lang="zh">${c}</span></div>`).join('')}</div>`; };
const TONECLIP = [[280, 919], [1479, 835], [2594, 983], [3858, 766]];
const KNOW = {};                                         // words on screen, so a button can find its recording
const sayBtn = (w, text = 'Listen', what = 'w', cls = 'say') => { KNOW[w.id] = w; return `<button class="${cls}" data-id="${w.id}" data-what="${what}">${text}</button>`; };
const ICON = '<svg width="20" height="20" viewBox="0 0 18 18" role="img" aria-label="Listen"><path d="M2 6h3l4-4v14l-4-4H2z" fill="currentColor"/><path d="M12 5q3 4 0 8M14 3q5 6 0 12" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>';
const veil = (mode, cls, html, label) => mode === 'show' ? `<p class="${cls}">${html}</p>` : mode === 'hide' ? '' : `<p class="${cls}" hidden>${html}</p><button class="peek">${label}</button>`;
const mark1 = w => esc(w.ex).replaceAll(w.zh, '<mark>$&</mark>');
const lines = w => `<p class="zh" lang="zh">${mark1(w)}</p>${veil(S.sentPy, 'py', esc(w.exPy), 'Show pinyin')}${veil(S.sentEn, 'en', esc(w.exEn), 'Show English')}`;
const example = w => w.ex ? `<div class="ex">${lines(w)}<div class="row" style="justify-content:center">${sayBtn(w, 'Hear the sentence', 's')}</div></div>` : '';
document.addEventListener('click', e => {
  const b = e.target.closest('[data-id]'); if (b) hear(KNOW[b.dataset.id], b.dataset.what);
  const p = e.target.closest('.peek'); if (p) { p.previousElementSibling.hidden = false; p.remove(); }
  const t = e.target.closest('[data-tone]'); if (t) { const [a, l] = TONECLIP[t.dataset.tone]; Sound.clip('audio/tones.mp3', a, l).catch(() => Sound.say(t.dataset.zh)); }
});
const LVL = {};
function load(n) {
  return LVL[n] ||= new Promise((ok, no) => {
    const go = () => { const d = HSK[n]; d.list = d.words.map(r => ({ n, id: r[0], zh: r[1], py: r[2], num: r[3], pos: r[4], en: r[5], set: r[6], tr: r[7], ex: r[8], exPy: r[9], exEn: r[10] })); ok(d); };
    if (window.HSK && HSK[n]) return go();
    const s = document.createElement('script'); s.src = `data/hsk${n}.js`; s.onload = go; s.onerror = () => { delete LVL[n]; no(); }; document.head.append(s);
  });
}
const RANGE = { 1: [1, 300], 2: [301, 500], 3: [501, 1000], 4: [1001, 2000], 5: [2001, 3600], 6: [3601, 5400], '7-9': [5401, 11000] };
const learnt = n => Object.keys(P).filter(i => +i >= RANGE[n][0] && +i <= RANGE[n][1] && P[i][0] > 0).length;
const TAG = { official: 'official', account: 'account needed', old: 'old HSK 2.0 format', vpn: 'Google/YouTube' };
const resList = a => `<ul class="res">${a.map(([t, u, note, tag]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>${tag ? `<span class="tag ${tag === 'official' ? 'of' : ''}">${TAG[tag]}</span>` : ''}<p>${esc(note)}</p></li>`).join('')}</ul>`;
const VPN = '<p class="small dim">Links marked Google/YouTube do not open in mainland China without a VPN. Each paper there is also available from the practice pack or the official ZIP.</p>';

/* ---------- home ---------- */
const fruit = (x, y, r) => `<g transform="translate(${x} ${y}) scale(${r})"><path d="M0-22V-40" stroke="#5b4034" stroke-width="4"/><path d="M-34 4C-36-22-14-26 0-24S36-22 34 4 14 32 0 32-32 28-34 4Z" fill="#e2571e"/><path d="M-26 10C-22 24-8 28 2 28" stroke="#ff9b62" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M-16-22L0-15 16-22 8-28H-8Z" fill="#54703f"/><path d="M-32-6C-32-32-12-36 0-35S32-32 32-6C26-14 20-4 13-11S-1-4-8-11-24-2-32-6Z" fill="#fff"/></g>`;
const art = `<svg viewBox="0 0 560 250" role="img" aria-label="Persimmons on a snowy branch"><path d="M560 62C450 74 380 50 270 92S110 118 20 96" stroke="#5b4034" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M400 66C386 30 350 16 330 4M214 108C196 150 150 168 120 176M470 68C480 110 500 130 520 148" stroke="#5b4034" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M560 48C450 60 380 36 270 78S110 104 20 84C60 88 90 96 130 94 200 98 240 84 276 84 380 52 450 74 560 57Z" fill="#fff"/>${fruit(424, 120, 1.35)}${fruit(312, 146, 1.6)}${fruit(196, 166, 1.2)}${fruit(82, 148, 1.05)}${fruit(520, 184, .9)}</svg>`;
function home() {
  main.innerHTML = `<section class="hero"><div><h1>The new HSK, levels 1 to 9</h1><p>All 11,000 words of the HSK 3.0 syllabus with Mandarin sound and an example sentence for each, as flashcards, quizzes and lists. Plus the best study links for each level. New to Chinese? Start with HSK 1.</p><p class="row"><a class="btn main" href="#hsk-1-course">Start the HSK 1 course</a><a class="btn" href="#resources">Browse resources</a></p></div>${art}</section>
  <h2>Choose a level</h2><ul class="levels">${LV.map(n => { const L = RES.levels[n], k = learnt(n); return `<li><a href="#hsk-${n}"><b>${label(n)}</b><span>${L.words.toLocaleString('en')} new words${n === '1' ? '' : `, ${L.total.toLocaleString('en')} in total`}<br><span class="dim small">${n < '4' ? 'Elementary' : n === '7-9' ? 'Advanced' : 'Intermediate'}</span></span><span class="prog small">${k.toLocaleString('en')} learnt<span class="bar" style="display:block"><i style="width:${100 * k / L.words}%"></i></span></span></a></li>`; }).join('')}</ul>
  <div class="two"><section><h2>A simple daily routine</h2><div class="card"><p><b>Flashcards, 10 minutes.</b> Take one set. Say each word aloud before you turn the card.</p><p><b>Sentences, 5 minutes.</b> Hide the pinyin, listen, and repeat each sentence aloud.</p><p><b>Quiz, 5 minutes.</b> Quiz the same set. Missed words go back into your reviews.</p><p><b>Review.</b> Words you know return after 1, 3, 8 and 21 days. Choose “Due for review” in the set menu.</p><p><b>Read or listen, 10 minutes.</b> Use a story or a sample paper from the level's Resources tab.</p></div>
  <h2>How to read the tone lines</h2><div class="card"><p>The line above each character shows how your voice moves.</p><div class="glyphs" style="justify-content:start;gap:18px">${[['妈', 1, 'mā, high'], ['麻', 2, 'má, rising'], ['马', 3, 'mǎ, low'], ['骂', 4, 'mà, falling'], ['吗', 5, 'ma, light']].map(([c, t, d]) => `<div class="glyph" style="--c:62px">${contour(t)}<span class="cell" style="--c:62px" lang="zh">${c}</span><span class="small">${d}</span>${t < 5 ? `<button class="say" data-tone="${t - 1}" data-zh="${c}">Listen</button>` : sayBtn({ n: '1', id: 115, set: 13, zh: '吗' })}</div>`).join('')}</div></div></section>
  <section><h2>Exam dates in 2027</h2><div class="card"><table><thead><tr><th>Test date</th><th>Paper sign-up ends</th><th>Computer sign-up ends</th></tr></thead><tbody>${RES.dates.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="small dim">HSK 1 to 6 unless marked. All 2027 tests use HSK 3.0. Dates collected by <a href="https://hsk3prep.com/hsk-3-0-exam-2026/" target="_blank" rel="noopener">HSK Prep</a>; confirm on the <a href="https://www.chinesetest.cn/news/51619013" target="_blank" rel="noopener">official calendar</a>, as your centre may not run every date.</p></div></section></div>`;
}
function resources() {
  main.innerHTML = `<h1 style="margin-top:28px">Resources for the new HSK</h1><p>General links first, then each level. Links collected in December 2026.</p>${VPN}<div class="two">${RES.general.map(g => `<section class="card"><h3>${g.name}</h3>${resList(g.items)}</section>`).join('')}</div>${LV.map(n => `<h2>${label(n)}</h2><section class="card"><p>${RES.levels[n].exam}</p>${resList(RES.byLevel[n])}</section>`).join('')}`;
}

/* ---------- level pages ---------- */
let keys = null, chosen = {};
async function level(n, tab) {
  const L = RES.levels[n], f = (v, t) => `<div><b>${v.toLocaleString('en')}</b>${t}</div>`;
  main.innerHTML = `<h1 style="margin-top:28px">${label(n)}</h1><div class="facts">${f(L.words, 'new words')}${f(L.total, 'words in total')}${f(L.chars, 'characters to read')}${L.write ? f(L.write, 'characters to write') : ''}${f(L.grammar, 'grammar points')}</div>
  <nav class="tabs" aria-label="${label(n)} sections">${[...(n === '1' ? [['course', 'Course']] : []), ['cards', 'Flashcards'], ['sentences', 'Sentences'], ['quiz', 'Quiz'], ['practice', 'Practice test'], ['words', 'Word list'], ['resources', 'Resources']].map(([k, t]) => `<a href="#hsk-${n}${k === 'cards' ? '' : '-' + k}" ${tab === k ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</nav><div id="view"><p class="card">Loading words…</p></div>`;
  const v = $('#view');
  if (tab === 'resources') { v.innerHTML = `<section class="card"><h3>The exam</h3><p>${L.exam}</p></section><section class="card" style="margin-top:16px"><h3>Books, papers and practice</h3>${resList(RES.byLevel[n])}${VPN}</section>`; return; }
  let d; try { d = await load(n); } catch (e) { v.innerHTML = `<p class="card">The word file data/hsk${n}.js did not load. Keep the data folder next to this page, then reload.</p>`; return; }
  if (!v.isConnected) return;
  index(n).catch(() => {}); ({ cards, sentences, quiz: quizSetup, words, practice, course })[tab](n, d, v);
}
const due = d => d.list.filter(w => P[w.id] && P[w.id][1] <= today());
const setMenu = (n, d, extra = '') => `<label class="row"><span>Words</span><select id="set">${extra}<option value="due">Due for review (${due(d).length})</option>${d.sets.map((s, i) => `<option value="${i}">${n < '4' ? `${i + 1}. ` : ''}${esc(s)}</option>`).join('')}</select></label>`;
const pick = (d, v) => v === 'all' ? d.list : v === 'due' ? due(d) : d.list.filter(w => w.set === +v);
const note = n => n < '3' ? 'Definitions and sentences are written for beginners.' : n === '3' ? 'Definitions are written for beginners. Some sentences come from an open collection.' : 'Sets run from the most common words to the rarest. Definitions and many sentences come from open data and have not been checked by hand, so a few read oddly.';

function cards(n, d, v) {
  let cur = chosen[n] ?? '0', deck = [], back = false, known = 0, total = 0;
  v.innerHTML = `<div class="study"><div class="row">${setMenu(n, d)}<label class="row"><span>Front</span><select id="front"><option value="zh">Characters</option><option value="en">English</option><option value="audio">Sound only</option></select></label><label class="row"><span>Order</span><select id="order"><option value="list">As listed</option><option value="mix">Shuffled</option></select></label><label class="row"><input type="checkbox" id="pinyin"> Show pinyin on the front</label></div><div id="flash" class="card flash" aria-live="polite"></div><div id="acts" class="acts"></div><p class="small dim">Keys: space turns the card, 1 = again, 2 = know it, S = hear the word, E = hear the sentence. Choose how sentence pinyin and English appear under “Snow and sound”. ${note(n)}</p></div>`;
  $('#set').value = cur; $('#front').value = S.front; $('#order').value = S.order; $('#pinyin').checked = S.pinyin;
  $('#set').onchange = e => { chosen[n] = cur = e.target.value; start(); };
  $('#front').onchange = e => { S.front = e.target.value; saveS(); back = false; show(); };
  $('#order').onchange = e => { S.order = e.target.value; saveS(); start(); };
  $('#pinyin').onchange = e => { S.pinyin = e.target.checked; saveS(); show(); };
  function start(list) { deck = list || pick(d, cur); if (S.order === 'mix') deck = shuffle(deck); deck = [...deck]; total = deck.length; known = 0; back = false; show(); }
  function show() {
    const w = deck[0], F = $('#flash'), A = $('#acts');
    if (!w) {
      const next = +cur + 1;
      F.innerHTML = total ? `<h2 style="margin:0">Set finished</h2><p>You went through ${total} word${total > 1 ? 's' : ''}. They will come back when they are due.</p>` : '<h2 style="margin:0">Nothing to review</h2><p>No words are due today. Pick a set to learn new ones.</p>';
      A.innerHTML = (total ? `<a class="btn main" href="#hsk-${n}-quiz">Quiz these words</a><button id="redo">Go again</button>` : '') + (d.sets[next] ? '<button id="next">Next set</button>' : '');
      if ($('#redo')) $('#redo').onclick = () => start(); if ($('#next')) $('#next').onclick = () => { chosen[n] = cur = String(next); $('#set').value = cur; start(); };
      return;
    }
    const front = S.front, zhUp = back || front === 'zh';
    F.innerHTML = `<div class="small dim">${known + 1} of ${total}</div>${zhUp ? glyphs(w, back || S.pinyin) : ''}${!back && front === 'en' ? `<div class="en" style="font-size:30px">${esc(w.en)}</div><div class="dim small">${esc(w.pos)}</div>` : ''}${!back && front === 'audio' ? `<p>Listen, then say what it means.</p>${sayBtn(w, 'Play the word')}` : ''}<div class="py">${back || (S.pinyin && front !== 'audio') ? esc(w.py) : ''}</div>${back ? `<div class="en">${esc(w.en)}</div><div class="dim small">${esc([w.pos, w.tr && 'traditional ' + w.tr].filter(Boolean).join(' · '))}</div>${sayBtn(w)}${example(w)}` : ''}`;
    A.innerHTML = back ? '<button id="no">Again</button><button id="yes" class="main">Know it</button>' : `<button id="turn" class="main">Show answer</button>${front === 'zh' ? sayBtn(w) : ''}`;
    if (!back) { $('#turn').onclick = flip; if (S.auto && front !== 'en' || front === 'audio') hear(w, 'w'); }
    else { $('#no').onclick = () => rate(false); $('#yes').onclick = () => rate(true); if (S.auto && front === 'en') hear(w, 'w'); }
  }
  function flip() { back = true; Sound.fx('tick'); show(); }
  function rate(ok) { const w = deck.shift(); mark(w.id, ok); if (ok) known++; else deck.splice(Math.min(4, deck.length), 0, w); back = false; show(); }
  keys = k => { if (!deck[0]) return; if (k === ' ') { if (back) rate(true); else flip(); return true; } if (back && k === '1') rate(false); if (back && k === '2') rate(true); if (k === 's') hear(deck[0], 'w'); if (k === 'e' && back) hear(deck[0], 's'); };
  redraw = show; start();
}

/* ---------- quiz ---------- */
const KINDS = { meaning: 'Characters to English', word: 'English to characters', pinyin: 'Pinyin and tones', listen: 'Listening: words', dictate: 'Listening: sentences', gap: 'Fill the gap' };
const VOW = ['āáǎà', 'ēéěè', 'īíǐì', 'ōóǒò', 'ūúǔù', 'ǖǘǚǜ'];
function toneSlips(py) {
  const spots = [...py].map((c, i) => [i, VOW.find(v => v.includes(c.toLowerCase()))]).filter(x => x[1]), out = new Set();
  for (let tries = 0; spots.length && out.size < 3 && tries < 40; tries++) { const c = [...py], [i, v] = spots[Math.random() * spots.length | 0]; c[i] = v[Math.random() * 4 | 0]; const t = c.join(''); if (t !== py) out.add(t); }
  return [...out];
}
const senses = w => w.en.toLowerCase().replace(/\([^)]*\)/g, '').split(/[;,]/).map(x => x.trim().replace(/^(to|a|an|the) /, '')).filter(Boolean);
function others(w, list, key) {
  const mine = senses(w), pos = w.pos.split('/')[0], seen = new Set([w[key]]), out = [];
  const pool = shuffle(list); pool.sort((a, b) => (b.pos.split('/')[0] === pos) - (a.pos.split('/')[0] === pos));
  for (const o of pool) { if (seen.has(o[key]) || o.zh === w.zh || o.zh.includes(w.zh) || w.zh.includes(o.zh) || senses(o).some(s => mine.includes(s))) continue; seen.add(o[key]); out.push(o); if (out.length === 3) break; }
  return out;
}
function question(w, kinds, list) {
  const can = kinds.filter(k => k !== 'gap' || w.ex && w.ex.includes(w.zh)).filter(k => k !== 'pinyin' || toneSlips(w.py).length > 2), kind = can[Math.random() * can.length | 0] || 'meaning';
  const key = kind === 'meaning' ? 'en' : kind === 'dictate' ? 'exEn' : 'zh', wrong = kind === 'pinyin' ? toneSlips(w.py) : others(w, list, key).map(o => o[key]), answer = kind === 'pinyin' ? w.py : w[key];
  return { w, kind, answer, opts: shuffle([answer, ...wrong]) };
}
function quizSetup(n, d, v) {
  const cur = chosen[n] ?? '0';
  v.innerHTML = `<div class="card study"><h3>Set up your quiz</h3><div class="row">${setMenu(n, d, `<option value="all">All ${label(n)} words</option>`)}<label class="row"><span>Questions</span><select id="count"><option>10</option><option>20</option><option>40</option></select></label></div><div class="checks">${Object.entries(KINDS).map(([k, t]) => `<label><input type="checkbox" value="${k}" ${S.kinds.includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div><p id="warn" class="small" role="status"></p><div><button id="go" class="main">Start quiz</button></div><p class="small dim">Keys: 1 to 4 choose, Enter goes on. ${note(n)}</p></div>`;
  $('#set').value = cur; $('#count').value = S.count;
  $('#set').onchange = e => { chosen[n] = e.target.value; }; $('#count').onchange = e => { S.count = +e.target.value; saveS(); };
  $('#go').onclick = () => {
    const kinds = $$('.checks input:checked').map(i => i.value); S.kinds = kinds; saveS();
    if (!kinds.length) { $('#warn').textContent = 'Choose at least one question type.'; return; }
    const words = pick(d, $('#set').value); if (!words.length) { $('#warn').textContent = 'No words are due for review. Choose a set.'; return; }
    run(n, d, v, shuffle(words).slice(0, S.count).map(w => question(w, kinds, d.list)));
  };
  keys = null;
}
function run(n, d, v, qs) {
  let i = 0, score = 0, done = false; const missed = [];
  function show() {
    const { w, kind, opts } = qs[i]; done = false;
    const ask = { meaning: 'What does this mean?', word: 'Which word means this?', pinyin: 'How do you say it? Watch the tones.', listen: 'Which word do you hear?', dictate: 'What does the sentence mean?', gap: 'Which word fits the gap?' }[kind];
    const body = kind === 'meaning' || kind === 'pinyin' ? glyphs(w) : kind === 'word' ? `<div class="en" style="font-size:28px">${esc(w.en)}</div><div class="dim small">${esc(w.pos)}</div>` : kind === 'listen' ? sayBtn(w, 'Play the word') : kind === 'dictate' ? sayBtn(w, 'Play the sentence', 's') : `<div class="ex" style="border:0"><p class="zh" lang="zh">${esc(w.ex).replaceAll(w.zh, '＿＿')}</p><p>${esc(w.exEn)}</p></div>`;
    v.innerHTML = `<div class="card flash"><div class="small dim">Question ${i + 1} of ${qs.length}, ${score} right so far</div><p><b>${ask}</b></p>${body}<div class="opts">${opts.map((o, k) => `<button data-k="${k}" ${kind !== 'meaning' && kind !== 'pinyin' && kind !== 'dictate' ? 'class="zh" lang="zh"' : ''}>${esc(o)}</button>`).join('')}</div><div id="fb" aria-live="polite"></div></div>`;
    $$('.opts button').forEach(b => b.onclick = () => choose(+b.dataset.k));
    if (kind === 'listen') hear(w, 'w'); if (kind === 'dictate') hear(w, 's');
  }
  function choose(k) {
    const q = qs[i]; if (done || k >= q.opts.length) return; done = true;
    const ok = q.opts[k] === q.answer; if (ok) score++; else missed.push(q); mark(q.w.id, ok); Sound.fx(ok ? 'good' : 'bad');
    $$('.opts button').forEach((b, j) => { b.disabled = true; if (q.opts[j] === q.answer) b.className += ' right'; else if (j === k) b.className += ' wrong'; });
    $('#fb').innerHTML = `<p><b>${ok ? 'Right.' : 'Not quite.'}</b> <span lang="zh">${esc(q.w.zh)}</span> ${esc(q.w.py)}: ${esc(q.w.en)}</p>${q.w.ex && (q.kind === 'gap' || q.kind === 'dictate') ? `<p lang="zh" style="font-size:22px">${mark1(q.w)}</p><p class="dim">${esc(q.w.exPy)}</p>` : ''}<div class="acts">${sayBtn(q.w)}<button id="on" class="main">${i + 1 < qs.length ? 'Next question' : 'See result'}</button></div>`;
    $('#on').onclick = on; $('#on').focus({ preventScroll: true }); $('#on').scrollIntoView({ block: 'nearest' }); if (S.auto) hear(q.w, 'w');
  }
  function on() { if (++i < qs.length) return show(); end(); }
  function end() {
    keys = null;
    v.innerHTML = `<div class="card study"><h2 style="margin:0">${score} of ${qs.length} right</h2><p>${missed.length ? 'These words are due for review again today.' : 'No mistakes. Try a harder question type or the next set.'}</p>${missed.length ? table(missed.map(q => q.w)) : ''}<div class="row">${missed.length ? '<button id="again" class="main">Retry the missed words</button>' : ''}<button id="new">New quiz</button><a class="btn" href="#hsk-${n}">Flashcards</a></div></div>`;
    if ($('#again')) $('#again').onclick = () => run(n, d, v, shuffle(missed).map(q => question(q.w, [q.kind], d.list))); $('#new').onclick = () => quizSetup(n, d, v);
  }
  keys = k => { if (!done && '1234'.includes(k)) choose(k - 1); };
  show();
}

/* ---------- sentences ---------- */
function sentences(n, d, v) {
  const seg = (k, t) => `<div class="row"><span>${t}</span><div class="seg" data-pick="${k}">${[['show', 'Show'], ['tap', 'Tap to see'], ['hide', 'Hide']].map(([x, l]) => `<button data-v="${x}">${l}</button>`).join('')}</div></div>`;
  let max = 50, playing = false;
  v.innerHTML = `<div class="card study"><div class="row">${setMenu(n, d, `<option value="all">All ${label(n)} sentences</option>`)}<button id="play" class="main">Play all</button></div><div class="row" style="gap:10px 28px">${seg('sentPy', 'Pinyin')}${seg('sentEn', 'English')}</div><ul id="sent" class="sent"></ul><button id="more">Show 50 more</button><p class="small dim">${note(n)}</p></div>`;
  $('#set').value = chosen[n] ?? '0';
  const list = () => pick(d, $('#set').value).filter(w => w.ex);
  const draw = () => {
    $$('[data-pick]').forEach(g => $$('button', g).forEach(b => b.setAttribute('aria-pressed', S[g.dataset.pick] === b.dataset.v)));
    const l = list(); $('#sent').innerHTML = l.slice(0, max).map(w => `<li id="s${w.id}">${sayBtn(w, ICON, 's', 'round')}<div>${lines(w)}<p class="key"><span lang="zh">${esc(w.zh)}</span> ${esc(w.py)}: ${esc(w.en)}</p></div></li>`).join('') || '<li><span></span><p>No words are due for review. Choose a set.</p></li>';
    $('#more').hidden = l.length <= max; $('#play').disabled = !l.length;
  };
  const halt = () => { playing = false; if ($('#play')) $('#play').textContent = 'Play all'; $$('.sent .on').forEach(e => e.classList.remove('on')); };
  $$('[data-pick] button').forEach(b => b.onclick = () => { S[b.parentNode.dataset.pick] = b.dataset.v; saveS(); apply(); draw(); });
  $('#set').onchange = e => { if (e.target.value !== 'all') chosen[n] = e.target.value; max = 50; halt(); Sound.stop(); draw(); };
  $('#more').onclick = () => { max += 50; draw(); };
  $('#sent').addEventListener('click', e => { if (e.target.closest('[data-id]')) halt(); });
  $('#play').onclick = async () => {
    if (playing) { halt(); Sound.stop(); return; }
    playing = true; $('#play').textContent = 'Stop';
    for (const w of list().slice(0, max)) {
      const li = $('#s' + w.id); if (!playing || !li) break;
      li.classList.add('on'); li.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
      const ok = await hear(w, 's'); li.classList.remove('on'); if (!ok) break;
      await new Promise(f => setTimeout(f, 900));
    }
    halt();
  };
  keys = null; redraw = draw; draw();
}

/* ---------- papers: course practice and practice tests ---------- */
/* An item: { q question text, a [[speaker, text, pinyin, clip]] or w+what for a word clip, o options (right one first), t tokens to order,
   ok accepted orders, w why, p [text, pinyin] of the solution, en }. Practice mode explains at once; exam mode has a timer and explains at the end. */
let clock = 0;
const zhRuns = t => esc(t).replace(/[\u3400-\u9fff＿][\u3400-\u9fff＿，。？！：、“”…—]*/g, m => `<span lang="zh" class="zz">${m}</span>`);
const hasZh = t => /[\u3400-\u9fff]/.test(t);
const courseClip = i => Sound.clip('audio/course1.mp3', ...COURSE[1].clips[i]);
async function hearItem(q) {
  if (q.word) return hear(q.word, q.what);
  for (const [, t, , c] of q.a) { let ok; try { ok = S.voice !== 'recorded' ? await Sound.say(t) : await courseClip(c); } catch (e) { ok = await Sound.say(t); } if (!ok) return; await new Promise(f => setTimeout(f, 350)); }
}
const hasSound = q => q.a || q.word;
function solution(q) {
  const heard = q.a ? q.a.map(([v, t, p]) => `<p>${q.a.length > 1 ? v + ': ' : ''}<span lang="zh" class="zz">${esc(t)}</span><br><span class="dim">${esc(p)}</span></p>`).join('') : '';
  return `${heard}${q.p ? `<p><span lang="zh" class="zz">${esc(q.p[0])}</span><br><span class="dim">${esc(q.p[1])}</span></p>` : ''}${q.en ? `<p>${esc(q.en)}</p>` : ''}${q.w ? `<p><b>Why:</b> ${zhRuns(q.w)}</p>` : ''}`;
}
const right = q => q.t ? q.ok[0] : q.o[0];
function paper(v, sections, { exam = 0, done, back }) {
  const Q = sections.flatMap(s => s.q.map(q => ({ ...q, sec: s, view: q.t ? shuffle(q.t.map((_, i) => i)) : q.o.length === 2 ? ['Right', 'Wrong'].filter(x => q.o.includes(x)) : shuffle(q.o), got: null, build: [] })));
  let i = 0; const end = exam ? Date.now() + exam * 6e4 : 0;
  const isRight = q => q.t ? q.ok.includes(q.got || '') : q.got === q.o[0];
  function show() {
    const q = Q[i], open = !exam && q.got !== null;
    v.innerHTML = `<div class="card flash paper"><div class="row small dim" style="justify-content:space-between;width:100%"><span>${esc(q.sec.t)} · question ${i + 1} of ${Q.length}</span>${exam ? '<b id="left" role="timer"></b>' : ''}</div>
      ${q.sec.i ? `<p class="dim">${esc(q.sec.i)}</p>` : ''}${q.t ? '<p class="dim">Put the words in order.</p>' : ''}${q.q ? `<p class="ask">${zhRuns(q.q)}</p>` : ''}${hasSound(q) ? '<button class="say" id="play1">Play</button>' : ''}
      ${q.t ? `<div class="line" id="line" aria-live="polite" lang="zh"></div><div class="chips" id="chips"></div>` : `<div class="opts">${q.view.map((o, k) => `<button data-k="${k}" ${hasZh(o) ? 'class="zh" lang="zh"' : ''}>${esc(o)}</button>`).join('')}</div>`}
      <div id="fb" aria-live="polite"></div>
      <div class="acts">${i ? '<button id="prev">Back</button>' : '<button id="quit">Leave</button>'}${exam || open ? `<button id="on" class="main">${i + 1 < Q.length ? 'Next' : exam ? 'Finish the test' : 'See result'}</button>` : q.t ? '<button id="check" class="main">Check</button>' : ''}</div></div>`;
    if ($('#play1')) { $('#play1').onclick = () => hearItem(q); if (q.got === null) hearItem(q); }
    if ($('#quit')) $('#quit').onclick = () => { clearInterval(clock); Sound.stop(); back(); };
    if ($('#prev')) $('#prev').onclick = () => { Sound.stop(); i--; show(); };
    if ($('#on')) $('#on').onclick = next;
    if (q.t) order(q, open); else $$('.opts button').forEach(b => { const o = q.view[b.dataset.k]; b.disabled = open; b.classList.toggle('picked', exam && q.got === o); if (open) { if (o === q.o[0]) b.classList.add('right'); else if (o === q.got) b.classList.add('wrong'); } b.onclick = () => answer(o); });
    if (open) explain(q); tick();
  }
  function order(q, open) {
    const chip = (k, on) => `<button class="chip" data-k="${k}" data-on="${on}" lang="zh" ${open ? 'disabled' : ''}>${esc(q.t[k])}</button>`;
    $('#line').innerHTML = q.build.map(k => chip(k, 1)).join('') || '<span class="dim" lang="en">Tap the words below</span>'; $('#chips').innerHTML = q.view.filter(k => !q.build.includes(k)).map(k => chip(k, 0)).join('');
    $$('.chip').forEach(b => b.onclick = () => { const k = +b.dataset.k; q.build = b.dataset.on === '1' ? q.build.filter(x => x !== k) : [...q.build, k]; if (exam) q.got = q.build.length === q.t.length ? q.build.map(x => q.t[x]).join('') : null; order(q, false); });
    if ($('#check')) { $('#check').disabled = q.build.length !== q.t.length; $('#check').onclick = () => answer(q.build.map(x => q.t[x]).join('')); }
  }
  function answer(o) { const q = Q[i]; q.got = o; if (!exam) { did(); Sound.fx(isRight(q) ? 'good' : 'bad'); } show(); if (!exam) { $('#on').focus({ preventScroll: true }); $('#on').scrollIntoView({ block: 'nearest' }); } }
  function explain(q) { $('#fb').innerHTML = `<div class="sol"><p><b>${isRight(q) ? 'Right.' : `Not quite. The answer is <span ${hasZh(right(q)) ? 'lang="zh" class="zz"' : ''}>${esc(right(q))}</span>`}</b></p>${solution(q)}${q.c !== undefined ? '<button class="say" id="hearit">Hear it</button>' : ''}</div>`; if ($('#hearit')) $('#hearit').onclick = () => courseClip(q.c).catch(() => Sound.say(q.p[0])); }
  function next() { Sound.stop(); if (++i < Q.length) show(); else if (exam && Q.some(q => q.got === null)) { i = Q.length - 1; const n = Q.filter(q => q.got === null).length; $('#fb').innerHTML = `<p><b>${n} question${n > 1 ? 's are' : ' is'} not answered.</b></p><div class="acts"><button id="gap">Go to the first one</button><button id="fin">Finish anyway</button></div>`; $('#gap').onclick = () => { i = Q.findIndex(q => q.got === null); show(); }; $('#fin').onclick = finish; } else finish(); }
  function tick() { if (!exam || !$('#left')) return; const s = Math.max(0, Math.round((end - Date.now()) / 1000)); $('#left').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} left`; if (!s) finish(); }
  function finish() {
    clearInterval(clock); Sound.stop(); const score = Q.filter(isRight).length; if (exam) did(Q.filter(q => q.got !== null).length); done(score, Q.length);
    const part = sections.map(s => { const a = Q.filter(q => q.sec === s); return `<tr><td>${esc(s.t)}</td><td>${a.filter(isRight).length} of ${a.length}</td></tr>`; }).join('');
    v.innerHTML = `<div class="card study"><h2 style="margin:0">${score} of ${Q.length} right (${Math.round(100 * score / Q.length)}%)</h2>${exam ? `<p>${score / Q.length >= .6 ? 'That is above 60%, the pass mark the real test uses at the lower levels.' : 'The real test needs 60% at the lower levels. Study the solutions below, then try again.'} This is a practice score, not an official one.</p>` : ''}<table style="max-width:420px"><tbody>${part}</tbody></table>
      <div class="row"><button id="again" class="main">Try again</button><button id="back">Done</button><label class="row"><input type="checkbox" id="onlybad"> Show only my mistakes</label></div><h3>Solutions</h3><ol class="sols">${Q.map((q, k) => `<li class="${isRight(q) ? 'ok' : 'no'}"><p>${q.q ? zhRuns(q.q) : esc(q.sec.i || '')}</p><p>${isRight(q) ? '<b class="g">Right:</b> ' : `<b class="b">Your answer:</b> ${q.got ? zhRuns(q.got) : 'none'}<br><b>Correct:</b> `}${zhRuns(right(q))}</p>${solution(q)}${hasSound(q) || q.c !== undefined ? `<button class="say" data-sol="${k}">Listen</button>` : ''}</li>`).join('')}</ol></div>`;
    $('#again').onclick = () => paper(v, sections, { exam, done, back }); $('#back').onclick = back; $('#onlybad').onchange = e => $('.sols').classList.toggle('bad', e.target.checked);
    $$('[data-sol]').forEach(b => b.onclick = () => { const q = Q[b.dataset.sol]; hasSound(q) ? hearItem(q) : courseClip(q.c).catch(() => Sound.say(q.p[0])); }); keys = null; scrollTo(0, 0);
  }
  clearInterval(clock); if (exam) clock = setInterval(tick, 1000);
  keys = k => { const q = Q[i]; if (!q.t && '1234'.includes(k) && $(`.opts [data-k="${k - 1}"]:not(:disabled)`)) $(`.opts [data-k="${k - 1}"]`).click(); if (k === 's' && hasSound(q)) hearItem(q); };
  show();
}

/* Split a sentence into words with the help of its spaced pinyin; null if the two do not line up. */
function split(w) {
  const text = [...w.ex].filter(c => /[\u3400-\u9fff]/.test(c)), out = []; let k = 0;
  for (const p of w.exPy.split(/\s+/)) {
    const base = p.normalize('NFD').replace(/[\u0300-\u0307\u0309-\u036f]/g, '').toLowerCase().replace(/[^a-zü\u0308’']/g, ''); if (!base) continue;
    let n = (base.match(/[aeiouü\u0308]+/g) || []).length; if (!n) return null;
    if (/[^e]r$/.test(base) && text[k + n] === '儿') n++; out.push(text.slice(k, k + n).join('')); k += n;
  }
  return k === text.length && out.every(Boolean) ? out : null;
}
const count = (a, n) => shuffle(a).slice(0, n);
function generated(n, d) {
  const L = d.list, used = new Set(), take = (k, ok = () => true) => { const r = []; for (const w of shuffle(L)) { if (r.length === k) break; if (used.has(w.id) || !ok(w)) continue; used.add(w.id); r.push(w); } return r; };
  const base = w => ({ p: [w.ex, w.exPy], en: w.exEn }), W = w => `${w.zh} (${w.py}) means “${w.en}”.`, four = (w, k) => [w[k], ...others(w, L, k).map(o => o[k])];
  const gapOk = w => w.ex.split(w.zh).length === 2, orderOk = w => { const t = split(w); return t && t.length >= 4 && t.length <= 8 && !/[，、；：“]/.test(w.ex.slice(0, -1)) && new Set(t).size === t.length; };
  const S1 = [
    { t: 'Listening 1', i: 'Listen to the word and choose its meaning.', q: take(8).map(w => ({ q: '', word: w, what: 'w', o: four(w, 'en'), p: [w.zh, w.py], w: `The word is ${W(w)}` })) },
    { t: 'Listening 2', i: 'Listen to the sentence and choose its meaning.', q: take(8).map(w => ({ q: '', word: w, what: 's', o: four(w, 'exEn'), p: [w.ex, w.exPy], w: `Key word: ${W(w)}` })) },
    { t: 'Reading 1', i: 'Choose the word that fits the gap.', q: take(8, gapOk).map(w => ({ q: w.ex.replace(w.zh, '＿＿'), hint: 1, o: four(w, 'zh'), ...base(w), w: W(w) })) },
    { t: 'Reading 2', i: 'Choose the meaning of the sentence.', q: take(8).map(w => ({ q: w.ex, o: four(w, 'exEn'), p: [w.ex, w.exPy], w: `Key word: ${W(w)}` })) } ];
  if (n !== '1') S1.push({ t: 'Writing', i: 'Build the sentence for this meaning.', q: take(8, orderOk).map(w => ({ q: w.exEn, t: split(w), ok: [split(w).join('')], p: [w.ex, w.exPy], w: `${W(w)} Another order is sometimes possible in Chinese; this is the order in our sentence.` })) });
  S1[2].q.forEach(q => { q.q += ` (${q.en})`; delete q.hint; });
  return S1;
}
async function practice(n, d, v) {
  const past = LOG.tests.filter(t => t.n === n).slice(-5).reverse(), T = { mock: 'Mock exam', gen: 'Practice test' };
  const save = kind => (score, total) => { LOG.tests.push({ n, kind, score, total, day: today() }); LOG.tests = LOG.tests.slice(-200); saveL(); }, back = () => practice(n, d, v), mins = n === '1' ? 25 : n < '4' ? 35 : 45;
  keys = null; clearInterval(clock);
  v.innerHTML = `<div class="two">${n === '1' ? `<section class="card study"><h3>HSK 1 mock exam</h3><p>40 questions in 35 minutes: four listening and four reading sections, the same size as the real paper. Every answer is explained at the end.</p><div><button id="mock" class="main">Start the mock exam</button></div></section>` : ''}
    <section class="card study"><h3>${label(n)} practice test</h3><p>${n === '1' ? 32 : 40} questions in ${mins} minutes: ${n === '1' ? 'listening and reading' : 'listening, reading and word order'}. A new test every time, with a solution for every question.</p><div class="row"><button id="gen" class="main">Start the test</button><button id="slow">Practise without a timer</button></div></section>
    ${past.length ? `<section class="card"><h3>Your last tests</h3><table><tbody>${past.map(t => `<tr><td>${T[t.kind]}</td><td>${t.score} of ${t.total}</td><td>${dayName(t.day)}</td></tr>`).join('')}</tbody></table></section>` : ''}</div>
    <section class="card" style="margin-top:20px"><h3>How to prepare for ${label(n)}</h3><p>${RES.levels[n].exam}</p>${prep(n)}<p class="small dim">All questions here are our own practice material, not past papers. For the official sample paper, open <a href="#hsk-${n}-resources">Resources</a>. ${n > '3' ? 'Tests at this level use example sentences from open data, so a few may read oddly.' : ''}</p></section>`;
  if ($('#mock')) $('#mock').onclick = async () => { try { await loadCourse(); } catch (e) { return toast('The course file did not load. Check your connection and try again.'); } paper(v, COURSE[1].mock, { exam: 35, done: save('mock'), back }); };
  $('#gen').onclick = () => paper(v, generated(n, d), { exam: mins, done: save('gen'), back }); $('#slow').onclick = () => paper(v, generated(n, d), { done: save('gen'), back });
}
function prep(n) {
  const L = RES.levels[n], per = { 1: 10, 2: 10, 3: 15, 4: 20, 5: 20, 6: 25, '7-9': 25 }[n], days = Math.ceil(L.words / per), weeks = Math.ceil(days / 7);
  return `<ol class="plan"><li><b>Learn the words: about ${weeks} weeks.</b> ${per} new words a day covers all ${L.words.toLocaleString('en')} new words. Do your due reviews first each day.</li><li><b>Train your ear every day.</b> Open Sentences, hide the pinyin and English, and play one set. Repeat each sentence aloud.</li>${L.write ? `<li><b>Write by hand.</b> This level expects ${L.write.toLocaleString('en')} characters written from memory. Copy each one, cover it, then write it again.</li>` : ''}<li><b>Take one practice test a week.</b> Read the solution of every mistake, then repeat the words you missed.</li>${n > '2' ? '<li><b>Speak.</b> Read sentences aloud and record yourself on your phone, then compare with the sound here.</li>' : ''}<li><b>Last two weeks: official sample paper.</b> Do it with a timer and in one sitting. It is linked under Resources.</li></ol>`;
}

/* ---------- HSK 1 course ---------- */
const loadCourse = () => window.COURSE && COURSE[1] ? Promise.resolve() : script('data/course1.js');
async function course(n, d, v) {
  try { await loadCourse(); } catch (e) { v.innerHTML = '<p class="card">The course file data/course1.js did not load. Check your connection, then reload.</p>'; return; }
  if (!v.isConnected) return; const U = COURSE[1].units, best = LOG.course[n] ||= {};
  const list = () => { keys = null; redraw = null; const k = Object.keys(best).filter(i => best[i][0] / best[i][1] >= .6).length;
    v.innerHTML = `<div class="card study"><h3>HSK 1 preparation course</h3><p>${U.length} units, each with a conversation, grammar and practice questions with explained answers. They cover most of the grammar on the HSK 1 list. Finish with the <a href="#hsk-1-practice">mock exam</a>.</p><p class="small dim">${k} of ${U.length} units passed. A unit counts as passed at 60%.</p><ol class="units">${U.map((u, i) => `<li><button data-u="${i}"><b>${i + 1}. ${esc(u.t)}</b><span>${esc(u.g)}</span><span class="small ${best[i] ? '' : 'dim'}">${best[i] ? `Best: ${best[i][0]} of ${best[i][1]}` : 'Not started'}</span></button></li>`).join('')}</ol></div>`;
    $$('[data-u]').forEach(b => b.onclick = () => unit(+b.dataset.u)); };
  const row = ([zh, py, en, c], who) => `<li>${`<button class="round" data-clip="${c}">${ICON}</button>`}<div>${who ? `<span class="small dim">${who}</span>` : ''}<p class="zh" lang="zh">${esc(zh)}</p>${veil(S.sentPy, 'py', esc(py), 'Show pinyin')}${veil(S.sentEn, 'en', esc(en), 'Show English')}</div></li>`;
  function unit(i) {
    const u = U[i]; scrollTo(0, 0); redraw = () => unit(i); keys = null;
    v.innerHTML = `<div class="card study"><div class="row"><button id="all">All units</button></div><h2 style="margin:0">${i + 1}. ${esc(u.t)}</h2><p>${esc(u.g)}.</p>
      <h3>Conversation</h3><div class="row"><button id="talk" class="main">Play the conversation</button></div><ul class="sent">${u.d.map(([w, ...x]) => row(x, w)).join('')}</ul>
      <h3>Grammar</h3>${u.n.map(g => `<section class="gram"><h4>${zhRuns(g.t)}</h4><p>${zhRuns(g.x)}</p><ul class="sent">${g.e.map(x => row(x)).join('')}</ul></section>`).join('')}
      <h3>Words for this unit</h3><p>Learn these flashcard sets first or alongside the unit.</p><div class="row">${u.s.map(k => `<button data-set1="${k}">${esc(d.sets[k])}</button>`).join('')}</div>
      <h3>Practice</h3><p>${u.q.length} questions. Each answer is explained straight away.</p><div class="row"><button id="prac" class="main">Start practice</button>${U[i + 1] ? '<button id="nextu">Next unit</button>' : '<a class="btn" href="#hsk-1-practice">Mock exam</a>'}</div></div>`;
    $('#all').onclick = () => { Sound.stop(); list(); }; if ($('#nextu')) $('#nextu').onclick = () => { Sound.stop(); unit(i + 1); };
    $$('[data-clip]').forEach(b => b.onclick = () => courseClip(+b.dataset.clip).catch(() => Sound.say(b.nextElementSibling.querySelector('.zh').textContent)));
    $$('[data-set1]').forEach(b => b.onclick = () => { chosen[n] = b.dataset.set1; location.hash = 'hsk-1'; });
    $('#talk').onclick = () => hearItem({ a: u.d.map(([w, zh, py, , c]) => [w, zh, py, c]) });
    $('#prac').onclick = () => { redraw = null; paper(v, [{ t: `Unit ${i + 1}`, i: '', q: u.q }], { done: (s, t) => { if (!best[i] || s > best[i][0]) best[i] = [s, t]; saveL(); }, back: () => unit(i) }); };
  }
  list();
}

/* ---------- my progress ---------- */
const dayName = d => new Date(d * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
function streak() { let d = today(), n = 0; if (!LOG.days[d]) d--; while (LOG.days[d]) { n++; d--; } return n; }
function progress() {
  const t = today(), all = Object.values(P).filter(x => x[0] > 0).length, dueN = Object.values(P).filter(x => x[1] <= t).length, wk = Array.from({ length: 14 }, (_, i) => t - 13 + i), top = Math.max(1, ...wk.map(d => LOG.days[d] || 0));
  const f = (x, l) => `<div><b>${x.toLocaleString('en')}</b>${l}</div>`, U = LOG.course['1'] || {};
  main.innerHTML = `<h1 style="margin-top:28px">${LOG.name ? esc(LOG.name) + "'s progress" : 'My progress'}</h1><div class="facts">${f(streak(), streak() === 1 ? 'day in a row' : 'days in a row')}${f(LOG.days[t] || 0, 'answers today')}${f(all, 'words learnt')}${f(dueN, 'words due now')}</div>
  <div class="two"><section class="card"><h3>Last 14 days</h3><div class="week" role="img" aria-label="Answers per day over the last 14 days">${wk.map(d => `<div title="${dayName(d)}: ${LOG.days[d] || 0}"><span>${LOG.days[d] || ''}</span><i style="height:${Math.round(100 * (LOG.days[d] || 0) / top)}px"></i><small>${new Date(d * 864e5).getUTCDate()}</small></div>`).join('')}</div></section>
  <section class="card"><h3>Words learnt by level</h3>${LV.map(n => { const k = learnt(n), L = RES.levels[n]; return `<p class="lv"><a href="#hsk-${n}">${label(n)}</a><span class="bar"><i style="width:${100 * k / L.words}%"></i></span><span class="small">${k.toLocaleString('en')} of ${L.words.toLocaleString('en')}</span></p>`; }).join('')}<p class="small dim">HSK 1 course: ${Object.values(U).filter(x => x[0] / x[1] >= .6).length} of 12 units passed.</p></section>
  <section class="card"><h3>Tests</h3>${LOG.tests.length ? `<table><tbody>${LOG.tests.slice(-10).reverse().map(x => `<tr><td>${label(x.n)} ${x.kind === 'mock' ? 'mock exam' : 'practice test'}</td><td>${x.score} of ${x.total}</td><td>${dayName(x.day)}</td></tr>`).join('')}</tbody></table>` : '<p>No tests yet. Open a level and choose Practice test.</p>'}</section>
  <section class="card study" id="acc">${Account.on ? account() : `<h3>Your name and backup</h3><label class="row"><span>Name</span><input id="who" type="search" maxlength="30" value="${esc(LOG.name)}" placeholder="Shown on this page only" autocomplete="off"></label><p class="small dim">Progress is saved in this browser only. Nobody else can see it, and there is no account. To move it to another device, save a backup here and open it there.</p>${tools()}`}</section></div>`;
  wire();
}
const pack = () => JSON.stringify({ app: 'hsk-snow', v: 1, progress: P, log: LOG });
const tools = () => `<div class="row"><button id="exp" class="main">Copy backup code</button>${self === top ? '<button id="file">Save backup file</button>' : ''}<button id="imp">Restore a backup</button></div><div id="impbox" class="study" hidden><label>Paste a backup code, or choose a backup file<textarea id="code" rows="4"></textarea></label><input type="file" id="pickf" accept=".json,application/json"><div><button id="load" class="main">Add this backup</button></div></div><p id="msg" class="small" role="status"></p>`;
const WHAT = '<details><summary>What is stored</summary><p class="small">Your email address, the name you type, and your study progress: words, daily counts, course and test scores. They are kept in a Supabase database run by the owner of this site, and used only to sign you in, save your progress and, if you ask for it, send you updates. You can stop updates or delete the account on this page at any time. If you are under 16, ask a parent first.</p></details>';
function account() {
  const u = Account.user;
  if (!u) return `<h3>Sign up to save your progress</h3><p>Use your email to back up your progress and carry on from any phone or computer. No password: we email you a code or a link each time you sign in.</p>
  <form id="join" class="study"><label>Email<input id="mail" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"></label><label class="row"><input type="checkbox" id="news"> Email me new lessons and updates</label><div><button class="main" id="send">Sign up or sign in</button></div></form>
  <form id="enter" class="study" hidden><p id="sent"></p><label>Code from the email<input id="otp" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,12}" required maxlength="12"></label><div class="row"><button class="main" id="ok">Continue</button><button type="button" id="other">Use another email</button></div></form>
  <p id="msg" class="small" role="status">${esc(Account.status)}</p>${WHAT}`;
  return `<h3>Your account</h3><p>Signed in as <b>${esc(u.email)}</b></p><p id="msg" class="small" role="status">${esc(Account.status)}</p><label class="row"><span>Name</span><input id="who" type="search" maxlength="30" value="${esc(LOG.name)}" placeholder="Only you see this" autocomplete="off"></label>
  <label class="row"><input type="checkbox" id="news" ${u.news ? 'checked' : ''}> Email me new lessons and updates</label><div class="row"><button id="now" class="main">Save now</button><button id="out">Sign out</button></div>
  <details><summary>Backup file</summary>${tools().replace(' class="main">Copy', '>Copy').replace('id="msg"', 'id="msg2"')}</details>${WHAT}<details><summary>Delete account</summary><p>This removes your email address and everything saved online. It cannot be undone. Progress in this browser stays.</p><button id="del">Delete my account</button></details>`;
}
const why = e => !e.code ? 'No connection to the sign-in service. Check your internet and try again.' : e.code === 429 ? 'Too many emails were asked for. Wait a few minutes, then try again.' : e.message === 'otp_expired' ? 'That code is wrong or has expired. Check it, or ask for a new one.' : e.message === 'email_address_invalid' || e.message === 'validation_failed' ? 'That email address was not accepted. Check it and try again.' : `Sign-in is not working right now (error ${e.code}). Try again later.`;
function wireAccount(say) {
  if ($('#join')) {
    let mail = ''; const wait = (b, on) => { b.disabled = on; };
    $('#join').onsubmit = async e => { e.preventDefault(); mail = $('#mail').value.trim(); wait($('#send'), true); say('Sending the email…'); try { await Account.send(mail, $('#news').checked); $('#join').hidden = true; $('#enter').hidden = false; $('#sent').textContent = `We sent an email to ${mail}. Type the code from it here, or open the link in it. Check the spam folder too.`; say(''); $('#otp').focus(); } catch (x) { say(why(x)); } wait($('#send'), false); };
    $('#enter').onsubmit = async e => { e.preventDefault(); wait($('#ok'), true); say('Signing in…'); try { await Account.verify(mail, $('#otp').value.replace(/\s/g, '')); } catch (x) { say(why(x)); if ($('#ok')) wait($('#ok'), false); } };
    $('#other').onclick = () => { $('#enter').hidden = true; $('#join').hidden = false; $('#otp').value = ''; say(''); $('#mail').focus(); };
  }
  if ($('#out')) {
    $('#now').onclick = () => Account.sync();
    $('#news').onchange = async e => { const v = e.target.checked; try { await Account.setNews(v); say(v ? 'You will get updates by email.' : 'You will not get any more updates.'); } catch (x) { e.target.checked = !v; say('That was not saved. Check your connection and try again.'); } };
    $('#out').onclick = async () => { if (await Account.signOut()) { progress(); $('#msg').textContent = 'Signed out. Your progress is saved online and has been cleared from this browser.'; } else say('Not signed out, because your latest progress could not be saved online. Check your connection and try again.'); };
    $('#del').onclick = async e => { const b = e.target; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Yes, delete it for good'; return; } b.disabled = true; try { await Account.remove(); progress(); $('#msg').textContent = 'Your account was deleted. Your progress is still in this browser.'; } catch (x) { b.disabled = false; say('The account was not deleted. Check your connection and try again.'); } };
  }
}
function wire() {
  const say = m => { ($('#msg2') || $('#msg')).textContent = m; }; if (Account.on) wireAccount(m => { $('#msg').textContent = m; }); if (!$('#who')) return;
  $('#who').onchange = e => { LOG.name = e.target.value.trim(); saveL(); $('h1').textContent = LOG.name ? LOG.name + "'s progress" : 'My progress'; };
  $('#exp').onclick = () => navigator.clipboard.writeText(pack()).then(() => say('Backup code copied. Paste it into a note or a message to yourself.'), () => { $('#impbox').hidden = false; $('#code').value = pack(); $('#code').select(); say('Copying was blocked. The code is selected below, so you can copy it yourself.'); });
  if ($('#file')) $('#file').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pack()], { type: 'application/json' })); a.download = `hsk-snow-backup-${new Date().toLocaleDateString('sv')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); say('Backup file saved to your downloads.'); };
  $('#imp').onclick = () => { $('#impbox').hidden = !$('#impbox').hidden; }; $('#pickf').onchange = async e => { const x = e.target.files[0]; if (x) $('#code').value = await x.text(); };
  $('#load').onclick = () => { const r = restore($('#code').value); if (r) { progress(); $('#msg').textContent = 'Backup added. Where both had an answer for a word, the newer one was kept.'; } else say('That is not an HSK Snow backup. Copy the whole code and try again.'); };
}
function restore(text) {
  let b; try { b = JSON.parse(text); } catch (e) { return false; } if (!b || b.app !== 'hsk-snow' || typeof b.progress !== 'object') return false;
  const num = x => Number.isFinite(x);
  for (const [k, x] of Object.entries(b.progress || {})) if (+k >= 1 && +k <= 11000 && Array.isArray(x) && num(x[0]) && num(x[1])) { const box = Math.max(0, Math.min(4, x[0] | 0)); const day = q => q[1] - WAIT[q[0]], y = [box, x[1] | 0]; if (!P[k] || day(y) > day(P[k])) P[k] = y; }   // the most recent answer wins
  const L = b.log || {}; for (const [k, x] of Object.entries(L.days || {})) if (/^\d{5}$/.test(k) && num(x)) LOG.days[k] = Math.max(LOG.days[k] || 0, x | 0);
  const key = t => [t.n, t.kind, t.score, t.total, t.day].join(), have = new Set(LOG.tests.map(key));
  for (const t of Array.isArray(L.tests) ? L.tests : []) if (t && LV.includes(t.n) && ['mock', 'gen'].includes(t.kind) && num(t.score) && num(t.total) && num(t.day) && !have.has(key(t))) LOG.tests.push({ n: t.n, kind: t.kind, score: t.score, total: t.total, day: t.day });
  LOG.tests.sort((a, z) => a.day - z.day); const mine = LOG.course['1'] ||= {}; for (const [k, x] of Object.entries((L.course || {})['1'] || {})) if (/^\d{1,2}$/.test(k) && Array.isArray(x) && num(x[0]) && num(x[1]) && x[1] > 0 && (!mine[k] || x[0] > mine[k][0])) mine[k] = [x[0], x[1]];
  if (!LOG.name && typeof L.name === 'string') LOG.name = L.name.slice(0, 30); saveP(); saveL(); return true;
}

/* ---------- installing and working offline ---------- */
let prompt = null, desk = null, level0 = null;
const web = /^https?:$/.test(location.protocol) && self === top && 'serviceWorker' in navigator, standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (web) { navigator.serviceWorker.register('sw.js').catch(() => {}); addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; appBox(level0); }); }
if (self.claude && claude.use) claude.use('desktop').then(async d => { if (!d) return; if (d.app) d.app.dock.setIcon(appIcon()).catch(() => {}); const st = d.install ? await d.install.state() : ''; if (st === 'available' || st === 'installed' && d.install.open) { desk = { d, st }; appBox(level0); } }).catch(() => {});
function appIcon() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b5dcf0'; g.beginPath(); g.roundRect(0, 0, 256, 256, 56); g.fill(); g.fillStyle = '#e2571e'; g.beginPath(); g.ellipse(128, 146, 84, 76, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(46, 130); g.bezierCurveTo(50, 60, 90, 62, 128, 62); g.bezierCurveTo(166, 62, 206, 60, 210, 130); g.bezierCurveTo(196, 108, 178, 134, 160, 116); g.bezierCurveTo(140, 98, 124, 134, 106, 116); g.bezierCurveTo(88, 100, 70, 138, 46, 130); g.fill(); return c.toDataURL('image/png'); }
function appBox(n) {
  level0 = n; const b = $('#install'), o = $('#offline');
  b.hidden = !(prompt || desk); b.textContent = desk && desk.st === 'installed' ? 'Open app' : 'Install app';
  $('#app-note').textContent = standalone ? 'You are using the installed app.' : prompt || desk ? 'Opens in its own window, with its own icon.' : web ? 'To install: on iPhone or iPad, use Share, then Add to Home Screen. In Edge or Chrome, use the install icon in the address bar.' : 'To install it as an app, open it from its web address in Edge, Chrome or Safari.';
  o.hidden = !(web && n); if (n) o.textContent = `Save ${label(n)} sound for offline`;
}
$('#install').onclick = async () => {
  if (desk) { const r = await desk.d.install[desk.st === 'installed' ? 'open' : 'request']().catch(() => 'failed'); if (r === 'installed') desk.st = r; return appBox(level0); }
  if (prompt) { prompt.prompt(); await prompt.userChoice; prompt = null; appBox(level0); }
};
$('#offline').onclick = async () => {
  const n = level0, out = $('#off-note'), b = $('#offline'); b.disabled = true;
  try {
    await index(n); const d = await load(n), files = d.sets.map((_, i) => `audio/hsk${n}/${String(i + 1).padStart(3, '0')}.mp3`), c = await caches.open('hsk-audio'); let done = 0;
    for (const f of files) { if (!await c.match(f)) await c.add(f); out.textContent = `Saving ${label(n)} sound: ${++done} of ${files.length} files (${AUD[n].mb} MB in all)`; }
    out.textContent = `${label(n)} sound is saved on this device.`;
  } catch (e) { out.textContent = 'Saving stopped. Check your connection and free space, then try again.'; }
  b.disabled = false;
};

/* ---------- word list ---------- */
const table = (list, ex) => `<table class="words"><thead><tr><th>Word</th><th>Pinyin</th><th>English</th><th></th></tr></thead><tbody>${list.map(w => `<tr class="${P[w.id] && P[w.id][0] ? 'known' : ''}"><td class="h" lang="zh">${w.zh}</td><td>${esc(w.py)}</td><td>${esc(w.en)}${ex && w.ex ? `<div class="ex" style="width:auto">${lines(w)}${sayBtn(w, 'Hear the sentence', 's')}</div>` : ''}</td><td class="s">${sayBtn(w, ICON)}</td></tr>`).join('')}</tbody></table>`;
function words(n, d, v) {
  let max = 100; const bare = s => s.normalize('NFD').replace(/[\u0300-\u036f’'\s-]/g, '').toLowerCase();
  v.innerHTML = `<div class="card study"><div class="row"><input type="search" id="q" placeholder="Search characters, pinyin or English" aria-label="Search words">${setMenu(n, d, `<option value="all">All ${label(n)} words</option>`)}<label class="row"><input type="checkbox" id="withs" ${S.withs ? 'checked' : ''}> Show sentences</label>${self === top ? `<a class="btn" href="csv/hsk${n}.csv" download>CSV file</a>` : ''}</div><p id="found" class="small dim" role="status"></p><div id="tab"></div><button id="more">Show 100 more</button><p class="small dim">Green words are ones you have marked as known. ${note(n)}</p></div>`;
  const draw = () => {
    const q = $('#q').value.trim().toLowerCase(), b = bare(q);
    const hit = pick(d, $('#set').value).filter(w => !q || w.zh.includes(q) || w.tr.includes(q) || w.en.toLowerCase().includes(q) || w.ex && w.ex.includes(q) || b && bare(w.py).includes(b));
    $('#found').textContent = hit.length ? `${hit.length.toLocaleString('en')} words` : 'No word matches. Try pinyin without tone marks, such as “pengyou”.'; $('#tab').innerHTML = hit.length ? table(hit.slice(0, max), S.withs) : ''; $('#more').hidden = hit.length <= max;
  };
  $('#q').oninput = $('#set').onchange = () => { max = 100; draw(); }; $('#withs').onchange = e => { S.withs = e.target.checked; saveS(); draw(); }; $('#more').onclick = () => { max += 100; draw(); }; keys = null; redraw = draw; draw();
}

/* ---------- routing ---------- */
addEventListener('keydown', e => {
  if (!keys || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'checkbox' || e.key === ' ' && e.target.closest('a,button')) return;
  if (keys(e.key.toLowerCase())) e.preventDefault();
});
function route(first) {
  const h = location.hash.slice(1) || document.body.dataset.start, m = h.match(/^hsk-(7-9|[1-6])(?:-(quiz|words|sentences|resources|course|practice))?$/); keys = null; redraw = null; clearInterval(clock); Sound.stop(); appBox(m && m[1]);
  const page = m ? m[1] : h === 'resources' || h === 'progress' ? h : 'home';
  $('#nav').innerHTML = `<a class="brand" href="#home">HSK Snow</a>${LV.map(n => `<a href="#hsk-${n}" ${page === n ? 'aria-current="page"' : ''} aria-label="${label(n)}">${n.replace('-', '–')}</a>`).join('')}<a href="#resources" ${page === 'resources' ? 'aria-current="page"' : ''}>Resources</a><a href="#progress" ${page === 'progress' ? 'aria-current="page"' : ''}>My progress</a><span class="tools"><button id="quick" aria-label="Switch between bright and dark"></button><button id="cfg" aria-controls="panel" aria-expanded="${!$('#panel').hidden}">Snow and sound</button></span>`;
  $('#quick').onclick = () => { S.mode = S.mode === 'dark' ? 'light' : 'dark'; saveS(); apply(); };
  $('#cfg').onclick = e => { const p = $('#panel'); p.hidden = !p.hidden; e.target.setAttribute('aria-expanded', !p.hidden); voices(); };
  apply();
  if (m) level(m[1], m[2] || 'cards'); else if (page === 'resources') resources(); else if (page === 'progress') progress(); else home();
  document.title = (m ? label(m[1]) + ' · ' : page === 'resources' ? 'Resources · ' : page === 'progress' ? 'My progress · ' : '') + 'HSK Snow';
  if (!first) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
}
Account.start({
  pack, merge: restore, status: s => { if ($('#acc') && $('#msg')) $('#msg').textContent = s; },
  clear() { for (const k in P) delete P[k]; Object.assign(LOG, { days: {}, tests: [], course: {}, name: '' }); saveP(); saveL(); },
  changed() { if ($('#acc') && !/INPUT|TEXTAREA/.test(document.activeElement.tagName) || $('#enter') || $('.levels')) { route(true); if ($('#acc') && $('#msg')) $('#msg').textContent = Account.status; } }
});
addEventListener('hashchange', () => route()); route(true);
}
