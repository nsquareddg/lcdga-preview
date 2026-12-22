/* LCDGA site forms.
   Each <form class="js-form"> has:
     data-to        comma-separated email addresses (used while forms are not live)
     data-subject   email subject line
     data-endpoint  (optional) URL of a real backend. When set, the form POSTs there instead of opening email.
   To go live later (e.g. a Cloudflare Worker on lcdga.org), just add data-endpoint="/api/..." to each form.
   Batch 12: required fields are checked here first. A blank/incomplete form shows an inline message and never opens email. */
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
  function labelOf(el){
    var lab=el.closest('label'), t='';
    if(lab){ var c=lab.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll('select,input,textarea'),function(x){c.removeChild(x);}); t=c.textContent; }
    if(!t.trim()) t=el.getAttribute('data-label')||el.name;
    return t.replace(/\(required\)/i,'').replace(/\(optional\)/i,'').replace(/\(e\.g\.[^)]*\)/i,'').replace(/\s+/g,' ').trim();
  }
  function errBox(f){
    var b=f.querySelector('.form-err');
    if(!b){ b=document.createElement('div'); b.className='form-err'; b.setAttribute('role','alert'); b.hidden=true;
      var btn=f.querySelector('button[type=submit]'); if(btn) f.insertBefore(b,btn); else f.appendChild(b); }
    return b;
  }
  function clearErr(el){
    el.classList.remove('is-invalid'); el.removeAttribute('aria-invalid');
    var f=el.form; if(!f)return;
    var left=f.querySelectorAll('.is-invalid');
    if(!left.length){ var b=f.querySelector('.form-err'); if(b) b.hidden=true; }
  }
  function validate(f){
    var missing=[];
    Array.prototype.forEach.call(f.querySelectorAll('[required]'),function(el){
      var bad=!(el.value||'').trim();
      if(el.type==='email'&&!bad) bad=!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim());
      el.classList.toggle('is-invalid',bad);
      if(bad){ el.setAttribute('aria-invalid','true'); missing.push(el); } else el.removeAttribute('aria-invalid');
    });
    var b=errBox(f);
    if(missing.length){
      var names=missing.map(labelOf);
      var list=names.length>1?names.slice(0,-1).join(', ')+' and '+names[names.length-1]:names[0];
      b.textContent='Please fill in '+list+' before sending.';
      b.hidden=false;
      var ok=f.querySelector('.form-ok'); if(ok) ok.classList.remove('show');
      try{ missing[0].focus({preventScroll:false}); }catch(e){ missing[0].focus(); }
      return false;
    }
    b.hidden=true;
    return true;
  }
  Array.prototype.forEach.call(document.querySelectorAll('form.js-form'),function(f){
    f.setAttribute('novalidate','');   // we show our own inline message instead of the browser bubble
    f.addEventListener('input',function(e){ if(e.target.classList&&e.target.classList.contains('is-invalid')&&(e.target.value||'').trim()) clearErr(e.target); });
    f.addEventListener('change',function(e){ if(e.target.classList&&e.target.classList.contains('is-invalid')&&(e.target.value||'').trim()) clearErr(e.target); });
    f.addEventListener('submit',function(e){
      e.preventDefault();
      if(!validate(f)) return;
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

/* Photo pickers (Report / Suggest, Submit your ace) show the names of the chosen photos */
(function(){
  Array.prototype.forEach.call(document.querySelectorAll('input[type=file][id$="-photos"]'),function(inp){
    var out=document.getElementById(inp.id+'-names'); if(!out)return;
    inp.addEventListener('change',function(){
      var names=Array.prototype.map.call(inp.files||[],function(f){return f.name;});
      var word=names.length===1?'photo':'photos';
      out.textContent=names.length?names.length+' '+word+': '+names.join(', '):(inp.id==='report-photos'?'No photos selected':'No photo selected');
      out.classList.toggle('has-files',names.length>0);
    });
  });
})();
