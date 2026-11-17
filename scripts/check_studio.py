from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import sys, json

url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5173/'
out=Path(__file__).resolve().parent.parent/'.qa/studio'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    context=browser.new_context(viewport={'width':1440,'height':1000},reduced_motion='reduce',permissions=['clipboard-read','clipboard-write'])
    page=context.new_page()
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url,wait_until='networkidle',timeout=60000)
    page.evaluate('document.fonts.ready')
    expect(page.locator('h1')).to_contain_text('A curious mind.')
    expect(page.locator('#about')).to_contain_text('July 2027')
    assert not page.locator('canvas').count()
    page.screenshot(path=str(out/'hero-desktop.png'))
    for section in ['about','projects','experience','skills','resumes','contact']:
        page.locator('#'+section).evaluate('(e)=>scrollTo({top:e.getBoundingClientRect().top+scrollY-110,behavior:"instant"})')
        page.screenshot(path=str(out/f'{section}-desktop.png'))
    for index in range(4):
        page.locator('.gallery-dots button').nth(index).click()
        expect(page.locator('.gallery-card.is-active')).to_have_count(1)
        trigger=page.locator('.gallery-card.is-active .gallery-cover')
        trigger.click();expect(page.get_by_role('dialog')).to_be_visible()
        page.keyboard.press('Escape');expect(trigger).to_be_focused()
    page.get_by_role('button',name='Next project',exact=True).click()
    expect(page.locator('.gallery-caption')).to_contain_text('FindUrWay')
    page.locator('.gallery-card.is-active .gallery-cover').focus()
    page.keyboard.press('ArrowRight')
    expect(page.locator('.gallery-caption')).to_contain_text('Maroc Modis LMS')
    page.get_by_role('button',name='Save featured Maroc Modis LMS',exact=True).click()
    page.get_by_role('button',name='Explore all 15 projects',exact=True).click()
    expect(page.locator('.index-row')).to_have_count(15)
    page.get_by_role('searchbox',name='Search projects').fill('Jenkins')
    expect(page.locator('.index-row')).to_have_count(1)
    page.locator('.index-row').click();expect(page.get_by_role('dialog')).to_contain_text('parallel')
    page.keyboard.press('Escape')
    page.get_by_role('searchbox',name='Search projects').fill('')
    for trigger in page.locator('.index-row').all():
        trigger.click();expect(page.get_by_role('dialog')).to_be_visible()
        assert page.get_by_role('dialog').evaluate('(e)=>e.scrollWidth<=e.clientWidth')
        page.keyboard.press('Escape');expect(trigger).to_be_focused()
    page.get_by_role('button',name='Close index',exact=True).click()
    downloads=[]
    for tab in page.locator('.folder-tab').all():
        tab.click();expect(tab).to_have_attribute('aria-expanded','true')
        for link in page.locator('.folder-content:not([hidden]) .resume-download').all():
            href=link.get_attribute('href')
            response=context.request.get(url.rstrip('/')+href if href.startswith('/') else href)
            assert response.ok and response.body().startswith(b'%PDF')
            with page.expect_download() as download:link.click()
            assert download.value.failure() is None
            downloads.append(download.value.suggested_filename)
    assert len(set(downloads))==6
    tabs=page.get_by_role('tab');tabs.first.focus();page.keyboard.press('ArrowDown')
    expect(tabs.nth(1)).to_have_attribute('aria-selected','true')
    page.get_by_role('button',name='Copy email address').click()
    assert page.evaluate('navigator.clipboard.readText()')=='hmssaad156@gmail.com'
    for width in [320,360,390,650,768,900,1024,1440,1920]:
        page.set_viewport_size({'width':width,'height':900})
        page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(200)
        page.screenshot(path=str(out/f'hero-{width}.png'))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'Overflow at {width}'
        for heading in page.locator('h1,h2,h3').all():
            if heading.is_visible():
                assert heading.evaluate('(e)=>e.scrollWidth<=e.clientWidth+2'),f'{width}: {heading.inner_text()}'
    page.set_viewport_size({'width':390,'height':844})
    for section in ['about','projects','experience','skills','resumes','contact']:
        page.locator('#'+section).evaluate('(e)=>scrollTo({top:e.getBoundingClientRect().top+scrollY-100,behavior:"instant"})')
        page.screenshot(path=str(out/f'{section}-mobile.png'))
    page.get_by_role('button',name='Open menu',exact=True).click()
    page.get_by_role('navigation').locator('a[href="#resumes"]').click()
    expect(page.get_by_role('navigation')).not_to_be_visible()
    page.emulate_media(reduced_motion='no-preference')
    expect(page.locator('html')).to_have_attribute('data-motion','on')
    page.wait_for_timeout(200)
    page.evaluate('scrollTo({top:0,behavior:"instant"})');page.wait_for_timeout(1200)
    assert page.locator('.hero-floating-project').first.evaluate('(e)=>getComputedStyle(e).animationPlayState')=='running'
    page.get_by_role('button',name='Pause animations',exact=True).click()
    assert page.locator('.hero-floating-project').first.evaluate('(e)=>getComputedStyle(e).animationPlayState')=='paused'
    assert not errors,errors
    print(json.dumps({'result':'PASS','projects':15,'downloads':downloads,'checks':['gallery buttons and keyboard','15 dialogs and focus return','Jenkins search','six new PDF downloads','expertise keyboard navigation','email clipboard','nine responsive widths','mobile menu','motion toggle'],'errors':errors}))
    browser.close()
