import * as T from 'three'
import {init,step,recover,warn,standings,weather,length,sector,sectors,interval,width,center,sea,clamp,sin,cos,abs,PI,colors} from './race'
import {ocean} from './ocean'
import {coast} from './coast'
import {hull} from './models'
import {sound,spray} from './effects'
const $=id=>document.getElementById(id),hud=$('hud'),ctx=hud.getContext('2d')
let renderer
try{renderer=new T.WebGLRenderer({canvas:$('view'),antialias:true,powerPreference:'high-performance'})}
catch(e){$('load').textContent='WebGL 2를 사용할 수 없습니다. 하드웨어 가속을 확인하세요.';throw e}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(57,1,.18,3100),V=T.Vector3
const env=ocean(scene),city=coast(scene),fx=spray(scene),audio=sound()
const fleet=Array.from({length:8},(_,i)=>{let m=hull(i);scene.add(m.root);return m})
let ratio=Math.min(devicePixelRatio,1.3),W,H,U
function resize(){
 W=innerWidth;H=innerHeight;U=Math.min(W/1150,H/660)
 renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix()
 let d=Math.min(2,devicePixelRatio)
 hud.width=W*d;hud.height=H*d;ctx.setTransform(d,0,0,d,0,0)}
onresize=resize;resize()
let r,k={},state='menu',timer=0,phase=0,follow=0,hidden=false,muted=false,best=0,delay=0,resetSpray=true,lastWeather=-1
try{best=Number(localStorage.getItem('monacoBestV1'))||0}catch{}
function clock(n){return String(Math.floor(n/60)).padStart(2,'0')+':'+(n%60).toFixed(2).padStart(5,'0')}
function showMenu(){
 r=init(0);env.set(0);state='menu';k={};phase=0;resetSpray=true
 $('best').textContent=best?clock(best):'—';$('panel').hidden=true;$('veil').hidden=$('menu').hidden=false
}
function start(){
 audio.enable();let w=Math.floor(Math.random()*5);if(w===lastWeather)w=(w+1)%5;lastWeather=w
 r=init(w);env.set(w);follow=0;phase=0;timer=5;hidden=false;resetSpray=true;state='grid';k={}
 $('menu').hidden=$('veil').hidden=$('panel').hidden=true;document.activeElement.blur()
}
function panel(pause){
 const p=r.p;state=pause?'pause':'finish';k={}
 const list=standings(r),rank=list.indexOf(p)+1,record=p.done>0&&(!best||p.done<best)
 if(!pause&&record){best=p.done;try{localStorage.setItem('monacoBestV1',best)}catch{}}
 $('panel').hidden=false;$('topic').textContent='MONACO　/　'+weather[r.w][0]
 $('head').textContent=pause?'PAUSED':p.done<0?'DNF':rank===1?'VICTORY':'P'+rank+'   /   08'
 $('detail').innerHTML=pause?'W · S　출력 증가 / 감소　　A · D　조향　　Q · E　트림 − / +<br>SPACE　출력 차단　　R　전복 복구　　H　HUD　　M　소리<br>출력은 키를 놓아도 유지됩니다. 급선회 전에 출력과 트림을 낮추세요.':p.done<0?'선체 파손으로 리타이어했습니다.':clock(p.done)+(record?'　개인 최고 기록':'　최고 '+clock(best))
 $('rows').innerHTML=pause?'':list.map((b,i)=>'<div class="'+(b.i?'':'me')+'"><span>0'+(i+1)+'　'+b.name+(b.i?'':'　YOU')+'</span><span>'+(b.done<0?'DNF':b.done?clock(b.done):Math.ceil(length-b.s)+' m 남음')+'</span></div>').join('')
 $('main').textContent=pause?'계속하기　↵':'다시 도전　↵';$('retry').hidden=!pause
 if(!pause)audio.ping(p.done<0?110:880,.6)
}
function resume(){if(state==='pause'){state='race';$('panel').hidden=true;document.activeElement.blur()}else start()}
$('main').onclick=resume;$('start').onclick=$('retry').onclick=start;$('exit').onclick=showMenu
onkeydown=e=>{
 const c=e.code
 if(c==='Space'||c==='Enter')e.preventDefault()
 if(e.repeat)return;k[c]=1
 if(c==='Enter'&&!['race','grid'].includes(state))resume()
 if(c==='Escape'){if(state==='race')panel(true);else if(state==='pause')resume();else if(state==='grid')showMenu()}
 if(c==='KeyM')muted=audio.toggle()
 if(c==='KeyH')hidden=!hidden
 if(c==='KeyR'&&state==='race'&&r.p.flip&&!r.p.lock)recover(r,r.p)
}
onkeyup=e=>k[e.code]=0
onblur=()=>{k={};if(state==='race')panel(true)}
function simulate(dt){
 if(state==='pause'||state==='finish')return
 phase+=dt
 if(state==='grid'){
 const prev=Math.ceil(timer);timer=Math.max(0,Math.round((timer-dt)*60)/60)
 if(prev!==Math.ceil(timer)&&timer<=3)audio.ping(timer<=0?1046:523)
 if(timer<1e-6){state='race';warn(r,'GO   /   W 키로 출력 증가',2.5)}
 }else if(state==='race'){
 step(r,k)
 follow+=(r.p.h-follow)*dt*4.7
 if(r.p.done)panel(false)
 }
}
function draw(dt){
 let p=r.p,menu=state==='menu',grid=state==='grid',t=menu?phase:r.time
 const flash=r.w===3&&t%13.42>13.2?.55:0
 for(let b of r.boats){
 const {root,shadow,scars}=fleet[b.i]
 root.visible=(!menu||!b.i)&&abs(b.s-p.s)<980
 if(!root.visible)continue
 root.position.set(b.x,menu||grid?sea(b.x,0,t,.42)+.07:b.y,-b.s)
 root.rotation.order='YXZ';root.rotation.set(b.pitch,-b.h,menu?.022*sin(t):b.roll)
 shadow.visible=!b.flip;shadow.position.y=sea(b.x,b.s,t,weather[r.w][5])-root.position.y+.07
 scars.visible=b.hp<85
 }
 const speed=p.v/60,orbit=grid?clamp((timer-2.3)/2.7,0,1):0
 if(menu){
 const a=.72+sin(t*.24)*.105
 camera.position.set(p.x+17*sin(a),4.2+.32*sin(.41*t),17*cos(a))
 camera.lookAt(p.x-4.55,1.27,3.35)
 }else{
 let a=follow-orbit*1.24,dist=18+speed*3.1+orbit*5
 camera.position.set(p.x-sin(a)*dist,7.8+speed*1.6+orbit*3+clamp(p.y,-.6,1)*.42,-p.s+cos(a)*dist)
 camera.lookAt(p.x+sin(follow)*15,1.14+p.y*.18,-p.s-cos(follow)*15)
 camera.rotateZ(-sin(p.roll)*.084+p.shake*sin(t*69)*.032)
 }
 camera.fov=(menu?47:56+speed*9)+Math.max(0,1.32-camera.aspect)*22;camera.updateProjectionMatrix();camera.updateMatrixWorld()
 city(p.s,r.w);env.update(camera,t,flash);fx(r,state==='race'?dt:0,camera,resetSpray);resetSpray=false
 audio.update(r,grid||state==='race')
 env.reflect(renderer,camera);renderer.render(scene,camera);ctx.clearRect(0,0,W,H)
 if((grid||state==='race')&&(!hidden||grid||p.flip))overlay(p,grid)
}
const orange='#ff602e',aqua='#72efe0'
function overlay(p,grid){
 const X=W/U,Y=H/U
 ctx.save();ctx.scale(U,U)
 function text(s,x,y,size=16,color='white',align='left',heavy=700){
 ctx.textAlign=align;ctx.font=heavy+' '+size+'px Arial, Malgun Gothic';ctx.fillStyle=color;ctx.shadowColor='#001226';ctx.shadowBlur=4;ctx.fillText(s,x,y);ctx.shadowBlur=0}
 function rect(x,y,w,h,c='#021429c9'){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 const gap=p.gate*interval-p.s
 const projected=new V()
 if(!grid){
 for(let d=30;d<350;d+=22){
 let s=p.s+d
 if(s>length)break
 projected.set(center(s),1.55,-s).project(camera)
 if(projected.z>1)continue
 const x=(projected.x+1)*X/2,y=(1-projected.y)*Y/2,sz=clamp(390/d,2,9)
 ctx.strokeStyle='#b2fff2a8';ctx.lineWidth=sz*.41;ctx.beginPath();ctx.moveTo(x-sz,y);ctx.lineTo(x,y-sz*.48);ctx.lineTo(x+sz,y);ctx.stroke()
 }
 projected.set(center(p.gate*interval),9,-p.gate*interval).project(camera)
 let x=clamp((projected.x+1)*X/2,80,X-80),y=clamp((1-projected.y)*Y/2-32,120,Y*.47)
 if(projected.z>1)x=p.x>center(p.gate*interval)?80:X-80
 rect(x-52,y-22,104,32);rect(x-52,y+10,104,3,orange)
 text((x===80?'◀ ':x===X-80?'▶ ':'')+Math.ceil(gap)+' m',x,y,18,'white','center')
 }
 rect(30,28,206,78);rect(30,28,5,78,orange)
 text('P'+(standings(r).indexOf(p)+1),46,80,39);text('/ 8',100,80,18)
 text('AZUR  07',150,59,14,aqua);text(weather[r.w][0],150,84,14)
 rect(X-251,28,221,77)
 text(clock(r.time),X-45,63,29,'white','right')
 text(sectors[sector(p.s)]+'     '+Math.ceil(length-p.s)+' m',X-45,89,15,'white','right')
 rect(X*.34,42,X*.32,5);rect(X*.34,42,X*.32*p.s/length,5,orange)
 for(let b of r.boats)rect(X*(.34+.32*b.s/length)-3,39,6,11,b.i?'white':orange)
 // local course map
 ctx.save();ctx.translate(31,Y-231);rect(0,0,162,200)
 ctx.beginPath();ctx.rect(0,0,162,200);ctx.clip()
 function map(x,s){return [81+(x-p.x)*.31,162-(s-p.s)*.31]}
 for(let [lw,col] of [[53,'#9adfed35'],[1.8,'#baf3ff']]){
 ctx.beginPath()
 for(let d=-160;d<560;d+=10)ctx.lineTo(...map(center(p.s+d),p.s+d))
 ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.stroke()}
 for(let b of [...r.boats].reverse()){
 let [x,y]=map(b.x,b.s)
 ctx.fillStyle=b.i?'white':orange;ctx.beginPath();ctx.arc(x,y,b.i?3:5,0,PI*2);ctx.fill()}
 text('GPS   /   '+String(p.gate).padStart(2,'0')+' · 23',12,23,13);ctx.restore()
 rect(X-321,Y-203,291,172)
 text(Math.round(p.v*3.6),X-302,Y-139,54)
 text('km/h',X-195,Y-141,16)
 text(Math.round(800+p.power*5100+p.v*18)+' RPM',X-46,Y-141,16,aqua,'right')
 for(let [j,[s,v]] of [['출력',p.power],['트림',p.trim],['선체',p.hp/100],['엔진',p.engine/100]].entries()){
 let y=Y-111+j*22
 text(s,X-300,y,14);rect(X-247,y-9,143,6,'#ffffff45')
 rect(X-247,y-9,143*(j===1?(1+v)/2:v),6,j===0||j===1&&v>.72||j>1&&v<.5?orange:aqua)
 text(Math.round(v*100)+'%',X-45,y,14,'white','right')}
 text('ESC   메뉴     H   HUD     M   '+(muted?'소리 켜기':'음소거'),X*.5,Y-36,14,'white','center')
 let msg=p.flip?(p.lock?'전복  ·  '+Math.ceil(p.lock):'R 키로 선체 복구'):p.lock?'재출발  '+Math.ceil(p.lock):r.until>r.time?r.notice:p.trim>.74?'트림 과다  ·  Q로 낮추세요':abs(p.x-center(p.s))>81?'코스 이탈 위험':r.time<10?'A D   조향     Q E   트림     SPACE   출력 차단':''
 if(grid){
 text(timer>3?weather[r.w][0]:Math.ceil(timer),X/2,Y*.35,timer>3?42:98,'white','center',900)
 msg='출력은 키를 놓아도 유지됩니다   /   W 증가   S 감소'}
 if(msg){rect(X/2-221,Y-88,442,36);text(msg,X/2,Y-64,17,'white','center')}
 ctx.restore()
}
let prev=performance.now(),elapsed=0,frames=0
function frame(now){
 let dt=clamp((now-prev)/1000,0,.12);prev=now
 delay+=dt
 while(delay>=1/60){simulate(1/60);delay-=1/60}
 draw(dt)
 elapsed+=dt;frames++
 if(elapsed>3){
 if(frames/elapsed<42&&ratio>.69){ratio=Math.max(.66,ratio*.82);resize()}
 elapsed=frames=0}
 $('load').hidden=true;requestAnimationFrame(frame)
}
showMenu();requestAnimationFrame(frame)
