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
const st=n=>262*2**(n/12),pluck=(n,t=0,v=.12)=>{tone(st(n),t,.26,'triangle',v);tone(st(n+12),t,.06,'square',v*.14)};
const thud=(t=0,v=.3)=>{tone(130,t,.2,'sine',v,58);noise(t,.04,500,v*.5)},tick=(t=0,v=.18)=>{noise(t,.04,2600,v)};
const boing=(t=0,p=1,v=.2)=>tone(260*p,t,.2,'sine',v,520*p);
const snd={stop:r=>thud(0,.12+r*.01),win:n=>[0,4,7,9,12,16].slice(0,2+Math.min(4,n)).forEach((k,i)=>pluck(k+7,i*.07,.13)),tick:(p=0)=>tone(760+p*500,0,.03,'square',.04),
 fan:()=>{[0,4,7,9,12,16,19].forEach((n,i)=>pluck(n+3,i*.09,.16));[0,.27,.54].forEach(t=>thud(t,.25))},tense:d=>{for(let i=0;i<d*10;i++)i%3?tick(i/10,.07+i*.004):thud(i/10,.1+i*.006)},cash:()=>{for(let i=0;i<18;i++)tone(1700+Math.random()*1500,i*.05,.09,'triangle',.06)},
 land:(n,c)=>{noise(0,.06,1500,.3,600);tone(300+n*45,0,.12,'triangle',.14,420+n*50);if(c)[12,16,19].forEach((k,i)=>pluck(k,.05+i*.06,.13))},burst:()=>{noise(0,.7,260,.6,70,'lowpass');tone(95,0,.55,'sine',.5,36);[0,7,12,16,19].forEach((k,i)=>pluck(k+7,.16+i*.06,.15))},step:n=>{thud(0,.2);tick(.02,.07)},eat:n=>{noise(0,.05,1500,.3,500);tone(520+n*45,.01,.09,'square',.05,900+n*50);pluck(Math.min(26,7+n),.05,.12)},arr:(p=1)=>{if(muted||away||!ac)return;[0,.05,.1,.15,.2,.25,.3].forEach((t,i)=>tone((150+i*8)*p,t,.07,'sawtooth',.075,(120+i*6)*p))},grow:()=>{tone(90,0,.8,'sawtooth',.12,240);[0,4,7,12,16,19,24].forEach((k,i)=>pluck(k+2,.25+i*.07,.16));[0,.2,.4,.6].forEach(t=>thud(t,.35))},swing:()=>{tone(900,0,.7,'sine',.1,260);[0,2,4,7,9,12,14,16].forEach((k,i)=>pluck(k+7,.2+i*.06,.13))},reset:n=>{for(let i=0;i<n;i++)pluck(9+i*3,i*.07,.13)}};
// an original tune. -1 is a rest
const _=-1,TUNE=[0,_,0,3,_,5,7,_,7,_,8,7,5,_,5,_,2,_,5,_,3,_,3,0,_,-2,0,_,_,_,_,_,0,_,0,3,_,5,7,_,7,_,8,10,8,_,7,_,5,_,3,_,2,_,3,0,_,_,0,_,_,_,_,_],BASS=[0,_,7,_,0,_,7,_,-4,_,3,_,-2,_,5,_],JIG=[7,9,11,12,11,12,14,12,11,9,7,9,11,7,4,_,5,7,9,11,9,11,12,11,9,7,5,7,9,5,2,_,7,9,11,12,11,12,14,12,16,14,12,14,16,12,9,_,14,12,11,9,7,9,11,9,7,_,12,_,12,_,_,_],JBASS=[0,_,7,_,0,_,7,_,0,_,7,_,-5,_,2,_,5,_,0,_,5,_,0,_,2,_,-3,_,-5,_,2,_];
function music(k){clearInterval(seq);seq=0;if(!k)return;let i=0;const T=k=='dance'?JIG:TUNE,B=k=='dance'?JBASS:BASS,ms=k=='free'?128:k=='dance'?118:142;seq=setInterval(()=>{if(document.hidden||away)return;const n=T[i%T.length],b=B[i%B.length];if(n!=_)pluck(n+5,0,.07);if(b!=_)tone(st(b-7),0,.2,'triangle',.16);if(i%4==0)thud(0,.16);if(i%4==2)tick(0,.09);if(i%8==7)tick(0,.05);i++},ms)}
/* ---------- particles ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let P=[],W,H,run=false;
const size=()=>{const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)};addEventListener('resize',size);size();
const mid=el=>{const b=el.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2,b.width,b.height]};
function add(p){if(calm||P.length>650)return;P.push({l:1,a:Math.random()*6,g:.3,...p});if(!run){run=true;requestAnimationFrame(loop)}}
const burst=(x,y,n,cols,v=6,o={})=>{for(let i=0;i<n;i++){const a=Math.random()*6.3,s=v*(.3+Math.random());add({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.up??2),d:(o.d??.03)*(.7+Math.random()*.6),s:(o.s??5)*(.6+Math.random()*.8),c:cols[Math.random()*cols.length|0],k:o.k||0,g:o.g??.3})}};
const coins=n=>{for(let i=0;i<n;i++)add({x:Math.random()*W,y:-20-Math.random()*220,vx:Math.random()*2-1,vy:2+Math.random()*3,g:.12,d:.006,s:8+Math.random()*6,c:'#ffd23c',k:1})};
function loop(){cx.clearRect(0,0,W,H);P=P.filter(p=>(p.l-=p.d)>0&&p.y<H+40);
 for(const p of P){p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.a+=.15;cx.globalAlpha=Math.min(1,p.l*(p.k==2?.7:2));cx.fillStyle=p.c;cx.beginPath();
  if(p.k==4){cx.save();cx.translate(p.x,p.y);cx.rotate(p.a);cx.fillRect(-p.s,-p.s*.28,p.s*2,p.s*.56);cx.restore()} // splinters and straw
  else if(p.k==1){cx.ellipse(p.x,p.y,Math.abs(Math.cos(p.a))*p.s+1,p.s,0,0,7);cx.fill();cx.strokeStyle='#a85f00';cx.lineWidth=2;cx.stroke()}
  else if(p.k==3){cx.moveTo(p.x+Math.cos(p.a)*p.s,p.y+Math.sin(p.a)*p.s);cx.lineTo(p.x+Math.cos(p.a+2)*p.s,p.y+Math.sin(p.a+2)*p.s);cx.lineTo(p.x+Math.cos(p.a+4)*p.s,p.y+Math.sin(p.a+4)*p.s);cx.fill()}
  else{cx.arc(p.x,p.y,p.k==2?p.s*(2-p.l):p.s*p.l+.5,0,7);cx.fill()}}
 cx.globalAlpha=1;if(P.length)requestAnimationFrame(loop);else{run=false;cx.clearRect(0,0,W,H)}}
const shake=(a=6,d=400)=>calm||document.querySelector('main').animate([...Array(9)].map((_,i)=>({transform:`translate(${(i%2?1:-1)*a*(1-i/8)}px,${(i%3-1)*a*.6*(1-i/8)}px)`})),{duration:d});

/* ---------- timing ---------- */
const live=new Set(),anim=(el,k,o)=>{const a=el.animate(k,o);live.add(a);const f=a.finished.catch(()=>{}).then(()=>live.delete(a));if(skip)a.finish();return f};
const pause=ms=>new Promise(r=>{if(skip)return r();const t=setTimeout(r,ms);hurry=()=>{skip=true;clearTimeout(t);live.forEach(a=>a.finish());r()}});
// Special moments can't be hurried: drop any skip already pressed and switch the button off
const lock=()=>{skip=false;hurry=()=>{};skippable=false;ui()},unlock=()=>{skip=false;skippable=true;ui()};
async function count(el,from,to,D,pre=''){const t0=performance.now();let mine=null;for(;;){if(mine!=null&&el.textContent!=mine)return; // something newer was written: leave it alone
 const p=skip||!D?1:Math.min(1,(performance.now()-t0)/D);el.textContent=mine=pre+money(from+(to-from)*(1-(1-p)**2));if(p==1)return;await new Promise(r=>requestAnimationFrame(r))}}
