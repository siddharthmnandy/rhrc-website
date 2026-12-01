// ASCII figures: detailed character-rendered 3D scenes drawn on canvas.
// Each figure only runs while on screen, can be tilted with a pointer or finger,
// and holds still when the visitor prefers reduced motion.
(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAMP=" .`'-:;=+*ox#%&@$";
const NR=RAMP.length-1;
const items=[];let raf=0,last=0,running=false;
// figures set themselves up the first time they come near the screen, not at page load
const io=new IntersectionObserver(es=>{for(const e of es){const it=e.target.__it;if(!it)continue;it.vis=e.isIntersecting;
 if(it.vis&&it.stale){it.stale=false;size(it);draw(it)}}tick()},{rootMargin:'200px'});

// engine
function size(it){const b=it.cv.getBoundingClientRect(),r={width:it.cv.clientWidth||b.width,height:it.cv.clientHeight||b.height};const dpr=Math.min(devicePixelRatio||1,1.5);it.dpr=dpr;it.w=r.width;it.h=r.height;
 it.cv.width=Math.max(1,Math.round(r.width*dpr));it.cv.height=Math.max(1,Math.round(r.height*dpr));it.ctx.setTransform(dpr,0,0,dpr,0,0);
 it.fs=(it.w<420?Math.max(Math.min(6.5,it.base),it.base-1):it.base)+(it.boost||0);it.font=`600 ${it.fs}px ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace`;
 it.ctx.font=it.font;it.cw=it.ctx.measureText('M').width||it.fs*.6;it.ch=Math.round(it.fs*1.16*10)/10;
 it.cols=Math.max(0,Math.floor(it.w/it.cw));it.rows=Math.max(0,Math.floor(it.h/it.ch));const n=it.cols*it.rows;
 it.buf=new Float32Array(n);it.tn=new Float32Array(n);it.zb=new Float32Array(n);it.chr=new Array(n);it.sheet=sheet(it);it.warm=4;it.ready=it.cols>8&&it.rows>4}

// glyph atlas: every character in every tone is drawn once into one shared sheet per
// text size, then stamped at its exact pixel size (no resampling, one image source)
const SHEETS=new Map();const SC=64,SR=72;
function sheet(it){const key=it.fs+'|'+it.dpr;let sh=SHEETS.get(key);if(sh)return sh;
 const gw=Math.ceil(it.cw*it.dpr)+1,gh=Math.ceil(it.ch*it.dpr)+1;const cv=document.createElement('canvas');cv.width=gw*SC;cv.height=gh*SR;
 const x=cv.getContext('2d');x.font=`600 ${it.fs*it.dpr}px ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace`;x.textBaseline='top';
 sh={cv,x,gw,gh,slots:new Map(),n:0,fy:(it.ch-it.fs)/2*it.dpr};SHEETS.set(key,sh);return sh}
function glyph(sh,ch,lvl,tb,hot){const k=ch+lvl+'_'+tb+(hot?'h':'');let g=sh.slots.get(k);if(g)return g;
 if(sh.n>=SC*SR){sh.slots.clear();sh.n=0;sh.x.clearRect(0,0,sh.cv.width,sh.cv.height)}
 const sx=(sh.n%SC)*sh.gw,sy=Math.floor(sh.n/SC)*sh.gh;sh.n++;
 const v=lvl/15,t=tb/4;const lo=hot?[70,130,255]:[86,128,196],hi=[255,255,255],mid=hot?[120,185,255]:[159,198,255];
 const col=t<.5?lo.map((c,i)=>c+(mid[i]-c)*t*2):mid.map((c,i)=>c+(hi[i]-c)*(t-.5)*2);
 sh.x.fillStyle=`rgba(${col.map(Math.round).join(',')},${(.16+v*.84).toFixed(3)})`;sh.x.fillText(ch,sx,sy+sh.fy);g=[sx,sy];sh.slots.set(k,g);return g}

function draw(it){if(!it.ready)return;const {ctx,cols,rows,buf,tn,zb,chr}=it;buf.fill(0);tn.fill(.5);zb.fill(1e9);chr.fill(undefined);
 it.ax+=(it.tx-it.ax)*.12;it.ay+=(it.ty-it.ay)*.12;it.lx+=(it.lt[0]-it.lx)*.15;it.ly+=(it.lt[1]-it.ly)*.15;
 if(!it.drag){it.yaw+=it.vy;it.pitch+=it.vp;it.vy*=.95;it.vp*=.95}it.hot+=((it.target>1?1:0)-it.hot)*.1;
 setLight(it.lx,it.ly);
 it.fn({t:it.t,C:cols,R:rows,b:buf,tn,zb,c:chr,a:it.cw/it.ch,it,q:it.q??1,yaw:it.yaw+it.ax*.25,pitch:it.pitch+it.ay*.2});
 setLight(-.55,-.65);
 const d=it.dpr,sh=it.sheet,gw=sh.gw,gh=sh.gh,src=sh.cv;ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,it.cv.width,it.cv.height);
 const ox=(it.w-cols*it.cw)/2*d,oy=(it.h-rows*it.ch)/2*d,cw=it.cw*d,chh=it.ch*d,hot=it.hot>.5;
 for(let k=0;k<buf.length;k++){const v=buf[k];if(v<.012)continue;const vv=v>1?1:v;
  const ch=chr[k]||RAMP[Math.max(1,Math.min(NR,Math.round(vv*NR)))];if(ch===' '||ch==='\u00a0')continue;
  const tt=tn[k];const g=glyph(sh,ch,Math.round(vv*15),Math.round((tt<0?0:tt>1?1:tt)*4),hot);const i=k%cols,j=(k-i)/cols;
  ctx.drawImage(src,g[0],g[1],gw,gh,Math.round(ox+i*cw),Math.round(oy+j*chh),gw,gh)}}

// one shared clock: figures take turns inside a small time budget each frame,
// each keeps its own time so motion speed stays right even when it skips a turn,
// and the budget shrinks while the page is scrolling so scrolling stays smooth
let turn=0,scrollAt=0;addEventListener('scroll',()=>{scrollAt=performance.now()},{passive:true});
const SLOW=innerWidth<760||(navigator.hardwareConcurrency||8)<=4;
function loop(now){if(!running)return;
 let live=items.filter(it=>it.vis&&it.ready);
 // figures in a group (the four field panels) share one full-speed slot: the hovered one,
 // or the one nearest the middle of the screen; the others move on a slow tick
 const groups={};for(const it of live)if(it.group)(groups[it.group]=groups[it.group]||[]).push(it);
 for(const g in groups){const list=groups[g];let lead=list.find(it=>it.target>1);
  if(!lead){let best=1e9;for(const it of list){const r=it.cv.getBoundingClientRect();const d=Math.abs(r.top+r.height/2-innerHeight/2);if(d<best){best=d;lead=it}}}
  for(const it of list)it.lead=it===lead}
 live=live.filter(it=>!it.group||it.lead||now-(it.lastT||0)>(SLOW?700:400));
 if(live.length&&now-last>=(SLOW?40:30)){last=now;const budget=(now-scrollAt<160?2.5:SLOW?6:8);const t0=performance.now();
  for(let n=0;n<live.length;n++){const it=live[(turn+n)%live.length];if(n>0&&performance.now()-t0>budget)break;
   const dt=Math.min(.12,(now-(it.lastT||now))/1000);it.lastT=now;it.speed+=(it.target-it.speed)*Math.min(1,dt*2.4);it.t+=dt*it.speed;
   const s0=performance.now();draw(it);const c=Math.min(40,performance.now()-s0);if(it.warm>0)it.warm--;else it.cost=(it.cost||c)*.9+c*.1;
   // a figure that keeps running slow on this device gets coarser characters (at most twice)
   if(it.cost>(SLOW?5:7)&&++it.slowN>20){it.slowN=0;it.cost=0;if((it.q??1)>=1)it.q=.6;else if((it.boost||0)<2){it.boost=(it.boost||0)+1;size(it)}}else if(it.cost<=(SLOW?5:7))it.slowN=0}
  turn=(turn+1)%Math.max(1,live.length)}
 raf=requestAnimationFrame(loop)}
