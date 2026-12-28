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
const st=n=>262*2**(n/12),pluck=(n,t=0,v=.12)=>{tone(st(n),t,.24,'triangle',v);tone(st(n+12),t,.08,'square',v*.16)};
// the coquí's two notes, close to the real frog's
const cq=(t=0,v=.2,p=1)=>{tone(1180*p,t,.13,'sine',v);tone(1750*p,t+.17,.26,'sine',v*1.1,2380*p)};
const clave=(t=0,v=.2)=>tone(2350,t,.05,'triangle',v);
const snd={stop:r=>{tone(140+r*14,0,.08,'sine',.18,84);noise(0,.04,900,.14)},win:n=>[0,4,7,12,16].slice(0,2+Math.min(3,n)).forEach((k,i)=>pluck(k+7,i*.07,.13)),
 hat:n=>{noise(0,.06,2600,.2);pluck(7+n*2,.02,.15)},bottle:n=>{tone(1900+n*260,0,.22,'sine',.12);tone(2900+n*300,.03,.16,'sine',.06);noise(.02,.12,4200,.08)},
 build:t=>{noise(0,.07,[0,2600,1300,700,1800][t],.42,300);tone([0,300,240,180,160][t],0,.1,'square',.06,90);[0,4,7,12].slice(0,t).forEach((n,i)=>pluck(n+5+t*2,.05+i*.05,.12))},
 fire:t=>{noise(0,.34+.1*t,500,.42,2400,'lowpass');noise(.05,.3,1800,.16,500)},sip:()=>{for(let i=0;i<5;i++)tone(300+i*70,i*.11,.09,'sine',.14,520+i*80)},
 slide:()=>noise(0,.2,700,.22,2600),tick:n=>tone(850+n*50,0,.035,'square',.035),thud:()=>{tone(130,0,.35,'sine',.4,42);noise(0,.25,300,.45,80,'lowpass')},
 tense:d=>{for(let i=0;i<d*12;i++)tone(st(-5+i*.55),i/12,.07,'triangle',.09)},
 fan:()=>[0,4,7,12,7,12,16,12,19].forEach((n,i)=>{pluck(n+2,i*.1,.16);tone(st(n-10),i*.1,.17,'square',.035)}),cash:()=>{for(let i=0;i<18;i++)tone(1700+Math.random()*1500,i*.05,.09,'triangle',.06)}};
// two original loops over a 3-2 clave: a montuno for free games and a slower one for the wheels. -1 is a rest
const _=-1,SONG={free:{ms:118,m:[9,_,12,16,_,12,_,9,_,14,17,_,14,_,9,_,8,_,11,16,_,11,_,8,_,14,16,_,11,_,8,_],b:[-3,_,_,4,_,_,2,_,-10,_,_,-3,_,_,-8,_]},wheel:{ms:138,m:[4,_,8,11,_,8,_,4,5,_,9,12,_,9,_,5,4,_,8,11,_,14,_,11,16,_,14,_,11,_,8,_],b:[-8,_,_,-1,_,_,-8,_,-7,_,_,0,_,_,-7,_]}},CLAVE=[0,3,6,10,12];
function music(k){clearInterval(seq);seq=0;if(!k)return;const s=SONG[k];let i=0;seq=setInterval(()=>{if(document.hidden||away)return;const n=s.m[i%32],b=s.b[(i>>1)%16];if(n!=_)pluck(n,0,.07);if(i%2==0&&b!=_)tone(st(b-12),0,s.ms*.0022,'triangle',.2);if(CLAVE.includes(i%16))clave(0,.05);if(i%4==2)noise(0,.03,6200,.05);i++},s.ms)}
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
async function count(el,from,to,D,pre=''){const t0=performance.now();let mine=null;for(;;){if(mine!=null&&el.textContent!=mine)return; // something newer was written: leave it alone
 const p=skip||!D?1:Math.min(1,(performance.now()-t0)/D);el.textContent=mine=pre+money(from+(to-from)*(1-(1-p)**2));if(p==1)return;await new Promise(r=>requestAnimationFrame(r))}}
const calmAnim=(el,k,o)=>calm?Promise.resolve():el.animate(k,o).finished.catch(()=>{});
/* ---------- jackpots ---------- */
const JN=['SUPER','GRAND','MAJOR','MINOR','MINI'],jpEl=k=>$('jps').children[JN.indexOf(k)];
function drawJps(){$('jps').innerHTML=JN.map(k=>`<div class="jp j${k}"><b>${cap(k)}</b><span>${short(JP[k]*bet)}</span></div>`).join('');JN.forEach(k=>{const s=jpEl(k).querySelector('span');s.style.setProperty('--n',s.textContent.length)})}
async function jpHit(k){const e=jpEl(k),[x,y]=mid(e),n=JN.length-JN.indexOf(k);e.classList.add('hit');snd.fan();burst(x,y,30+n*20,['#ffd23c','#fff','#ff4fa0'],7+n);if(n>1){coins(n*22);shake(4+n*2,600)}await wait(500+n*350);e.classList.remove('hit')}

