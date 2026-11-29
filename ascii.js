// ASCII figures: detailed character-rendered 3D scenes drawn on canvas.
// Each figure only runs while on screen, can be tilted with a pointer or finger,
// and holds still when the visitor prefers reduced motion.
(()=>{
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const RAMP=" .`'-:;=+*ox#%&@$";
const NR=RAMP.length-1;
const items=[];let raf=0,last=0,running=false;
const io=new IntersectionObserver(es=>{for(const e of es){const it=e.target.__it;if(it)it.vis=e.isIntersecting}tick()},{rootMargin:'80px'});

// ---------- engine ----------
function size(it){const r=it.cv.getBoundingClientRect();const dpr=Math.min(devicePixelRatio||1,2);it.dpr=dpr;it.w=r.width;it.h=r.height;
 it.cv.width=Math.max(1,Math.round(r.width*dpr));it.cv.height=Math.max(1,Math.round(r.height*dpr));it.ctx.setTransform(dpr,0,0,dpr,0,0);
 it.fs=it.w<420?Math.max(6.5,it.base-1):it.base;it.font=`600 ${it.fs}px ui-monospace,SFMono-Regular,Menlo,Consolas,"Liberation Mono",monospace`;
 it.ctx.font=it.font;it.cw=it.ctx.measureText('M').width||it.fs*.6;it.ch=Math.round(it.fs*1.16*10)/10;
 it.cols=Math.max(0,Math.floor(it.w/it.cw));it.rows=Math.max(0,Math.floor(it.h/it.ch));const n=it.cols*it.rows;
 it.buf=new Float32Array(n);it.tn=new Float32Array(n);it.zb=new Float32Array(n);it.chr=new Array(n);it.glyphs=new Map();it.ready=it.cols>8&&it.rows>4}

// glyph atlas: every character in every tone is drawn once, then stamped
function glyph(it,ch,lvl,tb){const k=ch+lvl+'_'+tb;let g=it.glyphs.get(k);if(g)return g;
 g=document.createElement('canvas');g.width=Math.ceil(it.cw*it.dpr)+1;g.height=Math.ceil(it.ch*it.dpr)+1;const x=g.getContext('2d');x.scale(it.dpr,it.dpr);x.font=it.font;x.textBaseline='top';
 const v=lvl/15,t=tb/4;const lo=[86,128,196],hi=[255,255,255],mid=[159,198,255];
 const col=t<.5?lo.map((c,i)=>c+(mid[i]-c)*t*2):mid.map((c,i)=>c+(hi[i]-c)*(t-.5)*2);
 x.fillStyle=`rgba(${col.map(Math.round).join(',')},${(.16+v*.84).toFixed(3)})`;x.fillText(ch,0,(it.ch-it.fs)/2);it.glyphs.set(k,g);return g}

function draw(it){if(!it.ready)return;const {ctx,cols,rows,buf,tn,zb,chr}=it;buf.fill(0);tn.fill(.5);zb.fill(1e9);chr.fill(undefined);
 it.ax+=(it.tx-it.ax)*.12;it.ay+=(it.ty-it.ay)*.12;it.lx+=(it.lt[0]-it.lx)*.15;it.ly+=(it.lt[1]-it.ly)*.15;
 if(!it.drag){it.spin+=it.vel;it.vel*=.94}
 setLight(it.lx,it.ly);
 it.fn({t:it.t,C:cols,R:rows,b:buf,tn,zb,c:chr,a:it.cw/it.ch,it,ax:it.ax*.35+it.spin,ay:it.ay*.5});
 // ripples from taps: a ring of bright characters spreading out
 const now=performance.now();it.rip=it.rip.filter(r=>now-r.t<1300);const asp=it.cw/it.ch;
 for(const r of it.rip){const age=(now-r.t)/1000,rad=age*Math.max(cols*asp,rows)*.5,fade=1-age/1.3;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const d=Math.hypot((i-r.x)*asp,j-r.y);const w=Math.abs(d-rad);if(w<1.6){const k=j*cols+i;buf[k]=Math.max(buf[k],.35+.7*fade*(1-w/1.6));tn[k]=1;chr[k]=w<.6?'#':w<1.1?'+':'.'}}}
 setLight(-.55,-.65);
 ctx.clearRect(0,0,it.w,it.h);const ox=(it.w-cols*it.cw)/2,oy=(it.h-rows*it.ch)/2;
 for(let k=0;k<buf.length;k++){const v=buf[k];if(v<.012)continue;const vv=Math.min(1,v);
  const ch=chr[k]||RAMP[Math.max(1,Math.min(NR,Math.round(vv*NR)))];if(ch===' ')continue;
  ctx.drawImage(glyph(it,ch,Math.round(vv*15),Math.round(Math.min(1,Math.max(0,tn[k]))*4)),ox+(k%cols)*it.cw,oy+Math.floor(k/cols)*it.ch,it.cw+1/it.dpr,it.ch+1/it.dpr)}}

function loop(now){if(!running)return;const dt=Math.min(.05,(now-last)/1000);
 if(now-last>=(innerWidth<760?40:32)){last=now;for(const it of items)if(it.vis&&it.ready){it.speed+=(it.target-it.speed)*.08;it.t+=dt*it.speed;draw(it)}}
 raf=requestAnimationFrame(loop)}
function tick(){const any=!RM&&items.some(i=>i.vis);if(any&&!running){running=true;last=performance.now();raf=requestAnimationFrame(loop)}else if(!any&&running){running=false;cancelAnimationFrame(raf)}}

function add(cv,fn,opt={}){const it={cv,fn,ctx:cv.getContext('2d'),base:opt.fs||8,speed:1,target:1,vis:false,t:opt.t0??(2+Math.random()*4),ax:0,ay:0,tx:0,ty:0,spin:0,vel:0,drag:false,lx:-.55,ly:-.65,lt:[-.55,-.65],rip:[]};
 cv.__it=it;size(it);items.push(it);draw(it);
 new ResizeObserver(()=>{size(it);draw(it)}).observe(cv);io.observe(cv);
 const host=(opt.hover&&cv.closest(opt.hover))||cv;
 host.addEventListener('pointerenter',()=>it.target=2.2);
 host.addEventListener('pointerleave',()=>{it.target=1;it.tx=0;it.ty=0;it.lt=[-.55,-.65]});
 let sx=0,lastX=0,moved=0;
 const cell=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left-(it.w-it.cols*it.cw)/2)/it.cw,(e.clientY-r.top-(it.h-it.rows*it.ch)/2)/it.ch]};
 cv.addEventListener('pointermove',e=>{const r=cv.getBoundingClientRect();const nx=((e.clientX-r.left)/r.width-.5)*2,ny=((e.clientY-r.top)/r.height-.5)*2;it.tx=nx;it.ty=ny;
  // the light sits where the pointer is
  it.lt=[nx*1.4,ny*1.4];
  if(it.drag){const dx=e.clientX-lastX;lastX=e.clientX;moved+=Math.abs(dx);it.spin+=dx*.012;it.vel=dx*.012}if(RM)draw(it)},{passive:true});
 cv.addEventListener('pointerdown',e=>{it.drag=true;sx=lastX=e.clientX;moved=0;try{cv.setPointerCapture(e.pointerId)}catch(_){}});
 const up=e=>{if(!it.drag)return;it.drag=false;if(moved<6){const [x,y]=cell(e);it.rip.push({x,y,t:performance.now()});it.speed=3.2}if(RM)draw(it)};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{it.drag=false});
 return it}

