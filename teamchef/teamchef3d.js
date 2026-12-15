/* GFL Teamchef 3D – Grafikstufen Mittel und Hoch.
   Die Grafikpakete liegen auf einem externen Host und werden einmalig in den Browser-Cache installiert.
   Die Simulation bleibt unverändert (teamchef.js); hier wird nur gezeichnet. */
(function(){'use strict';
const LOKAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// Jede Strecke mit 3D (TRK.g3) hat ein eigenes Paket und einen eigenen Cache; Autos liegen für alle Strecken gemeinsam unter autos/
const SID=(window.TRK&&window.TRK.g3&&window.TRK.id)||'melbourne';
const BASIS=window.TC3D_BASIS||((LOKAL?'http://localhost:8769/':'https://bimischi.github.io/gfl-grafikpakete/')+SID+'/v1/');   // Pakete liegen extern (GitHub Pages), die Website bleibt klein
const CACHE='gfl-tc-'+SID+'-v1';
// Pakete anderer Strecken (Grafikstufe gilt für alle Strecken: beim Wechsel auf Mittel/Hoch werden alle Pakete installiert)
const basisVon=id=>!id||id===SID?BASIS:(LOKAL?'http://localhost:8769/':'https://bimischi.github.io/gfl-grafikpakete/')+id+'/v1/',cacheVon=id=>'gfl-tc-'+(id||SID)+'-v1';
const PK=st=>st==='u'?'h':st;   // Grafikstufe Hoch nutzt das Hoch-Paket (Texturen), die Effekte kommen im Browser dazu
let THREE=null;

/* ---------- Pakete ---------- */
function skript(src){return new Promise((ok,err)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>err(new Error('Skript fehlt: '+src));document.head.appendChild(s);});}
async function liste(stufe,B){B=B||BASIS;stufe=PK(stufe);const r=await fetch(B+'manifest_'+stufe+'.json?t='+Date.now(),{cache:'no-cache'});if(!r.ok)throw new Error('Paketliste nicht erreichbar');return r.json();}
async function status(stufe,id){stufe=PK(stufe);const BASIS=basisVon(id),CACHE=cacheVon(id);
  if(!BASIS)return {s:'aus'};if(!window.caches)return {s:'kein-cache'};
  try{const c=await caches.open(CACHE),m=await c.match(BASIS+'manifest_'+stufe+'.json');
    if(!m){let mb=0;try{mb=(await liste(stufe,BASIS)).bytes/1e6;}catch(e){return {s:'offline'};}return {s:'fehlt',mb};}
    let j=await m.json(),neu=0;try{const on=await liste(stufe,BASIS);if(JSON.stringify(on.dateien)!==JSON.stringify(j.dateien)){   // neue Paketversion?
      const alt={};for(const [f,,h] of j.dateien)alt[f]=h;neu=on.dateien.some(([f,,h])=>!h||alt[f]!==h)?1:0;j=on;}}catch(e){}
    for(const [f] of j.dateien)if(!(await c.match(BASIS+f)))return {s:'fehlt',mb:j.bytes/1e6,neu:1};
    if(neu)return {s:'fehlt',mb:j.bytes/1e6,neu:1};
    return {s:'da',mb:j.bytes/1e6};}catch(e){return {s:'fehler',e:String(e)};}}
async function installieren(stufe,cb,id){stufe=PK(stufe);const BASIS=basisVon(id),CACHE=cacheVon(id);
  const c=await caches.open(CACHE),m=await liste(stufe,BASIS);let fertig=0,alt={};
  for(const st of ['m','h']){const r=await c.match(BASIS+'manifest_'+st+'.json');if(r)for(const [f,,h] of (await r.json()).dateien)alt[f]=h;}   // geänderte Dateien neu laden
  for(const [f,b,h] of m.dateien){const u=BASIS+f;if(!(await c.match(u))||(h&&alt[f]!==h)){const r=await fetch(u+(h?'?h='+h:''),{cache:'no-cache'});if(!r.ok)throw new Error('Download fehlgeschlagen: '+f);await c.put(u,r);}
    fertig+=b;cb&&cb(fertig/m.bytes,m.bytes);}
  await c.put(BASIS+'manifest_'+stufe+'.json',new Response(JSON.stringify(m),{headers:{'Content-Type':'application/json'}}));return true;}
async function entfernen(alle){if(!window.caches)return;if(!alle){await caches.delete(CACHE);return;}for(const k of await caches.keys())if(/^gfl-tc-/.test(k))await caches.delete(k);}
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
  if(o.srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(S.ultra?16:8,S.r.capabilities.getMaxAnisotropy());if(o.rep)t.repeat.set(o.rep[0],o.rep[1]);t.needsUpdate=true;return t;}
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
// Gelände (Spa): Höhenraster aus dem Paket (cm, Zeile = Spiel-y). hAt(x,y) = Höhe in m, sonst 0
let HG=null;
function hAt(x,y){const g=HG;if(!g)return 0;const n=g.n,fx=(x-g.x0)/g.g,fy=(y-g.x0)/g.g;let ix=Math.floor(fx),iy=Math.floor(fy);
  if(ix<0)ix=0;else if(ix>n-2)ix=n-2;if(iy<0)iy=0;else if(iy>n-2)iy=n-2;
  const ax=Math.min(1,Math.max(0,fx-ix)),ay=Math.min(1,Math.max(0,fy-iy)),A=g.h,o=iy*n+ix;return (A[o]*(1-ax)+A[o+1]*ax)*(1-ay)+(A[o+n]*(1-ax)+A[o+n+1]*ax)*ay;}
// Neigung eines Autos am Hang: [Rollen, Nicken] für rotation.order 'YZX' (Auto zeigt nach +x, +z = linke Seite)
function neig(x,y,hd,L){if(!HG)return null;const c=Math.cos(hd),s=Math.sin(hd),l=Math.max(1.2,(L||4.6)*.4),q=.9;
  const pf=hAt(x+c*l,y+s*l)-hAt(x-c*l,y-s*l),pr=hAt(x-s*q,y+c*q)-hAt(x+s*q,y-c*q);return [Math.atan2(-pr,2*q),Math.atan2(pf,2*l)];}
const BODEN_GLSL_V=`attribute vec4 typ;varying vec2 vUv;varying vec4 vTyp;varying vec3 vW;
#include <fog_pars_vertex>
void main(){vUv=uv;vTyp=typ;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`;
const BODEN_GLSL_F=`uniform sampler2D tBoden,tGras,tAsph,tKies,tRasen,tPit,tBeton,tL0,tL1,tL2,tL3,tLichtF,tRL,tNrm;uniform vec3 uHG;uniform float uBodenPx;uniform vec4 uBase,uK0,uK1,uK2,uK3,uKachF;uniform float uLicht,uLEN,uHW;
uniform vec3 uSun,uSunCol,uHemi,uKerbA,uKerbB;uniform vec4 uDet;uniform vec2 uDet2;varying vec2 vUv;varying vec4 vTyp;varying vec3 vW;
#include <fog_pars_fragment>
vec3 T(sampler2D t,vec2 uv){return sRGBToLinear(texture2D(t,uv)).rgb;}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float rausch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
// Geländenormale aus der Normalenkarte (je Rasterpunkt, linear gefiltert): weiche Hänge statt facettierter 4-m-Dreiecke
// Hoch: Bodenkarte bikubisch (B-Spline aus 4 linearen Abgriffen) statt pixeliger Treppen beim Hineinzoomen
vec4 kub(float v){vec4 n=vec4(1.,2.,3.,4.)-v,s=n*n*n;float x=s.x,y=s.y-4.*s.x,z=s.z-4.*s.y+6.*s.x;return vec4(x,y,z,6.-x-y-z)/6.;}
vec3 bikub(sampler2D t,vec2 q,float px){q=q*px-.5;vec2 f=fract(q);q-=f;vec4 xc=kub(f.x),yc=kub(f.y),c=q.xxyy+vec2(-.5,1.5).xyxy,sm=vec4(xc.xz+xc.yw,yc.xz+yc.yw),o=(c+vec4(xc.yw,yc.yw)/sm)/px;
  vec3 s0=sRGBToLinear(texture2D(t,o.xz)).rgb,s1=sRGBToLinear(texture2D(t,o.yz)).rgb,s2=sRGBToLinear(texture2D(t,o.xw)).rgb,s3=sRGBToLinear(texture2D(t,o.yw)).rgb;
  float sx=sm.x/(sm.x+sm.y),sy=sm.z/(sm.z+sm.w);return mix(mix(s3,s2,sx),mix(s1,s0,sx),sy);}
vec3 nGel(vec2 w){vec2 e=texture2D(tNrm,((w-uHG.xx)/uHG.y+.5)/uHG.z).rg*2.-1.;return normalize(vec3(e.x,sqrt(max(.02,1.-dot(e,e))),e.y));}
void main(){vec2 w=vW.xz;
#ifdef RAND
  float dr=max(max(abs(w.x),abs(w.y))-1408.,0.);
  vec3 boden=mix(sRGBToLinear(texture2D(tBoden,clamp(1.-abs(1.-abs((w+1408.)/2816.)),.001,.999),2.5+dr/260.)).rgb,sRGBToLinear(texture2D(tBoden,vec2(.5),14.)).rgb,smoothstep(100.,1800.,dr));
#elif defined(ULTRA)
  // Ränder der Flächen leicht verwirbelt (natürliche Kanten statt Pixeltreppen)
  vec2 jit=(vec2(rausch(w/5.3),rausch(w/5.3+31.7))-.5)*2.6+(vec2(rausch(w/1.7+7.),rausch(w/1.7+53.))-.5)*.5;
  vec3 boden=bikub(tBoden,(w+jit+1408.)/2816.,uBodenPx);
#else
  vec3 boden=T(tBoden,(w+1408.)/2816.);
#endif
  boden=mix(vec3(dot(boden,vec3(.2126,.7152,.0722))),boden,.72)*.92;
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
  else{
#ifdef HOEHE
    vec3 nn=nGel(w);L=uHemi*(.55+.45*nn.y)+uSunCol*max(dot(nn,uSun),0.);
#else
    L=uHemi+uSunCol*max(uSun.y,0.);
#endif
  }
  gl_FragColor=vec4(alb*L,1.);
#ifdef ULTRA
  // Sonnenglanz: Asphalt matt-seidig, abgefahrene Ideallinie und Randsteine glänzen etwas mehr; im Schatten (Lichtkarte) gedämpft
  {
#ifdef HOEHE
   vec3 nU=nGel(w);
#else
   vec3 nU=normalize(cross(dFdx(vW),dFdy(vW)));if(nU.y<0.)nU=-nU;
#endif
vec3 vd=normalize(cameraPosition-vW),hv=normalize(uSun+vd);float nh=max(dot(nU,hv),0.);
   float fr=.04+.96*pow(1.-max(dot(nU,vd),0.),5.),sp=(pow(nh,70.)*1.6+pow(nh,9.)*.08)*(.25+fr),sh=0.;
#ifdef KORRIDOR
   sh=A*(.3+.45*rub)+K*.55+Rr*.15;
#endif
#ifdef PIT
   sh=.35;
#endif
#ifdef BETON
   sh=.18;
#endif
   float lit=uLicht>.5?clamp((dot(L,vec3(.33))-.35)*1.6,0.,1.):1.;gl_FragColor.rgb+=uSunCol*sp*sh*lit*.22;}
#endif
#include <tonemapping_fragment>
#include <encodings_fragment>
#include <fog_fragment>
}`;
function bodenMat(def,u){if(S.ultra)def=Object.assign({ULTRA:1},def);const m=new THREE.ShaderMaterial({defines:def,uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{}]),vertexShader:BODEN_GLSL_V,fragmentShader:BODEN_GLSL_F,fog:true,side:THREE.DoubleSide});
  m.extensions={derivatives:true};Object.assign(m.uniforms,u);return m;}

