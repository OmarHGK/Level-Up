const { app, BrowserWindow, ipcMain, dialog, safeStorage, shell } = require('electron');
const fs = require('fs'), path = require('path');
const FILE = () => path.join(app.getPath('userData'), 'data.json');
const read = p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return null; } };
const write = (p, d) => fs.writeFileSync(p, JSON.stringify(d, null, 2));

ipcMain.handle('load', () => read(FILE()));
ipcMain.handle('save', (_, d) => write(FILE(), d));
ipcMain.handle('export', async (_, d) => {
  const r = await dialog.showSaveDialog({ defaultPath: 'level-up.json' });
  if (!r.canceled) write(r.filePath, d);
});
ipcMain.handle('import', async () => {
  const r = await dialog.showOpenDialog({ filters: [{ name: 'JSON', extensions: ['json'] }], properties: ['openFile'] });
  return r.canceled ? null : read(r.filePaths[0]);
});

// ───────── Character art dropped into assets/characters/<id>/ (see characters/README.md) ─────────
// Returns which optional PNGs exist so the page only requests files that are really there.
ipcMain.handle('chars:scan', () => {
  const root = path.join(__dirname, 'assets', 'characters'), out = {};
  try {
    for (const d of fs.readdirSync(root, { withFileTypes: true })) {
      if (!d.isDirectory() || !/^[a-z][a-z0-9-]*$/.test(d.name)) continue;
      const dir = path.join(root, d.name), has = f => fs.existsSync(path.join(dir, f));
      let variants = [];
      try { variants = fs.readdirSync(path.join(dir, 'variants')).filter(f => /^[\w-]+\.png$/i.test(f)).map(f => f.slice(0, -4)); } catch {}
      out[d.name] = { preview: has('preview.png'), icon: has('icon.png'), sprite: has('sprite.png'), variants };
    }
  } catch {}
  return out;
});


// ───────── AI assistant (Google Gemini, user supplies a free API key) ─────────
const SETFILE = () => path.join(app.getPath('userData'), 'settings.json');
const FALLBACKS = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-2.5-flash']; // used only if Google's model list is unavailable
const readSet = () => read(SETFILE()) || {};
const getKey = () => {
  const s = readSet();
  if (!s.key) return '';
  try { return s.enc ? safeStorage.decryptString(Buffer.from(s.key, 'base64')) : s.key; } catch { return ''; }
};
const getModel = () => readSet().model || FALLBACKS[0];

const str = d => ({ type: 'string', description: d });
const en = (v, d) => ({ type: 'string', enum: v, description: d });
const fn = (name, description, properties, required = []) => ({ name, description, parameters: { type: 'object', properties, required } });
const TOOLS = [{ functionDeclarations: [
  fn('add_course', 'Create a new course.', { name: str('Course name, short') }, ['name']),
  fn('rename_course', 'Rename an existing course.', { course: str('Exact current course name'), new_name: str('New name') }, ['course', 'new_name']),
  fn('delete_course', 'Delete a course and all its tasks.', { course: str('Exact course name') }, ['course']),
  fn('add_task', 'Add a task to an existing course.', {
    course: str('Exact name of an existing course (or one created earlier in the same reply)'), text: str('Task title, short and clear'),
    priority: en(['Low', 'Med', 'High']), difficulty: en(['Easy', 'Med', 'Hard']) }, ['course', 'text']),
  fn('edit_task', 'Change a task. Only pass the fields that change. Use status "Done" to complete it.', {
    id: str('Task id from the data'), text: str('New title'), course: str('Move the task to this course'),
    priority: en(['Low', 'Med', 'High']), difficulty: en(['Easy', 'Med', 'Hard']), status: en(['To Do', 'In Progress', 'Done']) }, ['id']),
  fn('delete_task', 'Delete a task.', { id: str('Task id from the data') }, ['id']),
  fn('add_event', 'Add a calendar block. Times are local. For "every Monday" etc. set start on the first such day and repeat to "weekly".', {
    title: str('Short title'), start: str('YYYY-MM-DDTHH:MM (24h, local)'), end: str('YYYY-MM-DDTHH:MM (24h, local)'),
    repeat: en(['none', 'daily', 'weekly', 'monthly']), color: en(['green', 'cyan', 'magenta', 'amber', 'red']) }, ['title', 'start', 'end']),
  fn('edit_event', 'Change a calendar block. Only pass the fields that change. For a repeating block this changes the whole series, and start/end define its first occurrence.', {
    id: str('Event id from the data'), title: str('New title'), start: str('YYYY-MM-DDTHH:MM'), end: str('YYYY-MM-DDTHH:MM'),
    repeat: en(['none', 'daily', 'weekly', 'monthly']), color: en(['green', 'cyan', 'magenta', 'amber', 'red']) }, ['id']),
  fn('delete_event', 'Delete a calendar block. For a repeating block choose scope: all (default), this (one day), following (that day onwards).', {
    id: str('Event id from the data'), scope: en(['all', 'this', 'following']), date: str('YYYY-MM-DD of the occurrence, required for this/following') }, ['id'])
] }];

