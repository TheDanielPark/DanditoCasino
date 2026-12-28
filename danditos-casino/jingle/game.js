{
/* Denomination: a bet is a number of credits, and a credit is worth 1, 2, 5 or 25 cents. Every prize is a
   multiple of the bet, so wins, bonuses and jackpots all scale with it and the odds stay the same. */
const DENS=[1,2,5,25,100];let den=1,cred=10;
const fmt=(c,d)=>'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:2});
const short=c=>c>=1e8?tiny(c):fmt(c,c>=1e4&&Math.round(c)%100==0?0:2),coinText=c=>tiny(c)||(c>=1e5&&c%1e5==0?'$'+c/1e5+'K':c<100?c+'¢':fmt(c,c%100?2:0));
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms)),round=x=>Math.floor(x+Math.random());
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,money=c=>c>=1e8?fmt(Math.round(c/100)*100,0):fmt(c,2),cap=s=>s[0]+s.slice(1).toLowerCase();
const LC={MINI:'#5dffa0',MINOR:'#5cc8ff',MAJOR:'#ff9ed0',MAXI:'#ff5a6a',GRAND:'#ffd257'},ORDER=['GRAND','MAXI','MAJOR','MINOR','MINI'];
let last=null,bal=0,bet=10,busy=false,muted=false,force='',skippable=false,skip=false,hurry=()=>{},ready=null,meters=null,beat=0,away=false;

/* ---------- sound: everything runs through a small hall reverb ---------- */
let ac,out,nb,song=0,live=[];
const wake=()=>{try{if(!ac){ac=new(window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.connect(ac.destination);const n=ac.sampleRate*1.3|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n)**3}const v=ac.createConvolver(),w=ac.createGain();v.buffer=b;w.gain.value=.16;out.connect(v).connect(w).connect(ac.destination)}if(ac.state!='running'&&!away)ac.resume()}catch{}};
['touchend','click','keydown'].forEach(e=>addEventListener(e,wake,true));
function tone(f,t=0,d=.15,type='triangle',vol=.1,to){if(muted||away||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(vol,s+.006);g.gain.exponentialRampToValueAtTime(.0008,s+d);o.connect(g).connect(out);o.start(s);o.stop(s+d);return o}
function noise(t=0,d=.3,f=800,vol=.2,to=f,type='bandpass'){if(muted||away||!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const b=nb.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
 const n=ac.createBufferSource(),q=ac.createBiquadFilter(),v=ac.createGain(),s=ac.currentTime+t;n.buffer=nb;n.loop=true;q.type=type;q.frequency.setValueAtTime(f,s);q.frequency.exponentialRampToValueAtTime(to,s+d);v.gain.setValueAtTime(vol,s);v.gain.exponentialRampToValueAtTime(.001,s+d);n.connect(q).connect(v).connect(out);n.start(s);n.stop(s+d);return n}
const bell=(f,t=0,v=.1,d=.9)=>{tone(f,t,d,'sine',v);tone(f*2.76,t,d*.4,'sine',v*.3);tone(f*5.4,t,d*.2,'sine',v*.15)},sleigh=(t=0,v=.05)=>{noise(t,.07,7600,v,8200,'highpass');noise(t+.03,.05,9000,v*.6)};
const jingle=()=>[659,659,659,0,659,659,659,0,659,784,523,587,659].forEach((f,i)=>{if(f){bell(f*2,i*.15,.1,.5);tone(f/2,i*.15,.2,'triangle',.07)}sleigh(i*.15)});
const PENTA=[0,2,4,7,9],ballSound=(n,t,at=0)=>{const f=523*2**((Math.floor(n/5)*12+PENTA[n%5])/12);bell(f,at,.12);tone(f/2,at,.2,'triangle',.07);if(t)for(let k=0;k<5;k++)tone(f*2*(1+k*.25),at+.06+k*.05,.14,'sine',.035)};
const thump=()=>{tone(130,0,.12,'sine',.34,52);noise(0,.05,2200,.07)},whoosh=(d=.5)=>noise(0,d,300,.28,3200);
const slowSound=()=>{for(let k=0;k<9;k++){live.push(tone(62,k*.3,.2,'sine',.42),tone(48,k*.3+.12,.18,'sine',.3))}for(let k=0;k<26;k++)live.push(tone(220*2**(k/24),k*.1,.14,'triangle',.05))};
const suspense=()=>{for(let i=0;i<20;i++){live.push(tone(300*2**(i/16),i*.1,.1,'triangle',.07));if(i%2==0)live.push(tone(1568,i*.1,.14,'sine',.06))}};
const hush=()=>{live.forEach(o=>{try{o&&o.stop()}catch{}});live=[]};
// The same traditional carols as before (Deck the Halls, Carol of the Bells), now with bass, chimes and sleigh bells
const DECK=[[784,1.5],[698,.5],[659,1],[587,1],[523,1],[587,1],[659,1],[523,1],[587,.5],[659,.5],[698,.5],[587,.5],[659,1.5],[587,.5],[523,1],[494,1],[523,2]];
const BELL=[[932,1],[880,.5],[932,.5],[784,1]],CAROL=[...BELL,...BELL,...BELL,...BELL,[1175,1],[1047,.5],[1175,.5],[932,1],[932,1]];
const stopMusic=()=>{clearTimeout(song);song=0};
function play(notes,b){stopMusic();const deck=notes==DECK,bass=deck?[131,196,131,196,175,131,196,131]:[196,175,156,147];let i=0,at=0;const step=()=>{const[f,d]=notes[i++%notes.length];
  tone(f,0,d*b*1.3,'triangle',.08);bell(f*2,0,.035,d*b*1.6);const whole=Math.abs(at%1)<.01;if(whole){tone(bass[at%bass.length|0],0,b*1.1,'triangle',.13);sleigh(0,.06);if(at%2<.01)tone(110,0,.12,'sine',.25,48)}sleigh(b/2,.035);at=(at+d)%16;song=setTimeout(step,d*b*1000)};step()}

/* ---------- lobby link: one wallet for the whole casino ---------- */
const inLobby=parent!==window&&window.name=='dandito-lobby';
addEventListener('message',e=>{if(!inLobby||e.source!==parent)return;const m=e.data;if(m=='lobby-key')playKey();if(m=='lobby-hide'){away=true;ac&&ac.suspend()}if(m=='lobby-show'){away=false;ac&&ac.resume()}if(Number.isFinite(m?.add)){bal+=m.add;ui()}});
const tellEvent=(ev,n=0)=>{if(inLobby)parent.postMessage({ev,n},'*')}; // deposit, spin, cash: the lobby keeps score
const tellLobby=()=>{if(inLobby)parent.postMessage({balance:bal,busy},'*')};

/* ---------- snow, sparks and coins ---------- */
const cv=$('fx'),cx=cv.getContext('2d'),bv=$('bg'),bx=bv.getContext('2d');let P=[],W,H,run=false,wind=0,gust=0;
const flakes=Array.from({length:calm?0:95},()=>({x:Math.random(),y:Math.random(),z:Math.random(),p:Math.random()*6}));
const size=()=>{const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;for(const[c,x,q]of[[cv,cx,d],[bv,bx,1]]){c.width=W*q;c.height=H*q;x.setTransform(q,0,0,q,0,0)}};addEventListener('resize',size);size();
const mid=el=>{const b=el.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2,b.width,b.height]};
const add=p=>{if(calm||P.length>700)return;P.push({l:1,a:Math.random()*6,g:.25,k:0,...p});if(!run){run=true;cv.style.display='block';requestAnimationFrame(sparks)}};
const burst=(x,y,n,cols,v=6,o={})=>{for(let i=0;i<n;i++){const a=Math.random()*6.3,s=v*(.25+Math.random());add({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-(o.up??1.5),d:(o.d??.026)*(.7+Math.random()*.6),s:(o.s??4)*(.5+Math.random()),c:cols[Math.random()*cols.length|0],k:o.k??0,g:o.g??.22})}};
const FEST=['#ffc83d','#ff5a6a','#57e08b','#5cc8ff','#fff'],coins=n=>{for(let i=0;i<n;i++)add({x:Math.random()*W,y:-20-Math.random()*260,vx:Math.random()*2-1,vy:2+Math.random()*3,g:.12,d:.006,s:9+Math.random()*6,c:'#ffd23d',k:1})};
function sparks(){cx.clearRect(0,0,W,H);P=P.filter(p=>(p.l-=p.d)>0&&p.y<H+40);
 for(const p of P){p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.a+=.14;cx.globalAlpha=Math.min(1,p.l*2);cx.fillStyle=p.c;cx.beginPath();
  if(p.k==1){cx.ellipse(p.x,p.y,Math.abs(Math.cos(p.a))*p.s+1,p.s,0,0,7);cx.fill();cx.strokeStyle='#a86a00';cx.lineWidth=2;cx.stroke()}
  else if(p.k==2){for(let i=0;i<8;i++){const r=i%2?p.s*.35:p.s*1.6*Math.min(1,p.l*1.6),a=p.a*.3+i*.785;cx.lineTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r)}cx.fill()}
  else if(p.k==3){cx.globalAlpha=p.l*.8;cx.arc(p.x,p.y,p.s*(.4+p.l),0,7);cx.fill()}
  else{cx.arc(p.x,p.y,p.s*p.l+.5,0,7);cx.fill()}}
 cx.globalAlpha=1;if(P.length)requestAnimationFrame(sparks);else{run=false;cx.clearRect(0,0,W,H);cv.style.display='none'}}
