/* GFL Teamchef: Strecken (12 Formel-1-Kurse). Streckenaufbau aus dem GFL-Rennspiel (rennspiel3d).
   Welche Strecke gilt, steht in der Adresse (?strecke=spa) oder im Browser (gfl-tc-strecke). Ein Wechsel lädt die Seite neu. */
var TRKS={
  melbourne:{id:'melbourne',name:'Albert Park Circuit',kurz:'Albert Park',ort:'Melbourne',land:'AU',see:1,pitA:420,pitB:140,lat:-37.85,lon:144.97,tz:'Australia/Melbourne',d:'TRACK_MELBOURNE',g3:1},
  spa:{id:'spa',name:'Circuit de Spa-Francorchamps',kurz:'Spa-Francorchamps',ort:'Spa',land:'BE',see:0,pitA:310,pitB:150,rmin:30,lat:50.437,lon:5.971,tz:'Europe/Brussels',d:'TRACK_SPA',g3:1},
  monza:{id:'monza',name:'Autodromo Nazionale Monza',kurz:'Autodromo Monza',ort:'Monza',land:'IT',see:0,pitA:420,pitB:140,lat:45.616,lon:9.281,tz:'Europe/Rome',d:'TRACK_MONZA',g3:1},
  barcelona:{id:'barcelona',name:'Circuit de Barcelona-Catalunya',kurz:'Barcelona-Catalunya',ort:'Barcelona',land:'ES',see:0,pitA:420,pitB:300,lat:41.57,lon:2.261,tz:'Europe/Madrid',d:'TRACK_BARCELONA'},
  montreal:{id:'montreal',name:'Circuit Gilles Villeneuve',kurz:'Gilles Villeneuve',ort:'Montreal',land:'CA',see:0,pitA:360,pitB:150,lat:45.5,lon:-73.526,tz:'America/Toronto',d:'TRACK_MONTREAL'},
  silverstone:{id:'silverstone',name:'Silverstone Circuit',kurz:'Silverstone',ort:'Silverstone',land:'GB',see:0,pitA:300,pitB:220,lat:52.072,lon:-1.016,tz:'Europe/London',d:'TRACK_SILVERSTONE'},
  zandvoort:{id:'zandvoort',name:'Circuit Zandvoort',kurz:'Zandvoort',ort:'Zandvoort',land:'NL',see:0,pitA:340,pitB:220,lat:52.389,lon:4.541,tz:'Europe/Amsterdam',d:'TRACK_ZANDVOORT',g3:1},
  spielberg:{id:'spielberg',name:'Red Bull Ring',kurz:'Red Bull Ring',ort:'Spielberg',land:'AT',see:0,pitA:300,pitB:250,lat:47.22,lon:14.765,tz:'Europe/Vienna',d:'TRACK_SPIELBERG'},
  imola:{id:'imola',name:'Autodromo Enzo e Dino Ferrari',kurz:'Imola',ort:'Imola',land:'IT',see:0,pitA:380,pitB:250,lat:44.344,lon:11.717,tz:'Europe/Rome',d:'TRACK_IMOLA'},
  interlagos:{id:'interlagos',name:'Autódromo José Carlos Pace',kurz:'Interlagos',ort:'São Paulo',land:'BR',see:0,pitA:380,pitB:140,lat:-23.701,lon:-46.697,tz:'America/Sao_Paulo',d:'TRACK_INTERLAGOS'},
  lasvegas:{id:'lasvegas',name:'Las Vegas Strip Circuit',kurz:'Strip Circuit',ort:'Las Vegas',land:'US',see:0,pitA:300,pitB:120,lat:36.115,lon:-115.169,tz:'America/Los_Angeles',d:'TRACK_LASVEGAS'},
  abudhabi:{id:'abudhabi',name:'Yas Marina Circuit',kurz:'Yas Marina',ort:'Abu Dhabi',land:'AE',see:0,pitA:240,pitB:140,lat:24.467,lon:54.603,tz:'Asia/Dubai',d:'TRACK_ABUDHABI'}};
var TRK=(function(){var q=null;try{q=new URLSearchParams(location.search).get('strecke')||localStorage.getItem('gfl-tc-strecke');}catch(e){}
  var t=TRKS[q]&&window[TRKS[q].d]?TRKS[q]:TRKS.melbourne;t.laenge=window[t.d].laenge;return t;})();
