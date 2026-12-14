/* GFL Teamchef 3D – Grafikstufen Mittel und Hoch.
   Die Grafikpakete liegen auf einem externen Host und werden einmalig in den Browser-Cache installiert.
   Die Simulation bleibt unverändert (teamchef.js); hier wird nur gezeichnet. */
(function(){'use strict';
const LOKAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const BASIS=window.TC3D_BASIS||(LOKAL?'http://localhost:8769/melbourne/v1/':'https://bimischi.github.io/gfl-grafikpakete/melbourne/v1/');   // Pakete liegen extern (GitHub Pages), die Website bleibt klein
const CACHE='gfl-tc-melbourne-v1';
let THREE=null;

/* ---------- Pakete ---------- */
function skript(src){return new Promise((ok,err)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>err(new Error('Skript fehlt: '+src));document.head.appendChild(s);});}
async function liste(stufe){const r=await fetch(BASIS+'manifest_'+stufe+'.json?t='+Date.now(),{cache:'no-cache'});if(!r.ok)throw new Error('Paketliste nicht erreichbar');return r.json();}
async function status(stufe){
  if(!BASIS)return {s:'aus'};if(!window.caches)return {s:'kein-cache'};
  try{const c=await caches.open(CACHE),m=await c.match(BASIS+'manifest_'+stufe+'.json');
    if(!m){let mb=0;try{mb=(await liste(stufe)).bytes/1e6;}catch(e){return {s:'offline'};}return {s:'fehlt',mb};}
    let j=await m.json(),neu=0;try{const on=await liste(stufe);if(JSON.stringify(on.dateien)!==JSON.stringify(j.dateien)){   // neue Paketversion?
      const alt={};for(const [f,,h] of j.dateien)alt[f]=h;neu=on.dateien.some(([f,,h])=>!h||alt[f]!==h)?1:0;j=on;}}catch(e){}
    for(const [f] of j.dateien)if(!(await c.match(BASIS+f)))return {s:'fehlt',mb:j.bytes/1e6,neu:1};
    if(neu)return {s:'fehlt',mb:j.bytes/1e6,neu:1};
    return {s:'da',mb:j.bytes/1e6};}catch(e){return {s:'fehler',e:String(e)};}}
async function installieren(stufe,cb){
  const c=await caches.open(CACHE),m=await liste(stufe);let fertig=0,alt={};
  for(const st of ['m','h']){const r=await c.match(BASIS+'manifest_'+st+'.json');if(r)for(const [f,,h] of (await r.json()).dateien)alt[f]=h;}   // geänderte Dateien neu laden
  for(const [f,b,h] of m.dateien){const u=BASIS+f;if(!(await c.match(u))||(h&&alt[f]!==h)){const r=await fetch(u+(h?'?h='+h:''),{cache:'no-cache'});if(!r.ok)throw new Error('Download fehlgeschlagen: '+f);await c.put(u,r);}
    fertig+=b;cb&&cb(fertig/m.bytes,m.bytes);}
  await c.put(BASIS+'manifest_'+stufe+'.json',new Response(JSON.stringify(m),{headers:{'Content-Type':'application/json'}}));return true;}
async function entfernen(){if(window.caches)await caches.delete(CACHE);}
async function hol(f){if(window.caches){const c=await caches.open(CACHE),r=await c.match(BASIS+f);if(r)return r;}const r=await fetch(BASIS+f);if(!r.ok)throw new Error('Datei fehlt: '+f);
  if(window.caches&&/autos\/extra\//.test(f))try{(await caches.open(CACHE)).put(BASIS+f,r.clone());}catch(e){}   // weitere Autos erst bei Bedarf laden und dann behalten
  return r;}
// Automodelle: die Grundausstattung steht im Paket, alle weiteren Autos liegen in autos/extra und kommen erst, wenn sie im Rennen oder in der Garage gebraucht werden
const KERN=new Set(['f1','gt3_p','gt3_a','gt3_m','gt4_p','gt4_m']),LADT={};
const autoPfad=k=>'../../autos/'+(KERN.has(k)?'v1/':'extra/')+k+'.bin';
// Nachladbare Modelle in autos/extra (andere Schlüssel nutzen gleich das Ersatzmodell der Klasse, ohne 404)
const EXTRA=new Set(['f2','f3','f4','gt3_bmw','gt3_f296','gt3_hur','gt3_mus','gt3_vet','gt4_bmw','hy_9x8','hy_r18u','lmp2','lmp3','sc','sc_sls']);
function modellLaden(k){if(LADT[k])return LADT[k];if(!KERN.has(k)&&!EXTRA.has(k))return LADT[k]=Promise.resolve();
  LADT[k]=geo(autoPfad(k)).then(t=>{const bx=t.find(x=>x.box);(S.modelle=S.modelle||{})[k]={teile:t.filter(x=>x.g),box:bx.box};
    for(const [c,g] of S.autos)if(c.K&&c.K.mk===k){S.sc&&S.sc.remove(g);S.autos.delete(c);const b=S.blobs&&S.blobs.get(c);if(b){S.sc.remove(b);S.blobs.delete(c);}}   // mit dem echten Modell neu aufbauen
    if(S.scG&&/^sc/.test(k)){S.sc&&S.sc.remove(S.scG);S.scG=null;}
  }).catch(()=>{LADT[k]=Promise.resolve();});return LADT[k];}
async function bild(f,flip){const b=await (await hol(f)).blob();return createImageBitmap(b,flip?{imageOrientation:'flipY'}:{});}
async function tex(f,o){o=o||{};const t=new THREE.Texture(await bild(f,o.flip!==false));t.flipY=false;t.wrapS=t.wrapT=o.clamp?THREE.ClampToEdgeWrapping:THREE.RepeatWrapping;
  if(o.srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,S.r.capabilities.getMaxAnisotropy());if(o.rep)t.repeat.set(o.rep[0],o.rep[1]);t.needsUpdate=true;return t;}
async function geo(f){const buf=await (await hol(f)).arrayBuffer(),dv=new DataView(buf),jl=dv.getUint32(4,true);
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,jl))),o=8+jl;
  return meta.meshes.map(m=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(buf,o+m.p,m.n*3),3));
    if(m.nrm!=null)g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(buf,o+m.nrm,m.n*3),3,true));
    if(m.uv!=null)g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(buf,o+m.uv,m.n*2),2));
    if(m.c!=null){const c4=new Uint8Array(buf,o+m.c,m.n*4);
      if(m.mat==='korridor')g.setAttribute('typ',new THREE.BufferAttribute(c4,4,true));
      else{const c3=new Uint8Array(m.n*3);for(let k=0;k<m.n;k++){c3[k*3]=c4[k*4];c3[k*3+1]=c4[k*4+1];c3[k*3+2]=c4[k*4+2];}g.setAttribute('color',new THREE.BufferAttribute(c3,3,true));}}
    const I=m.i[2]===16?new Uint16Array(buf,o+m.i[0],m.i[1]):new Uint32Array(buf,o+m.i[0],m.i[1]);g.setIndex(new THREE.BufferAttribute(I,1));
    if(m.mat!=='korridor'&&m.nrm==null)g.computeVertexNormals();return {m,g};}).concat(meta.box?[{box:meta.box}]:[]);}

