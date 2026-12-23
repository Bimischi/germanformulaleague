/* GFL Grand Casino (Beta). Reines Spielgeld: Jetons werden nur mit Spielgeld aus „Mein Bereich“ gekauft, nie mit echtem Geld, und nie ausgezahlt. */
(function(){
'use strict';
const RATE=100,DAYMAX=5000,SW=1920,SH=1000;
const V=()=>GB.V,P=()=>GB.P(),esc=s=>GB.esc(s),nf=n=>Math.round(n).toLocaleString('de-DE'),xf=m=>m.toFixed(2).replace('.',',')+'×';
const today=()=>new Date().toISOString().slice(0,10);
function S(){const p=P();if(!p.cz)p.cz={j:0,day:'',buy:0,s:{}};if(!p.cz.s)p.cz.s={};return p.cz;}
function stat(k,i,o){const s=S().s,x=s[k]||(s[k]={n:0,i:0,o:0});x.n++;x.i+=i;x.o+=o;GB.save();}
function J(d){S().j=Math.max(0,Math.round(S().j+d));GB.save();const e=document.getElementById('czj');if(e)e.textContent=nf(S().j)+' Jetons';}
function rnd(n){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n;}
function rf(){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296;}
const later=(f,ms)=>setTimeout(f,ms);
/* ---------- Bausteine ---------- */
const SU={s:'♠',h:'♥',d:'♦',c:'♣'},RK=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
const rv=k=>{const r=k.slice(0,-1);return r==='A'?14:r==='K'?13:r==='Q'?12:r==='J'?11:+r;};
function deck(n){const d=[];for(let i=0;i<n;i++)for(const s of 'shdc')for(const r of RK)d.push(r+s);for(let i=d.length-1;i>0;i--){const j=rnd(i+1);[d[i],d[j]]=[d[j],d[i]];}return d;}
function card(k,w,rot,cls,dl){const st=`--w:${w}px;transform:rotate(${rot||0}deg)${dl?';animation-delay:'+dl+'s':''}`;if(k==='??')return `<div class="kc bk ${cls||''}" style="${st}"></div>`;const s=k.slice(-1);return `<div class="kc ${'hd'.includes(s)?'r':''} ${cls||''}" style="${st}"><b>${k.slice(0,-1)}<i>${SU[s]}</i></b><em>${SU[s]}</em></div>`;}
const SEEN={};
function hand(a,w,fan,key){let nw=0;if(key){if(a.length<(SEEN[key]||0))SEEN[key]=0;nw=a.length-(SEEN[key]||0);SEEN[key]=a.length;}const f=fan||0;return `<div class="khand">${a.map((k,i)=>{const n=i>=a.length-nw;return card(k,w,f*(i-(a.length-1)/2),n?'nw':'',n?(i-(a.length-nw))*.16:0);}).join('')}</div>`;}
const JC={1:['#ece6d6','#2a2016','#2d6fb5'],5:['#a8211d','#fff','#f3ead2'],25:['#1f6b3a','#fff','#f3ead2'],100:['#151515','#fff','#f3ead2'],500:['#5b2a86','#fff','#f3ead2'],1000:['#c99a2e','#1d1208','#fff6dc']};
const chip=(v,s)=>{const[b,t,st]=JC[v];return `<div class="kj" style="--s:${s||44}px;--b:${b};--t:${t};--st:${st}"><span>${v>=1000?v/1000+'K':v}</span></div>`;};
function chipsOf(n){const o=[];for(const v of [1000,500,100,25,5,1])while(n>=v&&o.length<10){o.push(v);n-=v;}return o;}
function stack(n,s){s=s||44;const v=chipsOf(n);if(!v.length)return '';return `<div class="kstk" style="width:${s}px;height:${s+(v.length-1)*s*.13}px">${v.map((x,i)=>`<div style="bottom:${i*s*.13}px">${chip(x,s)}</div>`).join('')}</div>`;}
const plq=(n,c,sub,cls)=>`<div class="kpl ${cls||''}"><div class="kav" style="background:${c}">${esc(n[0])}</div><div><b>${esc(n)}</b>${sub?`<span>${sub}</span>`:''}</div></div>`;
const ab=(x,y,h,tf,st)=>`<div class="kab" style="left:${x}px;top:${y}px;transform:${tf==null?'translate(-50%,-50%)':tf};${st||''}">${h}</div>`;
const btn=(t,a,id,cls)=>`<div class="kbtn ${cls||''}" data-a="${a}"${id!=null?` data-id="${id}"`:''}>${t}</div>`;
const chipSel=(vals,sel,act,s)=>`<div class="kchips">${vals.map(v=>`<div class="${v===sel?'on':''}" data-a="${act}" data-id="${v}">${chip(v,s||60)}</div>`).join('')}</div>`;
let FS=0,FH=0;
const stage=(inner,bg)=>`<div class="kfit"${FH?` style="height:${FH}px"`:''}><div class="kstage" style="${FS?`transform:scale(${FS});`:''}${bg?`background:${bg}`:''}">${inner}</div></div>`;
function arcs(W,list,line,y0){y0=y0||0;return `<svg class="kab" style="left:0;top:0;overflow:visible" width="${W}" height="10">${list.map(([rx,ry,t,fs,o],i)=>`<path id="kp${i}" d="M ${W/2-rx} ${y0} A ${rx} ${ry} 0 0 0 ${W/2+rx} ${y0}" fill="none"/><text font-family="Palatino Linotype,Palatino,Georgia,serif" font-size="${fs}" fill="#e3c26f" fill-opacity="${o}" letter-spacing="${fs/6}"><textPath href="#kp${i}" startOffset="50%" text-anchor="middle">${t}</textPath></text>`).join('')}${line?`<path d="M ${W/2-line[0]} ${y0} A ${line[0]} ${line[1]} 0 0 0 ${W/2+line[0]} ${y0}" fill="none" stroke="#e3c26f" stroke-width="2.5" stroke-opacity=".7"/>`:''}</svg>`;}
const ORD=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26],RED=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const col=n=>n===0?'#13804a':RED.includes(n)?'#b3201c':'#161616';
function wheel(S,rot,ball,id){const a=360/37,g=ORD.map((n,i)=>`${col(n)} ${i*a}deg ${(i+1)*a}deg`).join(',');
  const nums=ORD.map((n,i)=>`<div class="kab" style="left:50%;top:0;height:50%;transform-origin:50% 100%;transform:translateX(-50%) rotate(${(i+.5)*a}deg);font:700 ${S*.036}px var(--f-display);color:#f6ecd2;padding-top:${S*.022}px">${n}</div>`).join('');
  return `<div style="position:relative;width:${S}px;height:${S}px;flex:none"><div class="kab" style="inset:0;border-radius:50%;background:radial-gradient(circle,#6b3420 62%,#2b1209 100%);box-shadow:0 24px 60px #000b,inset 0 0 0 ${S*.018}px #c9a24a"></div>
  <div class="kab" ${id?`id="${id}"`:''} style="inset:0;transform:rotate(${rot||0}deg)"><div class="kab" style="inset:${S*.07}px;border-radius:50%;background:conic-gradient(${g});box-shadow:inset 0 0 0 ${S*.006}px #e3c26f">${nums}</div>
  <div class="kab" style="inset:${S*.2}px;border-radius:50%;background:radial-gradient(circle,#8a4a26,#3a1a0c);box-shadow:0 0 0 ${S*.008}px #e3c26f"></div>
  ${[0,45,90,135].map(r=>`<div class="kab" style="left:${S*.488}px;top:${S*.3}px;width:${S*.024}px;height:${S*.4}px;border-radius:${S*.01}px;background:linear-gradient(#f6dc94,#9a7424);transform:rotate(${r}deg)"></div>`).join('')}
  <div class="kab" style="inset:${S*.43}px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff2c0,#c9a24a 50%,#6b4f17)"></div></div>
  ${ball?`<div class="kab" ${id?`id="${id}b" data-s="${S}"`:''} style="left:${S*.5-S*.017}px;top:${S*.5-S*.017}px;width:${S*.034}px;height:${S*.034}px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff,#aaa);box-shadow:0 2px 4px #000;transform:translateY(${-S*.315}px)"></div>`:''}</div>`;}
/* Fortschritt einer CSS-cubic-bezier-Kurve zum Zeitanteil x */
function bez(x1,y1,x2,y2,x){const B=(t,a,b)=>3*a*t*(1-t)*(1-t)+3*b*t*t*(1-t)+t*t*t;let lo=0,hi=1;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(B(m,x1,x2)<x)lo=m;else hi=m;}return B((lo+hi)/2,y1,y2);}
const lights=(on,sz)=>{sz=sz||1;return `<div id="lol" style="display:inline-flex;gap:${18*sz}px;padding:${18*sz}px ${24*sz}px;background:linear-gradient(#1c1c1c,#050505);border-radius:${14*sz}px;box-shadow:0 20px 40px #000b">${[0,1,2,3,4].map(i=>`<div style="display:grid;gap:${12*sz}px;padding:${10*sz}px;background:#0b0b0b;border-radius:${10*sz}px">${`<i class="klt ${i<on?'on':''}" style="width:${62*sz}px;height:${62*sz}px"></i>`.repeat(2)}</div>`).join('')}</div>`;};
const CAR='<svg viewBox="0 0 60 16" fill="currentColor"><path d="M2 3h9v2H8v5H5V5H2z"/><path d="M5 10l8-2 9-1 6-3h5l3 3 14 1 8 2v2H5z"/><path d="M26 6q5-5 10 0" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="51" y="11" width="9" height="2"/><circle cx="13" cy="12" r="4" fill="#111" stroke="#777" stroke-width="1"/><circle cx="48" cy="12.4" r="3.6" fill="#111" stroke="#777" stroke-width="1"/></svg>';
/* ---------- Rahmen ---------- */
const NAV=[['lobby','Kasse & Lobby'],['bj','Blackjack'],['pk','Poker'],['rl','Roulette'],['bets','Rennwetten']];
function top(){const j=S().j,v=V().cz||'lobby';return `<div class="cz-top"><div class="cz-brand"><img src="logo.png" alt=""><div><b>Grand Casino</b><span>GFL · Salle Privée · Beta</span></div></div><nav class="cz-nav">${NAV.map(n=>`<button data-a="czgo" data-id="${n[0]}" class="${v===n[0]?'on':''}">${n[1]}</button>`).join('')}</nav><div class="cz-bal">${chip(100,34)}<div><b id="czj">${nf(j)} Jetons</b><span>1 Jeton = 100 € Spielgeld</span></div></div></div>`;}
const NOTE='<p class="cz-note"><b>Beta.</b> Reines Spielgeld ohne echten Wert: Jetons gibt es nur gegen Spielgeld aus „Mein Bereich“, nie gegen echtes Geld, und sie werden nie ausgezahlt. Kein Zusammenhang mit Ko-fi oder Spenden. Hilfe bei Glücksspielproblemen: <a href="https://www.check-dein-spiel.de" target="_blank" rel="noopener">check-dein-spiel.de</a> · 0800 1 37 27 00 (kostenlos, anonym).</p>';
function gate(guest){return `<div class="czs"><div class="cz-gate"><div class="cz-gate-box"><img src="logo.png" alt=""><h2>Grand Casino</h2><p style="font:700 18px var(--f-display);letter-spacing:2px;color:#f3e6bf;text-transform:uppercase">Bitte gib vorher kurz dein Alter an</p>
<ul><li>Hier wird nur mit Spielgeld gespielt. Es gibt keine Ein- oder Auszahlung von echtem Geld.</li><li>Jetons kaufst du nur mit dem Spielgeld aus „Mein Bereich“ (1 Jeton = 100 €). Echtes Geld, Ko-fi oder Spenden haben damit nichts zu tun.</li><li>Gespeichert wird nur deine Auswahl mit Datum, kein Geburtsdatum. Mehr dazu in der <a href="index.html#datenschutz" style="color:#e6c879">Datenschutzerklärung</a>.</li></ul>
${guest?btn('Anmelden','who',null,'g'):btn('Ich bin 18 Jahre oder älter','czage','18','g')+btn('Ich bin unter 18','czage','u18')}${btn('Zurück zur Übersicht','tab','acc')}
<p class="cz-sm">Hilfe bei Glücksspielproblemen: <a href="https://www.check-dein-spiel.de" target="_blank" rel="noopener" style="color:#e6c879">check-dein-spiel.de</a> · 0800 1 37 27 00 (kostenlos, anonym)</p></div></div></div>`;}
let restored=false;
window.vCasino=function(){if(!GB.ME())return gate(true);if(!S().age)return gate(false);
  if(!restored){restored=true;if(S().pk>0){const n=S().pk;S().pk=0;J(n);}}
  const c=V().cz||'lobby';
  const body=c==='bj'?vBJ():c==='pk'?vPK():c==='rl'?vRL():c==='bets'?`<div class="cz-bets">${GB.vBets()}</div>`:vLobby();
  return `<div class="czs">${top()}${body}${NOTE}</div>`;};