// ---------- 3D helpers ----------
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
const tube=(S,P,pts,r,tone,around,ks=1)=>{for(let k=0;k<pts.length;k++){const a=pts[Math.max(0,k-1)],b=pts[Math.min(pts.length-1,k+1)],c=pts[k];
 const T=N3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);let U=Math.abs(T[1])<.9?[0,1,0]:[1,0,0];
 let Nn=N3(T[1]*U[2]-T[2]*U[1],T[2]*U[0]-T[0]*U[2],T[0]*U[1]-T[1]*U[0]);const B=[T[1]*Nn[2]-T[2]*Nn[1],T[2]*Nn[0]-T[0]*Nn[2],T[0]*Nn[1]-T[1]*Nn[0]];
 for(let v=0;v<around;v++){const an=v/around*Math.PI*2,cv=Math.cos(an),sv=Math.sin(an);const n=[Nn[0]*cv+B[0]*sv,Nn[1]*cv+B[1]*sv,Nn[2]*cv+B[2]*sv];
  surf(S,P,[c[0]+n[0]*r,c[1]+n[1]*r,c[2]+n[2]*r],n,tone,.05,.72,ks)}}};
const seg=(A,B,n)=>{const o=[];for(let k=0;k<=n;k++){const f=k/n;o.push([A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f,A[2]+(B[2]-A[2])*f])}return o};

