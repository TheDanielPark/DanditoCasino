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
const minBonus=()=>wild()?250:5;

/* a wheel over the board. slices: [label, color], stops on the one asked for */
async function wheelShow(slices,stop,title,label='Spin it',note=''){lock();const n=slices.length,o=document.createElement('div');o.id='wheelr';const pt=(a,r)=>`${(100+Math.sin(a)*r).toFixed(1)} ${(100-Math.cos(a)*r).toFixed(1)}`,A=2*Math.PI/n;
 o.innerHTML=`<h2>${title}</h2><div class="whl"><svg viewBox="0 0 200 200"><g class="disc">${slices.map(([t,c],i)=>`<path d="M100 100L${pt((i-.5)*A,94)}A94 94 0 0 1 ${pt((i+.5)*A,94)}Z" fill="${c}" ${o3}/>`).join('')}${slices.map(([t],i)=>`${t[0]=='<'?`<g transform="rotate(${i*360/n} 100 100) translate(80 12) scale(.67)">${t.replace('<svg ','<svg width="60" height="60" ')}</g>`:n>10?`<text transform="rotate(${i*360/n-90} 100 100)" x="159" y="${t.length>3?105.500:107}" text-anchor="middle" font-size="${t.length>3?15:20}" fill="#fff" class="tx">${t}</text>`:`<text transform="rotate(${i*360/n} 100 100)" x="100" y="38" text-anchor="middle" font-size="${t.length>5?14:t.length>3?18:24}" fill="#fff" class="tx">${t}</text>`}`).join('')}</g><circle cx="100" cy="100" r="96" fill="none" stroke="#ffd23c" stroke-width="7"/><circle cx="100" cy="100" r="17" fill="#ffd23c" ${o3}/></svg><i></i></div>${note?`<p class="wn">${note}</p>`:''}<button id="go">${label}</button>`;document.body.append(o);slam(o.querySelector('.whl'),420);const disc=o.querySelector('.disc');disc.style.transformOrigin='100px 100px';
 await new Promise(r=>{$('go').onclick=r});$('go').style.visibility='hidden';const end=360*6-stop*360/n+(Math.random()-.5)*300/n,D=calm?1:4200;for(let i=0,t=0;i<46;i++){t=(i/46)**2.6*4;tone(700+Math.random()*80,t,.03,'square',.05)}
 disc.animate([{transform:'rotate(0)'},{transform:`rotate(${end}deg)`}],{duration:D,easing:'cubic-bezier(.12,.6,.12,1)',fill:'forwards'});await wait(D+250);o.classList.add('hit');snd.fan();burst(W/2,H*.35,40,['#ffd23c','#fff',slices[stop][1]],9);await wait(1100);await calmAnim(o,[{opacity:1},{opacity:0}],{duration:220});o.remove()}
const o3=`stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"`;
// play back a chain of wins on a falling board. Each group shows what it paid, then clears and the rest drops
async function cascade(d,k,{win,cleared,cols}={}){let t=0,n=0;for(const s of d.drops){n++;for(const i of s.gone)T[i/20|0][i%20]?.classList.add('win');for(const[j,w]of [...s.won].sort((a,b)=>b.v-a.v).entries()){const b=round((w.base??w.v)*k*bet),v=w.x>1?b*w.x:b;t+=v;if(j>2)continue;let x=0,y=0;w.cells.forEach(([r,q])=>{const m=mid(T[r][q]);x+=m[0];y+=m[1]});if(v)floatText(w.x>1?`${short(b)} × ${w.x}`:short(v),x/w.n,y/w.n,w.x>1||v>bet*2)}
  pop(n);snd.win(Math.min(5,n));if(n>1)say(`${n} in a row!`);info('Win '+money(t));win?.(s,n);await pause(480);await clearOut(s.gone,cols);cleared?.(s,n);await fall(s.next);await pause(90)}return t}
