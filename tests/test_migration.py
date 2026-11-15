"""Step 2: an OLD-format save loads, keeps S.rm, gets slots (c.z), S.final and S.lz defaults."""
import sys; sys.path.insert(0, __import__('os').path.dirname(__file__))
from harness import App
OLD = {"c": [
  {"id": "c1", "n": "Algorithms", "t": [{"id": "a", "x": "Sheet 1", "s": 2}, {"id": "b", "x": "Heap sort", "s": 0}]},
  {"id": "c2", "n": "ODE", "t": [{"id": "d", "x": "HW1", "s": 1, "p": 2, "d": 2, "due": "2026-10-20"}],
   "f": {"n": [{"id": "d", "x": 0, "y": 0}], "e": []}},          # very old per-course flow, migrated by norm()
  {"id": "c3", "n": "Empty", "t": [], "z": 0}],                   # keeps its slot 0; the others get the lowest free ones
 "xp": 120, "name": "Omar", "theme": "evergreen",
 "rm": {"n": [{"id": "a", "x": 0, "y": 0}, {"id": "b", "x": 300, "y": 0}, {"id": "ghost", "x": 5, "y": 5}],
        "e": [["a", "b"], ["a", "ghost"]]}}
with App(save=OLD) as A:
    S = A.page.evaluate("JSON.parse(JSON.stringify(S))")
    assert A.errors == [], A.errors
    assert S["final"] == {"defeated": False, "at": None, "kills": 0}, S["final"]
    assert S["focus"]["cfg"]["f"] == 25 and S["focus"]["run"] is None and S["focus"]["log"] == []
    assert S["lz"] is None
    zs = [c["z"] for c in S["c"]]; assert sorted(zs) == [0, 1, 2] and len(set(zs)) == 3, zs
    assert [c["z"] for c in S["c"]] == [1, 2, 0], zs
    ids = {n["id"] for n in S["rm"]["n"]}; assert ids == {"a", "b", "d"}, ids          # ghost dropped, legacy flow node kept
    assert ["a", "b"] in S["rm"]["e"] and not any("ghost" in e for e in S["rm"]["e"])
    assert "f" not in S["c"][1] and S["c"][1]["t"][0]["p"] == 2
    # isOpen unchanged: b needs a (done) -> open; a done -> not open
    r = A.page.evaluate("[isOpen(S.rm.n.find(n=>n.id==='a')), isOpen(S.rm.n.find(n=>n.id==='b'))]"); assert r == [False, True], r
    # new courses take the lowest free slot; deleting one frees it
    A.page.evaluate("mkCourse('New')"); assert A.page.evaluate("S.c[3].z") == 3
    A.page.evaluate("S.c.splice(1,1);mkCourse('Again')"); assert A.page.evaluate("S.c[S.c.length-1].z") == 2
# empty / brand-new save
with App(save=None) as A:
    assert A.page.evaluate("S.final.defeated") is False and A.errors == []
print("migration ok")