window.czAct=function(a,id){
  if(a==='czage'){if(!GB.ME()){GB.ob('who');return;}S().age={t:id,at:Date.now()};GB.save();intro();GB.renderMain();return;}
  if(!GB.ME()||!S().age){GB.renderMain();return;}
  if(a==='czgo'){V().cz=id;GB.renderMain();scrollTo(0,0);return;}
  if(a==='czton'){TON.an=!TON.an;try{localStorage.setItem('gfl-cz-ton',TON.an?'1':'0');}catch(e){}if(TON.an){tonLaden();if(TON.lade)TON.lade.then(()=>ton('setzen'));}GB.renderMain();return;}
  if(a==='czbuy'||a==='czsell')return kasse(a,id);
  if(a.startsWith('czbj'))return bjAct(a,id);
  if(a.startsWith('czrl'))return rlAct(a,id);
  if(a.startsWith('czlo'))return loAct(a,id);
  if(a.startsWith('czpk'))return pkAct(a,id);};
let inCz=false;
const LIV={rbr:'#1b2a5e',fer:'#dc0000',mcl:'#ff8000',mer:'#c8cdd2',ast:'#00665e',alp:'#0090d0',wil:'#0b3d91',rb:'#6692ff',haa:'#e6e8ea',sau:'#52e252'};
function teamCar(){const b=document.querySelector('#pnav button[data-tab="acc"]'),t=GB.team&&GB.team();if(!b)return;if(t){b.style.setProperty('--hc',t.color);b.style.setProperty('--car',LIV[t.id]||t.color);}else{b.style.removeProperty('--car');}}
window.czAfter=function(){teamCar();tonNach();const on=V().tab==='casino';document.body.classList.toggle('cz-on',on);if(on&&!inCz)intro();inCz=on;if(!on)return;fit();if(RO&&!roOn){const mn=document.getElementById('main');if(mn){RO.observe(mn);roOn=true;}}
  const r=document.getElementById('pkr');if(r)r.oninput=()=>{const l=document.getElementById('pkrl');if(l)l.textContent=nf(+r.value);};
  const lb=document.getElementById('lobet');if(lb)lb.onchange=()=>{LO.bet=Math.max(1,Math.min(1000,Math.floor(+lb.value||0)));};
  const la=document.getElementById('loauto');if(la)la.onchange=()=>{const x=+String(la.value).replace(',','.');LO.auto=x>0?1+x/100:0;};
  if(RL.anim!=null){const w=document.getElementById('rlw'),bl=document.getElementById('rlwb');const t=RL.anim,f0=RL.from;RL.anim=null;if(w){w.getBoundingClientRect();later(()=>{w.style.transition='transform 4.6s cubic-bezier(.12,.6,.18,1)';w.style.transform='rotate('+t+'deg)';},40);}
    /* Kugel: läuft gegen den Kessel auf der äußeren Bahn, wird langsamer, fällt bei 70 % ins Fach und fährt mit dem Kessel bis oben mit */
    if(bl&&bl.animate){const s=+bl.dataset.s,ro=s*.455,rp=s*.315,rem=(t-f0)*(1-bez(.12,.6,.18,1,.7)),A=-1440-rem,tf=(a,r)=>`rotate(${a}deg) translateY(${-r}px)`;
      bl.animate([{transform:tf(0,ro),offset:0,easing:'cubic-bezier(.3,.15,.45,1)'},{transform:tf(A+40,ro),offset:.6},{transform:tf(A+12,rp+s*.03),offset:.66},{transform:tf(A,rp),offset:.7,easing:'cubic-bezier(.2,.6,.3,1)'},{transform:tf(-1440,rp),offset:1}],{duration:4640,delay:40,fill:'none'});}}
  if(LO.ph==='run')loPaint();};
function fit(){document.querySelectorAll('.kfit').forEach(f=>{const s=f.clientWidth/SW,st=f.firstElementChild;if(!s)return;FS=s;FH=SH*s;st.style.transform='scale('+s+')';f.style.height=FH+'px';});}
addEventListener('resize',()=>{if(V()&&V().tab==='casino')fit();});
const RO=window.ResizeObserver?new ResizeObserver(()=>{if(V()&&V().tab==='casino')fit();}):null;let roOn=false;
function intro(){const o=document.createElement('div');o.className='cz-intro';o.innerHTML='<div class="cur l"></div><div class="cur r"></div><div class="lg"><img src="logo.png" alt=""><b>Grand Casino</b><span>GFL · SALLE PRIVÉE</span></div>';document.body.appendChild(o);later(()=>o.remove(),2400);}
/* ---------- Kasse und Lobby ---------- */
function kasse(a,id){const s=S();if(s.day!==today()){s.day=today();s.buy=0;}
  let n=id==='inp'?Math.floor(+((document.getElementById('czn')||{}).value)||0):id==='all'?s.j:+id;
  if(a==='czbuy'){if(n<1)return GB.toast('Bitte eine Anzahl Jetons eingeben.');if(s.buy+n>DAYMAX)return GB.toast('Tageslimit erreicht: heute noch '+nf(DAYMAX-s.buy)+' Jetons.');if(n*RATE>P().cash)return GB.toast('Nicht genug Spielgeld auf dem Konto.');
    s.buy+=n;s.j+=n;GB.money(-n*RATE,'Casino: '+nf(n)+' Jetons gekauft');GB.toast('<b>'+nf(n)+' Jetons</b> gekauft. Viel Glück!');}
  else{if(n<1||n>s.j)return GB.toast('So viele Jetons hast du nicht.');s.j-=n;GB.money(n*RATE,'Casino: '+nf(n)+' Jetons zurückgetauscht');GB.toast('<b>'+nf(n)+' Jetons</b> zurück aufs Konto.');}}
function vLobby(){const s=S();if(s.day!==today()){s.day=today();s.buy=0;}
  const packs=[[100,25],[500,100],[1000,500],[5000,1000]],st=s.s,tot=Object.keys(st).reduce((a,k)=>({n:a.n+st[k].n,net:a.net+st[k].o-st[k].i}),{n:0,net:0});
  const tile=(id,t,sub,art,bg)=>`<button class="cz-tile" data-a="czgo" data-id="${id}"><div class="art kfelt" style="position:relative;border-radius:0${bg?';background:'+bg:''}">${art}</div><div class="tx"><h4>${t}</h4><p>${sub}</p></div></button>`;
  return `<div class="cz-lobby"><div class="cz-kasse"><h3>Kasse</h3><div style="color:#b9a77a;font-size:14px">Tausche Spielgeld aus „Mein Bereich“ gegen Jetons</div>
  <div class="cz-two"><div class="cz-box"><span class="klb">Kontostand</span><b>${GB.eur(Math.round(P().cash))}</b></div><div class="cz-box"><span class="klb">Deine Jetons</span><b>${nf(s.j)}</b></div></div>
  <div class="cz-rate">1 JETON = 100 €</div>
  <div class="cz-packs">${packs.map(([n,v])=>`<div class="cz-pack" data-a="czbuy" data-id="${n}"><div style="display:flex;gap:2px">${stack(n,36)}</div><div><b>${nf(n)} Jetons</b><span>${GB.eur(n*RATE)}</span></div></div>`).join('')}</div>
  <div class="cz-row"><input id="czn" type="number" min="1" step="1" placeholder="Anzahl">${btn('Kaufen','czbuy','inp','g s')}${btn('Zurücktauschen','czsell','inp','s')}${btn('Alle zurück','czsell','all','s')}</div>
  <div class="cz-sm">Tageslimit beim Kauf: ${nf(DAYMAX)} Jetons (heute noch ${nf(DAYMAX-s.buy)}). Zurücktauschen geht jederzeit 1:1.<br>Deine Bilanz: ${nf(tot.n)} Runden gespielt, ${tot.net>=0?'+':''}${nf(tot.net)} Jetons.</div></div>
  <div class="cz-tiles">${tile('bj','Blackjack','Einsatz 5 bis 500 · zahlt 3 zu 2',`<div style="transform:rotate(-6deg)">${hand(['As','Kh'],70,8)}</div>${stack(625,40)}`)}
  ${tile('pk',"Texas Hold'em",'Blinds 10/20 · nur gegen echte Spieler',`${['Kh','7s','2s'].map(k=>card(k,54)).join('')}${stack(255,38)}`)}
  ${tile('rl','Roulette','Europäisch, eine Null · Einsatz ab 1',`<div style="margin-top:80px">${wheel(220,0,0)}</div>`)}
  ${tile('bets','Rennwetten','Wetten auf GFL-Rennen und die WM','<img src="bereich-img/cz_rennwetten.webp" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">','#0b0c10')}</div></div>`;}
