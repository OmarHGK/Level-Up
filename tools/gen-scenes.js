// Generates the pixel-art theme scenes in assets/themes/*.svg. Run: node tools/gen-scenes.js
// Everything is drawn on a small pixel grid and written as merged <rect>-paths (crispEdges), so the files stay tiny.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'assets', 'themes');
fs.mkdirSync(OUT, { recursive: true });

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

function Canvas(w, h) {
  const g = Array.from({ length: h }, () => Array(w).fill(null));
  const c = {
    w, h,
    px(x, y, col) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = col; },
    get(x, y) { return g[y] && g[y][x]; },
    rect(x, y, ww, hh, col) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) c.px(x + i, y + j, col); },
    disc(cx, cy, r, col) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) c.px(cx + x, cy + y, col); },
    tri(cx, baseY, half, hgt, col) { for (let i = 0; i < hgt; i++) { const hw = Math.round(half * (i + 1) / hgt); c.rect(cx - hw, baseY - hgt + i, hw * 2 + 1, 1, col); } },
    line(x0, y0, x1, y1, col) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) c.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, col); },
    svg() {
      const rects = []; let open = new Map();
      for (let y = 0; y < h; y++) {
        const next = new Map();
        for (let x = 0; x < w;) {
          const col = g[y][x]; if (!col) { x++; continue; }
          let ww = 1; while (x + ww < w && g[y][x + ww] === col) ww++;
          const k = x + '|' + ww + '|' + col, r = open.get(k);
          if (r) { r.h++; next.set(k, r); } else { const n = { x, y, w: ww, h: 1, c: col }; rects.push(n); next.set(k, n); }
          x += ww;
        }
        open = next;
      }
      const by = {};
      rects.forEach(r => (by[r.c] = by[r.c] || []).push('M' + r.x + ' ' + r.y + 'h' + r.w + 'v' + r.h + 'h-' + r.w + 'z'));
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" shape-rendering="crispEdges">' +
        Object.keys(by).map(col => '<path fill="' + col + '" d="' + by[col].join('') + '"/>').join('') + '</svg>';
    }
  };
  return c;
}
const save = (name, c) => { fs.writeFileSync(path.join(OUT, name), c.svg()); console.log(name, fs.statSync(path.join(OUT, name)).size + ' bytes'); };
const pick = (r, a) => a[Math.floor(r() * a.length)];
const between = (r, a, b) => Math.floor(a + r() * (b - a + 1));

/* ───────── Neon Arcade: synthwave sun over a cyberpunk skyline ───────── */
function neon() {
  const c = Canvas(320, 96), r = rng(7);
  const sx = 236, sy = 40, sr = 30;
  for (let y = -sr; y <= sr; y++) for (let x = -sr; x <= sr; x++) {
    if (x * x + y * y > sr * sr) continue;
    const row = y + sr, t = row / (2 * sr);
    if (y > 2 && (row % 8) < Math.floor(y / 5)) continue;                // slits that grow towards the horizon
    c.px(sx + x, sy + y, t < .3 ? '#ffe04a' : t < .52 ? '#ffb020' : t < .75 ? '#ff6a8a' : '#ff3df2');
  }
  const skyline = (base, col, edge, hmin, hmax, wmin, wmax, lit) => {
    for (let x = 0; x < 320;) {
      const bw = between(r, wmin, wmax), bh = between(r, hmin, hmax);
      c.rect(x, base - bh, bw, bh, col);
      if (edge) c.rect(x, base - bh, bw, 1, edge);
      if (r() < .25) c.rect(x + (bw >> 1), base - bh - between(r, 4, 9), 1, 8, col);   // antenna
      if (lit) for (let yy = base - bh + 4; yy < base - 6; yy += 4) for (let xx = x + 2; xx < x + bw - 2; xx += 4) if (r() < .32) c.rect(xx, yy, 2, 2, pick(r, ['#2ee6ff', '#2ee6ff', '#ff3df2', '#ffb020']));
      if (lit && bw > 12 && r() < .22) { const sc = pick(r, ['#ff3df2', '#2ee6ff']); c.rect(x + 2, base - bh + 6 + between(r, 0, 6), bw - 4, 3, sc); }   // neon sign
      x += bw + (r() < .3 ? 1 : 0);
    }
  };
  skyline(92, '#2a1862', '#4a2a96', 16, 42, 7, 15, false);
  skyline(92, '#120e36', '#3a2a8a', 28, 70, 10, 22, true);
  c.rect(0, 90, 320, 6, '#07071a'); c.rect(0, 90, 320, 1, '#2ee6ff');
  for (let x = 4; x < 320; x += 14) c.rect(x, 93, 7, 1, '#ff3df2');
  save('neon.svg', c);
}
function stars(name, w, h, seed, cols, n) {
  const c = Canvas(w, h), r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = between(r, 1, w - 2), y = between(r, 1, h - 2), col = pick(r, cols);
    c.px(x, y, col);
    if (r() < .12) { c.px(x - 1, y, col); c.px(x + 1, y, col); c.px(x, y - 1, col); c.px(x, y + 1, col); }
  }
  save(name, c);
}