/* ---------- Szene ---------- */
const S={on:false,stufe:null,r:null,sc:null,cam:null,cv:null,autos:new Map(),T:null,Z:null};
const BODEN_GLSL_V=`attribute vec4 typ;varying vec2 vUv;varying vec4 vTyp;varying vec3 vW;
#include <fog_pars_vertex>
void main(){vUv=uv;vTyp=typ;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const BODEN_GLSL_F=`uniform sampler2D tBoden,tGras,tAsph,tKies,tRasen,tPit,tBeton,tL0,tL1,tL2,tL3,tLichtF,tRL;uniform vec4 uBase,uK0,uK1,uK2,uK3,uKachF;uniform float uLicht,uLEN,uHW;
uniform vec3 uSun,uSunCol,uHemi,uKerbA,uKerbB;uniform vec4 uDet;uniform vec2 uDet2;varying vec2 vUv;varying vec4 vTyp;varying vec3 vW;
#include <fog_pars_fragment>
vec3 T(sampler2D t,vec2 uv){return sRGBToLinear(texture2D(t,uv)).rgb;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rausch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){vec2 w=vW.xz;
  vec3 boden=T(tBoden,(w+1408.)/2816.);boden=mix(vec3(dot(boden,vec3(.2126,.7152,.0722))),boden,.72)*.92;
  vec3 gd=T(tGras,w/4.);float dg=dot(gd,vec3(.2126,.7152,.0722))/uDet.x;
  vec3 gras=boden*mix(1.,dg,.7)*(.9+.2*rausch(w/9.));
  vec3 alb=gras;
#ifdef KORRIDOR
  float A=vTyp.r,K=vTyp.g,Rr=vTyp.b,G=vTyp.a,Gr=clamp(1.-A-K-Rr-G,0.,1.);
  float mak=.88+.24*rausch(w/23.)+.06*rausch(w/3.1);
  vec3 asph=vec3(.95,.97,1.)*dot(T(tAsph,w/7.),vec3(.2126,.7152,.0722))/uDet.y*.075*mak;
  float rl=texture2D(tRL,vec2(vUv.x/uLEN,.5)).r*16.-8.,d=vUv.y-rl,rub=exp(-d*d/1.25);
  asph*=1.-.32*rub;
  float a=abs(vUv.y),fw=max(fwidth(a),.01);
  float lin=smoothstep(uHW-.36-fw,uHW-.36+fw,a)*(1.-smoothstep(uHW-.1-fw,uHW-.1+fw,a));
  asph=mix(asph,vec3(.62),lin);
  float st=step(.5,fract(vUv.x/1.8));vec3 kerb=mix(uKerbA,uKerbB,st)*(.8+.4*T(tAsph,w/2.).r/uDet.y*.08);
  vec3 rasen=T(tRasen,w/2.)/uDet.w*.055;
  vec3 kies=T(tKies,w/3.5)/uDet.z*.32;
  alb=asph*A+kerb*K+rasen*Rr+kies*G+gras*Gr;
#endif
#ifdef PIT
  alb=vec3(.96,.97,1.)*dot(T(tAsph,w/6.),vec3(.2126,.7152,.0722))/uDet.y*.12*(.9+.2*rausch(w/17.));
#endif
#ifdef BETON
  alb=T(tBeton,w/4.)/uDet2.y*.32;
#endif
  vec3 L;
  // Licht aus bis zu 2 x 2 Kacheln um das Teil (Streckenteile ragen über Kachelgrenzen), außerhalb die grobe Gesamtkarte
  if(uLicht>.5){vec2 g=(w-uBase.xy)/uBase.z;
    vec4 c0=texture2D(tL0,(w-uK0.xy)/uK0.z),c1=texture2D(tL1,(w-uK1.xy)/uK1.z),c2=texture2D(tL2,(w-uK2.xy)/uK2.z),c3=texture2D(tL3,(w-uK3.xy)/uK3.z),cf=texture2D(tLichtF,(w-uKachF.xy)/uKachF.z);
    vec4 c=(g.x<0.||g.y<0.||g.x>=2.||g.y>=2.)?cf:g.y<1.?(g.x<1.?c0:c1):(g.x<1.?c2:c3);
    L=sRGBToLinear(c).rgb*1.15;}
  else{L=uHemi+uSunCol*max(uSun.y,0.);}
  gl_FragColor=vec4(alb*L,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
}`;
function bodenMat(def,u){const m=new THREE.ShaderMaterial({defines:def,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{}]),vertexShader:BODEN_GLSL_V,fragmentShader:BODEN_GLSL_F,fog:true,side:THREE.DoubleSide});
  m.extensions={derivatives:true};Object.assign(m.uniforms,u);return m;}

async function starten(stufe,ctx,cb){
  if(!BASIS)throw new Error('Kein Paket-Host eingerichtet');
  await ladeThree();
  const hoch=stufe==='h',sub=hoch?'h':'m';S.stufe=stufe;S.ctx=ctx;
  cb&&cb('Szene wird aufgebaut …');
  if(!S.cv){S.cv=document.createElement('canvas');S.cv.id='cv3';S.cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;display:block';
    const cv=document.getElementById('cv');cv.parentNode.insertBefore(S.cv,cv);}
  if(S.r){S.on=false;S.r.dispose();S.r.forceContextLoss();S.cv.remove();S.cv=null;S.autos.clear();}
  if(!S.cv){S.cv=document.createElement('canvas');S.cv.id='cv3';S.cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;display:block';
    const cv=document.getElementById('cv');cv.parentNode.insertBefore(S.cv,cv);}
  S.r=new THREE.WebGLRenderer({canvas:S.cv,antialias:true,powerPreference:'high-performance'});
  S.r.setPixelRatio(Math.min(hoch?2:1.25,window.devicePixelRatio||1));S.r.setSize(innerWidth,innerHeight,false);
  S.r.outputEncoding=THREE.sRGBEncoding;S.r.toneMapping=THREE.ACESFilmicToneMapping;S.r.toneMappingExposure=hoch?1.05:1.0;
  S.r.shadowMap.enabled=true;S.r.shadowMap.type=THREE.PCFSoftShadowMap;   // Autoschatten jetzt in beiden Stufen
  const sc=S.sc=new THREE.Scene();S.cam=new THREE.PerspectiveCamera(32,innerWidth/innerHeight,1,8000);
  const Z=S.Z=await (await hol('geo/szene.json')).json();
  // Himmel (Verlauf) als Hintergrund und Umgebungslicht
  const hc=document.createElement('canvas');hc.width=512;hc.height=256;const hx=hc.getContext('2d'),gr=hx.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#4f86c6');gr.addColorStop(.42,'#9cc0e6');gr.addColorStop(.5,'#d9e6ef');gr.addColorStop(.52,'#8d9a80');gr.addColorStop(1,'#4b5a3c');hx.fillStyle=gr;hx.fillRect(0,0,512,256);
  for(let k=0;k<26;k++){const x=Math.random()*512,y=20+Math.random()*90,r=12+Math.random()*30;hx.fillStyle='rgba(255,255,255,'+(.1+Math.random()*.2)+')';hx.beginPath();hx.ellipse(x,y,r*2.2,r*.6,0,0,7);hx.fill();}
  const ht=new THREE.CanvasTexture(hc);ht.mapping=THREE.EquirectangularReflectionMapping;ht.encoding=THREE.sRGBEncoding;sc.background=ht;
  const pm=new THREE.PMREMGenerator(S.r);sc.environment=pm.fromEquirectangular(ht).texture;pm.dispose();
  sc.fog=new THREE.Fog(0xc9d8e4,800,6000);
  const sun=new THREE.Vector3().fromArray(Z.sonne).normalize();S.sun=sun;
  // Licht nach echtem Wetter: Sonne kräftig bei klarem Himmel, weicher und mehr Himmelslicht bei Wolken
  const wx=window.TCC&&TCC.wetter?TCC.wetter():null,wol=Math.max(0,Math.min(1,(wx&&isFinite(wx.cl)?wx.cl:30)/100));S.wol=wol;
  const hemi=new THREE.HemisphereLight(0xc4d8f0,0x5b6a45,.36+.24*wol);sc.add(hemi);
  const dl=S.dl=new THREE.DirectionalLight(new THREE.Color(0xfff1dc).lerp(new THREE.Color(0xe8eef5),wol),1.3-.5*wol);dl.position.copy(sun).multiplyScalar(400);sc.add(dl);sc.add(dl.target);
  dl.castShadow=true;dl.shadow.mapSize.set(hoch?4096:2048,hoch?4096:2048);dl.shadow.bias=-.0004;dl.shadow.normalBias=.03;
  // Texturen
  const T_={};const tl=[['boden','boden_farbe',1],['gras','gras_farbe',1],['asph','asphalt_farbe',1],['kies','kies_farbe',1],['rasen','kunstrasen_farbe',1],['pit','boxengasse_farbe',1],['beton','beton_farbe',1]];
  let n=0;for(const [k,f,lin] of tl){T_[k]=await tex('tex/'+sub+'/'+f+'.webp',{flip:false});cb&&cb('Texturen '+(++n)+' / '+tl.length);}
  T_.boden.wrapS=T_.boden.wrapT=THREE.ClampToEdgeWrapping;
  // Ideallinie als 1D-Textur (Gummiabrieb)
  const RL=ctx.RL,N=RL.length,rl=new Uint8Array(N*4);for(let i=0;i<N;i++){const v=Math.round(Math.max(0,Math.min(1,(RL[i]+8)/16))*255);rl[i*4]=v;rl[i*4+3]=255;}
  const tRL=new THREE.DataTexture(rl,N,1,THREE.RGBAFormat);tRL.magFilter=tRL.minFilter=THREE.LinearFilter;tRL.wrapS=THREE.RepeatWrapping;tRL.needsUpdate=true;
  const lin3=h=>{const c=new THREE.Color(h);c.convertSRGBToLinear();return new THREE.Vector3(c.r,c.g,c.b);};
  const U0={tBoden:{value:T_.boden},tGras:{value:T_.gras},tAsph:{value:T_.asph},tKies:{value:T_.kies},tRasen:{value:T_.rasen},tPit:{value:T_.pit},tBeton:{value:T_.beton},tRL:{value:tRL},
    uLEN:{value:Z.laenge},uHW:{value:ctx.HW},uSun:{value:sun},uSunCol:{value:new THREE.Vector3(1.0,.95,.87)},uHemi:{value:new THREE.Vector3(.36,.38,.40)},
    uKerbA:{value:lin3('#1f8a3b')},uKerbB:{value:lin3('#f2c614')},uDet:{value:new THREE.Vector4(Z.detail.gras,Z.detail.asphalt,Z.detail.kies,Z.detail.kunstrasen)},uDet2:{value:new THREE.Vector2(Z.detail.boxengasse,Z.detail.beton)}};
  const licht=Z.licht,lichtTex=new Map();
  async function lichtFuer(k){if(!licht)return null;const key=k?k.join('_'):'fern';if(lichtTex.has(key))return lichtTex.get(key);
    let t=null;try{t=await tex('licht/'+sub+'/'+(k?'t_'+key:'fern')+'.webp',{flip:false,clamp:true});}catch(e){t=null;}lichtTex.set(key,t);return t;}
  const hatHoch=new Set(Z.licht_kacheln.map(k=>k.join('_')));
  const fern=await lichtFuer(null);
  function uniforms(k){const u={};for(const key in U0)u[key]=U0[key];const kk=k&&hatHoch.has(k.join('_'));
    return {u,kk};}
  const KF=new THREE.Vector4(Z.x0,Z.x0,Z.kachel*Z.raster,0);
  async function kachel(kx,kz){const k=[kx,kz];if(hatHoch.has(k.join('_'))){const t=await lichtFuer(k);if(t)return [t,new THREE.Vector4(Z.x0+kx*Z.kachel,Z.x0+kz*Z.kachel,Z.kachel,0)];}return [fern,KF];}
  // k: Basiskachel (links oben der 2 x 2), aus der Teile-Hülle berechnet
  async function matFuer(def,k,bb){const {u}=uniforms(k);if(bb)k=[Math.floor((bb.min.x-Z.x0)/Z.kachel),Math.floor((bb.min.z-Z.x0)/Z.kachel)];
    const L={};if(licht&&k){for(let n=0;n<4;n++){const [t,kk]=await kachel(k[0]+(n&1),k[1]+(n>>1));L['tL'+n]={value:t};L['uK'+n]={value:kk};}}
    else for(let n=0;n<4;n++){L['tL'+n]={value:fern};L['uK'+n]={value:KF};}
    const an=!!(licht&&fern);
    return bodenMat(def,Object.assign({},u,L,{uBase:{value:new THREE.Vector4(Z.x0+(k?k[0]:0)*Z.kachel,Z.x0+(k?k[1]:0)*Z.kachel,Z.kachel,0)},tLichtF:{value:fern},uKachF:{value:KF},uLicht:{value:an?1:0}}));}
  // Boden: 11 x 11 Kacheln
  cb&&cb('Boden …');
  for(let ix=0;ix<Z.raster;ix++)for(let iy=0;iy<Z.raster;iy++){const g=new THREE.PlaneGeometry(Z.kachel,Z.kachel);g.rotateX(-Math.PI/2);
    const m=new THREE.Mesh(g,await matFuer({},[ix,iy]));m.position.set(Z.x0+(ix+.5)*Z.kachel,-.15,Z.x0+(iy+.5)*Z.kachel);m.renderOrder=-2;sc.add(m);}
  // Korridor, Boxengasse, Vorplatz
  cb&&cb('Strecke …');
  for(const {m,g} of await geo('geo/korridor.bin')){const def=m.mat==='korridor'?{KORRIDOR:1}:m.mat==='boxengasse'?{PIT:1}:{BETON:1};
    g.computeBoundingBox();sc.add(new THREE.Mesh(g,await matFuer(def,m.kachel,g.boundingBox)));}
  // Objekte
  cb&&cb('Mauern, Tribünen, Gebäude …');
  const t2=async(f,rep,o)=>tex('tex/'+sub+'/'+f+'.webp',Object.assign({srgb:true,rep},o||{}));
  const zaunC=document.createElement('canvas');zaunC.width=zaunC.height=64;const zx=zaunC.getContext('2d');zx.strokeStyle='#fff';zx.lineWidth=5;
  zx.beginPath();zx.moveTo(0,0);zx.lineTo(64,64);zx.moveTo(64,0);zx.lineTo(0,64);zx.stroke();const zaunT=new THREE.CanvasTexture(zaunC);zaunT.wrapS=zaunT.wrapT=THREE.RepeatWrapping;zaunT.repeat.set(1/.14,1/.14);
  const beton=await t2('beton_farbe',[.5,.5]);
  const fassade=await t2('boxfassade',[1/30,1/9.5]);
  const s0=(Z.laenge-420+118-4-15);fassade.offset.x=-s0/30;
  const MAT={
    beton:new THREE.MeshStandardMaterial({map:beton,color:0xe6e4df,roughness:.92}),
    bande:new THREE.MeshStandardMaterial({map:await t2('bande',[1/12,1/.85]),roughness:.6}),
    zaun:new THREE.MeshStandardMaterial({color:0x8a8d90,alphaMap:zaunT,transparent:true,opacity:.7,metalness:.6,roughness:.5,depthWrite:false}),
    pfosten:new THREE.MeshStandardMaterial({color:0x6f7377,metalness:.7,roughness:.45}),
    stahl:new THREE.MeshStandardMaterial({color:0x9aa0a6,metalness:.7,roughness:.4}),
    reifen:new THREE.MeshStandardMaterial({map:await t2('reifen',[1/6.5,1/1.2]),roughness:.95}),
    schild:new THREE.MeshStandardMaterial({map:await t2('schilder',[1,1],{clamp:true}),roughness:.6}),
    zuschauer_v:new THREE.MeshStandardMaterial({map:await t2('zuschauer_v',[1/12,1/.48]),roughness:.9}),
    zuschauer_h:new THREE.MeshStandardMaterial({map:await t2('zuschauer_h',[1/12,1/.9]),roughness:.9}),
    trib_beton:new THREE.MeshStandardMaterial({map:beton,color:0xcfccc6,roughness:.9}),
    dach:new THREE.MeshStandardMaterial({color:0xe8ebee,metalness:.35,roughness:.45}),
    boxfassade:new THREE.MeshStandardMaterial({map:fassade,roughness:.7}),
    boxbau:new THREE.MeshStandardMaterial({map:beton,color:0xdfe1e4,roughness:.85}),
    glas:new THREE.MeshStandardMaterial({color:0x9fc3d6,transparent:true,opacity:.45,metalness:.3,roughness:.08}),
    gebaeude:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85})};
  for(const k in MAT){MAT[k].side=THREE.DoubleSide;}
  for(const {m,g} of await geo('geo/objekte.bin')){const mesh=new THREE.Mesh(g,MAT[m.mat]||MAT.beton);if(m.mat==='zaun')mesh.renderOrder=2;sc.add(mesh);}
  // See
  for(const ring of Z.see){const sh=new THREE.Shape(ring.map(p=>new THREE.Vector2(p[0],-p[1])));const g=new THREE.ShapeGeometry(sh);g.rotateX(-Math.PI/2);
    const w=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x10302f,roughness:.12,metalness:0,envMapIntensity:.45}));w.position.y=-.06;sc.add(w);S.see=w;}
  // Bäume: Baumkarten aus Blender (Poly Haven, CC0): zwei gekreuzte Seitenansichten + Draufsicht, als Instanzen
  cb&&cb('Bäume …');
  {const atlas=await t2('baeume',[1,1],{clamp:true,flip:false});
    const ART=[{h:5.007,s:5.608,u:0},{h:3.39,s:4.709,u:.5}];
    const mat=new THREE.MeshLambertMaterial({map:atlas,alphaTest:.42});   // einseitig, Karten liegen doppelt (beidseitig würde die Normale umdrehen)mat.color.setRGB(1.85,1.9,1.7);   // Karten sind im Kronen-Inneren dunkel
    const dmat=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:atlas,alphaTest:.42});
    const B=Z.baeume,o=new THREE.Object3D(),col=new THREE.Color();
    ART.forEach((A,k)=>{const P=[],U=[],I=[],q=(pts,u0,v0,beide)=>{const b=P.length/3;for(const [x,y,z,u,v] of pts){P.push(x,y,z);U.push(u0+u*.5,v0+v*.5);}I.push(b,b+1,b+2,b,b+2,b+3);if(beide)I.push(b,b+2,b+1,b,b+3,b+2);};
      const hs=A.s/2,hc=A.h*.62;
      q([[-hs,0,0,0,1],[hs,0,0,1,1],[hs,A.s,0,1,0],[-hs,A.s,0,0,0]],0,A.u,1);                  // Seite 1 (beide Seiten)
      q([[0,0,-hs,0,1],[0,0,hs,1,1],[0,A.s,hs,1,0],[0,A.s,-hs,0,0]],0,A.u,1);                  // Seite 2
      q([[-hs,hc,hs,0,1],[hs,hc,hs,1,1],[hs,hc,-hs,1,0],[-hs,hc,-hs,0,0]],.5,0);              // Draufsicht (Baum 1), zeigt nach oben
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(P.map((_,n)=>n%3===1?1:0),3));g.setIndex(I);   // Normalen nach oben: Licht wie der Boden
      const sel=B.filter(b=>(b[4]===1?1:0)===k),im=new THREE.InstancedMesh(g,mat,sel.length);im.customDepthMaterial=dmat;
      sel.forEach((b,n)=>{o.position.set(b[0],0,b[1]);o.rotation.set(0,b[3],0);o.scale.setScalar(b[2]*(k?11.5:13)/A.h);o.updateMatrix();im.setMatrixAt(n,o.matrix);
        const f=.86+((n*29)%9)/50;col.setRGB(f*(.95+((n*37)%5)/60),f,f*(.9+((n*13)%7)/60));im.setColorAt(n,col);});
      im.castShadow=hoch&&!Z.licht;sc.add(im);});}
  // Schattenfänger für Autos (beide Stufen, bei Wolken blasser)
  {const g=new THREE.PlaneGeometry(4000,4000);g.rotateX(-Math.PI/2);const sm=new THREE.Mesh(g,new THREE.ShadowMaterial({opacity:.46*(1-.55*wol)}));sm.position.y=.035;sm.receiveShadow=true;sm.renderOrder=3;sc.add(sm);}
  cb&&cb('Autos …');S.modelle={};
  for(const k of ['f1','gt3_p','gt3_a','gt3_m','gt4_p','gt4_m']){try{const t=await geo('../../autos/v1/'+k+'.bin'),bx=t.find(x=>x.box);S.modelle[k]={teile:t.filter(x=>x.g),box:bx.box};LADT[k]=Promise.resolve();}catch(e){}}
  fxInit();postInit();S.scG=null;
  S.on=true;S.autos.clear();window.addEventListener('resize',groesse);groesse();
  cb&&cb('fertig');return true;}
function groesse(){if(!S.r)return;S.r.setSize(innerWidth,innerHeight,false);S.cam.aspect=innerWidth/innerHeight;S.cam.updateProjectionMatrix();}
function aus(){S.on=false;if(S.cv)S.cv.style.display='none';}
function an(){if(S.r){S.on=true;S.cv.style.display='block';}}
function gebaut(st){return !!S.r&&S.stufe===st;}

/* ---------- Autos: Modelle aus dem Paket, Lack mit Farbschema ---------- */
// Muster: 0 einfarbig, 1 Mittelstreifen, 2 Front, 3 Heck, 4 Verlauf, 5 zweifarbig unten, 6 Pfeil, 7 Seitenlinie
const MUSTER=['Einfarbig','Mittelstreifen','Front','Heck','Verlauf','Unten','Pfeil','Seitenlinie'];
function lackMat(){const m=new THREE.MeshStandardMaterial({metalness:.45,roughness:.28,envMapIntensity:1.1,side:THREE.DoubleSide});
  m.userData.u={uA:{value:new THREE.Color()},uB:{value:new THREE.Color()},uC:{value:new THREE.Color()},uMu:{value:0},uAk:{value:0},uMv:{value:0},uBox:{value:new THREE.Vector3(2.8,1,1)}};
  m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,m.userData.u);
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLoc;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLoc=position;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vLoc;uniform vec3 uA,uB,uC,uBox;uniform float uMu,uAk,uMv;
float musterD(vec3 q){float x=q.x/uBox.x,y=q.y/uBox.y,z=abs(q.z)/uBox.z;int m=int(uMu+.5);
  if(m==1)return .13-z;if(m==2)return x+y*.35-.32;if(m==3)return -x-y*.25-.38;if(m==5)return .36-y+x*.05;
  if(m==6)return x-1.9*z-.05;if(m==7)return .035-abs(y-.5+x*.06);return -1.;}`)
    .replace('vec4 diffuseColor = vec4( diffuse, opacity );',`vec3 lk=uA;int mm=int(uMu+.5);
  if(mm==4)lk=mix(uA,uB,smoothstep(-.7,.7,vLoc.x/uBox.x-uMv*.12));else if(mm>0){float d=musterD(vLoc)+uMv*.045,w=fwidth(d)*.7;lk=mix(uA,uB,smoothstep(-w,w,d));
    if(uAk>.5)lk=mix(lk,uC,1.-smoothstep(.022-w,.022+w,abs(d)));}
  vec4 diffuseColor=vec4(lk,opacity);`);};
  m.customProgramCacheKey=()=>'gfl-lack';m.extensions={derivatives:true};return m;}