var TCT=(function(){
var W=13.5,KERB=1.6,SP=2;                       // Streckenbreite, Curb-Breite, Punktabstand (m)
function catmull(P,steps){var out=[],n=P.length;for(var i=0;i<n;i++){var p0=P[(i-1+n)%n],p1=P[i],p2=P[(i+1)%n],p3=P[(i+2)%n];
  for(var k=0;k<steps;k++){var t=k/steps,t2=t*t,t3=t2*t;out.push([
    .5*((2*p1[0])+(-p0[0]+p2[0])*t+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*t2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*t3),
    .5*((2*p1[1])+(-p0[1]+p2[1])*t+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*t2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*t3)]);}}return out;}
function resample(P,sp){var out=[P[0]],acc=0,n=P.length;for(var i=1;i<=n;i++){var a=P[i-1],b=P[i%n],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),pos=0;
  while(acc+L-pos>=sp){var need=sp-acc;pos+=need;out.push([a[0]+dx*pos/L,a[1]+dy*pos/L]);acc=0;}acc+=L-pos;}
  if(Math.hypot(out[out.length-1][0]-out[0][0],out[out.length-1][1]-out[0][1])<sp*.6)out.pop();return out;}
var TD=window[TRK.d],PITA=TRK.pitA,PITB=TRK.pitB;var raw=TD.pts.slice();if(raw.length>2&&raw[0][0]===raw[raw.length-1][0]&&raw[0][1]===raw[raw.length-1][1])raw.pop();
// Schikane 9/10 am Ende der Geraden am See bleibt wie im Original (Rohpunkte 91-103). Danach Vollgas-Gerade bis vor Kurve 11: Rohpunkte 105-111 auf eine gerade Linie legen
if(TRK.id==='melbourne'&&raw.length===145)(function(){var a=raw[104],b=raw[112];for(var i=105;i<112;i++){var t=(i-104)/8;raw[i]=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}})();
// Lange Stücke gleichmäßig unterteilen: sonst schießt die Kurvenberechnung neben sehr kurzen Stücken über (Haken vor der Start-Ziel-Geraden)
raw=(function(P){var o=[],n=P.length;for(var i=0;i<n;i++){var a=P[i],b=P[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(L/8));for(var j=0;j<k;j++)o.push([a[0]+(b[0]-a[0])*j/k,a[1]+(b[1]-a[1])*j/k]);}return o;})(raw);
function smooth(P,w,it){for(var r=0;r<it;r++){var n=P.length,Q=[];for(var i=0;i<n;i++){var sx=0,sy=0;for(var k=-w;k<=w;k++){var p=P[(i+k+n)%n];sx+=p[0];sy+=p[1];}Q.push([sx/(2*w+1),sy/(2*w+1)]);}P=Q;}return P;}
function plen(P){var L=0;for(var i=0;i<P.length;i++){var a=P[i],b=P[(i+1)%P.length];L+=Math.hypot(b[0]-a[0],b[1]-a[1]);}return L;}
// GPS-Knicke glätten (≈10 m), dann auf die offizielle Länge skalieren
var C=smooth(resample(catmull(raw,8),SP),4,4);(function(){var f=(TD.laenge||plen(C))/plen(C);C=C.map(function(p){return [p[0]*f,p[1]*f];});})();
C=resample(C,SP);
// Restliche Datenknicke: nur Stellen enger als 18 m Radius gezielt nachglätten
(function(){for(var it=0;it<(TRK.rmin?160:60);it++){var n=C.length,bad=[],h=[];for(var i=0;i<n;i++){var a=C[(i-1+n)%n],b=C[(i+1)%n];h[i]=Math.atan2(b[1]-a[1],b[0]-a[0]);}
  for(i=0;i<n;i++){var d=h[(i+5)%n]-h[(i-5+n)%n];while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;if(Math.abs(d)/(10*SP)>1/(TRK.rmin||18))for(var k=-7;k<=7;k++)bad[(i+k+n)%n]=1;}
  if(!bad.length)break;var Q=C.map(function(p){return p.slice();});for(i=0;i<n;i++)if(bad[i]){var sx=0,sy=0;for(k=-2;k<=2;k++){var p=C[(i+k+n)%n];sx+=p[0];sy+=p[1];}Q[i]=[sx/5,sy/5];}C=Q;}
  var f=(TD.laenge||plen(C))/plen(C);C=C.map(function(p){return [p[0]*f,p[1]*f];});})();
C=resample(C,SP);var N=C.length;
var TX=[],TY=[],NX=[],NY=[],S=[0],H=[],CU=[],CORNER=[];
for(var i=0;i<N;i++){var a=C[(i-1+N)%N],b=C[(i+1)%N],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);TX[i]=dx/l;TY[i]=dy/l;NX[i]=-TY[i];NY[i]=TX[i];H[i]=Math.atan2(dy,dx);}
for(i=1;i<=N;i++)S[i]=S[i-1]+Math.hypot(C[i%N][0]-C[i-1][0],C[i%N][1]-C[i-1][1]);
var LEN=S[N];
function adiff(a,b){var d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;}
for(i=0;i<N;i++){CU[i]=adiff(H[(i+5)%N],H[(i-5+N)%N])/(10*SP);}
// Kurven finden (Radius < 115 m), etwas verlängern, kurze Stücke weglassen
var thr=1/115;for(i=0;i<N;i++)CORNER[i]=Math.abs(CU[i])>thr;
var ext=CORNER.slice();for(i=0;i<N;i++)if(CORNER[i])for(var k=-6;k<=6;k++)ext[(i+k+N)%N]=true;CORNER=ext;
(function(){var i0=0;while(CORNER[i0]&&i0<N)i0++;var run=[];for(var j=0;j<=N;j++){var ii=(i0+j)%N;if(CORNER[ii]&&j<N)run.push(ii);else{if(run.length&&run.length<10)run.forEach(function(q){CORNER[q]=false;});run=[];}}})();
// Pfade in Weltkoordinaten
function loopPath(off){var p=new Path2D();for(var i=0;i<=N;i++){var j=i%N,x=C[j][0]+NX[j]*off,y=C[j][1]+NY[j]*off;i?p.lineTo(x,y):p.moveTo(x,y);}p.closePath();return p;}
var P_CENTER=loopPath(0),P_EDGE_L=loopPath(W/2-.2),P_EDGE_R=loopPath(-(W/2-.2));
var P_GRAVEL=new Path2D(),P_KR=new Path2D(),P_KW=new Path2D();
for(i=0;i<N;i++){if(!CORNER[i]||!CORNER[(i+1)%N])continue;var j=(i+1)%N;
  P_GRAVEL.moveTo(C[i][0],C[i][1]);P_GRAVEL.lineTo(C[j][0],C[j][1]);
  var red=Math.floor(S[i]/3)%2===0,P=red?P_KR:P_KW;
  [1,-1].forEach(function(sg){var o1=sg*(W/2-.05),o2=sg*(W/2+KERB);
    P.moveTo(C[i][0]+NX[i]*o1,C[i][1]+NY[i]*o1);P.lineTo(C[j][0]+NX[j]*o1,C[j][1]+NY[j]*o1);P.lineTo(C[j][0]+NX[j]*o2,C[j][1]+NY[j]*o2);P.lineTo(C[i][0]+NX[i]*o2,C[i][1]+NY[i]*o2);P.closePath();});}
