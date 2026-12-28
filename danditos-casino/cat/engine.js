/* Counter Crimes rules. No page code in here, so it can be simulated on its own.
   The board is 6 wide by 5 tall, cell = y*6+x. All prizes are multiples of the bet. */
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const JP=richJP({GRAND:1000,MAXI:250,MAJOR:100,MINOR:25,MINI:10},2);
const X=6,Y=5,SIZE=X*Y,MIN=5;
const FOOD=[['shrimp',9,2],['fish',10,1.5],['cheese',11,1],['drumstick',12,.8],['tomato',13,.6],['egg',14,.5]]; // name, weight, worth
const PAYS=[.2,.3,.45,.7,1,1.5,2.2,3.2]; // cluster of 5, 6, 7 ... 12 or more, times the food's worth
const TUNE={tin:.0185,swat:.05,scale:2.4,get zoomSpins(){return wild()?9:6},get chonkSpins(){return wild()?13:8},treat:.04,creak:.25,bell:.3,get least(){return wild()?250:5}};
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const R=Math.random,int=n=>R()*n|0;
const pick=a=>{let t=0;for(const x of a)t+=x[1];let r=R()*t;for(const x of a)if((r-=x[1])<0)return x[0];return a[0][0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const FW=FOOD.map((f,i)=>[i,f[1]]),TREATS=[[.5,40],[1,30],[2,16],[3,8],[5,5],[10,1]],RICHTREATS=[[5,34],[10,30],[20,18],[50,9],[100,3],[250,.6]];
// what can appear: 0-6 food, 'W' milk wild, 'T' tin, {t:value} treat
const fresh=mode=>{const r=R();if(mode=='base'&&r<TUNE.tin)return'T';if(mode=='chonk'&&r<TUNE.treat)return{t:pick(wild()?RICHTREATS:TREATS)};return pick(mode=='zoom'?ZW:FW)};
const ZW=[[1,7],[2,11],[4,14],[5,16]]; // Zoomies has only fish, cheese, tomatoes and eggs, so about 7 spins in 10 win
// never more than one tin in a column, so each column can only bring the bonus one step closer
const next=(mode,tin)=>{const s=fresh(mode);return s=='T'&&tin?pick(FW):s};
const board=mode=>{const tin=[];return Array.from({length:SIZE},(_,i)=>{const s=next(mode,tin[i%X]);if(s=='T')tin[i%X]=1;return s})};
const NEAR=Array.from({length:SIZE},(_,i)=>{const x=i%X,y=i/X|0,a=[];if(x)a.push(i-1);if(x<X-1)a.push(i+1);if(y)a.push(i-X);if(y<Y-1)a.push(i+X);return a});
const catCells=c=>{const s=new Set();if(c)for(let y=0;y<c.n;y++)for(let x=0;x<c.n;x++)s.add((c.y+y)*X+c.x+x);return s};
function clusters(G,cat){
 const seen=new Uint8Array(SIZE),out=[];
 for(let i=0;i<SIZE;i++){const s=G[i];if(typeof s!='number'||seen[i]||cat.has(i))continue;
  const cells=[i],mine=new Set(cells);let fat=0;seen[i]=1;
  for(let k=0;k<cells.length;k++)for(const j of NEAR[cells[k]]){if(mine.has(j))continue;if(cat.has(j)){fat=1;for(const c of cat)if(!mine.has(c)){mine.add(c);cells.push(c)}}else if(G[j]===s||G[j]==='W'){mine.add(j);cells.push(j);if(G[j]===s)seen[j]=1}}
  const size=cells.length-(fat?cat.size-1:0);  // however big, the cat counts as one food
  if(size>=MIN)out.push({s,cells,size,fat,pay:PAYS[Math.min(size,12)-MIN]*FOOD[s][2]*TUNE.scale})}
 return out;
}
// food falls past the cat; new food arrives from the top
function tumble(G,gone,cat,mode){
 const N=G.slice();
 for(let x=0;x<X;x++){const slot=[],keep=[];for(let y=0;y<Y;y++){const i=y*X+x;if(!cat.has(i)){slot.push(i);if(!gone.has(i))keep.push(G[i])}}
  while(keep.length<slot.length)keep.unshift(next(mode,keep.includes('T')));slot.forEach((i,k)=>N[i]=keep[k])}
 return N;
}
// o: {mode, times, cat, marks}. Returns every tumble so the page can replay it.
function resolve(G,o){
 const steps=[],cat=catCells(o.cat);let win=0;
 for(let n=1;n<40;n++){const cl=clusters(G,cat);if(!cl.length)break;
  const gone=new Set();for(const c of cl){c.m=o.marks?Math.max(1,...c.cells.map(i=>o.marks[i])):o.mode=='base'?n*(o.times||1):c.fat?wild()?o.cat.n**3:o.cat.n:1;win+=c.pay*c.m;for(const i of c.cells)if(!cat.has(i))gone.add(i)}
  if(o.marks)for(const i of gone)o.marks[i]=print(o.marks[i],3);
  G=tumble(G,gone,cat,o.mode);steps.push({cl,gone,G,n,marks:o.marks&&o.marks.slice()})}
 return{steps,win,G};
}
const SWATS=['milk','flour','pan','pepper'];
function swat(G,kind){
 G=G.slice();const foods=[...G.keys()].filter(i=>typeof G[i]=='number');let cells=[],squash=null;
 if(kind=='milk'){const c=X*(1+int(3))+1+int(4);cells=[c,...shuffle([c-1,c+1,c-X,c+X,c-X-1,c+X+1,c-X+1,c+X-1]).slice(0,4)].filter(i=>G[i]!=='T');cells.forEach(i=>G[i]='W')}
 if(kind=='flour'){const x=int(4),y=int(3),s=pick(FW);for(let a=0;a<3;a++)for(let b=0;b<3;b++){const i=(y+a)*X+x+b;if(G[i]!=='T'){cells.push(i);G[i]=s}}}
 if(kind=='pan'){const two=shuffle([0,1,2,3,4,5]).slice(0,2);cells=foods.filter(i=>two.includes(G[i]));squash=new Set(cells);G=tumble(G,squash,new Set(),'base')}
 if(kind=='pepper'){const s=foods.map(i=>G[i]).sort((a,b)=>a-b);foods.sort((a,b)=>{const ya=a/X|0,yb=b/X|0;return ya-yb||(ya%2?b-a:a-b)}).forEach((i,k)=>G[i]=s[k]);cells=foods}
 return{G,kind,cells};
}
function deal(force={}){
 let start=board('base');
 if(force.tins){start=start.map(s=>s=='T'?0:s);shuffle([0,1,2,3,4,5]).slice(0,force.tins).forEach(x=>start[int(Y)*X+x]='T')}
 let G=start,sw=null;if(force.swat||(!force.tins&&R()<TUNE.swat)){sw=swat(G,force.swat||SWATS[int(4)]);G=sw.G}
 const r=resolve(G,{mode:'base',times:sw&&sw.kind=='pan'?5:1});
 return{start,sw,...r,tins:r.G.filter(s=>s==='T').length};
}
/* Bonus 1, Zoomies: the cat tears along two rows each spin. Paw prints stay, multiply, and wear in deeper where you win. */
const print=(n,big)=>wild()?Math.min(99,n+big*4):Math.min(CAP,n+1),CAP=5; // a cluster is multiplied by the deepest print under it
function zoomSpin(h){h.left--;const rows=shuffle([0,1,2,3,4]).slice(0,2);for(const row of rows)for(let x=0;x<X;x++){const i=row*X+x;h.marks[i]=print(h.marks[i],2)}
 const before=h.marks.slice();
 const start=board('zoom'),r=resolve(start,{mode:'zoom',marks:h.marks});h.win+=r.win;return{rows,start,marks:before,...r}}
const zoomStart=x=>({left:TUNE.zoomSpins+x,marks:Array(SIZE).fill(0),win:0});
/* Bonus 2, Big Chonk: a wild cat on the board eats treats and grows from 1x1 to 4x4. */
function chonkSpin(h){h.left--;const cat={n:h.n,x:int(X-h.n+1),y:int(Y-h.n+1)},start=board('chonk'),r=resolve(start,{mode:'chonk',cat}),cc=catCells(cat);
 const eat=[...r.G.keys()].filter(i=>r.G[i].t&&!cc.has(i)).map(i=>[i,r.G[i].t]);let grew=0;
 for(const e of eat){h.win+=e[1];h.eaten++;if(h.eaten%4==0&&h.n<4){h.n++;h.left++;grew++}}
 h.win+=r.win;return{cat,start,eat,grew,...r}}
const chonkStart=x=>({left:TUNE.chonkSpins+2*x,n:wild()?2:1,eaten:0,win:0});
/* Bonus 3, Counter Heist: shove items off the shelves until the human wakes up. */
const CASH=[[1,24],[2,24],[3,20],[4,14],[5,11],[8,8],[15,3.5],[30,1]],TIERS=[['MINI',40],['MINOR',29],['MAJOR',16],['MAXI',10],['GRAND',5]],RICHTIERS=[['MINI',10],['MINOR',18],['MAJOR',30],['MAXI',24],['GRAND',18]];
const heistStart=x=>({creaks:(wild()?4:3)+x,shoved:0,cash:0,jp:0,bells:{MINI:0,MINOR:0,MAJOR:0,MAXI:0,GRAND:0},win:0,over:false,sweep:false});
function shove(h){const r=R();let e;h.shoved++;
 if(r<(wild()?.18:TUNE.creak)){h.creaks--;e={k:'creak'}}
 else if(r<(wild()?.5:TUNE.creak+TUNE.bell)){const t=pick(wild()?RICHTIERS:TIERS);e={k:'bell',t};if(++h.bells[t]==3){h.bells[t]=0;h.jp+=JP[t];e.won=true}}
 else{const v=pick(CASH)*(wild()?16:1);h.cash+=v;e={k:'cash',v}}
 if(h.creaks<=0)h.over=true;else if(h.shoved==15){h.over=h.sweep=true;h.cash*=2}
 h.win=h.cash+h.jp;return e}
if(typeof module!='undefined')module.exports={TUNE,JP,deal,zoomStart,zoomSpin,chonkStart,chonkSpin,heistStart,shove};