const calmAnim=(el,k,o)=>calm?Promise.resolve():el.animate(k,o).finished.catch(()=>{});
const puff=(x,y,n=16,v=3)=>burst(x,y,n,['#fff6e0','#e6cf97','#fff'],v,{k:2,s:10,g:-.1,d:.03,up:1.5});

/* ---------- jackpots and the three piles of treasure ---------- */
const JN=['GRAND','MAJOR','MAX','MINOR','MINI'],jpEl=k=>$('jps').children[JN.indexOf(k)];
function drawJps(){$('jps').innerHTML=JN.map(k=>`<div class="jp j${k}"><b>${cap(k)}</b><span>${short(JP[k]*bet)}</span></div>`).join('');JN.forEach(k=>{const s=jpEl(k).querySelector('span');s.style.setProperty('--n',s.textContent.length)})}
const NAME={P:'Mo’ Rows',G:'Mo’ Spins',B:'Mo’ Symbols'},WHO={P:'Purple chest',G:'Green chest',B:'Blue chest'},HEX={P:'#c58bff',G:'#7ef09a',B:'#7cc6ff'},full={P:0,G:0,B:0};
$('pots').innerHTML=COLORS.map(c=>`<div class="pot p${c}">${pile(c)}<b>${NAME[c]}</b></div>`).join('');$('street').innerHTML=map();
const pot=c=>$('pots').children[COLORS.indexOf(c)],plump=c=>pot(c).style.setProperty('--g',(1+Math.min(8,full[c])*.03).toFixed(3)),bare=c=>chest(c);
async function jpHit(k){const e=jpEl(k),[x,y]=mid(e),n=JN.length-JN.indexOf(k);e.classList.add('hit');snd.fan();burst(x,y,30+n*20,['#ffcf3d','#fff','#ff6b4a'],7+n);if(n>1){coins(n*22);shake(4+n*2,600)}await wait(500+n*350);e.classList.remove('hit')}

/* ---------- reels ---------- */
let feat=null,G=[0,1,2,3,4].map(()=>[0,1,2].map(plain));
const reels=[...document.querySelectorAll('.reel')],strip=r=>reels[r].firstElementChild,cell=(r,y)=>strip(r).children[y];
const symArt=c=>ART[c.s]||`<b class="let l${c.s}">${c.s=='X'?10:c.s}</b>`;
const cellHTML=c=>`<div class="cell ${c.s} ${c.c?'c'+c.c:''}${c.rb?' rb':''}">${c.s=='C'?chest(c.c):c.s=='F1'?chest('F'):c.s=='M'?captain(c.rb):symArt(c)}</div>`,show=()=>G.forEach((col,r)=>strip(r).innerHTML=col.map(cellHTML).join(''));
const rnd=()=>{const x=Math.random();return x<.05?{s:'C',c:any(COLORS)}:x<.075?{s:'F1'}:plain()};
// a reel loops until it is told to land, so each stop can react to what came before it
const LOOP=10;
function roll(r){const f=Array.from({length:LOOP},rnd);strip(r).innerHTML=[...f,...f.slice(0,4)].map(cellHTML).join('');return strip(r).animate([{transform:`translateY(calc(var(--ch)*-${LOOP}))`},{transform:'none'}],{duration:700,iterations:Infinity})}
function land(r,col,a,ms){const s=strip(r),at=LOOP*(1-(a.effect.getComputedTiming().progress||0)),k=Math.min(LOOP-1,Math.floor(at)),seen=[...s.children].slice(k,k+4).map(e=>e.outerHTML);a.cancel(); // carry on from exactly what is showing
 s.innerHTML=col.map(cellHTML).join('')+seen.join('');
 return anim(s,[{transform:`translateY(calc(var(--ch)*-${3+at-k}))`,easing:ms>500?'cubic-bezier(.25,.55,.5,1)':'cubic-bezier(.4,.5,.7,1)'},{transform:'translateY(calc(var(--ch)*.12))',offset:1-130/Math.max(ms,200)},{transform:'none'}],{duration:calm?1:ms}).then(()=>{while(s.children.length>3)s.lastChild.remove()})}
