const lib=require('esbuild').buildSync({entryPoints:['race.js'],bundle:true,format:'cjs',write:false}).outputFiles[0].text
const {init,step,center,recover}=new Function('module',lib+';return module.exports')({exports:{}})
for(let w=0;w<5;w++){
 let r=init(w),p=r.p,lock=0,flip=0,off=0
 for(let i=0;i<60*320;i++){
 let u=(Math.atan2(center(p.s+96)-p.x,96)-p.h)*2.8-p.turn*.35
 step(r,{KeyW:1,KeyA:+(u<-.08),KeyD:+(u>.08)})
 if(p.flip&&!p.lock){flip++;recover(r,p)}
 if(p.lock)lock++
 off=Math.max(off,Math.abs(center(p.s)-p.x))
 if(r.boats.every(b=>b.done))break}
 console.log(w,lock,flip,Math.round(off),r.boats.map(b=>Math.round(b.done)+'/'+Math.round(b.hp)).join('  '))
}
