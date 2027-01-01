{
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
const GAMES={mirror:'Wrong Reflection',court:'The People v. Sydney',dejavu:'Déjà Vu',manor:'Nobody’s Home',wish:'Wishfall',labors:'MUSCLE POWER',kaiju:'Kaiju vs. Chicago',heat:'Heat Check',stalk:'Beanstalk',poker:'Final Table',market:'Night Market',claw:'The Claw',capy:'Capybara Hot Springs',train:'Last Train Home',brawl:'Brainrot Brawl',yoho:'Yo Ho Mo’',hoian:'Hoi An Pearls',boil:'Boil Over',mandu:'Mandu Pop',pique:'Casa Pique',jingle:'Jingle Jackpot',isles:'Rumble Isles',cat:'Counter Crimes',sydney:'Fetch, Sydney!',craps:'Craps',keno:'Keno',vpoker:'Video Poker',chicken:'Chicken Crossing',holdem:'Ultimate Texas Hold’em',scratch:'Scratch Cards',roulette:'Roulette',blackjack:'Blackjack',baccarat:'Baccarat',plinko:'Plinko',crash:'Crash',derby:'Derby',mines:'Mines',dragon:'Dragon Tower',hilo:'HiLo',flip:'Flip',wheel:'Wheel'},SLOTS=['mirror','court','dejavu','manor','wish','labors','kaiju','heat','stalk','poker','market','claw','capy','train','brawl','yoho','hoian','boil','mandu','pique','jingle','isles','cat','sydney'],frames={},ready={},seen={}; // seen: the balance each game last reported
// Messages are matched by window, not by address: some viewers give every frame a blank address.
let wallet=0,run={buy:0,spins:0,ok:true};const busyIn={},pay=()=>{if(!wallet&&!Object.values(busyIn).some(Boolean))run={buy:0,spins:0,ok:true}};
const share=()=>{if(now)tell(now,{mode:houseMode})};
const cash=c=>c>=1e11?tiny(c):c>=1e8?'$'+Math.floor(c/100).toLocaleString('en-US'):'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
let now=null,moving=false;
// Marquee bulbs sit evenly around the sign's edge
function bulbs(){const w=$('sign').offsetWidth,h=$('sign').offsetHeight,q=11,nx=Math.round((w-22)/26),ny=Math.round((h-22)/26);if(!w)return;const s=['','',''];let n=0;const p=(x,y)=>s[n++%3]+=`<i style="left:${x}px;top:${y}px"></i>`; // three groups take turns, each drawn once
 for(let i=0;i<nx;i++)p(q+i*(w-22)/nx,q);for(let i=0;i<ny;i++)p(w-q,q+i*(h-22)/ny);for(let i=0;i<nx;i++)p(w-q-i*(w-22)/nx,h-q);for(let i=0;i<ny;i++)p(q,h-q-i*(h-22)/ny);$('bulbs').innerHTML=s.map((t,i)=>`<b style="--n:${i}">${t}</b>`).join('')}
const signWatch=new ResizeObserver(bulbs);signWatch.observe($('sign'));
// Eevee wears whatever was picked inside Counter Crimes
function eevee(){let coat='';PHOTO='';REAL=true;EEVEE='cat/eevee.webp';try{coat=localStorage.getItem('cc-coat');REAL=!COATS[coat]||coat=='The real Eevee';EEVEE='cat/eevee.webp';const p=localStorage.getItem('cc-photo')||'';if(/^data:image\/jpeg;base64,[\w+/=]+$/.test(p))PHOTO=p}catch{}
 $('cpic').style.cssText=coatVars(coat)+';--red:#d3263a';
 $('cpic').innerHTML=`<svg viewBox="0 0 160 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M-60 20H220M-60 60H220M-60 100H220M0-60V130M40-60V130M80-60V130M120-60V130M160-60V130" stroke="#7fc9ac" stroke-width="2.5"/><rect x="-60" y="130" width="280" height="9" fill="#fff4dc"/><rect x="-60" y="139" width="280" height="40" fill="#d3263a"/><svg x="14" y="16" width="118" height="118" overflow="visible">${catSit()}</svg><svg x="118" y="76" width="42" height="56" overflow="visible">${ITEM.vase}</svg></svg>`}
eevee();
const tags=()=>{$('wal').textContent=cash(wallet);$('wal').style.fontSize=wallet>=1e8?'min(5.2vw,24px)':'';$('wout').disabled=!wallet};
addEventListener('message',e=>{for(const k in frames)if(e.source===frames[k].contentWindow&&Number.isFinite(e.data?.balance)){busyIn[k]=!!e.data.busy;const d=e.data.balance-(seen[k]||0);seen[k]=e.data.balance;if(!d)continue;if(d>0&&!run.buy)run.buy=d; // a late win after cashing out starts the next run
 wallet+=d;tags();
 // a game you left mid-spin can still pay: pass it on to the one you are playing now
 if(now&&k!=now&&ready[now])give(now,d)}});
addEventListener('message',e=>{const m=e.data,k=Object.keys(frames).find(k=>frames[k].contentWindow===e.source);if(!m?.ev||!k)return;const n=Number.isFinite(m.n)?m.n:0;
 if(m.ev=='deposit'){pay();run.buy+=n}if(m.ev=='spin'){run.spins++;run[SLOTS.includes(k)?'slots':'tables']=true}if(houseMode&&(m.ev=='deposit'||m.ev=='spin'))run.off=true;if(m.ev=='admin')run.ok=false;if(m.ev=='cash')endRun(n,600)});
const tell=(k,m)=>{try{frames[k].contentWindow.postMessage(m,'*')}catch{}};
// Send a game money. It is counted as already reported, so the game's reply changes nothing.
const give=(k,d)=>{if(d){window.onGive?.(k,d);seen[k]=(seen[k]||0)+d;tell(k,{add:d})}},sync=k=>give(k,wallet-(seen[k]||0));
function endRun(out,wait){const r=run;run={buy:0,spins:0,ok:true};if(r.off&&Object.values(busyIn).some(Boolean))run.off=true;setTimeout(()=>window.showResult?.({...r,out}),wait)}
window.backToGame=()=>{if(now)frames[now].focus()};
// what the trophy needs to know
window.casino={gameOf:w=>Object.keys(frames).find(k=>frames[k].contentWindow===w),isSlot:k=>SLOTS.includes(k),now:()=>now,name:k=>GAMES[k]};
async function curtain(title,msg,work){moving=true;clearTimeout(curtain.t);$('curtain').classList.remove('idle');$('curtain').querySelector('b').textContent=title;$('cmsg').textContent=msg;$('curtain').classList.add('shut');await wait(520);await work();$('curtain').classList.remove('shut');curtain.t=setTimeout(()=>$('curtain').classList.add('idle'),650);moving=false}
// pictures scrolled out of view hold still
const inView=new IntersectionObserver(l=>l.forEach(e=>e.target.classList.toggle('far',!e.isIntersecting)),{rootMargin:'80px'});document.querySelectorAll('#games li').forEach(e=>inView.observe(e));
// iPhones without a home button keep a swipe bar at the bottom of the screen. Lift the games a little so Spin stays clear of it
if(/iPhone/.test(navigator.userAgent)&&Math.max(screen.width,screen.height)>=800)document.documentElement.classList.add('lift');
const tint=k=>{let c='';try{c=getComputedStyle(frames[k].contentDocument.body).backgroundColor}catch{}$('play').style.backgroundColor=c}; // the strip under a game takes the game's color
async function enter(k){if(moving||now)return;const isNew=!frames[k];
 await curtain(GAMES[k],isNew?SLOTS.includes(k)?'Warming up the machine':'Opening the table':'Welcome back',async()=>{
  now=k;$('lobby').classList.add('off');$('play').classList.toggle('tab',!SLOTS.includes(k));wave();$('play').classList.add('on');$('name').textContent=GAMES[k]+(houseMode?` (${MODES[houseMode]})`:'');
  if(isNew){const f=document.createElement('iframe');f.title=GAMES[k];f.name='dandito-lobby';f.allow='autoplay';frames[k]=f;ready[k]=new Promise(r=>f.onload=r);f.src=k+'/index.html?v=2701011800';$('frames').append(f)}
  frames[k].classList.add('on');await Promise.all([Promise.race([ready[k],wait(9000)]),wait(isNew?1100:450)]);tint(k);window.onGame?.(k);tell(k,'lobby-show');sync(k);share()});
 frames[k].focus()}
async function leave(){if(moving||!now)return;const k=now;window.onGame?.(null);tell(k,'lobby-hide');
 await curtain('Dandito’s','Back to the lobby',async()=>{frames[k].classList.remove('on');$('play').classList.remove('on');$('lobby').classList.remove('off');now=null;eevee();tags();await wait(350)});
 document.querySelector(`[data-g="${k}"]`).focus({preventScroll:true})}
// Two rooms share the same grid
document.querySelectorAll('#rooms button').forEach(b=>b.onclick=()=>{const r=b.dataset.r;document.querySelectorAll('#rooms button').forEach(x=>x.setAttribute('aria-selected',x==b));document.querySelectorAll('#games li').forEach(l=>l.hidden=l.dataset.r!=r);$('games').classList.toggle('six',r=='table')});
document.querySelectorAll('.g').forEach(b=>b.onclick=()=>enter(b.dataset.g));$('back').onclick=leave;
// A table game keeps its history, help and sound buttons up here, beside its name
const quiet={},wave=()=>{const q=!!quiet[now];$('wave').setAttribute('d',q?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');document.querySelector('[data-t=mute]').setAttribute('aria-label',q?'Turn sound on':'Turn sound off')};
document.querySelectorAll('#tools button').forEach(b=>b.onclick=()=>now&&!moving&&tell(now,{tool:b.dataset.t}));
addEventListener('message',e=>{const k=Object.keys(frames).find(k=>frames[k].contentWindow===e.source);if(k&&typeof e.data?.muted=='boolean'){quiet[k]=e.data.muted;if(k==now)wave()}});
// If the keyboard is still pointed at the lobby while a game is open, hand it (and this key press) to the game
addEventListener('keydown',e=>{if(!now||moving||document.querySelector('dialog[open]')||(e.code!='Space'&&e.key!='Enter'))return;if(document.activeElement==$('back')&&$('back').matches(':focus-visible'))return;e.preventDefault();if(e.repeat)return;frames[now].focus();tell(now,'lobby-key')});
$('play').addEventListener('pointerup',()=>now&&!moving&&setTimeout(()=>now&&!moving&&frames[now].focus(),0));
// House modes
const MODES=['Normal','Crazy'],taps={};let open=0;
function modeBar(){let b=$('modes');if(!b){b=document.createElement('div');b.id='modes';b.setAttribute('role','group');b.setAttribute('aria-label','Mode');$('sign').append(b)}
 b.innerHTML=MODES.slice(0,open+1).map((n,i)=>`<button data-m="${i}" aria-pressed="${i==houseMode}">${n}</button>`).join('');document.body.dataset.mode=houseMode}
function pickMode(m){if(m==houseMode)return;if(Object.values(busyIn).some(Boolean)){$('paid').textContent='Finish your round first';return}houseMode=m;share();modeBar();$('paid').textContent=['Pick a game','Huge bonuses. Separate leaderboard.'][m]}
function tapped(k,need){const t=performance.now(),c=taps[k]||={n:0,t:0};c.n=t-c.t<1500?c.n+1:1;c.t=t;return c.n>=need&&!(c.n=0)}
$('sign').addEventListener('click',e=>{const m=e.target.dataset.m;if(m)return pickMode(+m);const l=e.target.dataset.l;if(l=='d'&&!open&&tapped('d',15)){open++;modeBar();$('paid').textContent=MODES[open]+' mode unlocked';$('sign').animate([{transform:'scale(1)'},{transform:'scale(1.06) rotate(-1deg)'},{transform:'scale(1)'}],{duration:450})}});
// The cashier: one wallet for every game
$('wdep').onclick=()=>{$('cage').showModal();$('amt').value='';$('err').textContent=''};$('cno').onclick=()=>$('cage').close();
$('cform').onsubmit=e=>{e.preventDefault();const c=Math.round(dollars('amt')*100);const no=depositProblem(c);if(no){$('err').textContent=no;return}pay();run.buy+=c;if(houseMode)run.off=true;wallet+=c;tags();$('cage').close();$('wal').animate([{transform:'scale(1.35)'},{transform:'none'}],{duration:350})};
$('wout').onclick=()=>{endRun(wallet,0);$('paid').textContent=`Cashed out ${cash(wallet)}`;wallet=0;tags();setTimeout(()=>$('paid').textContent='Pick a game',3500)};tags();
}
