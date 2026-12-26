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
 land:(n,c)=>{noise(0,.06,1500,.3,600);tone(300+n*45,0,.12,'triangle',.14,420+n*50);if(c)[12,16,19].forEach((k,i)=>pluck(k,.05+i*.06,.13))},burst:()=>{noise(0,.7,260,.6,70,'lowpass');tone(95,0,.55,'sine',.5,36);[0,7,12,16,19].forEach((k,i)=>pluck(k+7,.16+i*.06,.15))},step:n=>{thud(0,.2);tick(.02,.07)},mash:n=>{noise(0,.03,1200+n*1600,.16);tone(180+n*260,0,.05,'square',.05)},whack:(c)=>{noise(0,c?.22:.11,c?420:700,c?.6:.4,120);tone(c?170:230,0,c?.26:.14,'square',.12,60);if(c)tone(90,.02,.3,'sine',.3,40)},toss:()=>noise(0,.16,900,.18,2600),bell:()=>[0,.16,.32].forEach(t=>{tone(1320,t,.5,'triangle',.16);tone(1985,t,.35,'sine',.07)}),clash:()=>{tone(2300,0,.3,'triangle',.1,1700);tone(3100,.01,.2,'square',.03);noise(0,.06,5200,.25)},eat:n=>{noise(0,.05,1500,.3,500);tone(520+n*45,.01,.09,'square',.05,900+n*50);pluck(Math.min(26,7+n),.05,.12)},arr:(p=1)=>{if(muted||away||!ac)return;[0,.05,.1,.15,.2,.25,.3].forEach((t,i)=>tone((150+i*8)*p,t,.07,'sawtooth',.075,(120+i*6)*p))},grow:()=>{tone(90,0,.8,'sawtooth',.12,240);[0,4,7,12,16,19,24].forEach((k,i)=>pluck(k+2,.25+i*.07,.16));[0,.2,.4,.6].forEach(t=>thud(t,.35))},swing:()=>{tone(900,0,.7,'sine',.1,260);[0,2,4,7,9,12,14,16].forEach((k,i)=>pluck(k+7,.2+i*.06,.13))},reset:n=>{for(let i=0;i<n;i++)pluck(9+i*3,i*.07,.13)}};
// original tunes. -1 is a rest
const _=-1,TUNES={duel:[[0,3,7,8,7,3,5,2,5,3,0,_,0,3,7,8,7,3,10,8,7,5,3,_,12,10,8,7,8,10,8,7,5,3,5,7,5,3,2,3,5,7,3,_,0,0,_,_],[0,_,7,-5,_,7,0,_,7,-5,_,7,-4,_,3,-2,_,5],118],fight:[[0,_,0,3,0,_,-2,_,0,_,0,5,3,_,2,_,0,_,0,3,0,_,-2,_,7,6,5,3,2,0,-2,_],[0,0,_,0,0,_,0,_,-2,-2,_,-2,-4,_,-2,_],112],dance:[[7,12,11,12,9,12,7,12,5,9,7,9,4,_,0,_,2,5,4,5,2,5,7,11,9,7,5,4,2,_,7,_,7,12,11,12,9,12,14,16,14,12,11,9,7,_,12,_,16,14,12,11,9,11,12,_,12,_,12,_,_,_,_,_],[0,_,7,_,4,_,7,_,5,_,0,_,-5,_,2,_],116]};
function music(k){clearInterval(seq);seq=0;if(!k)return;let i=0;const[T,B,ms]=TUNES[k];seq=setInterval(()=>{if(document.hidden||away)return;const n=T[i%T.length],b=B[i%B.length];if(n!=_)pluck(n+5,0,.065);if(b!=_)tone(st(b-7),0,.2,'triangle',.15);if(i%4==0)thud(0,.16);if(i%2)tick(0,.05);if(k=='fight'&&i%4==2)noise(0,.08,1800,.16);i++},ms)}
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
const puff=(x,y,n=16,v=3)=>burst(x,y,n,['#fff6e0','#e6cf97','#fff'],v,{k:2,s:10,g:-.1,d:.03,up:1.5}),RB=['#ff4d5e','#ff9d2e','#ffe14a','#4fd673','#3fb0ff','#a66bff'];

/* ---------- jackpots ---------- */
const JN=['GRAND','MAXI','MAJOR','MINOR','MINI'],jpEl=k=>$('jps').children[JN.indexOf(k)];
function drawJps(){$('jps').innerHTML=JN.map(k=>`<div class="jp j${k}"><b>${cap(k)}</b><span>${short(JP[k]*bet)}</span></div>`).join('');JN.forEach(k=>{const s=jpEl(k).querySelector('span');s.style.setProperty('--n',s.textContent.length)})}
async function jpHit(k){const e=jpEl(k),[x,y]=mid(e),n=JN.length-JN.indexOf(k);e.classList.add('hit');snd.fan();burst(x,y,30+n*20,['#ffcf3d','#fff','#ff6b4a'],7+n);if(n>1){coins(n*22);shake(4+n*2,600)}await wait(500+n*350);e.classList.remove('hit')}


