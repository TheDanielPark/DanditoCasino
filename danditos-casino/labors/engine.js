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
/* MUSCLE POWER: 5 reels of 3, 25 lines. Hercules symbols carry cash. When they land on reels next to each other from reel 1, every connected prize is won,
   and the prizes get bigger reel by reel. Three thunderbolts start 10 free spins on Olympus, where a wheel symbol can join the chain.
   At random, Hades makes the board twice as tall for one spin: one big screen of 6 rows, linked from top to bottom. */
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const RTP=.96,LINES=L25,JP=richJP({GRAND:1000,MAJOR:100,MINOR:25,MINI:10},2);
const PAY={N:[6,30,120,500],M:[7,25,90,350],L:[8,18,65,250],D:[9,15,50,180],V:[10,10,35,120],G:[10,10,35,120],A:[12,6,20,80],K:[12,6,20,80],Q:[13,5,15,60],J:[13,5,15,60]};
const STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=()=>({s:pickW(STRIP)[0]});
const ODDS={bolt:.1,wild:.03,dual:.014,cash:[.085,.091,.083,.077,.072],free:[.205,.185,.14,.103,.08],hades:[.17,.15,.1,.05,.03],wheel:.25};
// what a prize can be on each reel, × bet: reels 1 and 2 are alike, 3 and 4 step up, and 5 is the big one
const SMALL=[[.3,34],[.5,34],[.8,16],[1,12],[2,4]],CASH=[SMALL,SMALL,[[2,38],[3,28],[4,16],[5,12],[8,6]],[[5,36],[8,28],[10,20],[15,11],[25,5]],[[25,38],[40,26],[50,18],[75,10],[100,6],[250,1.7],[500,.3]]];
const RICH=14,prize=(r,up=1)=>pickW(CASH[r])[0]*up;
/* the wheel: a multiplier on everything connected, or a jackpot on top of it. [label, weight] */
const WHEEL=[[2,9],['MINI',7],[5,15],[3,12],['GRAND',.05],[2,9],[7,9],[25,1.2],[3,12],['MINOR',3],[10,6],[2,8],['MAJOR',.5],[15,3]];
const spinWheel=()=>{const i=WHEEL.indexOf(pickW(WHEEL)),k=WHEEL[i][0];return{at:i,k,x:JP[k]?1:k,jp:JP[k]||0}};
const FREE=10,MORE=5,MAXFREE=40;
// prizes connected from reel 1, wherever they sit on each reel
function links(g){const cells=[];let n=0,wheel=0;for(;n<5;n++){const on=[...g[n].keys()].filter(y=>'PZ'.includes(g[n][y].s));if(!on.length)break;for(const y of on){const c=g[n][y];cells.push([n,y,c.v||0]);if(c.s=='Z')wheel=1}}return{n,cells,wheel,v:cells.reduce((s,c)=>s+c[2],0)}}
// the tall board plays the same lines at every height
const TALL=[...new Set([0,1,2,3].flatMap(k=>LINES.map(l=>[...l].map(y=>+y+k).join(''))))];
const lines=g=>lineWins(g,g[0].length>3?TALL:LINES,PAY).map(w=>({...w,v:w.v*K}));
/* a spin. free: on Olympus. dual: Hades' tall board of 6 rows, which always connects three reels */
function deal(f={}){const dual=f.dual||!f.free&&!f.bolts&&!f.link&&!f.solo&&R()<ODDS.dual?1:0,H=dual?6:3,p=dual?ODDS.hades:f.free?ODDS.free:ODDS.cash,rich=dual||f.free,up=!rich||!wild()?1:dual?6:RICH;
 const g=[0,1,2,3,4].map(r=>Array.from({length:H},()=>R()<p[r]*(rich&&wild()?1.2:1)?{s:'P',v:prize(r,up)}:r&&r<4&&R()<ODDS.wild?{s:'W'}:plain()));
 const reach=f.link||(dual?3:0),all=[...Array(H).keys()];for(let r=0;r<reach;r++)if(!all.some(y=>g[r][y].s=='P'))g[r][int(H)]={s:'P',v:prize(r,up)};
 if(f.free&&(f.wheel||R()<ODDS.wheel*(wild()?1.5:1))){const r=f.wheel?1:1+int(3);g[r][int(3)]={s:'Z'}}
 const bolts=dual?0:scatters(g,'E',f.free?ODDS.bolt*.7:ODDS.bolt,f.bolts);
 return{g,dual,bolts,boards:[{won:lines(g),link:links(g)}]}}
const K=1.6;
if(typeof module!='undefined')module.exports={JP,WHEEL,links,RTP,K,deal,spinWheel,FREE,MORE,MAXFREE};