const TUNE={ms:130,up:0,hat:1,n:[0,4,7,4,9,-1,7,-1,5,9,12,9,7,-1,4,-1,2,5,9,5,7,-1,4,-1,2,4,2,-1,0,-1,-1,-1],b:[0,-1,7,-1,5,-1,0,-1,-3,-1,4,-1,7,-1,7,-1]};
const NAMEM={grab:'Grab',swap:'Swap',drop:'Drop',shake:'Shake',giant:'Giant plush'},KIND={U:'unicorns',R:'robots',D:'dinos',F:'frogs',P:'penguins',O:'octopuses',Y:'ducks'};
let used=0;const drawCharge=(n,cur=-1,order=[])=>{$('charge').innerHTML=`<span>Claw charge</span><div>${[0,1,2,3,4].map(i=>{const f=Math.max(0,Math.min(1,n/EACH-i));return`<i class="${f>=1?'full':''} ${i<used?'used':''} ${i==cur?'now':''}" style="--f:${f}">${i==4?ICON.giant:order[i]?ICON[order[i]]:svg('<text x="30" y="43" text-anchor="middle" font-size="38" fill="#fff" class="tx">?</text>')}</i>`}).join('')}</div>`};
const drawJ=()=>{$('jps').innerHTML=[...JACK].reverse().map(j=>`<div class="${j[0]}">${cap2(j[0])}<b>${cash(jackX(j))}</b></div>`).join('')};
const GAME={sync:()=>drawJ(),get top(){return['Grand capsule',jackX(JACK[3])]},big:['Big grab!','Huge grab!','Jackpot shelf!','Cleaned it out!','Banned from the arcade!'],confetti:['#ff3f8e','#ffd23c','#7df6ff','#c77dff','#fff'],
 bonus:()=>({tokens:3+grade()}),dance:on=>$('hero').classList.toggle('dance',on),key:()=>{if(dropTap){dropTap();return true}},
 init(){$('back').innerHTML=ARCADE;$('scene').innerHTML=`<div id="hero"><div class="sway">${CLAW(1)}</div></div><div id="charge"></div><div id="jps"></div>`;drawJ();drawCharge(0);setGrid(6,6);table(board());$('hero').onclick=()=>{if(!busy){tone(600,0,.1,'square',.05,300);$('hero').firstElementChild.innerHTML=CLAW(0);setTimeout(()=>$('hero').firstElementChild.innerHTML=CLAW(1),300)}}},
 help:()=>`<h2>How to play</h2><p class="l">Five or more of the same plushie touching each other win and drop away. New ones fall in, and one spin can win many times. The star capsule is WILD.</p>
 <h2 style="font-size:21px">Charge the claw</h2><p class="l">Every winning plushie charges it. Each ${EACH} earn a move, played once the board goes quiet, in a random order:</p>
 ${who(ICON.grab,'Grab','Takes away every one of the most common plushie.','#ff9dc8')}${who(ICON.swap,'Swap','Turns one kind into another.','#c77dff')}${who(ICON.drop,'Drop','Lets go of 4 to 7 wilds.','#ffe9a8')}${who(ICON.shake,'Shake','Tips out the two cheapest kinds.','#4aa8ff')}${who(ICON.giant,'Giant plush','The fifth charge. A giant 3 by 3 wild, which splits into two 2 by 2 wilds, then nine single ones.','#ffd3e4')}
 ${who(ART.E,'Tokens','One per reel at most. Three or more open the prize machine.','#ffe9a8')}<h2 style="font-size:21px">The prize machine</h2><p class="l">${GRABS[3]} grabs, plus one for each extra token. The claw drops straight down when you tap, so line it up. With good aim it grabs the capsule most of the time, but it can still lose its grip on the way up. A miss or a drop pays nothing. The belt speeds up with every grab.</p><div class="sz"><span>Cash</span><b>${cash(2)} to ${cash(20)}</b><span>Multiplier for everything so far</span><b>×2, ×3 or ×5</b><span>Extra grabs</span><b>+2</b>${JACK.map(j=>`<span>${cap2(j[0])}</span><b>${cash(jackX(j))}</b>`).join('')}</div>
 <h2 style="font-size:21px">What a group pays</h2>${ptab(Object.fromEntries(STRIP.map(([s])=>[s,[0,PRICE[s],PRICE[s]*3,PRICE[s]*7,PRICE[s]*40]])),K,['5','8','10','15'])}<p>× bet. Every bonus pays at least ${minBonus()} × bet.</p><p><b>Start the bonus with 4 tokens and it all pays ×2. With 5, ×5.</b></p>${fine}`};