function errMsg(status, j) {
  const m = (j && j.error && j.error.message) || '';
  if (status === 400 && /api key/i.test(m)) return 'That API key was not accepted. Check that you copied the whole key.';
  if (status === 400) return 'Google rejected the request: ' + m.slice(0, 160);
  if (status === 401 || status === 403) return 'The key was rejected or is not allowed to use this model (' + status + ').';
  if (status === 404) return 'That model is not available for your key. Leave the model field empty and the app will pick one automatically.';
  if (status === 429) return 'Free-tier rate limit reached. Wait a minute and try again.';
  if (status >= 500) return 'Google\'s servers are busy right now. Try again in a moment.';
  return 'Request failed (' + status + '). ' + m.slice(0, 160);
}

// Gemini "thinking" is on by default and is the main cause of slow answers. 2.5 models take a token budget, 3.x models a level.
const thinkCfg = m => /pro/.test(m) ? null : /^gemini-2\.5/.test(m) ? { thinkingBudget: 0 } : /^gemini-[3-9]/.test(m) ? { thinkingLevel: 'low' } : null;
async function gemini(body, key, model, ms = 45000, noThink = false) {
  const orig = body, tc = noThink ? null : thinkCfg(model);
  if (tc) body = { ...body, generationConfig: { ...body.generationConfig, thinkingConfig: tc } };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify(body),
      signal: ctl.signal
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok && tc && r.status === 400 && /think/i.test((j.error && j.error.message) || '')) return await gemini(orig, key, model, ms, true); // model rejected the thinking setting
    if (!r.ok) return { ok: false, status: r.status, error: errMsg(r.status, j) };
    const cand = j.candidates && j.candidates[0];
    if (!cand) {
      const why = j.promptFeedback && j.promptFeedback.blockReason;
      return { ok: false, error: why ? 'The request was blocked (' + why + ').' : 'The model returned no answer.' };
    }
    const parts = (cand.content && cand.content.parts) || [];
    const text = parts.filter(p => p.text && !p.thought).map(p => p.text).join('').trim();
    const calls = parts.filter(p => p.functionCall).map(p => ({ name: p.functionCall.name, args: p.functionCall.args || {} }));
    return { ok: true, text, calls, finish: cand.finishReason };
  } catch (e) {
    return e.name === 'AbortError' ? { ok: false, timeout: true, error: 'Google took too long to answer. Try again in a minute.' } : { ok: false, error: 'Could not reach Google. Check your internet connection.' };
  } finally { clearTimeout(timer); }
}