const shake=(a=6,d=400)=>calm||document.querySelector('main').animate([...Array(9)].map((_,i)=>({transform:`translate(${(i%2?1:-1)*a*(1-i/8)}px,${(i%3-1)*a*.5*(1-i/8)}px)`})),{duration:d});
async function blizzard(mid){whoosh(.9);gust=14;const w=$('wipe');w.style.display='block';const a=w.animate([{transform:'translateX(-130%)'},{transform:'none',offset:.5},{transform:'translateX(130%)'}],{duration:calm?10:900,easing:'ease-in-out'});await wait(calm?5:450);mid();await a.finished;w.style.display='none'}

/* ---------- the dance troupe ---------- */
$('land').innerHTML=LAND;$('stage').innerHTML=TROUPE;
const troupe=[...document.querySelectorAll('[data-d]')].map((g,i)=>({g,santa:g.dataset.d=='santa',i,sh:g.querySelector('.sh'),j:Object.fromEntries([...g.querySelectorAll('[data-j]')].map(e=>[e.dataset.j,[e,(e.dataset.p||'0 0').split(' ').map(Number)]]))}));
const S1=x=>Math.sin(Math.PI*x),hop=x=>Math.abs(Math.sin(Math.PI*x));
// each routine: beats -> [x, y, lean, head, armL, elbowL, armR, elbowR, legL, kneeL, legR, kneeR, turn]
const MOVES=[
 t=>{const s=S1(t/2);return[s*7,-hop(t)*3,s*6,-s*9,35+s*30,50,-35+s*30,-50,s*14+6,-10,s*14-6,10,1]},                         // side sway
 t=>{const a=t%2<1,k=Math.sin(Math.PI*(t%1));return[0,-k*5,a?-5:5,a?6:-6,95,75,-95,-75,a?k*85:4,a?-k*45:0,a?-4:-k*85,a?0:k*45,1]},      // kick line
 t=>{const s=S1(t),b=hop(t);return[s*3,b*3,s*9,-s*7,70+s*45,95-s*40,-70+s*45,-95-s*40,16+b*9,-24-b*14,-16-b*9,24+b*14,1]},                // the twist
 t=>{const s=S1(t/2),b=hop(t);return[s*4,-b*2,s*8,s*6,155+s*22,12,-155+s*22,-12,8,-8*b,-8,8*b,1]},                                 // hands up wave
 t=>{const p=t%4,u=p>3?Math.cos((p-3)*Math.PI*2):1,b=hop(t);return[S1(t/2)*5,-b*6,0,S1(t)*6,110-b*50,35,-110+b*50,-35,14,-20*b,-14,20*b,u]}, // pump and spin
 t=>{const b=hop(t*1.0);return[0,-b*17,S1(t/2)*5,S1(t/2)*8,150-b*20,20+b*20,-150+b*20,-20-b*20,6+b*30,-10-b*50,-6-b*30,10+b*50,1]}      // jump for joy
];
let partyTill=0,dt=0,prev=0;const party=(ms=4200)=>partyTill=performance.now()+ms;
let blink=0;if(!calm)setInterval(()=>{if(!resting&&!document.hidden)document.body.dataset.blink=blink=(blink+1)%4},340);
// 30 pictures a second for snow and dancing, and it stops while the page rests
let dancing=true;addEventListener('wakeup',()=>{if(!dancing){dancing=true;prev=performance.now();requestAnimationFrame(dance)}});
const nextDance=()=>setTimeout(()=>requestAnimationFrame(dance),26);
function dance(now){if(resting||away){dancing=false;return}nextDance();if(document.hidden||now-prev<30)return;const el=Math.min(60,now-prev);prev=now;
 // snowfall shares the frame
 gust*=.985;wind+=((Math.sin(now/5200)*.5+gust)-wind)*.03;if(!calm){bx.clearRect(0,0,W,H);bx.fillStyle='#fff';for(const f of flakes){f.y+=(.0007+f.z*.0016)*(1+gust*.12)*el/16;f.x+=(wind*(.0006+f.z*.0012)+Math.sin(now/900+f.p)*.0002)*el/16;if(f.y>1.02){f.y=-.02;f.x=Math.random()}if(f.x>1.02)f.x=-.02;if(f.x<-.02)f.x=1.02;bx.globalAlpha=.35+f.z*.6;bx.beginPath();bx.arc(f.x*W,f.y*H,1+f.z*2.6,0,7);bx.fill()}}
 if(calm||document.body.classList.contains('dual'))return;
 const hot=now<partyTill;dt+=(hot?1.5:1)*Math.min(.12,el/1000)*1.05;const seg=dt/8|0,into=Math.min(1,(dt%8)*1.6),A=hot?5:[0,1,2,3,4][seg%5],B=hot?5:[0,1,2,3,4][(seg+4)%5];
 for(const d of troupe){const t=dt+(d.santa?0:(d.i%2)*(A==1||A==4?0:1)),m=d.santa?(hot?3:[0,3][seg%2]):A,n=d.santa?(hot?3:[0,3][(seg+1)%2]):B,a=MOVES[m](t),b=MOVES[n](t),v=a.map((x,i)=>i==12?x:b[i]+(x-b[i])*into),k=d.santa&&!hot?.62:1;
  if(d.santa&&!hot){v[4]=30+(v[4]-30)*.7;v[6]=-150+S1(t)*18;v[7]=-15-S1(t)*22}
  const set=(n,r)=>{const[e,p]=d.j[n];e.setAttribute('transform',`translate(${p[0]} ${p[1]}) rotate(${r.toFixed(1)})`)},sq=1+v[1]*.004;
  d.j.root[0].setAttribute('transform',`translate(${(v[0]*k).toFixed(1)} ${(-34+v[1]*k).toFixed(1)}) rotate(${(v[2]*k*.6).toFixed(1)}) scale(${(v[12]*(2-sq)).toFixed(3)} ${sq.toFixed(3)})`);
  set('head',v[3]*k);set('aL0',v[4]);set('aL1',v[5]);set('aR0',v[6]);set('aR1',v[7]);set('lL0',v[8]*k);set('lL1',v[9]*k);set('lR0',v[10]*k);set('lR1',v[11]*k);d.sh.setAttribute('rx',(20+v[1]*.5).toFixed(1))}}