/* ---------- the narrator: over-the-top Italian, recorded with an open voice model ---------- */
// each fighter's story
const LORE={
snail:'Born on a highway, he has never respected a speed limit. Not even the minimum!',
spag:'Grandma forgot him in the pot for three days. He came out al dente!',
mole:'He was looking for oil and found the neighbor’s cellar. He did not apologize!',
turkey:'Every Christmas he mysteriously vanishes. Every New Year he returns, with a serenade!',
lasagna:'Seven layers of pasta. Zero layers of fear!',
crab:'Walks sideways, melts forwards. Nothing can stop him, except August!',
ostrich:'Hides his head in the sand, but opens his umbrella indoors. Bad luck for everyone!',
turtle:'Washes at ninety degrees. Shrank every sweater in the village!',
bat:'Flies by night. Boils by day. At midnight, has filling!',
bison:'He expired in January. Nobody has had the courage to tell him!',
camale:'Runs on green, attacks on red, and on yellow not even he knows!',
seal:'Plays the trumpet at three in the morning. The neighbors moved away. All of them!',
eevee:'Stole a cannoli in Sicily. The cannoli is home now!',
sydney:'Was chasing a tennis ball. The ball landed in the spaghetti. So did Sydney!'};
// old grudges between certain fighters, in either corner
const GRUDGE={
'eevee-sydney':'Same kitchen. Same bowl. Tonight, only one will eat!',
'spag-sydney':'Two plates of spaghetti. One fork!',
'lasagna-sydney':'Dog against dog! Lasagna against spaghetti! Sunday is ruined!',
'ostrich-sydney':'Somebody buried that umbrella in the garden. Twice!',
'crab-eevee':'Dessert against dessert! The dentist has already booked a vacation!',
'eevee-seal':'Somebody here smells like fish. And somebody is hungry!',
'bat-lasagna':'Pasta against pasta! Grandma can’t watch!',
'bison-turkey':'Christmas has only one seat at the table!',
'camale-snail':'Nine traffic tickets in one week. Tonight, somebody pays!',
'seal-turkey':'A serenade against an alarm clock. The neighborhood trembles!',
'lasagna-turtle':'One ragù stain was never forgiven!',
'ostrich-turtle':'One is waiting for the rain. The other one is the rain!',
'mole-snail':'All those potholes! So that’s who was making them!',
'bat-mole':'Neither one can see. It will be a wonderful disaster!'};
const FEUDS=['They have hated each other since 1998. Nobody remembers why!','Somebody finished somebody else’s parmesan!','Somebody put pineapple on the pizza!','Two legends. One parking spot!','Somebody ordered a cappuccino after noon. This is war!'];
const feud=(a,b)=>GRUDGE[[CAST[a].id,CAST[b].id].sort().join('-')]||any(FEUDS);
/* His lines are recordings (voice.js), played through the same sound system as everything else, so the sound button and the lobby quiet him too */
// his own switch: music and effects carry on without him
let quiet=false;try{quiet=localStorage.getItem('brawl-quiet')=='1'}catch{}
let playing=[],until=0,turnNo=0;const bufs={},clip=k=>typeof CLIPS=='undefined'||!CLIPS[k]?null:bufs[k]??=ac.decodeAudioData(Uint8Array.from(atob(CLIPS[k]),c=>c.charCodeAt(0)).buffer).catch(()=>null);
const hush=()=>{turnNo++;until=0;for(const s of playing)try{s.stop()}catch{}playing=[]};
// says the given lines one after another. soft: only if he isn't already talking. Returns false if there is nothing to play
function narrate(lines,soft){if(quiet||muted||away||!ac)return false;const all=lines.map(clip).filter(Boolean);if(!all.length)return false;if(soft&&ac.currentTime<until)return true;hush();const me=turnNo;until=ac.currentTime+.5;
 Promise.all(all).then(bs=>{if(me!=turnNo||quiet||muted||away)return;let t=ac.currentTime+.03;for(const b of bs){if(!b)continue;const s=ac.createBufferSource(),v=ac.createGain();s.buffer=b;v.gain.value=.76;s.connect(v).connect(ac.destination);s.start(t);playing.push(s);t+=b.duration+.16}until=t});return true}
addEventListener('message',e=>{if(e.source===parent&&e.data=='lobby-hide')hush()});
const voxes=[...document.querySelectorAll('.vox')],showVox=()=>voxes.forEach(b=>{b.classList.toggle('off',quiet);b.setAttribute('aria-label',quiet?'Turn the narrator on':'Turn the narrator off')});
voxes.forEach(b=>b.onclick=()=>{quiet=!quiet;try{localStorage.setItem('brawl-quiet',quiet?1:0)}catch{}if(quiet)hush();showVox();if(!busy)say(quiet?'Narrator off':'Narrator on')});showVox();
/* ---------- the fighter: he picks the look of the whole board, and stands on top of it ---------- */
let me=0;try{me=Math.min(CAST.length-1,Math.max(0,+localStorage.getItem('brawl-fighter')||0))}catch{}
let mashing=false,mood=0;const rival=()=>{const k=int(CAST.length-1);return k>=me?k+1:k},first=i=>CAST[i].name.split(' ')[0];
function react(state,ms=900){const c=$('hero').firstElementChild;if(!c)return;clearTimeout(mood);c.setAttribute('class','ch '+state);if(state!='idle')mood=setTimeout(()=>react('idle'),ms)}
function talk(t,ms=1700){const b=$('talk');b.textContent=t;b.getAnimations().forEach(a=>a.cancel());if(calm){b.style.opacity=1;setTimeout(()=>b.style.opacity=0,ms);return}b.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,transform:'scale(1.1)',offset:180/ms},{opacity:1,transform:'none',offset:300/ms},{opacity:1,transform:'none',offset:1-200/ms},{opacity:0,transform:'scale(.8)'}],{duration:ms})}
const babble=()=>{const n=5+int(4);for(let i=0;i<n;i++)tone(170+Math.random()*190+me*9,i*.095,.085,i%2?'sawtooth':'square',.045,150+Math.random()*240)};
function theme(){const c=CAST[me],s=document.documentElement.style;s.setProperty('--bg1',c.bg[0]);s.setProperty('--bg2',c.bg[1]);s.setProperty('--cab',c.cab);s.setProperty('--acc',c.acc);$('pat').style.backgroundImage=`url("data:image/svg+xml,${encodeURIComponent(propArt(me).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="60" height="60" '))}")`;$('hero').innerHTML=fighter(me,'idle');$('hero').setAttribute('aria-label',`${c.name}. Change fighter`);$('sign').textContent=c.name;show()}
function choose(){let pick=me;const draw=()=>{const c=CAST[pick];$('pk').innerHTML=`<div class="pkb" style="background:radial-gradient(circle at 50% 30%,${c.bg})">${fighter(pick,'cheer')}</div><div><b>${c.name}</b><q>${LORE[c.id]}</q></div>`;document.querySelectorAll('#pg button:not(#dice)').forEach((b,i)=>{b.classList.toggle('on',i==pick);b.setAttribute('aria-pressed',i==pick)});$('ok').textContent=`Play as ${first(pick)}`};
 const done=popup(`<h2>Pick your brainrot</h2><div id="pk"></div><div id="pg">${CAST.map((c,i)=>`<button aria-label="${c.name}" style="background:linear-gradient(${c.bg})">${fighter(i)}</button>`).join('')}<button id="dice" aria-label="Surprise me">?</button></div>`,'Play');$('over').firstChild.classList.add('pick12');draw();
 $('pg').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id=='dice'){const old=pick;do pick=int(CAST.length);while(pick==old)}else pick=[...$('pg').children].indexOf(b);snd.land(pick%7,1);draw()};
 done.then(()=>{me=pick;try{localStorage.setItem('brawl-fighter',me)}catch{}theme();react('cheer',1500);talk(CAST[me].say,2200);if(!narrate([CAST[me].name+'!']))babble();ui()})}

