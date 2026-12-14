/* GFL Teamchef · Karriere und Ligen (auch mit Freunden)
   Karriere = eigener Spielstand im Browser: Team mit Farben, zwei Fahrer mit Werten (Tempo, Konstanz), Budget, Lizenzpunkte,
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
const KL={GT4:{n:'GT4',f:1,lp:0,preis:0,ki:[35,62]},GT3:{n:'GT3',f:2,lp:60,preis:1200000,ki:[45,72]},F1:{n:'Formel 1',f:5,lp:160,preis:4500000,ki:[58,86]}};
const LEITER=[['GT4'],['GT3'],['F4','Formel 4'],['F3','Formel 3'],['F2','Formel 2'],['F1']];
const PREIS=[150,110,90,75,62,52,44,37,31,26,22,18,15,12],LPP=[10,8,7,6,5,4,3,2,2,1,1,1,1,1],BONUS=[600,400,300,220,160,120,90];
const START=70000,BETRIEB=50000,REP=40000,UPK=[80000,160000,280000];
const UPN={mo:['Motor','Mehr Leistung und Endtempo'],ae:['Aerodynamik','Mehr Haftung und Abtrieb in Kurven'],bx:['Boxencrew','Schnellere Reifenwechsel']};
const kz=x=>String(x).replace('.',',');
const UPE={mo:l=>'+'+l*2+' % Leistung, +'+kz((l*.6).toFixed(1))+' % Endtempo',ae:l=>'+'+kz((l*.8).toFixed(1))+' % Haftung, +'+l*2+' % Abtrieb',bx:l=>'−'+l*10+' % Standzeit'};
const eur=n=>(n<0?'−':'')+Math.abs(Math.round(n)).toLocaleString('de-DE')+' €';
const mio=n=>Math.abs(n)>=1e6?(n<0?'−':'')+kz((Math.abs(n)/1e6).toFixed(2))+' Mio. €':eur(n);
const gehalt=(d,cls)=>Math.round((6+(d.t+d.k)*.12)*(KL[cls]?KL[cls].f:1))*1000;
const VN=['Lukas','Mila','Jonas','Noah','Emma','Leon','Sofia','Elias','Lena','Matteo','Clara','Finn','Nora','Oskar','Ida','Theo','Lea','Arda','Yuki','Mateo','Sven','Pia','Luca','Marta','Tomás','Aiko','Niklas','Selin','Jan','Romy','Kai','Aurelio','Inès','Milan','Hugo','Zoe','Emil','Lina','Rafael','Freya'];
const NN=['Albers','Brandt','Castell','Dorn','Eklund','Falk','Graf','Hollmann','Ivanov','Jansen','Kessler','Lorenz','Marchetti','Navarro','Okafor','Petrov','Quandt','Richter','Sandoval','Tamura','Ulrich','Vogt','Weiss','Yilmaz','Zander','Bauer','Correia','Dahl','Engel','Fischer','Gruber','Haas','Iversen','Kraus','Lindqvist','Moreau','Nakamura','Ostrowski','Pereira','Reuter','Stein','Thorsen','Urban','Varga','Winter'];
function zname(r,used){for(let i=0;i<60;i++){const n=VN[Math.floor(r()*VN.length)]+' '+NN[Math.floor(r()*NN.length)];if(!used||!used[n]){if(used)used[n]=1;return n;}}return 'Fahrer '+(100+Math.floor(r()*900));}

/* ---------- Karriere (Spielstand) ---------- */
let KAR=ls('gfl-tc-karriere');if(!KAR||!KAR.v)KAR=null;
function neuKar(){const S=C.SET,r=rng(Date.now()),u={},eigen=S.tn&&S.tn!=='GFL Racing';
  // eigener Name und eigene Farbe, damit sich Freunde in einer Liga unterscheiden
  return {v:1,tn:eigen?S.tn:'Team '+NN[Math.floor(r()*NN.length)],col:eigen?S.col:C.PAL[Math.floor(r()*8)],c2:S.c2||'#0d0f14',c3:S.c3||'#f2f2f2',mu:S.mu|0,ak:S.ak?1:0,fz:{GT4:0,GT3:0},
    geld:600000,lp:0,autos:{GT4:{up:{mo:0,ae:0,bx:0}}},drv:[0,1].map(()=>({n:zname(r,u),t:45+Math.floor(r()*11),k:45+Math.floor(r()*11),xp:0})),
    done:{},log:[],st:{r:0,s:0,p:0,ti:0},ligen:[],markt:null};}
function kar(){if(!KAR){KAR=neuKar();saveK();}return KAR;}
function saveK(){ls('gfl-tc-karriere',KAR);}
function log(t,g,lp,rid){const K=kar();K.log.unshift({t,g:Math.round(g),lp:lp|0,rid:rid||'',at:Date.now()});K.log=K.log.slice(0,40);}
function hoechste(){const K=kar();return K.autos.F1?'F1':K.autos.GT3?'GT3':'GT4';}
function naechste(){const K=kar();return ['GT3','F1'].find(k=>!K.autos[k])||null;}

