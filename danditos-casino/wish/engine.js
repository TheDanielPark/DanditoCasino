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
/* Wishfall: 5 reels of 4, 40 lines. Shooting stars come in three colors, at most one per reel. Four or more always start the bonus,
   and fewer can start it at random, but only with the power of a color that landed: ice = star shower, violet = mystery, fire = hot zone.
   The bonus is a board of 8 rows with the bottom 4 open. Stars stick, and enough of them on open rows unlock the next row up. */
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const RTP=.96,RICH=14,LINES=L40,JP=richJP({GRAND:1000,MAJOR:100,MINOR:25,MINI:10},8);
const PAY={T:[6,25,100,400],R:[7,20,80,300],S:[8,15,60,220],O:[9,12,45,160],L:[10,8,28,100],B:[10,8,28,100],A:[12,5,18,70],K:[12,5,18,70],Q:[13,4,12,50],J:[13,4,12,50]};
const STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=()=>({s:pickW(STRIP)[0]});
const ODDS={star:.15,wild:.03,luck:.0135,join:.3},TYPES=['ice','vio','fire'];
const COLS5=5,ALL=8,OPEN=4,NEED=[8,12,16,20],SPINS=3,MAXSPINS=60;
const LAND=[.042,.042,.042,.042,.026,.022,.019,.016],LOCKED=.008,SHOWER=.095,HOT=.27,MYST=.2;
const DROPS=[[1,18],[2,30],[3,25],[4,14],[5,7],[6,4],[7,2]],AREA=[['2x2',58],['3x3',27],['both',10],['4x4',5]],HEAT=[[.5,30],[.8,26],[1,20],[2,15],[4,7],[8,2]];
// what a star is worth, × bet, by row counted from the bottom. Higher rows carry more
const LOWV=[[1,34],[1.5,24],[2,15],[3,10],[5,4.5],[8,2],[15,.6],[40,.08],['MINI',.6],['MINOR',.06]],
 VALUES=[LOWV,LOWV,LOWV,LOWV,[[1.5,28],[2,25],[3,19],[5,12],[8,7],[15,2.5],[40,.3],['MINI',2],['MINOR',.25]],[[2,26],[3,25],[5,20],[8,13],[12,7],[25,2.5],[50,.5],['MINI',3],['MINOR',.7],['MAJOR',.06]],
 [[3,26],[5,24],[8,19],[10,12],[20,8],[40,3],['MINI',4],['MINOR',1.5],['MAJOR',.15]],[[10,30],[15,25],[25,18],[40,10],[75,3],['MINI',6],['MINOR',4],['MAJOR',.8],['GRAND',.08]]];
// the mystery: one spin at the very end decides every question mark
const MYSTERY=[[5,30],[8,24],["MINI",19],[15,13],["MINOR",6],[50,2.5],['MAJOR',.3],[100,.2],['GRAND',.02]];
const rich=()=>wild()?RICH:1,worth=k=>JP[k]||k*rich();
const star=(row,t='gold')=>{const k=t=='vio'?0:pickW(VALUES[row])[0];return{t,k,v:t=='vio'?0:worth(k),jp:JP[k]?k:'',plus:0}};
function deal(f={}){const g=[0,1,2,3,4].map(r=>[0,1,2,3].map(()=>r&&R()<ODDS.wild?{s:'W'}:plain()));const on=f.stars?shuffle([0,1,2,3,4]).slice(0,f.stars):f.none?[]:[0,1,2,3,4].filter(()=>R()<ODDS.star);
 const got=on.map((r,i)=>{const y=int(4),t=f.types?f.types[i%f.types.length]:any(TYPES);g[r][y]={s:'E',st:star(3-y,t)};return{r,y,t}});
 const sure=got.length>3,go=sure||got.length&&(f.luck||R()<ODDS.luck);let power=[];if(go){const here=TYPES.filter(t=>got.some(c=>c.t==t)),first=any(got).t;power=sure||f.types?here:here.filter(t=>t==first||R()<ODDS.join)}
 return{g,got,n:got.length,sure,go,power,won:lineWins(g,LINES,PAY)}}
