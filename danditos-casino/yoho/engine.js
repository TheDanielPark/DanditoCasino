/* Yo Ho Mo' rules. No page code in here, so it can be simulated on its own.
   5 reels of 3, 40 lines. The captain lands on reel 1 and colored chests on reels 2 to 5. Together they start the treasure hunt:
   he walks the board, picks up every chest wherever it lands and every coin he covers, and grows as he goes.
   Chests: P purple (Mo' Rows), G green (Mo' Spins), B blue (Mo' Symbols). All prizes are multiples of the bet. */
// jackpots are bigger too when bonuses are richer
function richJP(o,x){const r={};for(const k in o)Object.defineProperty(r,k,{enumerable:true,get:()=>o[k]*(wild()?x:1)});return r}
const JP=richJP({GRAND:1000,MAJOR:300,MAX:100,MINOR:30,MINI:12},3);
const PAY={T:[7,40,150,600],L:[8,30,100,350],D:[9,20,75,250],F:[10,15,50,200],S:[11,15,40,150],A:[13,8,25,90],K:[13,8,25,90],Q:[14,6,18,70],J:[14,6,18,70],X:[14,6,18,70]}; // weight, then 3, 4, 5 in a row
const COLORS=['P','G','B'];
/* captain: chance per spin on reel 1. chest: chance of each color in any cell of reels 2 to 5. rainbow: chance per spin that the rainbow captain drops in,
   and lucky: the chest chance while he is there. pop: chance that a chest opens by itself. gold: free games chest on each reel, never more than one, goldpop: chance one opens by itself */
const ODDS={captain:.0115,chest:.0125,rainbow:.004,lucky:.044,pop:.0035,gold:.075,goldpop:.0056,stack:.105};
const FREE={captain:.05,stack:.2,games:6,max:30};
const CASH=[[.5,34],[.75,26],[1,20],[1.5,10],[2,6],[3,3],[5,.8],['MINI',.5],['MINOR',.1]],BIGCASH=[...CASH,['MAX',.09],['MAJOR',.012],['GRAND',.0015]]; // Mo' Symbols adds the three big jackpots
const COIN=.15,CHEST=.032,DOUBLE=.32,PLUS=.06,SPINS=5,MAXSPINS=30,RTP=.96; // treasure hunt: chance of a coin and of a chest in each spot, of a double with Mo' Symbols, and of +1 spin with Mo' Spins
const GROW=[[5,3],[9,2],[12,1],[15,1],[18,1],[21,1]]; // chests in total to grow, and the spins that come with it: 3 by 3, 4 by 4, 5 by 5, then 6, 7 and 8 rows tall with Mo' Rows
const PCHEST=.04; // chest chance with Mo' Rows, so the extra rows are within reach
const LINES='11111 00000 22222 01210 21012 00100 22122 12221 10001 10101 12121 01010 21212 11011 11211 01110 21112 02020 20202 00122 22100 12100 10122 02220 20002 01112 21110 00012 22210 12101 10121 00200 22022 11012 11210 02120 20102 12021 10201 00001'.split(' ');
const wild=()=>typeof houseMode=='number'&&houseMode>0; // richer bonuses
const least=()=>wild()?250:5; // the smallest bonus
const R=Math.random,int=n=>R()*n|0,any=a=>a[int(a.length)];
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),RICHSTRIP=STRIP.filter(x=>!'QJX'.includes(x[0])); // free games leave out the three lowest
const plain=free=>({s:pickW(free?RICHSTRIP:STRIP)[0]}),isChest=c=>c.s=='C';
const RICH=18,cash=f=>{const v=pickW(f?.pops.includes('B')?BIGCASH:CASH)[0];return typeof v=='string'?{jp:v,v:JP[v]}:{v:v*(wild()?RICH:1)}};
/* a spin. pops: the colors that open. gold: free games start */
function deal(force={},free){
 const o=ODDS,rainbow=force.rainbow||!force.set&&R()<o.rainbow*(free?2:1),captain=rainbow||force.captain||!force.set&&R()<(free?FREE.captain:o.captain);
 const g=[0,1,2,3,4].map(r=>{const col=[0,1,2].map(()=>{let x=R();if(force.set)return plain(free);if(r)for(const c of COLORS)if((x-=rainbow?o.lucky:o.chest)<0)return{s:'C',c};return plain(free)});if(!force.set&&R()<o.gold){const at=[0,1,2].filter(y=>col[y].s!='C');if(at.length)col[any(at)]={s:'F1'}}
  if(r&&R()<(free?FREE.stack:o.stack)){const k=int(5)-2;for(let y=0;y<3;y++)if(y>=k&&y<k+3&&!['C','F1'].includes(col[y].s))col[y]={s:'W'}}return col});
 if(captain)g[0][int(3)]={s:'M',rb:rainbow};
 if(force.set){const at=shuffle([1,2,3,4]);force.set.forEach(c=>{g[at.pop()][int(3)]=c=='F'?{s:'F1'}:{s:'C',c}})}
 const got=g.flat().filter(isChest),gold=g.flat().filter(c=>c.s=='F1');
 // the captain opens every chest that landed with him. Without him, each one can still open by itself, and only its own color
 const pops=COLORS.filter(c=>got.some(x=>x.c==c&&(captain||force.pop||R()<o.pop)));
 return{g,captain,rainbow,pops,big:force.big,chests:got.filter(x=>pops.includes(x.c)).length,gold:gold.length>2||gold.some(()=>force.pop||R()<o.goldpop)}}
