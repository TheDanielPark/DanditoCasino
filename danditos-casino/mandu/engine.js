/* Mandu Pop rules. No page code in here, so it can be simulated on its own.
   5 reels of 3, 40 lines. Six or more mandu, or a colored one that pops, starts the steamer bonus. Six plain ones start it with no specials.
   There mandu stay put, and neighbors squeeze together into bigger ones. All prizes are multiples of the bet.
   Mandu: P plain, G green (instant win), R red (both steamers), B blue (repeat win). */
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const JP=richJP({GRAND:1000,MAJOR:250,MINOR:50,MINI:20},4);
const PAY={T:[7,40,150,600],L:[8,30,100,350],D:[9,20,75,250],F:[10,15,50,200],S:[11,15,40,150],A:[13,8,25,90],K:[13,8,25,90],Q:[14,6,18,70],J:[14,6,18,70],X:[14,6,18,70]}; // weight, then 3, 4, 5 in a row
const COLORS=['G','R','B'];
// base game: chance of a plain mandu and of each color in any cell, chance of a coin stack on reels 2 to 5,
// chance that a colored one pops when it lands, that each color among six or more pops, and that another color that landed joins in
const ODDS={plain:.0755,color:.0135,stack:.105,pop:.0128,six:.6,join:.4,start:6};
// bonus: chance that an empty spot fills on a spin, by number of steamers, and how often it is one of the active colors
const FILL=[0,.125,.09],TINT=.2,SPINS=5,MAXSPINS=14,RTP=.96;
// one to three spots hold a plain prize, by how many spots
const FLAT={1:[[.4,40],[.6,30],[1,18],[1.6,9],[3,3]],2:[[2,42],[3,33],[4,17],[6,8]],3:[[5,45],[7,32],[10,16],[15,7]]};
// four spots and up, in a block or a row, roll through this list: [x bet or a jackpot, weight]. Key is width x height
const ROLL={
 '4x1':[[4,40],[6,28],[8,16],[10,9],[15,4],['MINI',3]],
 '5x1':[[6,40],[8,28],[10,16],[15,9],['MINI',5],['MINOR',1]],
 '2x2':[[4,40],[6,28],[8,16],[10,9],[15,4],['MINI',3]],
 '3x2':[[8,40],[10,28],[14,16],[18,9],['MINI',5.5],['MINOR',1.5]],
 '2x3':[[8,40],[10,28],[14,16],[18,9],['MINI',5.5],['MINOR',1.5]],
 '4x2':[[12,40],[16,30],['MINI',18],[30,8],['MINOR',4]],
 '3x3':[[15,38],['MINI',28],[25,18],[35,9],['MINOR',7]],
 '5x2':[['MINI',36],[30,30],[40,17],['MINOR',14],[75,2.4],['MAJOR',.6]],
 '4x3':[[30,36],[40,30],['MINOR',22],[75,8],[100,2.9],['MAJOR',1],['GRAND',.1]],
 '5x3':[['MINOR',38],[75,32],[100,20],[150,6.5],['MAJOR',3],['GRAND',.5]]};
const SHAPES=[[5,3],[4,3],[5,2],[3,3],[4,2],[3,2],[2,3],[5,1],[2,2],[4,1],[3,1],[1,3],[2,1],[1,2],[1,1]]; // biggest first
const REPEAT=[[1,44],[2,28],[3,15],[4,8],[5,3.5],[6,1.5]];
const LINES='11111 00000 22222 01210 21012 00100 22122 12221 10001 10101 12121 01010 21212 11011 11211 01110 21112 02020 20202 00122 22100 12100 10122 02220 20002 01112 21110 00012 22210 12101 10121 00200 22022 11012 11210 02120 20102 12021 10201 00001'.split(' ');
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const RICH=18,least=()=>wild()?250:5; // the smallest bonus
const R=Math.random,int=n=>R()*n|0,any=a=>a[int(a.length)];
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]);
const plain=()=>({s:pickW(STRIP)[0]}),isMandu=c=>c.s=='M';
/* a paid spin. pops: the colors whose steamer bursts open */
function deal(force={}){
 if(force.pops)force={n:force.pops.length,c:force.pops,...force};
 const g=[0,1,2,3,4].map(r=>{const col=[0,1,2].map(()=>{let x=R();if(force.n||force.none)return plain();if((x-=ODDS.plain)<0)return{s:'M',c:'P'};for(const c of COLORS)if((x-=ODDS.color)<0)return{s:'M',c};return plain()});
  if(r&&R()<ODDS.stack){const o=int(5)-2;for(let y=0;y<3;y++)if(y>=o&&y<o+3)col[y]={s:'W'}}return col});
 if(force.n){const at=force.at||shuffle([...Array(15).keys()]);at.slice(0,force.n).forEach((p,i)=>g[p/3|0][p%3]={s:'M',c:force.c?.[i]||'P'})}
 const got=g.flat().filter(isMandu),six=got.length>=ODDS.start;let pops=force.pops||[];
 // a color can only pop if one of that color landed on this very spin
 if(!force.pops){const here=COLORS.filter(c=>got.some(x=>x.c==c));for(const c of got)if(c.c!='P'&&!pops.includes(c.c)&&R()<ODDS.pop)pops.push(c.c);
  if(six)for(const c of here)if(!pops.includes(c)&&R()<ODDS.six)pops.push(c); // six plain ones start a plain bonus
  if(pops.length)for(const c of here)if(!pops.includes(c)&&R()<ODDS.join)pops.push(c)}
 return{g,six,pops:COLORS.filter(c=>pops.includes(c))}}