let MATS=null;
function autoMats(){if(MATS)return MATS;const T_=THREE;MATS={
  carbon:new T_.MeshStandardMaterial({color:0x0d0e10,metalness:.25,roughness:.5,envMapIntensity:.55}),
  reifen:new T_.MeshStandardMaterial({color:0x0a0a0a,metalness:0,roughness:.95,envMapIntensity:.35}),
  felge:new T_.MeshStandardMaterial({color:0x2b2d31,metalness:.75,roughness:.32}),
  helm:new T_.MeshStandardMaterial({color:0xf2f2f2,metalness:.2,roughness:.3}),
  glas:new T_.MeshStandardMaterial({color:0x0c1420,metalness:.6,roughness:.1}),
  licht_v:new T_.MeshStandardMaterial({color:0xdde6ee,metalness:.3,roughness:.15,emissive:0x8a949e,emissiveIntensity:.5})};for(const k in MATS)MATS[k].side=T_.DoubleSide;return MATS;}
function farben(c){const t=c.team;return {a:t.col,b:t.c2||'#111111',c:t.c3||'#f2f2f2',mu:t.mu==null?0:t.mu,ak:t.ak?1:0,mv:t.mv|0};}
function lackSetzen(m,f,dnf){const u=m.userData.u;u.uA.value.set(dnf?'#4a4a4a':f.a);u.uB.value.set(dnf?'#3a3a3a':f.b);u.uC.value.set(f.c);u.uMu.value=dnf?0:f.mu;u.uAk.value=dnf?0:f.ak;u.uMv.value=f.mv||0;}
// Lack (matt, glänzend, metallic) und Felgenfarbe je Team
const LACK=[[.08,.62],[.45,.28],[.85,.17]];
function finish(g,t){const l=g.userData.lack,q=LACK[t.gl==null?1:t.gl|0]||LACK[1];l.metalness=q[0];l.roughness=q[1];
  const fe=t.fe==='team'?t.col:t.fe;(g.userData.felgen||[]).forEach(me=>{if(fe){if(!g.userData.fm)g.userData.fm=new THREE.MeshStandardMaterial({metalness:.75,roughness:.3,side:THREE.DoubleSide});g.userData.fm.color.set(fe);me.material=g.userData.fm;}else me.material=autoMats().felge;});}
