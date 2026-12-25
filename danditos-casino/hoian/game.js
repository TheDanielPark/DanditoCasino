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
 land:(n,c)=>{tone(1250+n*90,0,.16,'sine',.12);tone(1870+n*130,.03,.2,'sine',.07);if(c)[12,16,19].forEach((k,i)=>pluck(k,.05+i*.06,.13))},burst:()=>{for(let i=0;i<10;i++)tone(1500+Math.random()*2600,i*.035,.16,'triangle',.09);noise(0,.25,3200,.5,900);[0,4,7,12,16].forEach((k,i)=>pluck(k+7,.14+i*.06,.15))},beam:()=>{[0,2,4,7,9,12,14].forEach((k,i)=>pluck(k+7,i*.045,.12));noise(0,.45,1200,.15,5200)},pull:()=>{tone(300,0,.6,'sine',.18,1500);noise(0,.6,500,.2,3800)},gem:n=>[0,4,7].forEach((k,i)=>pluck(12+n*3+k,i*.06,.15)),reset:n=>{for(let i=0;i<n;i++)pluck(9+i*3,i*.07,.13)}};
// an original tune. -1 is a rest
const _=-1,TUNE=[9,_,_,7,9,_,12,_,14,_,12,9,7,_,_,_,4,_,7,9,_,7,4,2,4,_,_,_,_,_,_,_,14,_,_,12,14,_,16,_,19,_,16,14,12,_,9,_,12,_,14,12,9,_,7,4,7,_,_,_,_,_,_,_],BASS=[-3,_,_,_,4,_,_,_,-3,_,_,_,2,_,4,_];
function music(k){clearInterval(seq);seq=0;if(!k)return;let i=0;const ms=150;seq=setInterval(()=>{if(document.hidden||away)return;const n=TUNE[i%TUNE.length],b=BASS[i%BASS.length];if(n!=_)pluck(n+5,0,.07);if(b!=_)tone(st(b-7),0,.2,'triangle',.16);if(i%8==0)thud(0,.12);if(i%8==4)tick(0,.07);if(n!=_&&i%4==0)tone(st(n+5)*1.03,0,.12,'triangle',.03,st(n+5));i++},ms)}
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
const puff=(x,y,n=16,v=3)=>burst(x,y,n,['#fff','#ffe9a8','#ffd3e4'],v,{k:2,s:10,g:-.1,d:.03,up:1.5});

/* ---------- jackpots, each with three slots for pearls, and the three jars ---------- */
const JN=['GRAND','MAJOR','MAXI','MINOR','MINI'],jpEl=k=>$('jps').children[JN.indexOf(k)];
function drawJps(m){$('jps').innerHTML=JN.map(k=>`<div class="jp j${k}"><p><b>${cap(k)}</b><span>${short(JP[k]*bet)}</span></p><div class="slots">${[0,1,2].map(i=>`<i class="${m&&i<m[k]?'on':''}">${pearl('W')}</i>`).join('')}</div></div>`).join('');JN.forEach(k=>{const s=jpEl(k).querySelector('span');s.style.setProperty('--n',s.textContent.length)})}
const NAME={G:'Boost',B:'Collect',W:'Jackpot'},WHO={G:'Green jar',B:'Blue jar',W:'White jar'},HEX={P:'#ffc72e',G:'#8ff0b4',B:'#8fd3ff',W:'#f1e3ff'},full={G:0,B:0,W:0};
const bare=c=>c=='P'?coinArt:pearl(c),token=c=>pearl(c.c),coinTok=c=>{const t=short(round(c.v*bet));return`<div class="tok">${coinArt}<b style="--n:${t.length}">${t}</b></div>`};
$('pots').innerHTML=COLORS.map(c=>`<div class="pot p${c}">${jarArt(c)}<b>${NAME[c]}</b></div>`).join('');$('street').innerHTML=town();
const pot=c=>$('pots').children[COLORS.indexOf(c)],plump=c=>pot(c).style.setProperty('--g',(1+Math.min(8,full[c])*.03).toFixed(3));
async function jpHit(k){const e=jpEl(k),[x,y]=mid(e),n=JN.length-JN.indexOf(k);e.classList.add('hit');snd.fan();burst(x,y,30+n*20,['#ffcf3d','#fff','#ff6b4a'],7+n);if(n>1){coins(n*22);shake(4+n*2,600)}await wait(500+n*350);e.classList.remove('hit')}

