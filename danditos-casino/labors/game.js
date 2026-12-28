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
const TUNE={ms:140,up:-7,n:[0,-1,-1,0,7,-1,-1,5,3,-1,5,-1,2,-1,0,-1,0,-1,-1,3,8,-1,-1,7,10,-1,8,-1,7,-1,-1,-1],b:[0,-1,0,0,-4,-1,-4,-1,-2,-1,-2,-2,0,-1,0,-1]};
const pv=v=>Math.round(v*bet),cashH=(v,h)=>{const t=short(pv(v));return`<div class="cs">${h?HADES:HERC}<b style="--n:${t.length}">${t}</b></div>`};
const dressC=(c,h)=>c.s=='P'?{...c,k:h?'hd':'',h:cashH(c.v,h)}:c,dress=(g,h)=>g.map(q=>q.map(c=>dressC(c,h)));
const rnd=r=>{const x=R();return x<.05&&!html.classList.contains('under')?{s:'E'}:x<.17?dressC({s:'P',v:prize(r)},html.classList.contains('under')):x<.2&&r&&r<4?{s:'W'}:x<.22&&r&&r<4&&html.classList.contains('olym')?{s:'Z'}:plain()};
const JN={GRAND:'Grand',MAJOR:'Major',MINOR:'Minor',MINI:'Mini'},drawJ=()=>{$('jps').innerHTML=Object.entries(JP).map(([k,v])=>{const t=short(v*bet);return`<div class="${k}">${JN[k]}<b${k!='GRAND'&&t.length>6?` style="zoom:${6/t.length}"`:''}>${t}</b></div>`}).join('')};
let drawn=0;const GAME={big:['Mighty!','Heroic!','Godlike!','Olympian!','Immortal!'],confetti:['#ffd23c','#c8322b','#fff','#2f7be0'],get top(){return['Grand',JP.GRAND]},
 bonus:()=>({bolts:3+grade()}),
 dance:on=>$('hero').classList.toggle('dance',on),sync(){drawJ();if(!busy&&bet!=drawn&&!html.classList.contains('under'))show(dress(G.map(q=>q.map(c=>c.s=='P'?{s:'P',v:c.v}:c))));drawn=bet},
 init(){$('back').innerHTML=BACKS;$('scene').innerHTML=`<div id="jps"></div><div id="hero"><div class="sway">${HERO()}</div></div>`;drawJ();setGrid(5,3);show(dress([0,1,2,3,4].map(r=>[0,1,2].map(y=>r==2&&y==1?{s:'E'}:(r+y)%4==1?{s:'P',v:prize(r)}:plain()))));$('hero').onclick=()=>{if(!busy){thud(0,.4);shake(4,200);nod($('hero'))}}},
 help:()=>`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 25 lines. The sun is WILD on reels 2 to 4.</p>
 ${who(HERC,'Connect the prizes',`Every Hercules carries cash. If one lands on reel 1 you win it, and if the next reel has one too you win that as well, and so on. A reel without one breaks the chain. Prizes get bigger toward reel 5, where they run from ${CASH[4][0][0]} to ${CASH[4].at(-1)[0]} × bet.`,'#f3b98a')}
 ${who(HADES,'Hades','At random he makes the board twice as tall for one spin. It’s one big screen of 6 rows packed with prizes, so a prize anywhere on a reel connects to any prize on the next one, top or bottom. At least three reels always connect.','#cfe8d2')}
 ${who(ART.E,'Mount Olympus',`One bolt per reel at most. Three or more start ${FREE} free spins with many more prizes. Three more add ${MORE} spins.`,'#cfe0ff')}
 ${who(ART.Z,'The wheel','Only on Olympus. If it joins the chain, the wheel multiplies everything connected, from ×2 to ×25, or adds a jackpot from the Mini to the Grand. Slices aren’t equally likely.','#e6d3fa')}
 <h2 style="font-size:20px">Pays per line, × bet</h2>${ptab(PAY,K/LINES.length)}<p>Every bonus pays at least ${minBonus()} × bet.</p><p><b>Start the bonus with 4 bolts and it all pays ×2. With 5, ×5.</b></p>${fine}`};