const cap2=s=>s[0]+s.slice(1).toLowerCase(),armAt=(r,w=2)=>{const e=document.createElement('div');e.className='arm';e.style.setProperty('--w',w);e.style.left=(r+.5)*100/6+'%';e.style.top='0';e.innerHTML=CLAW(1);$('reels').append(e);$('hero').classList.add('away');return e};
const armGo=(e,y0,y1,ms,ease='ease-in-out')=>calmAnim(e,[{transform:`translateY(${y0}px)`},{transform:`translateY(${y1}px)`}],{duration:ms,easing:ease,fill:'forwards'});
async function move(q){lock();const hR=$('reels').clientHeight,ch=hR/6;say(q.t=='grab'?`Grab! All the ${KIND[q.k]}`:q.t=='swap'?`Swap! ${cap2(KIND[q.a])} turn into ${KIND[q.b]}`:q.t=='drop'?`Drop! ${q.cells.length} wilds`:q.t=='shake'?'Shake it!':'');const at2=i=>T[i/20|0][i%20];
 if(q.t=='grab'){const a=armAt(2.5,2.6);whoosh();await armGo(a,-hR*.8,hR*.12,480);a.innerHTML=CLAW(0);tone(500,0,.12,'square',.06,250);const[x,y]=mid(a),L=[...q.gone];L.forEach(i=>at2(i).classList.add('win'));await wait(260);await Promise.all(L.map(async(i,n)=>{const e=at2(i),[X,Y]=mid(e);e.classList.add('big');await wait(n*28);pop(n%9);await calmAnim(e,[{transform:'none'},{transform:`translate(${x-X}px,${y-Y+20}px) scale(.5)`}],{duration:320,easing:'ease-in',fill:'forwards'});e.style.opacity=0}));shake(5,250);await armGo(a,hR*.12,-hR,420,'ease-in');a.remove();L.forEach(i=>at2(i).remove());await fall(q.next)}
 if(q.t=='shake'){tone(120,0,.7,'sawtooth',.07,90);shake(14,800);await calmAnim($('reels'),[...Array(11)].map((_,i)=>({transform:`rotate(${i%2?2:-2}deg)`})),{duration:700});await Promise.all([...q.gone].map(async(i,n)=>{const e=at2(i);await calmAnim(e,[{transform:'none'},{transform:`translateY(${hR}px) rotate(${n%2?200:-200}deg)`}],{duration:460,delay:n*14,easing:'ease-in',fill:'forwards'});e.remove()}));await fall(q.next)}
 if(q.t=='swap'){for(const[n,i]of q.cells.entries()){const e=at2(i);calmAnim(e,[{transform:'none'},{transform:'rotateY(90deg)'}],{duration:130}).then(()=>{const m=redraw(i/20|0,i%20,{s:q.b});calmAnim(m,[{transform:'rotateY(-90deg)'},{transform:'scale(1.2)'},{transform:'none'}],{duration:220});const[x,y]=mid(m);burst(x,y,8,['#c77dff','#fff'],5)});pop(n%10);await wait(60)}await wait(450)}
 if(q.t=='drop'){const a=armAt(2.5,2);await armGo(a,-hR*.7,-hR*.22,360);for(const i of q.cells){await toss(ART.W,mid(a),mid(at2(i)),300);const e=redraw(i/20|0,i%20,{s:'W'});slam(e,240);const[x,y]=mid(e);burst(x,y,12,['#ffd23c','#c77dff','#fff'],6);snd.land(4)}await armGo(a,-hR*.22,-hR,300);a.remove();await wait(200)}
 $('hero').classList.remove('away');await wait(250);unlock()}
async function giant(q){lock();const n=q.size,hR=$('reels').clientHeight;say(n==3?'THE GIANT PLUSH!':n==2?'It splits in two!':'Nine little ones!');const E2=[];if(n==3){snd.tense(.9);shake(6,900);await wait(900)}
 for(const[r,y]of q.boxes){const e=document.createElement('div');e.className='mega';e.style.cssText=`left:${r*100/6}%;top:${y*100/6}%;width:${n*100/6}%;height:${n*100/6}%`;e.innerHTML=n>1?ART.U:ART.W;$('reels').append(e);E2.push(e);
  if(n==3){const a=armAt(r+1,3);await Promise.all([armGo(a,-hR*1.1,hR*y/6-hR*.36,900),calmAnim(e,[{transform:`translateY(${-hR*1.1}px)`},{transform:'none'}],{duration:900,easing:'ease-in-out'})]);boom();shake(14,500);a.innerHTML=CLAW(1);armGo(a,hR*y/6-hR*.36,-hR*1.2,400).then(()=>a.remove())}else{slam(e,300);thud(0,.25);await wait(n==2?220:70)}const[x,Y]=mid(e);burst(x,Y,16*n,['#ff3f8e','#ffd23c','#fff','#c77dff'],4+n*2)}
 q.boxes.forEach(([r,y])=>{for(let i=0;i<n;i++)for(let j=0;j<n;j++)redraw(r+i,y+j,{s:'W'})});await wait(n==3?900:500);E2.forEach(e=>calmAnim(e,[{opacity:1},{opacity:0}],{duration:200}).then(()=>e.remove()));await wait(200);$('hero').classList.remove('away');unlock()}