// Wind in den Baumkronen (Hoch): Kartenspitzen schwingen je Baum leicht versetzt, Schatten schwingen mit
function wind(m){m.onBeforeCompile=sh=>{sh.uniforms.uZeit=S.zeit;sh.vertexShader='uniform float uZeit;\n'+sh.vertexShader.replace('#include <begin_vertex>',
  '#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec3 wp0=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]);float ph=wp0.x*.043+wp0.z*.061;float hb=max(position.y-.8,0.);'+
  'float sw=sin(uZeit*1.6+ph)*.6+sin(uZeit*2.9+ph*1.7)*.25+sin(uZeit*.55+ph*.3)*.5;transformed.x+=sw*hb*hb*.006;transformed.z+=sw*.6*hb*hb*.005;\n#endif');};m.needsUpdate=true;}
// Himmel für Mittel/Hoch: Verlauf nach Sonnenstand, Wolken aus Rauschen (Bedeckung nach echtem Wetter), Sonnenscheibe mit Hof.
// Equirect wie three.js: u = atan(z,x)/2π + .5, v = asin(y)/π + .5 (oben = v 1)
function himmel(sonne,wol,W){const H=W/2,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),im=x.createImageData(W,H),d=im.data;
  const sd=new THREE.Vector3().fromArray(sonne).normalize(),su=Math.atan2(sd.z,sd.x)/(2*Math.PI)+.5,sv=Math.asin(sd.y)/Math.PI+.5;
  const P=new Uint8Array(512);for(let i=0;i<256;i++)P[i]=i;for(let i=255;i>0;i--){const j=(Math.sin(i*91.7)*43758.5453%1+1)%1*(i+1)|0;const t=P[i];P[i]=P[j];P[j]=t;}for(let i=0;i<256;i++)P[i+256]=P[i];
  const gw=(h,x0,y0)=>{const g=P[h&255]&7;return [1,-1,1,-1,1,-1,0,0][g]*x0+[1,1,-1,-1,0,0,1,-1][g]*y0;},fd=t=>t*t*t*(t*(t*6-15)+10);
  const rn=(X,Y,per)=>{const xi=Math.floor(X),yi=Math.floor(Y),xf=X-xi,yf=Y-yi,a=(xi%per+per)%per,b=((xi+1)%per+per)%per,y0=yi&255,y1=(yi+1)&255;
    const n00=gw(P[a+P[y0]],xf,yf),n10=gw(P[b+P[y0]],xf-1,yf),n01=gw(P[a+P[y1]],xf,yf-1),n11=gw(P[b+P[y1]],xf-1,yf-1),u=fd(xf),v=fd(yf);
    return (n00+(n10-n00)*u)*(1-v)+(n01+(n11-n01)*u)*v;};
  const lin=(a,b,t)=>a+(b-a)*t,th=.62-.55*wol,dicht=.55+.4*wol;
  for(let py=0;py<H;py++){const v=1-(py+.5)/H,el=(v-.5)*Math.PI;   // Höhe über dem Horizont
    for(let px=0;px<W;px++){const u=(px+.5)/W,o=(py*W+px)*4;let r,g,b;
      if(el<0){const t=Math.min(1,-el/.5);r=lin(150,70,t);g=lin(158,84,t);b=lin(140,58,t);}   // Boden im Spiegelbild: grünlich-grau
      else{const t=Math.pow(Math.min(1,el/(Math.PI/2)),.55);r=lin(214,58,t);g=lin(228,122,t);b=lin(238,206,t);
        // Sonnenhof
        const az=(u-su)*2*Math.PI,cg=Math.cos(el)*Math.cos(Math.asin(sd.y))*Math.cos(az)+Math.sin(el)*sd.y,a=Math.acos(Math.max(-1,Math.min(1,cg)));
        const hof=Math.exp(-a*a/.035)*.55+Math.exp(-a*a/.4)*.18,sc=a<.018?1:0;r=lin(r,255,Math.min(1,hof+sc));g=lin(g,246,Math.min(1,hof+sc));b=lin(b,222,Math.min(1,hof*.85+sc));
        // Wolken: fbm, nach oben dünner (Perspektive), Bedeckung nach Wetter
        if(el<1.35){const sx=u*16,sy=el*5.5/(.25+el);let f=0,amp=.55,fr=1;for(let k=0;k<5;k++){f+=amp*rn(sx*fr,sy*fr*2.2,16*fr);amp*=.5;fr*=2;}
          const w=Math.max(0,Math.min(1,(f*.9+.5-th)/.22))*dicht*Math.min(1,el*9);
          if(w>0){const lit=.82+.18*Math.min(1,hof*3),sh=1-.28*Math.max(0,Math.min(1,(f*.9+.5-th-.12)/.25));const cr=255*lit*sh,cgc=252*lit*sh,cb=250*lit*sh;r=lin(r,cr,w);g=lin(g,cgc,w);b=lin(b,cb,w);}}
        if(wol>.7){const gr=(wol-.7)/.3*.6,l=(r+g+b)/3;r=lin(r,l*.95,gr);g=lin(g,l*.97,gr);b=lin(b,l,gr);}}
      d[o]=r;d[o+1]=g;d[o+2]=b;d[o+3]=255;}}
  x.putImageData(im,0,0);return c;}
