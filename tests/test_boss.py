"""Step 6: final boss gate, prompt, cutscene, S.final persistence, re-lock, reduced motion."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from harness import App; import fixtures
ev = lambda A, js: A.page.evaluate(js)
def almost_cleared(th="evergreen"):
    d = fixtures.save(th, 3)
    for c in d["c"]:
        for t in c["t"]: t["s"] = 2; t["g"] = 1
    d["c"][2]["t"][0]["s"] = 0; d["c"][2]["t"][0].pop("g", None); d["rm"] = {"n": [], "e": []}; d["lz"] = "c2"
    return d
with App(save=almost_cleared(), theme="evergreen") as A:
    pg = A.page; ev(A, "V='quest';render()"); pg.wait_for_timeout(300)
    assert pg.locator(".wplate.gate.locked").count() == 1 and pg.locator(".wmodal").count() == 0   # no prompt on load / while a zone is open
    pg.locator('.wplate.gate').dispatch_event('click'); pg.wait_for_timeout(100); assert pg.locator(".wmodal").count() == 0 and ev(A, "S.final.defeated") is False   # sealed gate does nothing
    xp0 = ev(A, "S.xp")
    # clear the last quest -> prompt
    pg.locator('.wz[data-z="c2"]').click(); pg.wait_for_timeout(200)
    pg.locator('.wst:not(.done) .wsb').first.click(); pg.locator('#wpn [data-a=nd]').click(); pg.wait_for_timeout(700)
    assert pg.locator(".wmodal").count() == 1 and "ready to fight the boss" in pg.locator(".wmodal").inner_text()
    pg.locator('[data-cs=no]').click(); assert pg.locator(".wmodal").count() == 0
    assert ev(A, "S.final.defeated") is False
    xp1 = ev(A, "S.xp")
    # NO keeps the gate open: back on the map, ready; click starts the fight again (prompt), YES plays the cutscene
    pg.locator('[data-w=back]').click(); pg.wait_for_timeout(300)
    assert pg.locator(".wplate.gate.ready").count() == 1
    pg.locator('.wplate.gate').click(); pg.wait_for_timeout(100); assert pg.locator(".wmodal").count() == 1
    pg.locator('[data-cs=yes]').click(); pg.wait_for_timeout(2000)
    assert pg.locator(".wcut").count() == 1 and pg.locator(".cs-skip").count() == 1 and ev(A, "S.final.defeated") is False   # playing, nothing granted yet
    pg.screenshot(path="/home/claude/cut-mid.png")
    pg.wait_for_timeout(1300); pg.screenshot(path="/home/claude/cut-shatter.png")
    pg.locator(".cs-skip").click(); pg.wait_for_timeout(200)
    assert pg.locator(".cs-card").count() == 1 and ev(A, "S.xp") == xp1 + 500 and ev(A, "S.final.defeated") is True and ev(A, "S.final.at") > 0
    assert ev(A, "__saved.final.defeated") is True
    pg.screenshot(path="/home/claude/cut-card.png")
    pg.locator('[data-cs=done]').click(); pg.wait_for_timeout(300); assert pg.locator(".wcut").count() == 0
    assert pg.locator(".wplate.gate.defeated").count() == 1 and "Boss Slayer" in pg.locator(".pc .rk").inner_text()
    # persists across restart; replay gives no second reward
    A.reload(); ev(A, "V='quest';render()"); pg.wait_for_timeout(300)
    assert ev(A, "S.final.defeated") is True and pg.locator(".wplate.gate.defeated").count() == 1 and pg.locator(".wmodal").count() == 0
    xp2 = ev(A, "S.xp"); pg.locator('.wplate.gate').click(); pg.wait_for_timeout(200); pg.keyboard.press("Escape"); pg.wait_for_timeout(200)   # Esc skips to the end card
    assert pg.locator(".cs-card").count() == 1 and "REPLAY" in pg.locator(".cs-card").inner_text() and ev(A, "S.xp") == xp2
    pg.keyboard.press("Escape"); pg.wait_for_timeout(300); assert pg.locator(".wcut").count() == 0
    # new task: gate re-locks but the boss stays defeated, and clearing again does not re-prompt
    ev(A, "S.c[0].t.push({id:'n1',x:'More',s:0,p:1,d:1});go()"); pg.wait_for_timeout(300)
    assert pg.locator(".wplate.gate.locked").count() == 1 and ev(A, "S.final.defeated") is True
    ev(A, "S.c[0].t.find(t=>t.id==='n1').s=2;go()"); pg.wait_for_timeout(700)
    assert pg.locator(".wmodal").count() == 0 and pg.locator(".wplate.gate.defeated").count() == 1 and A.errors == [], A.errors
# natural playthrough reaches the end card on its own
with App(save=almost_cleared("neon"), theme="neon") as A:
    pg = A.page; ev(A, "V='quest';render();S.c.forEach(c=>c.t.forEach(t=>t.s=2));go();WORLD.prompt()"); pg.wait_for_timeout(300)
    pg.locator('[data-cs=yes]').click(); pg.wait_for_selector(".cs-card", timeout=14000)   # the whole fight plays out on its own
    assert pg.locator(".cs-card").count() == 1 and ev(A, "S.final.defeated") is True and A.errors == [], A.errors
# reduced motion: straight to the end card
with App(save=almost_cleared(), theme="evergreen", reduced=True) as A:
    pg = A.page; ev(A, "V='quest';render();S.c.forEach(c=>c.t.forEach(t=>t.s=2));go();WORLD.prompt()"); pg.wait_for_timeout(300)
    pg.locator('[data-cs=yes]').click(); pg.wait_for_timeout(150)
    assert pg.locator(".cs-card").count() == 1 and pg.locator(".cs-skip").count() == 1 and ev(A, "S.final.defeated") is True
print("boss ok")