/* ---------- Ligen ---------- */
let CUR=null,LIVE=null;   // geöffnete Liga, laufendes Liga-Rennen {cfg,L}
const ligaLaden=code=>ls('gfl-tc-liga-'+code);
function ligaSpeichern(L){ls('gfl-tc-liga-'+L.code,L);const K=kar();if(!K.ligen.includes(L.code)){K.ligen.unshift(L.code);saveK();}}
function mkCode(){const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<5;i++)s+=a[Math.floor(Math.random()*a.length)];return s;}
function spec(cls){const K=kar(),a=K.autos[cls]||{};return {pid:PID,n:K.tn,col:K.col,c2:K.c2,c3:K.c3,mu:K.mu|0,ak:K.ak?1:0,fz:(K.fz&&K.fz[cls])|0,
  up:Object.assign({mo:0,ae:0,bx:0},a.up),drv:K.drv.map(d=>({n:d.n,t:d.t,k:d.k}))};}
function kiTeams(cls,r,used){const A=C.AIT.slice();for(let i=A.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[A[i],A[j]]=[A[j],A[i]];}const [a,b]=KL[cls].ki;
  return A.slice(0,6).map((t,i)=>({pid:'',n:t[0],col:t[1],c2:t[2],mu:t[3],c3:t[4],ak:i%2,fz:(i+1)%3,up:{mo:0,ae:0,bx:0},
    drv:[0,1].map(()=>({n:zname(r,used),t:Math.round(a+r()*(b-a)),k:Math.round(a+r()*(b-a))}))}));}
function neueLiga(o){const r=rng(Date.now()),used={};kar().drv.forEach(d=>used[d.n]=1);
  const L={code:mkCode(),name:o.name,cls:o.cls,n:o.n,laps:o.laps,host:PID,ver:1,state:'offen',at:Date.now(),teams:[spec(o.cls)].concat(kiTeams(o.cls,r,used)),res:[]};
  ligaSpeichern(L);return L;}
// Fahrernamen eindeutig halten: KI-Fahrer weichen aus
function fixNamen(L,i){const used={};L.teams.forEach((t,j)=>{if(j!==i)t.drv.forEach(d=>used[d.n]=1);});const r=rng(hs(L.code+i));
  L.teams[i].drv.forEach(d=>{if(!used[d.n])return;L.teams.forEach(t=>{if(!t.pid)t.drv.forEach(x=>{if(x.n===d.n)x.n=zname(r,used);});});});}
function tabelle(L){const T=L.teams.map((t,i)=>({i,n:t.n,col:t.col,pid:t.pid,p:0,w:0})),D={};
  for(const r of L.res)for(const x of r.c){const [ti,,nm,pos,pts,,dnf]=x;if(!T[ti])continue;T[ti].p+=pts;if(pos===1&&!dnf)T[ti].w++;
    const k=ti+'|'+nm,d=D[k]||(D[k]={n:nm,ti,p:0,w:0,b:99});d.p+=pts;if(pos===1&&!dnf)d.w++;if(!dnf)d.b=Math.min(d.b,pos);}
  T.sort((a,b)=>b.p-a.p||b.w-a.w);return {T,D:Object.values(D).sort((a,b)=>b.p-a.p||b.w-a.w||a.b-b.b)};}
// Ergebnis eines Rennens: je Auto [Team-Index, Cockpit, Fahrer, Platz, Punkte, beste Runde, Ausfall]
function eintrag(R){return {rid:R.rid,at:Date.now(),c:R.final.map((c,i)=>[c.team.slot,c.id%2,c.name,i+1,!c.dnf&&i<10?C.PTS[i]:0,c.best<1e8?+c.best.toFixed(3):0,c.dnf?1:0])};}
function abrechnung(r,ti,cls,drv){const f=KL[cls]?KL[cls].f:1,my=r.c.filter(x=>x[0]===ti),z=[['Startgeld',START*f]];
  my.forEach(x=>{if(!x[6])z.push(['Preisgeld '+x[2]+' (P'+x[3]+')',(PREIS[x[3]-1]||10)*1000*f]);else z.push(['Reparatur '+x[2]+' (Ausfall)',-REP*f]);});
  z.push(['Betrieb: Reifen, Sprit, Crew',-BETRIEB*f]);drv.forEach(d=>z.push(['Gehalt '+d.n,-gehalt(d,cls)]));
  return {z,sum:z.reduce((s,a)=>s+a[1],0),lp:my.reduce((s,x)=>s+(x[6]?-2:(LPP[x[3]-1]||1)),0)};}
