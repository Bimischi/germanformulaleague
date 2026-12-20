/* GFL Website (Design „Pitwall“). Lädt die Liga-Daten live aus daten.json, bewertung.json, marktwerte.json,
   geruechte.json und zeitungen.json. Das Stewards-Büro (stewards.html) schreibt diese Dateien, die Seite zeigt sie sofort. */
(()=>{'use strict';
const D=document,$=(s,r=D)=>r.querySelector(s),$$=(s,r=D)=>[...r.querySelectorAll(s)];
const ST=/[?&]static/.test(location.search);if(ST)D.documentElement.classList.add('st');
const IMG=new URL('site/img/',location.href).href;
const PIC={aus_a:1,aus_b:1,aus_c:1,aus_d:1,aus_e:1,chn_a:1,chn_b:1,chn_c:1,chn_d:1,mia_a:1,mia_b:1,mia_c:1,mia_d:1,esp_a:1,esp_b:1,esp_c:1,esp_d:1,esp_e:1,esp_f:1,esp_g:1,esp_h:1,can_a:1,can_b:1,can_c:1,can_e:1,can_f:1,can_g:1,can_h:1,can_i:1,can_j:1,can_k:1};
/* Bilder mit vielen Teams und Blickwinkeln, nicht nur der Mercedes von hinten */
const POOL={aus:['aus_d','aus_e'],chn:['chn_b','chn_c','chn_d','chn_a'],mia:['mia_b','mia_c','mia_d','mia_a'],esp:['esp_g','esp_e','esp_f','esp_c','esp_d','esp_h'],can:['can_f','can_i','can_g','can_k','can_h','can_j','can_e']};
const ALLP=['can_f','chn_b','esp_g','mia_b','can_i','aus_d','esp_d','chn_c','esp_e','mia_c','can_g','esp_f','chn_d','can_k','aus_e','mia_d','chn_a','esp_c','can_j','mia_a','esp_h','can_h','can_e'];
const px=k=>IMG+(PIC[k]?k:'chn_b')+'.jpg';
const BI=k=>new URL('bereich-img/'+k+'.webp',location.href).href;
/* Standard-Startzeit der Saison nach Wochentag (daten.json Saison "startzeiten": {sa,so}, z. B. Saison 2: Sa 19:00, So 14:00); leer = 20:00 */
const kStd=(s,iso)=>{const z=s&&s.startzeiten,d=z&&iso&&new Date(iso+'T12:00:00');if(!d||isNaN(d))return'';const g=d.getDay();return(g===6?z.sa:g===0?z.so:'')||''};

/* ---------- Helfer ---------- */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fN=(n,d=0)=>Number(n||0).toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});
const fP=n=>{n=Math.round((+n||0)*10)/10;return String(n).replace('.',',')};
const eur=n=>fN(Math.round(n))+' €';
const mio=n=>Math.abs(n)>=1e6?fN(n/1e6,2)+' Mio. €':eur(n);
const WD=['So','Mo','Di','Mi','Do','Fr','Sa'],WDL=['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const p2=n=>String(n).padStart(2,'0');
const dd=d=>WD[d.getDay()]+' '+p2(d.getDate())+'.'+p2(d.getMonth()+1)+'.';
const dlong=d=>WDL[d.getDay()]+', '+d.getDate()+'. '+MON[d.getMonth()];
const hh=d=>p2(d.getHours())+':'+p2(d.getMinutes());
const same=(a,b)=>a.toDateString()===b.toDateString();
const dayWord=d=>{const n=new Date(),t=new Date(n);t.setDate(n.getDate()+1);return same(d,n)?'Heute':same(d,t)?'Morgen':WDL[d.getDay()]};
const deDate=iso=>{const p=String(iso||'').split('-');return p.length===3?p[2]+'.'+p[1]+'.'+p[0]:iso};
const isoToday=()=>{const d=new Date();return d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())};
const hash=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h};
const IC={home:'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',trophy:'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6',
cal:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',helmet:'M3 15a9 9 0 0 1 18-2v4H7a4 4 0 0 1-4-2zM12 10h9M8 17v3h8v-3',news:'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 13h7M7 16h4',
wallet:'M3 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 7l11-4 2 4M15 13h5',chip:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 3v4M12 17v4M3 12h4M17 12h4',
search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',arrow:'M5 12h14M13 6l6 6-6 6',back:'M19 12H5M11 6l-6 6 6 6',close:'M6 6l12 12M18 6L6 18',grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
flag:'M5 21V4M5 4h12l-2 4 2 4H5',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',bolt:'M13 3L5 14h6l-1 7 8-11h-6z',star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
edit:'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',check:'M5 12.5l4.5 4.5L19 7',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',grip:'M8 7h8M8 12h8M8 17h8',plus:'M12 5v14M5 12h14',down:'M12 4v13M6 12l6 6 6-6',cart:'M3 4h2l2.5 11h11L21 7H7M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM3 4h2',lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
sun:'M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',cloud:'M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.2 4.5 4.5 0 0 0 7 18z',drop:'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
chart:'M4 20V11M10 20V5M16 20v-6M21 20H3',shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',play:'M7 4l13 8-13 8z',heart:'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',chat:'M4 5h16v11H9l-5 4z',
live:'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4.2 4.2a11 11 0 0 0 0 15.6M19.8 4.2a11 11 0 0 1 0 15.6',ext:'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',moon:'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
map:'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 20a5 5 0 0 0-4-5',
gauge:'M4 18a9 9 0 1 1 16 0M12 13l4-5M12 13a1 1 0 1 0 0 .01',coins:'M8 8c0-1.7 2.7-3 6-3s6 1.3 6 3-2.7 3-6 3-6-1.3-6-3zM8 8v4c0 1.7 2.7 3 6 3s6-1.3 6-3V8M4 12c0-1.7 2.7-3 6-3M4 12v4c0 1.7 2.7 3 6 3 1.3 0 2.5-.2 3.5-.6',
book:'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6M20 4v14h-6',route:'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 15V9a4 4 0 0 1 4-4h2M18 9v6a4 4 0 0 1-4 4h-2',up:'M12 20V7M6 12l6-6 6 6',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.01'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]||IC.grid}"/></svg>`;
/* Ligadaten laden; Anfragen, die index.html schon gestartet hat (GFLPRE), werden einmal übernommen */
const J=u=>{const k=u.replace(/\.json$/,''),P=window.GFLPRE,I=window.GFLI18N;let p;if(P&&P[k]){p=P[k];delete P[k]}else p=fetch(u,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});return I?p.then(x=>I.data(k,x)):p};

/* ---------- Daten aufbereiten (gleiche Rechnung wie das Stewards-Büro) ---------- */
const RES_O={'':0,DNF:1,DSQ:2,DNS:3};
function sortRaces(a){return a.map((r,i)=>({r,i})).sort((x,y)=>{const p=x.r.date||'9999',q=y.r.date||'9999';return p<q?-1:p>q?1:x.i-y.i}).map(o=>o.r)}
function calc(s){
 const done=r=>!!(r&&r.results&&r.results.length),sDone=r=>!!(r&&r.sprint&&r.sprint.results&&r.sprint.results.length),counted=r=>done(r)||sDone(r);
 const resOf=(r,d)=>(r.results||[]).find(x=>x.d===d)||null,spRes=(r,d)=>((r.sprint&&r.sprint.results)||[]).find(x=>x.d===d)||null;
 const spP=s.sprintPoints&&s.sprintPoints.length?s.sprintPoints:s.points.map(p=>Math.ceil(p/2));
 const rPts=(r,d)=>{const x=resOf(r,d);if(!x)return 0;let p=0;const m=r.full?2:1;
  if(!x.s&&x.p)p+=(+s.points[x.p-1]||0);if(r.fl===d&&+s.flPoint&&!x.s&&x.p&&(!s.flTop10||x.p<=10))p+=+s.flPoint;
  if(r.pole===d&&+s.polePoint&&x.s!=='DNS')p+=+s.polePoint;if(r.clean===d&&+s.cleanPoint&&x.s!=='DNS')p+=+s.cleanPoint;
  if(r.ot===d&&+s.otPoint&&x.s!=='DNS')p+=+s.otPoint;if(r.dotd===d&&+s.dotdPoint&&x.s!=='DNS')p+=+s.dotdPoint;if(x.a&&+s.attendPoint&&x.s!=='DNS')p+=+s.attendPoint;return p*m};
 const sPts=(r,d)=>{const x=spRes(r,d);if(!x)return 0;let p=0;if(!x.s&&x.p)p+=+spP[x.p-1]||0;if(x.a!==false&&x.s!=='DNS'&&+s.attendPoint)p+=+s.attendPoint;return p};
 const races=sortRaces(s.races).filter(counted),ids=[],seen={};
 s.drivers.forEach(d=>{if(d.active!==false&&!seen[d.id]){seen[d.id]=1;ids.push(d.id)}});
 races.forEach(r=>(r.results||[]).concat((r.sprint&&r.sprint.results)||[]).forEach(x=>{if(!seen[x.d]){seen[x.d]=1;ids.push(x.d)}}));
 const dn=id=>{const d=s.drivers.find(x=>x.id===id);return d?d.name:'Unbekannt'};
 const cmp=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return b[i]-a[i];return 0};
 const rows=ids.map(id=>{let total=0,starts=0;const cnt=Array(40).fill(0),per=[];
  races.forEach(r=>{const p=rPts(r,id)+sPts(r,id);total+=p;const x=resOf(r,id);if(x&&x.s!=='DNS')starts++;if(x&&!x.s&&x.p)cnt[x.p-1]++;if(resOf(r,id)||spRes(r,id))per.push({r:r.id,p})});
  return{id,total,cnt,starts,per}});
 rows.sort((a,b)=>b.total-a.total||cmp(a.cnt,b.cnt)||dn(a.id).localeCompare(dn(b.id)));
 rows.forEach((r,i)=>{r.pos=(i>0&&rows[i-1].total===r.total&&cmp(rows[i-1].cnt,r.cnt)===0)?rows[i-1].pos:i+1});
 const ext={};
 rows.forEach(row=>{const id=row.id,e={dnf:0,dns:0,fin:0,sumP:0,q:[],dotd:0,ot:0,clean:0,pl:0,fl:0,spSt:0,spW:0,spPod:0,best:null,bestR:null};
  races.forEach(r=>{const x=resOf(r,id);if(x){if(x.s==='DNF'||x.s==='DSQ')e.dnf++;if(x.s==='DNS')e.dns++;if(!x.s&&x.p){e.fin++;e.sumP+=x.p;if(e.best===null||x.p<e.best){e.best=x.p;e.bestR=r.id}}}
   const y=spRes(r,id);if(y&&y.s!=='DNS'){e.spSt++;if(!y.s&&y.p===1)e.spW++;if(!y.s&&y.p&&y.p<=3)e.spPod++}
   (r.quali||[]).forEach(z=>{if(z.d===id&&+z.p)e.q.push(+z.p)});
   if(done(r)){if(r.dotd===id)e.dotd++;if(r.ot===id)e.ot++;if(r.clean===id)e.clean++;if(r.pole===id)e.pl++;if(r.fl===id)e.fl++}});
  ext[id]=e});
 const tm={},order=[],get=id=>{if(!tm[id]){tm[id]={id,total:0,cnt:Array(40).fill(0),names:{}};order.push(id)}return tm[id]};
 s.teams.forEach(t=>get(t.id));s.drivers.forEach(d=>{if(d.active!==false&&d.team)get(d.team).names[d.id]=1});
 races.forEach(r=>{(r.results||[]).forEach(x=>{const row=get(x.t||''),p=rPts(r,x.d);row.total+=p;row.names[x.d]=1;if(!x.s&&x.p)row.cnt[x.p-1]++});
  ((r.sprint&&r.sprint.results)||[]).forEach(x=>{const row=get(x.t||''),p=sPts(r,x.d);row.total+=p;row.names[x.d]=1})});
 const trows=order.map(i=>tm[i]).filter(r=>r.id&&Object.keys(r.names).length);
 trows.sort((a,b)=>b.total-a.total||cmp(a.cnt,b.cnt));trows.forEach((r,i)=>{r.pos=(i>0&&trows[i-1].total===r.total&&cmp(trows[i-1].cnt,r.cnt)===0)?trows[i-1].pos:i+1});
 return{d:rows.map(r=>{const e=ext[r.id];return[r.id,r.pos,r.total,r.cnt[0],r.cnt[0]+r.cnt[1]+r.cnt[2],r.starts,e.fl,e.pl,e.best||0]}),t:trows.map(r=>[r.id,r.pos,r.total]),ext,per:Object.fromEntries(rows.map(r=>[r.id,r.per])),
  races:races.length}}

