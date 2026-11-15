"""Step 5: one mini-boss per course, HP = tasks left/total, hit flash, defeated, deterministic variants."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from harness import App; import fixtures
ev = lambda A, js: A.page.evaluate(js)
with App(save=fixtures.save("evergreen", 6), theme="evergreen") as A:
    pg = A.page; ev(A, "V='quest';render()"); pg.wait_for_timeout(400)
    b = pg.locator(".wmb"); assert b.count() == 6                                    # exactly one badge per course, no common enemies
    names = [b.nth(i).get_attribute("data-mini") for i in range(6)]; vs = [b.nth(i).get_attribute("data-v") for i in range(6)]
    assert names[:4] == ["Bramble Boar", "Spore Matriarch", "Hollow Stag", "Briar Spider"] and names[4:] == names[:2] and vs == ["0"]*4 + ["1"]*2, (names, vs)
    html = [b.nth(i).inner_html() for i in range(6)]
    assert all(html[i] != html[i+1] for i in range(5)) and html[0] != html[4]        # neighbours differ; the repeat is colour-shifted
    assert len(set(html)) == 6
    assert b.nth(1).get_attribute("data-left") == "67"                               # Databases: 2 of 6 done -> 4/6 HP left
    # enter the zone: one big mini-boss; finishing a task takes one chunk and flashes it (no kill animation)
    pg.locator('.wz[data-z="c1"]').click(); pg.wait_for_timeout(300)
    assert pg.locator(".wmini").count() == 1 and "HP 4/6" in pg.locator(".wmt").inner_text() and pg.locator(".wmini.hit").count() == 0
    pg.locator('.wst:not(.done):not(.lock) .wsb').first.click(); pg.locator('#wpn [data-a=nd]').click(); pg.wait_for_timeout(250)
    assert pg.locator(".wmini").get_attribute("data-left") == "50" and "HP 3/6" in pg.locator(".wmt").inner_text() and pg.locator(".wmini.hit").count() == 1
    assert pg.locator(".wmini.dead").count() == 0
    ev(A, "S.c[1].t.forEach(t=>t.s=2);go()"); pg.wait_for_timeout(250)
    assert pg.locator(".wmini.dead").count() == 1 and "DEFEATED" in pg.locator(".wmt").inner_text()
    ev(A, "S.c[1].t.push({id:'x',x:'Again',s:0,p:1,d:1});go()"); pg.wait_for_timeout(250)
    assert pg.locator(".wmini.dead").count() == 0 and "HP 1/7" in pg.locator(".wmt").inner_text()    # new task revives the zone
    # stable across restarts
    ev(A, "WORLD.state.z=null"); A.reload(); ev(A, "V='quest';render()"); pg.wait_for_timeout(300)
    assert [pg.locator(".wmb").nth(i).get_attribute("data-mini") for i in range(6)] == names and A.errors == [], A.errors
# a course with no tasks: nothing to fight yet (greyed), counted as cleared per the plan
with App(save=fixtures.save("evergreen", 4), theme="evergreen") as A:
    ev(A, "S.c[3].t=[];V='quest';render()"); A.page.wait_for_timeout(300)
    assert A.page.locator(".wmb.idle").count() == 1
print("minis ok")
