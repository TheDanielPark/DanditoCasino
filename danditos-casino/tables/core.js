/* Shared by every table game: the wallet, chips, bets, cards, sound and cards that pop up. Money is in cents. */
const $=id=>document.getElementById(id),wait=ms=>new Promise(r=>setTimeout(r,ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const money=c=>c>=1e8?'$'+Math.round(c/100).toLocaleString('en-US'):'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}),short=c=>c%100?money(c):'$'+(c/100).toLocaleString('en-US');
let bal=0,busy=false,muted=false;
document.querySelector('#app').insertAdjacentHTML('beforeend',`<div id="dock"><div id="say" aria-live="polite"></div><div id="rack"></div><div id="cash"><div><span>Balance</span><b id="bal"></b></div><button id="allin">All in</button><div><span id="betl">Bet</span><b id="bet"></b></div></div><div id="acts"><button id="out">Collect</button><button id="main"></button><button id="dep">Deposit</button></div></div>`);
document.body.insertAdjacentHTML('beforeend','<div id="pop" aria-live="polite"></div><canvas id="fx" aria-hidden="true"></canvas><div id="over" tabindex="-1" role="dialog" aria-modal="true"></div>');
const say=t=>$('say').textContent=t;

/* ---------- the casino lobby ----------
   The lobby keeps one wallet for every game. It sends {add} when money moves elsewhere, and hears our balance back. */
const inLobby=parent!==window&&window.name=='dandito-lobby';let away=false;
addEventListener('message',e=>{if(!inLobby||e.source!==parent)return;const m=e.data;if(m=='lobby-key')mainKey();if(['log','help','mute'].includes(m?.tool))$(m.tool).click();if(m=='lobby-hide'){away=true;ac&&ac.suspend()}if(m=='lobby-show'){away=false;ac&&ac.resume()}if(Number.isFinite(m?.add)){bal+=m.add;ui()}});
const tellEvent=(ev,n=0)=>{if(inLobby)parent.postMessage({ev,n},'*')};

/* ---------- sound ---------- */
let ac,nb;
const wake=()=>{try{ac||=new(window.AudioContext||window.webkitAudioContext)();if(ac.state!='running')ac.resume()}catch{}};['touchend','click','keydown'].forEach(e=>addEventListener(e,wake,true));
function tone(f,t=0,d=.15,type='triangle',vol=.1,to){if(muted||away||!ac)return;const o=ac.createOscillator(),v=ac.createGain(),s=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+d);v.gain.setValueAtTime(vol,s);v.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(v).connect(ac.destination);o.start(s);o.stop(s+d)}
function noise(t=0,d=.3,f=800,vol=.2,to=f){if(muted||away||!ac)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const b=nb.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
 const n=ac.createBufferSource(),q=ac.createBiquadFilter(),v=ac.createGain(),s=ac.currentTime+t;n.buffer=nb;n.loop=true;q.type='bandpass';q.frequency.setValueAtTime(f,s);q.frequency.exponentialRampToValueAtTime(to,s+d);v.gain.setValueAtTime(vol,s);v.gain.exponentialRampToValueAtTime(.001,s+d);n.connect(q).connect(v).connect(ac.destination);n.start(s);n.stop(s+d)}
const note=(n,t=0,d=.25,v=.12,ty='triangle')=>tone(262*2**(n/12),t,d,ty,v);
const snd={chip:()=>{noise(0,.04,3600,.35);tone(2300,.01,.05,'sine',.08);noise(.05,.03,4200,.2)},card:()=>noise(0,.09,2100,.35,900),flip:()=>noise(0,.12,1300,.3,3000),tick:(f=1500)=>tone(f,0,.03,'square',.04),
 win:n=>[0,4,7,12,16,19].slice(0,3+Math.min(3,n)).forEach((k,i)=>note(k+5,i*.08,.3,.14)),lose:()=>{note(3,0,.25,.09);note(-1,.14,.4,.09)},push:()=>{note(5,0,.2,.09);note(5,.14,.25,.09)},fan:()=>[0,4,7,12,7,12,16,19,24].forEach((n,i)=>{note(n+3,i*.1,.28,.16);note(n-9,i*.1,.2,.04,'square')}),
 cash:()=>{for(let i=0;i<16;i++)tone(1700+Math.random()*1500,i*.05,.09,'triangle',.06)}};

// The next step of an animation. Walk away mid-round and a timer takes over, so the round still finishes and pays
const gone=()=>away||document.hidden,nextFrame=f=>{let ran=false;const g=()=>{if(!ran){ran=true;f()}};requestAnimationFrame(g);setTimeout(g,gone()?40:300)};

/* ---------- confetti ---------- */
const cv=$('fx'),cx=cv.getContext('2d');let P=[],running=false;
const fit=(c,x,w,h)=>{const d=Math.min(2,devicePixelRatio||1);c.width=Math.round(w*d);c.height=Math.round(h*d);x.setTransform(d,0,0,d,0,0)};
const fxSize=()=>fit(cv,cx,innerWidth,innerHeight);addEventListener('resize',fxSize);fxSize();
const GOLD=['#ffd76a','#ff6f9f','#fff1d6'];
function burst(x,y,n,cols=GOLD,v=7){if(calm||gone())return;for(let i=0;i<n;i++){const a=Math.random()*6.3,s=v*(.3+Math.random());P.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-2,l:1,d:.018+Math.random()*.02,s:2+Math.random()*4,c:cols[i%cols.length]})}play()}
function coins(n){if(calm||gone())return;for(let i=0;i<n;i++)P.push({x:Math.random()*innerWidth,y:-20-Math.random()*260,vx:Math.random()*2-1,vy:2+Math.random()*3,l:1,d:.007,s:7+Math.random()*5,c:'#ffd76a',k:1,a:Math.random()*6});play()}
function play(){if(!running){running=true;cv.style.display='block';requestAnimationFrame(loop)}}
function loop(){cx.clearRect(0,0,innerWidth,innerHeight);P=P.filter(p=>(p.l-=p.d)>0&&p.y<innerHeight+30);for(const p of P){p.vy+=p.k?.12:.25;p.x+=p.vx;p.y+=p.vy;cx.globalAlpha=Math.min(1,p.l*2);cx.fillStyle=p.c;cx.beginPath();if(p.k){p.a+=.15;cx.ellipse(p.x,p.y,Math.abs(Math.cos(p.a))*p.s+1,p.s,0,0,7);cx.fill();cx.strokeStyle='#a86a00';cx.lineWidth=2;cx.stroke()}else{cx.arc(p.x,p.y,p.s*p.l+.5,0,7);cx.fill()}}cx.globalAlpha=1;if(P.length)requestAnimationFrame(loop);else{running=false;cx.clearRect(0,0,innerWidth,innerHeight);cv.style.display='none'}}
const mid=el=>{const b=el.getBoundingClientRect();return[b.x+b.width/2,b.y+b.height/2,b.width,b.height]};
let popT;
// the big result: what came back in all, and what that means next to the stake
function result(back,stake,label=''){const e=$('pop'),net=back-stake;e.innerHTML='';const s=document.createElement('small');s.textContent=label;e.append(s,net>0?'+'+money(net):net==0?'Push':'');if(!label)s.remove();e.getAnimations().forEach(a=>a.cancel());
 if(net>0||label||net==0)e.animate([{opacity:0,transform:'scale(.4)'},{opacity:1,transform:'scale(1.12)',offset:.12},{opacity:1,transform:'none',offset:.2},{opacity:1,offset:.8},{opacity:0,transform:'translateY(-18px)'}],{duration:net>0?2000:1400});
 if(net>0){const x=back/Math.max(1,stake);x>=10?(snd.fan(),coins(90)):(snd.win(Math.min(3,x|0)),burst(innerWidth/2,innerHeight*.38,50));}else net==0?snd.push():snd.lose()}

