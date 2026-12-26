{
/* Denomination: a bet is a number of credits, and a credit is worth 1, 2, 5 or 25 cents. Every prize is a
   multiple of the bet, so wins, bonuses and jackpots all scale with it and the odds stay the same. */
const DENS=[1,2,5,25,100];let den=1,cred=10;
const fmt=(c,d)=>'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:2});
const short=c=>c>=1e8?tiny(c):fmt(c,c>=1e4&&Math.round(c)%100==0?0:2),coinText=c=>tiny(c)||(c>=1e5&&c%1e5==0?'$'+c/1e5+'K':c<100?c+'¢':fmt(c,c%100?2:0));
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const DENOM=.01,BETS=[10,25,50,75,100],money=c=>c>=1e8?fmt(Math.round(c/100)*100,0):fmt(c,2),round=x=>Math.floor(x+Math.random());
const cap=s=>s[0]+s.slice(1).toLowerCase();
let bal=0,bet=10,busy=false,muted=false,force=null,skippable=false,skip=false,hurry=()=>{};

/* ---------- sound ---------- */
let ac,nb,seq=0;
// In Dandito's Casino the lobby frames this page: go quiet while the player is elsewhere, and report the balance.
const inLobby=parent!==window&&window.name=='dandito-lobby';let away=false;addEventListener('message',e=>{if(!inLobby||e.source!==parent)return;if(e.data=='lobby-key')playKey();if(e.data=='lobby-hide'){away=true;ac&&ac.suspend()}if(e.data=='lobby-show'){away=false;ac&&ac.resume()}if(Number.isFinite(e.data?.add)){bal+=e.data.add;ui()}});
const tellEvent=(ev,n=0)=>{if(inLobby)parent.postMessage({ev,n},'*')}; // deposit, spin, cash: the lobby keeps score
const tellLobby=()=>{if(inLobby)parent.postMessage({balance:bal,busy},'*')};
const wake=()=>{try{ac||=new(window.AudioContext||window.webkitAudioContext)();if(ac.state!='running')ac.resume()}catch{}};
['touchend','click','keydown'].forEach(e=>addEventListener(e,wake,true));
function tone(f,t=0,d=.15,type='triangle',vol=.1,to){if(muted||away||!ac)return;const o=ac.createOscillator(),v=ac.createGain(),s=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);v.gain.setValueAtTime(vol,s);v.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(v).connect(ac.destination);o.start(s);o.stop(s+d)}
function noise(t=0,d=.3,f=800,vol=.2,to=f,type='bandpass'){if(muted||away||!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const b=nb.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
 const n=ac.createBufferSource(),q=ac.createBiquadFilter(),v=ac.createGain(),s=ac.currentTime+t;n.buffer=nb;n.loop=true;q.type=type;q.frequency.setValueAtTime(f,s);q.frequency.exponentialRampToValueAtTime(to,s+d);v.gain.setValueAtTime(vol,s);v.gain.exponentialRampToValueAtTime(.001,s+d);n.connect(q).connect(v).connect(ac.destination);n.start(s);n.stop(s+d)}
function meow(p=1,d=.55,t=0){if(muted||away||!ac)return;const o=ac.createOscillator(),q=ac.createBiquadFilter(),v=ac.createGain(),s=ac.currentTime+t;o.type='sawtooth';o.frequency.setValueAtTime(420*p,s);o.frequency.linearRampToValueAtTime(760*p,s+d*.35);o.frequency.linearRampToValueAtTime(390*p,s+d);q.type='bandpass';q.Q.value=4;q.frequency.setValueAtTime(700,s);q.frequency.linearRampToValueAtTime(2100,s+d*.4);q.frequency.linearRampToValueAtTime(800,s+d);v.gain.setValueAtTime(.001,s);v.gain.linearRampToValueAtTime(.32,s+d*.2);v.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(q).connect(v).connect(ac.destination);o.start(s);o.stop(s+d)}
const st=n=>262*2**(n/12),pluck=(n,t=0,v=.12)=>{tone(st(n),t,.25,'triangle',v);tone(st(n+12),t,.08,'sine',v*.4)};
const MAJ=[0,2,4,7,9,12,14,16,19,21,24];
const snd={land:x=>tone(190+x*14,0,.07,'sine',.13,110),munch:n=>{for(let i=0;i<3;i++)noise(i*.09,.06,1100+n*160,.22);pluck(MAJ[Math.min(10,n+2)],.02,.15)},
 smash:()=>{noise(0,.35,5200,.4,1500,'highpass');for(let i=0;i<7;i++)tone(1900+Math.random()*2600,i*.03,.16,'sine',.05)},clang:()=>{[320,497,743,1180].forEach(f=>tone(f,0,1,'square',.05));noise(0,.12,300,.6,80,'lowpass')},
 poof:()=>noise(0,.5,900,.4,200),splash:()=>noise(0,.6,2400,.35,500),achoo:()=>{meow(1.3,.25);noise(.3,.45,2600,.5,700)},whoosh:()=>noise(0,.5,400,.3,2800),
 tin:n=>{tone(st(12+n*4),0,.5,'square',.05);tone(st(24+n*4),.04,.5,'sine',.1)},tense:d=>{for(let i=0;i<d*10;i++)tone(st(i*.7),i/10,.08,'triangle',.08)},
 creak:()=>{tone(130,0,.7,'sawtooth',.06,210);tone(196,.3,.5,'sawtooth',.04,150)},bell:n=>{tone(st(28+n*3),0,.7,'sine',.14);tone(st(40+n*3),0,.35,'sine',.06)},
 fan:()=>[0,4,7,12,7,12,16,19,24].forEach((n,i)=>{pluck(n,i*.12,.17);tone(st(n-12),i*.12,.2,'square',.03)}),grow:()=>{tone(80,0,.6,'sawtooth',.1,240);noise(0,.4,200,.3,90,'lowpass')},cash:()=>{for(let i=0;i<18;i++)tone(1700+Math.random()*1500,i*.05,.09,'triangle',.06)}};
// Three original loops: a scramble, a waddle and a tiptoe. -1 is a rest.
const _=-1,SONG={zoom:{ms:92,m:[12,14,16,_,19,_,16,14,12,_,9,_,12,14,_,_,12,14,16,_,21,_,19,16,14,_,16,_,12,_,_,_],b:[0,7,-3,4,0,7,2,7],hat:1},
 chonk:{ms:150,m:[0,_,_,4,_,_,7,_,5,_,_,2,_,_,_,_,0,_,_,4,_,_,9,_,7,_,_,4,_,2,0,_],b:[-12,-5,-12,-5,-10,-3,-12,-5],hat:0},
 heist:{ms:165,m:[_,_,0,_,3,_,_,2,_,_,0,_,-1,_,_,_,_,_,0,_,3,_,_,6,_,5,_,3,_,2,_,_],b:[-12,-9,-7,-6,-7,-9,-12,-13],hat:0}};
function music(k){clearInterval(seq);seq=0;if(!k)return;const s=SONG[k];let i=0;seq=setInterval(()=>{if(document.hidden||away)return;const n=s.m[i%32];if(n!=_)pluck(n,0,.08);if(i%4==0)tone(st(s.b[(i/4|0)%8]),0,s.ms*.003,k=='chonk'?'sawtooth':'triangle',k=='chonk'?.06:.16);if(s.hat||i%4==2)noise(0,.025,7000,.05);i++},s.ms)}

/* ---------- particles ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let P=[],W,H,run=false;
const size=()=>{const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)};addEventListener('resize',size);size();
const mid=el=>{const b=el.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2,b.width,b.height]};
function add(p){if(calm||P.length>650)return;P.push({l:1,a:Math.random()*6,g:.3,...p});if(!run){run=true;cv.style.display='block';requestAnimationFrame(loop)}}
const burst=(x,y,n,cols,v=6,o={})=>{for(let i=0;i<n;i++){const a=Math.random()*6.3,s=v*(.3+Math.random());add({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.up??2),d:(o.d??.03)*(.7+Math.random()*.6),s:(o.s??5)*(.6+Math.random()*.8),c:cols[Math.random()*cols.length|0],k:o.k||0,g:o.g??.3})}};
const coins=n=>{for(let i=0;i<n;i++)add({x:Math.random()*W,y:-20-Math.random()*220,vx:Math.random()*2-1,vy:2+Math.random()*3,g:.12,d:.006,s:8+Math.random()*6,c:'#ffd257',k:1})};
function loop(){cx.clearRect(0,0,W,H);P=P.filter(p=>(p.l-=p.d)>0&&p.y<H+40);
 for(const p of P){p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.a+=.15;cx.globalAlpha=Math.min(1,p.l*(p.k==2?.7:2));cx.fillStyle=p.c;cx.beginPath();
  if(p.k==1){cx.ellipse(p.x,p.y,Math.abs(Math.cos(p.a))*p.s+1,p.s,0,0,7);cx.fill();cx.strokeStyle='#a86a00';cx.lineWidth=2;cx.stroke()}
  else if(p.k==3){cx.moveTo(p.x+Math.cos(p.a)*p.s,p.y+Math.sin(p.a)*p.s);cx.lineTo(p.x+Math.cos(p.a+2)*p.s,p.y+Math.sin(p.a+2)*p.s);cx.lineTo(p.x+Math.cos(p.a+4)*p.s,p.y+Math.sin(p.a+4)*p.s);cx.fill()}
  else{cx.arc(p.x,p.y,p.k==2?p.s*(2-p.l):p.s*p.l+.5,0,7);cx.fill()}}
 cx.globalAlpha=1;if(P.length)requestAnimationFrame(loop);else{run=false;cx.clearRect(0,0,W,H);cv.style.display='none'}}
const shake=(a=6,d=400)=>calm||$('world').firstElementChild.animate([...Array(9)].map((_,i)=>({transform:`translate(${(i%2?1:-1)*a*(1-i/8)}px,${(i%3-1)*a*.6*(1-i/8)}px)`})),{duration:d});

/* ---------- timing ---------- */
const live=new Set(),grid=$('grid');
const anim=(el,k,o)=>{const a=el.animate(k,o);live.add(a);const f=a.finished.catch(()=>{}).then(()=>live.delete(a));if(skip)a.finish();return f};
const pause=ms=>new Promise(r=>{if(skip)return r();const t=setTimeout(r,ms);hurry=()=>{skip=true;grid.classList.add('fast');clearTimeout(t);live.forEach(a=>a.finish());r()}});
const canSkip=on=>{skippable=on;if(on){skip=false;grid.classList.remove('fast')}ui()};
// Special moments can't be hurried: drop any skip already pressed and switch the button off
const lock=()=>{skip=false;hurry=()=>{};grid.classList.remove('fast');canSkip(false)};
async function count(el,from,to,D,pre=''){const t0=performance.now();for(;;){const p=skip||!D?1:Math.min(1,(performance.now()-t0)/D);el.textContent=pre+money(from+(to-from)*(1-(1-p)**2));if(p==1)return;await new Promise(r=>requestAnimationFrame(r))}}

/* ---------- cat and counter ---------- */
let coat='The real Eevee';try{coat=localStorage.getItem('cc-coat')||coat;PHOTO=localStorage.getItem('cc-photo')||'';if(!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]*$/.test(PHOTO))PHOTO=''}catch{}
const cat=$('cat'),SPOT={milk:12,flour:31,pan:69,pepper:88},items={};
for(const k in SPOT){const d=document.createElement('div');d.className='item';d.style.left=SPOT[k]+'%';d.innerHTML=ITEM[k];$('scene').append(d);items[k]=d}
function dress(){document.documentElement.style.cssText=coatVars(COATS[coat]?coat:coat='The real Eevee');REAL=coat=='The real Eevee';cat.innerHTML=catSit()+'<b class="plate">Eevee</b>'}
dress();
async function goTo(pct,ms=450){if(skip)cat.style.transition='none';cat.classList.add('walk');cat.style.left=pct+'%';await pause(ms);cat.classList.remove('walk');cat.style.transition=''}
async function stroll(k,push){ // stand beside the item, then pat it or shove it
 const s=SPOT[k],right=s<50;await goTo(right?s+18:s-18);cat.classList.add('wide');await pause(push?260:120);
 const sw=right?'swL':'swR';cat.classList.add(sw);tone(300,0,.08,'triangle',.12);items[k].classList.add('wob');await pause(push?330:240);cat.classList.remove(sw);
 if(!push){await pause(260);items[k].classList.remove('wob');cat.classList.remove('wide')}return sw}