// Ergebnisse der Liga in die eigene Karriere buchen (jedes Rennen genau einmal)
function applyLiga(L){if(!L||!L.teams)return;const ti=L.teams.findIndex(t=>t.pid===PID);if(ti<0)return;const K=kar();let ch=0;
  L.res.forEach((r,n)=>{if(K.done[r.rid])return;const a=abrechnung(r,ti,L.cls,K.drv),my=r.c.filter(x=>x[0]===ti);
    K.geld+=a.sum;K.lp=Math.max(0,K.lp+a.lp);K.done[r.rid]=1;K.st.r++;my.forEach(x=>{if(!x[6]&&x[3]===1)K.st.s++;if(!x[6]&&x[3]<=3)K.st.p++;});
    K.drv.forEach(d=>{if(!my.some(x=>x[2]===d.n))return;const h=hs(r.rid+d.n)%100/100;d.xp=(d.xp|0)+1;if(d.t<90)d.t+=h<.5?1:h<.8?2:0;if(d.k<90)d.k+=h>.35?1:0;});
    log(L.name+' · Rennen '+(n+1),a.sum,a.lp,r.rid);ch=1;});
  if(L.state==='fertig'&&!K.done[L.code+':ende']){const pos=tabelle(L).T.findIndex(t=>t.i===ti),b=(BONUS[pos]||50)*1000*(KL[L.cls]?KL[L.cls].f:1);
    K.geld+=b;if(pos===0)K.st.ti++;K.done[L.code+':ende']=1;log(L.name+' · Saisonprämie für Platz '+(pos+1),b,0,'');ch=1;}
  if(ch){saveK();track();}}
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
  else if(e==='e')endeClient(b);}

/* ---------- Liga-Rennen ---------- */
function starten(){const L=CUR;if(!L||!istHost()||L.state==='fertig'||rennen())return;
  const i=L.teams.findIndex(t=>t.pid===PID);if(i>=0){L.teams[i]=spec(L.cls);fixNamen(L,i);}
  const on=[PID].concat(Object.keys(N.P).filter(k=>L.teams.some(t=>t.pid===k)));
  if(L.state==='offen')L.state='laeuft';L.ver++;ligaSpeichern(L);
  const cfg={rid:L.code+'-'+(L.res.length+1)+'-'+Date.now().toString(36),seed:(Math.random()*4294967296)>>>0,laps:L.laps,cls:L.cls,teams:L.teams,on,nr:L.res.length+1};
  bc('liga',L);bc('start',cfg);los(cfg,'h');}
function los(cfg,net){LIVE={cfg,L:CUR};$('#md').classList.remove('on');C.newRace(Object.assign({},cfg,{me:PID,net}));
  C.speedUI();C.V.user=0;C.fit(true);if(net==='c')C.feed('Live beim Gastgeber. Tempo und Pause bestimmt der Gastgeber, deine Befehle gehen direkt an ihn.','g');}
function startClient(cfg){const R=C.R;if(R&&R.rid===cfg.rid)return;los(cfg,'c');}
function fremdBefehl(b){const R=C.R;if(!R||R.net!=='h'||b.r!==R.rid)return;const c=R.cars[parseInt(String(b.v),10)];
  if(!c||c.team.own!==b.fr||!['mode','bxc','box'].includes(b.a))return;c.team.hum=1;C.cmd(b.a,b.v);}
function fremdMeldung(b){const R=C.R;if(!R||R.net!=='c'||b.r!==R.rid||!b.a)return;const a=b.a;
  if(a[0]==='f')C.feed(a[1],a[2],1);else if(a[0]==='n'&&R.cars[a[1]])C.note(R.cars[a[1]],a[2],a[3],a[4]);}
// Gastgeber: Zustand verschicken (Positionen schnell, Rest langsamer)
const r1=x=>Math.round(x*10)/10,r2=x=>Math.round(x*100)/100,r3=x=>Math.round(x*1000)/1000;
function packP(R){const a=[r3(R.t),R.speed,R.paused?1:0,R.go?1:0,R.lon];for(const c of R.cars)a.push(r1(c.dist),r2(c.d),r3(c.hd),r1(c.v),Math.round(c.ac||0));return a;}
function packS(R){return {t:r3(R.t),goT:r3(R.goT),flag:R.flag,flagT:r3(R.flagT),fc:R.fc,fl:[R.fl.c?R.fl.c.id:-1,R.fl.t<1e8?r3(R.fl.t):0],
  c:R.cars.map(c=>[c.ld,c.fin,r2(c.ft||0),r1(c.rd||0),c.dnf||0,r2(c.dnfT||0),c.ps|0,r1(c.pt||0),c.boxReq?1:0,c.boxC||'',c.stops|0,c.ty.c,r3(c.ty.w),c.ty.age|0,r2(c.ty.cold||0),
    r2(c.dm.fw),r2(c.dm.rw),r2(c.dm.fd),c.dm.pn?1:0,c.mode,r3(c.last||0),c.best<1e8?r3(c.best):0,c.pen|0,c.spin?1:0,c.offT?1:0,c.blue?1:0,c.pi|0,Object.keys(c.used).join('')])};}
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
  if(!R.go&&a[3]){R.go=1;R.lon=-1;C.lightsUI(-1);}else if(!R.go&&a[4]!==R.lon){R.lon=a[4];C.lightsUI(a[4]);}
  for(let i=0,j=5;i<R.cars.length;i++,j+=5){const c=R.cars[i];c._n={dist:a[j],d:a[j+1],hd:a[j+2],v:a[j+3],at:now};c.v=a[j+3];c.ac=a[j+4];
    if(!c._ok){c._ok=1;c.dist=a[j];c.d=a[j+1];c.hd=a[j+2];}}}