function lineWin(a){const p=PAY[a[0]];if(!p)return[0,0];let n=1;while(n<5&&(a[n]===a[0]||a[n]==='W'))n++;return n>2?[p[n-2],n]:[0,0]}
/* ---------- the treasure hunt ---------- */
// spots are numbered down each reel. The captain covers size x size, with his top left corner at r, y. Past 5 he is as wide as the board and only gets taller
const newHunt=(pops,chests)=>({pops,rows:5,size:2,r:0,y:2,left:wild()?SPINS+2:SPINS,played:0,chests:Math.min(4,chests),stage:0});
const covers=f=>{const o=[];for(let a=0;a<Math.min(5,f.size);a++)for(let b=0;b<f.size;b++)o.push((f.r+a)*f.rows+f.y+b);return o};
/* one spin: everything lands fresh, he takes what he is standing on, then walks to each chest, nearest first, taking every coin he covers on the way */
function turn(f){f.left--;f.played++;const up=wild()?1.25:1,rows=f.pops.includes('P'),ch=rows?PCHEST:CHEST,g=Array.from({length:5*f.rows},()=>{const x=R();let k=x<ch*up?'C':x<(ch+COIN)*up?'$':0;if(!k)return 0;
  const one=()=>({k,...cash(f),...(k=='C'?{c:any(f.pops)}:{}),...(f.pops.includes('G')&&R()<PLUS?{plus:1}:{})});return f.pops.includes('B')&&R()<DOUBLE?[one(),one()]:[one()]});
 // acts, in the order they happen: go (he moves), bite (a spot), tok (one prize out of it) and grow. The moment he has enough chests he grows,
 // takes what the bigger body covers, and carries on from there. Once he fills 5 by 5, Mo' Rows opens a new row above him each time
 const N=f.rows,acts=[],all=[],left=new Set(g.keys()),top=rows?6:3,at=()=>({r:f.r,y:f.y,size:f.size,rows:f.rows});
 const under=()=>{const o=[],up=f.rows-N;for(let a=0;a<Math.min(5,f.size);a++)for(let b=0;b<f.size;b++){const y=f.y+b-up;if(y>=0)o.push((f.r+a)*N+y)}return o.filter(i=>g[i]&&left.has(i))};
 const grow=()=>{const s=GROW[f.stage][1],row=f.stage++>2;f.size++;f.left+=s;if(row){f.rows++;f.r=f.y=0}else{f.r=Math.min(f.r,5-f.size);f.y=Math.min(f.y,f.rows-f.size)}acts.push({t:'grow',...at(),spins:s,row})};
 const take=()=>{let grew=false;for(let u;(u=under()).length;){const i=u[0];left.delete(i);acts.push({t:'bite',i});for(const z of g[i]){all.push(z);acts.push({t:'tok',z});if(z.plus)f.left++;if(z.k=='C'&&++f.chests>=GROW[f.stage]?.[0]&&f.stage<top){grow();grew=true}}}return grew};
 take();for(;;){const go=[...left].filter(i=>g[i]&&g[i].some(z=>z.k=='C')).map(i=>{const r=i/N|0,y=i%N,dr=r<f.r?r-f.r:r>=f.r+Math.min(5,f.size)?r-f.r-Math.min(5,f.size)+1:0,dy=y<f.y?y-f.y:y>=f.y+f.size?y-f.y-f.size+1:0;return{dr,dy,d:Math.abs(dr)+Math.abs(dy)}}).sort((a,b)=>a.d-b.d)[0];if(!go)break;
  let{dr,dy}=go;while(dr||dy){if(dr&&(!dy||Math.abs(dr)>=Math.abs(dy))){f.r+=Math.sign(dr);dr-=Math.sign(dr)}else{f.y+=Math.sign(dy);dy-=Math.sign(dy)}acts.push({t:'go',...at()});if(take())break}}
 f.left=Math.min(f.left,MAXSPINS-f.played);
 return{g,acts,win:all.reduce((s,t)=>s+t.v,0),all}}
const K=1.1760; // line pay size, set by the simulator so that everything together returns RTP
if(typeof module!='undefined')module.exports={JP,PAY,ODDS,FREE,LINES,COLORS,K,RTP,least,deal,lineWin,isChest,newHunt,covers,turn};