/* ---------- Blackjack ---------- */
const BJ={mode:'solo',mbuy:500,ph:'bet',bet:0,sel:25,shoe:[],d:[],h:[],hi:0,paid:0,msg:'Setz deine Jetons auf den Kreis und teil aus.'};
const bv=c=>{let t=0,a=0;c.forEach(k=>{const r=rv(k);if(r===14){a++;t+=11;}else t+=r>10?10:r;});while(t>21&&a){t-=10;a--;}return {t,soft:a>0};};
const v10=k=>Math.min(rv(k)===14?11:rv(k),10);
function draw(){if(BJ.shoe.length<60)BJ.shoe=deck(6);return BJ.shoe.pop();}
function bjNew(){BJ.ph='bet';BJ.d=[];BJ.h=[];BJ.msg='Setz deine Jetons auf den Kreis und teil aus.';if(BJ.bet>S().j)BJ.bet=0;}
function bjAct(a,id){const s=S();
  if(a==='czbjmode'){if(id===BJ.mode)return;if(id==='mp'&&(BJ.ph==='play'||BJ.ph==='dealer'))return GB.toast('Spiel erst die laufende Runde zu Ende.');if(id==='solo'&&MP.bj&&MP.bj.me>=0)return GB.toast('Du sitzt noch am Mehrspieler-Tisch. Steh zuerst auf.');BJ.mode=id;GB.renderMain();return;}
  if(BJ.mode==='mp'&&a!=='czbjsel')return bjMp(a,id);
  if(a==='czbjsel')BJ.sel=+id;
  else if(a==='czbjadd'){if(BJ.ph==='done')bjNew();if(BJ.ph!=='bet')return;if(BJ.bet+BJ.sel>500)return GB.toast('Höchsteinsatz 500 Jetons.');if(BJ.bet+BJ.sel>s.j)return GB.toast('Nicht genug Jetons. Hol dir welche an der Kasse.');BJ.bet+=BJ.sel;}
  else if(a==='czbjclr'){if(BJ.ph==='play'||BJ.ph==='dealer')return;bjNew();BJ.bet=0;}
  else if(a==='czbjdeal'){if(BJ.ph==='done')bjNew();if(BJ.ph!=='bet')return;if(BJ.bet<5)return GB.toast('Mindesteinsatz 5 Jetons.');if(BJ.bet>s.j)return GB.toast('Nicht genug Jetons.');bjDeal();}
  else if(BJ.ph==='play'){const h=BJ.h[BJ.hi];
    if(a==='czbjhit'){h.c.push(draw());if(bv(h.c).t>=21){h.done=1;bjNext();}}
    else if(a==='czbjstand'){h.done=1;bjNext();}
    else if(a==='czbjdbl'){if(h.c.length!==2||s.j<h.b)return GB.toast('Verdoppeln geht nur mit zwei Karten und genug Jetons.');J(-h.b);BJ.paid+=h.b;h.b*=2;h.c.push(draw());h.done=1;bjNext();}
    else if(a==='czbjsplit'){if(BJ.h.length>1||h.c.length!==2||v10(h.c[0])!==v10(h.c[1])||s.j<h.b)return GB.toast('Teilen geht nur mit zwei gleichwertigen Karten und genug Jetons.');
      J(-h.b);BJ.paid+=h.b;const h2={c:[h.c.pop()],b:h.b,sp:1};h.sp=1;h.c.push(draw());h2.c.push(draw());BJ.h.push(h2);if(rv(h.c[0])===14){h.done=h2.done=1;}if(h.done||bv(h.c).t===21){h.done=1;bjNext();}}}
  GB.renderMain();}
function bjDeal(){J(-BJ.bet);BJ.paid=BJ.bet;BJ.h=[{c:[draw()],b:BJ.bet}];BJ.d=[draw()];BJ.h[0].c.push(draw());BJ.d.push(draw());BJ.hi=0;BJ.ph='play';BJ.msg='';
  if(bv(BJ.h[0].c).t===21||bv(BJ.d).t===21){BJ.ph='dealer';bjSettle();}}
function bjNext(){const i=BJ.h.findIndex(h=>!h.done);if(i>=0){BJ.hi=i;return;}BJ.ph='dealer';const bust=BJ.h.every(h=>bv(h.c).t>21);
  const step=()=>{if(!bust&&bv(BJ.d).t<17){BJ.d.push(draw());GB.renderMain();later(step,700);}else bjSettle();};later(step,750);}
function bjSettle(){const d=bv(BJ.d).t,dbj=d===21&&BJ.d.length===2;let out=0;
  BJ.h.forEach(h=>{const p=bv(h.c).t,pbj=p===21&&h.c.length===2&&!h.sp;let w=0,m;
    if(p>21)m='Überkauft';else if(pbj&&!dbj){w=Math.floor(h.b*2.5);m='Blackjack!';}else if(dbj&&!pbj)m='Dealer hat Blackjack';else if(d>21||p>d){w=h.b*2;m='Gewonnen';}else if(p===d){w=h.b;m='Unentschieden';}else m='Verloren';
    h.res=m;h.w=w;out+=w;});
  if(out)J(out);stat('bj',BJ.paid,out);BJ.ph='done';const net=out-BJ.paid;BJ.msg=net>0?'Gewinn: +'+nf(net)+' Jetons':net<0?'Verlust: '+nf(net)+' Jetons':'Einsatz zurück';GB.renderMain();}
function vBJ(){if(BJ.mode==='mp')return vBJmp();const W=1640,H=800,cx=W/2,play=BJ.ph==='play',dealerShow=BJ.ph==='dealer'||BJ.ph==='done';
  let f=`<div class="kab ktray" style="left:${cx-300}px;top:0">${[1000,1000,500,500,100,100,100,25,25,5,5,1,1].map(v=>`<div class="col">${chip(v,40).repeat(5)}</div>`).join('')}</div><div class="kab kshoe" style="left:${cx+350}px;top:18px">${card('??',60)}</div>`;
  if(BJ.d.length){const dv=dealerShow?BJ.d:[BJ.d[0],'??'];f+=ab(cx,140,hand(dv,104,0,'bjd'),'translateX(-50%)')+ab(cx+80+BJ.d.length*44,200,`<span class="kvb">${dealerShow?bv(BJ.d).t:bv([BJ.d[0]]).t}</span>`,'none');}
  f+=arcs(W,[[520,350,'BLACKJACK ZAHLT 3 ZU 2',42,1],[455,290,'Dealer zieht bis 16 und steht auf allen 17',22,.8]],[585,420]);
  const pos=[152,121,90,59,28].map(t=>{const r=t*Math.PI/180;return [cx+690*Math.cos(r),640*Math.sin(r)];});
  pos.forEach(([x,y],i)=>{const me=i===2,h2=i===3&&BJ.h[1];
    if(me||h2){const h=me?BJ.h[0]:BJ.h[1],amt=h?h.b:BJ.bet;f+=`<div class="kab kspot ${me?'me':''}" ${me?'data-a="czbjadd"':''} style="left:${x-62}px;top:${y-62}px">${stack(amt,54)}</div>`;
      if(h){const t=bv(h.c).t,cur=play&&BJ.h.length>1&&BJ.hi===(me?0:1);f+=ab(x,y-225,hand(h.c,86,0,'bjh'+(me?0:1)),'translateX(-50%)')+ab(x+56+h.c.length*26,y-150,`<span class="kvb ${h.res?(h.w>h.b||h.res==='Blackjack!'?'ok':h.w===h.b?'':'bad'):t>21?'bad':''}">${h.res?esc(h.res):t+(bv(h.c).soft&&t<21?' / '+(t-10):'')}</span>`,'none')+(cur?ab(x,y-250,'<span class="kvb">Am Zug</span>'):'');}
      f+=`<div class="kup" style="left:${x}px;top:${y+150}px">${me?plq(GB.ME(),'#00a19c','Du · '+nf(S().j)+' Jetons'):plq('Hand 2','#00a19c','geteilt')}</div>`;}
    else f+=`<div class="kab kspot" style="left:${x-62}px;top:${y-62}px;opacity:.5"></div><div class="kup" style="left:${x}px;top:${y+150}px"><div class="kpl free">Platz frei · Mehrspieler-Tisch oben links</div></div>`;});
  f+=`<div class="kup" style="left:${cx}px;top:4px">${plq('Croupier','#5a1515','Margaux')}</div>`;
  const h=BJ.h[BJ.hi],t=h?bv(h.c):null;
  let center=BJ.ph==='bet'?btn('Austeilen','czbjdeal',null,'g')+btn('Einsatz löschen','czbjclr'):play?btn('Karte','czbjhit',null,'g')+btn('Halten','czbjstand')+btn('Verdoppeln','czbjdbl',null,h.c.length===2&&S().j>=h.b?'':'off')+btn('Teilen','czbjsplit',null,BJ.h.length===1&&h.c.length===2&&v10(h.c[0])===v10(h.c[1])&&S().j>=h.b?'':'off'):BJ.ph==='done'?btn('Nochmal mit '+nf(BJ.bet)+' J','czbjdeal',null,'g')+btn('Neuer Einsatz','czbjclr'):'<span class="ksub" style="font-size:22px">Dealer spielt …</span>';
  const left=t&&BJ.ph!=='bet'?`<span class="klb">Dein Blatt</span><div class="ksa" style="font-size:52px;font-weight:800;color:#f3e6bf;line-height:1">${t.t}${t.soft&&t.t<21?` <span style="font-size:26px;color:#b9a77a">/ ${t.t-10} weich</span>`:''}</div><div class="ksub" style="margin-top:6px;font-size:20px;color:${BJ.ph==='done'?'#f0d07a':'#b9a77a'}">${esc(BJ.msg||'Du bist dran')}</div>`:`<span class="klb">Einsatz</span><div class="ksa" style="font-size:52px;font-weight:800;color:#f3e6bf;line-height:1">${nf(BJ.bet)} J</div><div class="ksub" style="margin-top:6px">${esc(BJ.msg)}</div>`;
  return stage(`<div class="kscene"><div class="kplane" style="--t:42deg;--sc:1.3;width:${W+70}px;height:${H+35}px;left:${(SW-W-70)/2}px;top:150px"><div class="krail" style="left:0;top:0;width:${W+70}px;height:${H+35}px;border-radius:0 0 50% 50%/0 0 100% 100%"><div class="kfelt" style="left:35px;top:0;width:${W}px;height:${H}px;border-radius:0 0 50% 50%/0 0 100% 100%">${f}</div></div></div></div>${bjModeSw()}
  <div class="khud"><div style="width:460px">${left}</div><div style="display:flex;gap:14px">${center}</div><div style="text-align:right">${chipSel([5,25,100,500],BJ.sel,'czbjsel')}<div class="ksub" style="margin-top:8px">Jeton wählen, dann auf deinen Kreis tippen</div></div></div>`);}