/* ---------- chips and bets ---------- */
const CHIPS=[[25,'#6b7a90','25¢'],[100,'#4a6fd6','$1'],[500,'#c9303f','$5'],[2500,'#1f8f55','$25'],[10000,'#26222e','$100'],[50000,'#7d3cc4','$500']];let chip=100;const SMALL=[...CHIPS],BIG=[[100,'#4a6fd6','$1'],[2500,'#1f8f55','$25'],[50000,'#7d3cc4','$500'],[1000000,'#c9303f','$10K'],[25000000,'#26222e','$250K'],[500000000,'#c98a00','$5M']];
// bigger balances get bigger chips. The set only changes between rounds, with nothing on the table
let big=false;function restock(){if(busy||bets.size)return;const b=bal>=(big?500000:2000000);if(b==big)return;big=b;CHIPS.splice(0,9,...(b?BIG:SMALL));if(!CHIPS.some(x=>x[0]==chip))chip=b?2500:100}
const chipLabel=c=>c<100?c+'¢':c>=1e6?tiny(c):c%100&&c<10000?'$'+(c/100).toFixed(2):'$'+Math.round(c/100);
const chipColor=c=>[...CHIPS].reverse().find(x=>c>=x[0])?.[1]||CHIPS[0][1];
function chipEl(c,size=30){const l=chipLabel(c),e=document.createElement('span');e.className='chip';e.style.cssText=`--k:${chipColor(c)};width:${size}px;height:${size}px;font-size:${Math.min(size*.42,size*1.25/l.length)}px`;e.innerHTML=`<i>${l}</i>`;return e}
let bets=new Map(),hist=[],last=null;
const staked=()=>[...bets.values()].reduce((a,b)=>a+b,0);
// G is the game: {main(): label or null, go(), drawBets(), canBet, keep: bets stay after a round}
let G={};
// All in. With one bet on the table (G.single) it goes straight down. With many, it waits for you to pick the spot
let armed=false;const one=()=>chip;const spare=()=>bal-staked(),maxOne=()=>Math.floor(bal/(G.split?.()||1)),canAll=()=>!busy&&G.canBet!==false&&(G.single?maxOne()>(bets.get(G.single)||0):spare()>0);
function allIn(){if(!canAll())return;const k=G.single;if(!k){armed=!armed;snd.tick(armed?1300:700);ui();return say(armed?`All in: tap where your ${money(spare())} goes`:G.hint||'')}
 if(G.typed)$('amount').blur();const c=maxOne();hist.push([k,c-(bets.get(k)||0)]);bets.set(k,c);snd.chip();G.drawBets(k);ui();say(`All in with ${money(G.stake?G.stake():c)}. Press ${$('main').textContent}`)}