/* ---------- reels ---------- */
let feat=null,G=[0,1,2,3,4].map(()=>[0,1,2].map(plain));
const reels=[...document.querySelectorAll('.reel')],strip=r=>reels[r].firstElementChild,cell=(r,y)=>strip(r).children[y];
const symArt=c=>ART[c.s]||`<b class="let l${c.s}">${c.s=='X'?10:c.s}</b>`;
const cellHTML=c=>`<div class="cell ${c.s} ${c.c?'c'+c.c:''}">${c.s=='C'?token(c):symArt(c)}</div>`,show=()=>G.forEach((col,r)=>strip(r).innerHTML=col.map(cellHTML).join(''));
const rnd=()=>Math.random()<.085?{s:'C',c:any(COLORS)}:plain();
// a reel loops until it is told to land, so each stop can react to what came before it
const LOOP=10;
function roll(r){const f=Array.from({length:LOOP},rnd);strip(r).innerHTML=[...f,...f.slice(0,4)].map(cellHTML).join('');return strip(r).animate([{transform:`translateY(calc(var(--ch)*-${LOOP}))`},{transform:'none'}],{duration:700,iterations:Infinity})}
function land(r,col,a,ms){const s=strip(r),at=LOOP*(1-(a.effect.getComputedTiming().progress||0)),k=Math.min(LOOP-1,Math.floor(at)),seen=[...s.children].slice(k,k+4).map(e=>e.outerHTML);a.cancel(); // carry on from exactly what is showing
 s.innerHTML=col.map(cellHTML).join('')+seen.join('');
 return anim(s,[{transform:`translateY(calc(var(--ch)*-${3+at-k}))`,easing:ms>500?'cubic-bezier(.25,.55,.5,1)':'cubic-bezier(.4,.5,.7,1)'},{transform:'translateY(calc(var(--ch)*.12))',offset:1-130/Math.max(ms,200)},{transform:'none'}],{duration:calm?1:ms}).then(()=>{while(s.children.length>3)s.lastChild.remove()})}
