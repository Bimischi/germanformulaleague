/* GFL Mein Bereich: Kopfleiste der Hauptseite. Markiert „Mein Bereich“ oder „Casino“ je nach offenem Reiter. */
(function(){
 function upd(){var on=document.querySelector('#pnav button.on'),t=on?on.getAttribute('data-tab'):(location.hash||'').slice(1),cz=t==='casino',a=document.querySelectorAll('#gnav a');
  for(var i=0;i<a.length;i++){var c=a[i].classList;c.toggle('on',(cz&&c.contains('g-cz'))||(!cz&&c.contains('g-mb')));}}
 addEventListener('hashchange',upd);
 document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#pnav button'))setTimeout(upd,40);});
 upd();
})();
