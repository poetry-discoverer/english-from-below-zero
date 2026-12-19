/* Zayed interactive build - units 1-2 prototype. No publish. */
'use strict';
const $=s=>document.querySelector(s);
const app=$('#app');
const SHOT=new URLSearchParams(location.search).get('shot');
if(SHOT&&!new URLSearchParams(location.search).get('live'))document.body.classList.add('shot');

/* ---------- state (shared with the main site: efbz_state) ---------- */
const LSKEY='efbz_state';
function dayKey(d){const x=d||new Date();return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate()}
function loadMain(){let st={};try{st=JSON.parse(localStorage.getItem(LSKEY))||{}}catch(e){}
 /* one-time merge from the old interactive-only keys */
 try{const ox=+(localStorage.getItem('zy-xp')||0),od=JSON.parse(localStorage.getItem('zy-done')||'[]'),os=+(localStorage.getItem('zy-streak')||0);
  if(ox||od.length||os){st.xp=Math.max(st.xp||0,ox);st.done=st.done||{};od.forEach(i=>st.done[i]=st.done[i]||1);const k=st.streak||(st.streak={n:0,last:'',best:0});k.n=Math.max(k.n||0,os);k.best=Math.max(k.best||0,k.n);
   localStorage.removeItem('zy-xp');localStorage.removeItem('zy-streak');localStorage.removeItem('zy-done');
   try{localStorage.setItem(LSKEY,JSON.stringify(st))}catch(e){}}}catch(e){}
 return st}
const MST=loadMain();
const S={
 xp:SHOT?230:(MST.xp||0),
 streak:SHOT?4:((MST.streak&&MST.streak.n)||0),
 rate:+(localStorage.getItem('zy-rate')||0.8),
 done:new Set(SHOT?['c1-u1-l1','c1-u1-l2','c1-u1-l3']:Object.keys(MST.done||{})),
 paid:SHOT?{}:Object.assign({},MST.paid||{}),
};
function save(){if(SHOT)return;try{const st=JSON.parse(localStorage.getItem(LSKEY))||{};st.xp=S.xp;st.done=st.done||{};S.done.forEach(i=>st.done[i]=st.done[i]||1);st.paid=S.paid||{};
 const k=st.streak||(st.streak={n:0,last:'',best:0}),t=dayKey(),y=dayKey(new Date(Date.now()-864e5));
 if(k.last!==t){k.n=(k.last===y)?(k.n||0)+1:1;k.last=t}k.best=Math.max(k.best||0,k.n);st.streak=k;S.streak=k.n;
 localStorage.setItem(LSKEY,JSON.stringify(st))}catch(e){}}

