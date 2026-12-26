/* Rules and odds for the table games. No page code in here, so every game can be simulated on its own. */
const rand=()=>{const a=new Uint32Array(2);crypto.getRandomValues(a);return(a[0]*2097152+(a[1]>>>11))/9007199254740992}; // 0 to 1, from the browser's secure generator
const ri=n=>rand()*n|0,mix=a=>{for(let i=a.length-1;i>0;i--){const j=ri(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};

/* ---------- cards: 0-51, rank = c%13 (0 is the ace), suit = c/13|0 ---------- */
const shoe=decks=>mix(Array.from({length:52*decks},(_,i)=>i%52)),rank=c=>c%13,suit=c=>c/13|0;

/* ---------- roulette: American wheel with 0 and 00 (37 stands for 00) ---------- */
const WHEEL38=[0,28,9,26,30,11,7,20,32,17,5,22,34,15,3,24,36,13,1,37,27,10,25,29,12,8,19,31,18,6,21,33,16,4,23,35,14,2];
const RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const OUTSIDE={red:n=>RED.has(n),black:n=>n>0&&n<37&&!RED.has(n),odd:n=>n<37&&n%2==1,even:n=>n>0&&n<37&&n%2==0,low:n=>n>0&&n<19,high:n=>n>18&&n<37,d1:n=>n>0&&n<13,d2:n=>n>12&&n<25,d3:n=>n>24&&n<37,c1:n=>n>0&&n<37&&n%3==1,c2:n=>n>0&&n<37&&n%3==2,c3:n=>n>0&&n<37&&n%3==0};
const isInside=k=>k[0]=='n',insideNums=k=>k.slice(1).split('-').map(Number);
const rouletteOdds=k=>isInside(k)?36/insideNums(k).length-1:/^[dc]\d/.test(k)?2:1; // "to 1"
const rouletteWins=(k,n)=>isInside(k)?insideNums(k).includes(n):OUTSIDE[k](n);

/* ---------- baccarat: eight decks, usual third-card rules ---------- */
const bv=c=>{const r=rank(c)+1;return r>9?0:r},btotal=h=>h.reduce((s,c)=>s+bv(c),0)%10;
const BAC={player:1,banker:.95,tie:8,ppair:11,bpair:11}; // "to 1"; the banker's 5% commission is already taken off
function baccarat(draw){
 const p=[],b=[];p.push(draw());b.push(draw());p.push(draw());b.push(draw());let P=btotal(p),B=btotal(b);const natural=P>7||B>7;
 if(!natural){let t=null;if(P<6){t=draw();p.push(t);P=btotal(p)}
  const v=t==null?null:bv(t);if(v==null?B<6:B<3||B==3&&v!=8||B==4&&v>1&&v<8||B==5&&v>3&&v<8||B==6&&(v==6||v==7)){b.push(draw());B=btotal(b)}}
 return{p,b,P,B,natural,win:P>B?'player':B>P?'banker':'tie',ppair:rank(p[0])==rank(p[1]),bpair:rank(b[0])==rank(b[1])};
}
// what one bet returns, stake included; a tie hands Player and Banker bets back
const bacPays=(k,r)=>k==r.win||k=='ppair'&&r.ppair||k=='bpair'&&r.bpair?1+BAC[k]:r.win=='tie'&&(k=='player'||k=='banker')?1:0;

/* ---------- blackjack: six decks, dealer stands on all 17s, blackjack pays 3 to 2 ---------- */
const jv=c=>Math.min(10,rank(c)+1);
function hand(h){let t=0,a=0;for(const c of h){t+=jv(c);if(rank(c)==0)a++}const soft=a>0&&t+10<22;return{t:soft?t+10:t,soft}}
const isBJ=h=>h.length==2&&hand(h).t==21;
const dealerPlays=(h,draw)=>{while(hand(h).t<17)h.push(draw());return h};
const MAXHANDS=4;

/* ---------- plinko: each peg is a fair left or right. Pays back 99% ---------- */
const PLINKO={8:{low:[5.6,2.1,1.1,1,.5],medium:[13,3,1.3,.7,.4],high:[29,4,1.5,.3,.2]},12:{low:[10,3,1.6,1.4,1.1,1,.5],medium:[33,11,4,2,1.1,.6,.3],high:[170,24,8.1,2,.7,.2,.2]},16:{low:[16,9,2,1.4,1.4,1.2,1.1,1,.5],medium:[110,41,10,5,3,1.5,1,.5,.3],high:[1000,130,26,9,4,2,.2,.2,.2]}};
const slots=(rows,risk)=>{const h=PLINKO[rows][risk];return[...h,...h.slice(0,-1).reverse()]};
const plinkoPath=rows=>Array.from({length:rows},()=>rand()<.5?0:1);

/* ---------- crash: the chance of reaching any multiplier m is 97% / m ---------- */
const CRASH=.97,CRASHMAX=10000,crashPoint=()=>Math.min(CRASHMAX,Math.max(1,Math.floor(CRASH/(1-rand())*100)/100));

/* ---------- derby: six horses, a new field every race ----------
   Each horse gets a strength. The winner is drawn by strength, then second place from the rest, and so on.
   Every price is worked out from those exact chances and pays back about 90%. */
const DERBY=.9,HORSES=6;
const normal=()=>Math.sqrt(-2*Math.log(1-rand()))*Math.cos(6.283185*rand());
function field(){let w;do{w=Array.from({length:HORSES},()=>Math.exp(normal()*.72));const t=w.reduce((a,b)=>a+b);w=w.map(x=>x/t)}while(Math.max(...w)>.5||Math.min(...w)<.025);return w}
const chance=(w,o)=>{let p=1,left=1;for(const i of o){p*=w[i]/left;left-=w[i]}return p}; // this exact order at the front
function betChance(w,k){const[t,...h]=k.split('-'),a=h.map(Number),all=[...w.keys()];
 if(t=='win')return w[a[0]];if(t=='place')return w[a[0]]+all.filter(i=>i!=a[0]).reduce((s,i)=>s+chance(w,[i,a[0]]),0);
 if(t=='show'){let s=betChance(w,'place-'+a[0]);for(const i of all)for(const j of all)if(i!=j&&i!=a[0]&&j!=a[0])s+=chance(w,[i,j,a[0]]);return s}
 if(t=='quin')return chance(w,a)+chance(w,[a[1],a[0]]);return chance(w,a)} // exacta and trifecta: exact order
// what $1 pays in all, stake included
const price=(w,k)=>{const x=DERBY/betChance(w,k);return Math.max(1.02,x<10?Math.round(x*20)/20:x<100?Math.round(x*2)/2:Math.round(x))};
function race(w){const left=[...w.keys()],out=[];while(left.length){let r=rand()*left.reduce((s,i)=>s+w[i],0),k=0;while(k<left.length-1&&(r-=w[left[k]])>=0)k++;out.push(left.splice(k,1)[0])}return out}
const derbyWins=(k,o)=>{const[t,...h]=k.split('-'),a=h.map(Number);return t=='win'?o[0]==a[0]:t=='place'?o.slice(0,2).includes(a[0]):t=='show'?o.slice(0,3).includes(a[0]):t=='quin'?a.includes(o[0])&&a.includes(o[1]):a.every((x,i)=>o[i]==x)};
/* ---------- keep going or cash out: each win multiplies the bet by 1 / its chance, and the house edge is taken once ---------- */
const fix2=x=>Math.round(x*100+1e-7)/100;
// mines: 25 tiles. Pays 99% of fair odds for finding d gems with m mines
const minesPays=(m,d)=>{let x=.99;for(let i=0;i<d;i++)x*=(25-i)/(25-m-i);return fix2(x)},layMines=m=>new Set(mix([...Array(25).keys()]).slice(0,m));
// hilo: rank 0 is the ace (lowest), 12 the king. A tie wins, except that an ace can't call "lower" or a king "higher": those become "same"
const hiloWins=(r,n,up)=>up?(r?n>=r:n>0):(r<12?n<=r:n<12),hiloChance=(r,up)=>(up?(r?13-r:12):(r<12?r+1:12))/13;
const hiloPays=fair=>fix2(.99*fair);
// flip: a fair coin, up to 20 in a row. Pays 98% of fair odds
const FLIPS=20,flipPays=n=>fix2(.98*2**n);
// dragon tower: nine rows of [tiles, eggs]. Pays 98% of fair odds
const TOWER={easy:[4,3],medium:[3,2],hard:[2,1],expert:[3,1],master:[4,1]},FLOORS=9,towerPays=(k,n)=>fix2(.98*(TOWER[k][0]/TOWER[k][1])**n);
const layTower=k=>Array.from({length:FLOORS},()=>new Set(mix([...Array(TOWER[k][0]).keys()]).slice(0,TOWER[k][1])));

/* ---------- wheel: every segment is equally likely, and every setting pays back 99% ---------- */
const LOWWHEEL=[1.5,1.2,1.2,1.2,0,1.2,1.2,1.2,1.2,0],MEDWHEEL={10:[0,1.9,0,1.5,0,2,0,1.5,0,3],20:[1.5,0,2,0,2,0,2,0,1.5,0,3,0,1.8,0,2,0,2,0,2,0],30:[1.5,0,1.5,0,2,0,1.5,0,2,0,2,0,1.5,0,3,0,1.5,0,2,0,2,0,1.7,0,4,0,1.5,0,2,0],40:[2,0,3,0,2,0,1.5,0,3,0,1.5,0,1.5,0,2,0,1.5,0,3,0,1.5,0,2,0,2,0,1.6,0,2,0,1.5,0,3,0,1.5,0,2,0,1.5,0],50:[2,0,1.5,0,2,0,1.5,0,3,0,1.5,0,1.5,0,2,0,1.5,0,3,0,1.5,0,2,0,1.5,0,2,0,2,0,1.5,0,3,0,1.5,0,2,0,1.5,0,1.5,0,5,0,1.5,0,2,0,1.5,0]};
const wheelOf=(risk,n)=>risk=='low'?Array.from({length:n},(_,i)=>LOWWHEEL[i%10]):risk=='medium'?MEDWHEEL[n]:Array.from({length:n},(_,i)=>i?0:fix2(n*.99));
if(typeof module!='undefined')module.exports={rand,ri,shoe,rank,WHEEL38,RED,OUTSIDE,rouletteOdds,rouletteWins,baccarat,bacPays,hand,isBJ,jv,dealerPlays,slots,PLINKO,plinkoPath,crashPoint,field,betChance,price,race,derbyWins,HORSES,chance,minesPays,layMines,hiloWins,hiloChance,hiloPays,flipPays,TOWER,towerPays,layTower,wheelOf};