/* Blackjack am Mehrspieler-Tisch (optional): bis zu fünf Spieler gegen den Croupier, der Server teilt aus */
const bjModeSw=()=>ab(40,40,`<div style="display:flex;gap:10px">${btn('Allein','czbjmode','solo',BJ.mode!=='mp'?'g':'s')}${btn('Mehrspieler-Tisch','czbjmode','mp',BJ.mode==='mp'?'g':'s')}</div>`,'none');
function bjMp(a,id){const r=MP.bj,mi=r?r.me:-1,s=mi>=0?r.seats[mi]:null;
  if(a==='czbjmbuy'){BJ.mbuy=+id;GB.renderMain();return;}
  if(a==='czbjsit'){const n=BJ.mbuy;if(n>S().j)return GB.toast('Nicht genug Jetons für '+nf(n)+'. Hol dir welche an der Kasse.');J(-n);mpDo('bj','cz_join',{p_buy:n},n);return;}
  if(a==='czbjleave'){mpDo('bj','cz_leave').then(x=>{if(x&&+x.back){J(+x.back);GB.toast('<b>'+nf(+x.back)+' Jetons</b> zurück in deinem Bestand.');}});return;}
  if(a==='czbjrebuy'){const n=BJ.mbuy;if(n>S().j)return GB.toast('Nicht genug Jetons.');J(-n);mpDo('bj','cz_act',{p_act:'rebuy',p_amt:n},n);return;}
  if(!s)return;
  if(a==='czbjadd'||a==='czbjclr'||a==='czbjrep'){if(r.ph!=='bet')return;const nb=a==='czbjclr'?0:a==='czbjrep'?(s.lb||0):(s.bet||0)+BJ.sel;
    if(nb>500)return GB.toast('Höchsteinsatz 500 Jetons.');if(nb>s.st)return GB.toast('Nicht genug Jetons am Tisch. Kauf nach oder setz weniger.');if(a==='czbjrep'&&!nb)return;
    mpDo('bj','cz_act',{p_act:'bet',p_amt:nb});return;}
  const m={czbjhit:'hit',czbjstand:'stand',czbjdbl:'double',czbjsplit:'split'}[a];if(m&&r.ph==='play'&&r.cur===mi)mpDo('bj','cz_act',{p_act:m});}
function vBJmp(){mpStart();const r=MP.bj,W=1640,H=800,cx=W/2;
  const wrap=(f,hud)=>stage(`<div class="kscene"><div class="kplane" style="--t:42deg;--sc:1.3;width:${W+70}px;height:${H+35}px;left:${(SW-W-70)/2}px;top:150px"><div class="krail" style="left:0;top:0;width:${W+70}px;height:${H+35}px;border-radius:0 0 50% 50%/0 0 100% 100%"><div class="kfelt" style="left:35px;top:0;width:${W}px;height:${H}px;border-radius:0 0 50% 50%/0 0 100% 100%">${f}</div></div></div></div>${bjModeSw()}<div class="khud">${hud}</div>`);
  let f=`<div class="kab ktray" style="left:${cx-300}px;top:0">${[1000,1000,500,500,100,100,100,25,25,5,5,1,1].map(v=>`<div class="col">${chip(v,40).repeat(5)}</div>`).join('')}</div><div class="kab kshoe" style="left:${cx+350}px;top:18px">${card('??',60)}</div>`;
  f+=arcs(W,[[520,350,'BLACKJACK ZAHLT 3 ZU 2',42,1],[455,290,'Mehrspieler-Tisch · Dealer steht auf allen 17',22,.8]],[585,420]);
  f+=`<div class="kup" style="left:${cx}px;top:4px">${plq('Croupier','#5a1515','Margaux')}</div>`;
  if(!mpOk())return wrap(f,'<div class="ksub" style="font-size:22px">Der Mehrspieler-Tisch braucht die Verbindung zum GFL-Server. Lade die Seite bitte neu.</div>');
  if(!r)return wrap(f,'<div class="ksub" style="font-size:22px">Verbinde mit dem Tisch …</div>');
  const mi=r.me,base=mi>=0?mi:2,ph=r.ph,me=mi>=0?r.seats[mi]:null;
  if(r.d&&r.d.length){const dv=ph==='play'?r.d.concat(['??']):r.d;f+=ab(cx,140,hand(dv,104,0,'mbjd'+r.hn),'translateX(-50%)')+ab(cx+80+dv.length*44,200,`<span class="kvb">${bv(r.d).t}</span>`,'none');}
  const pos=[152,121,90,59,28].map(t=>{const q=t*Math.PI/180;return [cx+690*Math.cos(q),640*Math.sin(q)];});
  r.seats.forEach((p,i)=>{const [x,y]=pos[(i-base+2+5)%5],isMe=i===mi;
    if(!p){f+=`<div class="kab kspot" style="left:${x-62}px;top:${y-62}px;opacity:.5"></div><div class="kup" style="left:${x}px;top:${y+150}px"><div class="kpl free">Platz frei</div></div>`;return;}
    const hs=p.h?(p.hs||[]):[],amt=hs.length?hs.reduce((a,h)=>a+(+h.b||0),0):(p.bet||0);
    f+=`<div class="kab kspot ${isMe?'me':''}" ${isMe&&ph==='bet'?'data-a="czbjadd"':''} style="left:${x-62}px;top:${y-62}px">${stack(amt,54)}</div>`;
    hs.forEach((h,k)=>{const dx=hs.length>1?(k?70:-70):0,t=bv(h.c||[]).t,cur=ph==='play'&&r.cur===i&&r.hi===k,w=hs.length>1?70:86;
      f+=ab(x+dx,y-225,hand(h.c||[],w,0,'mbj'+i+'_'+k+'_'+r.hn),'translateX(-50%)')+ab(x+dx+40+(h.c||[]).length*20,y-150,`<span class="kvb ${h.res?(h.w>h.b||h.res==='Blackjack!'?'ok':h.w===h.b?'':'bad'):t>21?'bad':''}">${h.res?esc(h.res):t}</span>`,'none')+(cur?ab(x+dx,y-255,`<span class="kvb">Am Zug · ${cd(r.dl)} s</span>`):'');});
    const sub=isMe?'Du · '+nf(p.st)+' J am Tisch':nf(p.st)+' J'+(ph==='bet'?(p.bet?' · setzt '+nf(p.bet):' · überlegt'):!p.h?' · setzt aus':ph==='done'&&p.won?' · +'+nf(p.won):'');
    f+=`<div class="kup" style="left:${x}px;top:${y+150}px">${plq(p.n,PCOL[i],sub,(ph==='play'&&r.cur===i?'cur ':'')+(p.left?'dim':''))}</div>`;});
  let left,center='';
  if(!me){const n=r.seats.filter(Boolean).length,q=(r.q||[]).length;
    left=r.qp?`<span class="klb">Warteliste</span><div class="ksa" style="font-size:30px;font-weight:800;color:#f3e6bf">Platz ${r.qp}</div><div class="ksub">Du setzt dich automatisch, sobald ein Platz frei wird.</div>`:`<span class="klb">Mehrspieler-Tisch</span><div class="ksa" style="font-size:30px;font-weight:800;color:#f3e6bf">${n} von 5 Plätzen</div><div class="ksub">${q?q+' auf der Warteliste · ':''}Jeder spielt gegen den Croupier. Jetons mitbringen:</div><div style="display:flex;gap:8px;margin-top:10px">${[250,500,1000,2500].map(v=>btn(nf(v),'czbjmbuy',v,BJ.mbuy===v?'g':'s')).join('')}</div>`;
    center=r.qp?btn('Warteliste verlassen','czbjleave'):btn((n>=5?'Auf die Warteliste mit ':'Hinsetzen mit ')+nf(BJ.mbuy)+' J','czbjsit',null,'g');}
  else{const hs=me.h?(me.hs||[]):[],h=ph==='play'&&r.cur===mi?hs[r.hi]:null;
    if(ph==='bet'){left=`<span class="klb">Einsatz</span><div class="ksa" style="font-size:52px;font-weight:800;color:#f3e6bf;line-height:1">${nf(me.bet||0)} J</div><div class="ksub" style="margin-top:6px">${r.dl?'Karten kommen in '+cd(r.dl)+' s':'Jeton wählen und auf deinen Kreis tippen. Wenn alle gesetzt haben, wird ausgeteilt.'}</div>`;
      center=btn('Einsatz löschen','czbjclr')+(me.lb&&!me.bet?btn('Wie zuletzt '+nf(me.lb)+' J','czbjrep',null,'g'):'')+btn('Aufstehen','czbjleave')+(me.st<1000?btn('Nachkaufen '+nf(BJ.mbuy),'czbjrebuy'):'');}
    else if(ph==='play'){const t=h?bv(h.c):null;left=h?`<span class="klb">Dein Blatt</span><div class="ksa" style="font-size:52px;font-weight:800;color:#f3e6bf;line-height:1">${t.t}${t.soft&&t.t<21?` <span style="font-size:26px;color:#b9a77a">/ ${t.t-10} weich</span>`:''}</div><div class="ksub" style="margin-top:6px;font-size:20px">Du bist dran · noch ${cd(r.dl)} s</div>`:`<span class="klb">Runde läuft</span><div class="ksub" style="font-size:22px;margin-top:6px">${me.h?'Warte auf die anderen …':'Du setzt diese Runde aus.'}</div>`;
      center=h?btn('Karte','czbjhit',null,'g')+btn('Halten','czbjstand')+btn('Verdoppeln','czbjdbl',null,h.c.length===2&&me.st>=h.b?'':'off')+btn('Teilen','czbjsplit',null,hs.length===1&&h.c.length===2&&v10(h.c[0])===v10(h.c[1])&&me.st>=h.b?'':'off'):'';}
    else{const bet=hs.reduce((a,x)=>a+(+x.b||0),0),net=(me.won||0)-bet;left=`<span class="klb">Runde vorbei</span><div class="ksa" style="font-size:40px;font-weight:800;color:${!me.h?'#f3e6bf':net>0?'#5fd38d':net<0?'#ff8a80':'#f3e6bf'};line-height:1.1">${!me.h?'ausgesetzt':net>0?'+'+nf(net)+' J':net<0?nf(net)+' J':'Einsatz zurück'}</div><div class="ksub" style="margin-top:6px">Nächste Runde in ${cd(r.nx)} s · ${nf(me.st)} J am Tisch</div>`;
      center=btn('Aufstehen','czbjleave')+(me.st<1000?btn('Nachkaufen '+nf(BJ.mbuy),'czbjrebuy'):'');}}
  return wrap(f,`<div style="width:520px">${left}</div><div style="display:flex;gap:14px;flex-wrap:wrap;max-width:620px">${center}</div><div style="text-align:right">${chipSel([5,25,100,500],BJ.sel,'czbjsel')}<div class="ksub" style="margin-top:8px">${me&&ph==='bet'?'Jeton wählen, dann auf deinen Kreis tippen':'&nbsp;'}</div></div>`);}
/* ---------- Roulette ---------- */
const RL={sel:5,b:{},prev:{},rot:0,spin:false,last:[],res:null,win:0,anim:null};
const rlTot=b=>Object.values(b).reduce((a,x)=>a+x,0);
function rlHit(k,n){if(k[0]==='n')return +k.slice(1)===n;if(n===0)return false;const i=+k.slice(1);
  if(k[0]==='c')return n%3===[0,2,1][i];if(k[0]==='d')return Math.floor((n-1)/12)===i;return [n<=18,n%2===0,RED.includes(n),!RED.includes(n),n%2===1,n>=19][i];}