function applyS(s){const R=C.R;if(!R||R.net!=='c'||s.r!==R.rid||!s.c)return;if(s.t<(R._st||0))return;R._st=s.t;
  R.goT=s.goT;R.flag=s.flag;R.flagT=s.flagT;R.fc=s.fc;
  s.c.forEach((x,i)=>{const c=R.cars[i];if(!c)return;c.ld=x[0];c.fin=x[1];c.ft=x[2];c.rd=x[3];c.dnf=x[4]||'';c.dnfT=x[5];c.ps=x[6];c.pt=x[7];c.boxReq=x[8];c.boxC=x[9]||null;c.stops=x[10];
    c.ty.c=x[11];c.ty.w=x[12];c.ty.age=x[13];c.ty.cold=x[14];c.dm.fw=x[15];c.dm.rw=x[16];c.dm.fd=x[17];c.dm.pn=x[18];c.mode=x[19];c.last=x[20];c.best=x[21]||1e9;c.pen=x[22];
    c.spin=x[23]?{}:null;c.offT=x[24];c.blue=x[25];c.pi=x[26];c.used={};String(x[27]||'').split('').forEach(k=>c.used[k]=1);});
  const fc=s.fl[0]>=0?R.cars[s.fl[0]]:null;if(fc&&(R.fl.c!==fc||Math.abs(R.fl.t-s.fl[1])>1e-4)){R.fl={t:s.fl[1],c:fc};if(fc.ld>=2)C.flBanner(fc,s.fl[1]);}}
function clientFrame(fdt){const R=C.R,now=performance.now(),sp=R.paused?0:R.speed,k=x=>Math.min(1,fdt*x);
  if(R._tt!=null){const want=R._tt+(now-R._ta)/1000*sp;R.t+=(want-R.t)*k(4);}
  for(const c of R.cars){const n=c._n;if(!n)continue;const pred=n.dist+n.v*(now-n.at)/1000*sp;c.dist+=c.v*fdt*sp;const e=pred-c.dist;
    if(Math.abs(e)>40)c.dist=pred;else c.dist+=e*k(5);c.d+=(n.d-c.d)*k(8);c.hd+=C.adiff(n.hd,c.hd)*k(10);
    c.s=C.sMod(c.dist);c.i=C.idx(c.s);c.P=C.pose(c.dist,c.d);
    const key=c.dist>=0?Math.floor(c.dist/(C.LEN/C.NS)):-1;if(key>c.key){c.key=key;c.kt=R.t;c.mt[key&255]=[key,R.t];}}
  woT+=fdt;if(woT>.25){woT=0;C.watchOrder();
    if(!R.done&&!R._still&&now-(R._ta||R._t0||(R._t0=now))>15000){R._still=1;C.feed('Vom Gastgeber kommt nichts mehr an. Über „Menü“ geht es zurück zur Liga.','y',1);}}}
function endeClient(b){const R=C.R;if(!R||R.net!=='c'||b.r!==R.rid||R.done)return;R.final=b.fin.map(id=>R.cars[id]).filter(Boolean);
  R.final.forEach((c,i)=>{c.tt=b.tt[i]||1e9;c.pen=b.pen[i]|0;});R.done=1;const RR=R;setTimeout(()=>{if(C.R===RR)C.showResults();},1600);}
function befehl(a,v){const R=C.R;if(R&&R.net==='c'&&R.rid)bc('cmd',{fr:PID,r:R.rid,a,v});}

/* ---------- Oberfläche ---------- */
const S={tab:'ueb',nl:{cls:'GT4',n:5,laps:5,name:''},msg:''};
const chip=(k,v,on,t,sm,dis)=>'<button class="chip'+(on?' on':'')+(dis?' off':'')+'"'+(dis?' disabled':'')+' data-k="'+k+'" data-v="'+v+'">'+t+(sm?'<small>'+sm+'</small>':'')+'</button>';
const FARB=['#0d0f14','#f2f2f2','#e10600','#ffd400','#27f4d2','#1e41ff','#52e252','#a855f7','#f97316','#ff87bc','#9aa0a6'];
function kopf(t,sub){const K=kar(),nx=naechste();
  return '<div class="md-h"><img src="../logo.png" alt=""><div><b>'+t+'</b><span>'+sub+'</span></div><div class="kh"><span>Budget<b>'+mio(K.geld)+'</b></span><span>Lizenz<b>'+KL[hoechste()].n+'</b><small>'+K.lp+' LP'+(nx?' · '+KL[nx].n+' ab '+KL[nx].lp:'')+'</small></span></div></div>';}