async function toss(html,[x,y],[X,Y],ms=300){const f=document.createElement('div');f.className='fly';f.innerHTML=html;f.style.left=x+'px';f.style.top=y+'px';document.body.append(f);await calmAnim(f,[{transform:'scale(1)'},{transform:`translate(${(X-x)*.5}px,${(Y-y)*.5-40}px) scale(1.4) rotate(170deg)`,offset:.5},{transform:`translate(${X-x}px,${Y-y}px) scale(.8) rotate(360deg)`}],{duration:ms,easing:'ease-in-out'});f.remove()}
// the captain sometimes runs across the reels when something is coming
async function runBy(){const b=$('reels').getBoundingClientRect(),z=Math.min(96,b.height*.42),e=document.createElement('div');e.className='runner';e.innerHTML=captain();e.style.cssText=`left:${b.left-z}px;top:${b.top+b.height/2-z/2}px;width:${z}px;height:${z}px`;document.body.append(e);snd.arr(1.2);for(let i=0;i<7;i++)setTimeout(()=>snd.step(),i*150);await calmAnim(e,Array.from({length:15},(_,i)=>({transform:`translate(${(b.width+z*1.4)*i/14}px,${i%2?-14:0}px) rotate(${i%2?9:-9}deg)`})),{duration:1150});e.remove()}
/* the rainbow captain swings in on a rope and drops onto reel 1. Every chest that lands while he is there opens */
async function swingIn(y){const b=$('reels').getBoundingClientRect(),w=b.width/5,h=b.height/3,z=Math.min(w,h)*1.15,X=b.left+w/2,Y=b.top+h*(y+.5),e=document.createElement('div');say('The rainbow captain!');snd.swing();e.className='swinger';e.innerHTML=`<i></i>${captain(1)}`;e.style.cssText=`left:${X-z/2}px;top:${Y-z/2}px;width:${z}px;height:${z}px`;document.body.append(e);
 const trail=calm?0:setInterval(()=>{const[a,c]=mid(e);for(const k of RB)add({x:a+(Math.random()-.5)*z*.6,y:c+(Math.random()-.5)*z*.6,vx:0,vy:0,g:.03,d:.022,s:6,c:k,k:3})},26);
 await calmAnim(e,[{transform:`translate(${W-X+z}px,${-Y-z}px) rotate(60deg)`},{transform:`translate(${W*.42}px,${-h*.2}px) rotate(18deg)`,offset:.45},{transform:`translate(${-w*.2}px,${-h*1.1}px) rotate(-24deg)`,offset:.78},{transform:'none'}],{duration:1500,easing:'ease-in-out'});clearInterval(trail);thud(0,.4);snd.arr();shake(9,400);burst(X,Y,60,RB,9,{k:3});return e}
/* the whole board celebrates while the captain is up: rainbow frame, then a jump and a flash for every reel that lands */
function party(on,mega){$('cab').classList.toggle('party',!!on);$('cab').classList.toggle('mega',!!mega);if(!on)$('glow').innerHTML=''}
const corners=(n,v)=>{const b=$('cab').getBoundingClientRect();for(const[x,y]of[[b.left,b.top],[b.right,b.top],[b.left,b.bottom],[b.right,b.bottom]])burst(x,y,n,RB,v,{k:3})};
async function partyOn(mega){party(1,mega);[0,4,7,12,16,19,24].forEach((k,i)=>pluck(k+3,i*.05,.13));corners(mega?26:16,mega?10:8);calmAnim($('cab'),[{transform:'none'},{transform:'scale(1.05) rotate(-.8deg)'},{transform:'scale(.985) rotate(.6deg)'},{transform:'scale(1.02)'},{transform:'none'}],{duration:620});await sweep(mega?620:720)}
// a chest lights the board in its own color. Anything else gets a rainbow sweep, so no color shows up unless its chest did
const sweep=ms=>{const u=document.createElement('u');$('glow').append(u);return calmAnim(u,[{transform:'translateX(-110%)'},{transform:'translateX(260%)'}],{duration:ms,easing:'ease-in-out'}).then(()=>u.remove())};
function beat(r,c){const big=!!c;if(big)calmAnim($('glow'),[{boxShadow:`inset 0 0 0 12px ${c},inset 0 0 70px 16px ${c}`},{boxShadow:`inset 0 0 0 0 ${c}00,inset 0 0 0 0 ${c}00`}],{duration:900,easing:'ease-out'});else sweep(480);
 calmAnim($('party'),[{transform:`scale(${big?1.07:1.045})`,filter:'brightness(1.5)'},{transform:'none',filter:'none'}],{duration:big?620:460,easing:'cubic-bezier(.2,.8,.3,1)'});calmAnim($('cab'),[{transform:'none'},{transform:`scale(${big?1.04:1.02})`,offset:.25},{transform:'none'}],{duration:big?460:340});
 const b=$('cab').getBoundingClientRect(),x=b.left+b.width*(r+.5)/5;for(const y of[b.top,b.bottom])burst(x,y,big?22:9,big?[c,'#fff']:RB,big?8:5,{k:3});pluck(5+r*3,0,.12);if(big)corners(12,7)}
async function spinReels(d,quick){const g=d.g;party(0);
 document.querySelectorAll('.lines').forEach(e=>e.remove());$('reels').classList.remove('dim');G=g;const rolls=reels.map((_,r)=>roll(r));let gold=0,n=0;const lit=[];
 if(!d.rainbow&&(d.pops.length||d.gold)&&Math.random()<.3){lock();await wait(420);await runBy()}
 for(let r=0;r<5;r++){const hunt=r>0&&d.captain,free=gold>=2,slow=hunt||free;
  if(slow){lock();rolls[r].playbackRate=.32;reels[r].classList.add('tease');lit.forEach(e=>e.classList.add('live'));$('reels').classList.add('dim');say(hunt?(n?'He sees treasure!':d.rainbow?'Any chest opens now!':'He’s looking for a chest...'):'One more gold chest!');const D=r==4?1250:hunt?620:950;snd.tense(D/1000);await wait(D)}
  else await pause(r?(quick?35:40):(quick?300:430));
  if(!r&&d.rainbow){lock();const y=g[0].findIndex(c=>c.s=='M');party(1,1);const e=await swingIn(y);await land(0,g[0],rolls[0],240);e.remove()}else await land(r,g[r],rolls[r],slow?650:quick?240:290);
  reels[r].classList.remove('tease');snd.stop(r);
  g[r].forEach((c,y)=>{if(!['C','F1','M'].includes(c.s))return;const e=cell(r,y),[x,yy]=mid(e);lit.push(e);calmAnim(e.firstElementChild,[{transform:'scale(1.5,1.3)'},{transform:'scale(1.15,.8)'},{transform:'scale(.94,1.08)'},{transform:'none'}],{duration:340});
   if(c.s=='M'){if(!c.rb){snd.arr();burst(x,yy,24,['#ffc72e','#fff'],7);say('Ahoy! The captain is here')}return}
   if(c.s=='F1'){gold++;snd.land(gold+2,1);burst(x,yy,22,['#ffd23c','#fff'],6);return}
   n++;snd.land(n,1);puff(x,yy,6,2);full[c.c]++;toss(chest(c.c),[x,yy],mid(pot(c.c)),420).then(()=>{plump(c.c);calmAnim(pot(c.c),[{transform:'none'},{transform:'rotate(-5deg) scale(1.07)'},{transform:'rotate(4deg)'},{transform:'none'}],{duration:320})})});
  if(!r&&d.captain){lock();await partyOn(d.rainbow)}else if(d.captain){const c=g[r].find(c=>c.s=='C');beat(r,c?HEX[c.c]:g[r].some(c=>c.s=='F1')&&'#ffd23c')}
  if(slow){$('reels').classList.remove('dim');lit.forEach(e=>e.classList.remove('live'))}
  if(r<4&&!slow&&!skippable)unlock()}
 if(d.captain&&!d.pops.length){await wait(450);party(0)}
}
function lineWins(g){let sum=0;const won=[];for(const L of LINES){const[p,n]=lineWin(g.map((c,r)=>c[L[r]].s));if(p){sum+=p*K*bet/LINES.length;won.push([L,n])}}return{sum:round(sum),won}}
const LCOL=['#ffcf3d','#ff6b4a','#9ad8ff','#a5e57c','#ff9dbb','#fff'];
function drawLines(won){$('reels').classList.add('dim');for(const[L,n]of won)for(let r=0;r<n;r++)cell(r,+L[r]).classList.add('win');
 $('reels').insertAdjacentHTML('beforeend',`<svg class="lines" viewBox="0 0 500 300" preserveAspectRatio="none">${won.slice(0,12).map(([L,n],j)=>{const p=[...L].slice(0,n).map((y,r)=>`${50+r*100},${50+y*100+(j%3-1)*7}`).join(' ');return`<polyline points="${p}" fill="none" stroke="${INK}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/><polyline points="${p}" fill="none" stroke="${LCOL[j%6]}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`}).join('')}</svg>`);const e=document.querySelector('.lines');calmAnim(e,[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.7},{opacity:0}],{duration:1700}).then(()=>e.remove())}