function tick(){const any=!RM&&items.some(i=>i.vis);if(any&&!running){running=true;last=performance.now();raf=requestAnimationFrame(loop)}else if(!any&&running){running=false;cancelAnimationFrame(raf)}}

function add(cv,fn,opt={}){const it={cv,fn,ctx:cv.getContext('2d'),base:opt.fs||8,speed:1,target:1,vis:false,slowN:0,q:SLOW?.6:1,t:opt.t0??(2+Math.random()*4),ax:0,ay:0,tx:0,ty:0,yaw:0,pitch:0,vy:0,vp:0,drag:false,hot:0,lx:-.55,ly:-.65,lt:[-.55,-.65],group:opt.group||''};
 cv.__it=it;it.stale=true;items.push(it);
 new ResizeObserver(()=>{if(it.vis){size(it);draw(it)}else it.stale=true}).observe(cv);io.observe(cv);
 const host=(opt.hover&&cv.closest(opt.hover))||cv;
 host.addEventListener('pointerenter',()=>it.target=2.2);
 host.addEventListener('pointerleave',()=>{it.target=1;it.tx=0;it.ty=0;it.lt=[-.55,-.65]});
 let lastX=0,lastY=0,moved=0;
 cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();const nx=((e.clientX-r.left)/r.width-.5)*2,ny=((e.clientY-r.top)/r.height-.5)*2;it.tx=nx;it.ty=ny;
  // the light sits where the pointer is
  it.lt=[nx*1.4,ny*1.4];
  if(it.drag){const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);const k=Math.PI*1.6/Math.max(260,r.width);it.yaw+=dx*k;it.pitch+=dy*k;it.vy=dx*k;it.vp=dy*k}if(RM)draw(it)},{passive:true});
 cv.addEventListener('pointerdown',e=>{it.drag=true;lastX=e.clientX;lastY=e.clientY;moved=0;it.vy=it.vp=0;cv.closest('.fx')?.classList.add('dragging');if(cv.setPointerCapture&&e.isPrimary)cv.setPointerCapture(e.pointerId)});
 const up=()=>{if(!it.drag)return;it.drag=false;if(RM)draw(it)};
 cv.addEventListener('pointerup',e=>{cv.closest('.fx')?.classList.remove('dragging');up(e)});cv.addEventListener('pointercancel',()=>{it.drag=false;cv.closest('.fx')?.classList.remove('dragging')});
 cv.addEventListener('dblclick',()=>{it.yaw=it.pitch=it.vy=it.vp=0});
 return it}

// 3D helpers
const N3=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l]};
let LIGHT=N3(-.55,-.65,-.75),HALF=N3(LIGHT[0],LIGHT[1],LIGHT[2]-1);
const setLight=(x,y)=>{LIGHT=N3(x,y,-.75);HALF=N3(LIGHT[0],LIGHT[1],LIGHT[2]-1)};
const shadeN=(nx,ny,nz,amb=.06,kd=.78,ks=.75,p=28)=>{const d=Math.max(0,nx*LIGHT[0]+ny*LIGHT[1]+nz*LIGHT[2]);const h=Math.max(0,nx*HALF[0]+ny*HALF[1]+nz*HALF[2]);return amb+kd*d+ks*Math.pow(h,p)};
const rotY=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0]*c+p[2]*s,p[1],-p[0]*s+p[2]*c]};
const rotX=(p,a)=>{const c=Math.cos(a),s=Math.sin(a);return[p[0],p[1]*c-p[2]*s,p[1]*s+p[2]*c]};
// camera: looks along +z from z=-D; F scales world units to rows
const cam=(S,D,F)=>p=>{const s=F/(p[2]+D);return[S.C/2+p[0]*s/S.a,S.R/2+p[1]*s,s,p[2]]};
const plot=(S,i,j,z,v,tone,ch)=>{i=Math.round(i);j=Math.round(j);if(i<0||j<0||i>=S.C||j>=S.R)return;const k=j*S.C+i;if(z<S.zb[k]){S.zb[k]=z;S.b[k]=v;S.tn[k]=tone;S.c[k]=ch}};
const glow=(S,i,j,v,tone)=>{i=Math.round(i);j=Math.round(j);if(i<0||j<0||i>=S.C||j>=S.R)return;const k=j*S.C+i;if(S.zb[k]>=1e8&&v>S.b[k]){S.b[k]=v;S.tn[k]=tone}};
// a lit sphere splatted with depth
function ball(S,P,c,rad,tone,bright=1){const q=P(c);const rr=rad*q[2];if(rr<.35){plot(S,q[0],q[1],c[2],.55*bright,tone);return}
 const i0=Math.floor(q[0]-rr/S.a-1),i1=Math.ceil(q[0]+rr/S.a+1),j0=Math.floor(q[1]-rr-1),j1=Math.ceil(q[1]+rr+1);
 for(let j=j0;j<=j1;j++){if(j<0||j>=S.R)continue;const dy=(j-q[1])/rr;
  for(let i=i0;i<=i1;i++){if(i<0||i>=S.C)continue;const dx=(i-q[0])*S.a/rr;const d2=dx*dx+dy*dy;if(d2>1)continue;
   const nz=-Math.sqrt(1-d2);const v=Math.min(1.05,shadeN(dx,dy,nz)*bright);const rim=Math.pow(1+nz,3)*.25;
   const k=j*S.C+i,z=c[2]+nz*rad;if(z<S.zb[k]){S.zb[k]=z;S.b[k]=v+rim*.3;S.tn[k]=tone;S.c[k]=undefined}}}}
// drifting dust behind every scene for depth
const dust=(S,n,seed,sp=.04)=>{for(let k=0;k<n;k++){const h=Math.sin(k*91.7+seed)*43758.5453,f=h-Math.floor(h);const g=Math.sin(k*12.9+seed*3)*24634.6345,e=g-Math.floor(g);
 const x=((f+S.t*sp*(.3+e))%1)*S.C,y=(e*S.R+Math.sin(S.t*.5+k)*.6);const tw=(Math.sin(S.t*2+k*1.3)+1)/2;glow(S,x,y,.08+tw*.16,0)}};