/* ---------- reels ---------- */
let G=[0,1,2,3,4].map(()=>Array.from({length:ROWS},plain));
const reels=[...document.querySelectorAll('.reel')],strip=r=>reels[r].firstElementChild,cell=(r,y)=>strip(r).children[y];
const symArt=c=>c.s=='P'?propArt(me):c.s=='M'?fighter(me):c.s=='R'?fighter(c.k):c.s=='VS'?ART.V5:ART[c.s]||`<b class="let l${c.s}">${c.s=='X'?10:c.s}</b>`;
const cellHTML=c=>`<div class="cell s${c.s}">${symArt(c)}</div>`,show=()=>G.forEach((col,r)=>strip(r).innerHTML=col.map(cellHTML).join(''));
const rnd=r=>{const x=Math.random();return x<.04&&r?{s:'D'}:x<.09&&!r?{s:'M'}:x<.09&&r==2?{s:'VS'}:x<.09&&r==4?{s:'R',k:rival()}:plain()};
// a reel loops until it is told to land, so each stop can react to what came before it
const LOOP=10;
function roll(r){const f=Array.from({length:LOOP},()=>rnd(r));strip(r).innerHTML=[...f,...f.slice(0,ROWS+1)].map(cellHTML).join('');return strip(r).animate([{transform:`translateY(calc(var(--ch)*-${LOOP}))`},{transform:'none'}],{duration:700,iterations:Infinity})}
function land(r,col,a,ms){const s=strip(r),at=LOOP*(1-(a.effect.getComputedTiming().progress||0)),k=Math.min(LOOP-1,Math.floor(at)),seen=[...s.children].slice(k,k+ROWS+1).map(e=>e.outerHTML);a.cancel(); // carry on from exactly what is showing
 s.innerHTML=col.map(cellHTML).join('')+seen.join('');
 return anim(s,[{transform:`translateY(calc(var(--ch)*-${ROWS+at-k}))`,easing:ms>500?'cubic-bezier(.25,.55,.5,1)':'cubic-bezier(.4,.5,.7,1)'},{transform:'translateY(calc(var(--ch)*.12))',offset:1-130/Math.max(ms,200)},{transform:'none'}],{duration:calm?1:ms}).then(()=>{while(s.children.length>ROWS)s.lastChild.remove()})}
async function toss(html,[x,y],[X,Y],ms=300){const f=document.createElement('div');f.className='fly';f.innerHTML=html;f.style.left=x+'px';f.style.top=y+'px';document.body.append(f);await calmAnim(f,[{transform:'scale(1)'},{transform:`translate(${(X-x)*.5}px,${(Y-y)*.5-40}px) scale(1.4) rotate(170deg)`,offset:.5},{transform:`translate(${X-x}px,${Y-y}px) scale(.8) rotate(360deg)`}],{duration:ms,easing:'ease-in-out'});f.remove()}
/* the whole board celebrates while the captain is up: rainbow frame, then a jump and a flash for every reel that lands */
function party(on,mega){$('cab').classList.toggle('party',!!on);$('cab').classList.toggle('mega',!!mega);if(!on)$('glow').innerHTML=''}
const corners=(n,v)=>{const b=$('cab').getBoundingClientRect();for(const[x,y]of[[b.left,b.top],[b.right,b.top],[b.left,b.bottom],[b.right,b.bottom]])burst(x,y,n,RB,v,{k:3})};
async function partyOn(mega){party(1,mega);[0,4,7,12,16,19,24].forEach((k,i)=>pluck(k+3,i*.05,.13));corners(mega?26:16,mega?10:8);calmAnim($('cab'),[{transform:'none'},{transform:'scale(1.05) rotate(-.8deg)'},{transform:'scale(.985) rotate(.6deg)'},{transform:'scale(1.02)'},{transform:'none'}],{duration:620});await sweep(mega?620:720)}
// a chest lights the board in its own color. Anything else gets a rainbow sweep, so no color shows up unless its chest did
const sweep=ms=>{const u=document.createElement('u');$('glow').append(u);return calmAnim(u,[{transform:'translateX(-110%)'},{transform:'translateX(260%)'}],{duration:ms,easing:'ease-in-out'}).then(()=>u.remove())};
function beat(r,c){const big=!!c;if(big)calmAnim($('glow'),[{boxShadow:`inset 0 0 0 12px ${c},inset 0 0 70px 16px ${c}`},{boxShadow:`inset 0 0 0 0 ${c}00,inset 0 0 0 0 ${c}00`}],{duration:900,easing:'ease-out'});else sweep(480);
 calmAnim($('party'),[{transform:`scale(${big?1.07:1.045})`,filter:'brightness(1.5)'},{transform:'none',filter:'none'}],{duration:big?620:460,easing:'cubic-bezier(.2,.8,.3,1)'});calmAnim($('cab'),[{transform:'none'},{transform:`scale(${big?1.04:1.02})`,offset:.25},{transform:'none'}],{duration:big?460:340});
 const b=$('cab').getBoundingClientRect(),x=b.left+b.width*(r+.5)/5;for(const y of[b.top,b.bottom])burst(x,y,big?22:9,big?[c,'#fff']:RB,big?8:5,{k:3});pluck(5+r*3,0,.12);if(big)corners(12,7)}