/* ---------- board ---------- */
let T=Array(SIZE).fill(null);
const art=s=>`<i>${typeof s=='number'?ART[FOOD[s][0]]:s.t?ART.treat+`<b class="lab">${short(s.t*bet)}</b>`:ART[s]}</i>`;
function mk(s,x,y){const d=document.createElement('div');d.className='tile';d.style.setProperty('--x',x);d.style.setProperty('--y',y);d.innerHTML=art(s);grid.append(d);return d}
const put=(d,i)=>{d.style.setProperty('--x',i%X);d.style.setProperty('--y',i/X|0)};
const at=i=>{const b=grid.getBoundingClientRect(),c=b.width/X;return[b.x+(i%X+.5)*c,b.y+((i/X|0)+.5)*c,c]};
const wipe=()=>{T.forEach(d=>d&&d.remove());T=Array(SIZE).fill(null)};
async function dropBoard(G,tease){
 const old=T;old.forEach((d,i)=>{if(d){d.style.setProperty('--y',Y+(i/X|0)+1);setTimeout(()=>d.remove(),360)}});if(old.some(Boolean))await pause(190);
 T=Array(SIZE).fill(null);let tins=0;
 for(let x=0;x<X;x++){let lane;
  if(tease&&tins>=2)lock();
  if(tease&&tins==2){lane=document.createElement('div');lane.className='lane';lane.style.left=`calc(var(--c)*${x})`;grid.append(lane);cat.classList.add('wide');snd.tense(.9);await pause(900);lane.remove()}
  for(let y=0;y<Y;y++){const i=y*X+x;T[i]=mk(G[i],x,y-Y-1)}
  grid.offsetHeight;for(let y=0;y<Y;y++){const i=y*X+x;T[i].style.transitionDelay=skip?'':(Y-1-y)*22+'ms';put(T[i],i)}
  await pause(75);snd.land(x);
  if(tease)for(let y=0;y<Y;y++)if(G[y*X+x]==='T'){tins++;await pause(230);snd.tin(tins);T[y*X+x].classList.add('tin');const[a,b]=at(y*X+x);burst(a,b,14,['#ffd257','#fff','#d3263a'],5)}}
 await pause(300);T.forEach(d=>d.style.transitionDelay='');cat.classList.remove('wide')}