function floatText(t,x,y,big){const g=document.createElement('div');g.className='gain'+(big?' big':'');g.textContent=t;const w=t.length*(big?10:7);g.style.left=Math.max(w+4,Math.min(W-w-4,x))+'px';g.style.top=y+'px';document.body.append(g);calmAnim(g,[{transform:'scale(.4)'},{transform:'scale(1.25)',offset:.15},{transform:'none',offset:.25},{transform:'translateY(-8px)',opacity:1,offset:.75},{transform:'translateY(-28px)',opacity:0}],{duration:1100}).then(()=>g.remove());if(calm)setTimeout(()=>g.remove(),1100)}

/* ---------- a spin ---------- */
function ui(){tellLobby();{const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('bar').textContent==POOR)$('bar').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=skippable?'Skip':'Spin';
 $('bets').innerHTML=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');
 $('cash').disabled=busy||!bal;$('dep').disabled=busy;if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!skippable&&(busy||bal<bet)}
const POOR='Deposit or pick a smaller bet',say=t=>{$('bar').className='';$('bar').textContent=t};
async function spin(){
 if(busy||bal<bet)return;busy=true;skip=false;skippable=true;bal-=bet;tellEvent('spin');$('info').textContent='';say('');ui();
 force||=lucky(.026,()=>Math.random()<.75?{captain:1,set:shuffle([...COLORS]).slice(0,1+int(3))}:{set:['F','F','F']});const d=deal(force||{}),g=d.g;force=null;await spinReels(d);
 const L=lineWins(g),go=d.pops.length>0||d.gold;let total=L.sum;if(go)lock();else if(!skippable)unlock();
 if(L.sum){bal+=L.sum;ui();drawLines(L.won);snd.win(L.won.length);$('info').textContent='Win '+money(L.sum);say(L.won.length>1?L.won.length+' lines':'Winner!');if(go)await wait(800);if(L.sum>=bet*10)await bigWin(L.sum)}
 if(go)total+=await bonus(d);
 $('info').textContent=total?(go?'Won ':'Win ')+money(total):'';if(go)say('A fine haul!');else if(!L.sum)say(d.captain?'No chest for him this time':d.chests?'A chest needs the captain on reel 1, or a lucky break':'Ready when you are');
 skippable=false;skip=false;busy=false;ui()}
async function bigWin(amt){const x=amt/bet,b=$('bigw');b.children[0].textContent=x>=250?'King of the seas!':x>=100?'Shiver me timbers!':x>=50?'Mo’ treasure!':x>=25?'Huge win!':'Big win!';b.style.display='grid';lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);snd.fan();coins(x>=50?120:60);shake(8,600);
 calmAnim(b.children[0],[{transform:'scale(.2) rotate(-6deg)'},{transform:'scale(1.12) rotate(2deg)'},{transform:'none'}],{duration:460});
 await Promise.all([count(b.children[1],0,amt,Math.min(4500,1300+x*20)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){burst(W*(.2+Math.random()*.6),H*(.3+Math.random()*.4),44,['#ffd23c','#f2543f','#fff','#6fb2ff'],12);await pause(450)}})()]);await wait(skip?250:900);b.style.display='none';lock()}
const open=html=>{const o=$('over');o.innerHTML=`<div class="card">${html}</div>`;o.style.display='grid';o.scrollTop=0;calmAnim(o.firstChild,[{transform:'scale(.6)',opacity:0},{transform:'scale(1.04)',opacity:1},{transform:'none'}],{duration:300});return o},close=()=>$('over').style.display='none';
const popup=(html,label)=>new Promise(r=>{open(html+`<button id="ok">${label}</button>`);$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;close();r()}});
/* ---------- the bonuses ---------- */
const addTo=(sum,v)=>{const a=sum.v;sum.v+=v;count($('info'),a,sum.v,280,'Bonus ');if($('tot'))count($('tot'),a,sum.v,280)};
const list=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' and '+a.at(-1);
// a color only ever sets off its own color: the one that landed flies up to the match above the reels
async function sendUp(g,pops,art){for(const c of pops){const at=g.flatMap((col,r)=>col.map((x,y)=>[x,r,y])).filter(q=>q[0].c==c);if(!at.length)continue;await wait(250);await Promise.all(at.map(async([,r,y],n)=>{await wait(n*110);const e=cell(r,y);calmAnim(e.firstElementChild,[{transform:'none'},{transform:'scale(1.4)'},{transform:'none'}],{duration:300});await toss(art(c),mid(e),mid(pot(c)),520)}))}}
async function boilOver(g,pops,lines){await sendUp(g,pops,bare);for(const c of pops)calmAnim(pot(c),[...Array(13)].map((_,i)=>({transform:i%2?`rotate(-${2+i*.5}deg) scale(${1+i*.015})`:`rotate(${2+i*.5}deg)`})),{duration:1000});await wait(1050);
 for(const c of pops){const e=pot(c),[x,y]=mid(e);e.classList.add('popped');snd.burst();shake(11,500);burst(x,y,70,[HEX[c],'#fff','#ffd23c'],11,{k:3});puff(x,y,34,6);floatText(NAME[c]+'!',x,y+40,1);calmAnim(e,[{transform:'scale(1.4)'},{transform:'scale(.92)'},{transform:'none'}],{duration:380});say(lines(c));full[c]=0;plump(c);await wait(850)}
 document.querySelectorAll('.live').forEach(e=>e.classList.remove('live'))}
