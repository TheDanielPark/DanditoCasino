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
const TUNE={ms:165,up:0,n:[0,-1,7,-1,12,-1,7,-1,4,-1,9,-1,12,-1,11,-1,-3,-1,4,-1,9,-1,4,-1,5,-1,9,-1,7,-1,11,-1],b:[0,-1,-1,0,-1,-1,0,-1,-3,-1,-1,-3,-7,-1,-5,-1],hat:1};
const pv=v=>Math.round(v*bet),lineSum=w=>Math.round(sum(w.map(x=>x.v*K))*bet),POW={ice:['Star shower','ice','#4cc4f5'],vio:['Mystery','vio','#a55cf0'],fire:['Hot zone','fire','#ff7a2b']};
// what a star shows. A mystery box keeps its secret until m is known
const amt=(c,m)=>c.t=='vio'?(m?pv(m.v):0)+pv(c.plus):c.jp?pv(c.v)+pv(c.plus):pv(c.v+c.plus);
const face=(c,m)=>{const q=c.t=='vio',jp=q?m?.jp:c.jp,x=q&&!m?'':jp||short(q?pv(m.v):amt(c)),p=c.plus&&(q||jp)?`<u>+${short(pv(c.plus))}</u>`:'';return`<div class="st ${c.t}${c.hot?' hot':''}${jp?' jp':''}">${q?m?STARS.done:STARS.vio:c.hot?STARS.fire:STARS[c.t]}${x?`<b style="--n:${Math.max(3.4,x.length)}">${x}</b>`:''}${p}</div>`};
const dressC=c=>c.st?{s:'E',st:c.st,h:face(c.st)}:c,dress=g=>g.map(q=>q.map(dressC)),fresh=()=>dressC({s:'E',st:star(int(4),any(TYPES))});
const rnd=r=>{const x=R();return x<.08?fresh():x<.11&&r?{s:'W'}:plain()},idle=()=>[0,1,2,3,4].map(()=>[0,1,2,3].map(plain));
const JN={GRAND:'Grand',MAJOR:'Major',MINOR:'Minor',MINI:'Mini'},drawJ=()=>{$('jps').innerHTML=Object.entries(JP).map(([k,v])=>`<div class="${k}">${JN[k]}<b>${short(v*bet)}</b></div>`).join('')};
const LV={ice:2,vio:3,fire:1},jar=t=>$('j_'+t),level=t=>{jar(t).className='jar lv'+LV[t]};
let drawn=0;const GAME={big:['Wish granted!','Stellar!','Cosmic!','Supernova!','Out of this world!'],confetti:['#ffd23c','#4cc4f5','#a55cf0','#ff7a2b','#fff'],get top(){return['Grand',JP.GRAND]},
 bonus:()=>{const n=grade();return n?{stars:3+n,types:['ice','vio','fire']}:{stars:4}},
 dance:on=>$('hero').classList.toggle('dance',on),sync(){drawJ();if(!busy&&bet!=drawn)show(dress(G));drawn=bet},
 init(){$('back').innerHTML=BACKS;$('scene').innerHTML=`<div id="jps"></div><div id="hero"><div class="sway">${HERO}</div></div>${TYPES.map(t=>`<div class="jar" id="j_${t}">${JAR(t)}<b>${POW[t][0]}</b></div>`).join('')}`;TYPES.forEach(level);drawJ();setGrid(5,4);show(dress([0,1,2,3,4].map(r=>[0,1,2,3].map(y=>r&&r<4&&y==r%3?{s:'E',st:star(3-y,TYPES[r-1])}:plain()))));$('hero').onclick=()=>{if(!busy){boing();nod($('hero'))}};TYPES.forEach((t,i)=>jar(t).onclick=()=>{if(!busy){clip('bell',.25,1.4+i*.2);nod(jar(t).firstElementChild,1.1)}})},
 help:()=>`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 40 lines. The moon is WILD on reels 2 to 5.</p>
 ${who(STARS.gold,'Shooting stars',`One per reel at most, in three colors. They drop into the jar of their color, and sometimes the jar fills up a bit. <b>Four stars always start the bonus,</b> and even one star can set off its jar.`,'#fff0c4')}
 ${who(LOCK.replace('0 0 20 24','-2 0 24 24'),'The bonus',`You get ${SPINS} spins, and a new star on an open row puts them back to ${SPINS}. Stars stay put. Rows 5 to 8 are locked until you hold ${NEED.join(', ').replace(/, (\d+)$/,' and $1')} stars. Stars can land in a locked row, and they count once it opens. Higher rows are worth more. Stars still locked at the end don’t pay.`,'#5a5fc4')}
 ${who(STARS.ice,'Star shower','Up to 7 extra stars can come flying in after any spin.','#d4f1ff')}
 ${who(STARS.vio,'Mystery',`Question marks stay hidden to the very end. Then one spin decides what all of them are worth, from ${MYSTERY[0][0]} × bet up to the Grand.`,'#ecd9ff')}
 ${who(STARS.fire,'Hot zone','A burning star crashes down and raises every star around it, and it can hit the same spot again.','#ffe0cc')}
 <p>The jars that go off decide which of the three you get, alone or together.</p>
 <h2 style="font-size:20px">Pays per line, × bet</h2>${ptab(PAY,K/LINES.length)}<p>Every bonus pays at least ${minBonus()} × bet.</p><p><b>Start it with 5 stars and it all pays ×2.</b></p>${fine}`};
