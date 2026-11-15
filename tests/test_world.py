"""Steps 3-4: world map + zone trail (Evergreen). Run: python3 tests/test_world.py"""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from harness import App; import fixtures
def ev(A, js): return A.page.evaluate(js)
with App(save=fixtures.save("evergreen", 5), theme="evergreen") as A:
    pg = A.page; ev(A, "V='quest';render()"); pg.wait_for_timeout(400)
    # world map: one zone per course, all enterable, final-boss gate locked (zones not all cleared)
    assert pg.locator(".wz").count() == 5 and pg.locator(".wplate.gate.locked").count() == 1
    assert pg.locator(".wplate.gate[aria-disabled=true]").count() == 1
    # enter ANY zone, not just the first open one: Networks (c2, untouched)
    pg.locator('.wz[data-z="c2"]').click(); pg.wait_for_timeout(300)
    assert ev(A, "WORLD.state.z") == "c2" and ev(A, "S.lz") == "c2" and ev(A, "__saved.lz") == "c2"
    assert pg.locator(".wst:not(.chest)").count() == 4
    pg.locator('[data-w=back]').click(); assert ev(A, "WORLD.state.z") is None
    # zone trail: landmark per task, locked ones dimmed, select -> panel, Start, Done awards XP
    pg.locator('.wz[data-z="c1"]').click(); pg.wait_for_timeout(300)
    assert pg.locator(".wst.done:not(.chest)").count() == 2 and pg.locator(".wst.lock").count() >= 2
    assert pg.locator(".wban").count() == 3 and pg.locator(".wtorch").count() == 3 and pg.locator(".wfog").count() == 1   # priority banners, due torches, overdue fog
    pg.locator('.wst:not(.done):not(.lock) .wsb').first.click(); assert pg.locator("#wpn:not([hidden])").count() == 1
    xp0 = ev(A, "S.xp"); pg.locator('#wpn [data-a=nd]').click(); pg.wait_for_timeout(300)
    assert ev(A, "S.xp") == xp0 + 25 and ev(A, "TK('b2').s") == 2, ev(A, "S.xp")
    assert ev(A, "isOpen({id:'b3'})") is True            # prerequisite done -> Indexing lab now open (old isOpen rule)
    pg.locator('.wst:not(.done):not(.lock) .wsb').first.click(); pg.locator('#wpn [data-w=start]').click(); pg.wait_for_timeout(200)
    assert ev(A, "TK('b3').s") == 1
    # zone cleared when all done; 0-task course counts as cleared; adding a task re-opens
    ev(A, "S.c[1].t.forEach(t=>t.s=2);S.c[2].t=[];S.c[3].t=[];S.c[4].t=[];S.c[0].t.forEach(t=>t.s=2);go()"); pg.wait_for_timeout(200)
    assert ev(A, "WORLD.allCleared()") is True and pg.locator(".wst.chest.done").count() == 1
    ev(A, "WORLD.state.z=null;render()"); pg.wait_for_timeout(300); assert pg.locator(".wplate.gate.ready").count() == 1
    ev(A, "S.c[2].t.push({id:'new',x:'New',s:0,p:1,d:1});go()"); pg.wait_for_timeout(200)
    assert ev(A, "WORLD.allCleared()") is False and pg.locator(".wplate.gate.locked").count() == 1       # new task re-locks the gate
    assert A.errors == [], A.errors
# many courses: 12 zones, slots stable, map scrolls horizontally instead of squeezing
with App(save=fixtures.save("evergreen", 12), theme="evergreen") as A:
    ev(A, "V='quest';render()"); A.page.wait_for_timeout(500)
    assert A.page.locator(".wz").count() == 12 and ev(A, "WORLD.state.v.k >= 0")
    assert ev(A, "S.c.map(c=>c.z).join()") == "0,1,2,3,4,5,6,7,8,9,10,11" and A.errors == [], A.errors
# empty state
with App(save=None, theme="evergreen") as A:
    ev(A, "V='quest';render()"); assert A.page.locator(".wempty").count() == 1 and A.errors == []
print("world ok")