/* ---------- reels ---------- */
$('frog').innerHTML=coqui;$('street').innerHTML=street();
let feat=null; // the feature being played
const reels=[...document.querySelectorAll('.reel')],strip=r=>reels[r].firstElementChild,cell=(r,y)=>strip(r).children[y];
const cellHTML=c=>`<div class="cell ${c.s}${c.gold?' gold':''}">${symArt(c)}</div>`;
let G=[0,1,2,3,4].map(r=>[0,1,2].map(()=>plain(r)));
const show=()=>G.forEach((col,r)=>strip(r).innerHTML=col.map(cellHTML).join(''));
const rnd=r=>{const x=Math.random();return x<.09?{s:'H',n:1}:x<.12&&!feat?{s:'S'}:plain(r)};
// a reel loops until it is told to land, so each stop can react to what came before it
const LOOP=12;
function roll(r){const n=G[0].length,f=Array.from({length:LOOP},()=>rnd(r));strip(r).innerHTML=[...f,...f.slice(0,n+1)].map(cellHTML).join('');return strip(r).animate([{transform:`translateY(calc(var(--ch)*-${LOOP}))`},{transform:'none'}],{duration:n>3?700:800,iterations:Infinity})}
function land(r,col,a,ms){const s=strip(r),n=col.length,at=LOOP*(1-(a.effect.getComputedTiming().progress||0)),k=Math.min(LOOP-1,Math.floor(at)),seen=[...s.children].slice(k,k+n+1).map(e=>e.outerHTML);a.cancel(); // carry on from exactly what is showing
 s.innerHTML=col.map(cellHTML).join('')+seen.join('');
 return anim(s,[{transform:`translateY(calc(var(--ch)*-${n+at-k}))`,easing:ms>500?'cubic-bezier(.25,.55,.5,1)':'cubic-bezier(.4,.5,.7,1)'},{transform:'translateY(calc(var(--ch)*.12))',offset:1-130/Math.max(ms,200)},{transform:'none'}],{duration:calm?1:ms}).then(()=>{while(s.children.length>n)s.lastChild.remove()})}
async function spinReels(g,quick){
 document.querySelectorAll('.lines').forEach(e=>e.remove());$('reels').classList.remove('dim');G=g;const rolls=reels.map((_,r)=>roll(r));let hats=0,bottles=0;const lit=[];
 for(let r=0;r<5;r++){
  const wheel=!feat&&bottles>=2,build=!feat&&hats>=4&&hats+(5-r)*3>=6,slow=wheel||build;
  if(slow){lock();rolls[r].playbackRate=.3;reels[r].classList.add('tease');lit.forEach(([e,s])=>{if(wheel&&s=='S'||build&&s=='H')e.classList.add('live')});$('reels').classList.add('dim');
   say(wheel?bottles>2?'The wheel is coming!':'One more bottle for the wheel!':hats>5?`${hats} pavas! Free games are coming`:`${hats} pavas... 6 bring free games`);const D=r==4?1500:950;snd.tense(D/1000);const beat=setInterval(()=>shake(2.5,200),380);await wait(D);clearInterval(beat)}
  else await pause(r?quick?0:40:quick?300:430);
  await land(r,g[r],rolls[r],slow?700:quick?240:290);reels[r].classList.remove('tease');snd.stop(r);
  let hit=0;g[r].forEach((c,y)=>{if(!'HS'.includes(c.s))return;hit=1;const e=cell(r,y),[x,yy]=mid(e);lit.push([e,c.s]);calmAnim(e.firstElementChild,[{transform:'scale(1.55)'},{transform:'scale(.9)'},{transform:'none'}],{duration:300});
   if(c.s=='H'){hats++;snd.hat(Math.min(8,hats));burst(x,yy,8,['#ffdf83','#e8283c'],4,{k:4,s:4})}else{bottles++;snd.bottle(bottles);burst(x,yy,c.gold?50:20,c.gold?['#ffd23c','#fff']:['#e8283c','#ffb52e'],c.gold?9:6);if(c.gold){say('A gold bottle!');shake(6,400)}}});
  if(slow){$('reels').classList.remove('dim');lit.forEach(([e])=>e.classList.remove('live'));if(hit)shake(6,300)}
  if(r<4&&!slow&&!skippable)unlock()}
}
const waysPay=w=>w.reduce((s,x)=>s+x.x,0)*K*bet;
function light(won){$('reels').classList.add('dim');for(const w of won)for(let r=0;r<w.n;r++)G[r].forEach((c,y)=>(c.s==w.k||c.s=='W')&&cell(r,y).classList.add('win'));winLines($('reels'),won.map(w=>G.slice(0,w.n).flatMap((q,r)=>q.map((c,y)=>c.s==w.k||c.s=='W'?[r,y]:0).filter(Boolean))),5,G[0].length)}
const waysText=won=>{const n=won.reduce((s,w)=>s+w.ways,0);return n>1?`${n.toLocaleString('en-US')} winning ways`:'Winner!'};
const hop=()=>{const s=$('frog');s.classList.remove('hop');s.offsetWidth;s.classList.add('hop')};$('frog').addEventListener('animationend',e=>e.animationName=='hop'&&$('frog').classList.remove('hop'));
const mouth=on=>$('frog').classList.toggle('open',on);
async function croak(){mouth(true);cq(0,.22);hop();await wait(430);mouth(false)}