// the end of a bonus plays out on the bonus board: the captain dances while the haul is counted
const leave=()=>{$('fin')?.remove();document.documentElement.classList.remove('bonus','hunt','free');rowsClass(0);$('steam').innerHTML='';document.querySelectorAll('.popped').forEach(e=>e.classList.remove('popped'));$('reels').classList.remove('dim');party(0)};
const CHEER=[[250,'King of the seas!'],[100,'Shiver me timbers!'],[50,'Mo’ treasure!'],[25,'What a haul!'],[10,'A fine haul!']],cheer=x=>CHEER.find(c=>x>=c[0])?.[1];
async function finale(amt,title,rb,note){lock();const capt=document.querySelector('.cap'),from=capt?.getBoundingClientRect(),e=document.createElement('div');e.id='fin';e.innerHTML=`<b class="ft">${title}</b><div class="fd">${dancer(rb)}</div><b class="fa"></b><p></p><button hidden>Collect</button>`;$('cab').append(e);const[tt,dv,am,nt,bt]=e.children;am.textContent=money(0);e.onclick=()=>{if(skippable)hurry()};$('mast').classList.add('done');
 const d=dv.getBoundingClientRect();if(capt)capt.style.visibility='hidden';if(note)party(1,1);music('dance');snd.arr(1.1);calmAnim(dv,[{transform:from?`translate(${from.x+from.width/2-d.x-d.width/2}px,${from.y+from.height/2-d.y-d.height/2}px) scale(${Math.max(.3,from.height/d.height)})`:'translateY(60%) scale(.3)'},{transform:'scale(1.12)',offset:.75},{transform:'none'}],{duration:620,easing:'ease-in-out'});await wait(650);
 const run=async(a,b,D)=>{const t0=performance.now();let tick=0,coin=0,shown=cheer(a/bet);if(note)setTimeout(()=>{if(e.isConnected&&bt.hidden){hurry=()=>{skip=true};skippable=true;ui()}},1200);for(;;){const now=performance.now(),p=skip?1:Math.min(1,(now-t0)/D),v=a+(b-a)*p;am.textContent=money(v);am.style.setProperty('--n',am.textContent.length);const c=note&&cheer(v/bet);if(c&&c!=shown){shown=tt.textContent=c;snd.fan();shake(7,450);const[x,y]=mid(dv);burst(x,y,70,['#ffd23c','#fff',...RB],11);calmAnim(tt,[{transform:'scale(.4)'},{transform:'scale(1.25)'},{transform:'none'}],{duration:380})}
   if(now-tick>95){tick=now;tone(700+p*900,0,.05,'triangle',.07)}if(note&&now-coin>420){coin=now;coins(5+Math.min(9,b/bet/12|0))}if(p==1)break;await new Promise(q=>nextTick(q))}lock();calmAnim(am,[{transform:'none'},{transform:'scale(1.25)'},{transform:'none'}],{duration:380})};
 await run(0,amt,note?Math.min(8000,2000+amt/bet*45):Math.min(2200,900+amt/bet*20));
 if(!note){snd.win(4);await wait(1300);music();return amt}
 const win=await boost2(await moreEnd(amt,{money,tone,coins}),{money,tone,coins});if(win!=amt)await run(amt,win,1800);snd.fan();coins(win>=bet*25?90:45);nt.innerHTML=note+boostNote().replace(/<\/?p>/g,' ');bt.hidden=false;say('All yours!');
 await new Promise(q=>{const t0=performance.now(),go=()=>{if(performance.now()-t0>400){bt.hidden=true;q()}};bt.onclick=go;e.onclick=go});music();return win}
const nextTick=f=>document.hidden||away?setTimeout(f,60):requestAnimationFrame(f);
async function finish(sum,note){await wait(350);const low=sum.v<least()*bet,win=await finale(Math.max(sum.v,least()*bet),'Look at that haul!',sum.rb,note+(low?`. Topped up from ${money(sum.v)} to the bonus minimum`:''));bal+=win;leave();$('info').textContent='Bonus '+money(win);ui();return win}
const TELL={P:'He can keep growing past 5 × 5, all the way to 8 × 5. Each step opens one of the greyed-out rows.',G:'Coins and chests can carry +1 spin.',B:'A spot can hold two prizes at once, and the Max, Major and Grand can land.'};
async function bonus(d){
 lock();const sum={v:0,hunts:0,free:0};
 if(d.pops.length)await startHunt(d,sum,!d.gold);
 if(d.gold)await freeGames(d,sum);
 return finish(sum,[sum.hunts?`${sum.hunts} treasure hunt${sum.hunts>1?'s':''}`:'',sum.free?`${sum.free} free games`:''].filter(Boolean).join(' and '))}
async function startHunt(d,sum,last){const g=d.g;sum.hunts++;sum.rb=d.rainbow;$('reels').classList.add('dim');g.forEach((c,r)=>c.forEach((x,y)=>(x.s=='M'||x.s=='C'&&d.pops.includes(x.c))&&cell(r,y).classList.add('live')));say(d.captain?'He found treasure!':'A chest is creaking open...');snd.arr();snd.tense(1);await boilOver(g,d.pops,c=>`${WHO[c]}: ${NAME[c]}!`);
 await popup(`<div class="pick">${captain(d.rainbow)}${d.pops.map(chest).join('')}</div><h2>${list(d.pops.map(c=>NAME[c]))}</h2><p><b>${wild()?7:5} spins.</b> The captain takes every coin he covers and walks to every chest. Chests make him grow, and growing brings more spins.</p><div class="l tl">${d.pops.map(c=>`<p><b style="background:${HEX[c]}">${NAME[c]}</b> ${TELL[c]}</p>`).join('')}</div>`,'Set sail!');
 party(0);await hunt(d,sum,last)}
