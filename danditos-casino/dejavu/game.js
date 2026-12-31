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
const helpOn=()=>{for(const k of['help','tut'])if($(k))$(k).disabled=busy&&!html.classList.contains('choosing')};
function ui(){tellLobby();{const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('bar').textContent==POOR)$('bar').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=skippable?'Skip':'Spin';
 {const h=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');if(h!=ui.bets)$('bets').innerHTML=ui.bets=h}
 $('cash').disabled=busy||!bal;$('dep').disabled=busy;helpOn();if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!skippable&&(busy||bal<bet)}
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
/* ---------- Déjà Vu ---------- */
// a doo-wop turnaround. In the loop it starts over from the first note every minute, a little faster each time
const TUNE={ms:175,up:0,hat:0,n:[0,4,7,12,7,4,-3,0,4,9,4,0,5,9,12,17,12,9,7,11,14,17,14,11],b:[0,-1,-1,0,-1,-1,-3,-1,-1,-3,-1,-1,5,-1,-1,5,-1,-1,7,-1,-1,7,-1,-1]};
Object.assign(snd,{tock:n=>{tone(n%2?1500:1150,0,.05,'square',.05);noise(0,.03,3200,.08)},ding:()=>{tone(2100,0,.7,'sine',.12);tone(3150,0,.4,'sine',.05)},bong:(t=0)=>{tone(196,t,1.5,'sine',.3);tone(392.500,t,1.1,'triangle',.1);tone(587,t,.7,'sine',.06)},
 back:(d=.9)=>{for(let i=0;i<d*22;i++)tone(300+i*70*(.7+Math.random()*.6),i/22,.05,'triangle',.06,220+i*40);noise(0,d,700,.14,4200)},ghost:()=>{tone(880,0,.5,'sine',.07,660);tone(1320,.06,.5,'sine',.045,990)},
 match:()=>[0,7,12,19].forEach((k,i)=>tone(st(k+12),i*.045,.28,'sine',.1)),splash:()=>{noise(0,.28,900,.22,300);noise(.03,.2,2600,.1,900)},meow:()=>{tone(620,0,.16,'sawtooth',.035,980);tone(980,.15,.28,'sawtooth',.035,560)},glass:()=>{for(let i=0;i<7;i++)tone(2200+Math.random()*2600,i*.03,.12,'triangle',.05)}});
let MEMS={},mem=noMem();const seat=()=>den+'|'+cred,SC=q=>$('scene').querySelector(q);
// ghosts float in their own layer, so they stay put while the reels turn under them
const haunts=new Map();
const ghostHTML=q=>`<div class="bob">${symArt(q)}</div>${q.left?`<span>${'<i></i>'.repeat(q.left)}</span>`:''}`;
function ghosts(m,fadeIn){for(const[k,e]of haunts){const r=k/20|0,y=k%20,q=m[r]?.[y];if(!q||q.s!=e.s||q.left>e.left){haunts.delete(k);calmAnim(e.el,[{opacity:1},{opacity:0}],{duration:260}).then(()=>e.el.remove())}else if(q.left!=e.left){e.left=q.left;e.el.innerHTML=ghostHTML(q);e.el.dataset.left=q.left;e.el.classList.remove('mt')}}
 m.forEach((c,r)=>c.forEach((q,y)=>{const k=r*20+y;if(!q||haunts.has(k))return;const el=document.createElement('div');el.className='gho';el.dataset.left=q.left;el.innerHTML=ghostHTML(q);at(el,r,y);$('gh').append(el);haunts.set(k,{el,s:q.s,left:q.left});if(fadeIn)calmAnim(el,[{opacity:0,transform:'translate(-10%,9%) scale(1.150)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})}))}
const noGhosts=()=>{for(const e of haunts.values())e.el.remove();haunts.clear()};
// how each cell looks: beside its ghost, on its own ghost, or with the number of times it counts
const dress=(g,m)=>g.map((c,r)=>c.map((q,y)=>{const b=m?.[r]?.[y],k=b?b.s==q.s?'mt':'hg':q.x>1?'xx':'';return{s:q.s,x:q.x,k,h:symArt(q)+(q.x>1?`<b class="xb">×${q.x}</b>`:'')}}));
const lay=g=>g.map(c=>c.map(q=>({s:q.s,x:q.x,k:q.x>1?'xx':'',h:symArt(q)+(q.x>1?`<b class="xb">×${q.x}</b>`:'')})));
const landed=(c,r,y,e)=>{const h=haunts.get(r*20+y);if(!h||c.k!='mt')return;h.el.classList.add('mt');snd.match();const[x,yy]=mid(e);burst(x,yy,14,['#9ff3ff','#fff'],5);floatText('×3',x,yy-14,1)};
function glow(won){drawWins(won.map(w=>({cells:w.cells.filter(c=>c[2]||c[2]===undefined),lit:w.cells})));$('gh').classList.add('dim');for(const w of won)for(const[r,y,,b]of w.cells)if(b)haunts.get(r*20+y)?.el.classList.add('win')}
const unglow=()=>{undim();$('gh').classList.remove('dim');haunts.forEach(e=>e.el.classList.remove('win'))};
/* the clock on the diner wall */
const HAND={hh:-90,mh:-6,sh:0};const hands=(k,v)=>{HAND[k]=v;const e=SC('.'+k);if(e)e.style.transform=`rotate(${v}deg)`};
const wind=(k,to,D,easing='linear')=>{const e=SC('.'+k),a=HAND[k];HAND[k]=to;if(!e)return;e.style.transform=`rotate(${to}deg)`;return calmAnim(e,[{transform:`rotate(${a}deg)`},{transform:`rotate(${to}deg)`}],{duration:D,easing})};
const setClock=()=>{hands('hh',-91);hands('mh',-6);hands('sh',0)};
const jig=(q,d=420,n=1)=>calmAnim(SC(q),[{transform:'none'},{transform:'rotate(-7deg) translateY(-4%)'},{transform:'rotate(7deg)'},{transform:'none'}],{duration:d,iterations:n});
// time runs backwards: the reels turn the other way, and the picture tears like an old film
async function rewind(D=1000,full){const o=document.createElement('div');o.id='rw';o.innerHTML='<i></i><b><svg viewBox="0 0 60 40"><path d="M28 4v32L4 20ZM56 4v32L32 20Z" fill="currentColor"/></svg></b>';document.body.append(o);snd.back(D/1000);wind('sh',HAND.sh-360*3,D,'ease-in-out');wind('mh',-6-(full?360:0),D,'ease-in-out')?.then(()=>hands('mh',-6));
 const all=[...reels()].map((_,r)=>{const s=strip(r),now=s.innerHTML;s.innerHTML=now+Array.from({length:LOOP-ROWS},()=>cellHTML(plain())).join('')+now;return s.animate([{transform:'none'},{transform:`translateY(calc(var(--ch)*-${LOOP}))`}],{duration:420,iterations:Infinity,easing:'linear'})});
 if(full)for(const q of['.dot','.vin','.earl','.jb'])calmAnim(SC(q),[{transform:'none'},{transform:'translateX(-5%) rotate(-4deg)'},{transform:'translateX(5%) rotate(3deg)'},{transform:'none'}],{duration:D/3,iterations:3});
 await wait(calm?200:D);all.forEach(a=>a.cancel());[...reels()].forEach((_,r)=>{const s=strip(r);while(s.children.length>ROWS)s.lastChild.remove()});calmAnim(o,[{opacity:1},{opacity:0}],{duration:200}).then(()=>o.remove());if(calm)o.remove()}
const winText=won=>{const w=[...won].sort((a,b)=>b.v-a.v)[0];return`${NAMES[w.s]}: ${w.w} symbols`};
const NAMES={N:'Dot',C:'Earl',V:'Vince',R:'Records',M:'Milkshakes',B:'Burgers',P:'Cherry pie',F:'Fries',O:'Root beer',T:'Toast'};
const THING={coffee:['Bump Dot','A spot or two turns wild'],juke:['Kick the jukebox','Upgrades one symbol'],cat:['Let the cat in','A whole row counts +2'],shake:['Jam the shaker','3 spots count +2'],fire:['Start a fire','Burns your worst symbol'],self:['Wave at yourself','Adds a loop']};
const GAME={top:null,big:['Big win!','Huge win!','Seeing double!','Out of time!','Again and again!'],confetti:['#d92b34','#ffc94d','#ff9fb0','#8fd6c4','#fff'],
 bonus:()=>({clocks:3+grade()}),
 dance:on=>$('scene').classList.toggle('dance',on),
 init(){$('scene').innerHTML=DINER+'<button id="tut"><b>?</b>How to play</button>';setGrid(5,3);show(board());setClock();for(const[q,f]of[['.jb',()=>{jig('.jb');[0,4,7,12].forEach((n,i)=>pluck(n+7,i*.09,.1))}],['.dot',()=>jig('.dot')],['.vin',()=>jig('.vin')],['.earl',()=>{jig('.earl');snd.ding()}]])SC(q).addEventListener('click',()=>{if(!busy)f()})},
 sync(){const m=MEMS[seat()]||noMem();if(m==mem)return;mem=m;ghosts(mem);show(board())},
 key(){const b=document.querySelector('#pick button');if(!b)return false;b.click();return true},
 // the tutorial: short pages with a picture each
 pages:()=>[
 `<h2>Winning</h2>${mini([[['B'],'on'],[['B'],'on'],[['B'],'on'],[['F']],[['R']]])}<p>Match a symbol on <b>3 or more reels in a row</b>, starting from the left. Any row works.</p><p><b>Every matching symbol pays,</b> so 5 burgers pay more than 3.</p><div class="trow"><i>${ART.W}</i><p>The coffee cup is wild. It matches anything.</p></div>`,
 `<h2>Ghosts</h2>${mini([[['B'],'on'],[['B'],'on'],[['P','B'],'on gh'],[['F']],[['R']]])}<p>When symbols win, they stay as <b>ghosts for your next 3 spins</b>. The dots count down.</p><p>A ghost still counts. Here only 2 burgers landed, but the ghost burger makes it 3.</p><p>You need new symbols on at least 2 reels. Ghosts can’t win by themselves.</p>`,
 `<h2>Déjà vu and rewinds</h2>${mini([[['M'],'on'],[['M','M'],'on mt'],[['M'],'on']])}<p><b>Déjà vu:</b> if a symbol lands on its own ghost, it counts 3 times.</p><div class="trow"><i class="rwi"><svg viewBox="0 0 60 40"><path d="M28 4v32L4 20ZM56 4v32L32 20Z" fill="currentColor"/></svg></i><p><b>Rewind:</b> on some losing spins, time runs backwards. The whole board turns into ghosts, the reels go again, and that always wins.</p></div>`,
 `<h2>The loop</h2>${mini([[['E'],'on'],[['E'],'on'],[['E'],'on']])}<p><b>3 clocks start the bonus.</b> You live the same minute ${LOOPS} times. The same symbols land each time, and they pay each time.</p><p>After each loop you <b>change one thing</b>. It stays changed for every loop after it, so the wins can grow.</p><p>4 clocks pay ×2, and 5 pay ×5. The loop pays at least ${minBonus()} × your bet.</p>`,
 `<h2>What you can change</h2>${[['juke','Turns all of one symbol into the next better one on the board.'],['cat','Runs across a row. Each spot there counts 2 more times.'],['coffee','Turns 1 or 2 spots wild.'],['shake','Blows up. 3 spots count 2 more times.'],['fire','Burns up your lowest symbol. Better ones take its place.'],['self','Another you walks in and adds 1 more loop.']].map(([k,t])=>`<div class="trow"><i>${THINGART[k]}</i><p><b>${THING[k][0]}</b><br>${t}</p></div>`).join('')}<p>A spot can count up to ${MAXX} times.</p>`,
 `<h2>What symbols pay</h2><p>For each symbol in a win on 3, 4 or 5 reels, × your bet.</p>${ptab(Object.fromEntries(ORDER.map(s=>[s,PAY[s]])),K)}<p>Each coin and bet size keeps its own ghosts.</p><p>With good choices in the loop, it pays back about 96% over time. Play money only.</p>`]};
// a strip of cells for the tutorial: [[symbol, ghost], look]
const mini=c=>`<div class="mini" aria-hidden="true">${c.map(([[s,q],k=''])=>`<span class="${k}">${q&&!k.includes('mt')?`<u>${ART[q]}</u>`:''}${ART[s]}${k.includes('mt')?'<b>×3</b>':''}${q&&!k.includes('mt')?'<em><i></i><i></i></em>':''}</span>`).join('')}</div>`;
// Next is what Space and a tap beside the card press. The cross closes it from any page
function tutorial(i=0){const p=GAME.pages(),last=i==p.length-1;open(`<button id="no" class="x" aria-label="Close">×</button>${p[i]}<div class="tnav">${i?'<button id="tb" class="alt">Back</button>':'<span></span>'}<span class="tdots" aria-label="Page ${i+1} of ${p.length}">${p.map((_,j)=>`<i class="${j==i?'on':''}"></i>`).join('')}</span><button id="ok">${last?'Got it':'Next'}</button></div>`);$('over').firstChild.classList.add('tut');$('over').focus({preventScroll:true});$('no').onclick=close;$('ok').onclick=()=>last?close():tutorial(i+1);if(i)$('tb').onclick=()=>tutorial(i-1)}
// the win of a finished board: its lines, its ghosts and the money
async function pay(won,mult=1){let t=0;glow(won);for(const[j,w]of [...won].sort((a,b)=>b.v-a.v).entries()){const v=round(w.v*mult*bet);t+=v;if(j<3&&v){const c=w.cells[Math.min(w.cells.length-1,1+j)],h=haunts.get(c[0]*20+c[1]);const[x,y]=mid(c[2]===0&&h?h.el:cell(c[0],c[1]));floatText(short(v),x,y,v>bet*2)}}return t}
async function play(F){let total=0;haunts.forEach(h=>h.el.classList.remove('own'));const d=deal(F||{},mem),box=seat();const go=d.clocks>2;wind('sh',HAND.sh+360,1500);
 await spinReels(dress(d.g,mem),{rnd:plain,scat:'E',hit:n=>{snd.land(n*2);snd.tock(n)},tease:'One more clock...',on:landed});settle();
 if(d.back){lock();await wait(420);say('Wait...');await wait(650);say('Didn’t that just happen?');noGhosts();ghosts(d.back.mem,1);snd.ghost();await wait(750);await rewind(1100);await spinReels(dress(d.back.g,d.back.mem),{rnd:plain,on:landed,hard:1});unlock()}
 const e=d.back||d;if(e.won.length){const n=e.won.some(w=>w.cells.some(c=>c[3])),m=dress(e.g,e.mem).some((c,r)=>c.some((q,y)=>q.k=='mt'&&e.won.some(w=>w.cells.some(z=>z[0]==r&&z[1]==y))));if(go)lock();const v=await pay(e.won);if(v)total+=await award(v,m?'Déjà vu!':d.back?'This time it’s different':n?'The ghosts helped':winText(e.won));await beat(go?700:900);unglow()}
 else if(!go)say(d.clocks==2?'Two clocks. 8:58...':'Ready when you are');
 mem=MEMS[box]=d.next;if(d.back)noGhosts();ghosts(mem,1);if(e.won.length)snd.ghost();G=e.g;if(!go)undressed();
 if(go){await wait(500);total+=await theLoop(d.clocks);show(board());ghosts(mem,1)}return total}
// after a spin the winners step aside for the ghosts they leave
const undressed=()=>{for(let r=0;r<5;r++)for(let y=0;y<3;y++){const e=cell(r,y);if(!e)continue;const q=mem[r][y],own=q&&q.s==G[r][y].s;e.classList.toggle('hg',!!q&&!own);e.classList.remove('mt');const h=haunts.get(r*20+y);h?.el.classList.remove('mt');h?.el.classList.toggle('own',!!own)}};

/* ---------- the loop ---------- */
const mess={};
const clearMess=()=>{for(const k in mess)delete mess[k];$('scene').className=''};
async function theLoop(n){lock();music(0);const S=[...document.querySelectorAll('.cell.sE')];say('It’s 8:59 again');for(const[i,e]of S.entries()){e.classList.add('live');nod(e.firstElementChild,1.4,420);snd.bong();shake(4+i*2,300);const[x,y]=mid(e);burst(x,y,24,['#ffc94d','#d92b34','#fff'],8);await wait(520)}noGhosts();
 for(let i=0;i<8;i++){snd.tock(i);await wait(170-i*14)}await rewind(1500,1);html.classList.add('loop');await moreX(n,'clocks',{money,tone,coins});
 const h=newLoop(),s={v:0};let last=0;
 await popup(`<div class="pick">${ART.E}</div><h2>You’ve been here before</h2><p>It’s 8:59, and this minute plays <b>${h.of} times</b>. The same symbols land every time, and they pay every time.</p><p>Between loops you <b>change one thing</b>, and it stays changed.</p>`,'Live it again');
 const hud=()=>say2(`<span>Loop <b>${h.at}</b> of <b>${h.of}</b></span><span>Last <b>${last?short(last):'$0'}</b></span>`);info('Bonus '+money(0));let before=lay(h.g),did=null;
 for(;;){hud();setClock();TUNE.ms=Math.max(105,185-h.at*8);music(1);
  // the same minute, exactly as it was
  unlock();wind('sh',360,2600);if(h.at>1)calmAnim(SC('.dot'),[{transform:'none'},{transform:'translateX(-22%)'},{transform:'translateX(18%)'},{transform:'none'}],{duration:1500,easing:'ease-in-out'});
  await spinReels(before,{rnd:plain,hard:0});settle();
  if(did){lock();await wait(200);await happen(did,h);hud()}
  const m=minute(h),v=round(m.v*bet),up=v>last*1.01&&last;last=v;if(did)lock();glow(m.won);snd.win(Math.min(5,1+v/bet));{const[x,y]=mid($('reels'));floatText(money(v),x,y,1)}hud();addTo(s,v,600);if(v>=bet*20){shake(6,350);coins(Math.min(60,v/bet))}if(!skippable)unlock();await pause(1050);skip=false;unglow();
  if(h.at>=h.of)break;
  lock();before=lay(h.g);const k=await choose(offers(h),h);const at0=h.at;did=change(h,k);did.n=at0;music(0);say('9:00...');wind('mh',0,250);snd.bong();await wait(420);await rewind(720,1)}
 // out the other side
 lock();music(0);say('9:00...');wind('mh',0,300);snd.bong();await wait(1100);say('9:01!');wind('mh',6,300);snd.fan();html.classList.add('out');shake(8,500);for(let i=0;i<4;i++){burst(W*(.15+.23*i),H*.2,30,GAME.confetti,10);await wait(130)}await wait(700);
 const won=await finish(s,'You made it to 9:01',`${h.of} loops, and the last minute alone paid ${money(last)}.`,ART.E,minBonus());html.classList.remove('loop','out');clearMess();setClock();return won}
/* Change one thing: three buttons under the board. The board and its last win stay in view */
const choose=(o,h)=>new Promise(r=>{say('Change one thing');snd.ding();const p=document.createElement('div');p.id='pick';p.innerHTML=o.map(k=>`<button data-k="${k}">${THINGART[k]}<b>${THING[k][0]}</b><span>${THING[k][1]}</span></button>`).join('');{const m=document.querySelector('main'),y=$('deck').offsetTop;p.style.top=y+'px';p.style.height=Math.min(156,m.clientHeight-y-8)+'px';html.classList.add('choosing');helpOn();m.append(p)}const t0=performance.now();[...p.children].forEach((b,i)=>{calmAnim(b,[{transform:'translateY(40px)',opacity:0},{transform:'none',opacity:1}],{duration:260,easing:'ease-out'});b.onclick=()=>{if(performance.now()-t0<400||p.dataset.d)return;p.dataset.d=1;pop(6);b.classList.add('on');calmAnim(p,[{opacity:1},{opacity:1,offset:.5},{opacity:0}],{duration:420}).then(()=>{p.remove();html.classList.remove('choosing');helpOn();r(b.dataset.k)})}})});
const put=(h,r,y,cls)=>{const q=lay([[h.g[r][y]]])[0][0];G[r][y]=q;cell(r,y).outerHTML=cellHTML(q);const e=cell(r,y);if(cls)e.classList.add(cls);slam(e.firstElementChild,320);if(q.x>1)nod(e.lastElementChild,1.4,300);return e};
// plays out the change on the finished board, in the diner and then on the reels
async function happen(d,h){const k=d.k,n=mess[k]=(mess[k]||0)+1,mark=()=>{if(n<4)$('scene').classList.add(k+n)};const from=q=>mid(SC(q));
 if(k=='coffee'){say('Whoops! Hot coffee!');jig('.dot',500);snd.glass();const f=from('.pot');mark();for(const[r,y]of d.cells){const[x,Y]=mid(cell(r,y));await toss(ART.W,f,[x,Y],560,540);snd.splash();burst(x,Y,30,['#6b3a1e','#8a5230','#fff6e0'],8);put(h,r,y);shake(5,220);await wait(180)}}
 else if(k=='juke'){say(`${NAMES[d.from]} out, ${NAMES[d.to]} in!`);thud(0,.4);noise(0,.35,2400,.16,500);jig('.jb',300,2);shake(7,300);mark();await wait(320);const f=from('.jb');for(const[i,[r,y]]of d.cells.entries()){toss(ART.R,f,mid(cell(r,y)),430).then(()=>{pluck(i*2+4);put(h,r,y);const[x,Y]=mid(cell(r,y));burst(x,Y,12,['#ffe08a','#ff4f5e'],5)});await wait(130)}await wait(520)}
 else if(k=='cat'){say('Cat on the counter!');snd.meow();const b=$('reels').getBoundingClientRect(),y=b.top+(d.row+.5)*b.height/3,c=document.createElement('div');c.className='runner';c.innerHTML=THINGART.cat;const w=Math.min(90,b.height/3);c.style.cssText=`left:${b.left-w}px;top:${y-w/2}px;width:${w}px;height:${w}px`;document.body.append(c);calmAnim(c.firstChild,[{transform:'none'},{transform:'translateY(-14%) rotate(-6deg)'},{transform:'none'}],{duration:220,iterations:6});const D=calm?10:1150;c.animate([{transform:'none'},{transform:`translateX(${b.width+w*2}px)`}],{duration:D,fill:'forwards'});for(const[r,q]of d.cells){await wait(D/6.2);boing(0,1.2+r*.15,.12);put(h,r,q)}await wait(260);c.remove();mark()}
 else if(k=='shake'){say('The shaker’s going to blow!');jig('.shk',160,4);for(let i=0;i<6;i++)tone(300+i*90,i*.1,.1,'square',.03);await wait(640);boom(0,.45);shake(12,450);const f=from('.shk');burst(f[0],f[1],50,['#ff9fc0','#fff','#ffc3d8'],11);mark();await Promise.all(d.cells.map(([r,y],i)=>toss(ART.M,f,mid(cell(r,y)),420+i*90,720).then(()=>{const[x,Y]=mid(cell(r,y));snd.splash();burst(x,Y,20,['#ff9fc0','#fff'],7);put(h,r,y)})))}
 else if(k=='fire'){say(n>1?'Fire! Again!':'Fire in the kitchen!');whoosh(0,.3);jig('.earl',240,3);const f=from('.earl');burst(f[0],f[1],36,['#ff7a22','#ffd84a','#d92b34'],8,{g:-.05});mark();await wait(380);for(const[r,y]of d.cells){const e=cell(r,y),[x,Y]=mid(e);noise(0,.4,600,.16,2400);burst(x,Y,26,['#ff7a22','#ffd84a','#d92b34'],6,{g:-.12,d:.03});calmAnim(e.firstElementChild,[{transform:'none',filter:'none'},{transform:'scale(1.1)',filter:'brightness(2) sepia(1)',offset:.4},{transform:'scale(.2)',filter:'brightness(.2)'}],{duration:340}).then(()=>put(h,r,y));await wait(d.cells.length>5?120:190)}await wait(420)}
 else{say(n>1?'How many of me are there?':'Hey... is that me?');snd.ding();await wait(300);mark();calmAnim(SC('.a-self'+n),[{transform:'translateX(-60px)',opacity:0},{transform:'none',opacity:1}],{duration:700,easing:'ease-out'});snd.ghost();floatText('+1 loop',W/2,mid($('scene'))[1],1);await wait(1100)}
 await wait(380)}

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
// while choosing in the loop, it opens on what each choice does
const openHelp=$('help').onclick=()=>{const c=html.classList.contains('choosing');if(!busy||c)tutorial(c?4:0)};
const ptab=(P,k,heads=[3,4,5])=>`<div class="ptab" style="--pc:${heads.length}"><span></span>${heads.map(h=>`<b>${h}</b>`).join('')}${Object.entries(P).map(([s,p])=>symArt({s})+p.slice(1).map(x=>`<span>${(x*k).toFixed(2)}</span>`).join('')).join('')}</div>`,fine='<p>Built to pay back about 96% over time. Play money only.</p>';
GAME.init?.();$('tut').onclick=openHelp;syncBet();ui();
}
