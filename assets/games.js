(function(){
var D=window.GAMES_DATA||{},T=window.TITLES||{},$=function(s){return document.querySelector(s)};
var stage=$('#gstage'),sel=$('#glesson'),score=0,game='wheel',timers=[],cur=null,audio=null;
function sh(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var cancelFns=[];function clear(){cancelFns.forEach(function(f){f()});cancelFns=[];timers.forEach(function(t){clearTimeout(t);clearInterval(t)});timers=[]}
function setScore(n){score=n;$('#gscore').textContent='⭐ '+n}
function say(w){if(!w[3])return;try{if(audio)audio.pause();audio=new Audio('audio/'+w[3]);audio.play().catch(function(){})}catch(e){}}
function imgOf(w){return w[2]?'<img src="img/'+esc(w[2])+'.png" alt="" onerror="this.remove()">':''}
function qhtml(w){return '<div class="gq">'+imgOf(w)+'<div class="ar">'+esc(w[1])+'</div><div class="hint">اختار الكلمة بالإنجليزي</div></div>'}
function words(){return D[sel.value].w}
function round(n){return sh(words()).slice(0,n)}
function opts(w,n){var o=sh(words().filter(function(x){return x[0]!==w[0]})).slice(0,n-1);o.push(w);return sh(o)}
// ask a question; cb(correct) after final answer
function ask(box,w,cb){
 box.innerHTML=qhtml(w)+'<div class="gopts">'+opts(w,3).map(function(o){return '<button class="gopt" data-e="'+esc(o[0])+'">'+esc(o[0])+'</button>'}).join('')+'</div>';
 var first=true;
 box.querySelectorAll('.gopt').forEach(function(b){b.onclick=function(){
  if(b.dataset.e===w[0]){b.classList.add('ok');say(w);box.querySelectorAll('.gopt').forEach(function(x){x.disabled=true});timers.push(setTimeout(function(){cb(first)},900))}
  else{first=false;b.classList.add('no');b.disabled=true}}});
}
function win(msg){clear();stage.innerHTML='<div class="gwin"><div class="big">🎉</div><h2>'+(msg||'برافو!')+'</h2><p>جمعت ⭐ '+score+'</p><button class="gbtn" id="again">العب تاني</button></div>';$('#again').onclick=start}
// WHEEL
var FF=getComputedStyle(document.body).fontFamily;var COLS=['#ab410a','#0e9aa7','#d98a1c','#7a4fb5','#2e9e6b','#c2366b','#3b6fd1','#8a6d3b'];
function wheel(){
 var ws=round(6),left=ws.length,done=0,ang=0,spinning=false;
 $('#ginfo').textContent='لفة 0/'+left;
 stage.innerHTML='<div class="wheelwrap"><canvas id="wc" width="640" height="640"></canvas></div><div id="wq"></div><button class="gbtn" id="spin">لف العجلة 🎡</button>';
 var cv=$('#wc'),c=cv.getContext('2d'),n=ws.length;
 function draw(){c.clearRect(0,0,640,640);c.save();c.translate(320,320);c.rotate(ang);
  for(var i=0;i<n;i++){var a0=i*2*Math.PI/n;c.beginPath();c.moveTo(0,0);c.arc(0,0,310,a0,a0+2*Math.PI/n);c.closePath();c.fillStyle=ws[i].used?'#d8cfc9':COLS[i%COLS.length];c.fill();c.strokeStyle='#fff';c.lineWidth=4;c.stroke();
   c.save();c.rotate(a0+Math.PI/n);c.fillStyle='#fff';c.font='800 40px '+FF;c.direction='rtl';c.textAlign='right';c.fillText(ws[i].used?'✓':ws[i][1],285,12);c.restore()}
  c.restore();c.beginPath();c.arc(320,320,34,0,7);c.fillStyle='#fff';c.fill()}
 draw();
 $('#spin').onclick=function(){
  if(spinning)return;var avail=ws.map(function(w,i){return w.used?-1:i}).filter(function(i){return i>=0});if(!avail.length)return;
  var k=avail[Math.floor(Math.random()*avail.length)],seg=2*Math.PI/n;
  // pointer at top (-90deg): segment k centre must land at -PI/2
  var target=-Math.PI/2-(k*seg+seg/2),base=ang%(2*Math.PI),delta=((target-base)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)+6*Math.PI,start=ang,t0=performance.now(),dur=2600;
  spinning=true;$('#wq').innerHTML='';$('#spin').style.display='none';
  (function f(now){var p=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-p,3);ang=start+delta*e;draw();
   if(p<1)requestAnimationFrame(f);else{spinning=false;
    ask($('#wq'),ws[k],function(first){if(first)setScore(score+1);ws[k].used=1;done++;$('#ginfo').textContent='لفة '+done+'/'+n;draw();$('#wq').innerHTML='';
     if(done>=n)win();else $('#spin').style.display='block'})}})(t0);
 };
}
// BOXES
function boxes(){
 var ws=round(6),done=0;$('#ginfo').textContent='صندوق 0/6';
 stage.innerHTML='<div class="gboxes" id="bx">'+ws.map(function(w,i){return '<button class="gbox" data-i="'+i+'">🎁<small>'+(i+1)+'</small></button>'}).join('')+'</div><div id="bq" style="margin-top:14px"></div>';
 $('#bx').querySelectorAll('.gbox').forEach(function(b){b.onclick=function(){
  if(b.classList.contains('done')||$('#bq').innerHTML)return;var w=ws[b.dataset.i];
  ask($('#bq'),w,function(first){if(first)setScore(score+1);b.classList.add('done');b.innerHTML=(w[2]?imgOf(w):'✅')+'<small>'+esc(w[0])+'</small>';b.querySelector('small').style.direction='ltr';done++;$('#ginfo').textContent='صندوق '+done+'/6';$('#bq').innerHTML='';if(done>=6)win()})}});
}
// MATCH
function match(){
 var ws=round(6),cards=[],open=[],found=0,tries=0,lock=false;
 ws.forEach(function(w,i){cards.push({i:i,t:'en',w:w});cards.push({i:i,t:'ar',w:w})});cards=sh(cards);
 $('#ginfo').textContent='محاولات 0';
 stage.innerHTML='<p class="sub" style="text-align:center;margin:0 0 10px">لاقي الكلمة وترجمتها</p><div class="gmatch">'+cards.map(function(c,k){return '<button class="gcard" data-k="'+k+'" aria-label="كارت">?</button>'}).join('')+'</div>';
 stage.querySelectorAll('.gcard').forEach(function(b){b.onclick=function(){
  var c=cards[b.dataset.k];if(lock||b.classList.contains('up')||b.classList.contains('ok'))return;
  b.classList.add('up');b.innerHTML=c.t==='en'?'<span class="en">'+esc(c.w[0])+'</span>':esc(c.w[1]);if(c.t==='en')say(c.w);open.push([b,c]);
  if(open.length===2){tries++;$('#ginfo').textContent='محاولات '+tries;var a=open[0],d=open[1];
   if(a[1].i===d[1].i&&a[1].t!==d[1].t){a[0].classList.add('ok');d[0].classList.add('ok');open=[];found++;setScore(score+1);if(found>=6)timers.push(setTimeout(function(){win('كل الكروت اتطابقت!')},700))}
   else{lock=true;timers.push(setTimeout(function(){a[0].classList.remove('up');d[0].classList.remove('up');a[0].textContent='?';d[0].textContent='?';open=[];lock=false},800))}}}});
}
// BALLOONS
function balloons(){
 var ws=round(8),idx=0;$('#ginfo').textContent='سؤال 1/'+ws.length;
 stage.innerHTML='<div id="bl"></div><div class="gsky" id="sky"></div>';
 function next(){
  clear();var w=ws[idx],first=true;$('#ginfo').textContent='سؤال '+(idx+1)+'/'+ws.length;$('#bl').innerHTML=qhtml(w).replace('اختار الكلمة بالإنجليزي','فرقع البالونة الصح');
  var sky=$('#sky'),o=opts(w,4);sky.innerHTML='';
  function spawn(){sky.innerHTML='';o.forEach(function(x,i){var b=document.createElement('button');b.className='gbal';b.textContent=x[0];b.style.background=COLS[(i*2+idx)%COLS.length];b.style.left=(4+i*24)+'%';b._sp=0.55+i*0.07;b._ph=i*0.27;
   b.onclick=function(){if(b.classList.contains('pop'))return;
    if(x[0]===w[0]){b.classList.add('pop');say(w);if(first)setScore(score+1);sky.querySelectorAll('.gbal').forEach(function(z){z.disabled=true});timers.push(setTimeout(function(){idx++;if(idx>=ws.length)win();else next()},800))}
    else{first=false;b.classList.add('no');b.disabled=true}};sky.appendChild(b)})}
  spawn();
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(!RM){var t0=performance.now(),alive=true;var stop=function(){alive=false};timers.push(setTimeout(function(){},0));
   (function f(now){if(!alive||!sky.isConnected)return;var H=sky.clientHeight+130;sky.querySelectorAll('.gbal').forEach(function(b){var p=(((now-t0)/1000*b._sp/ 5)+b._ph)%1;b.style.transform='translateY('+(-p*H)+'px)'});requestAnimationFrame(f)})(t0);
   cancelFns.push(stop)}
 }
 next();
}
var G={wheel:wheel,boxes:boxes,match:match,balloons:balloons};
function start(){clear();if(audio)audio.pause();setScore(0);$('#ginfo').textContent='';G[game]()}
Object.keys(D).forEach(function(id){var o=document.createElement('option');o.value=id;o.textContent=(T[id]||id);sel.appendChild(o)});
var saved=localStorage.getItem('efbz_game_lesson');sel.value=D[saved]?saved:(D['c1-u10-l1']?'c1-u10-l1':Object.keys(D)[0]);
sel.onchange=function(){localStorage.setItem('efbz_game_lesson',sel.value);start()};
document.querySelectorAll('.gtabs button').forEach(function(b){b.onclick=function(){game=b.dataset.g;document.querySelectorAll('.gtabs button').forEach(function(x){x.classList.toggle('on',x===b)});start()}});
var h=(location.hash||'').replace('#','');if(G[h]){game=h;document.querySelectorAll('.gtabs button').forEach(function(x){x.classList.toggle('on',x.dataset.g===h)})}
start();
})();
