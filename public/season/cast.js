/* ═══ GFL SEASONS: THE PEOPLE ROUND THE FIELD ═══ (12-23)
   Everybody at the ground who isn't in the play: coaches, officials, cheerleaders, the band (the team's own logo
   for a head), flag bearers, photographers, staff, and players without their helmets.
   Painted the way the players are (v6-painted.js): the same pixel, three tones to a part lit from the upper left, the dark
   line round the outside, the same eight facings, the same keyed poses. A picture is painted once as parts and tones, cut to
   its own size, then coloured for a team, a skin and a head of hair; after that a frame only copies it.
     CAST.who(kind,team,seed,day)       one person. team {p,q} two colours; the same seed is always the same person
     CAST.put(ctx,who,pose,t,x,y,face,s,lift)   draw them standing on a point, t seconds into the pose
     CAST.need(who,pose,faces)          paint ahead; CAST.work(much) does it one or two at a time
     CAST.crest(img)                    a team's logo as a small pixel picture
   Nothing here knows about a play, and nothing in a play knows about this. */
const CAST=(()=>{
'use strict';
const G=window, PT=G.PAINTED, B3=G.BODY3, FL=G.FLUID3; if(!PT||!B3||!FL) return {who(){},put(){},need(){},work(){},crest(){},flush(){}};
const {tube,poly,disc3,code,lerp,raster}=PT, {V,prj,dep}=B3, cl=(v,a,b)=>v<a?a:v>b?b:v, cp=o=>JSON.parse(JSON.stringify(o));
const H=(a,b)=>{ const x=Math.sin(a*12.9898+(b||0)*78.233)*43758.5453; return x-Math.floor(x); };
/* ── the parts ── */
const SH=1,TR=2,SK=3,HR=4,CP=5,SO=6,AC=7,WH=8,BK=9,PM=10,MT=11,ST=13,EY=14,OU=15,BL=16,LC=17,SX=18,PL=19,VS=20,BR=21,HE=22,MA=23,MO=24,PP=25,GV=26;

/* ═══ A BODY WITHOUT PADS ═══ rings up the trunk: [height, front, back, half the width] */
const BUILD={
  man:  {s:4.45,h:1.9,k:1,   r:[[-1.0,2.2,-2.1,2.95],[1,2.3,-2.1,2.9],[3.4,2.5,-2.1,3.0],[6,2.8,-2.4,3.7],[8.4,2.9,-2.7,4.4],[10.2,2.6,-2.6,4.6],[11.5,2.1,-2.2,4.0],[12.4,1.5,-1.6,2.6]]},
  big:  {s:4.7, h:2.2,k:1,   r:[[-1.0,2.9,-2.3,3.45],[1,3.7,-2.3,3.6],[3.4,4.1,-2.3,3.8],[6,3.7,-2.5,4.2],[8.4,3.3,-2.8,4.7],[10.2,2.8,-2.7,4.8],[11.5,2.2,-2.2,4.2],[12.4,1.6,-1.6,2.7]]},
  woman:{s:3.5, h:1.7,k:.95, r:[[-1.4,2.2,-2.3,2.9],[1,1.9,-1.9,2.5],[3.6,1.7,-1.6,2.2],[5.6,2.1,-1.7,2.6],[7.8,2.7,-1.9,3.2],[9.8,2.2,-2.0,3.5],[11.2,1.7,-1.8,3.0],[12.2,1.2,-1.3,1.9]]},
  pads: {s:5.5, h:2.1,k:1,   r:[[-.36,2.2,-2.0,3.0],[2.6,2.8,-2.3,3.2],[5.04,3.3,-2.7,4.0],[8,4.0,-3.4,5.7],[9.72,4.5,-3.9,6.4],[10.08,4.4,-3.96,6.5],[11.6,3.4,-3.3,6.1],[12.6,2.9,-2.9,5.0]]} };
BUILD.kid={s:3.7,h:1.7,k:.84,r:[[-1.0,2.0,-1.9,2.6],[1,2.0,-1.9,2.5],[3.4,2.1,-1.9,2.6],[6,2.4,-2.1,3.1],[8.4,2.5,-2.3,3.7],[10.2,2.2,-2.2,3.9],[11.5,1.8,-1.9,3.4],[12.4,1.4,-1.5,2.2]]};   /* (12-24) a boy of fourteen: the ball kid */
function body(F,b){ const l=F.lean||0, r=F.roll||0, cr=Math.cos(r), sr=Math.sin(r), fw=[Math.cos(l),Math.sin(l)], up=[Math.sin(l)*cr,-Math.cos(l)*cr], Hp=F.hip;
  const T=(a,u,z)=>[Hp[0]+fw[0]*a+up[0]*u, Hp[1]+fw[1]*a+up[1]*u+sr*(z||0), sr*u+cr*(z||0)];
  const th=Math.asin(cl((F.tw||0)/5.5,-.95,.95)), hth=-th*.45, Sc=T(.18,10.8), ct=Math.cos(th), st=Math.sin(th);
  const sh=s=>[Sc[0]+s*fw[0]*b.s*st,Sc[1]+s*fw[1]*b.s*st+s*sr*b.s*ct,Sc[2]+s*cr*b.s*ct], hp=s=>[Hp[0]+s*b.h*Math.sin(hth),Hp[1],s*b.h*Math.cos(hth)];
  /* the poses are keyed on the players' wide shoulders: a narrower man's arms come in with his */
  const dz=5.5-b.s, inn=p=>{ const z=p[2]||0; return [p[0],p[1],z-Math.sign(z)*dz*Math.min(1,Math.abs(z)/5.5)]; };
  const leg=(L,s)=>({hip:hp(s),knee:L.knee,ankle:L.ankle,toe:L.toe}), arm=(A,s)=>({sh:sh(s),elbow:inn(A.elbow),hand:inn(A.hand)});
  const h0=T(.79,15.0), hd=F.head?[F.head[0],F.head[1]+.3,h0[2]]:h0, yw=F.yaw||0, cy=Math.cos(yw), sy=Math.sin(yw);
  return {F,T,th,hth,hip3:Hp,rot:yw?p=>[p[0]*cy-(p[2]||0)*sy,p[1],p[0]*sy+(p[2]||0)*cy]:p=>p,Sc,legR:leg(F.legR,1),legL:leg(F.legL,-1),armR:arm(F.armR,1),armL:arm(F.armL,-1),head:hd,neck:[T(.18,11),T(.6,13.6)]}; }
/* rings to a flat outline for a view: the outermost points up each side, capped top and bottom */
function outline(B,pj,rings,turn){ const N=16, sides=rings.map(([u,f,k,w])=>{ const e=(f+k)/2, d=(f-k)/2, t=turn(u), c=Math.cos(t), s=Math.sin(t), P=[]; for(let i=0;i<N;i++){ const a=i/N*Math.PI*2, x=e+d*Math.cos(a), z=w*Math.sin(a); P.push(pj(B.T(x*c+z*s,u,-x*s+z*c))); } return P; });
  const lo=sides.map(r=>r.reduce((m,p)=>p[0]<m[0]?p:m)), hi=sides.map(r=>r.reduce((m,p)=>p[0]>m[0]?p:m)), n=sides.length-1;
  const top=sides[n].filter(p=>p[1]<=(lo[n][1]+hi[n][1])/2).sort((a,b)=>b[0]-a[0]), bot=sides[0].filter(p=>p[1]>=(lo[0][1]+hi[0][1])/2).sort((a,b)=>a[0]-b[0]);
  return [...bot,...hi,...top,...lo.slice().reverse()]; }

/* ═══ HEADS ═══ small letter pictures laid on the pixel, one for each way a head can be seen: H h hair, F skin, e eye, m mouth, f skin in shade,
   C c cap, B its brim, X black gear, T the team's second colour, p plume, G brass, W white. o = where the picture's corner is from the head's middle */
const VW=['front','qfront','side','qback','back'];
/* (12-24) the sideline's own things: a long coat and its trim, the glass of a tablet, the gold of the chain */
const CT=27,CL=28,GL=29;
const FACE={
  short:[['.HHHH.','HHHHHH','HFFFFH','FeFFeF','FFFFFF','.FmmF.'],['.HHHH.','HHHHHH','HHFFFF','HFFeFe','hFFFFF','.FFFm.'],['.HHHH.','HHHHHH','HHHFFF','HHFFeF','hFFFFF','.fFFm.'],['.HHHH.','HHHHHH','HHHHHH','HHHHFF','hHHHFF','.hhHF.'],['.HHHH.','HHHHHH','HHHHHH','HHHHHH','hHHHHh','.hhhh.']],
  bald:[['.FFFF.','FFFFFF','FFFFFF','FeFFeF','FFFFFF','.FmmF.'],['.FFFF.','FFFFFF','FFFFFF','fFFeFe','fFFFFF','.FFFm.'],['.FFFF.','FFFFFF','FFFFFF','fFFFeF','fFFFFF','.fFFm.'],['.FFFF.','FFFFFF','FFFFFF','FFFFFF','fFfFFF','.ffFF.'],['.FFFF.','FFFFFF','FFFFFF','FFFFFF','fFFFFf','.ffff.']],
  grey:[['.HHHH.','HFFFFH','HFFFFH','FeFFeF','FFFFFF','.FmmF.'],['.HHHH.','HHFFFF','HHFFFF','HFFeFe','hFFFFF','.FFFm.'],['.HHHH.','HHHFFF','HHFFFF','HHFFeF','hFFFFF','.fFFm.'],['.HHHH.','HHHHHH','HHHHHF','HHHHFF','hHHHFF','.hhHF.'],['.HHHH.','HHHHHH','HHHHHH','HHHHHH','hHHHHh','.ffff.']],
  beard:[['.HHHH.','HHHHHH','HFFFFH','FeFFeF','HFFFFH','.HmmH.'],['.HHHH.','HHHHHH','HHFFFF','HFFeFe','HHFFFH','.HHHm.'],['.HHHH.','HHHHHH','HHHFFF','HHFFeF','hHHFFF','.HHHm.'],['.HHHH.','HHHHHH','HHHHHH','HHHHFF','hHHHHF','.hhHH.'],['.HHHH.','HHHHHH','HHHHHH','HHHHHH','hHHHHh','.hhhh.']],
  locks:[['.HHHH.','HHHHHH','HFFFFH','HeFFeH','HFFFFH','HFmmFH','H....H'],['.HHHH.','HHHHHH','HHFFFF','HHFeFe','HHFFFF','HHFFm.','HH....'],['.HHHH.','HHHHHH','HHHFFF','HHHFeF','HHHFFF','HHhFm.','HH....'],['.HHHH.','HHHHHH','HHHHHH','HHHHHF','HHHHFF','HHHHF.','HHH...'],['.HHHH.','HHHHHH','HHHHHH','HHHHHH','HHHHHH','HhHHhH','H.HH.H']],
  afro:{o:[-4,-4],r:[['..HHHH..','.HHHHHH.','HHHHHHHH','HHFFFFHH','HFeFFeFH','.FFFFFF.','..FmmF..'],['..HHHH..','.HHHHHH.','HHHHHHHH','HHHFFFFH','HHFFeFe.','.hFFFFF.','..FFFm..'],['..HHHH..','.HHHHHH.','HHHHHHHH','HHHHFFFH','HHHFFeF.','.hFFFFF.','..fFFm..'],['..HHHH..','.HHHHHH.','HHHHHHHH','HHHHHHHH','HHHHHFF.','.hHHHFF.','..hhHF..'],['..HHHH..','.HHHHHH.','HHHHHHHH','HHHHHHHH','HHHHHHHH','.hHHHHh.','..hhhh..']]},
  tail:{o:[-5,-3],r:[['...HHHH...','..HHHHHH..','..HFFFFH..','..HeFFeH..','..HFFFFH..','..hFmmFh..'],['...HHHH...','.TTHHHHH..','HHHHHFFFF.','HH.HFFeFe.','HH.hFFFFF.','hh..FFFm..','.h........'],['...HHHH...','.TTHHHHH..','HHHHHHFFF.','HH.HHFFeF.','HH.hFFFFF.','hh..fFFm..','.h........'],['...HHHH...','..HHHHHH..','.TTTHHHH..','.HHHHHFF..','.HHhHHFF..','.HHhhHF...','.hH.......','..h.......'],['...HHHH...','..HHHHHH..','..HHTTHH..','..HHHHHH..','..hHHHHh..','...HHHH...','....HH....','....hh....']]},
  bun:{o:[-4,-4],r:[['...TT...','..HHHH..','.HHHHHH.','.HFFFFH.','.FeFFeF.','.FFFFFF.','..FmmF..'],['..TT....','..HHHH..','.HHHHHH.','.HHFFFF.','.HFFeFe.','.hFFFFF.','..FFFm..'],['.HT.....','.HHHHH..','.HHHHHH.','.HHHFFF.','.HHFFeF.','.hFFFFF.','..fFFm..'],['.HT.....','.HHHHH..','.HHHHHH.','.HHHHHH.','.HHHHFF.','.hHHHFF.','..hhHF..'],['...HH...','..HTTH..','.HHHHHH.','.HHHHHH.','.HHHHHH.','.hHHHHh.','..hhhh..']]} };
/* hats go over the top rows of whatever head is under them: '-' leaves the head as it is, '.' takes it away */
const HAT={
  cap:{o:[-3,-3],r:[['.CCCC.','CCCCCC','BBBBBB'],['.CCCC..','CCCCCC.','CCBBBBB'],['.CCCC...','CCCCCC..','CCCCCCBB'],['.CCCC..','CCCCCC.','CCCCCCB'],['.CCCC.','CCCCCC','CCCCCC']]},
  back:{o:[-3,-3],r:[['.CCCC.','CCCCCC','CHHHHC'],['.CCCC.','CCCCCC','BCCCHH'],['..CCCC.','.CCCCCC','BBCCCCH'],['.CCCC.','CCCCCC','BBCCCC'],['.CCCC.','CCCCCC','BBBBBB']]},
  visor:{o:[-3,-3],r:[['------','CCCCCC','BBBBBB'],['------.','CCCCCC.','-CBBBBB'],['------..','CCCCCC..','--CCCCBB'],['------.','CCCCCC.','----CCB'],['------','CCCCCC','------']]},
  knit:{o:[-3,-4],r:[['..TT..','.CCCC.','CCCCCC','TTTTTT'],['..TT..','.CCCC.','CCCCCC','TTTTTT'],['..TT..','.CCCC.','CCCCCC','TTTTTT'],['..TT..','.CCCC.','CCCCCC','TTTTTT'],['..TT..','.CCCC.','CCCCCC','TTTTTT']]},
  santa:{o:[-6,-5],r:[['.....ppp....','....pppppp..','...ppppppp..','...pppppp.p.','...WWWWWW.WW','..........WW'],['....ppp.....','..pppppp....','..ppppppp...','.p.pppppp...','WW.WWWWWW...','WW..........'],['....ppp.....','..pppppp....','..ppppppp...','.p.pppppp...','WW.WWWWWW...','WW..........'],['....ppp.....','..pppppp....','..ppppppp...','.p.pppppp...','WW.WWWWWW...','WW..........'],['....ppp.....','..pppppp....','..ppppppp...','.p.pppppp...','WW.WWWWWW...','WW..........']]},   /* from 18 December to New Year's Day */
  shako:{o:[-3,-7],r:[['..pp..','.pppp.','.pppp.','.CCCC.','.CGGC.','.CGGC.','BBBBBB'],['..pp..','.pppp.','.pppp.','.CCCC.','.CCGG.','.CCGG.','CBBBBB'],['..pp...','.pppp..','.pppp..','.CCCC..','.CCCG..','.CCCG..','CCCBBBB'],['..pp..','.pppp.','.pppp.','.CCCC.','.CCCC.','.CCCC.','CCCCCB'],['..pp..','.pppp.','.pppp.','.CCCC.','.CCCC.','.CCCC.','CCCCCC']]} };
HAT.hood={o:[-4,-4],r:[['..CCCC..','.CCCCCC.','CCccccCC','CC----CC','CC----CC','CC----CC','.CC--CC.'],['..CCCC..','.CCCCCC.','CCCcccc.','CCC----.','CCC----.','CCCC---.','.CCC--..'],['..CCC...','.CCCCC..','CCCCccc.','CCCC---.','CCCC---.','CCCC---.','.CCCC-..'],['..CCCC..','.CCCCCC.','CCCCCCC.','CCCCCCC.','CCCCCCc.','cCCCCc-.','.cCCc...'],['..CCCC..','.CCCCCC.','CCCCCCCC','CCCCCCCC','CCCCCCCC','cCCCCCCc','.cCCCCc.']]};   /* (12-24) up in the rain */
const HEADSET={o:[-4,-3],r:[['..XXXX..','.X----X.','X------X','W------W','XX------','.-XX----'],['..XXX...','.X------','XX------','WX------','.X------','.-XXX---'],['..-XX---','.--X----','.-XXX---','.-XWX---','.--XX---','.---XXX-'],['...-XX--','.---X---','.--XXX--','.--XWX--','.---XX--','.----XXX'],['..XXXX..','.X----X.','X------X','W------W','.------.','........']]};
const LET={H:[HR,1],h:[HR,0],F:[SK,1],f:[SK,0],e:[EY,0],m:[MO,0],C:[CP,1],c:[CP,0],B:[BR,0],X:[BK,1],T:[AC,1],p:[PL,1],G:[MT,1],W:[WH,1]};
/* a letter picture as a shape: laid exactly on the pixels so a face stays a face */
function stamp(S,rows,x0,y0){ const X=Math.round(x0), Y=Math.round(y0+.9)-.9, h=rows.length, w=rows.reduce((m,r)=>Math.max(m,r.length),0);
  S.push({x0:X,y0:Y,x1:X+w-.001,y1:Y+h-.001,hit(px,py){ const r=rows[Math.floor(py-Y)], k=r&&r[Math.floor(px-X)]; if(!k||k==='.'||k==='-') return -1; const L=LET[k]; let t=L[1];
    /* the light: the top left of the hair, the cap and the cheek a tone up, the lower right a tone down */
    if(t===1&&(k==='H'||k==='C'||k==='p')){ const u=px-X-w/2, q=py-Y; if(u<-.2&&q<1.6) t=2; else if(u>w*.24&&q>1.2) t=0; } return code(L[0],t); }}); }
function headOn(S,h,v,w){ const i=VW.indexOf(v), f=FACE[w.hair]||FACE.short, R=f.r||f, o=f.o||[-3,-3], hat=w.hat&&HAT[w.hat]; let rows=R[i].slice();
  if(hat){ /* the hat hides the hair above its band */ const top=o[1]; rows=rows.map((r,y)=>{ const q=y+top; return q<=-1&&w.hat!=='visor'?[...r].map((k,x)=>(k==='H'||k==='h'||k==='F')&&q<-1?'.':k).join(''):r; }); }
  stamp(S,rows,h[0]+o[0],h[1]+o[1]);
  if(hat) stamp(S,hat.r[i],h[0]+hat.o[0],h[1]+hat.o[1]+0);
  if(w.headset) stamp(S,HEADSET.r[i],h[0]+HEADSET.o[0],h[1]+HEADSET.o[1]); }

/* ═══ WHAT THEY CARRY ═══ shapes hung on a hand, in the round */
const quad=(S,pj,P,mat,o)=>{ const q=P.map(pj); S.push(tube([q[0],q[2]],[.4,.4],mat,{tone:0})); S.push(poly(q,mat,o)); };
/* an upright cylinder (a drum): its side, then its top */
function drum(S,pj,c,r,h,side,top,ax){ const ring=q=>Array.from({length:14},(_,i)=>{ const a=i/14*Math.PI*2; return pj(ax?[c[0]+r*Math.cos(a),c[1]+r*Math.sin(a),c[2]+q]:[c[0]+r*Math.cos(a),c[1]+q,c[2]+r*Math.sin(a)]); });
  const A=ring(ax?-h/2:h/2), B=ring(ax?h/2:-h/2), hull=pts=>{ const s=pts.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]), x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]), f=q=>{ const L=[]; for(const p of q){ while(L.length>1&&x(L[L.length-2],L[L.length-1],p)<=0) L.pop(); L.push(p); } L.pop(); return L; }; return f(s).concat(f(s.slice().reverse())); };
  const all=hull(A.concat(B)); S.push(tube(all.concat([all[0]]),all.concat([0]).map(()=>.55),OU,{tone:0})); S.push(poly(all,side)); return {A,B}; }
