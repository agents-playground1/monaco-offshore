import * as T from 'three'
import {sin,cos,sea,weather} from './race'
export function spray(scene){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64
 const ctx=canvas.getContext('2d')
 for(let j=0;j<370;j++){
 const x=Math.random()*64,y=Math.random()*64
 ctx.fillStyle='rgba(255,255,255,'+Math.max(0,.88-Math.hypot(32-x,32-y)/35)+')';ctx.fillRect(x,y,3,3)}
 const tex=new T.CanvasTexture(canvas)
 const n=3800,points=new Float32Array(n*3),vel=new Float32Array(n*3),age=new Float32Array(n)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(points,3));geo.setAttribute('age',new T.BufferAttribute(age,1))
 const foam=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tex:{value:tex},bright:{value:1}},
 vertexShader:`attribute float age;varying float a;void main(){a=age;vec4 pos=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*pos;gl_PointSize=clamp((1.45-age)*1000./-pos.z,1.,120.);}`,
 fragmentShader:`uniform sampler2D tex;uniform float bright;varying float a;void main(){gl_FragColor=vec4(vec3(.87,.97,1.)*bright,texture2D(tex,gl_PointCoord).a*a*.82);}`}))
 foam.frustumCulled=false;scene.add(foam)
 const drops=new Float32Array(4800)
 for(let i=0;i<drops.length;i+=6){for(let j=0;j<3;j++)drops[i+j]=Math.random()*50-25;drops[i+3]=drops[i]+.21;drops[i+4]=drops[i+1]+1.26;drops[i+5]=drops[i+2]}
 const rain=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(drops,3)),new T.LineBasicMaterial({color:0xcceeff,opacity:.32,transparent:true}))
 scene.add(rain)
 let cursor=0
 return function(r,dt,cam,reset){
 if(reset)age.fill(0)
 rain.visible=r.w===3;rain.position.copy(cam.position);rain.position.y+=10-(r.time*35)%18
 foam.material.uniforms.bright.value=r.w===4?.52:r.w===3?.72:1
 for(let b of r.boats){
 if(b.done||b.v<3||Math.abs(b.s-r.p.s)>250||b.air>.12)continue
 const count=Math.floor(dt*(b.i?6:28)*b.v)
 for(let j=0;j<count;j++){
 let idx=(cursor++%n),a=idx*3,q=sin(b.h),c=cos(b.h),side=Math.random()>.5?1:-1,f=Math.random(),d=1+f*5
 points[a]=b.x+side*1.8*c-d*q;points[a+1]=b.y+.12;points[a+2]=-b.s+side*1.8*q+d*c
 vel[a]=side*c*b.v*(.045+Math.random()*.12);vel[a+1]=Math.random()*b.v*.133;vel[a+2]=q*side*4;age[idx]=1}}
 for(let j=0;j<n;j++){
 if(age[j]<=0)continue
 let a=j*3;age[j]-=dt*.67
 points[a]+=vel[a]*dt;points[a+1]+=vel[a+1]*dt;points[a+2]+=vel[a+2]*dt;vel[a+1]-=dt*18
 if(points[a+1]<.45)points[a+1]=Math.max(points[a+1],sea(points[a],-points[a+2],r.time,weather[r.w][5])+.13)
 }
 geo.attributes.position.needsUpdate=true;geo.attributes.age.needsUpdate=true
 }
}
export function sound(){
 let audio,master,low,high,noise,wind,engine,impact=0,muted=false
 function enable(){
 if(audio){audio.resume();return}
 audio=new AudioContext();master=audio.createGain();master.connect(audio.destination)
 engine=audio.createGain();engine.connect(master);engine.gain.value=0
 function oscillator(type){let o=audio.createOscillator();o.type=type;o.connect(engine);o.start();return o}
 low=oscillator('triangle');high=oscillator('sawtooth')
 const buf=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate),arr=buf.getChannelData(0)
 for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
 noise=audio.createBufferSource();noise.buffer=buf;noise.loop=true
 const filter=audio.createBiquadFilter();filter.frequency.value=1050;wind=audio.createGain();wind.gain.value=0
 noise.connect(filter);filter.connect(wind);wind.connect(master);noise.start()}
 function ping(f,d=.17){
 if(!audio)return
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.frequency.value=f;g.gain.value=.17;g.gain.exponentialRampToValueAtTime(.001,t+d)
 o.connect(g);g.connect(master);o.start();o.stop(t+d)}
 function update(r,live){
 if(!audio)return
 let b=r.p,t=audio.currentTime
 const set=(p,v)=>p.setTargetAtTime(v,t,.046)
 set(master.gain,muted?0:.68)
 set(low.frequency,34+b.v*1.68+23*b.power);set(high.frequency,69+b.v*3.42+48*b.power+b.air*25)
 set(engine.gain,live?.047+.073*b.power:0);set(wind.gain,live?.052+.18*b.v/55+.038*r.w:0)
 if(impact!==r.impact){impact=r.impact;ping(64,.47);wind.gain.setValueAtTime(.84,t)}}
 return {enable,update,ping,toggle(){return muted=!muted}}
}
