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
const symCount=(g,s)=>g.flat().filter(c=>c.s==s).length; // how many of one symbol are showing
function bark(p=1,t=0,v=.3){if(muted||away||!ac)return;const o=ac.createOscillator(),q=ac.createBiquadFilter(),g=ac.createGain(),s=ac.currentTime+t;o.type='sawtooth';o.frequency.setValueAtTime(230*p,s);o.frequency.exponentialRampToValueAtTime(430*p,s+.045);o.frequency.exponentialRampToValueAtTime(150*p,s+.17);q.type='bandpass';q.Q.value=1.6;q.frequency.setValueAtTime(700*p,s);q.frequency.exponentialRampToValueAtTime(1500*p,s+.05);q.frequency.exponentialRampToValueAtTime(500*p,s+.17);g.gain.setValueAtTime(.001,s);g.gain.linearRampToValueAtTime(v,s+.02);g.gain.exponentialRampToValueAtTime(.001,s+.19);o.connect(q).connect(g).connect(ac.destination);o.start(s);o.stop(s+.2);noise(t,.09,900*p,v*.5,500*p)}
const st=n=>262*2**(n/12),pluck=(n,t=0,v=.12)=>{tone(st(n),t,.22,'triangle',v);tone(st(n+12),t,.07,'square',v*.18)};
const snd={stop:r=>{tone(150+r*12,0,.07,'sine',.16,95);noise(0,.04,1600,.12)},line:n=>[0,4,7,12,16].slice(0,2+Math.min(3,n)).forEach((k,i)=>pluck(k+7,i*.07,.13)),
 pock:(p=1)=>{noise(0,.05,1300*p,.5,700);tone(420*p,0,.07,'sine',.2,210*p)},tick:n=>tone(900+n*60,0,.035,'square',.035),got:n=>{pluck(Math.min(24,7+n*2),0,.17);pluck(Math.min(28,11+n*2),.06,.12)},
 treat:()=>{for(let i=0;i<3;i++)noise(i*.1,.06,2300,.3);[0,5,9,14].forEach((n,i)=>pluck(n+7,.1+i*.06,.13))},tense:d=>{for(let i=0;i<d*12;i++)tone(st(-5+i*.55),i/12,.07,'triangle',.09)},up:n=>[0,3,6].forEach((k,i)=>tone(st(5+n*3+k),i*.06,.16,'square',.05)),
 fan:()=>[0,0,0,5,9,12,9,12,17].forEach((n,i)=>{pluck(n+5,i*.11,.17);tone(st(n-7),i*.11,.18,'square',.035)}),cash:()=>{for(let i=0;i<18;i++)tone(1700+Math.random()*1500,i*.05,.09,'triangle',.06)}};
// two original loops: a brisk march for free games and a wind-up for the wheel. -1 is a rest
const _=-1,SONG={free:{ms:112,m:[12,_,12,14,16,_,12,_,17,_,16,14,12,_,7,_,9,_,9,11,12,_,9,_,14,12,11,9,7,_,_,_],b:[0,7,0,7,5,0,7,7]},wheel:{ms:128,m:[7,_,11,_,14,_,11,_,8,_,12,_,15,_,12,_,9,_,13,_,16,_,13,_,10,_,14,_,17,_,14,_],b:[-5,2,-4,3,-3,4,-2,5]}};
function music(k){clearInterval(seq);seq=0;if(!k)return;const s=SONG[k];let i=0;seq=setInterval(()=>{if(document.hidden||away)return;const n=s.m[i%32];if(n!=_)pluck(n,0,.075);if(i%4==0)tone(st(s.b[(i/4|0)%8]-12),0,s.ms*.003,'triangle',.17);if(i%4==2)noise(0,.03,5200,.07);i++},s.ms)}
/* ---------- particles ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let P=[],W,H,run=false;
const size=()=>{const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0)};addEventListener('resize',size);size();
const mid=el=>{const b=el.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2,b.width,b.height]};
function add(p){if(calm||P.length>650)return;P.push({l:1,a:Math.random()*6,g:.3,...p});if(!run){run=true;requestAnimationFrame(loop)}}
const burst=(x,y,n,cols,v=6,o={})=>{for(let i=0;i<n;i++){const a=Math.random()*6.3,s=v*(.3+Math.random());add({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.up??2),d:(o.d??.03)*(.7+Math.random()*.6),s:(o.s??5)*(.6+Math.random()*.8),c:cols[Math.random()*cols.length|0],k:o.k||0,g:o.g??.3})}};
const coins=n=>{for(let i=0;i<n;i++)add({x:Math.random()*W,y:-20-Math.random()*220,vx:Math.random()*2-1,vy:2+Math.random()*3,g:.12,d:.006,s:8+Math.random()*6,c:'#ffd257',k:1})};
function loop(){cx.clearRect(0,0,W,H);P=P.filter(p=>(p.l-=p.d)>0&&p.y<H+40);
 for(const p of P){p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.a+=.15;cx.globalAlpha=Math.min(1,p.l*(p.k==2?.7:2));cx.fillStyle=p.c;cx.beginPath();
  if(p.k>3){const z=p.s;cx.save();cx.translate(p.x,p.y);cx.rotate(p.a*.5);cx.strokeStyle='#0b1645';cx.lineWidth=z*.42; // a bone, or a tennis ball
   if(p.k==4){cx.rect(-z*1.5,-z*.42,z*3,z*.84);for(const[a,b]of[[-1.5,-.5],[-1.5,.5],[1.5,-.5],[1.5,.5]]){cx.moveTo(z*a+z*.68,z*b);cx.arc(z*a,z*b,z*.68,0,7)}cx.stroke();cx.fill()}
   else{cx.arc(0,0,z,0,7);cx.stroke();cx.fill();cx.beginPath();cx.arc(-z*1.35,0,z,-.75,.75);cx.moveTo(z*1.35+z*Math.cos(2.4),z*Math.sin(2.4));cx.arc(z*1.35,0,z,2.4,3.88);cx.strokeStyle='#fff';cx.lineWidth=z*.18;cx.stroke()}cx.restore()}
  else if(p.k==1){cx.ellipse(p.x,p.y,Math.abs(Math.cos(p.a))*p.s+1,p.s,0,0,7);cx.fill();cx.strokeStyle='#a86a00';cx.lineWidth=2;cx.stroke()}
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

/* ---------- the scoreboard ----------
   Boosts build up between spins. Each bet and coin size keeps its own board, so changing the bet can't carry them over. */
