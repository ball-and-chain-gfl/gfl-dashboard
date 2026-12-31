/* ═══ GFL SEASONS: THE STADIUMS ═══ (12-30, Bryan: "the lights are just floating and theres nothing up there, doesnt look like a real stadium", "maybe we can add in different stadium types for managers to choose from")
   What stands round a home team's field, in the five kinds a manager can pick in the locker room (stadOf in v6-sprites.js): bowl, canopy, brick, skyline, town. A look and nothing else.
   BEHIND A KICK: how the rows of the stand rise (geo: two decks for the bowl and the canopy, one for the others, the same twenty-two rows for all), and what stands on the last of them (TOPS): light towers and a video
   board on a rim, a roof on its columns, an arcade, a city behind the open end, trees and a press box. It is a picture cut to the crowd's own pixel (stad/top-*.webp, tools/stad/cut.py), about 25 KB, asked for when a game's
   home is set and only the one. It is coloured for the light once (tint): by day the lamps are off, in rain and snow they are on and all of it is greyer, at night they glow. That, the face between two decks (front) and the
   wall (wall) are painted ahead in small steps, between plays (step, called from fgSoon in v6-engine.js); a frame of a kick only lays them down.
   ON THE FIELD: the colours of the wall round it (field) and of the steps and stairs of the stand (steps, asked by v6-crowd.js). Bowl is how it always was. */
