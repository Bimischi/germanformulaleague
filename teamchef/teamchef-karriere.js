/* GFL Teamchef · Karriere und Ligen (auch mit Freunden)
   Karriere = eigener Spielstand im Browser, getrennt für Solo und Mehrspieler: Team mit Farben, zwei Fahrer (Tempo, Konstanz, Alter, Laune,
   Potenzial), Nachwuchs-Akademie, Posteingang mit Entscheidungen, Budget, Lizenzpunkte,
   Autos je Klasse mit Upgrades. Aufstieg wie bei iRacing: GT4 → GT3 → (F4, F3, F2 in Arbeit) → Formel 1, freigeschaltet über
   Lizenzpunkte, dann das Auto der Klasse kaufen.
   Liga = Saison aus mehreren Rennen in einer Klasse, alleine oder mit Freunden über einen Code. Der Gastgeber rechnet die
   Rennen, die anderen sehen sie live (Positionen per WebRTC direkt, sonst über Supabase Realtime) und schicken nur Befehle
   (Modus, Reifen, Box). Fehlt ein Mitspieler, fährt die KI für sein Team. Geld und Lizenzpunkte bucht jeder Browser selbst
   aus den Liga-Ergebnissen, auch für verpasste Rennen. Kein Login nötig. */
(function(){'use strict';
const C=window.TCC;if(!C)return;
const $=s=>document.querySelector(s),esc=C.esc;
const Q=new URLSearchParams(location.search),SUF=(Q.get('profil')||'').replace(/[^a-z0-9]/gi,'').slice(0,6);
function ls(k,v){k=k+(SUF?'-'+SUF:'');try{if(v===undefined)return JSON.parse(localStorage.getItem(k));if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,JSON.stringify(v));}catch(e){return null;}}
function rng(a){a>>>=0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hs(s){let h=2166136261;s=String(s);for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
const PID=ls('gfl-tc-pid')||(()=>{const p=Math.random().toString(36).slice(2,12);ls('gfl-tc-pid',p);return p;})();

/* ---------- Wirtschaft und Klassen ---------- */
// Klassen der Karriere: f = Geldfaktor (Start-/Preisgeld, Kosten), lp = nötige Lizenzpunkte, preis = Auto der Klasse
const KL={GT4:{n:'GT4',f:1,lp:0,preis:0,ki:[35,62]},F4:{n:'Formel 4',f:1.3,lp:25,preis:450000,ki:[38,64]},GT3:{n:'GT3',f:2,lp:60,preis:1200000,ki:[45,72]},
  F3:{n:'Formel 3',f:2.3,lp:80,preis:1600000,ki:[48,74]},LMP3:{n:'LMP3',f:2.4,lp:90,preis:1800000,ki:[48,74]},F2:{n:'Formel 2',f:3.2,lp:120,preis:2800000,ki:[52,80]},
  LMP2:{n:'LMP2',f:3.5,lp:130,preis:3200000,ki:[54,80]},F1:{n:'Formel 1',f:5,lp:160,preis:4500000,ki:[58,86]},HY:{n:'Hypercar',f:5.5,lp:190,preis:5500000,ki:[60,86]}};
const LEITER=Object.keys(KL).map(k=>[k]);
// Investoren: man verdient sie sich mit Erfolgen. Sie zahlen sofort Kapital und bekommen dafür einen Anteil an Start- und Preisgeld für eine Zahl von Rennen.
const INV=[
  {id:'nord',n:'Nordlicht Kapital',w:K=>K.st.r>=3,b:'3 Rennen gefahren',geld:250000,ant:.08,dauer:10,t:'Ein kleiner Fonds aus Hamburg, der gern früh bei Nachwuchsteams einsteigt.'},
  {id:'alpen',n:'Alpenblick Beteiligungen',w:K=>K.st.p>=2,b:'2 Podestplätze',geld:600000,ant:.12,dauer:12,t:'Familienunternehmen aus Tirol, das Teams mit Podestchancen sucht.'},
  {id:'rhein',n:'Rheinwerk Holding',w:K=>K.st.s>=2,b:'2 Siege',geld:1200000,ant:.15,dauer:15,t:'Industrieholding, die mit Siegern werben will.'},
  {id:'atlas',n:'Atlas Motorsport Invest',w:K=>K.st.ti>=1,b:'1 Meistertitel',geld:2500000,ant:.15,dauer:20,t:'Investiert nur in Meisterteams, dafür mit großem Scheck.'},
  {id:'silber',n:'Silberpfeil Ventures',w:K=>K.lp>=120,b:'120 Lizenzpunkte',geld:3000000,ant:.2,dauer:20,t:'Wagniskapital für Teams, die auf dem Weg nach oben sind.'},
  {id:'kaiser',n:'Kaiser & Söhne Logistik',w:K=>!!(K.autos.F1||K.autos.HY),b:'Formel 1 oder Hypercar erreicht',geld:6000000,ant:.2,dauer:25,t:'Großer Logistikkonzern, der nur in der Königsklasse auftritt.'}];
const INVMAX=2;
const PREIS=[150,110,90,75,62,52,44,37,31,26,22,18,15,12,10,9,8,7,6,5],LPP=[10,8,7,6,5,4,3,2,2,1,1,1,1,1,1,1,1,1,1,1],BONUS=[600,400,300,220,160,120,90,70,55,45];
const START=70000,BETRIEB=50000,REP=40000,UPK=[80000,160000,280000];
const UPN={mo:['Motor','Mehr Leistung und Endtempo'],ae:['Aerodynamik','Mehr Haftung und Abtrieb in Kurven'],bx:['Boxencrew','Schnellere Reifenwechsel']};
const kz=x=>String(x).replace('.',',');
const UPE={mo:l=>'+'+l*2+' % Leistung, +'+kz((l*.6).toFixed(1))+' % Endtempo',ae:l=>'+'+kz((l*.8).toFixed(1))+' % Haftung, +'+l*2+' % Abtrieb',bx:l=>'−'+l*10+' % Standzeit'};
// Spielgeld der Karriere: GFL-Gulden (₲), kein echtes Geld
const eur=n=>(n<0?'−':'')+Math.abs(Math.round(n)).toLocaleString('de-DE')+' ₲';
const mio=n=>Math.abs(n)>=1e6?(n<0?'−':'')+kz((Math.abs(n)/1e6).toFixed(2))+' Mio. ₲':eur(n);
const gehalt=(d,cls)=>Math.round((6+(d.t+d.k)*.12)*(KL[cls]?KL[cls].f:1))*1000;
const VN=['Lukas','Mila','Jonas','Noah','Emma','Leon','Sofia','Elias','Lena','Matteo','Clara','Finn','Nora','Oskar','Ida','Theo','Lea','Arda','Yuki','Mateo','Sven','Pia','Luca','Marta','Tomás','Aiko','Niklas','Selin','Jan','Romy','Kai','Aurelio','Inès','Milan','Hugo','Zoe','Emil','Lina','Rafael','Freya'];
const NN=['Albers','Brandt','Castell','Dorn','Eklund','Falk','Graf','Hollmann','Ivanov','Jansen','Kessler','Lorenz','Marchetti','Navarro','Okafor','Petrov','Quandt','Richter','Sandoval','Tamura','Ulrich','Vogt','Weiss','Yilmaz','Zander','Bauer','Correia','Dahl','Engel','Fischer','Gruber','Haas','Iversen','Kraus','Lindqvist','Moreau','Nakamura','Ostrowski','Pereira','Reuter','Stein','Thorsen','Urban','Varga','Winter'];
function zname(r,used){for(let i=0;i<60;i++){const n=VN[Math.floor(r()*VN.length)]+' '+NN[Math.floor(r()*NN.length)];if(!used||!used[n]){if(used)used[n]=1;return n;}}return 'Fahrer '+(100+Math.floor(r()*900));}

/* ---------- Karriere (Spielstand): Solo und Mehrspieler getrennt ---------- */
let MODUS=ls('gfl-tc-modus')==='solo'?'solo':'multi';
const KEYK=m=>(m||MODUS)==='solo'?'gfl-tc-solo':'gfl-tc-karriere',KARS={};
// Potenzial als Schulnote (E bis A+), Prognosen für fremde Fahrer und Junioren nur als Spanne
const NOTE=['E','D','C','B','A','A+'],noteI=p=>p>=90?5:p>=82?4:p>=74?3:p>=66?2:p>=58?1:0;
function prognose(p,u,w){const gi=noteI(p),o=Math.round((u||0)*w),lo=Math.max(0,Math.min(5,gi+o-w)),hi=Math.max(0,Math.min(5,gi+o+w));return lo===hi?NOTE[lo]:NOTE[lo]+' bis '+NOTE[hi];}
function neuFahrer(r,u,lo,hi,alt){const t=Math.round(lo+r()*(hi-lo)),k=Math.round(lo+r()*(hi-lo)),a=alt||Math.round(20+r()*11);
  return {n:zname(r,u),t,k,xp:0,a,g:Math.round(25+r()*7),l:60,f:'b',p:Math.min(97,Math.max(t,k)+Math.round(4+r()*18))};}
function neuKar(){const S0=C.SET,r=rng(Date.now()),u={},eigen=S0.tn&&S0.tn!=='GFL Racing';
  // Aussehen kommt aus der Garage, der Name ist zufällig, solange du keinen eigenen gesetzt hast
  return norm({v:2,tn:eigen?S0.tn:'Team '+NN[Math.floor(r()*NN.length)],col:S0.col||'#e10600',c2:S0.c2||'#0d0f14',c3:S0.c3||'#f2f2f2',mu:S0.mu|0,ak:S0.ak?1:0,mv:S0.mv|0,gl:S0.gl==null?1:S0.gl,fe:S0.fe||'',
    fz:{GT4:S0.fz|0,GT3:S0.fz|0},geld:600000,lp:0,autos:{GT4:{up:{mo:0,ae:0,bx:0}}},drv:[0,1].map(()=>neuFahrer(r,u,45,55,Math.round(19+r()*5))),
    done:{},log:[],st:{r:0,s:0,p:0,ti:0},ligen:[],markt:null});}
function normD(d,r){if(d.a==null)d.a=Math.round(20+r()*8);if(d.g==null)d.g=Math.round(25+r()*7);if(d.l==null)d.l=60;if(!d.f)d.f='b';if(d.p==null)d.p=Math.min(97,Math.max(d.t,d.k)+Math.round(4+r()*16));return d;}
function norm(K){const r=rng(hs(K.tn||'x'));K.v=2;K.drv.forEach(d=>normD(d,r));K.aka=K.aka||{st:0,j:[],m:null};K.post=K.post||[];K.ziele=K.ziele||[];K.welt=K.welt||{};
  K.saisons=K.saisons||[];K.dl=K.dl||[];K.fz=K.fz||{GT4:0,GT3:0};K.inv=K.inv||[];K.invOk=K.invOk||[];K.trk=K.trk||{};if(K.gl==null)K.gl=1;if(K.saison===undefined)K.saison=null;return K;}
function kar(){let K=KARS[MODUS];if(!K){K=ls(KEYK());K=K&&K.v?norm(K):neuKar();KARS[MODUS]=K;ls(KEYK(),K);}return K;}
function saveK(){if(KARS[MODUS])ls(KEYK(),KARS[MODUS]);}
function setModus(m){m=m==='solo'?'solo':'multi';if(m!==MODUS){if(CUR&&!CUR.solo){trennen();CUR=null;}MODUS=m;S.tab='ueb';}ls('gfl-tc-modus',MODUS);}
// Aussehen aus der Garage in beide Spielstände übernehmen
function look(o){['solo','multi'].forEach(m=>{let K=KARS[m]||ls(KEYK(m));if(!K||!K.v)return;
  ['col','c2','c3','mu','ak','mv','gl','fe'].forEach(k=>{if(o[k]!==undefined)K[k]=o[k];});if(o.fz)K.fz=Object.assign({},K.fz,o.fz);if(o.tn)K.tn=o.tn;
  if(KARS[m])KARS[m]=K;ls(KEYK(m),K);});specSync();}
// Posteingang: Nachrichten (n), Fahrerlager (w), Nachwuchs (j) und Entscheidungen (d)
function post(K,typ,t,x,o,d){K.post.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),at:Date.now(),typ,t,x,o:o||null,d:d||null,wahl:-1,erg:'',neu:1});K.post=K.post.slice(0,50);}
function log(t,g,lp,rid){const K=kar();K.log.unshift({t,g:Math.round(g),lp:lp|0,rid:rid||'',at:Date.now()});K.log=K.log.slice(0,40);}
function hoechste(){const K=kar();return Object.keys(KL).filter(k=>K.autos[k]).sort((a,b)=>KL[b].f-KL[a].f)[0]||'GT4';}
function naechste(){const K=kar();return Object.keys(KL).find(k=>!K.autos[k])||null;}

