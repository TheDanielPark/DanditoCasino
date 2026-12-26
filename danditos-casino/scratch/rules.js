/* Scratch cards. Each ticket has a prize list of [prize, chance]; the prize is drawn first, then the card is laid out to show it. */
const TICKETS={
 paws:{name:'Lucky Paws',how:'Find three matching amounts to win that amount.',spots:9,prizes:[[1000,.00003],[100,.0006],[25,.004],[10,.012],[5,.036],[2,.12],[1,.22]]},
 fish:{name:'Fish Numbers',how:'Match any of your numbers to a winning number to win the prize under it.',spots:15,prizes:[[5000,.00001],[500,.0001],[100,.0008],[40,.003],[20,.006],[10,.013],[5,.03],[2,.09],[1,.07]]},
 line:{name:'Dumpling Lines',how:'Get three of the same dumpling in a line, any way, to win the prize.',spots:10,prizes:[[500,.00006],[50,.0016],[20,.006],[8,.02],[4,.05],[2,.11],[1,.14]]},
 reels:{name:'Five Alarm',how:'Five games on one card. Three matching peppers across a row win that row’s prize.',spots:5,prizes:[[2500,.00002],[250,.0002],[50,.002],[15,.01],[6,.03],[3,.07],[2,.105]]},
 crown:{name:'Crown Vault',how:'Find a crown to win the prize under it, times your multiplier. Wins are rare but big.',spots:13,prizes:[[10000,.000005],[1000,.00006],[250,.0004],[100,.0012],[50,.003],[20,.008],[10,.014],[5,.034]]}};
const pick1=a=>a[ri(a.length)];
function drawPrize(k){let r=rand();for(const[p,c]of TICKETS[k].prizes)if((r-=c)<0)return p;return 0}
const SPLIT={5:[[5],[5],[2,2,1]],10:[[10],[5,5],[5,2,2,1]],20:[[20],[10,10],[10,5,5]],40:[[40],[20,20]],100:[[100],[40,40,20]],500:[[500],[100,100,100,100,100]]},MULTI={10000:[[1000,10]],1000:[[100,10],[1000,1]],250:[[50,5],[250,1]],100:[[10,10],[20,5],[50,2],[100,1]],50:[[5,10],[10,5],[25,2],[50,1]],20:[[10,2],[20,1]],10:[[5,2],[10,1]],5:[[5,1]]};
const LINES3=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
// each spot: {a: prize, s: symbol, n: number, win}
function layTicket(k,prize){const amounts=TICKETS[k].prizes.map(p=>p[0]);
 if(k=='paws'){const c=prize?[prize,prize,prize]:[],n=x=>c.filter(y=>y==x).length;while(c.length<9){const x=pick1(amounts);if(x!=prize&&n(x)<2)c.push(x)}return mix(c).map(a=>({a,win:a==prize}))}
 if(k=='fish'){const all=mix(Array.from({length:40},(_,i)=>i+1)),win=all.slice(0,3),parts=prize?pick1(SPLIT[prize]||[[prize]]):[];const mine=all.slice(3,15).map((n,i)=>i<parts.length?{n:pick1(win),a:parts[i],win:true}:{n,a:pick1(amounts)});return[...win.map(n=>({n,top:true})),...mix(mine)]}
 if(k=='line'){const has=c=>LINES3.filter(l=>c[l[0]]==c[l[1]]&&c[l[1]]==c[l[2]]);let c,l;do{c=Array.from({length:9},()=>ri(5));if(prize){const w=pick1(LINES3),s=ri(5);w.forEach(i=>c[i]=s)}l=has(c)}while(l.length!=(prize?1:0));return[...c.map((s,i)=>({s,win:!!prize&&l[0].includes(i)})),{a:prize||pick1(amounts),prize:true,win:!!prize}]}
 if(k=='reels'){const at=prize?ri(5):-1;return Array.from({length:5},(_,i)=>{if(i==at){const s=ri(5);return{r:[s,s,s],a:prize,win:true}}let r;do r=[ri(5),ri(5),ri(5)];while(r[0]==r[1]&&r[1]==r[2]);if(rand()<.35){r[1]=r[0];r[2]=(r[0]+1+ri(4))%5}return{r,a:pick1(amounts)}})}
 const[base,m]=prize?pick1(MULTI[prize]):[0,pick1([1,1,2,2,5,10])],bases=[5,10,20,25,50,100,250,1000];return[...mix(Array.from({length:12},(_,i)=>i==0&&prize?{s:0,a:base,win:true}:{s:1+ri(4),a:pick1(bases)})),{m,win:!!prize}]}
// what a laid-out ticket is worth when read by its own rules, for checking
function readTicket(k,c){if(k=='paws'){const n={};for(const x of c)n[x.a]=(n[x.a]||0)+1;return+(Object.keys(n).find(x=>n[x]>2)||0)}
 if(k=='fish'){const w=c.slice(0,3).map(x=>x.n);return c.slice(3).reduce((s,x)=>s+(w.includes(x.n)?x.a:0),0)}
 if(k=='line')return LINES3.some(l=>c[l[0]].s==c[l[1]].s&&c[l[1]].s==c[l[2]].s)?c[9].a:0;if(k=='reels')return c.reduce((s,x)=>s+(x.r[0]==x.r[1]&&x.r[1]==x.r[2]?x.a:0),0);
 return c.slice(0,12).reduce((s,x)=>s+(x.s==0?x.a:0),0)*c[12].m}