var minX=1e9,minY=1e9,maxX=-1e9,maxY=-1e9;C.forEach(function(p){minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minY=Math.min(minY,p[1]);maxY=Math.max(maxY,p[1]);});

/* ---------- Albert Park: Mauern, Boxengasse, See, Bäume, Tribünen, Bremsschilder ---------- */
var PSIDE=1,LIM=[[],[]];
function sMod(s){return ((s%LEN)+LEN)%LEN;}
function inPit(s){s=sMod(s);return s>LEN-PITA||s<PITB;}
function idxAt(s){return Math.floor(sMod(s)/SP)%N;}
// Mauerabstand: Geraden eng (Stadtkurs), Kurven mit Kiesbett; innen nie enger als der Kurvenradius
for(i=0;i<N;i++){for(var si=0;si<2;si++){var sg=si?-1:1,o=CORNER[i]?W/2+30:W/2+15;var cu=CU[i];if(Math.abs(cu)>1e-4&&(cu>0?1:-1)===sg)o=Math.min(o,.8/Math.abs(cu));LIM[si][i]=Math.max(W/2+4,o);}}
(function(){var cs=24,G={};for(var k=0;k<N;k+=2){var key=Math.floor(C[k][0]/cs)+','+Math.floor(C[k][1]/cs);(G[key]||(G[key]=[])).push(k);}
  for(var i=0;i<N;i++){var gx=Math.floor(C[i][0]/cs),gy=Math.floor(C[i][1]/cs);for(var ax=-3;ax<=3;ax++)for(var ay=-3;ay<=3;ay++){var L=G[(gx+ax)+','+(gy+ay)];if(!L)continue;
    for(var q=0;q<L.length;q++){var k=L[q],ds=Math.abs(S[i]-S[k]);if(Math.min(ds,LEN-ds)<160)continue;var vx=C[k][0]-C[i][0],vy=C[k][1]-C[i][1],d=Math.hypot(vx,vy);if(d>70)continue;
      var ln=vx*NX[i]+vy*NY[i];if(Math.abs(ln)<.5*d)continue;var si=ln>0?0:1;if(si===(PSIDE>0?0:1)&&inPit(S[i]))continue;LIM[si][i]=Math.min(LIM[si][i],Math.max(W/2+2.5,d/2-.5));}}}})();
