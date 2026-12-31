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
let HOLD=false; const less=()=>!!(calmMotion&&calmMotion.matches), still=()=>HOLD||less();   /* HOLD: a phone that can't keep up (v6-pace.js): they feel what they feel, but nobody bobs or waves */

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
  const bare=!day.rain&&!day.snow&&!day.cold&&h4<.55; P.A=bare?sk[1]:S[0]; P.a=bare?sk[0]:S[2];
  const hat=pale(side.c)&&side.t?side.t:side.c, hc=cloth(h3>.6&&side.t?side.t:hat); P.C=hc[0]; P.c=hc[2]; P.b=distC(hc[0],'#F1F0EA')>90?'#F1F0EA':mixC(hat,'#000000',.35);
  let head=h3<.3?'short':h3<.36?'bald':h3<.46?'beard':h3<.62?'long':h3<.7?'curly':'cap';
  if(day.snow){ head=h3<.72?'knit':h3<.84?'hood':'long'; const ct=h1<.45?side.c:h1<.72?mixC(side.c,'#000000',.45):['#2f343c','#4a515b','#59442f'][Math.floor(h4*31)%3], q=cloth(day.event?side.c:ct); P.S=P.A=q[0]; P.s=q[1]; P.D=P.a=q[2]; P.N=P.S; P.Q=q[0]; P.q=q[2]; P.scarf=h2<.6?(distC(side.c,ct)>60?side.c:side.t||'#F1F0EA'):null; P.K=h1<.6?mixC(side.c,'#000000',.3):P.K; }
  /* (12-30) a cold dry day: four in ten in a knit hat and a scarf, over what they wear on any day (in the snow it is seven in ten, in winter coats) */
  else if(day.cold){ if(h3<.4){ head='knit'; P.scarf=distC(side.c,c)>60?side.c:side.t||'#F1F0EA'; P.band=null; } }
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
const FONT={A:'.#./#.#/###/#.#/#.#',B:'##./#.#/##./#.#/##.',C:'.##/#../#../#../.##',D:'##./#.#/#.#/#.#/##.',E:'###/#../##./#../###',F:'###/#../##./#../#..',G:'.###/#.../#.##/#..#/.###',H:'#.#/#.#/###/#.#/#.#',I:'#/#/#/#/#',J:'..#/..#/..#/#.#/.#.',K:'#.#/#.#/##./#.#/#.#',L:'#../#../#../#../###',M:'#...#/##.##/#.#.#/#...#/#...#',N:'#..#/##.#/#.##/#..#/#..#',O:'.##./#..#/#..#/#..#/.##.',P:'##./#.#/##./#../#..',Q:'.##./#..#/#..#/#.#./.#.#',R:'##./#.#/##./#.#/#.#',S:'.##/#../.#./..#/##.',T:'###/.#./.#./.#./.#.',U:'#..#/#..#/#..#/#..#/.##.',V:'#...#/#...#/.#.#./.#.#./..#..',W:'#...#/#...#/#.#.#/#.#.#/.#.#.',X:'#.#/#.#/.#./#.#/#.#',Y:'#.#/#.#/.#./.#./.#.',Z:'###/..#/.#./#../###',
  '0':'###/#.#/#.#/#.#/###','1':'.#/##/.#/.#/.#','2':'##./..#/.#./#../###','3':'###/..#/.##/..#/###','4':'#.#/#.#/###/..#/..#','5':'###/#../##./..#/##.','6':'##./#../###/#.#/###','7':'###/..#/.#./.#./.#.','8':'###/#.#/###/#.#/###','9':'###/#.#/###/..#/##.','!':'#/#/#/./#','#':'.#.#./#####/.#.#./#####/.#.#.'};
const SIGNS=[['DF','LOUD','SACK','WIN','GO!'],['GO!','TD','WIN','#1','DF']];
/* (12-30) HEAD TO HEAD, YOUR OWN PEOPLE KNOW WHO IS ACROSS FROM YOU: one of their five signs carries the other manager's short name, struck through (day.vs, from crSides in v6-engine.js: {n: which stand is yours, w: the name}). It takes the place
   of the second sign (HIM), the one of the five that is held up most, also while they sit. The stroke runs behind the letters and is a light red, and the board is two pixels higher than the others: over the letters, or as dark as they are, it made a name five pixels high unreadable, by night above all; without it the sign would cheer
   for him. It has a place of its own in the picture, right of the umbrellas */
