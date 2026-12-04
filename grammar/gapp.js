/* Zayed grammar pilot engine: map + card/learn/pick/tiles runner. Offline, localStorage only. */
'use strict';
const HAVE=new Set(window.AUDIO_HAVE||[]);const hasA=id=>!!id&&HAVE.has(id);
const $=s=>document.querySelector(s);
const D={levels:window.GD.levels.concat(window.GD2?window.GD2.levels:[]),lessons:window.GD.lessons.concat(window.GD2?window.GD2.lessons:[])};
const app=$('#app');
const S=Object.assign({xp:0,done:{},skip:0,rate:0.8},JSON.parse(localStorage.getItem('zg1')||'null')||{});
function save(){try{localStorage.setItem('zg1',JSON.stringify(S))}catch(e){}}
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast._t);toast._t=setTimeout(()=>e.classList.remove('on'),2200)}

/* audio: one global player */
let CUR=null;
function stopAudio(){if(CUR){try{CUR.pause();CUR.currentTime=0}catch(e){}CUR=null}document.querySelectorAll('.playing').forEach(e=>e.classList.remove('playing'))}
function playClip(id){
  if(!id)return; if(window.AUDIO_HAVE&&!hasA(id)){toast('الصوت بيتجهز، جرّب تاني قريب');return} stopAudio();
  const a=new Audio('audio/'+id+'.mp3');a.playbackRate=S.rate;CUR=a;
  const els=[...document.querySelectorAll('[data-clip="'+id+'"]')];els.forEach(e=>e.classList.add('playing'));
  const off=()=>{els.forEach(e=>e.classList.remove('playing'));if(CUR===a)CUR=null};
  a.addEventListener('ended',off);a.addEventListener('error',off);
  a.play().catch(()=>{off()});
}
function hearBtn(clip,label){if(!hasA(clip))return '';return `<button class="hear" data-a="play" data-clip="${clip}">🔊 ${esc(label||'اسمع')}</button>`}
function guide(text,clip,pose,en){
  return `<div class="guide"><img src="img/mascot-${pose||'wave'}-t.png" alt="">
  <div class="bubble" ${hasA(clip)?`data-a="play" data-clip="${clip}"`:''}>${esc(text)}${en?`<div class="tinyen" dir="ltr" lang="en">${esc(en)}</div>`:''}
  ${hasA(clip)?`<button class="say" data-a="play" data-clip="${clip}">🔊 اسمع المعلّم</button>`:''}</div></div>`;
}
function topbar(title,isMap){return `<div class="topbar">${isMap?'<a class="chip" href="../index.html" style="text-decoration:none;color:inherit" aria-label="الرئيسية">🏠</a>':'<button class="chip" data-a="home" aria-label="قائمة الدروس">🏠</button>'}<div class="unit">${esc(title)}</div><div class="chip xp">⭐ <span class="n">${S.xp}</span></div></div>`}
function confetti(){const c=$('#confetti');const cols=['#58CC02','#1CB0F6','#FF7A1A','#FFC800','#FF5A5A'];for(let i=0;i<60;i++){const e=document.createElement('i');e.style.left=Math.random()*100+'%';e.style.background=cols[i%5];e.style.animationDuration=(1.5+Math.random()*1.5)+'s';e.style.transform='rotate('+(Math.random()*360)+'deg)';c.appendChild(e);setTimeout(()=>e.remove(),3200)}}
function addXP(n){S.xp+=n;save();const el=$('.chip.xp .n');if(el){el.textContent=S.xp;el.classList.add('bump');setTimeout(()=>el.classList.remove('bump'),250)}}
function playTone(ok){try{const C=window.AudioContext||window.webkitAudioContext;const x=playTone._x||(playTone._x=new C());const o=x.createOscillator(),g=x.createGain();o.connect(g);g.connect(x.destination);o.frequency.value=ok?660:220;g.gain.setValueAtTime(.15,x.currentTime);g.gain.exponentialRampToValueAtTime(.001,x.currentTime+.25);o.start();o.stop(x.currentTime+.26)}catch(e){}}
const shuf=(a,seed)=>{a=a.slice();let s=seed||1;for(let i=a.length-1;i>0;i--){s=(s*9301+49297)%233280;const j=Math.floor(s/233280*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- map ---------- */
function unlocked(n){return true} /* all lessons open; progress still tracked (Omar, Dec 1) */
function renderMap(){
  stopAudio();G=null;
  let h=topbar('قواعد من تحت الصفر',true)+`<div class="stage"><div class="wmap-head"><div class="big-pen">🗣️</div><h1>قواعد من تحت الصفر</h1><p>القواعد بالمصري، خطوة خطوة. مناسب من سن ٦ سنين (الشرح بالعربي).</p></div>`;
  D.levels.forEach(lv=>{
    const ls=D.lessons.filter(l=>l.level===lv.n);const done=ls.filter(l=>S.done[l.id]).length;
    h+=`<div class="wlevel"><div class="wlv-head"><div class="wlv-n">${lv.n}</div><div><div class="wlv-t">${esc(lv.title)}</div><div class="wlv-s">${esc(lv.sub)} · ${done}/${ls.length}</div></div></div><div class="wnodes">`;
    ls.forEach(l=>{const dn=!!S.done[l.id];const un=unlocked(l.n);
      h+=`<button class="wnode ${dn?'done':''} ${un?'':'locked'}" data-a="open" data-id="${l.id}" ${un?'':'aria-disabled="true"'} aria-label="درس ${l.n}"><b>${l.n}</b><small>${dn?'✓':(un?'▶':'🔒')}</small></button>`});
    h+=`</div></div>`;
  });
  h+=`<div class="wnote">كل حاجة بتفضل على جهازك. مفيش حاجة بتترفع.</div></div>`;
  app.innerHTML=h;
}

/* ---------- lesson runner ---------- */
let G=null,AUTO=false;
function startLesson(id){
  const L=D.lessons.find(l=>l.id===id);if(!L)return;
  stopAudio();G={L,steps:L.steps,idx:0,wrongN:0};
  location.hash='#/l/'+id;renderStep();
}
function renderStep(){
  if(!G)return;
  stopAudio();
  const st=G.steps[G.idx];const L=G.L;
  const nextLabel=G.idx===G.steps.length-1?'كمّل':'التالي';
  let h=topbar('درس '+L.n+': '+L.title);
  h+=`<div class="stage"><div class="prog">${G.steps.map((s,i)=>`<i class="${i<G.idx?'on':''}"></i>`).join('')}</div>`;
  if(st.review)h+=`<div class="wtag rv">مراجعة</div>`;
  switch(st.t){
    case 'intro':
      h+=guide(st.ar,st.clip,'wave',st.en)+`<button class="btn green" data-a="next">يلا نبدأ</button>`;break;
    case 'learn':
      h+=guide(st.ar,st.clip,'think')+(st.points?`<div class="card wpts">${st.points.map(p=>`<div class="wpt"><b dir="ltr" lang="en">${esc(p.en)}</b><span>${esc(p.ar)}</span></div>`).join('')}</div>`:'')+`<button class="btn green" data-a="next">${nextLabel}</button>`;break;
    case 'card':
      h+=guide(st.ar,st.clip,'wave')+`<div class="card" style="text-align:center"><div class="gemoji">${st.emoji||''}</div><div class="wbig" dir="ltr" lang="en">${esc(st.en)}</div>${st.note?`<div class="gnote">${esc(st.note)}</div>`:''}${hearBtn(st.enclip,'🔊 اسمع وردّد'.replace('🔊 ',''))}</div><button class="btn green" data-a="next">${nextLabel}</button>`;break;
    case 'pick':
      h+=guide(st.ar,st.clip,'think',st.en)+`${st.show?`<div class="card" style="text-align:center"><div class="wshow">${st.show.emoji?`<div class="gemoji">${st.show.emoji}</div>`:''}${st.show.text?`<div class="wbig" dir="ltr" lang="en">${esc(st.show.text)}</div>`:''}</div></div>`:''}
        <div class="opts wopts">${st.opts.map((o,i)=>i).sort(()=>Math.random()-.5).map(i=>{const o=st.opts[i];return `<button class="opt wopt" data-a="pick" data-i="${i}"><span class="w" dir="${o.rtl?'rtl':'ltr'}">${esc(o.text)}</span></button>`}).join('')}</div><div class="wfb" id="wfb" aria-live="polite"></div>
        <button class="btn green" id="nextb" data-a="next" disabled>${nextLabel}</button>
        <button class="btn ghost wskip" data-a="skip">تخطي ⏭</button>`;break;
    case 'tiles':
      h+=guide(st.ar,st.clip,'think',st.en)+(st.enclip?`<div style="margin:-6px 0 10px">${hearBtn(st.enclip,'اسمع الجملة')}</div>`:'')+`<div class="card"><div class="wtarget" id="wtarget" dir="ltr" lang="en"></div><div class="wtiles" id="wtiles" dir="ltr" lang="en"></div></div><div class="wfb" id="wfb" aria-live="polite"></div>
        <div class="wbtns" style="margin:6px 0"><button class="wb" data-a="tclear">🧽 امسح</button></div>
        <button class="btn green" id="nextb" data-a="next" disabled>${nextLabel}</button>
        <button class="btn ghost wskip" data-a="skip">تخطي ⏭</button>`;break;
    case 'win': {
      const stars=G.wrongN===0?3:G.wrongN<=2?2:1;
      h+=`<div class="win"><img class="mascot" src="img/mascot-win-t.png" alt=""><h2>برافو! خلّصت الدرس ${L.n}</h2><div class="wstars">${'⭐'.repeat(stars)}</div><div class="xp-box">+${st.xp||20} نقطة</div>${L.n<D.lessons.length?'':'<p>خلّصت الدروس التجريبية كلها!</p>'}</div><button class="btn green" data-a="finish">كمّل</button>`;break}
  }
  h+='</div>';app.innerHTML=h;
  if(st.t==='tiles')tilesInit(st);
  if(AUTO&&st.clip)playClip(st.clip);
}
function tilesInit(st){
  const words=st.target.split(' ');let order=[];const tg=$('#wtarget'),tl=$('#wtiles');
  const mix=shuf(words.map((w,i)=>({w,i})),st.target.length+G.L.n);
  function draw(){
    tg.innerHTML=order.length?order.map(o=>`<span class="wtile on">${esc(words[o])}</span>`).join(' '):'<span class="wph">اضغط على الكلمات بالترتيب</span>';
    tl.innerHTML=mix.map(m=>`<button class="wtile ${order.includes(m.i)?'used':''}" data-a="tile" data-i="${m.i}" ${order.includes(m.i)?'disabled':''}>${esc(m.w)}</button>`).join(' ');
    if(order.length===words.length){const ok=order.map(o=>words[o]).join(' ')===st.target;const fb=$('#wfb');
      fb.textContent=ok?'تمام! الجملة صح ⭐':'الترتيب مش مظبوط. امسح وجرّب تاني.';fb.className='wfb '+(ok?'ok':'try');if(ok){$('#nextb').disabled=false;addXP(2);playTone(true)}else playTone(false)}
  }
  G.tiles={order,draw,words};draw();
}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]');if(!el)return;
  const a=el.dataset.a;
  if(a==='play'){e.stopPropagation();playClip(el.dataset.clip);return}
  if(a==='home'){stopAudio();G=null;location.hash='#/map';renderMap();return}
  if(a==='open'){if(el.classList.contains('locked')){toast('خلّص الدرس اللي قبله الأول');return}AUTO=true;startLesson(el.dataset.id);return}
  if(!G||!G.steps)return;
  const st=G.steps[G.idx];
  if(a==='next'){if(el.disabled)return;go(1);return}
  if(a==='skip'){S.skip++;save();go(1);return}
  if(a==='finish'){S.done[G.L.id]=true;addXP(G.steps[G.idx].xp||20);save();confetti();setTimeout(()=>{G=null;location.hash='#/map';renderMap()},900);return}
  if(a==='pick'){
    if(G.pickDone)return;const i=+el.dataset.i;const ok=st.opts[i].ok;const fb=$('#wfb');
    if(ok){G.pickDone=true;el.classList.add('right');fb.textContent='صح! ⭐';fb.className='wfb ok';$('#nextb').disabled=false;addXP(2);playTone(true)}
    else{el.classList.add('wrong');el.disabled=true;fb.textContent='لأ، جرّب تاني.';fb.className='wfb try';playTone(false);G.wrongN=(G.wrongN||0)+1;if(G.wrongN>=2)$('#nextb').disabled=false}
    return;
  }
  if(a==='tile'){G.tiles.order.push(+el.dataset.i);G.tiles.draw();return}
  if(a==='tclear'){G.tiles.order.length=0;G.tiles.draw();$('#wfb').textContent='';return}
});
function go(d){G.idx+=d;G.pickDone=false;if(G.idx<0)G.idx=0;if(G.idx>=G.steps.length)G.idx=G.steps.length-1;G.wrongN=0;renderStep()}
window.addEventListener('hashchange',()=>{if(location.hash==='#/map'||!location.hash)renderMap()});
window.__zg={G:()=>G,S,renderMap,startLesson,go};
renderMap();
