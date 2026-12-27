/* The inside of the house: a small 3D view of dark halls, lit by the torch in your hand. It only draws and moves; the rules are in engine.js.
   House(host, sound, still) returns the moves the game can make. Without WebGL 2 the picture stays black, and the choices still work. */
function House(host,S,still){
const cv=document.createElement('canvas');cv.className='hv';host.prepend(cv);
const gl=cv.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'default'}),ok=!!gl;let lost=false;cv.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true});
const W=1.2,H=2.9,JN=2.4,rnd=Math.random,lerp=(a,b,t)=>a+(b-a)*t,cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=t=>t*t*(3-2*t);
/* ---------- shaders ---------- */
const NOISE=`float h2(vec2 p){p=fract(p*vec2(.3183,.3679)+.13);p*=19.19;return fract((p.x+p.y)*p.x*p.y*3.7);}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=mod(i.x,per),b=mod(i.x+1.,per),c=mod(i.y,per),d=mod(i.y+1.,per);return mix(mix(h2(vec2(a,c)),h2(vec2(b,c)),f.x),mix(h2(vec2(a,d)),h2(vec2(b,d)),f.x),f.y);}
float fb(vec2 p,float per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p*per,per);per*=2.;a*=.5;p+=.37;}return s;}`;
// paints the walls, floors, doors and windows once, when the door opens. The alpha channel is how high the surface stands
const PAINT=`#version 300 es
precision highp float;uniform int k;uniform vec2 size;out vec4 O;${NOISE}
float ln(float x,float w){return smoothstep(w,0.,abs(x));}
void main(){vec2 u=gl_FragCoord.xy/size;vec3 c=vec3(0);float h=.5;float n=fb(u,4.),n2=fb(u+vec2(.31,.17),8.),fine=fb(u,64.);
if(k<2){ // wallpaper over wooden panels
 vec2 q=vec2(u.x*6.,u.y*6.);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q)-.5;float a=atan(f.y,abs(f.x)),d=length(f*vec2(1.25,.95));
 float leaf=smoothstep(.02,-.02,abs(d-.27-.09*cos(a*4.+1.57))-.028)+smoothstep(.02,-.01,d-.1-.05*cos(a*5.))+smoothstep(.015,-.005,abs(abs(f.x)-.42+.05*sin(f.y*12.))-.012);leaf=clamp(leaf,0.,1.);
 vec3 A=k==0?vec3(.23,.31,.25):vec3(.34,.1,.1),B=k==0?vec3(.42,.46,.32):vec3(.5,.24,.16);c=mix(A,B,leaf*.75);h=.5+leaf*.06;
 c*=.75+.5*n;float st=smoothstep(.52,.72,fb(u*vec2(1.,1.)+.5,3.));c=mix(c,vec3(.12,.1,.06),st*.7);float drip=smoothstep(.6,.8,fb(vec2(u.x,u.y*.12),14.))*smoothstep(.4,1.,u.y);c*=1.-.55*drip;
 float peel=fb(u+.7,5.);float pe=smoothstep(.635,.65,peel);if(u.y>.38){c=mix(c,vec3(.33,.3,.26)*(.6+.6*n2),pe);h-=pe*.16;c*=1.-.6*ln(peel-.637,.012);h+=ln(peel-.63,.02)*.2;}
 if(u.y<.36){float p=fract(u.x*4.),g=min(p,1.-p),y=u.y/.36;float in1=smoothstep(.09,.12,g)*smoothstep(.14,.17,y)*smoothstep(.93,.9,y);float w=fb(vec2(u.x*8.,u.y*.8),8.);c=mix(vec3(.16,.085,.05),vec3(.3,.17,.1),w);c*=.75+.4*n2;h=.62-in1*.2+w*.06;float ed=ln(g-.105,.02)*step(.14,y)*step(y,.93)+ln(y-.155,.02)*step(.09,g)+ln(y-.915,.02)*step(.09,g);c*=1.-.55*clamp(ed,0.,1.);c*=1.-.5*smoothstep(.12,.0,y);if(y<.09){h=.8;c*=.8;}}
 float rail=smoothstep(.012,.008,abs(u.y-.372));c=mix(c,vec3(.27,.15,.085)*(.7+.6*fine),rail);h=mix(h,.95,rail);float cr=smoothstep(.945,.95,u.y);c=mix(c,vec3(.3,.27,.22)*(.6+.5*n2)*(.75+.35*sin(u.y*330.)),cr);h=mix(h,.9,cr);c*=1.-.5*smoothstep(.8,.95,u.y)*(1.-cr);}
else if(k==2){ // cellar stone
 vec2 q=u*vec2(5.,9.);float r=floor(q.y);q.x+=mod(r,2.)*.5+.13*sin(r*2.4)*0.;vec2 id=vec2(mod(floor(q.x),5.),r);vec2 f=fract(q);f+=(vec2(n2,n)-.5)*.16;vec2 g=min(f,1.-f);float m=smoothstep(.02,.1,min(g.x*1.1,g.y));float t=h2(id+3.);c=mix(vec3(.2,.21,.2),vec3(.36,.34,.3),t)*(.55+.75*fb(u*1.+id*.13,16.));c=mix(vec3(.07,.07,.065),c,m);c=mix(c,vec3(.12,.17,.09),smoothstep(.5,.72,n)*.7);float wet=smoothstep(.5,.75,fb(vec2(u.x,u.y*.1)+.2,10.));c*=1.-.5*wet;h=.2+m*(.5+.2*t)+.15*n2;c*=1.-.45*smoothstep(.14,0.,u.y);}
else if(k==3){ // floorboards
 float b=u.x*8.,i=floor(b),f=fract(b),o=h2(vec2(i,2.)),y=u.y+o,s=floor(y*1.),e=fract(y);float w=fb(vec2(u.x*4.,u.y*.5+o),16.),t=h2(vec2(i,mod(s,1.)+7.));c=mix(vec3(.14,.08,.045),vec3(.34,.21,.12),w*.8+t*.3);c*=.65+.55*n;float g=smoothstep(.0,.05,min(f,1.-f))*smoothstep(.0,.008,min(e,1.-e));c*=.18+.82*g;h=.35+.4*g+.2*w;float nl=smoothstep(.035,.02,length(vec2(f-.5,(e-.03)*8.)));c*=1.-.7*nl;}
else if(k==4){ // cellar floor
 vec2 q=u*4.;q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q)+(vec2(n,n2)-.5)*.12;vec2 g=min(f,1.-f);float m=smoothstep(.01,.06,min(g.x,g.y));c=vec3(.25,.24,.22)*(.45+.9*fb(u,12.));c*=.3+.7*m;h=.3+.4*m+.2*n2;float pud=smoothstep(.56,.62,fb(u+.4,3.));c=mix(c,vec3(.05,.06,.065),pud*.8);h=mix(h,.5,pud);}
else if(k==5){ // plaster ceiling
 c=vec3(.33,.31,.27)*(.55+.6*n);float cr=ln(fb(u,6.)-.5,.004);c*=1.-.4*cr;h=.6-cr*.25+.1*fine;c=mix(c,vec3(.13,.1,.06),smoothstep(.55,.7,fb(u+.6,3.))*.8);}
else if(k==6){ // carpet runner
 float e=min(u.x,1.-u.x);vec2 q=vec2(abs(u.x-.5)*2.,fract(u.y*3.)-.5);float d=abs(q.x*.9)+abs(q.y);c=mix(vec3(.3,.05,.06),vec3(.2,.03,.05),step(.5,fract(d*4.)));c=mix(c,vec3(.45,.33,.14),ln(d-.45,.03));c=mix(c,vec3(.12,.1,.14),step(e,.12));c=mix(c,vec3(.45,.33,.14),ln(e-.12,.012)+ln(e-.045,.01));c*=(.5+.65*n)*(.7+.5*fine);c=mix(c,vec3(.1,.08,.06),smoothstep(.52,.7,n2)*.8);h=.5+.4*fine;}
else if(k==7){ // door
 float w=fb(vec2(u.x*3.,u.y*.5),12.);c=mix(vec3(.15,.085,.05),vec3(.33,.19,.11),w);h=.6;vec2 q=u;for(int i=0;i<3;i++){float y0=i==0?.06:i==1?.4:.72,y1=i==0?.35:i==1?.67:.95;vec2 a=vec2(abs(fract(q.x*2.)-.5)*2.,abs(q.y-(y0+y1)*.5)/((y1-y0)*.5));float e=max(a.x-.68,(a.y-.86)*.9);if(e<.0)h=.45;c*=1.-.6*ln(e,.05);}float ed=min(min(u.x,1.-u.x)*.45,min(u.y,1.-u.y));c*=.4+.6*smoothstep(0.,.02,ed);vec2 kn=(u-vec2(.88,.46))*vec2(1.,2.2);float r=length(kn);if(r<.045){c=mix(vec3(.75,.55,.25),vec3(.2,.13,.05),r/.045);h=.9;}c*=.6+.6*n;c*=1.-.8*ln(fb(u+.2,5.)-.5,.004);}
else if(k==8){ // window, night outside. It glows by itself
 vec2 q=u;float b=min(min(q.x,1.-q.x),min(q.y,1.-q.y));vec3 sky=mix(vec3(.05,.08,.13),vec3(.2,.28,.38),smoothstep(.2,.9,q.y)*(.5+fb(q,3.)));float tr=0.;for(int i=0;i<4;i++){float f=float(i);tr=max(tr,ln(q.x-.2-f*.2-.12*sin(q.y*4.+f*2.)-.04*sin(q.y*19.+f),.03*(1.2-q.y)));}sky*=1.-.9*tr;c=sky;float rain=smoothstep(.75,.9,vn(vec2(q.x*50.,q.y*3.),64.));c+=rain*.05;float mu=min(abs(q.x-.5),min(abs(q.y-.36),abs(q.y-.68)));h=.4;if(b<.075||mu<.017){c=vec3(.0);h=1.;}}
else { // the front door, two leaves, seen from inside
 vec2 q=vec2(fract(u.x*2.),u.y);float w=fb(vec2(u.x*4.,u.y*.6),12.);c=mix(vec3(.13,.07,.04),vec3(.3,.16,.09),w);h=.6;float a=max(abs(q.x-.5)-.32,abs(q.y-.3)-.2),b=max(abs(q.x-.5)-.32,abs(q.y-.74)-.16);c*=1.-.6*ln(a,.02)-.6*ln(b,.02);if(b<0.)c=vec3(.5,.6,.75)*(.5+.5*fb(u,8.));c*=.3+.7*smoothstep(0.,.02,min(q.x,1.-q.x));float r=length((u-vec2(.5,.46))*vec2(1.,1.25)-vec2(u.x<.5?-.05:.05,0.));if(r<.022)c=vec3(.8,.6,.3);}
O=vec4(clamp(c,0.,1.),clamp(h,0.,1.));}`;
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 t;uniform mat4 PV;uniform mat4 V;out vec3 vp,vn_;out vec2 uv;void main(){vec4 w=V*vec4(p,1);vp=w.xyz;vn_=mat3(V)*n;uv=t;gl_Position=PV*w;}`;
const LIGHT=`uniform vec3 td;uniform float ti,amb,gt,dim;uniform vec4 l1,l2;uniform vec3 c1,c2;uniform vec2 res;
vec3 lit(vec3 P,vec3 N,float gloss,out vec3 sp){vec3 E=normalize(-P),tp=vec3(.22,-.28,.1),L=tp-P;float d=length(L);L/=d;float c=dot(-L,normalize(td));float beam=smoothstep(.86,.985,c)*.55+smoothstep(.965,.998,c)*.75+smoothstep(.45,.97,c)*.16;float I=ti*beam*21./(1.+.3*d*d);
 float nl=max(dot(N,L),0.);vec3 o=vec3(1.,.93,.78)*I*(nl*.9+.1);sp=vec3(1.,.93,.8)*I*pow(max(dot(N,normalize(L+E)),0.),28.)*gloss;
 L=l1.xyz-P;d=length(L);L/=d;o+=c1*(max(dot(N,L),0.)*.8+.2)/(1.+l1.w*d*d);sp+=c1*pow(max(dot(N,normalize(L+E)),0.),24.)*gloss/(1.+l1.w*d*d);
 L=l2.xyz-P;d=length(L);L/=d;o+=c2*(max(dot(N,L),0.)*.8+.2)/(1.+l2.w*d*d);
 return o+vec3(.35,.5,.7)*amb*(.55+.45*N.z);}
