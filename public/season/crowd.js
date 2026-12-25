/* ═══ GFL SEASONS: THE CROWD ═══ (12-23) The stadium knows whose house it is.
   Two sides, mixed through each other all round the field (12-24, user: "i dont like the angled divider between them, should
   be more mixed in with pockets and more scattings of your fans if youre the away team"): the house, pockets of visitors of
   every size with ragged edges, and visitors on their own or in twos and threes among the home people. A manager's fans
   travel: about one seat in four when it is a manager who visits, one in eight for a computer team (FEW and pocket). Each side has its own mood: calm, up (on their feet), hush (their own team needs quiet), roar, sunk. What is
   good for one is bad for the other.
   HOW IT IS DRAWN. Every person is a small pixel figure on the players' own pixel. They are painted once, a row at a time,
   into one picture per side (four rows of people, seven poses, three interleaved groups to a row and the ones who sit among
   the other side), a few rows a frame, and
   after that a frame only copies rows: about a hundred copies for a full stand, nothing per seat. The groups of a row bob
   and jump out of step with each other, which is all the movement there is.
   Nothing here touches a play. The engine asks for: watch (once a frame), stand (the field view), kick (behind the kicker),
   glow (phone lights and camera flashes, after the night has been laid over the field), people on the sideline, flush. */
