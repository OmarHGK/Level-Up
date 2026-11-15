"""Edit mode: world (add/rename/delete/swap zones, plots) and zone (reorder, prerequisites, task edits)."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from harness import App; import fixtures
ev = lambda A, js: A.page.evaluate(js)
ZORD = "[...document.querySelectorAll('.wst[data-id]')].sort((a,b)=>parseFloat(a.style.left)-parseFloat(b.style.left)).map(e=>e.dataset.id)"   # order as RENDERED
def center(pg, sel):
    b = pg.locator(sel).first.bounding_box(); return b["x"] + b["width"] / 2, b["y"] + b["height"] / 2
def drag(pg, a, b, steps=12):
    (x1, y1), (x2, y2) = a, b; pg.mouse.move(x1, y1); pg.mouse.down(); pg.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=steps); pg.mouse.move(x2, y2, steps=steps); pg.mouse.up(); pg.wait_for_timeout(250)
def answer(pg, text):                      # the app's own name dialog
    pg.wait_for_selector("#dlg[open]"); pg.fill("#di", text); pg.click("#dlg button.g"); pg.wait_for_timeout(250)
def confirm(pg):
    pg.wait_for_selector("#cdlg[open]"); pg.click("#cdlg button.g"); pg.wait_for_timeout(250)

with App(save=fixtures.save("evergreen", 4), theme="evergreen") as A:
    pg = A.page; ev(A, "V='quest';render()"); pg.wait_for_timeout(400)
    assert pg.locator(".wplot").count() == 0 and pg.locator(".wlk").count() == 0          # nothing editable until Edit is on
    pg.click('[data-w=edit]'); pg.wait_for_timeout(200); assert ev(A, "WORLD.state.edit") is True
    # add / rename a course
    pg.click('[data-w=cnew]'); answer(pg, "Physics"); assert ev(A, "S.c.length") == 5 and ev(A, "S.c[4].n") == "Physics" and ev(A, "S.c[4].z") == 4
    assert pg.locator("#wpn:not([hidden]) h4").inner_text() == "Physics"                   # new zone is selected
    pg.click('[data-w=crn]'); answer(pg, "Physics II"); assert ev(A, "S.c[4].n") == "Physics II"
    # click selects instead of entering
    pg.locator('.wz[data-z="c0"]').click(); pg.wait_for_timeout(150); assert ev(A, "WORLD.state.z") is None and ev(A, "WORLD.state.zsel") == "c0"
    # drag zone c0 (slot 0) onto zone c2 (slot 2): slots swap
    drag(pg, center(pg, '.wz[data-z="c0"]'), center(pg, '.wz[data-z="c2"]'))
    assert ev(A, "[S.c[0].z,S.c[2].z]") == [2, 0], ev(A, "S.c.map(c=>c.z)")
    # swap with next via the arrow buttons (keyboard-friendly path)
    pg.locator('.wz[data-z="c0"]').click(); pg.click('[data-w=cmv][data-d="-1"]'); pg.wait_for_timeout(200); assert ev(A, "S.c[0].z") == 1
    # delete leaves a gap plot; clicking the plot adds a course exactly there
    pg.locator('.wz[data-z="c1"]').click(); pg.click('[data-w=cdel]'); confirm(pg)
    assert ev(A, "S.c.length") == 4 and pg.locator(".wplot").count() == 1, pg.locator(".wplot").count()
    gap = int(pg.locator(".wplot").get_attribute("data-slot")); pg.locator(".wplot").click(); answer(pg, "Gap filler")
    assert ev(A, "S.c.find(c=>c.n==='Gap filler').z") == gap and pg.locator(".wplot").count() == 0
    pg.click('[data-w=edit]'); pg.wait_for_timeout(200); assert pg.locator(".wz").count() == 5 and ev(A, "WORLD.state.edit") is False
    assert A.errors == [], A.errors

with App(save=fixtures.save("evergreen", 3), theme="evergreen") as A:
    pg = A.page; ev(A, "V='quest';WORLD.state.z='c1';render()"); pg.wait_for_timeout(400)
    pg.click('[data-w=edit]'); pg.wait_for_timeout(300)
    assert pg.locator(".wlk").count() == 6 and pg.locator(".wedge").count() == 6            # a handle per landmark; the 6 existing links are drawn
    order0 = ev(A, ZORD); assert order0 == ["b0", "b1", "b2", "b3", "b4", "b5"]
    # reorder: drag the first landmark (b0) to the 4th slot -> order is saved explicitly
    pg.wait_for_timeout(500)
    b0 = center(pg, '.wst[data-id="b0"] .wsb'); b3 = center(pg, '.wst[data-id="b3"] .wsb')
    drag(pg, b0, (b3[0] + 4, b3[1]))
    assert ev(A, ZORD) == ["b1", "b2", "b3", "b0", "b4", "b5"], ev(A, ZORD)
    # link: drag b0's diamond onto b5 -> new prerequisite; the reverse is refused (loop)
    n0 = ev(A, "S.rm.e.length"); pg.wait_for_timeout(400)
    drag(pg, center(pg, '.wst[data-id="b0"] .wlk'), center(pg, '.wst[data-id="b5"] .wsb'))
    assert ev(A, "S.rm.e.length") == n0 + 1 and ev(A, "S.rm.e.some(e=>e[0]==='b0'&&e[1]==='b5')") is True
    assert ev(A, "isOpen({id:'b5'})") is False          # b0 not done, so b5 is locked
    pg.wait_for_timeout(400)
    drag(pg, center(pg, '.wst[data-id="b5"] .wlk'), center(pg, '.wst[data-id="b0"] .wsb')); assert ev(A, "S.rm.e.length") == n0 + 1   # would loop b0->b5->b0
    # click a link line to remove it
    pg.locator('.wedge-hit[data-a="b0"][data-b="b5"]').dispatch_event("click"); pg.wait_for_timeout(250); assert ev(A, "S.rm.e.some(e=>e[0]==='b0'&&e[1]==='b5')") is False
    # task panel in edit mode: rename, priority, difficulty, add prerequisite via the list, delete
    pg.locator('.wst[data-id="b3"] .wsb').click(); pg.wait_for_timeout(200)
    pg.click('[data-w=trn]'); answer(pg, "Indexing lab v2"); assert ev(A, "TK('b3').x") == "Indexing lab v2"
    p0 = ev(A, "TK('b3').p"); pg.click('[data-w=tp]'); assert ev(A, "TK('b3').p") == (p0 + 1) % 3
    d0 = ev(A, "TK('b3').d"); pg.click('[data-w=td]'); assert ev(A, "TK('b3').d") == (d0 + 1) % 3
    assert pg.locator('[data-wsel=pre] option[value=b5]').count() == 0      # b5 comes after b3, so offering it would loop
    pg.select_option('[data-wsel=pre]', 'b0'); pg.wait_for_timeout(250); assert ev(A, "S.rm.e.some(e=>e[0]==='b0'&&e[1]==='b3')") is True
    pg.locator('#wpn [data-w=unlink][data-a="b0"]').click(); pg.wait_for_timeout(250); assert ev(A, "S.rm.e.some(e=>e[0]==='b0'&&e[1]==='b3')") is False
    n = ev(A, "S.c[1].t.length"); pg.click('[data-w=tdel]'); confirm(pg); assert ev(A, "S.c[1].t.length") == n - 1 and ev(A, "TK('b3')") is None
    assert ev(A, "S.rm.e.every(e=>TK(e[0])&&TK(e[1]))") is True and ev(A, "S.rm.n.every(n=>TK(n.id))") is True      # no dangling links or nodes
    # chain in order / clear links
    pg.click('[data-w=unchain]'); confirm(pg); assert ev(A, "S.rm.e.filter(e=>S.c[1].t.some(t=>t.id===e[0])).length") == 0
    pg.click('[data-w=chain]'); pg.wait_for_timeout(250); o = ev(A, ZORD)
    assert all(ev(A, f"S.rm.e.some(e=>e[0]==='{o[i-1]}'&&e[1]==='{o[i]}')") for i in range(1, len(o)))
    pg.screenshot(path="/home/claude/edit-zone.png")
    assert A.errors == [], A.errors
    # leaving edit mode hides every handle; saved data keeps working in the normal view
    pg.click('[data-w=edit]'); pg.wait_for_timeout(300); assert pg.locator(".wlk").count() == 0 and pg.locator(".wedges").count() == 0
print("edit ok")
with App(save=fixtures.save("evergreen", 3), theme="evergreen") as A:       # Settings: reset trails & links keeps courses/tasks
    pg = A.page; ev(A, "V='set';render()"); pg.wait_for_timeout(200); n = ev(A, "S.c[1].t.length")
    pg.click('[data-a=rr]'); confirm(pg); assert ev(A, "S.rm.e.length") == 0 and ev(A, "S.rm.n.length") == 0 and ev(A, "S.c[1].t.length") == n and A.errors == [], A.errors
    ev(A, "V='quest';render()"); pg.wait_for_timeout(300); assert pg.locator(".wz").count() == 3 and ev(A, "isOpen({id:'b5'})") is True
print("settings reset ok")

# real-world flow: tasks created in the new app are NOT pinned in S.rm; reordering must still work, in every direction
d = fixtures.save("evergreen", 3); d["c"][1]["t"] = [fixtures.T(f"t{i}", f"Task {i}", 2 if i < 2 else 0) for i in range(9)]; d["rm"] = {"n": [], "e": []}
with App(save=d, theme="evergreen") as A:
    pg = A.page; ev(A, "V='quest';WORLD.state.z='c1';render()"); pg.wait_for_timeout(500); pg.click('[data-w=edit]'); pg.wait_for_timeout(600)
    rendered = lambda: ev(A, ZORD); assert rendered() == [f"t{i}" for i in range(9)]
    for src, dst, want in [("t3", "t6", "t0,t1,t2,t4,t5,t6,t3,t7,t8"), ("t3", "t0", "t3,t0,t1,t2,t4,t5,t6,t7,t8"), ("t4", "t5", "t3,t0,t1,t2,t5,t4,t6,t7,t8"), ("t5", "t4", "t3,t0,t1,t2,t4,t5,t6,t7,t8")]:
        drag(pg, center(pg, f'.wst[data-id="{src}"] .wsb'), center(pg, f'.wst[data-id="{dst}"] .wsb'), steps=6)
        assert ",".join(rendered()) == want, (src, dst, rendered())
    A.reload(); ev(A, "V='quest';WORLD.state.z='c1';WORLD.state.edit=true;render()"); pg.wait_for_timeout(500)
    assert ",".join(rendered()) == "t3,t0,t1,t2,t4,t5,t6,t7,t8"                                    # persisted
    # the click right after a drag must not be swallowed: select a landmark, then leave edit mode with ONE click
    drag(pg, center(pg, '.wst[data-id="t8"] .wsb'), center(pg, '.wst[data-id="t7"] .wsb'), steps=6)
    pg.locator('.wst[data-id="t1"] .wsb').click(); pg.wait_for_timeout(200); assert ev(A, "WORLD.state.sel") == "t1"
    drag(pg, center(pg, '.wst[data-id="t6"] .wsb'), center(pg, '.wst[data-id="t5"] .wsb'), steps=6)
    pg.click('[data-w=edit]'); pg.wait_for_timeout(300); assert ev(A, "WORLD.state.edit") is False and pg.locator(".wlk").count() == 0
    assert A.errors == [], A.errors
# world: after swapping zones, ONE click on "Done editing" leaves edit mode
with App(save=fixtures.save("evergreen", 4), theme="evergreen") as A:
    pg = A.page; ev(A, "V='quest';render()"); pg.wait_for_timeout(400); pg.click('[data-w=edit]'); pg.wait_for_timeout(300)
    drag(pg, center(pg, '.wz[data-z="c0"]'), center(pg, '.wz[data-z="c2"]')); assert ev(A, "[S.c[0].z,S.c[2].z]") == [2, 0]
    pg.click('[data-w=edit]'); pg.wait_for_timeout(300); assert ev(A, "WORLD.state.edit") is False, "first click was swallowed"
    # a pan drag in normal view must not eat the next click either
    drag(pg, (400, 300), (300, 260)); pg.locator('.wz[data-z="c1"]').click(); pg.wait_for_timeout(300); assert ev(A, "WORLD.state.z") == "c1"
    assert A.errors == [], A.errors
print("real-flow edit ok")
