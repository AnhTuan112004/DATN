import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
await mkdir('output',{recursive:true});
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({baseURL:'http://localhost:5173'});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let verified=false;
  let method;
  await page.route('**/api/recruitment/public/portal/**',route=>{
    const req=route.request();
    if(req.url().endsWith('/applications')) return route.fulfill(verified?{json:{success:true,data:[]}}:{status:401,json:{success:false}});
    const body=req.postDataJSON();
    if(req.url().endsWith('/request-access')){
      method=body.method;
      return route.fulfill({json:{challenge:method==='otp'?'challenge':undefined,message:'Kiểm tra email.'}});
    }
    verified=body.code==='012345'||body.token==='link-fixture';
    return route.fulfill({status:verified?200:401,json:{success:verified}});
  });
  const click=name=>page.getByRole('button',{name,exact:true}).click();
  await page.goto('/candidate-portal');
  await page.locator('#candidate-email').waitFor();
  for(const width of [1440,768,390,320]){
    await page.setViewportSize({width,height:900});
    await page.locator('.portal-photo img').evaluate(img=>img.decode());
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await page.screenshot({path:'output/portal-'+width+'.png',fullPage:true});
  }
  await page.locator('#candidate-email').fill('test@example.invalid');
  await click('Liên kết');
  await click('Gửi liên kết');
  await page.getByRole('status').waitFor();
  assert.equal(method,'link');
  await click('Mã OTP');
  await click('Gửi mã OTP');
  const field=page.locator('input[autocomplete=one-time-code]');
  await field.fill('111111');
  await click('Xác nhận đăng nhập');
  await page.getByRole('alert').waitFor();
  await click('Gửi lại mã');
  await field.fill('012345');
  await click('Xác nhận đăng nhập');
  await page.getByText('Lịch sử ứng tuyển',{exact:true}).waitFor();
  verified=false;
  await page.goto('/candidate-portal#token=link-fixture');
  await page.waitForFunction(()=>location.hash==='');
  await page.getByText('Lịch sử ứng tuyển',{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Portal layout, methods, OTP retry and session restoration passed with mock API.');
} finally {await browser.close()}