const growl=()=>{tone(70,0,1.1,'sawtooth',.16,42);tone(74,0,1.1,'sawtooth',.12,40);noise(0,1,170,.35,60,'lowpass')},crack=(v=1,rate=1)=>clip('bolt3',v,rate);
const flash=(c='#fffbe0',ms=260,a=.85)=>{const e=document.createElement('div');e.style.cssText=`position:fixed;inset:0;z-index:8;background:${c};pointer-events:none`;document.body.append(e);calmAnim(e,[{opacity:calm?.25:a},{opacity:0}],{duration:ms}).then(()=>e.remove());if(calm)setTimeout(()=>e.remove(),200)};
// a jagged bolt between two points of the board, in cells
const zig=(a,b,j=.13)=>{const n=5,p=[];for(let i=0;i<=n;i++){const k=i/n,e=i%n?1:0;p.push([(a[0]+(b[0]-a[0])*k+(Math.random()-.5)*j*e+.5)*100,(a[1]+(b[1]-a[1])*k+(Math.random()-.5)*j*4*e+.5)*100])}return p.map(q=>q.map(x=>x.toFixed(0)).join()).join(' ')};
/* the chain: lightning jumps from reel to reel and picks up every prize on the way */
async function chain(l,pre='Win ',from=0){document.querySelectorAll('.lines').forEach(e=>e.remove());if(!l.n||!l.v&&!l.wheel)return 0;const big=l.n>2||l.wheel,green=html.classList.contains('under');if(big)lock();$('reels').classList.add('chain');$('reels').insertAdjacentHTML('beforeend',`<svg class="zap" viewBox="0 0 500 ${ROWS*100}" preserveAspectRatio="none"></svg>`);const z=document.querySelector('.zap');let t=0,last=null;
 const step=big?ms=>wait(ms):pause;for(let r=0;r<l.n;r++){const here=l.cells.filter(c=>c[0]==r);if(last)for(const c of here){const p=zig(last,[r,c[1]]);z.insertAdjacentHTML('beforeend',`<polyline points="${p}" fill="none" stroke="${green?'#1f9a3c':'#ff9d1e'}" stroke-width="15" opacity=".7" stroke-linejoin="round"/><polyline points="${p}" fill="none" stroke="${green?'#c8ffb0':'#fffbe0'}" stroke-width="6" stroke-linejoin="round"/>`)}
  let v=0;for(const[,y,x]of here){const e=cell(r,y),[X,Y]=mid(e);e.classList.add('link');{const k=[1.12,1.12,1.3,1.42,1.75][r];e.firstElementChild.style.transformOrigin=`${r?r>3?'100%':'50%':'0%'} ${y==0?'8%':y==ROWS-1?'96%':'50%'}`;calmAnim(e.firstElementChild,[{transform:'none'},{transform:`scale(${k})`,offset:.35},{transform:`scale(${1+(k-1)*.35})`}],{duration:300+r*70,fill:'forwards'});e.style.zIndex=2+r}v+=pv(x);burst(X,Y,6+r*6,green?['#7dff5a','#fff']:['#ffd23c','#fff','#ff8a2b'],4+r*1.500)}
  if(r){noise(0,.12,2600,.22+r*.05,700);shake(1+r*2,140)}[0,4,7].forEach((k,i)=>pluck(r*4+k,i*.04,.13));t+=v;info(pre+money(from+t));if(r>1)say(r==4?'ALL FIVE REELS!':`${r+1} reels connected!`);last=[r,here[0][1]];await step(big?r>2?620:400:260)}
 if(l.n==5){flash();crack();coins(90);shake(16,800);await wait(900)}else await step(big?500:240);return t}