/* a shaker: a ragged ball of streamers in two colours */
function pom(S,c,r,seed){ S.push({x0:c[0]-r-1,y0:c[1]-r-1,x1:c[0]+r+1,y1:c[1]+r+1,hit(px,py){ const dx=px-c[0], dy=py-c[1], d=Math.hypot(dx,dy), a=Math.floor((Math.atan2(dy,dx)+Math.PI)*2.1); if(d>r*(.8+.32*H(a,seed))) return -1;
  const n=H(Math.floor(px+40)*3+a,Math.floor(py+90)+seed); return n<.34?code(PP,dx+dy<0?2:1):code(PM,dx*-.6+dy*-.8>.5?2:n>.8?0:1); }}); }

/* the coach has the sheet out in these; the rest of the time it is tucked in the front of the belt */
const SHEET=new Set(['sheet','stroll','stand','walk','hips','point']);
/* ═══ ONE FIGURE ═══ F the pose, v the view, w what they wear and carry */
function shapes(F,v,w,fi,nm){ const b=BUILD[w.b||'man'], B=body(F,b), vv=V[v], k=b.k, R=B.rot, S=[], pj=p=>{ const q=prj(vv,R(p)); return k===1?q:[q[0]*k,q[1]*k]; }, d=p=>dep(vv,R(p)), ws=a=>k===1?a:a.map(x=>x*k), cut=w.cut||{};
  const m3=(a,c,W)=>[[a,lerp(a,c,.5),c],ws(W)], dH=d([...F.hip,0]), dS=d(B.Sc), tw=u=>{ const s=cl((u-2.5)/7.5,0,1); return B.hth*(1-s)+B.th*s; };
  const pads=w.b==='pads', bare=w.legs==='skirt'||w.legs==='shorts';
  const legOn=(L,s,far,line)=>{ const Hq=pj(L.hip), K=pj(L.knee), A=pj(L.ankle), T=pj(L.toe), th=pads?[2.52,2.7,1.8]:bare?[1.95,1.9,1.45]:[2.3,2.25,1.8], sn=pads?[1.71,1.98,1.17]:bare?[1.4,1.55,1.05]:[1.8,1.7,1.55], [tp,t1]=m3(Hq,K,th), [sp,s1]=m3(K,A,sn);
    if(line){ S.push(tube(tp,t1.map(x=>x+.5),OU,{tone:0})); S.push(tube(sp,s1.map(x=>x+.5),OU,{tone:0})); }
    S.push(tube(tp,t1,bare?SK:TR,{far})); if(w.legs==='shorts') S.push(tube([Hq,lerp(Hq,K,.62)],ws([2.35,2.4]),TR,{far}));
    S.push(tube(sp,s1,pads?SX:bare?(w.sock?SX:SK):TR,{far}));
    if(w.stripe&&!bare){ const off=[vv.az*s*1.5,vv.dz*s*1.5], q=(p,z)=>[p[0]+off[0]*z,p[1]+off[1]*z]; S.push(tube([q(Hq,1),q(K,.9),q(A,.7)],[.42,.42,.4],AC,{tone:far?0:1})); }
    S.push(tube([A,lerp(A,T,.5),T],ws(w.boot?[1.6,1.7,1.5]:[1.35,1.45,1.2]),SO,{tone:0})); S.push(tube([[A[0],A[1]-.55],[T[0],T[1]-.55]],[.5,.5],SO,{tone:1})); };
  const armOn=(A,s,far,line)=>{ const Q=pj(A.sh), E=pj(A.elbow), Wq=pj(A.hand), sl=w.sleeve==null?2:w.sleeve, uW=pads?[1.89,2.07,1.44]:w.b==='woman'?[1.35,1.3,1.1]:[1.75,1.75,1.4], fW=pads?[1.53,1.71,1.17]:w.b==='woman'?[1.1,1.1,.85]:[1.4,1.4,1.1], [up,uw]=m3(Q,E,uW), [fp,fw]=m3(E,Wq,fW), hr=(w.hands||(pads?1.45:1.3))*k;
    if(line){ S.push(tube(up,uw.map(x=>x+.55),OU,{tone:0})); S.push(tube(fp,fw.map(x=>x+.45),OU,{tone:0})); S.push(disc3(Wq,hr+.42,OU,{hl:0,max:0})); }
    const mat=n=>sl>=n?SH:SK, str=x=>w.ref?zebra(x,1):x; S.push(str(tube(up,uw,mat(1),{far}))); S.push(str(tube(fp,fw,mat(2),{far})));
    if(sl<1){ const e=lerp(Q,E,sl); S.push(str(tube([Q,lerp(Q,e,.5),e],ws(pads?[2.34,2.43,2.16]:w.b==='woman'?[1.5,1.5,1.45]:[2,2.05,1.95]),SH,{far}))); if(w.trim) S.push(tube([lerp(Q,E,sl-.1),e],ws(pads?[2.2,2.2]:w.b==='woman'?[1.5,1.5]:[1.95,1.95]),far?SH:AC,{tone:far?0:1})); }
    else if(sl>=2&&w.cuff){ S.push(tube([lerp(E,Wq,.62),lerp(E,Wq,.86)],ws([1.5,1.4]),w.cuff===2?WH:AC,{tone:far?0:1})); }
    S.push(disc3(Wq,hr,w.glove?GV:SK,{k1:.6,d1:[-.26,-.35],hl:0,max:1,far})); };
  /* the official's shirt: black and white down his body, straight on the pixel columns */
  const mx=Math.round(pj(B.Sc)[0])+36; function zebra(s,arm){ return {x0:s.x0,y0:s.y0,x1:s.x1,y1:s.y1,hit(px,py){ const c=s.hit(px,py); if(c<0||c>>2!==SH) return c; return (((Math.floor(px)+mx+64)>>0)%3)===(arm?1:1)?code(ST,c&3):c; }}; }
  const legs=[['R',1],['L',-1]].map(([n,s])=>{ const L=B['leg'+n], m=(d(L.knee)+d(L.ankle))/2-dH; return {s,L,m,far:m<-.35,dark:m<-1.5}; }), arms=[['R',1],['L',-1]].map(([n,s])=>{ const A=B['arm'+n], m=(d(A.elbow)+d(A.hand))/2-dS; return {n,s,A,m,far:m<-.6,dark:m<-1.8}; });
  if(v!=='back'&&v!=='front'){ legs[1].far=legs[1].m<=legs[0].m||legs[1].far; legs[1].dark=legs[1].m<-1; if(v!=='side'||arms[1].m<-.6){ arms[1].far=arms[1].m<arms[0].m||arms[1].far; arms[1].dark=arms[1].m<-1; } }
  let tip=null; const by=(a,c)=>a.m-c.m, P=w.prop&&FREE.has(nm)?null:w.prop, near=p=>d(p)>=dS-.2, later=[];
  /* what a hand holds goes in front of the hand, and behind the body when the hand is */
  const hold=(n)=>{ if(!P) return; const A=B['arm'+n], h=A.hand;
    if(P==='poms') pom(S,pj([h[0]+.4,h[1]-.4,h[2]*1.04]),3.5*k,(n==='R'?1:7)+fi*3);
    if(n==='R'&&(P==='board'||P==='sheet'&&SHEET.has(nm))){ const u=nm==='sheet'||nm==='stroll'?1:.45; quad(S,pj,[[h[0]+.5,h[1]-4.4*u-.2,h[2]-2.9],[h[0]+.5,h[1]-4.4*u-.2,h[2]+1.9],[h[0]+.9,h[1]+3.6-2.6*u,h[2]+1.9],[h[0]+.9,h[1]+3.6-2.6*u,h[2]-2.9]],WH,{sx:.8,sy:.84}); const a=pj([h[0]+.6,h[1]-2.4*u,h[2]-2.1]), c=pj([h[0]+.6,h[1]-2.4*u,h[2]+1.1]); if(Math.abs(a[0]-c[0])>1.4) S.push(tube([a,c],[.42,.42],AC,{tone:1})); }
    if(P==='helmet'&&n==='R'){ const c=pj([h[0]+.4,h[1]+2.0,h[2]+.3]); S.push(disc3(c,3.0,OU,{hl:0,max:0})); S.push(disc3(c,2.55,HE,{k1:.76,d1:[-.28,-.37],k2:.24,d2:[-.8,-1]})); S.push(tube([[c[0]+.6,c[1]+.6],[c[0]+2.5,c[1]+.8]],[.42,.42],MA,{tone:0})); }
    if(P==='bottle'&&n==='R'){ const a=pj([h[0]+.3,h[1]-2.6,h[2]]), c=pj([h[0]+.3,h[1]+1.4,h[2]]); S.push(tube([a,c],[1.15,1.15],OU,{tone:0})); S.push(tube([a,c],[.8,.8],AC,{tone:1})); }
    if(P==='towel'&&n==='R'){ const a=pj(h), w2=fi%2?1.6:-1.6, c=pj([h[0]+w2,h[1]-5.4,h[2]+1]); S.push(tube([a,lerp(a,c,.5),c],[.9,1.7,1.5],WH)); }
    if(P==='flag'&&n==='R'){ const a=pj([h[0],h[1]+3.4,h[2]]), c=pj([h[0]+(F.pole||0),-72/k,h[2]]); later.push(()=>{ S.push(tube([a,c],[.85,.85],OU,{tone:0})); S.push(tube([a,c],[.42,.42],WH,{tone:0})); S.push(disc3(c,1,MT)); S.push(disc3(pj(h),1.3*k,w.glove?GV:SK,{hl:0,max:1})); }); tip=c; }
    if(P==='stick'&&n==='R'){ const g=nm==='runFlag'?h[1]+20.6:-.3, a=pj([h[0],g,h[2]]), c=pj([h[0]+(nm==='runFlag'?1.4:0),g-45/k,h[2]]); S.push(tube([a,c],[.95,.95],OU,{tone:0})); S.push(tube([a,c],[.5,.5],MT,{tone:1})); S.push(disc3(pj(h),1.3*k,SK,{hl:0,max:1})); tip=c; }
    if(P==='ball'&&n==='R'){ const c=[h[0]+1.6,h[1]-.8,h[2]-.4]; B3.ballShapes(S,pj([c[0]-1.6,c[1],c[2]-1.2]),pj([c[0]+1.6,c[1],c[2]+1.2]),1.75); }
    if(P==='sticks'){ const a=pj(h), c=pj([h[0]+4.6,h[1]+(F.hitR&&n==='R'||F.hitL&&n==='L'?1.6:-1.2),h[2]*.35]); S.push(tube([a,c],[.42,.4],WH,{tone:0})); } };
  const horn=()=>{ if(P!=='horn') return; const m=[B.head[0]+2.6,B.head[1]+1.5,0], up=F.hornUp||0, e=[m[0]+7.6,m[1]-up,0], a=pj(m), c=pj(e); S.push(tube([a,c],[1,1.1],OU,{tone:0})); S.push(tube([a,c],[.6,.75],MT)); const q=pj([m[0]+3.4,m[1]+1.6-up*.4,0]); S.push(tube([pj([m[0]+2,m[1]+.2,0]),q,pj([m[0]+5,m[1]-up*.6+.2,0])],[.6,.8,.6],MT)); S.push(disc3(c,v==='front'||v==='back'?2.5:1.9,OU,{hl:0,max:0})); S.push(disc3(c,v==='front'||v==='back'?2.0:1.45,MT)); if(v==='front'||v==='qfront') S.push(disc3(c,.8,OU,{hl:0,max:0})); };
  const tuba=back=>{ if(P!=='tuba') return; const c=B.T(.4,6.4), N=14, ring=[]; for(let i=0;i<=N;i++){ const a=-2.5+i/N*Math.PI*1.5, z=-Math.cos(a)*5.6, y=-Math.sin(a)*5.6; ring.push([c[0]-Math.cos(a)*2.4,c[1]+y,z]); }
    const half=ring.filter(p=>(d(p)<dS)===!!back); if(half.length>1){ const q=half.map(pj); S.push(tube(q,q.map(()=>1.45),OU,{tone:0})); S.push(tube(q,q.map(()=>1),MT)); }
    const be=[B.head[0]+1.6,B.head[1]-8.6,-3.4], th=[B.head[0]-3.2,B.head[1]+2.6,-4.6]; if(!back||v==='back'||v==='qback'){ if(back===(v==='back'||v==='qback')){ const a=pj(th), e=pj(be), sd=v==='side'; S.push(tube([a,lerp(a,e,.6),e],[1.6,2.2,sd?4.6:5.4],OU,{tone:0})); S.push(tube([a,lerp(a,e,.6),e],[1.1,1.7,sd?4.1:4.9],MT)); if(v==='front'||v==='qfront'){ S.push(disc3(e,3.5,SH,{hl:0})); S.push(disc3(e,1.5,AC,{hl:0,max:1})); } else if(sd) S.push(tube([[e[0]+2.8,e[1]-3.4],[e[0]+3.4,e[1]+2.6]],[.8,.8],MT,{tone:0})); } } };
  const drums=()=>{ if(P==='sticks'){ const c=B.T(5.4,.6), q=drum(S,pj,c,3.3,3.6,SH,WH); S.push(poly(q.B,WH,{sx:.8,sy:.8})); const a=q.A.reduce((m,p)=>p[0]<m[0]?p:m), e=q.A.reduce((m,p)=>p[0]>m[0]?p:m); S.push(tube([[a[0],a[1]-.3],[(a[0]+e[0])/2,Math.max(a[1],e[1])+(v==='side'||v==='front'?1.2:1.4)],[e[0],e[1]-.3]],[.4,.4,.4],AC,{tone:1})); }
    if(P==='bass'){ const c=B.T(6.2,4.6), q=drum(S,pj,c,5.3,5.4,SH,WH,1), f=v==='front'||v==='back'?null:q.B; const hoop=R2=>{ const o=R2.concat([R2[0]]); S.push(tube(o,o.map(()=>.62),WH,{tone:1})); }; hoop(q.A); if(!f){ hoop(q.B); const m=pj([c[0]+5,c[1],c[2]]); if(v==='front') S.push(disc3(m,1.7,AC,{hl:0,max:1})); } if(f){ S.push(poly(f,WH,{sx:.84,sy:.84})); hoop(f); const m=pj([c[0],c[1],c[2]+2.7]); S.push(disc3(m,2.3,AC,{hl:0,max:1})); } } };
  const inFront=v==='front'||v==='qfront'||v==='side';
  if(P==='tuba') tuba(true);
  if((P==='sticks'||P==='bass')&&!inFront) drums();
  if(P==='horn'&&!inFront) horn();
  legs.filter(x=>x.far).sort(by).forEach(x=>legOn(x.L,x.s,x.dark,0));
  arms.filter(x=>x.far).sort(by).forEach(x=>{ armOn(x.A,x.s,x.dark,0); hold(x.n); });
  if(!bare||w.legs==='shorts') S.push(poly(outline(B,pj,[[1.6,2.1,-2.1,b.r[1][3]+.1],[-.6,2.2,-2.2,b.r[1][3]+.25],[-2.5,2.2,-2.2,b.r[1][3]+.1]],()=>B.hth),TR));
  legs.filter(x=>!x.far).sort(by).forEach(x=>legOn(x.L,x.s,0,1));
  if(w.legs==='skirt'){ const o=outline(B,pj,[[2,1.8,-1.8,2.5],[-1.2,2.9,-2.9,3.5],[-4.4,3.9,-3.9,4.5]],()=>B.hth); S.push(tube(o.concat([o[0]]),o.concat([0]).map(()=>.5),OU,{tone:0})); S.push(poly(o,TR)); S.push(poly(outline(B,pj,[[-3.3,3.55,-3.55,4.2],[-4.4,3.9,-3.9,4.5]],()=>B.hth),AC)); }
  S.push(tube(B.neck.map(pj),ws(w.b==='woman'?[1.05,1]:[1.4,1.25]),SK,{tone:0}));
  { let T=poly(outline(B,pj,b.r,tw),SH); if(w.ref) T=zebra(T); S.push(T); }
  const front=(a,u,z)=>pj(B.T(a,u,z)), seen=v==='front'||v==='qfront', behind=v==='back'||v==='qback';
  if(pads) [['R',B.armR.sh],['L',B.armL.sh]].sort((a,c)=>d(a[1])-d(c[1])).forEach(([n,sh])=>{ const far=(v==='qback'||v==='qfront')&&n==='L'; S.push(disc3(pj(sh),far?3:3.35,SH,{d1:[-.3,-.4],d2:[-.78,-1.04],far})); });
  if(w.vest){ S.push(poly(outline(B,pj,b.r.slice(1,-1).map(([u,f,g2,z])=>[u,f+.25,g2-.25,z*.86]),tw),VS)); if(w.vest===2) S.push(tube([front(3,5.6,-3),front(3,5.6,3)],[.5,.5],WH,{tone:1})); }
  if(w.zip&&seen) S.push(tube([front(2.4,11.6),front(3,6.8)],[.5,.42],AC,{tone:1}));
  if(w.band===1&&(seen||behind)){ const a=seen?1:-1; S.push(tube([front(a*2.4,11.4,-3.2),front(a*3,6,0),front(a*2.5,1.6,2.6)],[.75,.8,.75],WH)); S.push(tube([front(a*2.4,11.4,3.2),front(a*3,6,0),front(a*2.5,1.6,-2.6)],[.75,.8,.75],WH)); if(seen) S.push(disc3(front(3.1,6,0),.9,MT)); }
  if(w.yoke) S.push(poly(outline(B,pj,b.r.slice(4).map(([u,f,g2,z],i)=>[u,f+.1,g2-.1,z]),tw).map(p=>p),AC));
  if(w.chest&&seen){ S.push(tube([front(3,7.6,-2.4),front(3.3,7.6,0),front(3,7.6,2.4)],[.85,.85,.85],AC)); }
  if(w.belt) S.push(tube([front(seen?2.2:-2,.4,-2.7),front(seen?2.7:-2.4,.4,0),front(seen?2.2:-2,.4,2.7)],[.55,.55,.55],w.belt===2?WH:BK,{tone:w.belt===2?1:0}));
  const hid=w.coat&&COVER.has(nm); if(w.coat) coatOn(S,{B,pj,front,seen,behind,v,tw,hid,pads,d,dS});
  if(w.chain) chainOn(S,front,seen);
  if(P==='sheet'&&!SHEET.has(nm)&&seen){ const q=[front(2.7,2.6,-1.4),front(2.7,2.6,1.7),front(2.9,-1.6,1.7),front(2.9,-1.6,-1.4)]; S.push(poly(q,WH,{sx:.7,sy:.8})); S.push(tube([front(2.8,.4,-1),front(2.8,.4,1.3)],[.42,.42],AC,{tone:1})); }
  if(w.lanyard&&seen){ S.push(tube([front(2.2,11.4,-1.4),front(3.2,6.6,0),front(2.2,11.4,1.4)],[.35,.35,.35],AC,{tone:1})); S.push(disc3(front(3.2,6.2,0),.85,WH,{hl:0,max:1})); }
  if(w.towel){ S.push(tube([front(seen?2.2:-2.2,11.8,-2.6),front(seen?2.9:-2.8,7.4,-2.7)],[1,1],WH)); S.push(tube([front(seen?2.2:-2.2,11.8,2.6),front(seen?2.9:-2.8,7.8,2.7)],[1,1],WH)); }
  headOn(S,pj(B.head),v,w);
  if(P==='tuba') tuba(false);
  if((P==='sticks'||P==='bass')&&inFront) drums();
  if(P==='horn'&&inFront&&v!=='side') horn();
  arms.filter(x=>!x.far&&!hid).sort(by).forEach(x=>{ armOn(x.A,x.s,0,1); hold(x.n); });
  if(P==='horn'&&v==='side') horn();
  if(P==='camera'){ const m=[B.head[0]+3,B.head[1]+.4,0], a=pj(m), c=pj([m[0]+6.4,m[1]+.3,0]); if(behind){ S.unshift(tube([a,c],[1.5,1.7],BK)); } else { S.push(tube([a,lerp(a,c,.3)],[2.1,1.9],OU,{tone:0})); S.push(tube([a,lerp(a,c,.3)],[1.7,1.5],BK)); S.push(tube([lerp(a,c,.3),c],[1.6,2],OU,{tone:0})); S.push(tube([lerp(a,c,.3),c],[1.15,1.55],w.lens?WH:BK)); if(seen) S.push(disc3(c,1,BK,{d2:[-.3,-.3],k2:.5})); } }
  if(GEAR[nm]) GEAR[nm](S,{B,pj,front,seen,behind,v,F,w,fi,d,k,dS});
  later.forEach(f=>f());
  return {S,head:pj(B.head),hand:pj(B.armR.hand),handL:pj(B.armL.hand),tip}; }

