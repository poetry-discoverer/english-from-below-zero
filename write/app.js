/* Zayed writing course (الكتابة من تحت الصفر): handwriting tracing + typed writing. Everything stays on the device. */
'use strict';
const HAVE=new Set(window.AUDIO_HAVE||[]);const hasA=id=>!!id&&HAVE.has(id);
const $=s=>document.querySelector(s);
const D=window.WD, SK=window.SK;
const app=$('#app');
const S=Object.assign({xp:0,done:{},skip:0,rate:0.8,typed:{}},JSON.parse(localStorage.getItem('zw1')||'null')||{});
const SHOT=/shot=1/.test(location.search);
function save(){try{localStorage.setItem('zw1',JSON.stringify(S))}catch(e){}}
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast._t);toast._t=setTimeout(()=>e.classList.remove('on'),2200)}

/* ---------- audio: one global player ---------- */
let CUR=null;
function stopAudio(){if(CUR){try{CUR.pause();CUR.currentTime=0}catch(e){}CUR=null}document.querySelectorAll('.playing').forEach(e=>e.classList.remove('playing'))}
function playClip(id,quiet){
  if(!id)return; if(window.AUDIO_HAVE&&!hasA(id)){toast('الصوت بيتجهز، جرّب تاني قريب');return} stopAudio();
  const a=new Audio('audio/'+id+'.mp3');a.playbackRate=S.rate;CUR=a;
  const els=[...document.querySelectorAll('[data-clip="'+id+'"]')];els.forEach(e=>e.classList.add('playing'));
  const off=()=>{els.forEach(e=>e.classList.remove('playing'));if(CUR===a)CUR=null};
  a.addEventListener('ended',off);a.addEventListener('error',off);
  a.play().catch(()=>{off()});
}
function hearBtn(clip,label){
  if(!hasA(clip))return '';
  return `<button class="hear" data-a="play" data-clip="${clip}">🔊 ${esc(label||'اسمع')}</button>`;
}

