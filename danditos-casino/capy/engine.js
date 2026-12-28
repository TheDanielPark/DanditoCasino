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
/* Capybara Hot Springs: 5 reels of 4, 1,024 ways. A giant capybara counts as two wilds on every reel it covers.
   One bath bucket each on reels 1, 3 and 5 spins the wheel, and every slice is free games with a capybara 1, 2 or 3 reels wide.
   Six or more babies anywhere on the board start the stampede. */
const RTP=.96;
const PAY={Y:[7,8,24,90],T:[8,6,18,70],B:[9,5,14,50],L:[10,4,10,36],R:[11,3,8,28],A:[14,1.5,4,14],K:[14,1.5,4,14],Q:[15,1,3,10],J:[15,1,3,10]};
const ODDS={bucket:.167,wild:.018,visit:.03,baby:.084},HERD=6,STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=()=>({s:pickW(STRIP)[0]});
const spinCells=(p=ODDS.wild,q=0)=>[0,1,2,3,4].map(r=>[0,1,2,3].map(()=>r&&R()<p?{s:'W'}:q&&R()<q?{s:'C'}:plain()));
const babiesOn=g=>g.flatMap((c,r)=>c.map((x,y)=>x.s=='C'?[r,y]:0).filter(Boolean));
const under=(b,r)=>r>=b.r&&r<b.r+b.w,soak=(g,b)=>g.map((c,r)=>under(b,r)?[{s:'W'},{s:'W'},{s:'-'},{s:'-'}]:c);
/* the surprise drop: a capybara 1 to 5 reels wide falls in. All 5 is a full bath and pays FULL */
const DROP=[[1,76],[2,18],[3,5],[4,.9],[5,.25]],FULL=500;
// the wheel: how wide the capybara is, and how many free games
const WHEEL=[[1,60],[2,31],[3,9]],GAMES={1:12,2:9,3:8};
function deal(f={}){const g=spinCells(ODDS.wild,f.wheel||f.drop?0:ODDS.baby);let buckets=0;for(const r of[0,2,4])if(f.wheel||!f.drop&&!f.babies&&R()<ODDS.bucket){g[r][int(4)]={s:'E'};buckets++}
 // one bonus at a time: the wheel wins, and a forced herd is topped up or thinned to size
 let herd=babiesOn(g);if(f.babies){for(const[r,y]of shuffle(herd).slice(f.babies))g[r][y]=plain();const free=shuffle(g.flatMap((c,r)=>c.map((x,y)=>PAY[x.s]?[r,y]:0).filter(Boolean)));while(babiesOn(g).length<f.babies){const[r,y]=free.pop();g[r][y]={s:'C'}}herd=babiesOn(g)}
 if(buckets>2&&herd.length>=HERD){shuffle(herd).slice(HERD-1).forEach(([r,y])=>g[r][y]=plain());herd=babiesOn(g)}
 let drop=null;if(buckets<3&&herd.length<HERD&&(f.drop||R()<ODDS.visit)){const w=f.drop||pickW(DROP)[0];drop={w,r:w>4?0:1+int(5-w)}}
 const won=drop?.w>4?[{s:'Y',n:5,v:FULL/K,cells:g.flatMap((c,r)=>c.map((_,y)=>[r,y]))}]:wayWins(drop?soak(g,drop):g,PAY);return{g,drop,buckets,babies:herd.length,won,wheel:buckets>2?(f.wheel||pickW(wild()?[[1,30],[2,40],[3,30]]:WHEEL)[0]):0}}
/* free games: after every spin the capybara paddles a reel over and every second time its multiplier goes up by 1. A bucket adds a game,
   and now and then it stretches out and gets a reel wider */
const MOREGAME=.14,GROW=.025;
const RICH=5.2,RICHRUN=5.4,richer=(won,x)=>{if(wild())for(const w of won)w.v*=x;return won}; // free games and the stampede pay more when bonuses are richer
const newSwim=w=>({n:GAMES[w],i:0,b:{r:1+int(5-w),w,x:1,d:R()<.5?1:-1}});
function swim(f){f.i++;const g=spinCells(.01),b={...f.b},more=f.n<40&&R()<MOREGAME;if(more){const r=any([0,1,2,3,4].filter(r=>!under(b,r)));g[r][int(4)]={s:'E'};f.n++}
 const won=richer(wayWins(soak(g,b),PAY),RICH);for(const w of won)w.x=b.r<w.n?b.x:1;const n=f.b;let grow=false;if(f.i<f.n){if(n.w<3&&R()<GROW*(wild()?3:1)){grow=true;n.w++;if(n.r+n.w>5)n.r--}else{if(n.r+n.d<1||n.r+n.d+n.w>5)n.d*=-1;if(n.r+n.d>=1&&n.r+n.d+n.w<=5)n.r+=n.d}if(wild()||f.i%2==0)n.x++}
 return{g,won,b,next:{...n},grow,more}}
/* the stampede: on every spin a herd of babies runs through and some of them sit down as wilds. Now and then one falls asleep and stays to the end */
const RUNS=8,SITS=[[2,38],[3,34],[4,18],[5,7],[6,3]],NAP=.25,NAPS=3;
const newHerd=()=>({n:RUNS,i:0,naps:[]});
function stampede(f){f.i++;const g=spinCells(0),is=(l,r,y)=>l.some(p=>p[0]==r&&p[1]==y);const had=f.naps.map(p=>[...p]);for(const[r,y]of had)g[r][y]={s:'W',b:1};const before=g.map(c=>[...c]);
 const free=[];for(let r=1;r<5;r++)for(let y=0;y<4;y++)if(!is(had,r,y))free.push([r,y]);const sit=shuffle(free).slice(0,pickW(SITS)[0]+(wild()?2:0));for(const[r,y]of sit)g[r][y]={s:'W',b:1};
 const nap=f.i<f.n&&f.naps.length<NAPS&&R()<NAP*(wild()?1.6:1)?sit[0]:null;if(nap)f.naps.push(nap);return{before,g,had,sit,nap,won:richer(wayWins(g,PAY),RICHRUN)}}
const K=.0222;
if(typeof module!='undefined')module.exports={RTP,K,deal,newSwim,swim,newHerd,stampede};