const STAD=(()=>{
'use strict';
const cvs=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }, clamp=(v,a,b)=>v<a?a:v>b?b:v, H1=(a,b)=>{ const v=Math.sin(a*12.9898+b*78.233)*43758.5453; return v-Math.floor(v); };
/* w, h: the picture without its foot, which goes on 18 pixels further down behind the last row. cx: what stands right behind the posts. up: how high its lower edge stands over that row's floor. lamps, boards: where they are [x,y,w,h]; n: how large the board's digits are.
   by: what stands beside it as far as the window goes, in columns of the same picture, never its board nor what there is only one of (a second score came in at the edge of a phone from 60 yards, and a wide window had five). f: turned round every other time, so both ends meet their like; l, r: the same piece again and again to that side */
const FOOT=18, TOPS={
  bowl:   {w:744,h:121,cx:372,up:3,n:5,lamps:[[5,14,46,21],[215,7,45,21],[485,7,45,21],[693,14,46,21]],boards:[[311,18,122,49]],by:{l:[[0,181]],r:[[562,744]]}},
  canopy: {w:750,h:106,cx:375,up:4,n:4,lamps:[[66,41,60,19],[141,42,42,12],[186,40,376,13],[568,42,42,12],[624,41,60,19]],boards:[[220,56,77,29],[453,56,78,29]],by:{f:[[0,202],[546,750]]}},
  brick:  {w:696,h:124,cx:348,up:0,n:3,lamps:[[96,16,113,19],[488,16,113,19]],boards:[[308,36,81,24]],by:{f:[[0,249],[448,696]]}},
  skyline:{w:557,h:120,cx:267,up:5,n:3,lamps:[[42,24,27,17],[435,24,27,17]],boards:[[69,58,68,30]],far:103,near:[[42,20,27,24],[53,40,6,64],[64,53,78,52],[435,20,27,24],[446,40,6,64]],by:{f:[[0,66],[140,257],[284,557]]}},
  town:   {w:658,h:122,cx:382,up:7,n:4,lamps:[[139,1,34,10],[265,1,34,10],[466,1,34,10],[590,1,34,10]],boards:[[503,36,81,42]],panes:[348,45,72,16],hills:58,by:{f:[[62,281],[607,658]]}} };
/* ── the rows of the stand behind the end zone: r a row, y yards behind the end line, z yards up. sp: the first row of the upper deck */
const ROWS=22, ONE={n:ROWS,sp:0,y:r=>8.3+r*.95,z:r=>.9+r*.42}, TWO={n:ROWS,sp:12,y:r=>r<12?8.3+r*.95:20.2+(r-12)*.66,z:r=>r<12?.9+r*.33:7.15+(r-12)*.36};
const kindOf=h=>{ const l=typeof window!=='undefined'&&window.LAB&&window.LAB.stad, k=l||h&&h.stad; return TOPS[k]?k:'bowl'; }, geo=k=>k==='bowl'||k==='canopy'?TWO:ONE;
/* whose house it is: the team's id. Head to head the two are named in the game itself (and whoever watches one is neither of them) */
function idOf(o){ const own=!(o&&!o.home), d=o&&o.pvp&&o.pvp.doc, r=d&&o.pvp.role==='b'?'b':'a'; if(d){ const s=d[own?r:r==='a'?'b':'a']; if(s&&s.tid!=null) return s.tid; } return typeof SHOW!=='undefined'&&SHOW.host?SHOW.host(o).id:null; }
/* a game's home is set (start in v6-match.js) */
function home(o,h){ if(!h) return; let k='bowl'; try{ k=stadOf(idOf(o)); }catch(e){} h.stad=k; load(kindOf(h)); }

/* ── THE PICTURE ── */
const PIC={}, LOST={}; function load(k){ let P=PIC[k]; if(P||typeof Image==='undefined') return P; P=PIC[k]={ok:false,im:new Image()}; const im=P.im, go=()=>{ P.ok=im.naturalWidth>0; }; im.onload=()=>{ if(im.decode) im.decode().then(go,go); else go(); }; im.onerror=()=>{ if((LOST[k]=(LOST[k]||0)+1)<4) setTimeout(()=>{ delete PIC[k]; load(k); },4000*LOST[k]); }; im.src='stad/top-'+k+'.webp'; return P; }   /* a line that dropped it: three more tries, a little later each */
/* ── THE LIGHT ── lt: 'day','late','dusk','night'; wx: 'rain','snow' or ''. m: how much of each colour is left, a: what is added, g: under 1 the dark parts come up */
const TONE={day:{m:[1,1,1],a:[4,6,10],g:.74},late:{m:[1.03,.96,.84],a:[12,8,2],g:.8},dusk:{m:[.86,.72,.74],a:[12,4,12],g:1},night:{m:[.6,.64,.78],a:[2,4,10],g:1},grey:{m:[.86,.9,.94],a:[10,13,17],g:.84}};
const toneOf=(lt,wx)=>wx&&(lt==='day'||lt==='late')?'grey':lt, lampsOn=(lt,wx)=>!!wx||lt==='dusk'||lt==='night', hexOf=(r,g,b)=>'#'+[r,g,b].map(v=>Math.round(clamp(v,0,255)).toString(16).padStart(2,'0')).join('');
const curve=t=>{ const T=TONE[t], C=[0,1,2].map(i=>new Uint8ClampedArray(256)); for(let i=0;i<3;i++) for(let v=0;v<256;v++) C[i][v]=255*Math.pow(v/255,T.g)*T.m[i]+T.a[i]; return C; };
const tint=(c,t)=>{ const C=curve(t), n=parseInt(c.slice(1),16); return hexOf(C[0][n>>16&255],C[1][n>>8&255],C[2][n&255]); };
const AIR={day:[176,204,232],late:[226,206,178],dusk:[196,120,104],night:[20,26,46],grey:[150,159,168]}, HAZE={day:.3,late:.3,dusk:.2,night:.12,grey:.42};
/* one kind in one light: J is the work, in steps of a few rows. The last thing it is given is its glow */
let TOP=null, JOB=null; const keyOf=(k,lt,wx)=>k+toneOf(lt,wx)+(lampsOn(lt,wx)?'*':'')+(wx==='snow'?'s':''), UP=26, STEP=20, inR=(x,y,R)=>R.some(r=>x>=r[0]&&x<r[0]+r[2]&&y>=r[1]&&y<r[1]+r[3]);
function begin(k,lt,wx,key){ const P=load(k); if(!P||!P.ok) return null; const T=TOPS[k], w=P.im.naturalWidth, h=P.im.naturalHeight, c=cvs(w,h+UP), x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(P.im,0,0); const d=x.getImageData(0,0,w,h); return {k,lt,wx,key,T,w,h,c,x,d,y:0,C:curve(toneOf(lt,wx)),t:toneOf(lt,wx),on:lampsOn(lt,wx)}; }
function rows(J){ const {T,w,h,C,t,on}=J, D=J.d.data, far=T.far||0, air=AIR[t], hz=HAZE[t], night=t==='night', day=t==='day'||t==='late', snow=J.wx==='snow', cap=night||t==='dusk'?[176,186,208]:[232,238,244], pane=T.panes;
  for(let y=J.y,e=Math.min(h,y+STEP);y<e;y++) for(let x=0;x<w;x++){ const i=(y*w+x)*4; if(!D[i+3]) continue; let r=D[i], g=D[i+1], b=D[i+2]; const l=r*.3+g*.59+b*.11;
      if(l>128&&inR(x,y,T.lamps)){ if(!on){ const q=132+(l-128)*.62; r=q*.96; g=q; b=q*1.05; } D[i]=r; D[i+1]=g; D[i+2]=b; continue; }   /* a lamp: lit it keeps its own colour in any light, off it is glass */
      const there=y<far&&!inR(x,y,T.near), glass=(there||pane&&inR(x,y,[pane]))&&l>112&&r>b*1.35&&g>b*1.08;   /* the windows of the city and of the press box */
      if(glass&&!day){ if(t==='grey'){ r=r*.8+20; g=g*.8+18; b=b*.8+16; } D[i]=r; D[i+1]=g; D[i+2]=b; continue; }
      if(glass){ r=l*.55; g=l*.66; b=l*.78; } else if(there&&!night){ const s=t==='dusk'?.25:.5; r+=(l-r)*s; g+=(l-g)*s; b+=(l-b)*s; if(t!=='dusk'){ r+=14; g+=14; b+=14; } }
      r=C[0][clamp(r|0,0,255)]; g=C[1][clamp(g|0,0,255)]; b=C[2][clamp(b|0,0,255)]; const q=there?hz:T.hills&&y<104&&l<100&&b>g*1.02?hz*.5:0; if(q){ r+=(air[0]-r)*q; g+=(air[1]-g)*q; b+=(air[2]-b)*q; }
      D[i]=r; D[i+1]=g; D[i+2]=b; }
  /* snow lies on whatever is open to the sky, on what is wide enough for it */
  if(snow) for(let y=Math.max(1,J.y),e=Math.min(h-FOOT,J.y+STEP);y<e;y++) for(let x=1;x<w-1;x++){ const i=(y*w+x)*4, u=i-w*4; if(!D[i+3]||D[u+3]||!(D[i+7]||D[i-1])||inR(x,y,T.lamps)) continue; const q=y<far&&!inR(x,y,T.near)?.4:T.hills&&y>42&&y<62?.3:1; for(let j=0;j<3;j++) D[i+j]+=(cap[j]-D[i+j])*q; }   /* the hills and the city are far off: a breath of it, not a white line along them */
  J.y+=STEP; }
/* the light round the lamps L */
function glow(x,t,L){ const s=t==='night'?1:t==='dusk'?.62:.4; for(const [a,b,lw,lh] of L){ const n=Math.max(1,Math.round(lw/62)), R=lw>60?46:Math.min(52,lw*.62+20); for(let i=0;i<n;i++){ const cx=a+lw*(i+.5)/n, cy=b+lh/2+UP, g=x.createRadialGradient(cx,cy,2,cx,cy,R), q=s*(n>1?.26:.42); [[0,1],[.25,.62],[.55,.22],[1,0]].forEach(([p,v])=>g.addColorStop(p,'rgba(255,243,212,'+(q*v).toFixed(3)+')')); x.fillStyle=g; x.fillRect(cx-R,cy-R,R*2,R*2); } } }
/* the pieces that go beside it, each with its own lamps lit; of a piece that is laid again and again the light reaches into the next one */
function beside(J){ const o={}, h=J.c.height, by=J.T.by; J.x.clearRect(0,0,J.w,h); J.x.putImageData(J.d,0,UP); for(const k in by){ const w=by[k].reduce((q,[a,b])=>q+b-a,0), c=cvs(w,h), x=c.getContext('2d'), L=[]; let u=0; for(const [a,b] of by[k]){ x.drawImage(J.c,a,0,b-a,h,u,0,b-a,h); for(const [p,q,lw,lh] of J.T.lamps) if(p+lw/2>=a&&p+lw/2<b) L.push([p-a+u,q,lw,lh]); u+=b-a; }
    if(J.on){ glow(x,J.t,L); if(k!=='f') for(const d of [-w,w]) glow(x,J.t,L.map(([p,q,lw,lh])=>[p+d,q,lw,lh])); } o[k]=c; } return o; }
function done(J){ if(J.on) glow(J.x,J.t,J.T.lamps); const c=cvs(J.w,J.c.height); c.getContext('2d').drawImage(J.c,0,0); return {key:J.key,k:J.k,c,by:J.by,T:J.T}; }   /* onto a canvas of its own, one the phone's graphics keep */
/* ── ONE STEP OF WHAT IS STILL TO BE MADE for the house h in this light. True: there was something. all: everything at once (a kick that comes before anybody had a quiet moment) */
function step(h,lt,wx,all,hc){ if(!h||typeof document==='undefined') return false; const k=kindOf(h), key=keyOf(k,lt,wx); let did=false; do{ if(TOP&&TOP.key===key){ JOB=null; break; } if(!JOB||JOB.key!==key){ JOB=begin(k,lt,wx,key); if(!JOB) break; } else if(JOB.y<JOB.h) rows(JOB); else if(!JOB.by) JOB.by=beside(JOB); else { TOP=done(JOB); JOB=null; } did=true; } while(all);
  if(hc&&(all||!did)){ const n=NEW; if(geo(k).sp) front(h,hc,lt,wx); if(all||n===NEW) wall(h,hc,lt,wx); did=did||n!==NEW; } return did; }
/* what there is to lay down: in this light, or as it was in the last one; nothing yet if the picture is still on its way (then a plain rim closes the stand) */
const top=h=>TOP&&TOP.k===kindOf(h)?TOP:null;

/* ── THE SCORE on the video boards, the way round the header has it (away from home the two said 10 3 and 3 10 at once), a stroke of each side's colour under it. Painted when it changes */
const DG=[[7,5,5,5,7],[2,6,2,2,2],[7,1,7,4,7],[7,1,3,1,7],[5,5,7,1,1],[7,4,7,1,7],[7,4,7,5,7],[7,1,1,1,1],[7,5,7,5,7],[7,5,7,1,7]];
let BD=null; function board(k,a,b,ca,cb){ const T=TOPS[k], [, ,w,h]=T.boards[0], key=[k,a,b,ca,cb].join(); if(BD&&BD.key===key) return BD.c; const c=BD&&BD.c.width===w&&BD.c.height===h?BD.c:cvs(w,h), x=c.getContext('2d'), n=T.n, dh=n*5, bar=n>3?4:3, y=Math.floor((h-dh-bar-n)/2); BD={key,c}; x.fillStyle='#0b0e12'; x.fillRect(0,0,w,h); x.fillStyle='#11161c'; for(let i=0;i<h;i+=2) x.fillRect(0,i,w,1);
  [[a,ca,0],[b,cb,1]].forEach(([v,col,i])=>{ const s=String(Math.max(0,v|0)), tw=s.length*n*3+(s.length-1)*n; let u=Math.round(w*(i?.75:.25)-tw/2+(i?1:-1)*n*.2); const bw=Math.max(tw,n*5), bx=Math.round(u+tw/2-bw/2); x.fillStyle=col; x.fillRect(bx,y+dh+n,bw,bar); x.fillStyle='#FFE7A6'; for(const q of s){ DG[+q].forEach((m,j)=>{ for(let g=0;g<3;g++) if(m>>(2-g)&1) x.fillRect(u+g*n,y+j*n,n,n); }); u+=n*4; } }); return c; }
/* a colour that shows on a dark board */
const lit=c=>{ let q=c; for(let i=0;i<6&&lumC(q)<.34;i++) q=mixC(q,'#ffffff',.22); return q; };

/* ── THE FACE BETWEEN THE TWO DECKS and THE WALL, in the crowd's pixel, each as wide as four blocks of seats and laid side by side. nm: the home team's name in the letters of the crowd's signs, running round the ribbon board */
const BW=396, FH=30, WH=13, KEEP=new Map(); let NEW=0; const kept=(key,f)=>{ let c=KEEP.get(key); if(!c){ if(KEEP.size>7) KEEP.clear(); KEEP.set(key,c=f()); NEW++; } return c; };
function letters(x,nm,y,col,gap,sep){ const F=typeof CROWD!=='undefined'&&CROWD._sign?CROWD._sign.FONT:null; if(!F) return; const T=[...String(nm||'').toUpperCase()].filter(c=>c===' '||F[c]), W=c=>c===' '?3:F[c].indexOf('/')+1, tw=T.reduce((q,c)=>q+W(c),0); if(!tw) return; const n=Math.max(1,Math.floor(BW/(tw+gap))), pitch=BW/n; for(let i=0;i<n;i++){ let u=Math.round(i*pitch+(pitch-tw)/2); x.fillStyle=col; for(const c of T){ if(c!==' ') F[c].split('/').forEach((l,j)=>{ for(let g=0;g<l.length;g++) if(l[g]==='#') x.fillRect(u+g,y+j,1,1); }); u+=W(c); } const m=Math.round(i*pitch); x.fillStyle=sep; x.fillRect(m,y+1,3,3); } }
function front(h,hc,lt,wx){ const k=kindOf(h), t=toneOf(lt,wx), nm=h&&h.name; return kept(['f',k,hc,t,nm].join(),()=>{ const c=cvs(BW,FH), x=c.getContext('2d'), R=(a,b,w,q,s)=>{ x.fillStyle=s; x.fillRect(a,b,w,q); }, S=s=>tint(s,t), steel=k==='canopy', dim=t==='day'||t==='late', A=steel?'#d5dbe0':'#a3a49f', B=steel?'#b3bbc3':'#8b8d8a', D=steel?'#7d8790':'#5f6364';
    R(0,0,BW,1,S(steel?'#eef2f5':'#c6c7c1')); R(0,1,BW,4,S(A)); R(0,5,BW,1,S(B)); for(let i=0;i<BW;i+=33) R(i,1,1,5,S(D));
    /* the ribbon board */
    const bg=mixC(hc,'#000000',.3); R(0,6,BW,1,S('#1b1f25')); R(0,7,BW,7,bg); R(0,7,BW,1,mixC(hc,'#ffffff',.12)); letters(x,nm,8,'#F4F3EC',14,mixC(hc,'#ffffff',.45)); R(0,14,BW,1,S('#14171c'));
    /* the suites: rooms behind glass, most of them lit, somebody standing in them here and there */
    R(0,15,BW,10,S('#23282f')); for(let i=0,n=0;i<BW;i+=11,n++){ if(n%3===2){ R(i+10,15,2,10,S(B)); R(i+12,15,1,10,S(D)); } const v=H1(n,3), on=!dim&&v<.8, hi=on?v<.35?'#f2cf8e':'#d9ae6c':S(v<.5?'#5b6d7e':'#4c5c6c'), lo=on?v<.35?'#c9995a':'#a87e48':S(v<.5?'#43525f':'#394753'), a=n%3?i+1:i+2, w=n%3===0?8:9; R(a,16,w,3,hi); R(a,19,w,5,lo); if(!on) R(a+1,16,2,2,S('#7b8fa2')); if(H1(n,7)<.62){ const q=a+1+Math.floor(H1(n,9)*5); R(q,18,2,2,on?'#3a2a20':S('#222b34')); R(q-(H1(n,5)<.5?1:0),20,3,4,on?'#2b2027':S('#1c242c')); } }
    R(0,25,BW,1,S(A)); R(0,26,BW,4,S('#15181d')); return c; }); }
function wall(h,hc,lt,wx){ const k=kindOf(h), t=toneOf(lt,wx), nm=h&&h.name; return kept(['w',k,hc,t,nm].join(),()=>{ const c=cvs(BW,WH), x=c.getContext('2d'), R=(a,b,w,q,s)=>{ x.fillStyle=s; x.fillRect(a,b,w,q); }, dk=t==='night'?.12:0, S=s=>dk?mixC(s,'#0a0e1c',dk+.12):s, base=mixC(hc,'#000000',.25);
    if(k==='canopy'){ R(0,0,BW,WH,S('#20252c')); R(0,0,BW,1,S('#8f99a3')); R(0,2,BW,8,mixC(hc,'#000000',.34)); R(0,2,BW,1,mixC(hc,'#ffffff',.14)); letters(x,nm,4,'#F4F3EC',18,mixC(hc,'#ffffff',.45)); for(let i=0;i<BW;i+=66) R(i,2,1,8,S('#20252c')); }
    else if(k==='brick'){ R(0,0,BW,WH,S('#8c4433')); for(let j=0;j<4;j++){ R(0,4+j*3-1,BW,1,S('#6d3226')); for(let i=j&1?0:4;i<BW;i+=8) R(i,3+j*3,1,2,S('#6d3226')); } for(let i=0;i<BW;i+=3) if(H1(i,2)<.3) R(i,3+3*Math.floor(H1(i,4)*3),3,2,S('#9d513d')); R(0,0,BW,2,S('#cdb691')); R(0,2,BW,1,S('#5a2c22')); for(let i=0;i<BW;i+=66){ R(i,0,8,WH,S('#bda37d')); R(i+7,1,1,WH,S('#8d7758')); R(i,0,8,1,S('#e0cda9')); } }
    else if(k==='skyline'){ R(0,0,BW,WH,S('#5a6478')); R(0,0,BW,1,S('#a9b4c6')); R(0,2,BW,3,base); for(let i=0;i<BW;i+=22){ R(i,1,1,WH,S('#3f4859')); R(i+1,6,1,WH-7,S('#6d788d')); } R(0,WH-2,BW,2,S('#3b4354')); }
    else if(k==='town'){ R(0,0,BW,WH,S('#3a2a1c')); for(let i=0,n=0;i<BW;i+=6,n++){ const q=H1(n,6); R(i,1,5,WH-1,S(q<.33?'#8a5f38':q<.66?'#7d5431':'#95683f')); R(i,1,1,WH-1,S('#a67849')); } R(0,3,BW,1,S('#b98a56')); R(0,4,BW,1,S('#5a3f27')); R(0,9,BW,1,S('#b98a56')); R(0,10,BW,1,S('#5a3f27')); R(0,0,BW,1,S('#c69a66')); }
    else { R(0,0,BW,WH,base); R(0,0,BW,1,mixC(base,'#ffffff',.26)); for(let i=0;i<BW;i+=22) R(i,1,1,WH-1,mixC(base,'#000000',.32)); R(0,WH-2,BW,2,mixC(base,'#000000',.3)); }
    return c; }); }

/* ── THE FIELD'S OWN VIEW ── the wall behind the end zone and along the sides: w the wall, l its lit upper edge, s its seams, side: the panels along the sidelines, in turn, g how long one is of the seven yards it has, p the post after it. Nothing here for the bowl: as it always was */
let FC_=null; function field(h,hc){ const k=kindOf(h); if(k==='bowl') return null; if(FC_&&FC_.k===k&&FC_.hc===hc) return FC_; const b=mixC(hc,'#000000',.25), L=mixC(hc,'#ffffff',.22);
  return FC_={k,hc,...({canopy:{w:'#1b2027',l:'#aab4be',s:'#0f1216',in:mixC(hc,'#000000',.12),side:[L,mixC(hc,'#000000',.1)],g:6.6},brick:{w:'#8c4433',l:'#d6c19b',s:'#62301f',side:['#8c4433','#83402f'],g:5.9,p:'#d0ba94'},skyline:{w:'#566078',l:'#b4c0d3',s:'#3b4355',in:b,side:['#727e95','#727e95',L],g:6.5,p:'#434c5f'},town:{w:'#80562f',l:'#c69a66',s:'#4a3219',side:['#956840','#8a5f38','#9c7046'],g:6.5,p:'#5d4027'}})[k]}; }
/* the stand's steps and stairs: [the ground under the seats, the same one row on, its edge, the stairs, their edge, a step, a joint], and how much of the seats is the home colour. bench: planks instead of seats */
const STEPS={canopy:{c:['#262c33','#2a3038','#191d22','#515b66','#7c8894','#66717d','#333a42'],s:'#5a6470'},brick:{c:['#2b2422','#2f2826','#1b1614','#5a4a41','#8a7564','#6d5b4f','#3a2f29'],s:'#4b3d35'},skyline:{c:['#20242e','#242935','#151922','#3d465a','#66738f','#4f5a72','#272d3a'],s:'#3a4354'},town:{c:['#2a2119','#2e251c','#1a140f','#5e4832','#93734e','#755a3e','#3a2c1e'],s:'#7d6040',bench:1}}, steps=k=>STEPS[k]||null;
return {ROWS,UP,FOOT,BW,FH,WH,TOPS,home,kind:kindOf,geo,load,step,top,board,lit,front,wall,field,steps,_id:idOf,_pic:PIC,_now:()=>({top:TOP&&TOP.key,job:JOB&&JOB.key,y:JOB&&JOB.y}),_clear(){ TOP=JOB=BD=FC_=null; KEEP.clear(); }};
})();
