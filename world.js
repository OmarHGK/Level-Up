/* Level Up · Quest Map world. Zone = course. The map is painted with a small pixel painter (no image files, so it works
   under the CSP), cached per layout, and the clickable parts are DOM elements laid over the painted canvas.
   Reads the globals of index.html at call time (S, V, CH, BOSS, find, isOpen, key, dueInfo, esc, go, save, render, openNT ...).
   Per-theme art lives in ART[theme]; a theme without an entry falls back to Evergreen until its art is added. */
(function () {
  "use strict";
  const WH = 180, SP = 58, ZR = 28, ZS = 50;            // logical map height, slot spacing, island radius, trail stop spacing
  const WS = { z: null, sel: null, zsel: null, edit: false, hp: {}, dn: {}, pos: {}, geoW: 0, ids: null, rv: false, lg: false };            // entered zone id, selected task id, last hero positions

  /* ───── pixel painter: draws into a Uint32 buffer, then to a canvas ───── */
  function Painter(W, H, seed, pad) {
    pad = pad | 0;
    const buf = new Uint32Array(W * H), cc = new Map(); let sd = seed | 0;
    const R = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const parse = h => { let v = cc.get(h); if (!v) { v = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), h.length === 9 ? parseInt(h.slice(7, 9), 16) : 255]; cc.set(h, v); } return v; };
    const put = (x, y, h) => {
      x += pad; y += pad; if (x < 0 || y < 0 || x >= W || y >= H) return; const c = parse(h), i = y * W + x;
      if (c[3] === 255) { buf[i] = (0xff000000 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; return; }
      const o = buf[i], oa = o >>> 24, a = c[3] / 255;
      if (!oa) { buf[i] = (c[3] << 24 | c[2] << 16 | c[1] << 8 | c[0]) >>> 0; return; }
      const mx = (o, n) => Math.round(o + (n - o) * a);
      buf[i] = (0xff000000 | mx(o >> 16 & 255, c[2]) << 16 | mx(o >> 8 & 255, c[1]) << 8 | mx(o & 255, c[0])) >>> 0;
    };
    const rc = (x, y, w, h, col) => { x = Math.round(x); y = Math.round(y); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, col); };
    const disc = (cx, cy, r, col) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .5) put(cx + x, cy + y, col); };
    const tri = (cx, by, hw, h, col) => { for (let i = 0; i < h; i++) rc(cx - Math.round(hw * (i + 1) / h), by - h + i, Math.round(hw * (i + 1) / h) * 2 + 1, 1, col); };
    const canvas = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), W, H), 0, 0); return c; };
    return { W, H, R, put, rc, disc, tri, canvas };
  }
  const noise = (x, y) => Math.sin(x * .19 + y * .11) * .5 + Math.sin(x * .07 - y * .23) * .5 + Math.sin(x * .41 + y * .37) * .25;
  const cr = (p, t) => { const n = p.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
    const f = k => .5 * ((2 * b[k]) + (-a[k] + c[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * u * u * u); return [f(0), f(1)]; };
  const samp = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); const n = Math.max(2, Math.ceil(L * 2)), o = []; for (let i = 0; i <= n; i++) o.push(cr(pts, i / n)); return o; };
  const PAD = 160, SC = 3;                                  // margin painted around the world, base pixel scale
  const FIT_MARGIN = .9;                                   // Fit and the opening view sit a little zoomed out (10%) so nothing hugs the frame or the map key
  const stamp = (mask, W, H, pts, r) => { for (const [px, py] of pts) { const x = Math.round(px) + PAD, y = Math.round(py) + PAD; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < H) mask[Y * W + X] = 1; } } };
  const hash = s => { let h = 7; for (const ch of String(s)) h = h * 31 + ch.charCodeAt(0) | 0; return h; };

  /* ───── props (trees, rocks, landmarks) drawn through a painter ───── */
  function props(P) {
    const { rc, disc, tri, R } = P;
    const pine = (x, y, h, a = "#1d6a34", b = "#2f8a44", cap) => { const hw = Math.max(3, h >> 2); rc(x, y - 2, 1, 3, "#5a3a1a"); for (let t = 0; t < 3; t++) { tri(x, y - Math.round(h * t * .28), Math.round(hw * (1 - t * .2)) + 1, Math.round(h * .46), t % 2 ? b : a); if (cap) rc(x, y - Math.round(h * t * .28) - Math.round(h * .46), 1, 2, cap); } };
    const oak = (x, y, r) => { rc(x - 1, y - 3, 3, 6, "#5a3a1a"); disc(x, y - r - 2, r + 1, "#1d5a2c"); disc(x - 1, y - r - 3, r, "#2f8a3c"); disc(x - 2, y - r - 4, Math.max(2, r - 3), "#58b04a"); rc(x + 2, y - r - 1, 2, 2, "#e0484f"); };
    const bush = (x, y, a = "#2f7a3c", b = "#3f9a4c") => { disc(x, y, 3, a); disc(x - 2, y, 2, b); rc(x + 1, y - 2, 1, 1, "#f0c04e"); };
    const rock = (x, y, a = "#7a7a74", b = "#9a9a92", d = "#5a5a54") => { rc(x - 3, y - 2, 7, 4, a); rc(x - 2, y - 3, 5, 1, b); rc(x + 1, y, 3, 2, d); };
    const mount = (x, y, w, h, a, b, cap) => { for (let i = 0; i < h; i++) { const hw = Math.round(w * (i + 1) / h); rc(x - hw, y - h + i, hw * 2 + 1, 1, a); rc(x + 1, y - h + i, hw, 1, b); } if (cap) tri(x, y - h + Math.round(h * .35), Math.round(w * .35), Math.round(h * .35), cap); };
    const tent = (x, y, a, b) => { tri(x, y, 6, 8, a); tri(x + 2, y, 3, 8, b); rc(x - 1, y - 3, 2, 3, "#2a1a10"); };
    const dead = (x, y) => { rc(x, y - 9, 1, 9, "#4a3a30"); rc(x - 3, y - 7, 3, 1, "#4a3a30"); rc(x + 1, y - 6, 3, 1, "#4a3a30"); rc(x - 3, y - 9, 1, 2, "#4a3a30"); rc(x + 3, y - 8, 1, 2, "#4a3a30"); };
    const col = (x, y, h, a = "#d8b070", b = "#a07a40") => { rc(x, y - h, 3, h, a); rc(x + 2, y - h, 1, h, b); rc(x - 1, y - h - 1, 5, 1, a); rc(x - 1, y - 1, 5, 1, b); };
    const castle = (x, b, st, sd, rf) => { rc(x - 14, b - 14, 28, 14, st); for (let i = 0; i < 28; i += 4) rc(x - 14 + i, b - 16, 2, 2, st); [[x - 18, 28], [x + 10, 28], [x - 4, 36]].forEach(([tx, h]) => { rc(tx, b - h, 8, h, st); rc(tx + 6, b - h, 2, h, sd); tri(tx + 4, b - h, 6, 7, rf); rc(tx + 3, b - h + 6, 2, 3, "#2a3a4a"); }); rc(x - 2, b - 8, 4, 8, "#2a2a3a"); rc(x, b - 46, 1, 5, "#5a3a1a"); rc(x + 1, b - 46, 4, 2, "#e0484f"); };
    /* trail landmarks, one per task state */
    const flag = (x, y) => { rc(x, y - 14, 1, 14, "#6a4a2a"); rc(x + 1, y - 14, 6, 4, "#e0484f"); rc(x + 1, y - 13, 3, 1, "#ff8a8a"); rc(x - 2, y - 1, 5, 2, "#5a5a54"); };
    const camp = (x, y) => { tent(x - 8, y, "#e8d8b0", "#c0a878"); rc(x + 3, y - 2, 4, 2, "#7a5430"); rc(x + 4, y - 6, 2, 4, "#f2902a"); rc(x + 4, y - 8, 2, 2, "#ffe08a"); };
    const tower = (x, y) => { rc(x - 5, y - 22, 10, 22, "#9aa0a8"); rc(x + 3, y - 22, 2, 22, "#6a707a"); for (let i = -5; i < 5; i += 3) rc(x + i, y - 25, 2, 3, "#9aa0a8"); rc(x - 1, y - 8, 3, 8, "#2a2a3a"); rc(x - 1, y - 16, 2, 3, "#ffd060"); rc(x, y - 32, 1, 7, "#5a3a1a"); rc(x + 1, y - 32, 5, 3, "#a050e0"); };
    const skull = (x, y) => { rc(x - 9, y - 18, 5, 18, "#6a6a72"); rc(x + 5, y - 18, 5, 18, "#6a6a72"); rc(x - 9, y - 22, 19, 5, "#7a7a82"); disc(x, y - 19, 3, "#e8e8e8"); rc(x - 1, y - 18, 1, 1, "#222"); rc(x + 1, y - 18, 1, 1, "#222"); for (let i = -3; i <= 3; i += 3) rc(x + i, y - 14, 1, 14, "#2a2a30"); };
    const chest = (x, y) => { rc(x - 5, y - 7, 11, 7, "#8a5a20"); rc(x - 5, y - 9, 11, 3, "#a8742c"); rc(x - 5, y - 5, 11, 1, "#f2c14e"); rc(x - 1, y - 6, 3, 3, "#f2c14e"); rc(x - 6, y - 12, 1, 1, "#fff"); rc(x + 7, y - 10, 1, 1, "#fff"); };
    const chestOpen = (x, y) => { rc(x - 5, y - 7, 11, 7, "#8a5a20"); rc(x - 5, y - 5, 11, 1, "#f2c14e"); rc(x - 5, y - 14, 11, 4, "#a8742c"); rc(x - 4, y - 9, 9, 2, "#ffe08a"); rc(x - 2, y - 11, 2, 2, "#f2c14e"); rc(x + 1, y - 12, 2, 2, "#fff"); rc(x - 6, y - 15, 1, 1, "#fff"); rc(x + 7, y - 13, 1, 1, "#fff"); };
    const torch = (x, y, c) => { rc(x, y - 8, 2, 8, "#6a4a2a"); rc(x - 1, y - 12, 4, 4, c); rc(x, y - 14, 2, 2, "#fff"); };
    const pickC = a => a[Math.floor(R() * a.length)];
    const box = (x, y, w, h, a, b, win) => { rc(x, y - h, w, h, a); rc(x + w - 2, y - h, 2, h, b); rc(x, y - h, w, 1, "#ffffff22"); if (win) for (let yy = y - h + 3; yy < y - 2; yy += 3) for (let xx = x + 1; xx < x + w - 2; xx += 3) if (R() < .45) rc(xx, yy, 1, 2, pickC(win)); };
    const sky = (x, y, w, h, c, e, win) => { box(x, y, w, h, c, e, win); rc(x + (w >> 1), y - h - 3, 1, 3, e); };
    const cabin = (x, y, roof, wall, lit) => { rc(x - 5, y - 6, 11, 6, wall); tri(x, y - 6, 7, 5, roof); rc(x - 1, y - 3, 2, 3, "#3a2410"); rc(x + 2, y - 5, 2, 2, lit); rc(x + 3, y - 9, 2, 4, "#8a8a94"); };
    const palm = (x, y) => { rc(x, y - 10, 1, 10, "#7a5a30"); [[-4, -9], [-3, -11], [3, -11], [4, -9], [0, -12]].forEach(([dx, dy]) => { rc(x + dx, y + dy, 4, 1, "#2f8a3c"); rc(x + dx + (dx < 0 ? 0 : 1), y + dy + 1, 2, 1, "#58b04a"); }); };
    const cactus = (x, y) => { rc(x, y - 9, 2, 9, "#3a7a3a"); rc(x - 3, y - 6, 2, 1, "#3a7a3a"); rc(x - 3, y - 8, 1, 3, "#3a7a3a"); rc(x + 3, y - 5, 2, 1, "#3a7a3a"); rc(x + 4, y - 7, 1, 3, "#3a7a3a"); };
    const crystal = (x, y, h, a, b) => { tri(x, y, 3, h, a); tri(x + 1, y, 1, h, b); };
    const tomb = (x, y) => { rc(x, y - 6, 5, 6, "#8a90a8"); rc(x + 1, y - 7, 3, 1, "#8a90a8"); rc(x + 2, y - 4, 1, 3, "#5a6078"); };
    return { rc, disc, tri, box, sky, cabin, palm, cactus, crystal, tomb, pine, oak, bush, rock, mount, tent, dead, col, castle, flag, camp, tower, skull, chest, chestOpen, torch };
  }

  /* ───── art per theme: palettes, scattered props, one landmark per zone type (z % 4) and the gate landmark ───── */
  const ART = {
    evergreen: {
      water: ["#1f6a98", "#2a82b0", "#6ac0e0"], shore: "#e6d49a", cliff: ["#6a5a3a", "#4a3e26"],
      ground: [["#5cb44c", "#4aa040", "#7ad060"], ["#2f8a44", "#287a3a", "#3f9a52"], ["#7a9a58", "#6a8a4c", "#8aaa68"], ["#4a6a50", "#3e5c46", "#587a5c"], ["#58a850", "#4a9444", "#70c060"]],
      road: ["#5a3e1e", "#b8925a", "#d8b478"], names: ["Meadow Camp", "Hollow Tree", "Waterfall Peaks", "Sunken Ruins"], gate: "Verdant Keep", pond: [0, 1],
      land: [(p, x, y, R) => R() < .5 ? p.bush(x, y) : p.oak(x, y, 4), (p, x, y, R) => R() < .6 ? p.pine(x, y, 18 + R() * 12 | 0) : p.oak(x, y, 5),
        (p, x, y, R) => R() < .5 ? p.rock(x, y) : p.mount(x, y, 6 + R() * 4 | 0, 10 + R() * 8 | 0, "#8a8a82", "#6a6a64", "#f0f4f4"),
        (p, x, y, R) => R() < .5 ? p.dead(x, y) : p.rock(x, y, "#5a6a58", "#7a8a76", "#3e4a3c"), (p, x, y, R) => R() < .5 ? p.pine(x, y, 16) : p.bush(x, y)],
      mark: [(p, x, y) => { p.tent(x - 10, y, "#e8d8b0", "#c0a878"); p.tent(x + 10, y + 2, "#d8483a", "#a83028"); p.rc(x, y - 2, 3, 2, "#7a5430"); p.rc(x + 1, y - 6, 1, 4, "#f2902a"); p.rc(x, y - 8, 3, 2, "#ffe08a"); p.rc(x + 16, y - 16, 1, 16, "#6a4a2a"); p.rc(x + 17, y - 16, 5, 3, "#e0484f"); },
        (p, x, y) => { p.rc(x - 4, y - 4, 9, 10, "#6a4a2a"); p.oak(x, y - 2, 11); p.rc(x - 2, y - 2, 5, 6, "#2a1a10"); p.pine(x - 16, y + 4, 20); p.pine(x + 16, y + 3, 22); p.oak(x + 14, y + 8, 5); },
        (p, x, y) => { p.mount(x - 12, y, 12, 28, "#8a9098", "#646a72", "#f0f6f8"); p.mount(x + 8, y + 2, 14, 34, "#9aa0a8", "#707680", "#f0f6f8"); p.rc(x - 2, y - 20, 4, 20, "#bfeaff"); p.rc(x - 1, y - 20, 2, 20, "#e8f8ff"); p.disc(x, y + 2, 4, "#7ad0f0"); },
        (p, x, y) => { [[-14, 14], [-6, 22], [6, 18], [14, 12]].forEach(([dx, h]) => p.col(x + dx, y, h, "#7a8a80", "#4a5a50")); p.rc(x - 10, y - 26, 20, 3, "#7a8a80"); p.dead(x - 20, y + 4); p.dead(x + 20, y + 4); }],
      gateMark: (p, x, y) => p.castle(x, y + 6, "#a9b2b8", "#7c8791", "#c0562c"),
      flowers: ["#f0c04e", "#e072c8", "#ffffff"]
    },
    neon: {
      water: ["#06061a", "#0a0a2a", "#2a1a7a"], shore: "#2ee6ff", cliff: ["#1a1060", "#0a0838"], sparkle: "#ffffff",
      ground: [["#0e1a4a", "#122060", "#1a2a7a"], ["#2a0a4a", "#38106a", "#4a1a8a"], ["#3a2a0a", "#4a3410", "#5a4418"], ["#14102a", "#1a143a", "#221a4a"], ["#3a0a4a", "#520a68", "#7a1a90"]],
      road: ["#12082a", "#ff3df2", "#ffd0fa"], names: ["Data Hub", "Server Row", "Night Market", "Dark Tower"], gate: "The Core", pond: [],
      land: [(p, x, y, R) => p.sky(x, y, 4 + R() * 4 | 0, 8 + R() * 14 | 0, "#1a2a8a", "#0a1450", ["#2ee6ff", "#2ee6ff", "#ffffff"]), (p, x, y, R) => p.sky(x, y, 4 + R() * 4 | 0, 8 + R() * 16 | 0, "#5a1a8a", "#2a0a50", ["#ff3df2", "#ff3df2", "#ffd0fa"]),
        (p, x, y, R) => p.sky(x, y, 5 + R() * 4 | 0, 6 + R() * 10 | 0, "#8a5a14", "#4a300a", ["#ffb020", "#ffe08a"]), (p, x, y, R) => p.sky(x, y, 4 + R() * 4 | 0, 8 + R() * 14 | 0, "#241a4a", "#10082a", ["#5a4a9a"]),
        (p, x, y, R) => p.sky(x, y, 4 + R() * 4 | 0, 8 + R() * 18 | 0, "#8a1a9a", "#4a0a5a", ["#ff3df2", "#ffffff"])],
      mark: [(p, x, y) => { p.sky(x - 5, y, 10, 30, "#1a3aaa", "#0a1c60", ["#2ee6ff", "#ffffff"]); p.rc(x - 12, y - 34, 10, 2, "#2ee6ff"); p.rc(x - 10, y - 36, 6, 2, "#2ee6ff"); p.rc(x + 8, y - 18, 8, 12, "#10206a"); p.rc(x + 10, y - 20, 4, 2, "#2ee6ff"); },
        (p, x, y) => { for (let i = 0; i < 4; i++) { p.box(x - 14 + i * 8, y, 6, 18 + i % 2 * 8, "#7a1aaa", "#3a0a60", ["#ff3df2", "#ffd0fa"]); p.rc(x - 14 + i * 8 + 2, y - 20 - i % 2 * 8, 2, 2, "#ff3df2"); } p.rc(x - 16, y - 3, 34, 3, "#2ee6ff"); },
        (p, x, y) => { p.rc(x - 14, y - 10, 28, 10, "#5a3a0a"); for (let i = 0; i < 4; i++) { p.rc(x - 12 + i * 7, y - 14, 5, 4, i % 2 ? "#ffb020" : "#ff3df2"); p.rc(x - 12 + i * 7, y - 10, 5, 2, "#ffffff"); } p.rc(x - 3, y - 26, 6, 12, "#ffb020"); p.rc(x - 5, y - 28, 10, 3, "#ffe08a"); p.rc(x - 1, y - 34, 2, 6, "#ffb020"); },
        (p, x, y) => { p.sky(x - 6, y, 12, 34, "#1e1640", "#0c0820", ["#5a4a9a"]); p.sky(x - 16, y + 3, 8, 18, "#1e1640", "#0c0820", ["#5a4a9a"]); p.sky(x + 10, y + 3, 8, 22, "#1e1640", "#0c0820", ["#5a4a9a"]); }],
      gateMark: (p, x, y) => { p.disc(x, y - 14, 16, "#4a0a5a"); p.disc(x, y - 14, 12, "#8a1a9a"); p.sky(x - 7, y + 8, 14, 34, "#c02ad0", "#6a1480", ["#ffffff", "#ffd0fa"]); p.rc(x - 12, y - 18, 24, 2, "#2ee6ff"); p.rc(x - 9, y - 20, 18, 1, "#2ee6ff"); p.rc(x - 2, y - 42, 4, 8, "#ff3df2"); p.disc(x, y - 46, 3, "#ffffff"); }
    },
    midnight: {
      water: ["#0c1a44", "#122458", "#2a4a9a"], shore: "#e8f0ff", cliff: ["#4a5a8a", "#2a3460"],
      ground: [["#d8e4f8", "#c0d0ee", "#eef4ff"], ["#b8c8e8", "#a4b8dc", "#cddcf4"], ["#a8d0e8", "#90bcd8", "#c0e4f6"], ["#9aa4c4", "#8690b4", "#b0b8d4"], ["#d0d8f0", "#bcc8e8", "#e8eeff"]],
      road: ["#2a3470", "#8a9ad8", "#cfd8ff"], names: ["Frostvale", "Whisper Pines", "Crystal Cliffs", "The Graveyard"], gate: "Pale Keep", pond: [0, 1],
      land: [(p, x, y, R) => R() < .6 ? p.pine(x, y, 12 + R() * 8 | 0, "#14305a", "#1e4a7a", "#f0f6ff") : p.rock(x, y, "#8a98b8", "#b8c4e0", "#5a6890"), (p, x, y, R) => p.pine(x, y, 18 + R() * 14 | 0, "#10284a", "#1a4068", "#f0f6ff"),
        (p, x, y, R) => R() < .6 ? p.crystal(x, y, 6 + R() * 8 | 0, "#8ad8ff", "#d8f4ff") : p.rock(x, y, "#7a9ab8", "#a8c4dc", "#506a88"), (p, x, y, R) => R() < .5 ? p.tomb(x, y) : p.dead(x, y),
        (p, x, y, R) => R() < .5 ? p.pine(x, y, 14, "#14305a", "#1e4a7a", "#f0f6ff") : p.rock(x, y, "#8a98b8", "#b8c4e0", "#5a6890")],
      mark: [(p, x, y) => { p.cabin(x - 12, y, "#4a5a8a", "#8a6a4a", "#ffd060"); p.cabin(x + 2, y + 3, "#4a5a8a", "#7a5a3a", "#ffd060"); p.cabin(x + 14, y - 2, "#3a4a7a", "#8a6a4a", "#ffd060"); p.rc(x - 3, y + 8, 3, 2, "#f2902a"); p.rc(x - 2, y + 6, 1, 2, "#ffe08a"); },
        (p, x, y) => { p.pine(x - 14, y, 30, "#10284a", "#1a4068", "#f0f6ff"); p.pine(x + 12, y + 2, 34, "#10284a", "#1a4068", "#f0f6ff"); p.pine(x, y - 4, 26, "#10284a", "#1a4068", "#f0f6ff"); p.rc(x - 3, y + 6, 6, 2, "#6a4a2a"); p.rc(x - 1, y + 3, 2, 3, "#f2902a"); p.pine(x - 24, y + 8, 18, "#14305a", "#1e4a7a", "#f0f6ff"); },
        (p, x, y) => { p.crystal(x - 12, y, 24, "#5ab8f0", "#c8ecff"); p.crystal(x, y + 2, 34, "#7ad0ff", "#e8f8ff"); p.crystal(x + 12, y, 20, "#4aa0e0", "#c0e4ff"); p.mount(x - 22, y + 4, 10, 16, "#6a88b0", "#506a90", "#f0f8ff"); },
        (p, x, y) => { for (let i = -2; i <= 2; i++) p.tomb(x + i * 7 - 2, y + (i % 2) * 4); p.rc(x - 8, y - 22, 16, 16, "#6a708a"); p.tri(x, y - 22, 10, 8, "#4a5070"); p.rc(x - 2, y - 12, 4, 6, "#10142a"); p.dead(x - 24, y + 4); p.dead(x + 24, y + 2); }],
      gateMark: (p, x, y) => { p.disc(x, y - 18, 20, "#2a3a7a"); p.disc(x, y - 18, 14, "#e8e4c0"); p.castle(x, y + 6, "#6a7aa8", "#4a5888", "#2a3a6a"); }
    },
    journal: {
      water: ["#1c1020", "#2a1628", "#4a2a3a"], shore: "#f0d8a0", cliff: ["#8a5a30", "#5a3a1e"], pondCol: ["#f0d8a0", "#2a96a0", "#bfeaff"],
      ground: [["#e2b86e", "#d4a65a", "#f0cc86"], ["#d8a460", "#c8924e", "#e8b872"], ["#c8744a", "#b8643e", "#d88a5a"], ["#8a6a4a", "#7a5c3e", "#9a7a58"], ["#e8c070", "#d8ae5c", "#f6d48a"]],
      road: ["#5a3418", "#c8984e", "#f2c86e"], names: ["Oasis Camp", "Ruined Colonnade", "Red Canyon", "Sealed Tomb"], gate: "Sand King Palace", pond: [0],
      land: [(p, x, y, R) => R() < .5 ? p.palm(x, y) : p.cactus(x, y), (p, x, y, R) => R() < .6 ? p.col(x, y, 6 + R() * 10 | 0) : p.rock(x, y, "#c89850", "#e0b870", "#9a7030"),
        (p, x, y, R) => R() < .6 ? p.mount(x, y, 6 + R() * 5 | 0, 10 + R() * 10 | 0, "#c8744a", "#9a4e30") : p.rock(x, y, "#b8643e", "#d8845a", "#7a3e22"), (p, x, y, R) => R() < .5 ? p.dead(x, y) : p.rock(x, y, "#7a5c3e", "#9a7a58", "#4a3622"),
        (p, x, y, R) => R() < .5 ? p.palm(x, y) : p.cactus(x, y)],
      mark: [(p, x, y) => { p.disc(x, y + 4, 10, "#1f7a86"); p.disc(x, y + 3, 8, "#2a96a0"); p.rc(x - 4, y + 2, 3, 1, "#bfeaff"); p.palm(x - 14, y); p.palm(x + 14, y + 2); p.palm(x + 2, y - 8); p.tent(x - 18, y + 8, "#e8d8b0", "#c0a878"); p.tent(x + 18, y + 10, "#d8483a", "#a83028"); },
        (p, x, y) => { [[-16, 18], [-8, 24], [0, 10], [8, 22], [16, 14]].forEach(([dx, h]) => p.col(x + dx, y + (dx % 2), h)); p.rc(x - 14, y - 26, 12, 3, "#d8b070"); p.rc(x + 6, y - 24, 8, 3, "#d8b070"); p.rock(x - 26, y + 4, "#c89850", "#e0b870", "#9a7030"); },
        (p, x, y) => { p.mount(x - 16, y, 12, 30, "#c8744a", "#9a4e30"); p.mount(x, y + 3, 14, 38, "#d88a5a", "#a85a38"); p.mount(x + 16, y, 12, 26, "#b8643e", "#8a4228"); p.rc(x - 3, y - 2, 6, 3, "#2a1408"); },
        (p, x, y) => { for (let i = 0; i < 6; i++) p.rc(x - 16 + i * 2, y - 2 - i * 4, 32 - i * 4, 4, i % 2 ? "#6a4a30" : "#8a6440"); p.rc(x - 2, y - 30, 4, 5, "#f2c14e"); p.rc(x - 3, y - 4, 6, 4, "#1a0c06"); p.cactus(x - 26, y + 6); p.cactus(x + 26, y + 6); }],
      gateMark: (p, x, y) => { p.rc(x - 18, y - 6, 36, 12, "#e8c070"); p.rc(x - 18, y - 6, 36, 2, "#f6d48a"); for (let i = 0; i < 5; i++) p.rc(x - 14 + i * 7, y - 2, 3, 8, "#b8841e"); p.disc(x, y - 12, 10, "#f2c14e"); p.disc(x, y - 12, 8, "#f6d870"); p.rc(x - 1, y - 26, 2, 6, "#f2c14e"); p.rc(x - 24, y - 16, 6, 22, "#e8c070"); p.rc(x + 18, y - 16, 6, 22, "#e8c070"); p.disc(x - 21, y - 20, 4, "#f2c14e"); p.disc(x + 21, y - 20, 4, "#f2c14e"); p.rc(x - 3, y, 6, 6, "#3a2410"); }
    }
  };
  const art = () => ART[S.theme] || ART.evergreen;

  /* ───── caches: painted backgrounds and landmark sprites ───── */
  const cache = new Map(), remember = (k, v) => { cache.set(k, v); if (cache.size > 24) cache.delete(cache.keys().next().value); return v; };
  const sprite = (kind, extra) => {
    const k = "s|" + S.theme + "|" + kind + "|" + (extra || ""); if (cache.has(k)) return cache.get(k);
    const P = Painter(44, 48, 1), p = props(P), x = 22, y = 44;
    ({ flag: p.flag, camp: p.camp, tower: p.tower, skull: p.skull, chest: p.chest, chestOpen: p.chestOpen }[kind] || (() => {}))(x, y);
    if (kind === "torch") p.torch(x, y, extra);
    return remember(k, P.canvas());
  };
  const clone = c => { const n = document.createElement("canvas"); n.width = c.width; n.height = c.height; n.getContext("2d").drawImage(c, 0, 0); return n; };

  /* ───── world layout ───── */
  const slotXY = i => ({ x: 54 + i * SP, y: 96 + Math.round(Math.sin(i * 1.25 + .5) * 40) });
  const zs = () => S.c.map(c => c.z).sort((a, b) => a - b);
  const gateSlot = () => (S.c.length ? Math.max(...S.c.map(c => c.z)) : -1) + 1;
  const done = c => c.t.filter(t => t.s === 2).length;
  const cleared = c => c.t.length > 0 && done(c) === c.t.length; // a course with 0 tasks is never cleared
  const allCleared = () => S.c.length > 0 && S.c.every(cleared);
  const overdue = c => c.t.filter(t => t.s !== 2 && t.due && t.due < key(new Date())).length;

  function paintWorld() {
    const A = art(), used = zs(), g = gateSlot();
    const Z = used.map(z => ({ ...slotXY(z), r: ZR, type: z % 4 })); Z.push({ ...slotXY(g), r: 32, type: 4 });
    const Wi = Z[Z.length - 1].x + 74, k = "w|" + S.theme + "|" + used.join(",");
    if (cache.has(k)) return cache.get(k);
    const W = Wi + 2 * PAD, H = WH + 2 * PAD, P = Painter(W, H, 5, PAD), p = props(P), { rc, put, R } = P, ix = (x, y) => (y + PAD) * W + x + PAD;
    const route = Z.map(z => [z.x, z.y]), rp = samp(route), m5 = new Uint8Array(W * H), m8 = new Uint8Array(W * H);
    stamp(m5, W, H, rp, 5); stamp(m8, W, H, rp, 8);
    const land = new Uint8Array(W * H), zid = new Uint8Array(W * H), X0 = -PAD, X1 = Wi + PAD, Y0 = -PAD, Y1 = WH + PAD;
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
      let b = 0, bd = 999; Z.forEach((z, i) => { const d = Math.hypot(z.x - x, (z.y - y) * 1.1) / z.r; if (d < bd) { bd = d; b = i; } });
      land[ix(x, y)] = (bd + noise(x, y) * .2 < 1 || m5[ix(x, y)]) ? 1 : 0; zid[ix(x, y)] = b;
    }
    const L = (x, y) => x >= X0 && y >= Y0 && x < X1 && y < Y1 && land[ix(x, y)];
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const n = noise(x * 1.3, y * 1.7); put(x, y, Math.sin(x * .9 + y * 1.6 + n * 3) > .93 ? A.water[2] : ((x + y) % 7 === 0 && n > 0) || n > .1 ? A.water[1] : A.water[0]); }
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (!L(x, y)) for (let j = 1; j <= 3; j++) if (L(x, y - j)) { put(x, y, A.cliff[j > 1 ? 1 : 0]); break; }
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (L(x, y)) { const q = A.ground[Z[zid[ix(x, y)]].type], n = noise(x * 1.1, y * 1.1), d = (x + y) % 2, e = (x * 7 + y * 13) % 11; put(x, y, n + d * .25 > .6 ? q[2] : (n < -.55 && d) || (e === 0 && n < 0) ? q[1] : q[0]); }
    for (let y = Y0 + 1; y < Y1 - 1; y++) for (let x = X0 + 1; x < X1 - 1; x++) if (L(x, y) && (!L(x, y + 1) || !L(x, y - 1) || !L(x + 1, y) || !L(x - 1, y))) put(x, y, A.shore);
    rp.forEach(q => rc(Math.round(q[0]) - 3, Math.round(q[1]) - 3, 7, 7, A.road[0])); rp.forEach(q => rc(Math.round(q[0]) - 2, Math.round(q[1]) - 2, 5, 5, A.road[1]));
    for (let i = 0; i < rp.length; i += 6) put(Math.round(rp[i][0]), Math.round(rp[i][1]), A.road[2]);
    if (A.sparkle) for (let i = 0; i < rp.length; i += 4) put(Math.round(rp[i][0]), Math.round(rp[i][1]), A.sparkle);
    const items = [];
    for (let i = 0, n = Wi * WH / 57600 * 340; i < n; i++) {
      const x = Math.floor(R() * Wi), y = Math.floor(R() * WH); if (!L(x, y) || !L(x, y + 3) || m8[ix(x, y)] || y < 14) continue;
      if (Z.some(z => Math.hypot(z.x - x, z.y - y) < 17) || items.some(q => Math.abs(q[1] - x) < 4 && Math.abs(q[0] - y) < 3)) continue; items.push([y, x, zid[ix(x, y)]]);
    }
    const marks = Z.map((z, i) => [z.y + 5, z.x, i]);
    [...items.map(a => [...a, 0]), ...marks.map(a => [...a, 1])].sort((a, b) => a[0] - b[0]).forEach(([y, x, zi, mk]) => {
      const t = Z[zi].type;
      if (mk) (zi === Z.length - 1 ? A.gateMark(p, x, y) : A.mark[t](p, x, y)); else A.land[t](p, x, y, R);
    });
    if (S.theme === "evergreen") for (let i = 0; i < Wi * WH / 360; i++) { const x = Math.floor(R() * Wi), y = Math.floor(R() * WH); if (L(x, y) && !m8[ix(x, y)] && Z[zid[ix(x, y)]].type < 2) put(x, y, A.flowers[Math.floor(R() * 3)]); }
    return remember(k, { canvas: P.canvas(), W: Wi, Z });
  }

  /* ───── zone interior: trail order, trail painting ───── */
  function trail(c) {
    const R = S.rm, ids = new Set(c.t.map(t => t.id));
    const placed = R.n.filter(n => ids.has(n.id)).sort((a, b) => a.x - b.x || a.y - b.y).map(n => n.id);
    const order = [...placed, ...c.t.map(t => t.id).filter(id => !placed.includes(id))].map(id => c.t.find(t => t.id === id));
    const stops = order.map((t, i) => ({ t, i, x: 34 + i * ZS, y: 104 + Math.round(Math.sin(i * 1.15 + .6) * 36) }));
    const N = order.length, end = { x: 34 + N * ZS, y: 104 + Math.round(Math.sin(N * 1.15 + .6) * 36) };
    const idx = new Map(order.map((t, i) => [t.id, i])), forks = R.e.filter(e => idx.has(e[0]) && idx.has(e[1]) && Math.abs(idx.get(e[0]) - idx.get(e[1])) !== 1).map(e => [idx.get(e[0]), idx.get(e[1])]);
    return { order, stops, end, forks, W: Math.max(320, end.x + 110), N };
  }
  function paintZone(c) {
    const A = art(), T = trail(c), type = c.z % 4, Wi = T.W, k = ["z", S.theme, c.id, type, T.N, T.forks.join(";")].join("|");
    if (cache.has(k)) return { ...cache.get(k), T };   /* T (task order, task objects) is always fresh; only the bitmap is cached */
    const W = Wi + 2 * PAD, H = WH + 2 * PAD, P = Painter(W, H, hash(c.id), PAD), p = props(P), { rc, put, R } = P, q = A.ground[type], ix = (x, y) => (y + PAD) * W + x + PAD;
    const pts = [[T.stops.length ? T.stops[0].x - 26 : T.end.x - 26, (T.stops.length ? T.stops[0].y : T.end.y) + 12], ...T.stops.map(s => [s.x, s.y]), [T.end.x, T.end.y], [T.end.x + 44, T.end.y - 14]];
    const main = samp(pts), br = T.forks.map(([a, b]) => samp([[T.stops[a].x, T.stops[a].y], [(T.stops[a].x + T.stops[b].x) / 2, Math.max(T.stops[a].y, T.stops[b].y) + 34], [T.stops[b].x, T.stops[b].y]]));
    const m8 = new Uint8Array(W * H); stamp(m8, W, H, main, 8); br.forEach(b => stamp(m8, W, H, b, 7));
    const X0 = -PAD, X1 = Wi + PAD, Y0 = -PAD, Y1 = WH + PAD;
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const n = noise(x * 1.1, y * 1.1), d = (x + y) % 2, e = (x * 7 + y * 13) % 11; put(x, y, n + d * .25 > .6 ? q[2] : (n < -.55 && d) || (e === 0 && n < 0) ? q[1] : q[0]); }
    const clear = (x, y, r) => T.stops.every(s => Math.hypot(s.x - x, s.y - y) > r) && Math.hypot(T.end.x - x, T.end.y - y) > r && Math.hypot(T.end.x + 36 - x, T.end.y - 14 - y) > r + 6;
    if (A.pond.includes(type)) for (let tries = 0, n = 0; tries < 40 && n < 2 + (Wi > 600); tries++) {
      const cx = 20 + Math.floor(R() * (Wi - 40)), cy = 130 + Math.floor(R() * 40), rx = 10 + Math.floor(R() * 5), ry = 5 + Math.floor(R() * 3);
      if (cy + ry > WH - 2 || m8[ix(cx, cy)] || !clear(cx, cy, 26)) continue; n++;
      for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const e = x * x / (rx * rx) + y * y / (ry * ry); if (e <= 1) { const pc = A.pondCol || [A.shore, A.water[1], A.water[2]]; put(cx + x, cy + y, e > .8 ? pc[0] : (Math.sin(x * 1.2 + y * 2) > .8 ? pc[2] : pc[1])); } }
    }
    const trailPx = pts => { pts.forEach(s => rc(Math.round(s[0]) - 3, Math.round(s[1]) - 3, 7, 7, A.road[0])); pts.forEach(s => rc(Math.round(s[0]) - 2, Math.round(s[1]) - 2, 5, 5, A.road[1])); for (let i = 0; i < pts.length; i += 6) put(Math.round(pts[i][0]), Math.round(pts[i][1]), A.road[2]); if (A.sparkle) for (let i = 0; i < pts.length; i += 4) put(Math.round(pts[i][0]), Math.round(pts[i][1]), A.sparkle); };
    trailPx(main); br.forEach(b => { b.forEach(s => rc(Math.round(s[0]) - 2, Math.round(s[1]) - 2, 5, 5, A.road[0])); b.forEach(s => rc(Math.round(s[0]) - 1, Math.round(s[1]) - 1, 3, 3, A.road[1])); });
    const items = [];
    for (let i = 0, n = W * H / 57600 * 520; i < n; i++) {
      const x = Math.floor(R() * W) - PAD, y = Math.floor(R() * H) - PAD; if (m8[ix(x, y)] || y < 14 - PAD || !clear(x, y, 18) || items.some(o => Math.abs(o[1] - x) < 4 && Math.abs(o[0] - y) < 3)) continue; items.push([y, x]);
    }
    items.sort((a, b) => a[0] - b[0]).forEach(([y, x]) => (R() < .82 ? A.land[type] : A.land[3])(p, x, y, R));
    remember(k, { canvas: P.canvas(), W: Wi });
    return { ...cache.get(k), T };
  }

  /* ───── DOM ───── */
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const at = (e, x, y, sc) => { e.style.left = x * sc + "px"; e.style.top = y * sc + "px"; return e; };
  const LOCK = ["..####..", ".#....#.", ".#....#.", "########", "###..###", "###..###", "###..###", "########"];
  const lockSvg = () => { let d = ""; LOCK.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === "#") d += `M${x} ${y}h1v1h-1z`; })); return `<svg viewBox="0 0 8 8" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`; };
    /* one mini-boss per course; HP = tasks left / total tasks; a finished task only flashes it */
  const mini = (c, size) => { const a = MINI.assign(c.z); return MINI.html(S.theme, a.i, size, size, a.v); };
  const miniBox = (c, cls, size) => {
    const n = c.t.length, dead = n > 0 && cleared(c), left = n ? 1 - done(c) / n : 1, a = MINI.assign(c.z), nm = MINI.name(S.theme, a.i);
    const b = el("div", `${cls} ${dead ? "dead" : n ? "" : "idle"}`, `<span class="wmt">${esc(nm)} · ${dead ? "DEFEATED" : n ? `HP ${n - done(c)}/${n}` : "no quests"}</span>${mini(c, size)}<span class="wmhp"><i style="width:${left * 100}%"></i></span>`);
    b.dataset.mini = nm; b.dataset.v = a.v; b.dataset.left = Math.round(left * 100); return b;
  };
  const status = c => cleared(c) ? "done" : (done(c) || c.t.some(t => t.s === 1)) ? "prog" : "open";
  const STL = { done: "CLEARED", prog: "IN PROGRESS", open: "OPEN" };
  const heroTo = (box, k, pos, sc) => {                       // hero stands at pos; walks there from where it last stood
    const h = el("div", "whero"); h.innerHTML = CH.hero(S.char); h.style.width = sc * 20 + "px"; h.style.height = sc * 24 + "px";
    const prev = WS.hp[k] || pos; at(h, prev.x, prev.y, sc); box.appendChild(h);
    requestAnimationFrame(() => requestAnimationFrame(() => at(h, pos.x, pos.y, sc))); WS.hp[k] = pos; return h;
  };

  const sceneBox = (scene, stage, Wi, sc) => { scene.style.width = (Wi + 2 * PAD) * sc + "px"; scene.style.height = (WH + 2 * PAD) * sc + "px"; stage.style.cssText = `position:absolute;left:${PAD * sc}px;top:${PAD * sc}px;width:${Wi * sc}px;height:${WH * sc}px`; };
  /* camera: the whole world fits by default; wheel zooms, drag pans; never zoom out past the painted margin, so no empty space shows */
  function view(host, scene, Wi, id, focus, trailMode) {
    const hw = host.clientWidth, hh = host.clientHeight, sw = (Wi + 2 * PAD) * SC, sh = (WH + 2 * PAD) * SC;
    const kmin = Math.max(hw / sw, hh / sh), kmax = 2, fitK = Math.max(kmin, Math.min(hw / (Wi * SC) * FIT_MARGIN, hh / (WH * SC) * FIT_MARGIN, kmax));
    const V = WS.v && WS.v.id === id ? WS.v : (WS.v = { id, user: false });
    const clamp = () => { V.k = Math.max(kmin, Math.min(kmax, V.k)); V.tx = Math.min(0, Math.max(hw - sw * V.k, V.tx)); V.ty = Math.min(0, Math.max(hh - sh * V.k, V.ty)); };
    const apply = () => { clamp(); scene.style.transform = `translate(${V.tx}px,${V.ty}px) scale(${V.k})`; };
    const centerOn = (x, y) => { V.tx = hw / 2 - (x + PAD) * SC * V.k; V.ty = hh / 2 - (y + PAD) * SC * V.k; };
    const fit = () => { V.k = fitK; centerOn(Wi / 2, WH / 2); V.user = false; apply(); };
    /* a trail too long to read at fit opens at 0.75 around the hero */
    if (V.k == null || !(V.user || WS.edit)) {   /* in edit mode the camera stays put between edits */ V.k = trailMode ? Math.max(fitK, .75) : fitK; centerOn(trailMode ? focus.x : Wi / 2, trailMode ? focus.y : WH / 2); }
    apply(); WS.cam = { host, apply, fit, V, kmin, kmax, clamp };
    host.addEventListener("scroll", () => { host.scrollLeft = 0; host.scrollTop = 0; });
    host.addEventListener("focusin", e => {                 // keyboard focus pans the camera so the focused landmark is always on screen
      const r = e.target.getBoundingClientRect(), h = host.getBoundingClientRect(), m = 24; let dx = 0, dy = 0;
      if (r.left < h.left + m) dx = h.left + m - r.left; else if (r.right > h.right - m) dx = h.right - m - r.right;
      if (r.top < h.top + m) dy = h.top + m - r.top; else if (r.bottom > h.bottom - m) dy = h.bottom - m - r.bottom;
      if (dx || dy) { V.tx += dx; V.ty += dy; V.user = true; apply(); } });
  }
  function mapView(host, sc) {
    const w = paintWorld(), scene = el("div", "wsc"), stage = el("div", "wstage"), cv = clone(w.canvas); cv.className = "wbg";
    sceneBox(scene, stage, w.W, sc); scene.appendChild(cv); scene.appendChild(stage); WS.geoW = w.W; scene.classList.toggle("edit", WS.edit);
    if (WS.edit) { const usedZ = new Set(S.c.map(c => c.z)); for (let i = 0; i < gateSlot(); i++) if (!usedZ.has(i)) { const q = slotXY(i), b = el("button", "wplot", "+"); b.dataset.w = "plot"; b.dataset.slot = i; b.setAttribute("aria-label", "Add a course here"); b.style.cssText = `left:${(q.x - ZR) * sc}px;top:${(q.y - ZR) * sc}px;width:${ZR * 2 * sc}px;height:${ZR * 2 * sc}px`; stage.appendChild(b); } }
    S.c.forEach(c => {
      const pos = slotXY(c.z), A = art(), st = status(c), n = c.t.length, od = overdue(c), nm = A.names[c.z % 4];
      const hit = el("button", "wz " + st); hit.dataset.w = "enter"; hit.dataset.z = c.id; hit.dataset.slot = c.z; if (WS.edit && WS.zsel === c.id) hit.classList.add("sel"); hit.setAttribute("aria-label", `Enter ${c.n}`);
      hit.style.cssText = `left:${(pos.x - ZR) * sc}px;top:${(pos.y - ZR - 14) * sc}px;width:${ZR * 2 * sc}px;height:${(ZR * 2 + 4) * sc}px`; stage.appendChild(hit);
      const pl = el("button", "wplate " + st, `<b>${esc(c.n)}</b><em>${nm}</em><span class="wpb"><i style="width:${n ? done(c) / n * 100 : 100}%"></i></span><em>${done(c)}/${n} · ${STL[st]}${od ? ` · <u class="odt">${od} overdue</u>` : ""}</em>`);
      const mb = miniBox(c, "wmb", 22 * sc); mb.style.width = 22 * sc + "px"; at(mb, pos.x + 6, pos.y - 38, sc); stage.appendChild(mb); WS.dn[c.id] = done(c);
      pl.dataset.w = "enter"; pl.dataset.z = c.id; pl.style.setProperty("--cc", `var(--${PC[c.k]})`); at(pl, pos.x, pos.y + ZR - 4, sc); stage.appendChild(pl);
    });
    const g = w.Z[w.Z.length - 1], gs = !allCleared() ? "locked" : S.final.defeated ? "defeated" : "ready";   // a new task re-locks the gate; the defeat itself is permanent
    if (gs === "locked") { const v = el("div", "wveil"); v.style.cssText = `left:${(g.x - 38) * sc}px;top:${(g.y - 56) * sc}px;width:${76 * sc}px;height:${84 * sc}px`; stage.appendChild(v); }
    const boss = el("div", "wboss " + gs, BOSS.html(S.theme, 26 * sc, 28 * sc)); at(boss, g.x + 18, g.y + 8, sc); stage.appendChild(boss);
    if (gs === "locked") { const lk = el("span", "wlock", lockSvg()); lk.style.width = lk.style.height = 7 * sc + "px"; at(lk, g.x + 27, g.y - 4, sc); stage.appendChild(lk); }
    const gp = el("button", "wplate gate " + gs, `<em class="rd">${ico("boss", "ib s")}FINAL BOSS</em><b>${BOSS.name(S.theme)}</b><em>${gs === "locked" ? ico("lock", "ib s") + (S.final.defeated ? "DEFEATED · sealed again until every zone is cleared" : slain() ? "REVIVED · clear every zone" : "SEALED · clear every zone") : gs === "ready" ? (slain() ? "REVIVED · click to fight again" : "READY · click to fight") : "DEFEATED · click to replay"}</em>`);
    gp.dataset.w = "gate"; if (gs === "locked") gp.setAttribute("aria-disabled", "true"); at(gp, g.x, g.y + 30, sc); stage.appendChild(gp);
    const here = S.c.find(c => c.id === S.lz) || S.c[0], hp = slotXY(here.z);
    heroTo(stage, "map", { x: hp.x - 12, y: hp.y + 14 }, sc).style.transform = "translate(-50%,-100%)";
    host.appendChild(scene); view(host, scene, w.W, "map", { x: hp.x - 12, y: hp.y + 14 }, false);
  }

  const KIND = [["camp", "EASY · rest point"], ["tower", "MEDIUM · watchtower"], ["skull", "HARD · skull gate"]];
  const TORCH = { od: "#ff4d6d", tdy: "#ffb020", up: "#2ee6ff" };   // torch colour per due state: used by the map and by the key
  function zoneView(host, sc, c) {
    const z = paintZone(c), T = z.T, scene = el("div", "wsc"), stage = el("div", "wstage"), cv = clone(z.canvas); cv.className = "wbg";
    sceneBox(scene, stage, z.W, sc); scene.appendChild(cv); scene.appendChild(stage); WS.geoW = z.W; WS.pos = {}; scene.classList.toggle("edit", WS.edit);
    const stop = (s) => {
      WS.pos[s.t.id] = { x: s.x, y: s.y };
      const t = s.t, d = t.s === 2, open = isOpen({ id: t.id }), st = d ? "done" : t.s === 1 ? "prog" : open ? "open" : "lock", kind = d ? "flag" : KIND[t.d][0], di = dueInfo(t);
      const box = el("div", "wst " + st + (WS.sel === t.id ? " sel" : "")); box.dataset.id = t.id; box.style.cssText = `left:${(s.x - 22) * sc}px;top:${(s.y - 44) * sc}px;width:${44 * sc}px;height:${48 * sc}px`;
      if (di && di.c === "od") { const f = el("i", "wfog"); f.style.cssText = `left:${-10 * sc}px;top:${6 * sc}px;width:${64 * sc}px;height:${44 * sc}px`; box.appendChild(f); }
      const cvs = clone(sprite(kind)); cvs.className = "wsp"; box.appendChild(cvs);
      if (t.p > 0 && !d) { const b = el("i", "wban p" + t.p); b.style.cssText = `--u:${sc}px;left:${33 * sc}px;top:${(t.p === 2 ? 8 : 14) * sc}px`; box.appendChild(b); }
      if (t.due && !d) { const tc = clone(sprite("torch", di.c === "od" ? TORCH.od : di.c === "tdy" ? TORCH.tdy : TORCH.up)); tc.className = "wsp wtorch"; tc.style.cssText = `left:${-14 * sc}px;top:${2 * sc}px`; box.appendChild(tc); }
      const btn = el("button", "wsb"); btn.dataset.w = "sel"; btn.dataset.id = t.id; btn.setAttribute("aria-label", t.x); box.appendChild(btn);
      if (WS.edit) { const lk = el("button", "wlk"); lk.dataset.id = t.id; lk.title = "Drag onto another landmark: this one must be done first"; lk.setAttribute("aria-label", "Link prerequisite from " + t.x); lk.style.cssText = `left:${33 * sc}px;top:${2 * sc}px;width:${8 * sc}px;height:${8 * sc}px`; box.appendChild(lk); }
      stage.appendChild(box);
      const pl = el("div", "wplate sm " + st, `<b>${esc(t.x.length > 24 ? t.x.slice(0, 23) + "…" : t.x)}</b><em>${d ? `+${XP[t.d]} XP earned` : st === "lock" ? ico("lock", "ib s") + "locked · needs a prerequisite" : `${di ? di.l + " · " : ""}+${XP[t.d]} XP`}</em>`);
      at(pl, s.x, s.y + 6, sc); stage.appendChild(pl); return st;
    };
    const sts = T.stops.map(stop);
    if (WS.edit) {                                           // prerequisite links, click one to remove it
      const P = id => WS.pos[id], paths = S.rm.e.filter(e => P(e[0]) && P(e[1])).map(([a, b]) => { const A = P(a), B = P(b), x1 = A.x + 6, y1 = A.y - 22, x2 = B.x - 6, y2 = B.y - 22, my = Math.min(y1, y2) - 30, d = `M${x1} ${y1} C${x1 + 24} ${my},${x2 - 24} ${my},${x2} ${y2}`; return `<g class="we"><path class="wedge" d="${d}"/><path class="wedge-hit" d="${d}" data-w="edel" data-a="${a}" data-b="${b}"><title>Remove this prerequisite</title></path></g>`; }).join("");
      stage.insertAdjacentHTML("beforeend", `<svg class="wedges" viewBox="0 0 ${z.W} ${WH}" style="width:${z.W * sc}px;height:${WH * sc}px"><defs><marker id="wa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>${paths}<line class="rb" x1="0" y1="0" x2="0" y2="0" hidden/></svg>`);
    }
    const all = cleared(c), hit = WS.dn[c.id] != null && done(c) > WS.dn[c.id]; WS.dn[c.id] = done(c);
    const mb = miniBox(c, "wmini" + (hit ? " hit" : ""), 44 * sc); mb.style.cssText = `left:${(T.end.x + 14) * sc}px;top:${(T.end.y - 40) * sc}px;width:${44 * sc}px`; stage.appendChild(mb);
    const ch = el("div", "wst chest " + (all ? "done" : "lock")); ch.style.cssText = `left:${(T.end.x - 22) * sc}px;top:${(T.end.y - 44) * sc}px;width:${44 * sc}px;height:${48 * sc}px`;
    const cc = clone(sprite(all ? "chestOpen" : "chest")); cc.className = "wsp"; ch.appendChild(cc); stage.appendChild(ch);
    const cp = el("div", "wplate sm " + (all ? "done" : "lock"), `<b>${all ? "ZONE CLEARED" : "Reward chest"}</b><em>${all ? "mini-boss defeated" : "finish every quest here"}</em>`); at(cp, T.end.x, T.end.y + 6, sc); stage.appendChild(cp);
    const cur = T.stops.find((s, i) => sts[i] === "open" || sts[i] === "prog") || T.stops.find((s, i) => sts[i] !== "done"), hp = cur ? { x: cur.x - 14, y: cur.y + 12 } : { x: T.end.x - 16, y: T.end.y + 12 };
    heroTo(stage, "z" + c.id, hp, sc).style.transform = "translate(-50%,-100%)";
    host.appendChild(scene); view(host, scene, z.W, "z" + c.id, hp, true);
  }

  /* side panel: the selected task (zone) or the selected course (world, edit mode) */
  const dueTxt = t => { const d = dueInfo(t); return d ? d.l : "none"; };
  function panel(c) {
    const p = $("wpn"); if (!p) return; const t = WS.sel && c.t.find(x => x.id === WS.sel);
    if (!t) { p.hidden = true; return; }
    const di = dueInfo(t), needs = S.rm.e.filter(e => e[1] === t.id).map(e => TK(e[0])).filter(Boolean), pend = needs.filter(k => k.s !== 2);
    p.hidden = false;
    if (WS.edit) {
      const opts = c.t.filter(k => k.id !== t.id && !needs.some(n => n.id === k.id) && !reach(t.id, k.id)).map(k => `<option value="${k.id}">${esc(k.x.slice(0, 40))}</option>`).join("");
      p.innerHTML = `<h4>${esc(t.x)}</h4><div class="wbt"><button data-w="trn" data-id="${t.id}">${ico("edit", "ib")}Rename</button><button data-w="tp" data-id="${t.id}">Priority: ${PN[t.p]}</button><button data-w="td" data-id="${t.id}">${DN[t.d]} · +${XP[t.d]} XP</button><button data-w="tdue" data-id="${t.id}">Due: ${dueTxt(t)}</button></div>`
        + `<p class="mu sm">Needs first:</p><div class="wchips">${needs.map(k => `<span class="wchip">${esc(k.x.slice(0, 24))}<button data-w="unlink" data-a="${k.id}" data-b="${t.id}" aria-label="Remove prerequisite ${esc(k.x)}">${ico("x", "ib o")}</button></span>`).join("") || '<span class="mu sm">nothing, open from the start</span>'}</div>`
        + (opts ? `<select data-wsel="pre" data-id="${t.id}" aria-label="Add a prerequisite"><option value="">+ Add prerequisite…</option>${opts}</select>` : "")
        + `<div class="wbt"><button class="r" data-w="tdel" data-id="${t.id}">Delete task</button><button data-w="close" aria-label="Close">${ico("x", "ib o")}</button></div>`;
      return;
    }
    p.innerHTML = `<h4>${esc(t.x)}</h4><p><span class="pr p${t.p}">${PN[t.p]}</span> <span class="df d${t.d}">${DN[t.d]}</span> +${XP[t.d]} XP${di ? ` · <b class="${di.c === "od" ? "odt" : ""}">${di.l}</b>` : ""}</p>`
      + (t.s !== 2 && pend.length ? `<p class="mu sm">Needs first: ${pend.map(k => esc(k.x)).join(", ")}</p>` : "")
      + `<div class="wbt">${t.s === 2 ? `<button data-a="nd" data-id="${t.id}">Undo</button>` : `${t.s === 0 ? `<button data-w="start" data-id="${t.id}">Start</button>` : ""}<button class="g" data-a="nd" data-id="${t.id}">${ico("done", "ib")}Done</button>`}<button data-w="focus" data-id="${t.id}" title="Start a focus sprint on this task">${ico("focus", "ib")}Focus</button><button data-go="${c.id}">Board</button><button data-w="close" aria-label="Close">${ico("x", "ib o")}</button></div>`;
  }
  function panelMap() {
    const p = $("wpn"); if (!p) return; const c = WS.edit && S.c.find(x => x.id === WS.zsel);
    if (!c) { p.hidden = true; return; }
    p.hidden = false;
    p.innerHTML = `<h4>${esc(c.n)}</h4><p class="mu sm">${art().names[c.z % 4]} · plot ${c.z + 1} · boss ${MINI.name(S.theme, MINI.assign(c.z).i)}</p><p class="mu sm">Drag the zone onto another plot to swap places. Terrain and boss belong to the plot, so they follow.</p>`
      + `<div class="wbt"><button class="g" data-w="goin" data-z="${c.id}">Enter</button><button data-w="crn">${ico("edit", "ib")}Rename</button><button data-w="cmv" data-d="-1" aria-label="Swap with the previous zone">◀</button><button data-w="cmv" data-d="1" aria-label="Swap with the next zone">▶</button><button class="r" data-w="cdel">Delete</button><button data-w="zclose" aria-label="Close">${ico("x", "ib o")}</button></div>`;
  }

  /* prerequisite + order helpers (S.rm stays the save format: nodes {id,x,y}, edges [from,to]) */
  const reach = (a, b) => { const st = [a], v = new Set(); while (st.length) { const x = st.pop(); if (x === b) return true; if (v.has(x)) continue; v.add(x); S.rm.e.forEach(e => e[0] === x && st.push(e[1])); } return false; };
  const link = (a, b) => { if (a === b || !TK(a) || !TK(b) || S.rm.e.some(e => e[0] === a && e[1] === b) || reach(b, a)) return false; S.rm.e.push([a, b]); return true; };
  const setOrder = ids => ids.forEach((id, i) => { let n = S.rm.n.find(n => n.id === id); if (!n) S.rm.n.push(n = { id, x: 0, y: 0 }); n.x = i * 300; n.y = 0; });
  const order = c => trail(c).order.map(t => t.id);

  /* ───── public ───── */
  const valid = () => { if (WS.z && !S.c.some(c => c.id === WS.z)) { WS.z = null; WS.sel = null; } };
  function shell() {
    valid(); const l = lvl(), c = S.c.find(x => x.id === WS.z), A = art();
    return `<div class="questw"><div class="dh"><div class="dl">${c ? `<button data-w="back">◂ World</button><h2>${esc(c.n)}</h2><span class="mu sm">${A.names[c.z % 4]} · ${done(c)}/${c.t.length} quests · boss: ${MINI.name(S.theme, MINI.assign(c.z).i)}</span><button data-w="fit">Fit</button>${WS.edit ? `<button data-w="chain" title="Make each task need the one before it">Chain in order</button><button data-w="unchain">Clear links</button>` : ""}<button class="g" data-w="add">${ico("add", "ib")}Task</button><button data-w="edit" class="${WS.edit ? "g" : ""}">${WS.edit ? ico("done", "ib") + "Done editing" : ico("edit", "ib") + "Edit"}</button>` : `<h2>Quest Map</h2><span class="mu sm">${WS.edit ? "Edit mode" : "Every zone is a course · click one to enter · wheel zooms, drag pans"}</span><button data-w="fit">Fit</button>${WS.edit ? `<button class="g" data-w="cnew">${ico("add", "ib")}Course</button>` : ""}<button data-w="edit" class="${WS.edit ? "g" : ""}">${WS.edit ? ico("done", "ib") + "Done editing" : ico("edit", "ib") + "Edit"}</button>`}</div><div class="card2 pc">${pt(S.char, "s2")}<div><div class="rk">${rank(l)}${slain() ? " · " + TITLE : ""}</div><div>LVL ${l} · ${S.xp} XP</div><div class="xb"><i style="width:${S.xp % 100}%"></i></div></div><div class="st">${ico("fire", "fl")} ${streak()}<small>day streak</small></div></div></div><div class="wvw">${WS.rv && !c ? `<div class="wrev" role="status"><b>${ico("boss", "ib s")}BOSS REVIVED</b><span>${BOSS.name(S.theme)} stirs again. Clear every zone to face it.</span><button data-w="rvx" aria-label="Dismiss">${ico("x", "ib o")}</button></div>` : ""}${WS.edit ? `<div class="wleg edit">${c ? "Drag a landmark to reorder · drag its ◆ onto another to make a prerequisite · click a link to remove it" : "Click a zone to rename or delete it · drag one onto another plot to swap places · click a dashed plot to add a course"}</div>` : ""}<div class="wv" id="wv" tabindex="0"></div><aside id="wpn" class="card2" hidden></aside></div></div>`;
  }
  /* ───── map key: a parchment panel in the corner. Every entry comes from the tables the map itself draws from (KIND, STL, TORCH, GATE) ───── */
  const GATE = { locked: ["lock", "SEALED · clear every zone"], ready: ["boss", "READY · click to fight"], defeated: ["done", "DEFEATED · click to replay"] };
  const ZICO = { done: "done", prog: "focus", open: "quest" };
  const keyItems = c => c ? [
    { s: "flag", l: "DONE · flag" }, ...KIND.map(([s, l]) => ({ s, l })), { s: "chest", l: "REWARD · chest" },
    { i: "lock", l: "LOCKED · needs a prerequisite" },
    { s: "torch", x: TORCH.od, l: "OVERDUE · red torch" }, { s: "torch", x: TORCH.tdy, l: "DUE TODAY · amber torch" }, { s: "torch", x: TORCH.up, l: "DUE LATER · blue torch" }
  ] : [
    ...Object.keys(STL).map(k => ({ i: ZICO[k], l: "ZONE " + STL[k] })),
    ...Object.entries(GATE).map(([k, [i, l]]) => ({ i, l: "FINAL BOSS · " + l }))
  ];
  const crop = cv => {                                        // trim a sprite to its painted pixels and give it a whole-number scale
    const w = cv.width, h = cv.height, d = cv.getContext("2d").getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return cv;
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, n = document.createElement("canvas"), k = Math.max(1, Math.floor(28 / Math.max(cw, ch)));
    n.width = cw; n.height = ch; n.getContext("2d").drawImage(cv, x0, y0, cw, ch, 0, 0, cw, ch); n.className = "wkc"; n.style.width = cw * k + "px"; n.style.height = ch * k + "px"; return n;
  };
  function mountKey(c) {
    const wrap = $("wv") && $("wv").parentNode; if (!wrap) return;
    wrap.querySelectorAll(".wkey").forEach(k => k.remove());   // post() also runs on window resize: never stack a second key on the first
    const box = el("div", "wkey" + (WS.lg ? " min" : "")), head = el("div", "wkh"), btn = el("button", "wkb", ico("compass", "ib o")), grid = el("div", "wkg");
    btn.type = "button"; btn.dataset.w = "lg"; btn.setAttribute("aria-expanded", String(!WS.lg)); btn.setAttribute("aria-label", WS.lg ? "Show map key" : "Hide map key"); btn.title = WS.lg ? "Show map key" : "Hide map key";
    head.appendChild(btn); head.appendChild(el("span", "wkt", "MAP KEY")); box.appendChild(head);
    grid.setAttribute("role", "list"); grid.setAttribute("aria-label", "Map key");
    keyItems(c).forEach(it => {
      const cell = el("span", "wki"); cell.tabIndex = 0; cell.setAttribute("role", "img"); cell.setAttribute("aria-label", it.l); cell.dataset.tip = it.l;
      if (it.i) cell.innerHTML = ico(it.i); else cell.appendChild(crop(clone(sprite(it.s, it.x))));
      grid.appendChild(cell);
    });
    box.appendChild(grid); wrap.appendChild(box);
  }
  function post() {
    const host = $("wv"); if (!host) return; valid(); host.textContent = "";
    if (!S.c.length) { host.innerHTML = `<div class="wempty card2"><h3>No zones yet</h3><p>Every course becomes a zone on the map. Add your first course to start exploring.</p><button class="g big" data-a="addc">${ico("add", "ib")}Add course</button></div>`; return; }
    const sc = SC, c = S.c.find(x => x.id === WS.z);
    if (c) { zoneView(host, sc, c); panel(c); } else { mapView(host, sc); panelMap(); }
    if (!WS.edit) mountKey(c);
  }
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-w]"); if (!b || V !== "quest") return; const a = b.dataset.w, c = S.c.find(x => x.id === WS.z);
    const tid = b.dataset.id, tk = tid && TK(tid), zc = S.c.find(x => x.id === WS.zsel);
    if (a === "enter") { if (WS.edit) { WS.zsel = b.dataset.z; render(); } else { WS.z = b.dataset.z; WS.sel = null; S.lz = WS.z; save(); render(); } }
    else if (a === "goin") { WS.z = b.dataset.z; WS.sel = null; WS.zsel = null; S.lz = WS.z; save(); render(); }
    else if (a === "lg") { WS.lg = !WS.lg; const k = b.closest(".wkey"); if (k) { k.classList.toggle("min", WS.lg); b.setAttribute("aria-expanded", String(!WS.lg)); b.setAttribute("aria-label", WS.lg ? "Show map key" : "Hide map key"); b.title = b.getAttribute("aria-label"); } }
    else if (a === "rvx") { WS.rv = false; render(); }
    else if (a === "edit") { WS.edit = !WS.edit; WS.sel = null; WS.zsel = null; render(); }
    else if (a === "zclose") { WS.zsel = null; render(); }
    else if (a === "cnew") { const v = await ask("New course name", ""); if (v) { const n = mkCourse(v); WS.zsel = n.id; S.lz = n.id; go(); } }
    else if (a === "plot") { const v = await ask("New course name", ""); if (v) { const n = mkCourse(v); n.z = +b.dataset.slot; WS.zsel = n.id; S.lz = n.id; go(); } }
    else if (a === "crn" && zc) { const v = await ask("Rename course", zc.n); if (v) { zc.n = v; go(); } }
    else if (a === "cdel" && zc) { if (await yes(`Delete "${zc.n}" and its ${zc.t.length} task(s)?`)) { zc.t.forEach(t => unplace(t.id)); S.c.splice(S.c.indexOf(zc), 1); if (S.lz === zc.id) S.lz = null; WS.zsel = null; go(); } }
    else if (a === "cmv" && zc) { const by = S.c.slice().sort((x, y) => x.z - y.z), i = by.indexOf(zc), o = by[i + +b.dataset.d]; if (o) { [zc.z, o.z] = [o.z, zc.z]; go(); } }
    else if (a === "trn" && tk) { const v = await ask("Rename task", tk.x); if (v) { tk.x = v.slice(0, 200); go(); } }
    else if (a === "tp" && tk) { tk.p = (tk.p + 1) % 3; go(); }
    else if (a === "td" && tk) { tk.d = (tk.d + 1) % 3; go(); }
    else if (a === "tdue" && tk) openDue("task", tid);
    else if (a === "tdel" && tk) { if (await yes(`Delete "${tk.x}"?`)) { unplace(tid); const f = find(tid); f[0].t.splice(f[1], 1); WS.sel = null; go(); } }
    else if (a === "unlink") { S.rm.e = S.rm.e.filter(e => !(e[0] === b.dataset.a && e[1] === b.dataset.b)); go(); }
    else if (a === "edel") { S.rm.e = S.rm.e.filter(e => !(e[0] === b.dataset.a && e[1] === b.dataset.b)); go(); }
    else if (a === "chain" && c) { const o = order(c); setOrder(o); o.forEach((id, i) => i && link(o[i - 1], id)); go(); }
    else if (a === "unchain" && c) { const ids = new Set(c.t.map(t => t.id)); if (await yes("Remove every prerequisite link between this zone's tasks?")) { S.rm.e = S.rm.e.filter(e => !(ids.has(e[0]) && ids.has(e[1]))); go(); } }
    else if (a === "back") { WS.z = null; WS.sel = null; render(); }
    else if (a === "sel") { WS.sel = WS.sel === b.dataset.id ? null : b.dataset.id; render(); }
    else if (a === "close") { WS.sel = null; render(); }
    else if (a === "start") { const f = find(b.dataset.id); if (f) { f[0].t[f[1]].s = 1; go(); } }
    else if (a === "add" && c) { NT.c = c.id; openNT(); }
    else if (a === "fit" && WS.cam) WS.cam.fit();
    else if (a === "focus" && tk) FOCUS.open(tid);
    else if (a === "gate") { if (!allCleared()) toast("The gate is sealed. Clear every zone first."); else if (S.final.defeated) cutscene(true); else prompt(); }
  });
  document.addEventListener("change", e => { const sl = e.target.closest("[data-wsel]"); if (!sl || V !== "quest" || !sl.value) return; if (link(sl.value, sl.dataset.id)) go(); else toast("That link would create a loop."); });
  let rz = 0; window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (V === "quest") post(); }, 150); });
  /* camera input: wheel zoom about the cursor, drag to pan (a drag never counts as a click) */
  let drag = null, moved = false;
  document.addEventListener("wheel", e => { const h = e.target.closest("#wv"), C = WS.cam; if (!h || !C || C.host !== h) return; e.preventDefault();
    const r = h.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, V = C.V, k0 = V.k; V.k = k0 * Math.exp(-e.deltaY * .0015); C.clamp();
    const f = V.k / k0; V.tx = mx - (mx - V.tx) * f; V.ty = my - (my - V.ty) * f; V.user = true; C.apply(); }, { passive: false });
  document.addEventListener("mousedown", e => { const h = e.target.closest("#wv"); if (!h || e.button !== 0 || !WS.cam) return; drag = { h, x: e.clientX, y: e.clientY, tx: WS.cam.V.tx, ty: WS.cam.V.ty }; moved = false; });
  document.addEventListener("mousemove", e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!moved && Math.hypot(dx, dy) < 5) return; moved = true; drag.h.classList.add("grab"); const V = WS.cam.V; V.tx = drag.tx + dx; V.ty = drag.ty + dy; V.user = true; WS.cam.apply(); });
  document.addEventListener("mouseup", () => { if (drag) { drag.h.classList.remove("grab"); drag = null; } });
  document.addEventListener("mousedown", () => { moved = gmoved = false; }, true);   /* every new press starts clean */
  document.addEventListener("mouseup", () => setTimeout(() => { moved = gmoved = false; }, 0), true);   /* the click that follows a drag has fired by then */
  document.addEventListener("click", e => { if (moved || gmoved) { e.stopPropagation(); e.preventDefault(); moved = gmoved = false; } }, true);
  /* edit gestures: drag a landmark to reorder, drag its ◆ to link, drag a zone onto another plot to swap */
  let gs = null, gmoved = false;
  const toL = e => { const st = document.querySelector(".wstage"); if (!st || !WS.geoW) return { x: 0, y: 0 }; const r = st.getBoundingClientRect(), k = r.width / WS.geoW; return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }; };
  const under = (e, sel) => document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest && x.closest(sel)).find(Boolean);
  const wipe = () => { document.querySelectorAll(".wghost,.wins").forEach(x => x.remove()); document.querySelectorAll(".drop").forEach(x => x.classList.remove("drop")); const rb = document.querySelector(".rb"); if (rb) rb.setAttribute("hidden", ""); };
  document.addEventListener("mousedown", e => {
    if (!WS.edit || e.button !== 0 || V !== "quest" || !e.target.closest("#wv")) return;
    const lk = e.target.closest(".wlk"), sb = e.target.closest(".wsb"), wz = e.target.closest(".wz");
    if (lk) gs = { k: "link", id: lk.dataset.id }; else if (sb && WS.z) gs = { k: "stop", id: sb.dataset.id, x: e.clientX, y: e.clientY }; else if (wz && !WS.z) gs = { k: "zone", id: wz.dataset.z, x: e.clientX, y: e.clientY }; else return;
    gmoved = false; e.stopPropagation(); e.preventDefault();
  }, true);
  document.addEventListener("mousemove", e => {
    if (!gs) return;
    if (gs.k === "link") { gmoved = true; const A = WS.pos[gs.id], P = toL(e), rb = document.querySelector(".rb"); if (A && rb) { rb.removeAttribute("hidden"); rb.setAttribute("x1", A.x + 6); rb.setAttribute("y1", A.y - 22); rb.setAttribute("x2", P.x); rb.setAttribute("y2", P.y); } return; }
    if (!gmoved && Math.hypot(e.clientX - gs.x, e.clientY - gs.y) < 6) return; gmoved = true;
    if (gs.k === "stop") { const c = S.c.find(x => x.id === WS.z), n = c ? c.t.length : 0, i = Math.max(0, Math.min(n - 1, Math.round((toL(e).x - 34) / ZS))); let m = document.querySelector(".wins"); if (!m) { m = el("i", "wins"); document.querySelector(".wstage").appendChild(m); } m.style.cssText = `left:${(34 + i * ZS) * SC - 2}px;top:0;height:100%`; m.dataset.i = i; }
    else { let g = document.querySelector(".wghost"); if (!g) { const c = S.c.find(x => x.id === gs.id); g = el("div", "wghost", esc(c ? c.n : "")); document.body.appendChild(g); } g.style.left = e.clientX + 12 + "px"; g.style.top = e.clientY + 12 + "px"; document.querySelectorAll(".drop").forEach(x => x.classList.remove("drop")); const t = under(e, ".wz,.wplot"); if (t && t.dataset.z !== gs.id) t.classList.add("drop"); }
  });
  document.addEventListener("mouseup", e => {
    if (!gs) return; const g = gs; gs = null; const ins = document.querySelector(".wins"); const idx = ins ? +ins.dataset.i : null; wipe();
    if (g.k === "link") { const t = under(e, ".wst[data-id]"); if (t && t.dataset.id !== g.id) { if (link(g.id, t.dataset.id)) go(); else toast("That link already exists or would create a loop."); } return; }
    if (!gmoved) return;
    if (g.k === "stop") { const c = S.c.find(x => x.id === WS.z); if (!c || idx == null) return; const o = order(c), from = o.indexOf(g.id); if (from < 0 || from === idx) return; o.splice(from, 1); o.splice(idx, 0, g.id); setOrder(o); go(); }
    else if (g.k === "zone") { const me = S.c.find(x => x.id === g.id), t = under(e, ".wz,.wplot"); if (!me || !t) return; if (t.classList.contains("wplot")) { me.z = +t.dataset.slot; go(); } else { const other = S.c.find(x => x.id === t.dataset.z); if (other && other !== me) { [me.z, other.z] = [other.z, me.z]; go(); } } }
  });
  document.addEventListener("keydown", e => { if (V !== "quest" || !WS.cam || e.target.closest("input,textarea")) return; const C = WS.cam; if (e.key === "+" || e.key === "=") C.V.k *= 1.2; else if (e.key === "-") C.V.k /= 1.2; else if (e.key === "0") return C.fit(); else return; C.V.user = true; C.apply(); });

  /* ───── final boss: prompt + skippable cutscene (hero and boss sprites, canvas/CSS only, nothing new to draw) ───── */
  const BOSS_XP = 500, REMATCH_XP = 250, TITLE = "Boss Slayer";      /* first kill / every rematch after a revival */
  const slain = () => (S.final.kills || 0) > 0;
  const close = o => { o.remove(); };
  function prompt() {
    if (document.querySelector(".wmodal") || document.querySelector(".wcut")) return;
    const o = el("div", "wmodal"); o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true");
    o.innerHTML = `<div class="wm card2"><div class="wmbs">${BOSS.html(S.theme, 96, 104)}</div><h3>Every zone is cleared!</h3><p>Are you ready to fight the boss?</p><p class="mu sm">${BOSS.name(S.theme)} waits at the gate.</p><div class="wbt"><button class="g" data-cs="yes">YES</button><button data-cs="no">NO</button></div></div>`;
    document.body.appendChild(o); o.querySelector('[data-cs="yes"]').focus();
  }
  /* ───── cutscene arena: sky, far silhouettes and ground painted once per theme ───── */
  const ARENA = {
    evergreen: { sky: ["#245f8c", "#3f8fbc", "#7cc8e4", "#c4ecf4"], orb: [250, 34, 11, "#fff4c0", "#ffffff"], far: "#2f6a5a", mid: "#1f4e40" },
    neon: { sky: ["#05021a", "#12063a", "#3a0a6a", "#b028c8"], orb: [215, 62, 22, "#ffb020", "#ff3df2"], far: "#1c0c40", mid: "#0f0628", stars: 1, stripes: 1 },
    midnight: { sky: ["#040818", "#0a1640", "#14246a", "#2c4090"], orb: [64, 34, 12, "#f6f2d4", "#9ab4ff"], far: "#1c2c5c", mid: "#101c44", stars: 1 },
    journal: { sky: ["#1a0c1c", "#5a2438", "#c8643c", "#f4ac5c"], orb: [96, 82, 20, "#ffd890", "#ffb060"], far: "#703c3a", mid: "#4c2c2c" }
  };
  const HZ = 118;
  function arena() {
    const th = ARENA[S.theme] ? S.theme : "evergreen", k = "arena|" + th; if (cache.has(k)) return cache.get(k);
    const A = ART[th] || ART.evergreen, Z = ARENA[th], W = 320, H = 180, P = Painter(W, H, 77), p = props(P), { rc, put, R, disc } = P;
    for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) { const f = y / HZ * 4, b = Math.min(3, Math.floor(f)), r = f - b; put(x, y, b < 3 && ((r > .8 && (x + y) % 2 === 0) || (r > .93 && x % 2 === 0)) ? Z.sky[b + 1] : Z.sky[b]); }
    if (Z.stars) for (let i = 0; i < 80; i++) put(Math.floor(R() * W), Math.floor(R() * HZ * .75), i % 5 ? "#ffffff88" : "#ffffff");
    const [ox, oy, or, oc, oh] = Z.orb; disc(ox, oy, or + 8, oh + "1c"); disc(ox, oy, or + 4, oh + "3a"); disc(ox, oy, or, oc);
    if (Z.stripes) for (let y = oy; y < oy + or; y += 3) rc(ox - or, y, or * 2 + 1, 1, Z.sky[3]);
    if (th === "evergreen") { for (let x = 0; x < W; x++) { const h = Math.round(106 + Math.sin(x * .03) * 6 + Math.sin(x * .11) * 3); rc(x, h, 1, HZ - h + 2, Z.far); } A.gateMark(p, 296, HZ - 2); }
    else if (th === "neon") { for (let x = 0; x < W; x += 8) p.box(x, HZ, 7 + (x % 3), 18 + Math.floor(R() * 44), Z.far, Z.mid, ["#2ee6ff", "#ff3df2", "#ffd0fa"]); A.gateMark(p, 296, HZ); }
    else if (th === "midnight") { for (let x = 4; x < W; x += 9) p.pine(x, HZ - 1, 14 + Math.floor(R() * 14), "#0c1838", "#14244e", "#c8d8ff"); A.gateMark(p, 296, HZ - 2); }
    else { for (let x = 0; x < W; x++) { const h = Math.round(HZ - 10 + Math.sin(x * .04) * 8 + Math.sin(x * .13) * 2); rc(x, h, 1, HZ - h + 2, Z.far); } p.mount(66, HZ - 2, 26, 34, "#a85a3c", "#7a3e2c"); p.mount(118, HZ - 2, 14, 18, "#9a4e34", "#6a3626"); A.gateMark(p, 296, HZ); }
    for (let x = 0; x < W; x++) { const h = Math.round(HZ - 4 + Math.sin(x * .07 + 1) * 3); rc(x, h, 1, HZ + 3 - h, Z.mid); }
    const g = A.ground[4];
    for (let y = HZ; y < H; y++) for (let x = 0; x < W; x++) { const n = noise(x * 1.1, y * 1.4), d = (x + y) % 2; put(x, y, y === HZ ? A.road[0] : (n + d * .25 > .6 ? g[2] : (n < -.5 && d) ? g[1] : g[0])); }
    rc(0, HZ, W, 1, A.road[0]);
    [14, 36, 292, 306].forEach((x, i) => A.land[4](p, x, 166 + (i % 2) * 6, R));
    return remember(k, P.canvas());
  }

  /* ───── the fight ───── */
  function cutscene(replay) {
    const o = el("div", "wcut"), reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, timers = [], anims = [];
    const cols = (BOSS.html(S.theme, 8, 8).match(/fill="(#[0-9a-fA-F]{3,8})"/g) || []).map(x => x.slice(6, -1)); if (!cols.length) cols.push("#ffffff");
    const bname = BOSS.name(S.theme), rematch = !replay && slain();
    WS.rv = false;
    o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Final boss cutscene");
    o.innerHTML = `<div class="cs-stage"><div class="cs-rays"></div><div class="cs-boss">${BOSS.html(S.theme, 240, 260)}</div><div class="cs-hero">${CH.hero(S.char)}</div><div class="cs-fx"></div><div class="cs-vig"></div>
      <div class="cs-hpw"><span>${esc(bname)}</span><div class="cs-hpb"><i class="gh"></i><i class="fl"></i></div></div><div class="cs-title"><small>${rematch ? "THE BOSS RETURNS" : "FINAL BOSS"}</small><b>${esc(bname)}</b></div><div class="cs-vic">VICTORY!</div><div class="cs-flash"></div></div>
      <i class="cs-bar t"></i><i class="cs-bar b"></i><button class="cs-skip" data-cs="skip">Skip ▸▸</button>`;
    const stage = o.querySelector(".cs-stage"), bg = clone(arena()); bg.className = "cs-bg"; stage.prepend(bg);
    document.body.appendChild(o);
    const q = c => o.querySelector(c), boss = q(".cs-boss"), hero = q(".cs-hero"), fx = q(".cs-fx"), flash = q(".cs-flash"), hpl = q(".cs-hpb .fl"), hpg = q(".cs-hpb .gh");
    const U = () => stage.clientWidth / 320, T = (ms, f) => timers.push(setTimeout(f, ms));
    const A = (e, kf, opt) => { if (!e.animate) return null; const a = e.animate(kf, { fill: "forwards", ...opt }); anims.push(a); return a; };
    const at = (x, y) => ({ x: x * U(), y: y * U() });                                // logical stage coords -> px
    const bossC = () => at(232, 112), heroX = { x: 0, y: 0 };
    const hpTo = pc => { hpl.style.width = pc + "%"; hpg.style.width = pc + "%"; };
    const shake = (n, ms = 260) => A(stage, [{ transform: "translate(0,0)" }, { transform: `translate(${-n * U()}px,${n * .6 * U()}px)` }, { transform: `translate(${n * .8 * U()}px,${-n * .5 * U()}px)` }, { transform: "translate(0,0)" }], { duration: ms, fill: "none" });
    const flashIt = (op, ms) => A(flash, [{ opacity: op }, { opacity: 0 }], { duration: ms, fill: "none" });
    const hurt = () => { boss.classList.add("hurt"); setTimeout(() => boss.classList.remove("hurt"), 110); };
    const heroMove = (x, y, rot, ms, ease = "ease-out", sc = 1) => { const a = A(hero, [{ transform: `translate(${heroX.x}px,${heroX.y}px) rotate(${heroX.r || 0}deg) scale(${heroX.s || 1})` }, { transform: `translate(${x * U()}px,${y * U()}px) rotate(${rot}deg) scale(${sc})` }], { duration: ms, easing: ease }); Object.assign(heroX, { x: x * U(), y: y * U(), r: rot, s: sc }); return a; };
    const ghosts = (n, ms) => { const r = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect(); for (let i = 0; i < n; i++) setTimeout(() => { const g = el("div", "cs-ghost", hero.innerHTML), r2 = hero.getBoundingClientRect(); g.style.cssText = `left:${r2.left - sr.left}px;top:${r2.top - sr.top}px;width:${r2.width}px;height:${r2.height}px`; fx.appendChild(g); A(g, [{ opacity: .55 }, { opacity: 0 }], { duration: 320 }); setTimeout(() => g.remove(), 360); }, i * (ms / n)); };
    const sparks = (x, y, n, c = "#fff") => { for (let i = 0; i < n; i++) { const p = el("i", "cs-px"), sz = (2 + i % 3) * U() * .6, a = Math.random() * Math.PI * 2, d = (14 + Math.random() * 30) * U(); p.style.cssText = `left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;background:${i % 3 ? c : "#ffd060"}`; fx.appendChild(p); A(p, [{ transform: "translate(0,0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`, opacity: 0 }], { duration: 300 + Math.random() * 200 }); setTimeout(() => p.remove(), 560); } };
    const dmg = (txt, big) => { const c = bossC(), d = el("div", "cs-dmg" + (big ? " big" : ""), txt); d.style.cssText = `left:${c.x + (Math.random() - .5) * 20 * U()}px;top:${c.y - 18 * U()}px`; fx.appendChild(d); A(d, [{ transform: "translate(-50%,0) scale(.6)", opacity: 0 }, { transform: "translate(-50%,-6px) scale(1.15)", opacity: 1, offset: .2 }, { transform: `translate(-50%,${-34 * U()}px) scale(1)`, opacity: 0 }], { duration: 900, easing: "ease-out" }); setTimeout(() => d.remove(), 940); };
    const arc = (ang, big) => { const c = bossC(), d = el("div", "cs-arc"), sz = (big ? 120 : 78) * U(); d.style.cssText = `left:${c.x}px;top:${c.y}px;width:${sz}px;height:${sz}px;--a:${ang}deg`; d.innerHTML = '<svg viewBox="0 0 100 100"><path d="M8 78 Q50 -14 92 66" pathLength="1"/></svg>'; fx.appendChild(d); const pth = d.querySelector("path"); A(pth, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 130, easing: "ease-out" }); A(d, [{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 330 }); setTimeout(() => d.remove(), 360); };
    const hit = (ang, txt, pc, n, big) => { const c = bossC(); arc(ang, big); dmg(txt, big); sparks(c.x, c.y, big ? 26 : 14); hpTo(pc); hurt(); A(boss, [{ transform: "translate(0,0)" }, { transform: `translate(${(big ? 9 : 5) * U()}px,${-2 * U()}px)` }, { transform: "translate(0,0)" }], { duration: 160, fill: "none" }); shake(big ? 6 : 3, big ? 380 : 220); flashIt(big ? .5 : .16, 160); };
    const ring = (x, y, w) => { const r = el("i", "cs-ring"); r.style.cssText = `left:${x}px;top:${y}px;width:${w}px`; fx.appendChild(r); A(r, [{ transform: "translate(-50%,-50%) scale(.1)", opacity: .9 }, { transform: "translate(-50%,-50%) scale(1)", opacity: 0 }], { duration: 560, easing: "ease-out" }); setTimeout(() => r.remove(), 600); };
    const shatter = () => { const b = boss.getBoundingClientRect(), r = stage.getBoundingClientRect(); boss.style.visibility = "hidden"; ring(b.left - r.left + b.width / 2, b.top - r.top + b.height / 2, 140 * U());
      for (let i = 0; i < 150; i++) { const p = el("i", "cs-px"), sz = (2 + (i % 4)) * U() * .8; p.style.cssText = `left:${b.left - r.left + Math.random() * b.width}px;top:${b.top - r.top + Math.random() * b.height}px;width:${sz}px;height:${sz}px;background:${cols[i % cols.length]}`; fx.appendChild(p);
        A(p, [{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 150 * U()}px,${(10 + Math.random() * 90) * U()}px) rotate(${Math.random() * 600}deg)`, opacity: 0 }], { duration: 1000 + Math.random() * 900, easing: "cubic-bezier(.2,.6,.5,1)" }); } };
    const confetti = () => { const gold = ["#ffd060", "#ffffff", "#ff8a3a", "#7cf0a0"]; for (let i = 0; i < 70; i++) { const p = el("i", "cs-px"), sz = (2 + (i % 3)) * U() * .8; p.style.cssText = `left:${Math.random() * stage.clientWidth}px;top:${-10 * U()}px;width:${sz}px;height:${sz}px;background:${gold[i % 4]}`; fx.appendChild(p); A(p, [{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: `translate(${(Math.random() - .5) * 40 * U()}px,${190 * U()}px) rotate(${Math.random() * 720}deg)`, opacity: 1, offset: .85 }, { opacity: 0 }], { duration: 1800 + Math.random() * 1600, delay: Math.random() * 600 }); } };
    let carded = false;
    const card = () => {
      if (carded) return; carded = true; timers.forEach(clearTimeout); anims.forEach(a => { try { a.cancel(); } catch (e) {} }); boss.style.visibility = "hidden"; fx.textContent = ""; hpTo(0);
      o.classList.add("show", "end"); hero.style.transform = "none"; hero.classList.add("win");
      let gain = 0;
      if (!replay && !S.final.defeated) { gain = slain() ? REMATCH_XP : BOSS_XP; const l = lvl(); S.xp += gain; S.final = { defeated: true, at: Date.now(), kills: (S.final.kills || 0) + 1 }; save(); if (lvl() > l) toast(`LEVEL UP! LVL ${lvl()}`); }
      const first = S.final.kills === 1, ch = clone(sprite("chestOpen")); ch.className = "cs-chest";
      const c = el("div", "cs-card card2", `<div class="cs-t">${replay ? "REPLAY COMPLETE" : first ? "SEMESTER CLEARED" : "BOSS DEFEATED AGAIN"}</div>${replay ? "" : `<div class="cs-xp">+<span id="csxp">0</span> XP</div><div class="cs-ti">${first ? `Title unlocked: <b>${TITLE}</b>` : `Rematch reward · <b>${TITLE}</b> ×${S.final.kills}`}</div>`}<div class="wbt"><button class="g" data-cs="done">Continue</button></div>`);
      c.prepend(ch); o.appendChild(c); c.querySelector("button").focus();
      const n = q("#csxp"); if (n) { if (reduce) n.textContent = gain; else { const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / 900); n.textContent = Math.round(gain * (1 - Math.pow(1 - k, 3))); if (k < 1 && carded) requestAnimationFrame(f); })(t0); } }
    };
    o._skip = card; o._done = () => { timers.forEach(clearTimeout); o.remove(); go(); };
    if (reduce) { card(); return; }
    /* timeline (ms): intro -> boss roars -> slam, hero hops it -> dash + 3-hit combo -> leap finisher -> shatter -> victory -> card */
    const U0 = () => U(); heroMove(0, 0, 0, 1);
    T(60, () => o.classList.add("show"));
    T(500, () => q(".cs-title").classList.add("on"));
    T(500, () => A(boss, [{ transform: "translateY(" + 14 * U() + "px)", opacity: 0 }, { transform: "translateY(0)", opacity: 1 }], { duration: 700, easing: "ease-out" }));
    T(1300, () => q(".cs-hpw").classList.add("on"));
    T(2300, () => { q(".cs-title").classList.remove("on"); q(".cs-vig").classList.add("on"); A(boss, [{ transform: "scale(1)" }, { transform: "scale(1.1)" }, { transform: "scale(1)" }], { duration: 520, fill: "none" }); shake(2, 520); });
    T(3000, () => { q(".cs-vig").classList.remove("on"); A(boss, [{ transform: "translate(0,0)" }, { transform: `translate(${-56 * U()}px,${6 * U()}px)`, offset: .4 }, { transform: "translate(0,0)" }], { duration: 520, fill: "none" }); heroMove(0, -34, -14, 240, "ease-out"); });
    T(3180, () => { ring(at(190, 144).x, at(190, 144).y, 90 * U()); shake(4, 260); });
    T(3300, () => heroMove(0, 0, 0, 220, "ease-in"));
    T(3900, () => { ghosts(6, 260); heroMove(118, 0, 10, 280, "cubic-bezier(.2,0,.1,1)"); });
    T(4200, () => hit(-28, "-120", 68, 1));
    T(4560, () => hit(24, "-180", 38));
    T(4920, () => hit(-52, "-240", 14));
    T(5400, () => { ghosts(5, 360); heroMove(134, -58, -20, 420, "ease-out", 1.12); q(".cs-stage").classList.add("slow"); });
    T(5900, () => { q(".cs-stage").classList.remove("slow"); hit(-8, "-999!", 0, 0, true); flashIt(.95, 520); heroMove(138, 0, 0, 220, "ease-in"); });
    T(6150, () => { shatter(); shake(8, 520); setTimeout(() => ring(at(138, 144).x, at(138, 144).y, 70 * U()), 120); });
    T(7000, () => { q(".cs-hpw").classList.remove("on"); hero.classList.add("win"); q(".cs-rays").classList.add("on"); q(".cs-vic").classList.add("on"); confetti(); });
    T(8300, card);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-cs]"); if (!b) return; const a = b.dataset.cs, m = document.querySelector(".wmodal"), c = document.querySelector(".wcut");
    if (a === "no" && m) close(m); else if (a === "yes" && m) { close(m); cutscene(false); } else if (a === "skip" && c) c._skip(); else if (a === "done" && c) c._done();
  });
  document.addEventListener("keydown", e => { if (e.key !== "Escape") return; const m = document.querySelector(".wmodal"), c = document.querySelector(".wcut"); if (m) close(m); else if (c) { if (c.querySelector(".cs-card")) c._done(); else c._skip(); } });
  /* the prompt appears the moment the last zone gets cleared (from any screen); NO leaves the gate ready on the map */
  /* a brand-new course wakes a defeated boss: it can be fought again once every zone is cleared */
  const revive = () => { S.final.defeated = false; WS.rv = true; save(); toast("BOSS REVIVED · a new course woke it", "bad", 3200); };
  const watch = () => {
    if (WS.ac == null) return;
    const ids = new Set(S.c.map(c => c.id)), fresh = [...ids].some(id => !WS.ids.has(id)); WS.ids = ids;
    if (fresh && S.final.defeated) revive();
    const now = allCleared(); if (!WS.ac && now && !S.final.defeated) setTimeout(prompt, 350); WS.ac = now;
  };
  const ready = () => { WS.ac = allCleared(); WS.ids = new Set(S.c.map(c => c.id)); };

  window.WORLD = { watch, ready, prompt, cutscene, sprite, shell, post, state: WS, allCleared, cleared, paintWorld, paintZone, ART, Painter, props, slotXY };
})();