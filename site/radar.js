/* GFL Wetterradar: Wolken und Regen über einer OpenStreetMap-Karte, Daten von Open-Meteo (CC BY 4.0).
   Aus der alten Seite (stewards.html) übernommen, aufgeräumt und als eigenes Modul für die neue Seite.
   Lädt erst etwas, wenn die Wetter-Seite geöffnet wird. */
(function(){
'use strict';
const STR=()=>window.STRECKEN||{};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>String(n).padStart(2,'0');
const WD=['So','Mo','Di','Mi','Do','Fr','Sa'];

/* ---------- Wetterart, Namen, Spiel-Einstellung ---------- */
function kind(code,rain){
 if(code>=95)return'storm';
 if(code>=71&&code<=77||code===85||code===86)return'snow';
 if(code===65||code===67||code===82||(rain!=null&&rain>=2.5))return'heavy';
 if(code>=51||(rain!=null&&rain>=0.3))return'rain';
 if(code===45||code===48)return'fog';
 if(code===3)return'cloud';
 if(code===1||code===2)return'part';
 return'clear'}
const NAME={storm:'Gewitter',snow:'Schnee',heavy:'Starker Regen',rain:'Regen',fog:'Nebel',cloud:'Bedeckt',part:'Leicht bewölkt',clear:'Klar'};
/* Wetterstufen in F1 25: Klar, Leicht bewölkt, Bedeckt, Leichter Regen, Starker Regen, Gewitter */
const GAME={clear:'Klar',part:'Leicht bewölkt',cloud:'Bedeckt',fog:'Bedeckt',rain:'Leichter Regen',heavy:'Starker Regen',storm:'Gewitter',snow:'Bedeckt'};
const GAMES=['Klar','Leicht bewölkt','Bedeckt','Leichter Regen','Starker Regen','Gewitter'];
function icon(k,day){
 const sun=day?'<g class="sun-r"><circle cx="32" cy="32" r="10" fill="#FFCC00"/><g stroke="#FFCC00" stroke-width="3" stroke-linecap="round"><path d="M32 12v5M32 47v5M12 32h5M47 32h5M18 18l3.5 3.5M42.5 42.5L46 46M18 46l3.5-3.5M42.5 21.5L46 18"/></g></g>':'<path d="M38 14a16 16 0 1 0 12 24A13 13 0 0 1 38 14z" fill="#DCE3F0"/>';
 const cl=(x,y,s,c)=>`<g class="cl"><path transform="translate(${x} ${y}) scale(${s})" d="M14 40h30a10 10 0 0 0 1-20 14 14 0 0 0-27 3 8.5 8.5 0 0 0-4 17z" fill="${c}"/></g>`;
 const drops=(n,c)=>{let o='';for(let i=0;i<n;i++)o+=`<path class="dr" d="M${22+i*7} 50l-2 6" stroke="${c}" stroke-width="3" stroke-linecap="round"/>`;return'<g>'+o+'</g>'};
 let b='';
 if(k==='clear')b=sun;
 else if(k==='part')b='<g transform="translate(-8 -8) scale(.85)">'+sun+'</g>'+cl(6,6,.92,'#C9D1DE');
 else if(k==='cloud')b=cl(-8,-4,.82,'#8D97A8')+cl(4,4,.9,'#C2CAD6');
 else if(k==='fog')b=cl(2,-2,.9,'#AEB6C4')+'<g stroke="#AEB6C4" stroke-width="3" stroke-linecap="round" class="cl"><path d="M14 50h36M18 56h28"/></g>';
 else if(k==='rain')b=cl(2,-6,.92,'#AEB6C4')+drops(3,'#4FA3FF');
 else if(k==='heavy')b=cl(2,-8,.95,'#7D8696')+drops(4,'#2F86FF');
 else if(k==='storm')b=cl(2,-8,.95,'#6B7383')+'<path class="bolt" d="M34 38l-7 12h6l-3 10 10-14h-6l4-8z" fill="#FFCC00"/>'+drops(2,'#4FA3FF');
 else b=cl(2,-6,.92,'#C2CAD6')+'<g fill="#fff"><circle class="dr" cx="24" cy="52" r="2"/><circle class="dr" cx="32" cy="54" r="2"/><circle class="dr" cx="40" cy="52" r="2"/></g>';
 return'<svg class="wx-ic" viewBox="0 0 64 64" aria-hidden="true">'+b+'</svg>'}

/* ---------- Renntag: typische F1-Startzeit der Strecke in Ortszeit (STRECKEN[k].rz) ---------- */
/* Offizielle F1-Startzeiten (Ortszeit, Kalender 2025), falls in STRECKEN keine eigene steht */
const RZ={aus:15,chn:15,jpn:14,bhr:18,ksa:20,mia:16,imo:15,mon:15,esp:15,can:14,aut:15,gbr:15,bel:15,hun:15,ned:15,ita:15,aze:15,sgp:20,usa:14,mex:14,bra:14,lvg:20,qat:19,abu:17};
const rz=k=>{const t=STR()[k];return t&&t.rz!=null?+t.rz:RZ[k]!=null?RZ[k]:15};
const local=(d,h)=>new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10),h)).toISOString().slice(0,13)+':00';
const approx=(d,k)=>Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10),rz(k));
const raceOk=(d,k)=>{const ts=approx(d,k);return ts+3*36e5>Date.now()&&ts<Date.now()+15*864e5};
const from=(d,k)=>{const x=new Date(approx(d,k)-15*864e5);return WD[x.getDay()]+' '+p2(x.getDate())+'.'+p2(x.getMonth()+1)+'.'};

