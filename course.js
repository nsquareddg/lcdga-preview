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
    var HEAD='<svg viewBox="0 0 40 24"><path d="M39 12 L15 2.5 L18 9.5 L5 8 L8.5 12 L5 16 L18 14.5 L15 21.5 Z"/><path d="M10 12 H32 M18 9.5 L28 12 L18 14.5"/></svg>';
    var BASKET='<svg viewBox="0 0 64 70"><g class="bk-chains"><path d="M14 18 L22 50 M24 16 L28 50 M34 16 L34 50 M44 16 L40 50 M54 18 L46 50 M20 17 L32 47 M32 16 L46 47"/></g><ellipse cx="32" cy="14" rx="26" ry="6" class="bk-top"/><path d="M12 52 Q32 62 52 52 L50 46 Q32 54 14 46Z" class="bk-cup"/><path d="M32 52 L32 66 M24 66 H40" class="bk-pole"/></svg>';
    function arrows(){
      var W=window.innerWidth,H=window.innerHeight, sm=small(), aw=sm?40:58, bw=sm?58:84;
      var n=sm?4:6, i;
      for(i=0;i<n;i++){
        (function(i){
          var last=(i===n-1);
          var y1=H*(.16+Math.random()*.34), y2=y1+H*(.08+Math.random()*.14);
          var a=el('ah-fly',HEAD,'width:'+aw+'px');
          var t=(sm?1500:1900)+Math.random()*400, delay=i*(sm?340:420);
          if(!last){
            var tr=el('ah-trail','','height:2px');
            var kf=[{opacity:0,transform:'translate(-70px,'+y1+'px) rotate(8deg)'},{opacity:1,offset:.08,transform:'translate(-40px,'+y1+'px) rotate(8deg)'},{opacity:1,offset:.9,transform:'translate('+(W-20)+'px,'+y2+'px) rotate(16deg)'},{opacity:0,transform:'translate('+(W+80)+'px,'+(y2+20)+'px) rotate(18deg)'}];
            a.animate(kf,{duration:t,delay:delay,easing:'cubic-bezier(.2,.6,.4,1)',fill:'both'});
            tr.style.width=(sm?80:130)+'px'; tr.animate([{opacity:0,transform:'translate(-170px,'+(y1+10)+'px)'},{opacity:.5,offset:.08,transform:'translate(-120px,'+(y1+10)+'px)'},{opacity:.5,offset:.9,transform:'translate('+(W-100)+'px,'+(y2+12)+'px)'},{opacity:0,transform:'translate('+(W)+'px,'+(y2+22)+'px)'}],{duration:t,delay:delay,easing:'cubic-bezier(.2,.6,.4,1)',fill:'both'});
          }else{
            var bx=W*(sm?.62:.74), by=H-bw-(sm?24:40);   /* basket top-left */
            var bk=el('ah-basket',BASKET,'width:'+bw+'px;left:'+bx+'px;top:'+by+'px;opacity:0');
            bk.animate([{opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.85},{opacity:0}],{duration:t+2300,delay:delay-200,fill:'both'});
            var tx=bx+bw*.5-aw*.5, ty=by+bw*.12;
            var kf2=[{opacity:0,transform:'translate(-70px,'+(H*.3)+'px) rotate(10deg)'},{opacity:1,offset:.08,transform:'translate(-40px,'+(H*.3)+'px) rotate(10deg)'},{opacity:1,offset:.62,transform:'translate('+(tx-bw*1.2)+'px,'+(by-H*.18)+'px) rotate(42deg)'},{opacity:1,offset:.82,transform:'translate('+tx+'px,'+(by-aw*.35)+'px) rotate(86deg)'},{opacity:1,offset:.92,transform:'translate('+tx+'px,'+(ty+4)+'px) rotate(90deg) scale(.9)'},{opacity:0,transform:'translate('+tx+'px,'+(ty+10)+'px) rotate(90deg) scale(.8)'}];
            a.animate(kf2,{duration:t+400,delay:delay,easing:'ease-in-out',fill:'both'});
            var shim=setTimeout(function(){
              bk.classList.add('shimmer');
              for(var k=0;k<7;k++){var s=el('wz-sp',STAR,'left:'+(bx+bw*(.2+.6*Math.random()))+'px;top:'+(by+bw*(.1+.4*Math.random()))+'px;--s:'+(7+Math.random()*7)+'px;--c:#fff6c9');
                s.animate([{opacity:0,transform:'scale(.2)'},{opacity:1,offset:.3,transform:'scale(1.1)'},{opacity:0,transform:'translate(0,-14px) scale(.4)'}],{duration:700+Math.random()*400,delay:k*60,fill:'both'});}
            },delay+t+330);
            cleanup.push(function(){clearTimeout(shim)});
            setTimeout(done,delay+t+2800);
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

})();
