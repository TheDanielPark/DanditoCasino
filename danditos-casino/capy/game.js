{
/* ---------- basics ---------- */
const DENS=[1,2,5,25,100];let den=1,cred=10;
const fmt=(c,d)=>'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:2});
const short=c=>c>=1e8?tiny(c):fmt(c,c>=1e4&&Math.round(c)%100==0?0:2),coinText=c=>tiny(c)||(c>=1e5&&c%1e5==0?'$'+c/1e5+'K':c<100?c+'¢':fmt(c,c%100?2:0));
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms)),html=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const DENOM=.01,BETS=[10,25,50,75,100],money=c=>c>=1e8?fmt(Math.round(c/100)*100,0):fmt(c,2),round=x=>Math.floor(x+Math.random());
const cash=v=>short(round(v*bet)),times=m=>'×'+m.toLocaleString('en-US',{maximumFractionDigits:2});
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
const st=n=>262*2**(n/12),pluck=(n,t=0,v=.12)=>{tone(st(n),t,.26,'triangle',v);tone(st(n+12),t,.06,'square',v*.14)};
const thud=(t=0,v=.3)=>{tone(130,t,.2,'sine',v,58);noise(t,.04,500,v*.5)},tick=(t=0,v=.18)=>noise(t,.04,2600,v),boing=(t=0,p=1,v=.2)=>tone(260*p,t,.2,'sine',v,520*p);
const boom=(t=0,v=.5)=>{tone(90,t,.5,'sine',v,30);noise(t,.5,300,v,80)},whoosh=(t=0,v=.2)=>noise(t,.35,500,v,3200),pop=(n=0,t=0)=>{tone(500+n*60,t,.09,'sine',.16,900+n*90)};
const snd={stop:r=>thud(0,.12+r*.01),win:n=>[0,4,7,9,12,16].slice(0,2+Math.min(4,n)).forEach((k,i)=>pluck(k+7,i*.07,.13)),fan:()=>{[0,4,7,9,12,16,19].forEach((n,i)=>pluck(n+3,i*.09,.16));[0,.27,.54].forEach(t=>thud(t,.25))},
 tense:d=>{for(let i=0;i<d*10;i++)i%3?tick(i/10,.07+i*.004):thud(i/10,.1+i*.006)},cash:()=>{for(let i=0;i<18;i++)tone(1700+Math.random()*1500,i*.05,.09,'triangle',.06)},land:(n=0)=>{tone(1250+n*90,0,.16,'sine',.12);tone(1870+n*130,.03,.2,'sine',.07)},up:n=>[0,4,7].forEach((k,i)=>pluck(7+n+k,i*.06,.14)),down:()=>[7,4,0].forEach((k,i)=>pluck(k-3,i*.11,.13)),reset:()=>[9,12,16].forEach((k,i)=>pluck(k,i*.07,.13))};
// each game brings its own tune: TUNE and BASS are lists of notes, -1 is a rest
function music(k){clearInterval(seq);seq=0;if(!k)return;let i=0;seq=setInterval(()=>{if(document.hidden||away)return;const n=TUNE.n[i%TUNE.n.length],b=TUNE.b[i%TUNE.b.length];if(n!=-1)pluck(n+(TUNE.up||0),0,.07);if(b!=-1)tone(st(b-12),0,.2,'triangle',.16);if(i%8==0)thud(0,.12);if(i%8==4)tick(0,.08);if(TUNE.hat&&i%2)tick(0,.03);i++},TUNE.ms||150)}
/* ---------- particles ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let P=[],W,H,run=false;
const size=()=>{const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)};addEventListener('resize',size);size();
const mid=el=>{const b=el.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2,b.width,b.height]};
function add(p){if(calm||P.length>650)return;P.push({l:1,a:Math.random()*6,g:.3,...p});if(!run){run=true;cv.style.display='block';requestAnimationFrame(loop)}}
const burst=(x,y,n,cols,v=6,o={})=>{for(let i=0;i<n;i++){const a=Math.random()*6.3,s=v*(.3+Math.random());add({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.up??2),d:(o.d??.03)*(.7+Math.random()*.6),s:(o.s??5)*(.6+Math.random()*.8),c:cols[Math.random()*cols.length|0],k:o.k||0,g:o.g??.3})}};
const coins=n=>{for(let i=0;i<n;i++)add({x:Math.random()*W,y:-20-Math.random()*220,vx:Math.random()*2-1,vy:2+Math.random()*3,g:.12,d:.006,s:8+Math.random()*6,c:'#ffd23c',k:1})};
function loop(){cx.clearRect(0,0,W,H);P=P.filter(p=>(p.l-=p.d)>0&&p.y<H+40);
 for(const p of P){p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.a+=.15;cx.globalAlpha=Math.min(1,p.l*(p.k==2?.7:2));cx.fillStyle=p.c;cx.beginPath();
  if(p.k==4){cx.save();cx.translate(p.x,p.y);cx.rotate(p.a);cx.fillRect(-p.s,-p.s*.28,p.s*2,p.s*.56);cx.restore()} // splinters and straw
  else if(p.k==1){cx.ellipse(p.x,p.y,Math.abs(Math.cos(p.a))*p.s+1,p.s,0,0,7);cx.fill();cx.strokeStyle='#a85f00';cx.lineWidth=2;cx.stroke()}
  else if(p.k==3){cx.moveTo(p.x+Math.cos(p.a)*p.s,p.y+Math.sin(p.a)*p.s);cx.lineTo(p.x+Math.cos(p.a+2)*p.s,p.y+Math.sin(p.a+2)*p.s);cx.lineTo(p.x+Math.cos(p.a+4)*p.s,p.y+Math.sin(p.a+4)*p.s);cx.fill()}
  else{cx.arc(p.x,p.y,p.k==2?p.s*(2-p.l):p.s*p.l+.5,0,7);cx.fill()}}
 cx.globalAlpha=1;if(P.length)requestAnimationFrame(loop);else{run=false;cx.clearRect(0,0,W,H);cv.style.display='none'}}
const shake=(a=6,d=400)=>calm||document.querySelector('main').animate([...Array(9)].map((_,i)=>({transform:`translate(${(i%2?1:-1)*a*(1-i/8)}px,${(i%3-1)*a*.6*(1-i/8)}px)`})),{duration:d});

/* ---------- timing ---------- */
const live=new Set(),anim=(el,k,o)=>{const a=el.animate(k,o);live.add(a);const f=a.finished.catch(()=>{}).then(()=>live.delete(a));if(skip)a.finish();return f};
const pause=ms=>new Promise(r=>{if(skip)return r();const t=setTimeout(r,ms);hurry=()=>{skip=true;clearTimeout(t);live.forEach(a=>a.finish());r()}});
// Special moments can't be hurried: drop any skip already pressed and switch the button off
const lock=()=>{skip=false;hurry=()=>{};skippable=false;ui()},unlock=()=>{skip=false;skippable=true;ui()};
// Skip only hurries the spin itself. The finished board and its win always get their moment, and another tap moves that along
const settle=()=>{skip=false},beat=async(ms=850)=>{skip=false;if(!skippable)unlock();await pause(ms)};
async function count(el,from,to,D,pre=''){const t0=performance.now();let mine=null;for(;;){if(mine!=null&&el.textContent!=mine)return; // something newer was written: leave it alone
 const p=skip||!D?1:Math.min(1,(performance.now()-t0)/D);el.textContent=mine=pre+money(from+(to-from)*(1-(1-p)**2));if(p==1)return;await new Promise(r=>requestAnimationFrame(r))}}