function tabs(){return '<div class="ktabs">'+[['ueb','Übersicht'],['team','Team & Auto'],['fahrer','Fahrer'],['ligen','Ligen']].map(([k,n])=>'<button class="chip'+(S.tab===k?' on':'')+'" data-k="tab" data-v="'+k+'">'+n+'</button>').join('')+'</div>';}
function fuss(extra){const R=C.R,lauf=R&&!R.done;return '<div class="md-f"><p>'+(S.msg?'<b>'+esc(S.msg)+'</b>':'Dein Spielstand liegt in diesem Browser. Ligen mit Freunden laufen über einen Code, ohne Anmeldung.')+'</p>'+
  (extra||'')+'<button class="btn big" data-k="frei">Freies Rennen</button>'+(lauf?'<button class="btn big on" data-k="zu">Zurück zum Rennen</button>':'')+'</div>';}
function zeig(h){const m=$('#md');m.innerHTML=h;m.classList.add('on');S.msg='';}
function balken(v,mx,col){return '<div class="kbar"><i style="width:'+Math.max(0,Math.min(100,v/mx*100))+'%;'+(col?'background:'+col:'')+'"></i></div>';}
function ansicht(){if(S.tab==='liga'){if(CUR)return ligaAnsicht();S.tab='ligen';}const K=kar();let b='';
  if(S.tab==='ueb'){const nx=naechste(),k=nx&&KL[nx];
    b='<section><h4>Klassen-Leiter</h4><div class="kleiter">'+LEITER.map(([k,n])=>{const own=K.autos[k],wip=!KL[k];
        return '<span class="chip'+(own?' on':'')+(wip?' off':'')+'">'+(n||KL[k].n)+'<small>'+(wip?'in Arbeit':own?'freigeschaltet':KL[k].lp+' LP · '+mio(KL[k].preis))+'</small></span>';}).join('<span class="kpf">›</span>')+'</div>'+
      (k?'<h4>Lizenz für '+k.n+'</h4>'+balken(K.lp,k.lp)+'<p class="hint">'+K.lp+' von '+k.lp+' Lizenzpunkten. Punkte gibt es für jede Zielankunft (Sieg 10, P2 8 …), ein Ausfall kostet 2.'+
        (K.lp>=k.lp?' <b>Lizenz erreicht.</b> '+(K.geld>=k.preis?'<button class="btn sm on" data-k="kauf" data-v="'+nx+'">'+k.n+'-Auto kaufen · '+mio(k.preis)+'</button>':'Für das Auto fehlen noch '+mio(k.preis-K.geld)+'.'):'')+'</p>':'<p class="hint">Alle Klassen freigeschaltet.</p>')+
      '<h4>Bilanz</h4><table class="res"><tr><td>Rennen</td><td>'+K.st.r+'</td></tr><tr><td>Siege</td><td>'+K.st.s+'</td></tr><tr><td>Podien</td><td>'+K.st.p+'</td></tr><tr><td>Meistertitel</td><td>'+K.st.ti+'</td></tr></table></section>'+
      '<section><h4>Letzte Buchungen</h4><div class="klog">'+(K.log.length?K.log.slice(0,14).map(l=>'<div><span>'+esc(l.t)+'</span><b class="'+(l.g<0?'neg':'pos')+'">'+(l.g>=0?'+':'')+mio(l.g)+(l.lp?' · '+(l.lp>0?'+':'')+l.lp+' LP':'')+'</b></div>').join(''):'<p class="hint">Noch keine Rennen gefahren.</p>')+'</div></section>'+
      '<section><h4>So funktioniert es</h4><p class="hint">Du startest in GT4 mit '+mio(600000)+' und zwei Nachwuchsfahrern. In einer <b>Liga</b> fährst du eine Saison in einer Klasse, alleine gegen KI-Teams oder mit Freunden: Einer legt die Liga an und schickt den Code, die anderen treten bei. '+
      'Pro Rennen gibt es Startgeld und Preisgeld je Platz, dafür kosten Betrieb, Gehälter und Ausfälle Geld. Mit dem Geld kaufst du Upgrades und bessere Fahrer. Deine Fahrer lernen in jedem Rennen dazu. '+
      'Mit genug <b>Lizenzpunkten</b> kaufst du das Auto der nächsten Klasse und steigst auf: GT4, GT3, dann Formel 1. Formel 4 bis 2 kommen später.</p>'+
      '<h4>Spielstand</h4><p class="hint">Liegt nur in diesem Browser. <button class="lnk" data-k="reset">Karriere neu beginnen</button></p></section>';}
  else if(S.tab==='team'){const own=Object.keys(K.autos);
    b='<section><h4>Teamname</h4><input class="inp" data-k="tn" maxlength="24" value="'+esc(K.tn)+'">'+
      '<h4>Teamfarbe</h4><div class="chips">'+C.PAL.map(c=>'<button class="sw'+(c===K.col?' on':'')+'" style="background:'+c+'" data-k="col" data-v="'+c+'"></button>').join('')+'</div>'+
      '<h4>Zweitfarbe</h4><div class="chips">'+FARB.map(c=>'<button class="sw'+(c===K.c2?' on':'')+'" style="background:'+c+'" data-k="c2" data-v="'+c+'"></button>').join('')+'</div>'+
      '<h4>Design</h4><div class="chips">'+C.MUSTER.map((n,i)=>chip('mu',i,(K.mu|0)===i,n)).join('')+'</div>'+
      '<h4>Akzentlinie</h4><div class="chips">'+chip('ak',0,!K.ak,'Aus')+FARB.map(c=>'<button class="sw'+(K.ak&&c===K.c3?' on':'')+'" style="background:'+c+'" data-k="c3" data-v="'+c+'"></button>').join('')+'</div></section>'+
      '<section>'+own.map(cls=>{const a=K.autos[cls],up=a.up,f=KL[cls].f;
        return '<h4>'+KL[cls].n+'-Auto</h4>'+(/^GT/.test(cls)?'<div class="chips">'+(cls==='GT3'?['Heckmotor','Mittelmotor','Frontmotor']:['Kompakt','Breit','Lang']).map((n,i)=>chip('fz',cls+':'+i,((K.fz||{})[cls]|0)===i,n)).join('')+'</div>':'')+
          ['mo','ae','bx'].map(u=>{const l=up[u]|0,p=l<3?UPK[l]*f:0;return '<div class="kup"><div><b>'+UPN[u][0]+'</b> <span class="pips">'+[0,1,2].map(q=>'<i class="'+(q<l?'on':'')+'"></i>').join('')+'</span><br><small>'+(l?UPE[u](l):UPN[u][1])+'</small></div>'+
            (l<3?'<button class="btn sm'+(K.geld>=p?' on':'')+'" data-k="up" data-v="'+cls+':'+u+'"'+(K.geld>=p?'':' disabled')+'>Stufe '+(l+1)+' · '+mio(p)+'</button>':'<span class="hint">Maximum</span>')+'</div>';}).join('');}).join('')+
      '<p class="hint">Upgrades gelten nur für das Auto dieser Klasse. Nach einem Aufstieg fängst du mit dem neuen Auto wieder bei null an.</p></section>';}
  else if(S.tab==='fahrer'){const hc=hoechste();markt();
    b='<section><h4>Deine Fahrer</h4>'+K.drv.map((d,i)=>'<div class="kdrv"><div class="krow"><input class="inp" data-k="dn" data-v="'+i+'" maxlength="22" value="'+esc(d.n)+'"><button class="btn sm" data-k="dz" data-v="'+i+'" title="Zufälliger Name">Zufall</button></div>'+
        '<div class="kval"><span>Tempo <b>'+d.t+'</b></span>'+balken(d.t,100)+'<span>Konstanz <b>'+d.k+'</b></span>'+balken(d.k,100,'#27f4d2')+'</div><small class="hint">'+(d.xp|0)+' Rennen · Gehalt '+mio(gehalt(d,hc))+' je Rennen ('+KL[hc].n+')</small></div>').join('')+
      '<p class="hint">Tempo macht schneller, Konstanz bedeutet weniger Fehler und Dreher. Beides wächst mit jedem Rennen ein wenig.</p></section>'+
      '<section><h4>Fahrermarkt</h4><table class="res"><tr><th>Fahrer</th><th>Tempo</th><th>Konst.</th><th>Ablöse</th><th></th></tr>'+K.markt.l.map((d,i)=>'<tr><td>'+esc(d.n)+'<br><small class="hint">Gehalt '+mio(gehalt(d,hc))+'</small></td><td>'+d.t+'</td><td>'+d.k+'</td><td>'+mio(d.ab)+'</td><td>'+
        [0,1].map(s=>'<button class="btn sm'+(K.geld>=d.ab?'':'')+'" data-k="hire" data-v="'+i+':'+s+'"'+(K.geld>=d.ab?'':' disabled')+' title="Ersetzt '+esc(K.drv[s].n)+'">Cockpit '+(s+1)+'</button>').join(' ')+'</td></tr>').join('')+'</table>'+
      '<p class="hint">Neue Angebote nach jedem Rennen. Wer ersetzt wird, verlässt das Team.</p></section>';}
  else if(S.tab==='ligen'){const own=Object.keys(K.autos),nl=S.nl;if(!own.includes(nl.cls))nl.cls='GT4';
    const L=K.ligen.map(ligaLaden).filter(Boolean);
    b='<section><h4>Deine Ligen</h4>'+(L.length?'<table class="res">'+L.map(l=>'<tr><td><b>'+esc(l.name)+'</b><br><small class="hint">'+(l.cls?KL[l.cls].n+' · ':'')+'Code '+l.code+' · '+(l.host===PID?'Gastgeber':'Mitglied')+'</small></td><td>'+
        (l.teams?(l.state==='fertig'?'beendet':'Rennen '+Math.min(l.n,l.res.length+1)+'/'+l.n):'…')+'</td><td><button class="btn sm on" data-k="lo" data-v="'+l.code+'">Öffnen</button> <button class="btn sm" data-k="ldel" data-v="'+l.code+'" title="Aus deiner Liste entfernen">✕</button></td></tr>').join('')+'</table>':'<p class="hint">Noch keine Liga. Lege eine an oder tritt mit einem Code bei.</p>')+
      '<h4>Liga beitreten</h4><div class="krow"><input class="inp" id="kcode" maxlength="6" placeholder="Code, z. B. K7QX2" style="text-transform:uppercase"><button class="btn on" data-k="join">Beitreten</button></div>'+
      '<p class="hint">Beitreten geht bis zum ersten Rennen. Du brauchst das Auto der Liga-Klasse.</p></section>'+
      '<section><h4>Neue Liga</h4><input class="inp" id="kname" maxlength="28" placeholder="Name" value="'+esc(nl.name||K.tn+' Cup')+'">'+
      '<h4>Klasse</h4><div class="chips">'+['GT4','GT3','F1'].map(k=>chip('nlc',k,nl.cls===k,KL[k].n,own.includes(k)?'':'nicht freigeschaltet',!own.includes(k))).join('')+'</div>'+
      '<h4>Rennen</h4><div class="chips">'+[3,5,8,10].map(n=>chip('nln',n,nl.n===n,n)).join('')+'</div>'+
      '<h4>Runden je Rennen</h4><div class="chips">'+[3,5,8,12].map(n=>chip('nll',n,nl.laps===n,n,'≈ '+Math.round(n*5.278)+' km')).join('')+'</div>'+
      '<p class="hint">7 Teams mit je 2 Autos. Freie Plätze fahren KI-Teams. Bis zu 6 Freunde können vor dem ersten Rennen beitreten und ersetzen KI-Teams.</p>'+
      '<button class="btn big on" data-k="nlgo">Liga anlegen</button></section>';}
  zeig('<div class="md-in">'+kopf('Karriere · '+esc(K.tn),'GFL Teamchef · Melbourne')+tabs()+'<div class="md-b">'+b+'</div>'+fuss()+'</div>');}
