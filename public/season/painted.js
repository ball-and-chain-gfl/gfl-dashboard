/* ═══ GFL SEASONS: THE PAINTED PLAYERS ═══ (12-06, approved by the user in the run lab)
   Every man on the field is a painted frame, never a jointed figure: eight facings, the carry, the two-man scenes, and the
   looser falls, dives, catches and get-ups. Made from the lab's frame files, one after another, in this order:
     painted.js, body3.js, run-side.js, run3.js, states-data.js, states3.js, fluid3.js, scenes3.js, painted-wire.js
   It loads after sprites.js (it swaps its own renderSprite, fiOf, handPoint and drawScene in over the old ones) and
   before engine.js, which asks paintedFrame and paintedBall about each man it draws. No network, no storage. */

/* ─── painted.js ─── */
/* ═══ PAINTED PLAYERS ═══
   Every frame is its own drawing. Nothing is posed from joint angles and nothing swings on a fixed pin: each frame says
   where the hips, the knees, the feet, the shoulders, the elbows and the hands are in that one picture, and the body,
   limbs and helmet are drawn round those marks as one continuous figure. Limbs can stretch, shorten and bend along their
   length from frame to frame, the trunk can squash, stretch and twist, and the head can lag behind the body.
   The look is the game's: the same 72 x 72 sprite, the same proportions, three tones per part lit from the upper left,
   far limbs a tone darker, a dark line round the near arm and leg and round the outside. A frame is drawn once as parts
   and tones, then coloured for any team's kit and any skin tone. Units are sprite pixels, origin on the ground under him,
   x forward (he faces right), y down. */
(function(G){
'use strict';
const SW=72, SH=72, GX=36, GY=54, SS=4, DROP=.9;   /* DROP sets his soles on the same row as the game's own sprites */
const LXd=-.6, LYd=-.8;                       /* light from the upper left */
/* parts: each pixel is part*4 + tone */
const J=1, PA=2, HE=3, SK=4, SO=5, BA=6, GB=7, SH_=8, GL=9, MA=10, ST=11, AC=12, PS=13, HO=14, OU=15, BL=16, LC=17;
const code=(m,t)=>m*4+t;
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

/* ── shapes: each answers, for a point, the part and tone it paints there, or -1 ── */
/* a tube along a polyline, with a half-width at each point; mat is a part or fn(s) of the distance along it (0..1) */
function tube(pts,hw,mat,o){ o=o||{}; const segs=[]; let tot=0, x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(let i=0;i<pts.length;i++){ const w=hw[i]; x0=Math.min(x0,pts[i][0]-w); x1=Math.max(x1,pts[i][0]+w); y0=Math.min(y0,pts[i][1]-w); y1=Math.max(y1,pts[i][1]+w); }
  for(let i=0;i<pts.length-1;i++){ const a=pts[i], b=pts[i+1], dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy)||1e-6;
    let nx=-dy/L, ny=dx/L; if(nx*LXd+ny*LYd<0){ nx=-nx; ny=-ny; }
    segs.push({a,dx,dy,L,s0:tot,w0:hw[i],w1:hw[i+1],nx,ny}); tot+=L; }
  const n=segs.length, one=typeof mat!=='function';   /* (12-23) no square root for a point that isn't in it, nothing made and thrown away per point: same answer, less work */
  return {x0,y0,x1,y1,hit(px,py){ let G=null, be=0, bt=0, bw=0, bx=0, by=0;
    for(let i=0;i<n;i++){ const g=segs[i]; let t=((px-g.a[0])*g.dx+(py-g.a[1])*g.dy)/(g.L*g.L); t=t<0?0:t>1?1:t;
      const ex=px-(g.a[0]+g.dx*t), ey=py-(g.a[1]+g.dy*t), w=g.w0+(g.w1-g.w0)*t, dd=ex*ex+ey*ey; if(dd>w*w) continue; const e=Math.sqrt(dd)-w;
      if(!G||e<be){ G=g; be=e; bt=t; bw=w; bx=ex; by=ey; } }
    if(!G) return -1;
    const m=one?mat:mat((G.s0+G.L*bt)/(tot||1)); if(m<0) return -1;
    if(o.tone!=null) return code(m,o.tone);
    const u=(bx*G.nx+by*G.ny)/bw;
    let tone=u>.42&&u<.92?2:u>-.25?1:0; if(o.far) tone=Math.max(0,tone-1);
    return code(m,tone); }}; }
/* a filled outline: the base tone, and the lit tone on a smaller copy nudged toward the light (no third tone) */
function poly(pts,mat,o){ o=o||{}; let cx=0,cy=0,x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; pts.forEach(p=>{ cx+=p[0]; cy+=p[1]; x0=Math.min(x0,p[0]); x1=Math.max(x1,p[0]); y0=Math.min(y0,p[1]); y1=Math.max(y1,p[1]); });
  cx/=pts.length; cy/=pts.length; const sx=o.sx||.74, sy=o.sy||.8, inner=pts.map(([x,y])=>[cx+(x-cx)*sx+LXd*1.08,cy+(y-cy)*sy+LYd*1.08]);
  const inside=(P,px,py)=>{ let c=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const [xi,yi]=P[i],[xj,yj]=P[j]; if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi)) c=!c; } return c; };
  return {x0,y0,x1,y1,hit(px,py){ if(!inside(pts,px,py)) return -1; let t=inside(inner,px,py)?1:0; if(o.far) t=0; return code(mat,t); }}; }
/* a disc in three tones (shoulder pad, helmet, glove) */
function disc3(c,r,mat,o){ o=o||{}; const r1=r*(o.k1||.77), r2=r*(o.k2||.31), d1=o.d1||[LXd*.5,LYd*.5], d2=o.d2||[LXd*1.3,LYd*1.3];
  return {x0:c[0]-r,y0:c[1]-r,x1:c[0]+r,y1:c[1]+r,hit(px,py){ const dx=px-c[0], dy=py-c[1]; if(dx*dx+dy*dy>r*r) return -1;
    let t=0; if((dx-d1[0])**2+(dy-d1[1])**2<=r1*r1) t=1; if(o.hl!==0&&(dx-d2[0])**2+(dy-d2[1])**2<=r2*r2) t=2; if(o.far) t=Math.max(0,t-1); return code(mat,o.max!=null?Math.min(o.max,t):t); }}; }
/* only inside a circle (for what's painted on the helmet) */
function clip(s,c,r){ return {x0:s.x0,y0:s.y0,x1:s.x1,y1:s.y1,hit(px,py){ return (px-c[0])**2+(py-c[1])**2<=r*r?s.hit(px,py):-1; }}; }
/* an arc stroke round a centre, from angle a0 to a1 (canvas angles: 0 is forward, a quarter turn is down) */
function arc(c,r,w,a0,a1,mat){ return {x0:c[0]-r-w,y0:c[1]-r-w,x1:c[0]+r+w,y1:c[1]+r+w,hit(px,py){ const dx=px-c[0], dy=py-c[1], d=Math.sqrt(dx*dx+dy*dy); if(Math.abs(d-r)>w/2) return -1;
    let a=Math.atan2(dy,dx); while(a<a0) a+=Math.PI*2; return a<=a1?code(mat,0):-1; }}; }

/* ── the parts of a player ── */
/* a limb's centre line with a width at each end and through the middle; points in between follow it */
const mid3=(a,b,w0,wm,w1)=>[[a,lerp(a,b,.5),b],[w0,wm,w1]];
function leg(S,L,far,line){ const H=L.hip, K=L.knee, A=L.ankle, T=L.toe, sw=L.sw||1, tw=L.tw||1;
  /* thigh: pants with the stripe; shin: the sock with the band at the ankle; the cleat */
  const [tp,tw_]=mid3(H,K,2.52*tw,2.7*tw,1.8*tw), [sp,sw_]=mid3(K,A,1.71*sw,1.98*sw,1.17*sw);
  if(line){ S.push(tube(tp,tw_.map(w=>w+.55),OU,{tone:0})); S.push(tube(sp,sw_.map(w=>w+.5),OU,{tone:0})); }
  S.push(tube(tp,tw_,PA,{far}));
  S.push(tube([H,lerp(H,K,.92)],[.5,.5],far?PA:PS,{tone:0}));
  S.push(tube(sp,sw_,SO,{far}));
  S.push(tube([lerp(K,A,.78),A],[1.19,1.22],far?GB:BA,{tone:0}));
  const toe=T, Am=[A[0],A[1]];
  S.push(tube([Am,lerp(Am,toe,.5),toe],[1.44,1.53,1.26],SH_,{tone:0}));
  S.push(tube([[Am[0],Am[1]-.58],[toe[0],toe[1]-.58]],[.54,.54],SH_,{tone:1})); }
function arm(S,A,far,line){ const Sh=A.sh, E=A.elbow, W=A.hand;
  const [up,uw]=mid3(Sh,E,1.89,2.07,1.44), [fp,fw]=mid3(E,W,1.53,1.71,1.17);
  if(line){ S.push(tube(up,uw.map(w=>w+.6),OU,{tone:0})); S.push(tube(fp,fw.map(w=>w+.45),OU,{tone:0})); S.push(disc3(W,2.05,OU,{hl:0,max:0})); }
  S.push(tube(up,uw,SK,{far})); S.push(tube(fp,fw,SK,{far}));
  const sl=lerp(Sh,E,A.sleeve||.5); S.push(tube([Sh,lerp(Sh,sl,.5),sl],[2.34,2.43,2.16],J,{far}));
  S.push(tube([lerp(Sh,E,(A.sleeve||.5)-.08),sl],[2.23,2.23],far?J:AC,{tone:0}));
  S.push(disc3(W,1.66,GL,{k1:.6,d1:[-.26,-.35],hl:0,max:1,far})); }
function helmet(S,h,far,plain){ const R=2.95;
  S.push(disc3(h,R,HE,{k1:.76,d1:[-.28,-.37],k2:.21,d2:[-.86,-1.09]}));
  if(!plain) S.push(clip(arc(h,2.3,1.0,Math.PI*1.08,Math.PI*1.86,ST),h,R));
  S.push(clip(disc3([h[0]+2.66,h[1]+.94],1.37,SK,{hl:0,max:1,d1:[0,0],k1:1}),h,R));
  S.push(clip({x0:h[0]-1.3,y0:h[1]-.2,x1:h[0]+.3,y1:h[1]+1.4,hit(px,py){ return (px-h[0]+.5)**2+(py-h[1]-.58)**2<=.72*.72?code(HO,0):-1; }},h,R));
  const g=(a,b)=>S.push(tube([[h[0]+a[0],h[1]+a[1]],[h[0]+b[0],h[1]+b[1]]],[.54,.54],MA,{tone:0}));
  g([1.66,.14],[3.82,.43]); g([1.66,1.73],[3.6,1.94]); g([3.82,.36],[3.46,2.3]); }
/* the trunk: an outline drawn for this frame, built round the hips and the lean with this frame's own squash and twist */
function trunk(F){ const H=F.hip, l=F.lean, fw=[Math.cos(l),Math.sin(l)], up=[Math.sin(l),-Math.cos(l)], q=F.sq||1, tw=F.tw||0, ch=F.chest||0, bk=F.back||0;
  const T=(a,b)=>[H[0]+fw[0]*a+up[0]*b*q, H[1]+fw[1]*a+up[1]*b*q];
  return {T, torso:[T(-1.98,-.36),T(2.16,-.36),T(3.6+ch*.5,6.12),T(4.5+ch+tw*.35,9.72),T(2.88+tw*.5,12.6),T(-2.88+tw*.3,12.78),T(-3.96+bk+tw*.2,10.08),T(-2.7+bk*.6,5.04)],
    pants:[T(-2.09,1.44),T(2.09,1.44),T(2.3,-2.52),T(-2.3,-2.52)], neck:[T(.18,11.16),T(.58,13.68)], head:T(.79,15.3), sh:T(.18,10.8)}; }
/* one frame: its marks to a picture of parts and tones (72 x 72), no colours yet */
function draw(F,o){ o=o||{}; const B=trunk(F), S=[], hd=F.head||B.head;
  leg(S,F.legF,1,0); arm(S,F.armF,1,0);
  S.push(poly(B.pants,PA));
  leg(S,F.legN,0,1);
  S.push(poly(B.torso,J));
  const pd=F.armN.sh; S.push(disc3(pd,3.46,J,{d1:[-.3,-.4],d2:[-.78,-1.04]}));
  S.push(tube(F.neck||B.neck,[1.62,1.44],SK,{tone:0}));
  helmet(S,hd,0,o.plain);
  arm(S,F.armN,0,1);
  if(F.smear) F.smear.forEach(s=>S.push(tube(s.pts,s.hw,s.mat==='skin'?SK:s.mat==='sock'?SO:s.mat==='shoe'?SH_:s.mat==='pants'?PA:J,{tone:s.tone!=null?s.tone:1})));
  return raster(S); }
/* four looks per pixel; the pixel takes the part most of them land on, empty unless half of them land.
   (12-23) SIX TIMES FASTER, THE SAME PICTURE TO THE PIXEL: only the pixels inside the figure's own box are looked at, each one
   only against the shapes that reach it, and it stops as soon as the answer can't change any more. A first look at a frame
   used to hold the game up for two of its own frames. */
function raster(S,z){ const W=z&&z.W||SW, H=z&&z.H||SH, X=z&&z.X!=null?z.X:GX, Y=z&&z.Y!=null?z.Y:GY, out=new Uint8Array(W*H), N=S.length, ALL=SS*SS, HALF=ALL/2, lo=.5/SS, hi=(SS-.5)/SS;
  let ax=1e9,ay=1e9,bx=-1e9,by=-1e9; for(const s of S){ if(!(s.x0<=s.x1&&s.y0<=s.y1)&&!(s.x0>s.x1||s.y0>s.y1)){ ax=ay=-1e9; bx=by=1e9; break; } if(s.x0<ax) ax=s.x0; if(s.y0<ay) ay=s.y0; if(s.x1>bx) bx=s.x1; if(s.y1>by) by=s.y1; }
  const xa=Math.max(0,Math.floor(ax+X)-1), xb=Math.min(W-1,Math.ceil(bx+X)+1), ya=Math.max(0,Math.floor(ay+Y+DROP)-1), yb=Math.min(H-1,Math.ceil(by+Y+DROP)+1), row=[], at=[], cc=new Array(ALL).fill(0), cn=new Array(ALL).fill(0);
  for(let y=ya;y<=yb;y++){ const y0=y+lo-Y-DROP, y1=y+hi-Y-DROP; let R=0; for(let k=N-1;k>=0;k--){ const s=S[k]; if(!(y1<s.y0||y0>s.y1)) row[R++]=s; } if(!R) continue;
    for(let x=xa;x<=xb;x++){ const x0=x+lo-X, x1=x+hi-X; let M=0; for(let k=0;k<R;k++){ const s=row[k]; if(!(x1<s.x0||x0>s.x1)) at[M++]=s; } if(!M) continue;
      let n=0, u=0, left=ALL, won=-1;
      look: for(let j=0;j<SS;j++) for(let i=0;i<SS;i++){ left--; const px=x+(i+.5)/SS-X, py=y+(j+.5)/SS-Y-DROP;
        for(let k=0;k<M;k++){ const s=at[k]; if(px<s.x0||px>s.x1||py<s.y0||py>s.y1) continue; const c=s.hit(px,py); if(c>=0){ let q=0; while(q<u&&cc[q]!==c) q++; if(q===u){ cc[u]=c; cn[u++]=0; } n++; if(++cn[q]>HALF){ won=c; break look; } break; } }
        if(n+left<HALF) break look; }
      if(won>=0){ out[y*W+x]=won; continue; } if(n<HALF) continue;
      let bc=0,bn=-1; for(let q=0;q<u;q++) if(cn[q]>bn){ bn=cn[q]; bc=cc[q]; } out[y*W+x]=bc; } }
  out.W=W; out.H=H; out.Y=Y; return out; }
/* colour a picture for a kit and a skin tone, and run the dark line round the outside */
const BALLC=["#552710","#7a3a16","#a3592a"];
const DBG=[null,"#2e6bd6","#e8e8e8","#7a3fd0","#d9a066","#18a0a0","#ffe14d","#b0b000","#333333","#ff4fa3","#9aa0a6","#ff3b30","#34c759","#ff9500","#000000","#5a0000","#8f4a1e","#f3eadb"];
function debug(pic,cv){ const SW=pic.W||72, SH=pic.H||72; cv=cv||document.createElement("canvas"); cv.width=SW; cv.height=SH; const x=cv.getContext("2d"), id=x.createImageData(SW,SH), d=id.data;
  for(let i=0;i<SW*SH;i++){ const v=pic[i]; if(!v) continue; const h=DBG[v>>2], t=v&3, f=[.62,.85,1.12][t]; d[i*4]=Math.min(255,parseInt(h.slice(1,3),16)*f); d[i*4+1]=Math.min(255,parseInt(h.slice(3,5),16)*f); d[i*4+2]=Math.min(255,parseInt(h.slice(5,7),16)*f); d[i*4+3]=255; }
  x.putImageData(id,0,0); return cv; }
function color(pic,c,sk,cv){ const SW=pic.W||72, SH=pic.H||72; cv=cv||document.createElement('canvas'); cv.width=SW; cv.height=SH; const x=cv.getContext('2d'), id=x.createImageData(SW,SH), d=id.data;
  const shoe=c.shoe||(typeof SHOE!=='undefined'?SHOE:['#0f0f12','#3a3a42']), outc=typeof OUTC!=='undefined'?OUTC:'#140e12';
  const col=(m,t)=>m===J?c.jersey[t]:m===PA?c.pants[t]:m===HE?c.helmet[t]:m===SK?sk[t]:m===SO?c.sock[t]:m===BA?c.band:m===GB?'#9a9da3':m===SH_?shoe[Math.min(1,t)]
    :m===GL?c.glove[Math.min(1,t)]:m===MA?c.mask:m===ST?c.stripe:m===AC?c.acc:m===PS?c.pstripe:m===HO?'#111111':m===BL?BALLC[t]:m===LC?'#f3eadb':outc;
  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)], memo=new Map();
  /* (12-08) MUD: a kit that has been to the ground in the rain or snow (c.mud 1 to 3) is browned from the ground up, the shins
     and knees most and the shirt least, with clods in it (snow in a snow game); a man lying down is muddy all over */
  const mud=c.mud||0, MA_=[0,.34,.56,.74][mud]||0, mc=mud?rgb(c.mudc||'#4a3a28'):null, clod=mud?rgb(c.clod||'#2e2418'):null, GYr=pic.Y!=null?pic.Y:GY;
  for(let i=0;i<SW*SH;i++){ const v=pic[i]; if(!v) continue; let k=memo.get(v); if(!k){ k=rgb(col(v>>2,v&3)); memo.set(v,k); }
    const m=v>>2; if(mud&&(m===J||m===PA||m===PS||m===SO||m===ST)){ const y=(i/SW)|0, xx=i-y*SW, h=GYr-y, w=Math.max(0,Math.min(1,(24-h)/16))*(m===J||m===ST?.55:1)+(m===J?.1*mud:0);
      const hs=((xx*73856093)^(y*19349663)^((xx>>1)*83492791))>>>0, g=(hs%1000)/1000, a=Math.min(.92,MA_*w*(g<.3?1.45:1));
      if(a>.02){ const src=g<.07*mud*w?clod:mc; d[i*4]=k[0]+(src[0]-k[0])*a; d[i*4+1]=k[1]+(src[1]-k[1])*a; d[i*4+2]=k[2]+(src[2]-k[2])*a; d[i*4+3]=255; continue; } }
    d[i*4]=k[0]; d[i*4+1]=k[1]; d[i*4+2]=k[2]; d[i*4+3]=255; }
  const oc=rgb(outc);
  for(let y=0;y<SH;y++) for(let xx=0;xx<SW;xx++){ const i=y*SW+xx; if(pic[i]) continue;
    if((xx>0&&pic[i-1])||(xx<SW-1&&pic[i+1])||(y>0&&pic[i-SW])||(y<SH-1&&pic[i+SW])){ d[i*4]=oc[0]; d[i*4+1]=oc[1]; d[i*4+2]=oc[2]; d[i*4+3]=255; } }
  x.putImageData(id,0,0); return cv; }
/* the second step of a stride is the first with his near and far sides swapped */
function swap(F){ return Object.assign({},F,{legN:F.legF,legF:F.legN,armN:F.armF,armF:F.armN}); }
G.PAINTED={SW,SH,GX,GY,draw,color,debug,swap,trunk,raster,tube,poly,disc3,clip,arc,leg,arm,helmet,code,lerp,M:{J,PA,HE,SK,SO,BA,GB,SH_,GL,MA,ST,AC,PS,HO,OU,BL,LC}};
})(window);

/* ─── body3.js ─── */
/* ═══ ONE BODY, EVERY WAY ═══
   A frame is still its own drawing, but its marks now say where each joint is in the round: x forward (the way he
   faces), y down, z to his right. The same frame is drawn from the five places the game looks from:
     side    he faces right, his right side toward us (left is this flipped)
     back    he runs up the field, away from us
     front   he runs down the field, at us
     qback   turned up and to the right, seen from behind his right shoulder (up-left is this flipped)
     qfront  turned down and to the right, seen from in front of his right shoulder (down-left is this flipped)
   The camera looks down the field from above, so what is further up the field sits higher on the screen (DK, as the
   game has it). Side on, the body is drawn exactly as the approved painted run: the same parts in the same order.
   From the other four, the trunk is built in the round from rings (deep through the chest, wide across the pads,
   narrow at the waist) and turned by the frame's own twist, the limbs go in front of it or behind it by how near
   each is to us, and the helmet shows its face, its stripe or its ear hole as that view would see it.
   A mark given as [x,y] takes a usual distance out to his side; [x,y,z] says it outright. */
