"""Browser regression checks for the selected-work carousel and editorial menu."""
import json
import os
import time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

BASE = os.environ.get('PORTFOLIO_URL', 'http://127.0.0.1:5174')
OUT = Path('.qa/work-navigation')
OUT.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    context = browser.new_context(viewport={'width': 1440, 'height': 1000})
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(BASE, wait_until='networkidle')
    page.wait_for_timeout(1200)

    def menu():
        page.get_by_role('button', name='Open menu', exact=True).click()
        expect(page.locator('.editorial-menu')).to_be_visible()
        page.wait_for_timeout(450)

    def visit(section):
        menu()
        page.locator(f'.editorial-menu a[href="#{section}"]').click()
        expect(page.locator('.editorial-menu')).not_to_be_visible()
        page.wait_for_timeout(1100)

    def pos():
        return float(page.locator('.work-carousel-stage').get_attribute('data-position'))

    menu()
    for _ in range(12):
        page.keyboard.press('Tab')
        assert page.evaluate('document.activeElement.closest(".editorial-menu") !== null')
    page.screenshot(path=str(OUT / 'menu-desktop.png'))
    page.keyboard.press('Escape')
    expect(page.get_by_role('button', name='Open menu', exact=True)).to_be_focused()
    assert page.evaluate('document.body.style.overflow') != 'hidden'
    visit('projects')
    stage = page.locator('.work-carousel-stage')
    stage.scroll_into_view_if_needed()
    page.mouse.move(0, 0)
    page.wait_for_timeout(350)

    # Observe a complete natural cycle, including the invisible back-of-ring wrap.
    start = pos()
    previous = {}
    seams = 0
    deadline = time.monotonic() + 49
    while pos() < start + 5 and time.monotonic() < deadline:
        sample = page.locator('.work-carousel-card').evaluate_all('''cards => cards.map(c => ({
            id:c.dataset.project, offset:+c.dataset.offset, opacity:+c.style.opacity,
            x:c.getBoundingClientRect().x
        }))''')
        for card in sample:
            old = previous.get(card['id'])
            if old and abs(card['offset'] - old['offset']) > 4:
                assert card['opacity'] < .03 and old['opacity'] < .03, (old, card)
                seams += 1
            previous[card['id']] = card
        page.wait_for_timeout(90)
    assert pos() >= start + 5, ('automatic cycle did not complete', start, pos())
    assert seams >= 4, seams
    print('PASS: complete continuous cycle; invisible wraps', seams, flush=True)
    menu()
    page.wait_for_timeout(1400)
    hold=pos();page.wait_for_timeout(400)
    assert abs(pos()-hold)<.001, 'carousel moves behind the open navigation'
    page.keyboard.press('Escape');page.wait_for_timeout(700)
    assert pos()>hold+.02

    # Hover pauses, raises and straightens a side card; leaving resumes in place.
    side = page.locator('.work-carousel-card').evaluate_all('''cards => cards.map(c=>({
        id:c.dataset.project,d:+c.dataset.offset,r:c.getBoundingClientRect().toJSON()
    })).filter(c=>c.d>.65&&c.d<1.8).sort((a,b)=>a.d-b.d)[0]''')
    card = page.locator(f'[data-project="{side["id"]}"]')
    r = card.bounding_box()
    page.mouse.move(r['x'] + r['width'] - 16, r['y'] + 70)
    page.wait_for_timeout(700)
    hold = pos()
    page.wait_for_timeout(500)
    assert abs(pos()-hold) < .002, ('hover did not pause', hold, pos())
    z = int(card.evaluate('(e)=>e.style.zIndex'))
    other_z = page.locator('.work-carousel-card').evaluate_all('(cs)=>cs.map(e=>+e.style.zIndex)')
    assert z == max(other_z), (z, other_z)
    page.mouse.move(0, 0)
    page.wait_for_timeout(850)
    assert pos() > hold + .04, ('hover leave did not resume', hold, pos())

    side = page.locator('.work-carousel-card').evaluate_all('''cards => cards.map(c=>({
        id:c.dataset.project,d:+c.dataset.offset
    })).filter(c=>c.d>.65&&c.d<1.8).sort((a,b)=>a.d-b.d)[0]''')
    card = page.locator(f'[data-project="{side["id"]}"]')
    r = card.bounding_box()
    page.mouse.click(r['x'] + r['width'] - 16, r['y'] + 70)
    page.wait_for_timeout(750)
    expect(page.locator('.is-current')).to_have_attribute('data-project',side['id'])
    assert abs(pos()-round(pos())) < .002
    assert page.locator('.project-dialog[open]').count()==0

    # Side selection and all five case studies remain reachable by keyboard.
    stage.focus()
    for _ in range(6):
        page.keyboard.press('ArrowRight')
        page.wait_for_timeout(650)
        assert abs(pos()-round(pos())) < .002
        expect(page.locator('.is-current .work-card-cover')).to_be_focused()
    page.keyboard.press('Enter')
    expect(page.locator('.project-dialog')).to_be_visible()
    page.keyboard.press('Escape')

    # Mouse drag tracks continuously and release settles without opening a case.
    r = stage.bounding_box()
    page.mouse.move(r['x']+r['width']/2, r['y']+120)
    before = pos()
    page.mouse.down()
    page.mouse.move(r['x']+r['width']/2-200, r['y']+123, steps=16)
    assert pos() > before + .4
    page.mouse.up()
    page.wait_for_timeout(650)
    assert abs(pos()-round(pos())) < .002
    assert page.locator('.project-dialog[open]').count() == 0
    page.mouse.move(0, 0)
    stage.focus()
    hold = pos(); page.wait_for_timeout(650)
    assert abs(pos()-hold) < .004, 'keyboard focus did not pause movement'

    # Offscreen and reduced-motion views remain still.
    visit('contact')
    hold = pos(); page.wait_for_timeout(500)
    assert pos() == hold
    visit('projects')
    page.get_by_role('button', name='Explore all 16 projects', exact=True).click()
    assert page.locator('.index-entry').count() == 16
    for button in page.locator('.index-row').all():
        button.click()
        expect(page.locator('.project-dialog')).to_be_visible()
        assert page.locator('#project-dialog-title').inner_text()
        page.keyboard.press('Escape')
    page.get_by_role('searchbox', name='Search projects').fill('PFE Planning')
    expect(page.locator('.index-entry')).to_have_count(1)
    page.get_by_role('button', name='Read PFE Planning System', exact=True).click()
    expect(page.locator('#project-dialog-title')).to_have_text('PFE Planning System')
    assert page.locator('.project-dialog a[href="https://github.com/TahaLamhandi/PFE-Planning-System"]').count() == 1
    assert page.locator('.project-dialog img').first.evaluate('(e)=>e.complete&&e.naturalWidth===1440')
    page.screenshot(path=str(OUT / 'pfe-case-study.png'))
    page.keyboard.press('Escape')
    page.get_by_role('button', name='Save PFE Planning System', exact=True).click()
    expect(page.get_by_role('button', name='Unsave PFE Planning System', exact=True)).to_have_attribute('aria-pressed', 'true')
    page.get_by_role('button', name='Compare saved projects', exact=True).click()
    expect(page.locator('#project-comparison')).to_contain_text('PFE Planning System')
    page.get_by_role('searchbox', name='Search projects').fill('')
    page.get_by_role('button', name='Close index', exact=True).click()
    page.evaluate('document.activeElement.blur()')

    for section in ['about', 'experience', 'skills', 'resumes', 'contact', 'hero', 'projects']:
        visit(section)
        box = page.locator(f'#{section}').bounding_box()
        assert box['y'] < 220 and box['y']+box['height'] > 0, (section,box)
    print('PASS: menu focus, anchors, drag, keyboard, 16 case studies, PFE search/save/compare', flush=True)

    for width, height in [(320,667),(390,844),(768,900),(1024,768),(1440,1000),(1920,1080)]:
        page.set_viewport_size({'width':width,'height':height})
        visit('projects')
        stage.scroll_into_view_if_needed()
        page.mouse.move(0,0)
        # Keyboard places every card at the center, including first/last wrap.
        stage.focus()
        for _ in range(5):
            page.keyboard.press('ArrowRight'); page.wait_for_timeout(620)
            box=page.locator('.is-current').bounding_box()
            assert box['x']>=-1 and box['x']+box['width']<=width+1, (width,box)
        stride=stage.evaluate('(e)=>e.querySelector("article").offsetWidth*parseFloat(getComputedStyle(e).getPropertyValue("--work-card-step"))')
        for _ in range(11):
            stage.dispatch_event('wheel',{'deltaX':stride*.12,'deltaY':0})
            page.wait_for_timeout(60)
            box=page.locator('.is-current').bounding_box()
            assert box['x']>=-1 and box['x']+box['width']<=width+1, ('moving center clipped',width,box)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        page.screenshot(path=str(OUT / f'work-{width}.png'))
        menu()
        page.screenshot(path=str(OUT / f'menu-{width}.png'))
        page.keyboard.press('Escape')
    page.emulate_media(reduced_motion='reduce')
    page.wait_for_timeout(500)
    hold=pos(); page.wait_for_timeout(700)
    assert pos()==hold
    stage.focus();page.keyboard.press('ArrowRight');page.wait_for_timeout(100)
    assert abs(pos()-round(pos()))<.001

    # Real touch input, with native vertical scrolling kept available.
    mobile=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    touch=mobile.new_page();touch.goto(BASE,wait_until='networkidle')
    touch.locator('.work-carousel-stage').scroll_into_view_if_needed();touch.wait_for_timeout(500)
    ts=touch.locator('.work-carousel-stage');before=float(ts.get_attribute('data-position'))
    r=ts.bounding_box();y=max(40,r['y']+140)
    session=mobile.new_cdp_session(touch)
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':275,'y':y}]})
    touch.wait_for_timeout(80)
    for x in range(265,95,-10):
        session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y+2}]})
        touch.wait_for_timeout(20)
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    touch.wait_for_timeout(700)
    after=float(ts.get_attribute('data-position'))
    assert after > before+.6, ('touch swipe failed',before,after)
    assert touch.locator('.project-dialog[open]').count()==0
    before_scroll=touch.evaluate('scrollY')
    session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':195,'y':y}]})
    touch.wait_for_timeout(80)
    for delta in range(10,141,10):
        session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':197,'y':y-delta}]})
        touch.wait_for_timeout(20)
    session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    touch.wait_for_timeout(400)
    assert touch.evaluate('scrollY')>before_scroll+25, 'vertical touch scrolling blocked'
    assert not errors, errors
    result={'result':'PASS','checks':['full automatic loop and invisible seam','hover pause/raise/resume','keyboard focus and wrap','mouse and touch drag','keyboard focus pause','offscreen pause','16 case studies','PFE screenshot/source/search/shortlist','all menu anchors and focus trap','six responsive widths','reduced motion'],'errors':errors}
    (OUT/'results.json').write_text(json.dumps(result,indent=2))
    print(json.dumps(result),flush=True)
    browser.close()