function markt(){const K=kar();if(K.markt&&K.markt.r===K.st.r)return;const hc=hoechste(),[a,b]=KL[hc].ki,r=rng(hs(PID+':'+K.st.r)),u={};K.drv.forEach(d=>u[d.n]=1);
  K.markt={r:K.st.r,l:[0,1,2,3,4].map(i=>{const t=Math.round(a-4+r()*(b-a+12)),k=Math.round(a-4+r()*(b-a+12)),avg=(t+k)/2;
    return {n:zname(r,u),t:Math.min(95,t),k:Math.min(95,k),ab:Math.max(5000,Math.round(Math.pow(Math.max(0,avg-38),2)*300*KL[hc].f/1000)*1000)};})};saveK();}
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
  zeig('<div class="md-in">'+kopf(esc(L.name),KL[L.cls].n+' · '+L.n+' Rennen · '+L.laps+' Runden · Melbourne')+
    '<div class="md-b"><section><h4>Code für Freunde</h4><div class="kcode">'+L.code+'</div><div class="krow"><button class="btn sm" data-k="kopie" data-v="'+esc(link)+'">Link kopieren</button><span class="hint">'+(N.joined?'verbunden':esc(N.err||'verbinde …'))+'</span></div>'+
    (warum?'<p class="hint"><b>'+esc(warum)+'</b></p>':'')+'<div class="kakt">'+akt+'</div>'+teams+'</section><section>'+tw+dw+'</section><section>'+rr+'</section></div>'+
    fuss('<button class="btn big" data-k="tab" data-v="ligen">Zur Karriere</button>')+'</div>');}