(function(G){
'use strict';
const P=G.PAINTED, {tube,poly,disc3,clip,arc,code,lerp}=P, {J,PA,HE,SK,SO,BA,GB,SH_,GL,MA,ST,AC,PS,HO,OU,BL,LC}=P.M;
const DK=.6, Q=Math.SQRT1_2;
const VIEWS=['side','back','front','qback','qfront'];
/* screen x = ax*x + az*z; screen y = y + dx*x + dz*z; nearness to us = px*x + pz*z */
const V={ side:{ax:1,az:0,dx:0,dz:0,px:0,pz:1}, back:{ax:0,az:1,dx:-DK,dz:0,px:-1,pz:0}, front:{ax:0,az:-1,dx:DK,dz:0,px:1,pz:0},
  qback:{ax:Q,az:Q,dx:-Q*DK,dz:Q*DK,px:-Q,pz:Q}, qfront:{ax:Q,az:-Q,dx:Q*DK,dz:Q*DK,px:Q,pz:Q} };
const prj=(v,p)=>[v.ax*p[0]+v.az*(p[2]||0), p[1]+v.dx*p[0]+v.dz*(p[2]||0)];
const dep=(v,p)=>v.px*p[0]+v.pz*(p[2]||0);
const cl01=t=>t<0?0:t>1?1:t, lerp3=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,((a[2]||0)+(b[2]||0))/2];
const SHZ=5.5, HZ=2.1;                      /* half the width across the shoulders, and across the hips */

/* the body in the round for one frame */
function body(F){ const l=F.lean||0, r=F.roll||0, cr=Math.cos(r), sr=Math.sin(r), fw=[Math.cos(l),Math.sin(l)], up=[Math.sin(l)*cr,-Math.cos(l)*cr], upz=sr, lat=[0,sr,cr], q=F.sq||1, H=F.hip, tw=F.tw||0;
  const T=(a,b)=>[H[0]+fw[0]*a+up[0]*b*q, H[1]+fw[1]*a+up[1]*b*q, upz*b*q];
  const th=Math.asin(Math.max(-.95,Math.min(.95,tw/SHZ))), hth=F.htw!=null?F.htw:-th*.45;
  const Sc=T(.18,10.8);
  const sh=s=>[Sc[0]+s*fw[0]*SHZ*Math.sin(th), Sc[1]+s*fw[1]*SHZ*Math.sin(th)+s*lat[1]*SHZ*Math.cos(th), Sc[2]+s*lat[2]*SHZ*Math.cos(th)];
  const hp=s=>[H[0]+s*HZ*Math.sin(hth), H[1], s*HZ*Math.cos(hth)];
  const j=(m,z)=>m.length>2?m:[m[0],m[1],z];
  const legOf=(L,s)=>({hip:hp(s),knee:j(L.knee,s*2.4),ankle:j(L.ankle,s*2.5),toe:j(L.toe,s*2.5),sw:L.sw,tw:L.tw});
  const armOf=(A,s)=>{ const S=sh(s), ah=p=>(p[0]-S[0])*fw[0]+(p[1]-S[1])*fw[1];
    return {sh:S,elbow:j(A.elbow,s*(6.2-cl01(ah(A.elbow)/7.2)*1.4)),hand:j(A.hand,s*(4.6-cl01(ah(A.hand)/9)*3.4)),sleeve:A.sleeve}; };
  const hd=F.head?(F.head.length>2?F.head:[F.head[0],F.head[1],T(.79,15.3)[2]]):T(.79,15.3);
  const yw=F.yaw||0, cy=Math.cos(yw), sy=Math.sin(yw), rot=yw?p=>[p[0]*cy-(p[2]||0)*sy,p[1],p[0]*sy+(p[2]||0)*cy]:p=>p;
  return {F,fw,up:[...up,upz],lat,q,H,T,th,hth,rot,Sc,legR:legOf(F.legR,1),legL:legOf(F.legL,-1),armR:armOf(F.armR,1),armL:armOf(F.armL,-1),
    neck:[T(.18,11.16),T(.58,13.68)],head:hd}; }

/* the trunk's rings: [height up the spine, front edge, back edge, half width] (front and back as in the side drawing) */
function torsoRings(F){ const ch=F.chest||0, bk=F.back||0;
  const fr=b=>b<6.12?2.16+(3.6+ch*.5-2.16)*(b+.36)/6.48:b<9.72?3.6+ch*.5+(4.5+ch-3.6-ch*.5)*(b-6.12)/3.6:4.5+ch+(2.88-4.5-ch)*(b-9.72)/2.88;
  const bkE=b=>b<5.04?-1.98+(-2.7+bk*.6+1.98)*(b+.36)/5.4:b<10.08?-2.7+bk*.6+(-3.96+bk+2.7-bk*.6)*(b-5.04)/5.04:-3.96+bk+(-2.88+3.96-bk)*(b-10.08)/2.7;
  return [[-.36,3.0],[2.6,3.2],[5.04,4.0],[6.12,4.6],[8,5.7],[9.72,6.4],[10.08,6.5],[11.6,6.1],[12.6,5.3]].map(([b,w])=>[b,fr(b),bkE(b),w]); }
const PANTS_R=[[1.44,2.09,-2.09,3.25],[-.5,2.2,-2.2,3.5],[-2.52,2.3,-2.3,3.4]];
/* rings to a flat outline for a view: the outermost point of every ring on each side, capped top and bottom */
function ringOutline(B,v,rings,turnAt){ const N=20, sides=[];
  for(const [b,f,k,w] of rings){ const e=(f+k)/2, d=(f-k)/2, th=turnAt(b), c=Math.cos(th), s=Math.sin(th), pts=[];
    for(let i=0;i<N;i++){ const a=i/N*Math.PI*2, uf=e+d*Math.cos(a), ur=w*Math.sin(a), uf2=uf*c+ur*s, ur2=-uf*s+ur*c;
      const p=[B.H[0]+B.fw[0]*uf2+B.up[0]*b*B.q, B.H[1]+B.fw[1]*uf2+B.up[1]*b*B.q+B.lat[1]*ur2, B.up[2]*b*B.q+B.lat[2]*ur2]; pts.push(prj(v,B.rot(p))); }
    sides.push(pts); }
  const lo=sides.map(r=>r.reduce((m,p)=>p[0]<m[0]?p:m)), hi=sides.map(r=>r.reduce((m,p)=>p[0]>m[0]?p:m));
  /* the caps: the top ring's upper half and the bottom ring's lower half */
  const capTop=sides[sides.length-1].filter(p=>p[1]<=(lo[lo.length-1][1]+hi[hi.length-1][1])/2).sort((a,b)=>b[0]-a[0]);
  const capBot=sides[0].filter(p=>p[1]>=(lo[0][1]+hi[0][1])/2).sort((a,b)=>a[0]-b[0]);
  return [...capBot,...hi,...capTop,...lo.slice().reverse()]; }

/* a leg from any side: the pants stripe runs down the outside of the thigh */
function legV(S,v,L,s,far,line,rot){ const p=x=>prj(v,rot(x)), H=p(L.hip), K=p(L.knee), A=p(L.ankle), T=p(L.toe), sw=L.sw||1, tw=L.tw||1;
  const mid=(a,b,w0,wm,w1)=>[[a,lerp(a,b,.5),b],[w0,wm,w1]];
  const [tp,tw_]=mid(H,K,2.52*tw,2.7*tw,1.8*tw), [sp,sw_]=mid(K,A,1.71*sw,1.98*sw,1.17*sw);
  if(line){ S.push(tube(tp,tw_.map(w=>w+.55),OU,{tone:0})); S.push(tube(sp,sw_.map(w=>w+.5),OU,{tone:0})); }
  const thigh=tube(tp,tw_,PA,{far}); S.push(thigh);
  /* the stripe sits out to his side: straight down the middle from the side, at the edge from behind or in front */
  const off=[v.az*s*1.85,v.dz*s*1.85], H2=[H[0]+off[0],H[1]+off[1]], K2=lerp(H,K,.92); const K3=[K2[0]+off[0]*.8,K2[1]+off[1]*.8];
  const st=tube([H2,K3],[.5,.45],far?PA:PS,{tone:0}); S.push({x0:st.x0,y0:st.y0,x1:st.x1,y1:st.y1,hit:(x,y)=>thigh.hit(x,y)>=0?st.hit(x,y):-1});
  S.push(tube(sp,sw_,SO,{far}));
  S.push(tube([lerp(K,A,.78),A],[1.19,1.22],far?GB:BA,{tone:0}));
  S.push(tube([A,lerp(A,T,.5),T],[1.44,1.53,1.26],SH_,{tone:0}));
  S.push(tube([[A[0],A[1]-.58],[T[0],T[1]-.58]],[.54,.54],SH_,{tone:1})); }
/* an arm from any side: as side on, but the band round the end of the sleeve is a band (long across the arm, and short
   along it unless the arm points at us), and the glove a little smaller, so a hand swung in front of him stays a hand */
const mid3=(a,b,w0,wm,w1)=>[[a,lerp(a,b,.5),b],[w0,wm,w1]];
function armV(S,v,A,far,line,rot){ const Sh=prj(v,rot(A.sh)), E=prj(v,rot(A.elbow)), W=prj(v,rot(A.hand)), sl=A.sleeve||.5;
  const [up,uw]=mid3(Sh,E,1.89,2.07,1.44), [fp,fw]=mid3(E,W,1.53,1.71,1.17);
  if(line){ S.push(tube(up,uw.map(w=>w+.6),OU,{tone:0})); S.push(tube(fp,fw.map(w=>w+.45),OU,{tone:0})); S.push(disc3(W,1.85,OU,{hl:0,max:0})); }
  S.push(tube(up,uw,SK,{far})); S.push(tube(fp,fw,SK,{far}));
  const sp=lerp(Sh,E,sl); S.push(tube([Sh,lerp(Sh,sp,.5),sp],[2.34,2.43,2.16],J,{far}));
  const a3=A.sh, e3=A.elbow, Lt=Math.hypot(e3[0]-a3[0],e3[1]-a3[1],(e3[2]||0)-(a3[2]||0))||1, Lp=Math.hypot(E[0]-Sh[0],E[1]-Sh[1]), f=Math.min(1,Lp/Lt);
  S.push(ell(lerp(Sh,E,sl-.04),1.1+(1-f)*1.1,2.2,Math.atan2(E[1]-Sh[1],E[0]-Sh[0]),far?J:AC,{tone:0}));
  S.push(disc3(W,1.45,GL,{k1:.6,d1:[-.26,-.35],hl:0,max:1,far})); }
/* an ellipse, turned by ang */
function ell(c,rx,ry,ang,mat,o){ o=o||{}; const ca=Math.cos(ang||0), sa=Math.sin(ang||0), r=Math.max(rx,ry);
  return {x0:c[0]-r,y0:c[1]-r,x1:c[0]+r,y1:c[1]+r,hit(px,py){ const dx=px-c[0], dy=py-c[1], u=(dx*ca+dy*sa)/rx, w=(-dx*sa+dy*ca)/ry; if(u*u+w*w>1) return -1;
    if(o.tone!=null) return code(mat,o.tone); const lu=((dx+.35*rx)*ca+(dy+.45*ry)*sa)/rx, lw=(-(dx+.35*rx)*sa+(dy+.45*ry)*ca)/ry;
    let t=lu*lu+lw*lw<.42?2:u*u+w*w<.55&&(dx*-.6+dy*-.8)>-.3*r?1:0; if(o.far) t=Math.max(0,t-1); return code(mat,t); }}; }
/* the ball, from its two tips as the view sees them and its half thickness: end on it shows round */
function ballShapes(S,a,b,hh){ const c=lerp(a,b,.5), ang=Math.atan2(b[1]-a[1],b[0]-a[0]), L=Math.max(Math.hypot(b[0]-a[0],b[1]-a[1])*.58,hh*1.08), Hh=hh; S.push(tube([[c[0]-Math.cos(ang)*(L+.5),c[1]-Math.sin(ang)*(L+.5)],[c[0]+Math.cos(ang)*(L+.5),c[1]+Math.sin(ang)*(L+.5)]],[.9,.9],OU,{tone:0}));
  S.push(ell(c,L+.55,Hh+.55,ang,OU,{tone:0})); S.push(ell(c,L,Hh,ang,BL));
  const n=[-Math.sin(ang),Math.cos(ang)], lc=[c[0]-n[0]*Hh*.45,c[1]-n[1]*Hh*.45];
  S.push(tube([[lc[0]-Math.cos(ang)*L*.42,lc[1]-Math.sin(ang)*L*.42],[lc[0]+Math.cos(ang)*L*.42,lc[1]+Math.sin(ang)*L*.42]],[.42,.42],LC,{tone:0})); }
/* the helmet as each view sees it */
function helmetV(S,v,h,plain){ const R=2.95, at=(dx,dy)=>[h[0]+dx,h[1]+dy], bar=(a,b)=>S.push(tube([at(...a),at(...b)],[.54,.54],MA,{tone:0}));
  S.push(disc3(h,R,HE,{k1:.76,d1:[-.28,-.37],k2:.21,d2:[-.86,-1.09]}));
  if(v==='back'){ if(!plain) S.push(clip(tube([at(0,-R-.5),at(0,R+.5)],[.62,.62],ST,{tone:0}),h,R)); }
  else if(v==='front'){ if(!plain) S.push(clip(tube([at(0,-R-.5),at(0,-R+1.75)],[.62,.62],ST,{tone:0}),h,R));
    S.push(clip(ell(at(0,1.05),1.7,1.55,0,SK,{tone:1}),h,R)); bar([-1.85,.45],[1.85,.45]); bar([-1.5,1.85],[1.5,1.85]); bar([0,.45],[0,2.55]); }
  else if(v==='qback'){ if(!plain) S.push(clip(arc(at(-1.3,.65),2.45,1.0,Math.PI*1.34,Math.PI*1.96,ST),h,R));
    S.push(clip(ell(at(1.35,.65),.66,.66,0,HO,{tone:0}),h,R)); bar([2.5,.3],[3.25,1.35]); bar([3.25,1.35],[2.85,2.45]); }
  else if(v==='qfront'){ if(!plain) S.push(clip(arc(at(-.58,.79),2.38,1.0,Math.PI*1.22,Math.PI*1.66,ST),h,R));
    S.push(clip(ell(at(1.25,1.0),1.5,1.55,0,SK,{tone:1}),h,R)); S.push(clip(ell(at(-1.25,.6),.62,.62,0,HO,{tone:0}),h,R));
    bar([-.2,.55],[3.05,.6]); bar([.05,1.95],[2.85,1.95]); bar([1.35,.55],[1.45,2.5]); } }

/* a glove on its own, to go back over the ball where the hand holds it */
const glove=(S,W,r,far)=>S.push(disc3(W,r,GL,{k1:.6,d1:[-.26,-.35],hl:0,max:1,far}));
/* side on: the approved painted drawing, part for part, with the ball (if he has it) between the helmet and his near arm */
function drawSide(B,o){ const F=B.F, xy=p=>[p[0],p[1]], L2=L=>({hip:xy(F.hip),knee:xy(L.knee),ankle:xy(L.ankle),toe:xy(L.toe),sw:L.sw,tw:L.tw}),
    A2=A=>({sh:xy(A.sh),elbow:xy(A.elbow),hand:xy(A.hand),sleeve:A.sleeve});
  const T=P.trunk(F), S=[], hd=F.head?xy(F.head):T.head, aN=A2(B.armR);
  P.leg(S,L2(B.legL),1,0); P.arm(S,A2(B.armL),1,0);
  S.push(poly(T.pants,PA)); P.leg(S,L2(B.legR),0,1); S.push(poly(T.torso,J));
  S.push(disc3(aN.sh,3.46,J,{d1:[-.3,-.4],d2:[-.78,-1.04]}));
  S.push(tube(T.neck,[1.62,1.44],SK,{tone:0})); P.helmet(S,hd,0,o.plain);
  P.arm(S,aN,0,1);
  if(F.ball){ ballShapes(S,xy(F.ball.a),xy(F.ball.b),F.ball.hh); if((F.ball.hand||'R')!=='L') glove(S,aN.hand,1.66,0); }
  if(F.after) F.after(S,'side');
  return S; }
/* a man laid out on the ground (a frame marked lie), seen from behind or in front, lies at a slant */
function slanted(B0,v,o){ const F=B0.F; if((v==='back'||v==='front')&&!F.yaw&&F.lie){ const lf=cl01((Math.abs(Math.sin(F.lean||0))-.5)/.45); if(lf>0) return body({...F,yaw:((o&&o.tilt)||F.tilt||1)*.8*lf*(v==='back'?1:-1)}); } return B0; }
/* any other view */
function drawOther(B0,v,o){ const F=B0.F, vv=V[v], S=[];
  /* a man laid out on the ground (a frame marked lie), seen from behind or in front, lies at a slant: straight up the screen he would read as
     a short man standing. The slant is a turn of his whole body on the ground, so his near and far sides stay right. */
  const B=slanted(B0,v,o);
  const R=B.rot, pj=p=>prj(vv,R(p)), d=p=>dep(vv,R(p));
  const dH=d([...F.hip,0]), dS=d(B.Sc);
  const legs=[['R',1],['L',-1]].map(([k,s])=>{ const L=B['leg'+k], m=(d(L.knee)+d(L.ankle))/2-dH; return {k,s,L,m,far:m<-.35,dark:m<-1.5}; });
  const arms=[['R',1],['L',-1]].map(([k,s])=>{ const A=B['arm'+k], m=(d(A.elbow)+d(A.hand))/2-dS; return {k,s,A,m,far:m<-.6,dark:m<-1.8}; });
  /* in the three-quarter views his left side is turned from the light like the far side side on */
  if(v==='qback'||v==='qfront'){ legs[1].far=legs[1].m<legs[0].m||legs[1].far; legs[1].dark=legs[1].m<-1; arms[1].far=arms[1].m<arms[0].m||arms[1].far; arms[1].dark=arms[1].m<-1; }
  const byDepth=(a,b)=>a.m-b.m;
  legs.filter(x=>x.far).sort(byDepth).forEach(x=>legV(S,vv,x.L,x.s,x.dark,0,R));
  arms.filter(x=>x.far).sort(byDepth).forEach(x=>armV(S,vv,x.A,x.dark,0,R));
  /* the ball: behind his body if it is further from us than his chest, else over the arm that holds it. From straight
     behind, a ball tucked in front of him could not be seen at all, so it is held a little out at his side (flank) */
  const bl=F.ball, flank=bl&&v==='back'&&bl.flank, bOut=p=>flank?[p[0],p[1]+1.6,(p[2]||0)+bl.flank]:p;
  const ballFar=bl&&!flank&&d(lerp3(bl.a,bl.b))<dS; if(ballFar) ballShapes(S,pj(bl.a),pj(bl.b),bl.hh);
  const turn=b=>{ const s=cl01((b-2.5)/7.5); return B.hth*(1-s)+B.th*s; };
  S.push(poly(ringOutline(B,vv,PANTS_R,()=>B.hth),PA));
  legs.filter(x=>!x.far).sort(byDepth).forEach(x=>legV(S,vv,x.L,x.s,0,1,R));
  /* the neck goes in under the collar, so only a little of it shows */
  S.push(tube(B.neck.map(pj),[1.5,1.35],SK,{tone:0}));
  S.push(poly(ringOutline(B,vv,torsoRings(F),turn),J));
  /* the pads, the further first */
  [['R',B.armR.sh],['L',B.armL.sh]].sort((a,b)=>d(a[1])-d(b[1])).forEach(([k,sh])=>{ const far=(v==='qback'||v==='qfront')&&k==='L';
    S.push(disc3(pj(sh),far?3.0:3.35,J,{d1:[-.3,-.4],d2:[-.78,-1.04],far})); });
  helmetV(S,v,pj(B.head),o.plain);
  arms.filter(x=>!x.far).sort(byDepth).forEach(x=>armV(S,vv,x.A,0,1,R));
  if(flank) ballShapes(S,pj(bOut(bl.a)),pj(bOut(bl.b)),bl.hh);
  if(bl&&!ballFar&&!flank){ ballShapes(S,pj(bl.a),pj(bl.b),bl.hh); const hk=bl.hand||'R';
    arms.filter(x=>!x.far&&(hk==='both'||x.k===hk)).forEach(x=>glove(S,pj(x.A.hand),1.45,0)); }
  if(F.after) F.after(S,v);
  return S; }
/* one frame, one view: a picture of parts and tones */
function drawView(F,v,o){ o=o||{}; const B=body(F); return P.raster(v==='side'?drawSide(B,o):drawOther(B,v,o),o.size); }
/* where a point of his body lands in a view, in sprite pixels from his feet (for the ball in his hands) */
function at(F,v,which,o){ const B=slanted(body(F),v,o||{}), p=which==='handR'?B.armR.hand:which==='handL'?B.armL.hand:which==='head'?B.head:which==='ball'&&F.ball?lerp3(F.ball.a,F.ball.b):B.Sc; return prj(V[v],B.rot(p)); }
/* the second step of a stride: his right and left traded, the twist the other way */
function swap3(F){ const fl=m=>Array.isArray(m)&&m.length>2?[m[0],m[1],-m[2]]:m, g=x=>{ if(!x) return x; const o={}; for(const k in x) o[k]=fl(x[k]); return o; }; return {...F,legR:g(F.legL),legL:g(F.legR),armR:g(F.armL),armL:g(F.armR),tw:-(F.tw||0),htw:F.htw!=null?-F.htw:undefined}; }
/* the points the game needs from a frame in a view (sprite pixels from his feet): head, hip, ankles, toes, hands */
function points(F,v,o){ const B=slanted(body(F),v,o||{}), p=q=>prj(V[v],B.rot(q));
  return {head:p(B.head),hip:p([...F.hip,0]),ankleR:p(B.legR.ankle),toeR:p(B.legR.toe),ankleL:p(B.legL.ankle),toeL:p(B.legL.toe),handR:p(B.armR.hand),handL:p(B.armL.hand)}; }
G.BODY3={VIEWS,V,DK,prj,dep,body,drawView,at,points,swap3,ballShapes};
})(window);

/* ─── run-side.js ─── */
/* ═══ THE RUN, SIDE ON, PAINTED ═══ Ten drawings for one full stride, facing right. The first five are drawn here; the
   other five are the same drawings with his near and far sides swapped (the second step of the stride).
     0 contact   the near heel strikes out in front; arms at full stretch, near arm back, far arm forward
     1 down      he sinks onto the near leg, knee bent, trunk squashed; the far knee swings through, heel tucked
     2 push      the near leg drives off the toe behind him; the far knee comes up; the arms pass at his sides
     3 up        both feet off the ground, near heel lifting behind, far knee at its highest; near hand coming up
     4 reach     still in the air, the far foot reaching for the next step, the near hand up in front of his chest
   He's on the ground for two of the five and in the air for three, as a man running hard is. Each mark is placed for that
   picture alone (pixels from the ground under him, y down). */
(function(G){
const deg=d=>d*Math.PI/180;
const KEY=[
{ hip:[0,-17.4], lean:deg(13), tw:-0.8, sq:1,
    legN:{knee:[4.55,-9.63], ankle:[7,-1.6], toe:[9.6,-2.6]},
    legF:{knee:[-1.25,-8.49], ankle:[-8.87,-12.04], toe:[-9.37,-9.34]},
    armN:{elbow:[-3.47,-25.25], hand:[-1.41,-20.15]},
    armF:{elbow:[7.08,-22.97], hand:[11.03,-26.8]} },
  { hip:[0,-16.9], lean:deg(15), tw:-0.4, sq:0.95, chest:.3,
    legN:{knee:[4.15,-8.91], ankle:[0.2,-1.5], toe:[2.9,-1.4]},
    legF:{knee:[3.8,-8.74], ankle:[-4.09,-11.62], toe:[-4.89,-9.02]},
    armN:{elbow:[-1.41,-22.27], hand:[2.8,-18.74]},
    armF:{elbow:[5.27,-21.02], hand:[10.03,-23.77]} },
  { hip:[0,-17.9], lean:deg(17), tw:0, sq:1,
    legN:{knee:[-1.36,-9], ankle:[-6.8,-2.6], toe:[-4.6,-1]},
    legF:{knee:[7.37,-12.74], ankle:[2.55,-5.86], toe:[5.1,-5.31]},
    armN:{elbow:[2.81,-22.2], hand:[8.31,-22.2]},
    armF:{elbow:[2.29,-22.27], hand:[7.7,-21.31]} },
  { hip:[0,-18.5], lean:deg(16), tw:0.4, sq:1.02, back:-.2,
    legN:{knee:[-3.37,-10.16], ankle:[-10.25,-5.34], toe:[-11.6,-2.99]},
    legF:{knee:[7.95,-14.27], ankle:[7.21,-5.91], toe:[9.91,-5.71]},
    armN:{elbow:[6.13,-23.49], hand:[10.63,-26.65]},
    armF:{elbow:[-1.42,-24.91], hand:[2.12,-20.69]} },
  { hip:[0,-18.3], lean:deg(14), tw:0.8, sq:1.03,
    legN:{knee:[-2.33,-9.61], ankle:[-10.73,-9.61], toe:[-12.03,-7.31]},
    legF:{knee:[6.36,-11.94], ankle:[8.54,-3.82], toe:[11.09,-4.17]},
    armN:{elbow:[7.34,-24.13], hand:[11.42,-27.81]},
    armF:{elbow:[-3.11,-26.24], hand:[-0.78,-21.26]} },
];
/* the head trails the body's rise and fall by a beat */
const LAG=.45;
function build(){ const P=G.PAINTED, out=[];
  const one=(K,prevHy)=>{ const F=JSON.parse(JSON.stringify(K)), B=P.trunk(F), fw=[Math.cos(F.lean),Math.sin(F.lean)];
    F.legN.hip=F.hip; F.legF.hip=F.hip;
    F.armN.sh=[B.sh[0]+fw[0]*F.tw,B.sh[1]+fw[1]*F.tw]; F.armF.sh=[B.sh[0]-fw[0]*F.tw,B.sh[1]-fw[1]*F.tw];
    F.head=[B.head[0],B.head[1]+LAG*(prevHy-F.hip[1])]; return F; };
  const n=KEY.length;
  for(let k=0;k<n;k++) out.push(one(KEY[k],KEY[(k+n-1)%n].hip[1]));
  for(let k=0;k<n;k++){ const F=P.swap(out[k]); F.tw=-out[k].tw; out.push(F); }
  return out; }
G.RUN_SIDE={KEY,build};
})(window);

/* ─── run3.js ─── */
/* ═══ THE RUN IN THE ROUND, AND THE CARRY ═══
   The approved side-on run (run-side.js) with its near side named as his right and its far side as his left, so the
   same ten drawings serve every view. The carry is that run with the ball: his right arm locked round it high and tight
   (the ball along his forearm, its nose in his hand, its tail squeezed under his arm against his ribs), moving with his
   body as it rises, falls and leans, while his left arm keeps pumping. Side on and turned toward us the ball is on the
   near side, as the game shows it; facing left the whole picture is flipped, so it stays on the side nearest us. */
(function(G){
'use strict';
const P=G.PAINTED, B3=G.BODY3, LAG=.45;
const conv=K=>({hip:K.hip,lean:K.lean,tw:K.tw,sq:K.sq,chest:K.chest,back:K.back,legR:K.legN,legL:K.legF,armR:K.armN,armL:K.armF});
function run(){ const K=G.RUN_SIDE.KEY, n=K.length, out=[];
  for(let k=0;k<n;k++){ const F=conv(K[k]), T=P.trunk(F); F.head=[T.head[0],T.head[1]+LAG*(K[(k+n-1)%n].hip[1]-F.hip[1])]; out.push(F); }
  for(let k=0;k<n;k++) out.push(B3.swap3(out[k]));
  return out; }
/* a point fixed to his trunk: forward, up the spine, out to his right */
const onTrunk=(F,uf,uu,ur)=>{ const l=F.lean||0, fw=[Math.cos(l),Math.sin(l)], up=[Math.sin(l),-Math.cos(l)], q=F.sq||1, H=F.hip;
  return [H[0]+fw[0]*uf+up[0]*uu*q, H[1]+fw[1]*uf+up[1]*uu*q, ur]; };
function carry(){ return run().map(F0=>{ const F={...F0, tw:(F0.tw||0)*.55};
    F.armR={elbow:onTrunk(F,-1.6,5.2,5.4), hand:onTrunk(F,3.6,7.0,3.6), sleeve:.5};
    F.ball={a:onTrunk(F,-.6,7.2,4.4), b:onTrunk(F,4.4,8.4,3.6), hh:1.95, hand:'R', flank:3.0};
    return F; }); }
G.RUN3={run,carry,onTrunk};
})(window);

/* ─── states-data.js ─── */
/* THE OLD POSES AS MARKS (baked once from the jointed sprites, 12-06): every state's side-on frames as plain numbers in
   sprite pixels, feet on 0, x forward, y down. Nothing reads joint angles any more: states3.js paints over these. */
