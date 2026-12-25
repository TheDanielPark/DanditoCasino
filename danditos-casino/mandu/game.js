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
const deong=(t=0,v=.3)=>{tone(120,t,.22,'sine',v,62);noise(t,.04,500,v*.5)},deok=(t=0,v=.18)=>{noise(t,.05,2400,v);tone(620,t,.05,'triangle',v*.5,420)}; // the two sides of a janggu
const boing=(t=0,p=1,v=.2)=>tone(260*p,t,.2,'sine',v,520*p),popS=(t=0,v=.4)=>{tone(240,t,.09,'sine',v,980);noise(t,.07,1600,v*.8,500)},steamS=(d=.5,v=.2)=>noise(0,d,3400,v,6800);
const snd={stop:r=>deong(0,.12+r*.01),win:n=>[0,3,5,7,10,12].slice(0,2+Math.min(4,n)).forEach((k,i)=>pluck(k+7,i*.07,.13)),land:(n,c)=>{boing(0,1+n*.07);if(c)[12,15,19].forEach((k,i)=>pluck(k,.05+i*.06,.13))},
 join:a=>{for(let i=0;i<5;i++)tone(300+i*70,i*.11,.09,'triangle',.1,360+i*90)},merge:a=>{tone(180,0,.24,'sine',.26,420+a*25);noise(.04,.16,900,.16,2200);[0,5,7,12].slice(0,1+Math.min(3,a/3|0)).forEach((k,i)=>pluck(k+7,.16+i*.05,.14))},open:n=>{popS(0,.24);pluck(Math.min(26,5+n),.04,.13)},tick:(p=0)=>tone(760+p*500,0,.03,'square',.04),
 fan:()=>{[0,3,5,7,10,12,15,17,19].forEach((n,i)=>pluck(n+3,i*.09,.16));[0,.27,.54,.72].forEach(t=>deong(t,.25))},tense:d=>{for(let i=0;i<d*10;i++)i%3?deok(i/10,.07+i*.004):deong(i/10,.1+i*.006)},burst:()=>{popS(0,.5);steamS(.7,.3);[0,7,12,15,19].forEach((k,i)=>pluck(k+7,.1+i*.06,.15))},cash:()=>{for(let i=0;i<18;i++)tone(1700+Math.random()*1500,i*.05,.09,'triangle',.06)}};
// an original tune on a five note scale over a 12 beat janggu pattern. -1 is a rest
const _=-1,TUNE=[7,_,10,12,_,10,7,_,5,3,_,_,5,_,7,10,_,12,15,_,12,10,_,_,12,_,15,17,_,15,12,_,10,7,_,_,5,_,7,5,_,3,0,_,3,5,_,_],BASS=[0,_,_,-5,_,_,-2,_,_,-5,_,_];
function music(k){clearInterval(seq);seq=0;if(!k)return;let i=0;const ms=k=='roll'?96:128;seq=setInterval(()=>{if(document.hidden||away)return;const n=TUNE[i%48],b=BASS[i%12],q=i%12;if(n!=_&&k!='roll')pluck(n+5,0,.07);if(b!=_)tone(st(b-7),0,.2,'triangle',.15);if(q==0||q==6)deong(0,.13);if(q==3||q==5||q==8||q==9||q==11)deok(0,.06);i++},ms)}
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
const steam=(x,y,n=16,v=3)=>burst(x,y,n,['#fff','#ffe9d6','#f3d9ff'],v,{k:2,s:11,g:-.12,d:.028,up:1.5});

/* ---------- jackpots and the three small steamers ---------- */
const JN=['GRAND','MAJOR','MINOR','MINI'],jpEl=k=>$('jps').children[JN.indexOf(k)];
function drawJps(){$('jps').innerHTML=JN.map(k=>`<div class="jp j${k}"><b>${cap(k)}</b><span>${short(JP[k]*bet)}</span></div>`).join('');JN.forEach(k=>{const s=jpEl(k).querySelector('span');s.style.setProperty('--n',s.textContent.length)})}
async function jpHit(k){const e=jpEl(k),[x,y]=mid(e),n=JN.length-JN.indexOf(k);e.classList.add('hit');snd.fan();burst(x,y,30+n*20,['#ffcf3d','#fff','#ff6b4a'],7+n);if(n>1){coins(n*22);shake(4+n*2,600)}await wait(500+n*350);e.classList.remove('hit')}
const NAME={G:'Instant Win',R:'Both Steamers',B:'Repeat Win'},WHO={G:'Chive mandu',R:'Kimchi mandu',B:'Lucky pouch'},HEX={P:'#ffe3b8',G:'#a5e57c',R:'#ff8560',B:'#9ad8ff'},full={G:0,R:0,B:0};
$('pots').innerHTML=COLORS.map(c=>`<div class="pot p${c}"><div class="who1">${mandu(c)}</div><div class="bk">${basket}</div><b>${NAME[c]}</b></div>`).join('');$('street').innerHTML=market();
const pot=c=>$('pots').children[COLORS.indexOf(c)],plump=c=>pot(c).style.setProperty('--g',(1+Math.min(8,full[c])*.045).toFixed(3));