const calmAnim=(el,k,o)=>calm||!el?Promise.resolve():el.animate(k,o).finished.catch(()=>{});
const puff=(x,y,n=16,v=3,c=['#fff','#fff2c9'])=>burst(x,y,n,c,v,{k:2,s:10,g:-.1,d:.03,up:1.5});
const nod=(el,big=1.12,d=300)=>calmAnim(el,[{transform:'none'},{transform:`scale(${big},${2-big})`},{transform:`scale(${2-big},${big})`},{transform:'none'}],{duration:d});
const slam=(el,d=340)=>calmAnim(el,[{transform:'scale(1.7)',opacity:0},{transform:'scale(.9)',opacity:1,offset:.6},{transform:'none'}],{duration:d,easing:'ease-out'});
function floatText(t,x,y,big){const g=document.createElement('div');g.className='gain'+(big?' big':'');g.textContent=t;const w=t.length*(big?10:7);g.style.left=Math.max(w+4,Math.min(W-w-4,x))+'px';g.style.top=y+'px';document.body.append(g);calmAnim(g,[{transform:'scale(.4)'},{transform:'scale(1.25)',offset:.15},{transform:'none',offset:.25},{transform:'translateY(-8px)',opacity:1,offset:.75},{transform:'translateY(-28px)',opacity:0}],{duration:1100}).then(()=>g.remove());if(calm)setTimeout(()=>g.remove(),1100)}
async function toss(h,[x,y],[X,Y],ms=420,turn=360){const f=document.createElement('div');f.className='fly';f.innerHTML=h;f.style.left=x+'px';f.style.top=y+'px';document.body.append(f);await calmAnim(f,[{transform:'scale(1)'},{transform:`translate(${(X-x)*.5}px,${(Y-y)*.5-40}px) scale(1.4) rotate(${turn/2}deg)`,offset:.5},{transform:`translate(${X-x}px,${Y-y}px) scale(.8) rotate(${turn}deg)`}],{duration:ms,easing:'ease-in-out'});f.remove()}

/* ---------- reels ---------- */
const say=t=>{$('bar').className='';$('bar').textContent=t},say2=h=>{$('bar').className='hud';$('bar').innerHTML=h};
const LET={A:1,K:1,Q:1,J:1,X:1},symArt=c=>ART[c.s]||`<b class="let l${c.s}">${c.s=='X'?10:c.s}</b>`;
let COLS=5,ROWS=3,G=[];
const cellHTML=c=>`<div class="cell ${LET[c.s]?'':'s'+c.s} ${c.k||''}">${c.h||symArt(c)}</div>`;
function setGrid(cols,rows){COLS=cols;ROWS=rows;const s=html.style;s.setProperty('--cols',cols);s.setProperty('--rows',rows)}
const reels=()=>$('reels').querySelectorAll('.reel'),strip=r=>reels()[r].firstElementChild,cell=(r,y)=>strip(r).children[y];
function show(g=G){G=g;$('reels').className='';$('reels').innerHTML=g.map(col=>`<div class="reel"><div class="strip">${col.map(cellHTML).join('')}</div></div>`).join('')}
// a reel loops until it is told to land, so each stop can react to what came before it
const LOOP=9;
function roll(r,rnd){const f=Array.from({length:LOOP},()=>rnd(r));strip(r).innerHTML=[...f,...f.slice(0,ROWS+1)].map(cellHTML).join('');return strip(r).animate([{transform:`translateY(calc(var(--ch)*-${LOOP}))`},{transform:'none'}],{duration:620,iterations:Infinity})}
function land(r,col,a,ms){const s=strip(r),at=LOOP*(1-(a.effect.getComputedTiming().progress||0)),k=Math.min(LOOP-1,Math.floor(at)),seen=[...s.children].slice(k,k+ROWS+1).map(e=>e.outerHTML);a.cancel(); // carry on from exactly what is showing
 s.innerHTML=col.map(cellHTML).join('')+seen.join('');
 return anim(s,[{transform:`translateY(calc(var(--ch)*-${ROWS+at-k}))`,easing:ms>500?'cubic-bezier(.25,.55,.5,1)':'cubic-bezier(.4,.5,.7,1)'},{transform:'translateY(calc(var(--ch)*.12))',offset:1-130/Math.max(ms,200)},{transform:'none'}],{duration:calm?1:ms}).then(()=>{while(s.children.length>ROWS)s.lastChild.remove()})}
