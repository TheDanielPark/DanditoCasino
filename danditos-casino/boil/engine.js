/* Boil Over rules. No page code in here, so it can be simulated on its own.
   5 reels of 3, 40 lines. Shells hold cash. Six or more, or a colored catch that boils its pot over, start the bonus:
   shells stay put and the spins reset every time one lands. All prizes are multiples of the bet.
   Pots: D blue crab (two tables), E green mussel (four spins instead of three), B red lobster (credit boost). */
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const JP=richJP({GRAND:1000,MAJOR:200,MINOR:40,MINI:15},4);
const PAY={T:[7,40,150,600],L:[8,30,100,350],D:[9,20,75,250],F:[10,15,50,200],S:[11,15,40,150],A:[13,8,25,90],K:[13,8,25,90],Q:[14,6,18,70],J:[14,6,18,70],X:[14,6,18,70]}; // weight, then 3, 4, 5 in a row
const COLORS=['D','E','B'];
// chance of a shell and of each colored catch in any cell, of a wild stack on reels 2 to 5, that a colored one boils over, that each color among six or more does, and that another color that landed joins in
const ODDS={cash:.0735,color:.014,stack:.105,pop:.0118,six:.6,join:.4,start:6};
const CASH=[[1,34],[1.5,25],[2,18],[3,10],[4,5],[5,4],[10,1],['MINI',.8],['MINOR',.2],['MAJOR',.012]]; // what a shell holds
const FILL=[0,.059,.041],LOBSTER=.2,SPINS=3,RTP=.96; // bonus: chance an empty spot fills, by number of tables; how many of those are lobsters when the red pot is on
const SHOWER=.12; // chance of a surprise credit boost on any bonus spin with the red pot on
const HITS=[[2,30],[3,34],[4,22],[5,14]],BOOST=[[1,36],[2,26],[3,12],[5,6],[10,1.5],['x2',15],['x3',3.5]]; // how many claws grab hold on each table, and what each one adds
const LINES='11111 00000 22222 01210 21012 00100 22122 12221 10001 10101 12121 01010 21212 11011 11211 01110 21112 02020 20202 00122 22100 12100 10122 02220 20002 01112 21110 00012 22210 12101 10121 00200 22022 11012 11210 02120 20102 12021 10201 00001'.split(' ');
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const least=()=>wild()?250:5; // the smallest bonus
const R=Math.random,int=n=>R()*n|0,any=a=>a[int(a.length)];
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]);
const plain=()=>({s:pickW(STRIP)[0]}),isCash=c=>c.s=='C';
function lineWin(a){const p=PAY[a[0]];if(!p)return[0,0];let n=1;while(n<5&&(a[n]===a[0]||a[n]==='W'))n++;return n>2?[p[n-2],n]:[0,0]}
const RICH=30,cash=()=>{const v=pickW(CASH)[0];return typeof v=='string'?{jp:v,v:JP[v]}:{v}};
const shell=c=>({s:'C',c:c||'P',...cash()});
/* a paid spin. pops: the pots that boil over */
function deal(force={}){
 const g=[0,1,2,3,4].map(r=>{const col=[0,1,2].map(()=>{let x=R();if(force.n)return plain();if((x-=ODDS.cash)<0)return shell();for(const c of COLORS)if((x-=ODDS.color)<0)return shell(c);return plain()});
  if(r&&R()<ODDS.stack){const o=int(5)-2;for(let y=0;y<3;y++)if(y>=o&&y<o+3)col[y]={s:'W'}}return col});
 if(force.n)shuffle([...Array(15).keys()]).slice(0,force.n).forEach((p,i)=>g[p/3|0][p%3]=shell(force.pops?.[i]));
 const got=g.flat().filter(isCash),six=got.length>=ODDS.start;let pops=force.pops||[];
 // a color can only pop if one of that color landed on this very spin
 if(!force.pops){const here=COLORS.filter(c=>got.some(x=>x.c==c));for(const c of got)if(c.c!='P'&&!pops.includes(c.c)&&R()<ODDS.pop)pops.push(c.c);
  if(six)for(const c of here)if(!pops.includes(c)&&R()<ODDS.six)pops.push(c); // six plain ones start a plain bonus
  if(pops.length)for(const c of here)if(!pops.includes(c)&&R()<ODDS.join)pops.push(c)}
 return{g,six,pops:COLORS.filter(c=>pops.includes(c))}}
/* ---------- the bonus ---------- */
function newBonus(first,pops){const b=first.map(c=>c?{v:c.v*(wild()?RICH:1),jp:c.jp}:0);if(wild())b.forEach(c=>c&&c.jp&&(c.v/=RICH));
 const add=shuffle([...b.keys()].filter(i=>!b[i])).slice(0,Math.max(0,ODDS.start-b.filter(Boolean).length));add.forEach(i=>b[i]=drop());
 const boards=pops.includes('D')?[b,b.map(c=>c&&{...c})]:[b],full=pops.includes('E')?SPINS+1:SPINS;return{pops,boards,full,left:full,played:0,add}}
const drop=()=>{const c=cash();if(wild()&&!c.jp)c.v*=RICH;return c};
// one spin: what lands on each table. Any landing puts the counter back to the top
function turn(f){f.left--;f.played++;const p=FILL[f.boards.length]*(wild()?1.35:1),land=f.boards.map(()=>[]);let red=0;
 f.boards.forEach((b,k)=>b.forEach((v,i)=>{if(v||R()>=p)return;const c=drop();if(f.pops.includes('B')&&R()<LOBSTER){c.red=1;red++}land[k].push([i,c])}));land.forEach((l,k)=>l.forEach(([i,c])=>f.boards[k][i]=c));
 if(land.some(l=>l.length))f.left=f.full;if(f.boards.every(b=>b.every(Boolean)))f.left=0;return{land,showers:red+(f.pops.includes('B')&&R()<SHOWER?1:0)}}
// credit boost: claws rain down and some grab hold of shells already on the table
function shower(f){return f.boards.flatMap((b,k)=>shuffle([...b.keys()].filter(i=>b[i])).slice(0,pickW(HITS)[0]).map(i=>{const a=pickW(BOOST)[0],was=b[i].v;b[i].v=a=='x2'?was*2:a=='x3'?was*3:was+a*(wild()?RICH:1);return{k,i,a,was,now:b[i].v}}))}
const K=1.3697; // line pay size, set by the simulator so that everything together returns RTP
if(typeof module!='undefined')module.exports={JP,PAY,ODDS,LINES,COLORS,K,RTP,least,deal,lineWin,isCash,newBonus,turn,shower};