window.STATES_DATA={
  stance:[
    {"hip":[0,-17.62],"lean":0.5,"legR":{"knee":[5.08,-10.19],"ankle":[2.12,-2.08],"toe":[4.49,-1.21]},"legL":{"knee":[3.5,-9.33],"ankle":[-0.64,-1.75],"toe":[1.57,-0.54]},"armR":{"elbow":[8.27,-21.64],"hand":[9.69,-16.06]},"armL":{"elbow":[7.83,-21.42],"hand":[8.98,-15.78]}}],
  stance3:[
    {"hip":[0,-14.33],"lean":1.32,"legR":{"knee":[8.67,-11.92],"ankle":[6.12,-3.67],"toe":[8.53,-2.92]},"legL":{"knee":[7.32,-9.09],"ankle":[2.44,-1.96],"toe":[4.52,-0.54]},"armR":{"elbow":[11.24,-10.76],"hand":[10.95,-5.01]},"armL":{"elbow":[13.96,-11.78],"hand":[15.94,-6.37]}}],
  block:[
    {"hip":[0,-17.69],"lean":0.72,"legR":{"knee":[4.7,-10.02],"ankle":[0.56,-2.44],"toe":[2.77,-1.23]},"legL":{"knee":[-2.66,-9.09],"ankle":[-7.54,-1.96],"toe":[-5.46,-0.54]},"armR":{"elbow":[13.23,-24.35],"hand":[18.97,-23.94]},"armL":{"elbow":[13.06,-23.76],"hand":[18.78,-23.07]}},
    {"hip":[0,-17.69],"lean":0.72,"legR":{"knee":[4.7,-10.02],"ankle":[0.56,-2.44],"toe":[2.77,-1.23]},"legL":{"knee":[-2.66,-9.09],"ankle":[-7.54,-1.96],"toe":[-5.46,-0.54]},"armR":{"elbow":[13.33,-24.96],"hand":[19.09,-25.12]},"armL":{"elbow":[12.84,-23.19],"hand":[18.46,-21.93]}}],
  throw:[
    {"hip":[0,-18.11],"lean":0.05,"legR":{"knee":[2.23,-9.39],"ankle":[1.36,-0.79],"toe":[3.87,-0.54]},"legL":{"knee":[-2.66,-9.51],"ankle":[-6.02,-1.55],"toe":[-3.7,-0.57]},"armR":{"elbow":[6.42,-26.67],"hand":[10.31,-30.92]},"armL":{"elbow":[5.87,-25.58],"hand":[10.53,-28.97]}},
    {"hip":[0,-18.11],"lean":-0.08,"legR":{"knee":[2.23,-9.39],"ankle":[1.36,-0.79],"toe":[3.87,-0.54]},"legL":{"knee":[-2.66,-9.51],"ankle":[-6.02,-1.55],"toe":[-3.7,-0.57]},"armR":{"elbow":[-4.18,-33.91],"hand":[-5.09,-39.6]},"armL":{"elbow":[5.43,-29.07],"hand":[9.32,-33.31]}},
    {"hip":[0,-17.33],"lean":0.18,"legR":{"knee":[4.7,-9.65],"ankle":[3.67,-1.08],"toe":[6.17,-0.77]},"legL":{"knee":[-3.91,-9.22],"ankle":[-8.43,-1.86],"toe":[-6.28,-0.54]},"armR":{"elbow":[7.06,-31.52],"hand":[12.3,-33.92]},"armL":{"elbow":[6.9,-24.12],"hand":[12.58,-23.14]}},
    {"hip":[0,-17.33],"lean":0.32,"legR":{"knee":[4.7,-9.65],"ankle":[3.67,-1.08],"toe":[6.17,-0.77]},"legL":{"knee":[-3.91,-9.22],"ankle":[-8.43,-1.86],"toe":[-6.28,-0.54]},"armR":{"elbow":[7.51,-22.84],"hand":[13.06,-21.3]},"armL":{"elbow":[5.38,-21.68],"hand":[9.89,-18.09]}}],
  catchLow:[
    {"hip":[0,-18.15],"lean":0.3,"legR":{"knee":[3.09,-9.7],"ankle":[-0.28,-1.74],"toe":[2.04,-0.76]},"legL":{"knee":[-1.79,-9.33],"ankle":[-5.93,-1.75],"toe":[-3.72,-0.54]},"armR":{"elbow":[9.17,-26.49],"hand":[14.84,-27.51]},"armL":{"elbow":[8.95,-25.92],"hand":[14.66,-26.66]}}],
  reach:[
    {"hip":[0,-16.99],"lean":0.45,"legR":{"knee":[5.08,-9.56],"ankle":[2.53,-1.31],"toe":[4.94,-0.57]},"legL":{"knee":[-4.31,-9.09],"ankle":[-9.19,-1.96],"toe":[-7.11,-0.54]},"armR":{"elbow":[9.81,-30.24],"hand":[14.1,-34.08]},"armL":{"elbow":[10.42,-29.19],"hand":[15.08,-32.58]}}],
  leap:[
    {"hip":[0,-13.29],"lean":0.35,"legR":{"knee":[7.32,-8.05],"ankle":[0.55,-2.68],"toe":[2.12,-0.71]},"legL":{"knee":[6.13,-6.7],"ankle":[-1.57,-2.79],"toe":[-0.42,-0.54]},"armR":{"elbow":[5.68,-17.53],"hand":[8.93,-12.77]},"armL":{"elbow":[5.09,-17.38],"hand":[7.85,-12.32]}},
    {"hip":[0,-18.49],"lean":0.05,"legR":{"knee":[1.34,-9.59],"ankle":[0.48,-0.99],"toe":[2.99,-0.74]},"legL":{"knee":[-0.9,-9.53],"ankle":[-3.04,-1.16],"toe":[-0.59,-0.54]},"armR":{"elbow":[3.87,-34.51],"hand":[5.8,-39.94]},"armL":{"elbow":[4.85,-33.78],"hand":[7.32,-38.99]}},
    {"hip":[0,-18],"lean":0.1,"legR":{"knee":[7.05,-12.41],"ankle":[2.17,-5.27],"toe":[4.25,-3.85]},"legL":{"knee":[4.31,-10.1],"ankle":[-3.39,-6.18],"toe":[-2.24,-3.94]},"armR":{"elbow":[2.42,-34.74],"hand":[2.66,-40.49]},"armL":{"elbow":[3.31,-34.49],"hand":[4.12,-40.2]}},
    {"hip":[0,-15.56],"lean":0.25,"legR":{"knee":[6.46,-9.29],"ankle":[0.89,-2.68],"toe":[2.82,-1.06]},"legL":{"knee":[4.7,-7.88],"ankle":[-2.06,-2.51],"toe":[-0.5,-0.54]},"armR":{"elbow":[8.96,-26.16],"hand":[14.41,-28.02]},"armL":{"elbow":[8.88,-24.94],"hand":[14.59,-25.68]}}],
  wrap:[
    {"hip":[0,-16.68],"lean":0.95,"legR":{"knee":[6.46,-10.41],"ankle":[3.9,-2.16],"toe":[6.31,-1.41]},"legL":{"knee":[-3.91,-8.58],"ankle":[-9.8,-2.26],"toe":[-7.96,-0.54]},"armR":{"elbow":[15.01,-22.69],"hand":[17.47,-27.9]},"armL":{"elbow":[14.96,-22.08],"hand":[17.93,-27.02]}},
    {"hip":[0,-18.31],"lean":0.95,"legR":{"knee":[3.91,-10.21],"ankle":[-0.6,-2.85],"toe":[1.55,-1.53]},"legL":{"knee":[-1.34,-9.42],"ankle":[-5.1,-1.64],"toe":[-2.83,-0.54]},"armR":{"elbow":[15.01,-24.32],"hand":[17.47,-29.53]},"armL":{"elbow":[14.96,-23.71],"hand":[17.93,-28.65]}}],
  plant:[
    {"hip":[0,-16.7],"lean":0.15,"legR":{"knee":[6.13,-10.12],"ankle":[3.17,-2],"toe":[5.54,-1.14]},"legL":{"knee":[-5.45,-9.54],"ankle":[-8,-1.28],"toe":[-5.59,-0.54]},"armR":{"elbow":[7.58,-29.33],"hand":[13.34,-29.5]},"armL":{"elbow":[6.94,-24.05],"hand":[12.55,-25.36]}}],
  kneel:[
    {"hip":[0,-11.96],"lean":0.25,"legR":{"knee":[8.98,-11.32],"ankle":[8.98,-2.68],"toe":[11.5,-2.68]},"legL":{"knee":[2.23,-3.24],"ankle":[-6.41,-3.06],"toe":[-6.36,-0.54]},"armR":{"elbow":[7.64,-18.57],"hand":[10.89,-13.82]},"armL":{"elbow":[5.23,-16.74],"hand":[6.93,-11.24]}}],
  stumble:[
    {"hip":[0,-18],"lean":0.35,"legR":{"knee":[4.31,-10.1],"ankle":[-1.25,-3.49],"toe":[0.68,-1.87]},"legL":{"knee":[-3.91,-9.9],"ankle":[-8.06,-2.31],"toe":[-5.85,-1.11]},"armR":{"elbow":[9.66,-30.06],"hand":[15.11,-31.92]},"armL":{"elbow":[9.94,-28.87],"hand":[15.55,-30.18]}}],
  flail:[
    {"hip":[0,-18],"lean":-0.35,"legR":{"knee":[3.91,-9.9],"ankle":[3.05,-1.3],"toe":[5.56,-1.05]},"legL":{"knee":[0.9,-9.04],"ankle":[-1.24,-0.67],"toe":[1.2,-0.05]},"armR":{"elbow":[-5.68,-33.94],"hand":[-8.73,-38.82]},"armL":{"elbow":[-3.89,-34.32],"hand":[-5.91,-39.71]}},
    {"hip":[0,-18],"lean":-0.35,"legR":{"knee":[1.79,-9.18],"ankle":[-1.58,-1.22],"toe":[0.74,-0.24]},"legL":{"knee":[4.31,-10.1],"ankle":[3.45,-1.5],"toe":[5.96,-1.25]},"armR":{"elbow":[-4.5,-34.25],"hand":[-7.05,-39.42]},"armL":{"elbow":[-6.24,-33.7],"hand":[-9.77,-38.25]}}],
  truck:[
    {"hip":[0,-16.48],"lean":0.8,"legR":{"knee":[6.13,-9.89],"ankle":[2.77,-1.93],"toe":[5.09,-0.95]},"legL":{"knee":[-4.31,-8.58],"ankle":[-10.2,-2.26],"toe":[-8.36,-0.54]},"armR":{"elbow":[13.68,-21.94],"hand":[18.53,-18.83]},"armL":{"elbow":[9.97,-18.12],"hand":[15.21,-20.52]}},
    {"hip":[0,-18.15],"lean":0.8,"legR":{"knee":[3.5,-9.86],"ankle":[-1.37,-2.73],"toe":[0.71,-1.31]},"legL":{"knee":[-1.79,-9.33],"ankle":[-5.93,-1.75],"toe":[-3.72,-0.54]},"armR":{"elbow":[13.68,-23.62],"hand":[18.53,-20.5]},"armL":{"elbow":[9.97,-19.8],"hand":[15.21,-22.19]}}],
  stiff:[
    {"hip":[0,-17.43],"lean":0.22,"legR":{"knee":[5.08,-10.01],"ankle":[0.57,-2.64],"toe":[2.71,-1.32]},"legL":{"knee":[-3.91,-9.33],"ankle":[-8.06,-1.75],"toe":[-5.85,-0.54]},"armR":{"elbow":[8.12,-25.43],"hand":[11.57,-30.05]},"armL":{"elbow":[4.63,-22.19],"hand":[9.74,-24.84]}},
    {"hip":[0,-17.43],"lean":0.22,"legR":{"knee":[5.08,-10.01],"ankle":[0.57,-2.64],"toe":[2.71,-1.32]},"legL":{"knee":[-3.91,-9.33],"ankle":[-8.06,-1.75],"toe":[-5.85,-0.54]},"armR":{"elbow":[8.65,-27.93],"hand":[14.41,-27.93]},"armL":{"elbow":[4.63,-22.19],"hand":[9.74,-24.84]}}],
  hurdle:[
    {"hip":[0,-15.51],"lean":0.35,"legR":{"knee":[7.32,-10.28],"ankle":[5.6,-1.81],"toe":[8.07,-1.31]},"legL":{"knee":[-4.31,-7.62],"ankle":[-11.34,-2.59],"toe":[-9.88,-0.54]},"armR":{"elbow":[9.66,-27.58],"hand":[15.27,-28.88]},"armL":{"elbow":[6.26,-19.96],"hand":[11.97,-20.7]}},
    {"hip":[0,-18],"lean":0.25,"legR":{"knee":[8.93,-16.92],"ankle":[17.36,-15.02],"toe":[17.92,-17.48]},"legL":{"knee":[-7.05,-12.41],"ankle":[-15.62,-13.52],"toe":[-15.94,-11.02]},"armR":{"elbow":[7.2,-32.72],"hand":[11.86,-36.11]},"armL":{"elbow":[5.23,-22.78],"hand":[10.94,-23.52]}},
    {"hip":[0,-17.84],"lean":0.3,"legR":{"knee":[4.7,-10.17],"ankle":[0.56,-2.59],"toe":[2.77,-1.38]},"legL":{"knee":[-1.34,-8.94],"ankle":[-6.57,-2.07],"toe":[-4.57,-0.54]},"armR":{"elbow":[9.43,-28.9],"hand":[15.19,-29.06]},"armL":{"elbow":[6.3,-22.74],"hand":[12.06,-22.9]}}],
  oneHand:[
    {"hip":[0,-17.43],"lean":0.3,"legR":{"knee":[4.31,-9.54],"ankle":[0.56,-1.76],"toe":[2.83,-0.66]},"legL":{"knee":[-3.91,-9.33],"ankle":[-8.06,-1.75],"toe":[-5.85,-0.54]},"armR":{"elbow":[4.53,-33.71],"hand":[4.77,-39.46]},"armL":{"elbow":[5.17,-21.85],"hand":[10.02,-18.74]}}],
  tiptoe:[
    {"hip":[0,-18.52],"lean":-0.05,"legR":{"knee":[0.54,-9.54],"ankle":[-1.6,-1.17],"toe":[0.84,-0.54]},"legL":{"knee":[-0.54,-9.54],"ankle":[-3.09,-1.28],"toe":[-0.69,-0.54]},"armR":{"elbow":[1.98,-34.97],"hand":[3.07,-40.63]},"armL":{"elbow":[3.05,-34.4],"hand":[4.71,-39.91]}}],
  flex:[
    {"hip":[0,-18.41],"lean":0,"legR":{"knee":[1.34,-9.51],"ankle":[0.48,-0.91],"toe":[2.99,-0.66]},"legL":{"knee":[-1.34,-9.51],"ankle":[-3.06,-1.04],"toe":[-0.59,-0.54]},"armR":{"elbow":[6.3,-29.39],"hand":[4.83,-34.95]},"armL":{"elbow":[6.28,-28.77],"hand":[5.38,-34.46]}},
    {"hip":[0,-18.41],"lean":0,"legR":{"knee":[1.34,-9.51],"ankle":[0.48,-0.91],"toe":[2.99,-0.66]},"legL":{"knee":[-1.34,-9.51],"ankle":[-3.06,-1.04],"toe":[-0.59,-0.54]},"armR":{"elbow":[6.25,-30],"hand":[3.7,-35.16]},"armL":{"elbow":[6.3,-29.39],"hand":[4.28,-34.78]}}],
  drag:[
    {"hip":[0,-18.15],"lean":-0.25,"legR":{"knee":[4.7,-10.48],"ankle":[2.15,-2.22],"toe":[4.56,-1.48]},"legL":{"knee":[-1.79,-9.33],"ankle":[-5.93,-1.75],"toe":[-3.72,-0.54]},"armR":{"elbow":[2.62,-32.01],"hand":[7.86,-34.41]},"armL":{"elbow":[3.19,-30.93],"hand":[8.64,-32.79]}}],
  bow:[
    {"hip":[0,-18.36],"lean":0.95,"legR":{"knee":[0.9,-9.4],"ankle":[0.04,-0.81],"toe":[2.54,-0.56]},"legL":{"knee":[-1.79,-9.54],"ankle":[-4.34,-1.28],"toe":[-1.93,-0.54]},"armR":{"elbow":[13.68,-20.69],"hand":[15.93,-15.39]},"armL":{"elbow":[12.83,-19.81],"hand":[14.53,-14.31]}}],
  wings:[
    {"hip":[0,-18.41],"lean":0,"legR":{"knee":[1.34,-9.51],"ankle":[0.48,-0.91],"toe":[2.99,-0.66]},"legL":{"knee":[-1.34,-9.51],"ankle":[-3.06,-1.04],"toe":[-0.59,-0.54]},"armR":{"elbow":[6.14,-30.6],"hand":[11.9,-30.77]},"armL":{"elbow":[6.25,-30],"hand":[11.99,-29.59]}},
    {"hip":[0,-18.41],"lean":0,"legR":{"knee":[1.34,-9.51],"ankle":[0.48,-0.91],"toe":[2.99,-0.66]},"legL":{"knee":[-1.34,-9.51],"ankle":[-3.06,-1.04],"toe":[-0.59,-0.54]},"armR":{"elbow":[4.74,-33.28],"hand":[9.72,-36.19]},"armL":{"elbow":[5.13,-32.81],"hand":[10.37,-35.21]}}],
  celebrate:[
    {"hip":[0,-18.41],"lean":-0.1,"legR":{"knee":[1.34,-9.51],"ankle":[0.48,-0.91],"toe":[2.99,-0.66]},"legL":{"knee":[-1.34,-9.51],"ankle":[-3.06,-1.04],"toe":[-0.59,-0.54]},"armR":{"elbow":[-0.04,-35.23],"hand":[0.2,-40.99]},"armL":{"elbow":[1.15,-34.94],"hand":[1.96,-40.64]}},
    {"hip":[0,-18],"lean":-0.1,"legR":{"knee":[7.05,-12.41],"ankle":[2.91,-4.82],"toe":[5.12,-3.62]},"legL":{"knee":[3.5,-9.71],"ankle":[-4.55,-6.58],"toe":[-3.63,-4.23]},"armR":{"elbow":[-0.04,-34.82],"hand":[0.2,-40.58]},"armL":{"elbow":[1.15,-34.53],"hand":[1.96,-40.23]}}],
  dive:[
    {"hip":[0,-10.8],"lean":1.1,"legR":{"knee":[-3.5,-2.51],"ankle":[-10.27,2.86],"toe":[-8.71,4.83]},"legL":{"knee":[-7.05,-5.21],"ankle":[-15.38,-2.89],"toe":[-14.7,-0.47]},"armR":{"elbow":[15.27,-18.09],"hand":[20.51,-20.48]},"armL":{"elbow":[15.5,-17.52],"hand":[20.95,-19.38]}},
    {"hip":[0,-5.76],"lean":1.45,"legR":{"knee":[-8.39,-2.5],"ankle":[-17.02,-2.75],"toe":[-17.1,-0.23]},"legL":{"knee":[-8.87,-4.23],"ankle":[-17.28,-6.19],"toe":[-17.86,-3.74]},"armR":{"elbow":[14.88,-11.4],"hand":[19.17,-15.23]},"armL":{"elbow":[15.31,-10.96],"hand":[19.96,-14.35]}},
    {"hip":[0,-3.24],"lean":1.55,"legR":{"knee":[-8.67,-0.83],"ankle":[-15.11,-6.59],"toe":[-16.79,-4.71]},"legL":{"knee":[-8.98,-2.6],"ankle":[-16.83,-6.2],"toe":[-17.88,-3.91]},"armR":{"elbow":[14.94,-7.8],"hand":[19.59,-11.19]},"armL":{"elbow":[15.37,-7.36],"hand":[20.34,-10.27]}}],
  down:[
    {"hip":[0,-3.24],"lean":1.55,"legR":{"knee":[-8.67,-0.83],"ankle":[-16.13,-5.19],"toe":[-17.4,-3.02]},"legL":{"knee":[-8.98,-2.6],"ankle":[-15.96,-7.69],"toe":[-17.45,-5.65]},"armR":{"elbow":[14.94,-7.8],"hand":[20.17,-10.19]},"armL":{"elbow":[15.37,-7.36],"hand":[20.34,-10.27]}},
    {"hip":[0,-3.24],"lean":1.55,"legR":{"knee":[-8.78,-1.27],"ankle":[-13.6,-8.44],"toe":[-15.69,-7.04]},"legL":{"knee":[-9,-3.05],"ankle":[-16.85,-6.65],"toe":[-17.9,-4.36]},"armR":{"elbow":[15.92,-6.63],"hand":[21.68,-6.51]},"armL":{"elbow":[14.7,-8],"hand":[19.19,-11.62]}}],
  downB:[
    {"hip":[0,-5.04],"lean":-1.45,"legR":{"knee":[6.08,-11.68],"ankle":[14.13,-8.55],"toe":[15.05,-10.89]},"legL":{"knee":[8.18,-8.79],"ankle":[14.95,-3.41],"toe":[16.52,-5.39]},"armR":{"elbow":[-8.65,-12.29],"hand":[-8.41,-18.04]},"armL":{"elbow":[-9.84,-12.58],"hand":[-10.17,-18.33]}},
    {"hip":[0,-3.24],"lean":-1.5,"legR":{"knee":[7.99,-7.39],"ankle":[14.18,-1.37],"toe":[15.94,-3.18]},"legL":{"knee":[8.87,-1.71],"ankle":[11.42,6.54],"toe":[13.83,5.8]},"armR":{"elbow":[-8.38,1.45],"hand":[-3.72,-1.94]},"armL":{"elbow":[-7.1,-9.09],"hand":[-5.17,-14.51]}}],
  fallF:[
    {"hip":[0,-14.4],"lean":0.8,"legR":{"knee":[2.66,-5.8],"ankle":[-0.7,2.16],"toe":[1.62,3.14]},"legL":{"knee":[-5.08,-6.97],"ankle":[-13.13,-3.84],"toe":[-12.22,-1.49]},"armR":{"elbow":[10.81,-16.42],"hand":[14.7,-20.67]},"armL":{"elbow":[13.99,-21.97],"hand":[19.74,-21.57]}},
    {"hip":[0,-8.64],"lean":1.2,"legR":{"knee":[-1.79,0.18],"ankle":[-8.56,5.55],"toe":[-6.99,7.53]},"legL":{"knee":[-4.31,-0.74],"ankle":[-12.64,1.57],"toe":[-11.97,4]},"armR":{"elbow":[15.7,-14.93],"hand":[20.93,-17.33]},"armL":{"elbow":[15.08,-15.99],"hand":[20.05,-18.9]}},
    {"hip":[0,-4.32],"lean":1.5,"legR":{"knee":[-8.39,-1.06],"ankle":[-16.24,-4.65],"toe":[-17.29,-2.36]},"legL":{"knee":[-8.87,-2.79],"ankle":[-16.33,-7.15],"toe":[-17.6,-4.98]},"armR":{"elbow":[14.92,-9.42],"hand":[20.16,-11.81]},"armL":{"elbow":[15.35,-8.98],"hand":[20.32,-11.89]}}],
  fallB:[
    {"hip":[0,-16.56],"lean":-0.55,"legR":{"knee":[4.31,-8.66],"ankle":[3.45,-0.06],"toe":[5.96,0.19]},"legL":{"knee":[1.79,-7.74],"ankle":[-0.77,0.51],"toe":[1.64,1.26]},"armR":{"elbow":[-1.83,-30.76],"hand":[-1.02,-36.47]},"armL":{"elbow":[-4.03,-31.8],"hand":[-4.94,-37.49]}},
    {"hip":[0,-14.4],"lean":-1,"legR":{"knee":[8.87,-12.87],"ankle":[14.44,-6.26],"toe":[16.36,-7.89]},"legL":{"knee":[8.02,-10.32],"ankle":[11.39,-2.36],"toe":[13.71,-3.34]},"armR":{"elbow":[-7.53,-26.33],"hand":[-7.86,-32.08]},"armL":{"elbow":[-9.35,-26.5],"hand":[-10.82,-32.07]}},
    {"hip":[0,-5.76],"lean":-1.4,"legR":{"knee":[8.52,-8.67],"ankle":[14.71,-2.65],"toe":[16.47,-4.46]},"legL":{"knee":[8.98,-5.12],"ankle":[13.12,2.46],"toe":[15.33,1.25]},"armR":{"elbow":[-9.15,-13.72],"hand":[-9.48,-19.47]},"armL":{"elbow":[-10.36,-13.89],"hand":[-11.27,-19.58]}}],
  slip:[
    {"hip":[0,-15.12],"lean":-0.35,"legR":{"knee":[8.78,-13.15],"ankle":[15.81,-8.12],"toe":[17.28,-10.17]},"legL":{"knee":[6.76,-9.18],"ankle":[10.52,-1.4],"toe":[12.79,-2.5]},"armR":{"elbow":[-5.68,-31.06],"hand":[-9.21,-35.61]},"armL":{"elbow":[-2.07,-31.27],"hand":[-2.41,-37.02]}},
    {"hip":[0,-10.08],"lean":-1.15,"legR":{"knee":[7.99,-14.23],"ankle":[16.56,-13.19],"toe":[16.87,-15.69]},"legL":{"knee":[8.92,-11.24],"ankle":[16.42,-6.94],"toe":[17.67,-9.13]},"armR":{"elbow":[-13.03,-19.85],"hand":[-17.39,-23.61]},"armL":{"elbow":[-10.75,-20.7],"hand":[-13.3,-25.86]}},
    {"hip":[0,-4.32],"lean":-1.45,"legR":{"knee":[6.4,-10.64],"ankle":[14.29,-7.12],"toe":[15.32,-9.42]},"legL":{"knee":[8.52,-7.23],"ankle":[14.71,-1.21],"toe":[16.47,-3.02]},"armR":{"elbow":[-4.8,-4.16],"hand":[0.17,-7.07]},"armL":{"elbow":[-7.54,-11.04],"hand":[-6.17,-16.64]}}],
};

/* ─── states3.js ─── */
/* ═══ EVERY OTHER STATE, IN THE ROUND ═══
   The game's other poses, each frame its own drawing: the side-on marks written down from the old sprites
   (states-data.js), given their depth here, his right side out toward +z, so each one turns to every view. Where an old
   pose was wrong or stiff it is redrawn here as numbers (the three-point stance's hand now reaches the ground, the
   celebrations open out to the sides where the camera can see them). Anything that holds the ball has it painted in. */
(function(G){
'use strict';
const D=G.STATES_DATA, R3=G.RUN3, on=R3.onTrunk;
const cp=o=>JSON.parse(JSON.stringify(o));
const base=(st,i)=>cp(D[st][Math.min(i,D[st].length-1)]);
/* depth onto marks: kR aR tR (knee, ankle, toe), eR hR (elbow, hand), the same with L */
function Z(F,z){ const s=(o,k,v)=>{ if(v!=null&&o&&o[k]) o[k]=[o[k][0],o[k][1],v]; };
  s(F.legR,'knee',z.kR); s(F.legR,'ankle',z.aR); s(F.legR,'toe',z.tR); s(F.legL,'knee',z.kL); s(F.legL,'ankle',z.aL); s(F.legL,'toe',z.tL);
  s(F.armR,'elbow',z.eR); s(F.armR,'hand',z.hR); s(F.armL,'elbow',z.eL); s(F.armL,'hand',z.hL); return F; }
/* the same depth both sides, his left the mirror of his right */
const sym=(k,a,t,e,h)=>({kR:k,aR:a,tR:t,kL:k==null?k:-k,aL:a==null?a:-a,tL:t==null?t:-t,eR:e,hR:h,eL:e==null?e:-e,hL:h==null?h:-h});
const mix=(a,b)=>Object.assign({},a,b);
/* a two-part limb's middle joint from its ends: bend 1 puts it forward (a knee), -1 back (an elbow) */
function ik(A,C,l1,l2,bend){ const dx=C[0]-A[0], dy=C[1]-A[1], d=Math.max(.01,Math.min(l1+l2-.01,Math.hypot(dx,dy))), a=Math.atan2(dy,dx);
  const c=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d)))), t=a-bend*c; return [A[0]+Math.cos(t)*l1,A[1]+Math.sin(t)*l1]; }