/* ---------- houses under construction ---------- */
const fr=i=>$('frames').children[i];
function setFrame(i,t){const e=fr(i);e.className=t?'fr t'+t:'fr';e.innerHTML=t?frameArt(t):''}
function drawFrames(f){$('frames').innerHTML=(f?f.F:[]).map(()=>'<div class="fr"></div>').join('');f&&f.F.forEach((t,i)=>setFrame(i,t))}
const tally=f=>[4,3,2,1].map(t=>[t,f.F.filter(x=>x==t).length]).filter(x=>x[1]).map(([t,n])=>`<i class="tl">${houseArt(t)}</i>${n}`).join(' ');
function rise(i,t){setFrame(i,t);const e=fr(i),[x,y]=mid(e);snd.build(t);calmAnim(e,[{transform:'scale(1.5)',opacity:.4},{transform:'scale(.92)',opacity:1},{transform:'none'}],{duration:280});burst(x,y,14+t*8,[TCOL[t],'#fff','#ffdf83'],4+t*1.5,{k:t<3?4:3,s:5})}
// throw something from one place to another
async function toss(html,[x,y],[X,Y],ms=300,size=''){const f=document.createElement('div');f.className='fly '+size;f.innerHTML=html;f.style.left=x+'px';f.style.top=y+'px';document.body.append(f);await calmAnim(f,[{transform:'scale(1)'},{transform:`translate(${(X-x)*.5}px,${(Y-y)*.5-45}px) scale(1.5) rotate(180deg)`,offset:.5},{transform:`translate(${X-x}px,${Y-y}px) scale(.9) rotate(360deg)`}],{duration:ms,easing:'ease-in-out'});f.remove()}
async function showSteps(steps,sum,gap=170){for(const s of steps){
  if(s.to<0){const v=round(s.pay*bet),[x,y]=mid(fr(s.from));floatText(short(v),x,y);snd.win(3);burst(x,y,30,['#ffd23c','#fff'],7);sum.v+=v;$('info').textContent='Bonus '+money(sum.v)}
  else{if(s.to!=s.from){noise(0,.12,1800,.14);await toss(hatArt(1),mid(fr(s.from)),mid(fr(s.to)),260)}rise(s.to,s.tier)}
  await wait(gap)}}
function floatText(t,x,y,big){const g=document.createElement('div');g.className='gain'+(big?' big':'');g.textContent=t;const w=t.length*(big?11:8);g.style.left=Math.max(w+4,Math.min(W-w-4,x))+'px';g.style.top=y+'px';document.body.append(g);calmAnim(g,[{transform:'scale(.4)'},{transform:'scale(1.25)',offset:.15},{transform:'none',offset:.25},{transform:'translateY(-8px)',opacity:1,offset:.75},{transform:'translateY(-28px)',opacity:0}],{duration:1100}).then(()=>g.remove());if(calm)setTimeout(()=>g.remove(),1100)}

