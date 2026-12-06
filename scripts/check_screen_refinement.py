"""Scroll-scrubbed tunnel, projection continuity, access and responsive checks."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json, os
BASE=os.environ.get('PORTFOLIO_URL','http://127.0.0.1:5173')
out=Path('.qa/tunnel');out.mkdir(exist_ok=True)

def scroll_journey(page,p):
    page.evaluate('''p=>{const s=document.querySelector('.skyfold-world-slot');const intro=document.querySelector('.skyfold-digital-intro');const screens=parseFloat(getComputedStyle(intro).getPropertyValue('--journey-screens'));scrollTo({top:s.offsetTop+(screens-1)*innerHeight*p,behavior:'instant'})}''',p)
    page.wait_for_timeout(300)

def settled_video(page):
    page.wait_for_function('''()=>{const v=document.querySelector('.tunnel-film video');return v.readyState>=2 && !v.seeking && Math.abs(v.currentTime-Number(v.dataset.targetTime))<.12}''',timeout=15000)
    return page.locator('.tunnel-film video').evaluate('(v)=>v.currentTime')

results={}
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page(viewport={'width':1440,'height':1000})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(BASE,wait_until='networkidle')
    expect(page.locator('.skyfold-hero')).to_have_class('skyfold-hero is-enhanced',timeout=60000)
    film=page.locator('.tunnel-film video');expect(film).to_have_class('is-decoded',timeout=15000)
    film.evaluate('(v)=>v.dataset.identity="one-real-film"')
    page.screenshot(path=str(out/'hero.png'))
    assert page.locator('.skyfold-screen-window #portfolio-world').count()==0
    page.evaluate('scrollTo({top:document.querySelector(".skyfold-world-slot").offsetTop*.95,behavior:"instant"})');page.wait_for_timeout(300)
    before=page.locator('.tunnel-viewport').bounding_box();pre_time=settled_video(page)
    scroll_journey(page,0);after=page.locator('.tunnel-viewport').bounding_box();native_time=settled_video(page)
    handoff=max(abs(before[k]-after[k]) for k in ['x','y','width','height']);assert handoff<2,(before,after)
    assert abs(pre_time-native_time)<.2,(pre_time,native_time)
    assert film.get_attribute('data-identity')=='one-real-film'
    assert film.evaluate('(v)=>v.paused && v.muted && v.playsInline && !v.loop')
    page.wait_for_timeout(400);assert abs(film.evaluate('(v)=>v.currentTime')-native_time)<.05,'Film advances while scroll is idle'
    times=[]
    for value,chapter in [(0,0),(.48,1),(.87,2),(.1,0)]:
        scroll_journey(page,value);times.append(settled_video(page))
        expect(page.locator('.tunnel-viewport')).to_have_attribute('data-chapter',str(chapter))
        assert page.locator('.tunnel-panel[aria-hidden="false"]').count()==1
        assert page.locator('.tunnel-panel').nth(chapter).evaluate('(e)=>!e.inert')
        assert abs(page.locator('.tunnel-viewport').bounding_box()['y'])<2
        page.screenshot(path=str(out/f'chapter-{chapter}.png'))
    assert times[0]<times[1]<times[2] and times[3]<times[1],times
    # No two headlines should be superimposed during a change of chapter.
    for value in [.26,.29,.31,.34,.61,.64,.66,.69]:
        scroll_journey(page,value)
        count=page.locator('.tunnel-panel').evaluate_all('(els)=>els.filter(e=>Number(getComputedStyle(e).opacity)>.05).length')
        assert count<=1,(value,count)
    page.get_by_role('button',name='How I think',exact=True).click();page.wait_for_timeout(1200)
    expect(page.locator('.tunnel-viewport')).to_have_attribute('data-chapter','1')
    page.get_by_role('link',name='Continue to the portfolio',exact=True).click();page.wait_for_timeout(1500)
    assert abs(page.locator('#about').bounding_box()['y'])<300
    page.screenshot(path=str(out/'about.png'))
    page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(600)
    assert page.locator('.skyfold-screen-window .tunnel-viewport').count()==1
    assert film.get_attribute('data-identity')=='one-real-film'
    # Every chapter must fit between the masthead and navigation, including small phones.
    for width,height in [(320,667),(390,844),(650,900),(768,900),(1024,768),(1440,800),(1920,1080)]:
        page.set_viewport_size({'width':width,'height':height});page.wait_for_timeout(400)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,height)
        for value,chapter in [(0,0),(.48,1),(.87,2)]:
            scroll_journey(page,value)
            box=page.locator('.tunnel-panel').nth(chapter).bounding_box();head=page.locator('.tunnel-masthead').bounding_box();foot=page.locator('.tunnel-footer').bounding_box()
            assert box['y']>=head['y']+head['height']-1 and box['y']+box['height']<=foot['y']+1,(width,height,chapter,box,head,foot)
    assert not errors,errors
    results.update({'handoff_pixels':handoff,'projected_time':pre_time,'native_time':native_time,'forward_reverse_times':times,'errors':errors})
    page.close()
    mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    requests=[];mobile.on('request',lambda r:requests.append(r.url) if '.mp4' in r.url else None)
    mobile.goto(BASE,wait_until='networkidle');mobile.get_by_role('button',name='Enter my world',exact=True).click();mobile.wait_for_timeout(1400)
    expect(mobile.locator('.tunnel-film video')).to_have_class('is-decoded',timeout=15000)
    scroll_journey(mobile,.48);settled_video(mobile);mobile.screenshot(path=str(out/'mobile.png'))
    assert requests and all('architectural-tunnel-mobile.mp4' in url for url in requests),requests
    scroll_journey(mobile,.87);mobile.get_by_role('link',name='Explore my work',exact=True).click();mobile.wait_for_timeout(1400)
    assert abs(mobile.locator('#projects').bounding_box()['y'])<300
    mobile.close()
    for mode in ['reduced','data-saver','unavailable-film']:
        fallback=browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce' if mode=='reduced' else 'no-preference')
        requests=[];fallback.on('request',lambda r:requests.append(r.url) if '.mp4' in r.url else None)
        if mode=='data-saver':fallback.add_init_script('Object.defineProperty(navigator,"connection",{value:{saveData:true}})')
        if mode=='unavailable-film':fallback.route('**/videos/*.mp4',lambda route:route.abort())
        fallback.goto(BASE,wait_until='networkidle');fallback.get_by_role('button',name='Enter my world',exact=True).click();fallback.wait_for_timeout(1300)
        assert fallback.locator('.tunnel-film img').evaluate('(i)=>i.complete && i.naturalWidth>0')
        if mode!='unavailable-film':
            assert not requests,(mode,requests)
            assert fallback.locator('.tunnel-panel[aria-hidden="false"]').count()==3
            assert fallback.locator('.tunnel-panel').evaluate_all('(els)=>els.every(e=>!e.inert)')
        else:
            scroll_journey(fallback,.48);expect(fallback.locator('#tunnel-method')).to_be_visible()
        fallback.close()
    browser.close()
results['result']='PASS';print(json.dumps(results));(out/'results.json').write_text(json.dumps(results,indent=2))