/* ---------- the treasure hunt ---------- */
const rowsClass=n=>{const c=document.documentElement.classList;['r5','r6','r7','r8'].forEach(x=>c.toggle(x,x=='r'+n))};
const item=(t,two)=>{const v=short(round(t.v*bet));return`<div class="it ${t.k=='C'?'ch':'co'} ${two||''}">${t.k=='C'?chest(t.c):coinArt}${t.jp?`<em class="j${t.jp}">${t.jp}</em>`:`<b style="--n:${v.length}">${v}</b>`}${t.plus?'<u>+1</u>':''}</div>`},spotHTML=s=>s?s.length>1?item(s[0],'a')+item(s[1],'b'):item(s[0]):'';
const dims=n=>`${n}×${Math.min(5,n)}`,HOLD='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#1b1430" stroke-width="6"/><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#e8ecf4" stroke-width="3"/><rect x="3.500" y="10.500" width="17" height="12" rx="3" fill="#e8ecf4" stroke="#1b1430" stroke-width="1.800"/><circle cx="12" cy="16.500" r="2" fill="#1b1430"/></svg>';
async function hunt(d,sum,last){const f=newHunt(d.pops,d.chests),root=document.documentElement.classList,T=d.pops.includes('P')?8:5,h0=sum.v;if(d.big)f.left=MAXSPINS;
 $('mast').className=`k${d.pops.length}`;$('mast').innerHTML=`<div>${d.pops.map(c=>`<b class="m${c}">${NAME[c]}</b>`).join('')}</div><strong id="tot">${money(sum.v)}</strong>`;root.add('bonus','hunt');rowsClass(T);
 $('steam').innerHTML=`<div class="board"><div class="cap"></div><div class="cols"></div><div class="locks">${Array.from({length:T-5},(_,i)=>`<div class="lr">${Array.from({length:5},()=>`<i>${symArt({s:any(['A','K','T','S','F','D','L'])})}</i>`).join('')}<u>${HOLD}${dims(8-i)}</u></div>`).join('')}</div></div><div class="rail"><div class="need"></div><div class="sizes">${Array.from({length:T-1},(_,i)=>`<div><i>${captain(d.rainbow)}</i><b>${dims(i+2)}</b></div>`).join('')}</div></div>`;
 const board=$('steam').firstChild,[capt,cols,locks]=board.children,[need,sizes]=$('steam').lastChild.children;
 // rows count up from the bottom of the board, and the greyed ones sit on top
 const zone=s=>({left:s.r*20+'%',top:(s.y+T-s.rows)*100/T+'%',width:Math.min(5,s.size)*20+'%',height:s.size*100/T+'%'}),setZone=s=>Object.assign(capt.style,zone(s)),here=()=>({r:f.r,y:f.y,size:f.size,rows:f.rows}),open2=n=>{cols.style.top=(T-n)*100/T+'%'};
 capt.innerHTML=`<div class="who2">${captain(d.rainbow)}</div>`;setZone(here());open2(5);$('info').textContent='Bonus '+money(sum.v);
 // the chests he has, top to bottom, and how big he is
 let chests=f.chests,stage=0;const got=d.g.flat().filter(c=>isChest(c)&&d.pops.includes(c.c)).map(c=>c.c).slice(0,chests),top=T>5?GROW.length:3;
 const slots=()=>stage<top?GROW[stage][0]-(stage?GROW[stage-1][0]:0):0,rail=()=>{const a=stage?GROW[stage-1][0]:0,n=slots();need.innerHTML=n?Array.from({length:n},(_,i)=>`<i class="${got[a+i]?'on':''}">${chest(got[a+i]||'F').replace(/<text.*?<\/text>/,'')}</i>`).join(''):'<b>Full size!</b>';[...sizes.children].forEach((e,i)=>{e.className=i==stage?'on':i<stage?'past':''})};
 const hud=left=>{const b=stage<top?GROW[stage][0]-chests:0;$('bar').className='hud';$('bar').innerHTML=`<span><b>${left}</b> spin${left==1?'':'s'} left</span><span>${stage>=top?'Full size!':b>0?`<b>${b}</b> more to grow`:'Growing!'}</span>`};
 rail();hud(f.left);snd.burst();calmAnim(capt,[{transform:'translateX(-160%)'},{transform:'translateX(8%) rotate(5deg)',offset:.8},{transform:'none'}],{duration:700});for(let i=0;i<4;i++)setTimeout(()=>snd.step(),i*150);await wait(1000);music('hunt');
 while(f.left>0){const was=here(),left0=f.left-1,t=turn(f);let left=left0;hud(left);skip=false;skippable=true;ui();
  // all five reels spin behind him and stop one by one on what stays
  const N=was.rows,L=14+N;cols.innerHTML='';open2(N);const col=[0,1,2,3,4].map(r=>{const c=document.createElement('div');c.className='col';const real=t.g.slice(r*N,r*N+N),fake=()=>{const x=Math.random();return x<.2?[{k:'$',v:any([.5,1,1.5,2])}]:x<.27?[{k:'C',v:.5,c:any(d.pops)}]:0};c.innerHTML=`<div class="st">${[...real,...Array.from({length:14},fake)].map(s=>`<div class="ce">${spotHTML(s)}</div>`).join('')}</div>`;cols.append(c);return c});
  await Promise.all(col.map((c,r)=>anim(c.firstChild,[{transform:`translateY(calc(var(--ch)*-14))`,easing:'cubic-bezier(.25,.35,.55,1)'},{transform:'translateY(calc(var(--ch)*.12))',offset:.87},{transform:'none'}],{duration:1000+r*230}).then(()=>{const s=c.firstChild;while(s.children.length>N)s.lastChild.remove();snd.stop(r);[...s.children].forEach((e,y)=>{if(t.g[r*N+y]&&t.g[r*N+y].some(q=>q.k=='C')){snd.land(r,1);bump2(e)}})})));
  const ce=i=>col[i/N|0].firstChild.children[i%N];const did=t.acts.length;if(did)lock();
  let at={...was},pos=[0,0],tosses=[];await wait(did?260:0);
  for(const[k,q]of t.acts.entries()){
   if(q.t=='go'){capt.classList.remove('open');snd.step();const a=capt.animate([zone(at),zone(q)],{duration:calm?1:270,easing:'ease-in-out'});calmAnim(capt.firstChild,[{transform:'none'},{transform:'rotate(-7deg) translateY(-5%)'},{transform:'rotate(6deg)'},{transform:'none'}],{duration:270});await a.finished;setZone(q);at={r:q.r,y:q.y,size:q.size,rows:q.rows}}
   if(q.t=='bite'){capt.classList.add('open');const i=q.i,[X,Y]=pos=mid(capt),c=ce(i),[x,y]=mid(c),tot=t.g[i].reduce((q,z)=>q+z.v,0);await calmAnim(c.firstElementChild&&c,[{transform:'none'},{transform:'scale(1.25)',offset:.35},{transform:`translate(${X-x}px,${Y-y+8}px) scale(.15) rotate(160deg)`}],{duration:290,easing:'ease-in'});c.innerHTML='';snd.eat(cnt++%14);burst(X,Y+8,10,['#ffc72e','#fff'],5);calmAnim(capt.firstChild,[{transform:'none'},{transform:'scale(1.07,.94)'},{transform:'none'}],{duration:170});
    const v=t.g[i].map(z=>round(z.v*bet)).reduce((a,b)=>a+b,0);floatText(short(v),x,y,tot>=5);addTo(sum,v)}
   if(q.t=='tok'){const z=q.z,[X,Y]=pos;if(z.jp){say(`The ${cap(z.jp)} jackpot!`);await jpHit(z.jp)}if(z.plus){left++;floatText('+1 spin',X,Y-34,1);snd.reset(2);await wait(260)}
    if(z.k=='C'){const n=chests++,a=stage?GROW[stage-1][0]:0,slot=need.children[Math.min(n-a,need.children.length-1)]||need;tosses.push(toss(chest(z.c),[X,Y],mid(slot),330).then(()=>{got[n]=z.c;rail();const q=need.children[n-a];if(q&&n-a<slots())bump2(q);snd.land(n%6,1)}));full2(z.c)}
    hud(left);if(t.acts[k+1]?.t!='tok')await wait(70)}
   // the bar is full: he grows, the bar empties for the next size, and then he goes back to whatever is left
   if(q.t=='grow'){await Promise.all(tosses);tosses=[];need.classList.add('full');snd.reset(3);await wait(480);
    if(q.row){const l=locks.lastElementChild;say(`Row unlocked! ${dims(q.size)}`);snd.reset(4);l.classList.add('free2');const[lx,ly,lw]=mid(l);for(let i=0;i<5;i++)burst(lx-lw*.4+lw*.2*i,ly,12,['#c58bff','#fff','#ffc72e'],7,{k:3});await calmAnim(l,[{transform:'none',filter:'brightness(1)'},{transform:'scale(1.05)',filter:'brightness(2.2)',offset:.4},{transform:'scale(1.02,.1)',opacity:0,filter:'brightness(2.2)'}],{duration:620});l.remove();at={...at,y:at.y+1,rows:q.rows}}
    say(q.size==top+2?'He fills the whole deck!':`He’s growing! ${dims(q.size)}`);snd.grow();shake(10,900);capt.classList.add('open');const a=capt.animate([zone(at),{...zone(q),offset:.55},zone(q)],{duration:calm?1:900,easing:'cubic-bezier(.4,1.6,.5,1)'});calmAnim(capt.firstChild,[{transform:'none'},{transform:'rotate(-6deg) scale(1.1)'},{transform:'rotate(6deg) scale(.96)'},{transform:'none'}],{duration:900});await a.finished;setZone(q);at={r:q.r,y:q.y,size:q.size,rows:q.rows};const[X,Y]=pos=mid(capt);burst(X,Y,80,['#ffc72e','#fff',...RB],12);
    stage++;need.classList.remove('full');rail();calmAnim(need,[{transform:'scale(1.12)'},{transform:'none'}],{duration:320});bump2(sizes.children[stage]);left+=q.spins;floatText(`+${q.spins} spin${q.spins>1?'s':''}`,X,Y,1);hud(left);await wait(750)}}
  await Promise.all(tosses);capt.classList.remove('open');
  // coins he didn't reach sink away
  if(did){[...cols.querySelectorAll('.it')].forEach(e=>calmAnim(e,[{opacity:1},{opacity:.25}],{duration:240}))}
  setZone(here());
  // a beat to look at the board. Skip moves it along
  if(!skippable)unlock();await pause(did?1000:850)}
 lock();music();say('That’s the last of it!');snd.arr(.9);cols.innerHTML='';await wait(900);if(last)return;
 if(sum.v>h0)await finale(sum.v-h0,'This hunt’s haul',d.rainbow);const fr=root.contains('free');leave();if(fr)root.add('free');$('mast').innerHTML=''}