function ergebnis(){const R=C.R,o=R.final,ldr=o[0],L=LIVE?LIVE.L:CUR,ti=R.teams.findIndex(t=>t.me);
  const rows=o.map((c,i)=>'<tr class="'+(c.me?'me':'')+'"><td class="p">'+(i+1)+'</td><td><span class="bar" style="display:inline-block;width:4px;height:15px;background:'+c.team.col+';margin-right:8px;vertical-align:-2px"></span><b>'+esc(c.name)+'</b></td><td>'+esc(c.team.n)+'</td><td>'+
    (c.dnf?'Ausfall':i===0?C.fmtC(c.tt||0):(ldr.ld-c.ld>0?'+'+(ldr.ld-c.ld)+' Rd.':'+'+kz(((c.tt||0)-(ldr.tt||0)).toFixed(1))+' s'))+(c.pen?' <small>(+'+c.pen+' s)</small>':'')+'</td><td class="'+(R.fl.c===c?'fl':'')+'">'+C.fmt(c.best)+'</td><td>'+(!c.dnf&&i<10?C.PTS[i]:'')+'</td></tr>').join('');
  let ab='';if(ti>=0){const a=abrechnung(eintrag(R),ti,R.ser,kar().drv);ab='<h4>Abrechnung</h4><div class="klog">'+a.z.map(z=>'<div><span>'+esc(z[0])+'</span><b class="'+(z[1]<0?'neg':'pos')+'">'+(z[1]>=0?'+':'')+eur(z[1])+'</b></div>').join('')+
    '<div><span><b>Summe</b></span><b class="'+(a.sum<0?'neg':'pos')+'">'+(a.sum>=0?'+':'')+eur(a.sum)+'</b></div><div><span>Lizenzpunkte</span><b>'+(a.lp>=0?'+':'')+a.lp+' LP</b></div></div><p class="hint">Neuer Kontostand: '+mio(kar().geld)+'</p>';}
  zeig('<div class="md-in">'+kopf('Ergebnis · Rennen '+((LIVE&&LIVE.cfg.nr)||'')+(L?' · '+esc(L.name):''),KL[R.ser]?KL[R.ser].n+' · '+R.L+' Runden · Melbourne':'')+
    '<div class="md-b k2"><section><table class="res"><tr><th>Pos</th><th>Fahrer</th><th>Team</th><th>Zeit / Abstand</th><th>Beste Runde</th><th>Punkte</th></tr>'+rows+'</table></section><section>'+ab+'</section></div>'+
    '<div class="md-f"><p>Schnellste Runde: '+(R.fl.c?esc(R.fl.c.name)+' · '+C.fmt(R.fl.t):'—')+'</p><button class="btn big" data-k="zu">Auslaufrunde ansehen</button>'+(L?'<button class="btn big on" data-k="lo" data-v="'+L.code+'">Zur Liga</button>':'')+'</div></div>');}
