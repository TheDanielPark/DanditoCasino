/* Deposits stop at $100,000 a run, counted from your first deposit until you cash out or run out. Amounts are in cents.
   Inside the casino the lobby counts for every game together and tells each one what is left. */
const DEPOSIT_CAP=10000000;
const deposits={used:0,left:null,
 room(balance){if(this.left!=null)return this.left;if(!balance)this.used=0;return Math.max(0,DEPOSIT_CAP-this.used)},
 // why this deposit can't go through, or nothing if it can
 problem(c,balance){if(houseMode)return!(c>0)?'Enter an amount of $0.01 or more':c<=HUGE?'':'Even this place can’t cover that. Try $100 billion or less';const room=this.room(balance),$=n=>'$'+(n/100).toLocaleString('en-US',{minimumFractionDigits:n%100?2:0,maximumFractionDigits:2});
  if(!(c>0))return'Enter an amount of $0.01 or more';if(c<=room)return'';
  return room==DEPOSIT_CAP?`The most you can deposit is ${$(room)}`:room?`The limit is ${$(DEPOSIT_CAP)} a run. You can add ${$(room)} more`:`You have reached the ${$(DEPOSIT_CAP)} limit. Cash out to start a new run`},
 took(c){if(houseMode)return;this.used+=c;if(this.left!=null)this.left-=c}};
addEventListener('message',e=>{if(parent!==window&&e.source===parent&&Number.isFinite(e.data?.left))deposits.left=e.data.left});

/* ---------- table settings sent by the lobby ---------- */
let houseMode=0;const HUGE=1e13,setMode=m=>{if(m!=houseMode){houseMode=m;window.onMode?.(m)}};
addEventListener('message',e=>{if(parent!==window&&e.source===parent&&Number.isInteger(e.data?.mode))setMode(e.data.mode)});
addEventListener('click',()=>{const a=document.getElementById('amt');if(a&&houseMode)a.placeholder='Any amount'});
// long amounts, shortened to fit small labels
const tiny=c=>{const f=(n,u)=>'$'+n.toLocaleString('en-US',{maximumFractionDigits:n<100?1:0})+u;return c>=1e11?f(c/1e11,'B'):c>=1e8?f(c/1e8,'M'):c>=1e6?f(c/1e5,'K'):null};
// an extra multiplier spin after a bonus
const BOOSTS=[[3,30],[5,32],[10,24],[20,9],[50,4],[100,1]];let boosted=0;
const boostNote=()=>{const m=boosted;boosted=0;return m?`<p><b>×${m} multiplier included</b></p>`:''};
async function boost2(win,{money,tone,coins}){
 if(houseMode<2||!win)return win;const wait=ms=>new Promise(r=>setTimeout(r,ms)),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 let r=Math.random()*BOOSTS.reduce((s,b)=>s+b[1],0),m=3;for(const[x,w]of BOOSTS)if((r-=w)<0){m=x;break}
 const o=document.createElement('div');o.id='boost2';o.innerHTML=`<style>#boost2{position:fixed;inset:0;z-index:7;display:grid;place-content:center;justify-items:center;gap:16px;text-align:center;background:radial-gradient(circle,#5b0aa8ee,#0c0220f7 75%);color:#fff;padding:12px}#boost2 p{font-size:24px;line-height:1.1;margin:0}#boost2 .rays{position:absolute;inset:-60%;background:repeating-conic-gradient(#ff2e9a55 0 10deg,#ffd23d44 10deg 20deg,#27e0ff44 20deg 30deg);animation:b2 14s linear infinite;opacity:.55}#boost2>*:not(.rays):not(style){position:relative}@keyframes b2{to{transform:rotate(360deg)}}#boost2 .w{width:min(86vw,460px);height:150px;overflow:hidden;border-radius:26px;background:#12042b;box-shadow:0 0 0 6px #ffd23d,0 0 60px #ff2e9a}#boost2 .s{will-change:transform}#boost2 .s b{display:block;height:150px;font-size:100px;line-height:158px;color:#fff}#boost2 .m10{color:#27e0ff!important}#boost2 .m20,#boost2 .m50{color:#ff5bb0!important}#boost2 .m100{color:#ffd23d!important}#boost2 .t{font-size:clamp(30px,9vw,64px);line-height:1.1;font-weight:900}@media(prefers-reduced-motion:reduce){#boost2 .rays{animation:none}}</style><div class="rays"></div><p>CRAZY MULTIPLIER</p><div class="w"><div class="s"></div></div><div class="t">${money(win)}</div>`;
 const list=[];while(list.length<34)for(const x of[3,20,5,100,10,50])list.push(x);const at=list.length;list.push(m,5);const s=o.querySelector('.s'),t=o.querySelector('.t');s.innerHTML=list.map(x=>`<b class="m${x}">×${x}</b>`).join('');document.body.append(o);
 const D=still?1:4200;if(!still)s.animate([{transform:'none'},{transform:`translateY(-${at*150}px)`}],{duration:D,easing:'cubic-bezier(.12,.72,.12,1)',fill:'forwards'});else s.style.transform=`translateY(-${at*150}px)`;
 for(let i=0;i<24&&!still;i++)tone(420+i*38,.02+D/1000*(1-(1-i/24)**.42),.06,'square',.05);
 await wait(D+150);s.children[at].animate([{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:420});[0,4,7,12,16,19,24].forEach((n,i)=>tone(392*2**(n/12),i*.07,.35,'triangle',.16));coins(m>=20?160:80);await wait(650);
 const total=win*m,N=still?1:40;for(let i=1;i<=N;i++){t.textContent=money(Math.round(win+(total-win)*(1-(1-i/N)**2)));if(i%2)tone(500+i*26,0,.05,'triangle',.08);await wait(still?1:46)}
 t.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:400});coins(m>=20?200:100);await wait(1300);o.remove();boosted=m;return total}
