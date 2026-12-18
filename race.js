export const {sin,cos,abs,atan2,hypot,PI}=Math, clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
export const length=9660, interval=420, width=80
export const weather=[
// sky zenith, horizon, water, sunlight, amplitude, wind, clarity
['맑은 한낮',0x0a61ad,0xd6ecff,0x01768a,0xfff2cd,.42,.4,1],
['골든아워',0x485d95,0xffac76,0x124563,0xffad57,.52,.7,.9],
['흐린 오후',0x445970,0xa2b6bd,0x164961,0xc5e1ff,.78,1.1,.72],
['폭풍우',0x111e36,0x687a92,0x102c3c,0xabceff,1.0,1.8,.43],
['야간',0x010520,0x243358,0x071e40,0xa1caff,.55,.6,.75]]
export const names=['AZUR','VOLT','CORSA','RIVIERA','MISTRAL','SIREN','TITAN','APEX']
export const colors=[0xff3916,0xffbf00,0x3679ff,0x15e0af,0xf9faff,0xf32c76,0x9b54ff,0x73ceff]
export const num=['07','21','54','18','99','35','42','63']
export const sectors=['에르퀼 항구','해안 대로','암초 수로','외해 직선','절벽 S 커브','피니시 스프린트']
export function sector(s){return s<1000?0:s<2600?1:s<4400?2:s<6500?3:s<8650?4:5}
export function center(s){
 const bend=(start,end,h)=>s<start||s>end?0:h*sin(PI*(s-start)/(end-start))**2
 return bend(450,2550,286)-bend(2550,3520,186)+bend(3520,4570,170)-bend(4570,6600,100)+bend(6600,7520,196)-bend(7520,8460,170)+bend(8460,9620,100)
}
export function direction(s){return Math.atan((center(s+2)-center(s-2))/4)}
export function sea(x,s,t,a){
 return a*(.52*sin(.063*x+.157*s-1.42*t)+.29*sin(.227*x-.113*s+1.78*t)+.13*sin(.3*x+.47*s-2.74*t)+.06*sin(.83*x-.54*s-3.14*t))
}
export function init(w=0){
 let boats=names.map((name,i)=>({name,i,x:[-7,7,-21,21,-35,35,-49,49][i],s:0,v:0,drift:0,h:0,turn:0,y:.1,vy:0,pitch:0,roll:0,power:0,trim:0,hp:100,engine:100,gate:1,done:0,flip:false,lock:0,immune:0,shake:0,air:0,lane:(i-4)*14,pass:0}))
 return {w,boats,p:boats[0],time:0,notice:'',until:0,impact:0}
}
export function warn(r,text,d=2){r.notice=text;r.until=r.time+d}
function damage(r,b,amount,why){
 if(b.immune>0||b.done||b.flip)return
 b.hp=Math.max(0,b.hp-amount);b.engine=Math.max(0,b.engine-amount*.8);b.shake=1;b.immune=.9
 if(!b.i){r.impact++;warn(r,why+'  −'+Math.ceil(amount)+'%')}
 if(!b.hp){b.done=-1;b.v=0}
}
export function recover(r,b,penalty=3){
 b.flip=false;b.roll=0;b.h=direction(b.s);b.x=center(b.s)+b.lane*.5;b.drift=b.turn=b.v=b.vy=b.power=b.trim=b.air=0;b.lock=penalty;b.immune=penalty+1
}
function ai(r,b){
 const i=b.i,aggressive=i%2,look=65+b.v*1.6
 let offset=b.lane+sin(r.time*.51+i)*5
 for(const o of r.boats){
  if(o===b||o.done)continue
  const dx=b.x-o.x,ds=o.s-b.s
  if(ds>=-3&&ds<65&&abs(dx)<11){
   offset+=(dx>0?1:-1)*(aggressive?24:18)*(1-ds/85)
   if(ds>0&&ds<15&&abs(dx)<6)b.pass=.6
  }
 }
 const goal=atan2(center(b.s+look)+clamp(offset,-57,57)-b.x,look)
 const curve=abs(direction(b.s+155)-direction(b.s))
 const target=47.8+i*.8+sin(r.time*.36+i)*2-curve*(aggressive?9:15)-weather[r.w][6]*2-(b.pass>0?14:0)
 b.pass-=1/60;b.power=clamp(.83+(target-b.v)*.09,0,1);b.trim=.24-.12*curve
 return clamp((goal-b.h)*2.9-b.turn*.31,-1,1)
}
export function step(r,k,dt=1/60){
 r.time+=dt
 const t=r.time,w=weather[r.w],a=w[5]
 for(const b of r.boats){
  if(b.done)continue
  b.shake*=.93;b.lock=Math.max(0,b.lock-dt);b.immune-=dt
  if(b.flip){b.roll+=(PI-b.roll)*.08;b.y=sea(b.x,b.s,t,a);if(b.i&&b.lock<=0)recover(r,b);continue}
  if(b.lock>0)continue
  let rudder
  if(b.i)rudder=ai(r,b)
  else{
   b.power=k.Space?0:clamp(b.power+dt*((k.KeyW||0)-(k.KeyS||0))*.72,0,1)
   b.trim=clamp(b.trim+dt*((k.KeyE||0)-(k.KeyQ||0))*.85,-1,1)
   rudder=(k.KeyD||0)-(k.KeyA||0)
  }
  const prev=b.s,water=b.air<.1?1:.12
  b.turn+=(rudder*(.23+.61*Math.min(1,b.v/15))*(1-.004*b.v)-b.turn)*dt*4*water
  b.h=clamp(b.h+b.turn*dt,-1.38,1.38)
  const thrust=b.power*(6.8+4.3*b.engine/100),drag=.00315*(1+.18*b.trim*b.trim-.22*b.trim+.67*abs(b.turn)+.05*w[6])
  b.v=clamp(b.v+dt*((thrust-drag*b.v*b.v-.02*b.v)*water-.0002*b.v*b.v),0,65)
  b.drift+=(-b.turn*b.v*.38-b.drift*2.9)*dt
  b.s+=dt*(cos(b.h)*b.v-sin(b.h)*b.drift)
  b.x+=dt*(sin(b.h)*b.v+cos(b.h)*b.drift+w[6]*sin(.41*t)*.72)
  const dx=sin(b.h)*4,ds=cos(b.h)*4
  const f=sea(b.x+dx,b.s+ds,t,a),back=sea(b.x-dx,b.s-ds,t,a)
  const left=sea(b.x-ds*.5,b.s+dx*.5,t,a),right=sea(b.x+ds*.5,b.s-dx*.5,t,a)
  const surface=(f+back+left+right)*.25+.075+b.v*.005
  const sink=surface-b.y
  b.vy+=dt*(sink<-.24?-9.8:clamp(sink*98-b.vy*7,-9.8,34))
  b.y+=dt*b.vy
  if(sink<-.29)b.air+=dt
  else{
   if(b.air>.32){b.shake=.4;b.v*=.991;if(b.vy< -5.35)damage(r,b,(-b.vy-4.9)*1.55,'착수 충격')}
   b.air=0
  }
  b.pitch+=((f-back)/8+.065*b.power+.16*b.trim*b.v/55-.06*b.air-b.pitch)*dt*7
  b.roll+=((right-left)/4-b.turn*b.v*.012-b.roll)*dt*5
  if((abs(b.roll)>.36&&b.v>42&&b.trim>.76||b.trim>.94&&b.v>51&&b.pitch>.25)&&b.immune<=0){
   damage(r,b,21,'전복');b.flip=true;b.lock=2;b.v=0;continue
  }
  const offset=b.x-center(b.s)
  if(abs(offset)>114){
   damage(r,b,6+b.v*.44,'코스 경계 충돌')
   b.x=center(b.s)+Math.sign(offset)*111;b.h=direction(b.s)-Math.sign(offset)*.35;b.v*=.54;b.turn=b.drift=0
  }
  if(prev<b.gate*interval&&b.s>=b.gate*interval){
   if(abs(offset)>width){warnIfPlayer(r,b);recover(r,b,2);b.s=b.gate*interval-18;b.x=center(b.s)}
   else if(++b.gate>length/interval)b.done=r.time
  }
 }
 for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){
  let b=r.boats[i],o=r.boats[j]
  if(b.done||o.done||b.flip||o.flip||b.immune>0||o.immune>0)continue
  const dx=b.x-o.x,ds=b.s-o.s
  if(abs(ds)>12||abs(dx)>12)continue
  const h=(b.h+o.h)*.5,u=dx*cos(h)-ds*sin(h),v=dx*sin(h)+ds*cos(h)
  if((u/4.5)**2+(v/11.8)**2>1)continue
  const force=abs(b.v-o.v)+abs(b.h-o.h)*Math.min(b.v,o.v)
  for(const q of [b,o]){
   let sign=(u>0?1:-1)*(q===b?1:-1)
   q.drift+=sign*6;q.x+=sign*1.4;q.v*=.88
   damage(r,q,2+force*.49,'선체 접촉')
  }
 }
}
function warnIfPlayer(r,b){if(!b.i)warn(r,'게이트 이탈 · 재진입',3)}
export function standings(r){return [...r.boats].sort((a,b)=>a.done<0?1:b.done<0?-1:a.done&&b.done?a.done-b.done:a.done?-1:b.done?1:b.s-a.s)}

