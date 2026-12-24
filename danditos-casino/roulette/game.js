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
$('lay').onclick=e=>{const b=e.target.closest('button');if(!b)return;let k=b.dataset.k;const n=+k.slice(1);
 if(k[0]=='n'&&n>0&&n<37&&e.detail){const q=b.getBoundingClientRect(),x=(e.clientX-q.x)/q.width,y=(e.clientY-q.y)/q.height,c=(n-1)%3,r=(n-1)/3|0,L=x<.2,R=x>.8&&c<2,T=y<.24&&r>0,B=y>.76&&r<11;let s=[n];
  if(L&&c==0){const f=r*3+1,g=T?f-3:B?f:null;s=g==null?[f,f+1,f+2]:Array.from({length:6},(_,i)=>g+i)}
  else{const cs=L?[c-1,c]:R?[c,c+1]:[c],rs=T?[r-1,r]:B?[r,r+1]:[r];s=rs.flatMap(i=>cs.map(j=>i*3+j+1))}k='n'+s.sort((a,b)=>a-b).join('-')}
 if(placeBet(k))say(describe(k))};
function spot(k){const w=$('lay').getBoundingClientRect(),p=i=>{const q=btn('n'+i).getBoundingClientRect();return[q.x-w.x,q.y-w.y,q.width,q.height]};
 if(!isInside(k)||insideNums(k).length==1){const q=btn(k).getBoundingClientRect();return[q.x-w.x+q.width/2,q.y-w.y+q.height/2]}
 const a=insideNums(k).map(p),y=a.reduce((s,q)=>s+q[1]+q[3]/2,0)/a.length;return a.length==3||a.length==6?[a[0][0],y]:[a.reduce((s,q)=>s+q[0]+q[2]/2,0)/a.length,y]}
function drawBets(k){document.querySelectorAll('.spotchip').forEach(e=>e.remove());const z=Math.min(30,Math.max(22,btn('n1').offsetHeight*1.02));for(const[q,c]of bets){const e=chipEl(c,z),[x,y]=spot(q);e.classList.add('spotchip');if(q==k)e.classList.add('new');e.style.left=x+'px';e.style.top=y+'px';$('lay').append(e)}}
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
async function go(){if(busy)return;if(!begin())return;const stake=staked(),n=ri(38);say('No more bets');document.querySelectorAll('.hit').forEach(e=>e.classList.remove('hit'));$('wheelbox').classList.add('on');await wait(calm?0:350);await throwBall(n);
 const c=col(n);say(`${name(n)} ${c}`);noise(0,.06,2600,.4);await wait(850);let back=0;for(const[k,a]of bets)if(rouletteWins(k,n))back+=a*(rouletteOdds(k)+1);
 past.unshift(n);past.length=Math.min(past.length,11);drawPast();$('wheelbox').classList.remove('on');[...$('lay').querySelectorAll('button')].forEach(b=>rouletteWins(b.dataset.k,n)&&b.classList.add('hit'));pay(back);
 result(back,stake,`${name(n)} ${c}`);say(back?`${name(n)} ${c}: your bets brought back ${money(back)}`:`${name(n)} ${c}: no win this time`);await wait(1700);document.querySelectorAll('.hit').forEach(e=>e.classList.remove('hit'));endRound()}
const drawPast=()=>$('past').innerHTML=past.length?past.map(n=>`<i class="${col(n)}">${name(n)}</i>`).join(''):'<span class="lab">Tap a number, a line or an outside bet</span>';drawPast();
start({hint:'Place your bets',drawBets,go,main:()=>[busy?'Spinning':'Spin',!busy&&bets.size>0],help:()=>`<h2>Roulette</h2><p class="l">An American wheel with 0 and 00. Pick a chip, tap where you want it, then spin.</p><p class="l">Tap a line between two numbers for a split, a corner for four numbers, or the left edge of the first column for a street of three or a six line.</p><table><tr><th>Bet</th><th>Pays</th></tr>${[['One number','35 to 1'],['Split, 2 numbers','17 to 1'],['Street, 3 numbers','11 to 1'],['Corner, 4 numbers','8 to 1'],['Six line, 6 numbers','5 to 1'],['Dozen or column','2 to 1'],['Red, black, odd, even, 1 to 18, 19 to 36','1 to 1']].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><p>Every bet has the same 5.26% house edge. Play money only.</p>`});