/* ---------- a spin ---------- */
function ui(){tellLobby();{const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('bar').textContent==POOR)$('bar').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=skippable?'Skip':'Spin';
 {const h=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');if(h!=ui.bets)$('bets').innerHTML=ui.bets=h}
 $('cash').disabled=busy||!bal;$('dep').disabled=busy;if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!skippable&&(busy||bal<bet)}
const POOR='Deposit or pick a smaller bet',say=t=>{$('bar').className='';$('bar').textContent=t};
async function spin(){
 if(busy||bal<bet)return;busy=true;skip=false;skippable=true;bal-=bet;tellEvent('spin');$('info').textContent='';say('');ui();
 force||=lucky(.029,()=>{if(Math.random()<.35)return{hats:6+2*grade()};const n=grade();return{pique:3+n,gold:n>1||Math.random()<.15?1:0}});const fo=force||{};force=null;const g=deal(null,fo);await spinReels(g);
 const S=cells(g,'S'),Hs=cells(g,'H'),won=waysWin(g),wheel=S.length>2,free=Hs.length>5,line=won.length?round(waysPay(won)):0;let total=line;
 if(wheel||free)lock();else if(!skippable)unlock();
 if(line){bal+=line;ui();light(won);snd.win(won.length);$('info').textContent='Win '+money(line);say(waysText(won));if(wheel||free)await wait(750)}
 if(line>=bet*10)await bigWin(line);
 if(wheel||free)total+=await bonus(g,S,Hs,wheel,free,fo);
 $('info').textContent=total?(total>line?'Won ':'Win ')+money(total):'';if(total>line)say('¡Qué rico!');else if(!line)say(S.length==2?'Two bottles. Three spin the wheel':Hs.length>3?`${Hs.length} pavas. Six bring free games`:'Ready when you are');
 skippable=false;skip=false;busy=false;ui()}
async function bigWin(amt){const x=amt/bet,b=$('bigw');b.children[0].textContent=x>=250?'¡Wepa, wepa, wepa!':x>=100?'¡Wepa!':x>=50?'¡Qué clase de win!':x>=25?'Muy picante!':'Big win!';b.style.display='grid';lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);snd.fan();coins(x>=50?120:60);shake(8,600);croak();[.6,1.1].forEach(t=>cq(t,.13));
 calmAnim(b.children[0],[{transform:'scale(.2) rotate(-6deg)'},{transform:'scale(1.12) rotate(2deg)'},{transform:'none'}],{duration:460});
 await Promise.all([count(b.children[1],0,amt,Math.min(4500,1300+x*20)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){burst(W*(.2+Math.random()*.6),H*(.3+Math.random()*.4),44,['#ffd23c','#ff5a3c','#fff','#ff4fa0'],12);await pause(450)}})()]);await wait(skip?250:900);b.style.display='none';lock()}
const open=html=>{const o=$('over');o.innerHTML=`<div class="card">${html}</div>`;o.style.display='grid';o.scrollTop=0;calmAnim(o.firstChild,[{transform:'scale(.6)',opacity:0},{transform:'scale(1.04)',opacity:1},{transform:'none'}],{duration:300});return o},close=()=>$('over').style.display='none';
const popup=(html,label)=>new Promise(r=>{open(html+`<button id="ok">${label}</button>`);$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;close();r()}});
/* ---------- a bonus: the wheels first, then the pava free games, all added into one total ---------- */
async function bonus(g,S,Hs,wheel,free,fo){
 lock();const sum={v:0,games:0};let gold=S.some(([r,y])=>g[r][y].gold);
 if(wheel){S.forEach(([r,y])=>{const e=cell(r,y),[x,yy]=mid(e);e.classList.add('live');burst(x,yy,40,['#e8283c','#ffb52e','#fff'],8)});say(gold?'¡Pique de oro! The super wheel':'¡Pique! Time for the wheel');snd.fan();croak();await wait(1300);clearLive();await moreX(S.length,'piques',{money,tone,coins});await wheels(gold?2:1,S,sum,fo)}
 if(free){if(wheel){G=g;setRows(3);show()}Hs.forEach(([r,y])=>{const e=cell(r,y),[x,yy]=mid(e);e.classList.add('live');burst(x,yy,30,['#ffdf83','#e8283c'],7,{k:4})});say(`${Hs.length} pavas! Free games`);snd.fan();croak();await wait(1300);clearLive();await feature('free',false,Hs,sum)}
 feat=null;music();const low=sum.v<least()*bet,win=await boost2(await moreEnd(Math.max(sum.v,least()*bet),{money,tone,coins}),{money,tone,coins});bal+=win;ui();$('info').textContent='Bonus '+money(win);if(win>=bet*10)await bigWin(win);
 await popup(`<h2>¡Buen provecho!</h2><p>${sum.games?`${sum.games} free games and every house, all together`:'Straight from the wheel'}</p><div class="huge" style="--n:${money(win).length}">${money(win)}</div>${boostNote()}${low?`<p>Topped up from ${money(sum.v)} to the bonus minimum.</p>`:''}`,'Collect');
 drawFrames();setRows(3);if(G[0].length!=3)G=[0,1,2,3,4].map(r=>[0,1,2].map(()=>plain(r)));show();return win}
const clearLive=()=>document.querySelectorAll('.live').forEach(e=>e.classList.remove('live'));
const setRows=n=>document.documentElement.classList.toggle('tall',n>3);
const NAME={free:'Pava free games',salsa:'Salsa Slide',mega:'Mega Pava',haci:'Haciendas',pal:'Palacios'};
const INTRO={free:b=>['Every pava builds. A new spot gets a bohío, then it grows into a casita and a hacienda.','When the games end, the coquí breathes fire on every house to show what it pays.'],
 salsa:b=>[`Bottles slide to the right. Every spot they cross counts as a pava${b?', and all bottles are doubled on 6 rows':''}.`,b?'Pavas can build all the way up to a palacio.':'Then free games, with every pava still building.'],
 mega:b=>[`Giant pavas drop in${b?' on 6 rows':''} and start a bohío on every spot they cover.`,b?'Pavas can build all the way up to a palacio.':'Then free games, with every pava still building.'],
 haci:b=>[`Every bottle starts as a hacienda${b?', doubled on 6 rows':''}, and every pava builds another one.`,b?'A pava on a hacienda turns it into a palacio.':'No small houses in this one.'],
 pal:b=>['Every bottle starts as a palacio, and every pava builds another one, on 6 rows.','No other house pays more on average.']};