function teil(g,mat,x,y,z){const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);m.castShadow=true;return m;}
// GT-Fahrzeuge je Team (ohne Markennamen): p, a, m – siehe Fahrzeugwahl in teamchef.js
function modell(c){const Mo=Object.assign({},GM,S.modelle||{}),k=c.K.mk;
  if(k){if(Mo[k])return Mo[k];if(!LADT[k])modellLaden(k);}   // fehlt noch: nachladen, bis dahin ein Ersatzmodell der Klasse
  if(c.K.k==='sc')return Mo.sc_sls||Mo.sc||null;if(c.K.k==='f')return Mo.f1;const kl=(c.cls||c.K.n)==='GT4'?'gt4_':'gt3_',fz=['p','a','m'];
  for(let i=0;i<3;i++){const m=Mo[kl+fz[((c.team.fz|0)+i)%3]];if(m)return m;}return null;}
function auto(c){const T_=THREE,M=autoMats(),lack=lackMat(),g=new T_.Group(),mod=modell(c);
  const brems=new T_.MeshStandardMaterial({color:0x3a0000,emissive:0xff1010,emissiveIntensity:0,side:T_.DoubleSide});g.userData.bb=0;
  if(mod){let hl=false;for(const {m,g:geo_} of mod.teile){const hk=m.mat==='licht_h';hl=hl||hk;
      const me=new T_.Mesh(geo_,m.mat==='lack'?lack:hk?brems:M[m.mat]||M.carbon);me.castShadow=!/^licht/.test(m.mat);g.add(me);if(m.mat==='felge')(g.userData.felgen=g.userData.felgen||[]).push(me);}   // Seiten: siehe autoMats (beidseitig, dünne Flügel)
    const b=mod.box;g.userData.L=b[1][0]-b[0][0];g.userData.W=b[1][2]-b[0][2];lack.userData.u.uBox.value.set(b[1][0],Math.min(b[1][1],1.32),b[1][2]);
    if(hl)g.userData.bb=.35;else g.add(teil(new T_.BoxGeometry(.06,.11,.16),brems,b[0][0]+.27,.52,0));}
  else{const B=(l,h,w)=>new T_.BoxGeometry(l,h,w);lack.userData.u.uBox.value.set(2.3,1.35,1);
    g.add(teil(B(4.5,.62,1.95),lack,0,.5,0));g.add(teil(B(2.0,.5,1.62),M.glas,-.35,1.05,0));g.add(teil(B(1.9,.06,1.5),lack,-.35,1.32,0));
    g.add(teil(B(.12,.16,1.4),brems,-2.27,.62,0));
    if(c.cls==='GT3'){g.add(teil(B(.35,.05,1.9),M.carbon,-2.05,1.3,0));g.add(teil(B(.3,.4,.04),M.carbon,-2.05,1.1,.6));g.add(teil(B(.3,.4,.04),M.carbon,-2.05,1.1,-.6));}
    for(const [x,z] of [[1.45,.84],[1.45,-.84],[-1.42,.84],[-1.42,-.84]]){const cg=new T_.CylinderGeometry(.34,.34,.3,18);cg.rotateX(Math.PI/2);g.add(teil(cg,M.reifen,x,.34,z));}
    g.userData.L=4.6;g.userData.W=1.95;}
  const ring=new T_.Mesh(new T_.RingGeometry(3.05,3.3,48),new T_.MeshBasicMaterial({color:new T_.Color(c.team.col),transparent:true,opacity:.6,depthWrite:false}));
  ring.rotation.x=-Math.PI/2;ring.position.y=.06;ring.scale.set(1,.55,1);g.add(ring);
  g.userData.brems=brems;g.userData.ring=ring;g.userData.lack=lack;g.userData.dnf=null;lackSetzen(lack,farben(c),false);finish(g,c.team);return g;}

