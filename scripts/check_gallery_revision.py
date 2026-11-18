from playwright.sync_api import sync_playwright, expect
from pathlib import Path
out=Path('.qa/studio');out.mkdir(exist_ok=True)
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True)
 page=b.new_page(viewport={'width':1440,'height':1000})
 page.goto('http://localhost:5173/',wait_until='networkidle')
 stage=page.locator('.gallery-stage');stage.scroll_into_view_if_needed();page.wait_for_timeout(1000)
 page.screenshot(path=str(out/'gallery-revised.png'))
 stage.focus();page.keyboard.press('ArrowRight');expect(page.locator('.gallery-caption')).to_contain_text('Maroc Modis LMS');page.wait_for_timeout(950)
 box=stage.bounding_box();x=box['x']+box['width']/2;y=box['y']+150
 page.mouse.move(x,y);page.mouse.down();page.mouse.move(x-150,y,steps=10)
 assert stage.evaluate('(e)=>getComputedStyle(e).getPropertyValue("--drag")')!='0px'
 page.mouse.up();expect(page.locator('.gallery-caption')).to_contain_text('Darija');expect(page.get_by_role('dialog')).to_have_count(0)
 page.wait_for_timeout(1000);page.mouse.move(x,y);page.mouse.wheel(180,0)
 expect(page.locator('.gallery-caption')).to_contain_text('RAG')
 page.wait_for_timeout(1000);page.mouse.wheel(-180,0);expect(page.locator('.gallery-caption')).to_contain_text('Darija')
 page.locator('#experience').scroll_into_view_if_needed();page.wait_for_timeout(1000)
 page.get_by_role('tab',name='01').count()
 tabs=page.locator('.chapter-list [role=tab]');tabs.nth(1).click();expect(page.locator('#chapter-panel h3')).to_have_text('SavoirExpert')
 page.keyboard.press('ArrowDown');expect(page.locator('#chapter-panel h3')).to_have_text('ENSA Al Hoceima');expect(tabs.nth(2)).to_be_focused()
 tabs.nth(0).click();page.wait_for_timeout(800);page.screenshot(path=str(out/'experience-revised.png'))
 page.locator('#chapter-panel button').click();expect(page.get_by_role('dialog')).to_be_visible();page.keyboard.press('Escape')
 page.set_viewport_size({'width':390,'height':844});stage.scroll_into_view_if_needed();page.wait_for_timeout(1000);page.screenshot(path=str(out/'gallery-revised-mobile.png'))
 page.locator('#experience').scroll_into_view_if_needed();page.wait_for_timeout(800);page.screenshot(path=str(out/'experience-revised-mobile.png'))
 for width in [320,390,650,768,1024,1440,1920]:
  page.set_viewport_size({'width':width,'height':1000})
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
 print('PASS: mouse drag follows pointer; bidirectional wheel; keyboard; chapter selection, keyboard, project links; seven responsive widths')
 b.close()
