/* Tiny snow. Modes: "off", "still" (flakes drawn once), "falling" (slow drift). */
window.Snow = (() => {
  const cv = document.getElementById('snow'), g = cv.getContext('2d');
  let mode = 'off', amount = 50, flakes = [], W = 0, H = 0, raf = 0, last = 0, colour = '#fff';
  function build() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.round(W * H / 9000 * amount / 50);
    flakes = Array.from({ length: n }, () => {
      const z = Math.random();                       // depth: near flakes are larger and faster
      return { x: Math.random() * W, y: Math.random() * H, r: .7 + z * 1.9, v: 9 + z * 26, a: .45 + z * .55, p: Math.random() * 6.3, s: 5 + z * 11 };
    });
  }
  function draw(t) {
    g.clearRect(0, 0, W, H); g.fillStyle = colour;
    for (const f of flakes) {
      g.globalAlpha = f.a; g.beginPath();
      g.arc(f.x + Math.sin(t / 2600 + f.p) * f.s, f.y, f.r, 0, 6.3); g.fill();
    }
  }
  function step(t) {
    const dt = Math.min(50, t - last) / 1000; last = t;
    for (const f of flakes) { f.y += f.v * dt; if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; } }
    draw(t); raf = requestAnimationFrame(step);
  }
  function run() {
    cancelAnimationFrame(raf);
    colour = getComputedStyle(document.documentElement).getPropertyValue('--flake').trim() || '#fff';
    if (mode === 'off') return g.clearRect(0, 0, W, H);
    draw(0);
    if (mode === 'falling' && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(step); }
  }
  let w0 = 0;
  addEventListener('resize', () => { if (innerWidth === w0 && innerHeight <= H) return; w0 = innerWidth; build(); run(); });
  document.addEventListener('visibilitychange', run);
  return { set(m, a) { if (a !== amount || !flakes.length) { amount = a; build(); } mode = m; run(); }, get mode() { return mode; } };
})();
