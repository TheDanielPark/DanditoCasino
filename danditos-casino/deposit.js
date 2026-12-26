/* Shared by the lobby and every game. Amounts are in cents. */
const HUGE=1e13;let houseMode=0; // set by the lobby
const depositProblem=c=>!(c>0)?'Enter an amount of $0.01 or more':c<=HUGE?'':'Even this place can’t cover that. Try $100 billion or less';
/* Saving battery. A page rests when the lobby hides it, or after 20 quiet seconds: endless decorations hold still until the next touch.
   Drawing loops check resting, and start again on the wakeup event */
let resting=false;{let last=performance.now(),off=false;const st=document.createElement('style');st.textContent='html.rest *,html.rest *::before,html.rest *::after{animation-play-state:paused!important}';document.head.append(st);
 const rest=on=>{if(on==resting)return;resting=on;document.documentElement.classList.toggle('rest',on);if(!on)setTimeout(()=>dispatchEvent(new Event('wakeup')))},up=()=>{last=performance.now();if(!off)rest(false)};
 for(const e of['pointerdown','keydown','focus'])addEventListener(e,up,true);
 addEventListener('message',e=>{if(parent===window||e.source!==parent)return up(); // a game talking to the lobby wakes it
  if(e.data=='lobby-hide'){off=true;rest(true)}if(e.data=='lobby-show'){off=false;up()}if(e.data=='lobby-key')up()});
 // anything with an end that is still moving means a spin or a bonus is going on
 setInterval(()=>{if(off||resting||document.hidden)return;if(document.getAnimations().some(a=>a.playState=='running'&&a.effect?.getTiming().iterations!=Infinity))last=performance.now();else if(performance.now()-last>20000)rest(true)},2500)}
// amounts are typed with commas: 1,250,000.50
const commas=s=>{const[a,...d]=String(s).replace(/[^\d.]/g,'').split('.');return a.replace(/^0+(?=\d)/,'').replace(/\B(?=(\d{3})+$)/g,',')+(d.length?'.'+d.join('').slice(0,2):'')};
const dollars=id=>+document.getElementById(id).value.replace(/[^\d.]/g,'');
addEventListener('input',e=>{const i=e.target;if(i.id!='amt'&&i.id!='amount')return;const right=i.value.slice(i.selectionEnd).replace(/,/g,'').length;i.value=commas(i.value);let p=i.value.length,n=right;while(p>0&&n>0)if(i.value[--p]!=',')n--;i.setSelectionRange(p,p);if(i.id=='amount')i.style.fontSize=i.value.length>9?'15px':''});
addEventListener('message',e=>{if(parent!==window&&e.source===parent&&Number.isInteger(e.data?.mode)&&e.data.mode!=houseMode){houseMode=e.data.mode;window.onMode?.()}});
const lucky=(p,pick)=>houseMode&&Math.random()<p?pick():null;
// Tapping beside a card does the same as its button, and tapping a big win moves it along.
// Cards with something to type in or choose from stay put
addEventListener('click',e=>{const t=e.target;if(t.id=='over'&&!t.querySelector('input'))(t.querySelector('#ok')||t.querySelector('#no'))?.click();
 if(t.closest?.('#bigw,#big')){const b=document.getElementById('spin');if(b&&!b.disabled)b.click()}});
