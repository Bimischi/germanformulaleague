/* GFL Tabelle wie auf der bisherigen Seite, im neuen Look. Erzeugt von make_tabelle.py */
window.GFL_TAB=(function(){
"use strict";
function H(c){return c.map(function(col,i){return '<rect y="'+(20/c.length*i).toFixed(3)+'" width="30" height="'+(20/c.length+0.02).toFixed(3)+'" fill="'+col+'"/>';}).join('');}
function V(c){return c.map(function(col,i){return '<rect x="'+(30/c.length*i).toFixed(3)+'" width="'+(30/c.length+0.02).toFixed(3)+'" height="20" fill="'+col+'"/>';}).join('');}
function R(c){return '<rect width="30" height="20" fill="'+c+'"/>';}
var UJ='<rect width="30" height="20" fill="#012169"/><path d="M0 0L30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0L30 20M30 0L0 20" stroke="#C8102E" stroke-width="1.5"/><path d="M15 0V20M0 10H30" stroke="#fff" stroke-width="6"/><path d="M15 0V20M0 10H30" stroke="#C8102E" stroke-width="3.4"/>';
var US=(function(){var s='<rect width="30" height="20" fill="#B22234"/>';for(var i=1;i<13;i+=2)s+='<rect y="'+(i*20/13).toFixed(2)+'" width="30" height="'+(20/13).toFixed(2)+'" fill="#fff"/>';return s+'<rect width="12" height="10.77" fill="#3C3B6E"/>';})();
var FLAG={
  de:H(['#000','#DD0000','#FFCE00']),at:H(['#C8102E','#fff','#C8102E']),nl:H(['#AE1C28','#fff','#21468B']),hu:H(['#CE2939','#fff','#477050']),
  mc:H(['#CE1126','#fff']),pl:H(['#fff','#DC143C']),az:H(['#0092BC','#E4002B','#00AF66']),hr:H(['#FF0000','#fff','#171796']),
  it:V(['#009246','#fff','#CE2B37']),fr:V(['#0055A4','#fff','#EF4135']),be:V(['#000','#FDDA24','#EF3340']),
  es:'<rect width="30" height="20" fill="#AA151B"/><rect y="5" width="30" height="10" fill="#F1BF00"/>',
  ch:R('#DA291C')+'<rect x="12.6" y="4" width="4.8" height="12" fill="#fff"/><rect x="9" y="7.6" width="12" height="4.8" fill="#fff"/>',
  jp:R('#fff')+'<circle cx="15" cy="10" r="6" fill="#BC002D"/>',
  cn:R('#DE2910')+'<polygon points="6,2.6 7.3,6.4 11.2,6.4 8,8.7 9.3,12.5 6,10.2 2.7,12.5 4,8.7 0.8,6.4 4.7,6.4" fill="#FFDE00"/>',
  tr:R('#E30A17')+'<circle cx="11.5" cy="10" r="5" fill="#fff"/><circle cx="12.8" cy="10" r="4" fill="#E30A17"/><circle cx="18" cy="10" r="1.7" fill="#fff"/>',
  ca:'<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#D80621"/><rect x="22.5" width="7.5" height="20" fill="#D80621"/><polygon points="15,4 16.4,7.6 18.8,6.8 17.8,10.8 19.6,11.4 15,15 10.4,11.4 12.2,10.8 11.2,6.8 13.6,7.6" fill="#D80621"/>',
  mx:V(['#006847','#fff','#CE1126'])+'<circle cx="15" cy="10" r="2.6" fill="#8C6A2F"/>',
  br:R('#009C3B')+'<polygon points="15,2.5 27,10 15,17.5 3,10" fill="#FFDF00"/><circle cx="15" cy="10" r="4.2" fill="#002776"/>',
  sa:R('#006C35')+'<rect x="8" y="6" width="14" height="3" rx="1" fill="#fff" opacity=".6"/><rect x="8" y="12" width="14" height="1.6" fill="#fff"/>',
  bh:R('#CE1126')+'<polygon points="0,0 8,0 11,2 8,4 11,6 8,8 11,10 8,12 11,14 8,16 11,18 8,20 0,20" fill="#fff"/>',
  qa:R('#8A1538')+'<polygon points="0,0 9,0 12,1.1 9,2.2 12,3.3 9,4.4 12,5.5 9,6.6 12,7.7 9,8.8 12,10 9,11.1 12,12.2 9,13.3 12,14.4 9,15.5 12,16.6 9,17.7 12,18.8 9,20 0,20" fill="#fff"/>',
  ae:H(['#00732F','#fff','#000'])+'<rect width="8" height="20" fill="#FF0000"/>',
  sg:H(['#EF3340','#fff'])+'<circle cx="6.5" cy="5" r="3" fill="#fff"/><circle cx="7.7" cy="5" r="2.7" fill="#EF3340"/>',
  pt:'<rect width="30" height="20" fill="#FF0000"/><rect width="12" height="20" fill="#006600"/><circle cx="12" cy="10" r="3.6" fill="#FFCC00"/>',
  gb:UJ,us:US,
  au:'<rect width="30" height="20" fill="#012169"/><g transform="scale(.5)">'+UJ+'</g><circle cx="7.5" cy="15.5" r="1.7" fill="#fff"/><circle cx="23" cy="4" r="1" fill="#fff"/><circle cx="19.5" cy="9" r="1" fill="#fff"/><circle cx="26.5" cy="8.5" r="1" fill="#fff"/><circle cx="23" cy="16" r="1.1" fill="#fff"/>'
};
function flag(code,cls){
  if(!code) return '';
  var b=FLAG[code];
  if(!b) return '<span class="flag flag-x '+(cls||'')+'">'+esc(String(code).toUpperCase())+'</span>';
  return '<svg class="flag '+(cls||'')+'" viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">'+b+'</svg>';
}
var NATS=[['','Keine Angabe'],['de','Deutschland'],['at','Österreich'],['ch','Schweiz'],['nl','Niederlande'],['be','Belgien'],['pl','Polen'],['tr','Türkei'],['hr','Kroatien'],['it','Italien'],['fr','Frankreich'],['es','Spanien'],['gb','Großbritannien'],['hu','Ungarn'],['pt','Portugal'],['us','USA']];
/* Offizieller F1-Kalender 2025 in Rennreihenfolge (5. Feld: 1 = Sprint-Wochenende 2025), danach weitere Strecken */
var GP=[
  ['au','Großer Preis von Australien','Melbourne','AUS'],['cn','Großer Preis von China','Shanghai','CHN',1],['jp','Großer Preis von Japan','Suzuka','JPN'],
  ['bh','Großer Preis von Bahrain','Sakhir','BHR'],['sa','Großer Preis von Saudi-Arabien','Jeddah','SAU'],['us','Großer Preis von Miami','Miami','MIA',1],
  ['it','Großer Preis der Emilia-Romagna','Imola','EMI'],['mc','Großer Preis von Monaco','Monte Carlo','MON'],['es','Großer Preis von Spanien','Barcelona','ESP'],
  ['ca','Großer Preis von Kanada','Montreal','CAN'],['at','Großer Preis von Österreich','Spielberg','AUT'],['gb','Großer Preis von Großbritannien','Silverstone','GBR'],
  ['be','Großer Preis von Belgien','Spa-Francorchamps','BEL',1],['hu','Großer Preis von Ungarn','Budapest','HUN'],['nl','Großer Preis der Niederlande','Zandvoort','NED'],
  ['it','Großer Preis von Italien','Monza','ITA'],['az','Großer Preis von Aserbaidschan','Baku','AZE'],['sg','Großer Preis von Singapur','Marina Bay','SIN'],
  ['us','Großer Preis der USA','Austin','USA',1],['mx','Großer Preis von Mexiko','Mexiko-Stadt','MEX'],['br','Großer Preis von Brasilien','São Paulo','BRA',1],
  ['us','Großer Preis von Las Vegas','Las Vegas','LVG'],['qa','Großer Preis von Katar','Lusail','QAT',1],['ae','Großer Preis von Abu Dhabi','Yas Marina','ABU'],
  ['es','Großer Preis von Madrid','Madrid','MAD'],['pt','Großer Preis von Portugal','Portimão','POR']
];
var GP_2025=24;
var SUN='<circle cx="12" cy="12" r="4.5" fill="#FFCC00"/><g stroke="#FFCC00" stroke-width="2" stroke-linecap="round"><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></g>';
var CLOUD='<path d="M7 16h10a4 4 0 0 0 .4-8 5.5 5.5 0 0 0-10.6 1.3A3.4 3.4 0 0 0 7 16z" fill="#AEB6C4"/>';
var DROPS='<g stroke="#4FA3FF" stroke-width="2" stroke-linecap="round"><path d="M8.5 18.5l-1 3M12.5 18.5l-1 3M16.5 18.5l-1 3"/></g>';
var MOON='<path d="M15.5 3a9 9 0 1 0 6 14.5A7.5 7.5 0 0 1 15.5 3z" fill="#E6E1C5"/>';
var WX={
  dry:['Trocken',SUN],
  wet:['Nass',CLOUD+DROPS],
  mixed:['Wechselhaft','<g transform="translate(5 -3) scale(.62)">'+SUN+'</g>'+CLOUD],
  night:['Nacht',MOON],
  nightwet:['Nacht, nass','<g transform="translate(6 -1) scale(.6)">'+MOON+'</g>'+CLOUD+DROPS]
};
function wx(w){var x=WX[w];return x?'<svg class="wx" viewBox="0 0 24 24" role="img" aria-label="'+x[0]+'"><title>'+x[0]+'</title>'+x[1]+'</svg>':'';}
 /* ---------- Tabelle wie auf der bisherigen Seite: Wertungen, Ergebnis-Matrix, Einzelrennen ---------- */
 const ESC=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const done=r=>!!(r&&r.results&&r.results.length);
 const sprintDone=r=>!!(r&&r.sprint&&r.sprint.results&&r.sprint.results.length);
 const counted=r=>done(r)||sprintDone(r);
 const resOf=(r,d)=>(r.results||[]).find(x=>x.d===d)||null;
 const sprintRes=(r,d)=>((r.sprint&&r.sprint.results)||[]).find(x=>x.d===d)||null;
 const sprintVenue=r=>{const p=r.sprint||{};return p.track?{name:p.name||p.track,track:p.track,flag:p.flag||'',short:p.short||'',own:true}:{name:r.name,track:r.track,flag:r.flag,short:r.short,own:false}};
 const sortedRaces=s=>s.races.map((r,i)=>({r,i})).sort((a,b)=>{const x=a.r.date||'9999-99-99',y=b.r.date||'9999-99-99';return x<y?-1:x>y?1:a.i-b.i}).map(o=>o.r);
 const sprintPts=s=>(s.sprintPoints&&s.sprintPoints.length)?s.sprintPoints:s.points.map(p=>Math.ceil(p/2));
 const rPts=(s,r,d)=>{const x=resOf(r,d);if(!x)return 0;let p=0;const m=r.full?2:1;
  if(!x.s&&x.p)p+=(+s.points[x.p-1]||0);if(r.fl===d&&+s.flPoint&&!x.s&&x.p&&(!s.flTop10||x.p<=10))p+=+s.flPoint;
  if(r.pole===d&&+s.polePoint&&x.s!=='DNS')p+=+s.polePoint;if(r.clean===d&&+s.cleanPoint&&x.s!=='DNS')p+=+s.cleanPoint;
  if(r.ot===d&&+s.otPoint&&x.s!=='DNS')p+=+s.otPoint;if(r.dotd===d&&+s.dotdPoint&&x.s!=='DNS')p+=+s.dotdPoint;if(x.a&&+s.attendPoint&&x.s!=='DNS')p+=+s.attendPoint;return p*m};
 const sPts=(s,r,d)=>{const x=sprintRes(r,d);if(!x)return 0;let p=0;if(!x.s&&x.p)p+=+sprintPts(s)[x.p-1]||0;if(x.a!==false&&x.s!=='DNS'&&+s.attendPoint)p+=+s.attendPoint;return p};
 const pts=(s,r,d)=>rPts(s,r,d)+sPts(s,r,d);
 const fmtP=n=>{n=Math.round((+n||0)*10)/10;return String(n).replace('.',',')};
 const cmpCnt=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return b[i]-a[i];return 0};
 const rank=(rows,same)=>rows.forEach((r,i)=>{r.pos=(i>0&&same(rows[i-1],r))?rows[i-1].pos:i+1});
 const drv=(s,id)=>s.drivers.find(d=>d.id===id)||null;
 const team=(s,id)=>s.teams.find(t=>t.id===id)||null;
 const dName=(s,id)=>{const d=drv(s,id);return d?d.name:'Unbekannt'};
 const NOT={name:'Ohne Team',color:'#4A505C'};
 const curTeam=(s,id)=>{const d=drv(s,id);if(!d||d.active===false)return{name:'Ehemaliger',color:'#4A505C'};return team(s,d.team)||NOT};
 const tmTag=t=>`<span class="ct-tm"><i style="background:${ESC(t.color)}"></i>${ESC(t.name)}</span>`;
 const raceOrder=r=>{const o={'':0,DNF:1,DSQ:2,DNS:3};return (r.results||[]).slice().sort((a,b)=>(o[a.s||'']-o[b.s||''])||((a.p||99)-(b.p||99)))};
 const rLabel=(r,i)=>r.slot?(r.weekend?'WE'+r.weekend+' ':'')+r.slot:'R'+(i+1);
 const dLong=r=>{if(!r.date)return 'Datum offen';const d=new Date(r.date+'T12:00:00');return isNaN(d)?r.date:d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})};
 const dLink=(s,id)=>`<a href="#fahrer/${ESC(id)}">${ESC(dName(s,id))}</a>`;
 const natFlag=(s,id)=>{const d=drv(s,id);return d&&d.nat?flag(d.nat)+' ':''};
 const parseT=t=>{if(!t)return 0;const m=String(t).trim().match(/^(?:(\d+):)?(\d{1,2})[.,](\d{1,3})$/);if(!m)return 0;return (+(m[1]||0))*60000+(+m[2])*1000+(+(m[3]+'00').slice(0,3))};
 const fmtGap=ms=>{const s=ms/1000;if(s<60)return '+'+s.toFixed(3);const m=Math.floor(s/60);return '+'+m+':'+(s-m*60).toFixed(3).padStart(6,'0')};
 const CATS=[
  {id:'fahrer',label:'Fahrer'},
  {id:'team',label:'Teams'},
  {id:'fl',label:'Fastest Lap',title:'Schnellste Runden',test:(r,x,d)=>r.fl===d},
  {id:'dotd',label:'Driver of the Day',title:'Driver of the Day',test:(r,x,d)=>r.dotd===d},
  {id:'ot',label:'Meiste Überholungen',title:'Meiste Überholungen',test:(r,x,d)=>r.ot===d},
  {id:'clean',label:'Sauberster Fahrer',title:'Sauberster Fahrer',test:(r,x,d)=>r.clean===d},
  {id:'pole',label:'Pole',title:'Pole-Positions',test:(r,x,d)=>r.pole===d},
  {id:'podium',label:'Podien',title:'Podiumsplätze',test:(r,x)=>x&&!x.s&&x.p&&x.p<=3},
  {id:'siege',label:'Siege',title:'Rennsiege',test:(r,x)=>x&&!x.s&&x.p===1},
  {id:'dnf',label:'Ausfälle',title:'Ausfälle (DNF)',test:(r,x)=>x&&x.s==='DNF'}];
 function driverRows(s){
  const races=sortedRaces(s).filter(counted),ids=[],seen={};
  s.drivers.forEach(d=>{if(d.active!==false&&!seen[d.id]){seen[d.id]=1;ids.push(d.id)}});
  races.forEach(r=>(r.results||[]).concat((r.sprint&&r.sprint.results)||[]).forEach(x=>{if(!seen[x.d]){seen[x.d]=1;ids.push(x.d)}}));
  const rows=ids.map(id=>{let total=0,fls=0,starts=0;const cnt=Array(40).fill(0);
   races.forEach(r=>{total+=pts(s,r,id);const x=resOf(r,id);if(x&&x.s!=='DNS')starts++;if(x&&!x.s&&x.p)cnt[x.p-1]++;if(r.fl===id)fls++});
   return{id,total,cnt,fls,starts}});
  rows.sort((a,b)=>b.total-a.total||cmpCnt(a.cnt,b.cnt)||dName(s,a.id).localeCompare(dName(s,b.id)));
  rank(rows,(a,b)=>a.total===b.total&&cmpCnt(a.cnt,b.cnt)===0);
  return rows}
 function teamRows(s){
  const races=sortedRaces(s).filter(counted),map={},order=[];
  const get=id=>{if(!map[id]){map[id]={id,total:0,per:{},cnt:Array(40).fill(0),names:{}};order.push(id)}return map[id]};
  s.teams.forEach(t=>get(t.id));s.drivers.forEach(d=>{if(d.active!==false&&d.team)get(d.team).names[d.id]=1});
  races.forEach(r=>{(r.results||[]).forEach(x=>{const row=get(x.t||''),p=rPts(s,r,x.d);row.total+=p;row.per[r.id]=(row.per[r.id]||0)+p;row.names[x.d]=1;if(!x.s&&x.p)row.cnt[x.p-1]++});
   ((r.sprint&&r.sprint.results)||[]).forEach(x=>{const row=get(x.t||''),p=sPts(s,r,x.d);row.total+=p;row.per[r.id]=(row.per[r.id]||0)+p;row.names[x.d]=1})});
  const rows=order.map(id=>map[id]).filter(r=>Object.keys(r.names).length>0);
  rows.sort((a,b)=>b.total-a.total||cmpCnt(a.cnt,b.cnt));
  rank(rows,(a,b)=>a.total===b.total&&cmpCnt(a.cnt,b.cnt)===0);
  return rows}
 function posCell(s,r,d,noSpr){
  const x=resOf(r,d),sx0=sprintRes(r,d);
  if((!done(r)||!x)&&sx0&&!noSpr)return `<span class="cell na" title="${ESC((r.short||r.name)+' · Sprint '+(sx0.s||'P'+sx0.p)+' · '+fmtP(sPts(s,r,d))+' Pkt'+(done(r)?'':' · Hauptrennen noch offen'))}">${done(r)?'–':'·'}</span><small class="spr" title="Sprint">S${ESC(sx0.s||sx0.p)}</small>`;
  if(!done(r))return '<span class="cell na">·</span>';
  if(!x)return '<span class="cell na" title="Nicht teilgenommen">–</span>';
  let cls,txt;const tip=[r.short||r.name];
  if(x.s){cls=x.s.toLowerCase();txt=x.s;tip.push(x.s)}else{txt=x.p;cls=x.p<=3?'p'+x.p:(+s.points[x.p-1]?'pz':'out');tip.push('P'+x.p)}
  const p=pts(s,r,d),sx=sprintRes(r,d);if(sx)tip.push('Sprint '+(sx.s||'P'+sx.p));if(r.full)tip.push('100-%-Rennen');if(sx)tip.push('davon Sprint '+fmtP(sPts(s,r,d)));tip.push(fmtP(p)+' Pkt');
  if(r.pole===d){cls+=' pole';tip.push('Pole'+(r.poleTime?' '+r.poleTime:''))}
  if(r.fl===d){cls+=' fl';tip.push('Fastest Lap'+(r.flTime?' '+r.flTime:''))}
  if(r.dotd===d){cls+=' dotd';tip.push('Driver of the Day')}
  if(r.ot===d)tip.push('Meiste Überholungen');if(r.clean===d)tip.push('Sauberster Fahrer');if(x.a)tip.push('bis Rennende dabei');
  return `<span class="cell ${cls}" title="${ESC(tip.join(' · '))}">${ESC(txt)}</span>${sx&&!noSpr?`<small class="spr" title="Sprint">S${ESC(sx.s||sx.p)}</small>`:''}`}
 function statRows(races,fixed){
  const st=r=>r.results.filter(x=>x.s!=='DNS').length,dn=r=>r.results.filter(x=>x.s==='DNF').length;
  const row=(l,fn)=>`<tr class="st"><th class="sx0"></th><th class="sx1 sl">${l}</th>${fixed>2?`<td colspan="${fixed-2}"></td>`:''}${races.map(r=>`<td>${done(r)?fn(r):'<span class="mu">·</span>'}</td>`).join('')}</tr>`;
  return row('Teilnehmer',st)+row('Ausfälle',dn)+row('Ausfallquote',r=>{const n=st(r);return n?Math.round(dn(r)/n*100)+'%':'–'})+
   `<tr class="st"><th class="sx0"></th><th class="sx1 sl">Wetter</th>${fixed>2?`<td colspan="${fixed-2}"></td>`:''}${races.map(r=>`<td>${wx(r.weather)}</td>`).join('')}</tr>`}
 const raceHeads=races=>races.map((r,i)=>`<th class="c"><button class="rh" data-tb-race="${ESC(r.id)}" title="${ESC(r.name+(r.full?' · 100-%-Rennen, doppelte Punkte':'')+(r.sprint?' · mit Sprint'+(sprintVenue(r).own?' in '+sprintVenue(r).track:''):''))} ansehen">${flag(r.flag)}<b>${ESC(r.short||'R'+(i+1))}</b><small>${ESC(rLabel(r,i))}</small>${r.full?'<i class="x2">×2</i>':''}${r.sprint?`<i class="sp">${sprintVenue(r).own?'S · '+ESC(sprintVenue(r).short||sprintVenue(r).track):'Sprint'}</i>`:''}</button></th>`).join('');
 const legend=()=>`<div class="ct-lg" aria-label="Legende"><span><span class="cell p1">1</span><span class="cell p2">2</span><span class="cell p3">3</span>Podium</span><span><span class="cell pz">7</span>Punkte</span><span><span class="cell out">14</span>ohne Punkte</span><span><span class="cell dnf">DNF</span>Ausfall</span><span><span class="cell dsq">DSQ</span>disqualifiziert</span><span><span class="cell out pole">4</span>Pole</span><span><span class="cell out fl">4</span>Fastest Lap</span><span><span class="cell out dotd">4</span>Driver of the Day</span><span>${wx('dry')}${wx('wet')}${wx('night')}Wetter</span></div>`;
 function vDrivers(s){
  const races=sortedRaces(s),rows=driverRows(s),lead=rows.length?rows[0].total:0,any=races.some(done);
  if(!rows.length)return '<div class="ct-empty">Noch keine Fahrer eingetragen.</div>';
  return `<div class="ct-w"><table class="ct-t"><thead>${statRows(races,6)}<tr class="hd"><th class="sx0">Pos</th><th class="sx1">Fahrer</th><th>Team</th><th class="num">Punkte</th><th class="num">Diff.</th><th class="num" title="Schnellste Runden">FL</th>${raceHeads(races)}</tr></thead><tbody>${rows.map(row=>`<tr${any&&row.pos===1?' class="lead"':''}><td class="sx0 pos">${any?row.pos:'–'}</td><td class="sx1 drv">${natFlag(s,row.id)}${dLink(s,row.id)}</td><td>${tmTag(curTeam(s,row.id))}</td><td class="num total">${fmtP(row.total)}</td><td class="num mu">${row.total===lead?'—':'−'+fmtP(lead-row.total)}</td><td class="num">${row.fls||'<span class="mu">0</span>'}</td>${races.map(r=>`<td class="c">${posCell(s,r,row.id)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
 function vTeams(s){
  const races=sortedRaces(s),rows=teamRows(s),lead=rows.length?rows[0].total:0,any=races.some(done);
  if(!rows.length)return '<div class="ct-empty">Noch keine Teams mit Fahrern.</div>';
  return `<div class="ct-w"><table class="ct-t"><thead>${statRows(races,5)}<tr class="hd"><th class="sx0">Pos</th><th class="sx1">Team</th><th>Fahrer</th><th class="num">Punkte</th><th class="num">Diff.</th>${raceHeads(races)}</tr></thead><tbody>${rows.map(row=>{const t=team(s,row.id)||{name:row.id?'Gelöschtes Team':'Ohne Team',color:'#4A505C'};
   return `<tr${any&&row.pos===1?' class="lead"':''}><td class="sx0 pos">${any?row.pos:'–'}</td><td class="sx1 drv">${tmTag(t)}</td><td class="mu">${Object.keys(row.names).map(id=>`<a href="#fahrer/${ESC(id)}">${ESC(dName(s,id))}</a>`).join(', ')}</td><td class="num total">${fmtP(row.total)}</td><td class="num mu">${row.total===lead?'—':'−'+fmtP(lead-row.total)}</td>${races.map(r=>{if(!counted(r))return '<td class="c"><span class="cell na">·</span></td>';if(!(r.id in row.per))return '<td class="c"><span class="cell na">–</span></td>';const p=row.per[r.id];return `<td class="c"><span class="cell tp ${p>0?'pz':'out'}" title="${ESC((r.short||r.name)+': '+fmtP(p)+' Pkt')}">${fmtP(p)}</span></td>`}).join('')}</tr>`}).join('')}</tbody></table></div>`}
 function vCount(s,cat){
  const races=sortedRaces(s),dn=races.filter(done);
  const rows=driverRows(s).map(b=>({id:b.id,total:b.total,n:dn.filter(r=>cat.test(r,resOf(r,b.id),b.id)).length})).filter(r=>r.n>0);
  if(!rows.length)return `<div class="ct-empty">Für „${ESC(cat.label)}“ gibt es in dieser Saison noch nichts zu zeigen.</div>`;
  rows.sort((a,b)=>b.n-a.n||b.total-a.total);rank(rows,(a,b)=>a.n===b.n);
  return `<div class="ct-w"><table class="ct-t"><thead>${statRows(races,4)}<tr class="hd"><th class="sx0">Pos</th><th class="sx1">Fahrer</th><th>Team</th><th class="num">Anzahl</th>${raceHeads(races)}</tr></thead><tbody>${rows.map(row=>`<tr${row.pos===1?' class="lead"':''}><td class="sx0 pos">${row.pos}</td><td class="sx1 drv">${natFlag(s,row.id)}${dLink(s,row.id)}</td><td>${tmTag(curTeam(s,row.id))}</td><td class="num total">${row.n}</td>${races.map(r=>!done(r)?'<td class="c"><span class="cell na">·</span></td>':`<td class="c">${cat.test(r,resOf(r,row.id),row.id)?posCell(s,r,row.id):'<span class="cell na"></span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
 function vRace(s,r,sess){
  const races=sortedRaces(s),idx=races.indexOf(r),prev=races[idx-1],next=races[idx+1],sv=sprintVenue(r);
  let h=`<section class="ct-rh">${flag(r.flag,'big')||'<span></span>'}<div><p class="ct-eb">Rennen ${idx+1} von ${races.length}${r.slot?' · '+(r.weekend?'Rennwochenende '+ESC(r.weekend)+', ':'')+ESC(r.slot):''} · ${ESC(s.name)}</p><h2>${ESC(r.name)}</h2><p class="ct-meta">${[ESC(r.track),ESC(dLong(r)),r.time?ESC(r.time)+' Uhr':'',r.laps?ESC(r.laps)+' Runden':''].filter(Boolean).join(' · ')} ${wx(r.weather)}${r.full?' <span class="ct-b full">100-%-Rennen · doppelte Punkte</span>':''}${r.sprint?` <span class="ct-b sprint">${sv.own?'Sprint in '+ESC(sv.track):'mit Sprint'}</span>`:''}</p></div><div class="ct-nav">${prev?`<button class="ct-btn" data-tb-race="${ESC(prev.id)}">← ${ESC(prev.short||'Zurück')}</button>`:''}${next?`<button class="ct-btn" data-tb-race="${ESC(next.id)}">${ESC(next.short||'Weiter')} →</button>`:''}</div></section>`;
  const se=sess==='quali'?'quali':(sess==='sprint'&&r.sprint)?'sprint':'rennen';
  h+=`<div class="ct-ch" role="group" aria-label="Session">${[['rennen','Rennen'],['quali','Qualifying']].concat(r.sprint?[['sprint','Sprint']]:[]).map(o=>`<button data-tb-sess="${o[0]}" class="${se===o[0]?'on':''}">${o[1]}</button>`).join('')}</div>`;
  if(se==='quali')return h+vQuali(s,r);
  if(se==='sprint')return h+vSprint(s,r);
  if(!done(r))return h+`<div class="ct-empty">Noch nicht gefahren. Geplant für ${ESC(dLong(r))}${r.time?', '+ESC(r.time)+' Uhr':''}.</div>`;
  const order=raceOrder(r),win=order[0],hasTm=r.results.some(x=>x.tm),hasBl=r.results.some(x=>x.bl),hasIg=r.results.some(x=>x.ig);
  const fact=(c,l,d,t)=>`<div class="ct-fact ${c}"><p>${l}</p><b>${d?ESC(dName(s,d)):'<span class="mu">nicht eingetragen</span>'}${t?` <small>${ESC(t)}</small>`:''}</b></div>`;
  h+=`<section class="ct-facts">${fact('win','Sieger',win&&!win.s?win.d:null)}${fact('pole','Pole-Position',r.pole,r.poleTime)}${fact('fl','Schnellste Runde',r.fl,r.flTime)}${fact('dotd','Driver of the Day',r.dotd)}${fact('ot','Meiste Überholungen',r.ot)}${fact('clean','Sauberster Fahrer',r.clean)}</section>`;
  h+=`<div class="ct-w"><table class="ct-t ct-r"><thead><tr class="hd"><th>Pos</th><th>Fahrer</th><th>Team</th>${hasTm?'<th class="num">Zeit / Abstand</th>':''}${hasBl?'<th class="num">Beste Runde</th>':''}${hasIg?'<th>Ingame-Strafe</th>':''}${r.sprint?'<th class="num">Rennen</th><th class="num">Sprint</th><th class="num">Gesamt</th>':'<th class="num">Punkte</th>'}<th>Auszeichnungen</th></tr></thead><tbody>`;
  order.forEach(x=>{const t=team(s,x.t)||NOT,b=[];
   if(r.pole===x.d)b.push('<span class="ct-b pole">Pole</span>');if(r.fl===x.d)b.push('<span class="ct-b fl">Fastest Lap</span>');if(r.dotd===x.d)b.push('<span class="ct-b dotd">Driver of the Day</span>');if(r.ot===x.d)b.push('<span class="ct-b ot">Meiste Überholungen</span>');if(r.clean===x.d)b.push('<span class="ct-b clean">Sauberster Fahrer</span>');
   h+=`<tr><td>${posCell(s,r,x.d,1)}</td><td class="drv">${natFlag(s,x.d)}${dLink(s,x.d)}</td><td>${tmTag(t)}</td>${hasTm?`<td class="num">${ESC(x.tm||'')}</td>`:''}${hasBl?`<td class="num${r.fl===x.d?' flt':''}">${ESC(x.bl||'')}</td>`:''}${hasIg?`<td>${x.ig?`<span class="ct-ig">${ESC(x.ig)}</span>${x.igw?` <span class="mu">${ESC(x.igw)}</span>`:''}`:''}</td>`:''}${r.sprint?`<td class="num">${fmtP(rPts(s,r,x.d))}</td><td class="num">${fmtP(sPts(s,r,x.d))}</td><td class="num total">${fmtP(pts(s,r,x.d))}</td>`:`<td class="num total">${fmtP(rPts(s,r,x.d))}</td>`}<td><div class="ct-bs">${b.join('')}</div></td></tr>`});
  h+='</tbody></table></div>';
  const pen=(s.penalties||[]).filter(e=>e.r===r.id);
  if(pen.length)h+=`<section class="ct-pen"><p class="ct-eb">Stewards</p>${pen.map(e=>`<p><b>${ESC(dName(s,e.d))}</b>${e.lap?' (Runde '+ESC(e.lap)+')':''}: ${ESC(e.p)} ${+e.p===1?'Strafpunkt':'Strafpunkte'}${e.why?' · '+ESC(e.why):''}</p>`).join('')}<a class="ct-btn" href="#strafen">Alle Strafen</a></section>`;
  return h}
 function vQuali(s,r){
  const q=(r.quali||[]).filter(x=>x.p).sort((a,b)=>a.p-b.p);
  if(!q.length)return `<div class="ct-empty">Noch kein Qualifying eingetragen.${r.pole?' Pole: '+ESC(dName(s,r.pole))+(r.poleTime?' in '+ESC(r.poleTime):'')+'.':''}</div>`;
  const best=parseT(q[0].tm),qt=d=>{const x=resOf(r,d),dd=drv(s,d);return team(s,x?x.t:(dd?dd.team:''))||NOT};
  return `<div class="ct-w"><table class="ct-t ct-r"><thead><tr class="hd"><th>Pos</th><th>Fahrer</th><th>Team</th><th class="num">Rundenzeit</th><th class="num">Abstand</th></tr></thead><tbody>${q.map(x=>{const ms=parseT(x.tm);return `<tr><td><span class="cell ${x.p<=3?'p'+x.p:'out'}">${x.p}</span></td><td class="drv">${natFlag(s,x.d)}${dLink(s,x.d)}</td><td>${tmTag(qt(x.d))}</td><td class="num total">${ESC(x.tm||'–')}</td><td class="num mu">${x.p===1?'Pole':(ms&&best?fmtGap(ms-best):'')}</td></tr>`}).join('')}</tbody></table></div>`}
 function vSprint(s,r){
  const o={'':0,DNF:1,DSQ:2,DNS:3},l=(r.sprint.results||[]).slice().sort((a,b)=>(o[a.s||'']-o[b.s||''])||((a.p||99)-(b.p||99))),sv=sprintVenue(r);
  const hv=sv.own?`<p class="ct-spv">${flag(sv.flag)} Der Sprint fährt auf einer eigenen Strecke: <b>${ESC(sv.name)}</b> (${ESC(sv.track)})${r.sprint.date&&r.sprint.date!==r.date?' · '+ESC(dLong({date:r.sprint.date})):''}</p>`:'';
  if(!l.length)return hv+'<div class="ct-empty">Der Sprint ist noch nicht eingetragen.</div>';
  const hasTm=l.some(x=>x.tm),hasBl=l.some(x=>x.bl);
  return hv+`<div class="ct-w"><table class="ct-t ct-r"><thead><tr class="hd"><th>Pos</th><th>Fahrer</th><th>Team</th>${hasTm?'<th class="num">Zeit / Abstand</th>':''}${hasBl?'<th class="num">Beste Runde</th>':''}<th class="num">Punkte</th></tr></thead><tbody>${l.map(x=>{const t=team(s,x.t)||NOT,cls=x.s?x.s.toLowerCase():x.p<=3?'p'+x.p:(+sprintPts(s)[x.p-1]?'pz':'out');return `<tr><td><span class="cell ${cls}">${ESC(x.s||x.p)}</span></td><td class="drv">${natFlag(s,x.d)}${dLink(s,x.d)}</td><td>${tmTag(t)}</td>${hasTm?`<td class="num">${ESC(x.tm||'')}</td>`:''}${hasBl?`<td class="num">${ESC(x.bl||'')}</td>`:''}<td class="num total">${fmtP(sPts(s,r,x.d))}</td></tr>`}).join('')}</tbody></table></div>`}
 /* Ganze Seite: Filter (Saison, Wertung, Rennen) und Ansicht */
 function render(seasons,sid,st){
  const s=(seasons.find(x=>x.id===sid)||seasons[0]);if(!s)return '<div class="ct-empty">Noch keine Saison.</div>';
  const races=sortedRaces(s);let r=st.race!=='all'?races.find(x=>x.id===st.race):null;if(!r)st.race='all';
  const cat=CATS.find(c=>c.id===st.cat)||CATS[0];
  let h=`<div class="ct-f"><div class="ct-fr"><span class="ct-fl">Saison</span><div class="ct-ch">${seasons.map(x=>`<button data-tb-s="${ESC(x.id)}" class="${x.id===s.id?'on':''}">${ESC(x.name)}</button>`).join('')}</div></div>`+
   `<div class="ct-fr"><span class="ct-fl">Wertung</span><div class="ct-ch">${CATS.map(c=>`<button data-tb-cat="${c.id}" class="${!r&&c.id===cat.id?'on':''}">${c.label}</button>`).join('')}</div></div>`+
   `<div class="ct-fr"><span class="ct-fl">Rennen</span><div class="ct-ch rr">${`<button data-tb-race="all" class="${r?'':'on'}">Alle</button>`}${races.map((x,i)=>`<button data-tb-race="${ESC(x.id)}" class="${r===x?'on':''}" title="${ESC(x.name)}">${flag(x.flag)}<b>${ESC(x.short||'R'+(i+1))}</b><small>${ESC(rLabel(x,i))}</small></button>`).join('')}</div></div></div>`;
  if(r)return h+vRace(s,r,st.sess);
  const nDone=races.filter(done).length,title=cat.id==='fahrer'?'Fahrerwertung':cat.id==='team'?'Teamwertung':cat.title;
  h+=`<div class="ct-hd"><div><h2>${ESC(title)}</h2><p class="ct-meta">${ESC(s.name)}${s.game?' · '+ESC(s.game):''} · ${nDone} von ${races.length} Rennen gefahren</p></div>${cat.id==='team'?'':legend()}</div>`;
  if(!races.length)return h+'<div class="ct-empty">Noch keine Rennen im Kalender.</div>';
  if(cat.id==='team'&&s.noTeams)return h+`<div class="ct-empty">In der ${ESC(s.name)} fährt jeder für sich, es gibt keine Teamwertung.</div>`;
  return h+(cat.id==='fahrer'?vDrivers(s):cat.id==='team'?vTeams(s):vCount(s,cat))}
 return {render,flag,wx,CATS};

})();
