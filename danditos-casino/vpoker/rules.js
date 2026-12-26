/* Video poker: three pay tables. $1 pays this much in all. */
const VP={jacks:{name:'Jacks or Better',back:'99.54%',pays:[['Royal flush',800],['Straight flush',50],['Four of a kind',25],['Full house',9],['Flush',6],['Straight',4],['Three of a kind',3],['Two pair',2],['Jacks or better',1]]},
 bonus:{name:'Double Bonus',back:'98.98%',pays:[['Royal flush',800],['Four aces with a 2, 3 or 4',400],['Four aces',160],['Four 2s, 3s or 4s with an ace to 4',160],['Four 2s, 3s or 4s',80],['Straight flush',50],['Four 5s to kings',50],['Full house',9],['Flush',6],['Straight',4],['Three of a kind',3],['Two pair',1],['Jacks or better',1]]},
 deuces:{name:'Deuces Wild',back:'99.73%',pays:[['Natural royal flush',800],['Four deuces',200],['Wild royal flush',25],['Five of a kind',16],['Straight flush',10],['Four of a kind',4],['Full house',4],['Flush',3],['Straight',2],['Three of a kind',1]]}};
// which line of the pay table five cards land on, or -1
function vpLine(kind,h){const n=Array(13).fill(0);for(const c of h)n[rank(c)]++;const t=typeOf(score5(h));
 if(kind=='deuces'){const d=n[1];if(t==9)return 0;if(d==4)return 1;const rest=h.filter(c=>rank(c)!=1),flush=rest.every(c=>suit(c)==suit(rest[0])),rs=rest.map(rank),m=Math.max(...rs.map(r=>n[r])),kinds=new Set(rs).size;
  const hi=r=>r||13,royal=m==1&&rs.every(r=>hi(r)>8),run=m==1&&(royal||Math.max(...rs.map(hi))-Math.min(...rs.map(hi))<5||Math.max(...rs)-Math.min(...rs)<5);
  return flush&&royal?2:m+d==5?3:flush&&run?4:m+d==4?5:kinds==2?6:flush?7:run?8:m+d==3?9:-1}
 const jacks=[0,10,11,12].some(r=>n[r]==2);if(kind=='jacks')return t==1?(jacks?8:-1):t?9-t:-1;
 if(t==7){const q=n.indexOf(4),k=n.indexOf(1),low=k<4;return q==0?(low?1:2):q<4?(low?3:4):6}return[-1,jacks?12:-1,11,10,9,8,7,0,5,0][t]}