/* ───────── Midnight: moonlit castle between the pines ───────── */
function midnight() {
  const c = Canvas(320, 96), r = rng(21), base = 90;
  // moon with halo
  c.disc(254, 24, 20, '#161e52'); c.disc(254, 24, 16, '#1e2866');
  c.disc(254, 24, 12, '#f4efd2');
  c.disc(251, 21, 3, '#dcd5ac'); c.disc(258, 28, 2, '#dcd5ac'); c.px(257, 19, '#dcd5ac'); c.px(250, 29, '#dcd5ac');
  // far ridge
  for (let x = 0; x < 320; x++) { const y = Math.round(base - 30 - 10 * Math.sin(x / 23) - 6 * Math.sin(x / 7.3 + 1)); c.rect(x, y, 1, base - y, '#141c4a'); }
  // castle
  const col = '#0a0f2c', win = '#f2d27a', x0 = 138;
  const tower = (tx, tw, th, spire) => {
    c.rect(tx, base - th, tw, th, col);
    for (let i = 0; i < tw; i += 4) c.rect(tx + i, base - th - 3, 2, 3, col);
    if (spire) c.tri(tx + (tw >> 1), base - th - 3, (tw >> 1) + 1, spire, '#1a2266');
    if (spire) c.tri(tx + (tw >> 1), base - th - 3, (tw >> 1) - 1, spire - 1, col);
  };
  c.rect(x0 + 12, base - 30, 46, 30, col);
  for (let i = 0; i < 46; i += 4) c.rect(x0 + 12 + i, base - 33, 2, 3, col);
  tower(x0, 14, 52, 14); tower(x0 + 56, 14, 52, 14); tower(x0 + 28, 16, 66, 18);
  [[x0 + 5, 62], [x0 + 61, 62], [x0 + 35, 74], [x0 + 35, 54], [x0 + 20, 70], [x0 + 46, 70], [x0 + 5, 48], [x0 + 61, 48]].forEach(([wx, wy]) => c.rect(wx, wy, 2, 3, win));
  c.rect(x0 + 32, base - 8, 8, 8, '#2a2f6a'); c.rect(x0 + 33, base - 7, 6, 7, win); c.tri(x0 + 36, base - 8, 4, 4, col);
  // pines
  const pine = (px, h, a, b) => { const w = Math.max(3, Math.round(h / 4)); for (let t = 0; t < 4; t++) c.tri(px, base - Math.round(h * t * .22) + 2, Math.round(w * (1 - t * .15)) + 1, Math.round(h * .38), t % 2 ? b : a); c.rect(px, base - 3, 1, 4, '#0a0f2c'); };
  for (let x = 4; x < 130; x += between(r, 7, 13)) pine(x, between(r, 26, 52), '#0b1a2e', '#102640');
  for (let x = 224; x < 318; x += between(r, 7, 13)) pine(x, between(r, 26, 52), '#0b1a2e', '#102640');
  for (let x = 120; x < 226; x += between(r, 12, 20)) pine(x, between(r, 12, 20), '#0b1a2e', '#102640');
  c.rect(0, base, 320, 6, '#060916'); for (let x = 0; x < 320; x += 5) c.px(x + (x * 7 % 3), base, '#142030');
  save('midnight.svg', c);
}