// ---------- health: DNA double helix as smooth tubes with base-pair rungs ----------
const BASES=[];for(let k=0;k<64;k++)BASES.push((Math.sin(k*12.9898)*43758.5453%1+1)%1);
const helix=S=>{dust(S,70,1);
 const Len=7.6,Rh=1,turns=1.7,D=7.5,off=Math.PI*.8;const F=Math.min(S.C*.92*S.a*D/Len,S.R*.4*D/(Rh+.25));const P=cam(S,D,F);
 const tilt=.18+S.ay*.35,yaw=-.2+S.ax*.5,spin=S.t*.7;const xf=p=>rotY(rotX(p,tilt),yaw);
 const n=Math.max(160,Math.round(S.C*2.6));const s1=[],s2=[];
 for(let k=0;k<=n;k++){const u=k/n,x=(u-.5)*Len,ang=u*turns*Math.PI*2+spin;s1.push(xf([x,Rh*Math.cos(ang)+.3,Rh*Math.sin(ang)]));s2.push(xf([x,Rh*Math.cos(ang+off)+.3,Rh*Math.sin(ang+off)]))}
 tube(S,P,s1,.17,1,16);tube(S,P,s2,.17,.85,16);
 const rungs=20;for(let k=1;k<rungs;k++){const u=k/rungs,x=(u-.5)*Len,ang=u*turns*Math.PI*2+spin;
  const A=[x,Rh*Math.cos(ang)+.3,Rh*Math.sin(ang)],B=[x,Rh*Math.cos(ang+off)+.3,Rh*Math.sin(ang+off)],M=[(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2];
  const pr=BASES[k]>.5;tube(S,P,seg(xf(A),xf(M),16),.075,pr?.35:.6,8,.7);tube(S,P,seg(xf(M),xf(B),16),.075,pr?.6:.35,8,.7)}};

// ---------- physical sciences: atom with a packed nucleus and orbiting electrons ----------
const NUC=[];{const n=19;for(let k=0;k<n;k++){const y=1-2*(k+.5)/n,r=Math.sqrt(1-y*y),th=k*2.39996;const rad=k%6===0?.12:.42+.08*(k%3);NUC.push([Math.cos(th)*r*rad,y*rad,Math.sin(th)*r*rad,k%2])}}
const atom=S=>{dust(S,80,2);
 const D=7.5,Ro=2.1;const F=Math.min(S.C*.9*S.a*D/(Ro*2.3),S.R*.42*D/Ro);const P=cam(S,D,F);
 const yaw=S.t*.18+S.ax*.6,pitch=.35+S.ay*.4;const xf=p=>rotX(rotY(p,yaw),pitch);
 const nr=S.t*.4;for(const [x,y,z,pr] of NUC){const p=rotY(rotX([x,y,z],nr),nr*.7);ball(S,P,xf(p),.3,pr?1:.4,pr?1:.9)}
 // soft glow around the nucleus
 const c0=P(xf([0,0,0]));for(let j=0;j<S.R;j++)for(let i=0;i<S.C;i++){const d=Math.hypot((i-c0[0])*S.a,j-c0[1])/(F/D);if(d<1.5)glow(S,i,j,.22*(1-d/1.5),.6)}
 for(let o=0;o<3;o++){const ti=o*Math.PI/3,inc=1.15;
  const orb=th=>rotY(rotX([Ro*Math.cos(th),0,Ro*Math.sin(th)],inc),ti);
  const pts=[];const m=Math.max(220,Math.round(S.C*3));for(let s=0;s<=m;s++)pts.push(xf(orb(s/m*Math.PI*2)));tube(S,P,pts,.035,.5,6,.8);
  const e0=S.t*(1.6+o*.25)+o*2.2;
  for(let q=30;q>=1;q--){const p=xf(orb(e0-q*.03));const pp=P(p);plot(S,pp[0],pp[1],p[2]-.05,.85*(1-q/31),.95,q<8?'*':q<18?'+':'-')}
  ball(S,P,xf(orb(e0)),.17,1,1.2)}};

// ---------- computing: two interlocked metal rings over falling binary ----------
const GEO={};
const ringGeo=(nT,nP)=>{const key=nT+'x'+nP;if(GEO[key])return GEO[key];const Rm=1.25,rm=.36;const n=nT*nP*2;const P=new Float32Array(n*3),Nn=new Float32Array(n*3),T=new Uint8Array(n);let k=0;
 for(let ring=0;ring<2;ring++)for(let a=0;a<nT;a++){const th=a/nT*Math.PI*2,ct=Math.cos(th),st=Math.sin(th);for(let b=0;b<nP;b++){const ph=b/nP*Math.PI*2,cp=Math.cos(ph),sp=Math.sin(ph);
  let px=(Rm+rm*ct)*cp,py=(Rm+rm*ct)*sp,pz=rm*st,nx=ct*cp,ny=ct*sp,nz=st;if(ring){[py,pz]=[pz,py];[ny,nz]=[nz,ny];px+=.95}else px-=.95;
  P[k*3]=px;P[k*3+1]=py;P[k*3+2]=pz;Nn[k*3]=nx;Nn[k*3+1]=ny;Nn[k*3+2]=nz;T[k]=ring;k++}}
 return GEO[key]={P,N:Nn,T,n}};
const rings=S=>{
 for(let i=0;i<S.C;i+=2){const h=Math.sin(i*78.233)*43758.5453,f=h-Math.floor(h);const sp=2+f*5,len=4+Math.floor(f*10);const head=((S.t*sp+f*40)%(S.R+len*2))-len;
  for(let q=0;q<len;q++){const j=Math.floor(head-q);if(j<0||j>=S.R)continue;const bit=((i*7+j*13+Math.floor(S.t*6+f*9))%5)<2?'1':'0';const k=j*S.C+i;S.b[k]=q===0?.38:.22*(1-q/len)+.05;S.tn[k]=0;S.c[k]=bit}}
 const D=8;const F=Math.min(S.C*.92*S.a*D/((1.61)*2+1.9),S.R*.9*D/(1.61*2.1));
 const g=ringGeo(Math.max(48,Math.round(S.R*3)),Math.max(120,Math.round(S.C*1.7)));
 const A=S.t*.55+S.ay*.6,B=S.t*.33+S.ax*.8;const ca=Math.cos(A),sa=Math.sin(A),cb=Math.cos(B),sb=Math.sin(B);
 // combined rotation: X by A then Y by B
 const m00=cb,m01=sb*sa,m02=sb*ca,m10=0,m11=ca,m12=-sa,m20=-sb,m21=cb*sa,m22=cb*ca;
 const {P,N,T,n}=g,C=S.C,R=S.R,a=S.a,b=S.b,zb=S.zb,tn=S.tn,c=S.c,hx=C/2,hy=R/2;const L0=LIGHT[0],L1=LIGHT[1],L2=LIGHT[2],H0=HALF[0],H1=HALF[1],H2=HALF[2];
 for(let k=0;k<n;k++){const x=P[k*3],y=P[k*3+1],z=P[k*3+2];
  const rz=m20*x+m21*y+m22*z;const s=F/(rz+D);const i=Math.round(hx+(m00*x+m01*y+m02*z)*s/a),j=Math.round(hy+(m10*x+m11*y+m12*z)*s);
  if(i<0||j<0||i>=C||j>=R)continue;const q=j*C+i;if(rz>=zb[q])continue;
  const nx=N[k*3],ny=N[k*3+1],nz=N[k*3+2];const Nx=m00*nx+m01*ny+m02*nz,Ny=m10*nx+m11*ny+m12*nz,Nz=m20*nx+m21*ny+m22*nz;
  const d=Math.max(0,Nx*L0+Ny*L1+Nz*L2),h=Math.max(0,Nx*H0+Ny*H1+Nz*H2);const hh=h*h,h4=hh*hh,h8=h4*h4,h16=h8*h8,h32=h16*h16;
  zb[q]=rz;b[q]=Math.min(1.1,.05+.7*d+1.1*h32*h8+Math.pow(1-Math.abs(Nz),3)*.25);tn[q]=T[k]?.7:1;c[q]=undefined}};

// ---------- social sciences: a lit globe with connections between people ----------
const hash=(x,y,z)=>{const h=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return h-Math.floor(h)};
const vnoise=(x,y,z)=>{const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi;const u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);
 const L=(a,b,t)=>a+(b-a)*t;const c=(i,j,k)=>hash(xi+i,yi+j,zi+k);
 return L(L(L(c(0,0,0),c(1,0,0),u),L(c(0,1,0),c(1,1,0),u),v),L(L(c(0,0,1),c(1,0,1),u),L(c(0,1,1),c(1,1,1),u),v),w)};
