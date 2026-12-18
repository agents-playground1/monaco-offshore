const {chromium}=require('playwright-core'),path=require('path'),assert=require('node:assert')
const lib=require('esbuild').buildSync({entryPoints:['race.js'],bundle:true,format:'cjs',write:false}).outputFiles[0].text
const {init,step,center}=new Function('module',lib+';return module.exports')({exports:{}})
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:1920,height:1080}})
 let errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',e=>{if(e.type()=='error')errors.push(e.text())})
 await p.addInitScript(()=>{
 let frame,now=0,clock=performance.now.bind(performance)
 window.requestAnimationFrame=cb=>frame=cb
 window.tick=n=>{if(!now)now=clock()+1;for(let i=0;i<n;i++)frame(now+=100)}
 let old=Math.random
 window.seedWeather=n=>{Math.random=()=>{Math.random=old;return (n+.2)/5}}
 })
 const advance=async n=>p.evaluate(n=>window.tick(n),n)
 const key=p.keyboard
 await p.goto(require('url').pathToFileURL(path.resolve(process.argv[2]||'Monaco.html')).href)
 await advance(2)
 const shot=async name=>p.screenshot({path:name+'.jpg',quality:91,timeout:7000})
 await shot('home');await p.setViewportSize({width:1280,height:720})
 if(errors.length)throw Error(errors[0])
 await p.evaluate(()=>{seedWeather(0);document.querySelector('#start').click()});await advance(51)
 await key.down('w')
 await advance(34);await shot('sprint');await key.press('Escape')
 assert.equal(await p.locator('#head').textContent(),'PAUSED')
 await key.up('w');await key.press('Escape');await key.press('m');await key.press('h');await advance(1);await key.press('h');await key.press('m')
 await key.press('Escape')
 await p.evaluate(()=>{seedWeather(4);document.querySelector('#retry').click()});await advance(54);await shot('night')
 await key.press('Escape')
 await p.evaluate(()=>{seedWeather(0);document.querySelector('#retry').click()});await advance(50)
 await p.setViewportSize({width:640,height:360})
 await key.down('w')
 let r=init(0),q=r.p,queue=[],last='',count=0
 for(let i=0;i<2350&&!q.done;i++){
 let u=(Math.atan2(center(q.s+96)-q.x,96)-q.h)*2.8-q.turn*.35
 let c=u<-.1?'a':u>.1?'d':''
 if(c!==last||count===40){queue.push([last,count]);last=c;count=0}count++
 for(let j=0;j<6;j++)step(r,{KeyW:1,KeyA:+(c==='a'),KeyD:+(c==='d')})
 }
 queue.push([last,count+10]);console.log('route',q.done,queue.length,errors)
 for(let [c,n] of queue){if(c)await key.down(c);await advance(n);if(c)await key.up(c)}
 await key.up('w')
 console.log('result',await p.locator('#head').textContent(),await p.locator('#detail').textContent(),errors.length)
 await shot('result');assert(await p.locator('#panel').isVisible());assert.equal(errors.length,0)
 await key.press('Enter');await advance(51)
 await key.press('Escape');await p.evaluate(()=>document.querySelector('#exit').click());await advance(1)
 console.log('best',await p.locator('#best').textContent())
 }finally{await b.close()}
})()
