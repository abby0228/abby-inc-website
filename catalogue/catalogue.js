(function(){
  var main=document.getElementById('main'),items=[].slice.call(document.querySelectorAll('.cat-item')),q=document.getElementById('cat-q'),brand=document.getElementById('cat-brand'),
      kinds=[].slice.call(document.querySelectorAll('.cat-kinds button')),count=document.getElementById('cat-count'),none=document.getElementById('cat-none'),view=document.getElementById('cat-view'),kind='',cur=null;
  // Pieces no longer available: list their numbers in data-out on <main>, e.g. data-out="07 25"
  (main.getAttribute('data-out')||'').split(/[\s,]+/).forEach(function(n){var el=n&&document.getElementById('no-'+('0'+n).slice(-2));if(el)el.classList.add('is-out')});
  function norm(s){return s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\u30a1-\u30f6]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-96)}).replace(/[\s・'’&.\-]/g,'')}
  items.forEach(function(el){el._t=norm(el.getAttribute('data-find'))});
  function shown(){return items.filter(function(el){return !el.hidden})}
  function run(){
    var raw=q.value.normalize('NFKC').trim(),num=/^(?:no\.?\s*)?(\d{1,2})$/i.exec(raw),words=raw.split(/\s+/).map(norm).filter(Boolean);
    items.forEach(function(el){
      var hit=num?+el.id.slice(3)===+num[1]:words.every(function(w){return el._t.indexOf(w)>-1});
      el.hidden=!(hit&&(!kind||el.getAttribute('data-kind')===kind)&&(!brand.value||el.getAttribute('data-brand')===brand.value));
    });
    var n=shown().length;count.textContent=n+'点';none.hidden=n>0;
  }
  function top(){var t=document.querySelector('.cat-tools'),y=t.parentNode.querySelector('.cat-count').getBoundingClientRect().top+scrollY-t.offsetHeight-parseFloat(getComputedStyle(t).top);if(scrollY>y)scrollTo({top:y,behavior:'instant'})}
  q.addEventListener('input',function(){run();top()});brand.addEventListener('change',function(){run();top()});
  kinds.forEach(function(b){b.addEventListener('click',function(){kind=b.value;kinds.forEach(function(x){x.setAttribute('aria-pressed',x===b)});run();top()})});
  document.getElementById('cat-reset').addEventListener('click',function(){q.value='';brand.value='';kinds[0].click();q.focus()});
  function $(c){return view.querySelector(c)}
  function show(el){
    cur=el;var a=el.querySelector('.cat-open'),t=function(c){return el.querySelector(c).textContent},n=el.id.slice(3),shots=$('.cat-shots'),th=$('.cat-thumbs');
    $('.no').textContent=n;$('.bd').textContent=t('b');$('h2').textContent=t('.nm');$('.en').textContent=el.getAttribute('data-en');
    $('.cat-spec').innerHTML=el.querySelector('.cat-spec').innerHTML;$('.btn').href=el.querySelector('.cat-ask').href;$('.out').hidden=!el.classList.contains('is-out');
    shots.textContent='';th.textContent='';var im=el.getAttribute('data-img').split(' ');
    im.forEach(function(k,i){
      var g=new Image();g.width=g.height=1280;g.alt=t('b')+' '+t('.nm')+(i?' 別角度 '+i:'');if(i)g.loading='lazy';g.src='img/'+n+'-'+k+'.webp';shots.appendChild(g);
      if(im.length>1){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','写真 '+(i+1));b.setAttribute('aria-current',!i);b.innerHTML='<img alt="" width="64" height="64" src="img/'+n+'-'+k+(k==='1'?'-s':'')+'.webp">';b.onclick=function(){shots.scrollTo({left:shots.clientWidth*i,behavior:'instant'})};th.appendChild(b)}
    });
    shots.scrollLeft=0;view.scrollTop=0;
    var s=shown(),i=s.indexOf(el);$('.prev').disabled=i<1;$('.next').disabled=i<0||i>s.length-2;
    history.replaceState(null,'','#no-'+n);
    if(!view.open){view.showModal();document.documentElement.classList.add('cat-lock')}
  }
  $('.cat-shots').addEventListener('scroll',function(){var i=Math.round(this.scrollLeft/this.clientWidth);[].forEach.call($('.cat-thumbs').children,function(b,k){b.setAttribute('aria-current',k===i)})},{passive:true});
  function step(d){var s=shown(),el=s[s.indexOf(cur)+d];if(el)show(el)}
  $('.prev').onclick=function(){step(-1)};$('.next').onclick=function(){step(1)};$('.shut').onclick=function(){view.close()};
  view.addEventListener('click',function(e){if(e.target===view)view.close()});
  view.addEventListener('keydown',function(e){if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1)});
  view.addEventListener('close',function(){document.documentElement.classList.remove('cat-lock');history.replaceState(null,'',location.pathname+location.search);if(cur){var a=cur.querySelector('.cat-open');a.focus({preventScroll:true});cur.scrollIntoView({block:'nearest'})}});
  items.forEach(function(el){el.querySelector('.cat-open').addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();show(el)})});
  function hash(){var m=/^#no-(\d\d)$/.exec(location.hash),el=m&&document.getElementById('no-'+m[1]);if(el)show(el)}
  addEventListener('hashchange',hash);run();hash();
})();
