/* LCDGA site forms.
   Each <form class="js-form"> has:
     data-to        comma-separated email addresses (used while forms are not live)
     data-subject   email subject line
     data-endpoint  (optional) URL of a real backend. When set, the form POSTs there instead of opening email.
   To go live later (e.g. a Cloudflare Worker on lcdga.org), just add data-endpoint="/api/..." to each form. */
(function(){
  function go(u){(window.LCDGA_go||function(x){window.location.href=x})(u);}
  function fields(f){
    var out=[];
    Array.prototype.forEach.call(f.elements,function(el){
      if(!el.name||el.type==='submit'||el.type==='button'||el.type==='file')return;
      if((el.type==='checkbox'||el.type==='radio')&&!el.checked)return;
      var v=(el.value||'').trim(); if(!v)return;
      out.push([el.getAttribute('data-label')||el.name,v]);
    });
    return out;
  }
  Array.prototype.forEach.call(document.querySelectorAll('form.js-form'),function(f){
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var ok=f.querySelector('.form-ok'), data=fields(f), ep=f.getAttribute('data-endpoint');
      if(ep){
        fetch(ep,{method:'POST',body:new FormData(f)}).then(function(r){
          if(ok){ok.textContent=r.ok?'Thanks! Your submission was sent to the board.':'Sorry, something went wrong. Please try again.';ok.classList.add('show');}
          if(r.ok)f.reset();
        });
        return;
      }
      var subj=f.getAttribute('data-subject')||'LCDGA website form';
      var body=data.map(function(p){return p[0]+': '+p[1]}).join('\n')+'\n\n(Sent from the LCDGA website. Attach any photos to this email before sending.)';
      go('mailto:'+f.getAttribute('data-to')+'?subject='+encodeURIComponent(subj)+'&body='+encodeURIComponent(body));
      if(ok){ok.classList.add('show');}
    });
  });
})();

/* Preselect the course in the Report / Suggest form when linked as index.html?course=indian-park#report */
(function(){
  var map={'indian-park':'Indian Park','lime-bluff':'Lime Bluff Recreation Area','willowan':'Willowan Disc Golf Course'};
  var m=/[?&]course=([^&#]+)/.exec(window.location.search); if(!m)return;
  var want=map[decodeURIComponent(m[1])]; if(!want)return;
  var sel=document.querySelector('#report-form [name=course]'); if(!sel)return;
  for(var i=0;i<sel.options.length;i++){ if(sel.options[i].text===want){ sel.selectedIndex=i; break; } }
})();
