const { chromium } = require('playwright'); const fs=require('fs'),path=require('path');
const [ROOT,HTML,OUT]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1200,height:630}});
await p.route('**/*',r=>{const u=new URL(r.request().url());if(/fonts.(googleapis|gstatic).com$/.test(u.hostname))return r.continue();
if(u.pathname==='/og.html')return r.fulfill({contentType:'text/html',body:fs.readFileSync(HTML)});
const f=path.join(ROOT,decodeURIComponent(u.pathname));return fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f)}):r.abort();});
await p.goto('https://appunto.mx/og.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
await p.screenshot({path:OUT});await b.close();})();