const CROWD=(()=>{
'use strict';
/* ── sizes, in art pixels (one is one pixel of a player's sprite) ── */
const SEATS=8, SP=11, AIS=11, SEC=SEATS*SP+AIS, NSEC=8, SW=SEC*NSEC, RP=11, SH=26, V=4, G=4, MIX=3, DEEP=34;   /* the last group of a row are the ones who sit among the other side */
/* every other row sits half a seat across from the one in front */
const LEFT=v=>Math.round(AIS/2)+(v&1?2:-2);
const SIT=0, STAND=1, UPA=2, UPB=3, SUNK=4, BSIT=5, BUP=6, NP=7;   /* the last two from behind: the stand behind the near end line */
/* (12-24) what only a ritual asks for (v6-rites.js), the home side's too: a clap at the chest, one arm up, hands on heads, four fingers, every towel up (two of them, turn about), and standing with their backs to us. Painted when one of them is near, put away after it */
const CLAP=7, ONE=8, HEAD=9, FOUR=10, TWA=11, TWB=12, BST=13, XP=14, ALT={[CLAP]:STAND,[ONE]:UPA,[HEAD]:SUNK,[FOUR]:UPA,[TWA]:UPA,[TWB]:UPB,[BST]:BSIT};
const H01=(a,b,c)=>{ const v=Math.sin(a*12.9898+(b||0)*78.233+(c||0)*37.719)*43758.5453; return v-Math.floor(v); };
const calmMotion=typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion:reduce)');
const still=()=>!!(calmMotion&&calmMotion.matches);

/* ── THE PEOPLE ── letters: H h hair or hat, F f skin, e eyes, m mouth, S s D shirt (plain, lit, shaded), N the number, A a sleeve,
   K hand, P p trousers, C c b hat, its shade and its brim, Q hood, T t towel, G the foam finger, W scarf */
const HEADS={
  short:['..HHHH..','.HHHHHH.','.HFFFFH.','.FeFFeF.','..FmmF..'],
  bald: ['..FFFF..','.FFFFFF.','.FFFFFF.','.FeFFeF.','..FmmF..'],
  beard:['..HHHH..','.HHHHHH.','.HFFFFH.','.FeFFeF.','.hHmmHh.'],
  long: ['..HHHH..','.HHHHHH.','.HFFFFH.','.HeFFeH.','.HFmmFH.','.Hh..hH.'],
  curly:['.HHHHHH.','HHHHHHHH','HHFFFFHH','HFeFFeFH','..FmmF..'],
  cap:  ['..CCCC..','.CCCCCc.','.bbbbbb.','.FeFFeF.','..FmmF..'],
  knit: ['...bb...','..CCCC..','.CCCCCc.','.bbbbbb.','.FeFFeF.','..FmmF..'],
  hood: ['..QQQQ..','.QQQQQq.','.QFFFFq.','.QeFFeq.','.QFmmFq.'] };
/* each body: rows from the top, where the head's crown goes [x,y], and what is drawn over the head */
const BODY={
  [SIT]:{h:[2,0],r:['............','............','............','............','............','..sSSSSSSD..','.sSSSNNSSDD.','.sSSSNNSSDD.','.AaSSSSSDaA.','.AaSSSSSDaA.','..KKPPPPKK..','..PPPPPPPp..']},
  [STAND]:{h:[2,0],r:['............','............','............','............','............','..sSSSSSSD..','.sSSSNNSSDD.','.AsSSNNSSDA.','.AaSSSSSDaA.','.AaSSSSSDaA.','.KKSSSSSDKK.','..PPPPPPPp..','..PPPppPPp..','..PPP..PPp..','..PPP..PPp..','..PPP..PPp..']},
  [UPA]:{h:[2,4],r:['.KK......KK.','.AA......AA.','.AA......AA.','.AA......AA.','..AA....AA..','..AA....AA..','..SS....SD..','..SSS..SSD..','..SSS..SSD..','...sSSSSD...','...SSNNSD...','...SSNNSD...','...SSSSSD...','...SSSSSD...','...PPPPPp...','..PPPppPPp..','..PPP..PPp..','..PPP..PPp..','..PPP..PPp..']},
  [UPB]:{h:[2,3],r:['....KKKK....','...AKKKKA...','..AA....AA..','.AA......AA.','.AA......AA.','..AA....AA..','..SS....SD..','...SS..SD...','...sSSSSD...','...SSNNSD...','...SSNNSD...','...SSSSSD...','...SSSSSD...','...PPPPPp...','..PPPppPPp..','..PPP..PPp..','..PPP..PPp..','..PPP..PPp..']},
  /* hands on the head, elbows out */
  [SUNK]:{h:[2,1],r:['............','............','............','............','.AA......AA.','..AA....AA..','..sSSSSSSD..','...SSNNSD...','...SSNNSD...','...SSSSSD...','..PPPPPPPp..'],
    o:['............','..KKK..KKK..','.AA......AA.','AA........AA','.AA......AA.']},
  [CLAP]:{h:[2,0],r:['............','............','............','............','............','..sSSSSSSD..','.sSSSNNSSDD.','.AsSSSSSSDA.','.AAASKKSAAA.','..AAAKKAAA..','...SSKKSD...','..PPPPPPPp..','..PPPppPPp..','..PPP..PPp..','..PPP..PPp..','..PPP..PPp..']},
  [ONE]:{h:[2,4],r:['.........KK.','.........KK.','.........AA.','.........AA.','........AA..','........AA..','........SD..','.......SSD..','..sSSSSSSD..','.sSSSSSSSD..','.AsSNNSSSD..','.AaSNNSSSD..','.AaSSSSSSD..','.KKSSSSSSD..','..PPPPPPPp..','..PPPppPPp..','..PPP..PPp..','..PPP..PPp..','..PPP..PPp..']},
  [FOUR]:{h:[2,7],r:['.....K.K.K.K','.....K.K.K.K','.....KKKKKKK','.....KKKKKKK','.....KKKKKKK','......KKKK..','.......AA...','.......AA...','........AA..','........SD..','.......SSD..','..sSSSSSSD..','.sSSSSSSSD..','.AsSNNSSSD..','.AaSNNSSSD..','.AaSSSSSSD..','.KKSSSSSSD..','..PPPPPPPp..','..PPPppPPp..','..PPP..PPp..','..PPP..PPp..','..PPP..PPp..']} };
BODY[HEAD]=BODY[SUNK]; BODY[TWA]=BODY[UPA]; BODY[TWB]=BODY[UPB]; BODY[BST]=BODY[STAND];
/* head down, chin in his hands */
const SLUMP={h:[2,2],r:['............','............','............','............','............','............','............','.sSSSSSSSDD.','.AASSSSSDAA.','..AAPPPPAA..','..PPPPPPPp..'],o:['............','............','............','............','............','............','...KK..KK...','...AK..KA...']};
/* arms folded, looking on */
const FOLD={h:[2,1],r:['............','............','............','............','............','............','..sSSSSSSD..','.sSSSSSSSDD.','.AAAAKKAAAA.','..KAAAAAAK..','..PPPPPPPp..']};
const FOAM=['..GG...','..GG...','..GG...','..GGg..','.GGGGg.','GGGGGg.','.GGGGg.','..GGg..'];
const HAIR=[['#2a1d16','#1b120d'],['#4a3020','#33200f'],['#17171a','#0f0f12'],['#8a5a30','#6b4322'],['#c9a25c','#a5803f'],['#8d8f94','#6d6f75'],['#5b2c1c','#431e12'],['#1f1a1c','#141113']];
const TROU=[['#36435a','#28334a'],['#2a2d33','#1f2126'],['#7d7159','#615744'],['#46505f','#363e4b']];
const HX={}; const rgb=c=>HX[c]||(HX[c]=(()=>{ const n=parseInt(c.slice(1),16); return (255<<24)|((n&255)<<16)|(n&0xff00)|((n>>16)&255); })()>>>0);
const pale=c=>lumC(c)>.72;
/* a cloth in three tones */
const cloth=c=>pale(c)?[c,'#ffffff',mixC(c,'#5d6675',.34)]:[c,mixC(c,'#ffffff',.2),mixC(c,'#000000',.3)];
/* WHAT ONE OF THEM WEARS: side = {c the colour they wear, t what goes with it}, day = {rain,snow,event} */
function dress(side,day,h1,h2,h3,h4){ const P={}, sk=SKIN[Math.floor(h2*SKIN.length)%SKIN.length], hr=HAIR[Math.floor(h3*HAIR.length)%HAIR.length], tr=TROU[Math.floor(h4*97)%TROU.length];
  let c=side.c, num=side.t, plain=false;
  if(!day.event){ if(h1<.09) c=mixC(side.c,'#000000',.3); else if(h1<.2) c=mixC(side.c,'#ffffff',pale(side.c)?0:.2); else if(h1<.29&&!pale(side.c)){ c='#E4E2DB'; num=side.c; } else if(h1<.39){ c=['#3a4048','#7f868f','#4b5563'][Math.floor(h4*31)%3]; num=null; plain=true; } }
  const S=cloth(c); P.S=S[0]; P.s=S[1]; P.D=S[2]; P.N=S[0]; const mark=(h4*7.3)%1; if(num&&!plain&&distC(num,c)>70){ if(mark<.34) P.N=num; else if(mark<.5) P.band=num; }
  P.F=sk[1]; P.f=sk[0]; P.K=sk[1]; P.e=lumC(sk[1])<.35?'#120c0a':'#2a1b16'; P.m=sk[0]; P.H=hr[0]; P.h=hr[1]; P.P=tr[0]; P.p=tr[1];
  /* long sleeves or bare arms: in the cold and the wet, everybody's are long */
  const bare=!day.rain&&!day.snow&&h4<.55; P.A=bare?sk[1]:S[0]; P.a=bare?sk[0]:S[2];
  const hat=pale(side.c)&&side.t?side.t:side.c, hc=cloth(h3>.6&&side.t?side.t:hat); P.C=hc[0]; P.c=hc[2]; P.b=distC(hc[0],'#F1F0EA')>90?'#F1F0EA':mixC(hat,'#000000',.35);
  let head=h3<.3?'short':h3<.36?'bald':h3<.46?'beard':h3<.62?'long':h3<.7?'curly':'cap';
  if(day.snow){ head=h3<.72?'knit':h3<.84?'hood':'long'; const ct=h1<.45?side.c:h1<.72?mixC(side.c,'#000000',.45):['#2f343c','#4a515b','#59442f'][Math.floor(h4*31)%3], q=cloth(day.event?side.c:ct); P.S=P.A=q[0]; P.s=q[1]; P.D=P.a=q[2]; P.N=P.S; P.Q=q[0]; P.q=q[2]; P.scarf=h2<.6?(distC(side.c,ct)>60?side.c:side.t||'#F1F0EA'):null; P.K=h1<.6?mixC(side.c,'#000000',.3):P.K; }
  /* rain: most are in ponchos, in their colour or the clear plastic kind sold at the gate */
  else if(day.rain&&h2<.74){ head='hood'; const pc=day.event||h1<.5?side.c:h1<.8?'#C3CDD6':mixC(side.c,'#ffffff',.38), q=cloth(pc); P.S=P.A=P.Q=q[0]; P.s=q[1]; P.D=P.a=P.q=q[2]; P.N=P.S; P.poncho=true; }
  if(day.rain||day.snow) P.band=null; P.head=head; if(!day.rain&&!day.snow&&h4>.955){ P.paint=side.c; }
  return P; }
/* ── WHO SITS AMONG WHOM ── seat i of row v: 1 a visitor in the middle of the home people (alone, or two or three together), 2 a home fan who bought his seat in a visitors' pocket, 0 with his own */
const FEW=[.03,.062], run3=(i,v,k,p)=>{ for(let j=0;j<3;j++){ const q=i-j; if(q>=0&&H01(q,v,k)<p&&(j===0||H01(q,v,k+1)<(j===1?.52:.2))) return true; } return false; };
const among=(i,v,far)=>run3(i,v,91,FEW[far?1:0])?1:run3(i,v,95,.08)?2:0;
/* the quiet ones sit in the shade, so whoever is loud is bright: painted into the picture, because the two sides are everywhere */
const DARK={[SIT]:.15,[BSIT]:.15,[SUNK]:.42};
const shadeAll=(buf,k)=>{ const m=1-k; for(let i=0;i<buf.length;i++){ const c=buf[i]; if(c) buf[i]=((255<<24)|(((c>>16&255)*m+15*k)<<16)|(((c>>8&255)*m+11*k)<<8)|((c&255)*m+9*k))>>>0; } };
/* ── one row, one pose, one of its groups, painted into a picture ── */
function paintRow(buf,oy,side,day,v,pose,g){ const put=(x,y,c)=>{ if(x>=0&&x<SW&&y>=0&&y<SH&&c) buf[(oy+y)*SW+x]=rgb(c); };
  const stamp=(rows,x0,y0,P)=>{ for(let y=0;y<rows.length;y++){ const r=rows[y]; for(let x=0;x<r.length;x++){ const k=r[x]; if(k!=='.') put(x0+x,y0+y,P[k]); } } };
  for(let i=0;i<NSEC*SEATS;i++){ const h0=H01(i,v,side.n*7+1), mx=among(i,v,day.far); if(mx===1+side.n||h0<.05||(mx?MIX:Math.floor(H01(i,v,5)*MIX)%MIX)!==g) continue;
    const h1=H01(i,v,11+side.n), h2=H01(i,v,23+side.n), h3=H01(i,v,31+side.n), h4=H01(i,v,43+side.n), P=dress(side,day,h1,h2,h3,h4), cx=Math.floor(i/SEATS)*SEC+LEFT(v)+(i%SEATS)*SP-1;
    const back=pose===BSIT||pose===BUP||pose===BST, tows=pose===TWA||pose===TWB; let B=BODY[pose===BUP?UPA:pose===BSIT?SIT:pose]; if(pose===SUNK) B=h2<.5?B:h2<.8?SLUMP:FOLD; if(pose===UPB&&h4<.3) B=BODY[UPA]; if(pose===STAND&&h2<.12) B=BODY[SIT];
    const y0=SH-B.r.length-(pose===SIT||pose===SUNK?0:0), hd=HEADS[P.head], loud=pose===UPA||pose===UPB||pose===BUP||tows, hb=P.head==='bald'?P.F:P.head==='hood'?P.Q:P.head==='cap'||P.head==='knit'?P.C:P.H, Q=back?Object.assign({},P,{F:hb,e:hb,b:P.c,m:P.f}):loud?Object.assign({},P,{m:'#5a1d1a'}):P;
    stamp(B.r,cx,y0,Q); stamp(hd,cx+B.h[0],y0+B.h[1]-(P.head==='knit'?1:0),Q); if(B.o) stamp(B.o,cx,y0,Q);
    if(P.band&&pose!==SUNK&&pose!==HEAD&&pose!==CLAP){ const by=y0+B.h[1]+7; for(let x=loud?3:2;x<(loud?9:10);x++) put(cx+x,by,P.band); }
    if(P.paint&&!back){ const fy=y0+B.h[1]+2; [[3,0],[3,1],[4,0],[3,2],[4,2]].forEach(([x,y])=>put(cx+B.h[0]+x-2,fy+y,P.paint)); }
    if(P.scarf){ const sy=y0+B.h[1]+5; for(let x=3;x<9;x++) put(cx+x,sy,P.scarf); if(pose!==SUNK&&pose!==HEAD) for(let y=1;y<4;y++) put(cx+7,sy+y,P.scarf); }
    if(P.poncho&&!loud&&pose!==ONE&&pose!==FOUR){ const by=y0+B.r.length-2; for(let x=1;x<11;x++) put(cx+x,by,x>8?P.D:P.S); }
    if(loud){ const tw=tows?.93:day.event?.62:.26, hx=B===BODY[UPA]?(h1<.5?1:9):5;
      if(h3<tw&&!day.rain){ const wh=pale(side.c)||!day.event&&h2<.5?'#F4F3EE':day.event&&day.white?'#F7F8FA':side.c, q=cloth(wh), up=pose!==UPB&&pose!==TWB; for(let y=0;y<5;y++) for(let x=0;x<4;x++) put(cx+hx+(up?(h1<.5?-1:0):-1)+x+(up?y>>1:-(y>>1)),y0-4+y,x===3||y===4?q[2]:q[0]); }
      else if(h3>.955&&pose!==UPB&&!tows){ const q=cloth(side.t&&pale(side.c)?side.t:side.c), F={G:q[0],g:q[2]}; stamp(FOAM,cx+(h1<.5?-2:7),y0-6,F); } } }
  if(DARK[pose]) shadeAll(buf,DARK[pose]); }

/* ── signs and flags: a few to a stand, each its own small picture ── */
const FONT={A:'.#./#.#/###/#.#/#.#',B:'##./#.#/##./#.#/##.',C:'.##/#../#../#../.##',D:'##./#.#/#.#/#.#/##.',E:'###/#../##./#../###',F:'###/#../##./#../#..',G:'.###/#.../#.##/#..#/.###',H:'#.#/#.#/###/#.#/#.#',I:'#/#/#/#/#',K:'#.#/#.#/##./#.#/#.#',L:'#../#../#../#../###',N:'#..#/##.#/#.##/#..#/#..#',O:'.##./#..#/#..#/#..#/.##.',R:'##./#.#/##./#.#/#.#',S:'.##/#../.#./..#/##.',T:'###/.#./.#./.#./.#.',U:'#..#/#..#/#..#/#..#/.##.',W:'#...#/#...#/#.#.#/#.#.#/.#.#.','!':'#/#/#/./#','1':'.#/##/.#/.#/.#','#':'.#.#./#####/.#.#./#####/.#.#.'};
const SIGNS=[['DF','LOUD','SACK','WIN','GO!'],['GO!','TD','WIN','#1','DF']];
const cvs=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }, pen=c=>c.getContext('2d',{willReadFrequently:true});   /* kept in plain memory, off the graphics chip, like the players' pictures: a phone that resets its graphics does not lose them */
function paintProps(side,day){ const c=cvs(256,64), x=pen(c), P={cv:c,sign:[],flag:[],umb:[]}, R=(a,b,w,h,k)=>{ x.fillStyle=k; x.fillRect(a,b,w,h); };
  const ink=pale(side.c)?(side.t&&!pale(side.t)?side.t:'#23262c'):side.c; let ax=0;
  SIGNS[side.n].forEach((t,k)=>{ const fence=t==='DF', w=fence?17:[...t].reduce((q,ch)=>q+FONT[ch].indexOf('/')+1,5), bg=k%3===1&&!pale(side.c)?side.c:'#F2EFE6', fg=bg===side.c?'#F7F6F1':ink; R(ax,0,w,11,mixC(bg,'#000000',.32)); R(ax,0,w-1,10,bg);
    if(fence){ [0,1].forEach(q=>R(ax+3,2,4,6,fg)); R(ax+4,3,2,4,bg); R(ax+6,2,1,1,bg); R(ax+6,7,1,1,bg); for(let i=0;i<4;i++){ R(ax+9+i*2,2,1,7,fg); } R(ax+8,4,8,1,fg); R(ax+8,7,8,1,fg); }
    else { let lx=ax+3; for(const ch of t){ const f=FONT[ch].split('/'); f.forEach((l,j)=>[...l].forEach((q,i)=>{ if(q==='#') R(lx+i,3+j,1,1,fg); })); lx+=f[0].length+1; } }
    P.sign.push([ax,0,w,11]); ax+=w+1; });
  /* the flag, three pictures of it in the wind */
  const q=cloth(side.c), bar=side.t&&distC(side.t,side.c)>80?side.t:pale(side.c)?'#8b929c':'#F4F3EE'; for(let f=0;f<3;f++){ const fx=f*22; R(fx,13,1,26,'#c9ccd1'); for(let i=0;i<18;i++){ const w=Math.round(Math.sin(i*.55-f*2.1)*1.4*(i/12)); const sh=Math.cos(i*.55-f*2.1)<-.3; for(let y=0;y<11;y++) R(fx+1+i,14+w+y,1,1,y>3&&y<7?bar:sh?q[2]:q[0]); } P.flag.push([fx,12,21,28]); }
  /* an umbrella: their colour, or plain dark */
  [side.c,'#30353d'].forEach((k,i)=>{ const u=cloth(k), ux=70+i*20, rows=[[6,4],[4,8],[2,12],[1,14],[0,16],[0,16]]; rows.forEach(([a,w],y)=>{ R(ux+a,14+y,w,1,u[0]); R(ux+a+Math.floor(w*.68),14+y,Math.ceil(w*.32),1,u[2]); if(y>1) R(ux+5,14+y,1,1,u[2]); R(ux+a+1,14+y,Math.max(1,w>>2),1,u[1]); }); [0,5,10,15].forEach(a=>R(ux+a,20,1,1,u[2])); R(ux+8,20,1,8,'#b9bdc4'); P.umb.push([ux,14,16,14]); });
  return P; }

