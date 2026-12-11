(function(){
  var C = window.COURSE || {};
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var esc = function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var dash = function(s){return s?esc(s):'<span class="muted">\u2014</span>'};

  /* ---------- Records (singles only) ---------- */
  var recs=C.records||[], layout=($('#rec-layout button.on')||{getAttribute:function(){return ''}}).getAttribute('data-v');
  function fmt(n){return n===0?'E':(n>0?'+'+n:'\u2212'+Math.abs(n));}
  function renderRecords(){
    var list=recs.filter(function(r){return r.layout===layout}).sort(function(a,b){return a.strokes-b.strokes});
    if(!list.length){
      $('#rec-table tbody').innerHTML='<tr><td colspan="7" class="empty-row">No record rounds listed yet for this layout. Be the first to submit one below.</td></tr>';
      return;
    }
    $('#rec-table tbody').innerHTML=list.map(function(r,i){
      var st=r.status==='verified'?'<span class="verify"><svg class="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>Verified</span>':'<span class="pill pill-yellow">Unverified</span>';
      var proof=(r.proof&&r.proof.length)?' <button class="link-btn" data-proof="'+recs.indexOf(r)+'">Scorecard</button>':'';
      return '<tr><td><span class="rank'+(i===0?' r1':'')+'">'+(i+1)+'</span></td><td><b>'+esc(r.player)+'</b>'+(r.note?'<div class="rec-note">'+esc(r.note)+'</div>':'')+'</td><td class="score"><b>'+fmt(r.rel)+'</b> <span class="muted">('+r.strokes+')</span></td><td>'+(C.layouts[r.layout]||'')+'</td><td>'+esc(r.date)+'</td><td class="muted">'+esc(r.kind)+'</td><td>'+st+proof+'</td></tr>';
    }).join('');
  }
  $$('#rec-layout button').forEach(function(b){b.addEventListener('click',function(){
    $$('#rec-layout button').forEach(function(x){x.classList.remove('on')}); b.classList.add('on'); layout=b.getAttribute('data-v'); renderRecords();
  });});
  renderRecords();
  var rm=$('#rec-modal');
  $('#rec-table').addEventListener('click',function(e){var b=e.target.closest('[data-proof]'); if(!b)return;
    var r=recs[+b.getAttribute('data-proof')];
    $('#rm-imgs').innerHTML=r.proof.map(function(p){return '<a href="'+p+'" target="_blank" rel="noopener"><img src="'+p+'" alt="UDisc scorecard screenshot"></a>'}).join('');
    rm.hidden=false; rm.classList.add('open'); document.body.style.overflow='hidden';});
  function closeRm(){rm.classList.remove('open');rm.hidden=true;document.body.style.overflow='';}
  $('#rm-close').addEventListener('click',closeRm); rm.addEventListener('click',function(e){if(e.target===rm)closeRm();});

  /* ---------- Aces ---------- */
  var aces=(C.aces||[]).map(function(a,i){a.id=i;return a;}), sel=null;
  var counts={}; for(var h=1;h<=18;h++)counts[h]=0;
  aces.forEach(function(a){if(a.hole)counts[a.hole]++;});
  $('#ace-total').textContent=aces.length;
  var players={}; aces.forEach(function(a){players[a.player]=1}); $('#ace-players').textContent=Object.keys(players).length;
  var best=0,bestH=[]; for(h=1;h<=18;h++){if(counts[h]>best){best=counts[h];bestH=[h];}else if(best&&counts[h]===best)bestH.push(h);}
  if(!aces.length){$('#ace-best').textContent='\u2014';}else $('#ace-best').innerHTML=best+' <span class="best-sub">on hole'+(bestH.length>1?'s ':' ')+bestH.join(' & ')+'</span>';
  var grid=$('#hole-grid'), g='';
  for(h=1;h<=18;h++) g+='<button class="hole'+(counts[h]?'':' zero')+'" data-h="'+h+'" aria-pressed="false"><small><span class="hw">Hole </span>'+h+'</small><b>'+counts[h]+'</b></button>';
  grid.innerHTML=g;
  grid.addEventListener('click',function(e){
    var b=e.target.closest('.hole'); if(!b)return;
    var n=+b.getAttribute('data-h'); sel=(sel===n)?null:n; renderAces();
  });
  function renderAces(){
    $$('.hole',grid).forEach(function(b){var on=(+b.getAttribute('data-h')===sel);b.classList.toggle('sel',on);b.setAttribute('aria-pressed',on)});
    var list=aces.filter(function(a){return sel===null||a.hole===sel});
    var f=$('#ace-filter');
    f.innerHTML = sel===null ? '<span>Showing all <b>'+aces.length+'</b> aces. Select a hole above to filter.</span>' :
      '<span>Showing <b>'+list.length+'</b> ace'+(list.length===1?'':'s')+' on hole '+sel+'</span><button class="btn btn-ghost btn-sm" id="clear-f">Show all</button>';
    var cl=$('#clear-f'); if(cl)cl.onclick=function(){sel=null;renderAces();};
    var rows='';
    if(!list.length && sel===null) rows='<tr><td colspan="8" class="empty-row">No aces have been logged for '+esc(C.name||'this course')+' yet. Be the first, or log a past one below.</td></tr>';
    else if(!list.length) rows='<tr><td colspan="8" class="empty-row">No aces logged on hole '+sel+' yet. Be the first, or log a past one below.</td></tr>';
    list.forEach(function(a){
      var wit=a.witnesses.length?esc(a.witnesses.join(', ')):'<span class="muted">\u2014</span>';
      var cam=a.photos.length?' <span class="cam" title="Has photo">\uD83D\uDCF7</span>':'';
      var vid=a.video?' <a class="watch" href="'+a.video+'" target="_blank" rel="noopener">\u25B6 Watch</a>':'';
      rows+='<tr class="rowbtn" tabindex="0" data-id="'+a.id+'"><td><b>'+esc(a.player)+'</b>'+cam+'</td><td class="num">'+(a.hole?'Hole '+a.hole:'<span class="muted">Hole ?</span>')+'</td><td>'+dash(a.layout)+(a.dist?' <span class="muted">'+esc(a.dist)+'</span>':'')+'</td><td>'+esc(a.date)+'</td><td>'+dash(a.disc)+'</td><td>'+dash(a.throw)+'</td><td class="wit">'+wit+vid+'</td><td class="view">View \u2192</td></tr>';
    });
    $('#ace-table tbody').innerHTML=rows;
  }
  renderAces();

  /* ---------- Ace modal ---------- */
  var modal=$('#ace-modal'), lastFocus=null;
  function showPhoto(src){$('#am-img').src=src;}
  function openAce(id){
    var a=aces[+id]; if(!a)return;
    var has=a.photos.length>0;
    $('#am-photo').classList.toggle('empty',!has);
    if(has){showPhoto(a.photos[0]); $('#am-img').alt='Ace photo: '+a.player+(a.hole?', hole '+a.hole:'');}
    $('#am-thumbs').innerHTML=a.photos.length>1?a.photos.map(function(p,i){return '<button data-src="'+p+'" class="'+(i===0?'on':'')+'"><img src="'+p+'" alt=""></button>'}).join(''):'';
    $('#am-hole').textContent=(a.hole?'Hole '+a.hole:'Hole not listed')+(a.layout?' \u00b7 '+a.layout:'')+(a.dist?' \u00b7 '+a.dist:'');
    $('#am-title').textContent=a.player;
    $('#am-dl').innerHTML='<dt>Date</dt><dd>'+esc(a.date)+'</dd><dt>Disc</dt><dd>'+(a.disc?esc(a.disc):'Not listed yet')+'</dd><dt>Throw</dt><dd>'+(a.throw?esc(a.throw):'Not listed yet')+'</dd>';
    $('#am-story').textContent=a.story||'No story yet.';
    $('#am-wit').textContent=a.witnesses.length?a.witnesses.join(', '):'Not listed';
    var links=[]; if(a.video)links.push('<a href="'+a.video+'" target="_blank" rel="noopener">\u25B6 Watch the video</a>'); if(a.src)links.push('<a href="'+a.src+'" target="_blank" rel="noopener">Original Facebook post</a>');
    $('#am-links').innerHTML=links.join(' \u00b7 ');
    lastFocus=document.activeElement;
    modal.hidden=false; modal.classList.add('open'); document.body.style.overflow='hidden';
    $('#am-close').focus();
  }
  $('#am-thumbs').addEventListener('click',function(e){var b=e.target.closest('button'); if(!b)return; $$('#am-thumbs button').forEach(function(x){x.classList.remove('on')}); b.classList.add('on'); showPhoto(b.getAttribute('data-src'));});
  function closeAce(){modal.classList.remove('open');modal.hidden=true;document.body.style.overflow='';if(lastFocus)lastFocus.focus();}
  $('#ace-table').addEventListener('click',function(e){if(e.target.closest('a'))return; var r=e.target.closest('tr[data-id]'); if(r)openAce(r.getAttribute('data-id'));});
  $('#ace-table').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){var r=e.target.closest('tr[data-id]'); if(r){e.preventDefault();openAce(r.getAttribute('data-id'));}}});
  $('#am-close').addEventListener('click',closeAce);
  modal.addEventListener('click',function(e){if(e.target===modal)closeAce();});
  document.addEventListener('keydown',function(e){if(e.key!=='Escape')return; if(modal.classList.contains('open'))closeAce(); if(rm.classList.contains('open'))closeRm();});

  /* ---------- Featured ace (random on each load, only aces with photos) ---------- */
  (function(){
    var box=$('#featured-ace'); if(!box)return;
    var pool=aces.filter(function(a){return a.photos&&a.photos.length});
    if(!pool.length)return;
    var a=pool[Math.floor(Math.random()*pool.length)];
    var det=[]; if(a.disc)det.push(esc(a.disc)); if(a.throw)det.push(esc(a.throw));
    var where=(a.hole?'Hole '+a.hole:'')+(a.layout?' \u00b7 '+esc(a.layout):'')+(a.dist?' \u00b7 '+esc(a.dist):'');
    box.innerHTML='<div class="fa-photo"><span class="fa-badge">Featured ace</span><img src="'+a.photos[0]+'" alt="Ace photo: '+esc(a.player)+'"></div>'+
      '<div class="fa-body"><span class="pill pill-sky">'+where+'</span><h3>'+esc(a.player)+'</h3><p class="fa-meta">'+esc(a.date)+(det.length?' \u00b7 '+det.join(' \u00b7 '):'')+'</p>'+
      (a.story?'<p class="fa-story">'+esc(a.story)+'</p>':'')+
      (a.witnesses.length?'<p class="fa-meta"><b>Witnesses:</b> '+esc(a.witnesses.join(', '))+'</p>':'')+
      '<button class="btn btn-ghost btn-sm" type="button" id="fa-open">See the full ace</button></div>';
    box.hidden=false; box.closest('.ace-top').classList.add('has-feat');
    $('#fa-open').addEventListener('click',function(){openAce(a.id);});
    $('.fa-photo',box).addEventListener('click',function(){openAce(a.id);});
  })();

  /* ---------- Sub-nav scroll spy ---------- */
  var links=$$('#subnav a'), secs=links.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))});
  function spy(){
    var y=window.scrollY+160, cur=0;
    secs.forEach(function(s,i){if(s&&s.offsetTop<=y)cur=i;});
    links.forEach(function(a,i){a.classList.toggle('active',i===cur)});
  }
  window.addEventListener('scroll',spy,{passive:true}); spy();

  /* ---------- Willowan Bigfoot (once per visit; never blocks clicks) ---------- */
  (function(){
    if(!document.body.classList.contains('theme-willowan'))return;
    var walker=$('#bf-walker'), peek=$('#bf-peek'), tip=$('#bf-tip'); if(!walker||!peek)return;
    var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function seen(k){try{return sessionStorage.getItem(k)==='1'}catch(e){return false}}
    function mark(k){try{sessionStorage.setItem(k,'1')}catch(e){}}
    /* (a) one stroll across the bottom the first time the Ace Tracker or Legends scrolls into view */
    if(!reduce && !seen('lcdga-bf-walk') && 'IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){
        es.forEach(function(e){ if(e.isIntersecting && !seen('lcdga-bf-walk')){
          mark('lcdga-bf-walk'); io.disconnect();
          walker.classList.add('go');
          setTimeout(function(){walker.classList.remove('go');walker.style.display='none';},7600);
        }});
      },{threshold:.25});
      ['aces','legends'].forEach(function(id){var el=document.getElementById(id); if(el)io.observe(el);});
    }
    /* (b) one peek from the bottom-right corner: after ~20 s, or on scroll near the footer */
    var peeked=seen('lcdga-bf-peek'), timer=null, hideT=null;
    function duck(){peek.classList.remove('show');clearTimeout(hideT);hideT=setTimeout(function(){tip.classList.remove('on')},400);}
    function doPeek(){
      if(peeked)return; peeked=true; mark('lcdga-bf-peek'); clearTimeout(timer);
      peek.classList.add('show'); if(reduce)peek.classList.add('static');
      timer=setTimeout(duck, reduce?7000:5200);
    }
    peek.addEventListener('click',function(){
      if(!peek.classList.contains('show'))return;
      tip.textContent='You didn\u2019t see me.'; tip.classList.add('on');
      clearTimeout(timer); timer=setTimeout(duck,2200);
    });
    if(!peeked){
      var t20=setTimeout(doPeek,20000);
      window.addEventListener('scroll',function f(){
        if(peeked){window.removeEventListener('scroll',f);return;}
        if(window.innerHeight+window.scrollY>document.documentElement.scrollHeight-420){clearTimeout(t20);doPeek();window.removeEventListener('scroll',f);}
      },{passive:true});
    }
    window.LCDGA_bigfoot={peek:doPeek};
  })();

})();