const boards={},mults=()=>boards[cred+'|'+den]||=fresh();let view=[];
const pz=i=>$('board').children[i],worth=i=>BOARD[i][1]*bet; // the board shows the plain prize, with its multiplier above it
function drawBoard(){$('board').innerHTML=BOARD.map((b,i)=>`<div class="pz ${b[0]?'j':''} ${i?'':'G'}"><div class="n"><b>${b[0]&&cap(b[0])}</b><em></em></div><span></span></div>`).join('');BOARD.forEach((_,i)=>drawPz(i))}
function drawPz(i){const e=pz(i),t=short(worth(i));e.querySelector('span').textContent=t;e.style.setProperty('--f',Math.min(.3,(i?1.55:3.2)/t.length));e.querySelector('em').textContent=view[i]>1?'×'+view[i]:''}
const syncBoard=()=>{view=[...mults()];drawBoard()};
async function showBoost(u,from){ // a treat flies up and a prize grows
 const[x,y]=from,[X,Y]=mid(pz(u.i)),f=document.createElement('div');f.className='fly';f.innerHTML=svg('<g transform="translate(0 6)"><path d="M17 18a7 7 0 1 0-9 7 7 7 0 1 0 9 7h26a7 7 0 1 0 9-7 7 7 0 1 0-9-7Z" fill="#f2b26b" stroke="#0b1645" stroke-width="3"/></g>');f.style.left=x+'px';f.style.top=y+'px';document.body.append(f);
 await calmAnim(f,[{transform:'scale(.6)'},{transform:`translate(${(X-x)*.5}px,${(Y-y)*.6-50}px) scale(1.7) rotate(200deg)`,offset:.5},{transform:`translate(${X-x}px,${Y-y}px) scale(.9) rotate(360deg)`}],{duration:520,easing:'ease-in'});f.remove();
 view[u.i]=u.to;drawPz(u.i);const e=pz(u.i);e.classList.remove('up');e.offsetWidth;e.classList.add('up');snd.up(u.up);burst(X,Y,26,['#dcf34a','#fff','#ffc928'],6,{s:4});setTimeout(()=>e.classList.remove('up'),850)}

/* ---------- reels ---------- */
const reels=[...document.querySelectorAll('.reel')],strip=r=>reels[r].firstElementChild,cell=(r,y)=>strip(r).children[y];
const cellHTML=c=>`<div class="cell ${c.s}"${c.s=='D'?` style="--b:${BAND[c.c]}"`:''}>${symArt(c)}</div>`;
let G=[0,1,2,3,4].map(r=>[0,1,2].map(()=>plain(r)));
const show=()=>G.forEach((col,r)=>strip(r).innerHTML=col.map(cellHTML).join(''));
const rnd=r=>Math.random()<.06?dog():plain(r);
// a reel loops until it is told to land, so each stop can react to what came before it
const LOOP=9;
function roll(r){const f=Array.from({length:LOOP},()=>rnd(r));strip(r).innerHTML=[...f,...f.slice(0,3),f[3]].map(cellHTML).join('');return strip(r).animate([{transform:`translateY(calc(var(--c)*-${LOOP}))`},{transform:'none'}],{duration:640,iterations:Infinity})}
function land(r,col,a,ms){const s=strip(r),at=LOOP*(1-(a.effect.getComputedTiming().progress||0)),k=Math.min(LOOP-1,Math.floor(at)),seen=[...s.children].slice(k,k+4).map(e=>e.outerHTML);a.cancel(); // carry on from exactly what is showing
 s.innerHTML=col.map(cellHTML).join('')+seen.join('');
 return anim(s,[{transform:`translateY(calc(var(--c)*-${3+at-k}))`,easing:ms>500?'cubic-bezier(.25,.55,.5,1)':'cubic-bezier(.4,.5,.7,1)'},{transform:'translateY(calc(var(--c)*.13))',offset:1-130/Math.max(ms,200)},{transform:'none'}],{duration:calm?1:ms}).then(()=>{while(s.children.length>3)s.lastChild.remove()})}