async function play(F){const f=F||{},d=deal(f);let total=0,n=0,t=0,c=f.charge||0,k=0;used=0;const order=[];drawCharge(c);await dropAll(d.g,{scat:'E',tease:'One more token opens the prize machine!',on:(x,r,y,e)=>{if(x.s=='E'){snd.land(n++*2);nod(e.firstElementChild,1.4,360)}}});
 for(const q of d.steps){if(q.t=='win'){k++;const v=await cascade({drops:[{won:q.won,gone:q.gone,next:q.next}]},K,{win:()=>{const from=[...q.gone].slice(0,5).map(i=>mid(T[i/20|0][i%20]));from.forEach((p,i)=>setTimeout(()=>toss(ART.E,p,mid($('charge')),340,180),i*50));setTimeout(()=>{c=q.charge;drawCharge(c,-1,order)},330);if(q.earned)setTimeout(()=>{snd.up(6);nod($('charge'),1.12)},360)},cols:['#fff','#ffd23c','#ff8fc8']});t+=v;info('Win '+money(t));if(k>1)say(`${k} in a row!`)}
  else if(q.t=='giant'){if(q.size==3){used=4;drawCharge(c,4,order);used=5}await giant(q)}else{order[used]=q.t;drawCharge(c,used,order);await pause(300);await move(q);used++;drawCharge(c,-1,order)}}
 const go=d.tokens>2;if(go)lock();if(t)total+=await award(t,d.giant?'The giant delivers!':'Nice grab');if(go){await wait(500);total+=await machine(d.tokens)}else if(!t)say(d.tokens==2?'Two tokens. So close':'Ready when you are');return total}