requestAnimationFrame(dance);if(calm)troupe.forEach(d=>{d.j.root[0].setAttribute('transform','translate(0 -34)');for(const n in d.j)if(n!='root'){const[e,p]=d.j[n];e.setAttribute('transform',`translate(${p})`)}});

/* ---------- drawing ---------- */
const NAMES={I:'Ignite',M:'Dual Screen',L:'Lights'},ring=c=>[0,1,2,3,4,5,6,7].map(k=>`<u style="--n:${k};--l:${c||Object.values(LC)[k%5]}"></u>`).join('');
$('crown').innerHTML=['I','M','L'].map(k=>`<div class="orb"><div class="ball ${k}">${k=='L'?ring():''}</div><span>${IC[k]}${k=='M'?'Dual<br>Screen':NAMES[k]}</span></div>`).join('');
function ballHTML(c){const t=c.t||'',jp=JP[c.v],txt=jp?cap(c.v):short(c.v*bet),tag={I:'Ignite',M:'Dual',L:c.tier?cap(c.tier):'Lights'}[t];
 return `<div class="ball ${t||'C'} ${c.blank?'blank':''} ${jp?'name':txt.length>6?'long xlong':txt.length>5?'long':''}">${t=='L'?ring(c.tier&&LC[c.tier]):''}<span>${c.blank?`${IC[t]}<small>${tag}</small>`:`<em style="font-style:normal">${txt}</em>${tag?`<small>${tag}</small>`:''}`}</span></div>`}