async function toss(html,[x,y],[X,Y],ms=300){const f=document.createElement('div');f.className='fly';f.innerHTML=html;f.style.left=x+'px';f.style.top=y+'px';document.body.append(f);await calmAnim(f,[{transform:'scale(1)'},{transform:`translate(${(X-x)*.5}px,${(Y-y)*.5-40}px) scale(1.4) rotate(170deg)`,offset:.5},{transform:`translate(${X-x}px,${Y-y}px) scale(.8) rotate(360deg)`}],{duration:ms,easing:'ease-in-out'});f.remove()}
async function spinReels(g,pops){
 document.querySelectorAll('.lines').forEach(e=>e.remove());$('reels').classList.remove('dim');G=g;const rolls=reels.map((_,r)=>roll(r));let n=0;const lit=[];
 for(let r=0;r<5;r++){const slow=n>=4&&n+(5-r)*3>=6;
  if(slow){lock();rolls[r].playbackRate=.3;reels[r].classList.add('tease');lit.forEach(e=>e.classList.add('live'));$('reels').classList.add('dim');say(n>5?`${n} pearls! A jar has to break`:`${n} pearls... 6 always break a jar`);const D=r==4?1500:950;snd.tense(D/1000);await wait(D)}
  else await pause(r?40:430);
  await land(r,g[r],rolls[r],slow?700:290);reels[r].classList.remove('tease');snd.stop(r);
  g[r].forEach((c,y)=>{if(!isCash(c))return;const e=cell(r,y),[x,yy]=mid(e);lit.push(e);snd.land(n++,c.c!='P');puff(x,yy,6,2);calmAnim(e.firstElementChild,[{transform:'scale(1.5,1.3)'},{transform:'scale(1.15,.8)'},{transform:'scale(.94,1.08)'},{transform:'none'}],{duration:340});
   if(c.c!='P'){full[c.c]++;toss(bare(c.c),[x,yy],mid(pot(c.c)),420).then(()=>{plump(c.c);calmAnim(pot(c.c),[{transform:'none'},{transform:'rotate(-5deg) scale(1.07)'},{transform:'rotate(4deg)'},{transform:'none'}],{duration:320})})}});
  if(slow){$('reels').classList.remove('dim');lit.forEach(e=>e.classList.remove('live'))}
  if(r<4&&!slow&&!skippable)unlock()}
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
 force||=lucky(.031,()=>({pops:shuffle([...COLORS]).slice(0,1+int(3))}));const{g,six,pops}=deal(force||{});force=null;await spinReels(g);
 const L=lineWins(g),go=six||pops.length>0;let total=L.sum;if(go)lock();else if(!skippable)unlock();
 if(L.sum){bal+=L.sum;ui();drawLines(L.won);snd.win(L.won.length);$('info').textContent='Win '+money(L.sum);say(L.won.length>1?L.won.length+' lines':'Winner!');if(go)await wait(800);if(L.sum>=bet*10)await bigWin(L.sum)}
 if(go)total+=await bonus(g,six,pops);
 const n=g.flat().filter(isCash).length;$('info').textContent=total?(go?'Won ':'Win ')+money(total):'';if(go)say('Tuyệt vời!');else if(!L.sum)say(n?`${n} pearl${n>1?'s':''} for the jars`:'Ready when you are');
 skippable=false;skip=false;busy=false;ui()}
async function bigWin(amt){const x=amt/bet,b=$('bigw');b.children[0].textContent=x>=250?'Treasure of Hội An!':x>=100?'Tuyệt vời!':x>=50?'Lucky lanterns!':x>=25?'Huge win!':'Big win!';b.style.display='grid';lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);snd.fan();coins(x>=50?120:60);shake(8,600);
 calmAnim(b.children[0],[{transform:'scale(.2) rotate(-6deg)'},{transform:'scale(1.12) rotate(2deg)'},{transform:'none'}],{duration:460});
 await Promise.all([count(b.children[1],0,amt,Math.min(4500,1300+x*20)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){burst(W*(.2+Math.random()*.6),H*(.3+Math.random()*.4),44,['#ffc72e','#ff5a4e','#fff','#59c9b9'],12);await pause(450)}})()]);await wait(skip?250:900);b.style.display='none';lock()}
