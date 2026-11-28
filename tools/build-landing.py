"""Builds docs/ (the GitHub Pages landing page): injects Gemmy's real sprite, copies logos and fonts."""
import re, shutil, pathlib
R = pathlib.Path(__file__).resolve().parent.parent
D = R / 'docs'; (D / 'img').mkdir(parents=True, exist_ok=True); (D / 'fonts').mkdir(exist_ok=True)
html = (R / 'index.html').read_text(encoding='utf-8')
svg = re.search(r'<svg viewBox="0 0 32 32" aria-hidden="true">.*?</svg>', html, re.S).group(0)
page = (R / 'tools' / 'landing.template.html').read_text(encoding='utf-8').replace('{{GEMMY_SVG}}', svg)
(D / 'index.html').write_text(page, encoding='utf-8')
(D / '.nojekyll').write_text('')
shutil.copy(R / 'assets/branding/logo.png', D / 'img/logo.png')
shutil.copy(R / 'assets/branding/logo-mark.png', D / 'img/logo-mark.png')
f = R / 'node_modules/@fontsource'
shutil.copy(f / 'press-start-2p/files/press-start-2p-latin-400-normal.woff2', D / 'fonts/press-start-2p.woff2')
shutil.copy(f / 'jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2', D / 'fonts/jetbrains-mono.woff2')
print('built', D)