const html=c=>!c?'':c.s=='C'?ballHTML(c):symbol(c.s),cellHTML=c=>`<div class="cell">${html(c)}</div>`;
const reels=[0,1].map(b=>[0,1,2,3,4].map(()=>{const d=document.createElement('div');d.className='reel';d.innerHTML='<div class="strip"></div>';$('b'+b).append(d);return d}));
const strip=(r,b=0)=>reels[b][r].firstElementChild,cellB=(b,i)=>strip(i/3|0,b).children[i%3],cell=(r,y)=>strip(r).children[y];
const draw=(el,c)=>{el.innerHTML=html(c);el.classList.toggle('full',!!c)};
const show=()=>last.forEach((col,r)=>strip(r).innerHTML=col.map(cellHTML).join(''));
function marquee(){const w=$('cab').offsetWidth+8,h=$('cab').offsetHeight+8,L=['#ff5a6a','#57e08b','#5cc8ff','#ffd257'];let s='',n=0;const p=(x,y)=>s+=`<i style="left:${x}px;top:${y}px;--n:${n%4};--l:${L[n++%4]}"></i>`,nx=Math.round(w/27),ny=Math.round(h/27);for(let i=1;i<nx;i++)p(i*w/nx,2);for(let i=1;i<ny;i++)p(w-2,i*h/ny);for(let i=nx-1;i>0;i--)p(i*w/nx,h-2);for(let i=ny-1;i>0;i--)p(2,i*h/ny);$('lights').innerHTML=s}
const cabWatch=new ResizeObserver(marquee);cabWatch.observe($('cab'));
let oldM={};
function ui(){tellLobby();
 for(const k of ORDER)$('j'+k).innerHTML=`<b>${cap(k)}</b><span>${short(JP[k]*bet)}</span>${meters?`<div class="meter">${Array.from({length:NEED[k]},(_,i)=>`<i class="${i<meters[k]?'on':''} ${i<meters[k]&&i>=(oldM[k]||0)?'new':''}"></i>`).join('')}</div>`:''}`;oldM=meters?{...meters}:{};
 {const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('msg').textContent=='Deposit or pick a smaller bet')$('msg').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=skippable?'Stop':ready||document.body.classList.contains('night')?'Respin':'Spin';$('spin').classList.toggle('go',!!ready);
 {const h=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');if(h!=ui.bets)$('bets').innerHTML=ui.bets=h}
 $('cash').disabled=busy||bal<=0;$('dep').disabled=busy;if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!skippable&&!ready&&(busy||bal<bet)}
const award=c=>{bal+=c;ui()},say=t=>$('msg').textContent=t;
const moves=new Set(),anim=(el,k,o)=>{const a=el.animate(k,o);moves.add(a);const f=a.finished.catch(()=>{}).then(()=>moves.delete(a));if(skip)a.finish();return f};
const pause=ms=>new Promise(r=>{if(skip)return r();const t=setTimeout(r,ms);hurry=()=>{skip=true;clearTimeout(t);hush();moves.forEach(a=>a.finish());r()}});
// Special moments can't be hurried: drop any stop already pressed and switch the button off
const lock=()=>{skip=false;hurry=()=>{};skippable=false;ui()},unlock=()=>{skip=false;skippable=true;ui()};
const pop=(el,s=1.4)=>el&&anim(el,[{transform:`scale(${s})`},{transform:'scale(.93)'},{transform:'none'}],{duration:340,easing:'ease-out'});
async function count(el,a,b,D,pre=''){const t0=performance.now();for(;;){const p=skip||!D?1:Math.min(1,(performance.now()-t0)/D);el.textContent=pre+(el.closest('.gem,.ball')?short:money)(a+(b-a)*(1-(1-p)**2));if(p==1)return;await new Promise(r=>requestAnimationFrame(r))}}

/* ---------- a spin ---------- */
function roll(r){const s=strip(r),f=[];while(f.length<9)f.push(...makeReel(r));s.innerHTML=[...f,...f.slice(0,3)].map(cellHTML).join('');reels[0][r].classList.add('spin');return s.animate([{transform:'translateY(calc(var(--c)*-9))'},{transform:'none'}],{duration:430,iterations:Infinity})}
function land(r,col,a){a.cancel();const s=strip(r);s.innerHTML=[...col,...makeReel(r)].map(cellHTML).join('');reels[0][r].classList.remove('spin','slow','tease');
 return anim(s,[{transform:'translateY(calc(var(--c)*-3))'},{transform:'translateY(calc(var(--c)*.16))',offset:.62,easing:'ease-out'},{transform:'translateY(calc(var(--c)*-.05))',offset:.84},{transform:'none'}],{duration:330}).then(()=>{while(s.children.length>3)s.lastChild.remove()})}
const LCOL=['#ffc83d','#ff5fa2','#35aef7','#2fd08a','#ff8a1f','#9b5cf0'];
function drawLines(won){const n=won.map(([L,k],j)=>{const p=[...L].slice(0,k).map((y,r)=>`${50+r*100+r*0},${50+y*100}`).join(' '),c=LCOL[j%6];return `<polyline points="${p}" pathLength="100" fill="none" stroke="#1a1f45" stroke-width="15" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="100" opacity=".55"/><polyline points="${p}" pathLength="100" fill="none" stroke="${c}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="100"/>`}).join('');
 $('b0').insertAdjacentHTML('beforeend',`<svg class="lines" viewBox="0 0 500 300" preserveAspectRatio="none">${n}</svg>`);const g=$('b0').querySelector('.lines');[...g.children].forEach((e,i)=>e.animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:420,delay:(i>>1)*70,fill:'backwards',easing:'ease-out'}));g.animate([{opacity:1},{opacity:1,offset:.75},{opacity:0}],{duration:2300,fill:'forwards'}).finished.then(()=>g.remove(),()=>{})}
const clearWins=()=>{$('b0').classList.remove('lit');document.querySelectorAll('.win').forEach(e=>e.classList.remove('win'));document.querySelectorAll('.lines').forEach(e=>e.remove())};
async function spin(){
 if(busy||bal<bet)return;busy=true;skip=false;skippable=true;bal-=bet;tellEvent('spin');clearWins();$('won').textContent='';say('');ui();$('cab').classList.add('fast');
 const g=last=[0,1,2,3,4].map(makeReel);
 const strips=r=>g[r]=g[r].map(c=>c.s=='B'?{s:pick(keys(r).map(k=>[k,S[k].w]),1)[0]}:c),cats=[0,1,2,3,4].filter(r=>g[r].some(c=>c.s=='B'));
 force||=lucky(.0219,()=>Math.random()<.4?'w'+(3+grade()):'h'+['',pick([['IM',1],['IL',1],['ML',1]],1)[0],'IML'][grade()])||'';
 const feat=force[0]=='h'&&force.length>1?force.slice(1).replace('-',''):undefined,to=force[0]=='W'?force.slice(1):null;
 if(force[0]=='w'||force[0]=='W'){const n=+force[1]||3;[0,2,4,1,3].forEach((r,i)=>{strips(r);if(i<n)g[r][1]={s:'B'}})}
 else if(cats.length>3&&Math.random()>=KEEP[cats.length])shuffle(cats).slice(3).forEach(strips);
 if(force[0]=='h')for(let i=0;i<6;i++)g[i%5][i<5?0:2]=coin();
 if(feat!==undefined)tint(g.flat().filter(c=>c.s=='C'),feat);
 force='';
 const rolls=[0,1,2,3,4].map(roll);let bells=0,balls=0;
 for(let r=0;r<5;r++){
  if(bells>=2||balls>=5)lock();
  const slow=balls==5,tease=bells==2||slow;
  // one ball short of Hold & Spin: the rest of the reels go slow motion
  if(slow){rolls[r].playbackRate=.22;reels[0][r].classList.add('slow');slowSound();say('One more ornament!')}else if(tease){rolls[r].playbackRate=.6;suspense();say('One more Eevee!')}
  if(tease)reels[0][r].classList.add('tease');
  await pause(slow?2800:tease?2100:r?230:560);
  const done=land(r,g[r],rolls[r]);wait(skip?0:200).then(thump);
  let hit=false;g[r].forEach((c,y)=>{if(c.s=='C'){ballSound(balls,c.t,.2+y*.07);balls++;hit=true}if(c.s=='B'){bells++;[0,1,2].forEach(k=>bell(523*bells+k*180,.2+k*.08,.13));hit=true}});
  done.then(()=>g[r].forEach((c,y)=>{if(c.s!='C'&&c.s!='B')return;const e=cell(r,y);if(!e)return;pop(e.firstElementChild);const[a,b]=mid(e);burst(a,b,c.s=='B'?26:10,c.s=='B'?FEST:['#ffe685','#fff'],c.s=='B'?7:4,{k:2,s:5})}));
  if(hit&&bells>=3)shake(5,250);if(r==4||hit)await done;
 }
 skippable=false;$('cab').classList.remove('fast');ui();
 let total=0;const won=[];
 for(const L of LINES){const[p,n]=lineWin(g.map((col,r)=>col[L[r]].s));if(p){total+=p*M.K*bet/25;won.push([L,n]);for(let r=0;r<n;r++)cell(r,L[r]).classList.add('win')}}
 total=round(total);
 if(won.length){$('b0').classList.add('lit');drawLines(won)}
 if(total){award(total);say(won.some(([L,n])=>[...L].slice(0,n).some((y,r)=>g[r][y].s=='W'))?'Sydney fetched a win!':won.length>1?won.length+' lines':'Winner!');[523,659,784,1047].slice(0,Math.min(4,2+total/bet|0)).forEach((f,i)=>bell(f,i*.09,.13));$('won').textContent='Win '+money(total);if(total>=bet*10)await bigWin(total)}else say('Good luck!');
 if(balls>5){await wait(700);total+=await holdSpin(g)}
 if(bells>2){await wait(700);total+=await wheel(g,to)}
 if(total>=bet*10)party();
 if(total){$('won').textContent='Win '+money(total);if(total>=bet&&!$('msg').textContent.startsWith('Sydney'))say('Ho ho ho!')}
 busy=false;ui()}
