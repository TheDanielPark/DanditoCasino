const name=n=>n==37?'00':''+n,col=n=>n==0||n==37?'green':RED.has(n)?'red':'black',past=[];
const OUT=[['low','1 to 18'],['even','Even'],['red','Red'],['black','Black'],['odd','Odd'],['high','19 to 36']];
$('lay').innerHTML=`<button class="green" data-k="n0" style="grid-area:1/3/2/4;margin-right:-50%">0</button><button class="green" data-k="n37" style="grid-area:1/4/2/6;margin-left:25%">00</button>`
 +OUT.map(([k,t],i)=>`<button class="${k=='red'||k=='black'?k:''} v" data-k="${k}" style="grid-area:${2+i*2}/1/${4+i*2}/2">${t}</button>`).join('')
 +['1st 12','2nd 12','3rd 12'].map((t,i)=>`<button class="v" data-k="d${i+1}" style="grid-area:${2+i*4}/2/${6+i*4}/3">${t}</button>`).join('')
 +Array.from({length:36},(_,i)=>`<button class="${col(i+1)}" data-k="n${i+1}" style="grid-area:${2+(i/3|0)}/${3+i%3}">${i+1}</button>`).join('')
 +[1,2,3].map(i=>`<button data-k="c${i}" style="grid-area:14/${2+i}">2 to 1</button>`).join('');
const btn=k=>$('lay').querySelector(`[data-k="${k}"]`);
const TITLE={red:'Red',black:'Black',odd:'Odd',even:'Even',low:'1 to 18',high:'19 to 36',d1:'First dozen',d2:'Second dozen',d3:'Third dozen',c1:'First column',c2:'Second column',c3:'Third column'};
const describe=k=>{const o=rouletteOdds(k);if(!isInside(k))return`${TITLE[k]} pays ${o} to 1`;const a=insideNums(k);return`${{1:'Straight up',2:'Split',3:'Street',4:'Corner',6:'Six line'}[a.length]} ${a.length>3?name(a[0])+' to '+name(a.at(-1)):a.map(name).join(', ')} pays ${o} to 1`};
// Tapping near a line bets on both numbers, and a corner bets on all four, just like laying a chip on the real felt
function betAt(X,Y){let b;for(const[i,j]of[[0,0],[3,0],[-3,0],[0,3],[0,-3]])if(b=document.elementFromPoint(X+i,Y+j)?.closest('#lay button'))break;if(!b)return null;const k=b.dataset.k,n=+k.slice(1);if(k[0]!='n'||n<1||n>36)return k;
 const q=b.getBoundingClientRect(),x=(X-q.x)/q.width,y=(Y-q.y)/q.height,c=(n-1)%3,r=(n-1)/3|0,L=x<.2,R=x>.8&&c<2,T=y<.24&&r>0,B=y>.76&&r<11;let s=[n];
 if(L&&c==0){const f=r*3+1,g=T?f-3:B?f:null;s=g==null?[f,f+1,f+2]:Array.from({length:6},(_,i)=>g+i)}
 else{const cs=L?[c-1,c]:R?[c,c+1]:[c],rs=T?[r-1,r]:B?[r,r+1]:[r];s=rs.flatMap(i=>cs.map(j=>i*3+j+1))}return'n'+s.sort((a,b)=>a-b).join('-')}
let dragged=false;
$('lay').onclick=e=>{const b=e.target.closest('button');if(!b||dragged)return;const k=e.detail?betAt(e.clientX,e.clientY)||b.dataset.k:b.dataset.k;if(placeBet(k))say(describe(k))};
/* Drag a chip from the row below, or drag one already on the table to move it. Let go off the table to take it back.
   Pressing an empty spot and sliding drags a new chip. A finger hides what is under it, so on touch the chip rides just above */
