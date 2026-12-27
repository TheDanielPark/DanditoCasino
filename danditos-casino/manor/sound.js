/* Sounds of the house, made on the spot. Everything passes through one echo, so it all seems to happen in the same empty halls.
   get() gives the sound engine, off() says whether to stay quiet */
function HouseSound(get,off){
let ac=null,dry,wet,out,nb,bed=[],beat=0;const rnd=Math.random;
function setup(){const a=get();if(!a)return false;if(ac==a)return true;ac=a;out=ac.createDynamicsCompressor();out.threshold.value=-16;out.ratio.value=6;out.connect(ac.destination);dry=ac.createGain();dry.gain.value=2.2;dry.connect(out);wet=ac.createGain();wet.gain.value=1.1;const c=ac.createConvolver(),n=ac.sampleRate*2.4|0,b=ac.createBuffer(2,n,ac.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);let l=0;for(let i=0;i<n;i++){const t=i/n;l+=(rnd()*2-1-l)*(.55-.45*t);d[i]=l*(1-t)**2.6*(i<900?i/900:1)}}c.buffer=b;wet.connect(c).connect(out);
 nb=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;return true}
const ready=()=>!off()&&setup();
const env=(v,t,a,d)=>{const g=ac.createGain(),s=ac.currentTime+t;g.gain.setValueAtTime(.0001,s);g.gain.linearRampToValueAtTime(v,s+a);g.gain.exponentialRampToValueAtTime(.0001,s+a+d);return g};
const send=(g,e=.5,pan=0)=>{let n=g;if(pan&&ac.createStereoPanner){n=ac.createStereoPanner();n.pan.value=pan;g.connect(n)}n.connect(dry);const w=ac.createGain();w.gain.value=e;n.connect(w).connect(wet)};
function osc(f,{t=0,a=.005,d=.3,v=.2,type='sine',to,echo=.4,lp,pan,bend}={}){if(!ready())return;const o=ac.createOscillator(),g=env(v,t,a,d),s=ac.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,s);if(to)o.frequency.exponentialRampToValueAtTime(to,s+a+d);if(bend)bend(o.frequency,s);let n=o;if(lp){n=ac.createBiquadFilter();n.type='lowpass';n.frequency.value=lp;o.connect(n)}n.connect(g);send(g,echo,pan);o.start(s);o.stop(s+a+d+.05)}
function hiss(f,{t=0,a=.004,d=.2,v=.3,to,q=1,type='bandpass',echo=.4,pan}={}){if(!ready())return;const n=ac.createBufferSource(),b=ac.createBiquadFilter(),g=env(v,t,a,d),s=ac.currentTime+t;n.buffer=nb;n.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,s);if(to)b.frequency.exponentialRampToValueAtTime(to,s+a+d);n.connect(b).connect(g);send(g,echo,pan);n.start(s,rnd()*2);n.stop(s+a+d+.05)}
// the low hum and the wind outside
function start(){if(!setup()||bed.length)return;const g=ac.createGain();g.gain.setValueAtTime(.0001,ac.currentTime);g.gain.linearRampToValueAtTime(off()?.0001:1,ac.currentTime+2.5);g.connect(out);const keep=[g];for(const[f,v,ty]of[[41.2,.08,'sine'],[43.1,.07,'sine'],[82.9,.022,'triangle'],[61.7,.03,'sine']]){const o=ac.createOscillator(),x=ac.createGain();o.type=ty;o.frequency.value=f;x.gain.value=v;o.connect(x).connect(g);o.start();keep.push(o)}
 const n=ac.createBufferSource(),b=ac.createBiquadFilter(),x=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain(),l2=ac.createOscillator(),lv=ac.createGain();n.buffer=nb;n.loop=true;b.type='bandpass';b.Q.value=5;b.frequency.value=420;x.gain.value=.05;l.frequency.value=.083;lg.gain.value=170;l.connect(lg).connect(b.frequency);l2.frequency.value=.13;lv.gain.value=.03;l2.connect(lv).connect(x.gain);n.connect(b).connect(x).connect(g);n.start();l.start();l2.start();keep.push(n,l,l2);bed=keep}