/* ---------- Garage: ein Auto im Fotostudio, mit der Maus drehbar ---------- */
const GM={};   // Automodelle, die nur die Garage geladen hat
async function ladeThree(){if(!window.THREE)await skript('../rennspiel3d/three.min.js').catch(()=>skript(new URL('../../lib/three.min.js',BASIS).href));THREE=window.THREE;}
async function garageModell(k){if(GM[k]||(S.modelle&&S.modelle[k])||(!KERN.has(k)&&!EXTRA.has(k)))return;const t=await geo(autoPfad(k)),bx=t.find(x=>x.box);GM[k]={teile:t.filter(x=>x.g),box:bx.box};}
function studioLicht(r){const c=document.createElement('canvas');c.width=1024;c.height=512;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,512);
  g.addColorStop(0,'#262a32');g.addColorStop(.5,'#0e1015');g.addColorStop(1,'#040506');x.fillStyle=g;x.fillRect(0,0,1024,512);
  x.fillStyle='#dfe6f2';[[150,70,170,34],[560,52,200,30],[860,96,90,40]].forEach(q=>x.fillRect(q[0],q[1],q[2],q[3]));x.globalAlpha=.18;x.fillRect(0,250,1024,6);x.globalAlpha=1;
  const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;const pm=new THREE.PMREMGenerator(r),e=pm.fromEquirectangular(t).texture;pm.dispose();t.dispose();return e;}
