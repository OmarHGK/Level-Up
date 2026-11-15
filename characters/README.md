# Characters

Every hero is one small file, `characters/<id>.js`, that calls `CH.register({...})`. All heroes are drawn on the **same shared body** (`CH.BASE` in `core.js`), so proportions, outline, scale and shading always match. The Heroes screen, portraits, dashboard avatar, HUD and the Quest Map hero all read from the same definition.

## Add a character

1. Copy `characters/warrior.js` to `characters/<id>.js` (lowercase letters, digits and `-`).
2. Edit it (see below).
3. Add `<script src="characters/<id>.js"></script>` to `index.html` after the other character scripts. Script order = order in the selection screen.
4. `node tools/validate-characters.js` checks row lengths and colour keys.

```js
CH.register({
  id: "mage", name: "Mage", tag: "Magic · Ranged", accent: "#7a8cff", desc: "One-line description.",
  stats: { str: 1, agi: 2, int: 5, sta: 2 },          // 1-5, shown as bars
  pal: { a: "#5a6fd6", A: "#3b4aa0" },                // overrides of the default palette
  emblem: ["...##...", ...8 rows of 8],               // small icon next to the name
  back:  [ CH.cape("c", "C") ],                       // layers drawn BEHIND the body
  front: [ CH.layer(0, ["..................", ...]) ], // layers drawn OVER the body
  variants: [ { id: "azure", name: "Azure", p: {} }, { id: "crimson", name: "Crimson", p: { a: "#c24a4a" } } ]
});
```

* The art canvas is **18 columns x 22 rows**. `CH.layer(y, rows)` places rows starting at row `y`; every row must be exactly 18 characters, `.` is transparent. The 1px dark outline is added automatically.
* Colour keys: `s S` skin, `h H` hair, `a A` cloth/armour, `b B` trousers, `c C` cape/sash, `m M` metal, `g G` gold/glow, `l L` leather/wood, `e` eyes, `w` white, `k` near-black. Light / shade pairs give the shading.
* **New outfit / variant** = one more entry in `variants` (a palette override). Saved as an index, so only append at the end.
* Selection is saved as `S.char = { id, v }` in the normal save file and survives restarts. An unknown id (for example a removed character) falls back to the first hero.

## Optional hand-drawn PNG art

The built-in pixel sprites need no files. If you later want painted sprites, drop PNGs in `assets/characters/<id>/`; they are detected at startup (`chars:scan` in `main.js`) and replace the built-in art for that hero only.

| File | Size | Used for |
| --- | --- | --- |
| `assets/characters/<id>/preview.png` | 512 x 512 | big preview, default outfit |
| `assets/characters/<id>/icon.png` | 256 x 256 | head-and-shoulders portrait (roster, HUD, dashboard) |
| `assets/characters/<id>/variants/<variantId>.png` | 512 x 512 each | preview + portrait of that outfit (`<variantId>` = the `id` in `variants`) |
| `assets/characters/<id>/sprite.png` | 80 x 96 (40 x 48 at 2x), optional | Quest Map hero |

All: transparent PNG, pixel art with hard edges (no anti-aliasing or smoothing), same angle, scale, outline weight and light direction for every character, character centred with the feet on the same baseline.