async function spinReels(g,quick){
 document.querySelectorAll('.lines').forEach(e=>e.remove());$('reels').classList.remove('reels-dim');G=g;
 const has=(r,s)=>g[r].some(c=>c.s==s),rolls=reels.map((_,r)=>roll(r));let hunt=false,dogs=0,wheels=0;const lit=[];
 for(let r=0;r<5;r++){
  const hope=r==4&&(wheels==2||mode=='free'&&wheels==1),call=r==4&&!hunt&&dogs>1,slow=hunt||hope||call;
  if(slow){lock();rolls[r].playbackRate=.27;reels[r].classList.add('tease');const D=r==4?(hope?2100:quick?1000:1500):quick?480:760;
   if(hope){lit.forEach(e=>e.classList.add('live'));$('reels').classList.add('reels-dim');say(mode=='free'?'One more wheel brings it back!':'One more wheel!')}else say(hunt?(dogs?`${dogs} Sydney${dogs>1?'s':''} ready to run!`:'Looking for Sydney...'):'Come on, FETCH!');
   snd.tense(D/1000);if(hope){const beat=setInterval(()=>shake(3,220),420);await wait(D);clearInterval(beat)}else await wait(D)}
  else await pause(r?quick?0:35:quick?320:430);
  await land(r,g[r],rolls[r],slow?(hope?950:quick?480:640):quick?260:290);
  reels[r].classList.remove('tease');snd.stop(r);const wasWheels=wheels;
  g[r].forEach((c,y)=>{if(!'DFTO'.includes(c.s))return;const e=cell(r,y),[x,yy]=mid(e);calmAnim(e.firstElementChild,[{transform:'scale(1.6)'},{transform:'scale(.9)'},{transform:'none'}],{duration:320});
   if(c.s=='D'){dogs++;bark(1.05+r*.07,.02,hunt?.3:.16);if(hunt){sydJump();shake(4,220)}burst(x,yy,hunt?34:10,[BAND[c.c],'#fff'],hunt?8:4)}
   if(c.s=='O'){wheels++;lit.push(e);pluck(12+wheels*3,0,.17);pluck(16+wheels*3,.08,.13);burst(x,yy,24,['#9a4dff','#dcf34a','#fff'],7)}});
  if(hope){$('reels').classList.remove('reels-dim');lit.forEach(e=>e.classList.remove('live'));if(wheels>wasWheels){shake(12,700);coins(30)}else tone(260,0,.5,'sine',.12,130)}
  // a treat or a fetch stops everything for its own moment before the next reel
  for(let y=0;y<3;y++)if(g[r][y].s=='T'){lock();await treatMoment(cell(r,y),quick)}
  for(let y=0;y<3;y++)if(g[r][y].s=='F'&&(r<4||dogs)){lock();await fetchMoment(cell(r,y),r,quick,dogs);if(r<4)hunt=true}
  if(r<4&&!hunt&&!skippable)unlock()}
}
// TREAT!: the symbol shakes, bones rain around it, then a prize on the board grows
async function treatMoment(e,quick){const u=boost(mults(),mode=='free'),[x,y,w]=mid(e),T=quick?900:1300;e.classList.add('live','treatfx');say('TREAT!');snd.treat();sydJump();bark(1.15,.05,.25);shake(9,T);burst(x,y,40,['#f2b26b','#fff3dc','#ffc928'],8);
 const bone=()=>add({x:x+(Math.random()-.5)*w*3.2,y:y-w*(1.6+Math.random()),vx:(Math.random()-.5)*2,vy:1+Math.random()*3,g:.22,d:.011,s:w*(.13+Math.random()*.1),c:'#f2b26b',k:4});
 for(let i=0;i<8;i++)bone();const rain=setInterval(()=>{bone();bone();if(Math.random()<.4)noise(0,.05,1900+Math.random()*1200,.13)},55);await wait(T*.55);snd.treat();shake(7,T*.45);await wait(T*.45);clearInterval(rain);
 if(u){say(`${prizeName(u.i)} is now ×${u.to}!`);await showBoost(u,[x,y]);await wait(quick?120:220)}e.classList.remove('live','treatfx')}
