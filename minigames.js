/* GFL Minigames: eigene Wertung je Spiel, Strecke, Klasse und Art – getrennt von den Garagen-Autos.
   Schnittstelle für die Spiele (window.GFLMini):
     GFLMini.ergebnis({spiel:'teamchef'|'rennspiel3d', strecke:'melbourne', klasse:'F1'|'GT3'|…, art:'runde'|'rennen', wert:Zahl, info:{…}})
       runde  = Rundenzeit in Sekunden (kleiner = besser)
       rennen = WM-Punkte des Teams (größer = besser), info {platz, runden, teamName}
       Speichert lokal (localStorage 'gfl-minigames') und, wenn in Mein Bereich angemeldet, online (Supabase mg_submit).
       → Promise {ok, neu (lokale Bestmarke), best, online (true/false), fehler}
     GFLMini.bestenliste(spiel, strecke, klasse, art) → Promise [{platz, name, wert, info, at, ich}]
     GFLMini.alle() → Promise aller Einträge (für die Übersicht), GFLMini.lokal() → lokaler Speicher
   Nur Lesen braucht keinen Login. Ohne Mein-Bereich-Login wird nur lokal gespeichert. */
(function(){
  var SB_URL='https://vrcofsvkwnauopitufbi.supabase.co',SB_KEY='sb_publishable_zoC5b-PDcL0FT6MnL7FMNw_kNTcREWl';
  function OFFf(){try{return /^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&!!localStorage.getItem('gfl-offline');}catch(e){return false;}}
  var LK='gfl-minigames';
  var SPIELE={teamchef:'Teamchef',rennspiel3d:'3D-Rennspiel'},ARTEN={runde:'Schnellste Runde',rennen:'Rennergebnis'};
  function ls(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v));}catch(e){return null;}}
  function me(){var m=ls('gfl-bereich-me');return typeof m==='string'&&m?m:null;}
  function besser(art,a,b){return art==='runde'?a<b:a>b;}
  function norm(o){
    if(!o||!SPIELE[o.spiel]||!ARTEN[o.art])return null;
    var w=+o.wert,st=String(o.strecke||'').toLowerCase(),kl=String(o.klasse||'').toUpperCase();
    if(!isFinite(w)||!/^[a-z0-9-]{2,24}$/.test(st)||!/^[A-Z0-9]{2,6}$/.test(kl))return null;
    if(o.art==='runde'&&(w<20||w>600))return null;
    if(o.art==='rennen'&&(w<0||w>1000))return null;
    var info={};try{info=JSON.parse(JSON.stringify(o.info||{}));if(JSON.stringify(info).length>2000)info={};}catch(e){info={};}
    return {spiel:o.spiel,strecke:st,klasse:kl,art:o.art,wert:o.art==='runde'?Math.round(w*1000)/1000:Math.round(w),info:info};
  }
  function key(o){return [o.spiel,o.strecke,o.klasse,o.art].join('|');}
  function store(){var s=ls(LK);if(!s||typeof s!=='object')s={};if(!s.best)s.best={};if(!s.verlauf)s.verlauf=[];return s;}
  /* Server: nur mit vorhandener Mein-Bereich-Anmeldung (kein neuer anonymer Login aus dem Spiel heraus) */
  function auth(){
    var s=ls('gfl-sb');if(!s||!s.at)return Promise.reject(new Error('nicht angemeldet'));
    if(s.exp>Date.now()+60000)return Promise.resolve(s);
    if(!s.rt)return Promise.reject(new Error('Anmeldung abgelaufen'));
    return fetch(SB_URL+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:s.rt})})
      .then(function(r){if(!r.ok)throw new Error('Anmeldung abgelaufen');return r.json();})
      .then(function(j){var n={at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000};ls('gfl-sb',n);return n;});
  }
  function online(){return !OFFf()&&!!me()&&!!(ls('gfl-sb')||{}).at;}
  function ergebnis(o){
    var e=norm(o);if(!e)return Promise.resolve({ok:false,fehler:'ungültiges Ergebnis'});
    var s=store(),k=key(e),alt=s.best[k],neu=!alt||besser(e.art,e.wert,alt.wert),at=Date.now();
    if(neu)s.best[k]={wert:e.wert,info:e.info,at:at};
    s.verlauf.unshift({k:k,wert:e.wert,at:at});s.verlauf=s.verlauf.slice(0,60);ls(LK,s);
    var res={ok:true,neu:neu,best:s.best[k].wert,online:false};
    try{window.dispatchEvent(new CustomEvent('gfl-minigame',{detail:{ergebnis:e,neu:neu}}));}catch(x){}
    if(!online())return Promise.resolve(res);
    return auth().then(function(a){return fetch(SB_URL+'/rest/v1/rpc/mg_submit',{method:'POST',headers:{apikey:SB_KEY,Authorization:'Bearer '+a.at,'Content-Type':'application/json'},
        body:JSON.stringify({p_spiel:e.spiel,p_strecke:e.strecke,p_klasse:e.klasse,p_art:e.art,p_wert:e.wert,p_info:e.info})});})
      .then(function(r){return r.json().catch(function(){return null;}).then(function(j){if(!r.ok)throw new Error((j&&j.message)||('Serverfehler '+r.status));return j;});})
      .then(function(j){res.online=true;if(j&&j.best!=null)res.serverBest=+j.best;return res;})
      .catch(function(err){res.fehler=err.message;return res;});
  }
  function lokalListe(f){
    var s=store(),n=me()||'Du',L=[];
    Object.keys(s.best).forEach(function(k){var p=k.split('|'),b=s.best[k];var r={name:n,spiel:p[0],strecke:p[1],klasse:p[2],art:p[3],wert:+b.wert,info:b.info||{},at:b.at,ich:true,lokal:true};if(!f||f(r))L.push(r);});
    return L;
  }
  function holen(q){
    if(OFFf())return Promise.reject(new Error('offline'));
    return fetch(SB_URL+'/rest/v1/minigame_scores?select=name,spiel,strecke,klasse,art,wert,info,versuche,at&'+q,{headers:{apikey:SB_KEY}})
      .then(function(r){if(!r.ok)throw new Error('Serverfehler '+r.status);return r.json();})
      .then(function(l){var m=me();return (l||[]).map(function(r){r.wert=+r.wert;r.at=r.at?Date.parse(r.at):0;r.ich=!!m&&r.name===m;return r;});});
  }
  function sortiert(L){
    L.sort(function(a,b){var ka=key(a),kb=key(b);if(ka!==kb)return ka<kb?-1:1;return (a.art==='runde'?a.wert-b.wert:b.wert-a.wert)||a.at-b.at;});
    var gr={};L.forEach(function(r){var k=key(r);gr[k]=(gr[k]||0)+1;r.platz=gr[k];});return L;
  }
  function bestenliste(spiel,strecke,klasse,art){
    var asc=art==='runde',f=function(r){return r.spiel===spiel&&r.strecke===strecke&&r.klasse===klasse&&r.art===art;};
    var q='spiel=eq.'+encodeURIComponent(spiel)+'&strecke=eq.'+encodeURIComponent(strecke)+'&klasse=eq.'+encodeURIComponent(klasse)+'&art=eq.'+encodeURIComponent(art)+'&order=wert.'+(asc?'asc':'desc')+',at.asc&limit=50';
    return holen(q).then(function(L){
      /* lokale Bestmarke ohne Login dazumischen, damit man sich selbst sieht */
      if(!online()){lokalListe(f).forEach(function(r){r.name=me()||'Du (nur lokal)';L.push(r);});}
      return sortiert(L.filter(f));
    }).catch(function(){return sortiert(lokalListe(f));});
  }
  function alle(){
    return holen('order=at.desc&limit=1000').then(function(L){if(!online())L=L.concat(lokalListe().map(function(r){r.name=me()||'Du (nur lokal)';return r;}));return L;})
      .catch(function(){return lokalListe();});
  }
  function fmt(w,art){
    if(art==='rennen')return Math.round(w)+' Pkt';
    var m=Math.floor(w/60),s=w-m*60;return m+':'+(s<10?'0':'')+s.toFixed(3);
  }
  window.GFLMini={ergebnis:ergebnis,bestenliste:bestenliste,alle:alle,lokal:store,fmt:fmt,SPIELE:SPIELE,ARTEN:ARTEN,online:online};
})();
