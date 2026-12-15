import { createHash, randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { chromium } from 'playwright';
import { createApp } from '../backend/src/app.js';
import { config } from '../backend/src/config/env.js';
import { Company, User, Department } from '../backend/src/models/index.js';
import { tenantStore } from '../backend/src/plugins/tenantPlugin.js';

const dbName='pi_pages_qa_'+randomUUID().replaceAll('-','');
const dist=fileURLToPath(new URL('../frontend/dist/',import.meta.url));
const app=express();
const server=app.listen(0,'127.0.0.1');
const issues=[];
let browser;
try {
  await once(server,'listening');
  const baseURL='http://127.0.0.1:'+server.address().port;
  config.clientUrl=baseURL;
  config.env=process.env.NODE_ENV='test';
  app.use(createApp());
  app.use(express.static(dist,{index:false}));
  app.get(/^(?!\/api\/).*/,(_,res)=>res.sendFile('index.html',{root:dist}));
  await mongoose.connect('mongodb://127.0.0.1:27017/'+dbName);
  assert.equal(mongoose.connection.name,dbName);
  const token=randomUUID();
  const company=await Company.create({name:'QA Company',code:'QA',settings:{devices:[{deviceId:'QA',kioskSecretTokenHash:createHash('sha256').update(token).digest('hex'),isActive:true}]}});
  const password='Test!'+randomUUID();
  const passwordHash=await bcrypt.hash(password,8);
  const roles=['CEO','HR_MANAGER','MANAGER','EMPLOYEE'];
  const within=fn=>tenantStore.run({companyId:company.id},fn);
  await within(()=>User.create(roles.map(role=>({companyId:company.id,employeeCode:role,fullName:'QA '+role,email:role.toLowerCase()+'@example.invalid',role,passwordHash,hireDate:new Date('2024-01-01'),salaryConfig:{baseSalary:12000000}}))));
  browser=await chromium.launch({channel:'chrome'});
  for(const role of roles){
    if(process.argv.length>2&&!process.argv.includes(role))continue;
    const page=await browser.newPage({baseURL,reducedMotion:'reduce',viewport:{width:1440,height:900}});

    page.setDefaultTimeout(12000);
    await page.route('**/*',route=>route.request().url().startsWith(baseURL+'/')?route.continue():route.abort());
    page.on('pageerror',e=>issues.push([role,page.url(),e.message]));
    page.on('response',r=>{
      if(r.status()===401 && r.request().headers()['x-kiosk-token']==='unconfigured')return;
      if(r.status()===404 && new URL(r.url()).pathname.startsWith('/api/payrolls/me/'))return;
      if(r.status()>=400&&r.url().startsWith(baseURL+'/api/'))issues.push([role,page.url(),r.status(),new URL(r.url()).pathname]);
    });
    const login=await page.request.post('/api/auth/login',{data:{email:role.toLowerCase()+'@example.invalid',password}});
    assert.equal(login.status(),200);
    const pages=['','departments','learning','attendance','leave-requests','payrolls'];
    if(role!=='EMPLOYEE')pages.push('users');
    if(['CEO','HR_MANAGER'].includes(role))pages.push('locations','retention','recruitment','recruitment-cms','employee-hub-cms','settings','rag-knowledge','design-system','kiosk');
    if(role==='CEO')pages.push('audit-logs');
    for(const path of process.env.QA_DASHBOARD_ONLY === '1' ? [''] : pages){
      if(path==='kiosk'){
        await page.goto('/kiosk');
        await page.getByText('Cài đặt cam để nhập mã Kiosk').waitFor();
        await page.route('**/api/kiosk/info',route=>route.fulfill({status:401,json:{success:false}}),{times:1});
        await page.evaluate(()=>localStorage.setItem('kiosk_token','unconfigured'));
        await page.reload();
        await page.getByText('Mã Kiosk bị từ chối').waitFor();
        await page.evaluate(value=>localStorage.setItem('kiosk_token',value),token);
      }
      await page.goto('/'+path,{waitUntil:'domcontentloaded'});
      await page.waitForLoadState('networkidle',{timeout:6000}).catch(()=>{});
      if(path==='kiosk')await page.getByText('Máy chủ trực tuyến').waitFor();
      const body=await page.locator('body').innerText();
      console.log(role,'/'+path,body.slice(0,30),body.length);
      if(new URL(page.url()).pathname!=='/'+path||body.length<50||body.includes('Không thể hiển thị nội dung trang này')){
        issues.push([role,path,page.url(),body.slice(0,120)]);
        continue;
      }
      if(path===''){
        const report=page.getByRole('button',{name:'Báo cáo tổng hợp',exact:true});
        if(['CEO','HR_MANAGER'].includes(role)){
          await report.click();
          const panel=page.locator('#company-report');
          await panel.getByRole('button',{name:'Xuất Excel'}).waitFor();
          assert.equal(await panel.locator('dd').count(),5);
          assert.equal(new URL(page.url()).pathname,'/');
          await report.click();
          await panel.waitFor({state:'detached'});
          console.log(role,'Dashboard report PASS');
        }else assert.equal(await report.count(),0);
      }
      for(const width of [1440,768,390]){
        await page.setViewportSize({width,height:900});
        await page.waitForTimeout(150);
        const extra=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
        if(extra>2)issues.push([role,path,width,'overflow',extra]);
      }
      await page.setViewportSize({width:1440,height:900});
      if(path==='payrolls'&&['EMPLOYEE','MANAGER'].includes(role)){
        await page.getByText('Chưa có phiếu lương cho kỳ này',{exact:true}).waitFor();
      }
      if(path==='payrolls'&&role==='EMPLOYEE'){
        let release;
        const gate=new Promise(resolve=>{release=resolve});
        await page.route('**/api/payrolls/me/2031-*',async route=>{
          const period=route.request().url().split('/').pop();
          if(period==='2031-01')await gate;
          await route.fulfill({json:{success:true,data:{period,userId:{fullName:'Payroll '+period},netSalary:12000000}}});
        });
        const month=page.locator('input[type=month]').first();
        const first=page.waitForRequest(r=>r.url().endsWith('/2031-01'));
        await month.fill('2031-01');
        await first;
        await month.fill('2031-02');
        await page.getByText('Payroll 2031-02',{exact:true}).first().waitFor();
        const stale=page.waitForResponse(r=>r.url().endsWith('/2031-01'));
        release();
        await stale;
        await page.waitForTimeout(300);
        assert.equal(await page.getByText('Payroll 2031-01',{exact:true}).count(),0);
        await page.getByText('Payroll 2031-02',{exact:true}).first().waitFor();
        console.log('Out-of-order payroll responses PASS');
      }
      if(path==='departments'&&role==='CEO'){
        try{
          await page.getByText('Thêm Khối Cấp 1').first().click();
          const name=page.getByPlaceholder(/Khối Kỹ Thuật/);
          await name.fill('QA Engineering');
          await page.getByPlaceholder(/TECH, DEV/).fill('ENG');
          await page.getByText('Tạo Phòng Ban',{exact:true}).last().click();
          await page.getByTitle('Chỉnh sửa khối',{exact:true}).first().click();
          assert.equal(await name.inputValue(),'QA Engineering');
          await name.fill('QA Product');
          await page.getByText('Cập Nhật',{exact:true}).last().click();
          await page.getByText('QA Product',{exact:true}).first().waitFor();
          await page.reload();
          const remove=page.getByTitle('Xóa khối',{exact:true}).first();
          page.once('dialog',d=>d.dismiss());
          await remove.click();
          assert.equal(await within(()=>Department.countDocuments({name:'QA Product'}).exec()),1);
          page.once('dialog',d=>d.accept());
          await remove.click();
          await remove.waitFor({state:'detached'});
          await page.reload();
          await page.getByText('Thêm Khối Cấp 1').first().waitFor();
          assert.equal(await remove.count(),0);
          console.log('CRUD and cancel PASS');
        }catch(e){issues.push(['CRUD',e.message.slice(0,340), (await page.locator('body').innerText()).slice(-320)])}
      }
    }
    await page.context().close();
  }
  assert.deepEqual(issues,[]);
}finally{
  console.log(JSON.stringify(issues));
  await browser?.close();
  server.close();
  if(mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