LIM=LIM.map(function(A){var m=A.map(function(v,i){var x=v;for(var k=-8;k<=8;k++)x=Math.min(x,A[(i+k+N)%N]);return x;});return m.map(function(v,i){var s=0;for(var k=-6;k<=6;k++)s+=m[(i+k+N)%N];return s/13;});});
function offPath(si,extra){var sg=si?-1:1,p=new Path2D();for(var i=0;i<=N;i++){var j=i%N,o=sg*(LIM[si][j]+extra),x=C[j][0]+NX[j]*o,y=C[j][1]+NY[j]*o;i?p.lineTo(x,y):p.moveTo(x,y);}p.closePath();return p;}
var P_WALL=[offPath(0,.5),offPath(1,.5)],P_TYRE=new Path2D();
for(i=0;i<N;i++){var j2=(i+1)%N;if(!CORNER[i]||!CORNER[j2])continue;var sgt=CU[i]>0?-1:1,st0=sgt>0?0:1,o1=sgt*(LIM[st0][i]-.4),o2=sgt*(LIM[st0][j2]-.4);
  P_TYRE.moveTo(C[i][0]+NX[i]*o1,C[i][1]+NY[i]*o1);P_TYRE.lineTo(C[j2][0]+NX[j2]*o2,C[j2][1]+NY[j2]*o2);}
// Boxengasse rechts der Start-Ziel-Geraden mit Ein- und Ausfahrt
var P_PIT=new Path2D(),P_PITL=new Path2D(),pitI=[],PITL=PITA+PITB;for(i=0;i<N;i++)if(inPit(S[i]))pitI.push(i);
pitI.sort(function(a,b){return sMod(S[a]-(LEN-PITA))-sMod(S[b]-(LEN-PITA));});
function pitW(i){var d=sMod(S[i]-(LEN-PITA));return Math.max(0,Math.min(1,d/80,(PITL-d)/80));}
(function(){var inner=[];pitI.forEach(function(i,k){var o=PSIDE*(W/2+.8+10*pitW(i));var x=C[i][0]+NX[i]*o,y=C[i][1]+NY[i]*o;k?P_PIT.lineTo(x,y):P_PIT.moveTo(x,y);inner.push([C[i][0]+NX[i]*PSIDE*(W/2+.5),C[i][1]+NY[i]*PSIDE*(W/2+.5)]);});
  inner.reverse().forEach(function(p){P_PIT.lineTo(p[0],p[1]);});P_PIT.closePath();
  var on=false;pitI.forEach(function(i){var o=PSIDE*(W/2+1.6),x=C[i][0]+NX[i]*o,y=C[i][1]+NY[i]*o;if(pitW(i)>=1){on?P_PITL.lineTo(x,y):P_PITL.moveTo(x,y);on=true;}else on=false;});})();
