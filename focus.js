/* Level Up · Focus timer. A Pomodoro cycle (focus / short break / long break) that lives in S.focus, so it survives view changes
   and restarts: a running timer stores its end time, not a counter. A finished focus session pays XP, logs the minutes against the
   selected task and counts for the streak. Reads index.html globals at call time (S, V, TK, find, key, lvl, save, render, toast, CH, WORLD). */
(function () {
  "use strict";
  const MODES = { f: "Focus", s: "Short break", l: "Long break" }, TITLE0 = document.title;
  const XP_PER_MIN = .4;                                        // 25 min = +10 XP, about one easy task

  /* ───── state ───── */
  const DEF = () => ({ cfg: { f: 25, s: 5, l: 15, every: 4, auto: false, sound: true }, mode: "f", run: null, cycle: 0, sel: null, log: [] });
  const num = (v, a, b, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  function norm(f) {
    const d = DEF(); if (!f || typeof f !== "object") return d;
    const c = f.cfg || {}; d.cfg = { f: num(c.f, 1, 180, 25), s: num(c.s, 1, 60, 5), l: num(c.l, 1, 120, 15), every: num(c.every, 2, 8, 4), auto: !!c.auto, sound: c.sound !== false };
    d.mode = MODES[f.mode] ? f.mode : "f"; d.cycle = Math.max(0, +f.cycle || 0) | 0; d.sel = typeof f.sel === "string" ? f.sel : null;
    const r = f.run; if (r && MODES[r.mode] && +r.total > 0) d.run = { mode: r.mode, total: Math.round(r.total), paused: !!r.paused, left: Math.max(0, Math.round(r.left) || 0), end: +r.end || 0, task: typeof r.task === "string" ? r.task : null };
    d.log = (Array.isArray(f.log) ? f.log : []).filter(e => e && +e.t > 0 && +e.m > 0).slice(-400).map(e => ({ t: +e.t, m: +e.m, k: e.k || null, c: e.c || null }));
    return d;
  }
  const F = () => S.focus, cfg = () => F().cfg, secs = m => cfg()[m] * 60;
  const left = () => { const r = F().run; return !r ? secs(F().mode) : r.paused ? r.left : Math.max(0, Math.ceil((r.end - Date.now()) / 1000)); };
  const total = () => F().run ? F().run.total : secs(F().mode);
  const curMode = () => F().run ? F().run.mode : F().mode;
  const fmt = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  const task = () => { const t = F().sel && TK(F().sel); return t && t.s !== 2 ? t : null; };

  /* ───── sound + notification (no files: WebAudio and the Notification API) ───── */
  let ac = null;
  const unlock = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) { /* no audio, fine */ } };
  const beep = notes => { if (!cfg().sound || !ac) return; const t0 = ac.currentTime; notes.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = t0 + i * .17; o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.1, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .15); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .16); }); };
  const notify = (title, body) => { try { if (!window.Notification) return; if (Notification.permission === "granted") new Notification(title, { body, silent: true }); else if (Notification.permission === "default") Notification.requestPermission(); } catch (e) { /* ignore */ } };

  /* ───── actions ───── */
  const refresh = () => render();
  function start() {
    unlock(); const f = F();
    if (f.run && f.run.paused) { f.run.end = Date.now() + f.run.left * 1000; f.run.paused = false; }
    else if (!f.run) { const t = secs(f.mode); f.run = { mode: f.mode, total: t, left: t, end: Date.now() + t * 1000, paused: false, task: f.mode === "f" && task() ? f.sel : null }; }
    save(); refresh();
  }
  function pause() { const r = F().run; if (!r || r.paused) return; r.left = Math.max(0, Math.ceil((r.end - Date.now()) / 1000)); r.paused = true; save(); refresh(); }
  function reset() { F().run = null; save(); refresh(); }
  function setMode(m) { if (F().run || !MODES[m]) return; F().mode = m; save(); refresh(); }
  function pick(id) { F().sel = id; if (F().run && F().run.mode === "f") F().run.task = id; save(); }
  function open(id) { if (id) { pick(id); if (!F().run) F().mode = "f"; } V = "focus"; render(); }   /* choosing a task means you want a focus sprint */
  function finish(reward) {                                     // timer ran out (reward) or was skipped
    const f = F(), r = f.run, m = r ? r.mode : f.mode; if (!r) return;
    if (reward && m === "f") {
      const mins = Math.max(1, Math.round(r.total / 60)), xp = Math.max(1, Math.round(mins * XP_PER_MIN)), l = lvl(); S.xp += xp;
      const k = key(new Date()); if (!S.days.includes(k)) S.days.push(k);
      const t = r.task && TK(r.task), cc = t && find(t.id) && find(t.id)[0]; if (t) t.fm = (t.fm || 0) + mins;
      f.log.push({ t: Date.now(), m: mins, k: t ? t.id : null, c: cc ? cc.id : null }); if (f.log.length > 400) f.log.splice(0, f.log.length - 400);
      f.cycle++; toast(lvl() > l ? `LEVEL UP! LVL ${lvl()}` : `Focus complete · +${xp} XP`, null, 3000);
      beep([523, 659, 784, 1047]); notify("Focus session complete", `+${xp} XP · time for a ${f.cycle % f.cfg.every === 0 ? "long" : "short"} break`);
    } else if (reward) { toast("Break over · ready to focus?", null, 3000); beep([784, 659]); notify("Break over", "Ready for the next focus session?"); }
    f.run = null; f.mode = m === "f" ? (f.cycle % f.cfg.every === 0 ? "l" : "s") : "f";
    if (f.cfg.auto && reward) { start(); return; }
    save(); refresh();
  }
  const skip = () => finish(false);

  /* ───── ticking: updates the clock in place, never re-renders the page ───── */
  function paint() {
    const l = left(), r = F().run, t = $("ftime");
    if (t) { t.textContent = fmt(l); const n = document.querySelectorAll("#fbar i"), tot = total(); n.forEach((s, i) => s.classList.toggle("on", i < Math.ceil(l / tot * n.length - 1e-9))); }
    const c = $("fchipt"); if (c) c.textContent = fmt(l);
    document.title = r ? `${fmt(l)} · ${MODES[r.mode]}${r.paused ? " (paused)" : ""}` : TITLE0;
  }
  function tick() { if (typeof S === "undefined" || !S.focus) return; const r = F().run; if (!r) { if (document.title !== TITLE0) document.title = TITLE0; return; } if (r.paused) return; if (left() <= 0) { finish(true); return; } paint(); }
  setInterval(tick, 500);
  /* after loading a save: a session that ended while the app was closed counts as done */
  function ready() { const r = F().run; if (r && !r.paused && r.end <= Date.now()) finish(true); else paint(); }

  /* ───── views ───── */
  const chip = () => { const r = F().run; if (!r) return ""; return `<button class="fchip ${r.mode}${r.paused ? " p" : ""}" data-go="focus" title="${MODES[r.mode]}${r.paused ? " (paused)" : ""}"><b>${ico("focus")}</b><span id="fchipt">${fmt(left())}</span></button>`; };
  const dayKey = t => key(new Date(t));
  function stats() {
    const log = F().log, today = dayKey(Date.now()), days = [];
    for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = key(d); days.push({ k, l: d.toLocaleDateString(undefined, { weekday: "narrow" }), m: log.filter(e => dayKey(e.t) === k).reduce((a, e) => a + e.m, 0) }); }
    const todayLog = log.filter(e => dayKey(e.t) === today), max = Math.max(30, ...days.map(d => d.m));
    return { tm: todayLog.reduce((a, e) => a + e.m, 0), ts: todayLog.length, all: log.reduce((a, e) => a + e.m, 0), days, max };
  }
  const stepper = (k, label, step, unit) => `<div class="fstep"><span>${label}</span><button data-f="dec" data-k="${k}" aria-label="Less ${label}">−</button><b>${cfg()[k]}</b><button data-f="inc" data-k="${k}" data-s="${step}" aria-label="More ${label}">+</button><small>${unit}</small></div>`;
  function shell() {
    const f = F(), r = f.run, mode = curMode(), l = left(), tot = total(), segs = Math.max(5, Math.min(30, Math.ceil(tot / 60))), st = stats(), t = task();
    const running = r && !r.paused, filled = Math.ceil(l / tot * segs - 1e-9), n = (f.cycle % f.cfg.every);
    const opts = S.c.map(c => { const ts = c.t.filter(x => x.s !== 2); return ts.length ? `<optgroup label="${esc(c.n)}">${ts.map(x => `<option value="${x.id}"${f.sel === x.id ? " selected" : ""}>${esc(x.x.slice(0, 60))}</option>`).join("")}</optgroup>` : ""; }).join("");
    return `<div class="fw"><div class="dh"><div class="dl"><h2>Focus</h2><span class="mu sm">Work in sprints, rest between them. Every finished sprint pays XP and counts for your streak.</span></div></div>
<div class="fgrid"><section class="card2 fmain ${mode}"><div class="ftabs" role="tablist">${Object.keys(MODES).map(m => `<button role="tab" aria-selected="${m === mode}" class="${m === mode ? "on" : ""}" data-f="mode" data-m="${m}"${r ? " disabled" : ""}>${MODES[m]} ${cfg()[m]}</button>`).join("")}</div>
<div class="fscene ${running ? "work" : r ? "rest" : "idle"}"><div class="fhero">${CH.hero(S.char)}</div><div class="fcamp" id="fcamp"></div></div>
<div class="ftime" id="ftime" aria-live="off">${fmt(l)}</div><div class="fmode">${MODES[mode]}${mode === "f" ? ` · sprint ${n + 1} of ${f.cfg.every}` : ""}${r && r.paused ? " · paused" : ""}</div>
<div class="fbar" id="fbar" aria-hidden="true">${Array.from({ length: segs }, (_, i) => `<i class="${i < filled ? "on" : ""}"></i>`).join("")}</div>
<div class="fctl">${running ? `<button class="big" data-f="pause">Pause</button>` : `<button class="g big" data-f="start">${r ? "Resume" : mode === "f" ? "Start focus" : "Start break"}</button>`}${r ? `<button data-f="reset">Reset</button><button data-f="skip">Skip</button>` : ""}</div>
${mode === "f" ? `<div class="ftask"><label for="fsel">Working on</label><select id="fsel" data-fsel><option value="">No specific task</option>${opts}</select>${t ? `<button class="g" data-a="nd" data-id="${t.id}" title="Mark this task done">${ico("done", "ib")}Done</button>` : ""}</div>${t && t.fm ? `<div class="mu sm">${t.fm} min focused on this task so far</div>` : ""}` : `<div class="mu sm ftip">${mode === "s" ? "Stand up, drink some water, look at something far away." : "A proper break. Walk around, eat something, step away from the screen."}</div>`}</section>
<aside class="fside"><section class="card2 fst"><h3>Today</h3><div class="fnums"><div><b>${st.tm}</b><small>min focused</small></div><div><b>${st.ts}</b><small>sprints</small></div><div><b>${Math.round(st.all / 60 * 10) / 10}</b><small>hours total</small></div></div>
<div class="fweek" aria-label="Minutes focused, last 7 days">${st.days.map(d => `<div title="${d.k}: ${d.m} min"><i style="height:${Math.max(d.m ? 6 : 2, d.m / st.max * 100)}%"></i><small>${d.l}</small></div>`).join("")}</div></section>
<section class="card2 fst"><h3>Timer</h3>${stepper("f", "Focus", 5, "min")}${stepper("s", "Short break", 1, "min")}${stepper("l", "Long break", 5, "min")}${stepper("every", "Long break after", 1, "sprints")}
<div class="frow"><button class="${cfg().auto ? "on" : ""}" data-f="tog" data-k="auto" aria-pressed="${cfg().auto}">Auto-start next</button><button class="${cfg().sound ? "on" : ""}" data-f="tog" data-k="sound" aria-pressed="${cfg().sound}">Sound</button></div></section></aside></div></div>`;
  }
  function campfire() {                                       // own little pixel campfire, flames flicker via CSS while a sprint runs
    const P = WORLD.Painter(36, 34, 3), { rc, tri } = P;
    for (let i = 0; i < 10; i++) { rc(7 + i, 28 - (i * .6 | 0), 3, 2, "#6a4426"); rc(26 - i, 28 - (i * .6 | 0), 3, 2, "#7a5230"); }
    rc(8, 29, 20, 3, "#4a2e16");
    tri(18, 27, 9, 20, "#d8401a"); tri(18, 27, 6, 15, "#f2902a"); tri(18, 27, 3, 10, "#ffd060"); rc(17, 17, 2, 2, "#fff6c0");
    [[7, 12], [29, 14], [12, 6], [24, 5]].forEach(([x, y]) => rc(x, y, 1, 1, "#ffd060"));
    return P.canvas();
  }
  function post() { const h = $("fcamp"); if (h && window.WORLD) h.appendChild(campfire()); paint(); }

  /* ───── input ───── */
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-f]"); if (!b || b.disabled) return; const a = b.dataset.f, k = b.dataset.k, c = cfg();
    if (a === "start") start(); else if (a === "pause") pause(); else if (a === "reset") reset(); else if (a === "skip") skip(); else if (a === "mode") setMode(b.dataset.m);
    else if (a === "inc" || a === "dec") { const step = +b.dataset.s || 1, lim = { f: [1, 180], s: [1, 60], l: [1, 120], every: [2, 8] }[k], st = a === "inc" ? step : -(k === "f" || k === "l" ? 5 : 1); c[k] = Math.min(lim[1], Math.max(lim[0], c[k] + st)); save(); refresh(); }
    else if (a === "tog") { c[k] = !c[k]; if (k === "sound" && c.sound) { unlock(); beep([659]); } save(); refresh(); }
  });
  document.addEventListener("change", e => { const s = e.target.closest("[data-fsel]"); if (s) { pick(s.value || null); refresh(); } });
  document.addEventListener("keydown", e => { if (V !== "focus" || e.code !== "Space" || e.target.closest("input,select,textarea,button,dialog")) return; e.preventDefault(); const r = F().run; if (r && !r.paused) pause(); else start(); });

  window.FOCUS = { norm, shell, post, chip, ready, open, pick, start, pause, reset, skip, tick, finish, left, fmt, state: F };
})();