$('allin').onclick=allIn;
function placeBet(k){if(busy||G.canBet===false)return false;const chip=armed?spare():one();if(!chip||staked()+chip>bal){say(bal?'Not enough balance for that chip':'Deposit to start');snd.tick(300);return false}hist.push([k,chip]);bets.set(k,(bets.get(k)||0)+chip);armed=false;snd.chip();G.drawBets(k);ui();return true}
function undo(){if(busy)return;armed=false;const h=hist.pop();if(!h)return;const n=(bets.get(h[0])||0)-h[1];n>0?bets.set(h[0],n):bets.delete(h[0]);snd.tick(700);G.drawBets();ui()}
function clearBets(){if(busy)return;armed=false;bets.clear();hist=[];snd.tick(500);G.drawBets();ui()}
function rebet(){if(busy||!last)return;armed=false;const t=[...last.values()].reduce((a,b)=>a+b,0);if(t>bal)return say('Not enough balance to repeat that bet');bets=new Map(last);hist=[...last];snd.chip();G.drawBets();ui()}
// Plinko and Crash have one bet, so it can be typed too. Chips add to whatever is in the box
function typeBet(){const v=Math.round(parseFloat($('amount').value.replace(/[^\d.]/g,''))*100),c=v>0?Math.min(v,HUGE):0;if(busy)return;if(c){bets.set(G.typed,c);hist=[[G.typed,c]]}else{bets.clear();hist=[]}G.drawBets();ui();if(G.stake()>bal)say(bal?`That is more than your ${money(bal)} balance`:'Deposit to start');else if(c)say('')}
function showBet(){const i=$('amount'),c=bets.get(G.typed)||0;if(document.activeElement!=i)i.value=c?commas(c%100?(c/100).toFixed(2):c/100+''):'';i.style.fontSize=i.value.length>9?'15px':'';i.disabled=busy;$('betbox').classList.toggle('bad',!busy&&G.stake()>bal)}
// with nothing on the table, the main button repeats the last bet and plays it
const canAgain=()=>!busy&&!bets.size&&!!last?.size&&[...last.values()].reduce((a,b)=>a+b,0)<=bal,again=()=>{if(bets.size)return true;if(!canAgain())return false;rebet();return true};
const mainLabel=(t,b)=>busy?[b,false]:canAgain()?[t+' again',true]:[t,bets.size>0];
// a chip slides from one spot on the table to another
async function slide(el,to,ms=450){const a=mid(el),b=mid(to),e=el.cloneNode(true);el.style.visibility='hidden';e.classList.remove('spotchip','new');e.style.cssText+=`;position:fixed;z-index:5;pointer-events:none;left:${a[0]-a[2]/2}px;top:${a[1]-a[3]/2}px`;document.body.append(e);
 if(!calm)e.animate([{transform:'none'},{transform:`translate(${b[0]-a[0]}px,${b[1]-a[1]}px) scale(.8)`}],{duration:ms,easing:'cubic-bezier(.45,0,.3,1)',fill:'forwards'});await wait(calm?1:ms);e.remove()}
