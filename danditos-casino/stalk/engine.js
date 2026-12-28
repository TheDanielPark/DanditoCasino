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
/* Beanstalk: 5 reels of 3, 243 ways. The goose on reel 5 gathers golden eggs. One bean per reel, three start the climb. */
const RTP=.96;
const PAY={H:[7,8,24,90],L:[8,6,18,70],C:[9,5,14,50],U:[10,4,10,36],B:[11,3,8,28],A:[14,1.5,4,14],K:[14,1.5,4,14],Q:[15,1,3,10],J:[15,1,3,10]};
const ODDS={bean:.1,wild:.035,egg:.05,goose:.11},EGGS=[[.5,30],[1,30],[2,18],[3,10],[5,7],[10,3.5],[25,1.2],[100,.12]];
const STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=no=>{for(;;){const s=pickW(STRIP)[0];if(!no?.has(s))return{s}}};
const spot=(r,y,egg)=>egg&&R()<ODDS.egg?{s:'O',v:pickW(EGGS)[0]}:r&&r<4&&R()<ODDS.wild?{s:'W'}:plain();
function deal(f={}){const g=[0,1,2,3,4].map(r=>[0,1,2].map(y=>spot(r,y,!f.beans)));const beans=scatters(g,'E',ODDS.bean,f.beans);let goose=0;if(!f.beans&&beans<3&&(f.goose||R()<ODDS.goose)){g[4][int(3)]={s:'G'};goose=1;if(f.goose&&!g.flat().some(c=>c.s=='O'))g[1][1]={s:'O',v:5}}
 const eggs=[];if(goose)g.forEach((c,r)=>c.forEach((x,y)=>x.s=='O'&&eggs.push([r,y,x.v])));return{g,beans,goose,eggs,won:wayWins(g,PAY)}}
/* the climb: each step is a spin on a taller board with a higher multiplier. A win adds to the basket. No win means a fall, which costs half of it */
const STEPS=[{rows:3,x:2,p:1},{rows:4,x:2,p:.76},{rows:5,x:3,p:.66},{rows:6,x:4,p:.58},{rows:7,x:5,p:.52}],WHEEL=[[2,26],[3,14],[5,7],[10,3],[0,50]]; // the wheel in the clouds. 0 is the giant
const newClimb=beans=>({step:0,pot:0,extra:beans-3});
function climb(f,sure){const S=STEPS[f.step],ok=sure||R()<S.p||wild()&&R()<.55;let g,won;if(ok)do{g=[0,1,2,3,4].map(r=>Array.from({length:S.rows},(_,y)=>spot(r,y)));won=wayWins(g,PAY)}while(!won.length);
 else{const a=[0,1,2,3,4].map(r=>Array.from({length:S.rows},()=>plain()));const no=new Set(a[0].map(c=>c.s));if(no.size>6)a[0]=a[0].map((c,i)=>i<S.rows/2?a[0][0]:a[0][1]);const n2=new Set(a[0].map(c=>c.s));a[1]=a[1].map(()=>plain(n2));g=a;won=[]}
 const base=won.reduce((s,w)=>s+w.v,0)*K*CLIMB*(3/S.rows)**3*(wild()?2.9:1),x=S.x+f.extra;f.step++;if(ok)f.pot+=base*x;return{g,won,ok,base,x}}
const runKeep=()=>.65+R()*.15; // running back down with the giant behind her spills 20 to 35% of it
const fall=f=>f.pot*=.5,spinWheel=()=>pickW(wild()?WHEEL.slice(0,4):WHEEL)[0];
const K=.1285,CLIMB=4.8;
if(typeof module!='undefined')module.exports={RTP,K,deal,STEPS,WHEEL,newClimb,climb,fall,spinWheel};
