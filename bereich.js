/* GFL „Mein Bereich“: Konto, Gehalt, Börse, Trophäenschrank, Häuser, Garage, Tresor, Shop.
   Spielstand auf dem GFL-Server (Supabase, Frankfurt) + Kopie im Browser (localStorage „gfl-bereich:<Name>“).
   Daten live aus daten.json + marktwerte.json, Punkte-Logik aus bereich-liga.js (Kopie aus index.html). Nur Spielgeld. */
(function(){
'use strict';
var RATE=25000, RABATT=.10, TICK=150*1000, GTICK=30*1000, IMG='bereich-img/';
var SP={mcl:['Mastercard','MA',1.15,1],rbr:['Oracle','ORCL',1.3,1],mer:['Petronas','PTRN',.95,.9],fer:['Ferrari','RACE',2.2,1],wil:['Atlassian','TEAM',1.4,1.3],
  rb:['Visa','V',1.6,.9],haa:['MoneyGram','MGI',.55,1.5],ast:['Aramco','ARMC',.7,.8],alp:['BWT','BWT',.5,1.2],sau:['Kick','KICK',.35,1.8]};
var HOUSES=[{id:'efh',n:'Einfamilienhaus am Stadtrand',p:450000,rows:2,cols:6,gar:2,d:'Ruhige Straße, Garten und eine Doppelgarage.'},
  {id:'bung',n:'Bungalow am See',p:950000,rows:3,cols:5,gar:2,d:'Flachdach, große Fenster und ein eigener Steg.'},
  {id:'stv',n:'Stadtvilla Düsseldorf',p:2200000,rows:3,cols:5,gar:3,d:'Klassische Villa mit Kiesauffahrt mitten in der Stadt.'},
  {id:'teg',n:'Villa am Tegernsee',p:4500000,rows:3,cols:6,gar:3,d:'Alpenblick, Kamin und eine Garage für drei Autos.'},
  {id:'cot',n:'Villa an der Côte d’Azur',p:9000000,rows:4,cols:6,gar:5,d:'Am Hang über dem Meer, Pool und Palmen, nah an Monaco.'},
  {id:'dub',n:'Strandvilla Palm Jumeirah',p:15000000,rows:4,cols:6,gar:6,d:'Infinity-Pool, Meerblick und eine Garage für sechs Autos.'},
  {id:'bev',n:'Anwesen in Beverly Hills',p:28000000,rows:5,cols:6,gar:10,d:'Lange Auffahrt, riesiger Pool und Platz für zehn Autos.'},
  {id:'insel',n:'Privatinsel auf den Malediven',p:45000000,rows:5,cols:8,gar:4,d:'Eigene Insel mit Villa, Lagune und Hubschrauberlandeplatz.'}];
var BASE={rows:2,cols:5,gar:1};
var CARS=[{id:'trabi',n:'Trabant 601',p:9000},{id:'golf',n:'VW Golf GTI',p:45000},{id:'supra',n:'Toyota GR Supra',p:65000},{id:'rs3',n:'Audi RS 3',p:68000},
  {id:'a45',n:'Mercedes-AMG A 45 S',p:72000},{id:'m2',n:'BMW M2',p:76000},{id:'m4',n:'BMW M4 Competition',p:102000},{id:'c63',n:'Mercedes-AMG C 63 S',p:115000},
  {id:'rs6',n:'Audi RS 6 Avant',p:135000},{id:'m5',n:'BMW M5',p:145000},{id:'gt4',n:'Porsche 718 Cayman GT4 RS',p:160000},{id:'tay',n:'Porsche Taycan Turbo S',p:195000},
  {id:'g63',n:'Mercedes-AMG G 63',p:200000},{id:'r8',n:'Audi R8 V10 Performance',p:215000},{id:'gtr',n:'Nissan GT-R Nismo',p:225000},{id:'911t',n:'Porsche 911 Turbo S',p:265000},
  {id:'911',n:'Porsche 911 GT3 RS',p:290000},{id:'296',n:'Ferrari 296 GTB',p:300000},{id:'mcl',n:'McLaren 750S',p:330000},{id:'sto',n:'Lamborghini Huracán STO',p:340000},
  {id:'amg',n:'Mercedes-AMG GT Black Series',p:400000},{id:'fer',n:'Ferrari SF90 Stradale',p:520000},{id:'lam',n:'Lamborghini Revuelto',p:600000},
  {id:'cgt',n:'Porsche Carrera GT',p:1300000},{id:'300sl',n:'Mercedes-Benz 300 SL Flügeltürer',p:1500000},{id:'p1',n:'McLaren P1',p:1600000},{id:'918',n:'Porsche 918 Spyder',p:1900000},
  {id:'f40',n:'Ferrari F40',p:2800000},{id:'amgone',n:'Mercedes-AMG ONE',p:2900000},{id:'huayra',n:'Pagani Huayra',p:3000000},{id:'f40lw',n:'Ferrari F40 Liberty Walk',p:3200000},
  {id:'valk',n:'Aston Martin Valkyrie',p:3300000},{id:'jesko',n:'Koenigsegg Jesko Absolut',p:3400000},{id:'laf',n:'Ferrari LaFerrari',p:3500000},{id:'bug',n:'Bugatti Chiron Super Sport',p:3800000}];
/* Team-Anteile (unabhängig von den Sponsor-Aktien): Kurs folgt den GFL-Konstrukteurspunkten */
var TI={mer:['Mercedes','MER'],fer:['Ferrari','FER'],mcl:['McLaren','MCL'],rbr:['Red Bull Racing','RBR'],rb:['Racing Bulls','RB'],
  wil:['Williams','WIL'],haa:['Haas','HAAS'],ast:['Aston Martin','AMR'],alp:['Alpine','ALP'],sau:['Kick Sauber','SAU']};
/* alte Kürzel der Team-Anteile (bis 01.12.2026, 21:40) -> neue, damit gekaufte Anteile erhalten bleiben */
var OLDTK={SILB:'MER',ROSS:'FER',PAPA:'MCL',BULL:'RBR',FAEN:'RB',GROV:'WIL',KANN:'HAAS',GREN:'AMR',ENST:'ALP',HINW:'SAU'};
var WATCHES=[{id:'tag',n:'TAG Heuer Monaco',p:7500},{id:'omg',n:'Omega Speedmaster',p:8000},{id:'sub',n:'Rolex Submariner',p:12000},{id:'day',n:'Rolex Daytona Gold',p:45000},
  {id:'nau',n:'Patek Philippe Nautilus',p:120000},{id:'rm',n:'Richard Mille RM 011',p:250000}];
/* Pokal/Medaille je Grand Prix: Strecke zuerst (Imola/Monza heißen beide mal "Italien"), dann Name */
var TROMAP=[['Imola','imo'],['Monza','mon'],['Australien','aus'],['Albert Park','aus'],['Spanien','esp'],['Kanada','can'],['sterreich','aut'],['Belgien','bel'],['Niederlande','ned'],['Zandvoort','ned'],['Emilia','imo'],['Abu Dhabi','abu'],['Brasilien','bra'],['Paulo','bra'],['China','chn'],['Shanghai','chn'],['Japan','jpn'],['Suzuka','jpn'],['Bahrain','bhr'],['Saudi','ksa'],['Jeddah','ksa'],['Miami','mia'],['Monaco','mco'],['britannien','gbr'],['Silverstone','gbr'],['Ungarn','hun'],['Hungaroring','hun'],['Aserbaidschan','aze'],['Baku','aze'],['Singapur','sgp'],['Marina Bay','sgp'],['Las Vegas','lvg'],['USA','usa'],['Americas','usa'],['Mexiko','mex'],['Katar','qat'],['Lusail','qat']];
function troKey(r){var s=(r.track||'')+' | '+(r.name||''),k='bel';TROMAP.some(function(m){if(s.indexOf(m[0])>=0){k=m[1];return true;}return false;});return k;}
var ACCS=[['glas','Glas'],['eiche','Eiche'],['carbon','Carbon'],['gold','Gold']];

/* Weltmarkt (02.12.2026): echte Unternehmen, Kurse SIMULIERT (nicht die echten Börsenkurse), nur Spielgeld.
   [Kürzel, Name, Branche, Grundkurs €, Schwankung, Farbe] */
var GEN=[['NVDA','Nvidia','Chips & KI',64,1.8,'#76B900'],['AMD','AMD','Chips',38,1.7,'#ED1C24'],['AAPL','Apple','Technik',92,1.0,'#A2AAAD'],['MSFT','Microsoft','Software',140,0.9,'#00A4EF'],
  ['GOOG','Alphabet','Internet',76,1.1,'#4285F4'],['AMZN','Amazon','Handel & Cloud',58,1.2,'#FF9900'],['META','Meta','Soziale Netzwerke',110,1.4,'#0866FF'],['TSLA','Tesla','Elektroautos',47,2.2,'#CC0000'],
  ['INTC','Intel','Chips',12,1.5,'#0071C5'],['ASML','ASML','Chip-Maschinen',210,1.3,'#10069F'],['SAP','SAP','Software',88,0.9,'#0FAAFF'],['SONY','Sony','Unterhaltung',22,1.1,'#5865F2'],
  ['SIE','Siemens','Industrie',72,0.9,'#009999'],['ALV','Allianz','Versicherung',118,0.7,'#003781'],['BAS','BASF','Chemie',26,1.0,'#21A0D2'],['BAY','Bayer','Pharma',18,1.4,'#10384F'],
  ['DTE','Deutsche Telekom','Telekommunikation',15,0.6,'#E20074'],['VOW','Volkswagen','Autos',54,1.2,'#1E3C78'],['BMW','BMW','Autos',48,1.0,'#1C69D4'],['MBG','Mercedes-Benz Group','Autos',41,1.0,'#9AA0A6'],
  ['DHL','DHL Group','Logistik',21,0.9,'#FFCC00'],['ADS','Adidas','Sportartikel',66,1.3,'#BBBBBB'],['DBK','Deutsche Bank','Bank',9,1.5,'#0018A8'],['KO','Coca-Cola','Getränke',33,0.5,'#F40009'],
  ['MCD','McDonald\u2019s','Gastronomie',95,0.6,'#FFC72C'],['NKE','Nike','Sportartikel',44,1.2,'#EEEEEE'],['DIS','Disney','Unterhaltung',37,1.1,'#113CCF'],['NFLX','Netflix','Streaming',160,1.6,'#E50914'],
  ['SHEL','Shell','Energie',19,0.9,'#FBCE07'],['NESN','Nestlé','Lebensmittel',52,0.5,'#8C6E52'],
  ['QCOM','Qualcomm','Chips',60,1.4,'#3253DC'],['CRWD','CrowdStrike','Cybersicherheit',120,1.7,'#FC0000'],['MNST','Monster Energy','Getränke',24,1.0,'#95D600'],
  ['HPQ','HP','Technik',14,1.1,'#0096D6'],['IBM','IBM','IT-Dienste',85,0.8,'#1F70C1'],['UCG','UniCredit','Bank',22,1.3,'#E2001A'],['PUM','Puma','Sportartikel',22,1.5,'#BA2026'],
  ['DELL','Dell','Technik',45,1.5,'#007DB8'],['HLT','Hilton','Hotels',85,0.9,'#104C97'],['F','Ford','Autos',5,1.3,'#003478'],['XOM','ExxonMobil','Energie',40,0.8,'#ED1B2F'],
  ['XYZ','Block','Zahlungen',25,1.8,'#00D64F'],['BOSS','Hugo Boss','Mode',20,1.3,'#9A9A9A'],['KOM','Komatsu','Maschinen',12,1.0,'#183884'],['SAN','Santander','Bank',3,1.2,'#EC0000'],
  ['TM','Toyota','Autos',75,0.9,'#EB0A1E'],['CTSH','Cognizant','IT-Dienste',32,1.0,'#0033A1'],['HMC','Honda','Autos',12,1.0,'#CC0000'],['COIN','Coinbase','Krypto-Börse',110,2.2,'#0052FF'],
  ['RNO','Renault','Autos',19,1.2,'#FFCC33'],['MELI','Mercado Libre','Online-Handel',700,1.6,'#FFE600']];
/* weitere echte Sponsoren der Formel-1-Teams (Stand 2025/26, ab 03.12.2026): Ticker -> [Team, Hinweis]. Kurs wie Weltmarkt (simuliert), steht in der Börse beim Team */
var SPX={MSFT:['mer'],META:['mer','WhatsApp'],ADS:['mer'],QCOM:['mer','Snapdragon'],CRWD:['mer'],MNST:['mer'],HPQ:['fer','Titelsponsor'],SHEL:['fer'],IBM:['fer'],UCG:['fer'],PUM:['fer'],
  GOOG:['mcl','Google'],KO:['mcl'],DELL:['mcl'],HLT:['mcl'],F:['rbr','Motorenpartner ab 2026'],XOM:['rbr','Mobil 1'],XYZ:['rb','Cash App'],BOSS:['rb'],KOM:['wil'],SAN:['wil'],
  TM:['haa','Toyota Gazoo Racing'],CTSH:['ast'],HMC:['ast','Motorenpartner ab 2026'],COIN:['ast'],RNO:['alp','Eigentümer'],MELI:['alp'],VOW:['sau','Audi-Konzern, Werksteam ab 2026']};var DATA,SEA,MWD,BEW={},DRV=[],TEAMS=[],STOCKS=[],WINS=[],HIST={},EV=[],NEWS=[],D0,NDAYS,P=null,ME=null;
var V={tab:'acc',sel:'F1X',qty:1000,cat:'house',visit:null,edit:false},shown=0,slot=Math.floor(Date.now()/TICK);

/* ---------- Helfer ---------- */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function eur(v,d){d=d||0;return '€ '+(+v).toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d});}
/* Betrag je nach Größe: unter 1.000 in Euro, unter 1 Mio. in Tausend, sonst in Millionen */
function mio(v){v=+v||0;var a=Math.abs(v),f=function(x,d){return x.toLocaleString("de-DE",{maximumFractionDigits:d});};return a<999.5?f(Math.round(v),0)+" €":a<999950?f(v/1e3,1)+" Tsd. €":f(v/1e6,2)+" Mio. €";}
function pct(v){return (v>=0?'+':'−')+Math.abs(v*100).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+' %';}
function ini(n){return n.replace(/[^A-Za-z]/g,'').slice(0,2).toUpperCase()||'?';}
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function hash(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function byId(a,id){for(var i=0;i<a.length;i++)if(a[i].id===id)return a[i];return null;}
function kuerzel(id){return String(id).toUpperCase().replace(/[^A-Z0-9]/g,'')||'X';}
function T(id){return byId(TEAMS,id);}
function D(n){for(var i=0;i<DRV.length;i++)if(DRV[i].n===n)return DRV[i];return null;}
function ls(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v));}catch(e){return null;}}
function dayStr(i){var d=new Date(D0);d.setDate(d.getDate()+i);return d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'});}
function dIdx(iso){if(!iso)return -1;var d=new Date(iso+'T12:00:00');return Math.round((d-D0)/864e5);}
function toast(t){var e=document.createElement('div');e.className='toast';e.innerHTML=t;document.body.appendChild(e);setTimeout(function(){e.remove();},4100);}
function img(k){return IMG+k+'.webp';}
function sha(txt){var b=new TextEncoder().encode(txt);return crypto.subtle.digest('SHA-256',b).then(function(h){return Array.prototype.map.call(new Uint8Array(h),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');});}

/* ---------- Daten aufbauen ---------- */
/* Marktwerte-Teams = Fahrer-Teams der kommenden Saison aus dem Stewards-Büro (gleicher Eintrag, 20.12.2026) */
function mwZuteilung(D){var o={},k,z=null,zd='';var M=D.marktZuteilung||{};for(k in M)o[k]=M[k];
  (D.seasons||[]).filter(function(x){return !x.demo;}).forEach(function(x){var d=(x.races||[]).map(function(r){return r.date||'';}).filter(Boolean).sort()[0]||'9999';if(!z||d>zd){z=x;zd=d;}});
  if(z)(z.drivers||[]).forEach(function(d){if(d.team&&d.active!==false)o[d.name]=d.team;});return o;}
function build(){
  /* Aktuelle Saison = neueste Saison mit mindestens einem gefahrenen Rennen (geplante Saisons ohne Ergebnis zählen noch nicht) */
  var seasons=DATA.seasons.filter(function(x){return !x.demo;});SEA=seasons[0];seasons.forEach(function(x){if((x.races||[]).some(done))SEA=x;});var s=SEA;
  var dr={},tr={};driverRows(s).forEach(function(r){dr[r.id]=r.total;});teamRows(s).forEach(function(r){tr[r.id]=r.total;});
  var mw={};(MWD.fahrer||[]).forEach(function(f){mw[f.name]=f.wert;});
  var zu=mwZuteilung(DATA),seen={};
  s.drivers.forEach(function(d){if(d.active===false||seen[d.name])return;seen[d.name]=1;
    DRV.push({n:d.name,id:d.id,t0:d.team||'',t:zu[d.name]||d.team||'',w:mw[d.name]||0,pts:dr[d.id]||0});});
  (MWD.fahrer||[]).forEach(function(f){if(!seen[f.name]){seen[f.name]=1;DRV.push({n:f.name,id:f.id,t0:'',t:zu[f.name]||'',w:f.wert,pts:0});}});
  DRV.sort(function(a,b){return b.w-a.w||a.n.localeCompare(b.n);});
  s.teams.forEach(function(t){var sp=SP[t.id]||[t.name,kuerzel(t.id),1,1],m=byId(MWD.teams||[],t.id);
    TEAMS.push({id:t.id,name:t.name,color:farbe(t.color),sp:sp[0],tk:sp[1],base:sp[2],vol:sp[3],tp:tr[t.id]||0,min:m?m.min:0});});
  var TINV=TEAMS.map(function(t){var x=TI[t.id]||[t.name+' Racing',kuerzel(t.id)+'R'];return {id:t.id,name:t.name,color:t.color,sp:x[0],tk:x[1],team:true,vol:1};});
  var G=GEN.map(function(g){var o=SPX[g[0]];return {id:'gen-'+g[0],name:g[2],color:g[5],sp:g[1],tk:g[0],gen:true,vol:g[4],base:g[3],of:o&&T(o[0])?o[0]:'',ofn:o?o[1]||'':''};}),spon=[];
  TEAMS.forEach(function(t){spon.push(t);G.forEach(function(x){if(x.of===t.id)spon.push(x);});});
  STOCKS=[{id:'etf',name:'Ganze Liga',color:'#FFCC00',sp:'Formel 1',tk:'F1X',etf:true}].concat(TINV,spon,G.filter(function(x){return !x.of;}));
  /* Siege -> Trophäen, aus allen Saisons (Trophäen bleiben auch nach Saisonwechsel im Schrank) */
  seasons.forEach(function(s){var races=sortedRaces(s);
  races.forEach(function(r){if(!done(r))return;var w=null;r.results.forEach(function(x){if(x.p===1&&!x.s)w=x;});if(!w)return;
    var k=troKey(r);
    var d=drv(s,w.d);if(d)WINS.push({key:'t:'+s.id+':'+r.id,img:'t_'+k,l:r.name,sub:s.name+' · Sieg',n:d.name,t:w.t||d.team,date:r.date});
    r.results.forEach(function(x){if((x.p===2||x.p===3)&&!x.s){var dd=drv(s,x.d);if(dd)WINS.push({key:'m:'+s.id+':'+r.id+':'+x.p,img:'m_'+k+'_'+x.p,l:r.name,sub:'P'+x.p+' · '+(x.p===2?'Silber':'Bronze'),n:dd.name,medal:1});}});});
  if(races.length&&races.every(done)){var champ=driverRows(s)[0],ct=teamRows(s)[0];
    if(champ)WINS.push({key:'t:'+s.id+':wdc',img:'t_wdc',l:'Fahrer-Weltmeister',sub:s.name,n:dName(s,champ.id),gold:1});
    if(ct&&!s.noTeams)s.drivers.forEach(function(d){if(d.active!==false&&d.team===ct.id)WINS.push({key:'t:'+s.id+':wcc',img:'t_wcc',l:'Konstrukteurs-Weltmeister',sub:s.name+' · '+(T(ct.id)||{}).name,n:d.name,gold:1});});
    /* Fahrer-WM P2 und P3: eigene Pokale (Form wie der Weltmeister-Pokal, Titan bzw. Bronze) */
    driverRows(s).slice(1,3).forEach(function(r,i){WINS.push({key:'t:'+s.id+':wdc:'+(i+2),img:'t_wdc_'+(i+2),l:'Fahrer-WM P'+(i+2),sub:s.name+' · '+(i?'Dritter':'Vize-Weltmeister'),n:dName(s,r.id),wm:1});});
    /* P1 bekommt den Konstrukteurs-Pokal oben, Medaillen nur für P2 und P3 (sonst steht der Titel doppelt im Schrank) */
    if(!s.noTeams)teamRows(s).slice(1,3).forEach(function(tr,i){s.drivers.forEach(function(d){if(d.active!==false&&d.team===tr.id)WINS.push({key:'m:'+s.id+':wcc:'+(i+2),img:'m_wcc_'+(i+2),l:'Konstrukteurs-WM P'+(i+2),sub:s.name+' · '+(i?'Bronze':'Silber'),n:d.name,medal:1});});});}
  });
  var races=sortedRaces(s);
  /* Kursverlauf: für alle gleich (fester Zufall), Rennsiege bewegen die Sponsor-Aktie */
  var first=races.length&&races[0].date?new Date(races[0].date+'T12:00:00'):new Date(2026,10,6);
  D0=new Date(first);D0.setDate(D0.getDate()-45);var today=new Date();today.setHours(12,0,0,0);NDAYS=Math.max(2,Math.round((today-D0)/864e5)+1);
  var winDay={};WINS.forEach(function(w){var i=dIdx(w.date);if(i>=0&&w.t)(winDay[i]=winDay[i]||[]).push(w.t);});
  /* Sponsor-Aktien: eigener Markentrend (fest je Marke) + Teamstärke; Rennsiege bewegen sie nur leicht.
     So laufen z. B. Oracle (Aktie) und Red Bull Racing (Team-Anteil) bewusst unterschiedlich. */
  /* ab 02.12.2026: am Renntag reagiert jede Sponsor-Aktie auf das Teamergebnis (−1,5 % ohne Punkte bis +3 % für das beste Team des Rennens) */
  var tper={},rday={};teamRows(s).forEach(function(t){tper[t.id]=t.per||{};});
  races.forEach(function(rc){var i=dIdx(rc.date);if(i<0)return;var mx=0;TEAMS.forEach(function(t){mx=Math.max(mx,(tper[t.id]||{})[rc.id]||0);});if(mx>0)rday[i]={id:rc.id,mx:mx};});
  TEAMS.forEach(function(t){var r=rng(hash(t.tk)),f0=fair(t),drift=(r()-0.42)*0.006,p=f0*(0.8+0.12*r()),a=[],wave=r()*6.28;
    for(var i=0;i<NDAYS;i++){var f=f0*Math.pow(1+drift,i-NDAYS+1)*(1+0.06*Math.sin(i/9+wave));
      p+=(f-p)*0.06+p*0.019*t.vol*(r()*2-1);var rd0=rday[i];if(rd0){var tp=(tper[t.id]||{})[rd0.id]||0;p*=0.985+0.045*(tp/rd0.mx)+r()*0.004;}a.push(Math.round(p*100)/100);}
    HIST[t.tk]=a;});
  /* Weltmarkt-Kurse wie an einer echten Börse (simuliert): gemeinsamer Markttrend mit ruhigen und unruhigen Phasen, Branchentrend,
     eigene Schwankung je Aktie und gelegentliche Kurssprünge (Quartalszahlen). Für alle gleich, weil per Zufallszahl mit festem Startwert. */
  (function(){var mk=rng(hash('MARKT')),mret=[],sig=0.009,sec={};for(var i=0;i<NDAYS;i++){var z=gauss(mk);sig=0.86*sig+0.14*0.009+0.06*Math.abs(z)*0.009;mret.push(z*sig+0.0003);}
    STOCKS.forEach(function(t){if(!t.gen)return;if(!sec[t.name]){var sr=rng(hash('SEK:'+t.name)),q=[];for(var j=0;j<NDAYS;j++)q.push(gauss(sr)*0.006);sec[t.name]=q;}
      var r=rng(hash('GEN:'+t.tk)),beta=0.6+0.35*t.vol+0.2*r(),dr=(r()-0.35)*0.0012,iv=0.009*t.vol,p=t.base,a=[];
      for(var i=0;i<NDAYS;i++){var ret=beta*mret[i]+sec[t.name][i]+gauss(r)*iv+dr;if(r()<1/55)ret+=(r()<0.55?1:-1)*(0.03+0.06*r())*Math.min(1.5,t.vol);p*=Math.exp(ret);a.push(Math.round(Math.max(0.5,p)*100)/100);}
      HIST[t.tk]=a;});})();
  
  var er=rng(hash('F1X')),ep=100,tr0=100,ea=[];for(var j=0;j<NDAYS;j++){tr0*=1.0025;ep+=(tr0-ep)*0.3+ep*0.004*(er()*2-1);ea.push(Math.round(ep*100)/100);}HIST.F1X=ea;
  /* Team-Anteile: Kurs = 20 € + 0,45 € je Konstrukteurspunkt (kumuliert), springt an Renntagen */
  var trs=teamRows(s),per={};trs.forEach(function(t){per[t.id]=t.per||{};});
  STOCKS.forEach(function(t){if(!t.team)return;var r=rng(hash(t.tk)),cum=0,p=20,a=[],rd={};
    races.forEach(function(rc){var i=dIdx(rc.date),pt=(per[t.id]||{})[rc.id]||0;if(i>=0){rd[i]=(rd[i]||0)+pt;if(pt>0)EV.push({i:i,tk:t.tk,l:(rc.short||rc.name)+': +'+fmtP(pt)+' Punkte',c:t.color});}});
    for(var i=0;i<NDAYS;i++){if(rd[i])cum+=rd[i];var tg=20+0.45*cum;p+=(tg-p)*(rd[i]?0.85:0.25)+p*0.008*(r()*2-1);a.push(Math.round(p*100)/100);}
    HIST[t.tk]=a;});
  WINS.forEach(function(w){var i=dIdx(w.date),t=T(w.t);if(i>=0&&i<NDAYS&&t){EV.push({i:i,tk:t.tk,l:w.l+': Sieg '+w.n,c:t.color});NEWS.unshift({h:w.l+': '+w.n+' gewinnt, '+t.sp+' legt zu',s:t.name,c:t.color});}});
  DRV.forEach(function(d){if(d.t&&d.t0&&d.t!==d.t0&&T(d.t)&&T(d.t0))NEWS.unshift({h:'Transfer: '+d.n+' wechselt von '+T(d.t0).name+' zu '+T(d.t).name,s:T(d.t0).sp+' unter Druck, '+T(d.t).sp+' gefragt',c:T(d.t).color});});
  NEWS=NEWS.slice(0,12);
}
function strength(id){var s=0;DRV.forEach(function(d){if(d.t===id)s+=d.w;});return s;}
function fair(t){return t.base*(100+0.8*strength(t.id));}
function noise(t){var r=rng(hash(t.tk+':'+slot))();return t.etf?0.0004+0.0012*(r*2-1):0.008*t.vol*(r*2-1);}
function byTk(tk){for(var i=0;i<STOCKS.length;i++)if(STOCKS[i].tk===tk)return STOCKS[i];return null;}
function gauss(r){var u=r()||1e-9,v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(6.283185307*v);}
/* Weltmarkt im Tagesverlauf: vom gestrigen Schlusskurs zum heutigen Tageskurs, dazwischen ein Zufallspfad, alle 2,5 Minuten ein neuer Kurs */
var IDC={};
function intraday(t){var a=HIST[t.tk],c0=a[a.length-2],c1=a[a.length-1],d=new Date(),day0=new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime(),S=Math.round(864e5/TICK),k=Math.min(S,Math.floor((Date.now()-day0)/TICK)),key=t.tk+':'+day0+':'+k;
  if(IDC[key])return IDC[key];var r=rng(hash('ID:'+t.tk+':'+day0)),w=[0],s=0,sd=0.012*t.vol/Math.sqrt(S);for(var i=1;i<=S;i++){s+=gauss(r)*sd;w.push(s);}
  var f=k/S;return IDC[key]=Math.round(c0*Math.pow(c1/c0,f)*Math.exp(w[k]-f*w[S])*100)/100;}function price(tk){var a=HIST[tk],t=byTk(tk)||STOCKS[0];if(t.gen)return intraday(t);return Math.round(a[a.length-1]*(1+noise(t))*100)/100;}
function prev(tk){var a=HIST[tk];return a[a.length-2];}
function selT(){return byTk(V.sel)||STOCKS[0];}
function gcd(){var s=Math.ceil((GTICK-(Date.now()%GTICK))/1000);return '0:'+('0'+s).slice(-2);}
function cd(){var ms=TICK-(Date.now()%TICK),s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+('0'+s%60).slice(-2);}

/* ---------- Spielstand ---------- */
function blank(){return {cash:0,ledger:[],hold:{},life:{houses:[],house:null,cars:[],watches:[],extras:[],shelf:[],lager:[],acc:'glas'},paid:{}};}
/* ---------- Server (Supabase, Frankfurt): Spielstand, Überweisungen, öffentliche Profile ----------
   Anonyme Anmeldung je Gerät, Fahrer wird per Zugangscode verknüpft (claim_driver). Der Schlüssel unten ist der öffentliche „publishable“-Key. */
var SB_URL='https://vrcofsvkwnauopitufbi.supabase.co',SB_KEY='sb_publishable_zoC5b-PDcL0FT6MnL7FMNw_kNTcREWl',ONLINE=false,PROFILES={},pushT=null;
if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&localStorage.getItem('gfl-offline'))SB_URL='http://127.0.0.1:9';
function sbAuth(){
  var s=ls('gfl-sb');if(s&&s.at&&s.exp>Date.now()+60000)return Promise.resolve(s);
  var H={apikey:SB_KEY,'Content-Type':'application/json'};
  var ref=s&&s.rt?fetch(SB_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:H,body:JSON.stringify({refresh_token:s.rt})}).then(function(r){return r.ok?r.json():null;}).catch(function(){return null;}):Promise.resolve(null);
  return ref.then(function(j){if(j&&j.access_token)return j;return fetch(SB_URL+'/auth/v1/signup',{method:'POST',headers:H,body:'{}'}).then(function(r){if(!r.ok)throw new Error('Server-Anmeldung fehlgeschlagen');return r.json();});})
    .then(function(j){var n={at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000};ls('gfl-sb',n);return n;});
}
function sb(path,body){return sbAuth().then(function(s){return fetch(SB_URL+path,{method:body!==undefined?'POST':'GET',headers:{apikey:SB_KEY,Authorization:'Bearer '+s.at,'Content-Type':'application/json'},body:body!==undefined?JSON.stringify(body):undefined});})
  .then(function(r){return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null;}catch(e){}if(!r.ok)throw new Error((j&&j.message)||('Serverfehler '+r.status));return j;});});}
