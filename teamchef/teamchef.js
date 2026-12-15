/* GFL Teamchef: Top-Down-Rennmanager auf dem Albert Park Circuit (Beta).
   Eigene Simulation: jedes Auto fährt entlang der Strecke (s = Weg, d = seitlicher Versatz zur Mitte). Das Tempo kommt aus
   Kurvenradius, Reifen, Schäden und Windschatten, gebremst wird mit einer echten Bremsweg-Rechnung (Abtrieb wächst mit v²).
   Kontakte werden mit Rechteck-Hitboxen in Weltkoordinaten geprüft; Schaden je Zone: vorne (Frontflügel/Front), hinten
   (Heck, Dreher-Gefahr), Seite (Reifenschaden). Zufall ist geseedet, damit ein späterer Mehrspieler-Modus gleich rechnen kann. */
(function(){'use strict';
const T=TCT,W=T.W,N=T.N,C=T.C,NX=T.NX,NY=T.NY,H=T.H,CU=T.CU,LEN=T.LEN,LIM=T.LIM,CORNER=T.CORNER,KERB=T.KERB;
const GRD=T.GR||new Float32Array(N),KVW=T.KV||new Float32Array(N);   // Gelände: Steigung und Wölbung je Stützpunkt (0 auf flachen Strecken)
const G=9.81,DT=1/120,STEP=LEN/N,HW=W/2,NS=60,LA=190,PIT0=LEN-T.PITA,PITL=T.PITL,PITV=22.2;
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const sMod=s=>((s%LEN)+LEN)%LEN;
const wrapD=x=>{x=((x%LEN)+LEN)%LEN;return x>LEN/2?x-LEN:x;};
const adiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
const idx=s=>Math.floor(sMod(s)/STEP)%N;
const pRel=s=>sMod(s-PIT0);
const pitW=r=>r>=PITL?0:clamp(Math.min(r/80,(PITL-r)/80),0,1);
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
let rnd=mulberry(7);const Q0=new URLSearchParams(location.search);

/* ---------- Ideallinien (aus dem GFL-Rennspiel) und ihre Krümmung ---------- */
function decode(key){/* alte Linie aus dem 3D-Spiel, nicht mehr benutzt */const d=new Float64Array(N);if(window.RLDATA&&RLDATA.n===N&&RLDATA[key]){const b=atob(RLDATA[key]);for(let q=0;q<N;q++)d[q]=((b.charCodeAt(q)<<24)>>24)*RLDATA.u;}return d;}
function lineK(e){const X=[],Y=[],h=[],k=new Float64Array(N),o=new Float64Array(N);
  for(let i=0;i<N;i++){X[i]=C[i][0]+NX[i]*e[i];Y[i]=C[i][1]+NY[i]*e[i];}
  for(let i=0;i<N;i++){const a=(i-1+N)%N,b=(i+1)%N;h[i]=Math.atan2(Y[b]-Y[a],X[b]-X[a]);}
  for(let i=0;i<N;i++){const a=(i-4+N)%N,b=(i+4)%N;let L=0;for(let j=-4;j<4;j++){const p=(i+j+N)%N,q=(i+j+1+N)%N;L+=Math.hypot(X[q]-X[p],Y[q]-Y[p]);}k[i]=adiff(h[b],h[a])/Math.max(L,1);}
  for(let i=0;i<N;i++){let s=0;for(let j=-3;j<=3;j++)s+=k[(i+j+N)%N];o[i]=s/7;}return o;}
function optLine(lim,ks,its){const e=new Float64Array(N),px=k=>C[k][0]+NX[k]*e[k],py=k=>C[k][1]+NY[k]*e[k];
  // kleinste Krümmung: Gauss-Seidel auf der biharmonischen Gleichung, grob nach fein
  for(const k of ks||[40,20,10,5,2,1])for(let it=0;it<(its||300);it++)for(let i=0;i<N;i++){const a=(i-k+N)%N,b=(i+k)%N,a2=(i-2*k+N)%N,b2=(i+2*k)%N;
    const mx=(4*(px(a)+px(b))-(px(a2)+px(b2)))/6,my=(4*(py(a)+py(b))-(py(a2)+py(b2)))/6,t=(mx-C[i][0])*NX[i]+(my-C[i][1])*NY[i];
    e[i]=clamp(e[i]+(t-e[i])*.5,-lim,lim);}
  return e;}
const RL0=optLine(HW-1.15),RK0=lineK(RL0),RL={f1:RL0,rd:RL0},RK={f1:RK0,rd:RK0};
// Kurvengewicht weich (±40 m), damit die persönliche Linie in Kurven ruhiger wird, ohne Sprünge
const TOPT=window.__tcOpt||(window.__tcOpt={});   // Testschalter (nur über die Konsole)
const CWS=(()=>{const a=new Float32Array(N),w=20;let s=0;for(let k=-w;k<=w;k++)s+=CORNER[(k+N)%N]?1:0;for(let i=0;i<N;i++){a[i]=s/(2*w+1);s+=(CORNER[(i+w+1)%N]?1:0)-(CORNER[(i-w+N)%N]?1:0);}return a;})();
// Persönliche Linie: kein Fahrer klebt 1:1 auf der Ideallinie. Langsame, weiche Abweichung (Wellenlängen 650-2600 m, also kein Schlängeln),
// Größe nach Konstanz: gute Fahrer ±0,3 m, unkonstante bis ±1 m. Am Scheitelpunkt begrenzt der Rand (dann wird es eher weiter).
function lnOff(c,rl0){if(TOPT.ln===0)return 0;if(c.lnP==null){const g=mulberry(hashStr(c.name+'|linie'));c.lnP=[g()*6.283,g()*6.283,g()*6.283,.85+g()*.3];}
  const p=c.lnP,s=c.dist*p[3],a=clamp(.3+.6*((c.cons||1)-.6),.25,1)*(1-.35*CWS[c.i])*(c.ld<1||R.sc||R.vsc?.4:1);
  const o=a*(.55*Math.sin(s*.009666+p[0])+.3*Math.sin(s*.004833+p[1])+.15*Math.sin(s*.002417+p[2])),lim=HW-c.K.w/2-.1;
  return clamp(rl0+o,-lim,lim)-rl0;}
// Tempoprofil entlang der Linie (für die Anzeige der Ideallinie: grün = Gas, gelb = Kurve/rollen, rot = Bremsen)
const VPC={};function vProfile(K){const vk=K.key||K.n;if(VPC[vk])return VPC[vk];const kk=RK[K.line],mu=K.mu*.995,ca=K.ca*.995,v=new Float64Array(N);
  for(let i=0;i<N;i++){const k=Math.abs(kk[i]),den=k-G*ca-mu*KVW[i];v[i]=den>0?Math.min(K.vm,Math.sqrt(G*mu/den)):K.vm;}
  for(let r=0;r<2;r++)for(let i=N-1;i>=0;i--){const j=(i+1)%N;v[i]=Math.min(v[i],vBrake(v[j],STEP,mu*(K.br||1),ca));}
  for(let r=0;r<2;r++)for(let i=0;i<N;i++){const j=(i+1)%N,a=Math.min(G*mu,K.pw/Math.max(v[i],4))-K.pw/(K.vm*K.vm*K.vm)*v[i]*v[i]-G*GRD[i];v[j]=Math.min(v[j],Math.sqrt(Math.max(0,v[i]*v[i]+2*a*STEP)));}
  const P=[new Path2D(),new Path2D(),new Path2D()],L={key:vk,x:new Float32Array(N),y:new Float32Array(N),c:new Uint8Array(N)};let last=-1;
  for(let i=0;i<=N;i++){const q=i%N,j=(q+1)%N,dv=v[j]-v[q],c=dv<-.02?2:(dv>.02||Math.abs(kk[q])<.002)?0:1,x=C[q][0]+NX[q]*RL[K.line][q],y=C[q][1]+NY[q]*RL[K.line][q];
    if(i<N){L.x[q]=x;L.y[q]=y;L.c[q]=c;}
    if(c!==last){if(last>=0)P[last].lineTo(x,y);P[c].moveTo(x,y);last=c;}else P[c].lineTo(x,y);}
  return VPC[vk]={v,P,L};}

/* ---------- Serien, Klassen, Reifen ---------- */
// L/w Maße (m), vm Höchsttempo (m/s), mu Grundhaftung, ca Abtrieb (g je (m/s)²), pw Leistung je kg (W), stop Reifenwechsel (s), rep Reparatur (s)
const CLS={
  F1:{n:'Formel 1',k:'f',L:5.6,w:2.0,vm:92,mu:1.75,ca:.00056,pw:780,stop:2.4,rep:7,line:'f1',pf:1.18},
  F2:{n:'Formel 2',k:'f',L:5.22,w:1.9,vm:85,mu:1.55,ca:.00042,pw:540,stop:3,rep:8,line:'f1',pf:1.06},
  F3:{n:'Formel 3',k:'f',L:4.97,w:1.85,vm:77,mu:1.5,ca:.00033,pw:400,stop:3.2,rep:8,line:'f1',pf:1},
  F4:{n:'Formel 4',k:'f',L:4.6,w:1.75,vm:66,mu:1.46,ca:.00012,pw:235,stop:3.5,rep:8,line:'rd',pf:.88},
  GT3:{n:'GT3',k:'g',L:4.65,w:2.04,vm:78,mu:1.42,ca:.00018,pw:310,stop:6,rep:10,line:'rd',pf:.92},
  GT4:{n:'GT4',k:'g',L:4.55,w:1.96,vm:71,mu:1.24,ca:.00007,pw:220,stop:6.5,rep:10,line:'rd',pf:.84},
  HY:{n:'Hypercar',k:'g',L:5.1,w:2.0,vm:87,mu:1.45,ca:.00028,pw:440,stop:8,rep:10,line:'rd',pf:1.02,pro:1},
  LMP2:{n:'LMP2',k:'g',L:4.75,w:1.9,vm:85,mu:1.42,ca:.00026,pw:400,stop:8,rep:10,line:'rd',pf:.99,pro:1},
  LMP3:{n:'LMP3',k:'g',L:4.6,w:1.9,vm:76,mu:1.43,ca:.00022,pw:310,stop:7,rep:10,line:'rd',pf:.92,pro:1}};
// Echte GT-Fahrzeuge mit Stärken und Schwächen (nach Erfahrungen aus iRacing und ACC, Werte 1-10). f = Wirkung auf die Physik:
// vm Endtempo, pw Leistung/Traktion, br Bremsen, mu mechanischer Grip (langsame Kurven), ca Abtrieb (schnelle Kurven), wr Reifenverschleiß, m Fehler, dm Schaden
const STN=[['top','Topspeed'],['bes','Beschleunigung'],['brm','Bremsen'],['lan','Langsame Kurven'],['sch','Schnelle Kurven'],['rei','Reifenschonung'],['fah','Fahrbarkeit']];
const FZG={
  GT3:[{n:'Porsche 911 GT3 R',z:'992 · Heckmotor',m:'gt3_p',t:'Enorme Traktion und Bremsen, stark aus langsamen Kurven. Das Gewicht hinten macht den Kurveneingang knifflig, die Hinterreifen leiden.',
        st:{top:7,bes:9,brm:9,lan:8,sch:7,rei:6,fah:5},f:{vm:1,pw:1.02,br:1.03,mu:1.003,ca:.985,wr:1.08,m:1.15,dm:1}},
       {n:'Audi R8 LMS Evo',z:'V10 · Mittelmotor',m:'gt3_a',t:'Sehr stabil in schnellen Kurven und über Curbs, gut ausbalanciert. Unter Last kann das Heck kommen, sonst ein Allrounder.',
        st:{top:7,bes:7,brm:7,lan:7,sch:9,rei:7,fah:7},f:{vm:1,pw:1,br:1,mu:1,ca:1.035,wr:1,m:1,dm:1}},
       {n:'Mercedes-AMG GT3 Evo',z:'V8 · Frontmotor',m:'gt3_m',t:'Viel Topspeed, gutmütig und berechenbar, steckt Schäden weg. Schwerer Bug: in langsamen Kurven etwas träge.',
        st:{top:9,bes:7,brm:7,lan:6,sch:7,rei:8,fah:9},f:{vm:1.016,pw:1.005,br:.995,mu:.993,ca:1,wr:.93,m:.85,dm:.8}},
       {n:'BMW M4 GT3',z:'Reihensechs · Frontmotor',m:'gt3_bmw',t:'Langer Radstand, sehr ruhig in schnellen Kurven und über Curbs, schont die Reifen. In engen Ecken etwas schwerfällig.',
        st:{top:8,bes:7,brm:8,lan:6,sch:9,rei:8,fah:9},f:{vm:1.008,pw:1,br:1.005,mu:.99,ca:1.03,wr:.94,m:.88,dm:.9}},
       {n:'Ferrari 296 GT3',z:'V6-Turbo · Mittelmotor',m:'gt3_f296',t:'Dreht willig ein und hat viel Traktion aus dem Turbo-V6. Ein echter Allrounder ohne große Schwäche, aber auch ohne Extremwert.',
        st:{top:8,bes:9,brm:8,lan:8,sch:8,rei:7,fah:7},f:{vm:1.003,pw:1.02,br:1.01,mu:1.002,ca:1.005,wr:1.02,m:1,dm:1}},
       {n:'Lamborghini Huracán GT3',z:'V10 · Mittelmotor',m:'gt3_hur',t:'Brutal auf der Bremse und schnell in Kurven, dazu der V10. Aggressiv und nervös, die Hinterreifen bauen schnell ab.',
        st:{top:7,bes:8,brm:9,lan:8,sch:8,rei:6,fah:6},f:{vm:.998,pw:1.015,br:1.04,mu:1.004,ca:1.005,wr:1.07,m:1.12,dm:1}},
       {n:'Ford Mustang GT3',z:'V8 · Frontmotor',m:'gt3_mus',t:'Großer Saugmotor-V8 mit viel Endtempo, stabil und gutmütig. In langsamen Kurven schiebt er über die Vorderräder.',
        st:{top:9,bes:7,brm:7,lan:6,sch:7,rei:8,fah:8},f:{vm:1.016,pw:1.005,br:.99,mu:.988,ca:1,wr:.94,m:.9,dm:.9}},
       {n:'Corvette C8.R',z:'V8 · Mittelmotor',m:'gt3_vet',t:'Eigentlich ein GTE-Auto, hier als GT3 eingestuft. Ausgewogen, gute Traktion und Bremsen, kein Spezialist.',
        st:{top:8,bes:8,brm:8,lan:7,sch:8,rei:7,fah:8},f:{vm:1.005,pw:1.008,br:1.01,mu:.998,ca:1.008,wr:1,m:.95,dm:1}}],
  GT4:[{n:'Porsche 718 Cayman GT4',z:'Clubsport · Mittelmotor',m:'gt4_p',t:'Wendig, sehr stark in Kurven und beim Bremsen, schont die Reifen. Wenig Leistung, beim Lupfen in schnellen Kurven nervös.',
        st:{top:6,bes:7,brm:9,lan:9,sch:8,rei:8,fah:6},f:{vm:.99,pw:.98,br:1.05,mu:1.012,ca:1.02,wr:.95,m:1.1,dm:1}},
       {n:'Audi R8 LMS GT4',z:'V10 · Mittelmotor',m:'gt4_a2',t:'Viel Leistung aus dem V10, ruhig in schnellen Kurven. Schwer, deshalb schwächer beim Bremsen und in engen Ecken, braucht mehr Reifen.',
        st:{top:8,bes:9,brm:6,lan:6,sch:8,rei:6,fah:7},f:{vm:1.008,pw:1.035,br:.96,mu:.99,ca:1.02,wr:1.06,m:1,dm:1}},
       {n:'Mercedes-AMG GT4',z:'V8 · Frontmotor',m:'gt4_m',t:'Stark auf der Geraden, sehr stabil und gutmütig, fährt gut über Curbs. Neigt zum Untersteuern und ist in Kurven weniger agil.',
        st:{top:9,bes:7,brm:7,lan:6,sch:7,rei:8,fah:9},f:{vm:1.016,pw:1.01,br:.99,mu:.99,ca:1,wr:.94,m:.85,dm:.85}},
       {n:'BMW M4 GT4 Evo',z:'Reihensechs-Turbo · Frontmotor',m:'gt4_bmw',t:'Viel Drehmoment und Endtempo, stabil auf der Bremse. Schwerer als die Mittelmotor-Autos, in engen Kurven etwas träge.',
        st:{top:9,bes:8,brm:7,lan:6,sch:7,rei:7,fah:8},f:{vm:1.013,pw:1.02,br:.99,mu:.988,ca:1,wr:1,m:.92,dm:.9}}],
  F2:[{n:'Dallara F2 (Konzept)',z:'V6-Turbo · Einheitsauto',m:'f2',t:'Einheitsauto der Formel 2 in einem eigenen Konzept-Design. Alle fahren dasselbe Auto, es entscheiden Fahrer und Strategie.',st:null,f:null}],
  F3:[{n:'Dallara F312',z:'Formel 3 · Einheitsauto',m:'f3',t:'Klassisches Formel-3-Auto. Leicht, präzise, wenig Leistung: Wer die Kurven sauber trifft, gewinnt.',st:null,f:null}],
  F4:[{n:'Tatuus FT-60',z:'Nachwuchs-Formel',m:'f4',t:'Kleines Einstiegs-Formelauto für den Nachwuchs. Wenig Abtrieb, viel mechanischer Grip, verzeiht Fehler.',st:null,f:null}],
  HY:[{n:'Peugeot 9X8 Evo',z:'Hypercar · V6-Hybrid',m:'hy_9x8',t:'Allrad-Hybrid und sehr schonend zu den Reifen. In langsamen Kurven stark, auf der Geraden etwas zurück.',
        st:{top:7,bes:8,brm:8,lan:8,sch:7,rei:9,fah:7},f:{vm:.995,pw:1.01,br:1.01,mu:1.006,ca:.995,wr:.9,m:1,dm:1}},
      {n:'Audi R18 TDI Ultra',z:'LMP1-Klassiker · Diesel',m:'hy_r18u',t:'Der Le-Mans-Sieger von 2011, auf Hypercar-Niveau eingestuft. Ruhig, berechenbar und sehr sparsam mit den Reifen.',
        st:{top:8,bes:7,brm:8,lan:7,sch:9,rei:9,fah:8},f:{vm:1.004,pw:.995,br:1.01,mu:.998,ca:1.02,wr:.9,m:.95,dm:1}}],
  LMP2:[{n:'Oreca 07',z:'LMP2 · Einheitsmotor',m:'lmp2',t:'Das Einheits-Chassis der LMP2. Viel Abtrieb, sehr fahrbar, knapp hinter den Hypercars.',st:null,f:null}],
  LMP3:[{n:'Ligier JS P320',z:'LMP3 · Einstiegs-Prototyp',m:'lmp3',t:'Einstieg in die Prototypen: weniger Leistung und Abtrieb, etwa so schnell wie ein GT3, aber flinker in Kurven.',st:null,f:null}]};
// Modell fürs 3D: Auto der Klasse, sonst Standardmodell der Klasse
const MKEY={F1:'f1',F2:'f2',F3:'f3',F4:'f4',GT3:'gt3_p',GT4:'gt4_p',HY:'hy_9x8',LMP2:'lmp2',LMP3:'lmp3'};
function modelKey(cls,i){const d=fzgDaten(cls,i);return d&&d.m||MKEY[cls]||'gt3_p';}
function fzgDaten(cls,i){const L=FZG[cls];return L?L[clamp(i|0,0,L.length-1)]:null;}
function statsHTML(cls,i){const d=fzgDaten(cls,i);if(!d)return '';return '<div class="fzs"><div class="fzs-h"><b>'+esc(d.n)+'</b><span>'+esc(d.z)+'</span></div><p>'+esc(d.t)+'</p>'+(!d.st?'</div>':'')+
  (!d.st?'':STN.map(([k,n])=>'<div class="fzs-r"><span>'+n+'</span><i>'+'<u></u>'.repeat(d.st[k])+'<s></s>'.repeat(10-d.st[k])+'</i><b>'+d.st[k]+'</b></div>').join('')+'</div>');}
const SER={F1:{n:'Formel 1',c:['F1'],rule:1},F2:{n:'Formel 2',c:['F2'],rule:1},F3:{n:'Formel 3',c:['F3']},F4:{n:'Formel 4',c:['F4']},
  GT3:{n:'GT3',c:['GT3'],sub:['PRO','PRO-AM','AM']},GT4:{n:'GT4',c:['GT4'],sub:['SILVER','PRO-AM','AM']},
  HY:{n:'Hypercar',c:['HY']},LMP2:{n:'LMP2',c:['LMP2'],sub:['PRO','PRO-AM']},LMP3:{n:'LMP3',c:['LMP3']},
};
const SUBF={PRO:[1,1],'PRO-AM':[.993,1.5],AM:[.985,2.1],SILVER:[.998,1.1]};
// Reifen: wr = Verschleiß (1/Anteil der Renndistanz bis ganz abgefahren), lo/hi = Wohlfühlfenster der Streckentemperatur in °C
const TYC={S:{n:'Soft',g:1,wr:1/.62,lo:18,hi:36},M:{n:'Medium',g:.991,wr:1/.88,lo:24,hi:44},H:{n:'Hard',g:.981,wr:1/1.2,lo:31,hi:52}};
// Fahrmodus: p Kurventempo, g Haftung, w Reifenverschleiß, m Fehlerrisiko, e Push-Energie je Runde (Angriff verbraucht sie für mehr Motorleistung, Normal und Schonen laden auf)
const MODE=[{n:'Schonen',p:.982,g:.997,w:.55,m:.55,e:.75},{n:'Normal',p:.994,g:1,w:1,m:1,e:.4},{n:'Angriff',p:1,g:1.007,w:1.55,m:1.35,e:-.42}];
const PUSH=1.07;   // Mehrleistung mit Push-Energie (Endtempo damit etwa +2,3 %)
const PTS=[25,18,15,12,10,8,6,4,2,1];
// Name, Grundfarbe, Zweitfarbe, Design (siehe MUSTER), Akzentfarbe
const AIT=[['Apex Racing','#ff8000','#16181c',2,'#27f4d2'],['Nordring Motorsport','#1b2a5e','#ffd400',1,'#ffffff'],['Scuderia Lago','#c4001a','#f2f2f2',5,'#111111'],['Kanguru GP','#00665e','#c7ff00',6,'#ffffff'],['Vortex Team','#6692ff','#ffffff',4,'#1b2a5e'],['Polar Works','#e6e8ea','#d01f2a',7,'#111111'],['Halcyon Racing','#8b5cf6','#1a1033',3,'#ff87bc'],['Brandung Motorsport','#0ea5e9','#0b2033',1,'#f2f2f2'],
  ['Meridian Racing','#d4a017','#14161a',3,'#ffffff'],['Falkenwerk Motorsport','#2f6b3a','#e9e4d4',1,'#d4a017'],['Solano GP','#7a1430','#ff9e1b',6,'#ffffff']];
const TEAMS=10,AUTOS=TEAMS*2;   // 20 Fahrer in 10 Teams
const MUSTER=['Einfarbig','Mittelstreifen','Front','Heck','Verlauf','Unten','Pfeil','Seitenlinie'];
const PAL=['#e10600','#27f4d2','#ff87bc','#52e252','#ffd400','#a855f7','#1e41ff','#f97316','#f2f2f2','#0b0b0b'];
const FALLBACK=['A. Berger','L. Krause','T. Novak','M. Hansen','J. Silva','K. Wolf','R. Moreau','P. Lind','D. Kaya','S. Ito','F. Brandt','E. Costa','N. Vidal','O. Strand','H. Mori','B. Quist','C. Ferro','G. Adler','I. Petrova','V. Ruiz'];
let DRV=FALLBACK.slice();

/* ---------- Einstellungen ---------- */
const DEF={ser:'F1',sub:'PRO',mcl:'GT3',laps:8,tn:'GFL Racing',col:'#e10600',c2:'#0d0f14',c3:'#f2f2f2',mu:2,ak:1,fz:0,mv:0,gl:1,fe:'',gfx:'n',d:['',''],pl:[null,null]};
let SET=Object.assign({},DEF);try{Object.assign(SET,JSON.parse(localStorage.getItem('gfl-teamchef')||'{}'));}catch(e){}
if(!SER[SET.ser]||SER[SET.ser].multi)SET.ser='F1';   // GT-Mix (Multiclass) ist noch in Arbeit
function saveSet(){try{localStorage.setItem('gfl-teamchef',JSON.stringify(SET));}catch(e){}}
function ruleOn(ser,L){return !!SER[ser].rule&&L>=4;}
/* ---------- Wetter: echte Temperatur an der Strecke (Open-Meteo, ohne Anmeldung), sonst gewürfelt. Noch kein Regen. ---------- */
let WX=null;
function wetterHolen(){const WK='gfl-tc-wx-'+TRK.id;try{const c=JSON.parse(sessionStorage.getItem(WK)||'null');if(c&&Date.now()-c.at<3*3600e3){WX=c;return;}}catch(e){}
  fetch('https://api.open-meteo.com/v1/forecast?latitude='+TRK.lat+'&longitude='+TRK.lon+'&hourly=temperature_2m,cloud_cover&timezone='+encodeURIComponent(TRK.tz)+'&forecast_days=1')
    .then(r=>r.json()).then(d=>{const h=d.hourly||{},air=h.temperature_2m&&h.temperature_2m[15],cl=h.cloud_cover&&h.cloud_cover[15];
      if(!isFinite(air))return;WX={air:Math.round(air),cl:Math.round(isFinite(cl)?cl:30),at:Date.now()};try{sessionStorage.setItem(WK,JSON.stringify(WX));}catch(e){}if(MDV==='setup')menuNeu();}).catch(()=>{});}
// Wetter für ein Rennen: Luft, Wolken, Strecke (Sonne heizt den Asphalt auf), Trend über das Rennen
function wetter(zufall){const r=zufall||Math.random;let air,cl,echt=0;if(WX&&!zufall){air=WX.air;cl=WX.cl;echt=1;}else{air=Math.round(16+r()*14);cl=Math.round(r()*100);}
  const trk=Math.round(air+3+15*(1-cl/100));return {air,cl,trk,t0:trk,dr:Math.round((r()-.5)*6),echt};}
// Auswirkung der Streckentemperatur je Mischung: g Haftung (höchstens 2 % weg), w Verschleiß, k Aufwärmen
function wxFak(){const T=R.wx.trk,o={};for(const k in TYC){const y=TYC[k],lo=T<y.lo?y.lo-T:0,hi=T>y.hi?T-y.hi:0;
  o[k]={g:1-Math.min(.02,.0008*(lo+hi)),w:(1+.018*hi+.006*lo)*clamp(1+.005*(T-35),.92,1.12),k:1/(1+.05*lo),lo,hi};}R.tf=o;}
function wxText(wx,kurz){return kurz?'Luft '+wx.air+'° · Strecke '+wx.trk+'°':'Luft '+wx.air+' °C · Strecke '+wx.trk+' °C · '+(wx.cl<25?'sonnig':wx.cl<65?'wolkig':'bedeckt')+(wx.echt?' (aktuelles Wetter in '+TRK.ort+')':'');}
function defPlan(L,ser){if(L<4)return {t:['M','',''],l:[0,0,0]};const a=Math.max(1,Math.min(L-1,Math.round(L*.45)));return {t:['M','H',''],l:[0,a,0]};}
function planOf(p,L){const o=[{c:p.t[0]}];if(p.t[1]){o.push({c:p.t[1],lap:clamp(p.l[1]|0,1,L-1)});if(p.t[2])o.push({c:p.t[2],lap:clamp(p.l[2]|0,o[1].lap+1,L-1)});}return o.filter((x,i)=>i===0||x.lap<L);}
function aiPlan(L,rule){
  if(L<4)return [{c:rule?'M':['S','M','M'][Math.floor(rnd()*3)]}];
  const O=[[['M','H'],[.45]],[['H','M'],[.56]],[['S','H'],[.32]],[['S','M'],[.4]]];
  if(!rule&&L<=6)O.push([['H'],[]]);if(L>=10)O.push([['S','M','S'],[.3,.68]],[['M','S','M'],[.36,.72]]);
  const o=O[Math.floor(rnd()*O.length)],p=[{c:o[0][0]}];let last=0;
  for(let k=1;k<o[0].length;k++){let lp=clamp(Math.round(L*o[1][k-1]+(rnd()-.5)*2),last+1,L-1);if(lp<=last)break;p.push({c:o[0][k],lap:lp});last=lp;}
  return p;}
function code(name,used){const ws=String(name).split(/[_\s\-.]+|(?=[A-Z][a-z])/).filter(w=>/[A-Za-zÄÖÜäöü]/.test(w)&&w.length>1&&!/^(the|der|die|das|mr|von|van)$/i.test(w));
  let c=((ws[0]||name).replace(/[^A-Za-zÄÖÜäöü]/g,'')+'XXX').slice(0,3).toUpperCase();
  if(used[c]){const a=(ws[0]||name).replace(/[^A-Za-z]/g,'').toUpperCase(),b=(ws[1]||a).replace(/[^A-Za-z]/g,'').toUpperCase();c=(a[0]+(b[1]||a[1]||'X')+(b[b.length-1]||'X'));let n=2;while(used[c])c=c.slice(0,2)+(n++);}
  used[c]=1;return c;}

/* ---------- Rennen anlegen ---------- */
let R=null;
function newRace(g){if(g&&g.teams)return newRaceK(g);
  const ser=SER[SET.ser],L=SET.laps,seed=(Date.now()^hashStr(SET.tn))>>>0;rnd=mulberry(seed);
  const rule=ruleOn(SET.ser,L);
  // Teams: 10 Stück (20 Autos), du bist Slot 0 (erste Box)
  const ai=AIT.filter(t=>t[1].toLowerCase()!==SET.col.toLowerCase()).slice();for(let i=ai.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[ai[i],ai[j]]=[ai[j],ai[i]];}
  let cls,subs;
  if(ser.multi){const my=SET.mcl==='GT4'?'GT4':'GT3';cls=Array.from({length:TEAMS},(_,i)=>i===0?my:(i<=5?'GT3':'GT4'));
    subs=cls.map((k,i)=>i===0?(k==='GT3'?(['PRO','PRO-AM','AM'].includes(SET.sub)?SET.sub:'PRO'):(['SILVER','PRO-AM','AM'].includes(SET.sub)?SET.sub:'SILVER')):(k==='GT3'?['PRO','PRO-AM','AM'][i%3]:['SILVER','AM'][i%2]));}
  else{cls=Array.from({length:TEAMS},()=>ser.c[0]);const S2=ser.sub;subs=cls.map((k,i)=>S2?(i===0?(S2.includes(SET.sub)?SET.sub:S2[0]):S2[(i+1)%3]):'');}
  const c2=SET.c2&&SET.c2!==SET.col?SET.c2:(SET.col==='#0b0b0b'?'#e10600':'#0d0f14');
  const teams=[{n:SET.tn||'GFL Racing',col:SET.col,c2,c3:SET.c3||'#f2f2f2',mu:SET.mu|0,ak:SET.ak?1:0,fz:SET.fz|0,mv:SET.mv|0,gl:SET.gl==null?1:SET.gl|0,fe:SET.fe||'',me:1,hum:1,slot:0}];
  for(let i=0;i<TEAMS-1;i++)teams.push({n:ai[i][0],col:ai[i][1],c2:ai[i][2],mu:ai[i][3],c3:ai[i][4],ak:i%2,fz:FZG[cls[i+1]]?Math.floor(rnd()*FZG[cls[i+1]].length):0,me:0,hum:0,slot:i+1,agg:.3+rnd()*.6});
  // Fahrer: deine zwei aus der Auswahl, die anderen gemischt aus der GFL
  const pool=DRV.filter(n=>n!==SET.d[0]&&n!==SET.d[1]);for(let i=pool.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
  while(pool.length<AUTOS-2)pool.push(FALLBACK[pool.length%FALLBACK.length]+' '+(pool.length+1));
  const my=[SET.d[0]||DRV[0],SET.d[1]&&SET.d[1]!==SET.d[0]?SET.d[1]:(DRV[1]||'Fahrer 2')];
  const used={},cars=[];let id=0;
  teams.forEach((t,ti)=>{for(let k=0;k<2;k++){const nm=ti===0?my[k]:pool.shift();cars.push(mkCar(id++,t,nm,code(nm,used),cls[ti],subs[ti]));}});
  // Keine vorab geplanten Stopps mehr: deine Fahrer starten auf dem Reifen aus der Startaufstellung, gestoppt wird spontan mit „Box“
  startGrid(L,SET.ser,rule,cars,teams,c=>c.me?[{c:'M'}]:null,wetter());
  if(SET.qu!==0)qualiStart();
}
// gemeinsamer Teil: Strategien, Qualifying, Startaufstellung
function startGrid(L,ser,rule,cars,teams,planFn,wx,order){
  R={L,ser,rule,cars,teams,t:0,go:0,lt:0,lon:-1,hold:.5+rnd()*1.3,tick:0,flag:0,fc:0,first:{},fl:{t:1e9,c:null},cool:{},feed:[],
     speed:R?R.speed:(SET.tp||1),paused:0,acc:0,wl:Math.max(L,6)*LEN,done:0,ord:[],prev:{},goT:0,flagT:0,vsc:0,vscId:0,gum:.985,sc:null,scId:0,inc:null,phase:'r',wx:null};
  R.wx=wx||wetter(rnd);wxFak();
  // Strategien
  cars.forEach(c=>{c.plan=planFn(c)||aiPlan(L,rule);c.ty.c=c.plan[0].c;c.used[c.ty.c]=1;c.pi=1;});
  // Startaufstellung nach einem kurzen simulierten Qualifying
  const q=order?order.map(c=>({c})):cars.map(c=>({c,v:c.pace*c.K.pf*(1+(rnd()-.5)*.008)})).sort((a,b)=>b.v-a.v);
  let ins=0,mx=0;for(let n=0;n<220;n++){const k=RK.f1[n%N];if(Math.abs(k)>mx){mx=Math.abs(k);ins=k>0?1:-1;}}
  q.forEach((o,k)=>{const c=o.c;c.grid=k+1;c.dist=-12-k*8.2;c.d=(k%2?-1:1)*(ins||1)*2.9;c.tgt=c.d;c.ld=-1;});
  R.ord=q.map(o=>o.c);R.ord.forEach((c,i)=>R.prev[c.id]=i);
  FX.length=0;SK.n=0;SK.i=0;SK.t=0;
  cars.forEach(c=>{c.s=sMod(c.dist);c.i=idx(c.s);c.P=pose(c.dist,c.d);c.hd=c.P[2];});
  buildCards();V.sel=cars[0];
  feed('<b>Rennen</b> · '+esc(SER[ser].n)+' · '+L+' Runden in '+TRK.ort+'. Die Ampel geht gleich an.','g');
  if(rule)feed('Regel: Jeder Fahrer muss zwei verschiedene Reifenmischungen benutzen, sonst gibt es 30 Sekunden Strafe.','y');
}
// Rennen aus einer Vorgabe (Karriere-Liga, auch Mehrspieler): g={rid,seed,laps,cls,teams:[{pid,n,col,c2,c3,mu,ak,fz,up,drv:[{n,t,k}]}],on:[pids],me,net}
function newRaceK(g){rnd=mulberry(g.seed>>>0);const L=g.laps|0||5,ser=g.cls,rule=ruleOn(ser,L),used={},cars=[];let id=0;
  const teams=g.teams.map((t,i)=>({n:t.n,col:t.col,c2:t.c2||'#0d0f14',c3:t.c3||'#f2f2f2',mu:t.mu|0,ak:t.ak?1:0,fz:t.fz|0,mv:t.mv|0,gl:t.gl==null?1:t.gl|0,fe:t.fe||'',up:t.up||null,own:t.pid||'',
    me:t.pid&&t.pid===g.me?1:0,hum:t.pid&&(g.on||[]).includes(t.pid)?1:0,slot:i,agg:.3+rnd()*.6}));
  teams.forEach((t,ti)=>{for(let k=0;k<2;k++){const d=g.teams[ti].drv[k];cars.push(mkCar(id++,t,d.n,code(d.n,used),ser,'',d));}});
  startGrid(L,ser,rule,cars,teams,c=>c.team.hum?[{c:'M'}]:null,g.wx);R.kar=1;R.net=g.net||'';R.rid=g.rid||'';
  if(g.q!==0)qualiStart();}
function mkCar(id,team,name,cd,cls,sub,dr){let K=CLS[cls];const sf=SUBF[sub]||[1,1],h=mulberry(hashStr(name)),u=team.up,fd=fzgDaten(cls,team.fz);
  // echtes Fahrzeug: Stärken und Schwächen
  if(fd&&!fd.f)K=Object.assign({},K,{fn:fd.n,mk:fd.m});
  if(fd&&fd.f){const f=fd.f;K=Object.assign({},K,{key:cls+'|f'+(team.fz|0),fn:fd.n,mk:fd.m,vm:K.vm*f.vm,pw:K.pw*f.pw,mu:K.mu*f.mu,ca:K.ca*f.ca,br:f.br,wrf:f.wr,m:f.m,dmf:f.dm});}
  // Upgrades der Karriere: Motor (Leistung, Endtempo), Aerodynamik (Haftung, Abtrieb), Boxencrew (Standzeit)
  if(u&&(u.mo||u.ae||u.bx)){const mo=u.mo|0,ae=u.ae|0;K=Object.assign({},K,{key:(K.key||cls)+'|'+mo+ae,pw:K.pw*(1+.02*mo),vm:K.vm*(1+.006*mo),mu:K.mu*(1+.008*ae),ca:K.ca*(1+.02*ae),stop:K.stop*(1-.1*(u.bx|0))});}
  return {_a:[id,team,name,cd,cls,sub,dr],en:1,id,team,name,code:cd,cls,K,sub,me:team.me,helm:['#ffd400','#ffffff','#22d3ee','#f97316','#a3e635'][Math.floor(h()*5)],
    // Karriere: Tempo, Konstanz und Laune (60 = neutral) des Fahrers
    pace:dr?(.985+clamp(+dr.t||50,0,100)*.00015)*(1+(clamp(dr.l==null?60:+dr.l,0,100)-60)*.00004):sf[0]*(.994+h()*.006),
    cons:dr?(1.6-clamp(+dr.k||50,0,100)*.01)*(1+(60-clamp(dr.l==null?60:+dr.l,0,100))*.004):sf[1]*(.75+h()*.5),tm:.9+h()*.2,agr:.25+h()*.65,rt:.17+h()*.12,
    dist:0,d:0,vd:0,ve:0,onRL:1,v:0,yaw:0,mode:1,ty:{c:'M',w:0,cold:0,age:0},dm:{fw:0,rw:0,fd:0,pn:0},ps:0,pt:0,ptot:0,boxReq:0,boxC:null,plan:[],pi:1,stops:0,used:{},
    ld:-1,lapT0:0,best:1e9,last:0,laps:[],fin:0,ft:0,rd:0,dnf:'',dnfT:0,wreck:0,spin:null,mist:null,offT:0,surf:0,lat:0,brk:0,side:0,sideT:-9,
    tgt:0,key:-1,kt:0,mt:new Array(256),react:0,launchF:1,launchT:0,ahead:null,gapA:1e9,behind:null,gapB:1e9,blue:0,pass:0,vl:1e9,P:null,hd:0,sk:null,pen:0,warned:0,prevLat:0};}

/* ---------- Geometrie ---------- */
function pose(dist,d){const s=sMod(dist),f=s/STEP;let i=Math.floor(f)%N;const t=f-Math.floor(f),j=(i+1)%N;
  const nx=NX[i]+(NX[j]-NX[i])*t,ny=NY[i]+(NY[j]-NY[i])*t;
  return [C[i][0]+(C[j][0]-C[i][0])*t+nx*d,C[i][1]+(C[j][1]-C[i][1])*t+ny*d,H[i]+adiff(H[j],H[i])*t,i];}
function box(c){const p=c.P,h=c.hd,ux=Math.cos(h),uy=Math.sin(h);return {x:p[0],y:p[1],ux,uy,vx:-uy,vy:ux,hl:c.K.L/2,hw:c.K.w/2};}
function sat(a,b){const ax=[a.ux,a.uy,a.vx,a.vy,b.ux,b.uy,b.vx,b.vy],dx=b.x-a.x,dy=b.y-a.y;let best=1e9,bn=null;
  for(let k=0;k<4;k++){const nx=ax[k*2],ny=ax[k*2+1];
    const ra=a.hl*Math.abs(a.ux*nx+a.uy*ny)+a.hw*Math.abs(a.vx*nx+a.vy*ny),rb=b.hl*Math.abs(b.ux*nx+b.uy*ny)+b.hw*Math.abs(b.vx*nx+b.vy*ny),dd=dx*nx+dy*ny,o=ra+rb-Math.abs(dd);
    if(o<=0)return null;if(o<best){best=o;bn=dd<0?[-nx,-ny]:[nx,ny];}}
  return {pen:best,nx:bn[0],ny:bn[1]};}
function corners(o){return [[1,1],[1,-1],[-1,-1],[-1,1]].map(q=>[o.x+o.ux*o.hl*q[0]+o.vx*o.hw*q[1],o.y+o.uy*o.hl*q[0]+o.vy*o.hw*q[1]]);}
function inside(o,p){const dx=p[0]-o.x,dy=p[1]-o.y;return Math.abs(dx*o.ux+dy*o.uy)<=o.hl+.06&&Math.abs(dx*o.vx+dy*o.vy)<=o.hw+.06;}
function contactPt(a,b){const P=corners(b).filter(p=>inside(a,p)).concat(corners(a).filter(p=>inside(b,p)));
  if(!P.length)return [(a.x+b.x)/2,(a.y+b.y)/2];let x=0,y=0;P.forEach(p=>{x+=p[0];y+=p[1];});return [x/P.length,y/P.length];}

/* ---------- Fahrphysik ---------- */
function gripAct(c){const t=c.ty,wq=Math.min(t.w,.75);let g=TYC[t.c].g*(1-.04*wq-.06*wq*wq);
  if(t.w>.75)g-=.14*Math.pow(Math.min(1.7,(t.w-.75)/.25),2);
  g*=1-.05*t.cold;if(R.tf)g*=R.tf[t.c].g;if(R.phase==='q'&&c.qf)g*=c.qf;
  if(c.K.k==='f')g*=1-.09*c.dm.fw-.05*c.dm.rw;else g*=1-.05*c.dm.fd-.035*c.dm.rw;
  if(c.dm.pn)g*=.55;
  return Math.max(.3,g*c.pace*MODE[c.em==null?c.mode:c.em].g*(R.gum||1));}
function vBrake(v0,D,mb,ca){if(ca<1e-7)return Math.sqrt(v0*v0+2*G*mb*D);return Math.sqrt(((mb+ca*v0*v0)*Math.exp(2*G*ca*D)-mb)/ca);}
function look(c,gP){const K=c.K,kk=RK[K.line],rl=RL[K.line],i0=c.i,mu=K.mu*gP,ca=K.ca*gP,mb=mu*(K.br||1)*(c.spaet>R.t?1.03:1),fr=c.s%STEP;let best=1e9;
  // abseits der Ideallinie: innen kürzerer Weg (wenig Verlust), außen deutlich langsamer
  const so=c.ps?0:c.tgt-rl[i0],off=Math.abs(so),pIn=off>1.2?1-.008*Math.min(5,off-1.2):1,pOut=off>1.2?1-.016*Math.min(5,off-1.2):1;
  for(let n=0;n<LA;n+=2){const j=(i0+n)%N,kj=Math.abs(kk[j]);if(kj<.002)continue;
    const g=CORNER[j]?((so>0)===(kk[j]>0)?pIn:pOut):1,den=kj-G*ca*g-mu*g*KVW[j];if(den<=0)continue;const vc=Math.sqrt(G*mu*g/den);if(vc>=best)continue;
    const vb=vBrake(vc,Math.max(0,n*STEP-fr-1),mb,ca);if(vb<best)best=vb;}
  return best;}
function nextInside(c){let m=0,sg=0;const kk=RK[c.K.line];for(let n=0;n<150;n+=3){const k=kk[(c.i+n)%N];if(Math.abs(k)>m){m=Math.abs(k);sg=k>0?1:-1;}}return m>.006?sg:0;}
const onLane=c=>c.ps>=2&&c.ps<=4;
const rampe=c=>onLane(c)&&(c.ps===2&&pRel(c.s)<80||c.ps===4&&pRel(c.s)>PITL-80);   // Ein- und Ausfahrt: noch dicht an der Strecke
const getrennt=(a,b)=>onLane(a)!==onLane(b)&&!rampe(a)&&!rampe(b);
function near(c){let A=null,ga=1e9,B=null,gb=1e9;
  for(const o of R.cars){if(o===c||(o.dnf&&!o.wreck)||getrennt(o,c))continue;const ds=wrapD(o.dist-c.dist),g=Math.abs(ds)-(o.K.L+c.K.L)/2;
    if(ds>0&&ds<ga+(o.K.L+c.K.L)/2&&g<ga){ga=g;A=o;}else if(ds<=0&&g<gb){gb=g;B=o;}}
  c.ahead=A;c.gapA=A?ga:1e9;c.behind=B;c.gapB=B?gb:1e9;
  let L=null,gl=1e9,yel=0;
  for(const o of R.cars){if(o===c||(o.dnf&&!o.wreck)||getrennt(o,c))continue;const ds=wrapD(o.dist-c.dist);if(ds<=0||ds>220)continue;
    const need=(o.spin||o.wreck||(o.v<c.v-15&&ds<120)?W:(o.K.w+c.K.w)/2+(c.ld<1?1.3:o.blue||R.phase==='q'?1.05:.45))+(o===c.lane?.8:0),od=o.d+o.vd*.45;
    if(ds<(o.K.L+c.K.L)*.45&&Math.abs(o.d-c.d)>(o.K.w+c.K.w)/2+.1)continue;   // steht schon daneben: das regelt die Seitenführung, nicht der Abstand
    if((Math.abs(o.d-c.d)<need||Math.abs(od-c.d)<need||Math.abs(o.d-c.tgt)<need)&&ds<gl){gl=ds;L=o;}
    if(R.t-R.goT>8&&(o.spin||o.wreck||(o.v<14&&!o.ps&&!o.fin)))yel=1;}
  c.lane=L;c.yel=yel;}
function chooseSide(c,A){const ins=nextInside(c),lim=HW-c.K.w/2+.4,need=(A.K.w+c.K.w)/2+1.1,rp=lim-A.d,rm=A.d+lim;
  // Konter: innen hat es eben nicht gereicht, also diesmal außen herum (wird in der nächsten Kurve zur Innenseite)
  if(TOPT.konter!==0&&c.lastAtt&&c.lastAtt.o===A&&R.t-c.lastAtt.t<14){const o=-c.lastAtt.s;if((o>0?rp:rm)>=need)return o;}
  if(ins&&(ins>0?rp:rm)>=need)return ins;return rp>rm?1:-1;}
function boxRel(c){return 118+c.team.slot*(T.BOXD||30);}
function qSpot(c){return boxRel(c)-(c.id%2)*9;}   // Qualifying: jedes Auto hat seinen Platz in der Garage
function boxStop(c){if(R.phase==='q')return qSpot(c);const b=boxRel(c);const m=R.cars.find(o=>o!==c&&o.team===c.team&&o.ps===3);return m?b-8:b;}
function pitTarget(c){const r=pRel(c.s),pw=pitW(r),fast=HW+.8+2.6,bx=HW+.8+7.2;
  if(c.ps===2){if(r<80)return HW-1+(fast-(HW-1))*pw;return r>boxStop(c)-26?bx:fast;}
  if(c.ps===3)return bx;
  if(r>PITL-80-c.v*.7){const pa=pitW(Math.min(PITL,r+c.v*.7));return HW-1.4+(fast-(HW-1.4))*pa;}if(R.phase==='q')return fast;const b=boxRel(c);return r<b+14?bx-(Math.max(0,r-b)/14)*(bx-fast):fast;}
function pitV(c){if(!c.ps)return 1e9;const r=pRel(c.s),K=c.K;
  if(c.ps===1)return vBrake(PITV,Math.max(0,LEN-r+78),K.mu*.85,K.ca*.85);
  if(c.ps===2){let v=r<80?vBrake(PITV,Math.max(0,78-r),K.mu*.85,K.ca*.85):PITV;return Math.min(v,Math.sqrt(2*7*Math.max(0,boxStop(c)-r)));}
  if(c.ps===3)return 0;
  // Boxenausfahrt: Verkehr auf der Strecke hat Vorrang. Kommt hinten ein Auto, wird vor dem Einfädeln gewartet (dort ist die Gasse noch getrennt)
  if(r>PITL-150&&r<PITL-80&&!(R.sc||R.vsc)){const md=c.dist+(PITL-r);for(const o of R.cars){if(o===c||o.ps||o.dnf||o.fin||o.air)continue;const g=wrapD(md-o.dist);
    if(g>-12&&g<o.v*3.2+25)return Math.min(PITV,Math.sqrt(2*6*Math.max(0,PITL-84-r)));}}
  return r<PITL-80?PITV:1e9;}

function brain(c){
  if(c.dnf){if(c.park>0){c.tgt=Math.sign(c.d||1)*(HW+KERB+7);c.onRL=0;}return;}
  const K=c.K,rl=RL[K.line],i=c.i,lim=HW-K.w/2+.4,rlI=rl[i]+(c.lnO||0);let tgt=rlI;
  near(c);
  // Strategie: geplanter Stopp, Schaden, Reifen am Ende
  if(!c.fin&&c.ps===0&&!c.boxReq){const p=c.plan[c.pi],lapNow=c.ld+1;
    if(c.team.hum&&!c.auto&&p&&lapNow>=p.lap&&lapNow<R.L){c.boxReq=1;c.boxC=p.c;}}
  if(c.ps===0&&c.boxReq&&!c.fin){const r=pRel(c.s);if(r>LEN-330&&r<LEN-50)c.ps=1;}
  if(c.ps>=2){c.tgt=pitTarget(c);c.onRL=0;return;}
  if(c.ps===1&&!CORNER[i])tgt=lim-.2;   // zur Boxeneinfahrt rüber, aber erst nach der Kurve (sonst geht es in Schikanen vor der Box geradeaus ins Gras)
  // KI-Fahrmodus: am Ende des Rennens und im Zweikampf angreifen
  // Blaue Flagge: Überrundete und langsamere Klasse machen Platz
  const B=c.behind;if(R.phase==='q')c.blue=!!(B&&B.qs==='fly'&&c.qs!=='fly'&&c.gapB<130&&B.v>c.v-4);else c.blue=!!(B&&!R.sc&&c.gapB<45&&!c.fin&&(B.ld>c.ld+((wrapD(B.dist-c.dist)<0)?0:1)||B.K.vm>c.K.vm+3)&&B.v>c.v-4);
  // eine Seite wählen und dabei bleiben (kein Hin und Her vor dem schnelleren Auto)
  if(c.blue){if(!c.blueSd||R.t-(c.blueT||0)>6)c.blueSd=B.d>=c.d?-1:1;c.blueT=R.t;
    if(CORNER[i]||c.v>c.vl+2||c.ac<-8){if(c.blueAbs==null)c.blueAbs=c.d;tgt=clamp(c.blueAbs,-lim,lim);}else{c.blueAbs=null;tgt=clamp(rl[i]+c.blueSd*3.8,-lim,lim);}}
  else c.blueAbs=null;
  // Runde 1: im Pulk die eigene Spur halten statt alle gleichzeitig auf die Ideallinie
  // (Spur fest halten, nur vor und in Kurven langsam zur Linie: sonst schwenkt das ganze Feld bei jedem Knick quer über die Bahn)
  if(c.ld<1&&((c.ahead&&c.gapA<35)||(B&&c.gapB<15))){if(c.r1d==null)c.r1d=c.d;c.r1d+=(rlI-c.r1d)*(CORNER[i]||c.brk?.05:.004);tgt=clamp(c.r1d,-lim,lim);}else c.r1d=null;
  c.pass=0;const A=c.ahead,gap=c.gapA;   // Qualifying: keine Zweikämpfe, nur an Platz machenden und Havaristen vorbei
  if(c.att&&(c.att.o!==A||R.t>c.att.u)){if(c.att.o===A)c.lastAtt={o:A,s:c.att.side,t:R.t};c.att=null;}
  if(A&&gap<45&&c.ps===0&&!c.offT&&!c.fin&&(R.phase!=='q'||A.blue||A.spin||A.dnf||A.offT)){
    const easy=A.blue||A.spin||A.offT||A.dnf||A.ps||(A.lassU>R.t&&A.team===c.team)||A.gibU>R.t;
    const quick=c.pace*c.K.pf*gripAct(c)>A.pace*A.K.pf*gripAct(A)*1.0015||c.v-A.v>2.5;
    const straight=Math.abs(RK[K.line][i])<.0025,zone=c.vl<c.v-8;
    const pulk=c.ld<1&&R.t-R.goT<35;   // direkt nach dem Start: im Pulk keine Angriffe, das gibt nur Kleinholz
    // wer lange hinter einem langsameren Auto festhängt, wird mutiger
    const tmRuhe=A.team===c.team&&c.tmRuhe>R.t;   // nach einer Teamorder kein Rückangriff auf den Teamkollegen
    if(gap<22&&!easy&&!c.att&&!tmRuhe)c.stuck=(c.stuck||0)+DT;else if(gap>40)c.stuck=0;
    const ai=!c.team.hum||c.auto;
    if(!c.att&&!easy&&!tmRuhe&&R.phase!=='q'&&!R.vsc&&!R.sc&&!pulk&&(quick||(c.stuck||0)>14&&c.pace*c.K.pf>A.pace*A.K.pf*.998)&&gap<30&&straight&&!c.brk&&R.t>(c.attNo||0)){
      const pr=.25+.55*c.agr+(c.v-A.v>3?.2:0)+(zone?.25:0)-(gap>16?.25:0)+(c.em===2?.1:0)+Math.min(.35,(c.stuck||0)/40);
      if(rnd()<pr){c.att={o:A,u:R.t+(zone?5:7),side:chooseSide(c,A)};c.stuck=0;if(ai&&c.en>.2)c.boostU=R.t+3.2;}else c.attNo=R.t+2.5;}
    // Nase zeigen: wer festhängt, deutet vor der Bremszone innen an. Das setzt den Vordermann unter Druck (mehr Fehler), ohne schon zu stechen.
    if(TOPT.zeig!==0&&!c.att&&!easy&&!tmRuhe&&R.phase!=='q'&&!R.sc&&!R.vsc&&!pulk&&(c.stuck||0)>5&&gap<18&&straight&&!c.brk&&R.t-(c.zeigU||-99)>7){const ins=nextInside(c);if(ins){c.zeigU=R.t+1.4;c.zeigS=ins;}}
    if(c.zeigU>R.t&&!c.att&&!easy){tgt=clamp(rl[i]+c.zeigS*1.5,-lim,lim);A.dr=Math.min(1,(A.dr||0)+DT*.3);}
    // KI drückt beim Überholen auf der Geraden den Push-Knopf
    if(ai&&c.att&&straight&&c.en>.15&&c.boostU<R.t)c.boostU=R.t+2;
    if(easy||c.att){if(c.att)c.side=c.att.side;else if(A.blue&&A.blueSd){c.side=-A.blueSd;c.sideT=R.t;}else if(!c.side||R.t-c.sideT>4){c.side=chooseSide(c,A);c.sideT=R.t;}
      const nd=(A.K.w+K.w)/2+1.1;
      // wer Platz macht, hat die Linie schon geräumt: dann einfach auf der Ideallinie vorbei, sonst auf die andere Seite
      if(A.blue&&!c.att){const sd=c.side||1,dl=(c.d-A.d)*sd,dsA=wrapD(A.dist-c.dist),bz=CORNER[i]||c.v>c.vl+2||c.ac<-8;
        // Ideallinie, solange sie mindestens nd neben dem Langsamen liegt, sonst eben nd daneben (immer auf der eigenen Seite)
        let w=(rl[i]-A.d)*sd>=nd?rl[i]:A.d+sd*nd;
        // in Kurve und Bremszone kein Schwenk: schon halb daneben oder überlappend → Spur halten, weit dahinter → in der Spur dahinter bleiben
        if(bz&&dl<nd-.4)w=dl>(A.K.w+K.w)/2+.3||dsA<A.K.L+K.L?c.d:rl[i];
        tgt=clamp(w,-lim,lim);}
      // wer zur Box abbiegt, wird auf der Streckenseite passiert: eigene Linie halten, höchstens weiter weg von der Box, nie hinterherlenken
      else if(A.ps&&!c.att)tgt=clamp(Math.min(rlI,A.d-nd),-lim,lim);
      else tgt=clamp(A.d+c.side*nd,-lim,lim);c.pass=1;
      // Spätbremsen: innen schon halb neben dem Gegner vor der Bremszone, dann etwas später bremsen (mit mehr Verbremser-Risiko)
      const ds=wrapD(A.dist-c.dist),ins=nextInside(c);if(c.att&&ins&&ds<(A.K.L+K.L)*.5&&Math.sign(c.d-A.d)===ins&&c.vl<c.v+14&&!A.ps)c.spaet=R.t+.7;}else c.side=0;
  }else{c.side=0;c.att=null;}
  // Kurve abgeben: steckt der Hintermann vor der Bremszone innen schon neben einem, lenkt man nicht stur ein, sondern ordnet sich dahinter ein
  if(B&&!c.fin&&!c.ps&&!B.ps&&!R.sc&&B.ld>=c.ld-1&&c.vl<c.v+16){const ds=wrapD(c.dist-B.dist),ins=nextInside(c);
    if(ins&&ds>=0&&ds<K.L*.8&&Math.sign(B.d-c.d)===ins&&Math.abs(B.d-c.d)>(B.K.w+K.w)/2-.2){
      if(c.gibB!==B||R.t-c.gibT>8){c.gibB=B;c.gibT=R.t;if(rnd()<.8-.55*c.agr+.25*(c.dr||0)){c.gibU=R.t+1.6;if(B.att)B.att.u=Math.max(B.att.u,R.t+3);}}}}
  // Teamorder: zur Seite und kurz vom Gas, bis der Teamkollege vorbei ist
  if(c.lassU>R.t){const M=c.tmM;if(!M||M.dnf||M.ps||wrapD(M.dist-c.dist)>K.L){if(M&&!M.dnf&&!M.ps)c.tmRuhe=R.t+150;c.lassU=0;}else if(B===M&&c.gapB<40)tgt=clamp(rl[i]+(M.d>=c.d?-1:1)*3.2,-lim,lim);}
  // Verteidigen: einmal nach innen, wenn jemand dicht dran ist
  // Verteidigen: höchstens eine Bewegung, nicht auf der Bremse und nicht mehr, wenn der Angreifer schon dicht dran ist
  if(c.defU>R.t)tgt=c.defD;
  else if(!c.team.hum&&!R.sc&&!c.pass&&!c.blue&&B&&c.gapB>8&&c.gapB<24&&!c.brk&&B.ld===c.ld&&c.ld>=1&&c.agr>.55&&R.t-(c.defU||-99)>8){const ins=nextInside(c);if(ins){c.defD=clamp(rl[i]*.45+ins*lim*.55,-lim,lim);c.defU=R.t+3.5;tgt=c.defD;}}
  // KI verteidigt mit Push-Energie, wenn der Hintermann im Windschatten klebt
  if((!c.team.hum||c.auto)&&!R.sc&&!R.vsc&&B&&!c.blue&&B.ld>=c.ld&&c.gapB<14&&B.em===2&&c.en>.3&&Math.abs(RK[K.line][i])<.0025&&(c.boostU||0)<R.t&&rnd()<DT*.8)c.boostU=R.t+2.5;
  // unter Bremsen keine Seitwärtsbewegung gegenüber der Linie (kein Spurwechsel in der Bremszone)
  if((c.v>c.vl+2||c.ac<-8&&!c.pass)&&!c.ps&&!c.spin&&!c.blue&&!(c.pass&&A&&A.blue)){const e0=c.d-rlI;tgt=rlI+clamp(tgt-rlI,e0-.3,e0+.3);if(Math.abs(tgt-rlI)<.05)tgt=rlI;}
  if(c.mist&&c.mist.t==='wide'&&c.mist.until>R.t)tgt=c.mist.side*(HW+KERB+3.5);
  // Verbremser mit einem Auto direkt davor: der Fahrer löst kurz die Bremse und weicht zur Seite aus, statt hinten draufzufahren
  if(c.mist&&c.mist.t==='lock'&&c.mist.until>R.t&&c.lane&&!c.lane.dnf){const Ln=c.lane,g=wrapD(Ln.dist-c.dist);if(g>0&&g<40&&c.v>Ln.v+3){
    if(!c.mist.esc){const w=(Ln.K.w+K.w)/2+1.1,l=Ln.d-w,r=Ln.d+w,lim2=HW+KERB+2;c.mist.esc=Math.abs(l)<lim2&&(Math.abs(r)>=lim2||Math.abs(l-c.d)<Math.abs(r-c.d))?l:r;c.mist.k=Math.max(c.mist.k,.86);}
    tgt=c.mist.esc;}}
  // nach einem Ausritt sicher zurück auf die Strecke: erst wenn von hinten kein schnelleres Auto kommt, dann eine Weile am Rand bleiben
  if(c.offT)c.rejU=R.t+3;
  if(c.offT||c.rejU>R.t){const sd=Math.sign(c.d)||1;let clear=1;
    for(const o of R.cars){if(o===c||(o.dnf&&!o.wreck)||o.ps||o.offT)continue;const g=wrapD(c.dist-o.dist);if(g>-3&&g<Math.max(25,(o.v-c.v)*2.6)&&o.v>c.v+3){clear=0;break;}}
    if(c.offT)tgt=clear?sd*(HW-1.8):sd*(HW+KERB+2.4);else if(!clear)tgt=sd*(HW-1.2);}
  // Platz lassen, wenn jemand neben einem ist
  let eng=0;for(const o of R.cars){if(o===c||(o.dnf&&!o.wreck)||onLane(o)!==onLane(c))continue;const ds=wrapD(o.dist-c.dist);if(Math.abs(ds)>(o.K.L+K.L)/2+1.5)continue;
    const need=(o.K.w+K.w)/2+.6,t0=tgt;if(c.d>=o.d)tgt=Math.max(tgt,o.d+need);else tgt=Math.min(tgt,o.d-need);if(tgt!==t0)eng=1;}
  // gegen Wackeln: eine Spur halten statt im Takt der Entscheidungen hin und her; zurück zur Linie langsam einblenden
  c.urg=eng||(c.mist&&c.mist.until>R.t)||c.offT||c.rejU>R.t||c.blue||c.spin?1:0;
  if(!c.urg){if(tgt!==rlI){c.holdU=R.t+1.3;c.holdE=tgt-rlI;}else if(c.holdU>R.t)tgt=rlI+c.holdE*Math.min(1,(c.holdU-R.t)/1.3);}
  if(c.ps===1&&!c.offT)tgt=Math.min(tgt,HW+.6-K.w/2);
  c.onRL=tgt===rlI?1:0;c.tgt=clamp(tgt,-(HW+KERB+5),HW+KERB+5);
}
/* ---------- KI-Teamchef: entscheidet für beide Autos seines Teams wie ein Spieler ---------- */
function baseWear(c){return c.wb>0?c.wb:c.tm*LEN/R.wl*1.05;}
function lifeL(c,t,m){return .8/(baseWear(c)*TYC[t].wr*MODE[m==null?1:m].w*(R.tf?R.tf[t].w:1));}
function pickTyre(c,rem){const two=R.rule&&Object.keys(c.used).length<2,ok=t=>!(two&&c.used[t]);
  for(const t of ['S','M','H'])if(ok(t)&&lifeL(c,t)>=rem+.3)return t;return ok('H')?'H':'M';}
// Zeitverlust eines Boxenstopps (Durchfahrt mit Tempolimit statt Renntempo, Standzeit, Bremsen und Anfahren)
function boxVerlust(c){return PITL/PITV-PITL/Math.max(30,c.K.vm*.8)+c.K.stop+2.2;}
function aiBoss(t,nur){const cs=R.cars.filter(c=>c.team===t);
  for(const c of cs){if(c.dnf||c.fin||c.ps>=2||R.t-R.goT<3||(nur&&!c.auto))continue;
    const mate=cs.find(o=>o!==c),lapNow=c.ld+1,rem=R.L-lapNow,frac=c.dist>=0?(c.dist%LEN)/LEN:0,per=baseWear(c)*TYC[c.ty.c].wr,wEnd=c.ty.w+per*(1-frac);
    const two=R.rule&&Object.keys(c.used).length<2,f=c.K.k==='f';
    const emerg=c.dm.pn||(f?c.dm.fw>.35:c.dm.fd>.55)||c.dm.rw>.6;
    let why='';
    if(rem>=1){
      const wFin=wEnd+per*rem;
      if(emerg)why='Schaden';
      else if(two&&rem<=1)why='Pflicht';
      // unter dem virtuellen Safety Car kostet ein Stopp weniger Zeit
      else if((R.vsc||R.sc)&&rem>=2&&(two||c.ty.w>.3)&&c.vscNo!==(R.sc?'s'+R.scId:R.vscId)){if(rnd()<.55+.4*(t.agg==null?.6:t.agg))why=R.sc?'SC':'VSC';else c.vscNo=R.sc?'s'+R.scId:R.vscId;}
      else if(!two&&wFin<=.95)why='';
      else if(wEnd+per>.86)why='Reifen';
      else if(wEnd>=.5||two&&wEnd>=.35){
        const o=R.ord,pos=o.indexOf(c),A=o[pos-1],B=o[pos+1];
        if(B&&B.team!==t&&wEnd+per*2>.8&&rem>=3){const g=gapOf(B,c);if(g&&(g.l||(g.s!=null&&g.s>boxVerlust(c)+1.5)))why='Freier Stopp';}
        else if(!B&&wEnd+per*2>.8&&rem>=3)why='Freier Stopp';
        if(!why){
        if(A&&A.team!==t&&!A.ps&&A.stops===c.stops&&A.ty.age>=c.ty.age-1){const g=gapOf(c,A);if(g&&g.s!=null&&g.s<2.2&&rnd()<.3+.6*t.agg)why='Undercut';}
        if(!why&&B&&B.team!==t&&B.ps>=1&&B.ps<=3&&B.stops===c.stops){const g=gapOf(B,c);if(g&&g.s!=null&&g.s<3.5)why='Konter';}}}
      if(why&&!emerg&&why!=='Pflicht'&&why!=='VSC'&&why!=='SC'&&mate&&(mate.boxReq||(mate.ps>=1&&mate.ps<=3))&&wEnd<.9)why='';}
    if(why&&!c.boxReq){c.boxReq=1;c.boxC=emerg&&rem<=2&&!two?(c.ty.w<.5?c.ty.c:'S'):pickTyre(c,rem);c.why=why;
      if(why==='Undercut'||why==='Konter')c.push=lapNow+1;
      note(c,'kommt rein ('+why+')','b');}
    else if(c.boxReq&&!emerg&&c.ps===0&&c.why==='Reifen'&&!two&&c.ty.w+per*(rem+1-frac)<=.95){c.boxReq=0;c.boxC=null;}
    // Teamorder: ist der Teamkollege direkt dahinter klar schneller (frischere Reifen, andere Strategie), wird getauscht.
    // Nicht im Zweikampf mit einem fremden Auto, nicht in Runde 1 und höchstens einmal pro Minute.
    if(!t.hum&&mate&&!mate.dnf&&!mate.fin&&!mate.ps&&!c.ps&&!R.sc&&!R.vsc&&c.ld>=1&&c.behind===mate&&c.gapB<18&&mate.ld===c.ld&&!(c.lassU>R.t)&&R.t>(c.tauschNo||0)){
      const pm=mate.pace*mate.K.pf*gripAct(mate),pc=c.pace*c.K.pf*gripAct(c),A=c.ahead;
      if(pm>pc*1.006&&!(A&&A.team!==t&&c.gapA<20&&pm<pc*1.012)){c.lassU=R.t+14;c.tmM=mate;c.tauschNo=R.t+90;note(c,'lässt '+mate.code+' vorbei (Teamorder)','b');}}
    // Fahrmodus: schonen, wenn niemand in Reichweite ist und die Reifen sonst nicht halten; angreifen, wenn vorne jemand in Reichweite ist
    const stopPlanned=c.boxReq||two||wEnd+per*rem>.95,g=c.gapA,gB=c.gapB,frei=g>60&&gB>60;
    let m=1;if(!stopPlanned&&wEnd+per*rem>.8)m=0;else if(frei&&wEnd+per*rem>.7&&c.en>.6)m=0;
    if(c.push>=lapNow&&c.en>.1)m=2;
    else if(rem<=1&&c.ty.w<.78)m=2;
    else if(g<24&&c.agr>.45&&c.ty.w<.65&&c.en>.3&&c.ahead&&c.ahead.team!==t&&(stopPlanned||wEnd+per*1.5*rem<.85))m=2;
    else if(rem<=3&&g<40&&c.ty.w<.7&&c.en>.25&&c.ahead&&c.ahead.team!==t)m=2;   // Schlussattacke
    if(m===1&&c.en<.4&&!(rem<=1))m=1;   // Normal lädt die Energie wieder auf
    c.mode=m;}}
function rollMistake(c){if(c.ps||c.fin||c.offT||!R.go)return;
  const p=(R.phase==='q'?.0045:.0075)*c.cons*MODE[c.em==null?c.mode:c.em].m*(1+1.2*c.ty.w+3*Math.max(0,c.ty.w-.6))*(1+1.6*(c.dr||0))*(c.dm.fw>.3?1.3:1)*(c.K.m||1)*(c.spaet>R.t?1.8:1);
  if(rnd()>=p)return;
  // Verbremser: weniger Bremswirkung, das Auto kommt zu schnell an und schiebt über die Vorderräder nach außen (kein Dreher)
  c.mist={t:'lock',k:.62+rnd()*.16,until:R.t+1.1};c.ty.w+=.012;note(c,'verbremst sich','y');}
function exitMistake(c){if(c.ps||c.fin||c.offT)return;const p=(R.phase==='q'?.0017:.0028)*c.cons*MODE[c.em==null?c.mode:c.em].m*(1+1.6*c.ty.w+4*Math.max(0,c.ty.w-.55))*(1+1.2*(c.dr||0))*(c.K.m||1);
  if(rnd()<p){c.mist={t:'wide',side:c.d>=0?1:-1,until:R.t+1.2+rnd()*.8};note(c,'kommt neben die Strecke','y');}}
// Dreher nur mit Grund: Treffer am Hinterrad, Heck bricht beim Herausbeschleunigen aus, zwei Räder im Gras, harte Landung
const SPINW={kontakt:'dreht sich nach einem Treffer am Hinterrad!',heck:'verliert beim Herausbeschleunigen das Heck und dreht sich!',gras:'dreht sich mit zwei Rädern im Gras!',flug:'landet hart und dreht sich!'};
function startSpin(c,dir,why){if(c.spin||c.air||c.ps>=2||c.dnf)return;const dec=G*(1.05+.35*rnd());c.spin={t:0,dec,dur:clamp(c.v/dec,1.3,3.6),dir:dir||1};c.mist=null;c.ty.w+=.035;note(c,SPINW[why]||'dreht sich!','y',1);}
// Abheben (Formelautos): Vorderrad läuft auf das Hinterrad des Vordermanns. Flugbahn mit Schwerkraft, bei viel Wucht ein Überschlag nach hinten.
function abheben(c,vi){const vz=clamp(2.4+vi*.42,3.5,12.5);c.air={t:0,t0:R.t,T:2*vz/G,vz,k:vz>8.5?1:0,rl:(rnd()-.5)*.7};c.big=1;c.spin=null;c.mist=null;c.z=0;
  note(c,vz>8.5?'steigt nach Rad-an-Rad-Kontakt in die Luft und überschlägt sich!':'hebt nach Rad-an-Rad-Kontakt ab!','r',1);}
// Lage in der Luft aus der Flugzeit (auch für Mitspieler, die nur die Startwerte bekommen)
function luftLage(c,t){const a=c.air;if(!a)return;const f=Math.min(1,Math.max(0,t)/a.T);c.z=Math.max(0,a.vz*t-G*t*t/2);
  c.pitch=a.k?2*Math.PI*f*f*(3-2*f):Math.sin(Math.PI*f)*.5;c.roll=a.rl*Math.sin(Math.PI*f);return f;}
function airTick(c){const a=c.air;a.t+=DT;const f=luftLage(c,a.t);
  c.v=Math.max(0,c.v-1.5*DT);c.dist+=c.v*DT;c.d+=c.vd*DT;wall(c);if(R.tick%3===0)smoke(c,.25);
  if(f>=1&&c.air){c.z=0;c.pitch=0;c.roll=0;c.air=null;sparkAt(c.P[0],c.P[1],12);debris(c,'fw');debris(c,'x');
    c.dm.fw=1;c.dm.rw=Math.min(1,c.dm.rw+.6);if(!c.dm.pn)puncture(c);c.v*=.5;
    if(a.vz>7||rnd()<.45)dnf(c,'Abflug');else startSpin(c,rnd()<.5?1:-1,'flug');}}
function lokal(c,p){const b=c.B,dx=p[0]-b.x,dy=p[1]-b.y;return [(dx*b.ux+dy*b.uy)/b.hl,(dx*b.vx+dy*b.vy)/b.hw];}
function radRad(X,Y,cp,vi){if(X.K.k!=='f'||Y.K.k!=='f'||X.air||Y.air||X.dnf||vi<7||X.v-Y.v<5||wrapD(Y.dist-X.dist)<=0)return 0;
  const a=lokal(X,cp),b=lokal(Y,cp);if(!(a[0]>.55&&Math.abs(a[1])>.45&&b[0]<-.55&&Math.abs(b[1])>.45))return 0;
  if(rnd()>clamp(.12+(vi-7)*.04,0,.45))return 0;
  abheben(X,vi);if(!Y.dm.pn&&rnd()<.6)puncture(Y);Y.dm.rw=Math.min(1,Y.dm.rw+.3);return 1;}
function puncture(c){if(c.dm.pn||c.dnf)return;c.dm.pn=1;note(c,'hat einen Reifenschaden!','r',1);if(!c.team.hum){c.boxReq=1;if(!c.boxC)c.boxC=c.ty.c==='S'?'M':c.ty.c;}}
function dnf(c,why){if(c.dnf)return;c.dnf=why;c.dnfT=R.t;c.park=2.5;c.spin=null;c.boxReq=0;if(c.air){c.air=null;c.z=0;c.pitch=0;c.roll=0;}note(c,'scheidet aus ('+why+')','r',1);
  // nach dem Ausrollen: schwerer Unfall oder Wrack auf der Strecke → meist Safety Car, sonst virtuelles Safety Car
  if(why!=='test'&&R.phase!=='q'){const big=c.big||why==='Unfall'||R.inc&&R.inc.t>R.t-6;R.inc={c,t:R.t+2.7,big};}
  if(c.v>8)debris(c,'x');}
function hitWall(c,side){const vn=Math.abs(c.vd);c.vd=-.25*c.vd;c.ve=-.25*c.ve;c.v*=Math.max(.35,1-vn*.035);if(vn<2.5)return;
  const ang=Math.atan2(vn,c.v+1),f=c.K.k==='f';sparkAt(c.P[0]+NX[c.i]*side*c.K.w/2,c.P[1]+NY[c.i]*side*c.K.w/2,vn);
  if(ang>.45){if(f){const was=c.dm.fw;c.dm.fw=Math.min(1,c.dm.fw+vn/9);if(c.dm.fw>=1&&was<1){debris(c,'fw');note(c,'verliert den Frontflügel in der Mauer','r',1);}}else c.dm.fd=Math.min(1,c.dm.fd+vn/12);}
  else if(vn>5&&rnd()<.25)puncture(c);
  if(R.dbg&&vn>6)R.dbg.push(['WAND',Math.round(R.t-R.goT),Math.round(c.s),c.code,+vn.toFixed(1),Math.round(c.v),side,+c.d.toFixed(1),c.spin?'spin':'',c.mist?c.mist.t:'',c.ld]);
  if(vn>14)dnf(c,'Unfall');else if(vn>6)note(c,'schlägt in die Mauer ein','r',1);}
function wall(c){const K=c.K,i=c.i,r=pRel(c.s),pw=pitW(r);let hi=LIM[0][i]-K.w/2,lo=-(LIM[1][i]-K.w/2);
  if(onLane(c)&&r<PITL){if(pw>=.99)lo=HW+1.85+K.w/2;hi=Math.max(HW+.8-K.w/2,HW+.8+10*pw-K.w/2-.15);}
  else if(pw>=.99&&r<PITL&&!c.dnf)hi=Math.min(hi,HW+1.35-K.w/2);
  if(c.d>hi){if(c.ps===4&&r>PITL-80||c.ps===2&&r<80){c.vd=Math.min(c.vd,0);c.ve=Math.min(c.ve,0);}else if(c.vd>0)hitWall(c,1);c.d=hi;}if(c.d<lo){if(c.vd<0)hitWall(c,-1);c.d=lo;}}
function pitTick(c){const r=pRel(c.s);
  if(c.ps===1&&r<300)c.ps=2;
  if(c.ps===2){const bx=boxStop(c);if(r>=bx-.7&&c.v<1.5){c.v=0;if(R.phase==='q'){c.ps=3;c.pt=1e9;c.qs='box';c.boxReq=0;c.mode=1;return;}if(bx===boxRel(c)){c.ps=3;const rep=(c.K.k==='f'?c.dm.fw>.05||c.dm.rw>.3:c.dm.fd>.2||c.dm.rw>.3);
      c.pt=c.K.stop*(.92+rnd()*.2)+(rep?c.K.rep:0)+(rnd()<.05?2+rnd()*4:0);c.ptot=c.pt;c.rep=rep;}}}
  if(c.ps===3){c.v=0;c.pt-=DT;if(c.pt<=0&&R.phase==='q'){c.ty={c:c.boxC||'S',w:0,cold:.6,age:0};c.dm={fw:0,rw:0,fd:0,pn:0};c.ps=4;return;}
    if(c.pt<=0){const nc=c.boxC||c.ty.c;c.ty={c:nc,w:0,cold:1,age:0};c.wAt=0;c.used[nc]=1;c.why='';
      if(c.rep){c.dm.fw=0;c.dm.rw=0;c.dm.fd=0;}c.dm.pn=0;c.stops++;c.boxReq=0;c.boxC=null;c.pi++;c.ps=4;
      note(c,'Boxenstopp '+c.ptot.toFixed(1).replace('.',',')+' s · '+TYC[nc].n+(c.rep?' + Reparatur':''),c.me?'g':'',c.me);}}
  if(c.ps===4&&r>=PITL&&r<PITL+300)c.ps=0;}
function spinTick(c){const s=c.spin;s.t+=DT;const f=Math.min(1,s.t/s.dur);c.yaw=s.dir*2*Math.PI*(1-Math.pow(1-f,2.2));
  c.v=Math.max(0,c.v-(s.dec+(c.surf===1||c.surf===2?4:0))*DT);c.vd*=Math.exp(-1.2*DT);c.d+=c.vd*DT;c.dist+=c.v*DT;wall(c);
  if(R.tick%3===0){smoke(c,.55);skid(c,1);}
  if(f>=1){c.yaw=0;c.spin=null;c.v=Math.min(c.v,9);c.vd=0;c.ve=0;c.sk=null;}}

function drive(c){
  const K=c.K;
  if(c.dnf){if(c.park>0){c.park-=DT;c.v=Math.max(0,Math.min(c.v,9)-6*DT);const w=1.6;c.vd+=(w*w*(c.tgt-c.d)-2*w*c.vd)*DT;c.d+=c.vd*DT;c.dist+=c.v*DT;wall(c);if(c.park<=0){c.v=0;c.vd=0;c.wreck=Math.abs(c.d)<HW+KERB+1?1:0;}}return;}
  if(!R.go)return;
  if(c.react>0){c.react-=DT;return;}
  if(c.air){airTick(c);return;}
  if(c.ps)pitTick(c);
  if(c.spin){spinTick(c);return;}
  // KI nutzt Push-Energie gezielt zum Angreifen und Verteidigen (c.boostU), sonst gilt der gewählte Modus
  c.em=c.boostU>R.t&&c.en>.05?2:c.mode;const pb=c.em===2&&c.en>0?PUSH:c.em===0?.985:1;
  const i=c.i,kk=RK[K.line];let gA=gripAct(c),gP=gA*MODE[c.em].p;
  // Windschatten auf Geraden, verwirbelte Luft in Kurven
  let drag=1;const A=c.ahead,gap=c.gapA;
  if(A&&gap<40&&!onLane(A)&&!onLane(c)&&Math.abs(A.d-c.d)<4){const f=1-gap/40;if(Math.abs(kk[i])<.0025)drag=1-.16*f;else if(gap<22){const da=(K.k==='f'?.038:.016)*(1-gap/22);gA*=1-da;gP*=1-da;}}
  if(!c.ps&&CORNER[i]){const so=c.d-RL[K.line][i],off=Math.abs(so);if(off>1.2){const pen=1-((so>0)===(kk[i]>0)?.008:.016)*Math.min(5,off-1.2);gA*=pen;gP*=pen;}}
  const ad=Math.abs(c.d);c.surf=!onLane(c)&&ad>HW+KERB?(CORNER[i]?2:1):ad>HW+.3&&!onLane(c)?3:0;
  if(c.surf===1||c.surf===2){gA*=c.surf===2?.42:.55;gP=gA;}else if(c.surf===3){gA*=.98;}
  // Wunschtempo
  const vlim=K.vm*(c.dm.pn?.55:1)*(1-.04*c.dm.rw)*Math.pow(drag/pb,-1/3)*(c.fin?.62:1);
  if(R.tick%2===0||c.vl>1e8)c.vl=look(c,gP);
  let vDes=Math.min(vlim,c.vl,pitV(c));
  // Sicherheitsabstand: zu jedem Auto in der eigenen Spur so schnell, dass man dahinter noch anhalten könnte
  const Ln=c.lane;if(Ln&&!(Ln.dnf&&!Ln.wreck)){const g2=wrapD(Ln.dist-c.dist)-(Ln.K.L+K.L)/2,nw=(Ln.K.w+K.w)/2+.3+(Ln.blue||R.phase==='q'&&Ln.qs!=='fly'?1.2:0),ov=Math.abs(Ln.d-c.d)<nw||Math.abs(Ln.d+Ln.vd*.6-c.d-c.vd*.6)<nw||Math.abs(Ln.d-c.tgt)<nw&&Math.abs(Ln.d-c.d)<nw+3;   // auch wenn man gerade in seine Spur zieht
    // Runde 1 im Pulk: vorsichtiger, weil der Vordermann härter bremsen kann, als man selbst annimmt
    const r1=c.ld<1;if(ov||g2<(r1?20:12)){const bE=(r1?.62:.72)*G*(K.mu+K.ca*c.v*c.v)*gA,safe=(1.6+c.v*.1)*(r1?2.2:1);const lv=Math.max(0,Ln.v+Math.min(0,Ln.ac||0)*.3);vDes=Math.min(vDes,Math.sqrt(Math.max(0,(r1?.8:1)*lv*lv+2*bE*Math.max(0,g2-safe))));}}
  if(c.yel)vDes=Math.min(vDes,c.vl*.93);
  if(R.vsc&&!c.ps&&!c.fin)vDes=Math.min(vDes,Math.min(vlim,c.vl)*.6);
  // Safety Car gilt auch für Autos auf dem Weg zur Box, bis sie wirklich in der Boxengasse sind (sonst fahren sie mit Renntempo in die Kolonne)
  if(R.sc&&(!c.ps||c.ps===1)&&!c.fin)vDes=Math.min(vDes,scZiel(c,Math.min(vlim,c.vl)));
  if(R.phase==='q'&&(c.qs==='out'||c.qs==='in')&&!c.ps)vDes=Math.min(vDes,Math.min(vlim,c.vl)*.88);   // Aufwärm- und Auslaufrunde
  if(c.gibU>R.t)vDes*=.978;if(c.lassU>R.t&&c.behind===c.tmM&&c.gapB<45)vDes*=.96;   // Kurve abgeben / Teamkollegen vorbeilassen
  if(c.blue)vDes*=.985;if(c.offT)vDes=Math.min(vDes,c.surf===2?18:28);
  // längs
  c.vD=vDes;const v=c.v,v2=v*v;let a;
  if(v<vDes){a=Math.min(G*K.mu*gA*.95*(R.t<c.launchT?c.launchF:1),K.pw*pb/Math.max(v,4))-K.pw/(K.vm*K.vm*K.vm)*v2*drag;a-=G*GRD[i];a=Math.min(a,(vDes-v)/DT);if(v<vDes-.6)c.brk=0;}
  else{let b=G*(K.mu*(K.br||1)+K.ca*v2)*gA;const lk=c.mist&&c.mist.t==='lock'&&c.mist.until>R.t;if(lk){b*=c.mist.k;if(R.tick%2===0){skid(c,0);if(R.tick%6===0)smoke(c,.35);}}else if(c.sk&&!c.spin)c.sk=null;
    a=-Math.min(b,(v-vDes)/DT);if(!c.brk&&v-vDes>1.5&&c.vl<vlim-1){c.brk=1;rollMistake(c);}}
  if(c.surf===1||c.surf===2){a-=c.surf===2?5+.0012*v2:1.3;if(R.tick%5===0&&v>6)dust(c);}
  c.v=Math.max(0,v+a*DT);c.ac=a;
  // quer: Kurvenlast, Rutschen nach außen, Lenken zum Ziel
  const k=kk[i],cap=(G*(K.mu+K.ca*c.v*c.v)+K.mu*KVW[i]*c.v*c.v)*gA,dem=c.v*c.v*Math.abs(k),capL=cap;
  c.lat=dem/cap;
  if(c.prevLat>.75&&c.lat<.45&&!c.brk)exitMistake(c);c.prevLat=c.lat;
  // seitlich wird relativ zur Ideallinie gerechnet: der Linie folgen kostet nichts extra (steckt schon in der Kurvenlast),
  // nur das Abweichen davon (Überholen, Ausweichen, Box) braucht freie Haftung
  const rl=RL[K.line],rlAt=s=>{const f=sMod(s)/STEP,q=Math.floor(f)%N,t=f-Math.floor(f);return rl[q]+(rl[(q+1)%N]-rl[q])*t;};
  const rl0=rlAt(c.dist),e=c.d-rl0;c.lnO=c.ps?0:lnOff(c,rl0);const etR=c.onRL?c.lnO:c.tgt-rl0,rr=c.ps||c.urg?9:3;if(c.etS==null)c.etS=etR;c.etS+=clamp(etR-c.etS,-rr*DT,rr*DT);
  // Das wirksame Ziel bleibt auf der Strecke: schwenkt die Ideallinie schnell quer (vor Schikanen), darf die nachlaufende Vorgabe niemanden ins Gras tragen.
  // Ausnahmen: Boxengasse, Ausritt/Wiedereinfädeln und ein gewollter Fahrfehler (zu weit).
  if(!(c.ps>=2||c.offT||c.rejU>R.t||c.mist&&c.mist.t==='wide'&&c.mist.until>R.t)){const lm=HW-K.w/2+.4+(c.ps===1?.4:0);c.etS=clamp(c.etS,-lm-rl0,lm-rl0);}
  const et=c.etS;
  const ex=dem-capL,out=k>0?-1:1,w=onLane(c)?1.4:1.9,spare=Math.max(1.6,(capL-Math.min(dem,capL))*.85);
  // Reibungskreis mit Vorzeichen: die Kurve öffnen (gerader fahren als die Linie) entlastet die Reifen und ist frei, enger ziehen kostet die Reserve
  const sk=k>0?1:-1,dmC=Math.min(dem,capL),aLo=Math.min(-1.6,(-capL-sk*dmC)*.85),aHi=Math.max(1.6,(capL-sk*dmC)*.85);
  let ae=clamp(w*w*(et-e)-2*w*c.ve,aLo,aHi);
  if(ex>0&&!c.ps){ae+=out*ex*.9;
    // zu schnell in der Kurve: auf der Bremse schiebt das Auto über die Vorderräder (kein Dreher). Mit Gas kann das Heck ausbrechen,
    // vor allem mit abgefahrenen oder kalten Reifen, im Angriffsmodus und mit beschädigtem Heckflügel.
    if(a>0&&ex>cap*.22&&!c.surf){const hk=(1+2.2*Math.max(0,c.ty.w-.6))*(1+1.5*c.ty.cold)*(c.em===2?1.5:1)*(1+1.5*c.dm.rw)*(c.dm.pn?2:1);
      if(rnd()<DT*.9*hk*(ex/cap))startSpin(c,-out,'heck');}
    if(R.tick%4===0&&ex>cap*.08)skid(c,0);}
  // zwei Räder im Gras mit Querbewegung: das Heck kann kommen
  if(c.surf===2&&c.v>26&&Math.abs(c.vd)>3.2&&rnd()<DT*.1)startSpin(c,c.vd>0?1:-1,'gras');
  const vem=Math.min(.2*c.v+1.5,c.ps?7:c.ld<1?3.5:4.5);c.ve=clamp(c.ve+ae*DT,-vem,vem);
  const d0=c.d;c.dist+=c.v*DT*Math.cos(Math.atan2(c.vd,Math.max(c.v,1)))/Math.max(.5,1-CU[i]*c.d);
  c.d=rlAt(c.dist)+e+c.ve*DT;c.vd=(c.d-d0)/DT;
  wall(c);
  c.offT=!onLane(c)&&Math.abs(c.d)>HW+KERB;
  // Reifen
  const use=.55+.6*Math.min(1.2,c.lat)+.35*Math.min(1,Math.abs(a)/20)+(c.surf===1||c.surf===2?.4:0);
  const tf=R.tf?R.tf[c.ty.c]:null;
  c.ty.w+=c.v*DT*use*TYC[c.ty.c].wr*MODE[c.em].w*c.tm/R.wl*(tf?tf.w:1)*(R.phase==='q'?.35:1)*(K.wrf||1);c.ty.cold=Math.max(0,c.ty.cold-c.v*DT/1500*(tf?tf.k:1));
  // Push-Energie: Angriff verbraucht sie beim Beschleunigen, Normal und Schonen laden sie wieder auf
  const ev=MODE[c.em].e;c.en=clamp((c.en==null?1:c.en)+(ev<0?(a>0?ev*1.6:0):ev)*c.v*DT/LEN,0,1);
  if(c.ty.w>1.02&&!c.dm.pn&&rnd()<DT*.05)puncture(c);
  if(c.dm.pn&&R.tick%8===0&&c.v>8)sparkAt(c.P[0],c.P[1],3);
}

function collide(){const cs=R.cars.filter(c=>(!c.dnf||c.wreck)&&!c.air&&!(R.phase==='q'&&c.ps>=2));
  for(const c of cs)c.B=box(c);
  for(let a=0;a<cs.length;a++)for(let b=a+1;b<cs.length;b++){const A=cs[a],B=cs[b];
    if(Math.abs(wrapD(A.dist-B.dist))>12||(A.fin&&B.fin)||A.ps===3&&B.ps===3)continue;
    const r=sat(A.B,B.B);if(r)resolve(A,B,r);}}
function resolve(A,B,r){const n=[r.nx,r.ny],p=r.pen/2+.01,mA=A.wreck||A.ps===3?20:1,mB=B.wreck||B.ps===3?20:1,sA=mB/(mA+mB),sB=mA/(mA+mB);
  const tA=[Math.cos(A.P[2]),Math.sin(A.P[2])],nA=[-tA[1],tA[0]],tB=[Math.cos(B.P[2]),Math.sin(B.P[2])],nB=[-tB[1],tB[0]];
  A.dist-=(n[0]*tA[0]+n[1]*tA[1])*p*2*sA;A.d-=(n[0]*nA[0]+n[1]*nA[1])*p*2*sA;
  B.dist+=(n[0]*tB[0]+n[1]*tB[1])*p*2*sB;B.d+=(n[0]*nB[0]+n[1]*nB[1])*p*2*sB;
  const vA=[A.v*tA[0]+A.vd*nA[0],A.v*tA[1]+A.vd*nA[1]],vB=[B.v*tB[0]+B.vd*nB[0],B.v*tB[1]+B.vd*nB[1]];
  const vn=(vB[0]-vA[0])*n[0]+(vB[1]-vA[1])*n[1];
  if(vn<0){const j=-1.35*vn/(1/mA+1/mB),dA=[-j/mA*n[0],-j/mA*n[1]],dB=[j/mB*n[0],j/mB*n[1]];
    A.v=Math.max(0,A.v+dA[0]*tA[0]+dA[1]*tA[1]);A.vd+=dA[0]*nA[0]+dA[1]*nA[1];A.ve+=dA[0]*nA[0]+dA[1]*nA[1];B.v=Math.max(0,B.v+dB[0]*tB[0]+dB[1]*tB[1]);B.vd+=dB[0]*nB[0]+dB[1]*nB[1];B.ve+=dB[0]*nB[0]+dB[1]*nB[1];}
  const vi=Math.max(0,-vn),key=Math.min(A.id,B.id)*64+Math.max(A.id,B.id);
  if(vi<.7||(R.cool[key]||0)>R.t)return;R.cool[key]=R.t+.6;
  if(R.dbg&&vi>5)R.dbg.push([Math.round(R.t-R.goT),Math.round(A.s),A.code,B.code,+vi.toFixed(1),Math.round(A.v),Math.round(B.v),(A.spin?'A-spin ':'')+(B.spin?'B-spin ':'')+(A.mist&&A.mist.until>R.t?'A-'+A.mist.t+' ':'')+(B.mist&&B.mist.until>R.t?'B-'+B.mist.t+' ':'')+(A.offT?'A-off ':'')+(B.offT?'B-off ':'')+(A.ld<1?'L1 ':'')+(A.lane===B?'A-lane ':'')+(B.lane===A?'B-lane ':''),+wrapD(B.dist-A.dist).toFixed(1),+(B.d-A.d).toFixed(1)]);
  const cp=contactPt(A.B,B.B);sparkAt(cp[0],cp[1],vi);
  if(radRad(A,B,cp,vi)||radRad(B,A,cp,vi))return;
  const ea=zoneHit(A,cp,vi,B,-n[0],-n[1]),eb=zoneHit(B,cp,vi,A,n[0],n[1]);
  if(!ea&&!eb&&(A.me||B.me)&&vi>1.5)feed('<b>'+A.code+'</b> und <b>'+B.code+'</b> berühren sich','y');}
function zoneHit(c,cp,vi,o,ix,iy){if(c.dnf)return 0;if(c.ld<1)vi*=.7;vi*=c.K.dmf||1;   // Runde 1: im Gedränge meist nur Rempler, selten gleich der Flügel ab
  const b=c.B,dx=cp[0]-b.x,dy=cp[1]-b.y,lx=(dx*b.ux+dy*b.uy)/b.hl,ly=(dx*b.vx+dy*b.vy)/b.hw,f=c.K.k==='f';let ev='',cl='y';
  if(lx>.5){ // vorne: nur hier kann der Frontflügel leiden
    if(f){const add=clamp((vi-2)/7,0,1.1),was=c.dm.fw;c.dm.fw=Math.min(1,c.dm.fw+add);
      if(c.dm.fw>=1&&was<1){ev='verliert den Frontflügel';cl='r';debris(c,'fw');}else if(add>.12&&was<.3)ev='beschädigt den Frontflügel';}
    else{const add=clamp((vi-2)/9,0,1);c.dm.fd=Math.min(1,c.dm.fd+add);if(add>.2){ev='beschädigt die Front';if(c.dm.fd>.6)debris(c,'fd');}}}
  else if(lx<-.5){ // hinten: angetippt am Heck kann zum Dreher führen
    const add=clamp((vi-2.5)/(f?8:10),0,1);c.dm.rw=Math.min(1,c.dm.rw+add);if(add>.3){ev=f?'beschädigt den Heckflügel':'beschädigt das Heck';if(add>.6)debris(c,'rw');}
    if(f&&vi>3&&rnd()<.12)puncture(c);}
  else{if(f&&Math.abs(lx)>.28&&vi>1.8&&rnd()<.06*vi)puncture(c);else if(!f&&vi>3&&rnd()<.025*vi)puncture(c);}
  // Drehmoment aus dem Stoß: nur ein seitlicher Treffer hinter der Mitte (am Hinterrad) dreht das Auto, ein Schubser gerade von hinten nicht
  if(lx<-.2&&ix!=null){const jl=ix*b.ux+iy*b.uy,jq=ix*b.vx+iy*b.vy,tz=(lx*b.hl*jq-ly*b.hw*jl)/b.hl;
    if(Math.abs(tz)>.3&&vi>2&&rnd()<clamp(.1+.08*vi*Math.abs(tz),0,.85))startSpin(c,tz>0?1:-1,'kontakt');}
  if(vi>21)dnf(c,'Unfall');
  if(ev){note(c,ev+' (Kontakt mit '+o.code+')',cl,1);return 1;}return 0;}

/* ---------- Zeitnahme ---------- */
function timing(){for(const c of R.cars){if(c.dnf||!R.go)continue;const ld=c.dist>=0?Math.floor(c.dist/LEN):-1;
    if(ld>c.ld){if(c.ld>=0){const lt=R.t-c.lapT0;c.laps.push(lt);c.last=lt;if(lt<c.best)c.best=lt;
        if(lt<R.fl.t){R.fl={t:lt,c};if(c.ld>=1)flBanner(c,lt);}}
      c.lapT0=R.t;c.ld=ld;if(c.ty.age>=1){const b=(c.ty.w-(c.wAt||0))/MODE[c.mode].w/TYC[c.ty.c].wr;c.wb=c.wb>0?c.wb*.5+b*.5:b;}c.wAt=c.ty.w;c.ty.age++;
      if(R.flag&&!c.fin){c.fin=++R.fc;c.ft=R.t;c.rd=ld*LEN;}
      else if(!R.flag&&ld>=R.L){R.flag=1;R.flagT=R.t;c.fin=++R.fc;c.ft=R.t;c.rd=ld*LEN;feed('<b>'+c.code+'</b> gewinnt das Rennen! Zielflagge.','g');}}
    const key=c.dist>=0?Math.floor(c.dist/(LEN/NS)):-1;if(key>c.key){c.key=key;c.kt=R.t;if(R.first[key]==null)R.first[key]=R.t;c.mt[key&255]=[key,R.t];}}
  if(R.flag&&!R.done&&(R.cars.every(c=>c.fin||c.dnf)||R.t-R.flagT>150))endRace();}
function rank(){if(R.phase==='q')return R.cars.slice().sort((a,b)=>(a.qBest-b.qBest)||(a.id-b.id));return R.cars.slice().sort((a,b)=>{if(!!a.dnf!==!!b.dnf)return a.dnf?1:-1;if(a.dnf)return b.dnfT-a.dnfT;
  const ra=a.fin?a.rd:a.dist,rb=b.fin?b.rd:b.dist;if(Math.abs(ra-rb)>1e-6)return rb-ra;return (a.ft||0)-(b.ft||0);});}
function gapOf(c,ref){if(!ref||ref===c)return null;if(c.fin&&ref.fin){const dl=ref.ld-c.ld;return dl>0?{l:dl}:{s:c.ft-ref.ft};}
  const dd=(ref.fin?ref.rd:ref.dist)-c.dist;if(dd>LEN)return {l:Math.floor(dd/LEN)};
  const e=ref.mt[c.key&255];if(e&&e[0]===c.key)return {s:Math.max(0,c.kt-e[1])};return null;}
function fmt(t){if(!(t<1e8))return '—';const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(3).replace('.',',');}
const fg=g=>!g?'—':g.l?'+'+g.l+' Rd.':'+'+g.s.toFixed(1).replace('.',',');

/* ---------- Ablauf ---------- */
function step(){R.t+=DT;R.tick++;
  if(!R.go){R.lt+=DT;const on=R.lt<.9?0:Math.min(5,Math.floor(R.lt/.9));if(on!==R.lon){R.lon=on;lightsUI(on);}
    // Startaufstellung: deine Starttreifen lassen sich bis zum Erlöschen der Ampel noch ändern
    for(const c of R.cars)if(c.team.hum&&c.boxC&&c.boxC!==c.ty.c){c.ty.c=c.boxC;c.used={};c.used[c.boxC]=1;c.plan=[{c:c.boxC}];}
    if(R.lt>=4.5+R.hold){R.go=1;R.goT=R.t;lightsUI(-1);R.cars.forEach(c=>{if(c.team.hum)c.boxC=null;c.react=c.rt+(rnd()<.06?.25:0);const r=rnd();c.launchF=r<.07?.6:r<.17?1.07:1;c.launchT=R.t+2.4;if(c.launchF<1)note(c,'erwischt einen schlechten Start','y');});
      feed('<b>Lights out and away we go!</b>','g');}}
  for(const c of R.cars){c.s=sMod(c.dist);c.i=idx(c.s);}
  if(R.go&&R.tick%6===0){for(const c of R.cars)brain(c);for(const c of R.cars)druck(c);vscTick();}
  if(R.phase==='q'){if(R.tick%60===3)qBoss();}
  else if(R.go&&R.tick%60===3)for(const t of R.teams){if(!t.hum)aiBoss(t);else if(R.cars.some(c=>c.team===t&&c.auto))aiBoss(t,1);}
  if(R.go&&R.tick%60===31&&R.phase!=='q')funk();
  if(R.tick%120===0&&R.phase!=='q'){const l=R.ord[0];R.gum=.985+.015*Math.min(1,Math.max(0,l?l.ld:0)/Math.max(2,R.L*.6));}
  // Streckentemperatur ändert sich langsam (Wolken, Sonne)
  if(R.tick%240===0&&R.wx){const f=clamp((R.t-R.goT)/Math.max(60,R.L*95),0,1);R.wx.trk=Math.round((R.wx.t0+R.wx.dr*f)*10)/10;wxFak();}
  // Ausrichtung mit geglätteter Quergeschwindigkeit: die Ideallinie ist ein Polygonzug, roh springt vd an jedem Stützpunkt (Zittern)
  for(const c of R.cars){drive(c);c.vdS=(c.vdS||0)+(c.vd-(c.vdS||0))*.12;c.s=sMod(c.dist);c.i=idx(c.s);c.P=pose(c.dist,c.d);c.hd=c.P[2]+(c.spin||c.dnf?0:Math.atan2(c.vdS,Math.max(c.v,3)))+c.yaw;}
  if(R.sc)scMove();
  if(R.go)collide();
  for(const c of R.cars){c.s=sMod(c.dist);c.i=idx(c.s);c.P=pose(c.dist,c.d);c.hd=c.P[2]+(c.spin||c.dnf?0:Math.atan2(c.vdS,Math.max(c.v,3)))+c.yaw;}
  if(R.phase==='q')qTiming();else timing();fxStep();
  if(R.tick%30===0)watchOrder();}
/* ---------- Qualifying: freie Zeiteinteilung, Aufwärmrunde, zwei schnelle Runden, Auslaufrunde. Die Strecke wird mit der Zeit griffiger. ---------- */
function rundeSchaetzen(K){const v=vProfile(K).v;let t=0;for(let i=0;i<N;i++)t+=STEP/Math.max(5,v[i]);return t*1.02;}
function qualiStart(){const fd=$('#feed');if(fd)fd.innerHTML='';R.phase='q';R.go=1;R.goT=R.t;R.lon=-1;lightsUI(-1);R.gum=.975;R.speed=Math.max(R.speed||1,4);
  const lt=rundeSchaetzen(R.cars[0].K);R.qLen=Math.round(lt*6.4/10)*10;R.qEnd=R.t+R.qLen;R.qFlag=0;R.qDone=0;R.qLt=lt;
  for(const c of R.cars){c.dist=PIT0+qSpot(c)-LEN;c.d=HW+.8+7.2;c.tgt=c.d;c.v=0;c.ps=3;c.pt=1e9;c.qs='box';c.qBest=1e9;c.qRuns=0;c.ld=-1;c.key=-1;c.react=0;
    c.ty={c:'S',w:0,cold:.6,age:0};c.boxC='S';c.mode=1;c.en=1;c.s=sMod(c.dist);c.i=idx(c.s);c.P=pose(c.dist,c.d);c.hd=c.P[2];
    c.qGo=!c.team.hum||c.auto?R.t+R.qLen*(.03+rnd()*.42):null;}
  R.ord=rank();R.ord.forEach((c,i)=>R.prev[c.id]=i);
  feed('<b>Qualifying</b> · '+Math.round(R.qLen/60)+' Minuten. Schick deine Fahrer mit „Raus“ auf die Strecke: Aufwärmrunde, zwei schnelle Runden, dann zurück. Später ist die Strecke griffiger, aber die Zeit wird knapp.','g');}
function rausFahren(c,t){if(R.phase!=='q'||c.qs!=='box'||R.qFlag||c.dnf)return;c.boxC=TYC[t]?t:(c.boxC||'S');c.pt=.4;c.qs='out';c.qRuns++;c.qGo=null;c.mode=0;}
// Tagesform je schneller Runde: nicht jede Runde gelingt perfekt (unkonstante Fahrer streuen mehr)
function qForm(c){return 1-Math.abs(rnd()+rnd()-1)*.011*clamp(c.cons,.5,1.6);}
function qBoss(){for(const c of R.cars){if(c.dnf)continue;
    if((!c.team.hum||c.auto)&&c.qs==='box'&&c.qGo!=null&&R.t>=c.qGo)rausFahren(c,'S');
    // zweiter Versuch der KI, wenn noch genug Zeit ist und die erste Runde nichts taugte
    if((!c.team.hum||c.auto)&&c.qs==='box'&&c.qGo==null&&c.qRuns===1&&R.qEnd-R.t>R.qLt*3&&rnd()<.25)c.qGo=R.t+2+rnd()*20;
    if(c.auto&&c.qs==='box'&&c.qGo==null&&c.qRuns===0&&!R.qFlag)c.qGo=R.t+rnd()*8;
    // noch keine gültige Zeit: sofort noch einmal raus, solange es reicht
    if((!c.team.hum||c.auto)&&c.qs==='box'&&c.qGo==null&&c.qRuns>=1&&c.qRuns<3&&c.qBest>=1e8&&R.qEnd-R.t>R.qLt*1.6&&!R.qFlag)c.qGo=R.t+1+rnd()*4;}}
function qTiming(){R.gum=.975+.013*clamp((R.t-R.goT)/R.qLen,0,1);
  for(const c of R.cars){if(c.dnf){if(c.wreck&&R.t-c.dnfT>20){c.wreck=0;c.d=Math.sign(c.d||1)*(HW+KERB+8);c.P=pose(c.dist,c.d);}continue;}
    const ld=c.dist>=0?Math.floor(c.dist/LEN):-1;
    if(ld>c.ld){
      if(c.qs==='fly'){const lt=R.t-c.lapT0;
        if(c.qOk&&lt>20){c.last=lt;c.laps.push(lt);if(lt<c.qBest){c.qBest=lt;c.best=lt;}
          if(lt<R.fl.t){R.fl={t:lt,c};flBanner(c,lt,'Bestzeit');}}
        else if(!c.qOk)note(c,'Runde gestrichen (Dreher oder Strecke verlassen)','y');
        c.qFl=(c.qFl||0)+1;if(c.qFl>=2||R.qFlag){c.qs='in';c.boxReq=1;c.mode=0;}else{c.lapT0=R.t;c.qOk=1;c.en=1;c.qf=qForm(c);}}
      else if(c.qs==='out'&&c.ps===0){if(R.qFlag){c.qs='in';c.boxReq=1;}else{c.qs='fly';c.lapT0=R.t;c.qOk=1;c.qFl=0;c.mode=2;c.en=1;c.qf=qForm(c);}}
      c.ld=ld;}
    if(c.qs==='fly'&&c.qOk&&(c.spin||c.air||c.offT&&Math.abs(c.d)>HW+KERB+1))c.qOk=0;
    const key=c.dist>=0?Math.floor(c.dist/(LEN/NS)):-1;if(key>c.key){c.key=key;c.kt=R.t;c.mt[key&255]=[key,R.t];}}
  if(!R.qFlag&&R.t>=R.qEnd){R.qFlag=1;feed('<b>Zielflagge im Qualifying</b> · Wer auf einer schnellen Runde ist, darf sie noch beenden.','y');
    R.cars.forEach(c=>{if(c.qs==='out'){c.qs='in';c.boxReq=1;}c.qGo=null;});}
  if(R.qFlag&&!R.qDone&&R.cars.every(c=>c.dnf||c.qs==='box'||c.qs==='in'))qualiEnde();}
function qualiEnde(){if(R.qDone)return;R.qDone=1;R.skipQ=0;const o=rank();R.qres=o.map(c=>c.id);R.ord=o;
  const p=o[0];if(p&&p.qBest<1e8){flBanner(p,p.qBest,'Pole Position');feed('<b>Pole Position</b> für '+esc(p.name)+' ('+esc(p.team.n)+') · '+fmt(p.qBest),'g');}
  R.cars.forEach(c=>{if(c.team.hum)c.boxC='M';});tower();
  const RR=R;setTimeout(()=>{if(R===RR&&R.phase==='q')qErgebnis();},1400);}
// Vom Qualifying ins Rennen: frische Autos in der Reihenfolge der Zeiten, deine Starttreifen aus der Startaufstellung
function zumRennen(order){if(!R||R.phase!=='q')return;const old=R,ids=order||old.qres||rank().map(c=>c.id);
  const cars=old.cars.map(c=>{const n=mkCar(...c._a);n.auto=c.auto;n.qBest=c.qBest;n.stT=c.team.hum?(c.boxC||'M'):null;return n;});
  startGrid(old.L,old.ser,old.rule,cars,old.teams,c=>c.stT?[{c:c.stT}]:null,old.wx,ids.map(id=>cars[id]));
  R.kar=old.kar;R.net=old.net;R.rid=old.rid;R.qres=ids;R.speed=1;R.wx.t0=old.wx.trk;
  $('#flb').classList.remove('on');if(window.TC3D&&TC3D.neuLack)TC3D.neuLack();$('#md').classList.remove('on');MDV='';speedUI();V.sel=R.cars.find(c=>c.me)||R.cars[0];tower();cardsUI();topUI();}
/* ---------- Druck, virtuelles Safety Car, Funk ---------- */
// Druck steigt im Zweikampf (Hintermann dicht dran, eigener Angriff) und baut sich in freier Fahrt ab. Mehr Druck, mehr Fehler.
function druck(c){const d=c.dr||0;if(c.dnf||c.fin||c.ps||R.vsc){c.dr=Math.max(0,d-.012);return;}
  const B=c.behind,A=c.ahead;let z=0;
  if(B&&!B.ps&&!B.dnf&&c.gapB<16&&Math.abs(B.dist-c.dist)<80)z+=(1-c.gapB/16)*.85;
  if(c.pass||(A&&!A.ps&&!A.dnf&&c.gapA<8&&Math.abs(A.dist-c.dist)<80))z+=.3;
  z=Math.min(1,z)*clamp(.45+.45*c.cons,.55,1.25);c.dr=d+(z-d)*(z>d?.018:.008);}
function vscStart(c){if(R.vsc||R.sc||R.net==='c'||!R.go||R.flag||R.t-R.goT<6||R.phase==='q')return;const l=R.ord[0];if(l&&l.ld>=R.L-1)return;if(rnd()>.8)return;
  R.vsc=R.t+18+rnd()*14;R.vscId++;feed('<b>Virtuelles Safety Car</b> · Unfall von '+c.code+'. Alle fahren 40 % langsamer, Überholen ist verboten. Ein Boxenstopp kostet jetzt weniger Zeit.','y');}
/* ---------- Safety Car: holt den Führenden an der Boxenausfahrt ab, das Feld sammelt sich dahinter, Restart an der Linie ---------- */
const SCX=()=>sMod(PIT0+PITL);   // Boxenausfahrt
function scV(i){return Math.min(vProfile(R.cars[0].K).v[i]*.6,46);}
function scStart(c){if(R.sc||R.vsc||R.net==='c'||!R.go||R.flag||R.t-R.goT<6||R.phase==='q')return;const l=R.ord[0];if(l&&l.ld>=R.L-1)return vscStart(c);
  R.sc={st:'wartet',t0:R.t,dist:0,d:0,v:0,vd:0,P:null,hd:0,lr:0};R.scId=(R.scId||0)+1;
  feed('<b>Safety Car</b> · Unfall von '+c.code+'. Überholverbot, das Feld sammelt sich hinter dem Safety Car. Ein Boxenstopp kostet jetzt wenig Zeit.','y');}
function scLeader(){return R.ord.find(c=>!c.dnf&&!c.fin&&!onLane(c)&&!c.air)||R.ord[0];}
function scSchlange(){const o=R.ord.filter(c=>!c.dnf&&!c.fin&&!c.ps);for(let i=1;i<o.length;i++){const g=wrapD(o[i-1].dist-o[i].dist);if(g>110)return 0;}return 1;}
function scTick(){const S=R.sc;if(!S)return;const L=scLeader();
  if(S.st==='wartet'){if(!L)return;const g=wrapD(SCX()-40-L.dist),ok=g>60&&g<420;
    if(ok||R.t-S.t0>150){S.dist=L.dist+(ok?g:250);S.d=ok?HW+3.4:RL0[idx(S.dist)];S.v=ok?20:L.v*.8;S.st='draussen';S.tr=R.t;S.lr=pRel(S.dist);
      feed('Das <b>Safety Car</b> fährt vor dem Führenden auf die Strecke.','y');}return;}
  if(S.st==='draussen'&&R.t-S.t0>45){R.cars.forEach(c=>{if(c.wreck){c.wreck=0;c.d=Math.sign(c.d||1)*(HW+KERB+8);c.P=pose(c.dist,c.d);}});   // Streckenposten räumen auf
    if(R.t-S.tr>35&&scSchlange()){S.st='rein';feed('<b>Safety Car</b> kommt am Ende dieser Runde rein.','y');}}
  if(S.st==='restart'&&L&&L.ld>S.ld){R.sc=null;feed('<b>Restart!</b> Freie Fahrt, überholen ist wieder erlaubt.','g');}}
// Bewegung jeden Rechenschritt: Tempo nach Profil, seitlich zur Ideallinie bzw. in die Boxengasse
function scMove(){const S=R.sc;if(!S||S.st==='wartet'||S.st==='restart')return;const i=idx(S.dist),r=pRel(S.dist);
  if(S.st==='rein'&&!S.box&&S.lr>PITL&&r<60)S.box=1;S.lr=r;
  const inPit=S.box||(r<PITL&&R.t-S.tr<12),vz=S.box?PITV:inPit?Math.min(scV(i),30):scV(i),dz=S.box||inPit&&r>PITL-90&&R.t-S.tr<4?HW+3.4:RL0[i];
  S.v+=clamp(vz-S.v,-8*DT,5*DT);const d0=S.d;S.d+=clamp(dz-S.d,-2.6*DT,2.6*DT);S.vd=(S.d-d0)/DT;S.dist+=S.v*DT;
  S.P=pose(S.dist,S.d);S.hd=S.P[2]+Math.atan2(S.vd,Math.max(S.v,3));
  if(S.box&&r>220){S.st='restart';S.P=null;const L=scLeader();S.ld=L?L.ld:0;feed('Das <b>Safety Car</b> ist in der Box. Restart, sobald der Führende die Linie überquert.','y');}}
// Wunschtempo unter Safety Car: mit Delta zum Feld aufschließen, in der Schlange mit etwa 24 m Abstand folgen
function scZiel(c,vf){const S=R.sc;let v=vf*.8,g=c.ahead&&!(c.ahead.dnf&&!c.ahead.wreck)?c.gapA:1e9,vo=c.ahead?c.ahead.v:0;
  if(S.P&&S.st!=='restart'&&!S.box){const gs=wrapD(S.dist-c.dist)-4.7;if(gs>0&&gs<g){g=gs;vo=S.v;}}
  if(S.st==='restart'&&c===scLeader())return LEN-sMod(c.dist)>260?Math.min(v,scV(c.i)*1.15):vf;
  if(g<70)v=Math.min(v,Math.max(0,vo+(g-24)*.45));return v;}
function vscTick(){if(R.inc&&R.t>=R.inc.t){const c=R.inc.c,big=R.inc.big;R.inc=null;if(rnd()<(big?.85:c.wreck?.6:.15))scStart(c);else vscStart(c);}
  scTick();if(!R.vsc||R.t<R.vsc)return;R.vsc=0;
  R.cars.forEach(c=>{if(c.wreck){c.wreck=0;c.d=Math.sign(c.d||1)*(HW+KERB+8);c.P=pose(c.dist,c.d);}});   // Streckenposten räumen das Wrack weg
  feed('<b>VSC endet</b> · Freie Fahrt','g');}
// Funksprüche der eigenen Fahrer (jeder Hinweis einmal pro Stint oder mit Pause)
function funk(){if(!R||!R.go)return;for(const c of R.cars){if(!c.me||c.dnf||c.fin)continue;const F=c.fk||(c.fk={}),st=c.stops;
  const say=(k,txt,cd)=>{if(F[k]!=null&&F[k]>R.t)return;F[k]=R.t+(cd||1e9);feed('<span class="fk">Funk</span> <b>'+c.code+'</b> „'+esc(txt)+'“','fk',1);};
  if(c.ty.w>.9&&!c.boxReq&&!c.ps)say('w2'+st,'Die Reifen sind komplett hinüber, ich muss rein!');
  else if(c.ty.w>.72&&!c.boxReq&&!c.ps&&R.L-(c.ld+1)>=1)say('w1'+st,'Die Reifen bauen ab, ich verliere Zeit.');
  if((c.dr||0)>.72)say('dr','Der klebt an meinem Getriebe, das ist richtig Druck.',50);
  if(c.K.k==='f'&&c.dm.fw>.3&&c.dm.fw<1)say('fw'+st,'Frontflügel beschädigt, das Auto schiebt in den Kurven.');
  if(R.vsc&&!c.ps&&!c.boxReq&&!c.auto)say('v'+R.vscId,'VSC! Wenn wir stoppen wollen, dann jetzt.');
  if(R.sc&&!c.ps&&!c.boxReq&&!c.auto)say('s'+R.scId,'Safety Car! Ein Stopp kostet jetzt kaum Zeit. Reinkommen?');
  if(c.mode===2&&c.en<.05&&!c.boxReq)say('e'+Math.floor(R.t/60),'Push-Energie ist leer. Kurz im Normalmodus aufladen?',60);
  if(c.mode===2&&c.ty.w>.6&&!c.boxReq)say('m'+st,'Im Angriffsmodus fressen wir die Reifen auf.',90);}}
function watchOrder(){const o=rank();o.forEach((c,i)=>{const was=R.prev[c.id];
    if(was!=null&&i<was&&R.go&&R.phase!=='q'&&!c.ps&&!c.fin){const lost=o[i+1];if(lost&&R.prev[lost.id]===i&&!lost.ps&&!lost.dnf&&!lost.spin&&(c.me||lost.me||i<3)&&R.t-R.goT>6)
      feed('<b>'+c.code+'</b> überholt <b>'+lost.code+'</b> · P'+(i+1),c.me?'me':lost.me?'r':'',1);}});
  o.forEach((c,i)=>R.prev[c.id]=i);R.ord=o;}
function endRace(){if(R.done)return;R.done=1;
  R.cars.forEach(c=>{if(R.rule&&!c.dnf&&Object.keys(c.used).length<2){c.pen=30;}});
  // Strafen einrechnen
  const o=rank(),fin=o.filter(c=>!c.dnf);fin.forEach(c=>{c.tt=c.fin?c.ft-R.goT+c.pen:1e9;});
  fin.sort((a,b)=>(b.ld-a.ld)||(a.tt-b.tt));R.final=fin.concat(o.filter(c=>c.dnf));if(R.net==='h'&&window.TCK)TCK.ende();
  const RR=R;setTimeout(()=>{if(R===RR&&R.final)showResults();},1600);}

/* ---------- Effekte ---------- */
const FX=[],SK={n:0,i:0,a:new Float32Array(4*2600)};
function addSk(x1,y1,x2,y2){const a=SK.a,o=SK.i*4;a[o]=x1;a[o+1]=y1;a[o+2]=x2;a[o+3]=y2;SK.i=(SK.i+1)%2600;SK.n=Math.min(2600,SK.n+1);SK.t=(SK.t||0)+1;}
function wheels(c,front){const b=box(c),lx=(front?.62:-.62)*b.hl,ly=.72*b.hw;return [[b.x+b.ux*lx+b.vx*ly,b.y+b.uy*lx+b.vy*ly],[b.x+b.ux*lx-b.vx*ly,b.y+b.uy*lx-b.vy*ly]];}
function skid(c,all){const w=wheels(c,1).concat(all?wheels(c,0):[]);if(c.sk&&c.sk.length===w.length)w.forEach((p,k)=>addSk(c.sk[k][0],c.sk[k][1],p[0],p[1]));c.sk=w;}
function smoke(c,s){const p=c.P;FX.push({k:'s',x:p[0]+(rnd()-.5)*1.5,y:p[1]+(rnd()-.5)*1.5,vx:Math.cos(c.hd)*c.v*.25,vy:Math.sin(c.hd)*c.v*.25,r:1.2,g:2.4*s+1,l:0,m:1.3});}
function dust(c){const p=c.P;FX.push({k:'d',x:p[0]-Math.cos(c.hd)*2,y:p[1]-Math.sin(c.hd)*2,vx:Math.cos(c.hd)*c.v*.2,vy:Math.sin(c.hd)*c.v*.2,r:1.5,g:3,l:0,m:1.6});}
function sparkAt(x,y,v){for(let k=0;k<Math.min(14,3+v);k++){const a=rnd()*6.283,s=2+rnd()*v*1.2;FX.push({k:'p',x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:0,m:.25+rnd()*.3});}}
function debris(c,part){const p=c.P,col=part==='fw'||part==='rw'?c.team.c2:c.team.col;for(let k=0;k<(part==='x'?10:7);k++){const a=c.hd+(rnd()-.5)*2.2,s=c.v*(.3+rnd()*.5);
  FX.push({k:'b',x:p[0]+Math.cos(c.hd)*(part==='rw'?-2:2),y:p[1]+Math.sin(c.hd)*(part==='rw'?-2:2),vx:Math.cos(a)*s,vy:Math.sin(a)*s,rot:rnd()*6,vr:(rnd()-.5)*12,sz:.25+rnd()*.5,col:k%3?col:'#151515',l:0,m:45});}}
function fxStep(){for(let k=FX.length-1;k>=0;k--){const f=FX[k];f.l+=DT;if(f.l>=f.m){FX.splice(k,1);continue;}
  const dmp=f.k==='b'?Math.exp(-2.2*DT):f.k==='p'?Math.exp(-3*DT):Math.exp(-1.5*DT);f.vx*=dmp;f.vy*=dmp;f.x+=f.vx*DT;f.y+=f.vy*DT;if(f.k==='b')f.rot+=f.vr*DT*(Math.hypot(f.vx,f.vy)>.5?1:0);if(f.r)f.r+=f.g*DT;}
  if(FX.length>900)FX.splice(0,FX.length-900);}

/* ---------- Zeichnen ---------- */
const CV=$('#cv'),X=CV.getContext('2d'),MINI=$('#mini'),MX=MINI.getContext('2d');let DPR=1;
const V={z:1,rot:0,cx:0,cy:0,fz:1,fcx:0,fcy:0,ox:0,oy:0,fol:null,sel:null,lbl:SET.lbl!==0,user:0,rl:SET.rl===1};
function resize(){DPR=Math.min(2,window.devicePixelRatio||1);CV.width=innerWidth*DPR;CV.height=innerHeight*DPR;fit(!V.user);}
function placeFeed(){const t=$('#tower'),f=$('#feed'),c=$('#cards');if(!t||!f)return;const top=t.getBoundingClientRect().bottom+10,cb=c?c.getBoundingClientRect():null,lim=cb&&cb.left<t.offsetWidth+24?cb.top-10:innerHeight-12;
  if(lim-top>=70){f.style.left='12px';f.style.top=top+'px';f.style.width=t.offsetWidth+'px';f.style.maxHeight=(lim-top)+'px';}
  else{const w=Math.min(420,innerWidth*.4);f.style.left=(innerWidth-w)/2+'px';f.style.top='64px';f.style.width=w+'px';f.style.maxHeight='120px';}}
function fit(reset){placeFeed();const sw=innerWidth,sh=innerHeight,tw=$('#tower').offsetWidth||318,L=tw+24,Rr=sw-12,Tp=64,ch=($('#cards').offsetHeight||150)+20,B=sh-ch,aw=Rr-L,ah=B-Tp;
  let best=null,b0=null;for(let a=0;a<180;a+=2){const r=a*Math.PI/180,co=Math.cos(r),si=Math.sin(r);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(let i=0;i<N;i+=6){const x=C[i][0]*co-C[i][1]*si,y=C[i][0]*si+C[i][1]*co;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
    const z=Math.min(aw/(x1-x0+70),ah/(y1-y0+70)),o={z,r,cx:(x0+x1)/2,cy:(y0+y1)/2};if(a===0)b0=o;if(!best||z>best.z)best=o;}
  if(b0&&b0.z>best.z*.86)best=b0;
  const co=Math.cos(-best.r),si=Math.sin(-best.r);V.rot=best.r;V.fz=best.z;V.fcx=best.cx*co-best.cy*si;V.fcy=best.cx*si+best.cy*co;V.ox=L+aw/2;V.oy=Tp+ah/2;
  if(reset){V.z=V.fz;V.cx=V.fcx;V.cy=V.fcy;}}
function wT(){const z=V.z*DPR,co=Math.cos(V.rot),si=Math.sin(V.rot),a=z*co,b=z*si,c=-z*si,d=z*co;X.setTransform(a,b,c,d,V.ox*DPR-(a*V.cx+c*V.cy),V.oy*DPR-(b*V.cx+d*V.cy));}
const G3=()=>window.TC3D&&TC3D.aktiv;
function toScr(x,y){if(G3())return TC3D.proj(x,y);const co=Math.cos(V.rot),si=Math.sin(V.rot),dx=x-V.cx,dy=y-V.cy;return [V.ox+V.z*(co*dx-si*dy),V.oy+V.z*(si*dx+co*dy)];}
function toWorld(sx,sy){if(G3())return TC3D.unproj(sx,sy);const co=Math.cos(V.rot),si=Math.sin(V.rot),dx=(sx-V.ox)/V.z,dy=(sy-V.oy)/V.z;return [V.cx+co*dx+si*dy,V.cy-si*dx+co*dy];}
function poly(x,P){x.beginPath();x.moveTo(P[0][0],P[0][1]);for(let k=1;k<P.length;k++)x.lineTo(P[k][0],P[k][1]);x.closePath();x.fill();}
function rrect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
// Startaufstellung, Ziellinie, Boxen (einmal als Pfade)
const GRIDP=new Path2D(),STARTP=[],BOXES=[];
(function(){let ins=0,mx=0;for(let n=0;n<220;n++){const k=RK.f1[n%N];if(Math.abs(k)>mx){mx=Math.abs(k);ins=k>0?1:-1;}}ins=ins||1;
  for(let k=0;k<AUTOS;k++){const s=-12-k*8.2+3.2,d=(k%2?-1:1)*ins*2.9,p=pose(s,d-1.1),q=pose(s,d+1.1),r1=pose(s-1.6,d-1.1),r2=pose(s-1.6,d+1.1);GRIDP.moveTo(r1[0],r1[1]);GRIDP.lineTo(p[0],p[1]);GRIDP.lineTo(q[0],q[1]);GRIDP.lineTo(r2[0],r2[1]);}
  for(let a=0;a<12;a++)for(let b=0;b<2;b++){const d0=-HW+a*W/12,p=[pose(-b*.9,d0),pose(-b*.9,d0+W/12),pose(-b*.9-.9,d0+W/12),pose(-b*.9-.9,d0)];STARTP.push({c:(a+b)%2?'#111':'#f2f2f2',p});}})();
function drawStatic(x){
  x.fillStyle='#35702f';x.fillRect(T.minX-900,T.minY-900,T.maxX-T.minX+1800,T.maxY-T.minY+1800);
  x.fillStyle='rgba(255,255,255,.03)';for(let gx=Math.floor((T.minX-900)/40)*40;gx<T.maxX+900;gx+=80)x.fillRect(gx,T.minY-900,40,T.maxY-T.minY+1800);
  x.lineJoin='round';x.lineCap='round';
  x.strokeStyle='#cdbd8c';x.lineWidth=7;x.stroke(T.P_LAKE);x.fillStyle='#2b6c93';x.fill(T.P_LAKE);x.strokeStyle='rgba(255,255,255,.08)';x.lineWidth=2;x.stroke(T.P_LAKE);
  x.strokeStyle='#d6c38f';x.lineWidth=W+26;x.stroke(T.P_GRAVEL);
  x.strokeStyle='#5b5e63';x.lineWidth=W+7;x.stroke(T.P_CENTER);
  x.strokeStyle='#35702f';x.lineWidth=W+4.6;x.stroke(T.P_CENTER);
  x.fillStyle='#45484e';x.fill(T.P_PIT);
  x.fillStyle='#d01f2a';x.fill(T.P_KR);x.fillStyle='#f4f4f4';x.fill(T.P_KW);
  x.strokeStyle='#34373c';x.lineWidth=W;x.stroke(T.P_CENTER);
  x.strokeStyle='rgba(0,0,0,.17)';x.lineWidth=W*.33;x.stroke(T.P_CENTER);
  x.strokeStyle='#f4f4f4';x.lineWidth=.3;x.stroke(T.P_EDGE_L);x.stroke(T.P_EDGE_R);
  x.strokeStyle='#cfd3d8';x.lineWidth=.45;x.stroke(T.P_PITL);
  STARTP.forEach(q=>{x.fillStyle=q.c;x.beginPath();q.p.forEach((p,k)=>k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath();x.fill();});
  x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=.22;x.lineCap='butt';x.stroke(GRIDP);
  if(R)R.teams.forEach(t=>{const s=PIT0+118+t.slot*30,bx=HW+.8+7.2,p=pose(s,bx),g=pose(s,HW+22.5);
    x.save();x.translate(g[0],g[1]);x.rotate(g[2]);x.fillStyle='#2a2e35';x.fillRect(-12,-6,24,12);x.fillStyle=t.col;x.fillRect(-11.4,-6,22.8,1.6);x.restore();
    x.save();x.translate(p[0],p[1]);x.rotate(p[2]);x.strokeStyle=t.col;x.lineWidth=.3;x.strokeRect(-3.3,-1.6,6.6,3.2);x.fillStyle=t.col;x.globalAlpha=.25;x.fillRect(-3.3,-1.6,6.6,3.2);x.restore();});
  if(V.rl){const K=V.sel?V.sel.K:R?R.cars[0].K:CLS.F1,vp=vProfile(K);x.lineWidth=Math.max(.45,1.6/V.z);x.globalAlpha=.85;['#34c759','#ffcc00','#ff3b30'].forEach((col,k)=>{x.strokeStyle=col;x.stroke(vp.P[k]);});x.globalAlpha=1;}
  x.lineCap='butt';x.strokeStyle='#8f959e';x.lineWidth=1.2;x.stroke(T.P_WALL[0]);x.stroke(T.P_WALL[1]);x.strokeStyle='#d9dde2';x.lineWidth=.5;x.stroke(T.P_WALL[0]);x.stroke(T.P_WALL[1]);
  x.strokeStyle='#1c1c1c';x.lineWidth=1.5;x.stroke(T.P_TYRE);x.setLineDash([1.2,1.2]);x.strokeStyle='#c8102e';x.lineWidth=.55;x.stroke(T.P_TYRE);x.setLineDash([]);x.lineCap='round';
  T.GS.forEach(s=>{x.save();x.translate(s.x,s.y);x.rotate(s.h);x.fillStyle='#3a3f48';x.fillRect(-s.l/2,-6,s.l,12);x.fillStyle='#4f5766';for(let r=0;r<4;r++)x.fillRect(-s.l/2+.6,-5+r*2.6,s.l-1.2,1.4);
    if(V.z>2.5)for(let n=0;n<s.d.length;n++){const d=s.d[n];x.fillStyle=d[2];x.fillRect(d[0],d[1]*s.sg,.7,.7);}x.fillStyle='rgba(235,238,242,.8)';x.fillRect(-s.l/2,s.sg>0?4.6:-6,s.l,1.4);x.restore();});
  if(V.z>3){x.font='bold 1.3px system-ui';x.textAlign='center';x.textBaseline='middle';T.BOARDS.forEach(b=>{x.save();x.translate(b.x,b.y);x.rotate(b.h);x.fillStyle='#f4f4f4';x.fillRect(-.9,-1.3,1.8,2.6);x.fillStyle='#111';x.rotate(-Math.PI/2);x.fillText(b.t,0,0);x.restore();});}
  x.fillStyle='rgba(0,0,0,.28)';x.fill(T.P_TREES);x.fillStyle='#2b5a28';x.fill(T.P_TREE);x.fillStyle='rgba(120,170,90,.35)';x.fill(T.P_TREEH);}
let SC=null,SCK='';
function staticLayer(){const k=[V.z,V.cx,V.cy,V.rot,CV.width,CV.height,R?R.teams.map(t=>t.col).join():'',V.rl?(V.sel?V.sel.K.n:1):0].join('|');
  if(!SC){SC=document.createElement('canvas');}
  if(SC.width!==CV.width||SC.height!==CV.height){SC.width=CV.width;SC.height=CV.height;SCK='';}
  if(k!==SCK){const x0=X;const sx=SC.getContext('2d');sx.setTransform(1,0,0,1,0,0);sx.fillStyle='#35702f';sx.fillRect(0,0,SC.width,SC.height);
    const z=V.z*DPR,co=Math.cos(V.rot),si=Math.sin(V.rot),a=z*co,b=z*si,c=-z*si,d=z*co;sx.setTransform(a,b,c,d,V.ox*DPR-(a*V.cx+c*V.cy),V.oy*DPR-(b*V.cx+d*V.cy));drawStatic(sx);SCK=k;}
  X.setTransform(1,0,0,1,0,0);X.drawImage(SC,0,0);}
function drawF(x,c){const t=c.team,col=t.col,c2=t.c2,fw=c.dm.fw,rw=c.dm.rw;
  x.fillStyle='rgba(0,0,0,.33)';x.beginPath();x.ellipse(.25,.28,2.9,1.08,0,0,7);x.fill();
  x.fillStyle='#0d0d0d';x.fillRect(-2.25,-1.03,.78,.44);x.fillRect(-2.25,.59,.78,.44);x.fillRect(1.25,-.99,.62,.38);x.fillRect(1.25,.61,.62,.38);
  if(c.dm.pn){x.fillStyle='#ff6b00';x.fillRect(1.25,.61,.62,.38);}
  x.strokeStyle='#2a2a2a';x.lineWidth=.08;x.beginPath();x.moveTo(1.56,-.62);x.lineTo(.9,-.25);x.moveTo(1.56,.62);x.lineTo(.9,.25);x.moveTo(-1.86,-.6);x.lineTo(-1.3,-.3);x.moveTo(-1.86,.6);x.lineTo(-1.3,.3);x.stroke();
  x.fillStyle='#161616';poly(x,[[1,-.34],[.5,-.84],[-1.55,-.84],[-1.95,-.45],[-1.95,.45],[-1.55,.84],[.5,.84],[1,.34]]);
  x.fillStyle=col;poly(x,[[2.62,-.1],[2.62,.1],[1.05,.26],[.55,.42],[.35,.75],[-.85,.71],[-1.7,.34],[-2.05,.22],[-2.05,-.22],[-1.7,-.34],[-.85,-.71],[.35,-.75],[.55,-.42],[1.05,-.26]]);
  x.fillStyle=c2;poly(x,[[2.5,-.05],[2.5,.05],[1,.12],[-.2,.17],[-1.9,.1],[-1.9,-.1],[-.2,-.17],[1,-.12]]);
  x.fillStyle='#0a0a0a';x.beginPath();x.ellipse(.22,0,.44,.25,0,0,7);x.fill();x.fillStyle=c.helm;x.beginPath();x.arc(.14,0,.16,0,7);x.fill();
  x.strokeStyle='#1a1a1a';x.lineWidth=.09;x.beginPath();x.moveTo(.86,0);x.quadraticCurveTo(.55,-.34,-.08,-.28);x.moveTo(.86,0);x.quadraticCurveTo(.55,.34,-.08,.28);x.stroke();
  if(fw<1){x.fillStyle=c2;const y0=fw>.6?-.32:fw>.2?-.55:-1,y1=fw>.6?.32:1;x.fillRect(2.32,y0,.38,y1-y0);x.fillStyle=col;if(y0<-.9)x.fillRect(2.26,-1.04,.5,.12);if(y1>.9)x.fillRect(2.26,.92,.5,.12);}
  x.save();if(rw>.55){x.translate(-2.4,0);x.rotate(.38);x.translate(2.4,0);}x.fillStyle=c2;x.fillRect(-2.62,-.58,.36,1.16);x.fillStyle=col;x.fillRect(-2.66,-.62,.44,.1);x.fillRect(-2.66,.52,.44,.1);x.restore();}
// Prototyp von oben (Hypercar, LMP): flache Wanne, Radhäuser außen, Kanzel in der Mitte, Finne und breiter Heckflügel
function drawPro(x,c){const t=c.team,col=t.col,c2=t.c2;
  x.fillStyle='rgba(0,0,0,.33)';x.beginPath();x.ellipse(.2,.28,2.6,1.15,0,0,7);x.fill();
  x.fillStyle='#0c0c0c';x.fillRect(1.3,-1.04,.68,.14);x.fillRect(1.3,.9,.68,.14);x.fillRect(-1.75,-1.04,.72,.14);x.fillRect(-1.75,.9,.72,.14);
  x.fillStyle=col;poly(x,[[2.5,-.55],[2.5,.55],[2.15,.95],[.8,1],[.5,.62],[-.9,.6],[-1.15,1],[-2.1,.98],[-2.3,.7],[-2.3,-.7],[-2.1,-.98],[-1.15,-1],[-.9,-.6],[.5,-.62],[.8,-1],[2.15,-.95]]);
  x.fillStyle=c2;poly(x,[[2.45,-.12],[2.45,.12],[-2.2,.08],[-2.2,-.08]]);
  x.fillStyle='#0d1420';x.beginPath();x.ellipse(.15,0,.85,.48,0,0,7);x.fill();x.fillStyle='rgba(255,255,255,.14)';x.beginPath();x.ellipse(.35,-.12,.4,.18,0,0,7);x.fill();
  x.fillStyle='#fff6d0';x.fillRect(2.28,-.9,.14,.32);x.fillRect(2.28,.58,.14,.32);x.fillStyle='#ff2a2a';x.fillRect(-2.32,-.6,.08,1.2);
  x.fillStyle='#111';x.fillRect(-1.6,-.04,1.4,.08);
  x.save();if(c.dm.rw>.55){x.translate(-2.1,0);x.rotate(.3);x.translate(2.1,0);}x.fillStyle='#111';x.fillRect(-2.42,-1.0,.32,2.0);x.fillStyle=c2;x.fillRect(-2.46,-1.04,.42,.1);x.fillRect(-2.46,.94,.42,.1);x.restore();
  if(c.dm.fd>.45){x.fillStyle='#3a3a3a';poly(x,[[2.5,-.6],[1.9,-.5],[2.1,0],[1.9,.5],[2.5,.6]]);}
  if(c.dm.pn){x.fillStyle='#ff6b00';x.fillRect(1.3,.9,.68,.14);}}
function drawGT(x,c){if(c.K.pro)return drawPro(x,c);const t=c.team,col=t.col,c2=t.c2,gt3=c.cls==='GT3';
  x.fillStyle='rgba(0,0,0,.33)';x.beginPath();x.ellipse(.25,.28,2.55,1.18,0,0,7);x.fill();
  x.fillStyle='#0c0c0c';x.fillRect(1.25,-1.06,.66,.14);x.fillRect(1.25,.92,.66,.14);x.fillRect(-1.85,-1.06,.7,.14);x.fillRect(-1.85,.92,.7,.14);
  x.fillStyle=col;rrect(x,-2.3,-1,4.6,2,.55);x.fill();
  x.fillStyle=c2;x.fillRect(-2.2,-.3,4.35,.16);x.fillRect(-2.2,.14,4.35,.16);
  x.fillStyle='#0d1420';poly(x,[[.98,-.8],[.98,.8],[.36,.87],[.36,-.87]]);poly(x,[[-.9,-.78],[-.9,.78],[-1.32,.66],[-1.32,-.66]]);
  x.fillStyle='rgba(255,255,255,.12)';x.fillRect(-.9,-.8,1.26,1.6);
  x.fillStyle='#fff6d0';x.fillRect(2.12,-.86,.16,.3);x.fillRect(2.12,.56,.16,.3);x.fillStyle='#ff2a2a';x.fillRect(-2.3,-.86,.1,.3);x.fillRect(-2.3,.56,.1,.3);
  x.fillStyle=col;x.fillRect(.72,-1.14,.18,.18);x.fillRect(.72,.96,.18,.18);
  if(c.dm.fd>.45){x.fillStyle='#3a3a3a';poly(x,[[2.3,-.95],[1.75,-.8],[1.95,-.3],[1.7,.2],[2.0,.7],[2.3,.95]]);}
  if(gt3){x.save();if(c.dm.rw>.55){x.translate(-2.1,0);x.rotate(.3);x.translate(2.1,0);}x.fillStyle='#111';x.fillRect(-2.28,-1.02,.34,2.04);x.fillStyle=c2;x.fillRect(-2.34,-1.06,.46,.1);x.fillRect(-2.34,.96,.46,.1);x.restore();}
  else{x.fillStyle='#111';x.fillRect(-2.32,-.82,.13,1.64);}
  if(c.dm.pn){x.fillStyle='#ff6b00';x.fillRect(1.25,.92,.66,.14);}}
function carScale(c){return clamp(13/(c.K.L*V.z),1,3.2);}
function drawCars(x){const cs=R.cars.slice().sort((a,b)=>(a.dnf?0:1)-(b.dnf?0:1));
  for(const c of cs){let sc=carScale(c),p=c.P;
    // in der Luft: Schatten am Boden, Auto größer (näher an der Kamera), auf dem Dach dunkel
    if(c.air&&c.z>.05){const z=c.z;x.save();x.translate(p[0]+z*.35,p[1]+z*.45);x.rotate(c.hd);x.fillStyle='rgba(0,0,0,'+clamp(.38-z*.02,.12,.38)+')';x.beginPath();x.ellipse(0,0,c.K.L*sc*.5,c.K.w*sc*.55,0,0,7);x.fill();x.restore();sc*=1+Math.min(.6,z*.06);}
    x.save();x.translate(p[0],p[1]);x.rotate(c.hd);x.scale(sc*c.K.L/5.6*(c.K.k==='g'?5.6/4.6:1),sc*c.K.w/2*(c.air?Math.max(.35,Math.abs(Math.cos(c.roll||0))):1));
    if(c.air&&Math.cos(c.pitch||0)<0){x.fillStyle='#1b1b1b';x.beginPath();x.ellipse(0,0,2.7,.95,0,0,7);x.fill();x.fillStyle='#333';x.fillRect(-2,-.3,4,.6);x.restore();continue;}
    if(c.me||c===V.sel){x.fillStyle=c.me?hexA(c.team.col,.28):'rgba(255,255,255,.2)';x.beginPath();x.ellipse(0,0,3.6,1.7,0,0,7);x.fill();}
    if(c.dnf)x.globalAlpha=.75;
    if(c.K.k==='f')drawF(x,c);else drawGT(x,c);
    if(c.ac<-6&&!c.dnf&&R.go){const f=c.K.k==='f',rx=f?-2.72:-2.34;x.globalAlpha=Math.min(1,(-c.ac-6)/12)*.55+.25;x.fillStyle='#ff1a1a';
      x.beginPath();x.ellipse(rx-.35,0,.9,f?.55:1.05,0,0,7);x.fill();x.globalAlpha=1;x.fillStyle='#ffd0d0';if(f)x.fillRect(rx-.04,-.12,.12,.24);else{x.fillRect(rx,-.86,.12,.3);x.fillRect(rx,.56,.12,.3);}}
    x.restore();}}
// Safety Car (2D): silberner Sportwagen mit grünem Streifen und blinkendem Lichtbalken
function drawSC(x){const S=R&&R.sc;if(!S||!S.P)return;const sc=clamp(13/(4.6*V.z),1,3.2);x.save();x.translate(S.P[0],S.P[1]);x.rotate(S.hd);x.scale(sc*4.6/4.6,sc*1.95/2);
  x.fillStyle='rgba(0,0,0,.33)';x.beginPath();x.ellipse(.25,.28,2.55,1.18,0,0,7);x.fill();
  x.fillStyle='#0c0c0c';x.fillRect(1.25,-1.06,.66,.14);x.fillRect(1.25,.92,.66,.14);x.fillRect(-1.85,-1.06,.7,.14);x.fillRect(-1.85,.92,.7,.14);
  x.fillStyle='#c9ccd1';rrect(x,-2.3,-1,4.6,2,.6);x.fill();x.fillStyle='#14a37f';x.fillRect(-2.2,-.12,4.35,.24);
  x.fillStyle='#0d1420';poly(x,[[.98,-.8],[.98,.8],[.36,.87],[.36,-.87]]);poly(x,[[-.9,-.78],[-.9,.78],[-1.32,.66],[-1.32,-.66]]);
  const bl=Math.floor(performance.now()/260)%2;x.fillStyle=bl?'#ffb000':'#5a3a00';x.fillRect(-.35,-.72,.3,.6);x.fillStyle=bl?'#5a3a00':'#ffb000';x.fillRect(-.35,.12,.3,.6);
  if(bl){x.globalAlpha=.25;x.fillStyle='#ffb000';x.beginPath();x.arc(-.2,0,2.2,0,7);x.fill();x.globalAlpha=1;}
  x.fillStyle='#fff6d0';x.fillRect(2.12,-.86,.16,.3);x.fillRect(2.12,.56,.16,.3);x.restore();}
function hexA(h,a){const n=parseInt(h.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';}
function drawFx(x,top){for(const f of FX){const q=f.l/f.m;
  if(!top&&f.k==='b'){x.save();x.translate(f.x,f.y);x.rotate(f.rot);x.globalAlpha=Math.min(1,(1-q)*4);x.fillStyle=f.col;x.fillRect(-f.sz,-f.sz*.4,f.sz*2,f.sz*.8);x.restore();}
  else if(top&&(f.k==='s'||f.k==='d')){x.globalAlpha=(1-q)*(f.k==='s'?.45:.5);x.fillStyle=f.k==='s'?'#e8e8e8':'#b89a64';x.beginPath();x.arc(f.x,f.y,f.r,0,7);x.fill();}
  else if(top&&f.k==='p'){x.globalAlpha=1-q;x.strokeStyle='#ffd27a';x.lineWidth=.15;x.beginPath();x.moveTo(f.x,f.y);x.lineTo(f.x-f.vx*.04,f.y-f.vy*.04);x.stroke();}}
  x.globalAlpha=1;}
function drawSkids(x){if(!SK.n)return;x.strokeStyle='rgba(12,12,12,.42)';x.lineWidth=.3;x.lineCap='round';x.beginPath();const a=SK.a;for(let k=0;k<SK.n;k++){const o=k*4;x.moveTo(a[o],a[o+1]);x.lineTo(a[o+2],a[o+3]);}x.stroke();}
function drawLabels(x){if(!R)return;x.setTransform(DPR,0,0,DPR,0,0);x.textAlign='center';x.textBaseline='middle';
  const showAll=V.lbl;for(const c of R.cars){if(!(showAll||c.me||c===V.sel))continue;const p=toScr(c.P[0],c.P[1]),pos=R.ord.indexOf(c)+1;
    const big=c.me||c===V.sel,txt=(big?pos+' ':'')+c.code,w=txt.length*(big?7.6:6.6)+10,y=p[1]-(carScale(c)*c.K.w*V.z*.5+15);
    x.globalAlpha=c.dnf?.5:1;x.fillStyle=c.me?c.team.col:'rgba(10,12,17,.82)';rrect(x,p[0]-w/2,y-9,w,18,5);x.fill();
    if(c===V.sel){x.strokeStyle='#fff';x.lineWidth=1.4;x.stroke();}
    x.fillStyle=c.me&&isLight(c.team.col)?'#111':'#fff';x.font=(big?'700 14px':'700 12.5px')+" 'Saira Condensed',system-ui";x.fillText(txt,p[0],y+.5);}
  x.globalAlpha=1;}
function isLight(h){const n=parseInt(h.slice(1),16);return ((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)>165;}
function drawMini(){const show=V.z>V.fz*1.45;MINI.style.display=show?'block':'none';if(!show)return;const w=MINI.width,h=MINI.height,co=Math.cos(V.rot),si=Math.sin(V.rot);
  const s=Math.min((w-20)/(innerWidth-360),(h-20)/(innerHeight-230))*V.fz,tr=(px,py)=>{const dx=px-V.fcx,dy=py-V.fcy;return [w/2+s*(co*dx-si*dy),h/2+s*(si*dx+co*dy)];};
  MX.clearRect(0,0,w,h);MX.lineJoin='round';MX.strokeStyle='#5b6170';MX.lineWidth=5;MX.beginPath();for(let i=0;i<=N;i+=4){const p=tr(C[i%N][0],C[i%N][1]);i?MX.lineTo(p[0],p[1]):MX.moveTo(p[0],p[1]);}MX.closePath();MX.stroke();
  MX.strokeStyle='#2b2f38';MX.lineWidth=3;MX.stroke();
  if(R)for(const c of R.cars){if(c.dnf)continue;const p=tr(c.P[0],c.P[1]);MX.fillStyle=c.team.col;MX.beginPath();MX.arc(p[0],p[1],c.me?4.5:3,0,7);MX.fill();if(c.me){MX.strokeStyle='#fff';MX.lineWidth=1.2;MX.stroke();}}
  const k=[[0,64],[innerWidth,64],[innerWidth,innerHeight],[0,innerHeight]].map(q=>{const p=toWorld(q[0],q[1]);return tr(p[0],p[1]);});
  MX.strokeStyle='#ffcc00';MX.lineWidth=1.5;MX.beginPath();k.forEach((p,i)=>i?MX.lineTo(p[0],p[1]):MX.moveTo(p[0],p[1]));MX.closePath();MX.stroke();
  MINI._tr=tr;}
function render(){
  if(V.fol&&R){const p=V.fol.P;V.cx+=(p[0]-V.cx)*.18;V.cy+=(p[1]-V.cy)*.18;}
  if(G3()){if(TC3D.linie)TC3D.linie(V.rl?vProfile(V.sel?V.sel.K:R?R.cars[0].K:CLS.F1).L:null,V.z);TC3D.render(V,R);X.setTransform(1,0,0,1,0,0);X.clearRect(0,0,CV.width,CV.height);if(R)drawLabels(X);drawMini();return;}
  staticLayer();wT();
  if(R){drawSkids(X);drawFx(X,0);drawCars(X);drawSC(X);drawFx(X,1);drawLabels(X);}
  drawMini();}

/* ---------- Oberfläche ---------- */
// Große Einblendung: schnellste Runde im Rennen, Bestzeit und Pole Position im Qualifying
let flT=0;function flBanner(c,t,was){const el=$('#flb');if(!el)return;const pole=was==='Pole Position';el.className=pole?'pole':was?'qz':'';
  el.innerHTML='<span class="fl-k">'+(pole?'<small>Qualifying</small>':'')+(was||'Schnellste Runde')+'</span><span class="fl-bar" style="background:'+c.team.col+'"></span><span class="fl-n"><b>'+esc(c.name)+'</b><small>'+esc(c.team.n)+'</small></span><span class="fl-t">'+fmt(t)+'</span>';
  void el.offsetWidth;el.classList.add('on');clearTimeout(flT);flT=setTimeout(()=>el.classList.remove('on'),pole?9000:6500);}
function feed(html,cls,loc){if(LOG&&!loc)LOG.push((R?Math.round(R.t):0)+' # '+html.replace(/<[^>]+>/g,''));if(!loc&&R&&R.net==='h'&&window.TCK)TCK.ev(['f',html,cls||'']);placeFeed();const el=document.createElement('div');el.className='fm '+(cls||'');el.innerHTML=html;const f=$('#feed');f.prepend(el);
  while(f.children.length>4)f.lastChild.remove();setTimeout(()=>{el.style.opacity='0';setTimeout(()=>el.remove(),700);},7500);}
let LOG=null;   // Testprotokoll (nur über __tc)
function note(c,txt,cls,force){if(!R)return;if(LOG)LOG.push(Math.round(R.t)+' '+c.code+' '+txt);if(R.net==='h'&&window.TCK)TCK.ev(['n',c.id,txt,cls||'',force?1:0]);const pos=R.ord.indexOf(c);if(!(force||c.me||pos<4))return;feed('<b>'+c.code+'</b> '+esc(txt),c.me&&cls!=='r'?'me':cls||'',1);}
function lightsUI(on){const el=$('#lights');if(on<0){el.querySelectorAll('i').forEach(i=>i.classList.remove('on'));setTimeout(()=>el.classList.remove('on'),900);return;}
  if(!el.children.length)el.innerHTML=[0,1,2,3,4].map(()=>'<div><i></i><i></i></div>').join('');el.classList.add('on');
  el.querySelectorAll('div').forEach((d,k)=>d.querySelectorAll('i').forEach(i=>i.classList.toggle('on',k<on)));}
let TWM=0;
const QST={box:['Garage',''],out:['Aufwärmen','b'],fly:['Schnell','fl'],in:['Zurück','w']};
function tower(){if(!R)return;const o=R.ord,ldr=o[0];
  if(R.phase==='q'){const pole=o[0]&&o[0].qBest<1e8?o[0].qBest:0;let h='<div class="tw-h"><span>Qualifying · '+(R.qFlag?'Zielflagge':fmtC(Math.max(0,R.qEnd-R.t)))+'</span>'+(R.net!=='c'&&!R.qDone?'<button data-a="qskip" title="Den Rest des Qualifyings im Zeitraffer durchrechnen">Überspringen</button>':'')+'</div>';
    o.forEach((c,i)=>{const st=c.dnf?['Aus','r']:QST[c.qs]||['',''],t=c.qBest<1e8?(i===0?fmt(c.qBest):'+'+(c.qBest-pole).toFixed(3).replace('.',',')):'keine Zeit';
      h+='<div class="row'+(c.me?' me':'')+(c===V.sel?' sel':'')+(c.dnf?' out':'')+'" data-a="pick" data-v="'+c.id+'"><span class="p">'+(i+1)+'</span><span class="bar" style="background:'+c.team.col+'"></span><span class="c"><b>'+c.code+'</b><span class="nm">'+esc(c.name)+'</span></span><span class="s">'+(st[0]?'<span class="chp '+st[1]+'">'+st[0]+'</span>':'')+'</span><span class="g">'+t+'</span><span class="ty '+c.ty.c+'">'+c.ty.c+'</span></div>';});
    $('#tower').innerHTML=h;return;}
  let h='<div class="tw-h"><span>'+(R.flag?'Zielflagge':'Runde '+Math.min(R.L,Math.max(1,(ldr.ld|0)+1))+' / '+R.L)+(R.sc?' · <b class="scb">Safety Car</b>':R.vsc?' · <b class="scb">VSC</b>':'')+'</span><span><button data-a="twm" data-v="0" class="'+(TWM?'':'on')+'">Abstand</button> · <button data-a="twm" data-v="1" class="'+(TWM?'on':'')+'">Intervall</button></span></div>';
  o.forEach((c,i)=>{const g=i===0?(R.flag&&c.fin?'Sieger':'Führung'):fg(gapOf(c,TWM?o[i-1]:ldr));
    let st='',sc='';if(c.dnf){st='Aus';sc='r';}else if(c.fin){st='Ziel';sc='o';}else if(c.air){st='Abflug';sc='r';}else if(c.ps>=2){st='Box';sc='b';}else if(c.boxReq){st='Rein';sc='b';}else if(c.spin){st='Dreher';sc='w';}else if(c.offT){st='Neben';sc='w';}
    else if(c.dm.pn){st='Platten';sc='r';}else if(c.K.k==='f'&&c.dm.fw>=1){st='Flügel';sc='r';}else if(c.dm.fw>.2||c.dm.fd>.3||c.dm.rw>.3){st='Schaden';sc='w';}else if(c.blue){st='Blau';sc='b';}
    const cb=R.ser==='GTM'?'<span class="cb '+c.cls+'">'+c.cls+'</span>':c.sub?'<span class="cb '+c.sub+'">'+c.sub+'</span>':'';
    h+='<div class="row'+(c.me?' me':'')+(c===V.sel?' sel':'')+(c.dnf?' out':'')+'" data-a="pick" data-v="'+c.id+'"><span class="p">'+(i+1)+'</span><span class="bar" style="background:'+c.team.col+'"></span><span class="c"><b>'+c.code+'</b><span class="nm">'+esc(c.name)+'</span></span><span class="s">'+cb+(st?'<span class="chp '+sc+'">'+st+'</span>':'')+(R.fl.c===c&&R.fl.t<1e8?'<span class="chp fl" title="Schnellste Runde '+fmt(R.fl.t)+'">FL</span>':'')+'</span><span class="g">'+(c.dnf?'DNF':g)+'</span><span class="ty '+c.ty.c+'" title="'+TYC[c.ty.c].n+', '+Math.round(c.ty.w*100)+' % abgefahren">'+c.ty.c+'</span></div>';});
  $('#tower').innerHTML=h;}
function buildCards(){const me=R.cars.filter(c=>c.me);$('#cards').innerHTML=me.map(c=>'<div class="card" id="cd'+c.id+'" style="--tc:'+c.team.col+'">'+
  '<div class="cd-h" data-a="pick" data-v="'+c.id+'"><div class="cd-p" data-f="pos">P–</div><div class="cd-n"><b>'+esc(c.name)+'</b><span data-f="sub"></span></div><div class="cd-g" data-f="gap"></div></div>'+
  '<div class="cd-m"><span data-f="ty" class="ty lg M">M</span><div><div class="wear"><i data-f="wear"></i></div><div class="cd-t"><span data-f="tyt"></span><span data-f="lap"></span></div>'+
  '<div class="drk" title="Push-Energie: Im Angriffsmodus gibt sie mehr Motorleistung auf den Geraden. Normal und Schonen laden sie wieder auf."><span>Push</span><div class="wear en"><i data-f="en"></i></div><button class="btn sm auto" data-a="auto" data-v="'+c.id+'" title="Autopilot: Der KI-Renningenieur entscheidet Stopps, Reifen und Fahrmodus">Autopilot</button></div></div></div>'+
  '<div class="dmg" data-f="dmg"></div>'+
  '<div class="cd-c"><div class="seg">'+MODE.map((m,k)=>'<button data-a="mode" data-v="'+c.id+':'+k+'" class="m'+k+'">'+m.n+'</button>').join('')+'</div>'+
  '<div class="boxb">'+['S','M','H'].map(t=>'<span class="ty '+t+'" data-a="bxc" data-v="'+c.id+':'+t+'" title="Reifen für den nächsten Stopp: '+TYC[t].n+'">'+t+'</span>').join('')+'<button class="btn box" data-a="box" data-v="'+c.id+'">Box</button></div></div>'+
  '<div class="st" data-f="st"></div></div>').join('');fit(!V.user);}
function cardsUI(){if(!R)return;R.cars.filter(c=>c.me).forEach(c=>{const el=$('#cd'+c.id);if(!el)return;const F=k=>el.querySelector('[data-f="'+k+'"]');
  const o=R.ord,pos=o.indexOf(c),A=pos>0?o[pos-1]:null,B=o[pos+1];
  F('pos').innerHTML=c.dnf?'DNF':'P'+(pos+1)+'<small>/'+o.length+'</small>';
  F('sub').textContent=[R.ser==='GTM'?c.cls:'',c.sub||'',c.stops?c.stops+' Stopp'+(c.stops>1?'s':''):''].filter(Boolean).join(' · ');
  const ga=A?gapOf(c,A):null,gb=B?gapOf(B,c):null;
  F('gap').innerHTML=(A?'<em>vor</em> <b>'+A.code+'</b> '+fg(ga).replace('+','−')+'<br>':'<em>in Führung</em><br>')+(B?'<em>hinter</em> <b>'+B.code+'</b> '+fg(gb):'');
  const t=c.ty,w=Math.min(1,t.w),wc=w<.5?'#34c759':w<.75?'#ffcc00':'#ff3b30';
  F('ty').className='ty lg '+t.c;F('ty').textContent=t.c;F('wear').style.width=Math.round((1-w)*100)+'%';F('wear').style.background=wc;
  // Wie lange halten die Reifen noch (im gewählten Modus, bei der aktuellen Streckentemperatur)?
  const per=baseWear(c)*TYC[t.c].wr*MODE[c.mode].w*(R.tf?R.tf[t.c].w:1),rest=per>0?Math.max(0,(.75-w)/per):0;
  F('tyt').innerHTML='<b>'+Math.round((1-w)*100)+' %</b> · '+t.age+' Rd.'+(t.cold>.3?' · kalt':'')+(R.phase!=='q'&&!c.fin&&!c.dnf?' · <span title="Runden bis zum starken Leistungsabfall im gewählten Modus">'+(w>=.75?'<b class="rot">am Ende</b>':'hält noch ≈ '+(rest<1?'<1':Math.floor(rest))+' Rd.')+'</span>':'');
  F('lap').innerHTML='Letzte <b>'+fmt(c.last||1e9)+'</b>';
  const en=c.en==null?1:c.en;F('en').style.width=Math.round(en*100)+'%';F('en').classList.toggle('lauf',c.em===2&&en>0);
  const ab=el.querySelector('[data-a="auto"]');ab.classList.toggle('on',!!c.auto);
  const D=[],f=c.K.k==='f';
  if(f&&c.dm.fw>=1)D.push(['Frontflügel ab','r']);else if(f&&c.dm.fw>.2)D.push(['Frontflügel '+Math.round(c.dm.fw*100)+' % kaputt','w']);else if(!f&&c.dm.fd>.3)D.push(['Front beschädigt','w']);
  if(c.dm.rw>.3)D.push([(f?'Heckflügel':'Heck')+' beschädigt','w']);
  if(c.dm.pn)D.push(['Reifenschaden','r']);else if(t.w>.75)D.push(['Reifen am Ende','w']);
  if((c.dr||0)>.6&&!c.dnf&&!c.fin)D.push(['Unter Druck: mehr Fehler','w']);
  const dh=D.map(d=>'<span class="dg '+d[1]+'">'+d[0]+'</span>').join('');if(F('dmg').innerHTML!==dh){F('dmg').innerHTML=dh;F('dmg').style.display=dh?'':'none';}
  el.querySelectorAll('[data-a="mode"]').forEach((b,k)=>b.classList.toggle('on',k===c.mode));
  const nx=!R.go?c.ty.c:c.boxC||(c.plan[c.pi]&&c.plan[c.pi].c)||(c.ty.c==='H'?'M':'H');
  el.querySelectorAll('[data-a="bxc"]').forEach(b=>b.classList.toggle('on',b.dataset.v.split(':')[1]===nx));
  const bb=el.querySelector('[data-a="box"]');let s='';
  if(R.phase==='q'){bb.classList.toggle('on',c.qs==='in'||c.qs==='out'&&c.ps>0);bb.classList.remove('warn');
    bb.textContent=c.qs==='box'?(R.qDone?'Fertig':'Raus'):c.qs==='in'?'Kommt rein':'Reinholen';bb.disabled=!!c.dnf||c.qs==='in'||c.qs==='box'&&(R.qFlag||R.qDone);
    if(c.dnf)s='Ausgeschieden: '+esc(c.dnf);else if(c.qs==='box')s=R.qDone?'Qualifying beendet.':R.qFlag?'Zielflagge, keine Ausfahrt mehr.':c.auto?'Autopilot: Der Renningenieur schickt ihn raus.':'In der Garage. Reifen wählen und mit <b>Raus</b> losschicken.';
    else if(c.qs==='out')s=c.ps?'Fährt aus der Boxengasse.':'Aufwärmrunde: Reifen auf Temperatur bringen, Energie laden.';
    else if(c.qs==='fly')s='<b>Schnelle Runde '+((c.qFl|0)+1)+' von 2</b>'+(c.qOk?'':' · gestrichen');else s='Auslaufrunde zurück zur Box.';
    if(c.qBest<1e8)s+=' · Bestzeit <b>'+fmt(c.qBest)+'</b> (P'+(R.ord.indexOf(c)+1)+')';}
  else{bb.classList.toggle('on',!!c.boxReq||c.ps>0);bb.classList.toggle('warn',!c.boxReq&&!c.ps&&(c.dm.pn||c.dm.fw>.35||t.w>.85));
  bb.textContent=c.ps>=2?'In der Box':c.boxReq?'Box! (aufheben)':'Box';bb.disabled=c.ps>=2||c.fin||!!c.dnf;
  if(c.dnf)s='Ausgeschieden: '+esc(c.dnf);else if(c.fin)s='Im Ziel.';else if(c.ps===3)s='<b>Boxenstopp</b> · '+Math.max(0,c.pt).toFixed(1).replace('.',',')+' s';else if(c.ps>=2)s='In der Boxengasse (80 km/h)';
  else if(c.boxReq)s='Kommt am Ende dieser Runde rein: <b>'+TYC[c.boxC||nx].n+'</b>'+(c.dm.fw>.05||c.dm.rw>.3||c.dm.fd>.2?' + Reparatur':'');
  else if(c.auto)s='Autopilot: Der Renningenieur entscheidet.';
  else s='Kein Stopp geplant: Du entscheidest spontan mit <b>Box</b>.'+(R.rule&&Object.keys(c.used).length<2?' · <b>Pflicht: zweite Mischung fehlt noch</b>':'');}
  if(!c.dnf&&!c.fin&&c.spin)s='<b>Dreher!</b>';else if(!c.dnf&&!c.fin&&c.offT)s='<b>Neben der Strecke</b>';
  F('st').innerHTML=s;});}
const THERMO='<svg viewBox="0 0 24 24"><path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v7"/></svg>';
function topUI(){if(!R)return;const l=R.ord[0];
  if(R.phase==='q')$('#lap').innerHTML='Qualifying<small>'+(R.qFlag?'Zielflagge':fmtC(Math.max(0,R.qEnd-R.t)))+'</small><small class="grip" title="Die Strecke wird mit jeder Runde griffiger">Grip '+Math.round((R.gum||1)*100)+' %</small>';
  else $('#lap').innerHTML=(R.flag?'Zielflagge':'Runde '+Math.min(R.L,Math.max(1,(l.ld|0)+1))+'<small>/ '+R.L+'</small>')+(R.vsc?'<span class="vscb">VSC</span>':'')+(R.sc?'<span class="vscb sc">Safety Car</span>':'')+
    (R.go?'<small class="grip" title="Gummiabrieb: Die Strecke wird im Rennen griffiger">Grip '+Math.round((R.gum||1)*100)+' %</small>':'');
  const wx=$('#wx');if(wx&&R.wx){const h=THERMO+'<span><b>'+Math.round(R.wx.trk)+' °C</b> Strecke<small>Luft '+R.wx.air+' °C'+(R.wx.echt?' · echt':'')+'</small></span>';if(wx.innerHTML!==h)wx.innerHTML=h;
    wx.title='Streckentemperatur. Soft mag es kühler (bis '+TYC.S.hi+' °C), Hard heiß (ab '+TYC.H.lo+' °C). Außerhalb des Fensters: etwas weniger Haftung und mehr Verschleiß.';}
  $('#clk').textContent=R.phase==='q'?'':R.go?fmtC(R.t-R.goT):'Start';if(R.go&&R.t-R.goT>1.2){const l=$('#lights');if(l.classList.contains('on'))l.classList.remove('on');}}
function fmtC(t){const m=Math.floor(t/60),s=Math.floor(t%60);return m+':'+(s<10?'0':'')+s;}
function speedUI(){$('#spd').innerHTML='<button class="btn'+(R&&R.paused?' on':'')+'" data-a="pause" title="Pause (Leertaste)">'+(R&&R.paused?'▶':'❚❚')+'</button>'+[1,2,4,8,16].map(s=>'<button class="btn'+(R&&!R.paused&&R.speed===s?' on':'')+'" data-a="spd" data-v="'+s+'">'+s+'×</button>').join('');}

/* ---------- Hauptmenü: Einzelspieler (Freies Rennen, Solo-Karriere), Mehrspieler-Karriere, Garage ---------- */
const ICO={zahnrad:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="6"/><circle cx="24" cy="24" r="13"/><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/></svg>',helm:'<svg viewBox="0 0 48 48"><path d="M7 31c0-12 8-20 20-20 8 0 14 6 14 14v9H13c-3 0-6-1-6-3z"/><path d="M23 21h18M13 35v4h25"/></svg>',
  leute:'<svg viewBox="0 0 48 48"><circle cx="17" cy="16" r="6"/><circle cx="33" cy="18" r="5"/><path d="M5 38c1-7 6-11 12-11s11 4 12 11M28 37c1-5 3-8 7-8s7 3 8 8"/></svg>',
  auto:'<svg viewBox="0 0 48 48"><path d="M4 31l3-7 10-3 6-5h11l7 7 4 2v6H4z"/><circle cx="14" cy="32" r="4"/><circle cx="36" cy="32" r="4"/></svg>',
  flagge:'<svg viewBox="0 0 48 48"><path d="M11 43V6M11 8h26l-5 8 5 8H11"/><path d="M19 8v16M27 8v16M11 16h23" opacity=".45"/></svg>',
  pokal:'<svg viewBox="0 0 48 48"><path d="M15 7h18v9a9 9 0 0 1-18 0zM15 10H8c0 6 3 10 7 10M33 10h7c0 6-3 10-7 10M24 25v8M16 41h16l-2-8H18z"/></svg>'};
let MDV='',HM='start';
// Streckenwechsel: Seite mit der neuen Strecke neu laden und danach dort weitermachen (Menü, Karriere oder Liga)
function wechsle(id,weiter){if(!TRKS[id])return;try{localStorage.setItem('gfl-tc-strecke',id);sessionStorage.setItem('gfl-tc-weiter',JSON.stringify(weiter||{}));}catch(e){}
  const q=new URLSearchParams(location.search);q.set('strecke',id);q.delete('liga');if(weiter&&weiter.liga)q.set('liga',weiter.liga);location.replace(location.pathname+'?'+q.toString());}
const WEITER=(()=>{try{const w=JSON.parse(sessionStorage.getItem('gfl-tc-weiter')||'null');sessionStorage.removeItem('gfl-tc-weiter');return w;}catch(e){return null;}})();
const chipG=(a,v,on,t,sm)=>'<button class="chip'+(on?' on':'')+'" data-a="'+a+'" data-v="'+v+'">'+t+(sm?'<small>'+sm+'</small>':'')+'</button>';
// Strecken in der Reihenfolge des Formel-1-Kalenders (Streckenwahl und Karriere)
const KAL=(()=>{const o=['melbourne','imola','barcelona','montreal','spielberg','silverstone','spa','zandvoort','monza','interlagos','lasvegas','abudhabi'];return o.filter(id=>TRKS[id]).concat(Object.keys(TRKS).filter(id=>!o.includes(id)));})();
const kmT=m=>((m||0)/1000).toFixed(2).replace('.',',')+' km';
// Kenndaten einer Strecke aus ihrem Verlauf, mit einer kleinen Rundensimulation: Kurven, langsame Kurven, Vollgasanteil, Charakter
const TINFO={};
function trkInfo(id){if(TINFO[id])return TINFO[id];const tr=TRKS[id],D=tr&&window[tr.d];if(!D||!D.pts)return null;const P=D.pts,n=P.length,Rk=new Float32Array(n),vl=new Float32Array(n);
  for(let i=0;i<n;i++){const a=P[(i-2+n)%n],b=P[i],c=P[(i+2)%n];let dh=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]);while(dh>Math.PI)dh-=2*Math.PI;while(dh<-Math.PI)dh+=2*Math.PI;
    Rk[i]=(Math.hypot(b[0]-a[0],b[1]-a[1])+Math.hypot(c[0]-b[0],c[1]-b[1]))/Math.max(1e-4,Math.abs(dh));vl[i]=Math.min(92,Math.sqrt(Rk[i]*30));}
  const vf=new Float32Array(n),vb=new Float32Array(n);let v=30;for(let j=0;j<2*n;j++){const i=j%n;v=Math.min(vl[i],Math.sqrt(v*v+180));vf[i]=v;}v=30;for(let j=2*n;j>0;j--){const i=j%n;v=Math.min(vl[i],Math.sqrt(v*v+700));vb[i]=v;}
  let gas=0,tt=0,kurv=0,lw=0,inK=0,mn=1e9;for(let i=0;i<n;i++){tt+=10/Math.min(vf[i],vb[i]);if(vf[i]<=vb[i]&&(vf[i]<vl[i]-.5||vl[i]>=91.9))gas++;
    if(!inK&&Rk[i]<140){inK=1;kurv++;mn=Rk[i];}else if(inK){mn=Math.min(mn,Rk[i]);if(Rk[i]>260){inK=0;if(mn<45)lw++;}}}
  const gp=Math.round(gas/n*100),vs=Math.round(D.laenge/tt*3.6),typ=gp>=85||vs>=265?'schnell':gp<=76?'kurvig':'mix';
  return TINFO[id]={len:D.laenge,gas:gp,kurv,lw,vs,typ,txt:typ==='schnell'?'Schnell, Topspeed zählt':typ==='kurvig'?'Kurvig, Traktion und Bremsen zählen':'Ausgewogen'};}
// Umriss einer Strecke als kleines SVG, der Punkt markiert Start und Ziel
function trkSvg(id,cls){const tr=TRKS[id],D=tr&&window[tr.d];if(!D||!D.pts)return '';const P=D.pts;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  P.forEach(p=>{x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);});
  const k=Math.max(x1-x0,y1-y0)/100,ox=(100-(x1-x0)/k)/2,oy=(100-(y1-y0)/k)/2,X=p=>((p[0]-x0)/k+ox).toFixed(1),Y=p=>((p[1]-y0)/k+oy).toFixed(1);let d='';
  for(let i=0;i<P.length;i+=3)d+=(i?'L':'M')+X(P[i])+' '+Y(P[i]);
  return '<svg class="'+(cls||'tsvg')+'" viewBox="-6 -6 112 112" aria-hidden="true"><path d="'+d+'Z"/><circle cx="'+X(P[0])+'" cy="'+Y(P[0])+'" r="4.5"/></svg>';}
function trkKarte(id){const t=TRKS[id],I=trkInfo(id)||{};return '<button class="tkarte'+(id===TRK.id?' on':'')+'" data-a="trk" data-v="'+id+'">'+trkSvg(id)+'<b>'+esc(t.ort)+'</b><small>'+esc(t.kurz)+'</small><small>'+t.land+' · '+kmT(I.len)+(t.g3?' · 3D':'')+'</small></button>';}
// Seite „Strecke“ im freien Rennen: alle Strecken als Karten, rechts die gewählte mit ihren Kenndaten
function streckeSeite(){const t=TRK,I=trkInfo(t.id)||{},D=window[t.d]||{};
  return '<section><h4>Strecke wählen</h4><div class="tgrid">'+KAL.map(trkKarte).join('')+'</div><p class="hint">Reihenfolge wie im Formel-1-Kalender. Ein Klick lädt die Strecke, deine Einstellungen bleiben.</p></section>'+
    '<section><h4>'+esc(t.name)+'</h4>'+trkSvg(t.id,'tsvg gross')+
    '<table class="res tinfo"><tr><td>Ort</td><td>'+esc(t.ort)+' · '+t.land+'</td></tr><tr><td>Länge</td><td>'+kmT(I.len)+'</td></tr><tr><td>Kurven</td><td>'+(I.kurv||'–')+(I.lw?' · davon '+I.lw+' langsam':'')+'</td></tr>'+
    '<tr><td>Vollgas</td><td>etwa '+(I.gas||'–')+' % der Runde</td></tr><tr><td>Charakter</td><td>'+(I.txt||'–')+'</td></tr><tr><td>Grafik</td><td>'+(t.g3?'2D und 3D':'2D, 3D folgt')+'</td></tr></table>'+
    '<h4>Wetter</h4><div class="wxbox">'+THERMO+'<span>'+wxText(wetter())+'</span></div>'+
    '<p class="hint">Streckenverlauf: '+esc(D.quelle||'')+'. Kurven und Vollgasanteil sind aus dem Verlauf geschätzt.</p></section>';}
function grafikWahl(){if(!TRK.g3)return '<h4>Grafik</h4><div class="chips">'+chipG('gfx','n',1,'2D','Draufsicht')+GSTUFEN.slice(1).map(([v,t])=>'<button class="chip off" disabled>'+t+'<small>kein 3D-Paket</small></button>').join('')+'</div><p class="hint">Für '+TRK.ort+' gibt es noch kein 3D-Paket.</p>';
  return '<h4>Grafik</h4><div class="chips">'+GSTUFEN.map(([v,t,sm])=>chipG('gfx',v,(SET.gfx||'n')===v,t,sm)).join('')+'</div><p class="hint" id="gstat">Die 3D-Stufen laden einmalig die Grafikpakete aller 3D-Strecken herunter, danach startet alles aus dem Speicher deines Browsers.</p>'+
    '<p class="hint"><b>Hoch</b> braucht eine kräftige Grafikkarte: Umgebungsverdeckung, ziehende Wolkenschatten, Luftperspektive, Wind in den Bäumen, feinere Schatten und Spiegelungen.</p>';}
// Grafikstufen: 2D, Niedrig (3D ohne Schatten), Mittel (3D mit Schatten), Hoch (zusätzlich Effekte). Die Wahl gilt für alle Strecken.
const GSTUFEN=[['n','2D','Draufsicht'],['m','Niedrig','3D'],['h','Mittel','3D mit Schatten'],['u','Hoch','3D mit allen Effekten']];
const IST3D=v=>v==='m'||v==='h'||v==='u';
const G3IDS=()=>[TRK.id].concat(Object.keys(TRKS).filter(id=>id!==TRK.id&&TRKS[id].g3));
/* ---------- Menü-Hintergrund: die aktuelle Strecke als Leucht-Hologramm, 20 Autos fahren mit echtem Renntempo ---------- */
const MBG={cv:null,x:null,on:false,last:0,a:.6,t:0};
function mbgInit(){if(MBG.cv)return;const cv=document.createElement('canvas');cv.id='mbg';document.body.insertBefore(cv,document.body.firstChild);MBG.cv=cv;MBG.x=cv.getContext('2d');
  document.body.classList.add('mbg');
  const cls=CLS[SET.ser]?SET.ser:'F1';MBG.prof=vProfile(Object.assign({},CLS[cls],{key:'menu|'+cls}));   // eigener Schlüssel, der Renn-Cache bleibt unberührt
  const r=mulberry(99),cols=AIT.map(a=>a[1]).concat([SET.col||'#e10600']);
  MBG.cars=[];for(let i=0;i<20;i++)MBG.cars.push({s:sMod(LEN*.62-i*34-r()*10),k:.95+r()*.045,col:cols[i%cols.length]});
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(let i=0;i<N;i++){const p=C[i];x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}
  MBG.cx=(x0+x1)/2;MBG.cy=(y0+y1)/2;MBG.r=Math.hypot(x1-x0,y1-y0)/2;
  new MutationObserver(mbgCheck).observe($('#md'),{attributes:true,attributeFilter:['class']});new MutationObserver(()=>{if(M3.inst&&!$('#md .hm3'))m3dZeige('');}).observe($('#md'),{childList:true});
  addEventListener('resize',mbgSize);document.addEventListener('visibilitychange',mbgCheck);mbgSize();mbgCheck();}
function mbgSize(){const d=Math.min(1.5,devicePixelRatio||1);MBG.d=d;MBG.cv.width=Math.round(innerWidth*d);MBG.cv.height=Math.round(innerHeight*d);MBG.bgC=MBG.vgC=null;}
// Hintergrund (Verlauf, rotes Glühen) und Vignette ändern sich nur mit der Fenstergröße: einmal vorzeichnen statt jedes Bild drei Vollbild-Verläufe
function mbgEbenen(cw,ch){const mk=()=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;return c;},ox=cw*(cw>ch*1.2?.64:.5),oy=ch*.5;
  const b=mk(),x=b.getContext('2d'),bg=x.createLinearGradient(0,0,0,ch);bg.addColorStop(0,'#05070b');bg.addColorStop(1,'#0b0e15');x.fillStyle=bg;x.fillRect(0,0,cw,ch);
  const gl=x.createRadialGradient(ox,oy,0,ox,oy,cw*.6);gl.addColorStop(0,'rgba(225,6,0,.10)');gl.addColorStop(1,'rgba(225,6,0,0)');x.fillStyle=gl;x.fillRect(0,0,cw,ch);
  const v=mk(),y=v.getContext('2d'),vg=y.createRadialGradient(cw*.55,ch*.5,Math.min(cw,ch)*.25,cw*.5,ch*.5,Math.max(cw,ch)*.75);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.78)');y.fillStyle=vg;y.fillRect(0,0,cw,ch);
  MBG.bgC=b;MBG.vgC=v;}
function mbgCheck(){const md=$('#md'),g=$('#gar'),an=!!md&&md.classList.contains('on')&&!(g&&g.classList.contains('on'))&&!document.hidden;
  MBG.cv.style.display=an?'block':'none';if(!an&&M3.inst)m3dZeige('');if(an&&!MBG.on){MBG.on=true;MBG.last=performance.now();requestAnimationFrame(mbgFrame);}else if(!an)MBG.on=false;}
function mbgPos(s,o){const P=MBG.prof.L,q=sMod(s)/STEP,i=Math.floor(q)%N,j=(i+1)%N,f=q-Math.floor(q);o[0]=P.x[i]+(P.x[j]-P.x[i])*f;o[1]=P.y[i]+(P.y[j]-P.y[i])*f;return o;}
function mbgProj(x,y,o){const dx=x-MBG.cx,dy=y-MBG.cy,xr=dx*MBG.ca-dy*MBG.sa,yr=dx*MBG.sa+dy*MBG.ca,p=MBG.D/(MBG.D+yr*MBG.sc*MBG.st);
  o[0]=MBG.ox+xr*MBG.sc*p;o[1]=MBG.oy+yr*MBG.sc*MBG.ct*p;o[2]=p;return o;}
function mbgFrame(now){if(!MBG.on)return;requestAnimationFrame(mbgFrame);if(now-MBG.last<12)return;   // höchstens etwa 60 Bilder pro Sekunde
  const dt=Math.min(.05,(now-MBG.last)/1000);MBG.last=now;MBG.t+=dt;
  // liegt die 3D-Bühne deckend davor, das Hologramm nach dem Überblenden nicht mehr zeichnen
  if(document.body.classList.contains('m3an')){if(!MBG.m3t)MBG.m3t=now;if(now-MBG.m3t>700)return;}else MBG.m3t=0;
  const x=MBG.x,cw=MBG.cv.width,ch=MBG.cv.height,d=MBG.d,P=[0,0,0],Q=[0,0,0],v=MBG.prof.v;
  // Kamera: kreist langsam um die Strecke, leicht schräg von oben
  MBG.a+=dt*.03;const tl=.98+.08*Math.sin(MBG.t*.05);MBG.ca=Math.cos(MBG.a);MBG.sa=Math.sin(MBG.a);MBG.ct=Math.cos(tl);MBG.st=Math.sin(tl);
  MBG.sc=Math.min(cw*.4,ch*.72)/MBG.r;MBG.D=ch*1.4;MBG.ox=cw*(cw>ch*1.2?.64:.5);MBG.oy=ch*.5;
  if(!MBG.bgC||MBG.bgC.width!==cw||MBG.bgC.height!==ch)mbgEbenen(cw,ch);x.globalCompositeOperation='source-over';x.drawImage(MBG.bgC,0,0);
  // Bodenraster (Geraden bleiben in dieser Projektion gerade)
  x.lineWidth=d;x.strokeStyle='rgba(120,150,200,.07)';x.beginPath();const R2=MBG.r*1.5,stp=MBG.r/6;
  for(let g=-R2;g<=R2;g+=stp){mbgProj(MBG.cx+g,MBG.cy-R2,P);mbgProj(MBG.cx+g,MBG.cy+R2,Q);x.moveTo(P[0],P[1]);x.lineTo(Q[0],Q[1]);
    mbgProj(MBG.cx-R2,MBG.cy+g,P);mbgProj(MBG.cx+R2,MBG.cy+g,Q);x.moveTo(P[0],P[1]);x.lineTo(Q[0],Q[1]);}x.stroke();
  // Strecke: Glühen, Asphalt, Mittellinie
  const pa=new Path2D();for(let i=0;i<=N;i+=2){const p=C[i%N];mbgProj(p[0],p[1],P);if(i)pa.lineTo(P[0],P[1]);else pa.moveTo(P[0],P[1]);}pa.closePath();
  const w=Math.max(6*d,W*MBG.sc*1.7);x.lineJoin='round';x.lineCap='round';
  x.globalCompositeOperation='lighter';x.strokeStyle='rgba(225,6,0,.09)';x.lineWidth=w+26*d;x.stroke(pa);x.strokeStyle='rgba(255,40,30,.22)';x.lineWidth=w+7*d;x.stroke(pa);
  x.globalCompositeOperation='source-over';x.strokeStyle='#161c26';x.lineWidth=w;x.stroke(pa);x.strokeStyle='rgba(255,255,255,.09)';x.lineWidth=Math.max(1,d*.8);x.stroke(pa);
  // Start und Ziel
  {const p=C[0];mbgProj(p[0]+NX[0]*HW,p[1]+NY[0]*HW,P);mbgProj(p[0]-NX[0]*HW,p[1]-NY[0]*HW,Q);x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=2.2*d;x.beginPath();x.moveTo(P[0],P[1]);x.lineTo(Q[0],Q[1]);x.stroke();}
  // Autos: Tempo aus dem echten Geschwindigkeitsprofil, keiner fährt durch den Vordermann
  const A=MBG.cars;for(const c of A){let gap=1e9;for(const o of A)if(o!==c){const g=sMod(o.s-c.s);if(g<gap)gap=g;}
    const vi=v[Math.floor(sMod(c.s)/STEP)%N]*c.k*(gap<14?Math.max(.6,gap/14):1);c.s=sMod(c.s+vi*dt);c.v=vi;}
  x.globalCompositeOperation='lighter';
  for(const c of A){const n=9,len=Math.max(10,c.v*.55);let px=null,py=null;
    for(let k=n;k>=0;k--){mbgPos(c.s-len*k/n,Q);mbgProj(Q[0],Q[1],P);if(px!==null){x.strokeStyle=c.col;x.globalAlpha=.55*(1-k/n);x.lineWidth=2.6*d*P[2];x.beginPath();x.moveTo(px,py);x.lineTo(P[0],P[1]);x.stroke();}px=P[0];py=P[1];}
    x.globalAlpha=.28;x.fillStyle=c.col;x.beginPath();x.arc(px,py,8*d*P[2],0,7);x.fill();x.globalAlpha=1;x.fillStyle='#fff';x.beginPath();x.arc(px,py,2.4*d*P[2],0,7);x.fill();}
  x.globalAlpha=1;x.globalCompositeOperation='source-over';
  // Vignette und feine Scanlines
  x.drawImage(MBG.vgC,0,0);}
// Kurzinfo der Karriere fürs Hauptmenü, ohne einen Spielstand anzulegen
function karInfo(){try{for(const [m,k] of [['solo','gfl-tc-solo'],['multi','gfl-tc-karriere']]){const K=JSON.parse(localStorage.getItem(k)||'null');if(!K||!K.v||!K.autos)continue;
  const kl=['HY','F1','LMP2','F2','LMP3','F3','GT3','F4','GT4'].find(c=>K.autos[c])||'GT4';return {m,geld:K.geld|0,kl:(CLS[kl]||{}).n||kl,lp:K.lp|0,tn:K.tn};}}catch(e){}return null;}
const TIPPS=['Frische Softs bringen gut drei Zehntel pro Runde gegenüber Mediums. Ein später Stopp kann ein Rennen drehen.','Abgefahrene Reifen rutschen öfter aus der Kurve. Wer zu lange draußen bleibt, verliert mehr als den Stopp.',
  'Unter Safety Car kostet ein Boxenstopp deutlich weniger Zeit.','Im Windschatten fahren Autos schneller, auf der Geraden kann es dann zum Überholen reichen.','Push-Energie ist begrenzt. Spar sie für die Runden, in denen ein Angriff wirklich etwas bringt.',
  'Investoren kommen erst, wenn dein Team Erfolge zeigt. Sie zahlen sofort, wollen dafür aber einen Teil vom Preisgeld.','In der Garage gestaltest du dein Auto. Die Farben gelten in jedem Spielmodus.'];
// 3D-Bühne hinter dem Hauptmenü (lädt three.js und teamchef3d.js erst beim ersten Hover)
const M3={inst:null,lade:null,aus:false,tm:0};
function m3dOk(){if(M3.aus||SET.m3===0)return false;try{const c=document.createElement('canvas');return !!(c.getContext('webgl')||c.getContext('experimental-webgl'));}catch(e){return false;}}
function m3dAutos(){const kl=CLS[SET.ser]?SET.ser:'F1',L=CLS[kl],n=FZG[kl]?FZG[kl].length:1;
  const a={kl,fz:SET.fz|0,col:SET.col||'#e10600',c2:SET.c2||'#0d0f14',c3:SET.c3||'#f2f2f2',mu:SET.mu|0,ak:SET.ak?1:0,mv:SET.mv|0,gl:SET.gl==null?1:SET.gl|0,fe:SET.fe||'',L:L.L,W:L.w};
  const t=AIT[1];return [a,Object.assign({},a,{fz:n>1?((a.fz|0)+1)%n:0,col:t[1],c2:t[2],mu:t[3],c3:t[4],ak:1,gl:1,fe:''})];}
function m3dInit(){if(M3.lade)return M3.lade;
  M3.lade=(async()=>{await ladeG3();const cv=document.createElement('canvas');cv.id='m3d';document.body.insertBefore(cv,MBG.cv?MBG.cv.nextSibling:document.body.firstChild);M3.cv=cv;
    M3.inst=await TC3D.menue(cv);M3.inst.vorladen(m3dAutos());return M3.inst;})().catch(e=>{M3.aus=true;console.warn('Menü-3D aus:',e);return null;});return M3.lade;}
function m3dDa(){const md=$('#md'),g=$('#gar');return !!md&&md.classList.contains('on')&&!!md.querySelector('.hm3')&&!(g&&g.classList.contains('on'))&&!document.hidden;}
async function m3dZeige(b){clearTimeout(M3.tm);if(b&&!m3dDa())b='';if(!b){M3.will='';document.body.classList.remove('m3an');if(M3.cv)M3.cv.classList.remove('an');if(M3.inst)M3.inst.zeige('');return;}
  if(!m3dOk())return;M3.will=b;const m=await m3dInit();if(!m||M3.will!==b||!m3dDa())return;M3.cv.classList.add('an');document.body.classList.add('m3an');m.zeige(b,m3dAutos());}
// Hauptmenü im Stil großer Rennspiele: große Kacheln unten, die 3D-Bühne dahinter zeigt beim Drüberfahren, wohin es geht
function hauptmenu(seite){MDV='hm';HM=seite||'start';if(R&&!R.done&&!R.net)R.paused=1;speedUI();mbgInit();const lauf=R&&!R.done;
  const K=(n,v,bu,t,sm,ic)=>'<button class="hc" data-a="hm" data-v="'+v+'" data-b="'+bu+'"><span class="hc-nr">0'+n+'</span><span class="hc-ic">'+ICO[ic]+'</span>'+
    '<span class="hc-t"><b>'+t+'</b><small>'+sm+'</small><i class="hc-los">Auswählen</i></span></button>';
  const b=HM==='solo'?K(1,'frei','frei','Freies Rennen','Ein einzelnes Rennen: Strecke, Klasse, Runden und Strategie frei wählbar.','flagge')+K(2,'solokar','solokar','Solo-Karriere','Saisons gegen neun KI-Teams, Spielgeld verdienen, Investoren, Aufstieg bis Formel 1 und Hypercar.','pokal')+
      '<button class="hc hc-z" data-a="hm" data-v="start" data-b=""><span class="hc-t"><b>Zurück</b><small>Hauptmenü</small></span></button>'
    :HM==='mp'?K(1,'multi','multi','Liga mit Freunden','Karriere mit Freunden: Ligen über einen Code, ohne Anmeldung.','leute')+
      '<button class="hc hc-tbc" data-a="tbc" data-b="multi"><span class="hc-nr">02</span><span class="hc-ic">'+ICO.pokal+'</span><span class="hc-band">To be continued</span>'+
      '<span class="hc-t"><b>Ranked</b><small>Gewertete Rennen gegen andere Teamchefs mit eigener Rangliste. Kommt später, wir bauen noch daran.</small><i class="hc-los">Bald</i></span></button>'+
      '<button class="hc hc-z" data-a="hm" data-v="start" data-b=""><span class="hc-t"><b>Zurück</b><small>Hauptmenü</small></span></button>'
    :K(1,'solo','solo','Einzelspieler','Freies Rennen oder Solo-Karriere gegen KI-Teams.','helm')+K(2,'mp','multi','Mehrspieler','Liga mit Freunden über einen Code. Ranked folgt.','leute')+
      K(3,'garage','garage','Garage','Dein Auto in 3D gestalten. Gilt für alle Spielmodi.','auto')+K(4,'opt','opt','Einstellungen','Grafik, Bedienung und Quellen.','zahnrad');
  const wx=wetter(),ki=karInfo(),kl=SER[SET.ser]?SER[SET.ser].n:'Formel 1',tipp=TIPPS[Math.floor(Math.random()*TIPPS.length)];
  const chip=(k,w,s)=>'<div class="hm3-chip"><span>'+k+'</span><b>'+w+'</b><small>'+s+'</small></div>';
  const chips='<button class="hm3-chip hm3-trk" data-a="strk" title="Strecke wechseln">'+trkSvg(TRK.id)+'<span>Strecke</span><b>'+esc(TRK.kurz)+'</b><small>'+esc(TRK.ort)+' · '+kmT(LEN)+' · '+wxText(wx,1)+'</small></button>'+
    chip('Dein Team','<i class="tfarb" style="background:'+esc(SET.col||'#e10600')+'"></i>'+esc(SET.tn||'GFL Racing'),'Freies Rennen: '+esc(kl))+
    (ki?chip(ki.m==='solo'?'Solo-Karriere':'Mehrspieler','<i class="coin">₲</i>'+(Math.abs(ki.geld)>=1e6?(ki.geld/1e6).toFixed(2).replace('.',',')+' Mio.':ki.geld.toLocaleString('de-DE')),'Lizenz '+esc(ki.kl)+' · '+ki.lp+' LP'):'');
  $('#md').innerHTML='<div class="md-in seite hm hm3"><div class="hm3-top"><img src="../logo.png" alt=""><div class="hm3-tt"><b>GFL <em>Teamchef</em></b><span>Rennmanager · Beta</span></div><div class="hm3-chips">'+chips+'</div></div>'+
    '<div class="hm3-raum"></div><h1 class="hm3-h">'+(HM==='solo'?'Einzelspieler':HM==='mp'?'Mehrspieler':'Hauptmenü')+'</h1><nav class="hm3-nav">'+b+'</nav>'+
    '<div class="hm3-fuss"><span class="hm3-tasten"><i class="taste">←</i><i class="taste">→</i>Wechseln<i class="taste">Enter</i>Auswählen'+(HM!=='start'?'<i class="taste">Esc</i>Zurück':'')+'</span><p><b>Tipp</b>'+esc(tipp)+'</p>'+
    (lauf?'<button class="btn big on" data-a="close">Zurück zum Rennen</button>':'')+'</div></div>';
  $('#md').classList.add('on');
  const nav=$('#md .hm3-nav'),hs=[...nav.querySelectorAll('.hc')];
  hs.forEach((el,i)=>{const f=()=>{clearTimeout(M3.tm);m3dZeige(el.dataset.b);};el.addEventListener('pointerenter',()=>{if(document.activeElement!==el)el.focus({preventScroll:true});else f();});el.addEventListener('focus',f);
    el.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();hs[(i+(e.key==='ArrowRight'?1:hs.length-1))%hs.length].focus();}});});
  nav.addEventListener('pointerleave',()=>{if(nav.contains(document.activeElement))return;clearTimeout(M3.tm);M3.tm=setTimeout(()=>m3dZeige(''),900);});
  if(lauf||matchMedia('(pointer:coarse)').matches){if(M3.inst)m3dZeige('');return;}
  setTimeout(()=>{if(!$('#md .hm3'))return;const h=hs.find(x=>x.matches(':hover'))||(hs.includes(document.activeElement)?document.activeElement:hs[0]);if(document.activeElement!==h)h.focus({preventScroll:true});m3dZeige(h.dataset.b);},60);}