/* o.rnd: what rolls by. o.scat: which symbol triggers, o.need: how many (one per reel). o.held: reels that stay. o.tease(n): the line shown while waiting for the last one */
async function spinReels(g,o={}){document.querySelectorAll('.lines').forEach(e=>e.remove());if(reels().length!=g.length)show(g);const held=o.held||[];$('reels').classList.remove('dim');G=g;const rolls=g.map((_,r)=>held.includes(r)?null:roll(r,o.rnd));let n=0,first=true;const lit=[],need=o.need||3;
 for(let r=0;r<g.length;r++){const have=()=>{g[r].forEach((c,y)=>{if(o.scat&&c.s==o.scat){const e=cell(r,y),[x,yy]=mid(e);lit.push(e);o.hit?o.hit(n++):snd.land(n++*2);puff(x,yy,10,3);nod(e.firstElementChild,1.4,380)}else o.on?.(c,r,y,cell(r,y))})};if(held.includes(r)){have();continue}
  const left=g.length-r,slow=o.scat&&n>=need-1&&n<need&&(o.on3?o.on3.includes(r):true)||0,ex=!slow&&o.slow?.(r);if(ex){lock();rolls[r].playbackRate=.35;reels()[r].classList.add('tease');say(ex);snd.tense(1);await wait(850)}
  if(slow){lock();rolls[r].playbackRate=.35;reels()[r].classList.add('tease');lit.forEach(e=>e.classList.add('live'));$('reels').classList.add('dim');say(o.tease||'One more...');snd.tense(1.3);await wait(left==1?1500:1000)}else if(!ex)await pause(first?380:o.gap||40);first=false;
  await land(r,g[r],rolls[r],slow||ex?650:270);reels()[r].classList.remove('tease');snd.stop(r);have();if(slow){$('reels').classList.remove('dim');lit.forEach(e=>e.classList.remove('live'))}if(r<g.length-1&&!slow&&!skippable&&!o.hard)unlock()}}
function drawWins(won){$('reels').classList.add('dim');for(const w of won)for(const[r,y]of w.cells)cell(r,y)?.classList.add('win');winLines($('reels'),won.map(w=>w.lit||w.cells),COLS,ROWS)}
const undim=()=>{$('reels').classList.remove('dim');document.querySelectorAll('.cell.win').forEach(e=>e.classList.remove('win'))};

/* ---------- boards where pieces fall. Each piece is its own element, by reel and row ---------- */
let T=[];
const at=(e,r,y)=>{e.style.left=r*100/COLS+'%';e.style.top=y*100/ROWS+'%'};
const piece=(c,r,y)=>{const e=document.createElement('div');e.className=`pc ${c.k||''} s${c.s}`;e.innerHTML=c.h||symArt(c);at(e,r,y);return e};
function table(g=G){G=g;$('reels').className='tb';$('reels').innerHTML='<div id="under"></div>';T=g.map((col,r)=>col.map((c,y)=>{const e=piece(c,r,y);$('reels').append(e);return e}))}
/* scat and need: once one more is enough to start the bonus, the rest of the reels wait and come down one at a time */
async function dropAll(g,{on,scat,need=3,tease}={}){const old=T.flat(),h=ROWS;undim();old.forEach(e=>e&&anim(e,[{transform:'none'},{transform:`translateY(${h*100}%)`}],{duration:260,easing:'ease-in'}).then(()=>e.remove()));await pause(200);G=g;T=g.map((col,r)=>col.map((c,y)=>{const e=piece(c,r,y);$('reels').append(e);return e}));
 const up=`translateY(-${(h+1)*100}%)`,come=async(r,i=0,slow)=>{await Promise.all(T[r].map((e,y)=>{e.style.visibility='';return anim(e,[{transform:up,easing:'cubic-bezier(.5,0,.8,.6)'},{transform:'none',offset:.78},{transform:'translateY(-7%)',offset:.88},{transform:'none'}],{duration:slow?640:430,delay:i*45+(h-1-y)*(slow?70:22),fill:'backwards'})}));snd.stop(r);g[r].forEach((c,y)=>on?.(c,r,y,T[r][y]))};
 const have=g.map(()=>0);let n=0;g.forEach((col,r)=>{have[r]=n;if(scat)n+=col.filter(c=>c.s==scat).length});const hot=r=>scat&&have[r]==need-1,t0=g.findIndex((_,r)=>hot(r)),upto=t0<0?g.length:t0;T.slice(upto).flat().forEach(e=>e.style.visibility='hidden');await Promise.all(T.slice(0,upto).map((_,r)=>come(r,r)));if(t0<0)return;
 const lit=T.slice(0,upto).flatMap((col,r)=>col.filter((_,y)=>g[r][y].s==scat));let r=upto;lock();lit.forEach(e=>e.classList.add('win'));
 for(;r<g.length&&hot(r);r++){const L=document.createElement('div');L.className='lane';L.style.left=r*100/COLS+'%';$('reels').append(L);say(tease||'One more...');snd.tense(1);await wait(r==g.length-1?1300:850);await come(r,0,1);L.remove()}
 lit.forEach(e=>e.classList.remove('win'));unlock();await Promise.all(T.slice(r).map((_,i)=>come(r+i,i)))}
async function fall(n){G=n.g;const all=[];T=n.g.map((col,r)=>col.map((c,y)=>{const f=n.from[r][y];let e;if(f>=0)e=T[r][f];else{e=piece(c,r,y);$('reels').append(e)}if(f!=y){at(e,r,y);all.push(anim(e,[{transform:`translateY(${(f-y)*100}%)`,easing:'cubic-bezier(.5,0,.8,.6)'},{transform:'none',offset:.75},{transform:'translateY(-6%)',offset:.87},{transform:'none'}],{duration:240+Math.min(6,y-f)*28,delay:r*12,fill:'backwards'}))}return e}));await Promise.all(all);thud(0,.12)}
const redraw=(r,y,c)=>{G[r][y]=c;const e=piece(c,r,y);T[r][y].replaceWith(e);return T[r][y]=e};
async function clearOut(keys,cols=['#fff','#ffd23c'],n=8){const all=[];for(const k of keys){const e=T[k/20|0][k%20];if(!e)continue;const[x,y]=mid(e);burst(x,y,n,cols,5);all.push(anim(e,[{transform:'none'},{transform:'scale(1.25)',offset:.35},{transform:'scale(0) rotate(40deg)'}],{duration:260,fill:'forwards'}).then(()=>e.remove()))}await Promise.all(all)}