var TEAMS=[['Red Bull','#1e41ff','#0a1a5c'],['McLaren','#ff8000','#1b1b1b'],['Ferrari','#dc0000','#ffd700'],['Mercedes','#27f4d2','#111'],['Aston Martin','#00665e','#c7ff00'],['Alpine','#ff87bc','#0090ff'],['Williams','#1868db','#0a1a3a'],['Racing Bulls','#6692ff','#fff'],['Haas','#e6e6e6','#b6babd'],['Kick Sauber','#52e252','#111']];
// Boxenplätze: 30 m Abstand, bei kurzer Boxengasse (Spa) enger, damit kein Team in der Ausfahrt parkt
var BOXD=Math.min(30,(PITL-110-118)/9);
var GAR=[];for(var g=0;g<10;g++){var gi=idxAt(LEN-PITA+118+g*BOXD),go=PSIDE*(W/2+22.5);GAR.push({x:C[gi][0]+NX[gi]*go,y:C[gi][1]+NY[gi]*go,h:H[gi],c:TEAMS[g][1]});}
var rnd=(function(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};})(1953);
var GS=[],CROWD=['#e10600','#ffcc00','#ffffff','#1e41ff','#ff8000','#27f4d2','#2ecc71','#ff87bc'];
function addStand(s,sg,len){var i=idxAt(s),si=sg>0?0:1,o=sg*(LIM[si][i]+8),d=[];for(var n=0;n<len*1.6;n++)d.push([(rnd()-.5)*(len-2),-4.5+rnd()*8,CROWD[Math.floor(rnd()*CROWD.length)]]);GS.push({x:C[i][0]+NX[i]*o,y:C[i][1]+NY[i]*o,h:H[i],l:len,sg:sg,d:d});}
(TRK.id==='melbourne'?[LEN-330,LEN-250,LEN-170,LEN-90,40]:(function(){var a=[];for(var s=-PITA+90;s<PITB-40;s+=80)a.push(sMod(s));return a;})()).forEach(function(s){addStand(s,-PSIDE,74);});
// Kurven als Abschnitte: Bremsschilder 150/100/50 m und Tribünen an den langsamen Ecken
var RUNS=[];(function(){var i0=0;while(CORNER[i0])i0=(i0+1)%N;var cur=null;for(var j=1;j<=N;j++){var ii=(i0+j)%N;if(CORNER[ii]){if(!cur)cur={a:ii,mx:0,ap:ii};var c=Math.abs(CU[ii]);if(c>cur.mx){cur.mx=c;cur.ap=ii;}}else if(cur){RUNS.push(cur);cur=null;}}})();
var BOARDS=[];RUNS.forEach(function(r,n){if(r.mx<1/90)return;var sg=CU[r.ap]>0?-1:1;
  [150,100,50].forEach(function(d){var i=idxAt(S[r.a]-d),si=sg>0?0:1,o=sg*(LIM[si][i]-2.2);BOARDS.push({x:C[i][0]+NX[i]*o,y:C[i][1]+NY[i]*o,h:H[i],t:String(d)});});
  if(n%2===0&&!inPit(S[r.ap]))addStand(S[r.ap],sg,46);});
// Albert Park Lake: Fläche innerhalb der Runde, mit Abstand zur Strecke
var cen=[0,0];C.forEach(function(p){cen[0]+=p[0];cen[1]+=p[1];});cen[0]/=N;cen[1]/=N;
var P_LAKE=new Path2D(),LAKEP=[],TREES=[];(function(){if(!TRK.see)return;var F=[],ids=[];for(var i=0;i<N;i+=10){ids.push(i);var f=.72;for(var t=0;t<40;t++){var qx=cen[0]+(C[i][0]-cen[0])*f,qy=cen[1]+(C[i][1]-cen[1])*f,ok=true;for(var k=0;k<N;k+=3){var dx=C[k][0]-qx,dy=C[k][1]-qy;if(dx*dx+dy*dy<90*90){ok=false;break;}}if(ok)break;f-=.025;if(f<.04)break;}F.push(Math.max(.04,f));}
  var n=F.length,m=F.map(function(v,i){var x=v;for(var k=-3;k<=3;k++)x=Math.min(x,F[(i+k+n)%n]);return x;}),sm=m.map(function(v,i){var s=0;for(var k=-2;k<=2;k++)s+=m[(i+k+n)%n];return s/5;});
  var P=ids.map(function(i,k){return [cen[0]+(C[i][0]-cen[0])*sm[k],cen[1]+(C[i][1]-cen[1])*sm[k]];});smoothTo(P_LAKE,P);LAKEP=P;})();
