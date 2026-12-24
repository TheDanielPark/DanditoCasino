let deck=shoe(6),D=[],H=[],at=-1,ask=null,insured=0; // H: hands {c: cards, bet, split, ace, done, note}
const draw1=()=>deck.pop(),cur=()=>H[at],twin=h=>h.c.length==2&&jv(h.c[0])==jv(h.c[1]);
const canDouble=h=>h.c.length==2&&!h.ace&&bal>=h.bet,canSplit=h=>twin(h)&&H.length<MAXHANDS&&!(h.split&&rank(h.c[0])==0)&&bal>=h.bet;
const showTotal=c=>{const x=hand(c);return x.t+''};
// the circle always sits between the dealer and you. The last hand stays on show until a new bet goes down
function drawBets(k){if(bets.size&&H.length){H=[];D=[];$('dc').innerHTML=$('mine').innerHTML='';$('dt').textContent=''}circle(bets.get('main'),k)}
function circle(c,fresh){const s=$('spot');s.innerHTML=c||busy?'':'<span>Bet<br>here</span>';if(c){const e=chipEl(c,Math.round(s.offsetWidth*.74)||46);e.classList.add('spotchip');if(fresh)e.classList.add('new');s.append(e)}}
// add only the cards that are new, so nothing on the table deals itself twice
function layout(){const m=$('mine');m.className=H.length>2?'many3':H.length>1?'many':'';if(m.querySelectorAll('.hand').length!=H.length||H.some((h,i)=>m.children[i]?.h!==h)){m.innerHTML='';for(const h of H){const e=document.createElement('div');e.className='hand';e.h=h;e.innerHTML='<div class="fan"></div><div class="row"><span class="tot"></span><span class="bc"></span><span class="tag"></span></div>';m.append(e);h.shown=0;h.quiet=h.c.length}}
 H.forEach((h,i)=>{const e=m.children[i],f=e.firstChild;while(h.shown<h.c.length){const c=cardEl(h.c[h.shown]);if(h.shown<(h.quiet||0))c.classList.remove('in');f.append(c);h.shown++}f.classList.toggle('wide',h.c.length>3);e.classList.toggle('on',i==at);e.classList.toggle('done',!!h.done&&i!=at&&at>=0);e.querySelector('.tot').textContent=h.c.length>1?showTotal(h.c):'';const b=e.querySelector('.bc');b.innerHTML='';if(H.length>1&&!h.paid)b.append(chipEl(h.bet,30));const g=e.querySelector('.tag');g.textContent=h.note||'';g.className='tag '+(h.note=='Wins'||h.note=='Blackjack!'?'w':h.note=='Loses'||h.note=='Bust'?'l':'')});
 circle(H.length==1&&!H[0].paid?H[0].bet:0)}
let hole=null;const dealerCard=(c,down)=>{const e=cardEl(c,down);$('dc').append(e);$('dc').classList.toggle('wide',D.length>4);return e};
async function go(){if(busy||!again()||!begin())return;const bet=staked();if(deck.length<78){deck=shoe(6);say('Shuffling a new shoe');noise(0,.8,1800,.3,2600);await wait(900)}
 D=[];H=[{c:[],bet}];at=-1;insured=0;$('dc').innerHTML='';$('dt').textContent='';$('mine').innerHTML='';const me=H[0];say('Good luck');
 me.c.push(draw1());layout();await wait(330);D.push(draw1());dealerCard(D[0]);await wait(330);me.c.push(draw1());layout();await wait(330);D.push(draw1());hole=dealerCard(D[1],true);$('dt').textContent=showTotal([D[0]]);await wait(380);
 if(rank(D[0])==0&&bal>=Math.ceil(bet/2)&&Math.floor(bet/2)>0){const c=Math.floor(bet/2);say('Dealer shows an ace. Insurance?');if(await choose([['ins','Insure '+money(c),'double'],['no','No thanks','stand']])=='ins'){insured=c;bal-=c;snd.chip();ui()}}
 const A=isBJ(me.c),B=isBJ(D);if(jv(D[0])==10||rank(D[0])==0){say('Dealer checks for blackjack');await wait(750)}
 if(A||B){hole.flip();$('dt').textContent=showTotal(D);me.note=A?'Blackjack!':'';layout();await wait(700);return settle(A,B)}
 if(insured){say('No dealer blackjack. Insurance loses');await wait(900)}
 for(at=0;at<H.length;at++){const h=H[at];if(h.c.length<2){layout();await wait(350);h.c.push(draw1());layout();await wait(350)}
  while(!h.done){const t=hand(h.c);if(t.t>21){h.done=1;h.note='Bust';snd.lose();break}if(t.t==21||h.ace){h.done=1;break}
   say(H.length>1?`Hand ${at+1} of ${H.length}: ${showTotal(h.c)}`:`You have ${t.soft?'a soft ':''}${t.t}`);layout();
   const a=await choose([['hit','Hit','hit'],['stand','Stand','stand'],['double','Double','double',!canDouble(h)],...(canSplit(h)?[['split','Split','split']]:[])]);
   if(a=='stand')h.done=1;if(a=='hit'){h.c.push(draw1());layout();await wait(330)}
   if(a=='double'){bal-=h.bet;h.bet*=2;h.note='Doubled';snd.chip();ui();await wait(200);h.c.push(draw1());h.done=1;layout();await wait(450);if(hand(h.c).t>21){h.note='Bust';snd.lose()}}
   if(a=='split'){bal-=h.bet;const ace=rank(h.c[0])==0,n={c:[h.c.pop()],bet:h.bet,split:1,ace};h.split=1;h.ace=ace;H.splice(at+1,0,n);snd.chip();ui();layout();await wait(350);h.c.push(draw1());layout();await wait(350)}}
  layout();await wait(250)}
 at=-1;layout();hole.flip();await wait(450);$('dt').textContent=showTotal(D);
 if(H.some(h=>hand(h.c).t<22)){while(hand(D).t<17){await wait(520);D.push(draw1());dealerCard(D.at(-1));await wait(260);$('dt').textContent=showTotal(D)}}await wait(500);settle(false,false)}