/* ---------- Ligen ---------- */
let CUR=null,LIVE=null;   // geöffnete Liga, laufendes Liga-Rennen {cfg,L}
const ligaLaden=code=>ls('gfl-tc-liga-'+code);
function ligaSpeichern(L){ls('gfl-tc-liga-'+L.code,L);const K=kar();if(!K.ligen.includes(L.code)){K.ligen.unshift(L.code);saveK();}}
function mkCode(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<5;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function spec(cls){const K=kar(),a=K.autos[cls]||{};return {pid:PID,n:K.tn,col:K.col,c2:K.c2,c3:K.c3,mu:K.mu|0,ak:K.ak?1:0,mv:K.mv|0,gl:K.gl==null?1:K.gl|0,fe:K.fe||'',fz:(K.fz&&K.fz[cls])|0,
  up:Object.assign({mo:0,ae:0,bx:0},a.up),drv:K.drv.map(d=>({n:d.n,t:d.t,k:d.k,l:d.l==null?60:d.l}))};}
function kiTeams(cls,r,used){const A=C.AIT.slice();for(let i=A.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[A[i],A[j]]=[A[j],A[i]];}const [a,b]=KL[cls].ki;
  return A.slice(0,C.TEAMS-1).map((t,i)=>({pid:'',n:t[0],col:t[1],c2:t[2],mu:t[3],c3:t[4],ak:i%2,fz:C.FZG&&C.FZG[cls]?Math.floor(r()*C.FZG[cls].length):0,up:{mo:0,ae:0,bx:0},
    drv:[0,1].map(()=>{const d=neuFahrer(r,used,a,b);return {n:d.n,t:d.t,k:d.k,a:d.a,l:60};})}));}
function neueLiga(o){const r=rng(Date.now()),used={};kar().drv.forEach(d=>used[d.n]=1);
  const L={code:mkCode(),name:o.name,cls:o.cls,n:o.n,laps:o.laps,host:PID,ver:1,state:'offen',at:Date.now(),teams:[spec(o.cls)].concat(kiTeams(o.cls,r,used)),res:[],kal:kalender(o.n,o.ka||'echt',r)};
  ligaSpeichern(L);return L;}
// Fahrernamen eindeutig halten: KI-Fahrer weichen aus
function fixNamen(L,i){const used={};L.teams.forEach((t,j)=>{if(j!==i)t.drv.forEach(d=>used[d.n]=1);});const r=rng(hs(L.code+i));
  L.teams[i].drv.forEach(d=>{if(!used[d.n])return;L.teams.forEach(t=>{if(!t.pid)t.drv.forEach(x=>{if(x.n===d.n)x.n=zname(r,used);});});});}
function tabelle(L){const T=L.teams.map((t,i)=>({i,n:t.n,col:t.col,pid:t.pid,p:0,w:0})),D={};
  for(const r of L.res)for(const x of r.c){const [ti,,nm,pos,pts,,dnf]=x;if(!T[ti])continue;T[ti].p+=pts;if(pos===1&&!dnf)T[ti].w++;
    const k=ti+'|'+nm,d=D[k]||(D[k]={n:nm,ti,p:0,w:0,b:99});d.p+=pts;if(pos===1&&!dnf)d.w++;if(!dnf)d.b=Math.min(d.b,pos);}
  T.sort((a,b)=>b.p-a.p||b.w-a.w);return {T,D:Object.values(D).sort((a,b)=>b.p-a.p||b.w-a.w||a.b-b.b)};}
// Ergebnis eines Rennens: je Auto [Team-Index, Cockpit, Fahrer, Platz, Punkte, beste Runde, Ausfall]
function eintrag(R){return {rid:R.rid,at:Date.now(),trk:C.TRK.id,c:R.final.map((c,i)=>[c.team.slot,c.id%2,c.name,i+1,!c.dnf&&i<10?C.PTS[i]:0,c.best<1e8?+c.best.toFixed(3):0,c.dnf?1:0])};}
function abrechnung(r,ti,cls,K){const f=KL[cls]?KL[cls].f:1,my=r.c.filter(x=>x[0]===ti),z=[['Startgeld',START*f]];
  my.forEach(x=>{if(!x[6])z.push(['Preisgeld '+x[2]+' (P'+x[3]+')',(PREIS[x[3]-1]||10)*1000*f]);else z.push(['Reparatur '+x[2]+' (Ausfall)',-REP*f]);});
  z.push(['Betrieb: Reifen, Sprit, Crew',-BETRIEB*f]);K.drv.forEach(d=>z.push(['Gehalt '+d.n,-Math.round(gehalt(d,cls)*(d.gb||1))]));
  if(K.aka&&K.aka.st)z.push(['Akademie: Betrieb und '+K.aka.j.length+' Junior'+(K.aka.j.length===1?'':'en'),-(AKA_LAUF[K.aka.st]+JUN*K.aka.j.length)]);
  const ein=z.filter(a=>a[1]>0).reduce((s,a)=>s+a[1],0);
  (K.inv||[]).forEach(v=>{const I=INV.find(i=>i.id===v.id);if(I&&v.rest>0)z.push(['Anteil '+I.n+' ('+Math.round(I.ant*100)+' %)',-Math.round(ein*I.ant)]);});
  return {z,sum:z.reduce((s,a)=>s+a[1],0),lp:my.reduce((s,x)=>s+(x[6]?-2:(LPP[x[3]-1]||1)),0)};}
// Ergebnisse der Liga in die eigene Karriere buchen (jedes Rennen genau einmal)
function applyLiga(L){if(!L||!L.teams)return;const ti=L.teams.findIndex(t=>t.pid===PID);if(ti<0)return;const K=kar();let ch=0;
  L.res.forEach((r,n)=>{if(K.done[r.rid])return;const a=abrechnung(r,ti,L.cls,K),my=r.c.filter(x=>x[0]===ti);
    K.geld+=a.sum;K.lp=Math.max(0,K.lp+a.lp);K.done[r.rid]=1;K.st.r++;my.forEach(x=>{if(!x[6]&&x[3]===1)K.st.s++;if(!x[6]&&x[3]<=3)K.st.p++;});
    const rr=rng(hs(r.rid+PID));
    K.drv.forEach(d=>{const x=my.find(z=>z[2]===d.n);if(x)entwickeln(d,rr,!x[6]&&x[3]<=5);});
    launeNach(K,my);juniorRennen(K,r.rid);
    {const tid=r.trk||trkFor(n+1,L),T=K.trk[tid]||(K.trk[tid]={r:0,s:0,p:0,b:99,bl:{}});T.r++;my.forEach(x=>{if(x[6])return;if(x[3]===1)T.s++;if(x[3]<=3)T.p++;T.b=Math.min(T.b,x[3]);if(x[5]&&(!T.bl[L.cls]||x[5]<T.bl[L.cls]))T.bl[L.cls]=x[5];});}
    const w=r.c.find(x=>x[3]===1),wt=w&&L.teams[w[0]],best=my.filter(x=>!x[6]).sort((p,q)=>p[3]-q[3])[0];
    post(K,'n',L.name+' · Rennen '+(n+1),'Sieger: '+(w?w[2]+(wt?' ('+wt.n+')':''):'—')+'. '+(best?'Dein bestes Auto: '+best[2]+' auf Platz '+best[3]+'.':'Beide Autos sind ausgefallen.')+' Kasse: '+(a.sum>=0?'+':'')+mio(a.sum)+'.');
    zieleCheck(K,my);invNachRennen(K);
    if(!L.solo&&K.st.r%10===0){K.drv.forEach(d=>d.a++);K.aka.j.forEach(j=>j.a++);post(K,'n','Ein Jahr älter','Zehn Rennen sind vorbei: Deine Fahrer und Junioren sind ein Jahr älter.');}
    geruecht(K,L,rr);dilemmaWuerfeln(K,r.rid);
    log(L.name+' · Rennen '+(n+1),a.sum,a.lp,r.rid);ch=1;});
  if(L.state==='fertig'&&!K.done[L.code+':ende']){const pos=tabelle(L).T.findIndex(t=>t.i===ti),b=(BONUS[pos]||50)*1000*(KL[L.cls]?KL[L.cls].f:1);
    K.geld+=b;if(pos===0)K.st.ti++;K.done[L.code+':ende']=1;log(L.name+' · Saisonprämie für Platz '+(pos+1),b,0,'');ch=1;}
  if(L.solo&&L.state==='fertig'&&saisonWechsel(K,L))ch=1;
  if(ch){saveK();track();}}
/* ---------- Fahrer: Entwicklung, Laune, Nachwuchs ---------- */
// junge Fahrer wachsen bis zu ihrem Potenzial, der Fokus verschiebt das Wachstum; nach dem Höhepunkt lässt das Tempo nach, die Erfahrung (Konstanz) bleibt
function entwickeln(d,r,top){const f=d.f||'b',ft=f==='t'?1.7:f==='k'?.45:1,fk=f==='k'?1.7:f==='t'?.45:1,jung=d.a<=d.g,alt=d.a-d.g;
  const pT=Math.min(.9,Math.max(0,d.p-d.t)/22)*(jung?1:.35)*ft*(top?1.15:1),pK=Math.min(.9,Math.max(0,d.p-d.k)/22)*(jung?1:.6)*fk*(top?1.1:1)+.04;
  if(r()<pT)d.t++;if(r()<pK)d.k++;if(alt>2&&r()<Math.min(.6,.15*(alt-2)))d.t--;
  d.t=Math.max(20,Math.min(99,d.t));d.k=Math.max(20,Math.min(99,d.k));d.xp=(d.xp|0)+1;}
// Laune: gute Ergebnisse heben sie, Ausfälle und ein schnellerer Teamkollege drücken sie; sie pendelt langsam zurück
function launeNach(K,my){K.drv.forEach(d=>{const x=my.find(z=>z[2]===d.n);if(!x)return;let dl=x[6]?-6:x[3]<=3?6:x[3]<=10?2:-2;
  const o=my.find(z=>z!==x);if(o&&!x[6]&&!o[6])dl+=o[3]<x[3]?-2:1;d.l=Math.max(5,Math.min(100,Math.round(d.l+dl+(60-d.l)*.05)));});}
const AKA_PREIS=[0,250000,500000,900000],AKA_PL=[0,2,3,4],AKA_LAUF=[0,15000,25000,40000],JUN=6000,SCOUT=[10,6,3,0],PROG=[2,2,1,0];
function neuJunior(r,u){const t=Math.round(22+r()*20),k=Math.round(20+r()*20),p=Math.round(50+Math.pow(r(),.75)*47);
  return {n:zname(r,u),a:14+Math.floor(r()*4),t,k,p,u:r()*2-1,l:60,xp:0,res:[],ab:Math.round(8+(p-50)*.9+r()*10)*1000};}
function akaMarkt(K){const A=K.aka;if(A.m&&A.m.r>K.st.r-3)return;const r=rng(hs(PID+':aka:'+K.st.r)),u={};K.drv.forEach(d=>u[d.n]=1);A.j.forEach(j=>u[j.n]=1);
  A.m={r:K.st.r,l:[0,1,2,3].map(()=>neuJunior(r,u))};}
// Junioren fahren im Nachwuchs-Cup mit (simuliert) und lernen dabei
function juniorRennen(K,rid){const J=K.aka.j;if(!J.length)return;const r=rng(hs(rid+':jun')),z=[];
  J.forEach(j=>{const sc=Math.max(0,Math.min(1,((j.t+j.k)/2-20)/35+(r()-.5)*.35)),pos=1+Math.round(19*(1-sc));j.res=(j.res||[]).concat(pos).slice(-6);
    if(r()<Math.max(0,j.p-j.t)/18)j.t+=r()<.35?2:1;if(r()<Math.max(0,j.p-j.k)/20)j.k++;j.t=Math.min(j.t,j.p);j.k=Math.min(j.k,j.p);j.xp=(j.xp|0)+1;
    z.push(j.n+' Platz '+pos+(pos===1?' (Sieg)':''));});
  post(K,'j','Nachwuchs-Cup','Deine Junioren im Nachwuchs-Cup: '+z.join(', ')+'.');}
/* ---------- Vereinbarungen, Gerüchte, Entscheidungen ---------- */
function zieleCheck(K,my){const best=Math.min(99,...my.filter(x=>!x[6]).map(x=>x[3]));
  K.ziele=K.ziele.filter(z=>{if(best<=z.pos){K.geld+=z.bel;log('Vereinbarung erfüllt: '+z.txt,z.bel,0,'');post(K,'n','Vereinbarung erfüllt',z.txt+': geschafft. Der Sponsor zahlt '+mio(z.bel)+'.');return false;}
    if(K.st.r>=z.bis){K.geld-=z.str;log('Vereinbarung verfehlt: '+z.txt,-z.str,0,'');post(K,'n','Vereinbarung verfehlt',z.txt+': nicht geschafft. Vertragsstrafe '+mio(z.str)+'.');return false;}return true;});}
function geruecht(K,L,r){if(r()>.3)return;const ki=L.teams.filter(t=>!t.pid);if(!ki.length)return;const t=ki[Math.floor(r()*ki.length)],d=t.drv[Math.floor(r()*2)];
  const g=['Gerücht: '+t.n+' soll bald ein neues Aerodynamik-Paket bringen.','Im Fahrerlager heißt es, '+d.n+' sei bei '+t.n+' unzufrieden.',t.n+' testet einen jungen Akademie-Fahrer im Simulator.',
    'Gerücht: '+t.n+' will für die nächste Saison einen Spitzenfahrer holen.',t.n+' hat einen neuen Technikchef. Die Konkurrenz ist gewarnt.'];
  post(K,'w','Aus dem Fahrerlager',g[Math.floor(r()*g.length)]);}
const DIL=[
  {id:'sponsor',t:'Sponsorangebot',w:K=>!K.ziele.length,mk:(K,r,f)=>{const bel=Math.round((80+r()*80)*f)*1000,str=Math.round(bel*.35/1000)*1000,pos=K.st.r<4?8:5;
    return {v:{bel,str,pos},o:['Unterschreiben','Ablehnen'],x:'Ein Getränkehersteller will auf eure Seitenkästen. Er zahlt '+mio(bel)+', wenn eines deiner Autos in den nächsten zwei Rennen mindestens einmal unter die ersten '+pos+' fährt. Klappt das nicht, werden '+mio(str)+' Vertragsstrafe fällig.'};},
    fx:[(K,v)=>{K.ziele.push({pos:v.pos,bel:v.bel,str:v.str,bis:K.st.r+2,txt:'Top '+v.pos+' in zwei Rennen'});return 'Vertrag unterschrieben.';},()=>'Der Sponsor geht zu einem anderen Team.']},
  {id:'gehalt',t:'Gehaltsforderung',w:K=>K.drv.some(d=>!d.gb&&d.t+d.k>=106),mk:K=>{const i=K.drv[0].t+K.drv[0].k>=K.drv[1].t+K.drv[1].k?0:1;
    return {v:{i},o:['25 % mehr zahlen','Ablehnen'],x:K.drv[i].n+' fühlt sich unterbezahlt und will 25 % mehr Gehalt. Lehnst du ab, sinkt seine Laune deutlich.'};},
    fx:[(K,v)=>{const d=K.drv[v.i];d.gb=1.25;d.l=Math.min(100,d.l+15);return d.n+' ist zufrieden: Laune +15, Gehalt +25 %.';},(K,v)=>{const d=K.drv[v.i];d.l=Math.max(5,d.l-15);return d.n+' ist enttäuscht: Laune −15.';}]},
  {id:'nr1',t:'Wer ist die Nummer 1?',w:()=>true,mk:(K,r)=>{const i=r()<.5?0:1;
    return {v:{i},o:['Gleichbehandlung zusagen','Klare Nummer 1: '+K.drv[1-i].n],x:K.drv[i].n+' beschwert sich, dass das Team '+K.drv[1-i].n+' bevorzugt, und will eine Zusage, dass beide gleich behandelt werden.'};},
    fx:[(K,v)=>{K.drv[v.i].l=Math.min(100,K.drv[v.i].l+10);K.drv[1-v.i].l=Math.max(5,K.drv[1-v.i].l-4);return K.drv[v.i].n+' ist beruhigt (+10), '+K.drv[1-v.i].n+' nicht begeistert (−4).';},
      (K,v)=>{K.drv[1-v.i].l=Math.min(100,K.drv[1-v.i].l+8);K.drv[v.i].l=Math.max(5,K.drv[v.i].l-12);return K.drv[1-v.i].n+' freut sich (+8), '+K.drv[v.i].n+' ist sauer (−12).';}]},
  {id:'aero',t:'Experiment der Ingenieure',w:K=>{const a=K.autos[hoechste()];return !!a&&(a.up.ae|0)<3;},mk:(K,r,f)=>{const p=Math.round(60*f)*1000;
    return {v:{p,ok:r()<.55,cls:hoechste()},o:['Testen ('+mio(p)+')','Nicht testen'],x:'Die Ingenieure wollen für '+mio(p)+' ein neues Aerodynamik-Teil im Windkanal testen. Klappt es, steigt die Aerodynamik eine Stufe. Garantie gibt es keine.'};},
    fx:[(K,v)=>{if(K.geld<v.p)return 'Dafür fehlt das Geld.';K.geld-=v.p;log('Windkanal-Experiment',-v.p,0,'');const a=K.autos[v.cls];if(v.ok&&a&&(a.up.ae|0)<3){a.up.ae=(a.up.ae|0)+1;return 'Volltreffer: Aerodynamik jetzt Stufe '+a.up.ae+'.';}return 'Das Teil bringt nichts, das Geld ist weg.';},()=>'Die Ingenieure bleiben beim normalen Programm.']},
  {id:'presse',t:'Presse nach dem Rennen',w:()=>true,mk:K=>{const i=K.drv[0].l<=K.drv[1].l?0:1;
    return {v:{i},o:['In Schutz nehmen','Mehr fordern'],x:'Ein Reporter fragt nach der Leistung von '+K.drv[i].n+'. Nimmst du ihn in Schutz oder sagst du offen, dass mehr kommen muss?'};},
    fx:[(K,v)=>{const d=K.drv[v.i];d.l=Math.min(100,d.l+8);return d.n+' bedankt sich: Laune +8.';},(K,v)=>{const d=K.drv[v.i];d.l=Math.max(5,d.l-10);d.k=Math.min(Math.max(d.p,d.k),d.k+1);return d.n+' ist angefressen (Laune −10), konzentriert sich aber mehr (Konstanz +1).';}]},
  {id:'sim',t:'Simulator-Woche',w:()=>true,mk:(K,r,f)=>{const p=Math.round(35*f)*1000;
    return {v:{p},o:['Buchen ('+mio(p)+')','Frei geben'],x:'Der Simulator ist eine Woche frei. Für '+mio(p)+' trainieren beide Fahrer dort (Konstanz +1). Freie Tage würden dagegen die Laune heben.'};},
    fx:[(K,v)=>{if(K.geld<v.p)return 'Dafür fehlt das Geld.';K.geld-=v.p;log('Simulator-Woche',-v.p,0,'');K.drv.forEach(d=>{d.k=Math.min(Math.max(d.p,d.k),d.k+1);d.l=Math.max(5,d.l-2);});return 'Beide Fahrer: Konstanz +1, Laune −2.';},
      K=>{K.drv.forEach(d=>d.l=Math.min(100,d.l+4));return 'Laune beider Fahrer +4.';}]},
  {id:'abwerben',t:'Angebot für deinen Junior',w:K=>K.aka.j.some(j=>j.t+j.k>=85),mk:(K,r)=>{const j=K.aka.j.slice().sort((a,b)=>b.t+b.k-a.t-a.k)[0],ab=Math.round(60+r()*90)*1000,tm=C.AIT[Math.floor(r()*C.AIT.length)][0];
    return {v:{n:j.n,ab,tm},o:['Verkaufen ('+mio(ab)+')','Behalten'],x:tm+' will '+j.n+' aus deiner Akademie holen und bietet '+mio(ab)+' Ablöse.'};},
    fx:[(K,v)=>{const i=K.aka.j.findIndex(j=>j.n===v.n);if(i<0)return 'Der Junior ist nicht mehr da.';K.aka.j.splice(i,1);K.geld+=v.ab;log('Junior '+v.n+' verkauft',v.ab,0,'');return v.n+' wechselt zu '+v.tm+'.';},
      (K,v)=>v.n+' bleibt und fühlt sich geschätzt.']}];
// Investoren: Laufzeit runterzählen und neue Angebote melden, sobald man sie sich verdient hat
function invNachRennen(K){K.inv=(K.inv||[]).filter(v=>{v.rest--;if(v.rest>0)return true;const I=INV.find(i=>i.id===v.id);post(K,'n','Investor zufrieden',(I?I.n:'Der Investor')+' hat seinen Anteil vollständig bekommen. Die Vereinbarung ist beendet, ab jetzt gehört das Preisgeld wieder ganz dir.');return false;});
  INV.forEach(I=>{if(I.w(K)&&!K.invOk.includes(I.id)){K.invOk.push(I.id);post(K,'n','Investor interessiert',I.n+' will bei dir einsteigen: '+mio(I.geld)+' sofort, dafür '+Math.round(I.ant*100)+' % von Start- und Preisgeld für '+I.dauer+' Rennen. Unter Investoren kannst du zusagen.');}});}
function dilemmaWuerfeln(K,rid){if(K.post.some(p=>p.typ==='d'&&p.wahl<0))return;const r=rng(hs(rid+':dil'));if(r()>.42)return;
  const f=KL[hoechste()].f,c=DIL.filter(d=>d.w(K)&&!K.dl.includes(d.id));if(!c.length){K.dl=[];return;}const d=c[Math.floor(r()*c.length)],m=d.mk(K,r,f);
  K.dl=K.dl.concat(d.id).slice(-4);post(K,'d',d.t,m.x,m.o,{id:d.id,v:m.v});}
/* ---------- Solo-Karriere: Saisons gegen KI-Teams, die sich weiterentwickeln ---------- */
function neueSaison(o){const K=kar(),r=rng(Date.now()),used={};K.drv.forEach(d=>used[d.n]=1);
  let ki=K.welt[o.cls];if(!ki||ki.length!==C.TEAMS-1){ki=kiTeams(o.cls,r,used);K.welt[o.cls]=ki;}
  const nr=K.saisons.length+1,L={code:'S'+mkCode(),solo:1,nr,name:'Saison '+nr+' · '+KL[o.cls].n,cls:o.cls,n:o.n,laps:o.laps,host:PID,ver:1,state:'offen',at:Date.now(),
    teams:[spec(o.cls)].concat(JSON.parse(JSON.stringify(ki))),res:[],kal:kalender(o.n,o.ka,r)};
  L.ziel=saisonZiel(L);
  fixNamen(L,0);ligaSpeichern(L);K.saison=L.code;post(K,'n','Saison '+nr+' beginnt',KL[o.cls].n+', '+o.n+' Rennen mit je '+o.laps+' Runden. Kalender: '+L.kal.map(trkOrt).join(', ')+'. Neun KI-Teams kämpfen mit.');
  post(K,'n','Ziel des Vorstands','Der Vorstand erwartet Platz '+L.ziel.pos+' oder besser in der Teamwertung. Dafür gibt es '+mio(L.ziel.bel)+' und '+L.ziel.lp+' Lizenzpunkte, wer es weit übertrifft, bekommt das Doppelte. Wer weit darunter bleibt, muss mit einer Kürzung rechnen.');saveK();return L;}
// Saisonziel des Vorstands: aus der Stärke deines Teams gegenüber den KI-Teams (Fahrer-Tempo, Motor, Aerodynamik)
function staerke(t){const d=t.drv||[],u=t.up||{};return d.reduce((s,x)=>s+(+x.t||50),0)/Math.max(1,d.length)+(u.mo|0)*2.5+(u.ae|0)*2;}
function saisonZiel(L){const K=kar(),sm=staerke(L.teams[0]),rang=1+L.teams.slice(1).filter(t=>staerke(t)>sm).length,vor=K.saisons.filter(x=>x.cls===L.cls).slice(-1)[0];
  // nach einer starken Saison in derselben Klasse erwartet der Vorstand mehr, in der ersten Saison höchstens Platz 5
  let pos=Math.min(9,rang+1);if(vor)pos=Math.min(pos,vor.pos+2);pos=Math.max(K.saisons.length?2:5,pos);const f=KL[L.cls]?KL[L.cls].f:1;
  return {pos,bel:Math.round((150+(10-pos)*25)*f/10)*10000,lp:6};}
function saisonWechsel(K,L){const key=L.code+':wechsel';if(K.done[key])return false;K.done[key]=1;const r=rng(hs(L.code+'w')),tb=tabelle(L),ti=L.teams.findIndex(t=>t.pid===PID),pos=tb.T.findIndex(t=>t.i===ti)+1;
  K.saisons.push({nr:L.nr||K.saisons.length+1,cls:L.cls,pos,m:tb.T[0].n,mf:tb.D[0]?tb.D[0].n:'',z:L.ziel?L.ziel.pos:0});
  if(L.ziel){const z=L.ziel;if(pos<=z.pos){const b=pos<=z.pos-3?z.bel*2:z.bel;K.geld+=b;K.lp+=z.lp;log(L.name+' · Saisonziel erreicht (Platz '+pos+')',b,z.lp,'');
      post(K,'n','Saisonziel erreicht','Der Vorstand wollte Platz '+z.pos+' oder besser, ihr seid '+pos+'. geworden. Prämie '+mio(b)+(b>z.bel?' (doppelt, weil weit übertroffen)':'')+' und '+z.lp+' Lizenzpunkte.');}
    else if(pos>=z.pos+4){const st=Math.round(z.bel/2);K.geld-=st;log(L.name+' · Saisonziel klar verfehlt (Platz '+pos+')',-st,0,'');post(K,'n','Saisonziel verfehlt','Der Vorstand wollte Platz '+z.pos+' oder besser, es wurde Platz '+pos+'. Er kürzt das Budget um '+mio(st)+'.');}
    else post(K,'n','Saisonziel knapp verfehlt','Der Vorstand wollte Platz '+z.pos+' oder besser, es wurde Platz '+pos+'. Keine Prämie, aber auch keine Kürzung.');}
  K.drv.forEach(d=>d.a++);K.aka.j.forEach(j=>j.a++);
  const used={},nw=[];L.teams.forEach(t=>t.drv.forEach(d=>used[d.n]=1));K.drv.forEach(d=>used[d.n]=1);
  K.welt[L.cls]=L.teams.filter(t=>!t.pid).map(t=>{const u0=Object.assign({mo:0,ae:0,bx:0},t.up),u=Object.assign({},u0);['mo','ae','bx'].forEach(k=>{if(u[k]<3&&r()<.4)u[k]++;});
    const up=['mo','ae','bx'].filter(k=>u[k]>u0[k]).map(k=>UPN[k][0]);if(up.length)nw.push(t.n+' rüstet auf ('+up.join(', ')+')');
    const drv=t.drv.map(d=>{const a=(d.a||27)+1;if(a>34&&r()<.5){const nd=neuFahrer(r,used,KL[L.cls].ki[0],KL[L.cls].ki[1],20+Math.floor(r()*4));nw.push(d.n+' beendet seine Karriere, '+t.n+' holt '+nd.n);return {n:nd.n,t:nd.t,k:nd.k,a:nd.a,l:60};}
      const dt=Math.round((r()-.4)*4)-(a>31?1:0);return {n:d.n,t:Math.max(25,Math.min(95,d.t+dt)),k:Math.max(25,Math.min(95,d.k+Math.round(r()*2))),a,l:60};});
    return Object.assign({},t,{up:u,drv});});
  K.saison=null;post(K,'n','Saison '+(L.nr||'')+' beendet','Platz '+pos+' in der Teamwertung. Meister: '+tb.T[0].n+(tb.D[0]?', Fahrer-Champion: '+tb.D[0].n:'')+'. Alle Fahrer sind ein Jahr älter.');
  if(nw.length)post(K,'w','Winterpause',nw.join('. ')+'.');return true;}
// eigene Änderungen (Fahrer, Upgrades, Farben) in die offene Liga übernehmen, solange kein Rennen läuft
function specSync(){if(!CUR||!CUR.teams)return;const i=CUR.teams.findIndex(t=>t.pid===PID);track();if(i<0||!istHost()||rennen())return;
  const sp=spec(CUR.cls);if(JSON.stringify(sp)===JSON.stringify(CUR.teams[i]))return;CUR.teams[i]=sp;fixNamen(CUR,i);CUR.ver++;ligaSpeichern(CUR);bc('liga',CUR);}
const rennen=()=>!!(C.R&&C.R.kar&&LIVE&&!C.R.done);
const istHost=()=>!!(CUR&&CUR.host===PID);

/* ---------- Verbindung (Supabase Realtime + WebRTC) ---------- */
const SBH='vrcofsvkwnauopitufbi.supabase.co',SBK='sb_publishable_zoC5b-PDcL0FT6MnL7FMNw_kNTcREWl',ICE=[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}];
const N={ws:null,ref:0,topic:'',code:'',hb:0,joined:false,P:{},myJ:0,err:''};
function raw(o){if(N.ws&&N.ws.readyState===1)N.ws.send(JSON.stringify(o));}
function send(ev,pl){raw({topic:N.topic,event:ev,payload:pl,ref:String(++N.ref)});}
function bc(e,pl){if(N.joined)send('broadcast',{type:'broadcast',event:e,payload:pl});}
function trennen(){const ws=N.ws;N.ws=null;N.joined=false;clearInterval(N.hb);Object.keys(N.P).forEach(gone);N.code='';if(ws)try{ws.close();}catch(e){}}
function verbinde(code){if(N.code===code&&N.ws)return;trennen();N.code=code;N.topic='realtime:gfl-tc-'+code;N.myJ=N.myJ||Date.now();N.err='';
  let ws;try{ws=new WebSocket('wss://'+SBH+'/realtime/v1/websocket?apikey='+encodeURIComponent(SBK)+'&vsn=1.0.0');}catch(e){N.err='Server nicht erreichbar';return;}
  N.ws=ws;
  ws.onopen=()=>{send('phx_join',{config:{broadcast:{self:false,ack:false},presence:{key:PID},private:false}});N.hb=setInterval(()=>raw({topic:'phoenix',event:'heartbeat',payload:{},ref:String(++N.ref)}),25000);};
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(x){return;}if(N.ws===ws)onMsg(m);};
  ws.onclose=()=>{if(N.ws!==ws)return;N.ws=null;N.joined=false;clearInterval(N.hb);N.err='Verbindung getrennt, verbinde neu …';ui();
    const c=N.code;N.code='';setTimeout(()=>{if(!N.ws&&CUR&&CUR.code===c)verbinde(c);},4000);};
  ws.onerror=()=>{N.err='Server nicht erreichbar';};}
