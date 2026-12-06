from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json,os
BASE=os.environ.get('PORTFOLIO_URL','http://127.0.0.1:5173')
out=Path('.qa/skyfold');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True,args=['--enable-webgl','--ignore-gpu-blocklist']);c=b.new_context(viewport={'width':1440,'height':1000});page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(BASE,wait_until='networkidle');expect(page.locator('.skyfold-hero')).to_have_class('skyfold-hero is-enhanced',timeout=60000)
 page.wait_for_timeout(2500);assert page.locator('canvas.skyfold-webgl').count()==1
 world=page.locator('#portfolio-world');world.evaluate('(e)=>e.dataset.identity="original-live-site"');assert page.locator('.skyfold-screen-window > .skyfold-digital-intro').count()==1
 page.locator('.skyfold-digital-intro').evaluate('(e)=>e.dataset.identity="same-screen"');page.screenshot(path=str(out/'final-arrival.png'))
 for ratio in [.3,.55,.8,.95]:
  page.evaluate('(r)=>scrollTo({top:(document.querySelector("#hero").offsetHeight-innerHeight)*r,behavior:"instant"})',ratio);page.wait_for_timeout(400)
 before=page.locator('.tunnel-viewport').bounding_box();page.screenshot(path=str(out/'final-screen.png'));assert abs(before['x'])<2 and abs(before['y'])<2,before
 page.evaluate('scrollTo({top:document.querySelector("#hero").offsetHeight-innerHeight,behavior:"instant"})');page.wait_for_timeout(400)
 after=page.locator('.tunnel-viewport').bounding_box();assert max(abs(before[k]-after[k]) for k in ['x','y','width','height'])<2,(before,after)
 assert page.locator('.skyfold-world-slot > #portfolio-world').count()==1
 expect(page.locator('#tunnel-name')).to_contain_text('Saad Abs')
 assert page.locator('.tunnel-film video').evaluate('(v)=>v.muted && v.paused && v.playsInline')
 page.get_by_role('link',name='Get to know me',exact=True).click();page.wait_for_timeout(1200);assert abs(page.locator('#about').bounding_box()['y'])<300
 page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(700);assert page.locator('.skyfold-screen-window > .skyfold-digital-intro').count()==1
 page.get_by_role('button',name='Open menu',exact=True).click();page.locator('.editorial-menu a[href="#projects"]').click();page.wait_for_timeout(1600);assert page.locator('.skyfold-world-slot > #portfolio-world').count()==1;assert abs(page.locator('#projects').bounding_box()['y'])<300
 page.get_by_role('button',name='Explore all 16 projects',exact=True).click()
 for trigger in page.locator('.index-row').all():
  trigger.click();expect(page.get_by_role('dialog')).to_be_visible();page.keyboard.press('Escape')
 page.get_by_role('button',name='Close index',exact=True).click()
 downloads=[]
 for tab in page.locator('.folder-tab').all():
  tab.click()
  for link in page.locator('.folder-content:not([hidden]) .resume-download').all():
   assert c.request.get(BASE+link.get_attribute('href')).body().startswith(b'%PDF')
   with page.expect_download() as info:link.click()
   downloads.append(info.value.suggested_filename)
 assert len(downloads)==6
 for width in [320,390,768,1024,1440,1920]:
  page.set_viewport_size({'width':width,'height':1000});page.wait_for_timeout(350);assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 page.set_viewport_size({'width':390,'height':844});page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(300);expect(page.locator('.skyfold-hero')).to_have_class('skyfold-hero is-fallback');assert page.locator('canvas.skyfold-webgl').count()==0;page.screenshot(path=str(out/'final-mobile.png'))
 page.get_by_role('button',name='Open menu',exact=True).click();page.locator('.editorial-menu a[href="#resumes"]').click();expect(page.get_by_role('button',name='Open menu',exact=True)).to_have_attribute('aria-expanded','false')
 page.set_viewport_size({'width':1440,'height':1000});page.emulate_media(reduced_motion='reduce');page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(500);assert page.locator('canvas').count()==0;assert page.locator('.skyfold-world-slot > #portfolio-world').count()==1
 assert page.locator('.skyfold-digital-intro').get_attribute('data-identity')=='same-screen';assert world.get_attribute('data-identity')=='original-live-site';assert not errors,errors
 # WebGL unavailable must leave the non-empty fallback and native site intact.
 other=b.new_page(viewport={'width':1440,'height':1000});other.add_init_script('const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type.includes("webgl"))return null;return original.call(this,type,...args)}')
 other.goto(BASE,wait_until='networkidle');other.wait_for_timeout(1000);assert other.locator('canvas:visible').count()==0;expect(other.locator('.skyfold-device-fallback')).to_be_visible();assert other.locator('.skyfold-world-slot > #portfolio-world').count()==1
 print(json.dumps({'result':'PASS','handoff_max_pixels':max(abs(before[k]-after[k]) for k in ['x','y','width','height']),'checks':['real WebGL scene','live DOM screen identity','continuous native handoff','reverse/state persistence','navigation skip','16 project dialogs','six PDF downloads','six widths','mobile/menu','reduced motion','unavailable WebGL'],'errors':errors}))
 b.close()
