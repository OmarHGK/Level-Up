"""Step 9: every theme x every view renders without errors; world + zone screenshots per theme; dashboard still lists next-up tasks."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from harness import App; import fixtures
ev = lambda A, js: A.page.evaluate(js)
for th in ["evergreen", "neon", "midnight", "journal"]:
    with App(save=fixtures.save(th, 6), theme=th) as A:
        pg = A.page
        for v in ["dash", "courses", "cal", "chars", "set", "c1", "quest"]:
            ev(A, f"V='{v}';render()"); pg.wait_for_timeout(150)
        assert A.errors == [], (th, A.errors)
        pg.wait_for_timeout(600); pg.screenshot(path=f"/home/claude/final-map-{th}.png")
        assert pg.locator(".wz").count() == 6 and pg.locator(".wmb").count() == 6 and pg.locator(".wplate.gate").count() == 1
        names = [pg.locator(".wmb").nth(i).get_attribute("data-mini") for i in range(6)]
        import json; known = ev(A, "MINI.names(S.theme)"); assert names[:4] == known and names[4:] == known[:2], (th, names)
        pg.locator('.wz[data-z="c1"]').click(); pg.wait_for_timeout(600); pg.screenshot(path=f"/home/claude/final-zone-{th}.png")
        assert pg.locator(".wmini").count() == 1 and pg.locator(".wst.chest").count() == 1 and A.errors == [], (th, A.errors)
        ev(A, "V='dash';render()"); pg.wait_for_timeout(200)
        assert "NEXT ON THE QUEST MAP" in pg.locator("body").inner_text()          # unplaced tasks still show as next up
        assert A.errors == [], A.errors
# many courses in every theme: wide world, no errors, still one gate
for th in ["neon", "journal"]:
    with App(save=fixtures.save(th, 12), theme=th) as A:
        ev(A, "V='quest';render()"); A.page.wait_for_timeout(800)
        assert A.page.locator(".wz").count() == 12 and A.errors == [], (th, A.errors)
print("themes ok")
