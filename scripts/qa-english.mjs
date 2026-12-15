import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'chrome'});
try {
 const errors=[];
 const page=await browser.newPage({baseURL:'http://localhost:5173',reducedMotion:'reduce'});
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('pi-language','en'));
 for (const path of ['/candidate-portal','/login','/project','/newsroom','/careers']){
   await page.goto(path);
   await page.locator('h1').first().waitFor({timeout:12000});
   await page.waitForTimeout(650);
   const lines=(await page.locator('body').innerText()).split('\n').filter(s=>/[ạ-ỹđĐ]/i.test(s));
   console.log(path,lines.length,lines.map(s=>s.slice(0,35)).slice(0,25));
   if(path==='/candidate-portal') await page.getByText('Send code',{exact:true}).waitFor();
   for(const width of [1440,390,320]){
     await page.setViewportSize({width,height:840});
     await page.waitForTimeout(120);
     assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' '+width);
   }
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