async function feature(kind,big,where,sum){
 const f=newFeat(kind,big),title=(big&&kind!='pal'?'Super ':'')+NAME[kind];
 await popup(`<div class="pick">${houseArt(kind=='pal'?4:kind=='haci'?3:big?4:1)}</div><h2>${title}</h2><p><b>${f.left} free games.</b> ${INTRO[kind](big).join(' ')}</p><p>${MORE} or more pavas in one game add another free game.</p>`,'¡Dale!');
 feat=f;setRows(f.rows);if(kind!='free'||big){G=Array.from({length:5},(_,r)=>Array.from({length:f.rows},()=>plain(r)));show()}drawFrames(f);$('info').textContent='Bonus '+money(sum.v);music('free');lock();$('reels').classList.add('dim');
 if(big){noise(0,.6,300,.3,2400);await wait(500)}
 if(kind=='free'){for(const[r,y]of where)await showSteps(build(f,at(f,r,y)),sum,150)}
 else if(kind=='salsa')await salsaShow(f,setup(f,where),sum);else if(kind=='mega')await megaShow(f,setup(f));else await startShow(f,setup(f,where),sum);
 $('reels').classList.remove('dim');await wait(500);
 while(f.left&&f.played<MAXGAMES){f.left--;f.played++;sum.games++;hud(f);const g=deal(f);skip=false;skippable=true;ui();await spinReels(g,true);
  const Hs=cells(g,'H'),won=waysWin(g);if(Hs.length)lock();else if(!skippable)unlock();
  if(won.length){const a=sum.v;sum.v+=round(waysPay(won));light(won);snd.win(won.length);count($('info'),a,sum.v,300,'Bonus ');await(skippable?pause(700):wait(600));$('info').textContent='Bonus '+money(sum.v);$('reels').classList.remove('dim')}
  for(const[r,y]of Hs){const e=cell(r,y);e.classList.add('live');calmAnim(e.firstElementChild,[{transform:'none'},{transform:'translateY(-14%) scale(1.25)'},{transform:'none'}],{duration:240});await showSteps(build(f,at(f,r,y),g[r][y].n),sum,Hs.length>4?110:170);e.classList.remove('live');hud(f)}
  if(Hs.length>=MORE){f.left++;hud(f);const[x,y]=mid($('reels'));floatText('+1 free game',x,y,1);snd.fan();croak();await wait(900)}
  if(!skippable)unlock();await pause(won.length?500:850)}
 await blow(f,sum)}
function hud(f){$('bar').className='hud';$('bar').innerHTML=`<span>Game <b>${f.played}</b>, <b>${f.left}</b> left</span><span class="tally">${tally(f)}</span>`}
// bottles slide off the right edge, the furthest right first, and every spot they cross grows
async function salsaShow(f,plan,sum){say('¡Salsa! Watch the bottles');const els=plan.map(b=>{const e=document.createElement('div');e.className='slider';e.innerHTML=svg(pique());e.style.cssText=`left:${b.r*20}%;top:${b.y/f.rows*100}%`;$('over2').append(e);const[x,y]=mid(e);snd.bottle(1);burst(x,y,16,['#e8283c','#ffb52e'],5);calmAnim(e,[{transform:'scale(0)'},{transform:'scale(1.3)'},{transform:'none'}],{duration:320});return e});await wait(900);
 for(const[n,b]of plan.entries()){const e=els[n];e.classList.add('go');calmAnim(e.firstElementChild,[{transform:'none'},{transform:'rotate(100deg)'}],{duration:220}).then(()=>e.firstElementChild.style.transform='rotate(100deg)');await wait(220);let from=b.r;
  for(const h of b.hits){snd.slide();if(h.r!=from){const a=e.animate([{left:from*20+'%'},{left:h.r*20+'%'}],{duration:calm?1:170,fill:'forwards'});await a.finished;from=h.r}const[x,y]=mid(e);burst(x,y,16,['#e8283c','#ff7a1a','#ffd23c'],5,{k:2,s:7,g:-.05});await showSteps(h.steps,sum,90)}
  await e.animate([{left:from*20+'%',opacity:1},{left:(from+1)*20+'%',opacity:0}],{duration:calm?1:160,fill:'forwards'}).finished;e.remove()}}
