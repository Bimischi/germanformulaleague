/* GFL Teamchef · Garage: das eigene Auto in 3D gestalten (Farben, Design, Lack, Felgen, Fahrzeug)
   Gespeichert wird in den Einstellungen (freies Rennen) und in beiden Karrieren. Braucht teamchef3d.js (TC3D.garage). */
(()=>{'use strict';
const C=window.TCC,$=s=>document.querySelector(s),esc=C.esc;
const FARB=['#0d0f14','#f2f2f2','#e10600','#ffd400','#27f4d2','#1e41ff','#52e252','#a855f7','#f97316','#ff87bc','#9aa0a6'];
const FELGEN=[['','Standard'],['#16181c','Schwarz'],['#c9ccd1','Silber'],['#c9a227','Gold'],['#f2f2f2','Weiß'],['team','Teamfarbe']];
const FZN=window.TCC&&TCC.FZG?Object.fromEntries(Object.entries(TCC.FZG).map(([k,l])=>[k,l.map(d=>[d.n,d.z])])):{GT3:[['Porsche 911 GT3 R','992'],['Audi R8 LMS Evo','V10'],['Mercedes-AMG GT3 Evo','V8']],GT4:[['Porsche 718 Cayman GT4','Clubsport'],['Audi R8 LMS GT4','V10'],['Mercedes-AMG GT4','V8']]};
let W=null,G=null,ZU='hm',TN0='',busy=0;
const chip=(k,v,on,t,sm)=>'<button class="chip'+(on?' on':'')+'" data-g="'+k+'" data-v="'+v+'">'+t+(sm?'<small>'+sm+'</small>':'')+'</button>';
const sw=(k,c,on)=>'<button class="sw'+(on?' on':'')+'" style="background:'+c+'" data-g="'+k+'" data-v="'+c+'" title="'+c+'"></button>';
const pick=(k,c)=>'<label class="sw gpick" title="Eigene Farbe" style="background:conic-gradient(red,yellow,lime,cyan,blue,magenta,red);position:relative;overflow:hidden"><input type="color" data-g="'+k+'" value="'+c+'" style="opacity:0;position:absolute;inset:0;width:100%;height:100%;cursor:pointer"></label>';
function start(){const S=C.SET,o={kl:C.CLS[S.ser]?S.ser:'F1',fz:S.fz|0,tn:S.tn,col:S.col,c2:S.c2||'#0d0f14',c3:S.c3||'#f2f2f2',mu:S.mu|0,ak:S.ak?1:0,mv:S.mv|0,gl:S.gl==null?1:S.gl|0,fe:S.fe||''};
  if(ZU==='kar'&&window.TCK&&TCK.aussehen){const k=TCK.aussehen();Object.assign(o,{tn:k.tn,col:k.col,c2:k.c2,c3:k.c3,mu:k.mu|0,ak:k.ak?1:0,mv:k.mv|0,gl:k.gl==null?1:k.gl|0,fe:k.fe||''});
    const kl=k.kl||'GT4';o.kl=kl;o.fz=(k.fz&&k.fz[kl])|0;}
  return o;}
function panel(){const w=W,M=C.MUSTER;
  return '<h4>Vorschau-Klasse</h4><div class="chips">'+[['F1','F1'],['F2','F2'],['F3','F3'],['F4','F4'],['GT3','GT3'],['GT4','GT4'],['HY','Hypercar'],['LMP2','LMP2'],['LMP3','LMP3']].map(([k,n])=>chip('kl',k,w.kl===k,n)).join('')+'</div>'+
    (FZN[w.kl]&&FZN[w.kl].length>1?'<h4>Fahrzeug '+w.kl+'</h4><div class="chips">'+FZN[w.kl].map(([n,sm],i)=>chip('fz',i,w.fz===i,n,sm)).join('')+'</div>':'')+
    '<h4>Teamname</h4><input class="inp" data-g="tn" maxlength="24" value="'+esc(w.tn)+'">'+
    '<h4>Teamfarbe</h4><div class="chips">'+C.PAL.map(c=>sw('col',c,c===w.col)).join('')+pick('col',w.col)+'</div>'+
    '<h4>Zweitfarbe</h4><div class="chips">'+FARB.map(c=>sw('c2',c,c===w.c2)).join('')+pick('c2',w.c2)+'</div>'+
    '<h4>Design</h4><div class="chips">'+M.map((n,i)=>chip('mu',i,w.mu===i,n)).join('')+'</div>'+
    (w.mu?'<h4>Design verschieben</h4><input type="range" min="-3" max="3" step="1" data-g="mv" value="'+w.mv+'">':'')+
    (w.mu&&w.mu!==4?'<h4>Akzentlinie</h4><div class="chips">'+chip('ak',0,!w.ak,'Aus')+FARB.map(c=>sw('c3',c,w.ak&&c===w.c3)).join('')+pick('c3',w.c3)+'</div>':'')+
    '<h4>Lack</h4><div class="chips">'+['Matt','Glanz','Metallic'].map((n,i)=>chip('gl',i,w.gl===i,n)).join('')+'</div>'+
    '<h4>Felgen</h4><div class="chips">'+FELGEN.map(([v,n])=>chip('fe',v,w.fe===v,n)).join('')+'</div>';}
function zeichne(){const p=$('#gar .gar-b');if(!p)return;const y=p.scrollTop;p.innerHTML=panel();p.scrollTop=y;$('#gar .gar-tn b').textContent=W.tn||'Dein Team';
  const fzl=FZN[W.kl];$('#gar .gar-tn span').textContent=(W.kl==='F1'?'Formel 1':C.CLS[W.kl].n+(fzl?' · '+(fzl[W.fz]||fzl[0])[0]:''));}
async function zeige(){if(!G)return;const L=C.CLS[W.kl];const st=$('#gar .gar-st');busy++;if(st)st.textContent='Auto wird geladen …';
  try{await G.setz(Object.assign({},W,{L:L.L,W:L.w}));if(st&&busy===1)st.textContent='';}catch(e){if(st)st.textContent='Das Auto konnte nicht geladen werden.';}finally{busy--;}}
function speichern(){const S=C.SET,w=W;Object.assign(S,{col:w.col,c2:w.c2,c3:w.c3,mu:w.mu,ak:w.ak,mv:w.mv,gl:w.gl,fe:w.fe});if(FZN[w.kl]&&FZN[w.kl].length>1)S.fz=w.fz;
  if(w.tn.trim()&&w.tn!==TN0)S.tn=w.tn.trim();C.saveSet();
  if(window.TCK&&TCK.look){const o={col:w.col,c2:w.c2,c3:w.c3,mu:w.mu,ak:w.ak,mv:w.mv,gl:w.gl,fe:w.fe};if(FZN[w.kl]&&FZN[w.kl].length>1)o.fz={[w.kl]:w.fz};if(w.tn.trim()&&w.tn!==TN0)o.tn=w.tn.trim();TCK.look(o);}
  // läuft gerade ein Rennen, bekommen deine Autos die neuen Farben sofort
  const R=C.R;if(R&&!R.net)R.cars.forEach(c=>{if(c.me){Object.assign(c.team,{col:w.col,c2:w.c2,c3:w.c3,mu:w.mu,ak:w.ak,mv:w.mv,gl:w.gl,fe:w.fe});}});
  if(window.TC3D&&TC3D.neuLack)TC3D.neuLack();}
function zu(sp){if(sp)speichern();if(G){G.stop();G=null;}const g=$('#gar');if(g){g.classList.remove('on');g.innerHTML='';}
  if(ZU==='kar'&&window.TCK)TCK.open();else if(ZU==='setup')C.openSetup();else C.hauptmenu('start');}
function open(zurueck){ZU=zurueck||'hm';W=start();TN0=W.tn;let g=$('#gar');if(!g){g=document.createElement('div');g.id='gar';document.body.appendChild(g);}
  $('#md').classList.remove('on');
  g.innerHTML='<canvas></canvas><div class="gar-tn"><b></b><span></span></div><div class="gar-st">Garage wird vorbereitet …</div>'+
    '<div class="gar-hint">Ziehen zum Drehen · Mausrad zum Zoomen</div>'+
    '<div class="gar-p"><div class="gar-h"><b>Garage</b><span>Gilt für freie Rennen und beide Karrieren.</span></div><div class="gar-b"></div>'+
    '<div class="gar-f"><button class="btn" data-g="ab">Abbrechen</button><button class="btn on" data-g="ok">Speichern</button></div></div>';
  g.classList.add('on');zeichne();
  TC3D.garage(g.querySelector('canvas')).then(x=>{if(!$('#gar.on')){x.stop();return;}G=x;zeige();}).catch(e=>{const st=$('#gar .gar-st');if(st)st.textContent='3D ist in diesem Browser nicht verfügbar: '+e.message;});}
document.addEventListener('click',e=>{const b=e.target.closest('#gar [data-g]');if(!b||b.tagName==='INPUT')return;const k=b.dataset.g,v=b.dataset.v;
  if(k==='ok')return zu(true);if(k==='ab')return zu(false);
  if(k==='kl'){W.kl=v;if(window.TCK&&TCK.aussehen&&ZU==='kar'){const a=TCK.aussehen();W.fz=(a.fz&&a.fz[v])|0;}if(!FZN[v]||W.fz>=FZN[v].length)W.fz=0;}
  else if(k==='fz')W.fz=+v;else if(k==='col'||k==='c2')W[k]=v;else if(k==='c3'){W.c3=v;W.ak=1;}else if(k==='ak')W.ak=0;
  else if(k==='mu'){W.mu=+v;if(W.mu===0)W.mv=0;}else if(k==='gl')W.gl=+v;else if(k==='fe')W.fe=v;else return;
  zeichne();zeige();});
document.addEventListener('input',e=>{const t=e.target;if(!t.closest||!t.closest('#gar'))return;const k=t.dataset.g;
  if(k==='tn'){W.tn=t.value;$('#gar .gar-tn b').textContent=W.tn||'Dein Team';return;}
  if(k==='mv'){W.mv=+t.value;zeige();return;}
  if(k==='col'||k==='c2'||k==='c3'){W[k]=t.value;if(k==='c3')W.ak=1;zeige();}});
document.addEventListener('change',e=>{const t=e.target;if(t.closest&&t.closest('#gar')&&t.type==='color')zeichne();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#gar.on')){e.stopPropagation();zu(false);}},true);
window.TCG={open};
})();