const rlMul=k=>k[0]==='n'?36:k[0]==='c'||k[0]==='d'?3:2;
function rlAct(a,id){if(RL.spin)return;const j=S().j;
  if(a==='czrlsel')RL.sel=+id;
  else if(a==='czrlb'){if(RL.res!=null){RL.res=null;}const t=rlTot(RL.b)+RL.sel;if(t>1000)return GB.toast('Höchstens 1.000 Jetons pro Drehung.');if(t>j)return GB.toast('Nicht genug Jetons.');RL.b[id]=(RL.b[id]||0)+RL.sel;}
  else if(a==='czrlclr'){RL.b={};}
  else if(a==='czrlrep'){const t=rlTot(RL.prev);if(!t)return;if(t>j)return GB.toast('Nicht genug Jetons.');RL.b=Object.assign({},RL.prev);RL.res=null;}
  else if(a==='czrldbl'){const t=rlTot(RL.b)*2;if(!t)return;if(t>1000||t>j)return GB.toast('Das geht über dein Limit.');Object.keys(RL.b).forEach(k=>RL.b[k]*=2);}
  else if(a==='czrlspin'){const t=rlTot(RL.b);if(!t)return GB.toast('Setz zuerst Jetons auf das Tableau.');if(t>j)return GB.toast('Nicht genug Jetons.');
    J(-t);RL.prev=Object.assign({},RL.b);const n=rnd(37),i=ORD.indexOf(n),a2=360/37,p=(i+.5)*a2;const tgt=Math.ceil((RL.rot+1800+p)/360)*360-p;
    RL.spin=true;RL.res=null;RL.anim=tgt;RL.from=RL.rot;RL.rot=tgt;
    later(()=>{let w=0;Object.keys(RL.b).forEach(k=>{if(rlHit(k,n))w+=RL.b[k]*rlMul(k);});if(w)J(w);stat('rl',t,w);RL.last.unshift(n);RL.last=RL.last.slice(0,12);RL.res=n;RL.win=w;RL.lastBet=t;RL.b={};RL.spin=false;GB.renderMain();},4800);}
  GB.renderMain();}
function rlLayout(cw,ch){const b=RL.b,c=k=>b[k]?`<div class="kab" style="left:50%;top:50%;transform:translate(-30%,-30%)">${stack(b[k],40)}</div>`:'',w=k=>RL.res!=null&&rlHit(k,RL.res)?' win':'';
  let h=`<div class="krl" style="width:${cw*14}px;height:${ch*4.4}px"><div class="cell${w('n0')}" data-a="czrlb" data-id="n0" style="left:0;top:0;width:${cw}px;height:${ch*3}px;background:#13804a66">0${c('n0')}</div>`;
  for(let cc=0;cc<12;cc++)for(let r=0;r<3;r++){const n=3*(cc+1)-r;h+=`<div class="cell${w('n'+n)}" data-a="czrlb" data-id="n${n}" style="left:${(cc+1)*cw}px;top:${r*ch}px;width:${cw}px;height:${ch}px"><i style="background:${col(n)}">${n}</i>${c('n'+n)}</div>`;}
  for(let r=0;r<3;r++)h+=`<div class="cell s${w('c'+r)}" data-a="czrlb" data-id="c${r}" style="left:${13*cw}px;top:${r*ch}px;width:${cw}px;height:${ch}px">2 zu 1${c('c'+r)}</div>`;
  ['1–12','13–24','25–36'].forEach((t,i)=>h+=`<div class="cell s${w('d'+i)}" data-a="czrlb" data-id="d${i}" style="left:${(1+4*i)*cw}px;top:${3*ch}px;width:${4*cw}px;height:${ch*.7}px">${t}${c('d'+i)}</div>`);
  ['1–18','Gerade','<span class="kdia" style="background:#b3201c"></span>','<span class="kdia" style="background:#161616"></span>','Ungerade','19–36'].forEach((t,i)=>h+=`<div class="cell s${w('o'+i)}" data-a="czrlb" data-id="o${i}" style="left:${(1+2*i)*cw}px;top:${3.7*ch}px;width:${2*cw}px;height:${ch*.7}px">${t}${c('o'+i)}</div>`);
  return h+'</div>';}
function vRL(){const t=rlTot(RL.b);
  let h=ab(80,30,`<div style="display:flex;align-items:center;gap:10px"><span class="klb" style="margin-right:8px">Letzte Zahlen</span>${RL.last.length?RL.last.map((n,i)=>`<span class="knum" style="background:${col(n)};${i?'opacity:.8':'width:58px;height:58px;font-size:27px;box-shadow:0 0 0 3px #e3c26f'}">${n}</span>`).join(''):'<span class="ksub">noch keine</span>'}</div>`,'none');
  h+=ab(70,110,wheel(700,RL.anim!=null?RL.from:RL.rot,true,'rlw'),'none');
  if(RL.res!=null&&!RL.spin)h+=ab(420,460,`<div style="text-align:center"><span class="knum" style="width:120px;height:120px;font-size:64px;background:${col(RL.res)};box-shadow:0 0 0 5px #e3c26f,0 20px 40px #000c">${RL.res}</span></div>`);
  h+=`<div class="krail" style="left:820px;top:110px;width:1060px;height:520px;border-radius:28px"><div class="kfelt" style="left:22px;top:22px;width:1016px;height:476px;border-radius:16px">${ab(18,30,rlLayout(70,92),'none')}</div></div>`;
  const res=RL.spin?'<span style="color:#f0d07a">Die Kugel rollt …</span>':RL.res!=null?(RL.win?`<span style="color:#5fd38d">${RL.res} · Gewinn ${nf(RL.win)} Jetons</span>`:`<span>${RL.res} · leider nichts</span>`):'Setz deine Jetons und dreh den Kessel';
  h+=`<div class="kab kpanel" style="left:820px;top:660px;width:1060px;height:300px;padding:24px 30px;display:flex;justify-content:space-between"><div><span class="klb">Jeton wählen</span><div style="margin-top:24px">${chipSel([1,5,25,100,500],RL.sel,'czrlsel',66)}</div><div class="ksa" style="margin-top:22px;font-size:30px;font-weight:700;color:#f3e6bf">${res}</div><div class="ksub" style="margin-top:6px">Dein Einsatz: ${nf(t)} Jetons · Zahl zahlt 35 zu 1, Dutzend und Kolonne 2 zu 1, Farbe 1 zu 1</div></div>
  <div style="display:grid;gap:12px;align-content:start;width:290px">${btn('Drehen','czrlspin',null,'g'+(RL.spin?' off':''))}${btn('Wiederholen','czrlrep',null,RL.spin?'off':'')}${btn('Verdoppeln','czrldbl',null,RL.spin?'off':'')}${btn('Löschen','czrlclr',null,RL.spin?'off':'')}</div></div>`;
  return stage(h);}
/* ---------- Lights Out: erst gehen die fünf Lichter schnell an (−100 % bis 0 %), danach steigt der Gewinn und die Lichter können jederzeit ausgehen ---------- */
const LO={ph:'bet',bet:100,auto:0,m:0,cr:1,t0:0,cash:0,b:0,hist:[],mine:[],pts:[]};
const K=.00016,LT=420,PH1=LT*5;
const pf=m=>{const v=Math.round((m-1)*1000)/10;return (v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1).replace('.',',')+' %';};
function loAct(a,id){const j=S().j;
  if(a==='czlob'){if(LO.ph==='run')return;LO.bet=+id;}
  else if(a==='czlostart'){if(LO.ph==='run')return;const b=Math.floor(LO.bet);if(b<1||b>1000)return GB.toast('Einsatz 1 bis 1.000 Jetons.');if(b>j)return GB.toast('Nicht genug Jetons.');
    J(-b);LO.cr=Math.max(1,Math.floor(.97/(1-rf())*100)/100);LO.ph='run';LO.t0=performance.now();LO.cash=0;LO.m=0;LO.pts=[];LO.b=b;GB.renderMain();later(loTick,33);return;}
  else if(a==='czlocash'){loCash();return;}
  GB.renderMain();}
const loLive=()=>LO.ph==='run'&&performance.now()-LO.t0>=PH1;
function loCash(){if(!loLive()||LO.cash)return;LO.cash=LO.m;J(Math.floor(LO.b*LO.m));loPaint();}
function loTick(){if(LO.ph!=='run')return;const t=performance.now()-LO.t0;
  if(t<PH1){LO.m=t/PH1;loPaint();later(loTick,33);return;}
  const tt=t-PH1,m=Math.exp(K*tt);
  if(m>=LO.cr){LO.m=LO.cr;LO.ph='out';const w=LO.cash?Math.floor(LO.b*LO.cash):0;stat('lo',LO.b,w);LO.hist.unshift(LO.cr);LO.hist=LO.hist.slice(0,10);LO.mine.unshift({b:LO.b,cr:LO.cr,c:LO.cash,w});LO.mine=LO.mine.slice(0,6);GB.renderMain();return;}
  LO.m=m;LO.pts.push([tt,m]);if(LO.auto>1&&!LO.cash&&m>=LO.auto)loCash();loPaint();later(loTick,33);}
function loPath(){const pts=LO.pts;if(!pts.length)return '40,300';const tm=Math.max(6000,pts[pts.length-1][0]),mm=Math.max(2,LO.m);return '40,300 '+pts.map(([t,m])=>(40+t/tm*940).toFixed(1)+','+(300-(m-1)/(mm-1)*260).toFixed(1)).join(' ');}
function loOn(){if(LO.ph!=='run')return 0;const t=performance.now()-LO.t0;return t>=PH1?5:Math.min(5,Math.floor(t/LT)+1);}
function loPaint(){const e=document.getElementById('lom');if(!e)return;const live=loLive();
  e.textContent=pf(LO.m);e.style.color=live?'#f0d07a':'#ff8a7a';
  const su=document.getElementById('los');if(su)su.textContent=live?(LO.cash?'Ausgestiegen bei '+pf(LO.cash)+' · '+nf(Math.floor(LO.b*LO.cash))+' Jetons gesichert':'Alle Lichter an! Ab jetzt können sie jederzeit ausgehen · '+xf(LO.m)):'Die Ampel geht an … du bist noch im Minus';
  const on=loOn();document.querySelectorAll('#lol .klt').forEach((l,i)=>l.classList.toggle('on',Math.floor(i/2)<on));
  const pl=document.getElementById('lop');if(pl){const d=loPath(),lp=d.split(' ').pop().split(',');pl.setAttribute('points',d);document.getElementById('lof').setAttribute('points',d+' '+lp[0]+',300');const c=document.getElementById('loc');c.setAttribute('cx',lp[0]);c.setAttribute('cy',lp[1]);}
  const b=document.getElementById('lobtn');if(b){b.textContent=!live?'Ampel geht an …':LO.cash?'Ausgestiegen · '+nf(Math.floor(LO.b*LO.cash))+' J':'Aussteigen · '+nf(Math.floor(LO.b*LO.m))+' Jetons';b.classList.toggle('off',!live||!!LO.cash);}}