// FETCH!: tennis balls fly and Sydney barks, then the rest of the reels drop slowly
async function fetchMoment(e,r,quick,dogs){const last=r==4,T=last?900:quick?1000:1600,[x,y]=mid(e);e.classList.add('live','fetchfx');say('FETCH!');sydJump();[0,.17,.42].forEach((t,i)=>bark(1+i*.07,t,.34));shake(10,T);
 const balls=n=>{for(let i=0;i<n;i++){const a=Math.random()*6.3,v=4+Math.random()*9;add({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-4,g:.3,d:.014,s:7+Math.random()*7,c:'#dcf34a',k:5})}};balls(16);snd.pock();const more=setInterval(()=>{balls(5);snd.pock(1+Math.random()*.4);const m=document.createElement('i');m.className='ring';e.append(m);setTimeout(()=>m.remove(),650)},300);
 await wait(T*.6);if(!last)bark(1.2,0,.3);await wait(T*.4);clearInterval(more);e.classList.remove('fetchfx');if(last)e.classList.remove('live')}
const LCOL=['#dcf34a','#ff7043','#ff9dbb','#59d0ff','#ffc928','#8fe0a8'];
// line wins: returns the total in cents
function lineWins(g){let sum=0;const won=[];for(const L of LINES){const[p,n]=lineWin(g.map((c,r)=>c[L[r]].s));if(p){sum+=p*K*bet/LINES.length;won.push([L,n])}}return{sum:round(sum),won}}
function drawLines(won){$('reels').classList.add('reels-dim');for(const[L,n]of won)for(let r=0;r<n;r++)cell(r,+L[r]).classList.add('win');
 $('reels').insertAdjacentHTML('beforeend',`<svg class="lines" viewBox="0 0 500 300" preserveAspectRatio="none">${won.slice(0,12).map(([L,n],j)=>{const p=[...L].slice(0,n).map((y,r)=>`${50+r*100},${50+y*100+(j%3-1)*7}`).join(' ');return`<polyline points="${p}" fill="none" stroke="#0b1645" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/><polyline points="${p}" fill="none" stroke="${LCOL[j%6]}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`}).join('')}</svg>`);const e=document.querySelector('.lines');calmAnim(e,[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.7},{opacity:0}],{duration:1700}).then(()=>e.remove())}
const sydJump=()=>{const s=$('syd');s.classList.remove('jump');s.offsetWidth;s.classList.add('jump')};$('syd').addEventListener('animationend',e=>e.animationName=='jump'&&$('syd').classList.remove('jump'));

const prizeName=i=>BOARD[i][0]?cap(BOARD[i][0]):short(BOARD[i][1]*bet);

// the full amount runs back down and stays under the Sydney that fetched it, adding up if there is more than one
async function bringBack(e,v,X,Y,after){const was=+e.dataset.won||0;e.dataset.won=was+v;await wait(after);const[x,y,w]=mid(e),f=document.createElement('div');f.className='fly cashfly';f.textContent=short(v);f.style.left=X+'px';f.style.top=Y+'px';document.body.append(f);
 await calmAnim(f,[{transform:'translate(-50%,-50%) scale(1.15)'},{transform:`translate(-50%,-50%) translate(${x-X}px,${y+w*.32-Y}px) scale(.8)`}],{duration:360,easing:'ease-in'});f.remove();
 let b=e.querySelector('.won');if(!b){b=document.createElement('b');b.className='won';e.append(b);e.classList.add('paid')}const t=short(+e.dataset.won);b.textContent=t;b.style.setProperty('--f',Math.min(.2,1.02/t.length));calmAnim(b,[{transform:'scale(1.6)'},{transform:'none'}],{duration:220});snd.pock(1.3);burst(x,y+w*.32,12,['#dcf34a','#fff'],4)}

/* ---------- fetch: each Sydney brings prizes off the board ---------- */
async function fetchShow(plan,start,pre){
 lock();let sum=start,n=0,meter=1;const m=$('meter');$('reels').classList.add('reels-dim');document.querySelectorAll('.win').forEach(e=>e.classList.remove('win'));
 const Fs=[];G.forEach((col,r)=>col.forEach((c,y)=>c.s=='F'&&Fs.push(cell(r,y))));Fs.forEach(e=>e.classList.add('live'));$('bar').className='';$('bar').textContent=plan.F>1?'Double FETCH! Every Sydney goes twice':'FETCH!';
 [0,.17,.4].forEach((t,i)=>bark(1+i*.06,t,.34));sydJump();shake(7,420);Fs.forEach(e=>{const[x,y]=mid(e);burst(x,y,50,['#dcf34a','#fff','#ffc928'],9)});await wait(550);
 for(const s of plan.steps){const e=cell(s.r,s.y),col=BAND[s.c];e.classList.add('live');
  if(plan.F>1&&s==plan.steps[plan.dogs]){$('bar').textContent='Second trip!';bark(1.1,0,.3);sydJump();await wait(450)}
  if(s.up){meter=s.meter;m.textContent=`Prizes ×${meter}`;m.classList.add('on');calmAnim(m,[{transform:'scale(2.2)'},{transform:'scale(.9)'},{transform:'none'}],{duration:420});snd.up(meter);$('bar').textContent=`Green Sydney: every prize ×${meter}`;const[x,y]=mid(e);burst(x,y,40,['#22b45a','#dcf34a','#fff'],8);await wait(620)}
  else if(s.c=='purple'){$('bar').textContent=`Purple Sydney: ${s.got.length} prizes!`;await wait(260)}
  else if(s.c=='gold'){$('bar').textContent='Gold Sydney: a sure jackpot!';snd.tense(.8);await wait(700)}
  // a light races around the board, slows down and locks onto the prize, then Sydney runs for it
  const rain=s.got.length>1,gold=s.c=='gold',pool=gold?[0,1,2,3,4]:BOARD.map((_,i)=>i);
  for(const[j,p]of s.got.entries()){
   const hops=gold?15:n>6?5:j?6:n<1?13:n<4?10:8,slowest=gold?430:n>6?180:j?210:n<1?360:280;$('board').classList.add('picking');let last=-1;
   for(let h=0;h<hops;h++){const end=h==hops-1;let i=p.i;if(!end)do i=pool[int(pool.length)];while(i==last||h==hops-2&&i==p.i);last=i;const e=pz(i);e.classList.add('look');snd.tick(h*1.5);await wait(55+(slowest-55)*(h/(hops-1))**2.4);if(!end)e.classList.remove('look')}
   // locked on
   const el=pz(p.i),jack=!!BOARD[p.i][0];el.classList.add('lock');snd.up(jack?4:1);if(jack){say(`The ${cap(BOARD[p.i][0])}!`);snd.tense(.6);shake(5,500)}await wait(jack?750:j?260:430);el.classList.remove('look','lock');
   {const[x,y]=mid(e),[X,Y]=mid(el),f=document.createElement('div');f.className='fly';f.innerHTML=svg(ball(col));f.style.left=x+'px';f.style.top=y+'px';document.body.append(f);bark(1.15+j*.05,0,.2);
   const tr=calm?0:setInterval(()=>{const[a,b]=mid(f);add({x:a,y:b,vx:0,vy:0,g:0,d:.06,s:7,c:col})},22);await calmAnim(f,[{transform:'scale(.7)'},{transform:`translate(${(X-x)*.55+(j%2?40:-40)}px,${(Y-y)*.6}px) scale(1.5) rotate(300deg)`,offset:.5},{transform:`translate(${X-x}px,${Y-y}px) scale(.9) rotate(620deg)`}],{duration:430,easing:'ease-in'});clearInterval(tr);f.remove();
   const v=p.v*bet,g=document.createElement('div');$('board').classList.remove('picking');el.classList.add('hit');snd.pock();snd.got(n++);burst(X,Y,jack?60:20,[col,'#fff','#ffc928'],jack?10:6);if(jack){shake(6,350);if(p.i<4)coins(70);snd.fan()}
   g.className='gain';g.innerHTML=p.m*p.meter>1?`<small>${[short(worth(p.i)),...[p.m,p.meter].filter(x=>x>1)].join(' × ')}</small>${short(v)}`:short(v);const b=$('board').getBoundingClientRect();g.style.left=Math.max(52,Math.min(b.width-52,X-b.x))+'px';g.style.top=Y-b.y+'px';$('board').append(g);calmAnim(g,[{transform:'scale(.4)'},{transform:'scale(1.25)',offset:.15},{transform:'none',offset:.25},{transform:'translateY(-6px)',opacity:1,offset:.8},{transform:'translateY(-22px)',opacity:0}],{duration:1300}).then(()=>g.remove());if(calm)setTimeout(()=>g.remove(),1200);
   const from=sum;sum+=v;count($('info'),from,sum,300,pre);setTimeout(()=>el.classList.remove('hit'),650);bringBack(e,v,X,Y,jack?620:380);await wait(jack?1100:j<s.got.length-1?340:480)}}
  await wait(rain?420:300);e.classList.remove('live')}
 Fs.forEach(e=>e.classList.remove('live'));await wait(450);m.classList.remove('on');$('reels').classList.remove('reels-dim');$('info').textContent=pre+money(sum);return plan.win*bet}

/* ---------- a spin ---------- */
let mode='base';
function ui(){tellLobby();{const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('bar').textContent==POOR)$('bar').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=skippable?'Skip':'Spin';
 $('bets').innerHTML=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');
 $('cash').disabled=busy||!bal;$('dep').disabled=busy;if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!skippable&&(busy||bal<bet)}
const POOR='Deposit or pick a smaller bet',say=t=>{$('bar').className='';$('bar').textContent=t};
async function spin(){
 if(busy||bal<bet)return;busy=true;skip=false;skippable=true;bal-=bet;tellEvent('spin');$('info').textContent='';say('');ui();
 force||=lucky(.034,()=>({O:3}));const g=deal('base',force||{}),fw=force?.w;force=null;await spinReels(g);
 let total=0;const L=lineWins(g),T=symCount(g,'T'),wheels=symCount(g,'O')>2,willFetch=symCount(g,'F')&&symCount(g,'D');if(wheels||willFetch)lock();else if(!skippable)unlock();
 if(L.won.length){total=L.sum;bal+=total;ui();drawLines(L.won);snd.line(L.won.length);$('info').textContent='Win '+money(total);say(L.won.length>1?L.won.length+' lines':'Winner!');if(wheels||willFetch)await wait(700)}
 const plan=fetchPlan(g,mults());
 if(plan){const w=round(await fetchShow(plan,0,'Fetched '));bal+=w;total+=w;ui();if(w>=bet*10)await bigWin(w);$('info').textContent=(total>w?'Win ':'Fetched ')+money(total);lock();await newBoard()}
 if(wheels){total+=await wheelBonus(fw);$('info').textContent='Won '+money(total)}
 if(L.sum>=bet*10&&!plan&&!wheels)await bigWin(L.sum);
 const dogs=symCount(g,'D');say(total>=bet*10?'Good dog!':total?plan?'Good dog!':$('bar').textContent||'Nice one':T?'The board is worth more now':dogs?'Sydney needs a FETCH! on reel 1 or 5':'Ready when you are');
 skippable=false;skip=false;busy=false;ui()}
async function newBoard(){boards[cred+'|'+den]=fresh();await wait(250);view=[...mults()];drawBoard();[...$('board').children].forEach((e,i)=>calmAnim(e,[{transform:'rotateX(90deg)'},{transform:'none'}],{duration:260,delay:i*28,fill:'backwards'}));view.forEach((v,i)=>v>1&&pz(i).classList.add('up'));noise(0,.25,1800,.12);await wait(520);document.querySelectorAll('.up').forEach(e=>e.classList.remove('up'))}
async function bigWin(amt){const x=amt/bet,b=$('bigw');b.children[0].textContent=x>=100?'Grand slam!':x>=50?'Championship win!':x>=25?'Huge win!':'Big win!';b.style.display='grid';lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);snd.fan();coins(x>=50?120:60);shake(8,600);sydJump();[0,.2,.4].forEach(t=>bark(1.1,t,.25));
 calmAnim(b.children[0],[{transform:'scale(.2) rotate(-6deg)'},{transform:'scale(1.12) rotate(2deg)'},{transform:'none'}],{duration:460});
 await Promise.all([count(b.children[1],0,amt,Math.min(4500,1300+x*25)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){burst(W*(.2+Math.random()*.6),H*(.3+Math.random()*.4),44,['#dcf34a','#ff7043','#fff','#59d0ff'],12);await pause(450)}})()]);await wait(skip?250:900);b.style.display='none';lock()}