async function spinReels(d,quick){const g=d.g;party(0);document.querySelectorAll('.lines,.dp').forEach(e=>e.remove());$('reels').classList.remove('dim');g[4].forEach(c=>{if(c.s=='R')c.k=d.foe??=rival()});G=g;
 const rolls=reels.map((_,r)=>roll(r)),lit=[];let icons=0,mine=0,vs=0;
 for(let r=0;r<5;r++){const fight=r==4&&mine&&vs,duel=icons>=2,slow=fight||duel;
  if(slow){lock();rolls[r].playbackRate=.32;reels[r].classList.add('tease');lit.forEach(([e,s])=>{if(fight&&s!='D'||duel&&s=='D')e.classList.add('live')});$('reels').classList.add('dim');react('tense',3000);say(fight?'Who wants to fight?':'One more duel!');const D=fight?1700:r==4?1300:900;snd.tense(D/1000);await wait(D)}
  else await pause(r?(quick?35:40):(quick?300:430));
  await land(r,g[r],rolls[r],slow?650:quick?240:290);reels[r].classList.remove('tease');snd.stop(r);
  g[r].forEach((c,y)=>{if(!['D','M','VS','R'].includes(c.s))return;const e=cell(r,y),[x,yy]=mid(e);lit.push([e,c.s]);calmAnim(e.firstElementChild,[{transform:'scale(1.5,1.3)'},{transform:'scale(1.15,.8)'},{transform:'scale(.94,1.08)'},{transform:'none'}],{duration:340});
   if(c.s=='D'){icons++;snd.clash();burst(x,yy,18,['#fff','#ffd23c','#ff5d73'],6);return}
   if(c.s=='M'){mine=1;snd.land(1,1);react('cheer',900);burst(x,yy,20,[CAST[me].acc,'#fff'],6);return}
   if(c.s=='VS'){vs=mine;snd.land(mine?4:1,mine);burst(x,yy,20,['#ffe14a','#fff'],6);return}
   snd.land(mine&&vs?7:0,1);burst(x,yy,mine&&vs?50:14,[CAST[c.k].acc,'#fff'],7)});
  if(slow){$('reels').classList.remove('dim');lit.forEach(([e])=>e.classList.remove('live'))}
  if(r<4&&!slow&&!skippable)unlock()}
}
/* a duel: the icon opens into a full reel, the two throw things at each other, and the winner's multiplier stays */
async function duelShow(q,foe){const R0=reels[q.r],e=document.createElement('div'),h=R0.offsetHeight,ch=h/ROWS;e.className='dp';e.innerHTML=`<div class="dh foe" style="background:linear-gradient(${CAST[foe].bg})"><b>${q.foe}×</b>${fighter(foe,'flip')}</div><div class="dh mine" style="background:linear-gradient(${CAST[me].bg})">${fighter(me)}<b>${q.me}×</b></div>`;R0.append(e);const[A,B]=e.children,fa=A.querySelector('.ch'),fb=B.querySelector('.ch');
 snd.clash();noise(0,.4,300,.3,1800);const[x,y]=mid(cell(q.r,q.y));burst(x,y,40,['#fff','#ffd23c',CAST[me].acc],9);await calmAnim(e,[{clipPath:`inset(${q.y*ch}px 0 ${h-(q.y+1)*ch}px 0)`,filter:'brightness(2)'},{clipPath:'inset(0)',filter:'none'}],{duration:330,easing:'cubic-bezier(.2,.8,.3,1)'});[A,B].forEach((s,i)=>calmAnim(s.querySelector('b'),[{transform:'scale(0)'},{transform:'scale(1.35)'},{transform:'none'}],{duration:320,delay:i*90}));snd.reset(2);await wait(560);
 const shot=async(mine,hit)=>{const p=document.createElement('i');p.className='dt';p.innerHTML=propArt(mine?me:foe);e.append(p);(mine?fb:fa).classList.add('throw');snd.toss();if(mine)react('throw',420);const a=mine?h*.68:h*.2,b=mine?h*.24:h*.72;await calmAnim(p,[{transform:`translateY(${a}px) rotate(0)`},{transform:`translateY(${b}px) rotate(${mine?-400:400}deg)`}],{duration:250,easing:'ease-in'});p.remove();const t=mine?fa:fb;snd.whack(hit);t.classList.add('hurt');const[X,Y]=mid(t);burst(X,Y,hit?40:12,['#fff','#ffd23c',CAST[mine?me:foe].acc],hit?9:5);calmAnim(mine?A:B,[{transform:'none'},{transform:`translateY(${mine?-7:7}px)`},{transform:'none'}],{duration:180});setTimeout(()=>{t.classList.remove('hurt');(mine?fb:fa).classList.remove('throw')},220)};
 await shot(!q.won);await wait(110);await shot(q.won);await wait(110);await shot(!q.won);await wait(220);await shot(q.won,1);shake(6,300);
 const W0=q.won?B:A,L0=q.won?A:B;L0.classList.add('out');W0.classList.add('won');await calmAnim(W0,[{flexGrow:1},{flexGrow:1}],{duration:1});await wait(330);const bd=W0.querySelector('b');snd.fan();calmAnim(bd,[{transform:'scale(.6)'},{transform:'scale(1.5) rotate(-6deg)'},{transform:'none'}],{duration:420});const[X,Y]=mid(bd);burst(X,Y,q.m>=10?90:45,['#ffd23c','#fff',...RB],q.m>=10?13:9);if(q.m>=10){coins(40);shake(10,500)}react(q.won?'cheer':'hurt',900);await wait(360)}
