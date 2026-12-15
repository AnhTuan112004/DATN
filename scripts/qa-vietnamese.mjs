import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try {
 const errors=[];
 const page=await browser.newPage({baseURL:'http://localhost:5173',reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('pi-language','en'));
 for (const path of ['/candidate-portal','/login','/newsroom','/careers']){
   await page.goto(path);
   await page.locator('h1').first().waitFor({timeout:12000});
   await page.waitForTimeout(650);
   const lines=(await page.locator('body').innerText()).split('\n').filter(s=>/[ạ-ỹđĐ]/i.test(s));
   assert.ok(lines.length > 0,path);
   assert.equal(await page.getByRole('button',{name:/^(EN|VI)$|Chuyển sang tiếng Anh|Switch to Vietnamese/}).count(),0);
   if(path==='/login'){
     await page.locator('#login-email').waitFor();
     await page.locator('#login-password').waitFor();
     assert.equal(await page.getByText(/Passkey|\bQR\b|Sign in/i).count(),0);
     const submit=page.getByRole('button',{name:'Đăng nhập',exact:true});
     await page.route('**/api/auth/login',route=>route.fulfill({status:400,json:{error:'Thông tin đăng nhập thử không hợp lệ'}}));
     await page.locator('#login-email').fill('qa@example.invalid');
     await page.locator('#login-password').fill('SamplePassword!123');
     await submit.click();
     await page.getByText('Thông tin đăng nhập thử không hợp lệ').waitFor({timeout:8000});
   }
   console.log(path,'Vietnamese with old English preference PASS');
   if(path==='/candidate-portal') await page.getByText('Gửi mã OTP',{exact:true}).waitFor();
   for(const width of [1440,390,320]){
     await page.setViewportSize({width,height:840});
     await page.waitForTimeout(120);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' '+width);
   }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
