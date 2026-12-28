{
/* Denomination: a bet is a number of credits, and a credit is worth 1, 2, 5 or 25 cents. Every prize is a
   multiple of the bet, so wins, bonuses and jackpots all scale with it and the odds stay the same. */
const DENS=[1,2,5,25,100];let den=1,cred=10;
const fmt=(c,d)=>'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:2});
const short=c=>c>=1e8?tiny(c):fmt(c,c>=1e4&&Math.round(c)%100==0?0:2),coinText=c=>tiny(c)||(c>=1e5&&c%1e5==0?'$'+c/1e5+'K':c<100?c+'¢':fmt(c,c%100?2:0));
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms)),rnd=n=>Math.random()*n|0;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const DENOM=.01,BETS=[10,25,50,75,100],COL=['#2fe3d2','#ffe23d','#ff5a2e'];
const VOL=[{n:'Drip',p:'Second wave',d:'When respins run out, a wave washes in one gem and two more respins. Once per bonus.'},
 {n:'Zap',p:'Doubles gems',d:'Every respin that lands a gem fires lightning at the board and doubles one gem.'},
 {n:'Toast',p:'Boosts neighbors',d:'Some gems land flaming HOT. Every gem touching one, corners included, gains 2× your bet.'}];
const money=c=>c>=1e8?fmt(Math.round(c/100)*100,0):fmt(c,2),round=x=>Math.floor(x+Math.random());
let bal=0,bet=10,busy=false,muted=false,force=null,skippable=false,skip=false,ready=null,hurry=()=>{},g,lv=[1,2,0];