const THIGH=9.0, SHIN=8.6, UPPER=6.0, FORE=5.5;
/* where his shoulder is side on (for reaching a hand to a spot) */
const shoulder=F=>on(F,.18,10.8,0);
/* the ball held in his right arm like the carry */
function tuck(F){ F.armR={elbow:on(F,-1.6,5.2,5.4), hand:on(F,3.6,7.0,3.6), sleeve:.5};
  F.ball={a:on(F,-.6,7.2,4.4), b:on(F,4.4,8.4,3.6), hh:1.95, hand:'R', flank:3.0}; return F; }

const S={};
const one=f=>({frames:()=>[f()]});
const many=(n,f)=>({frames:()=>Array.from({length:n},(_,i)=>f(i))});

/* the two-point stance: feet a little wider than his hips, hands just above the knees */
S.stance=one(()=>Z(base('stance',0),{kR:3.6,aR:3.4,tR:3.6,kL:-3.6,aL:-3.4,tL:-3.6,eR:6.0,hR:3.6,eL:-6.0,hL:-3.6}));
/* the three-point stance, redrawn: back flat and a touch nose down, the down hand straight under his right shoulder on
   the grass, the other forearm resting on his left thigh, head up looking at the man across from him */
S.stance3=one(()=>{ const F=base('stance3',0); F.hip=[0,-12.4]; F.lean=1.42;
  const H=F.hip, aR=[5.2,-2.3], tR=[7.6,-.6], aL=[1.0,-2.0], tL=[3.4,-.5];
  F.legR={knee:[...ik(H,aR,THIGH,SHIN,1),3.9],ankle:[...aR,4.1],toe:[...tR,4.1]};
  F.legL={knee:[...ik(H,aL,THIGH,SHIN,1),-3.9],ankle:[...aL,-4.0],toe:[...tL,-4.0]};
  const Sh=shoulder(F), hR=[Sh[0]+1.2,-1.75];
  F.armR={elbow:[...ik(Sh,hR,UPPER,FORE,-1),4.6],hand:[...hR,3.4]};
  const kL=F.legL.knee, hL=[kL[0]+1.4,kL[1]-1.6];
  F.armL={elbow:[...ik(Sh,hL,UPPER,FORE,-1),-6.0],hand:[...hL,-4.2]};
  F.head=[Sh[0]+4.6,Sh[1]-2.6]; return F; });
/* blocking: hands punching into his man's chest, elbows in */
S.block=many(2,i=>Z(base('block',i),sym(3.6,3.8,3.9,4.8,2.8)));
/* the throw: ball at his chest in both hands; cocked behind his ear (shoulders turned away, the left arm pointing the
   way); let go with the shoulders coming round; and the follow through across his body */
S.throw=many(4,i=>{ const F=base('throw',i);
  if(i===0){ Z(F,{kR:3.0,aR:3.3,tR:3.4,kL:-3.0,aL:-3.3,tL:-3.4});
    F.armR={elbow:on(F,1.6,5.6,5.4),hand:on(F,5.0,8.0,1.4)}; F.armL={elbow:on(F,1.4,5.4,-5.4),hand:on(F,5.0,7.6,-1.2)};
    F.ball={a:on(F,3.3,7.4,.4),b:on(F,7.3,9.4,0),hh:1.95,hand:'both'}; }
  if(i===1){ Z(F,{kR:3.0,aR:3.3,tR:3.4,kL:-3.0,aL:-3.3,tL:-3.4,eR:6.6,hR:5.0,eL:-3.0,hL:-1.6}); F.tw=-2.0;
    const h=F.armR.hand; F.ball={a:[h[0]-1.6,h[1]+.9,5.2],b:[h[0]+2.3,h[1]-1.0,4.6],hh:1.95,hand:'R'}; }
  if(i===2){ Z(F,{kR:3.2,aR:3.6,tR:3.6,kL:-3.4,aL:-3.8,tL:-3.8,eR:4.5,hR:2.5,eL:-6.0,hL:-4.5}); F.tw=1.0; }
  if(i===3){ Z(F,{kR:3.2,aR:3.6,tR:3.6,kL:-3.4,aL:-3.8,tL:-3.8,eR:1.5,hR:-2.0,eL:-6.2,hL:-5.0}); F.tw=2.5; }
  return F; });
/* hands together in front for a ball at his numbers */
S.catchLow=one(()=>Z(base('catchLow',0),sym(3.0,3.2,3.3,4.5,1.2)));
/* reaching up and out to his right for a ball thrown wide, his body leaning into it */
S.reach=one(()=>{ const F=Z(base('reach',0),{kR:3.4,aR:3.6,tR:3.8,kL:-2.6,aL:-2.8,tL:-2.8,eR:7.0,hR:8.6,eL:2.0,hL:5.2}); F.roll=.16; return F; });
/* up for the ball: crouch, arms swung up, at the top, and down to land */
S.leap=many(4,i=>Z(base('leap',i),[sym(3.2,3.0,3.2,5.8,4.6),sym(2.6,2.4,2.4,4.4,2.8),sym(2.6,2.6,2.6,4.0,2.2),sym(3.0,3.2,3.2,5.0,3.0)][i]));
/* the wrap: arms round the man, hands meeting at his back */
S.wrap=many(2,i=>Z(base('wrap',i),sym(3.4,3.6,3.6,6.0,1.5)));
/* the cut: right foot planted wide, his body leaning off it to the left, arms out for balance */
S.plant=one(()=>{ const F=Z(base('plant',0),{kR:4.6,aR:6.3,tR:6.7,kL:-2.0,aL:-2.2,tL:-2.2,eR:6.6,hR:6.0,eL:-6.4,hL:-4.0}); F.roll=-.24; return F; });
/* (12-30) THE CUT IN THREE: he sinks, the outside foot goes out wide with the body leaning off it, and he pushes off it, low, into the new way. cutB from behind and in front (the right foot; the left one is the same picture turned over),
   cutQ turned halfway (right foot, then left), cutS from the side, where the foot he brakes on is out in front of him: the one nearer to us, then the further one. v6-stance.js says who and when; S.plant above stays the runner's own */
{ const A=(x,y,z,px,py,pz)=>({h3:[x,y,z],p:[px,py,pz]}), leg=(x,y,tx,ty,...z)=>({a:[x,y],toe:[tx,ty],z});
  const over=K=>{ const m=a=>A(a.h3[0],a.h3[1],-a.h3[2],a.p[0],a.p[1],-a.p[2]), l=g=>({...g,z:g.z.map(v=>-v)}); return {...K,R:l(K.L),L:l(K.R),aR:m(K.aL),aL:m(K.aR),roll:-(K.roll||0),tw:-(K.tw||0)}; };
  const sink={hip:[-.6,-15.3],lean:.2,roll:-.05,tw:-.8,R:leg(3.8,13.7,2.4,.3,3.4,4.8,5.2),L:leg(-4.6,12.6,1.9,1.7,-2.6,-2.4,-2.4),aR:A(-2.6,6.6,2,-1,.2,.6),aL:A(4.8,5,.8,-.6,1,-.7)};
  const wide={hip:[-1,-14.4],lean:.14,roll:-.22,tw:-1.4,R:leg(2.4,12.9,2.4,.6,4.8,8.8,9.8),L:leg(-3.6,11,1.6,2,-2.4,-1.4,-1.4),aR:A(-.2,6.6,4.8,-.9,.3,.8),aL:A(4,5,-3.2,-.7,.8,-.9)};
  const push={hip:[.8,-16.4],lean:.34,roll:-.1,tw:1.2,R:leg(-7.4,13.6,1.6,2.1,3.6,6.4,6.8),L:leg(4.8,9.8,2.4,.3,-2.8,-3.2,-3.4),aR:A(5,3.4,.6,-.6,1,.6),aL:A(-3.4,6.4,-1,-1,.1,-.5)};
  const nr=[2.5,2.6,2.6], fr=[-2.5,-2.6,-2.6], heel={hip:[-1.4,-15.6],lean:.1,tw:-.6,aR:A(-2.8,6.6,1.6,-1,.2,.6),aL:A(5,4.6,.6,-.6,1,-.7)}, sit={hip:[-2.4,-14.2],lean:0,tw:-1,aR:A(1,7.6,2.6,-1,.3,.8),aL:A(5.2,5.4,-1.8,-.7,.8,-.9)};
  const near=[{...heel,R:leg(7,14.2,2.5,-.5,...nr),L:leg(-3.8,12.6,1.9,1.7,...fr)},{...sit,R:leg(8.2,14.4,2.5,.5,...nr),L:leg(-1,11.4,1.8,1.8,...fr)}], far=[{...heel,R:leg(7,13.6,2.5,-.4,...nr),L:leg(-3.8,13,1.9,1.7,...fr)},{...sit,R:leg(8.4,12,2.5,.3,...nr),L:leg(-.6,13,2,1.4,...fr)}];
  const set=L=>({frames:()=>L.map(k=>G.FLUID3.seq([{t:0,...k}],{fps:1}).frames[0])}), one=[sink,wide,push];
  S.cutB=set(one); S.cutQ=set([...one,...one.map(over)]); S.cutS=set([...near,push,...far.map(over),over(push)]); }
/* down on one knee: right foot planted, left knee on the grass */
S.kneel=one(()=>Z(base('kneel',0),{kR:2.8,aR:3.0,tR:3.0,kL:-2.6,aL:-2.4,tL:-2.4,eR:5.8,hR:3.2,eL:-5.6,hL:-3.4}));
/* tripping forward, arms thrown out */
S.stumble=one(()=>Z(base('stumble',0),sym(3.0,3.2,3.2,6.4,5.4)));
/* knocked back, arms everywhere */
S.flail=many(2,i=>Z(base('flail',i),i?{kR:2.8,aR:3.0,tR:3.0,kL:-3.4,aL:-3.6,tL:-3.6,eR:7.4,hR:6.2,eL:-8.0,hL:-6.4}:{kR:3.4,aR:3.6,tR:3.6,kL:-2.8,aL:-3.0,tL:-3.0,eR:8.0,hR:6.4,eL:-7.4,hL:-6.2}));
/* the carrier's moves, ball tucked in his right arm all the way: the truck leads with his left forearm, the stiff arm
   locks his left arm out at the tackler, the hurdle throws it out for balance */
S.truck=many(2,i=>{ const F=base('truck',i), aN=F.armR; tuck(Z(F,sym(3.2,3.4,3.4)));
  F.armL={elbow:[aN.elbow[0]-1.2,aN.elbow[1]+1.0,-2.6],hand:[aN.hand[0]-1.6,aN.hand[1]-2.4,-.4]}; return F; });
S.stiff=many(2,i=>{ const F=base('stiff',i), aN=F.armR; tuck(Z(F,sym(3.0,3.2,3.2)));
  F.armL={elbow:[aN.elbow[0],aN.elbow[1],-4.6],hand:[aN.hand[0],aN.hand[1],-3.4]}; return F; });
S.hurdle=many(3,i=>{ const F=base('hurdle',i), aN=F.armR; tuck(Z(F,sym(2.6,2.6,2.6)));
  F.armL={elbow:[aN.elbow[0]-1,aN.elbow[1],-7.0],hand:[aN.hand[0]-1.5,aN.hand[1]+1,-8.0]}; return F; });
/* the one-handed grab: right hand up high, the left down for balance */
S.oneHand=one(()=>Z(base('oneHand',0),{kR:3.0,aR:3.2,tR:3.2,kL:-3.0,aL:-3.2,tL:-3.2,eR:4.6,hR:3.4,eL:-6.2,hL:-4.8}));
/* up on his toes at the sideline, feet together, hands high */
S.tiptoe=one(()=>Z(base('tiptoe',0),sym(1.8,1.4,1.4,4.4,2.5)));
/* dragging his toes in bounds, hands up on the ball */
S.drag=one(()=>Z(base('drag',0),sym(2.6,2.4,2.4,4.6,1.6)));
/* the bow: bent at the waist, arms down in front */
S.bow=one(()=>Z(base('bow',0),sym(3.0,3.2,3.2,5.0,2.6)));
/* celebrations, opened out to the sides where the camera (in front of him) sees them */
S.flex=many(2,i=>{ const F=Z(base('flex',i),sym(3.6,3.8,4.0)), up=i?.6:0;
  F.armR={elbow:[1.0,-29.0-up,9.6],hand:[.6,-35.0-up,7.2]}; F.armL={elbow:[1.0,-29.0-up,-9.6],hand:[.6,-35.0-up,-7.2]}; return F; });
S.wings=many(2,i=>{ const F=Z(base('wings',i),sym(3.4,3.6,3.8)), s=i?-1:1;
  F.armR={elbow:[.6,-29.6-s*1.2,10.4],hand:[.8,-29.6-s*3.8,15.2]}; F.armL={elbow:[.6,-29.6+s*1.2,-10.4],hand:[.8,-29.6+s*3.8,-15.2]}; F.roll=-s*.1; return F; });
S.celebrate=many(2,i=>{ const F=Z(base('celebrate',i),sym(3.0,3.0,3.0));
  if(i===0){ F.armR={elbow:[.6,-34.4,8.6],hand:[.9,-38.8,11.2]}; F.armL={elbow:[.6,-34.4,-8.6],hand:[.9,-38.8,-11.2]}; }
  else { F.armR={elbow:[.4,-35.0,6.4],hand:[.3,-40.8,5.0]}; F.armL={elbow:[.4,-35.0,-6.4],hand:[.3,-40.8,-5.0]}; }
  return F; });
/* going down and lying there: the old poses, given their depth (the views turn a lying man to a slant) */
const LYZ={kR:2.5,aR:2.6,tR:2.6,kL:-2.5,aL:-2.6,tL:-2.6,eR:5.6,hR:4.2,eL:-5.6,hL:-4.2};
for(const st of ['dive','down','downB','fallF','fallB','slip']) S[st]=many(D[st].length,i=>{ const F=Z(base(st,i),LYZ); F.lie=1; return F; });
/* the catch: the run's legs under three arm phases, reaching up, at his face, and tucking it away */
S.catch={frames:()=>{ const run=R3.run(), out=[]; for(let st=0;st<3;st++) for(let k=0;k<10;k++){ const F=cp(run[k]);
    if(st===0){ F.armR={elbow:on(F,3.4,10.6,5.0),hand:on(F,6.4,15.4,2.8)}; F.armL={elbow:on(F,3.4,10.4,-5.0),hand:on(F,6.4,15.2,-2.8)}; }
    else if(st===1){ F.armR={elbow:on(F,2.6,8.2,4.9),hand:on(F,5.4,12.4,1.8)}; F.armL={elbow:on(F,2.6,8.0,-4.9),hand:on(F,5.4,12.2,-1.8)}; }
    else { F.armR={elbow:on(F,-1.6,5.2,5.4),hand:on(F,3.6,7.0,3.6)}; F.armL={elbow:on(F,1.6,5.8,-4.6),hand:on(F,4.4,8.6,1.6)}; }
    F.tw=(F.tw||0)*.4; out.push(F); } return out; }};
/* the throw as the man with the ball does it: the same frames with the ball painted in his hands at his chest and cocked
   behind his ear (the plain throw is for the celebrations that borrow it, with nothing in his hands) */
const T0=S.throw.frames; S.throwB={frames:()=>T0()};
S.throw={frames:()=>T0().map(F=>{ const G2=cp(F); delete G2.ball; return G2; })};
G.STATES3=S;
})(window);

/* ─── fluid3.js ─── */
/* ═══ LOOSER, LIVELIER FRAMES ═══ (12-06, second pass)
   The first pass gave the falls, the dives and the catches two to four drawings each and held them, so a man skated on a
   frozen reach and dropped to the grass in jumps. This file draws those moments again as runs of in-between frames, read
   off a smooth path through a handful of key poses:
     every limb travels on an arc (its hand or foot swings round the shoulder or hip at the length of the limb, so arms
     and legs never shrink between poses), a body accelerates as it falls and is still moving fast when it lands (a key
     marked hit), the hands and feet keep moving a beat after the body stops, and each fall ends in a bounce and a settle.
   The catches keep his legs running underneath (the run's own ten drawings, so he doesn't skate) while the arms rise
   through stages, and he plants his feet when he's barely moving.
   It replaces states in STATES3 (states3.js stays as approved, for going back): dive, down, downB, fallF, fallB, slip,
   reach, catchLow, oneHand, leap, and adds getup (and getupS, getting up from the last drawing of a tackle scene).
   painted-wire.js picks the frames by time (paintedFrame).
   Marks are sprite pixels, feet on 0, x forward, y down, z to his right, as in states3.js. */
