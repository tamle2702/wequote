#!/usr/bin/env python3
"""Run before every Cloudflare Pages deploy of portal/app. Fails if anything that looks like real data is in the folder.

Cloudflare settings: project root = repo, build command = `python3 portal/check_publish.py`, output directory = portal/app.
The repo also holds leads, the ops workbook and contact lists: they must never be published."""
import pathlib, re, sys

APP = pathlib.Path(__file__).resolve().parent / "app"
ALLOWED_EXT = {".html", ".css", ".js", ".png", ".svg", ".ico", ".webmanifest", ".txt"}
DEMO_DOMAINS = {"demobuilder.example", "otherbuilder.example", "painters.example", "wequote.com.au", "yourcompany.com.au"}
problems = []
for f in sorted(APP.rglob("*")):
    if f.is_dir():
        continue
    rel = f.relative_to(APP)
    if f.suffix.lower() not in ALLOWED_EXT:
        problems.append(f"{rel}: file type not allowed in the published portal")
        continue
    if f.suffix.lower() in {".png", ".ico"}:
        continue
    text = f.read_text(encoding="utf-8", errors="ignore")
    for email in set(re.findall(r"[A-Za-z0-9._%+-]+@([A-Za-z0-9.-]+\.[A-Za-z]{2,})", text)):
        if email.lower() not in DEMO_DOMAINS and not email.lower().endswith(".example"):  # .example is reserved (RFC 2606)
            problems.append(f"{rel}: email address at {email} (real contact data?)")
    if re.search(r"\b(CUS|SUB|CON)-0\d{3}\b", text):
        problems.append(f"{rel}: real record ID (CUS-/SUB-/CON-0xxx). Demo data must use 9xxx IDs.")
    if re.search(r"sk-ant-|AIza[0-9A-Za-z_-]{20}", text):
        problems.append(f"{rel}: looks like an API key")
if problems:
    print("NOT SAFE TO PUBLISH:\n  " + "\n  ".join(problems))
    sys.exit(1)
print(f"OK: {sum(1 for f in APP.rglob('*') if f.is_file())} files in portal/app, no real data found.")
