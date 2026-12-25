/* Casa Pique rules. No page code in here, so it can be simulated on its own.
   5 reels of 3 (243 ways) or, in the big features, 5 reels of 6 (7,776 ways). All prizes are multiples of the bet.
   Pavas (straw hats) build houses during a feature: 1 bohío, 2 casita, 3 hacienda, 4 palacio. */
const JP={SUPER:7500,GRAND:5000,MAJOR:1000,MINOR:100,MINI:20};
// weight on the reels, then what 3, 4 and 5 in a row pay for each way
const PAY={M:[7,.5,1.5,5],G:[8,.4,1,3],P:[9,.3,.7,2],T:[10,.2,.5,1.4],C:[11,.15,.35,1],A:[12,.1,.22,.6],K:[12,.1,.22,.6],Q:[12,.1,.2,.5],J:[12,.1,.2,.5]};
const WILDW=4,CHOSEN=['M','G','P','T','C']; // each spin one of these is chosen and shows up more often
// pique: chance of a bottle on each reel, never more than one
const ODDS={hat:.123,pique:.0885,gold:.086,chosen:.17};
// chance of a pava in any cell of a feature, by kind; the second number is for the 6-row version
const HATS={free:[.108],salsa:[.085,.05],mega:[.1,.05],haci:[.035,.024],pal:[0,.014]},DOUBLE=.18;
const GAMES=6,MORE=3,MAXGAMES=30,FULL=10,RTP=.96;
// what each house is hiding: [x bet or a jackpot, weight]
const PRIZE=[,
 [[.25,38],[.5,34],[.75,16],[1,12]],
 [[1,40],[1.5,24],[2,17],[3,11],[5,6],['MINI',1.5],['MINOR',.08]],
 [[5,44],[6,20],[8,13],[10,9],[15,5],[25,2.6],[50,.8],[150,.15],['MINI',3],['MINOR',.35],['MAJOR',.02],['GRAND',.0015],['WHEEL',3]],
 [[15,46],[20,25],[25,13],[40,7],[75,2.5],[150,.7],['MINOR',1.6],['MAJOR',.08],['GRAND',.006]]];
// the two wheels: [prize, weight]. Slices are not equally likely
const WHEELS=[,
 [['salsa',17],['MINI',7],['haci',9],['mega',15],['UP',5],['MINOR',1.6],['salsa',17],['MAJOR',.2],['haci',9],['mega',15],['UP',5],['GRAND',.015]],
 [['salsa',17],['MAJOR',1.6],['mega',16],['pal',10],['GRAND',.2],['haci',11],['salsa',17],['SUPER',.1],['mega',16],['haci',11]]];
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const RICH=8,least=()=>wild()?100:5; // the smallest bonus
const R=Math.random,int=n=>R()*n|0,any=a=>a[int(a.length)];
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const STRIP=[0,1,2,3,4].map(r=>[...Object.entries(PAY).map(([k,v])=>[k,v[0]]),...(r>0&&r<4?[['W',WILDW]]:[])]);
const plain=r=>({s:pickW(STRIP[r])[0]});
/* a spin. feat is the feature being played, or nothing for a paid spin */
function deal(feat,force={}){
 const rows=feat?feat.rows:3,ch=any(CHOSEN),big=rows>3;let ph=feat?HATS[feat.kind][big?1:0]:ODDS.hat;if(feat&&wild())ph*=1.3;
 const g=[0,1,2,3,4].map(r=>Array.from({length:rows},()=>{let x=R();if((x-=ph)<0)return{s:'H',n:big&&feat.kind!='pal'&&R()<DOUBLE?2:1};if((x-=ODDS.chosen)<0)return{s:ch};return plain(r)}));
 if(!feat)for(const c of g)if(R()<ODDS.pique){const o=[0,1,2].filter(y=>c[y].s!='H');if(o.length)c[any(o)]={s:'S'}}
 if(force.hats||force.pique){g.forEach((c,r)=>c.forEach((x,y)=>{if('HS'.includes(x.s))c[y]=plain(r)}));const at=shuffle([...Array(5*rows).keys()]);
  for(let i=force.hats||0;i--;){const p=at.pop();g[p/rows|0][p%rows]={s:'H',n:1}}
  if(force.pique){for(const r of shuffle([0,1,2,3]).slice(0,force.pique-(force.gold?1:0))){const free=[...Array(rows).keys()].filter(y=>g[r][y].s!='H');g[r][any(free.length?free:[0])]={s:'S'}}if(force.gold)g[4][int(rows)]={s:'S',gold:1}}}
 else if(!feat){const last=g[4].filter(c=>c.s=='S');if(last.length&&R()<ODDS.gold*2)any(last).gold=1}
 return g}
