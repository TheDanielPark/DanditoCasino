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
const TUNE={ms:175,up:-5,n:[0,-1,3,7,-1,10,-1,9,7,-1,3,-1,5,3,0,-1,-2,-1,0,3,-1,7,-1,5,3,-1,0,-1,-2,0,-1,-1],b:[0,-1,-1,7,-1,-1,5,-1,3,-1,-1,7,-1,-1,-2,-1]};
const rnd=r=>R()<.07?{s:'E'}:R()<.03&&r?{s:'W'}:plain();
const GAME={top:['Full train',GRAND],big:['Big fare!','Huge fare!','First class!','Private car!','You own the railroad!'],confetti:['#f0592a','#ffd23c','#7df6ff','#fff'],
 bonus:()=>({tickets:3+grade()}),dance:on=>$('hero').classList.toggle('dance',on),
 init(){$('back').innerHTML=STATION;$('scene').innerHTML=`<div id="hero"><div class="sway">${HERO()}</div></div><div id="stops"></div>`;setGrid(5,4);show([0,1,2,3,4].map(()=>[0,1,2,3].map(plain)));$('hero').onclick=()=>{if(!busy){tone(880,0,.25,'triangle',.12);tone(660,.25,.4,'triangle',.12);nod($('hero'))}}},
 help:()=>`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 40 lines. The train is WILD on reels 2 to 5.</p>${who(ART.W,'Rush hour','At random, a train races through and leaves a whole row of wilds on reels 2 to 5.','#cfdcff')}${who(ART.E,'Tickets','One per reel at most. Three or more board the last train, and each extra one brings another rider.','#fff0b0')}
 <h2 style="font-size:21px">The last train</h2><p class="l">Riders take a seat and stay. Each carries cash. You get ${STOPS} stops, and anyone boarding puts them back to ${STOPS}. Some riders have a power they use as they sit down:</p>${Object.entries(POWN).map(([k,v])=>who(POWERS[k],v[0],v[1],v[2])).join('')}${who(POWERS.dancer,'Regulars','Gold riders use their power again at every stop.','#ffd23c')}<p class="l">When the train gets in, everyone’s cash is yours. Fill all 20 seats for ${cash(GRAND)} more. One rider can carry up to ${cash(CAP*K)}.</p>${who(WHALEART(),'The whale','A high roller with a large sum of cash you might be able to collect.','#ffe9a0')}
 <h2 style="font-size:21px">Pays per line, × bet</h2>${ptab(PAY,K/LINES.length)}<p>Every bonus pays at least ${minBonus()} × bet.</p><p><b>Start the bonus with 4 tickets and it all pays ×2. With 5, ×5.</b></p>${fine}`};
async function rushShow(d){lock();say('Rush hour!');tone(660,0,.5,'sawtooth',.06);tone(830,0,.5,'sawtooth',.06);await wait(500);const e=document.createElement('div');e.className='rushing';e.style.top=d.rush*25+'%';e.innerHTML=TRAIN;$('reels').append(e);noise(0,1.2,240,.4,700);shake(7,900);for(let i=0;i<8;i++)thud(.1+i*.11,.2);const w=$('reels').clientWidth;setTimeout(()=>{for(let r=1;r<5;r++){if(d.g[r][d.rush].s=='E')continue;const n=document.createElement('div');n.innerHTML=cellHTML({s:'W'});cell(r,d.rush).replaceWith(n.firstChild)}},420);
 await calmAnim(e,[{transform:`translateX(${-w*1.300}px)`},{transform:`translateX(${w*1.100}px)`}],{duration:1000,easing:'linear'});e.remove();for(let r=1;r<5;r++){const c=cell(r,d.rush),[x,y]=mid(c);nod(c.firstElementChild,1.25);burst(x,y,8,['#ffd23c','#fff'],5)}G=d.after;await wait(300);unlock()}
async function play(F){const d=deal(F||{});await spinReels(d.g,{rnd,scat:'E',tease:'One more ticket...'});let total=0;if(d.rush>=0)await rushShow(d);const v=round(sum(d.won.map(w=>w.v))*K*bet);if(d.tickets>2)lock();
 if(v){drawWins(d.won,1);total+=await award(v,d.won.length>1?d.won.length+' lines':'Winner!');if(d.tickets>2)await wait(700)}if(d.tickets>2)total+=await lastTrain(d.tickets,F?.hool,F?.whale);else if(!v)say(d.tickets==2?'Two tickets. Mind the gap':'Ready when you are');return total}
