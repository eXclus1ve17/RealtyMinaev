const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await browser.newPage({reducedMotion:'reduce'}),base=process.argv[2],errors=[];
p.setDefaultTimeout(5000);
await p.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(base+'/')?r.continue():r.abort());
await p.addInitScript(()=>localStorage.setItem('cookie-ok','0'));
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+r.url())});
await p.goto(base+'/');
await p.evaluate(()=>document.fonts.ready);
assert.deepEqual(await p.locator('.hero,#scenarios,#cases,#instrumenty,#attestat,#zayavka,.pstrip-sec,footer.ftr').evaluateAll(a=>a.map(e=>e.id||e.classList[0])),['hero','scenarios','cases','attestat','zayavka','ftr']);
for(const width of [1440,1024,768,390,320]){
 await p.setViewportSize({width,height:900});
 const measure=await p.evaluate(()=>['.hero-role','.hero-copy .lead'].map(s=>{let e=document.querySelector(s),r=document.createRange();r.selectNodeContents(e);return [e.offsetWidth,...Array.from(r.getClientRects(),x=>Math.round(x.width))]}));
 console.log(width,measure);
 if(width===1440||width===390)await p.locator('.hero-copy').screenshot({path:'release/hero'+width+'.png'});
 assert.equal(await p.locator('#instrumenty,.rt-grid,.rm-tools,[href*="#instrumenty"]').count(),0);
 assert.equal(await p.locator('#cases + #attestat').count(),1);
 assert(!await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/assets/tools.'))));
 {
  const id='b';
  assert(await p.evaluate(()=>{const blocks=[...document.querySelectorAll('.hero,#scenarios,#cases,#instrumenty,#attestat,#zayavka,.pstrip-sec,footer.ftr')];return blocks.every((e,i)=>e.offsetHeight>0&&(!i||e.getBoundingClientRect().top>=blocks[i-1].getBoundingClientRect().bottom-1))}));
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+id);
  if(width===1440||width===390)await p.locator('form[data-lead]').screenshot({path:'release/'+id+width+'.png'});
 }
}
await p.setViewportSize({width:1280,height:950});
assert.equal(await p.locator('#scenarios a.tile').count(),6);
assert.equal(await p.locator('.hero-pills a.pill').count(),5);
assert.equal(await p.locator('.att-rows li:visible').count(),5);
assert.equal(await p.innerText('#cases .btn'),'Проверить');
assert.equal(await p.locator('#attestat .trust-head .lead').count(),0);
assert.equal(await p.locator('#attestat .att-rows li').count(),5);
assert.equal(await p.locator('#attestat .trust-cta a[data-goal="rgr_registry"][href]').count(),1);
assert.equal(await p.locator('[data-goal="rgr_registry"] svg').count(),0);
await p.goto(base+'/uslugi/pokupka-kvartiry/');
await p.focus('#rt-tab-loan');await p.keyboard.press('Enter');assert(await p.isVisible('#rt-panel-loan'));
const amt=async()=>Number((await p.innerText('.rt-data strong')).replace(/\D/g,''));
assert.equal(await amt(),Math.round(10000000*.01/(1-1.01**-240)));
await p.click('#rt-add');assert(await p.locator('#lc-comment').evaluate(el=>el===document.activeElement));assert((await p.inputValue('#lc-comment')).length>10);
await p.fill('#rt-rate','0');assert.equal(await amt(),41667);
await p.press('#rt-slider','End');assert.equal(await p.inputValue('#rt-years'),'30');assert.equal(await amt(),27778);
for(const n of ['31','40','0','1.5']){
 await p.fill('#rt-years',n);assert(await p.isDisabled('#rt-add'));assert.equal(await p.locator('.rt-data strong').count(),0);
}
await p.fill('#rt-years','1');assert.equal(await p.inputValue('#rt-slider'),'1');assert.equal(await amt(),833333);
await p.fill('#rt-years','30');assert.equal(await amt(),27778);
await p.fill('#rt-rate','101');assert(await p.isDisabled('#rt-add'));
await p.click('#rt-tab-steps');
assert.equal(await p.locator('#rt-list input:visible').count(),12);
 await p.locator('#rt-list input:visible').evaluateAll(a=>a.forEach(e=>{if(!e.checked)e.click()}));
 assert.equal(await p.innerText('.rt-data strong'),'12 из 12');
 console.log('PASS checklist and mortgage');
await p.goto(base+'/slozhnye-sdelki/');
for(const width of [1440,1024,768,390,320]){
 await p.setViewportSize({width,height:900});
 const gap=await p.evaluate(()=>document.querySelector('.ph + .section .wrap').getBoundingClientRect().top-document.querySelector('.ph').getBoundingClientRect().bottom);
 console.log('gap',width,gap);assert(gap>=31 && gap<=65);
 assert.equal(await p.locator('.check>a').count(),6);
 if(width===390||width===1440){
 await p.evaluate(()=>scrollBy(0,document.querySelector('.ph').getBoundingClientRect().bottom-260));
 await p.screenshot({path:'release/gap'+width+'.png',clip:{x:0,y:140,width,height:390}});
 }
}