async function duels(d){lock();say(d.duels.length>1?`${d.duels.length} duels!`:'Duel!');await wait(160);await Promise.all(d.duels.map(async(q,i)=>{await wait(i*420);await duelShow(q,rival())}));const s=d.duels.reduce((a,q)=>a+q.m,0);say(d.duels.length>1?`${d.duels.map(q=>q.m+'×').join(' + ')} on lines through them all`:d.duels[0].won?`${first(me)} wins the duel: ${s}×!`:`Lost the duel, but ${s}× still counts`);await wait(350)}
const pays=d=>{let a=0,b=0;for(const x of d.lines){const v=x.pay*K*bet;a+=v;b+=v*x.m}b=round(b);return{base:Math.min(b,round(a)),sum:b}};
const LCOL=['#ffcf3d','#ff6b4a','#9ad8ff','#a5e57c','#ff9dbb','#fff'];
function drawLines(won){$('reels').classList.add('dim');for(const{L,n}of won)for(let r=0;r<n;r++)cell(r,+L[r]).classList.add('win');
 $('reels').insertAdjacentHTML('beforeend',`<svg class="lines" viewBox="0 0 500 400" preserveAspectRatio="none">${won.slice(0,12).map(({L,n},j)=>{const p=[...L].slice(0,n).map((y,r)=>`${50+r*100},${50+y*100+(j%3-1)*7}`).join(' ');return`<polyline points="${p}" fill="none" stroke="${INK}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round" opacity=".6"/><polyline points="${p}" fill="none" stroke="${LCOL[j%6]}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`}).join('')}</svg>`);const e=document.querySelector('.lines');calmAnim(e,[{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.7},{opacity:0}],{duration:1700}).then(()=>e.remove())}
function floatText(t,x,y,big){const g=document.createElement('div');g.className='gain'+(big?' big':'');g.textContent=t;const w=t.length*(big?10:7);g.style.left=Math.max(w+4,Math.min(W-w-4,x))+'px';g.style.top=y+'px';document.body.append(g);calmAnim(g,[{transform:'scale(.4)'},{transform:'scale(1.25)',offset:.15},{transform:'none',offset:.25},{transform:'translateY(-8px)',opacity:1,offset:.75},{transform:'translateY(-28px)',opacity:0}],{duration:1100}).then(()=>g.remove());if(calm)setTimeout(()=>g.remove(),1100)}


/* ---------- a spin ---------- */
function ui(){tellLobby();{const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('bar').textContent==POOR)$('bar').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=mashing?'FIGHT!':skippable?'Skip':'Spin';$('spin').classList.toggle('mash',mashing);
 $('bets').innerHTML=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');
 $('cash').disabled=busy||!bal;$('dep').disabled=busy;if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!mashing&&!skippable&&(busy||bal<bet);$('hero').disabled=busy}
const POOR='Deposit or pick a smaller bet',say=t=>{$('bar').className='';$('bar').textContent=t};
// the lines light up at their plain value first, then the duel multiplies them
async function payLines(d,w,add){drawLines(d.lines);snd.win(d.lines.length);const x=w.sum/bet;react('cheer',x>=5?2200:1100);if(x>=3){talk(any([CAST[me].say,'Mamma mia!','Bellissimo!','Che spettacolo!']));babble()}
 if(d.duels.length&&w.sum>w.base){say(`${money(w.base)} before the duel${d.duels.length>1?'s':''}`);await wait(620);const[X,Y]=mid($('reels'));floatText(money(w.sum),X,Y,1);snd.fan();say(`${money(w.base)} becomes ${money(w.sum)}!`)}await add()}
async function spin(){
 if(busy||bal<bet)return;busy=true;skip=false;skippable=true;bal-=bet;tellEvent('spin');$('info').textContent='';say('');ui();
 force||=lucky(.026,()=>Math.random()<.5?{fight:1}:{duel:3});let d=deal(force||{});if(force?.wake)while(!d.duels.length||d.spins)d=deal(force);force=null;await spinReels(d);
 const go=d.fight||d.spins;if(d.duels.length)await duels(d);const w=pays(d);let total=w.sum;if(go)lock();else if(!skippable)unlock();
 if(w.sum){await payLines(d,w,async()=>{bal+=w.sum;ui();$('info').textContent='Win '+money(w.sum)});if(!d.duels.length)say(d.lines.length>1?d.lines.length+' lines':'Winner!');if(go)await wait(800);if(w.sum>=bet*10)await bigWin(w.sum)}
 if(go)total+=await bonus(d);
 $('info').textContent=total?(go?'Won ':'Win ')+money(total):'';if(go)say('Che bonus!');else if(!w.sum){const near=d.g[0].some(c=>c.s=='M')&&d.g[2].some(c=>c.s=='VS');say(near?'Nobody showed up to fight':d.icons==2?'Two duel icons. Three start the duel spins':'Ready when you are');if(near)react('sad',1300)}
 skippable=false;skip=false;busy=false;ui()}
async function bigWin(amt){narrate(['Mamma mia!']);const x=amt/bet,b=$('bigw');b.children[0].textContent=x>=250?'Assolutamente brainrot!':x>=100?'Mamma mia!':x>=50?'Fantastico!':x>=25?'Huge win!':'Big win!';b.style.display='grid';lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);snd.fan();coins(x>=50?120:60);shake(8,600);
 calmAnim(b.children[0],[{transform:'scale(.2) rotate(-6deg)'},{transform:'scale(1.12) rotate(2deg)'},{transform:'none'}],{duration:460});
 await Promise.all([count(b.children[1],0,amt,Math.min(4500,1300+x*20)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){burst(W*(.2+Math.random()*.6),H*(.3+Math.random()*.4),44,['#ffd23c','#f2543f','#fff','#6fb2ff'],12);await pause(450)}})()]);await wait(skip?250:900);b.style.display='none';lock()}
