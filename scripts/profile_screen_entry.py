from playwright.sync_api import sync_playwright,expect
import json
from pathlib import Path
with sync_playwright() as p:
 b=p.chromium.launch(channel='chrome',headless=True);page=b.new_page(viewport={'width':1440,'height':1000});page.goto('http://127.0.0.1:5173/',wait_until='networkidle');expect(page.locator('.skyfold-hero')).to_have_class('skyfold-hero is-enhanced',timeout=60000);page.wait_for_timeout(1500)
 lag=page.evaluate('''()=>new Promise(resolve=>{const start=performance.now();scrollTo({top:(document.querySelector('#hero').offsetHeight-innerHeight)*.6,behavior:'instant'});function check(){if(Number(document.querySelector('.skyfold-stage').dataset.progress)>=.59)resolve(performance.now()-start);else requestAnimationFrame(check)}requestAnimationFrame(check)})''')
 page.evaluate('scrollTo({top:(document.querySelector("#hero").offsetHeight-innerHeight)*.85,behavior:"instant"})');page.wait_for_timeout(700)
 sample=page.evaluate('''()=>new Promise(resolve=>{const d=[];let last;function step(t){if(last!==undefined)d.push(t-last);last=t;if(d.length<90)requestAnimationFrame(step);else resolve({fps:1000/(d.reduce((a,b)=>a+b,0)/d.length),p95:d.sort((a,b)=>a-b)[85]})}requestAnimationFrame(step)})''')
 data={'settle_to_0_59_ms':lag,'late_entry':sample,'state':page.locator('.skyfold-stage').evaluate('(e)=>({...e.dataset})')};print(json.dumps(data));Path('.qa/skyfold/lag-after.json').write_text(json.dumps(data,indent=2));b.close()
