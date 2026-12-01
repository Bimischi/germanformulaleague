/* Punkte-Logik 1:1 aus index.html kopiert (Zeilen done..teamRows, sprintPts, sprintRes, sprintDone, counted, sPts). Bei Regeländerungen in index.html hier mitziehen. */
function done(r){return !!(r&&r.results&&r.results.length);}
function sortedRaces(s){
  return s.races.map(function(r,i){return {r:r,i:i};}).sort(function(a,b){
    var da=a.r.date||'9999-99-99',db=b.r.date||'9999-99-99';
    return da<db?-1:da>db?1:a.i-b.i;
  }).map(function(o){return o.r;});
}
function resOf(r,d){if(!r.results)return null;for(var i=0;i<r.results.length;i++)if(r.results[i].d===d)return r.results[i];return null;}
function drv(s,id){for(var i=0;i<s.drivers.length;i++)if(s.drivers[i].id===id)return s.drivers[i];return null;}
function dName(s,id){var d=drv(s,id);return d?d.name:'Unbekannt';}
function team(s,id){for(var i=0;i<s.teams.length;i++)if(s.teams[i].id===id)return s.teams[i];return null;}
function curTeam(s,id){
  var d=drv(s,id);
  if(!d||d.active===false) return {name:'Ehemaliger',color:'#4A505C'};
  return team(s,d.team)||{name:'Ohne Team',color:'#4A505C'};
}
function tmTag(t){return '<span class="tm"><i style="background:'+esc(t.color)+'"></i>'+esc(t.name)+'</span>';}
function pts(s,r,d){return rPts(s,r,d)+sPts(s,r,d);}
/* Hauptrennen: bei 100-%-Rennen zählen alle Punkte doppelt (Platzierung, Boni, Anwesenheit) */
function rPts(s,r,d){
  var x=resOf(r,d);if(!x)return 0;
  var p=0,m=r.full?2:1;
  if(!x.s&&x.p) p+=(+s.points[x.p-1]||0);
  if(r.fl===d&&+s.flPoint&&!x.s&&x.p&&(!s.flTop10||x.p<=10)) p+=+s.flPoint;
  if(r.pole===d&&+s.polePoint&&x.s!=='DNS') p+=+s.polePoint;
  if(r.clean===d&&+s.cleanPoint&&x.s!=='DNS') p+=+s.cleanPoint;
  if(r.ot===d&&+s.otPoint&&x.s!=='DNS') p+=+s.otPoint;
  if(r.dotd===d&&+s.dotdPoint&&x.s!=='DNS') p+=+s.dotdPoint;
  if(x.a&&+s.attendPoint&&x.s!=='DNS') p+=+s.attendPoint;
  return p*m;
}
function cmpCnt(a,b){for(var i=0;i<a.length;i++){if(a[i]!==b[i])return b[i]-a[i];}return 0;}
function rank(rows,same){rows.forEach(function(r,i){r.pos=(i>0&&same(rows[i-1],r))?rows[i-1].pos:i+1;});}
function driverRows(s){
  var races=sortedRaces(s).filter(counted),ids=[],seen={};
  s.drivers.forEach(function(d){if(d.active!==false&&!seen[d.id]){seen[d.id]=1;ids.push(d.id);}});
  races.forEach(function(r){r.results.concat(r.sprint&&r.sprint.results||[]).forEach(function(x){if(!seen[x.d]){seen[x.d]=1;ids.push(x.d);}});});
  var rows=ids.map(function(id){
    var total=0,cnt=[],fls=0,starts=0;for(var k=0;k<40;k++)cnt.push(0);
    races.forEach(function(r){total+=pts(s,r,id);var x=resOf(r,id);if(x&&x.s!=='DNS')starts++;if(x&&!x.s&&x.p)cnt[x.p-1]++;if(r.fl===id)fls++;});
    return {id:id,total:total,cnt:cnt,fls:fls,starts:starts};
  });
  rows.sort(function(a,b){return b.total-a.total||cmpCnt(a.cnt,b.cnt)||dName(s,a.id).localeCompare(dName(s,b.id));});
  rank(rows,function(a,b){return a.total===b.total&&cmpCnt(a.cnt,b.cnt)===0;});
  return rows;
}
function teamRows(s){
  var races=sortedRaces(s).filter(counted),map={},order=[];
  function get(id){if(!map[id]){var c=[];for(var k=0;k<40;k++)c.push(0);map[id]={id:id,total:0,per:{},cnt:c,names:{}};order.push(id);}return map[id];}
  s.teams.forEach(function(t){get(t.id);});
  s.drivers.forEach(function(d){if(d.active!==false&&d.team)get(d.team).names[d.id]=1;});
  races.forEach(function(r){r.results.forEach(function(x){
    var row=get(x.t||''),p=rPts(s,r,x.d);
    row.total+=p;row.per[r.id]=(row.per[r.id]||0)+p;row.names[x.d]=1;
    if(!x.s&&x.p)row.cnt[x.p-1]++;
  });(r.sprint&&r.sprint.results||[]).forEach(function(x){
    var row=get(x.t||''),p=sPts(s,r,x.d);
    row.total+=p;row.per[r.id]=(row.per[r.id]||0)+p;row.names[x.d]=1;
  });});
  var rows=order.map(function(id){return map[id];}).filter(function(r){return Object.keys(r.names).length>0;});
  rows.sort(function(a,b){return b.total-a.total||cmpCnt(a.cnt,b.cnt);});
  rank(rows,function(a,b){return a.total===b.total&&cmpCnt(a.cnt,b.cnt)===0;});
  return rows;
}
function sprintPts(s){return (s.sprintPoints&&s.sprintPoints.length)?s.sprintPoints:s.points.map(function(p){return Math.ceil(p/2);});}
function sprintRes(r,d){var l=r.sprint&&r.sprint.results||[];for(var i=0;i<l.length;i++)if(l[i].d===d)return l[i];return null;}
function sprintDone(r){return !!(r&&r.sprint&&r.sprint.results&&r.sprint.results.length);}
function counted(r){return done(r)||sprintDone(r);}
function sPts(s,r,d){var x=sprintRes(r,d);if(!x)return 0;var p=0;if(!x.s&&x.p)p+=+sprintPts(s)[x.p-1]||0;if(x.a!==false&&x.s!=='DNS'&&+s.attendPoint)p+=+s.attendPoint;return p;}
function fmtP(n){n=Math.round((+n||0)*10)/10;return String(n).replace('.',',');}
