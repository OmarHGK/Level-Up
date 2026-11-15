import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from harness import App; import fixtures
th=sys.argv[1] if len(sys.argv)>1 else "evergreen"; n=int(sys.argv[2]) if len(sys.argv)>2 else 5
with App(save=fixtures.save(th,n),theme=th) as A:
    pg=A.page; pg.evaluate("V='quest';render()"); pg.wait_for_timeout(1500); pg.screenshot(path=f"/home/claude/map-{th}.png")
    pg.evaluate("WORLD.state.z='c1';WORLD.state.sel='b2';render()"); pg.wait_for_timeout(1500); pg.screenshot(path=f"/home/claude/zone-{th}.png")
    print("errors:",A.errors)