function vLO(){const run=LO.ph==='run',out=LO.ph==='out',live=loLive();
  let h=`<div class="kab" style="left:390px;top:20px;width:1140px;height:960px;border-radius:22px;border:1.5px solid #c9a24a88;background:radial-gradient(ellipse at 50% 30%,#2a1310,#0b0605 70%);box-shadow:0 30px 70px #000c"></div>`;
  h+=ab(960,50,lights(loOn(),1),'translateX(-50%)');
  if(out)h+=ab(960,262,`<div class="kpal" style="font-size:40px;letter-spacing:10px;color:#ff6a5a">LIGHTS OUT</div>`);
  h+=ab(960,385,`<div id="lom" class="ksa" style="font-size:170px;font-weight:800;line-height:1;color:${out?'#ff4a3d':run&&!live?'#ff8a7a':run?'#f0d07a':'#8f7f5a'};text-shadow:0 0 60px ${out?'#ff2a1a55':'#e6c87955'}">${out?pf(LO.cr):run?pf(LO.m):'0,0 %'}</div>`);
  h+=ab(960,500,`<div id="los" class="ksub" style="font-size:22px;letter-spacing:2px;color:${out?'#ff8a7a':'#b9a77a'}">${out?(LO.cash?'Rechtzeitig ausgestiegen bei '+pf(LO.cash)+': +'+nf(Math.floor(LO.b*LO.cash)-LO.b)+' Jetons':'Die Lichter sind bei '+pf(LO.cr)+' ausgegangen. Zu spät, der Einsatz ist weg.'):run?(live?'Alle Lichter an! Ab jetzt können sie jederzeit ausgehen':'Die Ampel geht an … du bist noch im Minus'):'Setz deinen Einsatz und starte die Ampel'}</div>`);
  const d=loPath(),lp=d.split(' ').pop().split(',');
  h+=`<svg class="kab" style="left:440px;top:540px" width="1040" height="310"><defs><linearGradient id="logf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6c879" stop-opacity=".35"/><stop offset="1" stop-color="#e6c879" stop-opacity="0"/></linearGradient></defs>${[0,1,2,3].map(i=>`<line x1="40" x2="1000" y1="${40+i*86.6}" y2="${40+i*86.6}" stroke="#ffffff14"/>`).join('')}<text x="1000" y="294" text-anchor="end" font-size="16" fill="#8f7f5a" font-family="var(--f-display)">0,0 %</text><polygon id="lof" points="${d} ${lp[0]},300" fill="url(#logf)"/><polyline id="lop" points="${d}" fill="none" stroke="${out?'#ff4a3d':'#f0d07a'}" stroke-width="5" stroke-linecap="round"/><circle id="loc" cx="${lp[0]}" cy="${lp[1]}" r="11" fill="#fff6dc" stroke="#e6c879" stroke-width="4"/></svg>`;
  h+=ab(960,915,run?`<div id="lobtn" class="kbtn g ${!live||LO.cash?'off':''}" data-a="czlocash" style="font-size:34px;padding:18px 70px;letter-spacing:3px">${live?'Aussteigen':'Ampel geht an …'}</div>`:`<div class="kbtn g" data-a="czlostart" style="font-size:34px;padding:18px 70px;letter-spacing:3px">Ampel starten · ${nf(LO.bet)} J</div>`);
  h+=`<div class="kab kpanel" style="left:20px;top:20px;width:350px;padding:24px"><span class="klb">Dein Einsatz</span><input id="lobet" class="kin" type="number" min="1" max="1000" value="${LO.bet}" ${run?'disabled':''} style="margin:8px 0 14px"><div style="margin-bottom:22px">${chipSel([5,25,100,500],LO.bet,'czlob',54)}</div>
  <span class="klb">Auto-Ausstieg bei + %</span><input id="loauto" class="kin" type="number" min="1" placeholder="aus" value="${LO.auto?Math.round((LO.auto-1)*100):''}" style="margin:8px 0 22px"><span class="klb">Lichter aus bei</span><div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:10px">${LO.hist.map(v=>`<span class="kbt" style="background:${v<1.5?'#5a1515':v<3?'#2a2016':'#1f5a35'}">${pf(v)}</span>`).join('')||'<span class="ksub">noch keine</span>'}</div></div>`;
  h+=`<div class="kab kpanel" style="right:20px;top:20px;width:350px;padding:24px"><span class="klb">So geht's</span><p class="ksub" style="line-height:1.5;margin:8px 0 18px">Die fünf Lichter gehen schnell nacheinander an, dabei läuft dein Ergebnis von −100 % auf 0,0 %. Sind alle Lichter an, steigt dein Gewinn, und die Lichter können jederzeit ausgehen. Steig vorher aus. Wer drin bleibt, verliert den Einsatz.</p><span class="klb">Deine letzten Runden</span>${LO.mine.map(r=>`<div style="display:flex;justify-content:space-between;margin-top:10px;font:700 20px var(--f-display)"><span style="color:#b9a77a">${nf(r.b)} J · aus bei ${pf(r.cr)}</span><span style="color:${r.w?'#5fd38d':'#ff6a5a'}">${r.w?'+'+nf(r.w-r.b):'−'+nf(r.b)}</span></div>`).join('')||'<p class="ksub">noch keine</p>'}</div>`;
  return stage(h,'radial-gradient(ellipse at 50% 30%,#2a1310 0%,#120807 60%,#070302 100%)');}
/* ---------- Mehrspieler (Server mischt und verteilt, fremde Karten erst beim Showdown) ---------- */
const TB={pk:'pk1',bj:'bj1'},MP={pk:null,bj:null,v:{pk:-1,bj:-1},off:0,busy:{},iv:null,claim:false,stat:{},act:false};
const mpOk=()=>!!(GB.online&&GB.online());
const mnow=()=>Date.now()+MP.off;
const secs=t=>Math.max(0,Math.ceil(((+t||0)-mnow())/1000));
const cd=t=>`<b data-dl="${+t||0}">${secs(t)}</b>`;
function mpView(){const v=V();if(v.tab!=='casino'||!GB.ME()||!S().age)return null;const c=v.cz||'lobby';return c==='pk'?'pk':c==='bj'&&BJ.mode==='mp'?'bj':null;}
function mpStat(k){const r=MP[k];if(!r||r.me<0)return;const s=r.seats[r.me];if(!s||!s.h)return;
  if(k==='pk'&&r.ph==='show'&&MP.stat.pk!==r.hn){MP.stat.pk=r.hn;stat('pk',s.inn||0,s.win||0);}
  if(k==='bj'&&r.ph==='done'&&MP.stat.bj!==r.hn){MP.stat.bj=r.hn;stat('bj',(s.hs||[]).reduce((a,h)=>a+(+h.b||0),0),s.won||0);}}
function mpSet(k,r){if(!r||r.same||r.v==null)return;if(k==='pk')pkTon(MP.pk,r);MP[k]=r;MP.v[k]=r.v;if(r.now)MP.off=r.now-Date.now();mpStat(k);}
function mpRender(){if(Date.now()-TON.zieh<1500){TON.nach=1;return;}   /* Lautstärkeregler wird gerade gezogen, gleich nachholen */
  const sl=document.getElementById('pkr'),sv=sl&&sl.value;GB.renderMain();const s2=document.getElementById('pkr');if(s2&&sv&&+sv>=+s2.min&&+sv<=+s2.max){s2.value=sv;const l=document.getElementById('pkrl');if(l)l.textContent=nf(+sv);}}
function mpTick(){document.querySelectorAll('[data-dl]').forEach(e=>{e.textContent=secs(e.dataset.dl);});}
function mpPoll(){const k=mpView();if(!k){clearInterval(MP.iv);MP.iv=null;return;}mpTick();if(TON.nach&&Date.now()-TON.zieh>1500){TON.nach=0;mpRender();}if(MP.busy[k]||!mpOk())return;MP.busy[k]=1;
  GB.rpc('cz_state',{p_table:TB[k],p_v:MP.v[k]}).then(r=>{MP.busy[k]=0;if(r&&r.now)MP.off=r.now-Date.now();if(r&&!r.same){mpSet(k,r);if(mpView()===k)mpRender();}}).catch(()=>{MP.busy[k]=0;});}
function mpStart(){if(!MP.iv)MP.iv=setInterval(mpPoll,1000);
  if(!MP.claim&&mpOk()){MP.claim=true;GB.rpc('cz_claim').then(j=>{if(+j>0){J(+j);GB.toast('<b>'+nf(+j)+' Jetons</b> vom Mehrspieler-Tisch sind zurück in deinem Bestand.');}}).catch(()=>{MP.claim=false;});}
  const k=mpView();if(k&&!MP[k])setTimeout(mpPoll,0);}
/* Aktion an den Server; refund = Jetons, die bei einem Fehler zurückgebucht werden */
function mpDo(k,fn,args,refund){if(!mpOk()){if(refund)J(refund);GB.toast('Der Mehrspieler-Tisch braucht die Verbindung zum GFL-Server. Lade die Seite bitte neu.');return Promise.resolve(null);}
  if(MP.act){if(refund)J(refund);return Promise.resolve(null);}MP.act=true;
  return GB.rpc(fn,Object.assign({p_table:TB[k]},args||{})).then(r=>{MP.act=false;if(r&&r.v!=null&&r.seats)mpSet(k,r);else{MP.v[k]=-1;MP.busy[k]=0;mpPoll();}GB.renderMain();return r;})
    .catch(e=>{MP.act=false;if(refund)J(refund);GB.toast(esc(e.message||'Fehler'));MP.v[k]=-1;MP.busy[k]=0;mpPoll();return null;});}

/* ---------- Poker-Geräusche: echte Aufnahmen (CC0, Quellen in sfx/poker/LIZENZ.txt), gebaut mit Skripte/Pokerton/bauen.py ----------
   Geladen wird erst im Poker und erst nach einer Berührung (Browser-Regel für Ton). Ein/aus merkt sich der Browser in „gfl-cz-ton“,
   die Lautstärke (0–100) in „gfl-cz-vol“. TONL = Anzahl der Varianten je Geräusch, Dateien heißen <Geräusch>-<Nummer>.mp3 */
const TONL={auf:3,zu:3,mischen:3,geben:4,legen:4,zeigen:3,setzen:4,erhoehen:4,allin:3,einsammeln:4,passen:3,klopfen:3,dran:1,pot:3,gewinn:3};
const TON={ctx:null,g:null,buf:{},lade:null,geste:0,log:[],letzt:{},zieh:0,nach:0,war:null,an:(()=>{try{return localStorage.getItem('gfl-cz-ton')!=='0';}catch(e){return true;}})(),
  vol:(()=>{try{const v=parseInt(localStorage.getItem('gfl-cz-vol'),10);return v>=0&&v<=100?v:60;}catch(e){return 60;}})()};
const tonG=()=>Math.pow(TON.vol/100,2)*1.8;   // Regler wirkt gleichmäßig fürs Ohr, 60 % = angenehm leise
function tonCtx(){if(TON.ctx)return TON.ctx;const ua=navigator.userActivation,AC=window.AudioContext||window.webkitAudioContext;
  if(!AC||!(TON.geste||(ua&&ua.hasBeenActive)))return null;try{TON.ctx=new AC();}catch(e){return null;}
  TON.g=TON.ctx.createGain();TON.g.gain.value=tonG();   /* Begrenzer: auch bei voller Lautstärke und mehreren Tönen zugleich kratzt nichts */
  const l=TON.ctx.createDynamicsCompressor();l.threshold.value=-8;l.knee.value=6;l.ratio.value=20;l.attack.value=.002;l.release.value=.12;TON.g.connect(l);l.connect(TON.ctx.destination);return TON.ctx;}