const unchain=()=>{document.querySelectorAll('.zap').forEach(e=>e.remove());$('reels').classList.remove('chain');document.querySelectorAll('.cell.link').forEach(e=>{e.classList.remove('link');e.style.zIndex='';e.firstElementChild.getAnimations().forEach(q=>q.cancel())})};
/* real recordings. They are unpacked when the game loads, so they start the moment they are needed */
const TAPE={},playing=new Set();for(const k in CLIPS){const b=Uint8Array.from(atob(CLIPS[k]),c=>c.charCodeAt(0)).buffer;try{new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,44100).decodeAudioData(b,a=>{TAPE[k]=a},()=>{})}catch{}}
let desk=null;function clip(k,v=1,rate=1){if(muted||away||!ac||!TAPE[k])return;if(!desk){desk=ac.createDynamicsCompressor();desk.threshold.value=-9;desk.ratio.value=8;desk.attack.value=.002;desk.release.value=.18;desk.connect(ac.destination)}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=TAPE[k];s.playbackRate.value=rate;g.gain.value=v;s.connect(g).connect(desk);s.start();playing.add(s);s.onended=()=>playing.delete(s)}
$('mute').addEventListener('click',()=>playing.forEach(s=>{try{s.stop()}catch{}}));
const roar=()=>clip('lion',1.1);
// every bolt has its own strike, and the third is the closest
const thunder=(n=0)=>clip(['bolt1','bolt2','bolt3'][Math.min(2,n)],[.8,.9,1.1][Math.min(2,n)]);
function lionRoar(){roar();const h=$('hero').firstElementChild,m=h.innerHTML;h.innerHTML=HERO(1);calmAnim(h.firstElementChild,[{transform:'none'},{transform:'scale(1.14) rotate(-3deg)',offset:.25},{transform:'scale(1.12) rotate(3deg)',offset:.6},{transform:'none'}],{duration:1300});shake(5,900);setTimeout(()=>{if(!html.classList.contains('olym'))h.innerHTML=HERO()},1400)}
const slowBy=(g,from)=>r=>r>=from&&links(g).n>=r&&(r==2&&lionRoar(),r==4?'One more reel! The biggest prizes are here':r==3?'Three connected... keep going!':'Two connected...');
const lineSum=w=>Math.round(sum(w.map(x=>x.v))*bet);
async function play(F){F||={};if(!F.bolts&&!F.link&&(F.dual||R()<ODDS.dual))return hadesSpin(deal({dual:1}));const d=deal({...F,solo:1}),b=d.boards[0];await spinReels(dress(d.g),{rnd,scat:'E',hit:thunder,tease:'One more thunderbolt...',slow:slowBy(d.g,2)});let total=0;const v=lineSum(b.won);if(d.bolts>2)lock();
 if(v){drawWins(b.won,1);total+=await award(v,b.won.length>1?b.won.length+' lines':'Winner!');if(b.link.v||d.bolts>2){await pause(520);undim()}}
 if(b.link.v){const c=await chain(b.link,'Win ',total);if(b.link.n>2&&c<bet*10)await wait(200);total+=await award(c,b.link.n>1?`${b.link.n} reels connected!`:'A gift for the hero');await pause(300);unchain();if(v)info('Win '+money(total))}
 if(d.bolts>2){await wait(400);total+=await olympus(d.bolts,F.wheel)}else if(!total)say(d.bolts==2?'Two bolts. The gods are watching':'Ready when you are');return total}
