/* GFL Mein Bereich: Kopfleiste der Hauptseite. Markiert „Mein Bereich“ (auch im Casino-Reiter, das Casino gibt es nur hier). */
(function(){
 function upd(){var a=document.querySelectorAll('#gnav a');for(var i=0;i<a.length;i++)a[i].classList.toggle('on',a[i].classList.contains('g-mb'));}
 upd();
})();
