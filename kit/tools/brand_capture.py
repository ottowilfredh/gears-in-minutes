"""Transparent PNG renders of mechanisms (canvas only, labels hidden, cropped to the model) for branding.
    python3 tools/brand_capture.py OUTDIR slug:theta[:portrait] ...
"""
import sys, io
from playwright.sync_api import sync_playwright
from PIL import Image
out = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist"])
    for spec in sys.argv[2:]:
        parts = spec.split(":"); slug, theta = parts[0], float(parts[1]); portrait = len(parts) > 2
        pg = b.new_page(viewport={"width": 900, "height": 1200 if portrait else 900}, device_scale_factor=2)
        q = "&portrait" if portrait else ""
        pg.goto(f"http://localhost:9081/?m={slug}&layout=figure{q}", wait_until="networkidle")
        pg.wait_for_function("window.__sheet !== undefined", timeout=20000)
        pg.evaluate("() => { const t = document.querySelector('.tog[data-layer=callouts]'); if (t) t.click(); }")
        pg.evaluate(f"() => {{ window.__sheet.setPlaying(false); window.__sheet.state.theta = {theta}; }}")
        pg.add_style_tag(content="html, body, body * { background: transparent !important; background-image: none !important; box-shadow: none !important; } body * { visibility: hidden !important; } #gl { visibility: visible !important; }")
        pg.wait_for_timeout(1500)
        png = pg.locator("#gl").screenshot(omit_background=True)
        im = Image.open(io.BytesIO(png)).convert("RGBA")
        bbox = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
        im = im.crop(bbox)
        im.save(f"{out}/{slug}.png")
        print(slug, im.size)
        pg.close()
    b.close()
