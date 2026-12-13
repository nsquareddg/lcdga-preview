(function(){
  var C = window.COURSE || {};
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var esc = function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var dash = function(s){return s?esc(s):'<span class="muted">\u2014</span>'};

  /* ---------- Records / leaderboards ---------- */
  var recs=C.records||[], layout=($('#rec-layout button.on')||{getAttribute:function(){return ''}}).getAttribute('data-v');
  function fmt(n){return n===0?'E':(n>0?'+'+n:'\u2212'+Math.abs(n));}
  var CHECK='<svg class="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>';
  function renderRecords(){
    var list=recs.map(function(r,i){r._i=i;return r}).filter(function(r){return r.layout===layout}).sort(function(a,b){return a.strokes-b.strokes||a._i-b._i});
    var note=(C.layout_notes||{})[layout], nb=$('#rec-note'); if(nb){nb.innerHTML=note||''; nb.hidden=!note;}
    if(!list.length){
      $('#rec-table tbody').innerHTML='<tr><td colspan="5" class="empty-row">No record rounds listed yet for this layout. Be the first to submit one below.</td></tr>';
      return;
    }
    $('#rec-table tbody').innerHTML=list.map(function(r){
      var ver=r.status==='verified';
      var st=ver?'<span class="verify">'+CHECK+'Verified</span>':'<span class="pill pill-yellow">Unverified</span>';
      var rk=String(r.rank||''), top=/^T?1$/.test(rk);
      var btns='';
      if(r.proof&&r.proof.length) btns+=' <button class="link-btn" data-proof="'+r._i+'">Scorecard</button>';
      if(r.photos&&r.photos.length) btns+=' <button class="link-btn" data-rec="'+r._i+'">See photos ('+r.photos.length+')</button>';
      var sub=ver?(r.note?'<div class="rec-note">'+esc(r.note)+'</div>':''):'<div class="rec-src">'+esc(r.src||'')+'</div>';
      var score=(r.rel!=null)?'<b>'+fmt(r.rel)+'</b> <span class="muted">('+r.strokes+')</span>':'<b>'+r.strokes+'</b>';
      return '<tr class="'+(ver?'rec-ver':'')+'"><td><span class="rank'+(top?' r1':'')+'">'+esc(rk)+'</span></td><td><b>'+esc(r.player)+'</b><div class="rc-date-m">'+esc(r.date)+'</div><div class="rc-st-m">'+st+'</div>'+sub+(btns?'<div class="rec-btns">'+btns+'</div>':'')+'</td><td class="score">'+score+'</td><td class="rc-date">'+esc(r.date)+'</td><td class="rc-st">'+st+'</td></tr>';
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
  $('#rec-table').addEventListener('click',function(e){var b=e.target.closest('[data-rec]'); if(!b)return; openRecord(b.getAttribute('data-rec'));});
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

  /* ---------- Ace / record-photo modal ---------- */
  var modal=$('#ace-modal'), lastFocus=null;
  function showPhoto(src){$('#am-img').src=src;}
  function openModal(d){
    var has=d.photos.length>0;
    $('#am-photo').classList.toggle('empty',!has);
    if(has){showPhoto(d.photos[0]); $('#am-img').alt=d.alt||'';}
    $('#am-thumbs').innerHTML=d.photos.length>1?d.photos.map(function(p,i){return '<button data-src="'+p+'" class="'+(i===0?'on':'')+'" aria-label="Photo '+(i+1)+'"><img src="'+p+'" alt=""></button>'}).join(''):'';
    $('#am-hole').textContent=d.pill;
    $('#am-title').textContent=d.title;
    $('#am-dl').innerHTML=d.rows.map(function(r){return '<dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd>'}).join('');
    $('#am-h-story').textContent=d.storyH; $('#am-story').textContent=d.story;
    $('#am-h-wit').textContent=d.witH; $('#am-wit').textContent=d.wit;
    $('#am-links').innerHTML=d.links||'';
    var sc=$('#am-scroll'); if(sc)sc.scrollTop=0;
    lastFocus=document.activeElement;
    modal.hidden=false; modal.classList.add('open'); document.body.style.overflow='hidden';
    $('#am-close').focus();
  }
  function openAce(id){
    var a=aces[+id]; if(!a)return;
    var links=[]; if(a.video)links.push('<a href="'+a.video+'" target="_blank" rel="noopener">\u25B6 Watch the video</a>'); if(a.src)links.push('<a href="'+a.src+'" target="_blank" rel="noopener">Original Facebook post</a>');
    openModal({photos:a.photos,alt:'Ace photo: '+a.player+(a.hole?', hole '+a.hole:''),
      pill:(a.hole?'Hole '+a.hole:'Hole not listed')+(a.layout?' \u00b7 '+a.layout:'')+(a.dist?' \u00b7 '+a.dist:''),title:a.player,
      rows:[['Date',a.date],['Disc',a.disc||'Not listed yet'],['Throw',a.throw||'Not listed yet']],
      storyH:'The story',story:a.story||'No story yet.',witH:'Witnesses',wit:a.witnesses.length?a.witnesses.join(', '):'Not listed',links:links.join(' \u00b7 ')});
  }
  function openRecord(i){
    var r=recs[+i]; if(!r)return;
    var rows=[['Date',r.date],['Score',(r.rel!=null?fmt(r.rel)+' ('+r.strokes+')':String(r.strokes))]];
    if(r.rating)rows.push(['Round rating',r.rating]);
    if(r.kind&&r.note)rows.push(['Round',r.kind]);
    var lay=((C.layouts||{})[r.layout]||'').replace(/&amp;/g,'&');
    openModal({photos:r.photos||[],alt:'Round photo: '+r.player,pill:lay+' \u00b7 Verified record round'+(r.rank?' \u00b7 '+r.rank:''),title:r.player,rows:rows,
      storyH:r.note?'About this round':'Round',story:r.note||r.kind||'',witH:r.played_with?'Played with':'Source',wit:r.played_with?r.played_with.join(', '):'UDisc round, checked by the board',links:''});
  }
  $('#am-thumbs').addEventListener('click',function(e){var b=e.target.closest('button'); if(!b)return; $$('#am-thumbs button').forEach(function(x){x.classList.remove('on')}); b.classList.add('on'); showPhoto(b.getAttribute('data-src'));});
  function closeAce(){modal.classList.remove('open');modal.hidden=true;document.body.style.overflow='';var c=$('.modal-card',modal);if(c){c.style.transform='';c.style.opacity='';}if(lastFocus&&lastFocus.focus)lastFocus.focus();}
  $('#ace-table').addEventListener('click',function(e){if(e.target.closest('a'))return; var r=e.target.closest('tr[data-id]'); if(r)openAce(r.getAttribute('data-id'));});
  $('#ace-table').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){var r=e.target.closest('tr[data-id]'); if(r){e.preventDefault();openAce(r.getAttribute('data-id'));}}});
  /* swipe down to close (phones): only when the card is scrolled to the top */
  (function(){
    var card=$('.modal-card',modal), sc=$('#am-scroll'), y0=null, dy=0;
    if(!card||!sc)return;
    card.addEventListener('touchstart',function(e){ if(e.touches.length!==1||sc.scrollTop>0){y0=null;return;} y0=e.touches[0].clientY; dy=0; card.style.transition='none'; },{passive:true});
    card.addEventListener('touchmove',function(e){ if(y0===null)return; dy=e.touches[0].clientY-y0; if(dy>0){card.style.transform='translateY('+dy+'px)'; card.style.opacity=String(Math.max(.4,1-dy/500));} else {dy=0;card.style.transform='';} },{passive:true});
    card.addEventListener('touchend',function(){ if(y0===null)return; card.style.transition='transform .2s,opacity .2s'; if(dy>90){closeAce();} else {card.style.transform='';card.style.opacity='';} y0=null; dy=0; });
  })();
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