function lineWin(a){const p=PAY[a[0]];if(!p)return[0,0];let n=1;while(n<5&&(a[n]===a[0]||a[n]==='W'))n++;return n>2?[p[n-2],n]:[0,0]}
/* ---------- the steamer bonus ---------- */
/* mandu are grouped into rectangles so that the biggest one is as big as it can be, then the next biggest, and so on.
   Anything left over stays single. A group keeps every color inside it */
const RECTS=[];for(const[w,h]of SHAPES)for(let r=0;r+w<=5;r++)for(let y=0;y+h<=3;y++){const ids=[];let bits=0;for(let a=0;a<w;a++)for(let c=0;c<h;c++){const i=(r+a)*3+y+c;ids.push(i);bits|=1<<i}RECTS.push({r,y,w,h,ids,bits,n:w*h})}
const LAYOUT=new Map([[0,[]]]);
function layout(bits){let best=LAYOUT.get(bits);if(best)return best;const fit=RECTS.filter(q=>(q.bits&bits)==q.bits),top=fit[0].n;
 for(const q of fit){if(q.n<top)break;const rest=[q,...layout(bits&~q.bits)];let d=0;if(best)for(let i=0;i<Math.max(rest.length,best.length)&&!d;i++)d=(rest[i]?.n||0)-(best[i]?.n||0);if(!best||d>0)best=rest}LAYOUT.set(bits,best);return best}
function group(b){let bits=0;b.forEach((v,i)=>{if(v)bits|=1<<i});return layout(bits).map(({r,y,w,h,ids})=>({r,y,w,h,ids,c:COLORS.filter(k=>ids.some(i=>b[i]==k)),key:ids.join()+ids.map(i=>b[i]).join('')}))}
const area=p=>p.w*p.h,rolls=p=>area(p)>3;
// a repeating mandu can't hold the Major or the Grand
const table=p=>{const t=rolls(p)?ROLL[p.w+'x'+p.h]:FLAT[area(p)];return p.c.includes('B')?t.filter(x=>x[0]!='MAJOR'&&x[0]!='GRAND'):t};
const value=x=>typeof x=='number'?{x:x*(wild()?RICH:1)}:{jp:x,x:JP[x]};
const prize=(p,force)=>value(force||pickW(table(p))[0]);
function newBonus(start,pops){ // start: 15 spots, each empty or a color
 const act=c=>c&&(c=='P'||pops.includes(c)?c:'P'),b=start.map(act),free=()=>shuffle([...b.keys()].filter(i=>!b[i]));
 let n=b.filter(Boolean).length;const add=free().slice(0,Math.max(0,ODDS.start-n));add.forEach(i=>b[i]='P');
 for(const c of pops)if(!b.includes(c)){const i=any([...b.keys()].filter(i=>b[i]=='P'));if(i!=null)b[i]=c}
 return{pops,boards:pops.includes('R')?[b,[...b]]:[b],left:wild()?SPINS+2:SPINS,played:0,paid:new Set(),add}}
/* one bonus spin: what lands on each steamer. A red one lands on both */
function turn(f){f.left--;f.played++;const n=f.boards.length,p=FILL[n]*(wild()?1.35:1),land=f.boards.map(()=>[]);let extra=0;
 f.boards.forEach((b,k)=>b.forEach((v,i)=>{if(v||R()>=p)return;const c=f.pops.length&&R()<TINT*Math.sqrt(f.pops.length)?any(f.pops):'P';land[k].push([i,c])}));
 const copies=[];if(n>1)land.forEach((l,k)=>l.forEach(([i,c])=>{if(c=='R'&&!f.boards[1-k][i]){const o=land[1-k].find(q=>q[0]==i);if(!o){copies.push([1-k,i]);}}}));
 land.forEach((l,k)=>l.forEach(([i,c])=>{f.boards[k][i]=c;if(c!='P')extra++}));copies.forEach(([k,i])=>f.boards[k][i]='R');
 extra=Math.min(extra,Math.max(0,MAXSPINS-f.played-f.left));f.left+=extra;if(f.boards.every(b=>b.every(Boolean)))f.left=0;return{land,copies,extra}}
// green groups that are new or have grown pay on the spot
function instants(f){const o=[];if(f.pops.includes('G'))f.boards.forEach((b,k)=>group(b).forEach(p=>{if(p.c.includes('G')&&!f.paid.has(k+p.ids.join())){f.paid.add(k+p.ids.join());o.push({k,p,...prize(p)})}}));return o}
const ending=f=>f.boards.flatMap((b,k)=>group(b).map(p=>({k,p,...prize(p)}))).sort((a,b)=>area(a.p)-area(b.p));
const repeats=()=>pickW(REPEAT)[0];
const K=1.1782; // line pay size, set by the simulator so that everything together returns RTP
if(typeof module!='undefined')module.exports={JP,PAY,ODDS,LINES,ROLL,FLAT,COLORS,REPEAT,K,RTP,least,deal,lineWin,group,area,rolls,table,value,newBonus,turn,instants,ending,repeats,pickW};
