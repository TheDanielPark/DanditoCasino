/* Fetch, Sydney! rules. No page code in here, so it can be simulated on its own.
   5 reels of 3, 30 lines. A prize board sits above the reels: 5 jackpots and 6 cash prizes, each with a boost.
   All prizes are multiples of the bet. */
const JP={GRAND:1000,MAXI:250,MAJOR:100,MINOR:25,MINI:10};
// the board, top to bottom: [name, x bet, how often Sydney picks it, how often a treat boosts it, highest boost]
const BOARD=[['GRAND',1000,.002,3,5],['MAXI',250,.015,5,5],['MAJOR',100,.07,7,5],['MINOR',25,.42,10,5],['MINI',10,1.8,12,10],['',5,3.2,12,10],['',3,6,12,10],['',2,10,12,10],['',1,22,10,10],['',.6,30,9,10],['',.4,28,8,10]];
const JACK=[['GRAND',.08],['MAXI',.5],['MAJOR',3],['MINOR',19],['MINI',77.42]]; // what a gold Sydney brings back
const PAY={C:[5,40,150,600],R:[6,30,100,400],H:[7,25,80,300],S:[8,20,60,200],B:[9,15,50,150],A:[11,10,30,100],K:[11,10,30,100],Q:[13,5,20,75],J:[13,5,20,75]}; // weight, then 3, 4, 5 in a row
const WILDW=3;
/* chances. dog: a Sydney in any cell. F fetch and T treat: per spin on reels 1 and 5. O wheel: per spin on reels 1, 3 and 5 */
const ODDS={base:{dog:.054,F:[.067,.067],T:[.045,.065],O:.185},free:{dog:.083,F:[.25,.25],T:[.08,.12],O:.1},rich:{dog:0.135,F:[.42,.42],T:[.22,.28],O:.12}};
const DOGS=[['blue',64.5],['green',17],['purple',16],['gold',2.5]];
const RAIN=[[2,50],[3,30],[4,14],[5,6]],UP=[[1,50],[2,28],[3,13],[4,6],[5,3]],METER=[[1,75],[2,25]],METERMAX=5;
const WHEEL=[['treat',12],['free',5,28],['treat',12],['free',10,9],['treat',12],['free',8,18],['treat',12],['GRAND',0,.12],['treat',12],['free',12,5]]; // five treats, four sets of free games and the Grand
const RICHWHEEL={1:10,3:20,5:18,7:1.5,9:30}; // how often each set of games and the Grand come up with richer bonuses, by slice
const WHEELBOOST=3,MAXFREE=60,RTP=.96;
const LINES='11111 00000 22222 01210 21012 00100 22122 12221 10001 10101 12121 01010 21212 11011 11211 01110 21112 02020 20202 00122 22100 12100 10122 02220 20002 01112 21110 00012 22210 12101'.split(' ');
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const R=Math.random,int=n=>R()*n|0;
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const freeGames=s=>s[1]*(wild()?2:1);
const least=()=>wild()?250:5; // the smallest bonus
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const STRIP=[0,1,2,3,4].map(r=>[...Object.entries(PAY).map(([k,v])=>[k,v[0]]),...(r>0&&r<4?[['W',WILDW]]:[])]);
const plain=r=>({s:pickW(STRIP[r])[0]});
const dog=()=>({s:'D',c:pickW(DOGS)[0]});
function deal(mode='base',force={}){
 const o=ODDS[mode=='free'&&wild()?'rich':mode],g=[0,1,2,3,4].map(r=>[0,1,2].map(()=>R()<o.dog?dog():plain(r)));
 const put=(r,s)=>{const f=[0,1,2].filter(y=>!'FTO'.includes(g[r][y].s));if(f.length)g[r][f[int(f.length)]]={s}};
 [0,4].forEach((r,n)=>{if(force.F?force.F>n:R()<o.F[n])put(r,'F');if(force.T||R()<o.T[n])put(r,'T')});
 [0,2,4].forEach((r,n)=>{if(force.O?force.O>n:R()<o.O)put(r,'O')});
 if(force.dogs)force.dogs.forEach((c,n)=>{g[1+n%3][n/3|0]={s:'D',c}});
 return g;
}
function lineWin(a){const p=PAY[a[0]];if(!p)return[0,0];let n=1;while(n<5&&(a[n]===a[0]||a[n]==='W'))n++;return n>2?[p[n-2],n]:[0,0]}
/* ---------- the board ---------- */
// one treat: a random prize gains 1 to 5 more, up to its limit
function boost(m,bonus){const rich=bonus&&wild(),top=i=>BOARD[i][4]*(rich?4:1),open=BOARD.map((b,i)=>[i,b[3]]).filter(([i])=>m[i]<top(i));if(!open.length)return null;const i=pickW(open)[0],up=Math.min(top(i)-m[i],pickW(UP)[0]*(rich?4:1));m[i]+=up;return{i,up,to:m[i]}}
// a fresh board starts with two or three small boosts, never on the three smallest prizes
function fresh(){const m=BOARD.map(()=>1);shuffle([1,2,3,4,5,6,7]).slice(0,2+int(2)).forEach(i=>m[i]=2+int(2));return m}
const ORDER={green:0,blue:1,purple:2,gold:3};
/* Fetch: every Sydney goes once for each FETCH! on the reels.
   green raises the meter first (it multiplies every prize in this fetch) and brings one prize, blue one, purple 2 to 5, gold a jackpot */