async function bigWin(amt){const x=amt/bet,b=$('bigw');party(6000);b.children[0].textContent=x>=100?'Christmas miracle!':x>=50?'Blizzard win!':x>=25?'Huge win!':'Big win!';b.style.display='grid';lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);jingle();coins(x>=50?130:70);gust=10;
 b.children[0].animate([{transform:'scale(.2) rotate(-8deg)'},{transform:'scale(1.14) rotate(2deg)'},{transform:'none'}],{duration:480});
 await Promise.all([count(b.children[1],0,amt,Math.min(4800,1400+x*22)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){burst(W*(.15+Math.random()*.7),H*(.2+Math.random()*.4),46,FEST,11,{k:i%2*2,s:5});tone(900,0,.25,'sine',.05,200);await pause(430)}})()]);await wait(skip?250:900);b.style.display='none';skippable=false;ui()}

/* ---------- gift-wrapped dialogs ---------- */
const open=h=>{const o=$('over');o.innerHTML=`<div class="card">${BOW}${h}</div>`;o.style.display='grid';o.scrollTop=0;o.firstChild.animate([{transform:'translateY(-40px) scale(.5) rotate(-4deg)',opacity:0},{transform:'scale(1.05) rotate(1deg)',opacity:1},{transform:'none'}],{duration:360,easing:'ease-out'});return o},close=()=>$('over').style.display='none';
const popup=(h,label)=>new Promise(r=>{open(h+`<button id="ok">${label}</button>`);$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;close();r()}});
const FT={I:'Orange balls grow every spin. Empty fire balls light a ball already on the board.',M:'A second board with its own respins. Fill either one for the Grand.',L:'Fill a jackpot’s lights to win it. Empty light balls vanish next spin.'},ftRow=k=>`<div class="ft"><div class="ball ${k}">${k=='L'?ring():''}</div><div><b>${NAMES[k]}</b><br>${FT[k]}</div></div>`;

/* ---------- Hold & Spin ---------- */
async function throwFire(b,i,j){const[x,y,w]=mid(cellB(b,i)),[X,Y]=mid(cellB(b,j)),d=document.createElement('div');d.className='fly';d.innerHTML='<div class="ball I"></div>';d.style.cssText=`left:${x-w/2}px;top:${y-w/2}px;width:${w}px;height:${w}px`;document.body.append(d);for(let k=0;k<8;k++)tone(500+k*110,k*.07,.12,'sine',.08);
 const trail=setInterval(()=>{const[a,c]=mid(d);burst(a,c,4,['#ffc83d','#ff5316'],2,{k:3,s:9,g:-.05,d:.05})},30);
 await d.animate([{transform:'none'},{transform:`translate(${(X-x)/2}px,${(Y-y)/2-70}px) scale(1.35) rotate(180deg)`},{transform:`translate(${X-x}px,${Y-y}px) scale(.7) rotate(360deg)`}],{duration:700,easing:'ease-in-out'}).finished;clearInterval(trail);d.remove();bell(1568,0,.15);burst(X,Y,40,['#ffc83d','#ff5316','#fff'],8);shake(5,220)}
async function igniteFx(list){noise(0,.8,250,.45,2400);const jobs=[];
 for(const{h,was}of list)was.forEach((from,i)=>{if(from==null)return;const c=h.c[i],el=cellB(h.el,i),e=el.querySelector('em');if(!e)return;const[x,y,w]=mid(el);let t=0;const f=setInterval(()=>{burst(x+(Math.random()-.5)*w*.6,y+w*.15,3,['#ffe27a','#ffb02e','#ff5316'],1.6,{k:3,s:w*.13,g:-.16,d:.035,up:1.5});if(++t>16)clearInterval(f)},40);
  pop(el.firstElementChild,1.25);jobs.push(count(e,from*bet,c.v*bet,800))});await Promise.all(jobs);await pause(120)}
// collect the balls one by one, board by board, into a running total
async function tally(B,start=0){const o=$('won');let sum=start,n=0; // start: light jackpots already won in this bonus
 skip=false;skippable=true;ui();o.classList.add('tally');o.textContent='Bonus '+money(sum);
 for(const h of B){for(let i=0;i<15;i++){const c=h.c[i];if(!c||c.blank)continue;const v=(JP[c.v]||c.v)*bet,el=cellB(h.el,i),big=!!JP[c.v],[x,y]=mid(el);pop(el.firstElementChild,1.3);burst(x,y,big?40:12,big?FEST:['#ffe685','#fff'],big?9:5,{k:2,s:5});el.insertAdjacentHTML('beforeend',`<b class="plus">+${money(v)}</b>`);if(big&&!skip)jingle();else ballSound(n);n++;const f=sum;sum+=v;await count(o,f,sum,big?600:190,'Bonus ');el.classList.add('counted');await pause(big?450:90)}
  if(!gaps(h)){say('Grand for filling the board!');jingle();coins(120);$('jGRAND').classList.add('hit');const f=sum;sum+=JP.GRAND*bet;await count(o,f,sum,1500,'Bonus ');$('jGRAND').classList.remove('hit')}}
 [523,659,784,1047].forEach((f,k)=>bell(f,k*.08,.13));skippable=false;ui();await wait(skip?200:700);o.classList.remove('tally');document.querySelectorAll('.counted').forEach(e=>e.classList.remove('counted'));document.querySelectorAll('.plus').forEach(e=>e.remove())}