/* (12-24) ── what the bench has with it ── the long coat hangs from the shoulders to the knee with its arms inside while a man only waits; over the lap when he sits */
const FREE=new Set(['tablet','towel','row','rowL','five','drink','whirl','grab','strain','stamp','blow','flaunt','pour','give','crouch','show','spread']);   /* both hands are wanted: whatever he carries is on the bench */
const COVER=new Set(['stand','fold','hips','behind','sit','sitBack','stamp','huddle','towel']);
function coatOn(S,o){ const {B,pj}=o, sit=B.hip3[1]>-13, hem=sit?-1.6:-9.4, R=[[hem,sit?3.2:4.5,-3.5,sit?4.6:5.3],[sit?1:-4,3.9,-3.6,5.0],[3.4,3.9,-3.5,5.0],[6.6,4.4,-3.8,5.9],[9.7,4.8,-4.1,6.9],[11.4,3.5,-3.4,6.2],[12.9,2.2,-2.3,3.4]];
  if(sit){ for(const L of [B.legL,B.legR]){ const a=pj(L.hip), b=pj([L.knee[0]+.6,L.knee[1]-.2,L.knee[2]]), c=pj([L.knee[0]+.6,L.knee[1]+3.2,L.knee[2]]); S.push(tube([a,b,c],[3.1,3.5,3.3],OU,{tone:0})); S.push(tube([a,b,c],[2.7,3.1,2.9],CT)); } }
  const q=outline(B,pj,R,o.tw); S.push(tube(q.concat([q[0]]),q.concat([0]).map(()=>.5),OU,{tone:0})); S.push(poly(q,sit?CT:CL)); if(!sit) S.push(poly(q.map(p=>[p[0],p[1]-1.15]),CT));
  for(const a of [B.armL,B.armR]) if(o.pads&&(o.hid||o.d(a.sh)<o.dS)) S.push(disc3(pj(a.sh),3.35,CT,{d1:[-.3,-.4],d2:[-.78,-1.04],far:o.d(a.sh)<o.dS-1}));
  if(o.seen){ S.push(tube([o.front(3.4,11.8),o.front(4.7,8),o.front(4.2,sit?0:hem+1.4)],[.42,.42,.42],CL,{tone:1})); }
  else if(o.behind) S.push(tube([o.front(-4.0,8.6,-3.4),o.front(-4.2,8.4,0),o.front(-4.0,8.6,3.4)],[.9,.9,.9],CL,{tone:1})); }
