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
/* The Claw: a 6 by 6 board where 5 or more touching plushies win and drop away. Every winning plushie charges the claw.
   One token per reel, three open the prize machine. */
const RTP=.96,PRICE={U:2,R:1.5,D:1.1,F:.8,P:.6,O:.5,Y:.4},STRIP=[['U',9],['R',11],['D',12],['F',14],['P',15],['O',16],['Y',17]];
const ODDS={token:.08},CLUMP=.1,last=[]; // neighbors in a reel often match, so groups come up more
const fresh=r=>({s:last[r]=last[r]&&R()<CLUMP?last[r]:pickW(STRIP)[0]}),board=()=>Array.from({length:6},(_,r)=>Array.from({length:6},()=>fresh(r)));
/* charge: every 10 winning plushies earn a claw move, played once the board goes quiet. The fifth is the giant plush.
   grab: takes away every one of the most common kind. swap: turns one kind into another. drop: lets go of 4 to 7 wilds. shake: tips out the two cheapest kinds */
const EACH=10,MOVES=['grab','swap','drop','shake'],kinds=g=>{const n={};g.flat().forEach(c=>PRICE[c.s]&&(n[c.s]=(n[c.s]||0)+1));return Object.entries(n).sort((a,b)=>b[1]-a[1])};
function deal(f={}){let g=board();const tokens=f.free?0:scatters(g,'E',ODDS.token,f.tokens);const first=g,steps=[];let s=0,charge=f.charge||0,queue=[],used=0,left=shuffle([...MOVES]),giant=0;
 const run=()=>{for(;;){const won=groups(g,5,c=>c&&(PRICE[c.s]||c.s=='W'));if(!won.length)return;const gone=new Set();for(const w of won){w.v=PRICE[w.s]*sizePay(w.n);s+=w.v;w.cells.forEach(([r,y])=>gone.add(r*20+y))}const was=charge;charge+=gone.size;const earned=Math.min(5,charge/EACH|0)-Math.min(5,was/EACH|0);const d=drop(g,gone,fresh);g=d.g;steps.push({t:'win',won,gone,next:d,charge,earned})}};
 run();while(used<Math.min(5,charge/EACH|0)){used++;const free=g.map((c,r)=>c.map((x,y)=>PRICE[x.s]?r*20+y:-1)).flat().filter(i=>i>=0);
  if(used==5){giant=1;for(const[size,n]of[[3,1],[2,2],[1,9]]){const cells=new Set(),boxes=[];for(let k=0,t=0;k<n&&t<80;t++){const r=int(7-size),y=int(7-size),box=[];for(let i=0;i<size;i++)for(let j=0;j<size;j++)box.push((r+i)*20+y+j);if(box.some(i=>cells.has(i)||g[i/20|0][i%20].s=='E'))continue;box.forEach(i=>cells.add(i));boxes.push([r,y]);k++}g=g.map((c,r)=>c.map((x,y)=>cells.has(r*20+y)?{s:'W'}:x));steps.push({t:'giant',size,boxes,g});run()}break}
  const m=left.pop(),K2=kinds(g);if(m=='grab'){const k=K2[0][0],gone=new Set(free.filter(i=>g[i/20|0][i%20].s==k)),d=drop(g,gone,fresh);g=d.g;steps.push({t:m,k,gone,next:d})}
  if(m=='shake'){const low=K2.map(x=>x[0]).sort((a,b)=>PRICE[a]-PRICE[b]).slice(0,2),gone=new Set(free.filter(i=>low.includes(g[i/20|0][i%20].s))),d=drop(g,gone,fresh);g=d.g;steps.push({t:m,k:low,gone,next:d})}
  if(m=='swap'){const[a,b]=[K2[1]?.[0]||K2[0][0],K2[0][0]],cells=free.filter(i=>g[i/20|0][i%20].s==a);g=g.map(c=>c.map(x=>x.s==a?{s:b}:x));steps.push({t:m,a,b,cells,g})}
  if(m=='drop'){const cells=shuffle(free).slice(0,4+int(4));g=g.map((c,r)=>c.map((x,y)=>cells.includes(r*20+y)?{s:'W'}:x));steps.push({t:m,cells,g})}run()}
 return{g:first,last:g,steps,tokens,sum:s,charge,giant}}
/* the prize machine: capsules on a belt. It's all aim: the claw drops straight down where you tap,
   and it only closes on a capsule if it covers at least NEEDS of it. Then it holds on most of the time (HOLD). A miss or a drop pays nothing */
const GRABS={3:4,4:5,5:6,6:7},NEEDS=.6,HOLD=.85,CAPS=[['cash',[[2,30],[3,26],[5,18],[8,8],[12,4],[20,2]],70],['x',[[2,60],[3,28],[5,12]],15],['plus',[[1,100]],9],['jack',null,6]],JACK=[['MINI',20,56],['MINOR',50,24],['MAJOR',100,10],['GRAND',500,3]],jackX=j=>j[1]*(wild()?12:1);
const capsule=()=>{const[t,v]=pickW(CAPS,2);if(t=='jack'){const j=pickW(JACK,2);return{t,n:j[0],v:jackX(j)}}return{t,v:pickW(v)[0]*(t=='cash'&&wild()?20:1)}};
const K=.237,PRIZE=1;
if(typeof module!='undefined')module.exports={RTP,K,PRIZE,deal,GRABS,capsule,NEEDS,HOLD};
