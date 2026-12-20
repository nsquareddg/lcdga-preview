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
  var vonly=false;
  function rankList(list){ /* competition ranking (1, 2, T3, T3, 5) on strokes */
    var out=[]; list.forEach(function(r,i){
      var rk=(i&&r.strokes===list[i-1].strokes)?out[i-1].n:i+1; out.push({r:r,n:rk});
    });
    return out.map(function(o,i){var tie=out.some(function(p,j){return j!==i&&p.n===o.n}); return {r:o.r,label:(tie?'T':'')+o.n};});
  }
  function renderRecords(){
    var all=recs.map(function(r,i){r._i=i;return r}).filter(function(r){return r.layout===layout}).sort(function(a,b){return a.strokes-b.strokes||a._i-b._i});
    var note=(C.layout_notes||{})[layout], nb=$('#rec-note'); if(nb){nb.innerHTML=note||''; nb.hidden=!note;}
    var rows;
    if(vonly){ rows=rankList(all.filter(function(r){return r.status==='verified'})); }
    else rows=all.map(function(r){return {r:r,label:String(r.rank||'')}});
    if(!rows.length){
      $('#rec-table tbody').innerHTML='<tr><td colspan="5" class="empty-row">'+(vonly?'No verified rounds yet for this layout. <a href="#rec-form">Submit yours!</a>':'No record rounds listed yet for this layout. Be the first to submit one below.')+'</td></tr>';
      return;
    }
    $('#rec-table tbody').innerHTML=rows.map(function(o){
      var r=o.r, ver=r.status==='verified';
      var st=ver?'<span class="verify">'+CHECK+'Verified</span>':'<span class="pill pill-yellow">Unverified</span>';
      var rk=o.label, top=/^T?1$/.test(rk);
      var btns='';
      if(r.proof&&r.proof.length) btns+=' <button class="link-btn" data-proof="'+r._i+'">Scorecard</button>';
      if(r.photos&&r.photos.length) btns+=' <button class="link-btn" data-rec="'+r._i+'">See photos ('+r.photos.length+')</button>';
      var sub=ver?(r.note?'<div class="rec-note">'+esc(r.note)+'</div>':''):'<div class="rec-src">'+esc(r.src||'')+'</div>';
      var score=(r.rel!=null)?'<b class="rel">'+fmt(r.rel)+'</b><span class="tot">'+r.strokes+' strokes</span>':'<b>'+r.strokes+'</b>';
      return '<tr class="'+(ver?'rec-ver':'')+'"><td><span class="rank'+(top?' r1':'')+'">'+esc(rk)+'</span></td><td><b>'+esc(r.player)+'</b><div class="rc-date-m">'+esc(r.date)+'</div><div class="rc-st-m">'+st+'</div>'+sub+(btns?'<div class="rec-btns">'+btns+'</div>':'')+'</td><td class="score">'+score+'</td><td class="rc-date">'+esc(r.date)+'</td><td class="rc-st">'+st+'</td></tr>';
    }).join('');
  }
  var vo=$('#rec-vonly'); if(vo)vo.addEventListener('change',function(){vonly=vo.checked;renderRecords();});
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
      rows+='<tr class="rowbtn" tabindex="0" data-id="'+a.id+'"><td><b>'+esc(a.player)+'</b>'+cam+'</td><td class="num">'+(a.hole?'Hole '+a.hole:'<span class="muted">Hole ?</span>')+'</td><td>'+dash(a.layout)+(a.dist?' <span class="muted">'+esc(a.dist)+'</span>':'')+(a.note?'<span class="ace-note-pill" title="'+esc(a.note)+'">Note</span>':'')+'</td><td>'+esc(a.date)+'</td><td>'+dash(a.disc)+'</td><td>'+dash(a.throw)+'</td><td class="wit">'+wit+vid+'</td><td class="view">View \u2192</td></tr>';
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
      rows:[['Date',a.date],['Disc',a.disc||'Not listed yet'],['Throw',a.throw||'Not listed yet']].concat(a.note?[['Note',a.note]]:[]),
      storyH:'The story',story:a.story||'No story yet.',witH:'Witnesses',wit:a.witnesses.length?a.witnesses.join(', '):'Not listed',links:links.join(' \u00b7 ')});
  }
  function openRecord(i){
    var r=recs[+i]; if(!r)return;
    var rows=[['Date',r.date],['Score',(r.rel!=null?fmt(r.rel)+' ('+r.strokes+' strokes)':String(r.strokes))]];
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


  /* ---------- Donate Here popup ---------- */
  (function(){
    var dm=$('#donate-modal'); if(!dm)return; var last=null;
    function openD(e){ if(e)e.preventDefault(); last=document.activeElement; dm.hidden=false; dm.classList.add('open'); document.body.style.overflow='hidden'; var x=$('#dn-close'); if(x)x.focus(); }
    function closeD(){ dm.classList.remove('open'); dm.hidden=true; document.body.style.overflow=''; if(last&&last.focus)last.focus(); }
    $$('[data-donate]').forEach(function(b){b.addEventListener('click',openD);});
    $('#dn-close').addEventListener('click',closeD);
    dm.addEventListener('click',function(e){if(e.target===dm)closeD();});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&dm.classList.contains('open'))closeD();});
  })();

  /* ---------- Course flair: Lime Bluff wizard, Indian Park arrowheads (once per visit; never blocks taps) ---------- */
  (function(){
    var body=document.body, isLB=body.classList.contains('theme-lime-bluff'), isIP=body.classList.contains('theme-indian-park');
    if(!isLB&&!isIP)return;
    var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var KEY=isLB?'lcdga-wz-seen':'lcdga-ah-seen';
    function seen(){try{return sessionStorage.getItem(KEY)==='1'}catch(e){return false}}
    function mark(){try{sessionStorage.setItem(KEY,'1')}catch(e){}}
    var small=function(){return window.innerWidth<=640;};
    var layer=document.createElement('div'); layer.className='fx-layer'; layer.setAttribute('aria-hidden','true'); body.appendChild(layer);
    function el(cls,html,css){var d=document.createElement('div');d.className=cls;if(html)d.innerHTML=html;if(css)d.style.cssText=css;layer.appendChild(d);return d;}
    var STAR='<svg viewBox="0 0 24 24"><path d="M12 1.5l2.6 7.4 7.9.3-6.2 4.8 2.2 7.6L12 17l-6.5 4.6 2.2-7.6L1.5 9.2l7.9-.3z"/></svg>';
    var cleanup=[];
    function done(){cleanup.forEach(function(f){try{f()}catch(e){}});cleanup=[];setTimeout(function(){layer.innerHTML='';},300);}

    /* ---- Lime Bluff: the wizard drifts across, trailing sparkles, and casts one small spell burst ---- */
    function wizard(){
      var W=window.innerWidth,H=window.innerHeight, sm=small();
      var wz=sm?58:92, y0=H*(sm?.62:.58);
      var f=el('wz-fly','<img src="assets/web/wizard-face.png" alt="" width="'+wz+'">','width:'+wz+'px');
      var dur=sm?5600:7200, steps=14, kf=[];
      for(var i=0;i<=steps;i++){var p=i/steps; kf.push({transform:'translate('+(W+20-(W+wz+60)*p)+'px,'+(y0+Math.sin(p*Math.PI*3)*(sm?16:30)-p*H*.12)+'px) rotate('+(Math.sin(p*Math.PI*3+1)*7)+'deg)',offset:p,opacity:p<.05?p*20:(p>.93?(1-p)*14:1)});}
      var an=f.animate(kf,{duration:dur,easing:'linear',fill:'forwards'});
      var iv=setInterval(function(){
        var r=f.getBoundingClientRect(); if(r.right<-10||r.left>W)return;
        var s=el('wz-sp',STAR,'left:'+(r.left+r.width*.78+Math.random()*10)+'px;top:'+(r.top+r.height*.45+Math.random()*r.height*.35)+'px;--s:'+(8+Math.random()*10)+'px;--c:'+(Math.random()<.5?'#f6c945':'#b99cf2')+';--dx:'+(10+Math.random()*26)+'px;--dy:'+(-14+Math.random()*34)+'px');
        s.animate([{opacity:.95,transform:'translate(0,0) scale(.4) rotate(0)'},{opacity:0,transform:'translate(var(--dx),var(--dy)) scale(1.1) rotate(160deg)'}],{duration:900,easing:'ease-out',fill:'forwards'}).onfinish=function(){s.remove()};
      },95);
      cleanup.push(function(){clearInterval(iv)});
      /* the spell burst, about 45% of the way across */
      var burstT=setTimeout(function(){
        var r=f.getBoundingClientRect(), cx=r.left+r.width*.5, cy=r.top+r.height*.4, n=sm?9:14;
        var ring=el('wz-ring','', 'left:'+cx+'px;top:'+cy+'px'); ring.animate([{opacity:.85,transform:'translate(-50%,-50%) scale(.2)'},{opacity:0,transform:'translate(-50%,-50%) scale('+(sm?3.2:4.6)+')'}],{duration:900,easing:'ease-out',fill:'forwards'});
        for(var i=0;i<n;i++){
          var a=i/n*Math.PI*2, d=(sm?42:70)*(0.7+Math.random()*.6);
          var s=el('wz-sp',STAR,'left:'+cx+'px;top:'+cy+'px;--s:'+(10+Math.random()*9)+'px;--c:'+(i%2?'#f6c945':'#d7c2ff'));
          s.animate([{opacity:1,transform:'translate(0,0) scale(.3)'},{opacity:1,offset:.35,transform:'translate('+Math.cos(a)*d*.8+'px,'+Math.sin(a)*d*.8+'px) scale(1.2)'},{opacity:0,transform:'translate('+Math.cos(a)*d+'px,'+(Math.sin(a)*d+18)+'px) scale(.2) rotate(120deg)'}],{duration:1100,easing:'ease-out',fill:'forwards'});
        }
      },dur*.45);
      cleanup.push(function(){clearTimeout(burstT)});
      an.onfinish=function(){f.remove();setTimeout(done,1300);};
    }

    /* ---- Indian Park: a volley of stone arrowheads; the last one lands in a basket with a chain shimmer ---- */
    /* arrowhead: outline traced (potrace) from assets/web/indian-park-logo.png, turned to point right; interior lightly filled so it reads in flight */
    var HEAD='<svg viewBox="0 0 586 592"><g transform="translate(592 0) rotate(90)"><path class="ah-in" d="M284 592 C285 592 286 592 289 591 C289 591 290 590 291 590 C292 590 293 589 294 589 C295 589 296 589 297 588 C303 586 305 586 309 585 C310 585 312 584 312 584 C318 583 327 582 332 582 C338 583 341 583 345 584 C346 585 347 585 348 585 C349 585 352 586 357 587 C365 588 369 589 376 589 C383 590 390 589 394 588 C398 587 402 586 407 584 C413 582 414 581 417 581 C421 579 429 579 435 579 C440 579 451 580 456 581 C456 582 458 582 458 582 C459 582 461 582 462 583 C467 583 470 583 472 580 C474 579 476 576 480 568 C482 564 482 563 482 561 C482 558 482 558 478 547 C475 537 475 536 473 534 C471 530 467 526 454 517 C448 513 440 504 438 499 C437 498 437 498 438 497 C438 496 440 495 441 495 C442 495 445 495 449 495 C455 496 460 497 463 498 C464 499 467 500 471 502 C473 503 475 504 476 504 C479 506 480 506 481 507 C482 507 484 508 485 508 C487 509 488 510 488 510 C488 510 500 515 507 519 C509 520 512 522 513 522 C514 523 516 524 518 525 C527 530 539 536 542 538 C546 539 550 540 552 541 C554 541 556 542 559 542 C563 542 565 541 568 540 C573 537 575 533 577 523 C578 519 578 508 577 506 C576 501 575 497 573 494 C573 493 572 492 572 492 C572 492 570 489 568 486 C566 484 565 482 565 480 C565 477 565 470 566 461 C566 456 566 453 564 449 C564 448 564 447 563 446 C563 444 562 442 562 442 C562 441 562 440 561 439 C561 438 561 436 561 435 C562 434 562 432 562 431 C563 429 563 427 564 426 C564 423 565 421 565 419 C565 416 564 414 560 406 C559 404 557 400 556 398 C554 394 553 393 551 388 C550 386 549 383 549 382 C548 379 548 373 550 367 C550 366 550 364 550 363 C551 362 551 359 552 355 C553 353 553 352 553 350 C553 347 553 347 552 346 C552 345 551 344 550 343 C547 340 540 331 537 329 C533 325 530 321 529 320 C528 318 527 315 526 310 C525 308 524 300 524 296 C523 290 523 287 522 286 C521 284 519 282 516 280 C512 278 509 276 509 275 C507 274 507 271 506 266 C506 262 505 260 505 258 C504 256 501 254 498 253 C490 250 485 247 482 243 C481 241 480 241 480 239 C478 234 478 232 478 224 C478 216 478 214 477 212 C475 209 474 208 468 206 C461 204 456 200 451 192 C448 187 447 182 446 172 C446 167 445 166 444 164 C444 163 441 161 440 160 C437 158 435 157 433 157 C433 157 432 156 431 156 C430 155 428 154 427 154 C426 154 425 153 425 153 C424 152 422 148 419 138 C419 137 418 134 418 133 C416 129 415 128 413 126 C412 126 409 124 405 122 C392 116 388 114 387 113 C386 112 385 110 385 108 C385 107 384 106 384 105 C384 104 383 101 383 98 C381 91 381 89 379 87 C378 86 372 82 361 75 C360 74 358 73 358 73 C357 72 355 68 355 67 C354 66 354 65 353 63 C352 62 352 60 351 59 C350 56 350 56 349 54 C348 52 348 53 336 45 C326 38 323 36 322 34 C321 34 320 32 319 30 C310 17 307 13 303 11 C300 8 297 8 293 8 C287 8 282 10 276 16 C272 19 270 22 267 26 C265 29 265 29 262 31 C261 33 259 34 258 35 C255 36 250 40 247 42 C243 45 241 47 237 52 C236 54 234 57 233 58 C233 59 232 61 231 62 C230 63 229 65 229 65 C228 67 226 70 223 76 C222 78 221 80 221 81 C220 81 219 81 216 82 C212 82 210 83 209 85 C207 87 207 88 204 96 C203 100 200 105 199 107 C198 109 197 110 196 111 C195 112 192 114 190 115 C190 115 189 116 188 116 C188 116 186 117 185 118 C179 121 177 123 174 126 C174 127 173 128 173 128 C173 128 173 129 172 130 C172 130 171 132 170 132 C170 133 169 134 169 135 C169 136 168 137 167 138 C163 147 162 148 152 154 C148 157 146 158 146 162 C145 164 145 167 145 169 C145 171 145 173 145 173 C145 173 144 174 144 176 C144 180 143 185 142 188 C142 189 141 190 141 191 C140 195 139 196 132 198 C130 199 124 201 121 201 C120 201 119 201 118 202 C118 202 117 202 116 202 C115 203 113 204 111 206 C110 208 109 210 109 216 C109 226 108 230 106 235 C106 236 106 237 106 237 C105 237 100 241 98 243 C94 246 92 247 89 249 C84 251 82 253 81 257 C80 258 81 260 81 263 C81 265 81 266 81 267 C81 271 78 274 75 276 C67 281 63 285 62 290 C61 292 61 294 62 301 C62 304 61 307 59 312 C55 320 51 325 43 331 C34 338 31 344 33 353 C33 356 34 360 37 365 C37 366 38 367 38 368 C37 369 35 374 33 378 C31 380 29 383 28 385 C26 387 25 389 25 390 C23 393 21 396 21 396 C21 397 20 398 20 398 C18 403 17 409 17 414 C16 418 17 423 19 432 C20 436 21 442 21 446 C21 449 21 450 20 452 C20 453 19 455 18 457 C12 468 11 472 10 478 C7 488 7 510 10 516 C11 518 11 519 12 520 C13 522 14 523 17 523 C19 524 19 524 24 524 C27 524 29 524 30 524 C31 523 32 523 32 523 C33 523 37 522 38 521 C38 521 41 520 44 519 C47 518 50 517 50 517 C53 515 61 513 64 512 C64 512 66 511 69 510 C71 510 74 509 74 509 C75 508 78 508 79 507 C81 506 83 506 84 505 C85 505 87 505 87 505 C88 504 89 504 90 504 C92 503 97 502 98 502 C99 501 102 500 106 499 C106 499 108 499 109 498 C109 498 111 498 113 497 C114 497 116 497 117 496 C121 495 129 493 133 493 C135 493 138 493 139 494 C140 495 139 499 137 502 C136 505 134 506 130 510 C123 515 121 518 116 522 C110 529 101 540 95 547 C90 554 88 558 89 564 C90 569 92 573 97 576 C99 577 102 579 103 579 C106 580 106 580 119 578 C121 578 126 578 130 578 C132 578 133 577 133 577 C134 577 144 578 146 579 C149 579 153 580 154 581 C154 581 155 581 156 582 C157 582 160 583 162 584 C165 585 167 586 168 586 C170 587 170 587 176 585 C180 585 182 584 187 583 C190 583 193 582 194 581 C196 581 198 581 198 581 C200 580 205 579 207 579 C208 579 210 579 211 578 C222 576 226 576 233 578 C234 579 235 579 236 579 C238 580 241 580 243 581 C244 581 247 582 249 583 C255 585 260 587 261 587 C262 588 263 588 264 589 C266 589 268 590 269 590 C270 591 273 592 274 592 C275 592 280 592 281 592 C282 592 283 592 284 592 Z"/><path class="ah-out" d="M284 592 C285 592 286 592 289 591 C289 591 290 590 291 590 C292 590 293 589 294 589 C295 589 296 588 297 588 C303 586 305 586 309 585 C310 585 312 584 312 584 C318 583 327 582 332 582 C338 583 342 584 345 584 C346 585 347 585 348 585 C349 585 352 586 357 587 C365 588 369 589 376 589 C383 590 390 589 394 588 C398 587 402 586 407 584 C412 582 414 582 417 581 C421 580 429 578 435 579 C440 579 451 580 456 581 C456 582 458 582 458 582 C459 582 461 582 462 583 C467 584 470 583 472 580 C474 579 476 576 480 568 C482 564 482 563 482 561 C482 558 482 558 478 547 C475 537 475 536 474 534 C471 530 467 526 454 517 C448 513 440 504 438 499 C437 498 437 498 438 497 C438 496 440 495 441 495 C442 495 445 495 449 495 C456 496 460 497 463 498 C464 499 467 500 471 502 C473 503 475 504 476 504 C479 506 480 506 482 507 C482 507 484 508 485 508 C487 509 488 510 488 510 C488 510 500 515 507 519 C509 520 512 522 513 522 C514 523 516 524 518 525 C527 530 539 536 542 538 C546 539 550 540 552 541 C554 542 556 542 559 542 C563 542 565 541 568 540 C573 537 576 533 577 523 C578 519 578 508 577 506 C576 500 575 497 573 494 C572 493 572 492 572 492 C572 492 570 489 568 486 C566 484 565 482 565 480 C564 477 565 470 566 461 C566 456 566 453 564 449 C564 448 564 447 563 446 C563 444 562 442 562 442 C562 441 562 440 561 439 C561 438 561 436 561 435 C562 434 562 432 562 431 C563 429 563 427 564 426 C564 423 565 422 565 419 C565 416 564 414 560 406 C559 404 557 400 556 398 C554 394 553 393 551 388 C550 386 549 383 549 382 C548 379 548 373 550 367 C550 366 550 364 550 363 C550 362 551 359 552 355 C553 353 553 352 553 350 C553 347 553 347 552 346 C552 345 551 344 550 343 C547 340 540 331 537 329 C533 325 530 322 529 320 C528 318 527 315 526 310 C525 308 524 300 524 296 C523 290 523 287 522 286 C521 284 519 282 516 280 C512 278 509 276 508 275 C507 274 507 271 506 266 C506 262 505 260 505 258 C504 256 501 254 498 253 C490 250 485 247 482 243 C481 241 480 240 480 239 C478 234 478 232 478 224 C478 216 478 214 477 212 C475 209 474 208 468 206 C461 204 456 200 451 192 C448 187 447 182 446 172 C446 167 445 166 444 164 C444 163 442 161 440 160 C437 158 434 157 434 157 C433 156 432 156 431 156 C430 155 428 154 427 154 C426 154 425 153 425 153 C424 152 422 148 419 138 C419 137 418 134 418 133 C416 129 415 128 413 126 C412 126 409 124 406 122 C392 116 388 114 387 113 C386 112 385 110 385 108 C385 107 384 106 384 105 C384 104 383 101 383 98 C381 91 381 89 379 87 C378 86 372 82 361 75 C360 74 358 73 358 73 C357 72 355 68 354 67 C354 66 354 65 353 63 C352 62 352 60 351 59 C350 56 350 56 349 54 C348 52 348 53 336 45 C326 38 323 36 322 34 C321 34 320 32 319 30 C310 17 307 13 303 11 C300 8 297 8 293 8 C287 8 282 10 276 16 C272 19 270 22 267 26 C265 29 265 29 262 31 C260 33 258 34 258 34 C255 36 250 40 247 42 C243 45 241 47 237 52 C236 54 234 57 233 58 C233 59 232 61 231 62 C230 63 229 65 229 65 C228 67 226 70 223 76 C222 78 221 80 220 81 C220 81 219 81 216 82 C212 82 210 83 209 85 C207 87 206 88 204 96 C202 100 200 105 199 108 C198 109 197 110 196 111 C195 112 192 114 190 115 C190 115 189 116 188 116 C188 116 186 117 185 118 C179 121 177 123 174 126 C174 127 173 128 173 128 C173 128 173 129 172 130 C172 130 171 132 170 132 C170 133 169 134 169 135 C169 136 168 137 167 138 C163 147 162 148 152 154 C148 157 146 158 146 162 C146 164 145 167 145 169 C145 171 145 173 145 173 C145 173 144 174 144 176 C144 180 143 185 142 188 C142 189 141 190 141 191 C140 195 139 196 132 198 C130 199 124 201 121 201 C120 201 119 201 118 202 C118 202 117 202 116 202 C115 203 113 204 111 206 C110 208 109 210 109 216 C108 226 108 230 106 235 C106 236 106 236 106 237 C105 237 100 241 98 243 C94 246 92 247 89 249 C84 251 82 253 81 257 C80 258 80 260 81 264 C81 265 81 266 81 268 C81 271 78 274 75 276 C67 281 63 285 62 290 C61 292 61 294 62 300 C62 304 62 307 59 312 C56 320 51 325 43 331 C34 338 32 344 33 353 C33 356 34 360 37 365 C37 366 38 367 38 368 C38 370 35 374 33 378 C31 380 29 383 28 385 C26 387 25 389 25 390 C23 393 21 396 21 396 C21 397 20 398 20 398 C18 403 16 409 16 414 C16 418 17 423 19 432 C20 436 21 442 21 446 C21 449 21 450 20 452 C20 453 19 455 18 457 C12 468 11 472 10 478 C7 488 7 510 10 516 C10 518 11 519 12 520 C14 522 14 522 17 523 C19 524 19 524 24 524 C27 524 29 524 30 524 C30 524 32 523 32 523 C33 523 37 522 38 522 C38 521 41 520 44 519 C47 518 50 517 50 517 C53 515 61 513 64 512 C64 512 66 511 69 510 C71 510 74 509 74 508 C75 508 78 508 79 507 C81 506 83 506 84 506 C85 505 87 505 87 505 C88 504 89 504 90 504 C92 503 97 502 98 502 C99 501 102 500 106 499 C106 499 108 499 109 498 C110 498 111 498 113 497 C114 497 116 497 117 496 C121 495 129 494 132 493 C135 493 138 493 139 494 C140 495 139 499 137 502 C136 504 134 506 130 510 C123 516 121 518 116 522 C110 529 101 540 95 547 C90 554 88 558 89 564 C90 569 92 573 97 576 C99 577 102 579 103 580 C106 580 106 580 119 578 C121 578 126 578 130 578 C132 578 133 578 133 577 C134 577 144 578 146 578 C149 579 153 580 154 581 C154 581 155 581 156 582 C157 582 160 583 162 584 C165 585 167 586 168 586 C170 587 170 587 176 586 C180 585 182 584 187 583 C190 582 193 582 194 582 C196 581 198 581 198 581 C200 580 205 579 207 579 C208 579 210 579 211 578 C222 576 226 576 233 578 C234 579 235 579 236 579 C238 580 241 580 243 581 C244 582 247 582 249 583 C254 585 260 587 261 587 C262 588 263 588 264 589 C266 589 268 590 269 590 C270 591 273 592 274 592 C275 592 280 592 281 592 C282 592 283 592 284 592 Z M277 571 C276 570 273 569 270 568 C267 567 260 565 253 562 C250 561 248 560 246 560 C246 560 244 559 243 559 C239 558 232 556 228 556 C225 556 218 556 214 556 C203 558 202 558 197 559 C196 560 193 560 191 561 C188 561 185 562 184 562 C183 562 180 563 178 563 C175 564 173 564 172 565 C171 565 171 565 170 564 C162 561 155 559 148 557 C145 557 137 556 134 556 C131 556 122 557 116 557 C115 558 114 558 114 557 C114 557 115 556 115 556 C115 556 117 554 119 552 C129 539 135 533 143 527 C151 520 154 517 157 510 C158 507 160 502 160 498 C161 492 160 489 158 485 C155 479 150 475 143 473 C140 472 140 472 134 472 C127 472 126 472 118 474 C117 475 115 475 113 475 C111 476 110 476 106 477 C105 478 103 478 102 478 C100 479 98 479 97 480 C92 481 84 484 81 484 C80 485 77 486 74 486 C72 487 69 488 68 488 C67 489 65 489 64 490 C63 490 61 490 60 491 C59 491 57 492 57 492 C55 492 47 495 45 496 C44 496 42 497 41 497 C40 498 38 498 37 499 C34 500 30 502 29 502 C29 501 29 489 30 484 C31 479 31 479 35 471 C40 460 41 457 42 452 C42 449 42 442 42 438 C42 435 41 433 39 424 C39 421 38 418 38 418 C38 416 38 412 38 411 C38 410 39 409 39 408 C39 407 39 406 40 406 C40 406 40 405 41 404 C42 402 44 399 46 396 C48 392 52 386 54 384 C57 379 58 374 59 369 C59 364 58 361 55 354 C54 352 54 351 54 351 C54 350 54 350 57 347 C65 341 70 336 75 327 C77 325 80 319 80 316 C81 315 81 314 82 313 C82 312 82 311 83 307 C83 307 83 304 83 301 L83 296L84 296 C84 296 85 295 86 294 C90 292 95 287 97 284 C97 283 98 282 99 282 C99 281 100 279 100 278 C100 278 101 276 101 275 C102 273 102 270 103 268 L103 265L105 264 C107 263 108 262 109 261 C109 261 110 260 112 259 C118 254 123 249 125 245 C127 242 129 234 129 231 C129 230 129 229 129 228 C130 227 130 225 130 224 C130 223 130 222 130 222 C130 221 132 220 133 220 C134 220 140 218 141 218 C142 217 142 217 142 217 C143 217 148 214 150 213 C153 211 155 209 157 207 C158 206 160 201 160 201 C160 201 160 200 160 200 C161 198 162 194 163 191 C163 190 163 189 164 188 C164 185 166 174 166 172 C166 170 166 170 169 168 C172 166 175 164 177 162 C179 160 182 155 184 152 C185 150 185 149 186 149 C186 149 186 148 187 146 C188 144 190 140 191 139 C191 139 192 138 193 138 C200 134 204 132 209 128 C214 123 217 120 222 109 C222 108 222 107 223 106 C224 103 224 102 225 102 C226 101 226 101 227 101 C227 101 232 99 233 98 C237 95 238 93 242 85 C244 82 246 78 246 78 C246 78 247 76 248 75 C248 74 249 73 249 73 C249 72 256 62 257 61 C258 61 260 58 263 56 C264 56 265 55 266 54 C267 54 269 52 271 51 C276 48 280 44 281 43 C282 42 283 40 284 38 C287 34 291 30 292 30 C293 30 293 30 294 31 C295 32 301 41 301 42 C301 42 302 43 303 45 C306 50 310 52 322 61 C332 67 332 67 332 69 C333 70 334 72 334 72 C334 73 334 74 335 74 C335 76 338 81 339 82 C340 84 343 88 344 89 C346 90 349 92 359 99 C361 100 362 101 362 103 C362 105 364 112 365 114 C365 116 368 121 368 122 C370 126 373 130 378 132 C381 134 388 138 394 140 C397 142 398 142 398 142 C398 143 399 144 399 146 C400 148 402 154 402 155 C403 155 403 156 403 156 C404 157 404 158 404 158 C404 158 406 163 407 164 C408 165 410 168 412 169 C413 171 415 172 421 174 L425 176L425 178 C426 182 427 189 428 191 C431 201 436 208 443 215 C447 219 450 222 454 224 L457 225L457 230 C457 238 459 245 462 251 C466 258 472 264 482 269 C484 270 485 271 485 271 C486 272 486 272 486 273 C486 278 488 284 491 287 C493 290 496 293 500 295 C502 296 502 297 502 297 C503 298 503 299 503 301 C504 309 506 319 508 323 C508 324 508 325 509 326 C510 329 512 332 516 337 C518 339 520 342 522 344 C528 350 531 353 531 353 C531 354 531 354 530 355 C530 357 529 361 529 364 C528 367 528 372 527 376 C527 381 528 385 529 389 C530 392 534 401 535 403 C535 404 536 406 538 410 C539 413 541 416 542 417 C543 420 543 420 543 423 C539 437 539 438 543 451 C544 456 544 456 544 459 C544 460 544 464 544 468 C543 485 544 490 552 500 C555 505 556 506 556 509 C557 512 556 519 556 520 C555 520 552 519 541 513 C536 510 533 509 531 508 C530 508 528 506 526 505 C524 504 521 503 520 502 C515 500 501 492 499 492 C498 491 496 490 495 490 C494 489 492 488 491 488 C490 488 488 487 487 486 C486 486 484 485 483 484 C482 484 481 483 480 483 C473 479 466 477 462 476 C455 474 444 473 440 474 C431 475 423 480 419 487 C417 490 416 495 416 499 C417 507 421 514 430 524 C434 529 438 532 447 538 C451 541 455 544 455 545 C455 545 456 548 457 552 C458 555 459 558 460 558 C460 559 460 560 460 560 C459 560 458 560 457 560 C450 559 446 558 439 558 C433 557 423 558 418 559 C415 559 409 561 407 562 C406 562 403 563 399 564 C392 567 388 568 385 568 C383 568 374 568 371 568 C370 567 368 567 368 567 C366 567 362 566 359 566 C344 562 336 561 330 561 C325 561 318 562 315 562 C310 563 307 564 305 564 C303 565 302 565 301 565 C301 565 300 565 299 566 C299 566 297 566 296 567 C293 567 288 569 284 570 C282 571 281 571 280 571 C278 571 277 571 277 571 Z" fill-rule="evenodd"/></g></svg>';
    /* basket: traced from the basket drawn inside the Indian Park logo (top band, hanging chains, cage/tray with rim, pole) */
    var BASKET='<svg viewBox="180 124 218 290"><path class="bk-body" d="M292 411 C293 411 294 410 295 409 C296 408 296 408 296 402 C296 401 297 400 297 399 C297 399 297 390 297 378 C297 357 297 348 297 347 C298 346 298 346 298 346 C298 346 303 346 308 345 C314 345 319 345 321 345 C322 345 325 345 327 345 C338 345 362 343 366 342 C367 341 368 341 368 341 C369 341 370 341 371 340 C378 339 379 338 380 335 C381 334 381 332 382 332 C382 331 382 330 382 330 C382 330 383 327 385 323 C386 321 386 320 386 320 C386 319 387 318 387 317 C388 314 390 309 390 309 C390 309 390 308 390 308 C391 307 394 298 394 297 C394 296 394 296 393 295 C392 294 387 292 384 292 C383 292 381 292 380 291 C374 290 363 289 354 289 C352 289 346 289 343 288 C339 288 333 288 328 288 C324 288 321 288 320 287 C320 287 320 286 321 285 C331 277 336 270 343 258 C345 255 351 243 351 243 C351 242 353 238 353 237 C354 236 354 235 356 228 C358 223 361 212 362 208 C362 206 362 205 362 204 C363 200 364 197 364 194 C364 192 364 189 365 187 C365 180 366 171 366 163 C365 153 365 149 364 148 C363 146 360 145 352 144 C345 142 345 142 342 142 C340 142 338 142 338 142 C338 141 322 140 318 140 C316 140 311 140 307 140 C300 140 299 140 298 139 C297 138 297 138 297 136 C296 131 294 129 290 128 C287 128 284 129 283 132 C282 133 282 136 282 137 C282 137 281 139 280 139 C280 140 278 140 271 140 C260 140 258 140 249 141 C242 141 237 142 233 142 C232 142 231 143 230 143 C224 143 219 145 217 146 C213 147 213 148 213 159 C213 172 213 184 215 196 C216 204 216 206 217 210 C218 211 218 213 218 215 C219 217 219 219 219 220 C220 220 220 223 221 225 C222 230 226 239 227 242 C227 243 228 244 228 245 C230 249 231 251 235 257 C236 260 242 269 244 272 C247 275 251 280 255 283 C257 285 258 286 258 287 C258 288 258 288 246 288 C240 288 232 288 229 288 C226 289 222 289 219 289 C217 289 214 289 212 290 C211 290 209 290 208 290 C204 290 200 291 196 292 C187 293 184 295 184 298 C184 299 188 308 189 312 C189 312 190 314 190 316 C191 317 192 319 192 320 C192 321 193 323 194 324 C195 327 197 334 198 334 C198 335 199 336 199 337 C202 340 208 342 221 343 C224 343 226 343 228 344 C229 344 232 344 235 344 C238 344 241 344 243 344 C245 345 249 345 252 345 C261 345 274 346 277 346 C280 346 281 346 281 346 C282 346 282 359 282 375 C282 390 282 404 282 405 C282 408 283 409 286 411 C288 412 290 412 292 411 Z M276 339 C274 339 270 339 267 339 C261 339 261 339 260 337 C260 336 260 332 259 327 C259 324 259 321 259 319 C258 312 258 310 258 309 C259 309 261 309 270 309 C277 309 281 309 281 309 C282 310 282 310 282 324 C282 332 282 339 282 339 C281 339 279 339 276 339 Z M298 339 C298 339 297 335 297 324 C297 310 297 310 298 309 C298 309 300 309 308 309 C316 309 317 309 318 310 C318 310 319 310 319 310 C319 311 319 312 319 313 C319 315 318 317 318 319 C318 320 318 324 318 326 C317 328 317 332 317 334 C317 336 317 338 317 338 C316 339 315 339 306 339 C298 339 298 339 298 339 Z M324 338 C323 338 323 337 324 335 C324 334 324 332 324 331 C324 329 324 326 325 324 C326 314 326 312 326 311 C326 309 326 309 328 309 C334 308 353 308 353 308 C353 308 353 309 353 310 C353 311 351 321 350 326 C348 337 348 336 346 337 C345 337 337 338 331 338 C329 338 327 338 326 338 C325 338 324 338 324 338 Z M236 338 C233 338 231 337 230 337 C230 336 229 333 228 325 C228 323 228 321 227 320 C226 309 226 308 227 308 C227 308 238 308 245 309 C249 309 250 309 251 309 C251 310 251 311 251 315 C252 327 253 335 253 336 C253 337 253 337 253 337 L252 338L246 338 C243 338 238 338 236 338 Z M218 336 C214 336 210 335 207 334 C205 334 204 333 203 330 C203 328 202 326 201 325 C201 322 199 319 198 315 C197 314 196 311 195 308 C195 305 195 305 197 305 C198 305 200 305 202 306 C212 307 213 307 215 307 C218 307 219 307 219 309 C219 312 219 314 220 319 C221 320 221 322 221 324 C221 325 221 326 221 326 C221 326 222 328 222 330 C222 332 223 334 223 335 C223 335 223 336 222 336 C222 336 221 336 221 336 C221 336 219 336 218 336 Z M356 336 C356 336 356 334 356 331 C357 330 357 327 358 325 C358 323 358 321 359 320 C361 311 361 308 362 308 C362 307 363 307 364 307 C364 307 367 307 369 307 C383 305 383 305 383 306 C384 306 384 306 383 308 C383 309 381 314 381 315 C380 316 379 319 379 319 C379 320 379 320 379 320 C378 321 378 322 378 322 C376 327 373 333 373 333 C372 334 368 335 361 336 C358 336 357 336 356 336 Z M277 302 C273 302 246 301 243 301 C242 301 239 301 238 301 C236 301 233 301 232 301 C227 300 216 300 213 299 C210 299 210 299 210 298 C210 298 212 297 216 297 C217 297 218 297 219 296 C220 296 222 296 224 296 C226 296 228 296 229 296 C230 296 232 296 234 296 C236 296 240 295 243 295 C252 295 267 295 271 295 C277 295 281 296 281 298 C282 299 282 301 281 302 C281 302 280 302 277 302 Z M299 302 C297 301 297 301 297 299 C297 298 297 298 298 297 C300 295 302 295 318 295 C325 295 332 295 335 295 C338 295 342 296 344 296 C346 296 349 296 350 296 C351 296 354 296 355 296 C358 296 367 297 368 297 C368 297 368 297 368 298 C368 298 368 299 368 299 C367 299 359 300 349 300 C349 300 347 301 345 301 C341 301 337 301 332 301 C330 301 325 301 322 302 C314 302 300 302 299 302 Z M280 280 C279 280 277 275 276 271 C276 270 275 268 275 267 C274 266 274 264 274 264 C274 263 273 261 273 260 C273 258 272 257 272 256 C272 255 271 253 271 252 C270 248 269 240 268 236 C268 236 268 234 267 232 C267 227 266 224 266 221 C266 219 266 217 265 215 C265 211 264 201 264 195 C264 192 263 183 263 175 L263 160L264 160 C264 160 266 160 272 160 C276 160 279 160 280 160 C280 160 281 161 281 161 C282 162 282 162 282 188 C282 215 281 277 281 279 C281 281 280 281 280 280 Z M298 280 C297 279 297 161 298 161 C298 160 299 160 302 160 C305 160 313 160 314 160 C314 160 314 160 315 160 C315 161 315 161 315 165 C315 171 315 189 315 194 C315 196 314 199 314 200 C314 204 313 218 312 222 C310 238 310 241 308 250 C307 256 306 258 305 261 C304 268 303 270 301 274 C299 280 298 281 298 280 Z M319 277 C319 277 320 276 320 274 C321 273 322 270 323 268 C324 267 325 265 325 264 C326 263 326 262 327 261 C327 260 327 259 328 258 C329 255 331 249 333 242 C334 240 335 237 335 237 C335 237 335 235 336 233 C336 232 336 229 337 228 C337 227 337 226 337 225 C338 223 339 218 339 216 C339 215 339 213 340 213 C340 212 340 211 340 209 C340 207 341 205 341 204 C341 203 341 201 341 200 C341 198 342 194 343 182 C343 180 343 174 343 169 C343 163 343 159 343 158 C344 158 346 157 350 157 C352 157 354 156 355 156 C356 156 357 156 357 156 C358 156 358 157 358 159 C359 167 358 189 356 197 C356 198 356 200 356 201 C355 205 354 211 353 213 C351 223 350 225 350 227 C349 227 348 231 348 233 C347 234 347 235 347 236 C346 237 346 238 345 239 C345 241 344 242 343 245 C342 246 342 247 341 248 C341 249 340 251 339 253 C337 256 336 258 332 263 C330 266 325 273 322 276 C320 277 319 278 319 277 Z M259 277 C258 277 251 269 248 265 C247 264 245 262 245 261 C244 259 243 258 243 258 C240 254 240 253 238 249 C238 248 237 246 236 245 C235 242 231 232 230 230 C230 229 230 228 229 227 C228 222 226 218 225 213 C225 211 225 209 224 208 C224 207 224 205 223 198 C222 194 222 191 221 181 C220 177 220 166 220 161 C220 155 220 155 222 156 C223 156 225 156 226 156 C228 157 231 157 232 157 C234 158 235 158 235 158 L236 158L236 170 C236 178 236 183 237 186 C237 188 237 192 237 195 C238 201 238 206 239 207 C239 208 239 209 239 209 C239 210 239 211 239 213 C240 216 241 220 241 221 C241 222 241 223 242 224 C242 225 242 227 242 228 C243 232 245 240 246 241 C246 242 246 243 247 244 C247 246 249 251 250 254 C251 257 254 264 256 269 C258 272 260 275 260 276 C260 276 260 276 260 277 C260 277 259 277 259 277 Z M308 277 C308 276 309 275 309 273 C310 271 311 269 311 268 C311 267 311 266 311 266 C312 265 314 257 314 256 C314 255 314 253 315 252 C316 247 316 244 318 234 C318 233 318 231 318 229 C319 224 320 214 321 206 C321 204 321 200 321 198 C322 195 322 190 322 187 C322 183 322 180 322 178 C322 177 323 173 323 169 C323 164 323 161 323 160 C323 160 323 160 324 160 C324 159 332 159 334 159 C335 159 335 158 335 168 C335 173 335 179 335 182 C334 189 334 198 334 199 C333 200 333 201 333 202 C333 205 332 214 331 216 C331 218 330 221 330 223 C330 224 329 226 329 227 C329 229 328 231 328 232 C327 235 327 238 326 242 C324 246 324 247 323 249 C322 252 322 253 322 254 C321 255 320 257 320 258 C320 258 318 261 317 265 C313 271 311 275 310 276 C309 277 309 277 308 277 Z M267 273 C263 268 260 261 257 255 C257 254 257 253 256 252 C256 252 256 251 256 250 C255 249 255 248 255 247 C254 246 252 240 252 239 C251 234 250 233 249 227 C249 226 249 225 249 224 C248 223 248 222 248 221 C248 220 248 219 248 219 C248 218 246 210 246 204 C245 200 244 194 244 188 C244 186 244 182 243 180 C243 175 243 163 243 161 C243 160 243 159 244 159 C244 159 246 159 249 159 C254 159 255 159 255 160 C256 160 256 163 256 174 C256 185 257 206 258 208 C258 209 258 210 258 212 C258 214 258 217 259 219 C259 220 259 223 259 225 C260 232 261 234 261 234 C261 235 261 236 261 237 C261 239 262 242 262 245 C263 246 263 248 263 249 C264 252 266 261 267 266 C267 267 268 268 268 269 C268 269 268 270 268 270 C269 271 270 274 270 275 C270 276 269 276 269 276 C268 276 268 275 267 273 Z M273 154 C272 154 268 154 264 154 C261 154 257 153 256 153 C244 153 229 151 227 150 C227 150 227 149 228 149 C230 148 238 147 244 147 C266 145 280 145 281 146 C282 146 282 146 282 150 C282 154 282 154 279 154 C278 154 275 154 273 154 Z M298 154 C297 153 297 146 298 145 C298 145 299 145 309 146 C319 146 327 146 330 147 C330 147 333 147 335 147 C342 148 349 148 351 149 C352 149 352 150 351 150 C350 151 338 153 320 153 C319 153 315 154 313 154 C302 154 298 154 298 154 Z" fill-rule="evenodd"/><g class="bk-chains"><path d="M281 279 C281 277 282 215 282 188 C282 162 282 162 281 161 C281 161 280 160 280 160 C279 160 276 160 272 160 C266 160 264 160 264 160 L263 160L263 175 C263 183 264 192 264 195 C264 201 265 211 265 215 C266 217 266 219 266 221 C266 224 267 227 267 232 C268 234 268 236 268 236 C269 240 270 248 271 252 C271 253 272 255 272 256 C272 257 273 258 273 260 C273 261 274 263 274 264 C274 264 274 266 275 267 C275 268 276 270 276 271 C277 273 278 277 279 279 C280 281 281 281 281 279 Z M300 279 C300 277 300 277 301 274 C303 270 304 268 305 261 C306 258 307 256 308 250 C309 244 309 243 310 239 C311 234 311 232 312 222 C313 218 314 204 314 200 C314 199 315 196 315 194 C315 189 315 171 315 165 C315 161 315 161 315 160 C314 160 314 160 314 160 C313 160 305 160 302 160 C299 160 298 160 298 161 C297 161 297 279 298 280 C298 281 299 280 300 279 Z M322 276 C325 273 330 266 332 263 C336 258 337 256 339 253 C340 251 341 249 341 248 C342 247 342 246 343 245 C344 242 345 241 345 239 C346 238 346 237 347 236 C347 235 347 234 348 233 C348 231 349 227 350 227 C350 225 351 223 353 213 C354 211 355 205 356 201 C356 200 356 198 356 197 C358 189 359 167 358 159 C358 157 358 156 357 156 C357 156 356 156 355 156 C354 156 352 157 350 157 C346 157 344 158 343 158 C343 159 343 163 343 169 C343 174 343 180 343 182 C342 194 341 198 341 200 C341 201 341 203 341 204 C341 205 340 207 340 209 C340 211 340 212 340 213 C339 213 339 215 339 216 C339 218 338 223 337 225 C337 226 337 227 337 228 C336 229 336 232 336 233 C335 235 335 237 335 237 C335 237 334 240 333 242 C331 249 329 255 328 258 C327 259 327 260 327 261 C326 262 326 263 325 264 C325 265 324 267 323 268 C322 270 321 273 320 274 C318 278 319 279 322 276 Z M260 277 C260 276 260 276 260 276 C260 275 258 272 256 269 C254 264 251 257 250 254 C249 251 247 246 247 244 C246 243 246 242 246 241 C245 240 243 232 242 228 C242 227 242 225 242 224 C241 223 241 222 241 221 C241 220 240 216 239 213 C239 211 239 210 239 209 C239 209 239 208 239 207 C238 206 238 201 237 195 C237 192 237 188 237 186 C236 183 236 178 236 170 L236 158L235 158 C235 158 234 158 232 157 C231 157 228 157 226 156 C225 156 223 156 222 156 C220 155 220 155 220 161 C220 166 220 177 221 181 C222 191 222 194 223 198 C224 205 224 207 224 208 C225 209 225 211 225 213 C226 218 228 222 229 227 C230 228 230 229 230 230 C231 232 235 242 236 245 C237 246 238 248 238 249 C240 253 240 254 243 258 C243 258 244 259 245 261 C247 265 252 270 256 275 C259 277 259 278 260 277 Z M310 276 C311 275 313 271 317 265 C318 261 320 258 320 258 C320 257 321 255 322 254 C322 253 322 252 323 249 C324 247 324 246 326 242 C327 238 327 235 328 232 C328 231 329 229 329 227 C329 226 330 224 330 223 C330 221 331 218 331 216 C332 214 333 205 333 202 C333 201 333 200 334 199 C334 198 334 189 335 182 C335 179 335 173 335 168 C335 158 335 159 334 159 C332 159 324 159 324 160 C323 160 323 160 323 160 C323 161 323 164 323 169 C323 173 322 177 322 178 C322 180 322 183 322 187 C322 190 322 195 321 198 C321 200 321 204 321 206 C320 214 319 224 318 229 C318 231 318 233 318 234 C316 244 316 247 315 252 C314 253 314 255 314 256 C314 257 312 265 311 266 C311 266 311 267 311 268 C311 269 310 271 309 273 C309 275 308 276 308 277 C309 277 309 277 310 276 Z M269 276 C269 276 270 275 270 275 C270 274 269 271 268 270 C268 270 268 269 268 269 C268 268 267 267 267 266 C266 261 264 252 263 249 C263 248 263 246 262 245 C262 242 261 239 261 237 C261 236 261 235 261 234 C261 234 260 232 259 225 C259 223 259 220 259 219 C258 217 258 214 258 212 C258 210 258 209 258 208 C257 206 256 185 256 174 C256 163 256 160 255 160 C255 159 254 159 249 159 C246 159 244 159 244 159 C243 159 243 160 243 161 C243 163 243 175 243 180 C244 182 244 186 244 188 C244 194 245 200 246 204 C246 210 248 218 248 219 C248 219 248 220 248 221 C248 222 248 223 249 224 C249 225 249 226 249 227 C250 233 251 234 252 239 C252 240 254 246 255 247 C255 248 255 249 256 250 C256 251 256 252 256 252 C257 253 257 254 257 255 C260 261 263 268 267 273 C268 276 268 276 269 276 Z" fill-rule="evenodd"/></g></svg>';
    function arrows(){
      var W=window.innerWidth,H=window.innerHeight, sm=small(), aw=sm?52:80, bw=sm?60:92, bh=bw*290/218;
      var n=sm?4:6, i, K=2.5;   /* batch 7: ~2.5x slower than batch 6 so the arrowheads can be seen */
      for(i=0;i<n;i++){
        (function(i){
          var last=(i===n-1);
          var y1=H*(.16+Math.random()*.30), y2=y1+H*(.08+Math.random()*.14);
          var a=el('ah-fly',HEAD,'width:'+aw+'px');
          var t=((sm?1500:1900)+Math.random()*400)*K, delay=i*(sm?340:420)*K;
          if(!last){
            var tr=el('ah-trail','','height:2px');
            var kf=[{opacity:0,transform:'translate('+(-aw-20)+'px,'+y1+'px) rotate(8deg)'},{opacity:1,offset:.08,transform:'translate(-30px,'+y1+'px) rotate(8deg)'},{opacity:1,offset:.9,transform:'translate('+(W-10)+'px,'+y2+'px) rotate(16deg)'},{opacity:0,transform:'translate('+(W+aw+20)+'px,'+(y2+20)+'px) rotate(18deg)'}];
            a.animate(kf,{duration:t,delay:delay,easing:'cubic-bezier(.25,.45,.45,.9)',fill:'both'});
            tr.style.width=(sm?80:130)+'px'; tr.animate([{opacity:0,transform:'translate('+(-aw-120)+'px,'+(y1+aw*.5)+'px)'},{opacity:.5,offset:.08,transform:'translate(-110px,'+(y1+aw*.5)+'px)'},{opacity:.5,offset:.9,transform:'translate('+(W-90)+'px,'+(y2+aw*.5)+'px)'},{opacity:0,transform:'translate('+(W+10)+'px,'+(y2+aw*.5+10)+'px)'}],{duration:t,delay:delay,easing:'cubic-bezier(.25,.45,.45,.9)',fill:'both'});
          }else{
            var bx=W*(sm?.62:.74), by=H-bh-(sm?24:40);   /* basket top-left */
            var bk=el('ah-basket',BASKET,'width:'+bw+'px;left:'+bx+'px;top:'+by+'px;opacity:0');
            var T=t+400*K;
            bk.animate([{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.9},{opacity:0}],{duration:T+4200,delay:delay-400,fill:'both'});
            /* landing: the arrowhead turns nose-down and drops into the chain assembly (chains sit ~8%-56% down the basket) */
            var tx=bx+bw*.5-aw*.5, tyIn=by+bh*.35-aw*.5, tyTop=by-aw*.55;   /* tip ends inside the chains, just above the cage */
            var kf2=[{opacity:0,transform:'translate('+(-aw-20)+'px,'+(H*.3)+'px) rotate(10deg)'},{opacity:1,offset:.08,transform:'translate(-30px,'+(H*.3)+'px) rotate(10deg)'},{opacity:1,offset:.62,transform:'translate('+(tx-bw*1.3)+'px,'+(by-H*.2)+'px) rotate(40deg)'},{opacity:1,offset:.82,transform:'translate('+tx+'px,'+tyTop+'px) rotate(88deg)'},{opacity:1,offset:.9,transform:'translate('+tx+'px,'+tyIn+'px) rotate(90deg) scale(.62)'},{opacity:1,offset:.985,transform:'translate('+tx+'px,'+(tyIn+3)+'px) rotate(90deg) scale(.62)'},{opacity:0,transform:'translate('+tx+'px,'+(tyIn+3)+'px) rotate(90deg) scale(.6)'}];
            a.animate(kf2,{duration:T,delay:delay,easing:'ease-in-out',fill:'both'});
            var shim=setTimeout(function(){
              bk.classList.add('shimmer');
              for(var k=0;k<7;k++){var s=el('wz-sp',STAR,'left:'+(bx+bw*(.2+.6*Math.random()))+'px;top:'+(by+bh*(.1+.3*Math.random()))+'px;--s:'+(7+Math.random()*7)+'px;--c:#fff6c9');
                s.animate([{opacity:0,transform:'scale(.2)'},{opacity:1,offset:.3,transform:'scale(1.1)'},{opacity:0,transform:'translate(0,-14px) scale(.4)'}],{duration:900+Math.random()*500,delay:k*90,fill:'both'});}
            },delay+T*.9);
            cleanup.push(function(){clearTimeout(shim)});
            setTimeout(done,delay+T+4000);
          }
        })(i);
      }
    }

    function run(force){
      if(!layer.animate)return; if(!force){ if(reduce||seen())return; mark(); }
      layer.innerHTML=''; if(isLB)wizard(); else arrows();
    }
    window.LCDGA_fx={run:function(){run(true)}};
    if(!reduce&&!seen()&&'IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting&&!seen()){io.disconnect();run(false);}});},{threshold:.25});
      ['aces','legends'].forEach(function(id){var x=document.getElementById(id);if(x)io.observe(x);});
    }
  })();


  /* Batch 12: mobile-only "Swipe to see all layouts" hint above hole tables that scroll sideways */
  (function(){
    var wraps=[].slice.call(document.querySelectorAll('.tbl-wrap')).filter(function(w){return w.querySelector('.hole-table');});
    if(!wraps.length)return;
    var hints=wraps.map(function(w){
      var h=document.createElement('p'); h.className='swipe-hint'; h.hidden=true;
      h.innerHTML='<span aria-hidden="true">\u2194</span> Swipe to see all layouts \u2192';
      w.parentNode.insertBefore(h,w); return h;
    });
    function upd(){ wraps.forEach(function(w,i){ hints[i].hidden=!(w.scrollWidth>w.clientWidth+2); }); }
    upd(); window.addEventListener('resize',upd); window.addEventListener('load',upd);
  })();
})();
