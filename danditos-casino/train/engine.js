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
/* Last Train Home: 5 reels of 4, 40 lines. One ticket per reel, three board the last train. */
const RTP=.96,LINES=L40;
const PAY={G:[7,40,150,600],H:[8,30,110,400],U:[9,25,80,300],N:[10,18,60,220],P:[11,15,50,180],A:[13,8,25,100],K:[13,8,25,100],Q:[14,6,20,80],J:[14,6,20,80],X:[14,6,20,80]};
const ODDS={ticket:.1,wild:.026,rush:.03},STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=()=>({s:pickW(STRIP)[0]});
// rush: a train passes through and leaves one row of wilds behind it, on reels 2 to 5
function deal(f={}){const g=[0,1,2,3,4].map(r=>[0,1,2,3].map(()=>r&&R()<ODDS.wild?{s:'W'}:plain()));const tickets=scatters(g,'E',ODDS.ticket,f.tickets);let rush=-1;if(!f.tickets&&tickets<3&&(f.rush||R()<ODDS.rush))rush=int(4);
 const after=g.map((c,r)=>c.map((x,y)=>r&&y==rush&&x.s!='E'?{s:'W'}:x));return{g,after,rush,tickets,won:lineWins(after,LINES,PAY)}}
/* the last train: 20 seats, 3 stops, and everyone who boards puts the stops back to 3. Everyone carries cash, and some have a power.
   busker: takes in everyone's cash and adds it to her own. granny: gives her amount to everyone. dancer: doubles 3 to 5 people.
   hooligan: robs up to 3 sleeping riders and runs off the train with it, so that cash is gone and his seat is empty again. conductor: wakes 1 to 3 people who already used their power. regulars (gold): use their power again at every stop */
const FARE=[[.5,30],[1,30],[1.5,14],[2,10],[3,6],[5,3],[10,.8]],WHO=[['busker',26],['granny',26],['dancer',26],['hooligan',16],['conductor',9]],SEAT=.062,POWER=.151,REGULAR=.06,STOPS=3,MAXSTOPS=40,CAP=1500,RICH=13.5;
// the whale: now and then a high roller dozes off with 10,000x on his lap, and a hooligan may come for it
// nobody else can touch his suitcase, and other hooligans stay away while he has it
const WHALE=10000,GAG=.1,HOME=1/300,locked=c=>c&&c.vip&&!c.done;
const asleep=c=>c&&!c.p&&c.f%3==0; // riders 0 and 3 are the ones nodding off
const rider=(p=POWER)=>{const c={v:pickW(FARE)[0]*FAREK*(wild()?RICH:1),p:'',f:int(4)};if(R()<p){c.p=pickW(WHO)[0];c.v=Math.min(c.v,2*FAREK*(wild()?RICH:1));if(c.p=='hooligan')c.v=0;c.gold=c.p!='conductor'&&c.p!='hooligan'&&R()<REGULAR*(wild()?1.6:1)}return c};
function newTrain(n,hool,whale){const f={vipAt:whale||R()<GAG?1+int(3):0,safe:!whale&&R()<HOME,thief:0,b:Array(20).fill(null),left:STOPS,played:0,used:[]};shuffle([...Array(20).keys()]).slice(0,n+1).forEach(i=>{f.b[i]=rider(0);if(hool&&i%2)f.b[i].f=i%4==1?0:3});return f}
// act and stopLive hand over one move at a time, so a hooligan caught in the act can give the money back before anyone else moves
function*act(f,i,woke){const c=f.b[i],on=[...f.b.keys()].filter(j=>f.b[j]&&j!=i&&!locked(f.b[j])),top=v=>Math.min(CAP*(wild()?RICH/2:1),v);
 if(c.p=='busker'){const add=on.reduce((s,j)=>s+f.b[j].v,0);c.v=top(c.v+add);yield{i,p:c.p,from:on,v:c.v,add,woke}}
 if(c.p=='granny'){on.forEach(j=>f.b[j].v=top(f.b[j].v+c.v));yield{i,p:c.p,to:on.map(j=>[j,f.b[j].v]),add:c.v,woke}}
 if(c.p=='dancer'){const t=shuffle(on).slice(0,3+int(3));t.forEach(j=>f.b[j].v=top(f.b[j].v*2));yield{i,p:c.p,to:t.map(j=>[j,f.b[j].v]),woke}}
 if(c.p=='hooligan'){const w=f.b.findIndex(locked),from=c.mark&&w>=0?[w]:shuffle(on.filter(j=>asleep(f.b[j])&&f.b[j].v>0)).slice(0,3),took=from.map(j=>[j,f.b[j].v]),lost=took.reduce((s,t)=>s+t[1],0);from.forEach(j=>{f.b[j].v=0;f.b[j].done=1});f.b[i]=null;yield{i,p:c.p,from,took,lost,big:c.mark}}
 if(c.p=='conductor'){const t=shuffle(f.used.filter(j=>j!=i)).slice(0,1+int(3));yield{i,p:c.p,wake:t};for(const j of t)yield*act(f,j,1)}}
// caught: everyone he robbed has their cash again
const giveBack=(f,a)=>{for(const[j,v]of a.took){f.b[j].v=v;f.b[j].done=0}};
function stopLive(f,hool){f.left--;f.played++;const board=[],free=()=>[...f.b.keys()].filter(i=>!f.b[i]),put=c=>{const e=free(),i=e[int(e.length)];f.b[i]=c;board.push(i)};let whale=0;
 if(f.vipAt==f.played&&free().length>2){put({v:WHALE,p:'',f:0,vip:1});whale=1;if(!f.safe)f.thief=f.played+1+int(2)}else if(f.thief==f.played&&f.thief){put({v:0,p:'hooligan',f:1,mark:1});f.thief=0}
 // keep a seat open for the thief while he's on his way
 f.b.forEach((c,i)=>{if(!c&&R()<SEAT*(wild()?1.25:1)&&!(f.thief&&free().length<2)){let r;do r=rider();while(r.p=='hooligan'&&f.b.some(locked));f.b[i]=r;board.push(i)}});if(hool){const i=f.b.findIndex(c=>!c);f.b[i]={v:0,p:'hooligan',f:1};if(!board.includes(i))board.push(i)}const start={};board.forEach(i=>start[i]=f.b[i].v);const seen=[...f.b]; // start: what the new riders sat down with
 if(board.length)f.left=STOPS;const t={board,start,seen,whale,full:false};
 // regulars first, then whoever just boarded
 t.acts=(function*(){const old=[...f.b.keys()].filter(i=>f.b[i]?.gold&&!board.includes(i));for(const i of old)yield*act(f,i);const fresh=board.filter(i=>f.b[i].p);for(const i of fresh.filter(i=>f.b[i].p!='conductor')){yield*act(f,i);if(f.b[i]&&!f.b[i].gold)f.used.push(i)}for(const i of fresh.filter(i=>f.b[i]?.p=='conductor'))yield*act(f,i)})();
 t.end=()=>{t.full=f.b.every(Boolean);if(t.full||f.played>=MAXSTOPS)f.left=0};return t}
function stop(f,hool){const t=stopLive(f,hool);t.acts=[...t.acts];t.end();return t} // the whole stop at once
const GRAND=500,FAREK=1,K=1;
if(typeof module!='undefined')module.exports={RTP,K,GRAND,WHALE,deal,newTrain,stop,stopLive,giveBack};