function tonLaden(){if(TON.lade||!TON.an)return;const c=tonCtx();if(!c)return;
  TON.lade=Promise.all([].concat(...Object.keys(TONL).map(k=>Array.from({length:TONL[k]},(_,i)=>k+'-'+(i+1)))).map(f=>fetch('sfx/poker/'+f+'.mp3?v=4').then(r=>r.ok?r.arrayBuffer():Promise.reject())
    .then(a=>new Promise((ok,no)=>c.decodeAudioData(a,ok,no))).then(b=>{TON.buf[f]=b;}).catch(()=>{})));}
function tonSyn(k,z){const c=TON.ctx;
  const sin=(at,f,v,d)=>{const o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*.6,at+d);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(v,at+.004);g.gain.exponentialRampToValueAtTime(.0001,at+d);o.connect(g);g.connect(TON.g);o.start(at);o.stop(at+d+.03);};
  const klick=(at,v)=>{const n=Math.floor(c.sampleRate*.03),b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,5);
    const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();f.type='lowpass';f.frequency.value=1400;g.gain.value=v;s.buffer=b;s.connect(f);f.connect(g);g.connect(TON.g);s.start(at);};
  if(k==='klopfen'){[0,.14].forEach(t=>{klick(z+t,.9);sin(z+t,150,.8,.08);});}
  else{sin(z,1046,.12,.5);sin(z+.11,1568,.1,.6);}}
/* k = Geräusch, t = Verzögerung in s, v = Lautstärke */
function ton(k,t,v){TON.log.push(k);if(TON.log.length>60)TON.log.shift();if(!TON.an)return;const c=tonCtx();if(!c)return;
  if(c.state!=='running')c.resume().catch(()=>{});const z=c.currentTime+.02+(t||0);
  if(!TONL[k])return tonSyn(k,z);
  const m=TONL[k];let i=1+Math.floor(Math.random()*m);if(m>1&&i===TON.letzt[k])i=i%m+1;TON.letzt[k]=i;const b=TON.buf[k+'-'+i];if(!b)return;   // nie zweimal dieselbe Aufnahme hintereinander
  const s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=.97+Math.random()*.06;g.gain.value=v==null?1:v;s.connect(g);g.connect(TON.g);s.start(z);}
/* Handys geben Ton erst beim Loslassen (pointerup/touchend/click) frei, nicht schon beim Antippen */
['pointerdown','pointerup','touchend','click','keydown'].forEach(e=>addEventListener(e,()=>{TON.geste=1;if(TON.ctx&&TON.ctx.state!=='running')TON.ctx.resume().catch(()=>{});
  try{if(mpView()==='pk')tonLaden();}catch(x){}},{passive:true,capture:true}));
/* Geräusche aus dem Unterschied zwischen altem (a) und neuem (r) Tischstand */
function pkTon(a,r){if(!a||!r||!r.seats||!a.seats||mpView()!=='pk')return;
  if(r.hn!==a.hn){if(r.ph!=='hand')return;const n=r.seats.filter(p=>p&&p.h).length;ton('mischen',0,.5);
    for(let i=0;i<Math.min(n*2,12);i++)ton('geben',1.1+i*.1,.7);ton('setzen',1.3+n*.2,.8);return;}
  const ab0=(a.board||[]).length,nb=(r.board||[]).length;
  /* Das letzte Check einer Setzrunde sieht man nur daran, dass die nächste Runde kommt und der Spieler nichts nachgelegt hat */
  if(a.ph==='hand'&&a.cur>=0&&(nb>ab0||r.ph==='show')){const p=r.seats[a.cur],q=a.seats[a.cur];
    if(p&&q&&p.n===q.n&&!p.fold&&!p.allin&&(+p.inn||0)===(+q.inn||0))ton('klopfen');}
  if(nb>ab0){if(a.seats.some(p=>p&&+p.bet>0))ton('einsammeln',.2,.6);for(let i=ab0;i<nb;i++)ton('legen',.45+(i-ab0)*.15,.9);}
  r.seats.forEach((p,i)=>{const q=a.seats[i];if(!p||!q||p.n!==q.n)return;
    if(p.fold&&!q.fold){if(!p.left)ton('passen',0,.8);return;}
    const mehr=(+p.inn||0)>(+q.inn||0)||(+p.bet||0)>(+q.bet||0);
    if(p.allin&&!q.allin)ton('allin');else if(mehr)ton(/erh/.test(p.last||'')?'erhoehen':'setzen',0,.9);
    else if(p.last!==q.last&&/checkt/.test(p.last||''))ton('klopfen');});
  if(r.ph==='show'&&a.ph!=='show'){const sd=r.show&&Object.keys(r.show).length;if(sd)ton('zeigen',0,.8);if(r.seats.some(p=>p&&+p.win>0)){const ich=r.me>=0&&r.seats[r.me]&&+r.seats[r.me].win>0,t=sd?.8:.2;ton(ich?'gewinn':'pot',t,.9);}}
  if(r.ph==='hand'&&r.me>=0&&r.cur===r.me&&!(a.ph==='hand'&&a.cur===a.me))ton('dran',.3,.6);}
const TONI={an:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  aus:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>'};
const tonBtn=()=>`<div class="kton${TON.an?'':' aus'}"><button data-a="czton" aria-pressed="${TON.an}" title="Poker-Geräusche ${TON.an?'ausschalten':'einschalten'}">${TON.an?TONI.an:TONI.aus}<span>${TON.an?'Ton an':'Ton aus'}</span></button><input id="czvol" type="range" min="0" max="100" step="5" value="${TON.vol}" aria-label="Lautstärke" title="Lautstärke"${TON.an?'':' disabled'}></div>`;
/* Nach jedem Neuzeichnen: Regler anschließen, Geräusch beim Öffnen und Verlassen des Poker-Bereichs */
function tonNach(){const v=mpView()==='pk'?'pk':'';if(TON.war!==null&&TON.war!==v){if(v){tonLaden();if(TON.lade)TON.lade.then(()=>{if(mpView()==='pk')ton('auf',.05,.9);});}else ton('zu',0,.8);}TON.war=v;
  const l=document.getElementById('czvol');if(!l)return;
  l.oninput=()=>{TON.zieh=Date.now();TON.vol=+l.value;try{localStorage.setItem('gfl-cz-vol',TON.vol);}catch(e){}if(TON.g)TON.g.gain.value=tonG();};
  l.onchange=()=>{tonLaden();ton('setzen');};}

/* ---------- Poker (Texas Hold'em nur mit echten Spielern, Warteliste) ---------- */
const PK={buy:1000,old:false};
const CAT=['Höchste Karte','Ein Paar','Zwei Paare','Drilling','Straße','Flush','Full House','Vierling','Straight Flush'],B5=759375;
const PCOL=['#00a19c','#b5651d','#8e44ad','#2e86c1','#c0392b','#16a085'];
function ev5(c){const r=c.map(rv).sort((a,b)=>b-a),fl=c.every(x=>x.slice(-1)===c[0].slice(-1)),cnt={};r.forEach(x=>cnt[x]=(cnt[x]||0)+1);
  const g=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]||b-a),u=[...new Set(r)];let st=0;
  if(u.length===5){if(u[0]-u[4]===4)st=u[0];else if(u.join()==='14,5,4,3,2')st=5;}
  let cat,tb;if(st&&fl){cat=8;tb=[st];}else if(cnt[g[0]]===4){cat=7;tb=g;}else if(cnt[g[0]]===3&&cnt[g[1]]===2){cat=6;tb=g;}else if(fl){cat=5;tb=r;}else if(st){cat=4;tb=[st];}else if(cnt[g[0]]===3){cat=3;tb=g;}else if(cnt[g[0]]===2&&cnt[g[1]]===2){cat=2;tb=g;}else if(cnt[g[0]]===2){cat=1;tb=g;}else{cat=0;tb=r;}
  let s=cat;for(let i=0;i<5;i++)s=s*15+(tb[i]||0);return s;}
function best(c){if(c.length<5)return 0;let b=0;const n=c.length;for(let m=0;m<(1<<n);m++){let k=0;for(let i=0;i<n;i++)if(m>>i&1)k++;if(k!==5)continue;const f=[];for(let i=0;i<n;i++)if(m>>i&1)f.push(c[i]);b=Math.max(b,ev5(f));}return b;}
function pkAct(a,id){const r=MP.pk;
  if(a==='czpkbuy'){PK.buy=+id;GB.renderMain();return;}
  if(a==='czpksit'){const n=PK.buy;if(n>S().j)return GB.toast('Nicht genug Jetons für '+nf(n)+'. Hol dir welche an der Kasse.');J(-n);mpDo('pk','cz_join',{p_buy:n},n);return;}
  if(a==='czpkleave'){mpDo('pk','cz_leave').then(x=>{if(x&&+x.back){J(+x.back);GB.toast('<b>'+nf(+x.back)+' Jetons</b> zurück in deinem Bestand.');}});return;}
  if(a==='czpkstart'){mpDo('pk','cz_act',{p_act:'start'});return;}
  if(a==='czpkrebuy'){const n=PK.buy;if(n>S().j)return GB.toast('Nicht genug Jetons.');J(-n);mpDo('pk','cz_act',{p_act:'rebuy',p_amt:n},n);return;}
  if(!r||r.ph!=='hand'||r.me<0||r.cur!==r.me)return;const m=r.seats[r.me];
  if(a==='czpkf')mpDo('pk','cz_act',{p_act:'fold'});else if(a==='czpkc')mpDo('pk','cz_act',{p_act:'call'});
  else if(a==='czpkr'){let to=id==='inp'?+((document.getElementById('pkr')||{}).value||0):+id;to=Math.min(Math.max(to,r.cb+r.minR),m.bet+m.st);mpDo('pk','cz_act',{p_act:'raise',p_amt:to});}}
function pkJoinPanel(r){const n=r?r.seats.filter(Boolean).length:0,full=n>=6,q=r?(r.q||[]).length:0;
  if(r&&r.qp)return `<div class="ksa" style="font-size:24px;font-weight:700;color:#f3e6bf">Du bist Platz ${r.qp} auf der Warteliste</div><p class="ksub" style="margin:8px 0 14px">Sobald ein Platz frei wird, setzt du dich automatisch mit deinen Jetons an den Tisch.</p>${btn('Warteliste verlassen','czpkleave')}`;
  return `<div class="ksa" style="font-size:24px;font-weight:700;color:#f3e6bf">${full?'Tisch voll · Warteliste':'Platz nehmen'}</div><p class="ksub" style="margin:6px 0 14px">Nur echte Spieler aus der GFL, kein Computer. ${n} von 6 Plätzen besetzt${q?' · '+q+' auf der Warteliste':''}. Ab zwei Spielern geht es los.</p><div style="display:flex;gap:10px;margin-bottom:14px">${[400,1000,2000].map(v=>btn(nf(v)+' J','czpkbuy',v,PK.buy===v?'g':'s')).join('')}</div>${btn((full?'Auf die Warteliste mit ':'Hinsetzen mit ')+nf(PK.buy)+' J','czpksit',null,'g')}`;}