(function(G){
'use strict';
const S3=G.STATES3, R3=G.RUN3, D=G.STATES_DATA, on=R3.onTrunk;
const THIGH=9.0, SHIN=8.6, UPPER=6.0, FORE=5.5, FOOT=2.5, LEGMAX=(THIGH+SHIN)*.995, ARMMAX=(UPPER+FORE)*.995;
const cp=o=>JSON.parse(JSON.stringify(o));
function ik(A,C,l1,l2,bend){ const dx=C[0]-A[0], dy=C[1]-A[1], d=Math.max(.01,Math.min(l1+l2-.01,Math.hypot(dx,dy))), a=Math.atan2(dy,dx);
  const c=Math.acos(Math.max(-1,Math.min(1,(l1*l1+d*d-l2*l2)/(2*l1*d)))), t=a-bend*c; return [A[0]+Math.cos(t)*l1,A[1]+Math.sin(t)*l1]; }
const shoulder=F=>on(F,.18,10.8,0);
const unwrap=(prev,a)=>{ while(a-prev>Math.PI) a-=2*Math.PI; while(a-prev<-Math.PI) a+=2*Math.PI; return a; };

/* ── a smooth path through the keys, one number at a time ──
   Monotone cubic: it passes through every key, never overshoots between two, and keeps moving through a key instead of
   stopping at it (the old one-ease-per-step stopped dead at every pose). It starts and ends at rest. At a key marked hit
   the body arrives still moving fast and leaves gently: a landing, not a pose. */
function path(ts,vs,hits){ const n=ts.length; if(n===1) return ()=>vs[0];
  const d=[], mL=new Array(n).fill(0), mR=new Array(n).fill(0);
  for(let i=0;i<n-1;i++) d.push((vs[i+1]-vs[i])/Math.max(1e-6,ts[i+1]-ts[i]));
  for(let i=1;i<n-1;i++){ const a=d[i-1], b=d[i];
    if(hits&&hits[i]){ mL[i]=a*1.45; mR[i]=b*.5; continue; }
    if(a*b<=0) continue;
    const h0=ts[i]-ts[i-1], h1=ts[i+1]-ts[i], w1=2*h1+h0, w2=h1+2*h0; mL[i]=mR[i]=(w1+w2)/(w1/a+w2/b); }
  return t=>{ if(t<=ts[0]) return vs[0]; if(t>=ts[n-1]) return vs[n-1]; let i=0; while(i<n-2&&t>ts[i+1]) i++;
    const h=ts[i+1]-ts[i], s=(t-ts[i])/h, s2=s*s, s3=s2*s;
    return (2*s3-3*s2+1)*vs[i]+(s3-2*s2+s)*h*mR[i]+(-2*s3+3*s2)*vs[i+1]+(s3-s2)*h*mL[i+1]; }; }

/* ── key poses ──
   {t, hip:[x,y], lean, roll, tw, head:[dx,dy] (a nudge to where the trunk puts the head), hit,
    R / L: a leg, ankle relative to the hip [dx,dy], toe relative to the ankle, z:[knee,ankle,toe], bend (1 knee forward)
    aR / aL: an arm, hand relative to the shoulder [dx,dy], z:[elbow,hand], bend (-1 elbow back/down)}
   Each hand and foot is held as an angle and a reach from its shoulder or hip, so it swings round on an arc. */
const LZ={R:[2.5,2.6,2.6],L:[-2.5,-2.6,-2.6]}, AZ={aR:[5.6,4.2],aL:[-5.6,-4.2]};
function channels(keys){ const C={}, put=(k,v)=>{ (C[k]=C[k]||[]).push(v); };
  let prev={};
  keys.forEach((K,j)=>{ put('hx',K.hip[0]); put('hy',K.hip[1]); put('lean',K.lean||0); put('roll',K.roll||0); put('tw',K.tw||0); put('yaw',K.yaw||0);
    const hd=K.head||[0,0]; put('hdx',hd[0]); put('hdy',hd[1]);
    for(const s of ['R','L']){ const L=K[s], th=Math.atan2(L.a[0],L.a[1]), ft=L.toe||[2.1,1.3], ph=Math.atan2(ft[1],ft[0]), z=L.z||LZ[s];
      const thu=j?unwrap(prev[s+'th'],th):th, phu=j?unwrap(prev[s+'ph'],ph):ph; prev[s+'th']=thu; prev[s+'ph']=phu;
      put(s+'th',thu); put(s+'r',Math.min(LEGMAX,Math.hypot(L.a[0],L.a[1]))); put(s+'ph',phu); put(s+'zk',z[0]); put(s+'za',z[1]); put(s+'zt',z[2]); }
    for(const s of ['aR','aL']){ const A=K[s];
      /* (12-08) an arm placed in the round: the hand from his shoulder (forward, down, to his right) and the way the elbow points */
      if(A.h3){ put(s+'x',A.h3[0]); put(s+'y',A.h3[1]); put(s+'z',A.h3[2]); const p=A.p||[-1,0,s==='aR'?.4:-.4]; put(s+'px',p[0]); put(s+'py',p[1]); put(s+'pz',p[2]); continue; }
      const th=Math.atan2(A.h[0],A.h[1]), z=A.z||AZ[s];
      const thu=j?unwrap(prev[s+'th'],th):th; prev[s+'th']=thu;
      put(s+'th',thu); put(s+'r',Math.min(ARMMAX,Math.hypot(A.h[0],A.h[1]))); put(s+'ze',z[0]); put(s+'zh',z[1]); } });
  return C; }
/* (12-08) his shoulder in the round, worked out exactly as body3.js draws it (lean, roll and the shoulders' twist), and an
   arm from it to a hand placed in the round, the elbow bent the way p points, upper arm and forearm their own lengths */
function sh3(F,s){ const l=F.lean||0, r=F.roll||0, cr=Math.cos(r), sr=Math.sin(r), fw=[Math.cos(l),Math.sin(l)], up=[Math.sin(l)*cr,-Math.cos(l)*cr], H=F.hip;
  const Sc=[H[0]+fw[0]*.18+up[0]*10.8,H[1]+fw[1]*.18+up[1]*10.8,sr*10.8], th=Math.asin(Math.max(-.95,Math.min(.95,(F.tw||0)/5.5))), w=5.5;
  return [Sc[0]+s*fw[0]*w*Math.sin(th),Sc[1]+s*fw[1]*w*Math.sin(th)+s*sr*w*Math.cos(th),Sc[2]+s*cr*w*Math.cos(th)]; }
function arm3(F,s,h,p){ const S=sh3(F,s); let n=Math.hypot(h[0],h[1],h[2]); const k=n>ARMMAX?ARMMAX/n:1; n=Math.max(.01,Math.min(n,ARMMAX));
  const d=[h[0]*k,h[1]*k,h[2]*k], u=d.map(v=>v/n), H=[S[0]+d[0],S[1]+d[1],S[2]+d[2]];
  const a=(UPPER*UPPER-FORE*FORE+n*n)/(2*n), ht=Math.sqrt(Math.max(0,UPPER*UPPER-a*a));
  const dp=p[0]*u[0]+p[1]*u[1]+p[2]*u[2]; let q=[p[0]-dp*u[0],p[1]-dp*u[1],p[2]-dp*u[2]], qn=Math.hypot(q[0],q[1],q[2]);
  if(qn<1e-3){ q=[-u[1]*u[0],1-u[1]*u[1],-u[1]*u[2]]; qn=Math.hypot(q[0],q[1],q[2])||1; }
  return {elbow:[S[0]+u[0]*a+q[0]/qn*ht,S[1]+u[1]*a+q[1]/qn*ht,S[2]+u[2]*a+q[2]/qn*ht],hand:H}; }
/* the marks for one moment: the trunk from hip and lean, each limb's far end on its arc, the middle joint solved */
function marks(c,bend,o){ const F={hip:[c.hx,c.hy],lean:c.lean,roll:c.roll,tw:c.tw}; if(c.yaw) F.yaw=c.yaw;
  for(const s of ['R','L']){ const H=F.hip, A=[H[0]+c[s+'r']*Math.sin(c[s+'th']),H[1]+c[s+'r']*Math.cos(c[s+'th'])], K=ik(H,A,THIGH,SHIN,bend[s]);
    F['leg'+s]={knee:[K[0],K[1],c[s+'zk']],ankle:[A[0],A[1],c[s+'za']],toe:[A[0]+FOOT*Math.cos(c[s+'ph']),A[1]+FOOT*Math.sin(c[s+'ph']),c[s+'zt']]}; }
  const Sh=shoulder(F);
  for(const s of ['aR','aL']){ if(c[s+'x']!=null){ F['arm'+s.slice(1)]=arm3(F,s==='aR'?1:-1,[c[s+'x'],c[s+'y'],c[s+'z']],[c[s+'px'],c[s+'py'],c[s+'pz']]); continue; }
    const h=[Sh[0]+c[s+'r']*Math.sin(c[s+'th']),Sh[1]+c[s+'r']*Math.cos(c[s+'th'])], e=ik(Sh,h,UPPER,FORE,bend[s]);
    F['arm'+s.slice(1)]={elbow:[e[0],e[1],c[s+'ze']],hand:[h[0],h[1],c[s+'zh']]}; }
  if(c.hdx||c.hdy){ const T=on(F,.79,15.3,0); F.head=[T[0]+c.hdx,T[1]+c.hdy]; }
  /* laid out low on the grass: seen from behind or in front he lies at a slant (body3.js) */
  if(o.lie) F.lie=1;
  return F; }
/* a run of frames read off the path at fps, plus the time of each */
function seq(keys,o){ o=o||{}; const fps=o.fps||20, ts=keys.map(k=>k.t), hits=keys.map(k=>!!k.hit), C=channels(keys), P={};
  for(const k in C) P[k]=path(ts,C[k],(k==='hy'||k==='lean')?hits:null);
  const len=ts[ts.length-1], n=Math.round(len*fps)+1, frames=[];
  for(let i=0;i<n;i++){ const t=Math.min(len,i/fps), c={}; for(const k in P) c[k]=P[k](t);
    /* which way each knee and elbow folds comes from the key the moment starts in */
    let j=0; while(j<keys.length-2&&t>=keys[j+1].t) j++; const K=keys[j];
    frames.push(marks(c,{R:K.R.bend||1,L:K.L.bend||1,aR:K.aR.bend||-1,aL:K.aL.bend||-1},o)); }
  return {fps,len,frames,at:t=>Math.max(0,Math.min(n-1,Math.floor(t*fps+1e-6)))}; }

/* ═══ THE FALLS ═══ all facing right; prone (face down) is lean +1.55, on his back is lean -1.5 */
const REST_F={hip:[0,-3.3],lean:1.55,R:{a:[-16.4,2.0],toe:[-1.6,1.9]},L:{a:[-16.6,2.5],toe:[-1.4,2.0]},
  aR:{h:[9.6,2.6],z:[5.2,3.2]},aL:{h:[9.3,2.9],z:[-5.2,-3.2]},head:[.6,.2]};
const REST_B={hip:[0,-3.3],lean:-1.5,R:{a:[12.6,2.0],toe:[2.0,-1.4]},L:{a:[16.1,2.2],toe:[1.2,-2.2]},
  aR:{h:[-6.2,3.1],z:[6.4,6.8],bend:1},aL:{h:[3.6,3.0],z:[-6.0,-5.4],bend:1},head:[-.4,.3]};
const K=(t,o,base)=>Object.assign({t},cp(base||{}),o);

/* the dive: plant, launch, laid out flat in the air reaching, chest first into the grass with the heels kicking up,
   a slide, and still. (The game's dive lasts .3 s and he lies there after, so the run goes on past it.) */
const DIVE=seq([
  {t:0,hip:[0,-15.0],lean:.8,R:{a:[-4.6,14.0],toe:[2.2,1.2]},L:{a:[4.4,14.2],toe:[2.4,.6]},aR:{h:[4.4,5.6],z:[5.8,3.8]},aL:{h:[3.4,6.0],z:[-5.8,-3.6]},head:[.5,-.6]},
  {t:.06,hip:[.4,-13.8],lean:1.12,R:{a:[-9.4,13.4],toe:[1.0,2.3]},L:{a:[-1.2,10.4],toe:[-.6,2.4]},aR:{h:[8.6,-4.4],z:[4.6,2.6]},aL:{h:[8.0,-3.4],z:[-4.6,-2.6]},head:[1,-1]},
  {t:.13,hip:[.8,-11.0],lean:1.38,R:{a:[-16.6,-1.2],toe:[-2.3,-.9]},L:{a:[-15.2,2.6],toe:[-2.4,.4]},aR:{h:[10.6,-3.2],z:[3.4,1.9]},aL:{h:[10.4,-2.4],z:[-3.4,-1.9]},head:[1.5,-1.5]},
  {t:.19,hip:[.8,-7.4],lean:1.52,R:{a:[-16.0,-4.6],toe:[-2.3,-1.0]},L:{a:[-15.4,-2.0],toe:[-2.4,-.4]},aR:{h:[10.9,-.6],z:[3.2,1.8]},aL:{h:[10.7,.2],z:[-3.2,-1.8]},head:[1.4,-1.1]},
  {t:.25,hit:1,hip:[.8,-4.2],lean:1.6,R:{a:[-11.4,-7.6],toe:[-1.6,-1.9]},L:{a:[-12.6,-5.4],toe:[-1.9,-1.6]},aR:{h:[9.8,3.0],z:[4.0,2.4]},aL:{h:[9.6,3.3],z:[-4.0,-2.4]},head:[.4,.6]},
  {t:.31,hip:[.6,-3.7],lean:1.56,R:{a:[-14.6,-5.4],toe:[-2.0,-1.5]},L:{a:[-15.0,-3.6],toe:[-2.2,-1.1]},aR:{h:[10.8,2.7],z:[4.6,2.9]},aL:{h:[10.6,3.0],z:[-4.6,-2.9]},head:[1,-.7]},
  {t:.4,hip:[.3,-3.3],lean:1.55,R:{a:[-16.0,-2.0],toe:[-2.3,-.9]},L:{a:[-16.3,-.4],toe:[-2.1,.7]},aR:{h:[10.4,2.3],z:[5.0,3.1]},aL:{h:[10.1,2.7],z:[-5.0,-3.1]},head:[.8,-.4]},
  K(.5,{},REST_F)],{lie:1});
/* going down face first from his feet (blocked flat, or a dive the game cuts straight to the grass) */
const DOWN_F=seq([
  {t:0,hip:[0,-16.4],lean:.5,R:{a:[2.6,15.8]},L:{a:[-3.4,15.6]},aR:{h:[6.0,4.6],z:[5.6,4.0]},aL:{h:[5.4,5.6],z:[-5.6,-4.0]},head:[.4,-.2]},
  {t:.08,hip:[0,-11.6],lean:.95,R:{a:[-5.6,10.8],toe:[-1.6,1.9]},L:{a:[-6.6,10.4],toe:[-1.8,1.8]},aR:{h:[7.4,6.6],z:[5.4,4.0]},aL:{h:[6.9,7.3],z:[-5.4,-4.0]},head:[.6,-.6]},
  {t:.16,hit:1,hip:[0,-7.2],lean:1.3,R:{a:[-10.6,5.6],toe:[-2.2,1.2]},L:{a:[-11.0,5.9],toe:[-2.2,1.1]},aR:{h:[7.0,8.9],z:[5.4,4.4]},aL:{h:[6.6,9.1],z:[-5.4,-4.4]},head:[.8,-.8]},
  {t:.25,hit:1,hip:[0,-4.2],lean:1.58,R:{a:[-15.4,-1.8],toe:[-2.2,-1.1]},L:{a:[-15.8,.8],toe:[-2.4,.4]},aR:{h:[8.4,2.9],z:[5.0,3.4]},aL:{h:[8.0,3.3],z:[-5.0,-3.4]},head:[.3,.5]},
  {t:.33,hip:[0,-3.5],lean:1.55,R:{a:[-16.0,-2.6],toe:[-2.3,-.9]},L:{a:[-16.4,-1.0],toe:[-2.3,.6]},aR:{h:[9.6,2.5],z:[5.2,3.3]},aL:{h:[9.2,2.8],z:[-5.2,-3.3]},head:[.8,-.4]},
  K(.44,{},REST_F)],{lie:1});
/* going down on his back from his feet: sat down, then the shoulders, the legs swinging up and dropping */
const DOWN_B=seq([
  {t:0,hip:[0,-16.6],lean:-.3,R:{a:[3.6,15.2],toe:[2.3,-.6]},L:{a:[-2.0,15.8]},aR:{h:[7.0,-2.8],z:[6.4,6.0]},aL:{h:[6.4,-1.4],z:[-6.4,-6.0]},head:[-.5,0]},
  {t:.08,hip:[0,-12.0],lean:-.7,R:{a:[9.6,10.4],toe:[2.4,-.8]},L:{a:[7.0,12.0],toe:[2.4,-.4]},aR:{h:[5.8,-6.2],z:[7.0,7.6]},aL:{h:[2.8,-7.6],z:[-7.0,-7.4]},head:[-.6,-.2]},
  {t:.16,hit:1,hip:[0,-5.5],lean:-1.05,R:{a:[13.4,-1.6],toe:[1.8,-1.7]},L:{a:[13.8,1.6],toe:[2.2,-1.0]},aR:{h:[-2.6,10.0],z:[7.4,7.2]},aL:{h:[-1.6,10.2],z:[-7.4,-7.2]},head:[-.4,-.3]},
  {t:.23,hit:1,hip:[0,-3.8],lean:-1.45,R:{a:[11.0,-9.4],toe:[1.2,-2.2]},L:{a:[12.6,-6.4],toe:[1.6,-1.9]},aR:{h:[-6.6,4.4],z:[7.0,7.4],bend:1},aL:{h:[-7.4,3.2],z:[-7.0,-7.0],bend:1},head:[-.4,.6]},
  {t:.31,hip:[0,-3.5],lean:-1.5,R:{a:[13.4,-4.6],toe:[1.6,-1.9]},L:{a:[14.6,-1.6],toe:[1.4,-2.1]},aR:{h:[-7.6,3.2],z:[6.8,7.0],bend:1},aL:{h:[-2.0,3.6],z:[-6.4,-6.0],bend:1},head:[-.5,-.2]},
  K(.42,{},REST_B)],{lie:1});
/* the slip: his plant foot shoots out, both feet fly up, arms flung up and back, down hard on his back, a bounce */
const SLIP=seq([
  {t:0,hip:[0,-17.2],lean:.05,R:{a:[6.0,16.0],toe:[2.4,.3]},L:{a:[-5.0,16.2]},aR:{h:[5.0,2.0],z:[6.0,5.0]},aL:{h:[4.0,3.0],z:[-6.0,-5.0]}},
  {t:.07,hip:[0,-15.0],lean:-.45,R:{a:[12.0,9.0],toe:[2.4,-.6]},L:{a:[8.0,12.6],toe:[2.4,-.2]},aR:{h:[3.0,-9.0],z:[7.4,8.6]},aL:{h:[-2.0,-9.6],z:[-7.4,-8.2]},head:[-.5,-.3]},
  {t:.14,hip:[0,-11.0],lean:-.95,R:{a:[14.6,-1.6],toe:[2.0,-1.5]},L:{a:[14.0,2.6],toe:[2.3,-.9]},aR:{h:[-3.0,-9.2],z:[7.6,9.0]},aL:{h:[-6.0,-7.2],z:[-7.6,-8.6]},head:[-.6,-.4]},
  {t:.21,hit:1,hip:[0,-4.6],lean:-1.32,R:{a:[12.0,-8.6],toe:[1.4,-2.1]},L:{a:[13.6,-5.0],toe:[1.8,-1.7]},aR:{h:[-7.0,4.0],z:[7.4,8.0],bend:1},aL:{h:[-8.0,3.0],z:[-7.4,-7.6],bend:1},head:[-.4,.7]},
  {t:.27,hip:[0,-5.0],lean:-1.42,R:{a:[13.8,-5.0],toe:[1.6,-1.9]},L:{a:[14.6,-2.4],toe:[1.6,-1.9]},aR:{h:[-7.8,3.3],z:[7.0,7.6],bend:1},aL:{h:[-8.2,2.4],z:[-7.0,-7.0],bend:1},head:[-.5,-.2]},
  {t:.35,hip:[0,-3.5],lean:-1.48,R:{a:[13.2,.6],toe:[1.9,-1.6]},L:{a:[15.8,1.4],toe:[1.3,-2.1]},aR:{h:[-7.0,3.3],z:[6.6,7.0],bend:1},aL:{h:[1.0,3.2],z:[-6.2,-5.6],bend:1},head:[-.4,.2]},
  K(.46,{},REST_B)],{lie:1});
/* the stumble (beat at the line): a toe caught, a lurch forward with the arms thrown out, a long step to save it, and
   back up into his run. The game holds it .55 s and then has him running again. */
const TRIP=seq([
  {t:0,hip:[0,-17.0],lean:.5,R:{a:[6.4,15.4],toe:[2.4,.6]},L:{a:[-7.0,14.2],toe:[1.0,2.3]},aR:{h:[8.0,-2.0],z:[6.6,6.4]},aL:{h:[7.0,0],z:[-7.0,-6.8]},head:[.5,0]},
  {t:.1,hip:[0,-13.8],lean:.95,R:{a:[5.2,13.2],toe:[2.4,.5]},L:{a:[-9.6,12.6],toe:[.6,2.4]},aR:{h:[8.4,5.6],z:[5.4,4.6]},aL:{h:[7.6,2.8],z:[-6.6,-6.2]},head:[.6,-.6]},
  {t:.2,hip:[0,-12.4],lean:1.08,R:{a:[4.6,12.0],toe:[2.4,.5]},L:{a:[-4.6,11.4],toe:[.4,2.4]},aR:{h:[8.6,6.8],z:[5.0,4.2]},aL:{h:[9.0,1.0],z:[-7.0,-7.2]},head:[.7,-.8]},
  {t:.3,hip:[0,-14.0],lean:.85,R:{a:[-6.0,13.4],toe:[.8,2.3]},L:{a:[4.2,13.6],toe:[2.4,.5]},aR:{h:[3.0,7.2],z:[5.0,3.6]},aL:{h:[7.2,3.0],z:[-5.4,-3.8]},head:[.5,-.4]},
  {t:.42,hip:[0,-16.2],lean:.5,R:{a:[5.0,15.0],toe:[2.4,.6]},L:{a:[-6.2,14.4],toe:[1.2,2.2]},aR:{h:[-2.2,8.0]},aL:{h:[6.0,1.0]}},
  {t:.55,hip:[0,-17.4],lean:.3,R:{a:[-3.0,15.8],toe:[2.0,1.4]},L:{a:[4.2,15.4],toe:[2.4,.6]},aR:{h:[5.0,2.4]},aL:{h:[-3.0,7.4]}}]);
/* getting up from his front: hands under the shoulders, pushed up to hands and knees, a foot planted, up and away */
const UPF_K=[K(0,{},REST_F),
  {t:.08,hip:[0,-3.6],lean:1.52,R:{a:[-16.2,1.6],toe:[-1.6,1.9]},L:{a:[-16.4,2.2],toe:[-1.4,2.0]},aR:{h:[3.0,3.0],z:[6.4,4.4]},aL:{h:[2.6,3.2],z:[-6.4,-4.4]},head:[1,-1.2]},
  {t:.17,hip:[0,-8.8],lean:1.42,R:{a:[-8.0,8.0],toe:[-2.4,.6]},L:{a:[-8.4,7.8],toe:[-2.4,.6]},aR:{h:[.6,9.4],z:[5.6,4.6]},aL:{h:[.2,9.4],z:[-5.6,-4.6]},head:[.8,-1]},
  {t:.26,hip:[0,-10.6],lean:.95,R:{a:[5.4,9.6],toe:[2.4,.6]},L:{a:[-7.6,9.6],toe:[-1.2,2.2]},aR:{h:[4.0,7.6]},aL:{h:[3.4,8.0]},head:[.5,-.5]},
  {t:.34,hip:[0,-14.8],lean:.55,R:{a:[4.0,13.8],toe:[2.4,.6]},L:{a:[-5.0,13.8],toe:[1.0,2.3]},aR:{h:[2.0,8.0]},aL:{h:[5.0,5.0]}},
  {t:.42,hip:[0,-17.3],lean:.3,R:{a:[2.6,16.4],toe:[2.4,.7]},L:{a:[-4.6,15.6],toe:[1.6,1.9]},aR:{h:[-1.4,8.2]},aL:{h:[5.6,2.2]}}], UP_F=seq(UPF_K,{lie:1});
/* getting up from his back: sat up on his hands, rocked forward over his feet, up */
const UPB_K=[K(0,{},REST_B),
  {t:.09,hip:[0,-4.2],lean:-.75,R:{a:[8.0,3.3],toe:[2.4,-.4],bend:1},L:{a:[9.6,3.3],toe:[2.4,-.4]},aR:{h:[-2.4,11.0],z:[6.4,6.0]},aL:{h:[-1.4,11.0],z:[-6.4,-6.0]},head:[0,-.4]},
  {t:.16,hip:[0,-5.4],lean:-.1,R:{a:[5.4,5.0],toe:[2.4,0]},L:{a:[5.6,5.2],toe:[2.4,0]},aR:{h:[1.6,8.6],z:[6.2,5.6]},aL:{h:[2.2,8.8],z:[-6.2,-5.6]},head:[.2,-.3]},
  {t:.23,hip:[0,-7.6],lean:.62,R:{a:[2.6,6.6],toe:[2.4,.6]},L:{a:[-1.0,6.6],toe:[2.4,.6]},aR:{h:[6.0,2.4],z:[6.0,5.0]},aL:{h:[5.6,3.2],z:[-6.0,-5.0]},head:[.5,0]},
  {t:.34,hip:[0,-13.6],lean:.55,R:{a:[3.0,12.6],toe:[2.4,.6]},L:{a:[-2.6,12.6],toe:[1.6,1.9]},aR:{h:[3.0,6.6]},aL:{h:[6.0,3.0]}},
  {t:.47,hip:[0,-17.3],lean:.3,R:{a:[2.6,16.4],toe:[2.4,.7]},L:{a:[-4.6,15.6],toe:[1.6,1.9]},aR:{h:[-1.4,8.2]},aL:{h:[5.6,2.2]}}], UP_B=seq(UPB_K,{lie:1});
/* getting up from where a tackle scene left him: the scene's own last drawing read back into a key, then on through the
   get-up keys above (a beat later, so the first move isn't a jerk). The scenes load after this file, so these are made
   the first time one is wanted. */
function bendOf(A,J,C){ return ((C[0]-A[0])*(J[1]-A[1])-(C[1]-A[1])*(J[0]-A[0]))<0?1:-1; }
function keyOf(F,t){ const H=F.hip, Q={t,hip:[H[0],H[1]],lean:F.lean||0,roll:F.roll||0,tw:F.tw||0};
  for(const s of ['R','L']){ const g=F['leg'+s]; Q[s]={a:[g.ankle[0]-H[0],g.ankle[1]-H[1]],toe:[g.toe[0]-g.ankle[0],g.toe[1]-g.ankle[1]],z:[g.knee[2],g.ankle[2],g.toe[2]],bend:bendOf(H,g.knee,g.ankle)}; }
  const Sh=shoulder(F);
  for(const s of ['R','L']){ const a=F['arm'+s]; Q['a'+s]={h:[a.hand[0]-Sh[0],a.hand[1]-Sh[1]],z:[a.elbow[2],a.hand[2]],bend:bendOf(Sh,a.elbow,a.hand)}; }
  return Q; }
const UPS_KINDS=['tackle','wrap','hit','shoe','drag'], UPS_LATE=.07;
let UPS=null;
function sceneUps(){ if(UPS) return UPS; UPS={list:[],map:{}}; const SC=G.SCENES3; if(!SC) return UPS;
  for(const kind of UPS_KINDS) for(const role of ['A','B']){ const T=SC.track(kind,role); if(!T) continue;
    const F=T.frames[T.frames.length-1], fam=F.lean>.8?'F':F.lean<-.8?'B':null; if(!fam) continue;
    /* already up on his hands (or lying across the other man), he goes straight to his hands and knees */
    const from=fam==='F'&&F.hip[1]<-4.5?2:1;
    const U=(fam==='F'?UPF_K:UPB_K).slice(from).map(k=>Object.assign({},k,{t:k.t+UPS_LATE})), s=seq([keyOf(F,0)].concat(U),{lie:1});
    /* seen from behind or in front, the scene lays the other man (A) at the opposite slant; his get-up keeps it */
    s.frames[0]=Object.assign({},F); if(role==='A') s.frames.forEach(f=>{ f.tilt=-1; });
    UPS.map[kind+role]={o:UPS.list.length,s,fam}; UPS.list.push(...s.frames); }
  return UPS; }

/* ═══ THE CATCHES ═══
   Each catch is a few arm stages over his legs: the run's ten drawings while he's moving (he keeps running through the
   catch), or a planted stance when he's not. Frame = stage*11 + legs (0-9 the run's drawings, 10 planted). The arms are
   placed from the shoulder of that very drawing, so they ride up and down with his stride. */
const RUNF=R3.run(), LEGS=11;
const planted=(st,z)=>{ const F=cp(D[st][0]); const s=(o,k,v)=>{ if(v!=null&&o&&o[k]) o[k]=[o[k][0],o[k][1],v]; };
  s(F.legR,'knee',z[0]); s(F.legR,'ankle',z[1]); s(F.legR,'toe',z[1]); s(F.legL,'knee',-z[0]); s(F.legL,'ankle',-z[1]); s(F.legL,'toe',-z[1]); return F; };
function armTo(F,side,A){ const Sh=shoulder(F), h=[Sh[0]+A.h[0],Sh[1]+A.h[1]], dd=Math.hypot(A.h[0],A.h[1]), hh=dd>ARMMAX?[Sh[0]+A.h[0]*ARMMAX/dd,Sh[1]+A.h[1]*ARMMAX/dd]:h;
  const e=ik(Sh,hh,UPPER,FORE,A.bend||-1); F['arm'+side]={elbow:[e[0],e[1],A.z[0]],hand:[hh[0],hh[1],A.z[1]]}; }
function catchSet(stages,plant){ const out=[];
  stages.forEach(S=>{ for(let l=0;l<LEGS;l++){ const F=l<10?cp(RUNF[l]):cp(plant);
      if(l<10){ F.tw=(F.tw||0)*.3; }
      if(S.lean!=null){ F.lean=(F.lean||0)+S.lean; delete F.head; }
      if(S.roll!=null) F.roll=S.roll; if(S.tw!=null) F.tw=S.tw;
      armTo(F,'R',S.aR); armTo(F,'L',S.aL); out.push(F); } });
  return out; }
/* reaching up and out to his right for a ball thrown wide, the body leaning into it */
const REACH=[{aR:{h:[5.2,-1.0],z:[5.4,4.2]},aL:{h:[4.6,.2],z:[-3.2,.6]},roll:.05},
  {aR:{h:[8.0,-5.2],z:[6.6,7.0]},aL:{h:[7.4,-3.6],z:[-.6,3.4]},roll:.11,lean:.04},
  {aR:{h:[9.2,-6.4],z:[7.4,9.2]},aL:{h:[8.8,-5.0],z:[1.6,5.8]},roll:.18,lean:.08},
  {aR:{h:[9.4,-6.9],z:[7.8,10.2]},aL:{h:[9.1,-5.6],z:[2.4,6.8]},roll:.22,lean:.1}];
/* hands together out in front for a ball at his numbers, a give as it arrives, then pulled in to the chest */
const LOW=[{aR:{h:[5.0,3.4],z:[5.2,2.8]},aL:{h:[4.6,3.8],z:[-5.2,-2.8]}},
  {aR:{h:[8.4,1.4],z:[4.6,1.5]},aL:{h:[8.2,1.8],z:[-4.6,-1.5]},lean:-.02},
  {aR:{h:[7.4,2.2],z:[4.8,1.2]},aL:{h:[7.2,2.6],z:[-4.8,-1.2]},lean:-.06},
  {aR:{h:[5.2,3.8],z:[5.4,1.6]},aL:{h:[5.0,4.2],z:[-5.4,-1.4]},lean:-.02}];
/* one hand: the right goes up high while the left drops for balance, he snags it, and pulls it down */
const ONE=[{aR:{h:[6.0,-4.0],z:[5.0,4.0]},aL:{h:[1.6,7.4],z:[-5.6,-4.6]}},
  {aR:{h:[3.0,-10.4],z:[4.6,4.4]},aL:{h:[4.0,7.0],z:[-6.2,-4.8]}},
  {aR:{h:[1.4,-11.0],z:[4.2,3.8]},aL:{h:[4.6,6.4],z:[-6.4,-5.0]},lean:-.05},
  {aR:{h:[5.0,-6.0],z:[4.6,3.4]},aL:{h:[5.6,4.4],z:[-5.6,-3.6]},lean:-.02}];
/* ── MORE CATCHES (12-08) ── each stands in for a catch the game already had, over the same time, so nothing about the
   play changes: only how it looks. */
/* over the shoulder on a deep ball: he runs under it with both arms out ahead and up, it drops in, and he pulls it down */
const BASKET=[{aR:{h:[5.4,-.6],z:[5.0,2.2]},aL:{h:[5.0,-.2],z:[-5.0,-2.2]},lean:-.04},
  {aR:{h:[7.4,-7.0],z:[4.2,1.4]},aL:{h:[7.2,-6.6],z:[-4.2,-1.4]},lean:-.1,roll:.04},
  {aR:{h:[7.2,-3.0],z:[4.4,1.0]},aL:{h:[7.0,-2.6],z:[-4.4,-1.0]},lean:-.06},
  {aR:{h:[4.8,2.6],z:[5.2,1.4]},aL:{h:[4.6,3.0],z:[-5.2,-1.4]},lean:0}];
/* the back shoulder: the ball is thrown behind him, so he turns his shoulders back and goes up over his right shoulder for it */
const BACKSH=[{aR:{h:[1.0,-6.0],z:[6.4,5.6]},aL:{h:[3.0,-4.0],z:[-1.0,2.4]},lean:-.06,tw:.25},
  {aR:{h:[-2.4,-9.6],z:[6.8,6.4]},aL:{h:[-.6,-9.2],z:[.8,4.6]},lean:-.18,roll:.12,tw:.4},
  {aR:{h:[-1.2,-9.0],z:[6.4,5.8]},aL:{h:[.4,-8.6],z:[1.4,4.4]},lean:-.14,roll:.1,tw:.35},
  {aR:{h:[4.0,2.8],z:[5.2,1.6]},aL:{h:[3.8,3.2],z:[-5.0,-1.2]},lean:.02,tw:.1}];
/* a bullet at his chest: hands out, it hits him, he folds over it and wraps it up */
const CRADLE=[{aR:{h:[6.6,1.4],z:[5.0,2.4]},aL:{h:[6.4,1.8],z:[-5.0,-2.4]},lean:0},
  {aR:{h:[4.2,3.6],z:[5.6,.4]},aL:{h:[4.0,4.0],z:[-5.6,-.4]},lean:.16},
  {aR:{h:[2.8,4.6],z:[5.8,-1.0]},aL:{h:[2.6,4.8],z:[-5.8,1.0]},lean:.24},
  {aR:{h:[3.0,4.6],z:[5.8,-1.0]},aL:{h:[2.8,4.8],z:[-5.8,1.0]},lean:.12}];
/* tipped to himself: it pops off his hands, he follows it up with his hands high, and takes it on the way down */
const JUGGLE=[{aR:{h:[5.2,1.6],z:[5.0,1.8]},aL:{h:[5.0,2.0],z:[-5.0,-1.8]},lean:.02},
  {aR:{h:[6.0,-3.4],z:[4.8,2.2]},aL:{h:[5.8,-3.0],z:[-4.8,-2.2]},lean:-.04},
  {aR:{h:[4.0,-8.4],z:[4.4,2.6]},aL:{h:[3.8,-8.0],z:[-4.4,-2.6]},lean:-.12,roll:.05},
  {aR:{h:[4.6,2.4],z:[5.2,1.2]},aL:{h:[4.4,2.8],z:[-5.2,-1.2]},lean:.04}];
const STAGE_T={reach:[.05,.1,.16],catchLow:[.05,.11,.2],oneHand:[.05,.11,.19],basket:[.06,.15,.24],backShoulder:[.06,.15,.24],cradle:[.04,.1,.18],juggle:[.07,.16,.36]};
const stageAt=(st,age)=>{ const T=STAGE_T[st]; let s=0; while(s<T.length&&age>=T[s]) s++; return s; };

/* the leap: crouch, push, rising with the arms swinging up, at the top with the knees up and the hands high, the ball
   pulled down, legs reaching for the grass, the landing taken in the knees, and up into his run. The game lifts him
   off the ground from .06 s to .38 s, so the frames are timed to that. */
const LEAP=seq([
  {t:0,hip:[0,-13.6],lean:.4,R:{a:[.8,13.4],toe:[2.4,.6]},L:{a:[-1.6,13.3],toe:[2.4,.6]},aR:{h:[-3.4,7.6],z:[6.0,4.4]},aL:{h:[-2.8,7.8],z:[-6.0,-4.4]},head:[.5,-.4]},
  {t:.06,hip:[0,-16.4],lean:.22,R:{a:[.4,16.2],toe:[1.4,2.1]},L:{a:[-1.8,16.0],toe:[1.4,2.1]},aR:{h:[6.0,-2.0],z:[5.4,3.8]},aL:{h:[5.6,-1.0],z:[-5.4,-3.8]},head:[.3,-.6]},
  {t:.12,hip:[0,-18.4],lean:.08,R:{a:[.6,17.2],toe:[1.0,2.3]},L:{a:[-1.2,17.0],toe:[1.0,2.3]},aR:{h:[3.4,-9.6],z:[4.8,3.4]},aL:{h:[3.0,-9.4],z:[-4.8,-3.4]},head:[.2,-.8]},
  {t:.19,hip:[0,-18.0],lean:.02,R:{a:[3.2,10.6],toe:[1.6,1.9]},L:{a:[-1.0,11.4],toe:[1.4,2.0]},aR:{h:[2.2,-11.2],z:[4.4,3.0]},aL:{h:[2.8,-11.0],z:[-4.4,-3.0]},head:[0,-1]},
  {t:.26,hip:[0,-18.2],lean:.12,R:{a:[2.4,13.8],toe:[1.8,1.7]},L:{a:[-1.6,14.4],toe:[1.6,1.9]},aR:{h:[5.2,-6.4],z:[4.8,2.8]},aL:{h:[5.6,-5.8],z:[-4.8,-2.8]},head:[.3,-.4]},
  {t:.32,hip:[0,-18.2],lean:.2,R:{a:[2.2,16.6],toe:[2.0,1.4]},L:{a:[-2.4,16.6],toe:[1.8,1.7]},aR:{h:[6.4,1.2],z:[5.2,2.0]},aL:{h:[6.0,1.8],z:[-5.2,-2.0]},head:[.4,0]},
  {t:.38,hit:1,hip:[0,-14.4],lean:.42,R:{a:[2.6,13.4],toe:[2.4,.6]},L:{a:[-2.8,13.4],toe:[2.4,.6]},aR:{h:[5.6,3.0],z:[5.4,2.0]},aL:{h:[5.2,3.4],z:[-5.4,-2.0]},head:[.5,.3]},
  {t:.46,hip:[0,-16.6],lean:.36,R:{a:[2.4,15.6],toe:[2.4,.6]},L:{a:[-3.6,15.2],toe:[2.2,1.0]},aR:{h:[5.2,3.6],z:[5.4,2.0]},aL:{h:[5.0,4.0],z:[-5.4,-2.0]}}]);

/* the knee slide on a low ball: down on both knees, sliding on the wet grass, it goes into his chest, and he's back up
   and running (the game gives the low catch .28 s; the slide plays on through its own end, .42 s, as he gets up) */
const SLIDE=seq([
  {t:0,hip:[0,-17.0],lean:.35,R:{a:[4.0,15.8],toe:[2.4,.6]},L:{a:[-5.0,15.2],toe:[1.4,2.0]},aR:{h:[5.0,3.0],z:[5.2,2.4]},aL:{h:[4.6,3.4],z:[-5.2,-2.4]},head:[.4,-.2]},
  {t:.07,hip:[0,-12.6],lean:.12,R:{a:[5.0,11.6],toe:[2.4,.6]},L:{a:[-7.6,8.6],toe:[-2.2,1.0]},aR:{h:[7.0,4.0],z:[4.8,1.8]},aL:{h:[6.8,4.4],z:[-4.8,-1.8]},head:[.3,-.3]},
  {t:.13,hit:1,hip:[0,-9.4],lean:-.12,R:{a:[-6.4,8.0],toe:[-2.4,.4]},L:{a:[-7.2,8.2],toe:[-2.4,.4]},aR:{h:[7.4,5.6],z:[4.6,1.4]},aL:{h:[7.2,6.0],z:[-4.6,-1.4]},head:[.2,-.4]},
  {t:.22,hip:[0,-9.2],lean:-.18,R:{a:[-6.6,8.0],toe:[-2.4,.4]},L:{a:[-7.4,8.2],toe:[-2.4,.4]},aR:{h:[3.6,4.4],z:[5.4,0]},aL:{h:[3.4,4.8],z:[-5.4,0]},head:[0,-.2]},
  {t:.32,hip:[0,-12.0],lean:.4,R:{a:[4.0,11.8],toe:[2.4,.6]},L:{a:[-7.0,8.8],toe:[-2.2,1.0]},aR:{h:[3.4,5.0],z:[5.4,0]},aL:{h:[3.2,5.4],z:[-5.4,0]},head:[.4,-.4]},
  {t:.42,hip:[0,-16.6],lean:.4,R:{a:[3.0,15.8],toe:[2.4,.6]},L:{a:[-5.0,15.0],toe:[1.4,2.0]},aR:{h:[3.6,5.2]},aL:{h:[5.0,2.4]}}]);
/* the end-zone grab: up high for it, it's in, he falls back onto the grass and sits there holding it up for everyone */
const TDFALL=seq([
  {t:0,hip:[0,-17.6],lean:.05,R:{a:[2.6,16.6],toe:[2.4,.6]},L:{a:[-3.0,16.4],toe:[1.6,1.9]},aR:{h:[4.0,-9.6],z:[4.6,3.4]},aL:{h:[4.4,-9.2],z:[-4.6,-3.4]},head:[.2,-.8]},
  {t:.1,hip:[0,-15.6],lean:-.35,R:{a:[5.6,14.6],toe:[2.4,-.4]},L:{a:[-1.0,15.4],toe:[2.0,1.4]},aR:{h:[3.0,-8.6],z:[4.8,3.0]},aL:{h:[3.4,-8.0],z:[-4.8,-3.0]},head:[-.3,-.4]},
  {t:.2,hit:1,hip:[0,-6.0],lean:-.55,R:{a:[10.6,4.6],toe:[2.3,-.8]},L:{a:[9.4,5.2],toe:[2.3,-.6]},aR:{h:[1.4,-9.8],z:[5.6,4.4]},aL:{h:[-4.0,6.4],z:[-6.0,-5.6],bend:1},head:[-.3,-.2]},
  {t:.32,hip:[0,-4.2],lean:-.5,R:{a:[12.0,3.4],toe:[1.6,-1.9]},L:{a:[11.0,3.8],toe:[1.8,-1.6]},aR:{h:[1.0,-10.6],z:[5.6,4.6]},aL:{h:[-5.0,6.0],z:[-6.0,-5.8],bend:1},head:[-.2,-.3]},
  {t:.8,hip:[0,-4.2],lean:-.46,R:{a:[11.6,3.6],toe:[1.6,-1.9]},L:{a:[11.2,3.8],toe:[1.8,-1.6]},aR:{h:[1.6,-10.8],z:[5.4,4.6]},aL:{h:[-5.2,6.0],z:[-6.0,-5.8],bend:1},head:[-.1,-.4]},
  {t:.9,hip:[0,-5.4],lean:-.1,R:{a:[5.4,5.0],toe:[2.4,0]},L:{a:[5.6,5.2],toe:[2.4,0]},aR:{h:[2.4,-8.0],z:[5.6,4.6]},aL:{h:[2.2,8.8],z:[-6.2,-5.6]},head:[.2,-.3]},
  {t:.98,hip:[0,-7.6],lean:.62,R:{a:[2.6,6.6],toe:[2.4,.6]},L:{a:[-1.0,6.6],toe:[2.4,.6]},aR:{h:[4.0,-4.0],z:[6.0,5.0]},aL:{h:[5.6,3.2],z:[-6.0,-5.0]},head:[.5,0]},
  {t:1.1,hip:[0,-13.6],lean:.4,R:{a:[3.0,12.6],toe:[2.4,.6]},L:{a:[-2.6,12.6],toe:[1.6,1.9]},aR:{h:[3.0,-2.0]},aL:{h:[6.0,3.0]}},
  {t:1.22,hip:[0,-17.3],lean:.2,R:{a:[2.6,16.4],toe:[2.4,.7]},L:{a:[-4.6,15.6],toe:[1.6,1.9]},aR:{h:[2.0,4.0]},aL:{h:[5.6,2.2]}}]);
/* ── AFTER THE WHISTLE (12-08) ── */
const STAND_K={hip:[0,-17.4],lean:.15,R:{a:[2.4,16.6],toe:[2.4,.6]},L:{a:[-2.8,16.4],toe:[2.2,1.0]},aR:{h:[1.6,8.4],z:[5.8,4.6]},aL:{h:[2.0,8.2],z:[-5.8,-4.6]}};
/* moving the chains: he points down the field, holds it, and drops the arm */
const POINT=seq([K(0,{},STAND_K),
  K(.14,{lean:.05,aR:{h:[10.6,-3.4],z:[3.2,1.8]},aL:{h:[1.4,8.6],z:[-5.6,-4.8]},head:[.3,-.2]},STAND_K),
  K(.3,{lean:.02,aR:{h:[11.0,-2.6],z:[3.0,1.6]},aL:{h:[1.2,8.6],z:[-5.6,-4.8]},head:[.3,-.2]},STAND_K),
  K(1.1,{lean:.04,aR:{h:[10.8,-3.0],z:[3.0,1.6]},aL:{h:[1.4,8.6],z:[-5.6,-4.8]},head:[.3,-.2]},STAND_K),
  K(1.3,{},STAND_K)]);
/* a hand up: he bends over the man on the grass with his hand down, and pulls him up */
const HELPUP=seq([K(0,{},STAND_K),
  {t:.2,hip:[0,-15.6],lean:.72,R:{a:[3.4,15.2],toe:[2.4,.6]},L:{a:[-3.6,14.8],toe:[2.2,1.0]},aR:{h:[6.4,8.6],z:[4.0,3.0]},aL:{h:[1.6,7.6],z:[-5.6,-4.0]},head:[.4,-.2]},
  {t:.5,hip:[0,-15.6],lean:.72,R:{a:[3.4,15.2],toe:[2.4,.6]},L:{a:[-3.6,14.8],toe:[2.2,1.0]},aR:{h:[6.8,8.2],z:[4.0,3.0]},aL:{h:[1.6,7.6],z:[-5.6,-4.0]},head:[.4,-.2]},
  {t:.75,hip:[0,-16.8],lean:.35,R:{a:[3.0,16.0],toe:[2.4,.6]},L:{a:[-3.4,15.6],toe:[2.2,1.0]},aR:{h:[7.0,2.4],z:[4.0,3.0]},aL:{h:[1.4,8.0],z:[-5.6,-4.0]},head:[.3,-.2]},
  K(1.0,{aR:{h:[4.0,4.0],z:[5.4,3.6]}},STAND_K)]);
/* the high five: a crouch, up off the grass with the right hand high, the slap at the top, and down */
const HIGHFIVE=seq([
  {t:0,hip:[0,-15.4],lean:.35,R:{a:[2.0,14.6],toe:[2.4,.6]},L:{a:[-2.6,14.2],toe:[2.2,1.0]},aR:{h:[2.6,7.6],z:[5.6,4.4]},aL:{h:[2.2,7.8],z:[-5.6,-4.4]}},
  {t:.12,hip:[0,-18.2],lean:0,R:{a:[.8,17.0],toe:[1.4,2.0]},L:{a:[-1.2,16.8],toe:[1.4,2.0]},aR:{h:[7.4,-8.2],z:[4.4,3.8]},aL:{h:[-1.4,8.6],z:[-5.8,-4.8]},head:[.1,-.4]},
  {t:.22,hip:[0,-18.0],lean:-.04,R:{a:[2.6,14.4],toe:[1.8,1.6]},L:{a:[-.6,15.0],toe:[1.6,1.8]},aR:{h:[9.0,-6.6],z:[4.2,3.6]},aL:{h:[-1.8,8.4],z:[-5.8,-4.8]},head:[.2,-.5]},
  {t:.36,hit:1,hip:[0,-15.2],lean:.3,R:{a:[2.4,14.4],toe:[2.4,.6]},L:{a:[-2.6,14.2],toe:[2.2,1.0]},aR:{h:[5.0,2.0],z:[5.4,3.8]},aL:{h:[1.8,8.0],z:[-5.6,-4.6]}},
  K(.55,{},STAND_K)]);
/* the field goal (12-08): the last stride with the left foot planting beside the ball and the right leg drawn back, the
   swing through it, and the follow-through with the leg up past his shoulder, arms out wide for balance, leaning back,
   up on the toes of the plant foot; then he comes down and stands watching it go */
const KICK=seq([
  {t:0,hip:[0,-16.4],lean:.2,R:{a:[-7.2,12.2],toe:[-.6,2.3]},L:{a:[2.2,16.0],toe:[2.4,.6]},aR:{h:[-3.4,5.4],z:[5.6,4.0]},aL:{h:[4.0,-.8],z:[-6.0,-6.8]},head:[.4,-.2]},
  {t:.07,hip:[0,-16.2],lean:.12,tw:-.12,R:{a:[-2.4,14.2],toe:[1.2,2.0]},L:{a:[1.4,16.0],toe:[2.4,.6]},aR:{h:[-4.2,3.6],z:[5.8,5.0]},aL:{h:[3.0,-2.2],z:[-6.2,-7.6]},head:[.3,-.2]},
  {t:.12,hit:1,hip:[0,-16.6],lean:.02,tw:.05,R:{a:[4.6,15.4],toe:[2.4,.3]},L:{a:[.8,16.4],toe:[2.4,.6]},aR:{h:[-3.2,1.0],z:[5.8,6.2]},aL:{h:[2.0,-3.0],z:[-6.2,-7.8]},head:[.2,-.1]},
  {t:.2,hip:[0,-17.4],lean:-.12,tw:.22,roll:.04,R:{a:[13.4,-2.6],toe:[2.0,-1.4]},L:{a:[-.4,17.2],toe:[1.8,1.8]},aR:{h:[-3.6,-2.4],z:[6.0,6.6]},aL:{h:[3.4,-5.2],z:[-5.8,-7.2]},head:[0,-.5]},
  {t:.3,hip:[0,-18.0],lean:-.24,tw:.3,roll:.05,R:{a:[11.4,-11.6],toe:[1.6,-1.8]},L:{a:[-1.0,17.7],toe:[1.4,2.1]},aR:{h:[-4.2,-4.0],z:[5.8,6.8]},aL:{h:[4.0,-6.0],z:[-5.6,-7.0]},head:[-.1,-.6]},
  {t:.42,hip:[0,-17.6],lean:-.12,tw:.18,R:{a:[9.0,-1.0],toe:[2.0,-1.0]},L:{a:[-.6,17.3],toe:[1.8,1.8]},aR:{h:[-2.6,-1.0],z:[5.8,5.6]},aL:{h:[3.0,-3.0],z:[-5.8,-6.0]},head:[0,-.5]},
  {t:.56,hit:1,hip:[0,-16.6],lean:.14,tw:.06,R:{a:[4.6,15.6],toe:[2.4,.6]},L:{a:[-1.8,16.0],toe:[2.0,1.4]},aR:{h:[1.0,6.0],z:[5.6,4.6]},aL:{h:[2.0,4.6],z:[-5.6,-4.6]},head:[.2,-.5]},
  {t:.8,hip:[0,-17.3],lean:.06,R:{a:[2.6,16.6],toe:[2.4,.6]},L:{a:[-2.4,16.4],toe:[2.2,1.0]},aR:{h:[1.6,8.4],z:[5.8,4.6]},aL:{h:[2.0,8.2],z:[-5.8,-4.6]},head:[0,-.8]}]);
/* ═══ FIRST-DOWN CELEBRATIONS (12-08) ═══ now and then, instead of the point, the man who moved the chains puts on a show.
   The arms are placed in the round (A3: the hand from his shoulder, forward, down and to his right; then the way the elbow
   points), so they can go out to the sides where the camera in front of him sees them; yaw turns his whole body. */
const A3=(x,y,z,px,py,pz)=>({h3:[x,y,z],p:[px,py,pz]});
const AR0=A3(1.6,8.4,-.9,-1,.1,.4), AL0=A3(2.0,8.2,.9,-1,.1,-.4);
const ST3={hip:[0,-17.4],lean:.15,R:{a:[2.4,16.6],toe:[2.4,.6]},L:{a:[-2.8,16.4],toe:[2.2,1.0]},aR:AR0,aL:AL0};
/* down in a squat, knees out */
const sq=h=>({hip:[0,-h],R:{a:[1.4,h-.2],toe:[2.4,.6],z:[4.6,3.2,3.4]},L:{a:[1.0,h-.2],toe:[2.4,.6],z:[-4.6,-3.2,-3.4]}});
/* the scuba (user 12-08): one hand over his nose and mouth, the other arm straight out in front of him, and that hand flicking
   up and down, quick, his knees opening and closing to the beat. Seen three-quarter on, where the arm out in front shows. */
const MOUTH=A3(3.4,-3.0,-5.2,0,.6,1), FIN=(dy,dz)=>A3(10.6,dy,dz,0,1,0);
const SCK=[K(0,{},ST3),{t:.18,hip:[0,-17.0],lean:.08,R:{a:[2.0,16.8],toe:[2.4,.6],z:[2.8,3.0,3.2]},L:{a:[-1.4,16.8],toe:[2.4,.6],z:[-2.8,-3.0,-3.2]},aR:MOUTH,aL:FIN(.4,1.2),head:[.2,-.3]}];
for(let i=0;i<14;i++){ const up=i%2===0, t=.28+i*.1;
  const kz=Math.floor(i/2)%2?.8:5.0;   /* the knees open and close to the beat (Know Your Meme, via Yahoo, 12-08) */
  SCK.push({t,hip:[0,up?-16.6:-16.1],lean:.1,roll:(Math.floor(i/2)%2?1:-1)*.05,R:{a:[1.8,up?16.3:15.8],toe:[2.4,.6],z:[kz,3.0,3.2]},L:{a:[-1.2,up?16.3:15.8],toe:[2.4,.6],z:[-kz,-3.0,-3.2]},
    aR:MOUTH,aL:FIN(up?-2.6:3.0,1.2),head:[.2,up?-.4:-.2]}); }
SCK.push({t:1.72,hip:[0,-17.1],lean:.08,R:{a:[2.0,16.8],toe:[2.4,.6],z:[2.8,3.0,3.2]},L:{a:[-1.4,16.8],toe:[2.4,.6],z:[-2.8,-3.0,-3.2]},aR:MOUTH,aL:FIN(.4,1.2),head:[.2,-.3]},K(1.98,{},ST3));
const SCUBA=seq(SCK);
/* the machine gun: down in a wide stance with the ball for a gun at his hip, he sprays the crowd from one side to the
   other, every shot kicking him back; then he blows the smoke off the barrel and holsters it */
const MGL={R:{a:[1.2,15.2],toe:[2.4,.6],z:[4.4,5.0,5.2]},L:{a:[.2,15.2],toe:[2.4,.6],z:[-4.4,-5.0,-5.2]}};
const mgK=(t,r,yw)=>Object.assign({t,hip:[0,r?-15.0:-15.4],lean:r?.13:.22,yaw:yw,tw:yw*.3,head:r?[-.1,-.4]:[.2,-.2],
  aR:A3(r?5.0:5.8,4.6,-2.0,-.4,.3,1),aL:A3(r?7.8:8.6,2.0,5.4,0,.6,-1)},cp(MGL));
const MGK=[K(0,{},ST3),mgK(.2,0,-1.0)];
for(let i=0;i<24;i++) MGK.push(mgK(.25+i*.05,i%2,-1.0+2.0*i/23));
MGK.push({t:1.62,hip:[0,-17.0],lean:0,R:{a:[1.8,16.8],toe:[2.4,.6],z:[3.0,3.4,3.6]},L:{a:[-.6,16.8],toe:[2.4,.6],z:[-3.0,-3.4,-3.6]},aR:A3(3.2,-3.2,-4.0,0,.5,1),aL:AL0,head:[.3,-.2]},
  {t:1.88,hip:[0,-17.1],lean:-.02,R:{a:[1.8,16.8],toe:[2.4,.6],z:[3.0,3.4,3.6]},L:{a:[-.6,16.8],toe:[2.4,.6],z:[-3.0,-3.4,-3.6]},aR:A3(3.0,-3.4,-4.2,0,.5,1),aL:AL0,head:[.3,-.3]},
  {t:2.08,hip:[0,-17.2],lean:.08,R:{a:[2.0,16.6],toe:[2.4,.6]},L:{a:[-1.6,16.6],toe:[2.2,1.0]},aR:A3(.4,7.0,1.4,-1,0,.5),aL:AL0},
  K(2.3,{},ST3));
const MGUN=seq(MGK);
/* the Griddy: a skip from foot to foot, kicking each heel up behind him, the arms swinging side to side across his
   body, and to finish, his hands round his eyes like goggles */
const GSW=s=>s<0?{aR:A3(4.4,6.0,-8.0,-.3,.4,1),aL:A3(3.6,6.4,-4.2,-.3,.4,-1)}:s>0?{aR:A3(3.6,6.4,4.2,-.3,.4,1),aL:A3(4.4,6.0,8.0,-.3,.4,-1)}:{aR:A3(4.6,7.0,-1.6,-.3,.4,1),aL:A3(4.6,7.0,1.6,-.3,.4,-1)};
const gA=t=>Object.assign({t,hit:1,hip:[0,-17.6],lean:.12,roll:-.08,tw:.2,R:{a:[-6.6,10.2],toe:[-.8,2.2],z:[2.4,2.0,1.8]},L:{a:[1.0,17.0],toe:[2.4,.6]}},GSW(-1));
const gB=t=>Object.assign({t,hit:1,hip:[0,-17.6],lean:.12,roll:.08,tw:-.2,L:{a:[-6.6,10.2],toe:[-.8,2.2],z:[-2.4,-2.0,-1.8]},R:{a:[1.0,17.0],toe:[2.4,.6]}},GSW(1));
const gM=t=>Object.assign({t,hip:[0,-18.8],lean:.1,R:{a:[1.4,17.4],toe:[1.6,1.9]},L:{a:[-.6,17.4],toe:[1.6,1.9]}},GSW(0));
const GOG=(t,r)=>({t,hip:[0,-17.0],lean:-.04,roll:r,R:{a:[1.6,16.8],toe:[2.4,.6],z:[3.0,3.6,3.8]},L:{a:[-.4,16.8],toe:[2.4,.6],z:[-3.0,-3.6,-3.8]},aR:A3(3.0,-4.6,-3.4,0,.3,1),aL:A3(3.0,-4.6,3.4,0,.3,-1),head:[0,-.4]});
const GRIDDY=seq([K(0,{},ST3),gM(.13),gA(.26),gM(.39),gB(.52),gM(.65),gA(.78),gM(.91),gB(1.04),gM(1.17),gA(1.3),gM(1.43),gB(1.56),GOG(1.72,0),GOG(1.86,.06),GOG(2.0,-.06),GOG(2.14,0),K(2.38,{},ST3)]);
/* the bow and arrow: side on, the ball for a bow held out high, he draws the string back to his cheek, holds it, lets it
   fly with the hand snapping back past his ear, and shades his eyes to watch it go */
const BWL={R:{a:[4.8,15.8],toe:[2.4,.6]},L:{a:[-4.6,15.8],toe:[2.2,1.0]}}, BOWA=A3(9.2,-5.6,2.0,0,1,-.6);
const bw=(t,o)=>Object.assign({t,hip:[0,-16.8],lean:-.1,tw:-.3,aL:BOWA},cp(BWL),o);
const BOWAR=seq([K(0,{},ST3),
  bw(.2,{lean:.02,aR:A3(7.0,-4.8,-6.5,0,1,.3),head:[.3,-.3]}),
  bw(.62,{lean:-.12,aR:A3(1.0,-4.2,-4.0,-1,-.2,.5),head:[.3,-.5]}),
  bw(.78,{lean:-.12,aR:A3(.8,-4.3,-4.0,-1,-.2,.5),head:[.3,-.5]}),
  bw(.92,{lean:-.12,aR:A3(1.1,-4.1,-4.0,-1,-.2,.5),head:[.3,-.5]}),
  bw(1.0,{hit:1,lean:-.16,aR:A3(-3.4,-4.6,-2.0,-1,.3,.5),head:[.4,-.7]}),
  bw(1.35,{lean:-.15,aR:A3(-3.6,-4.4,-2.0,-1,.3,.5),head:[.4,-.8]}),
  bw(1.62,{lean:.05,tw:0,aR:A3(2.8,-5.2,-3.2,0,.4,1),aL:A3(2.0,7.6,1.4,-1,.1,-.4),head:[.4,-.6]}),
  bw(1.95,{lean:.05,tw:0,aR:A3(2.8,-5.0,-3.2,0,.4,1),aL:A3(2.0,7.8,1.2,-1,.1,-.4),head:[.5,-.6]}),
  K(2.2,{},ST3)]);
/* the spin and flex: a dip, a full turn up on one toe with his arms out (the game turns him through every way he can
   face), down into a crouch with the arms bowed in front of him, then up into a double biceps with a roar */
const SPP={hip:[0,-18.0],lean:0,R:{a:[.4,17.4],toe:[1.0,2.3]},L:{a:[3.0,9.6],toe:[1.8,1.6],z:[-3.4,-2.6,-2.6]},aR:A3(.4,.6,10.8,0,1,0),aL:A3(.4,.6,-10.8,0,1,0)};
const FLX=(t,dy)=>({t,hip:[0,-17.0],lean:-.1,R:{a:[1.8,16.6],toe:[2.4,.6],z:[3.4,4.0,4.2]},L:{a:[-.4,16.6],toe:[2.4,.6],z:[-3.4,-4.0,-4.2]},aR:A3(.6,dy,1.8,0,.2,1),aL:A3(.6,dy,-1.8,0,.2,-1),head:[-.1,-.6]});
const CRAB=(t,l,hit)=>({t,hit,hip:[0,-15.6],lean:l,R:{a:[1.8,15.4],toe:[2.4,.6],z:[3.8,4.6,4.8]},L:{a:[-.2,15.4],toe:[2.4,.6],z:[-3.8,-4.6,-4.8]},aR:A3(4.0,6.0,-3.4,0,-.2,1),aL:A3(4.0,6.0,3.4,0,-.2,-1),head:[.3,-.2]});
const SPINFLEX=seq([K(0,{},ST3),
  {t:.1,hip:[0,-15.8],lean:.3,R:{a:[2.0,15.6],toe:[2.4,.6]},L:{a:[-1.6,15.6],toe:[2.4,.6]},aR:A3(3.0,6.4,-1.6,-1,0,.4),aL:A3(3.0,6.4,1.6,-1,0,-.4)},
  K(.18,{},SPP),K(.62,{},SPP),CRAB(.74,.42,1),CRAB(.92,.5),CRAB(1.08,.44),
  FLX(1.3,-6.0),FLX(1.48,-6.6),FLX(1.66,-5.8),FLX(1.9,-6.2),K(2.2,{},ST3)]);
/* the sprinkler: one hand behind his head, the other arm out in front, he turns across the crowd a tick at a time,
   bobbing with each tick, then sweeps back the other way in one go */
const SPL={R:{a:[2.2,16.0],toe:[2.4,.6],z:[3.2,3.8,4.0]},L:{a:[-1.0,16.0],toe:[2.4,.6],z:[-3.2,-3.8,-4.0]}};
const spk=(t,yw,b)=>Object.assign({t,hip:[0,b?-16.4:-16.8],lean:.08,yaw:yw,tw:yw*.25,aR:A3(10.2,-.6,-2.4,0,1,.3),aL:A3(-1.0,-5.0,3.2,0,-.3,-1),head:[.2,-.3]},cp(SPL));
const SPK=[K(0,{},ST3),spk(.18,-1.0,0)];
for(let k=0;k<8;k++){ const t0=.3+k*.17, y=-1.0+k*2/7; SPK.push(spk(t0,y,1),spk(t0+.11,y,0)); }
SPK.push(spk(1.9,-1.0,0),K(2.2,{},ST3));
const SPRINK=seq(SPK);
/* ═══ BOLDER MOVES (12-08) ═══ */
/* the one-hander: off one foot with the knee driving up, he throws himself back, twisted round to the ball, the catching
   hand up and behind his head and the other arm flung out wide; he snags it at the top, pulls it in coming down, lands
   on the one foot and is running again */
const RUNA={hip:[0,-16.8],lean:.3,R:{a:[3.4,15.6],toe:[2.4,.6]},L:{a:[-4.2,14.8],toe:[1.4,2.0]},aR:A3(3.0,6.0,-1.0,-1,.2,.4),aL:A3(2.6,6.4,1.0,-1,.2,-.4)};
const ONEX=seq([K(0,{},RUNA),
  {t:.1,hip:[0,-17.8],lean:.05,tw:-.25,R:{a:[-1.0,16.8],toe:[1.0,2.3]},L:{a:[5.0,10.4],toe:[2.0,1.6]},aR:A3(1.4,-9.6,1.0,0,-.2,1),aL:A3(-4.0,5.0,-6.0,0,.2,-1),head:[0,-.6]},
  {t:.22,hip:[0,-19.8],lean:-.42,roll:.18,tw:-.45,R:{a:[-6.0,12.0],toe:[-.8,2.2]},L:{a:[4.6,9.8],toe:[2.0,1.6]},aR:A3(-3.6,-10.2,2.0,0,-.3,1),aL:A3(-1.0,3.0,-10.0,0,1,0),head:[-.4,-.8]},
  {t:.32,hip:[0,-18.6],lean:-.2,roll:.08,tw:-.15,R:{a:[-4.0,13.4],toe:[-.6,2.3]},L:{a:[2.6,14.6],toe:[2.4,.6]},aR:A3(2.0,-2.0,-2.0,-1,.2,.6),aL:A3(1.0,4.0,-7.0,0,1,-.3),head:[-.1,-.5]},
  {t:.42,hit:1,hip:[0,-16.4],lean:.25,R:{a:[-4.6,13.6],toe:[1.0,2.3]},L:{a:[1.4,16.2],toe:[2.4,.6]},aR:A3(3.0,3.0,-2.6,-1,.3,.6),aL:A3(2.6,6.0,1.0,-1,.2,-.4)},
  K(.52,{aR:A3(3.0,3.0,-2.6,-1,.3,.6)},RUNA)]);
/* the spin move: he plants, gets low, and goes right round on the planted foot (the game turns him through every way he
   can face), the ball tucked high and tight, the free arm and the free leg swung wide round with him, and out of it running */
const SPA=A3(3.0,2.4,-3.0,-1,.4,.6);
const SPINMV=seq([
  {t:0,hip:[0,-16.2],lean:.3,R:{a:[1.6,16.0],toe:[2.4,.6]},L:{a:[-3.4,14.4],toe:[1.4,2.0]},aR:SPA,aL:A3(2.6,6.0,1.0,-1,.2,-.4)},
  {t:.12,hit:1,hip:[0,-15.4],lean:.38,roll:-.18,R:{a:[.4,15.4],toe:[2.4,.6]},L:{a:[-1.0,13.6],toe:[1.4,2.0],z:[-2.6,-7.4,-8.0]},aR:SPA,aL:A3(2.0,1.0,-9.6,0,1,-.3),head:[.3,-.2]},
  {t:.24,hip:[0,-15.2],lean:.4,roll:-.22,R:{a:[.4,15.2],toe:[2.4,.6]},L:{a:[-4.0,13.0],toe:[-.6,2.3],z:[-2.4,-5.0,-5.4]},aR:SPA,aL:A3(-2.0,.6,-9.8,0,1,-.3),head:[.3,-.2]},
  {t:.36,hip:[0,-15.8],lean:.36,roll:-.1,R:{a:[-.6,15.6],toe:[1.6,1.9]},L:{a:[3.4,14.2],toe:[2.4,.6],z:[-2.4,-3.6,-3.8]},aR:SPA,aL:A3(2.0,3.0,-7.0,0,1,-.3),head:[.3,-.3]},
  {t:.48,hip:[0,-16.6],lean:.3,R:{a:[-2.6,15.2],toe:[1.4,2.0]},L:{a:[3.4,15.4],toe:[2.4,.6]},aR:SPA,aL:A3(3.0,5.0,1.0,-1,.2,-.4)}]);
/* ── into STATES3 ── (the frame lists are made once each, when first drawn) */
const lazy=f=>{ let v=null; return ()=>v||(v=f()); };
const reachF=lazy(()=>catchSet(REACH,planted('reach',[3.4,3.6]))), lowF=lazy(()=>catchSet(LOW,planted('catchLow',[3.0,3.2]))), oneF=lazy(()=>catchSet(ONE,planted('oneHand',[3.0,3.2])));
S3.dive={frames:()=>DIVE.frames};
S3.down={frames:()=>DOWN_F.frames};
S3.downB={frames:()=>DOWN_B.frames};
S3.fallB={frames:()=>DOWN_B.frames};
S3.slip={frames:()=>SLIP.frames};
S3.fallF={frames:()=>TRIP.frames};
S3.getup={frames:()=>UP_F.frames.concat(UP_B.frames)};
S3.getupS={frames:()=>sceneUps().list};
S3.reach={frames:reachF}; S3.catchLow={frames:lowF}; S3.oneHand={frames:oneF};
const basketF=lazy(()=>catchSet(BASKET,planted('reach',[3.4,3.6]))), backF=lazy(()=>catchSet(BACKSH,planted('reach',[3.4,3.6]))), cradleF=lazy(()=>catchSet(CRADLE,planted('catchLow',[3.0,3.2]))), juggleF=lazy(()=>catchSet(JUGGLE,planted('catchLow',[3.0,3.2])));
S3.basket={frames:basketF}; S3.backShoulder={frames:backF}; S3.cradle={frames:cradleF}; S3.juggle={frames:juggleF};
S3.slide={frames:()=>SLIDE.frames}; S3.tdFall={frames:()=>TDFALL.frames};
S3.point={frames:()=>POINT.frames}; S3.helpUp={frames:()=>HELPUP.frames}; S3.highFive={frames:()=>HIGHFIVE.frames};
S3.leap={frames:()=>LEAP.frames};
S3.kick={frames:()=>KICK.frames};
S3.scuba={frames:()=>SCUBA.frames}; S3.mgun={frames:()=>MGUN.frames}; S3.griddy={frames:()=>GRIDDY.frames};
S3.oneHandX={frames:()=>ONEX.frames}; S3.spinMove={frames:()=>SPINMV.frames};
S3.bowArrow={frames:()=>BOWAR.frames}; S3.spinFlex={frames:()=>SPINFLEX.frames}; S3.sprinkler={frames:()=>SPRINK.frames};
/* the runs and their clocks, for painted-wire.js: which state draws each run and where its frames start */
const SEQ={dive:{st:'dive',s:DIVE,o:0},downF:{st:'down',s:DOWN_F,o:0},downB:{st:'downB',s:DOWN_B,o:0},fallB:{st:'fallB',s:DOWN_B,o:0},
  slip:{st:'slip',s:SLIP,o:0},trip:{st:'fallF',s:TRIP,o:0},upF:{st:'getup',s:UP_F,o:0},upB:{st:'getup',s:UP_B,o:UP_F.frames.length},leap:{st:'leap',s:LEAP,o:0},kick:{st:'kick',s:KICK,o:0},scuba:{st:'scuba',s:SCUBA,o:0},oneHandX:{st:'oneHandX',s:ONEX,o:0},spinMove:{st:'spinMove',s:SPINMV,o:0},mgun:{st:'mgun',s:MGUN,o:0},griddy:{st:'griddy',s:GRIDDY,o:0},bowArrow:{st:'bowArrow',s:BOWAR,o:0},spinFlex:{st:'spinFlex',s:SPINFLEX,o:0},sprinkler:{st:'sprinkler',s:SPRINK,o:0},slide:{st:'slide',s:SLIDE,o:0},tdFall:{st:'tdFall',s:TDFALL,o:0},point:{st:'point',s:POINT,o:0},helpUp:{st:'helpUp',s:HELPUP,o:0},highFive:{st:'highFive',s:HIGHFIVE,o:0}};
/* the get-up after a tackle scene, for that scene and man (A or B): {o, s, fam}, or null if the scene leaves him standing */
const sceneUp=(kind,role)=>{ const u=sceneUps().map[kind+role]; return u?{st:'getupS',o:u.o,s:u.s,fam:u.fam}:null; };
G.FLUID3={SEQ,LEGS,stageAt,STAGES:{reach:REACH.length,catchLow:LOW.length,oneHand:ONE.length,basket:BASKET.length,backShoulder:BACKSH.length,cradle:CRADLE.length,juggle:JUGGLE.length},seq,path,sceneUp,keyOf};
})(window);

