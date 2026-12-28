#!/usr/bin/env python3
"""Build the whole public site (website V9; the file keeps its old name because Cloudflare's build command calls it) into site/ (website + WeQuote Portal), then safety-check it.

    python3 -I site-build/build_v8.py          # rebuild site/ from sources, then check
    python3 -I site-build/build_v8.py --check  # check only (use as the Cloudflare Pages build command)

Sources: website-demo/v9/V9.dc.html (made by website-demo/v9/source/v9_patch.py from V8.dc.html),
website-demo/v9/source/live_patch.py (working forms, no demo screens), portal/app/ (WeQuote Portal front end).
Cloudflare Pages: build command `python3 site-build/build_v8.py --check`, output directory `site`. Never the repo root.
"""
import os, pathlib, re, shutil, subprocess, sys, tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'

def build():
    with tempfile.TemporaryDirectory() as tmp:  # the public site = V9 + working forms - demo sign-in, payments and chat
        live = pathlib.Path(tmp) / 'V9-live.dc.html'
        subprocess.run([sys.executable, '-I', str(ROOT / 'website-demo/v9/source/live_patch.py'), str(ROOT / 'website-demo/v9/V9.dc.html'), str(live)], check=True)
        subprocess.run([sys.executable, '-I', str(ROOT / 'site-build/export_site.py'), str(live), str(SITE)], check=True)
    portal = SITE / 'portal'
    if portal.exists():
        shutil.rmtree(portal)
    shutil.copytree(ROOT / 'portal/app', portal)
    idx = portal / 'index.html'
    h = idx.read_text(encoding='utf-8')
    if 'wq-bridge.js' not in h:
        h = h.replace('<script src="app.js"></script>', '<script src="../assets/wq-bridge.js"></script>\n<script src="app.js"></script>')
    idx.write_text(h, encoding='utf-8')
    for old in ('img', 'media'):
        if (SITE / 'assets' / old).exists():
            shutil.rmtree(SITE / 'assets' / old)
    media = SITE / 'assets' / 'media'
    media.mkdir(parents=True)
    for f in sorted((ROOT / 'site-build/media-v9').iterdir()):  # films + stills from free Pexels footage, see site-build/media-v9/CREDITS.md
        if f.suffix in ('.mp4', '.jpg'):
            shutil.copy2(f, media / f.name)
    if (SITE / 'demo').exists():  # the side-by-side demo page (site-build/demo) is for previews only
        shutil.rmtree(SITE / 'demo')

ALLOWED_EXT = {'.html', '.css', '.js', '.png', '.jpg', '.mp4', '.svg', '.ico', '.webmanifest', '.txt', ''}
DEMO_DOMAINS = {'demobuilder.example', 'otherbuilder.example', 'painters.example', 'wequote.com.au', 'yourcompany.com.au', 'example.com.au', 'example.com', 'company.com.au', 'demobuilders.com.au'}  # demo placeholders shown in the site

def check():
    problems = []
    for f in sorted(SITE.rglob('*')):
        if f.is_dir():
            continue
        rel = f.relative_to(SITE)
        if f.suffix.lower() not in ALLOWED_EXT or (f.suffix == '' and f.name != '_headers'):
            problems.append(f'{rel}: file type not allowed on the public site')
            continue
        if f.suffix.lower() in {'.png', '.jpg', '.ico', '.mp4'}:
            if f.stat().st_size > 24 * 1024 * 1024:
                problems.append(f'{rel}: over 24 MB (Cloudflare Pages limit is 25 MiB a file)')
            continue
        text = f.read_text(encoding='utf-8', errors='ignore')
        for dom in set(re.findall(r'[A-Za-z0-9._%+-]+@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})', text)):
            if dom.lower() not in DEMO_DOMAINS and not dom.lower().endswith('.example'):  # .example is reserved (RFC 2606), never real
                problems.append(f'{rel}: email address at {dom} (real contact data?)')
        if re.search(r'\b(CUS|SUB|CON)-0\d{3}\b', text):
            problems.append(f'{rel}: real record ID (CUS-/SUB-/CON-0xxx)')
        if re.search(r'sk-ant-|AIza[0-9A-Za-z_-]{20}', text):
            problems.append(f'{rel}: looks like an API key')
    tpl = (SITE / 'assets/template.js').read_text(encoding='utf-8')
    if 'nothing is sent' in tpl or 'Demo site' in tpl or not (SITE / 'assets/wq-leads.js').exists():
        problems.append('demo version of the website: run site-build/build_v8.py without --check first')
    for bad in ('demo', 'leads', 'wequote-system', 'uploads'):
        if (SITE / bad).exists():
            problems.append(f'{bad}/ must never be inside site/')
    if problems:
        print('NOT SAFE TO PUBLISH:\n  ' + '\n  '.join(problems))
        sys.exit(1)
    print(f'OK: {sum(1 for f in SITE.rglob("*") if f.is_file())} files in site/, no real data found.')

if __name__ == '__main__':
    if '--check' not in sys.argv:
        build()
    check()