function menuNeu(){if(MDV==='hm')hauptmenu(HM);else if(MDV==='setup')openSetup();else if(MDV==='opt')einstellungen();}
function ladeSkript(src){return new Promise((ok,err)=>{const sc=document.createElement('script');sc.src=src;sc.onload=ok;sc.onerror=()=>err(new Error('Skript fehlt: '+src));document.head.appendChild(sc);});}
// Garage: 3D-Ansicht zum Gestalten des Autos (lädt teamchef3d.js und teamchef-garage.js erst bei Bedarf)
async function garage(zurueck){try{await ladeG3();if(!window.TCG)await ladeSkript('teamchef-garage.js?v=2');TCG.open(zurueck||'hm');}
  catch(e){alert('Die Garage konnte nicht geladen werden: '+e.message);}}

/* ---------- Menü (Einstellungen) und Ergebnis ---------- */
// Menüseiten: jede Seite füllt den ganzen Bildschirm, oben eine Navigationsleiste wie im Casino
let STAB='rennen';
const NAVS=(akt,tabs,a)=>'<nav class="mnav">'+tabs.map(([k,t])=>'<button class="'+(k===akt?'on':'')+'" data-a="'+a+'" data-v="'+k+'">'+t+'</button>').join('')+'</nav>';
const QSTR=(()=>{const g={};KAL.forEach(id=>{const D=window[TRKS[id].d];if(!D)return;const q=String(D.quelle||'').split(',')[0];(g[q]||(g[q]=[])).push(TRKS[id].ort);});return Object.keys(g).map(q=>esc(q)+' ('+g[q].join(', ')+')').join(', ');})();
const QUELLEN='<p class="hint">Streckenverläufe: '+QSTR+' · Umgebung: © OpenStreetMap-Mitwirkende (ODbL) · Gelände Spa und Zandvoort: Copernicus DEM GLO-30 (© DLR e.V. 2010–2014 und © Airbus Defence and Space GmbH 2014–2018, bereitgestellt im Rahmen von COPERNICUS durch die Europäische Union und die ESA) · Texturen und Bäume: Poly Haven (CC0) · Formel-Auto: „2022-2025 Formula 1 car“ von Granty231, Sketchfab (CC BY 4.0), umgefärbt und vereinfacht · Weitere Autos (umgefärbt, vereinfacht, ohne Logos), alle Sketchfab, CC BY 4.0: Tyler_Dave (Porsche 911 GT3 R, Audi R8 LMS Evo, Ferrari 296 GT3, Tatuus FT-60, Audi R18 Ultra, Mercedes SLS Safety Car nach MattDoesBlender), supercarmodels (Mercedes-AMG GT3), zrautomotive (Cayman GT4), carvalhoyan (Mercedes-AMG GT4), sohyalebret (BMW M4 GT3, Ford Mustang GT3, Peugeot 9X8, Aston Martin Safety Car), takeoverteam (Huracán GT3), toddeppe (Corvette C8.R nach MattDoesBlender), Bmws_Lost_Proxy (BMW M4 GT4), MattDoesBlender (Dallara F312, Oreca 07), abuhossain844 (F2-Konzept), LMP12 (Ligier LMP3). Modellnamen dienen nur der Bezeichnung, die GFL ist mit keinem Hersteller verbunden · <a class="lnk" href="https://github.com/Bimischi/gfl-grafikpakete#quellen-und-lizenzen" target="_blank" rel="noopener">alle Quellen mit Links</a></p>';
function setupHTML(){const s=SET,ser=SER[s.ser],L=s.laps,rule=ruleOn(s.ser,L);
  const subs=ser.multi?(s.mcl==='GT4'?['SILVER','PRO-AM','AM']:['PRO','PRO-AM','AM']):ser.sub;
  const chip=(a,v,on,t,sm)=>'<button class="chip'+(on?' on':'')+'" data-a="'+a+'" data-v="'+v+'">'+t+(sm?'<small>'+sm+'</small>':'')+'</button>';
  const dsel=k=>'<div class="dsel"><i style="background:'+s.col+'"></i><select class="inp" data-a="drv" data-v="'+k+'">'+DRV.map(n=>'<option'+(n===s.d[k]?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select></div>';
  const swl=(a,cur,list)=>'<div class="chips">'+list.map(c=>'<button class="sw'+(c===cur?' on':'')+'" style="background:'+c+'" data-a="'+a+'" data-v="'+c+'" title="'+c+'"></button>').join('')+'</div>';
  const C2=['#0d0f14','#f2f2f2','#e10600','#ffd400','#27f4d2','#1e41ff','#52e252','#a855f7','#f97316','#ff87bc','#9aa0a6'];
  let body='';
  if(STAB==='strecke')body=streckeSeite();
  else if(STAB==='rennen')body='<section><h4>Strecke</h4><button class="tzeile" data-a="stab" data-v="strecke">'+trkSvg(TRK.id)+'<span><b>'+esc(TRK.ort)+'</b><small>'+esc(TRK.kurz)+' · '+kmT(LEN)+' · '+(trkInfo(TRK.id)||{txt:''}).txt+'</small></span><i>Ändern</i></button>'+
    (TRK.g3?'':'<p class="hint">Auf dieser Strecke fährst du vorerst in 2D. In 3D gibt es bisher '+Object.values(TRKS).filter(t=>t.g3).map(t=>t.ort).join(', ')+'.</p>')+
    '<h4>Kategorie</h4><div class="chips">'+[['F1','Formel','Monoposto'],['GT3','GT3','Sportwagen'],['GT4','GT4','Einstieg'],['HY','Hypercar','Le Mans'],['LMP2','LMP','Prototyp']].map(([k,n,sm])=>chip('ser',k,k==='F1'?/^F/.test(s.ser):k==='LMP2'?/^LMP/.test(s.ser):s.ser===k,n,sm)).join('')+
    '<button class="chip off" disabled>Multiclass<small>in Arbeit</small></button></div>'+
    (/^F/.test(s.ser)?'<h4>Formelklasse</h4><div class="chips">'+['F1','F2','F3','F4'].map(k=>chip('ser',k,s.ser===k,SER[k].n)).join('')+'</div>':'')+
    (/^LMP/.test(s.ser)?'<h4>Prototypenklasse</h4><div class="chips">'+[['LMP2','schneller'],['LMP3','Einstieg']].map(([k,sm])=>chip('ser',k,s.ser===k,k,sm)).join('')+'</div>':'')+
    (FZG[s.ser]&&FZG[s.ser].length>1?'<h4>Fahrzeug</h4><div class="chips">'+FZG[s.ser].map((d,i)=>chip('fz',i,(s.fz|0)===i,d.n,d.z)).join('')+'</div>'+statsHTML(s.ser,s.fz)+'<p class="hint">Jedes Auto hat eigene Stärken: auf schnellen Strecken mit langen Geraden zählt Topspeed, auf engen Kursen Traktion und Bremsen. Über eine Renndistanz sind alle etwa gleich schnell.</p>':FZG[s.ser]?'<h4>Fahrzeug</h4>'+statsHTML(s.ser,0):'')+
    (subs?'<h4>Fahrerwertung deines Teams</h4><div class="chips">'+subs.map(x=>chip('sub',x,(subs.includes(s.sub)?s.sub:subs[0])===x,x,x==='PRO'?'Profis':x==='SILVER'?'Nachwuchs':x==='AM'?'Amateure':'gemischt')).join('')+'</div>':'')+
    '<h4>Runden</h4><div class="chips">'+[3,5,8,12,20].map(n=>chip('laps',n,L===n,n,'≈ '+Math.round(n*LEN/1000)+' km')).join('')+'</div>'+
    (rule?'<p class="hint"><b>Pflicht in dieser Serie: zwei verschiedene Reifenmischungen</b>, sonst 30 Sekunden Strafe.</p>':'')+'</section>'+
    '<section><h4>Rennwochenende</h4><div class="chips">'+chip('qu',1,s.qu!==0,'Mit Qualifying','Zeitenjagd um die Startplätze')+chip('qu',0,s.qu===0,'Ohne','Startplätze nach Papierform')+'</div>'+
    '<h4>Wetter in '+TRK.ort+'</h4><div class="wxbox">'+THERMO+'<span>'+wxText(wetter())+'</span></div>'+
    '<p class="hint">Trocken. Die Temperatur kommt, wenn möglich, vom echten Wetterbericht für '+TRK.ort+' (15 Uhr Ortszeit). Soft mag es kühler (bis '+TYC.S.hi+' °C Strecke), Hard heiß (ab '+TYC.H.lo+' °C). Ein paar Grad außerhalb des Fensters kosten nur wenig Haftung und etwas mehr Verschleiß.</p></section>';
  else if(STAB==='team')body='<section><h4>Teamname</h4><input class="inp" data-a="tn" maxlength="24" value="'+esc(s.tn)+'"><h4>Teamfarbe</h4>'+swl('col',s.col,PAL)+
    '<h4>Zweitfarbe</h4>'+swl('c2',s.c2||'#0d0f14',C2)+'</section>'+
    '<section><h4>Design</h4><div class="chips">'+MUSTER.map((n,i)=>chip('mu',i,(s.mu|0)===i,n)).join('')+'</div>'+
    '<h4>Akzentlinie</h4><div class="chips">'+chip('ak',0,!s.ak,'Aus')+C2.map(c=>'<button class="sw'+(s.ak&&c===s.c3?' on':'')+'" style="background:'+c+'" data-a="c3" data-v="'+c+'" title="'+c+'"></button>').join('')+'</div>'+
    '<p class="hint">In der <button class="lnk" data-a="garage">Garage</button> siehst du dein Auto in 3D von allen Seiten.</p></section>';
  else if(STAB==='fahrer')body='<section><h4>Deine Fahrer</h4>'+dsel(0)+dsel(1)+'<p class="hint">Die anderen Cockpits besetzen GFL-Fahrer in neun erfundenen Teams. Deren Teamchefs entscheiden selbst über Boxenstopps, Reifen und Fahrmodus.</p></section>'+
    '<section><h4>Fahrstil</h4><p class="hint">Jeder Fahrer hat sein eigenes Tempo, seine Konstanz und seine Angriffslust. Unter Druck im Zweikampf passieren mehr Fehler. Wer lange hinter einem Langsameren festhängt, wird mutiger.</p></section>';
  else body='<section><h4>Boxenstopps</h4><p class="hint">Nichts wird vorher geplant. Du entscheidest im Rennen spontan mit <b>Box</b>, auf welche Mischung es geht. Die Fahrerkarte zeigt, wie viele Runden die Reifen im gewählten Modus noch halten. Unter Safety Car oder VSC kostet ein Stopp viel weniger Zeit.</p>'+
    '<h4>Fahrmodus und Push-Energie</h4><p class="hint"><b>Angriff</b> verbraucht Push-Energie und gibt dafür spürbar mehr Leistung (gut eine Sekunde pro Runde), frisst aber Reifen. Die Energie reicht für etwa zwei Runden. <b>Normal</b> und <b>Schonen</b> laden sie wieder auf. Schonen spart Reifen und kostet etwa eine halbe Sekunde.</p></section>'+
    '<section><h4>Qualifying</h4><p class="hint">Schick deine Fahrer mit <b>Raus</b> auf die Strecke: Aufwärmrunde, zwei schnelle Runden, zurück in die Garage. Die Strecke wird mit der Zeit griffiger, aber am Ende wird es voll. Wer die Strecke verlässt oder sich dreht, verliert die Runde.</p>'+
    '<h4>Unfälle</h4><p class="hint">Dreher gibt es nur mit Grund: Treffer am Hinterrad, Heck bricht beim Herausbeschleunigen aus, zwei Räder im Gras. Bei Formelautos kann ein Vorderrad auf ein Hinterrad steigen, dann hebt das Auto ab. Liegt ein Wrack auf der Strecke, kommt das Safety Car.</p></section>';
  return '<div class="md-in seite"><div class="md-h"><img src="../logo.png" alt=""><div><b>Freies Rennen</b><span>'+TRK.ort+' · '+TRK.kurz+' · Einzelspieler</span></div>'+
  NAVS(STAB,[['strecke','Strecke'],['rennen','Rennen'],['team','Team'],['fahrer','Fahrer'],['info','So geht’s']],'stab')+'</div>'+
  '<div class="md-b '+(STAB==='strecke'?'k2':'s2')+'">'+body+'</div>'+
  '<div class="md-f"><p>Ganze Strecke im Blick, mit dem Mausrad an jede Stelle heranzoomen. In 3D zeigt die Kamera beim Hineinzoomen schräg auf die Strecke.</p><button class="btn big" data-a="hm" data-v="start">Hauptmenü</button>'+(R&&!R.done?'<button class="btn big" data-a="close">Weiterfahren</button>':'')+'<button class="btn big on" data-a="go">'+(s.qu!==0?'Zum Qualifying':'Rennen starten')+'</button></div></div>';}
// Einstellungen: Grafik und Quellen
let OTAB='grafik';
function einstellungen(){MDV='opt';if(R&&!R.done&&!R.net)R.paused=1;speedUI();const s=SET;let b;
  if(OTAB==='anzeige')b='<section><h4>Namen an den Autos</h4><div class="chips">'+chipG('oset','lbl:1',s.lbl!==0,'An','Kürzel über jedem Auto')+chipG('oset','lbl:0',s.lbl===0,'Aus','nur die Autos')+'</div>'+
      '<h4>Ideallinie</h4><div class="chips">'+chipG('oset','rl:0',s.rl!==1,'Aus')+chipG('oset','rl:1',s.rl===1,'An','grün Gas, gelb Kurve, rot Bremsen')+'</div>'+
      '<p class="hint">Beides lässt sich im Rennen oben rechts umschalten, die Wahl wird gemerkt.</p></section>'+
    '<section><h4>Tempo beim Start</h4><div class="chips">'+[1,2,4].map(n=>chipG('oset','tp:'+n,(s.tp||1)===n,n+'×',n===1?'Echtzeit':'schneller')).join('')+'</div>'+
      '<h4>Kamera beim Start</h4><div class="chips">'+chipG('oset','kam:0',s.kam!==1,'Ganze Strecke')+chipG('oset','kam:1',s.kam===1,'Dein Fahrer','folgt deinem ersten Auto')+'</div>'+
      '<p class="hint">Im Rennen änderst du beides jederzeit: Tasten 1 bis 5 für das Tempo, F zum Verfolgen, Doppelklick für die ganze Strecke.</p></section>';
  else if(OTAB==='daten')b='<section><h4>Spielstand sichern</h4><p class="hint">Karriere, Ligen und Einstellungen liegen nur in diesem Browser. Mit einer Sicherungsdatei nimmst du alles auf einen anderen Rechner mit oder holst es nach dem Löschen der Browserdaten zurück.</p>'+
      '<div class="chips"><button class="btn" data-a="sexp">Sicherung herunterladen</button><button class="btn" data-a="simp">Sicherung laden</button></div><input type="file" id="simpf" accept=".json,application/json" hidden></section>'+
    '<section><h4>Zurücksetzen</h4><p class="hint">Setzt Grafik, Anzeige, Team-Aussehen und Rennvorgaben auf den Anfang. Karriere und Ligen bleiben erhalten.</p><button class="btn" data-a="sres">Einstellungen zurücksetzen</button></section>';
  else if(OTAB==='hilfe')b='<section><h4>Bedienung</h4><p class="hint">Mausrad: zoomen · Ziehen: verschieben · Doppelklick: ganze Strecke · Auto oder Zeile anklicken: auswählen · Tasten 1 bis 5: Tempo · Leertaste: Pause · F: Auto verfolgen.</p>'+
      '<p class="hint">Im Hauptmenü wechselst du mit den Pfeiltasten zwischen den Kacheln, Enter wählt aus, Esc geht zurück.</p></section><section><h4>Quellen</h4>'+QUELLEN+'</section>';
  else b='<section>'+grafikWahl()+'</section><section><h4>Hauptmenü</h4><div class="chips">'+chipG('m3','0',SET.m3===0,'Einfach','nur Strecken-Hologramm')+chipG('m3','1',SET.m3!==0,'3D-Bühne','Autos und Zahnrad')+'</div></section>';
  $('#md').innerHTML='<div class="md-in seite"><div class="md-h"><img src="../logo.png" alt=""><div><b>Einstellungen</b><span>Gilt für alle Spielmodi</span></div>'+
    NAVS(OTAB,[['grafik','Grafik'],['anzeige','Rennanzeige'],['daten','Spielstand'],['hilfe','Bedienung & Quellen']],'otab')+'</div>'+
    '<div class="md-b s2">'+b+'</div>'+
    '<div class="md-f"><p></p><button class="btn big" data-a="hm" data-v="start">Hauptmenü</button>'+(R&&!R.done?'<button class="btn big on" data-a="close">Zurück zum Rennen</button>':'')+'</div></div>';
  $('#md').classList.add('on');gfxStatus();}
// Spielstand als Datei: alle Teamchef-Einträge dieses Browsers (ohne Wetter-Zwischenspeicher)
function sichern(){const o={app:'gfl-teamchef',v:1,at:new Date().toISOString(),d:{}};
  for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if((k==='gfl-teamchef'||k.startsWith('gfl-tc-'))&&!k.startsWith('gfl-tc-wx-'))o.d[k]=localStorage.getItem(k);}
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'}));a.download='gfl-teamchef-sicherung-'+o.at.slice(0,10)+'.json';
  document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);}