/* ---------- audio ---------- */
let AC=null;
function sfx(kind){ /* placeholder feedback sound until Achird feedback clips arrive */
 try{
  AC=AC||new (window.AudioContext||window.webkitAudioContext)();
  const o=AC.createOscillator(),g=AC.createGain();o.connect(g);g.connect(AC.destination);
  const t=AC.currentTime;
  if(kind==='ok'){o.frequency.setValueAtTime(660,t);o.frequency.setValueAtTime(880,t+.09);g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.32);o.start(t);o.stop(t+.34);}
  else{o.type='triangle';o.frequency.setValueAtTime(220,t);o.frequency.setValueAtTime(180,t+.14);g.gain.setValueAtTime(.14,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.start(t);o.stop(t+.32);}
 }catch(e){}
}
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('show'),1600)}
let CUR=null;const ATM=new Set();
function stopAudio(){ATM.forEach(t=>clearTimeout(t));ATM.clear();if(CUR){try{CUR.pause();CUR.currentTime=0}catch(e){}CUR=null}document.querySelectorAll('.playing').forEach(e=>e.classList.remove('playing'))}
function aTimer(fn,ms){const t=setTimeout(()=>{ATM.delete(t);fn()},ms);ATM.add(t);return t}
window.stopAudio=stopAudio;window.aTimer=aTimer;
function playClip(id,quiet){
 if(!id)return;
 stopAudio();
 const a=new Audio('../audio/'+id+'.mp3');a.playbackRate=S.rate;CUR=a;
 const els=[...document.querySelectorAll('[data-clip="'+id+'"],[data-pclip="'+id+'"]')];
 const off=()=>{els.forEach(e=>e.classList.remove('playing'));if(CUR===a)CUR=null};
 els.forEach(e=>e.classList.add('playing'));
 a.addEventListener('ended',off);a.addEventListener('error',off);a.addEventListener('pause',off);
 a.play().catch(()=>{off();if(!quiet)toast('مقطع الصوت بيتركب في النسخة النهائية')});
}
window.playClip=playClip;
function esc(s){return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;')}

/* ---------- shared chrome ---------- */
function topbar(unit){
 return `<div class="topbar">
  <div class="chip xp">★ <span class="n" id="xpN">${S.xp}</span></div>
  <div class="unit">${esc(unit||'إنجليزي من تحت الصفر')}</div>
  <div class="chip streak">☀ ${S.streak} ${S.streak>2?'أيام':'يوم'}</div>
  <a class="chip" href="../index.html" style="text-decoration:none;color:inherit" aria-label="الموقع الرئيسي">🏠</a>
 </div>`;
}
function addXP(n){
 S.xp+=n;save();
 const el=$('#xpN');if(el){el.textContent=S.xp;el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');}
}
function confetti(){
 const c=$('#confetti');c.innerHTML='';
 const cols=['#FF7A1A','#58CC02','#1CB0F6','#FFC800','#A560FF','#FF4B4B'];
 for(let i=0;i<36;i++){
  const p=document.createElement('i');
  p.style.left=Math.random()*100+'%';
  p.style.background=cols[i%cols.length];
  p.style.animationDuration=(1.6+Math.random()*1.6)+'s';
  p.style.animationDelay=(Math.random()*.5)+'s';
  if(SHOT){p.style.top=(Math.random()*60)+'%';p.style.animation='none';}
  c.appendChild(p);
 }
 if(!SHOT)setTimeout(()=>c.innerHTML='',3600);
}
function guide(text,clipId,pose){
 if(clipId)G._gclip=clipId;
 return `<div class="guide">
  <img src="img/mascot-${pose||'wave'}-t.png" alt="">
  <div class="bubble" ${clipId?`data-a="play" data-clip="${clipId}"`:''}>${esc(text)}
   ${clipId?`<button class="say" data-a="play" data-clip="${clipId}">🔊 اسمع المعلّم</button>`:''}
  </div></div>`;
}
function guideId(id,pose){return guide(window.GUIDES[id]||'',id,pose)}
function prog(steps,idx){
 return `<div class="prog">`+steps.map((s,i)=>`<i class="${i<idx?'on':''}"></i>`).join('')+`</div>`;
}
function hearBtn(clip,label,big){
 return `<button class="hear ${big?'big':''}" data-a="play" data-clip="${clip}">🔊 ${esc(label||'دوس واسمع')}</button>
 <div class="speed">${[0.8,1,1.5].map(r=>`<button data-a="speed" data-r="${r}" class="${S.rate===r?'on':''}">${r}x</button>`).join('')}</div>`;
}

/* ---------- map ---------- */
const UNITS=[
 {id:'u1',title:'الوحدة 1: الحروف',sub:'اسم الحرف وصوته',lessons:window.LESSONS.filter(l=>l.id.startsWith('c1-u1-')),exam:'c1-u1-exam'},
 {id:'u2',title:'الوحدة 2: الأصوات القصيرة',sub:'a و e و i و o و u في وسط الكلمة',lessons:window.LESSONS.filter(l=>l.id.startsWith('c1-u2-')),exam:'c1-u2-exam'},
];
function firstNotDone(){
 for(const u of UNITS){for(const l of u.lessons){if(!S.done.has(l.id))return l.id}}
 return null;
}
function renderMap(){
 const cur=firstNotDone();
 let h=topbar('خريطة التعلّم')+`
 <button class="gx-banner" data-g="hub"><img src="img/mascot-win-t.png"><div><b>الألعاب</b><span>العب وراجع اللي اتعلمته</span></div><i>⬅</i></button>
 <div class="map-head">
  <h1>إنجليزي من تحت الصفر</h1>
  <p>خطوة خطوة، من غير ما تحس بأي صعوبة</p>
 </div>`;
 UNITS.forEach((u,ui)=>{
  h+=`<div class="unit-banner"><h2>${esc(u.title)}</h2><p>${esc(u.sub)}</p></div><div class="path">`;
  const offs=[0,-70,70,-70,0,70];
  u.lessons.forEach((l,i)=>{
   const st=S.done.has(l.id)?'done':(l.id===cur?'current':'');
   const off=offs[i%offs.length];
   const label=l.title_ar.split('،')[0].split(':')[0];
   h+=`<div class="node-row"><div class="node ${st}" style="transform:translateX(${off}px)">
    ${l.id===cur?'<img class="mascot-float" src="img/mascot-wave-t.png">':''}
    <button class="circle" data-a="open" data-id="${l.id}" data-kind="lesson">${st==='done'?'✓':(i+1)}</button>
    <div class="nm">${esc(label)}</div>
   </div></div>`;
  });
  const exDone=S.done.has(u.exam);
  const exCur=!exDone&&u.lessons.every(l=>S.done.has(l.id));
  h+=`<div class="node-row"><div class="node ${exDone?'done':'current'}">
   <button class="circle" data-a="open" data-id="${u.exam}" data-kind="exam">★</button>
   <div class="nm">امتحان الوحدة</div></div></div>`;
  h+=`</div>`;
 });
 app.innerHTML=h;
}
function openSheet(id,kind){
 const item=kind==='lesson'?window.LESSONS.find(l=>l.id===id):window.EXAMS.find(e=>e.id===id);
 const done=S.done.has(id);
 const back=document.createElement('div');back.className='sheet-back';back.dataset.a='close-sheet';
 const sh=document.createElement('div');sh.className='sheet';
 sh.innerHTML=`<h3>${esc(item.title_ar)}</h3>
  <p>${kind==='exam'?`امتحان: لازم ${item.pass_count||''} إجابات صح من ${item.quiz.length} عشان تعدي`:`الدرس ${esc(item.title_en)}`}</p>
  <button class="btn brand" data-a="start" data-id="${id}" data-kind="${kind}">${done?'راجع تاني':'يلا نبدأ'} ★</button>`;
 document.body.append(back,sh);
}
function closeSheet(){document.querySelectorAll('.sheet,.sheet-back').forEach(e=>e.remove())}

/* ---------- lesson engine ---------- */
let G=null; // run state
function wordsOf(L){return L.cards.filter(c=>c.type==='word')}
function buildSteps(L){
 const steps=[];const games=[];
 const ws=wordsOf(L);
 const lp=L.quiz.find(q=>q.type==='listen-pick'&&q.options.length>=3);
 const picc=ws.filter(w=>w.img);
 if(lp)games.push({t:'lp',q:lp,gid:'g-lp',guide:'اسمع الكلمة كويس، وبعدين اختار الإجابة الصح. خد وقتك، أنا مستنيك.'});
 if(picc.length>=3)games.push({t:'pic',w:picc[0],opts:picc.slice(0,3),gid:'g-pic',guide:'اسمع الكلمة واختار صورتها. لو مش متأكد، دوس على السماعة تاني.'});
 if(ws.length>=4)games.push({t:'match',pairs:ws.slice(0,4),gid:'g-match',guide:'وصّل كل كلمة إنجليزي بمعناها بالعربي. دوس على الكلمة تسمعها.'});
 const short=ws.filter(w=>w.en.length<=5&&/^[a-z]+$/.test(w.en)).sort((a,b)=>a.en.length-b.en.length)[0];
 if(short)games.push({t:'arr',w:short,gid:'g-arr',guide:'اسمع الكلمة وركّب حروفها واحد واحد. مفيش استعجال.'});
 if(ws.length>=2)games.push({t:'tf',w:ws[1%ws.length],right:true,gid:'g-tf',guide:'صح ولا غلط؟ بص على الكلمة ومعناها وجاوب.'});
 L.cards.forEach((c,i)=>{
  steps.push({t:'teach',c});
  if((i+1)%2===0&&games.length)steps.push(games.shift());
 });
 games.slice(0,2).forEach(g=>steps.push(g));
 L.quiz.forEach(q=>steps.push({t:q.type==='listen-pick'?'lp':'mc',q,quiz:true,gid:'g-mc',guide:'سؤال عليك. اسمع أو اقرا، وبعدين جاوب. أنا معاك.'}));
 steps.push({t:'win',L});
 // rest break every 6 steps so the lesson never overwhelms
 const out=[];steps.forEach((s,i)=>{if(i>0&&i%6===0&&s.t!=='win')out.push({t:'break'});out.push(s)});
 return out;
}
function startRun(id,kind){
 const item=kind==='lesson'?window.LESSONS.find(l=>l.id===id):window.EXAMS.find(e=>e.id===id);
 let steps;
 if(kind==='exam'){
  steps=item.quiz.map(q=>({t:q.type==='listen-pick'?'lp':'mc',q,exam:true}));
  steps.push({t:'examend',E:item});
 }else steps=buildSteps(item);
 G={id,kind,item,steps,idx:0,score:0,answered:0,tries:0,xp0:S.xp};
 location.hash='#/'+kind+'/'+id;
 renderStep();
}
function curGuide(L,c){
 if(G.idx===0)return guideId('g-greet','wave');
 if(c.clip_lang==='ar'){G._gclip=c.clip;return ''} // the card itself is the teacher talking
 if(c.type==='letter-name')return guideId('g-letter','think');
 if(c.type==='sound')return guideId('g-sound','think');
 if(c.type==='word')return guideId('g-word','wave');
 return guideId('g-listen','think');
}
function vcApp(){
 if(!window.VoiceCompare||!G||!G.steps)return;
 const st=G.steps[G.idx];const c=st&&st.t==='teach'&&st.c;
 if(!c||!c.clip||!(c.type==='word'||c.clip_lang==='en'))return;
 if(!/^[A-Za-z][A-Za-z ,.'!?-]*$/.test(c.en||'')||(c.en||'').trim().split(/\s+/).length>4)return;
 const card=app.querySelector('.card');if(!card)return;
 const holder=document.createElement('div');card.after(holder);
 window.VoiceCompare.mount(holder,{original:()=>'audio/'+c.clip+'.mp3',rate:S.rate,stopOthers:stopAudio,
  onSkip:()=>{const b=app.querySelector('[data-a="next"]');if(b)b.click()}});
}
function renderStep(){ renderStep0.apply(this,arguments); try{vcApp()}catch(e){} }
function renderStep0(){
 stopAudio();
 const st=G.steps[G.idx];
 const L=G.item;
 let h=topbar(L.title_ar)+`<div class="stage">`+prog(G.steps,G.idx);
 if(st.t==='teach'){
  const c=st.c;
  if(G.idx===0)h+=guideId('g-greet','wave');
  if(c.clip_lang==='ar'){
   h+=guide(c.ar,c.clip,'wave');
   h+=hearBtn(c.clip,'اسمع المعلّم',true);
  }else{
   h+=curGuide(L,c);
   if(c.type==='letter-name'){
    h+=`<div class="card"><span class="tag">اسم الحرف</span><div class="big-letter">${esc(c.letter[0])}<small>${esc(c.letter[1]||'')}</small></div>
     <div class="ar">${esc(c.ar)}</div>`+hearBtn(c.clip,'اسمع اسم الحرف')+`</div>`;
   }else if(c.type==='sound'){
    h+=`<div class="card"><span class="tag">صوت الحرف</span><div class="big-letter">${esc(c.letter[0])}<small>${esc(c.letter[1]||'')}</small></div>
     <div class="pair-chips"><div class="pchip a">الاسم</div><div class="pchip b">الصوت</div></div>
     <div class="ar"><span class="mouth" data-pclip="${c.clip}"><i></i><i></i></span> ${esc(c.ar)}</div>`+hearBtn(c.clip,'اسمع الصوت')+`</div>`;
   }else if(c.type==='word'){
    h+=`<div class="card wordcard" data-pclip="${c.clip}">${c.img?`<img class="word" src="${c.img}">`:''}
     <div class="word-en">${esc(c.en)}</div><div class="word-ar">${esc(c.ar)}</div>`
     +hearBtn(c.clip,'اسمع الكلمة')+`</div>`;
   }else{
    h+=`<div class="card">${c.en?`<div class="en" style="font-size:20px;color:#3B2E23;font-weight:700">${esc(c.en)}</div>`:''}
     <div class="ar">${esc(c.ar||'')}</div>`+hearBtn(c.clip,'اسمع')+`</div>`;
   }
   h+=`<div class="bubble" data-a="play" data-clip="g-repeat" style="border-style:dashed;text-align:center;color:#9A6A2A;background:#FFF9F0">${esc(window.GUIDES['g-repeat'])} <span class="say">🔊</span></div>`;
  }
  h+=`<button class="btn green" data-a="next">كمل ⬅</button>`;
 }
 else if(st.t==='lp'||st.t==='mc'){
  const q=st.q;
  h+=guideId(st.gid||(st.exam?'g-exam':'g-mc'),null,'think');
  h+=`<div class="card"><div class="ar" style="font-weight:800">${esc(q.q_ar)}</div>
   ${q.q_en?`<div class="en">${esc(q.q_en)}</div>`:''}`
   +(q.clip?hearBtn(q.clip,'اسمع السؤال'):hearBtn(q.id+'-ask','اسمع السؤال'))+`</div><div class="opts">`+
   q.options.map((o,i)=>{const oc=window.WORDCLIPS[(o.en||'').toLowerCase()];
    return `<button class="opt" data-a="pick" data-i="${i}">
     ${o.img?`<img src="${o.img}">`:''}<div><div class="w">${esc(o.en)}</div><div class="g">${esc(o.ar)}</div></div>
     ${oc?`<span class="say" data-a="oplay" data-clip="${oc}" style="margin-right:auto">🔊</span>`:''}</button>`}).join('')+`</div>`;
 }
 else if(st.t==='pic'){
  h+=st.gid?guideId(st.gid,'think'):guide(st.guide,null,'think');
  h+=`<div class="card"><div class="ar" style="font-weight:800">اسمع واختار الصورة الصح</div>`+hearBtn(st.w.clip,'اسمع الكلمة',true)+`</div>
  <div class="pics">`+st.opts.map((o,i)=>`<button class="pic" data-a="pic" data-i="${i}">
   <img src="${o.img}"><div class="w">${esc(o.en)}</div></button>`).join('')+`</div>`;
 }
 else if(st.t==='match'){
  const picMode=st.pairs.every(p=>p.img);
  h+=guideId(picMode?'g-match-pic':'g-match','think');
  const shuf=st.pairs.map((p,i)=>({p,i})).sort((a,b)=>((a.i*7+3)%st.pairs.length)-((b.i*7+3)%st.pairs.length));
  if(picMode){
   h+=`<div class="match-cols"><div class="mcol">`+
    st.pairs.map((p,i)=>`<button class="mcard en" data-a="men" data-i="${i}"><img src="${p.img}" style="width:44px;height:44px"></button>`).join('')+
    `</div><div class="mcol">`+
    shuf.map(({p,i})=>`<button class="mcard en" data-a="mar" data-i="${i}">${esc(p.en)}</button>`).join('')+
    `</div></div><div id="mstate" data-left="${st.pairs.length}"></div>`;
  }else{
   h+=`<div class="match-cols"><div class="mcol">`+
    st.pairs.map((p,i)=>`<button class="mcard en" data-a="men" data-i="${i}">${esc(p.en)} 🔊</button>`).join('')+
    `</div><div class="mcol">`+
    shuf.map(({p,i})=>`<button class="mcard" data-a="mar" data-i="${i}">${esc(p.ar)}</button>`).join('')+
    `</div></div><div id="mstate" data-left="${st.pairs.length}"></div>`;
  }
 }
 else if(st.t==='arr'){
  h+=st.gid?guideId(st.gid,'think'):guide(st.guide,null,'think');
  const word=st.w.en;
  const tiles=word.split('').map((ch,i)=>({ch,i})).sort((a,b)=>((a.i*5+1)%(word.length+1))-((b.i*5+1)%(word.length+1)));
  h+=`<div class="card"><div class="ar" style="font-weight:800">ركّب الكلمة: اسمع ودوس على الحروف بالترتيب</div>`
   +hearBtn(st.w.clip,'اسمع الكلمة',true)+`</div>
   <div class="slots" id="slots">`+word.split('').map(()=>`<button class="slot" data-a="slot"></button>`).join('')+`</div>
   <div class="tiles">`+tiles.map(t=>`<button class="tile" data-a="tile" data-ch="${t.ch}" data-i="${t.i}">${t.ch}</button>`).join('')+`</div>
   <div id="arrstate" data-word="${esc(word)}"></div>`;
 }
 else if(st.t==='tf'){
  h+=st.gid?guideId(st.gid,'think'):guide(st.guide,null,'think');
  h+=`<div class="card">${st.w.img?`<img class="word" src="${st.w.img}">`:''}
   <div class="word-en">${esc(st.w.en)}</div><div class="word-ar">معناها: ${esc(st.w.ar)}</div>`
   +hearBtn(st.w.clip,'اسمع الكلمة')+`</div>
   <div class="tf-btns"><button class="tf yes" data-a="tf" data-v="1">صح ✓</button><button class="tf no" data-a="tf" data-v="0">غلط ✗</button></div>`;
 }
 else if(st.t==='break'){
  h+=`<div class="win"><img class="mascot" src="img/mascot-think-t.png">
   <h2>شوية راحة</h2>
   <p style="color:#9A7B5F;font-size:17px;line-height:1.7">انت ماشي كويس اوي. خد نفس،<br>ودوس كمل لما تكون جاهز. <button class="say" data-a="play" data-clip="g-break">🔊</button></p>
   <button class="btn green" data-a="next">كمل ⬅</button></div>`;
  G._gclip='g-break';
 }
 else if(st.t==='win'){
  const total=G.answered,sc=G.score;
  const stars=sc>=total?3:sc>=Math.ceil(total*.7)?2:1;
  h+=`<div class="win"><img class="mascot" src="img/mascot-win-t.png">
   <h2>خلصت الدرس!</h2>
   <div class="stars">${[1,2,3].map(i=>`<span class="${i<=stars?'on':'off'}">★</span>`).join('')}</div>
   <p style="color:#9A7B5F">جاوبت ${sc} من ${total} صح</p>
   <div class="xp-box"><div class="xp-pill">+${S.xp-G.xp0} XP ★</div>${S.xp-G.xp0?'':'<div style="font-size:13px;color:#8a6a52;margin-top:6px">الأسئلة دي اتحسبت قبل كده، مفيش نقاط جديدة</div>'}</div>
   <button class="btn green" data-a="finish">كمل للخريطة ⬅</button>
   ${window.Games&&G.kind==='lesson'?window.Games.reward(G.id):''}
   <button class="btn ghost" data-a="replay">راجع الدرس تاني</button></div>`;
  confetti();sfx('ok');G._gclip='fx-win';
 }
 else if(st.t==='examend'){
  const E=st.E,pass=E.pass_count||Math.ceil(E.quiz.length*.7);
  const ok=G.score>=pass;
  h+=`<div class="win"><img class="mascot" src="img/mascot-${ok?'win':'think'}-t.png">
   ${ok?'<div class="medal">★</div>':'<div class="medal" style="background:radial-gradient(circle at 35% 30%,#CFE9FF,#1CB0F6);border-color:#1089C4;box-shadow:0 6px 0 #0B6FA0;text-shadow:none">↻</div>'}
   <h2>${ok?'عديت الامتحان!':'قريب منها!'}</h2>
   <div class="score-line">`+G.marks.map(m=>`<i class="${m?'ok':'bad'}"></i>`).join('')+`</div>
   <p style="color:#9A7B5F">${G.score} من ${E.quiz.length} صح — المطلوب ${pass}</p>
   ${ok?'<div class="xp-box"><div class="xp-pill">+30 XP ★</div></div>':''}
   <button class="btn ${ok?'green':'brand'}" data-a="finish">${ok?'كمل للخريطة ⬅':'ارجع للخريطة وراجع'}</button>
   ${ok?'':'<button class="btn ghost" data-a="replay">حاول تاني</button>'}</div>`;
  if(ok){confetti();sfx('ok');}
  G._gclip=ok?'fx-exam-pass':'fx-exam-fail';
 }
 app.innerHTML=h+`</div>`;
 window.scrollTo(0,0);
 if(G._gclip&&!SHOT){const c=G._gclip;G._gclip=null;aTimer(()=>playClip(c,true),350);}
}
function banner(ok,txt,nextLabel){
 const b=document.createElement('div');
 b.className='banner '+(ok?'ok':'no');
 b.innerHTML=`<div class="row"><img src="img/mascot-${ok?'win':'think'}-t.png">
  <div><div class="t">${ok?'برافو! صح':'لأ، مش دي'}</div><div class="x">${esc(txt)}</div></div></div>
  <button class="btn ${ok?'green':'brand'}" data-a="${ok?'next':'retry'}">${ok?(nextLabel||'كمل ⬅'):'اسمع تاني وحاول من جديد'}</button>`;
 document.body.appendChild(b);
 if(ok){sfx('ok');confetti();}else sfx('no');
}
function clearBanner(){document.querySelectorAll('.banner').forEach(e=>e.remove())}

/* answer handling */
function answered(ok,explain,forceNext){
 clearBanner();
 if(ok){G.score++;}
 G.answered++;G.marks=G.marks||[];G.marks.push(ok);
 if(ok){ const hk=G.id+':'+G.idx; if(!S.paid[hk]){ S.paid[hk]=1; addXP(G.tries?5:10); } }
 banner(ok,explain||'',G.idx===G.steps.length-2?'شوف نتيجتك ★':undefined);
 if(!SHOT){const fc=ok?'fx-ok'+(1+(G.answered%3)):'fx-no'+(1+(G.answered%2));aTimer(()=>playClip(fc,true),250);}
 if(!ok&&forceNext){/* exams always advance after showing correct */}
}
function lockOpts(correctI,pickedI){
 document.querySelectorAll('.opt,.pic').forEach((el,i)=>{
  if(i===correctI)el.classList.add('right');
  else if(i===pickedI)el.classList.add('wrong');
  else el.classList.add('dim');
  el.style.pointerEvents='none';
 });
}

/* ---------- router ---------- */
function route(){
 stopAudio();
 closeSheet();clearBanner();
 const h=location.hash;
 const m=h.match(/^#\/(lesson|exam)\/(.+)$/);
 if(m){if(!G||G.id!==m[2])startRun(m[2],m[1]);else renderStep();}
 else if(/^#\/games?(\/|$)/.test(h))Games.render();
 else renderMap();
}
window.addEventListener('hashchange',route);

/* ---------- clicks ---------- */
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]');
 if(!el)return;
 const a=el.dataset.a;
 if(a==='play'){playClip(el.dataset.clip);return}
 if(a==='oplay'){e.stopPropagation();playClip(el.dataset.clip);return}
 if(a==='speed'){S.rate=+el.dataset.r;localStorage.setItem('zy-rate',S.rate);
  el.parentElement.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===el));return}
 if(a==='open'){openSheet(el.dataset.id,el.dataset.kind);return}
 if(a==='locked'){toast('خلّص اللي قبله الأول، أو جرّب كلماته في الألعاب 🎮');return}
 if(a==='close-sheet'){closeSheet();return}
 if(a==='start'){closeSheet();startRun(el.dataset.id,el.dataset.kind);return}
 if(a==='next'){G.idx++;G.tries=0;clearBanner();renderStep();return}
 if(a==='retry'){clearBanner();G.tries++;const st=G.steps[G.idx];
  const clip=st.q&&st.q.clip||st.w&&st.w.clip;if(clip)playClip(clip);
  document.querySelectorAll('.opt,.pic').forEach(o=>{o.classList.remove('wrong','dim','right');o.style.pointerEvents='';});
  return}
 if(a==='replay'){startRun(G.id,G.kind);return}
 if(a==='finish'){S.done.add(G.id);save();G=null;location.hash='#/map';renderMap();return}
 if(a==='pick'){
  const st=G.steps[G.idx],q=st.q,i=+el.dataset.i;
  const ci=q.options.findIndex(o=>o.correct);
  lockOpts(ci,i);
  answered(i===ci,q.explain_ar);
  return}
 if(a==='pic'){
  const st=G.steps[G.idx],i=+el.dataset.i;
  const ci=st.opts.findIndex(o=>o===st.w);
  lockOpts(ci,i);
  answered(i===ci,i===ci?`${st.w.en} = ${st.w.ar}`:`الصح: ${st.w.en} = ${st.w.ar}`);
  return}
 if(a==='tf'){
  const st=G.steps[G.idx];const v=el.dataset.v==='1';
  answered(v===st.right,v===st.right?`${st.w.en} يعني ${st.w.ar}`:`${st.w.en} يعني ${st.w.ar}`);
  return}
 if(a==='men'){
  playClip(G.steps[G.idx].pairs[+el.dataset.i].clip);
  document.querySelectorAll('.mcard.en').forEach(x=>x.classList.remove('sel'));
  el.classList.add('sel');el.dataset.sel='1';return}
 if(a==='mar'){
  const sel=document.querySelector('.mcard.en.sel');
  if(!sel){toast('اختار الأول');return}
  const st=G.steps[G.idx];
  if(sel.dataset.i===el.dataset.i){
   sel.classList.remove('sel');sel.classList.add('lock');el.classList.add('lock');sfx('ok');
   const ms=$('#mstate');const left=+ms.dataset.left-1;ms.dataset.left=left;
   if(left===0){answered(true,'كل الأزواج صح!');}
  }else{
   el.classList.add('err');sfx('no');setTimeout(()=>el.classList.remove('err'),450);
   sel.classList.remove('sel');
  }
  return}
 if(a==='tile'){
  const slots=document.querySelectorAll('#slots .slot');
  const free=[...slots].find(s=>!s.classList.contains('full'));
  if(!free)return;
  free.textContent=el.dataset.ch;free.classList.add('full');free.dataset.tile=el.dataset.i;
  el.classList.add('used');
  const word=$('#arrstate').dataset.word;
  const filled=[...slots].map(s=>s.textContent).join('');
  if(filled.length===word.length){
   if(filled===word){
    const st=G.steps[G.idx];
    answered(true,`${word} = ${st.w.ar}`);
    playClip(st.w.clip);
   }else{
    sfx('no');
    slots.forEach(s=>s.classList.add('full'));
    document.querySelector('#slots').style.animation='shake .4s';
    setTimeout(()=>{
     slots.forEach(s=>{s.textContent='';s.classList.remove('full');delete s.dataset.tile});
     document.querySelectorAll('.tile').forEach(t=>t.classList.remove('used'));
     document.querySelector('#slots').style.animation='';
     toast('مش صح، جرب تاني. اسمع الكلمة من الأول');
    },550);
   }
  }
  return}
 if(a==='slot'){
  if(!el.classList.contains('full'))return;
  const t=document.querySelector(`.tile[data-i="${el.dataset.tile}"]`);
  if(t)t.classList.remove('used');
  el.textContent='';el.classList.remove('full');delete el.dataset.tile;
  return}
});

/* ---------- screenshot states ---------- */
function renderShot(){
 S.done=new Set(['c1-u1-l1','c1-u1-l2','c1-u1-l3']);
 if(SHOT==='map'){renderMap();return}
 if(SHOT==='games'){Games.hub();return}
 if(SHOT&&SHOT.startsWith('g-')){Games.play(SHOT.slice(2),null);return}
 if(SHOT==='reward'){G={id:'c1-u1-l2',kind:'lesson',item:window.LESSONS[1],steps:[{t:'win',L:window.LESSONS[1]}],idx:0,score:3,answered:4,xp0:S.xp-40};renderStep();return}
 if(SHOT==='lesson'){
  const L=window.LESSONS.find(l=>l.id==='c1-u1-l1');
  G={id:L.id,kind:'lesson',item:L,steps:buildSteps(L),idx:3,score:2,answered:2,xp0:S.xp};
  renderStep();return}
 if(SHOT==='picpick'){
  const L=window.LESSONS.find(l=>l.id==='c1-u1-l2');
  G={id:L.id,kind:'lesson',item:L,steps:buildSteps(L),idx:0,score:0,answered:0,xp0:S.xp};
  const ws=wordsOf(L).filter(w=>w.img);
  G.steps=[{t:'pic',w:ws[0],opts:ws.slice(0,3),guide:'اسمع الكلمة واختار صورتها. لو مش متأكد، دوس على السماعة تاني.'},{t:'win',L}];
  G.idx=0;renderStep();return}
 if(SHOT==='match'){
  const L=window.LESSONS.find(l=>l.id==='c1-u1-l2');
  G={id:L.id,kind:'lesson',item:L,steps:buildSteps(L),idx:0,score:0,answered:0,xp0:S.xp};
  const ws=window.LESSONS.filter(l=>l.id.startsWith('c1-u1-')).flatMap(wordsOf).filter(w=>w.ar);
  G.steps=[{t:'match',pairs:ws.slice(0,4),guide:'وصّل كل كلمة إنجليزي بمعناها بالعربي. دوس على الكلمة تسمعها.'},{t:'win',L}];
  renderStep();
  // demo state: first pair locked, second en selected
  const en0=document.querySelector('.mcard[data-a="men"][data-i="0"]'),ar0=document.querySelector('.mcard[data-a="mar"][data-i="0"]');
  if(en0&&ar0){en0.classList.add('lock');ar0.classList.add('lock')}
  const en1=document.querySelector('.mcard[data-a="men"][data-i="1"]');if(en1)en1.classList.add('sel');
  $('#mstate').dataset.left='3';
  return}
 if(SHOT==='arrange'){
  const L=window.LESSONS.find(l=>l.id==='c1-u1-l2');
  G={id:L.id,kind:'lesson',item:L,steps:buildSteps(L),idx:0,score:0,answered:0,xp0:S.xp};
  const w=wordsOf(L).find(x=>x.en==='cat')||wordsOf(L)[0];
  G.steps=[{t:'arr',w,guide:'اسمع الكلمة وركّب حروفها واحد واحد. مفيش استعجال.'},{t:'win',L}];
  renderStep();
  const slots=document.querySelectorAll('#slots .slot');
  const tiles=[...document.querySelectorAll('.tile')];
  ['c','a'].forEach((ch,k)=>{
   const t=tiles.find(t=>t.dataset.ch===ch&&!t.classList.contains('used'));
   if(t){slots[k].textContent=ch;slots[k].classList.add('full');slots[k].dataset.tile=t.dataset.i;t.classList.add('used')}
  });
  return}
 if(SHOT==='exam'){
  const E=window.EXAMS.find(e=>e.id==='c1-u1-exam');
  startRunShot(E);
  return}
 if(SHOT==='win'){
  const L=window.LESSONS.find(l=>l.id==='c1-u1-l2');
  G={id:L.id,kind:'lesson',item:L,steps:[{t:'win',L}],idx:0,score:5,answered:6,xp0:S.xp-40};
  renderStep();return}
 renderMap();
}
function startRunShot(E){
 G={id:E.id,kind:'exam',item:E,steps:E.quiz.map(q=>({t:q.type==='listen-pick'?'lp':'mc',q,exam:true})),idx:2,score:2,answered:2,marks:[true,true],xp0:S.xp};
 renderStep();
}
if(SHOT)renderShot();else route();