function track(){if(!N.joined||!CUR)return;const K=kar();
  send('presence',{type:'presence',event:'track',payload:{n:K.tn.slice(0,24),j:N.myJ,v:CUR.ver|0,kl:Object.keys(K.autos),sp:CUR.cls?spec(CUR.cls):null}});}
function onMsg(m){if(m.topic!==N.topic)return;const pl=m.payload||{};
  if(m.event==='phx_reply'&&!N.joined){if(pl.status==='ok'){N.joined=true;N.err='';track();if(istHost())bc('liga',CUR);ui();}else N.err='Raum konnte nicht geöffnet werden';return;}
  if(m.event==='presence_state'){Object.keys(pl).forEach(k=>pres(k,pl[k].metas));ui();return;}
  if(m.event==='presence_diff'){const jn=pl.joins||{};Object.keys(pl.leaves||{}).forEach(k=>{if(!jn[k])gone(k);});Object.keys(jn).forEach(k=>pres(k,jn[k].metas));ui();return;}
  if(m.event==='broadcast')onBc(pl.event,pl.payload||{});}
function pres(k,metas){if(k===PID||!metas||!metas.length)return;const x=metas[metas.length-1],neu=!N.P[k],p=N.P[k]||(N.P[k]={id:k});
  p.n=String(x.n||'Team').slice(0,24);p.j=x.j||0;p.kl=x.kl||[];p.sp=x.sp||null;p.v=x.v|0;
  if(!istHost())return;
  if(neu||p.v<CUR.ver)bc('liga',CUR);
  mitglied(k,p);if(!p.pc)rtc(k,true);
  const R=C.R;if(rennen()&&R.net==='h'){const t=R.teams.find(t=>t.own===k);if(t){t.hum=1;if(neu)bc('start',LIVE.cfg);}}}