function ladeSicherung(f){const r=new FileReader();r.onload=()=>{let o;try{o=JSON.parse(r.result);}catch(e){o=null;}
  if(!o||o.app!=='gfl-teamchef'||!o.d||typeof o.d!=='object'){alert('Diese Datei ist keine Teamchef-Sicherung.');return;}
  const ks=Object.keys(o.d).filter(k=>(k==='gfl-teamchef'||k.startsWith('gfl-tc-'))&&typeof o.d[k]==='string');
  if(!confirm('Sicherung vom '+String(o.at||'').slice(0,10)+' laden? Dein jetziger Spielstand in diesem Browser wird dabei überschrieben.'))return;
  ks.forEach(k=>localStorage.setItem(k,o.d[k]));location.reload();};r.readAsText(f);}
// Startansicht eines Rennens nach den Einstellungen: Kamera auf dein erstes Auto
function kamStart(){if(SET.kam!==1||!R)return;const c=R.cars.find(x=>x.me);if(!c)return;V.sel=c;V.fol=c;V.user=1;V.z=Math.min(9,(V.fz||1)*4.5);folUI();}
// Ergebnis des Qualifyings als eigene Seite: Zeiten, Pole, Starttreifen deiner Fahrer, dann zur Startaufstellung
function qErgebnis(){if(!R||R.phase!=='q')return;MDV='quali';const o=R.ord,p=o[0]&&o[0].qBest<1e8?o[0].qBest:0,m=$('#md');
  const mine=R.cars.filter(c=>c.me||(R.net&&window.TCK&&TCK.meins&&TCK.meins(c)));
  const rows=o.map((c,i)=>'<tr class="'+(c.me?'me':'')+'"><td class="p">'+(i+1)+'</td><td><i class="tb" style="background:'+c.team.col+'"></i><b>'+esc(c.name)+'</b> <span class="mut">'+esc(c.team.n)+'</span></td><td class="r">'+(c.qBest<1e8?(i?'+'+(c.qBest-p).toFixed(3).replace('.',','):fmt(c.qBest)):'keine Zeit')+'</td></tr>').join('');
  const wahl=mine.map(c=>'<div class="stw"><b>'+esc(c.name)+'</b><span>startet von Platz '+(o.indexOf(c)+1)+' auf</span>'+['S','M','H'].map(t=>'<button class="chip'+((c.boxC||'M')===t?' on':'')+'" data-a="stt" data-v="'+c.id+':'+t+'"><span class="ty '+t+'">'+t+'</span>'+TYC[t].n+'</button>').join('')+'</div>').join('');
  const host=!R.net||R.net==='h';
  m.innerHTML='<div class="md-in seite"><div class="md-h"><img src="../logo.png" alt=""><div><b>Qualifying · Ergebnis</b><span>'+TRK.ort+' · '+(o[0]?'Pole: '+esc(o[0].name)+' '+(p?fmt(p):''):'')+'</span></div></div>'+
    '<div class="md-b qerg"><section><h4>Startaufstellung</h4><table class="qt">'+rows+'</table></section>'+
    '<section><h4>Deine Starttreifen</h4>'+(wahl||'<p class="hint">Keine eigenen Fahrer.</p>')+'<p class="hint">Soft bringt den besten Start und die ersten Runden, hält aber am kürzesten. Streckentemperatur jetzt: <b>'+(R.wx?Math.round(R.wx.trk)+' °C':'–')+'</b>.</p></section></div>'+
    '<div class="md-f"><p>'+(host?'Danach geht es direkt in die Startaufstellung.':'Der Gastgeber startet das Rennen.')+'</p>'+(host?'<button class="btn big on" data-a="qgo">Zur Startaufstellung</button>':'')+'</div></div>';
  m.classList.add('on');}