/* ---------- a spin ---------- */
function ui(){tellLobby();{const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('bar').textContent==POOR)$('bar').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=skippable?'Skip':'Spin';
 {const h=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');if(h!=ui.bets)$('bets').innerHTML=ui.bets=h}
 $('cash').disabled=busy||!bal;$('dep').disabled=busy;if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!skippable&&(busy||bal<bet)}
const POOR='Deposit or pick a smaller bet',info=t=>{$('info').textContent=t};
async function spin(){
 if(busy||bal<bet)return;busy=true;skip=false;skippable=true;bal-=bet;tellEvent('spin');info('');say('');ui();
 const F=force||lucky(.031,()=>GAME.bonus())||null;force=null;const won=await play(F);
 info(won?'Won '+money(won):'');skippable=false;skip=false;busy=false;syncBet();ui()}
// money from the main game goes straight to the balance. mult shows how a multiplier made the win
async function award(v,text,base,mult){if(!v)return 0;bal+=v;ui();snd.win(Math.min(5,1+v/bet));if(mult>1){info(`${money(base)} ${times(mult)}`);await pause(620)}info('Win '+money(v));if(text)say(text);if(v>=bet*10){lock();await wait(500);await bigWin(v);unlock()}return v}
const addTo=(s,v,D=280)=>{const a=s.v;s.v+=v;count($('info'),a,s.v,D,'Bonus ')};
async function bigWin(amt){const x=amt/bet,b=$('bigw'),t=GAME.big;b.children[0].textContent=x>=250?t[4]:x>=100?t[3]:x>=50?t[2]:x>=25?t[1]:t[0];b.style.display='grid';lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);snd.fan();coins(x>=50?120:60);shake(8,600);
 calmAnim(b.children[0],[{transform:'scale(.2) rotate(-6deg)'},{transform:'scale(1.12) rotate(2deg)'},{transform:'none'}],{duration:460});
 await Promise.all([count(b.children[1],0,amt,Math.min(4500,1300+x*20)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){burst(W*(.2+Math.random()*.6),H*(.3+Math.random()*.4),44,GAME.confetti||['#ffc72e','#ff5a4e','#fff','#59c9b9'],12);await pause(450)}})()]);await wait(skip?250:900);b.style.display='none';lock()}
const open=h=>{const o=$('over');o.innerHTML=`<div class="card">${h}</div>`;o.style.display='grid';o.scrollTop=0;calmAnim(o.firstChild,[{transform:'scale(.6)',opacity:0},{transform:'scale(1.04)',opacity:1},{transform:'none'}],{duration:300});return o},close=()=>$('over').style.display='none';
const popup=(h,label)=>new Promise(r=>{open(h+`<button id="ok">${label}</button>`);$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;close();r()}});
// a question with two or more buttons. The first is what Space and Enter press
const ask=(h,labels)=>new Promise(r=>{open(h+`<div class="picks">${labels.map((l,i)=>`<button ${i?'class="alt"':'id="ok"'} data-i="${i}">${l}</button>`).join('')}</div>`);$('over').focus({preventScroll:true});const t0=performance.now();$('over').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{if(performance.now()-t0<350)return;close();r(+b.dataset.i)})});
// the bonus ends on its own board: the hero dances while the win counts up, then the card shows the total
async function finish(s,title,note,pic,least=5){lock();music();await wait(500);const low=s.v<least*bet,base=Math.max(s.v,least*bet);GAME.dance?.(true);html.classList.add('party');snd.fan();say('What a run!');await count($('info'),0,base,1500,'Bonus ');for(let i=0;i<3;i++){burst(W*(.2+Math.random()*.6),H*(.2+Math.random()*.3),30,GAME.confetti||['#ffc72e','#ff5a4e','#fff','#59c9b9'],10);pluck(12+i*4);await wait(280)}
 const win=await boost2(await moreEnd(base,{money,tone,coins}),{money,tone,coins});bal+=win;ui();info('Bonus '+money(win));if(win>=bet*10)await bigWin(win);
 await popup(`<div class="pick">${pic}</div><h2>${title}</h2><p>${note}</p><div class="huge" style="--n:${money(win).length}">${money(win)}</div>${boostNote()}${low?`<p>Topped up from ${money(s.v)} to the bonus minimum.</p>`:''}`,'Collect');GAME.dance?.(false);html.classList.remove('party');say('Ready when you are');return win}
const minBonus=()=>wild()?100:5;

/* a wheel over the board. slices: [label, color], stops on the one asked for */
async function wheelShow(slices,stop,title,label='Spin it',note=''){lock();const n=slices.length,o=document.createElement('div');o.id='wheelr';const pt=(a,r)=>`${(100+Math.sin(a)*r).toFixed(1)} ${(100-Math.cos(a)*r).toFixed(1)}`,A=2*Math.PI/n;
 o.innerHTML=`<h2>${title}</h2><div class="whl"><svg viewBox="0 0 200 200"><g class="disc">${slices.map(([t,c],i)=>`<path d="M100 100L${pt((i-.5)*A,94)}A94 94 0 0 1 ${pt((i+.5)*A,94)}Z" fill="${c}" ${o3}/>`).join('')}${slices.map(([t],i)=>`${t[0]=='<'?`<g transform="rotate(${i*360/n} 100 100) translate(80 12) scale(.67)">${t.replace('<svg ','<svg width="60" height="60" ')}</g>`:n>10?`<text transform="rotate(${i*360/n-90} 100 100)" x="159" y="${t.length>3?105.500:107}" text-anchor="middle" font-size="${t.length>3?15:20}" fill="#fff" class="tx">${t}</text>`:`<text transform="rotate(${i*360/n} 100 100)" x="100" y="38" text-anchor="middle" font-size="${t.length>5?14:t.length>3?18:24}" fill="#fff" class="tx">${t}</text>`}`).join('')}</g><circle cx="100" cy="100" r="96" fill="none" stroke="#ffd23c" stroke-width="7"/><circle cx="100" cy="100" r="17" fill="#ffd23c" ${o3}/></svg><i></i></div>${note?`<p class="wn">${note}</p>`:''}<button id="go">${label}</button>`;document.body.append(o);slam(o.querySelector('.whl'),420);const disc=o.querySelector('.disc');disc.style.transformOrigin='100px 100px';
 await new Promise(r=>{$('go').onclick=r});$('go').style.visibility='hidden';const end=360*6-stop*360/n+(Math.random()-.5)*300/n,D=calm?1:4200;for(let i=0,t=0;i<46;i++){t=(i/46)**2.6*4;tone(700+Math.random()*80,t,.03,'square',.05)}
 disc.animate([{transform:'rotate(0)'},{transform:`rotate(${end}deg)`}],{duration:D,easing:'cubic-bezier(.12,.6,.12,1)',fill:'forwards'});await wait(D+250);o.classList.add('hit');snd.fan();burst(W/2,H*.35,40,['#ffd23c','#fff',slices[stop][1]],9);await wait(1100);await calmAnim(o,[{opacity:1},{opacity:0}],{duration:220});o.remove()}
