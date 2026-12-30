const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'chrome'}),base=process.argv[2]+'/';
try {
for(const width of [390,1440]){
const p=await browser.newPage({viewport:{width,height:820},reducedMotion:'no-preference'});
const errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.route('**/*',r=>r.request().method()==='GET'&&r.request().url().startsWith(base)?r.continue():r.abort());
await p.addInitScript(()=>{localStorage.setItem('cookie-ok','0');window.seen=[];const a=Element.prototype.animate;Element.prototype.animate=function(keys,opts){window.seen.push([this.className,opts.duration,opts.delay]);return a.call(this,keys,opts)}});
for (const [path,sel] of [['','#scenarios .tile'],['uslugi/prodazha-kvartiry/','.algo-step'],['statyi/','.post']]){
await p.goto(base+path);await p.evaluate(()=>document.fonts.ready);
if(!path)assert.equal(await p.locator('.ln-1').first().evaluate(e=>getComputedStyle(e).animationDuration),'0.76s');
const target=p.locator(sel).last();await target.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
await p.waitForTimeout(210);
const sample=await p.evaluate(()=>window.seen);

assert(sample.some(a=>a[0].split(' ').includes(sel.split('.').pop())&&a[1]===700));
await p.waitForTimeout(1010);
assert.equal(await target.evaluate(e=>getComputedStyle(e).opacity),'1');
if(!path){
 await p.locator('#attestat .stats').evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
 await p.waitForTimeout(1250);
 assert((await p.locator('.stat b').allTextContents()).includes('100+'));
 assert.equal(await p.locator('#instrumenty').count(),0);
}
}
await p.goto(base+'uslugi/novostrojki/');
await p.evaluate(()=>document.fonts.ready);
await p.waitForTimeout(1250);
for(const w of [320,390,768,997,1440]){
 await p.setViewportSize({width:w,height:820});
 assert(await p.locator('h1').evaluate(h=>h.offsetHeight<=3*parseFloat(getComputedStyle(h).lineHeight)+1));
}
await p.emulateMedia({reducedMotion:'reduce'});await p.goto(base);
await p.locator('#attestat').scrollIntoViewIfNeeded();await p.waitForTimeout(150);
assert.equal(await p.evaluate(()=>seen.length),0);assert.equal(await p.locator('.ln-1').first().evaluate(e=>getComputedStyle(e).animationName),'none');
assert.deepEqual(errors,[]);await p.close();
}
console.log('PASS scroll, counters, reduced motion');
}finally{await browser.close()}
})()