function openSetup(){MDV='setup';if(R&&!R.done&&!R.net)R.paused=1;speedUI();const m=$('#md');m.innerHTML=setupHTML();m.classList.add('on');gfxStatus();}
async function gfxStatus(){const st=$('#gstat');if(!st||!TRK.g3)return;try{await ladeG3();if(!TC3D.basis){st.textContent='3D-Grafik ist noch nicht freigeschaltet.';return;}
  const pk=SET.gfx==='m'?'m':'h',teile=[];let da=0,mb=0;
  for(const id of G3IDS()){const x=await TC3D.status(pk,id);if(x.s==='da')da++;else if(x.s==='fehlt')mb+=x.mb||0;teile.push(TRKS[id].ort+': '+(x.s==='da'?'installiert':x.s==='fehlt'?(x.mb?x.mb.toFixed(0)+' MB':'fehlt'):'nicht erreichbar'));}
  if($('#gstat')===st)st.innerHTML='Pakete ('+(pk==='m'?'Niedrig':'Mittel und Hoch')+'): '+teile.join(' · ')+'. Sie liegen nur in deinem Browser-Speicher.'+(da?' <button class="lnk" data-a="gfxdel">Pakete entfernen</button>':'');}catch(e){}}
// alle 3D-Strecken in der gewählten Stufe installieren (aktuelle Strecke zuerst), dann die Szene bauen
async function alleInstallieren(v,info){const ids=G3IDS();
  for(let k=0;k<ids.length;k++){const id=ids[k],s=await TC3D.status(v,id);if(s.s==='da')continue;
    if(s.s==='offline'||s.s==='fehler'){if(k===0)throw new Error('Der Paket-Server ist gerade nicht erreichbar.');continue;}
    await TC3D.installieren(v,(f,b)=>info&&info('Lade Grafikpaket '+TRKS[id].ort+' ('+(k+1)+' von '+ids.length+') … '+Math.round(f*100)+' % von '+(b/1e6).toFixed(0)+' MB'),id);}}
