"""Verify chapter transitions, responsive cloud input and automatic motion preferences."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE=os.environ.get('PORTFOLIO_URL','http://127.0.0.1:4173')
OUT=Path('.qa/dynamic-journey');OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page(viewport={'width':1440,'height':1000})
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(BASE,wait_until='networkidle')
    expect(page.locator('html')).to_have_attribute('data-startup','ready',timeout=15000)
    expect(page.locator('html')).to_have_attribute('data-scene','enhanced')
    stage=page.locator('.skyfold-stage')
    assert page.locator('.skyfold-copy h1 em').evaluate('(e)=>getComputedStyle(e).color')=='rgb(52, 78, 82)'
    page.mouse.move(160,230,steps=10)
    page.wait_for_function('Number(document.querySelector(".skyfold-stage").dataset.cloudResponse?.split(",")[0])<-.5',timeout=5000)
    left=stage.get_attribute('data-cloud-response')
    page.screenshot(path=str(OUT/'clouds-left.png'))
    page.mouse.move(1240,740,steps=14)
    page.wait_for_function('Number(document.querySelector(".skyfold-stage").dataset.cloudResponse?.split(",")[0])>.5',timeout=5000)
    right=stage.get_attribute('data-cloud-response')
    page.screenshot(path=str(OUT/'clouds-right.png'))
    page.get_by_role('button',name='Open menu',exact=True).click()
    assert page.get_by_role('button',name='Pause animations',exact=True).count()==0
    assert page.get_by_role('button',name='Pause motion',exact=True).count()==0
    assert page.locator('.editorial-menu-bottom button').count()==0
    page.wait_for_timeout(300);held=stage.get_attribute('data-cloud-time')
    page.wait_for_timeout(650);assert stage.get_attribute('data-cloud-time')==held
    page.locator('.editorial-menu a[href="#experience"]').click()
    page.wait_for_timeout(900)
    panel=page.locator('#chapter-panel .chapter-current')
    expect(panel).to_have_attribute('data-transition','settled')
    page.evaluate('''()=>{window.chapterStates=[];new MutationObserver(ms=>ms.forEach(m=>{
      if(m.type==='attributes'&&m.attributeName==='data-transition')chapterStates.push(m.target.dataset.transition);
    })).observe(document.querySelector('#chapter-panel'),{subtree:true,attributes:true})}''')
    page.locator('#chapter-tab-1').click()
    expect(panel.locator('h3')).to_have_text('SavoirExpert')
    expect(panel).to_have_attribute('data-transition','settled')
    states=page.evaluate('chapterStates')
    assert 'leaving' in states and 'entering' in states and 'settled' in states,states
    page.locator('#chapter-tab-2').click()
    expect(panel.locator('h3')).to_have_text('ENSA Al Hoceima')
    expect(panel).to_have_attribute('data-transition','settled')
    expect(page.locator('#chapter-panel')).to_have_attribute('aria-labelledby','chapter-tab-2')
    assert panel.evaluate('(e)=>!e.inert&&Number(getComputedStyle(e).opacity)===1')
    marker=page.locator('.chapter-marker').bounding_box();selected=page.locator('#chapter-tab-2').bounding_box()
    assert abs(marker['y']-selected['y'])<2 and abs(marker['height']-selected['height'])<2,(marker,selected)
    page.screenshot(path=str(OUT/'education-desktop.png'))

    # Switch again before either transition completes. The latest request wins.
    page.evaluate('''()=>new Promise(resolve=>{const choices=[0,1,2,0,2,1,0,2];let n=0;
      const timer=setInterval(()=>{document.getElementById('chapter-tab-'+choices[n++]).click();
        if(n===choices.length){clearInterval(timer);resolve();}},35)})''')
    expect(panel.locator('h3')).to_have_text('ENSA Al Hoceima')
    expect(panel).to_have_attribute('data-transition','settled')
    assert page.locator('#chapter-panel article:not([aria-hidden="true"])').count()==1
    assert panel.evaluate('(e)=>!e.inert&&[...e.children].every(c=>Number(getComputedStyle(c).opacity)>.99)')
    page.locator('#chapter-tab-2').focus();page.keyboard.press('Home')
    expect(page.locator('#chapter-tab-0')).to_be_focused()
    expect(panel.locator('h3')).to_have_text('Maroc Modis / Triumph')
    expect(panel).to_have_attribute('data-transition','settled')
    panel.get_by_role('button',name='Explore the project').click()
    expect(page.locator('#project-dialog-title')).to_have_text('Maroc Modis LMS')
    page.keyboard.press('Escape')
    print('PASS: wind response, menu suspension, exit/entrance, rapid selection, keyboard and project link',flush=True)

    for width,height in [(320,667),(390,844),(768,900),(1440,1000)]:
        page.set_viewport_size({'width':width,'height':height})
        page.locator('#experience').scroll_into_view_if_needed()
        page.locator('#chapter-tab-2').click()
        expect(panel.locator('h3')).to_have_text('ENSA Al Hoceima')
        expect(panel).to_have_attribute('data-transition','settled')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        assert panel.bounding_box()['width']>200,width
        if width==390: page.screenshot(path=str(OUT/'education-mobile.png'))
        page.locator('#chapter-tab-0').click()
        expect(panel.locator('h3')).to_have_text('Maroc Modis / Triumph')
        expect(panel).to_have_attribute('data-transition','settled')

    page.emulate_media(reduced_motion='reduce');page.wait_for_timeout(200)
    assert page.locator('canvas').count()==0
    page.locator('#chapter-tab-2').click()
    expect(panel.locator('h3')).to_have_text('ENSA Al Hoceima')
    expect(panel).to_have_attribute('data-transition','settled')
    assert panel.evaluate('(e)=>!e.inert&&getComputedStyle(e).opacity==="1"&&getComputedStyle(e).transform==="none"')
    page.emulate_media(reduced_motion='no-preference');page.wait_for_timeout(800)
    # Returning to motion can re-enable the Skills overlay at the current scroll offset.
    page.get_by_role('button',name='Open menu').click()
    page.locator('.editorial-menu a[href="#experience"]').click()
    page.wait_for_timeout(450)
    page.locator('#chapter-tab-1').click()
    expect(panel.locator('h3')).to_have_text('SavoirExpert')
    expect(panel).to_have_attribute('data-transition','settled')
    page.close()

    # Lightweight clouds respond to a mouse, while real touch retains native scroll.
    context=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    mobile=context.new_page();mobile.on('pageerror',lambda e:errors.append(str(e)))
    mobile.add_init_script('Object.defineProperty(navigator,"hardwareConcurrency",{value:2})')
    mobile.goto(BASE,wait_until='networkidle')
    expect(mobile.locator('html')).to_have_attribute('data-startup','ready',timeout=15000)
    veil=mobile.locator('.skyfold-cloud-veil')
    mobile.mouse.move(40,200,steps=10)
    mobile.wait_for_function('Number(document.querySelector(".skyfold-cloud-veil").dataset.cloudResponse?.split(",")[0])<-.5')
    mobile.mouse.move(350,500,steps=10)
    mobile.wait_for_function('Number(document.querySelector(".skyfold-cloud-veil").dataset.cloudResponse?.split(",")[0])>.5')
    mobile.mouse.move(500,900);mobile.wait_for_timeout(700)
    session=context.new_cdp_session(mobile)
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':195,'y':640}]})
    for y in range(620,270,-20):
        session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':197,'y':y}]})
        mobile.wait_for_timeout(20)
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    mobile.wait_for_timeout(500)
    assert mobile.evaluate('scrollY')>100,'clouds blocked touch scrolling'
    response=veil.get_attribute('data-cloud-response').split(',')
    assert abs(float(response[0]))<.05 and abs(float(response[1]))<.05,response
    context.close()
    assert not errors,errors
    result={'result':'PASS','wind':{'left':left,'right':right},'checks':['no visible motion switches','slate opening palette','desktop and lightweight cloud interaction','clouds suspend behind menu','chapter departure and arrival','rapid selection and keyboard focus','experience project dialog','four responsive widths','native touch scrolling','live reduced-motion changes'],'errors':errors}
    (OUT/'results.json').write_text(json.dumps(result,indent=2));print(json.dumps(result),flush=True)
    browser.close()