/* recordings, unpacked when the game loads so they start the moment they are needed */
const TAPE={},playing=new Set();for(const k in CLIPS){const b=Uint8Array.from(atob(CLIPS[k]),c=>c.charCodeAt(0)).buffer;try{new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,44100).decodeAudioData(b,a=>{TAPE[k]=a},()=>{})}catch{}}
let desk=null;function clip(k,v=1,rate=1){if(muted||away||!ac||!TAPE[k])return;if(!desk){desk=ac.createDynamicsCompressor();desk.threshold.value=-9;desk.ratio.value=8;desk.attack.value=.002;desk.release.value=.18;desk.connect(ac.destination)}const s=ac.createBufferSource(),g=ac.createGain();s.buffer=TAPE[k];s.playbackRate.value=rate;g.gain.value=v;s.connect(g).connect(desk);s.start();playing.add(s);s.onended=()=>playing.delete(s)}
$('mute').addEventListener('click',()=>playing.forEach(s=>{try{s.stop()}catch{}}));
const chime=(n=0)=>{clip('bell',.3,1.2*2**([0,2,4,7,9,12,14,16][n%8]/12));tone(st(12+[0,2,4,7,9,12,14,16][n%8]),0,.35,'sine',.09)},zoomIn=(t=0,v=1)=>{noise(t,.4,4200,.12*v,500);tone(1900,t,.38,'sine',.05*v,420)};
// the hot zone lands with a round thump and just a little bite
const glide=()=>{noise(0,.45,2200,.08,380);tone(1100,0,.45,'sine',.045,300)},whump=()=>{clip('soft',1);clip('bite',.4);tone(185,0,.5,'sine',.16,62);noise(0,.4,380,.07,110,'lowpass')};
const flash=(c,ms=300,a=.7)=>{const e=document.createElement('div');e.style.cssText=`position:fixed;inset:0;z-index:8;background:${c};pointer-events:none`;document.body.append(e);calmAnim(e,[{opacity:calm?.25:a},{opacity:0}],{duration:ms}).then(()=>e.remove());if(calm)setTimeout(()=>e.remove(),200)};
const inJar=t=>{const m=mid(jar(t).firstElementChild);return[m[0],m[1],m[2],m[3]]};
// a star dives into its jar, and now and then the pile grows
async function feed(c,must){const e=cell(c.r,c.y);if(!e)return;await toss(STARS[c.t],mid(e),inJar(c.t),430,200);const[x,y]=inJar(c.t);burst(x,y,8,[KIND[c.t][0],'#fff'],3.500,{d:.05});if(must||Math.random()<.4){if(LV[c.t]<8)LV[c.t]++;level(c.t);nod(jar(c.t).firstElementChild,1.22,360);tone(st(5+LV[c.t]),0,.2,'triangle',.07)}else nod(jar(c.t).firstElementChild,1.06,220)}
async function play(F){F||={};let d=deal({...F,none:0});if(F.no)d={...d,go:0,power:[]};await spinReels(dress(d.g),{rnd,scat:'E',need:4,hit:chime,tease:'One more star starts the bonus!'});let total=0;const v=lineSum(d.won);if(d.go)lock();else d.got.forEach((c,i)=>setTimeout(()=>feed(c),i*70));
 if(v){drawWins(d.won,1);total+=await award(v,d.won.length>1?d.won.length+' lines':'Winner!');if(d.go){await pause(600);undim()}}
 if(d.go)total+=await wishfall(d);else if(!total)say(d.n>2?'So close! One more would have done it':d.n?'The jars are watching':'Ready when you are');return total}