const aim=k=>{document.querySelectorAll('#lay .aim').forEach(e=>e.classList.remove('aim'));if(k)(isInside(k)?insideNums(k).map(n=>'n'+n):[k]).forEach(q=>btn(q)?.classList.add('aim'))};
addEventListener('pointerdown',e=>{dragged=false;if(busy||isOpen()||e.button||!e.isPrimary)return;const rack=e.target.closest('#rack .chip'),lay=e.target.closest('#lay');if(!rack&&!lay)return;
 let from=null,size=chip,near=18;if(rack)size=+rack.dataset.c;else for(const c of document.querySelectorAll('#lay .spotchip')){const[x,y]=mid(c),d=Math.hypot(x-e.clientX,y-e.clientY);if(d<near){near=d;from=c}}
 const key=from?.dataset.at,amount=key?bets.get(key):size,lift=e.pointerType=='touch'?34:0,id=e.pointerId;let g=null,k=null;
 const move=v=>{if(v.pointerId!=id)return;if(!g){if(Math.hypot(v.clientX-e.clientX,v.clientY-e.clientY)<9)return;if(!key&&staked()+size>bal){stop();return say(bal?'Not enough balance for that chip':'Deposit to start')}dragged=true;g=chipEl(amount,38);g.classList.add('ghost');document.body.append(g);if(from)from.style.opacity=.25;if(rack){chip=size;document.querySelectorAll('#rack .chip').forEach(c=>c.classList.toggle('on',c==rack))}} // no redraw here: removing the chip under a finger would end its drag
  const X=v.clientX,Y=v.clientY-lift;g.style.left=X+'px';g.style.top=Y+'px';const n=betAt(X,Y);if(n!=k){k=n;aim(k);say(k?describe(k):key?'Let go here to take it back':'Drop it on the table')}};
 const stop=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',cancel);g?.remove();aim();if(from)from.style.opacity=''};
 const cancel=v=>{if(v.pointerId==id)stop()},up=v=>{if(v.pointerId!=id)return;stop();if(!g||busy)return;setTimeout(()=>dragged=false,60);
  if(!key){if(!k||!placeBet(k))ui();return}if(k==key)return;bets.delete(key);if(k&&(bets.get(k)||0)+amount>maxFor(k)){bets.set(key,amount);drawBets();return say(`${short(maxFor(k))} is the most you can bet there`)}if(k){bets.set(k,(bets.get(k)||0)+amount);hist.forEach(h=>{if(h[0]==key)h[0]=k})}else{hist=hist.filter(h=>h[0]!=key);say(`${money(amount)} taken back`)}snd.chip();drawBets(k);ui()};
 addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',cancel)});
function spot(k){const w=$('lay').getBoundingClientRect(),p=i=>{const q=btn('n'+i).getBoundingClientRect();return[q.x-w.x,q.y-w.y,q.width,q.height]};
 if(!isInside(k)||insideNums(k).length==1){const q=btn(k).getBoundingClientRect();return[q.x-w.x+q.width/2,q.y-w.y+q.height/2]}
 const a=insideNums(k).map(p),y=a.reduce((s,q)=>s+q[1]+q[3]/2,0)/a.length;return a.length==3||a.length==6?[a[0][0],y]:[a.reduce((s,q)=>s+q[0]+q[2]/2,0)/a.length,y]}
function drawBets(k){document.querySelectorAll('.spotchip').forEach(e=>e.remove());const z=Math.min(30,Math.max(22,btn('n1').offsetHeight*1.02));for(const[q,c]of bets){const e=chipEl(c,z),[x,y]=spot(q);e.classList.add('spotchip');e.dataset.at=q;if(q==k)e.classList.add('new');e.style.left=x+'px';e.style.top=y+'px';$('lay').append(e)}}
new ResizeObserver(()=>{if($('area').clientWidth<40)return;drawBets();size()}).observe($('area'));

/* ---------- the wheel ---------- */
const wc=$('wheel'),w=wc.getContext('2d'),STEP=Math.PI*2/38;let D=300,rot=0,ballA=null,ballR=1;
function size(){const a=$('area'),wide=innerWidth>819;D=Math.floor(Math.min(wide?a.clientWidth-470:a.clientWidth-10,a.clientHeight-8,440));wc.style.width=wc.style.height=D+'px';fit(wc,w,D,D);draw()}
function draw(){const R=D/2;w.clearRect(0,0,D,D);w.save();w.translate(R,R);const disc=(r,c)=>{w.beginPath();w.arc(0,0,r*R,0,7);w.fillStyle=c;w.fill()};
 let g=w.createRadialGradient(0,0,R*.7,0,0,R);g.addColorStop(0,'#3d1c0c');g.addColorStop(.55,'#8a4a20');g.addColorStop(1,'#4a230f');disc(1,g);disc(.86,'#2b1208');
 for(let i=0;i<8;i++){w.save();w.rotate(i*Math.PI/4+.2);w.fillStyle='#ffd76a';w.beginPath();w.moveTo(R*.93,-R*.014);w.lineTo(R*.965,0);w.lineTo(R*.93,R*.014);w.lineTo(R*.895,0);w.fill();w.restore()}
 w.rotate(rot);WHEEL38.forEach((n,i)=>{w.save();w.rotate(i*STEP);w.beginPath();w.arc(0,0,R*.84,-Math.PI/2-STEP/2,-Math.PI/2+STEP/2);w.arc(0,0,R*.5,-Math.PI/2+STEP/2,-Math.PI/2-STEP/2,true);w.closePath();w.fillStyle={red:'#c4202f',black:'#1b1720',green:'#0f8a55'}[col(n)];w.fill();w.strokeStyle='#ffd76a';w.lineWidth=Math.max(.8,R*.006);w.stroke();w.fillStyle='#fff';w.font=`700 ${R*.093}px Josefin,sans-serif`;w.textAlign='center';w.fillText(name(n),0,-R*.735);w.restore()});
 w.beginPath();w.arc(0,0,R*.69,0,7);w.strokeStyle='#ffd76a';w.lineWidth=R*.008;w.stroke();disc(.5,'#6e3616');g=w.createRadialGradient(-R*.1,-R*.12,0,0,0,R*.46);g.addColorStop(0,'#c98243');g.addColorStop(1,'#5b2a10');disc(.46,g);
 for(let i=0;i<4;i++){w.save();w.rotate(i*Math.PI/2);w.fillStyle='#ffd76a';w.fillRect(-R*.018,-R*.3,R*.036,R*.3);w.beginPath();w.arc(0,-R*.3,R*.036,0,7);w.fill();w.restore()}disc(.085,'#ffe9a8');w.restore();
 if(ballA!=null){const x=R+Math.cos(ballA)*R*ballR,y=R+Math.sin(ballA)*R*ballR;w.beginPath();w.arc(x+1,y+2,R*.036,0,7);w.fillStyle='#0007';w.fill();w.beginPath();w.arc(x,y,R*.034,0,7);w.fillStyle='#fff';w.fill()}}
// the number is drawn first; the ball is then thrown so that it comes to rest in that pocket
async function throwBall(n){const i=WHEEL38.indexOf(n),T=calm?1:7000,r0=rot,r1=rot+Math.PI*2*1.35+Math.random()*2,rest=-Math.PI/2+i*STEP,end=r1+rest,turns=-Math.PI*2*(8+Math.random()),b0=end+turns*-1;const t0=performance.now();let lastTick=0,hops=0;
 noise(0,T/1000*.7,2600,.1,900);
 await new Promise(done=>{const f=()=>{const p=Math.min(1,(performance.now()-t0)/T),e=1-(1-p)**2;rot=r0+(r1-r0)*(1-(1-p)**1.7);
   // the ball runs against the wheel, drops off the rim, then rides around with its pocket
   const drop=.74;if(p<drop){const q=p/drop,k=1-(1-q)**1.8,at=r0+(r1-r0)*(1-(1-drop)**1.7)+rest;ballA=b0+(at-end)+(at-(b0+(at-end)))*k;ballR=.895-.03*Math.max(0,q-.8)*5}
   else{const q=(p-drop)/(1-drop),j=Math.max(0,1-q*1.9);ballA=rot+rest+Math.sin(q*21)*STEP*2.1*j*j;ballR=.6+.265*Math.max(0,1-q*2.3)+Math.abs(Math.sin(q*17))*.075*j;const h=Math.floor(q*17/Math.PI);if(h!=hops&&j>.05){hops=h;snd.tick(2100-h*130);noise(0,.04,3000,.25)}}
   const tick=Math.floor(-ballA/STEP/3);if(p<drop&&tick!=lastTick){lastTick=tick;if(p>.25)snd.tick(1250)}draw();p<1?nextFrame(f):done()};nextFrame(f)})}
// chips that missed are swept to the dealer at the top. Then winners are paid beside their chip, and it all goes to your balance
async function collect(n){await wait(700);const all=[...document.querySelectorAll('#lay .spotchip')],hit=all.filter(e=>rouletteWins(e.dataset.at,n)),miss=all.filter(e=>!hit.includes(e)),dealer=$('past');
 if(miss.length){snd.chip();noise(0,.45,1500,.16,700);await Promise.all(miss.map(async(e,i)=>{await wait(calm?0:Math.min(i*45,300));await slide(e,dealer,560)}));await wait(calm?1:150)}
 if(hit.length){const won=hit.map(e=>{const k=e.dataset.at,c=chipEl(bets.get(k)*rouletteOdds(k),30);c.classList.add('spotchip');c.style.left=parseFloat(e.style.left)+15+'px';c.style.top=parseFloat(e.style.top)-9+'px';c.style.visibility='hidden';$('lay').append(c);return c}),src=document.createElement('i');src.style.cssText='position:absolute;left:50%;top:4px';$('stage').append(src);
  snd.chip();await Promise.all(won.map(async w=>{const f=w.cloneNode(true);f.classList.remove('spotchip');f.style.cssText=w.style.cssText.replace(/visibility[^;]*;?|left[^;]*;?|top[^;]*;?/g,'')+';position:absolute;left:-15px;top:0';src.append(f);await slide(f,w,520);w.style.visibility=''}));src.remove();await wait(calm?1:350);snd.cash();await Promise.all([...hit,...won].map(e=>slide(e,$('bal'),520)))}
 else await wait(calm?1:300)}
async function go(){if(busy||!again()||!begin())return;const stake=staked(),n=ri(38);say('No more bets');document.querySelectorAll('.hit').forEach(e=>e.classList.remove('hit'));$('wheelbox').classList.add('on');await wait(calm?0:350);await throwBall(n);
 const c=col(n);say(`${name(n)} ${c}`);noise(0,.06,2600,.4);await wait(850);let back=0;for(const[k,a]of bets)if(rouletteWins(k,n))back+=a*(rouletteOdds(k)+1);
 past.unshift(n);past.length=Math.min(past.length,11);drawPast();$('wheelbox').classList.remove('on');[...$('lay').querySelectorAll('button')].forEach(b=>rouletteWins(b.dataset.k,n)&&b.classList.add('hit'));result(back,stake,`${name(n)} ${c}`);record(`${name(n)} ${c}`,[...bets].map(([k,a])=>[describe(k).split(' pays')[0],a,+rouletteWins(k,n)]),stake,back);say(back?`${name(n)} ${c}: your bets brought back ${money(back)}`:`${name(n)} ${c}: no win this time`);await collect(n);document.querySelectorAll('.hit').forEach(e=>e.classList.remove('hit'));pay(back);endRound()}
const drawPast=()=>$('past').innerHTML=past.length?past.map(n=>`<i class="${col(n)}">${name(n)}</i>`).join(''):'<span class="lab">Tap or drag chips onto the table</span>';drawPast();
start({max:k=>isInside(k)?MAXLONG:MAXBET,limit:'Max $1,000 outside, $100 inside',limits:'$1,000 on each outside bet and $100 on each number, split or other inside spot.',hint:'Place your bets',drawBets,go,main:()=>mainLabel('Spin','Spinning'),help:()=>`<h2>Roulette</h2><p class="l">Drag a chip onto the table, or tap a spot to place the raised chip. Drag a chip on the table to move it, or off the table to take it back.</p><p class="l">An American wheel with 0 and 00. Pick a chip, tap where you want it, then spin.</p><p class="l">Tap a line between two numbers for a split, a corner for four numbers, or the left edge of the first column for a street of three or a six line.</p><table><tr><th>Bet</th><th>Pays</th></tr>${[['One number','35 to 1'],['Split, 2 numbers','17 to 1'],['Street, 3 numbers','11 to 1'],['Corner, 4 numbers','8 to 1'],['Six line, 6 numbers','5 to 1'],['Dozen or column','2 to 1'],['Red, black, odd, even, 1 to 18, 19 to 36','1 to 1']].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><p>Every bet has the same 5.26% house edge. Play money only.</p>`});
