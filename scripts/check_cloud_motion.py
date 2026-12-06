"""Check actual cloud pixel changes, pause/resume and reduced-motion behavior."""
from pathlib import Path
from io import BytesIO
import json,os
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright, expect
out=Path('.qa/cloud-motion');out.mkdir(exist_ok=True)
results={}
BASE=os.environ.get('PORTFOLIO_URL','http://127.0.0.1:5173')
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    for width,height in [(1440,1000),(390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height})
        if width<1000:page.add_init_script('Object.defineProperty(navigator,"hardwareConcurrency",{value:2})')
        page.goto(BASE,wait_until='networkidle')
        expect(page.locator('html')).to_have_attribute('data-startup','ready',timeout=15000)
        if width>999:
            expect(page.locator('.skyfold-hero')).to_have_class('skyfold-hero is-enhanced',timeout=60000)
            canvas=page.locator('canvas.skyfold-webgl')
            stamp=lambda:page.locator('.skyfold-stage').get_attribute('data-cloud-time')
            position=lambda:page.locator('.skyfold-stage').get_attribute('data-cloud-x')
        else:
            canvas=page.locator('canvas.skyfold-cloud-veil')
            stamp=lambda:canvas.get_attribute('data-time')
            position=lambda:None
        page.wait_for_timeout(1200)
        before=stamp();x=position();a=canvas.screenshot(path=str(out/f'{width}-before.png'))
        page.wait_for_timeout(6000)
        after=stamp();y=position();b=canvas.screenshot(path=str(out/f'{width}-after.png'))
        delta=sum(ImageStat.Stat(ImageChops.difference(Image.open(BytesIO(a)).convert('RGB'),Image.open(BytesIO(b)).convert('RGB'))).mean)/3
        assert float(after)>float(before)+1,(width,before,after)
        assert delta>.05,(width,delta)
        if width>999:assert x!=y
        else:
            page.evaluate('scrollTo({top:2000,behavior:"instant"})');page.wait_for_timeout(300)
            paused=stamp();page.wait_for_timeout(600);assert stamp()==paused
            page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(400);assert float(stamp())>float(paused)
        page.emulate_media(reduced_motion='reduce');expect(page.locator('canvas')).to_have_count(0)
        results[str(width)]={'time_before':before,'time_after':after,'pixel_difference_mean':delta,'cloud_x_before':x,'cloud_x_after':y}
        page.close()
    browser.close()
print(json.dumps({'result':'PASS','clouds':results}))
(out/'results.json').write_text(json.dumps(results,indent=2))