/* ---------- Hades: one spin on one tall board ---------- */
async function hadesSpin(d){lock();const e=document.createElement('div');e.id='hd';e.innerHTML=HADESBIG;const w=Math.min(W*1.020,H*.62,500);e.style.width=w+'px';e.style.top=H*.3-w*.24+'px';
 say('The ground is shaking...');growl();music(0);for(let i=0;i<4;i++){shake(4+i*3,300);thud(0,.3);for(let k=0;k<5;k++)add({x:Math.random()*W,y:H+10,vx:0,vy:-6-Math.random()*5,g:-.02,d:.016,s:9+Math.random()*8,c:any(['#3ee06a','#7dff5a','#5a2f8f']),k:2});await wait(280)}
 document.body.append(e);flash('#3ee06a',500,.6);growl();await calmAnim(e,[{transform:`translate(-50%,${H}px) scale(.8)`},{transform:'translate(-50%,-6%) scale(1.05)',offset:.7},{transform:'translate(-50%,0)'}],{duration:750,easing:'ease-out'});e.style.transform='translate(-50%,0)';
 say('HADES!');[0,1,2,3,4].forEach(i=>tone(170-i*14,i*.16,.15,'sawtooth',.14,100-i*8));for(let i=0;i<5;i++)calmAnim(e.firstChild,[{transform:'none'},{transform:'translateY(-4%) rotate(2deg)'},{transform:'none'}],{duration:150,delay:i*160});await wait(1000);
 // down comes his fist, and the board bursts open to twice the height
 await calmAnim(e,[{transform:'translate(-50%,0)'},{transform:'translate(-50%,-26%) scale(1.15)',offset:.6},{transform:'translate(-50%,16%) scale(1.3)'}],{duration:520,easing:'ease-in'});crack(1.1,.72);boom(0,.4);flash('#c8ffb0',420);shake(24,900);burst(W/2,H*.5,90,['#7dff5a','#1f9a3c','#5a2f8f','#fff'],14,{k:3});
 html.classList.add('under');setGrid(5,6);show(dress([0,1,2,3,4].map(()=>Array.from({length:6},plain)),1));calmAnim($('cab'),[{transform:'scaleY(.5)'},{transform:'scaleY(1.06)',offset:.7},{transform:'none'}],{duration:380,easing:'ease-out'});
 await calmAnim(e,[{transform:'translate(-50%,16%) scale(1.3)',opacity:1},{transform:`translate(${W*.28}px,${-H*.42}px) scale(.2)`,opacity:1}],{duration:480,easing:'ease-in-out'});e.innerHTML=HADES;e.style.cssText+=';z-index:4;left:auto;right:6px;top:2px;width:54px;transform:none';if(html.classList.contains('solo'))e.style.top='42px';say('One giant board!');music(1);await wait(750);
 await spinReels(dress(d.g,1),{rnd,hard:1,slow:slowBy(d.g,3)});lock();let t=0;await wait(450);
 for(const b of d.boards){const v=lineSum(b.won);if(!v&&!b.link.v)continue;if(v){drawWins(b.won,1);snd.win(2);t+=v;info('Win '+money(t));await wait(850);undim()}if(b.link.v){t+=await chain(b.link,'Win ',t);await wait(350);unchain()}}
 if(t){bal+=t;ui();snd.win(Math.min(5,1+t/bet));floatText(money(t),W/2,H*.42,1);await wait(700);if(t>=bet*10)await bigWin(t)}
 say('Back to the pit with you!');growl();await calmAnim(e,[{transform:'none'},{transform:`translate(0,${H}px) rotate(40deg)`}],{duration:520,easing:'ease-in'});e.remove();flash('#160d26',500,1);thud(0,.4);html.classList.remove('under');setGrid(5,3);show(dress([0,1,2,3,4].map(()=>[0,1,2].map(plain))));await wait(350);return t}