/* ---------- reels ---------- */
let feat=null,G=[0,1,2,3,4].map(()=>[0,1,2].map(plain));
const reels=[...document.querySelectorAll('.reel')],strip=r=>reels[r].firstElementChild,cell=(r,y)=>strip(r).children[y];
const cellHTML=c=>`<div class="cell ${c.s} ${c.c?'c'+c.c:''}">${symArt(c)}</div>`,show=()=>G.forEach((col,r)=>strip(r).innerHTML=col.map(cellHTML).join(''));
const rnd=()=>{const x=Math.random();return x<.08?{s:'M',c:'P'}:x<.115?{s:'M',c:any(COLORS)}:plain()};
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
  if(slow){lock();rolls[r].playbackRate=.3;reels[r].classList.add('tease');lit.forEach(e=>e.classList.add('live'));$('reels').classList.add('dim');say(n>5?`${n} mandu! Into the steamer`:`${n} mandu... 6 start the steamer`);const D=r==4?1500:950;snd.tense(D/1000);await wait(D)}
  else await pause(r?40:430);
  await land(r,g[r],rolls[r],slow?700:290);reels[r].classList.remove('tease');snd.stop(r);
  g[r].forEach((c,y)=>{if(!isMandu(c))return;const e=cell(r,y),[x,yy]=mid(e);lit.push(e);snd.land(n++,c.c!='P');steam(x,yy,6,2);calmAnim(e.firstElementChild,[{transform:'scale(1.5,1.3)'},{transform:'scale(1.15,.8)'},{transform:'scale(.94,1.08)'},{transform:'none'}],{duration:340});
   if(c.c!='P'){full[c.c]++;toss(mandu(c.c),[x,yy],mid(pot(c.c)),420).then(()=>{plump(c.c);calmAnim(pot(c.c),[{transform:'none'},{transform:'rotate(-5deg) scale(1.07)'},{transform:'rotate(4deg)'},{transform:'none'}],{duration:320})})}});
  if(slow){$('reels').classList.remove('dim');lit.forEach(e=>e.classList.remove('live'))}
  if(r<4&&!slow&&!skippable)unlock()}
}
function lineWins(g){let sum=0;const won=[];for(const L of LINES){const[p,n]=lineWin(g.map((c,r)=>c[L[r]].s));if(p){sum+=p*K*bet/LINES.length;won.push([L,n])}}return{sum:round(sum),won}}
const LCOL=['#ffcf3d','#ff6b4a','#9ad8ff','#a5e57c','#ff9dbb','#fff'];
function drawLines(won){$('reels').classList.add('dim');for(const[L,n]of won)for(let r=0;r<n;r++)cell(r,+L[r]).classList.add('win');
 $('reels').insertAdjacentHTML('beforeend',`<svg class="lines" viewBox="0 0 500 300" preserveAspectRatio="none">${won.slice(0,12).map(([L,n],j)=>{const p=[...L].slice(0,n).map((y,r)=>`${50+r*100},${50+y*100+(j%3-1)*7}`).join(' ');return`<polyline points="${p}" fill="none" stroke="${INK}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/><polyline points="${p}" fill="none" stroke="${LCOL[j%6]}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`}).join('')}</svg>`);const e=document.querySelector('.lines');calmAnim(e,[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.7},{opacity:0}],{duration:1700}).then(()=>e.remove())}
function floatText(t,x,y,big){const g=document.createElement('div');g.className='gain'+(big?' big':'');g.textContent=t;const w=t.length*(big?10:7);g.style.left=Math.max(w+4,Math.min(W-w-4,x))+'px';g.style.top=y+'px';document.body.append(g);calmAnim(g,[{transform:'scale(.4)'},{transform:'scale(1.25)',offset:.15},{transform:'none',offset:.25},{transform:'translateY(-8px)',opacity:1,offset:.75},{transform:'translateY(-28px)',opacity:0}],{duration:1100}).then(()=>g.remove());if(calm)setTimeout(()=>g.remove(),1100)}