async function starten(stufe,ctx,cb){
  if(!BASIS)throw new Error('Kein Paket-Host eingerichtet');
  await ladeThree();
  const ultra=stufe==='u',hoch=stufe==='h'||ultra,sub=hoch?'h':'m';S.stufe=stufe;S.ultra=ultra;S.ctx=ctx;S.zeit={value:0};
  cb&&cb('Szene wird aufgebaut …');
  if(!S.cv){S.cv=document.createElement('canvas');S.cv.id='cv3';S.cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;display:block';
    const cv=document.getElementById('cv');cv.parentNode.insertBefore(S.cv,cv);}
  if(S.r){S.on=false;S.r.dispose();S.r.forceContextLoss();S.cv.remove();S.cv=null;S.autos.clear();}
  if(!S.cv){S.cv=document.createElement('canvas');S.cv.id='cv3';S.cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:0;display:block';
    const cv=document.getElementById('cv');cv.parentNode.insertBefore(S.cv,cv);}
  S.r=new THREE.WebGLRenderer({canvas:S.cv,antialias:true,powerPreference:'high-performance'});
  S.r.setPixelRatio(ultra?Math.min(2,Math.max(1.25,window.devicePixelRatio||1)):Math.min(hoch?2:1.25,window.devicePixelRatio||1));S.r.setSize(innerWidth,innerHeight,false);
  S.r.outputEncoding=THREE.sRGBEncoding;S.r.toneMapping=THREE.ACESFilmicToneMapping;S.r.toneMappingExposure=ultra?1.08:hoch?1.05:1.0;
  S.r.shadowMap.enabled=true;S.r.shadowMap.type=THREE.PCFSoftShadowMap;   // Autoschatten jetzt in beiden Stufen
  const sc=S.sc=new THREE.Scene();S.cam=new THREE.PerspectiveCamera(32,innerWidth/innerHeight,1,8000);
  const Z=S.Z=await (await hol('geo/szene.json')).json();
  HG=null;if(Z.hoehe){const i16=new Int16Array(await (await hol(Z.hoehe.datei)).arrayBuffer()),h=new Float32Array(i16.length);for(let k=0;k<i16.length;k++)h[k]=i16[k]/100;HG={x0:Z.hoehe.x0,g:Z.hoehe.g,n:Z.hoehe.n,h};}
  // Himmel (Verlauf) als Hintergrund und Umgebungslicht
  const wx0=window.TCC&&TCC.wetter?TCC.wetter():null,wol0=Math.max(0,Math.min(1,(wx0&&isFinite(wx0.cl)?wx0.cl:30)/100));
  const hc=ultra?himmel(Z.sonne,wol0,1536):document.createElement('canvas');
  if(!ultra){hc.width=512;hc.height=256;const hx=hc.getContext('2d'),gr=hx.createLinearGradient(0,0,0,256);
  gr.addColorStop(0,'#4f86c6');gr.addColorStop(.42,'#9cc0e6');gr.addColorStop(.5,'#d9e6ef');gr.addColorStop(.52,'#8d9a80');gr.addColorStop(1,'#4b5a3c');hx.fillStyle=gr;hx.fillRect(0,0,512,256);
  for(let k=0;k<26;k++){const x=Math.random()*512,y=20+Math.random()*90,r=12+Math.random()*30;hx.fillStyle='rgba(255,255,255,'+(.1+Math.random()*.2)+')';hx.beginPath();hx.ellipse(x,y,r*2.2,r*.6,0,0,7);hx.fill();}}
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
  let tNrm=null;if(HG){const n=HG.n,A=HG.h,g2=2*HG.g,d=new Uint8Array(n*n*4);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=j*n+i,hx=(A[j*n+Math.min(n-1,i+1)]-A[j*n+Math.max(0,i-1)])/g2,hz=(A[Math.min(n-1,j+1)*n+i]-A[Math.max(0,j-1)*n+i])/g2,l=Math.hypot(hx,1,hz);
      d[o*4]=Math.round((.5-.5*hx/l)*255);d[o*4+1]=Math.round((.5-.5*hz/l)*255);d[o*4+2]=128;d[o*4+3]=255;}
    tNrm=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);tNrm.magFilter=tNrm.minFilter=THREE.LinearFilter;tNrm.needsUpdate=true;}
  else{tNrm=new THREE.DataTexture(new Uint8Array([128,128,128,255]),1,1,THREE.RGBAFormat);tNrm.needsUpdate=true;}
  const U0={uBodenPx:{value:(T_.boden.image&&T_.boden.image.width)||2048},tNrm:{value:tNrm},uHG:{value:HG?new THREE.Vector3(HG.x0,HG.g,HG.n):new THREE.Vector3(0,1,1)},tBoden:{value:T_.boden},tGras:{value:T_.gras},tAsph:{value:T_.asph},tKies:{value:T_.kies},tRasen:{value:T_.rasen},tPit:{value:T_.pit},tBeton:{value:T_.beton},tRL:{value:tRL},
    uLEN:{value:Z.laenge},uHW:{value:ctx.HW},uSun:{value:sun},uSunCol:{value:new THREE.Vector3(1.0,.95,.87)},uHemi:{value:new THREE.Vector3(.36,.38,.40)},
    uKerbA:{value:lin3(Z.kerb?Z.kerb[0]:'#1f8a3b')},uKerbB:{value:lin3(Z.kerb?Z.kerb[1]:'#f2c614')},uDet:{value:new THREE.Vector4(Z.detail.gras,Z.detail.asphalt,Z.detail.kies,Z.detail.kunstrasen)},uDet2:{value:new THREE.Vector2(Z.detail.boxengasse,Z.detail.beton)}};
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
  const seg=HG?Math.round(Z.kachel/HG.g):1;
  const SMB=ultra&&HG&&!Z.licht?new THREE.ShadowMaterial({opacity:.5*(1-.55*wol),depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}):null;
  for(let ix=0;ix<Z.raster;ix++)for(let iy=0;iy<Z.raster;iy++){const g=new THREE.PlaneGeometry(Z.kachel,Z.kachel,seg,seg);g.rotateX(-Math.PI/2);
    const cx=Z.x0+(ix+.5)*Z.kachel,cz=Z.x0+(iy+.5)*Z.kachel;
    if(HG){const p=g.attributes.position;for(let v=0;v<p.count;v++)p.setY(v,hAt(cx+p.getX(v),cz+p.getZ(v)));g.computeBoundingSphere();}
    const m=new THREE.Mesh(g,await matFuer(HG?{HOEHE:1}:{},[ix,iy]));m.position.set(cx,-.15,cz);m.renderOrder=-2;sc.add(m);
    if(ultra&&HG&&!Z.licht){const sm=new THREE.Mesh(g,SMB);sm.position.copy(m.position);sm.receiveShadow=true;sm.renderOrder=3;sc.add(sm);}}
  // Rand: Boden über das Feld hinaus fortsetzen (unscharfe Randfarbe, nach außen die Mittelfarbe), damit die Gesamtansicht keine Kante zeigt
  {const A0=Z.x0,E=Z.x0+Z.raster*Z.kachel,M0=(A0+E)/2,st=16,nS=Math.round((E-A0)/st),R=[0,60,180,450,1100,2600,6000],P=[];
    for(let sd=0;sd<4;sd++)for(let i=0;i<nS;i++){const t=A0+i*st;P.push(sd===0?[t,A0]:sd===1?[E,t]:sd===2?[E-(t-A0),E]:[A0,E-(t-A0)]);}
    const H0=P.map(([x,y])=>{const dx=x-M0,dy=y-M0,l=Math.hypot(dx,dy);return hAt(x-dx/l*3,y-dy/l*3);}),hm=H0.reduce((a,b)=>a+b,0)/H0.length,HS=H0.map((_,i)=>{let q=0;for(let d=-16;d<=16;d++)q+=H0[(i+d+H0.length)%H0.length];return q/33;});
    const nP=P.length,nR=R.length,pos=new Float32Array(nP*nR*3),idx=[];
    for(let i=0;i<nP;i++){const [x,y]=P[i],dx=x-M0,dy=y-M0,l=Math.hypot(dx,dy);
      for(let k=0;k<nR;k++){const f=Math.min(1,Math.max(0,(R[k]-450)/5550)),o=(i*nR+k)*3;pos[o]=x+dx/l*R[k];const hb=k===0?H0[i]:k===1?(H0[i]+HS[i])/2:HS[i];pos[o+1]=hb+(hm-hb)*f*f*(3-2*f)-(k?.4:0);pos[o+2]=y+dy/l*R[k];}}
    for(let i=0;i<nP;i++){const j=(i+1)%nP;for(let k=0;k<nR-1;k++){const a=i*nR+k,b=j*nR+k;idx.push(a,b,b+1,a,b+1,a+1);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);g.computeBoundingSphere();
    const mt=await matFuer(HG?{HOEHE:1,RAND:1}:{RAND:1},null);mt.side=THREE.DoubleSide;mt.uniforms.uLicht.value=0;
    const m=new THREE.Mesh(g,mt);m.position.y=-.15;m.renderOrder=-3;m.frustumCulled=false;sc.add(m);}
  // Korridor, Boxengasse, Vorplatz
  cb&&cb('Strecke …');
  // am Hang: Schatten der Autos auf der Strecke selbst (eine flache Fangebene würde im Gelände stecken)
  const SMH=HG?new THREE.ShadowMaterial({opacity:.46*(1-.55*wol),depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}):null;
  for(const {m,g} of await geo('geo/korridor.bin')){const def=m.mat==='korridor'?{KORRIDOR:1}:m.mat==='boxengasse'?{PIT:1}:{BETON:1};if(HG)def.HOEHE=1;
    // Boxengasse und Vorplatz liegen auf dem Korridor (dessen Gras darunter): 4 cm anheben, sonst scheint das Gras durch (Z-Fighting)
    if(m.mat!=='korridor'){const pa=g.attributes.position;for(let v=0;v<pa.count;v++)pa.setY(v,pa.getY(v)+.04);pa.needsUpdate=true;}
    g.computeBoundingBox();sc.add(new THREE.Mesh(g,await matFuer(def,m.kachel,g.boundingBox)));
    if(SMH){const sm=new THREE.Mesh(g,SMH);sm.receiveShadow=true;sm.renderOrder=3;sc.add(sm);}}
  // Objekte
  cb&&cb('Mauern, Tribünen, Gebäude …');
  const t2=async(f,rep,o)=>tex('tex/'+sub+'/'+f+'.webp',Object.assign({srgb:true,rep},o||{}));
  const zaunC=document.createElement('canvas');zaunC.width=zaunC.height=64;const zx=zaunC.getContext('2d');zx.strokeStyle='#fff';zx.lineWidth=5;
  zx.beginPath();zx.moveTo(0,0);zx.lineTo(64,64);zx.moveTo(64,0);zx.lineTo(0,64);zx.stroke();const zaunT=new THREE.CanvasTexture(zaunC);zaunT.wrapS=zaunT.wrapT=THREE.RepeatWrapping;zaunT.repeat.set(1/.14,1/.14);
  const beton=await t2('beton_farbe',[.5,.5]);
  const fassade=await t2('boxfassade',[1/30,1/9.5]);
  const s0=(Z.laenge-(Z.pita||420)+118-4-15);fassade.offset.x=-s0/30;
  const MAT={
    beton:new THREE.MeshStandardMaterial({map:beton,color:0xe6e4df,roughness:.92}),
    bande:new THREE.MeshStandardMaterial({map:await t2('bande',[1/12,1/.85]),roughness:.6}),
    zaun:new THREE.MeshStandardMaterial({color:0x8a8d90,alphaMap:zaunT,transparent:true,opacity:.7,metalness:.6,roughness:.5,depthWrite:false}),
    pfosten:new THREE.MeshStandardMaterial({color:0x6f7377,metalness:.7,roughness:.45}),
    stahl:new THREE.MeshStandardMaterial({color:0x9aa0a6,metalness:.7,roughness:.4}),
    leitplanke:new THREE.MeshStandardMaterial({color:0xc3c8ce,metalness:.85,roughness:.3}),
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
      sel.forEach((b,n)=>{o.position.set(b[0],b[5]||0,b[1]);o.rotation.set(0,b[3],0);o.scale.setScalar(b[2]*(k?11.5:13)/A.h);o.updateMatrix();im.setMatrixAt(n,o.matrix);
        const f=.86+((n*29)%9)/50,BF=Z.baumfarbe||[1,1,1];col.setRGB(f*(.95+((n*37)%5)/60)*BF[0],f*BF[1],f*(.9+((n*13)%7)/60)*BF[2]);im.setColorAt(n,col);});
      im.castShadow=hoch&&!Z.licht;sc.add(im);});
    if(ultra){wind(mat);wind(dmat);}}
  // Schattenfänger für Autos (beide Stufen, bei Wolken blasser)
  if(!HG){const g=new THREE.PlaneGeometry(4000,4000);g.rotateX(-Math.PI/2);const sm=new THREE.Mesh(g,new THREE.ShadowMaterial({opacity:.46*(1-.55*wol)}));sm.position.y=.035;sm.receiveShadow=true;sm.renderOrder=3;sc.add(sm);}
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
const GMP={};function garageModell(k){return GMP[k]||(GMP[k]=garageModell0(k).catch(e=>{delete GMP[k];throw e;}));}
async function garageModell0(k){if(GM[k]||(S.modelle&&S.modelle[k])||(!KERN.has(k)&&!EXTRA.has(k)))return;const t=await geo(autoPfad(k)),bx=t.find(x=>x.box);GM[k]={teile:t.filter(x=>x.g),box:bx.box};}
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
      for(let s=0;s<2;s++){const o=(k*2+s)*3,sg=s?1:-1;P[o]=d.x[i];P[o+1]=.12+hAt(d.x[i],d.y[i]);P[o+2]=d.y[i];Sd[o]=nx*sg;Sd[o+2]=ny*sg;F[o]=cc[0];F[o+1]=cc[1];F[o+2]=cc[2];}
      if(k<n){const q=k*2;I.push(q,q+1,q+2,q+1,q+3,q+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('seite',new THREE.BufferAttribute(Sd,3));g.setAttribute('farbe',new THREE.BufferAttribute(F,3));g.setIndex(I);
    const m=new THREE.ShaderMaterial({uniforms:{uW:{value:.5}},transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8,
      vertexShader:'attribute vec3 seite,farbe;uniform float uW;varying vec3 vC;void main(){vC=farbe;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+seite*uW,1.);}',
      fragmentShader:'varying vec3 vC;void main(){gl_FragColor=vec4(vC,.88);}'});
    RLM=new THREE.Mesh(g,m);RLM.frustumCulled=false;RLM.renderOrder=4;S.sc.add(RLM);RLK=d.key;}
  RLM.visible=true;RLM.material.uniforms.uW.value=Math.max(.6,1.6/Math.max(.05,z));}   // halbe Breite in Metern: nah mindestens 1,2 m, sonst verschwindet sie zwischen den Pixeln

