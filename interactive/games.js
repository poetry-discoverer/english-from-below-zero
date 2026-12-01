/* Reusable games module. Driven by window.GAMEDATA = {dir, teacher:{ok[],no[],win}, words:[{en,ar,img,clip}], letters:[{ch,small,nameClip,soundClip}], lessons:{id:{title,words[]}}, external:[{name,url,ar}]} */
(function(){
const D=()=>window.GAMEDATA, A=document.getElementById('app');
const SHOTM=/[?&]shot=/.test(location.search)&&!/live=1/.test(location.search);
const $=s=>document.querySelector(s);
const E=s=>(s==null?'':String(s)).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const rnd=n=>Math.floor(Math.random()*n);
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=(a,n)=>shuf(a).slice(0,n);
const say=(id)=>{if(window.playClip&&id)window.playClip(id,true)};
const gs=()=>({stars:+(localStorage.getItem('zy-gstars')||0),best:JSON.parse(localStorage.getItem('zy-gbest')||'{}')});
function addStars(n,game,score){const s=gs();localStorage.setItem('zy-gstars',s.stars+n);if(score!=null&&score>(s.best[game]||0)){s.best[game]=score;localStorage.setItem('zy-gbest',JSON.stringify(s.best))}try{window.addXP&&window.addXP(n)}catch(e){}}
const dayKey=()=>{const x=new Date();return x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate()};
function chalPicks(){const k=dayKey();let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))>>>0;const ids=['speed','memory','hunt','pop','build'];return ids.slice().sort(()=>(h=(h*1103515245+12345)>>>0)%2?1:-1).slice(0,3)}
function chalGet(){try{const c=JSON.parse(localStorage.getItem('zy-chal')||'{}');return c.d===dayKey()?c:{d:dayKey(),done:[],bonus:false}}catch(e){return{d:dayKey(),done:[],bonus:false}}}
function chalMark(game){const c=chalGet();const picks=chalPicks();if(picks.indexOf(game)<0||c.done.indexOf(game)>-1)return;c.done.push(game);let msg='';if(c.done.length>=3&&!c.bonus){c.bonus=true;const s=gs();localStorage.setItem('zy-gstars',s.stars+5);try{window.addXP&&window.addXP(5)}catch(e){}msg='🏆 خلصت تحدي النهارده! +5 نجوم'}localStorage.setItem('zy-chal',JSON.stringify(c));if(msg&&window.toast)toast(msg)}
function top(t){const s=gs();return `<div class="topbar"><div class="chip xp">★ <span class="n">${s.stars}</span></div><div class="unit">${E(t)}</div><button class="gx-back" data-g="hub">⬅ رجوع</button></div>`}
function cat(pose,txt,clip){return `<div class="guide"><img src="img/mascot-${pose}-t.png" alt=""><div class="bubble" ${clip?`data-a="play" data-clip="${clip}"`:''}>${E(txt)}</div></div>`}
function praise(ok){const t=D().teacher;const c=pick(ok?t.ok:t.no,1)[0];aTimer(()=>say(c),200);}
function sfx(ok){try{window.sfx&&window.sfx(ok?'ok':'no')}catch(e){}}
const GAMES=[
 {id:'speed',ic:'👂',t:'اسمع واختار',d:'اسمع الكلمة واختار صورتها'},
 {id:'memory',ic:'🃏',t:'لعبة الذاكرة',d:'اقلب الكروت وطابق الصورة بالكلمة'},
 {id:'hunt',ic:'🎯',t:'صيد الأصوات',d:'اسمع صوت الحرف واختار الحرف الصح'},
 {id:'pop',ic:'🎈',t:'فرقع البالونة',d:'اسمع وفرقع البالونة الصح'},
 {id:'build',ic:'🔤',t:'ركّب الكلمة',d:'رتّب الحروف وكوّن الكلمة'},
 {id:'board',ic:'🎲',t:'لوحة المفاجآت',d:'جاوب واختار مربع: نقط، سرقة، تبديل، قنبلة'}
];
const INS={hub:'اختار لعبة. كل لعبة بتراجع معاك اللي اتعلمته. مفيش استعجال.',speed:'اسمع الكلمة، وبعدين دوس على صورتها. خد وقتك، مفيش استعجال.',memory:'اقلب كارتين. لو الصورة والكلمة زي بعض، هيفضلوا مفتوحين.',hunt:'اسمع الصوت، وبعدين دوس على الحرف اللي بيطلع منه.',pop:'اسمع الكلمة، وفرقع البالونة اللي عليها صورتها.',build:'اسمع الكلمة، ورتّب حروفها واحد واحد. لو غلطت، جرّب تاني.','board-mode':'اختار تلعب ضد القط، ولا انت وصاحبك على نفس الموبايل. وجاوب صح، واختار مربع: فيه نقط، وسرقة، وتبديل، وقنبلة.'};
function ins(k,pose){const id='g-ins-'+k;aTimer(()=>{if(!SHOTM)say(id)},350);return cat(pose||'wave',INS[k],id)}
const dsay=(c,first)=>aTimer(()=>say(c),first&&!SHOTM?5200:0);
const Games={};
/* ---------- hub ---------- */
Games.hub=function(){stopAudio();
 const s=gs(),kid=GAMES.filter(g=>g.id!=='board'),bd=GAMES.find(g=>g.id==='board');
 const card=g=>`<button class="gx-card" data-g="play" data-game="${g.id}"><div class="ic">${g.ic}</div><div class="t">${g.t}</div><div class="d">${g.d}</div>${s.best[g.id]?`<div class="b">أحسن نتيجة ${s.best[g.id]}</div>`:''}</button>`;
 const d=D(),cur=Games.ctx&&Games.ctx.lesson&&d.lessons&&d.lessons[Games.ctx.lesson]?Games.ctx.lesson:null;
 const les=Object.entries(d.lessons||{}).map(([id,l])=>{const set=new Set(l.words);return{id,title:l.title,n:d.words.filter(w=>set.has(w.en)).length}}).filter(x=>x.n>=4);
 const ch=chalGet(),picks=chalPicks();
 const chCard=`<div class="gx-chal"><b>🏆 تحدي النهارده</b><span>${ch.bonus?'خلصت التحدي! برافو عليك 🌟':'العب الألعاب دي النهارده وخد +5 نجوم'}</span><div class="gx-chips">${picks.map(id=>{const g=GAMES.find(x=>x.id===id);const dn=ch.done.indexOf(id)>-1;return `<button class="gx-lc${dn?' on':''}" data-g="play" data-game="${id}"><b>${dn?'✅ ':''}${g.ic} ${g.t}</b></button>`}).join('')}</div></div>`;
 A.innerHTML=top('ألعاب')+`<div class="stage">`+ins('hub')+chCard+`<div class="gx-grid">`+kid.map(card).join('')+`</div>
 ${les.length?`<div class="gx-sec">العب بكلمات درس معين${cur?' · <b>'+E(d.lessons[cur].title)+'</b>':''}</div>
 ${cur?`<button class="btn ghost" data-g="lesall">✕ كل الكلمات</button>`:''}
 <div class="gx-les">${les.map(l=>`<button class="gx-lc${l.id===cur?' on':''}" data-g="les" data-id="${l.id}"><b>${E(l.title)}</b><span>${l.n} كلمة</span></button>`).join('')}</div>`:''}
 <details class="gx-adults"><summary>🔒 قسم الكبار</summary>
  <div class="gx-sec">لعبة تحدي</div><div class="gx-grid">${card(bd)}</div>
  </details>
 <div class="gx-sec">ألعاب جاهزة برّه الموقع</div><div class="gx-ext">`+
  (D().external||[]).map(x=>`<a class="gx-ext-c" href="${x.url}" target="_blank" rel="noopener"><b>${E(x.name)}</b><span>${E(x.ar)}</span><i>فتح ↗</i></a>`).join('')+`</div>
 <button class="btn ghost" data-g="map">⬅ رجوع للخريطة</button></div>`;
};
/* ---------- shared finish ---------- */
function finish(game,score,max,extra){
 const ratio=max?score/max:1,st=ratio>=.9?3:ratio>=.6?2:1;
 addStars(st,game,score);chalMark(game);
 const lesson=Games.ctx&&Games.ctx.lesson;
 A.innerHTML=top('خلصت اللعبة')+`<div class="stage"><div class="win"><img class="mascot" src="img/mascot-win-t.png"><h2>برافو عليك!</h2>
 <div class="stars">${[1,2,3].map(i=>`<span class="${i<=st?'on':'off'}">★</span>`).join('')}</div>
 <p style="color:#9A7B5F">${E(extra||('نتيجتك '+score))}</p><div class="xp-box"><div class="xp-pill">+${st} نجمة ★</div></div>
 <button class="btn green" data-g="again" data-game="${game}">العب تاني</button>
 <button class="btn ghost" data-g="${lesson?'map':'hub'}">${lesson?'كمل للخريطة ⬅':'كل الألعاب'}</button></div></div>`;
 if(window.confetti)window.confetti();say(D().teacher.win);
}
function pool(){const c=Games.ctx||{};const d=D();if(c.lesson&&d.lessons&&d.lessons[c.lesson]){const set=new Set(d.lessons[c.lesson].words);const w=d.words.filter(x=>set.has(x.en));if(w.length>=4)return w}return d.words}
function wordOpts(target,n,P){const others=pick(P.filter(w=>w.en!==target.en),n-1);return shuf([target,...others])}
/* ---------- speed listen (Kahoot style) ---------- */
function speed(){
 const P=pool(),N=Math.min(8,P.length),qs=pick(P,N);let i=0,score=0,streak=0,right=0;
 function q(){
  if(i>=N){return finish('speed',score,N*600,`${right} من ${N} صح · ${score} نقطة`)}
  const w=qs[i],opts=wordOpts(w,4,P);
  A.innerHTML=top('اسمع واختار')+`<div class="stage">${i===0?ins('speed','think'):''}<div class="gx-hud"><span>سؤال ${i+1}/${N}</span><span>🔥 ${streak}</span><span>${score} نقطة</span></div>
  <button class="hear big" data-g="hear" data-clip="${w.clip}">🔊 اسمع الكلمة</button>
  <div class="pics">${opts.map(o=>`<button class="pic" data-g="ans" data-en="${E(o.en)}"><img src="${o.img}"><div class="w">${E(o.en)}</div></button>`).join('')}</div></div>`;
  Games._h=(act,el)=>{
   if(act==='hear'){say(el.dataset.clip);return}
   if(act!=='ans'||el.parentNode.dataset.done)return;
   done(el.dataset.en===w.en,el)};
  if(i>0)say(w.clip);else aTimer(()=>say(w.clip),SHOTM?0:4800);
  function done(ok,el){const box=$('.pics');if(box)box.dataset.done=1;
   if(ok){streak++;right++;const gain=500+Math.min(streak-1,5)*20;score+=gain;toast2(`+${gain}`+(streak>2?` · 🔥 ${streak} ورا بعض`:''))}else{streak=0}
   document.querySelectorAll('.pic').forEach(p=>{if(p.dataset.en===w.en)p.classList.add('right');else if(p===el)p.classList.add('wrong');else p.classList.add('dim')});
   sfx(ok);praise(ok);i++;setTimeout(q,1900)}
 }
 q();
}
function toast2(t){const d=document.createElement('div');d.className='gx-pts';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),1200)}
/* ---------- memory ---------- */
function memory(){
 const P=pool(),n=Math.min(6,P.length),ws=pick(P,n);
 const cards=shuf(ws.flatMap(w=>[{k:w.en,t:'p',w},{k:w.en,t:'w',w}]));
 let open=[],matched=0,moves=0,lock=false;
 function draw(){
  A.innerHTML=top('لعبة الذاكرة')+`<div class="stage">${ins('memory','think')}
  <div class="gx-hud"><span>حركات ${moves}</span><span>${matched}/${n}</span></div>
  <div class="mem">${cards.map((c,i)=>`<button class="mc ${c.on?'on':''} ${c.m?'ok':''}" data-g="flip" data-i="${i}"><span class="f">${c.on||c.m?(c.t==='p'?`<img src="${c.w.img}">`:`<b>${E(c.w.en)}</b>`):'؟'}</span></button>`).join('')}</div></div>`;
 }
 Games._h=(act,el)=>{
  if(act!=='flip'||lock)return;const i=+el.dataset.i,c=cards[i];if(c.on||c.m)return;
  c.on=1;open.push(i);say(c.w.clip);draw();
  if(open.length===2){moves++;lock=true;const[a,b]=open.map(x=>cards[x]);
   setTimeout(()=>{if(a.k===b.k&&a.t!==b.t){a.m=b.m=1;matched++;sfx(1);praise(1)}else{sfx(0)}a.on=b.on=0;open=[];lock=false;
    if(matched===n)finish('memory',Math.max(0,300-moves*10)+n*50,n*50+300,`خلصتها في ${moves} حركة`);else draw()},950)}
 };
 draw();
 if(SHOTM){cards[0].m=cards.find((c,i)=>i&&c.k===cards[0].k).m=1;matched=1;cards[3].on=1;draw()}
}
/* ---------- sound hunt ---------- */
function hunt(){
 const L=D().letters.filter(l=>l.soundClip),N=8,qs=pick(L,N);let i=0,sc=0;
 function q(){
  if(i>=N)return finish('hunt',sc,N,`${sc} من ${N} صح`);
  const l=qs[i],opts=shuf([l,...pick(L.filter(x=>x.ch!==l.ch),3)]);
  A.innerHTML=top('صيد الأصوات')+`<div class="stage">${ins('hunt','think')}
  <div class="gx-hud"><span>${i+1}/${N}</span><span>${sc} صح</span></div>
  <button class="hear big" data-g="hear" data-clip="${l.soundClip}">🔊 اسمع الصوت</button>
  <div class="gx-letters">${opts.map(o=>`<button class="lt" data-g="ans" data-ch="${o.ch}"><b>${o.ch}</b><small>${o.small}</small></button>`).join('')}</div></div>`;
  Games._h=(act,el)=>{
   if(act==='hear'){say(el.dataset.clip);return}
   if(act!=='ans'||$('.gx-letters').dataset.done)return;$('.gx-letters').dataset.done=1;
   const ok=el.dataset.ch===l.ch;if(ok)sc++;
   document.querySelectorAll('.lt').forEach(b=>{if(b.dataset.ch===l.ch)b.classList.add('right');else if(b===el)b.classList.add('wrong');else b.classList.add('dim')});
   sfx(ok);praise(ok);if(!ok)aTimer(()=>say(l.nameClip),2400);i++;setTimeout(q,ok?1400:3800)};
  dsay(l.soundClip,i===0);
 }
 q();
}
/* ---------- balloon pop ---------- */
function pop(){
 const P=pool(),N=6,qs=pick(P,N);let i=0,sc=0,miss=0;
 function q(){
  if(i>=N)return finish('pop',sc,N,`${sc} من ${N} من أول محاولة`);
  const w=qs[i],opts=wordOpts(w,5,P),cols=['#FF7A1A','#58CC02','#1CB0F6','#FFC800','#A560FF'];
  A.innerHTML=top('فرقع البالونة')+`<div class="stage">${i===0?ins('pop'):''}
  <div class="gx-hud"><span>${i+1}/${N}</span><span>${sc} صح</span></div>
  <button class="hear big" data-g="hear" data-clip="${w.clip}">🔊 اسمع الكلمة</button>
  <div class="sky">${opts.map((o,k)=>`<button class="bal" data-g="ans" data-en="${E(o.en)}" style="background:${cols[k]};right:${2+k*17}%;animation-duration:${(SHOTM?0:9+k*1.3)}s;animation-delay:${-k*1.7}s;${SHOTM?`bottom:${30+(k%3)*22}%`:''}"><img src="${o.img}"><span>${E(o.en)}</span></button>`).join('')}</div></div>`;
  let tried=0;
  Games._h=(act,el)=>{
   if(act==='hear'){say(w.clip);return}
   if(act!=='ans')return;
   if(el.dataset.en===w.en){el.classList.add('popped');sfx(1);praise(1);if(!tried)sc++;i++;setTimeout(q,1100)}
   else{tried=1;el.classList.add('popped');sfx(0);say(w.clip)}};
  dsay(w.clip,i===0);
 }
 q();
}
/* ---------- build the word ---------- */
function build(){
 const P=pool().filter(w=>/^[a-z]{3,5}$/.test(w.en)),N=5,qs=pick(P,N);let i=0,sc=0;
 function q(){
  if(i>=N)return finish('build',sc,N,`${sc} من ${N} من غير غلط`);
  const w=qs[i],ch=w.en.split(''),tiles=shuf(ch.map((c,k)=>({c,k})));let got=[],err=0;
  const draw=()=>{A.innerHTML=top('ركّب الكلمة')+`<div class="stage">${i===0?ins('build','think'):''}
  <div class="gx-hud"><span>${i+1}/${N}</span><span>${sc} صح</span></div>
  <div class="card" style="text-align:center"><img class="word" src="${w.img}" style="width:110px;height:110px"><button class="hear" data-g="hear" data-clip="${w.clip}">🔊 اسمع</button></div>
  <div class="slots" dir="ltr">${ch.map((c,k)=>`<span class="slot ${got[k]!=null?'full':''}">${got[k]!=null?tiles.find(t=>t.k===got[k]).c:''}</span>`).join('')}</div>
  <div class="tiles" dir="ltr">${tiles.map(t=>`<button class="tile ${got.includes(t.k)?'used':''}" data-g="tile" data-k="${t.k}">${t.c}</button>`).join('')}</div>
  <button class="btn ghost" data-g="undo">امسح حرف</button></div>`};
  Games._h=(act,el)=>{
   if(act==='hear'){say(w.clip);return}
   if(act==='undo'){got.pop();draw();return}
   if(act!=='tile')return;const k=+el.dataset.k;if(got.includes(k))return;
   const t=tiles.find(x=>x.k===k);
   if(t.c===ch[got.length]||(ch.filter((c,x)=>c===t.c).length>1&&ch[got.length]===t.c)){got.push(k);draw();
    if(got.length===ch.length){sfx(1);say(w.clip);if(!err)sc++;i++;setTimeout(q,1400)}}
   else{err++;sfx(0);el.classList.add('err');setTimeout(()=>el.classList.remove('err'),400)}};
  draw();dsay(w.clip,i===0);
  if(SHOTM){got=[tiles.find(t=>t.c===ch[0]).k];draw()}
 }
 q();
}
/* ---------- surprise board (Bamboozle style) ---------- */
function board(mode){
 if(!mode){
  A.innerHTML=top('لوحة المفاجآت')+`<div class="stage">${ins('board-mode')}
  <button class="btn green" data-g="mode" data-m="cat">العب ضد القط 🐱</button>
  <button class="btn brand" data-g="mode" data-m="two">لاعبين على نفس الموبايل 👥</button>
  <button class="btn ghost" data-g="hub">⬅ كل الألعاب</button></div>`;
  Games._h=(act,el)=>{if(act==='mode')board(el.dataset.m)};return}
 const P=pool(),names=mode==='cat'?['انت','القط']:['لاعب ١','لاعب ٢'];
 const kinds=shuf(['+100','+100','+200','+200','+300','+300','x2','steal','steal','swap','bomb','bomb']).map(k=>({k,open:0}));
 let sc=[0,0],turn=0,left=12,ques=null;
 const lab=k=>({'+100':'+١٠٠','+200':'+٢٠٠','+300':'+٣٠٠',x2:'ضعف ×٢',steal:'سرقة 🕵',swap:'تبديل 🔄',bomb:'قنبلة 💣'})[k];
 function draw(msg,qmode){
  A.innerHTML=top('لوحة المفاجآت')+`<div class="stage"><div class="gx-score"><div class="${turn===0?'on':''}"><small>${names[0]}</small><b>${sc[0]}</b></div><div class="${turn===1?'on':''}"><small>${names[1]}</small><b>${sc[1]}</b></div></div>
  ${msg?`<div class="bubble gx-msg">${E(msg)}</div>`:''}
  ${qmode==='q'?qHtml():`<div class="bgrid">${kinds.map((c,i)=>`<button class="bsq ${c.open?'open '+(c.k[0]==='+'||c.k==='x2'?'good':'bad'):''}" data-g="sq" data-i="${i}">${c.open?lab(c.k):i+1}</button>`).join('')}</div>`}</div>`;
 }
 function qHtml(){const w=ques.w;return `<div class="card" style="text-align:center"><b>دور ${E(names[turn])}</b><br><button class="hear big" data-g="hear" data-clip="${w.clip}">🔊 اسمع الكلمة</button></div>
  <div class="pics">${ques.opts.map(o=>`<button class="pic" data-g="ans" data-en="${E(o.en)}"><img src="${o.img}"><div class="w">${E(o.en)}</div></button>`).join('')}</div>`}
 function ask(){
  if(left<=0)return end();
  const w=pick(P,1)[0];ques={w,opts:wordOpts(w,3,P)};draw('',  'q');say(w.clip);
  if(mode==='cat'&&turn===1){setTimeout(()=>resolveQ(Math.random()<.65),1600);return}
 }
 function resolveQ(ok,el){
  document.querySelectorAll('.pic').forEach(p=>{p.style.pointerEvents='none';if(p.dataset.en===ques.w.en)p.classList.add('right');else if(el&&p===el)p.classList.add('wrong');else p.classList.add('dim')});
  sfx(ok);if(!(mode==='cat'&&turn===1))praise(ok);
  setTimeout(()=>{if(!ok){turn=1-turn;draw(`${names[1-turn]} غلط. الدور على ${names[turn]}.`);setTimeout(ask,1300);return}
   if(mode==='cat'&&turn===1){const idx=pick(kinds.map((c,i)=>i).filter(i=>!kinds[i].open),1)[0];setTimeout(()=>reveal(idx),700);draw(`${names[1]} جاوب صح وبيختار مربع...`);return}
   draw(`صح! ${names[turn]}، اختار مربع.`)},1500);
 }
 function reveal(i){
  const c=kinds[i];if(c.open)return;c.open=1;left--;const me=turn,ot=1-turn;let m='';
  if(c.k[0]==='+'){sc[me]+=+c.k.slice(1);m=`${names[me]} خد ${c.k.slice(1)} نقطة!`}
  else if(c.k==='x2'){sc[me]*=2;m=`${names[me]} ضاعف نقطه!`}
  else if(c.k==='steal'){const t=Math.min(150,sc[ot]);sc[ot]-=t;sc[me]+=t;m=`${names[me]} سرق ${t} نقطة من ${names[ot]}!`}
  else if(c.k==='swap'){[sc[0],sc[1]]=[sc[1],sc[0]];m='تبديل! النقط اتبدلت بين الاتنين.'}
  else{sc[me]=Math.max(0,sc[me]-150);m=`قنبلة! ${names[me]} خسر ١٥٠ نقطة.`}
  sfx(c.k[0]==='+'||c.k==='x2'||c.k==='steal');turn=ot;draw(m);setTimeout(ask,1900);
 }
 function end(){
  const w=sc[0]===sc[1]?-1:sc[0]>sc[1]?0:1;
  addStars(w===0||w===-1?3:1,'board',sc[0]);
  A.innerHTML=top('النتيجة')+`<div class="stage"><div class="win"><img class="mascot" src="img/mascot-${w===1&&mode==='cat'?'think':'win'}-t.png"><h2>${w<0?'تعادل!':E(names[w])+' كسب!'}</h2>
  <p>${names[0]}: ${sc[0]} · ${names[1]}: ${sc[1]}</p><button class="btn green" data-g="again" data-game="board">العب تاني</button><button class="btn ghost" data-g="hub">كل الألعاب</button></div></div>`;
  if(window.confetti)window.confetti();say(D().teacher.win);
 }
 Games._h=(act,el)=>{
  if(act==='hear'){say(el.dataset.clip);return}
  if(act==='ans'){if(mode==='cat'&&turn===1)return;resolveQ(el.dataset.en===ques.w.en,el)}
  if(act==='sq'){if(ques&&!(document.querySelector('.bgrid')))return;if(document.querySelector('.bgrid')&&!(mode==='cat'&&turn===1))reveal(+el.dataset.i)}
 };
 if(SHOTM){sc=[300,150];kinds[1].open=kinds[4].open=kinds[7].open=1;left=9;draw('صح! انت، اختار مربع.');return}
 ask();
}
const RUN={speed,memory,hunt,pop,build,board:()=>board(SHOTM?'cat':undefined)};
Games.play=function(id,ctx){stopAudio();Games.ctx=ctx||Games.ctx;Games.cur=id;Games._h=null;RUN[id]();window.scrollTo(0,0)};
Games.render=function(){
 const m=location.hash.match(/^#\/game\/([a-z]+)(?:\/(.+))?$/);
 if(m)Games.play(m[1],{lesson:m[2]||null});else{Games.ctx=null;Games.hub()}
};
/* reward game offered after a lesson */
Games.reward=function(lessonId){const d=D();return `<button class="btn brand" data-g="reward" data-lesson="${lessonId}">🎁 لعبة المكافأة</button>`};
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-g]');if(!el)return;const a=el.dataset.g;
 if(a==='hub'){location.hash='#/games';return}
 if(a==='map'){location.hash='#/map';if(window.renderMap)window.renderMap();return}
 if(a==='play'){location.hash='#/game/'+el.dataset.game;return}
 if(a==='les'){Games.ctx={lesson:el.dataset.id};Games.hub();return}
 if(a==='lesall'){Games.ctx=null;Games.hub();return}
 if(a==='again'){Games.play(el.dataset.game,Games.ctx);return}
 if(a==='reward'){const g=['speed','memory','pop'][rnd(3)];location.hash='#/game/'+g+'/'+el.dataset.lesson;return}
 if(Games._h)Games._h(a,el);
});
window.Games=Games;
})();

.gx-chal{background:#FFF3DC;border:2px solid #F2D49B;border-radius:18px;padding:12px 14px;margin:0 0 14px;display:flex;flex-direction:column;gap:4px}
.gx-chal b{color:#8a5a00}.gx-chal span{font-size:13px;color:#9A7B5F}
.gx-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px}
