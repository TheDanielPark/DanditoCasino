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
/* Final Table: 5 reels of 3, 25 lines. A joker turns the whole board into cards and every row is a poker hand. One dealer button per reel, three start the final table. */
const RTP=.96,LINES=L25;
const PAY={V:[7,40,150,600],G:[8,30,110,400],C:[9,25,80,300],M:[10,18,60,220],B:[11,14,45,170],s:[13,8,25,100],h:[13,8,25,100],d:[14,6,20,80],c:[14,6,20,80]};
const ODDS={button:.1,joker:.05},STRIP=Object.entries(PAY).map(([k,v])=>[k,v[0]]),plain=()=>({s:pickW(STRIP)[0]});
// a card is 0 to 51: rank (0 is a two, 12 an ace) x 4 + suit. 52 is the joker
const JOKER=52,HANDS=['Pair, jacks or better','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush','Royal flush','Five of a kind'],HPAY=[1,2,4,8,12,18,60,250,1000,400];
// the strength of five cards: [type, tie-breakers]. Type 0 is high card, 1 a pair, up to 8 a straight flush
function rank5(c){const n=c.map(x=>x>>2).sort((a,b)=>b-a),f=c.every(x=>(x&3)==(c[0]&3)),by={};n.forEach(x=>by[x]=(by[x]||0)+1);const g=Object.entries(by).map(([r,k])=>[k,+r]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]);
 let hi=-1;if(g.length==5){if(n[0]-n[4]==4)hi=n[0];else if(n[0]==12&&n[1]==3)hi=3}const t=g[0][0]==5?9:hi>=0&&f?8:g[0][0]==4?7:g[0][0]==3&&g[1][0]==2?6:f?5:hi>=0?4:g[0][0]==3?3:g[0][0]==2&&g[1][0]==2?2:g[0][0]==2?1:0;return[t,...(hi>=0?[hi]:g.map(x=>x[1]))]}
const beats=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!=b[i])return a[i]-b[i];return 0};
// index into HANDS, or -1. The joker becomes whatever helps most
function handOf(c){const one=q=>{const r=rank5(q);return r[0]==9?9:r[0]==8?r[1]==12?8:7:r[0]>1?r[0]-1:r[0]==1&&r[1]>=9?0:-1};const j=c.indexOf(JOKER);if(j<0)return one(c);let b=-1;for(let x=0;x<52;x++){const h=one(c.map((v,i)=>i==j?x:v));if(h>=0&&(b<0||HPAY[h]>HPAY[b]))b=h}return b}
const deck=()=>shuffle([...Array(52).keys()]);
// 15 cards in three rows. joker: [reel, row] or nothing
function dealHands(joker){const d=deck(),rows=[0,1,2].map(y=>[0,1,2,3,4].map(r=>joker&&joker[0]==r&&joker[1]==y?JOKER:d.pop()));return{rows,hands:rows.map(handOf)}}
function deal(f={}){const g=[0,1,2,3,4].map(()=>[0,1,2].map(plain));const buttons=scatters(g,'E',ODDS.button,f.buttons);let joker=null;if(!f.buttons&&buttons<3&&(f.joker||R()<ODDS.joker)){joker=[int(5),int(3)];g[joker[0]][joker[1]]={s:'W'}}
 return{g,buttons,joker,show:joker&&dealHands(joker),won:lineWins(g,LINES,PAY)}}
/* the final table: six deals. A hand that hits pays, then pays one more of its price every time after */
const RICH=12,DEALS=6,JCHANCE=.45,newTable=()=>({n:0,lv:HPAY.map(()=>1)});
function nextDeal(f){f.n++;const d=dealHands(R()<JCHANCE*(wild()?1.6:1)?[int(5),int(3)]:null);d.pays=d.hands.map(h=>h<0?0:HPAY[h]*f.lv[h]*TABLE*(wild()?RICH:1));new Set(d.hands.filter(h=>h>=0)).forEach(h=>f.lv[h]++);return d}
/* the last hand, all in: a real Texas hold'em deal. Pick one of three hands, the villain gets two cards, then the board */
function best7(c){let b=null;for(let i=0;i<7;i++)for(let j=i+1;j<7;j++){const r=rank5(c.filter((_,k)=>k!=i&&k!=j));if(!b||beats(r,b)>0)b=r}return b}
const seats=()=>{const d=deck();return[0,1,2].map(()=>[d.pop(),d.pop()].sort((a,b)=>(b>>2)-(a>>2)))};
const headsUp=(me,dead=[])=>{const d=deck().filter(x=>!me.includes(x)&&!dead.includes(x)),him=[d.pop(),d.pop()],board=[d.pop(),d.pop(),d.pop(),d.pop(),d.pop()];return{him,board,a:best7([...me,...board]),b:best7([...him,...board])}};
// chance to win (ties count half), from trying it out
function equity(me,him,board,n=700){let w=0;const used=new Set([...me,...(him||[]),...board]),rest=[...Array(52).keys()].filter(x=>!used.has(x));for(let i=0;i<n;i++){const p=[];while(p.length<(him?0:2)+5-board.length){const x=rest[int(rest.length)];if(!p.includes(x))p.push(x)}const v=him||[p.pop(),p.pop()],b=[...board,...p],k=beats(best7([...me,...b]),best7([...v,...b]));w+=k>0?1:k?0:.5}return w/n}
const DOUBLE=2,CHOP=1.5; // what winning and splitting do to the bonus. Losing costs nothing
const K=1.47,TABLE=1.5;
if(typeof module!='undefined')module.exports={RTP,K,deal,newTable,nextDeal,DEALS,seats,headsUp,equity,beats,HPAY,HANDS};