function gone(k){const p=N.P[k];if(!p)return;if(p.pc)try{p.pc.close();}catch(e){}delete N.P[k];
  const R=C.R;if(rennen()&&R.net==='h'){const t=R.teams.find(t=>t.own===k);if(t&&t.hum){t.hum=0;C.feed('<b>'+esc(t.n)+'</b>: Verbindung weg, die KI übernimmt das Team.','y');}}}
function mitglied(k,p){const L=CUR;if(!L||!L.teams||!p.sp||p.sp.pid!==k)return;const i=L.teams.findIndex(t=>t.pid===k);
  if(i>=0){if(rennen())return;const sp=Object.assign({},p.sp,{pid:k});if(JSON.stringify(sp)===JSON.stringify(L.teams[i]))return;L.teams[i]=sp;fixNamen(L,i);L.ver++;ligaSpeichern(L);bc('liga',L);ui();return;}
  if(L.state!=='offen'||rennen()||!p.kl.includes(L.cls))return;
  let j=-1;for(let q=L.teams.length-1;q>=0;q--)if(!L.teams[q].pid){j=q;break;}if(j<0)return;
  L.teams[j]=Object.assign({},p.sp,{pid:k});fixNamen(L,j);L.ver++;ligaSpeichern(L);bc('liga',L);ui();}
function adopt(L2){if(!L2||!CUR||L2.code!==CUR.code||!L2.teams)return;if(CUR.teams&&(L2.ver|0)<=(CUR.ver|0))return;
  CUR=L2;if(LIVE&&LIVE.L.code===L2.code)LIVE.L=L2;ligaSpeichern(L2);applyLiga(L2);track();ui();}
// WebRTC: der Gastgeber bietet jedem Mitspieler einen direkten Kanal an
function rtc(k,offer){const p=N.P[k];if(!p||!window.RTCPeerConnection)return;const pc=new RTCPeerConnection({iceServers:ICE});p.pc=pc;p.open=false;
  pc.onicecandidate=e=>{if(e.candidate)bc('sig',{to:k,fr:PID,c:e.candidate});};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed')p.open=false;};
  const use=ch=>{p.dc=ch;ch.onopen=()=>{p.open=true;ui();};ch.onclose=()=>{p.open=false;};ch.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch(x){return;}if(m.e==='p')applyP(m);else if(m.e==='s')applyS(m);};};
  if(offer){use(pc.createDataChannel('p',{ordered:false,maxRetransmits:0}));pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>bc('sig',{to:k,fr:PID,d:pc.localDescription})).catch(()=>{});}
  else pc.ondatachannel=e=>use(e.channel);}
function sig(s){if(s.to!==PID||!s.fr)return;const p=N.P[s.fr]||(N.P[s.fr]={id:s.fr,n:'…',kl:[],sp:null,v:0});
  if(s.d&&s.d.type==='offer'){if(p.pc)try{p.pc.close();}catch(e){}rtc(s.fr,false);const pc=p.pc;if(!pc)return;
    pc.setRemoteDescription(s.d).then(()=>pc.createAnswer()).then(a=>pc.setLocalDescription(a)).then(()=>{bc('sig',{to:s.fr,fr:PID,d:pc.localDescription});(p.qc||[]).forEach(c=>pc.addIceCandidate(c).catch(()=>{}));p.qc=[];}).catch(()=>{});}
  else if(s.d&&p.pc)p.pc.setRemoteDescription(s.d).then(()=>{(p.qc||[]).forEach(c=>p.pc.addIceCandidate(c).catch(()=>{}));p.qc=[];}).catch(()=>{});
  if(s.c){if(p.pc&&p.pc.remoteDescription)p.pc.addIceCandidate(s.c).catch(()=>{});else (p.qc=p.qc||[]).push(s.c);}}
function onBc(e,b){
  if(e==='sig')sig(b);
  else if(e==='liga')adopt(b);
  else if(e==='start'){if(!istHost()&&CUR&&b.rid&&b.rid.indexOf(CUR.code+'-')===0)startClient(b);}
  else if(e==='cmd'){if(istHost())fremdBefehl(b);}
  else if(e==='p')applyP(b);else if(e==='s')applyS(b);
  else if(e==='ev')fremdMeldung(b);
  else if(e==='qr'){const R=C.R;if(R&&R.net==='c'&&R.rid===b.r&&R.phase==='q')C.zumRennen(b.ids);}
  else if(e==='e')endeClient(b);}