/* ---------- geometry helpers ---------- */
function dens(poly,step){ // evenly spaced points along a polyline
  const out=[];let carry=0;out.push(poly[0]);
  for(let i=1;i<poly.length;i++){
    const [x0,y0]=poly[i-1],[x1,y1]=poly[i];const d=Math.hypot(x1-x0,y1-y0);if(!d)continue;
    let t=step-carry;
    while(t<=d){out.push([x0+(x1-x0)*t/d,y0+(y1-y0)*t/d]);t+=step}
    carry=(carry+d)%step;
  }
  out.push(poly[poly.length-1]);return out;
}
function plen(poly){let l=0;for(let i=1;i<poly.length;i++)l+=Math.hypot(poly[i][0]-poly[i-1][0],poly[i][1]-poly[i-1][1]);return l}
function bbox(strokes){let a=1e9,b=-1e9,c=1e9,d=-1e9;strokes.forEach(s=>s.forEach(p=>{a=Math.min(a,p[0]);b=Math.max(b,p[0]);c=Math.min(c,p[1]);d=Math.max(d,p[1])}));return {minx:a,maxx:b,miny:c,maxy:d}}
function layout(keys){
  let cur=8;const gl=[];
  keys.forEach(k=>{const st=SK[k];if(!st)return;const bb=bbox(st);const dx=cur-bb.minx;
    gl.push({k,strokes:st.map(s=>s.map(p=>[p[0]+dx,p[1]]))});cur+=(bb.maxx-bb.minx)+(k==='dot'?6:16)});
  return {gl,W:Math.max(40,cur-4)};
}
function keysOfText(txt){ // 'cat' -> sm-c sm-a sm-t ; 'Zayed.' -> cap-Z ...
  const out=[];for(const ch of txt){
    if(/[A-Z]/.test(ch))out.push('cap-'+ch);else if(/[a-z]/.test(ch))out.push('sm-'+ch);else if(ch==='.')out.push('dot');}
  return out;
}
function svgOf(keys,h){
  const lay=layout(keys);const H=150;const w=lay.W;
  let p='';lay.gl.forEach(g=>g.strokes.forEach(s=>{p+='<polyline points="'+s.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')+'" />'}));
  const bb=bbox([].concat(...lay.gl.map(g=>g.strokes)));
  return `<svg class="gsvg" viewBox="${(bb.minx-8).toFixed(0)} ${(bb.miny-8).toFixed(0)} ${(bb.maxx-bb.minx+16).toFixed(0)} ${(bb.maxy-bb.miny+16).toFixed(0)}" style="height:${h||110}px" fill="none" stroke="#3B2E23" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}

/* ---------- difficulty ladder: rises a tiny step with every lesson ---------- */
function cfgFor(n,extra){
  const c={alpha:Math.max(.10,.62-.0135*n),tol:Math.max(11,20-.23*n),cover:.60+.0042*n,
    arrows:n<=10,nums:n<=14,starts:n<=26,dashed:n<=18,guide:true,light:false};
  if(extra&&extra.light){c.alpha*=.55;c.tol=Math.max(10,c.tol-1.5);c.cover+=.03;c.arrows=false;c.nums=false}
  return Object.assign(c,extra||{});
}

/* ---------- tracing / free-writing canvas ---------- */
function Trace(host,spec){
  const cfg=spec.cfg||cfgFor(1);
  const lay=layout(spec.keys||[]);
  const hostW=Math.min(host.clientWidth||320,420);
  const rows=spec.rows||1;
  let s,W,H;
  if(spec.mode==='free'){
    W=hostW; s=hostW/(spec.unitW||300); if(s>1.6)s=1.6; H=Math.round(150*s)*rows+ (rows>1?12:0);
  }else{
    const maxS=spec.keys&&spec.keys.length===1?2.1:2.6;
    s=Math.min(hostW/lay.W,maxS);W=Math.round(lay.W*s);H=Math.round(150*s);
  }
  const dpr=Math.min(window.devicePixelRatio||1,3);
  const wrap=document.createElement('div');wrap.className='wcv';wrap.style.width=W+'px';wrap.style.height=H+'px';
  const cv=document.createElement('canvas');cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';cv.setAttribute('aria-label','مكان الكتابة');
  wrap.appendChild(cv);host.appendChild(wrap);
  const ctx=cv.getContext('2d');ctx.scale(dpr,dpr);
  const inks=[];let cur=null,demo=null,passed=false,fails=0,reveal=false,ok=false,inkLen=0;
  const strokesAll=[];lay.gl.forEach((g,gi)=>g.strokes.forEach(st=>strokesAll.push({gi,pts:st})));
  const samples=lay.gl.map(g=>dens([].concat(...g.strokes.map(st=>dens(st,3.5))),1e9).length?g.strokes.map(st=>dens(st,3.5)):[]);
  const sampFlat=samples.map(sg=>[].concat(...sg));
  const totLen=strokesAll.reduce((a,b)=>a+plen(b.pts),0);

  function rowOff(r){return r*(Math.round(150*s)+12)}
  function lines(){
    for(let r=0;r<rows;r++){
      const o=rowOff(r);ctx.save();ctx.lineWidth=1.2;
      const Y=y=>o+y*s;
      ctx.strokeStyle='rgba(28,176,246,.45)';ctx.setLineDash([2,5]);line(0,Y(20),W,Y(20));
      ctx.setLineDash([6,5]);ctx.strokeStyle='rgba(255,122,26,.55)';line(0,Y(50),W,Y(50));
      ctx.setLineDash([]);ctx.strokeStyle='rgba(224,80,60,.7)';ctx.lineWidth=1.8;line(0,Y(100),W,Y(100));
      ctx.setLineDash([2,5]);ctx.strokeStyle='rgba(28,176,246,.45)';ctx.lineWidth=1.2;line(0,Y(140),W,Y(140));ctx.restore();
    }
  }
  function line(x0,y0,x1,y1){ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke()}
  function path(pts,mul){ctx.beginPath();pts.forEach((p,i)=>{const x=p[0]*s,y=p[1]*s;i?ctx.lineTo(x,y):ctx.moveTo(x,y)})}
  function ghost(alpha,color){
    strokesAll.forEach(st=>{
      ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
      ctx.strokeStyle=color||'rgba(120,96,70,'+alpha+')';ctx.lineWidth=Math.max(12,cfg.tol*s*1.5);path(st.pts);ctx.stroke();
      if(cfg.dashed&&alpha>=.3&&!color){ctx.setLineDash([5,6]);ctx.lineWidth=2;ctx.strokeStyle='rgba(60,40,20,.5)';path(st.pts);ctx.stroke()}
      ctx.restore();
    });
  }
  function hints(){
    let n=0;
    strokesAll.forEach((st,i)=>{
      const p0=st.pts[0];
      if(cfg.starts){ctx.save();ctx.fillStyle='#58CC02';ctx.beginPath();ctx.arc(p0[0]*s,p0[1]*s,Math.max(9,11*Math.min(s,1.4)),0,7);ctx.fill();
        if(cfg.nums&&strokesAll.length>1){ctx.fillStyle='#fff';ctx.font='800 '+Math.round(Math.max(11,13*Math.min(s,1.4)))+'px Thmanyah,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),p0[0]*s,p0[1]*s+1)}ctx.restore()}
      if(cfg.arrows){
        const L=plen(st.pts);if(L<25)return;let acc=0;const half=L*.5;
        for(let k=1;k<st.pts.length;k++){const d=Math.hypot(st.pts[k][0]-st.pts[k-1][0],st.pts[k][1]-st.pts[k-1][1]);if(acc+d>=half){const t=(half-acc)/d;const x=st.pts[k-1][0]+(st.pts[k][0]-st.pts[k-1][0])*t,y=st.pts[k-1][1]+(st.pts[k][1]-st.pts[k-1][1])*t;const a=Math.atan2(st.pts[k][1]-st.pts[k-1][1],st.pts[k][0]-st.pts[k-1][0]);
          ctx.save();ctx.translate(x*s,y*s);ctx.rotate(a);ctx.fillStyle='#FF7A1A';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-6);ctx.lineTo(-5,6);ctx.closePath();ctx.fill();ctx.restore();break}acc+=d}
      }
    });
  }
  function drawInk(){
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=ok?'#2FA84F':'#2B3A67';ctx.lineWidth=Math.max(8,9*Math.min(s,1.3));
    inks.concat(cur?[cur]:[]).forEach(st=>{if(!st.length)return;ctx.beginPath();st.forEach((p,i)=>{const x=p[0]*s,y=p[1]*s;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});if(st.length===1)ctx.lineTo(st[0][0]*s+.1,st[0][1]*s);ctx.stroke()});
    ctx.restore();
  }
  function drawDemo(){
    if(!demo)return;const sp=75;let d=Math.max(0,(performance.now()-demo.t0)/1000*sp);let tip=null;
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#FF7A1A';ctx.lineWidth=Math.max(8,9*Math.min(s,1.3));
    for(let i=0;i<strokesAll.length;i++){
      const st=strokesAll[i].pts,L=plen(st);
      if(d<=0)break;
      const take=Math.min(d,L);ctx.beginPath();ctx.moveTo(st[0][0]*s,st[0][1]*s);let acc=0;
      for(let k=1;k<st.length;k++){const dd=Math.hypot(st[k][0]-st[k-1][0],st[k][1]-st[k-1][1]);
        if(acc+dd<=take){ctx.lineTo(st[k][0]*s,st[k][1]*s);acc+=dd;tip=st[k]}
        else{const t=(take-acc)/dd;tip=[st[k-1][0]+(st[k][0]-st[k-1][0])*t,st[k-1][1]+(st[k][1]-st[k-1][1])*t];ctx.lineTo(tip[0]*s,tip[1]*s);acc=take;break}}
      ctx.stroke();d-=L+22;
    }
    ctx.restore();
    if(tip){ctx.save();ctx.fillStyle='#E0451F';ctx.beginPath();ctx.arc(tip[0]*s,tip[1]*s,7,0,7);ctx.fill();ctx.restore()}
    const total=totLen+22*strokesAll.length;
    if((performance.now()-demo.t0)/1000*sp>=total+10){demo.done=true;if(demo.cb)demo.cb()}
  }
  function draw(){
    ctx.clearRect(0,0,W,H);
    if(spec.mode==='free'){ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);lines();drawInk();return}
    ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);lines();
    const showGhost=spec.mode!=='memory'||reveal;
    if(showGhost)ghost(reveal&&spec.mode==='memory'?.35:cfg.alpha);
    if(showGhost)hints();
    if(passed)ghost(.35,'rgba(88,204,2,.28)');
    if(demo&&!demo.done)drawDemo();else if(demo&&demo.done&&!inks.length){demoStatic()}
    drawInk();
  }
  function demoStatic(){ghost(.5,'rgba(255,122,26,.35)')}
  let raf=0;function loop(){draw();if(demo&&!demo.done)raf=requestAnimationFrame(loop);else raf=0}
  function kick(){if(!raf)raf=requestAnimationFrame(loop)}

  /* pointer events */
  function pos(e){const r=cv.getBoundingClientRect();return [(e.clientX-r.left)/s,(e.clientY-r.top)/s]}
  cv.style.touchAction='none';
  cv.addEventListener('pointerdown',e=>{
    e.preventDefault();try{cv.setPointerCapture(e.pointerId)}catch(_){}
    if(demo&&!demo.done){demo.done=true}
    if(demo)demo=null; stopAudio();
    cur=[pos(e)];draw();
  });
  cv.addEventListener('pointermove',e=>{if(!cur)return;e.preventDefault();const p=pos(e);const l=cur[cur.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])>1.2){cur.push(p);draw()}});
  const up=e=>{if(!cur)return;if(cur.length>1||true){inks.push(cur);inkLen+=plen(cur)}cur=null;passed?0:evaluate();draw();if(spec.onInk)spec.onInk(inkLen)};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('lostpointercapture',e=>{if(cur)up(e)});

  function evaluate(){
    if(spec.mode==='free'){return}
    const tol=cfg.tol;const pts=[];
    inks.forEach(st=>{for(let i=0;i<st.length;i++){pts.push(st[i]);if(i){const a=st[i-1],b=st[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);const k=Math.floor(d/3);for(let j=1;j<=k;j++)pts.push([a[0]+(b[0]-a[0])*j/(k+1),a[1]+(b[1]-a[1])*j/(k+1)])}}});
    if(!pts.length)return;
    let worst=1,allCov=0,allN=0;
    sampFlat.forEach(sm=>{let c=0;sm.forEach(q=>{for(let i=0;i<pts.length;i++){if(Math.hypot(pts[i][0]-q[0],pts[i][1]-q[1])<=tol){c++;break}}});worst=Math.min(worst,sm.length?c/sm.length:1);allCov+=c;allN+=sm.length});
    const flat=[].concat(...sampFlat);let near=0;
    pts.forEach(p=>{for(let i=0;i<flat.length;i++){if(Math.hypot(p[0]-flat[i][0],p[1]-flat[i][1])<=tol*1.9){near++;break}}});
    const prec=near/pts.length;
    const res={cover:worst,prec};
    if(worst>=cfg.cover&&prec>=.55){passed=true;ok=true;if(spec.onResult)spec.onResult({pass:true,fails,res})}
    else if(inkLen>=totLen*.6){fails++;if(spec.mode==='memory'&&fails>=2)reveal=true;if(spec.onResult)spec.onResult({pass:false,fails,res})}
  }
  const api={
    canvas:cv,
    clear(){inks.length=0;cur=null;inkLen=0;passed=false;ok=false;demo=null;draw();if(spec.onInk)spec.onInk(0)},
    watch(cb){if(spec.mode==='free'||!strokesAll.length)return;inks.length=0;inkLen=0;passed=false;ok=false;demo={t0:performance.now(),done:false,cb};kick()},
    get passed(){return passed},get fails(){return fails},get inkLen(){return inkLen},
    destroy(){cancelAnimationFrame(raf);wrap.remove()},
    skeletonPoints(){return strokesAll.map(st=>st.pts.map(p=>[p[0]*s,p[1]*s]))}
  };
  draw();
  return api;
}

/* ---------- state ---------- */
let G=null,TR=null,AUTO=false;
const lessonById=id=>D.lessons.find(l=>l.id===id);
function lessonDone(n){return !!S.done[D.lessons[n-1].id]}
function unlocked(n){return true} /* all lessons open; progress still tracked (Omar, Dec 1) */
function guide(text,clip,pose,en){
  return `<div class="guide"><img src="img/mascot-${pose||'wave'}-t.png" alt="">
  <div class="bubble" ${hasA(clip)?`data-a="play" data-clip="${clip}"`:''}>${esc(text)}${en?`<div class="tinyen" dir="ltr" lang="en">${esc(en)}</div>`:''}
  ${hasA(clip)?`<button class="say" data-a="play" data-clip="${clip}">🔊 اسمع المعلّم</button>`:''}</div></div>`;
}
function topbar(t){return `<div class="topbar"><div class="chip xp">★ <span class="n" id="xpN">${S.xp}</span></div><div class="unit">${esc(t||'الكتابة من تحت الصفر')}</div><div class="chip streak"><a href="../" style="color:inherit;text-decoration:none">🏠</a></div></div>`}
function prog(steps,idx){return `<div class="prog">`+steps.map((s,i)=>`<i class="${i<idx?'on':''}"></i>`).join('')+`</div>`}
function addXP(n){S.xp+=n;save();const el=$('#xpN');if(el)el.textContent=S.xp}
function confetti(){const c=$('#confetti');c.innerHTML='';const cols=['#FF7A1A','#58CC02','#1CB0F6','#FFC800','#A560FF','#FF4B4B'];for(let i=0;i<30;i++){const p=document.createElement('i');p.style.left=Math.random()*100+'%';p.style.background=cols[i%cols.length];p.style.animationDuration=(1.6+Math.random()*1.4)+'s';c.appendChild(p)}setTimeout(()=>c.innerHTML='',3200)}

/* ---------- map ---------- */
function renderMap(){
  stopAudio();if(TR){TR.destroy();TR=null}G=null;
  let h=topbar('الكتابة من تحت الصفر')+`<div class="stage"><div class="wmap-head"><div class="big-pen">✏️</div><h1>الكتابة من تحت الصفر</h1><p>من أول خط لحد ما تكتب رسالة بنفسك. خطوة خطوة.</p></div>`;
  D.levels.forEach(lv=>{
    const ls=D.lessons.filter(l=>l.level===lv.n);const done=ls.filter(l=>S.done[l.id]).length;
    h+=`<div class="wlevel"><div class="wlv-head"><div class="wlv-n">${lv.n}</div><div><div class="wlv-t">${esc(lv.title)}</div><div class="wlv-s">${esc(lv.sub)} · ${done}/${ls.length}</div></div></div><div class="wnodes">`;
    ls.forEach(l=>{const dn=!!S.done[l.id];const un=unlocked(l.n);
      h+=`<button class="wnode ${dn?'done':''} ${un?'':'locked'}" data-a="open" data-id="${l.id}" ${un?'':'aria-disabled="true"'} aria-label="درس ${l.n}"><b>${l.n}</b><small>${dn?'✓':(un?'▶':'🔒')}</small></button>`});
    h+=`</div></div>`;
  });
  h+=`<div class="wnote">كل رسمك وكتابتك بتفضل على جهازك بس. مفيش حاجة بتترفع.</div></div>`;
  app.innerHTML=h;
}

/* ---------- lesson runner ---------- */
function startLesson(id,at){
  const L=lessonById(id);if(!L)return;
  if(!unlocked(L.n)){toast('خلّص الدرس اللي قبله الأول');return}
  G={L,steps:L.steps,idx:at||0,passN:0,skipN:0,xp0:S.xp,cfg:cfgFor(L.n)};
  location.hash='#/l/'+id;
  renderStep();
}
function renderStep(){
  stopAudio();if(TR){TR.destroy();TR=null}
  const st=G.steps[G.idx];const L=G.L;
  let h=topbar('درس '+L.n+': '+L.title)+`<div class="stage">`+prog(G.steps,G.idx);
  const nextLabel=G.idx===G.steps.length-1?'خلّصنا ✓':'كمّل';
  const cfg=cfgFor(L.n,st.cfg);
  if(st.review)h+=`<div class="wtag rv">مراجعة</div>`;
  let after='';
  switch(st.t){
    case 'intro':
      h+=guide(st.ar,st.clip,'wave',st.en)+(st.img?`<div class="card"><img class="word" src="img/${st.img}.png" alt=""></div>`:'')+`<button class="btn green" data-a="next">يلا نبدأ</button>`;break;
    case 'learn':
      h+=guide(st.ar,st.clip,'think')+(st.points?`<div class="card wpts">${st.points.map(p=>`<div class="wpt"><b dir="ltr" lang="en">${esc(p.en)}</b><span>${esc(p.ar)}</span></div>`).join('')}</div>`:'')+`<button class="btn green" data-a="next">${nextLabel}</button>`;break;
    case 'watch': case 'trace': case 'memory':
      h+=guide(st.ar,st.clip,st.t==='watch'?'wave':'think',st.en)+(st.hear?`<div style="text-align:center;margin:-6px 0 10px">${hearBtn(st.hear,'اسمع الكلمة')}</div>`:'')+
        `<div class="card wcard"><div id="cvhost"></div>${st.label?`<div class="wlab" dir="ltr" lang="en">${esc(st.label)}</div>`:''}
        <div class="wbtns"><button class="wb" data-a="watch">▶ شاهد</button><button class="wb" data-a="clear">🧽 امسح</button></div><div class="wfb" id="wfb" aria-live="polite"></div></div>
        <button class="btn green" id="nextb" data-a="next" ${st.t==='watch'?'':'disabled'}>${nextLabel}</button>
        <button class="btn ghost wskip" data-a="skip">تخطي ⏭</button>`;break;
    case 'free':
      h+=guide(st.ar,st.clip,'think',st.en)+
        `<div class="card wcard">${st.model?`<div class="wmodel" dir="ltr" lang="en">${esc(st.model)}</div>`:''}${st.img?`<img class="wimg" src="img/${st.img}.png" alt="">`:''}<div id="cvhost"></div>
        <div class="wbtns"><button class="wb" data-a="clear">🧽 امسح</button></div></div>
        <button class="btn green" id="nextb" data-a="next" disabled>${st.done||'كمّلت'}</button>
        <button class="btn ghost wskip" data-a="skip">تخطي ⏭</button>`;break;
    case 'pair':
      h+=guide(st.ar,st.clip,'wave')+`<div class="card wpair"><div class="wp">${svgOf(['cap-'+st.k.toUpperCase()],120)}<small>كبير</small></div><div class="wp">${svgOf(['sm-'+st.k.toLowerCase()],120)}<small>صغير</small></div></div><div class="wlab" dir="ltr" lang="en" style="text-align:center">${st.k.toUpperCase()}${st.k.toLowerCase()}</div><button class="btn green" data-a="next">${nextLabel}</button>`;break;
    case 'pick':
      h+=guide(st.ar,st.clip,'think',st.en)+`<div class="card" style="text-align:center">${st.show?`<div class="wshow">${st.show.svg?svgOf(st.show.svg,130):''}${st.show.text?`<div class="wbig" dir="ltr" lang="en">${esc(st.show.text)}</div>`:''}${st.show.hear?hearBtn(st.show.hear,'اسمع'):''}</div>`:''}</div>
        <div class="opts wopts">${st.opts.map((o,i)=>`<button class="opt wopt" data-a="pick" data-i="${i}">${o.svg?svgOf(o.svg,70):`<span class="w" dir="${o.rtl?'rtl':'ltr'}" lang="${o.rtl?'ar':'en'}">${esc(o.text)}</span>`}</button>`).join('')}</div><div class="wfb" id="wfb" aria-live="polite"></div>
        <button class="btn green" id="nextb" data-a="next" disabled>${nextLabel}</button>
        <button class="btn ghost wskip" data-a="skip">تخطي ⏭</button>`;break;
    case 'tiles':
      h+=guide(st.ar,st.clip,'think',st.en)+`<div class="card"><div class="wtarget" id="wtarget" dir="ltr" lang="en"></div><div class="wtiles" id="wtiles" dir="ltr" lang="en"></div></div><div class="wfb" id="wfb" aria-live="polite"></div>
        <div class="wbtns" style="margin:6px 0"><button class="wb" data-a="tclear">🧽 امسح</button></div>
        <button class="btn green" id="nextb" data-a="next" disabled>${nextLabel}</button>
        <button class="btn ghost wskip" data-a="skip">تخطي ⏭</button>`;break;
    case 'model':
      h+=guide(st.ar,st.clip,'wave')+`<div class="card wmodelc"><div class="wmt" dir="ltr" lang="en">${st.lines.map(l=>`<p>${l.en.replace(/\*\*(.+?)\*\*/g,'<mark>$1</mark>')}</p>${l.ar?`<p class="wmar" dir="rtl" lang="ar">${esc(l.ar)}</p>`:''}`).join('')}</div>${st.mclip?hearBtn(st.mclip,'اسمع النص'):''}</div>
        ${st.notes?`<div class="card wpts">${st.notes.map(p=>`<div class="wpt"><b dir="ltr" lang="en">${esc(p.en)}</b><span>${esc(p.ar)}</span></div>`).join('')}</div>`:''}<button class="btn green" data-a="next">${nextLabel}</button>`;break;
    case 'bank':
      h+=guide(st.ar,st.clip,'think')+`<div class="card wpts">${st.items.map(p=>`<div class="wpt"><b dir="ltr" lang="en">${esc(p.en)}</b><span>${esc(p.ar)}</span></div>`).join('')}</div><button class="btn green" data-a="next">${nextLabel}</button>`;break;
    case 'type':
      h+=guide(st.ar,st.clip,'think',st.en)+
        (st.prompt?`<div class="card wprompt" dir="ltr" lang="en">${esc(st.prompt)}</div>`:'')+
        `<div class="card"><textarea id="wta" class="wta" dir="ltr" lang="en" rows="${st.rows||4}" placeholder="${esc(st.ph||'اكتب هنا بالإنجليزي')}" spellcheck="false" autocapitalize="off" autocomplete="off">${esc(S.typed[L.id+':'+G.idx]||'')}</textarea><div class="wcount" id="wcount"></div>
        <div class="wchk" id="wchk"></div></div>
        <div class="wbtns" style="margin:6px 0"><button class="wb" data-a="review">✅ راجع كتابتي</button><button class="wb" data-a="sample">👀 شوف النموذج</button></div><div id="wsample"></div>
        <button class="btn green" id="nextb" data-a="next" disabled>${nextLabel}</button>
        <button class="btn ghost wskip" data-a="skip">تخطي ⏭</button>`;break;
    case 'win': {
      const stars=Math.max(1,3-Math.floor(G.skipN/2));
      h+=`<div class="win"><img class="mascot" src="img/mascot-win-t.png" alt=""><h2>برافو! خلّصت الدرس ${L.n}</h2><div class="wstars">${'⭐'.repeat(stars)}</div><div class="xp-box">+${st.xp||20} نقطة</div>${L.n<D.lessons.length?'':'<p>خلّصت الكورس كله!</p>'}</div><button class="btn green" data-a="finish">كمّل</button>`;break}
  }
  h+=`</div>`;
  app.innerHTML=h;window.scrollTo(0,0);
  initStep(st,cfg);
  if(st.clip&&AUTO&&st.t!=='win')setTimeout(()=>{if(G&&G.steps[G.idx]===st)playClip(st.clip,true)},350);
}
function initStep(st,cfg){
  const nb=$('#nextb'),fb=$('#wfb');
  if(st.t==='watch'||st.t==='trace'||st.t==='memory'){
    const keys=st.keys||keysOfText(st.text||'');
    TR=Trace($('#cvhost'),{keys,mode:st.t==='memory'?'memory':'trace',cfg,
      onResult:r=>{if(r.pass){fb.textContent='برافو! ⭐';fb.className='wfb ok';if(nb)nb.disabled=false;G.passN++;addXP(2);playTone(true)}
        else{fb.textContent=r.fails>=2?'مفيش مشكلة. تقدر تكمّل أو تجرّب تاني.':'قرّب من الخط الفاتح وجرّب تاني.';fb.className='wfb try';if(r.fails>=2&&nb)nb.disabled=false;playTone(false)}}});
    if(st.t==='watch'||st.autoWatch)setTimeout(()=>TR&&TR.watch(),500);
  }else if(st.t==='free'){
    TR=Trace($('#cvhost'),{keys:[],mode:'free',rows:st.rows||1,unitW:st.unitW||300,cfg,onInk:n=>{if(nb)nb.disabled=n<30}});
  }else if(st.t==='pick'){
    G.pickDone=false;
  }else if(st.t==='tiles'){
    tilesInit(st);
  }else if(st.t==='type'){
    typeInit(st);
  }
}
let _ac=null;
function playTone(ok){try{_ac=_ac||new (window.AudioContext||window.webkitAudioContext)();const o=_ac.createOscillator(),g=_ac.createGain();o.connect(g);g.connect(_ac.destination);o.type='sine';o.frequency.value=ok?660:300;g.gain.value=.05;o.start();o.frequency.linearRampToValueAtTime(ok?990:260,_ac.currentTime+.18);o.stop(_ac.currentTime+.2)}catch(e){}}

/* tiles: tap words to build the sentence */
function shuf(a,seed){const r=a.slice();let x=seed||7;for(let i=r.length-1;i>0;i--){x=(x*9301+49297)%233280;const j=Math.floor(x/233280*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r}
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
/* typed writing with automatic checklist */
function checkText(txt,rules){
  const t=txt.trim();const words=t?t.split(/\s+/):[];const sents=t.split(/(?<=[.!?])\s+/).filter(Boolean);
  const res=[];
  rules.forEach(r=>{let ok=false;
    switch(r.k){
      case 'cap':ok=sents.length>0&&sents.every(s=>/^[A-Z]/.test(s.trim()));break;
      case 'end':ok=sents.length>0&&sents.every(s=>/[.!?]$/.test(s.trim()));break;
      case 'q':ok=/\?/.test(t);break;
      case 'words':ok=words.length>=r.n;break;
      case 'sents':ok=sents.length>=r.n;break;
      case 'has':ok=r.w.some(w=>new RegExp('\\b'+w+'\\b','i').test(t));break;
      case 'hasall':ok=r.w.every(w=>new RegExp('\\b'+w+'\\b','i').test(t));break;
      case 'I':ok=!/\bi\b/.test(t.replace(/\bI\b/g,''))||!/(^|[\s,.])i(?=[\s,.!?]|$)/.test(t);break;
      case 'greet':ok=/^(dear|hi|hello)\b/i.test(t);break;
      case 'sign':ok=/(best wishes|regards|love|yours|thanks|bye|see you)/i.test(t);break;
      case 'ed':ok=/\b\w+ed\b|\b(went|saw|had|was|were|did|made|came|got|ate|took|met|told)\b/i.test(t);break;
      case 'comma':ok=/,/.test(t);break;
    }
    res.push({id:r.id,ar:r.ar,ok,auto:true});
  });
  return {words:words.length,res};
}
function typeInit(st){
  const ta=$('#wta'),cnt=$('#wcount'),nb=$('#nextb'),ck=$('#wchk');
  const min=st.min||1;
  function upd(){const t=ta.value;S.typed[G.L.id+':'+G.idx]=t;save();const w=t.trim()?t.trim().split(/\s+/).length:0;cnt.textContent=w+' '+(w===1?'كلمة':w===2?'كلمتين':(w>=3&&w<=10?'كلمات':'كلمة'))+(st.min?' (المطلوب '+st.min+' على الأقل)':'');if(w>=min&&nb)nb.disabled=false}
  ta.addEventListener('input',upd);upd();
  ck.innerHTML=st.rules.map(r=>`<label class="wrule"><input type="checkbox" data-id="${r.id}"><span>${esc(r.ar)}</span><i class="wres" id="r-${r.id}"></i></label>`).join('');
  G.type={st};
}

/* ---------- events ---------- */
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-a]');if(!el)return;
  const a=el.dataset.a;
  if(a==='play'){e.stopPropagation();playClip(el.dataset.clip);return}
  if(a==='open'){if(el.classList.contains('locked')){toast('خلّص الدرس اللي قبله الأول');return}AUTO=true;startLesson(el.dataset.id);return}
  if(!G||!G.steps)return;
  const st=G.steps[G.idx];
  if(a==='next'){if(el.disabled)return;go(1);return}
  if(a==='skip'){G.skipN++;S.skip++;save();go(1);return}
  if(a==='watch'){if(TR)TR.watch();return}
  if(a==='clear'){if(TR){TR.clear();const fb=$('#wfb');if(fb){fb.textContent='';fb.className='wfb'}}return}
  if(a==='finish'){S.done[G.L.id]=true;addXP(G.steps[G.idx].xp||20);save();confetti();setTimeout(()=>{G=null;location.hash='#/map';renderMap()},900);return}
  if(a==='pick'){
    if(G.pickDone)return;const i=+el.dataset.i;const ok=st.opts[i].ok;const fb=$('#wfb');
    if(ok){G.pickDone=true;el.classList.add('right');fb.textContent=st.good||'صح! ⭐';fb.className='wfb ok';$('#nextb').disabled=false;addXP(2);playTone(true)}
    else{el.classList.add('wrong');el.disabled=true;fb.textContent=st.bad||'لأ، جرّب تاني.';fb.className='wfb try';playTone(false);G.wrongN=(G.wrongN||0)+1;if(G.wrongN>=2)$('#nextb').disabled=false}
    return;
  }
  if(a==='tile'){G.tiles.order.push(+el.dataset.i);G.tiles.draw();return}
  if(a==='tclear'){G.tiles.order.length=0;G.tiles.draw();$('#wfb').textContent='';return}
  if(a==='review'){
    const ta=$('#wta');const r=checkText(ta.value,st.rules);
    r.res.forEach(x=>{const m=$('#r-'+x.id);if(m){m.textContent=x.ok?'✓':'✗';m.className='wres '+(x.ok?'ok':'no');const cb=m.parentElement.querySelector('input');if(cb&&x.ok)cb.checked=true}});
    const fb=$('#wsample');fb.innerHTML='';return;
  }
  if(a==='sample'){const w=$('#wsample');w.innerHTML=`<div class="card wsamp"><div class="wlab2">نموذج للمقارنة:</div><div dir="ltr" lang="en">${esc(st.sample||'')}</div>${st.sclip?hearBtn(st.sclip,'اسمع النموذج'):''}</div>`;return}
});
function go(d){
  G.idx+=d;if(G.idx<0)G.idx=0;if(G.idx>=G.steps.length)G.idx=G.steps.length-1;
  G.wrongN=0;renderStep();
}
window.addEventListener('hashchange',()=>{if(location.hash==='#/map'||!location.hash)renderMap()});
window.__zw={G:()=>G,TR:()=>TR,S,renderMap,startLesson,go};
if(SHOT||/auto=1/.test(location.search)){}
renderMap();