/* ---------- Mount Olympus ---------- */
async function storm(n){lock();music(0);const S=[...document.querySelectorAll('.cell.sE')];html.style.setProperty('--dk',1);say('The gods have heard you');for(const[i,e]of S.entries()){const[x,y]=mid(e);e.classList.add('live');thunder(i);flash('#fffbe0',200,.5);shake(8+i*4,350);burst(x,y,40,['#ffd23c','#fff','#8ec5ff'],10);const z=document.createElement('div');z.style.cssText='position:fixed;inset:0;z-index:7;pointer-events:none';const p=[];for(let k=0;k<=7;k++)p.push(`${x+(k<7?(Math.random()-.5)*70:0)},${y*k/7}`);z.innerHTML=`<svg width="100%" height="100%"><polyline points="${p.join(' ')}" fill="none" stroke="#ff9d1e" stroke-width="14" opacity=".7"/><polyline points="${p.join(' ')}" fill="none" stroke="#fffbe0" stroke-width="6"/></svg>`;document.body.append(z);calmAnim(z,[{opacity:1},{opacity:.3},{opacity:1},{opacity:0}],{duration:420}).then(()=>z.remove());await wait(480)}
 // the bolts fly together into one
 const s=document.createElement('div');s.id='storm';const bolt=svg(`<path d="${BOLT}" fill="#ffd23c" ${o}/><path d="M33 8 19 28h9" fill="none" stroke="#fffbe0" stroke-width="3" stroke-linecap="round"/>`);s.innerHTML=`<div class="bt" style="visibility:hidden">${bolt}</div>`;document.body.append(s);calmAnim(s,[{opacity:0},{opacity:1}],{duration:300});const from=S.map(mid);for(let i=0;i<8;i++)tone(180*2**(i/6),i*.07,.12,'sawtooth',.05);await Promise.all(from.map(p=>toss(bolt,p,[W/2,H*.46],620,720)));
 const B=s.firstChild;B.style.visibility='';crack(.8);await calmAnim(B,[{transform:'scale(.1) rotate(-180deg)'},{transform:'scale(1.25) rotate(8deg)',offset:.7},{transform:'none'}],{duration:520});snd.tense(.9);calmAnim(B,[{transform:'none'},{transform:'scale(1.08) rotate(-3deg)'},{transform:'scale(.95) rotate(3deg)'}],{duration:110,iterations:8});for(let i=0;i<6;i++){burst(W/2,H*.46,10,['#ffd23c','#fff'],7);shake(3+i*2,150);await wait(150)}
 await calmAnim(B,[{transform:'none'},{transform:'translateY(-30vh) scale(1.2)',offset:.55},{transform:'translateY(60vh) scale(2.4)'}],{duration:560,easing:'ease-in'});B.remove();
 // it strikes, everything goes white, and the sky has changed
 crack(1);crack(.7);html.classList.add('olym');s.style.background='none';s.innerHTML='<div class="sk"></div><div class="sr"></div><div class="hh"></div><h2 style="top:9%">Mount<br>Olympus</h2><div class="fl"></div>';const[,sr,hh,h2,fl]=s.children;sr.style.setProperty('--z',Math.hypot(W,H)/500);hh.innerHTML=HERO(1);shake(26,1100);calmAnim(fl,[{opacity:1},{opacity:1,offset:.3},{opacity:0}],{duration:900}).then(()=>fl.remove());if(calm)fl.remove();calmAnim(hh,[{transform:'translateY(100%)'},{transform:'translateY(-4%)',offset:.7},{transform:'none'}],{duration:900,easing:'ease-out'});await calmAnim(h2,[{transform:'scale(5)',opacity:0},{transform:'scale(5)',opacity:0,offset:.35},{transform:'scale(.9)',opacity:1,offset:.8},{transform:'none'}],{duration:1000,easing:'ease-in'});boom(0,.6);shake(16,500);snd.fan();coins(70);calmAnim(hh.firstChild,[{transform:'none'},{transform:'scale(1.05) translateY(-2%)'},{transform:'none'}],{duration:420,iterations:3});await wait(1500);await calmAnim(s,[{opacity:1},{opacity:0}],{duration:320});s.remove()}
