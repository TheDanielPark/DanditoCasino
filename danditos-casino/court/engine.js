/* Helpers every engine shares. No page code, so it can be simulated on its own. Prizes are multiples of the bet. */
const wild=()=>typeof houseMode=='number'&&houseMode>0;
const R=Math.random,int=n=>R()*n|0,any=a=>a[int(a.length)],sum=a=>a.reduce((s,x)=>s+x,0);
const pickW=(a,w=1)=>{let t=0;for(const x of a)t+=x[w];let r=R()*t;for(const x of a)if((r-=x[w])<0)return x;return a[0]};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=int(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
// at most one trigger symbol per reel: n reels are picked and each gets one, in a random row
const scatters=(g,s,p,n=0)=>{const on=n?shuffle([...g.keys()]).slice(0,n):[...g.keys()].filter(()=>R()<p);for(const r of on)g[r][int(g[r].length)]={s};return on.length};
// lines: the first symbol that isn't wild decides what pays. pay[s]=[weight, 3, 4, 5 in a row]
function lineWins(g,LINES,PAY,isW=c=>c.s=='W'){const won=[];for(const L of LINES){let s=null,n=0;for(;n<g.length;n++){const c=g[n][+L[n]];if(isW(c))continue;if(!PAY[c.s]||s&&c.s!=s)break;s=c.s}
 if(n>2&&(s||isW(g[0][+L[0]]))){const p=PAY[s||Object.keys(PAY)[0]][n-2];if(p)won.push({s,n,v:p/LINES.length,cells:[...L].slice(0,n).map((y,r)=>[r,+y])})}}return won}
// ways: matching symbols on reels next to each other from the left, in any row
function wayWins(g,PAY,isW=c=>c.s=='W',unit=1){const won=[];for(const s in PAY){let w=1,n=0;const cells=[];for(const col of g){const y=col.map((c,i)=>c.s==s||isW(c)?i:-1).filter(i=>i>=0);if(!y.length)break;w*=y.length;y.forEach(i=>cells.push([n,i]));n++}
 if(n>2&&PAY[s][n-2]&&cells.some(([r,y])=>g[r][y].s==s))won.push({s,n,w,v:PAY[s][n-2]*w*unit,cells})}return won}
// groups of 5 or more touching symbols. Wilds join any group
function groups(g,min=5,ok=c=>c&&c.s&&!c.x){const W=g.length,H=g[0].length,done=new Set(),out=[];for(let r=0;r<W;r++)for(let y=0;y<H;y++){const c=g[r][y];if(!ok(c)||c.s=='W'||done.has(r*20+y))continue;const seen=new Set([r*20+y]),q=[[r,y]];
 for(const[a,b]of q)for(const[i,j]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=a+i,z=b+j,k=x*20+z,d=g[x]?.[z];if(!d||seen.has(k)||!ok(d)||d.s!=c.s&&d.s!='W')continue;seen.add(k);q.push([x,z])}
 q.forEach(([a,b])=>g[a][b].s!='W'&&done.add(a*20+b));if(q.length>=min)out.push({s:c.s,n:q.length,cells:q})}return out}
// clear some cells, let the rest drop, and fill from the top. from[r][y] is the row each piece came from (negative: new)
function drop(g,gone,fresh){const H=g[0].length,from=[];const n=g.map((col,r)=>{const keep=[];for(let y=0;y<H;y++)if(!gone.has(r*20+y))keep.push([col[y],y]);const add=H-keep.length;from[r]=[...Array.from({length:add},(_,i)=>i-add),...keep.map(k=>k[1])];return[...Array.from({length:add},()=>fresh(r)),...keep.map(k=>k[0])]});return{g:n,from}}
const L40='11111 22222 00000 33333 12321 21012 01210 32123 23332 10001 01110 32223 12221 21112 00100 33233 11211 22122 01010 23232 12121 21212 10101 32323 11011 22022 00110 33223 11221 22112 01221 32112 12332 21001 00012 33321 11012 22321 10012 23321'.split(' ');
const L25='11111 00000 22222 01210 21012 00100 22122 12221 10001 10101 12121 01010 21212 11011 11211 01110 21112 02020 20202 00122 22100 12100 10122 02220 20002'.split(' ');
// what a group of n pays, as a multiple of the symbol's price for five
const SIZEPAY=[[5,1],[6,1.5],[7,2],[8,3],[9,5],[10,7],[11,12],[13,20],[15,40],[20,100]],sizePay=n=>{let v=0;for(const[a,b]of SIZEPAY)if(n>=a)v=b;return v};
/* The People v. Sydney: 5 reels of 3, 25 lines. One gavel per reel, three start the trial. */
const RTP=.96,LINES=L25;
const PAY={C:[6,40,150,750],R:[8,25,90,350],S:[9,20,70,250],P:[10,15,50,180],F:[11,12,40,150],a:[13,6,20,75],b:[13,6,20,75],c:[14,5,16,60],d:[14,5,16,60],e:[14,5,16,60]};
const ODDS={gavel:.1,wild:.03,object:.17,sustain:.72,again:.3,third:.25},STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=()=>({s:pickW(STRIP)[0]});
const cellAt=r=>r&&R()<ODDS.wild?{s:'W'}:plain(),gavelsOn=g=>g.filter(c=>c.some(x=>x.s=='G')).length,total=won=>won.reduce((s,w)=>s+w.v,0);
const swap=(g,r,y,s)=>g.map((c,i)=>i==r?c.map((x,j)=>j==y?{s}:x):c);
// Sam's objection: one symbol is thrown out and its replacement makes the board pay more than it did. Small wins are likelier than big ones
function objection(g){const now=total(lineWins(g,LINES,PAY)),opts=[];for(let r=0;r<5;r++)for(let y=0;y<3;y++){const was=g[r][y].s;if(was=='G'||was=='W')continue;for(const s of[...Object.keys(PAY),...r?['W']:[]]){if(s==was)continue;const n=swap(g,r,y,s),v=total(lineWins(n,LINES,PAY))-now;if(v>0)opts.push([{r,y,s,g:n},1/(1+v)])}}
 return opts.length?pickW(opts)[0]:null}
function deal(f={}){let g=[0,1,2,3,4].map(r=>[0,1,2].map(()=>cellAt(r))),n=scatters(g,'G',ODDS.gavel,f.gavels);const start=g,objections=[];
 if(n<3&&!lineWins(g,LINES,PAY).length&&(f.object||R()<ODDS.object)){for(let i=0;i<4;i++){const ok=i>0||f.object||R()<ODDS.sustain;if(!ok){objections.push({ok:false});break}
   let o=null;if(n==2&&(f.third||R()<ODDS.third)){const r=any([0,1,2,3,4].filter(r=>!g[r].some(c=>c.s=='G'))),y=int(3);o={r,y,s:'G',g:swap(g,r,y,'G')}}else o=objection(g);
   if(!o){if(!i)objections.push({ok:false});break}g=o.g;objections.push({ok:true,...o});if(o.s=='G'){n++;break}if(i+1>=(f.object||0)&&R()>=ODDS.again)break}}
 return{g:start,after:g,objections,gavels:n,won:lineWins(g,LINES,PAY)}}
/* the trial. Twelve jurors, each in a mood from 0 (furious) to 4 (won over). Three of six witnesses each change some moods, then the jury votes */
const SURE=[.05,.22,.44,.66,.88],LADDER=[.4,.6,.8,1,2,3,5,7.2,10,20,50,900],START=[[0,3],[1,5],[2,4]];
const RICH=4,prize=k=>LADDER[k]*(wild()?RICH:1);
const newTrial=()=>({jury:Array.from({length:12},()=>pickW(START)[0]+(wild()?1:0)),called:[]});
const some=(j,n,ok=()=>true)=>shuffle([...j.keys()].filter(i=>ok(j[i]))).slice(0,n);
// what a witness does to the jury: a list of [juror, change], and how it went
const SAY={
 frog:j=>({mood:1,by:some(j,6,m=>m<4).map(i=>[i,1])}),
 cat:j=>({mood:1,by:shuffle([...j.keys()]).sort((a,b)=>j[a]-j[b]).slice(0,3).map(i=>[i,2])}),
 couch:j=>{const by=some(j,6).map(i=>[i,R()<.75?2:-1]);return{mood:by.filter(b=>b[1]>0).length>2?1:0,by}},
 vacuum:j=>{const ok=R()<.5;return{mood:+ok,by:[...j.keys()].map(i=>[i,ok?1:-1])}},
 squirrel:j=>{const n=2+int(8);return{mood:+(n>3),by:some(j,n,m=>m<4).map(i=>[i,1])}},
 sydney:j=>R()<.85?{mood:1,by:some(j,3,m=>m<4).map(i=>[i,4])}:{mood:0,by:some(j,4).map(i=>[i,-1])}};
function testify(t,who){const s=SAY[who](t.jury);t.called.push(who);s.by=s.by.map(([i,d])=>{const from=t.jury[i],to=Math.max(0,Math.min(4,from+d));t.jury[i]=to;return{i,from,to}});return s}
// the surest jurors vote first. With a single "guilty" left standing, Sam gets one more speech and that juror votes again
function vote(t){const order=shuffle([...t.jury.keys()]).sort((a,b)=>t.jury[b]-t.jury[a]),votes=order.map(i=>({i,free:R()<SURE[t.jury[i]]}));let free=votes.filter(v=>v.free).length,again=null;if(free==11){again={i:votes.find(v=>!v.free).i,free:R()<.5};if(again.free)free++}
 return{votes,again,free,v:LADDER.slice(0,free).reduce((s,_,k)=>s+prize(k),0)}}
const K=1.65;
if(typeof module!='undefined')module.exports={RTP,K,deal,newTrial,testify,vote,SAY,SURE,LADDER,START,PAY,LINES,lineWins};