const open=html=>{const o=$('over');o.innerHTML=`<div class="card">${html}</div>`;o.style.display='grid';o.scrollTop=0;calmAnim(o.firstChild,[{transform:'scale(.6)',opacity:0},{transform:'scale(1.04)',opacity:1},{transform:'none'}],{duration:300});return o},close=()=>$('over').style.display='none';
const popup=(html,label)=>new Promise(r=>{open(html+`<button id="ok">${label}</button>`);$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;close();r()}});
/* ---------- the bonuses ---------- */
const addTo=(sum,v)=>{const a=sum.v;sum.v+=v;count($('info'),a,sum.v,280,'Bonus ');if($('tot'))count($('tot'),a,sum.v,280)};
const leave=()=>{$('fin')?.remove();document.documentElement.classList.remove('bonus','arena','duels');$('steam').innerHTML='';$('reels').classList.remove('dim');document.querySelectorAll('.dp').forEach(e=>e.remove());party(0);react('idle')};
const CHEER=[[250,'Assolutamente brainrot!'],[100,'Mamma mia!'],[50,'Fantastico!'],[25,'Che spettacolo!'],[10,'Molto bene!']],cheer=x=>CHEER.find(c=>x>=c[0])?.[1],nextTick=f=>document.hidden||away?setTimeout(f,60):requestAnimationFrame(f);
// the end of a bonus stays on the bonus board: the fighter dances while the money is counted
async function finale(amt,title,note){lock();const e=document.createElement('div');e.id='fin';e.innerHTML=`<b class="ft">${title}</b><div class="fd">${fighter(me,'dance')}</div><b class="fa"></b><p></p><button hidden>Collect</button>`;$('cab').append(e);const[tt,dv,am,nt,bt]=e.children;am.textContent=money(0);e.onclick=()=>{if(skippable)hurry()};party(1,1);music('dance');calmAnim(dv,[{transform:'translateY(60%) scale(.3)'},{transform:'scale(1.15)',offset:.75},{transform:'none'}],{duration:620,easing:'ease-in-out'});await wait(650);
 const run=async(a,b,D)=>{const t0=performance.now();let tk=0,co=0,shown=cheer(a/bet);setTimeout(()=>{if(e.isConnected&&bt.hidden){hurry=()=>{skip=true};skippable=true;ui()}},1200);for(;;){const now=performance.now(),p=skip?1:Math.min(1,(now-t0)/D),v=a+(b-a)*p;am.textContent=money(v);am.style.setProperty('--n',am.textContent.length);const c=cheer(v/bet);if(c&&c!=shown){shown=tt.textContent=c;snd.fan();shake(7,450);const[x,y]=mid(dv);burst(x,y,70,['#ffd23c','#fff',...RB],11);calmAnim(tt,[{transform:'scale(.4)'},{transform:'scale(1.25)'},{transform:'none'}],{duration:380})}
   if(now-tk>95){tk=now;tone(700+p*900,0,.05,'triangle',.07)}if(now-co>420){co=now;coins(5+Math.min(9,b/bet/12|0))}if(p==1)break;await new Promise(q=>nextTick(q))}lock();calmAnim(am,[{transform:'none'},{transform:'scale(1.25)'},{transform:'none'}],{duration:380})};
 await run(0,amt,Math.min(8000,2000+amt/bet*45));const win=await boost2(await moreEnd(amt,{money,tone,coins}),{money,tone,coins});if(win!=amt)await run(amt,win,1800);narrate([win>=bet*250?'Leggendario!':win>=bet*50?'Che spettacolo!':win>=bet*15?'Bellissimo!':'Si mangia!']);snd.fan();coins(win>=bet*25?90:45);nt.innerHTML=note+boostNote().replace(/<\/?p>/g,' ');bt.hidden=false;say('All yours!');
 await new Promise(q=>{const t0=performance.now(),go=()=>{if(performance.now()-t0>400){bt.hidden=true;q()}};bt.onclick=go;e.onclick=go});music();return win}
async function finish(sum,title,note){await wait(350);const low=sum.v<least()*bet,win=await finale(Math.max(sum.v,least()*bet),title,note+(low?`. Topped up from ${money(sum.v)} to the bonus minimum`:''));bal+=win;leave();$('info').textContent='Bonus '+money(win);ui();return win}
async function bonus(d){lock();const sum={v:0};if(d.fight){const won=await fightBonus(d,sum);return finish(sum,won?'Knockout!':'You keep every cent',won?`You beat ${CAST[d.foe].name}`:`${CAST[d.foe].name} won this one`)}const n=await duelSpins(d,sum);return finish(sum,'High noon, high score',`${n.games} duel spins, ${n.duels} duel${n.duels==1?'':'s'}`)}

