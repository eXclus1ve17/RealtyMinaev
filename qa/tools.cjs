const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:390,height:850},reducedMotion:'reduce'}),base=process.argv[2];
 await p.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
 await p.addInitScript(()=>localStorage.setItem('cookie-ok','0'));
 await p.goto(base+'/');
 await p.click('#rt-tab-loan');await p.click('#rt-add');await p.fill('#lc-phone','90000000009');
 await p.check('form[data-lead] [name=consent]');await p.click('form[data-lead] [type=submit]');
 await p.waitForSelector('.lead-msg.ok');assert.equal(await p.inputValue('#lc-comment'),'');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
