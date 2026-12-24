const c=$('sky'),x=c.getContext('2d'),face=new Image();face.src='eevee.webp';let W=300,Ht=300,state='idle',t0=0,bust=1,took=0,stake=0,target=0,over=0;const past=[];
const GROW=.115,multAt=s=>Math.exp(GROW*s),timeOf=m=>Math.log(m)/GROW; // 2x takes about 6 seconds, 10x about 20
const cut=m=>Math.floor(m*100+1e-6)/100,fx2=m=>m.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'×';
const stars=Array.from({length:70},()=>[Math.random(),Math.random(),Math.random()]);
const setNum=(t,sub='',k='')=>{$('num').className=k;$('num').firstChild.textContent=t;$('sub').textContent=sub};
const autoAt=()=>{const v=Math.floor(+$('at').value*100)/100;return v>=1.01?Math.min(v,CRASHMAX):0};
function cat(px,py,a,flying,now){const s=Math.min(W,Ht)*.115;x.save();x.translate(px,py);x.rotate(a);
 if(flying){for(let i=0;i<3;i++){const L=s*(1.5+Math.sin(now/45+i*2)*.35)*(1-i*.27);x.beginPath();x.moveTo(-s*1.05,-s*(.42-i*.12));x.quadraticCurveTo(-s*1.05-L*1.2,0,-s*1.05,s*(.42-i*.12));x.fillStyle=['#ff6f3d','#ffb03d','#fff1d6'][i];x.fill()}}
 x.lineWidth=Math.max(2,s*.09);x.strokeStyle='#2a0f1c';x.lineJoin='round';const P=(f,...p)=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(a*s,b*s):x.moveTo(a*s,b*s));x.closePath();x.fillStyle=f;x.fill();x.stroke()};
 P('#ff6f9f',[-1.05,-.5],[-1.5,-1.15],[-.35,-.62]);P('#ff6f9f',[-1.05,.5],[-1.5,1.15],[-.35,.62]);x.beginPath();x.moveTo(-s*1.05,-s*.62);x.lineTo(s*.8,-s*.62);x.quadraticCurveTo(s*1.75,-s*.35,s*2,0);x.quadraticCurveTo(s*1.75,s*.35,s*.8,s*.62);x.lineTo(-s*1.05,s*.62);x.closePath();x.fillStyle='#fff1d6';x.fill();x.stroke();x.beginPath();x.moveTo(-s*.75,-s*.62);x.lineTo(-s*.75,s*.62);x.stroke();
 if(face.complete&&face.naturalWidth&&state!='bust'){x.save();x.translate(s*.28,-s*.55);x.rotate(-a);x.drawImage(face,-s*.95,-s*1.1,s*1.9,s*1.75);x.restore()}x.restore()}
function chute(now){const q=(now-over)/1000,s=Math.min(W,Ht)*.115,[a,b]=pos(timeOf(bust)),X=a-q*W*.035+Math.sin(q*2.2)*s*.5,Y=Math.min(Ht-s*1.3,b+q*Ht*.075);x.save();x.translate(X,Y);x.rotate(Math.sin(q*2.2)*.12);x.strokeStyle='#fff1d6';x.lineWidth=1.5;for(const k of[-1.5,-.5,.5,1.5]){x.beginPath();x.moveTo(0,-s*.4);x.lineTo(k*s,-s*2.2);x.stroke()}
 for(let i=0;i<4;i++){x.beginPath();x.moveTo(0,-s*3.3);x.quadraticCurveTo((-1.6+i*.8)*s,-s*3.2,(-1.6+i*.8)*s,-s*2.2);x.quadraticCurveTo((-1.2+i*.8)*s,-s*2.45,(-.8+i*.8)*s,-s*2.2);x.quadraticCurveTo((-.8+i*.8)*s,-s*3.2,0,-s*3.3);x.fillStyle=i%2?'#fff1d6':'#ff6f9f';x.fill()}if(face.complete&&face.naturalWidth)x.drawImage(face,-s*.95,-s*.95,s*1.9,s*1.75);x.restore()}
// the view zooms out as the rocket climbs, so the curve always fits
function pos(s){const T=Math.max(6,view),M=Math.max(1.9,multAt(view));return[W*.08+(W*.72)*(s/T),Ht*.9-(Ht*.52)*((multAt(s)-1)/(M-1))]}let view=0;
function draw(now=performance.now()){const s=state=='fly'?(now-t0)/1000:state=='bust'?timeOf(bust):0;view=s;x.clearRect(0,0,W,Ht);const drift=state=='idle'?0:s;
 for(const[a,b,r]of stars){x.globalAlpha=.35+r*.6;x.fillStyle='#fff';x.fillRect(((a-drift*(.012+r*.03))%1+1)%1*W,((b+drift*(.008+r*.02))%1)*Ht,1+r*1.8,1+r*1.8)}x.globalAlpha=1;
 x.fillStyle='#ffe9a8';x.beginPath();x.arc(W*.86,Ht*.17,Math.min(W,Ht)*.055,0,7);x.fill();
 if(state=='idle'){const h=Ht*.12;x.fillStyle='#1f8f55';x.beginPath();x.ellipse(W/2,Ht+h*1.4,W*.8,h*2.2,0,0,7);x.fill();cat(W*.3,Ht*.78,-.5,false,now);return}
 const end=s;x.beginPath();let[a0,b0]=pos(0);x.moveTo(a0,b0);for(let i=1;i<=60;i++){const[a,b]=pos(end*i/60);x.lineTo(a,b)}x.lineWidth=5;x.lineCap='round';x.strokeStyle=state=='bust'?'#ff7a8a':'#ffd76a';x.stroke();const[a,b]=pos(end);x.lineTo(a,b0);x.lineTo(a0,b0);x.closePath();x.fillStyle=state=='bust'?'#ff7a8a2e':'#ffd76a2e';x.fill();
 if(took){const[u,v]=pos(Math.min(end,timeOf(took)));x.beginPath();x.arc(u,v,7,0,7);x.fillStyle='#8af0b0';x.fill()}
 if(state=='fly'){const[p,q]=pos(Math.max(0,end-.15));cat(a+(calm?0:Math.sin(now/60)*1.5),b,Math.max(-1.05,Math.min(-.12,Math.atan2(b-q,a-p||1))),true,now)}else chute(now)}
