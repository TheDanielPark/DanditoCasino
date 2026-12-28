/* Hoi An Pearls rules. No page code in here, so it can be simulated on its own.
   5 reels of 3, 50 lines. Colored pearls fly into three jars, and any of them can break its jar open and start the bonus.
   There coins stay put and the spins go back to three whenever something lands. All prizes are multiples of the bet.
   Jars: G green (boost), B blue (collect), W white (jackpots, on 6 rows). */
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const JP=richJP({GRAND:1500,MAJOR:500,MAXI:100,MINOR:30,MINI:12},2);
const PAY={T:[7,40,150,600],L:[8,30,100,350],D:[9,20,75,250],F:[10,15,50,200],S:[11,15,40,150],A:[13,8,25,90],K:[13,8,25,90],Q:[14,6,18,70],J:[14,6,18,70],X:[14,6,18,70]}; // weight, then 3, 4, 5 in a row
const COLORS=['G','B','W'];
// chance of each pearl in any cell, of a wild stack on reels 2 to 5, that a pearl breaks its jar, and that another jar goes too if its color landed as well
const ODDS={pearl:.026,stack:.105,pop:.0097,join:.4,start:6};
const CASH=[[.25,26],[.5,30],[.75,16],[1,14],[1.5,7],[2,4.5],[3,2],[5,.5]];
// bonus: by number of rows, chance an empty spot gets a coin, and that a spin brings each kind of pearl
const FILL={3:.08,6:.036},PEARL={3:{G:.27,B:.16},6:{G:.17,B:.07,W:.27}},SPINS=3,SEED={3:5,6:6},MAXPLAYED=40,RTP=.96;
const BOOST=[[.25,38],[.5,30],[.75,14],[1,11],[2,5],[3,2]],WIDE=.35; // what a green pearl adds to each coin in its section, and how often that is all five reels instead of three
const NAMES=[['MINI',46],['MINOR',29],['MAXI',16],['MAJOR',6],['GRAND',3]]; // which jackpot a white pearl goes under. Three under one name win it
const LINES='11111 00000 22222 01210 21012 00100 22122 12221 10001 10101 12121 01010 21212 11011 11211 01110 21112 02020 20202 00122 22100 12100 10122 02220 20002 01112 21110 00012 22210 12101 10121 00200 22022 11012 11210 02120 20102 12021 10201 00001 20101 02121 11100 11122 00111 22111 12210 10012 21101 01121'.split(' ');
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const least=()=>wild()?250:5; // the smallest bonus
const R=Math.random,int=n=>R()*n|0,any=a=>a[int(a.length)];
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]);
const plain=()=>({s:pickW(STRIP)[0]}),isCash=c=>c.s=='C';
function lineWin(a){const p=PAY[a[0]];if(!p)return[0,0];let n=1;while(n<5&&(a[n]===a[0]||a[n]==='W'))n++;return n>2?[p[n-2],n]:[0,0]}
const RICH=9,coin=()=>({v:pickW(CASH)[0]*(wild()?RICH:1)});
/* a paid spin. pops: the jars that break */
function deal(force={}){
 const g=[0,1,2,3,4].map(r=>{const col=[0,1,2].map(()=>{let x=R();if(force.n||force.pops)return plain();for(const c of COLORS)if((x-=ODDS.pearl)<0)return{s:'C',c};return plain()});
  if(r&&R()<ODDS.stack){const o=int(5)-2;for(let y=0;y<3;y++)if(y>=o&&y<o+3)col[y]={s:'W'}}return col});
 if(force.n||force.pops)shuffle([...Array(15).keys()]).slice(0,force.n||force.pops.length).forEach((p,i)=>g[p/3|0][p%3]={s:'C',c:force.pops?.[i]||any(COLORS)});
 const got=g.flat().filter(isCash),six=got.length>=ODDS.start;let pops=force.pops||[];
 // a color can only pop if one of that color landed on this very spin
 if(!force.pops){const here=COLORS.filter(c=>got.some(x=>x.c==c));for(const c of got)if(c.c!='P'&&!pops.includes(c.c)&&R()<ODDS.pop)pops.push(c.c);
  if(six&&!pops.length)pops.push(any(got).c);
  if(pops.length)for(const c of here)if(!pops.includes(c)&&R()<ODDS.join)pops.push(c)}
 return{g,six,pops:COLORS.filter(c=>pops.includes(c))}}
/* ---------- the bonus ---------- */
function newBonus(pops){const rows=pops.includes('W')?6:3,b=Array(5*rows).fill(0);shuffle([...b.keys()]).slice(0,SEED[rows]+(wild()?2:0)).forEach(i=>b[i]=coin());
 return{pops,rows,b,left:SPINS,played:0,meters:Object.fromEntries(NAMES.map(n=>[n[0],0])),won:[],once:new Set()}}
/* one spin: coins and pearls land. Then green boosts its section, white fills a jackpot, and blue collects last so it gathers the boosted coins */
function turn(f){f.left--;f.played++;const p=FILL[f.rows]*(wild()?1.3:1),coins=[],pearls=[];f.b.forEach((v,i)=>{if(!v&&R()<p)coins.push([i,coin()])});
 const empty=shuffle([...f.b.keys()].filter(i=>!f.b[i]&&!coins.some(c=>c[0]==i)));for(const c of ['G','W','B'])if(f.pops.includes(c)&&empty.length&&R()<PEARL[f.rows][c]*(wild()?1.3:1))pearls.push({i:empty.pop(),c});
 coins.forEach(([i,c])=>f.b[i]=c);
 for(const q of pearls){if(q.c=='G'){const r=q.i/f.rows|0,all=R()<WIDE,a=all?0:Math.max(0,Math.min(2,r-1));q.from=a;q.to=all?4:a+2;q.add=pickW(BOOST)[0]*(wild()?RICH:1);q.hits=[...f.b.keys()].filter(i=>f.b[i]&&(i/f.rows|0)>=q.from&&(i/f.rows|0)<=q.to);q.hits.forEach(i=>f.b[i].v+=q.add)}
  if(q.c=='W'){const open=NAMES.filter(n=>!f.once.has(n[0])),n=pickW(open)[0];q.name=n;q.at=f.meters[n]++;if(f.meters[n]==3){f.meters[n]=0;q.win=JP[n];if(n=='MAJOR'||n=='GRAND')f.once.add(n)}}
  // a blue pearl adds up every coin on the board and stays as a coin worth that whole total, so the next collect takes it too
  if(q.c=='B'){q.sum=f.b.reduce((s,c)=>s+(c?c.v:0),0);q.coin=f.b[q.i]={v:q.sum}}}
 if(coins.length||pearls.length)f.left=SPINS;const full=f.b.every(Boolean);if(full||f.played>=MAXPLAYED)f.left=0;
 return{coins,pearls,full:full&&f.rows>3&&!f.once.has('GRAND')}}
const K=1.0834; // line pay size, set by the simulator so that everything together returns RTP
if(typeof module!='undefined')module.exports={JP,PAY,ODDS,LINES,COLORS,K,RTP,least,deal,lineWin,isCash,newBonus,turn};
