/* The shared leaderboard. Scores live in a Supabase table (see leaderboard-setup.sql).
   With no settings in leaderboard.js the button stays hidden and the casino plays as normal. */
{
const $=id=>document.getElementById(id),cfg=window.LEADERBOARD||{},url=String(cfg.url||'').trim().replace(/\/+$/,'').replace(/\/rest\/v1$/,''),key=String(cfg.key||'').trim();
const MIN_BUY=50000,MIN_SPINS=25,money=c=>'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:c%100?2:0,maximumFractionDigits:2});
const brief=n=>new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1}).format(n),small=c=>c>=1e8?'$'+brief(c/100):money(c);
const pct=g=>(g>=1e5?brief(g):g>=100?Math.round(g).toLocaleString('en-US'):(Math.round(g*10)/10).toString())+'%';
const secret=key.startsWith('sb_secret_')||(()=>{try{return JSON.parse(atob(key.split('.')[1])).role=='service_role'}catch{return false}})();
const on=/^https?:\/\//.test(url)&&key&&!secret;let mine=null,tab='all',kind='slots',ask=0;
const KINDS={slots:['Slots','Runs played only on slots.'],tables:['Table games','Runs played only on table games.'],mixed:['Combined','Runs that mixed slots and table games.'],extra:['Crazy','Runs with any Crazy mode play, slots and table games together.']},kindOf=r=>r.off?'extra':r.slots&&r.tables?'mixed':r.tables?'tables':'slots';
if(secret)console.error('leaderboard.js holds a SECRET key. Remove it, make a new one in Supabase, and use the publishable key.');
async function call(path,opt={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(url+'/rest/v1/'+path,{...opt,signal:c.signal,headers:{apikey:key,'Content-Type':'application/json',...opt.headers}});if(!r.ok)throw new Error(r.status+' '+(await r.text()).slice(0,200));return opt.method=='POST'?null:await r.json()}finally{clearTimeout(t)}}
// a name's 5 best runs, so people can show off without one person filling the board
const PER_NAME=5,same=(a,b)=>String(a).trim().toLowerCase()==String(b).trim().toLowerCase();
const best=rows=>{const seen={};return rows.filter(r=>{const k='n'+String(r.name).trim().toLowerCase();return(seen[k]=(seen[k]||0)+1)<=PER_NAME})};
const top=(since,k)=>call('scores?select=id,name,buy_in,cash_out,spins,gain,created_at&order=gain.desc,created_at.asc&limit=200'+(k?'&kind=eq.'+k:'&kind=neq.extra')+(since?'&created_at=gte.'+encodeURIComponent(since):'')).then(best);
async function load(){const n=++ask;$('rows').replaceChildren();$('bmsg').textContent='Loading scores...';
 try{const rows=(await top(tab=='week'?new Date(Date.now()-6048e5).toISOString():'',kind)).slice(0,20);if(n!=ask)return;
  // the run just posted: the newest match, in case an older run had the same numbers
  const my=mine&&rows.filter(r=>r.name==mine.name&&r.buy_in==mine.buy_in&&r.cash_out==mine.cash_out&&r.spins==mine.spins).sort((a,b)=>b.id-a.id)[0];
  $('bmsg').textContent=rows.length?'':tab=='week'?'No scores in the last 7 days. Go take the top spot.':'No scores yet. Be the first.';
  rows.forEach((r,i)=>{const li=document.createElement('li'),add=(p,t,x)=>{const e=document.createElement(t);e.textContent=x;p.append(e);return e};add(li,'i',i+1);const d=add(li,'div','');add(d,'strong',r.name);const m=add(d,'small','');add(m,'span',`${small(r.buy_in)} to ${small(r.cash_out)}`);add(m,'span',new Date(r.created_at).toLocaleDateString('en-US',{month:'short',day:'numeric'}));const w=add(li,'div','');w.className='gain';add(w,'em','+'+pct(+r.gain));add(w,'small',(r.spins>=1e5?brief(r.spins):r.spins.toLocaleString('en-US'))+(kind=='tables'?' round':' spin')+(r.spins==1?'':'s'));
   if(r==my)li.className='me';$('rows').append(li)});
  // a run under a name that already has 5 better ones is saved but not shown, so say why
  if(mine&&!my){$('bmsg').textContent=rows.filter(r=>same(r.name,mine.name)).length>=PER_NAME?`Saved, but ${mine.name} already has ${PER_NAME} better runs here, and that’s the most one name can show.`:'Saved, but it didn’t make this list.'}}
 catch(e){if(n!=ask)return;console.warn('Leaderboard:',e);$('bmsg').textContent='The leaderboard isn’t answering right now. Try again in a minute.'}}