async function fall(gone,G,block){
 for(let x=0;x<X;x++){const slot=[],keep=[];for(let y=0;y<Y;y++){const i=y*X+x;if(!block.has(i)){slot.push(i);if(!gone.has(i))keep.push(T[i]);else T[i]?.remove()}}
  const need=slot.length-keep.length;for(let k=0;k<need;k++)keep.splice(k,0,mk(G[slot[k]],x,k-need-.3));
  if(need)grid.offsetHeight;slot.forEach((i,k)=>{T[i]=keep[k];put(T[i],i)})}
 await pause(330);snd.land(3)}
const CRUMB=['#ff9d86','#58b0f0','#ffc21f','#b8602a','#ec3b2f','#fff'];
// the win before its multiplier; small ones can be a fraction of a cent, so keep the decimals
const raw=c=>c<100?+c.toFixed(2)+'¢':money(c);
let shown=0; // running total on screen, in credits
async function replay(steps,o={}){
 const block=o.block||new Set();
 for(const s of steps){const hot=new Set(s.cl.flatMap(c=>c.cells));T.forEach((d,i)=>d&&d.classList.toggle('win',hot.has(i)));T.forEach((d,i)=>d&&d.classList.toggle('dim',!hot.has(i)));
  if(o.combo&&s.n*o.combo>1)$('bar').innerHTML=`Combo <b>×${s.n*o.combo}</b>`;
  let sum=0;for(const c of s.cl){const v=c.pay*c.m*bet;sum+=v;const pts=c.cells.map(at),e=document.createElement('b');e.className='pay';if(c.m>1)e.innerHTML=`<small>${raw(c.pay*bet)} × ${c.m}</small>${money(v)}`;else e.textContent=money(v);const g=grid.getBoundingClientRect();
   e.style.left=Math.max(g.width*.17,Math.min(g.width*.83,pts.reduce((a,p)=>a+p[0],0)/pts.length-g.x))+'px';e.style.top=pts.reduce((a,p)=>a+p[1],0)/pts.length-g.y+'px';grid.append(e);e.animate([{transform:'scale(.3)'},{transform:'scale(1.15)',offset:.2},{transform:'none',offset:.3},{transform:'translateY(-12px)',opacity:1,offset:.8},{transform:'translateY(-26px)',opacity:0}],{duration:skip?1:s.cl.some(c=>c.m>1)?1500:1150}).finished.then(()=>e.remove(),()=>e.remove())}
  snd.munch(s.n);if(o.nom)o.nom(s);const from=shown;shown+=sum;count($('info'),from,shown,350,o.pre||'Win ');await pause(s.cl.some(c=>c.m>1)?900:560);
  s.gone.forEach(i=>{T[i]?.classList.add('gone');const[a,b]=at(i);if(!skip)burst(a,b,5,[CRUMB[s.cl[0].s],'#fff4dc'],4)});await pause(170);
  T.forEach(d=>d&&d.classList.remove('win','dim'));if(o.marks)drawMarks(s.marks);await fall(s.gone,s.G,block)}
}