const open=html=>{const o=$('over');o.innerHTML=`<div class="card">${html}</div>`;o.style.display='grid';o.scrollTop=0;calmAnim(o.firstChild,[{transform:'scale(.6)',opacity:0},{transform:'scale(1.04)',opacity:1},{transform:'none'}],{duration:300});return o},close=()=>$('over').style.display='none';
const popup=(html,label)=>new Promise(r=>{open(html+`<button id="ok">${label}</button>`);$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;close();r()}});
/* ---------- the bonus ---------- */
const boardEl=k=>$('steam').children[k],spot=(e,i,rows=3)=>{e.style.left=(i/rows|0)*20+'%';e.style.top=(i%rows)*100/rows+'%';e.style.width='20%';e.style.height=100/rows+'%'};
let els=[]; // what is on each table, by spot
const setVal=(e,v)=>{const b=e.querySelector('b'),t=short(round(v*bet));b.textContent=t;b.style.setProperty('--n',t.length)};
const bump=e=>calmAnim(e,[{transform:'none'},{transform:'scale(1.22)'},{transform:'none'}],{duration:240});
function put(k,i,html,rows,cls='',still){const e=document.createElement('div');e.className='pc '+cls;e.innerHTML=html;spot(e,i,rows);boardEl(k).append(e);els[k][i]=e;const[x,y]=mid(e);puff(x,y,7,2);calmAnim(e,still?[{transform:'scale(1.12,.86)'},{transform:'scale(.95,1.07)'},{transform:'none'}]:[{transform:'translateY(-60%) scale(.9,1.15)'},{transform:'scale(1.2,.75)',offset:.55},{transform:'scale(.94,1.08)'},{transform:'none'}],{duration:320});return e}
/* every empty spot is its own reel, and whatever it stops on is what stays. res gives what each spot lands on, done runs as it stops */
const REEL=13;
async function tumble(boards,rows,face,res,done){const all=[];boards.forEach((b,k)=>b.forEach((v,i)=>{if(v)return;const got=res(k,i),e=document.createElement('div');e.className='sp';spot(e,i,rows);e.innerHTML=`<div style="height:${REEL*100}%">${Array.from({length:REEL},(_,j)=>`<i style="height:${100/REEL}%">${j==0?got||'':j<REEL-1&&Math.random()<.36?face():''}</i>`).join('')}</div>`;boardEl(k).append(e);
 all.push(anim(e.firstChild,[{transform:`translateY(-${(REEL-1)/REEL*100}%)`,easing:'cubic-bezier(.25,.35,.55,1)'},{transform:`translateY(${13/REEL}%)`,offset:.86},{transform:'none'}],{duration:850+(i/rows|0)*190+(i%rows)*35}).then(()=>{e.remove();if(got){put(k,i,got,rows,'',1);done(k,i)}}))}));for(let i=0;i<9;i++)setTimeout(()=>tick(0,.07),i*100);await Promise.all(all)}
const addTo=(sum,v)=>{const a=sum.v;sum.v+=v;count($('info'),a,sum.v,280,'Bonus ')};
// the spins left, as lights that go out one by one
const hud=(f,max)=>{$('bar').className='hud';$('bar').innerHTML=`<span class="pips">${Array.from({length:max},(_,i)=>`<i class="${i<f.left?'on':''}"></i>`).join('')} <b>${f.left}</b> left</span><span class="act">${f.pops.map(c=>`<i>${bare(c)}</i>`).join('')}</span>`};
const list=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' and '+a.at(-1);
// a color only ever sets off its own color: the one that landed flies up to the match above the reels
async function sendUp(g,pops,art){for(const c of pops){const at=g.flatMap((col,r)=>col.map((x,y)=>[x,r,y])).filter(q=>q[0].c==c);if(!at.length)continue;await wait(250);await Promise.all(at.map(async([,r,y],n)=>{await wait(n*110);const e=cell(r,y);calmAnim(e.firstElementChild,[{transform:'none'},{transform:'scale(1.4)'},{transform:'none'}],{duration:300});await toss(art(c),mid(e),mid(pot(c)),520)}))}}
async function boilOver(g,pops,lines){await sendUp(g,pops,bare);for(const c of pops)calmAnim(pot(c),[...Array(13)].map((_,i)=>({transform:i%2?`rotate(-${2+i*.5}deg) scale(${1+i*.015})`:`rotate(${2+i*.5}deg)`})),{duration:1000});await wait(1050);
 for(const c of pops){const e=pot(c),[x,y]=mid(e);e.classList.add('popped');snd.burst();shake(11,500);burst(x,y,70,[HEX[c],'#fff','#ffd23c'],11,{k:3});puff(x,y,34,6);floatText(NAME[c]+'!',x,y+40,1);calmAnim(e,[{transform:'scale(1.4)'},{transform:'scale(.92)'},{transform:'none'}],{duration:380});say(lines(c));full[c]=0;plump(c);await wait(850)}
 document.querySelectorAll('.live').forEach(e=>e.classList.remove('live'))}