/* ── THE PICTURES: each side's people, one small picture to a row, pose and group, painted a few a frame and kept until the colours, the weather or the day change ── */
let A=[null,null], NEXT=[null,null], SEATCV=null, SEATK='';
const want=[null,null];
function sideKey(n,c,t,day){ return n+c+t+(day.rain?'r':'')+(day.snow?'s':'')+(day.event?'e':'')+(day.white?'w':'')+(day.far?'f':''); }
function ask(n,c,t,day){ const key=sideKey(n,c,t,day); if(NEXT[n]&&NEXT[n].key===key) return; if(A[n]&&A[n].key===key&&A[n].done){ NEXT[n]=null; return; } PK.clear();
  NEXT[n]={key,side:{n,c,t},day,st:[],at:0,props:null,done:false}; }
const strip=(v,p,g)=>(p*V+v)*G+g;
/* a slice of the painting: ms = how long it may take this frame. The poses that show first (sitting, standing) come first, for both sides turn about: neither fills its seats before the other */
const ORDER=[]; [SIT,STAND,UPA,UPB,SUNK,BSIT,BUP].forEach(p=>{ for(let v=0;v<V;v++) for(let g=0;g<G;g++) ORDER.push([v,p,g]); });
function work(ms){ const t0=performance.now(); while(NEXT[0]||NEXT[1]){ const n=!NEXT[0]||NEXT[1]&&NEXT[1].at<NEXT[0].at?1:0, N=NEXT[n];
    if(N.at<ORDER.length){ const [v,p,g]=ORDER[N.at++], c=cvs(SW,SH), x=pen(c), im=x.createImageData(SW,SH); paintRow(new Uint32Array(im.data.buffer),0,N.side,N.day,v,p,g); x.putImageData(im,0,0); N.st[strip(v,p,g)]=c; if(!A[n]&&N.at>=V*G){ A[n]=N; PK.clear(); } if(performance.now()-t0>ms) return; continue; }
    N.props=paintProps(N.side,N.day); N.done=true; A[n]=N; NEXT[n]=null; PK.clear(); if(performance.now()-t0>ms) return; }
  more(t0,ms); }