// shaded surface point with depth test
const surf=(S,P,p,n,tone,amb=.05,kd=.72,ks=1,pw=36)=>{const q=P(p);const i=Math.round(q[0]),j=Math.round(q[1]);if(i<0||j<0||i>=S.C||j>=S.R)return;const k=j*S.C+i;
 if(p[2]>=S.zb[k])return;S.zb[k]=p[2];S.b[k]=Math.min(1.1,shadeN(n[0],n[1],n[2],amb,kd,ks,pw)+Math.pow(1-Math.abs(n[2]),3)*.22);S.tn[k]=tone;S.c[k]=undefined};
// sweep a tube of radius r along a list of points
const tube=(S,P,pts,r,tone,around,ks=1,amb=.05)=>{const st=S.q<1?2:1;if(S.q<1)around=Math.max(4,Math.round(around*.7));for(let k=0;k<pts.length;k+=st){const a=pts[Math.max(0,k-1)],b=pts[Math.min(pts.length-1,k+1)],c=pts[k];
 const T=N3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);let U=Math.abs(T[1])<.9?[0,1,0]:[1,0,0];
 let Nn=N3(T[1]*U[2]-T[2]*U[1],T[2]*U[0]-T[0]*U[2],T[0]*U[1]-T[1]*U[0]);const B=[T[1]*Nn[2]-T[2]*Nn[1],T[2]*Nn[0]-T[0]*Nn[2],T[0]*Nn[1]-T[1]*Nn[0]];
 for(let v=0;v<around;v++){const an=v/around*Math.PI*2,cv=Math.cos(an),sv=Math.sin(an);const n=[Nn[0]*cv+B[0]*sv,Nn[1]*cv+B[1]*sv,Nn[2]*cv+B[2]*sv];
  surf(S,P,[c[0]+n[0]*r,c[1]+n[1]*r,c[2]+n[2]*r],n,tone,amb,.72,ks)}}};
const seg=(A,B,n)=>{const o=[];for(let k=0;k<=n;k++){const f=k/n;o.push([A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,A[2]+(B[2]-A[2])*f])}return o};

// health: DNA double helix as smooth tubes with base-pair rungs
const BASES=[];for(let k=0;k<64;k++)BASES.push((Math.sin(k*12.9898)*43758.5453%1+1)%1);
const helix=S=>{dust(S,70,1);
 const Len=7.6,Rh=1,turns=1.7,D=7.5,off=Math.PI*.8;const F=Math.min(S.C*.92*S.a*D/Len,S.R*.4*D/(Rh+.25));const P=cam(S,D,F);
 const spin=S.t*.7;const xf=p=>rotX(rotY(rotX(p,.18),-.2+S.yaw),S.pitch);
 const n=Math.max(150,Math.round(S.C*2));const s1=[],s2=[];
 for(let k=0;k<=n;k++){const u=k/n,x=(u-.5)*Len,ang=u*turns*Math.PI*2+spin;s1.push(xf([x,Rh*Math.cos(ang)+.3,Rh*Math.sin(ang)]));s2.push(xf([x,Rh*Math.cos(ang+off)+.3,Rh*Math.sin(ang+off)]))}
 tube(S,P,s1,.17,1,12);tube(S,P,s2,.17,.85,12);
 const rungs=20;for(let k=1;k<rungs;k++){const u=k/rungs,x=(u-.5)*Len,ang=u*turns*Math.PI*2+spin;
  const A=[x,Rh*Math.cos(ang)+.3,Rh*Math.sin(ang)],B=[x,Rh*Math.cos(ang+off)+.3,Rh*Math.sin(ang+off)],M=[(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2];
  const pr=BASES[k]>.5;tube(S,P,seg(xf(A),xf(M),16),.075,pr?.35:.6,8,.7);tube(S,P,seg(xf(M),xf(B),16),.075,pr?.6:.35,8,.7)}};

// physical sciences: atom with a packed nucleus and orbiting electrons
const NUC=[];{const n=19;for(let k=0;k<n;k++){const y=1-2*(k+.5)/n,r=Math.sqrt(1-y*y),th=k*2.39996;const rad=k%6===0?.12:.42+.08*(k%3);NUC.push([Math.cos(th)*r*rad,y*rad,Math.sin(th)*r*rad,k%2])}}
const atom=S=>{dust(S,80,2);
 const D=7.5,Ro=2.1;const F=Math.min(S.C*.9*S.a*D/(Ro*2.3),S.R*.42*D/Ro);const P=cam(S,D,F);
 const yaw=S.t*.18+S.yaw,pitch=.35+S.pitch;const xf=p=>rotX(rotY(p,yaw),pitch);
 const nr=S.t*.4;for(const [x,y,z,pr] of NUC){const p=rotY(rotX([x,y,z],nr),nr*.7);ball(S,P,xf(p),.3,pr?1:.4,pr?1:.9)}
 // soft glow around the nucleus
 const c0=P(xf([0,0,0]));for(let j=0;j<S.R;j++)for(let i=0;i<S.C;i++){const d=Math.hypot((i-c0[0])*S.a,j-c0[1])/(F/D);if(d<1.5)glow(S,i,j,.22*(1-d/1.5),.6)}
 for(let o=0;o<3;o++){const ti=o*Math.PI/3,inc=1.15;
  const orb=th=>rotY(rotX([Ro*Math.cos(th),0,Ro*Math.sin(th)],inc),ti);
  const pts=[];const m=Math.max(220,Math.round(S.C*3));for(let s=0;s<=m;s++)pts.push(xf(orb(s/m*Math.PI*2)));tube(S,P,pts,.035,.5,6,.8);
  const e0=S.t*(1.6+o*.25)+o*2.2;
  for(let q=30;q>=1;q--){const p=xf(orb(e0-q*.03));const pp=P(p);plot(S,pp[0],pp[1],p[2]-.05,.85*(1-q/31),.95,q<8?'*':q<18?'+':'-')}
  ball(S,P,xf(orb(e0)),.17,1,1.2)}};

// computing: a microchip on a circuit board, data racing along the traces
const rnd=k=>{const h=Math.sin(k*127.1+311.7)*43758.5453;return h-Math.floor(h)};
let CHIPG=null;
const chipGeo=()=>{if(CHIPG)return CHIPG;const P=[],N=[],T=[],K=[];const add=(x,y,z,nx,ny,nz,t,k=0)=>{P.push(x,y,z);N.push(nx,ny,nz);T.push(t);K.push(k)};
 const face=(o,u,v,nu,nv,n,t,st=.025)=>{for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){const a=i/nu,b=j/nv;add(o[0]+u[0]*a+v[0]*b,o[1]+u[1]*a+v[1]*b,o[2]+u[2]*a+v[2]*b,n[0],n[1],n[2],t)}};
 const box=(x0,x1,y0,y1,z0,z1,t,d=.025)=>{const nx=Math.max(1,Math.round((x1-x0)/d)),ny=Math.max(1,Math.round((y1-y0)/d)),nz=Math.max(1,Math.round((z1-z0)/d));
  face([x0,y0,z0],[x1-x0,0,0],[0,0,z1-z0],nx,nz,[0,-1,0],t);face([x0,y1,z0],[x1-x0,0,0],[0,0,z1-z0],nx,nz,[0,1,0],t);
  face([x0,y0,z0],[0,y1-y0,0],[0,0,z1-z0],ny,nz,[-1,0,0],t);face([x1,y0,z0],[0,y1-y0,0],[0,0,z1-z0],ny,nz,[1,0,0],t);
  face([x0,y0,z0],[x1-x0,0,0],[0,y1-y0,0],nx,ny,[0,0,-1],t);face([x0,y0,z1],[x1-x0,0,0],[0,y1-y0,0],nx,ny,[0,0,1],t)};
 const H=.95,Y=-.32;box(-H,H,Y,0,-H,H,.45,.045);
 // the die: a bright square ring etched into the top
 for(let k=0;k<=110;k++){const f=k/110*2-1;for(const [x,z] of [[f*.52,-.52],[f*.52,.52],[-.52,f*.52],[.52,f*.52]])add(x,Y-.004,z,0,-1,0,1,2)}
 for(let k=0;k<=60;k++){const a=k/60*Math.PI*2;add(-.72+Math.cos(a)*.07,Y-.004,-.72+Math.sin(a)*.07,0,-1,0,1,2)}
 // pins on all four sides
 const pins=[],np=8;for(let s4=0;s4<4;s4++)for(let q=0;q<np;q++){const o=-.78+q*(1.56/(np-1));
  const [x0,x1,z0,z1,ex,ez,dx,dz]=s4===0?[H,1.22,o-.04,o+.04,1.22,o,1,0]:s4===1?[-1.22,-H,o-.04,o+.04,-1.22,o,-1,0]:s4===2?[o-.04,o+.04,H,1.22,o,1.22,0,1]:[o-.04,o+.04,-1.22,-H,o,-1.22,0,-1];
  box(x0,x1,-.07,0,z0,z1,.95,.04);pins.push([ex,ez,dx,dz,s4*np+q])}
 // traces: out from each pin, a 45 degree bend, then to a pad
 const traces=[];for(const [ex,ez,dx,dz,id] of pins){const l1=.25+rnd(id)*.55,turn=rnd(id+50)>.5?1:-1,l2=.35+rnd(id+90)*.7;
  const p0=[ex,ez],p1=[ex+dx*l1,ez+dz*l1],p2=[p1[0]+(dx+(dz?turn:0))*l2*.7071*(dz?1:1)+(dz?0:0),p1[1]+(dz+(dx?turn:0))*l2*.7071];
  const lim=2.45;p2[0]=Math.max(-lim,Math.min(lim,p2[0]));p2[1]=Math.max(-lim,Math.min(lim,p2[1]));
  const p3=[p2[0]+dx*.25,p2[1]+dz*.25];const pts=[p0,p1,p2,p3];const path=[];
  for(let sgm=0;sgm<3;sgm++){const A=pts[sgm],B=pts[sgm+1];const L=Math.hypot(B[0]-A[0],B[1]-A[1]);const n=Math.max(2,Math.round(L/.028));for(let k=0;k<n;k++){const f=k/n;path.push([A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f])}}
  path.push(p3);for(const [x,z] of path)add(x,0,z,0,-1,0,.5,1);
  for(let k=0;k<24;k++){const a=k/24*Math.PI*2;for(const r of [.055])add(p3[0]+Math.cos(a)*r,0,p3[1]+Math.sin(a)*r,0,-1,0,.9,3)}
  traces.push({path,sp:.18+rnd(id+7)*.25,off:rnd(id+3),out:rnd(id+11)>.4})}
 // board: a faint dotted grid
 for(let x=-2.4;x<=2.41;x+=.2)for(let z=-2.4;z<=2.41;z+=.2)if((Math.abs(x)>1.3||Math.abs(z)>1.3)&&Math.round((x+z)*5)%2===0)add(x,.002,z,0,-1,0,.15,4);
 return CHIPG={P:new Float32Array(P),N:new Float32Array(N),T:new Float32Array(T),K:new Uint8Array(K),n:T.length,traces}};