/* ---------- Liga-Rennen ---------- */
// Kalender: die Strecken in der Reihenfolge der Formel-1-Saison (Auftakt Melbourne, Finale Abu Dhabi) oder zufällig gemischt.
// Bei weniger Rennen als Strecken wird ausgewählt. Alte Spielstände ohne Kalender fahren weiter reihum Melbourne, Spa, Monza.
const ALT3=['melbourne','spa','monza'].filter(id=>C.TRKS&&C.TRKS[id]),STRK=(C.KAL||ALT3).filter(id=>C.TRKS&&C.TRKS[id]);
function kalender(n,art,r){let ids=STRK.slice();const m=ids.length;if(!m)return [];
  if(art==='zufall'){for(let i=m-1;i>0;i--){const j=Math.floor(r()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}}
  else if(n<m){const mitte=ids.slice(1,-1);for(let i=mitte.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[mitte[i],mitte[j]]=[mitte[j],mitte[i]];}
    const wahl=new Set(mitte.slice(0,Math.max(0,n-2)));ids=ids.filter((id,i)=>i===0||(i===m-1&&n>1)||wahl.has(id));}
  return Array.from({length:n},(_,i)=>ids[i%ids.length]);}
const trkFor=(nr,L)=>{const k=L&&L.kal;if(k&&k.length){const id=k[(nr-1)%k.length];return C.TRKS&&C.TRKS[id]?id:(STRK[(nr-1)%Math.max(1,STRK.length)]||'melbourne');}return ALT3[(nr-1)%ALT3.length]||'melbourne';},trkOrt=id=>C.TRKS&&C.TRKS[id]?C.TRKS[id].ort:'Melbourne';
const LAV=STRK.reduce((s,id)=>s+((C.trkInfo&&C.trkInfo(id))||{len:5278}).len,0)/Math.max(1,STRK.length)/1000;
function starten(){const L=CUR;if(!L||!istHost()||L.state==='fertig'||rennen())return;
  const trk=trkFor(L.res.length+1,L);if(C.wechsle&&trk!==C.TRK.id){C.wechsle(trk,{a:'kar',m:MODUS,liga:L.solo?'':L.code,code:L.code,go:1});return;}
  const i=L.teams.findIndex(t=>t.pid===PID);if(i>=0){L.teams[i]=spec(L.cls);fixNamen(L,i);}
  const on=[PID].concat(Object.keys(N.P).filter(k=>L.teams.some(t=>t.pid===k)));
  if(L.state==='offen')L.state='laeuft';L.ver++;ligaSpeichern(L);
  const cfg={rid:L.code+'-'+(L.res.length+1)+'-'+Date.now().toString(36),seed:(Math.random()*4294967296)>>>0,laps:L.laps,cls:L.cls,teams:L.teams,on,nr:L.res.length+1,trk,wx:C.wetter(),q:L.qu===0?0:1};
  bc('liga',L);bc('start',cfg);los(cfg,'h');}
function los(cfg,net){LIVE={cfg,L:CUR};$('#md').classList.remove('on');C.newRace(Object.assign({},cfg,{me:PID,net}));
  C.speedUI();C.V.user=0;C.fit(true);if(net==='c')C.feed('Live beim Gastgeber. Tempo und Pause bestimmt der Gastgeber, deine Befehle gehen direkt an ihn.','g');}
function startClient(cfg){const R=C.R;if(R&&R.rid===cfg.rid)return;
  if(cfg.trk&&C.wechsle&&C.TRKS[cfg.trk]&&cfg.trk!==C.TRK.id){C.wechsle(cfg.trk,{a:'kar',m:'multi',liga:CUR&&CUR.code||'',cfg});return;}los(cfg,'c');}
function fremdBefehl(b){const R=C.R;if(!R||R.net!=='h'||b.r!==R.rid)return;const c=R.cars[parseInt(String(b.v),10)];
  if(!c||c.team.own!==b.fr||!['mode','bxc','box','auto'].includes(b.a))return;c.team.hum=1;C.cmd(b.a,b.v);}
function fremdMeldung(b){const R=C.R;if(!R||R.net!=='c'||b.r!==R.rid||!b.a)return;const a=b.a;
  if(a[0]==='f')C.feed(a[1],a[2],1);else if(a[0]==='n'&&R.cars[a[1]])C.note(R.cars[a[1]],a[2],a[3],a[4]);}
// Gastgeber: Zustand verschicken (Positionen schnell, Rest langsamer)
const r1=x=>Math.round(x*10)/10,r2=x=>Math.round(x*100)/100,r3=x=>Math.round(x*1000)/1000;
function packP(R){const a=[r3(R.t),R.speed,R.paused?1:0,R.go?1:0,R.lon,R.phase==='q'?1:0];for(const c of R.cars)a.push(r1(c.dist),r2(c.d),r3(c.hd),r1(c.v),Math.round(c.ac||0));
  const S_=R.sc;if(S_&&S_.P)a.push(r1(S_.dist),r2(S_.d),r3(S_.hd),r1(S_.v));return a;}
const QS=['box','out','fly','in'];
function packS(R){return {t:r3(R.t),goT:r3(R.goT),flag:R.flag,flagT:r3(R.flagT),fc:R.fc,fl:[R.fl.c?R.fl.c.id:-1,R.fl.t<1e8?r3(R.fl.t):0],vsc:R.vsc?1:0,vscId:R.vscId|0,gum:r3(R.gum||1),
  ph:R.phase||'r',qEnd:r3(R.qEnd||0),qFlag:R.qFlag?1:0,qDone:R.qDone?1:0,qres:R.qres||0,sc:R.sc?R.sc.st:'',scId:R.scId|0,trk:R.wx?R.wx.trk:0,
  c:R.cars.map(c=>[c.ld,c.fin,r2(c.ft||0),r1(c.rd||0),c.dnf||0,r2(c.dnfT||0),c.ps|0,r1(c.pt||0),c.boxReq?1:0,c.boxC||'',c.stops|0,c.ty.c,r3(c.ty.w),c.ty.age|0,r2(c.ty.cold||0),
    r2(c.dm.fw),r2(c.dm.rw),r2(c.dm.fd),c.dm.pn?1:0,c.mode,r3(c.last||0),c.best<1e8?r3(c.best):0,c.pen|0,c.spin?1:0,c.offT?1:0,c.blue?1:0,c.pi|0,Object.keys(c.used).join(''),r2(c.dr||0),c.auto?1:0,
    r2(c.en==null?1:c.en),c.em|0,Math.max(0,QS.indexOf(c.qs)),c.qBest<1e8?r3(c.qBest):0,c.qRuns|0,c.air?[r3(c.air.t0),r3(c.air.T),r2(c.air.vz),c.air.k,r2(c.air.rl)]:0,c.qFl|0,c.qOk?1:0])};}
let tP=0,tS=0,tPb=0,tSb=0,woT=0;
function hostFrame(){const R=C.R;if(!N.joined||!R.rid)return;const now=performance.now(),ks=Object.keys(N.P);if(!ks.length)return;
  const dcs=ks.map(k=>N.P[k]).filter(p=>p.open&&p.dc&&p.dc.readyState==='open').map(p=>p.dc),slow=dcs.length<ks.length;
  if(now-tP>100){tP=now;const a=packP(R);if(dcs.length){const m=JSON.stringify({e:'p',r:R.rid,a});dcs.forEach(d=>{try{d.send(m);}catch(e){}});}if(slow&&now-tPb>250){tPb=now;bc('p',{r:R.rid,a});}}
  if(now-tS>330){tS=now;const s=packS(R);s.r=R.rid;if(dcs.length){s.e='s';const m=JSON.stringify(s);dcs.forEach(d=>{try{d.send(m);}catch(e){}});}if(slow&&now-tSb>700){tSb=now;bc('s',s);}}}
function ev(a){const R=C.R;if(R&&R.net==='h'&&R.rid)bc('ev',{r:R.rid,a});}
function ende(){const R=C.R;if(!R||!LIVE||R.net!=='h')return;const L=LIVE.L,e=eintrag(R);
  if(!L.res.some(x=>x.rid===e.rid)){L.res.push(e);L.ver++;if(L.res.length>=L.n)L.state='fertig';ligaSpeichern(L);}
  bc('e',{r:R.rid,fin:R.final.map(c=>c.id),tt:R.final.map(c=>c.tt<1e8?r3(c.tt):0),pen:R.final.map(c=>c.pen|0)});bc('liga',L);applyLiga(L);}
// Mitspieler: Zustand übernehmen und weich nachführen
function applyP(m){const R=C.R;if(!R||R.net!=='c'||m.r!==R.rid||!m.a)return;const a=m.a;if(a[0]<(R._pt==null?-1:R._pt))return;R._pt=a[0];
  const now=performance.now();R._tt=a[0];R._ta=now;if(Math.abs(R.t-a[0])>3)R.t=a[0];
  if(R.speed!==a[1]||!!R.paused!==!!a[2]){R.speed=a[1];R.paused=a[2]?1:0;C.speedUI();}
  if((a[5]?'q':'r')!==(R.phase||'r'))return;   // Pakete aus dem Qualifying gehören nicht ins Rennen (und umgekehrt)
  if(!R.go&&a[3]){R.go=1;R.lon=-1;C.lightsUI(-1);}else if(!R.go&&a[4]!==R.lon){R.lon=a[4];C.lightsUI(a[4]);}
  const j0=6+R.cars.length*5;if(a.length>=j0+4&&R.sc){const S_=R.sc;S_._n={dist:a[j0],d:a[j0+1],hd:a[j0+2],v:a[j0+3],at:now};if(!S_.P){S_.dist=a[j0];S_.d=a[j0+1];S_.hd=a[j0+2];S_.v=a[j0+3];S_.P=C.pose(S_.dist,S_.d);}}
  else if(R.sc){R.sc.P=null;R.sc._n=null;}
  for(let i=0,j=6;i<R.cars.length;i++,j+=5){const c=R.cars[i];c._n={dist:a[j],d:a[j+1],hd:a[j+2],v:a[j+3],at:now};c.v=a[j+3];c.ac=a[j+4];
    if(!c._ok){c._ok=1;c.dist=a[j];c.d=a[j+1];c.hd=a[j+2];}}}
function applyS(s){const R=C.R;if(!R||R.net!=='c'||s.r!==R.rid||!s.c)return;
  if((s.ph||'r')!==(R.phase||'r')){if(R.phase==='q'&&s.ph==='r'&&s.qres)C.zumRennen(s.qres);return;}   // Startaufstellung verpasst: nachholen
  if(s.t<(R._st||0))return;R._st=s.t;
  if(s.sc){if(!R.sc)R.sc={st:s.sc,P:null};R.sc.st=s.sc;R.scId=s.scId|0;}else R.sc=null;if(s.trk&&R.wx)R.wx.trk=s.trk;
  if(R.phase==='q'){R.qEnd=s.qEnd;R.qFlag=s.qFlag;if(s.qDone&&!R.qDone){R.qDone=1;R.qres=s.qres;R.ord=s.qres.map(id=>R.cars[id]).filter(Boolean);const p=R.ord[0];
    if(p&&s.c[p.id]&&s.c[p.id][33])C.flBanner(p,s.c[p.id][33],'Pole Position');const RR=R;setTimeout(()=>{if(C.R===RR&&RR.phase==='q')C.qErgebnis();},1400);}}
  R.goT=s.goT;R.flag=s.flag;R.flagT=s.flagT;R.fc=s.fc;R.vsc=s.vsc?1:0;R.vscId=s.vscId|0;if(s.gum)R.gum=s.gum;
  s.c.forEach((x,i)=>{const c=R.cars[i];if(!c)return;c.ld=x[0];c.fin=x[1];c.ft=x[2];c.rd=x[3];c.dnf=x[4]||'';c.dnfT=x[5];c.ps=x[6];c.pt=x[7];c.boxReq=x[8];c.boxC=x[9]||null;c.stops=x[10];
    c.ty.c=x[11];c.ty.w=x[12];c.ty.age=x[13];c.ty.cold=x[14];c.dm.fw=x[15];c.dm.rw=x[16];c.dm.fd=x[17];c.dm.pn=x[18];c.mode=x[19];c.last=x[20];c.best=x[21]||1e9;c.pen=x[22];
    c.spin=x[23]?{}:null;c.offT=x[24];c.blue=x[25];c.pi=x[26];c.used={};String(x[27]||'').split('').forEach(k=>c.used[k]=1);c.dr=x[28]||0;c.auto=!!x[29];
    if(x.length>30){c.en=x[30];c.em=x[31];c.qs=QS[x[32]]||'box';c.qBest=x[33]||1e9;c.qRuns=x[34];c.qFl=x[36];c.qOk=x[37];
      if(x[35]){if(!c.air||c.air.t0!==x[35][0])c.air={t0:x[35][0],T:x[35][1],vz:x[35][2],k:x[35][3],rl:x[35][4]};}else if(c.air){c.air=null;c.z=0;c.pitch=0;c.roll=0;}}});
  const fc=s.fl[0]>=0?R.cars[s.fl[0]]:null;if(fc&&(R.fl.c!==fc||Math.abs(R.fl.t-s.fl[1])>1e-4)){R.fl={t:s.fl[1],c:fc};if(fc.ld>=2)C.flBanner(fc,s.fl[1]);}}
function clientFrame(fdt){const R=C.R,now=performance.now(),sp=R.paused?0:R.speed,k=x=>Math.min(1,fdt*x);
  if(R._tt!=null){const want=R._tt+(now-R._ta)/1000*sp;R.t+=(want-R.t)*k(4);}
  for(const c of R.cars){const n=c._n;if(!n)continue;const pred=n.dist+n.v*(now-n.at)/1000*sp;c.dist+=c.v*fdt*sp;const e=pred-c.dist;
    if(Math.abs(e)>40)c.dist=pred;else c.dist+=e*k(5);c.d+=(n.d-c.d)*k(8);c.hd+=C.adiff(n.hd,c.hd)*k(10);
    c.s=C.sMod(c.dist);c.i=C.idx(c.s);c.P=C.pose(c.dist,c.d);if(c.air)C.luftLage(c,R.t-c.air.t0);
    const key=c.dist>=0?Math.floor(c.dist/(C.LEN/C.NS)):-1;if(key>c.key){c.key=key;c.kt=R.t;c.mt[key&255]=[key,R.t];}}
  const S_=R.sc;if(S_&&S_._n){const n=S_._n,pred=n.dist+n.v*(now-n.at)/1000*sp;S_.dist+=(S_.v||n.v)*fdt*sp;const e=pred-S_.dist;if(Math.abs(e)>40)S_.dist=pred;else S_.dist+=e*k(5);
    S_.v=n.v;S_.d+=(n.d-S_.d)*k(8);S_.hd+=C.adiff(n.hd,S_.hd)*k(10);S_.P=C.pose(S_.dist,S_.d);}
  woT+=fdt;if(woT>.25){woT=0;C.watchOrder();
    if(!R.done&&!R._still&&now-(R._ta||R._t0||(R._t0=now))>15000){R._still=1;C.feed('Vom Gastgeber kommt nichts mehr an. Über „Menü“ geht es zurück zur Liga.','y',1);}}}
function endeClient(b){const R=C.R;if(!R||R.net!=='c'||b.r!==R.rid||R.done)return;R.final=b.fin.map(id=>R.cars[id]).filter(Boolean);
  R.final.forEach((c,i)=>{c.tt=b.tt[i]||1e9;c.pen=b.pen[i]|0;});R.done=1;const RR=R;setTimeout(()=>{if(C.R===RR)C.showResults();},1600);}
// Gastgeber: vom Qualifying in die Startaufstellung, alle Mitspieler ziehen mit
function qRennen(){const R=C.R;if(!R||R.phase!=='q'||R.net==='c')return;const ids=R.qres||C.rank().map(c=>c.id);if(R.net==='h'&&R.rid)bc('qr',{r:R.rid,ids});C.zumRennen(ids);}
function befehl(a,v){const R=C.R;if(R&&R.net==='c'&&R.rid)bc('cmd',{fr:PID,r:R.rid,a,v});}

/* ---------- Oberfläche ---------- */
const S={tab:'ueb',nl:{cls:'GT4',n:5,laps:5,name:''},sn:{cls:'GT4',n:8,laps:5},msg:''};
const chip=(k,v,on,t,sm,dis)=>'<button class="chip'+(on?' on':'')+(dis?' off':'')+'"'+(dis?' disabled':'')+' data-k="'+k+'" data-v="'+v+'">'+t+(sm?'<small>'+sm+'</small>':'')+'</button>';
const FARB=['#0d0f14','#f2f2f2','#e10600','#ffd400','#27f4d2','#1e41ff','#52e252','#a855f7','#f97316','#ff87bc','#9aa0a6'];
const datum=t=>{const d=new Date(t);return d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'})+' '+d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});};
const launeT=l=>l>=80?'begeistert':l>=65?'zufrieden':l>=45?'neutral':l>=30?'unzufrieden':'frustriert';
function phase(d){return d.a<=d.g-3?'entwickelt sich':d.a<=d.g?'kurz vor dem Höhepunkt':d.a<=d.g+2?'auf dem Höhepunkt':'lässt langsam nach';}
function kopf(t,sub){const K=kar(),nx=naechste();
  return '<div class="md-h"><img src="../logo.png" alt=""><div><b>'+t+'</b><span>'+sub+'</span></div><div class="kh"><span>Budget<b class="kgeld"><i class="coin" title="GFL-Gulden: Spielgeld">₲</i>'+mio(K.geld).replace(/ ₲$/,'')+'</b><small>Spielgeld</small></span><span>Lizenz<b>'+KL[hoechste()].n+'</b><small>'+K.lp+' LP'+(nx?' · '+KL[nx].n+' ab '+KL[nx].lp:'')+'</small></span></div></div>';}
function tabs(){const K=kar(),nu=K.post.filter(p=>p.neu||(p.typ==='d'&&p.wahl<0)).length;
  const T=MODUS==='solo'?[['ueb','Übersicht'],['saison','Saison'],['team','Team & Auto'],['fahrer','Fahrer'],['aka','Akademie'],['inv','Investoren'],['post','Posteingang']]:[['ueb','Übersicht'],['ligen','Ligen'],['team','Team & Auto'],['fahrer','Fahrer'],['aka','Akademie'],['inv','Investoren'],['post','Posteingang']];
  return '<div class="ktabs">'+T.map(([k,n])=>'<button class="chip'+(S.tab===k?' on':'')+'" data-k="tab" data-v="'+k+'">'+n+(k==='post'&&nu?' <i class="kbad">'+nu+'</i>':'')+'</button>').join('')+'</div>';}
function fuss(extra){const R=C.R,lauf=R&&!R.done;return '<div class="md-f"><p>'+(S.msg?'<b>'+esc(S.msg)+'</b>':MODUS==='solo'?'Solo-Karriere: Dein Spielstand liegt in diesem Browser.':'Mehrspieler-Karriere: Ligen mit Freunden laufen über einen Code, ohne Anmeldung.')+'</p>'+
  (extra||'')+'<button class="btn big" data-k="hm">Hauptmenü</button>'+(lauf?'<button class="btn big on" data-k="zu">Zurück zum Rennen</button>':'')+'</div>';}
function zeig(h){const m=$('#md');m.innerHTML=h;m.classList.add('on');S.msg='';}
function balken(v,mx,col){return '<div class="kbar"><i style="width:'+Math.max(0,Math.min(100,v/mx*100))+'%;'+(col?'background:'+col:'')+'"></i></div>';}
function ansicht(){if(S.tab==='liga'){if(CUR&&!CUR.solo)return ligaAnsicht();S.tab='ligen';}const K=kar();let b='',mb='';
  if(MODUS==='solo'&&S.tab==='ligen')S.tab='saison';if(MODUS!=='solo'&&S.tab==='saison')S.tab='ligen';
  if(S.tab==='ueb'){const nx=naechste(),k=nx&&KL[nx];
    b='<section><h4>Klassen-Leiter</h4><div class="kleiter">'+LEITER.map(([k])=>{const own=K.autos[k],c=KL[k],ok=!own&&K.lp>=c.lp;
        return ok&&K.geld>=c.preis?'<button class="chip kauf" data-k="kauf" data-v="'+k+'">'+c.n+'<small>kaufen · '+mio(c.preis)+'</small></button>':
          '<span class="chip'+(own?' on':'')+(ok?' bereit':'')+'">'+c.n+'<small>'+(own?'freigeschaltet':ok?'Lizenz da · '+mio(c.preis):c.lp+' LP · '+mio(c.preis))+'</small></span>';}).join('<span class="kpf">›</span>')+'</div>'+
      (k?'<h4>Lizenz für '+k.n+'</h4>'+balken(K.lp,k.lp)+'<p class="hint">'+K.lp+' von '+k.lp+' Lizenzpunkten. Punkte gibt es für jede Zielankunft (Sieg 10, P2 8 …), ein Ausfall kostet 2.'+
        (K.lp>=k.lp?' <b>Lizenz erreicht.</b> '+(K.geld>=k.preis?'<button class="btn sm on" data-k="kauf" data-v="'+nx+'">'+k.n+'-Auto kaufen · '+mio(k.preis)+'</button>':'Für das Auto fehlen noch '+mio(k.preis-K.geld)+'.'):'')+'</p>':'<p class="hint">Alle Klassen freigeschaltet.</p>')+
      '<h4>Bilanz</h4><table class="res"><tr><td>Rennen</td><td>'+K.st.r+'</td></tr><tr><td>Siege</td><td>'+K.st.s+'</td></tr><tr><td>Podien</td><td>'+K.st.p+'</td></tr><tr><td>Meistertitel</td><td>'+K.st.ti+'</td></tr>'+(MODUS==='solo'?'<tr><td>Saisons</td><td>'+K.saisons.length+'</td></tr>':'')+'</table>'+
      (K.ziele.length?'<h4>Laufende Vereinbarungen</h4><div class="klog">'+K.ziele.map(z=>'<div><span>'+esc(z.txt)+' (noch '+Math.max(0,z.bis-K.st.r)+' Rennen)</span><b class="pos">+'+mio(z.bel)+'</b></div>').join('')+'</div>':'')+'</section>'+
      '<section>'+streckenBilanz(K)+'<h4>Letzte Buchungen</h4><div class="klog">'+(K.log.length?K.log.slice(0,14).map(l=>'<div><span>'+esc(l.t)+'</span><b class="'+(l.g<0?'neg':'pos')+'">'+(l.g>=0?'+':'')+mio(l.g)+(l.lp?' · '+(l.lp>0?'+':'')+l.lp+' LP':'')+'</b></div>').join(''):'<p class="hint">Noch keine Rennen gefahren.</p>')+'</div></section>'+
      '<section><h4>So funktioniert es</h4><p class="hint">Du startest in GT4 mit '+mio(600000)+' und zwei Nachwuchsfahrern. '+(MODUS==='solo'?'Unter <b>Saison</b> fährst du eine Meisterschaft gegen neun KI-Teams. Die KI-Teams rüsten über den Winter auf, ihre Fahrer werden älter oder hören auf. ':'Unter <b>Ligen</b> fährst du eine Saison in einer Klasse mit Freunden: Einer legt die Liga an und schickt den Code, die anderen treten bei. Freie Plätze fahren KI-Teams. ')+
      'Pro Rennen gibt es Startgeld und Preisgeld je Platz, dafür kosten Betrieb, Gehälter und Ausfälle Geld. Mit dem Geld kaufst du Upgrades, bessere Fahrer und eine <b>Nachwuchs-Akademie</b>. '+
      'Fahrer entwickeln sich bis zu ihrem Höhepunkt und lassen danach nach, ihre <b>Laune</b> hängt an Ergebnissen und deinen Entscheidungen im <b>Posteingang</b>. '+
      'Mit genug <b>Lizenzpunkten</b> kaufst du das Auto der nächsten Klasse und steigst auf, von GT4 über Formel 4, GT3, Formel 3, LMP3, Formel 2 und LMP2 bis zu Formel 1 und Hypercar. Je höher die Klasse, desto mehr Preisgeld, aber auch höhere Kosten. '+
      'Erfolge locken <b>Investoren</b> an: Sie geben sofort Kapital und bekommen dafür eine Zeit lang einen Anteil am Preisgeld. Bezahlt wird mit <b>₲ (GFL-Gulden)</b>, reinem Spielgeld.</p>'+
      '<h4>Spielstand</h4><p class="hint">Liegt nur in diesem Browser. <button class="lnk" data-k="reset">Karriere neu beginnen</button></p></section>';}
  else if(S.tab==='team'){const own=Object.keys(K.autos);
    b='<section><button class="btn big on" data-k="garage" style="width:100%;margin-bottom:6px">Auto in der Garage gestalten (3D)</button><p class="hint">In der Garage drehst du dein Auto und stellst Farben, Design, Lack und Felgen ein. Gilt für alle Spielmodi.</p><h4>Teamname</h4><input class="inp" data-k="tn" maxlength="24" value="'+esc(K.tn)+'">'+
      '<h4>Teamfarbe</h4><div class="chips">'+C.PAL.map(c=>'<button class="sw'+(c===K.col?' on':'')+'" style="background:'+c+'" data-k="col" data-v="'+c+'"></button>').join('')+'</div>'+
      '<h4>Zweitfarbe</h4><div class="chips">'+FARB.map(c=>'<button class="sw'+(c===K.c2?' on':'')+'" style="background:'+c+'" data-k="c2" data-v="'+c+'"></button>').join('')+'</div>'+
      '<h4>Design</h4><div class="chips">'+C.MUSTER.map((n,i)=>chip('mu',i,(K.mu|0)===i,n)).join('')+'</div>'+
      '<h4>Akzentlinie</h4><div class="chips">'+chip('ak',0,!K.ak,'Aus')+FARB.map(c=>'<button class="sw'+(K.ak&&c===K.c3?' on':'')+'" style="background:'+c+'" data-k="c3" data-v="'+c+'"></button>').join('')+'</div></section>'+
      '<section>'+own.map(cls=>{const a=K.autos[cls],up=a.up,f=KL[cls].f;
        return '<h4>'+KL[cls].n+'-Auto</h4>'+(C.FZG&&C.FZG[cls]&&C.FZG[cls].length>1?'<div class="chips">'+C.FZG[cls].map((d,i)=>chip('fz',cls+':'+i,((K.fz||{})[cls]|0)===i,d.n,d.z)).join('')+'</div>'+C.statsHTML(cls,(K.fz||{})[cls]|0):'')+
          ['mo','ae','bx'].map(u=>{const l=up[u]|0,p=l<3?UPK[l]*f:0;return '<div class="kup"><div><b>'+UPN[u][0]+'</b> <span class="pips">'+[0,1,2].map(q=>'<i class="'+(q<l?'on':'')+'"></i>').join('')+'</span><br><small>'+(l?UPE[u](l):UPN[u][1])+'</small></div>'+
            (l<3?'<button class="btn sm'+(K.geld>=p?' on':'')+'" data-k="up" data-v="'+cls+':'+u+'"'+(K.geld>=p?'':' disabled')+'>Stufe '+(l+1)+' · '+mio(p)+'</button>':'<span class="hint">Maximum</span>')+'</div>';}).join('');}).join('')+
      '<p class="hint">Upgrades gelten nur für das Auto dieser Klasse. Nach einem Aufstieg fängst du mit dem neuen Auto wieder bei null an.</p></section>';}
  else if(S.tab==='fahrer'){const hc=hoechste(),W=SCOUT[K.aka.st|0];markt();
    const sp=(v,u)=>W?Math.max(1,v-Math.round(W*(u||0)))+'–'+Math.min(99,v-Math.round(W*(u||0))+W):String(v);
    b='<section><h4>Deine Fahrer</h4>'+K.drv.map((d,i)=>'<div class="kdrv"><div class="krow"><input class="inp" data-k="dn" data-v="'+i+'" maxlength="22" value="'+esc(d.n)+'"><button class="btn sm" data-k="dz" data-v="'+i+'" title="Zufälliger Name">Zufall</button></div>'+
        '<div class="kval"><span>Tempo <b>'+d.t+'</b></span>'+balken(d.t,100)+'<span>Konstanz <b>'+d.k+'</b></span>'+balken(d.k,100,'#27f4d2')+'<span>Laune <b>'+launeT(d.l)+'</b></span>'+balken(d.l,100,d.l>=60?'#34c759':d.l>=35?'#ffcc00':'#ff3b30')+'</div>'+
        '<small class="hint">'+d.a+' Jahre · '+phase(d)+' · Potenzial '+NOTE[noteI(d.p)]+' · '+(d.xp|0)+' Rennen · Gehalt '+mio(Math.round(gehalt(d,hc)*(d.gb||1)))+' je Rennen</small>'+
        '<div class="chips kfok"><span class="hint">Trainingsfokus</span>'+[['b','Ausgewogen'],['t','Tempo'],['k','Konstanz']].map(([f,n])=>chip('fok',i+':'+f,(d.f||'b')===f,n)).join('')+'</div></div>').join('')+
      '<p class="hint">Tempo macht schneller, Konstanz bedeutet weniger Fehler und Dreher. Junge Fahrer wachsen bis zu ihrem Potenzial, der Fokus beschleunigt einen Wert auf Kosten des anderen. Nach dem Höhepunkt lässt das Tempo nach, die Erfahrung bleibt. Gute Laune bringt etwas Tempo und weniger Fehler.</p></section>'+
      '<section><h4>Fahrermarkt</h4><table class="res"><tr><th>Fahrer</th><th>Tempo</th><th>Konst.</th><th>Ablöse</th><th></th></tr>'+K.markt.l.map((d,i)=>'<tr><td>'+esc(d.n)+'<br><small class="hint">'+(d.a?d.a+' J. · Potenzial '+prognose(d.p||70,d.u,PROG[K.aka.st|0])+' · ':'')+'Gehalt '+mio(gehalt(d,hc))+'</small></td><td>'+sp(d.t,d.u)+'</td><td>'+sp(d.k,-(d.u||0))+'</td><td>'+mio(d.ab)+'</td><td>'+
        [0,1].map(s=>'<button class="btn sm" data-k="hire" data-v="'+i+':'+s+'"'+(K.geld>=d.ab?'':' disabled')+' title="Ersetzt '+esc(K.drv[s].n)+'">Cockpit '+(s+1)+'</button>').join(' ')+'</td></tr>').join('')+'</table>'+
      '<p class="hint">Neue Angebote nach jedem Rennen. Wer ersetzt wird, verlässt das Team. '+(W?'Fremde Fahrer kennst du nur ungefähr: Die Spanne wird mit einer besseren Akademie (Scouting) enger.':'Dein Scouting kennt die Werte genau.')+'</p></section>';}
  else if(S.tab==='aka'){const A=K.aka,st=A.st|0,pl=AKA_PL[st];akaMarkt(K);
    b='<section><h4>Nachwuchs-Akademie</h4><p class="kbig">'+(st?'Stufe '+st+' · '+A.j.length+' von '+pl+' Plätzen':'Noch keine Akademie')+'</p>'+
      (st<3?'<button class="btn on" data-k="akaup"'+(K.geld>=AKA_PREIS[st+1]?'':' disabled')+'>'+(st?'Ausbauen auf Stufe '+(st+1):'Akademie gründen')+' · '+mio(AKA_PREIS[st+1])+'</button>':'')+
      '<p class="hint">Talente zwischen 14 und 18 fahren im Nachwuchs-Cup und werden mit jedem Rennen besser. Wie gut sie einmal werden, zeigt nur eine Prognose. Höhere Stufen bringen mehr Plätze und genauere Prognosen, auch für den Fahrermarkt. Laufende Kosten: '+mio(AKA_LAUF[Math.max(1,st)])+' je Rennen plus '+mio(JUN)+' je Junior.</p>'+
      (A.j.length?A.j.map((j,i)=>'<div class="kdrv"><div class="krow"><b>'+esc(j.n)+'</b><span class="hint">'+j.a+' Jahre · Prognose '+prognose(j.p,j.u,PROG[st])+'</span></div><div class="kval"><span>Tempo <b>'+j.t+'</b></span>'+balken(j.t,100)+'<span>Konstanz <b>'+j.k+'</b></span>'+balken(j.k,100,'#27f4d2')+'</div>'+
        '<small class="hint">Nachwuchs-Cup: '+(j.res&&j.res.length?j.res.map(p=>'P'+p).join(' · '):'noch kein Rennen')+'</small><div class="krow">'+[0,1].map(s=>'<button class="btn sm" data-k="jhoch" data-v="'+i+':'+s+'" title="Ersetzt '+esc(K.drv[s].n)+'">Befördern: Cockpit '+(s+1)+'</button>').join('')+'<button class="btn sm" data-k="jweg" data-v="'+i+'">Entlassen</button></div></div>').join(''):(st?'<p class="hint">Noch keine Junioren. Nimm rechts ein Talent auf.</p>':''))+'</section>'+
      '<section><h4>Talente</h4>'+(st?'<table class="res"><tr><th>Talent</th><th>Tempo</th><th>Konst.</th><th>Prognose</th><th></th></tr>'+A.m.l.map((j,i)=>'<tr><td>'+esc(j.n)+'<br><small class="hint">'+j.a+' Jahre · Ablöse '+mio(j.ab)+'</small></td><td>'+j.t+'</td><td>'+j.k+'</td><td>'+prognose(j.p,j.u,PROG[st])+'</td><td><button class="btn sm on" data-k="jauf" data-v="'+i+'"'+(A.j.length<pl&&K.geld>=j.ab?'':' disabled')+'>Aufnehmen</button></td></tr>').join('')+'</table><p class="hint">Neue Talente alle drei Rennen. Die Prognose ist eine Schätzung: Mancher Rohdiamant wird nichts, mancher Spätzünder ein Star.</p>':'<p class="hint">Gründe zuerst eine Akademie.</p>')+'</section>';}
  else if(S.tab==='inv'){mb=' k1';const akt=K.inv||[];
    b='<section><h4>Investoren</h4><p class="hint">Investoren musst du dir verdienen: Jeder steigt erst ein, wenn dein Team ein bestimmtes Ziel erreicht hat. Er zahlt sofort Kapital und bekommt dafür einen Anteil an Start- und Preisgeld, bis seine Laufzeit abgelaufen ist. Höchstens '+INVMAX+' Investoren gleichzeitig.</p><div class="kinv">'+
      INV.map(I=>{const v=akt.find(x=>x.id===I.id),frei=K.invOk.includes(I.id)||I.w(K),fertig=(K.invFertig||[]).includes(I.id);
        const st=v?'<b class="pos">Dabei · noch '+v.rest+' Rennen</b>':fertig?'<b>Vereinbarung erfüllt</b>':!frei?'<b class="neg">Noch nicht verdient</b>':akt.length>=INVMAX?'<b>Erst wenn ein Platz frei ist</b>':'<button class="btn sm on" data-k="inv" data-v="'+I.id+'">Zusagen · +'+mio(I.geld)+'</button>';
        return '<div class="kinv-k'+(v?' an':'')+(!frei?' zu':'')+'"><div class="kinv-h"><b>'+esc(I.n)+'</b><span>'+mio(I.geld)+'</span></div><p>'+esc(I.t)+'</p>'+
          '<div class="kinv-d"><span>Anteil<b>'+Math.round(I.ant*100)+' %</b></span><span>Laufzeit<b>'+I.dauer+' Rennen</b></span><span>Bedingung<b>'+esc(I.b)+'</b></span></div>'+st+'</div>';}).join('')+'</div></section>';}
  else if(S.tab==='post'){mb=' k1';const P=K.post;
    b='<section class="kpost">'+(P.length?P.map(p=>'<div class="kp '+p.typ+(p.typ==='d'&&p.wahl<0?' offen':'')+(p.neu?' neu':'')+'"><div class="kp-h"><b>'+esc(p.t)+'</b><small>'+({n:'Nachricht',w:'Fahrerlager',j:'Nachwuchs',d:'Entscheidung'}[p.typ]||'')+' · '+datum(p.at)+'</small></div><p>'+esc(p.x)+'</p>'+
      (p.o?(p.wahl<0?'<div class="krow">'+p.o.map((o,i)=>'<button class="btn sm'+(i?'':' on')+'" data-k="dil" data-v="'+p.id+':'+i+'">'+esc(o)+'</button>').join('')+'</div>':'<p class="hint">Entschieden: <b>'+esc(p.o[p.wahl])+'</b>. '+esc(p.erg)+'</p>'):'')+'</div>').join(''):'<p class="hint">Noch keine Nachrichten. Nach jedem Rennen kommen hier Berichte, Gerüchte aus dem Fahrerlager und Entscheidungen an.</p>')+'</section>';
    P.forEach(p=>p.neu=0);saveK();}
  else if(S.tab==='saison')b=saisonAnsicht();
  else if(S.tab==='ligen'){const own=Object.keys(K.autos),nl=S.nl;if(!own.includes(nl.cls))nl.cls='GT4';
    const L=K.ligen.map(ligaLaden).filter(Boolean);
    b='<section><h4>Deine Ligen</h4>'+(L.length?'<table class="res">'+L.map(l=>'<tr><td><b>'+esc(l.name)+'</b><br><small class="hint">'+(l.cls?KL[l.cls].n+' · ':'')+'Code '+l.code+' · '+(l.host===PID?'Gastgeber':'Mitglied')+'</small></td><td>'+
        (l.teams?(l.state==='fertig'?'beendet':'Rennen '+Math.min(l.n,l.res.length+1)+'/'+l.n):'…')+'</td><td><button class="btn sm on" data-k="lo" data-v="'+l.code+'">Öffnen</button> <button class="btn sm" data-k="ldel" data-v="'+l.code+'" title="Aus deiner Liste entfernen">✕</button></td></tr>').join('')+'</table>':'<p class="hint">Noch keine Liga. Lege eine an oder tritt mit einem Code bei.</p>')+
      '<h4>Liga beitreten</h4><div class="krow"><input class="inp" id="kcode" maxlength="6" placeholder="Code, z. B. K7QX2" style="text-transform:uppercase"><button class="btn on" data-k="join">Beitreten</button></div>'+
      '<p class="hint">Beitreten geht bis zum ersten Rennen. Du brauchst das Auto der Liga-Klasse.</p></section>'+
      '<section><h4>Neue Liga</h4><input class="inp" id="kname" maxlength="28" placeholder="Name" value="'+esc(nl.name||K.tn+' Cup')+'">'+
      '<h4>Klasse</h4><div class="chips">'+Object.keys(KL).map(k=>chip('nlc',k,nl.cls===k,KL[k].n,own.includes(k)?'':'nicht freigeschaltet',!own.includes(k))).join('')+'</div>'+
      '<h4>Rennen</h4><div class="chips">'+[3,5,8,10].map(n=>chip('nln',n,nl.n===n,n)).join('')+'</div>'+
      '<h4>Runden je Rennen</h4><div class="chips">'+[3,5,8,12].map(n=>chip('nll',n,nl.laps===n,n,'≈ '+Math.round(n*LAV)+' km')).join('')+'</div>'+
      '<p class="hint">10 Teams mit je 2 Autos. Freie Plätze fahren KI-Teams. Bis zu 9 Freunde können vor dem ersten Rennen beitreten und ersetzen KI-Teams.</p>'+
      '<button class="btn big on" data-k="nlgo">Liga anlegen</button></section>';}
  zeig('<div class="md-in">'+kopf((MODUS==='solo'?'Solo-Karriere':'Mehrspieler-Karriere')+' · '+esc(K.tn),'GFL Teamchef · '+C.TRK.ort)+tabs()+'<div class="md-b'+mb+'">'+b+'</div>'+fuss()+'</div>');}
function markt(){const K=kar();if(K.markt&&K.markt.r===K.st.r&&K.markt.v===2)return;const hc=hoechste(),[a,b]=KL[hc].ki,r=rng(hs(PID+':'+K.st.r)),u={};K.drv.forEach(d=>u[d.n]=1);
  K.markt={v:2,r:K.st.r,l:[0,1,2,3,4].map(i=>{const t=Math.min(95,Math.round(a-4+r()*(b-a+12))),k=Math.min(95,Math.round(a-4+r()*(b-a+12))),avg=(t+k)/2,age=Math.round(20+r()*13);
    return {n:zname(r,u),t,k,a:age,g:Math.round(25+r()*7),p:Math.min(97,Math.max(t,k)+Math.round((age<26?6:1)+r()*(age<26?16:6))),u:r()*2-1,ab:Math.max(5000,Math.round(Math.pow(Math.max(0,avg-38),2)*300*KL[hc].f/1000)*1000)};})};saveK();}
// Bilanz je Strecke (Kalender-Reihenfolge): Rennen, Siege, Podien, bestes Ergebnis, schnellste Runde in der höchsten Klasse
const rz=t=>{const m=Math.floor(t/60),s=t-m*60;return m+':'+(s<10?'0':'')+s.toFixed(3).replace('.',',');};
function streckenBilanz(K){const ids=STRK.filter(id=>K.trk[id]&&K.trk[id].r);if(!ids.length)return '';
  return '<h4>Deine Strecken</h4><table class="res kstr"><tr><th>Strecke</th><th>Rennen</th><th>Siege</th><th>Podien</th><th>Bestes</th><th>Schnellste Runde</th></tr>'+ids.map(id=>{const T=K.trk[id],kl=Object.keys(T.bl||{}).sort((a,b)=>(KL[b]?KL[b].f:0)-(KL[a]?KL[a].f:0))[0];
    return '<tr><td>'+esc(trkOrt(id))+'</td><td>'+T.r+'</td><td>'+T.s+'</td><td>'+T.p+'</td><td>'+(T.b<99?'P'+T.b:'–')+'</td><td>'+(kl?rz(T.bl[kl])+' <small class="hint">'+esc(KL[kl]?KL[kl].n:kl)+'</small>':'–')+'</td></tr>';}).join('')+'</table>';}
function saisonAnsicht(){const K=kar(),L=K.saison?ligaLaden(K.saison):null;
  if(!L){const own=Object.keys(K.autos),sn=S.sn;if(!own.includes(sn.cls))sn.cls=hoechste();
    return '<section><h4>Neue Saison</h4>'+(K.saisons.length?'':'<p class="hint">Deine erste Saison. Neun KI-Teams warten. Ihre Fahrer und Autos bleiben von Saison zu Saison erhalten und entwickeln sich weiter.</p>')+
      '<h4>Klasse</h4><div class="chips">'+Object.keys(KL).map(k=>chip('snc',k,sn.cls===k,KL[k].n,own.includes(k)?'':'nicht freigeschaltet',!own.includes(k))).join('')+'</div>'+
      '<h4>Rennen</h4><div class="chips">'+[4,6,8,10,12].map(n=>chip('snn',n,sn.n===n,n,n===STRK.length?'alle Strecken':'')).join('')+'</div>'+
      '<h4>Kalender</h4><div class="chips">'+chip('ska','echt',sn.ka!=='zufall','Wie die Formel 1','Auftakt Melbourne, Finale Abu Dhabi')+chip('ska','zufall',sn.ka==='zufall','Zufällig','bunt gemischt')+'</div>'+
      '<h4>Runden je Rennen</h4><div class="chips">'+[3,5,8,12].map(n=>chip('snl',n,sn.laps===n,n,'≈ '+Math.round(n*LAV)+' km')).join('')+'</div>'+
      '<button class="btn big on" data-k="sgo">Saison '+(K.saisons.length+1)+' starten</button></section>'+
      '<section><h4>Bisherige Saisons</h4>'+(K.saisons.length?'<table class="res"><tr><th>Saison</th><th>Klasse</th><th>Platz</th><th>Meister</th></tr>'+K.saisons.slice().reverse().map(s=>'<tr><td>'+s.nr+'</td><td>'+KL[s.cls].n+'</td><td>'+s.pos+(s.z?'<br><small class="hint">Ziel '+s.z+(s.pos<=s.z?', erreicht':', verfehlt')+'</small>':'')+'</td><td>'+esc(s.m)+'<br><small class="hint">'+esc(s.mf)+'</small></td></tr>').join('')+'</table>':'<p class="hint">Noch keine.</p>')+'</section>';}
  CUR=L;const tb=tabelle(L),nr=Math.min(L.n,L.res.length+1),lauf=rennen();
  const tw='<h4>Teamwertung</h4><table class="res">'+tb.T.map((t,i)=>'<tr class="'+(t.pid===PID?'me':'')+'"><td class="p">'+(i+1)+'</td><td><span class="bar" style="display:inline-block;width:4px;height:14px;background:'+t.col+';margin-right:7px;vertical-align:-2px"></span>'+esc(t.n)+'</td><td>'+t.p+'</td></tr>').join('')+'</table>';
  const dw='<h4>Fahrerwertung</h4>'+(tb.D.length?'<table class="res">'+tb.D.slice(0,20).map((d,i)=>'<tr class="'+(L.teams[d.ti]&&L.teams[d.ti].pid===PID?'me':'')+'"><td class="p">'+(i+1)+'</td><td>'+esc(d.n)+'<br><small class="hint">'+esc(L.teams[d.ti]?L.teams[d.ti].n:'')+'</small></td><td>'+d.p+'</td></tr>').join('')+'</table>':'<p class="hint">Noch kein Rennen gefahren.</p>');
  const ti=L.teams.findIndex(t=>t.pid===PID),svg=id=>C.trkSvg?C.trkSvg(id,'tsvg mini'):'';
  const rr='<h4>Kalender</h4><div class="klog kkal">'+Array.from({length:L.n},(_,i)=>{const r=L.res[i],w=r&&r.c[0],id=(r&&r.trk)||trkFor(i+1,L),me=r?r.c.filter(x=>x[0]===ti&&!x[6]).sort((a,b)=>a[3]-b[3])[0]:null;
    return '<div class="'+(i===L.res.length?'nx':'')+'">'+svg(id)+'<span>'+(i+1)+' · '+esc(trkOrt(id))+(C.TRKS[id]?' <small class="hint">'+C.TRKS[id].land+'</small>':'')+'</span><b>'+(w?esc(w[2])+(me?' <small class="hint">· du P'+me[3]+'</small>':''):i===L.res.length&&lauf?'läuft':'—')+'</b></div>';}).join('')+'</div>';
  const nid=trkFor(nr,L),NI=(C.trkInfo&&C.trkInfo(nid))||{},z=L.ziel,pz=ti>=0?tb.T.findIndex(t=>t.i===ti)+1:0;
  const vor=L.state==='fertig'?'':'<div class="knext">'+(C.trkSvg?C.trkSvg(nid,'tsvg'):'')+'<div><small class="hint">Rennen '+nr+' von '+L.n+'</small><b>'+esc(C.TRKS[nid]?C.TRKS[nid].name:trkOrt(nid))+'</b><small class="hint">'+esc(trkOrt(nid))+' · '+(NI.len?C.kmT(NI.len)+' · '+L.laps+' Runden ≈ '+Math.round(NI.len*L.laps/1000)+' km · '+NI.txt:L.laps+' Runden')+'</small></div></div>';
  const zl=z?'<p class="kziel">Ziel des Vorstands: <b>Platz '+z.pos+' oder besser</b> in der Teamwertung'+(L.res.length?' · jetzt Platz '+pz:'')+' · Prämie '+mio(z.bel)+' und '+z.lp+' LP</p>':'';
  const akt=lauf?'<p class="hint">Rennen '+nr+' läuft.</p>':'<button class="btn big on" data-k="start">Rennen '+nr+' von '+L.n+' starten</button>';
  const gegner='<h4>Gegner</h4><table class="res">'+L.teams.filter(t=>!t.pid).map(t=>'<tr><td><span class="bar" style="display:inline-block;width:4px;height:14px;background:'+t.col+';margin-right:7px;vertical-align:-2px"></span><b>'+esc(t.n)+'</b><br><small class="hint">'+t.drv.map(d=>esc(d.n)).join(', ')+'</small></td><td><small class="hint">'+['mo','ae','bx'].map(k=>UPN[k][0]+' '+(t.up?t.up[k]|0:0)).join('<br>')+'</small></td></tr>').join('')+'</table>';
  return '<section><p class="kbig">'+esc(L.name)+'</p>'+zl+vor+'<div class="kakt">'+akt+'</div>'+rr+gegner+'</section><section>'+tw+'</section><section>'+dw+'</section>';}
function ligaAnsicht(){const L=CUR,K=kar();
  if(!L.teams)return zeig('<div class="md-in">'+kopf('Liga '+L.code,'Verbinde …')+'<div class="md-b k1"><section><p class="hint">'+(N.err?esc(N.err):N.joined?'Warte auf den Gastgeber dieser Liga. Er muss das Spiel gerade geöffnet haben.':'Verbinde mit dem Server …')+'</p></section></div>'+fuss('<button class="btn big" data-k="tab" data-v="ligen">Zurück</button>')+'</div>');
  const tb=tabelle(L),on=k=>k===PID||!!N.P[k],mi=L.teams.findIndex(t=>t.pid===PID),lauf=rennen(),nr=Math.min(L.n,L.res.length+1),hostOn=on(L.host);
  let warum='';if(mi<0)warum=L.state!=='offen'?'Diese Liga läuft schon. Neue Teams können nur vor dem ersten Rennen beitreten.':!K.autos[L.cls]?'Für diese Liga brauchst du ein '+KL[L.cls].n+'-Auto.':L.teams.every(t=>t.pid)?'Die Liga ist voll.':'Warte, bis der Gastgeber online ist, dann wirst du eingetragen.';
  const teams='<h4>Teams</h4><table class="res">'+L.teams.map(t=>'<tr><td><span class="kdot'+(t.pid&&on(t.pid)?' on':'')+'"></span><span class="bar" style="display:inline-block;width:4px;height:14px;background:'+t.col+';margin-right:7px;vertical-align:-2px"></span><b>'+esc(t.n)+'</b>'+
    (t.pid===PID?' <small class="hint">(du)</small>':'')+'<br><small class="hint">'+(t.pid?(t.pid===L.host?'Gastgeber':'Mitspieler')+(t.pid&&!on(t.pid)?' · offline, KI fährt':''):'KI-Team')+' · '+t.drv.map(d=>esc(d.n)).join(', ')+'</small></td></tr>').join('')+'</table>';
  const tw='<h4>Teamwertung</h4><table class="res">'+tb.T.map((t,i)=>'<tr class="'+(t.pid===PID?'me':'')+'"><td class="p">'+(i+1)+'</td><td><span class="bar" style="display:inline-block;width:4px;height:14px;background:'+t.col+';margin-right:7px;vertical-align:-2px"></span>'+esc(t.n)+'</td><td>'+t.p+'</td></tr>').join('')+'</table>';
  const dw='<h4>Fahrerwertung</h4>'+(tb.D.length?'<table class="res">'+tb.D.slice(0,14).map((d,i)=>'<tr class="'+(L.teams[d.ti]&&L.teams[d.ti].pid===PID?'me':'')+'"><td class="p">'+(i+1)+'</td><td>'+esc(d.n)+'<br><small class="hint">'+esc(L.teams[d.ti]?L.teams[d.ti].n:'')+'</small></td><td>'+d.p+'</td></tr>').join('')+'</table>':'<p class="hint">Noch kein Rennen gefahren.</p>');
  const rr='<h4>Rennen</h4><div class="klog">'+Array.from({length:L.n},(_,i)=>{const r=L.res[i],w=r&&r.c[0];return '<div><span>Rennen '+(i+1)+' · '+L.laps+' Runden</span><b>'+(w?esc(w[2]):i===L.res.length&&lauf?'läuft':'—')+'</b></div>';}).join('')+'</div>';
  let akt='';
  if(L.state==='fertig'){const m=tb.T[0];akt='<p class="kbig">Saison beendet. Meister: <b>'+esc(m.n)+'</b></p>';}
  else if(lauf)akt='<p class="hint">Rennen '+nr+' läuft.</p>';
  else if(istHost())akt='<button class="btn big on" data-k="start">Rennen '+nr+' starten</button><p class="hint">'+(L.teams.filter(t=>t.pid&&t.pid!==PID&&!on(t.pid)).length?'Wer offline ist, wird von der KI gefahren und bekommt das Ergebnis beim nächsten Öffnen gebucht. ':'')+'Tempo und Pause steuerst du für alle.</p>';
  else akt='<p class="hint">'+(hostOn?'Der Gastgeber startet das nächste Rennen.':'Der Gastgeber ist offline. Rennen startet nur er.')+'</p>'+(!hostOn&&N.joined&&mi>=0?'<button class="btn" data-k="uebern">Gastgeber übernehmen</button>':'');
  const link=location.origin+location.pathname+'?liga='+L.code;
  zeig('<div class="md-in">'+kopf(esc(L.name),KL[L.cls].n+' · '+L.n+' Rennen · '+L.laps+' Runden · Melbourne, Spa, Monza')+
    '<div class="md-b"><section><h4>Code für Freunde</h4><div class="kcode">'+L.code+'</div><div class="krow"><button class="btn sm" data-k="kopie" data-v="'+esc(link)+'">Link kopieren</button><span class="hint">'+(N.joined?'verbunden':esc(N.err||'verbinde …'))+'</span></div>'+
    (warum?'<p class="hint"><b>'+esc(warum)+'</b></p>':'')+'<div class="kakt">'+akt+'</div>'+teams+'</section><section>'+tw+dw+'</section><section>'+rr+'</section></div>'+
    fuss('<button class="btn big" data-k="tab" data-v="ligen">Zur Karriere</button>')+'</div>');}
function ergebnis(){const R=C.R,o=R.final,ldr=o[0],L=LIVE?LIVE.L:CUR,ti=R.teams.findIndex(t=>t.me);
  const rows=o.map((c,i)=>'<tr class="'+(c.me?'me':'')+'"><td class="p">'+(i+1)+'</td><td><span class="bar" style="display:inline-block;width:4px;height:15px;background:'+c.team.col+';margin-right:8px;vertical-align:-2px"></span><b>'+esc(c.name)+'</b></td><td>'+esc(c.team.n)+'</td><td>'+
    (c.dnf?'Ausfall':i===0?C.fmtC(c.tt||0):(ldr.ld-c.ld>0?'+'+(ldr.ld-c.ld)+' Rd.':'+'+kz(((c.tt||0)-(ldr.tt||0)).toFixed(1))+' s'))+(c.pen?' <small>(+'+c.pen+' s)</small>':'')+'</td><td class="'+(R.fl.c===c?'fl':'')+'">'+C.fmt(c.best)+'</td><td>'+(!c.dnf&&i<10?C.PTS[i]:'')+'</td></tr>').join('');
  let ab='';if(ti>=0){const a=abrechnung(eintrag(R),ti,R.ser,kar());ab='<h4>Abrechnung</h4><div class="klog">'+a.z.map(z=>'<div><span>'+esc(z[0])+'</span><b class="'+(z[1]<0?'neg':'pos')+'">'+(z[1]>=0?'+':'')+eur(z[1])+'</b></div>').join('')+
    '<div><span><b>Summe</b></span><b class="'+(a.sum<0?'neg':'pos')+'">'+(a.sum>=0?'+':'')+eur(a.sum)+'</b></div><div><span>Lizenzpunkte</span><b>'+(a.lp>=0?'+':'')+a.lp+' LP</b></div></div><p class="hint">Neuer Kontostand: '+mio(kar().geld)+'</p>';}
  zeig('<div class="md-in">'+kopf('Ergebnis · Rennen '+((LIVE&&LIVE.cfg.nr)||'')+(L?' · '+esc(L.name):''),KL[R.ser]?KL[R.ser].n+' · '+R.L+' Runden · '+C.TRK.ort:'')+
    '<div class="md-b k2"><section><table class="res"><tr><th>Pos</th><th>Fahrer</th><th>Team</th><th>Zeit / Abstand</th><th>Beste Runde</th><th>Punkte</th></tr>'+rows+'</table></section><section>'+ab+'</section></div>'+
    '<div class="md-f"><p>Schnellste Runde: '+(R.fl.c?esc(R.fl.c.name)+' · '+C.fmt(R.fl.t):'—')+'</p><button class="btn big" data-k="zu">Auslaufrunde ansehen</button>'+(L?(L.solo?'<button class="btn big on" data-k="tab" data-v="saison">Zur Saison</button>':'<button class="btn big on" data-k="lo" data-v="'+L.code+'">Zur Liga</button>'):'')+'</div></div>');}
function open(m){if(m)setModus(m);const R=C.R,K=kar();if(R&&!R.done&&!R.net)R.paused=1;C.speedUI();
  if(R&&R.kar&&LIVE&&CUR&&LIVE.L.code===CUR.code)S.tab=CUR.solo?'saison':'liga';else if(m==='solo'&&!K.saison&&!K.saisons.length)S.tab='saison';ansicht();}
function ui(){if(S.tab!=='liga'||!$('#md').classList.contains('on')||!CUR)return;const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='SELECT'))return;
  if($('#md .kcode')||$('#md .md-b.k1'))ligaAnsicht();}