/* ---------- the fight ---------- */
let hype=0,taps=0;function mash(){taps++;hype=Math.min(1,hype+.13);snd.mash(hype);const f=document.querySelector('.fg.l .ch');if(f)calmAnim(f.parentNode,[{transform:'none'},{transform:`translateX(${4+hype*5}px) scale(1.03)`},{transform:'none'}],{duration:110});calmAnim($('spin'),[{transform:'scale(.93)'},{transform:'none'}],{duration:90});if(hype>.6&&taps%3==0){const[x,y]=mid($('spin'));burst(x,y,4,['#ffd23c','#ff5d73'],5)}}
async function fightBonus(d,sum){const foe=d.foe,F=newFight();$('reels').classList.add('dim');[[0,'M'],[2,'VS'],[4,'R']].forEach(([r,s])=>d.g[r].forEach((c,y)=>c.s==s&&cell(r,y).classList.add('live')));say('It’s a fight!');react('cheer',1500);talk('Andiamo!');narrate(['Rissa!']);snd.bell();shake(8,500);await wait(1400);document.querySelectorAll('.live').forEach(e=>e.classList.remove('live'));
 const gr=feud(me,foe);setTimeout(()=>narrate(['Contro...',CAST[foe].name+'!']),350);
 await popup(`<div class="versus"><div style="background:linear-gradient(${CAST[me].bg})">${fighter(me,'cheer')}</div>${ART.V5}<div style="background:linear-gradient(${CAST[foe].bg})">${fighter(foe,'flip')}</div></div><h2>${first(me)} vs ${first(foe)}</h2><q class="feud">${gr}</q><p>Every hit on ${first(foe)} pays you, and a knockout adds a prize, up to the Grand. If you lose, you keep what you earned.</p><p><b>Mash the FIGHT button</b> (or Space) to swing harder. Going all out lifts your chance of winning from 45% to 55%.</p>`,'Ring the bell!');
 document.documentElement.classList.add('bonus','arena');$('steam').innerHTML=`<div class="ring"><div class="hps"><div class="hp l"><b>${first(me)}</b><div><i></i></div></div><strong id="tot">${money(0)}</strong><div class="hp r"><b>${first(foe)}</b><div><i></i></div></div></div><div class="pit"><div class="fg l">${fighter(me,'idle')}</div><div class="fg r"><div class="fx2">${fighter(foe,'idle')}</div></div><div id="ann"></div></div><div class="hype"><i></i><span>Mash for more hype!</span></div></div>`;
 const L=document.querySelector('.fg.l'),Q=document.querySelector('.fg.r'),lc=L.querySelector('.ch'),rc=Q.querySelector('.ch'),ann=$('ann'),bar=document.querySelector('.hype i'),mood2=(c,s,ms=300)=>{c.setAttribute('class','ch '+s);clearTimeout(c.tm);if(ms)c.tm=setTimeout(()=>c.setAttribute('class','ch idle'),ms)};
 const shout=async(t,ms=520,k='')=>{ann.className=k;ann.textContent=t;await calmAnim(ann,[{opacity:0,transform:'scale(2.6)'},{opacity:1,transform:'scale(1)',offset:.3},{opacity:1,transform:'scale(1.06)',offset:.8},{opacity:0,transform:'scale(1.2)'}],{duration:ms});ann.textContent=''};
 $('info').textContent='Bonus '+money(0);say(`${CAST[me].name} vs ${CAST[foe].name}`);calmAnim(L,[{transform:'translateX(-130%)'},{transform:'translateX(6%)',offset:.8},{transform:'none'}],{duration:600});hush();calmAnim(Q,[{transform:'translateX(130%)'},{transform:'translateX(-6%)',offset:.8},{transform:'none'}],{duration:600});await wait(700);
 for(const n of[3,2,1]){snd.land(3-n,0);narrate([['','Uno!','Due!','Tre!'][n]]);await shout(n,700)}snd.bell();music('fight');mashing=true;hype=taps=0;ui();shout('Fight!',700,'big');narrate(['Combattete!']);let close=0;
 const drain=setInterval(()=>{hype=Math.max(0,hype-.038);bar.style.width=hype*100+'%';bar.parentNode.classList.toggle('max',hype>.75)},100);let sumH=0,nH=0;const watch=setInterval(()=>{sumH+=hype;nH++},60);
 await wait(500);let b,n=0;
 do{b=blow(F,nH?Math.min(1,sumH/nH*1.15):0);sumH=nH=0;n++;const from=b.mine?L:Q,to=b.mine?Q:L,fc=b.mine?lc:rc,tc=b.mine?rc:lc;mood2(fc,'throw',320);snd.toss();if(b.crit)calmAnim(from,[{transform:'none'},{transform:`translateX(${b.mine?-14:14}px) scale(1.1)`},{transform:'none'}],{duration:260});
  const A=mid(from),B=mid(to);await toss(propArt(b.mine?me:foe),[A[0]+(b.mine?A[2]*.3:-A[2]*.3),A[1]],[B[0],B[1]],b.crit?300:250);snd.whack(b.crit);mood2(tc,'hurt',300);burst(B[0],B[1],b.crit?46:18,['#fff','#ffd23c',CAST[b.mine?me:foe].acc],b.crit?11:7);if(b.crit){shake(9,300);narrate([any(b.mine?['Mamma mia!','Che botta!','Incredibile!','Santo cielo!','Bum!']:['Ahia!','Che dolore!','Disastro!','Povera nonna!'])],1)}else if(!close&&!b.over&&Math.min(F.me,F.foe)<=25){close=1;narrate(['È quasi finita!'],1)}calmAnim(to,[{transform:'none'},{transform:`translateX(${b.mine?16:-16}px) rotate(${b.mine?7:-7}deg)`},{transform:'none'}],{duration:240});
  document.querySelector(`.hp.${b.mine?'r':'l'} i`).style.width=(b.mine?F.foe:F.me)+'%';document.querySelector(`.hp.${b.mine?'r':'l'}`).classList.toggle('low',(b.mine?F.foe:F.me)<=25);
  if(b.mine){const v=round(b.pay*bet);floatText((b.crit?'Boom! ':'')+short(v),B[0],B[1]-B[3]*.35,b.crit);addTo(sum,v)}else floatText('-'+b.d,B[0],B[1]-B[3]*.35);
  if(!b.over)await wait(b.crit?430:330)}while(!b.over);
 clearInterval(drain);clearInterval(watch);mashing=false;lock();music();const won=F.foe<=0,down=won?rc:lc,up=won?lc:rc;bar.style.width=0;clearTimeout(down.tm);clearTimeout(up.tm);down.setAttribute('class','ch ko');setTimeout(()=>narrate(['Al tappeto!']),250);up.setAttribute('class','ch dance');snd.whack(1);snd.bell();shake(13,700);const lie=`translate(${won?-44:44}%,-4%) rotate(${won?82:-82}deg)`;calmAnim(won?Q:L,[{transform:'none'},{transform:`translate(${won?-10:10}%,-34%) rotate(${won?40:-40}deg)`,offset:.45},{transform:lie,offset:.85},{transform:lie+' scale(1.05,.92)',offset:.92},{transform:lie}],{duration:760,easing:'ease-in'}).then(()=>{(won?Q:L).style.transform=lie});
 await shout(won?'K.O.!':'Knocked out!',1100,'big');if(won){coins(50);say(`${first(foe)} is down! Here comes your prize`);const p=loot(),v=round(p.v*bet),b=document.createElement('div');b.className='loot';b.innerHTML='<span>Knockout prize</span><b></b>';document.querySelector('.pit').append(b);const t=b.lastChild,rich=wild()?RICH:1,all=[...LOOT.map(x=>typeof x[0]=='string'?cap(x[0]):short(round(x[0]*rich*bet)))];
  for(let i=0;i<24;i++){t.textContent=all[(i*7+int(2))%all.length];snd.tick(i/24);calmAnim(t,[{transform:'translateY(-40%)',opacity:.3},{transform:'none',opacity:1}],{duration:60+i*7});await wait(45+i*i*.62)}
  t.textContent=p.jp?`${cap(p.jp)} ${short(v)}`:short(v);b.classList.add('hit');snd.fan();const[x,y]=mid(b);burst(x,y,p.jp?110:55,['#ffd23c','#fff',...RB],p.jp?14:9);if(p.jp){narrate([`${cap(p.jp)}! Jackpot!`]);say(`The ${cap(p.jp)} jackpot!`);await jpHit(p.jp)}addTo(sum,v);await wait(1300);b.remove()}
 else{say(`${first(foe)} got you this time, but the money is yours`);await wait(900)}
 return won}

