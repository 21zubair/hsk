/* Words and sentences play from recordings: audio/hskN/SET.mp3 holds one study set, audio/hskN.js says where each clip starts.
   The browser's own Mandarin voice is the fallback, and a choice in the settings. Effects and wind are synthesised. */
window.Sound = (() => {
  const synth = window.speechSynthesis;
  let ctx, wind, windGain, opt = {};
  const mandarin = v => /^(zh|cmn)/i.test(v.lang) && !/HK|yue|Cantonese/i.test(v.lang + v.name);
  function voices() {
    if (!synth) return [];
    const rank = v => (/CN|Hans/i.test(v.lang) ? 0 : 2) + (/natural|online|premium|enhanced|google/i.test(v.name) ? 0 : 1);
    return synth.getVoices().filter(mandarin).sort((a, b) => rank(a) - rank(b));
  }
  /* ---- recordings ---- */
  const el = new Audio(); el.preload = 'auto';
  const urls = {}; let turn = 0, loaded = '';
  function stop() { turn++; el.pause(); if (synth) synth.cancel(); }
  // A blob: address makes seeking reliable everywhere. Opened straight from disk, fetch is not allowed and the file path is used.
  const source = path => urls[path] ||= location.protocol === 'file:' ? Promise.resolve(path)
    : fetch(path).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(new Blob([b], { type: 'audio/mpeg' }))).catch(e => { delete urls[path]; throw e; });
  async function clip(path, start, len, onstart) {
    stop(); const me = turn, src = await source(path); if (me !== turn) return false;
    if (loaded !== src) {
      await new Promise((ok, no) => { el.onloadedmetadata = ok; el.onerror = no; el.src = src; el.load(); }); loaded = src;
      if (me !== turn) return false;
    }
    el.volume = opt.volume / 100; el.preservesPitch = true; el.playbackRate = opt.speed; el.currentTime = start / 1000;
    await el.play(); if (onstart) onstart();
    return new Promise(done => { const end = (start + len + 60) / 1000; (function watch() { if (me !== turn) return done(false); if (el.currentTime >= end || el.ended) { el.pause(); return done(true); } setTimeout(watch, 25); })(); });
  }
  function say(text) {
    const vs = voices(); if (!vs.length) return false; stop();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = vs.find(v => v.voiceURI === opt.voice) || vs[0];
    u.lang = u.voice.lang; u.rate = opt.speed * .85; u.volume = opt.volume / 100;
    return new Promise(done => { u.onend = () => done(true); u.onerror = () => done(false); synth.speak(u); });
  }
  function audio() {
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
    ctx = ctx || new A(); if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx;
  }
  function tone(f, at, len, vol, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol * opt.volume / 100, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
  }
  function fx(kind) {
    if (!opt.effects || !audio()) return;
    if (kind === 'good') { tone(784, 0, .35, .16); tone(1175, .09, .5, .13); }
    else if (kind === 'bad') tone(185, 0, .3, .2, 'triangle');
    else tone(1500, 0, .06, .05);
  }
  function setWind(on) {
    if (!on) { if (windGain) windGain.gain.setTargetAtTime(0, ctx.currentTime, .4); return; }
    if (!audio()) return;
    if (!wind) {
      const n = ctx.sampleRate * 6, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let l = 0;
      for (let i = 0; i < n; i++) { l = (l + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.2; }
      for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }  // soften the loop
      wind = ctx.createBufferSource(); wind.buffer = b; wind.loop = true; wind.loopEnd = (n - 4000) / ctx.sampleRate;
      const f = ctx.createBiquadFilter(), lfo = ctx.createOscillator(), depth = ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .8; lfo.frequency.value = .09; depth.gain.value = 190;
      lfo.connect(depth).connect(f.frequency); windGain = ctx.createGain(); windGain.gain.value = 0;
      wind.connect(f).connect(windGain).connect(ctx.destination); wind.start(); lfo.start();
    }
    windGain.gain.setTargetAtTime(.5 * opt.volume / 100, ctx.currentTime, .8);
  }
  return { voices, say, clip, stop, fx, setWind, options: o => { opt = o; }, onvoices: f => synth && synth.addEventListener && synth.addEventListener('voiceschanged', f) };
})();