/* ---------- Kamera und Bild ---------- */
let D=500,tilt=20;const ray=()=>new THREE.Raycaster(),ebene=()=>new THREE.Plane(new THREE.Vector3(0,1,0),-(S.zielH||0));
function kamera(V){const cam=S.cam,fov=cam.fov*Math.PI/180;D=innerHeight/(2*Math.max(.05,V.z)*Math.tan(fov/2));
  const t=Math.max(0,Math.min(1,Math.log(V.z/Math.max(.01,V.fz))/Math.log(9)));tilt=14+36*t;const el=(90-tilt)*Math.PI/180;
  const fx=-Math.sin(V.rot),fy=-Math.cos(V.rot),tx=V.cx,ty=V.cy;
  const th=S.zielH=hAt(tx,ty);cam.position.set(tx-fx*D*Math.cos(el),th+D*Math.sin(el),ty-fy*D*Math.cos(el));cam.up.set(0,1,0);cam.lookAt(tx,th,ty);
  cam.near=Math.max(.5,D*.06);cam.far=D*6+5000;cam.setViewOffset(innerWidth,innerHeight,innerWidth/2-V.ox,innerHeight/2-V.oy,innerWidth,innerHeight);cam.updateProjectionMatrix();
  S.sc.fog.near=D*1.6+300;S.sc.fog.far=D*7+4000;
  const dl=S.dl;dl.target.position.set(tx,th,ty);dl.position.set(tx+S.sun.x*600,th+S.sun.y*600,ty+S.sun.z*600);
  if(dl.castShadow){const e=Math.min(900,D*.9+30),sc_=dl.shadow.camera;sc_.left=-e;sc_.right=e;sc_.top=e;sc_.bottom=-e;sc_.near=10;sc_.far=1400;sc_.updateProjectionMatrix();}}