/* the home side's own extra poses (v6-rites.js says which): painted once the usual ones are done, the ones no longer asked for let go */
let EX=[]; const V_G=V*G; function extra(L){ if(L.length===EX.length&&L.every(p=>EX.includes(p))) return; EX=L.slice(); const N=A[0]; if(N) for(let p=NP;p<XP;p++) if(!EX.includes(p)) for(let i=0;i<V_G;i++) N.st[p*V_G+i]=undefined; }
function more(t0,ms){ const N=A[0]; if(!N||!N.done||NEXT[0]) return; for(const p of EX) for(let i=0;i<V_G;i++){ if(N.st[p*V_G+i]) continue; const c=cvs(SW,SH), x=pen(c), im=x.createImageData(SW,SH); paintRow(new Uint32Array(im.data.buffer),0,N.side,N.day,(i/G)|0,p,i%G); x.putImageData(im,0,0); N.st[p*V_G+i]=c; if(performance.now()-t0>ms) return; } }
const has=p=>{ const N=A[0]; if(!N) return false; for(let i=0;i<V_G;i++) if(!N.st[p*V_G+i]) return false; return true; };
/* the empty stand: concrete steps, a folded seat at every place, the stairs between the blocks */
function seats(hc){ const key=hc; if(SEATCV&&SEATK===key) return SEATCV; SEATK=key; const c=SEATCV=cvs(SW,RP*8), x=pen(c), R=(a,b,w,h,k)=>{ x.fillStyle=k; x.fillRect(a,b,w,h); };
  const st=mixC('#3b4048',hc,.3), sl=mixC(st,'#ffffff',.16), sd=mixC(st,'#000000',.38);
  for(let r=0;r<8;r++){ const y=r*RP; R(0,y,SW,RP,r%2?'#212428':'#24272c'); R(0,y+RP-1,SW,1,'#17191c');
    for(let i=0;i<NSEC;i++){ const sx=i*SEC; for(let k=0;k<SEATS;k++){ const a=sx+LEFT(7-r)+k*SP; R(a+1,y+2,8,6,st); R(a+1,y+2,8,1,sl); R(a+8,y+3,1,5,sd); R(a+1,y+7,8,2,sd); }
      [[sx,4],[sx+SEC-3,3]].forEach(([q,w])=>{ R(q,y,w,RP,'#383d45'); R(q,y,w,1,'#565c66'); R(q,y+5,w,1,'#4c525b'); R(q,y+4,w,1,'#262a2f'); R(q,y+10,w,1,'#262a2f'); }); } }
  R(0,0,SW,RP*8,'rgba(9,11,15,.15)'); return c; }

/* ── THE TWO MOODS ── */
const MOOD=[{m:'calm',t0:-99,was:'calm',end:0,k:0},{m:'calm',t0:-99,was:'calm',end:0,k:0}]; let seen=null, saidK=null, gone=0, homeRef=null, wasPhase='', stopAt=0;
function set(n,m,now,secs){ const M=MOOD[n]; if(secs) M.end=now+secs; if(M.m===m&&!secs) return; if(M.m!==m||secs){ M.was=M.m; M.t0=now; } M.m=m; }
/* something happened: good for side n (0 home, 1 visitors), bad for the other */
function react(n,secs,now){ set(n,'roar',now,secs); set(1-n,'sunk',now,secs*1.05); }
/* once a frame. o = {S, home: the home side has the ball, film, dd: the down as filmed, late: the last two minutes of a close half, phase, now,
   left: how far the home stand has emptied (0-1)} */
function watch(o){ const now=o.now, S=o.S; if(!S) return;
  if(o.left>gone) gone=o.left;
  const ball=o.home?0:1;
  if(o.cut) seen=S.cr; else if(S.cr&&S.cr!==seen){ seen=S.cr; react(S.cr.o?ball:1-ball,S.cr.s||4,now); } else if(!S.cr) seen=null;
  const K=S.kick; if(K&&K.said&&K!==saidK){ saidK=K; react(K.good?ball:1-ball,K.pat&&K.good?2.8:4.5,now); }
  const dn=o.dd?o.dd.d:S.down, conv=o.dd&&o.dd.conv, inPlay=S.phase==='pre'||S.phase==='motion'||S.phase==='live'||S.phase==='regroup', kick=S.phase==='kick'&&!(K&&K.said);
  const tense=(inPlay||kick)&&(dn>=3||o.late||conv||kick||S.goal<=3);
  /* once the ball is snapped on the next down, whatever they were still doing about the last one is over */
  const fresh=inPlay&&S.phase!=='regroup'&&wasPhase!==S.phase&&(S.phase==='live'||S.phase==='motion'); wasPhase=S.phase;
  for(let n=0;n<2;n++){ const M=MOOD[n]; if(M.end>now&&!(fresh&&M.end-now<9)) continue; M.end=0; set(n,tense?(n===ball?'hush':'up'):'calm',now); } }
/* a new stadium, or a new game in it */
function game(home){ if(home===homeRef) return; homeRef=home; gone=home&&home.gone||0; seen=null; for(const M of MOOD){ M.m=M.was='calm'; M.t0=-99; M.end=0; } }
const pick=(m,phase,h)=>m==='up'?(phase<.42?STAND:h<.5?UPA:UPB):m==='roar'?(phase<.5?UPA:UPB):m==='sunk'?SUNK:SIT;
/* what one group of one row is doing: [pose, how far off the ground] */
const PO=[0,0,0]; let RT=false, BR=null; /* RT: a ritual has the home stand (v6-rites.js); BR: which row behind the near end line this is, counted from the field */ function doing(n,r,g,now){ const M=MOOD[n], h=H01(r,g,n+3), d=r*.022+h*.22, t=now-M.t0-d, m=t<0?M.was:M.m, q=still(); let lift=0; PO[2]=0;
  if(RT){ const x=RITES.crowd(n,r,g,now,h,BR); if(x){ PO[0]=x[0]; PO[1]=x[1]; PO[2]=x[2]||0; return PO; } }
  if(m==='roar'){ const w=q?0:(now*2.1+h*7)%1, late=M.end-now; PO[0]=late<1.1&&h>.4?STAND:pick(m,q?h:(now*1.7+h*5)%1,h); lift=q?0:Math.abs(Math.sin((now*2.6+h*3)*Math.PI))*(late<1.1?1:3); }
  else if(m==='up'){ PO[0]=pick(m,q?h:(now*1.15+h*6)%1,h); lift=q?0:(Math.sin((now*2.3+h*2)*Math.PI)>.2?1:0); }
  else if(m==='sunk') PO[0]=SUNK;
  else if(m==='hush') PO[0]=SIT;
  else { PO[0]=H01(r,g,Math.floor(now/9+h*9))<.13?STAND:SIT; lift=q?0:(Math.sin(now*1.25+h*40)>.55?1:0); }
  PO[1]=Math.round(lift); return PO; }