// long amounts, shortened to fit small labels
const tiny=c=>{const f=(n,u)=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:n<100?1:0})+u;return c>=1e11?f(c/1e11,'B'):c>=1e8?f(c/1e8,'M'):c>=1e6?f(c/1e5,'K'):null};
// extra spin after a bonus
const BOOSTS=[[2,40],[3,30],[5,19],[10,9],[25,2]];let boosted=0;
const boostNote=()=>{const m=boosted,w=boostedBy;boosted=0;boostedBy='';return w+(m?`<p><b>×${m} multiplier included</b></p>`:'')};
async function boost2(win,{money,tone,coins}){
 if(!houseMode||!win)return win;const wait=ms=>new Promise(r=>setTimeout(r,ms)),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let r=Math.random()*BOOSTS.reduce((s,b)=>s+b[1],0),m=2;for(const[x,w]of BOOSTS)if((r-=w)<0){m=x;break}
 const o=document.createElement('div');o.id='boost2';o.innerHTML=`<style>#boost2{position:fixed;inset:0;z-index:7;display:grid;place-content:center;justify-items:center;gap:16px;text-align:center;background:radial-gradient(circle,#5b0aa8ee,#0c0220f7 75%);color:#fff;padding:12px}#boost2 p{font-size:24px;line-height:1.1;margin:0}#boost2 .rays{position:absolute;inset:-60%;background:repeating-conic-gradient(#ff2e9a55 0 10deg,#ffd23d44 10deg 20deg,#27e0ff44 20deg 30deg);animation:b2 14s linear infinite;opacity:.55}#boost2>*:not(.rays):not(style){position:relative}@keyframes b2{to{transform:rotate(360deg)}}#boost2 .w{width:min(86vw,460px);height:150px;overflow:hidden;border-radius:26px;background:#12042b;box-shadow:0 0 0 6px #ffd23d,0 0 60px #ff2e9a}#boost2 .s{will-change:transform}#boost2 .s b{display:block;height:150px;font-size:100px;line-height:158px;color:#fff}#boost2 .m10{color:#27e0ff!important}#boost2 .m5{color:#ff5bb0!important}#boost2 .m25{color:#ffd23d!important}#boost2 .t{font-size:clamp(30px,9vw,64px);line-height:1.1;font-weight:900}@media(prefers-reduced-motion:reduce){#boost2 .rays{animation:none}}</style><div class="rays"></div><p>CRAZY MULTIPLIER</p><div class="w"><div class="s"></div></div><div class="t">${money(win)}</div>`;
 const list=[];while(list.length<24)for(const x of[2,10,3,25,5])list.push(x);const at=list.length;list.push(m,3);const s=o.querySelector('.s'),t=o.querySelector('.t');s.innerHTML=list.map(x=>`<b class="m${x}">×${x}</b>`).join('');document.body.append(o);
 const D=still?1:2800;if(!still)s.animate([{transform:'none'},{transform:`translateY(-${at*150}px)`}],{duration:D,easing:'cubic-bezier(.12,.72,.12,1)',fill:'forwards'});else s.style.transform=`translateY(-${at*150}px)`;
 for(let i=0;i<24&&!still;i++)tone(420+i*38,.02+D/1000*(1-(1-i/24)**.42),.06,'square',.05);
 await wait(D+150);s.children[at].animate([{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:420});[0,4,7,12,16,19,24].forEach((n,i)=>tone(392*2**(n/12),i*.07,.35,'triangle',.16));coins(m>=10?160:80);await wait(650);
 const total=win*m,N=still?1:40;for(let i=1;i<=N;i++){t.textContent=money(Math.round(win+(total-win)*(1-(1-i/N)**2)));if(i%2)tone(500+i*26,0,.05,'triangle',.08);await wait(still?1:46)}
 t.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:400});coins(m>=10?200:100);await wait(900);o.remove();boosted=m;return total}