const quiet=(v,s=.2)=>{if(bed[0]){const g=bed[0].gain;g.cancelScheduledValues(ac.currentTime);g.setTargetAtTime(v,ac.currentTime,s)}};
const thump=(v=.4,t=0)=>{osc(74,{t,d:.2,v,to:36,echo:.25})};
const pulse=ms=>{clearInterval(beat);if(ms)beat=setInterval(()=>{thump(.34);thump(.24,.17)},ms)};
const API={start,mute(){quiet(off()?.0001:1)},
 stop(){pulse(0);for(const b of bed)try{b.stop?b.stop():b.disconnect()}catch{}bed=[]},
 step(stone,fast){const p=(rnd()-.5)*.3;if(stone){hiss(1500,{d:.05,v:.12,q:.8,pan:p});osc(120,{d:.09,v:.16,to:60,echo:.5})}else{osc(105+rnd()*20,{d:.11,v:fast?.4:.32,to:48,echo:.35,pan:p});hiss(320,{d:.07,v:fast?.2:.1,q:.7,pan:p});if(!fast&&rnd()<.22)API.creak(.35,.05)}},
 creak(v=1,t=0){if(!ready())return;const f=46+rnd()*22,d=.45+rnd()*.5;osc(f,{t,a:.08,d,v:.10*v,type:'sawtooth',lp:1500,echo:.6,bend:(p,s)=>{for(let i=0;i<9;i++)p.linearRampToValueAtTime(f*(1+rnd()*.7),s+d*i/9)}});hiss(900+rnd()*500,{t,a:.1,d:d*.8,v:.03*v,q:14,to:1500})},
 click(){hiss(3400,{d:.02,v:.16,q:2,echo:.15});osc(900,{d:.015,v:.05,type:'square',echo:.1})},
 buzz(){for(let i=0;i<9;i++)osc(100+rnd()*6,{t:i*.17+rnd()*.05,d:.07+rnd()*.05,v:.05,type:'sawtooth',lp:2400})},
 pop(){hiss(4200,{d:.05,v:.35,q:.7});osc(420,{d:.06,v:.18,to:90});for(let i=0;i<5;i++)osc(3000+rnd()*3000,{t:.03+rnd()*.16,d:.08,v:.025})},
 scrape(){hiss(700,{a:.2,d:.45,v:.10,q:6,to:1300})},
 glass(){hiss(5200,{d:.22,v:.5,q:.6,to:2500});osc(170,{d:.1,v:.3,to:60});for(let i=0;i<26;i++)osc(1900+rnd()*5200,{t:rnd()**1.6*.75,d:.06+rnd()*.2,v:.05*(1-i/40),pan:rnd()*1.2-.6})},
 squeak(){for(let i=0;i<5;i++)osc(2300+rnd()*700,{t:i*.12+rnd()*.03,a:.01,d:.05,v:.07,to:3300+rnd()*500,pan:.3-i*.12});for(let i=0;i<12;i++)hiss(2600,{t:i*.06,d:.018,v:.09,q:2})},
 thunder(){hiss(1500,{a:.01,d:.5,v:.45,q:.4,to:180,type:'lowpass'});hiss(130,{t:.05,a:.12,d:3,v:.8,q:.4,to:45,type:'lowpass',echo:.8});for(let i=0;i<5;i++)hiss(180+rnd()*120,{t:.3+i*.36+rnd()*.2,a:.07,d:.6,v:.38,q:.5,to:60,type:'lowpass'})},
 slam(){osc(95,{d:.3,v:.7,to:34,echo:.8});hiss(420,{d:.13,v:.6,q:.5,echo:.8});hiss(2200,{d:.05,v:.2});for(let i=0;i<4;i++)hiss(1700,{t:.1+i*.05,d:.03,v:.07*(1-i*.2),q:3})},
 knock(){[.55,.8,1.05].forEach(t=>{osc(150,{t,d:.08,v:.26,to:80,echo:.7});hiss(600,{t,d:.04,v:.14,q:1,echo:.7})})},
 breath(){hiss(620,{a:.45,d:.5,v:.3,q:2.2,to:900,echo:.5,pan:.5});hiss(800,{t:1,a:.2,d:.75,v:.34,q:2,to:430,echo:.5,pan:.5})},
 giggle(){[0,.13,.25,.36,.5].forEach((t,i)=>osc(760-i*38,{t,a:.02,d:.09,v:.055,to:620-i*30,type:'triangle',lp:2200,echo:1.2,pan:-.4}))},
 box(){[12,15,19,18,12,11,15].forEach((n,i)=>osc(330*2**(n/12)*(1-.004*i),{t:i*.36,d:.7,v:.055,echo:1,pan:.2}))},
 thump(){osc(130,{d:.1,v:.2,to:60})},
 take(){[0,7,12].forEach((n,i)=>osc(520*2**(n/12),{t:i*.07,d:.6,v:.06,type:'triangle',echo:.8}))},
 sting(v=1){[0,1,6,7.4,13].forEach((n,i)=>osc(330*2**(n/12),{a:.012,d:1.1,v:.075*v,type:'sawtooth',lp:2600,echo:.9,pan:(i-2)*.25,bend:(p,s)=>p.linearRampToValueAtTime(330*2**((n+.6)/12),s+1)}));osc(55,{d:.7,v:.5*v,to:30})},
 hush(){quiet(.03,.12);hiss(400,{a:.5,d:.15,v:.05,q:1})},
 scream(){if(!ready())return;osc(48,{d:1.1,v:.7,to:27});for(const[f,v]of[[620,.10],[655,.09],[930,.07],[1370,.04]])osc(f,{a:.02,d:1.25,v,type:'sawtooth',lp:3300,echo:.9,bend:(p,s)=>{p.linearRampToValueAtTime(f*1.75,s+.16);for(let i=0;i<16;i++)p.linearRampToValueAtTime(f*(1.7-.045*i)*(1+(i%2?.05:-.05)),s+.22+i*.06)}});hiss(1500,{a:.02,d:1.1,v:.42,q:1.4,to:900,echo:.8});hiss(3100,{a:.02,d:.8,v:.16,q:2,echo:.8})},
 run(){quiet(1,.1);pulse(430);for(let i=0;i<11;i++){hiss(700,{t:.3+i*.46,a:.1,d:.12,v:.09,q:1.6,to:1100,echo:.2});hiss(560,{t:.53+i*.46,a:.06,d:.13,v:.07,q:1.6,to:400,echo:.2})}},
 burst(){pulse(0);API.slam();hiss(300,{a:.2,d:1.6,v:.3,q:.5,to:900});quiet(.0001,.4);[0,4,7,12].forEach((n,i)=>osc(262*2**(n/12),{t:.5+i*.08,a:.1,d:1.6,v:.05,type:'triangle',echo:.9}))}};
return API}