/* the takeaway chain: links down over his chest and a big round plate on it */
function chainOn(S,front,seen){ if(!seen){ S.push(tube([front(-2.6,12.4,-2.4),front(-3.2,11.4,0),front(-2.6,12.4,2.4)],[.75,.75,.75],MT)); return; }
  const L=[front(3.0,12.2,-3.2),front(4.8,8.2,-2.4),front(5.2,5.8,0),front(4.8,8.2,2.4),front(3.0,12.2,3.2)]; S.push(tube(L,L.map(()=>1.15),OU,{tone:0})); S.push(tube(L,L.map(()=>.75),MT)); const c=front(5.4,4.2,0); S.push(disc3(c,3.5,OU,{hl:0,max:0})); S.push(disc3(c,3.05,MT)); S.push(disc3(c,1.75,AC,{hl:0,max:1})); }
/* what a pose has in it: drawn last */
const GEAR={
  tablet(S,{pj,v}){ const c=pj([v==='side'?9.6:8.6,-12.4,0]), k=v==='side'?2.2:v==='front'?0:1.2, back=v==='back'||v==='qback', w=v==='side'?2.6:3.7, box=u=>[[c[0]-w*u-k*u,c[1]+2.7*u],[c[0]+w*u-k*u,c[1]+2.7*u],[c[0]+w*u+k*u,c[1]-2.7*u],[c[0]-w*u+k*u,c[1]-2.7*u]], q=box(1); if(back) return; S.push(tube(q.concat([q[0]]),[.95,.95,.95,.95,.95],BK,{tone:0})); S.push(poly(q,GL,{sx:.9,sy:.9})); },
  towel(S,{B,pj,v}){ const h=pj(B.head), dn=(x,y,z)=>pj([B.head[0]+x,B.head[1]+y,(z||0)]); const drape=z=>{ const a=dn(.4,-2.2,z*.8), b=dn(.6,1.6,z), c=dn(-.2,6.2,z*1.12); S.push(tube([a,b,c],[2.0,2.1,1.7],OU,{tone:0})); S.push(tube([a,b,c],[1.6,1.7,1.3],WH)); }; if(v!=='front') drape(-3.0); drape(3.0); if(v==='front') drape(-3.0);
    S.push(disc3([h[0]-.2,h[1]-1.2],4.1,OU,{hl:0,max:0})); S.push(disc3([h[0]-.2,h[1]-1.2],3.6,WH)); },
  drink(S,{B,pj}){ const h=B.armR.hand, m=[B.head[0]+2.4,B.head[1]+1.4,0], a=pj([h[0]+1.0,h[1]-2.0,h[2]*.5]), c=pj(m); S.push(tube([a,c],[1.5,1.0],OU,{tone:0})); S.push(tube([a,c],[1.1,.6],AC,{tone:1})); },
  whirl(S,{B,pj,fi}){ const h=B.armR.hand, n=8, a0=fi/n*Math.PI*2, P=[0,1,2,3].map(i=>{ const a=a0-i*.42, r=1.4+i*2.5; return pj([h[0]+Math.cos(a)*r*.8,h[1]-1.2-i*.35,h[2]+Math.sin(a)*r]); }); S.push(tube(P,[1.1,1.7,1.9,1.5],OU,{tone:0})); S.push(tube(P,[.75,1.3,1.5,1.1],WH)); },
  row(S,o){ inHand(S,o,'L'); }, rowL(S,o){ inHand(S,o,'R'); },
  crouch(S,o){ ballAt(S,o,[4.6,-9.6,1.2]); }, give(S,o){ const a=o.B.armR.hand, b=o.B.armL.hand; ballAt(S,o,[(a[0]+b[0])/2+1.0,(a[1]+b[1])/2-.4,0]); } };
function inHand(S,{B,pj},n){ const h=B['arm'+n].hand, c=pj([h[0]+.4,h[1]+2.2,h[2]*1.05]); S.push(disc3(c,3.0,OU,{hl:0,max:0})); S.push(disc3(c,2.55,HE,{k1:.76,d1:[-.28,-.37],k2:.24,d2:[-.8,-1]})); S.push(tube([[c[0]+.6,c[1]+.6],[c[0]+2.5,c[1]+.8]],[.42,.42],MA,{tone:0})); }
function ballAt(S,{pj},c){ B3.ballShapes(S,pj([c[0]-1.6,c[1],c[2]-1.2]),pj([c[0]+1.6,c[1],c[2]+1.2]),1.75); }

/* ═══ THE POSES ═══ keyed like the players' (FLUID3.seq): feet on 0, x the way they face, y down, z to their right. {k keys, fps, loop} */
const A=(x,y,z,px,py,pz)=>({h3:[x,y,z],p:[px,py,pz]}), both=(x,y,z,px,py,pz)=>({aR:A(x,y,z,px,py,pz),aL:A(x,y,-z,px,py,-pz)});
const LEG=()=>({R:{a:[1.0,17.4],toe:[2.4,.7],z:[2.2,2.5,3.0]},L:{a:[-.8,17.4],toe:[2.4,.7],z:[-2.2,-2.5,-3.0]}});
const UP=o=>Object.assign({hip:[0,-18.15],lean:.03},LEG(),o);
const HANG={aR:A(.8,10.7,.6,-1,.2,.5),aL:A(.8,10.7,-.6,-1,.2,-.5)}, HIPS=both(-.4,8.4,-.8,-.9,.1,1.6);
const down=(K,e)=>{ const q=cp(K); q.hip[1]+=e; q.R.a[1]-=e; q.L.a[1]-=e; return q; };
const at=(t,K)=>Object.assign({},cp(K),{t}), POSE={};
const pose=(n,keys,fps,loop,o)=>{ POSE[n]=Object.assign({keys,fps:fps||8,loop:loop!==false},o); };
/* a breath goes down and comes up again through the same drawings, so only half of it is ever painted (fold) */
const breathe=(n,K,e,sec)=>pose(n,[at(0,K),at(sec/2,down(K,e)),at(sec,K)],2*Math.round(sec*1.6)/sec,true,{fold:1});
/* standing about */
breathe('stand',UP(HANG),.6,2.2); breathe('hips',UP(HIPS),.6,2.4);
breathe('fold',UP({lean:-.03,aR:A(4.2,5.0,-6.6,.3,1,.8),aL:A(3.4,6.2,6.4,.3,1,-.8)}),.5,2.6);
breathe('behind',UP({lean:-.02,aR:A(-3.2,8.8,-4.6,-.8,.3,.9),aL:A(-3.2,8.8,4.6,-.8,.3,-.9)}),.5,2.6);
/* hands on his knees, looking in */
breathe('knees',{hip:[-2.4,-15.6],lean:.86,R:{a:[3.4,14.8],toe:[2.4,.7],z:[2.9,3.1,3.4]},L:{a:[1.4,14.9],toe:[2.4,.7],z:[-2.9,-3.1,-3.4]},aR:A(-.2,10.4,-2.0,-.5,-.1,1),aL:A(-.2,10.4,2.0,-.5,-.1,-1),head:[.8,-1]},.7,2.2);
/* the coach's own: behind his play sheet, waving a man on, a word with somebody, the fist, both arms up, hands on his head */
const SHT=UP({aR:A(4.6,-.8,-4.6,.1,1,.7),aL:HIPS.aL});
pose('sheet',[at(0,SHT),at(1,down(Object.assign(cp(SHT),{head:[.3,.3]}),.4)),at(1.6,Object.assign(cp(SHT),{aR:A(5.2,.6,-4.2,.1,1,.7),head:[.2,.5]})),at(2.4,SHT)],5);
const TLK=UP({lean:.12,aR:A(9.6,1.2,-1.6,-.2,1,.5),aL:HIPS.aL});
pose('talk',[at(0,TLK),at(.35,Object.assign(cp(TLK),{aR:A(8.2,3.6,-1.4,-.2,1,.6),lean:.16})),at(.7,TLK),at(1.05,Object.assign(cp(TLK),{aR:A(8.4,3.2,1.6,-.2,1,.6),lean:.08})),at(1.4,TLK)],8);
const PNT=UP({lean:.06,tw:1.2,aR:A(11,-1.2,.8,0,1,.3),aL:HIPS.aL}); breathe('point',PNT,.4,1.4);
const CLP=UP({lean:.12,...both(6.6,3.4,-5.0,-.2,1,.6)}); pose('clap',[at(0,CLP),at(.16,Object.assign(down(CLP,.5),both(6.2,3.6,-1.2,-.3,1,.9))),at(.32,CLP)],12);
const FST=UP({lean:-.04,aR:A(3.4,-6.6,1.4,.5,1,.6),aL:A(3.6,5.4,-.6,-.6,.8,-.7)}); pose('fist',[at(0,FST),at(.14,Object.assign(down(FST,1.6),{lean:.2,aR:A(5.0,1.0,.2,-.4,1,.5)})),at(.34,Object.assign(cp(FST),{hip:[0,-17.8]})),at(.6,FST)],12);
const ARM=UP({lean:-.08,...both(.6,-10.8,1.8,-.2,.2,1),head:[-.3,-.3]}); pose('arms',[at(0,ARM),at(.2,Object.assign(down(ARM,1.0),both(.8,-10.0,3.4,-.2,.2,1))),at(.4,ARM)],10);
const HED=UP({lean:-.05,...both(1.2,-5.6,-3.2,-.3,-.1,1.2)}); pose('head',[at(0,HED),at(1,Object.assign(down(HED,.6),{lean:.06,head:[.3,.4]})),at(2,HED)],4);
breathe('four',UP({lean:-.05,aR:A(.8,-11.6,2.6,-.2,.2,1),aL:HANG.aL}),.4,2);   /* (12-24) one arm straight up: four fingers go on the end of it (v6-rites.js) */
const YEL=UP({lean:.24,R:{a:[3.4,16.1],toe:[2.4,.7],z:[2.4,2.8,3.2]},L:{a:[-3.6,15.9],toe:[2.2,1],z:[-2.4,-2.8,-3.2]},...both(5.0,-2.6,-4.0,0,1,.9)}); pose('yell',[at(0,YEL),at(.18,Object.assign(down(YEL,.5),{lean:.32})),at(.36,YEL)],10);
/* the windmill: go, go, go */
{ const K=[0,1,2,3,4,5,6,7,8].map(i=>{ const a=i/8*Math.PI*2; return at(i*.075,UP({lean:.16+.06*Math.sin(a),R:{a:[3.2,16.1],toe:[2.4,.7],z:[2.4,2.8,3.2]},L:{a:[-3.4,15.9],toe:[2.2,1],z:[-2.4,-2.8,-3.2]},aR:A(Math.sin(a)*9.6,-Math.cos(a)*9.6,3.4,-.6*Math.cos(a),-.6*Math.sin(a),1),aL:HIPS.aL})); }); pose('wind',K,14); }
/* walking: a real step, the arms against the legs. st = the length of a step, l how high the foot comes up */
function gait(n,T,st,l,sw,lean,arms){ const K=[]; for(let i=0;i<=n;i++){ const u=i/n, foot=p=>{ p=((p%1)+1)%1; if(p<.58){ const q=p/.58; return [st*(1-2*q),0,q>.72?(q-.72)*3.4:0]; } const q=(p-.58)/.42, e=q*q*(3-2*q); return [st*(2*e-1),Math.sin(q*Math.PI)*l,q<.5?.9*(1-q*2):-.35*(q-.5)*2]; };
    const hy=-17.0+.45*Math.cos(u*Math.PI*4), one=(p,z)=>{ const [x,up,tip]=foot(p); return {a:[x,-hy-.75-up-tip*.7],toe:[2.4-Math.abs(tip)*.5,.7+tip*1.2],z:[z*.8,z*.9,z]}; }, sR=Math.cos(u*Math.PI*2);
    K.push(Object.assign({t:u*T,hip:[0,hy],lean,tw:-sR*sw*.12,R:one(u,2.7),L:one(u+.5,-2.7)},arms||{aR:A(-sR*sw+.6,Math.sqrt(Math.max(1,113-(sR*sw)**2)),.6,-1,.2,.5),aL:A(sR*sw+.6,Math.sqrt(Math.max(1,113-(sR*sw)**2)),-.6,-1,.2,-.5)})); } return K; }