function rpc(fn,args){return sb('/rest/v1/rpc/'+fn,args||{});}
function pushNow(){clearTimeout(pushT);return ONLINE&&ME?rpc('save_state',{p_state:P}):Promise.resolve();}
var NEUAN='Bitte melde dich hier einmal mit deinem Zugangscode an. Den aktuellen Code bekommst du privat von der Ligaleitung. Dein Spielstand bleibt erhalten.';
/* Gerät ist nicht mehr verknüpft (neue Codes oder Anmeldung auf einem anderen Gerät): nach dem Code fragen statt still weiterzuspielen */
function abgemeldet(){if(!ONLINE||!ME)return;ONLINE=false;var m=ME;ob('code',m);var e=document.getElementById('codeerr');if(e)e.textContent=NEUAN;}
function save(){if(!ME)return;ls('gfl-bereich:'+ME,P);if(ONLINE){clearTimeout(pushT);pushT=setTimeout(function(){rpc('save_state',{p_state:P}).catch(function(e){console.warn('Speichern auf dem Server fehlgeschlagen',e);if(/verknüpft/.test(e&&e.message))abgemeldet();});},700);}}
function pullInbox(){if(!ONLINE||!ME)return;rpc('claim_inbox').then(function(r){if(!r||!(+r.amount))return;(r.log||[]).forEach(function(x){if(!x)return;var neg=+x.amount<0;money(+x.amount,(neg?'Abbuchung durch ':'Überweisung von ')+x.from+(x.note?' („'+x.note+'“)':''));});if(+r.amount<0)toast('<b>Ablöse abgebucht:</b> '+eur(-r.amount)+((r.log||[]).filter(Boolean)[0]&&r.log.filter(Boolean)[0].note?'<br>'+esc(r.log.filter(Boolean)[0].note):''));else toast('<b>Geld erhalten:</b> '+eur(+r.amount));}).catch(function(){});}
/* Spielstände und Profile in feste Form bringen: Zahlen sind Zahlen, Listen sind Listen, Kennungen kommen aus dem Katalog */
function zahl(v){v=+v;return isFinite(v)?v:0;}
function farbe(c){return /^#[0-9a-fA-F]{3,8}$/.test(c)?c:'#4A505C';}
function istObj(o){return !!o&&typeof o==='object'&&!Array.isArray(o);}
function zahlen(o,F){if(istObj(o))(F||Object.keys(o)).forEach(function(k){if(o[k]!=null&&typeof o[k]!=='number')o[k]=zahl(o[k]);});return o;}
function posten(h){if(!istObj(h))return {};Object.keys(h).forEach(function(k){if(!/^[A-Z0-9]{1,16}$/.test(k)||!istObj(h[k])){delete h[k];return;}h[k].n=zahl(h[k].n);h[k].cost=zahl(h[k].cost);});return h;}
function profilForm(p){var L=function(a,K){return Array.isArray(a)?a.filter(function(id){return byId(K,id);}):[];};
  return {name:String(p.name),house:byId(HOUSES,p.house)?p.house:null,houses:L(p.houses,HOUSES),cars:L(p.cars,CARS),watches:L(p.watches,WATCHES),extras:L(p.extras,EXTRAS),
    gold:Math.max(0,Math.round(zahl(p.gold))),cash:p.cash==null?null:zahl(p.cash),hold:posten(p.hold),ach:istObj(p.ach)?p.ach:null};}
function standForm(s){var kn=function(a){return Array.isArray(a)?a.filter(function(x){return typeof x==='string'&&/^[A-Za-z0-9]{1,16}$/.test(x);}):[];},L;
  s.cash=zahl(s.cash);s.hold=posten(s.hold);if(!istObj(s.paid))s.paid={};
  s.ledger=(Array.isArray(s.ledger)?s.ledger:[]).filter(istObj);s.ledger.forEach(function(x){x.l=String(x.l==null?'':x.l);x.v=zahl(x.v);x.at=zahl(x.at);zahlen(x,['chg','dv']);});
  L=s.life=istObj(s.life)?s.life:blank().life;['houses','cars','watches','extras'].forEach(function(k){L[k]=kn(L[k]);});if(L.house!=null&&!byId(HOUSES,L.house))L.house=null;
  if(!ACCS.some(function(a){return a[0]===L.acc;}))L.acc='glas';if(L.hb!=null)L.hb=istObj(L.hb)?zahlen(L.hb):{};
  L.shelf=(Array.isArray(L.shelf)?L.shelf:[]).map(function(k){return typeof k==='string'?k:null;});L.lager=(Array.isArray(L.lager)?L.lager:[]).filter(function(k){return typeof k==='string';});
  ['gold','btc'].forEach(function(k){if(s[k]!=null){if(istObj(s[k])){s[k].n=zahl(s[k].n);s[k].cost=zahl(s[k].cost);}else delete s[k];}});
  if(s.bets!=null){s.bets=(Array.isArray(s.bets)?s.bets:[]).filter(istObj);s.bets.forEach(function(b){zahlen(b,['lo','hi','stake','odds','pos','at']);b.label=String(b.label==null?'':b.label);});}
  ['nz','rp','rr','rf','ach','sonderOk','divPaid'].forEach(function(k){if(s[k]!=null)s[k]=istObj(s[k])?zahlen(s[k]):{};});zahlen(s,['seen','seenRank']);
  if(s.use!=null){if(!istObj(s.use))s.use={};['t','a','d'].forEach(function(k){s.use[k]=istObj(s.use[k])?zahlen(s.use[k]):{};});zahlen(s.use,['last']);if(s.use.g!=null)s.use.g=istObj(s.use.g)?zahlen(s.use.g):{};}
  if(s.cz!=null){if(istObj(s.cz)){zahlen(s.cz,['j','buy','pk']);s.cz.s=istObj(s.cz.s)?s.cz.s:{};Object.keys(s.cz.s).forEach(function(k){if(istObj(s.cz.s[k]))zahlen(s.cz.s[k]);else delete s.cz.s[k];});}else delete s.cz;}
  return s;}
function loadProfiles(){return fetch(SB_URL+'/rest/v1/profiles?select=*',{headers:{apikey:SB_KEY}}).then(function(r){return r.ok?r.json():[];}).then(function(l){PROFILES={};(Array.isArray(l)?l:[]).forEach(function(p){if(p&&p.name)PROFILES[p.name]=profilForm(p);});if(V.tab==='drv'||V.tab==='rank'||V.tab==='acc')renderMain();}).catch(function(){});}
/* Punktegeld je Saison: ptMoney aus der Verwaltung, sonst 25.000 € (Nutzer, 12.12.2026); wdcMoney = eigener Meister-Bonus */
function ptRate(){return SEA.ptMoney!=null?+SEA.ptMoney:RATE;}
function wdcBonus(){return SEA.wdcMoney!=null?+SEA.wdcMoney:raceCount()>=20?1e7:5e6;}
/* Buchungen umrechnen statt eine Abzugszeile anzuhängen: alle passenden Zeilen werden zu einer (v=0: keine), das Konto ändert sich um delta */
function rebook(hit,delta,label){var from=P.cash,sum=0,n=0,kept=0,pos=0,at=null;P.ledger=P.ledger.filter(function(x){if(hit(x)){sum+=x.v;n++;pos=kept;at=x.at;return false;}kept++;return true;});
  var v=Math.round(sum+delta);if(v){var o={l:label(v),v:v,at:n?at:Date.now()};if(n){o.chg=Date.now();o.dv=delta;}P.ledger.splice(n?pos:0,0,o);}P.cash+=delta;if(n||delta){save();countTo(from,P.cash);renderMain();}}
function salary(d){var t=T(d.t0),half=t?t.tp/2:0;return {own:d.pts,half:half,team:t,sum:Math.round((d.pts+half)*ptRate())};} /* nur noch fürs einmalige Startgeld */
/* Festgehalt pro Saison (ab 02.12.2026): Spanne je Team, Lage nach Ø-Fahrerbewertung (50 → Minimum, 88 → Maximum); ohne Bewertung 500.000 € */
var SAL={mcl:[2e6,8e6],fer:[2e6,7.5e6],rbr:[2e6,7.5e6],mer:[2e6,7e6],ast:[1.2e6,5e6],wil:[1e6,4.5e6],alp:[8e5,4e6],rb:[8e5,4e6],haa:[5e5,3.5e6],sau:[5e5,3e6]},SAL_NEW=5e5;
function rating(id){var f=((BEW&&BEW.fahrer)||[]).filter(function(x){return x.id===id;})[0],s=0,n=0;if(f&&f.rennen)f.rennen.forEach(function(r){if(r.tempo!=null){s+=(+r.tempo)+(+r.rv)+(+r.kon)+(+r.sau);n++;}});return n?s/n:null;}
/* Sonderverträge Saison 2 (Nutzer, 20.12.2026): Fahrer, deren Marktwert unter dem Mindestwert ihres neuen Teams liegt, zahlen einen festen Betrag
   über die ganze Saison verteilt nach (anteilig nach jedem gefahrenen Saisonrennen, nie ins Minus; was nicht gedeckt ist, wird später nachgeholt).
   Aceman bei Mercedes: Festgehalt 80 % weniger und 8 Mio. € Nachzahlung. Jonas bei Williams: normales Festgehalt und 13 Mio. € Nachzahlung. */
var SONDER={s2:{xgx37lgg:{team:'mer',gehalt:0.2,nach:8e6},xr691u1k:{team:'wil',nach:13e6}}};
function sonder(d){var s=SEA&&SONDER[SEA.id],x=s&&d&&s[d.id];return x&&x.team===d.t0?x:null;}
/* für den Hinweis in der Übersicht: auch schon vor dem ersten Rennen der Saison */
function sonderAlle(d){var o=[];if(d)Object.keys(SONDER).forEach(function(sid){var x=SONDER[sid][d.id],se=DATA.seasons.filter(function(z){return z.id===sid;})[0];if(x&&se)o.push({sid:sid,se:se,x:x});});return o;}
function fixSal(d){var r=SAL[d.t0],rt=rating(d.id),z=sonder(d),k=z&&z.gehalt!=null?z.gehalt:1,o;if(!r||rt==null)o={sum:SAL_NEW,rt:rt,r:r};else{var f=Math.max(0,Math.min(1,(rt-50)/38));o={sum:Math.round((r[0]+(r[1]-r[0])*f)/1e4)*1e4,rt:rt,f:f,r:r};}
  if(k!==1){o.voll=o.sum;o.sum=Math.round(o.sum*k/1e4)*1e4;o.kuerz=1-k;}return o;}
/* Nachzahlung: Soll = Betrag × gefahrene Saisonrennen / alle Saisonrennen; abgebucht wird höchstens, was auf dem Konto ist */
function nachzahlen(d){var z=sonder(d);if(!z||!z.nach)return;var all=sortedRaces(SEA),n=all.length||1,dn=all.filter(done).length;if(!P.nz)P.nz={};
  var paid=P.nz[SEA.id]||0,soll=Math.min(z.nach,Math.round(z.nach*dn/n)),v=Math.min(soll-paid,Math.max(0,Math.floor(P.cash)));
  if(v>0){P.nz[SEA.id]=paid+v;money(-v,'Nachzahlung '+((T(d.t0)||{}).name||'')+' · '+SEA.name+': '+eur(paid+v)+' von '+eur(z.nach));}}
function seasonPts(d){return sortedRaces(SEA).filter(counted).reduce(function(s,r){return s+pts(SEA,r,d.id);},0);}
function money(delta,label){var from=P.cash;P.cash+=delta;P.ledger.unshift({l:label,v:delta,at:Date.now()});save();
  var el=document.getElementById('pops');if(el){var p=document.createElement('div');p.className='pop '+(delta>=0?'up':'dn');p.textContent=(delta>=0?'+ ':'− ')+eur(Math.abs(Math.round(delta)));el.appendChild(p);setTimeout(function(){p.remove();},2500);}
  countTo(from,P.cash);renderMain();}
function countTo(a,b){var t0=performance.now();function st(t){var k=Math.min(1,(t-t0)/900);k=1-Math.pow(1-k,3);shown=a+(b-a)*k;var e=document.getElementById('cashv');if(e)e.textContent=eur(Math.round(shown));if(k<1)requestAnimationFrame(st);}requestAnimationFrame(st);}
function depot(){var v=0;Object.keys(P?P.hold:{}).forEach(function(k){v+=P.hold[k].n*price(k);});return v;}
function myTrophies(n){return WINS.filter(function(w){return w.n===n;});}
/* Schrank: Plätze dürfen leer (null) sein, damit man einen bestimmten freien Platz belegen kann */
function shelfN(){return P.life.shelf.filter(Boolean).length;}
function shelfPut(L,key){var n=cap().n,i=L.shelf.indexOf(null);if(i<0||i>=n)i=L.shelf.length;if(i>=n)return false;L.shelf[i]=key;return true;}
function syncShelf(){var L=P.life,n=cap().n,mine=myTrophies(ME),own={},seen={},chg=false;
  /* aufräumen: jedes Stück nur einmal (Schrank vor Lager), nichts, was einem nicht gehört */
  mine.forEach(function(w){own[w.key]=1;});(L.watches||[]).forEach(function(id){own['w:'+id]=1;});
  L.shelf=L.shelf.map(function(k){if(!k)return null;if(seen[k]||(mine.length&&!own[k])){chg=true;return null;}seen[k]=1;return k;});
  var lg=L.lager.filter(function(k){if(!k||seen[k]||(mine.length&&!own[k]))return false;seen[k]=1;return true;});if(lg.length!==L.lager.length){chg=true;L.lager=lg;}
  /* was nach einem Umzug hinter dem letzten Platz steht, kommt ins Lager statt unsichtbar zu bleiben */
  L.shelf.slice(n).forEach(function(k){if(k&&k.indexOf('w:')!==0&&L.lager.indexOf(k)<0)L.lager.push(k);});L.shelf=L.shelf.slice(0,n);
  mine.forEach(function(w){if(L.shelf.indexOf(w.key)<0&&L.lager.indexOf(w.key)<0){if(!shelfPut(L,w.key))L.lager.push(w.key);}});
  if(chg)save();}
function home(){return P&&P.life.house?byId(HOUSES,P.life.house):null;}
/* Hauswert: Kaufpreis + 0,5 % pro Woche seit dem Kauf (max. +60 %) + leichte Tages-Schwankung (±1,5 %) */
function hVal(id){var h=byId(HOUSES,id),L=P.life;if(!L.hb)L.hb={};if(!L.hb[id]){L.hb[id]=Date.now();save();}
  var wk=(Date.now()-L.hb[id])/6048e5,day=Math.floor(Date.now()/864e5),wave=Math.sin(day*0.7+(h.p/1e5)%7)*0.015;
  return Math.round(h.p*(1+Math.min(0.6,wk*0.005)+wave)/1000)*1000;}
/* Runde 3 (02.12.2026): weitere Häuser, Autos, Uhren und Extras (Bilder je 4 pro KI-Bild erzeugt) */
HOUSES=HOUSES.concat([{id:'rh',n:'Reihenhaus mit Carport',p:250000,rows:2,cols:5,gar:1,d:'Klein, gemütlich, mit Carport und Vorgarten.'},
  {id:'bauer',n:'Bauernhof in Bayern',p:1200000,rows:3,cols:5,gar:3,d:'Holzbalkone, Blumenkästen und die Alpen vor der Tür.'},
  {id:'kan',n:'Blockhaus am See in Kanada',p:1600000,rows:3,cols:5,gar:2,d:'Mitten im Wald, mit eigenem Steg am See.'},
  {id:'fin',n:'Finca auf Mallorca',p:3000000,rows:3,cols:6,gar:3,d:'Naturstein, Olivenbäume und Pool in der Sonne.'},
  {id:'stm',n:'Chalet in St. Moritz',p:6000000,rows:4,cols:5,gar:4,d:'Holz-Chalet mit Kamin, Schnee und Bergpanorama.'},
  {id:'mia',n:'Glasvilla in Miami',p:8000000,rows:4,cols:6,gar:5,d:'Moderne Glasfront, Palmen und Infinity-Pool.'},
  {id:'ari',n:'Wüstenvilla in Arizona',p:10000000,rows:4,cols:6,gar:5,d:'Rote Felsen, Kakteen und ein Pool mitten in der Wüste.'},
  {id:'com',n:'Villa am Comer See',p:12000000,rows:4,cols:6,gar:5,d:'Historische Villa mit Terrassengarten und Bootssteg.'},
  {id:'mco',n:'Hafenvilla in Monaco',p:18000000,rows:4,cols:7,gar:6,d:'Über dem Hafen, mit Blick auf die Yachten und die Rennstrecke.'},
  {id:'mal',n:'Hanghaus in Malibu',p:22000000,rows:5,cols:6,gar:7,d:'An der Klippe über dem Pazifik.'},
  {id:'tex',n:'Ranch in Texas',p:25000000,rows:5,cols:6,gar:12,d:'Weiße Zäune, Pferde und eine Garage für zwölf Autos.'},
  {id:'loi',n:'Schloss an der Loire',p:35000000,rows:5,cols:8,gar:8,d:'Türme, Schlossgarten und ein Schrank für 40 Trophäen.'}]).sort(function(a,b){return a.p-b.p;});
CARS=CARS.concat([{id:'corsa',n:'Opel Corsa',p:20000},{id:'kaefer',n:'VW Käfer',p:25000},{id:'abarth',n:'Fiat 500 Abarth',p:30000},{id:'mx5',n:'Mazda MX-5',p:35000},
  {id:'civic',n:'Honda Civic Type R',p:50000},{id:'ae86',n:'Toyota AE86 Trueno',p:60000},{id:'mustang',n:'Ford Mustang GT',p:60000},{id:'bulli',n:'VW Bulli T1',p:90000},
  {id:'rx7',n:'Mazda RX-7 FD',p:90000},{id:'plaid',n:'Tesla Model S Plaid',p:110000},{id:'delta',n:'Lancia Delta Integrale',p:120000},{id:'z06',n:'Chevrolet Corvette Z06',p:130000},
  {id:'evo2',n:'Mercedes 190E Evo II',p:200000},{id:'rrsv',n:'Range Rover SV',p:220000},{id:'r34',n:'Nissan Skyline R34 GT-R',p:250000},{id:'urus',n:'Lamborghini Urus',p:250000},
  {id:'db12',n:'Aston Martin DB12',p:250000},{id:'bentley',n:'Bentley Continental GT',p:260000},{id:'quattro',n:'Audi Sport Quattro',p:400000},{id:'cull',n:'Rolls-Royce Cullinan',p:400000},
  {id:'m1',n:'BMW M1',p:600000},{id:'lfa',n:'Lexus LFA',p:900000},{id:'fordgt',n:'Ford GT',p:1000000},{id:'959',n:'Porsche 959',p:1800000},{id:'veyron',n:'Bugatti Veyron',p:1900000},
  {id:'nevera',n:'Rimac Nevera',p:2200000},{id:'f50',n:'Ferrari F50',p:4500000},{id:'mclf1',n:'McLaren F1',p:20000000},{id:'gto',n:'Ferrari 250 GTO',p:50000000}]).sort(function(a,b){return a.p-b.p;});
WATCHES=WATCHES.concat([{id:'gshock',n:'Casio G-Shock',p:150},{id:'cartier',n:'Cartier Santos',p:8000},{id:'gmt',n:'Rolex GMT-Master II Pepsi',p:18000},{id:'hublot',n:'Hublot Big Bang',p:25000},
  {id:'ap',n:'Audemars Piguet Royal Oak',p:60000},{id:'rm27',n:'Richard Mille RM 27 (Nadal)',p:900000}]).sort(function(a,b){return a.p-b.p;});
var EXTRAS=[{id:'rig',n:'Rennsimulator-Rig',p:25000,d:'Drei Monitore, Schalensitz, Lenkrad und Pedale. Für die GFL-Rennen.'},
  {id:'heli',n:'Hubschrauber',p:3000000,d:'Schnell zur Strecke, ohne Stau.'},{id:'yacht',n:'Motoryacht',p:8000000,d:'Für das Wochenende in Monaco.'},
  {id:'jet',n:'Privatjet',p:45000000,d:'Zu jedem Grand Prix der Welt.'},{id:'super',n:'Superyacht',p:120000000,d:'Das größte Boot im Hafen.'}];function cap(){var h=home()||BASE;return {rows:h.rows,cols:h.cols,n:h.rows*h.cols,gar:h.gar};}
function payouts(){
  var d=D(ME);if(!d)return;var g=salary(d);
  if(!P.paid.start){P.paid.start=1;if(g.sum)money(g.sum,'Startgeld: Gehalt nach WM-Stand ('+fmtP(g.own+g.half)+' Punkte)');}
  /* Beendete frühere Saisons nachholen: Wer dort schon ein Konto hatte, aber seit den letzten Rennen nicht angemeldet war, bekommt den Rest einmalig nachgezahlt */
  if(P.paid.v2&&P.rp){var cur=SEA,rm=renderMain,old=DATA.seasons.filter(function(s){return !s.demo&&s!==cur&&!P.paid[s.id]&&(s.races||[]).length&&s.races.every(done)&&Object.keys(P.rp).some(function(k){return k.indexOf(s.id+':')===0;});});
    if(old.length){try{renderMain=function(){};old.forEach(function(s){var x=s.drivers.filter(function(y){return y.name===ME;})[0];if(x){SEA=s;settle({n:ME,id:x.id,t0:x.team||''});}});}finally{SEA=cur;renderMain=rm;}renderMain();}}
  settle(d);}
/* eine Saison (SEA) abrechnen */
function settle(d){
  /* Weltmeister-Bonus (Nutzer, 02.12.2026): Saison 1 (10 Rennen) 5 Mio., Saison 2 (20 Rennen geplant) 10 Mio.; Konstrukteurs-Weltmeister 1,5 Mio. bzw. 2,5 Mio. pro Fahrer.
     Ab 02.12.2026: Punkte nach jedem Rennen (Strafen/Änderungen werden nachträglich verrechnet), Festgehalt anteilig pro Rennen,
     am Saisonende die Hälfte der eigenen Punkte als Konstrukteurs-Bonus. Bereits gefahrene Rennen sind mit dem Startgeld abgegolten. */
  if(!P.rp)P.rp={};if(!P.rf)P.rf={};if(!P.rr)P.rr={};var R=ptRate();
  var all=sortedRaces(SEA),tn=(T(d.t0)||{}).name||'ohne Team';
  if(!P.paid.v2){P.paid.v2=1;all.filter(counted).forEach(function(r){var k=SEA.id+':'+r.id;P.rp[k]=pts(SEA,r,d.id);P.rr[k]=R;if(done(r))P.rf[k]=1;});}
  all.filter(counted).forEach(function(r){var k=SEA.id+':'+r.id,p=pts(SEA,r,d.id),o=P.rp[k],rn=r.short||r.name;
    var t0=Date.parse(r.date)||0,ks='Korrektur '+SEA.name+' '+rn+': ',is=function(x,s){return x.at>=t0&&x.l.indexOf(s)===0;};
    /* Satz geändert (ohne gemerkten Satz galten 25.000 €) oder alte Abzugszeile vom 12.12.2026: gebuchte Punkte auf den aktuellen Satz umrechnen */
    var alt=P.rr[k]==null?RATE:P.rr[k],kz=function(x){return is(x,ks)&&x.l.indexOf(ks+'Festgehalt')!==0;};P.rr[k]=R;
    if(o&&(alt!==R||P.ledger.some(kz)))rebook(function(x){return kz(x)||is(x,'Punkte '+rn+': ')||is(x,'Punkte '+rn+' umgerechnet')||is(x,'Punkte nachgetragen '+rn+': ')||is(x,'Korrektur (Strafe) '+rn+': ');},o*(R-alt),
      function(v){return v===Math.round(o*R)?'Punkte '+rn+': '+fmtP(o)+' × '+eur(R):'Punkte '+rn+' umgerechnet auf '+eur(R)+' pro Punkt';});
    if(o==null){P.rp[k]=p;if(p)money(p*R,'Punkte '+rn+': '+fmtP(p)+' × '+eur(R));}
    else if(p!==o){P.rp[k]=p;money((p-o)*R,(p>o?'Punkte nachgetragen ':'Korrektur (Strafe) ')+rn+': '+(p>o?'+':'')+fmtP(p-o)+' Punkte');}
    /* Festgehalt nur für gefahrene Rennen (Nutzer, 12.12.2026): DNF zählt, DNS oder nicht dabei nicht. Wird ein Ergebnis später geändert, zieht die Buchung nach */
    var xr=resOf(r,d.id),dabei=!!xr&&xr.s!=='DNS';
    /* Saison ohne Festgehalt (Haken in der Verwaltung, noSalary): gebuchtes Festgehalt dieses Rennens verschwindet ganz; 3 = entfernt, wird beim Einschalten neu gezahlt */
    if(SEA.noSalary||!dabei){if(P.rf[k]&&P.rf[k]!==3){var fz=function(x){return is(x,ks+'Festgehalt')||(is(x,'Festgehalt ')&&x.l.slice(-(rn.length+3))===' · '+rn);},fl=P.ledger.filter(fz);
      if(fl.length){P.rf[k]=3;rebook(fz,-fl.reduce(function(a,x){return a+x.v;},0),function(){return '';});}}return;}
    if(done(r)&&(!P.rf[k]||P.rf[k]===3)){P.rf[k]=1;money(Math.round(fixSal(d).sum/raceCount()),'Festgehalt '+tn+' · '+rn);}});
  nachzahlen(d);settleBets();payDividends();
  if(all.length&&all.every(done)&&!P.paid[SEA.id]){P.paid[SEA.id]=1;var sp=seasonPts(d);if(sp&&!SEA.noTeams)money(Math.round(sp/2*R),'Konstrukteurs-Bonus '+SEA.name+': Hälfte deiner '+fmtP(sp)+' Punkte');var wdc=driverRows(SEA)[0],wcc=teamRows(SEA)[0];var big=raceCount()>=20;if(wdc&&wdc.id===d.id)money(wdcBonus(),'Weltmeister-Bonus '+SEA.name);if(!SEA.noTeams&&wcc&&wcc.id===d.t0)money(big?25e5:15e5,'Konstrukteurs-Weltmeister '+((T(d.t0)||{}).name||'')+' · '+SEA.name);}
  save();
}
function login(name,srv){ME=name;ls('gfl-bereich-me',name);
  var fresh=!(srv&&typeof srv==='object'&&Object.keys(srv).length);P=fresh?ls('gfl-bereich:'+name):srv;P=standForm(istObj(P)?P:blank());
  var b=blank();Object.keys(b).forEach(function(k){if(P[k]==null)P[k]=b[k];});Object.keys(b.life).forEach(function(k){if(P.life[k]==null)P.life[k]=b.life[k];});
  Object.keys(OLDTK).forEach(function(o){var h=P.hold[o];if(h){var n=OLDTK[o],x=P.hold[n]||{n:0,cost:0};x.n+=h.n;x.cost+=h.cost;P.hold[n]=x;delete P.hold[o];}});
  shown=P.cash;V.prevVisit=P.seen||(P.use&&P.use.last)||0;V.wnDone=false;V.achReady=false;syncShelf();ls('gfl-bereich:'+name,P);if(ONLINE&&fresh)pushNow().catch(function(){});ob();render();payouts();pullInbox();setTimeout(function(){V.achReady=true;if(V.tab==='acc')whatsNew();},900);}

/* ---------- Kopfzeile ---------- */
function hud(){
  var h=document.getElementById('hud');
  if(!ME){h.innerHTML='<button class="login-btn" data-a="who">Anmelden</button>';return;}
  var d=D(ME),t=d&&T(d.t0)||{color:'#4A505C',name:'ohne Team'};
  var L=[['acc','Übersicht'],['hub','Trophäen'],['mkt','Börse'],['drv','Fahrer'],['rank','Rangliste'],['home','Zuhause & Garage'],['vault','Tresor & Gold'],['shop','Shop'],['casino','Glücksspiel']];
  h.innerHTML='<details class="my-menu"><summary class="me-chip" title="Mein Bereich"><span class="ava" style="--tc:'+t.color+'">'+ini(ME)+'</span><div><em>Mein Bereich</em><b>'+esc(ME)+'</b></div><span class="caret">▾</span></summary>'+
    '<div class="my-drop"><div class="my-hd"><b>'+esc(ME)+'</b><span>Konto '+eur(Math.round(P.cash))+'</span></div>'+L.map(function(l){return '<button data-a="tab" data-id="'+l[0]+'"'+(V.tab===l[0]?' class="on"':'')+'>'+esc(l[1])+'</button>';}).join('')+
    '<a href="index.html#championship">Zur Website</a><button class="out" data-a="logout">Abmelden</button></div></details>'+
    '<div class="cash"><div class="cash-v" id="cashv">'+eur(Math.round(shown))+'</div><div class="cash-s">Depot <b id="depv">'+eur(Math.round(depot()))+'</b></div><div id="pops"></div></div>';
}

/* ---------- Übersicht ---------- */
function cbcd(t){var s=Math.max(0,Math.floor((t-Date.now())/1000)),d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);function c(v,l){return '<div><b>'+('0'+v).slice(-2)+'</b><small>'+l+'</small></div>';}return c(d,'Tage')+c(h,'Std')+c(m,'Min');}
/* Hinweis zum Sondervertrag oben in der Übersicht: groß, bis der Fahrer „Verstanden“ drückt, danach als kurze Zeile mit dem Stand */
function sonderPanel(d){return sonderAlle(d).map(function(o){var x=o.x,tm=T(x.team)||{name:x.team,color:'#4A505C'},paid=(P.nz&&P.nz[o.sid])||0,n=(o.se.races||[]).length||1,ok=P.sonderOk&&P.sonderOk[o.sid];
  if(x.nach&&paid>=x.nach&&ok)return '';
  var pro=x.nach?eur(Math.round(x.nach/n)):'',bar=x.nach?'<div style="height:8px;border-radius:4px;background:rgba(127,127,127,.25);margin:10px 0 4px"><div style="height:100%;width:'+Math.min(100,paid/x.nach*100)+'%;border-radius:4px;background:'+tm.color+'"></div></div><small class="muted">Nachgezahlt: '+eur(paid)+' von '+eur(x.nach)+'</small>':'';
  if(ok)return '<section class="panel" style="border-left:4px solid '+tm.color+'"><p style="margin:0">'+ico('receipt')+' <b>Sondervertrag '+esc(tm.name)+' ('+esc(o.se.name)+')</b>'+(x.gehalt!=null?' · Festgehalt −'+Math.round((1-x.gehalt)*100)+' %':' · normales Festgehalt')+(x.nach?' · Nachzahlung '+eur(x.nach):'')+'</p>'+bar+'</section>';
  return '<section class="panel" style="border:2px solid '+tm.color+'"><p class="eyebrow">Wichtig · '+esc(o.se.name)+'</p><h3>Dein Vertrag bei '+esc(tm.name)+'</h3>'+
   '<p>Dein Marktwert reicht eigentlich nicht für '+esc(tm.name)+': Er liegt unter dem Mindestwert des Teams. '+esc(tm.name)+' nimmt dich trotzdem, aber mit Sonderbedingungen:</p><ul>'+
   (x.gehalt!=null?'<li><b>Festgehalt um '+Math.round((1-x.gehalt)*100)+' % gekürzt.</b> Du bekommst nur '+Math.round(x.gehalt*100)+' % vom normalen '+esc(tm.name)+'-Gehalt.</li>':'<li>Du bekommst das <b>normale Festgehalt</b> von '+esc(tm.name)+'.</li>')+
   (x.nach?'<li><b>Du zahlst '+eur(x.nach)+' nach</b>, verteilt über die ganze '+esc(o.se.name)+': nach jedem Rennen '+pro+'. Es wird nie mehr abgebucht, als auf deinem Konto ist. Was offen bleibt, wird bei den nächsten Rennen nachgeholt.</li>':'')+
   '</ul>'+bar+'<p style="margin-top:12px"><button class="btn" data-a="sonderok" data-id="'+o.sid+'">Verstanden</button></p></section>';}).join('');}