let cnt=0;const bump2=e=>calmAnim(e,[{transform:'scale(1.15,.85)'},{transform:'scale(.95,1.06)'},{transform:'none'}],{duration:240}),full2=c=>{full[c]=Math.max(0,full[c]-1);plump(c)};
/* ---------- free games ---------- */
const golds=d=>d.g.flat().filter(c=>c.s=='F1').length;
async function freeGames(d,sum){const g=d.g;g.forEach((c,r)=>c.forEach((x,y)=>x.s=='F1'&&cell(r,y).classList.add('live')));$('reels').classList.add('dim');say(golds(d)>2?`${['Three','Four','Five'][golds(d)-3]} gold chests! Free games`:'A gold chest opened! Free games');snd.fan();g.forEach((c,r)=>c.forEach((x,y)=>{if(x.s=='F1'){const[X,Y]=mid(cell(r,y));burst(X,Y,50,['#ffd23c','#fff'],9)}}));await wait(1400);document.querySelectorAll('.live').forEach(e=>e.classList.remove('live'));
 await moreX(golds(d),'gold chests',{money,tone,coins});await popup(`<div class="pick">${chest('F')}${captain()}</div><h2>${FREE.games} free games</h2><p>The Q, J and 10 are gone, there are more wild flags, and the captain shows up more often. Treasure hunts can start from here too.</p><p>Gold chests can bring ${FREE.games} more.</p>`,'All aboard!');
 let left=FREE.games,n=0;document.documentElement.classList.add('free');music('free');$('info').textContent='Bonus '+money(sum.v);
 while(left&&n<FREE.max){left--;n++;sum.free++;const e=deal({},1);skip=false;skippable=true;ui();const h=()=>{$('bar').className='hud';$('bar').innerHTML=`<span>Free game <b>${n}</b></span><span><b>${left}</b> left</span>`};h();await spinReels(e,1);if(!e.captain)h();
  const L=lineWins(e.g),go=e.pops.length||e.gold;if(go)lock();else if(!skippable)unlock();
  if(L.sum){drawLines(L.won);snd.win(L.won.length);addTo(sum,L.sum);await(go?wait(800):pause(750))}
  if(e.pops.length){music();await startHunt(e,sum);music('free');h()}
  if(e.gold){left+=FREE.games;say(`${FREE.games} more free games!`);snd.fan();coins(50);await wait(1300)}
  if(!skippable)unlock();await pause(L.sum?500:850)}
 lock();music();await wait(300)}