function smoothTo(p,P){var n=P.length,m=function(a,b){return [(a[0]+b[0])/2,(a[1]+b[1])/2];},s=m(P[n-1],P[0]);p.moveTo(s[0],s[1]);for(var i=0;i<n;i++){var q=m(P[i],P[(i+1)%n]);p.quadraticCurveTo(P[i][0],P[i][1],q[0],q[1]);}p.closePath();}
// Bäume in Gruppen, nur hinter den Mauern und nicht im See oder auf Tribünen
var P_TREE=new Path2D(),P_TREEH=new Path2D(),P_TREES=new Path2D();(function(){var lk=document.createElement('canvas').getContext('2d');
  for(var c=0;c<260;c++){var cx=minX-160+rnd()*(maxX-minX+320),cy=minY-160+rnd()*(maxY-minY+320);for(var t=0;t<11;t++){var x=cx+(rnd()-.5)*55,y=cy+(rnd()-.5)*55,r=2.6+rnd()*3.4,bd=1e18,bi=0;
    for(var k=0;k<N;k+=4){var dx=C[k][0]-x,dy=C[k][1]-y,d2=dx*dx+dy*dy;if(d2<bd){bd=d2;bi=k;}}
    var side=((x-C[bi][0])*NX[bi]+(y-C[bi][1])*NY[bi])>0?0:1,need=LIM[side][bi]+3+r+(inPit(S[bi])?30:0);if(Math.sqrt(bd)<need)continue;
    if(lk.isPointInPath(P_LAKE,x,y))continue;var hit=GS.some(function(s){return Math.hypot(s.x-x,s.y-y)<s.l/2+10;});if(hit)continue;
    P_TREES.moveTo(x+r+1.8,y+1.8);P_TREES.arc(x+1.8,y+1.8,r,0,7);TREES.push([x,y,r]);P_TREE.moveTo(x+r,y);P_TREE.arc(x,y,r,0,7);P_TREEH.moveTo(x-r*.25+r*.45,y-r*.3);P_TREEH.arc(x-r*.25,y-r*.3,r*.45,0,7);}}})();

// Höhenprofil (nur Strecken mit Gelände, z. B. Spa): Steigung GR (dh/ds) und Wölbung KV (1/m, Senke > 0) für die Fahrphysik
var HZ=new Float32Array(N),GR=new Float32Array(N),KV=new Float32Array(N);
if(TD.hp&&TD.hp.length>2)(function(){var hd=TD.hpd||10,nh=TD.hp.length,st=LEN/N;
  for(var i=0;i<N;i++){var f=S[i]/hd,a=Math.floor(f),t=f-a;HZ[i]=TD.hp[a%nh]*(1-t)+TD.hp[(a+1)%nh]*t;}
  var w1=Math.max(1,Math.round(12/st)),w2=Math.max(2,Math.round(30/st));
  for(i=0;i<N;i++){GR[i]=(HZ[(i+w1)%N]-HZ[(i-w1+N)%N])/(2*w1*st);var k=(HZ[(i+w2)%N]-2*HZ[i]+HZ[(i-w2+N)%N])/((w2*st)*(w2*st));KV[i]=Math.max(-.003,Math.min(.003,k));}})();
return {HZ:HZ,GR:GR,KV:KV,BOXD:BOXD,PITA:PITA,PITB:PITB,W:W,KERB:KERB,SP:SP,C:C,N:N,S:S,TX:TX,TY:TY,NX:NX,NY:NY,H:H,CU:CU,CORNER:CORNER,LEN:LEN,LIM:LIM,PSIDE:PSIDE,inPit:inPit,pitW:pitW,PITL:PITL,idxAt:idxAt,sMod:sMod,minX:minX,minY:minY,maxX:maxX,maxY:maxY,P_CENTER:P_CENTER,P_EDGE_L:P_EDGE_L,P_EDGE_R:P_EDGE_R,P_GRAVEL:P_GRAVEL,P_KR:P_KR,P_KW:P_KW,P_WALL:P_WALL,P_TYRE:P_TYRE,P_PIT:P_PIT,P_PITL:P_PITL,GS:GS,BOARDS:BOARDS,RUNS:RUNS,P_LAKE:P_LAKE,P_TREE:P_TREE,P_TREEH:P_TREEH,P_TREES:P_TREES,LAKEP:LAKEP};
})();