const chip=S=>{
 for(let i=0;i<S.C;i+=2){const h=Math.sin(i*78.233)*43758.5453,f=h-Math.floor(h);const sp=2+f*5,len=4+Math.floor(f*10);const head=((S.t*sp+f*40)%(S.R+len*2))-len;
  for(let q=0;q<len;q++){const j=Math.floor(head-q);if(j<0||j>=S.R)continue;const bit=((i*7+j*13+Math.floor(S.t*6+f*9))%5)<2?'1':'0';const k=j*S.C+i;S.b[k]=q===0?.26:.14*(1-q/len)+.04;S.tn[k]=0;S.c[k]=bit}}
 const g=chipGeo();const D=8.5,ext=2.7;const F=Math.min(S.C*.94*S.a*D/(ext*2),S.R*.92*D/(ext*2*.78));
 const yaw=S.t*.22+.6+S.yaw,pitch=.95+S.pitch;const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const m00=cy,m01=0,m02=sy,m10=sp*sy,m11=cp,m12=-sp*cy,m20=-cp*sy,m21=sp,m22=cp*cy;
 const {P,N,T,K,n}=g,C=S.C,R=S.R,a=S.a,b=S.b,zb=S.zb,tn=S.tn,c=S.c,hx=C/2,hy=R/2+R*.04;
 const tf=(x,y,z)=>{const rz=m20*x+m21*y+m22*z;const s=F/(rz+D);return[hx+(m00*x+m01*y+m02*z)*s/a,hy+(m10*x+m11*y+m12*z)*s,rz]};
 for(let k=0;k<n;k++){const x=P[k*3],y=P[k*3+1],z=P[k*3+2];const rz=m20*x+m21*y+m22*z;const s=F/(rz+D);
  const i=Math.round(hx+(m00*x+m01*y+m02*z)*s/a),j=Math.round(hy+(m10*x+m11*y+m12*z)*s);if(i<0||j<0||i>=C||j>=R)continue;const q=j*C+i;if(rz>=zb[q])continue;
  const kind=K[k];zb[q]=rz;tn[q]=T[k];
  if(kind===0){const nx=N[k*3],ny=N[k*3+1],nz=N[k*3+2];const Nx=m00*nx+m01*ny+m02*nz,Ny=m10*nx+m11*ny+m12*nz,Nz=m20*nx+m21*ny+m22*nz;b[q]=Math.min(1.05,shadeN(Nx,Ny,Nz,.06,.75,.9,30));c[q]=undefined}
  else if(kind===1){b[q]=.3;c[q]=undefined}else if(kind===2){b[q]=.95;c[q]=undefined}else if(kind===3){b[q]=.7;c[q]='o'}else{b[q]=.12;c[q]='.'}}
 // "RHRC" etched on the chip when its top faces you
 const top=tf(0,-.33,0);if(m11>.2&&F/(top[2]+D)*.9>3){const word='RHRC';for(let k=0;k<4;k++){const i=Math.round(top[0]-2+k),j=Math.round(top[1]);if(i>=0&&j>=0&&i<C&&j<R){const q=j*C+i;b[q]=1.05;tn[q]=1;c[q]=word[k];zb[q]=-9}}}
 // data packets
 for(const tr of g.traces){const L=tr.path.length;const f=((S.t*tr.sp+tr.off)%1);const pos=tr.out?f:1-f;
  for(let q=0;q<9;q++){const idx=Math.round((tr.out?pos-q*.018:pos+q*.018)*(L-1));if(idx<0||idx>=L)continue;const [x,z]=tr.path[idx];const p=tf(x,-.01,z);
   plot(S,p[0],p[1],p[2]-.01,q?.85-q*.08:1.1,1,q?(q<3?'*':'+'):'@')}}};

