"""Render channel art from brand.html: logo 800x800, banner 2560x1440, Shorts thumbnails 1080x1920.
    python3 brand/render.py   (serve this folder on :9090 first)"""
import json, urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
T = json.load(open("thumbs.json"))
jobs = [("logo", "mode=logo", 800, 800, "logo.png"), ("banner", "mode=banner", 2560, 1440, "banner.png")]
for slug, title in T.items():
    jobs.append((slug, "mode=thumb&slug=" + slug + "&title=" + urllib.parse.quote(title), 1080, 1920, f"thumbs/{slug}.png"))
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, qs, w, h, out in jobs:
        pg = b.new_page(viewport={"width": w, "height": h})
        pg.goto(f"http://127.0.0.1:9090/brand.html?{qs}", wait_until="networkidle")
        pg.wait_for_selector("body[data-ready='1']", timeout=20000); pg.wait_for_timeout(300)
        pg.screenshot(path=out)
        if out.startswith("thumbs/"):
            Image.open(out).convert("RGB").save(out.replace(".png", ".jpg"), quality=90)
        pg.close(); print("wrote", out)
    b.close()