/* ---------- the bonus ---------- */
let S={},V={},op=4;const key=(r,y)=>r*ALL+y,put=(e,r,y)=>at(e,r,ALL-1-y),spot=(r,y)=>{const b=$('reels').getBoundingClientRect();return[b.x+(r+.5)*b.width/5,b.y+(ALL-y-.5)*b.height/ALL,b.width/5,b.height/ALL]};
const here=()=>Object.values(V).filter(c=>c.y<op),onBoard=m=>sum(here().map(c=>amt(c,m))),tally=m=>info('Board '+money(onBoard(m)));
function sit(r,y,c,m){const k=key(r,y),e=document.createElement('div');S[k]?.remove();V[k]={...c,r,y};e.className='pc sr'+(y>=op?' off':'');e.innerHTML=face(c,m);put(e,r,y);$('reels').append(e);S[k]=e;return e}
// each locked row says how many more stars it needs, in a free spot near the middle
function locks(){document.querySelectorAll('.lb').forEach(e=>e.remove());const n=here().length;for(let y=op;y<ALL;y++){const r=[2,1,3,0,4].find(r=>!V[key(r,y)]);if(r==null||NEED[y-OPEN]<=n)continue;const e=document.createElement('div');e.className='pc lb';e.innerHTML=`${LOCK}<span><b>${NEED[y-OPEN]-n}</b> more</span>`;put(e,r,y);$('reels').append(e)}}
const hud=left=>say2(`<span class="pips">${[0,1,2].map(i=>`<i class="${i<left?'on':''}"></i>`).join('')} <b>${left}</b> spin${left==1?'':'s'} left</span><span>Stars <b>${here().length}</b></span>`);
async function rollSky(cells,power){const N=7,all=[],got=new Map(cells.map(c=>[key(c[0],c[1]),c[2]])),kinds=power.includes('vio')?['gold','gold','gold','vio']:['gold'];for(let r=0;r<5;r++)for(let y=0;y<ALL;y++){const k=key(r,y);if(S[k])continue;const c=got.get(k),e=document.createElement('div');e.className='roll'+(y>=op?' off':'');put(e,r,y);e.innerHTML=`<div>${Array.from({length:N},(_,j)=>`<i>${j==0?(c?STARS[c.t]:''):j<N-1&&Math.random()<.3?STARS[any(kinds)]:''}</i>`).join('')}</div>`;$('reels').append(e);
  all.push(anim(e.firstChild,[{transform:`translateY(-${(N-1)/N*100}%)`,easing:'cubic-bezier(.25,.35,.5,1)'},{transform:'translateY(1.500%)',offset:.88},{transform:'none'}],{duration:620+r*170+(ALL-y)*14}).then(()=>{e.remove();if(!c)return;const q=sit(r,y,c),[X,Y]=mid(q);if(y<op){chime(Object.keys(S).length);burst(X,Y,10,[KIND[c.t][0],'#fff'],5)}else tone(500,0,.12,'sine',.06);anim(q,[{transform:'scale(1.5)'},{transform:'scale(.9)'},{transform:'none'}],{duration:260})}))}
 for(let i=0;i<9;i++)setTimeout(()=>skip||tick(0,.06),i*95);await Promise.all(all)}