pose('walk',gait(8,.96,5.0,1.6,4.6,.07),10); pose('stroll',gait(8,1.15,4.2,1.3,0,.04,{aR:SHT.aR,aL:HANG.aL}),9);
/* the official: an easy jog after the ball, and what he has to say. Each one winds up, snaps out, is held (hold: from when, for how long) and his arms come down again */
const flip=q=>{ const n=cp(q), z=o=>{ const p=cp(o); if(p.z) p.z=p.z.map(v=>-v); if(p.h3){ p.h3[2]*=-1; p.p[2]*=-1; } return p; }; n.R=z(q.L); n.L=z(q.R); n.aR=z(q.aL); n.aL=z(q.aR); n.tw=-(q.tw||0); n.roll=-(q.roll||0); return n; };
{ const a={hip:[0,-17.6],lean:.13,head:[.5,.5],R:{a:[5.8,15.2],toe:[2.2,-.5]},L:{a:[-5.6,14.2],toe:[.9,2.2]},aR:A(-2.6,5.4,.2,-1,.2,.5),aL:A(4.8,3.6,1.8,-.9,.6,-.3)}, b={hip:[0,-18.3],lean:.12,head:[.5,.5],R:{a:[.2,17.4],toe:[2.3,.7]},L:{a:[-2.4,12.4],toe:[.3,2.4]},aR:A(1.2,6.2,-.4,-1,.3,.5),aL:A(1.6,6.0,.6,-1,.3,-.5)};
  pose('jog',[at(0,a),at(.25,b),at(.5,flip(a)),at(.75,flip(b)),at(1,a)],12); }
{ const REST=UP(HANG), wide=o=>UP({R:{a:[.1,17.4],toe:[2.2,.8],z:[2.4,2.9,3.2]},L:{a:[-.1,17.4],toe:[2.2,.8],z:[-2.4,-2.9,-3.2]},lean:0,head:[.2,.6],...o}), H=o=>Object.assign(o,{hit:1});
  /* both arms straight up: a touchdown, or it's good */
  const TD=o=>wide({lean:-.03,...both(.6,-12,.5,.2,.2,1),...o});
  pose('td',[at(0,REST),at(.1,down(wide({lean:.05,...both(4.6,4.2,3.2,-.6,.6,1)}),.5)),at(.19,H(wide(both(3.0,-8.6,3.2,.2,.3,1)))),at(.27,TD({hip:[0,-18.4]})),at(.38,TD()),at(.5,TD()),at(.64,wide(both(4.0,-2.6,3.0,-.2,.6,1))),at(.86,REST)],16,false,{hold:[.42,1.35]});
  /* waved off: the arms cross low in front and sweep out level, three times */
  const x=down(wide({lean:.06,aR:A(4.6,4.6,-6.4,-.2,.6,1),aL:A(5.4,3.6,6.4,-.2,.6,-1)}),.5), w=H(wide({lean:-.02,...both(1.0,-.7,12,0,1,.2)}));
  pose('nogood',[at(0,REST),at(.14,x),at(.3,w),at(.48,x),at(.64,w),at(.82,x),at(.98,w),at(1.1,w),at(1.26,wide(both(2.4,6.6,4.0,-.4,.4,1))),at(1.42,REST)],16,false);
  /* which way the ball goes: the hand up by the shoulder, then the arm out straight, the other hand on the hip. first: with the right arm; turn: the other way, with the left */
  const pt=o=>UP({hip:[.3,-17.9],lean:.08,head:[.3,.5],R:{a:[-3.2,17.0],toe:[2.3,.7]},L:{a:[3.6,16.8],toe:[2.3,.6]},aR:A(12,-2.2,1.6,.1,1,.4),aL:HIPS.aL,...o});
  const PK=[at(0,REST),at(.12,pt({hip:[-.5,-17.9],lean:-.05,aR:A(1.2,-3.6,2.6,-.3,1,.7)})),at(.22,pt({hip:[-.6,-17.8],lean:-.08,aR:A(.6,-5.4,2.4,.1,.9,.9)})),at(.32,H(pt({hip:[.7,-17.7],lean:.12}))),at(.42,pt()),at(.52,pt()),at(.68,UP({lean:.05,aR:A(5.0,5.0,1.2,-.6,.6,.8),aL:A(.2,8.2,-.8,-.8,.2,-.7)})),at(.86,REST)];
  pose('first',PK,16,false,{hold:[.46,.8]}); pose('turn',PK.map(k=>Object.assign(flip(k),{t:k.t})),16,false,{hold:[.46,.8]});
  /* (12-24) that much short: two hands a little apart in front of his chest */
  { const o=wide({lean:.02,...both(7.2,-.6,.4,-.5,.9,.4)}); pose('short',[at(0,REST),at(.14,wide(both(4.6,2.4,1.2,-.5,.6,1))),at(.26,H(o)),at(.36,o),at(1.5,o)],12,false); }
  /* a safety: palms together over his head */
  const pk=o=>wide({lean:-.02,...both(1.0,-11.2,-4.1,-.1,.2,1),...o});
  pose('safety',[at(0,REST),at(.12,down(wide(both(4.4,2.6,4.0,-.4,.6,1)),.4)),at(.22,wide(both(2.4,-6.6,3.4,-.1,.3,1))),at(.32,H(pk())),at(.44,pk()),at(.6,wide(both(4.0,-1.6,3.4,-.2,.6,1))),at(.8,REST)],16,false,{hold:[.42,1.3]}); }
{ const t0=UP({aR:A(6.4,3.6,-2.6,-.4,1,.5),aL:HANG.aL}); pose('toss',[at(0,t0),at(.12,Object.assign(down(t0,.5),{aR:A(6.2,4.8,-2.6,-.4,1,.5)})),at(.24,Object.assign(cp(t0),{aR:A(6.0,.2,-2.6,-.2,1,.5),head:[-.3,-.5]})),at(1.2,Object.assign(cp(t0),{aR:A(6.4,2.4,-2.6,-.4,1,.5),head:[-.3,-.6]}))],12,false); }
/* the cheerleaders: a two-second count, and a jump */
{ const V_={aR:A(.6,-8.8,6.2,0,.4,1),aL:A(.6,-8.8,-6.2,0,.4,-1)}, LO=both(.8,8.4,6.4,-.2,.2,1), T_=both(.6,-.4,10.8,-.2,1,.2), C_=both(5.4,1.8,-4.4,-.2,1,.9), HP=both(1.2,6.4,-.4,-.9,.1,1.5);
  const pop=(s,e)=>{ const q=UP({}); q.hip=[s==='R'?-.5:.5,-17.3+e]; q[s].a=[q[s].a[0]+1.2,q[s].a[1]-e-1.8]; q[s].toe=[1.9,2]; const o=s==='R'?'L':'R'; q[o].a[1]-=e; return q; }, mix=(L,a,b)=>Object.assign({},L,{aR:a.aR,aL:b.aL});
  pose('cheer',[at(0,mix(down(UP({}),1.1),C_,C_)),at(.25,mix(pop('L',.2),V_,HP)),at(.5,mix(down(UP({}),1.1),C_,C_)),at(.75,mix(pop('R',.2),HP,V_)),at(1,mix(down(UP({}),1.4),LO,LO)),at(1.25,mix(UP({}),V_,V_)),at(1.5,mix(down(UP({}),1.1),T_,T_)),at(1.75,mix(UP({}),LO,LO)),at(2,mix(down(UP({}),1.1),C_,C_))],10);
  pose('ready',[at(0,mix(UP({}),HP,HP)),at(.5,mix(down(UP({}),.7),HP,HP)),at(1,mix(UP({}),HP,HP))],6);
  pose('shake',[at(0,mix(UP({}),both(1,-10,2.6,0,.3,1),both(1,-10,2.6,0,.3,1))),at(.12,mix(down(UP({}),.8),both(1.6,-9.4,4.8,0,.3,1),both(1.6,-9.4,4.8,0,.3,1))),at(.24,mix(UP({}),both(1,-10,2.6,0,.3,1),both(1,-10,2.6,0,.3,1)))],16);
  const cr=Object.assign(down(UP({}),4.2),{lean:.3,...both(-3,8,2,-1,.2,.6)}), air=y=>({hip:[0,-17.3-y],lean:-.04,R:{a:[-.6,14.4],toe:[1.6,2],z:[4.4,7.4,8.4]},L:{a:[-.6,14.4],toe:[1.6,2],z:[-4.4,-7.4,-8.4]},...V_});
  pose('jump',[at(0,mix(UP({}),HP,HP)),at(.16,cr),at(.3,Object.assign(UP({}),{hip:[0,-18.2],...both(.8,-6,4,0,.4,1)})),at(.44,air(6.5)),at(.56,air(7.4)),at(.7,air(3)),at(.82,Object.assign(down(UP({}),2.6),{lean:.16,...both(.8,-4,8,0,.6,1)})),at(1.1,mix(UP({}),V_,V_)),at(1.5,mix(UP({}),HP,HP))],14,false); }
/* the band: marching on the spot, the horns up, the sticks going */
{ const step=(s,h,arms)=>{ const q=UP(arms); if(h){ q[s]={a:[3.6*h,16.5-7.2*h],toe:[1.7,2],z:[(s==='R'?1:-1)*2.2,(s==='R'?1:-1)*2.4,(s==='R'?1:-1)*2.6]}; } return q; }, mk=(n,arms,x)=>pose(n,[at(0,Object.assign(step('R',0,arms),x&&x(0))),at(.13,Object.assign(step('R',1,arms),x&&x(1))),at(.27,Object.assign(step('R',0,arms),x&&x(2))),at(.4,Object.assign(step('L',1,arms),x&&x(3))),at(.54,Object.assign(step('L',0,arms),x&&x(0)))],15);
  mk('horn',both(6.4,-1.0,-4.4,-.1,1,1)); mk('tuba',{aR:A(6.0,2.4,-3.6,-.1,1,.7),aL:A(5.4,4.6,2.8,-.1,1,-.7)}); mk('bass',both(6.4,4.8,3.0,-.4,.4,1),i=>i%2?{aR:A(5.8,5.6,3.0,-.4,.4,1)}:{aL:A(5.8,5.6,-3.0,-.4,.4,-1)});
  mk('sticks',both(5.6,5.6,-1.6,-.6,.6,.8),i=>i%2?{aR:A(5.8,6.6,-2.2,-.6,.6,.8)}:{aL:A(5.8,6.6,2.2,-.6,.6,-.8)});
  breathe('hornRest',UP({aR:A(3.4,6.8,-2.0,-.5,.8,.6),aL:A(3.0,8.0,2.0,-.5,.8,-.6)}),.4,2.4); }
/* push-ups for the points */
{ const pu=y=>({hip:[-3,-6.2-y*.75],lean:1.32-.0*y,R:{a:[-13.4,4.4+y*.75],toe:[-.6,2.2],z:[2,2.2,2.4]},L:{a:[-13.4,4.4+y*.75],toe:[-.6,2.2],z:[-2,-2.2,-2.4]},aR:A(.8,5.2+y,1.6,-.7,-.2,1),aL:A(.8,5.2+y,-1.6,-.7,-.2,-1),head:[1,-1.6]});
  pose('pushup',[at(0,pu(5.4)),at(.24,pu(.2)),at(.48,pu(5.4))],12); }
/* down on a knee with a camera, and standing with it */
const CAM=both(5.6,-1.8,-4.2,0,1,1);
breathe('kneel',{hip:[-.6,-9.8],lean:.14,R:{a:[6.2,8.8],toe:[2.4,.7],z:[2.6,2.9,3.2]},L:{a:[-6.6,8.4],toe:[-1.2,1.3],z:[-2.4,-2.6,-2.8]},...CAM},.3,2.4); breathe('shoot',UP({lean:.1,...CAM}),.4,2.4);
/* on the bench: elbows on his knees, or leaning back; and a kicker's easy swing into his net */
const SIT=(l,arms)=>({hip:[-3.4,-9.6],lean:l,R:{a:[8.2,8.8],toe:[2.4,.7],z:[2.8,3.0,3.2]},L:{a:[7.2,8.8],toe:[2.4,.7],z:[-2.8,-3.0,-3.2]},...arms,head:[.5,-.2]});
breathe('sit',SIT(.5,{aR:A(7.4,6.4,-1.8,-.4,.2,1),aL:A(7.0,6.6,1.8,-.4,.2,-1)}),.4,2.6); breathe('sitBack',SIT(-.02,{aR:A(5.4,6.8,.2,-.7,.2,.9),aL:A(5.4,6.8,-.2,-.7,.2,-.9)}),.4,2.8);
pose('swing',[at(0,UP(HANG)),at(.24,UP({lean:.14,R:{a:[-4.4,14.6],toe:[1.2,2.0]},L:{a:[3.2,16.4],toe:[2.4,.7]},aR:A(3.4,6.4,2.2,-.8,.4,.8),aL:A(.4,6.4,-5.6,-.6,.3,-1)})),at(.4,UP({lean:.1,tw:-.8,R:{a:[-8.6,11.2],toe:[.4,2.3]},L:{a:[2.2,16.8],toe:[2.4,.7]},aR:A(1.6,7.6,3.0,-.8,.4,.8),aL:A(3.4,-1.0,-8.4,-.2,.6,-1)})),at(.52,UP({lean:-.06,R:{a:[4.6,16.0],toe:[2.3,.9]},L:{a:[-.6,17.0],toe:[2.4,.7]},aR:A(-2.4,7.4,2.8,-.8,.2,.8),aL:A(4.8,2.2,-6.4,-.2,.8,-.8)})),at(.68,UP({lean:-.2,tw:.8,R:{a:[13.2,6.4],toe:[1.8,-1.6]},L:{a:[-1.6,17.0],toe:[2.2,1.2]},aR:A(-4.8,5.6,3.4,-.7,.1,.8),aL:A(7.6,1.0,-2.2,0,1,-.6)})),at(.9,UP({lean:.04,R:{a:[6.6,14.2],toe:[2.4,.3]},L:{a:[-2.0,16.8],toe:[2.2,1]},aR:A(1.0,8.0,2.2,-.8,.3,.7),aL:A(4.0,6.0,-2.0,-.5,.6,-.7)})),at(1.2,UP(HANG))],12,false);
/* before the game and after it: loosening up in step (the arms up, then down to the toes), a hand to shake, and the slow walk of the ones who lost */
{ const K0={hip:[0,-17.6],lean:-.06,R:{a:[.4,16.9],toe:[2.2,.7],z:[3.0,4.2,5.2]},L:{a:[.4,16.9],toe:[2.2,.7],z:[-3.0,-4.2,-5.2]},...both(.8,-11.2,-1.4,-.2,.2,1),head:[-.3,-.4]}, K1={hip:[-2.6,-16.2],lean:1.28,R:{a:[2.8,15.5],toe:[2.2,.7],z:[3.0,4.2,5.2]},L:{a:[2.8,15.5],toe:[2.2,.7],z:[-3.0,-4.2,-5.2]},...both(3.4,10.6,-1.6,-.2,-.1,1),head:[1.0,-.4]}; pose('limber',[at(0,K0),at(.4,K0),at(1.2,K1),at(1.4,K1),at(1.6,K1),at(2.4,K0),at(2.8,K0)],5,true,{fold:1}); }
{ const G0=UP({lean:.1,aR:A(9.8,4.2,-1.4,-.3,1,.4),aL:HANG.aL}); pose('grip',[at(0,G0),at(.2,Object.assign(down(G0,.3),{aR:A(9.6,5.6,-1.4,-.3,1,.4)})),at(.4,G0)],10); }
pose('trudge',gait(8,1.2,4.0,1.0,2.4,.13).map(k=>Object.assign(k,{head:[1.1,.1]})),8);
/* ── (12-24) A SIDELINE WHERE EVERYBODY HAS A JOB ── */
/* on the bench with a tablet on his knees, a finger over it now and then; the man beside him bent down to it, tapping at what he means */
{ const T0=SIT(.44,{aR:A(5.6,5.2,-1.6,-.5,.7,1),aL:A(5.8,5.0,1.4,-.5,.7,-1)}); T0.head=[1.3,.9]; const T1=cp(T0); T1.aR=A(7.6,4.0,-1.4,-.4,.8,1); const T2=cp(T0); T2.aR=A(7.4,3.8,-3.6,-.4,.8,1); T2.head=[1.4,.7];
  pose('tablet',[at(0,T0),at(1,down(T0,.4)),at(2,T0),at(3,T1),at(4,T2),at(5,T0)],2); }
{ const S0={hip:[-1.8,-16.2],lean:.78,R:{a:[2.2,15.4],toe:[2.4,.7],z:[2.8,3.0,3.3]},L:{a:[-1.6,15.4],toe:[2.3,.8],z:[-2.8,-3.0,-3.3]},aR:A(7.2,5.0,-1.6,-.3,.9,.6),aL:A(.4,10.2,1.0,-.6,0,-1),head:[1.0,.2]}, S1=cp(S0); S1.aR=A(7.4,6.6,-1.8,-.3,.9,.6); const S2=cp(S0); S2.aR=A(7.6,5.4,-3.4,-.3,.9,.6);
  pose('show',[at(0,S0),at(.25,S1),at(.5,S0),at(.75,S1),at(1.0,S0),at(1.5,S2),at(2,S0)],4); }