/* ---------- cards ---------- */
const open=html=>{const o=$('over');o.innerHTML=`<div class="card">${html}</div>`;o.style.display='grid';o.scrollTop=0;calmAnim(o.firstChild,[{transform:'scale(.6)',opacity:0},{transform:'scale(1.04)',opacity:1},{transform:'none'}],{duration:300});return o},close=()=>$('over').style.display='none';
const popup=(html,label)=>new Promise(r=>{open(html+`<button id="ok">${label}</button>`);$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;close();r()}});

/* ---------- the wheel ---------- */
const WC={treat:'#8a4b17',free:['#2458d8','#22934d','#7a35d6','#c2410c'],GRAND:'#ffc928'};
function wheelSVG(used){const n=WHEEL.length,d=360/n,P=(r,a)=>`${(r*Math.sin(a*Math.PI/180)).toFixed(2)} ${(-r*Math.cos(a*Math.PI/180)).toFixed(2)}`;let k=0;
 const slice=(s,i)=>{const f=s[0]=='free'?WC.free[k++]:WC[s[0]],T=(t,y,z,b)=>`<text y="${y}" font-family="${b?'Bowlby':'Barlow'}" font-weight="${b?400:800}" font-size="${z}">${t}</text>`,g=short(worth(0))+(view[0]>1?' ×'+view[0]:''),
   t=s[0]=='treat'?T('Treat!',-66,11.5,1)+T('boosts',-54,11):s[0]=='free'?T(freeGames(s),-62,23,1)+T('free',-51,10.5)+T('games',-41.5,10):T('Grand',-66,12,1)+T(g,-53,g.length>7?9.5:12);
  return`<g opacity="${used.has(i)?.28:1}"><path d="M0 0L${P(100,i*d)}A100 100 0 0 1 ${P(100,(i+1)*d)}Z" fill="${f}" stroke="#f4f8ff" stroke-width="1.6"/><g transform="rotate(${(i+.5)*d})" text-anchor="middle" fill="${s[0]=='GRAND'?INK:'#fff'}">${t}</g></g>`};
 return`<svg viewBox="-114 -120 228 234"><circle r="110" fill="#0b1645"/><circle r="105" fill="#dcf34a"/><g id="rot">${WHEEL.map(slice).join('')}</g><circle r="27" fill="#f4f8ff" stroke="#0b1645" stroke-width="3"/><image href="dog.webp" x="-22" y="-22" width="44" height="45"/><path id="tick" d="M-9-118H9L0-92Z" fill="#ff7043" stroke="#0b1645" stroke-width="3" stroke-linejoin="round"/></svg>`}