/* ---------- sound ---------- */
let ac,noiseBuf,seq=0;
// In Dandito's Casino the lobby frames this page: go quiet while the player is elsewhere, and report the balance.
const inLobby=parent!==window&&window.name=='dandito-lobby';let away=false;addEventListener('message',e=>{if(!inLobby||e.source!==parent)return;if(e.data=='lobby-key')playKey();if(e.data=='lobby-hide'){away=true;ac&&ac.suspend()}if(e.data=='lobby-show'){away=false;ac&&ac.resume()}if(Number.isFinite(e.data?.add)){bal+=e.data.add;ui()}});
const tellEvent=(ev,n=0)=>{if(inLobby)parent.postMessage({ev,n},'*')}; // deposit, spin, cash: the lobby keeps score
const tellLobby=()=>{if(inLobby)parent.postMessage({balance:bal,busy},'*')};
const wake=()=>{try{ac||=new(window.AudioContext||window.webkitAudioContext)();if(ac.state!='running')ac.resume()}catch{}};
['touchend','click','keydown'].forEach(e=>addEventListener(e,wake,true));
function tone(f,t=0,d=.15,type='triangle',vol=.1,to){
 if(muted||away||!ac)return;const o=ac.createOscillator(),v=ac.createGain(),s=ac.currentTime+t;
 o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);
 v.gain.setValueAtTime(vol,s);v.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(v).connect(ac.destination);o.start(s);o.stop(s+d);
}
function noise(t=0,d=.3,f=800,vol=.2,to=f,type='bandpass'){
 if(muted||away||!ac)return;if(!noiseBuf){noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const b=noiseBuf.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
 const n=ac.createBufferSource(),q=ac.createBiquadFilter(),v=ac.createGain(),s=ac.currentTime+t;n.buffer=noiseBuf;n.loop=true;q.type=type;
 q.frequency.setValueAtTime(f,s);q.frequency.exponentialRampToValueAtTime(to,s+d);v.gain.setValueAtTime(vol,s);v.gain.exponentialRampToValueAtTime(.001,s+d);
 n.connect(q).connect(v).connect(ac.destination);n.start(s);n.stop(s+d);
}
const N=k=>220*2**(k/12),PENTA=[0,2,4,7,9],pent=i=>N(PENTA[(i%5+5)%5]+12*Math.floor(i/5));
const mar=(i,t=0,v=.12)=>{tone(pent(i),t,.32,'sine',v);tone(pent(i)*4,t,.06,'sine',v*.35)};
const snd={
 stop:r=>{tone(120-r*6,0,.12,'sine',.3,60);noise(0,.05,1800,.08)},
 gem:n=>{mar(8+n%9);tone(pent(13+n%9),.05,.4,'sine',.05)},
 gulp:()=>{tone(180,0,.16,'sine',.2,420)},
 rumble:d=>{noise(0,d,90,.7,60,'lowpass');for(let i=0;i<d*8;i++)tone(46,i/8,.12,'sine',.3)},
 boom:()=>{noise(0,1.1,1500,.6,70,'lowpass');tone(110,0,.9,'sine',.45,28)},
 zap:()=>{tone(1900,0,.2,'sawtooth',.09,90);noise(0,.25,4200,.25,600)},
 heat:()=>noise(0,.5,300,.35,2600),
 wave:()=>{noise(0,1.5,300,.5,1500);noise(.7,1,1800,.3,300)},
 win:n=>{for(let i=0;i<Math.min(9,3+n);i++)mar(7+i,i*.075,.13)},
 fan:()=>{[5,7,9,10,9,10,12,14,15].forEach((k,i)=>{mar(k,i*.13,.17);tone(pent(k-5),i*.13,.22,'square',.03)})},
 tense:d=>{for(let i=0;i<d*9;i++)tone(200*2**(i/14),i/9,.09,'triangle',.07)},
 cash:()=>{for(let i=0;i<18;i++)tone(1800+rnd(1500),i*.05,.09,'triangle',.06)}
};
// An original two-bar marimba groove; it speeds up as the ladder climbs
const RIFF=[5,-1,7,9,-1,8,-1,7,5,-1,4,5,-1,7,-1,-1, 5,-1,7,9,-1,10,-1,12,-1,10,9,-1,7,8,5,-1],BASS=[0,0,3,0,-2,-2,1,2];
function music(on,rung=0){clearInterval(seq);seq=0;if(!on)return;let i=0;const step=125-rung*6;
 seq=setInterval(()=>{if(document.hidden||away)return;const k=RIFF[i%32];if(k>=0)mar(k+(i%64>31?2:0),0,.07);if(i%4==0)tone(pent(BASS[(i/4|0)%8]-5),0,.3,'triangle',.17);noise(0,.03,6500,i%4==2?.09:.035);if(i%8==0)tone(100,0,.13,'sine',.28,45);i++},step)}

/* ---------- canvas effects ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let P=[],bolts=[],W,H,shakeT=0;
const sv=document.createElement('canvas'),sx=sv.getContext('2d');sv.setAttribute('aria-hidden','true');cv.before(sv);let SH=0;
const size=()=>{const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);SH=Math.min(H,Math.ceil($('scene').getBoundingClientRect().bottom)+4);sv.style.cssText=`position:fixed;left:0;top:0;width:100%;height:${SH}px;pointer-events:none;z-index:8;display:none`;sv.width=W*d;sv.height=SH*d;sx.setTransform(d,0,0,d,0,0)};addEventListener('resize',size);size();
const mid=el=>{const b=el.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2,b.width,b.height]};
function fount(x,y,n,cols,pow=8,o={}){if(calm)return;for(let i=0;i<n&&P.length<700;i++){const a=-Math.PI/2+(Math.random()-.5)*(o.arc??1.3),v=pow*(.4+Math.random()*.8);P.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,g:o.g??.28,l:1,d:(o.d??.014)*(.7+Math.random()*.7),s:(o.s??4)*(.5+Math.random()),c:cols[rnd(cols.length)],k:o.k||0,a:Math.random()*6})}}
const coins=n=>{if(!calm)for(let i=0;i<n;i++)P.push({x:Math.random()*W,y:-20-Math.random()*200,vx:Math.random()*2-1,vy:2+Math.random()*3,g:.12,l:1,d:.006,s:9+rnd(6),c:'#ffd23d',k:1,a:Math.random()*6})};
const shake=(a=6,d=400)=>calm||document.querySelector('main').animate([...Array(9)].map((_,i)=>({transform:`translate(${(i%2?1:-1)*a*(1-i/8)}px,${(i%3-1)*a*.5*(1-i/8)}px)`})),{duration:d});
function bolt(a,b){const p=[a];for(let i=1;i<9;i++)p.push([a[0]+(b[0]-a[0])*i/9+(Math.random()-.5)*46,a[1]+(b[1]-a[1])*i/9+(Math.random()-.5)*20]);p.push(b);bolts.push({p,l:1})}
let amb=0,vols=[];
// at most 60 pictures a second, 30 while only the volcanoes are smoking, and none while the page rests
let drawing=true,drawn=0;addEventListener('wakeup',()=>{if(!drawing){drawing=true;requestAnimationFrame(loop)}});
function loop(now=0){if((resting||away)&&!P.some(p=>p.k!=2)&&!bolts.length){drawing=false;return}const slow=!bolts.length&&!P.some(p=>p.k!=2);slow?setTimeout(()=>requestAnimationFrame(loop),now-drawn<30?0:26):requestAnimationFrame(loop);if(now-drawn<(slow?30:14))return;drawn=now;
 if(!calm&&!away&&now-amb>420){amb=now;const v=vols[rnd(3)];if(v){const[x,y]=mid(v.querySelector('.crater')),aw=v.classList.contains('awake');fount(x,y,aw?12:1,aw?[COL[vols.indexOf(v)],'#fff']:['#fff7ea'],aw?6:1,aw?{s:3}:{g:-.012,d:.009,s:11,k:2,arc:.6})}}
 if(!P.length&&!bolts.length&&!loop.dirty)return;const some=P.length+bolts.length,x=slow?sx:cx;if(loop.dirty||some){x.clearRect(0,0,W,H);const s=slow&&some?'block':'none',f=!slow&&some?'block':'none';if(sv.style.display!=s){sv.style.display=s;sx.clearRect(0,0,W,H)}if(cv.style.display!=f){cv.style.display=f;cx.clearRect(0,0,W,H)}}loop.dirty=some;
 const n=slow?2:1;P=P.filter(p=>(p.l-=p.d*n)>0&&p.y<H+40);
 for(const p of P){for(let i=0;i<n;i++){p.vy+=p.g;p.x+=p.vx;p.y+=p.vy;p.a+=.16}x.globalAlpha=p.k==2?p.l*.4:Math.min(1,p.l*2);x.fillStyle=p.c;x.beginPath();
  if(p.k==1){x.ellipse(p.x,p.y,Math.abs(Math.cos(p.a))*p.s+1,p.s,0,0,7);x.fill();x.strokeStyle='#a86a00';x.lineWidth=2;x.stroke()}else{x.arc(p.x,p.y,p.k==2?p.s*(1.7-p.l):p.s*p.l+.5,0,7);x.fill()}}
 for(const b of bolts){b.l-=.05;x.globalAlpha=Math.max(0,b.l);for(const[w,c]of[[12,'#ffe23d88'],[4,'#fff']]){x.lineWidth=w;x.strokeStyle=c;x.beginPath();b.p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.stroke()}}
 bolts=bolts.filter(b=>b.l>0);x.globalAlpha=1;
}

/* ---------- volcanoes ---------- */
const CONE=['M14 132Q44 112 58 50 80 40 102 50 116 112 146 132Z','M22 132Q50 100 62 36 80 28 98 36 110 100 138 132Z','M6 132Q34 118 48 62 80 50 112 62 126 118 154 132Z'],TOP=[50,36,62],RX=[22,18,32],ROCK=['#4b7fa0','#8569b8','#a85a48'],DARK=['#335d7a','#64499a','#7f3d33'];
function volcano(i){
 const y=TOP[i],f=y+42,rx=RX[i],c=COL[i];
 return `<div class="vol" style="--k:${c};--lv:${lv[i]};--d:-${i*1.1}s"><svg viewBox="0 0 160 170" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><ellipse cx="80" cy="134" rx="78" ry="13" fill="#ffe2ae"/><g class="cone"><g class="breath">
 <ellipse class="glow" cx="80" cy="${y-4}" rx="${rx+24}" ry="26" fill="${c}"/><path d="${CONE[i]}" fill="${ROCK[i]}" stroke="${DARK[i]}" stroke-width="4" stroke-linejoin="round"/><path d="M${80+rx} ${y} Q${112} 112 ${i==2?150:140} 131H104Q100 90 ${80+rx} ${y}Z" fill="${DARK[i]}" opacity=".6"/>
 <ellipse class="crater" cx="80" cy="${y}" rx="${rx}" ry="8" fill="${DARK[i]}"/><ellipse cx="80" cy="${y+1}" rx="${rx-4}" ry="5" fill="${c}"/>
 <path class="drip" d="M${80-rx+3} ${y+2}q4 6 3 26 1 9 6 9t6-9q0-14 4-14t4 24q0 10 6 10t6-10q0-26 4-30t${Math.max(2,rx*2-40)}-6Z" fill="${c}"/>
 <g class="shut" stroke="#24110f" stroke-width="5" stroke-linecap="round" fill="none"><path d="M54 ${f+4}q8 8 16 0M90 ${f+4}q8 8 16 0"/><ellipse cx="80" cy="${f+20}" rx="4" ry="5" fill="#24110f" stroke="none"/></g>
 <g class="open"><circle cx="62" cy="${f}" r="12" fill="#fff"/><circle cx="98" cy="${f}" r="12" fill="#fff"/><circle cx="64" cy="${f-1}" r="6" fill="#24110f"/><circle cx="96" cy="${f-1}" r="6" fill="#24110f"/><path d="M62 ${f+16}q18 22 36 0Z" fill="#24110f"/><path d="M70 ${f+22}q10 8 20 0-10-7-20 0" fill="#ff7a8a"/></g>
 <circle cx="46" cy="${f+15}" r="6" fill="${c}" opacity=".5"/><circle cx="114" cy="${f+15}" r="6" fill="${c}" opacity=".5"/></g></g>
 <text class="zz" x="112" y="${y}">z</text><g><path d="M${i%2?18:142} 136q-3-16 2-32" stroke="#8a5a2e" stroke-width="5" fill="none"/><path d="M${i%2?20:144} 104q-14-10-20 3 11-5 20-3-3-14 10-13-7 5-10 13 14-2 14 10-6-8-14-10" fill="#2fa84f" stroke="#14602c" stroke-width="1.5"/></g></svg><div class="tag"><b>${VOL[i].n}</b><br><span>${VOL[i].p}</span></div></div>`;
}
$('scene').insertAdjacentHTML('beforeend',[0,1,2].map(volcano).join(''));
vols=[...document.querySelectorAll('.vol')];requestAnimationFrame(loop);
const crater=i=>mid(vols[i].querySelector('.crater')),level=(i,v)=>{lv[i]=Math.max(0,Math.min(6,v));vols[i].style.setProperty('--lv',lv[i])};

/* ---------- drawing ---------- */
const LC={A:'#ff6a4a',K:'#31b8b0',Q:'#f06aa6',J:'#8fce46'};
const gem=(c,txt)=>{const t=txt??short(c.v*bet);return `<div class="gem g${c.k} ${t.length>6?'xlong':t.length>5?'long':''} ${c.hot?'hot':c.warm?'warm':''}"><svg><use href="#gem"/></svg><b>${t}</b></div>`};
const art=c=>!c?'':c.s=='O'?gem(c):LC[c.s]?`<b class="ltr" style="color:${LC[c.s]}">${c.s}</b>`:`<svg><use href="#s-${c.s}"/></svg>${c.s=='W'?'<b class="w">WILD</b>':''}`;
const cellHTML=c=>`<div class="cell">${art(c)}</div>`;
const reels=[0,1,2,3,4].map(()=>{const d=document.createElement('div');d.className='reel';d.innerHTML='<div class="strip"></div>';$('reels').insertBefore(d,$('wave'));return d});
const strip=r=>reels[r].firstElementChild,cell=i=>strip(i/3|0).children[i%3];
const show=()=>g.forEach((col,r)=>strip(r).innerHTML=col.map(cellHTML).join(''));
function ui(){
 tellLobby();
 for(const k in JP)$('j-'+k).textContent=short(JP[k]*bet);
 {const t=money(bal);$('bal').textContent=t;$('bal').style.setProperty('--fit',Math.min(1,(den>2?8:9)/t.length))}$('den').textContent=coinText(den);$('den').setAttribute('aria-label',`Coin size ${coinText(den)}. Change it`);$('den').disabled=busy;if(bal>=bet&&$('msg').textContent=='Deposit or pick a smaller bet')$('msg').textContent='Good luck!';$('bets').classList.toggle('tight',den>1);$('spin').textContent=skippable?'Stop':ready||document.body.classList.contains('bonus')?'Respin':'Spin';$('spin').classList.toggle('go',!!ready);
 {const h=BETS.map(b=>`<button data-b="${b}" class="${b==cred?'on':''}" ${busy?'disabled':''} aria-label="Bet ${money(b*den)}">${coinText(b*den)}</button>`).join('');if(h!=ui.bets)$('bets').innerHTML=ui.bets=h}
 $('cash').disabled=busy||!bal;$('dep').disabled=busy;if(document.activeElement==$('spin'))$('spin').blur();$('spin').disabled=!skippable&&!ready&&(busy||bal<bet);
}
const say=t=>$('msg').textContent=t;
const live=new Set(),anim=(el,k,o)=>{const a=el.animate(k,o);live.add(a);a.finished.catch(()=>{}).then(()=>live.delete(a));if(skip)a.finish();return a.finished.catch(()=>{})};
const pause=ms=>new Promise(r=>{if(skip)return r();const t=setTimeout(r,ms);hurry=()=>{skip=true;clearTimeout(t);live.forEach(a=>a.finish());r()}});
// Special moments can't be hurried: drop any skip already pressed and switch the button off
const lock=()=>{skip=false;hurry=()=>{};skippable=false;ui()};
async function count(el,from,to,D,pre=''){const t0=performance.now();for(;;){const p=skip||!D?1:Math.min(1,(performance.now()-t0)/D);el.textContent=pre+(el.closest('.gem,.ball')?short:money)(from+(to-from)*(1-(1-p)**2));if(p==1)return;await new Promise(r=>requestAnimationFrame(r))}}

/* ---------- a spin ---------- */
async function spin(){
 if(busy||bal<bet)return;busy=true;skip=false;skippable=true;bal-=bet;tellEvent('spin');$('info').textContent='';say('');ui();
 document.querySelectorAll('.lizard,.lines').forEach(e=>e.remove());reels.forEach(r=>r.classList.remove('lose'));
 force||=lucky(.0256,()=>{const n=grade();return n?{six:true,wake:shuffle([0,1,2]).slice(0,1+n)}:{six:true}});const d=deal(force||{});force=null;const old=g;g=d.g;
 if(d.tremor){say('Tremor! Gems are falling');snd.rumble(1.3);shake(7,1300);vols.forEach(v=>{v.classList.add('peek');setTimeout(()=>v.classList.remove('peek'),1500)})}
 const stops=[0,1,2,3,4].map(r=>{
  const n=9+r*5+(d.tremor?12:0),s=strip(r);
  s.innerHTML=[...g[r],...Array.from({length:n},()=>rcell(r)),...old[r]].map(cellHTML).join('');
  return anim(s,[{transform:`translateY(calc(var(--c)*-${n+3}))`},{transform:'translateY(calc(var(--c)*.13))',offset:.92,easing:'ease-out'},{transform:'none'}],{duration:620+r*230+(d.tremor?900:0),easing:'cubic-bezier(.25,.4,.5,1)'}).then(()=>{
   while(s.children.length>3)s.lastChild.remove();snd.stop(r);
   g[r].forEach((c,y)=>{if(c.s=='O'){snd.gem(r*2+y);const[x,yy]=mid(cell(r*3+y));fount(x,yy,8,[COL[c.k],'#fff'],4,{arc:6,g:.1,d:.04})}})})});
 hurry=()=>{skip=true;live.forEach(a=>a.finish())};
 if(d.tremor)lock();
 await Promise.all(stops);lock();say('');
 let total=0;
 if(d.win){
  if(d.geckos.length){say('Gecko climb!');await Promise.all(d.geckos.map(async(r,n)=>{
   const l=document.createElement('div');l.className='lizard';l.innerHTML='<svg preserveAspectRatio="xMidYMid meet"><use href="#s-W3"/></svg><b class="w">WILD</b>';reels[r].append(l);
   [0,1,2,3].forEach(k=>tone(500+k*160+n*60,k*.07,.08,'square',.035));
   await anim(l,[{transform:'translateY(100%)'},{transform:'translateY(30%)',offset:.4},{transform:'translateY(38%)',offset:.55},{transform:'none'}],{duration:620,easing:'ease-in-out'})}))}
  total=round(d.win*bet);reels.forEach(r=>r.classList.add('lose'));d.hit.forEach(i=>cell(i).classList.add('win'));winLines($('reels'),d.won.map(w=>w.filter(([r,y])=>y==1||!d.geckos.includes(r))),5,3);
  if(total){snd.win(Math.min(6,d.win*2|0));bal+=total;ui();$('info').textContent='Win '+money(total);d.win>=10?await bigWin(total):0}
 }
 const flying=feed(d);
 if(d.wake.length){await flying;total+=await bonus(d)}
 if(total)say(total>=bet*10?'What a haul!':total>=bet?'Nice one':'A little back');else say(d.g.flat().filter(c=>c.s=='O').length==SIX-1?'So close! 6 gems wake a volcano':'Feed the volcanoes');
 skippable=false;busy=false;ui();
}
// gems fly from the reels into their volcano; it swells, stirs and sometimes wakes
async function feed(d){
 const jobs=[];d.g.flat().forEach((c,i)=>{if(c.s!='O')return;
  const a=cell(i).getBoundingClientRect(),[x,y]=crater(c.k),f=document.createElement('div');f.innerHTML=gem(c);f.style.cssText=`position:fixed;z-index:6;pointer-events:none;left:${a.x}px;top:${a.y}px;width:${a.width}px;height:${a.height}px`;document.body.append(f);
  const dx=x-a.x-a.width/2,dy=y-a.y-a.height/2;
  jobs.push(f.animate([{transform:'none'},{transform:`translate(${dx*.55}px,${dy-50}px) scale(.8) rotate(160deg)`,offset:.65},{transform:`translate(${dx}px,${dy}px) scale(.15) rotate(300deg)`}],{duration:560,easing:'ease-in'}).finished.then(()=>{
   f.remove();snd.gulp();fount(x,y,14,[COL[c.k],'#fff'],6);level(c.k,lv[c.k]+(Math.random()<.55?1:0));
   vols[c.k].animate([{transform:'scale(1.09,.93)'},{transform:'scale(.97,1.05)'},{transform:'none'}],{duration:320});
   if(!d.wake.length&&Math.random()<.07+lv[c.k]*.02)stir(c.k)}))});
 await Promise.all(jobs);
}
function stir(i){vols[i].classList.add('peek');snd.rumble(.9);setTimeout(()=>{vols[i].classList.remove('peek');level(i,lv[i]-1);tone(300,0,.5,'sine',.12,130)},950)}

/* ---------- big win ---------- */
async function bigWin(amt){
 const x=amt/bet,b=$('big');b.children[0].textContent=x>=100?'Cataclysmic!':x>=50?'Volcanic!':x>=25?'Huge win!':'Big win!';b.style.display='grid';
 lock();setTimeout(()=>{if(b.style.display=='grid'){skippable=true;ui()}},1200);snd.fan();coins(x>=50?120:60);shake(8,600);
 b.children[0].animate([{transform:'scale(.2) rotate(-8deg)'},{transform:'scale(1.15) rotate(2deg)'},{transform:'none'}],{duration:500});
 await Promise.all([count(b.children[1],0,amt,Math.min(4500,1400+x*25)),(async()=>{for(let i=0;i<Math.min(9,3+x/25)&&!skip;i++){fount(W*(.2+Math.random()*.6),H*.75,45,['#ffd23d','#ff9d3c','#fff'],15);await pause(500)}})()]);
 await wait(skip?250:900);b.style.display='none';
}

/* ---------- volcano bonus ---------- */
function popup(html,label,ms){return new Promise(res=>{const o=$('over');o.innerHTML=`<div class="card">${html}<button id="ok">${label}</button></div>`;o.style.display='grid';o.firstChild.animate([{transform:'scale(.6)',opacity:0},{transform:'scale(1.04)',opacity:1},{transform:'none'}],{duration:320});$('over').focus({preventScroll:true});const t0=performance.now();$('ok').onclick=()=>{if(performance.now()-t0<450)return;o.style.display='none';res()}})}
const gemIcon=k=>`<svg style="color:${COL[k]}"><use href="#gem"/></svg>`;
async function bonus(d){
 skip=false;skippable=false;ui();
 for(const[n,k]of d.wake.entries()){
  if(n>=d.direct){ // set off by the volcano that erupted first: throw a lava bomb across
   const p=d.wake[0],[x,y]=crater(p),[X,Y]=crater(k),f=document.createElement('div');say(`${VOL[p].n} sets off ${VOL[k].n}!`);f.className='fireball';f.style.cssText=`left:${x-24}px;top:${y-24}px;width:48px;height:48px;background:radial-gradient(circle,#fff 0 18%,${COL[p]} 55%,${COL[p]}00)`;document.body.append(f);fount(x,y,50,[COL[p],'#fff'],12);tone(300,0,.6,'sine',.18,1000);
   await f.animate([{transform:'scale(.4)'},{transform:`translate(${(X-x)/2}px,${Math.min(0,Y-y)-70}px) scale(1.5)`,easing:'ease-in'},{transform:`translate(${X-x}px,${Y-y}px) scale(.8)`}],{duration:750,easing:'ease-out'}).finished;f.remove();fount(X,Y,40,[COL[p],COL[k]],9);snd.gulp();shake(6,250)}
  else say((d.six&&!n?d.g.flat().filter(c=>c.s=='O').length+' gems! ':'')+VOL[k].n+' is stirring...');vols[k].classList.add('peek');snd.rumble(1.4);snd.tense(1.4);shake(4,1400);await wait(1400);
  vols[k].classList.remove('peek');vols[k].classList.add('awake');level(k,6);const[x,y]=crater(k);fount(x,y,160,[COL[k],COL[k],'#fff'],15,{d:.009,s:6});snd.boom();shake(13,700);say(VOL[k].n+' is awake!');await wait(850)}
 vols.forEach((v,i)=>v.classList.toggle('dim',!d.wake.includes(i)));
 await popup(`<h2>${d.wake.length==3?'Full eruption!':d.wake.map(k=>VOL[k].n).join(' + ')+' woke up!'}</h2>${d.wake.map(k=>`<div class="pw">${gemIcon(k)}<div><b>${VOL[k].n}: ${VOL[k].p.toLowerCase()}</b><br>${VOL[k].d}</div></div>`).join('')}<p>Press Respin. Gems lock in place, and each new gem resets you to 3 respins. Fill a reel and it bursts: it pays, clears, and climbs the lava ladder.</p>${d.wake.length<3?'<p>Watch for a gem of another colour. It might wake its volcano too and add that power on top.</p>':''}`,'Start');
 document.querySelectorAll('.lizard,.lines').forEach(e=>e.remove());reels.forEach(r=>r.classList.remove('lose'));$('info').textContent='';document.body.classList.add('bonus');
 const h=begin(d.wake,d.g.flat()),view=h.c.map((c,i)=>c&&!h.seed.includes(i)?{...c}:null);let paid=0,first=true;
 const put=i=>{cell(i).className='cell';cell(i).innerHTML=view[i]?gem(view[i]):''};
 reels.forEach((_,r)=>strip(r).innerHTML='<div class="cell"></div>'.repeat(3));view.forEach((_,i)=>put(i));
 const ladder=n=>$('ladder').innerHTML=[1,2,3,4,5,6,7,8,9].map(k=>`<i class="${k<=n?'on':k==n+1?'next':''}">${RUNG[k]?RUNG[k][0]+RUNG[k].slice(1).toLowerCase():'&nbsp;'}</i>`).join('');
 const left=n=>$('left').innerHTML=[1,2,3].map(k=>`<b class="${k<=n?'on':''}">${k}</b>`).join('');
 const pop=(i,s=1.45)=>anim(cell(i).firstElementChild||cell(i),[{transform:`scale(${s})`},{transform:'scale(.92)'},{transform:'none'}],{duration:320});
 const spark=(i,k,n=14)=>{const[x,y]=mid(cell(i));fount(x,y,n,[COL[k],'#fff'],6,{arc:6,g:.12,d:.03})};
 const total=async(add,D=500)=>{const a=paid;paid+=add;await count($('info'),a*bet,paid*bet,D,'Bonus ')};
 const banner=t=>{const b=$('banner');b.style.display=t?'grid':'none';if(t){b.textContent=t;b.animate([{transform:'scale(.7)'},{transform:'scale(1.05)'},{transform:'none'}],{duration:260})}};
 // Toast's move, slowed down: spotlight, shockwave, then a fireball and a big "+" for every gem it reaches
 async function heat(e){
  const box=$('reels').getBoundingClientRect(),spot=(i,cls,txt='')=>{const[x,y]=mid(cell(i)),d=document.createElement('b');d.className=cls;d.textContent=txt;d.style.left=x-box.x+'px';d.style.top=y-box.y+'px';$('reels').append(d);return d};
  const[hx,hy,w]=mid(cell(e.i)),n=e.to.length,v=vols[2],add=short(heatBy()*bet);
  $('reels').classList.add('heating');[e.i,...e.to.map(x=>x[0])].forEach(i=>cell(i).classList.add('near'));
  banner(`Toast heats ${n} gem${n>1?'s':''}! +${add}${n>1?' each':''}`);
  const[tx,ty]=crater(2);fount(tx,ty,70,['#ff5a2e','#ffb02e','#ffe27a'],12,{s:6});v.animate([{transform:'none'},{transform:'scale(1.25,.85)'},{transform:'scale(.95,1.3) translateY(-10px)'},{transform:'none'}],{duration:600});
  snd.heat();snd.rumble(.6);pop(e.i,1.6);await pause(520);
  const ring=spot(e.i,'ringv');snd.boom();shake(8,380);fount(hx,hy,70,['#ff7a1a','#ffe27a','#ff3b1a'],10,{arc:6,g:-.03,d:.025,s:8});anim(ring,[{transform:'scale(.1)',opacity:1},{transform:'scale(1)',opacity:1,offset:.65},{transform:'scale(1.15)',opacity:0}],{duration:560,easing:'ease-out'}).then(()=>ring.remove());await pause(260);
  for(const[k,[j,val]]of e.to.entries()){
   const[x,y]=mid(cell(j)),f=document.createElement('div'),s=w*.7;f.className='fireball';f.style.cssText=`left:${hx-s/2}px;top:${hy-s/2}px;width:${s}px;height:${s}px`;document.body.append(f);tone(320+k*50,0,.22,'sawtooth',.05,900+k*80);
   await anim(f,[{transform:'scale(.5)'},{transform:`translate(${(x-hx)*.5}px,${(y-hy)*.5-w*.35}px) scale(1.3)`,offset:.5},{transform:`translate(${x-hx}px,${y-hy}px) scale(.9)`}],{duration:250,easing:'ease-in'});f.remove();
   const from=view[j].v;view[j].v=val;view[j].warm=true;put(j);cell(j).classList.add('near');pop(j,1.55);spark(j,2,30);snd.gem(6+k);noise(0,.2,1400,.25,300);if(!skip)count(cell(j).querySelector('.gem b'),from*bet,val*bet,380);
   const p=spot(j,'plusv','+'+add);p.animate([{transform:'scale(.2)'},{transform:'scale(1.3)',offset:.18},{transform:'none',offset:.3},{transform:'translateY(-14%)',opacity:1,offset:.8},{transform:'translateY(-70%)',opacity:0}],{duration:skip?1:1500}).finished.then(()=>p.remove(),()=>p.remove());await pause(190)}
  await pause(900);$('reels').classList.remove('heating');document.querySelectorAll('.near').forEach(c=>c.classList.remove('near'));if(view[e.i]){view[e.i].hot=false;put(e.i)}banner()}
 ladder(0);left(3);ui();
 // lava bombs: the awake volcanoes throw the first gems onto the board
 for(const[n,i]of h.seed.entries()){const k=h.c[i].k,[x,y]=crater(k),[a,b,w]=mid(cell(i)),f=document.createElement('div');f.innerHTML=gem(h.c[i]);f.style.cssText=`position:fixed;z-index:6;left:${a-w/2}px;top:${b-w/2}px;width:${w}px;height:${w}px`;document.body.append(f);
  fount(x,y,30,[COL[k],'#fff'],10);tone(300,0,.35,'sine',.15,900);
  await f.animate([{transform:`translate(${x-a}px,${y-b}px) scale(.2)`},{transform:`translate(${(x-a)*.5}px,${y-b-70}px) scale(1.1) rotate(180deg)`,offset:.45},{transform:'rotate(360deg)'}],{duration:430,easing:'ease-in'}).finished;
  f.remove();view[i]={...h.c[i]};put(i);snd.gem(n);spark(i,k);shake(4,180)}
 music(true);
 while(!h.over){
  skippable=false;await new Promise(r=>{ready=r;ui()});
  skip=false;skippable=true;ui();const ev=respin(h);view.forEach((c,i)=>{if(c&&c.warm){c.warm=false;put(i)}});left(Math.max(0,+$('left').querySelectorAll('.on').length-1));
  const open=[...view.keys()].filter(i=>!view[i]);open.forEach(i=>cell(i).classList.add('whirl'));noise(0,.5,900,.09,2400);await pause(420);
  for(const e of ev){
   if(e.t!='land')lock();
   if(e.t=='land'){const land=new Map(e.land);let n=0;
    for(const i of open){const r=i/3|0,need=[0,1,2].every(y=>r*3+y==i||view[r*3+y]);
     if(need){cell(i).classList.add('need');snd.tense(.75);await pause(800)}else await pause(75);
     if(land.has(i)){view[i]=land.get(i);put(i);pop(i);spark(i,view[i].k);snd.gem(view.filter(Boolean).length);n++}else{put(i);if(!skip)tone(150,0,.05,'sine',.08)}}
    // a hot gem with nothing beside it just cools off, and says so
    const used=new Set(ev.filter(x=>x.t=='heat').map(x=>x.i));for(const[i,c]of e.land)if(c.hot&&!used.has(i)){lock();banner('Hot gem, but nothing is touching it');tone(700,0,.5,'sine',.06,180);await pause(850);view[i].hot=false;put(i);banner()}
    if(n){left(3);$('left').animate([{transform:'scale(1.35)'},{transform:'none'}],{duration:300})}}
   // a gem of a sleeping volcano: it stirs, then either joins in (a bonus in the bonus) or drops off again
   if(e.t=='fizz'||e.t=='join'){const v=vols[e.k],[cx,cy]=crater(e.k);cell(e.i).classList.add('near');$('reels').classList.add('heating');banner(`A ${VOL[e.k].n} gem! Will ${VOL[e.k].n} wake up?`);pop(e.i,1.6);spark(e.i,e.k,30);v.classList.remove('dim');v.classList.add('peek');snd.rumble(1.2);snd.tense(1.2);shake(4,1100);await wait(1250);v.classList.remove('peek');$('reels').classList.remove('heating');cell(e.i).classList.remove('near');
    if(e.t=='fizz'){v.classList.add('dim');tone(300,0,.5,'sine',.12,130);banner(`${VOL[e.k].n} went back to sleep`);view[e.i].k=e.to;put(e.i);pop(e.i);await wait(700);banner()}
    else{banner();v.classList.add('awake');level(e.k,6);fount(cx,cy,170,[COL[e.k],COL[e.k],'#fff'],15,{d:.009,s:6});snd.boom();snd.fan();shake(13,700);coins(40);await wait(700);
     await popup(`<h2>Bonus in a bonus!</h2><div class="pw">${gemIcon(e.k)}<div><b>${VOL[e.k].n} joins in: ${VOL[e.k].p.toLowerCase()}</b><br>${VOL[e.k].d}</div></div><p>${VOL[e.k].n} throws in ${e.land.length} more gem${e.land.length==1?'':'s'}, and your respins refill to 3.</p>`,'Keep going');
     for(const[i,c]of e.land){view[i]=c;put(i);const[a,b]=mid(cell(i)),f=document.createElement('div');cell(i).style.visibility='hidden';f.className='fireball';f.style.cssText=`left:${cx-24}px;top:${cy-24}px;width:48px;height:48px;background:radial-gradient(circle,#fff 0 18%,${COL[e.k]} 55%,${COL[e.k]}00)`;document.body.append(f);tone(300,0,.35,'sine',.15,900);
      await f.animate([{transform:'scale(.4)'},{transform:`translate(${(a-cx)*.5}px,${b-cy-70>0?(b-cy)*.3-60:-60}px) scale(1.4)`,offset:.45},{transform:`translate(${a-cx}px,${b-cy}px) scale(.8)`}],{duration:480,easing:'ease-in'}).finished;f.remove();cell(i).style.visibility='';pop(i,1.5);spark(i,e.k,30);snd.gem(6);shake(5,200)}
     left(3);await wait(300)}}
   if(e.t=='heat')await heat(e);
   if(e.t=='zap'){const to=mid(cell(e.i));vols[1].animate([{filter:'brightness(2.4)'},{filter:'none'}],{duration:400});bolt(crater(1),to);await pause(130);bolt(crater(1),to);snd.zap();shake(7,300);view[e.i].v=e.v;put(e.i);pop(e.i,1.7);spark(e.i,1,40);
    cell(e.i).insertAdjacentHTML('beforeend','<b class="w" style="bottom:auto;top:-4%;z-index:3">2×</b>');cell(e.i).lastChild.animate([{opacity:1},{opacity:1,offset:.7},{opacity:0}],{duration:900,fill:'forwards'});await pause(620)}
   if(e.t=='wave'){say('');$('info').textContent='Here comes the second wave!';snd.wave();const w=$('wave');w.style.display='block';anim(w,[{transform:'translateY(105%)'},{transform:'translateY(0)',offset:.45},{transform:'translateY(4%)',offset:.6},{transform:'translateY(110%)'}],{duration:1700}).then(()=>w.style.display='none');
    await pause(850);for(const[i,c]of e.land){view[i]=c;put(i)}await pause(850);for(const[i]of e.land){pop(i);spark(i,0,30);snd.gem(6)}left(2);await count($('info'),0,paid*bet,0,'Bonus ')}
   if(e.t=='burst'){const m=document.createElement('div');m.className='mag';reels[e.r].append(m);snd.rumble(.5);shake(5,500);
    await anim(m,[{height:0},{height:'100%'}],{duration:520,easing:'ease-in',fill:'forwards'});m.style.height='100%';m.textContent='+'+money(e.sum*bet);snd.boom();const[x,y,,ht]=mid(reels[e.r]);fount(x,y-ht/2,120,['#ff5a2e','#ffb02e','#ffe27a'],14,{s:6});shake(11,500);
    for(let y=0;y<3;y++){view[e.r*3+y]=null;put(e.r*3+y)}ladder(e.rung);music(true,e.rung);await total(e.sum);await pause(450);
    await anim(m,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(100%)'}],{duration:300});m.remove();
    if(e.j){const el=e.j=='GRAND'?$('grand'):$('b-'+e.j);el.classList.add('hit');music(false);snd.fan();coins(e.j=='MINI'?30:90);skippable=false;ui();
     await popup(`<h2>${e.j[0]+e.j.slice(1).toLowerCase()} jackpot!</h2><div class="big">${money(JP[e.j]*bet)}</div><p>${e.rung} reels burst.</p>`,h.over?'Collect':'Keep going');el.classList.remove('hit');await total(JP[e.j],700);if(!h.over)music(true,e.rung)}}
  }
  open.forEach(i=>cell(i).classList.remove('whirl','need'));left(h.left);
 }
 music(false);skippable=true;skip=false;ui();await pause(700);
 let n=0;for(let i=0;i<15;i++)if(view[i]){spark(i,view[i].k,20);pop(i,1.3);snd.gem(n++);await total(view[i].v,170);cell(i).style.filter='brightness(.45)';await pause(70)}
 lock();const win=await boost2(round((h.paid+rest(h))*bet),{money,tone,coins});bal+=win;$('info').textContent='Bonus '+money(win);
 if(win>=bet*10)await bigWin(win);skippable=false;ui();
 await popup(`<h2>Back to sleep</h2><p>The islands paid you</p><div class="big">${money(win)}</div>${boostNote()}<p>${h.rung} reel${h.rung==1?'':'s'} burst${h.jp?', with '+money(h.jp*bet)+' in jackpots':''}.</p>`,'Collect');
 document.body.classList.remove('bonus');vols.forEach((v,i)=>{v.classList.remove('awake','dim');if(h.wake.includes(i))level(i,0)});show();$('info').textContent='Won '+money(win);return win;
}

/* ---------- controls ---------- */
const close=()=>$('over').style.display='none';
window.onMode=()=>{DENS.splice(5,3,...(houseMode?[1000,10000,100000]:[]));if(!DENS.includes(den)){den=1;bet=cred;show();}ui()};
$('den').onclick=()=>{if(busy)return;
 const H=`<h2>Coin size</h2><p>Bets, wins, bonuses and jackpots all scale together.</p><div class="dens">${DENS.map(d=>`<button data-d="${d}" class="${d==den?'on':''}"><b>${coinText(d)}</b><span>Bets ${coinText(BETS[0]*d)} to ${coinText(BETS.at(-1)*d)}<br>Grand ${short(JP.GRAND*BETS[0]*d)} to ${short(JP.GRAND*BETS.at(-1)*d)}</span></button>`).join('')}</div><button id="no" class="alt">Close</button>`;
 $('over').innerHTML=`<div class="card">${H}</div>`;$('over').style.display='grid';$('no').onclick=close;
 $('over').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{den=+b.dataset.d;bet=cred*den;close();document.querySelectorAll('.lizard,.lines').forEach(e=>e.remove());reels.forEach(r=>r.classList.remove('lose'));show();ui();say(bal<bet?'Deposit or pick a smaller bet':`Playing ${coinText(den)} coins`)})};
$('bets').onclick=e=>{const b=+e.target.dataset.b;if(b&&!busy){cred=b;bet=cred*den;ui();document.querySelectorAll('.lizard,.lines').forEach(e=>e.remove());reels.forEach(r=>r.classList.remove('lose'));show()}};
const press=()=>{if(ready){const r=ready;ready=null;r()}else if(skippable)hurry();else spin()};
$('spin').onclick=press;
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
$('cash').onclick=()=>{if(busy||!bal)return;const a=bal;tellEvent('cash',a);bal=0;ui();snd.cash();coins(50);if(!inLobby)popup(`<h2>Cashed out</h2><div class="big">${money(a)}</div>`,'Done')};
$('dep').onclick=()=>{if(busy)return;$('over').innerHTML='<div class="card"><h2>Deposit</h2><label>Play money $ <input id="amt" type="text" inputmode="decimal" autocomplete="off" maxlength="18" style="width:178px"></label><p id="err" role="alert"></p><div class="side"><button id="put">Deposit</button><button id="no" class="alt">Cancel</button></div></div>';$('over').style.display='grid';
 const put=()=>{const c=Math.round(dollars('amt')/DENOM);const no=depositProblem(c);if(no){$('err').textContent=no;return}bal+=c;tellEvent('deposit',c);close();ui();say('Good luck!');snd.win(3)};
 $('put').onclick=put;$('no').onclick=close;$('amt').onkeydown=e=>{if(e.key=='Enter')put()};$('amt').focus()};
$('mute').onclick=()=>{muted=!muted;$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off')};
$('help').onclick=()=>popup(`<h2>How to play</h2><p class="l">Match 3 or more symbols on neighbouring reels from the left, in any row: 243 ways. A gecko in a win climbs to fill its whole reel with wilds.</p><p class="l"><b>6 or more gems always start a bonus</b>, waking the volcano whose colour you have most of. Fewer gems can still wake one by surprise, and a waking volcano can set off the others.</p>${VOL.map((v,k)=>`<div class="pw">${gemIcon(k)}<div><b>${v.n}: ${v.p.toLowerCase()}</b><br>${v.d}</div></div>`).join('')}<p class="l">In the bonus, a gem of another colour can wake its volcano too. Its power joins in, it throws in more gems, and your respins refill.</p><p class="l">A full reel bursts and climbs the ladder. Bursts for each jackpot: Mini 2, Minor 3, Major 5, Maxi 7, Grand 9.</p><b>Prize per way, × bet (3, 4, 5 reels)</b><div class="pay">${Object.entries(SYM).filter(x=>x[1].pay).map(([k,x])=>art({s:k})+x.pay.map(p=>`<span>${p}×</span>`).join('')).join('')}</div><p>Built to pay back about 95% over time. A volcano's size is just for show and doesn't change its odds. Play money only.</p>`,'Got it');

g=[0,1,2,3,4].map(r=>[0,1,2].map(()=>rcell(r)));show();ui();
}
