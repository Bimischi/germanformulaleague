/* GFL Website (Design „Pitwall“). Lädt die Liga-Daten live aus daten.json, bewertung.json, marktwerte.json,
   geruechte.json und zeitungen.json. Das Stewards-Büro (stewards.html) schreibt diese Dateien, die Seite zeigt sie sofort. */
(()=>{'use strict';
const D=document,$=(s,r=D)=>r.querySelector(s),$$=(s,r=D)=>[...r.querySelectorAll(s)];
const ST=/[?&]static/.test(location.search);if(ST)D.documentElement.classList.add('st');
const IMG=new URL('site/img/',location.href).href;
const PIC={aus_a:1,aus_b:1,aus_c:1,chn_a:1,mia_a:1,esp_a:1,esp_b:1,can_a:1,can_b:1,can_c:1,can_e:1};
const POOL={aus:['aus_a','aus_b','aus_c'],chn:['chn_a'],mia:['mia_a'],esp:['esp_b','esp_a'],can:['can_c','can_a','can_b','can_e']};
const ALLP=['can_c','aus_a','esp_b','can_a','mia_a','aus_b','esp_a','chn_a','can_b','aus_c','can_e'];
const px=k=>IMG+(PIC[k]?k:'aus_a')+'.jpg';
const BI=k=>new URL('bereich-img/'+k+'.webp',location.href).href;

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
plus:'M12 5v14M5 12h14',down:'M12 4v13M6 12l6 6 6-6',cart:'M3 4h2l2.5 11h11L21 7H7M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM3 4h2',lock:'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
sun:'M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',cloud:'M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.2 4.5 4.5 0 0 0 7 18z',drop:'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
chart:'M4 20V11M10 20V5M16 20v-6M21 20H3',shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',play:'M7 4l13 8-13 8z',heart:'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',chat:'M4 5h16v11H9l-5 4z',
live:'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10M4.2 4.2a11 11 0 0 0 0 15.6M19.8 4.2a11 11 0 0 1 0 15.6',ext:'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',moon:'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
map:'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 20a5 5 0 0 0-4-5',
gauge:'M4 18a9 9 0 1 1 16 0M12 13l4-5M12 13a1 1 0 1 0 0 .01',coins:'M8 8c0-1.7 2.7-3 6-3s6 1.3 6 3-2.7 3-6 3-6-1.3-6-3zM8 8v4c0 1.7 2.7 3 6 3s6-1.3 6-3V8M4 12c0-1.7 2.7-3 6-3M4 12v4c0 1.7 2.7 3 6 3 1.3 0 2.5-.2 3.5-.6',
book:'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6M20 4v14h-6',route:'M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6 15V9a4 4 0 0 1 4-4h2M18 9v6a4 4 0 0 1-4 4h-2',up:'M12 20V7M6 12l6-6 6 6',info:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.01'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]||IC.grid}"/></svg>`;
const J=u=>fetch(u,{cache:'no-store'}).then(r=>{if(!r.ok)throw new Error(u+' '+r.status);return r.json()});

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
  sortRaces(s.races).forEach(r=>{const base={we:r.weekend||0,wl:r.weLabel||'',dl:r.dateLabel||'',time:r.time||'',wx:r.weather||'',slot:r.slot||''};
   if(r.sprint){const p=r.sprint,own=!!p.track;S.races.push(Object.assign({},base,{id:r.id+'-s',sp:true,own,main:r.id,name:own?(p.name||p.track):r.name,short:(own?p.short:r.short)||r.short,flag:own?p.flag:r.flag,track:own?p.track:r.track,
    tk:tkOf(own?p.track:r.track,own?p.short:r.short),date:spDate(r),res:mres(p.results)}))}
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
   const a={};['tempo','rv','kon','sau'].forEach(k=>a[k]=Math.round(rr.reduce((s,r)=>s+r[k],0)/rr.length*10)/10);
   bew.f.push({id:f.id,sc:Math.round((a.tempo+a.rv+a.kon+a.sau)*10)/10,n:rr.length,a,k:(f.gesamt&&f.gesamt.kritik)||'',r:rr.map(r=>[r.s||'',r.r||'',r.tempo+r.rv+r.kon+r.sau,r.kurz||''])})});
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
 return{seasons:out,stand,tracks:TRK,mw,bew,news,links:LINKS,kofi:'https://ko-fi.com/germanformulaleague',pen,penRules:DATA.penaltyRules||{},impressum:DATA.impressum||{}};
}

/* ---------- Start ---------- */
function boot(){
 $('#app').innerHTML='<div class="boot"><img src="logo.png" alt=""><i></i><span>German Formula League</span></div>';
 Promise.all([J('daten.json'),J('bewertung.json').catch(()=>null),J('marktwerte.json').catch(()=>null),J('geruechte.json').catch(()=>null),J('zeitungen.json').catch(()=>null)])
 .then(a=>app(model(...a))).catch(e=>{console.error(e);$('#app').innerHTML=`<div class="boot err"><img src="logo.png" alt=""><h2>Die Ligadaten konnten nicht geladen werden</h2><p>Bitte lade die Seite in einem Moment neu.</p><button onclick="location.reload()">Neu laden</button></div>`})}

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
const role=id=>{for(const sid of LATEST){const d=SE[sid].drivers[id];if(d&&d[2])return d[2]}return''};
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
const badge=r=>[r.sp?`<em class="b-sp">Sprint${r.own?' · eigene Strecke':''}</em>`:'',r.wx==='night'?'<em>Nachtrennen</em>':'',r.wx==='mixed'?'<em>Wechselwetter</em>':'',r.full?'<em class="b-full">100 % · doppelte Punkte</em>':''].join('');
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
const NAV=[['start','Start','home'],['tabelle','Tabelle','trophy'],['kalender','Kalender','cal'],['fahrer','Fahrer','helmet'],['news','News','news'],['@acc','Mein Bereich','wallet'],['@casino','Casino','chip'],['mehr','Mehr','grid']];
const MORE=['mehr','wetter','markt','bewertung','strafen','rekorde','socials','support','impressum','datenschutz'];
function tickerItems(){const a=NEWS.filter(x=>x.src!=='rb').slice(0,5).map(m=>`<a href="#news/${esc(m.id)}"><b>${m.date.slice(8,10)}.${m.date.slice(5,7)}.</b>${esc((m.ha+' '+m.hb).trim())}</a>`);const top=SRs(CUR)[0];
 a.splice(1,0,`<a data-race="${NEXT.key}"><b>Nächstes Rennen</b>${esc(NEXT.sp?'Sprint · '+NEXT.name:NEXT.name)} · ${dayWord(rt(NEXT))} ${hh(rt(NEXT))} Uhr</a>`);
 if(top)a.splice(3,0,`<a href="#fahrer/${top.id}"><b>Tabelle</b>${esc(nm(top.id))} führt die ${esc(SE[CUR].name)} mit ${fP(top.pts)} Punkten an</a>`);
 if(LAST&&LAST.res[0]&&!LAST.res[0][4])a.splice(2,0,`<a data-race="${LAST.key}"><b>Ergebnis</b>${esc(nm(LAST.res[0][0]))} gewinnt ${esc(gp(LAST))}</a>`);
 const s1=SRs('s1')[0];if(s1)a.push(`<a href="#rekorde"><b>Saison 1</b>${esc(nm(s1.id))} ist Weltmeister${TR('s1')[0]?' · '+esc(tn(TR('s1')[0].id))+' holt den Konstrukteurstitel':''}</a>`);
 const h=a.join('<i>/</i>');return h+'<i>/</i>'+h}
function shell(){const nav=NAV.map(([k,t,i])=>`<a href="${k[0]==='@'?BER(k.slice(1)):'#'+k}" data-k="${k}">${ic(i)}<span>${t}</span></a>`).join('');
 $('#app').innerHTML=`<a class="skip" href="#pg">Zum Inhalt</a><header class="nav"><a class="brand" href="#start" aria-label="Zur Startseite"><img src="logo.png" alt=""><span>German Formula League</span></a><nav aria-label="Bereiche">${nav}</nav><button class="sbtn" data-act="cmd" aria-label="Suchen">${ic('search')}<span>Suchen</span><kbd>Strg K</kbd></button><div id="mebox">${meChip()}</div></header>
 <div class="tk"><span class="tk-l">GFL News</span><div class="tk-w"><div class="tk-r">${tickerItems()}</div></div></div><main id="pg" tabindex="-1"></main>
 <footer class="foot"><div class="ft-in"><div class="ft-b"><img src="logo.png" alt=""><div><b>German Formula League</b><span>Private, nicht kommerzielle Sim-Racing-Liga in F1 25. Keine Verbindung zur Formel 1, zur FIA, zu EA oder Codemasters.</span></div></div>
 <div class="ft-c"><h4>Liga</h4><a href="#tabelle">Tabelle</a><a href="#kalender">Kalender</a><a href="#fahrer">Fahrer</a><a href="#bewertung">Bewertung</a><a href="#markt">Marktwerte</a><a href="#strafen">Strafen</a></div>
 <div class="ft-c"><h4>Mehr</h4><a href="#news">News</a><a href="#wetter">Wetter</a><a href="#rekorde">Hall of Fame</a><a href="${BER('acc')}">Mein Bereich</a><a href="${BER('casino')}">Grand Casino</a><a href="stewards.html#verwaltung">Stewards-Büro</a></div>
 <div class="ft-c"><h4>Community</h4>${G.links.slice(0,3).map(l=>`<a href="${l[3]}" target="_blank" rel="noopener">${l[1]}</a>`).join('')}<a href="#support">Unterstützen</a></div></div>
 <div class="ft-l"><span>Daten live aus der Liga-Datenbank · Stand ${new Date().toLocaleDateString('de-DE')}</span><span><a href="#impressum">Impressum</a> · <a href="#datenschutz">Datenschutz</a></span></div></footer>`}

/* ---------- Startseite ---------- */
const metaLine=r=>{const d=rt(r),t=TK(r.tk),l=lapsOf(r);return`${dayWord(d)} · ${dd(d)} · ${hh(d)} Uhr · ${esc(t.n[1]||r.track)}${t.km?' · '+fN(t.km,3)+' km':''}${l?' · '+l+' Runden':''}`};
const h1gp=r=>{const m=r.name.match(/^(Großer Preis)\s+(.*)$/);return r.sp?`Sprint<br><span>${esc(gpS(r))}</span>`:m?`${m[1]}<br><span>${esc(m[2])}</span>`:esc(r.name)};
const weLabel=()=>FINAL?'Finalwochenende':'Wochenende '+NEXT.we;
const rLabel=r=>r.sp?'Sprint':'Rennen '+r.n+' von '+SE[r.sid].mains;
function wkCard(x){const d=rt(x),w=done(x)&&x.res[0];return`<a class="wkc tilt ${x===NEXT?'nx':''} ${done(x)?'dn':''}" data-race="${x.key}">${trk(x.tk,x===NEXT?'run':'',x===NEXT?{cars:[{c:'#fff',r:4}]}:{})}<div class="wkc-t"><small>${WDL[d.getDay()]} · ${dd(d).slice(3)}${' · '+hh(d)+' Uhr'}</small><h3>${esc(gp(x))}</h3><p>${esc(x.track)}</p><div class="bdg">${badge(x)}</div>${w&&!w[4]?`<span class="win">${av(w[0],'sm')}Sieg ${esc(nm(w[0]))}</span>`:x===NEXT?`<span class="nxt"><i class="ld"></i>${dayWord(d)} · <b data-cdmini="${d.getTime()}"></b></span>`:`<span class="soon">${rLabel(x)}</span>`}</div></a>`}
function newsCard(a,cls=''){if(!a)return'';return`<a class="mgc ${cls} src-${a.src}" href="#news/${esc(a.id)}"><div class="mgc-i"><img src="${px(a.img)}" alt="" loading="lazy">${a.gold&&a.bild?`<img class="mgc-cup" src="${esc(a.bild)}" alt="" loading="lazy">`:''}</div><div class="mgc-t"><span class="tag">${a.src==='mag'?'Paddock Magazin'+(a.no?' · Nr. '+a.no:''):a.src==='tt'?'Racing News · TikTok':'Rennbericht'} · ${deDate(a.date).slice(0,6)}</span><h3>${esc(a.ha)} <span>${esc(a.hb)}</span></h3><p>${esc(a.sub)}</p></div></a>`}
function podium(r){const p=r.res.filter(x=>!x[4]).slice(0,3);return`<div class="podi">${[1,0,2].map(i=>p[i]?`<div class="pdx p${i+1}" style="--tc:${tc(p[i][1]||dTeam(p[i][0]))}">${av(p[i][0])}<b>${esc(nm(p[i][0]))}</b><span>${i+1}</span></div>`:'').join('')}</div>`}
function startA(){const r=NEXT,t=TK(r.tk),tp=SRs(CUR).slice(0,10),L=tp[0],d=rt(r),b=bstate(),cs=SE[CUR];
 const rm=ROADMAP.filter(x=>x[0]>=isoToday()).slice(0,4);
 const movers=G.mw.f.map(([id,n,w])=>{const k=id||Object.keys(NAME).find(k=>NAME[k]===n),a=mwArr(k);return{id:k,w,d:a[a.length-1]-a[a.length-2]}}).filter(x=>x.id&&x.d).sort((a,b)=>b.d-a.d);
 const topB=G.bew.f.slice(0,3),hero=NEWS.find(a=>a.held&&(a.held.bis?a.held.bis>=isoToday():(Date.now()-new Date(a.date+'T12:00:00'))<5*864e5));
 const s1c=SRs('s1')[0],s1t=TR('s1')[0];
 return`<section class="hero">${ST?`<img class="hero-v" src="${IMG}hero_poster.jpg" alt="">`:`<video class="hero-v" src="${IMG}hero.mp4" poster="${IMG}hero_poster.jpg" autoplay muted loop playsinline></video>`}<div class="hero-sh"></div>
 <div class="hero-in"><div class="hero-l"><span class="eyb"><i class="ld"></i>${esc(NS.name)} · ${weLabel()} · ${rLabel(r)}</span>
 <h1>${h1gp(r)}</h1><p class="meta">${metaLine(r)}</p>${cd(d.getTime(),'big')}
 <div class="btns"><a class="btn pri" data-race="${r.key}">${ic('flag')}Rennvorschau</a><a class="btn" href="#kalender">${ic('cal')}Kalender</a><a class="btn gh" href="${BER('casino')}">${ic('chip')}Auf das Rennen wetten</a></div></div>
 <aside class="tower"><div class="tw-h"><b>${esc(cs.name)}</b><span>Stand nach ${doneN(cs)} von ${cs.mains} Rennen${cs.sprints?' · '+cs.sprints+' Sprints':''}</span></div>
 ${tp.map((x,i)=>`<a class="tw-r" href="#fahrer/${x.id}" style="--tc:${tc(x.t||dTeam(x.id))};--i:${i}"><b>${x.pos}</b><i></i><span>${esc(nm(x.id))}</span><em>${i?'+'+fP(L.pts-x.pts):fP(x.pts)+' P'}</em></a>`).join('')}
 <a class="tw-f" href="#tabelle">Ganze Tabelle ${ic('arrow')}</a></aside></div>
 <div class="hero-trk">${trk(r.tk,'run',{cars:[{c:'#fff',r:4}]})}<span>${esc(t.n[0])}</span></div></section>
 ${hero?`<section class="wrap"><a class="held tilt" href="#news/${esc(hero.id)}"><span class="held-k">${esc(hero.held.kick||'Sonderausgabe')}</span><b>${esc(hero.held.titel||hero.ha)}</b><span>${esc(hero.held.sub||hero.sub)}</span>${hero.bild?`<img src="${esc(hero.bild)}" alt="">`:''}</a></section>`:''}
 <section class="wrap"><div class="sec-h"><h2>${FINAL?'Das Finalwochenende':'Dieses Wochenende'}</h2><span>${esc(r.wl||r.dl)} · ${esc(NS.name)}</span><a href="#kalender">Ganzer Kalender ${ic('arrow')}</a></div><div class="wks">${WEEK.map(wkCard).join('')}</div></section>
 <section class="wrap"><div class="stats"><div><b data-n="${L?L.pts:0}">0</b><span>Punkte hat ${esc(L?nm(L.id):'')} als Spitzenreiter der ${esc(cs.name)}</span></div><div><b data-n="${NS.races.filter(x=>!done(x)).length}">0</b><span>Rennen sind in der ${esc(NS.name)} noch offen</span></div>${S2T>Date.now()?`<div><b data-days="${S2T}">0</b><span>Tage bis Saison 2 startet</span></div>`:`<div><b data-n="${G.news.length}">0</b><span>Ausgaben in den News</span></div>`}<div><b data-n="${ROSTER.length}">0</b><span>Fahrer im Feld der GFL</span></div></div></section>
 <section class="wrap bento">
 ${newsCard(NEWS.filter(a=>a.src!=='rb')[0],'b b-mag tilt')}
 ${LAST?`<a class="b b-last tilt" data-race="${LAST.key}"><span class="tag">Letztes Rennen · ${esc(SE[LAST.sid].name)}</span><h3>${esc(gp(LAST))}</h3><p>${dd(rt(LAST))} · ${esc(LAST.track)}</p>${podium(LAST)}</a>`:''}
 ${S2?`<div class="b b-s2 tilt"><span class="tag">Saison 2 · ab ${dlong(new Date(S2T))} ${new Date(S2T).getFullYear()}</span><h3>${S2T>Date.now()?`Start in <b data-days="${S2T}">0</b> Tagen`:'Läuft'}</h3><p>${S2.mains} Rennen und ${S2.sprints} Sprints an ${new Set(S2.races.map(x=>x.we)).size} Wochenenden.</p><div class="s2dots">${S2.races.map(x=>`<i data-race="${x.key}" class="${x.sp?'spr':''}" title="${esc(gp(x))} · ${dd(rt(x))}">${esc(x.short)}</i>`).join('')}</div><a class="lnk" href="#kalender/s2">Zum Kalender ${ic('arrow')}</a></div>`:''}
 ${s1c?`<a class="b b-ch tilt" href="#fahrer/${s1c.id}"><img src="${BI('t_wdc')}" alt=""><div><span class="tag">Weltmeister Saison 1</span><h3>${esc(nm(s1c.id))}</h3><p>${fP(s1c.pts)} Punkte · ${s1c.w} Siege · ${s1c.pod} Podien${s1t?' · Konstrukteure: '+esc(tn(s1t.id)):''}</p></div></a>`:''}
 <a class="b b-me tilt" href="${BER(b.me?'acc':'')}"><span class="tag">Mein Bereich</span>${b.me?`<h3>${b.cash!=null?mio(b.cash):esc(b.me)}</h3><p>Kontostand von ${esc(b.me)} · Spielgeld</p>`:`<h3>Als Fahrer anmelden</h3><p>Konto, Börse, Trophäen, Villen und Autos. Nur Spielgeld.</p>`}<div class="me-q">${[['shop','Shop','cart'],['mkt','Börse','chart'],['home','Zuhause','home'],['hub','Trophäen','trophy']].map(([k,t,i])=>`<span>${ic(i)}${t}</span>`).join('')}</div></a>
 <a class="b b-cz tilt" href="${BER('casino')}"><span class="tag">Grand Casino · ab 18</span><h3>Blackjack, Poker, Roulette und Rennwetten</h3><p>${b.j!=null?`<b>${fN(b.j)}</b> Jetons auf deinem Konto`:'Nur Spielgeld, 1 Jeton = 100 €'}</p><div class="chips">${[1,5,25,100].map(c=>`<i class="chip c${c}">${c}</i>`).join('')}</div></a>
 ${topB.length?`<a class="b b-bw tilt" href="#bewertung"><span class="tag">Fahrer-Bewertung · Top 3</span><div class="bw3">${topB.map((f,i)=>`<div style="--tc:${tc(dTeam(f.id))}">${ring(f.sc,fN(f.sc,1))}<b>${esc(nm(f.id))}</b><small>${esc(tierOf(f.sc)[1])}</small></div>`).join('')}</div><span class="lnk">Alle Bewertungen ${ic('arrow')}</span></a>`:''}
 ${movers.length?`<a class="b b-mv tilt" href="#markt"><span class="tag">Marktwerte · Gewinner</span>${movers.slice(0,4).map(x=>`<div class="mv" style="--tc:${tc(dTeam(x.id))}">${av(x.id,'sm')}<span>${esc(nm(x.id))}</span><em class="up">+${fN(x.d,1)}</em><b>${fN(x.w,1)} Mio.</b></div>`).join('')}<span class="lnk">Zum Fahrermarkt ${ic('arrow')}</span></a>`:''}
 ${rm.length?`<a class="b b-rm tilt" href="roadmap/GFL_Roadmap.webp" target="_blank" rel="noopener"><span class="tag">Roadmap · bis Ende Saison 2</span><h3>Was als Nächstes kommt</h3><ol>${rm.map(x=>`<li><b>${x[0].slice(8,10)}.${x[0].slice(5,7)}.</b><span>${esc(x[1])}</span></li>`).join('')}</ol><span class="lnk">Ganze Roadmap ${ic('ext')}</span></a>`:''}
 <div class="b b-so"><span class="tag">Community</span><h3>Sei dabei</h3><div class="so-q">${G.links.slice(0,3).map(([k,p,h,u])=>`<a class="s-${k}" href="${u}" target="_blank" rel="noopener">${ic({yt:'play',tt:'play',dc:'chat',tw:'live'}[k])}<span>${p}<small>${esc(h)}</small></span></a>`).join('')}<a class="s-kf" href="#support">${ic('heart')}<span>Ko-fi<small>Liga unterstützen</small></span></a></div></div>
 <div class="b b-reel"><span class="tag">Aus den Rennen</span><div class="reel drag">${[['can_c','Saison 1 · Kanada'],['aus_a','Saison 1 · Australien'],['esp_b','Saison 1 · Spanien'],['mia_a','Mini-Saison · Miami'],['can_a','Saison 1 · Kanada'],['chn_a','Mini-Saison · China'],['aus_b','Saison 1 · Australien'],['esp_a','Saison 1 · Spanien']].map(([k,t])=>`<figure><img src="${px(k)}" alt="" loading="lazy"><figcaption>${t}</figcaption></figure>`).join('')}</div></div>
 </section>`}

/* ---------- Tabelle ---------- */
const TB={s:CUR,v:'d',sort:'pos',dir:1,q:''};
function pgTabelle(){const ss=ORDER.slice().reverse();return head('Tabelle','Weltmeisterschaft','Stand aller Saisons, live berechnet aus den Rennergebnissen. Klick auf einen Fahrer öffnet sein Profil.','can_c')+
 `<section class="wrap"><div class="bar">${seg('tb-s',ss.map(s=>[s,esc(SE[s].name)]),TB.s)}${seg('tb-v',[['d','Fahrer'],['t','Teams'],['m','Ergebnis-Matrix'],['a','Auszeichnungen']],TB.v)}<label class="srch">${ic('search')}<input id="tb-q" placeholder="Fahrer suchen" value="${esc(TB.q)}" autocomplete="off"></label></div><div id="tb" class="card tb-card"></div><p class="hint" id="tb-h"></p></section>`}
function tbRender(){const el=$('#tb');if(!el)return;const s=SE[TB.s],hint=$('#tb-h');hint.textContent='';
 if(!hasRes(TB.s)){el.innerHTML=s2Empty(TB.s);fit(el);tick();return}
 if(TB.v==='t'){if(s.noTeams){el.innerHTML=`<div class="empty"><h3>Keine Teamwertung</h3><p>In der ${esc(s.name)} fährt jeder für sich. Die Teamwertung gibt es in Saison 1 und Saison 2.</p></div>`;return}
  const rs=TR(TB.s),L=rs[0]?rs[0].pts||1:1;el.innerHTML=`<div class="teams">${rs.map(x=>{const ds=SRs(TB.s).filter(d=>d.t===x.id);return`<div class="tmc" style="--tc:${tc(x.id)};--w:${(x.pts/L*100).toFixed(1)}%"><b class="tm-p">${x.pos}</b><div class="tm-n"><h3>${esc(tn(x.id))}</h3><p>${ds.map(d=>`<a href="#fahrer/${d.id}">${esc(nm(d.id))} <small>${fP(d.pts)}</small></a>`).join('')}</p></div><div class="tm-b"><i></i></div><em>${fP(x.pts)}<small>Punkte</small></em></div>`}).join('')}</div>`;return}
 const rs=SRs(TB.s),L=rs[0];let a=rs.filter(x=>!TB.q||nm(x.id).toLowerCase().includes(TB.q.toLowerCase()));
 if(TB.v==='m'){const races=s.races.filter(done);el.innerHTML=`<div class="mx-w"><table class="mx"><thead><tr><th>Fahrer</th>${races.map(r=>`<th data-race="${r.key}" class="${r.sp?'spr':''}" title="${esc(gp(r))}">${esc(r.short)}${r.sp?'<small>S</small>':''}</th>`).join('')}<th>Pkt</th></tr></thead><tbody>${a.map(x=>`<tr><td><a href="#fahrer/${x.id}">${av(x.id,'sm')}${esc(nm(x.id))}</a></td>${races.map(r=>{const p=posIn(r,x.id);return`<td class="mc ${r.sp?'spr ':''}${p===1?'p1':p===2?'p2':p===3?'p3':typeof p==='string'?'dnf':p&&p<=10?'pt':p?'':'na'}" title="${esc(nm(x.id))} · ${esc(gp(r))}: ${p?(typeof p==='string'?({DNF:'Ausfall',DSQ:'Disqualifiziert',DNS:'Nicht gestartet'}[p]||p):'Platz '+p):'nicht dabei'}">${p?(typeof p==='string'?p:p):'·'}</td>`}).join('')}<td class="mt">${fP(x.pts)}</td></tr>`).join('')}</tbody></table></div>`;
  hint.textContent='Gold, Silber und Bronze für das Podium, Grün für Punkte, Rot für Ausfall. Sprints sind mit S markiert. Fahr über ein Feld für Details.';return}
 if(TB.v==='a'){const ex=id=>EX(TB.s,id)||{},cols=[['pl','Pole'],['fl','Schnellste Runde'],['dotd','Fahrer des Tages'],['ot','Meiste Überholungen'],['clean','Sauberster Fahrer'],['dnf','Ausfälle']];
  const mx=Object.fromEntries(cols.map(([k])=>[k,Math.max(0,...a.map(x=>ex(x.id)[k]||0))]));
  el.innerHTML=`<div class="mx-w"><table class="tbl aw-t"><thead><tr><th>Fahrer</th>${cols.map(([,t])=>`<th>${t}</th>`).join('')}</tr></thead><tbody>${a.map(x=>`<tr style="--tc:${tc(x.t||dTeam(x.id))}"><td class="dn"><a href="#fahrer/${x.id}">${av(x.id,'sm')}<span>${esc(nm(x.id))}</span></a></td>${cols.map(([k])=>{const v=ex(x.id)[k]||0;return`<td class="${v&&v===mx[k]?'top':''} ${v?'':'z'}">${v}</td>`}).join('')}</tr>`).join('')}</tbody></table></div>`;
  hint.textContent='Gezählt in den Hauptrennen. Der beste Wert jeder Spalte ist hervorgehoben.';return}
 const k=TB.sort;a.sort((x,y)=>(k==='name'?nm(x.id).localeCompare(nm(y.id)):(x[k]-y[k]))*TB.dir*(k==='pos'||k==='name'?1:-1));
 const th=(k,t)=>`<th data-sort="${k}" class="${TB.sort===k?'on '+(TB.dir>0?'asc':'desc'):''}">${t}</th>`;
 el.innerHTML=`<table class="tbl"><thead><tr>${th('pos','Pos')}${th('name','Fahrer')}${s.noTeams?'':'<th>Team</th>'}${th('w','Siege')}${th('pod','Podien')}${th('pl','Poles')}${th('fl','Schn. Runden')}${th('st','Starts')}${th('pts','Punkte')}</tr></thead><tbody>
 ${a.map((x,i)=>`<tr data-href="#fahrer/${x.id}" style="--tc:${tc(x.t||dTeam(x.id))};--w:${(x.pts/(L.pts||1)*100).toFixed(1)}%;--i:${i}"><td class="pos"><b>${x.pos}</b></td><td class="dn"><a href="#fahrer/${x.id}">${av(x.id)}<span>${esc(nm(x.id))}<small>${x.pos===1?'Spitzenreiter':'−'+fP(L.pts-x.pts)+' Punkte'}</small></span></a></td>${s.noTeams?'':`<td class="tm"><i></i>${esc(tn(x.t))}</td>`}<td>${x.w}</td><td>${x.pod}</td><td>${x.pl}</td><td>${x.fl}</td><td>${x.st}</td><td class="pts"><div class="pbar"><i></i></div><b>${fP(x.pts)}</b></td></tr>`).join('')}</tbody></table>${a.length?'':'<div class="empty"><p>Kein Fahrer gefunden.</p></div>'}`}
function s2Empty(sid){const S=SE[sid],by={};Object.entries(S.drivers).forEach(([id,d])=>{if(d[4]===false)return;(by[d[1]]=by[d[1]]||[]).push(id)});const ts=Object.keys(by).sort((a,b)=>(a===''?1:0)-(b===''?1:0)||tn(a).localeCompare(tn(b)));const t0=S.races[0]?rt(S.races[0]).getTime():0;
 return`<div class="s2e"><div class="s2e-h"><span class="tag">${esc(S.name)}</span><h3>${t0?'Startet am '+dlong(new Date(t0))+' '+new Date(t0).getFullYear():'Noch keine Rennen'}</h3><p>Noch keine Punkte. Hier sind die Fahrerpaarungen für die neue Saison.</p>${t0>Date.now()?cd(t0,'mid'):''}</div><div class="pairs">${ts.map(t=>`<div class="pair" style="--tc:${tc(t)}"><h4>${esc(tn(t))}</h4>${by[t].map(id=>`<a href="#fahrer/${id}">${av(id,'sm')}${esc(nm(id))}</a>`).join('')}</div>`).join('')}</div></div>`}

/* ---------- Kalender ---------- */
const KS={s:NEXT.sid};
function pgKalender(){const ss=ORDER.slice().reverse();return head('Kalender','Rennkalender','Alle Rennwochenenden mit Strecken, Startzeiten und Ergebnissen. Sprints fahren an dem Tag, an dem ihre Strecke in der Reihenfolge des F1-Kalenders dran ist. Klick auf ein Rennen für Vorschau oder Ergebnis.','mia_a')+
 `<section class="wrap"><div class="bar">${seg('ks',ss.map(s=>[s,esc(SE[s].name)]),KS.s)}<span class="bar-i" id="ks-i"></span></div><div id="kal"></div></section>`}
function kalRender(){const el=$('#kal');if(!el)return;const s=SE[KS.s],w={};s.races.forEach(r=>(w[r.we]=w[r.we]||[]).push(r));
 $('#ks-i').innerHTML=`${ic('flag')}${s.mains} Rennen${s.sprints?' · '+s.sprints+' Sprints':''} · ${Object.keys(w).length} Wochenenden${s.note?' · '+esc(s.note):''}${s.races.some(r=>!r.time&&!done(r))?' · Start jeweils 20:00 Uhr, wenn nicht anders angegeben':''}`;
 el.innerHTML=`<div class="kal">${Object.values(w).map(rs=>`<div class="wk ${rs.includes(NEXT)?'cur':''} ${rs.length>2?'w3':''}" style="--n:${rs.length}"><div class="wk-h"><b>Wochenende ${rs[0].we}</b><span>${esc(rs[0].wl||rs[0].dl)}</span>${rs.includes(NEXT)?'<em><i class="ld"></i>Jetzt</em>':rs.every(done)?'<em class="ok">Gefahren</em>':''}</div><div class="wk-g">${rs.map(r=>{const d=rt(r),wn=done(r)&&r.res[0];return`<a class="rc tilt ${r===NEXT?'nx':''} ${done(r)?'dn':''} ${r.sp?'is-sp':''}" data-race="${r.key}">${trk(r.tk,r===NEXT?'run':'',r===NEXT?{cars:[{c:'#fff',r:4}]}:{})}<div class="rc-t"><span class="rc-c">${esc(r.short)}<small>${r.sp?'Sprint':'R'+r.n}</small></span><h3>${esc(gp(r))}</h3><p>${esc(r.track)}</p><small>${WDL[d.getDay()]}, ${dd(d).slice(3)} · ${hh(d)} Uhr</small><div class="bdg">${badge(r)}</div>${wn&&!wn[4]?`<span class="win">${av(wn[0],'sm')}${esc(nm(wn[0]))}</span>`:r===NEXT?`<span class="nxt"><i class="ld"></i><b data-cdmini="${d.getTime()}"></b></span>`:''}</div></a>`}).join('')}</div></div>`).join('')}</div>`;fit(el);cars(el);tilt(el);tick()}

/* ---------- Fahrer ---------- */
const FS={f:'all',o:'mw',q:''};
function pgFahrer(){return head('Fahrer','Das Feld',`Alle ${ROSTER.length} Fahrer der GFL mit Marktwert, Bewertung und Team für Saison 2. Klick öffnet das Profil.`,'esp_b')+
 `<section class="wrap"><div class="bar">${seg('fs-f',[['all','Alle'],['stamm','Stammfahrer'],['ersatz','Ersatz und Gäste']],FS.f)}${seg('fs-o',[['mw','Marktwert'],['bw','Bewertung'],['pts','Punkte'],['name','Name']],FS.o)}<label class="srch">${ic('search')}<input id="fs-q" placeholder="Fahrer suchen" value="${esc(FS.q)}" autocomplete="off"></label></div><div id="fgrid" class="fgrid"></div></section>`}
const career=id=>{const o={pts:0,w:0,pod:0,st:0,pl:0,fl:0,dnf:0,fin:0,sumP:0,q:[],spW:0,dotd:0,ot:0,clean:0,best:0,bestR:null,seasons:[]};
 ORDER.forEach(sid=>{const r=SR(sid).find(x=>x.id===id),e=EX(sid,id);if(!r||!e||(!r.st&&!r.pts&&!e.spSt))return;o.seasons.push({sid,r,e});o.pts+=r.pts;o.w+=r.w;o.pod+=r.pod;o.st+=r.st;o.pl+=e.pl;o.fl+=e.fl;o.dnf+=e.dnf;o.fin+=e.fin;o.sumP+=e.sumP;o.q.push(...e.q);o.spW+=e.spW;o.dotd+=e.dotd;o.ot+=e.ot;o.clean+=e.clean;
  if(e.best&&(!o.best||e.best<o.best)){o.best=e.best;o.bestR=sid+'/'+e.bestR}});return o};
function frRender(){const el=$('#fgrid');if(!el)return;const C=Object.fromEntries(ROSTER.map(id=>[id,career(id)]));
 let a=ROSTER.filter(id=>(FS.f==='all'||(FS.f==='stamm'?role(id)==='stamm':role(id)!=='stamm'))&&(!FS.q||nm(id).toLowerCase().includes(FS.q.toLowerCase())));
 const k={mw:id=>-(MW[id]||0),bw:id=>-(BW[id]?BW[id].sc:-1),pts:id=>-C[id].pts,name:id=>nm(id).toLowerCase()}[FS.o];a.sort((x,y)=>{const p=k(x),q=k(y);return p<q?-1:p>q?1:nm(x).localeCompare(nm(y))});
 el.innerHTML=a.map((id,i)=>{const c=C[id],b=BW[id];return`<a class="dc tilt" href="#fahrer/${id}" style="--tc:${tc(dTeam(id))};--i:${Math.min(i,20)}"><div class="dc-t">${av(id,'lg')}${b?ring(b.sc,fN(b.sc,0),'sm'):''}</div><h3>${esc(nm(id))}</h3><p>${esc(tn(sTeam('s2',id)))} · ${roleTxt(id)}</p>
 <div class="dc-s"><div><b>${MW[id]!=null?fN(MW[id],1):'–'}</b><small>Mio. € Wert</small></div><div><b>${fP(c.pts)}</b><small>Punkte</small></div><div><b>${c.w}</b><small>Siege</small></div></div>${MW[id]!=null?spark(mwArr(id),200,30):''}</a>`}).join('')||'<div class="empty"><p>Kein Fahrer gefunden.</p></div>';tilt(el)}
function pgDriver(id){if(!NAME[id])return`<section class="wrap"><div class="card empty"><h3>Fahrer nicht gefunden</h3><p><a class="lnk" href="#fahrer">Zur Fahrerliste ${ic('arrow')}</a></p></div></section>`;
 const t=sTeam('s2',id)||dTeam(id),c=career(id),b=BW[id],tr=b?tierOf(b.sc):null,m=MW[id],ser=mwSer(id),ch=ser.length>1?ser[ser.length-1].v-ser[ser.length-2].v:0;
 const rk=Object.keys(MW).sort((x,y)=>MW[y]-MW[x]).indexOf(id)+1,brk=b?G.bew.f.indexOf(b)+1:0,pt=penTot[id]||0;
 const avgP=c.fin?c.sumP/c.fin:0,avgQ=c.q.length?c.q.reduce((s,x)=>s+x,0)/c.q.length:0,ppr=c.st?c.pts/c.st:0,fq=c.st?c.fin/c.st*100:0,br=c.bestR&&RK[c.bestR];
 const kp=(href,k,v,sub,cls='')=>`<a class="card dk ${cls}" ${href?`href="${href}"`:''}><span>${k}</span><b>${v}</b><small>${sub}</small>${href?`<i class="dk-go">${ic('arrow')}</i>`:''}</a>`;
 return`<header class="dp-h" style="--tc:${tc(t)};--img:url('${px(['can_c','esp_b','aus_a','can_b','mia_a','esp_a'][hash(id)%6])}')"><div class="dp-bg"></div><div class="dp-in"><a class="dp-back" href="#fahrer">${ic('back')}Alle Fahrer</a>
 <div class="dp-row">${av(id,'xxl')}<div><span class="tag">${esc(tn(t))} · Saison 2 · ${roleTxt(id)}</span><h1>${esc(nm(id))}</h1><p>${c.seasons.length?c.seasons.map(x=>esc(SE[x.sid].name)+' P'+x.r.pos).join(' · '):'Noch kein GFL-Rennen gefahren'}</p></div></div></div></header>
 <section class="wrap dp">
 <div class="dk-g">${kp(m!=null?'#markt/'+id:'','Marktwert',m!=null?fN(m,1)+' Mio. €':'–',m!=null?`Platz ${rk} von ${Object.keys(MW).length}${ch?` · <em class="${ch>0?'up':'down'}">${ch>0?'+':''}${fN(ch,1)}</em> zuletzt`:''}`:'noch nicht bewertet','k-mw')}
 ${kp(b?'#bewertung/'+id:'','Fahrer-Bewertung',b?fN(b.sc,1)+'<small> / 100</small>':'–',b?`${esc(tr[1])} · Platz ${brk} von ${G.bew.f.length}`:'noch nicht bewertet','k-bw')}
 ${kp('','Punkte gesamt',fP(c.pts),`${c.st} Starts in ${c.seasons.length} ${c.seasons.length===1?'Saison':'Saisons'}`)}
 ${kp('','Siege · Podien',c.w+' · '+c.pod,`${c.pl} Poles · ${c.fl} schnellste Runden`)}</div>
 <div class="dp-g">
 <div class="card dp-c dp-avg"><div class="c-h"><h3>${ic('gauge')}Im Schnitt</h3><span class="xmu">alle Hauptrennen</span></div><div class="avg">
 ${[[avgP?fN(avgP,1):'–','Ø Zielplatz',avgP?Math.max(4,100-(avgP-1)*5):0],[avgQ?fN(avgQ,1):'–','Ø Startplatz',avgQ?Math.max(4,100-(avgQ-1)*5):0],[c.st?fN(ppr,1):'–','Ø Punkte pro Rennen',Math.min(100,ppr/25*100)],[c.st?fN(fq,0)+' %':'–','Zielankünfte',fq]].map(([v,k,p])=>`<div>${ring(p,v)}<span>${k}</span></div>`).join('')}</div>
 <ul class="facts"><li><span>Bestes Ergebnis</span><b>${c.best?'Platz '+c.best+(br?' · '+esc(gp(br))+' ('+esc(SE[br.sid].name)+')':''):'–'}</b></li><li><span>Ausfälle</span><b>${c.dnf}</b></li><li><span>Sprintsiege</span><b>${c.spW}</b></li><li><span>Fahrer des Tages</span><b>${c.dotd}×</b></li><li><span>Sauberster Fahrer</span><b>${c.clean}×</b></li><li><span>Meiste Überholungen</span><b>${c.ot}×</b></li><li><span>Strafpunkte</span><b>${pt}</b></li></ul></div>
 <a class="card dp-c dp-bw" ${b?`href="#bewertung/${id}"`:''}><div class="c-h"><h3>${ic('star')}Fahrer-Bewertung</h3>${b?`<span class="tier t${tr[0]}">${tr[0]}</span>`:''}</div>
 ${b?`<div class="bwx">${ring(b.sc,fN(b.sc,1),'lg')}<div class="bw-bars v">${G.bew.skala.map(([k,n,mx])=>`<i><small>${n}</small><u><em style="width:${(b.a[k]/mx*100).toFixed(0)}%"></em></u><b>${fN(b.a[k],1)}<small>/${mx}</small></b></i>`).join('')}</div></div>
 <div class="bw-sp"><small>Bewertung pro Rennen (${b.n})</small>${spark(b.r.map(x=>x[2]),400,46,'sp big')}</div>${b.k?`<p class="bw-kr">${esc(b.k)}</p>`:''}<span class="lnk">Ganze Bewertung ansehen ${ic('arrow')}</span>`:'<p class="xmu">Dieser Fahrer wurde noch nicht bewertet. Bewertet wird nach jedem Rennen, nur Fahren und Fehler.</p>'}</a>
 <a class="card dp-c dp-mw" ${m!=null?`href="#markt/${id}"`:''}><div class="c-h"><h3>${ic('chart')}Marktwert-Verlauf</h3>${m!=null?`<b class="mw-now">${fN(m,1)} Mio. €</b>`:''}</div>${m!=null?area(ser,'mw',170)+`<span class="lnk">Im Fahrermarkt ansehen ${ic('arrow')}</span>`:'<p class="xmu">Noch kein Marktwert.</p>'}</a>
 <div class="card dp-c dp-ss"><div class="c-h"><h3>${ic('trophy')}Saisons</h3></div>${c.seasons.length?c.seasons.slice().reverse().map(({sid,r,e})=>`<div class="ssn"><div class="ssn-h"><b>${esc(SE[sid].name)}</b><span>Platz ${r.pos} · ${fP(r.pts)} Punkte</span>${sTeam(sid,id)&&!SE[sid].noTeams?`<em style="--tc:${tc(sTeam(sid,id))}"><i></i>${esc(tn(sTeam(sid,id)))}</em>`:''}</div><div class="kpi">${[['Siege',r.w],['Podien',r.pod],['Poles',e.pl],['Schn. Runden',e.fl],['Starts',r.st],['Ø Platz',e.fin?fN(e.sumP/e.fin,1):'–']].map(([k,v])=>`<div><b>${v}</b><span>${k}</span></div>`).join('')}</div></div>`).join(''):'<p class="xmu">Noch keine Rennen in der GFL gefahren.</p>'}</div>
 </div><div class="dp-f"><a class="btn" href="${BER('mkt')}">${ic('chart')}In der Fahrerbörse handeln</a><a class="btn gh" href="#tabelle">${ic('trophy')}Zur Tabelle</a></div></section>`}

/* ---------- Rennen (Vorschau und Ergebnis) ---------- */
function openRace(key){const r=RK[key];if(!r)return;const t=TK(r.tk),d=rt(r),l=lapsOf(r),s=SE[r.sid],fut=!done(r),dist=distF(r);
 const aw=[['Pole',r.pole,r.poleTime],['Schnellste Runde',r.fl,r.flTime],['Fahrer des Tages',r.dotd],['Meiste Überholungen',r.ot],['Sauberster Fahrer',r.clean]].filter(x=>x[1]);
 const sib=s.races.filter(x=>x.we===r.we&&x!==r);
 overlay('md',`<div class="rm-h" style="--img:url('${px(POOL[r.tk]?POOL[r.tk][0]:ALLP[hash(key)%ALLP.length])}')">${trk(r.tk,'rm-trk run',{cars:[{c:'#fff',r:4}]})}<div><span class="tag">${esc(s.name)} · Wochenende ${r.we} · ${rLabel(r)}</span><h2>${esc(r.sp?'Sprint '+gpS(r):r.name)}</h2><p>${dlong(d)} ${d.getFullYear()} · ${hh(d)} Uhr · ${esc(t.n[1]||r.track)}</p><div class="bdg">${badge(r)}</div>${fut&&d>Date.now()?cd(d.getTime(),'mid'):''}</div></div>
 <div class="rm-f">${[['Strecke',esc(t.n[0]||r.track)],['Länge',t.km?fN(t.km,3)+' km':'–'],['Kurven',t.ku||'–'],['DRS-Zonen',t.drs||'–'],['Runden',l||'–'],['Distanz',r.sp?'ca. 100 km':l&&TK(r.tk).rd?Math.round(l/TK(r.tk).rd*100)+' %':'–']].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
 ${fut?`<div class="rm-x"><div><h4>${ic('route')}Strategie</h4><p>${esc(t.st||'Folgt.')}</p></div><div><h4>${ic('bolt')}Überholen</h4><p>${esc(t.ub||'Folgt.')}</p></div><div><h4>${ic('drop')}Reifen</h4><p>Verschleiß: ${esc(t.rf||'–')}</p></div></div>
 <div class="rm-wx" id="rmwx" data-key="${key}"></div>
 <div class="rm-a"><button class="btn pri" data-act="ics" data-key="${key}">${ic('cal')}In den Kalender eintragen</button>${r===NEXT?`<a class="btn" href="${BER('casino')}">${ic('chip')}Im Casino darauf wetten</a>`:''}</div>`
 :`<div class="rm-r"><table class="tbl sm"><thead><tr><th>Pos</th><th>Fahrer</th><th>Zeit / Abstand</th><th>Beste Runde</th></tr></thead><tbody>${r.res.map(x=>`<tr data-href="#fahrer/${x[0]}" style="--tc:${tc(x[1]||dTeam(x[0]))}"><td class="pos"><b>${x[4]||x[2]}</b></td><td class="dn"><a href="#fahrer/${x[0]}">${av(x[0],'sm')}<span>${esc(nm(x[0]))}<small>${esc(tn(x[1]))}</small></span></a></td><td>${esc(x[4]?({DNS:'Nicht gestartet',DSQ:'Disqualifiziert'}[x[4]]||'Ausgefallen'):x[3]||(x[2]===1?'Sieger':''))}</td><td>${esc(x[5])}</td></tr>`).join('')}</tbody></table></div>
 ${aw.length?`<div class="aw">${aw.map(([k,id,tm])=>`<a href="#fahrer/${id}">${av(id,'sm')}<span><small>${k}</small>${esc(nm(id))}${tm?' · '+esc(tm):''}</span></a>`).join('')}</div>`:''}`}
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
function pgNews(){return head('News','Paddock Magazin · Racing News','Das GFL Paddock Magazin, die Racing News vom TikTok-Kanal und ein Bericht zu jedem Rennen. Klick öffnet den ganzen Artikel.','can_a')+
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
function pgMehr(){const T=(o)=>`<a class="mh-t tilt ${o.cls||''}" href="${o.href}" style="--c:${o.c}"${o.ext?' target="_blank" rel="noopener"':''}>${o.img?`<img class="mh-img ${o.fit?'fit':''}" src="${o.img}" alt="" loading="lazy">`:''}<i class="mh-i">${ic(o.i)}</i><b>${o.t}</b><span>${o.p}</span>${o.x?`<em class="mh-x">${o.x}</em>`:''}<u>${ic(o.ext?'ext':'arrow')}</u></a>`;
 const grp=(t,s,a,cls='')=>`<div class="mh-sec"><h2 class="mh-h">${t}<small>${s}</small></h2><div class="mh-g ${cls}">${a.map(T).join('')}</div></div>`;
 const b=bstate(),mvTop=G.mw.f.slice().sort((x,y)=>y[2]-x[2])[0],bTop=G.bew.f[0],pc=Object.values(G.pen).reduce((s,a)=>s+a.length,0),nx=ROADMAP.find(x=>x[0]>=isoToday()),lead=SRs(CUR)[0];
 return head('Alle Bereiche','Mehr','Alles, was es auf der GFL-Website gibt: Liga-Daten, Mein Bereich, das Grand Casino und die Community.','aus_a')+`<section class="wrap mh">
 ${grp('Liga','Wertungen, Daten und Rekorde',[
  {t:'Wetter',p:'Echte Vorhersage für die Strecken der nächsten Rennen, Stunde für Stunde',i:'sun',href:'#wetter',c:'#38bdf8',cls:'big',img:px('mia_a'),x:'Live von Open-Meteo'},
  {t:'Tabelle',p:'Fahrer, Teams, Ergebnis-Matrix und Auszeichnungen',i:'trophy',href:'#tabelle',c:'#e10600',x:lead?esc(nm(lead.id))+' führt':''},
  {t:'Marktwerte',p:'Was jeder Fahrer wert ist, mit Verlauf',i:'chart',href:'#markt',c:'#22c55e',x:mvTop?esc(mvTop[1])+' · '+fN(mvTop[2],1)+' Mio.':''},
  {t:'Fahrer-Bewertung',p:'Tempo, Rennvermögen, Konstanz, Sauberkeit',i:'star',href:'#bewertung',c:'#f59e0b',x:bTop?'Spitze: '+esc(nm(bTop.id))+' '+fN(bTop.sc,1):''},
  {t:'Strafen',p:'Strafpunkte, Vorfälle und Strafkatalog',i:'shield',href:'#strafen',c:'#f97316',x:pc+' Vorfälle'},
  {t:'Hall of Fame',p:'Meister, Streckenrekorde und ewige Bestenlisten aller Saisons',i:'trophy',href:'#rekorde',c:'#eab308',cls:'big',img:px('can_a'),x:'Weltmeister Saison 1: '+esc(nm((SRs('s1')[0]||{}).id||''))},
  {t:'Kalender',p:'Alle Wochenenden, Sprints und Startzeiten',i:'cal',href:'#kalender',c:'#ef4444'},
  {t:'Fahrer',p:'Alle Profile mit Bewertung und Marktwert',i:'helmet',href:'#fahrer',c:'#3b82f6',x:ROSTER.length+' Fahrer'},
  {t:'News',p:'Paddock Magazin, Racing News und Rennberichte',i:'news',href:'#news',c:'#a855f7'},
  {t:'Roadmap',p:'Was bis zum Ende von Saison 2 kommt',i:'route',href:'roadmap/GFL_Roadmap.webp',c:'#06b6d4',ext:1,x:nx?'Als Nächstes: '+esc(nx[1]):''}])}
 ${grp('Mein Bereich',b.me?'Angemeldet als '+esc(b.me):'Mit Zugangscode als Fahrer anmelden, nur Spielgeld',[
  {t:'Übersicht',p:'Konto, Vermögen, Gehalt und dein Marktwert',i:'gauge',href:BER('acc'),c:'#8b5cf6',cls:'big',img:BI('h_dub_ext'),x:b.cash!=null?mio(b.cash):'Anmelden'},
  {t:'Shop',p:'Villen, Autos, Uhren und Extras',i:'cart',href:BER('shop'),c:'#a855f7',img:BI('c_911'),fit:1},
  {t:'Zuhause',p:'Haus, Garage und Trophäenschrank',i:'home',href:BER('home'),c:'#6366f1'},
  {t:'Börse',p:'Fahrer-Aktien kaufen und verkaufen',i:'chart',href:BER('mkt'),c:'#14b8a6'},
  {t:'Tresor und Gold',p:'Goldbarren und Bitcoin',i:'coins',href:BER('vault'),c:'#d4a017'},
  {t:'Trophäen',p:'Erfolge und Medaillen sammeln',i:'trophy',href:BER('hub'),c:'#f59e0b',img:BI('t_bel'),fit:1},
  {t:'Fahrerlager',p:'Alle Fahrer mit Vermögen, Punkten und Trophäen',i:'users',href:BER('drv'),c:'#3b82f6'},
  {t:'Rangliste',p:'Die reichsten Fahrer der Liga',i:'star',href:BER('rank'),c:'#ec4899'},
  {t:'GFL Teamchef',p:'Das Teammanager-Spiel der Liga im Browser',i:'flag',href:'teamchef/',c:'#e10600'}],'mb')}
 ${grp('Grand Casino','Nur Spielgeld · ab 18 Jahren',[
  {t:'Kasse und Lobby',p:'Spielgeld gegen Jetons tauschen, 1 Jeton = 100 €',i:'coins',href:BER('casino'),c:'#10b981',cls:'big cz',img:BI('cz_rennwetten'),x:b.j!=null?fN(b.j)+' Jetons':'Spielgeld'},
  {t:'Poker',p:"Texas Hold'em am Tisch mit anderen Fahrern",i:'chip',href:BER('casino'),c:'#059669',cls:'cz'},
  {t:'Blackjack',p:'Gegen den Croupier, zahlt 3 zu 2',i:'chip',href:BER('casino'),c:'#16a34a',cls:'cz'},
  {t:'Roulette',p:'Europäischer Kessel mit 37 Zahlen',i:'chip',href:BER('casino'),c:'#dc2626',cls:'cz'},
  {t:'Rennwetten',p:'Auf das nächste Rennen wetten',i:'flag',href:BER('casino'),c:'#e10600',cls:'cz'}])}
 ${grp('Community','Videos, Clips, Livestreams und der Liga-Server',[
  {t:'Discord',p:'Anmeldung, Absprachen, Ergebnisse und Rennleitung. Hier läuft die Liga.',i:'chat',href:'https://discord.gg/K2BtH2Ebwy',c:'#5865f2',ext:1,cls:'big',img:px('aus_b'),x:'Server beitreten'},
  {t:'YouTube',p:'Rennvideos, Highlights und Shorts',i:'play',href:'https://www.youtube.com/@GermanFormulaLeague',c:'#ff0033',ext:1},
  {t:'TikTok',p:'Ergebnisse, Zeitungen und Clips',i:'play',href:'https://www.tiktok.com/@germanformulaleague0',c:'#25c2d4',ext:1},
  {t:'Socials',p:'Alle Kanäle der Liga und der Fahrer',i:'live',href:'#socials',c:'#f43f5e'},
  {t:'Unterstützen',p:'Die Liga freiwillig über Ko-fi unterstützen',i:'heart',href:'#support',c:'#ff5e5b'}])}
 ${grp('Verwaltung und Rechtliches','',[{t:'Stewards-Büro',p:'Ergebnisse, Strafen und Bewertungen eintragen',i:'lock',href:'stewards.html#verwaltung',c:'#94a3b8',x:'Nur Rennleitung'},{t:'Impressum',p:'Anbieter und Kontakt',i:'info',href:'#impressum',c:'#64748b'},{t:'Datenschutz',p:'Welche Daten wofür verarbeitet werden',i:'shield',href:'#datenschutz',c:'#64748b'}],'sm')}</section>`}

/* ---------- Wetter (Open-Meteo, erst beim Öffnen geladen) ---------- */
const WX={k:null};
const WMO=(c,n)=>c===0?['Klar',n?'moon':'sun']:c<=2?['Leicht bewölkt',n?'moon':'sun']:c===3?['Bewölkt','cloud']:c<=48?['Nebel','cloud']:c<=57?['Nieselregen','drop']:c<=67?['Regen','drop']:c<=77?['Schnee','cloud']:c<=82?['Schauer','drop']:['Gewitter','bolt'];
function wxTracks(){return[...new Set(ALL.filter(r=>!done(r)&&rt(r).getTime()+3*36e5>Date.now()).map(r=>r.tk))].filter(k=>G.tracks[k]&&G.tracks[k].lat!=null).slice(0,6)}
function pgWetter(){const tks=wxTracks();if(!tks.includes(WX.k))WX.k=tks[0];
 return head('Wetter','Live von Open-Meteo','Echte Vorhersage für die Rennstrecken der nächsten Rennen. Dein Browser lädt die Daten erst beim Öffnen dieser Seite.','mia_a')+
 `<section class="wrap"><div class="bar">${seg('wx',tks.map(k=>[k,esc(G.tracks[k].n[0])]),WX.k)}</div><div id="wx" class="wx"></div></section>`}
function wxRender(){const el=$('#wx');if(!el)return;const k=WX.k,t=G.tracks[k];if(!t){el.innerHTML='<div class="card empty">Für die nächsten Rennen fehlen Koordinaten.</div>';return}
 el.innerHTML='<div class="card empty">Wetter wird geladen …</div>';
 fetch(`https://api.open-meteo.com/v1/forecast?latitude=${t.lat}&longitude=${t.lon}&current=temperature_2m,weather_code,wind_speed_10m,precipitation,is_day&hourly=temperature_2m,precipitation_probability,weather_code,wind_speed_10m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=7`)
 .then(r=>r.json()).then(d=>{if(WX.k===k&&$('#wx'))wxDraw(d,t,k)}).catch(()=>{if($('#wx'))$('#wx').innerHTML='<div class="card empty">Die Wetterdaten konnten gerade nicht geladen werden.</div>'})}
function wxDraw(d,t,k){const off=(d.utc_offset_seconds||0)*1e3,H=d.hourly,ep=s=>Date.parse(s+':00Z')-off,c=d.current||{},[cw,ci]=WMO(c.weather_code,c.is_day===0);
 const rc=ALL.filter(r=>!done(r)&&r.tk===k&&rt(r).getTime()>Date.now()-3*36e5).slice(0,2).map(r=>{const ts=rt(r).getTime();let bi=-1,bd=1e15;H.time.forEach((x,i)=>{const q=Math.abs(ep(x)-ts);if(q<bd){bd=q;bi=i}});
  const ok=bd<54e5,[w,i]=ok?WMO(H.weather_code[bi],H.is_day&&H.is_day[bi]===0):['',''];return`<div class="card wx-c"><span class="tag">Rennstart · ${esc(gp(r))}</span><h3>${dayWord(rt(r))}, ${dd(rt(r))} · ${hh(rt(r))} Uhr</h3>${ok?`<div class="wx-big">${ic(i)}<b>${Math.round(H.temperature_2m[bi])}°</b></div><p>${w} · Regenrisiko ${H.precipitation_probability[bi]??0} % · Wind ${Math.round(H.wind_speed_10m[bi])} km/h</p>`:`<p class="xmu">Die Vorhersage reicht sieben Tage weit. Für dieses Rennen gibt es sie ab ${dd(new Date(ts-6*864e5))}.</p>`}</div>`}).join('');
 let i0=H.time.findIndex(x=>ep(x)>=Date.now()-36e5);if(i0<0)i0=0;
 const hrs=H.time.slice(i0,i0+24).map((x,j)=>{const i=i0+j,[,ic_]=WMO(H.weather_code[i],H.is_day&&H.is_day[i]===0),p=H.precipitation_probability[i]||0;return`<div class="wx-h"><small>${p2(new Date(ep(x)).getHours())}:00</small>${ic(ic_)}<b>${Math.round(H.temperature_2m[i])}°</b><em style="--p:${p}%">${p} %</em></div>`}).join('');
 const days=d.daily.time.map((x,i)=>{const[w,ic_]=WMO(d.daily.weather_code[i]),dt=new Date(x+'T12:00:00');return`<div class="card wx-d"><small>${i===0?'Heute':WD[dt.getDay()]+' '+p2(dt.getDate())+'.'+p2(dt.getMonth()+1)+'.'}</small>${ic(ic_)}<b>${Math.round(d.daily.temperature_2m_max[i])}°<span>${Math.round(d.daily.temperature_2m_min[i])}°</span></b><em>${w}</em><em>${d.daily.precipitation_probability_max[i]??0} % Regen</em></div>`}).join('');
 $('#wx').innerHTML=`<div class="wx-top"><div class="card wx-c wx-now"><span class="tag">Jetzt in ${esc(t.n[0])}</span><div class="wx-big">${ic(ci)}<b>${Math.round(c.temperature_2m)}°</b></div><p>${cw} · Wind ${Math.round(c.wind_speed_10m)} km/h · ${c.precipitation||0} mm Niederschlag</p><small class="xmu">${esc(t.n[1])}</small></div>${rc}</div>
 <h3 class="xh">Die nächsten 24 Stunden</h3><div class="card wx-hs drag">${hrs}</div><h3 class="xh">Sieben Tage</h3><div class="wx-ds">${days}</div><p class="xnote">Wetterdaten: Open-Meteo.com (CC BY 4.0). Alle Zeiten in deutscher Zeit.</p>`;dragScroll($('#wx'))}

/* ---------- Marktwerte ---------- */
const MK={s:'w'};
function mkRows(){return G.mw.f.map(([id,n,w])=>{const i=id||Object.keys(NAME).find(k=>NAME[k]===n)||n,s=mwArr(i),pv=s.length>1?s[s.length-2]:w;return{id:i,n,w,d:+(w-pv).toFixed(1),s}})}
function pgMarkt(){const R=mkRows();if(!R.length)return head('Marktwerte','Fahrermarkt','Noch keine Marktwerte eingetragen.','esp_a');const top=R.slice().sort((a,b)=>b.w-a.w)[0],sum=R.reduce((a,r)=>a+r.w,0),up=R.slice().sort((a,b)=>b.d-a.d)[0];
 return head('Marktwerte','Fahrermarkt','Was jeder Fahrer wert ist. Die Liga setzt die Werte nach jedem Rennwochenende, getrennt von der Bewertung. Klick auf einen Fahrer zeigt den ganzen Verlauf.','esp_a')+
 `<section class="wrap"><div class="xkpis">${[['Fahrer am Markt',R.length,''],['Höchster Wert',esc(top.n),fN(top.w,1)+' Mio. €'],['Größter Sprung',up&&up.d>0?esc(up.n):'–',up&&up.d>0?'+'+fN(up.d,1)+' Mio. €':''],['Gesamtwert',fN(sum,1)+' Mio. €','Ø '+fN(sum/R.length,1)+' Mio. €']].map(([k,v,s])=>`<div class="card kp"><span>${k}</span><b>${v}</b><small>${s}</small></div>`).join('')}</div>
 <div class="bar">${seg('mk',[['w','Nach Wert'],['d','Nach Änderung'],['n','Nach Name']],MK.s)}<a class="btn pri" href="${BER('mkt')}">${ic('chart')}An der Börse handeln</a></div><div id="mk" class="card mk"></div><p class="xnote">${esc(G.mw.stand)}</p></section>`}
function mkRender(){const el=$('#mk');if(!el)return;const R=mkRows().sort((a,b)=>MK.s==='d'?b.d-a.d:MK.s==='n'?a.n.localeCompare(b.n,'de'):b.w-a.w),mx=Math.max(...R.map(r=>r.w));
 el.innerHTML=R.map((r,i)=>`<a class="mk-r" href="#markt/${esc(r.id)}" style="--tc:${tc(dTeam(r.id))};--w:${(r.w/mx*100).toFixed(1)}%"><b class="mk-p">${i+1}</b>${av(r.id,'sm')}<span class="mk-n">${esc(r.n)}<small>${esc(tn(dTeam(r.id)))}</small></span><span class="mk-b"><i></i></span>${spark(r.s,90,26)}<em class="${r.d>0?'up':r.d<0?'down':''}">${r.d?(r.d>0?'+':'')+fN(r.d,1):'±0'}</em><strong>${fN(r.w,1)} Mio. €</strong></a>`).join('')}
function openMw(id){const m=MW[id];if(m==null)return;const ser=mwSer(id),a=ser.map(x=>x.v),hi=Math.max(...a),lo=Math.min(...a),st=a[0],rk=Object.keys(MW).sort((x,y)=>MW[y]-MW[x]).indexOf(id)+1,t=dTeam(id);
 overlay('md mw',`<div class="mwo-h" style="--tc:${tc(t)}">${av(id,'xl')}<div><span class="tag">Fahrermarkt · Platz ${rk} von ${Object.keys(MW).length}</span><h2>${esc(nm(id))}</h2><p>${esc(tn(t))} · ${roleTxt(id)}</p></div><b class="mwo-v">${fN(m,1)}<small>Mio. €</small></b></div>
 <div class="mwo-c">${area(ser,'mw',220)}</div>
 <div class="rm-f">${[['Aktuell',fN(m,1)+' Mio. €'],['Start',fN(st,1)+' Mio. €'],['Höchster Wert',fN(hi,1)+' Mio. €'],['Tiefster Wert',fN(lo,1)+' Mio. €'],['Seit Start',(m-st>=0?'+':'')+fN(m-st,1)+' Mio. €'],['Börsenkurs',eur(m*1e4)]].map(([k,v])=>`<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
 <div class="mwo-l">${ser.slice().reverse().map((x,i,arr)=>{const p=arr[i+1],d=p?x.v-p.v:0;return`<div><span>${esc(x.l)}</span><em class="${d>0?'up':d<0?'down':''}">${p?(d>0?'+':'')+fN(d,1):'Start'}</em><b>${fN(x.v,1)} Mio. €</b></div>`}).join('')}</div>
 <div class="rm-a"><a class="btn pri" href="#fahrer/${id}">${ic('helmet')}Zum Fahrerprofil</a><a class="btn" href="${BER('mkt')}">${ic('chart')}An der Börse handeln</a></div>`,()=>{if(/^#markt\//.test(location.hash))history.replaceState(null,'','#markt')})}

/* ---------- Bewertung ---------- */
function pgBewertung(){const B=G.bew;if(!B.f.length)return head('Bewertung','Fahrer-Rating','Noch keine Bewertungen.','can_b');const groups=B.niv.map(n=>[n,B.f.filter(f=>tierOf(f.sc)[0]===n[0])]).filter(g=>g[1].length);
 return head('Bewertung','Fahrer-Rating','Jeder Fahrer wird nach jedem Rennen bewertet. Es zählen nur Fahren und Fehler. Der Wert ist der Schnitt aller bewerteten Rennen, höchstens 100.','can_b')+
 `<section class="wrap"><div class="bw-k">${B.skala.map(([k,n,m,info])=>`<div class="card bw-s"><b>${n}<em>${m}</em></b><p>${esc(info)}</p></div>`).join('')}</div>
 ${groups.map(([n,fs])=>`<h2 class="bw-h"><i class="tier t${n[0]}">${n[0]}</i>${esc(n[1])}<small>ab ${n[2]} Punkten · ${fs.length} Fahrer</small></h2><div class="bw-l">${fs.map(f=>`<details class="card bw-f" id="bw-${f.id}" style="--tc:${tc(dTeam(f.id))}"><summary>${av(f.id)}<span class="bw-n"><b>${esc(nm(f.id))}</b><small>${f.n} Rennen bewertet${dTeam(f.id)?' · '+esc(tn(dTeam(f.id))):''}</small></span><span class="bw-bars">${B.skala.map(([k,nn,m])=>`<i><small>${nn}</small><u><em style="width:${(f.a[k]/m*100).toFixed(0)}%"></em></u><b>${fN(f.a[k],1)}</b></i>`).join('')}</span><span class="bw-ring" style="--p:${f.sc}"><b>${fN(f.sc,1)}</b></span></summary><div class="bw-d">${f.k?`<p class="bw-kr">${esc(f.k)}</p>`:''}<div class="bw-sp">${spark(f.r.map(x=>x[2]),600,50,'sp big')}</div><ul>${f.r.map(([s,r,sc,kz])=>{const R=RK[s+'/'+r];return`<li><b>${fN(sc,0)}</b><span><em>${R?esc(gp(R))+' · '+esc(SE[s].name):esc(s+' '+r)}</em>${esc(kz)}</span></li>`}).join('')}</ul><a class="lnk" href="#fahrer/${f.id}">Zum Fahrerprofil ${ic('arrow')}</a></div></details>`).join('')}</div>`).join('')}
 <p class="xnote">Stand: ${esc(B.stand)}. Ein Klick auf einen Fahrer zeigt die Bewertung jedes einzelnen Rennens.</p></section>`}

/* ---------- Strafen ---------- */
const PCON=s=>s.type==='quali'?'Ausschluss vom Qualifying':s.type==='season'?'Ausschluss aus der laufenden Saison':'Grid-Strafe, '+s.grid+(s.grid>1?' Startplätze':' Startplatz')+' zurück';
function pgStrafen(){const steps=((G.penRules&&G.penRules.steps)||[]).slice().sort((a,b)=>a.at-b.at),all=[];
 Object.entries(G.pen).forEach(([sid,a])=>a.forEach(([d,r,p,lap,why])=>all.push({sid,d,r,p:(p===0||p==='0')?0:Math.max(1,+p||1),lap,why})));
 const rk=Object.entries(penTot).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]),mx=Math.max(15,...steps.map(s=>s.at));
 return head('Strafen','Rennleitung','Strafpunkte gelten saisonübergreifend und verfallen nicht. Ab bestimmten Punkteständen folgt automatisch eine Konsequenz im nächsten Rennen.','aus_c')+
 `<section class="wrap"><div class="xkpis">${[['Vorfälle',all.length],['Strafpunkte gesamt',all.reduce((a,x)=>a+x.p,0)],['Fahrer mit Punkten',rk.length],['Höchster Stand',rk[0]?esc(nm(rk[0][0]))+' · '+rk[0][1]:'–']].map(([k,v])=>`<div class="card kp"><span>${k}</span><b>${v}</b></div>`).join('')}</div>
 <div class="st-top"><div class="card st-l"><h3 class="xh">Strafpunkte-Konto</h3>${rk.length?rk.map(([d,n])=>{const nx=steps.find(s=>s.at>n);return`<a class="st-r" href="#fahrer/${d}">${av(d,'sm')}<span><b>${esc(nm(d))}</b><small>${nx?'Nächste Stufe bei '+nx.at+' Punkten: '+PCON(nx):'Höchste Stufe erreicht'}</small></span><em style="--p:${Math.min(100,n/mx*100)}%"><i></i></em><strong>${n}</strong></a>`}).join(''):'<p class="xmu">Noch keine Strafpunkte.</p>'}</div>
 <div class="card st-k"><h3 class="xh">Strafkatalog</h3><ol>${steps.map(s=>`<li class="t-${s.type}"><b>${s.at}</b><span>${PCON(s)}</span></li>`).join('')}</ol></div></div>
 <h3 class="xh">Alle Vorfälle</h3><div class="card tb-card"><table class="tbl"><thead><tr><th>Rennen</th><th>Fahrer</th><th>Runde</th><th>Vorfall</th><th>Strafe</th></tr></thead><tbody>${all.slice().reverse().map(x=>{const R=RK[x.sid+'/'+x.r];return`<tr data-href="#fahrer/${x.d}"><td>${R?esc(gp(R)):esc(x.r)}<small class="xmu"> · ${esc(SE[x.sid].name)}</small></td><td class="dn"><a href="#fahrer/${x.d}">${av(x.d,'sm')}<span>${esc(nm(x.d))}</span></a></td><td>${x.lap?'Runde '+esc(x.lap):'–'}</td><td>${esc(x.why)}</td><td><b class="pen ${x.p?'':'w'}">${x.p?x.p+(x.p>1?' Punkte':' Punkt'):'Verwarnung'}</b></td></tr>`}).join('')}</tbody></table></div></section>`}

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
function pgSupport(){return head('Unterstützen','Ko-fi','Die Liga ist kostenlos. Wer möchte, kann sie freiwillig unterstützen.','aus_b')+
 `<section class="wrap"><div class="card su-c"><i class="su-i">${ic('heart')}</i><h2>Danke, dass du die GFL unterstützen willst</h2><p>Spenden laufen über Ko-fi. Dafür gibt es keine Vorteile im Rennen, im Casino oder in „Mein Bereich“: Spielgeld bleibt Spielgeld und lässt sich nicht kaufen.</p><a class="btn pri" href="${G.kofi}" target="_blank" rel="noopener">${ic('heart')}Zur Ko-fi-Seite</a><small class="xmu">Ko-fi ist ein externer Dienst. Die Seite öffnet sich erst, wenn du klickst.</small></div></section>`}
function pgLegal(k){const L=window.GFL_LEGAL?window.GFL_LEGAL(G.impressum,esc):null;const t=k==='impressum'?'Impressum':'Datenschutzerklärung';
 return head(t,'Rechtliches',k==='impressum'?'Angaben zum Anbieter dieser Seite.':'Welche Daten diese Seite verarbeitet und welche Rechte du hast.','aus_c')+`<section class="wrap"><article class="card legal">${L?(k==='impressum'?L.imp():L.ds()):'<p>Wird geladen …</p>'}</article></section>`}

/* ---------- Overlays, Suche ---------- */
let ovClose=null;
function overlay(cls,html,onClose){closeOv(true);const o=D.createElement('div');o.className='ov '+cls;o.setAttribute('role','dialog');o.setAttribute('aria-modal','true');o.innerHTML=`<div class="ov-bg" data-act="close"></div><div class="ov-p"><button class="ov-x" data-act="close" aria-label="Schließen">${ic('close')}</button>${html}</div>`;D.body.appendChild(o);D.body.classList.add('lock');ovClose=onClose||null;
 requestAnimationFrame(()=>{o.classList.add('in');fit(o);cars(o);count(o);areaHover(o);tick();const x=o.querySelector('.ov-x');if(x)x.focus({preventScroll:true})})}
function closeOv(silent){$$('.ov').forEach(o=>o.remove());D.body.classList.remove('lock');const f=ovClose;ovClose=null;if(f&&!silent)f()}
function cmd(){const items=[...[['start','Start','home'],['tabelle','Tabelle','trophy'],['kalender','Kalender','cal'],['fahrer','Fahrer','helmet'],['news','News','news'],['mehr','Alle Bereiche','grid'],['wetter','Wetter','sun'],['markt','Marktwerte','chart'],['bewertung','Bewertung','star'],['strafen','Strafen','shield'],['rekorde','Hall of Fame','trophy'],['socials','Socials','play'],['support','Unterstützen','heart'],['impressum','Impressum','info'],['datenschutz','Datenschutz','shield']].map(([k,t,i])=>({t,s:'Seite',i,go:()=>location.hash=k})),
 ...[['acc','Mein Bereich · Übersicht','wallet'],['shop','Shop','cart'],['mkt','Börse','chart'],['home','Zuhause und Garage','home'],['vault','Tresor und Gold','coins'],['hub','Trophäen','trophy'],['rank','Rangliste','star'],['casino','Grand Casino','chip']].map(([k,t,i])=>({t,s:'Mein Bereich',i,go:()=>location.href=BER(k)})),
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
 o.innerHTML=`<div class="gate-box"><img src="logo.png" alt=""><h2 id="gate-h">Willkommen bei der GFL</h2><p>${b.me?'Schön, dass du wieder da bist, '+esc(b.me)+'.':'Fährst du in der German Formula League? Dann melde dich mit deinem Zugangscode an.'}</p>
 <div class="gate-b">${b.me?'':`<a class="btn pri" href="${BER()}" data-gate="in">${ic('lock')}Als Fahrer anmelden</a>`}<button class="btn ${b.me?'pri':''}" data-gate="ok">${b.me?'Weiter':'Website ansehen'}</button></div>
 <p class="gate-n"><b>Datenschutz:</b> Wenn du unter 18 Jahre alt bist, nutze diese Seite bitte nur mit Erlaubnis deiner Eltern. Diese Seite verwendet keine Cookies, kein Tracking und keine Werbung. Beim Aufruf verarbeitet unser Hoster GitHub technisch notwendige Daten wie deine IP-Adresse. Mehr in der <a href="#datenschutz" data-gate="ok">Datenschutzerklärung</a> und im <a href="#impressum" data-gate="ok">Impressum</a>.</p></div>`;
 D.body.appendChild(o);requestAnimationFrame(()=>o.classList.add('in'));
 o.addEventListener('click',e=>{const g=e.target.closest('[data-gate]');if(!g)return;try{localStorage.setItem('gfl-hinweis',isoToday());if(g.dataset.gate==='ok'&&!b.me)localStorage.setItem('gfl-gast','1')}catch(x){}o.classList.remove('in');setTimeout(()=>o.remove(),250)})}

/* ---------- Router ---------- */
const LEGACY={championship:'tabelle',marktwerte:'markt',unterstuetzen:'support',vorschau:'start',rennen:'kalender'};
const PAGES={start:startA,tabelle:pgTabelle,kalender:pgKalender,fahrer:pgFahrer,news:pgNews,mehr:pgMehr,wetter:pgWetter,markt:pgMarkt,bewertung:pgBewertung,strafen:pgStrafen,rekorde:pgRekorde,socials:pgSocials,support:pgSupport,impressum:()=>pgLegal('impressum'),datenschutz:()=>pgLegal('datenschutz')};
const AFTER={wetter:wxRender,markt:mkRender,tabelle:tbRender,kalender:kalRender,fahrer:frRender,news:nwRender};
const TITLE={start:'',tabelle:'Tabelle',kalender:'Kalender',fahrer:'Fahrer',news:'News',mehr:'Alle Bereiche',wetter:'Wetter',markt:'Marktwerte',bewertung:'Bewertung',strafen:'Strafen',rekorde:'Hall of Fame',socials:'Socials',support:'Unterstützen',impressum:'Impressum',datenschutz:'Datenschutz'};
let curP=null,curKey='';
function route(){let h=decodeURIComponent(location.hash.slice(1)).split('/');if(/^[ABCD]$/.test(h[0]))h=h.slice(1);
 if(h[0]==='verwaltung'){location.replace('stewards.html#verwaltung');return}
 if(h[0]==='bereich'||h[0]==='casino'){location.replace(BER(h[0]==='casino'?'casino':(h[1]||'acc')));return}
 if(LEGACY[h[0]]){const v=h[0]==='vorschau';h[0]=LEGACY[h[0]];if(v)setTimeout(()=>openRace(NEXT.key),400)}
 const p=PAGES[h[0]]?h[0]:'start',sub=h[1]||'';
 if(p==='kalender'&&SE[sub])KS.s=sub;if(p==='tabelle'){if(['d','t','m','a'].includes(sub))TB.v=sub;else if(SE[sub])TB.s=sub}
 const key=p+(p==='fahrer'&&sub?'/'+sub:'');
 if(key===curKey&&(p==='news'||p==='markt'||p==='bewertung')){closeOv(true);after(p,sub);return}
 curKey=key;curP=p;closeOv(true);const m=$('#pg');m.className='pg-'+p+(p==='fahrer'&&sub?' pg-driver':'');
 m.innerHTML=p==='fahrer'&&sub?pgDriver(sub):PAGES[p]();
 D.title=(p==='fahrer'&&sub&&NAME[sub]?nm(sub)+' · ':TITLE[p]?TITLE[p]+' · ':'')+'German Formula League';
 $$('header.nav nav a[data-k]').forEach(a=>a.classList.toggle('on',a.dataset.k===p||(a.dataset.k==='mehr'&&MORE.includes(p))));
 const n=$('header.nav nav'),o=n&&n.querySelector('a.on');if(o&&n.scrollWidth>n.clientWidth)n.scrollLeft=o.offsetLeft-(n.clientWidth-o.offsetWidth)/2;
 if(AFTER[p])AFTER[p]();fit(m);cars(m);count(m);tilt(m);dragScroll(m);areaHover(m);tick();scrollTo(0,0);
 if(!ST){m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter')}after(p,sub)}
function after(p,sub){if(!sub)return;
 if(p==='news'&&NI[sub]!=null)openNews(sub);
 if(p==='markt'&&MW[sub]!=null)openMw(sub);
 if(p==='bewertung'){const d=$('#bw-'+CSS.escape(sub));if(d){d.open=true;setTimeout(()=>{const y=d.getBoundingClientRect().top+scrollY-130;scrollTo({top:y,behavior:ST?'auto':'smooth'});d.classList.add('flash')},60)}}}
addEventListener('hashchange',route);

D.addEventListener('click',e=>{const a=e.target.closest('[data-act]');
 if(a){const k=a.dataset.act;
  if(k==='close'){closeOv();return}
  else if(k==='cmd'){cmd();return}
  else if(k==='ics'){ics(a.dataset.key);return}}
 const sg=e.target.closest('[data-seg] button');if(sg){const n=sg.parentNode.dataset.seg,k=sg.dataset.k;$$('button',sg.parentNode).forEach(b=>b.classList.toggle('on',b===sg));
  if(n==='wx'){WX.k=k;wxRender()}else if(n==='mk'){MK.s=k;mkRender()}else if(n==='tb-s'){TB.s=k;tbRender()}else if(n==='tb-v'){TB.v=k;tbRender()}else if(n==='ks'){KS.s=k;kalRender()}else if(n==='fs-f'){FS.f=k;frRender()}else if(n==='fs-o'){FS.o=k;frRender()}else if(n==='nw-f'){NW.f=k;nwRender()}return}
 const so=e.target.closest('th[data-sort]');if(so){const k=so.dataset.sort;TB.dir=TB.sort===k?-TB.dir:1;TB.sort=k;tbRender();return}
 const rc=e.target.closest('[data-race]');if(rc&&!e.target.closest('a[href]:not([data-race])')){e.preventDefault();openRace(rc.dataset.race);return}
 const tr=e.target.closest('tr[data-href]');if(tr&&!e.target.closest('a')){location.hash=tr.dataset.href.slice(1);return}
 const lk=e.target.closest('a[href^="#"]');if(lk&&D.querySelector('.ov')&&!lk.closest('.cm-l')){const h=lk.getAttribute('href');if(h===location.hash){closeOv(true);return}}
 if(!e.target.closest('details.me-m'))$$('details.me-m[open]').forEach(x=>x.removeAttribute('open'))});
D.addEventListener('input',e=>{const t=e.target;if(t.id==='tb-q'){TB.q=t.value;tbRender()}if(t.id==='fs-q'){FS.q=t.value;frRender()}if(t.id==='nw-q'){NW.q=t.value;nwRender()}});
D.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();cmd();return}if(e.key==='Escape'){if(D.querySelector('.ov'))closeOv();$$('details.me-m[open]').forEach(x=>x.removeAttribute('open'))}});
addEventListener('storage',e=>{if(/^gfl-bereich/.test(e.key||'')){const b=$('#mebox');if(b)b.innerHTML=meChip()}});

shell();route();welcome();
window.GFL_DEBUG={G,SR,SE,career};
}
boot();
})();