// something falls out of the sky onto a spot, w px wide
async function crash(h,[X,Y],w,ms=520,v=1){const e=document.createElement('div');e.className='meteor';e.style.cssText=`width:${w}px;left:${X-w/2}px;top:${Y-w/2}px`;e.innerHTML=h;document.body.append(e);v?zoomIn(0,v):glide();const dy=Y+w,dx=Math.min(W*.7,dy*.62);await calmAnim(e,[{transform:`translate(${dx}px,${-dy}px) scale(1.7)`},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.5,.1,.9,.7)'});e.remove()}
async function openRow(ev){lock();op=ev.row+1;const y=ev.row,rw=$('rw'+y),[,Y]=spot(2,y);rw.classList.remove('shut');calmAnim(rw,[{filter:'brightness(9)',transform:'scaleY(1.5)'},{filter:'brightness(4)',offset:.35},{filter:'none',transform:'none'}],{duration:700});say(`Row ${y+1} is open!`);locks();clip('glass',.7,.8);[0,4,7,12].forEach((k,i)=>pluck(k+(y-4)*2+5,i*.06,.15));for(let i=0;i<5;i++)burst(spot(i,y)[0],Y,8,['#ffe27a','#fff','#7de0ff'],5);shake(4,250);
 for(let r=0;r<5;r++){const e=S[key(r,y)];if(e){e.classList.remove('off');nod(e,1.35,420)}}tally();await wait(780)}
async function shower(ev){lock();say('STAR SHOWER!');flash('#4cc4f5',500,.45);[12,9,7,4,2,0].forEach((n,i)=>pluck(n+7,i*.05,.12));for(let i=0;i<9;i++)setTimeout(()=>add({x:W*(.3+Math.random()*.9),y:-20,vx:-7-Math.random()*4,vy:11+Math.random()*5,g:0,d:.012,s:4+Math.random()*4,c:any(['#4cc4f5','#d4f6ff','#fff'])}),i*70);await wait(500);
 await Promise.all(ev.cells.map(async([r,y,c],i)=>{await wait(i*190);const p=spot(r,y);await crash(STARS.ice,p,Math.min(p[2],p[3])*1.25);const e=sit(r,y,c);clip('boom',.35,1.3+Math.random()*.4);chime(i+2);shake(4,160);burst(p[0],p[1],16,['#4cc4f5','#d4f6ff','#fff'],7);nod(e,1.4,300);locks();tally()}));await wait(450)}
async function hotZone(ev){lock();say('HOT ZONE!');flash('#ff5a2b',450,.4);tone(110,0,.7,'triangle',.08,220);await wait(480);const D=ev.cells.filter(([r,y])=>V[key(r,y)]);for(const z of ev.zones){const a=spot(z.r,z.y),b=spot(z.r+z.n-1,z.y+z.n-1),c=[(a[0]+b[0])/2,(a[1]+b[1])/2],w=Math.min(z.n*a[2],z.n*a[3]*1.250);await crash(STARS.fire,c,w,600,0);const e=document.createElement('div');e.className='zone';e.style.cssText=`left:${z.r*20}%;width:${z.n*20}%;top:${(ALL-z.y-z.n)*12.5}%;height:${z.n*12.5}%`;$('reels').append(e);calmAnim(e,[{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1.12)',offset:.2},{opacity:1,transform:'none',offset:.75},{opacity:0}],{duration:1500}).then(()=>e.remove());if(calm)setTimeout(()=>e.remove(),900);whump();shake(7+z.n*2,480);burst(c[0],c[1],26+z.n*10,['#ff5a2b','#ffc23c','#fff','#d3222f'],6+z.n*2)}
 await wait(160);{const z=ev.zones[0],a=spot(z.r,z.y),b=spot(z.r+z.n-1,z.y+z.n-1);floatText('+'+short(pv(ev.inc))+(D.length>1?' each':''),(a[0]+b[0])/2,Math.min(a[1],b[1])-a[3]*.75,1)}for(const[r,y]of D){const k=key(r,y),c=V[k];c.plus+=ev.inc;c.hot=1;nod(sit(r,y,c),1.35,380);tone(st(9+D.length%5),0,.12,'triangle',.05)}snd.up(6);tally();await wait(1050)}
async function wishfall(d){lock();music(0);d.got.forEach(c=>cell(c.r,c.y).classList.add('live'));say(d.sure?`${d.n} stars! Make a wish!`:'Wait... something’s glowing');if(d.sure)snd.fan();await wait(d.sure?1000:700);for(const c of d.got){await feed(c,1);await wait(60)}
 // only the jars that go off burst, each in its own color
 for(const t of d.power){const j=jar(t).firstElementChild,[x,y,w]=inJar(t);jar(t).style.zIndex=5;for(let i=0;i<4;i++){if(LV[t]<8)LV[t]++;level(t);tone(st(i*3+4),0,.2,'triangle',.1);tick(.1,.12);await calmAnim(j,[{transform:`scale(${1+i*.12})`},{transform:`scale(${1.1+i*.12}) rotate(-9deg)`},{transform:`scale(${1.1+i*.12}) rotate(9deg)`},{transform:`scale(${1.12+i*.12})`}],{duration:230})}clip('glass',1);clip('deep',.8);flash(KIND[t][0],420,.6);shake(12,450);burst(x,y,60,[KIND[t][0],KIND[t][1],'#fff'],11);burst(x,y,14,['#ffffffb0'],8,{k:3,s:8});jar(t).style.visibility='hidden';say(POW[t][0]+'!');await wait(620)}
 await moreX({valueOf:()=>d.n-1,toString:()=>''+d.n},'stars',{money,tone,coins});
 await popup(`<div class="pick">${d.power.map(t=>STARS[t]).join('')}</div><h2>${d.power.map(t=>POW[t][0]).join(' + ')}</h2><p>${SPINS} spins, and every new star on an open row resets them. Collect stars to unlock the rows above, where they’re worth more.</p>${d.power.map(t=>`<p><b>${POW[t][0]}:</b> ${{ice:'extra stars come flying in.',vio:'every ? hides the same prize, revealed at the end.',fire:'burning stars raise everything around them.'}[t]}</p>`).join('')}`,'Look up');
 html.classList.add('fall');setGrid(5,ALL);S={};V={};op=OPEN;const f=newSky(d);$('reels').className='tb';$('reels').innerHTML=Array.from({length:ALL},(_,y)=>`<div class="rw${y>=OPEN?' shut':''}" id="rw${y}" style="top:${(ALL-1-y)*12.5}%;--y:${y}"></div>`).join('')+'<div class="gl"></div>';info('Board '+money(0));hud(f.left);await wait(350);
 const first=[];f.b.forEach((c,r)=>c.forEach((x,y)=>x&&first.push([r,y,{...x}])));for(const[i,[r,y,c]]of first.entries()){slam(sit(r,y,c));chime(i);await wait(170)}locks();tally();hud(f.left);await wait(500);music(1);
 while(f.left>0){const was=f.left,ev=skySpin(f);hud(was-1);unlock();for(const e of ev){if(e.e=='land'){await rollSky(e.cells,f.power);settle();locks();tally();if(e.cells.some(([,y])=>y<op))hud(SPINS)}else await({open:openRow,shower,hot:hotZone})[e.e](e)}
  hud(f.left);if(f.left<=0)break;await beat(ev.length>1||ev[0].cells.length?850:600)}
 lock();music(0);say('That was the last spin');await wait(900);Object.values(V).forEach(c=>{if(c.y>=op)calmAnim(S[key(c.r,c.y)],[{opacity:.4},{opacity:.12}],{duration:400})});document.querySelectorAll('.lb').forEach(e=>e.style.opacity=.35);
 let m=null;if(here().some(c=>c.t=='vio')){m=spinMystery();await reveal(m)}
 // every star on an open row pays. After a second it can be hurried along
 lock();say('Counting the stars');const s={v:0},L=here().sort((a,b)=>a.y-b.y||a.r-b.r),go=setTimeout(unlock,1000);for(const[i,c]of L.entries()){const e=S[key(c.r,c.y)],a=amt(c,m);if(!skip){const[x,y]=mid(e);nod(e,1.3);floatText(short(a),x,y-8,a>bet*20);pluck(Math.min(26,2+i),0,.13)}e.classList.add('paid');addTo(s,a,160);await pause(L.length>14?125:190)}clearTimeout(go);skip=false;lock();$('info').textContent='Bonus '+money(s.v);await wait(250);
 const won=await finish(s,op==ALL?'The whole sky!':op>5?'Wishes granted!':'A starry night',`${L.length} stars, ${f.played} spins and ${op} rows open.`,d.power.map(t=>STARS[t]).join(''),minBonus());
 html.classList.remove('fall');for(const t of d.power){LV[t]=1;level(t);jar(t).style.visibility='';jar(t).style.zIndex=''}setGrid(5,4);show(idle());TYPES.forEach(t=>d.power.includes(t)&&slam(jar(t)));return won}
/* the question marks: one reel spins through everything they could be, then they all turn over together */
async function reveal(m){const Q=here().filter(c=>c.t=='vio');say(Q.length>1?`${Q.length} mystery boxes, one prize!`:'What’s in the box?');Q.forEach(c=>S[key(c.r,c.y)].classList.add('buzz'));await wait(800);
 const lab=(k,v)=>JP[k]?`<em class="${k}">${JN[k]}<small>${short(JP[k]*bet)}</small></em>`:`<em>${short(pv(v))}</em>`,n=30,list=Array.from({length:n},(_,i)=>{if(i==n-2)return lab(m.k,m.v);const k=any(MYSTERY)[0];return lab(k,JP[k]||k*rich())}),o=document.createElement('div');o.id='myst';o.innerHTML=`<h2>Every <span>?</span> is worth</h2><div class="win"><div class="stp">${list.join('')}</div></div><p>${Q.length} box${Q.length>1?'es':''} on the board</p>`;document.body.append(o);slam(o.children[1],380);await wait(600);
 const D=calm?1:4300,ease='cubic-bezier(.13,.62,.16,1)';for(let i=0;i<n-2;i++){let a=0,b=1;const y=i/(n-2);for(let q=0;q<18;q++){const u=(a+b)/2,bz=(p,q2)=>3*u*(1-u)**2*p+3*u*u*(1-u)*q2+u**3;bz(.62,1)<y?a=u:b=u}const u=(a+b)/2;tone(620+i*14,(3*u*(1-u)**2*.13+3*u*u*(1-u)*.16+u**3)*4.3,.05,'square',.04)}
 const sp=o.querySelector('.stp');await(calm?wait(400):sp.animate([{transform:'translateY(0)'},{transform:`translateY(-${(n-2)/n*100}%)`}],{duration:D,easing:ease,fill:'forwards'}).finished);if(calm)sp.style.transform=`translateY(-${(n-2)/n*100}%)`;o.classList.add('hit');snd.fan();clip('bell',.7,1);burst(W/2,H*.42,60,['#a55cf0','#ecd2ff','#ffe27a','#fff'],11);if(m.jp){document.querySelector('#jps .'+m.jp)?.classList.add('hit');coins(80);shake(10,600);await wait(900)}await wait(1100);await calmAnim(o,[{opacity:1},{opacity:0}],{duration:250});o.remove();
 for(const c of Q){const e=sit(c.r,c.y,c,m),[x,y]=mid(e);calmAnim(e,[{transform:'scaleX(0)'},{transform:'scale(1.35)'},{transform:'none'}],{duration:320});burst(x,y,14,['#a55cf0','#ecd2ff','#fff'],6);chime(c.r+c.y);await wait(110)}tally(m);await wait(700)}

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