/* ---------- Vorhersage für einen Punkt (Strecke), 15 Minuten im Speicher ---------- */
const PT={};
function point(k){const t=STR()[k];if(!t||t.lat==null)return Promise.resolve(null);
 const c=PT[k];if(c&&c.at>Date.now()-15*60e3)return c.p;
 const u=`https://api.open-meteo.com/v1/forecast?latitude=${t.lat}&longitude=${t.lon}&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,precipitation,cloud_cover,relative_humidity_2m,is_day&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,cloud_cover,wind_speed_10m,relative_humidity_2m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=16`;
 const p=fetch(u).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{if(!d)delete PT[k];return d});
 PT[k]={at:Date.now(),p};return p}
/* Wetter zur Rennzeit aus einer Punkt-Vorhersage */
/* Open-Meteo: Werte zur Stunde X gelten für die Stunde davor. Das Rennen (Start bis +1,5 h) steckt also in den Stunden X+1 und X+2. */
const SEV={clear:0,part:1,cloud:2,fog:2,snow:2,rain:3,heavy:4,storm:5};
function atRace(d,date,k){if(!d||!d.hourly)return null;const H=d.hourly,i=H.time.indexOf(local(date,rz(k)));if(i<0)return null;
 const j=Math.min(i+1,H.time.length-1),j2=Math.min(i+2,H.time.length-1),ka=kind(H.weather_code[j],H.precipitation[j]),kb=kind(H.weather_code[j2],H.precipitation[j2]),kd=SEV[kb]>SEV[ka]?kb:ka;
 const pp=Math.max(H.precipitation_probability[j]||0,H.precipitation_probability[j2]||0),mm=(H.precipitation[j]||0)+(H.precipitation[j2]||0)*.5;
 return{i,k:kd,day:!!H.is_day[i],t:H.temperature_2m[i],pp,mm,w:H.wind_speed_10m[i],cc:H.cloud_cover[i],hum:H.relative_humidity_2m[i],game:GAME[kd]}}

/* Renntag in Viertelstunden (Open-Meteo minutely_15, nur der eine Tag, 15 Minuten im Speicher) */
const QH={};
function qh(k,date){const t=STR()[k];if(!t||t.lat==null||!/^\d{4}-\d\d-\d\d$/.test(date||''))return Promise.resolve(null);
 const id=k+'|'+date,c=QH[id];if(c&&c.at>Date.now()-15*60e3)return c.p;
 const u=`https://api.open-meteo.com/v1/forecast?latitude=${t.lat}&longitude=${t.lon}&minutely_15=temperature_2m,precipitation,weather_code,is_day&timezone=auto&start_date=${date}&end_date=${date}`;
 const p=fetch(u).then(r=>r.ok?r.json():null).catch(()=>null).then(d=>{if(!d||!d.minutely_15){delete QH[id];return null}return d});
 QH[id]={at:Date.now(),p};return p}
/* Fenster: eine Stunde vor dem Start (Qualifying) bis 1,5 Stunden nach dem Start (Rennen, Sprint 1 Stunde), in Viertelstunden.
   Jede Viertelstunde zeigt den Wert, der zu ihrer Uhrzeit vorhergesagt ist (wie bei jeder Wetter-App).
   Module für F1 25: gleiches Wetter am Stück wird ein Modul; Qualifying höchstens 3, Rennen höchstens 5 (Wunsch der Ligaleitung).
   Sind es mehr Wechsel, geht die kürzeste Phase im Nachbarn mit dem ähnlichsten Wetter auf (bevorzugt so, dass die erlaubte Zahl Module erhalten bleibt). */
