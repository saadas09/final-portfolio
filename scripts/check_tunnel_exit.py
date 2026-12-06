"""Exercise the live About portal, native handoff, reverse scroll and fallbacks."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json,os,re
BASE=os.environ.get('PORTFOLIO_URL','http://127.0.0.1:5173')
out=Path('.qa/tunnel-exit');out.mkdir(exist_ok=True)

def geometry(page):
 return page.evaluate('''()=>{const v=document.querySelector('.tunnel-viewport'),s=v.closest('section');return {start:document.querySelector('.skyfold-world-slot').getBoundingClientRect().top+scrollY,story:(parseFloat(getComputedStyle(s).getPropertyValue('--journey-screens'))-1)*innerHeight,exit:parseFloat(getComputedStyle(document.querySelector('.tunnel-exit-distance')).height)}}''')

def seek_exit(page,g,value):
 page.evaluate('y=>scrollTo({top:y,behavior:"instant"})',g['start']+g['story']+g['exit']*value);page.wait_for_timeout(160)

measurements=[]
with sync_playwright() as p:
 browser=p.chromium.launch(channel='chrome',headless=True)
 page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.goto(BASE,wait_until='networkidle');expect(page.locator('.skyfold-hero')).to_have_class('skyfold-hero is-enhanced',timeout=60000)
 about=page.locator('#about');about.evaluate('(a)=>a.dataset.identity="one-live-about"')
 assert page.locator('#about').count()==1 and page.locator('#profile-title').count()==1
 for width,height in [(1440,1000),(390,844),(320,667),(768,900),(1024,768)]:
  page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(150)
  page.set_viewport_size({'width':width,'height':height});page.wait_for_timeout(350)
  expect(page.locator('.skyfold-hero')).to_have_class(re.compile('is-enhanced' if width>=1000 else 'is-fallback'),timeout=60000)
  g=geometry(page)
  print('viewport',width,height,flush=True)
  assert 180<=g['exit']<=280,g
  scales=[]
  for value in [0,.2,.4,.6,.85,.999,1]:
   seek_exit(page,g,value);scales.append(float(about.evaluate('(a)=>a.style.getPropertyValue("--arrival-scale")')))
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,value)
   assert about.get_attribute('data-identity')=='one-live-about'
   if value==0:expect(about).to_have_attribute('data-portal-state','waiting');assert about.evaluate('(a)=>a.inert')
   if value==.4:
    expect(about).to_have_attribute('data-portal-state','opening')
    assert 0<float(about.evaluate('(a)=>getComputedStyle(a).opacity'))<=1
    page.screenshot(path=str(out/f'mid-{width}.png'))
   if value==.999:before=about.bounding_box();before_scroll=page.evaluate('scrollY')
  assert all(a<=b for a,b in zip(scales,scales[1:])),scales
  after=about.bounding_box();assert abs(after['y'])<1,(width,after)
  delta=max([abs(before[k]-after[k]) for k in ['x','width','height']]+[abs(before['y']+before_scroll-after['y']-page.evaluate('scrollY'))]);assert delta<1,(width,before,after)
  assert about.evaluate('(a)=>!a.inert && getComputedStyle(a).clipPath==="none"')
  page.locator('#about .profile-socials a').first.click(trial=True)
  seek_exit(page,g,1.1);assert abs(about.bounding_box()['y']+g['exit']*.1)<2
  seek_exit(page,g,.5);expect(about).to_have_attribute('data-portal-state','opening');assert about.evaluate('(a)=>a.inert')
  seek_exit(page,g,0);expect(about).to_have_attribute('data-portal-state','waiting')
  assert page.locator('.tunnel-panel[aria-hidden="false"]').count()==1
  measurements.append({'width':width,'height':height,'exit_scroll_pixels':g['exit'],'handoff_displacement':delta})
 page.set_viewport_size({'width':1440,'height':1000});page.wait_for_timeout(400);page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(500)
 # A transformed target must not leave Skip/About navigation midway through the portal.
 page.get_by_role('button',name='Open menu',exact=True).click();page.locator('.editorial-menu a[href="#about"]').click();page.wait_for_timeout(1100);expect(about).to_have_attribute('data-portal-state','arrived');assert abs(about.bounding_box()['y'])<2
 assert page.evaluate('location.hash')=='#about'
 page.screenshot(path=str(out/'complete.png'));assert not errors,errors;page.close()
 for mode in ['reduced','data-saver','landscape']:
  fallback=browser.new_page(viewport={'width':844 if mode=='landscape' else 390,'height':390 if mode=='landscape' else 844},reduced_motion='reduce' if mode=='reduced' else 'no-preference')
  if mode=='data-saver':fallback.add_init_script('Object.defineProperty(navigator,"connection",{value:{saveData:true}})')
  fallback.goto(BASE,wait_until='networkidle');expect(fallback.locator('#portfolio-world')).to_have_attribute('data-tunnel-exit','off')
  assert fallback.locator('#about').evaluate('(a)=>!a.inert && getComputedStyle(a).clipPath==="none" && getComputedStyle(a).transform==="none"')
  assert fallback.locator('.tunnel-panel[aria-hidden="false"]').count()==3
  fallback.close()
 for width,height in [(1440,1000),(390,844)]:
  linked=browser.new_page(viewport={'width':width,'height':height});linked.goto(BASE+'/#about',wait_until='networkidle');linked.wait_for_timeout(1100);expect(linked.locator('#about')).to_have_attribute('data-portal-state','arrived');assert abs(linked.locator('#about').bounding_box()['y'])<2
  linked.close()
 browser.close()
result={'result':'PASS','viewports':measurements,'errors':errors};print(json.dumps(result));(out/'results.json').write_text(json.dumps(result,indent=2))