function proj(x,y){const v=new THREE.Vector3(x,hAt(x,y),y).project(S.cam);return [(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight];}
function unproj(sx,sy){const r=ray();r.setFromCamera(new THREE.Vector2(sx/innerWidth*2-1,1-sy/innerHeight*2),S.cam);const p=new THREE.Vector3();
  if(!r.ray.intersectPlane(ebene(),p)){return [S.cam.position.x,S.cam.position.z];}return [p.x,p.z];}
function render(V,R,carScale){if(!S.on)return;S.zeit.value=performance.now()/1000;kamera(V);
  if(R){const seen=new Set();
    for(const c of R.cars){let g=S.autos.get(c);if(!g){g=auto(c);S.autos.set(c,g);S.sc.add(g);}seen.add(c);
      const kl=c.K.L/g.userData.L,kw=c.K.w/g.userData.W,vs=Math.max(1,Math.min(2.4,9/(c.K.L*V.z)));
      // in der Luft: Höhe, Nicken (bis zum Überschlag) und Rollen; sonst nur die Fahrtrichtung
      const h0=hAt(c.P[0],c.P[1]);
      if(c.air||g.userData.air){g.rotation.order='YZX';g.rotation.set(c.air?c.roll||0:0,-c.hd,c.air?c.pitch||0:0);g.position.set(c.P[0],h0+(c.air?((c.z||0)+.7*Math.abs(Math.sin(c.pitch||0)))*vs:0),c.P[1]);g.userData.air=!!c.air;}
      else{g.position.set(c.P[0],h0,c.P[1]);const ng=neig(c.P[0],c.P[1],c.hd,c.K.L*vs);if(ng){g.rotation.order='YZX';g.rotation.set(ng[0],-c.hd,ng[1]);}else g.rotation.y=-c.hd;}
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
    if(f.k==='p'){if(m>=FXN)continue;P2[m*3]=f.x;P2[m*3+1]=.18+q*.3+hAt(f.x,f.y);P2[m*3+2]=f.y;S2[m]=.32;C2[m*4]=1;C2[m*4+1]=.78;C2[m*4+2]=.42;C2[m*4+3]=(1-q)*.95;m++;continue;}
    if(n>=FXN)continue;
    if(f.k==='b'){if(nb>=FXN)continue;const c=TMP.set(f.col||'#151515');P3[nb*3]=f.x;P3[nb*3+1]=.1+hAt(f.x,f.y);P3[nb*3+2]=f.y;S3[nb]=f.sz*.75;C3[nb*4]=c.r*.8;C3[nb*4+1]=c.g*.8;C3[nb*4+2]=c.b*.8;C3[nb*4+3]=Math.min(1,(1-q)*4);nb++;continue;}
    const c=FXC[f.k]||FXC.s;P1[n*3]=f.x;P1[n*3+1]=.35+(f.r||1)*.4+hAt(f.x,f.y);P1[n*3+2]=f.y;S1[n]=(f.r||1)*2.2;C1[n*4]=c[0];C1[n*4+1]=c[1];C1[n*4+2]=c[2];C1[n*4+3]=(1-q)*(f.k==='s'?.42:.5);n++;}
  for(const G of [pn,pa,pb])for(const k of ['position','aS','aC'])G.attributes[k].needsUpdate=true;pn.setDrawRange(0,n);pa.setDrawRange(0,m);pb.setDrawRange(0,nb);
  const uH=S.r.getDrawingBufferSize(new THREE.Vector2()).y/(2*Math.tan(S.cam.fov*Math.PI/360));S.fxN.material.uniforms.uH.value=uH;S.fxA.material.uniforms.uH.value=uH;S.fxB.material.uniforms.uH.value=uH;
  // Reifenspuren: nur neue Segmente aus dem Ringpuffer übernehmen
  const K=T.SK,g=S.skM.geometry,a=g.attributes.position.array;if((K.t||0)<S.skT){S.skT=0;g.setDrawRange(0,0);}
  let neu=Math.min(SKN,(K.t||0)-S.skT);if(neu>0){for(let j=0;j<neu;j++){const k=(K.i-neu+j+SKN)%SKN,o=k*4,x1=K.a[o],y1=K.a[o+1],x2=K.a[o+2],y2=K.a[o+3];
      let nx=-(y2-y1),ny=x2-x1;const l=Math.hypot(nx,ny)||1;nx=nx/l*.15;ny=ny/l*.15;const b=k*12,Y=.045+hAt(x1,y1),Y2=.045+hAt(x2,y2);
      a[b]=x1-nx;a[b+1]=Y;a[b+2]=y1-ny;a[b+3]=x1+nx;a[b+4]=Y;a[b+5]=y1+ny;a[b+6]=x2+nx;a[b+7]=Y2;a[b+8]=y2+ny;a[b+9]=x2-nx;a[b+10]=Y2;a[b+11]=y2-ny;}
    S.skT=K.t;g.attributes.position.needsUpdate=true;g.setDrawRange(0,K.n*6);}}
// weicher Schatten unter jedem Auto (bleibt beim Abheben am Boden und wird kleiner)
function blob(c,vs,z,key){key=key||c;let b=S.blobs.get(key);if(!b){b=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0,map:S.blobT,transparent:true,depthWrite:false,opacity:.3}));b.renderOrder=4;S.sc.add(b);S.blobs.set(key,b);}
  const k=1/(1+z*.12),bx=c.P?c.P[0]:0,by=c.P?c.P[1]:0,ng=neig(bx,by,c.hd,c.K.L*vs);b.position.set(bx,.05+hAt(bx,by),by);if(ng){b.rotation.order='YZX';b.rotation.set(ng[0],-c.hd,ng[1]);}else b.rotation.y=-c.hd;b.scale.set(c.K.L*1.25*vs*k,1,c.K.w*1.6*vs*k);b.material.opacity=.3*k;return b;}
/* ---------- Safety Car: silberner GT mit grünem Streifen und orangem Lichtbalken (eigenes Modell, sobald sc.bin im Paket liegt) ---------- */
function scAuto(){const fake={team:{col:'#c6c9ce',c2:'#0f8f6f',c3:'#f2f2f2',mu:1,ak:0,fz:2,gl:2},K:{k:'g',L:4.6,w:1.95,n:'GT3'},cls:'GT3',me:0};
  const R=window.TCC&&TCC.R,mk=R&&/^F/.test(R.ser)?'sc':'sc_sls';fake.K.k='sc';fake.K.mk=mk;   // Formelserien: Aston Martin, sonst Mercedes SLS
  const g=auto(fake);g.userData.ring.visible=false;const b=(modell(fake)||{box:[[-2.3,0,-1],[2.3,1.3,1]]}).box;
  const L1=new THREE.MeshStandardMaterial({color:0x331a00,emissive:0xff9a00,emissiveIntensity:0}),L2=L1.clone(),bar=new THREE.Group();
  bar.add(teil(new THREE.BoxGeometry(.28,.09,.5),L1,0,0,.27));bar.add(teil(new THREE.BoxGeometry(.28,.09,.5),L2,0,0,-.27));bar.add(teil(new THREE.BoxGeometry(.3,.05,1.1),new THREE.MeshStandardMaterial({color:0x111111}),0,-.06,0));
  bar.position.set((b[0][0]+b[1][0])/2-.25,b[1][1]+.06,0);g.add(bar);g.userData.lb=[L1,L2];return g;}
