(function(){
var D=window.GAMES_DATA||{},T=window.TITLES||{},$=function(s){return document.querySelector(s)};
var stage=$('#gstage'),sel=$('#glesson'),score=0,game='wheel',timers=[],cancelFns=[],audio=null,AC=null;
function sh(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function clear(){cancelFns.forEach(function(f){f()});cancelFns=[];timers.forEach(function(t){clearTimeout(t);clearInterval(t)});timers=[]}
function setScore(n){score=n;$('#gscore').textContent='⭐ '+n}
function info(e,d,t){$('#ginfo').textContent=e+' '+d+'/'+t;$('#gpi').style.width=(t?Math.round(d/t*100):0)+'%'}
function tone(f1,f2,dur,type){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();var o=AC.createOscillator(),g=AC.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f1,AC.currentTime);if(f2)o.frequency.setValueAtTime(f2,AC.currentTime+dur/2);g.gain.setValueAtTime(.18,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+dur);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+dur)}catch(e){}}
function good(){tone(660,880,.28)}function bad(){tone(220,160,.3,'square')}
function say(w){try{if(audio)audio.pause();if(window.speechSynthesis)speechSynthesis.cancel()}catch(e){}
 if(w[3]){try{audio=new Audio('audio/'+w[3]);audio.play().catch(function(){});return}catch(e){}}
 try{if(window.speechSynthesis){var u=new SpeechSynthesisUtterance(w[0]);u.lang='en-US';u.rate=.85;speechSynthesis.speak(u)}}catch(e){}}