/* ---------- a spin ---------- */
function ui(){tellLobby();{const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('bar').textContent==POOR)$('bar').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=skippable&&!waiting?'Skip':'Spin';
 $('bets').innerHTML=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');
 $('cash').disabled=busy||!bal;$('dep').disabled=busy;if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!waiting&&!skippable&&(busy||bal<bet)}
// a big mandu waits here until Spin (or the mandu itself) is pressed
let waiting=null;const askSpin=e=>new Promise(done=>{const t0=performance.now();waiting=()=>{if(performance.now()-t0<250)return;waiting=null;e.classList.remove('ready');e.onclick=null;ui();done()};e.onclick=()=>waiting?.();e.classList.add('ready');ui()});
const POOR='Deposit or pick a smaller bet',say=t=>{$('bar').className='';$('bar').textContent=t};
async function spin(){
 if(busy||bal<bet)return;busy=true;skip=false;skippable=true;bal-=bet;tellEvent('spin');$('info').textContent='';say('');ui();
 force||=lucky(.032,()=>Math.random()<.4?{n:6}:{pops:shuffle([...COLORS]).slice(0,1+int(3))});const{g,six,pops}=deal(force||{});force=null;await spinReels(g);
 const L=lineWins(g),go=six||pops.length>0;let total=L.sum;if(go)lock();else if(!skippable)unlock();
 if(L.sum){bal+=L.sum;ui();drawLines(L.won);snd.win(L.won.length);$('info').textContent='Win '+money(L.sum);say(L.won.length>1?L.won.length+' lines':'Winner!');if(go)await wait(800);if(L.sum>=bet*10)await bigWin(L.sum)}
 if(go)total+=await bonus(g,six,pops);
 const n=g.flat().filter(isMandu).length;$('info').textContent=total?(go?'Won ':'Win ')+money(total):'';if(go)say('So good!');else if(!L.sum)say(n>3?`${n} mandu. 6 start the steamer`:'Ready when you are');
 skippable=false;skip=false;busy=false;ui()}
async function bigWin(amt){const x=amt/bet,b=$('bigw');b.children[0].textContent=x>=250?'Mandu mountain!':x>=100?'Daebak!':x>=50?'Steaming hot!':x>=25?'Huge win!':'Big win!';b.style.display='grid';lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);snd.fan();coins(x>=50?120:60);shake(8,600);
 calmAnim(b.children[0],[{transform:'scale(.2) rotate(-6deg)'},{transform:'scale(1.12) rotate(2deg)'},{transform:'none'}],{duration:460});
 await Promise.all([count(b.children[1],0,amt,Math.min(4500,1300+x*20)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){burst(W*(.2+Math.random()*.6),H*(.3+Math.random()*.4),44,['#ffcf3d','#ff6b4a','#fff','#a5e57c'],12);await pause(450)}})()]);await wait(skip?250:900);b.style.display='none';lock()}
const open=html=>{const o=$('over');o.innerHTML=`<div class="card">${html}</div>`;o.style.display='grid';o.scrollTop=0;calmAnim(o.firstChild,[{transform:'scale(.6)',opacity:0},{transform:'scale(1.04)',opacity:1},{transform:'none'}],{duration:300});return o},close=()=>$('over').style.display='none';
const popup=(html,label)=>new Promise(r=>{open(html+`<button id="ok">${label}</button>`);$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;close();r()}});
/* ---------- the steamer bonus ---------- */
const TELL={G:'Green mandu pay the moment they land or grow, then again at the end.',R:'Two steamers play at once. A red mandu that lands on one jumps to the other too.',B:'At the end, a little one jumps on everything a blue mandu is part of. Each jump pays that prize again, 1 to 6 times.'};
// a color only ever sets off its own color: the one that landed flies up to the match above the reels
async function sendUp(g,pops,art){for(const c of pops){const at=g.flatMap((col,r)=>col.map((x,y)=>[x,r,y])).filter(q=>q[0].c==c);if(!at.length)continue;await wait(250);await Promise.all(at.map(async([,r,y],n)=>{await wait(n*110);const e=cell(r,y);calmAnim(e.firstElementChild,[{transform:'none'},{transform:'scale(1.4)'},{transform:'none'}],{duration:300});await toss(art(c),mid(e),mid(pot(c)),520)}))}}
const list=a=>a.length<2?a[0]:a.slice(0,-1).join(', ')+' and '+a.at(-1);
let pieces=[]; // what is on each steamer: key to element
const boardEl=k=>$('steam').children[k],place=(e,p)=>{e.style.left=p.r*20+'%';e.style.top=p.y*100/3+'%';e.style.width=p.w*20+'%';e.style.height=p.h*100/3+'%'};
const pieceArt=(p,b)=>area(p)<2?mandu(b[p.ids[0]]):bigMandu(p.w,p.h,p.c);
function mk(k,p,b){const e=document.createElement('div');e.className='pc'+(area(p)>1?' big':'')+(rolls(p)?' rl':'')+(p.h<2&&p.w>3?' row':'');e.innerHTML=`<div class="bd">${pieceArt(p,b)}</div>`;place(e,p);boardEl(k).append(e);return e}
/* neighbors that fill a rectangle light up and wiggle first, then slide together and pop up as one bigger mandu.
   Everything already on the steamer stays exactly where it is until then */