/* ---------- the last train ---------- */
let Rd=[];const seatOf=i=>[i/4|0,i%4],face=c=>c.vip?WHALEART(c.done):c.p?POWERS[c.p]:PEOPLE[c.f],worth=v=>cash(v*K);
const label=(e,t)=>{const b=e.querySelector('b');b.textContent=t;b.style.setProperty('--n',t.length)};
function sit(i,c,v=c.v){const e=document.createElement('div');e.className='pc rd'+(c.vip?' pw gold vip':c.p?' pw':'')+(c.gold?' gold':'');if(c.p)e.style.setProperty('--pc',POWN[c.p][2]);e.innerHTML=face(c)+'<b></b>';if(c.p!='hooligan')label(e,worth(v));at(e,...seatOf(i));$('reels').append(e);Rd[i]=e;return e}
const hud=f=>{const n=f.b.filter(Boolean).length;say2(`<span class="pips">${[0,1,2].map(i=>`<i class="${i<f.left?'on':''}"></i>`).join('')} <b>${f.left}</b> stop${f.left==1?'':'s'} left</span><span>Seats <b>${n}</b>/20</span>`)},total=s=>{$('stops').innerHTML=`<span>On board</span><b>${money(s)}</b>`};
async function board(land,see,vals){const N=11,all=[];for(let i=0;i<20;i++){if(Rd[i])continue;const got=land.includes(i),[r,y]=seatOf(i),e=document.createElement('div');e.className='roll';at(e,r,y);e.innerHTML=`<div>${Array.from({length:N},(_,j)=>`<i>${j==0?(got?face(see[i]):''):j<N-1&&Math.random()<.42?(Math.random()<.4?any(Object.values(POWERS)):any(PEOPLE)):''}</i>`).join('')}</div>`;$('reels').append(e);
  all.push(anim(e.firstChild,[{transform:`translateY(-${(N-1)/N*100}%)`,easing:'cubic-bezier(.25,.35,.5,1)'},{transform:'translateY(1.200%)',offset:.88},{transform:'none'}],{duration:760+r*180+y*40}).then(()=>{e.remove();if(!got)return;const q=sit(i,see[i],vals[i]),[X,Y]=mid(q);snd.land(r);puff(X,Y+12,5,2);if(see[i].p)burst(X,Y,16,['#ffd23c','#fff'],6);anim(q,[{transform:'scale(1.2,.78)'},{transform:'scale(.93,1.1)'},{transform:'none'}],{duration:260})}))}for(let i=0;i<9;i++)setTimeout(()=>skip||tick(0,.08),i*95);await Promise.all(all)}
async function act(a,sh){const e=Rd[a.i],c=mid(e);e.classList.add('on');say(`${POWN[a.p][0]}${a.woke?' again':''}! ${{busker:'She collects from everyone',granny:'Something for everybody',dancer:'Double up!',hooligan:'Shhh... they’re asleep',conductor:'Wakey wakey!'}[a.p]}`);
 if(a.p=='busker'){[0,4,7,12,7,4].forEach((n,i)=>pluck(n+5,i*.09,.12));await Promise.all(a.from.map(async(j,n)=>{await wait(n*45);await toss(`<b>${worth(sh[j])}</b>`,mid(Rd[j]),c,430,0);pop(n%10)}));sh[a.i]=a.v;label(e,worth(a.v));nod(e,1.3);burst(c[0],c[1],24,['#ffd23c','#c77dff','#fff'],8);floatText(worth(a.v),c[0],c[1]-30,1);snd.up(8)}
 if(a.p=='granny'){tone(523,0,.2,'sine',.12);tone(659,.12,.3,'sine',.12);await Promise.all(a.to.map(async([j,v],n)=>{await wait(n*55);await toss(`<b>+${worth(a.add)}</b>`,c,mid(Rd[j]),400,0);sh[j]=v;label(Rd[j],worth(v));Rd[j].classList.remove('robbed');nod(Rd[j],1.18);pluck(4+n%12,0,.12)}))}
 if(a.p=='dancer'){for(let i=0;i<8;i++)(i%2?tick:thud)(i*.09,.18);calmAnim(e,[{transform:'none'},{transform:'rotate(-14deg)'},{transform:'rotate(14deg)'},{transform:'rotate(-14deg)'},{transform:'none'}],{duration:560});await wait(380);for(const[j,v]of a.to){const x=mid(Rd[j]);await toss('<b>×2</b>',c,x,300,0);sh[j]=v;label(Rd[j],worth(v));nod(Rd[j],1.3);burst(x[0],x[1],14,['#ff5a8c','#7df6ff','#fff'],7);snd.up(6);await wait(130)}}
 if(a.p=='hooligan')return rob(a,sh,e,c);
 if(a.p=='conductor'){tone(2200,0,.35,'square',.06,2500);tone(2200,.42,.35,'square',.06,2500);await wait(700);if(!a.wake.length){say('Nobody to wake up yet');await wait(500)}else for(const j of a.wake){floatText('Wake up!',...mid(Rd[j]).slice(0,2));nod(Rd[j],1.3);await wait(260)}}
 total(round(sum(Object.values(sh))*K*bet));await wait(620);e.classList.remove('on')}