const fbm=(x,y,z)=>vnoise(x,y,z)*.55+vnoise(x*2.1,y*2.1,z*2.1)*.28+vnoise(x*4.3,y*4.3,z*4.3)*.17;
const CITY=[[.9,.85],[1.3,-.2],[2.4,.35],[3.1,-.55],[3.9,.75],[4.6,.15],[5.3,-.35],[.2,.3],[2.0,-.9],[5.8,.6],[4.2,-.75]];
const LINKS=[[0,2],[2,4],[1,5],[3,6],[0,7],[4,9],[5,10],[8,3],[6,9],[7,1]];
const toV=([lo,la])=>[Math.cos(la)*Math.sin(lo),-Math.sin(la),Math.cos(la)*Math.cos(lo)];
const globe=S=>{dust(S,90,4,.02);
 const r=Math.min(S.R*.38,S.C*S.a*.36);const cx=S.C/2,cy=S.R/2;const spin=S.t*.22+S.ax*.9,tilt=-.38+S.ay*.35;
 const view=p=>rotX(rotY(p,-spin),tilt);
 for(let j=0;j<S.R;j++)for(let i=0;i<S.C;i++){const X=(i-cx)*S.a/r,Y=(j-cy)/r;const d=Math.sqrt(X*X+Y*Y);if(d>1&&d<1.18){const k=j*S.C+i;S.b[k]=Math.max(S.b[k],.32*(1-(d-1)/.18));S.tn[k]=.35;S.c[k]=undefined}}
 for(let j=0;j<S.R;j++)for(let i=0;i<S.C;i++){const X=(i-cx)*S.a/r,Y=(j-cy)/r;const d2=X*X+Y*Y;if(d2>1)continue;
  const Z=-Math.sqrt(1-d2);
  const w=rotY(rotX([X,Y,Z],-tilt),spin);
  const lat=Math.asin(-w[1]);const n=fbm(w[0]*1.8+5,w[1]*1.8,w[2]*1.8);
  const lam=Math.max(0,X*LIGHT[0]+Y*LIGHT[1]+Z*LIGHT[2]);const day=Math.min(1,lam*1.6);
  const k=j*S.C+i;S.zb[k]=Z;
  if(Math.abs(lat)>1.22){S.b[k]=.25+.75*day;S.tn[k]=1;S.c[k]=undefined}
  else if(n>.52){const rel=(n-.52)*4;S.b[k]=.14+.8*day*(.75+rel*.5);S.tn[k]=.7+rel*.4;S.c[k]=undefined}
  else{const h=Math.max(0,X*HALF[0]+Y*HALF[1]+Z*HALF[2]);const spec=Math.pow(h,40)*1.2;const wave=(Math.sin(w[0]*40+S.t)+Math.sin(w[2]*36-S.t*.8))*.02;
   S.b[k]=.1+.2*day+spec+wave;S.tn[k]=spec>.2?1:.1;S.c[k]=spec>.25?undefined:(((i+j)&1)?'.':'-')}
  const lon=Math.atan2(w[0],w[2]);if(Math.abs(Math.sin(lat*6))<.05||Math.abs(Math.sin(lon*6))<.035){S.b[k]=Math.max(S.b[k],.16+.1*day);S.tn[k]=.3}}
 const P3=p=>{const v=view(p);return[cx+v[0]*r/S.a,cy+v[1]*r,v[2]]};
 LINKS.forEach(([a,b],li)=>{const A=toV(CITY[a]),B=toV(CITY[b]);const om=Math.acos(Math.max(-1,Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])));const so=Math.sin(om)||1;
  const pulse=(S.t*.35+li*.37)%1;
  for(let s=0;s<=90;s++){const f=s/90;const ka=Math.sin((1-f)*om)/so,kb=Math.sin(f*om)/so;const lift=1+.32*Math.sin(Math.PI*f)*om/2;
   const p=[(A[0]*ka+B[0]*kb)*lift,(A[1]*ka+B[1]*kb)*lift,(A[2]*ka+B[2]*kb)*lift];const q=P3(p);
   const hot=Math.abs(f-pulse)<.04;plot(S,q[0],q[1],q[2]-.001,hot?1.1:.48+.14*Math.cos(f*40-S.t*4),hot?1:.75,hot?'@':s%2?'.':'*')}});
 CITY.forEach((c,q)=>{const p=P3(toV(c));if(p[2]<0){const bl=(Math.sin(S.t*3+q*1.9)+1)/2;plot(S,p[0],p[1],p[2]-.01,.85+bl*.3,1,bl>.5?'@':'O')}})};

