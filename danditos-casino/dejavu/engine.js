/* Helpers every engine shares. No page code, so it can be simulated on its own. Prizes are multiples of the bet. */
const wild=()=>typeof houseMode=='number'&&houseMode>0;
const R=Math.random,int=n=>R()*n|0,any=a=>a[int(a.length)],sum=a=>a.reduce((s,x)=>s+x,0);
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
// at most one trigger symbol per reel: n reels are picked and each gets one, in a random row
const scatters=(g,s,p,n=0)=>{const on=n?shuffle([...g.keys()]).slice(0,n):[...g.keys()].filter(()=>R()<p);for(const r of on)g[r][int(g[r].length)]={s};return on.length};

/* Déjà Vu: 5 reels, 3 rows, and matching symbols on neighboring reels win from the left, in any row.
   A win pays for every symbol in it. New symbols that win stay behind as ghosts for the next 3 spins. A ghost counts like a symbol,
   but every win needs new symbols on at least 2 reels. A symbol that lands on its own ghost counts 3 times. */
const STACK=.42,RTP=.96,LIFE=3,MATCH=3,ORDER=['N','C','V','R','M','B','P','F','O','T']; // best to worst: waitress, cook, greaser, record, milkshake, burger, pie, fries, soda, toast
const PAY={N:[0,.6,1.5,5],C:[0,.45,1.1,3.6],V:[0,.38,.95,3],R:[0,.3,.75,2.3],M:[0,.26,.65,2],B:[0,.22,.55,1.7],P:[0,.19,.47,1.4],F:[0,.16,.4,1.2],O:[0,.14,.35,1.05],T:[0,.12,.3,.9]};
const STRIP=[['N',6],['C',7],['V',8],['R',10],['M',11],['B',11],['P',12],['F',12],['O',13],['T',13]],ODDS={wild:.025,clock:.093,rewind:.07};
const plain=()=>({s:pickW(STRIP)[0]}),fresh=r=>r&&r<4&&R()<ODDS.wild?{s:'W'}:plain();
// a symbol often repeats below itself
const board=()=>[0,1,2,3,4].map(r=>{const c=[];for(let y=0;y<3;y++)c.push(y&&c[y-1].s!='W'&&R()<STACK?{...c[y-1]}:fresh(r));return c});
// mem[r][y] is a ghost {s, left} or null. A cell's x says how many times it counts (only used in the loop)
function wins(g,mem){const won=[];for(const s of ORDER){let w=0,n=0,real=0,own=false;const cells=[];for(let r=0;r<5;r++){let c=0,is=0;for(let y=0;y<3;y++){const a=g[r][y],b=mem?.[r][y],A=a.s==s||a.s=='W',B=b&&(b.s==s||b.s=='W');if(!A&&!B)continue;if(A)is=1;if(A&&a.s==s||B&&b.s==s)own=true;c+=A&&B?(a.s==b.s?MATCH:2):A?a.x||1:1;cells.push([r,y,A?1:0,B?1:0])}if(!c)break;w+=c;n++;real+=is}
 if(n>2&&real>1&&own)won.push({s,n,w,v:PAY[s][n-2]*w*K,cells})}return won}
const noMem=()=>[0,1,2,3,4].map(()=>[null,null,null]);
// the ghosts after a spin: old ones fade by one spin, and new winners leave theirs
const haunt=(g,mem,won)=>{const m=mem.map(c=>c.map(q=>q&&q.left>1?{s:q.s,left:q.left-1}:null));for(const w of won)for(const[r,y,real]of w.cells)if(real)m[r][y]={s:g[r][y].s,left:LIFE};return m};
/* one spin. When nothing wins, the clock may run backwards: every symbol stays as a ghost, the reels go again, and that always wins */
function deal(f={},mem=noMem()){let g=board();const clocks=scatters(g,'E',ODDS.clock,f.clocks);let won=wins(g,mem);
 if(f.rewind)while(won.length){g=board();won=wins(g,mem)}
 let back=null;if(!won.length&&clocks<3&&(f.rewind||R()<ODDS.rewind)){const m=g.map((c,r)=>c.map((q,y)=>q.s=='E'?mem[r][y]:{s:q.s,left:1}));let h,v;do{h=board();v=wins(h,m)}while(!v.length);back={g:h,mem:m,won:v}}
 const e=back||{g,mem,won};return{g,clocks,won,back,sum:sum(e.won.map(w=>w.v)),next:haunt(e.g,e.mem,e.won)}}