/* ───────── Evergreen: forest, castle on the hill, waterfall ───────── */
function evergreen() {
  const c = Canvas(320, 96), r = rng(33), base = 90;
  const hill = (off, amp, k, ph, col) => { for (let x = 0; x < 320; x++) { const y = Math.round(off - amp * Math.sin(x / k + ph) - amp * .4 * Math.sin(x / (k * .37) + ph * 2)); c.rect(x, y, 1, base - y + 6, col); } };
  hill(54, 9, 31, 0.4, '#3d8a6a'); hill(64, 8, 23, 2.2, '#3f9a54');
  // castle on the right hill
  const sx = 226, sb = 66, st = '#a9b2b8', sd = '#7c8791', rf = '#c0562c';
  c.rect(sx, sb - 26, 40, 26, st); c.rect(sx + 40, sb - 26, 2, 26, sd);
  for (let i = 0; i < 40; i += 4) c.rect(sx + i, sb - 29, 2, 3, st);
  const tw = (tx, h) => { c.rect(tx, sb - h, 10, h, st); c.rect(tx + 8, sb - h, 2, h, sd); c.tri(tx + 5, sb - h, 7, 10, rf); c.rect(tx + 4, sb - h + 6, 2, 4, '#2a3a4a'); };
  tw(sx - 6, 40); tw(sx + 36, 40); tw(sx + 15, 48); c.rect(sx + 20, sb - 58, 1, 6, '#5a3a1a'); c.rect(sx + 21, sb - 58, 4, 3, '#e0484f');
  c.rect(sx + 16, sb - 10, 8, 10, '#3a2a1a'); c.tri(sx + 20, sb - 10, 4, 3, '#3a2a1a');
  // cliff + waterfall
  c.rect(8, 22, 44, 70, '#6b6a5a'); c.rect(8, 22, 44, 3, '#8a8a74');
  for (let i = 0; i < 40; i++) c.px(between(r, 9, 50), between(r, 26, 88), pick(r, ['#58584a', '#7e7d68']));
  for (let i = 0; i < 6; i++) c.rect(between(r, 8, 44), 22 - between(r, 2, 6), between(r, 6, 14), 6, '#2f7a3a');
  for (let x = 26; x < 38; x++) for (let y = 25; y < 88; y++) c.px(x, y, ((x + (y >> 2) * 3) % 3 === 0) ? '#e8f8ff' : ((x + (y >> 3)) % 2 ? '#8fd8f5' : '#b8e8fa'));
  c.rect(20, 86, 24, 4, '#7ad0f0'); for (let i = 0; i < 10; i++) c.px(between(r, 22, 42), between(r, 82, 86), '#ffffff');
  // pines (foreground)
  const pine = (px, h) => { const hw = Math.max(3, h >> 2); for (let t = 0; t < 3; t++) c.tri(px, base - Math.round(h * t * .26) + 2, Math.round(hw * (1 - t * .2)) + 1, Math.round(h * .46), t % 2 ? '#2f8a44' : '#1d6a34'); c.rect(px, base - 3, 1, 4, '#5a3a1a'); };
  for (let x = 58; x < 220; x += between(r, 10, 18)) pine(x, between(r, 22, 44));
  for (let x = 272; x < 320; x += between(r, 8, 14)) pine(x, between(r, 26, 48));
  c.rect(0, base, 320, 6, '#3a8a3a'); c.rect(0, base, 320, 1, '#6ad060');
  for (let x = 0; x < 320; x += 3) if (r() < .5) c.px(x, base - 1, '#6ad060');
  for (let i = 0; i < 18; i++) { const fx = between(r, 2, 316); c.px(fx, base + 2, pick(r, ['#f0c04e', '#e072c8', '#ffffff'])); }
  save('evergreen.svg', c);
}
function clouds() {
  const c = Canvas(192, 48), r = rng(5);
  [[18, 10, 22], [90, 24, 30], [150, 8, 18]].forEach(([x, y, w]) => { c.rect(x + 3, y, w - 6, 2, '#cfe9ee'); c.rect(x, y + 2, w, 3, '#cfe9ee'); c.rect(x + 6, y - 2, w >> 1, 2, '#cfe9ee'); c.rect(x + 2, y + 5, w - 4, 1, '#9fc4cc'); });
  for (let i = 0; i < 20; i++) c.px(between(r, 1, 190), between(r, 1, 46), '#ffffff');
  save('evergreen-sky.svg', c);
}