async function settle(f){for(const[k,b]of f.boards.entries()){const now=group(b),keep=new Set(now.map(p=>p.key)),next=new Map(),tiles=[];
  for(const q of pieces[k].values()){if(keep.has(q.p.key)){next.set(q.p.key,q);continue}if(now.some(p=>q.p.ids.every(i=>p.ids.includes(i)))){tiles.push({e:q.e,ids:q.p.ids});continue}
   q.e.remove();q.p.ids.forEach(i=>tiles.push({e:mk(k,one(i),b),ids:[i]}))}
  for(const p of now){if(next.has(p.key))continue;const parts=tiles.filter(t=>t.ids.every(i=>p.ids.includes(i))),a=area(p);if(a<2){next.set(p.key,{e:parts[0].e,p});continue}
   const big=rolls(p),box=boardEl(k).getBoundingClientRect(),X=box.x+box.width*(p.r+p.w/2)/5,Y=box.y+box.height*(p.y+p.h/2)/3,ring=document.createElement('div');ring.className='ring';place(ring,p);boardEl(k).append(ring);
   say(big?`A ${p.w} × ${p.h} is coming together...`:'Squeezing together...');parts.forEach(t=>t.e.classList.add('join'));snd.join(a);calmAnim(ring,[{opacity:0,transform:'scale(1.25)'},{opacity:1,transform:'none'}],{duration:260});await wait(big?900:560);
   await Promise.all(parts.map(t=>{const[x,y]=mid(t.e);t.e.classList.remove('join');return calmAnim(t.e,[{transform:'none'},{transform:'scale(1.08,.9)',offset:.25},{transform:`translate(${(X-x)*.55}px,${(Y-y)*.55}px) scale(.8)`}],{duration:big?460:340,easing:'ease-in'})}));parts.forEach(t=>t.e.remove());ring.remove();
   const e=mk(k,p,b);next.set(p.key,{e,p});snd.merge(a);steam(X,Y,12+a*3,3+a*.3);if(a>5)shake(2+a*.5,260);if(big)floatText(`${p.w} × ${p.h}`,X,Y,a>5);await calmAnim(e,[{transform:'scale(.6)'},{transform:'scale(1.18,.88)'},{transform:'scale(.93,1.08)'},{transform:'scale(1.03,.98)'},{transform:'none'}],{duration:460});await wait(big?380:170)}
  pieces[k]=next}}
const one=i=>({r:i/3|0,y:i%3,w:1,h:1,ids:[i],c:[]});
const find=(k,p)=>pieces[k].get(p.key).e;
const jpText=j=>`<em class="j${j}">${j}</em>`;
/* the rolling screen inside a big mandu: values stream past, slow down, and the last one is the prize */
async function rollIn(e,p,win,keep){const T=table(p),tag=x=>JP[x]?jpText(x):`<span>${short(value(x).x*bet)}</span>`,a=area(p),n=calm?2:20+a*2,L=[];let last=null;while(L.length<n){let x=any(T)[0],g=0;while(x==last&&g++<5)x=any(T)[0];L.push(x);last=x}
 const mine=win.jp||T.find(x=>typeof x[0]=='number'&&value(x[0]).x==win.x)[0];if(L.at(-1)==mine)L[L.length-1]=T.find(x=>x[0]!=mine)[0];L.push(mine);let nxt=any(T)[0];if(nxt==mine)nxt=T.find(x=>x[0]!=mine)[0];L.push(nxt);
 let w=e.querySelector('.win');if(!w){w=document.createElement('div');w.className='win';e.append(w)}const len=Math.max(...T.map(x=>JP[x[0]]?x[0].length:short(value(x[0]).x*bet).length));w.style.setProperty('--n',len);w.innerHTML=`<div class="rs">${L.map(x=>`<div>${tag(x)}</div>`).join('')}</div>`;e.classList.add('on');
 const s=w.firstChild,D=calm?1:1500+a*190,t0=performance.now(),ease=q=>1-(1-q)**3.2;let seg=0;
 await new Promise(r=>{const f=()=>{const q=Math.min(1,(performance.now()-t0)/D),x=ease(q)*n;s.style.transform=`translateY(${(-x*100/L.length).toFixed(3)}%)`;if(Math.floor(x+.5)!=seg){seg=Math.floor(x+.5);snd.tick(q)}q<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)});
 const[X,Y]=mid(w);w.classList.add('hit');snd.open(8+a);burst(X,Y,24+a*5,[HEX[p.c[0]||'P'],'#ffcf3d','#fff'],6+a*.3);if(a>5)shake(3+a*.4,300);if(win.jp){say(`The ${cap(win.jp)} jackpot!`);await jpHit(win.jp)}else await wait(260);
 if(!keep){await wait(250);e.classList.remove('on');w.remove()}}