async function waehleGrafik(v){const st=$('#gstat');
  if(v==='n'){SET.gfx='n';saveSet();await grafik('n');menuNeu();return;}
  try{await ladeG3();if(!TC3D.basis){st.textContent='3D-Grafik ist noch nicht freigeschaltet.';return;}
    st.textContent='Prüfe Grafikpakete …';await alleInstallieren(v,m=>{st.textContent=m;});
    st.textContent='Baue die 3D-Szene auf …';await grafik(v,m=>{st.textContent=m;});SET.gfx=v;saveSet();menuNeu();
  }catch(e){st.textContent='Das hat nicht geklappt: '+e.message;}}
function showResults(){if(R.kar&&window.TCK)return TCK.ergebnis();const m=$('#md'),o=R.final,ldr=o[0];let pts=0;
  const rows=o.map((c,i)=>{const p=!c.dnf&&i<10?PTS[i]:0;if(c.me)pts+=p;const g=c.dnf?'DNF ('+esc(c.dnf)+')':i===0?fmtC(c.tt):(ldr.ld-c.ld>0?'+'+(ldr.ld-c.ld)+' Rd.':'+'+(c.tt-ldr.tt).toFixed(1).replace('.',',')+' s');
    return '<tr class="'+(c.me?'me':'')+'"><td class="p">'+(i+1)+'</td><td><span class="bar" style="display:inline-block;width:4px;height:15px;background:'+c.team.col+';margin-right:8px;vertical-align:-2px"></span><b>'+esc(c.name)+'</b></td><td>'+esc(c.team.n)+(R.ser==='GTM'?' · '+c.cls:'')+(c.sub?' · '+c.sub:'')+'</td><td>'+g+(c.pen?' <span style="color:#ff6b60">(+30 s Strafe)</span>':'')+'</td><td class="'+(R.fl.c===c?'fl':'')+'">'+fmt(c.best)+'</td><td>'+c.stops+'</td><td>'+Object.keys(c.used).join(' → ')+'</td><td>'+(p||'')+'</td></tr>';}).join('');
  const myBest=o.findIndex(c=>c.me);
  m.innerHTML='<div class="md-in"><div class="md-h"><img src="../logo.png" alt=""><div><b>Ergebnis · '+esc(SER[R.ser].n)+'</b><span>'+TRK.ort+' · '+R.L+' Runden · Dein Team: '+esc(R.teams[0].n)+' · bester Fahrer P'+(myBest+1)+' · '+pts+' Punkte</span></div></div>'+
   '<div class="md-b" style="display:block"><table class="res"><tr><th>Pos</th><th>Fahrer</th><th>Team</th><th>Zeit / Abstand</th><th>Beste Runde</th><th>Stopps</th><th>Reifen</th><th>Punkte</th></tr>'+rows+'</table>'+
   '<p class="hint">Schnellste Runde: '+(R.fl.c?esc(R.fl.c.name)+' · '+fmt(R.fl.t):'—')+'</p></div>'+
   '<div class="md-f"><button class="btn big" data-a="hm" data-v="start">Hauptmenü</button><button class="btn big" data-a="setup">Einstellungen</button><button class="btn big on" data-a="go">Nochmal fahren</button></div></div>';
  m.classList.add('on');mini(o,pts,myBest);}