// Ask Google which models this key can use, then prefer: stable flash > stable flash-lite > previews (newest first)
async function listModels(key) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': key }, signal: ctl.signal });
    if (!r.ok) return [];
    const j = await r.json();
    return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => String(m.name).replace(/^models\//, ''));
  } catch { return []; } finally { clearTimeout(timer); }
}
function rankModels(names) {
  const out = [];
  for (const n of names) {
    const m = /^gemini-(\d+(?:\.\d+)?)-flash(-lite)?(-preview[\w.-]*)?$/.exec(n);
    if (m) out.push({ n, v: parseFloat(m[1]), lite: !!m[2], pre: !!m[3] });
  }
  out.sort((a, b) => a.pre - b.pre || a.lite - b.lite || b.v - a.v);
  return out.map(x => x.n);
}

ipcMain.handle('ai:status', () => ({ hasKey: !!getKey(), model: readSet().model || '', secure: safeStorage.isEncryptionAvailable() }));

let saving = false;
ipcMain.handle('ai:saveKey', async (ev, key, model) => {
  if (saving) return { ok: false, error: 'Still testing, please wait a moment.' };
  saving = true;
  try {
    const say = t => { try { ev.sender.send('ai:progress', t); } catch {} };
    key = String(key || '').trim();
    model = String(model || '').trim();
    if (model && !/^[\w.\-]+$/.test(model)) model = '';
    const useKey = key || getKey();
    if (!useKey) return { ok: false, error: 'Paste your API key first.' };
    if (/\s/.test(useKey) || useKey.length < 20) return { ok: false, error: 'That does not look like an API key.' };
    const test = m => gemini({ contents: [{ role: 'user', parts: [{ text: 'Reply with the single word OK.' }] }], generationConfig: { maxOutputTokens: 64 } }, useKey, m, 20000);
    say('Checking which models your key can use…');
    const listed = rankModels(await listModels(useKey));
    const order = [...(model ? [model] : []), ...listed, ...FALLBACKS].filter((m, i, a) => a.indexOf(m) === i).slice(0, 5);
    const t0 = Date.now(), skip = [404, 429, 500, 502, 503, 504];
    let used = null, last = null, tried = 0;
    for (const m of order) {
      if (Date.now() - t0 > 70000) break;
      say('Testing ' + m + '…'); tried++;
      const r = await test(m);
      if (r.ok) { used = m; break; }
      last = r;
      if (!(skip.includes(r.status) || r.timeout)) break; // bad key / no internet: other models won't help
    }
    if (!used) {
      if (last && (last.status >= 500 || last.timeout || last.status === 429) && tried > 1)
        return { ok: false, error: `Google is overloaded or slow right now (tried ${tried} models). This is temporary, so wait a few minutes and try again.` };
      return last || { ok: false, error: 'No Gemini model is available for this key.' };
    }
    const s = readSet();
    s.model = used;
    if (key) {
      if (safeStorage.isEncryptionAvailable()) { s.key = safeStorage.encryptString(key).toString('base64'); s.enc = true; }
      else { s.key = key; s.enc = false; }
    }
    fs.mkdirSync(path.dirname(SETFILE()), { recursive: true });
    write(SETFILE(), s);
    return { ok: true, model: used };
  } finally { saving = false; }
});

ipcMain.handle('ai:clearKey', () => { const s = readSet(); delete s.key; delete s.enc; write(SETFILE(), s); return true; });
ipcMain.handle('ai:openKeyPage', () => shell.openExternal('https://aistudio.google.com/apikey'));