/* The loop: one board, dealt once, that plays the same minute again and again. Between two loops the player changes one thing, and it stays changed */
const LOOPS=10,MAXX=6,SELVES=2,CAP=1500;
const THINGS=['coffee','juke','cat','shake','fire'],TRIES=40;
const lowest=g=>{let b=null;for(const c of g.flat())if(c.s!='W'&&(!b||ORDER.indexOf(c.s)>ORDER.indexOf(b)))b=c.s;return b};
const minute=h=>{const won=wins(h.g);return{won,v:Math.min(CAP,sum(won.map(w=>w.v)))*(wild()?RICH:1)}};
function newLoop(){let g,h;do{g=[0,1,2,3,4].map(r=>[0,1,2].map(()=>({s:pickW(STRIP)[0],x:1})));h={g,at:1,of:LOOPS,selves:0,did:[]};const v=sum(wins(g).map(w=>w.v))/K;if(v>=.2&&v<=1.2)break}while(1);return h}
const copy=h=>({...h,g:h.g.map(c=>c.map(q=>({...q}))),did:[...h.did]});
// what a thing does to the win on average, from a few tries on a copy of the board
const gain=(h,k)=>{let s=0;for(let i=0;i<TRIES;i++){const c=copy(h);change(c,k);s+=sum(wins(c.g).map(w=>w.v))}return s/TRIES};
/* three different things to choose from. They are picked to be about equally good at that moment, so every choice is a fair one */
const offers=h=>{const left=new Set(h.g.flat().filter(c=>c.s!='W').map(c=>c.s)).size;const a=THINGS.filter(k=>k!='coffee'||left)
 .filter(k=>k!='juke'&&k!='fire'||left>2).map(k=>[k,gain(h,k)]).sort((x,y)=>x[1]-y[1]);const now=sum(wins(h.g).map(w=>w.v))*1.05;while(a.length>3&&a[0][1]<now)a.shift(); // leave out whatever would hardly help
 let b=0,least=1e9;for(let i=0;i+2<a.length;i++){const d=a[i+2][1]/(a[i][1]||1);if(d<least){least=d;b=i}}
 const o=shuffle(a.slice(b,b+3).map(x=>x[0]));if(h.selves<SELVES&&h.at>2&&h.at<7&&R()<.3)o[int(o.length)]='self';return o};
/* does one thing to the board. Returns what changed: cells [reel,row] in the order they change */
function change(h,k){const g=h.g,all=[];for(let r=0;r<5;r++)for(let y=0;y<3;y++)all.push([r,y]);h.did.push(k);h.at++;const at=([r,y])=>g[r][y],hot=new Set(wins(g).flatMap(w=>w.cells.map(c=>c[0]*3+c[1]))),paid=([r,y])=>hot.has(r*3+y); // spots that are winning now
 if(k=='coffee'){const c=shuffle(all.filter(p=>at(p).s!='W')).slice(0,R()<.12?2:1);for(const p of c)at(p).s='W';return{k,cells:c}}
 if(k=='shake'){const c=shuffle(all.filter(p=>at(p).x<MAXX)).sort((a,b)=>paid(b)-paid(a)).slice(0,3);for(const p of c)at(p).x=Math.min(MAXX,at(p).x+2);return{k,cells:c}}
 if(k=='cat'){const n=[0,1,2].map(y=>[0,1,2,3,4].filter(r=>paid([r,y])&&g[r][y].x<MAXX).length+R()),y=n.indexOf(Math.max(...n)),c=[0,1,2,3,4].map(r=>[r,y]);for(const p of c)at(p).x=Math.min(MAXX,at(p).x+2);return{k,cells:c,row:y}}
 if(k=='juke'){const have=[...new Set(all.map(p=>at(p).s))].filter(s=>s!='W').sort((a,b)=>ORDER.indexOf(a)-ORDER.indexOf(b)),i=1+int(have.length-1),from=have[i],to=have[i-1],c=all.filter(p=>at(p).s==from);for(const p of c)at(p).s=to;return{k,cells:c,from,to}}
 if(k=='fire'){const from=lowest(g),i=ORDER.indexOf(from),c=all.filter(p=>at(p).s==from),to=c.map(p=>at(p).s=R()<.1?'W':any(ORDER.slice(Math.max(0,i-5),i))??'W');return{k,cells:c,from,to}}
 h.selves++;h.of++;return{k,cells:[]}}
const K=.25,RICH=18;
if(typeof module!='undefined')module.exports={deal,noMem,newLoop,offers,change,minute,wins,LOOPS};