/* ---------- things the cat knocks off ---------- */
const SAY={milk:'Milk spill! Wild milk',flour:'Flour bomb! One food for all',pan:'Frying pan! This spin pays ×5',pepper:'Pepper! The sneeze sorts the food'};
async function knock(sw,after){
 const k=sw.kind,sws=await stroll(k,true),it=items[k],[ix,iy,iw,ih]=mid(it);it.classList.remove('wob');cat.classList.add(sws);meow(1.1,.3);await pause(90);
 const tgt=k=='pan'||k=='pepper'?at(14).map((v,j)=>j?v:grid.getBoundingClientRect().x+grid.clientWidth/2):at(sw.cells[k=='flour'?4:0]??14),g=document.createElement('div');
 g.className='ghost';g.innerHTML=ITEM[k];g.style.cssText=`left:${ix-iw/2}px;top:${iy-ih/2}px;width:${iw}px;height:${ih}px`;document.body.append(g);it.style.visibility='hidden';
 const dx=tgt[0]-ix,dy=tgt[1]-iy,z=k=='pan'?2.6:1.25;tone(900,0,.55,'sine',.07,200);
 await anim(g,[{transform:'none'},{transform:`translate(${dx*.3}px,-26px) rotate(${dx>0?60:-60}deg)`,offset:.3,easing:'ease-in'},{transform:`translate(${dx}px,${dy}px) rotate(${dx>0?200:-200}deg) scale(${z})`}],{duration:620});
 cat.classList.remove(sws);g.remove();$('bar').textContent=SAY[k];const[tx,ty]=tgt;shake(9,350);
 const swap=i=>{T[i].innerHTML=art(after[i]);T[i].classList.remove('pop');T[i].offsetWidth;T[i].classList.add('pop')};
 if(k=='milk'){snd.smash();snd.splash();burst(tx,ty,60,['#fff','#e3f1fb'],10,{s:8});burst(tx,ty,16,['#bfe3f7'],9,{k:3,s:9});for(const i of sw.cells){swap(i);await pause(70)}}
 if(k=='flour'){snd.poof();burst(tx,ty,50,['#fff','#f7ecd2'],5,{k:2,s:22,g:-.01,d:.016,up:0});await pause(260);sw.cells.forEach(swap)}
 if(k=='pepper'){snd.poof();burst(tx,ty,60,['#4a3428','#8a6a50','#c9b59d'],6,{k:2,s:12,g:-.01,d:.015,up:0});cat.classList.add('sneeze');await pause(420);snd.achoo();await pause(280);
  const from=new Map();sw.cells.forEach(i=>{const s=sw.before[i];(from.get(s)||from.set(s,[]).get(s)).push(T[i])});sw.cells.forEach(i=>{T[i]=from.get(after[i]).pop()});sw.cells.forEach(i=>put(T[i],i));await pause(520);cat.classList.remove('sneeze')}
 if(k=='pan'){snd.clang();shake(16,600);burst(tx,ty,50,CRUMB,11);const gone=new Set(sw.cells);gone.forEach(i=>T[i].classList.add('flat'));await pause(430);await fall(gone,after,new Set())}
 await pause(320);setTimeout(()=>{it.style.visibility='';it.animate([{transform:'translateY(-90px)',opacity:0},{transform:'none',opacity:1}],{duration:400,easing:'ease-in'})},1400)}