ipcMain.handle('ai:ask', async (_, p) => {
  const key = getKey();
  if (!key) return { ok: false, error: 'No API key saved yet.' };
  if (!p || typeof p.system !== 'string' || !Array.isArray(p.contents)) return { ok: false, error: 'Bad request.' };
  if (JSON.stringify(p).length > 250000) return { ok: false, error: 'Too much data to send. Try completing or deleting some old tasks.' };
  const body = {
    systemInstruction: { parts: [{ text: p.system }] },
    contents: p.contents,
    tools: TOOLS,
    toolConfig: { functionCallingConfig: { mode: 'AUTO' } },
    generationConfig: { maxOutputTokens: 8192 }
  };
  const cur = getModel();
  let r = await gemini(body, key, cur, 90000);
  if (!r.ok && [500, 502, 503, 504].includes(r.status)) { await new Promise(res => setTimeout(res, 2000)); r = await gemini(body, key, cur, 90000); }
  if (!r.ok && r.status === 404) { // the saved model was retired: switch to one that exists
    const alt = rankModels(await listModels(key)).find(m => m !== cur);
    if (alt) {
      const r2 = await gemini(body, key, alt, 90000);
      if (r2.ok) { const st = readSet(); st.model = alt; write(SETFILE(), st); return r2; }
    }
  }
  if (!r.ok && r.status === 429) { // each Gemini model has its own quota: try the others before giving up
    for (const m of rankModels(await listModels(key)).filter(x => x !== cur).slice(0, 2)) {
      const r3 = await gemini(body, key, m, 60000);
      if (r3.ok) return r3;
      if (r3.status !== 429) break;
    }
  }
  return r;
});

// ───────── Frameless window: title bar buttons and edge resizing (the page draws the bar, see #tb in index.html) ─────────
const winOf = e => BrowserWindow.fromWebContents(e.sender);
ipcMain.handle('win:minimize', e => { const w = winOf(e); if (w) w.minimize(); });
ipcMain.handle('win:toggleMax', e => { const w = winOf(e); if (!w) return false; w.isMaximized() ? w.unmaximize() : w.maximize(); return w.isMaximized(); });
ipcMain.handle('win:close', e => { const w = winOf(e); if (w) w.close(); });
ipcMain.handle('win:isMax', e => { const w = winOf(e); return !!w && w.isMaximized(); });
// Resizing: the page sends the press (start) and then how far the pointer moved since it, per edge. Bounds are always computed from the start rectangle.
let resizeFrom = null;
ipcMain.on('win:resizeStart', e => { const w = winOf(e); resizeFrom = w && !w.isMaximized() && !w.isFullScreen() ? w.getBounds() : null; });
ipcMain.on('win:resize', (e, edge, dx, dy) => {
  const w = winOf(e), b = resizeFrom;
  if (!w || !b || !/^(n|s|e|w|ne|nw|se|sw)$/.test(edge) || !Number.isFinite(dx) || !Number.isFinite(dy)) return;
  const [minW, minH] = w.getMinimumSize();
  let { x, y, width, height } = b;
  if (edge.includes('e')) width = Math.max(minW, b.width + dx);
  if (edge.includes('s')) height = Math.max(minH, b.height + dy);
  if (edge.includes('w')) { width = Math.max(minW, b.width - dx); x = b.x + b.width - width; }
  if (edge.includes('n')) { height = Math.max(minH, b.height - dy); y = b.y + b.height - height; }
  w.setBounds({ x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) });
});

// One-time migration: copy data from the old "courses-board" folder
function migrate() {
  try {
    const old = path.join(app.getPath('appData'), 'courses-board', 'data.json');
    if (!fs.existsSync(FILE()) && fs.existsSync(old)) {
      fs.mkdirSync(path.dirname(FILE()), { recursive: true });
      fs.copyFileSync(old, FILE());
    }
  } catch {}
}

app.whenReady().then(() => {
  migrate();
  const w = new BrowserWindow({ width: 1280, height: 820, minWidth: 760, minHeight: 540, frame: false, resizable: true, autoHideMenuBar: true, title: 'Level Up', show: false,
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: { preload: path.join(__dirname, 'preload.js') } });
  w.on('maximize', () => w.webContents.send('win:state', true));
  w.on('unmaximize', () => w.webContents.send('win:state', false));
  w.once('ready-to-show', () => w.show()); // show after the first paint so the saved theme never flashes the wrong colours
  setTimeout(() => { if (!w.isDestroyed() && !w.isVisible()) w.show(); }, 3000); // safety net
  w.loadFile('index.html');
});
app.on('window-all-closed', () => app.quit());