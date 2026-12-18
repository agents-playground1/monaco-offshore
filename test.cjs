const {chromium}=require('playwright-core'),path=require('path')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
 try{
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.on('pageerror',e=>console.log('ERROR',e));p.on('console',e=>{if(e.type()=='error')console.log(e.text())})
 await p.addInitScript(()=>{let seed=117;Math.random=()=> (seed=seed*16807%2147483647)/2147483647})
 await p.goto(require('url').pathToFileURL(path.resolve(process.argv[2]||'Monaco.html')).href)
 await p.waitForSelector('#load',{state:'hidden',timeout:15000})
 const shot=async name=>p.screenshot({path:name+'.jpg',quality:90})
 await shot('menu');await p.keyboard.press('Enter');await p.keyboard.down('w')
 await p.waitForTimeout(7500);await shot('race'); await p.keyboard.press('Escape')
 console.log(await p.locator('#head').innerText({timeout:2000}).catch(()=>''));await shot('pause')
 }finally{await b.close()}
})()