/* ---------- the bonus. b[col][row], row 0 at the bottom ---------- */
function newSky(d){const b=[0,1,2,3,4].map(()=>Array(ALL).fill(null));for(const{r,y}of d.got){const c=d.g[r][y].st;b[r][3-y]={...c,t:c.t=='vio'&&d.power.includes('vio')?'vio':'gold'};if(c.t=='vio'&&!d.power.includes('vio'))b[r][3-y]=star(3-y)}
 const fill=[];while(b.flat().filter(Boolean).length<4){const r=int(5),y=int(4);if(!b[r][y]){b[r][y]=star(y);fill.push([r,y])}}
 return{b,fill,power:d.power,open:OPEN,left:SPINS,played:0}}
const held=f=>f.b.reduce((n,c)=>n+c.slice(0,f.open).filter(Boolean).length,0);
/* one spin, as a list of things that happen in order */
function skySpin(f){f.left--;f.played++;const ev=[],up=wild()?1.25:1,empty=(top=ALL)=>{const o=[];f.b.forEach((c,r)=>c.forEach((x,y)=>!x&&y<top&&o.push([r,y])));return o};
 const kind=()=>f.power.includes('vio')&&R()<MYST?'vio':'gold';
 const unlock=()=>{while(f.open<ALL&&held(f)>=NEED[f.open-OPEN]){f.open++;ev.push({e:'open',row:f.open-1,held:held(f)})}};
 const land=[];for(const[r,y]of empty())if(R()<(y<f.open?LAND[y]:LOCKED)*up){land.push([r,y,{...(f.b[r][y]=star(y,kind()))}])}ev.push({e:'land',cells:land});let hit=land.some(([,y])=>y<f.open);unlock();
 if(f.power.includes('ice')&&R()<SHOWER*up){const n=pickW(DROPS)[0],low=shuffle(empty(f.open)),high=shuffle(empty().filter(([,y])=>y>=f.open)),c=[];for(let i=0;i<n;i++){const p=(i&&R()<.25&&high.length?high:low).pop();if(p){c.push([...p,{...(f.b[p[0]][p[1]]=star(p[1],'ice'))}])}}if(c.length){ev.push({e:'shower',cells:c});hit=hit||c.some(([,y])=>y<f.open);unlock()}}
 if(f.power.includes('fire')&&R()<HOT*up){const kinds={'2x2':[2],'3x3':[3],both:[3,2],'4x4':[4]}[pickW(AREA)[0]],inc=pickW(HEAT)[0]*rich(),zones=[],on=new Map();
  for(const n of kinds){let best=null;for(let i=0;i<6;i++){const r=int(6-n),y=int(f.open-n+1),c=[];for(let a=0;a<n;a++)for(let q=0;q<n;q++)if(f.b[r+a][y+q])c.push([r+a,y+q]);if(!best||c.length>best.c.length)best={r,y,n,c}}if(best.c.length){zones.push(best);best.c.forEach(p=>on.set(p+'',p))}}
  if(on.size){for(const[r,y]of on.values()){const c=f.b[r][y];c.plus+=inc;c.hot=1}ev.push({e:'hot',zones,inc,cells:[...on.values()]})}}
 if(hit)f.left=SPINS;if(f.played>=MAXSPINS||!empty().length)f.left=0;return ev}
const spinMystery=()=>{const i=MYSTERY.indexOf(pickW(MYSTERY)),k=MYSTERY[i][0];return{k,v:worth(k),jp:JP[k]?k:''}};
// only stars on open rows pay
const payout=(f,m)=>{const o=[];for(let y=0;y<f.open;y++)f.b.forEach((c,r)=>{const x=c[y];if(x)o.push({r,y,v:(x.t=='vio'?m.v:x.v)+x.plus})});return o};
const K=2.42;
if(typeof module!='undefined')module.exports={RTP,K,JP,deal,newSky,skySpin,held,payout,spinMystery,OPEN};
