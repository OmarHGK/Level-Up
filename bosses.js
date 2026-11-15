/* Level Up · one boss per theme (Quest Map). Each boss is drawn as the LEFT HALF of a 26 x 28 pixel sprite (13 characters
   per row, 28 rows); the right half is mirrored automatically and a 1px outline is added. Rendered into the 110 x 121 boss slot.
   To change a boss, edit its rows or palette. To add a theme's boss, add an entry keyed by the theme id. */
(function () {
  "use strict";
  const W = 28, H = 30, HW = 13, ROWS = 28, DEF = {
    /* ───── Neon Arcade: The Core (generated: crystal + orbit ring + shards) ───── */
    neon: {
      name: "The Core",
      pal: { o: "#12082a", w: "#ffffff", p: "#ff9af8", P: "#e03df0", q: "#9a1ec0", Q: "#5a0f88", c: "#2ee6ff", C: "#1a8aa8", m: "#7a6ae0", M: "#4a3aa0", n: "#2a1f70" },
      half: (() => {
        const rows = [], hw = y => { y = y > 13 ? 27 - y : y; return Math.min(5, 1 + Math.floor(y * 0.6)); };
        for (let y = 0; y < ROWS; y++) {
          const r = Array(HW).fill(".");
          if (y >= 10 && y <= 17) {                                   // orbit ring (behind the crystal)
            const k = Math.abs(y - 13.5), out = 13 - Math.round(k * k / 3);
            for (let x = HW - out; x < HW; x++) { const e = x - (HW - out); r[x] = e < 1 ? "n" : e < 2 ? "m" : e < 4 ? "m" : "M"; }
            if (y === 13 || y === 14) for (let x = 2; x < HW - 6; x += 3) r[x] = "c";
          }
          const h = hw(y);
          for (let x = HW - h; x < HW; x++) { const d = x - (HW - h); r[x] = d === 0 ? "q" : d === 1 ? "P" : x >= HW - 2 && y > 3 && y < 24 ? "w" : (d === 3 && y % 2 === 0 ? "P" : "p"); }
          if ((y >= 4 && y <= 6) || (y >= 21 && y <= 23)) { const s = y === 5 || y === 22; r[1] = s ? "c" : "C"; r[2] = s ? "C" : "."; if (s) r[0] = "C"; }   // floating shards
          rows.push(r.join(""));
        }
        return rows;
      })()
    },
    /* ───── Midnight: The Frost Wyrm ───── */
    midnight: {
      name: "The Frost Wyrm",
      pal: { o: "#080c24", n: "#22408f", N: "#142566", b: "#4a84e0", c: "#8ccaf4", w: "#eaf6ff", e: "#8af0ff", v: "#6a46c8", V: "#3c2690", h: "#d0d8ea", H: "#8e9ab8", k: "#10183c", t: "#ffffff" },
      half: [
        "..h.......nnn",
        "..hh.....nbbb",
        "...hh..nnnbcc",
        "....hhnbbbbcc",
        "..v..hnbbcccw",
        ".vv...nbeebbc",
        ".vVv.nbbbbbbc",
        "vvVVvnbbwwbbb",
        "vVvVvnbbbbbbb",
        "vVHvVnbtktktk",
        "vVvHvVnbbbbbb",
        "VvVvHvVnbbccc",
        "VvVHvVvnnbccw",
        "vVvVHVvVnbbcw",
        ".VvVvHVvNbbcw",
        ".VVvVvHVNbbcc",
        "..VvVvVNnbbbc",
        "...VvVVnbbbcc",
        "....VVnnbbccw",
        ".....nnbbbbcw",
        "....nbbbbwbcc",
        "....nbbcbbbbc",
        ".....nbbbbbbb",
        "....nnbbbnnbb",
        "...nbbbnn....",
        "...nbwbn.....",
        "...nbbn......",
        "...hhhh......"
      ]
    },
    /* ───── Evergreen: The Verdant Colossus ───── */
    evergreen: {
      name: "The Verdant Colossus",
      pal: { o: "#0c1a0c", b: "#7a5430", B: "#45301a", r: "#9a7240", m: "#4f9e3c", M: "#2c6a2a", l: "#82d452", g: "#8cffb8", G: "#2aa860", s: "#8c8c78", S: "#5c5c4c" },
      half: [
        ".l.l.........",
        ".rrl.l.l.....",
        "..rbrrl.l....",
        "...rbbr.rl...",
        "....rbbrrbl..",
        ".....bbbbbbbm",
        "....bmmmmmmml",
        "...bmmMMmmmml",
        "...bmgGMmmmMm",
        "...bmmmmmmmmm",
        "...bMmmBBBBBB",
        "....bMmmmmmmm",
        ".mmmm.bbbbbbb",
        "mllmmmbbbbbbb",
        "mlmmMmbbbbbbb",
        "mmmMmMbbbbgGg",
        "MmmMmMbbbgggg",
        "mmMmMbbbbGGgg",
        "SsmMbbbbbbGgg",
        "sSsMbbbbbbbbb",
        "ssSMbbbbbbbbb",
        "sSSS.mbbbbbbb",
        "....mmbbBbbbb",
        "....mbbbbbbbb",
        "....bbBbbb...",
        "....bbbbbb...",
        "...mbbbbbb...",
        "...mmmMMMm..."
      ]
    },
    /* ───── Quest Journal: The Sand Titan ───── */
    journal: {
      name: "The Sand Titan",
      pal: { o: "#1c1008", s: "#d8a860", S: "#a87838", t: "#f2d494", b: "#2f64a8", B: "#1c3e72", g: "#f6c850", G: "#b8841e", e: "#8af0ff", k: "#3a2410" },
      half: [
        ".............",
        "......ggggggg",
        ".....gbbbbbbb",
        "....gbBbgbbbb",
        "....gbbbbbbbb",
        ".....sttsssss",
        "....sssesSsSs",
        "....sSssSssss",
        ".....sSsssSkk",
        ".....ssSssskk",
        "...ggggsssSSS",
        "..gbbbbgsssSS",
        ".gbbBbbbgSttt",
        "gbBbbbbbgsssS",
        "gbbbbbbbbgGgG",
        "sstbbbbbbbgGg",
        "ssSbbBbbbbbgG",
        "sSsSbbbbbBbbg",
        "SssSsbbbbbbbg",
        "sSsSsGgbbbbGg",
        ".SsSSggGbbbbb",
        ".sSSs.GGsssss",
        "..ssS..sSsSss",
        "..sSS..sSSsSs",
        "..ssSs.sssSSs",
        "..sSSS.ssSSSs",
        ".ssSSS.sSSSSs",
        ".sSSSSSSSSSSS"
      ]
    }
  };

  const cache = {};
  function build(id) {
    const d = DEF[id]; if (!d) return null;
    const g = Array.from({ length: H }, () => Array(W).fill("."));
    d.half.forEach((r, y) => {
      if (r.length !== HW) throw new Error("boss " + id + " row " + y + " has " + r.length + " characters, expected " + HW);
      const full = r + [...r].reverse().join("");
      for (let x = 0; x < HW * 2; x++) if (full[x] !== ".") g[y + 1][x + 1] = full[x];
    });
    const edge = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === "." && ((y > 0 && g[y - 1][x] !== ".") || (y < H - 1 && g[y + 1][x] !== ".") || (x > 0 && g[y][x - 1] !== ".") || (x < W - 1 && g[y][x + 1] !== "."))) edge.push([y, x]);
    edge.forEach(([y, x]) => { g[y][x] = "o"; });
    const by = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
      const c = g[y][x]; if (c === ".") { x++; continue; }
      let w = 1; while (x + w < W && g[y][x + w] === c) w++;
      (by[c] = by[c] || []).push("M" + x + " " + y + "h" + w + "v1h-" + w + "z"); x += w;
    }
    const p = Object.keys(by).map(c => { if (!d.pal[c]) throw new Error("boss " + id + ": unknown colour key " + c); return "<path fill=\"" + d.pal[c] + "\" d=\"" + by[c].join("") + "\"/>"; }).join("");
    return p;
  }
  const html = (id, w, h) => {
    const key = DEF[id] ? id : "neon";
    if (!cache[key]) cache[key] = build(key);
    return "<svg viewBox=\"0 0 " + W + " " + H + "\" width=\"" + w + "\" height=\"" + h + "\" shape-rendering=\"crispEdges\" role=\"img\" aria-label=\"" + DEF[key].name + "\">" + cache[key] + "</svg>";
  };
  window.BOSS = { html, name: id => (DEF[id] || DEF.neon).name, ids: () => Object.keys(DEF), build };
})();
