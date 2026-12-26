/* Craps: every bet on the table and what each roll does to it. */
const PLACE={4:9/5,5:7/5,6:7/6,8:7/6,9:7/5,10:9/5},ODDS={4:2,5:3/2,6:6/5,8:6/5,9:3/2,10:2},HARD={4:7,6:9,8:9,10:7},ONCE={any7:[4,t=>t==7],craps:[7,t=>t==2||t==3||t==12],two:[30,t=>t==2],three:[15,t=>t==3],yo:[15,t=>t==11],twelve:[30,t=>t==12]};
// what one bet does on one roll: null = nothing yet, {x: total back per $1, stay: the chips stay up, to: moves to that spot}
function crapsBet(k,point,a,b){const t=a+b,lose={x:0},win=o=>({x:1+o}),box=t in PLACE;let m;
 if(k=='pass'||k=='dont'){const w=k=='pass';if(!point)return t==7||t==11?(w?win(1):lose):t==2||t==3?(w?lose:win(1)):t==12?(w?lose:{x:1}):null;return t==point?(w?win(1):lose):t==7?(w?lose:win(1)):null}
 if(k=='podds')return t==point?win(ODDS[point]):t==7?lose:null;if(k=='dodds')return t==7?win(1/ODDS[point]):t==point?lose:null;
 if(k=='come'||k=='dcome'){const w=k=='come';return t==7||t==11?(w?win(1):lose):t==2||t==3?(w?lose:win(1)):t==12?(w?lose:{x:1}):{to:(w?'c':'d')+t}}
 if(m=/^c(\d+)$/.exec(k))return t==m[1]?win(1):t==7?lose:null;if(m=/^d(\d+)$/.exec(k))return t==7?win(1):t==m[1]?lose:null;
 if(m=/^p(\d+)$/.exec(k))return!point?null:t==m[1]?{x:PLACE[t],stay:true}:t==7?lose:null; // place bets are off on the come-out roll
 if(m=/^h(\d+)$/.exec(k))return t==m[1]?(a==b?{x:HARD[t],stay:true}:lose):t==7?lose:null;
 if(k=='field')return t==2?win(2):t==12?win(3):t<5||t>8&&t<12?win(1):lose;
 const o=ONCE[k];return o[1](t)?win(o[0]):lose}
const nextPoint=(point,t)=>point?(t==point||t==7?0:point):(t in PLACE?t:0);