async function garage(cv){await ladeThree();
  const r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});r.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,.1,200);sc.environment=studioLicht(r);
  sc.add(new THREE.HemisphereLight(0xc8d8ff,0x1a1a1a,.5));
  const key=new THREE.DirectionalLight(0xffffff,1.45);key.position.set(5,9,6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
  const sh=key.shadow.camera;sh.left=sh.bottom=-5;sh.right=sh.top=5;sh.near=1;sh.far=30;key.shadow.bias=-.0005;sc.add(key);
  const rim=new THREE.DirectionalLight(0x8fb4ff,.9);rim.position.set(-6,4,-7);sc.add(rim);
  // Drehteller
  const tc=document.createElement('canvas');tc.width=tc.height=512;const tx=tc.getContext('2d'),rg=tx.createRadialGradient(256,256,0,256,256,256);
  rg.addColorStop(0,'#121418');rg.addColorStop(.86,'#0b0c0f');rg.addColorStop(.965,'#2c323c');rg.addColorStop(1,'#08090b');tx.fillStyle=rg;tx.fillRect(0,0,512,512);
  tx.strokeStyle='rgba(255,255,255,.05)';for(let i=1;i<9;i++){tx.beginPath();tx.arc(256,256,i*28,0,7);tx.stroke();}
  const tt=new THREE.CanvasTexture(tc);tt.encoding=THREE.sRGBEncoding;
  const teller=new THREE.Mesh(new THREE.CylinderGeometry(4.3,4.4,.12,96),[new THREE.MeshStandardMaterial({color:0x2a2e36,metalness:.6,roughness:.4,envMapIntensity:.5}),new THREE.MeshStandardMaterial({map:tt,metalness:.1,roughness:.7,envMapIntensity:.3}),new THREE.MeshStandardMaterial({color:0x111111})]);
  teller.position.y=-.06;teller.receiveShadow=true;sc.add(teller);
  const G={yaw:-2.3,pitch:.22,zoom:1,auto:null,key:'',stop:false,ziel:null};let drag=null,ruhe=0,last=performance.now();
  const groesseG=()=>{const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY};};
  cv.onpointermove=e=>{if(!drag)return;G.yaw+=(e.clientX-drag.x)*.008;G.pitch=Math.max(.03,Math.min(1.1,G.pitch+(e.clientY-drag.y)*.005));drag={x:e.clientX,y:e.clientY};ruhe=performance.now();};
  cv.onpointerup=cv.onpointercancel=()=>{drag=null;ruhe=performance.now();};
  cv.onwheel=e=>{e.preventDefault();G.zoom=Math.max(.45,Math.min(1.7,G.zoom*Math.exp(e.deltaY*.0012)));};
  function loop(t){if(G.stop)return;const dt=Math.min(.05,(t-last)/1000);last=t;if(!drag&&t-ruhe>2500)G.yaw+=dt*.22;
    // Abstand so, dass das ganze Auto auch in einem schmalen Fenster Platz hat
    const fit=Math.max(9,3.9/(Math.tan(cam.fov*Math.PI/360)*Math.min(cam.aspect,1.8))),dist=fit*G.zoom,cp=Math.cos(G.pitch);
    cam.position.set(Math.cos(G.yaw)*cp*dist,Math.sin(G.pitch)*dist+.5,Math.sin(G.yaw)*cp*dist);cam.lookAt(0,.45,0);
    const w=cv.clientWidth,h=cv.clientHeight;if(w&&(Math.abs(r.domElement.width-w*r.getPixelRatio())>1||Math.abs(r.domElement.height-h*r.getPixelRatio())>1))groesseG();
    r.render(sc,cam);requestAnimationFrame(loop);}
  groesseG();requestAnimationFrame(loop);
  // sp: {kl:'F1'|'GT3'|'GT4', fz, col, c2, c3, mu, ak, mv, gl, fe, L, W}
  async function setz(sp){const k=window.TCC&&TCC.modelKey?TCC.modelKey(sp.kl,sp.fz):sp.kl==='F1'?'f1':(sp.kl==='GT4'?'gt4_':'gt3_')+['p','a','m'][sp.fz|0];G.ziel=sp;
    if(k!==G.key){await garageModell(k).catch(()=>{});if(G.ziel!==sp||G.stop)return;
      if(G.auto)sc.remove(G.auto);const g=auto({K:{k:/^F/.test(sp.kl)?'f':'g',n:sp.kl,L:sp.L,w:sp.W,mk:k},cls:sp.kl,team:sp});g.userData.ring.visible=false;
      const s=sp.L/g.userData.L;g.scale.set(s,s,sp.W/g.userData.W);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});sc.add(g);G.auto=g;G.key=k;}
    else{lackSetzen(G.auto.userData.lack,farben({team:sp}),false);finish(G.auto,sp);}}
  return {setz,stop(){G.stop=true;try{r.dispose();r.forceContextLoss();}catch(e){}}};}