const GI=s=>GAMES.indexOf(s.game);
function plan(q,d,date,k,sp){const h=rz(k),s0=h*60-60,s1=h*60,s2=s1+(sp?60:90),T=m=>p2(Math.floor(m/60))+':'+p2(m%60);
 const H=d&&d.hourly,hi=m=>H?H.time.indexOf(date+'T'+p2(Math.ceil(m/60))+':00'):-1,Q=[];
 for(let m=s0;m<s2;m+=15){let o=null;const j=hi(m);
  if(q){const M=q.minutely_15,i=M.time.indexOf(date+'T'+T(m));if(i>=0&&M.weather_code[i]!=null)o={k:kind(M.weather_code[i],(M.precipitation[i]||0)*4),t:M.temperature_2m[i],day:M.is_day[i]!==0}}
  if(!o&&j>=0)o={k:kind(H.weather_code[j],H.precipitation[j]),t:H.temperature_2m[j],day:!!H.is_day[j]};
  if(!o)return null;
  Q.push(Object.assign(o,{m,lab:T(m),pp:j>=0?H.precipitation_probability[j]||0:null,ses:m<s1?'q':'r'}))}
 const join=S=>{for(let i=S.length-1;i>0;i--){const a=S[i-1],b=S[i];if(a.game===b.game){a.y=b.y;a.n+=b.n;if(SEV[b.k]>SEV[a.k])a.k=b.k;S.splice(i,1)}}return S};
 const seg=(a,b,mx)=>{const S=join(Q.filter(o=>o.m>=a&&o.m<b).map(o=>({x:o.m,y:o.m+15,n:1,k:o.k,game:GAME[o.k],day:o.day})));
  /* Jedes Modul mindestens 30 Minuten (Wunsch der Ligaleitung, 19.12.2026): kurzer Regen wird auf 30 Minuten verlängert
     (z. B. Regen um 14:00, danach trocken: Leichter Regen 14:00 bis 14:30), kurze trockene Phasen gehen im Nachbarn mit dem ähnlichsten Wetter auf. */
  for(let g=0;g<24&&S.length>1;g++){const i=S.findIndex(s=>s.n<2);if(i<0)break;const s=S[i],L=S[i-1],R=S[i+1];
   if(SEV[s.k]>=3){const t=[R,L].filter(x=>x&&x.n>=2&&SEV[x.k]<3).sort((x,y)=>y.n-x.n)[0];if(t){if(t===R){t.x+=15;s.y+=15}else{t.y-=15;s.x-=15}t.n--;s.n++;continue}}
   const t=!L?R:!R?L:Math.abs(GI(L)-GI(s))<=Math.abs(GI(R)-GI(s))?L:R;t.x=Math.min(t.x,s.x);t.y=Math.max(t.y,s.y);t.n+=s.n;if(SEV[s.k]>=3&&SEV[s.k]>SEV[t.k]){t.k=s.k;t.game=s.game}S.splice(i,1);join(S)}
  const jn=i=>S[i-1]&&S[i+1]&&S[i-1].game===S[i+1].game?1:0;
  while(S.length>mx){let bi=0;S.forEach((s,i)=>{const c=S[bi];if(s.n<c.n||s.n===c.n&&(jn(i)<jn(bi)||jn(i)===jn(bi)&&SEV[s.k]<SEV[c.k]))bi=i});
   const s=S[bi],L=S[bi-1],R=S[bi+1],t=!L?R:!R?L:Math.abs(GI(L)-GI(s))<=Math.abs(GI(R)-GI(s))?L:R;
   t.x=Math.min(t.x,s.x);t.y=Math.max(t.y,s.y);t.n+=s.n;S.splice(bi,1);join(S)}
  return S.map(s=>Object.assign(s,{lab:T(s.x)+'–'+T(s.y),min:s.y-s.x}))};
 return{h,s0,s1,s2,sp:!!sp,Q,q:seg(s0,s1,3),r:seg(s1,s2,5),qMax:3,rMax:5,fine:!!q,T}}