const addTo=(sum,v)=>{const a=sum.v;sum.v+=v;count($('info'),a,sum.v,280,'Bonus ')};
const hud=f=>{$('bar').className='hud';$('bar').innerHTML=`<span><b>${f.left}</b> spin${f.left==1?'':'s'} left</span><span class="act">${f.pops.map(c=>`<i>${mandu(c)}</i>`).join('')}</span>`};
async function openBig(e,p,win,keep){const w=document.createElement('div');w.className='win';w.innerHTML='<div class="q">?</div>';e.append(w);say(`Press Spin to open the ${p.w} × ${p.h}`);await askSpin(e);say(`Rolling the ${p.w} × ${p.h}...`);await rollIn(e,p,win,keep)}
async function payGreen(f,sum){for(const o of instants(f)){const e=find(o.k,o.p),v=round(o.x*bet),[x,y]=mid(e);e.classList.add('live');say('Instant Win!');if(rolls(o.p))await openBig(e,o.p,o);else{popS();calmAnim(e.firstChild,[{transform:'none'},{transform:'scale(1.25,.8)'},{transform:'none'}],{duration:240})}steam(x,y,12);floatText(short(v),x,y,area(o.p)>3);snd.open(10);addTo(sum,v);await wait(420);e.classList.remove('live')}}
async function bonus(g,six,pops){
 lock();const sum={v:0},first=g.flat().map(c=>isMandu(c)?c.c:0);
 $('reels').classList.add('dim');g.forEach((c,r)=>c.forEach((x,y)=>isMandu(x)&&cell(r,y).classList.add('live')));say(six?'Six or more! The steamer is ready':'Something is about to pop...');snd.tense(1);if(!pops.length)snd.fan();
 await sendUp(g,pops,c=>mandu(c));
 for(const c of pops)calmAnim(pot(c),[...Array(13)].map((_,i)=>({transform:i%2?`rotate(-${3+i*.6}deg) scale(${1+i*.02})`:`rotate(${3+i*.6}deg)`})),{duration:1000});await wait(1050);
 for(const c of pops){const e=pot(c),[x,y]=mid(e);e.classList.add('popped');snd.burst();shake(11,500);burst(x,y,70,[HEX[c],'#fff','#ffcf3d'],11);steam(x,y,34,6);floatText(NAME[c]+'!',x,y+40,1);calmAnim(e,[{transform:'scale(1.5)'},{transform:'scale(.9)'},{transform:'none'}],{duration:380});say(`${WHO[c]} popped: ${NAME[c]}!`);full[c]=0;plump(c);await wait(850)}
 document.querySelectorAll('.live').forEach(e=>e.classList.remove('live'));
 const f=newBonus(first,pops);await popup(`<div class="pick">${(pops.length?pops:['P']).map(mandu).join('')}</div><h2>${pops.length?list(pops.map(c=>NAME[c])):'Steamer Bonus'}</h2><p><b>${f.left} spins.</b> Mandu stay put${pops.length?', and every colored one that lands adds a spin':''}.</p><div class="l tl">${pops.map(c=>`<p><b style="background:${HEX[c]}">${NAME[c]}</b> ${TELL[c]}</p>`).join('')}</div><p>Neighbors in a row, a stack or a block squeeze into the biggest mandu they can make. Four spots or more hold a rolling prize. Press Spin to open it.</p>`,'Steam them!');
 document.documentElement.classList.add('bonus');document.documentElement.classList.toggle('duo',f.boards.length>1);$('steam').innerHTML=f.boards.map(()=>'<div class="board"></div>').join('');pieces=f.boards.map(()=>new Map());$('info').textContent='Bonus '+money(0);steamS(1,.3);{const[x,y]=mid($('steam'));steam(x,y,50,9)}
 // the mandu that were showing first, then any extras thrown in to make six
 const base=f.boards.map(b=>b.map((c,i)=>f.add.includes(i)?0:c));base.forEach((b,k)=>b.forEach((c,i)=>{if(c){const p={r:i/3|0,y:i%3,w:1,h:1,ids:[i],c:[]},e=mk(k,p,b);pieces[k].set('x'+i,{e,p});calmAnim(e,[{transform:'scale(0)'},{transform:'scale(1.15,.9)'},{transform:'none'}],{duration:320,delay:i*25,fill:'backwards'})}}));await wait(750);
 if(f.add.length){say(`${f.add.length} more jump in to make six`);for(const i of f.add){f.boards.forEach((b,k)=>{const p={r:i/3|0,y:i%3,w:1,h:1,ids:[i],c:[]};drop(k,p,b)});snd.land(i%6);await wait(200)}await wait(250)}
 await settle(f);await payGreen(f,sum);music('free');
 while(f.left>0){hud(f);const before=f.boards.map(b=>[...b]),t=turn(f);skip=false;skippable=true;ui();await tumble(f,before,t);lock();
  const n=t.land.flat().length+t.copies.length;if(n){await wait(420);
   for(const[k,i]of t.copies){const p=one(i),q=boardEl(k).getBoundingClientRect(),src=[...pieces[1-k].values()].find(q=>q.p.ids.includes(i));say('It jumps to the other steamer!');await toss(mandu('R'),src?mid(src.e):mid(boardEl(1-k)),[q.x+q.width*(p.r+.5)/5,q.y+q.height*(p.y+.5)/3],520);touchdown(k,i,'R');await wait(260)}
   hud(f);await settle(f);await payGreen(f,sum);hud(f)}
  // a beat to look at the board. Skip moves it along
  unlock();await pause(850)}
 // everything opens, small ones first
 say(f.boards.every(b=>b.every(Boolean))?'A full steamer! Time to open them':'Time to open them all');music('roll');snd.fan();await wait(900);
 const all=ending(f),flat=all.filter(o=>!rolls(o.p)),big=all.filter(o=>rolls(o.p));
 for(const[n,o]of flat.entries()){const e=find(o.k,o.p),v=round(o.x*bet),[x,y]=mid(e);e.classList.add('paid');e.insertAdjacentHTML('beforeend',`<b class="val" style="--n:${short(v).length}">${short(v)}</b>`);snd.open(n);steam(x,y,8,2.5);calmAnim(e,[{transform:'scale(1.3,.75)'},{transform:'scale(.95,1.08)'},{transform:'none'}],{duration:240});o.v=v;addTo(sum,v);await wait(area(o.p)>1?230:flat.length>9?110:150)}
 if(big.length)await wait(350);
 for(const o of big){const e=find(o.k,o.p);e.classList.add('live');await openBig(e,o.p,o,true);e.classList.remove('live');e.classList.add('paid');const v=round(o.x*bet),[x,y]=mid(e);o.v=v;floatText(short(v),x,y,1);addTo(sum,v);await wait(650)}
 const blue=all.filter(o=>o.p.c.includes('B'));if(blue.length){await wait(400);say('Repeat Win! Here comes a little one...');await wait(500);for(const o of blue)await jumpShow(o,find(o.k,o.p),sum)}
 await wait(700);music();const low=sum.v<least()*bet,win=await boost2(Math.max(sum.v,least()*bet),{money,tone,coins});bal+=win;ui();$('info').textContent='Bonus '+money(win);if(win>=bet*10)await bigWin(win);
 await popup(`<div class="pick">${mandu(any(['P',...pops]))}</div><h2>Fresh from the steamer</h2><p>${f.played} spins, ${all.length} mandu opened</p><div class="huge" style="--n:${money(win).length}">${money(win)}</div>${boostNote()}${low?`<p>Topped up from ${money(sum.v)} to the bonus minimum.</p>`:''}`,'Collect');
 document.documentElement.classList.remove('bonus','duo');document.querySelectorAll('.popped').forEach(e=>e.classList.remove('popped'));$('steam').innerHTML='';$('reels').classList.remove('dim');return win}