async function holdSpin(g,m=1){ // m: 4 or 5 Eevees on the wheel multiply the whole bonus
 party();const feat=featOf(g.flat()),has=k=>feat.includes(k),body=document.body.classList;jingle();clearWins();$('won').textContent='';
 last.forEach((col,r)=>col.forEach((c,y)=>{if(c.s=='C'&&cell(r,y))pop(cell(r,y).firstElementChild,1.3)}));await wait(500);
 await popup(`<h2>Hold &amp; Spin</h2>${[...feat].map(ftRow).join('')}<p>Press Respin for each spin; a new ball resets you to 3. Fill all 15 for the Grand.</p>${m>1?`<p><b>${m+2} Eevees: this whole bonus pays ${m}×!</b></p>`:''}`,'Start');
 const B=newBoards(g.flat().map(c=>c.s=='C'?c:null)),S0=B[0],dual=B.length>1;
 const drawI=(b,i)=>draw(cellB(b,i),B[b].c[i]),all=()=>B.forEach((h,b)=>h.c.forEach((c,i)=>drawI(b,i)));
 const label=()=>B.forEach((h,b)=>{const st=!gaps(h)?'Full!':h.left?'':h.resolving?'Last spin':'Done';$('l'+b).innerHTML=`${dual?`<em>${b?'Top':'Bottom'}</em>`:''}Spins ${[1,2,3].map(k=>`<i class="${k<=h.left?'on':''}">${k}</i>`).join('')}${st?`<span>${st}</span>`:''}`});
 await blizzard(()=>{body.add('night');body.toggle('dual',dual);B.forEach((h,b)=>reels[b].forEach((_,r)=>strip(r,b).innerHTML='<div class="cell"></div>'.repeat(3)));meters=has('L')?S0.lit:null;all();ui();label()});
 let paid=0;
 const jackpots=async()=>{while(S0.won.length){const t=S0.won.shift(),w=JP[t]*bet;meters={...S0.lit,[t]:NEED[t]};paid+=w;ui();$('j'+t).classList.add('hit');jingle();coins(80);party();await wait(700);await popup(`<h2>${cap(t)} lights full!</h2><div class="huge">${money(w)}</div><p>Added to your bonus</p>`,'Keep going');$('j'+t).classList.remove('hit');count($('won'),paid-w,paid,600,'Bonus ');pop($('won'),1.4);all();meters=S0.lit;ui()}};
 await jackpots();
 let act;
 while((act=B.filter(h=>h.left&&gaps(h)).sort((x,y)=>y.el-x.el)).length){ // top board resolves first
  const empty=Math.min(...act.map(h=>h.c.filter(c=>!c||c.blank).length)),tempo=empty<=3?.17:.28;
  if(!song||tempo!=beat)play(DECK,beat=tempo);$('cab').classList.toggle('fast',empty<=3);
  document.querySelectorAll('.whirl,.tease,.need').forEach(e=>e.classList.remove('whirl','tease','need')); // nothing may still be falling while we wait
  say('Press Respin');label();await new Promise(r=>{ready=r;ui()});
  act.forEach(h=>{h.left--;h.hit=false;h.resolving=true});say(act.every(h=>!h.left)?'Last spin!':'Ornaments falling...');label();skip=false;skippable=true;ui();
  if(act.some(h=>h.c.some(c=>c&&c.blank))){act.forEach(h=>h.c.forEach((c,i)=>{if(!c||!c.blank)return;const e=cellB(h.el,i),[x,y]=mid(e);burst(x,y,12,['#fff','#c9dcff'],4);e.firstElementChild.animate([{opacity:1},{opacity:0,transform:'scale(.2)'}],{duration:260,fill:'forwards'})}));await pause(270);act.forEach(clearBlanks)}
  const fx=act.map(h=>({h,was:h.c.map(c=>c&&c.t=='I'&&!c.blank?c.v:null)}));act.forEach(ignite);if(fx.some(o=>o.was.some(v=>v!=null))){lock();await igniteFx(fx);unlock()}all();ui();
  const moving=new Set();act.forEach(h=>h.c.forEach((c,i)=>{if(!c){moving.add(h.el*5+(i/3|0));cellB(h.el,i).classList.add('whirl')}}));whoosh(.6);
  await pause(520);
  for(const h of act){const b=h.el,open=[0,1,2,3,4].filter(r=>moving.has(b*5+r)),left=h.c.filter(c=>!c).length;
   for(const[n,r]of open.entries()){const tease=!skip&&(left==1||(!h.left&&!h.hit&&n>=open.length-2)),reel=reels[b][r];
    if(tease){stopMusic();reel.classList.add('tease','need');suspense()}
    await pause(tease?2400:260);reel.classList.remove('tease','need');
    for(let i=r*3;i<r*3+3;i++){cellB(b,i).classList.remove('whirl');
     if(!h.c[i]&&drop(h,i)){h.hit=true;ballSound(h.c.filter(Boolean).length-1,h.c[i].t);drawI(b,i);const e=cellB(b,i),[x,y]=mid(e),k=h.c[i].t;pop(e.firstElementChild,1.5);burst(x,y,18,k=='I'?['#ffc83d','#ff5316']:k=='L'?Object.values(LC):['#ffe685','#fff'],6,{k:2,s:6});shake(3,150);
      if(k=='L'&&meters){ui();const m=$('j'+h.c[i].tier);if(m)pop(m,1.12)}
      if(h.fx!=null){const j=h.fx;h.fx=null;lock();await throwFire(b,i,j);unlock();drawI(b,j);pop(cellB(b,j).firstElementChild,1.35)}}
     drawI(b,i)}
    ui()}
   h.resolving=false;if(h.hit){h.left=3;label();$('l'+b).querySelectorAll('i').forEach((e,k)=>e.animate([{transform:'scale(1.6)'},{transform:'none'}],{duration:350,delay:k*60}))}else label()}
  skippable=false;ui();await jackpots();label()}
 stopMusic();$('cab').classList.remove('fast');const fulls=B.filter(h=>!gaps(h)).length;say(fulls?'Full board!':'No respins left');if(fulls){shake(12,700);coins(120)}await wait(700);
 const sub=round(B.reduce((s,h)=>s+total(h),0)*bet)+paid;let win=sub*m;await tally(B,paid);meters=null;
 if(m>1){say(`${m+2} Eevees! Bonus × ${m}`);jingle();coins(80);await wait(500);await count($('won'),sub,win,1100,'Bonus ');pop($('won'),1.4);await wait(500)}lock();win=await boost2(win,{money,tone,coins});award(win);if(win>=bet*10)await bigWin(win);
 await popup(`<h2>${fulls?'Grand! Full board!':'All wrapped up'}</h2><div class="huge">${money(win)}</div>${boostNote()}${m>1?`<p>${money(sub)} × ${m} for ${m+2} Eevees</p>`:''}${dual||paid?`<p>${[dual?'From both boards':'',paid?`${dual?'including':'Including'} ${money(paid)} in light jackpots`:''].filter(Boolean).join(', ')}</p>`:''}`,'Collect');
 await blizzard(()=>{body.remove('night','dual');$('l0').textContent=$('l1').textContent='';reels[1].forEach((_,r)=>strip(r,1).innerHTML='');show();ui()});say('');return win}

