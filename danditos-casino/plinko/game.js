const opt={risk:'medium',rows:12,count:1},c=$('board'),x=c.getContext('2d');let W=300,Ht=300,balls=[],hits=[],bump=[],running2=false,out=0,sumBack=0,sumBet=0;
const per=()=>bets.get('ball')||0;
// the board is a triangle of pegs: row i has i+3 pegs, and a ball passes rows+1 slots at the bottom
const geo=()=>{const n=opt.rows,sx=Math.min((W-12)/(n+1),(Ht-46)/(n+1)*1.75),sy=(Ht-44)/(n+1);return{n,sx,sy,top:sy*.8,cx:W/2}};
const peg=(g,i,j)=>[g.cx+(j-(i+2)/2)*g.sx,g.top+i*g.sy];
function heat(m){return m>=10?'#ff3d6e':m>=3?'#ff7a3d':m>=1.4?'#ffb03d':m>=1?'#ffd76a':m>=.5?'#a98cff':'#7a62d6'}
function draw(){const g=geo(),s=slots(g.n,opt.risk),now=performance.now(),R=Math.max(2.2,g.sx*.085);x.clearRect(0,0,W,Ht);
 for(let i=0;i<g.n;i++)for(let j=0;j<i+3;j++){const[a,b]=peg(g,i,j),t=bump[i*20+j]||0,k=Math.max(0,1-(now-t)/320);if(k){x.beginPath();x.arc(a,b,R*(1+k*2.6),0,7);x.fillStyle=`rgba(255,215,106,${k*.4})`;x.fill()}x.beginPath();x.arc(a,b,R,0,7);x.fillStyle='#fff1d6';x.fill()}
 const y=g.top+g.n*g.sy-g.sy*.28,h=Math.min(32,Ht-y-4);s.forEach((m,i)=>{const k=Math.max(0,1-(now-(hits[i]||0))/420),X=g.cx+(i-g.n/2)*g.sx,w=g.sx*.9;x.fillStyle=heat(m);x.beginPath();x.roundRect(X-w/2,y+k*9,w,h,Math.min(7,w*.2));x.fill();x.fillStyle='#2a0f1c';const t=m>=1000?'1K':m+'';x.font=`700 ${Math.min(16,w/(t.length*.56+.35))}px Josefin,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(t+(w>38?'×':''),X,y+h/2+k*9+1)});
 for(const b of balls){if(b.t0>now)continue;const[a,d]=at(b,g,now),r=Math.max(5,g.sx*.21);x.beginPath();x.arc(a+1,d+2,r,0,7);x.fillStyle='#0006';x.fill();x.beginPath();x.arc(a,d,r,0,7);x.fillStyle='#ff6f9f';x.fill();x.beginPath();x.arc(a-r*.3,d-r*.35,r*.28,0,7);x.fillStyle='#ffffffc0';x.fill()}}
const STEPMS=()=>opt.rows==16?195:opt.rows==12?225:265;
function at(b,g,now){const S=STEPMS(),t=(now-b.t0)/S,i=Math.floor(t),f=t-i,col=k=>b.path.slice(0,k).reduce((a,v)=>a+v,0)-k/2; // sideways, in slots from the middle
 if(i<1)return[g.cx+b.jit*g.sx*.12*(1-t),-10+(g.top-g.sy*.3+10)*t*t];
 const k=Math.min(i,g.n),X0=col(k-1),X1=col(k),y0=g.top+(k-1)*g.sy-g.sy*.3;if(i>g.n)return[g.cx+X1*g.sx,g.top+g.n*g.sy-g.sy*.3];
 return[g.cx+(X0+(X1-X0)*(1-(1-f)**1.5))*g.sx,y0+g.sy*(f*f*1.36-f*.36)]}
function frame(){const now=performance.now(),g=geo(),S=STEPMS();for(const b of balls){const i=Math.floor((now-b.t0)/S);if(i>b.i&&i>0){for(let k=Math.max(1,b.i+1);k<=Math.min(i,g.n);k++){const right=b.path.slice(0,k-1).reduce((a,v)=>a+v,0);bump[(k-1)*20+right+1]=now;if(k==i)snd.tick(900+k*70)}b.i=i}if(i>g.n&&!b.done){b.done=1;landed(b,g,now)}}
 balls=balls.filter(b=>!b.done);draw();const live=balls.length||hits.some(t=>now-t<450)||bump.some(t=>now-t<340);live?nextFrame(frame):running2=false}
function landed(b,g,now){const i=b.path.reduce((a,v)=>a+v,0),m=slots(g.n,opt.risk)[i],back=Math.round(b.bet*m);hits[i]=now;pay(back);sumBack+=back;out--;const r=c.getBoundingClientRect(),X=r.x+g.cx+(i-g.n/2)*g.sx,Y=r.y+g.top+g.n*g.sy;
 if(m>=1){note(5+Math.min(16,Math.round(Math.log2(m+1)*4)),0,.25,.14);burst(X,Y,m>=3?36:10,[heat(m),'#fff1d6'],m>=3?8:4)}else tone(230,0,.09,'sine',.12,150);say(`${m}× pays ${money(back)}`);
 if(m>=10)result(back,b.bet,m+'×');if(!out){if(sumBet>b.bet)say(`${money(sumBet)} in, ${money(sumBack)} back`);sumBack=sumBet=0;endRound()}}
// every ball is its own bet, so more can be dropped while others are still falling
function go(){const n=opt.count,b=per();if(!b||b*n>bal)return say(b?'Not enough balance for that many balls':'Pick a chip to set your bet');const now=performance.now();busy=true;bal-=b*n;sumBet+=b*n;out+=n;tellEvent('spin');for(let i=0;i<n;i++){balls.push({path:plinkoPath(opt.rows),t0:now+i*170,i:0,bet:b,jit:Math.random()*2-1})}snd.chip();if(calm)balls.forEach(q=>q.t0-=STEPMS()*(opt.rows+1));ui();if(!running2){running2=true;nextFrame(frame)}}
$('opts').onclick=e=>{const b=e.target.closest('button');if(!b||busy)return;const k=b.parentNode.dataset.o;opt[k]=k=='risk'?b.dataset.v:+b.dataset.v;snd.tick(1000);hits=[];ui();draw()};
new ResizeObserver(()=>{if($('box').clientWidth<40)return;const r=$('box');W=Math.min(r.clientWidth,r.clientHeight*1.75);Ht=r.clientHeight;c.style.width=W+'px';c.style.height=Ht+'px';fit(c,x,W,Ht);draw()}).observe($('box'));document.fonts?.ready.then(draw);
start({hint:'Tap a chip to add to your bet',drawBets(){},go,keep:true,
 onChip(){if(!busy&&(per()+chip)*opt.count<=bal)placeBet('ball');else if(!busy)say(bal?'Not enough balance for that chip':'Deposit to start')},stake:()=>per()*opt.count,
 main:()=>['Drop',per()>0&&per()*opt.count<=bal&&out<60],ui(){$('betl').textContent=opt.count>1?`Bet, ${opt.count} balls`:'Bet per ball';for(const s of document.querySelectorAll('.seg'))for(const b of s.children){b.setAttribute('aria-pressed',b.dataset.v==opt[s.dataset.o]);b.disabled=busy&&s.dataset.o!='count'&&true}},
 help:()=>`<h2>Plinko</h2><p class="l">Tap chips to set your bet, then drop a ball. It has an even chance of going left or right at every peg, and the slot it lands in multiplies your bet.</p><p class="l">More rows and more risk mean bigger prizes at the edges and smaller ones in the middle. You can drop more balls while others are falling.</p><table><tr><th>Rows</th><th>Low</th><th>Medium</th><th>High</th></tr>${[8,12,16].map(r=>`<tr><td>${r}</td>${['low','medium','high'].map(k=>`<td>${PLINKO[r][k][0].toLocaleString('en-US')}×</td>`).join('')}</tr>`).join('')}</table><p>The table shows the top prize. Every setting pays back 99% over time. Play money only.</p>`});