function cashOut(m,auto){if(state!='fly'||took)return;took=m;$('main').style.fontSize='';const back=Math.round(stake*m);pay(back);result(back,stake,fx2(m));say(`${auto?'Auto cashed':'Cashed'} out at ${fx2(m)} for ${money(back)}`);snd.cash();ui()}
let beat=0;
function fly(){if(state!='fly')return;const now=performance.now(),m=multAt((now-t0)/1000);
 // a target below the crash point is always honored exactly, even if the browser skipped some frames
 if(target&&!took&&target<=bust&&m>=target)cashOut(target,true);
 if(m>=bust)return end();setNum(fx2(cut(m)),took?`You left at ${fx2(took)}`:'',took?'safe':'');if(!took){const t='Cash out '+money(Math.round(stake*cut(m)));$('main').textContent=t;$('main').style.fontSize=Math.min(20,340/t.length)+'px'}if(now-beat>Math.max(110,420-m*22)){beat=now;tone(190+Math.min(900,m*42),0,.07,'triangle',.05)}draw(now);nextFrame(fly)}
async function end(){state='bust';$('main').style.fontSize='';over=performance.now();setNum(fx2(bust),'Eevee bailed out','bust');noise(0,.5,700,.45,120);tone(300,0,.5,'sawtooth',.07,70);past.unshift(bust);past.length=Math.min(9,past.length);drawPast();if(!took){say(`Bailed at ${fx2(bust)}. The bet is lost`);snd.lose()}else say(`You got ${money(Math.round(stake*took))}. It went to ${fx2(bust)}`);ui();
 const f=()=>{if(state!='bust')return;draw();nextFrame(f)};f();await wait(1700);endRound()}
async function go(){if(state=='fly'){const m=multAt((performance.now()-t0)/1000);return m<bust&&cashOut(cut(m))} // too late once the bail-out has passed
 if(busy)return;const s=staked();target=autoAt();if($('at').value&&!target)return say('Auto cash out needs to be 1.01 or more');if(!begin())return;stake=s;took=0;bust=crashPoint();state='fly';t0=performance.now();$('at').blur();setNum('1.00×');say(target?`Eevee is off! Cashing out at ${fx2(target)}`:'Eevee is off! Cash out before the bail-out');noise(0,1.2,300,.4,2200);ui();fly()}
const drawPast=()=>$('past').innerHTML=past.length?past.map(m=>`<i class="${m>=10?'h':m>=2?'g':''}">${fx2(m)}</i>`).join(''):'<span class="lab">Cash out before Eevee bails out</span>';drawPast();
const chips=()=>document.querySelectorAll('#auto .seg button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.v==autoAt()+'');b.disabled=busy});$('auto').onclick=e=>{const b=e.target.closest('button');if(b&&!busy){$('at').value=b.dataset.v==autoAt()+''?'':b.dataset.v;snd.tick(1000);chips()}};$('at').oninput=chips;
new ResizeObserver(()=>{if($('box').clientWidth<40)return;W=$('box').clientWidth;Ht=$('box').clientHeight;c.style.width=W+'px';c.style.height=Ht+'px';fit(c,x,W,Ht);draw()}).observe($('box'));face.onload=()=>draw();
start({hint:'Tap a chip to add to your bet',keep:true,go,stake:()=>state=='fly'?stake:staked(),
 drawBets(){if(!busy&&state=='bust'){state='idle';setNum('1.00×');draw()}},onChip(){if(!busy)placeBet('fly')},
 main:()=>state=='fly'?[took?'Flying':'Cash out',!took]:['Launch',!busy&&staked()>0&&staked()<=bal],ui(){$('at').disabled=busy;chips();if(state=='idle')setNum('1.00×')},
 help:()=>`<h2>Crash</h2><p class="l">Set your bet and launch. The multiplier climbs until Eevee bails out, which can happen at any moment. Cash out first and you win your bet times the number showing. Wait too long and the bet is lost.</p><p class="l">With auto cash out set, you leave at that exact number as long as the flight gets there.</p><table><tr><th>Reaches</th><th>About</th></tr>${[1.5,2,5,10,100].map(m=>`<tr><td>${m}×</td><td>${(97/m).toFixed(m>50?1:0)}% of flights</td></tr>`).join('')}</table><p>About 1 in 25 flights ends right at 1.00×. It pays back 97% over time whenever you cash out. Past flights don’t affect the next one. Play money only.</p>`});
