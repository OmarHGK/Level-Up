"""Focus timer: cycle, XP, task link, persistence, stats, settings, entry points."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from harness import App; import fixtures
ev = lambda A, js: A.page.evaluate(js)
def expire(A): ev(A, "S.focus.run.end=Date.now()-5;FOCUS.tick()"); A.page.wait_for_timeout(200)
with App(save=fixtures.save("evergreen", 3), theme="evergreen") as A:
    pg = A.page; ev(A, "V='focus';render()"); pg.wait_for_timeout(300)
    assert pg.locator('.nvs .nv[data-go=focus]').count() == 1 and pg.locator(".ftime").inner_text() == "25:00" and pg.locator(".fchip").count() == 0
    assert pg.locator("#fbar i").count() == 25 and pg.locator("#fbar i.on").count() == 25
    # start on a chosen task: chip appears in the nav on every view, clock runs
    pg.select_option("#fsel", "b3"); assert ev(A, "S.focus.sel") == "b3"
    pg.click('[data-f=start]'); pg.wait_for_timeout(300)
    assert ev(A, "S.focus.run.mode") == "f" and ev(A, "S.focus.run.task") == "b3" and pg.locator(".fchip").count() == 1
    ev(A, "V='dash';render()"); pg.wait_for_timeout(200); assert pg.locator(".fchip").count() == 1 and ":" in pg.locator("#fchipt").inner_text()   # timer follows you around
    pg.click('.fchip'); pg.wait_for_timeout(200); assert ev(A, "V") == "focus"
    # pause freezes the clock, resume continues, reset stops without reward
    pg.click('[data-f=pause]'); pg.wait_for_timeout(1300); l1 = ev(A, "FOCUS.left()"); pg.wait_for_timeout(1200); assert ev(A, "FOCUS.left()") == l1 and ev(A, "S.focus.run.paused") is True
    pg.click('[data-f=start]'); pg.wait_for_timeout(200); assert ev(A, "S.focus.run.paused") is False
    xp = ev(A, "S.xp"); pg.click('[data-f=reset]'); pg.wait_for_timeout(200); assert ev(A, "S.focus.run") is None and ev(A, "S.xp") == xp and ev(A, "S.focus.log.length") == 0
    # a finished sprint: +10 XP, logged, minutes land on the task, streak counted, switches to a short break
    pg.click('[data-f=start]'); pg.wait_for_timeout(200); ev(A, "S.days=[]"); expire(A)
    assert ev(A, "S.xp") == xp + 10 and ev(A, "S.focus.log.length") == 1 and ev(A, "S.focus.log[0].m") == 25 and ev(A, "S.focus.log[0].k") == "b3" and ev(A, "S.focus.log[0].c") == "c1"
    assert ev(A, "TK('b3').fm") == 25 and ev(A, "S.days.length") == 1 and ev(A, "S.focus.mode") == "s" and ev(A, "S.focus.run") is None and ev(A, "S.focus.cycle") == 1
    assert "Focus complete" in pg.locator("#tstack").inner_text() and pg.locator(".ftime").inner_text() == "05:00" and "25 min focused on this task" not in pg.locator("body").inner_text()
    # break: no reward, then back to focus
    xp2 = ev(A, "S.xp"); pg.click('[data-f=start]'); pg.wait_for_timeout(200); expire(A); assert ev(A, "S.xp") == xp2 and ev(A, "S.focus.mode") == "f"
    # the 4th sprint earns the long break
    for _ in range(3): pg.click('[data-f=start]'); pg.wait_for_timeout(150); expire(A); pg.click('[data-f=start]'); pg.wait_for_timeout(150); expire(A) if ev(A, "S.focus.mode") != "f" else None
    ev(A, "S.focus.mode='f';S.focus.cycle=3;render()"); pg.click('[data-f=start]'); pg.wait_for_timeout(150); expire(A); assert ev(A, "S.focus.mode") == "l" and ev(A, "S.focus.cycle") == 4
    # stats reflect the log
    ev(A, "S.focus.mode='f';render()"); pg.wait_for_timeout(200); assert int(pg.locator(".fnums b").nth(1).inner_text()) == ev(A, "S.focus.log.length") and pg.locator(".fweek div").count() == 7
    assert A.errors == [], A.errors
with App(save=fixtures.save("neon", 3), theme="neon") as A:           # settings, persistence, entry from the quest map
    pg = A.page; ev(A, "V='focus';render()"); pg.wait_for_timeout(200)
    pg.click('[data-f=inc][data-k=f]'); assert ev(A, "S.focus.cfg.f") == 30 and pg.locator(".ftime").inner_text() == "30:00"
    pg.click('[data-f=dec][data-k=s]'); assert ev(A, "S.focus.cfg.s") == 4
    pg.click('[data-f=tog][data-k=auto]'); assert ev(A, "S.focus.cfg.auto") is True
    pg.click('[data-f=mode][data-m=l]'); assert ev(A, "S.focus.mode") == "l"; pg.click('[data-f=mode][data-m=f]')
    pg.click('[data-f=start]'); pg.wait_for_timeout(200); A.reload(); pg.wait_for_timeout(400)
    assert ev(A, "S.focus.run.mode") == "f" and ev(A, "S.focus.cfg.f") == 30 and 1790 <= ev(A, "FOCUS.left()") <= 1800 and pg.locator(".fchip").count() == 1   # survives a restart
    ev(A, "S.focus.run.end=Date.now()-1000;save()"); xp = ev(A, "S.xp"); A.reload(); pg.wait_for_timeout(500)
    assert ev(A, "S.xp") == xp + 12 and ev(A, "S.focus.run") is not None and ev(A, "S.focus.run.mode") == "s"    # ended while closed: counted, and auto-start began the break
    ev(A, "S.focus.run=null;S.focus.cfg.auto=false;V='quest';WORLD.state.z='c1';render()"); pg.wait_for_timeout(500)
    pg.locator('.wst:not(.done) .wsb').first.click(); pg.click('[data-w=focus]'); pg.wait_for_timeout(300)
    assert ev(A, "V") == "focus" and ev(A, "S.focus.sel") is not None and ev(A, "document.getElementById('fsel').value") == ev(A, "S.focus.sel")
    pg.screenshot(path="/home/claude/focus.png")
    pg.click('.ftask [data-a=nd]'); pg.wait_for_timeout(300); assert ev(A, "TK(S.focus.sel).s") == 2           # mark it done from here
    assert A.errors == [], A.errors
# old saves and bad data load cleanly
with App(save={"c": [], "xp": 5, "focus": {"cfg": {"f": 9999, "every": "x"}, "run": {"mode": "zz", "total": -1}, "log": [{"t": "no"}], "mode": "q"}}, theme="evergreen") as A:
    assert ev(A, "S.focus.cfg.f") == 180 and ev(A, "S.focus.cfg.every") == 4 and ev(A, "S.focus.run") is None and ev(A, "S.focus.log.length") == 0 and ev(A, "S.focus.mode") == "f" and A.errors == [], A.errors
print("focus ok")