const tabs=()=>document.querySelectorAll('.tabs button'),pickTab=()=>{tabs().forEach(b=>b.setAttribute('aria-pressed',b.dataset.t==tab||b.dataset.k==kind));$('kindtext').textContent=KINDS[kind][1];load()};
// opens on the board for the room you are in, or for the run just posted
const openBoard=keep=>{if(keep!==true){mine=null;kind=houseMode?'extra':$('games').classList.contains('six')?'tables':'slots'}
 const row=document.querySelector('.kinds');if('mode'in document.body.dataset&&!row.classList.contains('four')){row.classList.add('four');const b=document.createElement('button');b.dataset.k='extra';b.textContent=KINDS.extra[0];row.append(b)}
 $('board').showModal();$('board').scrollTop=0;pickTab()};
async function teaser(){try{const[r]=await top('');$('lbtop').textContent=r?`${r.name} +${pct(+r.gain)}`:''}catch{}}
document.querySelectorAll('.tabs').forEach(t=>t.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k)kind=b.dataset.k;else tab=b.dataset.t;pickTab()});$('lb').onclick=openBoard;$('bno').onclick=()=>$('board').close();
// pressing outside the leaderboard closes it too, but not a drag that started inside
{const b=$('board'),outside=e=>{const r=b.getBoundingClientRect();return e.target==b&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)};let down=false;
b.addEventListener('pointerdown',e=>{down=outside(e)});b.addEventListener('click',e=>{if(down&&outside(e))b.close();down=false})}
for(const id of['board','result'])$(id).addEventListener('close',()=>window.backToGame?.());
let run=null;
// Shown after every cash-out. Runs that qualify can also be posted.
window.showResult=r=>{
 const up=r.out>r.buy,even=r.out==r.buy,g=r.buy?Math.abs(r.out-r.buy)/r.buy*100:0,p=g&&g<.05?'under 0.1%':pct(g),known=r.ok&&r.buy;
 const why=!on||!known?'-':!up?'Finish ahead to post a score on the leaderboard.':r.buy<MIN_BUY?`The leaderboard starts at a ${money(MIN_BUY)} buy-in, so this one can’t be posted.`:r.spins<MIN_SPINS?`The leaderboard needs ${MIN_SPINS} spins or rounds, so this one can’t be posted.`:'';
 run=why?null:r;$('rh').textContent=!known?'Cashed out':even?'You broke even':up?`You’re up ${p}!`:`You’re down ${p}`;
 $('rs').replaceChildren(...(known?[['Bought in',money(r.buy)],['Cashed out',money(r.out)],[up?'Won':even?'Won or lost':'Lost',money(Math.abs(r.out-r.buy))],['Change',(up?'+':even?'':'-')+p.replace('under ',''),up?'up':even?'':'down'],['Spins and rounds',r.spins.toLocaleString('en-US')]]:[['Cashed out',money(r.out)]]).map(([k,v,c])=>{const d=document.createElement('div'),t=document.createElement('dt'),x=document.createElement('dd');t.textContent=k;x.textContent=v;if(c)x.className=c;d.append(t,x);return d}));
 $('rp').textContent=why=='-'?'':why||`This run goes on the ${KINDS[kindOf(r)][0]} board.`;
 for(const id of['rl','rnote'])$(id).hidden=!!why;$('rpost').style.display=why?'none':'';$('rno').textContent=why?'Done':'Not now';$('rname').required=!why;$('rerr').textContent='';$('rpost').disabled=false;$('rpost').textContent='Post it';
 try{$('rname').value=localStorage.getItem('dc-name')||''}catch{}
 if(!$('result').open)$('result').showModal();$('result').scrollTop=0;(why?$('rno'):$('rname')).focus()};
$('rno').onclick=()=>$('result').close();
$('rform').onsubmit=async e=>{e.preventDefault();if($('rpost').disabled||!run)return;const name=$('rname').value.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff<>]/g,'').replace(/\s+/g,' ').trim().slice(0,16);if(!name){$('rerr').textContent='Add a name first.';return}
 $('rpost').disabled=true;$('rpost').textContent='Posting...';$('rerr').textContent='';const row={name,buy_in:run.buy,cash_out:run.out,spins:run.spins,kind:kindOf(run)};
 try{await call('scores',{method:'POST',headers:{Prefer:'return=minimal'},body:JSON.stringify(row)});try{localStorage.setItem('dc-name',name)}catch{}mine=row;kind=row.kind;run=null;$('result').close();tab='all';openBoard(true);teaser()}
 catch(err){console.warn('Leaderboard:',err);$('rpost').disabled=false;$('rpost').textContent='Try again';$('rerr').textContent=/too many scores/i.test(err.message)?'The board is busy. Wait a minute and try again.':'That didn’t post. Check your connection and try again.'}};
if(on){$('lb').hidden=false;$('fine').textContent='Play money only. One balance for every game.';teaser()}
}