/* The robbery. Enough taps before he is off the train and he is caught: he freezes, panics, throws it all back and runs.
   He never slows down for it. Every finger that lands on him counts. */
const SCARED=POWERS.hooligan.replace('M9 24l14 5M51 24l-14 5','M10 27l11-6M50 27l-11-6').replace(/<path d="M14 31q6-4.*?<circle cx="42" cy="32" r="2.200"[^>]*>/,`<circle cx="21" cy="33" r="7" fill="#fff" ${o}/><circle cx="41" cy="33" r="7" fill="#fff" ${o}/><circle cx="21" cy="34" r="1.700" fill="${INK}"/><circle cx="41" cy="34" r="1.700" fill="${INK}"/><path d="M4 12q-5 7 0 9 5-2 0-9ZM57 9q-5 7 0 9 5-2 0-9Z" fill="#7fd0ff" stroke="${INK}" stroke-width="1.800"/>`);
async function rob(a,sh,e,c){const TAPS=(a.big?25:10)+Math.floor(Math.random()*11);let taps=0,bust=null;const caught=new Promise(r=>bust=r),until=p=>Promise.race([p,caught]);
 const M=[...e.children],body=M[0],go=(k,o)=>Promise.all(M.map(m=>calmAnim(m,k,{fill:'forwards',...o}))),vic=a.big&&Rd[a.from[0]],stolen=[],[x0,y0]=c,edge=mid($('reels')),out=edge[0]+edge[2]/2+c[2]-x0;let px=0,py=0,got=0;
 const tap=ev=>{if(!ev.isTrusted||taps>=TAPS)return;const b=body.getBoundingClientRect(),m=10;if(ev.clientX<b.left-m||ev.clientX>b.right+m||ev.clientY<b.top-m||ev.clientY>b.bottom+m)return;taps++;tick(0,.1);if(taps==TAPS)bust()};
 if(a.from.length){html.classList.add('chase');addEventListener('pointerdown',tap,true)}
 const done=()=>{removeEventListener('pointerdown',tap,true);html.classList.remove('chase')},gone=()=>{e.remove();delete Rd[a.i];delete sh[a.i];total(round(sum(Object.values(sh))*K*bet))};
 const flee=async()=>{if(vic){music(0);say('Uh oh...');for(let i=0;i<4;i++)thud(i*.28,.3);nod(e,1.25,500);await until(wait(1200));if(taps>=TAPS)return;say('Don’t you dare')}e.style.zIndex=8;music(0);
  if(!a.from.length){await wait(450);say('Everyone’s awake! He slips away');await wait(450)}
  for(const j of a.from){const[x,y]=mid(Rd[j]),nx=x-x0+(x>x0?-1:1)*c[2]*.42,ny=y-y0;for(let i=0;i<3;i++)tick(i*.14,.07);await until(go([{transform:`translate(${px}px,${py}px)`},{transform:`translate(${(px+nx)/2}px,${(py+ny)/2-14}px) rotate(-8deg)`},{transform:`translate(${nx}px,${ny}px)`}],{duration:480,easing:'ease-in-out'}));if(taps>=TAPS)return;px=nx;py=ny;
   const loot=sh[j];stolen.push([j,loot]);noise(0,.09,3200,.3,900);sh[j]=0;label(Rd[j],worth(0));Rd[j].classList.add('robbed');calmAnim(Rd[j].firstElementChild,[{transform:'none'},{transform:'rotate(-9deg)'},{transform:'rotate(7deg)'},{transform:'none'}],{duration:260});await until(toss(`<b>${worth(loot)}</b>`,[x,y],[x0+px,y0+py-8],240,0));if(taps>=TAPS)return;got+=loot;label(e,worth(got));tone(330-got%5*20,0,.14,'sawtooth',.05,200);await until(wait(160));if(taps>=TAPS)return}
  // and he's off the train with it
  if(got){say('Stop! Thief!');tone(2200,0,.3,'square',.06,2500);tone(2200,.36,.3,'square',.06,2500);nod($('hero').firstElementChild,1.15,400);await until(go([{transform:`translate(${px}px,${py}px)`},{transform:`translate(${px-16}px,${py}px) rotate(-12deg)`}],{duration:260}));if(taps>=TAPS)return}
  for(let i=0;i<6;i++)thud(i*.1,.16);await until(go([{transform:`translate(${got?px-16:0}px,${py}px) rotate(${got?-12:0}deg)`},...[1,2,3,4,5].map(i=>({transform:`translate(${px+(out-px)*i/5}px,${py-(i%2)*16}px) rotate(${i%2?14:4}deg)`}))],{duration:got?700:560,easing:'ease-in'}))};
 await flee();done();
 if(taps>=TAPS){await busted(a,sh,e,M,go,c,stolen,vic,out);gone();say(vic?'The whale never even woke up':'And stay off this train!');await wait(900);e.classList.remove('on');music(1);return true}
 // only for someone who tried: how close they came
 let note;if(taps){note=document.createElement('div');note.className='missed t';note.textContent=`${taps}/${TAPS} taps`;$('cab').append(note);calmAnim(note,[{transform:'scale(.4)',opacity:0},{transform:'scale(1.12)',opacity:1,offset:.7},{transform:'none'}],{duration:260})}
 if(got){shake(5,200);floatText('−'+worth(got),W/2,H*.5,1);snd.down()}gone();if(vic){vic.firstElementChild.outerHTML=WHALEART(1);vic.classList.remove('robbed','gold');for(let i=0;i<3;i++)tone(420-i*70,i*.32,.3,'sawtooth',.09,340-i*70);calmAnim(vic,[{transform:'none'},{transform:'rotate(-12deg) scale(1.3)'},{transform:'rotate(12deg) scale(1.3)'},{transform:'rotate(-12deg) scale(1.3)'},{transform:'none'}],{duration:1100});say('MY MONEY!!');await wait(1500)}say(got?`He got away with ${worth(got)}`:'Gone at the next door');await wait(note?1700:got?1000:500);note?.remove();music(1);return false}
// caught in the act: red and blue lights, a soft siren, and everything goes back where it came from
async function busted(a,sh,e,M,go,c,stolen,vic,out){const now=M.map(m=>getComputedStyle(m).transform),old=M.flatMap(m=>m.getAnimations());old.forEach(x=>x.pause());const at=new DOMMatrix(now[0]=='none'?'':now[0]),X=at.m41,Y=at.m42,T=(x,y,r='')=>`translate(${x}px,${y}px) ${r}`;
 e.style.zIndex=9;await go([{transform:T(X,Y)},{transform:T(X,Y)}],{duration:1});old.forEach(x=>x.cancel());
 const cops=document.createElement('div');cops.className='cops';cops.innerHTML='<i></i><i></i>';$('back').append(cops);const glow=cops.cloneNode(true);glow.classList.add('over');$('reels').append(glow);for(const l of[cops,glow])calmAnim(l,[{opacity:0},{opacity:1}],{duration:250});
 const N=4+stolen.length;for(let i=0;i<N;i++){const v=.04*(i<N-2?1:(N-i)/3);tone(620,i*.72,.36,'triangle',v,930);tone(930,i*.72+.36,.36,'triangle',v,620)} // wee woo
 e.firstElementChild.outerHTML=SCARED;M[0]=e.firstElementChild;M[0].style.transform=T(X,Y);thud(0,.35);shake(6,220);say('BUSTED!');floatText('Busted!',W/2,H*.36,1);const[bx,by]=[c[0]+X,c[1]+Y];burst(bx,by,26,['#ff4a5c','#4aa3ff','#fff'],8);nod($('hero').firstElementChild,1.2,500);await wait(620);
 // knees knocking
 await go(Array.from({length:15},(_,i)=>({transform:T(X+(i%2?3.5:-3.5),Y,`rotate(${i%2?3:-3}deg)`)})),{duration:760});say(stolen.length?'Take it! Take it back!':'I didn’t do anything!');
 for(const[j,v]of stolen){const to=mid(Rd[j]);whoosh(0,.12);calmAnim(M[0],[{transform:T(X,Y)},{transform:T(X,Y-12,'rotate(-16deg) scale(1.12)')},{transform:T(X,Y)}],{duration:260});await toss(`<b>${worth(v)}</b>`,[bx,by],to,400,360);sh[j]=v;label(Rd[j],worth(v));Rd[j].classList.remove('robbed');nod(Rd[j],1.3);burst(to[0],to[1],vic?50:16,['#ffd23c','#fff'],vic?10:7);snd.up(7);if(vic)coins(70);await wait(90)}
 for(const[j,v]of a.took)sh[j]=v;label(e,'');total(round(sum(Object.values(sh))*K*bet));await wait(250);say('AAAAH!');tone(900,0,.5,'sine',.07,1500);for(let i=0;i<8;i++)thud(i*.075,.14);
 await go(Array.from({length:8},(_,i)=>({transform:T(X+(out-X)*(i/7)**1.3,Y-(i%2)*20,`rotate(${i%2?18:-6}deg)`)})),{duration:620,easing:'ease-in'});for(const l of[cops,glow])calmAnim(l,[{opacity:1},{opacity:0}],{duration:700}).then(()=>l.remove())}
async function lastTrain(n,hool,whale){lock();document.querySelectorAll('.cell.sE').forEach(e=>e.classList.add('live'));say('All aboard the last train!');tone(660,0,.7,'sawtooth',.06);tone(830,0,.7,'sawtooth',.06);await wait(1300);
 await moreX(n,'tickets',{money,tone,coins});await popup(`<div class="pick">${POWERS.busker}${POWERS.hooligan}${POWERS.dancer}</div><h2>Last train home</h2><p>Riders sit down with cash. <b>${STOPS} stops,</b> and anyone boarding puts them back to ${STOPS}.</p><p>Some have powers: the busker collects, granny shares, the dancer doubles, and the conductor wakes them up to do it again. Gold riders do it at every stop.</p><p><b>Watch out for the hooligan.</b> He robs up to 3 sleeping riders and runs off with it, so that cash is lost.</p>`,'Close the doors');
 html.classList.add('bonus');$('reels').className='tb';$('reels').innerHTML=Array.from({length:20},(_,i)=>{const[r,y]=seatOf(i);return`<div class="pc" style="left:${r*20}%;top:${y*25}%"><i class="seat"></i></div>`}).join('');Rd=[];const f=newTrain(n,hool,whale),sh={};let first=hool;info('Bonus '+money(0));total(0);hud(f);await wait(300);f.b.forEach((c,i)=>{if(c)sh[i]=c.v});for(const i of Object.keys(sh)){slam(sit(+i,f.b[i]));snd.land(i%6);await wait(150)}total(round(sum(Object.values(sh))*K*bet));await wait(400);music(1);let full=0;
 for(;;){const was=f.left,t=stopLive(f,first),v0=(first=0,t.start);hud({b:t.seen.map((c,i)=>t.board.includes(i)?null:c),left:was-1});skip=false;unlock();await board(t.board,t.seen,v0);settle();for(const i of t.board)sh[i]=v0[i];total(round(sum(Object.values(sh))*K*bet));hud({b:t.seen,left:f.left});
  if(t.whale){lock();const w=t.board.find(i=>t.seen[i].vip),e=Rd[w],[x,y]=mid(e);e.style.zIndex=9;say(`A HIGH ROLLER! ${WHALE.toLocaleString()}×!`);snd.fan();coins(90);shake(10,600);nod(e,1.6,700);burst(x,y,40,['#ffd23c','#fff','#6fa8e8'],10);floatText(worth(WHALE),W/2,H*.42,1);await wait(2100);say('And he’s fast asleep...');await wait(1000);e.style.zIndex=''}
  let acted=0;for(const a of t.acts){if(!acted++){lock();await wait(350)}if(await act(a,sh))giveBack(f,a)}t.end();if(acted)hud(f);else if(t.board.length){snd.reset()}else tone(300,0,.2,'sine',.08,200);
  if(t.full){full=1;lock();say('Every seat is taken!');snd.fan();coins(80);floatText('+'+cash(GRAND),W/2,H*.45,1);await wait(1500)}if(f.left<=0)break;await beat(850)}
 lock();say('Last stop! Everybody off');tone(880,0,.3,'triangle',.12);tone(660,.3,.5,'triangle',.12);await wait(900);const s={v:0},L=f.b.map((c,i)=>c?i:-1).filter(i=>i>=0);for(const[k,i]of L.entries()){const e=Rd[i],[x,y]=mid(e),v=round(f.b[i].v*K*bet);nod(e,1.25);if(v)floatText(short(v),x,y-10,v>bet*20);pluck(Math.min(24,3+k),0,.13);addTo(s,v,180);await wait(L.length>14?120:190)}if(full){addTo(s,round(GRAND*bet),700);await wait(800)}
 const won=await finish(s,f.b.some(locked)?'The whale made it home!':full?'Standing room only!':'Home at last',`${f.played} stops and ${L.length} riders.`,POWERS.busker+POWERS.dancer,minBonus());html.classList.remove('bonus');show([0,1,2,3,4].map(()=>[0,1,2,3].map(plain)));return won}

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