// take the money and start a round; false if the balance moved in another game and no longer covers it
function begin(amount=staked()){if(!amount||amount>bal){say(amount?'Not enough balance':'Place a bet first');return false}busy=true;armed=false;bal-=amount;tellEvent('spin');ui();return true}
const pay=c=>{bal+=Math.round(c);ui()};
function endRound(){busy=false;last=new Map(bets);if(!G.keep){bets.clear();hist=[]}G.drawBets();ui()}

function ui(){restock();if(inLobby)parent.postMessage({balance:bal,busy},'*');$('bal').textContent=money(bal);$('bet').textContent=money(G.stake?G.stake():staked());for(const i of['bal','bet'])$(i).style.setProperty('--fit',Math.min(1,9.5/$(i).textContent.length));
 $('allin').disabled=!canAll();$('allin').classList.toggle('on',armed);if(!G.single)$('allin').setAttribute('aria-pressed',armed);
 const m=G.main?.();$('main').textContent=m?.[0]||'Deal';$('main').disabled=!m||m[1]===false;const lock=busy||G.canBet===false;
 $('rack').innerHTML=G.rack?.()??CHIPS.map(([c,k,l])=>`<button class="chip ${c==chip&&!G.typed&&!armed?'on':''}" style="--k:${k};font-size:${l.length>3?'clamp(11px,3vw,13px)':'15px'}" data-c="${c}" aria-label="${l} chip" ${G.typed?'':`aria-pressed="${c==chip}"`} ${lock?'disabled':''}><i>${l}</i></button>`).join('')+(bets.size?`<button class="tool" data-t="undo" ${lock?'disabled':''}>Undo</button><button class="tool" data-t="clear" ${lock?'disabled':''}>Clear</button>`:last&&last.size?`<button class="tool" data-t="rebet" ${lock?'disabled':''}>Rebet</button>`:'');
 $('out').disabled=busy||!bal;$('dep').disabled=busy;if(G.typed)showBet();G.ui?.()}
$('rack').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(G.typed)$('amount').blur();if(b.dataset.c){armed=false;chip=+b.dataset.c;snd.tick(1100);G.onChip?.();ui()}if(b.dataset.t)({undo,clear:clearBets,rebet})[b.dataset.t]();if(b.dataset.g)G.act(b.dataset.g)};