/* ---------- Karte ---------- */
const TILE={},GRID={};let WR=null,LOOP=0;
const mx=(lon,z)=>(lon+180)/360*256*Math.pow(2,z);
const my=(lat,z)=>{const s=Math.sin(lat*Math.PI/180);return(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*256*Math.pow(2,z)};
const lonOf=(x,z)=>x/(256*Math.pow(2,z))*360-180;
const latOf=(y,z)=>{const n=Math.PI-2*Math.PI*y/(256*Math.pow(2,z));return 180/Math.PI*Math.atan(0.5*(Math.exp(n)-Math.exp(-n)))};
function hash(x,y){let h=Math.imul(x,374761393)+Math.imul(y,668265263)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function trackPts(k){const g=STR()[k]&&STR()[k].g;if(!g)return null;const P=[];let a=0,b=0;for(let i=0;i<g.length;i+=2){a+=g[i];b+=g[i+1];P.push([a/1e5,b/1e5])}return P}
const SVG={play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>',pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>'};

function html(o){const k=o.k;
 return`<div class="wr" data-k="${esc(k)}">
 <canvas class="wr-base" aria-hidden="true"></canvas><canvas class="wr-cv" role="img" aria-label="Wetterkarte für ${esc(o.track||'')}"></canvas>
 <div class="wr-panel"><div class="wr-ph">${o.flag||''}<span><b>${esc(o.title||'')}</b><small>${esc(o.track||'')}</small></span></div>
 <div class="wr-now"><span class="wr-ic"></span><span class="wr-tp">–</span><span class="wr-cn"></span></div>
 <div class="wr-st"><span><small>Regen</small><b class="wr-rp">–</b></span><span><small>Wind</small><b class="wr-wd">–</b></span><span><small>Wolken</small><b class="wr-cc">–</b></span></div>
 <div class="wr-gm"><small>In F1 25 einstellen</small><b class="wr-g">–</b></div></div>
 <div class="wr-ctl"><button type="button" data-wz="1" aria-label="Hineinzoomen">+</button><button type="button" data-wz="-1" aria-label="Herauszoomen">−</button><button type="button" data-wz="trk">Strecke</button><button type="button" data-wz="reg">Region</button></div>
 <div class="wr-leg"><span><i class="c"></i>Wolken</span><span><i class="r1"></i>leichter Regen</span><span><i class="r2"></i>Regen</span><span><i class="r3"></i>stark</span><span><i class="r4"></i>Unwetter</span></div>
 <div class="wr-msg">Wetterkarte wird geladen …</div><div class="wr-hint">Strg + Mausrad zum Zoomen</div>
 <div class="wr-bar"><button type="button" class="wr-play" aria-label="Abspielen oder anhalten">${SVG.pause}</button>
 <div class="wr-tl"><div class="wr-time"><b class="wr-tm">–</b><span class="wr-badge">Rennstart</span></div><input type="range" class="wr-rng" min="0" max="72" step="1" value="0" aria-label="Zeitpunkt"><div class="wr-ticks"></div></div>
 <div class="wr-mode"><button type="button" data-wm="race">Renntag ${rz(k)}:00 Uhr</button><button type="button" data-wm="now">Nächste 12 Std.</button></div></div>
 <p class="wr-attr">Karte © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende · Wetter: Open-Meteo.com (CC BY 4.0)</p></div>`}

function tile(z,x,y,peek){const n=1<<z;if(y<0||y>=n)return null;x=((x%n)+n)%n;
 const u='https://tile.openstreetmap.org/'+z+'/'+x+'/'+y+'.png';let t=TILE[u];
 if(!t){if(peek)return null;t=TILE[u]=new Image();t.onload=()=>{t.ok=1;if(WR){WR.dirty=1;WR.tiles=1}};t.src=u}
 return t.ok?t:null}

function grid(m,cb){const T=STR()[m.k],h=rz(m.k),rng=m.mode==='race'?'&start_hour='+local(m.date,h-3)+'&end_hour='+local(m.date,h+3):'&forecast_hours=13';
 const key=m.k+'|'+m.mode+'|'+(m.mode==='race'?m.date:Math.floor(Date.now()/36e5)),c=GRID[key];
 if(c&&c.cbs){c.cbs.push(cb);return}
 if(c&&c.at>Date.now()-15*60e3)return cb(c);
 const P=GRID[key]={cbs:[cb]};const done=D=>{if(GRID[key]===P)delete GRID[key];if(D)GRID[key]=D;P.cbs.forEach(f=>f(D))};
 const N=7,sp=1.5,kx=Math.cos(T.lat*Math.PI/180),la=[],lo=[];
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){la.push((T.lat+sp-2*sp*j/(N-1)).toFixed(3));lo.push((T.lon-sp/kx+2*sp/kx*i/(N-1)).toFixed(3))}
 fetch('https://api.open-meteo.com/v1/forecast?latitude='+la.join(',')+'&longitude='+lo.join(',')+'&hourly=temperature_2m,precipitation,precipitation_probability,cloud_cover,weather_code,wind_speed_10m,wind_direction_10m,is_day&timezone=auto'+rng)
 .then(x=>x.ok?x.json():null).then(d=>{if(!d||!d.length)return done(null);
  const D={at:Date.now(),N,lat0:T.lat+sp,lat1:T.lat-sp,lon0:T.lon-sp/kx,lon1:T.lon+sp/kx,times:d[0].hourly.time,cc:[],pr:[],c:d[(N*N-1)/2].hourly};
  D.n=D.times.length;d.forEach(p=>{D.cc.push(p.hourly.cloud_cover);D.pr.push(p.hourly.precipitation)});done(D)}).catch(()=>done(null))}

function mount(el,o){if(!el){WR=null;return}
 const k=o.k,T=STR()[k];if(!T||T.lat==null){el.innerHTML='<div class="wr-none">Für diese Strecke gibt es noch keine Wetterkarte.</div>';WR=null;return}
 const v=mount.view&&mount.view.k===k?mount.view:null;
 const m={el,cv:el.querySelector('.wr-cv'),k,date:o.date,lat:v?v.lat:T.lat,lon:v?v.lon:T.lon,z:v?v.z:8.6,mode:v?v.mode:(raceOk(o.date,k)?'race':'now'),t:0,
  playing:!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches),trk:trackPts(k),label:(o.track||'').toUpperCase(),oc:document.createElement('canvas'),dirty:1,hold:0,last:0};
 if(m.mode==='race'&&!raceOk(o.date,k))m.mode='now';
 m.ctx=m.cv.getContext('2d');m.bc=el.querySelector('.wr-base');m.bctx=m.bc.getContext('2d');m.font=getComputedStyle(document.body).fontFamily;
 WR=m;size();bind(m);setMode(m,m.mode);
 if(!LOOP){LOOP=1;requestAnimationFrame(frame)}}