/* ---------- a spin ---------- */
function ui(){tellLobby();for(const k in JP)$('j-'+k).textContent=short(JP[k]*bet);{const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('bar').textContent=='Deposit or pick a smaller bet')$('bar').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=skippable?'Skip':'Spin';
 {const h=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');if(h!=ui.bets)$('bets').innerHTML=ui.bets=h}
 $('cash').disabled=busy||!bal;$('dep').disabled=busy;if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!skippable&&(busy||bal<bet)}
async function spin(){
 if(busy||bal<bet)return;busy=true;bal-=bet;tellEvent('spin');shown=0;$('info').textContent='';$('bar').className='';$('bar').textContent='';canSkip(true);
 force||=lucky(.0244,()=>({tins:Math.random()<.25?4:3}));const d=deal(force||{});force=null;
 await dropBoard(d.start,true);
 const early=d.start.filter(s=>s==='T').length>2;if(early)lock();
 if(d.sw){lock();d.sw.before=d.start;await knock(d.sw,d.sw.G);if(!early)canSkip(true)}
 else if(!d.steps.length&&!skip&&Math.random()<.1){await stroll(Object.keys(SPOT)[int(4)],false);$('bar').textContent='...not this time';goTo(50)}
 await replay(d.steps,{combo:d.sw?.kind=='pan'?5:1});
 let total=round(d.win*bet);bal+=total;ui();if(total)$('info').textContent='Win '+money(total);
 if(d.win>=10)await bigWin(total);
 if(d.tins>2){lock();await pause(200);for(let n=0;n<3;n++){snd.tin(n);d.G.forEach((s,i)=>{if(s==='T'){T[i]?.classList.add('tin');const[a,b]=at(i);burst(a,b,18,['#ffd257','#fff'],7)}});await wait(260)}meow(1.2);total+=await bonus(d)}
 else if(d.sw)goTo(50);
 $('bar').textContent=d.tins>2?'Order restored, for now':total>=bet*5?'Eevee approves':total?'A little nibble':d.tins==2?'One tin short!':'Three tins open a bonus';
 canSkip(false);busy=false;ui()}
async function bigWin(amt){const x=amt/bet,b=$('bigw');b.children[0].textContent=x>=100?'Total catastrophe!':x>=50?'Kitchen disaster!':x>=25?'Huge haul!':'Big haul!';b.style.display='grid';lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);snd.fan();coins(x>=50?120:60);shake(9,600);
 b.children[0].animate([{transform:'scale(.2) rotate(-9deg)'},{transform:'scale(1.12) rotate(2deg)'},{transform:'none'}],{duration:480});
 await Promise.all([count(b.children[1],0,amt,Math.min(4500,1300+x*25)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){burst(W*(.2+Math.random()*.6),H*(.3+Math.random()*.4),40,CRUMB,12);await pause(450)}})()]);await wait(skip?250:900);b.style.display='none'}

/* ---------- bonuses ---------- */
const open=html=>{const o=$('over');o.innerHTML=`<div class="card">${html}</div>`;o.style.display='grid';o.scrollTop=0;o.firstChild.animate([{transform:'scale(.6)',opacity:0},{transform:'scale(1.04)',opacity:1},{transform:'none'}],{duration:300});return o},close=()=>$('over').style.display='none';
const popup=(html,label)=>new Promise(r=>{open(html+`<button id="ok">${label}</button>`);$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;close();r()}});
async function bonus(d){
 canSkip(false);const extra=Math.max(0,d.tins-3),shown0=performance.now();
 await moreX(d.tins,'tins',{money,tone,coins});const kind=d.pickKind||await new Promise(r=>{open(`<h2>What will Eevee do?</h2>${extra?`<p>${d.tins} tins, so every choice runs longer and pays ×${moreOf(d.tins)}.</p>`:''}
  <button class="pick" data-k="chonk">${catChonk()}<span><b>Big Chonk</b><em class="var low">Low variance</em>${TUNE.chonkSpins+extra*2} free spins. Feed a wild Eevee until she takes over the board.</span></button>
  <button class="pick" data-k="zoom">${catRun()}<span><b>Zoomies</b><em class="var med">Medium variance</em>${TUNE.zoomSpins+extra} free spins. Paw prints stay put and multiply wins.</span></button>
  <button class="pick" data-k="heist">${ITEM.vase}<span><b>Counter Heist</b><em class="var high">High variance</em>Shove things off the shelves. The only way to the jackpots.</span></button>`).querySelectorAll('.pick').forEach(b=>b.onclick=()=>{if(performance.now()-shown0<600)return;close();r(b.dataset.k)})});
 shown=0;$('info').textContent='';const h=await{zoom,chonk,heist}[kind](extra);music();
 lock();const win=await boost2(await moreEnd(round(Math.max(TUNE.least,h.win)*bet),{money,tone,coins}),{money,tone,coins});bal+=win;ui();$('info').textContent='Bonus '+money(win);if(h.win>=10)await bigWin(win);canSkip(false);
 await popup(`<h2>${{zoom:'All zoomed out',chonk:'Time for a nap',heist:h.sweep?'Clean sweep!':'Caught in the act'}[kind]}</h2><p>${{zoom:'Eevee left you',chonk:`${h.eaten} treat${h.eaten==1?'':'s'} eaten. Eevee left you`,heist:h.sweep?'Every shelf cleared, so cash prizes doubled. You got':`${h.shoved} thing${h.shoved==1?'':'s'} shoved. You got away with`}[kind]}</p><div class="huge">${money(win)}</div>${boostNote()}${h.win<TUNE.least?`<p>Topped up from ${money(h.win*bet)} to the bonus minimum.</p>`:''}`,'Collect');
 $('runner').style.display='none';grid.querySelectorAll('.mark,.big').forEach(e=>e.remove());cat.style.visibility='';goTo(50);await dropBoard(board('zoom'));$('info').textContent='Won '+money(win);return win}