/* ─── scenes3.js ─── */
/* ═══ THE TWO-MAN SCENES, PAINTED ═══
   Each scene (the tackles, the pass plays, the edge catches, the carrier's moves) is still its list of keyframes for the
   carrier (B) and the other man (A), easing from one to the next. What changes is how a moment of it becomes a picture:
   the scene is sampled fifteen times a second, each sample written down as marks (where his hip, knees, feet, elbows and
   hands are), given its depth, and painted like every other frame, from the side, from behind or from in front. A frame
   is picked by the scene's own clock, so the motion is the same as before and every picture is a painting.
   Second pass (12-06): the in-betweens no longer ease to a stop at every keyframe, which made each scene move like a
   string of poses. Each number now runs on one smooth path through all its keys, so he keeps moving through a pose; a
   body coming down to the grass is still falling fast when it lands and bounces, instead of slowing to a gentle touch;
   and his arms (and his legs, once he's going down) trail the body on springs, so they flop and follow through and
   settle a beat after the body stops. Sampled twenty times a second. The keyframes themselves are unchanged.
   Marks are in sprite pixels with his feet on the ground at 0 (the scene's hip height already in them). */
(function(G){
'use strict';
const FPS=20, PU_=typeof PU!=='undefined'?PU:.36;
const ZD={kR:2.5,aR:2.6,tR:2.6,kL:-2.5,aL:-2.6,tL:-2.6,eR:5.6,hR:4.2,eL:-5.6,hL:-4.2};
const r2=v=>Math.round(v*100)/100;
/* one keyframe sample to marks */
function marks(q){ const P=buildSide(q[2],[[q[3],q[4]],[q[5],q[6]]],[[q[7],q[8]],[q[9],q[10]]],0), dy=(50-q[1])*PU_;
  const pt=p=>[r2(p[0]*PU_),r2(p[1]*PU_+dy)], H=P.legs[0][0], S=P.arms[0][0];
  const lean=Math.atan2(S[0]-H[0],-(S[1]-H[1]))-Math.atan2(.5,30);
  const leg=(l,s)=>({knee:[...pt(l[1]),s*ZD.kR],ankle:[...pt(l[2]),s*ZD.aR],toe:[...pt(l[3]),s*ZD.tR]});
  /* (12-11) a keyframe may carry five more numbers: roll (the body tipped toward the camera), twist (the shoulders turned,
     near one forward when positive), yaw (the whole man turned on the spot), and how far each hand comes in across the body
     (near, far). The arms ride with the shoulders when they twist, so a turn throws the arms with it. */
  const tw=q[13]||0, th=Math.asin(Math.max(-.95,Math.min(.95,tw/5.5))), sx=Math.cos(lean)*5.5*Math.sin(th), sy=Math.sin(lean)*5.5*Math.sin(th);
  const pa=(p,s)=>{ const v=pt(p); return [r2(v[0]+s*sx),r2(v[1]+s*sy)]; };
  const arm=(a,s,dz)=>({elbow:[...pa(a[1],s),r2(s*ZD.eR+dz*.5)],hand:[...pa(a[2],s),r2(s*ZD.hR+dz)]});
  const F={hip:pt(H),lean:r2(lean),legR:leg(P.legs[0],1),legL:leg(P.legs[1],-1),armR:arm(P.arms[0],1,q[15]||0),armL:arm(P.arms[1],-1,q[16]||0),lie:1};
  if(q[12]) F.roll=r2(q[12]); if(tw) F.tw=r2(tw); return F; }
/* one number's path through its keys: a monotone cubic, through every key without overshooting between two, moving
   through a key rather than stopping at it, at rest at the start and the end. At a hit it arrives fast, leaves gently. */
function path(ts,vs,hits){ const n=ts.length; if(n===1) return ()=>vs[0];
  const d=[], mL=new Array(n).fill(0), mR=new Array(n).fill(0);
  for(let i=0;i<n-1;i++) d.push((vs[i+1]-vs[i])/Math.max(1e-6,ts[i+1]-ts[i]));
  for(let i=1;i<n-1;i++){ const a=d[i-1], b=d[i];
    if(hits&&hits[i]){ mL[i]=a*1.45; mR[i]=b*.5; continue; }
    if(a*b<=0) continue;
    const h0=ts[i]-ts[i-1], h1=ts[i+1]-ts[i], w1=2*h1+h0, w2=h1+2*h0; mL[i]=mR[i]=(w1+w2)/(w1/a+w2/b); }
  return t=>{ if(t<=ts[0]) return vs[0]; if(t>=ts[n-1]) return vs[n-1]; let i=0; while(i<n-2&&t>ts[i+1]) i++;
    const h=ts[i+1]-ts[i], s=(t-ts[i])/h, s2=s*s, s3=s2*s;
    return (2*s3-3*s2+1)*vs[i]+(s3-2*s2+s)*h*mR[i]+(-2*s3+3*s2)*vs[i+1]+(s3-s2)*h*mL[i+1]; }; }
/* the springs a limb trails its body on, per angle of the keyframe: [how quick (Hz), how damped]. Thighs and upper arms
   stiffer, shins and forearms looser, so the far end of a limb lags most and whips past before it settles. */
const SPR={3:[7.5,.7],4:[5.6,.5],5:[7.5,.7],6:[5.6,.5],7:[5.8,.5],8:[4.4,.4],9:[5.8,.5],10:[4.4,.4]};
function smooth(kfs,len){ const ts=kfs.map(k=>k[0]), n=Math.ceil(len*FPS)+1, hip=kfs.map(k=>k[1]);
  /* where he lands: the hip at a low point it came down to. Everything but his travel arrives there moving, so the
     body stops dead on the grass and the limbs, still swinging, flop on past and settle */
  const hits=hip.map((v,i)=>i>0&&i<hip.length-1&&v<hip[i-1]-3&&v<=hip[i+1]+1.5);
  const W=Math.max(...kfs.map(k=>k.length-1)), P=[]; for(let j=1;j<=W;j++) P[j]=path(ts,kfs.map(k=>k[j]||0),j<=10||j===13?hits:null);
  const sp={}; for(const j in SPR) sp[j]={x:P[j](0),v:0};
  const out=[]; let tt=0;
  for(let i=0;i<n;i++){ const t=Math.min(len,i/FPS);
    while(tt<t-1e-9){ const h=Math.min(1/480,t-tt); tt+=h; for(const j in SPR){ const w=2*Math.PI*SPR[j][0], z=SPR[j][1], s=sp[j]; s.v+=(w*w*(P[j](tt)-s.x)-2*z*w*s.v)*h; s.x+=s.v*h; } }
    const q=[t]; for(let j=1;j<=W;j++) q[j]=P[j](t);
    /* standing, his feet stay where the scene puts them; going down, his legs trail too */
    const low=Math.max(0,Math.min(1,(34-q[1])/12));
    for(const j in SPR){ q[j]+=(sp[j].x-q[j])*(+j<=6?low:1); }
    out.push(q); }
  return out; }
const cache={};
/* a scene's frames for one role: {dt, frames:[F...], len} */
function track(kind,role){ const key=kind+role; if(cache[key]) return cache[key];
  const sc=SCENES[kind], R=sc&&sc[role]; if(!R) return null;
  const qs=smooth(R.k,sc.len), frames=qs.map(marks);
  return cache[key]={dt:1/FPS,len:sc.len,frames,qs,face:R.face}; }
/* the frame for a moment of the scene */
function frameAt(kind,role,t){ const T=track(kind,role); if(!T) return null; const i=Math.max(0,Math.min(T.frames.length-1,Math.round(Math.min(t,T.len)*FPS))); return {i,F:T.frames[i]}; }
G.SCENES3={FPS,track,frameAt,marks,smooth,kinds:()=>Object.keys(SCENES)};
})(window);