/* ── THE FIELD VIEW ── o = {ctx,W,H,K,SC,DPR,FC,SIDE,EL0,EL1,toS,wall} colours come from ask(). One stand behind each end line and one down
   each side, all rows of people facing the camera. Rows count from the wall up. */
/* THE POCKETS. The whole bowl is laid out in fields of 15 seats by 8 rows; a field may hold one pocket of visitors, anywhere in it: a few friends, a busload, now and then a whole club of them. More of them
   to the right, where their bench is, and never a straight edge: each row of a pocket starts and ends a seat or two from where the last one did. PR(r) gives a row's pockets as [first seat, seat after the last].
   (It was one wedge in the far right corner with an angled edge) */
const PW=15, PH=8, PK=new Map(), sx=(k,r)=>Math.floor(k/SEATS)*SEC+LEFT(r&1)+(((k%SEATS)+SEATS)%SEATS)*SP-1;
function pocket(ci,cj,far){ const cx=(ci+.5)*PW, right=Math.max(0,Math.min(1,(cx-6)/52)); if(H01(ci,cj,101)>=(far?.74:.42)*(.62+.62*right)) return null; const z=H01(ci,cj,103), h=H01(ci,cj,107), big=far?.2:.1;
  const w=z<.4?1.3+h*1.4:z<1-big?2.8+h*2.4:5.4+h*2.6, t=z<.4?.9+h*.9:z<1-big?1.6+h*1.5:3+h*1.6; return [(ci+.15+.7*H01(ci,cj,109))*PW,(cj+.15+.7*H01(ci,cj,113))*PH,w,t]; }
function PR(r){ const far=!!(A[1]||NEXT[1]||{day:{}}).day.far, hit=PK.get(r); if(hit) return hit; const L=[], j0=Math.floor(r/PH);
  for(let cj=j0-1;cj<=j0+1;cj++) for(let ci=-6;ci<11;ci++){ const p=pocket(ci,cj,far); if(!p) continue; const dy=(r+.5-p[1])/p[3]; if(Math.abs(dy)>=1) continue; const w=p[2]*Math.sqrt(1-dy*dy), a=Math.round(p[0]-w+H01(r,ci,127)*2.6-1.3), b=Math.round(p[0]+w+H01(r,ci,131)*2.6-1.3); if(b>a) L.push([a,b]); }
  L.sort((x,y)=>x[0]-y[0]); const M=[]; for(const q of L){ const e=M[M.length-1]; if(e&&q[0]<=e[1]+1) e[1]=Math.max(e[1],q[1]); else M.push(q); } const out=M.map(q=>[sx(q[0],r),sx(q[1],r)]); PK.set(r,out); return out; }
let FX=[];   /* this frame's lights, drawn by glow() once the night is on */
const WAVE=38, WLEN=11; const waveAt=(now,r)=>{ const t=now%WAVE; return t<WLEN&&MOOD[0].m==='calm'&&now-MOOD[0].t0>2&&!still()?(t%(WLEN/2))*182-90+r*5:null; };
function rows(ctx,o,x0,yb,s,r,parts,segs,now){ /* one row of people: x0 the left end of the strip on the screen, yb the row's floor, s the size of an art pixel. parts: whose seats; segs: the row itself, for the ones who sit among the other side */
  const q=((r%32)+32)%32, v=(q&1)+2*(((q>>1)+(q>>3))&1), off=(q*3+(q>>2)*5)%NSEC*SEC;
  const all=[]; for(const [n,a,b] of parts) all.push([n,a,b,0,MIX]); for(const [a,b] of segs) all.push([0,a,b,MIX,G],[1,a,b,MIX,G]);
  for(const [n,a,b,g0,g1] of all){ const N=A[n]; if(!N||b<=a) continue; const wv=n||RT?null:waveAt(now,r);
    if(wv!=null&&wv+60>a&&wv-60<b){ const c=[Math.max(a,Math.min(b,wv-55)),Math.max(a,Math.min(b,wv-26)),Math.max(a,Math.min(b,wv+26)),Math.max(a,Math.min(b,wv+55))].map(Math.round), lie=(u,w,p,l)=>{ for(let g=g0;g<g1;g++) copy(ctx,N,strip(v,p,g),off,u,w,x0,yb-(SH+l)*s,s,n,r,g); };
      const bk=o.back===r; lie(a,c[0],bk?BSIT:SIT,0); lie(c[0],c[1],bk?BSIT:STAND,0); lie(c[1],c[2],bk?BUP:UPA,1); lie(c[2],c[3],bk?BSIT:STAND,0); lie(c[3],b,bk?BSIT:SIT,0); continue; }
    for(let g=g0;g<g1;g++){ const [p0,l,dx]=doing(n,r,g,now), p=o.back===r?(p0===UPA||p0===UPB?BUP:p0===BST?BST:BSIT):p0; copy(ctx,N,strip(v,p,g),off,a,b,x0+dx*s,yb-(SH+l)*s,s,n,r,g); } } }
/* a row that is not level (a kick from a hash looks at the stand from an angle) goes up in level steps of about a pixel: LEAN how much for each pixel along, STEP how long a step is */
let LEAN=0, STEP=1; const lean=u=>LEAN?LEAN*(Math.floor(u/STEP)+.5)*STEP:0, stepEnd=u=>LEAN?Math.max(1,Math.ceil((Math.floor(u/STEP)+1)*STEP-u)):SW;
/* the strip repeats for ever, either way: a wide or a low window sees past its ends */
const wrap=u=>((u%SW)+SW)%SW;
/* the people of one group between a and b, leaving out the blocks that have gone home */
function copy(ctx,N,k,off,a,b,x0,dy,s,n,r,g){ const cv=N.st[k]||(k>=NP*V_G&&N.st[(ALT[(k/V_G)|0]||0)*V_G+k%V_G])||N.st[k%V_G]; if(b<=a||!cv) return;   /* a pose not painted yet: they sit */
  if(n===0&&gone>0){ for(let i=Math.floor(a/SEC);i*SEC<b;i++){ const e=Math.min(b,(i+1)*SEC); if(H01(i+40,r,g+9)<gone*(.45+Math.max(0,r)*.075)) continue; for(let u=Math.max(a,i*SEC);u<e;){ const f=wrap(u+off), w=Math.min(e-u,SW-f,stepEnd(u)); ctx.drawImage(cv,f,0,w,SH,x0+u*s,dy+lean(u)*s,w*s,SH*s); u+=w; } } return; }
  let u=a; while(u<b){ const f=wrap(u+off), w=Math.min(b-u,SW-f,stepEnd(u)); ctx.drawImage(cv,f,0,w,SH,x0+u*s,dy+lean(u)*s,w*s,SH*s); u+=w; } }
/* the signs, flags and umbrellas of a row, over its people and under the row in front */
function props(ctx,o,x0,yb,s,r,parts,now){ for(const [n,a,b] of parts){ const N=A[n]; if(!N||!N.props) continue; const M=MOOD[n], P=N.props, m=M.m, day=N.day;
    for(let i=Math.floor(a/SEC);i*SEC<b;i++){ const h=H01(i+r*3.7,r,n+61); if(h>.5) continue; const seat=Math.floor(H01(r,i,n+67)*SEATS), x=i*SEC+LEFT(r&1)+seat*SP+5; if(x<a+6||x>b-6||(n===0&&gone>0&&H01(i+40,r,3)<gone*(.6+Math.max(0,r)*.075))) continue;
      let q=null, up=0; const l=m==='roar'?Math.round(Math.abs(Math.sin((now*2.4+h*20)*Math.PI))*(still()?0:3)):m==='up'&&!still()?(Math.sin((now*2+h*20)*Math.PI)>0?1:0):0;
      if(day.rain&&h<.17){ q=P.umb[h<.1?0:1]; up=11; }
      else if(h<.17){ if(m==='sunk'||(m==='hush'||m==='calm')&&h>.07) continue; q=P.sign[(((i*2+r*3+(r>>2))%P.sign.length)+P.sign.length)%P.sign.length]; up=m==='calm'||m==='hush'?13:18; }
      else if(h<(n?.36:.27)){ if(m!=='roar'&&m!=='up') continue; q=P.flag[still()?0:Math.floor(now*7+h*30)%3]; up=11; }
      if(!q) continue; ctx.drawImage(P.cv,q[0],q[1],q[2],q[3],x0+(x-(q===P.flag[0]||q===P.flag[1]||q===P.flag[2]?2:q[2]/2))*s,yb-(up+q[3]+l)*s+LEAN*x*s,q[2]*s,q[3]*s); } } }
