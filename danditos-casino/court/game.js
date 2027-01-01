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
// Safari draws an inline SVG again on every frame of a turning reel, which stutters. So each symbol is painted once into a picture, and the reels show the pictures.
// A picture can't load Sydney's photo or the page's font by itself, so those parts are painted onto it in order
let painted=false;const PIC=264,paint=async()=>{try{await document.fonts.load('20px DISP');const load=async u=>{const i=new Image();i.src=u;await i.decode();return i},css=await Promise.all(Object.keys(ART).map(async s=>{const t=document.createElement('div');t.innerHTML=ART[s];const v=t.firstChild,c=document.createElement('canvas'),x=c.getContext('2d'),k=PIC/72;c.width=c.height=PIC;let part=[];
  const flush=async()=>{if(!part.length)return;const g=v.cloneNode(false);g.setAttribute('viewBox','-6 -6 72 72');g.setAttribute('width',PIC);g.setAttribute('height',PIC);g.append(...part);part=[];x.drawImage(await load('data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(g))),0,0,PIC,PIC)};
  for(const e of[...v.children]){const a=n=>+e.getAttribute(n);if(e.tagName=='image'){await flush();x.drawImage(await load(e.getAttribute('href')),(a('x')+6)*k,(a('y')+6)*k,a('width')*k,a('height')*k)}
   else if(e.tagName=='text'){await flush();x.save();x.scale(k,k);x.font=`${a('font-size')}px DISP`;x.textAlign='center';x.lineJoin='round';if(s!='W'){x.strokeStyle=INK;x.lineWidth=5;x.strokeText(e.textContent,a('x')+6,a('y')+6)}x.fillStyle=e.getAttribute('fill');x.fillText(e.textContent,a('x')+6,a('y')+6);x.restore()}else part.push(e)}
  await flush();return`.y${s}{background-image:url(${c.toDataURL()})}`}));
 const e=document.createElement('style');e.textContent=css.join('');document.head.append(e);painted=true;if(!busy)show(G)}catch(e){console.warn('Symbols stay as drawings:',e)}};
const reelArt=c=>painted&&ART[c.s]?`<i class="sy y${c.s}"></i>`:symArt(c);
const LET={},symArt=c=>ART[c.s]||`<b class="let l${c.s}">${c.s=='X'?10:c.s}</b>`;
let COLS=5,ROWS=3,G=[];
const cellHTML=c=>`<div class="cell ${LET[c.s]?'':'s'+c.s} ${c.k||''}">${c.h||reelArt(c)}</div>`;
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
async function finish(s,title,note,pic,least=5){lock();music();await wait(500);const low=s.v<least*bet,base=Math.max(s.v,least*bet);GAME.dance?.(true);html.classList.add('party');snd.fan();say('The court has spoken');await count($('info'),0,base,1500,'Bonus ');for(let i=0;i<3;i++){burst(W*(.2+Math.random()*.6),H*(.2+Math.random()*.3),30,GAME.confetti||['#ffc72e','#ff5a4e','#fff','#59c9b9'],10);pluck(12+i*4);await wait(280)}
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
const TUNE={ms:172,up:-8,hat:1,n:[0,-1,3,-1,5,6,-1,7,-1,-1,5,-1,3,-1,-1,-1,0,-1,3,-1,5,6,-1,10,-1,7,-1,6,5,-1,3,-1],b:[0,-1,3,-1,5,-1,6,-1,7,-1,6,-1,5,-1,3,-1,0,-1,3,-1,5,-1,3,-1,-2,-1,-1,-1,-5,-1,-2,-1]};
const rnd=r=>R()<.07?{s:'G'}:R()<.03&&r?{s:'W'}:plain();
const bang=(n=1)=>{for(let i=0;i<n;i++){thud(i*.24,.42);noise(i*.24,.06,1400,.3)}},whinny=()=>{for(let i=0;i<16;i++)tone(980-i*30+(i%2?90:-60),i*.042,.07,'triangle',.075)},squash=()=>{noise(0,.12,900,.3,300);tone(190,0,.12,'sine',.2,90)};
const MOODBG=['#ff8d80','#ffbd8a','#ffe9a6','#c5eba0','#7fdc9a'];
const GAME={top:['All 12 jurors',LADDER.reduce((a,b)=>a+b)],big:['Big win!','Case closed!','Huge win!','Landmark ruling!','Supreme win!'],confetti:['#ffd23c','#d6293e','#3f9a94','#fff'],
 bonus:()=>({gavels:3+grade()}),
 key:()=>!!document.querySelector('#panel.pick'),
 dance:on=>$('syd').classList.toggle('dance',on),
 init(){$('back').innerHTML=ROOM;$('scene').innerHTML=`<div class="court"><div class="pn" id="mid1">${JUDGE}</div><div class="fur" id="bench">${bench()}</div><div class="pn" id="eev">${EEVEE}</div><div class="pn" id="sam">${SAM()}</div><div class="pn" id="syd"><div class="wag">${SYD()}</div></div><div class="fur">${svg(wood(8,152,104,70)+SCALES(60,184,.9)+wood(268,152,146,70)+SCALES(341,184,.9),'0 0 420 220')}</div><div id="bub" role="status"></div></div>`;
  setGrid(5,3);show([0,1,2,3,4].map(()=>[0,1,2].map(plain)));$('panel').className='';
  $('syd').onclick=()=>{if(busy)return;tone(420,0,.09,'square',.05,240);tone(380,.14,.1,'square',.05,220);nod($('syd'),1.1)};$('sam').onclick=()=>{if(busy)return;whinny();nod($('sam'),1.08)};$('eev').onclick=()=>{if(busy)return;tone(700,0,.32,'triangle',.08,430);nod($('eev'),1.08)}},
 help:()=>`<h2>How to play</h2><p class="l">Sydney is on trial for eating the couch. Match 3 or more pieces of evidence from the left on any of 25 lines. Sydney is WILD on reels 2 to 5.</p>${who(SAM(1),'Objection!','When a spin loses, Sydney’s lawyer Sam may object. If the judge says “sustained”, one symbol is thrown out and a better one takes its place. Sam sometimes keeps going.','#ffe9a6')}${who(ART.G,'Gavels','One per reel at most. Three or more start the trial.','#ffe0c2')}
 <h2 style="font-size:21px">The trial</h2><p class="l">Twelve jurors each have a mood. You call three of six witnesses, and every one of them changes some moods. Then the jury votes one at a time. The happier a juror is, the likelier they say “not guilty”.</p><div class="mds">${MOODS.map((m,i)=>`<div style="--m:${MOODBG[i]}">${JUROR(1,i)}<span>${m}</span></div>`).join('')}</div>
 <p class="l">Every “not guilty” pays, and each pays more than the last. If only one juror holds out, Sam gives a closing speech and that juror votes again. All 12 pay ${cash(LADDER.reduce((s,_,k)=>s+prize(k),0))} in total.</p><div class="sz">${LADDER.map((_,k)=>`<span>${k+1}${k?'':' not guilty'}</span><b>${cash(prize(k))}</b>`).join('')}</div>
 <h2 style="font-size:21px">Pays per line, × bet</h2>${ptab(PAY,K/LINES.length)}<p>Every trial pays at least ${minBonus()} × bet.</p><p><b>Start the trial with 4 gavels and it all pays ×2. With 5, ×5.</b></p>${fine}`};
function bench(w){return svg(wood(126,104,130,118,'#b5652e')+(w?`<path d="M142 142h98v24H142Z" fill="#ffd23c" ${o}/><text x="191" y="160.500" text-anchor="middle" font-size="16" fill="${INK}" class="tx" style="stroke-width:0">WITNESS</text>`:SCALES(191,152,1.5)),'0 0 420 220')}
// a speech bubble under whoever is talking: 'l' Eevee, 'm' the middle, 'r' Sam and Sydney
function talk(where,t,loud){const b=$('bub');if(!t){b.className='';b.textContent='';return}b.className='on '+where+(loud?' loud':'');b.textContent=t;calmAnim(b,[{transform:'scale(.7)',opacity:0},{transform:'scale(1.05)',opacity:1,offset:.7},{transform:'none'}],{duration:220})}
const REASONS=['That sock has nothing to do with this!','My client was asleep the whole time!','The couch started it!','That evidence smells delicious. Unfair!','Anyone could have made that paw print!','That is hearsay, and I am a horse!','She was only checking the cushions!','Leading the witness! On a leash!'],MORE=['And another thing!','I’m not finished!','While I’m standing!'];
async function objects(d){let i=0;lock();await wait(i?0:320);
 for(const x of d.objections){$('sam').innerHTML=SAM(1);undim();document.querySelectorAll('.lines').forEach(e=>e.remove());const b=mid($('cab')),c=document.createElement('div');c.className='cut';c.style.cssText=`left:${b[0]-b[2]/2}px;top:${b[1]-b[3]/2}px;width:${b[2]}px;height:${b[3]}px`;c.innerHTML=`<i></i><div class="cs">${SAM(1)}</div><b>${i?MORE[(i-1)%3]:'Objection!'}</b>`;document.body.append(c);
  whinny();boom(0,.25);shake(7,350);calmAnim(c.querySelector('i'),[{transform:'scaleY(0)'},{transform:'none'}],{duration:150});calmAnim(c.querySelector('.cs'),[{transform:'translateX(70%)'},{transform:'translateX(-4%)',offset:.7},{transform:'none'}],{duration:300,easing:'ease-out'});slam(c.querySelector('b'),320);await wait(1050);await calmAnim(c,[{opacity:1},{opacity:0}],{duration:140});c.remove();
  talk('r',any(REASONS),1);say('The judge is thinking...');snd.tense(.8);calmAnim($('mid1'),[{transform:'none'},{transform:'rotate(-5deg)'},{transform:'rotate(5deg)'},{transform:'none'}],{duration:900});await wait(1250);bang(2);nod($('mid1'),1.12);shake(4,200);
  if(!x.ok){talk('m','Overruled!',1);say('Overruled!');snd.down();$('sam').innerHTML=SAM();await wait(1150);talk();break}
  talk('m','Sustained!',1);say('Sustained! Throw it out');snd.up(4);await wait(420);
  const e=cell(x.r,x.y),[X,Y,w]=mid(e),s=document.createElement('div');s.className='stamp';s.textContent='Thrown out';e.append(s);await slam(s,260);thud(0,.3);await wait(420);const old=e.firstElementChild.outerHTML;e.innerHTML='';whoosh(0,.25);toss(`<div style="--c:${w}px;--ch:${w}px" class="cell">${old}</div>`,[X,Y],[W+90,Y-160],520,540);await wait(260);
  G=x.g;e.innerHTML=reelArt({s:x.s});e.classList.add('fresh');if(x.s=='G'){say('Sam found the last gavel!');snd.land(6);puff(X,Y,18,5)}await calmAnim(e.firstElementChild,[{transform:`translateY(-${Y}px)`},{transform:'translateY(6%) scale(1.15,.85)',offset:.75},{transform:'none'}],{duration:380,easing:'ease-in'});squash();burst(X,Y,16,['#ffd23c','#fff','#ffe9a6'],6);
  if(x.s!='G'){const v=round(sum(lineWins(x.g,LINES,PAY).map(w=>w.v))*K*bet);drawWins(lineWins(x.g,LINES,PAY));info('Win '+money(v));snd.win(2+i)}await wait(i<d.objections.length-1?900:350);e.classList.remove('fresh');talk();$('sam').innerHTML=SAM();i++}
 unlock()}
async function play(F){const d=deal(F||{});talk();await spinReels(d.g,{rnd,scat:'G',tease:'One more gavel starts the trial...'});let win=0;
 if(d.objections.length)await objects(d);
 G=d.after;const v=round(sum(d.won.map(w=>w.v))*K*bet),go=d.gavels>2;if(go)lock();
 if(v){drawWins(d.won);win+=await award(v,d.objections.length?'Objection pays off!':d.won.length>1?d.won.length+' lines':'Winner!');if(go)await wait(700)}
 if(go)win+=await trial(d.gavels);else if(!v)say(d.gavels==2?'Two gavels. So close':d.objections.length?'Nice try, Sam':'Ready when you are');return win}

/* ---------- the trial ---------- */
const JOB={frog:['Erick the frog','Cheers up 6 jurors by one'],cat:['Helen the cat','Cheers up the 3 angriest by two'],couch:['The couch','6 jurors: up two, or down one'],vacuum:['The vacuum','All up one, or all down one'],squirrel:['The squirrel','Cheers up 2 to 9 jurors by one'],sydney:['Sydney','Wins over 3 jurors, or burps']};
const LINES2={frog:['Erick','I sit very still all day. She never went near that couch, man.','I saw a fly. I saw a pond. I did not see a crime.'],
 cat:['Helen','I was in the window all night. I see everything. She did nothing.','Look at me when I lie. I mean, when I testify.'],
 couch:['The couch','It’s fine. I had too much stuffing anyway.','It was a cry for help! She was hugging me!','She ATE my ARM!'],
 vacuum:['The vacuum','I ate that stuffing. It was me. It’s always me.','I’ve never liked that dog. Never.'],
 squirrel:['The squirrel','She was outside! Chasing me! For six hours!','Outside! She was outside! Great form, too!','Wait, which dog? There’s a dog?!'],
 sydney:['Sydney','(puppy eyes)','(tilts her head)','(burps up a feather)']};
const JABS=['No further questions.','Let the record show: fluff on her chin.','The people rest. On a chewed couch.','Hiss. I mean, objection.'];
const tile=(i,m)=>`<div class="jr" data-j="${i}" style="--m:${MOODBG[m]}" aria-label="Juror ${i+1}: ${MOODS[m]}"><div class="fc">${JUROR(i,m)}</div><span class="pp">${[1,2,3,4].map(k=>`<i class="${k<=m?'on':''}"></i>`).join('')}</span></div>`;
const jr=i=>$('reels').querySelector(`[data-j="${i}"]`);
function ladder(n){$('panel').className='lad';$('panel').innerHTML=`<p>${n?`${n} not guilty`:'Every “not guilty” pays more'}</p><ol>${LADDER.map((_,k)=>`<li class="${k<n?'on':''} ${k==n?'nx':''}"><small>${k==11?'All 12':k+1}</small><b>${cash(prize(k))}</b></li>`).join('')}</ol>`}
const choose=t=>new Promise(r=>{const n=t.called.length;say(['Call your first witness','Call your second witness','Call your last witness'][n]);$('panel').className='pick';$('panel').innerHTML=Object.keys(JOB).map(w=>`<button data-w="${w}" ${t.called.includes(w)?'disabled':''}>${WIT[w]}<b>${JOB[w][0]}</b><span>${JOB[w][1]}</span></button>`).join('');calmAnim($('panel'),[{transform:'translateY(30px)',opacity:0},{transform:'none',opacity:1}],{duration:260});const t0=performance.now();
 $('panel').querySelectorAll('button').forEach(b=>b.onclick=()=>{if(performance.now()-t0<350||b.disabled)return;pop(3);r(b.dataset.w)})});
async function setMood(i,m,up){const e=jr(i);e.style.setProperty('--m',MOODBG[m]);e.setAttribute('aria-label',`Juror ${i+1}: ${MOODS[m]}`);e.querySelector('.fc').innerHTML=JUROR(i,m);e.querySelectorAll('.pp i').forEach((p,k)=>p.classList.toggle('on',k<m));const[x,y]=mid(e);floatText(up?'▲':'▼',x,y-14,up);if(up){tone(st(7+m*3),0,.16,'triangle',.13);burst(x,y,7,['#7fdc9a','#fff'],4)}else tone(200,0,.16,'sine',.18,120);await anim(e,[{transform:'none'},{transform:up?'translateY(-9%) scale(1.12)':'translateX(-6%) rotate(-5deg)'},{transform:'none'}],{duration:260})}
async function hear(t,w){ladder(0);const s=testify(t,w),L=LINES2[w];$('mid1').innerHTML=WIT[w];pop(5);await calmAnim($('mid1'),[{transform:'translateY(60%)'},{transform:'translateY(-6%)',offset:.7},{transform:'none'}],{duration:380});say(JOB[w][0]+' takes the stand');await wait(420);
 const line=s.mood?any(L.slice(1,w=='vacuum'?2:w=='frog'||w=='cat'?3:-1)):L.at(-1);talk('m',line,0);if(!s.mood&&w=='sydney'){tone(150,0,.5,'sawtooth',.09,70);burst(...mid($('mid1')).slice(0,2),14,['#fffdf6'],5,{k:3})}for(let i=0;i<9;i++)tone(({frog:150,cat:520,couch:120,vacuum:95,squirrel:760,sydney:330})[w]*(1+Math.random()*.35),i*.085,.07,'triangle',.07);nod($('mid1'),1.06,420);unlock();await pause(1900);
 const by=s.by.filter(b=>b.to!=b.from).sort((a,b)=>a.i-b.i);if(!by.length)say('Nobody budged');for(const b of by){await setMood(b.i,b.to,b.to>b.from);await pause(60)}
 if(by.some(b=>b.to<b.from)&&by.filter(b=>b.to<b.from).length>=by.length/2){talk('l',any(JABS),0);tone(640,0,.3,'triangle',.08,400);nod($('eev'),1.1);await pause(1500)}else{talk('r','Nailed it.',0);nod($('sam'),1.06);await pause(700)}
 settle();lock();talk()}
async function voteOne(i,free,ms){const e=jr(i);e.classList.add('up');$('reels').classList.add('vt');say('How do you find the defendant?');for(let k=0;k<ms/170;k++)tone(st(-12+(k%2)),k*.17,.09,'sine',.1);await wait(ms);e.classList.add(free?'free':'guilty');const s=document.createElement('b');s.className='vs';s.textContent=free?'Not guilty':'Guilty';e.append(s);e.querySelector('.fc').innerHTML=JUROR(i,free?4:0);slam(s,240);const[x,y]=mid(e);if(free){burst(x,y,20,['#7fdc9a','#ffd23c','#fff'],7);say('Not guilty!')}else{shake(4,220);thud(0,.35);tone(170,0,.4,'sine',.16,90);say('Guilty!')}await wait(free?260:480);e.classList.remove('up');$('reels').classList.remove('vt')}
async function trial(n){lock();const s={v:0},t=newTrial();document.querySelectorAll('.cell.sG').forEach(e=>e.classList.add('live'));say(`${n} gavels! Order in the court!`);bang(3);shake(8,700);await wait(1300);
 await moreX(n,'gavels',{money,tone,coins});await popup(`<div class="pick">${SYD(1)}${SAM()}</div><h2>All rise!</h2><p>Sydney says she’s innocent. Call three witnesses to win over the jury.</p><p><b>Every “not guilty” pays,</b> and each one pays more than the last.</p>`,'Start the trial');
 html.classList.add('bonus');music(1);$('bench').innerHTML=bench(1);$('mid1').innerHTML='';info('Bonus '+money(0));$('reels').className='box';$('reels').innerHTML=t.jury.map((m,i)=>tile(i,m)).join('');[...$('reels').children].forEach((e,i)=>{pop(i%5,i*.05);calmAnim(e,[{transform:'translateY(40%)',opacity:0},{transform:'none',opacity:1}],{duration:260,delay:i*50,fill:'backwards'})});
 for(let i=0;i<3;i++)await hear(t,await choose(t));
 $('mid1').innerHTML=JUDGE;$('bench').innerHTML=bench();ladder(0);talk('m','The jury will now vote.',0);bang(2);nod($('mid1'));music();await wait(1500);talk();
 let v=vote(t);
 let free=0;const paid=()=>{const p=round(prize(free)*bet);free++;ladder(free);const li=$('panel').querySelectorAll('li')[free-1];nod(li,1.25,320);snd.win(Math.min(5,free>>1));floatText(short(p),...mid(li).slice(0,2),free>7);addTo(s,p,200);if(free>9){coins(24+free*4);snd.fan()}};
 for(const[k,b]of v.votes.entries()){await voteOne(b.i,b.free,Math.min(1700,420+free*110));if(b.free)paid();await wait(free>8?620:300)}
 if(v.again){const e=jr(v.again.i);await wait(400);say('Only one holdout!');$('sam').innerHTML=SAM(1);whinny();talk('r','One moment! Look at that face. Could THAT face eat a couch?',1);snd.tense(1.6);nod($('syd'),1.12,600);await wait(2600);talk();$('sam').innerHTML=SAM();say('The last juror votes again...');e.querySelector('.vs').remove();e.classList.remove('guilty');e.querySelector('.fc').innerHTML=JUROR(v.again.i,2);await voteOne(v.again.i,v.again.free,2400);if(v.again.free)paid();await wait(700)}
 const all=free==12;bang(2);talk('m',all?'Not guilty! Sydney is free to go!':free>8?'Hung jury! Case dismissed.':free>5?'Mistrial! Somebody buy a new couch.':'Guilty! No treats until Tuesday.',1);if(all){coins(140);snd.fan();shake(10,700);$('syd').classList.add('dance')}await wait(1700);
 const won=await finish(s,all?'Acquitted!':free>8?'Hung jury!':free>5?'Mistrial!':'Guilty of couch eating',`${free} of 12 jurors said not guilty.`,all||free>5?SYD():SYD(1),minBonus());talk();html.classList.remove('bonus');$('panel').className='';$('panel').innerHTML='';show([0,1,2,3,4].map(()=>[0,1,2].map(plain)));return won}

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
GAME.init?.();syncBet();ui();paint();
}