/* ---------- the wheel ---------- */
function wheelSVG(segs){const n=segs.length,d=360/n,P=(r,a)=>`${(r*Math.sin(a*Math.PI/180)).toFixed(2)} ${(-r*Math.cos(a*Math.PI/180)).toFixed(2)}`,C=['#d61f33','#0f8a5a'];
 const slice=(s,i)=>{const a=(i+.5)*d,f=s.c||(i==n-1&&n%2?'#1b6fd0':C[i%2]);return `<path d="M0 0L${P(100,i*d)}A100 100 0 0 1 ${P(100,(i+1)*d)}Z" fill="${f}" stroke="#ffe9a8" stroke-width="1.6"/><g transform="rotate(${a})">${s.t.map((t,k)=>`<text y="${-84+k*s.f*1.12}" text-anchor="middle" font-family="Lilita" font-size="${s.f}" fill="${k&&s.m?'#ffe27a':'#fff'}" stroke="#0006" stroke-width="2.4" paint-order="stroke">${t}</text>`).join('')}${(s.balls||[]).map((c,k,a)=>`<circle cx="${(k-(a.length-1)/2)*12.5}" cy="-49" r="5.6" fill="${c}" stroke="#fff" stroke-width="1.3"/><circle cx="${(k-(a.length-1)/2)*12.5-1.8}" cy="-51" r="1.5" fill="#fff" opacity=".8"/>`).join('')}</g>`};
 return `<svg viewBox="-116 -122 232 238"><circle r="113" fill="#8a5a00"/><circle r="111" fill="#ffc83d"/><circle r="104" fill="#c98a00"/><g id="rot">${segs.map(slice).join('')}${segs.map((_,i)=>`<circle transform="rotate(${i*d})" cy="-97" r="3" fill="#fff3c4" stroke="#8a5a00"/>`).join('')}</g>${Array.from({length:24},(_,i)=>`<circle class="tl ${i%2?'b':''}" transform="rotate(${i*15})" cy="-107.5" r="3.2" fill="#fff"/>`).join('')}
 <circle r="26" fill="#ffc83d" stroke="#8a5a00" stroke-width="2"/><circle r="22" fill="#0f6b48"/><image href="../cat/eevee.webp" x="-21" y="-20" width="42" height="38.6"/><g id="tick"><path d="M-9-120H9L0-90Z" fill="#fff" stroke="#8d0f22" stroke-width="3" stroke-linejoin="round"/></g></svg>`}
async function spinWheel(title,segs,at){const o=$('wheelr'),d=360/segs.length;o.querySelector('h2').textContent=title;$('wh').innerHTML=wheelSVG(segs);const go=$('go');go.textContent='Spin the wheel';go.disabled=false;o.style.display='grid';$('wh').animate([{transform:'scale(.2) rotate(-90deg)',opacity:0},{transform:'scale(1.06)',opacity:1},{transform:'none'}],{duration:600,easing:'ease-out'});play(CAROL,.3);
 const w=$('rot'),set=a=>w.setAttribute('transform',`rotate(${a.toFixed(2)})`);let a=0;const idle=setInterval(()=>set(a+=.4),30);o.focus({preventScroll:true});const seen=performance.now();await new Promise(r=>go.onclick=()=>performance.now()-seen>600&&r());clearInterval(idle);skip=false;
 const end=a+2160+(((-(at+.5)*d-a)%360)+360)%360+(Math.random()-.5)*d*.6;play(CAROL,.17);whoosh(.8);go.textContent='Skip';go.onclick=()=>hurry();
 const from=a,t0=performance.now();let seg=Math.floor(a/d),on=true;const run=now=>{if(!on)return;const p=Math.min(1,Math.max(0,now-t0)/6000),x=from+(end-from)*(1-(1-p)**4);set(x);const n=Math.floor(x/d);if(n!=seg){seg=n;tone(1300,0,.04,'square',.05);$('tick').animate([{transform:'rotate(-14deg)'},{transform:'none'}],{duration:110})}if(p<1)requestAnimationFrame(run)};$('tick').style.transformOrigin='0 -118px';requestAnimationFrame(run);
 await pause(6250);on=false;set(end);go.disabled=true;stopMusic();[523,659,784,1047,1319,1568].forEach((f,i)=>bell(f,i*.09,.13));const[x,y,,h]=mid($('wh'));burst(x,y-h*.38,110,FEST,12,{k:2,s:6});burst(x,y,60,FEST,14);coins(40);await wait(1200);o.style.display='none'}
