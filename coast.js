import * as T from 'three'
import {center,sector,length,width,interval,PI,cos,sin} from './race'
import {batch} from './models'
let seed=174
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const palette=[0xead8bc,0xb78972,0xf2c2a3,0xfcebd9,0xd7c2a2,0xedeceb],white=0xf8f6eb,navy=0x182b43
const choice=a=>a[Math.floor(rand()*a.length)]
export function coast(scene){
 const stone=new T.MeshStandardMaterial({vertexColors:true,flatShading:true})
 const wall=stone.clone()
 wall.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 world;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nworld=position;')
 s.fragmentShader='varying vec3 world;uniform float night;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 a=vec2(world.x+world.z,world.y);
 vec2 uv=fract(a/vec2(diffuseColor.r>.8?4.3:3.1,3.7));
 float v=fract(sin(dot(floor(a/vec2(3.5,3.7)),vec2(53.3,27.2)))*4312.);
 if(abs(normalize(cross(dFdx(world),dFdy(world))).y)<.4){
 if(uv.y<.1)diffuseColor.rgb*=.51;
 if(uv.y>.23&&uv.y<.85&&uv.x<(diffuseColor.b>.59?.87:.62)){
 diffuseColor.rgb=vec3(.044,.097,.136)*(.66+v)+vec3(.025,.035,.048)*uv.y;
 if(night>.1&&v>.42)totalEmissiveRadiance+=vec3(1.,.55,.13)*night*1.9;
 }}`)
 s.uniforms.night=night}
 const night={value:0}
 const blocks=[]
 function chunk(start){
 const group=new T.Group();scene.add(group)
 const {add,box,cyl,finish}=batch(group,stone),build=batch(group,wall)
 function palm(x,z,y){
 const h=6+rand()*5
 cyl(0x694f35,x,y+h*.5,z,.21,h)
 for(let j=0;j<7;j++){
 let a=2*PI*j/7
 box(0x326046,x+sin(a)*1.61,y+h,z+cos(a)*1.61,.77,.25,4.1,.28,a)}}
 function yacht(x,z,k){
 box(white,x,k*.66,z,6*k,k*2.3,23*k)
 box(navy,x,k*1.31,z,k*6.1,k*.44,21*k)
 for(let j=0;j<3;j++){
 let y=k*(2.3+1.35*j)
 box(navy,x,y,z,5*k,k*1.2,(15-4*j)*k)
 box(white,x,y+.74*k,z,5.55*k,.42*k,(18-4*j)*k)}
 cyl(white,x,6.7*k,z,.13*k,5*k);box(white,x,8*k,z,k*2,k*.5,k)}
 for(let s=start;s<start+600;s+=30){
 const x=center(s),z=-s,sec=sector(s),city=sec<2||sec===5
 for(let side of [-1,1]){
 if(side===1&&s>700&&sec!==2&&sec!==5)continue
 if(side===1&&sec===2&&rand()<.6)continue
 const offset=side===1?175:sec===3?460:193
 let a=x+side*offset
 if(city){
 box(0xa59c8b,a,1,z,68,6,46)
 box(0xf8e2c2,a-side*33,4,z,2,1.7,46)
 if(rand()<.8)palm(a-side*24,z,4)
 if(rand()<.42)yacht(a-side*46,z,.85+rand()*.4)
 if(side===1&&s<700){if(rand()<.5)box(0xd6bf96,a,6,z,21,5,15);continue}
 }
 if(side===1&&!city){add(new T.DodecahedronGeometry(1,0).scale(26,8+rand()*25,23),0x645d4e,x+147,0,z,0,rand());continue}
 for(let j=0;j<4;j++){
 let inland=60+j*100,base=city?j*19:38+j*26
 let m=a+side*inland
 add(new T.IcosahedronGeometry(1,1).scale(104,base+13,79),choice([0x716551,0x5c6547,0x7a765d]),m,-4,z,0,rand()*.33)
 if(city){
 let h=12+rand()**2*(j===0?38:89),y=base-4
 let w=18+rand()*22,d=16+rand()*14
 build.box(choice(palette),m,y+h*.5,z,w,h,d)
 box(white,m,y+h,z,w+1,.8,d+1)
 box(0x978e7d,m,y+h+1.3,z,w*.54,2.3,d*.55)
 if(rand()<.47)for(let f=1;f<h/3.7;f++)box(white,m-side*w*.5,y+f*3.7,z,3,.38,d+2)
 }
 if(rand()<.7)add(new T.IcosahedronGeometry(1).scale(9,10,8),choice([0x264e34,0x354934,0x4a5c36]),m-side*37,base+6,z)
 }
 if(!city){
 for(let j=0;j<3;j++){
 let h=24+rand()*88
 add(new T.DodecahedronGeometry(1,0).scale(48,h,45),choice([0x877561,0x7e7061,0xaba08c]),a+j*side*47,0,z,0,rand())}}
 if(s%90===0){
 let ht=165+142*sin(s*.002)**2+rand()*78
 add(new T.IcosahedronGeometry(1,1).scale(295,ht,245),0x56644f,a+side*650,-23,z,0,rand())
 for(let j=0;j<7;j++){
 let xx=a+side*(320+rand()*299)
 add(new T.DodecahedronGeometry(1).scale(73,ht*(.29+rand()*.45),58),choice([0x657253,0x65614e,0x676850]),xx,0,z,0,rand())}}
 }
 for(let side of [-1,1]){
 let bx=x+side*114
 cyl(0xff5a12,bx,.73,z,.6,2.33)
 cyl(white,bx,1.29,z,.62,.46)}
 }
 finish();build.finish();return group}
 for(let start=-600;start<length+1200;start+=600)blocks.push({start,group:null})
 const gates=[]
 for(let s=0;s<=length;s+=interval){
 const group=new T.Group(),b=batch(group)
 scene.add(group);gates.push(group);group.position.set(center(s),0,-s)
 for(let side of [-1,1]){
 let x=width*side
 b.cyl(0xff3906,x,3,0,1.85,7);b.cyl(white,x,4.3,0,1.87,1.8)
 b.cyl(white,x,8,0,.109,9)
 b.box(0xff431b,x+2*side,11,0,4,2,.22)
 if(s===length||!s){
 b.box(navy,x,10,0,3,21,4)
 b.box(0xff4111,x,14,0,3.3,3,4.1)}
 }
 if(s===length||!s){
 b.box(navy,0,20,0,164,5,3)
 for(let j=-40;j<40;j++)for(let k=0;k<2;k++)if((j+k)%2===0)b.box(white,j*2+1,19+k*2,1.54,2,2,.2)
 }
 b.finish()}
 return (s,w)=>{
 night.value=w===4?1:w===3?.28:0
 for(let block of blocks){
 let visible=block.start<=s+1900&&block.start>=s-1200
 if(visible&&!block.group)block.group=chunk(block.start)
 if(block.group)block.group.visible=visible
 }
 gates.forEach((o,i)=>o.visible=Math.abs(i*interval-s)<1400)
 }
}
