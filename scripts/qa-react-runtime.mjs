import { chromium } from 'playwright';
import assert from 'node:assert/strict';

// Give one module its own React dispatcher, like a stale Vite dependency revision.
const browser = await chromium.launch({channel:process.env.QA_BROWSER || 'msedge'});
try {
  const page = await browser.newPage({baseURL:'http://localhost:5173'});
  let loads=0;
  const errors=[];
  page.on('console', msg=>{
    if(msg.text().includes('useContext') && msg.text().includes('null')) errors.push(msg.text().slice(0,170));
  });
  page.on('request', request=>{if(request.isNavigationRequest() && request.frame()===page.mainFrame()) loads++});
  await page.route('**/api/auth/refresh',route=>route.fulfill({status:401,json:{success:false}}));
  await page.route('**/src/pages/LandingPage.tsx*',async route=>{
    if(loads>1 && !process.argv.includes('--persistent'))return route.continue();
    const response=await route.fetch();
    const body=(await response.text()).replace(/\/src\/context\/AuthContext\.tsx(\?[^"']*)?/,'/src/context/AuthContext.tsx?qa=stale');
    await route.fulfill({response,body});
  });
  await page.route('**/AuthContext.tsx?qa=stale',async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace(/react\.js\?v=\w+/g,'react.js?v=badc0ffe');
    await route.fulfill({response,body});
  });
  await page.route('**/deps/*.js?v=badc0ffe',async route=>{
    const response=await route.fetch({url:route.request().url().split('?')[0]});
    await route.fulfill({response,body:(await response.text()).replace(/\?v=\w+/g,'?v=badc0ffe')});
  });
  await page.goto('/',{waitUntil:'commit'});
  try {
    if(process.argv.includes('--persistent')){
      await page.waitForFunction(()=>performance.getEntriesByType('navigation')[0].type==='reload' && document.body?.innerText.includes('useContext'));
      await page.waitForTimeout(1200);
    }else await page.locator('header a[href="#top"]').waitFor({timeout:45000});
  }finally{
    console.log({loads, simulatedHookError:errors.length>0});
  }
  assert.equal(loads,2);
  assert.ok(errors.length);
}finally{await browser.close()}