/* ---------- the prize machine ---------- */
let dropTap=null;
async function machine(n){lock();T.flat().forEach(e=>e?.classList.contains('sE')&&e.classList.add('win'));say(`${n} tokens!`);snd.fan();await wait(1200);let left=GRABS[Math.min(6,n)];const s={v:0};let done=0,got=0;
 await moreX(n,'tokens',{money,tone,coins});await popup(`<div class="pick">${CAPSULE(CAPC[0])}${CAPSULE(CAPC[3])}${CAPSULE(CAPC[1])}</div><h2>Prize machine!</h2><p><b>${left} grabs.</b> The claw drops straight down when you tap, so line it up. Good aim grabs most of the time, but it can still slip.</p><p>Inside: cash, multipliers, extra grabs or a jackpot.</p>`,'Insert token');
 const keep=G;music(1);info('Bonus '+money(0));$('reels').className='tb';const w=$('reels').clientWidth,h=$('reels').clientHeight,CW=w*.31;$('hero').classList.add('away');
 while(left>0){left--;done++;say2(`<span>Tap to drop</span><span>Grabs left <b>${left+1}</b></span>`);$('reels').innerHTML=`<div id="prize"><div class="aim"></div><div class="belt">${Array.from({length:12},(_,i)=>`<i style="width:${CW}px;height:100%">${CAPSULE(CAPC[i%5])}</i>`).join('')}</div><div class="fl"></div><div class="arm">${CLAW(1)}</div></div>`;const P2=$('prize'),belt=P2.querySelector('.belt'),arm=P2.querySelector('.arm');
  const A=-CW*5-CW*.3,Z=-CW*.3,back=done%2==0,mv=belt.animate([{transform:`translateX(${back?Z:A}px)`},{transform:`translateX(${back?A:Z}px)`}],{duration:Math.max(1900,3300-done*200),iterations:Infinity}),B=$('spin');mv.currentTime=Math.random()*1500;skippable=false;
  await new Promise(r=>{dropTap=()=>{dropTap=null;mv.pause();r()};B.disabled=false;B.textContent='Drop';B.onpointerdown=P2.onpointerdown=B.onclick=()=>dropTap?.()});B.onclick=press;B.onpointerdown=null;B.textContent='Spin';B.disabled=true;
  // how much of the nearest capsule is under the claw. That alone decides it
  let caps=null,d=1e9;belt.querySelectorAll('i').forEach(e=>{const x=mid(e.firstElementChild)[0]-mid(arm)[0];if(Math.abs(x)<Math.abs(d)){d=x;caps=e.firstElementChild}});const wide=mid(caps)[2]*52/60,on=Math.max(0,1-Math.abs(d)/wide),hit=on>=NEEDS,ok=hit&&R()<HOLD,touch=on>=.2,c=ok?capsule():null,down=h*.5,go=(to,a,b,ms,ease='ease-in-out')=>calmAnim(to,[{transform:a},{transform:b}],{duration:ms,easing:ease,fill:'forwards'});
  whoosh(0,.14);await armGo(arm,0,down,480,'ease-in');arm.innerHTML=CLAW(0);thud(0,.3);say(hit?'It’s got it...':touch?'Just the edge...':'Nothing there...');
  if(!hit&&touch)calmAnim(caps,[{transform:'none'},{transform:`translateX(${d>0?9:-9}px) rotate(${d>0?14:-14}deg)`},{transform:`rotate(${d>0?-6:6}deg)`},{transform:'none'}],{duration:520});await wait(hit?260:420);
  if(ok){const lift=-down*.9;snd.tense(.6);await Promise.all([armGo(arm,down,h*.06,800),go(caps,'none',`translateY(${lift}px)`,800)]);say('Got one!')}else if(hit){const up=.35+Math.random()*.4,y=-down*up;snd.tense(.6);await Promise.all([armGo(arm,down,down*(1-up),620),go(caps,'none',`translateY(${y}px)`,620)]);await calmAnim(caps,[{transform:`translateY(${y}px)`},{transform:`translateY(${y}px) rotate(-7deg)`},{transform:`translateY(${y+5}px) rotate(7deg)`},{transform:`translateY(${y+8}px)`}],{duration:340,fill:'forwards'});arm.innerHTML=CLAW(1);say('It slipped!');snd.down();armGo(arm,down*(1-up),h*.02,600);await calmAnim(caps,[{transform:`translateY(${y+8}px)`,easing:'ease-in'},{transform:'none',offset:.6},{transform:'translateY(-14px)',offset:.8},{transform:'none'}],{duration:520,fill:'forwards'});thud(0,.3);{const[x,q]=mid(caps);puff(x,q+14,8,3)}}else{tone(330,0,.18,'triangle',.1,240);tone(240,.18,.3,'triangle',.1,150);await armGo(arm,down,h*.02,520);say(touch?'So close! Just missed it':'Missed!')}await wait(200);
  if(!ok){const g=document.createElement('div');g.className='got';g.innerHTML=`<span class="out miss">${hit?'Dropped':'Miss'}</span>`;P2.append(g);slam(g,300);await wait(1050);continue}
  got++;const col=caps.querySelectorAll('path')[0].getAttribute('fill'),g=document.createElement('div');g.className='got';let txt='',v=0;if(c.t=='cash')v=round(c.v*bet),txt=short(v);if(c.t=='jack')v=round(c.v*bet),txt=`${cap2(c.n)}<small>${short(v)}</small>`,$('jps').querySelector('.'+c.n).classList.add('hit');if(c.t=='x')txt='×'+c.v;if(c.t=='plus')txt='+2 grabs';
  g.innerHTML=`<span class="out">${txt}</span>`;P2.append(g);{const q=P2.getBoundingClientRect();g.style.left=Math.max(q.width*.24,Math.min(q.width*.76,mid(caps)[0]-q.x))+'px'}const[x,y]=mid(g);burst(x,y,30,[col,'#fff','#ffd23c'],8);slam(g,360);c.t=='jack'?(snd.fan(),coins(70),shake(9,600)):snd.up(done);
  if(c.t=='x'){say(s.v?`Everything so far ×${c.v}!`:`×${c.v}, but nothing to multiply yet`);await wait(500);if(s.v)addTo(s,s.v*(c.v-1),700)}else if(c.t=='plus'){left+=2;say('Two more grabs!')}else{if(c.t=='jack')say(`The ${cap2(c.n)}! ${short(v)}`);addTo(s,v,400)}
  await wait(c.t=='jack'?1900:1150);$('jps').querySelector('.hit')?.classList.remove('hit')}
 $('hero').classList.remove('away');const won=await finish(s,'Prizes for days',`${got} out of ${done} grabs landed.`,ART.U+ART.F,minBonus());used=0;drawCharge(0);table(keep);return won}

const syncBet=()=>GAME.sync?.();
/* ---------- controls ---------- */
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred}syncBet();ui()};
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