// Minigames-Wertung (eigene Bestenliste in Mein Bereich, getrennt von Garage-Autos)
function mini(o,pts,myBest){if(R.mgSent||!window.GFLMini||window.__tcTest)return;R.mgSent=1;
  const me=o.filter(c=>c.me),bl=Math.min(...me.map(c=>c.best)),kl=R.ser,base={spiel:'teamchef',strecke:TRK.id,klasse:kl};
  const info={teamName:R.teams[0].n,platz:myBest+1,runden:R.L,fahrer:me.map(c=>c.name).join(' / ')};
  try{GFLMini.ergebnis(Object.assign({art:'rennen',wert:pts,info},base));
    if(isFinite(bl)&&bl>=20&&bl<=600)GFLMini.ergebnis(Object.assign({art:'runde',wert:+bl.toFixed(3),info:Object.assign({},info,{fahrer:me.find(c=>c.best===bl).name})},base));}catch(e){}}

/* ---------- Grafikstufe (2D, oder 3D-Paket: Niedrig / Mittel / Hoch) ---------- */
function ladeG3(){return window.TC3D?Promise.resolve():new Promise((ok,err)=>{const sc=document.createElement('script');sc.src='teamchef3d.js?v=26';sc.onload=ok;sc.onerror=err;document.head.appendChild(sc);});}
async function grafik(stufe,info){if(stufe==='n'){if(window.TC3D)TC3D.aus();SCK='';CV.classList.remove('g3');return;}
  await ladeG3();if(TC3D.gebaut(stufe)){TC3D.an();CV.classList.add('g3');return;}
  await TC3D.starten(stufe,{RL:RL0,HW:HW},info);CV.classList.add('g3');}