function size(){const m=WR;if(!m)return;const b=m.cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);m.w=Math.max(200,b.width);m.h=Math.max(200,b.height);m.dpr=d;
 m.cv.width=m.bc.width=Math.round(m.w*d);m.cv.height=m.bc.height=Math.round(m.h*d);m.ow=Math.ceil(m.w/2.5);m.oh=Math.ceil(m.h/2.5);m.oc.width=m.ow;m.oc.height=m.oh;m.oimg=m.oc.getContext('2d').createImageData(m.ow,m.oh);m.dirty=1;m.bk=''}
function save(m){mount.view={k:m.k,lat:m.lat,lon:m.lon,z:m.z,mode:m.mode}}
function zoomAt(m,px,py,nz){nz=Math.max(4,Math.min(16.5,nz));const gx=mx(m.lon,m.z)-m.w/2+px,gy=my(m.lat,m.z)-m.h/2+py,lo=lonOf(gx,m.z),la=latOf(gy,m.z);m.z=nz;m.lon=lonOf(mx(lo,nz)-px+m.w/2,nz);m.lat=latOf(my(la,nz)-py+m.h/2,nz);m.dirty=1;save(m)}
function fit(m){const P=m.trk;if(!P)return;const x=P.map(p=>mx(p[1],0)),y=P.map(p=>my(p[0],0)),bw=Math.max(...x)-Math.min(...x),bh=Math.max(...y)-Math.min(...y);
 m.z=Math.min(16.5,Math.log2(Math.min(m.w*.55/bw,m.h*.55/bh)));m.lon=lonOf((Math.max(...x)+Math.min(...x))/2,0);m.lat=latOf((Math.max(...y)+Math.min(...y))/2,0);m.dirty=1;save(m)}
function setMode(m,mode){m.mode=mode;save(m);
 m.el.querySelectorAll('[data-wm]').forEach(b=>{b.classList.toggle('on',b.dataset.wm===mode);if(b.dataset.wm==='race'){b.disabled=!raceOk(m.date,m.k);b.title=b.disabled?'Die Vorhersage für den Renntag gibt es ab '+from(m.date,m.k):'Typische F1-Startzeit an dieser Strecke, Ortszeit'}});
 const msg=m.el.querySelector('.wr-msg');msg.textContent='Wetterkarte wird geladen …';msg.style.display='';m.data=null;m.dirty=1;
 grid(m,D=>{if(WR!==m||m.mode!==mode)return;
  if(!D){m.tries=(m.tries||0)+1;if(m.tries<=4){msg.textContent='Wetterdaten werden geladen … (neuer Versuch)';setTimeout(()=>{if(WR===m&&m.mode===mode)setMode(m,mode)},m.tries*15000)}else msg.textContent='Die Wetterdaten konnten gerade nicht geladen werden. Versuch es gleich nochmal.';return}
  m.tries=0;msg.style.display='none';m.data=D;m.t=0;m.ri=mode==='race'?D.times.indexOf(local(m.date,rz(m.k))):-1;
  const rg=m.el.querySelector('.wr-rng');rg.max=(D.n-1)*12;rg.value=0;
  const st=D.n>8?2:1;m.el.querySelector('.wr-ticks').innerHTML=D.times.map((t,i)=>i%st?'':`<span style="left:${i/(D.n-1)*100}%"${i===m.ri?' class="race"':''}>${t.slice(11,13)}</span>`).join('');
  if(mode==='race'&&!m.playing)m.t=Math.max(0,m.ri);m.dirty=1})}
function bind(m){const el=m.el,cv=m.cv,pts={};let drag=null,pin=null,hintT=0;
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.wz==='trk')fit(m);
  else if(b.dataset.wz==='reg'){const T=STR()[m.k];m.z=8;m.lat=T.lat;m.lon=T.lon;m.dirty=1;save(m)}
  else if(b.dataset.wz)zoomAt(m,m.w/2,m.h/2,Math.round(m.z)+(+b.dataset.wz));
  else if(b.dataset.wm&&b.dataset.wm!==m.mode)setMode(m,b.dataset.wm);
  else if(b.classList.contains('wr-play')){m.playing=!m.playing;if(m.playing&&m.data&&m.t>=m.data.n-1.01)m.t=0;m.dirty=1}});
 el.querySelector('.wr-rng').addEventListener('input',function(){m.t=+this.value/12;m.playing=false;m.dirty=1});
 cv.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'){pts[e.pointerId]={x:e.clientX,y:e.clientY};const a=Object.keys(pts);if(a.length===2){const p=pts[a[0]],q=pts[a[1]];pin={d:Math.hypot(p.x-q.x,p.y-q.y),z:m.z,x:(p.x+q.x)/2,y:(p.y+q.y)/2,lat:m.lat,lon:m.lon}}return}
  cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,gx:mx(m.lon,m.z),gy:my(m.lat,m.z)};cv.classList.add('grab')});
 cv.addEventListener('pointermove',e=>{
  if(drag){m.lon=lonOf(drag.gx-(e.clientX-drag.x),m.z);m.lat=latOf(drag.gy-(e.clientY-drag.y),m.z);m.dirty=1;return}
  if(pts[e.pointerId]){pts[e.pointerId]={x:e.clientX,y:e.clientY};const a=Object.keys(pts);if(a.length===2&&pin){const p=pts[a[0]],q=pts[a[1]],d=Math.hypot(p.x-q.x,p.y-q.y),b=cv.getBoundingClientRect();m.z=pin.z;m.lat=pin.lat;m.lon=pin.lon;const cx=(p.x+q.x)/2,cy=(p.y+q.y)/2;zoomAt(m,pin.x-b.left,pin.y-b.top,pin.z+Math.log2(d/pin.d));m.lon=lonOf(mx(m.lon,m.z)-(cx-pin.x),m.z);m.lat=latOf(my(m.lat,m.z)-(cy-pin.y),m.z);e.preventDefault()}}});
 const up=e=>{if(drag){drag=null;cv.classList.remove('grab');save(m)}delete pts[e.pointerId];if(Object.keys(pts).length<2)pin=null};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('dblclick',e=>{const b=cv.getBoundingClientRect();zoomAt(m,e.clientX-b.left,e.clientY-b.top,m.z+1)});
 cv.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey)){const h=el.querySelector('.wr-hint');h.classList.add('on');clearTimeout(hintT);hintT=setTimeout(()=>h.classList.remove('on'),1200);return}
  e.preventDefault();const b=cv.getBoundingClientRect();zoomAt(m,e.clientX-b.left,e.clientY-b.top,m.z-e.deltaY*0.003)},{passive:false})}
