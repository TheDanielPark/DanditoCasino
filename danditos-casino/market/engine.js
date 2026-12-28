/* Helpers every engine shares. No page code, so it can be simulated on its own. Prizes are multiples of the bet. */
const wild=()=>typeof houseMode=='number'&&houseMode>0;
const R=Math.random,int=n=>R()*n|0,any=a=>a[int(a.length)],sum=a=>a.reduce((s,x)=>s+x,0);
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
// at most one trigger symbol per reel: n reels are picked and each gets one, in a random row
const scatters=(g,s,p,n=0)=>{const on=n?shuffle([...g.keys()]).slice(0,n):[...g.keys()].filter(()=>R()<p);for(const r of on)g[r][int(g[r].length)]={s};return on.length};
// lines: the first symbol that isn't wild decides what pays. pay[s]=[weight, 3, 4, 5 in a row]
function lineWins(g,LINES,PAY,isW=c=>c.s=='W'){const won=[];for(const L of LINES){let s=null,n=0;for(;n<g.length;n++){const c=g[n][+L[n]];if(isW(c))continue;if(!PAY[c.s]||s&&c.s!=s)break;s=c.s}
 if(n>2&&(s||isW(g[0][+L[0]]))){const p=PAY[s||Object.keys(PAY)[0]][n-2];if(p)won.push({s,n,v:p/LINES.length,cells:[...L].slice(0,n).map((y,r)=>[r,+y])})}}return won}
// ways: matching symbols on reels next to each other from the left, in any row
function wayWins(g,PAY,isW=c=>c.s=='W',unit=1){const won=[];for(const s in PAY){let w=1,n=0;const cells=[];for(const col of g){const y=col.map((c,i)=>c.s==s||isW(c)?i:-1).filter(i=>i>=0);if(!y.length)break;w*=y.length;y.forEach(i=>cells.push([n,i]));n++}
 if(n>2&&PAY[s][n-2]&&cells.some(([r,y])=>g[r][y].s==s))won.push({s,n,w,v:PAY[s][n-2]*w*unit,cells})}return won}
// groups of 5 or more touching symbols. Wilds join any group
function groups(g,min=5,ok=c=>c&&c.s&&!c.x){const W=g.length,H=g[0].length,done=new Set(),out=[];for(let r=0;r<W;r++)for(let y=0;y<H;y++){const c=g[r][y];if(!ok(c)||c.s=='W'||done.has(r*20+y))continue;const seen=new Set([r*20+y]),q=[[r,y]];
 for(const[a,b]of q)for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=a+i,z=b+j,k=x*20+z,d=g[x]?.[z];if(!d||seen.has(k)||!ok(d)||d.s!=c.s&&d.s!='W')continue;seen.add(k);q.push([x,z])}
 q.forEach(([a,b])=>g[a][b].s!='W'&&done.add(a*20+b));if(q.length>=min)out.push({s:c.s,n:q.length,cells:q})}return out}
// clear some cells, let the rest drop, and fill from the top. from[r][y] is the row each piece came from (negative: new)
function drop(g,gone,fresh){const H=g[0].length,from=[];const n=g.map((col,r)=>{const keep=[];for(let y=0;y<H;y++)if(!gone.has(r*20+y))keep.push([col[y],y]);const add=H-keep.length;from[r]=[...Array.from({length:add},(_,i)=>i-add),...keep.map(k=>k[1])];return[...Array.from({length:add},()=>fresh(r)),...keep.map(k=>k[0])]});return{g:n,from}}
const L40='11111 22222 00000 33333 12321 21012 01210 32123 23332 10001 01110 32223 12221 21112 00100 33233 11211 22122 01010 23232 12121 21212 10101 32323 11011 22022 00110 33223 11221 22112 01221 32112 12332 21001 00012 33321 11012 22321 10012 23321'.split(' ');
const L25='11111 00000 22222 01210 21012 00100 22122 12221 10001 10101 12121 01010 21212 11011 11211 01110 21112 02020 20202 00122 22100 12100 10122 02220 20002'.split(' ');
// what a group of n pays, as a multiple of the symbol's price for five
const SIZEPAY=[[5,1],[6,1.5],[7,2],[8,3],[9,5],[10,7],[11,12],[13,20],[15,40],[20,100]],sizePay=n=>{let v=0;for(const[a,b]of SIZEPAY)if(n>=a)v=b;return v};
/* Night Market: a 6 by 5 board where 5 or more touching foods win and drop away. Winning spots light up as stalls.
   Every firework on the board at the end opens all the lit stalls once. One lantern per reel, three start the bonus. */