async function wheelVisit(title,fw){ // returns {games, grand}
 const o=$('wheelr'),plan=wheelPlan(mults(),fw),used=new Set(),d=360/WHEEL.length,go=$('go'),out={games:0,grand:0};let a=0;music('wheel');o.querySelector('h2').textContent=title;$('wres').textContent='Treats boost the board and spin again';$('wh').innerHTML=wheelSVG(used);o.style.display='grid';calmAnim($('wh'),[{transform:'scale(.3) rotate(-60deg)',opacity:0},{transform:'none',opacity:1}],{duration:420});
 for(const[n,s]of plan.entries()){
  go.disabled=false;go.textContent=n?'Spin again':'Spin the wheel';o.focus({preventScroll:true});const seen=performance.now(),rot=$('rot'),set=x=>rot.setAttribute('transform',`rotate(${x.toFixed(2)})`);const idle=calm?0:setInterval(()=>set(a+=.35),30);await new Promise(r=>go.onclick=()=>performance.now()-seen>600&&r());clearInterval(idle);go.disabled=true;$('wres').textContent='';
  const from=a,end=a+1440+(((-(s.at+.5)*d-a)%360)+360)%360+(Math.random()-.5)*d*.6,t0=performance.now(),D=calm?1:4600;let seg=Math.floor(a/d);noise(0,.6,500,.3,2600);
  await new Promise(r=>{const f=()=>{const p=Math.min(1,(performance.now()-t0)/D),x=from+(end-from)*(1-(1-p)**4);set(x);const q=Math.floor(x/d);if(q!=seg){seg=q;snd.tick(4);if(!calm)$('tick').animate([{transform:'rotate(-12deg)'},{transform:'none'}],{duration:100})}p<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)});a=end;
  const[wx,wy,,wh]=mid($('wh'));burst(wx,wy-wh*.36,70,['#dcf34a','#ff7043','#fff'],10);
  if(s.k=='treat'){snd.treat();bark(1.1);$('wres').textContent=`Treat! ${s.ups.length} prizes boosted`;await wait(400);for(const u of s.ups){await showBoost(u,[wx,wy-wh*.3]);await wait(260)}used.add(s.at);$('wh').innerHTML=wheelSVG(used);$('rot').setAttribute('transform',`rotate(${a.toFixed(2)})`);await wait(200)}
  if(s.k=='free'){out.games+=s.n;snd.fan();coins(50);$('wres').textContent=`${s.n} free games!`;await wait(1100)}
  if(s.k=='GRAND'){out.grand=s.v;snd.fan();coins(120);shake(14,900);$('wres').textContent='Grand!';await wait(1200)}}
 o.style.display='none';music();return out}
