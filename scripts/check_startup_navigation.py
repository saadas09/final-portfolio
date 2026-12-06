"""Cold-start readiness, fallbacks and bounded section-navigation regression checks."""
import asyncio
import json
import os
from pathlib import Path
from playwright.async_api import async_playwright, expect

BASE = os.environ.get('PORTFOLIO_URL', 'http://127.0.0.1:4173')
OUT = Path('.qa/startup')
OUT.mkdir(parents=True, exist_ok=True)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel='chrome', headless=True)
        errors = []
        context = await browser.new_context(viewport={'width':1440,'height':1000})
        page = await context.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        await page.add_init_script('''window.bootFrames=[]; function inspectStartup(){
          const root=document.getElementById('root');
          if(root)bootFrames.push({t:performance.now(),ready:document.documentElement.dataset.startup,
            visibility:getComputedStyle(root).visibility,inert:root.inert,
            scene:document.documentElement.dataset.scene,
            canvasOpacity:document.querySelector('.skyfold-webgl') ? getComputedStyle(document.querySelector('.skyfold-webgl')).opacity:null});
          if(document.documentElement.dataset.startup!=='ready')requestAnimationFrame(inspectStartup);
        }requestAnimationFrame(inspectStartup);''')
        async def delay_engine(route):
            await asyncio.sleep(2)
            await route.continue_()
        await page.route('**/assets/engine-*.js', delay_engine)
        async def delay_font(route):
            await asyncio.sleep(2.5)
            await route.continue_()
        await page.route('**/fraunces-italic-400-latin.woff2',delay_font)
        await page.goto(BASE, wait_until='domcontentloaded')
        await expect(page.locator('#portfolio-loader')).to_be_visible()
        assert await page.locator('#root').evaluate('(r)=>r.inert && getComputedStyle(r).visibility==="hidden"')
        await page.screenshot(path=str(OUT/'loading-desktop.png'))
        await expect(page.locator('html')).to_have_attribute('data-startup','ready',timeout=15000)
        await expect(page.locator('#portfolio-loader')).to_have_count(0)
        await expect(page.locator('html')).to_have_attribute('data-scene','enhanced')
        assert await page.locator('.skyfold-webgl').evaluate('(c)=>getComputedStyle(c).opacity==="1"&&c.width>0')
        assert await page.locator('#root').evaluate('(r)=>!r.inert && getComputedStyle(r).visibility==="visible"')
        assert await page.locator('.skyfold-fallback-film').count()==0
        assert await page.evaluate('document.fonts.check(\'italic 400 48px "Fraunces"\')')
        frames=await page.evaluate('bootFrames')
        assert all(f['visibility']=='hidden' and f['inert'] for f in frames if f['ready']=='loading')
        ready_frames=[f for f in frames if f['ready']=='ready']
        assert ready_frames and ready_frames[0]['canvasOpacity']=='1', ready_frames
        await page.screenshot(path=str(OUT/'ready-desktop.png'))
        print('PASS: delayed 3D import stays behind loader; first visible frame contains the ready laptop',flush=True)

        # Every section uses the same bounded travel, regardless of distance.
        timings=[]
        for section in ['projects','contact','hero','about']:
            await page.get_by_role('button',name='Open menu',exact=True).click()
            await page.wait_for_timeout(350)
            destination=await page.evaluate('''id=>{
              if(id==='hero')return 0;
              if(id==='about'){
                const s=document.querySelector('.skyfold-digital-intro');
                return document.querySelector('.skyfold-world-slot').getBoundingClientRect().top+scrollY+
                  (parseFloat(getComputedStyle(s).getPropertyValue('--journey-screens'))-1)*innerHeight+
                  parseFloat(getComputedStyle(document.querySelector('.tunnel-exit-distance')).height);
              }
              return Math.min(document.documentElement.scrollHeight-innerHeight,document.getElementById(id).getBoundingClientRect().top+scrollY-24);
            }''',section)
            await page.evaluate('''id=>{
              window.navStarted=performance.now();
              document.querySelector('.editorial-menu a[href="#'+id+'"]').click();
            }''',section)
            await page.wait_for_function('y=>Math.abs(scrollY-y)<3',arg=destination,timeout=1500)
            elapsed=await page.evaluate('performance.now()-navStarted')
            timings.append({'section':section,'arrival_ms':round(elapsed)})
            assert elapsed<1000,(section,elapsed)
            await page.wait_for_timeout(100)
        await page.go_back()
        await page.wait_for_function('scrollY<3')
        assert await page.evaluate('location.hash')=='#hero'
        await page.go_forward()
        await page.wait_for_function('document.querySelector("#about").dataset.portalState==="arrived"')
        await page.get_by_role('button',name='Open menu',exact=True).click()
        await page.wait_for_timeout(350)
        await page.locator('.editorial-menu a[href="#hero"]').click()
        await page.wait_for_function('scrollY<3')
        await page.get_by_role('button',name='Open menu',exact=True).click()
        await page.wait_for_timeout(350)
        await page.locator('.editorial-menu a[href="#contact"]').click()
        await page.wait_for_timeout(65)
        await page.mouse.wheel(0,-120)
        await page.wait_for_timeout(160)
        interrupted=await page.evaluate('scrollY')
        await page.wait_for_timeout(200)
        assert abs(await page.evaluate('scrollY')-interrupted)<3,'navigation ignored wheel interruption'
        await context.close()
        print('PASS: short navigation, Back/Forward, and manual-input interruption',timings,flush=True)

        # First-view assets hold the reveal on mobile too; no artificial delay.
        results=[]
        for name, width, height, reduced in [('mobile',390,844,False),('small-phone',320,667,False),('reduced',1440,1000,True),('no-webgl',1440,1000,False),('save-data',1440,1000,False)]:
            c=await browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce' if reduced else 'no-preference')
            q=await c.new_page()
            q.on('pageerror',lambda error:errors.append(str(error)))
            if name=='no-webgl':
                await q.add_init_script('''const original=HTMLCanvasElement.prototype.getContext;
                HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:original.call(this,type,...args)}''')
            if name=='save-data':
                await q.add_init_script('Object.defineProperty(navigator,"connection",{value:{saveData:true}})')
            async def delay_poster(route):
                await asyncio.sleep(.8)
                await route.continue_()
            await q.route('**/architectural-tunnel-poster.webp',delay_poster)
            await q.goto(BASE,wait_until='domcontentloaded')
            await expect(q.locator('#portfolio-loader')).to_be_visible()
            await expect(q.locator('html')).to_have_attribute('data-startup','ready',timeout=12000)
            await expect(q.locator('#portfolio-loader')).to_have_count(0)
            expected = 'is-enhanced' if name in ('mobile','small-phone') else 'is-fallback'
            await expect(q.locator('.skyfold-hero')).to_have_class('skyfold-hero '+expected)
            assert await q.evaluate('document.documentElement.scrollWidth<=innerWidth')
            await q.get_by_role('button',name='Open menu',exact=True).click()
            await q.locator('.editorial-menu a[href="#projects"]').click()
            await q.wait_for_function('Math.abs(document.querySelector("#projects").getBoundingClientRect().top-24)<3')
            if name=='mobile': await q.screenshot(path=str(OUT/'mobile-ready.png'))
            results.append(name)
            await c.close()
        print('PASS: mobile, small phone, reduced motion, unavailable WebGL and Save Data',flush=True)

        c=await browser.new_context(viewport={'width':390,'height':580})
        q=await c.new_page()
        await q.route('**/architectural-tunnel-poster.webp',delay_poster)
        await q.route('**/assets/engine-*.js',delay_engine)
        await q.goto(BASE,wait_until='domcontentloaded')
        await expect(q.locator('.skyfold-hero')).to_have_class('skyfold-hero is-fallback')
        await q.set_viewport_size({'width':1440,'height':1000})
        await expect(q.locator('html')).to_have_attribute('data-scene','pending')
        await q.wait_for_timeout(1100)
        assert await q.locator('#root').evaluate('(r)=>r.inert&&getComputedStyle(r).visibility==="hidden"')
        await expect(q.locator('html')).to_have_attribute('data-startup','ready',timeout=12000)
        await expect(q.locator('html')).to_have_attribute('data-scene','enhanced')
        await c.close()
        print('PASS: resize during loading waits for the newly selected scene',flush=True)

        # A hung optional enhancement resolves to a usable fallback and cannot pop in late.
        c=await browser.new_context(viewport={'width':1440,'height':1000})
        q=await c.new_page()
        async def stalled_engine(route):
            await asyncio.sleep(8)
            await route.continue_()
        await q.route('**/assets/engine-*.js',stalled_engine)
        await q.goto(BASE,wait_until='domcontentloaded')
        await expect(q.locator('html')).to_have_attribute('data-startup','ready',timeout=12000)
        await expect(q.locator('html')).to_have_attribute('data-scene','fallback')
        await q.wait_for_timeout(1500)
        assert await q.locator('canvas.skyfold-webgl').count()==0
        assert not await q.locator('#root').evaluate('(r)=>r.inert')
        await c.close()
        assert not errors,errors
        result={'result':'PASS','navigation':timings,'fallbacks':results,'checks':['no incomplete first-view flash','real readiness progress','fully rendered laptop on reveal','bounded navigation','history and input interruption','responsive fallbacks','hung enhancement cannot appear late'],'errors':errors}
        (OUT/'results.json').write_text(json.dumps(result,indent=2))
        print(json.dumps(result),flush=True)
        await browser.close()

asyncio.run(main())