const RTP=.96,PRICE={B:2.4,N:1.6,P:1.2,Q:.9,S:.7,M:.5,T:.4},STRIP=[['B',9],['N',11],['P',12],['Q',13],['S',14],['M',15],['T',16]];
const ODDS={wild:.022,boom:.0040,free:.0145,lantern:.081},fresh=()=>R()<boomP?{s:'X'}:R()<ODDS.wild?{s:'W'}:{s:pickW(STRIP)[0]};
let boomP=ODDS.boom;const board=()=>[0,1,2,3,4,5].map(()=>[0,1,2,3,4].map(fresh));
/* what a stall holds. Paper bags, red envelopes and gold bars are cash. Chili multiplies the stalls around it.
   A scooter collects everything, and then every stall opens again */
const STALL=[['bag',[[.2,30],[.3,20],[.5,14],[1,7],[2,3]],80],['red',[[3,10],[5,6],[10,2.5]],6],['bar',[[25,10],[50,5],[100,2],[250,.5]],.45],['chili',[[2,40],[3,25],[4,15],[5,10],[10,5]],10.5],['ride',null,2.6]];
const OPEN=.8,MAXBOOM=3;
function openStalls(lit,rich){const rounds=[],rides=new Set();let total=0;for(let k=0;k<12;k++){const box=new Map();for(const i of lit)if(!rides.has(i)){const[t,v]=pickW(STALL.map(x=>[x[0],x[1],x[2]]),2);box.set(i,{t,v:v?pickW(v)[0]*(t=='chili'?1:OPEN*(wild()?rich?22:2:1)):0,x:1})}
  for(const[i,c]of box)if(c.t=='chili')for(const[j,d]of box)if(d.t!='chili'&&d.t!='ride'&&Math.abs((i/20|0)-(j/20|0))<2&&Math.abs(i%20-j%20)<2)d.x*=c.v;
  let s=0;for(const c of box.values())if(c.t!='chili'&&c.t!='ride')s+=c.v*c.x;total+=s;const got=[...box].filter(b=>b[1].t=='ride').map(b=>b[0]);rounds.push({box,sum:s,rides:got});if(!got.length||k==11)break;got.forEach(i=>rides.add(i));if(rides.size>=lit.size)break}return{rounds,total}}
/* one spin. lit: stalls already lit. Returns every drop so the page can play it back */
function deal(f={},lit=new Set()){boomP=f.free?ODDS.free:ODDS.boom;let g=board();const lanterns=f.free?0:scatters(g,'E',ODDS.lantern,f.lanterns);if(f.boom||f.sure)g[int(6)][int(5)]={s:'X'};if(f.boom>1)g[0][0]={s:'X'};const first=g,drops=[];lit=new Set(lit);let sumv=0;
 if(f.boom)for(let r=1;r<5;r++)g[r][2]={s:'B'};if(f.boom)g[1][3]={s:'B'};
 for(;;){const won=groups(g,5,c=>c&&PRICE[c.s]||c&&c.s=='W');if(!won.length)break;const gone=new Set();for(const w of won){w.v=PRICE[w.s]*sizePay(w.n);sumv+=w.v;w.cells.forEach(([r,y])=>gone.add(r*20+y))}gone.forEach(i=>lit.add(i));const d=drop(g,gone,fresh);drops.push({won,gone,next:d});g=d.g}
 // every firework on the board opens all the lit stalls once
 const booms=lit.size?Math.min(MAXBOOM,g.flat().filter(c=>c.s=='X').length):0,open=booms?Array.from({length:booms},()=>openStalls(lit,f.free)):null;return{g:first,last:g,lanterns,drops,sum:sumv,lit,open}}
const KINDS={3:{n:10,name:'Evening Stroll',keep:0,sure:0},4:{n:10,name:'Lights Stay On',keep:1,sure:0},5:{n:10,name:'Fireworks Festival',keep:1,sure:1}};
const K=1.18;
if(typeof module!='undefined')module.exports={RTP,K,deal,KINDS};
