/*ENGINE*/
// All prizes are multiples of the bet. tune.js reads this block and simulates it.
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const JP=richJP({GRAND:1000,MAXI:250,MAJOR:100,MINOR:25,MINI:10},4);
const RUNG={2:'MINI',3:'MINOR',5:'MAJOR',7:'MAXI',9:'GRAND'};
const SYM={C:{w:5,pay:[.5,1.5,5]},T:{w:6,pay:[.4,1,4]},P:{w:7,pay:[.3,.8,3]},F:{w:8,pay:[.2,.6,2]},S:{w:9,pay:[.2,.5,1.5]},A:{w:11,pay:[.1,.3,1]},K:{w:11,pay:[.1,.3,1]},Q:{w:12,pay:[.1,.2,.8]},J:{w:12,pay:[.1,.2,.8]},W:{w:2}};
// PORB gem rate, SIX gems that always start a bonus, WAKE chance for any gem to wake its volcano early, CHAIN one sets off another,
// STRAY share of bonus gems that belong to a sleeping volcano, POP chance such a gem wakes it, THROW gems it adds when it joins
const PORB=.09,SIX=6,WAKE=.00506,CHAIN=.2,TREMOR=.025,Q=.045,HOT=.6,SEED=5,STRAY=.16,POP=.3,THROW=2;
const VALS=[[.5,30],[1,34],[1.5,14],[2,11],[3,6],[5,3.5],[10,1.2],[20,.3]];
const R=Math.random,pick=a=>{let r=R()*a.reduce((s,x)=>s+x[1],0);return a.find(x=>(r-=x[1])<0)[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const POOL=[0,1,2,3,4].map(r=>Object.keys(SYM).filter(k=>k!='W'||(r>0&&r<4)).map(k=>[k,SYM[k].w]));
const orb=()=>({s:'O',k:R()*3|0,v:pick(VALS)});
const rcell=r=>R()<PORB?orb():{s:pick(POOL[r])};
function ways(g){
 let total=0;const hit=new Set(),won=[];
 for(const s in SYM){if(s=='W')continue;let n=0,m=1;
  while(n<5){const k=g[n].filter(c=>c.s==s||c.s=='W').length;if(!k)break;m*=k;n++}
  if(n>2){total+=m*SYM[s].pay[n-3];won.push(g.slice(0,n).flatMap((q,r)=>q.map((c,y)=>c.s==s||c.s=='W'?[r,y]:0).filter(Boolean)));for(let r=0;r<n;r++)g[r].forEach((c,y)=>(c.s==s||c.s=='W')&&hit.add(r*3+y))}}
 return{total,hit,won};
}
function deal(force={}){
 const g=[0,1,2,3,4].map(r=>[0,1,2].map(()=>rcell(r)));
 if(force.gecko){g[0][1]={s:'C'};g[1][0]={s:'W'};g[2][2]={s:'W'};g[3][1]={s:'W'}}
 const tremor=force.tremor||(!force.wake&&!force.gecko&&!force.six&&R()<TREMOR);
 if(tremor)shuffle([...Array(15).keys()]).slice(0,4).forEach(i=>g[i/3|0][i%3]=orb());
 if(force.six)shuffle([...Array(15).keys()]).slice(0,SIX).forEach(i=>g[i/3|0][i%3]=orb());
 if(force.wake)force.wake.forEach((k,n)=>g[n*2][1]={...orb(),k});
 // wake keeps its order: volcanoes woken by their own gem first, then any they set off
 const gems=g.flat().filter(c=>c.s=='O'),six=gems.length>=SIX,wake=new Set(force.wake||[]);let direct=wake.size;
 if(!force.wake){for(const c of g.flat())if(c.s=='O'&&R()<WAKE)wake.add(c.k);
  if(six&&!wake.size){const n=[0,1,2].map(k=>gems.filter(c=>c.k==k).length),top=Math.max(...n);wake.add(shuffle([0,1,2].filter(k=>n[k]==top))[0])} // the colour with the most gems
  direct=wake.size;if(direct)for(const k of[0,1,2])if(!wake.has(k)&&R()<CHAIN)wake.add(k)}
 const first=ways(g),geckos=[1,2,3].filter(r=>g[r].some((c,y)=>c.s=='W'&&first.hit.has(r*3+y)));
 const end=geckos.length?ways(g.map((col,r)=>geckos.includes(r)?col.map(()=>({s:'W'})):col)):first;
 return{g,tremor,six,wake:[...wake],direct,geckos,win:end.total,hit:end.hit,won:end.won};
}
const awake=h=>h.wake[R()*h.wake.length|0],asleep=h=>[0,1,2].filter(k=>!h.wake.includes(k));
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const RICHV=[[20,30],[40,34],[80,20],[200,9],[400,3],[1000,0.5]],gemV=()=>pick(wild()?RICHV:VALS),heatBy=()=>wild()?40:2;
// Bonus. wake: 0 Drip (second wave), 1 Zap (doubles), 2 Toast (heats neighbours)
function begin(wake,cells){
 const h={c:Array(15).fill(null),wake:[...wake],left:3,rung:0,paid:0,wave:wake.includes(0),jp:0};
 cells.forEach((c,i)=>{if(c&&c.s=='O')h.c[i]={k:wake.includes(c.k)?c.k:awake(h),v:wild()?Math.max(c.v,gemV()):c.v}}); // the board only holds gems of volcanoes that are awake
 // never start with a full reel
 for(let r=0;r<5;r++)if(h.c[r*3]&&h.c[r*3+1]&&h.c[r*3+2])h.c[r*3+1]=null;
 const free=()=>[...h.c.keys()].filter(i=>!h.c[i]&&h.c.slice((i/3|0)*3,(i/3|0)*3+3).filter(Boolean).length<2);
 h.seed=[];for(let f;h.c.filter(Boolean).length<SEED&&(f=shuffle(free())).length;){h.c[f[0]]={k:awake(h),v:gemV()};h.seed.push(f[0])}
 return h;
}
const near=i=>[...Array(15).keys()].filter(j=>j!=i&&Math.abs((j/3|0)-(i/3|0))<2&&Math.abs(j%3-i%3)<2);
function burst(h,ev){
 for(let r=0;r<5;r++){const col=[r*3,r*3+1,r*3+2];if(!col.every(i=>h.c[i])||h.rung>=9)continue;
  const sum=col.reduce((s,i)=>s+h.c[i].v,0);col.forEach(i=>h.c[i]=null);h.rung++;h.paid+=sum;
  const j=RUNG[h.rung];if(j){h.paid+=JP[j];h.jp+=JP[j]}
  ev.push({t:'burst',r,sum,rung:h.rung,j})}
}
function respin(h){
 const ev=[],land=[];h.left--;
 for(let i=0;i<15;i++)if(!h.c[i]&&R()<(wild()?.062:Q)){const z=asleep(h);h.c[i]={k:z.length&&R()<STRAY?z[R()*z.length|0]:awake(h),v:gemV()};if(h.wake.includes(2)&&R()<HOT)h.c[i].hot=true;land.push(i)}
 ev.push({t:'land',land:land.map(i=>[i,{...h.c[i]}])});
 // a gem of a sleeping volcano may wake it: its power joins in, it throws in gems and respins refill. If not, the gem changes colour
 for(const i of land){const k=h.c[i].k;if(h.wake.includes(k))continue;
  if(R()<POP){h.wake.push(k);if(k==0)h.wave=true;const add=shuffle([...h.c.keys()].filter(j=>!h.c[j])).slice(0,THROW);add.forEach(j=>h.c[j]={k,v:gemV()});ev.push({t:'join',i,k,land:add.map(j=>[j,{...h.c[j]}])})}
  else{h.c[i].k=awake(h);ev.push({t:'fizz',i,k,to:h.c[i].k})}}
 for(const i of land)if(h.c[i].hot){const to=near(i).filter(j=>h.c[j]);to.forEach(j=>h.c[j].v+=heatBy());if(to.length)ev.push({t:'heat',i,to:to.map(j=>[j,h.c[j].v])})}
 if(h.wake.includes(1)&&land.length){const a=[...h.c.keys()].filter(i=>h.c[i]&&h.c[i].v<=(wild()?2000:20)),i=a[R()*a.length|0];if(i!=null){h.c[i].v*=2;ev.push({t:'zap',i,v:h.c[i].v})}}
 if(land.length)h.left=3;
 burst(h,ev);
 if(!h.left&&h.wave&&h.rung<9){h.wave=false;h.left=2;
  const got=shuffle([...h.c.keys()].filter(i=>!h.c[i])).slice(0,1);got.forEach(i=>h.c[i]={k:0,v:gemV()});
  ev.push({t:'wave',land:got.map(i=>[i,{...h.c[i]}])});burst(h,ev)}
 h.over=!h.left||h.rung>=9;
 return ev;
}
const rest=h=>h.c.reduce((s,c)=>s+(c?c.v:0),0);
/*END*/
