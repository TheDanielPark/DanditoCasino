/* Poker hands for Video Poker and Ultimate Texas Hold'em. Cards as in rules.js: rank = c%13 (0 is the ace), suit = c/13|0. */
// five cards to one number: bigger is better. The hand type is the top digit: 0 high card, 1 pair, 2 two pair, 3 trips, 4 straight, 5 flush, 6 full house, 7 quads, 8 straight flush, 9 royal
function score5(h){const r=h.map(c=>rank(c)||13).sort((a,b)=>b-a),n={};for(const x of r)n[x]=(n[x]||0)+1;const g=Object.keys(n).map(Number).sort((a,b)=>n[b]-n[a]||b-a),c=n[g[0]],d=n[g[1]]||0;
 const flush=h.every(x=>suit(x)==suit(h[0])),wheel=g.length==5&&r[0]==13&&r[1]==4,run=g.length==5&&(r[0]-r[4]==4||wheel),top=wheel?4:r[0];
 const t=run&&flush?(top==13?9:8):c==4?7:c==3&&d==2?6:flush?5:run?4:c==3?3:c==2&&d==2?2:c==2?1:0;
 const k=run?[top]:g;let s=t;for(let i=0;i<5;i++)s=s*14+(k[i]||0);return s}
const typeOf=s=>Math.floor(s/537824),TYPES=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush','Royal flush'];
function best(cards){let b=-1,five=null;const n=cards.length,go=(i,p)=>{if(p.length==5){const s=score5(p);if(s>b){b=s;five=[...p]}return}if(n-i<5-p.length)return;p.push(cards[i]);go(i+1,p);p.pop();go(i+1,p)};go(0,[]);return{s:b,five,type:typeOf(b)}}