// giant hats rush past, then the real ones land with a thud
async function megaShow(f,plan){say('Mega pavas incoming!');const mk=(r,y,w,h)=>{const e=document.createElement('div');e.className='slider';e.innerHTML=svg(pava(0,-2,1),'0 6 60 46');e.style.cssText=`left:${r*20}%;top:${y/f.rows*100}%;width:${w*20}%;height:${h/f.rows*100}%`;$('over2').append(e);return e};
 snd.tense(1.5);if(!calm)for(let i=0;i<9;i++){const w=i%3?2:3,e=mk(Math.random()*(6-w)|0,0,w,3);e.animate([{transform:'translateY(-110%)'},{transform:`translateY(${f.rows/3*105}%)`}],{duration:380,easing:'linear'}).finished.then(()=>e.remove());await wait(150)}
 await wait(250);for(const[r,y,w,h]of plan){const e=mk(r,y,w,h),[x,yy]=mid(e);await calmAnim(e,[{transform:'translateY(-240%) scale(1.1)'},{transform:'translateY(6%) scale(1.06,.9)',offset:.75},{transform:'none'}],{duration:420,easing:'ease-in'});snd.thud();shake(12,450);burst(x,yy,60,['#ffdf83','#f3c65a','#e8283c'],11,{k:4,s:7});await wait(320)}
 await wait(450);for(const[r,y,w,h]of plan)for(let a=0;a<w;a++)for(let b=0;b<h;b++){rise(at(f,r+a,y+b),1);await wait(55)}
 for(const e of[...$('over2').children]){calmAnim(e,[{opacity:1},{transform:'translateY(-30%) scale(1.2)',opacity:0}],{duration:320}).then(()=>e.remove());if(calm)e.remove()}await wait(350)}
async function startShow(f,plan,sum){say(f.kind=='pal'?'¡Palacios!':'¡Haciendas!');for(const b of plan){const e=fr(at(f,b.r,b.y)),[x,y]=mid($('frog'));await toss(svg(pique(f.big)),[x,y],mid(e),420);snd.thud();shake(5,220);await showSteps(b.steps,sum,240)}}

/* ---------- the coquí's fire opens the houses ---------- */
const SAY=['','Bohíos first','Now the casitas','The haciendas!','¡Los palacios!'];
async function blow(f,sum){
 lock();music();const list=openAll(f);if(!list.length)return;const B=document.documentElement;say('The coquí wants his pique...');B.classList.add('finale');await wait(350);
 f.F.forEach((t,i)=>{if(t){fr(i).className='fr done t'+t;fr(i).innerHTML=`<div class="hs">${houseArt(t)}</div>`;calmAnim(fr(i).firstChild,[{transform:'scale(.5)'},{transform:'scale(1.12)'},{transform:'none'}],{duration:320})}});snd.build(3);await wait(450);
 {const[x,y]=mid($('frog'));mouth(true);await toss(svg(pique()),[x,y-150],[x,y-8],520,'');snd.sip();mouth(false);$('frog').classList.add('hot');await wait(900)}
 let tier=0,spun=0;const wheelsWon=[];
 for(const[n,h]of list.entries()){const e=fr(h.i),[x,y]=mid(e),same=list.filter(q=>q.t==h.t).length;
  if(h.t!=tier){tier=h.t;say(SAY[tier]);if(tier>1){croak();await wait(tier>2?900:600)}}
  const T=[0,150,same>6?230:330,620,760][tier];mouth(true);if(tier>2){e.classList.add('live');snd.tense(T/1100);await wait(T)}
  // a puff of fire
  const[fx,fy,fw]=mid($('frog')),d=calm?0:1;for(let i=0;i<14*d;i++)add({x:fx+(Math.random()-.5)*10,y:fy-fw*.06,vx:(x-fx)/15+(Math.random()-.5)*2.4,vy:(y-fy+fw*.06)/15+(Math.random()-.5)*2.4,g:0,d:.055+Math.random()*.02,s:7+Math.random()*8,c:['#ffd23c','#ff7a1a','#e8283c'][i%3],k:2});snd.fire(tier);await wait(tier<3?95:190);
  burst(x,y,14+tier*10,['#ffd23c','#ff7a1a','#e8283c','#5b3a2a'],5+tier*2,{k:4,s:6});if(tier>2)shake(3+tier*2,300);
  e.classList.remove('live');const big=h.x>=25||h.jp;e.classList.add('paid');if(h.jp)e.classList.add('jack');
  if(h.wheel){e.innerHTML=`<div class="hs">${wheelIcon}</div><b class="lab">WHEEL</b>`;wheelsWon.push(h);snd.fan();croak();say('A wheel was hiding in there!');await wait(1200)}
  else{const v=round(h.x*bet),t=short(v);e.innerHTML=`${h.jp?`<small>${cap(h.jp)}</small>`:''}<b style="--n:${t.length}">${t}</b>`;calmAnim(e.lastChild,[{transform:'scale(.3)'},{transform:'scale(1.3)'},{transform:'none'}],{duration:260});if(tier>2)snd.win(5);else pluck(Math.min(26,4+n),0,.13);
   const a=sum.v;sum.v+=v;count($('info'),a,sum.v,T*.8,'Bonus ');if(h.jp){say(`The ${cap(h.jp)} jackpot!`);await jpHit(h.jp)}else if(big){burst(x,y,50,['#ffd23c','#fff'],9);floatText(t,x,y,1);await wait(500)}}
  mouth(false);await wait(T)}
 await wait(600);$('info').textContent='Bonus '+money(sum.v);$('frog').classList.remove('hot');await wait(500);B.classList.remove('finale');
 if(wheelsWon.length){feat=null;await wheels(1,spots(),sum,{})}}