function open(){const R=C.R;if(R&&!R.done&&!R.net)R.paused=1;C.speedUI();if(R&&R.kar&&LIVE&&CUR&&LIVE.L.code===CUR.code)S.tab='liga';ansicht();}
function ui(){if(S.tab!=='liga'||!$('#md').classList.contains('on')||!CUR)return;const a=document.activeElement;if(a&&(a.tagName==='INPUT'||a.tagName==='SELECT'))return;
  if($('#md .kcode')||$('#md .md-b.k1'))ligaAnsicht();}
function oeffneLiga(code){code=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6);if(code.length<4){S.msg='Bitte einen Code mit 4 bis 6 Zeichen eingeben.';return ansicht();}
  CUR=ligaLaden(code)||{code,ver:-1};if(CUR.teams)applyLiga(CUR);S.tab='liga';verbinde(code);ansicht();}

/* ---------- Eingaben ---------- */
document.addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(!b||b.disabled)return;const k=b.dataset.k,v=b.dataset.v,K=kar();
  if(k==='tab'){S.tab=v;return ansicht();}
  if(k==='frei'){$('#md').classList.remove('on');return C.openSetup();}
  if(k==='zu'){$('#md').classList.remove('on');const R=C.R;if(R&&!R.net)R.paused=0;return C.speedUI();}
  if(k==='col'){K.col=v;}else if(k==='c2'){K.c2=v;}else if(k==='c3'){K.c3=v;K.ak=1;}else if(k==='ak'){K.ak=0;}else if(k==='mu'){K.mu=+v;}
  else if(k==='fz'){const [c,i]=v.split(':');(K.fz=K.fz||{})[c]=+i;}
  else if(k==='up'){const [c,u]=v.split(':'),a=K.autos[c];if(!a)return;const l=a.up[u]|0,p=UPK[l]*KL[c].f;if(l>=3||K.geld<p)return;K.geld-=p;a.up[u]=l+1;log(KL[c].n+': '+UPN[u][0]+' Stufe '+(l+1),-p,0,'');}
  else if(k==='kauf'){const c=KL[v];if(!c||K.autos[v]||K.lp<c.lp||K.geld<c.preis)return;K.geld-=c.preis;K.autos[v]={up:{mo:0,ae:0,bx:0}};log(c.n+'-Auto gekauft',-c.preis,0,'');S.msg='Aufgestiegen: Du kannst jetzt '+c.n+'-Ligen anlegen und beitreten.';}
  else if(k==='dz'){const u={};K.drv.forEach(d=>u[d.n]=1);K.drv[+v].n=zname(rng(Date.now()),u);}
  else if(k==='hire'){const [i,s]=v.split(':').map(Number),d=K.markt&&K.markt.l[i];if(!d||K.geld<d.ab)return;K.geld-=d.ab;log('Fahrer '+d.n+' verpflichtet',-d.ab,0,'');K.drv[s]={n:d.n,t:d.t,k:d.k,xp:0};K.markt.l.splice(i,1);}
  else if(k==='reset'){if(!confirm('Karriere wirklich neu beginnen? Budget, Fahrer, Autos und Upgrades gehen verloren.'))return;KAR=neuKar();saveK();S.tab='ueb';return ansicht();}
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

window.TCK={open,frame:fdt=>{const R=C.R;if(!R)return;if(R.net==='c')clientFrame(fdt);else hostFrame();},ev,ende,ergebnis,cmd:befehl};
// Einladungslink ?liga=CODE
// erst nach dem Startmenü öffnen, sonst überdeckt es die Liga
if(Q.get('liga')){let n=0;const t=setInterval(()=>{if($('#md .md-h')||++n>40){clearInterval(t);oeffneLiga(Q.get('liga'));}},150);}
})();