vec3 done(vec3 c,vec3 P){float d=length(P);c*=exp(-d*d*.0075);c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,.72)*1.3;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(max(c,0.),vec3(1./2.2));vec2 q=gl_FragCoord.xy/res-.5;c*=1.-dot(q,q)*.9;float g=fract(sin(dot(gl_FragCoord.xy+gt*61.,vec2(12.9898,78.233)))*43758.5453);return (c+(g-.5)*.035)*dim;}`;
const FS=`#version 300 es
precision highp float;in vec3 vp,vn_;in vec2 uv;uniform sampler2D T;uniform float glow,gloss,bump;uniform vec3 tint;out vec4 O;${LIGHT}
void main(){vec4 t=texture(T,uv);vec3 a=t.rgb*t.rgb*tint,N=normalize(vn_);if(dot(N,vp)>0.)N=-N;
 vec3 dx=dFdx(vp),dy=dFdy(vp);vec2 hs=vec2(dFdx(t.a),dFdy(t.a))*bump;vec3 r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 g=sign(det)*(hs.x*r1+hs.y*r2);N=normalize(abs(det)*N-g);
 vec3 s,l=lit(vp,N,gloss,s);O=vec4(done(a*l+s*(.3+a)+a*glow,vp),1);}`;
// flat pictures that stand in the room: furniture, treasure, the ghost
const SV=`#version 300 es
layout(location=0)in vec2 q;uniform mat4 PV;uniform mat4 V;uniform vec3 c,rx,up;uniform vec4 r;out vec3 vp;out vec2 uv,qq;void main(){vec4 w=V*vec4(c+rx*q.x+up*q.y,1);vp=w.xyz;qq=q;uv=mix(r.xy,r.zw,vec2(q.x*.5+.5,.5-q.y*.5));gl_Position=PV*w;}`;
const SF=`#version 300 es
precision highp float;in vec3 vp;in vec2 uv,qq;uniform sampler2D T;uniform float glow,alpha,shadow,flat_;uniform vec3 tint;out vec4 O;${LIGHT}
void main(){if(shadow>0.){float d=length(qq);O=vec4(0,0,0,smoothstep(1.,.1,d)*shadow);return;}vec4 t=texture(T,uv);if(t.a<.01)discard;vec3 b=t.rgb/t.a,s,l=lit(vp,normalize(mix(vec3(qq.x*.5,qq.y*.2+.1,1.),vec3(0,0,1),flat_)),0.,s);b*=b;O=vec4(done(b*tint*(l*.5+glow),vp),1)*t.a*alpha;}`;
const DV=`#version 300 es
layout(location=0)in vec4 s;uniform mat4 PV,V;uniform float gt,px;uniform vec3 eye;out vec3 vp;out float a;void main(){vec3 p=s.xyz*vec3(5.,3.,5.)+vec3(sin(gt*.13+s.w*40.)*.5,gt*.03*(s.w-.3),cos(gt*.11+s.w*70.)*.5);p=mod(p-eye+vec3(2.5,1.5,2.5),vec3(5.,3.,5.))-vec3(2.5,1.5,2.5)+eye;vec4 w=V*vec4(p,1);vp=w.xyz;a=.4+s.w*.6;gl_Position=PV*w;gl_PointSize=clamp(px*(.007+.007*s.w)/max(.2,-w.z),1.,6.);}`;
const DF=`#version 300 es
precision highp float;in vec3 vp;in float a;out vec4 O;${LIGHT}
void main(){vec2 q=gl_PointCoord-.5;float m=smoothstep(.5,.1,length(q));vec3 s,l=lit(vp,vec3(0,0,1),0.,s);O=vec4(l*m*a*.07*dim,0);}`;
/* ---------- set-up ---------- */
const U=new Map();let tex={},quadB,prog={},dustB;
function make(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.warn('house view:',gl.getProgramInfoLog(p));U.set(p,{});return p}
const u=(p,n)=>U.get(p)[n]??=gl.getUniformLocation(p,n);
const NAMES=['wall0','wall1','wall2','wood','stone','ceil','rug','door','window','front'];
function paint(){const p=make('#version 300 es\nlayout(location=0)in vec2 a;void main(){gl_Position=vec4(a,0,1);}',PAINT),fb=gl.createFramebuffer(),an=gl.getExtension('EXT_texture_filter_anisotropic');gl.useProgram(p);gl.bindBuffer(gl.ARRAY_BUFFER,quadB);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.disable(gl.BLEND);
 NAMES.forEach((n,k)=>{const s=k<5?1024:512,t=tex[n]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,s,s,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,s,s);gl.uniform1i(u(p,'k'),k);gl.uniform2f(u(p,'size'),s,s);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4)});
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteProgram(p)}
const pics=Promise.all(Object.entries(TEX).map(([k,s])=>new Promise(r=>{const i=new Image;i.onload=()=>r([k,i]);i.onerror=()=>r([k,null]);i.src=s})));
async function load(){if(!ok)return;quadB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quadB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);paint();prog={w:make(VS,FS),s:make(SV,SF),d:make(DV,DF)};
 dustB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,dustB);gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from({length:4*170},rnd),gl.STATIC_DRAW);
 for(const[k,i]of await pics){if(!i)continue;const t=tex[k]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,i);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const q of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,q,gl.CLAMP_TO_EDGE)}}
/* ---------- halls ---------- */
const turn=(o,x,z)=>[o.x+x*Math.cos(o.a)+z*Math.sin(o.a),o.z-x*Math.sin(o.a)+z*Math.cos(o.a)]; // from a hall's own floor plan to the house
const cellar=t=>t==2,STYLE=t=>({wall:'wall'+t,floor:cellar(t)?'stone':'wood'});
function builder(o){const B={};
 const quad=(t,a,b,c,uv)=>{const w=p=>{const[x,z]=turn(o,p[0],p[2]);return[x,p[1],z]},A=w(a),X=w(b),Y=w(c),e=X.map((v,i)=>v-A[i]),f=Y.map((v,i)=>v-A[i]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...n)||1,N=n.map(v=>v/l),D=A.map((v,i)=>v+e[i]+f[i]),[u0,v0,u1,v1]=uv;
  (B[t]||=[]).push(...A,...N,u0,v0,...X,...N,u1,v0,...Y,...N,u0,v1,...Y,...N,u0,v1,...X,...N,u1,v0,...D,...N,u1,v1)};
 const wall=(t,x0,z0,x1,z1,y0=0,y1=H,u0=0)=>{const L=Math.hypot(x1-x0,z1-z0)/H;quad(t,[x0,y0,z0],[x1,y0,z1],[x0,y1,z0],[u0,y0/H,u0+L,y1/H])};
 const flat=(t,x0,z0,x1,z1,y,k=H)=>quad(t,[x0,y,z0],[x1,y,z0],[x0,y,z1],[x0/k,z0/k,x1/k,z1/k]);
 const box=(t,x0,y0,z0,x1,y1,z1)=>{const k=1.2;for(const[a,b]of[[[x0,z0],[x1,z0]],[[x0,z1],[x1,z1]],[[x0,z0],[x0,z1]],[[x1,z0],[x1,z1]]])quad(t,[a[0],y0,a[1]],[b[0],y0,b[1]],[a[0],y1,a[1]],[0,y0/k,Math.hypot(b[0]-a[0],b[1]-a[1])/k,y1/k]);flat(t,x0,z0,x1,z1,y0,k);flat(t,x0,z0,x1,z1,y1,k)};
 return{B,quad,wall,flat,box}}
// a frame of dark timber around an opening in the wall across the way at z
function gate(b,z,half,t){const e=.13,y=2.36;b.wall(t.wall,-W,z,-half,z,0,H);b.wall(t.wall,half,z,W,z,0,H);b.wall(t.wall,-half,z,half,z,y,H);b.box('trim',-half-e,0,z-.1,-half,y+e,z+.1);b.box('trim',half,0,z-.1,half+e,y+e,z+.1);b.box('trim',-half,y,z-.1,half,y+e,z+.1)}
function tube(b,z0,z1,t){b.wall(t.wall,-W,z0,-W,z1);b.wall(t.wall,W,z0,W,z1);b.flat(t.floor,-W,z0,W,z1,0,2.4);b.flat('ceil',-W,z0,W,z1,H,2.4);if(t.floor=='wood')b.quad('rug',[-.62,.012,z0],[.62,.012,z0],[-.62,.012,z1],[0,0,1,Math.abs(z1-z0)/1.24])}
/* one hall: from z=0 to -L, then the crossing with its ways on, each fading into the dark.
   spec: {ways, theme, loot:[picture numbers], scare} */
function hall(o,spec){const L=spec.L||(spec.L=9.6+rnd()*1.6),b=builder(o),t=STYLE(spec.theme),ways=spec.ways||[],sp=[],mv={},side=spec.side||(spec.side=rnd()<.5?-1:1),at=(x,y,z)=>{const[a,c]=turn(o,x,z);return[a,y,c]};
 tube(b,0,-L,t);b.flat(t.floor,-W,-L,W,-L-JN,0,2.4);b.flat('ceil',-W,-L,W,-L-JN,H,2.4);
 for(const s of[-1,1]){const w=s<0?'left':'right',c=-L-JN/2;if(ways.includes(w)){const q={x:0,z:0,a:0},m=builder({...o,...(([x,z])=>({x,z}))(turn(o,s*W,c)),a:o.a+(s<0?1:-1)*Math.PI/2});gate(m,0,.86,t);tube(m,0,-7,t);for(const k in m.B)(b.B[k]||=[]).push(...m.B[k])}else b.wall(t.wall,s*W,-L,s*W,-L-JN)}
 if(ways.includes('straight')){const m=builder({...o,...(([x,z])=>({x,z}))(turn(o,0,-L-JN)),a:o.a});gate(m,0,.86,t);tube(m,0,-7,t);for(const k in m.B)(b.B[k]||=[]).push(...m.B[k])}else b.wall(t.wall,-W,-L-JN,W,-L-JN);
 // a flat thing hung on a side wall: s is the side, z its middle
 const hang=(tx,s,z,w,h,y,r,extra={})=>{const p={t:tx,r:r||[0,0,1,1],p:at(s*(W-.03),y,z),fix:o.a-s*Math.PI/2,w,h,...extra};sp.push(p);return p};
 const door=(s,z,open=0)=>{b.box('trim',s*W-.05,0,z-.56,s*W+.05,2.25,z-.45);b.box('trim',s*W-.05,0,z+.45,s*W+.05,2.25,z+.56);b.box('trim',s*W-.05,2.15,z-.56,s*W+.05,2.27,z+.56);const d={t:'door',dk:1,open,s,z,o};mv.doors=(mv.doors||[]).concat(d);return d};
 const stand=(r,x,z,w,h,y=0,extra={})=>{const p={t:'sheet',r:CELL(r),p:at(x,y+h/2,z),w,h,sh:y?0:w*.42,...extra};sp.push(p);return p};
 const TZ=-5.1;mv.tz=TZ;mv.side=side;
 if(spec.loot?.length||spec.scare=='vase'){stand(12,side*.62,TZ,1.55,1.55,-.05,{tint:[.36,.31,.28]});mv.items=(spec.loot||[]).map((i,n)=>stand(i,side*(.62-(spec.loot.length>1?(n?-.3:.3):0)),TZ+.12,.46,.46,.69,{item:1,spin:rnd()*6}));if(!spec.loot?.length)mv.vase=stand(9,side*.62,TZ+.1,.56,.56,.7)}
 else if(rnd()<.5)stand(13,side*.78,TZ-.2,1.05,1.05,-.03,{tint:[.6,.52,.5]});
 if(spec.scare=='vase'&&!mv.vase){stand(15,-side*.95,TZ-1.9,.34,.34,0);mv.vase=stand(9,-side*.9,TZ-2.6,.66,.66,.0,{big:1})}
 // lamps, doors, pictures and windows
 const lampZ=spec.scare=='lamp'?-6.6:-2.6;if(spec.scare=='lamp'||rnd()<.38)mv.lamp={s:stand(14,-side*1.08,lampZ,.52,.52,1.5,{glow:1.6,sh:0}),p:at(-side*.9,1.85,lampZ+.1),on:1};
 if(spec.scare=='lightning'||rnd()<.3){const wz=spec.scare=='lightning'?-7.7:-3.6;mv.win=hang('window',-side,wz,1.05,1.5,1.62,null,{win:1});b.box('trim',-side*W-.06,.78,wz-.62,-side*W+.06,.87,wz+.62);b.box('trim',-side*W-.05,2.37,wz-.62,-side*W+.05,2.47,wz+.62);b.box('trim',-side*W-.05,.8,wz-.62,-side*W+.05,2.4,wz-.52);b.box('trim',-side*W-.05,.8,wz+.52,-side*W+.05,2.4,wz+.62);mv.winAt=at(-side*.8,1.7,wz)}
 mv.door=door(spec.scare=='door'?side:rnd()<.5?-side:side,spec.scare=='door'?-7.3:mv.win&&-1.7||-3.3,spec.scare=='door'?1.05:0);
 if(spec.scare=='portrait'){mv.pic=hang('calm',-side,-7.2,.78,1,1.62,[0,1,1,0].slice(0,0).concat([0,0,1,1]))}else if(rnd()<.35)hang('calm',side,-7.9,.62,.8,1.65);
 if(!ways.includes('straight')&&ways.length)sp.push({t:'calm',r:[0,0,1,1],p:at(0,1.72,-L-JN+.03),fix:o.a,w:.8,h:1.02});
 return{o,L,b:upload(b.B),sp,mv,at,spec}}
const CELL=i=>[(i%4)/4+.002,(i>>2)/4+.002,(i%4+1)/4-.002,((i>>2)+1)/4-.002];
function upload(B){if(!ok)return[];return Object.entries(B).map(([t,a])=>{const v=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(v);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);[[0,3,0],[1,3,12],[2,2,24]].forEach(([i,n,f])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,f)});gl.bindVertexArray(null);return{t,v,b,n:a.length/8}})}
const free=s=>{if(ok)for(const m of s?.b||[]){gl.deleteVertexArray(m.v);gl.deleteBuffer(m.b)}};
/* ---------- the picture ---------- */
let halls=[],extra=[],cam={x:0,z:0,y:1.55,a:0,look:0,tilt:0,roll:0},torch=1,torchK=1,flash=0,dim=1,amb=.03,trail=0,tilt2=0,shakeA=0,scale=1,run=false,live=true,waiting=false,sky=[0,0,0],T=0,last=0,slow=0,frames=0,steps=0,stepLen=.78,bob=1;
const tweens=new Set();
const tw=(ms,f)=>new Promise(r=>{if(!live)return r();tweens.add({t:0,d:Math.max(1,ms),f,r});go()}),hold=ms=>tw(ms,()=>{});
function size(){const d=Math.min(devicePixelRatio||1,1.5)*scale,w=Math.max(2,Math.round(host.clientWidth*d)),h=Math.max(2,Math.round(host.clientHeight*d));if(cv.width!=w||cv.height!=h){cv.width=w;cv.height=h}}
addEventListener('resize',size);
function go(){if(run||!live)return;run=true;last=performance.now();requestAnimationFrame(frame)}
const hushed=()=>typeof resting!='undefined'&&resting&&waiting;addEventListener('wakeup',go);
function frame(now){if(!live||hushed()){run=false;return}const raw=now-last;if(waiting&&!tweens.size&&raw<30)return requestAnimationFrame(frame);last=now;const dt=Math.min(raw,60);
 // slower phones draw fewer dots, so the walk stays smooth
 if(raw<200&&!waiting){slow=slow*.92+raw*.08;if(++frames>25&&slow>23&&scale>.5){scale=Math.max(.5,scale-.12);frames=0;slow=16;size()}}
 step(dt);draw();if(tweens.size||waiting)requestAnimationFrame(frame);else run=false}
function step(dt){T+=dt/1000;for(const w of[...tweens]){w.t+=dt;const k=cl(w.t/w.d);w.f(k);if(k==1){tweens.delete(w);w.r()}}
 const v=cam.a+cam.look;trail+=(v-trail)*cl(dt*.0065);torchK=1-.05*Math.max(0,Math.sin(T*7.3)*Math.sin(T*3.1));shakeA*=.9**(dt/16)}
const persp=(fy,as,n,f)=>{const t=1/Math.tan(fy/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
function view(){const br=bob&&!still?1:0,ph=steps*Math.PI,a=cam.a+cam.look+(waiting&&!still?Math.sin(T*.5)*.035:0)+(rnd()-.5)*shakeA*.06,t=cam.tilt+(rnd()-.5)*shakeA*.06,y=cam.y+br*bob*(Math.abs(Math.sin(ph))*.035-.02)+(waiting&&!still?Math.sin(T*1.3)*.006:0),rl=cam.roll+br*bob*Math.sin(ph)*.008+(rnd()-.5)*shakeA*.05,ex=cam.x+Math.cos(a)*Math.sin(ph)*.02*br*bob,ez=cam.z-Math.sin(a)*Math.sin(ph)*.02*br*bob;
 const ca=Math.cos(a),sa=Math.sin(a),ct=Math.cos(t),st=Math.sin(t),cr=Math.cos(rl),sr=Math.sin(rl);let X=[ca,0,-sa],F=[-sa*ct,st,-ca*ct],Y=[sa*st,ct,ca*st];const R=X.map((x,i)=>x*cr+Y[i]*sr),Up=Y.map((x,i)=>x*cr-X[i]*sr),Z=F.map(x=>-x),e=[ex,y,ez],dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
 return{e,a,m:new Float32Array([R[0],Up[0],Z[0],0,R[1],Up[1],Z[1],0,R[2],Up[2],Z[2],0,-dot(R,e),-dot(Up,e),-dot(Z,e),1])}}
const mul=(m,p)=>[0,1,2].map(i=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12]);
function draw(){if(!ok||lost||!prog.w)return;size();const as=cv.width/cv.height,hf=.93,fy=as<1?Math.min(1.62,2*Math.atan(Math.tan(hf/2)/as)):1.08,P=persp(fy,as,.05,40),v=view(),V=v.m;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(...sky,1);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 // the two brightest lamps or flashes near you
 let L=[];for(const h of halls){const m=h.mv;for(const l of[m.lamp,...(m.lamps||[])])if(l&&l.on>0)L.push([l.p,.55,[1.5*l.on,.82*l.on,.34*l.on]]);if(m.winAt)L.push([m.winAt,.6,flash>0&&m.bolt?[26*flash,32*flash,42*flash]:[.10,.17,.28]]);if(m.glowAt)L.push([m.glowAt,m.glowK||.5,m.glowC])}for(const x of extra)if(x.lum)L.push([x.p,.6,x.lum]);
 const near=l=>Math.hypot(l[0][0]-v.e[0],l[0][2]-v.e[2])/(l[2][0]+l[2][2]+.1);L=L.filter(l=>Math.hypot(l[0][0]-v.e[0],l[0][2]-v.e[2])<13).sort((a,b)=>near(a)-near(b));const da=trail-(cam.a+cam.look),td=[Math.sin(-da)*1+Math.sin(T*.9)*.012+.0,-.11-cam.tilt*.3+Math.sin(steps*Math.PI*2)*.012*bob-tilt2,-Math.cos(da)];
 const common=p=>{gl.useProgram(p);gl.uniformMatrix4fv(u(p,'PV'),false,P);gl.uniformMatrix4fv(u(p,'V'),false,V);gl.uniform3fv(u(p,'td'),td);gl.uniform1f(u(p,'ti'),torch*torchK);gl.uniform1f(u(p,'amb'),amb);gl.uniform1f(u(p,'gt'),T%50);gl.uniform1f(u(p,'dim'),dim);gl.uniform2f(u(p,'res'),cv.width,cv.height);for(let i=0;i<2;i++){const l=L[i]||[[0,-50,0],1,[0,0,0]];gl.uniform4f(u(p,'l'+(i+1)),...mul(V,l[0]),l[1]);gl.uniform3fv(u(p,'c'+(i+1)),l[2])}};
 let p=prog.w;common(p);gl.activeTexture(gl.TEXTURE0);const mat=t=>{const tr=t=='trim';if(tr)t='wood';gl.bindTexture(gl.TEXTURE_2D,tex[t]);gl.uniform1f(u(p,'gloss'),tr?.1:t=='wood'?.4:t=='stone'||t=='wall2'?.55:t=='door'||t=='front'?.3:t=='rug'||t=='ceil'?.0:.12);gl.uniform1f(u(p,'bump'),t=='wall2'||t=='stone'?.05:t=='window'?.0:.03);gl.uniform1f(u(p,'glow'),t=='window'?.9+flash*16:0);tr?gl.uniform3f(u(p,'tint'),.5,.38,.3):gl.uniform3f(u(p,'tint'),1,1,1)};
 for(const h of halls)for(const m of h.b){mat(m.t);gl.bindVertexArray(m.v);gl.drawArrays(gl.TRIANGLES,0,m.n)}
 gl.bindVertexArray(null);
 // doors swing, so they are placed every frame
 for(const h of halls)for(const d of h.mv.doors||[])swing(p,mat,h,d);
 // flat pictures, far to near
 p=prog.s;common(p);gl.bindBuffer(gl.ARRAY_BUFFER,quadB);gl.enableVertexAttribArray(0);gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(2);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);const dist=s=>(s.p[0]-v.e[0])**2+(s.p[2]-v.e[2])**2,all=[...halls.flatMap(h=>h.sp),...extra].filter(s=>!s.off).sort((a,b)=>dist(b)-dist(a));
 for(const s of all){if(s.sh){gl.uniform1f(u(p,'shadow'),.75);gl.uniform3f(u(p,'c'),s.p[0],.016,s.p[2]);gl.uniform3f(u(p,'rx'),s.sh,0,0);gl.uniform3f(u(p,'up'),0,0,s.sh*.6);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}gl.uniform1f(u(p,'shadow'),0);
  const f=s.fix??Math.atan2(v.e[0]-s.p[0],v.e[2]-s.p[2]),q=s.rot||0,c=Math.cos(q),n=Math.sin(q),X=[Math.cos(f),0,-Math.sin(f)],w=s.w/2*(s.flip?-1:1),h=s.h/2;gl.uniform3fv(u(p,'c'),s.p);gl.uniform3f(u(p,'rx'),X[0]*c*w,n*w,X[2]*c*w);gl.uniform3f(u(p,'up'),-X[0]*n*h,c*h,-X[2]*n*h);gl.uniform4fv(u(p,'r'),s.r);gl.uniform1f(u(p,'alpha'),s.alpha??1);gl.uniform1f(u(p,'flat_'),s.fix!=null?1:0);
  const g=s.win?.8+flash*18:s.item?.05+.3*(.5+.5*Math.sin(T*3+s.spin)):s.glow||0;gl.uniform1f(u(p,'glow'),g);gl.uniform3fv(u(p,'tint'),s.tint||[1,1,1]);gl.bindTexture(gl.TEXTURE_2D,tex[s.t]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
 // dust in the beam
 p=prog.d;common(p);gl.uniform1f(u(p,'px'),cv.height);gl.uniform3fv(u(p,'eye'),v.e);gl.bindBuffer(gl.ARRAY_BUFFER,dustB);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,170);gl.depthMask(true)}
let swingB,swingV;function swing(p,mat,h,d){if(!swingV){swingV=gl.createVertexArray();swingB=gl.createBuffer();gl.bindVertexArray(swingV);gl.bindBuffer(gl.ARRAY_BUFFER,swingB);[[0,3,0],[1,3,12],[2,2,24]].forEach(([i,n,f])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,32,f)})}
 const w=d.w||.92,a=d.open,z0=d.z+(d.dir||1)*w/2,hx=d.front?d.x:d.s*(W-.02),e=d.front?[hx+d.dir*w*Math.cos(a),d.z+w*Math.sin(a)]:[hx-d.s*w*Math.sin(a),z0-(d.dir||1)*w*Math.cos(a)],s=d.front?[hx,d.z]:[hx,z0],A=turn(d.o,...s),B=turn(d.o,...e),nx=B[1]-A[1],nz=A[0]-B[0],l=Math.hypot(nx,nz),y=d.h||2.15,q=(P,yy,uu,vv)=>[P[0],yy,P[1],nx/l,0,nz/l,uu,vv],[u0,u1]=d.uv||[0,1];
 mat(d.t);gl.bindVertexArray(swingV);gl.bindBuffer(gl.ARRAY_BUFFER,swingB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([...q(A,0,u0,0),...q(B,0,u1,0),...q(A,y,u0,1),...q(B,y,u1,1)]),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindVertexArray(null)}
/* ---------- moving about ---------- */
let cur=null;const place=(h,x,z)=>{const[a,b]=turn(h.o,x,z);cam.x=a;cam.z=b};
// walk along a line on the hall's plan. Steps are counted by distance, and each one makes a sound
async function walk(h,x0,z0,x1,z1,{speed=1.75,turnBy=0,ez=ease}={}){const D=Math.hypot(x1-x0,z1-z0),a0=cam.a,s0=steps;let heard=Math.floor(steps);await tw(D/speed*1000/(still?1.6:1),k=>{const e=ez(k);place(h,lerp(x0,x1,e),lerp(z0,z1,e));cam.a=a0+turnBy*ease(cl(e*1.15-.1));steps=s0+D*e/stepLen;if(Math.floor(steps)>heard){heard=Math.floor(steps);S.step(cellar(h.spec.theme),speed>3)}});h.z=z1}
const look=(a,ms=500)=>{const s=cam.look;return tw(ms,k=>cam.look=lerp(s,a,ease(k)))};
const jolt=(n=1)=>{shakeA=still?0:n};
const toward=(p)=>{const a=Math.atan2(-(p[0]-cam.x),-(p[2]-cam.z));let d=a-cam.a;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d};
const torchTo=(v,ms=120)=>{const s=torch;return tw(ms,k=>torch=lerp(s,v,k))};
async function gutter(n=3){for(let i=0;i<n;i++){S.click();await torchTo(.08+rnd()*.1,70);await hold(90+rnd()*130);await torchTo(.6+rnd()*.4,60);await hold(110+rnd()*170)}}
const figure=(p,o={})=>{const s={t:'figure',r:[0,0,1,1],p,w:.92,h:2.3,tint:[.34,.4,.42],...o};extra.push(s);return s},gone=s=>{const i=extra.indexOf(s);if(i>=0)extra.splice(i,1)};
/* What goes bump. Each one plays while you walk the last stretch before the crossing */
const SCARE={
 async lamp(h){const l=h.mv.lamp;S.buzz();for(let i=0;i<4;i++){l.on=l.s.glow=.15;await hold(110+rnd()*120);l.on=1;l.s.glow=1.6;await hold(140+rnd()*160)}l.on=1.9;await hold(140);l.on=0;l.s.glow=0;S.pop();jolt(.35);torchTo(.12,60);await hold(700);S.breath();await hold(500);await torchTo(1,500)},
 async vase(h){const v=h.mv.vase,s=h.mv.vase.big?-h.mv.side:h.mv.side,p0=[...v.p],y0=p0[1];look(toward(v.p)*.55,420);S.scrape();await tw(620,k=>{v.rot=Math.sin(k*17)*.1*k});const q=h.at(s*.35,0,(v.big?-7.2:-4.2)+(v.big?0:0)),fall=v.big?.45:1;await tw(360*fall+60,k=>{v.rot=-s*k*1.9;v.p=[lerp(p0[0],q[0],k),lerp(y0,.2,k*k),lerp(p0[2],q[2],k)]});v.off=1;S.glass();jolt(.9);
  const c=v.r,bits=Array.from({length:14},(_,i)=>{const x=i%4,y=i>>2,W4=(c[2]-c[0])/4;return{s:{t:'sheet',r:[c[0]+x*W4,c[1]+y*W4,c[0]+(x+1)*W4,c[1]+(y+1)*W4],p:[...v.p],w:.13,h:.13},vx:(rnd()-.5)*2.6,vy:1+rnd()*2.2,vz:(rnd()-.5)*2.6,sp:(rnd()-.5)*20}});extra.push(...bits.map(b=>b.s));let t0=0;await tw(900,k=>{const t=k*.9,dt=t-t0;t0=t;for(const b of bits){if(b.s.p[1]<=.05&&b.vy<0){b.vy*=-.25;b.vx*=.4;b.vz*=.4;b.sp*=.3}b.vy-=9*dt;b.s.p[0]+=b.vx*dt;b.s.p[2]+=b.vz*dt;b.s.p[1]=Math.max(.05,b.s.p[1]+b.vy*dt);b.s.rot=(b.s.rot||0)+b.sp*dt}});await look(0,300)},
 async rat(h){const s=rnd()<.5?-1:1,z=h.z-2.3,r={t:'sheet',r:CELL(10),p:h.at(-s*1.1,.2,z),w:.62,h:.62,flip:s>0?false:true,sh:.2,tint:[.3,.25,.23]};extra.push(r);S.squeak();jolt(.45);await tw(1250,k=>{const w=k<.35?k/.35*.5:k<.62?.5:.5+(k-.62)/.38*.5;r.p=h.at(lerp(-s*1.15,s*1.15,w),.13+Math.abs(Math.sin(k*30))*.02,z+Math.sin(k*3)*.5)});gone(r)},
 async lightning(h){h.mv.bolt=1;const f=figure(h.at(0,1.15,-h.L-1.4),{off:1});await hold(200);const pulse=async(a,d)=>{f.off=0;await tw(d,k=>flash=a*(1-k)**2);f.off=1;flash=0};torch=.25;await pulse(1,170);await hold(260);S.thunder();jolt(.7);await pulse(.8,650);gone(f);await torchTo(1,600)},
 async door(h){const d=h.mv.door;S.creak();await tw(700,k=>d.open=1.05+.12*ease(k));await hold(160);await tw(120,k=>d.open=1.17*(1-k*k));d.open=0;S.slam();jolt(1.1);await look(toward(h.at(h.mv.side*W,1.4,d.z))*.7,160);S.knock();await hold(620);await look(0,450)},
 async portrait(h){const p=h.mv.pic;await look(toward(p.p),650);tilt2=-.03;await hold(560);S.click();await torchTo(0,50);await hold(520);p.t='wrong';torch=1.25;S.sting();jolt(.9);await hold(620);await torchTo(0,50);await hold(260);p.t='calm';tilt2=0;await torchTo(1,200);await look(0,420)},
 async torch(h){await gutter(2);S.click();await torchTo(0,60);S.breath();await hold(1250);const f=figure(h.at(0,1.15,h.z-3.5));S.sting(.7);torch=1.1;jolt(.5);await hold(480);await torchTo(0,40);f.p=h.at(0,1.15,h.z-2.1);await hold(300);torch=1.1;S.sting(1);jolt(.9);await hold(330);await torchTo(0,40);gone(f);await hold(560);S.click();await torchTo(1,300)},
 async ball(h){const s=rnd()<.5?-1:1,b={t:'sheet',r:CELL(11),p:h.at(s*.5,.2,-h.L-1),w:.46,h:.46,sh:.17,tint:[.5,.4,.4]};extra.push(b);S.box();const z0=-h.L-.6,z1=h.z-1.5;await tw(2600,k=>{const e=1-(1-k)**1.8,y=Math.abs(Math.cos(k*k*0+e*14))*.55*(1-e)**1.5;b.p=h.at(lerp(s*.35,-s*.25,e),.27+y,lerp(z0,z1,e));b.rot=-e*9;if(b.y0>.02&&y<=.02)S.thump();b.y0=y});await hold(420);S.giggle();await hold(500);h.sp.push(b);gone(b)}};
/* ---------- what the game asks for ---------- */
const FORK=()=>cv.width/cv.height<1?3.5:2.9;
return{ok,sheet:TEX.sheet,cell:i=>[i%4,i>>2],
 async open(spec){await load();size();halls.forEach(free);halls=[hall({x:0,z:0,a:0},spec)];extra=[];cur=halls[0];cam.a=cam.look=cam.tilt=trail=0;torch=0;dim=1;place(cur,0,-.2);cur.z=-.2;draw();S.start();await hold(350);S.slam();jolt(.5);await hold(900);S.click();await torchTo(1,90);await torchTo(.2,60);await torchTo(1,300);await hold(350)},
 // up to the table. found(n) is called as each treasure is lifted
 async toTable(found){const h=cur,m=h.mv,t=m.items||[];if(!t.length){await walk(h,0,h.z,0,m.tz+(m.vase&&!m.vase.big?2.7:1.7));return}await walk(h,0,h.z,0,m.tz+1.75);await look(toward(t[0].p)*.8,420);const g=cam.tilt;await tw(260,k=>cam.tilt=lerp(g,-.2,ease(k)));for(let i=0;i<t.length;i++){t[i].off=1;t[i].sh=0;S.take();await found(i)}await Promise.all([look(0,420),tw(420,k=>cam.tilt=lerp(-.2,0,ease(k)))])},
 async toFork(){const h=cur,end=-(h.L-FORK()),sc=SCARE[h.spec.scare],a=h.spec.scare=='vase'&&!h.mv.vase.big;if(a){await SCARE.vase(h);await walk(h,0,h.z,0,end);}else if(sc){const midz=lerp(h.z,end,h.spec.scare=='portrait'||h.spec.scare=='door'?.45:.3);await walk(h,0,h.z,0,midz);await sc(h);if(rnd()<.6)S.creak(.5);await walk(h,0,h.z,0,end)}else{if(rnd()<.4)S.creak(.6);await walk(h,0,h.z,0,end)}extra=extra.filter(e=>e.t=='sheet')},
 idle(on){waiting=on;if(on)go()},
 async glance(ways){if(still)return;for(const w of ways){const a=w=='left'?.24:w=='right'?-.24:0;await look(a,480);await hold(waiting?170:0);if(!waiting)break}await look(0,380)},
 async take(way,spec){waiting=false;const h=cur,o=h.o,L=h.L,z=h.z,s=way=='left'?1:way=='right'?-1:0,[x,zz]=s?turn(o,-s*W,-L-JN/2):turn(o,0,-L-JN),n=hall({x,z:zz,a:o.a+s*Math.PI/2},spec);
  // the dark hall you were looking into becomes the next one
  halls.push(n);look(0,250);if(s){await walk(h,0,z,0,-L-.35,{ez:t=>t<.5?2*t*t*.75+.25*t*2*.5:t});const a0=cam.a,s0=steps,p0=[cam.x,cam.z],p2=turn(o,-s*(W+.45),-L-JN/2),p1=turn(o,0,-L-JN/2);S.step(cellar(spec.theme));await tw(1050/(still?1.6:1),k=>{const e=ease(k),q=1-e;cam.x=q*q*p0[0]+2*q*e*p1[0]+e*e*p2[0];cam.z=q*q*p0[1]+2*q*e*p1[1]+e*e*p2[1];cam.a=a0+s*Math.PI/2*ease(cl(e*1.1));steps=s0+e*2});cam.a=n.o.a;n.z=-.45;S.step(cellar(spec.theme))}
  else{await walk(h,0,z,0,-L-JN-.4,{ez:t=>t});n.z=-.4}
  free(h);halls=[n];cur=n;extra=[]},
 // she was waiting down that way
 async caught(way){waiting=false;const h=cur,s=way=='left'?1:way=='right'?-1:0;S.hush();look(s*.3,380);await walk(h,0,h.z,0,h.z-.55,{speed:1.3});await torchTo(.0,60);await hold(380+rnd()*650);const g={t:'scream',r:[0,0,1,1],p:[0,0,0],w:1.5,h:1.2,tint:[.30,.34,.35]},a=()=>cam.a+cam.look,put=(d,y=0)=>{g.p=[cam.x-Math.sin(a())*d,1.5+y,cam.z-Math.cos(a())*d]};put(1.7);extra.push(g);S.scream();torch=1.5;cam.look=s*.3;trail=cam.a+cam.look;jolt(1.2);
  await tw(230,k=>{put(lerp(1.7,.72,k*k));shakeA=still?0:.9});await tw(720,k=>{put(lerp(.72,.6,k),still?0:(rnd()-.5)*.03);shakeA=still?0:1;g.rot=still?0:Math.sin(k*40)*.05});await tw(110,k=>dim=1-k);extra=[];cam.look=0},
 // the way out: one long run to the front door. chased: she is right behind you. progress(k) runs from 0 to 1
 async escape(theme,chased,progress){waiting=false;halls.forEach(free);const o={x:0,z:0,a:0},L=chased?31:25,b=builder(o),t=STYLE(0);tube(b,2,-L,t);b.wall(t.wall,-W,2,W,2);b.wall(t.wall,-W,-L,-.86,-L);b.wall(t.wall,.86,-L,W,-L);b.wall(t.wall,-.86,-L,.86,-L,2.4,H);b.box('trim',-.98,0,-L-.08,-.86,2.5,-L+.1);b.box('trim',.86,0,-L-.08,.98,2.5,-L+.1);b.box('trim',-.98,2.38,-L-.08,.98,2.5,-L+.1);
  const at=(x,y,z)=>[x,y,z],sp=[],lamps=[],doors=[];for(let i=0;i<Math.floor(L/5);i++){const z=-3-i*5,s=i%2?1:-1;for(const e of[-.56,.45])b.box('trim',s*W-.05,0,z+e,s*W+.05,2.25,z+e+.11);doors.push({t:'door',open:i%2?.9:0,s,z,o});sp.push({t:'sheet',r:CELL(14),p:[-s*1.08,1.76,z-1],w:.52,h:.52,glow:2.4});lamps.push({s:sp.at(-1),p:[-s*.9,1.85,z-.9],on:.9});sp.push({t:'calm',r:[0,0,1,1],p:[s*(W-.03),1.65,z-2],fix:-s*Math.PI/2,w:.62,h:.8})}
  const leaf=[-1,1].map(s=>({t:'front',front:1,x:s*.86,z:-L,dir:-s,w:.86,h:2.4,open:0,o,uv:s<0?[0,.5]:[1,.5]}));doors.push(...leaf);const h={o,L,b:upload(b.B),sp,at,mv:{doors,lamps},spec:{theme:0},z:0};halls=[h];cur=h;sky=[0,0,0];cam.a=cam.look=cam.tilt=trail=0;place(h,0,.8);dim=0;torch=1;extra=[];S.run();
  const ghost=chased?figure([0,1.2,2.4],{t:'figure',w:.95,h:2.38,off:1}):null;tw(260,k=>dim=k);const D=L-2.1,sec=chased?5600:4700,s0=steps;stepLen=1.05;bob=still?0:2.6;let heard=0;let seen=false;
  const tm=still?sec*.7:sec;await tw(tm,k=>{const e=k<.12?k*k/.24:(k-.06)/.94,z=.8-(D+.8)*e;place(h,Math.sin(k*9)*.12,z);steps=s0+(D+.8)*e/stepLen;if(Math.floor(steps)>heard){heard=Math.floor(steps);S.step(false,true);if(!still)shakeA=Math.max(shakeA,.12)}lamps.forEach((l,i)=>{const near=z-l.p[2];if(l.on&&near<(chased?6:3.6)){l.on=0;l.s.glow=0;S.pop();const d=doors[i];if(d.open){d.open=0;S.slam()}}});
   if(ghost){const w=cl((k-.36)/.08)*cl((.6-k)/.08);cam.look=Math.PI*.94*ease(w);ghost.off=w<.15;ghost.p=[Math.sin(k*30)*.1,1.25,z+lerp(3.4,1.5,cl((k-.4)/.18))];if(w>.55&&!seen){seen=true;S.sting(1);jolt(.6)}}else torchK=1;progress?.(k)});
  bob=1;stepLen=.78;S.burst();extra=[];h.mv.glowAt=[0,1.5,-L-.8];h.mv.glowK=.12;h.mv.glowC=[0,0,0];const z0=.8-(D+.8);await tw(900,k=>{const e=ease(k);leaf[0].open=leaf[1].open=-1.75*cl(k*2.2)*(2-cl(k*2.2))/1;h.mv.glowC=[5*e,7*e,10*e];place(h,0,lerp(z0,-L-.2,e*e));dim=1+e*2.5;torch=1-e;sky=[.30*e+.1,.42*e+.14,.55*e+.2];host.style.setProperty('--out',cl(k*2-1))});sky=[0,0,0]},
 flick:gutter,
 close(){live=false;for(const w of tweens)w.r();tweens.clear();removeEventListener('resize',size);removeEventListener('wakeup',go);S.stop();halls.forEach(free);if(ok){Object.values(tex).forEach(t=>gl.deleteTexture(t));gl.getExtension('WEBGL_lose_context')?.loseContext()}},
 // for checking the picture: move the clock by hand
 test:{step(ms){step(ms);draw()},cam,set(o){if('torch'in o)torch=o.torch;if('flash'in o)flash=o.flash;scale=o.scale||scale},get halls(){return halls},extra:()=>extra,stop(){run=true}}}}