/* lights: steady phones in the dark when it is quiet, and cameras going off at a big moment */
function lights(o,x0,yb,s,r,parts,now){ for(const [n,a,b] of parts){ const M=MOOD[n], quiet=o.night&&(M.m==='calm'||M.m==='hush'||M.m==='sunk'||!n&&RT&&RITES.phones()), snap=M.m==='roar'&&now-M.t0<3.4&&!still(); if(!quiet&&!snap) continue;
    for(let i=Math.floor(a/SEC);i*SEC<b;i++){ if(n===0&&gone>0&&H01(i+40,r,2)<gone*(.6+Math.max(0,r)*.075)) continue;
      if(quiet){ const h=H01(i,r,n+81); if(h<.5){ const x=i*SEC+LEFT(r&1)+Math.floor(h*16)*SP+3; if(x>a&&x<b) FX.push([0,x0+x*s,yb-6*s,s]); } }
      else { const f=now*6+H01(i,r,n+83)*50, k=Math.floor(f); if(H01(k,i+r*9,n+87)<.055){ const x=i*SEC+AIS+H01(k,r,i)*(SEC-AIS); if(x>a&&x<b) FX.push([1,x0+x*s,yb-14*s,s,f-k]); } } } } }
/* a row, and which part of it is whose. Rows count up from the far wall; below it (r<0) they run down both sides of the field and join up again behind the near end line. The three front rows left of the posts are the house's own: that is where a man goes up after a touchdown at home (WALLX in v6-party.js) */
const segsOf=(r,a,b,L)=>(r>=0||r<=L.near?[[a,b]]:[[a,Math.min(b,L.xl)],[Math.max(a,L.xr),b]]).filter(q=>q[1]>q[0]);
function split(r,segs){ const P=[], R=PR(r), own=r>=0&&r<3?SW/2-24:-1e9; for(const [a,b] of segs){ let u=a; for(const q of R){ const x=Math.max(q[0],u,own), y=Math.min(q[1],b); if(y<=x) continue; if(x>u) P.push([0,u,x]); P.push([1,x,y]); u=y; } if(b>u) P.push([0,u,b]); } return P; }
/* THE STAND IS KEPT AS ONE PICTURE, a little wider than the screen, and laid down again where the camera has gone. It is painted afresh after six times as long as it took: every frame on a quick phone, six to ten times
   a second on a slow one, where the people cost more than the whole play (12-24) */
/* (12-24) WHILE THE VIEW PULLS BACK OR COMES IN the same picture is laid down smaller or larger about the end line, where everything in the stand keeps its place, instead of being painted again for every step of the
   zoom: on a slow phone that was the whole stand, every frame, for as long as the view moved. Pulling back it is painted with more round the edge, so it still covers the screen until its next turn, and while the view moves its people may wait a little longer for theirs */
const KM=16; let KEEP=null, KC=null, KS=0;
function stand(o){ const {W,H,FC,toS}=o, dp=o.DPR||1, t0=performance.now(), snap=v=>Math.round(v*dp)/dp, x=snap(toS(FC,0)[0]), y=snap(toS(0,o.EL1)[1]), key=[dp,W,H,o.hc,o.edge,!!o.night,o.EL0-o.EL1].join(), KW=KM+Math.round(W*.11), out=o.SC<KS*.9999, zoom=out||o.SC>KS*1.0001; KS=o.SC;
  /* where a kept picture goes now: its left and top edge, and how much larger */
  const lay=k=>{ const f=o.SC/k.s; return [x-(k.x+k.m)*f,y-(k.y+k.m)*f,f]; };
  let k=KEEP&&KEEP.key===key&&t0-KEEP.t<KEEP.ms*(zoom?10:6)?KEEP:null, at=k&&lay(k);
  if(!k||at[2]>1.3||at[0]>0||at[1]>0||at[0]+(W+k.m*2)*at[2]<W||at[1]+(H+k.m*2)*at[2]<H){ const m=out?KW:KM, w=Math.ceil((W+KW*2)*dp), h=Math.ceil((H+KW*2)*dp); if(!KC||KC.width!==w||KC.height!==h){ KC=document.createElement('canvas'); KC.width=w; KC.height=h; }
    const c=KC.getContext('2d'); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,w,h); c.setTransform(dp,0,0,dp,0,0); const on=draw(Object.assign({},o,{ctx:c,W:W+m*2,H:H+m*2,toS:(a,b)=>{ const q=toS(a,b); return [q[0]+m,q[1]+m]; }})), ms=performance.now()-t0;
    k=KEEP={key,x,y,m,s:o.SC,t:t0,ms:ms<1.2?0:Math.min(ms,26),on,fx:FX.map(f=>f.slice())}; at=lay(k); }
  FX.length=0; if(!k.on) return; const [dx,dy,f]=at, z=o.ctx, w=W+k.m*2, h=H+k.m*2; z.save(); z.imageSmoothingEnabled=false; z.drawImage(KC,0,0,w*dp,h*dp,dx,dy,w*f,h*f); z.restore(); for(const q of k.fx){ const e=q.slice(); e[1]=dx+e[1]*f; e[2]=dy+e[2]*f; e[3]*=f; FX.push(e); } }