function wire(box,w,auto){var b=box.querySelector('.gspk');if(b)b.onclick=function(){say(w)};if(auto)say(w)}
function imgOf(w){return w[2]?'<img src="img/'+esc(w[2])+'.png" alt="" onerror="this.remove()">':''}
function qhtml(w,hint){return '<div class="gq">'+imgOf(w)+'<div class="ar">'+esc(w[1])+'</div><button class="gspk" type="button" aria-label="🔊">🔊</button><div class="hint">'+hint+'</div></div>'}
function words(){return D[sel.value].w}
function round(n){return sh(words()).slice(0,n)}
function opts(w,n){var o=sh(words().filter(function(x){return x[0]!==w[0]})).slice(0,n-1);o.push(w);return sh(o)}
function ipaOf(w){return w[4]?'<div class="gipa" dir="ltr">/'+esc(w[4])+'/</div>':''}
// ask a question; cb(first) when finished
function ask(box,w,cb,hint){
 box.innerHTML=qhtml(w,hint||'👆 اختار الكلمة بالإنجليزي')+'<div class="gopts">'+opts(w,3).map(function(o){return '<button class="gopt" data-e="'+esc(o[0])+'">'+esc(o[0])+'</button>'}).join('')+'</div><div class="gfb" id="gfb"></div>';
 wire(box,w,false);var first=true;
 box.querySelectorAll('.gopt').forEach(function(b){b.onclick=function(){
  if(b.dataset.e===w[0]){b.classList.add('ok');good();box.querySelectorAll('.gopt').forEach(function(x){x.disabled=true});
   var fb=box.querySelector('#gfb');fb.innerHTML='<div class="gok">✅ '+esc(w[0])+'</div>'+ipaOf(w)+'<button class="gbtn" type="button" id="gnext">كمّل ▶</button>';
   var done=false,go=function(){if(done)return;done=true;cb(first)};$('#gnext').onclick=go;timers.push(setTimeout(go,2600));setTimeout(function(){say(w)},350)}
  else{first=false;b.classList.add('no');b.disabled=true;bad()}}});
}
function win(msg){clear();stage.innerHTML='<div class="gwin"><div class="big">🎉</div><h2>'+(msg||'برافو!')+'</h2><p>⭐ '+score+'</p><button class="gbtn" id="again">🔄</button></div>';$('#again').onclick=start}
var FF=getComputedStyle(document.body).fontFamily;var COLS=['#ab410a','#0e9aa7','#d98a1c','#7a4fb5','#2e9e6b','#c2366b','#3b6fd1','#8a6d3b'];
// WHEEL
function wheel(){
 var ws=round(6),done=0,ang=0,spinning=false,n=ws.length;
 info('🎡',0,n);
 stage.innerHTML='<div class="wheelwrap"><canvas id="wc" width="640" height="640"></canvas></div><div id="wq"></div><button class="gbtn" id="spin">🎡 ▶</button>';
 var cv=$('#wc'),c=cv.getContext('2d');
 function draw(){c.clearRect(0,0,640,640);c.save();c.translate(320,320);c.rotate(ang);
  for(var i=0;i<n;i++){var a0=i*2*Math.PI/n;c.beginPath();c.moveTo(0,0);c.arc(0,0,310,a0,a0+2*Math.PI/n);c.closePath();c.fillStyle=ws[i].used?'#d8cfc9':COLS[i%COLS.length];c.fill();c.strokeStyle='#fff';c.lineWidth=4;c.stroke();
   c.save();c.rotate(a0+Math.PI/n);c.fillStyle='#fff';c.font='800 40px '+FF;c.direction='rtl';c.textAlign='right';c.fillText(ws[i].used?'✓':ws[i][1],285,12);c.restore()}
  c.restore();c.beginPath();c.arc(320,320,34,0,7);c.fillStyle='#fff';c.fill()}
 draw();
 $('#spin').onclick=function(){
  if(spinning)return;var avail=ws.map(function(w,i){return w.used?-1:i}).filter(function(i){return i>=0});if(!avail.length)return;
  var k=avail[Math.floor(Math.random()*avail.length)],seg=2*Math.PI/n;
  var target=-Math.PI/2-(k*seg+seg/2),base=ang%(2*Math.PI),delta=((target-base)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)+6*Math.PI,start=ang,t0=performance.now(),dur=2600;
  spinning=true;$('#wq').innerHTML='';$('#spin').style.display='none';
  (function f(now){var p=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-p,3);ang=start+delta*e;draw();
   if(p<1)requestAnimationFrame(f);else{spinning=false;
    ask($('#wq'),ws[k],function(first){if(first)setScore(score+1);ws[k].used=1;done++;info('🎡',done,n);draw();$('#wq').innerHTML='';
     if(done>=n)win();else $('#spin').style.display='block'})}})(t0);
 };
}
// BOXES
function boxes(){
 var ws=round(6),done=0;info('📦',0,6);
 stage.innerHTML='<div class="gboxes" id="bx">'+ws.map(function(w,i){return '<button class="gbox" data-i="'+i+'">🎁<small>'+(i+1)+'</small></button>'}).join('')+'</div><div id="bq" style="margin-top:12px"></div>';
 $('#bx').querySelectorAll('.gbox').forEach(function(b){b.onclick=function(){
  if(b.classList.contains('done')||$('#bq').innerHTML)return;var w=ws[b.dataset.i];
  ask($('#bq'),w,function(first){if(first)setScore(score+1);b.classList.add('done');b.innerHTML=(w[2]?imgOf(w):'✅')+'<small>'+esc(w[0])+'</small>';b.querySelector('small').style.direction='ltr';done++;info('📦',done,6);$('#bq').innerHTML='';if(done>=6)win()})}});
}
// MATCH: picture card <-> English word card (all face up)
function match(){
 var pool=words().filter(function(w){return w[2]}),usePic=pool.length>=3;if(!usePic)pool=words();
 var ws=sh(pool).slice(0,6),total=ws.length,found=0,selP=null,selW=null,lock=false;
 info('🃏',0,total);
 var P=sh(ws.map(function(w,i){return {i:i,w:w}})),W=sh(ws.map(function(w,i){return {i:i,w:w}}));
 stage.innerHTML='<div class="gins">🖼️ ↔ 🔤</div><div class="gins2">وصّل الصورة بالكلمة</div><div class="gmatch2"><div class="mcol" id="mp">'+P.map(function(c,k){return '<button class="gcard pic" data-k="'+k+'" aria-label="صورة">'+(usePic?imgOf(c.w):esc(c.w[1]))+'</button>'}).join('')+'</div><div class="mcol" id="mw">'+W.map(function(c,k){return '<button class="gcard wrd" data-k="'+k+'"><span class="en" dir="ltr">🔊 '+esc(c.w[0])+'</span>'+(c.w[4]?'<span class="gipa" dir="ltr">/'+esc(c.w[4])+'/</span>':'')+'</button>'}).join('')+'</div></div>';
 function check(){if(!selP||!selW)return;var a=selP,b=selW;selP=selW=null;
  if(a.c.i===b.c.i){a.b.classList.remove('sel');b.b.classList.remove('sel');a.b.classList.add('ok');b.b.classList.add('ok');a.b.disabled=b.b.disabled=true;good();found++;setScore(score+1);info('🃏',found,total);if(found>=total)timers.push(setTimeout(function(){win()},900))}
  else{bad();lock=true;a.b.classList.add('no');b.b.classList.add('no');timers.push(setTimeout(function(){[a.b,b.b].forEach(function(x){x.classList.remove('no','sel')});lock=false},700))}}
 $('#mp').querySelectorAll('.gcard').forEach(function(b){b.onclick=function(){if(lock)return;if(selP)selP.b.classList.remove('sel');selP={b:b,c:P[b.dataset.k]};b.classList.add('sel');check()}});
 $('#mw').querySelectorAll('.gcard').forEach(function(b){b.onclick=function(){if(lock)return;var c=W[b.dataset.k];say(c.w);if(selW)selW.b.classList.remove('sel');selW={b:b,c:c};b.classList.add('sel');check()}});
}
// BALLOONS
function balloons(){
 var ws=round(8),idx=0;
 function next(){
  clear();var w=ws[idx],first=true;info('🎈',idx+1,ws.length);$('#bl').innerHTML=qhtml(w,'🎈 فرقع الصح')+'<div class="gfb" id="gfb"></div>';wire($('#bl'),w,false);
  var sky=$('#sky'),o=opts(w,4);sky.innerHTML='';
  o.forEach(function(x,i){var b=document.createElement('button');b.className='gbal';b.textContent=x[0];b.style.background=COLS[(i*2+idx)%COLS.length];b.style.left=(4+i*24)+'%';b._sp=0.55+i*0.07;b._ph=i*0.27;
   b.onclick=function(){if(b.classList.contains('pop'))return;
    if(x[0]===w[0]){b.classList.add('pop');good();sky.querySelectorAll('.gbal').forEach(function(z){z.disabled=true});
     var fb=$('#bl').querySelector('#gfb');fb.innerHTML='<div class="gok">✅ '+esc(w[0])+'</div>'+ipaOf(w)+'<button class="gbtn" type="button" id="gnext">كمّل ▶</button>';
     if(first)setScore(score+1);setTimeout(function(){say(w)},350);var done=false,go=function(){if(done)return;done=true;idx++;if(idx>=ws.length)win();else next()};$('#gnext').onclick=go;timers.push(setTimeout(go,2600))}
    else{first=false;b.classList.add('no');b.disabled=true;bad()}};sky.appendChild(b)});
  var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(!RM){var t0=performance.now(),alive=true;
   (function f(now){if(!alive||!sky.isConnected)return;var H=sky.clientHeight+130;sky.querySelectorAll('.gbal').forEach(function(b){var p=(((now-t0)/1000*b._sp/5)+b._ph)%1;b.style.transform='translateY('+(-p*H)+'px)'});requestAnimationFrame(f)})(t0);
   cancelFns.push(function(){alive=false})}
 }
 stage.innerHTML='<div id="bl"></div><div class="gsky" id="sky"></div>';next();
}
var G={wheel:wheel,boxes:boxes,match:match,balloons:balloons};
function title(){var t=T[sel.value]||'';$('#gtitle').textContent=t.replace(/[\u2066\u2069]/g,'')}
function start(){clear();if(audio)audio.pause();setScore(0);title();info(({wheel:'🎡',boxes:'📦',match:'🃏',balloons:'🎈'})[game],0,0);G[game]()}
Object.keys(D).forEach(function(id){var o=document.createElement('option');o.value=id;o.textContent=(T[id]||id);sel.appendChild(o)});
var saved=localStorage.getItem('efbz_game_lesson');sel.value=D[saved]?saved:Object.keys(D)[0];
sel.onchange=function(){localStorage.setItem('efbz_game_lesson',sel.value);start()};
document.querySelectorAll('.gtabs button').forEach(function(b){b.onclick=function(){game=b.dataset.g;document.querySelectorAll('.gtabs button').forEach(function(x){x.classList.toggle('on',x===b)});start()}});
var h=(location.hash||'').replace('#','');if(G[h]){game=h;document.querySelectorAll('.gtabs button').forEach(function(x){x.classList.toggle('on',x.dataset.g===h)})}
start();
})();