function model(DATA,BEW,MWJ,GER,ZEI){
 const TRK=window.STRECKEN||{},byN={};for(const k in TRK)byN[TRK[k].n[0].toLowerCase()]=k;
 const tkOf=(track,short)=>{const t=String(track||'').toLowerCase();if(byN[t])return byN[t];for(const n in byN)if(t&&(t.includes(n)||n.includes(t)))return byN[n];const s=String(short||'').toLowerCase();return TRK[s]?s:({emi:'imo'}[s]||'')};
 const mres=a=>(a||[]).map(x=>[x.d,x.t||'',+x.p||0,x.tm||'',x.s||'',x.bl||'']).sort((a,b)=>(RES_O[a[4]]-RES_O[b[4]])||((a[2]||99)-(b[2]||99)));
 /* Sprint am eigenen Tag (sprint.date), sonst am Tag des Rennens */
 const spDate=r=>(r.sprint&&/^\d{4}-\d\d-\d\d$/.test(r.sprint.date||''))?r.sprint.date:r.date;
 const seasons=DATA.seasons.filter(s=>!s.demo),stand={};
 const out=seasons.map(s=>{stand[s.id]=calc(s);const S={id:s.id,name:s.name,note:s.note||'',points:s.points,noTeams:!!s.noTeams,raw:s,
  teams:Object.fromEntries(s.teams.map(t=>[t.id,[t.name,t.color]])),drivers:Object.fromEntries(s.drivers.map(d=>[d.id,[d.name,d.team||'',d.role||'',d.nat||'de',d.active!==false]])),races:[]};
  sortRaces(s.races).forEach(r=>{const base={we:r.weekend||0,wl:r.weLabel||'',dl:r.dateLabel||'',time:r.time||kStd(s,r.date),wx:r.weather||'',slot:r.slot||''};
   if(r.sprint){const p=r.sprint,own=!!p.track;S.races.push(Object.assign({},base,{id:r.id+'-s',sp:true,own,main:r.id,name:own?(p.name||p.track):r.name,short:(own?p.short:r.short)||r.short,flag:own?p.flag:r.flag,track:own?p.track:r.track,
    tk:tkOf(own?p.track:r.track,own?p.short:r.short),date:spDate(r),time:p.time||kStd(s,spDate(r))||r.time||'',res:mres(p.results)}))}
   S.races.push(Object.assign({},base,{id:r.id,name:r.name,short:r.short||'',flag:r.flag||'',track:r.track||'',tk:tkOf(r.track,r.short),date:r.date,full:!!r.full,hasSp:!!r.sprint,laps:+r.laps||0,
    res:mres(r.results),pole:r.pole||'',fl:r.fl||'',dotd:r.dotd||'',ot:r.ot||'',clean:r.clean||'',poleTime:r.poleTime||'',flTime:r.flTime||'',quali:(r.quali||[]).map(q=>[q.d,+q.p||0,q.tm||''])}))});
  S.races.sort((a,b)=>String(a.date||'9').localeCompare(String(b.date||'9'))||((b.sp?1:0)-(a.sp?1:0)));
  return S});
 /* Marktwerte */
 const M=MWJ||{fahrer:[],verlauf:{}};
 const mw={stand:M.stand||'',f:(M.fahrer||[]).map(f=>[f.id||'',f.name,+f.wert]),verlauf:M.verlauf||{},teams:M.teams||[]};
 /* Bewertung */
 const bew={stand:'',skala:[],niv:[],f:[]};
 if(BEW){bew.stand=BEW.stand||'';bew.skala=(BEW.skala||[]).map(x=>[x.k,x.name,x.max,x.info||'']);bew.niv=(BEW.niveaus||[]).map(x=>[x.t,x.name,x.ab]);
  (BEW.fahrer||[]).forEach(f=>{const rr=(f.rennen||[]).filter(r=>['tempo','rv','kon','sau'].every(k=>typeof r[k]==='number'));if(!rr.length)return;
   const a={};['tempo','rv','kon','sau'].forEach(k=>a[k]=Math.round(rr.reduce((s,r)=>s+r[k],0)/rr.length));
   bew.f.push({id:f.id,sc:a.tempo+a.rv+a.kon+a.sau,n:rr.length,a,k:(f.gesamt&&f.gesamt.kritik)||'',r:rr.map(r=>[r.s||'',r.r||'',r.tempo+r.rv+r.kon+r.sau,r.kurz||''])})});
  bew.f.sort((a,b)=>b.sc-a.sc)}
 /* News: Paddock Magazin, Racing News (TikTok), Rennberichte */
 const today=isoToday(),news=[];
 const fill=b=>{if(!b.live)return b;const s=seasons.find(x=>x.id===(b.season||'s1'));if(!s)return b;const c=stand[s.id],tn=id=>{const t=s.teams.find(x=>x.id===id);return t?t.name:''},dnm=id=>{const d=s.drivers.find(x=>x.id===id);return d?d.name:''};
  const T=c.t,me=T.find(x=>x[0]===b.team),o=T.filter(x=>x!==me),Dr=c.d,P=x=>x?fP(x[2]):'';
  const V={mpts:P(me),mgap:me&&o[0]?fP(me[2]-o[0][2]):'',t2n:o[0]?tn(o[0][0]):'',t2p:P(o[0]),t3n:o[1]?tn(o[1][0]):'',t3p:P(o[1]),t23:o[0]&&o[1]?fP(o[0][2]-o[1][2]):'',
   d1n:Dr[0]?dnm(Dr[0][0]):'',d1p:P(Dr[0]),d2n:Dr[1]?dnm(Dr[1][0]):'',d2p:P(Dr[1]),d3n:Dr[2]?dnm(Dr[2][0]):'',d3p:P(Dr[2]),d12:Dr[0]&&Dr[1]?fP(Dr[0][2]-Dr[1][2]):'',d23:Dr[1]&&Dr[2]?fP(Dr[1][2]-Dr[2][2]):''};
  return JSON.parse(JSON.stringify(b).replace(/\{([a-z0-9]+)\}/g,(m,k)=>k in V?String(V[k]).replace(/"/g,''):m))};
 ((GER&&GER.ausgaben)||[]).filter(a=>a.date<=today).map(fill).forEach(a=>{if(/\{[a-z0-9]+\}/.test(JSON.stringify(a)))return;
  const sec=a.abschnitte&&a.abschnitte.length?a.abschnitte.map(x=>({h:x.h||'',items:(x.items||[]).map(i=>({tag:i.tag||'',h:i.h||'',t:i.t||''}))})):[{h:'',items:(a.items||[]).map(i=>({tag:i.tag||'',h:i.h||'',t:i.t||''}))}];
  if(a.strecken&&a.strecken.length)sec.push({h:'Strecken',items:a.strecken.map(i=>({tag:i.tag||'',h:i.n||'',t:i.t||''}))});
  news.push({src:'mag',id:a.id,no:a.no,date:a.date,ha:a.ha||'',hb:a.hb||'',sub:a.sub||'',intro:a.intro||'',kick:a.kick||'',gold:a.art==='titel',bild:a.bild||'',zahlen:a.zahlen||[],sec,fz:a.fz||'',held:a.held||null})});
 ((ZEI&&ZEI.ausgaben)||[]).filter(a=>a.date<=today).forEach(a=>news.push({src:'tt',id:a.id,date:a.date,ha:a.ha||'',hb:a.hb||'',sub:a.sub||'',intro:'',kick:a.kind||'Racing News',sec:[{h:'',items:(a.abschnitte||[]).map(x=>({tag:'',h:x.h||'',t:x.t||''}))}],fz:a.fz||'',tiktok:a.tiktok||''}));
 news.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:(a.src==='mag'?-1:1));
 const LINKS=[['yt','YouTube','German Formula League','https://www.youtube.com/@GermanFormulaLeague','Rennvideos, Highlights und Shorts der Liga'],
  ['tt','TikTok','@germanformulaleague0','https://www.tiktok.com/@germanformulaleague0','Ergebnisse, Zeitungen und Clips'],
  ['dc','Discord','GFL Server','https://discord.gg/K2BtH2Ebwy','Anmeldung, Absprachen und Rennleitung'],
  ['tw','Twitch','dark_mesota','https://www.twitch.tv/dark_mesota','Live-Onboard von Mesota'],
  ['tw','Twitch','the_white_epic','https://www.twitch.tv/the_white_epic','Live-Onboard von The_White_Epic'],
  ['tw','Twitch','m_w0609','https://www.twitch.tv/m_w0609','Live-Onboard'],
  ['yt','YouTube','mesota07','https://www.youtube.com/@mesota07','Kanal von Mesota'],
  ['yt','YouTube','thewhiteepic','https://www.youtube.com/@thewhiteepic','Kanal von The_White_Epic'],
  ['yt','YouTube','m_w0609','https://www.youtube.com/@m_w0609','Kanal']];
 const pen={};seasons.forEach(s=>pen[s.id]=(s.penalties||[]).map(p=>[p.d||'',p.r||'',p.p??1,p.lap||'',p.why||'']));
 return{seasons:out,stand,raw:DATA,bewRaw:BEW||null,mwRaw:MWJ||null,tracks:TRK,mw,bew,news,links:LINKS,kofi:'https://ko-fi.com/germanformulaleague',pen,penRules:DATA.penaltyRules||{},impressum:DATA.impressum||{}};
}

/* ---------- Start ---------- */
function boot(){
 $('#app').innerHTML='<div class="boot"><img src="site/img/logo.webp" alt=""><i></i><span>German Formula League</span></div>';
 const pend=(()=>{try{const q=JSON.parse(sessionStorage.getItem('gfl-dat-pending')||'null');if(q&&Date.now()-q.t<(q.d||6*60e3))return JSON.parse(q.j);sessionStorage.removeItem('gfl-dat-pending')}catch(e){}return null})();
 /* Ligadaten plus Änderungen der Ligaleitung, die GitHub noch nicht übernommen hat (site/abgleich.js) */
 const dat=pend?Promise.resolve(pend):J('daten.json');
 Promise.all([window.GFLAbgleich?GFLAbgleich.laden(dat):dat,J('bewertung.json').catch(()=>null),J('marktwerte.json').catch(()=>null),J('geruechte.json').catch(()=>null),J('zeitungen.json').catch(()=>null)])
 .then(a=>app(model(...a))).catch(e=>{console.error(e);$('#app').innerHTML=`<div class="boot err"><img src="site/img/logo.webp" alt=""><h2>Die Ligadaten konnten nicht geladen werden</h2><p>Bitte lade die Seite in einem Moment neu.</p><button onclick="location.reload()">Neu laden</button></div>`})}

function app(G){
/* ---------- Daten ---------- */
const SE={};G.seasons.forEach(s=>SE[s.id]=s);
const NAME={},TC={'':'#6b7280'},TN={'':'Team folgt'};
G.seasons.forEach(s=>{for(const[i,d]of Object.entries(s.drivers))NAME[i]=d[0];for(const[i,t]of Object.entries(s.teams)){TN[i]=t[0];TC[i]=t[1]}});
const nm=i=>NAME[i]||i,tc=t=>TC[t]||TC[''],tn=t=>TN[t]||TN[''];
const ini=n=>{const w=String(n).replace(/\d+$/,'').split(/[\s_\-]+/).filter(Boolean);return(w.length>1?w[0][0]+w[1][0]:String(n).slice(0,2)).toUpperCase()};
const code3=n=>String(n).replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase();
const sTeam=(sid,id)=>{const d=SE[sid]&&SE[sid].drivers[id];return d&&d[1]||''};
const ORDER=G.seasons.map(s=>s.id).sort((a,b)=>{const f=x=>(SE[x].races[0]||{}).date||'9999';return f(a)<f(b)?-1:1});
const LATEST=ORDER.slice().reverse();
const dTeam=id=>{for(const sid of LATEST){const t=sTeam(sid,id);if(t)return t}return''};
/* Rolle wie im Stewards-Büro: maßgeblich ist die aktuelle Saison; jeder aktive Fahrer, der nicht Ersatzfahrer ist, ist Stammfahrer */
const CURS=LATEST.find(sid=>Object.keys(SE[sid].drivers).length)||LATEST[0];
const role=id=>{const d=SE[CURS]&&SE[CURS].drivers[id];if(!d||!d[4])return'';return d[2]==='ersatz'?'ersatz':'stamm'};
const roleTxt=id=>({stamm:'Stammfahrer',ersatz:'Ersatzfahrer'})[role(id)]||'Gastfahrer';
G.seasons.forEach(s=>{let n=0;s.races.forEach(r=>{r.sid=s.id;r.key=s.id+'/'+r.id;if(!r.sp)r.n=++n});s.mains=n;s.sprints=s.races.filter(r=>r.sp).length});
const RK={};G.seasons.forEach(s=>s.races.forEach(r=>RK[r.key]=r));
const rt=r=>new Date(r.date+'T'+(r.time||'20:00')+':00');
const done=r=>!!(r.res&&r.res.length);
const ALL=ORDER.flatMap(sid=>SE[sid].races).sort((a,b)=>rt(a)-rt(b));
const NEXT=ALL.find(r=>!done(r)&&rt(r).getTime()+3*36e5>Date.now())||ALL[ALL.length-1];
const NS=SE[NEXT.sid],WEEK=NS.races.filter(r=>r.we===NEXT.we);
const FINAL=NEXT.we===Math.max(...NS.races.map(r=>r.we));
const doneN=s=>s.races.filter(r=>!r.sp&&done(r)).length;
const hasRes=sid=>SE[sid]&&G.stand[sid]&&G.stand[sid].races>0;
const CUR=hasRes(NEXT.sid)?NEXT.sid:(LATEST.find(hasRes)||NEXT.sid);
const LAST=ALL.filter(done).pop();
const S2=SE.s2,S2T=S2&&S2.races[0]?rt(S2.races[0]).getTime():0;
const TK=k=>G.tracks[k]||{n:['',''],km:0};
const gp=r=>(r.sp?'Sprint ':'')+r.name.replace(/^Großer Preis (von |der |des )?/,r.sp?'':'GP ');
const gpS=r=>r.name.replace(/^Großer Preis (von |der |des )?/,'');
const distF=r=>r.sp?0:r.sid==='mini'?.35:r.full?1:.5;
const lapsOf=r=>{const t=TK(r.tk);if(r.laps)return r.laps;if(r.sp)return t.km?Math.ceil(100/t.km):0;const f=distF(r);return t.rd&&f?Math.max(1,Math.round(t.rd*f)):0};
const SR=sid=>((G.stand[sid]||{}).d||[]).map(r=>({id:r[0],pos:r[1],pts:r[2],w:r[3],pod:r[4],st:r[5],fl:r[6],pl:r[7],best:r[8],t:sTeam(sid,r[0])}));
const SRs=sid=>SR(sid).filter(x=>x.st>0||x.pts>0||(G.stand[sid].ext[x.id]||{}).spSt>0);
const TR=sid=>((G.stand[sid]||{}).t||[]).map(r=>({id:r[0],pos:r[1],pts:r[2]}));
const EX=(sid,id)=>(G.stand[sid]&&G.stand[sid].ext[id])||null;
const posIn=(r,id)=>{const x=r.res&&r.res.find(x=>x[0]===id);return x?(x[4]||x[2]):null};
const MW={};G.mw.f.forEach(([id,n,w])=>{const k=id||Object.keys(NAME).find(k=>NAME[k]===n);if(k)MW[k]=w});
const mainsOf=sid=>(SE[sid]?SE[sid].races.filter(r=>!r.sp):[]);
const mwSer=id=>{const n=nm(id),out=[];['s1','mini'].forEach(sid=>{const a=((G.mw.verlauf[sid]||{})[n])||[],rs=mainsOf(sid);a.forEach((v,i)=>{if(typeof v==='number')out.push({v,l:(sid==='mini'?'Mini · ':'S1 · ')+(rs[i]?gpS(rs[i]):'R'+(i+1))})})});
 if(MW[id]!=null&&(!out.length||out[out.length-1].v!==MW[id]))out.push({v:MW[id],l:'Aktuell'});return out};
const mwArr=id=>{const a=mwSer(id).map(x=>x.v);return a.length>1?a:[MW[id]||1,MW[id]||1]};
const ROSTER=(()=>{const ids=new Set(S2?Object.keys(S2.drivers):[]);ORDER.forEach(sid=>SRs(sid).forEach(r=>ids.add(r.id)));return[...ids].filter(id=>NAME[id])})();
const BW=Object.fromEntries(G.bew.f.map(f=>[f.id,f]));
const tierOf=sc=>G.bew.niv.find(x=>sc>=x[2])||G.bew.niv[G.bew.niv.length-1]||['–','',0];
const penTot=(()=>{const t={};Object.values(G.pen).forEach(a=>a.forEach(([d,,p])=>{const v=(p===0||p==='0')?0:Math.max(1,+p||1);t[d]=(t[d]||0)+v}));return t})();
const ROADMAP=[['2026-12-09','Ko-fi-Support startet'],['2026-12-11','Medaillen Saison 1: Anzahlung & Versand'],['2026-12-11','Mini-Saison startet'],['2026-12-14','Website-Overhaul beginnt'],
 ['2026-12-18','YouTube: 2 Videos pro Woche'],['2026-12-31','Discord-Overhaul fertig'],['2027-01-06','Stewards-Team steht'],['2027-01-09','Saison 2 startet'],['2027-01-31','Minigame-Update'],
 ['2027-02-06','Division 2 eröffnet'],['2027-02-13','Erste kommentierte Rennen'],['2027-03-14','Finale in Abu Dhabi'],['2027-03-21','Versand Medaillen Saison 2']];

/* Bilder: Außenperspektiven aus den Rennen, passend zur Strecke */
const TKW=[['aus',/australien|melbourne|albert park/i],['chn',/china|shanghai/i],['mia',/miami/i],['esp',/spanien|barcelona/i],['can',/kanada|montr/i]];
const NEWS=G.news.slice();
G.seasons.forEach(s=>s.races.filter(r=>done(r)).forEach(r=>{const w=r.res[0];if(!w||w[4])return;const p=r.res.slice(0,3).filter(x=>!x[4]);
 NEWS.push({src:'rb',id:'rb-'+r.key.replace('/','-'),race:r.key,date:r.date,ha:nm(w[0])+' gewinnt',hb:gp(r),sub:`${s.name} · ${r.sp?'Sprint':'Rennen '+r.n}: ${p.map((x,i)=>(i+1)+'. '+nm(x[0])).join(', ')}.`,kick:'Rennbericht · '+s.name,sec:[],fz:'',tk:r.tk})}));
NEWS.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:({mag:0,tt:1,rb:2}[a.src]-{mag:0,tt:1,rb:2}[b.src]));
(()=>{const rec=[];let k=0;NEWS.forEach(a=>{let tk=a.tk||'';if(!POOL[tk]){const txt=a.ha+' '+a.hb+' '+a.sub+' '+(a.kick||'');const m=TKW.find(([,re])=>re.test(txt));tk=m?m[0]:''}
 const pool=POOL[tk]||[],h=hash(a.id);let p=pool.length?[...pool.slice(h%pool.length),...pool.slice(0,h%pool.length)].find(x=>!rec.includes(x)):null;
 if(!p){for(let j=0;j<ALLP.length;j++){const c=ALLP[(k+j)%ALLP.length];if(!rec.includes(c)){p=c;k=(k+j+1)%ALLP.length;break}}}
 a.img=p||ALLP[0];rec.push(a.img);if(rec.length>5)rec.shift()})})();
const NI=Object.fromEntries(NEWS.map((a,i)=>[a.id,i]));

/* ---------- Mein Bereich (echter Spielstand im Browser) ---------- */
function bstate(){try{const me=JSON.parse(localStorage.getItem('gfl-bereich-me')||'null'),p=me&&JSON.parse(localStorage.getItem('gfl-bereich:'+me)||'null');
 return{me:me||'',cash:p&&typeof p.cash==='number'?p.cash:null,j:p&&p.cz?(p.cz.j||0):null}}catch(e){return{me:'',cash:null,j:null}}}
const BER=t=>'bereich.html'+(t?'#'+t:'');
function meChip(){const b=bstate();if(!b.me)return`<a class="me guest" href="${BER()}" title="Als GFL-Fahrer mit Zugangscode anmelden"><i>${ic('lock')}</i><span><b>Anmelden</b><small>Mein Bereich</small></span></a>`;
 const id=Object.keys(NAME).find(k=>NAME[k]===b.me),c=id?tc(dTeam(id)):'#3671c6';
 return`<details class="me-m"><summary class="me" style="--tc:${c}"><i>${esc(ini(b.me))}</i><span><b>${esc(b.me)}</b><small>${b.cash!=null?mio(b.cash):'Mein Bereich'}</small></span></summary>
 <div class="me-d"><div class="me-h"><b>${esc(b.me)}</b>${b.cash!=null?`<span>Konto ${eur(b.cash)}</span>`:''}${b.j!=null?`<span>${fN(b.j)} Jetons</span>`:''}</div>
 ${[['acc','Übersicht','gauge'],['hub','Trophäen','trophy'],['mkt','Börse','chart'],['drv','Fahrer','users'],['rank','Rangliste','star'],['home','Zuhause und Garage','home'],['vault','Tresor und Gold','coins'],['shop','Shop','cart'],['casino','Grand Casino','chip']].map(([k,t,i])=>`<a href="${BER(k)}">${ic(i)}${t}</a>`).join('')}
 ${id?`<a href="#fahrer/${id}">${ic('helmet')}Mein Fahrerprofil</a>`:''}</div></details>`}

function toast(t,k=''){const e=D.createElement('div');e.className='toast '+k;e.innerHTML=t;D.body.appendChild(e);requestAnimationFrame(()=>e.classList.add('in'));setTimeout(()=>{e.classList.remove('in');setTimeout(()=>e.remove(),400)},2600)}

/* ---------- Bausteine ---------- */
function trk(k,cls='',o={}){const t=G.tracks[k];if(!t)return'';return`<svg class="trk ${cls}" viewBox="0 0 220 180" preserveAspectRatio="xMidYMid meet"${o.cars?` data-cars='${JSON.stringify(o.cars)}'`:''}><path class="tb" d="${t.d}"/><path class="tl" d="${t.d}"/></svg>`}
function fit(root){$$('svg.trk:not([data-fit])',root).forEach(s=>{const p=s.querySelector('path');try{const b=p.getBBox();if(!b.width)return;const m=Math.max(b.width,b.height)*.09;s.setAttribute('viewBox',`${(b.x-m).toFixed(1)} ${(b.y-m).toFixed(1)} ${(b.width+2*m).toFixed(1)} ${(b.height+2*m).toFixed(1)}`);s.dataset.fit=1}catch(e){}})}
let RUN=[];const NS_='http://www.w3.org/2000/svg';
function cars(root){$$('svg.trk[data-cars]:not([data-run])',root).forEach(s=>{s.dataset.run=1;const p=s.querySelector('path.tl'),L=p.getTotalLength(),g=D.createElementNS(NS_,'g');g.setAttribute('class','cars');s.appendChild(g);
 JSON.parse(s.dataset.cars).forEach(c=>{const e=D.createElementNS(NS_,'circle');e.setAttribute('r',c.r||3.4);e.setAttribute('class','car');e.style.fill=c.c;g.appendChild(e);RUN.push({p,L,e,sp:c.s||1,o:c.o||0})})});runOnce(ST?9000:performance.now())}
function runOnce(t){RUN.forEach(o=>{if(!o.e.isConnected)return;const f=((t/1000)*o.sp/16+o.o)%1,pt=o.p.getPointAtLength(f*o.L);o.e.setAttribute('cx',pt.x.toFixed(1));o.e.setAttribute('cy',pt.y.toFixed(1))})}
if(!ST)(function lp(t){RUN=RUN.filter(o=>o.e.isConnected);runOnce(t);requestAnimationFrame(lp)})(0);
function cd(ts,cls=''){return`<div class="cd ${cls}" data-cd="${ts}"><div><b data-u="d">0</b><span>Tage</span></div><div><b data-u="h">00</b><span>Std</span></div><div><b data-u="m">00</b><span>Min</span></div><div><b data-u="s">00</b><span>Sek</span></div></div>`}
function tick(){const n=Date.now();$$('[data-cd]').forEach(e=>{const t=+e.dataset.cd,d=Math.max(0,t-n),v={d:Math.floor(d/864e5),h:Math.floor(d/36e5)%24,m:Math.floor(d/6e4)%60,s:Math.floor(d/1e3)%60};e.classList.toggle('live',t<=n);
 $$('[data-u]',e).forEach(b=>b.textContent=b.dataset.u==='d'?v.d:p2(v[b.dataset.u]))});
 $$('[data-cdmini]').forEach(e=>{const d=Math.max(0,+e.dataset.cdmini-n);e.textContent=d<=0?'LIVE':(d>864e5?Math.floor(d/864e5)+'T ':'')+p2(Math.floor(d/36e5)%24)+':'+p2(Math.floor(d/6e4)%60)+':'+p2(Math.floor(d/1e3)%60)});
 $$('[data-days]').forEach(e=>e.textContent=Math.max(0,Math.ceil((+e.dataset.days-n)/864e5)))}
setInterval(tick,1000);
function seg(name,opts,val,cls=''){return`<div class="seg ${cls}" data-seg="${name}">${opts.map(([k,t])=>`<button type="button" data-k="${k}" class="${k===val?'on':''}">${t}</button>`).join('')}</div>`}
function spark(a,w=96,h=28,cls='sp'){if(a.length<2)a=[a[0]||0,a[0]||0];const mn=Math.min(...a),mx=Math.max(...a),r=mx-mn||1,pts=a.map((v,i)=>`${(i/(a.length-1)*w).toFixed(1)},${(h-2-(v-mn)/r*(h-4)).toFixed(1)}`);const up=a[a.length-1]>=a[0];return`<svg class="${cls} ${up?'up':'down'}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts.join(' ')}"/></svg>`}
function head(t,k,p,img,extra=''){return`<header class="ph" style="--img:url('${px(img)}')"><div class="ph-bg"></div><div class="ph-in"><span class="ph-k">${k}</span><h1>${t}</h1><p>${p}</p>${extra}</div></header>`}
const av=(id,cls='')=>`<i class="av ${cls}" style="--tc:${tc(dTeam(id))}">${esc(ini(nm(id)))}</i>`;
const badge=r=>[r.sp?`<em class="b-sp">Sprint${r.own?' · eigene Strecke':''}</em>`:'',r.wx==='night'?'<em>Nachtrennen</em>':'',r.wx==='mixed'?'<em>Wechselwetter</em>':r.wx==='wet'?'<em>Regenrennen</em>':r.wx==='nightwet'?'<em>Nacht und Regen</em>':'',r.full?'<em class="b-full">100 % · doppelte Punkte</em>':''].join('');
function count(root){$$('[data-n]',root).forEach(e=>{const n=+e.dataset.n,d=+(e.dataset.dec||0);if(ST){e.textContent=fN(n,d);return}const t0=performance.now();(function f(t){const k=Math.min(1,(t-t0)/900),v=n*(1-Math.pow(1-k,3));e.textContent=fN(v,d);if(k<1)requestAnimationFrame(f)})(t0)})}
function tilt(root){if(matchMedia('(pointer:coarse)').matches)return;$$('.tilt:not([data-tl])',root).forEach(el=>{el.dataset.tl=1;el.addEventListener('pointermove',e=>{const b=el.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;el.style.setProperty('--rx',(-y*6).toFixed(2)+'deg');el.style.setProperty('--ry',(x*8).toFixed(2)+'deg');el.style.setProperty('--mx',((x+.5)*100).toFixed(1)+'%');el.style.setProperty('--my',((y+.5)*100).toFixed(1)+'%')});el.addEventListener('pointerleave',()=>{el.style.setProperty('--rx','0deg');el.style.setProperty('--ry','0deg')})})}
function dragScroll(root){$$('.drag:not([data-dg])',root).forEach(el=>{el.dataset.dg=1;let x0=0,s0=0,dn=false,mv=false;el.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;dn=true;mv=false;x0=e.clientX;s0=el.scrollLeft});addEventListener('pointermove',e=>{if(!dn)return;if(Math.abs(e.clientX-x0)>4)mv=true;el.scrollLeft=s0-(e.clientX-x0)});addEventListener('pointerup',()=>{dn=false});el.addEventListener('click',e=>{if(mv){e.preventDefault();e.stopPropagation();mv=false}},true)})}
function ring(p,txt,cls=''){return`<span class="ring2 ${cls}" style="--p:${Math.max(0,Math.min(100,p)).toFixed(1)}"><b>${txt}</b></span>`}
/* Flächendiagramm mit Hover (Marktwert-Verlauf) */
function area(pts,fmt,h=200,w=640){const a=pts.map(x=>x.v);if(a.length<2)return'<p class="xmu">Noch kein Verlauf.</p>';const mn=Math.min(...a),mx=Math.max(...a),pad=(mx-mn||1)*.15,lo=mn-pad,hi=mx+pad,X=i=>i/(a.length-1)*w,Y=v=>h-(v-lo)/(hi-lo)*h,l=a.map((v,i)=>`${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
 return`<div class="ar-w"><svg class="area" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" data-pts='${esc(JSON.stringify(pts.map(x=>[x.v,x.l])))}' data-lo="${lo}" data-hi="${hi}" data-fmt="${fmt}"><defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--acc)" stop-opacity=".42"/><stop offset="1" stop-color="var(--acc)" stop-opacity="0"/></linearGradient></defs><polygon fill="url(#ag)" points="0,${h} ${l} ${w},${h}"/><polyline class="al" points="${l}"/><line class="cx" x1="-9" x2="-9" y1="0" y2="${h}"/></svg>${a.map((v,i)=>`<i class="ad" style="left:${(i/(a.length-1)*100).toFixed(2)}%;top:${(Y(v)/h*100).toFixed(2)}%"></i>`).join('')}<div class="atip"></div></div>`}
function areaHover(root){$$('svg.area:not([data-hv])',root).forEach(s=>{s.dataset.hv=1;const P=JSON.parse(s.dataset.pts),w=s.parentNode,tip=w.querySelector('.atip'),lo=+s.dataset.lo,hi=+s.dataset.hi,vb=s.viewBox.baseVal,f=s.dataset.fmt;
 const show=i=>{const x=i/(P.length-1)*vb.width;s.querySelector('.cx').setAttribute('x1',x);s.querySelector('.cx').setAttribute('x2',x);tip.innerHTML=`<small>${esc(P[i][1])}</small><b>${f==='mw'?fN(P[i][0],1)+' Mio. €':fN(P[i][0])}</b>`;tip.style.left=(i/(P.length-1)*100)+'%';tip.style.top=((1-(P[i][0]-lo)/(hi-lo))*100)+'%';w.classList.add('hov');$$('.ad',w).forEach((d,j)=>d.classList.toggle('on',j===i))};
 w.addEventListener('pointermove',e=>{const b=s.getBoundingClientRect();show(Math.round(Math.max(0,Math.min(1,(e.clientX-b.left)/b.width))*(P.length-1)))});w.addEventListener('pointerleave',()=>{w.classList.remove('hov');$$('.ad',w).forEach(d=>d.classList.remove('on'))})})}

/* ---------- Kopf, Ticker, Fuß ---------- */
const NAV=[['start','Start','home'],['championship','Championship','trophy'],['tabelle','Tabelle','flag'],['kalender','Kalender','cal'],['fahrer','Fahrer','helmet'],['news','News','news'],['@acc','Mein Bereich','wallet'],['mehr','Mehr','grid']];
const MORE=['mehr','wetter','bewertung','markt','strafen','rekorde','socials','support','impressum','datenschutz'];
function shell(){const nav=NAV.map(([k,t,i])=>`<a href="${k[0]==='@'?BER(k.slice(1)):'#'+k}" data-k="${k}">${ic(i)}<span>${t}</span></a>`).join('');
 $('#app').innerHTML=`<a class="skip" href="#pg">Zum Inhalt</a><header class="nav"><a class="brand" href="#start" aria-label="Zur Startseite"><img src="site/img/logo.webp" alt=""><span>German Formula League</span></a><nav aria-label="Bereiche">${nav}</nav><button class="sbtn" data-act="cmd" aria-label="Suchen">${ic('search')}<span>Suchen</span><kbd>Strg K</kbd></button><div id="mebox">${meChip()}</div></header>
 <main id="pg" tabindex="-1"></main>
 <footer class="foot"><div class="ft-in"><div class="ft-b"><img src="site/img/logo.webp" alt=""><div><b>German Formula League</b><span>Private, nicht kommerzielle Sim-Racing-Liga in F1 25. Keine Verbindung zur Formel 1, zur FIA, zu EA oder Codemasters.</span></div></div>
 <div class="ft-c"><h4>Liga</h4><a href="#tabelle">Tabelle</a><a href="#kalender">Kalender</a><a href="#fahrer">Fahrer</a><a href="#bewertung">Bewertung</a><a href="#markt">Marktwerte</a><a href="#strafen">Strafen</a></div>
 <div class="ft-c"><h4>Mehr</h4><a href="#news">News</a><a href="#wetter">Wetter</a><a href="#rekorde">Hall of Fame</a><a href="${BER('acc')}">Mein Bereich</a><a href="stewards.html#verwaltung">Stewards-Büro</a></div>
 <div class="ft-c"><h4>Community</h4>${G.links.slice(0,3).map(l=>`<a href="${l[3]}" target="_blank" rel="noopener">${l[1]}</a>`).join('')}<a href="#support">Unterstützen</a></div></div>
 <div class="ft-l"><span>Daten live aus der Liga-Datenbank · Stand ${new Date().toLocaleDateString('de-DE')}</span><span><a href="#impressum">Impressum</a> · <a href="#datenschutz">Datenschutz</a></span></div></footer>`}

/* ---------- Startseite ---------- */
const metaLine=r=>{const d=rt(r),t=TK(r.tk),l=lapsOf(r);return`${dayWord(d)} · ${dd(d)} · ${hh(d)} Uhr · ${esc(t.n[1]||r.track)}${t.km?' · '+fN(t.km,3)+' km':''}${l?' · '+l+' Runden':''}`};
const h1gp=r=>{const I=window.GFLI18N;if(I&&I.en&&!r.sp){const k=I.t(r.name).match(/^(.*)\s(Grand Prix)$/);if(k)return`${esc(k[1])}<br><span>${k[2]}</span>`}const m=r.name.match(/^(Großer Preis)\s+(.*)$/);return r.sp?`Sprint<br><span>${esc(gpS(r))}</span>`:m?`${m[1]}<br><span>${esc(m[2])}</span>`:esc(r.name)};
const weLabel=()=>FINAL?'Finalwochenende':'Wochenende '+NEXT.we;
const rLabel=r=>r.sp?'Sprint':'Rennen '+r.n+' von '+SE[r.sid].mains;
function wkCard(x){const d=rt(x),w=done(x)&&x.res[0];return`<a class="wkc tilt ${x===NEXT?'nx':''} ${done(x)?'dn':''}" data-race="${x.key}">${trk(x.tk,x===NEXT?'run':'',x===NEXT?{cars:[{c:'#fff',r:4}]}:{})}<div class="wkc-t"><small>${WDL[d.getDay()]} · ${dd(d).slice(3)}${' · '+hh(d)+' Uhr'}</small><h3>${esc(gp(x))}</h3><p>${esc(x.track)}</p><div class="bdg">${badge(x)}</div>${w&&!w[4]?`<span class="win">${av(w[0],'sm')}Sieg ${esc(nm(w[0]))}</span>`:x===NEXT?`<span class="nxt"><i class="ld"></i>${dayWord(d)} · <b data-cdmini="${d.getTime()}"></b></span>`:`<span class="soon">${rLabel(x)}</span>`}</div></a>`}
function newsCard(a,cls=''){if(!a)return'';return`<a class="mgc ${cls} src-${a.src}" href="#news/${esc(a.id)}"><div class="mgc-i"><img src="${px(a.img)}" alt="" loading="lazy">${a.gold&&a.bild?`<img class="mgc-cup" src="${esc(a.bild)}" alt="" loading="lazy">`:''}</div><div class="mgc-t"><span class="tag">${a.src==='mag'?'Paddock Magazin'+(a.no?' · Nr. '+a.no:''):a.src==='tt'?'Racing News · TikTok':'Rennbericht'} · ${deDate(a.date).slice(0,6)}</span><h3>${esc(a.ha)} <span>${esc(a.hb)}</span></h3><p>${esc(a.sub)}</p></div></a>`}
function podium(r){const p=r.res.filter(x=>!x[4]).slice(0,3);return`<div class="podi">${[1,0,2].map(i=>p[i]?`<div class="pdx p${i+1}" style="--tc:${tc(p[i][1]||dTeam(p[i][0]))}">${av(p[i][0])}<b>${esc(nm(p[i][0]))}</b><span>${i+1}</span></div>`:'').join('')}</div>`}
function startA(){const r=NEXT,t=TK(r.tk),tp=SRs(CUR).slice(0,10),L=tp[0],d=rt(r),b=bstate(),cs=SE[CUR];
 const rm=ROADMAP.filter(x=>x[0]>=isoToday()).slice(0,4);
 const mwTop=G.mw.f.map(([id,n,w])=>{const k=id||Object.keys(NAME).find(k=>NAME[k]===n);if(!k)return null;const a=mwArr(k);return{id:k,w,d:a[a.length-1]-a[a.length-2]}}).filter(Boolean).sort((a,b)=>b.w-a.w).slice(0,4);
 const bwS=rbList(CUR,'all'),bwL=(bwS.length?bwS:rbList('all','all')).slice(0,3),hero=NEWS.find(a=>a.held&&(a.held.bis?a.held.bis>=isoToday():(Date.now()-new Date(a.date+'T12:00:00'))<5*864e5));
 const nw=NEWS.filter(a=>a.src!=='rb').slice(0,3);
 return`<section class="hero">${(()=>{const m=matchMedia('(max-width:760px)').matches?'_m':'';return ST?`<img class="hero-v" src="${IMG}hero4${m}_poster.jpg" alt="">`:`<video class="hero-v" src="${IMG}hero4${m}.mp4" poster="${IMG}hero4${m}_poster.jpg" autoplay muted loop playsinline preload="auto"></video>`})()}<div class="hero-sh"></div>
 <div class="hero-in"><div class="hero-l"><span class="eyb"><i class="ld"></i>${esc(NS.name)} · ${weLabel()} · ${rLabel(r)}</span>
 <h1>${h1gp(r)}</h1><p class="meta">${metaLine(r)}</p>${cd(d.getTime(),'big')}
 <div class="btns"><a class="btn pri" data-race="${r.key}">${ic('flag')}Rennvorschau</a><a class="btn" href="#kalender">${ic('cal')}Kalender</a></div></div>
 <aside class="tower"><div class="tw-h"><b>${esc(cs.name)}</b><span>Stand nach ${doneN(cs)} von ${cs.mains} Rennen${cs.sprints?' · '+cs.sprints+' Sprints':''}</span></div>
 ${tp.map((x,i)=>`<a class="tw-r" href="#fahrer/${x.id}" style="--tc:${tc(x.t||dTeam(x.id))};--i:${i}"><b>${x.pos}</b><i></i><span>${esc(nm(x.id))}</span><em>${i?'−'+fP(L.pts-x.pts):fP(x.pts)}</em></a>`).join('')}
 <a class="tw-f" href="#tabelle">Ganze Tabelle ${ic('arrow')}</a></aside>
 <div class="hero-trk">${trk(r.tk,'run',{cars:[{c:'#fff',r:4}]})}<span>${esc(t.n[0])}</span></div></div></section>
 ${hero?`<section class="wrap"><a class="held tilt" href="#news/${esc(hero.id)}"><span class="held-k">${esc(hero.held.kick||'Sonderausgabe')}</span><b>${esc(hero.held.titel||hero.ha)}</b><span>${esc(hero.held.sub||hero.sub)}</span>${hero.bild?`<img src="${esc(hero.bild)}" alt="">`:''}</a></section>`:''}
 <section class="wrap"><div class="sec-h"><h2>${FINAL?'Das Finalwochenende':'Dieses Wochenende'}</h2><span>${esc(r.wl||r.dl)} · ${esc(NS.name)}</span><a href="#kalender">Ganzer Kalender ${ic('arrow')}</a></div><div class="wks">${WEEK.map(wkCard).join('')}</div></section>
 <section class="wrap bento">
 ${LAST?`<a class="b b-last tilt" data-race="${LAST.key}"><span class="tag">Letztes Rennen · ${esc(SE[LAST.sid].name)}</span><h3>${esc(gp(LAST))}</h3><p>${dd(rt(LAST))} · ${esc(LAST.track)}</p>${podium(LAST)}</a>`:''}
 ${S2?`<div class="b b-s2 tilt"><span class="tag">Saison 2 · ab ${dlong(new Date(S2T))} ${new Date(S2T).getFullYear()}</span><h3>${S2T>Date.now()?`Start in <b data-days="${S2T}">0</b> Tagen`:'Läuft'}</h3><p>${S2.mains} Rennen und ${S2.sprints} Sprints an ${new Set(S2.races.map(x=>x.we)).size} Wochenenden.</p><div class="s2dots">${S2.races.map(x=>`<i data-race="${x.key}" class="${x.sp?'spr':''}" title="${esc(gp(x))} · ${dd(rt(x))}">${esc(x.short)}</i>`).join('')}</div><a class="lnk" href="#kalender/s2">Zum Kalender ${ic('arrow')}</a></div>`:''}
 <a class="b b-me tilt" href="${BER(b.me?'acc':'')}"><span class="tag">Mein Bereich</span>${b.me?`<h3>${b.cash!=null?mio(b.cash):esc(b.me)}</h3><p>Kontostand von ${esc(b.me)} · Spielgeld</p>`:`<h3>Als Fahrer anmelden</h3><p>Konto, Börse, Trophäen, Villen und Autos. Nur Spielgeld.</p>`}<div class="me-q">${[['shop','Shop','cart'],['mkt','Börse','chart'],['home','Zuhause','home'],['hub','Trophäen','trophy']].map(([k,t,i])=>`<span>${ic(i)}${t}</span>`).join('')}</div></a>
 ${bwL.length?`<a class="b b-bw tilt" href="#bewertung${bwS.length?'/'+CUR:''}"><span class="tag">Fahrer-Bewertungen · ${bwS.length?esc(cs.name):'alle Saisons'}</span><div class="bw3">${bwL.map(f=>`<div style="--tc:${tc(dTeam(f.id))}">${ring(f.total,fN(f.total))}<b>${esc(nm(f.id))}</b><small>${esc(tierOf(f.total)[1])}</small></div>`).join('')}</div><span class="lnk">Alle Bewertungen ${ic('arrow')}</span></a>`:''}
 ${mwTop.length?`<a class="b b-mv tilt" href="#markt"><span class="tag">Marktwerte · ${esc(cs.name)}</span>${mwTop.map(x=>`<div class="mv" style="--tc:${tc(dTeam(x.id))}">${av(x.id,'sm')}<span>${esc(nm(x.id))}</span><em class="${x.d>0?'up':x.d<0?'dn':''}">${x.d>0?'+'+fN(x.d,1):x.d<0?'−'+fN(-x.d,1):''}</em><b>${fN(x.w,1)} Mio.</b></div>`).join('')}<span class="lnk">Zum Fahrermarkt ${ic('arrow')}</span></a>`:''}
 ${rm.length?`<a class="b b-rm tilt" href="roadmap/GFL_Roadmap.webp" target="_blank" rel="noopener"><span class="tag">Roadmap · bis Ende Saison 2</span><h3>Was als Nächstes kommt</h3><ol>${rm.map(x=>`<li><b>${x[0].slice(8,10)}.${x[0].slice(5,7)}.</b><span>${esc(x[1])}</span></li>`).join('')}</ol><span class="lnk">Ganze Roadmap ${ic('ext')}</span></a>`:''}
 <div class="b b-so"><span class="tag">Community</span><h3>Sei dabei</h3><p>Rennen live, Highlights, Clips und der Discord der Liga.</p><div class="so-q">${G.links.slice(0,3).map(([k,p,h,u])=>`<a class="s-${k}" href="${u}" target="_blank" rel="noopener">${ic({yt:'play',tt:'play',dc:'chat',tw:'live'}[k])}<span>${p}<small>${esc(h)}</small></span></a>`).join('')}<a class="s-kf" href="#support">${ic('heart')}<span>Ko-fi<small>Liga unterstützen</small></span></a></div></div>
 </section>
 ${nw.length?`<section class="wrap hm-nw"><div class="sec-h"><h2><i class="hm-nw-k">${ic('news')}</i>GFL News</h2><span>Paddock Magazin · Racing News</span><a href="#news">Alle News ${ic('arrow')}</a></div><div class="nw">${nw.map(a=>newsCard(a,'nwc tilt')).join('')}</div></section>`:''}`}

/* ---------- Championship (wie auf der bisherigen Seite: Fahrer- und Konstrukteurswertung, Podium, Weg zum Titel) ---------- */
const CH={s:CUR,mode:'drivers',open:null,rivId:null,twMe:3,twRiv:1};
function pgChamp(){return head('Championship','Weltmeisterschaft',"Drivers' und Constructors' Championship. Klick auf einen Fahrer oder ein Team zeigt den Weg zum Titel.",'esp_e')+
 `<section class="wrap"><div id="ch" class="ct"></div></section>`}
function chRender(){const el=$('#ch');if(!el)return;
 if(!window.GFL_TAB||!GFL_TAB.champ){el.innerHTML='<div class="ct-empty">Die Wertung konnte nicht geladen werden. Bitte lade die Seite neu.</div>';return}
 el.innerHTML=GFL_TAB.champ(ORDER.map(id=>SE[id].raw),CH);tick()}
const chSeas=()=>ORDER.map(id=>SE[id].raw);
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-ch-s],[data-ch-mode],[data-ch-open],[data-ch-avg]');if(!b||!b.closest('#ch'))return;
 if(e.target.closest('a[href]')&&!b.matches('button'))return;const d=b.dataset;e.preventDefault();
 if(d.chS){CH.s=d.chS;CH.open=null}else if(d.chMode){CH.mode=d.chMode;CH.open=null}else if(d.chAvg)GFL_TAB.chAvg(chSeas(),CH,d.chAvg);else if(d.chOpen)GFL_TAB.chToggle(chSeas(),CH,d.chOpen);
 chRender();if(d.chOpen&&CH.open)setTimeout(()=>{const t=$('#tw');if(t&&t.getBoundingClientRect().bottom>innerHeight)t.scrollIntoView({behavior:'smooth',block:'nearest'})},30)});
D.addEventListener('change',e=>{const t=e.target;if(t.id==='tw-riv'&&t.closest('#ch')){GFL_TAB.chRiv(chSeas(),CH,t.value);chRender()}});
D.addEventListener('input',e=>{const t=e.target,k=t.dataset&&t.dataset.tw;if(!k||!t.closest('#ch'))return;const r=GFL_TAB.chSlide(chSeas(),CH,k,+t.value);if(!r)return;
 const lb=$('#lbl-'+k);if(lb)lb.textContent=r.lbl;const o=$('#tw-out');if(o)o.innerHTML=r.out});

/* ---------- Tabelle ---------- */
const TB={s:CUR,cat:'fahrer',race:'all',sess:'rennen'};
function pgTabelle(){return head('Tabelle','Weltmeisterschaft','Stand aller Saisons, live berechnet aus den Rennergebnissen. Klick auf ein Rennen zeigt das Ergebnis, Klick auf einen Fahrer sein Profil.','can_g')+
 `<section class="wrap"><div id="tb" class="ct"></div></section>`}
function tbRender(){const el=$('#tb');if(!el)return;
 if(!window.GFL_TAB){el.innerHTML='<div class="ct-empty">Die Tabelle konnte nicht geladen werden. Bitte lade die Seite neu.</div>';return}
 el.innerHTML=GFL_TAB.render(ORDER.map(id=>SE[id].raw),TB.s,TB);tick()}
function s2Empty(sid){const S=SE[sid],by={};Object.entries(S.drivers).forEach(([id,d])=>{if(d[4]===false)return;(by[d[1]]=by[d[1]]||[]).push(id)});const ts=Object.keys(by).sort((a,b)=>(a===''?1:0)-(b===''?1:0)||tn(a).localeCompare(tn(b)));const t0=S.races[0]?rt(S.races[0]).getTime():0;
 return`<div class="s2e"><div class="s2e-h"><span class="tag">${esc(S.name)}</span><h3>${t0?'Startet am '+dlong(new Date(t0))+' '+new Date(t0).getFullYear():'Noch keine Rennen'}</h3><p>Noch keine Punkte. Hier sind die Fahrerpaarungen für die neue Saison.</p>${t0>Date.now()?cd(t0,'mid'):''}</div><div class="pairs">${ts.map(t=>`<div class="pair" style="--tc:${tc(t)}"><h4>${esc(tn(t))}</h4>${by[t].map(id=>`<a href="#fahrer/${id}">${av(id,'sm')}${esc(nm(id))}</a>`).join('')}</div>`).join('')}</div></div>`}

/* ---------- Kalender ---------- */
const KS={s:NEXT.sid};
function pgKalender(){const ss=ORDER.slice().reverse();return head('Kalender','Rennkalender','Alle Rennwochenenden mit Strecken, Startzeiten und Ergebnissen. Sprints fahren an dem Tag, an dem ihre Strecke in der Reihenfolge des F1-Kalenders dran ist. Klick auf ein Rennen für Vorschau oder Ergebnis.','mia_a')+
 `<section class="wrap"><div class="bar">${seg('ks',ss.map(s=>[s,esc(SE[s].name)]),KS.s)}<span class="bar-i" id="ks-i"></span>${kAdm()?`<button type="button" class="btn pri ka-go" data-ka-go>${ic('edit')}Kalender bearbeiten</button>`:''}</div><div id="kal"></div></section>`}
function kalRender(){const el=$('#kal');if(!el)return;const gb=$('[data-ka-go]');if(gb)gb.style.display=KA.on?'none':'';if(KA.on){kaRender(el);return}const s=SE[KS.s],w={};s.races.forEach(r=>(w[r.we]=w[r.we]||[]).push(r));
 $('#ks-i').innerHTML=`${ic('flag')}${s.mains} Rennen${s.sprints?' · '+s.sprints+' Sprints':''} · ${Object.keys(w).length} Wochenenden${s.note?' · '+esc(s.note):''}${s.races.some(r=>!r.time&&!done(r))?' · Start jeweils 20:00 Uhr, wenn nicht anders angegeben':''}`;
 let ok='';try{ok=sessionStorage.getItem('gfl-kal-saved')||'';if(ok){KA.ok=ok;KA.okT=Date.now()}sessionStorage.removeItem('gfl-kal-saved')}catch(e){}if(!ok&&KA.ok&&Date.now()-KA.okT<20e3)ok=KA.ok;
 el.innerHTML=(ok?`<div class="ka-ok">${ic('check')}<div><b>Kalender gespeichert.</b><span>${esc(ok)}</span></div></div>`:'')+`<div class="kal">${Object.values(w).map(rs=>`<div class="wk ${rs.includes(NEXT)?'cur':''} ${rs.length>2?'w3':''}" style="--n:${rs.length}"><div class="wk-h"><b>Wochenende ${rs[0].we}</b><span>${esc(rs[0].wl||rs[0].dl)}</span>${rs.includes(NEXT)?'<em><i class="ld"></i>Jetzt</em>':rs.every(done)?'<em class="ok">Gefahren</em>':''}</div><div class="wk-g">${rs.map(r=>{const d=rt(r),wn=done(r)&&r.res[0];return`<a class="rc tilt ${r===NEXT?'nx':''} ${done(r)?'dn':''} ${r.sp?'is-sp':''}" data-race="${r.key}">${trk(r.tk,r===NEXT?'run':'',r===NEXT?{cars:[{c:'#fff',r:4}]}:{})}<div class="rc-t"><span class="rc-c">${esc(r.short)}<small>${r.sp?'Sprint':'R'+r.n}</small></span><h3>${esc(gp(r))}</h3><p>${esc(r.track)}</p><small>${WDL[d.getDay()]}, ${dd(d).slice(3)} · ${hh(d)} Uhr</small><div class="bdg">${badge(r)}</div>${wn&&!wn[4]?`<span class="win">${av(wn[0],'sm')}${esc(nm(wn[0]))}</span>`:r===NEXT?`<span class="nxt"><i class="ld"></i><b data-cdmini="${d.getTime()}"></b></span>`:''}</div></a>`}).join('')}</div></div>`).join('')}</div>`;fit(el);cars(el);tilt(el);tick()}

/* ---------- Kalender bearbeiten: nur für Admins mit Stewards-Login (gfl-token), direkt im Kalender, ohne Overlays.
   Speichert daten.json über die GitHub-API wie das Stewards-Büro. Beim Speichern werden nur die Kalenderfelder
   mit dem aktuellen Stand auf GitHub zusammengeführt, Ergebnisse von anderen bleiben erhalten. ---------- */
const KGH='https://api.github.com/repos/Bimischi/germanformulaleague';
const kTok=()=>{try{return localStorage.getItem('gfl-token')||sessionStorage.getItem('gfl-token')||''}catch(e){return''}};
const KA={on:false,base:null,draft:null,open:'',ask:'',busy:false,err:'',drag:null};
/* Ligaleitung auch über Mein Bereich (Tabelle liga_admins in Supabase: Mesota, The_White_Epic, Max). Die Seite fragt nur nach, ob der
   angemeldete Fahrer dazugehört; gespeichert wird über die Edge Function liga-kalender, die den Login selbst prüft und nur Kalenderfelder ändert. */
const SB_URL='https://vrcofsvkwnauopitufbi.supabase.co',SB_KEY='sb_publishable_zoC5b-PDcL0FT6MnL7FMNw_kNTcREWl';
const LL={n:''};try{const c=JSON.parse(sessionStorage.getItem('gfl-ll')||'null'),me=JSON.parse(localStorage.getItem('gfl-bereich-me')||'null');if(c&&me&&c.me===me&&c.t>Date.now()-30*60e3)LL.n=c.n||''}catch(e){}
const kAdm=()=>!!(kTok()||LL.n);
async function sbTok(){let s=null;try{s=JSON.parse(localStorage.getItem('gfl-sb')||'null')}catch(e){}if(!s||!s.at)return'';if(s.exp>Date.now()+60e3)return s.at;if(!s.rt)return'';
 const r=await fetch(SB_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.rt})}).catch(()=>null);
 const j=r&&r.ok?await r.json().catch(()=>null):null;if(!j||!j.access_token)return'';const n={at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1e3};try{localStorage.setItem('gfl-sb',JSON.stringify(n))}catch(e){}return n.at}
async function llCheck(){if(ST)return;let me='';try{me=JSON.parse(localStorage.getItem('gfl-bereich-me')||'null')||''}catch(e){}if(!me){LL.n='';return}
 try{const c=JSON.parse(sessionStorage.getItem('gfl-ll')||'null');if(c&&c.me===me&&c.t>Date.now()-30*60e3)return}catch(e){}
 const at=await sbTok();if(!at)return;const r=await fetch(SB_URL+'/rest/v1/rpc/ist_ligaleitung',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+at,'Content-Type':'application/json'},body:'{}'}).catch(()=>null);
 if(!r||!r.ok)return;const n=await r.json().catch(()=>null),was=LL.n;LL.n=typeof n==='string'?n:'';try{sessionStorage.setItem('gfl-ll',JSON.stringify({me,n:LL.n,t:Date.now()}))}catch(e){}
 if(was!==LL.n&&!KA.on&&(curP==='kalender'||curP==='wetter')){curKey='';route()}}
const KGP=[['aus','au','Großer Preis von Australien','AUS'],['chn','cn','Großer Preis von China','CHN'],['jpn','jp','Großer Preis von Japan','JPN'],['bhr','bh','Großer Preis von Bahrain','BHR'],['ksa','sa','Großer Preis von Saudi-Arabien','KSA'],['mia','us','Großer Preis von Miami','MIA'],['imo','it','Großer Preis der Emilia-Romagna','EMI'],['mon','mc','Großer Preis von Monaco','MON'],['esp','es','Großer Preis von Spanien','ESP'],['can','ca','Großer Preis von Kanada','CAN'],['aut','at','Großer Preis von Österreich','AUT'],['gbr','gb','Großer Preis von Großbritannien','GBR'],['bel','be','Großer Preis von Belgien','BEL'],['hun','hu','Großer Preis von Ungarn','HUN'],['ned','nl','Großer Preis der Niederlande','NED'],['ita','it','Großer Preis von Italien','ITA'],['aze','az','Großer Preis von Aserbaidschan','AZE'],['sgp','sg','Großer Preis von Singapur','SGP'],['usa','us','Großer Preis der USA','USA'],['mex','mx','Großer Preis von Mexiko','MEX'],['bra','br','Großer Preis von Brasilien','BRA'],['lvg','us','Großer Preis von Las Vegas','LVG'],['qat','qa','Großer Preis von Katar','QAT'],['abu','ae','Großer Preis von Abu Dhabi','ABU']];
const KWX=[['','Standard'],['night','Nacht'],['mixed','Wechselwetter'],['wet','Regen'],['nightwet','Nacht und Regen']];
const KMON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const KF=['name','short','flag','track','date','time','weekend','slot','dateLabel','weLabel','weather','laps','full'],KSF=['name','short','flag','track','date','time'];
const kClone=o=>JSON.parse(JSON.stringify(o));
const kId=()=>'x'+Math.random().toString(36).slice(2,9);
const kAdd=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return x.getFullYear()+'-'+p2(x.getMonth()+1)+'-'+p2(x.getDate())};
const kDays=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
const kEq=(a,b)=>JSON.stringify(a===undefined?null:a)===JSON.stringify(b===undefined?null:b);
const kSig=r=>JSON.stringify([KF.map(f=>r[f]===undefined?null:r[f]),r.sprint?KSF.map(f=>r.sprint[f]===undefined?null:r.sprint[f]):0]);
const kHasRes=r=>!!((r.results&&r.results.length)||(r.quali&&r.quali.length)||(r.sprint&&r.sprint.results&&r.sprint.results.length));
const kTk=(track,short)=>{const t=String(track||'').toLowerCase();for(const k in G.tracks)if(G.tracks[k].n.some(n=>n.toLowerCase()===t))return k;const g=KGP.find(x=>x[3]===short);return g?g[0]:''};
const kGpOf=o=>{const k=kTk(o.track,o.short);return KGP.find(g=>g[0]===k)||KGP.find(g=>g[3]===o.short)};
const kSetGp=(o,key)=>{const g=KGP.find(x=>x[0]===key);if(!g)return;o.name=g[2];o.short=g[3];o.flag=g[1];o.track=(G.tracks[g[0]]||{n:[g[2]]}).n[0]};
const kGpName=(o,sp)=>sp?'Sprint '+String(o.name||'').replace(/^Großer Preis (von |der |des )?/,''):String(o.name||'').replace(/^Großer Preis (von |der |des )?/,'GP ');
const kS=()=>KA.draft&&KA.draft.seasons.find(s=>s.id===KS.s);
const kEnc=s=>btoa(unescape(encodeURIComponent(s)));
const kDec=c=>decodeURIComponent(escape(atob(String(c).replace(/\s/g,''))));
function kRange(ds){if(!ds.length)return'';const a=new Date(ds[0]+'T12:00:00'),b=new Date(ds[ds.length-1]+'T12:00:00');if(ds[0]===ds[ds.length-1])return a.getDate()+'. '+KMON[a.getMonth()];
 return a.getMonth()===b.getMonth()?a.getDate()+'.–'+b.getDate()+'. '+KMON[b.getMonth()]:a.getDate()+'. '+KMON[a.getMonth()]+' – '+b.getDate()+'. '+KMON[b.getMonth()]}
function kWeeks(s){const m={};s.races.forEach(r=>{const w=+r.weekend||0;(m[w]=m[w]||[]).push(r)});
 return Object.keys(m).map(w=>{const g={w:+w,rs:m[w],dates:[]};g.rs.forEach(r=>{if(r.date)g.dates.push(r.date);if(r.sprint&&r.sprint.date)g.dates.push(r.sprint.date)});g.dates.sort();g.start=g.dates[0]||'9999';g.done=g.rs.some(kHasRes);return g})
 .sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:a.w-b.w)}
/* Wochenenden nach Datum durchnummerieren, Slots R1, R2 … neu setzen, Datumstexte nur für betroffene Wochenenden neu schreiben */
function kNorm(s,t){const mini=s.races.some(r=>r.weLabel),slots=s.races.some(r=>r.slot);
 kWeeks(s).forEach((g,i)=>{const nw=i+1,mains=g.rs.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const tl=t.has(g.w)||t.has('all'),lab=kRange(g.dates);
  mains.forEach((r,j)=>{if(r.weekend!==nw)r.weekend=nw;if(slots&&r.slot!=='R'+(j+1))r.slot='R'+(j+1);
   if(tl){if(mini){r.weLabel=lab;const d=new Date(r.date+'T12:00:00');r.dateLabel=WDL[d.getDay()]+', '+d.getDate()+'. '+KMON[d.getMonth()]}else r.dateLabel=lab}})})}
function kOp(fn){const s=kS();if(!s)return;const t=new Set();fn(s,t);kNorm(s,t);KA.ask='';KA.err='';kalRender()}
function kRegroup(s,r,t){const ds=[r.date];if(r.sprint&&r.sprint.date)ds.push(r.sprint.date);
 const near=g=>g.dates.some(d=>ds.some(x=>Math.abs(kDays(d,x))<=2)),others=kWeeks({races:s.races.filter(x=>x!==r)}),own=others.find(g=>g.w===r.weekend);
 if(own&&near(own))return;const hit=others.find(near);t.add(r.weekend);
 if(hit){r.weekend=hit.w;t.add(hit.w)}else if(own){r.weekend=Math.max(0,...s.races.map(x=>+x.weekend||0))+1;t.add(r.weekend)}}
function kMoveWeek(s,from,to,t){const W=kWeeks(s).filter(g=>!g.done),a=W.findIndex(g=>g.w===from),b=W.findIndex(g=>g.w===to);if(a<0||b<0||a===b)return;
 const starts=W.map(g=>g.start),order=W.slice(),[x]=order.splice(a,1);order.splice(b,0,x);
 order.forEach((g,i)=>{const off=kDays(g.start,starts[i]);if(!off)return;t.add(g.w);g.rs.forEach(r=>{r.date=kAdd(r.date,off);if(r.sprint&&r.sprint.date)r.sprint.date=kAdd(r.sprint.date,off)})})}
/* Rennen tauschen: der Grand Prix wandert, Termine bleiben an ihrem Platz */
function kSwap(a,b){kOp((s,t)=>{const P=k=>{const sp=/-s$/.test(k),r=s.races.find(x=>x.id===(sp?k.slice(0,-2):k));return r&&(sp?r.sprint:r)?{r,sp,o:sp?r.sprint:r}:null};const A=P(a),B=P(b);if(!A||!B)return;
 const F=['name','short','flag','track'].concat(!A.sp&&!B.sp?['laps','weather','full']:[]);
 F.forEach(f=>{const x=A.o[f],y=B.o[f];if(y===undefined)delete A.o[f];else A.o[f]=y;if(x===undefined)delete B.o[f];else B.o[f]=x});t.add(A.r.weekend);t.add(B.r.weekend)})}
function kDiff(){let n=0;if(!KA.base)return 0;KA.base.seasons.forEach(b=>{const d=KA.draft.seasons.find(x=>x.id===b.id);if(!d)return;const bm=new Map(b.races.map(r=>[r.id,r])),dm=new Map(d.races.map(r=>[r.id,r]));
 dm.forEach((r,id)=>{const o=bm.get(id);if(!o||kSig(o)!==kSig(r))n++});bm.forEach((r,id)=>{if(!dm.has(id))n++})});return n}
function kStart(){if(!G.raw)return;KA.base=kClone(G.raw);KA.draft=kClone(G.raw);KA.on=true;KA.open='';KA.ask='';KA.err='';kalRender();
 const tok=kTok();if(tok)fetch(KGH,{headers:{Authorization:'Bearer '+tok,Accept:'application/vnd.github+json'},cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(!KA.on)return;
  if(!j||!j.permissions||!j.permissions.push){KA.err='Dein Stewards-Login ist abgelaufen oder hat keine Schreibrechte. Bitte im Stewards-Büro neu anmelden, dann hier speichern.';kalRender()}}).catch(()=>{})}
function kaRender(el){const s=kS();if(!s){KA.on=false;kalRender();return}const W=kWeeks(s),n=kDiff(),mv=W.filter(g=>!g.done);
 const card=(r,sp)=>{const o=sp?r.sprint:r,key=r.id+(sp?'-s':''),tk=kTk(o.track||r.track,o.short||r.short),d=new Date((sp?(o.date||r.date):r.date)+'T'+(kTOf(s,r,sp)||'20:00')+':00'),lock=sp?!!(o.results&&o.results.length):!!(r.results&&r.results.length);
  return`<div class="rc ka-c ${sp?'is-sp':''} ${KA.open===key?'on':''} ${lock?'dn':''}" data-kc="${key}" ${lock?'':'draggable="true"'} tabindex="0" role="button" aria-expanded="${KA.open===key}">${trk(tk)}<div class="rc-t"><span class="rc-c">${esc(o.short||'?')}<small>${sp?'Sprint':r.full?'100 %':'Rennen'}</small></span><h3>${esc(kGpName(o,sp))}</h3><p>${esc(o.track||'')}</p><small>${isNaN(d)?'Datum fehlt':WDL[d.getDay()]+', '+dd(d).slice(3)+' · '+hh(d)+' Uhr'}</small><span class="ka-hint">${lock?ic('lock')+'Ergebnis eingetragen':KA.open===key?ic('edit')+'Wird bearbeitet':ic('edit')+'Klicken zum Bearbeiten'}</span></div></div>`};
 const editor=(r,sp)=>{const o=sp?r.sprint:r,key=r.id+(sp?'-s':''),cur=kGpOf(o),has=sp?!!(o.results&&o.results.length):kHasRes(r);
  const opts=KGP.map(g=>`<option value="${g[0]}" ${g===cur?'selected':''}>${esc(g[2].replace(/^Großer Preis (von |der |des )?/,''))} · ${esc((G.tracks[g[0]]||{n:['']}).n[0])}</option>`).join('');
  return`<div class="ka-ed" data-ke="${key}"><div class="ka-eh"><b>${ic('edit')}${sp?'Sprint':'Rennen'} bearbeiten · ${esc(kGpName(o,sp))}</b><button type="button" class="ka-x" data-ka="close" aria-label="Schließen">${ic('close')}</button></div>
  <div class="ka-f"><label class="w2"><span>Grand Prix und Strecke</span><select data-kf="gp">${cur?'':'<option value="" selected>Bitte wählen</option>'}${opts}</select></label>
  <label><span>Datum</span>${kDateF(sp?(o.date||r.date):r.date)}</label>
  <label><span>Startzeit</span>${kTimeF(kTOf(s,r,sp))}<em>${o.time?'Deutsche Zeit, 24 Stunden':'Standard: '+(kTOf(s,r,sp)||'20:00')+' Uhr'}</em></label>
  ${sp?'':`<label><span>Wetter im Spiel</span><select data-kf="weather">${KWX.map(([v,t])=>`<option value="${v}" ${v===(r.weather||'')?'selected':''}>${t}</option>`).join('')}</select></label>
  <label><span>Runden</span><input type="number" min="1" max="99" inputmode="numeric" data-kf="laps" value="${esc(r.laps||'')}" placeholder="Standard"></label>
  <label class="ka-tg"><input type="checkbox" data-kf="full" ${r.full?'checked':''}><i></i><span>100-%-Rennen</span></label>`}</div>
  <div class="ka-eb">${sp?(KA.ask==='dels:'+r.id?`<button type="button" class="btn ka-dang" data-ka="dels" data-r="${r.id}">${has?'Hat Ergebnisse! ':''}Sprint wirklich entfernen?</button>`:`<button type="button" class="btn gh" data-ka="asks" data-r="${r.id}">${ic('trash')}Sprint entfernen</button>`)
   :(r.sprint?'':`<button type="button" class="btn gh" data-ka="adds" data-r="${r.id}">${ic('plus')}Sprint hinzufügen</button>`)+(KA.ask==='delr:'+r.id?`<button type="button" class="btn ka-dang" data-ka="delr" data-r="${r.id}">${has?'Hat Ergebnisse! ':''}Rennen wirklich löschen?</button>`:`<button type="button" class="btn gh" data-ka="askr" data-r="${r.id}">${ic('trash')}Rennen löschen</button>`)}
  <a class="btn gh ka-res" href="stewards.html#verwaltung" data-ka-res="${esc(s.id+'/'+r.id+(sp?'/s':''))}">${ic('trophy')}Ergebnis eintragen</a></div></div>`};
 const week=(g,i)=>{const mi=mv.indexOf(g),ent=[];g.rs.forEach(r=>{ent.push([r,false,r.date||'']);if(r.sprint)ent.push([r,true,r.sprint.date||r.date||''])});ent.sort((a,b)=>a[2].localeCompare(b[2])||(b[1]-a[1]));
  const op=ent.find(e=>KA.open===e[0].id+(e[1]?'-s':''));
  return`<div class="wk ka-wk ${g.done?'ka-lock':''}" data-kw="${g.w}" ${g.done?'':'draggable="true"'} style="--n:${ent.length}"><div class="wk-h">${g.done?`<span class="ka-grip off">${ic('lock')}</span>`:`<span class="ka-grip" title="Ziehen zum Verschieben">${ic('grip')}</span>`}<b>Wochenende ${i+1}</b><span>${esc(kRange(g.dates))}</span>
  <span class="ka-wa">${g.done?'<em class="ok">Gefahren</em>':`${mi>0?`<button type="button" data-ka="wup" data-w="${g.w}" title="Eine Woche früher" aria-label="Früher">${ic('up')}</button>`:''}${mi<mv.length-1?`<button type="button" class="dn" data-ka="wdn" data-w="${g.w}" title="Eine Woche später" aria-label="Später">${ic('up')}</button>`:''}<button type="button" data-ka="addr" data-w="${g.w}">${ic('plus')}Rennen</button>${KA.ask==='delw:'+g.w?`<button type="button" class="ka-del on" data-ka="delw" data-w="${g.w}">Wochenende löschen?</button>`:`<button type="button" class="ka-del" data-ka="askw" data-w="${g.w}" aria-label="Wochenende löschen">${ic('trash')}</button>`}`}</span></div>
  <div class="wk-g">${ent.map(e=>card(e[0],e[1])).join('')}</div>${op?editor(op[0],op[1]):''}</div>`};
 $('#ks-i').innerHTML=`${ic('edit')}Bearbeitungsmodus · ${esc(s.name)}`;
 el.innerHTML=`<div class="ka-bar"><div class="ka-bi"><b>Kalender bearbeiten</b><small>Rennen anklicken zum Bearbeiten. Wochenenden und Rennen mit der Maus aufeinander ziehen, um sie zu tauschen. Gefahrene Rennen bleiben fest.</small>${KA.err?`<span class="ka-err">${esc(KA.err)}</span>`:''}</div>
 <div class="ka-act"><button type="button" class="btn gh" data-ka="undo" ${n&&!KA.busy?'':'disabled'}>Verwerfen</button><button type="button" class="btn pri" data-ka="save" ${n&&!KA.busy?'':'disabled'}>${KA.busy?'Speichert …':'Speichern'+(n?' · '+n+(n===1?' Änderung':' Änderungen'):'')}</button><button type="button" class="btn gh" data-ka="exit">${KA.ask==='exit'?'Ohne Speichern beenden?':'Fertig'}</button></div></div>
 <div class="kal ka">${W.map(week).join('')}<button type="button" class="ka-addw" data-ka="addw">${ic('plus')}<b>Rennwochenende hinzufügen</b><small>eine Woche nach dem letzten Wochenende</small></button></div>`;fit(el)}
function kaClick(e){if(e.target.closest('[data-ka-go]')){kStart();return true}if(!KA.on)return false;
 const lr=e.target.closest('[data-ka-res]');if(lr){try{sessionStorage.setItem('gfl-open-race',lr.dataset.kaRes)}catch(_){}return true}
 const b=e.target.closest('[data-ka]');if(b&&b.closest('#kal')){const a=b.dataset.ka,w=+b.dataset.w,id=b.dataset.r;
  if(a==='exit'){if(kDiff()&&KA.ask!=='exit'){KA.ask='exit';kalRender();return true}KA.on=false;KA.ask='';KA.err='';kalRender();return true}
  if(a==='undo'){KA.draft=kClone(KA.base);KA.open='';KA.ask='';KA.err='';kalRender();return true}
  if(a==='save'){kSave();return true}
  if(a==='close'){KA.open='';KA.ask='';kalRender();return true}
  if(a==='askw'||a==='askr'||a==='asks'){KA.ask={askw:'delw:'+w,askr:'delr:'+id,asks:'dels:'+id}[a];kalRender();return true}
  kOp((s,t)=>{const r=id&&s.races.find(x=>x.id===id),used=new Set(s.races.flatMap(x=>[x.short,x.sprint&&x.sprint.short])),free=(KGP.find(g=>!used.has(g[3]))||KGP[0])[0];
   if(a==='addr'){const g=kWeeks(s).find(x=>x.w===w);if(!g)return;const nr={id:kId(),name:'',short:'',flag:'',track:'',date:kAdd(g.dates[g.dates.length-1]||g.start,1),time:kStd(s,kAdd(g.dates[g.dates.length-1]||g.start,1)),weekend:w,slot:'',dateLabel:'',weather:'',laps:'',results:[]};kSetGp(nr,free);s.races.push(nr);t.add(w);KA.open=nr.id}
   else if(a==='addw'){const W=kWeeks(s),L=W[W.length-1],st=L?kAdd(L.start,7):kAdd(new Date().toISOString().slice(0,10),7),nw=Math.max(0,...s.races.map(x=>+x.weekend||0))+1;
    const nr={id:kId(),name:'',short:'',flag:'',track:'',date:st,time:kStd(s,st),weekend:nw,slot:'',dateLabel:'',weather:'',laps:'',results:[]};kSetGp(nr,free);s.races.push(nr);t.add(nw);KA.open=nr.id}
   else if(a==='delw'){s.races=s.races.filter(x=>+x.weekend!==w||kHasRes(x));KA.open=''}
   else if(a==='delr'&&r){s.races=s.races.filter(x=>x!==r);t.add(r.weekend);KA.open=''}
   else if(a==='adds'&&r&&!r.sprint){const d=new Date(r.date+'T12:00:00');const sd=kAdd(r.date,d.getDay()===6?1:-1);r.sprint={name:'',track:'',flag:'',short:'',date:sd,time:kStd(s,sd),results:[]};kSetGp(r.sprint,free);t.add(r.weekend);KA.open=r.id+'-s'}
   else if(a==='dels'&&r){delete r.sprint;t.add(r.weekend);KA.open=r.id}
   else if(a==='wup'||a==='wdn'){const mv=kWeeks(s).filter(g=>!g.done),i=mv.findIndex(g=>g.w===w),o=mv[i+(a==='wup'?-1:1)];if(o)kMoveWeek(s,w,o.w,t)}});
  return true}
 const c=e.target.closest('[data-kc]');if(c&&c.closest('#kal')){KA.open=KA.open===c.dataset.kc?'':c.dataset.kc;KA.ask='';kalRender();const o=$('.ka-ed');if(o)o.scrollIntoView({block:'nearest',behavior:ST?'auto':'smooth'});return true}
 return false}
/* Datum und Uhrzeit immer deutsch (TT.MM.JJJJ, 24 Stunden), unabhängig von der Spracheinstellung des Browsers (Wunsch 19.12.2026) */
function kDateF(iso){const ok=/^\d{4}-\d\d-\d\d$/.test(iso||'');
 return`<span class="ka-dt" data-kf="date"><input type="text" inputmode="numeric" maxlength="10" placeholder="TT.MM.JJJJ" autocomplete="off" data-dt="t" value="${ok?iso.slice(8,10)+'.'+iso.slice(5,7)+'.'+iso.slice(0,4):''}"><button type="button" class="ka-cal" data-dt="p" aria-label="Kalender öffnen">${ic('cal')}</button><input type="date" class="ka-nat" tabindex="-1" aria-hidden="true" data-dt="n" value="${ok?iso:''}"></span>`}
function kTOf(s,r,sp){return sp?(r.sprint.time||kStd(s,r.sprint.date||r.date)||r.time||''):(r.time||kStd(s,r.date))}
function kTimeF(t){const v=/^\d\d:\d\d$/.test(t||'')?t:'20:00',h=v.slice(0,2),m=v.slice(3),M=[...new Set([...Array(12)].map((x,i)=>p2(i*5)).concat(m))].sort();
 return`<span class="ka-tm" data-kf="time"><select data-tp="h" aria-label="Stunde">${[...Array(24)].map((x,i)=>`<option ${p2(i)===h?'selected':''}>${p2(i)}</option>`).join('')}</select><b>:</b><select data-tp="m" aria-label="Minute">${M.map(x=>`<option ${x===m?'selected':''}>${x}</option>`).join('')}</select><i>Uhr</i></span>`}
function kVal(f,e){if(f.type==='checkbox')return f.checked;
 if(f.classList.contains('ka-tm'))return f.querySelector('[data-tp=h]').value+':'+f.querySelector('[data-tp=m]').value;
 if(f.classList.contains('ka-dt')){const x=e.target;if(x.dataset.dt==='n')return x.value;const m=/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/.exec(x.value.trim());
  const iso=m?(m[3].length===2?'20'+m[3]:m[3])+'-'+p2(+m[2])+'-'+p2(+m[1]):'',d=iso&&new Date(iso+'T12:00:00'),ok=d&&!isNaN(d)&&d.getDate()===+m[1];x.classList.toggle('bad',!ok);return ok?iso:''}
 return f.value}
D.addEventListener('click',e=>{const b=e.target.closest('[data-dt="p"]');if(!b)return;e.preventDefault();const n=b.parentNode.querySelector('[data-dt="n"]');try{n.showPicker()}catch(x){n.focus()}});
function kaChange(e){const f=e.target.closest('[data-kf]');if(!f||!KA.on)return;const ed=f.closest('[data-ke]');if(!ed)return;const key=ed.dataset.ke,sp=/-s$/.test(key),id=sp?key.slice(0,-2):key;
 kOp((s,t)=>{const r=s.races.find(x=>x.id===id);if(!r)return;const o=sp?r.sprint:r;if(!o)return;const k=f.dataset.kf,v=kVal(f,e);t.add(r.weekend);
  if(k==='gp')kSetGp(o,v);
  else if(k==='date'){if(!/^\d{4}-\d\d-\d\d$/.test(v))return;const a=kStd(s,o.date||r.date),b=kStd(s,v);if(b&&(!o.time||o.time===a))o.time=b;o.date=v;kRegroup(s,r,t)}
  else if(k==='time')o.time=v;
  else if(k==='full'){if(v)r.full=true;else delete r.full}
  else if(k==='laps')r.laps=v?String(Math.max(1,Math.min(99,+v||0))||''):'';
  else r[k]=v})}
function kMerge(remote){const warn=[];KA.base.seasons.forEach(bs=>{const ds=KA.draft.seasons.find(x=>x.id===bs.id),rs=remote.seasons&&remote.seasons.find(x=>x.id===bs.id);if(!ds||!rs)return;
 const bm=new Map(bs.races.map(r=>[r.id,r])),rm=new Map(rs.races.map(r=>[r.id,r]));
 ds.races.forEach(d=>{const b=bm.get(d.id),m=rm.get(d.id);
  if(!b){const nn=kClone(d);if(m)nn.id=kId();rs.races.push(nn);return}
  if(!m)return;
  KF.forEach(f=>{if(!kEq(d[f],b[f])){if(d[f]===undefined)delete m[f];else m[f]=d[f]}});
  if(d.sprint&&!b.sprint){m.sprint=m.sprint||{results:[]};KSF.forEach(f=>{if(d.sprint[f]!==undefined)m.sprint[f]=d.sprint[f]})}
  else if(!d.sprint&&b.sprint){if(m.sprint&&m.sprint.results&&m.sprint.results.length)warn.push('Der Sprint bei '+kGpName(m,false)+' hat inzwischen Ergebnisse und wurde nicht entfernt.');else delete m.sprint}
  else if(d.sprint&&b.sprint){m.sprint=m.sprint||{results:[]};KSF.forEach(f=>{if(!kEq(d.sprint[f],b.sprint[f])){if(d.sprint[f]===undefined)delete m.sprint[f];else m.sprint[f]=d.sprint[f]}})}});
 bs.races.forEach(b=>{if(ds.races.some(x=>x.id===b.id))return;const i=rs.races.findIndex(x=>x.id===b.id);if(i<0)return;if(kHasRes(rs.races[i])){warn.push(kGpName(rs.races[i],false)+' hat inzwischen Ergebnisse und wurde nicht gelöscht.');return}rs.races.splice(i,1)})});
 return warn}
const kProj=raw=>raw.seasons.map(s=>({id:s.id,races:s.races.map(r=>{const n={id:r.id};KF.forEach(f=>{if(r[f]!==undefined)n[f]=r[f]});if(r.sprint){n.sprint={};KSF.forEach(f=>{if(r.sprint[f]!==undefined)n.sprint[f]=r.sprint[f]})}return n})}));
async function kSaveLL(){KA.busy=true;KA.err='';kalRender();
 try{const at=await sbTok();if(!at)throw new Error('Dein Login in Mein Bereich ist abgelaufen. Bitte Mein Bereich einmal öffnen, dann hier speichern.');
  const r=await fetch(SB_URL+'/rest/v1/rpc/kalender_speichern',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+at,'Content-Type':'application/json'},body:JSON.stringify({p_base:kProj(KA.base),p_draft:kProj(KA.draft)})}).catch(()=>null);
  if(!r)throw new Error('Keine Verbindung zum Server. Bitte nochmal versuchen.');
  const j=await r.json().catch(()=>null);
  if(!r.ok)throw new Error(r.status===401?'Dein Login in Mein Bereich ist abgelaufen. Bitte Mein Bereich einmal öffnen, dann hier speichern.':(j&&j.message)||'Speichern hat nicht geklappt ('+r.status+').');
  /* Die Website holt gespeicherte, noch nicht übernommene Änderungen beim Laden selbst (site/abgleich.js) */
  try{sessionStorage.setItem('gfl-kal-saved','Gespeichert. Die Änderung ist sofort für alle sichtbar, die die Seite neu laden.')}catch(_){}
  KA.on=false;KA.busy=false;location.reload()}
 catch(x){KA.busy=false;KA.err=x.message||'Speichern hat nicht geklappt.';kalRender()}}
async function kSave(){if(KA.busy||!kDiff())return;const tok=kTok();if(!tok&&LL.n)return kSaveLL();if(!tok){KA.err='Nicht angemeldet. Bitte erst im Stewards-Büro anmelden.';kalRender();return}
 KA.busy=true;KA.err='';kalRender();const H={Authorization:'Bearer '+tok,Accept:'application/vnd.github+json'};
 try{for(let n=0;n<3;n++){const g=await fetch(KGH+'/contents/daten.json?ref=main',{headers:H,cache:'no-store'});
   if(!g.ok)throw new Error(g.status===401||g.status===403?'Dein Stewards-Login ist abgelaufen. Bitte im Stewards-Büro neu anmelden.':'Die Ligadaten konnten nicht geladen werden ('+g.status+').');
   const j=await g.json(),remote=JSON.parse(kDec(j.content)),warn=kMerge(remote),txt=JSON.stringify(remote,null,1)+'\n';
   const res=await fetch(KGH+'/contents/daten.json',{method:'PUT',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({message:'Kalender bearbeitet ('+kDiff()+' Änderungen, über die Website)',content:kEnc(txt),sha:j.sha,branch:'main'})});
   if(res.ok){try{sessionStorage.setItem('gfl-dat-pending',JSON.stringify({t:Date.now(),j:txt}));sessionStorage.setItem('gfl-kal-saved',(warn.length?warn.join(' ')+' ':'')+'Für alle Besucher ist die Änderung in etwa zwei bis fünf Minuten sichtbar.')}catch(_){}
    KA.on=false;KA.busy=false;location.reload();return}
   if(res.status!==409&&res.status!==422)throw new Error('Speichern hat nicht geklappt ('+res.status+').')}
  throw new Error('Gerade hat jemand anderes gespeichert. Bitte nochmal auf Speichern drücken.')}
 catch(x){KA.busy=false;KA.err=x.message||'Speichern hat nicht geklappt.';kalRender()}}
D.addEventListener('change',kaChange);
D.addEventListener('dragstart',e=>{if(!KA.on||!e.target.closest)return;const c=e.target.closest('[data-kc][draggable]'),w=!c&&e.target.closest('[data-kw][draggable]');if(!c&&!w)return;
 KA.drag=c?{t:'c',k:c.dataset.kc}:{t:'w',w:+w.dataset.kw};e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain','gfl')}catch(_){}(c||w).classList.add('ka-dragging');e.stopPropagation()});
D.addEventListener('dragover',e=>{if(!KA.on||!KA.drag||!e.target.closest)return;const tg=KA.drag.t==='c'?e.target.closest('[data-kc]'):e.target.closest('[data-kw]');
 $$('.ka-over').forEach(x=>x!==tg&&x.classList.remove('ka-over'));if(!tg||tg.classList.contains('dn')||tg.classList.contains('ka-lock')||tg.classList.contains('ka-dragging'))return;e.preventDefault();e.dataTransfer.dropEffect='move';tg.classList.add('ka-over')});
D.addEventListener('drop',e=>{if(!KA.on||!KA.drag)return;const dg=KA.drag;KA.drag=null;e.preventDefault();
 if(dg.t==='c'){const tg=e.target.closest('[data-kc]');if(tg&&!tg.classList.contains('dn')&&tg.dataset.kc!==dg.k)kSwap(dg.k,tg.dataset.kc);else kalRender()}
 else{const tg=e.target.closest('[data-kw]');if(tg&&+tg.dataset.kw!==dg.w)kOp((s,t)=>kMoveWeek(s,dg.w,+tg.dataset.kw,t));else kalRender()}});
D.addEventListener('dragend',()=>{KA.drag=null;$$('.ka-over,.ka-dragging').forEach(x=>x.classList.remove('ka-over','ka-dragging'))});

/* ---------- Fahrer ---------- */
const bwSort=(x,y)=>{const a=BW[x]?BW[x].sc:-1,b=BW[y]?BW[y].sc:-1;return b-a||nm(x).localeCompare(nm(y),'de')};
function pgFahrer(){return head('Fahrer','Das Feld',`Alle ${ROSTER.length} Fahrer der GFL für Saison 2, sortiert nach ihrer Fahrer-Bewertung. Oben die Stammfahrer, darunter Ersatz- und Gastfahrer. Klick öffnet das Profil.`,'can_h',bwTabs(''))+
 `<section class="wrap" id="fgrid"></section>`}
const career=id=>{const o={pts:0,w:0,pod:0,st:0,pl:0,fl:0,dnf:0,fin:0,sumP:0,q:[],spW:0,dotd:0,ot:0,clean:0,best:0,bestR:null,seasons:[]};
 ORDER.forEach(sid=>{const r=SR(sid).find(x=>x.id===id),e=EX(sid,id);if(!r||!e||(!r.st&&!r.pts&&!e.spSt))return;o.seasons.push({sid,r,e});o.pts+=r.pts;o.w+=r.w;o.pod+=r.pod;o.st+=r.st;o.pl+=e.pl;o.fl+=e.fl;o.dnf+=e.dnf;o.fin+=e.fin;o.sumP+=e.sumP;o.q.push(...e.q);o.spW+=e.spW;o.dotd+=e.dotd;o.ot+=e.ot;o.clean+=e.clean;
  if(e.best&&(!o.best||e.best<o.best)){o.best=e.best;o.bestR=sid+'/'+e.bestR}});return o};
function frRender(){const el=$('#fgrid');if(!el)return;const C=Object.fromEntries(ROSTER.map(id=>[id,career(id)]));
 const sec=[['stamm','Stammfahrer','Die festen Fahrer der Teams in Saison 2'],['ersatz','Ersatzfahrer','Springen ein, wenn ein Stammfahrer fehlt'],['','Gastfahrer und Ehemalige','Sind schon GFL-Rennen gefahren']];
 let n=0;el.innerHTML=sec.map(([r,t,s])=>{const a=ROSTER.filter(id=>(role(id)||'')===r).sort(bwSort);if(!a.length)return'';
  return`<div class="fsec"><div class="fsec-h"><h2>${t}</h2><span>${a.length} Fahrer · ${s}</span></div><div class="fgrid">${a.map(id=>{const c=C[id],b=BW[id];n++;
  return`<a class="dc tilt" href="#fahrer/${id}" style="--tc:${tc(dTeam(id))};--i:${Math.min(n,20)}"><div class="dc-t">${av(id,'lg')}${b?ring(b.sc,fN(b.sc),'sm'):'<span class="dc-nb">neu</span>'}</div><h3>${esc(nm(id))}</h3><p>${esc(tn(sTeam('s2',id)))} · ${roleTxt(id)}</p>
 <div class="dc-s"><div><b>${MW[id]!=null?fN(MW[id],1):'–'}</b><small>Mio. € Wert</small></div><div><b>${fP(c.pts)}</b><small>Punkte</small></div><div><b>${c.w}</b><small>Siege</small></div></div></a>`}).join('')}</div></div>`}).join('')||'<div class="empty"><p>Noch keine Fahrer.</p></div>';tilt(el)}
function pgDriver(id){if(!NAME[id])return`<section class="wrap"><div class="card empty"><h3>Fahrer nicht gefunden</h3><p><a class="lnk" href="#fahrer">Zur Fahrerliste ${ic('arrow')}</a></p></div></section>`;
 const t=sTeam('s2',id)||dTeam(id),c=career(id),b=BW[id],tr=b?tierOf(b.sc):null,m=MW[id];
 const rk=Object.keys(MW).sort((x,y)=>MW[y]-MW[x]).indexOf(id)+1,brk=b?G.bew.f.indexOf(b)+1:0,pt=penTot[id]||0;
 const avgP=c.fin?c.sumP/c.fin:0,avgQ=c.q.length?c.q.reduce((s,x)=>s+x,0)/c.q.length:0,ppr=c.st?c.pts/c.st:0,fq=c.st?c.fin/c.st*100:0,br=c.bestR&&RK[c.bestR];
 const kp=(href,k,v,sub,cls='')=>`<a class="card dk ${cls}" ${href?`href="${href}"`:''}><span>${k}</span><b>${v}</b><small>${sub}</small>${href?`<i class="dk-go">${ic('arrow')}</i>`:''}</a>`;
 return`<header class="dp-h" style="--tc:${tc(t)};--img:url('${px(['can_f','esp_g','can_i','esp_e','can_h','esp_c','can_k','esp_f'][hash(id)%8])}')"><div class="dp-bg"></div><div class="dp-in"><a class="dp-back" href="#fahrer">${ic('back')}Alle Fahrer</a>
 <div class="dp-row">${av(id,'xxl')}<div><span class="tag">${esc(tn(t))} · Saison 2 · ${roleTxt(id)}</span><h1>${esc(nm(id))}</h1><p>${c.seasons.length?c.seasons.map(x=>esc(SE[x.sid].name)+' P'+x.r.pos).join(' · '):'Noch kein GFL-Rennen gefahren'}</p></div></div></div></header>
 <section class="wrap dp">
 <div class="dk-g">${kp(m!=null?'#markt/'+id:'','Marktwert',m!=null?fN(m,1)+' Mio. €':'–',m!=null?`Platz ${rk} von ${Object.keys(MW).length}`:'noch nicht bewertet','k-mw')}
 ${kp(b?'#bewertung/'+id:'','Fahrer-Bewertung',b?fN(b.sc)+'<small> / 100</small>':'–',b?`${esc(tr[1])} · Platz ${brk} von ${G.bew.f.length}`:'noch nicht bewertet','k-bw')}
 ${kp('','Punkte gesamt',fP(c.pts),`${c.st} Starts in ${c.seasons.length} ${c.seasons.length===1?'Saison':'Saisons'}`)}
 ${kp('','Siege · Podien',c.w+' · '+c.pod,`${c.pl} Poles · ${c.fl} schnellste Runden`)}</div>
 <div class="dp-g">
 <div class="card dp-c dp-avg"><div class="c-h"><h3>${ic('gauge')}Im Schnitt</h3><span class="xmu">alle Hauptrennen</span></div><div class="avg">
 ${[[avgP?fN(avgP,1):'–','Ø Zielplatz',avgP?Math.max(4,100-(avgP-1)*5):0],[avgQ?fN(avgQ,1):'–','Ø Startplatz',avgQ?Math.max(4,100-(avgQ-1)*5):0],[c.st?fN(ppr,1):'–','Ø Punkte pro Rennen',Math.min(100,ppr/25*100)],[c.st?fN(fq,0)+' %':'–','Zielankünfte',fq]].map(([v,k,p])=>`<div>${ring(p,v)}<span>${k}</span></div>`).join('')}</div>
 <ul class="facts"><li><span>Bestes Ergebnis</span><b>${c.best?'Platz '+c.best+(br?' · '+esc(gp(br))+' ('+esc(SE[br.sid].name)+')':''):'–'}</b></li><li><span>Ausfälle</span><b>${c.dnf}</b></li><li><span>Sprintsiege</span><b>${c.spW}</b></li><li><span>Fahrer des Tages</span><b>${c.dotd}×</b></li><li><span>Sauberster Fahrer</span><b>${c.clean}×</b></li><li><span>Meiste Überholungen</span><b>${c.ot}×</b></li><li><span>Strafpunkte</span><b>${pt}</b></li></ul></div>
 <a class="card dp-c dp-bw" ${b?`href="#bewertung/${id}"`:''}><div class="c-h"><h3>${ic('star')}Fahrer-Bewertung</h3>${b?`<span class="tier t${tr[0]}">${tr[0]}</span>`:''}</div>
 ${b?`<div class="bwx">${ring(b.sc,fN(b.sc),'lg')}<div class="bw-bars v">${G.bew.skala.map(([k,n,mx])=>`<i><small>${n}</small><u><em style="width:${(b.a[k]/mx*100).toFixed(0)}%"></em></u><b>${fN(b.a[k])}<small>/${mx}</small></b></i>`).join('')}</div></div>
 ${b.k?`<p class="bw-kr">${esc(b.k)}</p>`:''}<span class="lnk">Ganze Bewertung ansehen ${ic('arrow')}</span>`:'<p class="xmu">Dieser Fahrer wurde noch nicht bewertet. Bewertet wird nach jedem Rennen, nur Fahren und Fehler.</p>'}</a>
 <div class="card dp-c dp-ss"><div class="c-h"><h3>${ic('trophy')}Saisons</h3></div>${c.seasons.length?c.seasons.slice().reverse().map(({sid,r,e})=>`<div class="ssn"><div class="ssn-h"><b>${esc(SE[sid].name)}</b><span>Platz ${r.pos} · ${fP(r.pts)} Punkte</span>${sTeam(sid,id)&&!SE[sid].noTeams?`<em style="--tc:${tc(sTeam(sid,id))}"><i></i>${esc(tn(sTeam(sid,id)))}</em>`:''}</div><div class="kpi">${[['Siege',r.w],['Podien',r.pod],['Poles',e.pl],['Schn. Runden',e.fl],['Starts',r.st],['Ø Platz',e.fin?fN(e.sumP/e.fin,1):'–']].map(([k,v])=>`<div><b>${v}</b><span>${k}</span></div>`).join('')}</div></div>`).join(''):'<p class="xmu">Noch keine Rennen in der GFL gefahren.</p>'}</div>
 </div><div class="dp-f"><a class="btn" href="${BER('mkt')}">${ic('chart')}In der Fahrerbörse handeln</a><a class="btn gh" href="#tabelle">${ic('trophy')}Zur Tabelle</a></div></section>`}

/* ---------- Rennen (Vorschau und Ergebnis) ---------- */
function openRace(key){const r=RK[key];if(!r)return;const t=TK(r.tk),d=rt(r),l=lapsOf(r),s=SE[r.sid],fut=!done(r),dist=distF(r);
 const aw=[['Pole',r.pole,r.poleTime],['Schnellste Runde',r.fl,r.flTime],['Fahrer des Tages',r.dotd],['Meiste Überholungen',r.ot],['Sauberster Fahrer',r.clean]].filter(x=>x[1]);
 /* Driver of the Day wird per Abstimmung ermittelt: Ergebnis steht schon, in der Woche nach dem Rennen „Abstimmung läuft“ */
 const dv=!fut&&!r.sp&&!r.dotd&&r.date&&Date.now()-new Date(r.date+'T12:00:00')<7*864e5;
 const sib=s.races.filter(x=>x.we===r.we&&x!==r);
 overlay('md',`<div class="rm-h" style="--img:url('${px(POOL[r.tk]?POOL[r.tk][0]:ALLP[hash(key)%ALLP.length])}')">${trk(r.tk,'rm-trk run',{cars:[{c:'#fff',r:4}]})}<div><span class="tag">${esc(s.name)} · Wochenende ${r.we} · ${rLabel(r)}</span><h2>${esc(r.sp?'Sprint '+gpS(r):r.name)}</h2><p>${dlong(d)} ${d.getFullYear()} · ${hh(d)} Uhr · ${esc(t.n[1]||r.track)}</p><div class="bdg">${badge(r)}</div>${fut&&d>Date.now()?cd(d.getTime(),'mid'):''}</div></div>
 <div class="rm-f">${[['Strecke',esc(t.n[0]||r.track)],['Länge',t.km?fN(t.km,3)+' km':'–'],['Kurven',t.ku||'–'],['DRS-Zonen',t.drs||'–'],['Runden',l||'–'],['Distanz',r.sp?'ca. 100 km':l&&TK(r.tk).rd?Math.round(l/TK(r.tk).rd*100)+' %':'–']].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
 ${fut?`<div class="rm-x"><div><h4>${ic('route')}Strategie</h4><p>${esc(t.st||'Folgt.')}</p></div><div><h4>${ic('bolt')}Überholen</h4><p>${esc(t.ub||'Folgt.')}</p></div><div><h4>${ic('drop')}Reifen</h4><p>Verschleiß: ${esc(t.rf||'–')}</p></div></div>
 <div class="rm-wx" id="rmwx" data-key="${key}"></div>
 <div class="rm-a"><button class="btn pri" data-act="ics" data-key="${key}">${ic('cal')}In den Kalender eintragen</button></div>`
 :`<div class="rm-r"><table class="tbl sm"><thead><tr><th>Pos</th><th>Fahrer</th><th>Zeit / Abstand</th><th>Beste Runde</th></tr></thead><tbody>${r.res.map(x=>`<tr data-href="#fahrer/${x[0]}" style="--tc:${tc(x[1]||dTeam(x[0]))}"><td class="pos"><b>${x[4]||x[2]}</b></td><td class="dn"><a href="#fahrer/${x[0]}">${av(x[0],'sm')}<span>${esc(nm(x[0]))}${s.noTeams&&!x[1]?'':`<small>${esc(tn(x[1]))}</small>`}</span></a></td><td>${esc(x[4]?({DNS:'Nicht gestartet',DSQ:'Disqualifiziert'}[x[4]]||'Ausgefallen'):x[3]||(x[2]===1?'Sieger':''))}</td><td>${esc(x[5])}</td></tr>`).join('')}</tbody></table></div>
 ${(aw.length||dv)?`<div class="aw">${aw.map(([k,id,tm])=>`<a href="#fahrer/${id}">${av(id,'sm')}<span><small>${k}</small>${esc(nm(id))}${tm?' · '+esc(tm):''}</span></a>`).join('')}${dv?'<a class="aw-v" aria-disabled="true"><span><small>Fahrer des Tages</small>Abstimmung läuft</span></a>':''}</div>`:''}`}
 ${sib.length?`<div class="rm-sib"><small>Am selben Wochenende</small>${sib.map(x=>`<a data-race="${x.key}">${esc(gp(x))}<span>${dd(rt(x))}</span></a>`).join('')}</div>`:''}`);
 if(fut&&(rt(r)-Date.now())<7*864e5)rmWx(r)}
function rmWx(r){const t=TK(r.tk);if(t.lat==null)return;const el=$('#rmwx');if(!el)return;el.innerHTML='<p class="xmu">Wetter für den Rennstart wird geladen …</p>';
 fetch(`https://api.open-meteo.com/v1/forecast?latitude=${t.lat}&longitude=${t.lon}&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,is_day&timezone=auto&forecast_days=7`).then(x=>x.json()).then(d=>{const e=$('#rmwx');if(!e)return;
  const off=(d.utc_offset_seconds||0)*1e3,H=d.hourly,ts=rt(r).getTime();let bi=-1,bd=1e15;H.time.forEach((x,i)=>{const q=Math.abs(Date.parse(x+':00Z')-off-ts);if(q<bd){bd=q;bi=i}});if(bi<0||bd>54e5){e.innerHTML='';return}
  const[w,i]=WMO(H.weather_code[bi],H.is_day&&H.is_day[bi]===0);e.innerHTML=`<div class="rwx">${ic(i)}<b>${Math.round(H.temperature_2m[bi])}°</b><span>Echtes Wetter an der Strecke zum Rennstart: ${w} · Regenrisiko ${H.precipitation_probability[bi]??0} % · Wind ${Math.round(H.wind_speed_10m[bi])} km/h</span><small>Open-Meteo</small></div>`}).catch(()=>{const e=$('#rmwx');if(e)e.innerHTML=''})}
function ics(key){const r=RK[key],d=rt(r),e=new Date(d.getTime()+2*36e5),f=x=>x.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GFL//Website//DE','BEGIN:VEVENT','UID:'+key.replace('/','-')+'@germanformulaleague.com','DTSTAMP:'+f(new Date()),'DTSTART:'+f(d),'DTEND:'+f(e),'SUMMARY:GFL '+(r.sp?'Sprint ':'')+r.name,'LOCATION:'+r.track,'END:VEVENT','END:VCALENDAR'].join('\r\n');
 const a=D.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));a.download='GFL '+gp(r)+'.ics';a.click();toast('Kalendereintrag erstellt: '+esc(gp(r)))}

