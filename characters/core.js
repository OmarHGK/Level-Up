/* ───────── Level Up · character system core ─────────
   Every character is a small pixel sprite built from layers on top of one shared body, so all heroes
   have the same proportions, scale, outline and shading. Add a hero by creating characters/<id>.js
   (see characters/README.md). Optional PNG art in assets/characters/<id>/ replaces the built-in sprite.

   Sprite grid: art canvas 18 x 22 cells inside a 20 x 24 grid (1 cell margin for the auto outline).
   Drawn at 2px per cell it is exactly the 40 x 48 px hero the Quest Map already uses. */
(function () {
  "use strict";
  const W = 18, H = 22, GW = 20, GH = 24, PAD = 1;

  // Colour keys every sprite row may use. A character's `pal` and each variant's `p` override these.
  const DEF_PAL = {
    o: "#1b1426",                                  // outline (added automatically)
    s: "#f2c4a0", S: "#c98f6b",                    // skin / skin shade
    e: "#1b1426", w: "#ffffff", k: "#14101c",      // eyes, white, near-black
    h: "#6b3a1e", H: "#4a2610",                    // hair / hair shade
    a: "#7a6aa0", A: "#574a7a",                    // main cloth or armour / shade
    b: "#3b4256", B: "#2a3042",                    // second colour (trousers by default) / shade
    c: "#c2272d", C: "#8a1a22",                    // cloak, scarf, sash / shade
    m: "#c8d0de", M: "#8e98ad",                    // metal / shade
    g: "#f2c14e", G: "#b98a1e",                    // accent, glow, gold / shade
    l: "#6b4423", L: "#47301a"                     // leather, wood / shade
  };

  // Shared body: head rows 2-8, torso 9-14, legs 15-18, boots 19-20. Row 21 is free for weapon tips.
  const BASE = [
    "..................",
    "..................",
    "......hhhhhh......",
    ".....hhhhhhhh.....",
    ".....hhHhhHhh.....",
    ".....hssssssh.....",
    ".....hsessesh.....",
    ".....hssssssh.....",
    "......ssSSss......",
    "....aaaaaaaaaa....",
    "...aAaaaaaaaaAa...",
    "...aAaaaaaaaaAa...",
    "...aAaaaaaaaaAa...",
    "...aAaaaaaaaaAa...",
    "...sslllgglllss...",
    ".....bbbbbbbb.....",
    ".....bbb..bbb.....",
    ".....bbb..bbb.....",
    ".....bBb..bBb.....",
    "....llll..llll....",
    "....LLLL..LLLL....",
    ".................."
  ].map(r => r.padEnd(W, "."));

  const REG = [], ASSET = {}, CACHE = new Map();
  const KEYS = new Set(Object.keys(DEF_PAL));

  const layer = (y, rows) => ({ y, rows });
  // Back-of-body cape/cloak: shows as a coloured edge around the body. l = light key, d = dark key.
  const cape = (l, d) => {
    const body = ".." + d + l.repeat(12) + d + "..", rows = [];
    for (let i = 0; i < 8; i++) rows.push(body);
    rows.push(".." + (d + l).repeat(7) + "..", ".." + (d + ".").repeat(7) + "..");
    return layer(10, rows);
  };

  function check(def) {
    const where = "character \"" + def.id + "\"";
    [...(def.back || []), ...(def.front || [])].forEach((l, i) => {
      if (l.y < 0 || l.y + l.rows.length > H) throw new Error(where + ": layer " + i + " is outside the 22 row canvas");
      l.rows.forEach((r, j) => {
        if (r.length !== W) throw new Error(where + ": layer " + i + " row " + j + " has " + r.length + " characters, expected " + W);
        for (const ch of r) if (ch !== "." && !KEYS.has(ch)) throw new Error(where + ": unknown colour key \"" + ch + "\"");
      });
    });
    (def.emblem || []).forEach(r => { if (r.length !== 8) throw new Error(where + ": emblem rows must be 8 characters"); });
  }

  function register(def) {
    if (!def || !/^[a-z][a-z0-9-]*$/.test(def.id || "")) throw new Error("A character needs a lowercase id");
    if (REG.some(c => c.id === def.id)) throw new Error("Character \"" + def.id + "\" is registered twice");
    check(def);
    def.name = def.name || def.id;
    def.accent = def.accent || "#2ee6ff";
    def.stats = Object.assign({ str: 3, agi: 3, int: 3, sta: 3 }, def.stats);
    def.variants = def.variants && def.variants.length ? def.variants : [{ id: "default", name: "Default", p: {} }];
    def.variants.forEach(v => { v.p = v.p || {}; });
    REG.push(def);
    return def;
  }

  /* ── compose + render ── */
  function cells(def, vi) {
    const g = Array.from({ length: GH }, () => Array(GW).fill("."));
    const put = (rows, y0) => rows.forEach((r, j) => { for (let i = 0; i < W; i++) if (r[i] !== ".") g[y0 + j + PAD][i + PAD] = r[i]; });
    (def.back || []).forEach(l => put(l.rows, l.y));
    if (def.back || def.front || !def.png) put(BASE, 0);
    (def.front || []).forEach(l => put(l.rows, l.y));
    const out = [];                                       // automatic 1px outline round the whole silhouette
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      if (g[y][x] !== ".") continue;
      if ((y > 0 && g[y - 1][x] !== ".") || (y < GH - 1 && g[y + 1][x] !== ".") || (x > 0 && g[y][x - 1] !== ".") || (x < GW - 1 && g[y][x + 1] !== ".")) out.push([y, x]);
    }
    out.forEach(([y, x]) => { g[y][x] = "o"; });
    return g;
  }

  function paths(g, pal) {                                // merge pixels into few rectangles per colour
    const rects = []; let open = new Map();
    for (let y = 0; y < GH; y++) {
      const next = new Map();
      for (let x = 0; x < GW;) {
        const c = g[y][x]; if (c === ".") { x++; continue; }
        let w = 1; while (x + w < GW && g[y][x + w] === c) w++;
        const k = x + "|" + w + "|" + c, r = open.get(k);
        if (r) { r.h++; next.set(k, r); } else { const n = { x, y, w, h: 1, c }; rects.push(n); next.set(k, n); }
        x += w;
      }
      open = next;
    }
    const by = {};
    rects.forEach(r => { (by[r.c] = by[r.c] || []).push("M" + r.x + " " + r.y + "h" + r.w + "v" + r.h + "h-" + r.w + "z"); });
    return Object.keys(by).map(c => "<path fill=\"" + pal[c] + "\" d=\"" + by[c].join("") + "\"/>").join("");
  }

  function svg(sel, vb, cls, size) {
    const def = get(sel.id); if (!def) return "";
    const vi = Math.min(Math.max(sel.v | 0, 0), def.variants.length - 1), key = def.id + "|" + vi;
    let body = CACHE.get(key);
    if (!body) {
      const pal = Object.assign({}, DEF_PAL, def.pal, def.variants[vi].p);
      body = paths(cells(def, vi), pal); CACHE.set(key, body);
    }
    return "<svg class=\"" + cls + "\" viewBox=\"" + vb + "\"" + (size ? " width=\"" + size[0] + "\" height=\"" + size[1] + "\"" : "") + " shape-rendering=\"crispEdges\" role=\"img\" aria-label=\"" + def.name + "\">" + body + "</svg>";
  }

  /* ── optional PNG art (assets/characters/<id>/preview.png, icon.png, sprite.png, variants/<variant id>.png) ── */
  const png = (id, f, cls) => "<img class=\"chimg " + cls + "\" src=\"assets/characters/" + id + "/" + f + "\" alt=\"\" draggable=\"false\">";
  const A = id => ASSET[id] || {};
  const hasArt = def => !!(def.front || def.back);

  function vpng(sel) { const def = get(sel.id), v = def && def.variants[sel.v | 0]; return v && (A(sel.id).variants || []).includes(v.id) ? v.id : null; }

  function sprite(sel, cls) {                             // full body, native 20 x 24 grid
    const def = get(sel.id); if (!def) return "";
    return hasArt(def) ? svg(sel, "0 0 " + GW + " " + GH, "spr " + (cls || "")) : preview(sel, cls);
  }
  function preview(sel, cls) {                            // big selection-screen art
    const def = get(sel.id); if (!def) return "";
    const v = vpng(sel); cls = cls || "";
    if (v) return png(sel.id, "variants/" + v + ".png", "pv " + cls);
    if ((sel.v | 0) === 0 && A(sel.id).preview) return png(sel.id, "preview.png", "pv " + cls);
    return hasArt(def) ? svg(sel, "0 0 " + GW + " " + GH, "spr " + cls) : "<span class=\"nopng " + cls + "\">?</span>";
  }
  function icon(sel, cls) {                               // square head-and-shoulders portrait
    const def = get(sel.id); if (!def) return "";
    cls = cls || "";
    if ((sel.v | 0) === 0 && A(sel.id).icon) return png(sel.id, "icon.png", "ic2 " + cls);
    const v = vpng(sel); if (v) return png(sel.id, "variants/" + v + ".png", "ic2 crop " + cls);
    return hasArt(def) ? svg(sel, "2 0 16 16", "por " + cls) : A(sel.id).icon ? png(sel.id, "icon.png", "ic2 " + cls) : "<span class=\"nopng " + cls + "\">?</span>";
  }
  function hero(sel) {                                    // in-game sprite, 40 x 48 px
    const def = get(sel.id); if (!def) return "";
    if (A(sel.id).sprite) return "<img class=\"chimg hero-img\" src=\"assets/characters/" + sel.id + "/sprite.png\" width=\"40\" height=\"48\" alt=\"\" draggable=\"false\">";
    return hasArt(def) ? svg(sel, "0 0 " + GW + " " + GH, "spr", [40, 48]) : preview(sel, "hero-img");
  }
  function emblem(id) {
    const def = get(id); if (!def || !def.emblem) return "";
    let d = ""; def.emblem.forEach((r, y) => { for (let x = 0; x < 8;) { if (r[x] !== "#") { x++; continue; } let w = 1; while (r[x + w] === "#") w++; d += "M" + x + " " + y + "h" + w + "v1h-" + w + "z"; x += w; } });
    return "<svg class=\"emb\" viewBox=\"0 0 8 8\" shape-rendering=\"crispEdges\" aria-hidden=\"true\"><path fill=\"currentColor\" d=\"" + d + "\"/></svg>";
  }

  /* ── registry ── */
  const get = id => REG.find(c => c.id === id);
  const list = () => REG.slice();
  function fix(sel) {                                     // always returns a valid {id, v}
    const def = (sel && get(sel.id)) || REG[0];
    if (!def) return { id: "", v: 0 };
    const v = sel && get(sel.id) && Number.isInteger(sel.v) && sel.v >= 0 && sel.v < def.variants.length ? sel.v : 0;
    return { id: def.id, v };
  }
  function setAssets(a) { Object.keys(ASSET).forEach(k => delete ASSET[k]); Object.assign(ASSET, a || {}); }

  window.CH = { GW, GH, BASE, layer, cape, register, get, list, fix, setAssets, sprite, preview, icon, hero, emblem };
})();