function oeffneLiga(code){code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);if(code.length<4){S.msg='Bitte einen Code mit 4 bis 6 Zeichen eingeben.';return ansicht();}
  const L=ligaLaden(code);if(L&&L.solo){CUR=L;applyLiga(L);S.tab='saison';return ansicht();}
  CUR=L||{code,ver:-1};if(CUR.teams)applyLiga(CUR);S.tab='liga';verbinde(code);ansicht();}

/* ---------- Eingaben ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b||b.disabled)return;const k=b.dataset.k,v=b.dataset.v,K=kar();
  if(k==='tab'){S.tab=v;return ansicht();}
  if(k==='hm'){return C.hauptmenu(MODUS==='solo'?'solo':'start');}
  if(k==='garage'){return C.garage('kar');}
  if(k==='zu'){$('#md').classList.remove('on');const R=C.R;if(R&&!R.net)R.paused=0;return C.speedUI();}
  if(k==='col'){K.col=v;}else if(k==='c2'){K.c2=v;}else if(k==='c3'){K.c3=v;K.ak=1;}else if(k==='ak'){K.ak=0;}else if(k==='mu'){K.mu=+v;}
  else if(k==='fz'){const [c,i]=v.split(':');(K.fz=K.fz||{})[c]=+i;}
  else if(k==='up'){const [c,u]=v.split(':'),a=K.autos[c];if(!a)return;const l=a.up[u]|0,p=UPK[l]*KL[c].f;if(l>=3||K.geld<p)return;K.geld-=p;a.up[u]=l+1;log(KL[c].n+': '+UPN[u][0]+' Stufe '+(l+1),-p,0,'');}
  else if(k==='inv'){const I=INV.find(i=>i.id===v);if(!I||(K.inv||[]).some(x=>x.id===v)||(K.invFertig||[]).includes(v)||(K.inv||[]).length>=INVMAX||!(K.invOk.includes(v)||I.w(K)))return;
    K.inv.push({id:v,rest:I.dauer});(K.invFertig=K.invFertig||[]).push(v);K.geld+=I.geld;log('Investor '+I.n+' steigt ein',I.geld,0,'');S.msg=I.n+' ist eingestiegen: +'+mio(I.geld)+'.';}
  else if(k==='kauf'){const c=KL[v];if(!c||K.autos[v]||K.lp<c.lp||K.geld<c.preis)return;K.geld-=c.preis;K.autos[v]={up:{mo:0,ae:0,bx:0}};log(c.n+'-Auto gekauft',-c.preis,0,'');S.msg='Aufgestiegen: Du kannst jetzt '+c.n+'-Ligen anlegen und beitreten.';}
  else if(k==='dz'){const u={};K.drv.forEach(d=>u[d.n]=1);K.drv[+v].n=zname(rng(Date.now()),u);}
  else if(k==='hire'){const [i,s]=v.split(':').map(Number),d=K.markt&&K.markt.l[i];if(!d||K.geld<d.ab)return;K.geld-=d.ab;log('Fahrer '+d.n+' verpflichtet',-d.ab,0,'');
    const alt=K.drv[s];K.drv[s]=normD({n:d.n,t:d.t,k:d.k,xp:0,a:d.a,g:d.g,l:70,f:'b',p:d.p},rng(hs(d.n)));K.markt.l.splice(i,1);post(K,'n','Neuer Fahrer',d.n+' kommt ins Team. '+alt.n+' muss gehen.');}
  else if(k==='reset'){if(!confirm('Karriere wirklich neu beginnen? Budget, Fahrer, Autos und Upgrades gehen verloren.'))return;KARS[MODUS]=neuKar();saveK();S.tab='ueb';return ansicht();}
  else if(k==='fok'){const [i,f]=v.split(':');if(K.drv[+i]&&'btk'.includes(f))K.drv[+i].f=f;}
  else if(k==='dil'){const [id,i]=v.split(':'),p=K.post.find(x=>x.id===id);if(!p||p.wahl>=0||!p.d)return;const d=DIL.find(x=>x.id===p.d.id);if(!d||!d.fx[+i])return;p.wahl=+i;p.erg=d.fx[+i](K,p.d.v)||'';}
  else if(k==='akaup'){const st=K.aka.st|0,p=AKA_PREIS[st+1];if(st>=3||K.geld<p)return;K.geld-=p;K.aka.st=st+1;K.aka.m=null;log('Akademie Stufe '+(st+1),-p,0,'');post(K,'n','Akademie Stufe '+(st+1),st?'Die Akademie wächst: '+AKA_PL[st+1]+' Plätze und genauere Prognosen.':'Deine Nachwuchs-Akademie ist gegründet. Nimm die ersten Talente auf.');}
  else if(k==='jauf'){const A=K.aka,j=A.m&&A.m.l[+v];if(!j||A.j.length>=AKA_PL[A.st|0]||K.geld<j.ab)return;K.geld-=j.ab;log('Junior '+j.n+' aufgenommen',-j.ab,0,'');A.j.push(Object.assign({},j));A.m.l.splice(+v,1);}
  else if(k==='jweg'){const j=K.aka.j[+v];if(!j||!confirm(j.n+' aus der Akademie entlassen?'))return;K.aka.j.splice(+v,1);}
  else if(k==='jhoch'){const [i,s]=v.split(':').map(Number),j=K.aka.j[i];if(!j||!K.drv[s])return;if(!confirm(j.n+' ins Renncockpit befördern? '+K.drv[s].n+' verlässt dafür das Team.'))return;
    const alt=K.drv[s];K.drv[s]={n:j.n,t:j.t,k:j.k,xp:0,a:j.a,g:Math.round(24+Math.random()*7),l:80,f:'b',p:j.p};K.aka.j.splice(i,1);post(K,'n','Beförderung',j.n+' steigt aus der Akademie ins Renncockpit auf. '+alt.n+' verlässt das Team.');}
  else if(k==='snc'){S.sn.cls=v;return ansicht();}else if(k==='snn'){S.sn.n=+v;return ansicht();}else if(k==='snl'){S.sn.laps=+v;return ansicht();}else if(k==='ska'){S.sn.ka=v;return ansicht();}
  else if(k==='sgo'){if(K.saison)return;neueSaison({cls:S.sn.cls,n:S.sn.n,laps:S.sn.laps,ka:S.sn.ka||'echt'});S.tab='saison';return ansicht();}
  else if(k==='nlc'){S.nl.cls=v;return ansicht();}else if(k==='nln'){S.nl.n=+v;return ansicht();}else if(k==='nll'){S.nl.laps=+v;return ansicht();}
  else if(k==='nlgo'){const nm=($('#kname').value||'').trim()||K.tn+' Cup';S.nl.name='';const L=neueLiga({name:nm.slice(0,28),cls:S.nl.cls,n:S.nl.n,laps:S.nl.laps});return oeffneLiga(L.code);}
  else if(k==='join')return oeffneLiga($('#kcode').value);
  else if(k==='lo')return oeffneLiga(v);
  else if(k==='ldel'){if(!confirm('Liga '+v+' aus deiner Liste entfernen?'))return;K.ligen=K.ligen.filter(c=>c!==v);ls('gfl-tc-liga-'+v,null);if(CUR&&CUR.code===v){trennen();CUR=null;}}
  else if(k==='start')return starten();
  else if(k==='uebern'){if(!CUR||!CUR.teams)return;CUR.host=PID;CUR.ver++;ligaSpeichern(CUR);bc('liga',CUR);Object.keys(N.P).forEach(q=>{if(!N.P[q].pc)rtc(q,true);});return ansicht();}
  else if(k==='kopie'){try{navigator.clipboard.writeText(v);S.msg='Link kopiert.';}catch(x){S.msg=v;}return ansicht();}
  else return;
  saveK();specSync();ansicht();});
document.addEventListener('change',e=>{const b=e.target;if(!b.dataset||!b.dataset.k)return;const K=kar();
  if(b.dataset.k==='tn'){K.tn=b.value.trim().slice(0,24)||'GFL Racing';}
  else if(b.dataset.k==='dn'){const n=b.value.trim().slice(0,22),i=+b.dataset.v;if(n&&!K.drv.some((d,j)=>j!==i&&d.n===n))K.drv[i].n=n;}
  else return;saveK();specSync();});

window.TCK={open,look,qRennen,meins:c=>!!(c&&c.team&&c.team.own===PID),_t:{ap:applyP,as:applyS,bc:onBc,pP:packP,pS:packS},aussehen:()=>{const K=kar();return {tn:K.tn,col:K.col,c2:K.c2,c3:K.c3,mu:K.mu,ak:K.ak,mv:K.mv,gl:K.gl,fe:K.fe,fz:K.fz,kl:hoechste()};},frame:fdt=>{const R=C.R;if(!R)return;if(R.net==='c')clientFrame(fdt);else hostFrame();},ev,ende,ergebnis,cmd:befehl,get modus(){return MODUS;}};
// Einladungslink ?liga=CODE
// erst nach dem Startmenü öffnen, sonst überdeckt es die Liga
// nach einem Streckenwechsel dort weitermachen, wo man war (Karriere öffnen, Rennen starten oder beim Gastgeber einsteigen)
const WT=C.WEITER;if(WT&&WT.a==='kar'){let n=0;const t=setInterval(()=>{if(!$('#md .md-in')&&++n<40)return;clearInterval(t);setModus(WT.m);
  if(!WT.liga){open(WT.m);if(WT.code)oeffneLiga(WT.code);}
  if(WT.go)setTimeout(()=>{if(CUR&&CUR.code===WT.code)starten();},WT.liga?2500:400);
  if(WT.cfg)setTimeout(()=>{if(CUR&&WT.cfg.rid&&WT.cfg.rid.indexOf(CUR.code+'-')===0)startClient(WT.cfg);},1800);},150);}
if(Q.get('liga')){let n=0;const t=setInterval(()=>{if($('#md .md-in')||++n>40){clearInterval(t);setModus('multi');oeffneLiga(Q.get('liga'));}},150);}
})();