async function settle(A,B){let back=0,stake=insured;const d=hand(D).t,nat=A||B;for(const h of H){const t=hand(h.c).t;stake+=h.bet;let x;if(nat)x=A&&B?1:A?2.5:0;else x=t>21?0:d>21||t>d?2:t==d?1:0;h.back=Math.round(h.bet*x);back+=h.back;h.note=t>21?'Bust':nat&&A&&!B?'Blackjack!':x==1?'Push':x>1?'Wins':'Loses'}const ins=insured&&B?insured*3:0;back+=ins;
 layout();const line=B?(A?'Both have blackjack':'Dealer has blackjack'):A?'Blackjack!':d>21?`Dealer busts with ${d}`:`Dealer has ${d}`;result(back,stake,line);say(line+(back?`. You get back ${money(back)}`:''));
 record(line,[...H.map(h=>[`You had ${hand(h.c).t}`,h.bet,h.back>h.bet?1:h.back?2:0]),...(insured?[['Insurance',insured,ins?1:0]]:[])],stake,back);
 // the chips move: lost bets go to the dealer, winnings come from the dealer, and everything that is yours goes to your balance
 await wait(550);const at=h=>(H.length==1?$('spot'):$('mine').children[H.indexOf(h)].querySelector('.bc')),chipOf=h=>at(h).querySelector('.chip'),box=$('dealer').querySelector('h2');
 const lost=H.filter(h=>!h.back),mine=H.filter(h=>h.back),extra=[];
 if(lost.length){snd.chip();await Promise.all(lost.map(h=>slide(chipOf(h),box)))}
 const pays=mine.filter(h=>h.back>h.bet).map(h=>[h.back-h.bet,at(h)]);if(ins)pays.push([ins,$('spot')]);
 if(pays.length){snd.chip();await Promise.all(pays.map(async([c,to])=>{const e=chipEl(c,H.length==1?40:30);e.style.cssText+=';position:absolute;visibility:hidden';to.append(e);if(H.length==1&&!ins){e.style.left='82%';e.style.top='22%'}const from=document.createElement('i');from.className='src';box.append(from);const f=chipEl(c,H.length==1?40:30);from.append(f);await slide(f,e,420);from.remove();e.style.visibility='';extra.push(e)}));await wait(calm?1:260)}
 if(mine.length||extra.length){snd.cash();await Promise.all([...mine.map(chipOf),...extra].map(e=>slide(e,$('bal'))))}
 for(const h of H)h.paid=1;pay(back);layout();const n=bets.get('main');endRound();$('mine').className+=' over';if(bal)say(n<=bal?`Tap the circle to bet, or deal again for ${short(n)}`:'Tap the circle to bet')}
// the action buttons take the chips' place while a decision is open
function choose(list){return new Promise(r=>{ask={list,done:a=>{ask=null;ui();r(a)}};ui()})}
const stakeNow=()=>busy?H.reduce((s,h)=>s+h.bet,0)+insured:staked();
$('spot').onclick=()=>placeBet('main');
start({max:()=>MAXBET,limit:'Max bet $1,000',limits:'$1,000 a hand. Splits and doubles can go past that.',hint:'Tap the circle to bet',drawBets,go,stake:stakeNow,main:()=>mainLabel('Deal',ask?'Your move':'Dealing'),ui:()=>$('spot').classList.toggle('ready',!busy&&!bets.size&&bal>0),noKey:()=>busy,
 rack:()=>{$('rack').classList.toggle('play',!!ask);return ask?ask.list.map(([k,t,c,off])=>`<button class="act ${c}" data-g="${k}" ${off?'disabled':''}>${t}</button>`).join(''):undefined},
 act:k=>{if(ask&&ask.list.some(x=>x[0]==k&&!x[3]))ask.done(k)},
 keys:k=>{const m={h:'hit',s:'stand',d:'double',p:'split'}[k];if(!m||!ask||!ask.list.some(x=>x[0]==m&&!x[3]))return false;ask.done(m);return true},
 help:()=>`<h2>Blackjack</h2><p class="l">Get closer to 21 than the dealer without going over. Aces count 1 or 11, and faces count 10.</p><p class="l"><b>Table rules:</b> six decks, reshuffled when a quarter is left. Blackjack pays 3 to 2. The dealer checks for blackjack and stands on every 17.</p><p class="l">Double any first two cards, also after a split. Split pairs up to four hands. Split aces get one card each. No surrender.</p><p class="l">On a keyboard: H hit, S stand, D double, P split.</p><p>Played by basic strategy, the house edge is about 0.45%. Insurance is worse, at about 7%. Play money only.</p>`});
