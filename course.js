(function(){
  var C = window.COURSE || {};
  var $ = function(s,r){return (r||document).querySelector(s)};
  var $$ = function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var esc = function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};

  /* ---------- Records (sample data generated for layout) ---------- */
  var letters='ABCDEFGHIJKLMNOP';
  var par=C.par||{};
  var base={tournament:{yellow:-11,blue:-9},casual:{yellow:-10,blue:-8},doubles:{yellow:-16,blue:-14}};
  var dates=['Aug 9, 2026','Jun 20, 2026','Sep 6, 2025','May 24, 2026','Oct 12, 2025','Jul 5, 2025','Apr 19, 2026','Sep 21, 2024','Jun 1, 2024','Oct 4, 2025'];
  var events={tournament:'Sample tournament',casual:'Casual round',doubles:'Sample doubles event'};
  var mode='tournament', layout='yellow';
  function fmt(n){return n===0?'E':(n>0?'+'+n:'\u2212'+Math.abs(n));}
  function renderRecords(){
    var rows='';
    if(C.recordsMode!=='sample'){
      $('#rec-table tbody').innerHTML='<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--muted);white-space:normal">No verified records yet for this layout \u2014 be the first to submit a round below.</td></tr>';
      return;
    }
    for(var i=0;i<10;i++){
      var drop = [0,0,1,1,2,2,2,3,3,4][i];
      var rel = base[mode][layout]+drop;
      var strokes = par[layout]+rel;
      var who = mode==='doubles' ? 'Player '+letters[i*2]+' &amp; Player '+letters[i*2+1] : 'Player '+letters[i];
      var status = (i===9)?'<span class="pill pill-yellow">Pending review</span>':'<span class="verify"><svg class="i" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>Verified</span>';
      rows+='<tr><td><span class="rank'+(i===0?' r1':'')+'">'+(i+1)+'</span></td><td><b>'+who+'</b></td><td class="score"><b>'+fmt(rel)+'</b> <span class="muted">('+strokes+')</span></td><td>'+(layout==='yellow'?'Yellow':'Blue')+'</td><td>'+dates[i]+'</td><td class="muted">'+(i%4===3&&mode==='casual'?'Casual round (UDisc link)':events[mode])+'</td><td>'+status+'</td></tr>';
    }
    $('#rec-table tbody').innerHTML=rows;
  }
  function seg(id,cb){
    $$('#'+id+' button').forEach(function(b){b.addEventListener('click',function(){
      $$('#'+id+' button').forEach(function(x){x.classList.remove('on')});
      b.classList.add('on'); cb(b.getAttribute('data-v'));
    });});
  }
  seg('rec-mode',function(v){mode=v;renderRecords();});
  seg('rec-layout',function(v){layout=v;renderRecords();});
  renderRecords();

  /* ---------- Aces ---------- */
  var aces=C.sampleAces||[], sel=null;
  var counts={}; for(var h=1;h<=18;h++)counts[h]=0;
  aces.forEach(function(a){counts[a.hole]++;});
  $('#ace-total').textContent=aces.length;
  var best=0,bestH=0; for(h=1;h<=18;h++){if(counts[h]>best){best=counts[h];bestH=h;}}
  if(!aces.length){$('#ace-best').textContent='\u2014';}else $('#ace-best').innerHTML=best+' <span style="font:500 14px var(--body);letter-spacing:0;color:var(--muted)">on hole '+bestH+'</span>';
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
    f.innerHTML = sel===null ? '<span>Showing all <b>'+aces.length+'</b> aces \u2014 select a hole above to filter.</span>' :
      '<span>Showing <b>'+list.length+'</b> ace'+(list.length===1?'':'s')+' on hole '+sel+'</span><button class="btn btn-ghost btn-sm" id="clear-f">Show all</button>';
    var cl=$('#clear-f'); if(cl)cl.onclick=function(){sel=null;renderAces();};
    var rows='';
    if(!list.length && sel===null) rows='<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--muted);white-space:normal">No aces have been logged for '+esc(C.name||'this course')+' yet. Be the first \u2014 or log a past one below.</td></tr>';
    else if(!list.length) rows='<tr><td colspan="8" style="text-align:center;padding:28px;color:var(--muted);white-space:normal">No aces logged on hole '+sel+' yet. Be the first \u2014 or log a past one below.</td></tr>';
    list.forEach(function(a){
      rows+='<tr class="rowbtn" tabindex="0" data-id="'+a.id+'"><td><b>'+esc(a.player)+'</b></td><td class="num">Hole '+a.hole+'</td><td>'+esc(a.layout)+'</td><td>'+esc(a.date)+'</td><td class="muted">'+esc(a.disc)+'</td><td>'+esc(a.throw)+'</td><td class="muted">'+a.witnesses.length+' witness'+(a.witnesses.length===1?'':'es')+'</td><td style="color:var(--sky);font-weight:600;font-size:13px">View story \u2192</td></tr>';
    });
    $('#ace-table tbody').innerHTML=rows;
  }
  renderAces();

  /* ---------- Modal ---------- */
  var modal=$('#ace-modal'), lastFocus=null;
  function openAce(id){
    var a=aces.filter(function(x){return x.id==id})[0]; if(!a)return;
    $('#am-img').src=C.photo;
    $('#am-hole').textContent='Hole '+a.hole+' \u00b7 '+a.layout;
    $('#am-title').textContent=a.player;
    $('#am-dl').innerHTML='<dt>Date</dt><dd>'+esc(a.date)+'</dd><dt>Disc</dt><dd>'+esc(a.disc)+'</dd><dt>Throw</dt><dd>'+esc(a.throw)+'</dd>';
    $('#am-story').textContent=a.story;
    $('#am-wit').textContent=a.witnesses.join(', ');
    lastFocus=document.activeElement;
    modal.hidden=false; modal.classList.add('open'); document.body.style.overflow='hidden';
    $('#am-close').focus();
  }
  function closeAce(){modal.classList.remove('open');modal.hidden=true;document.body.style.overflow='';if(lastFocus)lastFocus.focus();}
  $('#ace-table').addEventListener('click',function(e){var r=e.target.closest('tr[data-id]'); if(r)openAce(r.getAttribute('data-id'));});
  $('#ace-table').addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){var r=e.target.closest('tr[data-id]'); if(r){e.preventDefault();openAce(r.getAttribute('data-id'));}}});
  $('#am-close').addEventListener('click',closeAce);
  modal.addEventListener('click',function(e){if(e.target===modal)closeAce();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&modal.classList.contains('open'))closeAce();});

  /* ---------- Forms (mockup: show a thank-you note only) ---------- */
  $$('form[id$="-form"]').forEach(function(f){f.addEventListener('submit',function(e){e.preventDefault();$('.form-ok',f).classList.add('show');});});

  /* ---------- Sub-nav scroll spy ---------- */
  var links=$$('#subnav a'), secs=links.map(function(a){return document.getElementById(a.getAttribute('href').slice(1))});
  function spy(){
    var y=window.scrollY+160, cur=0;
    secs.forEach(function(s,i){if(s&&s.offsetTop<=y)cur=i;});
    links.forEach(function(a,i){a.classList.toggle('active',i===cur)});
  }
  window.addEventListener('scroll',spy,{passive:true}); spy();
})();