async function finish(sum,title,note,pic){await wait(600);music();const low=sum.v<least()*bet,win=await boost2(Math.max(sum.v,least()*bet),{money,tone,coins});bal+=win;ui();$('info').textContent='Bonus '+money(win);if(win>=bet*10)await bigWin(win);
 await popup(`<div class="pick">${pic}</div><h2>${title}</h2><p>${note}</p><div class="huge" style="--n:${money(win).length}">${money(win)}</div>${boostNote()}${low?`<p>Topped up from ${money(sum.v)} to the bonus minimum.</p>`:''}`,'Collect');
 document.documentElement.classList.remove('bonus','duo');document.querySelectorAll('.popped').forEach(e=>e.classList.remove('popped'));$('steam').innerHTML='';$('reels').classList.remove('dim');return win}
const TELL={G:'A green pearl raises every coin in its section, three reels wide or all five.',B:'A blue pearl collects the value of every coin on the reels and stays as a coin worth that whole total. The next blue pearl collects it too, so the more you land, the bigger they get.',W:'The reels grow to 6 rows. White pearls go under a jackpot’s name, and three under one name win it.'};
async function bonus(g,six,pops){
 lock();const sum={v:0};$('reels').classList.add('dim');g.forEach((c,r)=>c.forEach((x,y)=>isCash(x)&&cell(r,y).classList.add('live')));say(six?'Six pearls! A jar has to break':'A jar is cracking...');snd.tense(1);await boilOver(g,pops,c=>`${WHO[c]} breaks: ${NAME[c]}!`);
 const f=newBonus(pops),rows=f.rows;await popup(`<div class="pick">${pops.map(pearl).join('')}</div><h2>${list(pops.map(c=>NAME[c]))}</h2><p><b>3 spins.</b> Coins stay put, and anything that lands resets the spins to 3.</p><div class="l tl">${pops.map(c=>`<p><b style="background:${HEX[c]}">${NAME[c]}</b> ${TELL[c]}</p>`).join('')}</div>${rows>3?'<p>Fill all 30 spots to win the Grand.</p>':''}`,'Open them!');
 document.documentElement.classList.add('bonus');document.documentElement.classList.toggle('duo',rows>3);document.documentElement.classList.toggle('jack',rows>3);$('steam').innerHTML='<div class="board"></div>';$('steam').firstChild.style.setProperty('--r',rows);els=[[]];$('info').textContent='Bonus '+money(0);await wait(300);
 let n=0;for(let i=0;i<5*rows;i++)if(f.b[i]){put(0,i,coinTok(f.b[i]),rows);snd.land(n++%6);await wait(120)}await wait(350);music('free');
 while(f.left>0){hud(f,3);const before=[...f.b],meters={...f.meters},t=turn(f);skip=false;skippable=true;ui();let m=0;
  // coins show the value they landed with, then each pearl does its work
  const start=(i,c)=>{let v=c.v;for(const q of t.pearls)if(q.hits?.includes(i))v-=q.add;return v},coinAt=i=>t.coins.find(q=>q[0]==i)?.[1],pearlAt=i=>t.pearls.find(q=>q.i==i);
  await tumble([before],rows,()=>Math.random()<.7?coinArt:pearl(any(f.pops)),(k,i)=>{const c=coinAt(i),q=pearlAt(i);return c?coinTok({v:start(i,c)}):q&&pearl(q.c)},(k,i)=>{const q=pearlAt(i);snd.land(m++%7,q);if(q)els[0][i].classList.add('gem')});
  const got=t.coins.length+t.pearls.length;if(got){lock();await wait(420)}const spots=t.pearls.map(q=>els[0][q.i]);
  for(const[j,q]of t.pearls.entries()){const e=spots[j],[x,y]=mid(e);e.classList.add('live');
   if(q.c=='G')await boostShow(f,q,e);
   if(q.c=='W')await jackShow(f,q,e,sum);
   if(q.c=='B')await collectShow(f,q,e);
   e.classList.remove('live');
   if(q.coin){await calmAnim(e,[{transform:'none'},{transform:'scale(1.15) rotateY(90deg)'}],{duration:240,easing:'ease-in'});e.classList.remove('gem');e.innerHTML=coinTok(q.coin);pluck(16,0,.15);const[X,Y]=mid(e);burst(X,Y,20,['#ffc72e','#fff'],6);await calmAnim(e,[{transform:'rotateY(-90deg)'},{transform:'scale(1.12)'},{transform:'none'}],{duration:300});await wait(200)}
   else{await calmAnim(e,[{transform:'none',opacity:1},{transform:'scale(1.4)',opacity:0}],{duration:220});e.remove();els[0][q.i]=null}}
  if(t.full){say('Every spot is full! The Grand!');const v=round(JP.GRAND*bet);await jpHit('GRAND');addTo(sum,v);await wait(600)}
  if(got&&f.left>0){snd.reset(3);hud(f,3);await wait(260)}
  // a beat to look at the board. Skip moves it along
  if(!skippable)unlock();await pause(800)}
 lock();music();say('Counting your coins');await wait(500);let c=0;const all=f.b.map((x,i)=>[i,x]).filter(q=>q[1]);
 for(const[i,x]of all){const e=els[0][i],[X,Y]=mid(e),v=round(x.v*bet);e.classList.add('paid');bump(e);pluck(Math.min(26,4+c++),0,.13);floatText(short(v),X,Y,x.v>=5);addTo(sum,v);await wait(all.length>16?100:180)}
 const won=await finish(sum,'Treasure of the old town',`${f.played} spins, ${all.length} coins`,pearl(any(pops)));document.documentElement.classList.remove('jack');drawJps();return won}