const o3=`stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"`;
// play back a chain of wins on a falling board. Each group shows what it paid, then clears and the rest drops
async function cascade(d,k,{win,cleared,cols}={}){let t=0,n=0;for(const s of d.drops){n++;for(const i of s.gone)T[i/20|0][i%20]?.classList.add('win');for(const[j,w]of [...s.won].sort((a,b)=>b.v-a.v).entries()){const b=round((w.base??w.v)*k*bet),v=w.x>1?b*w.x:b;t+=v;if(j>2)continue;let x=0,y=0;w.cells.forEach(([r,q])=>{const m=mid(T[r][q]);x+=m[0];y+=m[1]});if(v)floatText(w.x>1?`${short(b)} × ${w.x}`:short(v),x/w.n,y/w.n,w.x>1||v>bet*2)}
  pop(n);snd.win(Math.min(5,n));if(n>1)say(`${n} in a row!`);info('Win '+money(t));win?.(s,n);await pause(480);await clearOut(s.gone,cols);cleared?.(s,n);await fall(s.next);await pause(90)}return t}
const TUNE={ms:215,up:0,n:[0,-1,4,7,-1,9,-1,-1,7,-1,4,2,-1,4,-1,-1,0,-1,4,7,-1,12,-1,9,7,4,2,-1,0,-1,-1,-1],b:[0,-1,-1,-1,7,-1,-1,-1,-3,-1,-1,-1,5,-1,7,-1]};
const rnd=r=>[0,2,4].includes(r)&&R()<.09?{s:'E'}:R()<.02&&r?{s:'W'}:R()<.1?{s:'C'}:plain(),SCOL={1:'#4fa3a8',2:'#6fae5c',3:'#e8683c'},SLICES=[1,2,1,3,1,2,1,2,3],REELS=w=>w+' reel'+(w>1?'s':'');
// a wheel slice: how many reels, over a capybara that wide
const SLICE=w=>svg(`<text x="30" y="25" text-anchor="middle" font-size="29" fill="#fff" class="tx">${w}</text><g transform="translate(${30-[0,13,20,27][w]} 30) scale(${[0,.26,.4,.54][w]} .33)">${HEADC('open')}</g>`);
const GAME={top:['Full bath',FULL],big:['So relaxing!','Extra bubbly!','Total bliss!','Maximum soak!','Capy-tal gains!'],confetti:['#ffc428','#7fe0ee','#ff9d7a','#fff'],
 bonus:()=>R()<.35?{babies:HERD+grade()}:{wheel:1+grade()},dance:on=>$('hero').classList.toggle('dance',on),
 init(){$('back').innerHTML=ONSEN;$('scene').innerHTML=`<div id="hero"><div class="sway">${CAPY()}</div></div>`;setGrid(5,4);show(spinCells(0));$('hero').onclick=()=>{if(!busy){tone(900,0,.12,'sine',.1,1300);nod($('hero'));$('hero').firstElementChild.innerHTML=CAPY('open');setTimeout(()=>$('hero').firstElementChild.innerHTML=CAPY(),700)}}},
 help:()=>`<h2>How to play</h2><p class="l">1,024 ways: match 3 or more on reels next to each other, starting from the left, in any row. <b>The capybara is WILD on reels 2 to 5</b> and stands in for any symbol.</p>
 ${who(CAPY(),'Surprise drop',`At random, a giant WILD capybara 1 to 5 reels wide drops in. It counts as two wilds on every reel it covers. All 5 is a full bath, worth ${cash(FULL)}.`,'#cdeeea')}${who(ART.E,'Bath buckets','One each on reels 1, 3 and 5 spins the wheel for free games.','#ffe3cc')}${who(ART.C,'Baby capybaras',`${HERD} or more anywhere on the board start the capybara stampede.`,'#cdeeea')}
 <h2 style="font-size:20px">Free games</h2><p class="l">The wheel picks how big your capybara is, 1, 2 or 3 reels wide. It stays for the whole bonus as two wilds on every reel it covers.</p><div class="sz">${[1,2,3].map(w=>`<span>${REELS(w)}</span><b>${GAMES[w]} free games</b>`).join('')}</div><p class="l">After every game it paddles over a reel, and every second time its multiplier goes up by 1. Now and then it stretches out a reel wider. A bucket adds one more game. The slices aren’t equally likely.</p>
 <h2 style="font-size:20px">Capybara stampede</h2><p class="l">${RUNS} free spins. On every spin a herd of babies runs across the screen, and some of them sit down as <b>wilds</b> on reels 2 to 5. Now and then one falls asleep and stays wild to the end.</p><p class="l"><b>Start it with ${HERD+1} babies and it all pays ×2. With ${HERD+2}, ×5. With ${HERD+3} or more, ×10.</b></p>
 <h2 style="font-size:20px">Pays per way, × bet</h2>${ptab(PAY,K)}<p>Every bonus pays at least ${minBonus()} × bet.</p>${fine}`};