const hud=(a,b)=>{$('bar').className='hud';$('bar').innerHTML=`<span>${a}</span><span>${b}</span>`};
function drawMarks(m,only){m.forEach((n,i)=>{if(only&&!only.includes(i/X|0))return;let e=grid.querySelector(`.mark[data-i="${i}"]`);if(!n)return;if(!e){e=document.createElement('div');e.className='mark';e.dataset.i=i;put(e,i);grid.append(e)}
 if(+e.dataset.n!=n){e.dataset.n=n;e.innerHTML=ART.paw+(n>1?`<b>×${n}</b>`:'');if(!skip)e.animate([{transform:getComputedStyle(e).transform+' scale(1.5)'},{transform:getComputedStyle(e).transform}],{duration:220})}})}
async function zoom(x){
 const h=zoomStart(x);wipe();music('zoom');cat.style.visibility='hidden';const rn=$('runner');rn.innerHTML=catRun();
 while(h.left){canSkip(true);const s=zoomSpin(h);hud(`Zoomies <b>${h.left}</b> left`,'Prints <b>multiply</b>');
  if(T.some(Boolean)){T.forEach((d,i)=>d&&(d.style.setProperty('--y',Y+(i/X|0)+1)));await pause(260);wipe()}
  lock();const seen=s.marks.slice();rn.style.display='block';snd.whoosh();meow(1.5,.3);
  for(const[k,row]of s.rows.entries()){const w=grid.clientWidth,ch=w/X,y=(row-.4)*ch,rw=ch*2.7,f=k?-1:1;
   const a=anim(rn,[{transform:`translate(${f>0?-rw:w}px,${y}px) scaleX(${f})`},{transform:`translate(${f>0?w:-rw}px,${y}px) scaleX(${f})`}],{duration:520});
   setTimeout(()=>drawMarks(seen,[row]),skip?0:240);for(let j=0;j<4&&!skip;j++)setTimeout(()=>{const g=grid.getBoundingClientRect();burst(g.x+(f>0?j+1:5-j)*ch,g.y+(row+.9)*ch,5,['#fff','#e9dcc0'],3,{k:2,s:7,g:0})},90*j);
   await a;if(!k)snd.whoosh()}
  rn.style.display='none';drawMarks(seen);canSkip(true);await dropBoard(s.start);await replay(s.steps,{pre:'Bonus ',marks:true});await pause(850)}
 await wait(500);return h}
async function chonk(x){
 const h=chonkStart(x);wipe();music('chonk');cat.style.visibility='hidden';const b=document.createElement('div');b.className='big';b.style.cssText='--n:1;--x:2;--y:-2';b.innerHTML=catChonk();grid.append(b);
 const bar=()=>hud(`Chonk <b>${h.left}</b> left`,h.n<4?`Treats to grow <b>${4-h.eaten%4}</b>`:'<b>Maximum chonk</b>');
 while(h.left){canSkip(true);const n0=h.n,s=chonkSpin(h),blk=catCells(s.cat);$('bar').className='hud';hud(`Chonk <b>${h.left-s.grew}</b> left`,n0<4?`Treats to grow <b>${4-(h.eaten-s.eat.length)%4}</b>`:'<b>Maximum chonk</b>');
  b.style.setProperty('--n',s.cat.n);b.style.setProperty('--x',s.cat.x);b.style.setProperty('--y',s.cat.y);
  await dropBoard(s.start);tone(90,0,.2,'sine',.3,45);if(n0>1)shake(n0*2.5,200);T.forEach((d,i)=>{if(blk.has(i)){d.remove();T[i]=null}});
  const nom=()=>{b.classList.add('nom');setTimeout(()=>b.classList.remove('nom'),700)};await replay(s.steps,{pre:'Bonus ',block:blk,nom});
  for(const[i,v]of s.eat){const e=T[i],[ax,ay]=at(i),[bx,by]=mid(b),f=shown;put(e,0);e.style.setProperty('--x',s.cat.x+(s.cat.n-1)/2);e.style.setProperty('--y',s.cat.y+(s.cat.n-1)/2);await pause(300);e.remove();T[i]=null;nom();snd.munch(3);burst(bx,by,12,['#f0b858','#ffe2a0'],6);shown+=v*bet;count($('info'),f,shown,250,'Bonus ');await pause(170)}
  if(s.grew){lock();await pause(150);snd.grow();b.style.setProperty('--n',h.n);b.style.setProperty('--x',Math.min(s.cat.x,X-h.n));b.style.setProperty('--y',Math.min(s.cat.y,Y-h.n));shake(10,450);hud(`<b>${h.n==4?'Absolute unit!':'Chonk grows!'}</b>`,`+${s.grew} spin${s.grew>1?'s':''}`);meow(.7,.7);const[bx,by]=mid(b);burst(bx,by,50,['#ffd257','#fff','#ff9fae'],10);await pause(900)}
  bar();canSkip(true);await pause(850)}
 await wait(500);return h}