/* ---------- duel spins ---------- */
async function duelSpins(d,sum){d.g.forEach((c,r)=>c.forEach((x,y)=>{if(x.s=='D'){cell(r,y).classList.add('live');const[X,Y]=mid(cell(r,y));burst(X,Y,40,['#ffd23c','#fff','#ff5d73'],9)}}));$('reels').classList.add('dim');say(`${d.icons>3?'Four':'Three'} duel icons!`);narrate(['Duello!']);react('cheer',1500);snd.fan();shake(8,500);await wait(1400);document.querySelectorAll('.live').forEach(e=>e.classList.remove('live'));
 await moreX(d.icons,'duel icons',{money,tone,coins});await popup(`<div class="versus one">${ART.D}</div><h2>${FREE.games} duel spins</h2><p>Duel icons land far more often, and every one that can make a win opens into a full wild reel.</p><p>Both fighters bring a multiplier, and the winner’s stays, from 2× to 100×. When a line runs through more than one duel, their multipliers are <b>added together</b>.</p><p>Three duel icons on a spin add ${FREE.more} more.</p>`,'Draw!');
 let left=FREE.games,n=0,k=0;document.documentElement.classList.add('duels');music('duel');$('info').textContent='Bonus '+money(0);
 while(left&&n<FREE.max){left--;n++;const e=deal({},1);skip=false;skippable=true;ui();const h=()=>{$('bar').className='hud';$('bar').innerHTML=`<span>Duel spin <b>${n}</b></span><span><b>${left}</b> left</span>`};h();await spinReels(e,1);h();
  if(e.duels.length){k+=e.duels.length;await duels(e)}const w=pays(e);if(w.sum){if(!skippable&&!e.duels.length)unlock();await payLines(e,w,async()=>addTo(sum,w.sum));await(e.duels.length?wait(700):pause(600))}
  if(e.spins){lock();left+=FREE.more;const[X,Y]=mid($('reels'));floatText(`+${FREE.more} spins`,X,Y,1);say(`${FREE.more} more duel spins!`);snd.fan();coins(40);await wait(1200)}
  // a beat to look at the board. Skip moves it along
  h();if(!skippable)unlock();await pause(w.sum?600:850)}
 lock();music();await wait(300);return{games:n,duels:k}}

/* ---------- controls ---------- */
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred;drawJps();}ui()};
$('den').onclick=()=>{if(busy)return;
 open(`<h2>Coin size</h2><p>Bets, houses, bonuses and jackpots all scale together.</p><div class="dens">${DENS.map(d=>`<button data-d="${d}" class="${d==den?'on':''}"><b>${coinText(d)}</b><span>Bets ${coinText(BETS[0]*d)} to ${coinText(BETS.at(-1)*d)}<br>Grand ${short(JP.GRAND*BETS[0]*d)} to ${short(JP.GRAND*BETS.at(-1)*d)}</span></button>`).join('')}</div><button id="no" class="alt">Close</button>`);$('no').onclick=close;
 $('over').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{den=+b.dataset.d;bet=cred*den;close();$('info').textContent='';drawJps();ui();say(bal<bet?POOR:`Playing ${coinText(den)} coins`)})};
$('bets').onclick=e=>{const b=+e.target.dataset.b;if(b&&!busy){cred=b;bet=cred*den;drawJps();ui()}};
const press=()=>mashing?mash():skippable?hurry():spin();$('spin').onclick=press;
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
$('mute').onclick=()=>{muted=!muted;if(muted)hush();$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};

const who=(a,b,t,c)=>`<div class="who"><i ${c?`style="--b:${c}"`:''}>${a}</i><div><b>${b}</b><br>${t}</div></div>`;
$('help').onclick=()=>popup(`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 40 lines. The gold star is WILD on reels 2 to 5. ${CAST[me].name} is yours: tap the fighter any time between spins to change. It changes the look, never the odds.</p>
 ${who(ART.V5,'The fight',`Your fighter on reel 1, VS on reel 3 and any rival on reel 5. Every hit on the rival pays, and a knockout adds a prize: cash, or the Mini, Minor, Major, Maxi or Grand. Lose and you keep what you earned.`,'#3a1a8a')}
 ${who(ART.D,'Duels',`On reels 2 to 5. Any duel icon that can make a win may open into a full wild reel. Two fighters bring a multiplier each, from 2× to 100×, and the winner’s stays.`,'#f29a7a')}
 ${who(ART.D,'Duel spins',`Three duel icons start ${FREE.games} duel spins. Icons land far more often and always draw if they make a win. Duels on the same line add their multipliers together. Three icons on a spin add ${FREE.more} more. Start with four and the whole bonus pays ×2.`,'#8f1f2e')}
 <p class="l"><b>Mashing:</b> in the fight, hitting the button does nothing for your prize money directly, but going all out lifts your chance of winning from 45% to 55%.</p>
 <p class="l"><b>The narrator</b> announces everything in Italian. The speech bubble button turns off just him. The sound button turns off everything.</p>
 <h2 style="font-size:20px">Pays per line, × bet</h2><div class="ptab"><span></span><b>3</b><b>4</b><b>5</b>${Object.entries(PAY).map(([k,p])=>symArt({s:k})+p.slice(1).map(x=>`<span>${(x*K/LINES.length).toFixed(2)}</span>`).join('')).join('')}</div><p>Every bonus pays at least ${least()} × bet. Built to pay back about 96% over time with full mashing, and about 95% if you never touch the button. Play money only.</p>`,'Got it');
$('hero').onclick=$('swap').onclick=()=>{if(!busy)choose()};theme();
show();drawJps();ui();choose()
}