function drop(k,p,b){const e=mk(k,p,b),[x,y]=mid(e);pieces[k].set('x'+p.ids[0]+'-'+uid++,{e,p});steam(x,y,7,2);calmAnim(e,[{transform:'translateY(-60%) scale(.9,1.15)'},{transform:'scale(1.2,.75)',offset:.55},{transform:'scale(.94,1.08)'},{transform:'none'}],{duration:330})}
// a mandu settles into its spot after its little reel stops on it
function touchdown(k,i,c){const p=one(i),e=mk(k,p,{[i]:c}),[x,y]=mid(e);pieces[k].set('x'+i+'-'+uid++,{e,p});snd.land(i%7,c!='P');steam(x,y,6,2);calmAnim(e,[{transform:'scale(1.12,.86)'},{transform:'scale(.95,1.07)'},{transform:'none'}],{duration:260});return e}
/* every empty spot is its own reel. It carries the steamer's slats and holes with it, and whatever it stops on is what stays */
const REEL=13;
async function tumble(f,before,t){const all=[];before.forEach((b,k)=>b.forEach((v,i)=>{if(v)return;const got=t.land[k].find(q=>q[0]==i)?.[1],e=document.createElement('div'),near=!got&&Math.random()<.3;e.className='sp';place(e,one(i));
  e.innerHTML=`<div style="height:${REEL*100}%">${Array.from({length:REEL},(_,j)=>`<i style="height:${100/REEL}%">${j==0?(got?mandu(got):''):j==REEL-1?'':Math.random()<.36||j==1&&near?mandu(!f.pops.length||Math.random()<.78?'P':any(f.pops)):''}</i>`).join('')}</div>`;boardEl(k).append(e);
  const far=(REEL-1)/REEL*100,dip=13/REEL,col=i/3|0;all.push(anim(e.firstChild,[{transform:`translateY(-${far}%)`,easing:'cubic-bezier(.25,.35,.55,1)'},{transform:`translateY(${dip}%)`,offset:.86},{transform:'none'}],{duration:900+col*210+(i%3)*45}).then(()=>{e.remove();if(!got)return;const m=touchdown(k,i,got);if(got!='P'){const[x,y]=mid(m);floatText('+1 spin',x,y-14);burst(x,y,26,[HEX[got],'#fff'],7)}}))}));for(let i=0;i<9;i++)setTimeout(()=>deok(0,.07),i*100);await Promise.all(all)}