async function wheelBonus(fw){
 lock();G.forEach((col,r)=>col.forEach((c,y)=>{if(c.s=='O'){const e=cell(r,y),[x,yy]=mid(e);e.classList.add('live');burst(x,yy,40,['#dcf34a','#fff','#9a4dff'],8)}}));say('The wheel!');snd.fan();sydJump();await wait(1300);document.querySelectorAll('.live').forEach(e=>e.classList.remove('live'));
 const v=await wheelVisit('Spin for free games',fw);let win=0;
 if(v.grand){win=await boost2(round(v.grand*bet),{money,tone,coins});bal+=win;ui();await bigWin(win);await popup(`<h2>Grand jackpot!</h2><div class="huge">${money(win)}</div>${boostNote()}`,'Collect')}
 else{await popup(`<h2>${v.games} free games</h2><p>Boosts stay on the board for every free game, even after Sydney fetches a prize.</p><p>Two wheels bring the wheel back.</p>`,'Play');
  let left=v.games,played=0,sum=0,extra=0;mode='free';music('free');$('info').textContent='Bonus '+money(0);
  while(left&&played<MAXFREE){left--;played++;$('bar').className='hud';$('bar').innerHTML=`<span>Free game <b>${played}</b></span><span><b>${left}</b> left</span>`;
   const g=deal('free');skip=false;skippable=true;ui();await spinReels(g,true);const L=lineWins(g),again=symCount(g,'O')>1,f=symCount(g,'F')&&symCount(g,'D');if(again||f)lock();else if(!skippable)unlock();
   if(L.won.length){const a=sum;sum+=L.sum;drawLines(L.won);snd.line(L.won.length);count($('info'),a,sum,300,'Bonus ');await(skippable?pause(750):wait(650))}
   const plan=fetchPlan(g,mults());if(plan)sum+=round(await fetchShow(plan,sum,'Bonus '));
   if(again){lock();music();say('Two wheels! Spin again');snd.fan();await wait(900);const w=await wheelVisit('The wheel is back');if(w.grand){extra+=w.grand;const a=sum;sum+=round(w.grand*bet);await count($('info'),a,sum,900,'Bonus ')}left+=Math.min(w.games,MAXFREE-played-left);music('free')}
   if(skippable)await pause(L.won.length?150:330);else await wait(200)}
  mode='base';music();lock();const low=sum<least()*bet;win=await boost2(Math.max(sum,least()*bet),{money,tone,coins});bal+=win;ui();$('info').textContent='Bonus '+money(win);if(win>=bet*10)await bigWin(win);
  await popup(`<h2>Game, set, treat</h2><p>${played} free games brought back</p><div class="huge">${money(win)}</div>${boostNote()}${low?`<p>Topped up from ${money(sum)} to the bonus minimum.</p>`:''}`,'Collect')}
 $('info').textContent='Won '+money(win);await newBoard();return win}

