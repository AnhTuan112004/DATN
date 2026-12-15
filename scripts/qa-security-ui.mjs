import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  page.setDefaultTimeout(30000);
  const user = { _id: 'qa', fullName: 'Visual QA', employeeCode: 'QA', email: 'qa@example.test', role: 'EMPLOYEE', companyId: 'qa', isActive: true };
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',m=>{if(m.text().includes('ErrorBoundary caught')) errors.push(m.text().slice(0,180))});
  let received;
  await page.route('http://localhost:5173/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/auth/refresh')) return route.fulfill({status:401,json:{success:false}});
    if (path.endsWith('/auth/login')) {
      received = route.request().postDataJSON().factorCode;
      if (!received) return route.fulfill({status:428,json:{error:'Authenticator'}});
      return route.fulfill({json:{success:true,data:{accessToken:'qa',user}}});
    }
    if (path.endsWith('/auth/security')) return route.fulfill({json:{enabled:false,history:[],sessions:[{id:'qa',current:true,device:'web'}]}});
    if (path.endsWith('/auth/security/factor')) return route.fulfill({json:{uri:'test-only'}});
    return route.fulfill({json:{success:true,data:path.endsWith('/me')?user:[],unreadCount:0}});
  });
  await page.goto('http://localhost:5173/login');
  await page.locator('#login-email').fill(user.email);
  await page.locator('#login-password').fill('UI-TestOnly1!');
  await page.locator('#login-password').press('Enter');
  const input = page.locator('input[autocomplete="one-time-code"]');
  await input.fill('010203');
  await input.press('Enter');
  await page.locator('[aria-label="Menu tài khoản"]').click();
  assert.equal(received,'010203');
  await page.getByText('Bảo mật tài khoản',{exact:true}).click();
  const modal = page.locator('dialog[open]');
  await modal.locator('input[type=password]').fill('test');
  await modal.getByText('Tạo mã QR').click();
  await modal.locator('img').evaluate(img => img.decode());
  assert.ok(await modal.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await page.keyboard.press('Escape');
  await modal.waitFor({state:'detached'});
  await page.setViewportSize({width:1360,height:850});
  let sent=0;
  await page.route('**/api/leave-requests**',route=>{
    if(route.request().method()==='POST') sent++;
    return route.fulfill({json:{success:true,items:[],pagination:{page:1,total:0,totalPages:1}}});
  });
  await page.keyboard.press('Control+k');
  const palette = page.locator('[role=dialog]').filter({has:page.locator('input[placeholder*="Tìm nhân viên"]')});
  const search = palette.locator('input').first();
  await search.fill('Tìm ứng viên có kỹ năng React');
  await palette.getByText(/không có quyền mở/).waitFor();
  await search.fill('Tạo đơn xin nghỉ phép ngày mai');
  await palette.getByText('Quản lý đơn từ & Phép',{exact:true}).click();
  await page.locator('#create-leave-modal-title').waitFor({timeout:5000}).catch(async e=>{
    console.log(page.url(),(await page.locator('body').innerText()).slice(-500));
    throw e;
  });
  const dates = await page.locator('[role=dialog] input[type=date]').evaluateAll(list=>list.map(el=>el.value));
  const next = new Date(Date.now()+86400000).toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'});
  assert.deepEqual(dates,[next,next]);
  assert.equal(sent,0);
  assert.deepEqual(errors,[]);
  console.log('Command permissions and unsent leave draft passed.');
  console.log('Authenticator UI passed at 360px with mock responses.');
} finally { await browser.close(); }