/* repeat win: a little blue mandu drops onto the big one and jumps on it. Every landing pays the prize again,
   and on the last one the little mandu pops and leaves the final amount */
async function jumpShow(o,e,sum){const n=repeats(),big=area(o.p)>1,[x,,w]=mid(e),q=e.getBoundingClientRect(),z=Math.min(66,Math.max(38,w*.42)),y=q.top+Math.min(q.height*.16,16)-z*.86,m=document.createElement('div');m.className='mini';m.innerHTML=mandu('B');m.style.cssText=`left:${x-z/2}px;top:${y}px;width:${z}px;height:${z}px`;document.body.append(m);e.classList.add('live2');
 let show=e.querySelector('.val');if(!show){const v=e.querySelector('.win');v.classList.remove('hit');v.innerHTML='<b class="fin"></b>';show=v.firstChild}const write=v=>{const t=short(v);show.textContent=t;show.style.setProperty('--n',t.length);calmAnim(show,[{scale:1.7},{scale:.9},{scale:1}],{duration:320})};write(o.v);
 const up=big?92:64;let total=o.v;await calmAnim(m,[{transform:`translateY(${-y-90}px) rotate(-25deg)`},{transform:'none'}],{duration:620,easing:'cubic-bezier(.5,0,.9,.6)'});
 for(let i=1;i<=n;i++){ // it has just landed
  total+=o.v;boing(0,.8+i*.13,.26);deong(0,.3);calmAnim(e.firstChild,[{transform:'none'},{transform:'scale(1.09,.84)'},{transform:'scale(.96,1.06)'},{transform:'none'}],{duration:420});steam(x,y+z*.9,8,3);shake(big?4:2,180);write(total);say(`Repeat Win! Again!`);addTo(sum,o.v);
  if(i==n){await calmAnim(m,[{transform:'none'},{transform:'scale(1.35,.6)'},{transform:'scale(.9,1.2)'},{transform:'none'}],{duration:380});await calmAnim(m,[...Array(9)].map((_,j)=>({transform:`rotate(${j%2?9:-9}deg) scale(${1+j*.07})`})),{duration:620});break}
  await calmAnim(m,[{transform:'none'},{transform:'scale(1.3,.62)'},{transform:'none'}],{duration:260});await wait(big?200:80);
  await calmAnim(m,[{transform:'none',easing:'cubic-bezier(.15,.6,.45,1)'},{transform:`translateY(-${up}px) scale(.94,1.1) rotate(${i%2?14:-14}deg)`,offset:.52,easing:'cubic-bezier(.55,0,.9,.5)'},{transform:'none'}],{duration:big?860:640})}
 m.remove();snd.burst();burst(x,y+z/2,54,['#9ad8ff','#fff','#ffcf3d'],10);steam(x,y+z/2,26,5);write(total);floatText(short(total),x,q.top+q.height*.4,1);o.v=total;e.classList.remove('live2');await wait(big?950:600)}