// ways: every symbol on reel 1, counted along the reels from the left
function waysWin(g){const won=[];for(const k of new Set(g[0].map(c=>c.s))){const p=PAY[k];if(!p)continue;let n=0,w=1;while(n<5){const c=g[n].filter(c=>c.s==k||c.s=='W').length;if(!c)break;w*=c;n++}if(n>2)won.push({k,n,ways:w,x:p[n-2]*w})}return won}
const cells=(g,s)=>{const o=[];g.forEach((c,r)=>c.forEach((x,y)=>x.s==s&&o.push([r,y])));return o};
/* ---------- features ---------- */
const newFeat=(kind,big)=>({kind,big:!!big,rows:big?6:3,F:Array(big?30:15).fill(0),top:big||wild()?4:3,left:wild()?8:GAMES,played:0});
const at=(f,r,y)=>r*f.rows+y;
/* one pava landing on a spot, n levels. A new spot gets a frame, a framed spot moves up a level.
   On a finished house it helps another spot instead: first one that can still grow, then an empty one. With nothing left to build it pays 10x */
function build(f,i,n=1){const steps=[],first=f.kind=='pal'?4:f.kind=='haci'?3:1;
 for(;n--;){let to=i;if(f.F[i]>=f.top){const grow=[],empty=[];f.F.forEach((t,j)=>{if(!t)empty.push(j);else if(t<f.top)grow.push(j)});to=grow.length?any(grow):empty.length?any(empty):-1}
  if(to<0){steps.push({from:i,to,pay:FULL*(wild()?RICH:1)});continue}
  f.F[to]=f.F[to]?f.F[to]+1:first;steps.push({from:i,to,tier:f.F[to]})}
 return steps}
// what happens before the first free game. spots: where the bottles landed, always given on three rows
const spots=()=>shuffle([...Array(15).keys()]).slice(0,3+int(3)).map(p=>[p/3|0,p%3]);
const twice=(f,s)=>f.big?s.flatMap(([r,y])=>[[r,y],[r,y+3]]):s;
function setup(f,s){
 if(f.kind=='salsa'){const b=twice(f,s).sort((a,b)=>b[0]-a[0]);return b.map(([r,y])=>({r,y,hits:[0,1,2,3,4].slice(r).map(x=>({r:x,y,steps:build(f,at(f,x,y))}))}))}
 if(f.kind=='mega'){const out=[];for(let h=0;h<f.rows;h+=3){const k=pickW([['two',30],['pair',26],['three',34],['all',10]])[0];
   if(k=='two')out.push([int(4),h+int(2),2,2]);if(k=='pair'){const a=int(2);out.push([a,h+int(2),2,2],[a+2+int(2-a),h+int(2),2,2])}if(k=='three')out.push([int(3),h,3,3]);if(k=='all')out.push([0,h,5,3])}
  for(const[r,y,w,h]of out)for(let a=0;a<w;a++)for(let b=0;b<h;b++)f.F[at(f,r+a,y+b)]=1;return out}
 const b=twice({big:f.big&&f.kind=='haci'},s);return b.map(([r,y])=>({r,y,steps:build(f,at(f,r,y))}))}
// open one house. Only haciendas in the pava free games can hide a wheel, and only one per bonus
function open1(f,t,wheels){let p=PRIZE[t];if(f.kind!='free'||wheels)p=p.filter(x=>x[0]!='WHEEL');const x=pickW(p)[0];return typeof x=='number'?{x:x*(wild()?RICH:1)}:x=='WHEEL'?{wheel:1,x:0}:{jp:x,x:JP[x]}}
function openAll(f){const o=[];let w=0;for(let t=1;t<5;t++)f.F.forEach((x,i)=>{if(x==t){const p=open1(f,t,w);w+=p.wheel||0;o.push({i,t,...p})}});return o}
const spinWheel=(w,force)=>{const i=force!=null?force:WHEELS[w].indexOf(pickW(WHEELS[w]));return{at:i,k:WHEELS[w][i][0]}};
const K=0.4924; // size of the reel wins, set by the simulator so that everything together returns RTP
if(typeof module!='undefined')module.exports={JP,PAY,ODDS,HATS,PRIZE,WHEELS,K,RTP,MORE,MAXGAMES,least,deal,waysWin,cells,newFeat,at,build,setup,spots,openAll,spinWheel,pickW};