// green: a beam lights its section and every coin in it grows
async function boostShow(f,q,e){const w=q.to-q.from+1,rows=f.rows,b=document.createElement('div');say(w>4?'Boost! All five reels':'Boost! Three reels');b.className='beam';b.style.cssText=`left:${q.from*20}%;width:${w*20}%`;boardEl(0).append(b);snd.beam();calmAnim(b,[{clipPath:'inset(0 50% 0 50%)'},{clipPath:'inset(0 0 0 0)'}],{duration:320});await wait(360);
 const add='+'+short(round(q.add*bet)),[x,y]=mid(e);floatText(add+' each',x,y-20,1);await wait(420);
 for(const[n,i]of q.hits.entries()){const c=els[0][i];if(!c)continue;setVal(c,f.b[i].v);bump(c);const[X,Y]=mid(c);burst(X,Y,12,['#8ff0b4','#fff','#ffc72e'],5);pluck(9+n%8*2,0,.12);await wait(70)}
 await wait(420);b.remove()}
// white: the pearl flies up and drops into a slot under a jackpot's name
async function jackShow(f,q,e,sum){say('Which jackpot?');const seq2=[];for(let i=0;i<9;i++)seq2.push(JN[int(5)]);seq2.push(q.name);for(const[i,k]of seq2.entries()){const j=jpEl(k);j.classList.add('look');snd.tick(i/10);await wait(60+i*i*3.2);j.classList.remove('look')}
 const j=jpEl(q.name),slot=j.querySelectorAll('.slots i')[q.at];j.classList.add('look');await toss(pearl('W'),mid(e),mid(slot),480);slot.classList.add('on');snd.gem(q.at);const[x,y]=mid(slot);burst(x,y,30,['#fff','#e6d3f5','#ffc72e'],7);say(q.at==2?`Three pearls! The ${cap(q.name)}!`:`${cap(q.name)}: ${q.at+1} of 3`);await wait(q.at==1?700:420);j.classList.remove('look');
 if(q.win){const v=round(q.win*bet);await jpHit(q.name);const[X,Y]=mid(j);floatText(short(v),X,Y+30,1);addTo(sum,v);await wait(900);j.querySelectorAll('.slots i').forEach(s=>s.classList.remove('on'))}}