/* ---------- the two wheels ---------- */
const WC={salsa:'#e8283c',mega:'#c97a00',haci:'#c43a1e',pal:'#d61f7c',UP:'#ffd23c',MINI:'#0b8478',MINOR:'#0a7fa3',MAJOR:'#7a2be0',GRAND:'#4b16a8',SUPER:'#fff'};
const WT={salsa:'Salsa',mega:'Mega Pava',haci:'Haciendas',pal:'Palacios',UP:'UPGRADE',MINI:'Mini',MINOR:'Minor',MAJOR:'Major',GRAND:'Grand',SUPER:'SUPER'};
function wheelSVG(w){const S=WHEELS[w],n=S.length,d=360/n,P=(r,a)=>`${(r*Math.sin(a*Math.PI/180)).toFixed(2)} ${(-r*Math.cos(a*Math.PI/180)).toFixed(2)}`,dark={UP:1,SUPER:1},ic={salsa:pique(w>1),mega:pava(0,-2,1),haci:HOUSE[3],pal:HOUSE[4]};
 return`<svg viewBox="-114 -122 228 236"><circle r="110" fill="${INK}"/><circle r="105" fill="${w>1?'#ff4fa0':'#ffd23c'}"/><g class="rot">${S.map(([k],i)=>{const J=JP[k];return`<path d="M0 0L${P(100,i*d)}A100 100 0 0 1 ${P(100,(i+1)*d)}Z" fill="${WC[k]}" stroke="#fff4dc" stroke-width="1.6"/><g transform="rotate(${(i+.5)*d})">${ic[k]?`<g transform="translate(-10.5 -98) scale(.35)">${ic[k]}</g>`:''}<g transform="translate(0 ${ic[k]?-75:-94}) rotate(90)" fill="${dark[k]?INK:'#fff'}" font-family="Rubik" font-weight="800"><text x="0" y="${J?0:4}" font-size="${k=='UP'?12.5:J?12.5:8.4}">${WT[k]}</text>${J?`<text x="0" y="11" font-size="10">${short(J*bet)}</text>`:''}</g></g>`}).join('')}</g><circle r="24" fill="#fff4dc" stroke="${INK}" stroke-width="3"/><g transform="translate(-17 -19) scale(.57)">${w>1?HOUSE[4]:pique()}</g><path class="tick" d="M-10-121H10L0-93Z" fill="#ff5a3c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`}
async function wheels(w,where,sum,fo){
 const o=$('wheelr'),go=$('go');music('wheel');o.style.display='grid';let force1=fo.w;
 for(;;){const other=w==1?2:1;o.dataset.w=w;o.querySelector('h2').textContent=w>1?'The super wheel':'The pique wheel';$('wh').innerHTML=wheelSVG(w);$('wh2').innerHTML=wheelSVG(other);$('wh2t').textContent=w>1?'You made it up here!':'Land on UPGRADE to reach the super wheel';$('wres').textContent=w>1?'6 rows, palacios and the Super jackpot':'Free games, jackpots or an upgrade';
  calmAnim($('wh'),[{transform:'scale(.3) rotate(-60deg)',opacity:0},{transform:'none',opacity:1}],{duration:420});if(w>1){coins(40);snd.fan()}
  go.disabled=false;go.textContent='Spin the wheel';o.focus({preventScroll:true});const R=spinWheel(w,w>1?fo.w2:force1);force1=null;const d=360/WHEELS[w].length,rot=$('wh').querySelector('.rot'),set=x=>rot.setAttribute('transform',`rotate(${x.toFixed(2)})`),seen=performance.now();let a=0;
  const idle=calm?0:setInterval(()=>set(a+=.35),30);await new Promise(r=>go.onclick=()=>performance.now()-seen>600&&r());clearInterval(idle);go.disabled=true;$('wres').textContent='';
  const from=a,end=a+1440+(((-(R.at+.5)*d-a)%360)+360)%360+(Math.random()-.5)*d*.7,t0=performance.now(),D=calm?1:5000;let seg=Math.floor(a/d);noise(0,.6,500,.3,2600);
  await new Promise(r=>{const f=()=>{const p=Math.min(1,(performance.now()-t0)/D),x=from+(end-from)*(1-(1-p)**4);set(x);const q=Math.floor(x/d);if(q!=seg){seg=q;snd.tick(4);if(!calm)$('wh').querySelector('.tick').animate([{transform:'rotate(-10deg)'},{transform:'none'}],{duration:100})}p<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)});
  const[wx,wy,,wh]=mid($('wh'));burst(wx,wy-wh*.36,80,['#ffd23c','#ff5a3c','#fff','#ff4fa0'],10);croak();
  if(R.k=='UP'){$('wres').textContent='¡Upgrade! Up to the super wheel';snd.fan();shake(9,600);coins(60);await wait(1300);await calmAnim($('wh2'),[{transform:'none'},{transform:'scale(1.5) translateY(30%)',opacity:0}],{duration:380});w=2;continue}
  if(JP[R.k]){const v=round(JP[R.k]*bet);$('wres').textContent=`${cap(R.k)} jackpot: ${money(v)}!`;await jpHit(R.k);const s=sum.v;sum.v+=v;await count($('info'),s,sum.v,700,'Bonus ');await wait(700);o.style.display='none';music();return}
  $('wres').textContent=(w>1&&R.k!='pal'?'Super ':'')+NAME[R.k]+'!';snd.fan();coins(50);await wait(1400);o.style.display='none';music();return feature(R.k,w>1,where,sum)}}