/* ─── painted-wire.js ─── */
/* ═══ PAINTED PLAYERS ═══ (12-06)
   Every man the game draws is a painted frame now, never a jointed figure. This file sits between the old sprite code and
   the engine and swaps in the painted versions of what the engine asks for:
     renderSprite  a man in a state, a frame and a view: his painted picture (painted once per view, state and frame,
                   coloured per kit and skin; the old cache in sprite() keeps the coloured copies)
     fiOf          also knows the carry (the run with the ball, frame for frame) and the throw with the ball
     handPoint     where his painted hands are, for the ball while he catches it or lies on it
     drawScene     the two-man scenes, each moment a painted frame of the scene, picked by the scene's clock
     paintedBall   whether a frame has the ball painted into it, so the engine leaves its own ball out
     paintedFrame  (second pass) which frame of the looser falls, dives, catches and get-ups he's in, by their own
                   clock: a dive runs on through the landing and the slide however the game cuts it, a reach keeps
                   his legs running, a caught ball is pulled into the carry, and a man on the grass gets up
     drawPlayer    the same as before, except a man going down or getting up throws a shadow as long as his body is
                   on the grass in that very frame
   The pictures come from the files above this one (painted.js, body3.js and the frame lists, fluid3.js for the second pass). */
(function(){
'use strict';
const P=window.PAINTED, B3=window.BODY3, DROP_=.9;
const FR={};
function framesOf(state){ if(FR[state]) return FR[state];
  const f=state==='run'?RUN3.run():state==='carry'?RUN3.carry():STATES3[state]?STATES3[state].frames():RUN3.run();
  return FR[state]=f; }
const frameOf=(state,fi)=>{ const f=framesOf(state); return f[Math.max(0,Math.min(f.length-1,fi|0))]; };
/* the painted picture (parts and tones) for a view, state and frame: kit and skin come later */
const PIC=new Map();
/* (12-30) THE SAME BODY SEEN THE SAME WAY IS THE SAME PICTURE, whatever the move is called: a pose that is held, the way up out of two falls, a stance another move begins with. It is drawn once and kept once. by: what it is told by, two numbers
   made from everything the drawing goes by; one in seventeen of what is made ahead turned out to be there already */
const SAME=new Map(), by=(F,view,o)=>{ const s=view+JSON.stringify(o)+JSON.stringify(F); let a=0x811c9dc5, b=0x1505; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c,16777619); b=Math.imul(b,33)+c|0; } return (a>>>0)*2097152+((b>>>0)&2097151); };
window.sameDrawing=(F,view,o,make)=>{ const k=by(F,view,o); let p=SAME.get(k); if(!p){ p=make(); SAME.set(k,p); sameDrawing.n++; } return p; }; sameDrawing.n=0;
const known=(view,state,fi,plain)=>{ const p=SAME.get(by(frameOf(state,fi),view,{plain:plain?1:0})); if(p) PIC.set(view+'|'+state+'|'+fi+'|'+(plain?1:0),p); return !!p; };
function pic(view,state,fi,plain){ const key=view+'|'+state+'|'+fi+'|'+(plain?1:0); let p=PIC.get(key);
  if(!p){ const F=frameOf(state,fi); p=sameDrawing(F,view,{plain:plain?1:0},()=>B3.drawView(F,view,{plain})); PIC.set(key,p); } return p; }
window.renderSprite=function(k,view,state,fi,num,si){ const c=KIT[k]; return P.color(pic(view,state,fi,c&&c.plain),c,SKIN[si]); };
const fiOld=window.fiOf, FL=window.FLUID3;
/* the falls had three frames each and the old fiOf stops them at the third; the second pass has many more */
window.fiOf=function(state,f){ if(FL&&(state==='fallF'||state==='fallB'||state==='slip')) return Math.max(0,Math.floor(f||0));
  return fiOld(state==='carry'?'run':state==='throwB'?'throw':state,f); };
window.paintedBall=function(state,f){ if(state!=='carry'&&state!=='throwB'&&state!=='truck'&&state!=='stiff'&&state!=='hurdle') return false; const F=frameOf(state,fiOf(state,f)); return !!(F&&F.ball); };
/* (12-08) which hand has the ball through each first-down celebration (the machine gun holds it in both) */
const BALLH={scuba:'L',mgun:'mid',griddy:'R',bowArrow:'L',spinFlex:'R',sprinkler:'R',spinMove:'R'};
window.handPoint=function(state,f,facing,s){ const view=viewOf(facing), F=frameOf(state,fiOf(state,f)), K=B3.points(F,view,{}), a=K.handR, b=K.handL, bh=BALLH[state];
  const h=bh==='R'?a:bh==='L'?b:(state==='oneHand'||state==='oneHandX'||state==='reach'||state==='tdFall')?(a[1]<b[1]?a:b):[(a[0]+b[0])/2,(a[1]+b[1])/2], m=mirrored(facing)?-1:1;
  return [m*h[0]*s,(h[1]+DROP_)*s]; };
/* (12-08) where his head is, from his feet, for the breath in the snow: the same skeleton the picture is painted from */
const HEADP=new Map();
window.headPoint=function(state,f,facing,s){ const view=viewOf(facing), fi=fiOf(state,f), key=view+'|'+state+'|'+fi; let h=HEADP.get(key);
  if(!h){ const F=frameOf(state,fi); h=F?B3.points(F,view,{}).head:[0,-27]; HEADP.set(key,h); } const m=mirrored(facing)?-1:1; return [m*h[0]*s,(h[1]+DROP_)*s]; };
/* the scenes: one painted picture per scene, man, frame, view and slant, coloured per kit and skin */
const SZ={W:KW,H:KH,X:KX,Y:KY}, SPIC=new Map(), SIMG=new Map(), NOKIT={};
function sceneBase(kind,role,i,view,tilt,plain){ const key=kind+'|'+role+'|'+i+'|'+view+'|'+tilt+'|'+plain; let e=SPIC.get(key);
  if(!e){ const F=SCENES3.track(kind,role).frames[i], K=B3.points(F,view,{tilt});
    e={key,pic:B3.drawView(F,view,{size:SZ,tilt,plain}),pts:[K.head,K.ankleR,K.toeR,K.ankleL,K.toeL,K.hip],hR:K.handR,hL:K.handL}; SPIC.set(key,e); }
  return e; }
function scenePic(k,si,kind,role,i,view,tilt){ const c=KIT[k], e=sceneBase(kind,role,i,view,tilt,c&&c.plain?1:0);
  /* kept per kit, not per side: every game dresses both sides afresh and a replay swaps them, and pictures kept by side
     went on showing the last game's (or the other side's) colours in the tackles (user 12-06). A kit neither side wears
     any more (last game's) goes, pictures and all, so there are never more than the two in use. */
  const kk=c||NOKIT; let by=SIMG.get(kk);
  if(!by){ shelf(SIMG,120); by=new Map(); SIMG.set(kk,by); }
  const ik=e.key+'|'+si; let img=by.get(ik); if(!img){ img=P.color(e.pic,c,SKIN[si]); by.set(ik,img); }
  return {pts:e.pts,hR:e.hR,hL:e.hL,img}; }
/* (12-13) after a graphics reset the tackle pictures kept here are blank: the field drops them to be painted again */
window.paintedFlush=()=>SIMG.clear();
/* (12-25) whether a man's drawing has been made (its colouring is a tenth of the work): the pictures made before a play start with those (v6-pace.js) */
window.paintedHas=(view,state,fi)=>PIC.has(view+'|'+state+'|'+fi+'|0')||PIC.has(view+'|'+state+'|'+fi+'|1');
/* (12-11, user: "we have the ability to have 45-degree angles") a man in a scene can turn his whole body: a keyframe's turn
   (its 15th number) in eighths of a circle to his right, minus to his left, up to a quarter turn, swaps his picture for the
   three-quarter or the square-on one. Side on, to his right opens him to us. Side on the man behind is behind him, from
   behind he is beside him, so a keyframe may give the side-on turn apart (its 18th number). */
