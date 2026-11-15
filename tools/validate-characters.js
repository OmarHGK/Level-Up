// Usage: node tools/validate-characters.js  — checks every characters/*.js definition
const fs = require('fs'), path = require('path'), vm = require('vm');
global.window = global;
const dir = path.join(__dirname, '..', 'characters');
vm.runInThisContext(fs.readFileSync(path.join(dir, 'core.js'), 'utf8'), { filename: 'core.js' });
let bad = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'core.js').sort()) {
  try { vm.runInThisContext(fs.readFileSync(path.join(dir, f), 'utf8'), { filename: f }); console.log('ok  ', f); }
  catch (e) { bad++; console.log('FAIL', f, '-', e.message); }
}
console.log(CH.list().length + ' characters registered, ' + CH.list().reduce((n, c) => n + c.variants.length, 0) + ' variants');
process.exit(bad ? 1 : 0);