function vPK(){mpStart();tonLaden();const cx=960,cy=480,r=MP.pk;let h=`<div class="krail" style="left:${cx-760}px;top:${cy-380}px;width:1520px;height:760px;border-radius:50%"><div class="kfelt" style="left:36px;top:36px;width:1448px;height:688px;border-radius:50%"></div></div>`;
  h+=ab(cx,cy+165,`<div class="kpal" style="font-size:25px;letter-spacing:9px;color:#e3c26f99;white-space:nowrap">TEXAS HOLD'EM · BLINDS 10/20 · NUR ECHTE SPIELER</div>`);
  if(!mpOk())return tonBtn()+stage(h+ab(cx,cy,`<div class="kpanel" style="padding:30px 40px;text-align:center;max-width:760px"><div class="kpal" style="font-size:34px;color:#e6c879">Keine Verbindung</div><p class="ksub" style="margin-top:10px">Poker läuft nur am Mehrspieler-Tisch auf dem GFL-Server. Lade die Seite neu oder melde dich erneut an.</p></div>`));
  if(!r)return tonBtn()+stage(h+ab(cx,cy,'<div class="ksub" style="font-size:26px">Verbinde mit dem Tisch …</div>'));
  const mi=r.me,base=mi>=0?mi:0,show=r.ph!=='hand',board=r.board||[],sd=r.show||{};
  if(r.ph!=='wait'||r.pot)h+=ab(cx,cy-120,`<div style="display:flex;align-items:flex-end;gap:12px">${stack(r.pot||0,44)}<div style="margin-left:6px"><span class="klb">Pot</span><div class="ksa" style="font-size:34px;font-weight:800;color:#f3e6bf;line-height:1">${nf(r.pot||0)} J</div></div></div>`);
  h+=ab(cx,cy+25,`<div style="display:flex;gap:14px">${[0,1,2,3,4].map(i=>board[i]?card(board[i],100,0,i>=(SEEN.pkb||0)?'nw':'',(i-(SEEN.pkb||0))*.15):'<div class="kslot" style="--w:100px"></div>').join('')}</div>`);SEEN.pkb=board.length;
  const n=r.seats.filter(Boolean).length,logT=r.ph==='wait'?(n<2?'Warte auf Mitspieler · ab zwei Spielern geht es los':'Die Hand startet in '+cd(r.nx)+' s'):esc(r.log||'');
  h+=ab(cx,cy+108,`<div class="kpal" style="font-size:22px;font-style:italic;color:#f3e6bf;white-space:nowrap;max-width:1100px;overflow:hidden;text-overflow:ellipsis">${logT}</div>`);
  [90,150,210,270,330,30].forEach((ang0,k)=>{const i=(k+base)%6,p=r.seats[i],ang=ang0,rr=ang*Math.PI/180,x=cx+830*Math.cos(rr),y=cy+430*Math.sin(rr),g=f=>[cx+(x-cx)*f,cy+(y-cy)*f];
    if(!p){h+=ab(x,y,'<div class="kpl free">Platz frei</div>');return;}
    const me=i===mi,turn=r.ph==='hand'&&r.cur===i;
    const sub=p.left?'steht auf':!p.h&&r.ph!=='wait'?'wartet auf die nächste Hand':p.fold?'Passt':p.allin&&!show?'All-in':turn?(me?'Du bist dran · '+cd(r.dl)+' s':'Denkt nach … '+cd(r.dl)+' s'):p.win?'+'+nf(p.win)+' J':nf(p.st)+' J'+(p.last?' · '+esc(p.last):'');
    h+=ab(x,y,plq(p.n,PCOL[i],sub,(turn?'cur ':'')+(p.fold||p.left?'dim':'')));
    if(!me&&p.h&&!p.fold&&r.ph!=='wait'){const[q1,q2]=g(.66),cs=sd[i]||['??','??'];h+=ab(q1,q2,hand(cs,60,0,sd[i]?'pks'+i+'_'+r.hn:null),`translate(-50%,-50%) rotate(${ang-90}deg)`);
      if(r.best&&r.best[i]){const[b1,b2]=g(.5);h+=ab(b1,b2,`<span class="kvb">${esc(r.best[i])}</span>`);}}
    if(p.bet&&r.ph==='hand'){const[q1,q2]=g(.45);h+=ab(q1,q2,`<div style="display:flex;align-items:center;gap:8px">${stack(p.bet,34)}<span class="kbt">${nf(p.bet)}</span></div>`);}
    if(i===r.btn&&r.ph!=='wait'){const[q1,q2]=g(.56);h+=ab(q1+70,q2,'<div class="kdbtn">D</div>');}});
  const m=mi>=0?r.seats[mi]:null,mine=m&&m.h&&r.ph!=='wait'?(r.mine||[]):[];
  if(mine.length)h+=ab(cx,cy+300,hand(mine,118,6,'pkme'+r.hn),'translate(-50%,-50%)',m.fold?'opacity:.4':'');
  if(mine.length&&board.length&&!m.fold)h+=ab(cx-150,cy+300,`<span class="kvb">${CAT[Math.floor(best(mine.concat(board))/B5)]}</span>`,'translate(-100%,-50%)');
  let panel;
  if(!m)panel=pkJoinPanel(r);
  else if(r.ph==='wait')panel=`<div class="ksa" style="font-size:22px;font-weight:700;color:#f3e6bf;margin-bottom:12px">${n<2?'Warte auf Mitspieler …':'Start in '+cd(r.nx)+' s'}</div><div style="display:flex;gap:12px">${n>=2?btn('Jetzt starten','czpkstart',null,'g'):''}${btn('Aufstehen','czpkleave')}</div>`;
  else if(r.ph==='hand'&&r.cur===mi){const call=r.cb-m.bet,mn=Math.min(r.cb+r.minR,m.bet+m.st),mx=m.bet+m.st,half=Math.min(mx,Math.max(mn,r.cb+Math.round(r.pot/2))),pot=Math.min(mx,Math.max(mn,r.cb+r.pot));
    panel=`<div style="display:flex;justify-content:space-between;align-items:center"><div class="ksa" style="font-size:22px;font-weight:700;color:#f3e6bf">Erhöhen auf <span id="pkrl">${nf(mn)}</span> J</div><div style="display:flex;gap:8px">${btn('½ Pot','czpkr',half,'s')}${btn('Pot','czpkr',pot,'s')}${btn('All-in','czpkr',mx,'s')}</div></div><input id="pkr" type="range" min="${mn}" max="${mx}" step="10" value="${mn}" style="width:100%;margin:14px 0;accent-color:#e6c879"><div style="display:flex;gap:12px">${btn('Passen','czpkf',null,'')}${btn(call?'Mitgehen '+nf(Math.min(call,m.st)):'Checken','czpkc',null,'')}${btn('Erhöhen','czpkr','inp','g')}</div><div class="ksub" style="margin-top:10px">Noch ${cd(r.dl)} s, sonst wird automatisch gecheckt oder gepasst.</div>`;}
  else if(r.ph==='show')panel=`<div class="ksa" style="font-size:22px;font-weight:700;color:#f3e6bf;margin-bottom:12px">${m.st>0?'Hand vorbei · du hast '+nf(m.st)+' J am Tisch':'Keine Jetons mehr am Tisch'}</div><div class="ksub" style="margin-bottom:12px">Nächste Hand in ${cd(r.nx)} s</div><div style="display:flex;gap:12px">${m.st<=0||m.st<1000?btn('Nachkaufen '+nf(PK.buy)+' J','czpkrebuy',null,m.st<=0?'g':''):''}${btn('Aufstehen','czpkleave')}</div>`;
  else panel=`<div class="ksub" style="font-size:20px;margin-bottom:12px">${m.h?'Warte auf die anderen …':'Du steigst in der nächsten Hand ein.'}</div>${btn(m.h&&!m.fold?'Aufstehen (passt)':'Aufstehen','czpkleave')}`;
  h+=`<div class="kab kpanel" style="right:24px;bottom:20px;width:560px;padding:18px 20px">${panel}</div>`;
  h+=ab(30,960,`<div class="kpanel" style="padding:12px 18px"><span class="klb">${m?'Am Tisch':'Zuschauer'}</span><div class="ksa" style="font-size:30px;font-weight:800;color:#f3e6bf">${m?nf(m.st)+' J':nf(S().j)+' J im Bestand'}</div></div>`,'translate(0,-100%)');
  return tonBtn()+stage(h);}
/* ---------- Hover-Animationen der Tabs ---------- */
const HEL='<svg viewBox="0 0 24 20" fill="currentColor"><path d="M2 13C2 6 7 2 13 2c6 0 9 4 9 8v3c0 1.5-1 2-2 2H4c-1 0-2-.6-2-2z"/><path d="M11 7h10c.8 0 1 .6 1 1.4V10H12.5C11 10 10.5 8.5 11 7z" fill="#111"/><path d="M3 12h9" stroke="#fff" stroke-width="1.2" opacity=".6"/></svg>';
function fxOf(t){const ic=n=>window.ico?ico(n):'';
  return {acc:['#00d2be',`<span class="fx-car">${CAR}</span>`],hub:['#ffd34d',`<span class="fx-pop">${ic('trophy')}</span><span class="fx-spark" style="left:18%;top:20%"></span><span class="fx-spark" style="left:55%;top:12%;animation-delay:.3s"></span><span class="fx-spark" style="left:80%;top:55%;animation-delay:.6s"></span>`],
  mkt:['#3ddc84','<span class="fx-bars"><i></i><i></i><i></i><i></i><i></i><i></i></span>'],drv:['#ff5a4e',`<span class="fx-pop">${HEL}</span>`],rank:['#ffb400',`<span class="fx-drop">${ic('crown')}</span>`],
  home:['#6cb6ff',`<span class="fx-pop">${ic('house')}</span>`],vault:['#f0c14b','<span class="fx-coin">€</span>'],shop:['#ff7ab6',`<span class="fx-swing">${ic('shopping-bag')}</span>`],
  casino:['#ffd36b','<span class="fx-shine"></span><span class="fx-die" style="--x:46px;--r:380deg"><i style="left:3px;top:3px"></i><i style="left:7.2px;top:7.2px"></i><i style="right:3px;bottom:3px"></i></span><span class="fx-die d2" style="--x:24px;--r:-290deg"><i style="left:3px;top:3px"></i><i style="right:3px;top:3px"></i><i style="left:3px;bottom:3px"></i><i style="right:3px;bottom:3px"></i></span>']}[t];}
function navFx(){document.querySelectorAll('#pnav button').forEach(b=>{if(b.querySelector('.pfx'))return;const f=fxOf(b.dataset.tab);if(!f)return;b.style.setProperty('--hc',f[0]);b.insertAdjacentHTML('beforeend','<span class="pfx" aria-hidden="true">'+f[1]+'</span>');});
  if(!document.getElementById('czbg')){const d=document.createElement('div');d.id='czbg';document.body.prepend(d);}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',navFx);else navFx();
})();