async function heist(x){
 const h=heistStart(x),box=$('heist'),hc=$('hcat'),max=h.creaks,TN=['MINI','MINOR','MAJOR','MAXI','GRAND'];music('heist');box.style.display='block';hc.innerHTML=catSit();
 const bells=()=>$('hb').innerHTML=TN.map(t=>`<div class="hb">${cap(t)}<b>${short(JP[t]*bet)}</b>${[0,1,2].map(k=>`<i class="${k<h.bells[t]?'on':''}"></i>`).join('')}</div>`).join('');
 const door=()=>{const u=1-h.creaks/max,sl=box.querySelector('.sl');box.querySelector('.dr').style.transform=`perspective(300px) rotateY(${-u*92}deg)`;sl.style.transform=`translateY(${102-u*102}%)`;$('hs').textContent=h.creaks==max?'The human is asleep':h.creaks==1?'The human is getting up!':h.creaks?'The human stirred...':'Busted!';$('hm').textContent=h.creaks?`${h.creaks} more creak${h.creaks>1?'s':''} and you're caught`:'Look innocent'};
 const kinds=shuffle([...Object.keys(ITEM),...Object.keys(ITEM)]).slice(0,15);box.querySelectorAll('.shelf').forEach((s,r)=>s.innerHTML=kinds.slice(r*5,r*5+5).map((k,j)=>`<button aria-label="Shove the ${k}, shelf ${r+1}, spot ${j+1}">${ITEM[k]}</button>`).join(''));
 const home=()=>{const d=$('door');hc.style.left=d.offsetLeft+d.offsetWidth-44+'px';hc.style.top=d.offsetTop+d.offsetHeight+'px'};
 bells();door();hc.style.transition='none';home();hc.offsetWidth;hc.style.transition='';canSkip(false);$('info').textContent='';
 while(!h.over){
  const b=await new Promise(r=>box.querySelectorAll('.shelf button').forEach(e=>e.onclick=()=>r(e)));box.querySelectorAll('.shelf button').forEach(e=>e.onclick=null);
  const e=shove(h),[ix,iy,iw,ih]=mid(b),pic=b.querySelector('svg');hc.style.left=ix+'px';hc.style.top=iy+ih/2+12+'px';hc.classList.add('wide');await wait(230);tone(300,0,.08,'triangle',.12);
  hc.querySelector('.arm').style.transform='rotate(-98deg)';await wait(110);const g=document.createElement('div');g.className='ghost';g.innerHTML=b.innerHTML;g.style.cssText=`left:${ix-iw/2}px;top:${iy-ih/2}px;width:${iw}px;height:${ih}px`;document.body.append(g);pic.remove();tone(800,0,.4,'sine',.07,180);
  const dn=H-iy-30;await g.animate([{transform:'none'},{transform:'translate(26px,-14px) rotate(50deg)',offset:.3,easing:'ease-in'},{transform:`translate(44px,${dn}px) rotate(260deg)`}],{duration:480}).finished;g.remove();hc.querySelector('.arm').style.transform='';snd.smash();burst(ix+44,H-30,26,['#fff','#7a6fd0','#4cc2a2','#ffd257'],9,{k:3,s:9});shake(6,260);
  b.disabled=true;home();
  if(e.k=='cash'){b.innerHTML=`<div class="res">${short(e.v*bet)}</div>`;snd.bell(0);burst(ix,iy,14,['#ffd257'],6,{k:1,s:7})}
  if(e.k=='bell'){b.innerHTML=`<div class="res">Bell<small>${cap(e.t)}</small></div>`;const n=e.won?3:h.bells[e.t];snd.bell(n);if(e.won)h.bells[e.t]=3;bells();if(e.won){h.bells[e.t]=0;music();snd.fan();coins(80);await wait(500);await popup(`<h2>${cap(e.t)} jackpot!</h2><p>Three matching bells</p><div class="huge">${money(JP[e.t]*bet)}</div>`,h.over?'Collect':'Keep shoving');bells();music('heist')}}
  if(e.k=='creak'){b.innerHTML='<div class="res" style="color:#ff9fae">Creak</div>';music();snd.creak();door();shake(4,400);await wait(900);if(!h.over)music('heist')}
  hc.classList.remove('wide')}
 if(h.sweep){snd.fan();coins(100);$('hs').textContent='Clean sweep!';$('hm').textContent='Cash prizes doubled'}else{box.style.background='#5a5f86';meow(1.4,.4);hc.classList.add('wide')}
 await wait(1300);box.style.background='';hc.classList.remove('wide');box.style.display='none';return h}

/* ---------- controls ---------- */
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred;}ui()};
$('den').onclick=()=>{if(busy)return;
 const H=`<h2>Coin size</h2><p>Bets, wins, bonuses and jackpots all scale together.</p><div class="dens">${DENS.map(d=>`<button data-d="${d}" class="${d==den?'on':''}"><b>${coinText(d)}</b><span>Bets ${coinText(BETS[0]*d)} to ${coinText(BETS.at(-1)*d)}<br>Grand ${short(JP.GRAND*BETS[0]*d)} to ${short(JP.GRAND*BETS.at(-1)*d)}</span></button>`).join('')}</div><button id="no" class="alt">Close</button>`;
 open(H);$('no').onclick=close;
 $('over').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{den=+b.dataset.d;bet=cred*den;close();$('info').textContent='';ui();((t)=>{$('bar').className='';$('bar').textContent=t})(bal<bet?'Deposit or pick a smaller bet':`Playing ${coinText(den)} coins`)})};
$('bets').onclick=e=>{const b=+e.target.dataset.b;if(b&&!busy){cred=b;bet=cred*den;ui()}};
const press=()=>skippable?hurry():spin();$('spin').onclick=press;
/* Space and Enter play the game whatever was clicked last. The Spin button never keeps focus, because a browser
   can swallow keys sent to a focused button once it is switched off (as it is during bonuses). */
