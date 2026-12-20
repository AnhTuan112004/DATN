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
const dist=fileURLToPath(new URL('./report-dist/',import.meta.url));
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
  const company=await Company.create({name:'PeopleInsight AI',code:'QA',settings:{devices:[{deviceId:'QA',kioskSecretTokenHash:createHash('sha256').update(token).digest('hex'),isActive:true}]}});
  const password='Test!'+randomUUID();
  const passwordHash=await bcrypt.hash(password,8);
  const roles=['CEO','HR_MANAGER','MANAGER','EMPLOYEE'];
  const within=fn=>tenantStore.run({companyId:company.id},fn);
  await within(()=>User.create(roles.map(role=>({companyId:company.id,employeeCode:role,fullName:'QA '+role,email:role.toLowerCase()+'@example.invalid',role,passwordHash,hireDate:new Date('2024-01-01'),salaryConfig:{baseSalary:12000000}}))));
  browser=await chromium.launch({channel:'chrome'});
  for(const role of ['CEO']){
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

    const shot=async path=>{
      await page.goto('/'+path,{waitUntil:'domcontentloaded'});
      await page.waitForLoadState('networkidle',{timeout:8000}).catch(()=>{});
      await page.waitForTimeout(900);
      console.log(path,(await page.locator('body').innerText()).slice(0,75));
      await page.screenshot({path:'tmp/report-'+(path||'home')+'.png'});
    };
    for(const path of ['login','careers','candidate-portal'])await shot(path);
        const login=await page.request.post('/api/auth/login',{data:{email:role.toLowerCase()+'@example.invalid',password}});
    assert.equal(login.status(),200);

    for(const path of ['','attendance','leave-requests','payrolls','recruitment','users','retention','settings'])await shot(path);
  }
}finally{
  console.log(JSON.stringify(issues));
  await browser?.close();
  server.close();
  if(mongoose.connection.name===dbName)await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