/* (12-11, spectacular plays) a keyframe's 19th number steps him sideways, to his right (who.lat -1 mirrors a scene: steps and turns the other way). The turn goes on round: past a quarter turn he shows the other side, a half turn has his back where his chest was, so a spin can go right round (8 = all the way). */
const TRING=[['side',1],['qfront',1],['front',1],['qfront',-1],['side',-1],['qback',-1],['back',1],['qback',1]], TBASE={side:0,front:2,back:6}, turnView=(base,n)=>TRING[((TBASE[base]+Math.round(n||0))%8+8)%8];
/* (12-23) he comes into a scene from where he was, in its first sixth of a second, instead of jumping to his place in it */
const CAME=new WeakMap();
function comeIn(who,role,t,bx,gy,s){ const w=who&&who.at&&who.at[role]; if(!w) return [0,0]; t-=who.c0||0; if(t>.2) return [0,0]; let c=CAME.get(w.p);
  if(!c||t<c.t-.001||c.end){ c={t,x:0,y:0}; if(t<.08){ const q=who.toS(w.x,w.y), x=(q[0]-bx)/s, y=(q[1]-(w.h||0)-gy)/s, n=Math.hypot(x,y), k=n>26?26/n:1; c.x=x*k; c.y=y*k; } CAME.set(w.p,c); } c.t=t; if(t>.16) c.end=1;
  const k=Math.pow(1-Math.max(0,Math.min(1,t/.16)),2); return [c.x*k*s,c.y*k*s]; }
window.drawScene=function(ctx,kind,t,x,y,dir,s,who){ const sc=SCENES[kind], v=dir==='up'||dir==='down', ds=sceneDir(dir); let hand=null;
  const it=['A','B'].filter(role=>sc[role]&&who[role]).map(role=>{ const R=sc[role], T=SCENES3.track(kind,role), i=Math.max(0,Math.min(T.frames.length-1,Math.round(Math.min(t,sc.len)*SCENES3.FPS))), q=T.qs[i];
    const m=ds*R.face, tilt=role==='A'?-1:1, base=v?(m>0?'back':'front'):'side', L=(who&&who.lat)||1, ln=q.length>18?q[18]*L:0, [view,f]=turnView(base,(!v&&q.length>17?q[17]:q[14])*L), dx=v?ds*ln*s:ds*q[11]*s, dy=v?-ds*q[11]*s*DK:ds*ln*s*DK;
    const bx=x+dx+(v&&role==='A'?(sc.wide||9)*s:0), gy=y+dy, o=comeIn(who,role,t,bx,gy,s); return {role,q,m,f,e:scenePic(who[role].k,who[role].si,kind,role,i,view,tilt),bx:bx+o[0],gy:gy+o[1]}; });
  /* (12-11) where on the screen the scene's men are (head, hands, feet), so the callout can sit clear of them */
  { let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; for(const {m,f,e,bx,gy} of it){ const mx=(v?1:m)*f; for(const pt of [...e.pts,e.hR,e.hL]){ const X=bx+mx*pt[0]*s, Y=gy+pt[1]*s; x0=Math.min(x0,X); x1=Math.max(x1,X); y0=Math.min(y0,Y); y1=Math.max(y1,Y); } }
    window.drawScene.box=it.length?{x0:x0-6*s,x1:x1+6*s,y0:y0-7*s,y1}:null; }
  /* standing, the man further up the field goes behind; once they're going down, the scene's own order (who lands on top) */
  /* (12-11) a scene with flip: from that moment the man who went down is not under the other, he is beside him: side on the
     order turns round, and up or down the field it goes by who is nearer the camera even on the grass */
  const fl=sc.flip!=null&&t>=sc.flip, order=v&&it.length>1&&(fl||it.every(i=>i.q[1]>28))?[...it].sort((a,b)=>a.gy-b.gy).map(i=>i.role):fl?[...sc.order].reverse():sc.order;
  if(typeof GAME!=='undefined'&&GAME&&GAME.ground&&GAME.ground.under) for(const {m,f,e,bx,gy} of it) GAME.ground.under(ctx,bx+(v?1:m)*f*e.pts[5][0]*s,gy,-e.pts[5][1],s);   /* (12-30) their large shadows, under both of them */
  for(const role of order){ const I=it.find(i=>i.role===role); if(!I) continue;   /* (12-30) one of them may have been let go of already */ const {q,m,f,e,bx,gy}=I, mx=(v?1:m)*f;
    /* the shadow covers the body where it's on the ground */
    const xs=e.pts.map(p=>p[0]*s*mx), lo=Math.min(...xs), hi=Math.max(...xs); ctx.fillStyle='rgba(0,0,0,.4)';
    if(v&&q[1]<26){ const ys=e.pts.map(p=>gy+p[1]*s), y0=Math.min(...ys), y1=Math.max(...ys); ctx.globalAlpha=.6; ctx.beginPath(); ctx.ellipse(bx+(lo+hi)/2,(y0+y1)/2+3*s,(hi-lo)*.36+s,Math.max(2*s,(y1-y0)*.28),0,0,P2); ctx.fill(); ctx.globalAlpha=1; }
    else ctx.fillRect(Math.round(bx+lo-2*s),Math.round(gy-s),Math.round(hi-lo+4*s),Math.round(2*s));
    ctx.save(); ctx.imageSmoothingEnabled=false; ctx.translate(Math.round(bx),Math.round(gy)); if(mx<0) ctx.scale(-1,1);
    ctx.drawImage(e.img,-KX*s,-KY*s,KW*s,KH*s); ctx.restore();
    if(!sc.noBall&&role===(sc.ballRole||'B')){ const h=role==='B'?(sc.ballArm?e.hL:e.hR):[(e.hR[0]+e.hL[0])/2,(e.hR[1]+e.hL[1])/2]; hand=[bx+mx*h[0]*s,gy+(h[1]+DROP_)*s]; } }
  return hand; };
/* ── THE SECOND PASS: frames picked by their own clock (fluid3.js) ──
   The engine still says what he's doing (dive, down, reach ...); this says which drawing of it, from how long he's been
   at it, and fills the moments the engine jumps over:
     a fall or dive plays on through its landing even after the engine has moved him on to lying there (a dive into
     down, a slip into lying on his back); if he was already lying when we last saw him (a tackle scene just ended,
     a new play) he is simply lying there
     getting up: when the engine stands a man back up he pushes up off the grass first (about .4 s); after a tackle
     scene he gets up out of the scene's own last drawing (the engine passes its tackle, fx, for that)
     the stumble at the line plays out its recovery
     a reach, a low catch or a one-hand grab raises the hands through stages over his running legs (planted when he's
     hardly moving); caught, the ball is pulled in to his chest on the way to the carry; missed, the hands come down
     the leap is timed to the game's lift
   It returns [state, frame, facing, lift] for drawPlayer; the state names stay the engine's own wherever the engine
   reads them back (lying, catching), so the ring, the shadow and the ball work as before. */
const FDC=['scuba','mgun','griddy','bowArrow','spinFlex','sprinkler'];
const OWN=new Set(['slide','tdFall','point','helpUp','highFive','kick','spinMove',...FDC]);
const TUCKF=new Set(['oneHandX','leap','slide','tdFall']);   /* (12-08) played by their own clock from the moment he starts them */
const LIEF=new Set(['dive','down','fallF']), LIEB=new Set(['downB','fallB','slip']), CATCHV=new Set(['reach','catchLow','oneHand','basket','backShoulder','cradle','juggle']), STAND=new Set(['run','stance','block']);
/* the game kneels a man for a moment after a tackle before standing him up: getting up covers that moment too */
const UPOK=new Set(['run','stance','block','kneel']);
/* (12-24) and so does a man on the ground who celebrates */
const UPCEL=new Set(['celebrate','dance','bow','sky','flex','wings','cross']);
const rfOf=n=>Math.floor((((n%100)%8)+8)%8/8*10)%10;
window.paintedFrame=function(p,st,fr,face,t,lift,holder,fx){ if(!FL) return [st,fr,face,lift];
  const V=p._pv||(p._pv={seen:-9}), gap=!(t>=V.seen&&t-V.seen<.15); V.seen=t;
  if(gap){ V.fall=V.up=V.tuck=V.k=null; }
  const mv=Math.hypot(p.vx||0,p.vy||0)>1.1, legs=()=>mv?rfOf(p.ph||0):10;
  /* a tackle scene has just let go of him (it drew him until now): he gets up out of the very pose it left him in, facing
     the way it drew him until he's up; left on his feet, he stays on his feet through the game's kneel */
  if(fx&&fx.scene&&(p===fx.a||p===fx.b)&&V.sc!==fx&&FL.sceneUp){ V.sc=fx; V.fall=V.tuck=V.k=null;
    const q=FL.sceneUp(fx.kind,p===fx.a?'A':'B'); V.up=q?{q,t0:t,face,f:(p===fx.a?fx.upA:fx.end)!=null?1.5:1}:null; V.stood=q?null:fx; }   /* (12-30) f: a man with something to show is quicker about it */
  if(V.stood&&V.stood===fx&&st==='kneel') return ['stance',0,face,lift];
  if(V.up&&V.up.q&&(st==='down'||st==='downB')){ V.up.t0=t; return [V.up.q.st,V.up.q.o,V.up.face,lift]; }
  /* going down, or lying there */
  const fam=LIEF.has(st)?'F':LIEB.has(st)?'B':null;
  if(fam){ V.up=V.tuck=V.k=null;
    if(!V.fall||V.fall.fam!==fam||(V.fall.kind==='trip'&&st!=='fallF')){
      const kind=gap?(fam==='F'?'downF':'downB'):st==='dive'?'dive':st==='fallF'?'trip':st==='slip'?'slip':st==='fallB'?'fallB':fam==='F'?'downF':'downB';
      V.fall={fam,kind,t0:gap?t-9:t}; }
    const q=FL.SEQ[V.fall.kind]; return [q.st,q.o+q.s.at(t-V.fall.t0),face,lift]; }
  /* off the grass again: the stumble finishes its recovery; a man who was down gets up */
  if(V.fall){ const f=V.fall; V.fall=null;
    if(f.kind==='trip'){ if(t-f.t0<FL.SEQ.trip.s.len){ V.fall=f; return ['fallF',FL.SEQ.trip.s.at(t-f.t0),face,lift]; } }
    else if(UPOK.has(st)||UPCEL.has(st)) V.up={kind:f.fam==='F'?'upF':'upB',t0:t,face}; }
  if(V.up){ const q=V.up.q||FL.SEQ[V.up.kind], u=(t-V.up.t0)*(V.up.f||1); if(u<q.s.len&&(UPOK.has(st)||UPCEL.has(st)||V.up.q)) return [q.st,q.o+q.s.at(u),V.up.face||face,lift]; V.up=null; }   /* (12-23) a man who gets up to celebrate gets up first */
  /* (12-08) the one-hand catch is thrown back and twisted, played whole by its own clock, and on into the run after it */
  if(st==='oneHand'&&p.state==='oneHand'){ V.tuck=null; if(V.k!=='oneHandX'){ V.k='oneHandX'; V.k0=t; } return ['oneHandX',FL.SEQ.oneHandX.s.at(t-V.k0),face,lift]; }
  if(V.k==='oneHandX'&&STAND.has(st)&&t-V.k0<FL.SEQ.oneHandX.s.len) return ['oneHandX',FL.SEQ.oneHandX.s.at(t-V.k0),face,lift];
  /* the catches: hands up through their stages over running (or planted) legs */
  if(CATCHV.has(st)){ V.tuck=null; if(V.k!==st){ V.k=st; V.k0=t; }
    return [st,FL.stageAt(st,t-V.k0)*FL.LEGS+legs(),face,lift]; }
  /* (12-08) the knee slide and the end-zone fall play by their own clock, and finish even after the game has him running again */
  if(OWN.has(st)){ V.tuck=null; if(V.k!==st){ V.k=st; V.k0=t; } const q=FL.SEQ[st]; return [st,q.s.at(t-V.k0),face,lift]; }
  if(V.k==='slide'&&STAND.has(st)&&t-V.k0<FL.SEQ.slide.s.len){ return ['slide',FL.SEQ.slide.s.at(t-V.k0),face,lift]; }
  if(st==='leap'){ V.tuck=null; if(V.k!=='leap'){ V.k='leap'; V.k0=p.leap0!=null&&t-p.leap0>=0&&t-p.leap0<.5?p.leap0:t; }
    return ['leap',FL.SEQ.leap.s.at(t-V.k0),face,lift]; }
  /* just out of a catch: caught, the ball comes in to his chest on the way to the carry; missed, the hands come down */
  if(V.k){ if(CATCHV.has(V.k)||TUCKF.has(V.k)) V.tuck={from:V.k,t0:t,holder}; V.k=null; }   /* (12-08) only out of a catch: not out of a spin, a kick or a dance */
  if(V.tuck){ const u=t-V.tuck.t0, T=V.tuck;
    if(STAND.has(st)){
      if(T.holder&&u<.14) return ['catch',((p.ph||0)%8)+100*(u<.06?1:2),face,lift];
      if(!T.holder&&CATCHV.has(T.from)&&u<.1) return [T.from,(u<.05?1:0)*FL.LEGS+legs(),face,lift];
      if(!T.holder&&T.from==='leap'&&u<.08) return ['leap',FL.SEQ.leap.s.frames.length-1,face,lift]; }
    V.tuck=null; }
  return [st,fr,face,lift]; };
/* the shadow under a man on his way down or up, side on: as long as the parts of him on the grass in that frame (in
   the air, a shorter one under him). Other views and states keep the game's own. */
const FLUIDSH=new Set(['dive','down','downB','fallF','fallB','slip','getup','getupS']), SHW=new Map();
function shadowSpan(state,fi){ const key=state+'|'+fi; let s=SHW.get(key); if(s) return s;
  const F=frameOf(state,fi), K=B3.points(F,'side',{}), hd=B3.body(F).head;
  const pts=[[K.hip,F.hip[1]],[K.head,hd[1]],[K.ankleR,F.legR.ankle[1]],[K.toeR,F.legR.toe[1]],[K.ankleL,F.legL.ankle[1]],[K.toeL,F.legL.toe[1]],[K.handR,F.armR.hand[1]],[K.handL,F.armL.hand[1]]];
  const low=pts.filter(q=>q[1]>-6.5).map(q=>q[0][0]), xs=low.length>=2?low:pts.map(q=>q[0][0]), lo=Math.min(...xs), hi=Math.max(...xs);
  s=low.length>=2?[(lo+hi)/2,Math.max(12,hi-lo+5)]:[(lo+hi)/2,Math.max(10,(hi-lo)*.55)]; SHW.set(key,s); return s; }
const drawOld=window.drawPlayer;
window.drawPlayer=function(ctx,k,num,x,y,facing,state,f,s,lift,si){ const view=viewOf(facing);
  if(!FL||view!=='side'||!FLUIDSH.has(state)) return drawOld(ctx,k,num,x,y,facing,state,f,s,lift,si);
  const fi=fiOf(state,f), img=sprite(k,view,state,fi,null,si!=null?si:((num||0)*7)%SKIN.length), q=shadowSpan(state,fi), m=mirrored(facing)?-1:1;
  ctx.save(); ctx.imageSmoothingEnabled=false; ctx.translate(Math.round(x),Math.round(y));
  ctx.fillStyle='rgba(0,0,0,.4)'; ctx.fillRect(Math.round((m*q[0]-q[1]/2)*s),Math.round(-s),Math.round(q[1]*s),Math.round(2*s));
  if(m<0) ctx.scale(-1,1);
  ctx.drawImage(img,-GX*s,Math.round(-GY*s-(lift||0)),SW*s,SH*s); ctx.restore(); };
/* paint the frames he is most often in while the page has nothing else to do, so the first play doesn't stop to paint
   them, in the order a play needs them: the run and the carry, the dives and getting up, the tackle scenes every play
   ends in (from the side first), the catches, then the rest.
   One picture at a time, once the page has loaded: each in time the browser has free (the idle callback, or where there
   is none (iPhone Safari) just after a frame is drawn), then a rest twice as long as it took, so the warm-up never has
   more than a third of the time, however slow the phone. (12-06: the old stand-in for the idle callback never ran out
   of time, so on an iPhone the whole list was painted in one go as Seasons opened and the page froze for many seconds.) */
const WARM=[]; ['run','carry'].forEach(st=>{ for(const v of ['side','back','front','qback','qfront']) for(let i=0;i<10;i++) WARM.push([v,st,i]); });
const warmStates=(views,sts)=>{ if(FL) for(const v of views) for(const st of sts){ if(FL.STAGES[st]) for(let s=0;s<FL.STAGES[st];s++) for(let l=0;l<FL.LEGS;l++) WARM.push([v,st,s*FL.LEGS+l]);
  else for(let i=0;i<framesOf(st).length;i++) WARM.push([v,st,i]); } };
const warmScenes=(views)=>{ if(window.SCENES3) for(const v of views) for(const kind of ['tackle','wrap','hit','shoe','drag']) for(const role of ['B','A']){ const T=SCENES3.track(kind,role); if(T) for(let i=0;i<T.frames.length;i++) WARM.push(['scene',kind,role,i,v]); } };
/* (12-25) what a kick shows, behind the first runs: the kicker's swing, the men who go up, the two off the edges, how the lines set themselves. It used to be painted while the needle ran */
warmStates(['qback'],['kick']); for(let i=0;i<8;i++) WARM.push(['qfront','jog',i],['qfront','walk',i]); WARM.push(...[10,21,32,43].map(i=>['front','reach',i]),['back','stance',0],['back','stance',30],['front','stance',0],['qback','stance',0],['qfront','stance',0],['side','kneel',0],['back','block',0],['front','block',0]);
warmStates(['side','back','front'],['dive','down','getup']); warmScenes(['side']); warmStates(['side'],['getupS']); warmStates(['side','back','front'],['reach','catchLow','oneHand','leap']);
warmScenes(['back','front']); warmStates(['side','back','front'],['downB','slip','fallF']); warmStates(['qback','qfront'],['reach','catchLow','oneHand']);
warmStates(['back','side','qback'],['basket','backShoulder']); warmStates(['side','back','front'],['cradle','juggle','slide']); warmStates(['side','back','front'],['tdFall']); warmStates(['front'],['mgun','sprinkler']); warmStates(['qfront'],['griddy','scuba']); warmStates(['side'],['bowArrow']); warmStates(['side','back','front','qback','qfront'],['oneHandX','spinMove']);
warmStates(['side','qback','qfront'],['point','helpUp','highFive']);
/* (12-25) and never while a play is on, or a kick (v6-pace.js says so, through PAINTX.kicking) */
const later0=window.requestIdleCallback?f=>requestIdleCallback(f):f=>requestAnimationFrame(()=>setTimeout(f,0)), later=f=>window.PAINTX&&PAINTX.kicking&&PAINTX.kicking()?void setTimeout(()=>later(f),300):later0(f);
let wAt=0;
/* (12-25) a kick is on, from the meter to the card: nobody paints ahead, the needle has to stop at the tap */
const kicking=()=>{ const K=typeof GAME!=='undefined'&&GAME&&GAME.S&&GAME.S.kick; return !!K&&!K.held; };
/* (12-27) ONE PIECE, when the gate says so (v6-pace.js): the page's own timers below are only for a page without it. make: one drawing by its name, true if there was anything to draw */
const make={man:(view,state,i,plain)=>{ const k=view+'|'+state+'|'+i+'|'+(plain?1:0); if(PIC.has(k)||known(view,state,i,plain)) return false; pic(view,state,i,plain); return true; }, scene:(kind,role,i,view,plain)=>{ const tilt=role==='A'?-1:1; if(SPIC.has(kind+'|'+role+'|'+i+'|'+view+'|'+tilt+'|'+(plain?1:0))) return false; sceneBase(kind,role,i,view,tilt,plain?1:0); return true; },
  frames:st=>FL&&FL.STAGES[st]?FL.STAGES[st]*FL.LEGS:STATES3[st]||st==='run'||st==='carry'?framesOf(st).length:0,   /* (12-30) a name nobody has drawn is nothing to make: it used to be a run under that name */ track:(kind,role)=>{ const T=window.SCENES3&&SCENES3.track(kind,role); return T?T.frames.length:0; },
  /* the next of the long list that is not there yet */
  next(){ while(wAt<WARM.length){ const w=WARM[wAt++]; if(typeof w==='function') continue; if(w[0]==='scene'?make.scene(w[1],w[2],w[3],w[4],0):make.man(w[0],w[1],w[2],0)) return true; } return false; }, left:()=>WARM.length-wAt, count:()=>PIC.size+SPIC.size};
const gated=()=>typeof PACE!=='undefined'&&PACE.on;
function warm(){ if(gated()) return; if(kicking()) return void setTimeout(warm,300); const t0=performance.now();
  /* (one the game has already painted costs nothing: on to the next) */
  do{ const w=WARM[wAt++]; if(typeof w==='function') w(); else if(w[0]==='scene') sceneBase(w[1],w[2],w[3],w[4],w[2]==='A'?-1:1,0); else pic(w[0],w[1],w[2],0); }
  while(wAt<WARM.length&&performance.now()-t0<.5);
  if(wAt<WARM.length) setTimeout(()=>later(warm),Math.max(8,2*(performance.now()-t0))); else WARM.length=0; }
const warmGo=()=>setTimeout(()=>later(warm),400);
if(document.readyState==='complete') warmGo(); else window.addEventListener('load',warmGo,{once:true});
window.PAINTX={OWN,BALLH,WARM,kicking,make,FLUIDSH,LIEF,LIEB,TUCKF,CATCHV};   /* the lists, for the files of new drawings that load after this one */
})();

/* ═══ THE DRAWINGS COME READY MADE ═══ (12-30) A man in a pose was drawn on the phone the first time anybody needed him, by looking at every point of him sixteen times: several thousandths of a second each, and a game knows some eight thousand of them. What a play had
   not found ready it drew in the middle of the play, and a leap or a slide never came, because in a short game its pictures were never there. They are the same for everybody and always the same, so they are drawn once, when the game is built (build-men.mjs), and come as
   one file (men.bin) behind the menu. Here one is only looked up and unpacked as it is coloured, less than a hundredth of the work.
   Every drawing goes by what is in it (key), not by a name: a move somebody changed is not found under what it looks like now, and is drawn as before until the file is made again. The same where the file does not come, or a browser cannot open it. Numbers are told apart
   to a five hundredth: another browser works out a sine a hair differently */
(function(){ const B3=window.BODY3, P=window.PAINTED; if(!B3||!P) return; const draw=B3.drawView, color=P.color; let D=null, HI=null, LO=null, AT=null, SLOT=null, M=0;
const key=(F,v,o)=>{ let a=0x811c9dc5|0, b=0x2545f491|0; const mix=n=>{ a=Math.imul(a^n,0x9e3779b1); a^=a>>>15; b=Math.imul(b+n|0,0x85ebca6b); b^=b>>>13; }, word=s=>{ for(let i=0;i<s.length;i++) mix(s.charCodeAt(i)); },
    walk=x=>{ if(typeof x==='number') mix(Math.round(x*512)|0); else if(typeof x==='string') word(x); else if(x===true) mix(77); else if(x&&typeof x==='object') for(const k in x){ if(x[k]==null||x[k]===false) continue; word(k); walk(x[k]); } };
  word(v); walk(o&&o.tilt||0); const z=o&&o.size; if(z){ mix(z.W); mix(z.H); mix(z.X); mix(z.Y); } walk(F); a=Math.imul(a^a>>>16,0xc2b2ae35); a^=a>>>13; return [a>>>0,(b^b>>>16)&65535]; };
const find=(F,v,o)=>{ if(!D||F.after) return -1; const [h,l]=key(F,v,o); for(let s=h&M;SLOT[s];s=s+1&M){ const i=SLOT[s]-1; if(HI[i]===h&&LO[i]===l) return o&&o.plain&&!D[AT[i]]?-1:i; } return -1; };
/* one of them, spread out: its box column by column, what stands four times and more in a row as a number; then what is different without a stripe on the helmet, where there is such a man (the first number says so) */
const open=(i,plain)=>{ let p=AT[i]+1; const W=D[p], H=D[p+1], out=new Uint8Array(W*H), x0=D[p+3], y0=D[p+4], w=D[p+5], h=D[p+6]; out.W=W; out.H=H; out.Y=D[p+2]; p+=7; for(let k=0,n=w*h;k<n;){ let v=D[p++], c=1; if(v&128){ v&=127; c=D[p++]+3; } if(v) for(let e=k+c,j=k;j<e;j++) out[(y0+j%h)*W+x0+(j/h|0)]=v; k+=c; } if(plain) for(let n=D[p++];n--;p+=3) out[D[p]|D[p+1]<<8]=D[p+2]; return out; };
/* what is in the file: "MEN1", how many, then of each two numbers of its key and how long it is, then the drawings */
const take=buf=>{ const h=new DataView(buf); if(h.getUint32(0)!==0x4d454e31) return false; const n=h.getUint32(4,true); HI=new Uint32Array(buf,8,n); LO=new Uint16Array(buf,8+4*n,n); const L=new Uint16Array(buf,8+6*n,n); AT=new Uint32Array(n); let p=8+8*n; for(let i=0;i<n;i++){ AT[i]=p; p+=L[i]; } if(p>buf.byteLength) return false;
  M=1; while(M<n*2) M*=2; SLOT=new Uint16Array(M--); for(let i=0;i<n;i++){ let s=HI[i]&M; while(SLOT[s]) s=s+1&M; SLOT[s]=i+1; } D=new Uint8Array(buf); MEN.n=n; return true; };
const MEN=window.MEN={n:0,hits:0,key,find,open,take,draw}; B3.drawView=(F,v,o)=>{ const i=find(F,v,o); if(i<0){ if(MEN.miss) MEN.miss(F,v,o); return draw(F,v,o); } MEN.hits++; const p=AT[i]; return {men:i,plain:o&&o.plain?1:0,W:D[p+1],H:D[p+2],Y:D[p+3]}; };
P.color=(pic,c,sk,cv)=>color(pic.men!=null?open(pic.men,pic.plain):pic,c,sk,cv);
if(typeof fetch!=='function'||typeof DecompressionStream!=='function'||typeof AudioContext==='undefined'&&typeof webkitAudioContext==='undefined') return;
const get=()=>fetch('men.bin').then(r=>r.ok?r.arrayBuffer():null).then(b=>{ if(!b) return null; const z=new Uint8Array(b,0,2); return z[0]===31&&z[1]===139?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b; }).then(b=>b&&take(b)).catch(()=>{});
if(document.readyState==='complete') setTimeout(get,200); else window.addEventListener('load',()=>setTimeout(get,200),{once:true}); })();