const JC={MINI:'#17a267',MINOR:'#1b8fe0',MAJOR:'#e8458b',MAXI:'#c4162c',GRAND:'#e0a100'};
async function wheel(g,land){
 party();jingle();clearWins();last.forEach((col,r)=>col.forEach((c,y)=>{if(c.s=='B'){const e=cell(r,y);pop(e.firstElementChild,1.5);const[a,b]=mid(e);burst(a,b,40,FEST,9,{k:2,s:6})}}));await wait(800);
 const m=MULT(g.filter(col=>col.some(c=>c.s=='B')).length),hit=land?WHEEL.find(x=>x[0]==land):pick(WHEEL,2),N={I:'Ignite',M:'Dual',L:'Lights'},BC={I:'#ff7a1f',M:'#a45bff',L:'#ff3b52'};
 await spinWheel(`${m>1?m+'× ':''}Eevee’s Bonus Wheel`,WHEEL.map(([k,x],i)=>JP[k]?{t:[cap(k),short(JP[k]*m*bet)],f:12.5,m:1,c:JC[k]}:{t:k=='IML'?['All','three']:[...k].map(f=>N[f]),f:12.5,c:k=='IML'?'#0b7f8c':['#17408f','#0f6b48'][i%2],balls:[...k].map(f=>BC[f])}),WHEEL.indexOf(hit));
 if(!JP[hit[0]]){const cells=Array(15).fill(0).map(()=>({s:'T'}));shuffle([...cells.keys()]).slice(0,6).forEach(n=>cells[n]=coin());tint(cells.filter(c=>c.s=='C'),hit[0]);return holdSpin([cells],m)}
 const win=await boost2(JP[hit[0]]*m*bet,{money,tone,coins});party();coins(120);shake(12,700);award(win);await bigWin(win);await popup(`<h2>${cap(hit[0])} jackpot!</h2><div class="huge">${money(win)}</div>${boostNote()}${m>1?`<p>${money(JP[hit[0]]*bet)} × ${m} for ${m+2} Eevees</p>`:''}`,'Collect');return win}

/* ---------- controls ---------- */
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred;clearWins();show();}ui()};
$('den').onclick=()=>{if(busy)return;
 const H=`<h2>Coin size</h2><p>Bets, wins, bonuses and jackpots all scale together.</p><div class="dens">${DENS.map(d=>`<button data-d="${d}" class="${d==den?'on':''}"><b>${coinText(d)}</b><span>Bets ${coinText(BETS[0]*d)} to ${coinText(BETS.at(-1)*d)}<br>Grand ${short(JP.GRAND*BETS[0]*d)} to ${short(JP.GRAND*BETS.at(-1)*d)}</span></button>`).join('')}</div><button id="no" class="alt">Close</button>`;
 open(H);$('no').onclick=close;
 $('over').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{den=+b.dataset.d;bet=cred*den;close();clearWins();show();ui();say(bal<bet?'Deposit or pick a smaller bet':`Playing ${coinText(den)} coins`)})};
$('bets').onclick=e=>{const b=+e.target.dataset.b;if(b&&!busy){cred=b;bet=cred*den;clearWins();ui();show()}};
const press=()=>{if(ready){const r=ready;ready=null;r()}else skippable?hurry():spin()};$('spin').onclick=press;
/* Space and Enter play the game whatever was clicked last. The Spin button never keeps focus, because a browser
   can swallow keys sent to a focused button once it is switched off (as it is during bonuses). */
const isUp=id=>$(id)&&!['','none'].includes($(id).style.display);
function playKey(){
 if(isUp('over')){$('ok')?.click();return}   // a win or bonus card
 if(isUp('wheelr')){$('go').click();return}  // the prize wheel
 if(isUp('heist'))return;                    // the heist is played by picking items
 if(!$('spin').disabled)press();
}
$('spin').addEventListener('focus',()=>{if(!$('spin').matches(':focus-visible'))$('spin').blur()});
addEventListener('keydown',e=>{
 if(e.key=='Escape'&&isUp('over')&&$('no'))close();
 if(e.code!='Space'&&e.key!='Enter')return;
 const a=document.activeElement,box=['over','wheelr','heist'].find(isUp);
 if(a&&a.matches('input,select,textarea'))return;
 // inside an open card the chosen button works as usual; on the table, so does one reached with Tab
 if(a&&a.matches('button,a')&&a!=$('spin')&&!a.disabled&&(box?$(box).contains(a):a.matches(':focus-visible')&&tabbed)){if(e.repeat)e.preventDefault();return}
 e.preventDefault();if(e.repeat)return;if(a&&a!=document.body)a.blur();playKey();
});
let tabbed=false;addEventListener('keydown',e=>{if(e.key=='Tab')tabbed=true},true);addEventListener('pointerdown',()=>tabbed=false,true);
$('cash').onclick=()=>{if(busy||bal<=0)return;const a=bal;tellEvent('cash',a);bal=0;ui();for(let i=0;i<24;i++)tone(2200+rnd(1800),i*.05,.1,'triangle',.07);coins(60);if(!inLobby)popup(`<h2>Cashed out</h2><div class="huge">${money(a)}</div>`,'Done')};
$('dep').onclick=()=>{if(busy)return;open('<h2>Deposit</h2><label>Play money $ <input id="amt" type="text" inputmode="decimal" autocomplete="off" maxlength="18" style="width:178px"></label><p id="err" role="alert"></p><div class="side"><button id="put">Deposit</button><button id="no" class="alt">Cancel</button></div>');
 const put=()=>{const c=Math.round(dollars('amt')/DENOM);const no=depositProblem(c);if(no){$('err').textContent=no;return}bal+=c;tellEvent('deposit',c);close();ui();say('Good luck!');[784,1047,1319].forEach((f,i)=>bell(f,i*.09))};$('put').onclick=put;$('no').onclick=close;$('amt').onkeydown=e=>{if(e.key=='Enter')put()};$('amt').focus()};
$('mute').onclick=()=>{muted=!muted;$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};
$('help').onclick=()=>popup(`<h2>How to play</h2><p class="l">Match 3 or more from the left on any of 25 lines. Sydney is wild on the middle three reels.</p><p class="l"><b>Eevee’s Wheel:</b> 3 Eevees spin it for a Hold &amp; Spin with special features, or the Major, Maxi or Grand. 4 Eevees double whatever it lands on and 5 triple it.</p><p class="l"><b>Hold &amp; Spin:</b> 6 or more ornaments lock in place. Colored ones turn on features:</p>${['I','M','L'].map(ftRow).join('')}<h2 style="font-size:23px">Pays per line, × bet</h2><div class="ptab"><span></span><b>3</b><b>4</b><b>5</b>${Object.keys(S).filter(k=>S[k].pay).map(k=>symbol(k)+S[k].pay.map(p=>`<span>${(p*M.K/25).toFixed(2)}</span>`).join('')).join('')}</div><p>Pays back about 96% over time. Play money only.</p>`,'Got it');
last=[0,1,2,3,4].map(makeReel);show();ui();
}