function scRender(R,V){const SC=R&&R.sc;if(!SC||!SC.P){if(S.scG)S.scG.visible=false;const b=S.blobs&&S.blobs.get('sc');if(b){S.sc.remove(b);S.blobs.delete('sc');}return;}
  if(!S.scG){S.scG=scAuto();S.sc.add(S.scG);}const g=S.scG,kl=4.6/g.userData.L,kw=1.95/g.userData.W,vs=Math.max(1,Math.min(2.4,9/(4.6*V.z)));
  g.visible=true;g.position.set(SC.P[0],hAt(SC.P[0],SC.P[1]),SC.P[1]);{const ng=neig(SC.P[0],SC.P[1],SC.hd,4.6*vs);if(ng){g.rotation.order='YZX';g.rotation.set(ng[0],-SC.hd,ng[1]);}else g.rotation.y=-SC.hd;}g.scale.set(kl*vs,kl*vs,kw*vs);const bl=Math.floor(performance.now()/260)%2;g.userData.lb[0].emissiveIntensity=bl?3:.1;g.userData.lb[1].emissiveIntensity=bl?.1:3;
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
// Hoch: Umgebungsverdeckung (aus der Tiefe, halbe Auflösung), Wolkenschatten, Luftperspektive, Wetter-Farbgebung
const AO_F='uniform sampler2D tD;uniform vec2 px;uniform mat4 pInv;uniform float P11,asp;varying vec2 vUv;'+
  'vec3 vp(vec2 uv){float d=texture2DLodEXT(tD,uv,0.).r;vec4 v=pInv*vec4(uv*2.-1.,d*2.-1.,1.);return v.xyz/v.w;}'+
  'float h12(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}'+
  'void main(){if(texture2D(tD,vUv).r>.99999){gl_FragColor=vec4(1.);return;}'+
  'vec3 P=vp(vUv),pr=vp(vUv+vec2(px.x,0.))-P,pl=P-vp(vUv-vec2(px.x,0.)),pu=vp(vUv+vec2(0.,px.y))-P,pd=P-vp(vUv-vec2(0.,px.y));'+
  'vec3 n=normalize(cross(abs(pr.z)<abs(pl.z)?pr:pl,abs(pu.z)<abs(pd.z)?pu:pd));'+
  'float z=-P.z,R=clamp(z*.024,.6,32.),rs=R*P11*.5/z,an=h12(gl_FragCoord.xy)*6.2832,s=0.;'+
  'for(int i=0;i<14;i++){float t=(float(i)+.5)/14.,a=an+t*21.;vec2 o=vec2(cos(a)*asp,sin(a))*(.15+.85*t)*rs;'+
  'vec3 v=vp(vUv+o)-P;float vv=dot(v,v);s+=max(0.,dot(v,n)*inversesqrt(vv+1e-6)-.12)*clamp(1.-vv/(R*R),0.,1.);}'+
  'gl_FragColor=vec4(vec3(clamp(1.-1.9*s/14.,0.,1.)),1.);}';
const COMP_U='uniform sampler2D t,tb,tA,tD;uniform float bl,uZeit,uCS,uTh,uHz,uWol;uniform vec2 px,pa;uniform mat4 pInv,vInv;uniform vec3 uSun,uHzC,uSunC;varying vec2 vUv;'+
  'float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}'+
  'float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return s;}'+
  'float lz(vec2 uv){float d=texture2DLodEXT(tD,uv,0.).r;vec4 v=pInv*vec4(uv*2.-1.,d*2.-1.,1.);return -v.z/v.w;}'+
  'void main(){vec3 c=texture2D(t,vUv).rgb;'+
  'vec3 nb=texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb;c=max(c+(c-nb*.25)*.4,0.);'+
  'float d=texture2D(tD,vUv).r;if(d<.99999){vec4 v4=pInv*vec4(vUv*2.-1.,d*2.-1.,1.);vec3 P=v4.xyz/v4.w;float z=-P.z;'+
  'float ws=0.,ao=0.;for(int i=0;i<9;i++){vec2 o=vec2(float(i-(i/3)*3)-1.,float(i/3)-1.)*pa;float w=exp(-abs(lz(vUv+o)-z)/(.025*z+.05));ao+=texture2DLodEXT(tA,vUv+o,0.).r*w;ws+=w;}ao/=max(ws,1e-4);'+
  'float l0=dot(c,vec3(.2126,.7152,.0722));c*=mix(1.,ao,.85);'+
  'vec3 W=(vInv*vec4(P,1.)).xyz,cam=vInv[3].xyz,vd=normalize(W-cam);'+
  'vec2 cp=(W.xz+uSun.xz/max(uSun.y,.25)*(700.-W.y))/1100.+uZeit*vec2(.0042,.0019);float cl=smoothstep(uTh,uTh+.2,fbm(cp));'+
  'c*=1.-uCS*cl*smoothstep(.03,.3,l0);'+
  'float hz=(1.-exp(-length(P)*uHz))*(.75+.25*clamp(1.-W.y/300.,0.,1.));vec3 hc=mix(uHzC,uSunC,pow(max(dot(vd,uSun),0.),5.)*.7);c=mix(c,hc,hz*.55);}'+
  'c+=texture2D(tb,vUv).rgb*bl;'+
  'c=mix(c,c*c*(3.-2.*c),.2);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.12-.18*uWol);c*=mix(vec3(.96,.99,1.04),vec3(1.04,1.,.95),smoothstep(.2,.8,l))*mix(vec3(1.),vec3(.97,.99,1.03),uWol);'+
  'vec2 v=vUv-.5;c*=1.-.3*pow(clamp(length(v*vec2(1.15,1.))*1.35,0.,1.),2.4);'+
  'c+=(hs(gl_FragCoord.xy+fract(uZeit)*61.)-.5)/255.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}';
function postInit(){S.pp=null;const r=S.r;if(!r.capabilities.isWebGL2||!THREE.WebGLMultisampleRenderTarget)return;
  const v=r.getDrawingBufferSize(new THREE.Vector2()),w=v.x,h=v.y,rt=new THREE.WebGLMultisampleRenderTarget(w,h,{samples:4});rt.texture.encoding=THREE.sRGBEncoding;
  if(S.ultra){rt.depthTexture=new THREE.DepthTexture(w,h);rt.depthTexture.type=THREE.UnsignedIntType;rt.depthTexture.format=THREE.DepthFormat;}
  const bloom=S.stufe==='h'||S.ultra,o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter},b1=new THREE.WebGLRenderTarget(Math.max(1,w>>2),Math.max(1,h>>2),o),b2=b1.clone();
  const M=(f,u)=>new THREE.ShaderMaterial({uniforms:u,vertexShader:QV,fragmentShader:f,depthTest:false,depthWrite:false});
  const hell=M(HELL,{t:{value:rt.texture},px:{value:new THREE.Vector2(1/w,1/h)}}),bx=M(BLUR,{t:{value:b1.texture},d:{value:new THREE.Vector2(1/(w>>2),0)}}),by=M(BLUR,{t:{value:b2.texture},d:{value:new THREE.Vector2(0,1/(h>>2))}});
  const comp=M(COMP,{t:{value:rt.texture},tb:{value:b1.texture},bl:{value:bloom?.6:0},px:{value:new THREE.Vector2(1/w,1/h)}});
  const q=new THREE.Scene(),mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),comp);mesh.frustumCulled=false;q.add(mesh);
  S.pp={rt,b1,b2,hell,bx,by,comp,q,mesh,oc:new THREE.OrthographicCamera(-1,1,1,-1,0,1),bloom,w,h};
  if(S.ultra){const ao=new THREE.WebGLRenderTarget(Math.max(1,w>>1),Math.max(1,h>>1),o),pv=new THREE.Vector2(1/w,1/h);
    const aoM=M(AO_F,{tD:{value:rt.depthTexture},px:{value:pv},pInv:{value:new THREE.Matrix4()},P11:{value:1},asp:{value:h/w}});
    const wol=S.wol||0;
    const cu=M(COMP_U,{t:{value:rt.texture},tb:{value:b1.texture},tA:{value:ao.texture},tD:{value:rt.depthTexture},bl:{value:.55},px:{value:pv},pa:{value:new THREE.Vector2(2/w,2/h)},
      pInv:aoM.uniforms.pInv,vInv:{value:new THREE.Matrix4()},uZeit:S.zeit,uCS:{value:.36*(1-Math.pow(Math.max(0,(wol-.6)/.4),1.5))},uTh:{value:.66-.36*wol},uHz:{value:(1+wol*.8)/12000},uWol:{value:wol},
      uSun:{value:S.sun.clone()},uHzC:{value:new THREE.Vector3(.66,.74,.84).lerp(new THREE.Vector3(.72,.74,.76),wol)},uSunC:{value:new THREE.Vector3(.98,.88,.72).lerp(new THREE.Vector3(.8,.8,.8),wol)}});
    Object.assign(S.pp,{ao,aoM,cu});S.pp.comp=cu;}}
function postGroesse(){const P=S.pp;if(!P)return;const v=S.r.getDrawingBufferSize(new THREE.Vector2()),w=v.x,h=v.y;if(w===P.w&&h===P.h)return;P.w=w;P.h=h;
  P.rt.setSize(w,h);if(P.ao){P.ao.setSize(Math.max(1,w>>1),Math.max(1,h>>1));P.aoM.uniforms.px.value.set(1/w,1/h);P.aoM.uniforms.asp.value=h/w;P.cu.uniforms.pa.value.set(2/w,2/h);}P.b1.setSize(Math.max(1,w>>2),Math.max(1,h>>2));P.b2.setSize(Math.max(1,w>>2),Math.max(1,h>>2));P.hell.uniforms.px.value.set(1/w,1/h);P.comp.uniforms.px.value.set(1/w,1/h);P.bx.uniforms.d.value.set(1/(w>>2),0);P.by.uniforms.d.value.set(0,1/(h>>2));}
function zeichnen(){const P=S.pp,r=S.r;if(!P){r.render(S.sc,S.cam);return;}postGroesse();
  r.setRenderTarget(P.rt);r.render(S.sc,S.cam);
  if(P.ao){const cm=S.cam;P.aoM.uniforms.pInv.value.copy(cm.projectionMatrixInverse);P.aoM.uniforms.P11.value=cm.projectionMatrix.elements[5];P.cu.uniforms.vInv.value.copy(cm.matrixWorld);
    P.mesh.material=P.aoM;r.setRenderTarget(P.ao);r.render(P.q,P.oc);}
  if(P.bloom){P.mesh.material=P.hell;r.setRenderTarget(P.b1);r.render(P.q,P.oc);P.mesh.material=P.bx;r.setRenderTarget(P.b2);r.render(P.q,P.oc);P.mesh.material=P.by;r.setRenderTarget(P.b1);r.render(P.q,P.oc);}
  P.mesh.material=P.comp;r.setRenderTarget(null);r.render(P.q,P.oc);}
function neuLack(){for(const [c,g] of S.autos){S.sc&&S.sc.remove(g);S.autos.delete(c);}if(S.blobs)for(const [c,b] of S.blobs){S.sc.remove(b);S.blobs.delete(c);}}
function menueLicht(r){const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,1024);
  g.addColorStop(0,'#3a404c');g.addColorStop(.45,'#14171d');g.addColorStop(.55,'#0a0b0e');g.addColorStop(1,'#020203');x.fillStyle=g;x.fillRect(0,0,2048,1024);
  // Softboxen (weiß), ein roter und ein blauer Streifen, Bodenreflex
  const box=(X,Y,W,H,f,a)=>{const q=x.createLinearGradient(X,Y,X,Y+H);q.addColorStop(0,f);q.addColorStop(1,f);x.globalAlpha=a;x.fillStyle=q;x.fillRect(X,Y,W,H);x.globalAlpha=1;};
  box(260,120,420,90,'#ffffff',1);box(900,80,520,70,'#ffffff',1);box(1620,150,260,120,'#f4f7ff',.95);box(60,330,180,260,'#e8eefc',.55);
  box(1290,300,500,230,'#cfd8e8',.85);box(1390,250,300,40,'#ffffff',1);box(0,470,2048,18,'#ff2a1a',.55);box(1180,380,700,26,'#4f7dff',.45);box(0,640,2048,4,'#ffffff',.12);
  const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;const pm=new THREE.PMREMGenerator(r),e=pm.fromEquirectangular(t).texture;pm.dispose();t.dispose();return e;}