/* ---------- controls ---------- */
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred;drawJps();}ui()};
$('den').onclick=()=>{if(busy)return;
 open(`<h2>Coin size</h2><p>Bets, houses, bonuses and jackpots all scale together.</p><div class="dens">${DENS.map(d=>`<button data-d="${d}" class="${d==den?'on':''}"><b>${coinText(d)}</b><span>Bets ${coinText(BETS[0]*d)} to ${coinText(BETS.at(-1)*d)}<br>Grand ${short(JP.GRAND*BETS[0]*d)} to ${short(JP.GRAND*BETS.at(-1)*d)}</span></button>`).join('')}</div><button id="no" class="alt">Close</button>`);$('no').onclick=close;
 $('over').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{den=+b.dataset.d;bet=cred*den;close();$('info').textContent='';drawJps();ui();say(bal<bet?POOR:`Playing ${coinText(den)} coins`)})};
$('bets').onclick=e=>{const b=+e.target.dataset.b;if(b&&!busy){cred=b;bet=cred*den;drawJps();ui()}};
const press=()=>skippable?hurry():spin();$('spin').onclick=press;
/* Space and Enter play the game whatever was clicked last. Buttons never keep focus, because a browser
   can swallow keys sent to a focused button once it is switched off (as it is during bonuses). */
const isUp=id=>$(id)&&!['','none'].includes($(id).style.display);
function playKey(){if(isUp('over')){$('ok')?.click();return}const fb=document.querySelector('#fin button');if(fb&&!fb.hidden){fb.click();return}if(isUp('wheelr')){$('go').click();return}if(!$('spin').disabled)press()}
$('spin').addEventListener('focus',()=>{if(!$('spin').matches(':focus-visible'))$('spin').blur()});
addEventListener('keydown',e=>{
 if(e.key=='Escape'&&isUp('over')&&$('no'))close();
 if(e.code!='Space'&&e.key!='Enter')return;
 const a=document.activeElement,box=['over','wheelr'].find(isUp);
 if(a&&a.matches('input,select,textarea'))return;
 if(a&&a.matches('button,a')&&a!=$('spin')&&!a.disabled&&(box?$(box).contains(a):a.matches(':focus-visible')&&tabbed)){if(e.repeat)e.preventDefault();return}
 e.preventDefault();if(e.repeat)return;if(a&&a!=document.body)a.blur();playKey()});
let tabbed=false;addEventListener('keydown',e=>{if(e.key=='Tab')tabbed=true},true);addEventListener('pointerdown',()=>tabbed=false,true);
$('cash').onclick=()=>{if(busy||!bal)return;const a=bal;tellEvent('cash',a);bal=0;ui();snd.cash();coins(50);if(!inLobby)popup(`<h2>Cashed out</h2><div class="huge">${money(a)}</div>`,'Done')};
$('dep').onclick=()=>{if(busy)return;open('<h2>Deposit</h2><label>Play money $ <input id="amt" type="text" inputmode="decimal" autocomplete="off" maxlength="18" style="width:178px"></label><p id="err" role="alert"></p><div class="side"><button id="put">Deposit</button><button id="no" class="alt">Cancel</button></div>');
 const go=()=>{const c=Math.round(dollars('amt')/DENOM);const no=depositProblem(c);if(no){$('err').textContent=no;return}bal+=c;tellEvent('deposit',c);close();ui();say('Ready when you are');boing(.05)};$('put').onclick=go;$('no').onclick=close;$('amt').onkeydown=e=>{if(e.key=='Enter')go()};$('amt').focus()};
$('mute').onclick=()=>{muted=!muted;$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};
$('pots').onclick=e=>{const p=e.target.closest('.pot');if(p){boing();calmAnim(p,[{transform:'none'},{transform:'scale(1.1,.88)'},{transform:'none'}],{duration:260})}};
const who=(a,b,t,c)=>`<div class="who"><i ${c?`style="--b:${c}"`:''}>${a}</i><div><b>${b}</b><br>${t}</div></div>`;
$('help').onclick=()=>popup(`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 40 lines. The skull flag is WILD on reels 2 to 5.</p>
 ${who(captain(),'The captain','Lands on reel 1. If any colored chest lands with him, the treasure hunt starts with every color that landed.','#d4553c')}
 ${who(chest('P'),'Purple: Mo’ Rows',TELL.P,'#4a1890')}${who(chest('G'),'Green: Mo’ Spins',TELL.G,'#0b5a2c')}${who(chest('B'),'Blue: Mo’ Symbols',TELL.B,'#123f80')}
 <p class="l"><b>Lucky breaks:</b> a colored chest can open by itself, without the captain, and starts a hunt with its own color. Bigger piles above the reels are just for show.</p>
 ${who(captain(1),'The rainbow captain','Swings in at random and brings more chests with him. Every chest that lands while he’s there opens. He can still come up empty.','#6b3fb5')}
 ${who(chest('F'),'Free games','Three or more gold chests start 6 free games, and any gold chest can open by itself. Four make the whole bonus pay ×2, and five ×5.','#c97f06')}
 <h2 style="font-size:20px">The treasure hunt</h2><p class="l">The captain starts 2 × 2 on a 5 × 5 board with 5 spins. He takes every coin he covers and walks to every chest, taking the coins he crosses. Coins he doesn’t reach are lost.</p><div class="sz"><span>5 chests</span><b>3 × 3 and 3 more spins</b><span>9 chests</span><b>4 × 4 and 2 more spins</b><span>12 chests</span><b>5 × 5 and 1 more spin</b><span>15, 18, 21</span><b>6, 7 and 8 rows tall, 1 more spin each (Mo’ Rows only)</b></div><p class="l">The chests that started the hunt count toward the first 5, up to 4 of them. A hunt lasts up to ${MAXSPINS} spins. Coins and chests hold 0.5 to 5 × bet, the Mini or the Minor.</p>
 <h2 style="font-size:20px">Pays per line, × bet</h2><div class="ptab"><span></span><b>3</b><b>4</b><b>5</b>${Object.entries(PAY).map(([k,p])=>symArt({s:k})+p.slice(1).map(x=>`<span>${(x*K/LINES.length).toFixed(2)}</span>`).join('')).join('')}</div><p>Every bonus pays at least ${least()} × bet. Built to pay back about 96% over time. Play money only.</p>`,'Got it');
show();drawJps();ui();
}