// blue: every coin sends its value to the pearl, which then stays as a coin worth all of it. It is paid with the rest of the board at the end
async function collectShow(f,q,e){say('Collect!');const to=mid(e);snd.pull();const C=f.b.map((c,i)=>[i,c]).filter(c=>c[1]);await Promise.all(C.map(async([i,c],n)=>{await wait(n*35);const k=els[0][i];if(!k)return;bump(k);const g=document.createElement('div'),[x,y]=mid(k);g.className='gain fly2';g.textContent=short(round(c.v*bet));g.style.left=x+'px';g.style.top=y+'px';document.body.append(g);await calmAnim(g,[{transform:'none'},{transform:`translate(${(to[0]-x)*.3}px,${(to[1]-y)*.3-30}px) scale(1.15)`,offset:.35},{transform:`translate(${to[0]-x}px,${to[1]-y}px) scale(.4)`}],{duration:460,easing:'ease-in'});g.remove();pluck(7+n%10*2,0,.09)}));
 const v=round(q.sum*bet);q.coin.v=v/bet;burst(to[0],to[1],60,['#8fd3ff','#fff','#ffc72e'],10);shake(6,300);floatText(short(v),to[0],to[1],1);snd.win(5);say(`Collected ${money(v)}, and it stays!`);await wait(900)}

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
 const go=()=>{const c=Math.round(dollars('amt')/DENOM);const no=depositProblem(c);if(no){$('err').textContent=no;return}bal+=c;tellEvent('deposit',c);close();ui();say('Ready when you are');boing(.05)};$('put').onclick=go;$('no').onclick=close;$('amt').onkeydown=e=>{if(e.key=='Enter')go()};$('amt').focus()};
$('mute').onclick=()=>{muted=!muted;$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};
$('pots').onclick=e=>{const p=e.target.closest('.pot');if(p){boing();calmAnim(p,[{transform:'none'},{transform:'scale(1.1,.88)'},{transform:'none'}],{duration:260})}};
const who=(a,b,t,c)=>`<div class="who"><i ${c?`style="--b:${c}"`:''}>${a}</i><div><b>${b}</b><br>${t}</div></div>`;
$('help').onclick=()=>popup(`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 50 lines. The lotus is WILD on reels 2 to 5.</p>
 <p class="l">Pearls fly up to the jar of their color. Any pearl can break its jar and start the bonus, and more than one jar can break at once. Six or more pearls in one spin always break one. How full a jar looks is just for show and doesn’t change its chances.</p>
 ${who(pearl('G'),'Green jar: Boost',TELL.G,'#0b5138')}${who(pearl('B'),'Blue jar: Collect',TELL.B,'#143c78')}${who(pearl('W'),'White jar: Jackpot',TELL.W,'#48246e')}
 <h2 style="font-size:20px">The bonus</h2><p class="l">You get 3 spins, and only coins and the pearls you unlocked can land. Coins stay put. Anything that lands puts the spins back to 3, up to ${MAXPLAYED} spins. Coins are worth 0.25 to 5 × bet before boosts and collects. Everything on the board is added up and paid at the end.</p>
 <h2 style="font-size:20px">Jackpots, × bet</h2><div class="sz">${Object.entries(JP).map(([k,v])=>`<span>${cap(k)}</span><b>${v.toLocaleString('en-US')}</b>`).join('')}</div><p class="l">White pearls find the Mini most often and the Grand least. The Major and the Grand can each be won once per bonus.</p>
 <h2 style="font-size:20px">Pays per line, × bet</h2><div class="ptab"><span></span><b>3</b><b>4</b><b>5</b>${Object.entries(PAY).map(([k,p])=>symArt({s:k})+p.slice(1).map(x=>`<span>${(x*K/LINES.length).toFixed(2)}</span>`).join('')).join('')}</div><p>Every bonus pays at least ${least()} × bet. Built to pay back about 96% over time. Play money only.</p>`,'Got it');
show();drawJps();ui();
}

