from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json,sys
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5173/'
out=Path(__file__).resolve().parent.parent/'.qa/studio'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 context=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='no-preference')
 page=context.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url,wait_until='networkidle',timeout=60000)
 page.locator('.gallery-stage').scroll_into_view_if_needed();page.wait_for_timeout(1000)
 session=context.new_cdp_session(page)
 box=page.locator('.gallery-card.is-active .gallery-cover').bounding_box()
 y=box['y']+90
 session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':290,'y':y}]})
 for x in [260,220,180,140,100]:
  session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y}]});page.wait_for_timeout(30)
 session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 expect(page.locator('.gallery-caption')).to_contain_text('Maroc Modis LMS')
 expect(page.get_by_role('dialog')).to_have_count(0)
 early=page.locator('.gallery-card.is-active').evaluate('(e)=>getComputedStyle(e).transform')
 page.wait_for_timeout(1000)
 settled=page.locator('.gallery-card.is-active').evaluate('(e)=>getComputedStyle(e).transform')
 assert early!=settled,'Card did not transition'
 image=page.locator('.gallery-card.is-active img')
 page.wait_for_function('(e)=>e.complete&&e.naturalWidth>0',arg=image.element_handle())
 page.screenshot(path=str(out/'gallery-touch.png'))
 before=page.evaluate('scrollY')
 session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':195,'y':600}]})
 for y in [550,500,450,400,350]:
  session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':195,'y':y}]});page.wait_for_timeout(30)
 session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 page.wait_for_timeout(300)
 assert page.evaluate('scrollY')>before+50,'Gallery blocked vertical page scrolling'
 expect(page.locator('.gallery-caption')).to_contain_text('Maroc Modis LMS')
 page.locator('#resumes').scroll_into_view_if_needed();page.wait_for_timeout(250)
 assert page.locator('.hero-floating-project').first.evaluate('(e)=>getComputedStyle(e).animationPlayState')=='paused'
 page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(300)
 assert page.locator('.hero-floating-project').first.evaluate('(e)=>getComputedStyle(e).animationPlayState')=='running'
 page.emulate_media(reduced_motion='reduce');page.wait_for_timeout(200)
 expect(page.locator('html')).to_have_attribute('data-motion','off')
 assert page.locator('.hero-floating-project').first.evaluate('(e)=>getComputedStyle(e).animationPlayState')=='paused'
 assert not errors,errors
 print(json.dumps({'result':'PASS','checks':['native touch swipe','animated card transition','no accidental dialog','vertical scrolling preserved','offscreen motion pauses','motion resumes','reduced motion'],'errors':errors}))
 b.close()