function mkBlock(b){const e=document.createElement('div');e.className='block';dress(e,b);$('reels').append(e);return e}
// the big one is one wild from top to bottom, so a win runs straight through its middle
const through=(won,b)=>{for(const w of won)w.lit=[...w.cells.filter(([r])=>!under(b,r)),...Array.from({length:w.n},(_,r)=>r).filter(r=>under(b,r)).map(r=>[r,1.5])]};
const dress=(e,b)=>{e.style.setProperty('--w',b.w);e.style.left=b.r*20+'%';e.innerHTML=`<div><div class="z" style="height:104%">${GIANTC(b.w)}</div>${b.x?`<b>×${b.x}</b>`:''}<em class="wl">WILD</em></div>`};
const splash=(e,w,n=26)=>{noise(0,.6,900,.4,250);const[x,y,W2,hh]=mid(e);for(let i=0;i<w;i++)burst(x-W2/2+W2*(i+.5)/w,y+hh*.35,n,['#7fe0ee','#fff','#c9f5f4'],9,{up:5})};
// falls in from above the whole screen
async function plunge(b){const e=mkBlock(b),h=$('reels').getBoundingClientRect(),f=document.createElement('div');e.style.visibility='hidden';const s=e.getBoundingClientRect();f.className='falling';f.style.cssText=`left:${s.x}px;top:${s.y}px;width:${s.width}px;height:${s.height}px`;f.innerHTML=GIANTC(b.w,'open');document.body.append(f);tone(1300,0,.62,'sine',.1,260);
 await calmAnim(f,[{transform:`translateY(${-s.bottom-30}px) rotate(-7deg)`},{transform:'rotate(4deg)',offset:.92},{transform:'none'}],{duration:640,easing:'cubic-bezier(.5,0,.9,.6)'});f.remove();e.style.visibility='';thud(0,.4);boom(0,.12*b.w);shake(4+b.w*3,420);splash(e,b.w);await calmAnim(e,[{transform:'scale(1.06,.88)'},{transform:'scale(.97,1.05)'},{transform:'none'}],{duration:320});return e}
const won2=l=>round(sum(l.map(w=>w.v*(w.x||1)))*K*bet),coverWin=(e,won,b)=>e.classList.toggle('win',won.some(w=>w.n>b.r));
const dry=()=>document.querySelectorAll('.block').forEach(e=>calmAnim(e,[{transform:'none'},{transform:'translateY(105%)'}],{duration:260,easing:'ease-in',fill:'forwards'}).then(()=>e.remove()));
async function play(F){dry();const d=deal(F||{});let cubs=0;const before=r=>babiesOn(d.g).filter(p=>p[0]<r).length;
 await spinReels(d.g,{rnd,scat:'E',on3:[4],tease:'One more bucket for free games...',slow:r=>{const n=before(r);return n<HERD&&(r==4&&n>=HERD-2||r==3&&n==HERD-1)&&`${n} babies! ${HERD-n} more for the stampede...`},on:(c,r,y,el)=>{if(c.s=='C'){squeak(cubs++);nod(el.firstElementChild,1.3,300)}}});let total=0,e;const run=d.babies>=HERD;
 if(d.drop){const w=d.drop.w;lock();say(w>3?'LOOK OUT ABOVE!':'Something is falling...');snd.tense(.6);shake(3,600);await wait(650);e=await plunge(d.drop);if(w>4){say('FULL BATH!');coins(140);shake(14,900);snd.fan();await wait(1300)}else{say(`WILD capybara, ${REELS(w)} wide!`);await wait(450)}unlock()}
 const v=won2(d.won);if(d.wheel||run)lock();if(v){if(d.drop&&d.drop.w<5)through(d.won,d.drop);drawWins(d.won);if(e)coverWin(e,d.won,d.drop);total+=await award(v,d.drop?.w>4?'Ahhh... full bath!':d.won.length>1?`${d.won.length} winners`:'Winner!');if(d.wheel||run)await wait(700)}
 if(d.wheel){undim();document.querySelectorAll('.cell.sE').forEach(e=>e.classList.add('live'));say('Three buckets! Free games!');snd.fan();await wait(1100);const at3=SLICES.map((s,i)=>s==d.wheel?i:-1).filter(i=>i>=0);await wheelShow(SLICES.map(s=>[SLICE(s),SCOL[s]]),any(at3),'How big is your capybara?','Spin it','Every slice is free games. The number is how many reels it covers.');total+=await swimming(d.wheel)}
 else if(run){undim();total+=await stampeding(d.babies)}
 else if(!v)say(d.babies==HERD-1?'Five babies. One more would have started a stampede':d.buckets==2?'Two buckets. Nearly warm enough':'Ready when you are');return total}