function vAcc(){
  if(!ME)return '<div class="panel"><h3>Willkommen in Mein Bereich</h3><p class="muted">Hier haben alle GFL-Fahrer ihr Konto, ihren Trophäenschrank, ihre Häuser, Autos und Uhren und können an der Börse handeln. Melde dich mit deinem Zugangscode von der Ligaleitung an.</p><button class="btn" data-a="who">Anmelden</button></div>'+vHow(1);
  var d=D(ME)||{n:ME,w:0,pts:0,t0:'',t:''},t=T(d.t0)||{color:'#4A505C',name:'ohne Team'},g=salary(d),nt=T(d.t);
  var me=null;driverRows(SEA).forEach(function(r){if(r.id===d.id)me=r;});
  var nr=nextRace(),fs=fixSal(d),sp=seasonPts(d),dep=depot(),gv=goldVal()+btcVal(),tot=P.cash+dep+gv;
  var gain=Object.keys(P.hold).reduce(function(s,k){var o=P.hold[k];return o.n>0&&byTk(k)?s+o.n*price(k)-o.cost:s;},0);
  var mio=function(v){return (v<0?'− ':'')+'€ '+fmtP(Math.round(Math.abs(v)/1e4)/100)+' Mio.';};
  var h='<div class="sec-head"><div><p class="eyebrow">Mein Bereich · '+esc(SEA.name)+'</p><h2>Übersicht</h2></div><button class="btn sec" data-a="logout">'+ico('log-out')+' Abmelden</button></div>';
  h+=sonderPanel(d);
  h+='<section class="cb" style="--tc:'+t.color+'"><div class="cb-drv"><span class="cb-num">'+(me?me.pos:'')+'</span><p class="eyebrow">'+esc(SEA.name)+' · Fahrer</p><h1>'+esc(d.n)+'</h1><div class="cb-team">'+ico('shirt')+esc(t.name)+'</div>'+
    '<span class="cb-pill">'+ico('medal')+'P'+(me?me.pos:'–')+' · '+fmtP(me?me.total:0)+' Pkt</span><span class="cb-pill">'+ico('arrow-right')+'Nächste Saison: '+(nt?esc(nt.name):'offen')+'</span>'+rankPill()+'</div>';
  var cell=function(ic,lb,v,sub,cls,tip){return '<div class="cb-c"'+(tip?' title="'+esc(tip)+'"':'')+'><span class="cb-l">'+ico(ic)+lb+'</span><b class="'+(cls||'')+'">'+v+'</b><small>'+sub+'</small></div>';};
  h+='<div class="cb-tele">'+cell('landmark','Gesamtvermögen',mio(tot),eur(Math.round(tot)))+cell('wallet','Kontostand',mio(P.cash),'frei verfügbar','up')+
    cell('chart-candlestick','Aktien, Gold &amp; Bitcoin',mio(dep+gv),'<span class="'+(gain>=0?'up':'dn')+'">'+(gain>=0?'+ ':'− ')+eur(Math.abs(Math.round(gain)))+'</span> Gewinn/Verlust')+
    cell('badge-euro','Marktwert',fmtP(d.w)+' Mio. €','Fahrer-Marktwert')+
    (SEA.noSalary?cell('banknote','Festgehalt','–','in der '+esc(SEA.name)+' ausgesetzt'):cell('banknote','Festgehalt',mio(fs.sum),eur(Math.round(fs.sum/raceCount()))+' pro Rennen'+(fs.kuerz?' · −'+Math.round(fs.kuerz*100)+' % (Sondervertrag)':''),'',fs.r&&fs.rt!=null?t.name+': '+eur(fs.r[0])+' bis '+eur(fs.r[1])+', Ø-Bewertung '+fmtP(Math.round(fs.rt*10)/10):'Noch keine Bewertung: Einstiegsgehalt'))+
    (SEA.noTeams?cell('trophy','Titelbonus',mio(wdcBonus()),'für den Meister der '+esc(SEA.name)):cell('star','Punkte-Bonus',mio(sp/2*ptRate()),'am Saisonende ('+fmtP(sp)+' Pkt)'))+'</div></section>';
  var q=function(tab,ic,lb,c){return '<button class="cb-q" data-a="tab" data-id="'+tab+'"><span class="cb-qi '+c+'">'+ico(ic)+'</span>'+lb+'</button>';};
  h+='<div class="cb-quick">'+q('mkt','chart-candlestick','Börse','blue')+q('hub','trophy','Trophäen','gold')+q('casino','dices','Glücksspiel','red')+q('home','house','Zuhause','violet')+q('shop','shopping-bag','Shop','ok')+q('drv','send','Überweisen','')+'<button class="cb-q" onclick="mgGo()"><span class="cb-qi blue">'+ico('gamepad-2')+'</span>Minigames</button></div>';
  var L0=achStrip()+vMini();
  var lic=function(l){return /Punkte|Bonus|Weltmeister/.test(l)?['medal','gold']:/Gehalt|Startgeld/.test(l)?['banknote','ok']:/Kauf|Verkauf|Aktie/.test(l)?['trending-up','blue']:/Dividende/.test(l)?['coins','violet']:/berweis/.test(l)?['send','']:['receipt',''];};
  var rt=nr&&nr.date?new Date(nr.date+'T'+(nr.time||'20:00')+':00').getTime():0;
  var R0='<section class="panel cb-card" style="--c:var(--red)"><h3>'+ico('timer')+'Nächstes Rennen</h3>'+(nr?'<div class="cb-race">'+esc(nr.name)+'</div><div class="muted" style="font-size:14px">'+esc(nr.dateLabel||nr.date||'')+'</div><div class="cb-cd" id="cbcd" data-t="'+rt+'">'+cbcd(rt)+'</div>':'<p class="muted" style="margin:0">Die Saison ist vorbei.</p>')+'</section>'+
    '<section class="panel depot cb-card" style="--c:#7aa2ff"><h3>'+ico('chart-candlestick')+'Mein Depot</h3>'+depotTable(true)+'</section>'+
    '<section class="panel cb-card" style="--c:var(--ok)"><h3>'+ico('receipt')+'Letzte Buchungen</h3>'+(P.ledger.length?P.ledger.slice(0,4).map(function(l){var c=lic(l.l);return '<div class="cb-ln"><span class="cb-qi sm '+c[1]+'">'+ico(c[0])+'</span><span class="t">'+esc(l.l)+'</span><b class="'+(l.v>=0?'up':'dn')+'">'+(l.v>=0?'+ ':'− ')+eur(Math.abs(Math.round(l.v)))+'</b></div>';}).join(''):'<p class="muted" style="margin:0">Noch keine Buchungen.</p>')+'</section>';
  h+=
    '<div class="ov2"><div class="ov2-l">'+L0+'<section class="panel acc-konto"><h3>'+ico('wallet')+'Konto</h3><div class="grid2 acc-split"><div><p class="eyebrow">Kontobewegungen</p>'+(P.ledger.length?'<ul class="ledger" style="max-height:420px;overflow:auto">'+P.ledger.map(function(l){return '<li><span>'+esc(l.l)+'</span><b class="'+(l.v>=0?'up':'dn')+'">'+(l.v>=0?'+ ':'− ')+eur(Math.abs(Math.round(l.v)))+'</b></li>';}).join('')+'</ul>':'<p class="muted" style="margin:0">Noch keine Buchungen.</p>')+'</div><div><p class="eyebrow">Kontostand im Verlauf</p>'+cashChart()+'</div></div></section></div><aside class="ov2-r">'+R0+'</aside></div>'+vHow();
  return h;
}
/* ---------- Minigames (Übersicht): Spiele-Kacheln + eigene Bestenliste, getrennt von den Garagen-Autos (minigames.js) ---------- */
var MG={sp:'teamchef',st:'melbourne',kl:'F1',art:'runde',sort:'platz',dir:1,L:null,t:0,load:false};
function mgGo(){var e=document.getElementById('mg');if(e)window.scrollTo(0,Math.max(0,e.getBoundingClientRect().top+window.pageYOffset-170));}
function mgLoad(){if(!window.GFLMini||MG.load)return;MG.load=true;GFLMini.alle().then(function(L){MG.L=L||[];MG.t=Date.now();MG.load=false;mgDraw();},function(){MG.L=[];MG.load=false;mgDraw();});}
function mgDraw(){var b=document.getElementById('mgbox');if(b)b.innerHTML=mgBoard();}
function mgSet(k,v){if(k==='sort'){if(MG.sort===v)MG.dir=-MG.dir;else{MG.sort=v;MG.dir=1;}}else MG[k]=v;mgDraw();}
window.mgGo=mgGo;window.mgSet=mgSet;
function vMini(){
  if(!MG.L||Date.now()-MG.t>60000)setTimeout(mgLoad,0);
  var tile=function(href,ic,c,tt,tx,badge){return '<a class="mg-tile" href="'+href+'" style="--c:'+c+'"><span class="cb-qi">'+ico(ic)+'</span><span><b>'+tt+(badge?' <em>'+badge+'</em>':'')+'</b><small>'+tx+'</small></span>'+ico('chevron-right')+'</a>';};
  return '<section class="panel cb-card mg" id="mg" style="--c:#7aa2ff;margin-bottom:18px"><h3>'+ico('gamepad-2')+'Minigames</h3>'+
    '<div class="mg-tiles">'+tile('teamchef/index.html','flag','var(--red)','Teamchef','Du führst zwei Fahrer durchs Rennen in Melbourne: Reifen, Boxenstopps, Ansagen.')+
    tile('rennspiel3d/','car','var(--gold)','3D-Rennspiel','Selbst fahren in Melbourne. Die Minigame-Wertung kommt bald.','bald')+'</div>'+
    '<p class="note" style="margin:10px 0 14px">Eigene Wertung für die Minigames, unabhängig von deinen Garagen-Autos. Gespeichert wird nur dein bestes Ergebnis je Spiel, Klasse und Wertung.</p>'+
    '<div id="mgbox">'+(MG.L?mgBoard():'<p class="muted" style="margin:0">Bestenliste lädt …</p>')+'</div></section>';
}
function mgBoard(){
  var all=MG.L||[],G=window.GFLMini;if(!G)return '<p class="muted" style="margin:0">Bestenliste nicht verfügbar.</p>';
  var kls=['F1','GT3','GT4'];all.forEach(function(r){if(r.spiel===MG.sp&&kls.indexOf(r.klasse)<0)kls.push(r.klasse);});kls.sort();
  var sts=['melbourne'];all.forEach(function(r){if(sts.indexOf(r.strecke)<0)sts.push(r.strecke);});
  var sel=function(k,opts){return '<select onchange="mgSet(\''+k+'\',this.value)">'+opts.map(function(o){return '<option value="'+esc(o[0])+'"'+(MG[k]===o[0]?' selected':'')+'>'+esc(o[1])+'</option>';}).join('')+'</select>';};
  var cap=function(s){s=String(s==null?'':s);return s.charAt(0).toUpperCase()+s.slice(1);};
  var h='<div class="mg-flt">'+sel('sp',Object.keys(G.SPIELE).map(function(k){return [k,G.SPIELE[k]];}))+sel('st',sts.map(function(s){return [s,cap(s)];}))+
    sel('kl',kls.map(function(k){return [k,k];}))+sel('art',Object.keys(G.ARTEN).map(function(k){return [k,G.ARTEN[k]];}))+'</div>';
  var L=all.filter(function(r){return r.spiel===MG.sp&&r.strecke===MG.st&&r.klasse===MG.kl&&r.art===MG.art;});
  var asc=MG.art==='runde';L.sort(function(a,b){return (asc?a.wert-b.wert:b.wert-a.wert)||a.at-b.at;});L.forEach(function(r,i){r.platz=i+1;});
  var det=function(r){var i=r.info||{},p=[];if(i.teamName)p.push(i.teamName);if(i.platz)p.push('P'+i.platz);if(i.runden)p.push(i.runden+' Runden');if(i.reifen)p.push(i.reifen);if(i.fahrer)p.push(i.fahrer);return p.join(' · ');};
  var key={platz:function(r){return r.platz;},name:function(r){return String(r.name).toLowerCase();},wert:function(r){return r.platz;},det:function(r){return det(r).toLowerCase();},at:function(r){return -r.at;}}[MG.sort]||function(r){return r.platz;};
  L.sort(function(a,b){var x=key(a),y=key(b);return (x<y?-1:x>y?1:0)*MG.dir||a.platz-b.platz;});
  var th=function(k,t,cl){return '<th class="'+(cl||'')+'"><button onclick="mgSet(\'sort\',\''+k+'\')">'+t+(MG.sort===k?(MG.dir>0?' ▲':' ▼'):'')+'</button></th>';};
  if(!L.length)return h+'<p class="muted" style="margin:0">Noch keine Einträge in dieser Wertung. Fahr das erste Ergebnis ein!</p>';
  var dt=function(ms){if(!ms)return '';var x=new Date(ms);return ('0'+x.getDate()).slice(-2)+'.'+('0'+(x.getMonth()+1)).slice(-2)+'.';};
  return h+'<div class="mg-wrap"><table class="mg-tab"><thead><tr>'+th('platz','Pos.')+th('name','Fahrer')+th('wert',asc?'Rundenzeit':'Punkte','r')+th('det','Details')+th('at','Datum','r')+'</tr></thead><tbody>'+
    L.map(function(r){return '<tr'+(r.ich?' class="ich"':'')+'><td><b>'+r.platz+'</b></td><td>'+esc(r.name)+(r.lokal?' <small class="muted">nur lokal</small>':'')+'</td><td class="r mono">'+G.fmt(r.wert,r.art)+'</td><td class="muted">'+esc(det(r))+'</td><td class="r muted">'+dt(r.at)+'</td></tr>';}).join('')+'</tbody></table></div>';
}
/* Kontostand-Verlauf: aus den Buchungen rückwärts gerechnet (neueste zuerst gespeichert) */
function cashChart(){
  var L=P.ledger.slice(0,300),b=P.cash,pts=[{t:Date.now(),v:b,l:'Jetzt'}];L.forEach(function(e){pts[pts.length-1].l=e.l;b-=e.v;pts.push({t:e.at,v:b,l:'Vorher'});});pts.reverse();
  if(pts.length<2)return '<p class="muted" style="margin:0">Noch keine Kontobewegungen.</p>';
  var n=pts.length,W=600,H=260,pl=78,pr=12,pt=14,pb=28,vs=pts.map(function(p){return p.v;}),mn=Math.min.apply(null,vs),mx=Math.max.apply(null,vs);if(mx-mn<1){mx+=1;mn-=1;}var pd=(mx-mn)*0.08;mn-=pd;mx+=pd;
  function X(i){return pl+i/(n-1)*(W-pl-pr);}function Y(v){return pt+(1-(v-mn)/(mx-mn))*(H-pt-pb);}
  function sh(v){var a=Math.abs(v);return (v<0?'−':'')+(a>=1e6?fmtP(Math.round(a/1e5)/10)+' Mio':a>=1e3?fmtP(Math.round(a/100)/10)+' T':Math.round(a))+' €';}
  var g='';for(var k=0;k<=4;k++){var v=mn+(mx-mn)*k/4;g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(255,255,255,.08)"/><text x="'+(pl-8)+'" y="'+(Y(v)+4).toFixed(1)+'" text-anchor="end" font-size="12" fill="#8a8f99">'+sh(v)+'</text>';}
  var d='',dots='';pts.forEach(function(p,i){d+=(i?' L':'M')+X(i).toFixed(1)+' '+Y(p.v).toFixed(1);if(n<=60||i===n-1)dots+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(p.v).toFixed(1)+'" r="'+(i===n-1?4.5:2.5)+'" fill="#3DDC84"><title>'+esc(p.l)+': '+eur(Math.round(p.v))+'</title></circle>';});
  function dt(ms){var x=new Date(ms);return ('0'+x.getDate()).slice(-2)+'.'+('0'+(x.getMonth()+1)).slice(-2)+'.';}
  var up=pts[n-1].v>=pts[0].v,col=up?'#3DDC84':'#FF5A5F';
  return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block" role="img" aria-label="Kontostand im Verlauf"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+col+'" stop-opacity=".35"/><stop offset="1" stop-color="'+col+'" stop-opacity="0"/></linearGradient></defs>'+g+
    '<path d="'+d+' L'+X(n-1).toFixed(1)+' '+(H-pb)+' L'+pl+' '+(H-pb)+' Z" fill="url(#cg)"/><path d="'+d+'" fill="none" stroke="'+col+'" stroke-width="2.5" stroke-linejoin="round"/>'+dots.replace(/#3DDC84/g,col)+
    '<text x="'+pl+'" y="'+(H-8)+'" font-size="12" fill="#8a8f99">'+dt(pts[0].t||Date.now())+'</text><text x="'+(W-pr)+'" y="'+(H-8)+'" font-size="12" fill="#8a8f99" text-anchor="end">heute</text></svg>'+
    '<p class="note" style="margin:6px 0 0">'+(n-1)+' Buchungen · Start '+eur(Math.round(pts[0].v))+' · jetzt '+eur(Math.round(pts[n-1].v))+'</p>';
}function vHow(open){
  return '<details class="how-d"'+(open?' open':'')+'><summary>'+ico('chevron-right')+'So funktioniert Mein Bereich</summary><div class="how"><section class="panel"><h3>Anmelden</h3><ul><li>Fahrer auswählen und den Zugangscode der Ligaleitung eingeben.</li><li>Neues Gerät? Einfach wieder mit dem Code anmelden.</li><li>Dein Spielstand liegt sicher auf dem GFL-Server. Meldest du dich auf einem neuen Gerät an, wird das alte abgemeldet.</li></ul></section>'+
    '<section class="panel"><h3>Geld</h3><ul><li>Nach jedem Rennen: deine Punkte × '+eur(ptRate())+' ('+esc(SEA.name)+'). Ändern Strafen später die Punkte, wird das Konto angepasst (auch ins Minus).</li><li>Festgehalt je nach Team und Fahrerbewertung, anteilig nach jedem Rennen, das du gefahren bist (Ausfall zählt, DNS nicht).'+(SEA.noSalary?' In der laufenden Saison ('+esc(SEA.name)+') gibt es kein Festgehalt.':'')+'</li><li>Am Saisonende: die Hälfte deiner Punkte als Konstrukteurs-Bonus. Weltmeister-Bonus: 5 Mio. € (ab 20 Rennen pro Saison 10 Mio. €). Konstrukteurs-Weltmeister: 1,5 Mio. € pro Fahrer (ab 20 Rennen 2,5 Mio. €).</li>'+(SEA.noTeams?'<li>'+esc(SEA.name)+': '+eur(wdcBonus())+' für den Meister, keine Konstrukteurswertung und deshalb auch kein Konstrukteurs-Bonus.</li>':'')+'<li>Zum Start gibt es einmalig ein Startgeld nach dem WM-Stand.</li><li>Nur Spielgeld: nichts einzahlen, nichts auszahlen.</li></ul></section>'+
    '<section class="panel"><h3>Ausgeben</h3><ul><li>Börse mit Sponsor-Aktien und dem Formel 1 ETF, neue Kurse alle 2,5 Minuten, Dividenden jede Woche nach dem Rennwochenende.</li><li>Villen, Autos und Uhren im Shop.</li><li>Größeres Haus = größerer Trophäenschrank und Garage.</li></ul></section></div></details>';
}

/* ---------- Trophäenschrank (weiß, im Stil eines F1-Driver-Hubs) ---------- */
function shelfItem(key){
  if(key.indexOf('t:')===0||key.indexOf('m:')===0){var w=null;WINS.forEach(function(x){if(x.key===key&&x.n===(V.visit||ME))w=x;});if(!w)WINS.forEach(function(x){if(x.key===key)w=x;});return w?{src:img(w.img),l:w.l,sub:w.sub,gold:w.gold,med:w.medal}:null;}
  var wa=byId(WATCHES,key.slice(2));return wa?{src:img('w_'+wa.id),l:wa.n,sub:'Uhr aus dem Tresor',w:1}:null;
}
function visitSel(){var o=DRV.filter(function(d){return d.n!==ME;});
  return '<div class="visit"><span class="muted" style="font-size:13px">Schrank ansehen von</span><select id="visitSel"><option value="">'+(ME?'mir selbst':'– Fahrer wählen –')+'</option>'+o.map(function(d){return '<option'+(V.visit===d.n?' selected':'')+'>'+esc(d.n)+'</option>';}).join('')+'</select></div>';}
function vHub(){
  var who=V.visit||ME;
  var h='<div class="sec-head"><div><p class="eyebrow">Mein Bereich</p><h2>Trophäen</h2></div>'+visitSel()+'</div>';
  if(!who)return h+'<div class="panel"><p class="muted" style="margin:0">Melde dich an oder wähle oben einen Fahrer aus, um seinen Trophäenschrank zu sehen.</p></div>'+vCatalog();
  var mine=!V.visit,keys,c,acc;
  if(mine){syncShelf();keys=P.life.shelf;c=cap();acc=P.life.acc;}else{keys=myTrophies(who).map(function(w){return w.key;});c={rows:Math.max(BASE.rows,Math.ceil(keys.length/BASE.cols)),cols:BASE.cols};acc='glas';}
  var tro=myTrophies(who),wins=tro.filter(function(w){return !w.gold&&!w.medal&&!w.wm;}).length,titles=tro.filter(function(w){return w.gold;}).length,meds=tro.filter(function(w){return w.medal;}).length,rows='',th=ls('gfl-bereich-cab')||'schwarz',THS=[['schwarz','Schwarz'],['graphit','Graphit'],['grau','Grau'],['weiss','Weiß']];
  for(var r=0;r<c.rows;r++){var cells='';for(var k=0;k<c.cols;k++){var i=r*c.cols+k,key=keys[i],it=key&&shelfItem(key);
    if(!it){cells+=mine&&ME?'<div class="cub empty pick" data-a="pickslot" data-id="'+i+'" title="Platz belegen"><span>+ Frei</span></div>':'<div class="cub empty"><span>Frei</span></div>';continue;}
    cells+='<div class="cub'+(it.gold?' gold':'')+(it.w?' w':'')+(it.med?' med':'')+'">'+(V.edit&&mine?'<div class="sedit"><button data-a="mv" data-id="'+i+':-1" title="nach links">◀</button><button data-a="mv" data-id="'+i+':1" title="nach rechts">▶</button><button data-a="unshelf" data-id="'+esc(key)+'" title="ins Lager">✕</button></div>':'')+
      '<img src="'+it.src+'" alt="'+esc(it.l)+'"><div class="cap"><b>'+esc(it.l)+'</b><small>'+esc(it.sub)+'</small></div></div>';}
    rows+='<div class="cab-row" style="grid-template-columns:repeat('+c.cols+',minmax(0,1fr))">'+cells+'</div>';}
  var hs=mine?home():null;
  h+='<div class="hub acc-'+acc+(th!=='weiss'?' dark th-'+th:'')+'"><div class="hub-hd"><div><p class="kick">GFL Driver Hub</p><h2>'+esc(who)+'</h2><p class="meta">'+(hs?esc(hs.n)+' · ':'')+'Schrank mit '+(c.rows*c.cols)+' Plätzen</p></div>'+
    '<div class="hub-stats"><div><b>'+wins+'</b><span>Siege</span></div><div><b>'+meds+'</b><span>Medaillen</span></div><div><b>'+titles+'</b><span>Titel</span></div>'+
    '<div class="sw-row" title="Farbe des Schranks">'+THS.map(function(x){return '<button class="sw sw-'+x[0]+(th===x[0]?' on':'')+'" data-a="cabth" data-id="'+x[0]+'" title="'+x[1]+'" aria-label="Schrank '+x[1]+'"></button>';}).join('')+'</div></div></div><div class="cab">'+rows+'</div>';
  if(mine)h+='<div class="hub-ft"><div class="chips">'+ACCS.map(function(a){return '<button class="chip'+(acc===a[0]?' on':'')+'" data-a="acc" data-id="'+a[0]+'">'+a[1]+'</button>';}).join('')+'</div><button class="btn '+(V.edit?'gold':'')+'" data-a="edit">'+(V.edit?'Fertig':'Anordnung ändern')+'</button></div>';
  h+='</div>';
  if(mine){var lager=P.life.lager.slice();P.life.watches.forEach(function(id){var k='w:'+id;if(P.life.shelf.indexOf(k)<0&&lager.indexOf(k)<0)lager.push(k);});
    var full=shelfN()>=c.rows*c.cols;
    if(lager.length)h+='<section class="panel" style="margin-top:18px"><h3>Im Lager ('+lager.length+')</h3><div class="lager">'+lager.map(function(k){var it=shelfItem(k);return it?'<div class="it"><img src="'+it.src+'" alt=""><div>'+esc(it.l)+'</div><button class="btn sec" style="margin-top:6px;padding:4px 10px;font-size:12px" data-a="shelf" data-id="'+esc(k)+'"'+(full?' disabled title="Schrank voll"':'')+'>In den Schrank</button></div>':'';}).join('')+'</div>'+(full?'<p class="note">Der Schrank ist voll. Ein größeres Haus bringt mehr Platz.</p>':'')+'</section>';
    if(!tro.length)h+='<p class="note">Noch keine Trophäe? Gewinn ein Rennen, dann steht die Trophäe dieses Grand Prix automatisch hier.</p>';}
  return h+vCatalog();
}
/* Auswahlfenster für einen freien Schrankplatz: alles, was man je gewonnen hat (und Uhren aus dem Tresor) */
function pickSlot(si){
  var L=P.life,on={};L.shelf.forEach(function(k){if(k)on[k]=1;});
  var all=myTrophies(ME).map(function(w){return w.key;});L.watches.forEach(function(id){all.push('w:'+id);});
  var free=all.filter(function(k){return !on[k];}),G=[['Pokale',function(k){var it=shelfItem(k);return k.indexOf('t:')===0&&it&&!it.gold;}],['Titel',function(k){var it=shelfItem(k);return it&&it.gold;}],['Medaillen',function(k){return k.indexOf('m:')===0;}],['Uhren',function(k){return k.indexOf('w:')===0;}]];
  var h='<button class="back" style="margin:0 0 6px auto" data-a="close">Schließen ✕</button><h2 class="pick-h">Platz '+(si+1)+' belegen</h2><p class="lead pick-l">Wähle, was hier stehen soll. Angezeigt wird alles, was du gewonnen hast und gerade nicht im Schrank steht.</p>';
  if(!free.length)h+='<p class="muted">Alles, was du gewonnen hast, steht schon im Schrank. Mit „Anordnung ändern“ kannst du Plätze tauschen.</p>';
  G.forEach(function(g){var ks=free.filter(g[1]);if(!ks.length)return;
    h+='<p class="eyebrow pick-g">'+g[0]+' ('+ks.length+')</p><div class="pick-grid">'+ks.map(function(k){var it=shelfItem(k);return it?'<button class="pick-it'+(it.gold?' gold':'')+'" data-a="slotset" data-id="'+esc(si+'|'+k)+'"><img src="'+it.src+'" alt="" loading="lazy"><b>'+esc(it.l)+'</b><small>'+esc(it.sub)+'</small></button>':'';}).join('')+'</div>';});
  document.getElementById('ov').innerHTML='<div class="ov"><div class="ob pick-ob">'+h+'</div></div>';
}
function vCatalog(){
  var races=sortedRaces(SEA);
  return '<section class="panel" style="margin-top:18px"><h3>Trophäen '+esc(SEA.name)+'</h3><p class="note" style="margin:-4px 0 12px">Wer ein Rennen gewinnt, bekommt die Trophäe dieses Grand Prix, der Weltmeister die WM-Trophäe. Die Bilder sind KI-generiert und den echten Trophäen nachempfunden.</p><div class="tcat">'+
    races.map(function(r){var w=null;WINS.forEach(function(x){if(x.key==='t:'+SEA.id+':'+r.id)w=x;});var k=troKey(r);
      return '<div class="'+(w?'':'open')+'"><img src="'+img('t_'+k)+'" alt="" loading="lazy"><b>'+esc(r.short||r.name)+'</b>'+(w?esc(w.n):'noch offen')+'</div>';}).join('')+
    '<div class="'+(WINS.some(function(x){return x.img==='t_wdc';})?'':'open')+'"><img src="'+img('t_wdc')+'" alt="" loading="lazy"><b>Weltmeister</b>'+esc((WINS.filter(function(x){return x.img==='t_wdc';})[0]||{}).n||'am Saisonende')+'</div>'+
    '<div class="'+(WINS.some(function(x){return x.img==='t_wcc';})?'':'open')+'"><img src="'+img('t_wcc')+'" alt="" loading="lazy"><b>Konstrukteure</b>'+(WINS.some(function(x){return x.img==='t_wcc';})?'Meisterteam':'am Saisonende')+'</div></div></section>';
}

/* ---------- Zuhause, Garage, Tresor, Shop ---------- */
/* ---------- Andere Fahrer: öffentliche Profile; Überweisen + fremde Häuser brauchen den Server ---------- */
function vDrivers(){
  var sel=V.dsel&&D(V.dsel);
  var h='<div class="sec-head"><div><p class="eyebrow">Mein Bereich</p><h2>Fahrer</h2><p class="muted" style="margin:6px 0 0">Alle GFL-Fahrer: Team, Marktwert, Punkte und Trophäen. Antippen für das Profil.</p></div></div><div class="dgrid">'+
    DRV.map(function(d){var t=T(d.t0)||{color:'#4A505C',name:'ohne Team'};return '<button class="dcard'+(sel&&sel.n===d.n?' on':'')+'" style="--tc:'+t.color+'" data-a="dsel" data-id="'+esc(d.n)+'"><span class="ava" style="--tc:'+t.color+'">'+ini(d.n)+'</span><span><b>'+esc(d.n)+(d.n===ME?' (du)':'')+'</b><small>'+esc(t.name)+' · '+fmtP(d.w)+' Mio. € · '+fmtP(d.pts)+' Pkt.</small></span></button>';}).join('')+'</div>';
  if(sel){var t=T(sel.t0)||{color:'#4A505C',name:'ohne Team'},tro=myTrophies(sel.n),w=tro.filter(function(x){return !x.gold&&!x.medal;}),m=tro.filter(function(x){return x.medal;}),g=salary(sel),nt=T(sel.t);
    h+='<section class="panel prof dprof" id="dprof" style="--tc:'+t.color+'"><div class="prof-name"><span class="ava" style="--tc:'+t.color+'">'+ini(sel.n)+'</span><div><b>'+esc(sel.n)+'</b><span class="muted">'+esc(t.name)+(nt&&sel.t!==sel.t0?' · nächste Saison '+esc(nt.name):'')+'</span></div></div>'+
      '<div class="dstats"><div><span>Marktwert</span><b>'+fmtP(sel.w)+' Mio. €</b></div><div><span>WM-Punkte</span><b>'+fmtP(sel.pts)+'</b></div><div><span>Siege</span><b>'+w.length+'</b></div><div><span>Medaillen</span><b>'+m.length+'</b></div><div><span>Festgehalt</span><b>'+(SEA.noSalary?'–':mio(fixSal(sel).sum))+'</b></div></div>'+
      (tro.length?'<p class="eyebrow">Trophäen &amp; Medaillen</p><div class="dmini">'+tro.map(function(x){return '<img src="'+img(x.img)+'" alt="" title="'+esc(x.l+' · '+x.sub)+'">';}).join('')+'</div>':'<p class="muted">Noch keine Trophäen.</p>')+
      '<div class="tbtns" style="max-width:520px"><button class="btn" data-a="visit" data-id="'+esc(sel.n)+'">Trophäenschrank ansehen</button>'+(sel.n!==ME?'<button class="btn sec" data-a="tabsel" data-id="'+esc((STOCKS.filter(function(x){return x.team&&x.id===sel.t0;})[0]||STOCKS[0]).tk)+'">'+(T(sel.t0)?'Anteile '+esc(T(sel.t0).name)+' kaufen':'Team-Anteile kaufen')+'</button>':'')+'</div>'+
      (function(){var pr=PROFILES[sel.n],x='',cars=(pr&&pr.cars)||[],wa=(pr&&pr.watches)||[];
        if(pr&&pr.house){var hh=byId(HOUSES,pr.house);if(hh)x+='<div class="house-hero" style="height:230px;margin-top:14px;background-image:url('+img('h_'+hh.id+'_ext')+')"><div class="room-tag"><b>'+esc(hh.n)+'</b><small>'+esc(sel.n)+' wohnt hier</small></div></div>';}
        if(cars.length)x+='<p class="eyebrow" style="margin-top:12px">Garage ('+cars.length+')</p><div class="dmini">'+cars.map(function(c){var cc=byId(CARS,c);return cc?'<img src="'+img('c_'+c)+'" alt="" title="'+esc(cc.n)+'" style="height:58px">':'';}).join('')+'</div>';
        if(wa.length)x+='<p class="eyebrow" style="margin-top:12px">Uhren ('+wa.length+')</p><div class="dmini">'+wa.map(function(c){var w=byId(WATCHES,c);return w?'<img src="'+img('w_'+w.id)+'" alt="" title="'+esc(w.n)+'" style="height:58px">':'';}).join('')+'</div>';
        var pa=sel.n===ME&&P?P.ach:pr&&pr.ach;if(pa){var ak=ACHL.filter(function(a){return pa[a.id];}).sort(function(a,b){return 'psgb'.indexOf(a.t)-'psgb'.indexOf(b.t);});if(ak.length)x+='<p class="eyebrow" style="margin-top:12px">Erfolge ('+ak.length+' von '+ACHL.length+')</p><div class="ach-row sm">'+ak.slice(0,12).map(function(a){return badge(a,true);}).join('')+'</div>';}
        if(pr&&pr.gold)x+='<p class="muted" style="margin-top:10px">Im Tresor: <b style="color:#ffe08a">'+pr.gold+' Goldbarren</b></p>';
        if(!pr)x+='<p class="muted" style="margin-top:12px">'+esc(sel.n)+' hat „Mein Bereich“ noch nicht genutzt.</p>';else if(!pr.house&&!cars.length)x+='<p class="muted" style="margin-top:12px">Noch keine Villa und keine Autos.</p>';
        if(sel.n!==ME)x+=ME&&ONLINE?'<div class="lockbox" style="margin-top:14px"><h3 style="margin-bottom:8px">Geld überweisen</h3><div class="qty"><input id="tamt" type="number" min="1" step="1" placeholder="Betrag in €" inputmode="numeric"><input id="tnote" type="text" maxlength="120" placeholder="Nachricht (optional)" style="flex:1;min-width:150px;background:var(--bg);border:1px solid var(--line);border-radius:5px;padding:7px 10px"></div><button class="btn gold" data-a="send" data-id="'+esc(sel.n)+'">An '+esc(sel.n)+' überweisen</button><p class="note">Kommt sofort an, auch wenn '+esc(sel.n)+' gerade nicht online ist. Dein Konto: '+eur(Math.round(P.cash))+'</p></div>':'<p class="note">Zum Überweisen bitte anmelden.</p>';
        return x;})()+'</section>';}
  return h;
}
function needMe(){return '<div class="panel"><h3>Nur mit Fahrer-Account</h3><p class="muted" style="margin:0 0 10px">Melde dich mit deinem Zugangscode an.</p><button class="btn" data-a="who">Anmelden</button></div>';}
function vHome(){
  if(!ME)return needMe();
  var h=home(),c=cap(),L=P.life,bays='';
  for(var i=0;i<c.gar;i++){var car=L.cars[i]&&byId(CARS,L.cars[i]);bays+=car?'<div class="bay"><img src="'+img('c_'+car.id)+'" alt=""><b>'+esc(car.n)+'</b><a class="btn bay-race" href="rennspiel3d/?auto='+car.id+'">'+ico('flag')+' Auf die Rennstrecke</a><button class="btn sec" style="margin-top:8px;padding:4px 10px;font-size:12px" data-a="sell" data-id="c:'+car.id+'">Verkaufen ('+eur(Math.round(car.p*0.8))+')</button></div>':'<div class="bay free">Freier Stellplatz</div>';}
  var x='<div class="sec-head"><div><p class="eyebrow">Mein Bereich</p><h2>Zuhause &amp; Garage</h2></div></div>';
  x+=h?'<div class="house-hero" style="background-image:url('+img('h_'+h.id+'_ext')+')"><div class="room-tag"><b>'+esc(h.n)+'</b><small>'+esc(h.d)+'</small></div></div>':
    '<div class="panel"><h3>Noch kein Haus</h3><p class="muted" style="margin:0 0 10px">Deine Trophäen stehen im Driver Hub. Mit einer Villa bekommst du einen größeren Schrank und mehr Garagenplätze.</p><button class="btn" data-a="goshop" data-id="house">Villen ansehen</button></div>';
  if(L.houses.length){var hv=0;x+='<h3 class="pen-h" style="margin-top:22px">Immobilien · '+L.houses.length+(L.houses.length>1?' Häuser':' Haus')+'</h3><div class="bays">'+L.houses.map(function(id){var hh=byId(HOUSES,id),v=hVal(id),g=v-hh.p;hv+=v;
    return '<div class="bay"><img src="'+img('h_'+id+'_ext')+'" alt="" style="width:100%;height:110px;object-fit:cover;border-radius:6px"><b>'+esc(hh.n)+'</b><small class="muted">Wert '+eur(v)+' · <span class="'+(g>=0?'up':'dn')+'">'+(g>=0?'+':'')+eur(g)+'</span></small><div class="tbtns" style="margin-top:8px">'+(L.house===id?'<span class="owned">Du wohnst hier</span>':'<button class="btn sec" style="padding:4px 10px;font-size:12px" data-a="moveto" data-id="'+id+'">Einziehen</button>')+'<button class="btn sec" style="padding:4px 10px;font-size:12px" data-a="hsell" data-id="'+id+'">Verkaufen ('+eur(Math.round(v*0.95))+')</button></div></div>';}).join('')+'</div>'+
    '<p class="note">Häuser sind eine Wertanlage: Sie steigen mit der Zeit im Wert (etwa 0,5 % pro Woche, höchstens +60 %) und schwanken leicht. Beim Verkauf gehen 5 % an Makler und Notar.</p>';}
  x+='<p style="margin-top:12px"><button class="btn gold" data-a="tab" data-id="vault">Gold kaufen · zum Tresor</button></p>';
  x+='<h3 class="pen-h" style="margin-top:22px">Garage · '+L.cars.length+' von '+c.gar+' Plätzen</h3><div class="garage"><div class="bays">'+bays+'</div></div><p style="margin-top:14px"><button class="btn" data-a="goshop" data-id="car">Zum Autohaus</button></p>';var ex=L.extras||[];x+='<h3 class="pen-h" style="margin-top:22px">Extras</h3>'+(ex.length?'<div class="bays">'+ex.map(function(id){var e=byId(EXTRAS,id);return '<div class="bay"><img src="'+img('x_'+e.id)+'" alt=""><b>'+esc(e.n)+'</b><button class="btn sec" style="margin-top:8px;padding:4px 10px;font-size:12px" data-a="sell" data-id="x:'+e.id+'">Verkaufen ('+eur(Math.round(e.p*0.8))+')</button></div>';}).join('')+'</div>':'<p class="muted">Noch keine Extras. Rennsimulator, Hubschrauber, Yacht oder Privatjet gibt es im Shop.</p>')+'<p style="margin-top:14px"><button class="btn" data-a="goshop" data-id="extra">Extras ansehen</button></p>';
  return x;
}
function vBtc(){var B=P.btc||{n:0,cost:0},bp=btcPrice(),a=aHist('BTC'),b30=bp/a[Math.max(0,a.length-31)]-1,bn=B.n,bq=V.bq||1;
  return '<section class="panel"><h3>Bitcoin kaufen &amp; verkaufen</h3><div class="det-head"><div><p class="eyebrow">Kurs je Bitcoin</p><b style="font-family:var(--f-display);font-size:30px">'+eur(bp)+'</b></div><div class="'+(b30>=0?'up':'dn')+'" style="font-weight:700;align-self:center">'+pct(b30)+' in 30 Tagen</div></div>'+aspark(a,bp,'#f7931a')+
    '<div class="qty"><input id="bq" type="number" min="0.01" step="0.01" value="'+bq+'" inputmode="decimal"><button data-a="bq" data-id="0.1">0,1</button><button data-a="bq" data-id="1">1</button><button data-a="bq" data-id="5">5</button><button data-a="bq" data-id="max">Max</button></div>'+
    '<div class="sum"><div><span>In der Wallet</span><b>'+btcFmt(bn)+' BTC</b></div><div><span>Gewinn/Verlust</span><b class="'+(bn*bp-B.cost>=0?'up':'dn')+'">'+(bn?eur(Math.round(bn*bp-B.cost)):'–')+'</b></div></div>'+
    '<div class="tbtns"><button class="btn gold" data-a="bbuy">Bitcoin kaufen</button><button class="btn" data-a="bsell"'+(bn?'':' disabled')+'>Verkaufen</button></div><p class="note">Bitcoin schwankt deutlich stärker als Gold, neuer Kurs alle 30 Sekunden. Nur Spielgeld, kein echter Bitcoin.</p></section>';}
function vVault(){
  if(!ME)return needMe();var G=P.gold||{n:0,cost:0},gp=goldPrice(),a=goldHist(),g30=gp/a[Math.max(0,a.length-31)]-1,n=G.n,show=Math.min(n,60),bars='';
  var rows=[12,11,10,9,8,7,3];var k=0,stack='';rows.forEach(function(w,ri){if(k>=show)return;var c=Math.min(w,show-k);k+=c;var row='';for(var i=0;i<c;i++)row+='<i class="bar"></i>';stack='<div class="brow" style="z-index:'+(10-ri)+'">'+row+'</div>'+stack;});
  var wv=P.life.watches.reduce(function(s,id){return s+byId(WATCHES,id).p;},0),gq=V.gq||1;
  var h='<div class="sec-head"><div><p class="eyebrow">Mein Bereich</p><h2>Tresor</h2><p class="muted" style="margin:6px 0 0">Gold '+eur(n*gp)+' · Bitcoin '+eur(Math.round(btcVal()))+' · Uhren '+eur(wv)+'</p></div><div class="upd">Nächster Gold- und Bitcoin-Kurs in <b id="gcd">'+gcd()+'</b><br><span style="letter-spacing:.04em;text-transform:none;font-family:var(--f-body);font-weight:400">Börse: nächstes Kurs-Update in <b id="cd">'+cd()+'</b></span></div></div>';
  h+='<div class="vroom"><div class="vr-wall"><div class="vr-door"><span></span></div></div><div class="vr-floor"></div>'+
    '<div class="vr-pallet">'+(n?stack:'<p class="vr-empty">Noch kein Gold. Kauf deinen ersten Barren!</p>')+'</div>'+(n>show?'<div class="vr-more">+ '+(n-show)+' weitere Barren</div>':'')+
    '<div class="vr-tag"><b>'+n+' × 1 kg Gold</b><small>999,9 Feingold · Wert '+eur(n*gp)+'</small></div></div>';
  h+='<div class="grid2" style="margin-top:18px"><section class="panel"><h3>Gold kaufen &amp; verkaufen</h3><div class="det-head"><div><p class="eyebrow">Kurs je 1-kg-Barren</p><b style="font-family:var(--f-display);font-size:30px">'+eur(gp)+'</b></div><div class="'+(g30>=0?'up':'dn')+'" style="font-weight:700;align-self:center">'+pct(g30)+' in 30 Tagen</div></div>'+aspark(a,gp,'#e6c879')+
    '<div class="qty"><input id="gq" type="number" min="1" step="1" value="'+gq+'" inputmode="numeric"><button data-a="gq" data-id="1">1</button><button data-a="gq" data-id="5">5</button><button data-a="gq" data-id="10">10</button><button data-a="gq" data-id="max">Max</button></div>'+
    '<div class="sum"><div><span>Im Tresor</span><b>'+n+' Barren</b></div><div><span>Gewinn/Verlust</span><b class="'+(n*gp-G.cost>=0?'up':'dn')+'">'+(n?eur(Math.round(n*gp-G.cost)):'–')+'</b></div></div>'+
    '<div class="tbtns"><button class="btn gold" data-a="gbuy">Barren kaufen</button><button class="btn" data-a="gsell"'+(n?'':' disabled')+'>Verkaufen</button></div><p class="note">Gold steigt langfristig und schwankt wenig, neuer Kurs alle 30 Sekunden. Nur Spielgeld.</p></section>'+vBtc()+'</div>'+
    '<section class="panel" style="margin-top:18px"><h3>Uhren im Tresor</h3>'+vWatchList()+'</section>';
  return h;
}
function vWatchList(){
  var L=P.life;
  return ''+
    (L.watches.length?'<div class="vault">'+L.watches.map(function(id){var w=byId(WATCHES,id),on=L.shelf.indexOf('w:'+id)>=0;return '<div class="vcase"><img src="'+img('w_'+id)+'" alt=""><b>'+esc(w.n)+'</b><small>'+eur(w.p)+'</small><div class="tbtns"><button class="btn sec" style="padding:5px 8px;font-size:12px" data-a="'+(on?'unshelf':'shelf')+'" data-id="w:'+id+'">'+(on?'Aus dem Schrank':'In den Schrank')+'</button><button class="btn sec" style="padding:5px 8px;font-size:12px" data-a="sell" data-id="w:'+id+'">Verkaufen</button></div></div>';}).join('')+'</div>'
    :'<div class="panel"><p class="muted" style="margin:0">Der Tresor ist leer.</p><button class="btn" style="margin-top:10px" data-a="goshop" data-id="watch">Zum Juwelier</button></div>');
}
function vShop(){
  var cat=V.cat,list=cat==='house'?HOUSES:cat==='car'?CARS:cat==='extra'?EXTRAS:WATCHES,L=P&&P.life;if(L&&!L.extras)L.extras=[];
  var h='<div class="sec-head"><div><p class="eyebrow">Mein Bereich · nur Spielgeld</p><h2>Shop</h2></div><div class="chips"><button class="chip'+(cat==='house'?' on':'')+'" data-a="cat" data-id="house">Villen</button><button class="chip'+(cat==='car'?' on':'')+'" data-a="cat" data-id="car">Autos</button><button class="chip'+(cat==='watch'?' on':'')+'" data-a="cat" data-id="watch">Uhren</button><button class="chip'+(cat==='extra'?' on':'')+'" data-a="cat" data-id="extra">Extras</button></div></div><div class="cards">';
  list.forEach(function(x){
    var own=L&&(cat==='house'?L.houses.indexOf(x.id)>=0:cat==='car'?L.cars.indexOf(x.id)>=0:cat==='extra'?L.extras.indexOf(x.id)>=0:L.watches.indexOf(x.id)>=0),act='';
    if(!L)act='<button class="btn sec" data-a="who">Anmelden</button>';
    else if(cat==='house'&&own)act=L.house===x.id?'<span class="owned">Du wohnst hier</span>':'<button class="btn sec" data-a="moveto" data-id="'+x.id+'">Einziehen</button>';
    else if(own)act='<span class="owned">Gehört dir</span>';
    else act='<button class="btn green" data-a="buy" data-id="'+cat+':'+x.id+'"'+(P.cash<x.p?' disabled title="Zu wenig Geld"':'')+'>Kaufen</button>';
    var info=cat==='house'?'Trophäenschrank '+x.rows*x.cols+' Plätze · Garage '+x.gar+' Autos':cat==='car'?'Braucht einen freien Garagenplatz':cat==='extra'?'Gehört zu deinem Zuhause':'Kommt in den Tresor, kann in den Schrank';
    h+='<div class="card"><div class="ph'+(cat==='house'?' photo':'')+'"><img src="'+img((cat==='house'?'h_':cat==='car'?'c_':cat==='extra'?'x_':'w_')+x.id+(cat==='house'?'_ext':''))+'" alt="" loading="lazy"></div><div class="bd"><b>'+esc(x.n)+'</b><small>'+(x.d?esc(x.d)+'<br>':'')+info+'</small><div class="pr"><b>'+eur(x.p)+'</b>'+act+'</div></div></div>';
  });
  return h+'</div><p class="note">Bezahlt wird vom Konto (Gehalt und Börsengewinne). Verkaufen bringt 80 % zurück. Alle Bilder sind KI-generiert.</p>';
}

/* ---------- Fahrerwetten: Quoten per Simulation (Marktwerte + WM-Stand), Auszahlung inkl. Einsatz ---------- */
var RANGES=[['1-1','Platz 1'],['1-3','Platz 1–3'],['4-6','Platz 4–6'],['7-10','Platz 7–10'],['11-99','Platz 11 oder schlechter']];
var SIM=null;
function nextRace(){var rs=sortedRaces(SEA);for(var i=0;i<rs.length;i++)if(!done(rs[i]))return rs[i];return null;}
function drawOrder(items,wt,r){var pool=items.slice(),out=[];while(pool.length){var tot=0,i;for(i=0;i<pool.length;i++)tot+=wt(pool[i]);var x=r()*tot;for(i=0;i<pool.length-1;i++){x-=wt(pool[i]);if(x<=0)break;}out.push(pool.splice(i,1)[0]);}return out;}
function sims(){
  if(SIM)return SIM;var r=rng(hash('wetten:'+(nextRace()||{}).id+':'+SEA.id)),field=DRV.filter(function(d){return d.t0;}),pts=SEA.points||[25,18,15,12,10,8,6,4,2,1];
  function wt(d){return Math.pow(d.w+6,2.2);}
  var race={},wdc={},wcc={},left=sortedRaces(SEA).filter(function(x){return !done(x);}).length,N=2500,M=1200;
  field.forEach(function(d){race[d.n]=new Array(field.length+1).fill(0);wdc[d.n]=new Array(field.length+1).fill(0);});
  for(var k=0;k<N;k++)drawOrder(field,wt,r).forEach(function(d,i){race[d.n][i+1]++;});
  TEAMS.forEach(function(t){wcc[t.id]=new Array(TEAMS.length+1).fill(0);});
  for(k=0;k<M;k++){var tot={},tt={};field.forEach(function(d){tot[d.n]=d.pts;});TEAMS.forEach(function(t){tt[t.id]=t.tp;});
    for(var j=0;j<left;j++)drawOrder(field,wt,r).forEach(function(d,i){var p=+pts[i]||0;tot[d.n]+=p;if(tt[d.t0]!=null)tt[d.t0]+=p;});
    field.slice().sort(function(a,b){return tot[b.n]-tot[a.n];}).forEach(function(d,i){wdc[d.n][i+1]++;});
    TEAMS.slice().sort(function(a,b){return tt[b.id]-tt[a.id];}).forEach(function(t,i){wcc[t.id][i+1]++;});}
  SIM={race:race,wdc:wdc,wcc:wcc,N:N,M:M,left:left,field:field};return SIM;
}
function betProb(type,who,lo,hi){var s=sims(),tab=type==='race'?s.race:type==='wdc'?s.wdc:s.wcc,n=type==='race'?s.N:s.M,row=tab[who];if(!row)return 0;var c=0;for(var i=lo;i<=Math.min(hi,row.length-1);i++)c+=row[i];return c/n;}
function betOdds(p){return p<=0.004?60:Math.max(1.05,Math.min(60,Math.round(0.9/p*100)/100));}
function settleBets(){
  if(!P||!P.bets)return;var allDone=sortedRaces(SEA).every(done);
  P.bets.forEach(function(b){if(b.st||(b.sea&&b.sea!==SEA.id))return;var pos=null;
    if(b.type==='race'){var r=null;SEA.races.forEach(function(x){if(x.id===b.race)r=x;});if(!r||!done(r))return;var d=D(b.who),x=d&&resOf(r,d.id);pos=x&&!x.s&&x.p?x.p:99;}
    else if(b.sea===SEA.id&&allDone){if(b.type==='wdc')driverRows(SEA).forEach(function(rw,i){if(dName(SEA,rw.id)===b.who)pos=i+1;});else teamRows(SEA).forEach(function(rw,i){if(rw.id===b.who)pos=i+1;});if(pos==null)pos=99;}
    else return;
    b.pos=pos;b.at=Date.now();b.st=pos>=b.lo&&pos<=b.hi?'win':'lost';
    if(b.st==='win')money(Math.round(b.stake*b.odds),'Wette gewonnen: '+b.label);});
  save();
}
function vBets(){
  if(!ME)return needMe();
  var B=V.bet||(V.bet={type:'race',who:'',rg:'1-3',stake:100000}),nr=nextRace(),allDone=!nr;
  if(B.type==='wcc'&&SEA.noTeams)B.type='race';
  var lr=B.rg.split('-'),lo=+lr[0],hi=+lr[1];
  var opts=(B.type==='wcc'?TEAMS.map(function(t){return [t.id,t.name,t.color,''];}):sims().field.map(function(d){var t=T(d.t0)||{color:'#4A505C',name:''};return [d.n,d.n,t.color,t.name];}))
    .map(function(o){var p=betProb(B.type,o[0],lo,hi);return {id:o[0],n:o[1],c:o[2],tn:o[3],p:p,odds:betOdds(p)};}).sort(function(a,b){return a.odds-b.odds||(a.n<b.n?-1:1);});
  if(!B.who||!opts.some(function(o){return o.id===B.who;}))B.who=opts[0]&&opts[0].id;
  var sel=opts.filter(function(o){return o.id===B.who;})[0]||{n:'',p:0,odds:1},closed=B.type==='race'?!nr:allDone;
  var bets=P.bets||[],open=bets.filter(function(b){return !b.st;}),fin=bets.filter(function(b){return b.st;}),won=fin.filter(function(b){return b.st==='win';});
  var stOpen=open.reduce(function(s,b){return s+b.stake;},0),bil=won.reduce(function(s,b){return s+Math.round(b.stake*b.odds);},0)-fin.reduce(function(s,b){return s+b.stake;},0);
  var types=[['race','flag','Nächstes Rennen',nr?(nr.name||''):'kein Rennen offen'],['wdc','trophy','Fahrer-WM',SEA.name],['wcc','shirt','Konstrukteurs-WM',SEA.name]].filter(function(o){return o[0]!=='wcc'||!SEA.noTeams;});
  var tname=types.filter(function(o){return o[0]===B.type;})[0][2],rname=(RANGES.filter(function(o){return o[0]===B.rg;})[0]||['',''])[1];
  var cell=function(ic,lb,v,sub){return '<div class="cb-c"><span class="cb-l">'+ico(ic)+lb+'</span><b>'+v+'</b><small>'+sub+'</small></div>';};
  var brow=function(b){var w=b.st==='win',l=b.st==='lost';return '<div class="cb-ln"><span class="cb-qi sm '+(w?'ok':l?'red':'gold')+'">'+ico(w?'check':l?'x':'dices')+'</span><span class="t">'+esc(b.label)+'<small class="muted">'+eur(b.stake)+' zu '+oddsS(b.odds)+(b.pos?' · '+(b.pos===99?'nicht gewertet':'Platz '+b.pos):'')+'</small></span>'+
    '<b class="'+(w?'up':l?'dn':'')+'">'+(w?'+ '+eur(Math.round(b.stake*b.odds)):l?'− '+eur(b.stake):'<small class="muted">bis zu</small> '+eur(Math.round(b.stake*b.odds)))+'</b></div>';};
  var h='<div class="sec-head"><div><p class="eyebrow">Mein Bereich · nur Spielgeld</p><h2>Wetten</h2></div></div>';
  h+='<div class="bt-stats">'+cell('timer','Offene Wetten',open.length,open.length?eur(stOpen)+' im Spiel':'gerade nichts offen')+
    cell('check','Gewonnen',won.length+' von '+fin.length,fin.length?Math.round(won.length/fin.length*100)+' % Trefferquote':'noch nichts ausgewertet')+
    cell('wallet','Bilanz','<span class="'+(bil>=0?'up':'dn')+'">'+(bil>=0?'+ ':'− ')+eur(Math.abs(bil))+'</span>','Gewinne minus Einsätze')+'</div>';
  h+='<div class="bt-grid"><section class="panel cb-card" style="--c:var(--red)"><h3>'+ico('dices')+'Neue Wette</h3>'+
    '<p class="bt-step"><span>1</span>Worauf wettest du?</p><div class="bt-seg">'+types.map(function(o){return '<button class="'+(B.type===o[0]?'on':'')+'" data-a="btype" data-id="'+o[0]+'">'+ico(o[1])+'<span><b>'+esc(o[2])+'</b><small>'+esc(o[3])+'</small></span></button>';}).join('')+'</div>'+
    '<p class="bt-step"><span>2</span>Dein Tipp</p><div class="bt-pills">'+RANGES.map(function(o){return '<button class="'+(B.rg===o[0]?'on':'')+'" data-a="brg" data-id="'+o[0]+'">'+esc(o[1])+'</button>';}).join('')+'</div>'+
    '<p class="bt-step"><span>3</span>'+(B.type==='wcc'?'Team':'Fahrer')+' wählen<small class="muted">Chance und Quote für „'+esc(rname)+'“</small></p><div class="bt-list">'+opts.map(function(o){
      return '<button class="bt-o'+(o.id===B.who?' on':'')+'" style="--tc:'+o.c+'" data-a="bwho" data-id="'+esc(o.id)+'"><i></i><span><b>'+esc(o.n)+(o.n===ME?' (du)':'')+'</b>'+(o.tn?'<small>'+esc(o.tn)+'</small>':'')+'</span><span class="bt-p">'+(o.p*100).toLocaleString('de-DE',{maximumFractionDigits:1})+' %</span><span class="bt-od">'+oddsS(o.odds)+'</span></button>';}).join('')+'</div>'+
    '<p class="bt-step"><span>4</span>Einsatz</p><div class="bt-stake"><input class="bet-f" data-k="stake" type="number" min="1000" step="1000" value="'+B.stake+'" inputmode="numeric">'+[10000,100000,500000,1000000].map(function(v){return '<button class="'+(B.stake===v?'on':'')+'" data-a="bstake" data-id="'+v+'">'+mio(v)+'</button>';}).join('')+'</div>'+
    '<div class="bt-slip"><p class="eyebrow" style="margin:0 0 4px">Dein Wettschein</p><div class="bt-slip-t"><b>'+esc(sel.n)+'</b> · '+esc(rname)+' · '+esc(tname)+'</div>'+
    '<div class="bet-q"><div><span>Chance</span><b>'+(sel.p*100).toLocaleString('de-DE',{maximumFractionDigits:1})+' %</b></div><div><span>Quote</span><b>'+oddsS(sel.odds)+'</b></div><div><span>Möglicher Gewinn</span><b class="up">'+eur(Math.round(B.stake*sel.odds))+'</b></div></div>'+
    '<button class="btn green" style="width:100%;padding:12px" data-a="bplace"'+(closed||P.cash<B.stake||!B.stake?' disabled':'')+'>'+(closed?'Keine Wette möglich':P.cash<B.stake?'Nicht genug Geld auf dem Konto':'Wette platzieren · '+eur(B.stake))+'</button>'+
    '<p class="note" style="margin:8px 0 0">'+(B.type==='race'?'Ausgewertet wird das Hauptrennen'+(nr?' ('+esc(nr.name||'')+')':'')+'.':'Ausgewertet wird am Saisonende ('+sims().left+' Rennen offen).')+'</p></div></section>';
  h+='<div class="bt-side"><section class="panel cb-card" style="--c:var(--gold)"><h3>'+ico('timer')+'Offene Wetten</h3>'+(open.length?open.slice().reverse().map(brow).join(''):'<p class="muted" style="margin:0">Keine offenen Wetten.</p>')+'</section>'+
    '<section class="panel cb-card" style="--c:var(--ok)"><h3>'+ico('receipt')+'Ausgewertet</h3>'+(fin.length?fin.slice().reverse().slice(0,15).map(brow).join(''):'<p class="muted" style="margin:0">Noch keine ausgewerteten Wetten.</p>')+'</section>'+
    '<p class="note" style="margin:0">Die Quoten kommen aus '+sims().N.toLocaleString('de-DE')+' simulierten Rennen (Marktwerte) und dem aktuellen WM-Stand. Gewinne werden automatisch gutgeschrieben, sobald das Ergebnis feststeht.</p></div></div>';
  return h;
}

/* ---------- Gold: Kurs je 1-kg-Barren, steigt langfristig, neue Kurse alle 2,5 Minuten, Dividenden jede Woche nach dem Rennwochenende ---------- */
/* Gold und Bitcoin: eigener Kurs, für alle gleich (fester Zufallsgenerator), kein echter Kurs. Jeden Tag ein Zufallsschritt mit realistischer Schwankung,
   leichtem Aufwärtstrend und Trendphasen; der Tagesschritt ist begrenzt (Gold höchstens ±3 %, Bitcoin ±9 %). Die Gold-Historie bis 13.12.2026 bleibt wie vorher. */
var ASSET={GOLD:{p:82000,vol:.007,dr:.00035,pull:.05,mo:.25,cap:.03,tick:.0006,wig:.002,from:'2026-12-14',up:1.02},BTC:{p:78000,vol:.024,dr:.0011,pull:.025,mo:.35,cap:.09,tick:.0025,wig:.0065}};
function oldGold(){var r=rng(hash('GOLD')),p=82000,tr=82000,a=[];for(var i=0;i<NDAYS;i++){tr*=1.0009;p+=(tr-p)*0.2+p*0.006*(r()*2-1);a.push(Math.round(p));}return a;}
function aHist(k){if(HIST[k])return HIST[k];var c=ASSET[k],r=rng(hash(k+':v2')),a=[],old=c.from?oldGold():null,cut=c.from?dIdx(c.from):0,p=c.p,tr=c.p,m=0;
  for(var i=0;i<NDAYS;i++){if(old&&i<cut){p=old[i];a.push(p);tr=p*c.up;continue;}
    var g=(r()+r()+r()-1.5)*2;m=m*.8+c.vol*c.mo*(r()*2-1);tr*=1+c.dr;
    var x=Math.max(-c.cap,Math.min(c.cap,c.dr+m+c.vol*g+c.pull*Math.log(tr/p)));p*=Math.exp(x);a.push(Math.round(p));}
  HIST[k]=a;return a;}
function goldHist(){return aHist('GOLD');}
/* Gold: stetig über den Tag vom gestrigen zum heutigen Schlusskurs, neue Kurse alle 30 Sekunden (für alle gleich) */
var gslot=Math.floor(Date.now()/GTICK);
function aPrice(k){var c=ASSET[k],a=aHist(k),p0=a[Math.max(0,a.length-2)],p1=a[a.length-1],d=new Date(),fr=(d-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5,
  w=k==='GOLD'&&a.length<=dIdx(c.from)?0:c.wig*Math.sin(Math.PI*fr*3)*(rng(hash(k+':w'+a.length))()*2-1);
  return Math.round((p0+(p1-p0)*fr)*(1+w)*(1+c.tick*(rng(hash(k+':'+gslot))()*2-1)));}
function goldPrice(){return aPrice('GOLD');}
function btcPrice(){return aPrice('BTC');}
function btcFmt(n){return (+n||0).toLocaleString('de-DE',{maximumFractionDigits:2});}
function aspark(a,now,c){var s=a.slice(0,-1).concat([now]).slice(-61),mn=Math.min.apply(0,s),mx=Math.max.apply(0,s),w=300,h=56;
  return '<svg class="spark" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none" width="100%" height="'+h+'" style="display:block;margin:6px 0 10px"><polyline points="'+s.map(function(v,i){return (i/(s.length-1)*w).toFixed(1)+','+(h-4-(v-mn)/((mx-mn)||1)*(h-8)).toFixed(1);}).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';}
/* Dividenden (% pro Rennwochenende, ab 02.12.2026; vorher pro Saison): einmal je Woche, sobald alle Rennen des Wochenendes (Feld weekend, sonst gleiches Datum) gewertet sind: nur Formel-1-Index und Sponsor-Aktien, keine Team-Anteile.
   Start nach echtem Vorbild: Aramco als Hochdividenden-Wert mit 5 %. Jede abgeschlossene Saison passt die Rendite leicht an
   (Team in den Top 3 +8 %, Top 5 +4 %, letzte 3 -3 % relativ), maximal 8 %. */
var DIV0={ALV:4.2,BAS:4.8,BAY:3.0,DTE:3.6,VOW:4.5,BMW:4.6,MBG:5.0,DHL:3.9,DBK:2.5,KO:3.1,MCD:2.4,NKE:1.8,SHEL:4.1,NESN:3.4,SIE:2.6,SAP:1.2,MSFT:0.8,AAPL:0.5,ARMC:5.0,PTRN:3.6,QCOM:2.2,HPQ:3.8,IBM:2.6,UCG:5.5,PUM:1.5,DELL:1.6,HLT:0.3,F:5.5,XOM:3.4,BOSS:4.0,KOM:3.5,SAN:3.8,TM:2.8,CTSH:1.6,HMC:4.2,RNO:4.5,BWT:2.8,MGI:2.2,F1X:2.0,ORCL:1.4,KICK:1.1,RACE:0.9,V:0.8,MA:0.7,TEAM:0.3};
function divY(t){if(!t||t.team)return 0;var y=DIV0[t.tk]||0;if(!y)return 0;
  DATA.seasons.filter(function(s){return !s.demo&&s.id!==SEA.id&&sortedRaces(s).length&&sortedRaces(s).every(done);}).forEach(function(s){
    if(t.etf){y*=1.03;return;}var tr=teamRows(s),n=tr.length,i=-1;tr.forEach(function(r,k){if(r.id===t.id)i=k;});if(i<0)return;y*=i<3?1.08:i<5?1.04:i>=n-3?0.97:1;});
  return Math.min(8,Math.round(y*100)/100);}
function raceCount(){return Math.max(1,sortedRaces(SEA).length);}
function weekends(){var w=[],m={};sortedRaces(SEA).forEach(function(r){var k=r.weekend?'we'+r.weekend:r.date||r.id;if(!m[k]){m[k]={k:k,rs:[]};w.push(m[k]);}m[k].rs.push(r);});return w;}
function wkLabel(w){return w.rs.map(function(r){return r.short||String(r.name||'').replace(/^Gro\S+ Preis (von |der |des )?/,'');}).join(' + ');}
function divNext(){var s=0;Object.keys(P&&P.hold||{}).forEach(function(k){var t=byTk(k),o=P.hold[k];if(o&&o.n>0)s+=o.n*price(k)*divY(t)/100;});return s;}
function payDividends(){
  var ws=weekends().filter(function(w){return w.rs.every(done);}),first=!P.divPaid;if(first)P.divPaid={};
  ws.forEach(function(w){var id='w:'+w.k;if(P.divPaid[id]||P.divPaid['w:'+w.rs[0].date])return;var old=w.rs.every(function(r){return P.divPaid[r.id];});P.divPaid[id]=1;if(first||old)return;
    Object.keys(P.hold).forEach(function(k){var t=byTk(k),o=P.hold[k],y=divY(t);if(!o||o.n<=0||!y)return;var amt=Math.round(o.n*price(k)*y/100);if(amt>0)money(amt,'Dividende '+k+' · '+wkLabel(w));});});
}
function goldVal(){return P&&P.gold?P.gold.n*goldPrice():0;}
function btcVal(){return P&&P.btc?P.btc.n*btcPrice():0;}

/* ---------- Börse ---------- */
function spark(tk,col){var a=HIST[tk].slice(-30),tt=byTk(tk);if(tt&&tt.gen)a[a.length-1]=price(tk);var _n=0,mn=Math.min.apply(null,a),mx=Math.max.apply(null,a),w=92,h=30;
  return '<svg viewBox="0 0 '+w+' '+h+'" aria-hidden="true"><polyline points="'+a.map(function(v,i){return (i/(a.length-1)*w).toFixed(1)+','+(h-2-(v-mn)/(mx-mn||1)*(h-4)).toFixed(1);}).join(' ')+'" fill="none" stroke="'+col+'" stroke-width="1.6"/></svg>';}
function bigChart(t){
  var a=HIST[t.tk].slice(-75),off=HIST[t.tk].length-a.length,W=720,H=250,pl=8,pr=58,pt=14,pb=24,mn=Math.min.apply(null,a)*0.97,mx=Math.max.apply(null,a)*1.02;
  function X(i){return pl+i/(a.length-1)*(W-pl-pr);}function Y(v){return pt+(1-(v-mn)/(mx-mn))*(H-pt-pb);}
  var line=a.map(function(v,i){return X(i).toFixed(1)+','+Y(v).toFixed(1);}).join(' '),g='',ev='';
  for(var k=0;k<=3;k++){var v=mn+(mx-mn)*k/3,y=Y(v);g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+y+'" y2="'+y+'" stroke="#2A2E38"/><text x="'+(W-pr+8)+'" y="'+(y+4)+'" fill="#8E95A2" font-size="12">'+v.toFixed(0)+' €</text>';}
  for(var j=0;j<a.length;j+=15)g+='<text x="'+X(j)+'" y="'+(H-6)+'" fill="#4A505C" font-size="11" text-anchor="middle">'+dayStr(j+off)+'</text>';
  EV.forEach(function(e){var i=e.i-off;if(e.tk!==t.tk||i<0||i>=a.length)return;var x=X(i);ev+='<line x1="'+x+'" x2="'+x+'" y1="'+pt+'" y2="'+(H-pb)+'" stroke="'+e.c+'" stroke-dasharray="3 4" opacity=".8"/><circle cx="'+x+'" cy="'+Y(a[i])+'" r="5" fill="'+e.c+'" stroke="#0D0E11" stroke-width="2"><title>'+esc(e.l)+'</title></circle>';});
  return '<svg viewBox="0 0 '+W+' '+H+'"><defs><linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+t.color+'" stop-opacity=".35"/><stop offset="1" stop-color="'+t.color+'" stop-opacity="0"/></linearGradient></defs>'+g+
    '<polygon points="'+X(0)+','+(H-pb)+' '+line+' '+X(a.length-1)+','+(H-pb)+'" fill="url(#gf)"/>'+ev+'<polyline points="'+line+'" fill="none" stroke="'+t.color+'" stroke-width="2.4"/><circle cx="'+X(a.length-1)+'" cy="'+Y(a[a.length-1])+'" r="5" fill="#fff"/></svg>';
}
/* Team-Rabatt gilt für das Team, bei dem man eingeschrieben ist: Marktwert-Zuteilung vor Team der laufenden Saison */
function myTeam(){var d=ME&&D(ME);return d?(d.t||d.t0):'';}
function sumHtml(t){var p=price(t.tk),own=t.id===myTeam(),unit=own?p*(1-RABATT):p,q=V.qty||0,cost=q*unit;
  return '<div><span>Kurs'+(own?' mit Rabatt':'')+'</span><b>'+eur(unit,2)+'</b></div>'+(own?'<div><span>Du sparst</span><b class="up">'+eur(Math.round(q*p*RABATT))+'</b></div>':'')+'<div><span>Kaufpreis</span><b>'+eur(Math.round(cost))+'</b></div><div><span>Konto danach</span><b class="'+(P.cash-cost<0?'dn':'')+'">'+eur(Math.round(P.cash-cost))+'</b></div>';}
function depotTable(jump){
  var ks=Object.keys(P.hold).filter(function(k){return P.hold[k].n>0&&byTk(k);});
  if(!ks.length)return '<p class="muted" style="margin:0">Noch keine Aktien.'+(jump?' <button class="chip" data-a="tab" data-id="mkt">Zur Börse</button>':'')+'</p>';
  ks.sort(function(a,b){return P.hold[b].n*price(b)-P.hold[a].n*price(a);});
  var tv=0,tc=0;
  return '<table><thead><tr><th>Aktie</th><th>Stück</th><th>Kurs</th><th>Wert</th><th>G/V</th></tr></thead><tbody>'+ks.map(function(k){var o=P.hold[k],x=byTk(k),v=o.n*price(k);tv+=v;tc+=o.cost;
    return '<tr class="dp-row'+(!jump&&k===V.sel?' on':'')+'" style="--tc:'+x.color+'" data-a="tabsel" data-id="'+k+'" title="'+esc(x.sp)+' öffnen"><td><i></i><b>'+esc(x.sp)+'</b><small>'+k+'</small></td><td>'+o.n.toLocaleString('de-DE')+'</td><td>'+eur(price(k),2)+'</td><td>'+eur(Math.round(v))+'</td><td class="'+(v-o.cost>=0?'up':'dn')+'">'+eur(Math.round(v-o.cost))+'</td></tr>';}).join('')+
    '</tbody><tfoot><tr><td>Gesamt</td><td></td><td></td><td>'+eur(Math.round(tv))+'</td><td class="'+(tv-tc>=0?'up':'dn')+'">'+eur(Math.round(tv-tc))+'</td></tr></tfoot></table>'+
    '<p class="note" style="margin:8px 0 0">Auf eine Aktie tippen, um sie zu öffnen und zu kaufen oder zu verkaufen.</p>';
}
function vMkt(){
  var t=selT(),mt=myTeam(),items=NEWS.map(function(n){return '<span><b style="color:'+n.c+'">■</b> '+esc(n.h)+'</span>';}).join('');
  var h='<div class="sec-head"><div><p class="eyebrow">Mein Bereich · simulierte Kurse</p><h2>Börse</h2></div><div class="upd">Nächstes Kurs-Update in <b id="cd">'+cd()+'</b><br><span style="letter-spacing:.04em;text-transform:none;font-family:var(--f-body);font-weight:400">Für alle gleich, nur Spielgeld</span></div></div>';
  if(items)h+='<div class="ticker"><div class="ticker-l">News</div><div style="overflow:hidden;flex:1"><div class="ticker-t">'+items+items+'</div></div></div>';
  var grp='';
  h+='<div class="mkt"><div class="stocks">'+STOCKS.map(function(x){var p=price(x.tk),c=p/prev(x.tk)-1,g=x.etf?'Formel 1':x.team?'Teams':x.gen&&!x.of?'Welt':'Aktien',hd='';
    if(g!==grp){grp=g;hd='<p class="grp">'+(x.etf?'Formel 1 · die ganze Liga':x.team?'Teams · Kurs folgt den GFL-Punkten':x.gen?'Weltmarkt · echte Unternehmen, Kurse simuliert':'Aktien · Sponsoren der Teams')+'</p>';}
    return hd+'<button class="st'+(x.tk===V.sel?' on':'')+'" style="--tc:'+x.color+'" data-a="sel" data-id="'+x.tk+'"><i></i><div><b>'+esc(x.sp)+'<span class="tk">'+x.tk+'</span>'+(x.id===mt&&!x.etf?'<span class="own">−'+Math.round(RABATT*100)+' %</span>':'')+'</b><small>'+(x.etf?'Alle Teams · steigt stetig':x.team?'Team-Anteil · '+fmtP((T(x.id)||{}).tp||0)+' Punkte':x.gen?(x.of?'Sponsor von '+esc(T(x.of).name)+(x.ofn?' · '+esc(x.ofn):''):esc(x.name)):'Sponsor von '+esc(x.name))+(divY(x)?' · Div. '+fmtP(divY(x))+' %':'')+'</small></div>'+spark(x.tk,x.color)+'<div class="px" data-px="'+x.tk+'">'+eur(p,2)+'<small class="'+(c>=0?'up':'dn')+'">'+pct(c)+'</small></div></button>';}).join('')+'</div>';
  var p=price(t.tk),c=p/prev(t.tk)-1,a=HIST[t.tk],c30=p/a[Math.max(0,a.length-31)]-1,hold=P&&P.hold[t.tk]||{n:0,cost:0};
  h+='<div style="display:grid;gap:18px"><section class="panel" style="--tc:'+t.color+'"><div class="det-head"><div><p class="eyebrow">'+(t.etf?'Index über die ganze Liga':t.team?'Team-Anteil · Kurs folgt den GFL-Punkten':t.gen?(t.of?'Aktie · Sponsor von '+esc(T(t.of).name)+(t.ofn?' ('+esc(t.ofn)+')':'')+' · '+esc(t.name):'Weltmarkt · '+esc(t.name)):'Aktie · Sponsor von '+esc(t.name))+'</p><h2>'+esc(t.sp)+' <span class="muted" style="font-size:18px">'+t.tk+'</span></h2></div><div class="det-px"><b data-px2="'+t.tk+'">'+eur(p,2)+'</b><div class="'+(c>=0?'up':'dn')+'" style="font-weight:700">'+pct(c)+' heute · '+pct(c30)+' 30 T.</div></div></div>';
  h+=t.gen?'<p class="muted" style="margin:0;font-size:13.5px">Bewegt sich wie an einer echten Börse: Markttrend, Branche, eigene Schwankungen und Kurssprünge nach Quartalszahlen. Der Kurs ist simuliert und nicht der echte Börsenkurs, er hängt nicht an der GFL. Nur Spielgeld, keine Verbindung zum Unternehmen.</p>':t.etf?'<p class="muted" style="margin:0;font-size:13.5px">Steckt in allen Teams gleichzeitig, wächst langsam, aber stetig und schwankt kaum.</p>':t.team?'<p class="muted" style="margin:0;font-size:13.5px">Direkt ins Team investieren: Der Kurs steigt mit jedem Konstrukteurspunkt, den das Team in der GFL holt ('+fmtP((T(t.id)||{}).tp||0)+' Punkte bisher). Fahrer: '+(DRV.filter(function(d){return d.t0===t.id;}).map(function(d){return esc(d.n);}).join(', ')||'keine')+'.</p>':'<p class="muted" style="margin:0;font-size:13.5px">Fahrer: '+(DRV.filter(function(d){return d.t===t.id;}).map(function(d){return esc(d.n)+' ('+fmtP(d.w)+')';}).join(', ')||'keine')+'. Der Kurs folgt der Teamstärke (Marktwerte) und Rennsiegen.</p>';
  if(divY(t))h+='<p class="note" style="margin:6px 0 0">Dividende: <b style="color:var(--gold)">'+fmtP(divY(t))+' % pro Rennwochenende</b>, jede Woche nach dem Rennwochenende aufs Konto (je 1.000 Aktien zurzeit '+eur(Math.round(1000*price(t.tk)*divY(t)/100))+').</p>';
  else if(t.team)h+='<p class="note" style="margin:6px 0 0">Team-Anteile zahlen keine Dividende, sie leben vom Kurs.</p>';
  h+='<div class="chart">'+bigChart(t)+'</div>';
  if(ME)h+='<div class="trade"><div><p class="eyebrow">Anzahl Aktien</p><div class="qty"><input id="qty" type="number" min="1" step="1" value="'+V.qty+'" inputmode="numeric"><button data-a="q" data-id="100">100</button><button data-a="q" data-id="1000">1.000</button><button data-a="q" data-id="10000">10.000</button><button data-a="q" data-id="max">Max</button></div><div class="sum" id="sum">'+sumHtml(t)+'</div></div>'+
    '<div><p class="eyebrow">Im Depot</p><div class="sum"><div><span>Stück</span><b>'+hold.n.toLocaleString('de-DE')+'</b></div><div><span>Wert</span><b>'+eur(Math.round(hold.n*p))+'</b></div><div><span>Gewinn/Verlust</span><b class="'+(hold.n*p-hold.cost>=0?'up':'dn')+'">'+(hold.n?eur(Math.round(hold.n*p-hold.cost)):'–')+'</b></div></div><div class="tbtns"><button class="btn green" data-a="buyS">Kaufen</button><button class="btn" data-a="sellS"'+(hold.n?'':' disabled')+'>Verkaufen</button></div></div></div>';
  else h+='<div class="rules">Zum Handeln anmelden.</div>';
  h+='</section>';
  if(NEWS.length)h+='<section class="panel"><h3>Börsen-News</h3><ul class="news">'+NEWS.map(function(n){return '<li style="--tc:'+n.c+'">'+esc(n.h)+'<small>'+esc(n.s)+'</small></li>';}).join('')+'</ul></section>';
  if(ME)h+='<section class="panel depot"><h3>Mein Depot</h3>'+(divNext()>0?'<p class="note" style="margin:-6px 0 10px">Nächste Dividende nach dem nächsten Rennwochenende: ca. <b class="up">'+eur(Math.round(divNext()))+'</b></p>':'')+depotTable(false)+'</section>';
  return h+'</div></div>';
}

/* ---------- Anmeldung ---------- */
function ob(step,who){
  var o=document.getElementById('ov'),h='';if(!step){o.innerHTML='';return;}
  if(step==='who')h='<div class="ob-logo"><img src="logo.png" alt=""></div><h2>Wer bist du?</h2><p class="lead">Wähle deinen Fahrer und gib den Zugangscode der Ligaleitung ein.</p>'+
    '<button class="notyet" data-a="guest"><span class="plus">+</span><span><b>Noch nicht eingeschrieben</b><small>Neu hier? Schau dich als Gast um und melde dich im Discord bei der Ligaleitung.</small></span></button>'+
    '<p class="eyebrow">Fahrer der GFL</p><div class="dlist">'+DRV.map(function(d){var t=T(d.t0)||{color:'#4A505C',name:'ohne Team'};return '<button class="drow" style="--tc:'+t.color+'" data-a="pick" data-id="'+esc(d.n)+'"><i></i><span class="ava" style="--tc:'+t.color+'">'+ini(d.n)+'</span><span><b>'+esc(d.n)+'</b><br><small>'+esc(t.name)+'</small></span><small class="muted">›</small></button>';}).join('')+'</div>';
  if(step==='code'){var d=D(who),t=T(d.t0)||{color:'#4A505C',name:'ohne Team'};
    h='<h2>Zugangscode</h2><p class="lead">Gib den Code ein, den du von der Ligaleitung bekommen hast.</p><div class="pick"><span class="ava" style="--tc:'+t.color+'">'+ini(d.n)+'</span><div><b>'+esc(d.n)+'</b><span class="muted">'+esc(t.name)+'</span></div></div>'+
      '<input class="code-in" id="codein" maxlength="40" placeholder="GFL-····-····" autocapitalize="characters" autocomplete="off" spellcheck="false"><div class="code-err" id="codeerr"></div><button class="btn" style="width:100%;padding:12px" data-a="code" data-id="'+esc(d.n)+'">Anmelden</button>'+
      '<div class="lock"><span>🔒</span><span>Kein Passwort, keine E-Mail. Den Code bekommst du privat von der Ligaleitung. Dein Spielstand liegt sicher auf dem GFL-Server.</span></div><button class="back" data-a="who">Zurück zur Auswahl</button>';}
  if(step==='guest')h='<div class="ob-logo"><img src="logo.png" alt=""></div><h2>Willkommen!</h2><p class="lead">Als Gast kannst du dir die Börse und die Trophäenschränke ansehen. Mitspielen geht mit einem Fahrer-Account: Melde dich dazu im Discord bei der Ligaleitung.</p><button class="btn" style="width:100%" data-a="close">Weiter als Gast</button><button class="back" data-a="who">Zurück</button>';
  o.innerHTML='<div class="ov"><div class="ob">'+(step!=='who'?'':'<button class="back" style="margin:0 0 6px auto" data-a="close">Schließen ✕</button>')+h+'</div></div>';
  var ci=document.getElementById('codein');if(ci){ci.focus();ci.addEventListener('keydown',function(e){if(e.key==='Enter')act('code',who);});}
}

/* ---------- Aktionen ---------- */
function track(a,id){if(!ME||!P)return;var u=P.use||(P.use={t:{},a:{},d:{}});if(a==='tab')u.t[id]=(u.t[id]||0)+1;else u.a[a]=(u.a[a]||0)+1;var dk=new Date().toISOString().slice(0,10);u.d[dk]=(u.d[dk]||0)+1;var ks=Object.keys(u.d).sort();while(ks.length>90)delete u.d[ks.shift()];u.last=Date.now();save();}
function act(a,id){track(a,id);
  if(a.slice(0,2)==='cz'&&window.czAct){czAct(a,id);return;}
  if(a==='who'){ob('who');return;}
  if(a==='guest'){ob('guest');return;}
  if(a==='close'){ob();return;}
  if(ME&&a==='achall'){achAll();return;}
  if(a==='rkgo'){V.tab='drv';V.dsel=id;V.visit=null;V.edit=false;render();var rp=document.getElementById('dprof');if(rp){var rh=(document.querySelector('header.top')||{offsetHeight:0}).offsetHeight;window.scrollTo(0,rp.getBoundingClientRect().top+scrollY-rh-10);}return;}
  if(ME&&V.bet&&a==='btype'){V.bet.type=id;V.bet.who='';renderMain();return;}
  if(ME&&V.bet&&a==='brg'){V.bet.rg=id;renderMain();return;}
  if(ME&&V.bet&&a==='bwho'){V.bet.who=id;renderMain();return;}
  if(a==='dsel'){V.dsel=V.dsel===id?null:id;renderMain();var dp=document.getElementById('dprof');if(dp){var hh=(document.querySelector('header.top')||{offsetHeight:0}).offsetHeight;window.scrollTo(0,dp.getBoundingClientRect().top+scrollY-hh-10);}return;}
  if(a==='visit'){V.tab='hub';V.visit=id===ME?null:id;render();scrollTo(0,0);return;}
  if(a==='cabth'){ls('gfl-bereich-cab',id);renderMain();return;}
  if(ME&&a==='bstake'){V.bet.stake=+id;renderMain();return;}
  if(ME&&a==='bplace'){var B=V.bet,lr=B.rg.split('-'),lo=+lr[0],hi=+lr[1],pb=betProb(B.type,B.who,lo,hi),od=betOdds(pb),nr=nextRace(),st=Math.floor(B.stake||0);
    if(st<1000||st>P.cash){toast(st<1000?'Mindesteinsatz 1.000 €.':'Nicht genug Geld auf dem Konto.');return;}
    var rl=(RANGES.filter(function(x){return x[0]===B.rg;})[0]||['',''])[1],tn=B.type==='wcc'?(T(B.who)||{}).name:B.who;
    var lab=tn+' · '+rl+' · '+(B.type==='race'?(nr.short||nr.name):B.type==='wdc'?'Fahrer-WM':'Konstrukteurs-WM');
    (P.bets=P.bets||[]).push({id:Date.now(),type:B.type,who:B.who,lo:lo,hi:hi,stake:st,odds:od,race:B.type==='race'?nr.id:null,sea:SEA.id,label:lab});
    save();money(-st,'Wette: '+lab);toast('<b>Wette platziert.</b> '+esc(lab)+' zu '+od.toLocaleString('de-DE')+'.');return;}
  if(ME&&a==='bq'){V.bq=id==='max'?Math.max(0,Math.floor(P.cash/btcPrice()*100)/100):+id;renderMain();return;}
  if(ME&&(a==='bbuy'||a==='bsell')){var B=P.btc||(P.btc={n:0,cost:0}),bp=btcPrice(),bq=Math.round(Math.max(.01,+V.bq||1)*100)/100;
    if(a==='bbuy'){if(bq*bp>P.cash){toast('Nicht genug Geld für '+btcFmt(bq)+' Bitcoin.');return;}B.n=Math.round((B.n+bq)*100)/100;B.cost+=bq*bp;save();money(-Math.round(bq*bp),'Bitcoin: '+btcFmt(bq)+' BTC gekauft');toast('<b>'+btcFmt(bq)+' Bitcoin</b> liegen jetzt in deiner Wallet.');}
    else{bq=Math.min(bq,B.n);if(bq<=0)return;B.cost-=B.cost*(bq/B.n);B.n=Math.round((B.n-bq)*100)/100;if(B.n<=0){B.n=0;B.cost=0;}save();money(Math.round(bq*bp),'Bitcoin: '+btcFmt(bq)+' BTC verkauft');}
    return;}
  if(ME&&a==='gq'){V.gq=id==='max'?Math.max(0,Math.floor(P.cash/goldPrice())):+id;renderMain();return;}
  if(ME&&(a==='gbuy'||a==='gsell')){var G=P.gold||(P.gold={n:0,cost:0}),gp=goldPrice(),q=Math.max(1,Math.floor(V.gq||1));
    if(a==='gbuy'){if(q*gp>P.cash){toast('Nicht genug Geld für '+q+' Barren.');return;}G.n+=q;G.cost+=q*gp;save();money(-q*gp,'Gold: '+q+' Barren gekauft');toast('<b>'+q+' Goldbarren</b> liegen jetzt im Tresor.');}
    else{q=Math.min(q,G.n);G.cost-=G.cost*(q/G.n);G.n-=q;save();money(q*gp,'Gold: '+q+' Barren verkauft');}
    return;}
  if(a==='pick'){ob('code',id);return;}
  if(a==='code'){var raw=(document.getElementById('codein').value||'').toUpperCase().replace(/[^A-Z0-9]/g,''),err=document.getElementById('codeerr');
    if(raw.indexOf('GFL')!==0)raw='GFL'+raw;var v='GFL-'+(raw.slice(3).match(/.{1,4}/g)||[]).join('-');
    if(raw.length<4){err.textContent='Bitte gib deinen Code ein.';return;}
    err.textContent='Wird geprüft …';
    rpc('claim_driver',{p_name:id,p_code:v}).then(function(st){ONLINE=true;login(id,st);loadProfiles();toast('<b>Angemeldet.</b> Willkommen, '+esc(id)+'! Dein Spielstand liegt jetzt sicher auf dem GFL-Server.');}).catch(function(e){
      if(!/Code passt nicht/.test(e.message)){err.textContent='Server nicht erreichbar ('+e.message+'). Bitte gleich nochmal versuchen.';return;}
      err.textContent='Der Code passt nicht zu '+id+'. Bitte genau abtippen oder einen neuen Code bei der Ligaleitung holen.';});return;}
  if(ME&&a==='send'){var amt=Math.floor(+((document.getElementById('tamt')||{}).value)||0),note=(((document.getElementById('tnote')||{}).value)||'').trim().slice(0,120);
    if(!ONLINE){toast('Überweisen geht nur mit Server-Verbindung.');return;}
    if(amt<1){toast('Bitte mindestens 1 € eingeben.');return;}if(amt>P.cash){toast('Nicht genug Geld auf dem Konto.');return;}
    pushNow().then(function(){return rpc('transfer',{p_to:id,p_amount:amt,p_note:note});}).then(function(r){var from=P.cash;P.cash=+r.cash;P.ledger.unshift({l:'Überweisung an '+id+(note?' („'+note+'“)':''),v:-amt,at:Date.now()});save();countTo(from,P.cash);renderMain();toast('<b>Überwiesen:</b> '+eur(amt)+' an '+esc(id)+'.');})
      .catch(function(e){toast('Überweisung fehlgeschlagen: '+esc(e.message));});return;}
  if(a==='sonderok'){if(!P.sonderOk)P.sonderOk={};P.sonderOk[id]=1;save();renderMain();return;}
  if(a==='logout'){ME=null;P=null;ls('gfl-bereich-me',null);try{localStorage.setItem('gfl-gast','1');}catch(e){}V.tab='acc';render();return;}
  if(a==='area'){V.tab='acc';V.visit=null;render();scrollTo(0,0);return;}
  if(a==='tabsel'){V.sel=id;V.tab='mkt';V.visit=null;V.edit=false;render();scrollTo(0,0);if(innerWidth<980){var dh0=document.querySelector('.det-head');if(dh0){var hh0=(document.querySelector('header.top')||{offsetHeight:0}).offsetHeight;window.scrollTo(0,dh0.getBoundingClientRect().top+scrollY-hh0-10);}}return;}
  if(a==='tab'){if(id==='bets'){id='casino';V.cz='bets';}V.tab=id;V.visit=null;V.edit=false;render();scrollTo(0,0);if(id==='acc')whatsNew();return;}
  if(a==='sel'){V.sel=id;render();if(innerWidth<980){var dh=document.querySelector('.det-head');if(dh){var hh=(document.querySelector('header.top')||{offsetHeight:0}).offsetHeight;window.scrollTo(0,dh.getBoundingClientRect().top+scrollY-hh-10);}}return;}
  if(a==='cat'){V.cat=id;}
  if(a==='goshop'){V.cat=id;V.tab='shop';V.visit=null;}
  if(!ME&&['q','buyS','sellS','acc','edit','mv','shelf','unshelf','moveto','buy','sell','pickslot','slotset'].indexOf(a)>=0){ob('who');return;}
  var L=P&&P.life,c=ME&&cap();
  if(a==='q'){var t=selT(),unit=price(t.tk)*(t.id===myTeam()?1-RABATT:1);V.qty=id==='max'?Math.max(0,Math.floor(P.cash/unit)):(+id);}
  if(a==='buyS'||a==='sellS'){var t2=selT(),p=price(t2.tk),own=t2.id===myTeam(),q=Math.floor(V.qty||0),o=P.hold[t2.tk]||(P.hold[t2.tk]={n:0,cost:0});if(q<=0)return;
    if(a==='buyS'){var cost=q*p*(own?1-RABATT:1);if(cost>P.cash){toast('Nicht genug Geld auf dem Konto.');return;}o.n+=q;o.cost+=cost;render();money(-cost,'Kauf '+q.toLocaleString('de-DE')+' × '+t2.tk+(own?' (Team-Rabatt)':''));}
    else{q=Math.min(q,o.n);o.cost-=o.cost*(q/o.n);o.n-=q;render();money(q*p,'Verkauf '+q.toLocaleString('de-DE')+' × '+t2.tk);}
    renderMain();return;}
  if(a==='acc')L.acc=id;
  if(a==='edit')V.edit=!V.edit;
  if(a==='mv'){var pr=id.split(':'),i=+pr[0],j=i+(+pr[1]);if(j>=0&&j<c.n){while(L.shelf.length<=j)L.shelf.push(null);var tmp=L.shelf[i]||null;L.shelf[i]=L.shelf[j]||null;L.shelf[j]=tmp;}}
  if(a==='pickslot'){pickSlot(+id);return;}
  if(a==='slotset'){var pp=id.split('|'),si=+pp[0],pk=pp.slice(1).join('|');if(si<0||si>=c.n)return;
    var was=L.shelf.indexOf(pk);if(was>=0)L.shelf[was]=null;while(L.shelf.length<=si)L.shelf.push(null);
    var prev=L.shelf[si];if(prev&&prev.indexOf('w:')!==0&&L.lager.indexOf(prev)<0)L.lager.push(prev);
    L.shelf[si]=pk;L.lager=L.lager.filter(function(k){return k!==pk;});ob();var pit=shelfItem(pk);if(pit)toast('<b>Eingeräumt:</b> '+esc(pit.l)+'.');}
  if(a==='shelf'){if(L.shelf.indexOf(id)<0){if(shelfN()>=c.n||!shelfPut(L,id)){toast('Der Schrank ist voll.');return;}}L.lager=L.lager.filter(function(k){return k!==id;});}
  if(a==='unshelf'){var ux=L.shelf.indexOf(id);if(ux>=0)L.shelf[ux]=null;if(id.indexOf('w:')!==0&&L.lager.indexOf(id)<0)L.lager.push(id);}
  if(a==='moveto'){L.house=id;toast('<b>Umgezogen:</b> '+esc(byId(HOUSES,id).n)+'.');}
  if(a==='buy'){var p2=id.split(':'),cat=p2[0],x=byId(cat==='house'?HOUSES:cat==='car'?CARS:cat==='extra'?EXTRAS:WATCHES,p2[1]);if(!L.extras)L.extras=[];
    if(P.cash<x.p){toast('Zu wenig Geld auf dem Konto.');return;}
    if(cat==='car'&&L.cars.length>=c.gar){toast('Kein freier Garagenplatz. Kauf eine Villa mit größerer Garage oder verkauf ein Auto.');return;}
    if(cat==='house'){L.houses.push(x.id);L.house=x.id;if(!L.hb)L.hb={};L.hb[x.id]=Date.now();}else if(cat==='car')L.cars.push(x.id);else if(cat==='extra')L.extras.push(x.id);else L.watches.push(x.id);
    save();render();money(-x.p,'Kauf: '+x.n);toast('<b>Gekauft:</b> '+esc(x.n)+(cat==='house'?'. Du bist eingezogen, dein Schrank ist jetzt größer.':cat==='car'?'. Steht in deiner Garage.':cat==='extra'?'. Gehört jetzt dir, zu sehen unter Zuhause.':'. Liegt im Tresor.'));renderMain();return;}
  if(a==='hsell'){var hs=byId(HOUSES,id),rest=L.houses.filter(function(k){return k!==id;}),nh=L.house;
    if(L.house===id){nh=null;rest.forEach(function(k){var o=byId(HOUSES,k);if(!nh||o.p>byId(HOUSES,nh).p)nh=k;});}
    var nc=nh?byId(HOUSES,nh):BASE;
    if(L.cars.length>nc.gar){toast('Danach wäre'+(nc.gar===1?' nur 1 Garagenplatz':'n nur '+nc.gar+' Garagenplätze')+' da, du hast '+L.cars.length+' Autos. Verkauf erst Autos oder kauf vorher ein größeres Haus.');return;}
    var sv=Math.round(hVal(id)*0.95);
    if(!confirm(hs.n+' für '+eur(sv)+' verkaufen?'))return;
    L.houses=rest;if(L.house===id)L.house=nh;if(L.hb)delete L.hb[id];
    var n2=nc.rows*nc.cols;L.shelf=L.shelf.filter(Boolean);L.shelf.slice(n2).forEach(function(k){if(k.indexOf('w:')!==0&&L.lager.indexOf(k)<0)L.lager.push(k);});L.shelf=L.shelf.slice(0,n2);
    save();render();money(sv,'Verkauf: '+hs.n);toast('<b>Verkauft:</b> '+esc(hs.n)+' für '+eur(sv)+'.'+(L.house?' Du wohnst jetzt in: '+esc(byId(HOUSES,L.house).n)+'.':''));renderMain();return;}
  if(a==='sell'&&id.indexOf('x:')===0){var ex=byId(EXTRAS,id.slice(2));L.extras=(L.extras||[]).filter(function(k){return k!==ex.id;});save();render();money(Math.round(ex.p*0.8),'Verkauf: '+ex.n);renderMain();return;}
  if(a==='sell'){var p3=id.split(':'),isCar=p3[0]==='c',y=byId(isCar?CARS:WATCHES,p3[1]);
    if(isCar)L.cars=L.cars.filter(function(k){return k!==y.id;});else{L.watches=L.watches.filter(function(k){return k!==y.id;});L.shelf=L.shelf.filter(function(k){return k!=='w:'+y.id;});}
    save();render();money(Math.round(y.p*0.8),'Verkauf: '+y.n);renderMain();return;}
  save();render();
}

/* ---------- Rendern ---------- */
function render(){document.querySelectorAll('#pnav button').forEach(function(b){b.classList.toggle('on',b.dataset.tab===V.tab);});hud();renderMain();}
function renderMain(){if(ME&&P)achCheck();
  var M={acc:vAcc,hub:vHub,home:vHome,vault:vVault,mkt:vMkt,shop:vShop,bets:function(){V.tab='casino';V.cz='bets';return window.vCasino?vCasino():vBets();},casino:function(){return window.vCasino?vCasino():'';},drv:vDrivers,rank:vRank};
  document.getElementById('main').innerHTML=(M[V.tab]||vAcc)();
  document.querySelectorAll('.bet-f').forEach(function(el){el.addEventListener('change',function(){var k=el.dataset.k;V.bet[k]=k==='stake'?Math.max(0,Math.floor(+el.value||0)):el.value;if(k==='type')V.bet.who='';renderMain();});});
  var bqi=document.getElementById('bq');if(bqi)bqi.addEventListener('change',function(){V.bq=Math.max(.01,Math.round((+String(bqi.value).replace(',','.')||1)*100)/100);renderMain();});
  var gq=document.getElementById('gq');if(gq)gq.addEventListener('change',function(){V.gq=Math.max(1,Math.floor(+gq.value||1));renderMain();});
  var q=document.getElementById('qty');if(q)q.addEventListener('input',function(){V.qty=Math.max(0,Math.floor(+q.value||0));document.getElementById('sum').innerHTML=sumHtml(selT());});
  if(window.czAfter)czAfter();
  var vs=document.getElementById('visitSel');if(vs)vs.addEventListener('change',function(){V.visit=vs.value||null;V.edit=false;renderMain();});
}
window.addEventListener('hashchange',function(){var t=(location.hash||'').slice(1);if(t==='logout')act('logout');else if(['acc','hub','home','vault','mkt','shop','bets','drv','rank','casino'].indexOf(t)>=0&&t!==V.tab)act('tab',t);});
document.addEventListener('click',function(e){
  var o=document.querySelectorAll('details.my-menu[open]');for(var i=0;i<o.length;i++)if(!o[i].contains(e.target)||e.target.closest('.my-drop button'))o[i].removeAttribute('open');
  var tb=e.target.closest('#pnav button');if(tb){act('tab',tb.dataset.tab);return;}
  var b=e.target.closest('[data-a]');if(!b||b.disabled)return;act(b.dataset.a,b.dataset.id);
});
setInterval(function(){var cbc=document.getElementById('cbcd');if(cbc)cbc.innerHTML=cbcd(+cbc.dataset.t);var c=document.getElementById('cd');if(c)c.textContent=cd();var gc=document.getElementById('gcd');if(gc)gc.textContent=gcd();var sl=Math.floor(Date.now()/TICK);if(sl!==slot){slot=sl;if(V.tab==='mkt')renderMain();hud();}var gs=Math.floor(Date.now()/GTICK);if(gs!==gslot){gslot=gs;var ae=document.activeElement;if(V.tab==='vault'&&!(ae&&ae.tagName==='INPUT'))renderMain();}},1000);
setInterval(pullInbox,60000);window.addEventListener('focus',function(){pullInbox();loadProfiles();});

/* ---------- Erfolge, Vermögens-Rangliste, „Seit deinem letzten Besuch“ (13.12.2026) ---------- */
var TIERS={b:'Bronze',s:'Silber',g:'Gold',p:'Platin'};
var ACH=[
 ['Rennsport',[
  ['start1','b','flag','Startaufstellung','Erstes GFL-Rennen gefahren','starts',1],
  ['start10','s','flag','Stammgast','10 Rennen gefahren','starts',10],
  ['start25','g','flag','Dauerbrenner','25 Rennen gefahren','starts',25],
  ['pts1','b','star','Erste Punkte','Zum ersten Mal in die Punkte gefahren','pts',1],
  ['pod1','b','medal','Erstes Podium','Zum ersten Mal unter den ersten drei','pod',1],
  ['pod5','s','medal','5 Podien','Fünfmal auf dem Podium','pod',5],
  ['pod10','g','medal','10 Podien','Zehnmal auf dem Podium','pod',10],
  ['pod25','p','medal','25 Podien','25-mal auf dem Podium','pod',25],
  ['win1','s','trophy','Erster Sieg','Ein GFL-Rennen gewonnen','win',1],
  ['win5','g','trophy','5 Siege','Fünf GFL-Rennen gewonnen','win',5],
  ['win10','p','trophy','10 Siege','Zehn GFL-Rennen gewonnen','win',10],
  ['pole1','s','timer','Pole-Position','Von ganz vorne gestartet','pole',1],
  ['fl1','s','timer','Schnellste Runde','Die schnellste Rennrunde gefahren','fl',1],
  ['dotd1','s','star','Fahrer des Tages','Zum Fahrer des Tages gewählt','dotd',1],
  ['ot1','b','arrow-right','Überhol-Award','Das Überholmanöver des Rennens','ot',1],
  ['clean1','b','check','Saubere Weste','Den Clean-Driver-Award bekommen','clean',1],
  ['hat','p','crown','Hattrick','Pole, Sieg und schnellste Runde in einem Rennen','hat',1],
  ['champ','p','crown','Weltmeister','Eine GFL-Saison gewonnen','champ',1]]],
 ['Vermögen',[
  ['mil1','b','landmark','Millionär','1 Mio. € Vermögen','nw',1e6],
  ['mil10','s','landmark','Zehnfacher Millionär','10 Mio. € Vermögen','nw',1e7],
  ['mil50','g','landmark','Großinvestor','50 Mio. € Vermögen','nw',5e7],
  ['mil100','p','landmark','Hundert Millionen','100 Mio. € Vermögen','nw',1e8]]],
 ['Börse',[
  ['stk1','b','chart-candlestick','Erste Aktie','Die erste Aktie gekauft','buy',1],
  ['stk10','s','chart-candlestick','Breit aufgestellt','10 verschiedene Aktien im Depot','kinds',10],
  ['dep1','s','trending-up','Depot-Millionär','Aktien im Wert von 1 Mio. €','dep',1e6],
  ['div1','b','coins','Erste Dividende','Die erste Dividende kassiert','div',1]]],
 ['Wetten',[
  ['bet1','b','dices','Erste Wette','Die erste Wette platziert','bets',1],
  ['betw1','b','dices','Volltreffer','Die erste Wette gewonnen','betw',1],
  ['betw5','s','dices','Wettkönig','5 Wetten gewonnen','betw',5],
  ['betw10','g','dices','Buchmacher-Schreck','10 Wetten gewonnen','betw',10],
  ['betx','g','target','Glückspilz','Eine Wette mit Quote ab 5,00 gewonnen','betx',1]]],
 ['Lifestyle',[
  ['house1','b','house','Eigenheim','Das erste Haus gekauft','houses',1],
  ['house3','g','house','Immobilien-Mogul','3 Häuser besessen','houses',3],
  ['car1','b','gauge','Erstes Auto','Das erste Auto in der Garage','cars',1],
  ['car5','s','gauge','Sammler','5 Autos in der Garage','cars',5],
  ['car10','g','gauge','Fuhrpark','10 Autos in der Garage','cars',10],
  ['watch1','b','timer','Zeitmesser','Die erste Luxusuhr','watches',1],
  ['gold1','b','coins','Goldreserve','Den ersten Goldbarren im Tresor','gold',1],
  ['gold10','g','coins','Fort Knox','10 Goldbarren im Tresor','gold',10],
  ['jet','g','send','Jetset','Hubschrauber, Yacht oder Privatjet gekauft','jet',1]]],
 ['Liga',[
  ['send1','b','send','Spendabel','Einem anderen Fahrer Geld überwiesen','sent',1]]]
].map(function(c){return [c[0],c[1].map(function(a){return {id:a[0],t:a[1],ic:a[2],n:a[3],d:a[4],k:a[5],goal:a[6],cat:c[0]};})];});
var ACHL=[].concat.apply([],ACH.map(function(c){return c[1];}));
function mioS(v){return (v<0?'− ':'')+'€ '+fmtP(Math.round(Math.abs(v)/1e4)/100)+' Mio.';}
function oddsS(o){return (+o).toLocaleString('de-DE',{minimumFractionDigits:2,maximumFractionDigits:2});}
/* Vermögen: Konto + Aktien + Gold + Sachwerte (Häuser, Autos, Uhren, Extras zum Wiederverkaufswert 80 %) */
function sachOf(o){var v=0;function add(L,arr){(arr||[]).forEach(function(id){var x=byId(L,id);if(x)v+=x.p*0.8;});}add(HOUSES,o.houses);add(CARS,o.cars);add(WATCHES,o.watches);add(EXTRAS,o.extras);return v;}
function nwOf(o){var dep=0;Object.keys(o.hold||{}).forEach(function(k){var h=o.hold[k];if(h&&h.n>0&&byTk(k))dep+=h.n*price(k);});var c=+o.cash||0,g=(+o.gold||0)*goldPrice()+(+o.btc||0)*btcPrice(),s=sachOf(o);return {cash:c,dep:dep,gold:g,sach:s,tot:c+dep+g+s};}
function myNw(){var L=P.life;return nwOf({cash:P.cash,hold:P.hold,gold:P.gold?P.gold.n:0,btc:P.btc?P.btc.n:0,houses:L.houses,cars:L.cars,watches:L.watches,extras:L.extras});}
function rankRows(){var out=[];DRV.forEach(function(d){var o=null,ac=0,pr=PROFILES[d.n];
    if(d.n===ME&&P){o=myNw();ac=Object.keys(P.ach||{}).length;}else if(pr&&pr.cash!=null){o=nwOf(pr);ac=pr.ach?Object.keys(pr.ach).length:0;}
    if(o)out.push({n:d.n,d:d,v:o,ach:ac});});
  out.sort(function(a,b){return b.v.tot-a.v.tot;});out.forEach(function(r,i){r.pos=i+1;});return out;}
function myRank(){var r=rankRows(),m=null;r.forEach(function(x){if(x.n===ME)m=x;});return m&&r.length>1?{pos:m.pos,of:r.length}:null;}
/* Rennsport-Erfolge aus allen echten Saisons (Fahrer per Name) */
function raceStats(name){var st={starts:0,pts:0,pod:0,win:0,pole:0,fl:0,dotd:0,ot:0,clean:0,hat:0,champ:0};
  (DATA.seasons||[]).forEach(function(s){if(s.demo)return;var me=(s.drivers||[]).filter(function(x){return x.name===name;})[0];if(!me)return;var id=me.id,rs=s.races||[];
    rs.forEach(function(r){if(!done(r))return;var x=resOf(r,id),ok=x&&!x.s&&x.p;if(x&&x.s!=='DNS')st.starts++;if(x&&pts(s,r,id)>0)st.pts++;if(ok&&x.p<=3)st.pod++;if(ok&&x.p===1)st.win++;
      if(r.pole===id)st.pole++;if(r.fl===id)st.fl++;if(r.dotd===id)st.dotd++;if(r.ot===id)st.ot++;if(r.clean===id)st.clean++;if(ok&&x.p===1&&r.pole===id&&r.fl===id)st.hat++;});
    if(rs.length&&rs.every(done)){var rw=driverRows(s);if(rw[0]&&rw[0].id===id)st.champ++;}});
  return st;}
function achVals(){var s=raceStats(ME),L=P.life,b=P.bets||[],nw=myNw();
  function has(re){return P.ledger.some(function(x){return re.test(x.l);})?1:0;}
  var kinds=Object.keys(P.hold).filter(function(k){return P.hold[k].n>0&&byTk(k);}).length;
  return {starts:s.starts,pts:s.pts,pod:s.pod,win:s.win,pole:s.pole,fl:s.fl,dotd:s.dotd,ot:s.ot,clean:s.clean,hat:s.hat,champ:s.champ,
    nw:nw.tot,buy:(has(/^Kauf \d/)||kinds)?1:0,kinds:kinds,dep:nw.dep,div:has(/^Dividende/),
    bets:b.length,betw:b.filter(function(x){return x.st==='win';}).length,betx:b.some(function(x){return x.st==='win'&&x.odds>=5;})?1:0,
    houses:(L.houses||[]).length,cars:(L.cars||[]).length,watches:(L.watches||[]).length,gold:P.gold?P.gold.n:0,
    jet:(L.extras||[]).some(function(id){return id!=='rig';})?1:0,sent:has(/^Überweisung an/)};}
function achCheck(){if(!ME||!P)return;var v;try{v=achVals();}catch(e){return;}var A=P.ach||(P.ach={}),nu=[];V.achV=v;
  ACHL.forEach(function(a){if(!A[a.id]&&v[a.k]>=a.goal){A[a.id]=Date.now();nu.push(a);}});
  if(nu.length){save();if(V.achReady)nu.forEach(function(a){toast('<b>Erfolg freigeschaltet: '+esc(a.n)+'</b><br>'+esc(a.d));});}}
function fmtGoal(a,v){return a.k==='nw'||a.k==='dep'?mio(Math.max(0,v))+' / '+mio(a.goal):fmtP(Math.min(v,a.goal))+' / '+fmtP(a.goal);}
/* Seltenheit wie bei Steam: Anteil der Fahrer, deren Erfolge schon berechnet sind (öffentliche Profile mit Erfolgen, eigener Stand direkt aus P) */
function achPct(id){var t=0,n=0;Object.keys(PROFILES).forEach(function(k){var x=k===ME&&P?P.ach:PROFILES[k].ach;if(!x||typeof x!=='object')return;t++;if(x[id])n++;});if(ME&&P&&P.ach&&!PROFILES[ME]){t++;if(P.ach[id])n++;}return t>1?n/t:null;}
function rarCls(p){return p==null?'':p<=.10?'rg':p<=.25?'rs':p<=.40?'rb':'rw';}
function rarTxt(p){var v=p*100;return (v<10&&v>0?v.toLocaleString('de-DE',{maximumFractionDigits:1}):Math.round(v))+' %';}
function rarLbl(p){return p===0?'Noch niemand':rarTxt(p)+' der Fahrer';}
function badge(a,on,v){var prog=!on&&v!=null&&a.goal>1,pc=achPct(a.id),rc=rarCls(pc);
  return '<div class="ach '+a.t+(on?'':' off')+(rc?' '+rc:'')+'" title="'+esc(TIERS[a.t]+' · '+a.d+(pc!=null?' · '+rarTxt(pc)+' der Fahrer haben diesen Erfolg':''))+'"><span class="hx"><i>'+ico(a.ic)+'</i></span><b>'+esc(a.n)+'</b><small>'+esc(a.d)+'</small>'+(pc!=null?'<em class="rar '+rc+'">'+rarLbl(pc)+'</em>':'')+
    (prog?'<span class="pg"><span style="width:'+Math.round(Math.min(1,Math.max(0,v)/a.goal)*100)+'%"></span></span><small>'+fmtGoal(a,v)+'</small>':'')+'</div>';}
function achStrip(){var A=P.ach||{},v=V.achV||{},got=ACHL.filter(function(a){return A[a.id];}).sort(function(x,y){return A[y.id]-A[x.id];});
  var nx=ACHL.filter(function(a){return !A[a.id];}).map(function(a){return {a:a,p:Math.min(1,(v[a.k]||0)/a.goal)};}).sort(function(x,y){return y.p-x.p;}).slice(0,3);
  return '<section class="panel cb-card ach-card" style="--c:var(--gold);margin-bottom:18px"><div class="ach-hd"><h3>'+ico('award')+'Erfolge</h3><span class="muted">'+got.length+' von '+ACHL.length+'</span><button class="btn sec" data-a="achall">Alle ansehen</button></div>'+
    '<div class="ach-bar"><span style="width:'+Math.round(got.length/ACHL.length*100)+'%"></span></div><div class="ach-two"><div><p class="eyebrow">Zuletzt freigeschaltet</p><div class="ach-row">'+
    (got.length?got.slice(0,5).map(function(a){return badge(a,true);}).join(''):'<p class="muted" style="margin:0">Noch keine Erfolge. Fahr Rennen, handle an der Börse oder platziere eine Wette.</p>')+'</div></div>'+
    (nx.length?'<div><p class="eyebrow">Als Nächstes</p><div class="ach-row">'+nx.map(function(x){return badge(x.a,false,v[x.a.k]||0);}).join('')+'</div></div>':'')+'</div></section>';}
function ovBind(){var o=document.querySelector('#ov .ov');if(o)o.addEventListener('click',function(e){if(e.target===o)ob();});}
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&document.querySelector('#ov .wn'))ob();});
function achAll(){var A=P.ach||{},v=V.achV||{},d=D(ME),t=T(d&&d.t0)||{color:'#4A505C'},n=ACHL.filter(function(a){return A[a.id];}).length;
  document.getElementById('ov').innerHTML='<div class="ov"><div class="wn ach-all" style="--tc:'+t.color+'"><div class="wn-hd"><button class="wn-x" data-a="close" aria-label="Schließen">✕</button><p class="eyebrow">Mein Bereich · '+esc(ME)+'</p><h2>Erfolge</h2>'+
    '<div class="ach-bar lt"><span style="width:'+Math.round(n/ACHL.length*100)+'%"></span></div><p style="margin:0">'+n+' von '+ACHL.length+' freigeschaltet · Bronze, Silber, Gold und Platin<br><small style="opacity:.8">Seltenheit: golden schimmernd bis 10 % der Fahrer, Silber bis 25 %, Bronze bis 40 %, Weiß darüber</small></p></div><div class="wn-bd">'+
    ACH.map(function(c){return '<h4>'+esc(c[0])+'</h4><div class="ach-grid">'+c[1].map(function(a){return badge(a,!!A[a.id],v[a.k]||0);}).join('')+'</div>';}).join('')+
    '</div><div class="wn-ft"><button class="btn gold" data-a="close">Schließen</button></div></div></div>';ovBind();}
/* „Seit deinem letzten Besuch“: nur Dinge, die ohne eigenes Zutun passiert sind (Rennen, Umrechnungen, Dividenden, Überweisungen, Wetten, Erfolge) */
var PASSIVE=/^(Punkte|Korrektur|Festgehalt|Nachzahlung|Startgeld|Konstrukteurs|Weltmeister|Dividende|Überweisung von|Abbuchung|Wette gewonnen)/;
function licon(l){return /Punkte|Bonus|Weltmeister/.test(l)?['medal','gold']:/Gehalt|Startgeld/.test(l)?['banknote','ok']:/Dividende/.test(l)?['coins','violet']:/berweis|Abbuchung/.test(l)?['send','']:/Wette/.test(l)?['dices','red']:['receipt',''];}
function whatsNew(){
  if(!ME||!P||V.wnDone)return;V.wnDone=true;
  var base=V.prevVisit||0,now=Date.now(),A=P.ach||{};
  var L=P.ledger.filter(function(x){return (x.chg&&x.chg>base)||(x.at>base&&PASSIVE.test(x.l));});
  var bets=(P.bets||[]).filter(function(b){return b.st&&b.at>base;});
  var ach=ACHL.filter(function(a){return A[a.id]>base;});
  var rk=Object.keys(PROFILES).length?myRank():null,prk=P.seenRank;
  P.seen=now;if(rk)P.seenRank=rk.pos;save();
  if(!base||!(L.length||bets.length||ach.length))return;
  var dc=L.reduce(function(s,x){return s+(x.at>base?x.v:(+x.dv||0));},0),Ld=L.filter(function(x){return !/^Wette gewonnen/.test(x.l);});
  var d=D(ME),t=T(d&&d.t0)||{color:'#4A505C'},nr=nextRace();
  var when=new Date(base).toLocaleString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  var cell=function(ic,lb,v,sub,cls){return '<div><span>'+ico(ic)+lb+'</span><b class="'+(cls||'')+'">'+v+'</b><small>'+sub+'</small></div>';};
  var row=function(x){var c=licon(x.l),ch=x.chg&&x.chg>base&&!(x.at>base),v=ch?(+x.dv||0):x.v;
    return '<div class="cb-ln"><span class="cb-qi sm '+c[1]+'">'+ico(c[0])+'</span><span class="t">'+esc(x.l)+(ch?' <span class="tag chg">geändert</span>':'')+'</span><b class="'+(v>=0?'up':'dn')+'">'+(v>=0?'+ ':'− ')+eur(Math.abs(Math.round(v)))+'</b></div>';};
  var brow=function(b){var w=b.st==='win';return '<div class="cb-ln"><span class="cb-qi sm '+(w?'ok':'red')+'">'+ico(w?'check':'x')+'</span><span class="t">'+esc(b.label)+'<small class="muted">'+eur(b.stake)+' zu '+oddsS(b.odds)+(b.pos?' · '+(b.pos===99?'nicht gewertet':'Platz '+b.pos):'')+'</small></span><b class="'+(w?'up':'dn')+'">'+(w?'+ '+eur(Math.round(b.stake*b.odds)):'verloren')+'</b></div>';};
  var rsub=!rk?'':prk&&prk>rk.pos?'▲ '+(prk-rk.pos)+(prk-rk.pos===1?' Platz':' Plätze')+' besser':prk&&prk<rk.pos?'▼ '+(rk.pos-prk)+(rk.pos-prk===1?' Platz':' Plätze')+' schlechter':'von '+rk.of+' Fahrern';
  var h='<div class="ov"><div class="wn" style="--tc:'+t.color+'"><div class="wn-hd"><button class="wn-x" data-a="close" aria-label="Schließen">✕</button><p class="eyebrow">Seit deinem letzten Besuch · '+esc(when)+' Uhr</p><h2>Willkommen zurück, '+esc(ME)+'</h2><div class="wn-sum">'+
    cell('wallet','Kontostand',(dc>=0?'+ ':'− ')+eur(Math.abs(Math.round(dc))),'durch Rennen, Dividenden &amp; Co.',dc>=0?'up':'dn')+
    (rk?cell('crown','Rangliste','Platz '+rk.pos,rsub):cell('landmark','Vermögen',mioS(myNw().tot),'Konto, Aktien, Gold, Sachwerte'))+
    cell('award','Erfolge',ach.length?'+ '+ach.length:Object.keys(A).length,ach.length?'neu freigeschaltet':'von '+ACHL.length+' freigeschaltet')+'</div></div><div class="wn-bd">'+
    (Ld.length?'<h4>'+ico('receipt')+'Kontobewegungen</h4>'+Ld.slice(0,8).map(row).join('')+(Ld.length>8?'<p class="muted wn-more">und '+(Ld.length-8)+' weitere Buchungen in der Übersicht</p>':''):'')+
    (bets.length?'<h4>'+ico('dices')+'Wetten ausgewertet</h4>'+bets.map(brow).join(''):'')+
    (ach.length?'<h4>'+ico('award')+'Neue Erfolge</h4><div class="ach-row">'+ach.slice(0,10).map(function(a){return badge(a,true);}).join('')+'</div>'+(ach.length>10?'<p class="muted wn-more">und '+(ach.length-10)+' weitere: alle unter Übersicht, Erfolge</p>':''):'')+
    (nr?'<div class="wn-next">'+ico('timer')+'<span>Nächstes Rennen: <b>'+esc(nr.name||'')+'</b>'+(nr.dateLabel||nr.date?' · '+esc(nr.dateLabel||nr.date):'')+'</span></div>':'')+
    '</div><div class="wn-ft"><button class="btn gold" data-a="close">Alles klar</button></div></div></div>';
  document.getElementById('ov').innerHTML=h;ovBind();
}
function rankPill(){var r=Object.keys(PROFILES).length?myRank():null;return r?'<span class="cb-pill" data-a="tab" data-id="rank" style="cursor:pointer">'+ico('crown')+'Vermögen: Platz '+r.pos+' von '+r.of+'</span>':'';}
function vRank(){
  var R=ME?rankRows():rankRows(),miss=DRV.filter(function(d){return !R.some(function(r){return r.n===d.n;});}),max=1;
  R.forEach(function(r){max=Math.max(max,r.v.tot);});
  var h='<div class="sec-head"><div><p class="eyebrow">Mein Bereich · alle Fahrer</p><h2>Rangliste</h2><p class="muted" style="margin:6px 0 0">Wer ist der reichste GFL-Fahrer? Gezählt wird das ganze Vermögen: Konto, Aktien, Gold und Sachwerte (Häuser, Autos, Uhren und Extras zum Wiederverkaufswert).</p></div></div>';
  if(!R.length)return h+'<div class="panel"><p class="muted" style="margin:0">Die Rangliste wird geladen …</p></div>';
  var C=[['cash','Konto','#3DDC84'],['dep','Aktien','#7aa2ff'],['gold','Gold','#FFCC00'],['sach','Sachwerte','#c39bff']];
  h+='<div class="rk-pod">'+[1,0,2].map(function(i){var r=R[i];if(!r)return '<div></div>';var t=T(r.d.t0)||{color:'#4A505C',name:'ohne Team'};
    return '<button class="rk-p p'+(i+1)+(r.n===ME?' me':'')+'" style="--tc:'+t.color+'" data-a="rkgo" data-id="'+esc(r.n)+'"><span class="rk-medal">'+(i+1)+'</span><span class="ava" style="--tc:'+t.color+'">'+ini(r.n)+'</span><b>'+esc(r.n)+'</b><small>'+esc(t.name)+'</small><em>'+mioS(r.v.tot)+'</em></button>';}).join('')+'</div>';
  h+='<section class="panel"><div class="rk-h"><span>#</span><span>Fahrer</span><span>Aufteilung</span><span>Erfolge</span><span style="text-align:right">Vermögen</span></div>'+R.map(function(r){var t=T(r.d.t0)||{color:'#4A505C',name:'ohne Team'},pos=0;
      C.forEach(function(c){pos+=Math.max(0,r.v[c[0]]);});var w=Math.max(0,r.v.tot)/max;
      return '<button class="rk-row'+(r.n===ME?' me':'')+'" data-a="rkgo" data-id="'+esc(r.n)+'"><span class="rk-pos">'+r.pos+'</span><span class="rk-who"><span class="ava" style="--tc:'+t.color+'">'+ini(r.n)+'</span><span><b>'+esc(r.n)+(r.n===ME?' (du)':'')+'</b><small>'+esc(t.name)+'</small></span></span>'+
        '<span class="rk-split" title="'+esc(C.map(function(c){return c[1]+': '+mio(r.v[c[0]]);}).join(' · '))+'"><span style="width:'+Math.round(w*100)+'%">'+C.map(function(c){var x=Math.max(0,r.v[c[0]]);return x&&pos?'<i style="width:'+(x/pos*100).toFixed(1)+'%;background:'+c[2]+'"></i>':'';}).join('')+'</span></span>'+
        '<span class="rk-ach">'+ico('award')+r.ach+'</span><span class="rk-tot'+(r.v.tot<0?' dn':'')+'">'+mioS(r.v.tot)+'</span></button>';}).join('')+
    '<div class="rk-leg">'+C.map(function(c){return '<span><i style="background:'+c[2]+'"></i>'+c[1]+'</span>';}).join('')+'</div></section>';
  if(miss.length)h+='<p class="note" style="margin-top:14px">Noch nicht in der Rangliste, weil „Mein Bereich“ noch nicht genutzt: '+miss.map(function(d){return esc(d.n);}).join(', ')+'.</p>';
  return h;
}

window.GB={rpc:rpc,online:function(){return ONLINE;},prof:function(){return PROFILES;},team:function(){var d=ME&&D(ME);return d?T(d.t0):null;},P:function(){return P;},ME:function(){return ME;},V:V,money:money,save:save,toast:toast,esc:esc,eur:eur,render:render,renderMain:renderMain,vBets:vBets,ob:ob};
function start(){
  var bust='?t='+Date.now();
  /* Ligadaten plus Änderungen aus Stewards-Büro und Kalender, die GitHub noch nicht übernommen hat (site/abgleich.js) */
  var dat=fetch('daten.json'+bust).then(function(r){return r.json();});
  Promise.all([window.GFLAbgleich?GFLAbgleich.laden(dat):dat,fetch('marktwerte.json'+bust).then(function(r){return r.json();}),fetch('bewertung.json'+bust).then(function(r){return r.json();}).catch(function(){return {};})])
  .then(function(res){DATA=res[0];MWD=res[1];BEW=res[2]||{};build();
    var m=ls('gfl-bereich-me');var tab=(location.hash||'').slice(1);if(['acc','hub','home','vault','mkt','shop','bets','drv','rank','casino'].indexOf(tab)>=0)V.tab=tab==='bets'?'casino':tab;if(tab==='bets')V.cz='bets';
    loadProfiles();
    if(m&&D(m)){sb('/rest/v1/players?select=state&name=eq.'+encodeURIComponent(m)).then(function(rows){if(rows&&rows.length){ONLINE=true;login(m,rows[0].state);}else{ME=null;ls('gfl-bereich-me',null);render();ob('code',m);var e=document.getElementById('codeerr');if(e)e.textContent=NEUAN;}})
      .catch(function(){login(m);toast('Server gerade nicht erreichbar, Spielstand nur auf diesem Gerät.');});}
    else{render();if(!ls('gfl-bereich-seen')){ls('gfl-bereich-seen',1);ob('who');}}})
  .catch(function(e){document.getElementById('main').innerHTML='<div class="panel"><h3>Daten konnten nicht geladen werden</h3><p class="muted">'+esc(e&&e.message)+'</p></div>';});
}
start();
})();
