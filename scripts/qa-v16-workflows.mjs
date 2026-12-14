import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';

const root = fileURLToPath(new URL('../', import.meta.url));
const url = 'http://127.0.0.1:4297';
const dir = path.join(root, '.taste-skill', 'qa-v16-workflows');
fs.mkdirSync(dir, {recursive:true});
const server = spawn(process.execPath, [path.join(root,'node_modules/vite/bin/vite.js'),'preview','--host','127.0.0.1','--port','4297','--strictPort'], {
  cwd: path.join(root,'frontend'), stdio:'ignore', windowsHide:true,
});
let browser;
try {
  browser = await chromium.launch({channel:'chrome'});
  for (let i=0;i<100;i++) {
    if (server.exitCode!==null) throw Error('Preview unavailable');
    if (await fetch(url).then(r=>r.ok).catch(()=>false)) break;
    await new Promise(r=>setTimeout(r,200));
  }
  const page=await browser.newPage({locale:'vi-VN',viewport:{width:360,height:800}});
  const errors=[];
  const actor={_id:'qa-user',role:'CEO',companyId:'qa-company',fullName:'QA User',employeeCode:'QA001',isActive:true};
  const stats={totalEmployees:4,highRiskCount:1,mediumRiskCount:1,lowRiskCount:2,highRiskPercentage:25,mediumRiskPercentage:25,lowRiskPercentage:50,averageRiskScore:32};
  const employees = [62, 40, 16, 10].map((riskScore,index)=>({
    userId: 'person-'+index, fullName:'QA '+(index+1), employeeCode:'NV0'+index,
    role:'EMPLOYEE', department:{id:'dept',name:'Design'}, features:{},
    prediction:{riskScore, riskLevel:index===0?'HIGH':index===1?'MEDIUM':'LOW',
      probability:riskScore/100, primaryRiskFactors:[], recommendedAction:'QA'},
  }));
  let auditSearch;
  let method='MANUAL_ADJUSTMENT';
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/api/**',async route=>{
    const {pathname:p,searchParams:q}=new URL(route.request().url());
    let data=[];
    if(p.endsWith('/auth/refresh'))data={accessToken:'qa-token'};
    if(p.endsWith('/auth/me'))data=actor;
    if(p.endsWith('/attendance/today'))data={hasCheckIn:true,hasCheckOut:true,checkInTime:'2026-12-14T01:00:00Z',checkOutTime:'2026-12-14T10:00:00Z',method,isLate:false,workDurationMinutes:540};
    if(p.endsWith('/attendance/company-today'))data={date:'2026-12-14',activeEmployees:8,checkedIn:5,checkedOut:2,late:1,withoutCheckInRecord:3};
    if(p.endsWith('/leave-requests')){
      const month=q.get('calendarMonth');
      const items=month?[{_id:'annual',type:'ANNUAL',userId:actor,status:'HR_APPROVED',startDate:month+'-02',endDate:month+'-03',durationDays:2}]:[];
      return route.fulfill({json:{success:true,items,pagination:{page:1,totalPages:1,total:items.length}}});
    }
    if(p.endsWith('/companies/audit-logs')){
      auditSearch=q;
      data={items:[{_id:'event',timestamp:'2026-12-14T00:00:00Z',userId:actor,action:'LOGIN',details:{result:'QA_OK'}}],pagination:{total:1,totalPages:1}};
    }
    if(p.endsWith('/analytics/attrition-risk'))data={summary:stats,allEmployees:employees,topRiskEmployees:employees.slice(0,1),departmentBreakdown:[{...stats,departmentName:'Design',departmentId:'dept'}],featureImportance:[{label:'Giờ làm thêm',feature:'otHoursMonth',absWeight:0.46,weight:0.46,impact:'TĂNG_RỦI_RO'}],riskHistory:[{month:'2026-07',total:4,high:2},{month:'2026-08',total:4,high:1},{month:'2026-09',total:4,high:2},{month:'2026-10',total:4,high:1},{month:'2026-11',total:null,high:null},{month:'2026-12',total:4,high:1}],disclaimer:'QA'};
    return route.fulfill({json:{success:true,data}});
  });
  async function capture(name){
    for(const width of [360,390,768,1440]){
      await page.setViewportSize({width,height:width<768?800:950});
      const focus = {attendance: 'Đã kết thúc ca hôm nay', calendar: 'Lịch nghỉ phép đã duyệt', risk: 'Bản đồ nhiệt theo phòng ban'}[name];
      if(focus) await page.getByText(focus,{exact:false}).first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await page.waitForTimeout(250);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,name+' overflow '+width);
      assert.equal(await page.getByText('Không thể hiển thị nội dung trang này').count(),0);
      if(width===360||width===1440)await page.screenshot({path:path.join(dir,name+width+'.jpg'),animations:'disabled'});
    }
    console.log(name,'PASS');
  }
  await page.goto(url+'/attendance');
  const closed=page.getByRole('button',{name:'Đã kết thúc ca hôm nay'});
  await closed.waitFor();
  assert(await closed.isDisabled());
  for(const label of ['Giờ vào (Check-in)', 'Giờ ra (Check-out)']){
    const time = page.getByText(label,{exact:true}).first().locator('..').locator('p span').first();
    assert(await time.evaluate(el=>getComputedStyle(el).color===getComputedStyle(el.closest('main')).color),'Time must use the theme foreground');
  }
  await page.getByText('Điều chỉnh / Đơn từ',{exact:true}).waitFor();
  await capture('attendance');
  method='QR';
  await page.reload();
  await page.getByText('Mã QR',{exact:true}).waitFor();
  await page.goto(url+'/leave-requests');
  await page.getByRole('button',{name:/Lịch nghỉ phép đã duyệt/}).click();
  await page.getByRole('button',{name:/-03, 1 đơn/}).click();
  await page.getByRole('button',{name:/QA User · Nghỉ năm/}).waitFor();
  await capture('calendar');
  await page.goto(url+'/audit-logs');
  await page.getByLabel('Mã người thực hiện').fill('QA001');
  await page.getByLabel('Từ ngày').fill('2026-12-01');
  await page.getByRole('button',{name:'Áp dụng',exact:true}).click();
  await page.getByRole('button',{name:'Dòng thời gian'}).click();
  await page.getByRole('button',{name:/LOGIN/}).click();
  await page.getByRole('dialog').getByText(/QA_OK/).waitFor();
  assert.equal(auditSearch.get('employeeCode'),'QA001');
  assert.equal(auditSearch.get('from'),'2026-12-01');
  await page.keyboard.press('Escape');
  await capture('audit');
  await page.goto(url+'/retention');
  await page.getByText('Bản đồ nhiệt theo phòng ban').scrollIntoViewIfNeeded();
  await page.getByText('1/4',{exact:true}).first().waitFor();
  await page.getByText(/Giờ làm thêm .*0,46/).waitFor();
  await capture('risk');
  await page.goto(url+'/kiosk');
  await page.getByText(/Chấm công hôm nay · 2026/).waitFor();
  assert.equal(await page.getByText(/Vui lòng nhìn thẳng vào ống kính/).count(),0);
  assert.equal(await page.getByText('Đã vào ca').locator('..').locator('dd').innerText(),'5');
  await capture('kiosk');
  assert.deepEqual(errors,[]);
} finally {
  await browser?.close();
  server.kill();
}
