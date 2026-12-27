/* A bancada: the live machine scene behind the first screen. Units are millimetres. */
(function(){
const T=THREE, FONT='"National Park", "Overpass", "DIN Alternate", sans-serif';
const PLA={branco:'#f2f1ec',azul:'#2a86dc',navy:'#0d426c',preto:'#26272b',cinza:'#b9bdc6',laranja:'#ff7a3d'};
const MATS={madeira:0,mdf:1,acrilico:2,aluminio:3}, SHAPES={seta:0,placa:1,redonda:2,disco:3,quadrado:1,circulo:3,coracao:4,oval:4,livre:4};
/* height of each shape as a share of its width; an outline of the visitor's own brings its own */
const AR={seta:.304,placa:.304,redonda:.304,quadrado:1,circulo:1,disco:1}, SIGN={seta:1,placa:1,redonda:1};
const ownOf=p=>p.shape==='coracao'?Forma.heart():p.shape==='oval'?Forma.oval():p.shape==='livre'?p.own:null;
const dims=(p,w)=>{const o=ownOf(p);return [w,Math.round(w*(o?o.ar:AR[p.shape]||1))]};
const NOISE=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*ns(p);p=p*2.03+17.1;a*=.5;}return s;}`;
const VERT=`varying vec3 vP;varying vec3 vC;void main(){vP=position;vC=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FRAG=`precision highp float;
varying vec3 vP;varying vec3 vC;
uniform sampler2D uM,uV,uO;uniform vec2 uS;uniform int uShape,uMat,uPaint;uniform float uD,uBurn,uTool,uSpot;uniform vec3 uL;uniform vec2 uB;
${NOISE}
float sd(vec2 p){vec2 h=uS*.5;vec2 a=abs(p);
 if(uShape==4)return (.5-texture2D(uO,p/uS+.5).r)*3.4;
 if(uShape==3)return length(p)-h.x;
 if(uShape==0){float k=uS.y*.44;vec2 n=normalize(vec2(h.y,k));return max(max(a.y-h.y,-h.x-p.x),dot(vec2(p.x-h.x,a.y),n));}
 float r=uShape==2?uS.y*.2:uS.x==uS.y?3.:1.5;vec2 q=a-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec2 uvOf(vec2 p){return p/uS+.5;}
float dep(vec2 p){vec2 u=uvOf(p);return smoothstep(.36,.64,texture2D(uM,u).r)*smoothstep(.3,.62,texture2D(uV,u).r);}
vec3 wood(vec2 p,out float fib){
 vec2 q=vec2(p.x*.0042,p.y*.03);float w=fbm(q*1.4+3.7);float r=p.y*.075+w*7.5+ns(vec2(p.x*.003,9.))*2.;
 float g=fract(r);float ring=smoothstep(.0,.82,g)*(1.-smoothstep(.9,1.,g));
 fib=ns(vec2(p.x*.09,p.y*5.5))*.6+ns(vec2(p.x*.4,p.y*14.))*.4;
 vec3 c=mix(vec3(.72,.53,.35),vec3(.50,.315,.175),ring*.62);
 c*=.90+.18*fib;c*=.93+.14*fbm(p*.012);return c;}
void main(){
 float s=sd(vP.xy);if(s>0.)discard;
 vec3 rd=normalize(vP-vC),q=vP;float D=uD;
 if(D>0.&&rd.z<-.02){float st=D/26.;vec3 dl=rd*(st/-rd.z);float dz=0.;
  for(int i=0;i<26;i++){if(-dep(q.xy)*D>=q.z-.0001&&i>0)break;q+=dl;}
  vec3 a=q-dl,b=q;for(int i=0;i<5;i++){vec3 m=(a+b)*.5;if(-dep(m.xy)*D>=m.z)b=m;else a=m;}q=b;
  if(dep(vP.xy)<.02)q=vP;}
 vec2 p=q.xy;float cut=dep(p);float e=.35;
 float gx=dep(p+vec2(e,0.))-dep(p-vec2(e,0.)),gy=dep(p+vec2(0.,e))-dep(p-vec2(0.,e));
 vec3 n=normalize(vec3(vec2(gx,gy)*D/(2.*e),1.));
 float ch=smoothstep(-1.6,0.,s);if(ch>0.){vec2 g=vec2(sd(p+vec2(.2,0.))-sd(p-vec2(.2,0.)),sd(p+vec2(0.,.2))-sd(p-vec2(0.,.2)));n=normalize(n+vec3(normalize(g+1e-5)*ch*1.1,0.));}
 float fib=.5;vec3 c;float spec=.0,gl=8.;float wall=1.-n.z;
 if(uMat==0){c=wood(p,fib);float cf=cut*step(.01,D);n=normalize(n+vec3(0.,(fib-.5)*.22,0.));
   if(cf>0.){float tm=.5+.5*sin(length(vec2(fract(p.x/5.2)*5.2-2.6,p.y*.9))*3.2);c=mix(c,vec3(.66,.47,.30)*(.86+.18*fib)*(.94+.09*tm),cf*.88);}spec=.05;gl=14.;}
 else if(uMat==1){float f=h21(floor(p*3.))*.5+ns(p*1.7)*.5;c=vec3(.36,.225,.13)*(.88+.22*f);c=mix(c,vec3(.27,.155,.085)*(.85+.3*f),cut*step(.01,D));spec=.03;}
 else if(uMat==2){c=vec3(.012,.014,.018);c=mix(c,vec3(.36,.38,.40)*(.9+.2*ns(p*2.4)),cut*step(.01,D));spec=1.-cut;gl=90.;}
 else{float b=ns(vec2(p.x*.02,p.y*9.))*.5+ns(vec2(p.x*.06,p.y*31.))*.5;c=vec3(.46,.47,.49)*(.8+.4*b);n=normalize(n+vec3(0.,(b-.5)*.5,0.));c=mix(c,vec3(.24,.25,.27)*(.8+.4*sin(p.x*3.)*.2+.2),cut*step(.01,D));spec=.7;gl=22.;}
 if(uPaint>0&&cut>.5&&D>0.){c=uPaint==1?vec3(.80,.80,.78):vec3(.02,.022,.026);}
 if(uBurn>0.){float v=texture2D(uV,uvOf(p)).r;vec4 mk=texture2D(uM,uvOf(p));float b=max(cut,max(mk.g-mk.r,0.)*smoothstep(.3,.62,v));float halo=texture2D(uM,uvOf(p),3.).g*v;c=mix(c,c*vec3(.72,.60,.5),halo*.5);
   vec3 bc=uMat==2?vec3(.5):vec3(.055,.03,.018);c=mix(c,bc*(.8+.5*fib),b*.94);}
 float sh=1.;
 if(D>0.&&cut>.02){vec3 r=q;vec3 l=uL*((0.-q.z)/uL.z/14.);float o=0.;for(int i=1;i<14;i++){r+=l;o=max(o,(-dep(r.xy)*D-r.z)*1.6);}sh=1.-clamp(o,0.,1.)*.8;}
 float ao=1.;if(D>0.)ao=mix(1.,.62+.38*texture2D(uM,uvOf(p),4.5).r,cut);
 if(uTool>0.){vec2 dir=-normalize(uL.xy);vec2 v=p-uB;float t=clamp(dot(v,dir),0.,70.);float d=length(v-dir*t);float w=t<26.?3.2:15.;sh*=1.-uTool*.72*(1.-smoothstep(w,w+2.5+t*.09,d))*smoothstep(-2.,2.,t+2.);}
 float dif=max(dot(n,uL),0.)*sh;vec3 V=normalize(vC-q),H=normalize(V+uL);
 vec3 lit=c*(vec3(1.62,1.52,1.38)*dif+vec3(.40,.47,.58)*ao*(.72+.28*n.y));
 float fr=pow(1.-max(dot(n,V),0.),4.);
 vec3 R=reflect(-V,n);float box=smoothstep(.0,.35,R.y+.15)*smoothstep(1.1,.2,abs(R.x+.25));
 lit+=spec*(pow(max(dot(n,H),0.),gl)*vec3(1.,.96,.9)*sh*.8+(uMat==2?.10:.22)*box*vec3(.75,.88,1.)+fr*.12);
 if(uSpot>0.){float d=length(p-uB);lit+=uSpot*(vec3(.12,.2,1.)*(exp(-d*d*.012)*.9+exp(-d*.16)*.9)*(c*1.6+.06)+vec3(.55,.75,1.)*exp(-d*d*.9)*7.+vec3(1.,.35,.08)*exp(-abs(p.y-uB.y)*2.2)*cut*exp(-abs(p.x-uB.x)*.10)*1.1);}
 gl_FragColor=vec4(lit,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
function start(cv,opt){
 const small=matchMedia('(max-width:820px)').matches, R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'});
 R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;R.setClearColor(0,0);
 const sc=new T.Scene(),cam=new T.PerspectiveCamera(30,1,8,6000);
 const L=new T.Vector3(-.62,.58,-.53).normalize(),L2=new T.Vector3(-.80,.52,.36).normalize();
 { const e=new T.Scene();const q=(w,h,x,y,z,c,i)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);e.add(m)};
   e.background=new T.Color('#3a4450');q(9,7,-8,7,-5,'#fff3e0',6);q(3,12,9,4,5,'#ffffff',3.4);q(16,3,0,5,11,'#ffffff',1.5);q(4,12,-10,3,6,'#dfe8f2',1.3);q(40,40,0,-9,0,'#1a5aa8',.55);q(20,20,0,14,0,'#c9d3de',.7);
   const pm=new T.PMREMGenerator(R);sc.environment=pm.fromScene(e,.03).texture; }
 const key=new T.DirectionalLight('#fff0dc',3);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=5;key.shadow.bias=-.0006;key.shadow.normalBias=.6;
 const sC=key.shadow.camera;sC.near=100;sC.far=2200;sc.add(key,key.target);
 const floor=new T.Mesh(new T.PlaneGeometry(4000,4000),new T.ShadowMaterial({color:'#00132b',opacity:.5}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;sc.add(floor);
 const grid=new T.Mesh(new T.PlaneGeometry(3000,3000),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uR:{value:420}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 p;uniform float uR;float g(vec2 q,float s){vec2 a=abs(fract(q/s-.5)-.5)*s,w=fwidth(q);vec2 l=1.-smoothstep(w*.6,w*1.5,a);return max(l.x,l.y)*(1.-smoothstep(s*.12,s*.45,max(w.x,w.y)));}void main(){float f=1.-smoothstep(uR*.45,uR*1.5,length(p));gl_FragColor=vec4(1.,1.,1.,(g(p,10.)*.075*(1.-smoothstep(uR*.3,uR*.8,length(p)))+g(p,50.)*.12)*f);}'}));
 grid.rotation.x=-Math.PI/2;grid.position.y=.15;sc.add(grid);
 const steel=new T.MeshStandardMaterial({color:'#c9ced4',metalness:1,roughness:.24}),dark=new T.MeshStandardMaterial({color:'#1a1e24',metalness:.5,roughness:.42}),blk=new T.MeshStandardMaterial({color:'#14161a',metalness:.25,roughness:.55});
 const add=(g,geo,mat,x=0,y=0,z=0,sh=true)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=sh;g.add(m);return m};
 const cyl=(a,b,h,n=40)=>new T.CylinderGeometry(a,b,h,n);
 /* flat piece used by CNC and laser */
 const blank=(()=>{const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,2,2);return new T.CanvasTexture(c)})();
 const fieldOf=o=>{if(!o._t){o._t=new T.CanvasTexture(o.tex);o._t.generateMipmaps=false;o._t.minFilter=T.LinearFilter}return o._t};
 function flat(thick){
  const g=new T.Group(),mk=document.createElement('canvas'),vk=document.createElement('canvas'),mt=new T.CanvasTexture(mk),vt=new T.CanvasTexture(vk);
  mt.anisotropy=vt.anisotropy=8;vt.generateMipmaps=false;vt.minFilter=T.LinearFilter;
  const U={uM:{value:mt},uV:{value:vt},uO:{value:blank},uS:{value:new T.Vector2(460,140)},uShape:{value:0},uMat:{value:0},uPaint:{value:0},uD:{value:5},uBurn:{value:0},uTool:{value:0},uSpot:{value:0},uL:{value:new T.Vector3(L.x,-L.z,L.y).normalize()},uB:{value:new T.Vector2(0,0)}};
  const top=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({uniforms:U,vertexShader:VERT,fragmentShader:FRAG}));
  const side=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:'#a57d52',roughness:.8}));side.castShadow=true;
  const o=new T.Group();o.rotation.x=-Math.PI/2;o.position.y=thick;top.position.z=.02;o.add(top,side);g.add(o);
  return {g,o,top,side,U,mk,vk,mt,vt,thick,w:0,h:0,path:null,s:0};
 }
 function outline(sh,w,h,own){const s=new T.Shape(),x=w/2,y=h/2;
  if(own){own.poly.forEach(([a,b],i)=>i?s.lineTo(a*w,b*w):s.moveTo(a*w,b*w));s.closePath();return s}
  if(sh==='disco'||sh==='circulo'){s.absarc(0,0,x,0,Math.PI*2);return s}
  if(sh==='seta'){const k=h*.44;s.moveTo(-x,-y);s.lineTo(x-k,-y);s.lineTo(x,0);s.lineTo(x-k,y);s.lineTo(-x,y);s.closePath();return s}
  const r=sh==='redonda'?h*.2:sh==='quadrado'?3:1.5;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);return s}
 const SIDE={madeira:['#d9b184',.8,0],mdf:['#7f5a3c',.9,0],acrilico:['#07080a',.15,0],aluminio:['#c3c7cc',.3,1]};
 function shapeOf(f,sh,w,h,mat,own){
  f.top.geometry.dispose();f.top.geometry=new T.PlaneGeometry(w,h);f.side.geometry.dispose();f.own=own||null;f.shape=sh;f.U.uO.value=own?fieldOf(own):blank;
  const e=new T.ExtrudeGeometry(outline(sh,w,h,own),{depth:f.thick,bevelEnabled:false,curveSegments:48});e.translate(0,0,-f.thick);f.side.geometry=e;
  const m=SIDE[mat];f.side.material.color.set(m[0]);f.side.material.roughness=m[1];f.side.material.metalness=m[2];
  f.U.uS.value.set(w,h);f.U.uShape.value=SHAPES[sh];f.U.uMat.value=MATS[mat];f.w=w;f.h=h;
  const W=small?1024:2048,H=Math.round(W*h/w);if(f.mk.width!==W||f.mk.height!==H){f.mk.width=W;f.mk.height=H;f.mt.dispose()}
  const V=512,VH=Math.round(V*h/w);if(f.vk.width!==V||f.vk.height!==VH){f.vk.width=V;f.vk.height=VH;f.vt.dispose()}
 }
 function lines(t){t=t.trim();const w=t.split(/\s+/);if(w.length<2)return[[t]];const o=[[t]];for(let i=1;i<w.length;i++)o.push([w.slice(0,i).join(' '),w.slice(i).join(' ')]);return o}
 function setText(c,t,cx,cy,bw,bh,maxOne){let best=null;c.textAlign='center';c.textBaseline='alphabetic';
  for(const ls of lines(t)){c.font=`700 100px ${FONT}`;const w=Math.max(...ls.map(l=>c.measureText(l).width),1);const lh=ls.length===1?maxOne:.94;let z=Math.min(bw/w*100,bh/(ls.length===1?.74:1.72)*1,bh*lh);if(!best||z>best.z*1.04)best={z,ls}}
  if(!best)return;c.font=`700 ${best.z}px ${FONT}`;const n=best.ls.length,g=best.z*.98,b0=cy+best.z*.355-(n-1)*g/2;best.ls.forEach((l,i)=>c.fillText(l,cx,b0+i*g));}
 /* A picture in tones, for the laser: into the mask's green channel alone, where the shader burns it by degree. */
 function green(art){if(!art._g){const g=document.createElement('canvas');g.width=art.canvas.width;g.height=art.canvas.height;const x=g.getContext('2d');x.drawImage(art.canvas,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#0f0';x.fillRect(0,0,g.width,g.height);art._g=g}return art._g}
 /* The same picture for the router, which cannot shade: slanted lines 2.4 mm apart, wider where the picture is darker. */
 function hatch(c,art,dx,dy,dw,dh,k){const W=Math.max(2,Math.round(dw)),H=Math.max(2,Math.round(dh)),t=document.createElement('canvas');t.width=W;t.height=H;
  const x=t.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.drawImage(art.canvas,0,0,W,H);
  const im=x.getImageData(0,0,W,H),d=im.data,P=Math.max(7,k*2.4),per=P*Math.SQRT2;
  for(let yy=0,i=0;yy<H;yy++)for(let xx=0;xx<W;xx++,i+=4){const tone=d[i+3]/255,half=tone<.1?0:tone*.46,far=Math.abs(((xx+yy)/per)%1-.5);
   d[i]=d[i+1]=d[i+2]=255;d[i+3]=half?Math.round(Math.max(0,Math.min(1,(half-far)*P/1.4+.5))*255):0}
  x.putImageData(im,0,0);c.drawImage(t,Math.round(dx),Math.round(dy));return[Math.round(dx),Math.round(dy),W,H]}
 /* what goes on the piece: words, a drawing, or both, inside a box (centre, width, height in mask pixels).
    how.burn says the laser is at work; how.k is mask pixels per millimetre. */
 function design(c,cx,cy,bw,bh,txt,art,maxOne,how){const has=!!(txt&&txt.trim());
  if(!art){setText(c,has?txt:' ',cx,cy,bw,bh,maxOne);return}
  const ia=art.w/art.h,put=(x,y,w,h)=>{const s=Math.min(w/art.w,h/art.h),dw=art.w*s,dh=art.h*s,dx=x+(w-dw)/2,dy=y+(h-dh)/2;c.imageSmoothingQuality='high';
   if(!art.tone)c.drawImage(art.canvas,dx,dy,dw,dh);
   else if(how&&how.burn){c.save();c.globalCompositeOperation='lighter';c.drawImage(green(art),dx,dy,dw,dh);c.restore()}
   else{const z=hatch(c,art,dx,dy,dw,dh,how?how.k:4);if(how&&how.f)how.f.hz=z}};
  if(!has){put(cx-bw/2,cy-bh/2,bw,bh);return}
  if(bw/bh>1.9){const aw=Math.min(bh*ia,bw*.42),gap=bh*.14,tw=bw-aw-gap;put(cx-bw/2,cy-bh/2,aw,bh);setText(c,txt,cx-bw/2+aw+gap+tw/2,cy,tw,bh,maxOne);return}
  const th=bh*.27,gap=bh*.07;put(cx-bw/2,cy-bh/2,bw,bh-th-gap);setText(c,txt,cx,cy+bh/2-th/2,bw,th,1);}
 /* room for the design, as shares of the piece: found inside a custom outline, fixed for the presets */
 const roomOf=f=>f.own?f.own.box:f.shape==='circulo'||f.shape==='disco'?{x:0,y:0,w:.66,h:.6}:{x:0,y:0,w:.8,h:.78};
 /* how far the piece reaches to either side at height y: the laser only fires over the material */
 function span(f,y){if(f.own){const R=f.own.rows,i=Math.max(0,Math.min(R.length-1,Math.floor((.5-y/f.h)*R.length))),r=R[i]||R.find(Boolean)||[-.5,.5];return[r[0]*f.w,r[1]*f.w]}
  if(f.shape==='circulo'||f.shape==='disco'){const hw=Math.sqrt(Math.max(0,f.w*f.w/4-y*y));return[-hw,hw]}return[-f.w/2,f.w/2]}
 function mask(f,draw){f.hz=null;const c=f.mk.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,f.mk.width,f.mk.height);c.fillStyle=c.strokeStyle='#fff';draw(c,f.mk.width,f.mk.height,f.mk.width/f.w);f.mt.needsUpdate=true;}
 function route(f){ /* order the letters left to right and pocket each one */
  const W=360,H=Math.max(8,Math.round(W*f.h/f.w)),k=document.createElement('canvas');k.width=W;k.height=H;const c=k.getContext('2d',{willReadFrequently:true});c.drawImage(f.mk,0,0,W,H);
  const z=f.hz?f.hz.map(v=>v*W/f.mk.width):null,inz=i=>z&&i%W>=z[0]-1&&i%W<=z[0]+z[2]+1&&(i/W|0)>=z[1]-1&&(i/W|0)<=z[1]+z[3]+1;   // where a picture was hatched: not pocketed stroke by stroke
  const d=c.getImageData(0,0,W,H).data,lab=new Int16Array(W*H),cs=[];const on=i=>d[i*4]>110&&!inz(i);
  for(let i=0;i<W*H;i++)if(on(i)&&!lab[i]){const n=cs.length+1,st=[i],r={n,x0:W,x1:0,y0:H,y1:0,a:0};lab[i]=n;while(st.length){const j=st.pop(),x=j%W,y=j/W|0;r.a++;r.x0=Math.min(r.x0,x);r.x1=Math.max(r.x1,x);r.y0=Math.min(r.y0,y);r.y1=Math.max(r.y1,y);for(const m of[x>0?j-1:-1,x<W-1?j+1:-1,j-W,j+W])if(m>=0&&m<W*H&&on(m)&&!lab[m]){lab[m]=n;st.push(m)}}cs.push(r)}
  const mm=f.w/W,P=[],big=cs.filter(r=>r.a>5);
  if(big.length>260){ /* a design in hundreds of pieces (a scan, a stipple): passes across the whole of it, not a pocket for each speck */
   const x0=Math.min(...big.map(r=>r.x0)),x1=Math.max(...big.map(r=>r.x1)),y0=Math.min(...big.map(r=>r.y0)),y1=Math.max(...big.map(r=>r.y1));let fw=true;
   for(let y=y0;y<=y1;y+=5){P.push([fw?x0:x1,y,P.length?1:0],[fw?x1:x0,y,1]);fw=!fw}}
  else big.sort((a,b)=>(a.x0+a.y0*.35)-(b.x0+b.y0*.35)).forEach(r=>{let up=true,first=true;for(let x=r.x0+1;x<=r.x1;x+=2){const run=[];let s=-1;for(let y=0;y<=H;y++){const v=y<H&&lab[y*W+x]===r.n;if(v&&s<0)s=y;if(!v&&s>=0){run.push([s,y-1]);s=-1}}if(!up)run.reverse();run.forEach(u=>{const a=up?u[0]:u[1],b=up?u[1]:u[0];P.push([x,a,first?0:1],[x,b,1]);first=false});up=!up}});
  if(z){ /* along the hatching: slanted passes across the picture, one for every second line */
   const X0=z[0],Y0=z[1],X1=z[0]+z[2],Y1=z[1]+z[3],step=Math.max(4,Math.max(7,f.mk.width/f.w*2.4)*Math.SQRT2*W/f.mk.width*2);let fw=true,first=true;
   for(let s=X0+Y0+step/2;s<X1+Y1;s+=step){const ax=Math.max(X0,s-Y1),bx=Math.min(X1,s-Y0);if(bx-ax<1)continue;const A=[ax,s-ax],B=[bx,s-bx],p=fw?A:B,q=fw?B:A;P.push([p[0],p[1],first?0:1],[q[0],q[1],1]);first=false;fw=!fw}}
  let s=0,q=null;f.path=P.map(p=>{const x=(p[0]+.5)*mm-f.w/2,y=f.h/2-(p[1]+.5)*mm;if(q)s+=Math.hypot(x-q.x,y-q.y)*(p[2]?1:.45);return q={x,y,s,c:p[2]}});f.len=s;f.s=-1;}
 function clear(f,full){const c=f.vk.getContext('2d');c.fillStyle=full?'#fff':'#000';c.fillRect(0,0,f.vk.width,f.vk.height);f.vt.needsUpdate=true;f.s=full?1e9:-1;f.i=0;}
 function carveTo(f,s,rad){ const P=f.path;if(!P||!P.length)return null;if(s<f.s)clear(f,false);const c=f.vk.getContext('2d'),k=f.vk.width/f.w;c.strokeStyle='#fff';c.lineWidth=rad*2*k;c.lineCap=c.lineJoin='round';let i=f.i||0,p=P[i],pos={x:p.x,y:p.y,c:1};const X=x=>(x+f.w/2)*k,Y=y=>(f.h/2-y)*k;
  c.beginPath();c.moveTo(X(f.px??p.x),Y(f.py??p.y));while(i<P.length-1&&P[i+1].s<=s){i++;P[i].c?c.lineTo(X(P[i].x),Y(P[i].y)):c.moveTo(X(P[i].x),Y(P[i].y));}
  const a=P[i],b=P[Math.min(i+1,P.length-1)],t=b.s>a.s?Math.min(1,(s-a.s)/(b.s-a.s)):0;pos={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,c:b.c,t};if(b.c)c.lineTo(X(pos.x),Y(pos.y));c.stroke();f.px=pos.x;f.py=pos.y;f.i=i;f.s=s;f.vt.needsUpdate=true;return pos;}
 /* CNC */
 const cnc=flat(18);sc.add(cnc.g);
 const tool=new T.Group();cnc.g.add(tool);const bit=new T.Group();tool.add(bit);
 { const s=new T.Shape(),N=44;for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,r=1.5+1.55*Math.pow(Math.abs(Math.cos(a)),1.5)*(Math.sin(a*2)>0?1:.86);const x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y)}
   const g=new T.ExtrudeGeometry(s,{depth:24,steps:60,bevelEnabled:false});const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),a=z*.33,x=p.getX(i),y=p.getY(i);p.setXYZ(i,x*Math.cos(a)-y*Math.sin(a),z,x*Math.sin(a)+y*Math.cos(a))}g.computeVertexNormals();add(bit,g,steel);
   add(bit,cyl(3,3,20),steel,0,33);add(bit,cyl(9,7,7),steel,0,44);add(bit,cyl(16,16,15,6),steel,0,55);add(bit,cyl(15.4,16.4,3,48),steel,0,64);
   add(tool,cyl(25,22,16,60),dark,0,75);add(tool,cyl(38,38,150,72),new T.MeshStandardMaterial({color:'#dfe3e7',metalness:.9,roughness:.34}),0,158);add(tool,cyl(38.6,38.6,5,72),blk,0,92); }
 const NC=small?90:190,chips=new T.InstancedMesh(new T.BoxGeometry(2.1,.35,.9),new T.MeshStandardMaterial({color:'#fff',roughness:.85}),NC),cp=[];chips.castShadow=true;chips.frustumCulled=false;cnc.g.add(chips);
 for(let i=0;i<NC;i++)cp.push({p:new T.Vector3(0,-50,0),v:new T.Vector3(),r:new T.Euler(),w:new T.Vector3(),s:1,on:false});let ci=0;const M4=new T.Matrix4(),Q=new T.Quaternion(),V3=new T.Vector3();
 const CHIP={madeira:'#dcb98c',mdf:'#8a6242',acrilico:'#c9ccd0',aluminio:'#e6e9ec'};
 function spit(x,z,n){for(let k=0;k<n;k++){const c=cp[ci=(ci+1)%NC],a=Math.random()*6.28,v=30+Math.random()*130;c.on=true;c.p.set(x+Math.cos(a)*4,19,z+Math.sin(a)*4);c.v.set(Math.cos(a)*v,60+Math.random()*150,Math.sin(a)*v);c.r.set(a,a*2,a*3);c.w.set(Math.random()*14-7,Math.random()*14-7,Math.random()*14-7);c.s=.45+Math.random()*1.15}}
 function moveChips(dt){for(let i=0;i<NC;i++){const c=cp[i];if(c.on){c.v.y-=620*dt;c.p.addScaledVector(c.v,dt);c.r.x+=c.w.x*dt;c.r.y+=c.w.y*dt;c.r.z+=c.w.z*dt;const on=Math.abs(c.p.x)<cnc.w/2-cnc.h*.2&&Math.abs(c.p.z)<cnc.h/2,y=on?18.4:.4;if(c.p.y<y&&c.v.y<0){c.p.y=y;if(c.v.y<-90){c.v.multiplyScalar(.28);c.v.y*=-1}else{c.on=false;c.r.x=c.r.z=0}}}
   M4.compose(c.p,Q.setFromEuler(c.r),V3.setScalar(c.s));chips.setMatrixAt(i,M4)}chips.instanceMatrix.needsUpdate=true}
 /* laser */
 const las=flat(6);sc.add(las.g);const head=new T.Group();las.g.add(head);
 { const fin=new T.MeshStandardMaterial({color:'#23272e',metalness:.55,roughness:.4});add(head,new T.BoxGeometry(30,78,30),blk,0,39);for(let i=-4;i<=4;i++){add(head,new T.BoxGeometry(1.7,70,34),fin,i*3.4,40);add(head,new T.BoxGeometry(34,70,1.7),fin,0,40,i*3.4)}add(head,new T.BoxGeometry(35,8,35),new T.MeshStandardMaterial({color:'#c9241d',roughness:.45}),0,81);add(head,cyl(8,5,9),dark,0,-4); }
 const beam=new T.Mesh(cyl(.7,.4,30,12),new T.MeshBasicMaterial({color:'#7aa8ff',transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false}));las.g.add(beam);
 const soft=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.35,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
 const spr=(c,o,b)=>new T.Sprite(new T.SpriteMaterial({map:soft,color:c,transparent:true,opacity:o,depthWrite:false,blending:b?T.AdditiveBlending:T.NormalBlending}));
 const glow=spr('#3d6bff',.9,true);glow.scale.setScalar(26);las.g.add(glow);const smoke=[];for(let i=0;i<12;i++){const s=spr('#e8f0fb',0,false);s.userData.a=i/12;las.g.add(s);smoke.push(s)}
 const bl=new T.PointLight('#3355ff',0,260,1.2);las.g.add(bl);
 /* 3D print */
 const prt=new T.Group();sc.add(prt);add(prt,new T.BoxGeometry(236,4,236),new T.MeshStandardMaterial({color:'#191c21',roughness:.82,metalness:.2}),0,2).receiveShadow=true;
 const pU={uT:{value:1},uF:{value:0}},pm=new T.MeshStandardMaterial({color:PLA.branco,roughness:.5,side:T.DoubleSide});
 pm.onBeforeCompile=s=>{s.uniforms.uT=pU.uT;s.uniforms.uF=pU.uF;s.vertexShader='attribute float aT;attribute vec3 aN;uniform float uF;varying float vT;\n'+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(mix(normal,aN,uF));').replace('#include <begin_vertex>','#include <begin_vertex>\nvT=aT;');s.fragmentShader='varying float vT;uniform float uT;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','if(vT>uT)discard;')};
 const vase=new T.Mesh(new T.BufferGeometry(),pm);vase.position.y=4;vase.castShadow=vase.receiveShadow=true;prt.add(vase);
 vase.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});vase.customDepthMaterial.onBeforeCompile=pm.onBeforeCompile;
 const noz=new T.Group();prt.add(noz);{const br=new T.MeshStandardMaterial({color:'#d9a441',metalness:1,roughness:.28});add(noz,cyl(5,1,6,32),br,0,3);add(noz,cyl(6,6,5,6),br,0,8.5);add(noz,new T.BoxGeometry(24,13,18),new T.MeshStandardMaterial({color:'#2f6fc4',roughness:.6}),4,17.5);add(noz,cyl(4,4,10),steel,0,28);for(let i=0;i<7;i++)add(noz,cyl(12,12,1.6,40),steel,0,33+i*3.6);add(noz,new T.BoxGeometry(34,34,12),blk,0,45,-19);add(noz,new T.BoxGeometry(46,60,34),blk,0,90,-6)}
 let vp={h:170,tw:.6,lb:6};const LH=1.7;let RG=1;
 const rad=(z,a)=>{const t=z/vp.h,b=40*(.80+.36*Math.sin(Math.PI*Math.pow(t,.82)*.98+.10));return b*(1+.085*Math.cos(vp.lb*a+vp.tw*Math.PI*2*t*1.0))};
 function buildVase(){const n=Math.round(vp.h/LH),sg=small?120:210,rows=n*3+1,v=(sg+1)*rows,P=new Float32Array(v*3),AN=new Float32Array(v*3),A=new Float32Array(v),I=[];let k=0;
  for(let r=0;r<rows;r++){const ly=Math.min(n-1,r/3|0),f=r===rows-1?1:(r%3)/3,o=(r%3===0?-.42:.34)*RG;for(let s=0;s<=sg;s++){const a=s/sg*Math.PI*2,z=(ly+f)*LH,q=rad(z,a)+o;P[k*3]=Math.cos(a)*q;P[k*3+1]=z;P[k*3+2]=Math.sin(a)*q;{const h=.01,ra=(rad(z,a+h)-rad(z,a-h))/(2*h),rz=(rad(Math.min(z+1,vp.h),a)-rad(Math.max(z-1,0),a))/2,rr=q-o,ca=Math.cos(a),sa=Math.sin(a);let x=rr*ca+ra*sa,y=-rz*rr,w=rr*sa-ra*ca;const m=Math.hypot(x,y,w)||1;AN[k*3]=x/m;AN[k*3+1]=y/m;AN[k*3+2]=w/m}A[k]=(ly+s/sg)/n;k++}}
  for(let r=0;r<rows-1;r++)for(let s=0;s<sg;s++){const a=r*(sg+1)+s,b=a+sg+1;I.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('aT',new T.BufferAttribute(A,1));g.setAttribute('aN',new T.BufferAttribute(AN,3));g.setIndex(I);g.computeVertexNormals();
  const N=g.attributes.normal;for(let r=0;r<rows;r++){const a=r*(sg+1),b=a+sg,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}
  vase.geometry.dispose();vase.geometry=g;vase.userData.n=n;}
 /* the visitor's own mesh, shown at real size */
 const fil=new T.Group();sc.add(fil);const filMat=new T.MeshStandardMaterial({color:'#ecebe6',roughness:.6,side:T.DoubleSide});let filBox=[100,60,100];
 function setMesh(pos,up){const old=fil.children[0];if(old){fil.remove(old);old.geometry.dispose()}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));if(up!=='y')g.rotateX(-Math.PI/2);g.computeVertexNormals();g.computeBoundingBox();
  const b=g.boundingBox;g.translate(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);filBox=[b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z];
  const m=new T.Mesh(g,filMat);m.castShadow=m.receiveShadow=true;fil.add(m)}
 /* steel ruler: real scale, whatever the piece */
 const ruler=new T.Group();sc.add(ruler);{const c=document.createElement('canvas');c.width=2048;c.height=174;const x=c.getContext('2d');x.fillStyle='#d6dade';x.fillRect(0,0,2048,174);for(let i=0;i<60;i++){x.fillStyle=`rgba(${i%2?255:120},${i%2?255:130},${i%2?255:140},.10)`;x.fillRect(0,Math.random()*174,2048,1+Math.random()*3)}x.fillStyle='#10161d';const k=2048/300;for(let i=1;i<300;i++){const h=i%10===0?64:i%5===0?46:30;x.fillRect(i*k-.9,0,1.8,h)}x.font='500 52px "National Park",sans-serif';x.textAlign='center';for(let i=1;i<30;i++)x.fillText(i,i*10*k,122);x.textAlign='left';x.font='500 30px "National Park",sans-serif';x.fillText('cm',10,152);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.MeshStandardMaterial({map:t,metalness:.55,roughness:.38});const e=new T.MeshStandardMaterial({color:'#aab0b7',metalness:.9,roughness:.3});const b=new T.Mesh(new T.BoxGeometry(300,1.2,25.4),[e,e,m,e,e,e]);b.castShadow=true;b.position.set(150,.8,12.7);ruler.add(b);const t2=t.clone();t2.repeat.set(.5,1);const g2=new T.Mesh(new T.BoxGeometry(150,1.2,25.4),[e,e,new T.MeshStandardMaterial({map:t2,metalness:.55,roughness:.38}),e,e,e]);g2.castShadow=true;g2.position.set(75,.8,12.7);ruler.add(g2);ruler.userData={b,g2}}
 /* state */
 const J={proc:'cnc',t:.36,play:true,dur:11},O={az:0,taz:0},st={q:1,slow:0,ruler:true,W:0,H:0,l:0,r:0,up:0,nx:.18,ny:.02,fit:.85,vfit:.56,dirty:3,live:true,last:0,cam:0};
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function piece(proc,p){
  if(proc==='cnc'){const [w,h]=dims(p,p.w),sign=SIGN[p.shape];shapeOf(cnc,p.shape,w,h,p.mat,ownOf(p));cnc.U.uPaint.value={nenhuma:0,branco:1,preto:2}[p.paint];cnc.U.uD.value=5.5;chips.material.color.set(CHIP[p.mat]);
   mask(cnc,(c,W,H,k)=>{const s=p.shape==='seta';if(!sign){const b=roomOf(cnc);design(c,W*(.5+b.x),H*(.5+b.y),W*b.w,H*b.h,p.txt,p.art,.6,{k,f:cnc});return}
     const right=s?h*.66:h*.2,left=h*.24;design(c,(left+(w-right))/2*k,H/2,(w-right-left)*k,H*.66,p.txt,p.art,.80,{k,f:cnc});
     if(s){const x=(w-h*.44-2)*k,tip=(w-h*.115)*k,g=h*.052*k,a=h*.115*k,r=h*.012*k;c.lineJoin='round';c.lineWidth=r*2;[[1],[-1]].forEach(([d])=>{c.beginPath();c.moveTo(x+r,H/2-d*g-d*r);c.lineTo(tip-r*3,H/2-d*g-d*r);c.lineTo(x+r,H/2-d*(H/2-a)+d*r);c.closePath();c.fill();c.stroke()})}});
   route(cnc);if(st.cncFull)clear(cnc,true);else cnc.s=-1;st.box=[w,h];}
  if(proc==='laser'){const sh=p.shape||'circulo',[w,hh]=dims({...p,shape:sh},p.d),round=sh==='circulo';shapeOf(las,sh,w,hh,p.mat,ownOf({...p,shape:sh}));las.U.uBurn.value=1;las.U.uD.value=0;
   mask(las,(c,W,H,k)=>{if(round){c.lineWidth=1.1*k;c.beginPath();c.arc(W/2,H/2,W/2-4.5*k,0,7);c.stroke();c.lineWidth=.5*k;c.beginPath();c.arc(W/2,H/2,W/2-7*k,0,7);c.stroke()}
     if(round&&!p.art){setText(c,p.txt||' ',W/2,H/2,W*.68,H*.5,.5);return}const b=roomOf(las);design(c,W*(.5+b.x),H*(.5+b.y),W*b.w,H*b.h,p.txt,p.art,.5,{burn:true,k})});las.s=st.lasFull?1e9:-1;clear(las,!!st.lasFull);}
  if(proc==='print'){vp={h:p.h,tw:p.tw,lb:p.lb};pm.color.set(PLA[p.col]);buildVase()}
  if(proc==='mesh')setMesh(p.pos,p.up);
  st.dirty=3;}
 const ease=x=>x<0?0:x>1?1:x*x*(3-2*x),tgt=new T.Vector3(),dir=new T.Vector3(),cur={d:0,t:new T.Vector3(),e:0,a:0};
 function view(k,focus,full,reach,el0,el1,az0,az1,near){ /* k: 0 close-up, 1 whole piece */
  const free=Math.max(.42,(st.W-st.l-st.r)/st.W),hf=Math.tan(cam.fov*Math.PI/360)*cam.aspect,vf=Math.tan(cam.fov*Math.PI/360);
  const dFull=Math.max(reach[0]/2/(hf*free*st.fit),reach[1]/2/(vf*st.vfit)),d=Math.exp(Math.log(near)*(1-k)+Math.log(dFull)*k);
  tgt.lerpVectors(focus,full,k);const e=(el0+(el1-el0)*k)*Math.PI/180,a=(az0+(az1-az0)*k)*Math.PI/180+O.az;
  dir.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e));cam.position.copy(tgt).addScaledVector(dir,d);cam.lookAt(tgt);const near1=1-k;cam.setViewOffset(st.W,st.H,(st.r-st.l)/2-near1*st.W*st.nx,-st.up-near1*st.H*st.ny,st.W,st.H);cam.updateProjectionMatrix();
  grid.material.uniforms.uR.value=Math.max(320,reach[0]*1.1);sC.left=-reach[0]*.75;sC.right=reach[0]*.75;sC.top=reach[0]*.6;sC.bottom=-reach[0]*.6;sC.updateProjectionMatrix();key.position.copy(full).addScaledVector(J.proc==='print'?L2:L,900);key.target.position.copy(full);}
 const F=new T.Vector3(),C=new T.Vector3();
 function frame(dt,now){
  const p=J.proc,t=Math.min(1,J.t),fin=ease((t-.965)/.035+0),k=Math.max(st.kmin||0,ease((t-.50)/.44));cnc.g.visible=p==='cnc';las.g.visible=p==='laser';prt.visible=p==='print';fil.visible=p==='mesh';ruler.visible=st.ruler;ruler.userData.g2.visible=p==='laser';ruler.userData.b.visible=p!=='laser';
  O.az+=(O.taz-O.az)*Math.min(1,dt*7);
  if(p==='cnc'){const s=Math.min(1,t/.96),pos=st.cncFull&&t>=1?null:carveTo(cnc,s*cnc.len,Math.max(3.4,cnc.w*.0125));const q=pos||{x:cnc.w/2,y:0,c:1};
   const lift=t>=1?400:fin*260+(q.c?0:Math.sin(Math.PI*Math.min(1,q.t||0))*9);tool.position.set(q.x,18-5.4+lift,-q.y);tool.visible=lift<395;bit.rotation.y-=dt*38;cnc.U.uB.value.set(q.x,q.y);cnc.U.uTool.value=tool.visible?Math.max(0,1-lift/60):0;
   if(J.play&&t<.96&&q.c)spit(q.x,-q.y,small?1:2);moveChips(Math.min(dt,.033));
   ruler.position.set(-cnc.w/2,0,cnc.h/2+13);ruler.rotation.set(0,0,0);F.set(q.x,14,-q.y+cnc.h*.05);C.set(0,0,13);view(k,F,C,[cnc.w,cnc.h+42],31,57,-24,-5,cnc.w*.62+70);}
  if(p==='laser'){const N=26,s=Math.min(1,t/.96)*N,row=Math.min(N-1,s|0),f=s-row,y=las.h/2-(row+.5)*las.h/N,sp=span(las,y),x=sp[0]+(row%2?1-f:f)*(sp[1]-sp[0]);
   if(!st.lasFull||t<1){const c=las.vk.getContext('2d'),kx=las.vk.width/las.w,Yp=(las.h/2-y)*kx,rh=las.h/N*kx;if(s<las.s)clear(las,false);c.fillStyle='#fff';c.fillRect(0,0,las.vk.width,Yp-rh/2);const X=(x+las.w/2)*kx;row%2?c.fillRect(X,Yp-rh/2,las.vk.width-X,rh+1):c.fillRect(0,Yp-rh/2,X,rh+1);if(t>=.96){c.fillRect(0,0,las.vk.width,las.vk.height)}las.vt.needsUpdate=true;las.s=s}
   const act=t<.96?1:0,lift=t>=1?400:fin*220,fl=.86+.14*Math.sin(now*.05);head.visible=lift<395;head.position.set(x,40+lift,-y);beam.visible=glow.visible=!!act;beam.position.set(x,21,-y);glow.position.set(x,7.5,-y);las.U.uSpot.value=act*fl;las.U.uB.value.set(x,y);las.U.uTool.value=0;bl.intensity=act*900*fl;bl.position.set(x,14,-y);
   smoke.forEach(m=>{const u=m.userData;u.a+=dt*.55;if(u.a>1||u.x===undefined){u.a%=1;u.x=x;u.z=-y;u.d=Math.random()-.5}m.visible=act||u.a<1;m.position.set(u.x+u.d*30*u.a+u.a*u.a*26,8+u.a*62,u.z-u.a*10);m.scale.setScalar(5+u.a*34);m.material.opacity=act*.16*(1-u.a)*Math.min(1,u.a*6)});
   ruler.position.set(-75,0,las.h/2+13);ruler.rotation.set(0,0,0);F.set(x*.12,8,-y*.45);C.set(0,0,15);view(k,F,C,[Math.max(las.w*1.5,170),las.h+44],24,56,-22,-8,las.w*2.55);}
  if(p==='print'){const s=Math.min(1,t/.96),n=vase.userData.n,n0=n*.66,l=Math.min(n-1e-4,s<.62?n0+s/.62*8.4:n0+8.4+(n-n0-8.4)*Math.pow((s-.62)/.38,1.5)),ly=Math.floor(l),a=(l-ly)*Math.PI*2,z=(ly+1)*LH;pU.uT.value=t>=1?2:l/n;const q=rad(ly*LH,a),lift=t>=1?400:fin*180;noz.visible=lift<395;noz.position.set(Math.cos(a)*q,4+z+lift,Math.sin(a)*q);
   ruler.rotation.order='YXZ';ruler.position.set(76,4,8);ruler.rotation.set(Math.PI/2,-.12,0);ruler.rotateY(Math.PI/2);F.set(0,4+z-16,0);C.set(-26*k,vp.h*.47,0);pU.uF.value=k*.85;view(k,F,C,[250,vp.h+110],17,20,20,14,250);}
  if(p==='mesh'){const w=filBox[0],h=filBox[1],d=filBox[2];ruler.rotation.set(0,0,0);ruler.position.set(-Math.min(150,w/2),0,d/2+14);C.set(0,h*.42,d*.12);view(1,C,C,[Math.max(w,d*.8,60)*1.3,(h+d*.55)*1.15+26],32,32,-26,-26,300);}
  R.render(sc,cam);
 }
 function size(){const r=cv.getBoundingClientRect(),w=Math.max(2,Math.round(r.width)),h=Math.max(2,Math.round(r.height));const f=opt.frame?opt.frame(w,h):{};st.l=f.l||0;st.r=f.r||0;st.up=f.up||0;st.nx=f.nx??.18;st.ny=f.ny??.02;st.fit=f.fit||.85;st.vfit=f.vfit||.56;st.kmin=f.kmin||0;R.setPixelRatio(Math.min(devicePixelRatio||1,small?1.75:2)*st.q);if(w!==st.W||h!==st.H){st.W=w;st.H=h;R.setSize(w,h,false)}cam.aspect=w/h;st.dirty=3}
 function loop(now){requestAnimationFrame(loop);const dt=Math.min(.05,(now-(st.last||now))/1000);st.last=now;if(!st.live||document.hidden||api.hold)return;
  if(J.play){J.t+=dt/J.dur;if(J.t>=1){J.t=1;J.play=false;st[J.proc==='cnc'?'cncFull':J.proc==='laser'?'lasFull':'prtFull']=true;if(J.proc==='cnc')clear(cnc,true);if(J.proc==='laser')clear(las,true);st.dirty=40;api.done&&api.done(J.proc)}else st.dirty=2}
  if(Math.abs(O.az-O.taz)>.0005)st.dirty=2;if(cp.some(c=>c.on)&&J.proc==='cnc')st.dirty=Math.max(st.dirty,2);if(st.dirty>0){st.dirty--;frame(dt,now);if(J.play){st.slow=dt>.036?st.slow+1:Math.max(0,st.slow-.5);if(st.slow>24&&st.q>.5){st.q-=.25;st.slow=0;size()}}}}
 let dx=null;cv.addEventListener('pointerdown',e=>{dx={x:e.clientX,a:O.taz};cv.setPointerCapture&&cv.setPointerCapture(e.pointerId)});cv.addEventListener('pointermove',e=>{if(dx){O.taz=Math.max(-.9,Math.min(.9,dx.a-(e.clientX-dx.x)*.0052));}});['pointerup','pointercancel'].forEach(n=>cv.addEventListener(n,()=>dx=null));
 new ResizeObserver(size).observe(cv);new IntersectionObserver(e=>{st.live=e[0].isIntersecting;st.dirty=3}).observe(cv);
 const api={piece,size,PLA,
  go(proc,t){J.proc=proc;const f={cnc:'cncFull',laser:'lasFull',print:'prtFull'}[proc];if(t===undefined){J.t=1;J.play=false;st[f]=true;if(proc==='cnc')clear(cnc,true);if(proc==='laser')clear(las,true)}else{J.t=t;st[f]=false;if(proc==='cnc'){cnc.s=-1;cnc.i=0;cnc.px=cnc.py=undefined;clear(cnc,false)}if(proc==='laser')clear(las,false);J.play=!reduce.matches}O.taz=0;st.dirty=3},
  finish(){J.t=1;J.play=false;st.cncFull=st.lasFull=true;clear(cnc,true);clear(las,true);st.dirty=3},
  ruler(v){st.ruler=v;st.dirty=3},turn(d){O.taz=Math.max(-.9,Math.min(.9,O.taz+d))},get job(){return J},
  at(){const h=J.proc==='cnc'?[cnc.w*.30,18,cnc.h*.5]:[las.w*.36,6,las.h*.36];V3.set(h[0],h[1],h[2]).project(cam);return{x:(V3.x+1)/2*st.W,y:(1-V3.y)/2*st.H}},
  snap(){const v=ruler.visible;frame(0,0);const c=document.createElement('canvas');c.width=640;c.height=400;const x=c.getContext('2d');x.fillStyle='#0f69cf';x.fillRect(0,0,640,400);const q=R.getPixelRatio(),w=(st.W-st.l-st.r)*q,h=Math.min(cv.height,w*.625);x.drawImage(cv,st.l*q,Math.max(0,Math.min(cv.height-h,cv.height*.5+st.up*q-h/2)),w,h,0,0,640,400);return c.toDataURL('image/jpeg',.85)},
  still(t,az){J.t=t;J.play=false;if(az!==undefined)O.az=O.taz=az;for(let i=0;i<60&&J.proc==='cnc'&&t<1;i++){J.play=true;frame(.03,i*30)}J.play=false;frame(.001,1000)},
  _:{pm,L,key,ridge:v=>RG=v,buildVase,cam,sc,R,st,frame,cnc,las,prt,ruler,floor,grid,tool,O,tgt}};
 size();requestAnimationFrame(loop);return api;
}
window.Bancada={start,dims,SIGN};
})();