const HIM=1, spell=w=>{ const t=String(w||'').toUpperCase().replace(/[\s.'’-]/g,''); return t.length>1&&t.length<6&&[...t].every(c=>FONT[c])?t:''; }, against=(n,day)=>day.vs&&day.vs.n===n?day.vs.w:'';
const cvs=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }, pen=c=>c.getContext('2d',{willReadFrequently:true});   /* kept in plain memory, off the graphics chip, like the players' pictures: a phone that resets its graphics does not lose them */
function paintProps(side,day){ const c=cvs(256,64), x=pen(c), P={cv:c,sign:[],flag:[],umb:[]}, R=(a,b,w,h,k)=>{ x.fillStyle=k; x.fillRect(a,b,w,h); };
  const ink=pale(side.c)?(side.t&&!pale(side.t)?side.t:'#23262c'):side.c; let ax=0;
  const him=against(side.n,day), word=(t,x,y,c)=>{ for(const ch of t){ const f=FONT[ch].split('/'); f.forEach((l,j)=>[...l].forEach((q,i)=>{ if(q==='#') R(x+i,y+j,1,1,c); })); x+=f[0].length+1; } };
  SIGNS[side.n].forEach((t,k)=>{ if(him&&k===HIM){ const w=[...him].reduce((q,ch)=>q+FONT[ch].indexOf('/')+1,5), x0=112, y0=14; R(x0,y0,w,13,'#a4a29c'); R(x0,y0,w-1,12,'#F2EFE6'); for(let y=0;y<12;y++) R(x0+Math.round((11-y)/11*(w-4)),y0+y,2,1,'#FF5A5F'); word(him,x0+3,y0+4,'#1B1D22'); P.sign.push([x0,y0,w,13]); return; }
    const fence=t==='DF', w=fence?17:[...t].reduce((q,ch)=>q+FONT[ch].indexOf('/')+1,5), bg=k%3===1&&!pale(side.c)?side.c:'#F2EFE6', fg=bg===side.c?'#F7F6F1':ink; R(ax,0,w,11,mixC(bg,'#000000',.32)); R(ax,0,w-1,10,bg);
    if(fence){ [0,1].forEach(q=>R(ax+3,2,4,6,fg)); R(ax+4,3,2,4,bg); R(ax+6,2,1,1,bg); R(ax+6,7,1,1,bg); for(let i=0;i<4;i++){ R(ax+9+i*2,2,1,7,fg); } R(ax+8,4,8,1,fg); R(ax+8,7,8,1,fg); }
    else word(t,ax+3,3,fg);
    P.sign.push([ax,0,w,11]); ax+=w+1; });
  /* the flag, three pictures of it in the wind, and the same three blown the other way: a wind from the right takes those (12-30) */
  const q=cloth(side.c), bar=side.t&&distC(side.t,side.c)>80?side.t:pale(side.c)?'#8b929c':'#F4F3EE'; for(let k=0;k<6;k++){ const f=k%3, L=k>2, fx=(L?190:0)+f*22, at=i=>L?fx+20-i:fx+i; R(at(0),13,1,26,'#c9ccd1'); for(let i=0;i<18;i++){ const w=Math.round(Math.sin(i*.55-f*2.1)*1.4*(i/12)); const sh=Math.cos(i*.55-f*2.1)<-.3; for(let y=0;y<11;y++) R(at(1+i),14+w+y,1,1,y>3&&y<7?bar:sh?q[2]:q[0]); } P.flag.push([fx,12,21,28]); }
  /* an umbrella: their colour, or plain dark */
  [side.c,'#30353d'].forEach((k,i)=>{ const u=cloth(k), ux=70+i*20, rows=[[6,4],[4,8],[2,12],[1,14],[0,16],[0,16]]; rows.forEach(([a,w],y)=>{ R(ux+a,14+y,w,1,u[0]); R(ux+a+Math.floor(w*.68),14+y,Math.ceil(w*.32),1,u[2]); if(y>1) R(ux+5,14+y,1,1,u[2]); R(ux+a+1,14+y,Math.max(1,w>>2),1,u[1]); }); [0,5,10,15].forEach(a=>R(ux+a,20,1,1,u[2])); R(ux+8,20,1,8,'#b9bdc4'); P.umb.push([ux,14,16,14]); });
  c._r=runs(new Uint32Array(x.getImageData(0,0,256,64).data.buffer),256,64); c._g=WIPE; return P; }

/* ── THE PICTURES: each side's people, one small picture to a row, pose and group, painted a few a frame and kept until the colours, the weather or the day change ── */
let A=[null,null], NEXT=[null,null], SEATCV=null, SEATK='';
const want=[null,null];
function sideKey(n,c,t,day){ return n+c+t+(day.rain?'r':'')+(day.snow?'s':'')+(day.cold?'c':'')+(day.event?'e':'')+(day.white?'w':'')+(day.far?'f':'')+(against(n,day)?'!'+against(n,day):''); }
function ask(n,c,t,day){ const key=sideKey(n,c,t,day); if(NEXT[n]&&NEXT[n].key===key) return; if(A[n]&&A[n].key===key){ NEXT[n]=A[n].done?null:A[n]; return; } PK.clear();
  NEXT[n]={key,side:{n,c,t},day,st:[],at:0,props:null,done:false}; }
const strip=(v,p,g)=>(p*V+v)*G+g;
/* a slice of the painting: how much of it this frame, by the count and never by the clock (12-25: a phone that draws later says it took no time at all): one small picture, half a dozen behind a card (the engine asks for 10
   then, and for 1.2 otherwise), and none while a play is running. The poses that show first come first, for both sides turn about: neither fills its seats before the other. (12-27) Sitting; then one of each thing a crowd can feel,
   on its feet, arms up, slumped; then the rest. As soon as everybody can sit they take their seats, also those of another home team than the last game's: its people never stay for the next one.
   (12-28) Their signs, flags and umbrellas are a piece of their own, right behind the ones who sit: they came after the last of the 112, and with one piece at a time that was three plays into the game */
const ORDER=[]; [SIT,STAND,UPA,SUNK,UPB,BSIT,BUP].forEach(p=>{ for(let v=0;v<V;v++) for(let g=0;g<G;g++) ORDER.push([v,p,g]); });
/* the picture itself, for the kick's view, and the same people as a list for the stand's (runs) */
function paintStrip(N,v,p,g){ const c=cvs(SW,SH), x=pen(c), im=x.createImageData(SW,SH), d=new Uint32Array(im.data.buffer); paintRow(d,0,N.side,N.day,v,p,g); x.putImageData(im,0,0); c._r=runs(d,SW,SH); c._g=WIPE; return c; }
let LIVE=false; function work(much){ if(LIVE&&A[0]&&A[1]) return 0; const all=Math.max(1,Math.round(much*.6)); let left=all; while(NEXT[0]||NEXT[1]){ if(left--<=0) return all; const n=!NEXT[0]||NEXT[1]&&NEXT[1].at<NEXT[0].at?1:0, N=NEXT[n];
    if(N.at>=V*G&&!N.props) N.props=paintProps(N.side,N.day); else { const [v,p,g]=ORDER[N.at++]; N.st[strip(v,p,g)]=paintStrip(N,v,p,g); if((!A[n]||A[n].key!==N.key)&&N.at>=V*G){ A[n]=N; PK.clear(); } }
    if(N.at<ORDER.length||!N.props) continue; N.done=true; A[n]=N; NEXT[n]=null; PK.clear(); }
  return all-more(left); }
/* the home side's own extra poses (v6-rites.js says which): painted once the usual ones are done, the ones no longer asked for let go */
let EX=[]; const V_G=V*G; function extra(L){ if(L.length===EX.length&&L.every(p=>EX.includes(p))) return; EX=L.slice(); const N=A[0]; if(N) for(let p=NP;p<XP;p++) if(!EX.includes(p)) for(let i=0;i<V_G;i++) N.st[p*V_G+i]=undefined; }
function more(left){ const N=A[0]; if(!N||!N.done||NEXT[0]) return left; for(const p of EX) for(let i=0;i<V_G;i++){ if(N.st[p*V_G+i]) continue; if(left<=0) return 0; left--; N.st[p*V_G+i]=paintStrip(N,(i/G)|0,p,i%G); } return left; }
const has=p=>{ const N=A[0]; if(!N) return false; for(let i=0;i<V_G;i++) if(!N.st[p*V_G+i]) return false; return true; };
/* the empty stand: concrete steps, a folded seat at every place, the stairs between the blocks */
function seats(hc,kind){ const Q=typeof STAD!=='undefined'?STAD.steps(kind):null, key=hc+(Q?kind:''); if(SEATCV&&SEATK===key) return SEATCV; SEATK=key; const c=SEATCV=cvs(SW,RP*8), x=pen(c), R=(a,b,w,h,k)=>{ x.fillStyle=k; x.fillRect(a,b,w,h); };
  /* (12-30) the steps, the stairs and the seats of each kind of stadium (v6-stad.js); the bowl's are these */
  const [g0,g1,ge,s0,s1,s2,s3]=Q?Q.c:['#212428','#24272c','#17191c','#383d45','#565c66','#4c525b','#262a2f'];
  const st=mixC(Q?Q.s:'#3b4048',hc,.3), sl=mixC(st,'#ffffff',.16), sd=mixC(st,'#000000',.38);
  for(let r=0;r<8;r++){ const y=r*RP; R(0,y,SW,RP,r%2?g0:g1); R(0,y+RP-1,SW,1,ge);
    for(let i=0;i<NSEC;i++){ const sx=i*SEC; if(Q&&Q.bench){ R(sx+4,y+3,SEC-7,4,st); R(sx+4,y+3,SEC-7,1,sl); R(sx+4,y+6,SEC-7,1,sd); } else for(let k=0;k<SEATS;k++){ const a=sx+LEFT(7-r)+k*SP; R(a+1,y+2,8,6,st); R(a+1,y+2,8,1,sl); R(a+8,y+3,1,5,sd); R(a+1,y+7,8,2,sd); }
      [[sx,4],[sx+SEC-3,3]].forEach(([q,w])=>{ R(q,y,w,RP,s0); R(q,y,w,1,s1); R(q,y+5,w,1,s2); R(q,y+4,w,1,s3); R(q,y+10,w,1,s3); }); } }
  R(0,0,SW,RP*8,'rgba(9,11,15,.15)'); c._px=new Uint32Array(x.getImageData(0,0,SW,RP*8).data.buffer); return c; }

/* ── THE TWO MOODS ── */
const MOOD=[{m:'calm',t0:-99,was:'calm',end:0,k:0},{m:'calm',t0:-99,was:'calm',end:0,k:0}]; let seen=null, saidK=null, gone=0, homeRef=null, wasPhase='', stopAt=0;
function set(n,m,now,secs){ const M=MOOD[n]; if(secs) M.end=now+secs; if(M.m===m&&!secs) return; if(M.m!==m||secs){ M.was=M.m; M.t0=now; } M.m=m; }
/* ── HOW THE GAME STANDS ── (12-30) what they rest in between two plays goes by the score as well: only the last play counted, and after five seconds they sat there at 27-0 as at 0-27. The house, in front in the fourth quarter or after three good
   plays in a row (row, until something goes against it): half of it stays on its feet, and no wave goes through people who stand (hot). Seventeen behind: all of it sits, a third with their heads down (low). Behind at all: no wave. The benches (v6-sideline.js), each by its own side of the score: within a score in the last
   five minutes (near), seventeen in front in the fourth quarter (easy) or as far behind (lost). Nobody changes with the others: everybody has his own moment in the six seconds after it (rest). lead and end come from the match (crowdView in v6-match.js) */
const LAB_=(k,d)=>typeof window!=='undefined'&&window.LAB&&LAB[k]!=null?LAB[k]:d, SPREAD=6, HOW={lead:0,end:1e4,row:0,ask:-9,is:['','',''],was:['','',''],t0:[-99,-99,-99]};   /* the house, the home bench, the visitors' */
/* what they rest in just now (k: the house 0, the benches 1 and 2), for the one whose moment is h (0 to 1) */
const rest=(k,h,now)=>now-HOW.t0[k]<h*SPREAD?HOW.was[k]:HOW.is[k];
function stands(o){ const now=o.now, S=o.S, W=HOW; if(now-W.ask<.3&&now>=W.ask) return; const first=W.ask<0, was=W.lead; W.ask=now; const g=LAB_('crScore',1)&&typeof MATCH!=='undefined'&&MATCH&&MATCH.crowd?MATCH.crowd(((S.home&&S.home.k)||'o')==='o'):null; W.lead=g&&g.lead||0; W.end=g&&g.end!=null?g.end:1e4; if(W.lead<was) W.row=0;   /* the others have scored, seen or not (a season's drives are not all shown) */
  const L=W.lead, q4=W.end<1e4, bench=d=>Math.abs(d)<=8&&W.end<=300?'near':q4&&d>16?'easy':q4&&d<-16?'lost':'', K=[!g?'':L<-16?'low':q4&&L>0||W.row>2?'hot':'',g?bench(L):'',g?bench(-L):''];
  K.forEach((k,i)=>{ if(W.is[i]===k||!first&&(now-W.t0[i]<SPREAD||!i&&now%WAVE<WLEN&&MOOD[0].m==='calm')) return;   /* a wave that is on its way goes round first */ W.was[i]=first?k:W.is[i]; W.is[i]=k; W.t0[i]=now; }); }
/* something happened: good for side n (0 home, 1 visitors), bad for the other. play: it was one, and counts for the row */
function react(n,secs,now,play){ if(n) HOW.row=0; else if(play) HOW.row++; set(n,'roar',now,secs); set(1-n,'sunk',now,secs*1.05); }
/* once a frame. o = {S, home: the home side has the ball, film, dd: the down as filmed, late: the last two minutes of a close half, phase, now,
   left: how far the home stand has emptied (0-1)} */
function watch(o){ const now=o.now, S=o.S; if(!S) return; SB=S; LIVE=S.phase==='live'||S.phase==='ret';
  if(o.left>gone) gone=o.left;
  const ball=o.home?0:1;
  if(o.cut) seen=S.cr; else if(S.cr&&S.cr!==seen){ seen=S.cr; react(S.cr.o?ball:1-ball,S.cr.s||4,now,1); } else if(!S.cr) seen=null;
  const K=S.kick; if(K&&K.said&&K!==saidK){ saidK=K; react(K.good?ball:1-ball,K.pat&&K.good?2.8:4.5,now,!K.pat); }
  const dn=o.dd?o.dd.d:S.down, conv=o.dd&&o.dd.conv, inPlay=S.phase==='pre'||S.phase==='motion'||S.phase==='live'||S.phase==='regroup', kick=S.phase==='kick'&&!(K&&K.said);
  const tense=(inPlay||kick)&&(dn>=3||o.late||conv||kick||S.goal<=3);
  /* once the ball is snapped on the next down, whatever they were still doing about the last one is over */
  const fresh=inPlay&&S.phase!=='regroup'&&wasPhase!==S.phase&&(S.phase==='live'||S.phase==='motion'); wasPhase=S.phase;
  for(let n=0;n<2;n++){ const M=MOOD[n]; if(M.end>now&&!(fresh&&M.end-now<9)) continue; M.end=0; set(n,tense?(n===ball?'hush':'up'):'calm',now); } stands(o); }
/* a new stadium, or a new game in it */
function game(home){ if(home===homeRef) return; homeRef=home; gone=home&&home.gone||0; seen=null; for(const M of MOOD){ M.m=M.was='calm'; M.t0=-99; M.end=0; } HOW.row=0; HOW.ask=-9; }
const pick=(m,phase,h)=>m==='up'?(phase<.42?STAND:h<.5?UPA:UPB):m==='roar'?(phase<.5?UPA:UPB):m==='sunk'?SUNK:SIT;
/* what one group of one row is doing: [pose, how far off the ground] */
const PO=[0,0,0]; let RT=false, BR=null; /* RT: a ritual has the home stand (v6-rites.js); BR: which row behind the near end line this is, counted from the field */ function doing(n,r,g,now){ const M=MOOD[n], h=H01(r,g,n+3), d=r*.022+h*.22, t=now-M.t0-d, m=t<0?M.was:M.m, q=still(); let lift=0; PO[2]=0;
  if(RT){ const x=RITES.crowd(n,r,g,now,h,BR); if(x){ PO[0]=x[0]; PO[1]=x[1]; PO[2]=x[2]||0; return PO; } }
  if(m==='roar'){ const w=q?0:(now*2.1+h*7)%1, late=M.end-now; PO[0]=late<1.1&&h>.4?STAND:pick(m,q?h:(now*1.7+h*5)%1,h); lift=q?0:Math.abs(Math.sin((now*2.6+h*3)*Math.PI))*(late<1.1?1:3); }
  else if(m==='up'){ PO[0]=pick(m,q?h:(now*1.15+h*6)%1,h); lift=q?0:(Math.sin((now*2.3+h*2)*Math.PI)>.2?1:0); }
  else if(m==='sunk') PO[0]=SUNK;
  else if(m==='hush') PO[0]=SIT;
  else { const k=n?'':rest(0,H01(r,g,53),now); PO[0]=k==='low'?((g<MIX?g===Math.floor(H01(r,HOLD?7:Math.floor(now/40+H01(r,0,61)*9),59)*MIX):H01(r,g,59)<.34)?SUNK:SIT):H01(r,g,HOLD?7:Math.floor(now/(k?36:9)+h*9))<(k?.5:.13)?STAND:SIT; lift=q||PO[0]===SUNK?0:(Math.sin(now*1.25+h*40)>.55?1:0); }   /* (12-30) k: how the game stands (above). Whoever stays up stays up: he sits down after half a minute, not after nine seconds. Of the ones who hang their heads there is one group in every row, and another after a while: by chance alone whole rows of them lay across the stand as dark bands */
  PO[1]=Math.round(lift); return PO; }

/* ── THE FIELD VIEW ── o = {ctx,W,H,K,SC,DPR,FC,SIDE,EL0,EL1,toS,wall} colours come from ask(). One stand behind each end line and one down
   each side, all rows of people facing the camera. Rows count from the wall up. */
/* THE POCKETS. The whole bowl is laid out in fields of 15 seats by 8 rows; a field may hold one pocket of visitors, anywhere in it: a few friends, a busload, now and then a whole club of them. More of them
   to the right, where their bench is, and never a straight edge: each row of a pocket starts and ends a seat or two from where the last one did. PR(r) gives a row's pockets as [first seat, seat after the last].
   (It was one wedge in the far right corner with an angled edge) */
const PW=15, PH=8, PK=new Map(), sx=(k,r)=>Math.floor(k/SEATS)*SEC+LEFT(r&1)+(((k%SEATS)+SEATS)%SEATS)*SP-1;
function pocket(ci,cj,far){ const cx=(ci+.5)*PW, right=Math.max(0,Math.min(1,(cx-6)/52)); if(H01(ci,cj,101)>=(far?.74:.42)*(.62+.62*right)) return null; const z=H01(ci,cj,103), h=H01(ci,cj,107), big=far?.2:.1;
  const w=z<.4?1.3+h*1.4:z<1-big?2.8+h*2.4:5.4+h*2.6, t=z<.4?.9+h*.9:z<1-big?1.6+h*1.5:3+h*1.6; return [(ci+.15+.7*H01(ci,cj,109))*PW,(cj+.15+.7*H01(ci,cj,113))*PH,w,t]; }
function PR(r){ const far=!!(A[1]||NEXT[1]||{day:{}}).day.far, hit=PK.get(r); if(hit) return hit; const L=far&&r>=0&&r<3?[[r===1?39:40,r===2?46:47]]:[], j0=Math.floor(r/PH);   /* (12-30) on the road a few of them have the front rows by the right corner, so he has people of his own to jump up to (wallX in v6-party.js) */
  for(let cj=j0-1;cj<=j0+1;cj++) for(let ci=-6;ci<11;ci++){ const p=pocket(ci,cj,far); if(!p) continue; const dy=(r+.5-p[1])/p[3]; if(Math.abs(dy)>=1) continue; const w=p[2]*Math.sqrt(1-dy*dy), a=Math.round(p[0]-w+H01(r,ci,127)*2.6-1.3), b=Math.round(p[0]+w+H01(r,ci,131)*2.6-1.3); if(b>a) L.push([a,b]); }
  L.sort((x,y)=>x[0]-y[0]); const M=[]; for(const q of L){ const e=M[M.length-1]; if(e&&q[0]<=e[1]+1) e[1]=Math.max(e[1],q[1]); else M.push(q); } const out=M.map(q=>[sx(q[0],r),sx(q[1],r)]); PK.set(r,out); return out; }
let FX=[];   /* this frame's lights, drawn by glow() once the night is on */
const WAVE=38, WLEN=11; const waveAt=(now,r)=>{ const t=now%WAVE; return t<WLEN&&MOOD[0].m==='calm'&&now-MOOD[0].t0>2&&HOW.lead>=0&&HOW.is[0]!=='hot'&&!still()?(t%(WLEN/2))*182-90+r*5:null; };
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
/* a pose not painted yet: the nearest one to it that is, and sitting if there is none */
const KIN={...ALT,[UPB]:UPA,[UPA]:STAND,[BUP]:BSIT}, kin=(N,k)=>{ for(let p=(k/V_G)|0;p;){ p=KIN[p]||SIT; const c=N.st[p*V_G+k%V_G]; if(c) return c; } return N.st[k%V_G]; };
/* the phone's graphics started afresh (WIPE counts how often). These pictures lie in plain memory and outlive it on most phones; on an older one they come back empty, so each is written once more, from its list, before it is next copied */
let WIPE=0; function again(cv){ cv._g=WIPE; const R=cv._r; if(!R||!WIPE) return; const x=pen(cv), im=x.createImageData(cv.width,cv.height), d=new Uint32Array(im.data.buffer), w=cv.width; for(let y=0;y+1<R.Y.length;y++) for(let q=R.Y[y];q<R.Y[y+1];q++) d.set(R.D.subarray(R.O[q],R.O[q]+R.N[q]),y*w+R.X[q]); x.putImageData(im,0,0); }
/* the people of one group between a and b, leaving out the blocks that have gone home */
function copy(ctx,N,k,off,a,b,x0,dy,s,n,r,g){ const cv=N.st[k]||kin(N,k); if(b<=a||!cv) return; if(ctx!==PAPER&&cv._g!==WIPE) again(cv);
  if(n===0&&gone>0){ const lim=gone*(.45+Math.max(0,r)*.075), away=i=>H01(i+40,r,g+9)<lim; for(let i=Math.floor(a/SEC);i*SEC<b;i++){ if(away(i)) continue; const i0=i; while((i+1)*SEC<b&&!away(i+1)) i++; const e=Math.min(b,(i+1)*SEC);   /* (12-30) blocks side by side in one piece: with a few seats empty from the start (houseOut in v6-season.js) a row took twice the work of a full one */ for(let u=Math.max(a,i0*SEC);u<e;){ const f=wrap(u+off), w=Math.min(e-u,SW-f,stepEnd(u)); ctx.drawImage(cv,f,0,w,SH,x0+u*s,dy+lean(u)*s,w*s,SH*s); u+=w; } } return; }
  let u=a; while(u<b){ const f=wrap(u+off), w=Math.min(b-u,SW-f,stepEnd(u)); ctx.drawImage(cv,f,0,w,SH,x0+u*s,dy+lean(u)*s,w*s,SH*s); u+=w; } }
/* the signs, flags and umbrellas of a row, over its people and under the row in front */
function props(ctx,o,x0,yb,s,r,parts,now){ const wind=typeof CROWD!=='undefined'?CROWD.wind:null;   /* across the field, + to the right (draw in v6-engine.js); in a calm each waves his own way */ for(const [n,a,b] of parts){ const N=A[n]; if(!N||!N.props) continue; if(ctx!==PAPER&&N.props.cv._g!==WIPE) again(N.props.cv); const M=MOOD[n], P=N.props, m=M.m, day=N.day;
    for(let i=Math.floor(a/SEC);i*SEC<b;i++){ const h=H01(i+r*3.7,r,n+61); if(h>.5) continue; const seat=Math.floor(H01(r,i,n+67)*SEATS), x=i*SEC+LEFT(r&1)+seat*SP+5; if(x<a+6||x>b-6||(n===0&&gone>0&&H01(i+40,r,3)<gone*(.6+Math.max(0,r)*.075))) continue;
      let q=null, up=0; const l=m==='roar'?Math.round(Math.abs(Math.sin((now*2.4+h*20)*Math.PI))*(still()?0:3)):m==='up'&&!still()?(Math.sin((now*2+h*20)*Math.PI)>0?1:0):0;
      if(day.rain&&h<.17){ q=P.umb[h<.1?0:1]; up=11; }
      else if(h<.17){ if(m==='sunk'||(m==='hush'||m==='calm')&&h>.07) continue; q=P.sign[(((i*2+r*3+(r>>2))%P.sign.length)+P.sign.length)%P.sign.length]; up=m==='calm'||m==='hush'?13:18; }
      else if(h<(n?.36:.27)){ if(m!=='roar'&&m!=='up') continue; q=P.flag[(still()?0:Math.floor(now*7+h*30)%3)+(wind==null?0:(Math.abs(wind)<3?(h*997|0)&1:wind<0)?3:0)]; up=11; }
      if(!q) continue; const f=P.flag.indexOf(q); ctx.drawImage(P.cv,q[0],q[1],q[2],q[3],x0+(x-(f<0?q[2]/2:f>2?19:2))*s,yb-(up+q[3]+l)*s+LEAN*x*s,q[2]*s,q[3]*s); } } }
/* lights: steady phones in the dark when it is quiet, and cameras going off at a big moment */
function lights(o,x0,yb,s,r,parts,now){ for(const [n,a,b] of parts){ const M=MOOD[n], quiet=o.night&&(M.m==='calm'||M.m==='hush'||M.m==='sunk'||!n&&RT&&RITES.phones()), snap=M.m==='roar'&&now-M.t0<3.4&&!still(); if(!quiet&&!snap) continue;
    for(let i=Math.floor(a/SEC);i*SEC<b;i++){ if(n===0&&gone>0&&H01(i+40,r,2)<gone*(.6+Math.max(0,r)*.075)) continue;
      if(quiet){ const h=H01(i,r,n+81); if(h<.5){ const x=i*SEC+LEFT(r&1)+Math.floor(h*16)*SP+3; if(x>a&&x<b) FX.push([0,x0+x*s,yb-6*s,s]); } }
      else { const f=now*6+H01(i,r,n+83)*50, k=Math.floor(f); if(H01(k,i+r*9,n+87)<.055){ const x=i*SEC+AIS+H01(k,r,i)*(SEC-AIS); if(x>a&&x<b) FX.push([1,x0+x*s,yb-14*s,s,f-k]); } } } } }
/* a row, and which part of it is whose. Rows count up from the far wall; below it (r<0) they run down both sides of the field and join up again behind the near end line. The three front rows left of the posts are the house's own: that is where a man goes up after a touchdown at home (WALLX in v6-party.js) */
const segsOf=(r,a,b,L)=>(r>=0||r<=L.near?[[a,b]]:[[a,Math.min(b,L.xl)],[Math.max(a,L.xr),b]]).filter(q=>q[1]>q[0]);
function split(r,segs){ const P=[], R=PR(r), own=r>=0&&r<3?SW/2-24:-1e9; for(const [a,b] of segs){ let u=a; for(const q of R){ const x=Math.max(q[0],u,own), y=Math.min(q[1],b); if(y<=x) continue; if(x>u) P.push([0,u,x]); P.push([1,x,y]); u=y; } if(b>u) P.push([0,u,b]); } return P; }
/* ═══ THE STAND'S PICTURE ═══ (12-25, the owner, on his phone: "it lags the most when it zooms out and you see a lot of the crowd, and it also lags a lot when the play starts and the ball is in the air")
   The stand was kept as one picture of the screen, and how often it was painted again went by how long the painting had taken by the page's own clock. An iPhone only notes down what is to be drawn and draws it later,
   somewhere else, so that clock said nothing: the whole stand, a hundred to a thousand copies, was painted every frame. NOTHING IN HERE LOOKS AT HOW LONG ANYTHING TOOK.
   In the sizes of the art the stand never changes, whatever the camera does: it only gets larger or smaller. So it is put together in those sizes, in plain memory, eight rows at a time (a SLAB), and kept in a canvas
   on the graphics chip that a frame lays down in one to six pieces. There are two of those canvases: one is on the screen and nobody writes in it, the other gets the next picture, never more than one slab a frame,
   and they change places when it is whole, about seven times a second. A slab nobody has moved in is not painted again.
   (12-27) WHILE THE VIEW MOVES, OR A PLAY IS ON (v6-pace.js says so), NOBODY'S NEXT POSE IS PAINTED. A slab that comes into view is painted by itself, before it is there, into the picture on the screen, as the people in that
   picture stand; the rest of it stays as it is. What the crowd feels still shows: when their mood changes they get up, or sit down, over about a second, never more than a slab a frame, and then a crowd on its feet goes on jumping for
   nothing: the two canvases hold it a moment apart and take turns. A jump to somewhere else (a new play, a film) paints what is missing at once: the only frame with more than one slab. No stand in the picture, no work.
   Everything here goes by the time between frames, not by frames: a screen that shows 120 a second gets as much painted in a second as one that shows 60 */
const SL=8, SLH=SL*RP, TOPS=Math.floor(DEEP/SL), BEAT=.13, EVERY=.014, SLOW=.03, REACH=5, ROOM=12, VMAX=48; let PIC=null, SB=null;
/* what it has done so far, for the readout and the tests: pieces laid down, slabs painted, jumps, whole pictures */
const TALLY={laid:0,painted:0,cuts:0,swaps:0,off:0};
/* THE SAME PEOPLE AS LISTS: only the pixels that are there, run by run, so a slab is put together without looking at the empty ones */
let RID=0; function runs(d,w,h){ let n=0, m=0; for(let y=0;y<h;y++) for(let x=0,i=y*w;x<w;x++,i++) if(d[i]){ m++; if(!x||!d[i-1]) n++; }
  const R={id:++RID,Y:new Uint32Array(h+1),X:new Uint16Array(n),N:new Uint16Array(n),O:new Uint32Array(n),D:new Uint32Array(m)}; let q=0, o=0; for(let y=0;y<h;y++){ R.Y[y]=q; for(let x=0;x<w;x++){ let i=y*w+x; if(!d[i]) continue; const a=x; R.O[q]=o; while(x<w&&d[i]){ R.D[o++]=d[i++]; x++; } R.X[q]=a; R.N[q++]=x-a; } } R.Y[h]=q; return R; }
function blit(P,R,f,sy,w,h,x,y){ const B=P.buf, W=P.w, {Y,X,N,O,D}=R, e=f+w; for(let j=0;j<h;j++){ const ty=y+j; if(ty<0||ty>=SLH) continue; const row=ty*W+x-f; for(let q=Y[sy+j],z=Y[sy+j+1];q<z;q++){ let a=X[q], b=a+N[q]; if(b<=f) continue; if(a>=e) break; let k=O[q]-a; if(a<f) a=f; if(b>e) b=e; if(a+x-f<0) a=f-x; if(b+x-f>W) b=W+f-x; for(k+=a;a<b;a++) B[row+a]=D[k++]; } } }
/* rows(), props() and copy() draw on this as they would on a canvas: it only writes down what goes where */
const PAPER={L:null,h:0,drawImage(cv,f,sy,w,h,x,y){ const R=cv._r; if(!R) return; f=Math.round(f); w=Math.round(w); x=Math.round(x); y=Math.round(y); this.L.push(R,f,sy,w,h,x,y); let q=this.h; q=Math.imul(q^R.id,16777619); q=Math.imul(q^(f*1024+w),16777619); q=Math.imul(q^(x*256+y+sy*7),16777619); this.h=q^(q>>>15); }};
/* row r as it stands at the moment of this picture (P.now): once for the whole picture, so its rows are all of one moment */
function note(P,o,r){ const e=P.rows[((r%P.rows.length)+P.rows.length)%P.rows.length]; if(e.r===r&&e.id===P.id) return e; e.r=r; e.id=P.id; e.L.length=0; const L=P.L, Q=segsOf(r,P.xa,P.xb,L), oo=P.oo; oo.night=o.night; e.Q=Q; e.P=split(r,Q); oo.back=r<=L.near?r:null; BR=r<=L.near?L.near-r:null; PAPER.L=e.L; PAPER.h=2166136261; rows(PAPER,oo,0,0,1,r,e.P,Q,P.now); props(PAPER,oo,0,0,1,r,e.P,P.now); e.h=PAPER.h; return e; }
const slabSum=(P,o,i)=>{ let h=i; for(let r=Math.min(DEEP,i*SL+SL-1);r>=i*SL-REACH;r--) h=Math.imul(h^note(P,o,r).h,16777619)^(h>>>13); return h; };
function compose(P,o,i){ const {w,xa,buf}=P, top=i*SL+SL-1, S=P.seats; buf.fill(0);
  for(let j=0;j<SL;j++){ const r=top-j; if(r>DEEP) continue; for(const [p,q] of note(P,o,r).Q) for(let y=j*RP;y<j*RP+RP;y++) for(let u=p;u<q;){ const f=wrap(u), n=Math.min(q-u,SW-f); buf.set(S.subarray(y*SW+f,y*SW+f+n),y*w+u-xa); u+=n; } }
  for(let r=Math.min(DEEP,top);r>=i*SL-REACH;r--){ const L=note(P,o,r).L, y=(top+1-r)*RP; for(let k=0;k<L.length;k+=7) blit(P,L[k],L[k+1],L[k+2],L[k+3],L[k+4],L[k+5]-xa,y+L[k+6]); }
  /* the seats darken a little going up */
  if(i>=0) for(let y=0,k=0;y<SLH;y++){ const a=.42*Math.min(1,((i+1)*SLH-y-.5)/(24*RP)), m=Math.round(256*(1-a)), q=256-m, rb=18*q*65536+12*q, g=14*q*256, air=((Math.round(a*255)<<24)|(18<<16)|(14<<8)|12)>>>0; for(let x=0;x<w;x++,k++){ const c=buf[k]; buf[k]=c?-16777216|(Math.imul(c&0xff00ff,m)+rb>>>8)&0xff00ff|(Math.imul(c&0xff00,m)+g>>>8)&0xff00:air;   /* (12-30) in whole numbers: the same colours, a sixth less work for the piece */ } } }
/* slab i into canvas b, if it is not there already as it should be */
const slotOf=(P,i)=>(((-i-1)%P.n)+P.n)%P.n, fullOf=(P,i)=>i>=0||i*SL<=P.L.near, isIn=(P,b,i)=>P.at[b][slotOf(P,i)].i===i, isNew=(P,b,i)=>{ const e=P.at[b][slotOf(P,i)]; return e.i===i&&e.gen===P.gen; };
/* the people of canvas b's moment: whose turn it is to be written down (note) */
const turn=(P,b)=>{ P.id=P.m[b].id; P.now=P.m[b].now; }, isAt=(P,b,i)=>{ const e=P.at[b][slotOf(P,i)]; return e.i===i&&e.gen===P.gen&&e.id===P.m[b].id; };
/* is there anything new to paint of it; and paint it */
function same(P,o,b,i){ const e=P.at[b][slotOf(P,i)]; if(e.i!==i||e.gen!==P.gen||e.h!==slabSum(P,o,i)) return false; e.id=P.id; e.sig=P.m[b].sig; return true; }
function put(P,o,b,i){ const e=P.at[b][slotOf(P,i)], h=slabSum(P,o,i); if(same(P,o,b,i)) return false; e.id=P.id; e.sig=P.m[b].sig; compose(P,o,i); const x=P.x[b], y=slotOf(P,i)*SLH; if(fullOf(P,i)) x.putImageData(P.im,0,y); else { const l=P.L.xl-P.xa, r=P.L.xr-P.xa; x.putImageData(P.im,0,y,0,0,l,SLH); x.putImageData(P.im,0,y,r,0,P.w-r,SLH); } e.i=i; e.gen=P.gen; e.h=h; TALLY.painted++; return true; }
function newPic(key,o,k,deep){ const half=(o.edge+5)*k, xa=Math.floor(SW/2-half), xb=Math.ceil(SW/2+half), w=xb-xa, n=Math.ceil((o.H+ROOM*2)*VMAX/36/SLH)+3, e=o.edge*k, c=[cvs(w,n*SLH),cvs(w,n*SLH)], x=c.map(q=>q.getContext('2d')), im=x[0].createImageData(w,SLH);
  return {key,xa,xb,w,n,c,x,im,buf:new Uint32Array(im.data.buffer),L:{xl:Math.ceil(SW/2-e)+1,xr:Math.floor(SW/2+e)-1,near:Math.ceil(-deep/RP)-1},at:c.map(()=>Array.from({length:n},()=>({i:null,gen:0,h:0,id:0,sig:''}))),rows:Array.from({length:n*SL+REACH*2+SL*2},()=>({r:null,id:0,L:[]})),oo:{night:false,back:null},on:0,id:0,ids:0,gen:1,now:0,q:null,m:c.map(()=>({id:0,now:-9,sig:''})),tt:9,ls:9,sig:'',rd:0,was:false,s:0,v:null,d:[0,0,0,0],a0:null,a1:null,seats:null}; }
/* SEE: the last picture had a stand in it. need(): 0 everybody is painted, 1 some of their poses are not, 2 a side has nobody at all yet (a game whose matchup card was tapped away at once), or still last game's people, 3 it has nobody and that is on the screen */
let SEE=false; function stand(o){ FX.length=0; SEE=false; const {W,H,FC,toS}=o, z=o.ctx, s=o.SC, dp=o.DPR||1, now=o.now; if(!(s>0)||!(W>0)||!(H>0)) return; RT=typeof RITES!=='undefined'&&RITES.busy(now); BR=null;
  const snap=v=>Math.round(v*dp)/dp, X0=snap(toS(FC,0)[0]-SW/2*s), base=snap(toS(0,o.EL1)[1]), k=Math.round(o.K/s*1e4)/1e4, deep=Math.round((o.EL1-o.EL0)*k*10)/10, key=[W,H,k,o.edge,deep].join();
  let P=PIC; if(!P||P.key!==key) P=PIC=newPic(key,o,k,deep); const L=P.L, nt=-(L.near+1)*RP;
  /* what the screen shows of it, in its own sizes, with a little to spare for the shake of a hit: left, right, top, bottom (up is minus) */
  const a=(-ROOM-X0)/s, b=(W+ROOM-X0)/s, t=(-ROOM-base)/s, u=(H+ROOM-base)/s, V=P.v||[a,b,t,u], jump=Math.abs(t-V[2])>SLH*1.5||Math.abs(a-V[0])>SLH*1.5, GATE=typeof PACE!=='undefined'&&PACE.on, dt=GATE?Math.max(.004,Math.min(.1,PACE.ms/1000)):1/60, dv=j=>P.d[j], fast=!jump&&Math.abs(s/(P.s||s)-1)>.24*dt; if(jump) P.q=null; [a,b,t,u].forEach((v,j)=>{ P.d[j]=jump?0:P.d[j]+((v-V[j])/dt-P.d[j])*Math.min(1,dt*16); });   /* d: how fast each edge goes, evened out over a few frames (a picture lies on whole points) */
  const list=(a,b,t,u)=>{ const R=[], side=a<L.xl||b>L.xr; for(let i=Math.min(TOPS,Math.ceil(-t/SLH)-1),e=Math.floor(-u/SLH);i>=e;i--) if(side||fullOf(P,i)) R.push(i); return R; }, clip=v=>Math.min(SLH*1.6,v), see=list(a,b,t,u);
  const soon=list(a-55-clip(Math.max(0,-dv(0))*.4),b+55+clip(Math.max(0,dv(1))*.4),t-40-clip(Math.max(0,-dv(2))*.4),u+40+clip(Math.max(0,dv(3))*.4)); P.v=[a,b,t,u]; P.s=s; P.tt+=dt; P.ls+=dt;
  if(!soon.length&&!see.length){ P.q=null; return; } SEE=see.length>0;
  if(P.a0!==A[0]||P.a1!==A[1]||P.hc!==o.hc||P.kd!==o.kind){ P.a0=A[0]; P.a1=A[1]; P.hc=o.hc; P.kd=o.kind; P.seats=seats(o.hc,o.kind)._px; P.gen++; P.q=null; }   /* other colours, other weather */
  const lo=see.length?see[see.length-1]:0, hi=see.length?see[0]:0, want=soon.filter(i=>!see.length||Math.max(hi,i)-Math.min(lo,i)<P.n), off=1-P.on, S=SB, air=!!(S&&S.ball&&S.ball.air), play=!!S&&/^(live|ret|motion|regroup)$/.test(S.phase), wake=RT&&!!S&&S.phase==='ret'&&!!S.ret&&!S.ret.ready;
  /* is this a time to paint their next poses at leisure? Not while the view moves or a play is on; a ritual behind a card is there to be looked at. Nor behind the matchup card, which covers it: there each slab is painted once */
  const busy=GATE?PACE.mode===3||!PACE.mode&&!(RT&&!play):fast||air, M0=MOOD[0], M1=MOOD[1], sig=M0.m+M0.t0+M1.m+M1.t0+(RT?'r':'')+(still()?'s':'')+P.gen, up=!still()&&(M0.m==='roar'||M1.m==='roar'?.29:M0.m==='up'||M1.m==='up'?.43:0), t0=Math.max(M0.t0,M1.t0);
  if(sig!==P.sig||busy&&!P.was){ P.sig=sig; P.rd=0; } P.was=busy;
  const swap=()=>{ P.on=1-P.on; P.tt=0; P.q=null; TALLY.swaps++; }, moment=b=>{ P.m[b]={id:++P.ids,now,sig}; turn(P,b); }, mine=q=>{ if(P.ls<q||GATE&&PACE.aside) return false; P.ls=0; return true; };
  if(see.some(i=>!isIn(P,P.on,i))){ if(see.every(i=>isNew(P,off,i))) swap(); else { TALLY.cuts++; moment(P.on); P.q=null; P.tt=0; for(const i of see) if(!isIn(P,P.on,i)) put(P,o,P.on,i); } }
  else { const goes=Math.abs(dv(2))+Math.abs(dv(3))>12, far=i=>i>hi?i-hi:i<lo?lo-i:0, miss=want.filter(i=>!isIn(P,P.on,i)||busy&&goes&&P.at[P.on][slotOf(P,i)].sig!==P.m[P.on].sig&&!see.includes(i)).sort((x,y)=>far(x)-far(y));
    if(miss.length){ if(mine(EVERY)&&(!GATE||!PACE.mode||PACE.grab())){ turn(P,P.on); put(P,o,P.on,miss[0]); } }   /* something is coming into view: that slab, and only that one */
    else { const on=P.m[P.on], of=P.m[off], pair=up&&on.sig===sig&&of.sig===sig&&Math.min(on.now,of.now)>=t0+.55&&Math.abs(Math.abs(on.now-of.now)/up-1)<.45, set=on.sig===sig&&on.now>=t0+.8;
      if(!P.q){ if(!busy){ if(P.tt>=BEAT-.02&&see.length){ moment(off); P.q=see.slice(); } }
        else if(pair){ const m=see.filter(i=>!isAt(P,off,i)); if(m.length) P.q=m; else if(P.tt>=up) swap(); }
        else if(wake?P.tt>=.05&&see.length:(!set||up)&&P.rd<6&&now-t0>=.2&&P.tt>=(P.rd?up||.35:.12)&&see.length){   /* (12-27) wake: a kickoff is in the air and the stand gets up row by row (v6-rites.js), a second and a half: that is what there is to see, so the next picture is begun as soon as the last one is up, a slab every other frame */ P.rd++; moment(off); P.q=see.slice(); } }
      if(P.q){ turn(P,off); while(P.q.length){ if(same(P,o,off,P.q[0])){ P.q.shift(); continue; } if(busy||!GATE?mine(busy&&(P.rd>2||wake)?SLOW:EVERY):mine(EVERY)&&(!PACE.mode||PACE.grab())) put(P,o,off,P.q.shift()); break; }
        if(!P.q.length){ const m=see.filter(i=>!isAt(P,off,i)); if(m.length) P.q=m; else if(!pair&&P.tt>=(busy?0:BEAT-.004)) swap(); else if(pair) P.q=null; } } } }
  /* and laid down: the far end across the whole width, the two sides, the near end. Every edge on a whole pixel of the screen, so two pieces meet without a line between them */
  z.save(); z.imageSmoothingEnabled=false; const C=P.c[P.on], RH=P.n*SLH, X=v=>Math.round((X0+v*s)*dp)/dp, Y=v=>Math.round((base+v*s)*dp)/dp, lay=(y0,y1,x0,x1)=>{ if(x0<P.xa){ if(x0<P.xa-1) TALLY.off++; x0=P.xa; } if(x1>P.xb){ if(x1>P.xb+1) TALLY.off++; x1=P.xb; } const l=X(x0), r=X(x1); if(r<=l) return; for(let y=y0;y<y1;){ const m=Math.floor(y/RH)*RH, e=Math.min(y1,m+RH), p=Y(y), q=Y(e); y=e; if(q<=p) continue; z.drawImage(C,(l-X0)/s-P.xa,(p-base)/s-m,(r-l)/s,(q-p)/s,l,p,r-l,q-p); TALLY.laid++; } };
  if(t<0&&u>-SLH*(TOPS+1)) lay(Math.max(t,-SLH*(TOPS+1)),Math.min(u,0),a,b); if(t<-SLH*(TOPS+1)){ z.fillStyle='rgba(12,14,18,.42)'; z.fillRect(-ROOM,-ROOM,W+ROOM*2,Y(-SLH*(TOPS+1))+ROOM); }
  if(u>0&&t<nt){ const y0=Math.max(t,0), y1=Math.min(u,nt); if(a<L.xl) lay(y0,y1,a,L.xl); if(b>L.xr) lay(y0,y1,L.xr,b); } if(u>nt) lay(Math.max(t,nt),u,a,b); z.restore();
  /* the lights of the rows in the picture */
  if(o.night||MOOD[0].m==='roar'||MOOD[1].m==='roar') for(let r=Math.min(DEEP,Math.ceil(-t/RP)),e=Math.floor(-u/RP)-1;r>=e;r--){ const Q=segsOf(r,Math.max(a,P.xa),Math.min(b,P.xb),L); if(Q.length) lights(o,X0,base-r*RP*s,s,r,split(r,Q),now); } }
/* ── BEHIND THE KICKER ── the far stand again, each row laid along the line it makes from there. o.at(x, r) gives where the floor of row r is at x yards: [x, y, pixels to a yard] */
function kick(o){ const h0=HOLD; HOLD=false; SEE=true; RT=typeof RITES!=='undefined'&&RITES.busy(o.now); BR=null; const {ctx,W,FC}=o, now=o.now, KW=o.KW||W, half=SW/2*36/KW, SC0=seats(o.hc,o.kind); FX.length=0; ctx.save(); ctx.imageSmoothingEnabled=false;
  for(let r=o.rows-1;r>=0;r--){ const p=o.at(FC-half,r), q=o.at(FC+half,r), m=o.at(FC,r); if(!p||!q||!m) continue; const a=(q[0]-p[0])/SW, b=(q[1]-p[1])/SW, d=m[2]*36/KW; if(a<=0) continue;
    const u0=Math.floor((-6-p[0])/a), u1=Math.ceil((W+6-p[0])/a);
    ctx.save(); ctx.transform(a,0,0,d,p[0],p[1]); LEAN=b/d; STEP=Math.min(SW,Math.max(24,1.1/Math.max(1e-6,Math.abs(b))));
    for(let u=u0;u<u1;){ const f=wrap(u), w=Math.min(u1-u,SW-f,stepEnd(u)); ctx.drawImage(SC0,f,(r&1?6:7)*RP,w,RP,u,-RP+lean(u),w,RP); u+=w; }
    const Q=[[u0,u1]], P=split(r,Q), n0=FX.length; rows(ctx,o,0,0,1,r,P,Q,now); props(ctx,o,0,0,1,r,P,now); lights(o,0,0,1,r,P,now); LEAN=0; ctx.restore();
    for(let i=n0;i<FX.length;i++){ const f=FX[i], x=f[1], y=f[2]; f[1]=p[0]+a*x; f[2]=p[1]+b*x+d*y; f[3]=d; } }
  ctx.restore(); glow(ctx); HOLD=h0; }
/* after the night is laid over everything: phones and flashes are lights, so they go on top of it */
function glow(ctx){ const PH=FX.filter(f=>!f[0]); if(PH.length){ ctx.fillStyle='rgba(214,226,255,.16)'; for(const [,x,y,s] of PH) ctx.fillRect(x-s*2,y-s*2,s*5,s*5); ctx.fillStyle='#E9EEFA'; for(const [,x,y,s] of PH) ctx.fillRect(x,y,s*1.4,s*1.4); }
  for(const f of FX) if(f[0]){ { const [,x,y,s,u]=f, k=Math.sin(u*Math.PI), L=s*(3+k*6), w=Math.max(1,s*1.2); ctx.fillStyle='rgba(255,255,255,'+(.35+.6*k).toFixed(2)+')'; ctx.fillRect(x-L,y-w/2,L*2,w); ctx.fillRect(x-w/2,y-L,w,L*2); ctx.fillRect(x-w*1.5,y-w*1.5,w*3,w*3); } } FX.length=0; if(typeof SIDEL!=='undefined') SIDEL.warm(ctx); }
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
function post(k,want,dt){ const c=CR.at[k]; if(c==null||Math.abs(want-c)>46||less()){ CR.at[k]=want; CR.v[k]=0; return want; } const d=want-c, st=Math.min(Math.abs(d),Math.max(6,Math.abs(d)*1.1)*dt); CR.at[k]=c+Math.sign(d)*st; CR.v[k]=Math.abs(d)>.05?Math.sign(d):0; return CR.at[k]; }
let sideT=0;
/* o = {ctx,W,H,FC,SIDE,SC,toS,yd,ball: where the ball will be spotted, line: the line to gain (null goal to go), down, crew: whether they are out, now, fresh: a new film or game, bench: [[k,num],...] and man() to draw a player} */
function sideline(o){ const {ctx,W,H,FC,SIDE,toS,yd}=o, s=o.SC, now=o.now, dt=Math.min(.1,Math.max(0,now-sideT)); sideT=now; if(o.fresh) CR.at={};
  const yr=[toS(FC-SIDE,0)[0],toS(FC+SIDE,0)[0]], seenL=yr[0]>-2, seenR=yr[1]<W+2, WHO=o.who&&typeof SIDEL!=='undefined'&&SIDEL.begin(Object.assign(o.who,{ctx,W,H,FC,SIDE,SC:s,toS,yd,ball:o.ball,line:o.line,down:o.down,now,fresh:o.fresh,day:o.day}))?SIDEL:null;   /* the coaches and the rest of them (v6-sideline.js) */
  /* the men on each bench: they come up to the line for something good, and stand about otherwise */
  for(const [sd,vis,n] of [[-1,seenL,0],[1,seenR,1]]){ if(!vis){ if(WHO) WHO.side(sd,true); continue; } const m=MOOD[n].m, up=m==='roar', k=Math.min(1,Math.max(0,(now-MOOD[n].t0)/.6)), f=up?k:MOOD[n].was==='roar'?1-k:0;
    const L=[]; for(let i=0;i<13;i++){ const h=H01(i,n,7), a0=32.3+Math.floor(i/3)*8.4+(i%3)*2.3+H01(i,n,3)*1.4, st=WHO?WHO.seat(n,i):null, d0=st!=null?st:3.2+((i*2)%3)*.75+h*.4-f*(1+h*.9)+(WHO?WHO.room(n,a0):0), [a,d]=WHO&&WHO.spot?WHO.spot(n,i,a0,d0):[a0,d0], y=a-yd, [px,py]=toS(FC+sd*(SIDE+d),y); if(py<-6||py>H+60||px<-24||px>W+24) continue; L.push([py,px,i,h]); }
    if(WHO) for(const e of WHO.side(sd)) L.push(e); L.sort((p,q)=>p[0]-q[0]); for(const [py,px,i,h] of L){ if(typeof px==='function'){ px(); continue; } const hop=up&&!still()?Math.max(0,Math.sin(now*8+h*20))*4*s:0; if(WHO&&WHO.bench(n,i,px,py,up,hop)) continue; const q=WHO&&WHO.stand?WHO.stand(n,i,up):null; if(q){ o.man(n,(i*7+11)%90+3,px,py,q[2],q[0],q[1],0,i%7); continue; } o.man(n,(i*7+11)%90+3,px,py,up||h<.3?'down':sd<0?'downRight':'downLeft',up&&h>.25?'celebrate':'stance',up&&!still()?Math.floor(now*5+h*8)%2:0,hop,i%7); } }
  if(!o.crew) return; ctx.save(); ctx.imageSmoothingEnabled=false; const art=crewArt(), B=(x,y,w,h,c)=>{ ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))); };
  const PPL=typeof CAST!=='undefined'?CAST:null;
  let spot=typeof PACE!=='undefined'&&PACE.on?1:9;   /* (12-29) painted there and then: the man with the marker, one a frame. The two with the chain wait for their turn like everybody else round the field (get in v6-cast.js): all three at once held a slow phone up with the ball in the air */
  const man=(sd,key,want,what)=>{ const a=post(key,want,dt), v=CR.v[key], [x,y]=toS(FC+sd*(SIDE+(WHO?what==='stick'?2.75:1.75:what==='stick'?1.8:.95)+(WHO?WHO.shy(key,sd,a)*1.7:0)),a-yd);   /* two yards off the field, as in the NFL: the line itself is the official's (v6-sideline.js). The marker a step in front of the chain: on first down two of them share a yard line */
    if(y<-70*s||y>H+10||x<-20*s||x>W+20*s) return null;
    /* (12-23) painted like everybody else round the field (v6-cast.js): he stands facing the field with a hand on his stick, and runs up or down the line with it. The small art below is for a page without them */
    const p=PPL&&PPL.who('chain',null,'lbm'.indexOf(key[0])*2+(sd>0?1:0)+3,o.day); if(p){ p.post=what; if(!p.rdy){ p.rdy=1; PPL.first(()=>{ PPL.need(p,'post',['left'],1); PPL.need(p,'runFlag',['up','down'],1); }); PPL.need(p,'post',['left']); PPL.need(p,'runFlag',['up','down']); } PPL.put(ctx,p,v&&!less()?'runFlag':'post',now+sd*.4+key.charCodeAt(0)*.3,x,y,v&&!less()?(v>0?'up':'down'):sd>0?'left':'right',s,0,!p.last&&(key[0]==='m'||spot>1)&&spot-->0); return [x,y]; }
    const fr=v?1+Math.floor(now*7)%2:0, t=v>0?1:0, bob=v&&!less()?Math.floor(now*14)%2:0, mx=x+sd*8*s;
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
/* the phone's graphics came back empty (contextrestored in the engine): what lay on the chip, the stand's picture, is made again in the next frame. (12-27) The people themselves are kept: to paint all of them anew left the stand empty for the better part of a second */
function flush(){ CREW=null; PIC=null; SEATCV=null; WIPE++; }
return {watch,stand,kick,glow,sideline,ask,work,flush,game,react:(n,s)=>react(n,s,performance.now()/1000),mood:()=>MOOD.map(M=>M.m),rest:(n,h)=>rest(n+1,h,performance.now()/1000),_how:HOW,left:v=>{ if(v!=null) gone=v; return gone; },ready:()=>!!(A[0]&&A[1]&&!NEXT[0]&&!NEXT[1]),need:()=>NEXT[0]&&!A[0]||NEXT[1]&&!A[1]?SEE?3:2:NEXT.some((q,n)=>q&&A[n].key!==q.key)?2:NEXT[0]||NEXT[1]?1:0,extra,has,POSE:{SIT,STAND,UPA,UPB,SUNK,CLAP,ONE,HEAD,FOUR,TWA,TWB,BST},quiet:(n,secs)=>{ set(n,'sunk',performance.now()/1000,secs); },calm:v=>{ HOLD=!!v; },tally:TALLY,_p:()=>PIC,_a:()=>A,_c:{SW,SH,V,NP,G,SEC},_who:{among,PR,split,segsOf,sx,paintRow},spell,_sign:{FONT,SIGNS,HIM,paintProps,sideKey}};
})();