function frame(now){let m=WR;if(m&&!document.body.contains(m.el))WR=m=null;if(!m){LOOP=0;return}
 const b=m.el.getBoundingClientRect(),vis=b.bottom>0&&b.top<innerHeight&&!document.hidden,dt=Math.min(100,now-(m.last||now));m.last=now;
 if(vis&&m.data&&m.playing){if(m.hold>0)m.hold-=dt;else{m.t+=dt/1400;if(m.t>=m.data.n-1){m.t=m.data.n-1;m.hold=1400;m.wrap=1}}if(m.hold<=0&&m.wrap){m.wrap=0;m.t=0}m.dirty=1}
 if(vis&&m.dirty&&now-(m.drawn||0)>30){m.dirty=0;m.drawn=now;draw(m)}
 requestAnimationFrame(frame)}

/* kachelbare Rausch-Textur (256x256), einmal berechnet */
let NT=null,NL=null;
function ntb(OCT){const S=256,a=new Float32Array(S*S);let mn=9,mxv=-9;
 const g=(i,j,p,o)=>{const h=hash(((i%p)+p)%p+o*977,((j%p)+p)%p+o*131)*6.2831853;return[Math.cos(h),Math.sin(h)]};
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){let v=0,amp=1;for(let o=0;o<OCT;o++){const p=4<<o,X=x/S*p,Y=y/S*p,xi=Math.floor(X),yi=Math.floor(Y),fx=X-xi,fy=Y-yi,u=fx*fx*fx*(fx*(fx*6-15)+10),q=fy*fy*fy*(fy*(fy*6-15)+10),
  A=g(xi,yi,p,o),B=g(xi+1,yi,p,o),C=g(xi,yi+1,p,o),D=g(xi+1,yi+1,p,o),na=A[0]*fx+A[1]*fy,nb=B[0]*(fx-1)+B[1]*fy,nc=C[0]*fx+C[1]*(fy-1),nd=D[0]*(fx-1)+D[1]*(fy-1),n1=na+(nb-na)*u,n2=nc+(nd-nc)*u;v+=(n1+(n2-n1)*q)*amp;amp*=0.5}
  a[y*S+x]=v;if(v<mn)mn=v;if(v>mxv)mxv=v}
 for(let i=0;i<S*S;i++)a[i]=(a[i]-mn)/(mxv-mn);return a}
function tx(x,y,A){if(!A)return 0.5;x*=256;y*=256;let xi=Math.floor(x),yi=Math.floor(y);const fx=x-xi,fy=y-yi;xi&=255;yi&=255;const x1=(xi+1)&255,y1=(yi+1)&255,r0=yi*256,r1=y1*256;
 return(A[r0+xi]*(1-fx)+A[r0+x1]*fx)*(1-fy)+(A[r1+xi]*(1-fx)+A[r1+x1]*fx)*fy}
