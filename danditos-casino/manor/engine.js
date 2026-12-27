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
/* Nobody's Home: 5 reels of 4, 40 lines. Ghosts are wild. One house key per reel, three open the front door. */
const RTP=.96,LINES=L40;
const PAY={C:[7,20,90,400],P:[8,16,70,280],T:[9,12,50,200],B:[10,10,40,160],A:[13,5,20,70],K:[13,5,20,70],Q:[14,4,15,50],J:[14,4,15,50]};
const ODDS={key:.1,wild:.045,boo:.05};
const STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=()=>({s:pickW(STRIP)[0]});
const spot=r=>r&&R()<ODDS.wild?{s:'W'}:plain();
// Peekaboo: the lights go out and little ghosts turn 3 to 5 symbols wild. It always leaves a win
function deal(f={}){for(;;){const g=[0,1,2,3,4].map(r=>[0,1,2,3].map(()=>spot(r))),keys=scatters(g,'H',ODDS.key,f.keys);let boo=null;
 if(keys<3&&!f.keys&&(f.boo||R()<ODDS.boo)){const n=3+int(3),at=shuffle([1,2,3,4].flatMap(r=>[0,1,2,3].map(y=>[r,y]))).filter(([r,y])=>!'HW'.includes(g[r][y].s)).slice(0,n);boo=at.sort((a,b)=>a[0]-b[0]);const after=g.map(c=>c.slice());for(const[r,y]of boo)after[r][y]={s:'W'};const won=lineWins(after,LINES,PAY);if(!won.length)continue;return{g,after,keys,boo,won}}
 return{g,after:g,keys,boo,won:lineWins(g,LINES,PAY)}}}
/* The house. Every hall past a fork is rolled before the choice, so left, straight and right really are different halls.
   Running out by choice drops some of the treasure. Meeting the ghost costs more. */
const LOOT=[['Silver candlestick',1,22],['Handful of old coins',1.5,20],['Jeweled goblet',2.5,16],['Gold pocket watch',4,12],['Pearl necklace',6,9],['Ruby ring',10,5.5],['Music box of jewels',18,2.6],['Golden idol',35,1],['The lost crown',100,.22]];
const LOOTPIC=[0,5,1,2,3,4,6,8,7]; // where each one sits on the picture sheet
const GHOST=[0,.06,.12,.17,.22,.27,.32,.37,.42,.48,.55,.65,.8,1]; // how likely she waits down a hall, by how many forks are behind you
const RUNKEEP=[.65,.8],GHOSTKEEP=[.35,.55],LOOTK=1.9,DEEPER=.1;
const SCARES=['lamp','vase','rat','lightning','door','portrait','torch','ball'];
const keepOf=([a,b])=>a+R()*(b-a);
const lootAt=d=>{const n=R(),k=d<1?1:n<.14?0:n<.26?2:1;return Array.from({length:k},()=>{const l=pickW(LOOT,2);return{i:LOOTPIC[LOOT.indexOf(l)],name:l[0],v:l[1]*LOOTK*(1+DEEPER*d)*(wild()?2.5:1)}})};
function newHouse(f={}){return{d:0,pot:0,f,bag:[],last:'',hall:{loot:lootAt(0),scare:''}}}
// what waits past the next fork: two or three ways on
function fork(h){const p=GHOST[Math.min(h.d,GHOST.length-1)]*(wild()?.5:1),ways=R()<.45?['left','straight','right']:any([['left','right'],['left','straight'],['straight','right']]),out={};
 const pool=shuffle(SCARES.filter(s=>s!=h.last));ways.forEach((w,i)=>{out[w]={ghost:h.f.safe?false:h.f.ghostAt?h.d+1>=h.f.ghostAt:R()<p,loot:lootAt(h.d+1),scare:h.f.scare||(R()<.62?pool[i]:'')}});return out}
const collect=(h,l)=>{h.pot+=l.v;h.bag.push(l)};
if(typeof module!='undefined')module.exports={RTP,K,deal,LOOT,GHOST,RUNKEEP,GHOSTKEEP,newHouse,fork,collect,keepOf,any};
const K=1.383;