function draw(o){ RT=typeof RITES!=='undefined'&&RITES.busy(o.now); BR=null; const {ctx,W,H,FC,toS}=o, now=o.now, s=o.SC, dp=o.DPR||1, snap=v=>Math.round(v*dp)/dp, rp=RP*s; FX.length=0; ctx.save(); ctx.imageSmoothingEnabled=false;
  const X0=snap(toS(FC,0)[0]-SW/2*s), base=snap(toS(0,o.EL1)[1]), foot=toS(0,o.EL0)[1], SC0=seats(o.hc), e=o.edge*o.K/s, L={xl:SW/2-e,xr:SW/2+e,near:Math.ceil((base-foot)/rp)*1-1};
  const a=Math.floor((0-X0)/s)-2, b=Math.ceil((W-X0)/s)+2, rTop=Math.min(DEEP,Math.ceil(base/rp)+1), rBot=Math.floor((base-H)/rp)-1;
  /* nothing but the field in the picture: nothing to draw */
  const on=b>a&&(rTop>=0||a<L.xl||b>L.xr||rBot<=L.near); if(on){
    for(let r=rTop;r>=rBot;r-=8){ const n=Math.min(8,r-rBot+1); for(let u=a;u<b;){ const f=wrap(u), w=Math.min(b-u,SW-f); ctx.drawImage(SC0,f,(8-n)*RP,w,n*RP,X0+u*s,base-(r+1)*rp,w*s,n*rp); u+=w; } }
    for(let r=rTop;r>=rBot;r--){ const yb=base-r*rp, Q=segsOf(r,a,b,L), P=split(r,Q); if(!P.length) continue; o.back=r<=L.near?r:null; BR=r<=L.near?L.near-r:null; rows(ctx,o,X0,yb,s,r,P,Q,now); props(ctx,o,X0,yb,s,r,P,now); lights(o,X0,yb,s,r,P,now); }
    if(rTop>0){ const g=ctx.createLinearGradient(0,base,0,base-24*rp); g.addColorStop(0,'rgba(12,14,18,0)'); g.addColorStop(1,'rgba(12,14,18,.42)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,base); } }   /* the seats darken a little going up */
  ctx.restore(); return on; }
/* ── BEHIND THE KICKER ── the far stand again, each row laid along the line it makes from there. o.at(x, r) gives where the floor of row r is at x yards: [x, y, pixels to a yard] */
function kick(o){ RT=typeof RITES!=='undefined'&&RITES.busy(o.now); BR=null; const {ctx,W,FC}=o, now=o.now, half=SW/2*36/W, SC0=seats(o.hc); FX.length=0; ctx.save(); ctx.imageSmoothingEnabled=false;
  for(let r=o.rows-1;r>=0;r--){ const p=o.at(FC-half,r), q=o.at(FC+half,r), m=o.at(FC,r); if(!p||!q||!m) continue; const a=(q[0]-p[0])/SW, b=(q[1]-p[1])/SW, d=m[2]*36/W; if(a<=0) continue;
    const u0=Math.floor((-6-p[0])/a), u1=Math.ceil((W+6-p[0])/a);
    ctx.save(); ctx.transform(a,0,0,d,p[0],p[1]); LEAN=b/d; STEP=Math.min(SW,Math.max(24,1.1/Math.max(1e-6,Math.abs(b))));
    for(let u=u0;u<u1;){ const f=wrap(u), w=Math.min(u1-u,SW-f,stepEnd(u)); ctx.drawImage(SC0,f,(r&1?6:7)*RP,w,RP,u,-RP+lean(u),w,RP); u+=w; }
    const Q=[[u0,u1]], P=split(r,Q), n0=FX.length; rows(ctx,o,0,0,1,r,P,Q,now); props(ctx,o,0,0,1,r,P,now); lights(o,0,0,1,r,P,now); LEAN=0; ctx.restore();
    for(let i=n0;i<FX.length;i++){ const f=FX[i], x=f[1], y=f[2]; f[1]=p[0]+a*x; f[2]=p[1]+b*x+d*y; f[3]=d; } }
  ctx.restore(); glow(ctx); }
/* after the night is laid over everything: phones and flashes are lights, so they go on top of it */
function glow(ctx){ for(const f of FX){ if(!f[0]){ const [,x,y,s]=f; ctx.fillStyle='rgba(214,226,255,.16)'; ctx.fillRect(x-s*2,y-s*2,s*5,s*5); ctx.fillStyle='#E9EEFA'; ctx.fillRect(x,y,s*1.4,s*1.4); }
    else { const [,x,y,s,u]=f, k=Math.sin(u*Math.PI), L=s*(3+k*6), w=Math.max(1,s*1.2); ctx.fillStyle='rgba(255,255,255,'+(.35+.6*k).toFixed(2)+')'; ctx.fillRect(x-L,y-w/2,L*2,w); ctx.fillRect(x-w/2,y-L,w,L*2); ctx.fillRect(x-w*1.5,y-w*1.5,w*3,w*3); } } FX.length=0; if(typeof SIDEL!=='undefined') SIDEL.warm(ctx); }
/* ═══ THE SIDELINE ═══ The chain crew: two men with the orange sticks, ten yards of chain between them, one stick at the line to gain; one man with the down marker at the ball; on the far side
   only a marker and the line to gain. Their own small sprites, on the players' pixel and with the players' dark edge. They stand off the field and are drawn before anybody on it. */
const TOP=['....CCCCC.....','...CCCCCCC....','..CCCCCCCCC...','..bbbbbbbbb...','...FFFFFFF....','...FeFFFeF....','...FFFFFFF....','....FFFff.....','..sSSVVVSSD...','.sSVVVVVVVSD..','.sSVVVVVVVSD..','.sSVVVVVVVSD..','.AAVVVVVVVAA..','.AAVVVVVVVAA..','.KKVVVVVVVKK..','.KK.SSSSS.KK..'],
  BACKT=['....CCCCC.....','...CCCCCCC....','...CCCCCCC....','...CCCCCCC....','...HHHHHHH....','...HHHHHHH....','....HHHHH.....','....FFFff.....','..sSSVVVSSD...','.sSVVVVVVVSD..','.sSVVVVVVVSD..','.sSVVVVVVVSD..','.AAVVVVVVVAA..','.AAVVVVVVVAA..','.KKVVVVVVVKK..','.KK.SSSSS.KK..'],
  LEGS=[['...PPPPPPp....','...PPPPPPp....','...PPP.PPp....','...PPP.PPp....','...PPP.PPp....','...PPP.PPp....','...PPP.PPp....','...PPP.PPp....','...PPP.PPp....','..OOOO.OOOO...'],
        ['...PPPPPPp....','...PPPPPPp....','...PPP.PPp....','...PPP.PPp....','...PPP.PPp....','...PPP.OOOO...','...PPP........','...PPP........','..OOOO........','..............'],
        ['...PPPPPPp....','...PPPPPPp....','...PPP.PPp....','...PPP.PPp....','...PPP.PPp....','..OOOO.PPp....','.......PPp....','.......PPp....','.......OOOO...','..............']];
let CREW=null; function crewArt(){ if(CREW) return CREW; const c=cvs(18*6,30), x=c.getContext('2d',{willReadFrequently:true}), im=x.createImageData(18*6,30), d=new Uint32Array(im.data.buffer), w=18*6;
  const C={C:'#23262c',b:'#15171b',F:'#c9936b',f:'#a0714f',e:'#2a1b16',H:'#2f2119',S:'#eceef0',s:'#ffffff',D:'#b7bcc4',V:'#ff8a24',A:'#eceef0',K:'#c9936b',P:'#2b2e35',p:'#1c1e23',O:'#0f1013'};
  [TOP,BACKT].forEach((T,t)=>LEGS.forEach((L,l)=>{ const ox=(t*3+l)*18+2, rows=T.concat(L), oy=l?2:1; rows.forEach((r,y)=>[...r].forEach((k,i)=>{ if(k!=='.'&&y+oy<30) d[(y+oy)*w+ox+i]=rgb(C[k]); })); }));
  const on=Uint8Array.from(d,v=>v?1:0), edge=rgb('#140e12'); for(let i=0;i<d.length;i++) if(!on[i]){ const q=i%w; if((q&&on[i-1])||(q<w-1&&on[i+1])||on[i-w]||on[i+w]) d[i]=edge; }
  x.putImageData(im,0,0); return CREW=c; }
const DIG={1:['.##..','###..','.##..','.##..','.##..','.##..','####.'],2:['####.','....#','....#','.###.','#....','#....','#####'],3:['####.','....#','....#','.###.','....#','....#','####.'],4:['#..#.','#..#.','#..#.','#####','...#.','...#.','...#.']};
const CR={ref:null,film:null,at:{},v:{}};
/* one of the crew: k his name, sd which side of the field, want where he should be (yards up the field), now. He walks there if it is a play's worth away, and is simply there if it is a new drive */
function post(k,want,dt){ const c=CR.at[k]; if(c==null||Math.abs(want-c)>46||still()){ CR.at[k]=want; CR.v[k]=0; return want; } const d=want-c, st=Math.min(Math.abs(d),Math.max(6,Math.abs(d)*1.1)*dt); CR.at[k]=c+Math.sign(d)*st; CR.v[k]=Math.abs(d)>.05?Math.sign(d):0; return CR.at[k]; }
let sideT=0;
/* o = {ctx,W,H,FC,SIDE,SC,toS,yd,ball: where the ball will be spotted, line: the line to gain (null goal to go), down, crew: whether they are out, now, fresh: a new film or game, bench: [[k,num],...] and man() to draw a player} */
function sideline(o){ const {ctx,W,H,FC,SIDE,toS,yd}=o, s=o.SC, now=o.now, dt=Math.min(.1,Math.max(0,now-sideT)); sideT=now; if(o.fresh) CR.at={};
  const yr=[toS(FC-SIDE,0)[0],toS(FC+SIDE,0)[0]], seenL=yr[0]>-2, seenR=yr[1]<W+2, WHO=o.who&&typeof SIDEL!=='undefined'&&SIDEL.begin(Object.assign(o.who,{ctx,W,H,FC,SIDE,SC:s,toS,yd,ball:o.ball,line:o.line,down:o.down,now,fresh:o.fresh,day:o.day}))?SIDEL:null;   /* the coaches and the rest of them (v6-sideline.js) */
  /* the men on each bench: they come up to the line for something good, and stand about otherwise */
  for(const [sd,vis,n] of [[-1,seenL,0],[1,seenR,1]]){ if(!vis){ if(WHO) WHO.side(sd,true); continue; } const m=MOOD[n].m, up=m==='roar', k=Math.min(1,Math.max(0,(now-MOOD[n].t0)/.6)), f=up?k:MOOD[n].was==='roar'?1-k:0;
    const L=[]; for(let i=0;i<13;i++){ const h=H01(i,n,7), a0=32.3+Math.floor(i/3)*8.4+(i%3)*2.3+H01(i,n,3)*1.4, st=WHO?WHO.seat(n,i):null, d0=st!=null?st:3.2+((i*2)%3)*.75+h*.4-f*(1+h*.9)+(WHO?WHO.room(n,a0):0), [a,d]=WHO&&WHO.spot?WHO.spot(n,i,a0,d0):[a0,d0], y=a-yd, [px,py]=toS(FC+sd*(SIDE+d),y); if(py<-6||py>H+60||px<-24||px>W+24) continue; L.push([py,px,i,h]); }
    if(WHO) for(const e of WHO.side(sd)) L.push(e); L.sort((p,q)=>p[0]-q[0]); for(const [py,px,i,h] of L){ if(typeof px==='function'){ px(); continue; } const hop=up&&!still()?Math.max(0,Math.sin(now*8+h*20))*4*s:0; if(WHO&&WHO.bench(n,i,px,py,up,hop)) continue; const q=WHO&&WHO.stand?WHO.stand(n,i,up):null; if(q){ o.man(n,(i*7+11)%90+3,px,py,q[2],q[0],q[1],0,i%7); continue; } o.man(n,(i*7+11)%90+3,px,py,up||h<.3?'down':sd<0?'downRight':'downLeft',up&&h>.25?'celebrate':'stance',up?Math.floor(now*5+h*8)%2:0,hop,i%7); } }
  if(!o.crew) return; ctx.save(); ctx.imageSmoothingEnabled=false; const art=crewArt(), B=(x,y,w,h,c)=>{ ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))); };
  const PPL=typeof CAST!=='undefined'?CAST:null;
  const man=(sd,key,want,what)=>{ const a=post(key,want,dt), v=CR.v[key], [x,y]=toS(FC+sd*(SIDE+(WHO?what==='stick'?2.75:1.75:what==='stick'?1.8:.95)+(WHO?WHO.shy(key,sd,a)*1.7:0)),a-yd);   /* two yards off the field, as in the NFL: the line itself is the official's (v6-sideline.js). The marker a step in front of the chain: on first down two of them share a yard line */
    if(y<-70*s||y>H+10||x<-20*s||x>W+20*s) return null;
    /* (12-23) painted like everybody else round the field (v6-cast.js): he stands facing the field with a hand on his stick, and runs up or down the line with it. The small art below is for a page without them */
    const p=PPL&&PPL.who('chain',null,'lbm'.indexOf(key[0])*2+(sd>0?1:0)+3,o.day); if(p){ p.post=what; if(!p.rdy){ p.rdy=1; PPL.need(p,'post',['left']); PPL.need(p,'runFlag',['up','down']); } PPL.put(ctx,p,v&&!still()?'runFlag':'post',now+sd*.4+key.charCodeAt(0)*.3,x,y,v&&!still()?(v>0?'up':'down'):sd>0?'left':'right',s,0,!p.last); return [x,y]; }
    const fr=v?1+Math.floor(now*7)%2:0, t=v>0?1:0, bob=v&&!still()?Math.floor(now*14)%2:0, mx=x+sd*8*s;
    B(mx-6*s,y-s,12*s,2*s,'rgba(0,0,0,.4)'); ctx.save(); ctx.translate(Math.round(mx),Math.round(y-bob*s)); if(sd<0) ctx.scale(-1,1); ctx.drawImage(art,(t*3+fr)*18,0,18,30,-9*s,-28.5*s,18*s,30*s); ctx.restore();
    /* the stick: a long orange pole with a ball on top; the marker: the same with the down on it */
    const by=y-bob*s; B(x-1.5*s,by-48*s,3*s,48*s,'#140e12'); B(x-.5*s,by-48*s,1.4*s,47*s,'#FF7A1A');
    if(what==='stick'){ B(x-4*s,by-57*s,8*s,11*s,'#140e12'); B(x-3*s,by-56*s,6*s,9*s,'#FF7A1A'); B(x-3*s,by-53.5*s,6*s,4*s,'#F4F3EE'); }
    else { B(x-6.5*s,by-62*s,13*s,16*s,'#140e12'); B(x-5.5*s,by-61*s,11*s,14*s,'#FF7A1A'); B(x-4.5*s,by-60*s,9*s,12*s,'#17191d'); const g=DIG[what]; if(g) g.forEach((r,j)=>[...r].forEach((q,i)=>{ if(q==='#'){ ctx.fillStyle='#F6F7F4'; ctx.fillRect(x+(i-2.5)*s,by-57.5*s+j*s,s+.3,s+.3); } })); }
    return [x,by]; };
  const dn=o.down>=1&&o.down<=4?o.down:1, run=(sd,id)=>{ const go=[]; if(o.line!=null){ go.push(['l'+id,o.line,'stick']); if(sd>0) go.push(['b'+id,o.line-10,'stick']); } go.push(['m'+id,o.ball,dn]); go.sort((p,q)=>q[1]-p[1]); const at={}; for(const [k,a,w] of go) at[k[0]]=man(sd,k,a,w);
    if(sd>0&&o.line!=null){ const [x,y1]=toS(FC+SIDE+(WHO?2.75:1.8),(CR.at.lR??o.line)-yd), [,y0]=toS(0,(CR.at.bR??o.line-10)-yd); ctx.fillStyle='rgba(214,219,226,.55)'; for(let y=Math.max(-4,Math.round(y1));y<Math.min(H+4,y0);y+=4*s) ctx.fillRect(Math.round(x),y,Math.max(1,s),2*s); } };
  if(seenR) run(1,'R'); else { post('lR',o.line??o.ball,9); post('bR',(o.line??o.ball)-10,9); post('mR',o.ball,9); }
  if(seenL) run(-1,'L'); else { post('lL',o.line??o.ball,9); post('mL',o.ball,9); }
  ctx.restore(); }
function flush(){ CREW=null; KEEP=KC=null; PK.clear();  A=[null,null]; NEXT=[null,null]; SEATCV=null; }
return {watch,stand,kick,glow,sideline,ask,work,flush,game,react:(n,s)=>react(n,s,performance.now()/1000),mood:()=>MOOD.map(M=>M.m),left:v=>{ if(v!=null) gone=v; return gone; },ready:()=>!!(A[0]&&A[1]&&!NEXT[0]&&!NEXT[1]),extra,has,POSE:{SIT,STAND,UPA,UPB,SUNK,CLAP,ONE,HEAD,FOUR,TWA,TWB,BST},quiet:(n,secs)=>{ set(n,'sunk',performance.now()/1000,secs); },_a:()=>A,_c:{SW,SH,V,NP,G,SEC},_who:{among,PR,split,segsOf,sx,paintRow}};
})();
