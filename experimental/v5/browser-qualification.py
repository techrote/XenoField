"""Optional browser qualification runner. Requires Python Playwright and installed Chromium."""
import json
import os
import pathlib
import subprocess
import time
import urllib.request
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parents[2]
out = root / "experimental/v5/evidence/browser-run"
out.mkdir(parents=True, exist_ok=True)
server = subprocess.Popen(["node", "tools/serve.mjs"], cwd=root, env={**os.environ, "OPEN":"0","PORT":"8080"})
status = 1
try:
    for _ in range(40):
        try:
            urllib.request.urlopen("http://127.0.0.1:8080/experimental/v5/qualify.html", timeout=1).close()
            break
        except OSError:
            time.sleep(.25)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="chromium", headless=True, args=["--enable-unsafe-webgpu", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--enable-features=Vulkan", "--disable-vulkan-surface", "--enable-logging=stderr"])
        page = browser.new_page(viewport={"width":1000,"height":800},device_scale_factor=1)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:8080/experimental/v5/")
        page.get_by_role("button",name="Cellular Nebula",exact=True).click()
        assert page.locator("#description").inner_text().startswith("Overlapping")
        page.get_by_role("button",name="Add",exact=True).click()
        assert page.locator("#volumeSelect option").count() == 3
        page.get_by_role("button",name="Remove",exact=True).click()
        assert page.locator("#volumeSelect option").count() == 2
        page.screenshot(path=str(out/"editor.png"))
        page.goto("http://127.0.0.1:8080/experimental/v5/qualify.html")
        page.locator("#run").click()
        page.wait_for_function("window.v5Qualification !== undefined", timeout=300000)
        report = page.evaluate("window.v5Qualification")
        report["pageErrors"] = errors
        (out/"report.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
        page.screenshot(path=str(out/"qualification.png"),full_page=True)
        print(json.dumps({k:v for k,v in report.items() if k!="captures"},indent=2),flush=True)
        status = 0 if report["disposition"].startswith("PASS") and not errors else 1
        browser.close()
except Exception as exc:
    (out/"runner-error.txt").write_text(str(exc),encoding="utf-8")
    raise
finally:
    server.terminate()
    server.wait(timeout=10)
raise SystemExit(status)