/* ---------- Ideallinie (grün Gas, gelb Kurve, rot Bremsen) als Band auf der Strecke ---------- */
let RLM=null,RLK='';
function linie(d,z){if(!S.sc)return;if(!d){if(RLM)RLM.visible=false;return;}
  if(RLK!==d.key||!RLM||RLM.parent!==S.sc){if(RLM){if(RLM.parent)RLM.parent.remove(RLM);RLM.geometry.dispose();}
    const n=d.x.length,P=new Float32Array((n+1)*6),Sd=new Float32Array((n+1)*6),F=new Float32Array((n+1)*6),I=[],cols=[[.2,.78,.35],[1,.8,0],[1,.23,.19]];
    for(let k=0;k<=n;k++){const i=k%n,a=(i-2+n)%n,b=(i+2)%n,tx=d.x[b]-d.x[a],ty=d.y[b]-d.y[a],l=Math.hypot(tx,ty)||1,nx=-ty/l,ny=tx/l,cc=cols[d.c[i]];
      for(let s=0;s<2;s++){const o=(k*2+s)*3,sg=s?1:-1;P[o]=d.x[i];P[o+1]=.12;P[o+2]=d.y[i];Sd[o]=nx*sg;Sd[o+2]=ny*sg;F[o]=cc[0];F[o+1]=cc[1];F[o+2]=cc[2];}
      if(k<n){const q=k*2;I.push(q,q+1,q+2,q+1,q+3,q+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('seite',new THREE.BufferAttribute(Sd,3));g.setAttribute('farbe',new THREE.BufferAttribute(F,3));g.setIndex(I);
    const m=new THREE.ShaderMaterial({uniforms:{uW:{value:.5}},transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,
      vertexShader:'attribute vec3 seite,farbe;uniform float uW;varying vec3 vC;void main(){vC=farbe;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+seite*uW,1.);}',
      fragmentShader:'varying vec3 vC;void main(){gl_FragColor=vec4(vC,.88);}'});
    RLM=new THREE.Mesh(g,m);RLM.frustumCulled=false;RLM.renderOrder=4;S.sc.add(RLM);RLK=d.key;}
  RLM.visible=true;RLM.material.uniforms.uW.value=Math.max(.6,1.6/Math.max(.05,z));}   // halbe Breite in Metern: nah mindestens 1,2 m, sonst verschwindet sie zwischen den Pixeln

/* ---------- Kamera und Bild ---------- */
let D=500,tilt=20;const ray=()=>new THREE.Raycaster(),ebene=()=>new THREE.Plane(new THREE.Vector3(0,1,0),0);
function kamera(V){const cam=S.cam,fov=cam.fov*Math.PI/180;D=innerHeight/(2*Math.max(.05,V.z)*Math.tan(fov/2));
  const t=Math.max(0,Math.min(1,Math.log(V.z/Math.max(.01,V.fz))/Math.log(9)));tilt=14+36*t;const el=(90-tilt)*Math.PI/180;
  const fx=-Math.sin(V.rot),fy=-Math.cos(V.rot),tx=V.cx,ty=V.cy;
  cam.position.set(tx-fx*D*Math.cos(el),D*Math.sin(el),ty-fy*D*Math.cos(el));cam.up.set(0,1,0);cam.lookAt(tx,0,ty);
  cam.near=Math.max(.5,D*.06);cam.far=D*6+5000;cam.setViewOffset(innerWidth,innerHeight,innerWidth/2-V.ox,innerHeight/2-V.oy,innerWidth,innerHeight);cam.updateProjectionMatrix();
  S.sc.fog.near=D*1.6+300;S.sc.fog.far=D*7+4000;
  const dl=S.dl;dl.target.position.set(tx,0,ty);dl.position.set(tx+S.sun.x*600,S.sun.y*600,ty+S.sun.z*600);
  if(dl.castShadow){const e=Math.min(900,D*.9+30),sc_=dl.shadow.camera;sc_.left=-e;sc_.right=e;sc_.top=e;sc_.bottom=-e;sc_.near=10;sc_.far=1400;sc_.updateProjectionMatrix();}}
function proj(x,y){const v=new THREE.Vector3(x,0,y).project(S.cam);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];}
function unproj(sx,sy){const r=ray();r.setFromCamera(new THREE.Vector2(sx/innerWidth*2-1,1-sy/innerHeight*2),S.cam);const p=new THREE.Vector3();
  if(!r.ray.intersectPlane(ebene(),p)){return [S.cam.position.x,S.cam.position.z];}return [p.x,p.z];}
function render(V,R,carScale){if(!S.on)return;kamera(V);
  if(R){const seen=new Set();
    for(const c of R.cars){let g=S.autos.get(c);if(!g){g=auto(c);S.autos.set(c,g);S.sc.add(g);}seen.add(c);
      const kl=c.K.L/g.userData.L,kw=c.K.w/g.userData.W,vs=Math.max(1,Math.min(2.4,9/(c.K.L*V.z)));
      // in der Luft: Höhe, Nicken (bis zum Überschlag) und Rollen; sonst nur die Fahrtrichtung
      if(c.air||g.userData.air){g.rotation.order='YZX';g.rotation.set(c.air?c.roll||0:0,-c.hd,c.air?c.pitch||0:0);g.position.set(c.P[0],c.air?((c.z||0)+.7*Math.abs(Math.sin(c.pitch||0)))*vs:0,c.P[1]);g.userData.air=!!c.air;}
      else{g.position.set(c.P[0],0,c.P[1]);g.rotation.y=-c.hd;}
      blob(c,vs,c.air?c.z||0:0);
      g.scale.set(kl*vs,kl*vs,kw*vs);
      g.userData.brems.emissiveIntensity=c.ac<-6&&!c.dnf&&R.go?2.5:c.dnf?0:g.userData.bb;g.userData.ring.visible=!!(c.me||c===V.sel);
      if(g.userData.dnf!==!!c.dnf){g.userData.dnf=!!c.dnf;lackSetzen(g.userData.lack,farben(c),!!c.dnf);}}
    for(const [c,g] of S.autos)if(!seen.has(c)){S.sc.remove(g);S.autos.delete(c);}
    for(const [c,b] of S.blobs)if(c!=='sc'&&!seen.has(c)){S.sc.remove(b);S.blobs.delete(c);}}
  scRender(R,V);fxRender();zeichnen();}


/* ---------- Effekte aus der Simulation: Rauch, Staub, Funken, Trümmer, Reifenspuren, Bodenschatten ---------- */
const FXN=1100,SKN=2600;
function kreisTex(innen){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(innen,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);}
const PV='attribute float aS;attribute vec4 aC;varying vec4 vC;uniform float uH;void main(){vC=aC;vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(aS*uH/max(1.,-mv.z),1.,256.);gl_Position=projectionMatrix*mv;}';
const PF='uniform sampler2D tW;uniform float uHart;varying vec4 vC;void main(){float t=texture2D(tW,gl_PointCoord).a;if(uHart>.5)t=step(.55,t);float a=t*vC.a;if(a<.012)discard;gl_FragColor=vec4(vC.rgb,a);}';
function punkte(add,hart){const g=new THREE.BufferGeometry(),A=(n,k)=>new THREE.BufferAttribute(new Float32Array(n*k),k).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position',A(FXN,3));g.setAttribute('aS',A(FXN,1));g.setAttribute('aC',A(FXN,4));g.setDrawRange(0,0);
  const m=new THREE.ShaderMaterial({uniforms:{tW:{value:S.weich},uH:{value:1},uHart:{value:hart?1:0}},vertexShader:PV,fragmentShader:PF,transparent:true,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending});
  const p=new THREE.Points(g,m);p.frustumCulled=false;p.renderOrder=6;S.sc.add(p);return p;}
function fxInit(){TMP=new THREE.Color();S.weich=kreisTex(.42);S.blobT=kreisTex(.55);S.fxN=punkte(false);S.fxA=punkte(true);S.fxB=punkte(false,true);
  const g=new THREE.BufferGeometry(),pos=new THREE.BufferAttribute(new Float32Array(SKN*12),3).setUsage(THREE.DynamicDrawUsage),ix=new Uint32Array(SKN*6);
  for(let k=0;k<SKN;k++){const b=k*4,o=k*6;ix[o]=b;ix[o+1]=b+1;ix[o+2]=b+2;ix[o+3]=b;ix[o+4]=b+2;ix[o+5]=b+3;}
  g.setAttribute('position',pos);g.setIndex(new THREE.BufferAttribute(ix,1));g.setDrawRange(0,0);
  const sk=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0x0b0b0b,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  sk.frustumCulled=false;sk.renderOrder=3;S.sc.add(sk);S.skM=sk;S.skT=0;S.blobs=new Map();}
const FXC={s:[.86,.86,.86],d:[.66,.55,.36]};let TMP=null;
function fxRender(){const T=window.TCC;if(!T||!S.fxN)return;const F=T.FX,pn=S.fxN.geometry,pa=S.fxA.geometry,pb=S.fxB.geometry,P3=pb.attributes.position.array,S3=pb.attributes.aS.array,C3=pb.attributes.aC.array;let nb=0;
  const P1=pn.attributes.position.array,S1=pn.attributes.aS.array,C1=pn.attributes.aC.array,P2=pa.attributes.position.array,S2=pa.attributes.aS.array,C2=pa.attributes.aC.array;let n=0,m=0;
  for(const f of F){const q=f.l/f.m;
    if(f.k==='p'){if(m>=FXN)continue;P2[m*3]=f.x;P2[m*3+1]=.18+q*.3;P2[m*3+2]=f.y;S2[m]=.32;C2[m*4]=1;C2[m*4+1]=.78;C2[m*4+2]=.42;C2[m*4+3]=(1-q)*.95;m++;continue;}
    if(n>=FXN)continue;
    if(f.k==='b'){if(nb>=FXN)continue;const c=TMP.set(f.col||'#151515');P3[nb*3]=f.x;P3[nb*3+1]=.1;P3[nb*3+2]=f.y;S3[nb]=f.sz*.75;C3[nb*4]=c.r*.8;C3[nb*4+1]=c.g*.8;C3[nb*4+2]=c.b*.8;C3[nb*4+3]=Math.min(1,(1-q)*4);nb++;continue;}
    const c=FXC[f.k]||FXC.s;P1[n*3]=f.x;P1[n*3+1]=.35+(f.r||1)*.4;P1[n*3+2]=f.y;S1[n]=(f.r||1)*2.2;C1[n*4]=c[0];C1[n*4+1]=c[1];C1[n*4+2]=c[2];C1[n*4+3]=(1-q)*(f.k==='s'?.42:.5);n++;}
  for(const G of [pn,pa,pb])for(const k of ['position','aS','aC'])G.attributes[k].needsUpdate=true;pn.setDrawRange(0,n);pa.setDrawRange(0,m);pb.setDrawRange(0,nb);
  const uH=S.r.getDrawingBufferSize(new THREE.Vector2()).y/(2*Math.tan(S.cam.fov*Math.PI/360));S.fxN.material.uniforms.uH.value=uH;S.fxA.material.uniforms.uH.value=uH;S.fxB.material.uniforms.uH.value=uH;
  // Reifenspuren: nur neue Segmente aus dem Ringpuffer übernehmen
  const K=T.SK,g=S.skM.geometry,a=g.attributes.position.array;if((K.t||0)<S.skT){S.skT=0;g.setDrawRange(0,0);}
  let neu=Math.min(SKN,(K.t||0)-S.skT);if(neu>0){for(let j=0;j<neu;j++){const k=(K.i-neu+j+SKN)%SKN,o=k*4,x1=K.a[o],y1=K.a[o+1],x2=K.a[o+2],y2=K.a[o+3];
      let nx=-(y2-y1),ny=x2-x1;const l=Math.hypot(nx,ny)||1;nx=nx/l*.15;ny=ny/l*.15;const b=k*12,Y=.045;
      a[b]=x1-nx;a[b+1]=Y;a[b+2]=y1-ny;a[b+3]=x1+nx;a[b+4]=Y;a[b+5]=y1+ny;a[b+6]=x2+nx;a[b+7]=Y;a[b+8]=y2+ny;a[b+9]=x2-nx;a[b+10]=Y;a[b+11]=y2-ny;}
    S.skT=K.t;g.attributes.position.needsUpdate=true;g.setDrawRange(0,K.n*6);}}
// weicher Schatten unter jedem Auto (bleibt beim Abheben am Boden und wird kleiner)
function blob(c,vs,z,key){key=key||c;let b=S.blobs.get(key);if(!b){b=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0,map:S.blobT,transparent:true,depthWrite:false,opacity:.3}));b.renderOrder=4;S.sc.add(b);S.blobs.set(key,b);}
  const k=1/(1+z*.12);b.position.set(c.P?c.P[0]:0,.05,c.P?c.P[1]:0);b.rotation.y=-c.hd;b.scale.set(c.K.L*1.25*vs*k,1,c.K.w*1.6*vs*k);b.material.opacity=.3*k;return b;}
