/* GFL Rennspiel 3D: echte Umgebung aus dem Teamchef-Grafikpaket (z. B. Monza).
   Lädt Boden (OpenStreetMap-Karte), Leitplanken, Fangzäune, Banden, Tribünen, Brücken, Gebäude und den Park mit Bäumen
   und ersetzt damit die allgemeine Kulisse. Die Strecke selbst (Asphalt, Curbs, Boxengebäude) baut weiter das Rennspiel.
   Voraussetzung: gleiche Streckenlinie wie im Teamchef (track-<id>.js aus ../teamchef), gleiche Koordinaten (x, Höhe, y). */
(function(){'use strict';
var LOKAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// Gelände (z. B. Spa): Höhenraster aus dem Paket, ht(x,z) in m (0 ohne Gelände)
var HG=null;
function ht(x,y){var g=HG;if(!g)return 0;var n=g.n,fx=(x-g.x0)/g.g,fy=(y-g.x0)/g.g,ix=Math.floor(fx),iy=Math.floor(fy);
  if(ix<0)ix=0;else if(ix>n-2)ix=n-2;if(iy<0)iy=0;else if(iy>n-2)iy=n-2;
  var ax=Math.min(1,Math.max(0,fx-ix)),ay=Math.min(1,Math.max(0,fy-iy)),A=g.h,o=iy*n+ix;return (A[o]*(1-ax)+A[o+1]*ax)*(1-ay)+(A[o+n]*(1-ax)+A[o+n+1]*ax)*ay;}
// Neigung am Hang: [Rollen, Nicken] für rotation.order 'YZX' (Auto zeigt nach +x, +z = linke Seite)
function neig(x,y,h,L){if(!HG)return null;var c=Math.cos(h),s=Math.sin(h),l=Math.max(1.2,(L||4.6)*.4),q=.9;
  var pf=ht(x+c*l,y+s*l)-ht(x-c*l,y-s*l),pr=ht(x-s*q,y+c*q)-ht(x+s*q,y-c*q);return [Math.atan2(-pr,2*q),Math.atan2(pf,2*l)];}
// Vorhandene Szene aufs Gelände heben: Meshes in Weltkoordinaten je Punkt, Gruppen und verschobene Teile als Ganzes, Instanzen je Instanz
function heben(o,schon){var T=window.THREE;
  if(o.isInstancedMesh){var m=new T.Matrix4();for(var i=0;i<o.count;i++){o.getMatrixAt(i,m);var e=m.elements;e[13]+=ht(e[12],e[14]);o.setMatrixAt(i,m);}o.instanceMatrix.needsUpdate=true;return;}
  if((o.isMesh||o.isLine)&&o.position.lengthSq()===0&&o.rotation.x===0&&o.rotation.y===0&&o.rotation.z===0&&o.geometry&&o.geometry.attributes.position){
    if(schon.has(o.geometry))return;schon.add(o.geometry);var a=o.geometry.attributes.position;
    for(var k=0;k<a.count;k++)a.setY(k,a.getY(k)+ht(a.getX(k),a.getZ(k)));a.needsUpdate=true;o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();return;}
  o.position.y+=ht(o.position.x,o.position.z);}
function basis(id){return (LOKAL?'http://localhost:8769/':'https://bimischi.github.io/gfl-grafikpakete/')+id+'/v1/';}

function laden(id,SC,GEN,opt){
  opt=opt||{};var T=window.THREE,B=basis(id),CACHE='gfl-tc-'+id+'-v1';
  // erst im Teamchef-Speicher suchen (wer das Paket dort installiert hat, lädt nichts doppelt), sonst übers Netz
  function hol(f){var u=B+f;
    var netz=function(){return fetch(u).then(function(r){if(!r.ok)throw new Error('Paketdatei fehlt: '+f);return r;});};
    if(!window.caches)return netz();
    return caches.open(CACHE).then(function(c){return c.match(u);}).then(function(r){return r||netz();},netz);}
  function geo(f){return hol(f).then(function(r){return r.arrayBuffer();}).then(function(buf){
    var dv=new DataView(buf),jl=dv.getUint32(4,true),meta=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,8,jl))),o=8+jl;
    return meta.meshes.map(function(m){var g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(new Float32Array(buf,o+m.p,m.n*3),3));
      if(m.nrm!=null)g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,o+m.nrm,m.n*3),3,true));
      if(m.uv!=null)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(buf,o+m.uv,m.n*2),2));
      if(m.c!=null){var c4=new Uint8Array(buf,o+m.c,m.n*4),c3=new Uint8Array(m.n*3);for(var k=0;k<m.n;k++){c3[k*3]=c4[k*4];c3[k*3+1]=c4[k*4+1];c3[k*3+2]=c4[k*4+2];}
        g.setAttribute('color',new T.BufferAttribute(c3,3,true));}
      var I=m.i[2]===16?new Uint16Array(buf,o+m.i[0],m.i[1]):new Uint32Array(buf,o+m.i[0],m.i[1]);g.setIndex(new T.BufferAttribute(I,1));
      if(m.nrm==null)g.computeVertexNormals();return {m:m,g:g};});});}
  function tex(f,rep,o){o=o||{};return hol(f).then(function(r){return r.blob();}).then(function(b){return createImageBitmap(b,o.flip===false?{}:{imageOrientation:'flipY'});}).then(function(img){
    var t=new T.Texture(img);t.flipY=false;t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=o.clamp?T.ClampToEdgeWrapping:T.RepeatWrapping;
    t.anisotropy=opt.aniso||4;if(rep)t.repeat.set(rep[0],rep[1]);t.needsUpdate=true;return t;});}
  var st=opt.stufe==='h'?'h':'m',tx=function(n){return 'tex/'+st+'/'+n+'.webp';};
  var Z;
  return hol('geo/szene.json').then(function(r){return r.json();}).then(function(z){Z=z;
    return Z.hoehe?hol(Z.hoehe.datei).then(function(r){return r.arrayBuffer();}).then(function(b){var i16=new Int16Array(b),h=new Float32Array(i16.length);
      for(var k=0;k<i16.length;k++)h[k]=i16[k]/100;HG={x0:Z.hoehe.x0,g:Z.hoehe.g,n:Z.hoehe.n,h:h};}):null;}).then(function(){
    return Promise.all([geo('geo/objekte.bin'),tex(tx('boden_farbe'),null,{clamp:true,flip:false}),tex(tx('baeume'),null,{clamp:true,flip:false}),tex(tx('bande'),[1/12,1/.85]),
      tex(tx('beton_farbe'),[.5,.5]),tex(tx('zuschauer_v'),[1/12,1/.48]),tex(tx('zuschauer_h'),[1/12,1/.9]),tex(tx('reifen'),[1/6.5,1/1.2])]);
  }).then(function(a){
    var objs=a[0],boden=a[1],atlas=a[2],bande=a[3],beton=a[4],zv=a[5],zh=a[6],reifen=a[7],DS=T.DoubleSide;
    // Allgemeine Kulisse weg (Mauern, Werbung, Tribünen, Kugelbäume, Flutlicht, Skyline)
    (GEN||[]).forEach(function(o){SC.remove(o);});
    if(HG&&opt.heben){var schon=new Set();opt.heben.forEach(function(o){heben(o,schon);});if(opt.boden){var mn=Infinity;for(var k=0;k<HG.h.length;k++)if(HG.h[k]<mn)mn=HG.h[k];opt.boden.position.y=mn-3;}}
    // Boden: Karte 2816 m x 2816 m, Zeile 0 = Spiel-y x0
    var F=Z.kachel*Z.raster,x0=Z.x0,g;
    if(HG){var nseg=HG.n-1;g=new T.PlaneGeometry(F,F,nseg,nseg);g.rotateX(-Math.PI/2);g.translate(x0+F/2,0,x0+F/2);
      var pa=g.attributes.position,ua=g.attributes.uv;for(var k=0;k<pa.count;k++){var vx=pa.getX(k),vz=pa.getZ(k);pa.setY(k,ht(vx,vz)-.1);ua.setXY(k,(vx-x0)/F,(vz-x0)/F);}
      g.computeVertexNormals();g.computeBoundingSphere();}
    else{g=new T.BufferGeometry();
      g.setAttribute('position',new T.BufferAttribute(new Float32Array([x0,.012,x0, x0+F,.012,x0, x0+F,.012,x0+F, x0,.012,x0+F]),3));
      g.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,0,1,0,1,1,0,1]),2));g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();}
    // Karte als Farbe, Feinstruktur aus der Gras-Textur des Rennspiels (nur Helligkeit, in Weltkoordinaten, zwei Maßstäbe)
    var bmat=new T.MeshStandardMaterial({map:boden,color:new T.Color(opt.bodenHell||.8,opt.bodenHell||.8,opt.bodenHell||.8),roughness:.95,metalness:0});
    if(opt.detail){bmat.onBeforeCompile=function(sh){sh.uniforms.tDet={value:opt.detail};
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWxz;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvWxz=(modelMatrix*vec4(transformed,1.)).xz;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tDet;varying vec2 vWxz;')
        .replace('#include <map_fragment>','#include <map_fragment>\n{vec3 LW=vec3(.299,.587,.114);float m=dot(texture2D(tDet,vWxz*.25,12.).rgb,LW)+1e-3;'+
          'float a=dot(texture2D(tDet,vWxz*.25).rgb,LW)/m,b=dot(texture2D(tDet,vWxz*.031+.37).rgb,LW)/m;diffuseColor.rgb*=clamp(mix(1.,a,.75)*mix(1.,b,.35),.45,1.6);}');};}
    var bm=new T.Mesh(g,bmat);bm.receiveShadow=true;SC.add(bm);
    // Zaun: Maschendraht als Alpha-Textur
    var zc=document.createElement('canvas');zc.width=zc.height=64;var zx=zc.getContext('2d');zx.strokeStyle='#fff';zx.lineWidth=3;
    zx.beginPath();zx.moveTo(0,0);zx.lineTo(64,64);zx.moveTo(64,0);zx.lineTo(0,64);zx.stroke();var zt=new T.CanvasTexture(zc);zt.wrapS=zt.wrapT=T.RepeatWrapping;zt.repeat.set(1/.14,1/.14);
    var MAT={
      beton:new T.MeshStandardMaterial({map:beton,color:0xe6e4df,roughness:.92}),
      bande:new T.MeshStandardMaterial({map:bande,roughness:.6}),
      zaun:new T.MeshStandardMaterial({color:0x8a8d90,alphaMap:zt,transparent:true,opacity:.7,metalness:.6,roughness:.5,depthWrite:false}),
      pfosten:new T.MeshStandardMaterial({color:0x6f7377,metalness:.7,roughness:.45}),
      stahl:new T.MeshStandardMaterial({color:0x9aa0a6,metalness:.7,roughness:.4}),
      leitplanke:new T.MeshStandardMaterial({color:0xc3c8ce,metalness:.85,roughness:.3}),
      reifen:new T.MeshStandardMaterial({map:reifen,roughness:.95}),
      zuschauer_v:new T.MeshStandardMaterial({map:zv,roughness:.9}),
      zuschauer_h:new T.MeshStandardMaterial({map:zh,roughness:.9}),
      trib_beton:new T.MeshStandardMaterial({map:beton,color:0xcfccc6,roughness:.9}),
      dach:new T.MeshStandardMaterial({color:0xe8ebee,metalness:.35,roughness:.45}),
      gelaender:new T.MeshStandardMaterial({color:0x9fc3d6,transparent:true,opacity:.45,metalness:.3,roughness:.08}),
      gebaeude:new T.MeshStandardMaterial({vertexColors:true,roughness:.85})};
    // Boxengebäude und Bremsschilder baut das Rennspiel selbst
    var OHNE={boxfassade:1,boxbau:1,glas:1,schild:1,boxengasse:1,vorplatz:1};
    objs.forEach(function(o){if(OHNE[o.m.mat])return;var mt=MAT[o.m.mat]||MAT.beton;mt.side=DS;var me=new T.Mesh(o.g,mt);
      me.receiveShadow=true;if(o.m.mat!=='zaun'&&o.m.mat!=='gebaeude')me.castShadow=!!opt.schatten;if(o.m.mat==='zaun')me.renderOrder=2;SC.add(me);});
    // Bäume: gekreuzte Baumkarten (Poly Haven, CC0) als Instanzen, wie im Teamchef
    var ART=[{h:5.007,s:5.608,u:0},{h:3.39,s:4.709,u:.5}],mat=new T.MeshLambertMaterial({map:atlas,alphaTest:.42}),
      dmat=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:atlas,alphaTest:.42});
    var BB=Z.baeume||[],ob=new T.Object3D(),col=new T.Color(),BF=Z.baumfarbe||[1,1,1];
    ART.forEach(function(A,k){var P=[],U=[],I=[];
      var q=function(pts,u0,v0,beide){var b=P.length/3;pts.forEach(function(p){P.push(p[0],p[1],p[2]);U.push(u0+p[3]*.5,v0+p[4]*.5);});I.push(b,b+1,b+2,b,b+2,b+3);if(beide)I.push(b,b+2,b+1,b,b+3,b+2);};
      var hs=A.s/2,hc=A.h*.62;
      q([[-hs,0,0,0,1],[hs,0,0,1,1],[hs,A.s,0,1,0],[-hs,A.s,0,0,0]],0,A.u,1);
      q([[0,0,-hs,0,1],[0,0,hs,1,1],[0,A.s,hs,1,0],[0,A.s,-hs,0,0]],0,A.u,1);
      q([[-hs,hc,hs,0,1],[hs,hc,hs,1,1],[hs,hc,-hs,1,0],[-hs,hc,-hs,0,0]],.5,0);
      var gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(P,3));gg.setAttribute('uv',new T.Float32BufferAttribute(U,2));
      gg.setAttribute('normal',new T.Float32BufferAttribute(P.map(function(_,n){return n%3===1?1:0;}),3));gg.setIndex(I);
      var sel=BB.filter(function(b){return (b[4]===1?1:0)===k;}),im=new T.InstancedMesh(gg,mat,sel.length);
      sel.forEach(function(b,n){ob.position.set(b[0],b[5]||0,b[1]);ob.rotation.set(0,b[3],0);ob.scale.setScalar(b[2]*(k?11.5:13)/A.h);ob.updateMatrix();im.setMatrixAt(n,ob.matrix);
        var f=.86+((n*29)%9)/50;col.setRGB(f*(.95+((n*37)%5)/60)*BF[0],f*BF[1],f*(.9+((n*13)%7)/60)*BF[2]);im.setColorAt(n,col);});
      im.customDepthMaterial=dmat;im.castShadow=!!opt.schatten;im.frustumCulled=false;SC.add(im);});
    return {baeume:BB.length,objekte:objs.length,hoehe:!!HG};
  });
}
window.GFLPAK={laden:laden,basis:basis,ht:ht,neig:neig,hatHoehe:function(){return !!HG;}};
})();