/* ---------- cards ---------- */
const PIP={s:'M12 2C8 8 3 10.5 3 15a4.5 4.5 0 0 0 7.5 3.3L9 22h6l-1.5-3.7A4.5 4.5 0 0 0 21 15c0-4.5-5-7-9-13Z',h:'M12 21.5C5 15.500 2 12 2 8a5.2 5.2 0 0 1 10-2 5.2 5.2 0 0 1 10 2c0 4-3 7.5-10 13.5Z',d:'M12 1.5 20 12l-8 10.5L4 12Z',c:'M12 2a4.6 4.6 0 0 0-4.200 6.500A4.6 4.6 0 1 0 10.600 16L9 22h6l-1.600-6a4.6 4.6 0 1 0 2.800-7.5A4.6 4.6 0 0 0 12 2Z'};
const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],pip=s=>`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${PIP['shdc'[s]]}"/></svg>`,SUIT=['spades','hearts','diamonds','clubs'];
function cardEl(c,down){const e=document.createElement('div');e.className='card in'+(down?' down':'');e.setAttribute('role','img');const name=RANKS[rank(c)]+' of '+SUIT[suit(c)];e.setAttribute('aria-label',down?'Face-down card':name);e.innerHTML=`<div><div class="f ${suit(c)%3?'r':''}"><b>${RANKS[rank(c)]}${pip(suit(c))}</b>${pip(suit(c))}</div><div class="b"></div></div>`;e.flip=()=>{e.classList.remove('down');e.setAttribute('aria-label',name);snd.flip()};snd.card();return e}

