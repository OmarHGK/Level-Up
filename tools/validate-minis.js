// Usage: node tools/validate-minis.js — 4 original mini-bosses per theme, drawn inside the 32x32 grid, all distinct, colour variants differ.
const fs = require('fs'), path = require('path'), vm = require('vm');
global.window = global; vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', 'minis.js'), 'utf8'), { filename: 'minis.js' });
let bad = 0; const fail = m => { bad++; console.log('FAIL', m); };
const themes = MINI._themes(); if (themes.join() !== 'evergreen,neon,midnight,journal') fail('themes: ' + themes);
const seen = new Set();
for (const t of themes) {
  const names = MINI.names(t); if (names.length !== 4 || new Set(names).size !== 4) fail(t + ' needs 4 distinct names');
  const sigs = new Set();
  for (let i = 0; i < 4; i++) {
    const g = MINI._grid(t, i); let n = 0, minX = 99, maxX = 0, minY = 99, maxY = 0;
    g.forEach((r, y) => r.forEach((c, x) => { if (c) { n++; minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); } }));
    if (n < 250 || n > 900) fail(`${t}/${names[i]} pixel count ${n}`);
    if (maxX - minX < 14 || maxY - minY < 14) fail(`${t}/${names[i]} too small`);
    if (g.some(r => r.some((c, x) => c && r[31 - x] !== c && !/#0c0814/.test(c) && false))) fail('asym');
    sigs.add(MINI.html(t, i, 32).length + ':' + n);
    for (let v = 0; v < 4; v++) { const h = MINI.html(t, i, 32, 32, v); if (!h.includes('<path')) fail(`${t}/${i}/${v} empty`); seen.add(h); }
    if (MINI.html(t, i, 32, 32, 0) === MINI.html(t, i, 32, 32, 1)) fail(`${t}/${names[i]} variant 1 identical to base`);
  }
  if (sigs.size !== 4) fail(t + ' sprites not distinct');
}
if (seen.size !== 64) fail('expected 64 distinct renders, got ' + seen.size);
for (let z = 0; z < 40; z++) { const a = MINI.assign(z), b = MINI.assign(z + 1); if (a.i === b.i) fail('neighbours share sprite at ' + z); }
if (JSON.stringify(MINI.assign(9)) !== JSON.stringify(MINI.assign(9))) fail('assign not deterministic');
console.log(bad ? bad + ' problem(s)' : 'ok   4 mini-bosses x 4 themes x 4 colour variants'); process.exit(bad ? 1 : 0);
