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
/* Kaiju vs. Chicago: 5 reels of 4, 40 lines. One egg per reel, three start the rampage. */
const RTP=.96,LINES=L40;
const PAY={B:[7,40,150,600],F:[8,30,110,400],T:[9,25,80,300],P:[10,18,60,220],D:[11,15,50,180],A:[13,8,25,100],K:[13,8,25,100],Q:[14,6,20,80],J:[14,6,20,80],X:[14,6,20,80]};
const ODDS={egg:.1,wild:.026,stomp:.035},STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=()=>({s:pickW(STRIP)[0]});
const cellAt=r=>r&&R()<ODDS.wild?{s:'W'}:plain();
// stomp: a giant foot lands on one or two reels and leaves them wild
function deal(f={}){const g=[0,1,2,3,4].map(r=>[0,1,2,3].map(()=>cellAt(r)));const eggs=scatters(g,'E',ODDS.egg,f.eggs);let stomp=[];if(!f.eggs&&eggs<3&&(f.stomp||R()<ODDS.stomp)){stomp=shuffle([1,2,3,4]).slice(0,f.stomp||(R()<.3?2:1)).sort()}
 const after=g.map((c,r)=>stomp.includes(r)?c.map(()=>({s:'W'})):c);return{g,after,stomp,eggs,won:lineWins(after,LINES,PAY)}}
/* the rampage: ten sizes of building. The kaiju eats everything his size or smaller, and what he can't eat yet stays put.
   Each meal fills his meter, a full meter makes him a size bigger, and a spin with nothing to eat costs a life */
const SIZES=[['Hot dog stand',0.3],['Corner store',0.6],['Two-flat',0.9],['Water tower',1.5],['Church',3],['Factory',6],['Hotel',12],['Office tower',30],['Skyscraper',90],['The tallest one',450]];
const NEED=[4,5,6,7,7,8,8,9,10],NEAR=[[-2,2],[-1,4],[0,5],[1,4],[2,2.2],[3,1]],LAND=.1102,LIFE=.03,MAXSPINS=30;
const newBonus=eggs=>({size:eggs-3+(wild()?1:0),meter:0,lives:3,played:0,b:Array(20).fill(null),ate:0,at:9});
function turn(f){f.played++;const land=[],bites=[];f.b.forEach((v,i)=>{if(v==null&&R()<LAND*(wild()?1.053:1)){const t=Math.max(0,Math.min(9,f.size+pickW(NEAR)[0]));f.b[i]=t;land.push([i,t])}});
 const free=[...f.b.keys()].filter(i=>f.b[i]==null);const heart=f.lives<5&&free.length&&R()<LIFE?any(free):-1;
 // nearest building first
 for(;;){const food=[...f.b.keys()].filter(i=>f.b[i]!=null&&f.b[i]<=f.size);if(!food.length)break;const far=i=>Math.hypot((i>>2)-(f.at>>2),i%4-f.at%4),i=food.sort((a,b)=>far(a)-far(b)||f.b[a]-f.b[b])[0],t=f.b[i];f.at=i;f.b[i]=null;f.ate++;f.meter++;const up=f.size<9&&f.meter>=NEED[f.size];if(up){f.size++;f.meter=0}bites.push({i,t,v:SIZES[t][1]*(wild()?2:1),up,size:f.size,meter:f.meter})}
 if(heart>=0)f.lives++;const miss=!bites.length;if(miss)f.lives--;return{land,bites,heart,miss,done:f.lives<=0||f.played>=MAXSPINS}}
const K=1.12;
if(typeof module!='undefined')module.exports={RTP,K,deal,newBonus,turn};