function clouds(m,cwx,cwy){if(!NT){NT=ntb(5);NL=ntb(3)}
 const D=m.data,G=D.N,img=m.oimg,px=img.data,ow=m.ow,oh=m.oh,z=m.z,sc=m.w/ow,i0=Math.floor(m.t),i1=Math.min(D.n-1,i0+1),f=m.t-i0,cc=new Float32Array(G*G),pr=new Float32Array(G*G);
 for(let g=0;g<G*G;g++){cc[g]=((D.cc[g][i0]||0)*(1-f)+(D.cc[g][i1]||0)*f)/100;pr[g]=(D.pr[g][i0]||0)*(1-f)+(D.pr[g][i1]||0)*f}
 const C=D.c,ws=(C.wind_speed_10m[i0]||10)*1.6,wd=(C.wind_direction_10m[i0]||270)*Math.PI/180,wu=-Math.sin(wd)*ws,wv=-Math.cos(wd)*ws;
 const hrs=m.t,latc=(D.lat0+D.lat1)/2,lonc=(D.lon0+D.lon1)/2,kml=111.32*Math.cos(latc*Math.PI/180),pxkm=156.543*Math.cos(latc*Math.PI/180)/Math.pow(2,z)*sc,ev=hrs*0.9;
 const TX=L=>L/64>pxkm*2.5?NT:L/16>pxkm*2.5?NL:null,t1=TX(700),t2=TX(120),t3=TX(16),t4=TX(560),t5=TX(90),t6=TX(14);
 const lonA=lonOf(cwx,z),dlon=(lonOf(cwx+m.w,z)-lonA)/ow;
 for(let y=0;y<oh;y++){const la=latOf(cwy+(y+.5)*sc,z),Y=(la-latc)*111.32-wv*hrs;let gy=(D.lat0-la)/(D.lat0-D.lat1)*(G-1);gy=gy<0?0:gy>G-1.001?G-1.001:gy;const jy=Math.floor(gy),fy=gy-jy;
  for(let x=0;x<ow;x++){const lo=lonA+(x+.5)*dlon,X=(lo-lonc)*kml-wu*hrs;let gx=(lo-D.lon0)/(D.lon1-D.lon0)*(G-1);gx=gx<0?0:gx>G-1.001?G-1.001:gx;const jx=Math.floor(gx),fx=gx-jx,q=jy*G+jx;
   const c=(cc[q]*(1-fx)+cc[q+1]*fx)*(1-fy)+(cc[q+G]*(1-fx)+cc[q+G+1]*fx)*fy,p=(pr[q]*(1-fx)+pr[q+1]*fx)*(1-fy)+(pr[q+G]*(1-fx)+pr[q+G+1]*fx)*fy;
   let n=tx(X/700,Y/700,t1)*0.55+tx((X*0.8+Y*0.6)/120+0.37,(Y*0.8-X*0.6)/120+0.71,t2)*0.45;n=t3?n*0.75+tx((X+ev)/16+0.13,(Y-ev)/16+0.59,t3)*0.25:n;n=(n-0.5)*2.4+0.5;n=n<0?0:n>1?1:n;
   let d=(n-(1-c)+0.12)/0.28;d=d<0?0:d>1?1:d*d*(3-2*d);
   const sh=150+105*n,k=(y*ow+x)*4;let R=sh,Gc=sh+4,B=sh+12,A=d*(0.3+0.32*c)*(0.75+0.25*n)*(c<0.03?0:1);
   if(p>0.03){const n2=tx(X/560+0.53,Y/560+0.19,t4)*0.45+tx((X*0.6+Y*0.8)/90+0.21,(Y*0.6-X*0.8)/90+0.44,t5)*0.4+tx(X/14+0.11,Y/14+0.83,t6)*0.15;let cell=(n2-0.4)/0.25;cell=cell<0?0:cell>1?1:cell;
    const pe=p*cell*(0.35+0.9*d)*1.8;
    if(pe>0.12){let r1,g1,b1,a1,q2;
     if(pe<0.8){q2=(pe-0.12)/0.68;r1=150-40*q2;g1=205-25*q2;b1=255;a1=0.22+0.33*q2}
     else if(pe<2.5){q2=(pe-0.8)/1.7;r1=110-80*q2;g1=180-70*q2;b1=255;a1=0.55+0.15*q2}
     else if(pe<6){q2=(pe-2.5)/3.5;r1=30+225*q2;g1=110+100*q2;b1=255-195*q2;a1=0.75}
     else{q2=Math.min(1,(pe-6)/6);r1=255;g1=210-160*q2;b1=60;a1=0.8}
     const w=a1/(a1+A*(1-a1)||1);R=R*(1-w)+r1*w;Gc=Gc*(1-w)+g1*w;B=B*(1-w)+b1*w;A=a1+A*(1-a1)}}
   px[k]=R;px[k+1]=Gc;px[k+2]=B;px[k+3]=A*255}}
 m.oc.getContext('2d').putImageData(img,0,0)}