async function swimming(w){lock();const f=newSwim(w),s={v:0};await popup(`<div class="pick wide">${GIANTC(w,'open')}</div><h2>WILD capybara, ${REELS(w)} wide!</h2><p><b>${f.n} free games.</b> The capybara is wild: it stands in for any symbol, and counts as two on every reel it covers.</p><p>It paddles along after every game, and its multiplier keeps going up. Buckets add more games.</p>`,'Dip a toe in');html.classList.add('bonus');music(1);info('Bonus '+money(0));show(spinCells(0));const e=await plunge(f.b);await wait(300);let left=f.n,top=1,big=w;
 while(f.i<f.n){const r=swim(f);say2(`<span>Free game <b>${f.i}</b> of ${left}</span><span>Wild wins <b>×${r.b.x}</b></span>`);const bar=$('bar').innerHTML;skip=false;skippable=true;ui();await spinReels(r.g,{rnd:q=>plain()});$('reels').append(e);say2(bar);settle();top=Math.max(top,r.b.x);
  const v=won2(r.won);if(v){through(r.won,r.b);drawWins(r.won);coverWin(e,r.won,r.b);const m=[...r.won].sort((a,b)=>b.v*b.x-a.v*a.x)[0];snd.win(4);floatText(m.x>1?`${short(round(m.v*K*bet))} × ${m.x}`:short(round(m.v*K*bet)),W/2,mid($('reels'))[1],1);await pause(700);addTo(s,v,420);await pause(300)}
  if(r.more){lock();left=f.n;const y=r.g.findIndex(c=>c.some(x=>x.s=='E')),q=cell(y,r.g[y].findIndex(x=>x.s=='E')),[X,Y]=mid(q);nod(q.firstElementChild,1.5,420);burst(X,Y,24,['#7fe0ee','#ffd23c','#fff'],8);snd.up(9);floatText('+1 game',X,Y-20,1);await wait(800)}
  await beat(850);undim();e.classList.remove('win');if(f.i>=f.n)break;lock();const n=r.next,w5=$('reels').clientWidth/5,dx=(n.r-r.b.r)*w5;
  if(r.grow){say('Streeetch!');tone(300,0,.5,'sine',.12,900);dress(e,n);big=n.w;await calmAnim(e,[{transform:`scaleX(${r.b.w/n.w})`},{transform:'scaleX(1.05)'},{transform:'none'}],{duration:620,easing:'cubic-bezier(.3,1.4,.5,1)'});splash(e,n.w,16);floatText(`${n.w} reels wide!`,W/2,H*.4,1);await wait(700)}
  else if(dx){e.style.left=n.r*20+'%';noise(0,.5,500,.13,1300);const k=dx>0?1:-1;await calmAnim(e,[{transform:`translateX(${-dx}px)`},{transform:`translateX(${-dx*.7}px) translateY(-2%) rotate(${k*2}deg)`},{transform:`translateX(${-dx*.35}px) translateY(1%) rotate(${-k*1.5}deg)`},{transform:'none'}],{duration:640,easing:'ease-in-out'})}
  const l=e.querySelector('b');if(l&&n.x!=r.b.x){l.textContent='×'+n.x;nod(l,1.5,320);snd.up(n.x);const[x,y]=mid(l);burst(x,y,14,['#ffd23c','#fff'],6);await wait(150)}}
 const won=await finish(s,'Fully relaxed',`${f.n} free games with a capybara ${REELS(big)} wide, up to ×${top}.`,CAPY('open'),minBonus());html.classList.remove('bonus');show(spinCells(0));return won}

/* ---------- the capybara stampede ---------- */
const squeak=(n=0)=>{tone(980+n%6*90,0,.08,'sine',.12,1500+n%6*90);tone(1300+n%6*90,.09,.07,'sine',.08,1000)},hooves=(ms,v=.16)=>{for(let t=0;t<ms;t+=62)noise(t/1000,.045,240+Math.random()*160,v*(.6+Math.random()*.6))};
const boardBox=()=>{const b=$('reels').getBoundingClientRect();return{x:b.x,y:b.y,w:b.width/5,h:b.height/4}};
// one baby gallops from the left edge to x (or right off the screen), size px wide
async function gallop(x,y,size,ms,delay=0,from=-size){const e=document.createElement('div');e.className='run';e.style.cssText=`width:${size}px;height:${size}px;left:0;top:${y-size/2}px`;e.innerHTML=`<div>${RUNNER}</div>`;e.style.visibility='hidden';document.body.append(e);await wait(delay);e.style.visibility='';if(Math.random()<.5)add({x:from+size*.4,y:y+size*.4,vx:-1,vy:-.6,g:-.02,d:.04,s:7,c:'#ffffff90',k:2});await calmAnim(e,[{transform:`translateX(${from}px)`},{transform:`translateX(${x-size/2}px)`}],{duration:ms});e.remove()}
const wildBaby=(r,y,z)=>{const c=cell(r,y),t=document.createElement('template');t.innerHTML=cellHTML({s:'W',h:z?BABYZ:BABYW});c.replaceWith(t.content.firstElementChild);return cell(r,y)};
async function stampeding(n){lock();const from=[...document.querySelectorAll('.cell.sC')];from.forEach(e=>e.classList.add('live'));say(`${n} baby capybaras!`);snd.fan();for(let i=0;i<n;i++)squeak(i);await wait(1000);say('Do you hear that?');hooves(1900,.12);shake(3,1800);await wait(1000);
 // the whole herd thunders over the screen
 say('STAMPEDE!');hooves(1900,.26);shake(8,1700);music(0);await Promise.all(Array.from({length:24},(_,i)=>gallop(W+90,H*(.12+.8*((i*7)%24)/24),54+Math.random()*30,900+Math.random()*350,i*48)));
 await moreX({valueOf:()=>n-HERD+3,toString:()=>''+n},'babies',{money,tone,coins});
 await popup(`<div class="pick">${BABYW}${RUNNER}${BABYZ}</div><h2>Capybara stampede!</h2><p><b>${RUNS} free spins.</b> The herd runs through on every one, and some of the babies sit down as <b>wilds</b>.</p><p>If one falls asleep, it stays wild to the end.</p>`,'Let them run');
 html.classList.add('bonus');music(1);info('Bonus '+money(0));show(spinCells(0));const f=newHerd(),s={v:0},naps=[];let sat=[],seats=0;
 while(f.i<f.n){const q=stampede(f);say2(`<span>Stampede <b>${f.i}</b> of ${f.n}</span><span>Asleep <b>${q.had.length}</b></span>`);const bar=$('bar').innerHTML,b=boardBox(),size=Math.min(b.w,b.h)*1.05;
  // whoever was only resting gets up and leaves
  sat.forEach(([r,y],i)=>gallop(W+60,b.y+(y+.5)*b.h,size,650,i*40,b.x+r*b.w));unlock();await spinReels(q.before.map(c=>c.map(x=>x.b?{...x,h:BABYZ}:x)),{rnd:()=>plain()});say2(bar);settle();lock();
  hooves(1000,.2);shake(3,800);const seat=q.sit,extra=5;await Promise.all([...Array.from({length:extra},(_,i)=>gallop(W+60,b.y+b.h*(.2+3.6*Math.random()),size*(.8+Math.random()*.25),850+Math.random()*250,i*85)),...seat.map(async([r,y],i)=>{const x=b.x+(r+.5)*b.w,Y=b.y+(y+.5)*b.h;await gallop(x,Y,size,420+r*110,120+i*105);const e=wildBaby(r,y);squeak(i);puff(x,Y+b.h*.3,6,2);burst(x,Y,10,['#ffcf4a','#fff','#7fe0ee'],5);nod(e.firstElementChild,1.45,340)})]);G=q.g;seats+=seat.length;sat=seat.filter(p=>p!==q.nap);
  if(q.nap){const[r,y]=q.nap,e=wildBaby(r,y,1),[X,Y]=mid(e);nod(e.firstElementChild,.85,420);tone(520,0,.5,'sine',.09,300);tone(300,.5,.4,'sine',.07,240);floatText('zzz... it stays!',X,Y-26,1);await wait(750);const o=document.createElement('div');o.className='nap';o.style.cssText=`left:${r*20}%;top:${y*25}%`;o.innerHTML=BABYZ;$('reels').append(o);naps.push(o)}
  unlock();const v=won2(q.won);if(v){drawWins(q.won);const m=Math.max(...q.won.map(w=>w.v));snd.win(4);floatText(short(round(m*K*bet)),W/2,mid($('reels'))[1],1);await pause(800);addTo(s,v,420);await pause(300)}else say2(bar);
  await beat(850);undim();document.querySelectorAll('.lines').forEach(e=>e.remove())}
 lock();const b=boardBox();naps.forEach(o=>nod(o));const won=await finish(s,'What a stampede!',`${seats} babies sat down over ${f.n} spins${f.naps.length?`, and ${f.naps.length} never got up`:''}.`,BABYW+BABYZ,minBonus());html.classList.remove('bonus');show(spinCells(0));return won}