// social sciences: a lit globe with connections between people
// coarse coastlines (longitude, latitude), traced from a world map
const LAND=[
[-168,66,-162,70,-140,70,-120,72,-95,72,-80,73,-62,66,-55,52,-66,45,-70,42,-76,38,-81,31,-80,25,-84,30,-90,29,-97,26,-97,21,-92,18,-87,21,-83,15,-79,9,-83,8,-86,12,-92,14,-105,20,-110,23,-117,32,-124,40,-124,48,-133,56,-150,60,-165,60],
[-73,78,-60,82,-30,83,-20,76,-22,70,-42,60,-50,64,-55,70],
[-80,9,-77,8,-72,12,-62,10,-52,5,-50,0,-35,-5,-35,-9,-39,-15,-41,-22,-48,-26,-53,-33,-58,-38,-62,-41,-65,-47,-68,-52,-72,-54,-75,-50,-74,-42,-72,-30,-71,-18,-76,-14,-81,-6,-80,0,-78,2],
[-17,21,-13,28,-9,33,-6,36,10,37,11,33,20,31,32,31,34,28,39,18,43,12,51,12,48,5,41,-2,40,-10,40,-16,35,-22,33,-26,27,-34,20,-35,18,-30,15,-26,12,-17,13,-8,9,-1,9,4,4,6,-5,5,-8,4,-13,8,-17,13],
[44,-25,47,-25,50,-15,49,-12,44,-17],
[-10,36,-9,44,-1,46,-4,48,2,51,8,54,9,57,12,56,20,55,23,60,21,63,25,66,17,69,24,71,33,70,44,68,56,69,68,72,80,73,100,78,115,74,130,72,142,72,160,70,180,69,180,65,175,62,163,60,158,52,156,57,143,59,137,54,141,48,135,43,130,42,127,38,126,35,122,40,118,38,121,31,121,28,117,24,109,21,106,19,109,12,105,9,103,10,100,13,100,8,103,2,100,4,98,9,97,17,93,21,89,22,86,20,80,15,78,8,73,17,72,22,66,25,57,26,56,25,52,28,48,30,56,24,58,22,55,17,52,16,45,13,43,15,38,22,35,28,33,30,35,33,36,36,30,36,27,37,26,40,23,40,22,36,20,40,19,42,13,46,12,44,16,41,18,40,16,38,12,38,14,41,10,44,7,43,3,43,-1,37,-6,36],
[-6,50,1,51,0,53,-3,56,-5,58,-6,56,-5,54,-3,54,-5,52],[-10,52,-6,52,-6,55,-8,55],[-24,64,-14,64,-14,66,-22,66],
[130,31,131,34,135,34,140,35,141,38,142,41,140,41,139,38,136,36,132,35],[140,42,145,43,142,45],
[95,5,98,4,104,-2,106,-6,101,-3],[109,1,111,2,117,7,119,5,117,1,116,-4,110,-3],[105,-6,114,-7,114,-8,106,-7],[131,-1,138,-2,147,-6,150,-10,143,-9,138,-8,132,-4],[120,18,122,18,126,7,124,7,120,14],
[114,-22,114,-26,115,-34,118,-35,124,-34,129,-31,135,-35,138,-35,140,-38,147,-39,150,-37,153,-31,153,-25,146,-19,145,-15,142,-11,141,-17,136,-12,132,-11,129,-15,125,-14,122,-17],
[172,-34,175,-37,178,-38,176,-41,174,-41],[172,-41,174,-42,171,-46,167,-46],[-85,22,-74,20,-77,20],[80,6,82,7,81,9,80,8]];
const WATER=[[-95,59,-87,64,-79,63,-78,55,-82,52,-88,56]];
const inPoly=(x,y,poly)=>{let ins=false;for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){const xi=poly[i],yi=poly[i+1],xj=poly[j],yj=poly[j+1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)ins=!ins}return ins};
let LMASK=null;const MW=180,MH=90;
const landMask=()=>{if(LMASK)return LMASK;const m=new Float32Array(MW*MH);for(let j=0;j<MH;j++){const lat=90-(j+.5)*180/MH;for(let i=0;i<MW;i++){const lon=-180+(i+.5)*360/MW;
 let v=lat<-66?1:0;if(!v)for(const pl of LAND)if(inPoly(lon,lat,pl)){v=1;break}if(v)for(const w of WATER)if(inPoly(lon,lat,w)){v=0;break}m[j*MW+i]=v}}
 // soften the coast a little
 const o=new Float32Array(MW*MH);for(let j=0;j<MH;j++)for(let i=0;i<MW;i++){let s=0,n=0;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const jj=j+dj;if(jj<0||jj>=MH)continue;s+=m[jj*MW+((i+di+MW)%MW)]*(di||dj?1:4);n+=di||dj?1:4}o[j*MW+i]=s/n}
 return LMASK=o};
const landAt=(lon,lat)=>{const m=landMask();const x=((lon/Math.PI*180+180)/360*MW-.5+MW)%MW,y=Math.max(0,Math.min(MH-1.001,(90-lat/Math.PI*180)/180*MH-.5));const x0=Math.floor(x),y0=Math.floor(y),fx=x-x0,fy=y-y0,x1=(x0+1)%MW;
 return (m[y0*MW+x0]*(1-fx)+m[y0*MW+x1]*fx)*(1-fy)+(m[(y0+1)*MW+x0]*(1-fx)+m[(y0+1)*MW+x1]*fx)*fy};