/* ───────── Quest Journal: desert ruins at dusk (dark amber + gold, like the reference) ───────── */
function journal() {
  const c = Canvas(320, 96), r = rng(48), base = 90;
  // low sun with halo
  c.disc(120, 62, 22, '#7a3a2a'); c.disc(120, 62, 17, '#b8582e'); c.disc(120, 62, 12, '#f2b64a'); c.disc(120, 62, 8, '#ffe08a');
  const dune = (off, amp, k, ph, col, hi) => { for (let x = 0; x < 320; x++) { const y = Math.round(off - amp * Math.sin(x / k + ph) - amp * .45 * Math.sin(x / (k * .41) + ph * 2)); c.rect(x, y, 1, base - y + 6, col); if (hi) c.px(x, y, hi); } };
  dune(60, 8, 34, 0.5, '#5a2e28', '#7a463a');
  // pyramid + temple on the right
  const px0 = 236, pb = 70, sand = '#c8964e', dark = '#8a5e30', lite = '#e8b868';
  for (let i = 0; i < 28; i += 4) { const hw = 30 - i; c.rect(px0 - hw, pb - 4 - i, hw * 2 + 1, 4, sand); c.rect(px0 - hw, pb - 4 - i, hw * 2 + 1, 1, lite); c.rect(px0 + 2, pb - 4 - i, hw - 1, 4, dark); }
  c.rect(px0 - 2, pb - 34, 5, 6, '#f2c14e'); c.px(px0, pb - 35, '#ffe08a');
  // columns of the ruin on the left
  [[168, 28], [180, 20], [192, 24]].forEach(([x, h]) => { c.rect(x, pb - h, 6, h, sand); c.rect(x + 4, pb - h, 2, h, dark); c.rect(x - 1, pb - h - 2, 8, 3, lite); c.rect(x - 1, pb - 1, 8, 2, dark); });
  c.rect(165, pb - 36, 36, 3, sand); c.rect(165, pb - 36, 36, 1, lite);
  // obelisk
  c.rect(40, 36, 6, 46, '#b88642'); c.rect(44, 36, 2, 46, dark); c.tri(43, 36, 3, 6, '#f2c14e'); for (let y = 44; y < 78; y += 6) c.rect(41, y, 2, 2, '#5a3a1a');
  dune(72, 7, 27, 2.2, '#8a4a2a', '#b0683a');
  dune(82, 5, 19, 4.1, '#6a3822', '#8a4a2e');
  // cacti + stones
  const cactus = (x, y) => { c.rect(x, y - 12, 3, 12, '#3a6a3a'); c.rect(x - 4, y - 8, 3, 2, '#3a6a3a'); c.rect(x - 4, y - 10, 2, 4, '#3a6a3a'); c.rect(x + 5, y - 6, 3, 2, '#3a6a3a'); c.rect(x + 6, y - 9, 2, 4, '#3a6a3a'); };
  cactus(88, 86); cactus(280, 88); cactus(16, 88);
  for (let i = 0; i < 24; i++) c.px(between(r, 2, 316), between(r, 80, 88), pick(r, ['#4a2414', '#a8622e', '#2a1408']));
  c.rect(0, base, 320, 6, '#241208'); for (let x = 0; x < 320; x += 6) c.px(x + (x * 5 % 4), base, '#4a2a14');
  save('journal.svg', c);
}

neon(); stars('neon-sky.svg', 96, 64, 3, ['#8a6aff', '#2ee6ff', '#ff3df2', '#ffffff'], 26);
midnight(); stars('midnight-sky.svg', 96, 64, 11, ['#ffffff', '#cfd8ff', '#f2d27a', '#8aa0ff'], 34);
evergreen(); clouds();
journal(); stars('journal-sky.svg', 96, 64, 17, ['#ffe8a8', '#ffffff', '#f2b64a'], 22);
