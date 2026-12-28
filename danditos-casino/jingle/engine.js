/* Jingle Jackpot rules: odds, prizes and every Hold & Spin feature.
   PB sets how often Eevee lands (the wheel), PC how often ornaments land (Hold & Spin). solve() then sizes the
   line pays so that everything together returns RTP. */
const DENOM=.01,BETS=[10,25,50,75,100],RTP=.96,PB=.073,PC=.1484,Q=.06,KEEP={4:1,5:1},MULT=k=>k>3?k-2:1; // KEEP: share of 4/5-cat hits that stay
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const JP=richJP({GRAND:1000,MAXI:250,MAJOR:100,MINOR:25,MINI:10},5); // × bet
const S={
S:{w:4,pay:[50,200,1000]},D:{w:5,pay:[30,120,500]},
M:{w:6,pay:[25,80,300]},G:{w:7,pay:[20,60,200]},
A:{w:9,pay:[10,30,100]},K:{w:9,pay:[10,30,100]},
Q:{w:10,pay:[5,20,75]},J:{w:10,pay:[5,20,75]},T:{w:11,pay:[5,15,50]},
W:{w:3},B:{}};
const COINS=[[1,50],[2,27],[3,11],[5,5],[8,2.3],['MINI',3.3],['MINOR',1.15],['MAJOR',.25]];
// Eevee's wheel: Hold & Spin with chosen features (I ignite, M dual screen, L lights), or a jackpot. [slice, x bet, weight]
const WHEEL=[['M','M',19.5],['IL','IL',9],['MAJOR',100,8],['I','I',19.5],['ML','ML',9],['MAXI',250,2.5],['L','L',19.5],['IM','IM',9],['GRAND',1000,.4],['IML','IML',3.6]];
const LINES='11111 00000 22222 01210 21012 00100 22122 12221 10001 10101 12121 01010 21212 11011 11211 01110 21112 02020 20202 00122 22100 12100 10121 02220 20002'.split(' ');
function lineWin(a){const p=S[a[0]]?.pay;if(!p)return[0,0];let n=1;while(n<5&&(a[n]===a[0]||a[n]==='W'))n++;return n>2?[p[n-3],n]:[0,0]}
const keys=r=>Object.keys(S).filter(k=>S[k].w&&(k!=='W'||(r>0&&r<4)));
const coinMult=v=>JP[v]||v;
const pick=(a,i)=>{let r=Math.random()*a.reduce((s,x)=>s+x[i],0);return a.find(x=>(r-=x[i])<0)};
const TINT={I:.05,M:.03,L:.05}; // chance of each colour on a numbered ball (M = Dual Screen)
const coin=()=>{const c={s:'C',v:pick(COINS,1)[0]};if(!JP[c.v]){const r=Math.random();c.t=r<TINT.I?'I':r<TINT.I+TINT.M?'M':r<TINT.I+TINT.M+TINT.L?'L':''}return c};
const featOf=cells=>['I','M','L'].filter(f=>cells.some(c=>c&&c.t==f)).join('');
// give a set of balls exactly these colours (wheel)
function tint(balls,feat){balls.forEach(c=>c.t='');for(const f of feat){const c=balls.find(c=>!c.t&&!JP[c.v])||balls.find(c=>!c.t);if(JP[c.v])c.v=1;c.t=f}}
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const RICH=[[50,36],[100,28],[200,14],['MINOR',10],[375,5],['MAJOR',5],['MAXI',1.6],['GRAND',.15]],bonusCoin=()=>wild()?pick(RICH,1)[0]:coin().v;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
// Hold & Spin features: I = ignite, M = dual screen, L = lights
const step=()=>wild()?50:1,IGN=.15,LIT=.6;
const NEED={MINI:3,MINOR:3,MAJOR:4,MAXI:4,GRAND:5};
const ALLOW={MINI:.95,MINOR:.9,MAJOR:.35,MAXI:.15,GRAND:.02}; // chance a meter is able to fill
const TIER=[['MINI',35],['MINOR',30],['MAJOR',18],['MAXI',11],['GRAND',6]];
function special(h,i,f){
 const c=h.c[i]={...h.c[i]};
 if(f=='I')c.t='I';
 if(f=='M')c.t='M';
 if(f=='L'){
  const open=TIER.filter(([t])=>h.ok[t]||h.lit[t]<NEED[t]-1);if(!open.length)return;
  const t=pick(open.map(([t,w])=>[t,h.ok[t]&&t=='GRAND'?w*4:w]),1)[0];c.t='L';c.tier=t;
  if(++h.lit[t]>=NEED[t]){h.won.push(t);h.lit[t]=0;h.ok[t]=Math.random()<ALLOW[t];
   h.c.forEach((b,k)=>{if(b&&b.t=='L'&&b.tier==t&&!b.blank)h.c[k]={...b,t:'',tier:undefined}})} // those lights go out
 }
}
function newHold(cells){
 const h={c:cells.map(c=>c&&!JP[c.v]&&wild()?{...c,v:Math.max(c.v,+bonusCoin()||50)}:c),feat:featOf(cells),mult:Array(15).fill(1),lit:{},ok:{},won:[]};
 for(const t in NEED){h.lit[t]=0;h.ok[t]=Math.random()<ALLOW[t]}
 h.c.forEach((c,i)=>{if(c&&c.t)special(h,i,c.t)});
 // lights spread until at least 3 balls carry them
 if(h.feat.includes('L'))shuffle([...h.c.keys()].filter(i=>h.c[i]&&!h.c[i].t)).slice(0,Math.max(0,3-h.c.filter(c=>c&&c.t=='L').length)).forEach(i=>special(h,i,'L'));
 return h;
}
const BLANK={I:.4,M:.4,L:.25}; // share of feature balls that land with no value
const gaps=h=>h.c.some(c=>!c||c.blank);
const clearBlanks=h=>h.c.forEach((c,i)=>{if(c&&c.blank)h.c[i]=null});
const QL=.045,TEASE=.07; // lights feature: real-ball rate, and extra empty light balls per open space
// lights Major/Maxi/Grand up to one short; a meter that is able to pay is left alone
function teaser(h,i){
 if(!h.feat.includes('L')||Math.random()>=TEASE)return false;
 const open=['MAJOR','MAXI','GRAND'].filter(t=>!h.ok[t]&&h.lit[t]<NEED[t]-1);if(!open.length)return false;
 const t=open[Math.random()*open.length|0];h.lit[t]++;h.c[i]={s:'C',v:0,t:'L',tier:t,blank:true};return true;
}
function drop(h,i){
 if(Math.random()>=(h.feat.includes('L')?QL:Q))return teaser(h,i);
 h.c[i]={s:'C',v:bonusCoin()};const r=Math.random(),f=r<IGN?'I':r<IGN+LIT?'L':'';
 if(!f||!h.feat.includes(f))return true;
 if(Math.random()<BLANK[f]&&blank(h,i,f))return true;
 if(f!='I'||!JP[h.c[i].v])special(h,i,f);
 return true;
}
// passes its power on, then leaves on the next spin
function blank(h,i,f){
 const ball={s:'C',v:0,t:f,blank:true};
 if(f=='I'){const j=shuffle([...h.c.keys()].filter(j=>{const c=h.c[j];return j!=i&&c&&!c.blank&&!c.t&&!JP[c.v]}))[0];if(j==null)return false;h.c[j]={...h.c[j],t:'I'};h.c[i]=ball;h.fx=j}
 if(f=='L'){if(!TIER.some(([t])=>h.ok[t]||h.lit[t]<NEED[t]-1))return false;h.c[i]=ball;special(h,i,'L')}
 return true;
}
// Dual Screen: a second board starts as a copy; jackpot lights are shared between boards
function newBoards(cells){
 const h=newHold(cells),B=[h];
 if(h.feat.includes('M'))B.push({...h,c:h.c.map(c=>c&&{...c}),mult:Array(15).fill(1)});
 B.forEach((b,k)=>{b.left=3;b.el=k});return B;
}
// one whole Hold & Spin without animation (same rules as the game), in credits x bet
function simHold(cells){
 const B=newBoards(cells);let a;
 while((a=B.filter(h=>h.left&&gaps(h))).length)for(const h of a){h.left--;clearBlanks(h);ignite(h);let hit=false;for(let i=0;i<15;i++)if(!h.c[i]&&drop(h,i))hit=true;if(hit)h.left=3}
 return B.reduce((s,h)=>s+total(h),0)+B[0].won.reduce((s,t)=>s+JP[t],0);
}
const ignite=h=>h.c.forEach(c=>{if(c&&c.t=='I'&&!c.blank)c.v+=step()});
const total=h=>h.c.reduce((s,c,i)=>s+(c?(JP[c.v]||c.v)*h.mult[i]:0),0)+(gaps(h)?0:JP.GRAND);
function trigDist(){
 const C=(n,k)=>k?C(n-1,k-1)*n/k:1,bin=(n,k,p)=>C(n,k)*p**k*(1-p)**(n-k);
 let P=[1];for(let r=0;r<5;r++){const N=[];P.forEach((p,n)=>{for(let k=0;k<4;k++)N[n+k]=(N[n+k]||0)+p*((1-PB)*bin(3,k,PC)+(k<3?PB*bin(2,k,PC):0))});P=N}
 return P;
}
// Average Hold & Spin pay (x bet) per feature mix, measured by simulating this engine
const EVN=38.56,EVMW={I:36.74,M:56.86,L:35.71,IM:73.62,IL:52.29,ML:66.46,IML:92.81};
function solve(){
 const dist=r=>{const t=keys(r).reduce((s,k)=>s+S[k].w,0),m=1-PB/3;return[['B',PB/3],['C',m*PC],...keys(r).map(k=>[k,m*(1-PC)*S[k].w/t])]};
 const D=[0,1,2,3,4].map(dist);let ev=0,a=[];
 (function go(r,p){if(r>4){ev+=p*lineWin(a)[0];return}for(const[k,q]of D[r]){a[r]=k;go(r+1,p*q)}})(0,1);
 const C=(n,k)=>k?C(n-1,k-1)*n/k:1,bin=(n,k,p)=>C(n,k)*p**k*(1-p)**(n-k);
 const P=trigDist();
 const hold=P.reduce((s,p,n)=>s+(n>5?p:0),0)*EVN;
 const pw=[3,4,5].reduce((s,k)=>s+bin(5,k,PB),0),p4=bin(5,4,PB)*KEEP[4],p5=bin(5,5,PB)*KEEP[5];
 const tw=WHEEL.reduce((s,x)=>s+x[2],0),avg=WHEEL.reduce((s,[,x,w])=>s+w*(EVMW[x]||x),0)/tw; // average wheel prize
 const wheel=avg*(pw+p4*(MULT(4)-1)+p5*(MULT(5)-1)); // 4 and 5 Eevees multiply whatever it lands on
 return{K:(RTP-hold-wheel)/ev,line:RTP-hold-wheel,hold,wheel,holdOdds:1/P.slice(6).reduce((s,p)=>s+p,0),wheelOdds:1/pw,odds4:1/p4,odds5:1/p5};
}
const M=solve();
const rnd=n=>Math.random()*n|0;
function makeReel(r){
 const list=keys(r).map(k=>[k,S[k].w]);
 const col=[0,1,2].map(()=>Math.random()<PC?coin():{s:pick(list,1)[0]});
 if(Math.random()<PB)col[rnd(3)]={s:'B'};
 return col;
}
