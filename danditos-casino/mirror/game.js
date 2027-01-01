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
// the mirror runs beside the reels, so several waits can be open at once. Skip ends them all
const waits=new Set(),flush=()=>{skip=true;[...waits].forEach(f=>f());live.forEach(a=>a.finish())};
const pause=ms=>new Promise(r=>{if(skip)return r();const f=()=>{clearTimeout(t);waits.delete(f);r()},t=setTimeout(f,ms);waits.add(f);hurry=flush});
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
// Safari draws an inline SVG, or outlined text, again on every frame of a turning reel, which stutters. So each symbol is painted once into a picture, and the reels show the pictures
const LET={A:'#ff6b4a',K:'#5bb4ff',Q:'#ff8fc0',J:'#7ed957',X:'#c79bff'};let painted=false;
const paint=async()=>{try{await document.fonts.load('40px DISP');const css=await Promise.all([...Object.keys(ART),...Object.keys(LET)].map(async s=>{const c=document.createElement('canvas'),x=c.getContext('2d'),k=264/72;c.width=c.height=264;
 const word=(t,y,size,line,col)=>{x.setTransform(k,0,0,k,6*k,6*k);x.font=size+'px DISP';x.textAlign='center';x.lineJoin='round';const m=x.measureText(t);y??=30+(m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2;x.strokeStyle=INK;x.lineWidth=line;x.strokeText(t,30,y);x.fillStyle=col;x.fillText(t,30,y)};
 if(ART[s]){const i=new Image(),t=document.createElement('div');t.innerHTML=ART[s];const v=t.firstChild;v.querySelector('text')?.remove();v.setAttribute('viewBox','-6 -6 72 72');v.setAttribute('width',264);v.setAttribute('height',264);i.src='data:image/svg+xml,'+encodeURIComponent(new XMLSerializer().serializeToString(v));await i.decode();x.drawImage(i,0,0,264,264);if(s=='W')word('WILD',34,19,5,'#fff')}else word(s=='X'?'10':s,null,42.8,5.7,LET[s]);
 return`.y${s}{background-image:url(${c.toDataURL()})}`}));const e=document.createElement('style');e.textContent=css.join('');document.head.append(e);painted=true;if(!busy){show(G);fill(G,'mr')}}catch{}}; // if that fails, the SVGs stay
const symArt=c=>painted?`<i class="sy y${c.s}"></i>`:ART[c.s]||`<b class="let l${c.s}">${c.s=='X'?10:c.s}</b>`;
let COLS=5,ROWS=3,G=[];
const cellHTML=c=>`<div class="cell ${LET[c.s]?'':'s'+c.s} ${c.k||''}">${c.h||symArt(c)}</div>`;
function setGrid(cols,rows){COLS=cols;ROWS=rows;const s=html.style;s.setProperty('--cols',cols);s.setProperty('--rows',rows)}
const reels=(h='reels')=>$(h).querySelectorAll('.reel'),strip=(r,h)=>reels(h)[r].firstElementChild,cell=(r,y,h)=>strip(r,h).children[y];
const fill=(g,h)=>$(h).innerHTML=g.map(col=>`<div class="reel"><div class="strip">${col.map(cellHTML).join('')}</div></div>`).join('');
function show(g=G){G=g;$('reels').className='';fill(g,'reels')}
// a reel loops until it is told to land, so each stop can react to what came before it
const LOOP=9;
function roll(r,rnd,h){const f=Array.from({length:LOOP},()=>rnd(r));strip(r,h).innerHTML=[...f,...f.slice(0,ROWS+1)].map(cellHTML).join('');return strip(r,h).animate([{transform:`translateY(calc(var(--ch)*-${LOOP}))`},{transform:'none'}],{duration:620,iterations:Infinity})}
function land(r,col,a,ms,h){const s=strip(r,h),at=LOOP*(1-(a.effect.getComputedTiming().progress||0)),k=Math.min(LOOP-1,Math.floor(at)),seen=[...s.children].slice(k,k+ROWS+1).map(e=>e.outerHTML);a.cancel(); // carry on from exactly what is showing
 s.innerHTML=col.map(cellHTML).join('')+seen.join('');
 return anim(s,[{transform:`translateY(calc(var(--ch)*-${ROWS+at-k}))`,easing:ms>500?'cubic-bezier(.25,.55,.5,1)':'cubic-bezier(.4,.5,.7,1)'},{transform:'translateY(calc(var(--ch)*.12))',offset:1-130/Math.max(ms,200)},{transform:'none'}],{duration:calm?1:ms}).then(()=>{while(s.children.length>ROWS)s.lastChild.remove()})}
/* o.rnd: what rolls by. o.scat: which symbol triggers, o.need: how many (one per reel). o.held: reels that stay. o.tease(n): the line shown while waiting for the last one */
async function spinReels(g,o={}){document.querySelectorAll('.lines').forEach(e=>e.remove());if(reels().length!=g.length)show(g);const held=o.held||[];$('reels').classList.remove('dim');G=g;const rolls=g.map((_,r)=>held.includes(r)?null:roll(r,o.rnd));let n=0,first=true;const lit=[],need=o.need||3;
 for(let r=0;r<g.length;r++){const have=()=>{g[r].forEach((c,y)=>{if(o.scat&&c.s==o.scat){const e=cell(r,y),[x,yy]=mid(e);lit.push(e);o.hit?o.hit(n++):snd.land(n++*2);puff(x,yy,10,3);nod(e.firstElementChild,1.4,380)}else o.on?.(c,r,y,cell(r,y))})};if(held.includes(r)){have();continue}
  o.at?.(r);const left=g.length-r,slow=o.scat&&n>=need-1&&n<need&&(o.on3?o.on3.includes(r):true)||0,ex=!slow&&o.slow?.(r);if(ex){lock();rolls[r].playbackRate=.35;reels()[r].classList.add('tease');say(ex);snd.tense(1);await wait(850)}
  if(slow){lock();rolls[r].playbackRate=.35;reels()[r].classList.add('tease');lit.forEach(e=>e.classList.add('live'));$('reels').classList.add('dim');say(o.tease||'One more...');snd.tense(1.3);await wait(left==1?1500:1000)}else if(!ex)await pause(first?380:o.gap||40);first=false;
  await land(r,g[r],rolls[r],slow||ex?650:270);reels()[r].classList.remove('tease');snd.stop(r);have();if(slow){$('reels').classList.remove('dim');lit.forEach(e=>e.classList.remove('live'))}if(r<g.length-1&&!slow&&!skippable&&!o.hard)unlock()}}
function drawWins(won,h='reels'){$(h).classList.add('dim');for(const w of won)for(const[r,y]of w.cells)cell(r,y,h)?.classList.add('win');winLines($(h),won.map(w=>w.cells),COLS,ROWS)}
const undim=()=>{for(const h of['reels','mr'])$(h).classList.remove('dim');document.querySelectorAll('.lines').forEach(e=>e.remove());document.querySelectorAll('.cell.win').forEach(e=>e.classList.remove('win'))};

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

const TUNE={ms:190,up:-5,n:[0,-1,7,-1,3,-1,8,-1,7,-1,3,-1,2,-1,5,-1,0,-1,7,-1,12,-1,11,-1,8,-1,7,-1,5,3,2,-1].reverse(),b:[0,-1,-1,-1,0,-1,-1,-1,-4,-1,-1,-1,-5,-1,-1,-1,0,-1,-1,-1,-4,-1,-1,-1,-7,-1,-1,-1,-5,-1,-1,-1].reverse()};
Object.assign(snd,{glass:(n=0)=>{[0,7,12].forEach((k,i)=>{tone(1050*2**((k+n)/12),i*.05,.7,'sine',.07);tone(1062*2**((k+n)/12),i*.05,.7,'sine',.04)})},wrong:()=>{tone(392,0,.7,'sine',.12,330);tone(415,.02,.8,'sine',.1,311);noise(0,.8,900,.09,2600)},hand:()=>{thud(0,.35);tone(196,0,.9,'sine',.16,185);noise(.02,.3,2400,.08,700)},through:()=>{noise(0,1,300,.25,4200);[12,9,7,3,0].forEach((k,i)=>tone(700*2**(k/12),i*.1,.5,'sine',.09))}});

/* ---------- the mirror ---------- */
const MOODS=['It copies you','It hesitates','It slips','It improvises','It stopped pretending','It is wide awake'];
let MEMS={};const seat=()=>den+'|'+cred,rnd=r=>R()<.07?{s:'H'}:R()<.03&&r?{s:'W'}:plain(),side1=()=>R()<.03?{s:'W'}:plain();
let shownLv=-1;
function rail(lv,loud){$('mir').style.setProperty('--lv',lv);$('rail').innerHTML=`<span class="ey" role="img" aria-label="Mirror ${lv+1} of 6">${[0,1,2,3,4,5].map(i=>EYE(i<=lv)).join('')}</span><span>${MOODS[lv]}</span>`;if(loud){snd.wrong();nod($('rail'),1.12,420)}shownLv=lv}
const look=on=>$('mir').classList.toggle('look',on);
const hero=(m='calm')=>{const h=$('hero');if(h)h.firstElementChild.innerHTML=HARE('you',m)};
const ripple=(x,y,n=3)=>{if(calm)return;for(let i=0;i<n;i++){const e=document.createElement('div');e.className='rip';e.style.left=x+'px';e.style.top=y+'px';document.body.append(e);e.animate([{transform:'scale(.2,.12)',opacity:.9},{transform:'scale(3.6,2.1)',opacity:0}],{duration:800,delay:i*150,fill:'both'}).finished.then(()=>e.remove(),()=>{})}};
const room=()=>$('scene').innerHTML=`<div id="hero"><div class="sway">${HARE()}</div></div>`;
const GAME={top:['Five masks on a line',PAY.M[3]*K/LINES.length],big:['Big win!','Huge win!','Seeing double!','Unreal!','Shattered it!'],confetti:['#8ff5e6','#ffd76a','#e2304a','#fff'],
 bonus:()=>({hands:3+grade()}),
 dance:on=>{const f=document.querySelector('.duel .f');if(on)GAME.dt=setInterval(()=>calmAnim(f,[{transform:'none'},{transform:`rotate(${Math.random()<.5?-9:9}deg) translateY(-9%)`},{transform:'none'}],{duration:420}),440);else clearInterval(GAME.dt)},
 sync(){const lv=levelOf(MEMS[seat()]||0);if(lv!=shownLv)rail(lv)},
 init(){$('back').innerHTML=ROOM;$('lurk').innerHTML=LURK;setGrid(5,3);const g=[0,1,2,3,4].map(()=>[0,1,2].map(plain));show(g);fill(g,'mr');room();$('scene').onclick=()=>{if(busy)return;hero('grin');boing(0,1.2);nod($('hero'));setTimeout(()=>hero(),520)}},
 help:()=>`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 25 lines. The hand mirror is WILD on reels 2 to 5.</p>${who(HARE('it'),'The mirror','It shows the same board, half a second late. When it gets a spot wrong, that spot counts as <b>both</b> symbols.','#17616b')}${who(EYE(1),'It drifts','The longer you play, the more often it is wrong, and the more spots it gets wrong. It starts over after each bonus. It keeps a separate count for every coin and bet.','#17616b')}${who(ART.H,'Hands on the glass','One per reel at most. Three or more start the bonus, and the mirror can add one that your reels don’t have.')}
 <h2 style="font-size:21px">Through the mirror</h2><p class="l">You climb in and your reflection climbs out. You each get ${ROUNDS} spins.</p><p class="l"><b>Your side is backwards.</b> Lines read from right to left, and the cheapest symbol pays the most.</p><p class="l">Your reflection plays the ordinary way, for bigger prizes. A hand on your board takes what it just won.</p><p class="l"><b>Finish ahead, or level, and you take everything it won too.</b> Finish behind and you keep your own.</p>
 <h2 style="font-size:21px">Pays per line, × bet</h2>${ptab(PAY,K/LINES.length)}<h2 style="font-size:21px">In the mirror, × bet</h2>${ptab(Object.fromEntries([...BACK].reverse()),KB*(wild()?RICH:1)/LINES.length)}<p>Every bonus pays at least ${minBonus()} × bet.</p><p><b>Start the bonus with 4 hands and it all pays ×2. With 5, ×5.</b></p>${fine}`};

/* one spin of both boards. The mirror follows each reel about half a second behind. With two hands up it waits, then lands reel by reel */
async function spinBoth(d){const seen=d.g.map((c,r)=>c.map((x,y)=>d.m?.[r][y]?{s:d.m[r][y]}:x)),hold=d.own>1&&d.own<5;$('mr').classList.remove('dim');
 const rolls=pause(300).then(()=>d.g.map((_,r)=>roll(r,rnd,'mr'))),jobs=[];
 const come=async(r,wait0,ms=270)=>{const a=(await rolls)[r];if(wait0)await pause(wait0);await land(r,seen[r],a,ms,'mr');tone(1500+r*90,0,.12,'sine',.035);if(d.m)d.m[r].forEach((s,y)=>{if(s){cell(r,y,'mr').classList.add('lie');tone(311-r*8,0,.4,'sine',.07,290)}})};
 await spinReels(d.g,{rnd,scat:'H',hit:n=>{snd.hand();snd.glass(n*2)},tease:'One more hand...',at:r=>{if(!hold)jobs.push(come(r,680))}});
 if(!hold)return Promise.all(jobs);
 const own=r=>d.g[r].some(c=>c.s=='H'),open=[0,1,2,3,4].filter(r=>!own(r)),last=d.ghost?d.ghost[0]:-1;
 await Promise.all([0,1,2,3,4].filter(own).map(r=>come(r)));
 lock();look(true);say(d.own>2?'Is there another hand in the mirror?':'Now look in the mirror...');snd.tense(1);
 for(const r of open){const a=(await rolls)[r];a.playbackRate=.45;reels('mr')[r].classList.add('tease');await wait(d.own>2?420:620);await come(r,0,420);reels('mr')[r].classList.remove('tease');if(r==last){snd.hand();shake(6,350);const[x,y]=mid(cell(r,d.ghost[1],'mr'));ripple(x,y);say('A hand that isn’t yours!');await wait(700)}}
 look(false);if(!d.ghost&&d.own<3){say('Nothing there');await wait(250)}unlock()}
// what the mirror got wrong comes up through the glass and joins the reels
async function cross(d){lock();look(true);snd.wrong();const at=[];d.m.forEach((c,r)=>c.forEach((s,y)=>s&&at.push([r,y,s])));const hand=d.ghost&&at.length==1;
 if(!hand)say(d.reel>=0?'A whole reel is lying!':at.length>1?`That’s not right. ${at.length} spots are wrong`:'That’s not right...');for(const[r,y]of at)nod(cell(r,y,'mr').firstElementChild,1.25,420);await wait(560);
 await Promise.all(at.map(async([r,y,s],i)=>{await wait(i*70);const from=cell(r,y,'mr'),to=cell(r,y),[x,q,w,h]=mid(from),[X,Y]=mid(to),e=document.createElement('div');e.className='rise';e.style.cssText=`left:${x-w/2}px;top:${q-h/2}px;width:${w}px;height:${h}px`;e.innerHTML=symArt({s});document.body.append(e);
  await calmAnim(e,[{transform:'scaleY(-1)'},{transform:`translate(${(X-x)*.5}px,${(Y-q)*.5}px) scale(1.25,.15)`,offset:.5},{transform:`translate(${X-x}px,${Y-q}px) scale(.8)`}],{duration:430,easing:'ease-in-out'});e.remove();
  to.classList.add('dbl');to.innerHTML=`<span class="duo"><i>${symArt(d.g[r][y])}</i><i>${symArt({s})}</i></span>`;if(s=='H')snd.hand();else tone(660+i*60,0,.18,'sine',.08);nod(to.firstElementChild,1.2,260)}));
 look(false);await wait(180);unlock()}
async function play(F){const box=seat();const t=MEMS[box]||0,d=deal(F||{},t);let total=0;
 await spinBoth(d);settle();if(d.m)await cross(d);const go=d.hands>2;if(go)lock();
 const v=round(d.sum*bet);if(d.won.length){hero('grin');drawWins(d.won);total+=await award(v,d.sum>d.was*K+1e-9?'The mirror helped':d.won.length>1?d.won.length+' lines':'Winner!');if(go)await wait(700)}
 MEMS[box]=d.next;const lv=levelOf(d.next);
 if(go){total+=await through(d);rail(0)}else{if(!d.won.length)say(d.hands==2?'Two hands. So close':'Ready when you are');if(lv>d.lv)rail(lv,1)}
 hero();return total}

/* ---------- through the mirror ---------- */
const POSE={};
function pose(k,m){if(POSE[k]==m)return;POSE[k]=m;const e=document.querySelector(`.duel .${k} .f`);if(e)e.innerHTML=HARE(k,m)}
function scores(you,it,left){for(const[k,v]of[['you',you],['it',it]]){const p=document.querySelector(`.duel .${k}`),b=p.querySelector('b'),t=short(v);b.textContent=t;b.style.setProperty('--n',t.length);p.classList.toggle('up',k=='you'?you>=it&&you>0:it>you)}
 document.querySelector('#tug i').style.transform=`scaleX(${you+it?Math.max(.04,Math.min(.96,you/(you+it))):.5})`;say2(`<span>Spin <b>${left}</b> of ${ROUNDS}</span><span>${you==it?'Level':you>it?`You lead by <b>${short(you-it)}</b>`:`It leads by <b>${short(it-you)}</b>`}</span>`)}
// the whole room turns over
async function turnOver(work){snd.through();const m=document.querySelector('main');await calmAnim(m,[{transform:'none'},{transform:'scaleY(0)'}],{duration:330,easing:'ease-in'});work();await calmAnim(m,[{transform:'scaleY(0)'},{transform:'scaleY(1.04)',offset:.75},{transform:'none'}],{duration:430,easing:'ease-out'})}
async function through(d){lock();undim();say(`${d.hands} hands on the glass`);look(true);const S=[];d.g.forEach((c,r)=>c.forEach((x,y)=>{if(x.s=='H'||d.m?.[r][y]=='H')S.push(cell(r,y))}));for(const[i,e]of S.entries()){e.classList.add('live');nod(e.firstElementChild,1.4,420);snd.hand();shake(3+i*2,260);await wait(360)}
 await moreX(d.hands,'hands',{money,tone,coins});
 await popup(`<div class="pick">${HARE('it','grin')}</div><h2>Through the mirror</h2><p>You climb in. Your reflection climbs out. You each get ${ROUNDS} spins.</p><p><b>Your side is backwards:</b> read lines from right to left, and the cheapest symbols pay the most.</p><p>Finish ahead and you take everything it won too.</p>`,'Climb in');
 {hero('wow');const h=$('hero'),[x,y]=mid(h),[X,Y]=mid($('mir'));whoosh(0,.25);await calmAnim(h,[{transform:'none'},{transform:'translateY(-18%) scale(1.1,.95)',offset:.3},{transform:`translate(${X-x}px,${Y-y}px) scale(.35) rotate(180deg)`,opacity:.2}],{duration:620,easing:'ease-in'});h.style.visibility='hidden';ripple(X,Y);snd.glass(5);await wait(420)}
 const s={v:0};let it=0;for(const k in POSE)delete POSE[k];
 await turnOver(()=>{look(false);html.classList.add('bonus','thru');show(side());fill(side(),'mr');$('scene').innerHTML=`<div class="duel"><div class="p you"><div class="f">${HARE('you')}</div><div class="chip">You<b></b></div></div><div class="p it"><div class="f">${HARE('it')}</div><div class="chip">It<b></b></div></div></div>`;$('rail').innerHTML='<span>You</span><div id="tug"><i></i></div><span>It</span>';scores(0,0,1);info('Bonus '+money(0))});
 music(1);await wait(350);
 for(let n=1;n<=ROUNDS;n++){const r=round8(),last=n==ROUNDS,vi=round(r.it*bet),wins=r.mine.map(w=>round(w.v*r.kb*bet)),vy=sum(wins);undim();scores(s.v,it,n);if(last){lock();say('Last spin!');snd.tense(.6);await wait(650);scores(s.v,it,n)}
  skip=false;unlock();G=r.a;const A=r.a.map((_,i)=>roll(i,side1)),B=pause(250).then(()=>r.b.map((_,i)=>roll(i,side1,'mr')));
  // your reels stop from the right, its reels from the left and a moment later
  const its=(async()=>{const b=await B;if(last)return;await pause(780);for(let i=0;i<5;i++){await land(i,r.b[i],b[i],230,'mr');tone(1500+i*90,0,.1,'sine',.03)}})();
  await pause(420);for(let i=4;i>=0;i--){await land(i,r.a[i],A[i],250);snd.stop(4-i);if(r.grab?.[0]==i){snd.hand();cell(...r.grab).classList.add('live')}}
  if(last){settle();lock();if(vy){drawWins(r.mine);addTo(s,vy,500);await wait(900)}scores(s.v,it,n);undim();say('Now its last spin...');const b=await B;for(let i=0;i<5;i++){b[i].playbackRate=.5;reels('mr')[i].classList.add('tease');snd.tense(.4);await wait(330);await land(i,r.b[i],b[i],380,'mr');reels('mr')[i].classList.remove('tease');snd.stop(i)}}
  else{await its;settle();if(vy){drawWins(r.mine);pose('you',vy>bet*5?'grin':'calm');const c=r.mine[0].cells[1],[x,y]=mid(cell(...c));floatText(short(vy),x,y,vy>=bet*10);snd.win(Math.min(5,1+vy/bet/3));addTo(s,vy);scores(s.v,it,n);await beat(850)}}
  if(vi){undim();drawWins(r.its,'mr');const[x,y]=mid(cell(...r.its[0].cells[1],'mr'));
   if(r.grab){lock();say('You grab what it won!');const h=cell(...r.grab);h.classList.add('live');nod(h.firstElementChild,1.5,420);snd.hand();await wait(420);await toss(`<b>${short(vi)}</b>`,[x,y],mid(document.querySelector('.duel .you .chip')),620,0);pose('it','wow');addTo(s,vi,400);snd.up(9);nod(document.querySelector('.duel .you .chip'));scores(s.v,it,n);await wait(500)}
   else{floatText(short(vi),x,y,0);it+=vi;[7,3,0].forEach((k,i)=>tone(330*2**(k/12),i*.08,.25,'sine',.08));if(it>s.v)pose('it','grin');scores(s.v,it,n);await beat(650)}}
  else if(!vy)await beat(320);pose('it','calm')}
 lock();undim();music(0);const own=s.v,ahead=own>=it;await wait(400);
 if(ahead){pose('it','wow');pose('you','grin');say2(`<span style="margin:auto">You finished ${own==it?'level':'ahead'}!</span>`);snd.fan();await wait(900);if(it){say2('<span style="margin:auto">You take everything it won</span>');const f=document.querySelector('.duel .it .chip');await toss(`<b>${short(it)}</b>`,mid(f),mid(document.querySelector('.duel .you .chip')),800,0);coins(50);addTo(s,it,900);scoresEnd(s.v);await wait(1100)}}
 else{pose('it','grin');pose('you','wow');say2('<span style="margin:auto">It finished ahead</span>');snd.down();await wait(1400)}
 const w=await finish(s,ahead?'You beat your reflection':'Your reflection won',ahead?it?`You won ${money(own)} and took the ${money(it)} it had.`:`You won ${money(own)}. It won nothing.`:`You keep your ${money(own)}. It walks off with ${money(it)}.`,HARE(ahead?'you':'it','grin'),minBonus());
 await turnOver(()=>{html.classList.remove('bonus','thru');room();const g=side();show(g);fill(g,'mr')});return w}
const scoresEnd=v=>{const c=document.querySelector('.duel .you b'),t=short(v);c.textContent=t;c.style.setProperty('--n',t.length);document.querySelector('.duel .it b').textContent=short(0);document.querySelector('#tug i').style.transform='none';nod(document.querySelector('.duel .you .chip'),1.2,400)};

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
