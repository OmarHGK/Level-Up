"""Playwright harness for Level Up: loads index.html over file:// with a mocked window.api (no Electron, no npm)."""
import json, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
MOCK = """
window.__saved = null; window.__initial = %s;
window.api = {
  load: async () => window.__initial, save: async d => { window.__saved = JSON.parse(JSON.stringify(d)); return true },
  exportData: async () => true, importData: async () => null, scanCharacters: async () => ({}),
  aiStatus: async () => ({hasKey:false}), aiSaveKey: async () => true, aiClearKey: async () => true,
  aiAsk: async () => ({}), onAiProgress: () => {}, aiOpenKeyPage: async () => true };
"""
class App:
    def __init__(self, save=None, theme=None, w=1280, h=800, reduced=False):
        self.save, self.theme, self.w, self.h, self.reduced = save, theme, w, h, reduced
    def __enter__(self):
        self.pw = sync_playwright().start(); self.b = self.pw.chromium.launch()
        self.ctx = self.b.new_context(viewport={'width': self.w, 'height': self.h}, reduced_motion='reduce' if self.reduced else 'no-preference')
        self.page = self.ctx.new_page(); self.errors = []
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.page.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and self.errors.append(m.text))
        self.page.add_init_script(MOCK % json.dumps(self.save))
        if self.theme: self.page.add_init_script("localStorage.setItem('lu-theme','%s')" % self.theme)
        self.page.goto((ROOT / 'index.html').as_uri()); self.page.wait_for_timeout(300)
        return self
    def reload(self):
        saved = self.page.evaluate('window.__saved'); self.page.add_init_script('window.__initial=%s' % json.dumps(saved))
        self.page.reload(); self.page.wait_for_timeout(300)
    def __exit__(self, *a): self.b.close(); self.pw.stop()