await p.setViewportSize({width:393,height:626});
await p.goto(base+'/');
await p.evaluate(()=>document.fonts.ready);
const dock=p.locator('[data-contact]');
await dock.waitFor();
assert(await p.evaluate(()=>document.querySelector('.hero-pills>a:last-child').getBoundingClientRect().bottom < document.querySelector('[data-contact]').getBoundingClientRect().top));
await dock.locator('summary').click();
assert.deepEqual((await dock.locator('.mobile-links a:visible').allTextContents()).map(t=>t.trim()),['Telegram','WhatsApp','MAX']);
await p.keyboard.press('Escape');
assert.equal(await dock.locator('details[open]').count(),0);
const consent=p.locator('.lead-check input');
assert(await consent.evaluate(e=>e.required && !e.checked && e.validity.valueMissing));
await consent.click();
assert(await consent.isChecked());
assert.equal((await consent.boundingBox()).width,24);
await consent.press('Space');
assert(!await consent.isChecked());
await p.setViewportSize({width:320,height:900});
let pages=0,tools=0,forms=0;
for(const file of fs.readdirSync('site',{recursive:true}).filter(x=>x.endsWith('.html'))){
 const html=fs.readFileSync('site/'+file,'utf8');
 if(!html.includes('data-contact')||!html.includes('class="burger'))continue;
 assert(!html.includes('<aside class="wrap rm-guide">'),file);
 const kept=file==='index.html'||file==='kontakty/index.html'||/^uslugi\/[^/]+\/index.html$/.test(file);
 forms+=Number(kept);
 await p.goto(base+'/'+file.replace(/index.html$/,''));pages++;
 assert.equal(await p.locator('.variants,#rm-contact,.rm-dock').count(),0,file);
 assert.equal(await p.locator('#zayavka .lead-direct a').count(),kept?3:0,file);
 assert.equal(await p.locator('.sticky-bar a').count(),4,file);
 assert.equal(await p.locator('header a[href^="tel:"]').count(),1,file);
 assert.equal(await p.locator('header .wr-pop a').count(),3,file);
 assert.equal(await p.locator('form.lead-c--dark').count(),+kept,file);
 assert.equal(await p.locator('.quick-lead').count(),0,file);
 if(kept)assert(await p.locator('form.lead-c--dark').evaluate(e=>getComputedStyle(e).backgroundImage.includes('radial-gradient')),file);
 const scenario={'uslugi/pokupka-kvartiry/index.html':'buy','uslugi/novostrojki/index.html':'new','uslugi/prodazha-kvartiry/index.html':'sell'}[file];
 assert.equal(await p.locator('#instrumenty').count(),scenario?1:0,file);
 if(!scenario){assert(!html.includes('/assets/tools.'),file);continue}
 tools++;
 assert.equal(await p.locator('#rt-scenario').count(),scenario==='all'?1:0);
 assert.equal(await p.locator('.rt-tabs button').count(),scenario==='sell'?1:2);
 if(scenario==='sell'){assert.equal(await p.locator('#rt-slider').count(),0);await p.click('#rt-tab-steps')}
 else{
  assert.equal(await p.getAttribute('#rt-slider','max'),'30');
  assert(!await p.isVisible('#rt-panel-loan'));await p.click('#rt-tab-loan');assert(await p.isVisible('#rt-panel-loan'));
  await p.click('#rt-tab-steps');
 }
 assert(!/Замените пример|Отмечайте выполненные|Следующий шаг/.test(await p.textContent('#instrumenty')));
 assert.equal(await p.locator('[data-list="'+(scenario==='all'?'buy':scenario)+'"] input:visible').count(),12);
}
console.log({pages,tools,forms,errors:errors.slice(0,5)});assert.equal(pages,26);assert.equal(forms,8);
for(const [url,pair] of [['/','.hero-top .hero-actions'],['/slozhnye-sdelki/','.hdr-act']]){
 await p.goto(base+url);await p.evaluate(()=>document.fonts.ready);
 for(const width of [1440,1180,1060,1025,960,821]){
  await p.setViewportSize({width,height:900});
  const rects=await p.locator(pair+' .btn').evaluateAll(nodes=>nodes.map(e=>[e.offsetWidth,e.offsetHeight,e.scrollWidth,e.clientWidth]));
  assert.equal(rects.length,2);assert.deepEqual(rects[0].slice(0,2),rects[1].slice(0,2));assert(rects.every(r=>r[2]<=r[3]+1));
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),url+width);
  if(width===1440){
   await p.locator(pair).screenshot({path:url==='/'?'qa/buttons.png':'qa/buttons-inner.png'});
   await p.click(pair+' .wr-btn');assert.equal(await p.locator(pair+' .wr-pop a:visible').count(),3);
   await p.keyboard.press('Escape');
  }
 }
}
await p.setViewportSize({width:390,height:844});
for(const [slug,topic] of [['prodazha-kvartiry','Продажа квартиры'],['novostrojki','Новостройка'],['pokupka-kvartiry','Покупка квартиры']]){
 await p.goto(base+'/uslugi/'+slug+'/');
 await p.click(slug==='prodazha-kvartiry'?'#rt-tab-steps':'#rt-tab-loan');
 if(slug!=='prodazha-kvartiry'){
  await p.click('#rt-add');assert((await p.inputValue('#lc-comment')).includes('Платёж'));
  await p.click('#rt-tab-steps');
 }
 await p.locator('#rt-list input:visible').first().check();
 await p.click('#rt-add');
 const value=await p.inputValue('#lc-comment');assert(value.includes('1 из 12')&&value.includes(topic),value);
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
}
await p.goto(base+'/statyi/');await p.click('[data-contact] summary');assert.equal(await p.locator('.mobile-links a:visible').count(),3);
console.log('PASS equal buttons, links, both transfers');assert.equal(tools,3);assert.equal(errors.length,0);
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
