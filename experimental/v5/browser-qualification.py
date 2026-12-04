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
        browser = p.chromium.launch(channel="chromium", headless=True, args=["--enable-unsafe-webgpu", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--use-vulkan=swiftshader", "--enable-features=Vulkan", "--enable-logging=stderr"])
        page = browser.new_page(viewport={"width":1000,"height":800},device_scale_factor=1)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:8080/experimental/v5/")
        probe = page.evaluate("""async () => {
          const result={navigatorGPU:!!navigator.gpu,offscreen:false,canvas:false};
          let d,ctx,c;
          try{
            const a=await navigator.gpu?.requestAdapter();if(!a)throw Error('No adapter');
            result.adapter={vendor:a.info.vendor,architecture:a.info.architecture,description:a.info.description,isFallbackAdapter:a.info.isFallbackAdapter};
            d=await a.requestDevice();d.lost.then(x=>result.loss=x.message);
            const clear=async t=>{const e=d.createCommandEncoder(),p=e.beginRenderPass({colorAttachments:[{view:t.createView(),clearValue:{r:1,g:0,b:0,a:1},loadOp:'clear',storeOp:'store'}]});p.end();d.queue.submit([e.finish()]);await d.queue.onSubmittedWorkDone();};
            const t=d.createTexture({size:[8,8],format:'rgba8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT});await clear(t);t.destroy();result.offscreen=true;
            c=document.createElement('canvas');c.width=8;c.height=8;document.body.append(c);ctx=c.getContext('webgpu');ctx.configure({device:d,format:navigator.gpu.getPreferredCanvasFormat()});await clear(ctx.getCurrentTexture());result.canvas=true;
          }catch(e){result.error=String(e);}finally{ctx?.unconfigure();c?.remove();d?.destroy();}
          return result;
        }""")
        (out/"platform-probe.json").write_text(json.dumps(probe,indent=2),encoding="utf-8")
        print("PLATFORM PROBE",json.dumps(probe),flush=True)
        page.get_by_role("button",name="Cellular Nebula",exact=True).click()
        assert page.locator("#description").inner_text().startswith("Overlapping")
        page.get_by_role("button",name="Add",exact=True).click()
        assert page.locator("#volumeSelect option").count() == 3
        page.get_by_role("button",name="Remove",exact=True).click()
        assert page.locator("#volumeSelect option").count() == 2
        page.screenshot(path=str(out/"editor.png"))
        page.get_by_text("Scene persistence",exact=True).click()
        with page.expect_download() as download:
            page.locator("#save").click()
        saved = download.value
        saved.save_as(str(out/"scene-roundtrip.json"))
        scene_data = (out/"scene-roundtrip.json").read_bytes()
        page.locator("#load").set_input_files({"name":"invalid.json","mimeType":"application/json","buffer":b'{"schema":999}'})
        page.wait_for_function("document.querySelector('#status').textContent.includes('Import rejected')")
        assert page.locator("#volumeSelect option").count() == 2
        page.locator("#load").set_input_files({"name":"valid.json","mimeType":"application/json","buffer":scene_data})
        page.wait_for_function("document.querySelector('#status').textContent.includes('Scene imported')")
        assert page.locator("#volumeSelect option").count() == 2
        original = page.evaluate("""() => {
          const sentinel=JSON.stringify({marker:'original V4.4b storage sentinel'});
          localStorage.setItem('abyssal-xenofield-4.4b',sentinel);return sentinel;
        }""")
        page.goto("http://127.0.0.1:8080/experimental/v5/host.html")
        page.wait_for_function("!!window.__XENOFIELD__ && !!document.querySelector('#v5HostPanel')")
        assert not page.locator("#v5HostPanel input[type=checkbox]").is_checked()
        page.evaluate("window.__XENOFIELD__.store.persist()")
        assert page.evaluate("localStorage.getItem('abyssal-xenofield-4.4b')") == original
        assert page.evaluate("!!localStorage.getItem('xenofield-v5-host:abyssal-xenofield-4.4b')")
        page.screenshot(path=str(out/"integrated-editor.png"))
        (out/"ui-contracts.json").write_text(json.dumps({"gallery":True,"addRemove":True,"saveReopen":True,"invalidImport":True,"legacyStorageIsolation":True,"neutralHostDefault":True},indent=2),encoding="utf-8")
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