/* ---------- Hauptmenü: 3D-Bühne hinter den großen Kacheln (dein Auto, zwei Autos, Garage, Zahnrad) ---------- */
// Spiegelnder Studioboden (Reflector-Prinzip: virtuelle Kamera unter dem Boden, projizierte Textur), Spots, Lichtleisten, Staub.
async function menue(cv){await ladeThree();const T_=THREE;
  const r=new T_.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));
  r.outputEncoding=T_.sRGBEncoding;r.toneMapping=T_.ACESFilmicToneMapping;r.toneMappingExposure=0;r.shadowMap.enabled=true;r.shadowMap.type=T_.PCFSoftShadowMap;
  // Schatten nur neu rechnen, wenn sich etwas bewegt (Autos und Licht stehen still); sonst entstand er zweimal pro Bild (Spiegel und Bild)
  r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true;
  const sc=new T_.Scene();sc.background=new T_.Color(0x040507);sc.fog=new T_.FogExp2(0x040507,.026);sc.environment=menueLicht(r);
  const cam=new T_.PerspectiveCamera(26,1,.1,300);
  sc.add(new T_.HemisphereLight(0x9fb4d8,0x08080a,.28));
  const key=new T_.SpotLight(0xfff4e8,2.4,46,Math.PI/7.5,.6,1.1);key.position.set(2.5,12,5.5);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.radius=4;sc.add(key);sc.add(key.target);
  const rimR=new T_.SpotLight(0xff2414,2.2,34,Math.PI/6,.75,1.4);rimR.position.set(-8,3.2,-5);sc.add(rimR);sc.add(rimR.target);
  const rimB=new T_.SpotLight(0x5b86ff,1.5,34,Math.PI/6,.75,1.4);rimB.position.set(8,4.5,-6.5);sc.add(rimB);sc.add(rimB.target);
  // Lichtleisten an der Decke (spiegeln sich im Lack und im Boden)
  const leiste=new T_.MeshBasicMaterial({color:0xffffff,toneMapped:false}),lg=new T_.BoxGeometry(.16,.05,11);
  [-3.2,0,3.2].forEach(x=>{const m=new T_.Mesh(lg,leiste);m.position.set(x,7.2,-1);sc.add(m);});
  const rotL=new T_.Mesh(new T_.BoxGeometry(70,.035,.035),new T_.MeshBasicMaterial({color:0xb3170c,toneMapped:false}));rotL.position.set(0,.02,-17);sc.add(rotL);
  // Spiegelboden
  const rt=new T_.WebGLRenderTarget(1024,1024,{minFilter:T_.LinearFilter,magFilter:T_.LinearFilter,format:T_.RGBAFormat});
  const tm=new T_.Matrix4(),vc=new T_.PerspectiveCamera(),nrm=new T_.Vector3(0,1,0),cp=new T_.Vector3(),la=new T_.Vector3(),rm=new T_.Matrix4(),vw=new T_.Vector3(),tg=new T_.Vector3();
  const boden=new T_.Mesh(new T_.PlaneGeometry(80,80),new T_.ShaderMaterial({toneMapped:false,fog:false,uniforms:{tRef:{value:rt.texture},uTM:{value:tm},uCam:{value:new T_.Vector3()}},
    vertexShader:'uniform mat4 uTM;varying vec4 vU;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=uTM*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'uniform sampler2D tRef;uniform vec3 uCam;varying vec4 vU;varying vec3 vW;'+
      'void main(){vec2 uv=vU.xy/vU.w;vec3 rf=texture2D(tRef,uv).rgb*.36;rf+=(texture2D(tRef,uv+vec2(.0025,0.)).rgb+texture2D(tRef,uv-vec2(.0025,0.)).rgb+texture2D(tRef,uv+vec2(0.,.004)).rgb+texture2D(tRef,uv-vec2(0.,.004)).rgb)*.16;'+
      'float d=length(vW.xz-vec2(0.,-1.));float fd=smoothstep(16.,2.5,d);vec3 v=normalize(uCam-vW);float fr=.16+.6*pow(1.-max(v.y,0.),3.);'+
      'vec2 g=abs(fract(vW.xz*.25)-.5);float ln=smoothstep(.485,.5,max(g.x,g.y))*.05*fd;'+
      'vec3 c=vec3(.010,.011,.014)*(.5+.5*fd)+vec3(.30,.02,.01)*.05*smoothstep(10.,0.,d)+rf*fr*fd+vec3(ln);'+
      'gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'}));
  boden.rotation.x=-Math.PI/2;sc.add(boden);
  const schatten=new T_.Mesh(new T_.PlaneGeometry(40,40),new T_.ShadowMaterial({opacity:.55}));schatten.rotation.x=-Math.PI/2;schatten.position.y=.003;schatten.receiveShadow=true;sc.add(schatten);
  function spiegeln(){cp.setFromMatrixPosition(cam.matrixWorld);rm.extractRotation(cam.matrixWorld);la.set(0,0,-1).applyMatrix4(rm).add(cp);
    vw.copy(cp).negate().reflect(nrm).negate();tg.copy(la).negate().reflect(nrm).negate();
    vc.position.copy(vw);vc.up.set(0,1,0).applyMatrix4(rm).reflect(nrm);vc.lookAt(tg);vc.far=cam.far;vc.updateMatrixWorld();vc.projectionMatrix.copy(cam.projectionMatrix);
    tm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);tm.multiply(vc.projectionMatrix);tm.multiply(vc.matrixWorldInverse);tm.multiply(boden.matrixWorld);
    boden.material.uniforms.uCam.value.copy(cp);boden.visible=schatten.visible=staub.visible=false;r.setRenderTarget(rt);r.clear();r.render(sc,vc);r.setRenderTarget(null);boden.visible=schatten.visible=staub.visible=true;}
  // Staub im Scheinwerferlicht
  const SN=420,sp=new Float32Array(SN*3);for(let i=0;i<SN;i++){sp[i*3]=(Math.random()-.5)*14;sp[i*3+1]=Math.random()*7;sp[i*3+2]=(Math.random()-.5)*10-1;}
  const sgeo=new T_.BufferGeometry();sgeo.setAttribute('position',new T_.BufferAttribute(sp,3));
  const dc=document.createElement('canvas');dc.width=dc.height=32;const dx=dc.getContext('2d'),dg=dx.createRadialGradient(16,16,0,16,16,16);dg.addColorStop(0,'rgba(255,255,255,1)');dg.addColorStop(1,'rgba(255,255,255,0)');dx.fillStyle=dg;dx.fillRect(0,0,32,32);
  const staub=new T_.Points(sgeo,new T_.PointsMaterial({size:.05,map:new T_.CanvasTexture(dc),transparent:true,opacity:.35,depthWrite:false,blending:T_.AdditiveBlending,color:0xd8e2ff}));sc.add(staub);
  // Lichtkegel (weiche Fächer) vom Spot
  const kc=document.createElement('canvas');kc.width=64;kc.height=256;const kx=kc.getContext('2d'),kg=kx.createLinearGradient(0,0,0,256);kg.addColorStop(0,'rgba(255,255,255,.0)');kg.addColorStop(.15,'rgba(255,255,255,.55)');kg.addColorStop(1,'rgba(255,255,255,0)');kx.fillStyle=kg;kx.fillRect(0,0,64,256);
  const kh=kx.createLinearGradient(0,0,64,0);kh.addColorStop(0,'rgba(0,0,0,1)');kh.addColorStop(.5,'rgba(0,0,0,0)');kh.addColorStop(1,'rgba(0,0,0,1)');kx.globalCompositeOperation='destination-out';kx.fillStyle=kh;kx.fillRect(0,0,64,256);
  const kegel=new T_.Mesh(new T_.ConeGeometry(3.4,11,48,1,true),new T_.MeshBasicMaterial({map:new T_.CanvasTexture(kc),transparent:true,opacity:.075,depthWrite:false,blending:T_.AdditiveBlending,side:T_.DoubleSide,color:0xfff2e0,fog:false}));
  kegel.position.set(0,5.6,0);sc.add(kegel);
  // Zahnrad (Einstellungen): Zahnprofil als Shape, extrudiert mit Fase
  function zahnrad(R,z,dicke,loch){const s=new T_.Shape(),h=R*.16,n=z*4;for(let k=0;k<=n;k++){const a=k/n*Math.PI*2,q=k%4,rr=(q===1||q===2)?R+h:R-h*.15;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;k?s.lineTo(x,y):s.moveTo(x,y);}
    const lo=new T_.Path();lo.absarc(0,0,R*loch,0,Math.PI*2,true);s.holes.push(lo);
    for(let k=0;k<6;k++){const a=k/6*Math.PI*2,p=new T_.Path();p.absarc(Math.cos(a)*R*.62,Math.sin(a)*R*.62,R*.13,0,Math.PI*2,true);s.holes.push(p);}
    const g=new T_.ExtrudeGeometry(s,{depth:dicke,bevelEnabled:true,bevelThickness:dicke*.18,bevelSize:R*.025,bevelSegments:3,curveSegments:10});g.translate(0,0,-dicke/2);return g;}
  const chrom=new T_.MeshStandardMaterial({color:0xf2f5fa,metalness:1,roughness:.2,envMapIntensity:2.4}),stahl=new T_.MeshStandardMaterial({color:0x9aa3b0,metalness:1,roughness:.34,envMapIntensity:2}),
    rotM=new T_.MeshStandardMaterial({color:0xe10600,metalness:.6,roughness:.28,emissive:0x300000});
  const GZ=new T_.Group(),z1=new T_.Mesh(zahnrad(1.75,16,.42,.34),chrom),z2=new T_.Mesh(zahnrad(1.02,9,.36,.3),stahl),z3=new T_.Mesh(zahnrad(.62,6,.3,.28),chrom);
  const nabe=new T_.Mesh(new T_.CylinderGeometry(.42,.42,.62,48),chrom),ring=new T_.Mesh(new T_.TorusGeometry(.5,.06,16,64),rotM);nabe.rotation.x=Math.PI/2;ring.position.z=.27;z1.add(nabe,ring);
  z1.position.set(0,2.05,0);z2.position.set(2.62,1.2,.12);z3.position.set(-2.18,.82,-.1);GZ.scale.setScalar(.8);[z1,z2,z3].forEach(m=>{m.castShadow=true;GZ.add(m);});GZ.visible=false;sc.add(GZ);
  // Autos
  const A=[null,null],AK=['',''];
  // nacheinander pro Platz, damit gleichzeitige Aufrufe keine doppelten Autos bauen
  const AP=[Promise.resolve(),Promise.resolve()];
  function autoSetz(n,s){return AP[n]=AP[n].then(()=>autoSetz0(n,s)).catch(e=>{console.warn('Menü-Auto:',e);return null;});}
  async function autoSetz0(n,s){if(!s){if(A[n])A[n].visible=false;return null;}
    const k=window.TCC&&TCC.modelKey?TCC.modelKey(s.kl,s.fz):'f1',sig=k+'|'+JSON.stringify(s);if(AK[n]===sig&&A[n])return A[n];
    await garageModell(k).catch(()=>{});
    if(A[n]){sc.remove(A[n]);}
    const g=auto({K:{k:/^F/.test(s.kl)?'f':'g',n:s.kl,L:s.L,w:s.W,mk:k},cls:s.kl,team:s});g.userData.ring.visible=false;
    const f=s.L/g.userData.L;g.scale.set(f,f,s.W/g.userData.W);g.traverse(o=>{if(o.isMesh)o.castShadow=true;});finish(g,s);sc.add(g);A[n]=g;AK[n]=sig;r.shadowMap.needsUpdate=true;return g;}
  // Bühnen: Kamera (Abstand, Höhe, Winkel), Autos, Zahnrad
  const B={start:{},solo:{d:11,h:2.1,yaw:.78,ziel:[0,.6,0],autos:1},frei:{d:10.2,h:1.45,yaw:1.05,ziel:[0,.5,0],autos:1},solokar:{d:12,h:3.1,yaw:.5,ziel:[0,.6,0],autos:1},
    multi:{d:15.5,h:2.5,yaw:1.12,ziel:[0,.6,0],autos:2},garage:{d:7.4,h:1,yaw:1.32,ziel:[.9,.45,0],autos:1},opt:{d:16,h:2.4,yaw:.08,ziel:[0,1.55,0],gz:1}};
  const M={b:'',vis:0,ziel:0,stop:false,t:0,yaw:0,sp:[null,null],last:performance.now(),hoch:.64,wech:0};
  function groesse(){const w=cv.clientWidth||innerWidth,h=cv.clientHeight||innerHeight;r.setSize(w,h,false);cam.aspect=w/h;
    // Auto über den Kacheln zeigen: Bildmitte nach oben schieben
    cam.setViewOffset(w,h,0,h*(M.hoch-.5),w,h);cam.updateProjectionMatrix();}
  addEventListener('resize',groesse);groesse();
  async function anordnen(b){const st=B[b]||{};GZ.visible=!!st.gz;
    if(st.autos){const a=await autoSetz(0,M.sp[0]);const b2=st.autos>1?await autoSetz(1,M.sp[1]||M.sp[0]):(autoSetz(1,null),null);
      if(a){a.visible=true;a.position.set(st.autos>1?.7:0,0,st.autos>1?2.15:0);a.rotation.y=st.autos>1?-.1:0;}
      if(b2){b2.visible=true;b2.position.set(-.9,0,-2.15);b2.rotation.y=.1;}}
    else{autoSetz(0,null);autoSetz(1,null);}
    key.target.position.set(0,0,0);rimR.target.position.set(0,.5,0);rimB.target.position.set(0,.5,0);kegel.visible=!st.gz;r.shadowMap.needsUpdate=true;}
  // höchstens etwa 60 Bilder pro Sekunde, auch auf 120/144-Hz-Bildschirmen (die Bühne bewegt sich langsam)
  function loop(t){if(M.stop)return;requestAnimationFrame(loop);if(t-M.last<12)return;const dt=Math.min(.05,(t-M.last)/1000);M.last=t;
    M.t+=dt;M.vis+=(M.ziel-M.vis)*Math.min(1,dt*(M.ziel>M.vis?3.2:7));r.toneMappingExposure=1.12*M.vis;if(M.ziel===0&&M.vis<.004){M.vis=0;return;}
    const st=B[M.b]||B.solo;if(!st.d)return;
    // langsame Kamerafahrt: leichtes Kreisen und Atmen, nach dem Wechsel ein kurzer Zoom
    M.wech=Math.max(0,M.wech-dt*.9);const e=M.wech*M.wech,yaw=st.yaw+Math.sin(M.t*.12)*.16+e*.35,d=st.d*(1+e*.22),h=st.h+Math.sin(M.t*.17)*.12+e*.6;
    cam.position.set(st.ziel[0]+Math.sin(yaw)*d,h,st.ziel[2]+Math.cos(yaw)*d);cam.lookAt(st.ziel[0],st.ziel[1],st.ziel[2]);
    if(st.gz){r.shadowMap.needsUpdate=true;z1.rotation.z=M.t*.35;z2.rotation.z=-M.t*.35*16/9+.17;z3.rotation.z=-M.t*.35*16/6+.1;GZ.rotation.y=Math.sin(M.t*.25)*.25;}
    const p=sgeo.attributes.position.array;for(let i=0;i<SN;i++){p[i*3+1]+=dt*(.05+(i%7)*.012);p[i*3]+=Math.sin(M.t*.3+i)*dt*.03;if(p[i*3+1]>7)p[i*3+1]=0;}sgeo.attributes.position.needsUpdate=true;
    const w=cv.clientWidth,h2=cv.clientHeight;if(w&&(Math.abs(r.domElement.width-w*r.getPixelRatio())>1||Math.abs(r.domElement.height-h2*r.getPixelRatio())>1))groesse();
    spiegeln();r.render(sc,cam);}
  requestAnimationFrame(loop);
  return {
    // b: Bühne ('' = aus), sp: [dein Auto, zweites Auto] im Garagen-Format {kl,fz,col,c2,c3,mu,ak,mv,gl,fe,L,W}
    async zeige(b,sp){if(sp)M.sp=sp;if(!b||!B[b]||!B[b].d){M.ziel=0;M.b2=b;return;}
      if(b===M.b&&M.ziel>0)return;M.b2=b;
      if(M.vis>.05){M.ziel=0;await new Promise(ok=>setTimeout(ok,170));}if(M.b2!==b)return;
      await anordnen(b);if(M.b2!==b)return;M.b=b;M.wech=1;M.ziel=1;},
    vorladen(sp){M.sp=sp;return Promise.all(sp.map(x=>garageModell(window.TCC&&TCC.modelKey?TCC.modelKey(x.kl,x.fz):'f1').catch(()=>{})));},
    hoehe(f){M.hoch=f;groesse();},
    stop(){M.stop=true;removeEventListener('resize',groesse);try{r.dispose();r.forceContextLoss();}catch(e){}}};}
window.TC3D={get _S(){return S;},MUSTER,basis:BASIS,status,installieren,entfernen,starten,aus,an,gebaut,render,linie,proj,unproj,garage,menue,neuLack,get aktiv(){return S.on;},get stufe(){return S.stufe;}};
})();