/* ---------- News ---------- */
const NW={q:'',f:'all'};
function pgNews(){return head('News','Paddock Magazin · Racing News','Das GFL Paddock Magazin, die Racing News vom TikTok-Kanal und ein Bericht zu jedem Rennen. Klick öffnet den ganzen Artikel.','esp_f')+
 `<section class="wrap"><div class="bar">${seg('nw-f',[['all','Alle'],['mag','Paddock Magazin'],['tt','Racing News'],['rb','Rennberichte']],NW.f)}<label class="srch wide">${ic('search')}<input id="nw-q" placeholder="Suchen, z. B. Fabio, Transfer, Miami" value="${esc(NW.q)}" autocomplete="off"></label></div><div id="news"></div></section>`}
function nwRender(){const el=$('#news');if(!el)return;const q=NW.q.toLowerCase(),L=NEWS.filter(a=>(NW.f==='all'||a.src===NW.f)&&(!q||JSON.stringify(a).toLowerCase().includes(q)));
 el.innerHTML=L.length?`<div class="nw">${L.map((a,k)=>newsCard(a,'nwc tilt'+(k===0&&!q?' feat':''))).join('')}</div>`:'<div class="card empty"><p>Nichts gefunden.</p></div>';tilt(el)}
function openNews(id){const i=NI[id],a=NEWS[i];if(!a)return;if(a.src==='rb'){openRace(a.race);return}
 const nb=NEWS.filter(x=>x.src!=='rb'),j=nb.indexOf(a);
 overlay('md mag',`<div class="mg-h ${a.gold?'gold':''}" style="--img:url('${px(a.img)}')"><span class="tag">${a.src==='mag'?'GFL Paddock Magazin'+(a.no?' · Ausgabe '+a.no:''):'GFL Racing News · TikTok'} · ${deDate(a.date)}</span>${a.kick?`<em class="mg-k">${esc(a.kick)}</em>`:''}<h2>${esc(a.ha)} <span>${esc(a.hb)}</span></h2><p>${esc(a.sub)}</p>${a.gold&&a.bild?`<img class="mg-cup" src="${esc(a.bild)}" alt="">`:''}</div>
 <div class="mg-b">${a.intro?`<p class="lead">${esc(a.intro)}</p>`:''}${a.zahlen&&a.zahlen.length?`<div class="mg-z">${a.zahlen.map(z=>`<div><b>${esc(z.z)}</b><span>${esc(z.l||z.k||'')}</span></div>`).join('')}</div>`:''}
 ${a.sec.map(s=>`${s.h?`<h3 class="mg-sh">${esc(s.h)}</h3>`:''}${s.items.map(it=>`<article>${it.tag?`<span class="mtag t-${esc(it.tag.toLowerCase().replace(/[^a-zäöü]/g,''))}">${esc(it.tag)}</span>`:''}${it.h?`<h4>${esc(it.h)}</h4>`:''}<p>${esc(it.t)}</p></article>`).join('')}`).join('')}
 ${a.fz?`<div class="mg-fz"><b>Fazit</b><p>${esc(a.fz)}</p></div>`:''}${a.tiktok?`<a class="btn" href="${esc(a.tiktok)}" target="_blank" rel="noopener">${ic('ext')}Original auf TikTok ansehen</a>`:''}
 ${a.src==='tt'?'<p class="xnote">Racing News vom offiziellen TikTok-Kanal, gestaltet von JokerFinn06. Texte von den Zeitungsbildern übernommen.</p>':'<p class="xnote">Das Paddock Magazin erscheint montags, mittwochs und freitags, dazu Vorschau und Fazit zu jedem Rennwochenende.</p>'}
 <div class="mg-n">${j>0?`<a class="btn" href="#news/${esc(nb[j-1].id)}">${ic('back')}Neuere Ausgabe</a>`:'<span></span>'}${j<nb.length-1?`<a class="btn" href="#news/${esc(nb[j+1].id)}">Ältere Ausgabe ${ic('arrow')}</a>`:''}</div></div>`,()=>{if(/^#news\//.test(location.hash))history.replaceState(null,'','#news')})}

/* ---------- Mehr ---------- */
const MH={o:{}};
function pgMehr(){const T=(o,k=0)=>`<a class="mh-t tilt ${o.cls||''}" href="${o.href}" style="--c:${o.c};--k:${k}"${o.ext?' target="_blank" rel="noopener"':''}>${o.img?`<img class="mh-img ${o.fit?'fit':''}" src="${o.img}" alt="" loading="lazy">`:''}<i class="mh-i">${ic(o.i)}</i><b>${o.t}</b><span>${o.p}</span>${o.x?`<em class="mh-x">${o.x}</em>`:''}<u>${ic(o.ext?'ext':'arrow')}</u></a>`;
 const grp=(t,s,a,cls='')=>`<div class="mh-sec"><h2 class="mh-h">${t}<small>${s}</small></h2><div class="mh-g ${cls}">${a.map(o=>T(o)).join('')}</div></div>`;
 /* Aufklappbare Gruppe: Kopf mit Bild, Inhalt fährt beim Klick animiert aus (Zustand bleibt beim Zurückkommen) */
 const acc=(k,t,s,i,c,img,a)=>`<div class="acc${MH.o[k]?' open':''}" data-acc="${k}" style="--c:${c}"><button type="button" class="acc-h" aria-expanded="${MH.o[k]?'true':'false'}"><img class="acc-img" src="${img}" alt="" loading="lazy"><i class="mh-i">${ic(i)}</i><span class="acc-t"><b>${t}</b><small>${s}</small><span class="acc-c">${a.map(o=>`<em>${o.t}</em>`).join('')}</span></span><u class="acc-x">${ic('down')}</u></button><div class="acc-b"><div><div class="mh-g">${a.map((o,j)=>T(o,j)).join('')}</div></div></div></div>`;
 const b=bstate(),mvTop=G.mw.f.slice().sort((x,y)=>y[2]-x[2])[0],bTop=G.bew.f[0],pc=Object.values(G.pen).reduce((s,a)=>s+a.length,0),nx=ROADMAP.find(x=>x[0]>=isoToday()),lead=SRs(CUR)[0],nd=rt(NEXT);
 return head('Alle Bereiche','Mehr','Alles, was es auf der GFL-Website gibt: Liga-Daten, Mein Bereich und die Community.','esp_e')+`<section class="wrap mh">
 <div class="mh-sec"><h2 class="mh-h">Liga<small>Zum Aufklappen antippen</small></h2>
 ${acc('rennen','Nächstes Rennen',`${esc(gp(NEXT))} · ${dayWord(nd)} ${hh(nd)} Uhr`,'flag','#e10600',px('can_i'),[
  {t:'Wetter',p:'Echte Vorhersage für die Strecken der nächsten Rennen, Stunde für Stunde',i:'sun',href:'#wetter',c:'#38bdf8',cls:'big',img:px('mia_a'),x:'Live von Open-Meteo'},
  {t:'Tabelle',p:'Fahrer, Teams, Ergebnis-Matrix und Auszeichnungen',i:'trophy',href:'#tabelle',c:'#e10600',x:lead?esc(nm(lead.id))+' führt':''},
  {t:'Marktwerte',p:'Was jeder Fahrer wert ist, mit Verlauf',i:'chart',href:'#markt',c:'#22c55e',x:mvTop?esc(mvTop[1])+' · '+fN(mvTop[2],1)+' Mio.':''},
  {t:'Fahrer-Bewertung',p:'Tempo, Rennvermögen, Konstanz, Sauberkeit',i:'star',href:'#bewertung',c:'#f59e0b',x:bTop?'Spitze: '+esc(nm(bTop.id))+' '+fN(bTop.sc):''},
  {t:'Strafen',p:'Strafpunkte, Vorfälle und Strafkatalog',i:'shield',href:'#strafen',c:'#f97316',x:pc+' Vorfälle'}])}
 ${acc('kalender','Kalender',S2T>Date.now()?`${esc(NS.name)} · Saison 2 ab ${dlong(new Date(S2T))}`:'Alle Wochenenden, Fahrer und Rekorde','cal','#ef4444',px('can_j'),[
  {t:'Kalender',p:'Alle Wochenenden, Sprints und Startzeiten',i:'cal',href:'#kalender',c:'#ef4444',cls:'big',img:px('can_g')},
  {t:'Fahrer',p:'Alle Profile mit Bewertung und Marktwert',i:'helmet',href:'#fahrer',c:'#3b82f6',x:ROSTER.length+' Fahrer'},
  {t:'News',p:'Paddock Magazin, Racing News und Rennberichte',i:'news',href:'#news',c:'#a855f7'},
  {t:'Hall of Fame',p:'Meister, Streckenrekorde und ewige Bestenlisten',i:'trophy',href:'#rekorde',c:'#eab308',x:'Meister S1: '+esc(nm((SRs('s1')[0]||{}).id||''))},
  {t:'Roadmap',p:'Was bis zum Ende von Saison 2 kommt',i:'route',href:'roadmap/GFL_Roadmap.webp',c:'#06b6d4',ext:1,x:nx?'Als Nächstes: '+esc(nx[1]):''}])}</div>
 ${grp('Mein Bereich',b.me?'Angemeldet als '+esc(b.me):'Mit Zugangscode als Fahrer anmelden, nur Spielgeld',[
  {t:'Übersicht',p:'Konto, Vermögen, Gehalt, dein Marktwert, Tresor, Fahrerlager und Teamchef',i:'gauge',href:BER('acc'),c:'#8b5cf6',cls:'big',img:BI('h_dub_ext'),x:b.cash!=null?mio(b.cash):'Anmelden'},
  {t:'Shop',p:'Villen, Autos, Uhren und Extras',i:'cart',href:BER('shop'),c:'#a855f7',img:BI('c_911'),fit:1},
  {t:'Zuhause',p:'Haus, Garage und Trophäenschrank',i:'home',href:BER('home'),c:'#6366f1'},
  {t:'Börse',p:'Fahrer-Aktien kaufen und verkaufen',i:'chart',href:BER('mkt'),c:'#14b8a6'},
  {t:'Trophäen',p:'Erfolge und Medaillen sammeln',i:'trophy',href:BER('hub'),c:'#f59e0b',img:BI('t_bel'),fit:1},
  {t:'Rangliste',p:'Die reichsten Fahrer der Liga',i:'star',href:BER('rank'),c:'#ec4899'}],'mb')}

 ${grp('Community','Videos, Clips, Livestreams und der Liga-Server',[
  {t:'Discord',p:'Anmeldung, Absprachen, Ergebnisse und Rennleitung. Hier läuft die Liga.',i:'chat',href:'https://discord.gg/K2BtH2Ebwy',c:'#5865f2',ext:1,cls:'big',img:px('esp_d'),x:'Server beitreten'},
  {t:'YouTube',p:'Rennvideos, Highlights und Shorts',i:'play',href:'https://www.youtube.com/@GermanFormulaLeague',c:'#ff0033',ext:1},
  {t:'TikTok',p:'Ergebnisse, Zeitungen und Clips',i:'play',href:'https://www.tiktok.com/@germanformulaleague0',c:'#25c2d4',ext:1},
  {t:'Socials',p:'Alle Kanäle der Liga und der Fahrer',i:'live',href:'#socials',c:'#f43f5e'},
  {t:'Unterstützen',p:'Die Liga freiwillig über Ko-fi unterstützen',i:'heart',href:'#support',c:'#ff5e5b'}])}
 ${grp('Verwaltung und Rechtliches','',[{t:'Stewards-Büro',p:'Ergebnisse, Strafen und Bewertungen eintragen',i:'lock',href:'stewards.html#verwaltung',c:'#94a3b8',x:'Nur Rennleitung'},{t:'Impressum',p:'Anbieter und Kontakt',i:'info',href:'#impressum',c:'#64748b'},{t:'Datenschutz',p:'Welche Daten wofür verarbeitet werden',i:'shield',href:'#datenschutz',c:'#64748b'}],'sm')}</section>`}

/* ---------- Wetter: Radar mit Wolken und Regen (site/radar.js), Daten von Open-Meteo, erst beim Öffnen geladen ---------- */
const WX={r:null};
const WMO=(c,n)=>c===0?['Klar',n?'moon':'sun']:c<=2?['Leicht bewölkt',n?'moon':'sun']:c===3?['Bewölkt','cloud']:c<=48?['Nebel','cloud']:c<=57?['Nieselregen','drop']:c<=67?['Regen','drop']:c<=77?['Schnee','cloud']:c<=82?['Schauer','drop']:['Gewitter','bolt'];
const RD=()=>window.GFLRadar;
function wxRaces(){return ALL.filter(r=>!done(r)&&rt(r).getTime()+3*36e5>Date.now()&&G.tracks[r.tk]&&G.tracks[r.tk].lat!=null).slice(0,8)}
function pgWetter(){const L=wxRaces();if(!L.some(r=>r.key===WX.r))WX.r=L[0]?L[0].key:null;
 return head('Wetter','Wetterradar live','Echte Vorhersage für die Strecken der nächsten Rennen. Weiß sind Wolken, Blau ist Regen. Gezeigt wird das Wetter rund um die offizielle F1-Startzeit vor Ort, damit die Ligaleitung weiß, was sie in F1 25 einstellt.','mia_b')+
 `<section class="wrap">${!RD()||!L.length?'<div class="card empty"><p>Gerade ist kein Rennen mit Wetterdaten geplant.</p></div>':
 `<div class="wxr drag">${L.map(r=>`<button type="button" class="wxr-c${r.key===WX.r?' on':''}" data-wxr="${r.key}">${trk(r.tk,'wxr-t')}<span class="wxr-n"><b>${esc(gp(r))}</b><small>${dd(rt(r))} · ${esc(TK(r.tk).n[1]||TK(r.tk).n[0])}</small></span><span class="wxr-v" data-wxv="${r.key}"><small>lädt …</small></span></button>`).join('')}</div>
 <div id="wxmap" class="wxmap"></div><div id="wx" class="wx"></div><p class="xnote">Rennwetter heißt: Wetter zur offiziellen F1-Startzeit der Strecke in Ortszeit am Renntag (Rennen anderthalb Stunden ab Start), nicht zur GFL-Startzeit. Die Vorhersage reicht 15 Tage weit. Wetterdaten: Open-Meteo.com (CC BY 4.0), Karte: OpenStreetMap.</p>`}</section>`}
function wxRender(){if(!RD()||!$('#wxmap'))return;const L=wxRaces(),R=RK[WX.r];if(!R)return;
 L.forEach(r=>RD().point(r.tk).then(d=>{const el=$(`[data-wxv="${r.key}"]`);if(!el)return;if(!d){el.innerHTML='<small>nicht verfügbar</small>';return}
  const w=RD().atRace(d,r.date,r.tk);el.innerHTML=w?`${RD().icon(w.k,w.day)}<b>${Math.round(w.t)}°</b><small>${w.game}</small>`:`<small>Vorhersage ab ${RD().from(r.date,r.tk)}</small>`}));
 wxShow(R)}
function wxShow(R){const m=$('#wxmap'),el=$('#wx');if(!m||!el)return;const t=TK(R.tk);
 m.innerHTML=RD().html({k:R.tk,title:gp(R),track:t.n[0],date:R.date});RD().mount(m.querySelector('.wr'),{k:R.tk,date:R.date,track:t.n[0]});
 el.innerHTML='<div class="card empty">Wetter wird geladen …</div>';
 Promise.all([RD().point(R.tk),RD().qh(R.tk,R.date)]).then(([d,q])=>{if(WX.r!==R.key||!$('#wx'))return;if(!d){$('#wx').innerHTML='<div class="card empty">Die Wetterdaten konnten gerade nicht geladen werden. Versuch es gleich nochmal.</div>';return}wxDraw(d,q,R,t)})}
function wxDraw(d,q,R,t){const H=d.hourly,c=d.current||{},w=RD().atRace(d,R.date,R.tk),h=RD().rz(R.tk),ck=RD().kind(c.weather_code,c.precipitation),G6=RD().GAMES;
 const dl=new Date(R.date+'T12:00:00'),dlab=WD[dl.getDay()]+' '+p2(dl.getDate())+'.'+p2(dl.getMonth()+1)+'.';
 const trackT=x=>Math.round(x.t+(x.day&&(x.k==='clear'||x.k==='part')?12:x.day&&x.k==='cloud'?5:2));
 /* Renntag-Fenster in Viertelstunden: Qualifying eine Stunde vor dem Start, Rennen 1,5 Stunden ab Start (Sprint 1 Stunde) */
 const P=w?RD().plan(q,d,R.date,R.tk,R.sp):null,T=P?P.T:null,qn=R.sp?'Sprint-Qualifying':'Qualifying',rn=R.sp?'Sprint':'Rennen';
 let rg=w?w.game:'',seq=[];if(P){const C={};P.r.forEach(s=>C[s.game]=(C[s.game]||0)+s.n);rg=Object.keys(C).sort((x,y)=>C[y]-C[x]||G6.indexOf(y)-G6.indexOf(x))[0];P.r.forEach(s=>{if(seq[seq.length-1]!==s.game)seq.push(s.game)})}
 const used=P?new Set(P.r.map(s=>s.game)):new Set([rg]);
 const rec=w?`<div class="card wx-rec"><span class="tag">Rennwetter · ${esc(gp(R))} · ${dlab} ${p2(h)}:00 Uhr Ortszeit</span>
  <div class="wx-rh">${RD().icon(w.k,w.day)}<div><small>In F1 25 einstellen</small><h3>${rg}</h3><p>${seq.length>1?'Wechselwetter: '+seq.join(', dann ')+' · ':''}${Math.round(w.t)} °C Luft · etwa ${trackT(w)} °C Strecke${w.mm>=0.2?' · '+fN(w.mm,1)+' mm Regen':''}</p></div></div>
  <div class="wx-gs">${G6.map(g=>`<span class="${used.has(g)?'on':''}">${g}</span>`).join('')}</div>
  <div class="wx-rr"><div><small>Regenrisiko</small><b>${w.pp} %</b><u><i style="width:${w.pp}%"></i></u></div><div><small>Wind</small><b>${Math.round(w.w)} km/h</b></div><div><small>Wolken</small><b>${Math.round(w.cc)} %</b></div><div><small>Luftfeuchte</small><b>${Math.round(w.hum)} %</b></div></div>
  ${w.pp>=30&&!/Regen|Gewitter/.test([...used].join())?`<p class="wx-tip">Regen ist möglich (${w.pp} %). Kurz vor dem Rennen nochmal reinschauen, eventuell Wechselwetter einstellen.</p>`:''}</div>`
 :`<div class="card wx-rec"><span class="tag">Rennwetter · ${esc(gp(R))} · ${dlab} ${p2(h)}:00 Uhr Ortszeit</span><div class="wx-rh"><div><small>In F1 25 einstellen</small><h3>Noch offen</h3><p>Die Vorhersage für den Renntag gibt es ab ${RD().from(R.date,R.tk)}. Bis dahin zeigt die Karte die nächsten 12 Stunden.</p></div></div><div class="wx-gs">${G6.map(g=>`<span>${g}</span>`).join('')}</div></div>`;
 const now=`<div class="card wx-nw"><span class="tag">Jetzt vor Ort · ${esc([t.n[0],t.n[1]||t.n[0]].sort((a,b)=>a.length-b.length)[0])}</span><div class="wx-rh">${RD().icon(ck,c.is_day!==0)}<div><h3>${Math.round(c.temperature_2m)}°</h3><p>${RD().NAME[ck]} · Wind ${Math.round(c.wind_speed_10m)} km/h · Wolken ${Math.round(c.cloud_cover||0)} %</p></div></div><small class="xmu">${esc([t.n[0],t.n[1]||t.n[0]].sort((a,b)=>b.length-a.length)[0])}</small></div>`;
 /* Für alle: Renntag Stunde für Stunde und zehn Tage (wie vor dem 19.12.2026; die Viertelstunden-Kacheln für alle sind wieder raus) */
 let a,b,lab;if(w){a=Math.max(0,w.i-4);b=Math.min(H.time.length,w.i+5);lab=`Renntag ${dlab} · Stunde für Stunde (Ortszeit)`}else{a=Math.max(0,H.time.findIndex(x=>Date.parse(x+':00Z')-(d.utc_offset_seconds||0)*1e3>=Date.now()-36e5));b=a+24;lab='Die nächsten 24 Stunden (Ortszeit)'}
 const hrs=H.time.slice(a,b).map((x,j)=>{const i=a+j,p=H.precipitation_probability[i]||0;return`<div class="wx-h${w&&i===w.i?' race':''}"><small>${x.slice(11,16)}</small>${RD().icon(RD().kind(H.weather_code[i],H.precipitation[i]),!!H.is_day[i])}<b>${Math.round(H.temperature_2m[i])}°</b><em style="--p:${p}%">${p} %</em></div>`}).join('');
 const days=d.daily.time.slice(0,10).map((x,i)=>{const k=RD().kind(d.daily.weather_code[i]),dt=new Date(x+'T12:00:00'),isR=x===R.date;return`<div class="card wx-d${isR?' race':''}"><small>${i===0?'Heute':WD[dt.getDay()]+' '+p2(dt.getDate())+'.'+p2(dt.getMonth()+1)+'.'}</small>${RD().icon(k,true)}<b>${Math.round(d.daily.temperature_2m_max[i])}°<span>${Math.round(d.daily.temperature_2m_min[i])}°</span></b><em>${RD().NAME[k]}</em><em>${d.daily.precipitation_probability_max[i]??0} % Regen</em></div>`}).join('');
 const strip=`<h3 class="xh">${lab}</h3><div class="card wx-hs drag">${hrs}</div><h3 class="xh">Zehn Tage</h3><div class="wx-ds drag">${days}</div>`;
 /* Blaupause nur für die Ligaleitung (angemeldet im Stewards-Büro): welche Wetter-Module pro Session in F1 25 (Qualifying höchstens 3, Rennen höchstens 5) */
 let bp='';if(kAdm()){const ses=(n,cls,L,a,b,mx)=>`<div class="card wx-bs ${cls}"><div class="wx-bh"><span class="tag">${n}</span><b>${T(a)} bis ${T(b)} Uhr</b><small>${L.length} ${L.length===1?'Modul':'Module'} · höchstens ${mx}</small></div><div class="wx-bm" style="--n:${L.length}">${L.map((s,i)=>`<div class="wx-m k-${s.k}"><small>Modul ${i+1}</small>${RD().icon(s.k,s.day)}<b>${s.game}</b><em>${s.lab}<br>${s.min} Min.</em></div>`).join('')}</div></div>`;
  bp=`<h3 class="xh">Blaupause für F1 25<span class="xh-s">${ic('lock')}Nur Ligaleitung</span></h3>`+(P?`<div class="wx-bp">${ses(qn,'q',P.q,P.s0,P.s1,P.qMax)}${ses(rn,'r',P.r,P.s1,P.s2,P.rMax)}</div><p class="xnote">In F1 25 das Wetter für jede Session selbst festlegen und die Module von links nach rechts so einstellen. Gleiches Wetter am Stück ist nur einmal gezeigt, jedes Modul dauert mindestens 30 Minuten, im ${qn} sind es höchstens ${P.qMax}, im ${rn} höchstens ${P.rMax}. Grundlage: echte Vorhersage in Viertelstunden für ${esc(TK(R.tk).n[1]||TK(R.tk).n[0])}, offizielle F1-Startzeit ${p2(h)}:00 Uhr Ortszeit, Stand ${hh(new Date())} Uhr deutscher Zeit. Die Vorhersage ändert sich, kurz vor dem Rennen nochmal reinschauen.</p>`
   :`<div class="card empty"><p>Die Blaupause gibt es, sobald die Vorhersage für den Renntag da ist (ab ${RD().from(R.date,R.tk)}).</p></div>`)}
 $('#wx').innerHTML=`<div class="wx-top">${rec}${now}</div>${bp}${strip}`;dragScroll($('#wx'))}

/* ---------- Bewertung und Marktwerte: Aufbau wie auf der bisherigen Seite (Wunsch des Nutzers), im neuen Look ---------- */
function bwTabs(cur){return`<nav class="subt" aria-label="Fahrer-Bereiche"><a href="#fahrer" class="${cur===''?'on':''}">${ic('helmet')}Alle Fahrer</a><a href="#bewertung" class="${cur==='bw'?'on':''}">${ic('star')}Bewertung</a><a href="#markt" class="${cur==='mw'?'on':''}">${ic('chart')}Marktwerte</a></nav>`}
const RSE=((G.raw&&G.raw.seasons)||[]).filter(x=>!x.demo);
const rS=id=>RSE.find(x=>x.id===id)||null;
const rSort=x=>x.races.map((r,i)=>({r,i})).sort((a,b)=>{const p=a.r.date||'9999-99-99',q=b.r.date||'9999-99-99';return p<q?-1:p>q?1:a.i-b.i}).map(o=>o.r);
const rRes=(r,d)=>(r.results||[]).find(x=>x.d===d)||null;
const rDone=r=>!!(r&&r.results&&r.results.length);
const rCounted=r=>rDone(r)||!!(r&&r.sprint&&r.sprint.results&&r.sprint.results.length);
const rName=r=>(r.slot?r.slot+' ':'')+(r.name||'').replace(/^Großer Preis (von |der |des )?/,'');
const natOf=id=>{for(let i=RSE.length-1;i>=0;i--){const d=RSE[i].drivers.find(x=>x.id===id);if(d&&d.nat)return d.nat}return''};
const flg=c=>c&&window.GFL_TAB&&GFL_TAB.flag?GFL_TAB.flag(c):'';
const fP1=n=>String(Math.round((+n||0)*10)/10).replace('.',',');
const mwFmt=v=>fP1(v)+' Mio. €';
const rbar=(v,m)=>`<span class="rbar"><i style="width:${Math.max(0,Math.min(100,Math.round(v/m*100)))}%"></i></span>`;

/* Bewertung */
const BR=G.bewRaw||{},RKS=['tempo','rv','kon','sau'],TIERS={S:'Elite',A:'Spitze',B:'Mittelfeld',C:'Ausbaufähig',D:'Einsteiger'},RB={s:'all',r:'all',f:null};
const rbTier=v=>{for(const n of (BR.niveaus||[]))if(v>=n.ab)return n.t;return'D'};
const rbF=id=>(BR.fahrer||[]).find(f=>f.id===id)||null;
const rbE=(f,sid,rid)=>(f.rennen||[]).filter(e=>(sid==='all'||e.s===sid)&&(rid==='all'||e.r===rid));
const rbSc=(f,sid,rid)=>{const es=rbE(f,sid,rid);if(!es.length)return null;const o={id:f.id,n:es.length};RKS.forEach(k=>{o[k]=Math.round(es.reduce((t,e)=>t+(+e[k]||0),0)/es.length)});o.total=o.tempo+o.rv+o.kon+o.sau;o.tier=rbTier(o.total);return o};
const rbList=(sid,rid)=>(BR.fahrer||[]).map(f=>rbSc(f,sid,rid)).filter(Boolean).sort((a,b)=>b.total-a.total||nm(a.id).localeCompare(nm(b.id),'de'));
const rbRated=(sid,rid)=>(BR.fahrer||[]).some(f=>rbE(f,sid,rid).length>0);
const rbTeam=id=>{const x=RB.s!=='all'&&SE[RB.s]&&!SE[RB.s].noTeams?sTeam(RB.s,id):'';return x||dTeam(id)};
const tierB=(t,cls='sm')=>`<span class="tier t${t} ${cls}" title="Niveau ${t} · ${TIERS[t]||''}">${t}</span>`;
function pgBewertung(){return head('Bewertung','Fahrer-Rating','Jeder Fahrer wird nach jedem Rennen bewertet. Es zählen nur Fahren und Fehler. Klick auf einen Fahrer zeigt die Kritik, Stärken und Schwächen und jedes einzelne Rennen.','can_i',bwTabs('bw'))+`<section class="wrap" id="rb"></section>`}
function rbRender(scroll){const el=$('#rb');if(!el)return;
 if(!BR.fahrer||!BR.fahrer.length){el.innerHTML='<div class="card empty"><h3>Noch keine Bewertung</h3><p>Bewertet wird nach jedem Rennen.</p></div>';return}
 const sk=BR.skala||[],ss=RB.s!=='all'?rS(RB.s):null;if(!ss)RB.s='all';
 const races=ss?rSort(ss):[];if(!races.some(r=>r.id===RB.r))RB.r='all';
 const rr=RB.r!=='all'?races.find(r=>r.id===RB.r):null,list=rbList(RB.s,RB.r);
 let nR=0;(ss?[ss]:RSE).forEach(x=>rSort(x).forEach(r=>{if(rbRated(x.id,r.id))nR++}));
 const title=rr?flg(rr.flag)+esc(rr.name):ss?esc(ss.name):'Gesamtbewertung';
 const meta=rr?'Bewertung nur für dieses Rennen'+(rr.track?' · '+esc(rr.track):''):ss?`${nR} von ${races.length} Rennen gewertet · Durchschnitt der gewerteten Rennen`:`Alle Saisons · ${nR} ${nR===1?'gewertetes Rennen':'gewertete Rennen'}${BR.stand?' · '+esc(BR.stand):''}`;
 let h=`<div class="card rb-f"><div class="rb-fr"><span>Ansicht</span><div class="rb-ch"><button data-rb="s" data-v="all" class="${RB.s==='all'?'on':''}">Gesamt</button>${RSE.map(x=>`<button data-rb="s" data-v="${esc(x.id)}" class="${RB.s===x.id?'on':''}">${esc(x.name)}</button>`).join('')}</div></div>`;
 if(ss)h+=`<div class="rb-fr"><span>Rennen</span><div class="rb-ch"><button data-rb="r" data-v="all" class="${RB.r==='all'?'on':''}">Ganze Saison</button>${races.map(r=>{const ok=rbRated(ss.id,r.id);return`<button data-rb="r" data-v="${esc(r.id)}" class="${RB.r===r.id?'on':''}"${ok?'':' disabled title="Noch nicht gewertet"'}>${flg(r.flag)}${esc(r.short||r.name)}${r.slot?` <small>${esc(r.slot)}</small>`:''}</button>`}).join('')}</div></div>`;
 h+=`</div><div class="rb-h"><h2>${title}</h2><p>${meta}</p></div>`;
 h+=`<details class="card rb-info"><summary>So wird bewertet</summary>${BR.basis?`<p>${esc(BR.basis)}</p>`:''}<ul>${sk.map(k=>`<li><b>${esc(k.name)} (${k.max} Punkte)</b> · ${esc(k.info)}</li>`).join('')}</ul><p>${esc(BR.niveauInfo||'')} In der Gesamt- und Saisonansicht zählt der Durchschnitt aller gewerteten Rennen.</p><p class="rb-tiers">${(BR.niveaus||[]).map(n=>`<span>${tierB(n.t)}${esc(n.name)}${n.ab?' ab '+n.ab:''}</span>`).join('')}</p></details>`;
 const F=RB.f&&rbF(RB.f),dh=F?(rr?rbRace(ss,rr,F):rbGen(F)):'',inL=F&&list.some(x=>x.id===F.id);
 if(!list.length)h+=`<div class="card empty"><h3>Noch keine Bewertung</h3><p>Für diese Auswahl gibt es noch keine gewerteten Rennen.</p></div>`;
 else h+=`<div class="card rb-tw"><table class="rbt"><thead><tr><th class="c">#</th><th>Fahrer</th><th class="c">Niveau</th>${sk.map(k=>`<th>${esc(k.name)} <small>/ ${k.max}</small></th>`).join('')}<th class="c">Gesamt</th></tr></thead><tbody>${list.map((f,i)=>{const t=rbTeam(f.id),sel=RB.f===f.id;
  return`<tr class="${sel?'sel':''}" data-rb="f" data-v="${esc(f.id)}" tabindex="0" role="button" aria-expanded="${sel}" style="--tc:${tc(t)}"><td class="c pos">${i+1}</td><td class="dn"><b>${flg(natOf(f.id))}${esc(nm(f.id))}</b><small>${t?esc(tn(t)):roleTxt(f.id)}${f.n>1?' · '+f.n+' Rennen':f.n===1&&RB.r==='all'?' · 1 Rennen':''}</small></td><td class="c tr">${tierB(f.tier)}</td>${sk.map(k=>`<td class="sc" data-l="${esc(k.name)}"><b>${f[k.k]}<small>/${k.max}</small></b>${rbar(f[k.k],k.max)}</td>`).join('')}<td class="c tot">${f.total}</td></tr>${sel&&dh?`<tr class="rbx"><td colspan="${sk.length+4}">${dh}</td></tr>`:''}`}).join('')}</tbody></table></div>`;
 if(F&&!inL)h+=dh;
 else if(!F&&list.length)h+=`<p class="rb-hint">Klick auf einen Fahrer zeigt ${rr?'seine Analyse zu diesem Rennen':'die allgemeine Kritik und seine einzelnen Rennen'}.</p>`;
 const rated=new Set(list.map(x=>x.id)),base=ss||rS(ORDER[ORDER.length-1])||RSE[RSE.length-1];
 const rest=base?base.drivers.filter(d=>d.active!==false&&!rated.has(d.id)):[];
 if(rest.length&&list.length)h+=`<div class="rb-rest"><div class="fsec-h"><h2>${rr?'In diesem Rennen nicht gewertet':'Noch keine Wertung'}</h2><span>${esc(base.name)}</span></div><div class="rb-ch">${rest.map(d=>`<span>${flg(d.nat)}${esc(d.name)}${d.role==='ersatz'?' <small>Ersatz</small>':''}</span>`).join('')}</div></div>`;
 el.innerHTML=h;
 if(scroll){const d=$('.rbt tr.sel')||$('#rb-d');if(d)setTimeout(()=>scrollTo({top:d.getBoundingClientRect().top+scrollY-90,behavior:ST?'auto':'smooth'}),30)}}
const rbHead=(f,sc,label)=>{const t=rbTeam(f.id);return`<div class="rd-h">${sc?tierB(sc.tier,'big'):''}<div class="rd-n"><span class="tag">${label}</span><h3>${flg(natOf(f.id))}${esc(nm(f.id))}</h3><p>${t?esc(tn(t)):roleTxt(f.id)}${sc?' · Niveau '+sc.tier+' – '+esc(TIERS[sc.tier]||''):''}</p></div>${sc?`<div class="rd-t"><b>${sc.total}</b><span>von 100</span></div>`:''}<button class="btn sm" data-rb="f" data-v="${esc(f.id)}">${ic('close')}Schließen</button></div>`};
const rbScores=(sc,no)=>`<div class="rd-s">${(BR.skala||[]).map(k=>`<div><div class="rd-st"><span>${esc(k.name)}</span><b>${sc[k.k]} <small>/ ${k.max}</small></b></div>${rbar(sc[k.k],k.max)}${no&&no[k.k]?`<p>${esc(no[k.k])}</p>`:''}</div>`).join('')}</div>`;
const rbLi=a=>(a||[]).map(x=>`<li>${esc(x)}</li>`).join('');
const rbCols=(a,b,c,la,lb,lc)=>(a&&a.length)||(b&&b.length)||(c&&c.length)?`<div class="rd-c"><div class="p"><h4>${la}</h4><ul>${rbLi(a)}</ul></div><div class="n"><h4>${lb}</h4><ul>${rbLi(b)}</ul></div><div class="i"><h4>${lc}</h4><ul>${rbLi(c)}</ul></div></div>`:'';
function rbGen(f){const ss=RB.s!=='all'?rS(RB.s):null,sc=rbSc(f,RB.s,'all'),g=f.gesamt||{};
 let h=`<section class="card rd" id="rb-d" style="--tc:${tc(rbTeam(f.id))}">${rbHead(f,sc,ss?'Allgemeine Kritik · '+esc(ss.name):'Allgemeine Kritik')}`;
 if(g.kritik)h+=`<p class="rd-k">${esc(g.kritik)}</p>`;
 if(sc)h+=rbScores(sc);
 h+=rbCols(g.staerken,g.schwaechen,g.fokus,'Stärken','Schwächen','Daran arbeiten');
 (ss?[ss]:RSE).forEach(x=>{const rs=rSort(x);if(!rs.some(r=>rRes(r,f.id)||rbE(f,x.id,r.id).length))return;
  h+=`<h4 class="rd-sh">Rennen ${esc(x.name)}</h4><div class="rd-l">${rs.map(r=>{const e=rbE(f,x.id,r.id)[0],res=rRes(r,f.id),out=!rDone(r)?'noch nicht gefahren':!res?'nicht dabei':res.s?res.s:res.p?'P'+res.p:'–';
   if(!e)return`<div class="rli off">${flg(r.flag)}<span><b>${esc(rName(r))}</b><small>${esc(out)}</small></span><em>${rDone(r)&&res&&!res.s?'nicht gewertet':'–'}</em></div>`;
   const es=rbSc(f,x.id,r.id);return`<button class="rli" data-rb="race" data-s="${esc(x.id)}" data-v="${esc(r.id)}">${flg(r.flag)}<span><b>${esc(rName(r))}</b><small>${esc(out)}${e.kurz?' · '+esc(e.kurz):''}</small></span><em>${tierB(es.tier)}<b>${es.total}</b>${ic('arrow')}</em></button>`}).join('')}</div>`});
 return h+`<div class="rd-a"><a class="btn" href="#fahrer/${esc(f.id)}">${ic('helmet')}Zum Fahrerprofil</a></div></section>`}
function rbRace(x,r,f){const e=rbE(f,x.id,r.id)[0],back=`<button class="btn" data-rb="r" data-v="all">${ic('back')}Allgemeine Kritik und alle Rennen</button>`;
 if(!e)return`<section class="card rd" id="rb-d" style="--tc:${tc(rbTeam(f.id))}">${rbHead(f,null,flg(r.flag)+esc(rName(r)))}<p class="rb-hint">Für dieses Rennen gibt es keine Wertung von ${esc(nm(f.id))}.</p><div class="rd-a">${back}</div></section>`;
 const sc=rbSc(f,x.id,r.id),fk=e.fakten||{},facts=[['Qualifying',fk.quali],['Start',fk.start],['Ziel',fk.ziel],['Beste Runde',fk.runde],['Boxenstopps',fk.stopps],['Warnungen und Strafen',fk.strafen]].filter(y=>y[1]);
 let h=`<section class="card rd" id="rb-d" style="--tc:${tc(rbTeam(f.id))}">${rbHead(f,sc,flg(r.flag)+esc(rName(r))+' · '+esc(x.name))}`;
 if(e.kurz)h+=`<p class="rd-k">${esc(e.kurz)}</p>`;
 if(facts.length)h+=`<dl class="rd-f">${facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
 h+=rbScores(sc,e.noten)+rbCols(e.pos,e.neg,e.besser,'Positiv','Negativ','Ausbaufähig');
 if(e.analyse&&e.analyse.length)h+=`<h4 class="rd-sh">Ausführliche Analyse</h4><div class="rd-an">${e.analyse.map(a=>`<div><h5>${esc(a.t)}</h5><p>${esc(a.x)}</p></div>`).join('')}</div>`;
 if(e.quelle)h+=`<p class="rd-src">Grundlage: ${esc(e.quelle)}</p>`;
 return h+`<div class="rd-a">${back}<a class="btn gh" href="#fahrer/${esc(f.id)}">${ic('helmet')}Zum Fahrerprofil</a></div></section>`}
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rb]');if(!b||!b.closest('#rb'))return;const k=b.dataset.rb,v=b.dataset.v;let sc=false;
 if(k==='s'){RB.s=v;RB.r='all'}else if(k==='r'){RB.r=v;sc=!!RB.f}else if(k==='f'){RB.f=RB.f===v?null:v;sc=!!RB.f}else if(k==='race'){RB.s=b.dataset.s;RB.r=v;sc=true}
 try{history.replaceState(null,'','#bewertung'+(RB.f?'/'+RB.f:''));curKey='bewertung'}catch(_){}
 rbRender(sc)});
D.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target.closest&&e.target.closest('tr[data-rb]');if(t){e.preventDefault();t.click()}});

/* Marktwerte */
const MR=G.mwRaw||{teams:[],fahrer:[]},MA=(()=>{/* Marktwerte-Teams = Fahrer-Teams der kommenden Saison aus dem Stewards-Büro (gleicher Eintrag, 20.12.2026) */const r=G.raw||{},o=Object.assign({},r.marktZuteilung||{});let z=null,zd='';(r.seasons||[]).filter(x=>!x.demo).forEach(x=>{const d=(x.races||[]).map(q=>q.date||'').filter(Boolean).sort()[0]||'9999';if(!z||d>zd){z=x;zd=d}});if(z)(z.drivers||[]).forEach(d=>{if(d.team&&d.active!==false)o[d.name]=d.team});return o})(),SEATS=2,MS={open:null,sc:'all',sel:null};
const mwId=f=>f.id||Object.keys(NAME).find(k=>NAME[k]===f.name)||'';
const mwVals=(x,name,rs)=>{const VL=MR.verlauf&&MR.verlauf[x.id]&&MR.verlauf[x.id][name],d=x.drivers.find(y=>y.name===name),id=d?d.id:'';let on=false;
 const f=(MR.fahrer||[]).find(y=>y.name===name),E=MR.saisonEnde&&MR.saisonEnde[x.id]&&MR.saisonEnde[x.id][name],base=E!=null?E:(f?f.wert:null);
 return{id,v:rs.map((r,i)=>{const z=id&&rRes(r,id);if(z&&z.s!=='DNS')on=true;if(VL&&i<VL.length)return VL[i]==null?null:+VL[i];return on&&base!=null?base:null})}};
const mwPre=x=>x.id==='mini'?'M ':String(x.id).toUpperCase()+' ';
const mwHistFor=sc=>{const parts=sc==='all'?RSE:RSE.filter(x=>x.id===sc),races=[],rows={},order=[];
 (MR.fahrer||[]).forEach(f=>{rows[f.name]={name:f.name,id:mwId(f),v:[]};order.push(f.name)});
 parts.forEach(x=>{const rs=rSort(x).filter(rCounted);rs.forEach(r=>races.push({name:(RSE.length>1?x.name+' · ':'')+r.name,short:(sc==='all'&&RSE.length>1?mwPre(x):'')+(r.short||'')}));
  order.forEach(n=>{const m=mwVals(x,n,rs),row=rows[n];if(m.id&&!row.id)row.id=m.id;row.v=row.v.concat(m.v)})});
 return{races,rows:order.map(n=>rows[n])}};
function pgMarkt(){return head('Marktwerte','Fahrermarkt','Was jeder Fahrer wert ist und für welche Teams es reicht. Die Liga-Leitung setzt die Werte nach den Rennwochenenden, getrennt von der Bewertung.','can_f',bwTabs('mw'))+`<section class="wrap" id="mw"></section>`}
function mwChart(H){const R=H.races,n=R.length;if(n<2)return'';
 const sel=MS.sel||(MR.fahrer||[]).slice(0,5).map(f=>f.name),seen={},W=900,Ht=340,pl=44,pr=120,pt=16,pb=34,rows=H.rows.filter(r=>r.v.some(v=>v!==null));let mx=0;
 rows.forEach(r=>r.v.forEach(v=>{if(v!==null&&v>mx)mx=v}));mx=Math.ceil((mx+2)/10)*10;
 const X=i=>pl+i/(n-1)*(W-pl-pr),Y=v=>pt+(1-v/mx)*(Ht-pt-pb);
 let g='';for(let y=0;y<=mx;y+=10)g+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(y)}" y2="${Y(y)}" class="g"/><text x="${pl-8}" y="${Y(y)+4}" text-anchor="end" class="ax">${y}</text>`;
 R.forEach((r,i)=>{g+=`<text x="${X(i)}" y="${Ht-10}" text-anchor="middle" class="ax">${esc(r.short||'R'+(i+1))}</text>`});
 let lines='',top='';const labels=[];
 rows.forEach(r=>{const c=tc(dTeam(r.id)),dash=seen[c]?' stroke-dasharray="7 5"':'',on=sel.includes(r.name);seen[c]=1;
  let sg='',path='';r.v.forEach((v,i)=>{if(v===null){path+=sg;sg='';return}sg+=(sg?' L':' M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)});path+=sg;if(!path)return;
  if(!on){lines+=`<path d="${path}" fill="none" stroke="${c}" stroke-width="1.5" opacity=".22"${dash}/>`;return}
  let dots='';r.v.forEach((v,i)=>{if(v!==null)dots+=`<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="4" fill="${c}" stroke="#0b0c0f" stroke-width="1.5"><title>${esc(r.name)} · ${esc(R[i].name)}: ${mwFmt(v)}</title></circle>`});
  top+=`<path d="${path}" fill="none" stroke="${c}" stroke-width="3" stroke-linejoin="round"${dash}/>`+dots;
  let li=r.v.length-1;while(li>=0&&r.v[li]===null)li--;if(li>=0)labels.push({y:Y(r.v[li]),x:X(li),t:r.name,c})});
 labels.sort((a,b)=>a.y-b.y);for(let k=1;k<labels.length;k++)if(labels[k].y-labels[k-1].y<15)labels[k].y=labels[k-1].y+15;
 labels.forEach(l=>{top+=`<text x="${l.x+10}" y="${l.y+4}" class="lb" fill="${l.c}">${esc(l.t)}</text>`});
 return`<div class="fsec-h"><h2>Verlauf pro Rennen</h2><span>Fahrer antippen, um sie im Diagramm hervorzuheben · Werte in Mio. €</span></div>
 <div class="rb-ch mw-pk"><button data-mw="sel" data-v="*top" class="${MS.sel?'':'on'}">Top 5</button><button data-mw="sel" data-v="*all">Alle</button>${rows.map(r=>`<button data-mw="sel" data-v="${esc(r.name)}" class="dot${sel.includes(r.name)?' on':''}" style="--tc:${tc(dTeam(r.id))}">${esc(r.name)}</button>`).join('')}</div>
 <div class="card mw-ch"><svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Marktwert-Verlauf pro Rennen">${g}${lines}${top}</svg></div>
 <div class="card mw-tw"><table class="mwt mwr"><thead><tr><th>Fahrer</th>${R.map(r=>`<th title="${esc(r.name)}">${esc(r.short||'')}</th>`).join('')}<th>Gesamt</th></tr></thead><tbody>${rows.map(r=>{let prev=null,first=null;const cells=r.v.map(v=>{if(v===null)return'<td class="na">–</td>';if(first===null)first=v;const d=prev===null?0:v-prev;prev=v;return`<td><b>${fP1(v)}</b>${d?`<small class="${d>0?'up':'dn'}">${d>0?'▲ ':'▼ '}${fP1(Math.abs(d))}</small>`:''}</td>`}).join(''),tot=prev!==null&&first!==null?prev-first:0;
  return`<tr style="--tc:${tc(dTeam(r.id))}"><th><i></i>${esc(r.name)}</th>${cells}<td class="${tot>0?'up':tot<0?'dn':''}"><b>${tot>0?'+':tot<0?'−':'±'}${fP1(Math.abs(tot))}</b></td></tr>`}).join('')}</tbody></table></div>`}
function mwRender(open){const el=$('#mw');if(!el)return;const F=MR.fahrer||[],T=MR.teams||[];
 if(!F.length){el.innerHTML='<div class="card empty"><h3>Noch keine Marktwerte</h3><p>Die Liga-Leitung trägt sie nach den Rennwochenenden ein.</p></div>';return}
 const inT=id=>F.filter(f=>MA[f.name]===id),tnm=id=>(T.find(t=>t.id===id)||{}).name||'';
 let h=`<div class="card mw-i"><p>Zur neuen Saison werden die Teams neu zusammengestellt. Jeder Fahrer hat einen <b>Marktwert</b>, den die Liga-Leitung nach seinen Leistungen in der Liga festlegt. Jedes Team hat einen <b>Mindestwert</b>: Ein Fahrer kann für ein Team fahren, wenn sein Marktwert mindestens so hoch ist. Pro Team gibt es ${SEATS} Plätze.</p><p class="mw-st">${esc(MR.saison||'')}${MR.stand?' · Stand: '+esc(MR.stand):''}</p></div>`;
 h+=`<div class="fsec-h"><h2>Teams und Mindestwerte</h2><span>${T.length} Teams · ${SEATS} Plätze pro Team · Namen antippen</span></div><div class="mw-tg">${T.map(t=>{const ds=inT(t.id);return`<div class="card mw-t${ds.length>SEATS?' over':''}" style="--tc:${tc(t.id)}"><b>${esc(t.name)}</b><span>${t.min>0?'ab '+mwFmt(t.min):'kein Mindestwert'}</span><div class="mw-se">${ds.map(f=>`<button data-mw="go" data-v="${esc(f.name)}">${esc(f.name)}</button>`).join('')}${ds.length<SEATS?`<em>${SEATS-ds.length} frei</em>`:''}</div>${ds.length>SEATS?`<small class="no">mehr als ${SEATS} Fahrer</small>`:''}</div>`}).join('')}</div>`;
 const sc=RSE.some(x=>x.id===MS.sc)?MS.sc:'all',H=mwHistFor(sc);
 const st=H.rows.map(r=>{const v=r.v.filter(x=>x!==null);if(!v.length)return null;return{name:r.name,id:r.id,a:v[0],z:v[v.length-1],hi:Math.max(...v),lo:Math.min(...v),n:v.length}}).filter(Boolean).sort((a,b)=>b.z-a.z);
 h+=`<div class="fsec-h"><h2>Marktwert-Entwicklung</h2><span>${sc==='all'?'Über alle Saisons: erster Wert in der Liga bis heute':'Nur diese Saison: erster Wert der Saison bis zum letzten Rennen'} · Werte in Mio. €</span></div>
 <div class="rb-ch mw-pk"><button data-mw="sc" data-v="all" class="${sc==='all'?'on':''}">Gesamt</button>${RSE.map(x=>`<button data-mw="sc" data-v="${esc(x.id)}" class="${sc===x.id?'on':''}">${esc(x.name)}</button>`).join('')}</div>`;
 h+=st.length?`<div class="card mw-tw"><table class="mwt"><thead><tr><th>Fahrer</th><th>Start</th><th>Aktuell</th><th>Veränderung</th><th>Höchster</th><th>Tiefster</th><th>Rennen</th></tr></thead><tbody>${st.map(r=>{const d=r.z-r.a;return`<tr style="--tc:${tc(dTeam(r.id))}"><th><i></i>${esc(r.name)}</th><td>${fP1(r.a)}</td><td><b>${fP1(r.z)}</b></td><td class="${d>0?'up':d<0?'dn':''}"><b>${d>0?'▲ +':d<0?'▼ −':'± '}${fP1(Math.abs(d))}</b>${r.a?`<small>(${d>=0?'+':'−'}${Math.round(Math.abs(d)/r.a*100)} %)</small>`:''}</td><td>${fP1(r.hi)}</td><td>${fP1(r.lo)}</td><td>${r.n}</td></tr>`}).join('')}</tbody></table></div>`:`<div class="card empty"><p>In dieser Saison gibt es noch keine Rennen mit Marktwerten.</p></div>`;
 h+=mwChart(H);
 const mx=Math.max(...F.map(f=>f.wert))||1;
 h+=`<div class="fsec-h"><h2>Marktwerte der Fahrer</h2><span>Fahrer anklicken: Für welche Teams reicht der Marktwert?</span></div><div class="card mw-l">${F.slice().sort((a,b)=>b.wert-a.wert).map((f,i)=>{const op=MS.open===f.name,at=MA[f.name],ok=T.filter(t=>f.wert>=t.min),no=T.filter(t=>f.wert<t.min),id=mwId(f);
  let r=`<button class="mw-r${op?' open':''}" data-mw="o" data-v="${esc(f.name)}" aria-expanded="${op}" style="--tc:${tc(id?dTeam(id):'')}"><b class="p">${i+1}</b><span class="n">${flg(natOf(id))}${esc(f.name)}${at?`<em style="--tc:${tc(at)}">${esc(tnm(at))}</em>`:''}</span><span class="bar"><i style="width:${Math.max(2,Math.round(f.wert/mx*100))}%"></i></span><strong>${mwFmt(f.wert)}</strong>${ic('down')}</button>`;
  if(op)r+=`<div class="mw-d"><p>Kann fahren für (${ok.length} von ${T.length})</p><div class="mw-cs">${ok.map(t=>`<span style="--tc:${tc(t.id)}">${esc(t.name)}</span>`).join('')||'<span class="off">Noch für kein Team</span>'}</div>${no.length?`<p>Noch nicht möglich</p><div class="mw-cs">${no.map(t=>`<span class="off">${esc(t.name)}<small>fehlen ${fP1(Math.round((t.min-f.wert)*10)/10)}</small></span>`).join('')}</div>`:''}${at?`<p>Eingeteilt: <b>${esc(tnm(at))}</b></p>`:''}${id&&NAME[id]?`<a class="lnk" href="#fahrer/${esc(id)}">Zum Fahrerprofil ${ic('arrow')}</a>`:''}</div>`;
  return r}).join('')}</div><div class="dp-f"><a class="btn pri" href="${BER('mkt')}">${ic('chart')}An der Börse handeln</a></div>`;
 el.innerHTML=h;
 if(open){const b=[...el.querySelectorAll('.mw-r')].find(x=>x.dataset.v===open);if(b)setTimeout(()=>scrollTo({top:b.getBoundingClientRect().top+scrollY-110,behavior:ST?'auto':'smooth'}),30)}}
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-mw]');if(!b||!b.closest('#mw'))return;const k=b.dataset.mw,v=b.dataset.v;
 if(k==='o'){MS.open=MS.open===v?null:v;mwRender()}
 else if(k==='go'){MS.open=v;mwRender(v)}
 else if(k==='sc'){MS.sc=v;mwRender()}
 else if(k==='sel'){const top=(MR.fahrer||[]).slice(0,5).map(f=>f.name);if(v==='*top')MS.sel=null;else if(v==='*all')MS.sel=(MR.fahrer||[]).map(f=>f.name);else{const a=(MS.sel||top).slice(),i=a.indexOf(v);if(i>=0)a.splice(i,1);else a.push(v);MS.sel=a}mwRender()}});

/* ---------- Strafen ---------- */
const PCON=s=>s.type==='quali'?'Ausschluss vom Qualifying':s.type==='season'?'Ausschluss aus der laufenden Saison':'Grid-Strafe, '+s.grid+(s.grid>1?' Startplätze':' Startplatz')+' zurück';
function pgStrafen(){const steps=((G.penRules&&G.penRules.steps)||[]).slice().sort((a,b)=>a.at-b.at),all=[];
 Object.entries(G.pen).forEach(([sid,a])=>a.forEach(([d,r,p,lap,why])=>all.push({sid,d,r,p:(p===0||p==='0')?0:Math.max(1,+p||1),lap,why})));
 const rk=Object.entries(penTot).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),mx=Math.max(15,...steps.map(s=>s.at));
 return head('Strafen','Rennleitung','Strafpunkte gelten saisonübergreifend und verfallen nicht. Ab bestimmten Punkteständen folgt automatisch eine Konsequenz im nächsten Rennen.','can_k')+
 `<section class="wrap"><div class="xkpis">${[['Vorfälle',all.length],['Strafpunkte gesamt',all.reduce((a,x)=>a+x.p,0)],['Fahrer mit Punkten',rk.length],['Höchster Stand',rk[0]?esc(nm(rk[0][0]))+' · '+rk[0][1]:'–']].map(([k,v])=>`<div class="card kp"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
 <div class="st-top"><div class="card st-l"><h3 class="xh">Strafpunkte-Konto</h3>${rk.length?rk.map(([d,n])=>{const nx=steps.find(s=>s.at>n);return`<a class="st-r" href="#fahrer/${d}">${av(d,'sm')}<span><b>${esc(nm(d))}</b><small>${nx?'Nächste Stufe bei '+nx.at+' Punkten: '+PCON(nx):'Höchste Stufe erreicht'}</small></span><em style="--p:${Math.min(100,n/mx*100)}%"><i></i></em><strong>${n}</strong></a>`}).join(''):'<p class="xmu">Noch keine Strafpunkte.</p>'}</div>
 <div class="card st-k"><h3 class="xh">Strafkatalog</h3><ol>${steps.map(s=>`<li class="t-${s.type}"><b>${s.at}</b><span>${PCON(s)}</span></li>`).join('')}</ol></div></div>
 <h3 class="xh">Alle Vorfälle</h3><div class="card tb-card"><table class="tbl"><thead><tr><th>Rennen</th><th>Fahrer</th><th>Runde</th><th>Vorfall</th><th>Strafe</th></tr></thead><tbody>${all.slice().reverse().map(x=>{const R=RK[x.sid+'/'+x.r];return`<tr data-href="#fahrer/${x.d}"><td>${R?esc(gp(R)):esc(x.r)}<small class="xmu"> · ${esc(SE[x.sid].name)}</small></td><td class="dn"><a href="#fahrer/${x.d}">${av(x.d,'sm')}<span>${esc(nm(x.d))}</span></a></td><td>${x.lap?'Runde '+esc(x.lap):'–'}</td><td data-noi18n>${esc(x.why)}</td><td><b class="pen ${x.p?'':'w'}">${x.p?x.p+(x.p>1?' Punkte':' Punkt'):'Verwarnung'}</b></td></tr>`}).join('')}</tbody></table></div></section>`}

/* ---------- Hall of Fame ---------- */
const parseT=t=>{const m=String(t||'').trim().match(/^(?:(\d+):)?(\d{1,2})[.,](\d{1,3})$/);return m?(+(m[1]||0))*60000+(+m[2])*1000+(+(m[3]+'00').slice(0,3)):0};
function trackRecords(){const map={};G.seasons.forEach(s=>s.races.forEach(r=>{if(!done(r)&&!(r.quali||[]).length)return;const k=r.tk||r.track;const m=map[k]||(map[k]={tk:r.tk,name:r.track,q:null,rl:null});
 const tq=(ms,time,d)=>{if(ms&&(!m.q||ms<m.q.ms))m.q={ms,time,d,s:s.id}},tr=(ms,time,d)=>{if(ms&&(!m.rl||ms<m.rl.ms))m.rl={ms,time,d,s:s.id}};
 if(r.pole&&r.poleTime)tq(parseT(r.poleTime),r.poleTime,r.pole);(r.quali||[]).forEach(q=>tq(parseT(q[2]),q[2],q[0]));if(r.fl&&r.flTime)tr(parseT(r.flTime),r.flTime,r.fl);(r.res||[]).forEach(x=>tr(parseT(x[5]),x[5],x[0]))}));
 return Object.values(map).filter(m=>m.q||m.rl).sort((a,b)=>String(TK(a.tk).n[1]||a.name).localeCompare(String(TK(b.tk).n[1]||b.name),'de'))}
function pgRekorde(){const tot={};ORDER.forEach(sid=>SR(sid).forEach(r=>{const e=EX(sid,r.id)||{},t=tot[r.id]||(tot[r.id]={id:r.id,w:0,pod:0,pl:0,fl:0,st:0,pts:0,dotd:0});['w','pod','pl','fl','st','pts'].forEach(k=>t[k]+=+r[k]||0);t.dotd+=e.dotd||0}));
 const L=Object.values(tot),cat=[['w','Siege','trophy'],['pod','Podestplätze','star'],['pl','Pole-Positions','flag'],['fl','Schnellste Runden','bolt'],['pts','Punkte gesamt','chart'],['st','Rennstarts','clock'],['dotd','Fahrer des Tages','users']];
 const champs=ORDER.filter(sid=>hasRes(sid)).map(sid=>{const s=SE[sid],fin=s.races.every(done),d=SRs(sid)[0],t=s.noTeams?null:TR(sid)[0];return{sid,s,fin,d,t}});
 const recs=trackRecords();
 return head('Hall of Fame','Rekorde','Die Meister der Liga, die Streckenrekorde und die ewigen Bestenlisten aus allen Rennen seit Saison 1.','can_e')+
 `<section class="wrap"><div class="hf-cs">${champs.map(({sid,s,fin,d,t})=>`${d?`<a class="card hf-c tilt" href="#fahrer/${d.id}" style="--tc:${tc(d.t||dTeam(d.id))}"><span class="tag">${esc(s.name)}</span>${fin?`<img src="${BI('t_wdc')}" alt="">`:av(d.id,'lg')}<h3>${esc(nm(d.id))}</h3><p>${fin?'Fahrer-Weltmeister':'Führt die Wertung'}</p><small>${fP(d.pts)} Punkte · ${d.w} Siege${fin?'':' · nach '+doneN(s)+' von '+s.mains+' Rennen'}</small></a>`:''}
 ${t?`<div class="card hf-c tilt" style="--tc:${tc(t.id)}"><span class="tag">${esc(s.name)}</span>${fin?`<img src="${BI('t_wcc')}" alt="" onerror="this.remove()">`:''}<h3>${esc(tn(t.id))}</h3><p>${fin?'Konstrukteurs-Weltmeister':'Führt die Teamwertung'}</p><small>${fP(t.pts)} Punkte</small></div>`:''}`).join('')}</div>
 <h2 class="xh big">Ewige Bestenlisten</h2><div class="hf-g">${cat.map(([k,t,i])=>{const top=L.filter(x=>x[k]>0).sort((a,b)=>b[k]-a[k]).slice(0,5);return`<div class="card hf-l"><h3>${ic(i)}${t}</h3>${top.map((x,j)=>`<a href="#fahrer/${x.id}"><b>${j+1}</b>${av(x.id,'sm')}<span>${esc(nm(x.id))}</span><em>${fP(x[k])}</em></a>`).join('')||'<p class="xmu">Noch keine Werte.</p>'}</div>`}).join('')}</div>
 ${recs.length?`<h2 class="xh big">Streckenrekorde</h2><div class="card tb-card"><table class="tbl rec"><thead><tr><th>Strecke</th><th>Qualifying</th><th>Rennrunde</th></tr></thead><tbody>${recs.map(m=>`<tr><td><span class="rec-t">${trk(m.tk,'mini')}<b>${esc(TK(m.tk).n[1]||m.name)}<small>${esc(m.name)}</small></b></span></td><td>${m.q?`<b class="rt">${esc(m.q.time)}</b><a href="#fahrer/${m.q.d}">${esc(nm(m.q.d))}</a><small class="xmu"> · ${esc(SE[m.q.s].name)}</small>`:'–'}</td><td>${m.rl?`<b class="rt">${esc(m.rl.time)}</b><a href="#fahrer/${m.rl.d}">${esc(nm(m.rl.d))}</a><small class="xmu"> · ${esc(SE[m.rl.s].name)}</small>`:'–'}</td></tr>`).join('')}</tbody></table></div>`:''}
 <p class="xnote">Gezählt werden alle Saisons. Rekordrunden stammen aus Qualifying-Zeiten, Pole-Zeiten und den besten Rennrunden.</p></section>`}

/* ---------- Socials, Unterstützen, Rechtliches ---------- */
const SOC={yt:'play',tt:'play',dc:'chat',tw:'live'};
function pgSocials(){return head('Socials','Community','Rennvideos, Clips, Livestreams und der Discord der Liga. Alle Links öffnen sich in einem neuen Tab.','chn_a')+
 `<section class="wrap"><div class="so-g">${G.links.map(([k,p,h,u,d])=>`<a class="card so tilt s-${k}" href="${u}" target="_blank" rel="noopener"><i>${ic(SOC[k])}</i><span class="tag">${p}</span><h3>${esc(h)}</h3><p>${esc(d)}</p><em>Öffnen ${ic('ext')}</em></a>`).join('')}</div></section>`}
function pgSupport(){return head('Unterstützen','Ko-fi','Die Liga ist kostenlos. Wer möchte, kann sie freiwillig unterstützen.','esp_c')+
 `<section class="wrap"><div class="card su-c"><i class="su-i">${ic('heart')}</i><h2>Danke, dass du die GFL unterstützen willst</h2><p>Spenden laufen über Ko-fi. Dafür gibt es keine Vorteile im Rennen oder in „Mein Bereich“: Spielgeld bleibt Spielgeld und lässt sich nicht kaufen.</p><a class="btn pri" href="${G.kofi}" target="_blank" rel="noopener">${ic('heart')}Zur Ko-fi-Seite</a><small class="xmu">Ko-fi ist ein externer Dienst. Die Seite öffnet sich erst, wenn du klickst.</small></div></section>`}
function pgLegal(k){const L=window.GFL_LEGAL?window.GFL_LEGAL(G.impressum,esc):null;const t=k==='impressum'?'Impressum':'Datenschutzerklärung';
 return head(t,'Rechtliches',k==='impressum'?'Angaben zum Anbieter dieser Seite.':'Welche Daten diese Seite verarbeitet und welche Rechte du hast.','aus_d')+`<section class="wrap"><article class="card legal">${L?(k==='impressum'?L.imp():L.ds()):'<p>Wird geladen …</p>'}</article></section>`}

/* ---------- Overlays, Suche ---------- */
let ovClose=null;
function overlay(cls,html,onClose){closeOv(true);const o=D.createElement('div');o.className='ov '+cls;o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.innerHTML=`<div class="ov-bg" data-act="close"></div><div class="ov-p"><button class="ov-x" data-act="close" aria-label="Schließen">${ic('close')}</button>${html}</div>`;D.body.appendChild(o);D.body.classList.add('lock');ovClose=onClose||null;
 requestAnimationFrame(()=>{o.classList.add('in');fit(o);cars(o);count(o);areaHover(o);tick();const x=o.querySelector('.ov-x');if(x)x.focus({preventScroll:true})})}
function closeOv(silent){$$('.ov').forEach(o=>o.remove());D.body.classList.remove('lock');const f=ovClose;ovClose=null;if(f&&!silent)f()}
function cmd(){const items=[...[['start','Start','home'],['championship','Championship','trophy'],['tabelle','Tabelle','flag'],['kalender','Kalender','cal'],['fahrer','Fahrer','helmet'],['news','News','news'],['mehr','Alle Bereiche','grid'],['wetter','Wetter','sun'],['markt','Marktwerte','chart'],['bewertung','Bewertung','star'],['strafen','Strafen','shield'],['rekorde','Hall of Fame','trophy'],['socials','Socials','play'],['support','Unterstützen','heart'],['impressum','Impressum','info'],['datenschutz','Datenschutz','shield']].map(([k,t,i])=>({t,s:'Seite',i,go:()=>location.hash=k})),
 ...[['acc','Mein Bereich · Übersicht','wallet'],['shop','Shop','cart'],['mkt','Börse','chart'],['home','Zuhause und Garage','home'],['vault','Tresor und Gold','coins'],['hub','Trophäen','trophy'],['rank','Rangliste','star']].map(([k,t,i])=>({t,s:'Mein Bereich',i,go:()=>location.href=BER(k)})),
 {t:'Stewards-Büro',s:'Rennleitung',i:'lock',go:()=>location.href='stewards.html#verwaltung'},
 ...ROSTER.map(id=>({t:nm(id),s:'Fahrer · '+tn(dTeam(id)),i:'helmet',go:()=>location.hash='fahrer/'+id})),
 ...ALL.map(r=>({t:(r.sp?'Sprint · ':'')+r.name,s:SE[r.sid].name+' · '+dd(rt(r)),i:'flag',go:()=>openRace(r.key)})),
 ...NEWS.filter(a=>a.src!=='rb').map(a=>({t:(a.ha+' '+a.hb).trim(),s:(a.src==='mag'?'Paddock Magazin':'Racing News')+' · '+deDate(a.date),i:'news',go:()=>location.hash='news/'+a.id}))];
 overlay('cmd',`<label class="cm-i">${ic('search')}<input id="cmq" placeholder="Seite, Fahrer, Rennen oder Artikel suchen" autocomplete="off"><kbd>Esc</kbd></label><div class="cm-l" id="cml"></div>`);let sel=0,f=[];
 const r=()=>{const q=$('#cmq').value.toLowerCase();f=items.filter(x=>!q||(x.t+' '+x.s).toLowerCase().includes(q)).slice(0,9);sel=Math.min(sel,Math.max(0,f.length-1));$('#cml').innerHTML=f.map((x,i)=>`<button class="${i===sel?'on':''}" data-i="${i}">${ic(x.i)}<span>${esc(x.t)}<small>${esc(x.s)}</small></span></button>`).join('')||'<p class="xmu">Nichts gefunden.</p>'};
 const q=$('#cmq');q.focus();q.addEventListener('input',()=>{sel=0;r()});q.addEventListener('keydown',e=>{if(e.key==='ArrowDown'){sel=Math.min(f.length-1,sel+1);r();e.preventDefault()}if(e.key==='ArrowUp'){sel=Math.max(0,sel-1);r();e.preventDefault()}if(e.key==='Enter'&&f[sel]){closeOv(true);f[sel].go()}});
 $('#cml').addEventListener('click',e=>{const b=e.target.closest('button');if(b){closeOv(true);f[+b.dataset.i].go()}});r()}

/* ---------- Willkommen und Datenschutzhinweis ---------- */
function welcome(){let seen=false;try{seen=!!localStorage.getItem('gfl-hinweis')}catch(e){}if(seen||ST)return;const b=bstate();
 const o=D.createElement('div');o.className='gate';o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.setAttribute('aria-labelledby','gate-h');
 o.innerHTML=`<div class="gate-box"><img src="site/img/logo.webp" alt=""><h2 id="gate-h">Willkommen bei der GFL</h2><p>${b.me?'Schön, dass du wieder da bist, '+esc(b.me)+'.':'Fährst du in der German Formula League? Dann melde dich mit deinem Zugangscode an.'}</p>
 <div class="gate-b">${b.me?'':`<a class="btn pri" href="${BER()}" data-gate="in">${ic('lock')}Als Fahrer anmelden</a>`}<button class="btn ${b.me?'pri':''}" data-gate="ok">${b.me?'Weiter':'Website ansehen'}</button></div>
 <p class="gate-n"><b>Datenschutz:</b> Wenn du unter 18 Jahre alt bist, nutze diese Seite bitte nur mit Erlaubnis deiner Eltern. Diese Seite verwendet keine Cookies, kein Tracking und keine Werbung. Beim Aufruf verarbeiten unser Hoster GitHub und unser Datenbank-Dienst Supabase technisch notwendige Daten wie deine IP-Adresse. Mehr in der <a href="#datenschutz" data-gate="ok">Datenschutzerklärung</a> und im <a href="#impressum" data-gate="ok">Impressum</a>.</p></div>`;
 D.body.appendChild(o);requestAnimationFrame(()=>o.classList.add('in'));
 o.addEventListener('click',e=>{const g=e.target.closest('[data-gate]');if(!g)return;try{localStorage.setItem('gfl-hinweis',isoToday());if(g.dataset.gate==='ok'&&!b.me)localStorage.setItem('gfl-gast','1')}catch(x){}o.classList.remove('in');setTimeout(()=>o.remove(),250)})}

/* ---------- Router ---------- */
const LEGACY={marktwerte:'markt',unterstuetzen:'support',vorschau:'start',rennen:'kalender'};
const PAGES={start:startA,championship:pgChamp,tabelle:pgTabelle,kalender:pgKalender,fahrer:pgFahrer,news:pgNews,mehr:pgMehr,wetter:pgWetter,markt:pgMarkt,bewertung:pgBewertung,strafen:pgStrafen,rekorde:pgRekorde,socials:pgSocials,support:pgSupport,impressum:()=>pgLegal('impressum'),datenschutz:()=>pgLegal('datenschutz')};
const AFTER={championship:chRender,wetter:wxRender,markt:mwRender,bewertung:rbRender,tabelle:tbRender,kalender:kalRender,fahrer:frRender,news:nwRender};
const TITLE={start:'',championship:'Championship',tabelle:'Tabelle',kalender:'Kalender',fahrer:'Fahrer',news:'News',mehr:'Alle Bereiche',wetter:'Wetter',markt:'Marktwerte',bewertung:'Bewertung',strafen:'Strafen',rekorde:'Hall of Fame',socials:'Socials',support:'Unterstützen',impressum:'Impressum',datenschutz:'Datenschutz'};
let curP=null,curKey='';
function route(){let h=decodeURIComponent(location.hash.slice(1)).split('/');if(/^[ABCD]$/.test(h[0]))h=h.slice(1);
 if(h[0]==='verwaltung'){location.replace('stewards.html#verwaltung');return}
 if(h[0]==='rennen'&&h[1]){const k=h[1]+'/'+(h[2]||'');location.replace('#kalender/'+h[1]);setTimeout(()=>openRace(k),450);return}
 if(h[0]==='bereich'||h[0]==='casino'){location.replace(BER(h[0]==='casino'?'casino':(h[1]||'acc')));return}
 if(LEGACY[h[0]]){const v=h[0]==='vorschau';h[0]=LEGACY[h[0]];if(v)setTimeout(()=>openRace(NEXT.key),400)}
 const p=PAGES[h[0]]?h[0]:'start',sub=h[1]||'';
 if(p==='kalender'&&SE[sub])KS.s=sub;if(p==='kalender'&&h[2]==='bearbeiten'&&kAdm())setTimeout(()=>{if(!KA.on)kStart()},80);if(p==='championship'){if(sub==='teams'||sub==='fahrer'||sub==='drivers'){CH.mode=sub==='teams'?'teams':'drivers';CH.open=null}else if(SE[sub]){CH.s=sub;CH.open=null}}if(p==='tabelle'){const cm={d:'fahrer',t:'team',m:'fahrer',a:'fl'};if(cm[sub]){TB.cat=cm[sub];TB.race='all'}else if(SE[sub]){TB.s=sub;TB.race='all'}}
 const key=p+(p==='fahrer'&&sub?'/'+sub:'');
 if(key===curKey&&(p==='news'||p==='markt'||p==='bewertung')){closeOv(true);after(p,sub);return}
 curKey=key;curP=p;closeOv(true);const m=$('#pg');m.className='pg-'+p+(p==='fahrer'&&sub?' pg-driver':'');
 m.innerHTML=p==='fahrer'&&sub?pgDriver(sub):PAGES[p]();
 D.title=(p==='fahrer'&&sub&&NAME[sub]?nm(sub)+' · ':TITLE[p]?TITLE[p]+' · ':'')+'German Formula League';
 $$('header.nav nav a[data-k]').forEach(a=>a.classList.toggle('on',a.dataset.k===p||(a.dataset.k==='bewertung'&&p==='markt')||(a.dataset.k==='mehr'&&MORE.includes(p))));
 const n=$('header.nav nav'),o=n&&n.querySelector('a.on');if(o&&n.scrollWidth>n.clientWidth)n.scrollLeft=o.offsetLeft-(n.clientWidth-o.offsetWidth)/2;
 if(AFTER[p])AFTER[p]();fit(m);cars(m);count(m);tilt(m);dragScroll(m);areaHover(m);tick();scrollTo(0,0);
 if(!ST){m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter')}after(p,sub)}
function after(p,sub){if(!sub)return;
 if(p==='news'&&NI[sub]!=null)openNews(sub);
 if(p==='markt'){const f=(MR.fahrer||[]).find(x=>x.id===sub);if(f){MS.open=f.name;mwRender(f.name)}}
 if(p==='bewertung'&&rbF(sub)){RB.f=sub;rbRender(true)}
 else if(p==='bewertung'&&rS(sub)){RB.s=sub;RB.r='all';RB.f=null;rbRender()}}
addEventListener('hashchange',route);
D.addEventListener('click',e=>{const h=e.target.closest('.acc-h');if(!h)return;const a=h.parentNode,o=!a.classList.contains('open');a.classList.toggle('open',o);h.setAttribute('aria-expanded',o?'true':'false');MH.o[a.dataset.acc]=o});

D.addEventListener('click',e=>{if(kaClick(e))return;const a=e.target.closest('[data-act]');
 if(a){const k=a.dataset.act;
  if(k==='close'){closeOv();return}
  else if(k==='cmd'){cmd();return}
  else if(k==='ics'){ics(a.dataset.key);return}}
 const wr=e.target.closest('[data-wxr]');if(wr){WX.r=wr.dataset.wxr;$$('[data-wxr]').forEach(b=>b.classList.toggle('on',b===wr));const R=RK[WX.r];if(R)wxShow(R);return}
 const sg=e.target.closest('[data-seg] button');if(sg){const n=sg.parentNode.dataset.seg,k=sg.dataset.k;$$('button',sg.parentNode).forEach(b=>b.classList.toggle('on',b===sg));
  if(n==='ks'){KS.s=k;kalRender()}else if(n==='nw-f'){NW.f=k;nwRender()}return}
 const tq=e.target.closest('[data-tb-s],[data-tb-cat],[data-tb-race],[data-tb-sess]');if(tq&&tq.closest('#tb')){const d=tq.dataset;
  if(d.tbS){TB.s=d.tbS;TB.race='all'}else if(d.tbCat){TB.cat=d.tbCat;TB.race='all'}else if(d.tbRace){TB.race=d.tbRace;TB.sess='rennen'}else if(d.tbSess)TB.sess=d.tbSess;
  tbRender();if(d.tbRace&&d.tbRace!=='all'){const t=$('#tb').getBoundingClientRect().top;if(t<0)window.scrollBy({top:t-90,behavior:'smooth'})}return}
 const rc=e.target.closest('[data-race]');if(rc&&!e.target.closest('a[href]:not([data-race])')){e.preventDefault();openRace(rc.dataset.race);return}
 const tr=e.target.closest('tr[data-href]');if(tr&&!e.target.closest('a')){location.hash=tr.dataset.href.slice(1);return}
 const lk=e.target.closest('a[href^="#"]');if(lk&&D.querySelector('.ov')&&!lk.closest('.cm-l')){const h=lk.getAttribute('href');if(h===location.hash){closeOv(true);return}}
 if(!e.target.closest('details.me-m'))$$('details.me-m[open]').forEach(x=>x.removeAttribute('open'))});
D.addEventListener('input',e=>{const t=e.target;if(t.id==='nw-q'){NW.q=t.value;nwRender()}});
D.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();cmd();return}if(e.key==='Escape'){if(D.querySelector('.ov'))closeOv();$$('details.me-m[open]').forEach(x=>x.removeAttribute('open'))}});
addEventListener('storage',e=>{if(/^gfl-bereich/.test(e.key||'')){const b=$('#mebox');if(b)b.innerHTML=meChip()}});

shell();route();welcome();llCheck();
window.GFL_DEBUG={G,SR,SE,career};
}
boot();
})();