const syncBet=()=>GAME.sync?.();
/* ---------- controls ---------- */
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred;syncBet();}ui()};
$('den').onclick=()=>{if(busy)return;
 open(`<h2>Coin size</h2><p>Bets, prizes and bonuses all scale together.</p><div class="dens">${DENS.map(d=>`<button data-d="${d}" class="${d==den?'on':''}"><b>${coinText(d)}</b><span>Bets ${coinText(BETS[0]*d)} to ${coinText(BETS.at(-1)*d)}${GAME.top?`<br>${GAME.top[0]} ${short(GAME.top[1]*BETS[0]*d)} to ${short(GAME.top[1]*BETS.at(-1)*d)}`:''}</span></button>`).join('')}</div><button id="no" class="alt">Close</button>`);$('no').onclick=close;
 $('over').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{den=+b.dataset.d;bet=cred*den;close();info('');syncBet();ui();say(bal<bet?POOR:`Playing ${coinText(den)} coins`)})};
$('bets').onclick=e=>{const b=+e.target.dataset.b;if(b&&!busy){cred=b;bet=cred*den;syncBet();ui()}};
const press=()=>skippable?hurry():spin();$('spin').onclick=press;
/* Space and Enter play the game whatever was clicked last. Buttons never keep focus, because a browser
   can swallow keys sent to a focused button once it is switched off (as it is during bonuses). */
const isUp=id=>$(id)&&!['','none'].includes($(id).style.display);
function playKey(){if(isUp('over')){$('ok')?.click();return}if($('go')){$('go').click();return}if(GAME.key?.())return;if(!$('spin').disabled)press()}
$('spin').addEventListener('focus',()=>{if(!$('spin').matches(':focus-visible'))$('spin').blur()});
addEventListener('keydown',e=>{
 if(e.key=='Escape'&&isUp('over')&&$('no'))close();
 if(e.code!='Space'&&e.key!='Enter')return;
 const a=document.activeElement,box=['over'].find(isUp);
 if(a&&a.matches('input,select,textarea'))return;
 if(a&&a.matches('button,a')&&a!=$('spin')&&!a.disabled&&(box?$(box).contains(a):a.matches(':focus-visible')&&tabbed)){if(e.repeat)e.preventDefault();return}
 e.preventDefault();if(e.repeat)return;if(a&&a!=document.body)a.blur();playKey()});
let tabbed=false;addEventListener('keydown',e=>{if(e.key=='Tab')tabbed=true},true);addEventListener('pointerdown',()=>tabbed=false,true);
$('cash').onclick=()=>{if(busy||!bal)return;const a=bal;tellEvent('cash',a);bal=0;ui();snd.cash();coins(50);if(!inLobby)popup(`<h2>Cashed out</h2><div class="huge">${money(a)}</div>`,'Done')};
$('dep').onclick=()=>{if(busy)return;open('<h2>Deposit</h2><label>Play money $ <input id="amt" type="text" inputmode="decimal" autocomplete="off" maxlength="18" style="width:178px"></label><p id="err" role="alert"></p><div class="side"><button id="put">Deposit</button><button id="no" class="alt">Cancel</button></div>');
 const go=()=>{const c=Math.round(dollars('amt')/DENOM);const no=depositProblem(c);if(no){$('err').textContent=no;return}bal+=c;tellEvent('deposit',c);close();ui();say('Ready when you are');boing(.05)};$('put').onclick=go;$('no').onclick=close;$('amt').onkeydown=e=>{if(e.key=='Enter')go()};$('amt').focus()};
$('mute').onclick=()=>{muted=!muted;$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};
const who=(a,b,t,c)=>`<div class="who"><i ${c?`style="--b:${c}"`:''}>${a}</i><div><b>${b}</b><br>${t}</div></div>`;
$('help').onclick=()=>popup(GAME.help(),'Got it');
const ptab=(P,k,heads=[3,4,5])=>`<div class="ptab" style="--pc:${heads.length}"><span></span>${heads.map(h=>`<b>${h}</b>`).join('')}${Object.entries(P).map(([s,p])=>symArt({s})+p.slice(1).map(x=>`<span>${(x*k).toFixed(2)}</span>`).join('')).join('')}</div>`,fine='<p>Built to pay back about 96% over time. Play money only.</p>';
GAME.init?.();syncBet();ui();
}