/* ---------- controls ---------- */
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred;drawJps();}ui()};
$('den').onclick=()=>{if(busy)return;
 open(`<h2>Coin size</h2><p>Bets, houses, bonuses and jackpots all scale together.</p><div class="dens">${DENS.map(d=>`<button data-d="${d}" class="${d==den?'on':''}"><b>${coinText(d)}</b><span>Bets ${coinText(BETS[0]*d)} to ${coinText(BETS.at(-1)*d)}<br>Grand ${short(JP.GRAND*BETS[0]*d)} to ${short(JP.GRAND*BETS.at(-1)*d)}</span></button>`).join('')}</div><button id="no" class="alt">Close</button>`);$('no').onclick=close;
 $('over').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{den=+b.dataset.d;bet=cred*den;close();$('info').textContent='';drawJps();ui();say(bal<bet?POOR:`Playing ${coinText(den)} coins`)})};
$('bets').onclick=e=>{const b=+e.target.dataset.b;if(b&&!busy){cred=b;bet=cred*den;drawJps();ui()}};
const press=()=>waiting?waiting():skippable?hurry():spin();$('spin').onclick=press;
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
$('help').onclick=()=>popup(`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 40 lines. Coin stacks are WILD on reels 2 to 5.</p>
 ${who(mandu('P'),'Mandu','Six or more start the steamer bonus. If a colored one is among them, its special may join in.','#7a3b22')}
 ${who(mandu('G'),'Chive mandu: Instant Win',TELL.G,'#285c2b')}${who(mandu('R'),'Kimchi mandu: Both Steamers',TELL.R,'#7a1d1d')}${who(mandu('B'),'Lucky pouch: Repeat Win',TELL.B,'#1f4f7f')}
 <p class="l"><b>Random pops:</b> a colored mandu that lands can pop on the spot and start the bonus with its special. A color only pops when a mandu of that color has landed, and more than one can pop. Mandu are added until there are six. A plumper one in the row above the reels is just for show and isn’t closer to popping.</p>
 <h2 style="font-size:20px">In the steamer</h2><p class="l">You get 5 spins. Mandu stay put, and each colored one that lands adds a spin, up to ${MAXSPINS} spins. Neighbors in a row, a stack or a block squeeze into one big mandu, always the biggest they can make, and any left over stay single. If every spot is full, the spins end.</p>
 <h2 style="font-size:20px">What they hold, × bet</h2><div class="sz"><span>1 spot</span><b>0.4 to 3</b><span>2 or 3 in a line</span><b>2 to 15</b>${[['4 × 1','4x1'],['2 × 2','2x2'],['5 × 1','5x1'],['3 × 2, 2 × 3','3x2'],['4 × 2','4x2'],['3 × 3','3x3'],['5 × 2','5x2'],['4 × 3','4x3'],['5 × 3','5x3']].map(([n,k])=>{const t=ROLL[k],v=t.map(x=>x[0]).filter(x=>!JP[x]),j=t.map(x=>x[0]).filter(x=>JP[x]).map(cap);return`<span>${n}</span><b>${Math.min(...v)} to ${Math.max(...v)}, ${list(j)}</b>`}).join('')}</div>
 <p class="l">Sizes are reels × rows. Press Spin, or tap a big mandu, to roll through its prizes, which aren’t equally likely. One with blue in it can’t win the Major or the Grand.</p>
 <h2 style="font-size:20px">Pays per line, × bet</h2><div class="ptab"><span></span><b>3</b><b>4</b><b>5</b>${Object.entries(PAY).map(([k,p])=>symArt({s:k})+p.slice(1).map(x=>`<span>${(x*K/LINES.length).toFixed(2)}</span>`).join('')).join('')}</div><p>Every bonus pays at least ${least()} × bet. Built to pay back about 96% over time. Play money only.</p>`,'Got it');
show();drawJps();ui();
}