window.tcGrafik=grafik;

/* ---------- Eingaben ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,v=b.dataset.v;
  if(a==='gfx'){if(TRK.g3)waehleGrafik(v);return;}
  if(a==='tbc'){b.classList.remove('wackel');void b.offsetWidth;b.classList.add('wackel');return;}
  if(a==='m3'){SET.m3=+v;saveSet();if(!SET.m3)m3dZeige('');menuNeu();return;}
  if(a==='otab'){OTAB=v;einstellungen();return;}
  if(a==='strk'){STAB='strecke';openSetup();return;}
  if(a==='oset'){const [k,x]=String(v).split(':');SET[k]=+x;saveSet();if(k==='lbl'){V.lbl=SET.lbl!==0;$('#lblb').classList.toggle('on',V.lbl);}if(k==='rl'){V.rl=SET.rl===1;$('#rlb').classList.toggle('on',V.rl);}einstellungen();return;}
  if(a==='sexp'){sichern();return;}
  if(a==='simp'){const f=$('#simpf');if(f){f.onchange=()=>{if(f.files[0])ladeSicherung(f.files[0]);};f.click();}return;}
  if(a==='sres'){if(confirm('Alle Einstellungen auf den Anfang setzen? Karriere und Ligen bleiben erhalten.')){SET=JSON.parse(JSON.stringify(DEF));saveSet();location.reload();}return;}
  if(a==='trk'){if(v!==TRK.id)wechsle(v,{a:'frei',tab:'strecke'});return;}
  if(a==='gfxdel'){(async()=>{await grafik('n');if(window.TC3D)await TC3D.entfernen(1);SET.gfx='n';saveSet();menuNeu();})();return;}
  if(a==='hm'){if(v==='frei')openSetup();else if(v==='solokar'||v==='multi'){if(window.TCK)TCK.open(v==='multi'?'multi':'solo');}else if(v==='garage')garage('hm');else if(v==='opt')einstellungen();else hauptmenu(v);return;}
  if(a==='stab'){STAB=v;openSetup();return;}
  if(a==='garage'){garage(MDV==='setup'?'setup':'hm');return;}
  if(a==='setup'){openSetup();return;}
  if(a==='ser'){if(FZG[v]&&(SET.fz|0)>=FZG[v].length)SET.fz=0;SET.ser=v;const ser=SER[v];if(ser.sub&&!ser.sub.includes(SET.sub))SET.sub=ser.sub[0];if(ser.multi)SET.sub=SET.mcl==='GT4'?'SILVER':'PRO';saveSet();openSetup();}
  else if(a==='mcl'){SET.mcl=v;SET.sub=v==='GT4'?'SILVER':'PRO';saveSet();openSetup();}
  else if(a==='sub'){SET.sub=v;saveSet();openSetup();}
  else if(a==='laps'){SET.laps=+v;saveSet();openSetup();}
  else if(a==='qu'){SET.qu=+v;saveSet();openSetup();}
  else if(a==='stt'&&R){const [id,t]=v.split(':');if(R.net==='c'&&window.TCK)TCK.cmd('bxc',v);cmd('bxc',v);b.parentNode.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x===b));}
  else if(a==='qskip'&&R&&R.phase==='q'&&R.net!=='c'){R.skipQ=1;R.paused=0;speedUI();}
  else if(a==='qgo'&&R&&R.phase==='q'){if(R.net==='h'&&window.TCK&&TCK.qRennen)TCK.qRennen();else if(!R.net)zumRennen();}
  else if(a==='col'){SET.col=v;saveSet();openSetup();}
  else if(a==='c2'){SET.c2=v;saveSet();openSetup();}
  else if(a==='c3'){SET.c3=v;SET.ak=1;saveSet();openSetup();}
  else if(a==='ak'){SET.ak=0;saveSet();openSetup();}
  else if(a==='mu'){SET.mu=+v;saveSet();openSetup();}
  else if(a==='fz'){SET.fz=+v;saveSet();openSetup();}
  else if(a==='go'){const t=document.querySelector('[data-a="tn"]');if(t)SET.tn=t.value.trim()||'GFL Racing';saveSet();$('#md').classList.remove('on');newRace();speedUI();V.user=0;fit(true);kamStart();}
  else if(a==='close'){$('#md').classList.remove('on');if(R)R.paused=0;speedUI();}
  else if(a==='menu'){if(R&&R.kar&&window.TCK)TCK.open();else hauptmenu();}
  else if(a==='pause'){if(R&&R.net!=='c'){R.paused=!R.paused;speedUI();}}
  else if(a==='spd'){if(R&&R.net!=='c'){R.speed=+v;R.paused=0;speedUI();}}
  else if(a==='zi')zoomAt(innerWidth/2,innerHeight/2,1.5);else if(a==='zo')zoomAt(innerWidth/2,innerHeight/2,1/1.5);
  else if(a==='zf'){V.fol=null;V.user=0;fit(true);folUI();}
  else if(a==='fol'){if(V.fol){V.fol=null;}else if(V.sel){V.fol=V.sel;if(V.z<V.fz*3)V.z=Math.min(9,V.fz*4.5);}folUI();}
  else if(a==='lbl'){V.lbl=!V.lbl;SET.lbl=V.lbl?1:0;saveSet();$('#lblb').classList.toggle('on',V.lbl);}
  else if(a==='rl'){V.rl=!V.rl;SET.rl=V.rl?1:0;saveSet();$('#rlb').classList.toggle('on',V.rl);}
  else if(a==='twm'){TWM=+v;tower();}
  else if(a==='pick'&&R){const c=R.cars[+v];V.sel=c;if(V.fol)V.fol=c;tower();}
  else if((a==='mode'||a==='bxc'||a==='box'||a==='auto')&&R){if(R.net==='c'&&window.TCK)TCK.cmd(a,v);cmd(a,v);}
});
function cmd(a,v){if(!R)return;if(a==='mode'){const [id,k]=String(v).split(':'),c=R.cars[+id];if(c)c.mode=clamp(+k|0,0,2);}
  else if(a==='bxc'){const [id,t]=String(v).split(':'),c=R.cars[+id];if(c&&TYC[t])c.boxC=t;}
  else if(a==='auto'){const c=R.cars[+v];if(c&&!c.dnf&&!c.fin){c.auto=!c.auto;c.team.hum=1;if(c.auto)feed('<b>'+c.code+'</b> Autopilot an: Der Renningenieur entscheidet Stopps, Reifen und Fahrmodus.','me',1);}}
  else if(a==='box'&&R.phase==='q'){const c=R.cars[+v];if(!c||c.dnf)return;if(c.qs==='box')rausFahren(c,c.boxC||'S');else if(c.qs==='out'||c.qs==='fly'){c.qs='in';c.boxReq=1;c.mode=0;}}
  else if(a==='box'){const c=R.cars[+v];if(!c||c.ps>=2||c.fin||c.dnf)return;if(c.boxReq||c.ps===1){c.boxReq=0;if(c.ps===1)c.ps=0;}else{c.boxReq=1;if(!c.boxC)c.boxC=(c.plan[c.pi]&&c.plan[c.pi].c)||(c.ty.c==='H'?'M':'H');}}
  cardsUI();}
document.addEventListener('change',e=>{const b=e.target;if(b.dataset.a==='drv'){SET.d[+b.dataset.v]=b.value;saveSet();openSetup();}
  else if(b.dataset.a==='tn'){SET.tn=b.value.trim()||'GFL Racing';saveSet();}});
function folUI(){$('#folb').classList.toggle('on',!!V.fol);}
function zoomAt(sx,sy,f){const p=toWorld(sx,sy);V.z=clamp(V.z*f,V.fz*.85,16);const q=toWorld(sx,sy);if(!V.fol){V.cx+=p[0]-q[0];V.cy+=p[1]-q[1];}V.user=1;}
CV.addEventListener('wheel',e=>{e.preventDefault();zoomAt(e.clientX,e.clientY,Math.exp(-e.deltaY*.0016));hideHint();},{passive:false});
const PT=new Map();let drag=null,pinch=null,moved=0;
CV.addEventListener('pointerdown',e=>{CV.setPointerCapture(e.pointerId);PT.set(e.pointerId,[e.clientX,e.clientY]);moved=0;
  if(PT.size===1)drag={x:e.clientX,y:e.clientY};else if(PT.size===2){const p=[...PT.values()];pinch={d:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])};drag=null;}});
CV.addEventListener('pointermove',e=>{if(!PT.has(e.pointerId))return;PT.set(e.pointerId,[e.clientX,e.clientY]);
  if(pinch&&PT.size===2){const p=[...PT.values()],d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);zoomAt((p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2,d/pinch.d);pinch.d=d;moved=1;return;}
  if(drag){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>3||moved){moved=1;CV.classList.add('drag');const a=toWorld(drag.x,drag.y),b=toWorld(e.clientX,e.clientY);V.cx+=a[0]-b[0];V.cy+=a[1]-b[1];V.fol=null;V.user=1;folUI();drag={x:e.clientX,y:e.clientY};hideHint();}}});
function up(e){PT.delete(e.pointerId);CV.classList.remove('drag');if(PT.size<2)pinch=null;
  if(!moved&&R&&PT.size===0){let best=null,bd=22;for(const c of R.cars){const p=toScr(c.P[0],c.P[1]),d=Math.hypot(p[0]-e.clientX,p[1]-e.clientY);if(d<bd){bd=d;best=c;}}if(best){V.sel=best;if(V.fol)V.fol=best;tower();}}
  drag=PT.size===1?{x:[...PT.values()][0][0],y:[...PT.values()][0][1]}:null;}
CV.addEventListener('pointerup',up);CV.addEventListener('pointercancel',up);
CV.addEventListener('dblclick',()=>{V.fol=null;V.user=0;fit(true);folUI();});
MINI.addEventListener('click',e=>{if(!MINI._tr)return;const r=MINI.getBoundingClientRect(),mx=(e.clientX-r.left)*MINI.width/r.width,my=(e.clientY-r.top)*MINI.height/r.height;
  let best=null,bd=1e9;for(let i=0;i<N;i+=3){const p=MINI._tr(C[i][0],C[i][1]),d=Math.hypot(p[0]-mx,p[1]-my);if(d<bd){bd=d;best=i;}}if(best!=null){V.fol=null;V.cx=C[best][0];V.cy=C[best][1];folUI();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&MDV==='hm'&&HM!=='start'&&$('#md .hm3')){e.preventDefault();hauptmenu('start');return;}});
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||$('#md').classList.contains('on'))return;
  if(e.key===' '){e.preventDefault();if(R&&R.net!=='c'){R.paused=!R.paused;speedUI();}}
  else if(e.key>='1'&&e.key<='5'&&R&&R.net!=='c'){R.speed=[1,2,4,8,16][+e.key-1];R.paused=0;speedUI();}
  else if(e.key==='+'||e.key==='=')zoomAt(innerWidth/2,innerHeight/2,1.4);else if(e.key==='-')zoomAt(innerWidth/2,innerHeight/2,1/1.4);
  else if(e.key==='0'){V.fol=null;V.user=0;fit(true);folUI();}
  else if(e.key==='f'||e.key==='F'){if(V.fol)V.fol=null;else if(V.sel){V.fol=V.sel;if(V.z<V.fz*3)V.z=Math.min(9,V.fz*4.5);}folUI();}});
let hintT=0;function hideHint(){if(hintT)return;hintT=1;setTimeout(()=>{$('#hint').style.opacity='0';},2500);}
addEventListener('resize',resize);

/* ---------- Hauptschleife ---------- */
let last=performance.now(),uiT=0;
// Bild zwischen zwei Rechenschritten (120 pro Sekunde): bei 144-Hz-Bildschirmen oder 1,5× Tempo sonst ungleichmäßige Sprünge
function merke(){for(const c of R.cars){c.P0=c.P;c.hd0=c.hd;}}
let ZW=null;
function zwischen(a){ZW=null;if(!R||a<0)return;a=clamp(a,0,1);ZW=[];
  for(const c of R.cars){const p0=c.P0,p=c.P;if(!p0||!p)continue;const dx=p[0]-p0[0],dy=p[1]-p0[1];if(dx*dx+dy*dy>900)continue;
    ZW.push([c,p,c.hd]);c.P=[p0[0]+dx*a,p0[1]+dy*a,p[2],p[3]];c.hd=c.hd0+adiff(c.hd,c.hd0)*a;}}
