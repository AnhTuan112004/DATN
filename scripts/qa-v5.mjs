import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'chrome'});
try {
  const page = await browser.newPage({baseURL:'http://localhost:5173',viewport:{width:390,height:844},reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const click = name=>page.getByRole('button',{name,exact:true}).click();
  await page.goto('/project');
  for (const [n,role] of ['Tuyển dụng','Nhân viên','Quản lý','Ban giám đốc'].entries()) {
    const demo=page.locator('#demonstration');
    await demo.getByRole('button',{name:role,exact:true}).click();
    await demo.locator('button.font-semibold').click();
    assert.equal(await demo.locator('li').filter({hasText:'✓'}).count(),n+1);
  }
  await page.goto('/careers');
  await page.locator('#career-plan summary').click();
  const launcher=page.locator('[data-ui=career-assistant-trigger]');
  assert.ok((await launcher.boundingBox()).width<=52);
  await page.locator('#career-plan').screenshot({path:'output/v5-careers.png'});
  await launcher.click();
  await page.locator('#career-assistant-input').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('#career-plan select').selectOption({index:1});
  await page.locator('#career-plan input[type=range]').first().press('ArrowRight',{timeout:3000}).catch(()=>{});
  const search=page.getByRole('searchbox',{name:'Tìm nhanh việc làm'});
  await search.fill('Tôi mới tốt nghiệp ngành CNTT');
  await page.locator('form[role=search] a[href^="/careers/"]').first().waitFor({timeout:8000});
  const href=await page.locator('form[role=search] a[href^="/careers/"]').first().getAttribute('href');
  const id=href.match(/[0-9a-f]{24}/i)?.[0];
  assert.ok(id);
  let calls=0;
  await page.route('**/api/recruitment/public/search',route=>{
    calls++;
    return calls===1 ? route.fulfill({json:{ids:[id]}}) : route.fulfill({status:503,json:{}});
  });
  await page.getByLabel('Tìm theo ngữ nghĩa với PeopleAI').check();
  await search.fill('QA semantic only');
  assert.equal(calls,0);
  await search.press('Enter');
  const details=page.getByRole('link',{name:'Trang chi tiết',exact:true});
  await details.first().waitFor({timeout:8000});
  assert.equal(await details.count(),1);
  assert.equal(await details.first().getAttribute('href'),href);
  await search.fill('Tôi mới tốt nghiệp ngành CNTT');
  await search.press('Enter');
  await page.getByText(/AI tạm gián đoạn/).waitFor({timeout:8000});
  await details.first().waitFor({timeout:8000});
  assert.equal(calls,2);
  const candidate={candidateId:'test',jobId:'job',jobTitle:'Design',jobStatus:'OPEN',fullName:'QA',phone:'',email:'qa@example.test',summary:'Design',skills:['UX'],projects:[],experience:[],portfolioLinks:[],status:'OFFER',statusHistory:[],appliedAt:new Date().toISOString(),response:{status:'PENDING'}};
  let submissions=0;
  const drafts=[];
  await page.route('**/api/recruitment/public/portal/**',route=>{
    if(route.request().url().endsWith('/drafts')){
      if(route.request().method()==='POST') drafts.push({_id:'v1',intro:route.request().postDataJSON().intro,savedAt:new Date().toISOString()});
      return route.fulfill({json:{success:true,data:drafts}});
    }
    const patch=route.request().method()==='PATCH';
    if(patch)submissions++;
    return route.fulfill({json:{success:true,data:patch?{...candidate,offerReply:'ACCEPT'}:[candidate]}});
  });
  await page.goto('/candidate-portal');
  await page.getByText('Soạn CV từ hồ sơ').click();
  await click('Lưu bản nháp');
  await page.getByRole('button',{name:'Bản 1',exact:true}).waitFor();
  await page.reload();
  await page.getByText('Soạn CV từ hồ sơ').click();
  await page.getByLabel('Giới thiệu trong CV').fill('Updated');
  await click('Bản 1');
  assert.equal(await page.getByLabel('Giới thiệu trong CV').inputValue(),'Design');
  await click('Nhận lời mời');
  assert.equal(submissions,0);
  await click('Xác nhận gửi');
  await page.getByText('Nhận lời mời',{exact:true}).waitFor();
  assert.equal(submissions,1);
  assert.deepEqual(errors,[]);
  console.log('V5 demo, planner, natural search, draft CV and mock offer confirmation passed');
} finally {await browser.close()}