/* ---------- history: the last 50 bets, newest first ---------- */
const played=[];
// what happened, then each bet as [name, amount, 1 won / 0 lost / 2 returned], then money in and money back
function record(what,items,stake,back){played.unshift({what,items,stake,back,at:new Date()});if(played.length>50)played.pop()}
const gain=n=>(n>0?'+':n<0?'-':'')+money(Math.abs(n));
function showHistory(){popup(`<h2>Last ${played.length>1?played.length+' bets':'bets'}</h2>`+(played.length?`<ol id="hist">${played.map(({what,items,stake,back,at})=>`<li><div><b>${what}</b>${items.map(([t,a,w])=>`<span class="w${w}">${t}${a?', '+money(a):''}${['',' won',' returned'][w]}</span>`).join('')}</div><div><b class="${back>stake?'up':back<stake?'dn':''}">${back==stake?'Even':gain(back-stake)}</b><span>Bet ${money(stake)}</span><span>${at.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</span></div></li>`).join('')}</ol>`:'<p>Your bets at this table will show up here with their results.</p>'),'Close')}
$('log').onclick=showHistory;

/* ---------- pop-up cards, cashier and keys ---------- */
const open=h=>{const o=$('over');o.innerHTML=`<div class="dlg">${h}</div>`;o.style.display='grid';o.scrollTop=0;o.focus({preventScroll:true});return o},close=()=>{$('over').style.display='none'},isOpen=()=>$('over').style.display=='grid';
const popup=(h,label='Got it')=>{open(h+`<button id="ok">${label}</button>`);$('ok').onclick=close};
$('dep').onclick=()=>{if(busy)return;open('<h2>Deposit</h2><label>Play money $ <input id="amt" type="text" inputmode="decimal" autocomplete="off" maxlength="18" style="width:178px"></label><p id="err" role="alert"></p><div class="two"><button id="put">Deposit</button><button id="no" class="alt">Cancel</button></div>');
 const go=()=>{const c=Math.round(dollars('amt')*100);const no=depositProblem(c);if(no){$('err').textContent=no;return}bal+=c;tellEvent('deposit',c);close();ui();say(G.hint||'Place your bets');snd.cash()};$('put').onclick=go;$('no').onclick=close;$('amt').onkeydown=e=>{if(e.key=='Enter'){e.stopPropagation();go()}};$('amt').focus()};
$('out').onclick=()=>{if(busy||!bal)return;const a=bal;tellEvent('cash',a);bal=0;armed=false;bets.clear();hist=[];G.drawBets();ui();snd.cash();coins(50);if(!inLobby)popup(`<h2>Cashed out</h2><p class="t" style="font-size:40px">${money(a)}</p>`,'Done')};
$('main').onclick=()=>{if(!$('main').disabled)G.go()};
function mainKey(){if(isOpen()){$('ok')?.click();return}if(!$('main').disabled&&!G.noKey?.())$('main').click()}
let tabbed=false;addEventListener('keydown',e=>{if(e.key=='Tab')tabbed=true},true);addEventListener('pointerdown',()=>tabbed=false,true);
addEventListener('keydown',e=>{if(e.key=='Escape'&&isOpen())return close();const a=document.activeElement;if(a?.matches('input'))return;if(!isOpen()&&!e.repeat&&G.keys?.(e.key.toLowerCase()))return e.preventDefault();
 if(e.code!='Space'&&e.key!='Enter')return;if(a?.matches('button,a')&&tabbed&&a.matches(':focus-visible')&&!a.disabled){if(e.repeat)e.preventDefault();return}e.preventDefault();if(e.repeat)return;if(a&&a!=document.body)a.blur();mainKey()});
$('mute').onclick=()=>{muted=!muted;$('snd').setAttribute('d',muted?'M14 6l6 8M20 6l-6 8':'M14 6q3 4 0 8M17 3q6 7 0 14');$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off');if(inLobby)parent.postMessage({muted},'*')};
$('help').onclick=()=>popup(G.help()+`<p><b>All in</b> ${G.single?'puts your whole balance on the bet.':'puts everything you have left on the next spot you tap.'}</p>`);
const start=g=>{G=g;if(g.typed){$('bet').hidden=true;$('bet').insertAdjacentHTML('afterend','<label id="betbox">$<input id="amount" type="text" inputmode="decimal" autocomplete="off" maxlength="18" placeholder="0" aria-label="Bet amount in dollars"></label>');const i=$('amount');i.oninput=typeBet;i.onfocus=()=>i.select();i.onblur=showBet; // only the box: redrawing the chips here would swallow the tap that caused the blur
 i.onkeydown=e=>{if(e.key=='Enter'){e.stopPropagation();i.blur()}}}say(bal?g.hint:'Deposit to start');g.drawBets();ui()};


/* ---------- games you can leave: Mines, HiLo, Flip and Dragon Tower ----------
   One bet. Every right pick raises the multiplier, one wrong pick loses it, and Cash out pays bet x multiplier. */
const run={on:false,mult:0,stake:0,steps:0,lock:false},times=m=>m.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'×';
const runWorth=(m=run.mult)=>Math.round(run.stake*m);
function runStart(){const s=staked();if(run.on||busy||!begin())return false;Object.assign(run,{on:true,mult:0,stake:s,steps:0,lock:false});return true}
function runStep(m,el){run.steps++;run.mult=m;note(Math.min(24,run.steps*2),0,.22,.13);note(Math.min(24,run.steps*2)+7,.07,.28,.1);if(el){const[x,y]=mid(el);burst(x,y,14,undefined,5)}say(`${times(m)}, worth ${money(runWorth())}`)}
async function runEnd(won,what,detail,pause=650){if(!run.on)return;run.on=run.lock=false;const back=won?runWorth():0;if(won){pay(back);result(back,run.stake,times(run.mult));say(`Cashed out at ${times(run.mult)} for ${money(back)}`);snd.cash()}else snd.lose();record(what,[[detail,0,0]],run.stake,back);ui();await wait(pause);endRound()}
// g: {title, deal() after the bet, cash() for the button, ...the rest as for any game}
function runGame(g){start({single:'bet',typed:'bet',keep:true,hint:'Set your bet, then press Bet',drawBets(){},onChip(){if(!busy)placeBet('bet')},stake:()=>busy?run.stake:staked(),
 go(){if(run.on){if(run.steps&&!run.lock)g.cash()}else if(!busy&&runStart()){g.deal();ui()}},main:()=>run.on&&run.steps?[`Cash out\n${money(runWorth())}`,!run.lock]:run.on?[g.wait||'Pick one',false]:['Bet',!busy&&staked()>0&&staked()<=bal],...g,
 ui(){$('main').classList.toggle('two',run.on&&run.steps>0);g.ui?.()}})}