function fetchPlan(g,m){
 const F=g.flat().filter(c=>c.s=='F').length,dogs=[];g.forEach((col,r)=>col.forEach((c,y)=>c.s=='D'&&dogs.push({r,y,c:c.c})));if(!F||!dogs.length)return null;
 dogs.sort((a,b)=>ORDER[a.c]-ORDER[b.c]||a.r-b.r);let meter=1,win=0;const steps=[];
 for(let n=0;n<F;n++)for(const d of dogs){let up=0;if(d.c=='green'&&meter<METERMAX){up=Math.min(METERMAX-meter,pickW(METER)[0]);meter+=up}
  const k=d.c=='purple'?pickW(RAIN)[0]:1,got=[];for(let j=0;j<k;j++){const name=d.c=='gold'&&pickJ(),x=name?BOARD.findIndex(b=>b[0]==name):BOARD.indexOf(pickW(BOARD,2)),v=BOARD[x][1]*m[x]*meter;win+=v;got.push({i:x,m:m[x],meter,v})}
  steps.push({...d,round:n,up,meter,got})}
 return{F,dogs:dogs.length,steps,win,meter};
}
const pickJ=()=>pickW(JACK)[0];
// one wheel visit: treat slices boost the board and spin again; it ends on free games or the Grand
function wheelPlan(m,force){const used=new Set(),spins=[];for(;;){let at=force!=null?force:-1;if(at<0){const o=WHEEL.map((s,i)=>[i,s[0]=='treat'?s[1]:wild()?RICHWHEEL[i]:s[2]]).filter(([i])=>!used.has(i));at=pickW(o)[0]}force=null;const s=WHEEL[at];
 if(s[0]=='treat'){used.add(at);spins.push({at,k:'treat',ups:[0,0,0].slice(0,WHEELBOOST).map(()=>boost(m,true)).filter(Boolean)});continue}
 spins.push(s[0]=='free'?{at,k:'free',n:freeGames(s)}:{at,k:'GRAND',v:JP.GRAND*m[0]});return spins}}
const countSym=(g,s)=>g.flat().filter(c=>c.s==s).length;
// average line pay for one unit of K, worked out exactly
function lineEV(mode){const o=ODDS[mode],D=[0,1,2,3,4].map(r=>{const w=STRIP[r].reduce((s,x)=>s+x[1],0);let sp=0;if(r==0||r==4)sp+=(o.F[r/4]+o.T[r/4])/3;if(r%2==0)sp+=o.O/3;const f=(1-o.dog)*(1-sp);return STRIP[r].map(([k,x])=>[k,f*x/w])});
 let ev=0;for(const k in PAY){const p=PAY[k],h=r=>D[r].reduce((s,[q,x])=>s+(q==k||q=='W'?x:0),0),a=D[0].find(x=>x[0]==k)[1]*h(1)*h(2);ev+=a*(1-h(3))*p[1]+a*h(3)*(1-h(4))*p[2]+a*h(3)*h(4)*p[3]}return ev}
const K=.8315; // line pay size, set by the simulator so that everything together returns RTP
if(typeof module!='undefined')module.exports={BOARD,JACK,JP,WHEEL,DOGS,RAIN,METER,METERMAX,ODDS,LINES,K,RTP,MAXFREE,least,deal,lineWin,boost,fresh,fetchPlan,wheelPlan,count:countSym,lineEV,pickW};
