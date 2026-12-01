const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const [ROOT,HTML,OUT]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+(process.env.W||1200),height:+(process.env.H||630)},deviceScaleFactor:+(process.env.DPR||1)});
await p.route('**/*',r=>{const u=new URL(r.request().url());if(/fonts.(googleapis|gstatic).com$/.test(u.hostname))return r.continue();
if(u.pathname.endsWith('.html'))return r.fulfill({contentType:'text/html',body:fs.readFileSync(HTML)});
const f=path.join(ROOT,decodeURIComponent(u.pathname));return fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f)}):r.abort();});
await p.goto('https://appunto.mx/'+path.basename(HTML));await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
await p.screenshot({path:OUT});await b.close();})();