const D2R=Math.PI/180;
const HOME=[-104.6,50.45];
const CITIES=[[-79.4,43.7],[-99.1,19.4],[-46.6,-23.5],[-0.1,51.5],[3.4,6.5],[36.8,-1.3],[77.2,28.6],[116.4,39.9],[139.7,35.7],[151.2,-33.9],[121,14.6],[-123.1,49.3],[-70.6,-33.4],[18.4,-33.9]];
const toV=([lo,la])=>[-Math.cos(la*D2R)*Math.sin(lo*D2R),-Math.sin(la*D2R),Math.cos(la*D2R)*Math.cos(lo*D2R)];
const globe=S=>{if(S.it.t0g===undefined)S.it.t0g=S.t;dust(S,90,4,.02);
 const r=Math.min(S.R*.43,S.C*S.a*.38);const cx=S.C/2,cy=S.R/2;const spin=(180-HOME[0])*D2R-(S.t-S.it.t0g)*.1+S.yaw,tilt=.62+S.pitch;
 // spin turns the globe so Regina starts facing you; view() maps a world point to the screen
 const view=p=>rotX(rotY(p,-spin),tilt);
 for(let j=0;j<S.R;j++)for(let i=0;i<S.C;i++){const X=(i-cx)*S.a/r,Y=(j-cy)/r;const d=Math.sqrt(X*X+Y*Y);if(d>1&&d<1.14){const k=j*S.C+i;S.b[k]=.3*(1-(d-1)/.14);S.tn[k]=.45;S.c[k]=undefined}}
 for(let j=0;j<S.R;j++)for(let i=0;i<S.C;i++){const X=(i-cx)*S.a/r,Y=(j-cy)/r;const d2=X*X+Y*Y;if(d2>1)continue;
  const Z=-Math.sqrt(1-d2);const w=rotY(rotX([X,Y,Z],-tilt),spin);const lat=Math.asin(-w[1]),lon=Math.atan2(-w[0],w[2]);
  const lam=Math.max(0,X*LIGHT[0]+Y*LIGHT[1]+Z*LIGHT[2]);const day=Math.min(1,.15+lam*1.3);const limb=Math.pow(-Z,.35);
  const L=landAt(lon,lat);const k=j*S.C+i;S.zb[k]=Z;S.c[k]=undefined;
  if(L>.5){const ice=Math.abs(lat)>62*D2R;const coast=L<.8;S.b[k]=(ice?.42:.36)+.62*day*limb+(coast?.14:0);S.tn[k]=ice?1:coast?1:.8}
  else{const h=Math.max(0,X*HALF[0]+Y*HALF[1]+Z*HALF[2]);const spec=Math.pow(h,50)*.9;S.b[k]=.05+.1*day*limb+spec;S.tn[k]=spec>.2?1:.15}
  const g=Math.abs(((lat/D2R)+90)%30-15)>14.4||Math.abs(((lon/D2R)+180)%30-15)>14.5;if(g&&L<=.5&&-Z>.35){S.b[k]=Math.max(S.b[k],.1+.06*day);S.tn[k]=.3;S.c[k]='.'}}
 const P3=p=>{const v=view(p);return[cx+v[0]*r/S.a,cy+v[1]*r,v[2]]};
 const A=toV(HOME);
 CITIES.forEach((cty,li)=>{const B=toV(cty);const om=Math.acos(Math.max(-1,Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])));const so=Math.sin(om)||1;
  const pulse=(S.t*.3+li*.21)%1;const n=Math.max(40,Math.round(om*70));
  for(let s=0;s<=n;s++){const f=s/n;const ka=Math.sin((1-f)*om)/so,kb=Math.sin(f*om)/so;const lift=1+.28*Math.sin(Math.PI*f)*Math.min(1,om);
   const p=[(A[0]*ka+B[0]*kb)*lift,(A[1]*ka+B[1]*kb)*lift,(A[2]*ka+B[2]*kb)*lift];const q=P3(p);
   const hot=Math.abs(f-pulse)<.035;plot(S,q[0],q[1],q[2]-.002,hot?1.1:.4,hot?1:.7,hot?'@':'.')}
  const e=P3(B);if(e[2]<0){const bl=(Math.sin(S.t*3+li*1.9)+1)/2;plot(S,e[0],e[1],e[2]-.01,.8+bl*.3,1,bl>.5?'o':'*')}});
 const h=P3(A);if(h[2]<0){const pr=(S.t*1.4)%1;for(let k=0;k<36;k++){const an=k/36*Math.PI*2;plot(S,h[0]+Math.cos(an)*(1+pr*3)/S.a*.5,h[1]+Math.sin(an)*(1+pr*3)*.5,h[2]-.02,.9*(1-pr),1,'.')}plot(S,h[0],h[1],h[2]-.03,1.15,1,'@')}};

// the rhrc wordmark, embossed, over drifting contour lines
const LOGO=['M0,381V211A134,134 0 0 1 134,77H192V202H150Q134,202 134,218V381Z','M202,381V0H340V77H377A140,140 0 0 1 517,217V381H384V222A19.5,19.5 0 0 0 345,222V381Z','M530,381V211A134,134 0 0 1 664,77H722V202H678Q662,202 662,218V381Z','M1052.9,222.5A161,161 0 1 0 1052.9,235.5H918.2A27,27 0 1 1 918.2,222.5Z'];
const logo=S=>{const {C,R,a,it}=S;
 if(!it.mask||it.mask.C!==C||it.mask.R!==R){const Q=5;const oc=document.createElement('canvas');oc.width=C*Q;oc.height=R*Q;const g=oc.getContext('2d');
  const wc=C*.86,sc=wc*Q/1054,hc=381*sc*a/Q;g.setTransform(sc,0,0,sc*a,(C-wc)/2*Q,(R-hc)/2*Q);g.fillStyle='#fff';for(const d of LOGO)g.fill(new Path2D(d));
  g.setTransform(1,0,0,1,0,0);const px=g.getImageData(0,0,oc.width,oc.height).data;const m=new Float32Array(C*R);
  for(let j=0;j<R;j++)for(let i=0;i<C;i++){let s=0;for(let y=0;y<Q;y++)for(let x=0;x<Q;x++)s+=px[((j*Q+y)*oc.width+i*Q+x)*4+3];m[j*C+i]=s/(Q*Q*255)}it.mask={C,R,m}}
 const m=it.mask.m,M=(i,j)=>i<0||j<0||i>=C||j>=R?0:m[j*C+i];
 for(let j=0;j<R;j++)for(let i=0;i<C;i++){const k=j*C+i,v=m[k];
  if(v>.08){const gx=M(i+1,j)-M(i-1,j),gy=M(i,j+1)-M(i,j-1);const emb=-(gx*.7+gy*.9);const sweep=Math.pow((Math.sin(i*a*.18-j*.25-S.t*1.6)+1)/2,6);
   S.b[k]=Math.min(1.05,.35+.45*v+emb*.5+sweep*.5);S.tn[k]=.6+sweep*.4+emb*.3}
  else{const f=Math.sin(i*a*.28+S.t*.22)*1.1+Math.cos(j*.36-S.t*.17)+.6*Math.sin((i*a-j)*.17+S.t*.1);const q=(f*2.4)%1;const dd=Math.min(Math.abs(q),1-Math.abs(q));
   if(dd<.07){S.b[k]=.12+.08*(1-dd/.07);S.tn[k]=.2}}}};

// footer: an elevation profile drifting by
const ridge=S=>{const {C,R,a,t}=S;const H=x=>R*.5+R*.42*(Math.sin(x*.11+t*.22)*.55+Math.sin(x*.031-t*.08)*.8+Math.sin(x*.27+t*.35)*.22+Math.sin(x*.6-t*.5)*.06);
 for(let i=0;i<C;i++){const x=i*a;const h=H(x),dh=(H(x+a)-H(x-a))/2;const top=Math.round(R-1-h);const ch=dh>.28?'/':dh<-.28?'\\':(H(x+a)<h&&H(x-a)<h?'^':'_');
  for(let j=Math.max(0,top);j<R;j++){const d=j-top,k=j*C+i;if(d===0){S.b[k]=.62;S.c[k]=ch;S.tn[k]=.7}else if((i*7+j*3)%(d<2?2:4)===0){S.b[k]=Math.max(.08,.3-d*.04);S.c[k]=d<2?':':'.';S.tn[k]=.2}}}};

