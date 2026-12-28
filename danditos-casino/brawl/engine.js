/* Brainrot Brawl rules. No page code in here, so it can be simulated on its own.
   5 reels of 4, 40 lines. Two bonuses:
   The fight: your fighter on reel 1, VS on reel 3 and a rival on reel 5.
   Duel spins: three duel icons, on reels 2 to 5, never more than one on a reel. All prizes are multiples of the bet. */
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const JP=richJP({GRAND:1000,MAXI:250,MAJOR:100,MINOR:30,MINI:12},8);
const PAY={P:[7,40,110,350],Z:[8,30,75,220],E:[9,22,55,160],G:[10,16,40,120],V:[11,16,40,120],A:[13,10,22,70],K:[13,10,22,70],Q:[14,8,16,50],J:[14,8,16,50],X:[14,8,16,50]}; // weight, then 3, 4, 5 in a row
const ROWS=4,LINES='00000 11111 22222 33333 01210 12321 21012 32123 01110 12221 23332 10001 21112 32223 01010 12121 23232 10101 21212 32323 00111 11222 22333 11000 22111 33222 00100 11211 22322 11011 22122 33233 01233 32100 01223 32110 12210 21123 10122 23211'.split(' ');
/* me, vs, foe: chance of each part of the fight on its reel. duel: chance of a duel icon on each reel. wake: chance that one duel icon of a paid spin draws,
   if that makes a win (three icons start the duel spins instead). In duel spins the icons come far more often and always draw */
const ODDS={me:.185,vs:.185,foe:.185,duel:.131,wake:.22,wild:.02,stack:.035},FREE={duel:.13,wild:.02,stack:.035,games:10,more:3,max:40};
const MULT=[[2,58],[3,25],[4,7],[5,5],[8,2.2],[10,1.3],[15,.5],[20,.3],[25,.15],[50,.05],[100,.015]],RICHMULT=[[5,20],[8,20],[10,20],[15,12],[20,10],[25,9],[50,6],[100,3]];
/* the fight. Both start with 100 health and trade blows until one is out. pot: what the rival's whole health bar is worth.
   Mashing the button (0 to 1) shifts the odds of winning from 45% to 55% */
const POT=[[8,30],[10,30],[12,20],[16,12],[24,6],[40,2]],LOOT=[[5,24],[8,22],[10,20],[15,12],[25,6],['MINI',11],['MINOR',4],['MAJOR',1],['MAXI',.3],['GRAND',.04]];
const HIT=[.4845,.031],RTP=.96;
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const RICH=57,RICHLINE=8.5,least=()=>wild()?250:5; // the smallest bonus
const R=Math.random,int=n=>R()*n|0,any=a=>a[int(a.length)];
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=()=>({s:pickW(STRIP)[0]});
/* one line: the first symbol that isn't wild sets what it pays. Five wilds pay as the top symbol */
function lineWin(a){let n=0,k=null;while(n<5&&(a[n]=='W'||(PAY[a[n]]&&(k??=a[n])==a[n])))n++;return n>2?[PAY[k||'P'][n-2],n]:[0,0]}
/* every winning line. duels: {reel: multiplier}; those reels are wild from top to bottom, and the multipliers of all duels on a line are added together */
function wins(g,duels={}){const out=[];for(const L of LINES){const[p,n]=lineWin(g.map((c,r)=>duels[r]?'W':c[+L[r]].s));if(!p)continue;let m=0;for(let r=0;r<n;r++)m+=duels[r]||0;out.push({L,n,pay:p/LINES.length,m:m||1})}return out}
const isDuel=c=>c.s=='D';
/* a spin. duels: the reels that draw, with both fighters' multipliers and who wins. fight: the bonus. spins: duel spins start */
function deal(force={},free){const o=free?{...ODDS,...FREE,me:0}:ODDS,g=[0,1,2,3,4].map(r=>{const c=Array.from({length:ROWS},plain);if(R()<o.stack&&r){const k=int(ROWS*2-1)-ROWS+1;for(let y=0;y<ROWS;y++)if(y>=k&&y<k+3)c[y]={s:'W'}}else if(r)for(let y=0;y<ROWS;y++)if(R()<o.wild)c[y]={s:'W'};return c}),used={};
 if(!free)[[0,'M',o.me],[2,'VS',o.vs],[4,'R',o.foe]].forEach(([r,s,p])=>{if(force.fight||!force.set&&!(force.duel>3)&&R()<p){used[r]=int(ROWS);g[r][used[r]]={s}}});
 const pd=force.set||force.fight&&!force.duel?0:o.duel,forced=force.duel?shuffle(force.fight?[1,3]:[1,2,3,4]).slice(0,force.duel):[];
 for(let r=1;r<5;r++)if(used[r]==null&&(forced.includes(r)||!force.duel&&R()<pd))g[r][int(ROWS)]={s:'D'};
 const fight=['M','VS','R'].every((s,i)=>g[i*2].some(c=>c.s==s)),icons=[0,1,2,3,4].filter(r=>g[r].some(isDuel)),spins=icons.length>2,multi=wild()&&free?RICHMULT:MULT;
 let duels=[];if(icons.length&&(free||force.wake||!spins&&R()<o.wake)){const on=free?icons:[any(icons)],w=wins(g,Object.fromEntries(on.map(r=>[r,1])));
  duels=on.filter(r=>w.some(x=>r<x.n)).map(r=>{const me=pickW(multi)[0];let foe;do foe=pickW(multi)[0];while(foe==me);const won=R()<.5;return{r,y:g[r].findIndex(isDuel),me,foe,won,m:won?me:foe}})}
 return{g,fight,icons:icons.length,spins,duels,lines:wins(g,Object.fromEntries(duels.map(d=>[d.r,d.m]))).map(w=>free&&wild()?{...w,pay:w.pay*RICHLINE}:w)}}
const newFight=()=>({me:100,foe:100,pot:pickW(POT)[0]*(wild()?RICH:1),paid:0});
/* one blow. mash: how hard the player is hitting the button, 0 to 1 */
function blow(f,mash=0){const mine=R()<HIT[0]+HIT[1]*mash,crit=R()<.12;let d=6+int(9);if(crit)d=Math.round(d*1.8);if(mine){d=Math.min(d,f.foe);f.foe-=d;const pay=f.pot*d/100;f.paid+=pay;return{mine,crit,d,pay,over:f.foe<=0}}d=Math.min(d,f.me);f.me-=d;return{mine,crit,d,pay:0,over:f.me<=0}}
const loot=()=>{const x=pickW(wild()?LOOT.map(([k,w])=>[k,typeof k=='string'?w*3:w]):LOOT)[0];return typeof x=='string'?{jp:x,v:JP[x]}:{v:x*(wild()?RICH:1)}};
const K=0.8210; // line pay size, set by the simulator so that everything together returns RTP
if(typeof module!='undefined')module.exports={JP,PAY,ODDS,FREE,LINES,K,RTP,least,deal,wins,lineWin,newFight,blow,loot,HIT};