async function olympus(n,wheel){await storm(n);await moreX(n,'thunderbolts',{money,tone,coins});
 await popup(`<div class="pick">${ART.E}${ART.Z}</div><h2>${FREE} free spins!</h2><p>There are far more prizes up here, and they connect from reel 1 like before.</p><p><b>Get the wheel into the chain</b> and it multiplies everything connected, or wins you a jackpot.</p>`,'Climb');
 const s={v:0};let left=FREE,p=0,wheels=0;music(1);info('Bonus '+money(0));$('hero').firstElementChild.innerHTML=HERO(1);
 while(left&&p<MAXFREE){left--;p++;const d=deal({free:1,wheel:wheel&&p==1,link:wheel&&p==1?3:0}),b=d.boards[0],hud=()=>say2(`<span>Free spin <b>${p}</b></span><span><b>${left}</b> left</span>`);hud();skip=false;skippable=true;ui();await spinReels(dress(d.g),{rnd,scat:'E',hit:thunder,tease:'More bolts?',slow:slowBy(d.g,2)});settle();hud();
  const v=lineSum(b.won);if(v){drawWins(b.won,1);snd.win(2);addTo(s,v);await pause(b.link.n?620:350);undim()}
  if(b.link.n){let t=await chain(b.link,'Bonus ',s.v);if(b.link.wheel){wheels++;t=await godWheel(t,b.link.cells.find(([r,y])=>d.g[r][y].s=='Z'))}addTo(s,t);await pause(b.link.n>2?500:260);unchain();hud()}
  if(d.bolts>2){lock();left=Math.min(left+MORE,MAXFREE-p);document.querySelectorAll('.cell.sE').forEach(e=>{const[x,y]=mid(e);burst(x,y,30,['#ffd23c','#fff'],9)});crack(.7);flash();say(`${MORE} more spins!`);floatText(`+${MORE} spins`,W/2,H*.45,1);snd.fan();await wait(1300);hud()}
  await beat();undim()}
 const won=await finish(s,'Down from the mountain',`${p} free spins${wheels?` and ${wheels} turn${wheels>1?'s':''} of the wheel`:''}.`,HERC,minBonus());flash();html.classList.remove('olym');$('hero').firstElementChild.innerHTML=HERO();show(dress([0,1,2,3,4].map(()=>[0,1,2].map(plain))));return won}
const WC={2:'#b5762a',3:'#2f6fc0',5:'#c25a1e',7:'#1f8f8a',10:'#8a4fc0',15:'#d0405a',25:'#1e9a3c',MINI:'#1e8a54',MINOR:'#1f6fd0',MAJOR:'#7a2fd0',GRAND:'#c8202c'};
async function godWheel(t,[r,y]){lock();const e=cell(r,y),[X,Y]=mid(e);say('THE WHEEL!');crack(.8);shake(12,500);burst(X,Y,60,['#ffd23c','#e0455a','#2f9be0','#4fbf5a'],11);await calmAnim(e.firstElementChild,[{transform:'none'},{transform:'scale(1.9) rotate(-8deg)',offset:.35},{transform:'scale(1.7) rotate(8deg)',offset:.7},{transform:'none'}],{duration:900});
 const w=spinWheel();await wheelShow(WHEEL.map(([k])=>[JP[k]?JN[k]:'×'+k,WC[k]]),w.at,'Wheel of the gods','Spin it',`${money(t)} is riding on it`);
 if(w.jp){const j=w.jp*bet;document.querySelector(`#jps .${w.k}`)?.classList.add('hit');say(`The ${JN[w.k]} jackpot!`);flash();coins(120);snd.fan();floatText(`${JN[w.k]} ${money(j)}`,W/2,H*.4,1);shake(14,700);await wait(1700);document.querySelector('#jps .hit')?.classList.remove('hit');return t+j}
 const v=t*w.x;say(`×${w.x}!`);floatText(`${short(t)} × ${w.x}`,W/2,H*.4,1);snd.up(w.x);await wait(900);floatText(money(v),W/2,H*.48,1);coins(Math.min(120,20+w.x*6));if(w.x>9){flash();crack(.6)}await wait(800);return v}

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