// hero badge: a question mark bent from one tube, turning slowly
const QPATH=(()=>{const o=[],cx=0,cy=-.36,r=.4;for(let a=Math.PI+.25;a<=2*Math.PI+.75;a+=.05)o.push([cx+r*Math.cos(a),cy+r*Math.sin(a),0]);
 const e=o[o.length-1];for(let k=1;k<=14;k++){const f=k/14,g=1-f;o.push([e[0]*g*g+.02*2*f*g+0*f*f,e[1]*g*g+(-.02)*2*f*g+.16*f*f,0])}
 for(let k=1;k<=6;k++)o.push([0,.16+k*.028,0]);return o})();
const qmark=S=>{dust(S,26,7,.03);
 const D=4,F=S.R*.54*D/1.1;const P=cam(S,D,F);
 const yaw=Math.sin(S.t*.55)*1.05+S.t*.12+S.yaw,pitch=-.12+Math.sin(S.t*.4)*.12+S.pitch;const xf=p=>rotX(rotY([p[0],p[1]-.03,p[2]],yaw),pitch);
 tube(S,P,QPATH.map(xf),.1,.85,16,1.1,.3);ball(S,P,xf([0,.6,0]),.12,1,1.25);
 // a thin orbit around it, with one bright mark travelling the loop
 const orb=a=>rotX([Math.cos(a)*.95,0,Math.sin(a)*.95],1.2);const m=Math.round(S.C*2.4);
 for(let k=0;k<m;k++){const p=xf(orb(k/m*Math.PI*2)),q=P(p);if(k%2)plot(S,q[0],q[1],p[2],.32,.3,'.')}
 const e0=S.t*1.4;for(let k=14;k>=0;k--){const p=xf(orb(e0-k*.05)),q=P(p);plot(S,q[0],q[1],p[2]-.02,1-k/15,1,k?(k<5?'+':'-'):'@')}};

// meeting place: a stylised building model, the meeting floor lit, a beacon over the room
const bldg=S=>{dust(S,40,11,.02);
 const cv=S.it.cv,FL=Math.max(2,+cv.dataset.floors||4),HI=Math.min(FL,Math.max(1,+cv.dataset.floor||2)),ROOM=cv.dataset.room||'';
 const W2=1.15,D2=.7,FH=.52,H=FL*FH,TOP=H+.75;
 const yaw=-.68+Math.sin(S.t*.25)*.3+S.yaw,pitch=.26+S.pitch;
 const ext=Math.hypot(W2,D2);const K=Math.min(S.C*.86*S.a/(ext*2.3),S.R*.8/(TOP*Math.cos(pitch)+ext*2*Math.abs(Math.sin(pitch))+.4));
 const midY=-TOP/2+.1;
 const xf=p=>rotX(rotY([p[0],p[1]-midY,p[2]],yaw),pitch);
 const P=p=>[S.C/2+p[0]*K/S.a,S.R/2+p[1]*K,K,p[2]];
 const step=.5/K;
 const put=(p,v,tone,ch,bias=0)=>{const q=P(p);const i=Math.round(q[0]),j=Math.round(q[1]);if(i<0||j<0||i>=S.C||j>=S.R)return;const k=j*S.C+i;const z=p[2]+bias;if(z>=S.zb[k])return;S.zb[k]=z;S.b[k]=v;S.tn[k]=tone;S.c[k]=ch};
 // site grid
 for(let x=-2.6;x<=2.6;x+=.26)for(let z=-1.9;z<=1.9;z+=.26){if(Math.abs(x)<W2+.1&&Math.abs(z)<D2+.1)continue;put(xf([x,0,z]),.16,0,'.',.6)}
 const wall=(n,pt,uR)=>{const N=rotX(rotY(n,yaw),pitch);if(N[2]>=-.02)return;const lit=Math.max(0,Math.min(1,.2-N[0]*.8-N[2]*.3));
  for(let u=uR[0]+step/2;u<uR[1];u+=step)for(let v=step/2;v<H;v+=step){const fl=Math.min(FL-1,Math.floor(v/FH)),fv=(v-fl*FH)/FH,on=fl===HI-1;
   const col=((u-uR[0])/.3)%1;const win=fv>.26&&fv<.78&&col>.16&&col<.84;
   const p=xf(pt(u,-v));
   if(win&&on)put(p,.9+.1*Math.sin(S.t*2.2+u*2.5),1,'#');
   else if(win)put(p,.13,.15,'.');
   else put(p,(on?.5:.24)+.3*lit,on?.85:.5,lit>.45?'=':':')}};
 wall([0,0,-1],(u,v)=>[u,v,-D2],[-W2,W2]);wall([0,0,1],(u,v)=>[-u,v,D2],[-W2,W2]);
 wall([-1,0,0],(u,v)=>[-W2,v,-u],[-D2,D2]);wall([1,0,0],(u,v)=>[W2,v,u],[-D2,D2]);
 {const N=rotX(rotY([0,-1,0],yaw),pitch);if(N[2]<0)for(let x=-W2+step/2;x<W2;x+=step)for(let z=-D2+step/2;z<D2;z+=step)put(xf([x,-H,z]),.26,.35,' ')}
 // outlines: pick a line character from each edge's direction on screen
 const edge=(A,B,v,tone)=>{const a=P(xf(A)),b=P(xf(B));const dx=(b[0]-a[0])*S.a,dy=b[1]-a[1];const ang=Math.atan2(dy,dx);const t=((ang%Math.PI)+Math.PI)%Math.PI;
  const ch=t<.39||t>2.75?'-':t<1.18?'\\':t<1.96?'|':'/';const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*1.6)+1;
  for(let k=0;k<=n;k++){const f=k/n;put(xf([A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,A[2]+(B[2]-A[2])*f]),v,tone,ch,-.05)}};
 const ring=(y,v,tone)=>{const c=[[-W2,y,-D2],[W2,y,-D2],[W2,y,D2],[-W2,y,D2]];for(let e=0;e<4;e++)edge(c[e],c[(e+1)%4],v,tone)};
 ring(0,.7,.55);ring(-H,.8,.6);ring(-(HI-1)*FH,1,1);ring(-HI*FH,1,1);
 for(const [x,z] of [[-W2,-D2],[W2,-D2],[W2,D2],[-W2,D2]])edge([x,0,z],[x,-H,z],.7,.55);
 // beacon from the room up through the roof, with the room number on top
 const rx=.5,rz=-D2,ry=-(HI-.5)*FH,top=-TOP;
 const n=Math.ceil((ry-top)*K*1.2);for(let k=0;k<=n;k++){const f=k/n,y=ry+(top-ry)*f;const ph=((f*3-S.t*1.3)%1+1)%1;put(xf([rx,y,rz-.06]),.35+.65*Math.sin(ph*Math.PI),1,'|',-.5)}
 ball(S,P,xf([rx,ry,rz-.08]),.09,1,1.6);
 if(ROOM){const q=P(xf([rx,top,rz]));const lab=`[ ROOM ${ROOM} ]`,i0=Math.round(q[0]-lab.length/2),j0=Math.round(q[1])-1;for(let c=0;c<lab.length;c++)plot(S,i0+c,j0,-99,1.1,1,lab[c]===' '?'\u00a0':lab[c])}};

