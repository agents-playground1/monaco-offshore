import * as T from 'three'
import {weather} from './race'
export function ocean(scene){
 const reflection=new T.WebGLRenderTarget(512,288,{depthBuffer:true})
 const mirror=new T.PerspectiveCamera()
 const u={refMap:{value:reflection.texture},refMatrix:{value:new T.Matrix4()},time:{value:0},amp:{value:.42},high:{value:new T.Color()},low:{value:new T.Color()},deep:{value:new T.Color()},sun:{value:new T.Color()},lightDir:{value:new T.Vector3()},mist:{value:1},storm:{value:0},night:{value:0},flash:{value:0}}
 const common=`
 uniform float time,amp,mist,storm,night,flash;
 uniform vec3 high,low,deep,sun,lightDir;
 varying vec3 wp;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 vec3 sky(vec3 d){
 float h=max(d.y,0.);
 vec3 c=mix(low,high,pow(min(h*1.6,1.),.57));
 float angle=clamp(dot(lightDir,normalize(d)),0.,1.);
 c+=sun*(.42*pow(angle,15.)+1.2*pow(angle,180.)+3.*smoothstep(.99962,.99982,angle))*(1.-storm*.94);
 return c+flash;}
 `
 const end=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
 const sphere=new T.Mesh(new T.SphereGeometry(2450,40,20),new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 wp;void main(){wp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:common+`
 void main(){vec3 d=normalize(wp);vec3 c=sky(d);
 if(d.y>0.){
 vec2 uv=d.xz/(d.y+.065)*1.65+vec2(time*.016,0.);
 float v=.53*noise(uv)+.26*noise(uv*2.15)+.13*noise(uv*4.3)+.06*noise(uv*9.)+.03*noise(uv*18.);
 float cloud=smoothstep(.52-storm*.35,.75-storm*.31,v)*smoothstep(.0,.1,d.y);
 c=mix(c,mix(low*1.22,high*.48,v*v+storm*.22)+flash,cloud*.9);
 if(night>.5)c+=step(.9987,hash(floor(d.xy*840.)))*d.y;}
 gl_FragColor=vec4(c,1.);`+end}))
 scene.add(sphere)
 const geo=new T.PlaneGeometry(2,2,260,260)
 geo.rotateX(-Math.PI/2)
 const p=geo.attributes.position
 for(let i=0;i<p.count;i++){
 let x=p.getX(i),z=p.getZ(i)
 p.setXYZ(i,x*(60+1550*x**4),0,z*(60+1550*z**4))}
 const water=new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
 vertexShader:common+`
 void main(){wp=(modelMatrix*vec4(position,1.)).xyz;
 float x=wp.x,s=-wp.z,t=time;
 wp.y=amp*(.52*sin(.063*x+.157*s-1.42*t)+.29*sin(.227*x-.113*s+1.78*t)+.13*sin(.3*x+.47*s-2.74*t)+.06*sin(.83*x-.54*s-3.14*t));
 gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
 fragmentShader:common+`
 uniform sampler2D refMap;uniform mat4 refMatrix;
 void main(){
 vec3 view=cameraPosition-wp;float dist=length(view);view/=dist;
 vec2 uv=wp.xz;
 vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));if(n.y<0.)n=-n;
 vec2 ripple=vec2(noise(uv*vec2(.84,2.8)+time*.75)+.48*noise(uv*6.-time),noise(uv.yx*vec2(1.,2.7)-time*.81)+.48*noise(uv*5.+time))-.74;
 n.xz+=ripple*(.17+.12*amp)*(.22+.78*exp(-dist*.013));n=normalize(n);
 vec3 reflected=reflect(-view,n);
 float fres=.045+.87*pow(1.-max(0.,dot(n,view)),4.);
 float sp=max(0.,dot(reflected,lightDir));
 vec3 base=deep*(.64+.46*wp.y/amp+.32*noise(uv*.06));
 vec4 proj=refMatrix*vec4(wp.x,0.,wp.z,1.);
 vec2 tc=proj.xy/proj.w*.5+.5;
 tc+=n.xz*vec2(.088,.18)*(.54+.46*exp(-dist*.02));
 vec3 refl=texture2D(refMap,clamp(tc,.002,.998)).rgb;
 vec3 c=mix(base,refl*.76+high*.09,fres);
 c+=sun*(pow(sp,450.)*2.8+pow(sp,42.)*.16)*(1.-storm*.8);
 c+=smoothstep(.68,.89,wp.y/amp+noise(uv*3.)*.15)*(.12+amp*.3);
 c=mix(c,low,1.-exp(-dist*dist*.00000125/(mist*mist)));
 gl_FragColor=vec4(c,1.);`+end}))
 water.frustumCulled=false;scene.add(water)
 const hemi=new T.HemisphereLight(),key=new T.DirectionalLight()
 scene.add(hemi,key,key.target)
 scene.fog=new T.FogExp2(0xffffff,.001)
 function set(i){
 let w=weather[i]
 for(let [j,k] of ['high','low','deep','sun'].entries())u[k].value.set(w[j+1])
 u.amp.value=w[5];u.mist.value=w[7];u.storm.value=[0,0,.68,1,0][i];u.night.value=+(i===4)
 u.lightDir.value.set(.48,[.59,.12,.4,.3,.32][i],-.94).normalize()
 hemi.color.set(w[2]);hemi.groundColor.set(0x567496);hemi.intensity=[1.7,1.85,2,1.7,.86][i]
 key.color.set(w[4]);key.intensity=[3.35,3.6,1.45,1,1.3][i]
 scene.fog.color.set(w[2]);scene.fog.density=.00112/w[7]
 }
 function update(cam,t,flash){
 sphere.position.copy(cam.position);water.position.set(cam.position.x,0,cam.position.z)
 u.time.value=t;u.flash.value=flash;key.position.copy(u.lightDir.value).multiplyScalar(100)
 }
 function reflect(renderer,cam){
 mirror.copy(cam);mirror.position.y=-cam.position.y
 mirror.up.set(0,-1,0)
 const look=cam.getWorldDirection(new T.Vector3());look.y*=-1
 mirror.lookAt(look.add(mirror.position));mirror.updateMatrixWorld()
 u.refMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 water.visible=false
 renderer.setRenderTarget(reflection);renderer.render(scene,mirror);renderer.setRenderTarget(null)
 water.visible=true
 }
 return {set,update,reflect}
}