/* by himself with a towel over his head: elbows on his knees, nothing to say */
breathe('towel',Object.assign(SIT(.74,{aR:A(5.8,6.2,-2.6,-.4,.3,1),aL:A(5.6,6.4,2.6,-.4,.3,-1)}),{head:[1.7,1.5]}),.45,3.2);
/* down the row with his helmet in one hand and the other out for everybody to slap; the ones he passes */
{ const out=(s,y)=>A(3.4,y,s*7.6,-.2,1,.5*s), side=s=>gait(8,.96,4.6,1.5,4.0,.03).map((k,i)=>{ const o=Object.assign({},k), hg=A(.6,10.4,-.8*s,-1,.2,-.5*s), h=out(s,[1.6,.4,1.0,2.4,1.8,.4,1.0,2.4,1.6][i]); o.aR=s>0?h:hg; o.aL=s>0?hg:h; return o; }); pose('row',side(1),10); pose('rowL',side(-1),10); }
{ const F0=UP({lean:.12,aR:A(7.8,-1.2,2.0,-.2,1,.6),aL:HANG.aL}), F1=Object.assign(down(F0,.4),{lean:.2,aR:A(9.4,1.6,1.0,-.1,1,.5)}); pose('five',[at(0,F0),at(.12,F1),at(.26,F0),at(.5,F0)],10); }
/* a drink: his head back, the bottle over it */
{ const D0=UP({lean:-.1,aR:A(4.4,-3.6,-3.6,.3,1,.9),aL:HIPS.aL,head:[-.6,-.2]}); pose('drink',[at(0,D0),at(.5,Object.assign(cp(D0),{lean:-.14,aR:A(4.2,-4.4,-3.6,.3,1,.9)})),at(1,D0)],4); }
/* at the line, up on his toes, looking down the row of heads at the ball */
{ const C0=UP({hip:[1.0,-18.0],lean:.3,R:{a:[2.6,16.4],toe:[2.2,1.2],z:[2.4,2.8,3.2]},L:{a:[-3.2,16.0],toe:[2.0,1.6],z:[-2.4,-2.8,-3.2]},aR:A(3.0,8.6,-.6,-.9,.4,.8),aL:A(2.6,8.8,.6,-.9,.4,-.8),head:[.9,-.6]}); pose('crane',[at(0,C0),at(.6,Object.assign(cp(C0),{hip:[1.6,-18.6],lean:.36})),at(1.2,C0),at(1.8,down(C0,.8))],4); }
/* a towel round and round over his head */
{ const K=[0,1,2,3,4,5,6,7,8].map(i=>{ const a=i/8*Math.PI*2; return at(i*.07,UP({hip:[0,-17.9+.5*Math.cos(a*2)],lean:-.02,roll:.05*Math.sin(a),aR:A(1.2+1.6*Math.cos(a),-10.2,2.6+1.8*Math.sin(a),-.4,.3,1),aL:A(3.2,5.6,-1.0,-.8,.7,-.7)})); }); pose('whirl',K,14.3); }
/* the get-back man: his weight behind him, both hands in the back of a shirt; and the one he has hold of, who has something to say */
{ const G0=UP({hip:[-1.6,-16.4],lean:-.12,R:{a:[3.6,15.4],toe:[2.4,.4],z:[2.4,2.8,3.2]},L:{a:[-3.2,15.4],toe:[2.2,1],z:[-2.4,-2.8,-3.2]},...both(9.6,2.6,-3.0,-.1,1,.5)}); pose('grab',[at(0,G0),at(.2,Object.assign(cp(G0),{hip:[-2.2,-16.2],lean:-.18})),at(.44,G0)],9);
  const S0=UP({hip:[1.0,-16.4],lean:.42,R:{a:[1.0,15.7],toe:[2.2,1.0],z:[2.6,3.0,3.4]},L:{a:[-5.6,14.2],toe:[1.8,1.9],z:[-2.6,-3.0,-3.4]},aR:A(8.4,-3.2,3.0,-.1,1,.6),aL:A(3.4,6.0,-1.4,-.8,.7,-.7),head:[.6,-.6]}); pose('strain',[at(0,S0),at(.2,Object.assign(cp(S0),{lean:.5,aR:A(7.6,.6,2.4,-.1,1,.6)})),at(.44,S0)],9); }
/* arms out wide: back, everybody, here he comes */
{ const B0=UP({hip:[-.6,-17.2],lean:-.06,R:{a:[2.2,16.2],toe:[2.4,.5],z:[3.0,3.8,4.4]},L:{a:[-1.8,16.1],toe:[2.3,.8],z:[-3.0,-3.8,-4.4]},...both(-1.0,1.8,9.4,0,1,.3)}); pose('spread',[at(0,B0),at(.24,Object.assign(down(B0,.5),both(-2.0,3.2,9.0,0,1,.3))),at(.48,B0)],8); }
/* the ball kid: down on a knee with one on his thigh, and holding it out to the official */
{ const K0=cp(POSE.kneel.keys[0]); delete K0.t; Object.assign(K0,{lean:.1,aR:A(4.6,6.6,-2.2,-.5,.6,.9),aL:A(4.6,7.0,2.0,-.5,.6,-.9)}); breathe('crouch',K0,.3,2.2); }
{ const V0=UP({lean:.16,...both(7.6,4.2,-3.6,-.3,1,.8)}); pose('give',[at(0,V0),at(.3,Object.assign(down(V0,.4),both(8.6,3.6,-3.6,-.2,1,.8))),at(.6,V0)],7); }
/* a trainer with the bottle up to somebody's mask */
{ const W0=UP({lean:.1,aR:A(8.4,-4.8,-1.2,-.1,1,.6),aL:A(4.8,6.4,1.6,-.8,.6,-.7)}); pose('pour',[at(0,W0),at(.4,Object.assign(down(W0,.4),{aR:A(8.6,-4.0,-1.2,-.1,1,.6)})),at(.8,W0)],5); }
/* cold: from one foot to the other with his arms round himself, and into his hands */
{ const X0=UP({lean:.06,aR:A(4.0,5.4,-5.8,.2,1,.8),aL:A(3.4,6.4,5.6,.2,1,-.8),head:[.2,.6]}), st=s=>{ const q=cp(X0); q.hip=[0,-17.9]; q[s].a=[q[s].a[0]+.8,q[s].a[1]-3.0]; q[s].toe=[1.9,1.9]; return q; }; pose('stamp',[at(0,X0),at(.18,st('R')),at(.36,X0),at(.54,st('L')),at(.72,X0)],11);
  const Y0=UP({lean:.14,...both(4.6,-1.0,-4.6,-.1,1,1),head:[.5,.5]}); breathe('blow',Y0,.5,1.8); }
/* both thumbs at what hangs on his chest */
{ const Z0=UP({lean:-.08,...both(2.8,4.6,-2.2,-.6,.4,1.4),head:[-.2,-.3]}); pose('flaunt',[at(0,Z0),at(.3,Object.assign(cp(Z0),{hip:[0,-17.6],...both(3.6,3.6,-1.8,-.6,.4,1.4)})),at(.6,Z0),at(1.4,down(Z0,.4)),at(2.0,Z0)],6); }
/* a flag carried upright, standing and at a run */
const POL={aR:A(5.4,3.4,-3.4,-.3,1,.6),aL:A(4.8,7.2,2.6,-.4,.8,-.6)};
breathe('pole',UP(POL),.4,1.8);
breathe('post',UP({aR:A(6.2,4.4,-3.2,-.3,1,.6),aL:HIPS.aL}),.4,2.1);   /* the chain crew: one hand on the stick, the other on the hip */
/* the players' own run, for anybody in a hurry; with a flag, both hands on the pole */
const RUNF=()=>G.RUN3&&G.RUN3.run?G.RUN3.run():null;
const seqs={}; function frames(n){ if(seqs[n]) return seqs[n]; if(n==='run'||n==='runFlag'){ const R=RUNF(); if(!R) return null; return seqs[n]={fps:15,loop:true,F:n==='run'?R:R.map(f=>{ const q=FL.seq([Object.assign({t:0},{hip:[f.hip[0],f.hip[1]],lean:f.lean||0,tw:0},{R:{a:[0,16]},L:{a:[0,16]}},POL)],{fps:1}).frames[0]; return Object.assign({},f,{armR:q.armR,armL:q.armL,tw:0}); })}; }
  const p=POSE[n]; if(!p) return null; const s=FL.seq(p.keys,{fps:p.fps}); const F=p.loop&&s.frames.length>2?s.frames.slice(0,-1):s.frames; return seqs[n]={fps:p.fps,loop:p.loop,hold:p.hold,F,n:p.fold?(F.length>>1)+1:F.length,fold:p.fold}; }
const frameAt=(n,t)=>{ const q=frames(n); if(!q) return 0; if(q.hold&&t>q.hold[0]) t=Math.max(q.hold[0],t-q.hold[1]); const i=Math.floor(Math.max(0,t)*q.fps); if(!q.loop) return Math.min(q.F.length-1,i); const j=i%q.F.length; return q.fold?Math.min(j,q.F.length-j):j; };