function zurueck(){if(ZW)for(const [c,p,h] of ZW){c.P=p;c.hd=h;}ZW=null;}
function frame(now){const fdt=Math.min(.1,(now-last)/1000);last=now;
  if(R&&R.net==='c'){if(window.TCK)TCK.frame(fdt);}
  else if(R&&R.skipQ&&R.phase==='q'){const t0=performance.now();let k=0;while(R.phase==='q'&&!R.qDone&&performance.now()-t0<24){step();k++;}merke();R.acc=0;}   // Qualifying im Zeitraffer
  else if(R&&!R.paused&&!R.done){R.acc+=fdt*R.speed;let n=Math.floor(R.acc/DT);R.acc-=n*DT;n=Math.min(n,260);for(let k=0;k<n;k++){if(k===n-1)merke();step();}}
  else if(R&&R.done&&!R.paused){R.acc+=fdt;let n=Math.floor(R.acc/DT);R.acc-=n*DT;n=Math.min(n,20);for(let k=0;k<n;k++){if(k===n-1)merke();step();}}
  if(R&&R.net==='h'&&window.TCK)TCK.frame(fdt);
  // Menüseiten decken das Rennbild ganz ab (Hologramm oder 3D-Bühne davor): dann nicht zeichnen, das Rennen läuft trotzdem weiter
  if(!(MBG.on&&MBG.cv&&MBG.cv.style.display==='block')){zwischen(R&&R.net!=='c'?R.acc/DT:-1);render();zurueck();}uiT+=fdt;if(uiT>.25&&R){uiT=0;if(!R.ord.length)R.ord=rank();tower();cardsUI();topUI();}
  requestAnimationFrame(frame);}
// Fahrer aus der GFL laden (Namen aller Saisons, aktive zuerst)
fetch('../daten.json',{cache:'no-cache'}).then(r=>r.json()).then(d=>{const a=[],b=[];(d.seasons||[]).slice().reverse().forEach(s=>(s.drivers||[]).forEach(x=>{if(!x||!x.name)return;(x.active!==false?a:b).push(x.name);}));
  const u=[...new Set(a.concat(b))];if(u.length>=10)DRV=u;}).catch(()=>{}).finally(()=>{
  if(!SET.d[0]||!DRV.includes(SET.d[0]))SET.d[0]=DRV[0];if(!SET.d[1]||!DRV.includes(SET.d[1])||SET.d[1]===SET.d[0])SET.d[1]=DRV.find(n=>n!==SET.d[0]);
  hauptmenu();if(WEITER&&WEITER.a==='frei'){STAB=WEITER.tab||'rennen';openSetup();}});
document.title='GFL Teamchef · '+TRK.ort;{const b=$('.brand span');if(b)b.textContent=TRK.ort+' · Beta';}
resize();speedUI();$('#lblb').classList.toggle('on',V.lbl);$('#rlb').classList.toggle('on',V.rl);requestAnimationFrame(frame);wetterHolen();
// 3D-Stufe gilt für alle Strecken: fehlt das Paket dieser Strecke (neue Strecke oder neue Version), wird es nachgeladen. Ohne Verbindung bleibt es diesmal bei 2D, die Wahl bleibt gespeichert.
if(TRK.g3&&IST3D(SET.gfx))ladeG3().then(()=>TC3D.status(SET.gfx)).then(s=>{if(s.s==='da')return grafik(SET.gfx);
  if(s.s==='fehlt'){note0('Lade das 3D-Paket für '+TRK.ort+' …');return TC3D.installieren(SET.gfx,(f,b)=>note0('Lade das 3D-Paket für '+TRK.ort+' … '+Math.round(f*100)+' % von '+(b/1e6).toFixed(0)+' MB')).then(()=>{note0('');return grafik(SET.gfx);});}}).catch(()=>note0(''));
function note0(t){let e=$('#g3lade');if(!t){if(e)e.remove();return;}if(!e){e=document.createElement('div');e.id='g3lade';document.body.appendChild(e);}e.textContent=t;}
// Schnittstelle für teamchef-karriere.js
window.TCC={get R(){return R;},TRK,TRKS,KAL,trkInfo,trkSvg,kmT,kamStart,wechsle,WEITER,FX,SK,FZG,STN,statsHTML,modelKey,MKEY,wetter,zumRennen,qErgebnis,luftLage,newRace,pose,rank,watchOrder,tower,cardsUI,topUI,buildCards,feed,note,lightsUI,flBanner,showResults,speedUI,fit,openSetup,cmd,
  fmt,fmtC,esc,clamp,sMod,idx,adiff,CLS,SER,PTS,MUSTER,PAL,AIT,TYC,MODE,SET,V,LEN,NS,TEAMS,AUTOS,saveSet,hauptmenu,garage,menuNeu,get DRV(){return DRV;},defPlan,planOf};
// Test-Haken
window.__tc={get R(){return R;},fr:t=>frame(t),sc:c=>scStart(c),air:(c,v)=>abheben(c,v),spin:c=>startSpin(c,1,"kontakt"),log:on=>{LOG=on?[]:null;},get L(){return LOG;},V,optLine,setLine:e=>{RL0.set(e);RK0.set(lineK(RL0));for(const k in VPC)delete VPC[k];},raw:n=>{for(let k=0;k<n;k++)step();},look,RK,RL,gripAct,step:n=>{for(let k=0;k<n;k++)step();render();tower();cardsUI();topUI();},newRace,SET,CLS,
  lap:(cls,laps)=>{SET.ser=cls;SET.laps=laps||3;newRace();R.cars.forEach((c,k)=>{if(k)c.dnf='test',c.park=0,c.dist=-5000-k*50;});const c=R.cars[0];c.plan=[{c:'M'}];let n=0;while(!R.done&&n<120*600){step();n++;}return c.laps.map(fmt);}};
})();