function draw(m){let c=m.bctx;const W=m.w,H=m.h,z=m.z,bk=[m.lon,m.lat,z,W,H].join(),bdo=bk!==m.bk||m.tiles;m.bk=bk;m.tiles=0;
 if(bdo){c.setTransform(m.dpr,0,0,m.dpr,0,0);c.fillStyle='#f2efe9';c.fillRect(0,0,W,H)}
 const tz=Math.max(2,Math.min(18,Math.round(z-0.3))),sc=Math.pow(2,z-tz),ts=256*sc,x0=mx(m.lon,tz)-W/2/sc,y0=my(m.lat,tz)-H/2/sc;
 if(bdo)for(let ty=Math.floor(y0/256);ty<=Math.floor((y0+H/sc)/256);ty++)for(let tX=Math.floor(x0/256);tX<=Math.floor((x0+W/sc)/256);tX++){
  const dx=(tX*256-x0)*sc,dy=(ty*256-y0)*sc,im=tile(tz,tX,ty);if(im){c.drawImage(im,dx,dy,ts+.6,ts+.6);continue}
  for(let u=1;u<=5&&tz-u>=0;u++){const f=1<<u,qx=Math.floor(tX/f),qy=Math.floor(ty/f),p=tile(tz-u,qx,qy,1);if(p){const sw=p.naturalWidth/f;c.drawImage(p,(tX-qx*f)*sw,(ty-qy*f)*sw,sw,sw,dx,dy,ts+.6,ts+.6);break}}}
 c=m.ctx;c.setTransform(m.dpr,0,0,m.dpr,0,0);c.clearRect(0,0,W,H);
 const cwx=mx(m.lon,z)-W/2,cwy=my(m.lat,z)-H/2;
 if(m.data){clouds(m,cwx,cwy);c.imageSmoothingEnabled=true;c.drawImage(m.oc,0,0,W,H)}
 if(m.trk){const P=m.trk.map(p=>[mx(p[1],z)-cwx,my(p[0],z)-cwy]),xs=P.map(p=>p[0]),ys=P.map(p=>p[1]),bx=Math.min(...xs),by=Math.min(...ys),bw=Math.max(...xs)-bx,bh=Math.max(...ys)-by;
  c.lineJoin='round';c.lineCap='round';
  if(Math.max(bw,bh)>16){c.beginPath();P.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();
   c.strokeStyle='rgba(0,0,0,.65)';c.lineWidth=Math.max(5,Math.min(11,bw/40));c.stroke();c.strokeStyle='#fff';c.lineWidth=Math.max(2.4,Math.min(6,bw/80));c.stroke();
   c.fillStyle='#e10600';c.beginPath();c.arc(P[0][0],P[0][1],Math.max(3.5,Math.min(7,bw/60)),0,7);c.fill()}
  else{c.fillStyle='#e10600';c.strokeStyle='#fff';c.lineWidth=2.5;c.beginPath();c.arc(bx+bw/2,by+bh/2,7,0,7);c.fill();c.stroke()}
  let lx=bx+bw/2,ly=by-12;c.font='800 12px '+m.font;const tw=c.measureText(m.label).width+16;if(ly<20)ly=by+bh+24;
  c.fillStyle='rgba(10,11,14,.85)';c.beginPath();if(c.roundRect)c.roundRect(lx-tw/2,ly-11,tw,20,10);else c.rect(lx-tw/2,ly-11,tw,20);c.fill();
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(m.label,lx,ly)}
 panel(m)}
const DIRS=['N','NO','O','SO','S','SW','W','NW'];
function panel(m){const D=m.data,el=m.el;if(!D)return;
 const i0=Math.floor(m.t),i1=Math.min(D.n-1,i0+1),f=m.t-i0,C=D.c,L=a=>(a[i0]||0)*(1-f)+(a[i1]||0)*f,ni=f<.5?i0:i1;
 const t=D.times[i0],d=new Date(Date.UTC(+t.slice(0,4),+t.slice(5,7)-1,+t.slice(8,10),+t.slice(11,13))+f*36e5);
 el.querySelector('.wr-tm').textContent=WD[d.getUTCDay()]+' '+p2(d.getUTCDate())+'.'+p2(d.getUTCMonth()+1)+'. · '+p2(d.getUTCHours())+':'+p2(Math.floor(d.getUTCMinutes()/10)*10)+' Uhr Ortszeit';
 el.querySelector('.wr-badge').className='wr-badge'+(m.ri>=0&&Math.abs(m.t-m.ri)<0.26?' on':'');
 const kd=kind(C.weather_code[ni],C.precipitation[ni]),day=!!C.is_day[ni];
 if(m.kind!==kd+day){m.kind=kd+day;el.querySelector('.wr-ic').innerHTML=icon(kd,day);el.querySelector('.wr-cn').textContent=NAME[kd];el.querySelector('.wr-g').textContent=GAME[kd]}
 el.querySelector('.wr-tp').innerHTML=Math.round(L(C.temperature_2m))+'<sup>°C</sup>';
 el.querySelector('.wr-rp').textContent=Math.round(L(C.precipitation_probability))+' %';
 el.querySelector('.wr-wd').textContent=Math.round(L(C.wind_speed_10m))+' km/h '+DIRS[Math.round((C.wind_direction_10m[ni]||0)/45)%8];
 el.querySelector('.wr-cc').textContent=Math.round(L(C.cloud_cover))+' %';
 const rg=el.querySelector('.wr-rng');if(document.activeElement!==rg)rg.value=Math.round(m.t*12);
 const pb=el.querySelector('.wr-play'),st=m.playing?'pause':'play';if(pb.dataset.s!==st){pb.dataset.s=st;pb.innerHTML=SVG[st]}}
window.addEventListener('resize',()=>{if(WR)size()});

window.GFLRadar={html,mount,point,atRace,kind,icon,NAME,GAME,GAMES,SEV,rz,local,raceOk,from,qh,plan};
})();