/* ═══ WHO THEY ARE ═══ */
const GREY=['#4b5058','#7d848e','#a9b0b9'], DARK=['#15171b','#2a2d34','#474c56'], KHAKI=['#85734f','#b3a079','#d2c29c'], WHITE_=['#aab2bd','#e6eaef','#ffffff'], BLACK=['#0b0c0e','#1c1e22','#3a3d44'], BRASS=['#8a5a12','#e0a92e','#ffe48a'], SILVER=['#7b828c','#c6ccd4','#ffffff'];
const HAIRS=[['#120d0b','#241a15','#3b2c23'],['#2e1c10','#4d3220','#6e4a30'],['#0d0d10','#1a1a1e','#2f2f36'],['#5e3a1d','#8a5a30','#ad7a47'],['#8d6a34','#c39c55','#e2c281'],['#6c6e73','#9a9da3','#c3c6cb'],['#431e12','#6a3320','#8b4a31']];
const T3=c=>typeof tri==='function'?tri(c):[c,c,c];
/* Santa hats from the 18th of December to New Year's Day, on some of them: nobody on the field, never an official */
let NOEL=(()=>{ const d=new Date(), m=d.getMonth(), k=d.getDate(); return m===11&&k>=18||m===0&&k===1; })(); const SANTA={cheer:.55,staff:.4,trainer:.4,flag:.6,photo:.3,guard:.4,coach:.2,player:.16}, RED=['#8f1414','#d22424','#f0524a'];
/* the wardrobe: what each kind wears; a team's coaching staff always looks like itself */
function wear(kind,t,n,day){ const h=i=>H(n*7.13+i*3.7,i*11.9+3), p=t.p, q=t.q, dark=lumC(p)<.72?p:q, cold=day&&(day.snow||day.rain||day.cold), w={b:'man',hair:'short',sleeve:2}, P={};
  const sk=SKIN[Math.floor(h(1)*SKIN.length)%SKIN.length]; let hr=HAIRS[Math.floor(h(2)*(HAIRS.length))%HAIRS.length]; if(SKIN.indexOf(sk)>3) hr=HAIRS[h(2)<.8?2:5];
  P[SK]=sk; P[HR]=hr; P[SO]=['#101114','#33363d','#33363d']; P[AC]=T3(q); P[TR]=DARK; P[SH]=T3(dark); P[WH]=WHITE_; P[BK]=BLACK; P[MT]=BRASS; P[EY]=['#1b1210','#1b1210','#1b1210']; P[MO]=[mixC(sk[0],'#5a1d1a',.35),sk[0],sk[0]]; P[CP]=T3(dark); P[BR]=[mixC(dark,'#000000',.45),dark,dark]; P[PL]=WHITE_; P[GV]=WHITE_; P[MA]=['#c9ced5','#c9ced5','#c9ced5'];
  if(lumC(p)>.72&&distC(p,q)<60) P[AC]=DARK;
  if(kind==='coach'){ w.b=h(3)<.42?'big':'man'; const old=h(4)<.55; w.hair=h(5)<.2?'bald':old?'grey':h(5)<.6?'short':'beard'; if(old) P[HR]=HAIRS[h(2)<.6?5:1]; w.headset=1; w.hat=cold?'knit':h(6)<.42?'cap':h(6)<.62?'visor':null; const k=h(7); if(k<.34){ w.zip=1; } else if(k<.56){ P[SH]=GREY; w.zip=1; } else if(k<.78&&!cold){ w.sleeve=.62; w.trim=1; P[SH]=WHITE_; P[AC]=T3(dark); } else { P[SH]=DARK; w.zip=1; P[AC]=T3(p); } P[TR]=h(8)<.55?KHAKI:DARK; w.prop='sheet'; w.belt=w.sleeve<2; if(w.hat&&P[SH]===WHITE_) P[CP]=T3(dark); }
  else if(kind==='staff'){ w.b=h(3)<.2?'big':h(3)<.5?'woman':'man'; w.hair=w.b==='woman'?(h(5)<.7?'tail':'bun'):h(5)<.3?'beard':'short'; w.hat=cold?'knit':h(6)<.5?'cap':null; w.headset=h(9)<.35?1:0; if(!cold&&h(7)<.6){ w.sleeve=.62; } P[SH]=h(7)<.7?T3(dark):h(7)<.85?GREY:WHITE_; P[TR]=h(8)<.6?KHAKI:DARK; w.lanyard=h(10)<.5?1:0; w.prop=h(11)<.34?'board':null; }
  else if(kind==='trainer'){ w.b=h(3)<.5?'woman':'man'; w.hair=w.b==='woman'?'tail':'short'; w.sleeve=cold?2:.62; P[SH]=WHITE_; P[AC]=T3(dark); w.trim=1; w.legs=cold?null:'shorts'; P[TR]=KHAKI; w.prop='bottle'; w.hat=h(6)<.5?'cap':null; }
  else if(kind==='ref'){ w.ref=1; P[SH]=WHITE_; P[ST]=BLACK; P[TR]=BLACK; w.hat='cap'; const hd=t.head; P[CP]=hd?WHITE_:BLACK; P[BR]=[hd?'#c9ced5':'#0b0c0e','#1c1e22','#1c1e22']; w.belt=1; w.hair=h(5)<.4?'grey':'short'; w.b=h(3)<.15?'woman':'man'; if(w.b==='woman') w.hair='bun'; w.prop=t.prop||null; }
  else if(kind==='cheer'){ const man=h(3)<.22; w.b=man?'man':'woman'; w.hair=man?'short':h(5)<.72?'tail':'bun'; w.legs=man?null:'skirt'; w.sleeve=man?.6:2; w.cuff=man?0:1; w.trim=1; w.chest=1; P[SH]=T3(dark); P[TR]=man?DARK:T3(dark); P[PM]=T3(p); P[PP]=T3(q); if(distC(p,q)<60) P[PP]=WHITE_; P[SO]=['#b9c0c9','#ffffff','#ffffff']; w.prop='poms'; if(man) w.prop='poms'; P[HR]=SKIN.indexOf(sk)>3?HAIRS[2]:HAIRS[Math.floor(h(2)*5)]; }
  else if(kind==='band'){ const horn=t.inst||['horn','sticks','horn','tuba','horn','bass'][Math.floor(h(12)*6)]; w.prop=horn; w.hat='shako'; w.band=1; w.belt=2; w.stripe=1; w.cuff=2; w.glove=1; w.boot=1; P[SH]=T3(dark); P[TR]=lumC(q)>.55?WHITE_:DARK; P[AC]=T3(q); P[CP]=T3(dark); P[BR]=['#0f1013','#24272d','#24272d']; P[PL]=lumC(q)>.4||distC(q,p)>120?T3(lumC(q)<.25?'#f4f3ee':q):WHITE_; P[SO]=['#c3c9d1','#ffffff','#ffffff']; w.hair='short'; if(horn==='tuba'){ P[MT]=h(13)<.5?BRASS:['#9aa2ad','#e9edf2','#ffffff']; } if(horn==='sticks'||horn==='bass') P[WH]=WHITE_; }
  else if(kind==='flag'){ w.b=h(3)<.45?'woman':'man'; w.hair=w.b==='woman'?'tail':'short'; w.sleeve=cold?2:.62; w.trim=1; P[SH]=T3(dark); P[TR]=WHITE_; w.prop='flag'; }
  else if(kind==='photo'){ w.hat=h(6)<.55?'back':h(6)<.8?'cap':null; P[CP]=h(9)<.5?DARK:GREY; w.vest=1; P[VS]=h(7)<.7?['#a33d10','#e4611f','#ff8f52']:['#23508c','#3f7fd0','#7db0ee']; P[SH]=h(8)<.5?DARK:GREY; P[TR]=h(10)<.5?DARK:KHAKI; w.prop='camera'; w.lens=h(11)<.6?1:0; w.sleeve=cold?2:h(12)<.5?.62:2; w.hair=h(5)<.4?'beard':'short'; }
  else if(kind==='guard'){ P[SH]=['#a9841a','#f2c62f','#ffe37a']; P[TR]=DARK; w.b=h(3)<.4?'big':'man'; w.hat=h(6)<.4?'cap':null; P[CP]=DARK; w.zip=1; P[AC]=['#6f560f','#8d6e14','#8d6e14']; w.hair=h(5)<.3?'bald':'short'; }
  else if(kind==='chain'){ P[SH]=WHITE_; P[VS]=['#b8540e','#ff8a24','#ffb266']; w.vest=1; P[TR]=DARK; w.belt=1; w.hat='cap'; P[CP]=DARK; P[BR]=['#0b0c0e','#1c1e22','#1c1e22']; P[MT]=['#c4560c','#ff7a1a','#ffa04f']; w.prop='stick'; if(!cold) w.sleeve=.62; }
  else if(kind==='player'){ const K=t.kit||{}; w.b='pads'; w.legs='pads'; w.sleeve=.5; w.trim=1; w.hair=['short','locks','afro','bald','beard','locks'][Math.floor(h(5)*6)]; if(!t.sk&&h(1)<.72) P[SK]=SKIN[3+Math.floor(h(14)*4)]; if(t.sk) P[SK]=t.sk; P[HR]=HAIRS[2]; P[SH]=K.jersey||T3(dark); P[TR]=K.pants||WHITE_; P[SX]=K.sock||T3(dark); P[HE]=K.helmet||T3(dark); P[AC]=K.acc?T3(K.acc):T3(q); P[MA]=[K.mask||'#c9ced5','#c9ced5','#c9ced5']; P[MO]=[mixC(P[SK][0],'#5a1d1a',.35),P[SK][0],P[SK][0]]; P[SO]=K.shoe?[K.shoe[0],K.shoe[1],K.shoe[1]]:P[SO]; const g=h(6); w.hat=cold?(g<.7?'knit':null):g<.16?'back':g<.26?'cap':null; w.towel=h(9)<.2?1:0; w.prop=h(10)<.55?'helmet':null; }
  else if(kind==='kid'){ w.b='kid'; w.hair='short'; w.hat=cold?'knit':'back'; w.sleeve=cold?2:.62; w.trim=1; w.legs=cold?null:'shorts'; P[SH]=WHITE_; P[AC]=T3(dark); P[TR]=T3(dark); w.vest=1; P[VS]=T3(dark); w.prop=null; }
  P[CT]=T3(dark); P[CL]=distC(p,q)<60?WHITE_:T3(dark===p?q:p); P[GL]=['#5f9fd8','#a9dcff','#eaf8ff'];
  if(NOEL&&SANTA[kind]&&h(17)<SANTA[kind]){ w.hat='santa'; w.towel=0; P[PL]=RED; P[WH]=WHITE_; if(w.hair==='afro'||w.hair==='bun') w.hair='short'; }
  return {w,P}; }
/* the same person every time for the same kind, team and seed */
const PEOPLE=new Map(); let nid=0;
const wkey=w=>Object.keys(w).sort().map(k=>w[k]==null||w[k]===0?'':k+w[k]).join('');
function who(kind,team,seed,day){ const t=team||{p:'#3f8fea',q:'#ffffff'}, key=[kind,t.p,t.q,t.inst||'',t.prop||'',t.head?1:0,t.kit?t.kit.jersey[1]+t.kit.pants[1]:'',t.sk?t.sk[1]:'',seed,day&&(day.snow||day.cold)?'s':'',day&&day.rain?'r':'',NOEL?'x':''].join('|'); let o=PEOPLE.get(key); if(o) return o;
  const {w,P}=wear(kind,t,seed||0,day); o={kind,w,P,id:++nid,wk:wkey(w),pk:Object.values(P).map(a=>a[1]).join('')+(P[CP]?P[CP][0]:''),crest:t.crest||null}; PEOPLE.set(key,o); return o; }

/* (12-24) the same man with something else on: a coat, a hood, the chain, no hat. w and P as in wear() */
const ALSO=new Map(); function also(o,w,P){ const key=o.id+wkey(w||{})+(P?JSON.stringify(P):''); let q=ALSO.get(key); if(q) return q; q=Object.assign({},o,{w:Object.assign({},o.w,w),P:Object.assign({},o.P,P),id:++nid,last:null}); if(q.w.hat==='hood') q.P[CP]=q.P[CT]; if(q.w.coat||q.w.hat==='hood') q.w.towel=0; q.wk=wkey(q.w); q.pk=Object.values(q.P).map(a=>a[1]).join('')+(q.P[CP]?q.P[CP][0]:''); ALSO.set(key,q); return q; }

/* ═══ PAINTING ═══ parts first (shared by everybody dressed and standing alike), then colours */
const PICS=new Map(), CVS=new Map(), WANT=[], ASKED=new Set(), SEEN=new Map(), DOES=new Set();   /* DOES: whoever has at least one drawing of a pose */
function paint(o,n,f,v){ const key=o.wk+'|'+n+f+v; let q=PICS.get(key); if(q) return q; const fr=frames(n); if(!fr) return null; const F=fr.F[f%fr.F.length], g=shapes(F,v,o.w,f,n), pic=raster(g.S);
  let x0=72,y0=72,x1=-1,y1=-1; for(let y=0;y<72;y++) for(let x=0;x<72;x++) if(pic[y*72+x]){ if(x<x0) x0=x; if(x>x1) x1=x; if(y<y0) y0=y; if(y>y1) y1=y; }
  if(x1<0){ x0=y0=35; x1=y1=36; } x0=Math.max(0,x0-1); y0=Math.max(0,y0-1); x1=Math.min(71,x1+1); y1=Math.min(71,y1+1); const w=x1-x0+1, h=y1-y0+1, d=new Uint8Array(w*h); for(let y=0;y<h;y++) d.set(pic.subarray((y+y0)*72+x0,(y+y0)*72+x0+w),y*w);
  q={d,w,h,ox:x0-36,oy:y0-54,head:g.head,hand:g.hand,tip:g.tip}; PICS.set(key,q); return q; }
const HX={}, rgb=c=>HX[c]||(HX[c]=(()=>{ const n=parseInt(c.slice(1),16); return (255<<24|(n&255)<<16|(n&0xff00)|(n>>16)&255)>>>0; })());
function canvasOf(o,n,f,v){ const key=o.wk+o.pk+'|'+n+f+v; let c=CVS.get(key); if(c) return c; const q=paint(o,n,f,v); if(!q) return null; const {d,w,h}=q, cv=document.createElement('canvas'); cv.width=w; cv.height=h; const x=cv.getContext('2d',{willReadFrequently:true}), im=x.createImageData(w,h), u=new Uint32Array(im.data.buffer), ed=rgb(typeof OUTC!=='undefined'?OUTC:'#140e12'), P=o.P;
  for(let i=0;i<w*h;i++){ const k=d[i]; if(k){ const m=k>>2, a=m===OU?null:m===BL?['#552710','#7a3a16','#a3592a']:m===LC?['#f3eadb','#f3eadb','#f3eadb']:P[m]; u[i]=a?rgb(a[Math.min(2,k&3)]||a[0]):ed; continue; } const X=i%w; if((X&&d[i-1])||(X<w-1&&d[i+1])||(i>=w&&d[i-w])||(i<w*(h-1)&&d[i+w])) u[i]=ed; }
  x.putImageData(im,0,0); c={cv,w,h,v,ox:q.ox,oy:q.oy,head:q.head,hand:q.hand,tip:q.tip,g:GAMES,d:o.wk+o.pk+'|'+n+v}; CVS.set(key,c); DOES.add(c.d); return c; }
/* (12-30) A NEW GAME (start in v6-match.js): the coloured drawings of everybody who was in neither this game's warm-up nor the last game go. Another opponent brings some two thousand of them, seven megabytes, and in an evening of games they were all still there. The shapes underneath (PICS) stay: with those a colouring is a seventh of the work */
let GAMES=0; function newGame(){ GAMES++; let n=0; for(const [k,c] of CVS) if(c.g<GAMES-1){ CVS.delete(k); n++; } if(n){ DOES.clear(); for(const c of CVS.values()) DOES.add(c.d); } return n; }
let spot=-1; const took=()=>{ if(typeof PACE!=='undefined') spot=PACE.n; };
/* a picture not painted yet is asked for, and the nearest one that is there stands in for it; the first one of anybody is painted on the spot */
function get(o,n,f,v,now){ const key=o.wk+o.pk+'|'+n+f+v, c=CVS.get(key); if(c){ c.g=GAMES; return c; } const fr=frames(n); if(!fr) return null;
  if(!now){ if(!ASKED.has(key)){ ASKED.add(key); WANT.push([o,n,f,v,key]); } SEEN.delete(key); SEEN.set(key,[o,n,f,v,key,o.wk+o.pk+'|'+n+v]); if(SEEN.size>60) SEEN.delete(SEEN.keys().next().value); for(let i=1;i<fr.F.length;i++){ const a=CVS.get(o.wk+o.pk+'|'+n+((f+i)%fr.F.length)+v); if(a) return a; } if(o.last) return o.last; if(!(typeof PACE!=='undefined'&&PACE.on)||spot===PACE.n) return null; spot=PACE.n; }   /* (12-27) nobody is left out: with the makers waiting for a quiet moment, one who was never seen is painted there and then. One in a frame, the next in the frame after it: a whole bench at once, as the view opens on it with the ball in the air, held that picture up */
  return canvasOf(o,n,f,v); }