// ---------- the rhrc wordmark, embossed, over drifting contour lines ----------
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

// ---------- footer: an elevation profile drifting by ----------
const ridge=S=>{const {C,R,a,t}=S;const H=x=>R*.5+R*.42*(Math.sin(x*.11+t*.22)*.55+Math.sin(x*.031-t*.08)*.8+Math.sin(x*.27+t*.35)*.22+Math.sin(x*.6-t*.5)*.06);
 for(let i=0;i<C;i++){const x=i*a;const h=H(x),dh=(H(x+a)-H(x-a))/2;const top=Math.round(R-1-h);const ch=dh>.28?'/':dh<-.28?'\\':(H(x+a)<h&&H(x-a)<h?'^':'_');
  for(let j=Math.max(0,top);j<R;j++){const d=j-top,k=j*C+i;if(d===0){S.b[k]=.62;S.c[k]=ch;S.tn[k]=.7}else if((i*7+j*3)%(d<2?2:4)===0){S.b[k]=Math.max(.08,.3-d*.04);S.c[k]=d<2?':':'.';S.tn[k]=.2}}}};

const FX={health:helix,phys:atom,comp:rings,soc:globe,logo,ridge};
window.ASCIIFX={mount(root=document){for(const cv of root.querySelectorAll('canvas[data-ascii]')){if(cv.__it)continue;const fn=FX[cv.dataset.ascii];if(!fn)continue;
 add(cv,fn,{fs:+cv.dataset.fs||8,hover:cv.dataset.hover})}}};
})();
