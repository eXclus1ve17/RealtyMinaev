const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(20000);
  const base=process.argv[2];
  await page.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await page.route('https://mc.yandex.ru/metrika/tag.js',r=>r.fulfill({contentType:'application/javascript',body:'window.testMetrics=true'}));
  await page.goto(base+'/uslugi/pokupka-kvartiry/');
  assert(await page.evaluate(()=>!window.ym));
  await page.click('[data-cookie=no]');
  await page.reload();
  assert(await page.evaluate(()=>!window.ym && !window.testMetrics));
  await page.evaluate(()=>localStorage.clear());
  await page.reload();
  await page.click('[data-cookie=yes]');
  await page.waitForFunction(()=>window.testMetrics);
  const events=()=>page.evaluate(()=>window.ym.a.map(a=>Array.from(a)));
  assert.equal((await events())[0][1],'init');
  assert.ok((await events())[0][0]);
  const phone=page.locator('form[data-lead] input[name=phone]');
  const check=page.locator('form[data-lead] input[name=consent]');
  const submit=page.locator('form[data-lead] button[type=submit]');
  const msg=page.locator('.lead-msg');
  assert(await submit.isDisabled());
  await phone.fill('90000000001');
  await check.check();
  await page.locator('#lc-comment').fill('https://example.org/a https://example.org/b');
  await submit.click();
  await page.waitForSelector('.lead-msg.ok');
  assert.equal(await phone.inputValue(),'');
  await phone.fill('90000000002');
  await check.check();
  await page.route('**/lead.php',r=>r.abort());
  await submit.click();
  await page.waitForSelector('.lead-msg.err');
  assert.equal(await phone.inputValue(),'90000000002');
  assert(await submit.isEnabled());
  const calls=await events();
  assert.equal(calls.filter(a=>a[1]==='reachGoal' && a[2]==='lead_form').length,1);
  assert(!JSON.stringify(calls).includes('9000000000'));
  console.log('PASS metrics consent, refusal, goal and network error');
  console.log('Chrome PASS: consent, background retry, success, network failure, fields preserved');
  await page.unroute('**/lead.php');
  await page.addInitScript(() => {
    window.Telegram = {WebApp: {
      initData: 'local-test',
      initDataUnsafe: {user: {first_name: 'Тест', username: 'test_guard'}},
      ready() {}, expand() {}, onEvent() {}, isVersionAtLeast() { return false; }
    }};
  });
  await page.goto(base+'/card/app/');
  await page.locator('.tab[data-tab="lead"]').click();
  await page.locator('#f-phone').fill('90000000004');
  await page.locator('#f-comment').fill('Тест Mini App https://example.org/a https://example.org/b');
  await page.locator('#f-consent').check({force:true});
  await page.route('**/lead.php?form_token=1',r=>r.abort(),{times:1});
  await page.locator('#send').click();
  await page.waitForSelector('#err:not(:empty)');
  assert.equal(await page.locator('#f-phone').inputValue(),'90000000004');
  await page.locator('#send').click();
  await page.waitForSelector('#done.on');
  console.log('Chrome PASS: Mini App token failure, retry, delayed verification and success');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