/* k: only the first k drawings of it (one is enough to stand there with) */
function need(o,n,faces,k){ const fr=frames(n); if(!o||!fr) return; (faces||['down']).forEach(fc=>{ const v=viewOf(fc); for(let f=0;f<Math.min(k||99,fr.n||fr.F.length);f++){ const key=o.wk+o.pk+'|'+n+f+v, c=CVS.get(key); if(c) c.g=GAMES; if(c||ASKED.has(key)) continue; ASKED.add(key); WANT.push([o,n,f,v,key]); } }); }
/* what fn asks for goes to the front of the line */
function first(fn){ const a=WANT.splice(0); a.forEach(w=>ASKED.delete(w[4])); fn(); a.forEach(w=>{ if(!ASKED.has(w[4])){ ASKED.add(w[4]); WANT.push(w); } }); }
/* (12-25) how many are painted now goes by count, never by how long one took: an iPhone's clock only knows whole thousandths, and may say none at all. much 7 (nothing moves, a card is over the field) is two of them, anything less one; and while a play on film runs (much 1.5), one in four of the times it is asked. (12-27) The gate in v6-pace.js asks for them one by one: next(), and whoever stands in the picture now without his own goes first. (12-28) First of those the ones who still do what they did before, then the ones who only miss a drawing of what they do. seen: only somebody in the picture. And nobody else is painted on the spot in that frame (spot) */
let ask4=0; const running=()=>{ const S=typeof GAME!=='undefined'&&GAME&&GAME.S; return !!S&&S.phase==='live'; };
function work(much){ if(much>1&&much<5&&running()&&++ask4%4) return WANT.length; for(let n=much>=5?2:1;WANT.length&&n--;){ const [o,n,f,v,key]=WANT.shift(); canvasOf(o,n,f,v); ASKED.delete(key); } return WANT.length; }
function next(seen){ if(SEEN.size){ const L=[...SEEN.values()]; for(const old of [true,false]) for(let i=L.length;i--;){ const [o,n,f,v,key,does]=L[i]; if(!SEEN.has(key)||old&&DOES.has(does)) continue; SEEN.delete(key); if(CVS.has(key)) continue; canvasOf(o,n,f,v); took(); return true; } }
  while(!seen&&WANT.length){ const [o,n,f,v,key]=WANT.shift(), had=CVS.has(key); canvasOf(o,n,f,v); ASKED.delete(key); if(!had){ took(); return true; } } return false; }

/* ═══ A TEAM'S LOGO IN PIXELS ═══ for a flag, the big drum: made small, its edge made hard, a dark line put round it */
const CREST=new Map();
function crest(img,n){ n=n||22; if(!img||!img.complete||!img.naturalWidth) return null; const key=(img.src||'')+n; if(CREST.has(key)) return CREST.get(key); let out=null;
  try{ const k=Math.min(n/img.naturalWidth,n/img.naturalHeight), a=document.createElement('canvas'); let w=Math.max(1,Math.round(img.naturalWidth*k)), h=Math.max(1,Math.round(img.naturalHeight*k)); const x=a.getContext('2d',{willReadFrequently:true}), fill=(W,Hh,X,Y,iw,ih)=>{ a.width=W; a.height=Hh; x.imageSmoothingEnabled=true; x.imageSmoothingQuality='high'; x.drawImage(img,X,Y,iw,ih); }; fill(w,h,0,0,w,h);
    /* a logo that is a whole picture, corner to corner, is cut round: a big round head, not a picture frame */
    { const q=x.getImageData(0,0,w,h).data, c=(i,j)=>q[(j*w+i)*4+3]>=200; if(c(0,0)&&c(w-1,0)&&c(0,h-1)&&c(w-1,h-1)){ const m=n/Math.min(img.naturalWidth,img.naturalHeight), iw=img.naturalWidth*m, ih=img.naturalHeight*m; w=h=n; fill(n,n,(n-iw)/2,(n-ih)/2,iw,ih); const z=x.getImageData(0,0,n,n), r=n/2; for(let j=0;j<n;j++) for(let i=0;i<n;i++) if(Math.hypot(i+.5-r,j+.5-r)>r) z.data[(j*n+i)*4+3]=0; x.putImageData(z,0,0); } }
    const d=x.getImageData(0,0,w,h), D=d.data, cv=document.createElement('canvas'); cv.width=w+2; cv.height=h+2; const y=cv.getContext('2d',{willReadFrequently:true}), im=y.createImageData(w+2,h+2), E=im.data, on=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&D[(j*w+i)*4+3]>=120;
    for(let j=-1;j<=h;j++) for(let i=-1;i<=w;i++){ const o=((j+1)*(w+2)+i+1)*4; if(on(i,j)){ const s=(j*w+i)*4; for(let c=0;c<3;c++) E[o+c]=Math.round(D[s+c]/17)*17; E[o+3]=255; } else if(on(i-1,j)||on(i+1,j)||on(i,j-1)||on(i,j+1)){ E[o]=20; E[o+1]=14; E[o+2]=18; E[o+3]=255; } }
    y.putImageData(im,0,0); out={cv,w:w+2,h:h+2}; }catch(e){ out=null; }
  CREST.set(key,out); return out; }

/* ═══ THE BIG FLAG ═══ the team's colour with its logo in the middle, a band of the second colour along the top and the bottom, blowing in
   eight drawings: each column of the cloth rides the wave a little later than the one before it, light where it turns to the sun and
   dark in the fold. The logo reads the right way round whichever way the cloth streams. (x, y) is the top of the pole. */
const FW=34, FH=23, CLOTH=new Map();
function clothPics(o,dir){ const key=o.pk+dir+(o.crest?'c'+(o.crest.id||(o.crest.id=++nid)):''); let a=CLOTH.get(key); if(a) return a; const P=o.P, S=P[SH], T=distC(P[SH][1],P[AC][1])<70?WHITE_:P[AC], base=document.createElement('canvas'); base.width=FW; base.height=FH; const b=base.getContext('2d',{willReadFrequently:true});
  b.fillStyle=S[1]; b.fillRect(0,0,FW,FH); b.fillStyle=T[1]; b.fillRect(0,1,FW,2); b.fillRect(0,FH-3,FW,2);
  if(o.crest){ const c=o.crest, k=Math.min(1,(FW-6)/c.w,(FH-1)/c.h), w=Math.round(c.w*k), h=Math.round(c.h*k); b.imageSmoothingEnabled=false; b.drawImage(c.cv,Math.round((FW-w)/2),Math.round((FH-h)/2),w,h); }
  else { b.fillStyle=T[1]; for(let i=0;i<5;i++) b.fillRect(Math.round(FW/2-7+i*3),Math.round(FH/2-5+(i%2)),2,9); }
  const D=b.getImageData(0,0,FW,FH).data, n=8, pad=5; a=[];
  for(let f=0;f<n;f++){ const cv=document.createElement('canvas'), W=FW+2, HH=FH+pad*2; cv.width=W; cv.height=HH; const x=cv.getContext('2d',{willReadFrequently:true}), im=x.createImageData(W,HH), u=new Uint32Array(im.data.buffer), ed=rgb('#140e12'), on=new Uint8Array(W*HH);
    for(let i=0;i<FW;i++){ const g=i/FW, ph=(g*1.45-f/n)*Math.PI*2, dy=Math.round(Math.sin(ph)*3.1*Math.min(1,g*1.7)+g*1.6), sl=Math.cos(ph)*Math.min(1,g*2.2), X=dir>0?1+i:W-2-i, si=dir>0?i:FW-1-i;
      for(let j=0;j<FH;j++){ const q=(j*FW+si)*4, Y=j+pad+dy; if(Y<1||Y>=HH-1) continue; const m=sl>.55?.8:sl<-.6?1.16:1, c=k=>Math.max(0,Math.min(255,Math.round(D[q+k]*m+(m>1?8:0)))); u[Y*W+X]=((255<<24)|(c(2)<<16)|(c(1)<<8)|c(0))>>>0; on[Y*W+X]=1; } }
    for(let i=0;i<W*HH;i++) if(!on[i]){ const X=i%W; if((X&&on[i-1])||(X<W-1&&on[i+1])||(i>=W&&on[i-W])||(i<W*(HH-1)&&on[i+W])) u[i]=ed; }
    x.putImageData(im,0,0); a.push({cv,w:W,h:HH,pad}); }
  CLOTH.set(key,a); return a; }
function cloth(ctx,o,t,x,y,s,dir){ const a=clothPics(o,dir), q=a[((Math.floor(t*11)%a.length)+a.length)%a.length]; ctx.save(); ctx.imageSmoothingEnabled=false; ctx.drawImage(q.cv,Math.round(dir>0?x-s:x-(q.w-1)*s),Math.round(y-(q.pad-1)*s),Math.round(q.w*s),Math.round(q.h*s)); ctx.restore(); }
/* what sits on top of the chain crew's sticks: the ball with its white band, or the down: o.post = 'stick' or 1 to 4 */
const MARKS={}, DIGIT={1:['..#..','.##..','..#..','..#..','..#..','..#..','.###.'],2:['.###.','#...#','....#','..##.','.#...','#....','#####'],3:['.###.','#...#','....#','..##.','....#','#...#','.###.'],4:['...#.','..##.','.#.#.','#..#.','#####','...#.','...#.']};
function markOf(what){ if(MARKS[what]) return MARKS[what]; const D=DIGIT[what], R=D?['.###########.','#ooooooooooo#',...Array.from({length:11},(_,j)=>'#o'+[...'.........'].map((c,i)=>{ const r=D[j-2]; return r&&r[i-2]==='#'?'w':'k'; }).join('')+'o#'),'#ooooooooooo#','.###########.']:['..#####..','.#ooooo#.','#ohhoooo#','#ohooooo#','#wwwwwww#','#wwwwwww#','#oooooOO#','#ooooOOO#','.#oOOOO#.','..#####..'];
  const w=R[0].length, h=R.length, cv=document.createElement('canvas'); cv.width=w; cv.height=h; const x=cv.getContext('2d',{willReadFrequently:true}), im=x.createImageData(w,h), u=new Uint32Array(im.data.buffer), C={'#':'#140e12',o:'#ff7a1a',O:'#c4560c',h:'#ffa04f',k:'#17191d',w:'#f6f7f4'}; R.forEach((r,j)=>[...r].forEach((k,i)=>{ if(C[k]) u[j*w+i]=rgb(C[k]); })); x.putImageData(im,0,0); return MARKS[what]={cv,w,h}; }
/* ═══ DRAWING ONE ═══ x, y the point they stand on, face the way they look (as the players' facings), s the size of an art pixel, lift how far off the ground */
function put(ctx,o,n,t,x,y,face,s,lift,now){ if(!o) return; const v=viewOf(face), f=frameAt(n,t), c=get(o,n,f,v,now); if(!c) return; const mir=c.v===v||o.mir==null?mirrored(face):o.mir; o.mir=mir; o.last=c;   /* a picture that stands in for one not painted yet keeps the way it was turned */
  const m=mir?-1:1, X=Math.round(o.kind==='chain'&&c.tip?x-m*c.tip[0]*s:x), Y=Math.round(y); lift=lift||0;   /* the chain crew: x is where the stick stands */
  ctx.save(); ctx.imageSmoothingEnabled=false; const sw=n==='pushup'?28:n==='kneel'?15:12, sh=lift>0?Math.max(6,sw-lift/3):sw; ctx.fillStyle='rgba(0,0,0,.4)'; ctx.fillRect(Math.round(X-sh/2*s),Math.round(Y-s),Math.round(sh*s),Math.round(2*s));
  ctx.translate(X,Y); if(mir) ctx.scale(-1,1); ctx.drawImage(c.cv,c.ox*s,Math.round(c.oy*s-lift),c.w*s,c.h*s); ctx.restore();
  /* the flag streams out behind the way they run; standing, or running up or down the field, to the right, or to the side he is told (dir). The pole is long enough for the cloth to fly over everybody's head */
  if(o.kind==='flag'&&c.tip) cloth(ctx,o,t+(o.id%5)*.13,X+m*c.tip[0]*s,Y+c.tip[1]*s-lift,s,o.dir||(/ight/.test(face)&&n!=='pole'?-1:1));
  if(o.kind==='chain'&&c.tip){ const q=markOf(o.post||'stick'), z=Math.max(1,s); ctx.save(); ctx.imageSmoothingEnabled=false; ctx.drawImage(q.cv,Math.round(X+m*c.tip[0]*s-q.w*z/2),Math.round(Y+(c.tip[1]+1.6)*s-q.h*z-lift),Math.round(q.w*z),Math.round(q.h*z)); ctx.restore(); }   /* never smaller than its own pixels: a 3 has to stay a 3 */
  return {x:X+m*c.hand[0]*s,y:Y+c.hand[1]*s-lift}; }
function flush(){ CLOTH.clear(); PICS.clear(); CVS.clear(); PEOPLE.clear(); ALSO.clear(); WANT.length=0; ASKED.clear(); SEEN.clear(); DOES.clear(); }
return {also,M:{HE,AC,SK},who,put,need,first,work,next,newGame,crest,cloth,flush,frameAt,noel:v=>{ if(v!=null&&v!==NOEL){ NOEL=!!v; PEOPLE.clear(); } return NOEL; },poses:()=>Object.keys(POSE).concat(['run','runFlag']),len:n=>{ const q=frames(n); return q?q.F.length/q.fps+(q.hold?q.hold[1]:0):0; },left:()=>WANT.length,_paint:paint,_frames:frames,_cv:canvasOf,_n:()=>[PICS.size,CVS.size]};
})();