const isUp=id=>$(id)&&!['','none'].includes($(id).style.display);
function playKey(){
 if(isUp('over')){$('ok')?.click();return}   // a win or bonus card
 if(isUp('wheelr')){$('go').click();return}  // the prize wheel
 if(isUp('heist'))return;                    // the heist is played by picking items
 if(!$('spin').disabled)press();
}
$('spin').addEventListener('focus',()=>{if(!$('spin').matches(':focus-visible'))$('spin').blur()});
addEventListener('keydown',e=>{
 if(e.key=='Escape'&&isUp('over')&&$('no'))close();
 if(e.code!='Space'&&e.key!='Enter')return;
 const a=document.activeElement,box=['over','wheelr','heist'].find(isUp);
 if(a&&a.matches('input,select,textarea'))return;
 // inside an open card the chosen button works as usual; on the table, so does one reached with Tab
 if(a&&a.matches('button,a')&&a!=$('spin')&&!a.disabled&&(box?$(box).contains(a):a.matches(':focus-visible')&&tabbed)){if(e.repeat)e.preventDefault();return}
 e.preventDefault();if(e.repeat)return;if(a&&a!=document.body)a.blur();playKey();
});
let tabbed=false;addEventListener('keydown',e=>{if(e.key=='Tab')tabbed=true},true);addEventListener('pointerdown',()=>tabbed=false,true);
$('cash').onclick=()=>{if(busy||!bal)return;const a=bal;tellEvent('cash',a);bal=0;ui();snd.cash();coins(50);if(!inLobby)popup(`<h2>Cashed out</h2><div class="huge">${money(a)}</div>`,'Done')};
$('dep').onclick=()=>{if(busy)return;open('<h2>Deposit</h2><label>Play money $ <input id="amt" type="text" inputmode="decimal" autocomplete="off" maxlength="18" style="width:178px"></label><p id="err" role="alert"></p><div class="side"><button id="put">Deposit</button><button id="no" class="alt">Cancel</button></div>');
 const go=()=>{const c=Math.round(dollars('amt')/DENOM);const no=depositProblem(c);if(no){$('err').textContent=no;return}bal+=c;tellEvent('deposit',c);close();ui();$('bar').textContent='Three tins open a bonus';snd.bell(1)};$('put').onclick=go;$('no').onclick=close;$('amt').onkeydown=e=>{if(e.key=='Enter')go()};$('amt').focus()};
$('mute').onclick=()=>{muted=!muted;$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};
const save=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch{}};
function wardrobe(){open(`<h2>Dress up Eevee</h2><div class="coats">${Object.keys(COATS).map(n=>`<button data-n="${n}" class="${n==coat?'on':''}" style="${coatVars(n)}">${n=='The real Eevee'?svg(`<image href="${EEVEE}" width="100" height="92" y="4"/>`):catFace()}${n}</button>`).join('')}</div><label>Or use a different photo:<br><input id="pic" type="file" accept="image/*" style="max-width:100%"></label><p id="err" role="alert">A close-up of the face works best. The photo stays in this browser.</p><div class="side">${PHOTO?'<button id="nop" class="alt">Remove photo</button>':''}<button id="no">Done</button></div>`);
 $('over').querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>{coat=b.dataset.n;save('cc-coat',coat);dress();meow(1.1);wardrobe()});$('no').onclick=close;if($('nop'))$('nop').onclick=()=>{PHOTO='';save('cc-photo');dress();wardrobe()};
 $('pic').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const im=new Image(),u=URL.createObjectURL(f);im.src=u;await im.decode();const c=document.createElement('canvas'),s=Math.min(im.naturalWidth,im.naturalHeight);c.width=c.height=240;c.getContext('2d').drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,0,0,240,240);URL.revokeObjectURL(u);PHOTO=c.toDataURL('image/jpeg',.85);save('cc-photo',PHOTO);dress();meow(1.2);wardrobe()}catch{$('err').textContent='That picture would not open. Try a JPEG or PNG.'}}}
cat.onclick=()=>{if(busy)return meow(1.2,.3);meow(1,.4);wardrobe()};
$('help').onclick=()=>popup(`<h2>How to play</h2><p class="l">Five or more of the same food touching side by side make a cluster. Eevee eats it, more food drops in, and each new round of wins in a spin raises the combo: ×1, ×2, ×3 and up.</p><p class="l"><b>On the counter:</b> milk turns food wild, flour turns a 3 by 3 block into one food, the pan squashes two foods and pays ×5, and pepper makes Eevee sneeze the food into sorted rows.</p><p class="l"><b>Bonuses:</b> three tins let you pick one. Four make it pay ×2, and five ×5. More tins make it longer.</p><p class="l"><b>Zoomies:</b> a cluster is multiplied by the deepest paw print under it, up to ×5. Prints deepen where you win. Only four foods drop, so wins come often.</p><p class="l"><b>Big Chonk:</b> Eevee is wild and counts as one food. Every 4 treats she grows and adds a spin. Clusters touching her are multiplied by her size, up to ×4.</p><p class="l"><b>Counter Heist:</b> three matching bells win that jackpot. Clear all 15 items and your cash prizes double.</p><h2 style="font-size:22px">Pays, × bet</h2><div class="ptab"><span></span><b>5</b><b>7</b><b>9</b><b>12+</b>${FOOD.map(f=>ART[f[0]]+[0,2,4,7].map(k=>`<span>${+(PAYS[k]*f[2]*TUNE.scale).toFixed(2)}</span>`).join('')).join('')}</div><p>Every bonus pays at least 5× your bet. Pays back about 95% over time. In the heist every item has the same odds. Tap Eevee to change her looks. Play money only.</p>`,'Got it');
dropBoard(board('zoom'));ui();
}