/* ---------- controls ---------- */
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred;syncBoard();}ui()};
$('den').onclick=()=>{if(busy)return;
 open(`<h2>Coin size</h2><p>Bets, prizes, bonuses and jackpots all scale together. Each bet keeps its own boosts.</p><div class="dens">${DENS.map(d=>`<button data-d="${d}" class="${d==den?'on':''}"><b>${coinText(d)}</b><span>Bets ${coinText(BETS[0]*d)} to ${coinText(BETS.at(-1)*d)}<br>Grand ${short(JP.GRAND*BETS[0]*d)} to ${short(JP.GRAND*BETS.at(-1)*d)}</span></button>`).join('')}</div><button id="no" class="alt">Close</button>`);$('no').onclick=close;
 $('over').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{den=+b.dataset.d;bet=cred*den;close();$('info').textContent='';syncBoard();ui();say(bal<bet?POOR:`Playing ${coinText(den)} coins`)})};
$('bets').onclick=e=>{const b=+e.target.dataset.b;if(b&&!busy){cred=b;bet=cred*den;syncBoard();ui()}};
const press=()=>skippable?hurry():spin();$('spin').onclick=press;
/* Space and Enter play the game whatever was clicked last. Buttons never keep focus, because a browser
   can swallow keys sent to a focused button once it is switched off (as it is during bonuses). */
const isUp=id=>$(id)&&!['','none'].includes($(id).style.display);
function playKey(){if(isUp('over')){$('ok')?.click();return}if(isUp('wheelr')){$('go').click();return}if(!$('spin').disabled)press()}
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
 const go=()=>{const c=Math.round(dollars('amt')/DENOM);const no=depositProblem(c);if(no){$('err').textContent=no;return}bal+=c;tellEvent('deposit',c);close();ui();say('Ready when you are');bark(1.1,.05,.25)};$('put').onclick=go;$('no').onclick=close;$('amt').onkeydown=e=>{if(e.key=='Enter')go()};$('amt').focus()};
$('mute').onclick=()=>{muted=!muted;$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};
$('syd').onclick=()=>{bark(1+Math.random()*.2);sydJump()};
const who=(a,b,t,c)=>`<div class="who"><i ${c?`style="--b:${c}"`:''}>${a}</i><div><b>${b}</b><br>${t}</div></div>`;
$('help').onclick=()=>popup(`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 30 lines. The WILD ball fills in on the middle three reels.</p>
 ${who(ART.F,'FETCH!','On reel 1 or 5. Every Sydney on the reels runs up to the board. Two FETCH! symbols send them all twice.','#c2410c')}
 ${who(dogArt('blue'),'Blue Sydney','Fetches one prize.',BAND.blue)}${who(dogArt('green'),'Green Sydney','Multiplies every prize in this fetch, up to ×5, and brings one too.',BAND.green)}${who(dogArt('purple'),'Purple Sydney','Brings 2 to 5 prizes.',BAND.purple)}${who(dogArt('gold'),'Gold Sydney','Always brings a jackpot.',BAND.gold)}
 ${who(ART.T,'TREAT!','On reel 1 or 5. Boosts a prize by 1 to 5. Cash prizes and the Mini go up to ×10, bigger jackpots to ×5. Boosts stay until Sydney fetches, then the board resets.','#6b3a12')}
 ${who(ART.O,'WHEEL','One each on reels 1, 3 and 5 spins the wheel: five treats that boost the board and spin again, 5 to 12 free games, or the Grand.','#5b21b6')}
 <p class="l">A prize pays the amount shown times the multiplier above it. What each Sydney brought back stays under that Sydney. Smaller prizes come up more often than bigger ones, and the wheel’s slices aren’t equally likely.</p><h2 style="font-size:20px">Pays per line, × bet</h2><div class="ptab"><span></span><b>3</b><b>4</b><b>5</b>${Object.entries(PAY).map(([k,p])=>symArt({s:k})+p.slice(1).map(x=>`<span>${(x*K/LINES.length).toFixed(2)}</span>`).join('')).join('')}</div><p>Built to pay back about 96% over time. Play money only.</p>`,'Got it');
show();syncBoard();ui();
}