/* ---------- controls ---------- */
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred;drawJps();}ui()};
$('den').onclick=()=>{if(busy)return;
 open(`<h2>Coin size</h2><p>Bets, houses, bonuses and jackpots all scale together.</p><div class="dens">${DENS.map(d=>`<button data-d="${d}" class="${d==den?'on':''}"><b>${coinText(d)}</b><span>Bets ${coinText(BETS[0]*d)} to ${coinText(BETS.at(-1)*d)}<br>Super ${short(JP.SUPER*BETS[0]*d)} to ${short(JP.SUPER*BETS.at(-1)*d)}</span></button>`).join('')}</div><button id="no" class="alt">Close</button>`);$('no').onclick=close;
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
 const go=()=>{const c=Math.round(dollars('amt')/DENOM);const no=depositProblem(c);if(no){$('err').textContent=no;return}bal+=c;tellEvent('deposit',c);close();ui();say('Ready when you are');croak()};$('put').onclick=go;$('no').onclick=close;$('amt').onkeydown=e=>{if(e.key=='Enter')go()};$('amt').focus()};
$('mute').onclick=()=>{muted=!muted;$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};
$('frog').onclick=()=>croak();
const who=(a,b,t,c)=>`<div class="who"><i ${c?`style="--b:${c}"`:''}>${a}</i><div><b>${b}</b><br>${t}</div></div>`;
$('help').onclick=()=>popup(`<h2>How to play</h2><p class="l">Match 3 or more next to each other from the left, on any row. That’s 243 ways to win. The flower is WILD on the middle three reels.</p>
 ${who(hatArt(1),'Pava','Six or more bring 6 free games. During free games every pava builds a house on its spot.','#0e7f79')}
 ${who(svg(pique()),'Pique','Three or more spin the pique wheel. Four make the whole bonus pay ×2, and five ×5.','#7a1030')}${who(svg(pique(1)),'Gold pique','On reel 5. As one of three or more bottles, it goes straight to the super wheel.','#7a1030')}
 <h2 style="font-size:19px">What the houses hide, × bet</h2>
 ${[1,2,3,4].map(t=>who(houseArt(t),TIER[t],['','0.25 to 1','1 to 5, the Mini or the Minor','5 to 150, or any jackpot up to the Grand. In the pava free games it can also hide a wheel','15 to 150, the Minor, the Major or the Grand. Only from the super wheel'][t],'#0e7f79')).join('')}
 <p class="l">A pava moves a house up one level. Double pavas, in the Super features, move it up two. On a finished house, the pava helps another spot. When every spot is finished it pays ${FULL} × bet instead. Three or more pavas add a free game, up to ${MAXGAMES} games.</p>
 <h2 style="font-size:19px">The two wheels</h2><p class="l"><b>Pique wheel:</b> Salsa Slide, Mega Pava, Haciendas, a jackpot, or an upgrade.<br><b>Super wheel:</b> bigger versions on 6 rows with 7,776 ways, Palacios, or the Major, Grand or Super jackpot.<br>Slices aren’t equally likely. The big jackpots are rare.</p>
 <h2 style="font-size:19px">Pays per way, × bet</h2><div class="ptab"><span></span><b>3</b><b>4</b><b>5</b>${Object.entries(PAY).map(([k,p])=>symArt({s:k})+p.slice(1).map(x=>`<span>${(x*K).toFixed(2)}</span>`).join('')).join('')}</div><p>Every bonus pays at least ${least()} × bet. Built to pay back about 96% over time. Play money only.</p>`,'Got it');
show();drawJps();ui();
}

