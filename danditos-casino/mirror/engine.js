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
const L25='11111 00000 22222 01210 21012 00100 22122 12221 10001 10101 12121 01010 21212 11011 11211 01110 21112 02020 20202 00122 22100 12100 10122 02220 20002'.split(' ');
/* Wrong Reflection: 5 reels of 3, 25 lines. Below the reels a dark mirror shows the same board.
   Where the mirror gets a symbol wrong, that spot counts as both symbols */
const RTP=.96,LINES=L25;
const PAY={M:[7,40,150,600],O:[8,30,110,400],P:[9,25,80,300],R:[10,18,60,220],C:[11,15,50,180],A:[13,8,25,100],K:[13,8,25,100],Q:[14,6,20,80],J:[14,6,20,80],X:[15,6,20,80]};
const RANK=Object.keys(PAY),STRIP=RANK.map(k=>[k,PAY[k][0]]),plain=()=>({s:pickW(STRIP)[0]});
const ODDS={hand:.084,wild:.028},cellAt=r=>r&&R()<ODDS.wild?{s:'W'}:plain();
// the mirror drifts: the more spins since its last bonus, the more it gets wrong. [from spin, chance to be wrong, fewest, most wrong spots]
const SLIP=[[0,.17,1,2],[5,.21,1,3],[12,.25,2,3],[22,.29,2,4],[35,.33,2,5],[50,.37,3,6]],HANDSLIP=.08,HELP=.5;
const levelOf=t=>{let l=0;SLIP.forEach((x,i)=>{if(t>=x[0])l=i});return l};
const EASY=RANK.map(s=>[s,PAY[s]]);
// each spot can stand for its own symbol and for the mirror's. Each line pays its best reading
function readLines(g,m,pays=EASY){const won=[];for(const L of LINES){let best=null;for(const[s,p]of pays){let n=0;for(;n<5;n++){const a=g[n][+L[n]].s,b=m&&m[n][+L[n]];if(a!=s&&a!='W'&&b!=s&&b!='W')break}
 if(n>2&&(!best||p[n-2]>best.p))best={s,n,p:p[n-2]}}if(best)won.push({s:best.s,n:best.n,v:best.p/LINES.length,cells:[...L].slice(0,best.n).map((y,r)=>[r,+y])})}return won}
const total=w=>sum(w.map(x=>x.v));
function slips(g,lv,big){const[,,lo,hi]=SLIP[lv],m=g.map(c=>c.map(()=>null)),other=(r,y)=>{let s;do s=r&&R()<.09?'W':plain().s;while(s==g[r][y].s);return s};
 // now and then a whole reel lies, and shows one symbol three times
 if(big||R()<.05+lv*.03){const r=int(4),s=pickW(STRIP)[0];for(let y=0;y<3;y++)if(g[r][y].s!=s)m[r][y]=s;return{m,reel:r}}
 const all=shuffle(Array.from({length:15},(_,i)=>i)).slice(0,lo+int(hi-lo+1));for(const i of all){const r=i/3|0,y=i%3;m[r][y]=other(r,y)}return{m,reel:-1}}
function deal(f={},t=0){const lv=f.level??levelOf(t),g=[0,1,2,3,4].map(r=>[0,1,2].map(()=>cellAt(r)));let own=f.ghost?2:scatters(g,'H',ODDS.hand,f.hands);if(f.ghost)scatters(g,'H',0,2);
 const plainWon=readLines(g),was=total(plainWon);let slip=null;
 if(f.wrong||f.big||!f.hands&&R()<SLIP[lv][1]){const must=f.wrong||f.big||R()<HELP;for(let i=0;i<(must?40:1);i++){slip=slips(g,lv,f.big);if(!must||total(readLines(g,slip.m))>was)break}}
 // with two or more hands on the board, the mirror may show one more
 let ghost=null;if(own>1&&own<5&&(f.ghost||!f.hands&&R()<HANDSLIP)){const r=any([0,1,2,3,4].filter(r=>!g[r].some(c=>c.s=='H')));ghost=[r,int(3)];slip||={m:g.map(c=>c.map(()=>null)),reel:-1};if(slip.reel==r)slip.reel=-1;slip.m[r][ghost[1]]='H'}
 const won=slip?readLines(g,slip.m):plainWon;return{g,m:slip?.m||null,reel:slip?slip.reel:-1,ghost,own,hands:own+(ghost?1:0),won,was,sum:total(won)*K,lv,next:own+(ghost?1:0)>2?0:t+1}}
/* Through the mirror: eight spins each. Your side is backwards: the cheapest symbol pays the most, and lines read from right to left.
   Your reflection plays by the ordinary rules. A hand takes what it just won. Finish ahead and you take all it has */
const ROUNDS=8,GRAB=.16,BACK=RANK.map((s,i)=>[s,PAY[RANK[RANK.length-1-i]]]);
const side=()=>[0,1,2,3,4].map(()=>[0,1,2].map(()=>R()<.03?{s:'W'}:plain()));
const flip=won=>won.map(w=>({...w,cells:w.cells.map(([r,y])=>[4-r,y])}));
function round8(){const k=wild()?RICH:1,a=side(),b=side(),mine=flip(readLines([...a].reverse(),null,BACK)),its=readLines(b);let grab=null;
 if(its.length&&R()<GRAB){const hot=new Set(mine.flatMap(w=>w.cells.map(c=>c[0]*3+c[1]))),free=Array.from({length:15},(_,i)=>i).filter(i=>!hot.has(i)&&a[i/3|0][i%3].s!='W');if(free.length){const i=any(free);grab=[i/3|0,i%3];a[grab[0]][grab[1]]={s:'H'}}}
 return{a,b,mine,its,you:total(mine)*KB*k,it:total(its)*KO*k,grab,kb:KB*k,ko:KO*k}}
const K=1.12,KB=3.8,KO=8.5,RICH=25;
if(typeof module!='undefined')module.exports={RTP,K,deal,round8,ROUNDS};
