import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {PI,colors,num,names} from './race'
export function batch(parent,mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.48})){
 const parts=[]
 function add(g,c,x=0,y=0,z=0,rx=0,ry=0,rz=0){
 if(g.index)g=g.toNonIndexed()
 g.deleteAttribute('uv');g.computeVertexNormals()
 g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z)
 let a=new Float32Array(g.attributes.position.count*3),col=new T.Color(c)
 for(let i=0;i<a.length;i+=3)col.toArray(a,i)
 g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g)
 }
 function box(c,x,y,z,w,h,d,...rot){add(new T.BoxGeometry(w,h,d),c,x,y,z,...rot)}
 function cyl(c,x,y,z,r,h,...rot){add(new T.CylinderGeometry(r,r,h,12),c,x,y,z,...rot)}
 function finish(){if(!parts.length)return;let g=mergeGeometries(parts),o=new T.Mesh(g,mat);parent.add(o);parts.length=0;return o}
 return {box,cyl,finish,add}
}
const dark=0x101824,steel=0x8297a1,white=0xf6f9fc,glass=0x103451
export function hull(i){
 const root=new T.Group(),{box,cyl,add,finish}=batch(root),c=colors[i]
 // Stations run from stern to bow. Each ring forms a chine, gunwale and deck.
 function loft(x,sections,palette){
 const rings=sections.map(([z,w,y,h])=>[[-.65,0],[.65,0],[1,.38],[.95,.73],[.76,.94],[.4,1],[-.4,1],[-.76,.94],[-.95,.73],[-1,.38]].map(([a,b])=>[x+a*w,y+h*b,z]))
 for(let k=0;k<10;k++){
 let vertices=[]
 for(let j=1;j<rings.length;j++){
 let m=(k+1)%10,A=rings[j-1],B=rings[j]
 vertices.push(...A[k],...B[k],...A[m],...A[m],...B[k],...B[m])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));add(g,palette[k])}
 for(let j of [0,rings.length-1]){
 let v=[],r=rings[j];for(let k=1;k<9;k++)v.push(...r[0],...r[k],...r[k+1])
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));add(g,dark)}
 }
 for(let s of [-1,1]){
 const x=s*1.62
 loft(x,[[5.6,.61,-.52,1.42],[3,.72,-.55,1.57],[-1,.74,-.46,1.64],[-4,.58,-.24,1.35],[-5.9,.32,.18,.78],[-6.94,.022,.7,.22]],[dark,dark,white,c,c,c,c,c,white,dark])
 box(dark,x,.5,5.65,1.07,.65,.23)
 for(let d of [-.23,.23]){
 cyl(steel,x+d,.58,5.88,.176,.39,PI/2);cyl(0x010307,x+d,.58,6.09,.14,.06,PI/2)}
 cyl(dark,x,-.12,5.95,.2,1,PI/2)
 box(steel,x,.19,5.99,.12,1.1,.38)
 box(dark,x,.08,6.34,.7,.055,.55)
 box(white,x,1.04,2.8,.22,.04,3.6,.044)
 for(let j=0;j<8;j++)box(dark,x,1.1-j*.019,1.5+j*.23,.79,.065,.13,.06)
 box(c,x,1.19,4.9,.09,.71,.72,.48)
 box(white,x,1.47,5.12,.12,.12,.45)
 box(dark,.83*s,1.28,2.92,.34,.28,1.89,.12)
 for(let j=0;j<5;j++)box(steel,.83*s,1.43-j*.028,2.36+j*.24,.27,.026,.047)
 }
 loft(0,[[5.19,1.6,.55,.39],[2.3,1.8,.57,.79],[-1,1.82,.53,.91],[-3.9,1.56,.65,.48],[-5.64,1.58,.8,.13]],[dark,dark,c,white,white,c,white,white,c,dark])
 loft(0,[[4.75,.69,1,.07],[2.5,1.02,1.13,.48],[1.4,1.12,1.19,.91],[-.45,1.08,1.27,1.05],[-2.3,.79,1.3,.35],[-3.2,.56,1.17,.06]],[dark,c,glass,dark,glass,dark,glass,dark,glass,c])
 box(dark,0,1.04,4.72,1.89,.21,.7,.1)
 for(let j=0;j<13;j++)box(steel,-.79+j*.132,1.05,5.08,.024,.17,.04)
 cyl(dark,0,2.39,.89,.025,1.14)
 for(let s of [-1,1]){
 box(white,s*.97,1.63,1.98,.072,.19,1.21,.34)
 box(c,s*.61,2.218,.36,.145,.08,1.78,.115)
 box(white,s*.41,2.23,.36,.065,.08,1.78,.115)
 box(c,s*2.34,.325,-1.12,.065,.11,1.16)
 for(let j=0;j<6;j++)box(dark,s*2.24,.629,2.34+j*.27,.116,.19,.096,0,0,s*-.22)
 }
 const body=finish();body.material.side=T.DoubleSide
 body.material.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 ray=reflect(-normalize(vViewPosition),normal);
 float f=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 float spec=smoothstep(.0,.15,ray.y)*.045+.22*f;
 outgoingLight+=mix(vec3(.03,.08,.14),vec3(.65,.85,1.),smoothstep(-.12,.08,ray.y))*spec;
 if(diffuseColor.b<.15&&diffuseColor.r<.04){
 vec2 weave=floor(gl_FragCoord.xy*.68);
 outgoingLight*=.9+.12*mod(weave.x+weave.y,2.);}
 #include <opaque_fragment>
 `)}

 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512
 let ctx=canvas.getContext('2d');ctx.fillStyle='#0b1421';ctx.fillRect(0,0,512,512)
 ctx.textAlign='center';ctx.fillStyle='white';ctx.font='italic 1000 288px Arial';ctx.fillText(num[i],245,302)
 ctx.fillStyle='#'+new T.Color(c).getHexString();ctx.fillRect(58,338,400,12)
 ctx.fillStyle='white';ctx.font='bold 70px Arial';ctx.fillText(names[i],256,438)
 const decal=new T.Mesh(new T.PlaneGeometry(1.22,1.99),new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas)}))
 decal.rotation.x=-1.322;decal.position.set(0,1.52,3.27);root.add(decal)
 for(let s of [-1,1]){
 let plate=decal.clone();plate.scale.set(1.24,.46,1);plate.rotation.set(0,s*PI/2,0);plate.position.set(s*2.363,.39,.28);root.add(plate)
 let lamp=new T.Mesh(new T.BoxGeometry(.78,.09,.12),new T.MeshBasicMaterial({color:0xff2404}))
 lamp.position.set(s*1.62,.86,5.73);root.add(lamp)}
 const shadow=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x001322,transparent:true,opacity:.38,depthWrite:false}))
 shadow.rotation.x=-PI/2;shadow.scale.set(2.85,6.6,1);root.add(shadow)
 const scars=new T.Group();root.add(scars)
 for(let j=0;j<18;j++){
 let m=new T.Mesh(new T.BoxGeometry(.05,.04,.42+j%4*.11),body.material.clone());m.material.vertexColors=false;m.material.color.set(0x312f35)
 m.position.set((j%2?1:-1)*(1.55+.32*Math.sin(j*14)),1.03-.047*(j%5),3+j%5*.42);m.rotation.y=.27;scars.add(m)}
 return {root,shadow,scars}
}
