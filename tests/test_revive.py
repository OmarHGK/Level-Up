"""A new course revives a defeated boss: banner + toast, rematch reward, kill count, title stays."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from harness import App; import fixtures
ev = lambda A, js: A.page.evaluate(js)
d = fixtures.save("evergreen", 3)
for c in d["c"]:
    for t in c["t"]: t["s"] = 2; t["g"] = 1
d["final"] = {"defeated": True, "at": 1700000000000, "kills": 1}
with App(save=d, theme="evergreen") as A:
    pg = A.page; ev(A, "V='quest';render()"); pg.wait_for_timeout(400)
    assert ev(A, "S.final.defeated") is True and pg.locator(".wrev").count() == 0 and pg.locator(".wplate.gate.defeated").count() == 1   # loading a defeated save never revives
    assert "Boss Slayer" in pg.locator(".pc .rk").inner_text()
    # creating a course (here through the world's Edit mode) revives the boss
    pg.click('[data-w=edit]'); pg.click('[data-w=cnew]'); pg.wait_for_selector("#dlg[open]"); pg.fill("#di", "Physics"); pg.click("#dlg button.g"); pg.wait_for_timeout(500)
    assert ev(A, "S.final.defeated") is False and ev(A, "S.final.kills") == 1 and ev(A, "__saved.final.defeated") is False
    assert "BOSS REVIVED" in pg.locator("#tstack").inner_text()
    pg.click('[data-w=edit]'); pg.wait_for_timeout(300)
    assert pg.locator(".wrev").count() == 1 and "Verdant Colossus" in pg.locator(".wrev").inner_text()
    assert pg.locator(".wplate.gate.ready").count() == 1 and "REVIVED" in pg.locator(".wplate.gate").inner_text()
    assert "Boss Slayer" in pg.locator(".pc .rk").inner_text()                       # the title is kept
    pg.locator('.wrev [data-w=rvx]').click(); pg.wait_for_timeout(200); assert pg.locator(".wrev").count() == 0
    # a task in the new zone locks the gate; clearing it brings the prompt back
    ev(A, "S.c[3].t.push({id:'nw',x:'Lab 1',s:0,p:1,d:1});go()"); pg.wait_for_timeout(300)
    assert pg.locator(".wplate.gate.locked").count() == 1 and "REVIVED" in pg.locator(".wplate.gate").inner_text()
    ev(A, "S.c[3].t[0].s=2;go()"); pg.wait_for_timeout(700); assert pg.locator(".wmodal").count() == 1
    xp = ev(A, "S.xp"); pg.click('[data-cs=yes]'); pg.wait_for_timeout(300); pg.click(".cs-skip"); pg.wait_for_timeout(300)
    assert "BOSS DEFEATED AGAIN" in pg.locator(".cs-card").inner_text() and ev(A, "S.xp") == xp + 250 and ev(A, "S.final.kills") == 2 and ev(A, "S.final.defeated") is True
    pg.click("[data-cs=done]"); pg.wait_for_timeout(300)
    # and again: another course, another revival
    ev(A, "mkCourse('Ethics');go()"); pg.wait_for_timeout(300); assert ev(A, "S.final.defeated") is False and ev(A, "S.final.kills") == 2
    assert A.errors == [], A.errors
# first kill keeps the original reward
d2 = fixtures.save("evergreen", 2)
for c in d2["c"]:
    for t in c["t"]: t["s"] = 2; t["g"] = 1
with App(save=d2, theme="evergreen") as A:
    pg = A.page; ev(A, "V='quest';render();WORLD.prompt()"); pg.wait_for_timeout(200); xp = ev(A, "S.xp"); pg.click('[data-cs=yes]'); pg.wait_for_timeout(200); pg.click(".cs-skip"); pg.wait_for_timeout(300)
    assert "SEMESTER CLEARED" in pg.locator(".cs-card").inner_text() and ev(A, "S.xp") == xp + 500 and ev(A, "S.final.kills") == 1
print("revive ok")