/* Starting a bonus with more than the usual three multiplies everything it pays: four ×2, five ×5, six ×10 */
const moreOf=n=>n>5?10:n>4?5:n>3?2:1;let moreBy=1,moreWhy='';
const moreCss='<style>#more{position:fixed;inset:0;z-index:7;display:grid;place-content:center;justify-items:center;gap:10px;text-align:center;overflow:hidden;background:radial-gradient(circle,#c2410ce8,#2a0a12f5 78%);color:#fff;padding:12px}#more i{position:absolute;inset:-60%;background:repeating-conic-gradient(#ffd23d3d 0 9deg,#0000 9deg 18deg);animation:mspin 16s linear infinite}@keyframes mspin{to{transform:rotate(360deg)}}#more>*:not(i):not(style){position:relative}#more p{margin:0;font-size:clamp(20px,6vw,30px);line-height:1.12;max-width:15em}#more .x{font-size:clamp(96px,32vw,170px);line-height:1;color:#ffd23d;-webkit-text-stroke:14px #2a0a12;paint-order:stroke fill}#more .a{font-size:clamp(34px,11vw,60px);line-height:1.1}</style><i></i>';
const moreBox=h=>{const o=document.createElement('div');o.id='more';o.innerHTML=moreCss+h;document.body.append(o);o.animate([{opacity:0},{opacity:1}],{duration:160});return o},moreWait=ms=>new Promise(r=>setTimeout(r,ms)),slamX=e=>e.animate([{transform:'scale(4) rotate(-14deg)',opacity:0},{transform:'scale(.86)',opacity:1,offset:.6},{transform:'none'}],{duration:480,easing:'ease-in'});
async function moreX(n,word,{tone,coins}){document.getElementById('mbadge')?.remove();moreBy=moreOf(n);moreWhy=`${n} ${word}`;if(moreBy<2)return;
 const o=moreBox(`<p><b>${moreWhy}!</b></p><div class="x" style="visibility:hidden">×${moreBy}</div><p>on everything this bonus pays</p>`),x=o.querySelector('.x');[0,4,7].forEach((k,i)=>tone(392*2**(k/12),i*.09,.3,'triangle',.14));await moreWait(480);x.style.visibility='';slamX(x);await moreWait(290);[0,4,7,12,16,19].forEach((k,i)=>tone(523*2**(k/12),i*.05,.4,'triangle',.15));tone(70,0,.4,'sine',.4,38);coins(20*Math.min(5,moreBy));await moreWait(1500);
 const b=document.createElement('div');b.id='mbadge';b.textContent='×'+moreBy;b.style.cssText=`position:fixed;z-index:5;right:8px;top:${document.documentElement.classList.contains('solo')?46:6}px;min-width:46px;padding:7px 9px 5px;border-radius:14px;background:#ffd23d;color:#2a0a12;box-shadow:0 0 0 3px #2a0a12,0 4px 0 3px #2a0a12;font-size:24px;line-height:1;text-align:center;transform:rotate(6deg);pointer-events:none`;document.body.append(b);b.animate([{transform:'translate(-40vw,40vh) scale(3)'},{transform:'rotate(6deg)'}],{duration:420,easing:'ease-in'});o.remove()}
async function moreEnd(win,{money,tone,coins}){const m=moreBy;moreBy=1;document.getElementById('mbadge')?.remove();if(m<2)return win;const total=win*m;
 const o=moreBox(`<p>${moreWhy}</p><div class="a">${money(win)}</div><div class="x" style="visibility:hidden">×${m}</div>`),x=o.querySelector('.x'),a=o.querySelector('.a');await moreWait(650);x.style.visibility='';slamX(x);await moreWait(290);tone(70,0,.4,'sine',.4,38);await moreWait(260);
 for(let i=1;i<=34;i++){a.textContent=money(Math.round(win+(total-win)*(1-(1-i/34)**2)));if(i%2)tone(480+i*28,0,.05,'triangle',.08);await moreWait(28)}
 a.animate([{transform:'none'},{transform:'scale(1.25)'},{transform:'none'}],{duration:380});[0,4,7,12,16].forEach((k,i)=>tone(523*2**(k/12),i*.06,.35,'triangle',.15));coins(60);boostedBy=`<p><b>${moreWhy}: ×${m} included</b></p>`;await moreWait(950);o.remove();return total}
let boostedBy='';
/* The win text between the buttons. Digits differ in width, so a total that barely fits would wrap and unwrap on every tick.
   It stays on one line while it fits; once it doesn't, the words and the amount get a line each and stay that way until the text gets shorter */
{const el=document.getElementById('info');let len=0,two=false;if(el)new MutationObserver(()=>{const t=el.textContent,n=t.length;if(n==len)return;if(n<len)two=false;len=n;const s=el.style;s.fontSize=s.whiteSpace=s.wordSpacing='';if(!/\$/.test(t)||t.split(' ').length>2)return;
 const r=document.createRange(),wide=()=>{r.selectNodeContents(el);return r.getBoundingClientRect().width*1.08+6},room=el.clientWidth;if(!room)return;if(!two){s.whiteSpace='nowrap';if(wide()<=room)return;two=true}
 s.whiteSpace='normal';s.wordSpacing='100vw';const c=document.createElement('span');c.style.cssText='position:absolute;visibility:hidden;white-space:nowrap;word-spacing:0;left:0;top:0';c.textContent=t.split(' ').at(-1);el.parentNode.append(c);c.style.font=getComputedStyle(el).font;const w=c.offsetWidth*1.08+6,f=parseFloat(getComputedStyle(el).fontSize);c.remove();s.fontSize=Math.max(11,Math.min(20,f,f*room/w))+'px'}).observe(el,{childList:true,characterData:true,subtree:true})}