// Research and Innovation Centre, floors 1 and 2 pulled apart, traced from the U of R floor plans
// (plan units: floor 2 sheet pixels, north to the right; floor 1 rotated to match)
const RIC={
 f1:[[[650,270],[850,270],[850,400],[650,400]],[[670,270],[860,270],[850,0],[720,-10]],[[800,330],[970,330],[970,520],[800,520]],[[590,290],[650,290],[650,355],[590,355]]],
 f2:[[[655,270],[850,270],[830,40],[700,40]],[[610,270],[850,270],[850,345],[610,345]],[[680,345],[830,345],[830,450],[680,450]]],
 void:[[714,290],[786,290],[786,330],[714,330]],
 r209:[[708,355],[788,355],[788,415],[708,415]],r208:[[788,345],[830,345],[830,425],[788,425]],
 theatre:[870,410,62],lift:[730,348],
 path1:[[596,322],[660,330],[712,338],[730,348]],path2:[[730,348],[744,362],[748,388]]
};
const ric=S=>{dust(S,30,13,.02);
 const yaw=.42+Math.sin(S.t*.2)*.22+S.yaw,pitch=.56+S.pitch;const GAP=2.1;
 const W=(px,py,f)=>[(py-300)/100,f===2?-GAP:0,-(px-735)/100];
 const xf=p=>rotX(rotY([p[0]+.45,p[1]+GAP/2,p[2]+.45],yaw),pitch);
 const K=1.02*Math.min(S.C*.94*S.a/6,S.R*.9/(4.4*Math.abs(Math.sin(pitch))+GAP*Math.cos(pitch)+.5));
 const P=p=>[S.C/2+p[0]*K/S.a,S.R*.41+p[1]*K,K,p[2]];
 const put=(p,v,tone,ch,bias=0)=>{const q=P(p),i=Math.round(q[0]),j=Math.round(q[1]);if(i<0||j<0||i>=S.C||j>=S.R)return;const k=j*S.C+i,z=p[2]+bias;if(z>=S.zb[k])return;S.zb[k]=z;S.b[k]=v;S.tn[k]=tone;S.c[k]=ch};
 const line=(A,B,v,tone,bias=-.02)=>{const a=P(xf(A)),b=P(xf(B));const dx=(b[0]-a[0])*S.a,dy=b[1]-a[1];const t=((Math.atan2(dy,dx)%Math.PI)+Math.PI)%Math.PI;const ch=t<.39||t>2.75?'-':t<1.18?'\\':t<1.96?'|':'/';
  const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*1.5)+1;for(let k=0;k<=n;k++){const f=k/n;put(xf([A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,A[2]+(B[2]-A[2])*f]),v,tone,ch,bias)}};
 const poly=(pts,f,v,tone)=>{for(let k=0;k<pts.length;k++){const a=pts[k],b=pts[(k+1)%pts.length];line(W(a[0],a[1],f),W(b[0],b[1],f),v,tone)}};
 const inside=(pts,x,y)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const [xi,yi]=pts[i],[xj,yj]=pts[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
 const fill=(list,f,v,tone,ch,skip)=>{const st=Math.max(3,95/K);for(let x=580;x<=980;x+=st)for(let y=-20;y<=530;y+=st){if(!list.some(pl=>inside(pl,x,y)))continue;if(skip&&skip.some(pl=>inside(pl,x,y)))continue;put(xf(W(x,y,f)),v,tone,ch,.4)}};
 // floor 1: plate, atrium, lecture theatre
 fill(RIC.f1,1,.16,.2,'.');for(const pl of RIC.f1)poly(pl,1,.5,.45);
 {const [cx,cy,r]=RIC.theatre;for(let a=0;a<6.3;a+=.12){const b=a+.12;line(W(cx+r*Math.cos(a),cy+r*Math.sin(a)*.8,1),W(cx+r*Math.cos(b),cy+r*Math.sin(b)*.8,1),.45,.4)}}
 // floor 2: plate with the atrium open below, rooms 208 and 209
 fill(RIC.f2,2,.2,.3,'.',[RIC.void,RIC.r209]);for(const pl of RIC.f2)poly(pl,2,.7,.6);poly(RIC.void,2,.4,.35);poly(RIC.r208,2,.45,.4);
 fill([RIC.r209],2,.75+.2*Math.sin(S.t*2.4),1,'#');poly(RIC.r209,2,1,1);
 // elevator shaft joining the floors
 {const [lx,ly]=RIC.lift;for(const d of [[-5,-4],[5,-4],[5,4],[-5,4]])line(W(lx+d[0],ly+d[1],1),W(lx+d[0],ly+d[1],2),.5,.7,-.1)}
 // the walk: in from the south, across the atrium, up the elevator, into 209
 const route=[...RIC.path1.map(p=>W(p[0],p[1],1)),...RIC.path2.map(p=>W(p[0],p[1],2))];
 const segs=[];let L=0;for(let k=1;k<route.length;k++){const a=route[k-1],b=route[k],d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);segs.push([a,b,L,d]);L+=d}
 const at=u=>{for(const [a,b,s0,d] of segs)if(u<=s0+d){const f=(u-s0)/d;return[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]}return route[route.length-1]};
 for(let u=0;u<L;u+=.035)put(xf(at(u)),.32,.8,'.',-.3);
 const head=((S.t*.55)%(L+.8));const hu=Math.min(L,head);
 for(let q=0;q<14;q++){const u=hu-q*.05;if(u<0)break;put(xf(at(u)),1-q/15,1,q?(q<5?'+':'-'):'@',-.35)}
 // labels
 const tag=(p,txt,dx=0)=>{const q=P(xf(p));const i0=Math.round(q[0]-txt.length/2+dx),j0=Math.round(q[1]);for(let c=0;c<txt.length;c++)plot(S,i0+c,j0,-99,txt[c]===' '?.0:1,1,txt[c]===' '?'\u00a0':txt[c])};
 tag(W(748,385,2),'209');tag(W(705,150,2),'FLOOR 2');tag(W(760,140,1),'FLOOR 1');
 tag(W(596,322,1),'IN',-2);{const [lx,ly]=RIC.lift;tag(W(lx,ly,1),'ELEVATORS',0)}};

const FX={health:helix,phys:atom,comp:chip,soc:globe,logo,ridge,qmark,bldg,ric};
window.ASCIIFX={mount(root=document){for(const cv of root.querySelectorAll('canvas[data-ascii]')){if(cv.__it)continue;const fn=FX[cv.dataset.ascii];if(!fn)continue;
 add(cv,fn,{fs:+cv.dataset.fs||8,hover:cv.dataset.hover,group:cv.dataset.group})}}};
})();