/* ---------- Safety Car: silberner GT mit grünem Streifen und orangem Lichtbalken (eigenes Modell, sobald sc.bin im Paket liegt) ---------- */
function scAuto(){const fake={team:{col:'#c6c9ce',c2:'#0f8f6f',c3:'#f2f2f2',mu:1,ak:0,fz:2,gl:2},K:{k:'g',L:4.6,w:1.95,n:'GT3'},cls:'GT3',me:0};
  const R=window.TCC&&TCC.R,mk=R&&/^F/.test(R.ser)?'sc':'sc_sls';fake.K.k='sc';fake.K.mk=mk;   // Formelserien: Aston Martin, sonst Mercedes SLS
  const g=auto(fake);g.userData.ring.visible=false;const b=(modell(fake)||{box:[[-2.3,0,-1],[2.3,1.3,1]]}).box;
  const L1=new THREE.MeshStandardMaterial({color:0x331a00,emissive:0xff9a00,emissiveIntensity:0}),L2=L1.clone(),bar=new THREE.Group();
  bar.add(teil(new THREE.BoxGeometry(.28,.09,.5),L1,0,0,.27));bar.add(teil(new THREE.BoxGeometry(.28,.09,.5),L2,0,0,-.27));bar.add(teil(new THREE.BoxGeometry(.3,.05,1.1),new THREE.MeshStandardMaterial({color:0x111111}),0,-.06,0));
  bar.position.set((b[0][0]+b[1][0])/2-.25,b[1][1]+.06,0);g.add(bar);g.userData.lb=[L1,L2];return g;}
function scRender(R,V){const SC=R&&R.sc;if(!SC||!SC.P){if(S.scG)S.scG.visible=false;const b=S.blobs&&S.blobs.get('sc');if(b){S.sc.remove(b);S.blobs.delete('sc');}return;}
  if(!S.scG){S.scG=scAuto();S.sc.add(S.scG);}const g=S.scG,kl=4.6/g.userData.L,kw=1.95/g.userData.W,vs=Math.max(1,Math.min(2.4,9/(4.6*V.z)));
  g.visible=true;g.position.set(SC.P[0],0,SC.P[1]);g.rotation.y=-SC.hd;g.scale.set(kl*vs,kl*vs,kw*vs);const bl=Math.floor(performance.now()/260)%2;g.userData.lb[0].emissiveIntensity=bl?3:.1;g.userData.lb[1].emissiveIntensity=bl?.1:3;
  blob({P:SC.P,hd:SC.hd,K:{L:4.6,w:1.95}},vs,0,'sc');}
/* ---------- Bild-Shader: Farbabstimmung, Vignette und (auf Hoch) Leuchten heller Stellen ---------- */
const QV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HELL='uniform sampler2D t;uniform vec2 px;varying vec2 vUv;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i-(i/2)*2)-.5,float(i/2)-.5)*px;c+=texture2D(t,vUv+o).rgb;}c*=.25;float l=dot(c,vec3(.2126,.7152,.0722));gl_FragColor=vec4(c*smoothstep(.78,1.,l),1.);}';
const BLUR='uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.070;gl_FragColor=vec4(c,1.);}';
const COMP='uniform sampler2D t,tb;uniform float bl;uniform vec2 px;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb;'+
  'vec3 nb=texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb;c=max(c+(c-nb*.25)*.55,0.);'+   // leicht nachschärfen
  'c+=texture2D(tb,vUv).rgb*bl;'+
  'c=mix(c,c*c*(3.-2.*c),.22);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.1);c*=mix(vec3(.97,.99,1.03),vec3(1.03,1.,.96),smoothstep(.2,.8,l));'+
  'vec2 v=vUv-.5;c*=1.-.32*pow(clamp(length(v*vec2(1.15,1.))*1.35,0.,1.),2.4);gl_FragColor=vec4(clamp(c,0.,1.),1.);}';
function postInit(){S.pp=null;const r=S.r;if(!r.capabilities.isWebGL2||!THREE.WebGLMultisampleRenderTarget)return;
  const v=r.getDrawingBufferSize(new THREE.Vector2()),w=v.x,h=v.y,rt=new THREE.WebGLMultisampleRenderTarget(w,h,{samples:4});rt.texture.encoding=THREE.sRGBEncoding;
  const bloom=S.stufe==='h',o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter},b1=new THREE.WebGLRenderTarget(Math.max(1,w>>2),Math.max(1,h>>2),o),b2=b1.clone();
  const M=(f,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:QV,fragmentShader:f,depthTest:false,depthWrite:false});
  const hell=M(HELL,{t:{value:rt.texture},px:{value:new THREE.Vector2(1/w,1/h)}}),bx=M(BLUR,{t:{value:b1.texture},d:{value:new THREE.Vector2(1/(w>>2),0)}}),by=M(BLUR,{t:{value:b2.texture},d:{value:new THREE.Vector2(0,1/(h>>2))}});
  const comp=M(COMP,{t:{value:rt.texture},tb:{value:b1.texture},bl:{value:bloom?.6:0},px:{value:new THREE.Vector2(1/w,1/h)}});
  const q=new THREE.Scene(),mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),comp);mesh.frustumCulled=false;q.add(mesh);
  S.pp={rt,b1,b2,hell,bx,by,comp,q,mesh,oc:new THREE.OrthographicCamera(-1,1,1,-1,0,1),bloom,w,h};}
function postGroesse(){const P=S.pp;if(!P)return;const v=S.r.getDrawingBufferSize(new THREE.Vector2()),w=v.x,h=v.y;if(w===P.w&&h===P.h)return;P.w=w;P.h=h;
  P.rt.setSize(w,h);P.b1.setSize(Math.max(1,w>>2),Math.max(1,h>>2));P.b2.setSize(Math.max(1,w>>2),Math.max(1,h>>2));P.hell.uniforms.px.value.set(1/w,1/h);P.comp.uniforms.px.value.set(1/w,1/h);P.bx.uniforms.d.value.set(1/(w>>2),0);P.by.uniforms.d.value.set(0,1/(h>>2));}
function zeichnen(){const P=S.pp,r=S.r;if(!P){r.render(S.sc,S.cam);return;}postGroesse();
  r.setRenderTarget(P.rt);r.render(S.sc,S.cam);
  if(P.bloom){P.mesh.material=P.hell;r.setRenderTarget(P.b1);r.render(P.q,P.oc);P.mesh.material=P.bx;r.setRenderTarget(P.b2);r.render(P.q,P.oc);P.mesh.material=P.by;r.setRenderTarget(P.b1);r.render(P.q,P.oc);}
  P.mesh.material=P.comp;r.setRenderTarget(null);r.render(P.q,P.oc);}
function neuLack(){for(const [c,g] of S.autos){S.sc&&S.sc.remove(g);S.autos.delete(c);}if(S.blobs)for(const [c,b] of S.blobs){S.sc.remove(b);S.blobs.delete(c);}}
window.TC3D={get _S(){return S;},MUSTER,basis:BASIS,status,installieren,entfernen,starten,aus,an,gebaut,render,linie,proj,unproj,garage,neuLack,get aktiv(){return S.on;},get stufe(){return S.stufe;}};
})();
