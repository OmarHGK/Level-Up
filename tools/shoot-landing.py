"""Captures real app screenshots for the landing page into docs/img (uses the Playwright test harness + fixtures)."""
import sys, os, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / 'tests'))
from harness import App
import fixtures, datetime

_save = fixtures.save
def player(theme, n):
    d = _save(theme, n); d['name'] = 'Player'
    day = datetime.datetime.combine(datetime.date.today() - datetime.timedelta(days=(datetime.date.today().weekday() + 1) % 7), datetime.time(0))
    def ev(i, title, off, h0, h1, k):
        s = int((day + datetime.timedelta(days=off, hours=h0)).timestamp() * 1000)
        e = int((day + datetime.timedelta(days=off, hours=h1)).timestamp() * 1000)
        return {'id': f'e{i}', 't': title, 's': s, 'e': e, 'k': k, 'r': '', 'x': []}
    d['cal'] = [ev(0,'Algorithms lecture',1,9,10.5,0), ev(1,'Study group',1,14,16,1), ev(2,'Databases lab',2,10,12,2),
                ev(3,'Midterm: Networks',3,9,11,3), ev(4,'Gym',3,17,18,4), ev(5,'Capstone meeting',4,13,14,1),
                ev(6,'OS lecture',2,11,12.5,0), ev(7,'Project work',5,15,18,2)]
    return d
fixtures.save = player

OUT = pathlib.Path(__file__).resolve().parent.parent / 'docs' / 'img'
OUT.mkdir(parents=True, exist_ok=True)

def shot(A, name, js, wait=1200):
    A.page.evaluate(js); A.page.wait_for_timeout(wait)
    A.page.screenshot(path=str(OUT / name)); print('saved', name)

with App(save=fixtures.save('neon', 5), theme='neon', w=1280, h=800) as A:
    shot(A, 'dashboard.png', "V='dash';render()")
    shot(A, 'quests.png', "V='courses';render()")
    shot(A, 'map.png', "V='quest';render()", 1800)
    shot(A, 'calendar.png', "V='cal';render()")
    shot(A, 'focus.png', "V='focus';render()")
    shot(A, 'heroes.png', "V='chars';render()")
    print('errors:', A.errors)
for th in ('midnight', 'evergreen', 'journal'):
    with App(save=fixtures.save(th, 5), theme=th, w=1280, h=800) as A:
        shot(A, f'map-{th}.png', "V='quest';render()", 1800)
with App(save=fixtures.save('neon', 5), theme='neon', w=1280, h=800) as A:
    shot(A, 'map-neon.png', "V='quest';render()", 1800)

