/* ═══ THE SNAP ═══
   Every man is a point in yards with a velocity, a top speed and how hard he can change direction. Each frame he picks
   where he wants to be and accelerates toward it. Blocks are contests, coverage is chasing, a catch is whoever gets to
   the ball, and a tackle is a defender reaching the man with it. y is yards past the line of scrimmage. */
/* (12-29) SWITCHES THE BOOK ITSELF NEEDS: the plays, their formations and their flips are made as this file loads, before KNOB exists. The same window.LAB, read at that moment; 0 leaves the plays out */
const BOOKSW=(k,d)=>typeof window!=='undefined'&&window.LAB&&LAB[k]!=null?+LAB[k]:d;
const SW_CRACK=BOOKSW('crack',1), SW_INSERT=BOOKSW('insert',1), SW_FAKES2=BOOKSW('fakes2',1), SW_TEOPT=BOOKSW('teOpt',1), SW_PAIRS=BOOKSW('evenRuns',1);
/* ═══ THE PLAYBOOK ═══
   Sixteen passes and sixteen runs. Each down deals four of each at random; Run or Pass shows that four.
   A pass is a route for each eligible man, in yards from where he lines up (left receiver WA, right WB, the tight end
   on the right, the back beside the QB). A run is the back's path in yards from the ball, the side it goes (dir) and
   whether it bounces outside (wide). */
/* THE FORMATIONS each play is run from: the shotgun, spread wide to the sidelines, tight and bunched in, the pistol
   (the back straight behind a short gun), and under centre with the back deep */
const FORMS={gun:{WA:[-9.5,-.6],WB:[9.5,-.6],TE:[5.3,-.9],RB:[-1.6,-4.6],QB:[0,-4.5]},
  spread:{WA:[-12.5,-.6],WB:[12.5,-.6],TE:[5.3,-.9],RB:[-1.6,-4.6],QB:[0,-4.5]},
  tight:{WA:[-6.6,-.6],WB:[7.8,-.6],TE:[5.3,-.9],RB:[1.6,-4.6],QB:[0,-4.5]},
  pistol:{WA:[-9.5,-.6],WB:[9.5,-.6],TE:[5.3,-.9],RB:[0,-6.3],QB:[0,-3.7]},
  under:{WA:[-9.5,-.6],WB:[9.5,-.6],TE:[5.3,-.9],RB:[0,-5.8],QB:[0,-1.2]},
  /* out to the sidelines: both receivers on the numbers; trips with the tight end in the slot; empty, the back split out in
     the other slot */
  wide:{WA:[-16,-.6],WB:[16,-.6],TE:[5.3,-.9],RB:[-1.6,-4.6],QB:[0,-4.5]},
  stack:{WA:[-9,-.6],WB:[-8.2,-2.1],TE:[5.3,-.9],RB:[-1.6,-4.6],QB:[0,-4.5]},
  trips:{WA:[-15,-.6],WB:[16,-.6],TE:[9,-.6],RB:[-1.6,-4.6],QB:[0,-4.5]},
  empty:{WA:[-16,-.6],WB:[16,-.6],TE:[9,-.6],RB:[-9,-.6],QB:[0,-4.5]}};
const FNAME={stack:'Stack',gun:'Shotgun',spread:'Spread',tight:'Tight',pistol:'Pistol',under:'Under center',wide:'Wide',trips:'Trips',empty:'Empty'};
const FORM=FORMS.gun, OLX=[-3.4,-1.7,0,1.7,3.4];
const P_=(name,WA,WB,TE,RB)=>({kind:'pass',name,routes:{WA,WB,TE,RB}});
const R_=(name,path,dir,wide,delay)=>({kind:'run',name,path,dir,wide:!!wide,delay});
/* a jet sweep: the receiver on the far side comes across in motion before the snap, takes it from the QB at full speed
   as he goes past, and runs for the edge on the other side */
const J_=(name,motion,path,dir)=>({kind:'run',name,path,dir,wide:true,jet:motion});
/* ONE SPEED SCALE FOR EVERYONE. A speed stat is a top speed: 40 runs 4.6 yards a second, 99 runs 7.9, the same for every
   position. Each position still runs in its own band (a lineman is slow because linemen are slow): SPD_BASE is where a
   position's slowest and fastest sit, and spdPos says where a man is inside his own band, which is what his speed and
   his burst are built from, so the game plays as before. An overall is the weighted average of a player's four by
   position (POSW for the offense, DW for the defense), so a lineman's low speed barely touches his. */
const SPD_BASE={WR:[5.3,2.2],RB:[5.92,1.8],TE:[5.0,1.8],DB:[6.3,1.6],LB:[5.9,1.3],DL:[5.0,1.0]}, SPI={RB:0,WR:0,TE:2};
const toU=v=>Math.round(Math.max(40,Math.min(99,40+(v-4.6)*59/3.3))), fromU=s=>4.6+(s-40)*3.3/59;
const SPD_G=8.5, toG=v=>Math.round(Math.max(40,Math.min(99,99-(7.5-v)*SPD_G))), fromG=s=>7.5-(99-s)/SPD_G;
const spdPosO=(pos,s)=>{ const B=SPD_BASE[pos]; return B?Math.max(0,Math.min(1,(fromG(s)-B[0])/B[1])):0; };
const spdPos=(pos,s)=>{ const B=SPD_BASE[pos]; return B?Math.max(0,Math.min(1,(fromU(s)-B[0])/B[1])):0; };
/* (12-10, ratings rework) ONE SCALE, NO BANDS: a speed stat is his 40 (4.22 = 99, 3.6 points a tenth) and fromU makes it his
   top speed, the same for a receiver and the corner on him. A defender's is where he stands among the men at his
   position, matched to the same place in real 40s (players drafted in rounds 1-3 since 2010): SPDQ holds, at every 5%,
   the speed the old build gave a man there and the real one. How quickly he gets going (spdQ, 0-1) is the same place. */
const SPDQ={"DL":[[48,51,53,54,55,55,56,57,58,58,58,59,60,60,60,61,62,62,63,64,65],[55,61,65,68,69,70,71,73,74,75,76,77,78,79,80,82,83,84,86,88,94]],"LB":[[66,70,71,72,73,74,75,76,77,78,78,79,79,80,81,82,82,84,84,85,92],[69,77,80,81,81,82,83,84,84,84,85,85,86,86,86,87,88,89,90,92,93]],"CB":[[75,75,77,78,79,80,81,82,83,84,86,86,87,88,89,90,91,92,93,95,99],[84,86,87,88,88,89,89,89,90,90,91,91,91,92,93,93,93,94,94,95,98]],"S":[[75,76,78,79,81,82,83,84,85,86,87,87,89,90,91,92,93,94,97,98,99],[82,84,85,86,86,87,88,89,89,89,90,90,90,91,91,92,92,93,93,94,96]]};
const spdReal=(pos,v)=>{ const Q=SPDQ[pos]; if(!Q) return v; const [T,N]=Q; if(v<=T[0]) return N[0]; if(v>=T[20]) return N[20];
  const eq=[]; for(let i=0;i<21;i++) if(T[i]===v) eq.push(i); if(eq.length) return Math.round(eq.reduce((x,i)=>x+N[i],0)/eq.length);   /* a run of the same old speed: the middle of it */
  let a=0; while(a<19&&T[a+1]<v) a++; const b=a+1; return Math.round(N[a]+(N[b]-N[a])*(v-T[a])/(T[b]-T[a])); };
const spdQ=(pos,v)=>{ const Q=SPDQ[pos]; return Q?Math.max(0,Math.min(1,(v-Q[1][1])/(Q[1][19]-Q[1][1]))):.5; };
/* an offense man's: 75 is a slow one for a back or receiver, 99 the fastest there is */
const spdAth=p=>{ const v=p&&p.a&&SPI[p.pos]!=null?p.a[SPI[p.pos]]:null; return v!=null?Math.max(0,Math.min(1,(v-75)/24)):null; };
/* (12-10, decided B) THE OFFENSE CARD'S SHAPE: how far his second and third ratings trail his best, by overall 68-99,
   from the backs' and receivers' cards; a defender's are set the same way so a number means the same on both sides */
const GAPS=[[1.7,3],[1.8,3.2],[2.2,3.8],[2.4,4.3],[2.7,5],[3.2,5.5],[3.5,5.9],[3.7,6.5],[4.1,7],[4.7,7.7],[5.1,8.5],[5.4,9.4],[5.4,9.9],[6.1,11.1],[6.6,11.8],[7,12.2],[7.8,13],[8.2,13.4],[8.6,14.1],[8.5,14.5],[8.9,15],[9.2,16],[10.7,16.9],[10.8,17.3],[10.6,17.5],[10.8,17.7],[10.2,17.7],[9.5,17.5],[10.6,18.1],[11.6,18.9],[11.6,19.2],[12.6,19.7]];
const POSW={QB:[.25,.25,.25,.25],RB:[.3,.25,.2,.25],WR:[.25,.3,.3,.15],TE:[.3,.3,.1,.3]};
const DW={DL:{rush:.35,stop:.35,tkl:.3,spd:0},LB:{stop:.3,cov:.25,tkl:.35,spd:.1},DB:{cov:.3,hawk:.25,tkl:.2,spd:.25}};
const PLAYS={
  slants:P_('Slants',[[0,5],[5,11],[9,15]],[[0,5],[-5,11],[-9,15]],[[0,6],[-2,14],[-3,22]],[[-4,1],[-9,3],[-12,4]]),
  verts:P_('Four verts',[[0,30]],[[0,30]],[[0,10],[-1,30]],[[3,2],[4,5],[4,6]]),
  mesh:P_('Mesh',[[1,2],[14,4]],[[-1,3],[-14,5]],[[0,10],[-10,10]],[[-4,1],[-8,2]]),
  smash:P_('Smash',[[0,6],[0,5]],[[0,6],[0,5]],[[0,10],[6,22]],[[-4,1],[-8,2]]),
  curls:P_('Curls',[[0,12],[1,10]],[[0,12],[-1,10]],[[0,5],[-1,5]],[[-2,2],[-4,3]]),
  outs:P_('Outs',[[0,8],[-7,8]],[[0,8],[7,8]],[[0,10],[-1,30]],[[-4,1],[-8,2]]),
  posts:P_('Posts',[[0,10],[7,26]],[[0,10],[-7,26]],[[0,8],[-1,7]],[[-2,2],[-4,3]]),
  dig:P_('Dig',[[0,12],[11,12]],[[0,30]],[[3,1],[8,2]],[[-4,1],[-9,3],[-12,4]]),
  flood:P_('Flood',[[0,10],[7,26]],[[1,10],[2,30]],[[0,10],[8,10]],[[4,0],[9,2]]),
  drive:P_('Drive',[[1,2],[13,3]],[[0,30]],[[0,12],[-10,12]],[[-2,2],[-4,3]]),
  ycross:P_('Y-cross',[[0,30]],[[0,12],[-1,10]],[[0,6],[-8,14],[-18,18]],[[-4,1],[-8,2]]),
  screen:{...P_('RB screen',[[0,30]],[[0,30]],[[0,5],[-1,5]],[[-1.2,.2],[-5.4,1.2]]),scr:{who:'RB',wait:.7,rel:.85,spots:[[-9,-.4],[-6.6,.7],[-4.4,-.7]]}},
  fade:P_('Fade-hitch',[[-2,10],[-3,30]],[[0,6],[0,5]],[[3,1],[8,2]],[[-2,2],[-4,3]]),
  sluggo:P_('Sluggo',[[2,3],[3,6],[3,30]],[[0,5],[-5,11],[-9,15]],[[0,10],[-1,30]],[[-2,2],[-4,3]]),
  stick:P_('Stick',[[0,30]],[[0,5],[-1,5]],[[3,1],[8,2]],[[-3,3],[-4,4]]),
  comeback:P_('Comebacks',[[0,15],[-2,12]],[[0,15],[2,12]],[[0,10],[-1,30]],[[-4,1],[-9,3],[-12,4]]),
  inside:R_('Inside zone',[[-.4,-2.4],[.9,1.5],[1.2,5]],1),
  outside:R_('Outside zone',[[4.5,-2.6],[8,1],[9,5]],1,1),
  insideL:R_('Zone left',[[-.9,-2.4],[-1.4,1.5],[-1.8,5]],-1),
  outsideL:R_('Outside left',[[-4.8,-2.6],[-8.2,1],[-9,5]],-1,1),
  dive:R_('Dive',[[-.8,-2],[-.6,1],[-.6,5]],-1),
  powerR:R_('Power right',[[1.4,-2.9],[3.0,0],[3.4,5]],1,0,.3),
  powerL:R_('Power left',[[-2.4,-2.9],[-3.1,0],[-3.4,5]],-1,0,.3),
  counter:R_('Counter',[[-2.5,-4.3],[.8,-2.8],[3.2,.2],[3.6,5]],1,0,.6),
  qbdraw:{...R_('QB draw',[[-.4,-3],[0,1],[0,5]],1,0,.95),qb:true},
  draw:R_('Draw',[[-1.6,-5.2],[-.4,-3],[0,1],[0,5]],1,0,.95),
  tossR:R_('Toss right',[[5,-4],[9,-1],[10.5,4]],1,1),
  tossL:R_('Toss left',[[-6,-4],[-10,-1],[-11,4]],-1,1),
  stretchR:R_('Stretch right',[[3,-3],[6.5,-1],[7,4]],1,1),
  stretchL:R_('Stretch left',[[-5,-3],[-8,-1],[-8.5,4]],-1,1),
  trap:R_('Trap',[[-.2,-2.6],[.3,.5],[-.5,5]],1),
  cutback:R_('Cutback',[[3,-2.8],[2,0],[-1.5,4]],-1),
  sweepL:R_('Sweep left',[[-4,-4.2],[-9,-2],[-10,3]],-1,1),
  iso:R_('Iso',[[-.2,-2.6],[-.4,.5],[-.4,5]],-1),
  leadR:R_('Lead right',[[1,-2.6],[2,.5],[2.5,5]],1),
  counterL:R_('Counter left',[[.4,-4.5],[-1,-2.8],[-3.2,.2],[-3.6,5]],-1,0,.6),
  sweepR:R_('Sweep right',[[4,-4.2],[9,-2],[10,3]],1,1),
  bounce:R_('Bounce left',[[-2.4,-2.7],[-5.8,-1.3],[-6.8,.3],[-7.3,5]],-1,1),
  bounceR:R_('Bounce right',[[1.8,-2.7],[5.8,-1.3],[7,.3],[7.5,5]],1,1),
  duo:R_('Duo',[[.2,-2.9],[1,0],[1.2,5]],1,0,.15),
  duoL:R_('Duo left',[[-1.4,-2.9],[-1.2,0],[-1.4,5]],-1,0,.15),
  splitZ:R_('Split zone',[[-1.6,-2.6],[-2.6,0],[-2.9,5]],-1),
  pinR:R_('Pin and pull',[[1.6,-4.6],[6.4,-2.6],[8.4,.3],[9,5]],1,1,.25),
  pinL:R_('Pin and pull left',[[-3.4,-4.6],[-7,-2.6],[-8.6,.3],[-9.2,5]],-1,1,.25),
  wham:R_('Wham',[[.6,-2.9],[2.4,0],[2.7,5]],1,0,.2),
  sneak:{...R_('QB sneak',[[0,-.7],[0,.8],[0,3]],1,0,.1),qb:true},
  offR:R_('Off tackle right',[[2.2,-2.8],[4,0],[4.8,5]],1),
  drawL:R_('Draw left',[[-1.6,-5.2],[-.8,-3],[-1.5,1],[-2,5]],-1,0,.95),
  endAround:J_('End around',"WB",[[-3,-5],[-9,-3.5],[-11,0],[-11.5,5]],-1),
  pitchL:R_('Pitch left',[[-6.5,-4.6],[-11,-2],[-12.5,4]],-1,1,.15),
  qbKeep:{...R_('QB keep right',[[1.5,-4],[7,-4.5],[11,-2],[12,4]],1,1,.55),qb:true,bite:.7},
  jetR:J_('Jet sweep',"WA",[[4.5,-2.3],[9,-.8],[10.5,2],[11,5]],1),
  jetL:J_('Jet left',"WB",[[-4.5,-2.3],[-9,-.8],[-10.5,2],[-11,5]],-1),
  jfake:{...J_('Jet fake zone',"WA",[[-1.4,-2.6],[-2.4,0],[-2.8,5]],-1),jdir:1,fake:true,wide:false,delay:.45},
};
/* where the man in motion is when the ball is snapped, and the line he runs to get there */
const JET_SNAP=-3.4, JET_Y=-2.5;
/* MORE PASSES. block: who stays in to block instead of running a route ('wall': the nearest man to the screen); motion: who
   goes in motion before the snap and where to (he's moving when it's snapped, straight into his route); bite: how long the
   linebackers and safeties step up for the run they think they see; flea: the back takes the handoff and pitches it back. */
Object.assign(PLAYS,{
  mout:{...P_('Motion out',[[0,6],[-6,6]],[[0,12],[-1,10]],[[0,10],[-1,30]],[[3,1],[7,2]]),motion:{p:'WA',to:[-5.6,-.8],T:.55}},
  mdig:{...P_('Motion dig',[[0,30]],[[0,12],[-9,12]],[[0,4],[-9,5]],[[-3,2],[-6,3]]),motion:{p:'WB',to:[6,-.8],T:.55}},
  stackA:P_('Stack slant-fade',[[0,4],[4,9]],[[-1.5,10],[-2.5,30]],[[0,6],[5,6]],[[3,2],[6,3]]),
  stackB:P_('Stack flat-wheel',[[0,5],[0,4]],[[0,8],[-5,16]],[[0,5],[-10,6]],[[3,1],[7,2]]),
  tstick:P_('Trips stick',[[0,12],[9,12]],[[0,30]],[[0,5],[-1,5]],[[4,0],[9,2]]),
  jetpa:{...P_('Jet play action',[[3,1],[6,4],[7,30]],[[0,10],[-6,24]],[[0,6],[-12,9]],[[-3,2],[-6,3]]),motion:{p:'WA',to:[6,-1.6],T:1.05},bite:.45},
  orbit:{...P_('Orbit screen',[[0,30]],[[-1,1.2],[-4,1.6],[-5,2]],[[0,6],[-1,5]],[[3,2],[6,3]]),motion:{p:'WB',to:[-4,-5.4],T:1.1},block:{WA:'wall',TE:'wall'},te:-1},
  bubble:{...P_('Bubble screen',[[0,30]],[[1.2,-1.2],[3.2,-.8],[4,.2]],null,null),block:{TE:'wall'}},
  mscreen:{...P_('Motion screen',[[0,8],[6,14]],[[0,30]],[[0,6],[-1,5]],[[-1.5,.3],[-2,.5]]),motion:{p:'RB',to:[-10.5,-2.4],T:1.1},block:{WA:'wall'}},
  tscreen:{...P_('TE screen',[[0,30]],[[0,12],[-1,10]],[[.2,-.4],[2.8,-1.6]],[[-4,1],[-8,2]]),block:{WB:'wall'},scr:{who:'TE',wait:.6,rel:.85,spots:[[10.4,-.3],[8,.8],[5.8,-.6]]}},
  mcorner:{...P_('Motion corner',[[2.5,5],[-4,13],[-8,19]],[[0,12],[-1,10]],[[0,10],[-1,30]],[[-4,1],[-8,2]]),motion:{p:'WA',to:[-8.5,-.8],T:1}},
  mslant:{...P_('Motion slant',[[0,8],[6,14]],[[-2.5,4],[-9,10]],[[3,1],[8,2]],[[-2,2],[-4,3]]),motion:{p:'WB',to:[10,-.8],T:.9}},
  pa:{...P_('Play action',[[0,10],[7,26]],[[0,12],[-14,18]],[[0,6],[-6,8]],[[1.4,3],[5,3.6]]),bite:.9},
  flea:{...P_('Flea flicker',[[0,30]],[[0,10],[-7,26]],[[0,12],[6,20]],[[1.4,2.4],[1.4,2.6]]),flea:true,bite:1.15},
  hitches:P_('Hitches',[[0,6],[0,5]],[[0,6],[0,5]],[[0,6],[-1,5]],[[-4,1],[-8,2]]),
  spacing:P_('Spacing',[[0,5],[1.5,5]],[[0,5],[-1.5,5]],[[0,5],[2.5,5]],[[3,2],[6,3]]),
  levels:P_('Levels',[[0,10],[9,10]],[[0,5],[-6,5]],[[0,12],[-1,10]],[[-2,2],[-4,3]]),
  corners:P_('Corners',[[0,10],[-6,18]],[[0,10],[6,18]],[[0,6],[-1,5]],[[2,2],[4,3]]),
  wheel:P_('RB wheel',[[0,10],[7,14]],[[0,6],[0,5]],[[0,12],[-1,10]],[[-4,1],[-8,3],[-9,10],[-9,30]]),
  dagger:P_('Dagger',[[0,15],[11,15]],[[0,30]],[[0,5],[2,5]],[[3,1],[6,2]]),
  mills:P_('Mills',[[0,12],[6,26]],[[0,12],[-11,12]],[[0,6],[-1,5]],[[-4,1],[-8,2]]),
  sail:P_('Sail',[[0,12],[10,12]],[[0,30]],[[0,10],[7,15]],[[5,0],[10,1]]),
  scissors:P_('Scissors',[[0,6],[0,5]],[[0,12],[-7,26]],[[0,10],[8,22]],[[3,1],[6,2]]),
  bench:P_('Bench',[[0,12],[-6,12]],[[0,12],[6,12]],[[0,30]],[[3,2],[5,4],[1,7]]),
  snag:P_('Snag',[[0,5],[5,11]],[[0,8],[6,16]],[[0,5],[-3,6]],[[5,0],[10,1]]),
  outup:P_('Out and up',[[0,6],[-3,6],[-3,30]],[[0,8],[0,7],[0,30]],null,null),
  yankee:{...P_('Yankee',[[0,14],[17,24]],[[0,12],[-6,28]],null,null),bite:.6},
  texas:P_('Texas',[[0,12],[1,10]],[[0,12],[-1,10]],[[0,30]],[[3,2],[5,4],[1,7]]),
  tunnel:{...P_('Tunnel screen',[[0,30]],[[-2,-1],[-5,-1.5],[-9,1]],null,null),block:{TE:'wall'}},
  everts:P_('Empty verts',[[0,30]],[[0,30]],[[0,8],[1,30]],[[0,8],[-1,30]]),
  seam:P_('Trips seam',[[0,12],[11,12]],[[0,6],[0,5]],[[0,30]],[[-4,1],[-8,2]]),
});
/* which formation each play comes out of */
Object.entries({slants:'tight',verts:'wide',mesh:'tight',smash:'trips',curls:'empty',outs:'wide',posts:'spread',dig:'gun',flood:'trips',drive:'tight',ycross:'gun',screen:'gun',fade:'wide',sluggo:'spread',stick:'empty',comeback:'wide',
  dagger:'gun',mills:'spread',sail:'trips',scissors:'gun',bench:'wide',snag:'trips',outup:'wide',yankee:'tight',texas:'gun',tunnel:'spread',
  sneak:'under',offR:'under',drawL:'gun',endAround:'wide',pitchL:'gun',qbKeep:'pistol',hitches:'spread',spacing:'trips',levels:'gun',corners:'wide',wheel:'gun',iso:'under',leadR:'under',counterL:'pistol',sweepR:'gun',bounce:'pistol',bubble:'trips',mscreen:'spread',tscreen:'gun',mcorner:'wide',mslant:'wide',pa:'pistol',flea:'gun',everts:'empty',seam:'trips',
  inside:'pistol',outside:'gun',insideL:'pistol',outsideL:'gun',dive:'under',powerR:'under',powerL:'under',counter:'pistol',draw:'gun',qbdraw:'gun',tossR:'under',tossL:'under',stretchR:'pistol',stretchL:'pistol',trap:'under',cutback:'pistol',sweepL:'gun',jetR:'gun',jetL:'gun',jfake:'gun',jetpa:'gun',orbit:'gun',mout:'gun',mdig:'gun',stackA:'stack',stackB:'stack',tstick:'trips'})
  .forEach(([k,f])=>{ if(PLAYS[k]) PLAYS[k].f=f; });
/* (12-08) THE READ OPTION AND THE RPO. read: the end on the back side is left unblocked and you read him after the snap,
   while the back rides past the QB: tap and the QB keeps it round that end, let it go and the back has it. rpo: a run with
   one receiver on a quick route; tap him during the ride and the QB pulls it and throws, let it go and the back has it.
   rbx: where the back lines up, beside the QB on the side the play comes back from. */
Object.assign(PLAYS,{
  zread:{...R_('Zone read right',[[-.2,-3.9],[1.2,-2],[1.6,.5],[2,5]],1,0,.85),read:{keep:[[-2.2,-4.1],[-4.7,-2.5],[-6.1,0],[-6.7,5]]},f:'gun'},
  zreadL:{...R_('Zone read left',[[.2,-3.9],[-1.2,-2],[-1.6,.5],[-2,5]],-1,0,.85),rbx:1.6,read:{keep:[[2.2,-4.1],[4.7,-2.5],[6.1,0],[6.7,5]]},f:'gun'},
  rpoSlant:{...R_('RPO slant',[[.2,-3.9],[-1.2,-2],[-1.6,.5],[-2,5]],-1,0,.85),rbx:1.6,rpo:{who:'WA',route:[[1,3.4],[6.8,7.6]],at:1,read:'lb',tip:'Backer bites? Throw it: tap to lob, hold to zip. Or let the back have it'},bite:1,f:'gun'},
  rpoBubble:{...R_('RPO bubble',[[.2,-3.9],[-1.2,-2],[-1.6,.5],[-2,5]],-1,0,.85),rbx:1.6,rpo:{who:'WB',route:[[1,-1.1],[2.7,-1.1],[4.4,-.2],[5.4,5]],at:.3,read:'cb',tip:'Corner off him? Throw it: tap to lob, hold to zip. Or let the back have it'},bite:.6,f:'gun'}});
/* (12-09) the RPO slant runs at the backer it reads, on the slant side (user: the right read paid no more than always handing
   off, because he stood behind a run going the other way): fill the run and the slant is open behind him, drop into the
   slant and the run has one man fewer to beat */
/* (12-21, user: "we need more plays that feature them [tight ends], first and foremost"; backs "involved in the passing game a
   little bit more ... more running back available routes"; "more opportunities for the QBs to use their legs") THE 12-21 PLAYS.
   chk: he blocks first (a chip on the rusher on his side, by his blocking), then runs his route; opt: the back's option route,
   in or out away from the nearest man at five yards; tlead: two tight ends, the tight end leading the back through the hole
   (the speed option is out for now, user 12-21: "remove speed option for now"). heavy: the left
   receiver on the line as a second tight end, the tight end off it as the lead blocker; heavyR: the same set mirrored, so the
   Y lead to the right also runs at the second tight end, as the left one does (12-21: to the right it ran at nobody and
   made 2.6 yards a carry to the left's 3.7); emptyW: the back split out wide */
Object.assign(FORMS,{heavy:{WA:[-12.5,-.6],WB:[-5.3,-.9],TE:[2.6,-2.4],RB:[0,-6.3],QB:[0,-3.7]},
  heavyR:{WA:[12.5,-.6],WB:[5.3,-.9],TE:[-2.6,-2.4],RB:[0,-6.3],QB:[0,-3.7]},
  emptyW:{WA:[-9,-.6],WB:[16,-.6],TE:[9,-.6],RB:[-16,-.6],QB:[0,-4.5]}});
Object.assign(FNAME,{heavy:'Heavy',heavyR:'Heavy',emptyW:'Empty'});
Object.assign(PLAYS,{
  teSeam:{...P_('TE seam',[[0,12],[1,10]],[[0,8],[6,8]],[[0,9],[-1.2,30]],[[-4,1],[-8,2]]),te:1,f:'gun'},
  ystick:{...P_('Y-stick',[[0,30]],[[0,30]],[[0,5],[-.8,4.6]],[[4,0],[9,2]]),te:1,f:'gun'},
  tdelay:{...P_('TE delay',[[0,10],[7,26]],[[0,30]],[[0,1],[4,2.5],[7,3]],[[-4,1],[-8,2]]),te:1,chk:{who:'TE',wait:1},f:'gun'},
  tcorner:{...P_('TE corner',[[0,10],[7,26]],[[0,12],[-8,12]],[[0,10],[5,18]],[[-2,2],[-4,3]]),te:1,f:'gun'},
  pateseam:{...P_('Play action seam',[[0,15],[-2,12]],[[0,15],[2,12]],[[0,10],[-1,30]],[[1.4,3],[5,3.6]]),te:1,bite:.9,f:'pistol'},
  tfade:{...P_('TE fade',[[0,4],[4,9]],[[0,4],[-4,9]],[[1.5,5],[4,30]],[[-3,2],[-6,3]]),te:1,f:'tight'},
  swing:{...P_('Swing',[[0,30]],[[0,12],[-1,10]],[[0,10],[-1,30]],[[-2.6,.6],[-6.4,1.2],[-9,2.6]]),f:'gun'},
  rbOption:{...P_('RB option',[[0,30]],[[0,30]],[[0,12],[-1,10]],[[1.4,3],[1.6,5.2]]),opt:true,f:'gun'},
  checkRel:{...P_('Check release',[[0,15],[-2,12]],[[0,15],[2,12]],[[0,12],[-10,12]],[[3,.6],[6.5,1.6]]),chk:{who:'RB',wait:1.05},f:'gun'},
  rbWide:{...P_('Back out wide',[[0,4],[-5,5]],[[0,30]],[[0,12],[-1,10]],[[0,4],[5,9]]),f:'emptyW'},
  qbPower:{...R_('QB power',[[1.2,-3.4],[3,0],[3.4,5]],1,0,.3),qb:true,f:'gun'},
  qbCounter:{...R_('QB counter',[[-.6,-4.7],[.8,-3.4],[3.2,.2],[3.6,5]],1,0,.5),qb:true,f:'gun'},
  qbKeepL:{...R_('QB keep left',[[-1,-3.6],[-3.6,-3],[-5.2,-1],[-5.6,5]],-1,1,.35),qb:true,fake:true,bite:1,f:'pistol'},
  ylead:{...R_('Y lead',[[1.2,-3.2],[3,0],[3.4,5]],1,0,.35),tlead:true,f:'heavyR'},
  yleadL:{...R_('Y lead left',[[-1.2,-3.2],[-3,0],[-3.4,5]],-1,0,.35),tlead:true,f:'heavy'},
});
/* (12-23) SIXTEEN NEW PLAYS. Plays for the tight end (whip, angle, stick and go, pop pass, the heavy leak, the shovel), for third and long (post corner, stick and go), the mesh with the back up the
   rail, and PUSH: the back and the tight end stacked right behind the quarterback, for short yardage and the goal line only (sh: not in the ordinary deal, see SHORT). */
Object.assign(FORMS,{push:{WA:[-6.4,-.9],WB:[6.4,-.9],TE:[-.9,-2.7],RB:[1,-3.4],QB:[0,-1.2]}});
Object.assign(FNAME,{push:'Push'});
Object.assign(PLAYS,{
  /* passes. first: the man it is drawn up for (the bright route on its card). pf: where a back kept in to block runs his fake first */
  mflat:{first:'WB',...P_('Motion flat',[[0,10],[7,26]],[[3,2.5],[5,3]],[[0,6],[-2.4,8],[3.5,9]],[[-3,2],[-6,3]]),te:1,motion:{p:'WB',to:[12,-.8],T:.5},f:'tight'},
  tewhip:{first:'TE',...P_('TE whip',[[0,12],[-1,10.4]],[[0,30]],[[-2.4,4],[4,4.8]],[[-4,1],[-8,2]]),te:1,f:'gun'},
  teangle:{first:'TE',...P_('TE angle',[[0,10],[0,8.6]],[[0,11],[6,19]],[[2.2,3.2],[-1.6,7],[-7,10]],[[-4,1],[-8,2]]),te:1,f:'gun'},
  tenod:{first:'TE',...P_('TE stick and go',[[0,5],[5,11],[9,15]],[[0,6],[5,6]],[[0,5],[2.8,5.5],[3.2,8],[3.2,30]],null),te:1,f:'gun'},
  tepop:{first:'TE',...P_('TE pop pass',[[0,12],[1,10]],[[0,30]],[[-.6,6],[-1.4,10],[-1.4,30]],null),te:1,bite:1,chk:{who:'TE',wait:.35},pf:[[-.7,-2.6],[-.7,-1.2]],f:'under'},
  teleak:{first:'TE',...P_('Heavy leak',[[0,8],[-14,12]],[[2.4,2],[8,3.2]],[[-3.4,2.2],[-9,4],[-13,5]],null),te:1,bite:.4,pf:[[1.4,-3.4],[2.8,-1.3]],f:'heavyR'},
  whips:{first:'WA',...P_('Whips',[[0,5],[2.6,6],[0,6],[-6,6.4]],[[0,5],[-2.6,6],[0,6],[6,6.4]],[[0,10],[-1,30]],[[-2,2],[-4,3]]),te:1,f:'spread'},
  pcorner:{first:'WA',...P_('Post corner',[[0,5],[2.2,8.2],[-5,15]],[[0,12],[-11,12]],[[0,6],[-1,5]],null),te:1,f:'gun'},
  wrOption:{first:'WA',...P_('WR option',[[0,5]],[[0,13],[5,25]],[[0,2],[5,3.4]],[[.4,5],[.6,8.2],[.6,7.6]]),te:1,opt:'WA',f:'tight'},
  rail:{first:'RB',...P_('Mesh rail',[[1,2],[14,4]],[[-1,3],[-11,4.6]],[[-1,8],[-4.5,10.5],[-4.5,10]],[[4,1],[9,3],[11,9],[11,30]]),te:1,f:'tight'},
  pushpass:{first:'TE',...P_('Fake push pass',[[0,5],[7,10],[14,12]],[[0,7],[5,15]],[[-4,1],[-9,3.6]],[[3.5,1.8],[8.5,4.2]]),te:1,bite:.9,sh:1,f:'push'},
  /* runs. teDo: what the tight end does off the line ('push' the quarterback, or 'lead' the back) */
  pushsneak:{...R_('Push sneak',[[0,-.7],[0,.8],[0,3]],1,0,.1),qb:true,teDo:'push',sh:1,f:'push'},
  tossPush:{...R_('Push toss right',[[2.6,-4.5],[8.4,-1.4],[9.8,4]],1,1,.3),teDo:'lead',te:-1,rbx:-1,sh:1,f:'push'},
  pread:{...R_('Power read right',[[.4,-3.9],[4.6,-3.6],[8,-1.4],[9.4,1.5],[9.8,5]],-1,1,.85),te:1,read:{wide:1,keep:[[.9,-3.7],[2.2,-1.6],[2.6,.6],[2.8,5]]},f:'gun'},
  rpostick:{...R_('RPO stick',[[-.2,-3.9],[1.2,-2],[1.6,.5],[2,5]],1,0,.85),te:1,rpo:{who:'TE',route:[[0,4.6],[1.2,4.6]],at:.8,read:'lb',tip:''},bite:1,f:'gun'},
  tossTE:{...J_('TE shovel left','TE',[[-1.4,-2.2],[-2.8,0],[-3.2,5]],-1),te:1,wide:false,f:'gun'},
});
/* (12-29) A WIDER MENU, NOT A STRONGER ONE: four plays, each behind its own switch (BOOKSW). Two runs with a receiver in motion who comes in to block, two throws behind a fake, and an option route for the tight end.
   clr: he runs the deep defenders off and keeps running: a ball thrown under him is not his, so he doesn't come back to it and stand in the other man's shoes.
   crk: the man in motion takes the near backer from the side; ins: he goes through the hole ahead of the back. The toss is an old pair with new blocking: both sides are written out, because a pair has no flip made for it */
if(SW_CRACK) Object.assign(PLAYS,{
  tossR:{...R_('Toss right',[[5,-4],[9,-1.2],[10.8,4]],1,1),te:-1,motion:{p:'WB',to:[6.4,-1.5],T:.7},crk:'WB',f:'under'},
  tossL:{...R_('Toss left',[[-5,-4],[-9,-1.2],[-10.8,4]],-1,1),te:1,motion:{p:'WA',to:[-6.4,-1.5],T:.7},crk:'WA',f:'under'}});
if(SW_INSERT) Object.assign(PLAYS,{
  insertR:{...R_('Insert right',[[.3,-3.2],[1.2,0],[1.4,5]],1,0,.25),te:1,motion:{p:'WB',to:[2.6,-2.3],T:1},ins:'WB',f:'pistol'}});
if(SW_FAKES2) Object.assign(PLAYS,{
  drift:{first:'WA',...P_('Drift',[[0,7],[1.5,9.6],[8.6,10.8]],[[0,12],[-3,30]],[[1.6,.8],[6.4,2]],null),te:1,bite:.9,chk:{who:'TE',wait:.5},pf:[[1.2,-3.2],[2.5,-2.2]],f:'under'},
  hsail:{first:'WB',...P_('Heavy sail',[[0,30]],[[.6,5.5],[5,11.5]],[[-3,1.6],[-8,3]],[[3,-.4],[7.4,1.4]]),te:1,bite:.7,clr:'WA',f:'heavyR'}});
if(SW_TEOPT) Object.assign(PLAYS,{
  teopt:{first:'TE',...P_('TE option',[[0,11],[0,9.6]],[[0,30]],[[0,5]],[[-3,1],[-7,2]]),te:1,opt:'TE',f:'gun'}});
/* END OF THE NEW PLAYS */
/* ?try=read deals only these four into the run hand, to try them out */
const TRY_READ=typeof location!=='undefined'&&/[?&]try=read\b/.test(location.search);
function teSideOf(PL){ if((window.LAB&&LAB.teFlip===false)||!PL) return 1; if(PL.te) return PL.te;
  if(PL.kind==='run') return PL.dir||1;
  if((PL.scr&&PL.scr.who==='TE')||(PL.block&&PL.block.TE)||PL.f==='trips'||PL.f==='empty'||PL.f==='emptyW') return 1;   /* (user 12-21: "back out wide has 2 players right on top of eachother") the back-out-wide set keeps him on the right: flipped, he stood on the left receiver */
  const F=FORMS[PL.f||'gun'], R=PL.routes||{}; let s=0; ['WA','WB','RB'].forEach(w=>{ const q=R[w]; if(q&&q.length){ const e=q[q.length-1]; s+=((PL.motion&&PL.motion.p===w)?PL.motion.to[0]:F[w][0])+e[0]; } });
  return s<-.5?-1:1; }
/* (user 12-21: "for all plays there should be a flipped version as well that goes the opposite way (left to right)") EVERY
   PLAY BOTH WAYS: a play with no opposite of its own gets one (its key + 'F', `of` the original), dealt like any other. The
   left and right receivers keep their sides and swap routes; the tight end and the back line up on the other side; every
   route, path, motion, screen spot and blocking call is mirrored. A pass lines up in its formation's mirror (+ 'M'). A run's
   name says its side as the old pairs do (Trap left, Pitch right); a pass keeps its name and its card shows the way. The runs
   that already came both ways keep their pairs, and the sneak goes straight ahead. */
const HAS_OPP=new Set(['inside','insideL','outside','outsideL','powerR','powerL','counter','counterL','tossR','tossL','stretchR','stretchL','sweepL','sweepR',
  'bounce','bounceR','duo','duoL','pinR','pinL','draw','drawL','jetR','jetL','zread','zreadL','qbKeep','qbKeepL','ylead','yleadL','sneak','pushsneak']);
/* (12-30) A PAIR IS ONE DRAWING, TURNED OVER. These left and right runs were drawn by hand for a back who always stood a yard and a half left of the quarterback. So Sweep left had him on the
   side he was running to, three yards nearer the edge than Sweep right: with nothing pressed it gave 9.5 yards against 4.1. Outside left gave 5.5 to 3.7, and where he stands straight behind the
   quarterback the two paths were still a yard and a half apart (Counter 1.2 against Counter left 2.9). Now the left one is the right one's mirror, the back on the far side of it, as in the plays
   the flip maker turns. Three of the right ones are drawn anew for it: Counter with a step of a yard the wrong way, as it was drawn from his old spot; Bounce the middle of the two; Draw through the gap beside the
   center, as Draw left always was. evenRuns 0: the old drawings */
const PAIRS=[['inside','insideL'],['outside','outsideL'],['powerR','powerL'],['counter','counterL'],['stretchR','stretchL'],['sweepR','sweepL'],['bounceR','bounce'],['duo','duoL'],['pinR','pinL'],['draw','drawL'],['jetR','jetL']];
if(SW_PAIRS){ PLAYS.counter.path=[[-.9,-4.6],[.8,-2.8],[3.2,.2],[3.6,5]]; PLAYS.bounceR.path=[[2.1,-2.7],[5.8,-1.3],[6.9,.3],[7.4,5]]; Object.assign(PLAYS.draw,{path:[[1.6,-5.2],[.8,-3],[1.5,1],[2,5]],rbx:1.6});
  for(const [r,l] of PAIRS){ const P=PLAYS[r], x=P.rbx!=null?P.rbx:FORMS[P.f||'gun'].RB[0]; Object.assign(PLAYS[l],{path:P.path.map(([a,b])=>[-a,b]),dir:-P.dir,wide:P.wide,delay:P.delay,f:P.f}); if(x) PLAYS[l].rbx=-x; } }
{ const mx=a=>a&&a.map(([x,y])=>[-x,y]), sw=w=>w==='WA'?'WB':w==='WB'?'WA':w;
  const formM=f=>{ const g=f+'M', F=FORMS[f]; if(!FORMS[g]){ FORMS[g]={WA:[-F.WB[0],F.WB[1]],WB:[-F.WA[0],F.WA[1]],TE:F.TE.slice(),RB:[-F.RB[0],F.RB[1]],QB:F.QB.slice()}; if(FNAME[f]) FNAME[g]=FNAME[f]; } return g; };
  Object.keys(PLAYS).filter(k=>!HAS_OPP.has(k)).forEach(k=>{ const P=PLAYS[k], Q={...P,of:k};
    if(P.kind==='run'){ Q.path=mx(P.path); Q.dir=-(P.dir||1); if(P.te) Q.te=-P.te; const F=FORMS[P.f||'gun'], rb=P.rbx!=null?P.rbx:F.RB[0]; if(rb) Q.rbx=-rb;
      Q.name=/\bright\b/.test(P.name)?P.name.replace(/\bright\b/,'left'):/\bleft\b/.test(P.name)?P.name.replace(/\bleft\b/,'right'):P.name+(Q.dir<0?' left':' right'); }
    else { Q.f=formM(P.f||'gun'); Q.te=-teSideOf(P); Q.routes={WA:mx(P.routes.WB),WB:mx(P.routes.WA),TE:P.routes.TE,RB:mx(P.routes.RB)}; if(P.rbx!=null) Q.rbx=-P.rbx; }
    if(P.motion) Q.motion={...P.motion,p:sw(P.motion.p),to:[-P.motion.to[0],P.motion.to[1]]}; if(P.crk) Q.crk=sw(P.crk); if(P.ins) Q.ins=sw(P.ins); if(P.clr) Q.clr=sw(P.clr);
    if(P.block){ Q.block={}; for(const [w,r] of Object.entries(P.block)) Q.block[sw(w)]=r; }
    if(P.scr) Q.scr={...P.scr,who:sw(P.scr.who),spots:mx(P.scr.spots)};
    if(P.chk) Q.chk={...P.chk,who:sw(P.chk.who)}; if(typeof P.opt==='string') Q.opt=sw(P.opt);
    if(P.rpo) Q.rpo={...P.rpo,who:sw(P.rpo.who),route:mx(P.rpo.route)};
    if(P.read) Q.read={...P.read,keep:mx(P.read.keep)}; if(P.pf) Q.pf=mx(P.pf);
    if(P.jet) Q.jet=sw(P.jet); if(P.jdir!=null) Q.jdir=-P.jdir; if(P.jsnap!=null) Q.jsnap=-P.jsnap;
    PLAYS[k+'F']=Q; }); }
const BOOK={pass:Object.keys(PLAYS).filter(k=>PLAYS[k].kind==='pass'&&!PLAYS[k].sh),run:Object.keys(PLAYS).filter(k=>PLAYS[k].kind==='run'&&!PLAYS[k].sh)};   /* sh: dealt in short yardage only (SHORT, below) */
/* (12-22, user: "do you think it'd be beneficial to have the playbook look different for the roster ... if you do have a good receiving back per se, then he
   gets more receiving plays?") A PASS HAND KNOWS YOUR STARS, the way a run hand knows the QB's Legs: a back with 85+ Receiving always has one of the four, and so
   does a tight end with 85+ Contested (his Hands or After catch since 12-23, TE_AFTER; from 78 some of the time). He is only given one when the deal didn't bring any, in place of a play that isn't one of theirs; the rest is dealt as ever, and a
   roster without either is dealt exactly as before. The lists are plays that go to him and pay about what any other pass does. The best
   throws in the book for a fast back (Orbit screen, Jet play action, Motion screen) and for a receiver (Motion corner) are left to the deal, or his card would be a free first down. */
const RB_CARDS=['everts','rbWide','curls','screen'], RB_OWN=[...RB_CARDS,'swing','texas','wheel','rbOption','checkRel'], TE_CARDS=['comeback','sail','outs','flood','pateseam',...(SW_TEOPT?['teopt']:[])], THEIRS=[...RB_CARDS,...TE_CARDS,'swing','texas','wheel','rbOption','checkRel','orbit','mscreen','jetpa','teSeam','tcorner','tfade','tdelay','tscreen','ystick','ycross','tewhip','teangle','tenod','tepop','teleak','rail'], earnsCard=v=>v>=85||(v>77&&Math.random()<(v-77)/8);
/* (12-23, user: "wasnt there a suggestion earlier about doing YAC for tight ends?") AFTER CATCH: a tight end's fourth rating is what he does once he has the ball, in place of
   Contested; winning a ball in traffic is part of his Hands. false brings the old four back everywhere: the loader reads te-after.json only when this is on, and every use of
   his fourth rating asks it */
const TE_AFTER=true;
function starHand(h,rb,te,five){ if(onlyPlays('pass')||window.LAB&&(LAB.starK===0||(LAB.dealPass&&LAB.dealPass.length))) return h; h=h.slice(); let got=false; const on=(k,L)=>L.includes(twinOf(k));
  for(const [v,L] of [[rb&&rb.a?rb.a[3]:0,RB_CARDS],[te&&te.a?TE_AFTER?Math.max(te.a[1],te.a[3]):te.a[3]:0,TE_CARDS]]){ if(!earnsCard(v)||h.some(k=>on(k,L))) continue;
    const k=shuf(BOOK.pass.filter(k=>on(k,L)&&!h.some(q=>twinOf(q)===twinOf(k))))[0], free=h.indexOf(leanTo(h.filter(q=>!on(q,THEIRS)),five).pop()), i=free>=0?free:h.findIndex(q=>!on(q,RB_CARDS)&&!on(q,TE_CARDS)); if(k){ h[Math.max(0,i)]=k; got=true; } }
  return got?shuf(h):h; }
/* (12-24, user: "for the playbook favoring your good players, I think it should def lean in that direction, but I don't think the certain plays should be locked to only certain players")
   THE BOOK LEANS TO WHOEVER IS GOOD. Every play is always in the deck for every team; a play that suits one of your stars is only likelier to come up, at most LEAN more (1.5: two and a half
   times as likely as a play that suits nobody). A pass drawn for a receiver (CALLS.firstRead) suits him by the rating it lives on, and by half of his best one; a deep one suits the quarterback's Arm. A run
   suits the back by what it asks of him, and the tight end when his block is what springs it. The back's and the tight end's passes and the quarterback's runs keep the rules they have (starHand, dealRun). A play counts for a star from 78 (ordinary) up to 95; Speed, which is high on every card,
   from the middle of his position. The best paying calls (Orbit screen, Jet play action, both Motion shots) and the TE screen never lean. Five men who are all alike are dealt what they always were.
   LAB.leanK=0 turns it off. */
const LEAN=1.5, WR_ON={0:'posts sluggo outup yankee flea pa stackB'.split(' '),3:'fade corners pcorner stackB hsail'.split(' '),2:'hitches stick drive levels bubble tunnel spacing drift'.split(' ')}, DEEP='posts sluggo outup yankee flea pa verts dagger corners seam sail pateseam mills hsail'.split(' '),
  RUN_ON={1:'counter counterL cutback draw drawL bounce bounceR'.split(' '),0:'outside outsideL stretchR stretchL sweepL sweepR tossR tossL pitchL pinR pinL'.split(' ')}, TE_RUN='ylead yleadL wham splitZ outside outsideL stretchR stretchL sweepL sweepR pinR pinL insertR'.split(' '),
  NO_LEAN='orbit jetpa mscreen mcorner tscreen'.split(' '), SEAT={WA:2,WB:3,TE:4,RB:1}, FAST={1:89,2:90,3:90,4:84};
function suits(k,five){ const o=twinOf(k), P=PLAYS[k]; if(!P||NO_LEAN.includes(o)) return 0; const isV=(i,j)=>j===(i===4?2:0)&&i>0, up=(i,j)=>{ const w=five[i], v=w&&w.a?w.a[j]:null; return v==null?0:isV(i,j)?clamp((v-FAST[i])/6,0,1):clamp((v-77)/18,0,1); }, best=i=>i===4?0:Math.max(...[0,1,2,3].map(j=>up(i,j)));
  if(P.kind==='pass'){ const who=typeof CALLS!=='undefined'?CALLS.firstRead(k):null, i=SEAT[who]; let s=0;
    if(i===2||i===3){ s=best(i)/2; for(const j of [0,1,2,3]) if(j===1?![0,2,3].some(q=>WR_ON[q].includes(o)):WR_ON[j].includes(o)) s=Math.max(s,up(i,j)); }
    return DEEP.includes(o)?Math.max(s,up(0,0)*.6):s; }
  const jet=!P.fake&&P.jet, i=SEAT[jet||(P.rpo&&P.rpo.who)]; if(jet) return i===4?0:up(i,0)/2; if(i) return Math.max(best(i),up(1,2))/2;   /* a fake jet is the back's */
  const j=RUN_ON[1].includes(o)?1:RUN_ON[0].includes(o)?0:2; return Math.max(up(1,j),TE_RUN.includes(o)?up(4,0):0); }
const leanTo=(a,five)=>{ const L=window.LAB&&LAB.leanK!=null?+LAB.leanK:LEAN; return five&&L>0?a.map(k=>[Math.pow(Math.random(),1/(1+L*suits(k,five))),k]).sort((x,y)=>y[0]-x[0]).map(x=>x[1]):shuf(a); };
/* (12-23, Dynasty) A CHALLENGE OF ONE KIND OF PLAY: the match says which are the only ones dealt (M.deal), and each comes to either side */
const onlyPlays=kind=>{ const D=typeof MATCH!=='undefined'&&MATCH&&MATCH.M&&MATCH.M.deal, L=D&&D[kind]; return L&&L.length?shuf(L).slice(0,4).map(k=>PLAYS[k+'F']&&Math.random()<.5?k+'F':k):null; };
const deal=(kind,qb,five)=>onlyPlays(kind)||(kind==='run'&&TRY_READ?['zread','zreadL','rpoSlant','rpoBubble'].sort(()=>Math.random()-.5):deal0(kind,qb,five));
/* (12-21, user: "we need more opportunities for the QBs to use their legs") A RUN HAND IS DEALT BY THE QB: the plays that use his
   legs (his runs and the reads) come up the more often the better his Legs. At 85 and up at least one every
   hand, two a share of the time (15% at 85, 57% at 99); under 85 one some of the time (none at 60, 45% at 75); the rest of the
   four from everything else. A card without ratings is dealt as before. */
const QBLEG=k=>k!=='sneak'&&k!=='pushsneak'&&!!(PLAYS[k].qb||PLAYS[k].read);   /* the sneak is a short-yardage call, not one for his legs */
/* (12-21) a hand never holds a play and its own flip: the first of the two to come up is dealt, the other passed over */
/* (12-21) a fair shuffle: sorting on a coin flip dealt the plays near the top of the book up to 2.3 times their share and
   the ones near the bottom about 0.7 (measured over 50,000 hands), so the flips, which sit at the bottom, came up less */
const shuf=a=>{ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); const t=a[i]; a[i]=a[j]; a[j]=t; } return a; };
const twinOf=k=>(PLAYS[k]&&PLAYS[k].of)||k, take4=(a,n,got=[])=>{ const out=[], seen=new Set(got.map(twinOf)); for(const k of a){ if(out.length>=n) break; if(seen.has(twinOf(k))) continue; seen.add(twinOf(k)); out.push(k); } return out; };
function dealRun(qb,five){ const L=qb&&qb.a&&qb.a[2]!=null?qb.a[2]:null, mix=shuf; if(L==null) return take4(leanTo(BOOK.run,five),4);
  const Q=mix(BOOK.run.filter(QBLEG)), N=leanTo(BOOK.run.filter(k=>!QBLEG(k)),five);
  let n=L>=85?1:(Math.random()<clamp((L-60)/30,0,1)*.9?1:0); if(n&&Math.random()<clamp((L-80)/20,0,1)*.6) n++;
  const q=take4(Q,n); return mix([...q,...take4(N,4-n,q)]); }
const deal0=(kind,qb,five)=>window.LAB&&kind==='pass'&&LAB.dealPass&&LAB.dealPass.length?LAB.dealPass.slice().sort(()=>Math.random()-.5).slice(0,4):window.LAB&&kind==='run'&&LAB.deal&&LAB.deal.length?LAB.deal.slice().sort(()=>Math.random()-.5).slice(0,4):kind==='run'&&qb?dealRun(qb,five):take4(leanTo(BOOK[kind],five),4);
/* (12-23) SHORT YARDAGE AND THE GOAL LINE: with two yards or less to go, or the ball on the 3 or closer, each hand holds at least one play made for it: the Push sneak about one run hand in three,
   Fake push pass about one pass hand in three, or else one of the others here when the deal brought none. It takes the place of an ordinary card, never of a star's own play or the quarterback's
   run, and never sits beside its own flip. On every other down the deal is as it was. LAB.shortK=0 turns it off. */
const SHORT={run:['tossPush','tossTE','dive','iso','ylead'],pass:['tepop','teleak','mflat','tfade']}, SHORT1={run:'pushsneak',pass:'pushpass'};
const NEW16=['mflat','tewhip','teangle','tenod','tepop','teleak','whips','pcorner','wrOption','rail','pushpass','pushsneak','tossPush','pread','rpostick','tossTE'];
/* ?try=new on a test computer (never on the site) deals nothing but the sixteen, to try them out */
const TRY_NEW=typeof location!=='undefined'&&/[?&]try=new\b/.test(location.search||'')&&/^(localhost|127\.|10\.|192\.168\.)/.test(location.hostname||'');
function shortHand(H,togo,goal){ if(TRY_NEW) return {pass:take4(shuf(Object.keys(PLAYS).filter(k=>NEW16.includes(twinOf(k))&&PLAYS[k].kind==='pass')),4),run:take4(shuf(Object.keys(PLAYS).filter(k=>NEW16.includes(twinOf(k))&&PLAYS[k].kind==='run')),4)};
  if(!(togo<=2||goal<=3)||TRY_READ||onlyPlays('pass')||onlyPlays('run')||(window.LAB&&(LAB.shortK===0||(LAB.deal&&LAB.deal.length)||(LAB.dealPass&&LAB.dealPass.length)))) return H;
  const one=kind=>{ const h=H[kind].slice(), L=SHORT[kind], own=k=>kind==='run'?QBLEG(k):RB_CARDS.includes(twinOf(k))||TE_CARDS.includes(twinOf(k)), any=h.some(k=>L.includes(twinOf(k)));
    const w=Math.random()<1/3?SHORT1[kind]:any?null:L[Math.floor(Math.random()*L.length)]; if(!w) return h;
    const i=[h.findIndex(k=>!own(k)&&!L.includes(twinOf(k))),h.findIndex(k=>!own(k))].find(j=>j>=0); if(i!=null) h[i]=PLAYS[w+'F']&&Math.random()<.5?w+'F':w; return h; };
  return {pass:one('pass'),run:one('run')}; }
/* A FIELD GOAL'S ODDS by its length, for both teams: about 98 in 100 from 20 yards, 93 from 30, 81 from 40, 62 from 50,
   45 from 57. Never a sure thing, and always better the closer the kick. */
const fgOdds=d=>clamp(.98-.00035*Math.max(0,d-18)**2,.05,.98);
const LOOKS={cover0:'Cover 0',man:'Cover 1 robber',blitz:'Cover 1 blitz',cover2:'Cover 2',c2man:'2-man under',cover3:'Cover 3',cover4:'Cover 4',
  tampa2:'Tampa 2',cover6:'Cover 6',firezone:'Fire zone',match:'Quarters match',prevent:'Prevent',goalline:'Goal line',bracket:'Bracket',spy:'Cover 1 spy'};
/* the play drawn small for its button, like a coach's card */
/* EACH RUN'S BLOCKING, drawn small on its play card (from the run lab, 12-05) */
const CARD_SCHEME={inside:'zone',insideL:'zone',outside:'ozone',outsideL:'ozone',stretchR:'ozone',stretchL:'ozone',dive:'dive',powerR:'power',powerL:'power',counter:'counter',counterL:'counter',qbdraw:'draw',draw:'draw',tossR:'toss',tossL:'toss',sweepL:'toss',sweepR:'toss',pitchL:'toss',drawL:'draw',offR:'power',qbKeep:'boot',sneak:'wedge',bounce:'bounce',bounceR:'bounce',duo:'duo',duoL:'duo',splitZ:'split',pinR:'pin',pinL:'pin',wham:'wham',reverse:'reverse',jfake:'zone',trap:'trap',cutback:'cutback',iso:'iso',leadR:'iso'};
Object.assign(CARD_SCHEME,{qbPower:'power',qbCounter:'counter',qbKeepL:'ozone',ylead:'power',yleadL:'power'});
Object.assign(CARD_SCHEME,{pread:'pread',tossPush:'toss',pushsneak:'wedge',tossTE:'power',insertR:'insert'}); if(SW_CRACK) CARD_SCHEME.tossR=CARD_SCHEME.tossL='crack';
const cardHoleX=PL=>{ const p=PL.path; for(let i=1;i<p.length;i++){ const [x0,y0]=p[i-1],[x1,y1]=p[i]; if(y0<=0&&y1>=0) return x0+(x1-x0)*(y1===y0?0:(0-y0)/(y1-y0)); } return p[p.length-1][0]; };
function labCardMarks(k,PL,X,Y){ const sch=CARD_SCHEME[k]||CARD_SCHEME[PL.of]||(PL.jet?'toss':'zone'), d=sch==='cutback'?-(PL.dir||1):(PL.dir||1), hx=cardHoleX(PL), W='rgba(253,254,252,.62)', O='#FF8E1C';
    const ar=(x0,y0,x1,y1,c,dash)=>{ const dx=X(x1)-X(x0), dy=Y(y1)-Y(y0), l=Math.hypot(dx,dy)||1, ux=dx/l, uy=dy/l, ex=+X(x1), ey=+Y(y1);
      return `<line x1="${X(x0)}" y1="${Y(y0)}" x2="${X(x1)}" y2="${Y(y1)}" stroke="${c}" stroke-width="1.1"${dash?' stroke-dasharray="1.6 1.4"':''}/><path d="M${ex+ux*1.2},${ey+uy*1.2}L${ex-ux*2.2-uy*1.6},${ey-uy*2.2+ux*1.6}L${ex-ux*2.2+uy*1.6},${ey-uy*2.2-ux*1.6}Z" fill="${c}"/>`; };
    const poly=(pts,c)=>`<polyline points="${pts.map(([x,y])=>X(x)+','+Y(y)).join(' ')}" fill="none" stroke="${c}" stroke-width="1.1" stroke-dasharray="1.6 1.4"/>`;
    const OL=OLX.slice(), ps=i=>d>0?OL[i]:OL[4-i]; let g='';
    const slant=(x,dx)=>ar(x,-.6,x+dx,1.3,W);
    if(sch==='zone'||sch==='cutback') OL.forEach(x=>g+=slant(x,d*.9));
    else if(sch==='ozone') OL.forEach(x=>g+=slant(x,d*1.4));
    else if(sch==='power'){ [ps(4),ps(3),ps(2)].forEach(x=>g+=slant(x,-d*1.1)); g+=slant(ps(0),-d*.6); const gx=ps(1); g+=poly([[gx,-.6],[gx,-2.2],[hx-d*.6,-2]],O)+ar(hx-d*.6,-2,hx,1.4,O,1); }
    else if(sch==='counter'){ [ps(4),ps(3),ps(2)].forEach(x=>g+=slant(x,-d*1.1)); const gx=ps(1), t1=ps(0); g+=poly([[gx,-.6],[gx,-2.1],[hx-d*.2,-1.9]],O)+ar(hx-d*.2,-1.9,hx+d*1.2,-.4,O,1);
      if(true) g+=slant(t1,-d*.8); else { g+=ar(5.3,-.9,4.6,1.1,W)+poly([[t1,-.6],[t1,-2.4],[hx-d*.6,-2.1]],O)+ar(hx-d*.6,-2.1,hx,1.4,O,1); } }
    else if(sch==='trap'){ [ps(0),ps(2)].forEach(x=>g+=slant(x,-d*1)); g+=slant(ps(4),d*1); g+=slant(ps(3),0); const gx=ps(1); g+=poly([[gx,-.6],[gx,-1.6]],O)+ar(gx,-1.6,d*1.4,.6,O,1); }
    else if(sch==='iso') { OL.forEach((x,i)=>g+=slant(x,i===2?0:Math.sign(x-hx)*.7)); g+=ar(5.3*d,-.9,hx,2.6,O,1); }
    else if(sch==='dive'){ const two=OL.slice().sort((a,b)=>Math.abs(a-hx)-Math.abs(b-hx)).slice(0,2); OL.forEach(x=>g+=two.includes(x)?ar(x,-.6,(two[0]+two[1])/2,1.2,W):slant(x,Math.sign(x-hx)*.7)); }
    else if(sch==='toss'){ [ps(4),ps(3),ps(1),ps(0)].forEach(x=>g+=slant(x,d*1.3)); const c=ps(2); g+=poly([[c,-.6],[c,-1.8],[d*6,-1.6]],O)+ar(d*6,-1.6,d*8.6,1.6,O,1); }
    else if(sch==='crack'){ [ps(4),ps(3),ps(1),ps(0)].forEach(x=>g+=slant(x,-d*.9)); const [mx,my]=PL.motion.to, c=ps(2); g+=ar(mx,my,d*4,3.2,O,1)+poly([[c,-.6],[c,-1.9],[d*7,-1.9]],O)+ar(d*7,-1.9,d*11.4,1.7,O,1); }
    else if(sch==='insert'){ const [mx,my]=PL.motion.to; [ps(0),ps(1),ps(3)].forEach(x=>g+=ar(x,-.6,x,1.4,W)); g+=slant(ps(2),-d*.7)+slant(ps(4),d*.5)+ar(5.3*d,-.9,5.3*d,1.1,W)+poly([[mx,my],[hx+d*1,-1.4]],O)+ar(hx+d*1,-1.4,hx+d*.9,3.6,O,1); }
    else if(sch==='draw') OL.forEach(x=>g+=ar(x,-.6,x,-1.9,W));
    else if(sch==='bounce'){ OL.forEach(x=>g+=slant(x,-d*1)); g+=ar(5.3*d,-.9,4.6*d,1.2,W); }
    else if(sch==='reverse'){ OL.forEach((x,i)=>{ if(i!==2) g+=ar(x,-.6,x,1.2,W); }); const c=ps(2); g+=poly([[c,-.6],[c,-1.8],[d*5,-1.9]],O)+ar(d*5,-1.9,d*8.6,1,O,1); }
    else if(sch==='pread'){ const kx=PL.read.keep.slice(-1)[0][0]; [ps(0),ps(1),ps(2)].forEach(x=>g+=slant(x,d*1.1)); g+=slant(ps(4),d*.6); const gx=ps(3); g+=poly([[gx,-.6],[gx,-2.2],[kx+d*.6,-2]],O)+ar(kx+d*.6,-2,kx,1.4,O,1); }
    else if(sch==='wedge') OL.forEach(x=>g+=ar(x,-.6,x*.6,1.4,W));
    else if(sch==='boot') OL.forEach(x=>g+=slant(x,-d*1.3));
    else if(sch==='duo') OL.forEach(x=>g+=ar(x,-.6,x,1.5,W));
    else if(sch==='split'){ OL.forEach(x=>g+=slant(x,d*.9)); g+=poly([[5.3*d,-.9],[0,-2.5],[-4.4*d,-1.9]],O)+ar(-4.4*d,-1.9,-3.6*d,-.4,O,1); }
    else if(sch==='pin'){ [ps(4),ps(1),ps(0)].forEach(x=>g+=slant(x,-d*1.1)); const a=ps(3), b=ps(2); g+=poly([[a,-.6],[a,-1.9],[hx-d*1.2,-1.6]],O)+ar(hx-d*1.2,-1.6,hx,1.4,O,1)+poly([[b,-.6],[b,-2.3],[hx-d*1.8,-2]],O)+ar(hx-d*1.8,-2,hx-d*.4,1,O,1); }
    else if(sch==='wham'){ [ps(0),ps(1)].forEach(x=>g+=slant(x,-d*1)); g+=slant(ps(4),d*1); [ps(2),ps(3)].forEach(x=>g+=ar(x,-.6,x,1.8,W)); g+=poly([[5.3*d,-.9],[4.5*d,-1.8]],O)+ar(4.5*d,-1.8,2.4*d,-.2,O,1); }
    return g; }
function playSVG(k){
  const PL=PLAYS[k], F1=typeof CALLS!=='undefined'?CALLS.firstRead(k):null, FORM=FORMS[PL.f||'gun'], run=PL.kind==='run', X=x=>(run?32+clamp(x,-13.6,13.6)*2.22:32+clamp(x,-17,17)*1.758).toFixed(1), Y=y=>(run?22.6-y*1.64:31-(y+4.5)*1.3).toFixed(1);   /* (12-23) a run is drawn a quarter closer: nothing of it happens deep */
  const arrow=(pts,col,w,dash)=>{ const n=pts.length, [ax,ay]=pts[n-2], [bx,by]=pts[n-1], dx=X(bx)-X(ax), dy=Y(by)-Y(ay), L=Math.hypot(dx,dy)||1, ux=dx/L, uy=dy/L, ex=+X(bx), ey=+Y(by);
    return `<polyline points="${pts.map(([x,y])=>X(x)+','+Y(y)).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}"${dash?' stroke-dasharray="2.2 1.8"':''} stroke-linejoin="round" stroke-linecap="round"/>`+
      `<path d="M${ex+ux*1.5},${ey+uy*1.5}L${ex-ux*3-uy*2.2},${ey-uy*3+ux*2.2}L${ex-ux*3+uy*2.2},${ey-uy*3-ux*2.2}Z" fill="${col}"/>`; };
  const dot=(x,y,c,r)=>`<circle cx="${X(x)}" cy="${Y(y)}" r="${r||1.7}" fill="${c}"/>`;
  let g=`<line x1="0" x2="64" y1="${Y(0)}" y2="${Y(0)}" stroke="rgba(253,254,252,.3)" stroke-dasharray="1 2"/>`;
  if(run&&!(window.LAB&&LAB.newBlock===false)&&typeof labCardMarks==='function') g+=labCardMarks(k,PL,X,Y);
  else if(run){ OLX.forEach(x=>{ g+=`<path d="M${X(x)},${Y(-.6)}V${Y(1.3)}M${X(x)-2},${Y(1.3)}H${+X(x)+2}" stroke="rgba(253,254,252,.5)" stroke-width="1"/>`; }); }
  if(run){ if(PL.jet){ const [mx0,my]=FORM[PL.jet], mx=PL.jet==='TE'?mx0*teSideOf(PL):mx0, sx=PL.jsnap!=null?PL.jsnap:(PL.jdir||PL.dir)*JET_SNAP; g+=`<polyline points="${X(mx)},${Y(my)} ${X(sx)},${Y(JET_Y)} ${X(0)},${Y(JET_Y)}" fill="none" stroke="#FF8E1C" stroke-width="1.3" stroke-dasharray="1.6 1.6"/>`;
      if(PL.fake) g+=arrow([PL.rbx!=null?[PL.rbx,FORM.RB[1]]:FORM.RB,...PL.path.map(([x,y],i,a)=>i===a.length-1?[x,y+3]:[x,y])],'#FF8E1C',2);
      else g+=arrow([[0,JET_Y],...PL.path.map(([x,y],i,a)=>i===a.length-1?[x,y+3]:[x,y])],'#FF8E1C',2);
      if(PL.rev){ const e=PL.path[PL.path.length-1]; g+=arrow([e,...PL.rev.path.map(([x,y],i,a)=>i===a.length-1?[x,y+3]:[x,y])],'#FF8E1C',2); } }
    else { if(PL.motion){ const [sx,sy]=FORM[PL.motion.p], [mx,my]=PL.motion.to; g+=`<polyline points="${X(sx)},${Y(sy)} ${X(mx)},${Y(my)}" fill="none" stroke="#FF8E1C" stroke-width="1.2" stroke-dasharray="1.6 1.6"/>`; }   /* (12-29) a receiver in motion on a run: the dotted line passes have */
      g+=arrow([PL.qb?FORM.QB:PL.rbx!=null?[PL.rbx,FORM.RB[1]]:FORM.RB,...PL.path.map(([x,y],i,a)=>i===a.length-1?[x,y+3]:[x,y])],'#FF8E1C',2); } }
  else Object.entries(PL.routes).forEach(([w,r])=>{ let [sx,sy]=FORM[w];
    const tm=w==='TE'&&teSideOf(PL)<0; if(tm){ sx=-sx; r=r&&r.map(([a,b])=>[-a,b]); }
    if(PL.block&&PL.block[w]){ g+=`<path d="M${X(sx)},${Y(sy)}V${Y(sy+2.2)}M${+X(sx)-2.2},${Y(sy+2.2)}H${+X(sx)+2.2}" stroke="#FF8E1C" stroke-width="1.2"/>`; return; }
    if(!r) return;
    if(PL.motion&&PL.motion.p===w){ const [mx,my]=PL.motion.to; g+=`<polyline points="${X(sx)},${Y(sy)} ${X(mx)},${Y(my)}" fill="none" stroke="#4C9EFF" stroke-width="1.2" stroke-dasharray="1.6 1.6"/>`; sx=mx; sy=my; }
    if(PL.opt&&w===(PL.opt===true?'RB':PL.opt)){ const q=r.map(([rx,ry])=>[sx+rx,sy+ry]), e=q[q.length-1]; [-1,1].forEach(s=>g+=arrow([[sx,sy],...q,[clamp(e[0]+s*4.6,-17,17),e[1]+.6]],w===F1?'#6DB2FF':'#3C78BE',w===F1?2.1:1.3)); return; }   /* (12-23) an option route: both ways he can break */
    g+=arrow([[sx,sy],...r.map(([rx,ry])=>[clamp(sx+rx,-17,17),Math.min(18.6,sy+ry)])],PL.flea&&w==='RB'?'#FF8E1C':w===F1?'#6DB2FF':'#3C78BE',w===F1?2.1:1.3); });
  if(run&&PL.read){ g+=arrow([FORM.QB,...PL.read.keep.map(([x,y],i,a)=>i===a.length-1?[x,y+3]:[x,y])],'#FF8E1C',1.3,1); g+=`<circle cx="${X(-(PL.dir||1)*4.4)}" cy="${Y(.9)}" r="2.7" fill="none" stroke="#F0CE26" stroke-width="1.2"/>`; }
  if(run&&PL.rpo){ const [sx0,sy]=FORM[PL.rpo.who], sx=PL.rpo.who==='TE'?sx0*teSideOf(PL):sx0; g+=arrow([[sx,sy],...PL.rpo.route.map(([rx,ry])=>[clamp(sx+rx,-17,17),sy+ry])],'#4C9EFF',1.3); }
  OLX.forEach(x=>g+=dot(x,-.9,'rgba(253,254,252,.55)',1.5));
  ['WA','WB','TE','RB','QB'].forEach(w=>g+=dot(w==='TE'?FORM[w][0]*teSideOf(PL):w==='RB'&&PL.rbx!=null?PL.rbx:FORM[w][0],FORM[w][1],'#FDFEFC'));
  return `<svg viewBox="0 0 64 36" aria-hidden="true">${g}</svg>`;
}

/* how long each frame of a one-off lasts (the times it moves to the next), and which states loop two frames */
const ONESHOT={slip:[.09,.2],dive:[.08,.22],leap:[.06,.14,.3],catch:[.08,.18],stiff:[.1],hurdle:[.1,.4],down:[.1],downB:[.1]};
const LOOP=new Set(['wrap','truck','block','flail','flex','wings']);
const stageOf=(th,age)=>{ let i=0; while(i<th.length&&age>=th[i]) i++; return i; };
const HOLD=new Set(['ballUp','point','helpUp','highFive','slip','catch','catchLow','reach','leap','throw','dive','tiptoe','oneHand','basket','backShoulder','cradle','slide','juggle','tdFall','celebrate','spike','dance','bow','sky','flex','wings','cross','scuba','mgun','griddy','bowArrow','spinFlex','sprinkler'].concat(window.PARTY?PARTY.HOLDS:[]));
/* (12-08) FIRST-DOWN CELEBRATIONS: on two first downs of 10 yards or more in three (user 12-08), the man who moved the
   chains puts on a show instead of the point. The play lab can ask for every one, none, or one in particular (LAB.cele, LAB.dance). */
const FDC=['scuba','mgun','griddy','bowArrow','spinFlex','sprinkler'], FDN=FDC.concat(window.PARTY?PARTY.FIRST:[]), FDCS=new Set(FDN.concat(window.PARTY?PARTY.TDS.concat(PARTY.PUT):[])), SPIN8=['down','downRight','right','upRight','up','upLeft','left','downLeft'];
function fdPick(){ const L=window.LAB, ch=L&&L.cele==='all'?1:L&&L.cele==='off'?0:.67; if(Math.random()>=ch) return null;
  const F=window.PARTY&&PARTY.firsts?PARTY.firsts(FDN):FDN;   /* (12-30) not one of the last four he saw: the list is shorter, the dice are thrown as often as before */
  return L&&FDCS.has(L.dance)?L.dance:F[Math.floor(Math.random()*F.length)]; }
/* (12-08) a touchdown: one of twelve, each as likely as the next (user 12-08): the old five, the six dances, or the high
   five (12-23: eighteen, with six from v6-party.js that need the right moment, and never the same one twice in a game), when a teammate runs over for it. A return has no teammate handy, so no high five there. The play lab can ask for
   one in particular, always a dance, or only the old five. */
const TDC=['celebrate','spike','dance','bow','sky'], TDALL=TDC.concat(FDC,window.PARTY?PARTY.TDS:[],['highFive']);
/* (user 12-10) a man celebrating is drawn in front of everyone, so a pile or a teammate never hides it */
const CELS=new Set(TDALL.concat(['flex','wings','cross','point'],window.PARTY?PARTY.SHOW:[]));
function tdPick(noFive){ const L=window.LAB, r=window.PARTY?PARTY.fresh:a=>a[Math.floor(Math.random()*a.length)], pick=L&&TDALL.includes(L.dance)?L.dance:null;
  if(L&&L.cele==='off') return r(TDC); if(pick&&!(noFive&&pick==='highFive')) return pick; if(L&&L.cele==='all') return r(FDC);
  return r(noFive?TDALL.slice(0,-1):TDALL); }
const fdLen=k=>{ const q=window.FLUID3&&FLUID3.SEQ[k]; return (q?q.s.len:2.2)+.05; };
/* the states a man catches the ball in: the ball is drawn at his hands */
const CATCHING=new Set(['catch','catchLow','reach','oneHand','oneHandX','tiptoe','leap','basket','backShoulder','cradle','slide','juggle','tdFall']);
const LYING=new Set(['down','downB','dive','fallF','fallB','slip']);
const HEADTOP=33;   /* the top of a standing man's helmet over his feet, in units of SC */
const TIERC={legend:'#2F86EB',gold:'#F0CE26',silver:'#C9CED6',bronze:'#C08552'};
/* (12-10) a tag's plate, baked once per tag, colour and size: the icon (tag-icons.mjs, as window.TAG_ICONS) in the cards' dark on
     the tier colour, corners stepped like the card's. Null until its picture has loaded; the next frame has it. */
const TAGP={};
const tagLook=w=>{ if(!w||w.id==null) return null; if(typeof POOL==='undefined'||!POOL) return null; const q=POOL.find(x=>String(x.id)===String(w.id)&&String(x.season)===String(w.season)&&x.pos===w.pos); return q&&q.tag||null; };
/* a man's tag on the field: Gabe's star wherever he plays (12-11), else his own, looked up when a saved team lost it */
const tagOf=w=>!w?null:(typeof isPurp==='function'&&isPurp(w))?'Gabe':(w.tag||tagLook(w)||null);
function tagPlate(tag,col,px,inv){ const k=tag+'|'+col+'|'+px+(inv?'|i':''), e=TAGP[k]; if(e) return e.cv; const body=window.TAG_ICONS&&TAG_ICONS[tag]; if(!body) return null;
    const o=TAGP[k]={cv:null}, im=new Image();
    im.onload=()=>{ const dp=Math.min(2,devicePixelRatio||1), d=Math.max(8,Math.round(px*dp)), n=Math.max(1,Math.round(dp)), c=document.createElement('canvas'); c.width=c.height=d; const x=c.getContext('2d',{willReadFrequently:true});   /* off the graphics chip, so a graphics reset can't wipe it (12-13) */
      x.fillStyle=col; x.fillRect(n,0,d-2*n,d); x.fillRect(0,n,d,d-2*n); if(inv){ x.fillStyle='#0E1013'; x.fillRect(2*n,n,d-4*n,d-2*n); x.fillRect(n,2*n,d-2*n,d-4*n); } const pad=Math.round(d*(inv?.2:.15)); x.drawImage(im,pad,pad,d-2*pad,d-2*pad); o.cv=c; };
    im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="'+(inv?col:'#0E1013')+'" stroke="'+(inv?col:'#0E1013')+'" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>');
    return null; }
/* where his chest is, in sprite units from his feet, when the sprite is turned for a fall or lying down (facing right) */
function ballSpot(st,fr){ const rot=(th,tx,ty)=>{ const c=Math.cos(th), s=Math.sin(th); return [6*c+60*s+tx, 6*s-60*c+ty]; }; let q=null;
  if(st==='fallF'){ const k=Math.min(2,fr|0); q=rot([.35,.8,1.2][k],-[8,24,40][k],0); }
  else if(st==='fallB'||st==='slip'){ const k=Math.min(2,fr|0); q=rot(-[.3,.7,1.1][k],[8,24,40][k],0); }
  else if(st==='down') q=rot(Math.PI/2,-46,-6); else if(st==='downB') q=rot(-Math.PI/2,44,-6); else if(st==='dive') q=rot(1.15,-34,-16);
  return q?[q[0],-q[1]]:null; }
/* ═══ NEW KINDS OF PLAYERS (12-23; since 12-24 the ones in KINDS.ON are on for everybody. On a test page ?kinds=off, all, or any of ?kinds=eyes,stiff,after,edge,shadow,char) ═══
   Real numbers no card uses yet (build-kinds.mjs -> kinds.json). A SKILL sits beside a card's own four ratings and changes none of them: a man has it or he does not (about one in eight at his position, whatever his
   overall, at most one each), and a man without one plays exactly as he does now. It shows as a dark plate beside his kind of player.
     kEyes   a quarterback who looks a safety off: hold on one man, slide to a man on the other side, and the safety between them has taken a step the wrong way
     kStiff  a back who holds off a tackler coming from beside or behind him (Power is the man in front, Elusiveness the cut)
     kAfter  a receiver who is off the moment he has it: turns upfield without slowing, slips the first man, and is hard to bring down in the open
     kEdge   a receiver who owns the sideline: led out to the chalk, he keeps his feet in where nobody else can reach it, and goes out right there
     kShadow a great corner lines up on your better receiver, whichever side he is on
     kChar   a defense with a character: heat (blitzes), nofly (presses), umbrella (two deep, nothing over the top), hawks (jump the ball), wall (a man down in the box) */
const KINDS={ p:{}, d:{}, got:null, KEYS:{eyes:'kEyes',stiff:'kStiff',after:'kAfter',edge:'kEdge',shadow:'kShadow',char:'kChar'},
  /* what is on. Off: kEyes (it cost his own team sacks and touchdowns in the measured games), kAfter (the After the catch rating does that job), and since 12-24
     kStiff and kEdge (user: "We can save it, but I don't think I want that in the game right now"; he likes the defenses' styles). Off means no name on a card, none on the field
     and no effect; all of it is kept, and ?kinds=stiff,edge tries them on a test page */
  ON:{kShadow:1,kChar:1}, on(k){ const v=window.LAB&&LAB[k]; return v!=null?v:KINDS.ON[k]||0; },
  load(){ return KINDS.got||(KINDS.got=fetch('kinds.json').then(r=>r.json()).then(q=>{ KINDS.p=q.p||{}; KINDS.d=q.d||{}; if(window.TAG_ICONS) Object.assign(TAG_ICONS,KINDS.ICON); return true; }).catch(()=>false)); },
  num(w,k){ const q=w&&KINDS.p[w.id+'-'+w.season]; return q&&q[k]||0; },
  of(d){ return d&&(KINDS.d[d.id+'-'+d.season]||KINDS.d[String(d.id).replace(/^d(?=-?\d)/,'')])||null; },   /* the list's own entry (-16017, 2022), or the card somebody drafted (d-16017-2022) */
  skill(w){ const q=w&&KINDS.p[w.id+'-'+w.season]; return q&&q.s||null; },
  tag(w){ if(w&&w.pos==='D/ST'){ const q=KINDS.on('kChar')&&!w.tag&&KINDS.of(w); return q?KINDS.TAG[q]:null; } const k=KINDS.skill(w); return k&&KINDS.on(k)?KINDS.NAME[k]:null; }, NAME:{kEyes:'Puppet Master',kStiff:'Stiff Arm',kAfter:'YAC Monster',kEdge:'Toe Tapper'},
  /* what each character calls more and less of (callCoverage's own weights, times these). (12-24) Weighed so that the mix is worth the same as today's: from 7,934 plays, a touchdown is likelier than the average against
     cover3, cover4, tampa2 and the fire zone and less likely against man, two-man and the spy. No-Fly Zone pays for its man coverage with nobody deep (cover0) more often */
  LEAN:{heat:{blitz:2.4,cover0:1.4,firezone:1.7,man:1.15},nofly:{man:1.6,c2man:.8,bracket:1.4,cover0:2,cover2:.5,tampa2:.8,cover3:.75,cover4:.75,cover6:.6},umbrella:{cover2:1.9,cover4:1.9,cover6:1.9,tampa2:1.5,man:.3,blitz:.3,cover0:.2,cover3:.5,firezone:.4,spy:.6},
    hawks:{cover3:1.3,cover2:1.3,tampa2:1.4,match:1.3,man:.8},wall:{cover3:1.3,man:1.1,cover2:.8,cover4:.85,cover6:.85,tampa2:.8}},
  TAG:{heat:'Heat',nofly:'No-Fly Zone',umbrella:'Umbrella',hawks:'Ball Hawks',wall:'Brick Wall',lock:'Lockdown'},
  ICON:{'Puppet Master':'<path fill="none" stroke-width="2.6" d="M1.8 12S5.4 5.4 12 5.4 22.2 12 22.2 12 18.6 18.6 12 18.6 1.8 12 1.8 12z"/><circle stroke="none" cx="12" cy="12" r="3.7"/>','YAC Monster':'<path fill="none" stroke-width="3.8" d="M4 4.6 11.4 12 4 19.4M12.6 4.6 20 12l-7.4 7.4"/>',
    'Stiff Arm':'<path stroke="none" d="M7.2 12V5a1.45 1.45 0 0 1 2.9 0v5.6h.5V3.2a1.45 1.45 0 0 1 2.9 0v7.4h.5V4.4a1.45 1.45 0 0 1 2.9 0v7h.5V7.6a1.45 1.45 0 0 1 2.9 0v7.2c0 4.6-3 7.8-7.4 7.8-3.2 0-5.1-1.5-6.6-4.2l-2.9-5c-.5-.9-.2-1.8.5-2.2.8-.4 1.6-.2 2.1.5z"/>',
    'Toe Tapper':'<path stroke="none" d="M4 3.6h5.4l1.6 4.8 7.2 2.5c1.8.7 2.8 1.8 2.8 3.5V16H4z"/><path fill="none" stroke-width="2.8" d="M2 20.6h20"/>',
    Heat:'<path stroke="none" d="M13.8 1.4 3.8 13.8h6.6L8.2 22.6 20.4 9.4h-7.6z"/>','No-Fly Zone':'<circle fill="none" cx="12" cy="12" r="8.8" stroke-width="2.8"/><path fill="none" stroke-width="2.8" d="M6 6l12 12"/>',
    Umbrella:'<path stroke="none" d="M12 2.4a9.8 9.8 0 0 1 9.8 9.8H2.2A9.8 9.8 0 0 1 12 2.4z"/><path fill="none" stroke-width="2.6" d="M12 12v6.8a2.5 2.5 0 0 0 5 0"/>',
    'Ball Hawks':'<path stroke="none" d="M12 9.2C9.6 5 5.6 3.4 1.4 3.8c2.2 1.2 3.4 2.6 4 4.4-1.6-.4-2.8-.2-4 .4 3 1 4.6 3.4 6.6 5.8 1 1.2 2 2 2.6 2.4L9.2 21h5.6l-1.4-4.2c.6-.4 1.6-1.2 2.6-2.4 2-2.4 3.6-4.8 6.6-5.8-1.2-.6-2.4-.8-4-.4.6-1.8 1.8-3.2 4-4.4-4.2-.4-8.2 1.2-10.6 5.4z"/>',
    'Brick Wall':'<path stroke="none" d="M2 3.8h9v4.7H2zM13 3.8h9v4.7h-9zM2 10.1h4.4v4.7H2zM8.4 10.1h7.2v4.7H8.4zM17.6 10.1H22v4.7h-4.4zM2 16.4h9v4.7H2zM13 16.4h9v4.7h-9z"/>',
    Lockdown:'<path stroke="none" fill-rule="evenodd" d="M6.5 11h11A2.5 2.5 0 0 1 20 13.5v6a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5v-6A2.5 2.5 0 0 1 6.5 11zM12 14.2a1.8 1.8 0 0 0-1 3.3v2.1h2v-2.1a1.8 1.8 0 0 0-1-3.3z"/><path fill="none" stroke-width="2.8" d="M7.7 11V7a4.3 4.3 0 0 1 8.6 0v4"/>'},
  /* on a test page: each such defense's card carries its kind, as a player's does */
  dress(){ const t0=Date.now(), h=setInterval(()=>{ if(Date.now()-t0>20000) return clearInterval(h); if(typeof DEFS==='undefined'||!DEFS||!DEFS.length||!window.TAG_ICONS) return; clearInterval(h); if(window.TAG_ICONS) Object.assign(TAG_ICONS,KINDS.ICON); if(KINDS.on('kChar')) DEFS.forEach(d=>{ const k=KINDS.of(d); if(k) d.tag=KINDS.TAG[k]; });
    ['cardHTML','tcHTML'].forEach(f=>{ const g=window[f]; if(typeof g!=='function'||g.kinds) return; window[f]=function(p){ const h=g.apply(this,arguments), t=KINDS.tag(p); return !t||!window.TAG_ICONS||!TAG_ICONS[t]?h:h.replace(/<\/div>(\s*<div class="nc-nm">)/,'<div class="nc-tag" style="bottom:'+(p.tag?25:6)+'px'+(p.pos==='D/ST'?'':';background:#0E1013;color:var(--tc);box-shadow:inset 0 0 0 1px var(--tc)')+'">'+cardTag(t)+'<b>'+t+'</b></div></div>$1'); }; window[f].kinds=true; }); },150); } };
{ const q=typeof location!=='undefined'&&/^($|localhost|127\.|10\.|192\.168\.)/.test(location.hostname||'')&&(String(location.search).match(/[?&]kinds=([a-z,]+)/)||[])[1];   /* (12-24) on a test copy only, never on the league's own address */
   if(q){ KINDS.ON={}; (q==='all'?Object.keys(KINDS.KEYS):q.split(',')).forEach(k=>{ if(KINDS.KEYS[k]) KINDS.ON[KINDS.KEYS[k]]=1; }); } if(typeof location!=='undefined'&&Object.keys(KINDS.ON).length) KINDS.load().then(KINDS.dress); }
function makeGame(){
  const cv=$('#fld'), ctx=cv.getContext('2d'); let W=0,H=0,K=0, HV=0, SH=0, SHK=''; let DPR=Math.min(2,devicePixelRatio||1); const DPR0=DPR;   /* (12-25) coarser on a phone that can't keep up (v6-pace.js) */
  let VIEW=30, SC=1.2; const SIDE=26.65, HASH=6.67, OLG=82; let BF=0, FC=0; const EDGE=5;   /* (12-23) how many yards past the sideline the camera may show around a man with the ball (it was 2): the bench and the sticks are there now */
  let D={r:82,n:'Defense',season:''};
  const pickS=(pos,lo,hi,skip)=>POOL.find(p=>p.pos===pos&&p.r>=lo&&p.r<=hi&&p.id!==skip)||POOL.find(p=>p.pos===pos);
  const w1=pickS('WR',88,95); const SAMPLE=[pickS('QB',84,90),pickS('RB',82,90),w1,pickS('WR',76,87,w1.id),pickS('TE',72,82)];
  let roster=null; const who=i=>(roster&&roster[i])||SAMPLE[i];
  let STA=[100,100,100,100,100], STA_ON=true, HURT_ON=true;   /* stamina is off in every head-to-head game (tournaments 12-01, all h2h 12-09): no wear, no bars; no injuries in tournaments (user 12-07, from then on) or in any head-to-head game (user 12-18) */
  /* WEAR AND INJURY. Every time one of your five is brought down he loses stamina: a big hit most, a sling or a gang
     tackle more than a plain tackle, a shoestring trip least. And every hit carries a small chance he's hurt, which grows
     as his stamina falls: about four times as likely when he's spent as when he's fresh.
     (12-24, user: "their stamina runs out so quickly") A hit takes three tenths less than it did, and only a hit takes anything: every play used to cost all five men .28, touched
     or not, which was half a week's rest. What comes back between weeks is in v6-season.js (rested). */
  const WEAR={hit:8,sling:4.8,tackle:2.45,wrap:2.45,shoe:1.8,drag:1.8,truck:1.5,stiff:1}, HURT={hit:.02,sling:.011,tackle:.007,wrap:.0055,shoe:.0045,drag:.0045,truck:.003,stiff:.0018};
  /* a back is built to take it: he wears 45% slower and gets hurt 20% less often than a receiver (user 12-05: 10% slower wore them out) */
  function wear(c,kind,gang){ const i=c.ri, s0=STA_ON?STA[i]:100, tough=c.pos==='RB'; if(STA_ON) STA[i]=Math.max(0,s0-((WEAR[kind]||4)*(.75+Math.random()*.5)+(gang?1.4:0))*(tough?.55:1));
    if(HURT_ON&&!S.injury&&Math.random()<(HURT[kind]||.004)*(1+3*Math.pow(1-s0/100,1.5))*(gang?1.3:1)*(tough?.8:1)){ S.injury={ri:i,big:kind==='hit'||kind==='sling'}; pop('Hurt','#D9325E',c); } }
  const S={phase:'pre',call:'slants',kind:'pass',hand:{pass:['slants','verts','mesh','smash'],run:['inside','outside','powerR','draw']},look:'cover2',t:0,P:[],ball:null,carrier:null,cam:{x:0,y:4},eng:[],cut:null,yd:25,down:1,togo:10,goal:75,fourth:false,on:false};
  /* THE FIELD KEEPS ITS HEIGHT (12-23): it runs to the bottom of the screen and is sized once. The plays lie over its lower
     part (#ctrl) and slide away at the snap, and the grass is already there. The camera hangs from 71% of what shows above
     the plays (HV), whether they are up or not, so nobody moves when they go; a kick, a return and a film with no plays
     under it have the whole field, as before. SH: how tall the row of plays is, measured once for each size of the screen */
  const CTL=$('#ctrl'), LVB=$('#lvb');
  const fit=()=>{ HV=H-(FP||S.kick||S.ret||!CTL||!CTL.style||CTL.style.display==='none'?0:SH); };
  function size(){ const r=cv.getBoundingClientRect(); if(!r.width) return; W=r.width; H=r.height; K=W/VIEW; cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR); ctx.setTransform(DPR,0,0,DPR,0,0); fit(); }
  const toS=(x,y)=>[W/2+(x-S.cam.x)*K, HV*.71-(y-S.cam.y)*K];
  const toY=(px,py)=>({x:(px-W/2)/K+S.cam.x, y:(HV*.71-py)/K+S.cam.y});
  const mk=(side,pos,num,r,x,y,vmax,acc)=>({side,pos,num,r,x,y,vx:0,vy:0,vmax,acc,state:'stance',facing:side==='o'?'up':'down',ph:0,at:0,down:false,role:null});
  const spd=(base,r)=>base+(r-80)/40*1.0;
  /* a player's attribute as 0 to 1 (55 is 0, 99 is 1); without one, his overall stands in */
  const A=(p,i)=>p&&p.a&&p.a[i]!=null?clamp((p.a[i]-55)/44,0,1):clamp(((p&&p.r)||80)-60,0,39)/39;
  /* which attribute is which, by position */
  const HANDS={RB:3,WR:2,TE:1}, CONT={WR:3,TE:TE_AFTER?1:3}, RB_JUMP=clamp((60-55)/44,0,1);   /* a back's Hands is his Receiving (12-10) */
  /* (12-11, user: "for players with over a 90 in certain skills, we need to make a suite of spectacular plays ... they should
     have real game effects too ... almost a perk") SPECTACULAR PLAYS. Only a man 90 or better at the skill can make one, and
     the better he is the more often (lo at 90 up to hi at 99). A back: elusiveness (Broke his ankles, Flying hurdle), power
     (Steamrolled). A QB with the ball in his hands running: his legs (Broke his ankles, Flying hurdle). A QB throwing: arm
     (Rocket, on a zip), accuracy (Laser), escape (Houdini). A receiver: hands (Full extension), contested (Snatched it). Each
     one has something more on top (specAfter, houdini, fxFree). Spun out of it and Planted him are gone (user 12-11: they
     looked just like the plain spin and stiff arm).
     (12-11, user: "I don't think I should be adding to the percentages of any of these ... the spectacular plays can be a
     part of the receiver's 50%" and "not more than 10% any given time"; raised to 20% 12-12) A SHARE OF THE WIN, NEVER ON TOP OF IT: the roll is
     the same as anyone's; when he wins it the way the play is made for (a juke, a hurdle, a truck, a diving catch, a
     contested catch, an escape), that win is the spectacular one a share of the time (lo at 90 to hi at 99), and never more
     than SPEC_CAP of all the ways that moment can go (specShares, arrive, the sack). Rocket and Laser are throws, not wins:
     a Rocket one throw in 25 at 90 to one in 10 at 99. The Laser is the one that adds (user 12-11): if his man can reach
     it he catches it, every time, so it is 3% at 90 to 7.5% at 99. */
  /* (user 12-12) EVERY BALL CARRIER'S ELUSIVENESS AND POWER COME FROM HIS OWN FOUR RATINGS (no fifth, hidden one): a back his
     Elusiveness and Power; a QB his Escape for jukes and hurdles, and a flat low power (64) when he lowers his shoulder; a receiver
     his Route running, and half his Contested for power (the big bodies); a tight end half his Speed, and
     his After catch for power, a 77's at the least (12-23; with TE_AFTER off the higher of his Blocking or Contested). Elusiveness is a juke's odds (99 v 99 a coin flip at every spot), the hurdle and the spin; power is the
     truck, the stiff arm and the fall forward. Before, a receiver had half his Route running, a QB half his Legs, a tight end a
     flat 66 and 70% of his Contested for power, and the stiff arm was luck. */
  const elOf=c=>!c?.25:c.pos==='RB'?A(c,1):c.pos==='QB'?A(c,3):c.pos==='WR'?A(c,1):c.pos==='TE'?A(c,2)*.5:.25,
    pwOf=c=>!c?0:c.pos==='RB'?A(c,2):c.pos==='TE'?(TE_AFTER?Math.max(.5,A(c,3)):Math.max(A(c,0),A(c,3))):c.pos==='WR'?A(c,3)*.5:0,
    ptOf=c=>c&&c.pos==='QB'?.2:pwOf(c);   /* power when he lowers his shoulder: the QB's flat 64 */
  const SPEC_HAND=35, SPECI={elu:{RB:1,QB:3},pow:{RB:2},hands:HANDS,cont:CONT,arm:{QB:0},acc:{QB:1},esc:{QB:3}}, SPEC_COL='#FFC83D', SPEC_CAP=.2;   /* (user 12-12) 20%, was 10%: Rocket and Laser together, and each of the others */
  const specV=(p,k)=>{ const i=p&&p.side==='o'?SPECI[k][p.pos]:null, v=i!=null&&p.a?p.a[i]:0; return v>=90?v:0; };
  const specP=(p,k,lo,hi)=>{ const v=specV(p,k); return v?lo+(hi-lo)*Math.min(1,(v-90)/9):0; };
  /* HOW MUCH A DEFENDER'S STAT SWINGS A PLAY: pulled in toward the middle (ASP), so a great defender is hard to beat but
     not a wall. Dn is a stat on 0-1, Eg his edge above 84 in it, erR how a stat plays on the rating scale (counts .4 a
     point: 68 plays as 81, 99 as 93). stat() is an offensive player's stat (his overall only if he has none). */
  const ASP=.35;
  const erR=r=>81+((r||80)-68)*.4;
  const stat=(p,k)=>p&&p.a&&p.a[k]!=null?p.a[k]:((p&&p.r)||80);
  /* EVERY DEFENDER HAS FOUR STATS FOR HIS POSITION, like the offense:
       DL  pass rush, run stop, tackling, speed       LB  run stop, coverage, tackling, speed
       DB  coverage, ball hawk, tackling, speed       (the two corners and two safeties are all DBs)
     His overall is the weighted average of his four (DW). The defense's card adds them up: pass rush is the line's average pass rush,
     coverage the backers' and backs' average coverage, run stop the line's and backers' average run stop, ball hawk the
     backs' average ball hawk, and the overall the average of the ten overalls. Every play reads only stats. */
  const DBSET=['cov','hawk','tkl','spd'], DSET={DL:['rush','stop','tkl','spd'],LB:['stop','cov','tkl','spd'],CB:DBSET,S:DBSET}, DLABP={DL:'DL',LB:'LB',CB:'DB',S:'DB'};
  const TEAMK=['rush','cov','stop','hawk'], DLAB={rush:'Rush',cov:'Cov',stop:'Stop',hawk:'Hawk',tkl:'Tkl',spd:'Spd'};
  const ds=(p,k)=>p&&p.s&&p.s[k]!=null?p.s[k]:((p&&p.r)||80);
  const Dn=(p,k)=>.5+(clamp((ds(p,k)-55)/44,0,1)-.5)*ASP;
  const Eg=(p,k)=>clamp((ds(p,k)-84)/15,0,1);
  const Df=(p,k)=>clamp((ds(p,k)-55)/44,0,1);
  /* (12-11) A TACKLE TRY, FROM REAL FOOTBALL: how often a man of each tackling rating brings the carrier down, set so the
     game's missed-tackle rate at each rating matches the real starters ranked there (PFR missed tackles 2022-26: a 60 misses
     about 14 tries in 100, a 70 about 10, an 80 about 8, a 90 about 6). The carrier's elusiveness takes it from there. */
  const TKT=[[40,.80],[60,.885],[70,.925],[80,.952],[90,.975],[99,.995]];
  const tkT=r=>{ r=clamp(r,40,99); for(let i=1;i<TKT.length;i++) if(r<=TKT[i][0]){ const [a,x]=TKT[i-1],[b,y]=TKT[i]; return x+(y-x)*(r-a)/(b-a); } return TKT[TKT.length-1][1]; };
  const tkOk=(p,el)=>clamp(tkT(ds(p,'tkl'))+.035-el*.07,.3,.99);
  /* A JUKE'S EDGE: his elusiveness's bite out of a tackle. (user 12-13: "we might need to lower the % chances on jukes") three
     quarters of what it was: 99 v 99 about 38% (was a coin flip), 80 v 80 27% (was 33%). The truck keeps its own (.05+p*.429). */
  const JUKE=el=>(.05+el*.429)*.75;
  /* a lineman with no ball hawk gets his hands on it with his rush; a backer with his coverage */
  const hawkOf=p=>p&&p.s&&p.s.hawk!=null?'hawk':p&&p.pos==='DL'?'rush':'cov';
  /* THE TEN MEN. Made once per defense from its real season and never changed. Who is best comes from what the defense
     was good at (pass rush to the line, coverage to the backs); a great or a poor defense has less room either side, so a
     99 is ten 99s. They're built so their stats add up exactly to the card. */
  const MEN=new Map(), DSP=[12,10,8,4,2,0,-2,-6,-10,-14], TKL={DL:3,LB:3,CB:-2,S:-2};
  const LEAN={DL:t=>t[0]*.55+t[2]*.45,LB:t=>t[2]*.55+t[1]*.45,CB:t=>t[1]*.7+t[3]*.3,S:t=>t[1]*.7+t[3]*.3};
  /* whole numbers inside lo..hi, as near the wanted values as can be, that average exactly to the target */
  function fitAvg(vals,target,lo,hi){ const v=vals.map(x=>clamp(Math.round(x),lo,hi)), want=Math.round(target)*v.length;
    for(let g=0;g<400;g++){ const d=want-v.reduce((a,b)=>a+b,0); if(!d) break; const s=Math.sign(d); let bi=-1, bv=-1e9;
      v.forEach((x,i)=>{ if(s>0?x>=hi:x<=lo) return; const pull=(vals[i]-x)*s; if(pull>bv){ bv=pull; bi=i; } }); if(bi<0) break; v[bi]+=s; }
    return v; }
  function menOf(d){ d=d||{}; const R=Math.round(d.r||80), ta=(d.a||[R,R,R,R]).map(Number), key=[d.id,d.n,d.season,R,ta.join('.')].join('|');
    if(MEN.has(key)) return MEN.get(key);
    /* (12-10, user: "yes build them") THE REAL TEN (build-defenders.mjs -> defmen.json): the four linemen, two backers, two
       corners and two safeties who played the most snaps for this defense that season. Their real seasons decide who the
       stars are and what each man is best at; their overalls are set to average exactly to the card's overall (a great or a
       poor defense has less room either side, like the made-up ten below), and each has the offense cards' shape: his best
       is his overall, his other two trail it. Tackling has to beat his others by a clear margin to be his best (the
       missed-tackle numbers are thin). Speed is his real 40. The card itself is unchanged. A defense with no real ten
       (none today) gets the made-up ten. */
    /* (user 12-11) CORNERS AND SAFETIES RUN 92 TO 96: the slowest is brought up to 92 (90 at first, raised the same day),
       the fastest down to 96 (the fastest offense card's speed; Gabe too since 12-18). Everyone between keeps his real 40.
       Tested over 12,000 plays: fewer breakaways and long touchdowns, a touch fewer yards a play. */
    const DB_SPD=(pos,v)=>(pos==='CB'||pos==='S')?clamp(v,92,96):v;
    const rid=(String(d.id).match(/^d(-?\d+)-\d{4}$/)||[])[1]||String(d.id), RM=typeof window!=='undefined'&&window.DMEN&&window.DMEN[rid+'-'+d.season];   /* a card's id is d<id>-<season> */
    if(RM&&RM.length===10){ const w=clamp(Math.min((99-R)/12,(R-62)/14),0,1), mo=RM.reduce((a,m)=>a+m.o,0)/10, ovr=fitAvg(RM.map(m=>R+clamp((m.o-mo)*.7,-14,12)*w),R,62,99), U={DL:[],LB:[],CB:[],S:[]};
      RM.forEach((m,i)=>{ const pos=m.p, O=ovr[i], g=GAPS[clamp(O,68,99)-68], lv=k=>m.s[k]-(k==='tkl'?8:0), ks=Object.keys(m.s).sort((a,b)=>lv(b)-lv(a)), s={};
        s[ks[0]]=O; s[ks[1]]=clamp(Math.round(O-g[0]),40,99); s[ks[2]]=clamp(Math.round(O-g[1]),40,99); s.spd=DB_SPD(pos,clamp(Math.round(m.spd),40,99));
        U[pos].push({pos,lab:DLABP[pos],r:O,k:DSET[pos],s,name:m.n}); });
      MEN.set(key,U); return U; }
    const seed=typeof d.id==='number'?Math.abs(d.id):[...String(d.id||d.n||7)].reduce((h,c)=>(h*31+c.charCodeAt(0))%99991,7);
    const step=i=>{ const x=Math.sin((seed%9973+1)*12.9898+i*78.233)*43758.5453; return Math.round((x-Math.floor(x))*6)-3; };
    let n=0; const men=[['DL',4],['LB',2],['CB',2],['S',2]].flatMap(([pos,c])=>Array.from({length:c},()=>({pos,v:LEAN[pos](ta)+step(n),j:n++,s:{}})));
    const w=clamp(Math.min((99-R)/12,(R-62)/14),0,1), off=DSP.map(o=>o*w), mo=off.reduce((a,b)=>a+b,0)/off.length;
    [...men].sort((x,y)=>y.v-x.v).forEach((m,i)=>m.off=off[i]-mo);
    const ovr=fitAvg(men.map(m=>R+m.off),R,62,99); men.forEach((m,i)=>m.want=ovr[i]);
    /* the card's four: each man who has one sits near his own level, shifted so the group averages to the card exactly */
    TEAMK.forEach((k,ki)=>{ const G=men.filter(m=>DSET[m.pos].includes(k)), raw=G.map(m=>m.want+(ta[ki]-R)+step(20+m.j*4+ki)), mean=raw.reduce((a,b)=>a+b,0)/raw.length;
      fitAvg(raw.map(x=>x-mean+ta[ki]),ta[ki],40,99).forEach((v,i)=>G[i].s[k]=v); });
    /* speed on the scale everyone shares: near his own level for a man at his position, then put on that scale (a
       lineman's is low because linemen are slow), tackling near his own level; then the team's tackling and speed are nudged
       a point at a time until the ten weighted overalls average exactly to the card. */
    const W=m=>DW[DLABP[m.pos]], wsum=m=>DSET[m.pos].reduce((a,k)=>a+W(m)[k]*m.s[k],0), ov=m=>Math.round(wsum(m));

    const dbSpd=m=>{ const f=clamp((m.want-70)/25,0,1), c=80+12*f, hw=5+2*f, u=step(60+m.j)/3; m.lo=Math.round(c-hw); m.hi=Math.round(clamp(c+hw,40,99)); return Math.round(clamp(c+u*hw,40,99)); };
    men.forEach(m=>{ const B=SPD_BASE[DLABP[m.pos]], lift=m.pos==='LB'?Math.max(0,84-R)*.6:0, rel=clamp(m.want-TKL[m.pos]/2+step(60+m.j)+lift,40,99); m.s.spd=(m.pos==='CB'||m.pos==='S')?dbSpd(m):toU(B[0]+clamp((rel-55)/44,0,1)*B[1]);
      m.s.tkl=clamp(Math.round(m.want+TKL[m.pos]/2+step(70+m.j)),40,99); m.s0={tkl:m.s.tkl,spd:m.s.spd}; });
    /* and the ten overalls average exactly to the card's overall */
    for(let g=0;g<3000;g++){ const dif=men.length*R-men.reduce((a,m)=>a+ov(m),0); if(!dif) break; const sg=Math.sign(dif); let best=null, bk=null, bd=1e9;
      men.forEach(m=>['tkl','spd'].forEach(k=>{ if(k==='spd'&&(m.pos==='CB'||m.pos==='S')&&(sg>0?m.s.spd>=m.hi:m.s.spd<=m.lo)) return; if(sg>0?m.s[k]>=99:m.s[k]<=40) return; const t=wsum(m), need=sg>0?(ov(m)+.5)-t:t-(ov(m)-.5)+1e-9, steps=W(m)[k]?need/W(m)[k]+Math.abs(m.s[k]+sg-m.s0[k])*.6:Infinity;   /* spread the nudges: the man nearest a whole number, not the same man again and again */ if(steps<bd){ bd=steps; best=m; bk=k; } }));
      if(!best) break; best.s[bk]+=sg; }
    /* (12-10, decided B) THE SAME SHAPE AS AN OFFENSE CARD: his best rating is his overall and his other two trail it the way
       an offense card's do at that overall; which one is best is where he leans (his tackling without the position's
       built-in lean). Speed goes on the real scale. The defense card itself is unchanged. */
    const lean=(m,k)=>k==='tkl'?m.s.tkl-TKL[m.pos]/2:m.s[k];
    men.forEach(m=>{ const ks=DSET[m.pos].filter(k=>k!=='spd').sort((a,b)=>lean(m,b)-lean(m,a)), O=clamp(Math.round(m.want),40,99), g=GAPS[clamp(O,68,99)-68];
      m.s[ks[0]]=O; m.s[ks[1]]=clamp(Math.round(O-g[0]),40,99); m.s[ks[2]]=clamp(Math.round(O-g[1]),40,99); m.s.spd=DB_SPD(m.pos,spdReal(m.pos,m.s.spd)); });
    const U={DL:[],LB:[],CB:[],S:[]}; men.forEach(m=>U[m.pos].push({pos:m.pos,lab:DLABP[m.pos],r:clamp(Math.round(m.want),40,99),k:DSET[m.pos],s:m.s}));
    men.forEach(m=>{ delete m.s0; delete m.lo; delete m.hi; }); MEN.set(key,U); return U; }
  /* THE DEFENSE YOU PLAY AGAINST plays a touch above its card (user 11-20, 'marginally better'): two points on its overall
     and each of its four, which reaches every man's speed, tackling, read and rush. The card shown stays what it is. */
  const DEF_EDGE=2;
  function units(){ if(!D) return menOf(D); const up=v=>Math.min(99,Math.round(Number(v)+DEF_EDGE)), base=menOf(D), hi=menOf(Object.assign({},D,{r:up(D.r||80),a:D.a?D.a.map(up):null})), U={};
    Object.keys(hi).forEach(k=>{ U[k]=Array.isArray(hi[k])?hi[k].map((m,i)=>Object.assign({},m,{s:Object.assign({},m.s,{spd:(base[k]&&base[k][i]?base[k][i].s.spd:m.s.spd)})})):hi[k]; });
    return U; }   /* same id, so the same men lead it; the ratings in the cache key keep it apart */
  /* ═══ LAB: THE RUN GAME, REBUILT (test build only) ═══
     BLOCKS ARE BATTLES: a series of rounds about four a second. Each round the defender wins or loses on his rating
     against the blocker's plus luck; a Legend wins more rounds than a Bronze, never all of them, and every round is
     rolled fresh. Rounds won by the blocker drive the defender off the spot, away from the hole; rounds won by the
     defender walk the blocker back, and enough of them get him off the block, after which he needs a beat to recover.
     A man blocked away from the hole works across the blocker's body to get back to it, which is slower.
     EACH PLAY BLOCKS ITS OWN WAY: zone, outside zone, power, counter, trap, iso, dive, toss and draw schemes.
     THE RUNNER: hold to wait behind the line while the holes light up, slide to one and let go to hit it; a tap ahead
     of him lowers the shoulder (better trucking odds for a beat), a tap beside him cuts. */
  function dfbPick(p,ref,pool){ const cur=p.dfb; if(cur&&!cur.down&&(cur.lockedBy===p||!cur.lockedBy)&&dist(cur,ref)<11) return cur;
    const taken=new Set(S.P.filter(q=>q!==p&&q.side==='o'&&q.dfb).map(q=>q.dfb));
    const c=pool.filter(d=>!d.down&&!(d.lockedBy&&d.lockedBy!==p)&&!(d.blocked&&!d.shed)&&!taken.has(d)&&dist(d,ref)<10).sort((a,b)=>(dist(a,p)+.6*dist(a,ref))-(dist(b,p)+.6*dist(b,ref)))[0];
    p.dfb=c||null; return p.dfb; }
  /* SCORING (user 12-14: "the scores of the games are going way up ... we need to find a way to make these like regular games").
     Real games averaged 3.7 points a drive (NFL about 2), 72% caught, 8.1 yds a throw, almost no sacks. A drive bot that plays
     like the best managers (jukes, a sharp QB, every play but motion) went 4.1 a drive before and 2.4-3.0 with this set:
     rushK   a pass rusher gets off his block twice as fast (runs unchanged)
     press   a rusher in the QB's face throws him off twice as much, less the better he escapes (80% less at 99 escape)
     (covK, backers and DBs 15% faster in coverage until the catch, came out the same day on the user's word: "we should remove that
      added coverage speed increase"; the bot scored the same without it, 2.5 a drive against 2.7)
     covAcc  backers and DBs covering someone turn and start a quarter quicker (half again until 12-24), until the catch (never a blitzer, spy or lineman)
     covRead they read a receiver's break three times as fast
     zoneDy  underneath zones sit 2 yds shallower (not on the goal line or in prevent)
     zoneBreak a zone man reacts to the throw in 40% of the time
     hitWide the hit as it arrives (a tackle on the spot, sometimes jarred loose) on outside throws too, not just over the middle:
             a quick throw against an off corner was caught 74% for 7.4 yds, 4.2 after the catch; with it 73% for 6.0, 2.7 after
     cbCush  (user: "still seeing outside corners play off a lot and give up free catches", then "make it 40%") a corner with a
             deep zone lines up 40% closer (7 yds off to 4.2) and keeps 40% less cushion on a quick route; never on the goal line
             or in prevent */
  /* PASSING EASED (12-24, the user: "I just think its harder to complete passes in general"; for every player alike, not a tier): the league's real games
     went from about 68% caught before 12-14 to about 55% since. Kept: the rush, the reads, the tighter zones, the closer corners. Eased: covAcc 1.5 to 1.25;
     driveK, a man breaking on the ball gets no second burst on top of it (1.5 to 1); reachB, a receiver reaches 0.1 yd further (1.375 to 1.475, plus his Hands
     as before); handsB, he holds on to a free ball a little more often (.9 plus Hands x .085 to .92 plus Hands x .065: 65 Hands 92 to 93%, 99 Hands 98.5% as before); a rusher in the QB's face throws him off less (pressK 2 to 1.6, pressEsc
     .8 to .9: about the same help for every QB). Tried and left: an easier rush (rushK 1.6) did nothing for the catches, only fewer sacks.
     Played like the league, 95% ranges: live against this, 172 games: caught 53.9 ±2.2 to 57.5 ±2.2, points a drive 2.92 ±.25 to 3.39 ±.26, picked 3.1 to 3.2, sacked 3.5 to 3.4; the best play 59.8 ±3.0 to 63.9 ±2.8 caught, 4.00 ±.41 to 4.08 ±.29 a drive. Quarterbacks by tier: Bronze 49 to 54, Silver 52 to 52, Gold 52 to 55, Legend 55 to 58 (each ±3 to 5) */
  /* AND TAKEN BACK (12-29, Bryan: "make it harder again, the changes we made made it too easy"): all six as they stood before 12-24 */
  const SCORE_SET={rushK:2,pressK:2,pressEsc:.8,covAcc:1.5,covRead:3,zoneDy:2,zoneBreak:.4,hitWide:1,cbCush:.6};
  const KNOB=(k,d)=>typeof window!=='undefined'&&window.LAB&&LAB[k]!=null?LAB[k]:SCORE_SET[k]!=null?SCORE_SET[k]:d;
  /* NEW KINDS (see KINDS): 0 for a man without the skill and whenever that try-out is off, else how strong it is on a scale where 77 is nothing and 99 is 1 (a card's skill plays at kSkillV, 95). In the lab kXV gives it to everyone at that strength and kXS keeps it to one spot */
  const kN=(k,n=1)=>{ if(window.LAB) LAB[k]=(LAB[k]||0)+n; };
  const kRaw=(p,k)=>{ if(!p||!KNOB(k,KINDS.ON[k]||0)) return 0; if(!KINDS.got) KINDS.load(); const s=KNOB(k+'S',null); if(s!=null&&p.slot!==s) return 0; return KNOB(k+'V',0)||(KINDS.skill(p.slot!=null?who(p.slot):p)===k?KNOB('kSkillV',95):0); };
  const kU=(p,k)=>{ const v=kRaw(p,k); return v>77?Math.min(1,(v-77)/22):0; };
  const kRun=c=>{ if(c!==S.catcher||!KNOB('kAfter',KINDS.ON.kAfter||0)) return 0; const v=kRaw(c,'kAfter'); return v>77?clamp((v-55)/44,0,1):0; };   /* his elusiveness with a catch in his hands */
  const elK=c=>Math.max(elOf(c),kRun(c));   /* (try-out kAfter) his Route running or, with a catch in his hands, his After the catch, whichever is higher */
  const kStyle=()=>{ const q=KNOB('kChar',KINDS.ON.kChar||0); if(!q) return null; if(!KINDS.got) KINDS.load(); return typeof q==='string'?q:KINDS.of(D); };
  const LAB_ON=()=>!(window.LAB&&LAB.newBlock===false), LAB_DIS=()=>!(window.LAB&&LAB.disguise===false), LAB_CTL=()=>!(window.LAB&&LAB.control===false);   /* on for everyone; the lab can switch each one off */
  const PULL_V=+(window.LAB&&LAB.pullV)||6.4;   /* a pulling lineman at full tilt */
  const BT_ROUND=.25, BT_STEP=.34, BT_SHED=-1.0, BT_PANCAKE=2.3;
  const btDef=d=>ds(d,d.pos==='DL'?'stop':(d.s&&d.s.stop!=null?'stop':'tkl'));   /* (12-11) his own number against the blocker's own (it was squeezed to .4 a point, so a 95 and a 60 run stopper won a round 57% and 48%) */
  const btBlk=o=>o.pos==='OL'?o.r:stat(o,{TE:0,RB:2,WR:3,QB:0}[o.pos]??0);
  /* the defender's chance to win one round: ratings set the odds, never the result */
  function btOdds(e){ return clamp(.5+(btDef(e.d)-btBlk(e.o))*.015+(e.dbl?-.15:0)+(e.seal?-.07-(e.o.pos==='TE'?(A(e.o,0)-.682)*KNOB('teSeal',.3):0):0)+(S.load&&S.runCall?KNOB('smFront',.15)*S.loadK:0),.2,.8); }   /* (12-16) expecting the run, they play their gaps and win more of these */
  function btTick(e,t){ if(e.next==null) e.next=t+BT_ROUND*(.5+Math.random()*.7); if(t<e.next) return; e.next=t+BT_ROUND*(.8+Math.random()*.4);
    const dw=Math.random()<btOdds(e); e.lev=(e.lev||0)+(dw?-1:1)*BT_STEP*(.8+Math.random()*.4);
    if(e.setUntil&&t<e.setUntil) e.lev=clamp(e.lev,-.85,.2);   /* a draw's pass set: they give ground on purpose, and hold */
    e.lev=clamp(e.lev,-1.6,2.6); if(window.LAB&&LAB.stat) LAB.stat(dw); }
  const SCHEME={inside:'zone',insideL:'zone',outside:'ozone',outsideL:'ozone',stretchR:'ozone',stretchL:'ozone',dive:'dive',powerR:'power',powerL:'power',
    counter:'counter',counterL:'counter',qbdraw:'draw',draw:'draw',tossR:'toss',tossL:'toss',sweepL:'toss',trap:'trap',cutback:'cutback',iso:'iso',leadR:'iso',
    sweepR:'toss',pitchL:'toss',drawL:'draw',offR:'power',qbKeep:'boot',sneak:'wedge',bounce:'bounce',bounceR:'bounce',duo:'duo',duoL:'duo',splitZ:'split',pinR:'pin',pinL:'pin',wham:'wham',reverse:'reverse',jfake:'zone'};
  Object.assign(SCHEME,{qbPower:'power',qbCounter:'counter',qbKeepL:'ozone',ylead:'tlead',yleadL:'tlead'});
  Object.assign(SCHEME,{pread:'pread',tossPush:'toss',pushsneak:'wedge',tossTE:'power',insertR:'insert'}); if(SW_CRACK) SCHEME.tossR=SCHEME.tossL='crack';
  const schemeOf=k=>SCHEME[k]||SCHEME[PLAYS[k]&&PLAYS[k].of]||(PLAYS[k]&&PLAYS[k].jet?'toss':'zone');   /* a flipped run blocks its original's scheme, the other way */
  /* where the play's path crosses the line */
  function holeX(PL){ const p=PL.path; for(let i=1;i<p.length;i++){ const [x0,y0]=p[i-1],[x1,y1]=p[i]; if(y0<=0&&y1>=0) return x0+(x1-x0)*(y1===y0?0:(0-y0)/(y1-y0)); } return p[p.length-1][0]; }
  /* the edge fixes that measured better are on by default (stretch/outside: tight end seals, tackle climbs; toss: back side tackle climbs; power: double the down block); the bounce one measured worse and stays off */
  const FXD={oz:1,toss:1,pw:1,bn:0}, FX=k=>!!((window.LAB&&LAB.fx)?LAB.fx[k]:FXD[k]);
  const inMan=(w,P)=>P.find(p=>p.side==='o'&&p.slot===(w==='WA'?2:3));   /* the receiver who comes in to block */
  function labScheme(PL,ols,DL,LB,TE,RB,CB,SF,P){
    const k=schemeOf(S.call), d=k==='cutback'?-(PL.dir||1):(PL.dir||1), hx=holeX(PL); S.holeX=hx; S.scheme=k;
    S.eng=[]; ols.forEach(o=>{ o.blocking=null; o.climb=null; o.role=null; o.pull=null; o.lostTo=null; o.refit=false; o.tx=o.x; o.ty=o.y; });
    DL.forEach(x=>{ x.blocked=false; x.shed=false; }); TE.climb=null; TE.blocking=null; TE.pull=null; TE.role='block';
    const O=i=>d>0?ols[i]:ols[4-i], Dl=i=>d>0?DL[i]:DL[3-i], Lb=i=>d>0?LB[i]:LB[1-i];   /* 0 is the back side, the top index the play side */
    const away=dl=>Math.sign(dl.x-hx)||d;
    const eng=(o,dl,push,o2,climbTo,setUntil)=>{ const e={o,d:dl,lev:0,ax0:dl.x+clamp(o.x-dl.x,-.45,.45),push:push==null?away(dl):push,seal:Math.sign(o.x-dl.x)===Math.sign(hx-dl.x)&&Math.abs(hx-dl.x)>.6};
      if(o2){ e.o2=o2; e.dbl=true; e.climbTo=climbTo; e.climbAt=.5; o2.blocking=dl; } if(setUntil) e.setUntil=setUntil; dl.blocked=true; o.blocking=dl; o.role=null; S.eng.push(e); return e; };
    const pull=(o,pts,kick,tgt,at,v)=>{ o.pull={pts,i:0,hx,kick,tgt,at:at==null?.05:at,v}; o.role='pull'; o.acc=Math.max(o.acc||9,16); };
    const climb=(o,lb)=>{ if(o===TE){ TE.role='block'; TE.climb=lb; } else { o.climb=lb; o.role='climb'; } };
    const teSide=Math.sign(TE.x)===d;
    if(k==='zone'||k==='cutback'){ eng(O(0),Dl(0)); eng(O(1),Dl(1)); eng(O(2),Dl(2),null,O(3),Lb(1)); eng(O(4),Dl(3)); climb(TE,Lb(0)); }
    else if(k==='ozone'){ eng(O(0),Dl(0),-d); eng(O(1),Dl(1),-d,O(2),Lb(0)); eng(O(3),Dl(2),-d);
      if(FX('oz')&&teSide){ TE.role=null; eng(TE,Dl(3),-d); climb(O(4),Lb(1)); } else { eng(O(4),Dl(3),-d); climb(TE,Lb(1)); } }
    else if(k==='power'){ if(teSide){ TE.role=null; eng(TE,Dl(3),d); eng(O(4),Dl(2),-d); } else { eng(O(4),Dl(3),d); eng(O(3),Dl(2),-d); climb(TE,Lb(0)); }
      if(FX('pw')&&teSide){ S.eng.pop(); Dl(2).blocked=false; eng(O(4),Dl(2),-d,O(3),Lb(0)); eng(O(2),Dl(1),-d); } else eng(O(2),Dl(1),-d,teSide?O(3):null,teSide?Lb(0):null); eng(O(0),Dl(0),-d);
      const g=O(1); pull(g,[[g.x,-2.1],[hx-d*.6,-1.8],[hx,.6],[hx,3]],0,Lb(1)); }
    else if(k==='counter'){ eng(O(2),Dl(1),-d); eng(O(4),Dl(2),-d,O(3),Lb(0));
      const g=O(1); pull(g,[[g.x,-2.1],[hx-d*.2,-1.9],[hx+d*1.2,-.5]],d,Dl(3),.03);
      if(teSide){ eng(O(0),Dl(0),-d); climb(TE,Lb(1)); }
      else { TE.role=null; eng(TE,Dl(0),-d); const t1=O(0); pull(t1,[[t1.x,-2.4],[hx-d*.6,-2.1],[hx,.5],[hx,3]],0,Lb(1),.08); } }
    else if(k==='bounce'){ eng(O(0),Dl(0),-d); if(FX('bn')&&teSide){ eng(O(1),Dl(1),-d); climb(O(2),Lb(0)); } else eng(O(1),Dl(1),-d,O(2),teSide?Lb(0):Lb(1)); eng(O(3),Dl(2),-d);
      if(teSide){ TE.role=null; eng(TE,Dl(3),-d); climb(O(4),Lb(1)); } else eng(O(4),Dl(3),-d); }
    else if(k==='wedge'){ eng(O(1),Dl(1),0); eng(O(2),Dl(2),0,O(3),Lb(1)); eng(O(0),Dl(0),0); eng(O(4),Dl(3),0); climb(TE,Lb(0)); }
    else if(k==='boot'){ eng(O(0),Dl(0),-d); eng(O(1),Dl(1),-d,O(2),Lb(0)); eng(O(3),Dl(2),-d); climb(O(4),Lb(1)); TE.role=null; eng(TE,Dl(3),-d); }
    else if(k==='duo'){ eng(O(0),Dl(0)); eng(O(1),Dl(1),null,O(2),Lb(0));
      if(teSide){ eng(O(3),Dl(2),null,O(4),Lb(1)); TE.role=null; eng(TE,Dl(3),d); } else { eng(O(3),Dl(2)); eng(O(4),Dl(3),d); climb(TE,Lb(1)); } }
    else if(k==='split'){ eng(O(4),Dl(3)); eng(O(2),Dl(2),null,O(3),Lb(1)); eng(O(1),Dl(1)); climb(O(0),Lb(0)); TE.role=null; { const sx=Math.sign(TE.x)||1, bx=Dl(0).x, cross=Math.sign(bx)!==sx; pull(TE,cross?[[TE.x-sx*.6,-2],[0,-2.5],[bx-Math.sign(bx)*.9,-1.3]]:[[TE.x-sx*.9,-1.9],[bx-Math.sign(bx)*.9,-1.2]],-d,Dl(0),.03); } }
    else if(k==='pin'){ if(teSide){ TE.role=null; eng(TE,Dl(3),-d); eng(O(4),Dl(2),-d); eng(O(1),Dl(1),-d); eng(O(0),Dl(0),-d);
        const a=O(3), b=O(2); pull(a,[[a.x,-1.9],[hx-d*1.2,-1.6],[hx,.5],[hx,3]],0,Lb(1),.1); pull(b,[[b.x,-2.3],[hx-d*1.8,-2],[hx-d*.4,.4],[hx,3]],0,null,.08); }
      else { eng(O(4),Dl(3),-d); eng(O(3),Dl(2),-d); TE.role=null; eng(TE,Dl(0),-d); eng(O(0),Dl(1),-d);
        const a=O(2), b=O(1); pull(a,[[a.x,-1.9],[hx-d*1.2,-1.6],[hx,.5],[hx,3]],0,Lb(1),.1); pull(b,[[b.x,-2.3],[hx-d*1.8,-2],[hx-d*.4,.4],[hx,3]],0,null,.08); } }
    /* the reverse: the line holds its men where they are so the exchange behind it stays clean; the tight end seals the end on the reverse side; the centre pulls late to lead it */
    else if(k==='reverse'){ eng(O(0),Dl(0),0); eng(O(1),Dl(1),0); eng(O(3),Dl(2),0); TE.role=null; eng(TE,Dl(3),-d); climb(O(4),Lb(1)); const c=O(2); pull(c,[[c.x,-1.8],[d*5,-1.9],[d*8.6,.2],[hx,3]],0,null,.9); }
    else if(k==='wham'){ eng(O(0),Dl(0),-d); eng(O(1),Dl(1),-d); climb(O(2),Lb(0)); climb(O(3),Lb(1)); eng(O(4),Dl(3),d); TE.role=null; pull(TE,[[TE.x-Math.sign(TE.x)*.8,-1.8],[Dl(2).x+d*.9,-.9]],-d,Dl(2),.05); }
    else if(k==='trap'){ eng(O(0),Dl(0),-d); eng(O(2),Dl(1),-d); eng(O(4),Dl(3),d); climb(O(3),Lb(1)); climb(TE,Lb(0));
      const g=O(1); pull(g,[[g.x,-1.6],[Dl(2).x-d*1.4,-1.1]],d,Dl(2),.1); }
    /* (12-21) Y LEAD: two tight ends; the line blocks down and the tackle kicks out the end, the centre climbs to the back side
       backer, and the tight end leads the back through the hole onto the play side backer (his blocking against him) */
    /* (12-23) THE POWER READ: the end the back runs at is left alone for the quarterback to read; that side blocks down, the far guard pulls through the hole for the
       quarterback's keep, and the tight end goes up to the near backer */
    else if(k==='pread'){ const kx=((PL.read||{}).keep||[[0,0],[-d*2.6,0]]).slice(-1)[0][0]; eng(O(1),Dl(1),d,O(0),null); eng(O(2),Dl(2),d); eng(O(4),Dl(3),d); const g=O(3); pull(g,[[g.x,-2.1],[kx+d*.8,-1.7],[kx,.6],[kx,3]],0,Lb(1),.05); g.pull.hx=kx; climb(TE,Lb(0)); }
    else if(k==='tlead'){ eng(O(0),Dl(0),-d); eng(O(1),Dl(1),-d); eng(O(3),Dl(2),-d); eng(O(4),Dl(3),d); climb(O(2),Lb(0)); TE.role=null;
      pull(TE,[[TE.x+d*.3,-1.7],[hx-d*.3,-.6],[hx,1.2],[hx,3.4]],0,Lb(1),.05); }
    else if(k==='iso'){ eng(O(0),Dl(0)); eng(O(1),Dl(1)); eng(O(3),Dl(2)); eng(O(4),Dl(3)); climb(O(2),Lb(0));
      TE.role=null; pull(TE,[[hx+d*.6,-1.1],[hx,.8],[hx,3.5]],0,Lb(1),0); }
    else if(k==='dive'){ const nose=[...DL].sort((a,b)=>Math.abs(a.x-hx)-Math.abs(b.x-hx))[0], pair=[...ols].sort((a,b)=>Math.abs(a.x-nose.x)-Math.abs(b.x-nose.x)).slice(0,2);
      const lbNear=[...LB].sort((a,b)=>Math.abs(a.x-hx)-Math.abs(b.x-hx)); eng(pair[0],nose,null,pair[1],lbNear[0]); const left=ols.filter(o=>!pair.includes(o)), restD=DL.filter(x=>x!==nose);
      restD.forEach(x=>{ const o=left.sort((a,b)=>Math.abs(a.x-x.x)-Math.abs(b.x-x.x)).shift(); if(o) eng(o,x); }); climb(TE,lbNear[1]); }
    else if(k==='toss'){ eng(O(3),Dl(2),-d); eng(O(1),Dl(1),-d); if(FX('toss')&&teSide) climb(O(0),Lb(0)); else eng(O(0),Dl(0),-d); const c=O(2), w=Math.max(5,Math.abs(hx)-3.5);
      if(teSide){ TE.role=null; eng(TE,Dl(3),-d); climb(O(4),Lb(1)); pull(c,[[c.x,-1.8],[d*w,-1.6],[d*(w+3),.2],[hx,3]],0,null,.05); }
      else { eng(O(4),Dl(3),-d); climb(TE,Lb(0)); pull(c,[[c.x,-1.8],[d*w,-1.6],[d*(w+2.5),.2]],0,Lb(1),.05); } }
    /* (12-29) THE CRACK TOSS: every lineman has the man in front of him, the receiver who came in takes the near backer from the side, the centre runs out in front to the corner, the tight end goes up to the far backer */
    else if(k==='crack'){ const W=inMan(PL.crk,P), cb=[...CB].sort((a,b)=>Math.abs(a.x-d*9.5)-Math.abs(b.x-d*9.5))[0]; [[0,0],[1,1],[3,2],[4,3]].forEach(([o,x])=>eng(O(o),Dl(x),-d)); climb(TE,Lb(0));
      W.stalkOn=null; W.role='climb'; W.climb=Lb(1); W.crk=true; const c=O(2); pull(c,[[c.x+d*1.4,-1.7],[d*7,-1.6],[d*10.6,1.2]],d,cb,KNOB('ckAt',.2),KNOB('ckV',4.5)); }   /* he snaps it first, steps past the quarterback and gets there with the back, not long before him: gone at once and at a guard's full speed the corner was blocked every time, and the toss gave 6.7 yards to somebody who touched nothing */
    /* (12-29) INSERT: the receiver comes in behind the line and goes through the hole ahead of the back, for the safety nearest to it */
    else if(k==='insert'){ const W=inMan(PL.ins,P); eng(O(0),Dl(0)); eng(O(1),Dl(1),null,O(2),Lb(0)); eng(O(3),Dl(2)); if(teSide){ TE.role=null; eng(TE,Dl(3),d); } else climb(TE,Lb(0)); climb(O(4),Lb(1)); W.stalkOn=null;
      pull(W,[[hx+d*.9,-1.7],[hx-d*.2,-.3],[hx-d*.1,1.6],[hx,3.4]],0,[...SF].sort((a,b)=>Math.abs(a.x-hx)+a.y-Math.abs(b.x-hx)-b.y)[0],.02); }
    else if(k==='draw'){ DL.forEach(x=>{ const o=[...ols].filter(q=>!q.blocking).sort((a,b)=>Math.abs(a.x-x.x)-Math.abs(b.x-x.x))[0]; if(o) eng(o,x,Math.sign(x.x)||1,null,null,.7); });
      const free=ols.find(o=>!o.blocking); if(free) pull(free,[[free.x,-1.2],[hx,.4]],0,Lb(1),.7); climb(TE,Lb(0)); }
  }
  /* THE HOLE LIGHTS: the gaps along the line, each scored by whether the runner gets there before any free man can */
  /* every hole along the line, all the same: the runner picks, the lights never say which is open (user 12-03) */
  function labGaps(c){ const PL=PLAYS[S.call], xs=[-8.2,-5.6,-2.55,-.85,.85,2.55,5.6,8.2], out=[];
    const D=S.P.filter(p=>p.side==='d'&&!p.down);
    xs.forEach(gx=>{ const gy=.3, tr=Math.hypot(gx-c.x,gy-c.y)/Math.max(4,runPace(c)); let m=9;
      D.forEach(p=>{ const e=S.eng.find(x=>x.d===p&&!x.off), held=(e&&!p.shed&&e.lev>-.55)||(p.lockedBy&&dist(p,p.lockedBy)<1.4);
        const td=Math.max(0,Math.hypot(p.x-gx,p.y-gy)-.8)/(held?1.3:p.vmax)+(held?.55:0)+(p.recover&&S.t<p.recover?p.recover-S.t:0)+(p.react||.2)*.3;
        if(td-tr<m) m=td-tr; });
      out.push({x:gx,y:gy,m}); });
    return out; }
  /* (12-23) the power read: the end who guessed wrong is not in the runner's way, so the runner keeps to the play */
  const fooled=(p,c)=>p.role==='read'&&!!(PLAYS[S.call].read||{}).wide&&!!p.crash===(c===S.QB);
  const labBack=()=>S.carrier||S.jet||(PLAYS[S.call]&&PLAYS[S.call].qb?S.QB:S.RB);
  function labCommit(g){ const c=S.carrier, P=S.press; S.press=null; S.gaps=null;
    if(!c){ S.preHole=g?g.x:null; return; }   /* let go before the handoff: he takes that hole once he has it */
    if(c.down) return;
    if(g){ labPlant(c,g.x); c.path=[[g.x,-.4],[g.x,1.6],[g.x+(g.x-S.holeX)*.1,6]]; c.chose=g.x; } }
  function labPlant(c,gx){ const sp=Math.hypot(c.vx||0,c.vy||0)*.9, dx=gx-c.x, dy=-.4-c.y, l=Math.hypot(dx,dy)||1; c.vx=dx/l*sp; c.vy=dy/l*sp; c.facing=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):'up'; }
  function c0hole(c,gx){ labPlant(c,gx); c.path=[[gx,-.4],[gx,1.6],[gx+(gx-(S.holeX||0))*.1,6]]; c.chose=gx; }
  function labPathLen(B,path){ let L=0, x=B.x, y=B.y; for(const [px,py] of path){ const seg=Math.hypot(px-x,py-y); if(py>=0&&y<0){ L+=seg*(0-y)/(py-y||1); return L; } L+=seg; x=px; y=py; } return L; }
  function setup(){
    if(S.dirtP){ mudAdd(S.dirtP); S.dirtP=null; }
    if(S.ret){ S.ret=null; const c=document.getElementById('calls'); if(c) c.style.visibility=''; }
    if(S.kick||document.getElementById('fgm')){ const o=document.getElementById('fgm'); if(o) o.remove(); S.kick=null; const c=document.getElementById('calls'); if(c) c.style.visibility=''; }
    const P=[]; const qb=who(0), rb=who(1), wa=who(2), wb=who(3), te=who(4);
    const PL=PLAYS[S.call], runCall=PL.kind==='run';
    [-3.4,-1.7,0,1.7,3.4].forEach((x,i)=>{ const p=mk('o','OL',[72,66,60,63,77][i],(window.LAB&&LAB.olg)||OLG,x,-.9,4.6,9); p.state='stance3'; if(i===2) p.ctr=true; P.push(p); });
    const QB=mk('o','QB',15,qb.r,0,-4.5,spd(5.4,qb.r),12); QB.state='stance'; P.push(QB);
    const RB=mk('o','RB',28,rb.r,-1.6,-4.6,spd(6.2,rb.r),15); P.push(RB);
    const WA=mk('o','WR',13,wa.r,-9.5,-.6,spd(6.3,wa.r),15), WB=mk('o','WR',16,wb.r,9.5,-.6,spd(6.3,wb.r),15), TE=mk('o','TE',81,te.r,5.3,-.9,spd(5.8,te.r),13);
    P.push(WA,WB,TE); S.form=(PL.f||'gun').replace(/M$/,'').replace('push','under'); { const F=FORMS[PL.f||'gun']; [['QB',QB],['RB',RB],['WA',WA],['WB',WB],['TE',TE]].forEach(([k,p])=>{ p.x=F[k][0]; p.y=F[k][1]; }); } if(PL.rbx!=null) RB.x=PL.rbx;
    /* each of your five in his own skin tone */
    [[QB,qb],[RB,rb],[WA,wa],[WB,wb],[TE,te]].forEach(([p,w])=>{ const sk=w&&(w.sk!=null?w.sk:((typeof POOL!=='undefined'&&POOL.find(x=>x.id===w.id))||{}).sk); if(sk!=null) p.si=sk; });
    WA.name=wa.n; WB.name=wb.n; TE.name=te.n; RB.name=rb.n; QB.name=qb.n; [QB,RB,WA,WB,TE].forEach((p,i)=>p.ri=i);
    QB.a=qb.a; RB.a=rb.a; WA.a=wa.a; WB.a=wb.a; TE.a=te.a; QB.slot=0; RB.slot=1; WA.slot=2; WB.slot=3; TE.slot=4; [[QB,qb],[RB,rb],[WA,wa],[WB,wb],[TE,te]].forEach(([p,w])=>{ if(typeof isPurp==='function'&&isPurp(w)) p.purp=true; p.tag=tagOf(w); });   /* his kind of player (12-10), drawn under his ring; (12-11) looked up when a saved team lost it, in every mode */
    if(KINDS.got) [[QB,qb],[RB,rb],[WA,wa],[WB,wb],[TE,te]].forEach(([p,w])=>{ const sk=KINDS.tag(w); if(sk){ p.skl=sk; p.sklS=p===QB?(RB.x<QB.x?1:-1):p===RB?(RB.x<QB.x?-1:1):p.x>FC?-1:1; } });   /* (try-out) and his skill */
    /* speed: legs for the QB, speed for the rest; elusiveness makes the back sharper in and out of cuts */
    QB.vmax=PLAYS[S.call].kind==='run'&&KNOB('qbSpd',1)?QBRUN(QB):5.1+A(QB,2)*2.1; QB.acc=14+A(QB,2)*12;   /* (12-22, even ratings) running with it, he goes at his Legs on the scale everyone's Speed is on (an 85 used to run like a 75); in the pocket he moves as he did */
    /* (12-10) one scale: his Speed is his top speed through fromU, no position band; a card without ratings keeps the old way */
    const sA=p=>{ const v=spdAth(p); return v!=null?v:A(p,SPI[p&&p.pos]??0); }, sv=p=>p&&p.a&&SPI[p.pos]!=null?p.a[SPI[p.pos]]:null;
    const vOf=(p,b)=>sv(p)!=null?fromU(sv(p)):SPD_BASE[b][0]+sA(p)*SPD_BASE[b][1];
    RB.vmax=vOf(RB,'RB'); RB.acc=16+A(RB,1)*12;
    WA.vmax=vOf(WA,'WR'); WB.vmax=vOf(WB,'WR'); TE.vmax=vOf(TE,'TE');
    { const q=KNOB('rrAcc',1), burst=w=>16+sA(w)*10*(1-q)+(A(w,1)+.125)*10*q; WA.acc=burst(WA); WB.acc=burst(WB); } TE.acc=14+sA(TE)*8;   /* (12-22, even ratings) a receiver's burst out of the cut is his Route running; his top speed is still his Speed */
    if(!runCall){ const r=PL.routes, tes0=teSideOf(PL); WA.route=r.WA; WB.route=r.WB; TE.route=tes0<0&&r.TE?r.TE.map(([a,b])=>[-a,b]):r.TE; RB.route=r.RB; if(!RB.route) RB.role='protect'; RB.pf=PL.pf;
      if(PL.chk){ const w={TE,RB}[PL.chk.who]; w.chipT=PL.chk.wait; w.rdelay=PL.chk.wait; } if(PL.opt) ({WA,WB,TE}[PL.opt]||RB).optR=true; if(PL.clr) ({WA,WB}[PL.clr]).clr=true;
      if(PL.block) Object.entries(PL.block).forEach(([k,role])=>{ const p={WA,WB,TE,RB}[k]; p.route=null; p.role=role; }); }
    else { WA.role='stalk'; WB.role='stalk'; TE.role='block'; WA.stalkOn=WB.stalkOn=null; if(PL.qb) RB.role=PL.fake?'fakeRB':'leadQB'; if(PL.rpo){ const w={WA,WB,TE}[PL.rpo.who]; w.role=null; w.route=PL.rpo.route.map(a=>a.slice()); }
      if(PL.jet){ const J={WA,WB,TE}[PL.jet]; J.role='jet'; S.jet=J; RB.role=PL.fake?null:'lead';
        if(PL.rev){ const V=PL.rev.who==='jet'?J:PL.rev.who==='WA'?WA:WB; S.rev={p:V,done:false}; if(V!==J) V.role='rev'; } } }
    S.jfake=!!PL.fake; if(!PL.rev) S.rev=null;
    if(!PL.jet) S.jet=null;
    /* A SCREEN (user 11-25, after how coaches teach it): the back or tight end sells a block for a beat, then slips out
       behind the line; the three linemen on that side pass-set for two counts, let their men through and get out flat to
       spots in front of the catch. The rest of the line keeps blocking. */
    S.scr=null; if(!runCall&&PL.scr){ const w={RB,TE}[PL.scr.who], ol=P.filter(p=>p.pos==='OL').sort((a,b)=>a.x-b.x), go=PL.scr.spots[0][0]<0?ol.slice(0,3):ol.slice(2).reverse();
      w.rdelay=PL.scr.wait; w.settle=true;   /* user 11-25: he waits there behind the line for the ball, he doesn't run on */ go.forEach((o,i)=>o.scrSpot=PL.scr.spots[i]); S.scr={who:w,rel:PL.scr.rel}; }
    /* the man in motion: quickly up to the play's pace and holding it to the snap, never faster than he can run (motPace) */
    S.mot=PL.motion?(()=>{ const p={WA,WB,TE,RB}[PL.motion.p], d=Math.max(.01,Math.hypot(PL.motion.to[0]-p.x,PL.motion.to[1]-p.y)), m=motPace(d,PL.motion.T,p.vmax); return {p,to:PL.motion.to,T:m.T,v:m.v,d,dip:PL.ins?1.8:1}; })():null;   /* dip: back behind the line first, then along it (12-29) */
    S.bite=PL.bite?{who:RB,until:PL.bite}:null; S.hx=1; S.xfeet=S.late=undefined; S.flea=!!PL.flea; S.fleaOut=S.fleaBack=false;
    const U=units(), q=r=>clamp((r-60)/39,0,1);
    /* LAB (user 12-03): the front seven aren't set in one order any more. Each down the four linemen are dealt to the four
       line spots at random, and the two backers to the two backer spots, each man with his own number and ratings; it holds
       for the down, so flipping through the plays doesn't reshuffle them */
    const perm=(n,r)=>{ const a=[...Array(n).keys()]; let x=r==null?Math.random():r; for(let i=n-1;i>0;i--){ x*=i+1; const j=Math.floor(x)%(i+1); x-=Math.floor(x); [a[i],a[j]]=[a[j],a[i]]; } return a; };
    const pD=perm(4,S.draws&&S.draws[6]), pL=perm(2,S.draws&&S.draws[7]);
    const DL=[-4.4,-1.5,1.5,4.4].map((x,i)=>mk('d','DL',[97,90,99,94][pD[i]],U.DL[pD[i]].r,x,.9,0,0));
    const LB=[-3.6,3.6].map((x,i)=>mk('d','LB',[54,52][pL[i]],U.LB[pL[i]].r,x,5,0,0));
    /* (try-out kShadow) THE GREAT CORNER GOES WITH YOUR BETTER RECEIVER: a corner 90 or better in coverage, and the better of the two by 5, lines up on the receiver with the higher overall, whichever side he is on */
    const pC=(()=>{ if(!KNOB('kShadow',KINDS.ON.kShadow||0)) return [0,1]; S.shadow=null; const [a,b]=U.CB, ca=ds(a,'cov'), cb=ds(b,'cov'), wr=(WA.r||0)-(WB.r||0); if(Math.max(ca,cb)<KNOB('shMin',90)||Math.abs(ca-cb)<5||!wr) return [0,1]; const best=ca>cb?0:1, on=wr>0?0:1; if((U.CB[best].r||0)<(U.CB[1-best].r||0)) return [0,1];   /* (12-24) only if he is the better corner all round: seven defenses sent the weaker one across */ S.shadow=best; kN(best===on?'kShadowHadN':'kShadowN'); return best===on?[0,1]:[1,0]; })();
    const CB=[WA,WB].map((w,i)=>mk('d','CB',[24,21][pC[i]],U.CB[pC[i]].r,w.x,6,0,0));
    const SF=[-7,7].map((x,i)=>mk('d','S',[31,42][i],U.S[i].r,x,13,0,0));
    [DL,LB,CB,SF].forEach((g,k)=>g.forEach((d,i)=>{ const u=U[['DL','LB','CB','S'][k]][k===0?pD[i]:k===1?pL[i]:k===2?pC[i]:i]; d.s=u.s; d.name=u.name||null; }));   /* the real man's name when he has one (12-10) */
    [...DL,...LB,...CB,...SF].forEach(d=>{ const sp=spdQ(d.pos,ds(d,'spd'));   /* (12-10) where he stands at his position, for how fast he gets going */ /* speed is his speed stat alone; his read is his coverage (a lineman's, his pass rush) */
      d.vmax=fromU(ds(d,'spd')); d.acc=d.pos==='DL'?13+sp*4:20+sp*5; d.react=d.pos==='DL'?.35-Df(d,'rush')*.12:.36-Df(d,'cov')*.2; d.reactR=d.pos==='DL'?Math.max(.05,.29-(Df(d,'stop')-.5)*.3):d.pos==='LB'?Math.max(.05,.26-(Df(d,'stop')-.5)*.5):null;   /* (12-11) how fast he reads the run is his run stop (the ball in the air stays his coverage) */ if(d.pos!=='DL') d.turn=.55+.75*Df(d,'cov'); d.state=d.pos==='DL'?'stance3':'stance'; P.push(d); });
    /* play action and the flea flicker don't fool everyone: each backer and safety bites by his coverage (a 55 nine times in ten, a 99 not quite half) */
    if(S.bite) [...LB,...SF].forEach((p,i)=>p.bites=(S.draws?S.draws[2+i]:Math.random())<(.9-.45*Df(p,'cov'))*(S.light?.6:1)+(S.load?.25:0));   /* (12-16) a defense expecting the run bites more, one expecting the pass less */
    const look=S.look;
    DL.forEach(d=>d.role='rush');
    if(look==='cover2'){ CB.forEach((c,i)=>{ c.y=3; c.role='zone'; c.spot=[i?13:-13,4]; }); SF.forEach((s,i)=>{ s.role='deep'; s.spot=[i?10:-10,17]; }); LB.forEach((l,i)=>{ l.role='zone'; l.spot=[i?5:-5,5.5]; l.rbKey=true; }); }
    if(look==='cover3'){ CB.forEach((c,i)=>{ c.y=7; c.role='deep'; c.spot=[i?16:-16,17]; }); SF[0].x=0; SF[0].y=15; SF[0].role='deep'; SF[0].spot=[0,18]; SF[1].x=7; SF[1].y=8; SF[1].role='zone'; SF[1].spot=[9,5]; LB.forEach((l,i)=>{ l.role='zone'; l.spot=[i?2:-5,5.5]; l.rbKey=true; }); }
    if(look==='man'){ CB.forEach((c,i)=>{ c.role='man'; c.man=i?WB:WA; c.cush=3.9;   /* the call sets how far off he plays, not the man */ c.y=c.man.y+c.cush; }); LB[0].role='man'; LB[0].man=TE; LB[1].role='man'; LB[1].man=RB; LB[1].cush=1.6; SF[0].x=0; SF[0].y=15; SF[0].role='deep'; SF[0].spot=[0,18]; SF[1].x=-2; SF[1].y=9; SF[1].role='zone'; SF[1].spot=[0,9]; }
    /* Cover 4, quarters: the corners and safeties each take a deep quarter, three underneath. Cover 2 man: man underneath
       with two deep halves. Cover 0: man across the board, both safeties on the tight end and the back, no deep help, the
       backers coming. */
    if(look==='cover4'){ CB.forEach((c,i)=>{ c.y=5.5; c.role='deep'; c.spot=[i?16:-16,15]; }); SF.forEach((s,i)=>{ s.x=i?6:-6; s.y=12; s.role='deep'; s.spot=[i?6:-6,16]; }); LB.forEach((l,i)=>{ l.role='zone'; l.spot=[i?5:-5,5]; l.rbKey=true; }); }
    if(look==='c2man'){ CB.forEach((c,i)=>{ c.role='man'; c.man=i?WB:WA; c.cush=2.6; c.y=c.man.y+2.6; }); LB[0].role='man'; LB[0].man=TE; LB[1].role='man'; LB[1].man=RB; LB[1].cush=1.6; SF.forEach((s,i)=>{ s.role='deep'; s.spot=[i?10:-10,17]; }); }
    if(look==='cover0'){ CB.forEach((c,i)=>{ c.role='man'; c.man=i?WB:WA; c.cush=1.2; c.y=c.man.y+1.2; c.press=true; }); SF[0].role='man'; SF[0].man=TE; SF[0].x=TE.x+.8; SF[0].y=5; SF[0].cush=1.6;
      SF[1].role='man'; SF[1].man=RB; SF[1].x=RB.x; SF[1].y=5; SF[1].cush=2; LB.forEach(l=>{ l.role='blitz'; l.y=2.4; }); }
    if(look==='blitz'){ CB.forEach((c,i)=>{ c.role='man'; c.man=i?WB:WA; c.cush=2; c.y=c.man.y+2; }); SF[1].role='man'; SF[1].man=TE; SF[1].x=TE.x+1; SF[1].y=5; SF[1].cush=2;
      LB.forEach(l=>{ l.role='blitz'; l.y=3; }); SF[0].x=0; SF[0].y=15; SF[0].role='deep'; SF[0].spot=[0,18];
      /* the back runs the route his play gives him, blitz or not (user 12-04: he was kept in to block, so on the motion screen
         he went in motion and then back to the middle). He stays in only on a play that gives him no route. */ }
    /* Tampa 2: halves deep, corners in the flats, and the middle backer runs the seam between the safeties */
    if(look==='tampa2'){ CB.forEach((c,i)=>{ c.y=3; c.role='zone'; c.spot=[i?13:-13,4]; }); SF.forEach((s,i)=>{ s.role='deep'; s.spot=[i?10:-10,17]; }); LB[0].role='deep'; LB[0].spot=[0,15]; LB[1].role='zone'; LB[1].spot=[0,5.5]; LB[1].rbKey=true; }
    /* Cover 6: quarters to one side, Cover 2 to the other */
    if(look==='cover6'){ CB[0].y=5.5; CB[0].role='deep'; CB[0].spot=[-16,15]; SF[0].x=-6; SF[0].y=12; SF[0].role='deep'; SF[0].spot=[-6,16]; CB[1].y=3; CB[1].role='zone'; CB[1].spot=[13,4]; SF[1].role='deep'; SF[1].spot=[10,17]; LB.forEach((l,i)=>{ l.role='zone'; l.spot=[i?5:-5,5.5]; l.rbKey=true; }); }
    /* fire zone: a backer blitzes, an end drops into the flat, three deep and three under behind it */
    if(look==='firezone'){ const e=DL[3], sd=Math.sign(e.x)||1; CB.forEach((c,i)=>{ c.y=7; c.role='deep'; c.spot=[i?16:-16,17]; }); SF[0].x=0; SF[0].y=15; SF[0].role='deep'; SF[0].spot=[0,18];
      e.role='zone'; e.spot=[sd*9,4]; SF[1].role='zone'; SF[1].spot=[-sd*9,5]; LB[1].role='zone'; LB[1].spot=[0,5.5]; LB[1].rbKey=true; LB[0].role='blitz'; LB[0].y=3; }
    /* quarters match: off-man corners who carry their man, two safeties deep over the top, backers in the hooks */
    if(look==='match'){ CB.forEach((c,i)=>{ c.role='man'; c.man=i?WB:WA; c.cush=4.5; c.y=c.man.y+4.5; }); SF.forEach((s,i)=>{ s.x=i?6:-6; s.y=12; s.role='deep'; s.spot=[i?6:-6,16]; }); LB.forEach((l,i)=>{ l.role='zone'; l.spot=[i?5:-5,5.5]; l.rbKey=true; }); }
    /* prevent: everyone deep and soft, three rush, an end drops into the middle (late in a half, with a lead) */
    if(look==='prevent'){ CB.forEach((c,i)=>{ c.y=10; c.role='deep'; c.spot=[i?16:-16,22]; }); SF.forEach((s,i)=>{ s.y=16; s.role='deep'; s.spot=[i?8:-8,26]; }); LB.forEach((l,i)=>{ l.role='zone'; l.spot=[i?6:-6,10]; l.rbKey=true; }); DL[3].role='zone'; DL[3].spot=[0,13]; }
    /* goal line: pressed corners, safeties on the tight end and the back, backers right on the line for the run */
    if(look==='goalline'){ CB.forEach((c,i)=>{ c.role='man'; c.man=i?WB:WA; c.cush=1; c.y=c.man.y+1; c.press=true; }); SF[0].role='man'; SF[0].man=TE; SF[0].x=TE.x+.8; SF[0].y=3; SF[0].cush=1.2;
      SF[1].role='man'; SF[1].man=RB; SF[1].x=RB.x; SF[1].y=3; SF[1].cush=1.6; LB.forEach((l,i)=>{ l.role='zone'; l.spot=[i?2.5:-2.5,1.6]; l.x=i?2:-2; l.y=1.8; l.rbKey=true; }); }
    /* bracket: man everywhere, with a safety sitting over the top of their best receiver */
    if(look==='bracket'){ const best=((WA.r||0)>=(WB.r||0))?WA:WB; CB.forEach((c,i)=>{ c.role='man'; c.man=i?WB:WA; c.cush=2.4; c.y=c.man.y+2.4; }); LB[0].role='man'; LB[0].man=TE; LB[1].role='man'; LB[1].man=RB; LB[1].cush=1.6;
      SF[0].x=0; SF[0].y=15; SF[0].role='deep'; SF[0].spot=[0,18]; SF[1].role='zone'; SF[1].spot=[best.x>0?8:-8,11]; SF[1].plaster=best; }
    /* Cover 1 spy: man under a single high safety, the safety on the back, and a backer mirroring the quarterback */
    if(look==='spy'){ CB.forEach((c,i)=>{ c.role='man'; c.man=i?WB:WA; c.cush=3.9; c.y=c.man.y+3.9; }); LB[0].role='man'; LB[0].man=TE; SF[1].role='man'; SF[1].man=RB; SF[1].x=RB.x; SF[1].y=5; SF[1].cush=2.2;
      SF[0].x=0; SF[0].y=15; SF[0].role='deep'; SF[0].spot=[0,18]; LB[1].role='spy'; LB[1].x=0; LB[1].y=5; if(Math.abs(SF[1].x-LB[1].x)<1.4) SF[1].y=7.2; }   /* LAB: the spy and the safety on the back never start on one spot (user 12-03) */
    if(runCall){ RB.route=null; }
    /* THE BACK IN THE BLITZ (user 12-06: open men): since v1020 he runs his route into a blitz, so the backer on his side
       now drops onto him instead of coming. Before the snap both still show it. */
    if(look==='blitz'&&!runCall&&RB.route){ const l=LB.slice().sort((a,b)=>Math.abs(a.x-RB.x)-Math.abs(b.x-RB.x))[0]; l.role='man'; l.man=RB; l.cush=1.6; }
    /* LAB, DISGUISES: a blitz look that drops out at the snap, a normal look with a backer who comes anyway, and a backer
       who shoots a gap. The look before the snap stays what it was. Only a backer with no man to cover comes (user 12-06:
       a backer in man blitzing left his tight end or back with nobody on him). */
    const RD=i=>S.draws&&S.draws[i]!=null?S.draws[i]:Math.random();   /* (12-09) a draw kept for the whole down, like the coverage: 8 on are the disguise and the read plays */
    S.disg=null; if(LAB_DIS()){ const rr=RD(8), shows=look==='blitz'||look==='cover0', free=LB.filter(l=>l.role==='zone'||l.role==='spy'), pick=()=>{ const l=free[Math.floor(RD(9)*free.length)];
        /* ZONE EXCHANGE (user 12-06): on a pass, the end on his side drops into the zone he leaves, as in the fire zone, so the
           blitz doesn't open the middle. Runs keep the extra man. */
        if(!runCall&&l.role==='zone'&&l.spot){ const e=[DL[0],DL[3]].filter(d=>d.role==='rush').sort((a,b)=>Math.abs(a.x-l.spot[0])-Math.abs(b.x-l.spot[0]))[0]; if(e){ e.role='zone'; e.spot=l.spot.slice(); e.rbKey=!!l.rbKey; } }
        return l; };
      if(shows&&rr<.33){ LB.forEach((l,i)=>{ l.role='zone'; l.spot=[i?4.5:-4.5,5.5]; l.rbKey=true; l.man=null; }); S.disg='fake blitz'; }
      else if(!shows&&look!=='prevent'&&look!=='goalline'&&free.length&&rr<.16){ const l=pick(); l.role='blitz'; S.disg='disguised blitz'; }
      else if(!shows&&look!=='prevent'&&free.length&&rr<.34){ const l=pick(); l.role='blitz'; l.gap=[[-2.5,-.8,.8,2.5][Math.floor(RD(10)*4)],-.6]; S.disg='run blitz'; } }
    /* (12-16) EXPECTING THE RUN, the surer it is the more often a backer shoots a gap at the snap, run or pass: there before
       the hole opens on a run, gone from his zone on a pass. On a pass a backer with a man keeps him (user 12-06). */
    if(S.load&&!S.disg&&!/blitz|cover0|goalline|prevent/.test(look)&&RD(11)<KNOB('smGap',.7)*S.loadK*S.loadK){ const fr=LB.filter(l=>l.role==='zone'||(runCall&&l.role==='man')), l=fr[Math.floor(RD(9)*fr.length)]; if(l){ l.role='blitz'; l.man=null; l.gap=[[-2.5,-.8,.8,2.5][Math.floor(RD(10)*4)],-.6]; S.disg='run blitz'; } }
    /* the front each coverage comes out of: Cover 2 from the nickel, Cover 3 from a 4-3 over with the safety down in the
       box, man from a 3-4 with the outside backers standing up and the corners pressed, the blitz from a bear front with
       both backers walked up into the A gaps */
    S.front={cover2:'nickel',cover3:'4-3 over',man:'3-4',blitz:'bear front',cover0:'bear front',cover4:'nickel',c2man:'nickel',tampa2:'4-3 over',cover6:'nickel',firezone:'4-3 over',match:'nickel',prevent:'dime',goalline:'goal line',bracket:'nickel',spy:'4-3 over'}[look];
    /* PRESS: in man with a single high safety or none, each corner decides whether to press his man at the line, more
       often the better he is than the receiver's route running. Pressed, he lines up a yard off and gets a jam in. */
    if(look==='man'||look==='blitz'||look==='cover0'||look==='bracket'||look==='spy') CB.forEach((c,i)=>{ c.press=c.press||(S.draws?S.draws[i]:Math.random())<clamp(.55+(ds(c,'cov')-stat(c.man,1))/20+(kStyle()==='nofly'?KNOB('nfPress',.15):0),.12,.9); if(c.press){ c.cush=1.2; c.y=c.man.y+1.2; } });
    if(look==='cover3'){ [-4.8,-2,1,3.8].forEach((x,i)=>DL[i].x=x); LB[0].x=-3.4; LB[1].x=1.6; SF[1].x=6.6; SF[1].y=4.8; }
    if(look==='man'){ [DL[0],DL[3]].forEach((d,i)=>{ d.x=i?5.8:-5.8; d.y=1.4; d.state='stance'; }); }
    /* (12-16) EXPECTING THE RUN: the safety on the tight end's side walks down beside the backers, whatever he has to get
       back to on a pass, and the backers creep up and read the run sooner; on a pass they take a step at the back first.
       EXPECTING THE PASS: the backers start deeper and are later onto a run. */
    if(S.load&&!/blitz|cover0|goalline|prevent/.test(look)){ const s=SF[1]; SF[0].y-=KNOB('smNose',3.5)*S.loadK*(SF[0].role==='deep'?1:0); { const wy=5.2-KNOB('smWalk',1)*S.loadK; if(s.y>wy) s.y=wy; } { if(Math.abs(s.x)>5) s.x=Math.sign(s.x)*5; else if(Math.abs(s.x)<3) s.x=3; }
      LB.forEach(l=>{ if(l.role!=='blitz'&&l.y>3.8) l.y=3.8; l.reactR*=.6; }); if(!runCall&&!S.bite&&KNOB('smStep',.35)>0){ S.bite={who:RB,until:KNOB('smStep',.35)}; [...LB,s].forEach(p=>p.bites=p.role!=='blitz'&&p.role!=='man'); } }
    { const q=kStyle(); if(q&&!/goalline|prevent/.test(look)){   /* (try-out kChar) what you see before the snap */
        if(q==='heat'&&!/blitz|cover0/.test(look)) LB.forEach(l=>{ if(l.role!=='blitz') l.y=Math.min(l.y,KNOB('htY',3.3)); });   /* both backers stand up in the gaps, coming or not */
        if(q==='umbrella'&&S.goal>20){ SF.forEach(s=>{ if(s.role==='deep'){ s.y+=KNOB('umY',1.2); s.spot=[s.spot[0],s.spot[1]+KNOB('umY',1.2)]; } }); LB.forEach(l=>{ if(l.role!=='blitz') l.y=Math.max(l.y,5.4); }); }
        if(q==='nofly') CB.forEach(c=>{ if(c.role==='deep'&&c.y>4.5) c.y=4.5; });
        ({heat:LB,nofly:CB,umbrella:SF.filter(s=>s.role==='deep'),hawks:[...CB,...SF],wall:S.load?[SF[1]]:LB}[q]||[]).forEach(d=>d.ktag=KINDS.TAG[q]); }
      if(KNOB('kShadow',KINDS.ON.kShadow||0)&&S.shadow!=null){ const d=CB[pC.indexOf(S.shadow)]; if(d) d.ktag=KINDS.TAG.lock; } }
    if(S.light&&!/goalline|prevent/.test(look)) LB.forEach(l=>{ if(l.role!=='blitz'){ l.y=Math.max(l.y,6.2); l.reactR+=KNOB('smLate',.1); } });
    if(look==='cover0'){ LB.forEach((l,i)=>{ l.x=i?1.2:-1.2; l.y=2.2; }); }
    if(look==='blitz'){ LB.forEach((l,i)=>{ l.x=i?.9:-.9; l.y=2.2; }); }
    if(KNOB('cbCush',1)!==1&&look!=='goalline'&&look!=='prevent') CB.forEach(c=>{ if(c.role==='deep'&&c.y>=4) c.y=Math.max(3,c.y*KNOB('cbCush',1)); });   /* cbCush: a deep-zone corner lines up this share of his usual cushion */
    if(KNOB('zoneDy',0)&&look!=='goalline'&&look!=='prevent') [...DL,...LB,...CB,...SF].forEach(d=>{ if(d.role==='zone'&&d.spot) d.spot=[d.spot[0],Math.max(2,d.spot[1]-KNOB('zoneDy',0))]; });   /* zoneDy (12-14 scoring) */
    { const back=S.goal+10; [...DL,...LB,...CB,...SF].forEach(d=>{ d.y=Math.min(d.y,back-1.5); if(d.spot) d.spot[1]=Math.min(d.spot[1],back-2); }); }
    /* LAB, NEAR THE GOAL (user 12-05): the corners squeeze their receivers (no more than 2 yards off inside the 5, a little
       looser further out) and the backers come up; the safeties stay, the end line already limits how deep they can go */
    if(LAB_ON()&&(window.LAB||{}).rz!==false&&S.goal<20&&look!=='goalline'&&look!=='prevent'){ const cap=S.goal<=5?2:Math.max(2,S.goal*.4+1), lbd=Math.max(2.5,S.goal*.5+1);
      CB.forEach(c=>{ const w=c.man||(c.x<0?WA:WB); if(c.cush!=null) c.cush=Math.min(c.cush,cap); if(c.y-w.y>cap) c.y=w.y+cap; });
      LB.forEach(l=>{ if(l.y>lbd) l.y=lbd; if(l.spot&&l.spot[1]>lbd) l.spot=[l.spot[0],lbd]; }); }
    /* (12-29) inside the 20 the end line is the deep help: nobody lines up or drops behind the end zone */
    if(S.goal<=20&&look!=='goalline'&&look!=='prevent'){ const hl=KNOB('rzHeel',1), dp=KNOB('rzDeep',5);
      if(hl!=null) SF.forEach(d=>{ if(d.role==='deep') d.y=Math.min(d.y,Math.max(5,S.goal+hl)); });
      if(dp!=null) [...SF,...CB,...LB].forEach(d=>{ if(d.role==='deep'&&d.spot) d.spot=[d.spot[0],Math.min(d.spot[1],Math.max(5,S.goal+dp))]; }); }
    /* onside, always: no defender but a lineman starts closer than a yard to the line, whoever he's lined up on (user 12-05) */
    [...CB,...LB,...SF].forEach(d=>{ if(d.y<1) d.y=1; });
    if(teSideOf(PL)<0){ TE.x=-TE.x; const keep=look==='cover6'||look==='bracket';
      const flip=d=>{ d.x=-d.x; if(d.spot) d.spot=[-d.spot[0],d.spot[1]]; if(d.gap) d.gap=[-d.gap[0],d.gap[1]]; };
      DL.forEach(flip); LB.forEach(flip); if(!keep) SF.forEach(s=>{ if(s.man!==RB) flip(s); });
      DL.sort((a,b)=>a.x-b.x); LB.sort((a,b)=>a.x-b.x); }
    /* MAN ON A MAN SPLIT OUT (user 12-06: open men): a backer or safety covering a tight end or back who lines up out wide
       (trips, empty) walks out over him, a step inside, instead of chasing him from the middle of the field */
    [...LB,...SF].forEach(d=>{ const m=d.role==='man'&&d.man; if(!m||Math.abs(m.x)<5.5) return; d.x=m.x-Math.sign(m.x)*.9; d.y=Math.max(1,m.y+3.5); });
    S.eng=[]; const ols=P.filter(p=>p.pos==='OL').sort((a,b)=>a.x-b.x);
    const pairs=runCall?[[0,DL[0]],[1,DL[1]],[3,DL[2]],[4,DL[3]]]:[[0,DL[0]],[1,DL[1]],[2,DL[1]],[3,DL[2]],[4,DL[3]]];
    /* an end who drops into coverage isn't blocked (user 12-06: he stayed tied up at the line, so his zone was empty); on a
       pass his lineman helps on the nearest man still rushing */
    const rushers=DL.filter(d=>d.role==='rush');
    if(!runCall&&rushers.length) pairs.forEach(pr=>{ if(pr[1].role==='zone') pr[1]=rushers.slice().sort((a,b)=>Math.abs(a.x-pr[1].x)-Math.abs(b.x-pr[1].x))[0]; });
    pairs.forEach(([oi,d])=>S.eng.push({o:ols[oi],d,w:0,dbl:false}));
    if(!runCall){ S.eng.forEach(e=>{ if(S.eng.filter(f=>f.d===e.d).length>1) e.dbl=true; }); }
    else { const ps=PL.dir>0?1:0; ols[2].role='climb'; ols[2].climb=LB[PL.wide?1-ps:ps]; TE.climb=LB[PL.wide?ps:1-ps]; }
    S.eng.forEach(e=>{ const sk=runCall?'stop':'rush', diff=(ds(e.d,sk)-e.o.r)/20; e.rate=Math.max(.3,(runCall?.34+(Dn(e.d,'stop')-.5)*.3:.36+(Dn(e.d,'rush')-.5)*.4)+diff*.3+Eg(e.d,sk)*.14+gauss()*.1)*(runCall?1:KNOB('rushK',1)*(S.load?1-KNOB('smRush',.25)*S.loadK:1));   /* rushK (12-14 scoring) */   /* even a poor line gets off its block in the end */ e.d.blocked=true; e.o.blocking=e.d; });
    if(runCall&&LAB_ON()) labScheme(PL,ols,DL,LB,TE,RB,CB,SF,P); else { S.holeX=null; S.scheme=null; }
    /* (12-08) THE READ: the back side end's blocker climbs to the backer instead, and the end decides for himself, at the
       snap, whether to crash down on the back or stay home for the QB, about as often one as the other */
    if(runCall&&(PL.teDo||S.jet===TE)){ TE.role=PL.teDo||'jet'; TE.climb=null; if(PL.teDo==='push') RB.role='push'; }   /* (12-23) the tight end off the line: he leads, pushes the quarterback, or has the ball himself; the scheme gave him a man to block */
    S.read=null; S.rpoPull=false; S.rpoAt=null;
    if(runCall&&(PL.read||PL.rpo)){ const d=PL.dir||1, m0=PL.path[0]; S.read={kind:PL.read?'read':'rpo',done:false,kept:false,pulled:false,mv:clamp(Math.hypot(m0[0]-RB.x,m0[1]-RB.y)/((PL.delay||.7)*.92),1.2,RB.vmax*.6)}; RB.mi=0;
      /* (12-09) ONE PICTURE FOR EVERY READ PLAY (user: 'the coverage will change each time I switch from zone read to rpo'):
         the corners over both wideouts line up from the down's own draws, the same on both zone reads and both RPOs, and what
         each man in the read does after the snap is drawn once a down too. Tapping through the plays shows one look. */
      { const nearCB=w=>CB.slice().sort((a,b)=>Math.abs(a.x-w.x)-Math.abs(b.x-w.x))[0], cA=WA&&nearCB(WA), cB=WB&&nearCB(WB);
        if(cA){ const sd=Math.sign(WA.x)||1; cA.rpPress=window.LAB&&LAB.press!=null?!!LAB.press:true;   /* (12-10) always up on him (user: no read if nobody presses him, an off corner gives a throw at the snap whatever the backer does), but on his outside hip: the slant beats him inside on the break (user: 'the guy is technically never open because there is always a press man right next to him'), and the window is the backer's */ if(cA.rpPress){ cA.y=WA.y+1.1; cA.x=WA.x+sd*.7; } else { cA.y=WA.y+Math.max(cA.cush||0,4.5); cA.x=WA.x+sd*1.4; } }
        if(cB&&cB!==cA){ const q=Df(cB,'cov'), off=cB.rpOff=window.LAB&&LAB.cb?LAB.cb==='off':RD(12)<.5, dz=cB.rpDz=window.LAB&&LAB.look!=null?!!LAB.look:RD(13)<.45+.5*q;
          cB.y=WB.y+(dz?(off?1.3:4.4+1.4*q+RD(14)*.8):(off?8:1)); cB.x=WB.x+(off!==dz?.6:0); } }
      if(PL.read){ const E=d>0?DL[0]:DL[3]; S.eng=S.eng.filter(e=>e.d!==E); E.blocked=false; E.shed=false; E.role='read'; E.rx0=E.x; E.crash=window.LAB&&LAB.crash!=null?!!LAB.crash:RD(19)<.5;   /* the play lab can set what he does */ S.read.E=E; if(E.crash){ E.acc*=1.6; E.vmax*=1.1; } E.sit=PL.read.wide&&!E.crash?PL.read.keep[1]:null;   /* (12-23) the power read: an end who stays for the quarterback closes down on his lane inside, so the back is round him */
       
        /* (12-08) seven times in ten he hides it for a beat: a crasher sits first, as if staying home, then goes; a man staying
           home steps down inside, as if crashing, then sits on the QB. The play lab can ask for one or the other (LAB.look). */
        /* (12-08) how well he hides it is his run-stop rating (user: 'a better defender should be harder to read'): a weak end
           shows it about half the time and only for a beat; a great one nearly always, and until late in the mesh */
        { const q=Df(E,'stop'), dz=window.LAB&&LAB.look!=null?!!LAB.look:RD(20)<.45+.5*q; E.rLook=dz?(E.crash?'sit':'squeeze'):null; E.rT=dz?.22+.28*q+RD(21)*.25:.12; }
        /* (12-08) THE SCRAPE EXCHANGE (user: 'how do we make it hard to determine what the read is?'): about a third of the
           time he crashes (more with a better backer), the backer on his side loops outside him to take the QB. The end says keep and the keep runs into
           the backer: a QB who watches the backer too sees him scrape. The play lab can ask for it (LAB.scrape). */
        if(E.crash){ const L=d>0?LB[0]:LB[1]; if(L&&(window.LAB&&LAB.scrape!=null?!!LAB.scrape:RD(22)<.1+.45*Df(L,'stop'))){ const sd=Math.sign(E.rx0)||1; L.role='scrape'; L.scr=[E.rx0+sd*1.3,1.1]; S.read.L=L; } }
        const o=ols.find(q=>q.blocking===E); if(o){ o.blocking=null; o.climb=d>0?LB[0]:LB[1]; o.role='climb'; } }
      else { const r={WA,WB,TE}[PL.rpo.who], e=PL.rpo.route[PL.rpo.route.length-1], ex=r.x+e[0], ey=r.y+e[1]; S.read.r=r; if(r===TE){ TE.role=null; TE.climb=null; }
        const C=PL.rpo.read==='cb'?CB.slice().sort((a,b)=>Math.abs(a.x-r.x)-Math.abs(b.x-r.x))[0]:[...LB,...SF].sort((a,b)=>Math.hypot(a.x-ex,a.y-ey)-Math.hypot(b.x-ex,b.y-ey))[0];
        /* (12-08) THE READ MAN IS LEFT ALONE (he was blocked by a climbing lineman about 5 reps in 6, so what he did hardly
           mattered to the handoff): a man climbing to him takes the other backer, a double team stays on its man */
        if(C&&C.pos==='LB'){ const alt=LB.find(l=>l!==C)||null; [...ols,TE].forEach(o=>{ if(o.climb===C) o.climb=alt; }); S.eng.forEach(e=>{ if(e.climbTo===C) e.climbTo=null; }); }
        if(C){ S.read.C=C; const q=Df(C,'cov'), dz=PL.rpo.read==='cb'&&C.rpDz!=null?C.rpDz:(window.LAB&&LAB.look!=null?!!LAB.look:RD(16)<.45+.5*q); C.rDz=dz;   /* (12-08) the better he is, the more he hides it */
          /* (12-08) THE BACKER ON THE SLANT: a biter mostly drops first and comes up late; a man who sits mostly takes a false
             step up first, then gets back into the window. The play lab can set which he is (LAB.bites) and how he shows it. */
          /* (12-08/09) the corner on the slant man plays outside him, up in his face or off: the window inside is the backer's
             (a corner squatting in it took a right throw in four; one always off gave away a throw made at the snap) */
          if(PL.rpo.read!=='cb'){ const cb=CB.slice().sort((a,b)=>Math.abs(a.x-r.x)-Math.abs(b.x-r.x))[0]; if(cb&&r!==TE){ const sd=Math.sign(r.x)||1; cb.press=false;
              cb.role='man'; cb.man=r; cb.olev=1; cb.press=cb.rpPress!=null?cb.rpPress:(window.LAB&&LAB.press!=null?!!LAB.press:true);
              if(cb.press){ cb.cush=1.1; cb.cushT=null; cb.y=r.y+1.1; cb.x=r.x+sd*0.7; } else { cb.cush=Math.max(cb.cush||0,4.5); cb.cushT=1.6; cb.y=r.y+cb.cush; cb.x=r.x+sd*1.4; } }
            C.bites=window.LAB&&LAB.bites!=null?!!LAB.bites:RD(17)<.5; C.rOpen=C.bites;
            /* (12-09) a man who sits sits IN THE WINDOW, where the slant is caught, not off with a man of his own */
            if(!C.bites){ const a=PL.rpo.route[0], b=PL.rpo.route[PL.rpo.route.length-1]; C.role='window'; C.man=null; C.react=Math.min(C.react||.25,.15); C.win=[r.x+a[0]+(b[0]-a[0])*.45,r.y+a[1]+(b[1]-a[1])*.45]; C.wA=[r.x+a[0],r.y+a[1]]; C.wB=[r.x+b[0],r.y+b[1]]; } if(dz){ if(C.bites) C.biteFrom=.3+.15*q+RD(18)*.2; else C.biteTo=(.36+.15*q+RD(18)*.16)*(r===TE?KNOB('rpoStep',.6):1); }
            if(r===TE) [...LB,...SF].forEach(p=>{ if(p!==C) p.bites=false; }); }   /* (12-24) RPO stick: only the man being read comes up for the run (with everybody biting, throwing it every time was worth 7.4 yards), and his false step is short, as the throw is */
          /* THE CORNER ON THE BUBBLE: off him (throw it) or up on him (give it). Mostly he lines up the other way and shows it
             late: up in his face, then bails at the snap; or well off, then triggers downhill. The play lab can set which. */
          else { const off=C.rpOff!=null?C.rpOff:(window.LAB&&LAB.cb?LAB.cb==='off':RD(12)<.5); C.rOpen=off; C.role='man'; C.man=r; C.cush=off?8:1; if(off) C.cushT=2.2; C.press=!off&&!dz;
            C.y=r.y+(dz?(off?1.3:4.4+1.4*q+RD(14)*.8):C.cush);   /* (12-09) the man who triggers lines up off, but closer than a real off man: the better he is the deeper he can sit and still get there */ C.x=r.x+(off!==dz?.6:0); if(dz){ if(off) C.react=(C.react||.25)+.2-.12*q+RD(15)*.1; else { C.react=0.04+0.08*(1-q); C.cushT=.55; } } }   /* (12-09) up man lined up off: he triggers at the snap */ } } }
    S.press=null; S.gaps=null; S.pwEnd=0; S.lastAct=-9; S.preHole=null;
    S.P=P; S.QB=QB; S.RB=RB; S.rec=[WA,TE,WB,RB]; S.DL=DL; S.LB=LB; S.CB=CB; S.SF=SF; S.runCall=runCall;
    S.aw=null; S.P.forEach(p=>{ p.awm=false; p.mud=mudLvl(DIRT.get(dKey(p))||0); }); S.ball={holder:QB,air:null}; S.hold=null; S.qThrow=null; S.selR=null; S.drawR=null; S.slow=0; S.parts=[]; S.fx=null; S.stretch=null; S.bigHit=null; S.seq=null; S.pops=[]; S.drill=null; S.convoy=null; S.lastSeqT=-9; S.qbClean=0; S.loose=null; S.sig=null; S.bobble=null; S.catcher=null; S.secure=0; S.ps=null; S.plastered=false; S.jamDone=false; S.injury=null; S.qbSafe=0; S.picker=null; S.dove=false; S.flashT=null; S.pitchV=null; S.slipEnd=null; S.tgt=null; S.carrier=null; S.cut=null; S.cam={x:0,y:4}; S.t=0; S.over=false; S.msg=null; S.thrown=false; S.scram=false; S.qbDash=null; S.qbHome=null;
  }
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  /* BANJO (user 12-07: checkdowns to a back left open, the backer on him coming from the far side): the two second-level
     men in man on the tight end and the back trade them once they've read where each is going -- sooner the better they
     cover -- when that leaves each of them clearly closer to his man half a second on */
  function banjo(p,seen){ if(p.banjo||p.pos==='CB'||!p.man||!/^(TE|RB)$/.test(p.man.pos)||seen<.3+.4*(1-Df(p,'cov'))||seen>1.4) return;
    const q=S.P.find(o=>o!==p&&o.side==='d'&&!o.down&&!o.banjo&&o.role==='man'&&o.pos!=='CB'&&o.man&&o.man!==p.man&&/^(TE|RB)$/.test(o.man.pos)); if(!q) return;
    /* by the side each man is heading to, not by who is nearer (user 12-07: a back still deep in the backfield always looked
       further off than the tight end right in front of the near backer, so the near backer took the tight end and the far one
       chased the back across the field). The two are paired left with left at the snap; once it is clear which way each is heading (a second ahead), the
       backer on the side the back is going to takes him. */
    const ax=p.man.x+p.man.vx*1.2, bx=q.man.x+q.man.vx*1.2;
    if(Math.abs(ax-bx)>1.5&&(p.x<q.x)!==(ax<bx)){ const m=p.man, c=p.cush; p.man=q.man; p.cush=q.cush; q.man=m; q.cush=c; p._tk=q._tk=null; p.banjo=q.banjo=true; } }
  /* (12-23, user: "a defender with 99 coverage and a receiver with 99 route running should be about equally matched") EQUALS ARE EVEN: the head starts below only count for a man who is
     better than the one on him: nothing at equal ratings, all of it from 5 points better */
  const over=(mine,his)=>clamp((mine-his)/KNOB('evenW',.11),0,1);
  /* (12-22, user: route running "that low") A SHARP ROUTE RUNNER'S WINDOW STAYS OPEN: a zone or deep man breaks on a ball thrown to a receiver over 77 Route a beat late,
     .09 s behind for a 99 against a 92, .14 against a 77. Against a man as good as he is, nothing. In man coverage nothing changes (99 v 99 is even there already) */
  const soldLag=p=>{ const r=S.tgt; return r&&r.pos==='WR'&&r.a&&p.pos!=='DL'&&(p.role==='zone'||p.role==='deep')&&!p.plaster?KNOB('sellK',.15)*clamp((A(r,1)-.5)*2,0,1)*(1.4-.9*Df(p,'cov'))*over(A(r,1),Df(p,'cov')):0; };
  function track(p,m,dt){ if(p._tk!==m){ p._tk=m; p.mvx=m.vx; p.mvy=m.vy; } const k=Math.min(1,dt*1.6*Math.exp(2.4*Df(p,'cov')-KNOB('rrSep',2.4)*(RR(m)-RRP(m)))*(p.side==='d'&&!S.carrier?KNOB('covRead',1):1));   /* covRead (12-14 scoring) */   /* reads a break in about .3 s at 70 coverage, .12 s at 85, .06 s at 97 */ p.mvx+=(m.vx-p.mvx)*k; p.mvy+=(m.vy-p.mvy)*k; }
  function steer(p,tx,ty,dt,vmax){ const dx=tx-p.x, dy=ty-p.y, d=Math.hypot(dx,dy); const want=d<.2?0:Math.min(vmax||p.vmax,d*6.5);
    const wx=d>0?dx/d*want:0, wy=d>0?dy/d*want:0; let ax=wx-p.vx, ay=wy-p.vy; const am=Math.hypot(ax,ay); let lim=p.acc*dt;
    /* TURNING WITH A BREAK, in coverage before the ball is out: a cover man's hips are his coverage, so a sharp change of
       direction comes at .8 of his pull for a poor one and 1.25 for a great one. Running straight is his speed alone. */
    if(p.turn&&!S.carrier&&!S.ball.air){ const cv=Math.hypot(p.vx,p.vy); if(cv>2&&want>0&&(p.vx*wx+p.vy*wy)/(cv*want)<.7) lim*=p.turn; }
    if(p.side==='d'&&p.pos!=='DL'&&(p.role==='man'||p.role==='zone'||p.role==='deep')&&!S.carrier&&!S.runCall) lim*=KNOB('covAcc',1);   /* covAcc (12-14 scoring) */
    if(am>lim){ ax=ax/am*lim; ay=ay/am*lim; }
    p.vx+=ax; p.vy+=ay; }
  const inb=(x,y)=>[clamp(x,FC-SIDE+1.2,FC+SIDE-1.2),Math.min(y,S.goal+9.2)];
  /* THE ANGLE (12-23): once a man is loose in the open field, a defender runs for the first spot he can reach before him, not for where he is now. Nobody runs any faster: it is the
     line he takes. One who can't get there at all runs for the goal line in front of him. (The league's games: of the gains of 40 yards or more 92 in 100 went all the way, in the NFL 38.) */
  function angleTo(p,c){ const dx=c.x-p.x, dy=c.y-p.y, v=p.vmax*.985, a=c.vx*c.vx+c.vy*c.vy-v*v, b=2*(dx*c.vx+dy*c.vy), q=dx*dx+dy*dy; let t=9;
    if(Math.abs(a)<.02){ if(b<-.01) t=-q/b; } else { const D=b*b-4*a*q; if(D>=0){ const r=Math.sqrt(D), t1=(-b-r)/(2*a), t2=(-b+r)/(2*a), lo=Math.min(t1,t2), hi=Math.max(t1,t2); t=lo>0?lo:hi>0?hi:9; } }
    return Math.min(t,KNOB('chaseMax',4)); }
  /* WHERE HE WILL BE (12-29): after a catch the chase was run at where the man with the ball was heading that very moment, so they ended up behind him. He is taken to straighten up the field little by little, the sideline holds him,
     and a defender runs for the first spot of that path he can reach, at the speed on his card; if there is none, for the one he comes nearest to */
  function meet(p,c){ const v=p.vmax*.985, k=Math.exp(-.125), u=Math.max(Math.hypot(c.vx,c.vy),(c.vmax||7.3)*.85); let x=c.x, y=c.y, vx=c.vx, b=[x,y], bd=99;
    for(let q=.1;q<=4;q+=.1){ vx*=k; if(Math.abs(x+vx*.1-FC)>SIDE-1) vx=0; x+=vx*.1; y+=Math.sqrt(Math.max(0,u*u-vx*vx))*.1; const e=Math.hypot(x-p.x,y-p.y)-v*q; if(e<bd){ bd=e; b=[x,y]; } if(e<=.4) break; } return [clamp(b[0],FC-SIDE+.6,FC+SIDE-.6),Math.min(b[1],S.goal-.5)]; }
  /* THE LAST MAN (12-23): the deepest defender still in front of the runner does not charge up with everybody else. He comes to within a few yards, squares up, and gives ground until the runner
     gets to him, so the others have time to come from behind. (In half of the breakaways there was nobody left ahead of the runner 15 yards past the line.) */
  function lastMan(c){ if(!KNOB('last',9)||!c||S.goal-c.y<14||c.y<(c===S.QB?1:-1)) return null; if(S.lmT===S.t&&S.lmA===S.P) return S.lmP; let b=null; for(const p of S.P) if(p.side==='d'&&p.pos!=='DL'&&!p.down&&p.y>c.y+1.5&&!(p.missed&&S.t<(p.upAt||0))&&!(p.lockedBy&&dist(p,p.lockedBy)<1.6)&&(!b||p.y>b.y)) b=p; S.lmT=S.t; S.lmA=S.P; S.lmP=b; return b; }
  /* a finger-drawn route, thinned to its corners (Douglas-Peucker, eps in yards) */
  const rdp=(pts,eps)=>{ if(pts.length<3) return pts; const a=pts[0], b=pts[pts.length-1], dx=b[0]-a[0], dy=b[1]-a[1], L=Math.hypot(dx,dy)||1e-6; let mi=0, md=0;
    for(let i=1;i<pts.length-1;i++){ const d=Math.abs(dy*pts[i][0]-dx*pts[i][1]+b[0]*a[1]-b[1]*a[0])/L; if(d>md){ md=d; mi=i; } }
    return md>eps?[...rdp(pts.slice(0,mi+1),eps).slice(0,-1),...rdp(pts.slice(mi),eps)]:[a,b]; };
  /* DRAW HIS ROUTE (user 11-25): before the snap on a pass, put a finger on a receiver, back or
     tight end and draw where he goes, or tap him and then draw. A blocker who gets a route goes out on it. */
  function drawOK(){ return S.phase==='pre'&&!S.runCall&&!S.jet; }   /* every mode: season, quick game and head to head (user 11-25) */
  /* ROUTES BY ROUTE RUNNING: a receiver runs at a point just ahead of him on his route, .1 yds for a great route runner
     (right to the corner) to 1.5 for a poor one (round it). At a break of more than 35 degrees he cuts, his pull 1.6 to 7
     times as strong for a moment, and a good one plants his foot to do it. */
  /* (12-10) a back runs his routes off his Elusiveness, on a back's scale below the receivers' (.15 to .6) */
  /* (12-22, even ratings) THE PACE TO THE HOLE on a run: every back hits it at the same pace (an 88), no quarterback any faster, and his own Speed takes over in the first 10 yards past the line */
  const runPace=p=>{ const rr=KNOB('rbRamp',10); if(!rr||!p.a||!S.runCall||S.ret||p!==S.carrier||p.y>=rr) return p.vmax; const s=p.pos==='RB'?p.a[0]:p.pos==='QB'&&KNOB('qbSpd',1)&&p.a[2]>88?Math.min(96,p.a[2]):null; return s==null?p.vmax:fromU(88+(s-88)*Math.max(0,p.y)/rr); };
  const QBRUN=q=>q.a?fromU(Math.min(96,q.a[2])):5.1+A(q,2)*2.1;
  /* (12-22, even ratings) THE TIGHT END'S BLOCK ON A PASS: lined up tight, on his way out he gets a piece of the end rusher, who then comes slower. A 77 or lower changes nothing; a 99 takes three quarters off */
  const teMan=()=>S.P.find(p=>p.side==='o'&&p.pos==='TE');
  const teEnd=()=>{ const T=teMan(); if(S.runCall||!T||Math.abs(T.x0)>7||T.chipT) return null; if(S._teE&&S._teE[0]===T) return S._teE[1]; const sd=Math.sign(T.x0)||1, e=S.P.filter(d=>d.side==='d'&&d.pos==='DL').sort((a,b)=>b.x*sd-a.x*sd)[0]||null; S._teE=[T,e]; if(e&&A(T,0)>.5) dust(e,4); return e; };
  /* what a defender goes by. (12-23, Bryan: "seems like it would make them super overpowered if you are nerfing the defenders") Nobody covers a receiving back late any more: what a great one has is his own, his
     body on a short ball (bodyRB) and the first man to him (firstMan) */
  const look=(p,m,dt)=>{ track(p,m,dt); return m; };
  /* (12-23, user: "id also like them to be better at blitz pickup i liked that feature") THE BLITZ GETS PICKED UP. With a back over 77 Receiving, a backer who comes free is seen: an 85 sees every one, an
     80 about four in ten, a 77 or lower none, as it always was. A back the play sends out still goes out (user 12-04: he runs his route, blitz or not; he is the quick throw against a blitz) and points the man
     out, so the lineman with nobody of his own comes off his double team and takes him. On a play that keeps the back in, or has him block first, he takes the man himself, and in an all-out blitz the
     lineman has the other one. How long the man is held is the back's Receiving against that man's run stopping; while he is held the rest of the line, each with one man, holds up longer too.
     All it buys is time: nothing is ever thrown for the player */
  const pkK=()=>S.RB&&S.RB.a?clamp((A(S.RB,3)-.5)*2,0,1):0;
  function pickSet(){ const R=S.RB, PL=PLAYS[S.call]; S.pk=null; if(R){ R.pick=null; R.pickTill=null; } S.P.forEach(p=>{ if(p.pos==='OL') p.pick=null; });
    if(!KNOB('pkOn',1)||S.runCall||!R||!R.a||PL.scr||PL.flea||PL.block||(S.draws&&S.draws[23]!=null?S.draws[23]:Math.random())>=(A(R,3)-.5)*KNOB('pkSee',5.5)) return;
    const B=S.LB.filter(d=>!d.down&&d.role==='blitz').sort((a,b)=>dist(a,S.QB)-dist(b,S.QB)); if(!B.length) return; S.pk={till:null};
    if(!R.custom&&(R.role==='protect'||(PL.chk&&PL.chk.who==='RB'))&&Math.abs(R.x)<4&&R.y<-2.5) R.pick=B.shift();
    const f=B[0]; if(!f) return; const E=S.eng.filter(e=>e.dbl), e=E.sort((a,b)=>Math.abs(a.o.x-f.x*.5)-Math.abs(b.o.x-f.x*.5))[0]; if(!e) return;
    S.eng=S.eng.filter(q=>q!==e); const w=S.eng.filter(q=>q.d===e.d); if(w.length===1) w[0].dbl=false; e.o.blocking=null; e.o.pick=f; e.o.pickTill=null; }
  /* a man is dealt with: the others up front come slower, by up to pkLine for a 99, about a third of that for an 85 */
  /* the block is over, for whatever reason: the man he had is loose again and needs a beat to get off it. (Until 12-23 a throw
     or a run ended the block for the blocker only: his man stayed tied to him, slowed, sometimes to the whistle) */
  const pickOff=(p,t)=>{ const f=p.pick; if(f&&f.lockedBy===p){ f.lockedBy=null; f.blocked=false; f.recover=t+.25; } p.pick=null; };
  /* two linemen never stand on one spot: going past another one he takes the side he came from, and reaches from there */
  const pickBeside=(p,x,y)=>{ S.P.forEach(o=>{ if(o!==p&&o.pos==='OL'&&!o.down&&Math.abs(o.y-y)<1&&Math.abs(o.x-x)<.85) x=o.x+(p.x<o.x?-.85:.85); }); return x; };
  const pickHelp=()=>S.pk&&S.t<(S.pk.till??1.6)?1-KNOB('pkLine',.35)*pkK():1;
  /* where the man picking him up goes; null once he is done with him (a back's route then starts from where he stands) */
  function pickGo(p,t){ const f=p.pick, Q=S.QB, L=Math.max(.01,dist(f,Q)), d=dist(p,f), rb=p===S.RB, go=()=>{ pickOff(p,t); if(rb) p.rdelay=Math.max(t,p.chipT||0); return null; };
    if(rb){ p.x0=p.x; p.y0=p.y; p.leg=0; p.seg=undefined; p.rdelay=p.pickTill!=null?p.pickTill:t+1; }   /* a throw to him while he blocks comes to where he stands */
    if(p.pickTill!=null) return t>=p.pickTill||f.down||f.lockedBy!==p?go():[f.x,f.y-.7];
    if(f.down||f.role!=='blitz'||f.lockedBy||L<1.1||t>2.6) return go();
    if(d<(rb?1.15:pickBeside(p,f.x,f.y-.7)!==f.x?1.55:1.25)){ const e=A(S.RB,3)-Df(f,'stop'); p.pickTill=t+clamp((rb?KNOB('pkHold',1.1):KNOB('olHold',.9))+KNOB('pkEdge',1.4)*e+gauss()*.15,.35,2.2); S.pk.till=Math.max(S.pk.till||0,p.pickTill+.4); f.blocked=true; f.lockedBy=p; f.picked=true; f.vx*=.15; f.vy=.6+2*Math.max(0,e); p.facing=FACE[dir4(f.x-p.x,f.y-p.y)]; f.facing=OPP[p.facing]; dust(f,9); return [f.x,f.y-.7]; }
    if(d<2.4) return [f.x+(Q.x-f.x)*.2,f.y-.5]; if(!rb) return [Q.x+(f.x-Q.x)*.62,Math.min(-.9,Q.y+(f.y-Q.y)*.62)]; const k=Math.min(2.4,L*.5)/L; return [Q.x+(f.x-Q.x)*k,Q.y+(f.y-Q.y)*k]; }
  const RR=p=>p.pos==='WR'?A(p,1):p.pos==='TE'?.35:p.pos==='RB'&&p.a?.15+.45*A(p,1):.3;
  /* (12-21, user: "a defender with 99 coverage and a receiver with 99 route running should be about equally matched") SEPARATION
     AT THE BREAK: how fast the man on him reads his cut is now his coverage against the receiver's route running, not his
     coverage alone. RRP is the route running a cover man's read was set for (an 85 receiver, a back's 85, the tight end's flat
     one), so an 85 against an 85 reads exactly as before and a 99 against a 99 the same; a 99 route runner holds an 85 cover
     man's read about twice as long, a 65 lets him read it three times as fast */
  const RRP=p=>p.pos==='WR'?.682:p.pos==='TE'?.35:p.pos==='RB'&&p.a?.457:.3;
  const manOf=p=>S.P.find(d=>d.side==='d'&&!d.down&&d.man===p&&d.role==='man')||null;
  /* run out of room at the sideline, he turns up it with what's left */
  /* (12-10) THE BACKER WHO SITS covers the slant's lane, not one spot on it: underneath it, a step ahead of the receiver,
     from just past the break to past halfway. A ball thrown early, before he shows what he is, is thrown at him */
  function winPt(p){ const r=S.read&&S.read.r; if(!r||!p.wA) return p.win; const ax=p.wA[0], ay=p.wA[1], bx=p.wB[0]-ax, by=p.wB[1]-ay, L2=bx*bx+by*by||1, u=clamp(((r.x-ax)*bx+(r.y-ay)*by)/L2,0,1), v=clamp(u+1.6/Math.sqrt(L2),0.12,0.6); return [ax+bx*v,ay+by*v-0.3]; }
  function routeTail(px,py,x,y,left){ const dx=x-px, dy=y-py, l=Math.hypot(dx,dy); if(l<.01||dy<-.35*l||left<=0) return inb(x,y); const ux=dx/l, uy=dy/l, [qx,qy]=inb(x+ux*left,y+uy*left), past=Math.abs(x+ux*left-qx); return past>.05?inb(qx,qy+past):[qx,qy]; }
  function routeTarget(p){ if(!p.route) return null; const v=p.vmax, d=Math.max(0,S.t-.05-(p.rdelay||0))*v+.1+(1-RR(p))*1.4; let left=d, x=p.x0, y=p.y0, k=0;
    let px=p.x0, py=p.y0;
    for(const [rx,ry] of p.route){ const tx=p.x0+rx, ty=p.y0+ry, seg=Math.hypot(tx-x,ty-y); if(left<=seg){
        const L=p.leg||0; if(k>L&&p.route[L]){ const pts=[[0,0],...p.route], ax=p.x0+pts[L][0], ay=p.y0+pts[L][1], cx=p.x0+pts[L+1][0], cy=p.y0+pts[L+1][1], ll=Math.hypot(cx-ax,cy-ay)||1;
          /* THE BREAK IS MADE when he reaches the corner, near enough (a poor route runner rounds it from up to 2 yds out) or
             level with it along his stem however far off the line a jam or the last cut left him. Before, only the first counted:
             a man a foot off the line ran on to the point past the corner, stopped there and waited for the route clock to run out. */
          const pr=((p.x-cx)*(cx-ax)+(p.y-cy)*(cy-ay))/ll; if(Math.hypot(p.x-cx,p.y-cy)>.05+(1-RR(p))*2.2&&pr<-.15) return inb(cx+(cx-ax)/ll*1.2,cy+(cy-ay)/ll*1.2); p.leg=L+1; if(L===0&&S.read&&S.read.kind==='rpo'&&S.read.r===p){ p.brkT=S.t; S.P.forEach(c=>{ if(c.side==='d'&&c.man===p&&c.press&&c.olev&&!(c.stall>S.t)) c.stall=S.t+0.5+0.25*(1-Df(c,'cov')); c.stallHard=S.t+.15+.12*(1-Df(c,'cov')); }); }   /* the hip turn: nearly stopped for a beat, then half speed */   /* (12-09) the corner pressing on his outside hip has to turn when the slant breaks inside: a step lost, less the better he covers */ }
        const f=left/seg; brk(p,k); return inb(x+(tx-x)*f,y+(ty-y)*f); } left-=seg; px=x; py=y; x=tx; y=ty; k++; }
    return p.settle?inb(x,y):routeTail(px,py,x,y,left); }
  function brk(p,k){ if(p.seg===undefined){ p.seg=k; return; } if(k===p.seg) return; p.seg=k;
    const rr=RR(p);
    { const pts=[[0,0],...p.route], a=pts[k-1], b=pts[k], c=pts[k+1]; if(a&&b&&c){ const ux=b[0]-a[0], uy=b[1]-a[1], vx=c[0]-b[0], vy=c[1]-b[1], lu=Math.hypot(ux,uy)||1, lv=Math.hypot(vx,vy)||1, cos=(ux*vx+uy*vy)/(lu*lv);
      if(cos<.95){ p.brkChk=S.t+.3; { const m=manOf(p); p.brkD=m?dist(m,p):null; } p.cutUntil=S.t+.16+(1-rr)*.14; p.cutK=1.6+5.4*rr; if(rr>.4){ p.plantUntil=S.t+.1+rr*.06; p.plantDir=Math.sign(ux*vy-uy*vx)||1; } } } }
    /* (user 12-07) no more freezing the defenders at every corner: a cut costs the man on him his read and his turn, both by his coverage */ }
  /* (12-29) THE CRACK BLOCK is thrown from the front or the side, never into a man's back: a backer who has already come past him (a blitz), is down or has a blocker is let go, and he takes the nearest man still in front of him */
  function crkNext(p){ const f=S.P.filter(d=>d.side==='d'&&!d.down&&!d.lockedBy&&d.pos!=='DL'&&d.y>p.y+.2&&dist(d,p)<7).sort((a,b)=>dist(a,p)-dist(b,p))[0]; if(f) p.climb=f; return !!f; }
  /* (12-21) THE BACK'S OPTION ROUTE: at five yards he breaks away from the nearest man, in or out */
  function optBreak(p){ p.optDone=true; if(window.LAB) LAB.optN=(LAB.optN||0)+1; const n=S.P.filter(d=>d.side==='d'&&!d.down&&d.pos!=='DL'&&dist(d,p)<6).sort((a,b)=>dist(a,p)-dist(b,p))[0], e=p.route[p.route.length-1];
    const dir=n&&Math.abs(n.x-p.x)>.3?(n.x>p.x?-1:1):(p.x>=FC?1:-1); p.route=p.route.concat([[e[0]+dir*5,e[1]+.6]]); }
  /* (12-21) THE SCRAMBLE DRILL: once the QB slips a rusher his receivers break off their routes. A man already deep runs on
     deep; the rest come back toward the side he got out to, or carry on across; each takes whichever of those spots has the
     most room (the nearest defender furthest off), looked at again every .35 s */
  function drillPt(p,t){ const Q=S.QB, D=S.P.filter(d=>d.side==='d'&&!d.down&&d.pos!=='DL'), room=(x,y)=>Math.min(9,...D.map(d=>Math.hypot(d.x-x,d.y-y)));
    if(!p.dpt||t>=p.dptT){ const dir=S.drill.dir, c=[]; if(p.y>11) c.push([p.x+(p.x>FC?1:-1)*1.5,p.y+6]);
      c.push([Q.x+dir*5+(p.x-Q.x)*.35,Math.max(Q.y+6,Math.min(p.y,12))]); c.push([p.x+dir*4,p.y+1.5]); c.push([p.x,p.y+4]);
      let best=null, bs=-1; c.forEach(([x,y])=>{ const q=inb(x,y), s=room(q[0],q[1]); if(s>bs){ bs=s; best=q; } }); p.dpt=best; p.dptT=t+.35; }
    return p.dpt; }
  /* (12-21, user: "on all of the screens the runner gets out in front of the blockers. And they don't actually follow the
     blockers down the field ... make it so that they stay behind the blockers best they can, unless they juke") THE CONVOY:
     caught on a screen, he stays a step behind his blockers (the linemen out in front, anyone walling off for it) at their
     pace, and once the nearest one has his man, goes round the block on the side away from him. A juke ends it, and so do
     no blocker left in front of him, a free man on him or 3.2 s; then he runs as anyone would */
  function startConvoy(r){ const PL=PLAYS[S.call]; if(S.runCall||!(PL.scr||(PL.block&&Object.values(PL.block).includes('wall')))) return;
    const bl=S.P.filter(o=>o.side==='o'&&o!==r&&(o.scrSpot||o.role==='wall')); if(bl.length){ S.convoy={c:r,t0:S.t,bl}; if(window.LAB) LAB.convoyN=(LAB.convoyN||0)+1; } }
  function convoyAim(c,q){ if((S.cut&&S.cut.t0>=q.t0)||(S.lastAct||-9)>=q.t0||(S.lastSeqT||-9)>=q.t0||S.t-q.t0>3.2) return null;   /* a cut, a truck or any move of his own ends it */
    if(S.P.some(d=>d.side==='d'&&!d.down&&!(d.lockedBy&&dist(d,d.lockedBy)<1.4)&&!(d.blocked&&!d.shed)&&dist(d,c)<1.5&&d.y>c.y-.4)) return null;
    const B=q.bl.filter(o=>!o.down&&o.y>c.y+.35&&Math.abs(o.x-c.x)<6.5&&dist(o,c)<8); if(!B.length) return null;
    const L=B.sort((a,b)=>dist(a,c)-dist(b,c))[0], f=S.P.find(d=>d.side==='d'&&!d.down&&d.lockedBy===L&&dist(d,L)<1.6);
    if(f){ const sd=Math.sign(L.x-f.x)||(L.x>=c.x?1:-1); return [L.x+sd*1.3,L.y+1.2]; }
    return [L.x,Math.max(L.y-1.2,c.y+.35)]; }
  function carrierAim(c){
    if(S.cut&&S.t<S.cut.until) return [c.x+S.cut.dir*3.2,c.y+.8];
    if(S.convoy&&S.convoy.c===c){ const f=convoyAim(c,S.convoy); if(f) return f; if(window.LAB) LAB.convoyT=(LAB.convoyT||0)+(S.t-S.convoy.t0); S.convoy=null; }
    const D=S.P.filter(p=>p.side==='d'&&!p.down&&!p.seqd), free=p=>!((p.blocked&&!p.shed)||(p.lockedBy&&dist(p,p.lockedBy)<1.4));
    /* SLIDE OFF A MAN IN THE WAY: anyone just ahead of him and close pushes his line sideways, away from that man, so he
       runs round a lineman locked in a block or a defender in the hole instead of into him */
    const slide=(tx,ty)=>{ const lx=tx-c.x, ly=ty-c.y, ll=Math.hypot(lx,ly)||1; let push=0;
      for(const p of D){ const dx=p.x-c.x, dy=p.y-c.y, d=Math.hypot(dx,dy); if(d>2.2||d<.05) continue; const ahead=(dx*lx+dy*ly)/ll; if(ahead<-.2) continue;
        const side=(dx*ly-dy*lx)/ll; push+=(side>0?-1:1)*(2.2-d)/2.2*(1.1-Math.min(1,Math.abs(side)/1.2)); }
      return [clamp(tx+push*1.8*(ly/ll),FC-SIDE+1.6,FC+SIDE-1.6), ty-push*1.8*(lx/ll)*.3]; };
    /* THE PLAY'S PATH TO ITS GAP, through the line. He keeps to it unless the gap is gone: a free man (not held by a block)
       who can get to the next point of the path before he does. Then, and once he's through, it's open field. */
    if(c.path&&c.path.length){ while(c.path.length&&Math.hypot(c.path[0][0]-c.x,c.path[0][1]-c.y)<1) c.path.shift();
      if(c.path.length){ const [tx,ty]=c.path[0], tc=Math.hypot(tx-c.x,ty-c.y)/Math.max(4,runPace(c));
        if(c.chose==null&&D.some(p=>free(p)&&!fooled(p,c)&&Math.max(0,Math.hypot(p.x-tx,p.y-ty)-.8)/p.vmax<tc+.05&&Math.hypot(p.x-c.x,p.y-c.y)<5)) c.path=null; else return slide(tx,ty); } }
    /* OPEN FIELD. He looks down every line in front of him, never back toward his own goal (75 degrees either side of
       straight up the field at most), and for each asks how far he can get along it before a man can be there first:
       each defender's time to the spot (engaged blockers barely count) against his own. He takes the line that gets
       him furthest toward the end zone, with a little for room to spare and a little for not jinking about. */
    /* He also thinks one turn ahead: a line that keeps him clear for a few yards (a crosser carrying on across the field,
       away from the man trailing him) is worth those yards and then whatever is straight up the field from there. Turning
       costs him: the sharper the turn at speed, the longer before he's going the new way, and the closer they get. */
    const v=Math.max(4,runPace(c)), sp0=Math.hypot(c.vx,c.vy), hv=sp0||1, hx=c.vx/hv, hy=c.vy/hv, ac=(c.acc||16)*1.2, N=14;
    const turn=(ax,ay,bx,by,sp)=>2*Math.sin(Math.acos(clamp(ax*bx+ay*by,-1,1))/2)*sp/ac;
    const probe=(x0,y0,dx,dy,t0,n)=>{ let run=0, room=9;
      for(let L=1;L<=n;L++){ const px=x0+dx*L, py=y0+dy*L; if(Math.abs(px-FC)>SIDE-.8) break; const tc=t0+L/v; let m=9;
        for(const p of D){ const dd=Math.hypot(p.x-px,p.y-py), vd=Math.hypot(p.vx,p.vy), cs=vd>1&&dd>.01?(p.vx*(px-p.x)+p.vy*(py-p.y))/(vd*dd):0;
          const td=Math.max(0,dd-.75)/(free(p)?p.vmax:1.6)+.06+.16*(1-cs)/2+(free(p)?0:.25); if(td-tc<m) m=td-tc; }
        if(m<room) room=m; if(m<.15) break; run=L; if(py>=S.goal){ run+=3; break; } }
      return {run,room}; };
    let best=null,bs=-1e9;
    for(let a=-75;a<=75;a+=7.5){ const r=a*Math.PI/180, dx=Math.sin(r), dy=Math.cos(r), t1=sp0>1?turn(hx,hy,dx,dy,sp0):0, L1=probe(c.x,c.y,dx,dy,t1,N);
      let gain=L1.run*dy;
      if(dy<.97) for(const k of [3,5,7,9]){ if(k>L1.run) break; const L2=probe(c.x+dx*k,c.y+dy*k,0,1,t1+k/v+turn(dx,dy,0,1,v),N-k); gain=Math.max(gain,k*dy+L2.run); }
      const sc=gain+Math.min(L1.room,1)*.9+(dx*hx+dy*hy)*.4;
      if(sc>bs){ bs=sc; best=[c.x+dx*3.5,c.y+dy*3.5]; } }
    return best?slide(best[0],best[1]):best; }
  const SEQ={truck:{dur:.55,label:'Trucked'},stiff:{dur:.5,label:'Stiff arm'},juke:{dur:.38,label:'Juked'},spin:{dur:.48,label:'Spin move'},hurdle:{dur:.52,label:'Hurdle'},
    /* (12-11) the spectacular ones: scenes, so their length is the scene's; down = how long the man stays on the grass */
    xJuke:{label:'Broke his ankles',spec:1,down:2.4},xHurdle:{label:'Flying hurdle',spec:1,down:1.6},
    xTruck:{label:'Steamrolled',spec:1,down:2.6},xHoudini:{label:'Houdini',spec:1,down:1.8}};
  function pop(text,col,p,slow,big){ S.pops.push({text,col:col||'#FF8E1C',p,t0:S.t,big}); S.slow=Math.max(S.slow||0,S.t+(slow??(text==='Touchdown'?.9:.55))); }
  /* PARTICLES, in yards with a height, so they move with the field: dust, sparks, confetti */
  const DUST=['#8f8a80','#b8b2a6','#6d685f'], SPARK=['#FDFEFC','#F0CE26','#FDFEFC'], CONF=['#4C9EFF','#FF8E1C','#F0CE26','#4ade80','#D9325E','#FDFEFC'];
  function burst(x,y,n,o){ if(REC&&!o.foot) REC.ev.push([Math.round(S.t*1000),Math.round(x*100)/100,Math.round(y*100)/100,n,o]); for(let i=0;i<n;i++){ const a=Math.random()*P2, sp=(o.sp||2)*(.4+Math.random()*.8);
    S.parts.push({x:x+(o.dx||0),y,z:o.z||0,vx:Math.cos(a)*sp+(o.vx||0),vy:Math.sin(a)*sp*.6,vz:(o.vz??2)*(.5+Math.random()),g:o.g??9,life:(o.life||.6)*(.6+Math.random()*.7),age:0,col:o.cols[Math.floor(Math.random()*o.cols.length)],s:o.s||2,sh:o.sh,r0:o.r0||0,gr:o.gr||0,u:o.u}); } }
  const dust=(p,n,vx)=>burst(p.x,p.y,n||10,{cols:(GRD&&GRD.dust())||DUST,sp:2.2,vz:1.6,vx:vx||0,life:.55});
  const sparks=(p,n)=>burst(p.x,p.y,n||8,{cols:SPARK,sp:7,vz:.4,z:1.3,g:0,life:.24});
  /* (12-11, user: "particle effects ... unique to each one") EACH SPECTACULAR PLAY'S OWN EFFECTS, fired at moments in its
     scene from where that man is then (all through burst, so the replay has them too): Broke his ankles, turf thrown up off
     the cut and dust where the man sits down; Flying hurdle, an air trail under him and a ring of dust where he lands;
     Steamrolled, a spray of pixels at the contact, between the two of them (user 12-11: only there); Full extension, a
     spray of turf where he lands; Snatched it, a gold flash at the ball; Houdini, a puff of smoke where he was. (Rocket and
     Laser are drawn on the ball in flight.) */
  const TURF=['#7cb85a','#a3d36e','#5a8f3c','#6b4f2e','#8a6a3f','#4a3622'], SMOKE=['#e4e7ec','#c9ced6','#f4f6f9','#b5bbc5'];
  const SPFX={xJuke:[[.2,'cut','B'],[.5,'sit','A']],xHurdle:[[.14,'air','B'],[.26,'air','B'],[.38,'air','B'],[.56,'land','B']],xTruck:[[.11,'boom','AB']],
    xDive:[[.44,'skid','B']],xSnatch:[[.27,'glint','B']],xHoudini:[[.17,'smoke','B']]};
  function specBurst(kind,x,y,hip,ux){ const z=hip*PU*SC/(K*.6);   /* the scene's hip is in its own units (PU a pixel) */
    if(kind==='cut'){ burst(x,y,16,{cols:TURF,sp:3.4,vz:2.8,life:.7,s:3}); burst(x,y,6,{cols:DUST,sp:1.8,vz:1.2,life:.5}); }
    else if(kind==='sit'){ burst(x,y,18,{cols:DUST,sp:2.2,vz:1.1,life:.9,s:3}); burst(x,y,1,{cols:['#cfc8ba'],sh:'ring',sp:0,vz:0,g:0,r0:.3,gr:3.2,life:.5}); }
    else if(kind==='air') burst(x,y,6,{cols:['#FDFEFC','#dce7f5'],sp:.5,vz:0,g:0,z:z+.3,life:.32,s:2,vx:-ux*1.5});
    else if(kind==='land'){ burst(x,y,1,{cols:['#d8d1c2'],sh:'ring',sp:0,vz:0,g:0,r0:.4,gr:4,life:.5}); burst(x,y,14,{cols:DUST,sp:2.6,vz:1.4,life:.6}); }
    else if(kind==='boom'){ burst(x,y,18,{cols:['#FDFEFC','#FFE9A8','#FFC83D'],sp:5.5,vz:.3,g:0,z:z+1,life:.3,s:3}); burst(x,y,10,{cols:['#FDFEFC','#d7dde6'],sp:2.5,vz:.2,g:0,z:z+1,life:.45,s:2}); }   /* (12-11, user) only at the contact: a spray of pixels where they meet */
    else if(kind==='skid') burst(x,y,22,{cols:TURF,sp:2.6,vz:1.8,vx:ux*3.2,life:.7,s:3});
    else if(kind==='glint'){ burst(x,y,18,{cols:['#FFC83D','#FFE9A8','#FDFEFC'],sp:4.5,vz:0,g:0,z:z+2.6,life:.42,s:3}); burst(x,y,1,{cols:['#FFC83D'],sh:'ring',sp:0,vz:0,g:0,z:z+2.6,r0:.1,gr:3.4,life:.34}); }
    else if(kind==='smoke') burst(x,y,16,{cols:SMOKE,sh:'puff',sp:2.2,vz:.8,g:-.6,z:.4,life:1.1,s:3,gr:1.5}); }
  function specFx(q,name,t,L){ const T=SPFX[name], sc=SCENES[name]; if(!T||!sc) return; q.fxi=q.fxi||0;
    while(q.fxi<T.length&&t>=T[q.fxi][0]){ const [ft,kind,role]=T[q.fxi++], v=q.sdir==='up'||q.sdir==='down';
      /* 'AB': between the two men (the contact), at the height of their hips */
      const at=r=>{ const Rl=sc[r]; if(!Rl) return null; const e=sceneAt(Rl.k,Math.min(ft,sc.len)), o={}; sceneSpot(o,q.ax,q.ay,q.sdir,e[11],r==='A'?1:0,(e[18]||0)*(L||1),sc.wide); o.hip=e[1]; return o; };
      const ps=(role==='AB'?['A','B']:[role]).map(at).filter(Boolean); if(!ps.length) continue; const n=ps.length, m=k=>ps.reduce((u,p)=>u+p[k],0)/n;
      specBurst(kind,m('x'),m('y'),m('hip'),v?0:sceneDir(q.sdir)); } }
  function stepParts(dt){ if(!S.parts||!S.parts.length) return;
    for(const p of S.parts){ p.age+=dt; p.x+=p.vx*dt; p.y+=p.vy*dt; p.vz-=p.g*dt; p.z+=p.vz*dt; if(p.z<0){ p.z=0; p.vz*=-.25; p.vx*=.5; p.vy*=.5; } }
    S.parts=S.parts.filter(p=>p.age<p.life); }
  function startSeq(name,a,b){ const v=Math.hypot(a.vx,a.vy)||1; S.lastSeqT=S.t; xOff(a); xOff(b); if(S.hx){ xOff(S.QB); xOff(S.RB); S.hx=undefined; }
    S.seq={name,a,b,t0:S.t,a0:{x:a.x,y:a.y},b0:{x:b.x,y:b.y},ux:a.vx/v||0,uy:a.vy/v||1,sp:Math.max(3.5,v),lat:S.cut&&S.t<S.cut.until+.3?S.cut.dir:(b.x<a.x?1:-1),dur:SEQ[name].dur};
    if(SCENES[name]){ const q=S.seq; Object.assign(q,{scene:true,sdir:dir4(q.ux,q.uy),ax:a.x,ay:a.y,dur:SCENES[name].len});
      /* (12-11) a spectacular one: off a cut (juke, spin) he is still running up the field, and he steps the way he cut; the
         rest step away from the man. L is his right (1) or his left (-1) */
      if(SEQ[name].spec){ if(S.cut&&a.juke&&S.t<a.juke+.2&&name==='xJuke'){ q.sdir=q.uy>=-.5?'up':'down'; q.L=S.cut.dir*sceneDir(q.sdir); }
        else { const ds=sceneDir(q.sdir), v=q.sdir==='up'||q.sdir==='down'; q.L=v?((b.x-a.x)*ds<0?1:-1):((b.y-a.y)*ds>0?1:-1); } } }
    a.seqd=b.seqd=true; b.fxd=true; b.tried=S.t; if(SEQ[name].spec) pop(SEQ[name].label,SPEC_COL,a,SCENES[name].len,true); else pop(SEQ[name].label,'#FF8E1C',a,.22); dust(b,10); if(name==='truck'||name==='stiff'||name==='xTruck'){ sparks(b,8); if(a.side==='o'&&a.ri!=null) wear(a,name[0]==='x'?name.slice(1).toLowerCase():name,false); }
    if(window.MOVES){ MOVES.seq(S.seq,{K,SC,pw:a.side==='o'?pwOf(a):.4,t:S.t}); if(!S.seq.scene) MOVES.miss(b,a.x-b.x,a.y-b.y,S.t); } }   /* (12-23) which drawing of the move (v6-moves.js) */
  /* (user 12-21) THE FIELD SLOWS WITH A MOVE. While a move or a highlight plays, the man making it covers only part of the
     ground his full speed would take him in that time, so everyone else on the field moves at that same part of their pace
     until it ends (fk: the ground the move takes him over his full speed's, .15 at the least). Nobody gains on him while it
     plays and the move costs him no ground; the chasers see him going where the move takes him, at the slowed field's pace */
  const SEQ_GO={truck:1.2,stiff:1.3,spin:1,hurdle:1.9};   /* yds each plain move takes him the way he was going (runSeq); a juke is .55 up the field and 1.3 across */
  function fieldPace(q,p,dx,dy,len){ const d=Math.hypot(dx,dy), L=Math.max(.1,len), ok=isFinite(d), fk=ok?clamp(d/(L*Math.max(4,p.vmax||0)),.15,1):1, v=ok?d/(L*fk):0;
    q.fk=fk; q.fvx=ok?(d>.01&&v?dx/d*v:0):null; q.fvy=ok?(d>.01&&v?dy/d*v:0):null; }
  function seqPace(q){ let dx,dy;
    if(q.scene){ const sc=SCENES[q.name], e0=sceneAt(sc.B.k,0), e1=sceneAt(sc.B.k,sc.len), o0={}, o1={};
      sceneSpot(o0,0,0,q.sdir,e0[11],0,(e0[18]||0)*(q.L||1)); sceneSpot(o1,0,0,q.sdir,e1[11],0,(e1[18]||0)*(q.L||1)); dx=o1.x-o0.x; dy=o1.y-o0.y; }
    else if(q.name==='juke'){ dx=q.lat*1.3; dy=(q.uy>=-.5?1:-1)*.55; }
    else { const D=SEQ_GO[q.name]||0; dx=q.ux*D; dy=q.uy*D; }
    fieldPace(q,q.a,dx,dy,q.dur); }
  function runSeq(dt){ const q=S.seq, t=S.t-q.t0, a=q.a, b=q.b, k=Math.min(1,t/q.dur), side=q.ux>=0?'right':'left'; if(q.fk==null) seqPace(q);
    /* a moves D along the way he was going and L across it */
    const at=(D,L)=>{ a.x=q.a0.x+q.ux*D+q.uy*L*q.lat; a.y=q.a0.y+q.uy*D-q.ux*L*q.lat; };
    const whiff=()=>{ b.state=t<.28?'dive':'down'; b.facing=FACE[dir4(q.a0.x-q.b0.x,q.a0.y-q.b0.y)]; const m=Math.min(1,t/.25); b.x=q.b0.x+(q.a0.x-q.b0.x)*m; b.y=q.b0.y+(q.a0.y-q.b0.y)*m; };
    if(q.scene){ const sc=SCENES[q.name], qb=sceneAt(sc.B.k,Math.min(t,sc.len)); sceneSpot(a,q.ax,q.ay,q.sdir,qb[11],0,(qb[18]||0)*(q.L||1)); specFx(q,q.name,t,q.L);
      a.state='run'; a.facing=FACE[q.sdir]; b.state='down'; b.facing=OPP[a.facing];
      if(t>=q.dur){ const e=sceneAt(sc.A.k,sc.len); sceneSpot(b,q.ax,q.ay,q.sdir,e[11],1,(e[18]||0)*(q.L||1),sc.wide); b.state=q.name==='hurdle'?'down':SEQ[q.name].spec&&e[2]>0?'down':'downB'; } }
    else if(q.name==='truck'){ at(SEQ_GO.truck*k,0); a.state='truck'; a.facing=side; b.facing=side==='right'?'left':'right'; b.state=t<.36?'fallB':'downB'; b.ff=Math.min(2,Math.floor(t/.12)); b.x=q.b0.x+q.ux*1.5*k; b.y=q.b0.y+q.uy*1.5*k; }
    else if(q.name==='stiff'){ const away=q.b0.x>=q.a0.x?1:-1; at(SEQ_GO.stiff*k,0); a.state='stiff'; a.facing=away>0?'right':'left'; b.facing=away>0?'right':'left'; b.state=t<.4?'fallF':'down'; b.ff=Math.min(2,Math.floor(t/.13)); b.x=q.b0.x+away*1.1*k; b.y=q.b0.y+q.uy*.3*k; }
    /* a jab one way, a plant, then the hop the other way; his chest stays up the field the whole time */
    else if(q.name==='juke'){ const up=q.uy>=-.5?1:-1, f=up>0?'up':'down', jab=k<.3, L=jab?-.35*Math.sin(k/.3*Math.PI/2):-.35+1.65*Math.sin(Math.min(1,(k-.3)/.55)*Math.PI/2);
      a.x=q.a0.x+q.lat*L; a.y=q.a0.y+up*.55*k; a.facing=f; a.ph+=dt*12; a.state=k<.12||(k>.28&&k<.42)?'plant':'run'; a.plantDir=(k<.3?-q.lat:q.lat)*up; whiff(); }
    /* (12-08) planted and right round, low, through every way he can face (the painted spin move plays by its own clock) */
    else if(q.name==='spin'){ a.state='spinMove'; a.ph+=dt*14; at(SEQ_GO.spin*k,.35*Math.sin(k*Math.PI)); a.facing=['up','upRight','right','downRight','down','downLeft','left','upLeft','up'][Math.min(8,Math.floor(k*9))]; whiff(); }
    else if(q.name==='hurdle'){ at(SEQ_GO.hurdle*k,0); a.state='hurdle'; a._st0=S.t-(k<.2?0:k<.75?.15:.45); a.facing=side; a.lift=Math.sin(Math.PI*k)*24; whiff(); }
    if(a===S.QB&&S.ball.holder===a&&S.carrier!==a){ const lim=SIDE-.6; a.x=clamp(a.x,FC-lim,FC+lim); }   /* (user 12-14) the Houdini spin near the sideline: it stops at the line, as his escapes and slides do */
    if(t<q.dur&&q.fvx!=null){ a.vx=q.fvx; a.vy=q.fvy; }   /* what the chasers read of him while it plays (fieldPace) */
    if(t>=q.dur){ a.seqd=b.seqd=false; a.lift=0; a.state='run'; a.vx=q.ux*q.sp; a.vy=q.uy*q.sp; a.path=null;
      b.fxd=false; b.down=true; b.missed=true; b.upAt=S.t+(SEQ[q.name].down||1.1); if(b.state!=='downB') b.state='down'; if(q.v&&window.MOVES) MOVES.left(q,{K,SC,t:S.t}); if(/^(truck|stiff|xTruck)$/.test(q.name)) stumble(a,null);
      if(SEQ[q.name].spec){ const ds=sceneDir(q.sdir), v=q.sdir==='up'||q.sdir==='down', sp=Math.max(q.sp,a.vmax*.85); if(v){ a.vx=(q.L||1)*ds*.25*sp; a.vy=ds*.97*sp; } else { a.vx=ds*sp; a.vy=0; } specAfter(q.name,a,b); }
      S.seq=null; } }
  /* (12-11) WHAT A SPECTACULAR ONE DOES ON TOP of beating his man (who stays down longer, SEQ down):
     Broke his ankles: everyone near him bit on it too and stops dead for a beat; Flying hurdle: he lands in stride, flying
     (a burst); Steamrolled: the man is driven back into anyone behind him, who goes down with him; Houdini: the rushers
     near him stop dead through it (houdini), then the QB is off to the open side, 6 yds to a plain escape's 3.6, and no
     one can sack him for 1.9 s to a plain escape's 1.1 */
  function specAfter(name,c,b){ const t=S.t, ds=S.P.filter(p=>p.side==='d'&&p!==b&&!p.down&&!p.seqd&&!p.fxd);
    if(name==='xJuke'){ ds.filter(p=>dist(p,c)<4.5).forEach(p=>{ p.stall=t+.55; p.stallHard=t+.3; }); c.burst=t+.6; }
    else if(name==='xHurdle') c.burst=t+1.2;
    else if(name==='xTruck'){ ds.filter(p=>dist(p,b)<1.8).forEach(p=>{ p.down=true; p.missed=true; p.upAt=t+1.4; p.state='downB'; p.ff=1; dust(p,8); }); c.burst=t+.5; }
    else if(name==='xHoudini'){ const dir=(S.seq&&S.seq.hdir)||1; S.qbDash={x:clamp(c.x+dir*6,FC-SIDE+2,FC+SIDE-2),y:c.y+.3,until:t+1}; S.qbSafe=t+1.9; S.qbClean=t+1.9; S.drill={t0:t,dir}; S.qbHome=S.qbDash.x;   /* he sets up out there, not back in the pocket he left */
      c.vx=dir*c.vmax*1.5; c.vy=.2; c.facing=dir>0?'right':'left'; } }
  /* which win at a tackle try is a spectacular one: for a back, or a QB running with it (his legs are his elusiveness, he
     has no power), the chance that each kind of miss is made the spectacular way: a juke off a cut (Broke his ankles), a
     hurdle (Flying hurdle), a truck (Steamrolled). A share of that miss (lo at 90 to hi at 99), all together never more
     than SPEC_CAP of the try; the try itself is rolled as for anyone */
  function specShares(c,p,cut,front,tk,el,pw,pT){ const z={xJuke:0,xHurdle:0,xTruck:0}; if(c.pos!=='RB'&&c.pos!=='QB') return z;
    const q={xJuke:specP(c,'elu',.2,.5),xHurdle:specP(c,'elu',.2,.5),xTruck:specP(c,'pow',.2,.5)}; if(!q.xJuke&&!q.xTruck) return z;
    let src;
    if(!cut&&front&&tk) src={xTruck:1-tkOk(p,pT)*(1-(.05+pT*.429))};
    else { const p2=!cut&&front&&pw>0?.15*pw*(1-.6*Df(p,'tkl')):0, ok=tkOk(p,el)*(cut?1-JUKE(el)*(p.set&&S.t<p.set?.3+.3*(1-Df(p,'stop')):1):1)*(p.set&&S.t<p.set&&c===S.QB?1-Math.max(0,dist(p,c)-.95)*.6:1), m3=(1-p2)*(1-ok);
      src={xTruck:p2,xJuke:cut?m3*(el>.55?.5:1):0,xHurdle:!cut&&front?m3*(.14+el*.2):0}; }
    let tot=0; for(const k in src) tot+=(src[k]||0)*q[k]; const f=tot>SPEC_CAP?SPEC_CAP/tot:1;
    for(const k in src) z[k]=q[k]*f; return z; }
  /* (12-11) HOUDINI: a 90+ escape QB with a rusher on him slides out from under him to the open side (fewer of them within 6
     yds) in a scene, then is off that way (specAfter). A throw tapped during it goes the moment it ends */
  /* the escape won (the roll above, or a tap on the QB): the man he slipped goes down and he gets out to the open side */
  /* (12-21) AN ESCAPE BUYS A CLEAN THROW: besides the man he slipped going down, anyone else on him within 2.5 yds loses a
     step, nobody can sack him for 1.4 s (was 1.1), a throw in that time has no pressure on it, and his receivers go into the
     scramble drill (drillPt) */
  function escWin(r){ const QB=S.QB, t=S.t; dive(r,QB); r.state='down'; r.down=true; r.missed=true; r.upAt=t+1.6; r.vx=r.vy=0; pop('Escaped','#4C9EFF',QB,.3);
        let L=0,R=0; S.P.forEach(d=>{ if(d.side!=='d'||d.down||d===r) return; const dd=dist(d,QB); if(dd>6) return; const w=6-dd; if(d.x<QB.x) L+=w; else R+=w; });
        const dir=Math.abs(L-R)<.5?(Math.sign(QB.x-r.x)||(Math.random()<.5?-1:1)):(L>R?1:-1);
        S.qbDash={x:clamp(QB.x+dir*3.6,FC-SIDE+2,FC+SIDE-2),y:QB.y+.3,until:t+.65}; S.qbSafe=t+KNOB('escSafe',1.4); S.qbClean=S.qbSafe; S.drill={t0:t,dir}; S.P.forEach(d=>{ if(d.side==='d'&&d!==r&&!d.down&&(d.shed||!d.blocked)&&dist(d,QB)<2.5) d.stall=Math.max(d.stall||0,t+.45); }); if(window.LAB) LAB.escN=(LAB.escN||0)+1; if(!PLAYS[S.call].roll) S.qbHome=S.qbDash.x;   /* (12-14) he sets up where he escaped to, as after a Houdini; a rollout carries on with his roll */ QB.vx=dir*QB.vmax*1.4; QB.vy=.2; QB.facing=dir>0?'right':'left'; dust(QB,8,-dir*2.5); }
  /* (12-21) A SCRAMBLE THAT GAINS: till the QB is over the line, a man in man coverage, a deep man and a zone man with a
     receiver stay on their men (he could still throw it); the rest come for him */
  /* (try-out kEyes) HE LOOKS THEM OFF. Finger on one man for a beat, then on to a man on the other side of the field: the zone or deep man who has that side was reading the quarterback's eyes and takes a step the
     first way, longer the better the Eyes and the poorer his coverage. Once a play. Throw where you were looking and nothing is different for anybody */
  function eyesTick(dt){ const h=S.hold||S.kLook, E=h&&!S.runCall&&!S.carrier&&!S.ball.air&&S.ball.holder===S.QB?kU(S.QB,'kEyes'):0; if(!E){ S.eye=null; return; }
    const at=toY(h.px,h.py); let r=null, bd=3.2; S.rec.forEach(q=>{ if(!q.route||q.down) return; const l=leadOf(q,.66), d=Math.min(Math.hypot(l.x-at.x,l.y-at.y),Math.hypot(q.x-at.x,q.y-at.y)); if(d<bd){ bd=d; r=q; } });
    const e=S.eye||(S.eye={r:null,t:0,done:false}); if(!r) return; if(r===e.r){ e.t+=dt; return; }
    const a=e.r, held=e.t; e.r=r; e.t=0; if(!a||e.done||held<KNOB('eyHold',.35)) return; const la=leadOf(a,.66), lb=leadOf(r,.66); if(Math.abs(la.x-lb.x)<KNOB('eyApart',7)) return;
    const d=S.P.filter(p=>p.side==='d'&&!p.down&&!p.lockedBy&&(p.role==='deep'||p.role==='zone')&&Math.hypot(p.x-lb.x,p.y-lb.y)<KNOB('eyNear',12)).sort((p,q)=>Math.hypot(p.x-lb.x,p.y-lb.y)-Math.hypot(q.x-lb.x,q.y-lb.y))[0]; if(!d) return;
    e.done=true; const q=E*(1.25-.7*Df(d,'cov')); if(q<.12) return; d.fool={x:d.x+Math.sign(la.x-lb.x)*6,until:S.t+KNOB('eyStep',.42)*Math.min(1,q)}; d.carry=null; kN('kEyesN'); pop('Looked off','#4C9EFF',d,.1); }
  const scrHold=(p,c)=>c===S.QB&&S.scram&&c.y<-.2&&!!KNOB('scrHold',1)&&(p.role==='man'||p.role==='deep'||!!p.plaster||(p.role==='zone'&&!!p.carry))&&dist(p,c)>3.2;
  function houdini(Q,r){ let L=0,R=0; S.P.forEach(d=>{ if(d.side!=='d'||d.down||d===r) return; const dd=dist(d,Q); if(dd>6) return; const w=6-dd; if(d.x<Q.x) L+=w; else R+=w; });
    const dir=Math.abs(L-R)<.5?(Math.sign(Q.x-r.x)||(Math.random()<.5?-1:1)):(L>R?1:-1), len=SCENES.xHoudini.len;
    Q.vx=Q.vy=0; startSeq('xHoudini',Q,r); const q=S.seq; q.sdir='up'; q.L=dir; q.hdir=dir; S.setT=Math.max(S.setT||0,S.t+len); S.qbSafe=S.t+len+1.9;
    S.P.forEach(d=>{ if(d.side==='d'&&!d.down&&d!==r&&dist(d,Q)<5){ d.stall=S.t+len+.45; d.stallHard=S.t+len+.2; } }); }   /* the rushers near him bit on it too */
  /* when a tackle is missed, which move beat him: a juke or spin off a cut, a hurdle (only at a man in front of him or beside him), or a stiff arm; a truck is its own roll, before the tackle */
  function move(c,p,pw,el,sp){ const v=Math.hypot(c.vx,c.vy)||1, ahead=((p.x-c.x)*c.vx+(p.y-c.y)*c.vy)/v; let name=null;
    if(c.juke&&S.t<c.juke+.15) name=el>.55&&Math.random()<.5?'spin':'juke';
    else if(ahead>-.3&&Math.random()<.14+el*.2) name='hurdle';
    else if(ahead>-.3&&pw>.45&&Math.random()<.12+pw*.3) name='truck';
    else if(Math.random()<.15+ptOf(c)*.4) name='stiff';   /* (user 12-12) the stronger he is, the more often it's a stiff arm (35% at a middling 77) */
    if(!name) return false; const X={juke:'xJuke',hurdle:'xHurdle'}[name]; if(X&&sp&&Math.random()<sp[X]) name=X; startSeq(name,c,p); return true; }
  /* (12-23) HOW HE MOVES HIS FEET. Looks only: the game reads p.facing, never these. A quarterback dropping, a lineman setting up
     and a man giving ground in coverage back up with their eyes on the play and their steps in reverse (p.bkp), until they go
     fast enough to turn and run. Anyone else at a jog turns the way he is going, and a man who has stopped looks for the ball (p.lk). */
  function feet(p,sp,t,dt,c,hold){ if(p===c||p.down||HOLD.has(p.state)||p.mir&&t<p.mir){ p.bkp=0; p.lk=''; return; }
    if(p===S.lmP&&S.lmQ===t&&c&&S.lmA===S.P){ p.bkp=p.vy>.4&&Math.abs(p.vy)>Math.abs(p.vx)*.7?1:0; p.lk=Math.abs(p.vx)>4.6?face8(p.vx,Math.min(p.vy,-1.5),p.lk||p.facing):'down'; if(p.bkp) p.ph+=sp*dt*1.1; return; }   /* the last man (lastMan) stays square to the runner */
    const o=p.side==='o', may=o?(p===S.QB?hold===p:p.pos==='OL'):!c&&!S.ball.air&&p.pos!=='DL'&&p.role!=='blitz', back=o?p.vy<0:p.vy>0;
    p.bkp=may&&back&&Math.abs(p.vy)>Math.abs(p.vx)*.7&&sp>.5&&sp<(p.bkp?4.6:3.4)?1:0;
    if(p.bkp){ p.lk=o?'up':'down'; p.ph+=sp*dt*1.1; return; }
    if(p===S.QB&&S.eye&&S.eye.r&&sp<=3){ p.lk=face8(S.eye.r.x-p.x,Math.max(3,S.eye.r.y-p.y),p.lk||p.facing); return; }   /* (try-out kEyes) he looks where your finger is */
    if(sp>3&&p.lk&&p.hT===t&&KNOB('faceFix',1)){ p.lk=face8(p.vx,p.vy,p.lk); return; }   /* (12-30) the very step he breaks into a run: p.facing is only looked at again in the next one, so an old one showed for a sixtieth of a second, some eight times a play */
    if(sp>3||p.pos==='OL'||p.pos==='DL'||p===S.QB){ p.lk=''; return; }
    const F=p.ft||(p.ft={at:t}); if(sp>.9){ F.at=t; p.lk=face8(p.vx,p.vy,p.lk||p.facing); return; }
    if(t-F.at>.15){ const b=S.ball.air?S.ball.air.to:S.ball.holder; if(b&&b!==p&&Math.hypot(b.x-p.x,b.y-p.y)>1) p.lk=face8(b.x-p.x,b.y-p.y,p.lk||p.facing); } }
  /* ═══ SHORT PIECES OF ONE MAN (12-29) ═══ the handoff and the fake, the sideline, the hand on the grass and the men who come late to a pile. Pictures only: where anybody is, how fast, who has the
     ball, every roll and the whistle are what they were. What is shown is written on the man (xk its name, xt0 since when, xd the way he faces in it by eighths, xf mirrored), so a film shows it too; the drawings are in v6-moves.js.
     Which one, and whether at all, comes from where the men are (xMix), never from the game's dice */
  const XL={xOut:['07',9],xGive:['07',.44],xKeep:['07',.24],xDrop:['2',9],xPocket:['04567',9],xFold:['04567',9],xShove:['017',.42],xBack:['7',.42],xPushR:['367',.56],xPushL:['156',.56],xPushF:['04',.56],xEase:['0134567',.46],xHand:['013457',.44],xTrip:['013457',.23],xPull:['01267',.44]};
  const xMix=(...a)=>{ let h=2166136261; for(const v of a){ h^=Math.round((+v||0)*997)|0; h=Math.imul(h,16777619); h^=h>>>13; } return ((h>>>0)%9973)/9973; }, xWay=(dx,dy)=>((Math.round(Math.atan2(-dy,dx)*4/Math.PI)%8)+8)%8;
  const xOff=p=>{ if(p&&p.xk) p.xk=p.xt0=p.xd=p.xf=undefined; }, xOn=p=>!!(p&&p.xk&&S.t-p.xt0<XL[p.xk][1]);
  function xGo(p,k,d,f){ const w=XL[k][0], m=(12-d)%8; if(f==null) f=w.includes(d)?0:w.includes(m)?1:-1; if(f<0) return false; p.xk=k; p.xt0=S.t; p.xd=d; p.xf=f; if(window.LAB) LAB[k+'N']=(LAB[k+'N']||0)+1; return true; }
  /* THE HANDOFF AND THE FAKE. The game gives the back the ball at a set moment, wherever he is: often he still stands two or three yards behind. What you see is the ball held out to him from just before that until he comes by,
     his elbow up to take it, and both arms shut on it as he does. A back who comes no nearer than a yard and a half is shown as he always was. A fake is the same, only that the ball goes back to the passer's hip */
  function hoPlan(PL,runs){ if(!KNOB('hoShow',1)||S.jet||PL.jdir||PL.rev) return null; if(runs&&PL.qb) return PL.bite?{k:'fake'}:null; if(runs) return /^(toss|sweep|pitch|sneak|push|end|jet)/.test(S.call)?null:{k:S.read?'read':'run',at:PL.delay||.55}; return PL.flea?{k:'run',at:.3}:PL.bite?{k:'fake'}:null; }
  function hoTick(t){ if(S.hx===1) S.hx=hoPlan(PLAYS[S.call],S.runCall)||undefined; const h=S.hx; if(!h) return; const Q=S.QB, R=S.RB, stop=()=>{ S.hx=null; xOff(Q); xOff(R); }; if(!Q||!R||S.over||S.seq||S.fx||S.ps||Q.down||R.down) return stop(); if(S.snapV&&t<S.snapV.d) return;   /* the snap is still on its way to him */
    if(R.xk&&!/^(run|stance)$/.test(R.state)) xOff(R);   /* he plants for his cut: that picture, and he runs on out of it as always */
    if(S.hold||S.qThrow||h.k!=='run'&&(S.press||Q.xk&&(S.carrier===Q||S.ball.holder!==Q&&S.ball.holder!==R))){ xOff(Q); h.q=1; }   /* a finger is down, or he throws, or he keeps it: he is ready at once */
    if(Q.xk&&Q.xk!=='xDrop'&&Math.hypot(Q.vx,Q.vy)>2.9) xOff(Q);   /* he is off on his way */
    if(Q.xk==='xDrop'&&h.t1==null&&Math.hypot(Q.vx,Q.vy)<.8){ xGo(Q,'xOut',h.d); Q.xt0=t-.12; }   /* he has stopped: he stands and holds it out, instead of staying in the middle of a step */
    const has=S.ball.holder===R, rv=Math.hypot(R.vx,R.vy); if(has&&h.t1==null&&(R.juke&&t<R.juke||R.plantUntil>t)) return stop();   /* he cuts before he is there: it is in his hands, and in nobody else's */
    if(R.xk){ const w=xWay(R.vx,R.vy); if(rv>1) R.xd=w===1?0:w===3?4:w===2?6:w; if(has&&R.juke&&t<R.juke) return stop(); }
    if(h.t1!=null){ if(Q.xk&&!xOn(Q)) xOff(Q); if(R.xk&&t-h.t1>=h.fold) xOff(R);
      if(h.k==='fake'&&!h.kp&&!h.q&&!Q.xk&&t-h.t1<.45&&S.ball.holder===Q&&S.carrier!==Q&&Q.state==='stance'){ h.kp=1; xGo(Q,'xKeep',h.d); }   /* he faked it on the run and stands for a moment: the ball comes back to his hip */
      if(!Q.xk&&!R.xk&&(h.k!=='fake'||t-h.t1>=.45)) S.hx=null; return; }
    const rx=R.x-Q.x, ry=R.y-Q.y, vx=R.vx-Q.vx, vy=R.vy-Q.vy, v2=vx*vx+vy*vy, d=Math.hypot(rx,ry), tn=v2>.5?-(rx*vx+ry*vy)/v2:0;
    /* he holds it out to where the back will come by: beside him, or ahead of him on that side. Dropping back he holds it out as he goes */
    const reach=(px,py)=>{ const s=(Math.abs(px)>.25?px:rx)<0; h.on=1; h.d=py>.12?(s?5:7):s?4:0; if(!h.q) Math.hypot(Q.vx,Q.vy)>2.7?xGo(Q,'xDrop',2,s?1:0):xGo(Q,'xOut',h.d); }, pocket=()=>{ if(!R.xk){ const w=xWay(R.vx,R.vy); xGo(R,'xPocket',rv<=1?6:w===1?0:w===3?4:w===2?6:w,R.vy*-rx-R.vx*-ry>=0?0:1); } };
    const done=real=>{ h.t1=t; h.fold=real?.1:.3; if(!h.q){ if(real) xGo(Q,'xGive',h.d); else if(Q.xk==='xOut') xGo(Q,'xKeep',h.d); else xOff(Q); } const w=R.xk?R.xd:rv>1?xWay(R.vx,R.vy):6; xGo(R,'xFold',w===1?0:w===3?4:w===2?6:w,0); };
    if(h.k==='run'){ if(has&&h.t0==null) h.t0=t; if(!h.on){ if(t<h.at-.2) return; let ux=R.vx/(rv||1), uy=R.vy/(rv||1); if(rv<=1){ const q=PLAYS[S.call].path&&PLAYS[S.call].path[0]; if(!q) return stop(); const l=Math.hypot(q[0]-R.x,q[1]-R.y)||1; ux=(q[0]-R.x)/l; uy=(q[1]-R.y)/l; }
        const a=Math.max(0,-(rx*ux+ry*uy)), px=rx+ux*a, py=ry+uy*a; if(Math.hypot(px,py)>1.5||a>4.2) return stop(); reach(px,py); }
      if(has){ pocket(); if(d<=.8||rv>1&&tn<=0){ if(d>1.8) return stop(); done(true); } else if(t-h.t0>.8) stop(); } return; }
    if(h.k==='read'){ if(S.read&&S.read.done){ if(!h.on||has&&d>1.8) return stop(); if(!has){ xOff(Q); h.q=1; } return done(has); } if(!h.on&&d<1.15&&t>.1){ reach(rx,Math.max(ry,.2)); pocket(); } return; }
    if(!h.on){ if(tn>0&&tn<.2&&d<2.3&&t>.04&&Math.hypot(rx+vx*tn,ry+vy*tn)<1.3){ reach(rx+vx*tn,ry+vy*tn); pocket(); } else if(t>1.2) S.hx=null; return; } if(d<=.7||tn<=0) done(false); }
  /* HE IS HIT AS HE THROWS, AND A MAN WHO IS LATE LETS UP (12-30). The game leaves the passer alone once the ball is gone, and the man who came for him ran onto the very spot he stands on and turned round there. A free man who was on him (within a yard) when he let go
     has both hands in his chest as the ball leaves; he comes down out of the throw back on his heels, a foot goes behind him, and he stands where he stood. That begins with the throw or not at all. After every second throw with nobody there yet, and after every hit, a man who comes a step later digs a heel in, hands out, and goes round him: two at the most.
     Never on a throw on the run or a flea flicker, never from behind him, never a fall. lateHit 2: without asking whether the drawings are there (to count them where nothing is painted) */
  const freeR=e=>e.side==='d'&&!e.down&&!e.fxd&&!e.seqd&&!e.xk&&(e.shed||!e.blocked)&&/^(run|stance)$/.test(e.state)&&!(S.seq&&(e===S.seq.a||e===S.seq.b))&&!(S.ps&&(e===S.ps.a||e===S.ps.b))&&!(S.fx&&(e===S.fx.a||e===S.fx.b||e===S.fx.c2));
  function hitArm(Q,iv){ const kn=KNOB('lateHit',1); S.lh=null; if(!kn||Q.throwStyle==='run'||S.flea||S.hx||Q.xk||kn!==2&&!(window.MOVES&&MOVES.has1)) return;
    const e=S.P.filter(freeR).sort((a,b)=>dist(a,Q)-dist(b,Q))[0]; S.lh={men:S.P,Q,at:S.t+iv,hit:e&&dist(e,Q)<=KNOB('hitNear',.95)?e:null,ok:(k,w,f)=>kn===2||MOVES.has1(k,w,f),up:xMix(Q.x,Q.y,Q.num,S.t)<KNOB('lateShare',.5),n:0,on:[]}; }
  function hitTick(t){ const h=S.lh; if(!h) return; const Q=h.Q, off=()=>{ h.on.forEach(e=>xOff(e)); xOff(Q); S.lh=null; }; if(h.men!==S.P){ S.lh=null; return; } if(Q.down||S.ball.holder===Q||S.carrier===Q||t>h.at+1.1) return off(); if(t<h.at) return;
    const e=h.hit; if(e){ h.hit=null; const w=xWay(Q.x-e.x,Q.y-e.y); if(S.ball.air&&freeR(e)&&dist(e,Q)<1.15&&(w<2||w===3||w===4)&&h.ok('xShove',w<2?w:4-w,0)&&h.ok('xBack',7,0)&&xGo(e,'xShove',w)){ h.on.push(e); h.n=1; h.up=true; h.w=w<2?5:7; } }
    if(h.w&&Q.state!=='throw'){ if(!Q.xk&&/^(run|stance)$/.test(Q.state)) xGo(Q,'xBack',h.w); h.w=0; }
    if(h.up&&S.ball.air&&t<h.at+.34) for(const q of S.P){ if(h.n>1) break; if(!freeR(q)) continue; const n=dist(q,Q); if(n>KNOB('lateNear',1.35)||(q.vx*(Q.x-q.x)+q.vy*(Q.y-q.y))<2.5*n) continue; const w=xWay(Q.x-q.x,Q.y-q.y); if(h.ok('xPull',w>2&&w<6?(12-w)%8:w,0)&&xGo(q,'xPull',w)){ h.on.push(q); h.n++; } }
    h.on=h.on.filter(q=>{ if(!xOn(q)||t-q.xt0>(q.xk==='xPull'?.32:.3)&&Math.hypot(q.vx,q.vy)>2.5){ xOff(q); return false; } return true; }); if(Q.xk==='xBack'&&!xOn(Q)) xOff(Q); }
  /* WHERE HE IS DRAWN, off his real spot (yards), as with a man who lies where a scene left him. Nothing of it stands on the man, or every saved film would carry it.
     The man who hits the passer, or pulls up at him, is stopped by him: an arm's length away, then round him and off; and nobody else who is free runs through him once the ball is gone.
     TWO MEN DON'T STAND IN EACH OTHER (apart): two of the defense closer than a yard go apart sideways by half of what is missing each, half a yard at the most, over a tenth of a second. Not who is down, in a scene, blocked, within a yard and a half of the man with the ball: a tackle is where it is */
  const OFFS=new WeakMap(), PAIR=new Map(); let offT=-1, offP=null;
  function offTick(){ const t=S.t, dt=offP===S.P&&t>offT?t-offT:9, go=dt<.3, k=go?1-Math.exp(-dt/.06):1, Q=S.QB, H=S.ball.holder; offT=t; if(offP!==S.P){ PAIR.clear(); offP=S.P; }
    const live=S.phase==='live', L=[], B=[], T=new Map(), ap=(live||S.phase==='done')&&KNOB('apart',1), gone=live&&S.thrown&&Q&&!Q.down&&H!==Q&&KNOB('lateHit',1);
    for(const e of S.P){ if(e.side!=='d') continue; let o=OFFS.get(e); const held=gone&&(e.xk==='xShove'||e.xk==='xPull')&&dist(e,Q)<2.4; if(!go&&o) o.x=o.y=o.b=o.s=0; const x0=o?o.x:0, y0=o?o.y:0;
      if(held||o&&o.b||gone&&e!==H&&dist(e,Q)<1.1&&freeR(e)){ if(!o) OFFS.set(e,o={x:0,y:0,b:0}); o.b=1; const n0=Math.hypot(o.x,o.y); if(!held&&dist(e,Q)>1.1){ const m=Math.max(0,n0-4*dt); o.x*=n0?m/n0:0; o.y*=n0?m/n0:0; if(m<.02){ o.x=o.y=o.b=o.s=0; continue; } }
        const R=held?KNOB('hitArm',1):.6, X=e.x+o.x-Q.x, Y=e.y+o.y-Q.y, n=Math.hypot(X,Y)||.01; if(n<R){ const g=Math.min(1,held?dt/.05:1), z=1+(R/n-1)*g; o.x=X*z+Q.x-e.x; o.y=Y*z+Q.y-e.y; }
        const X1=e.x+o.x-Q.x, Y1=e.y+o.y-Q.y; if(Y1<.25&&Y1>-1.3&&Math.abs(X1)<.85&&dist(e,Q)<1.3){ let s=o.s||(o.s=X1<0?-1:1); if(s*(e.x-Q.x)<-.4) o.s=s=-s; o.x+=(s*.85-X1)*Math.min(1,dt/.08); }   /* never right in front of him: he is the one to look at. Beside him on the side he came from, and on the other once he is really over there */
        const n1=Math.hypot(o.x,o.y); if(n1>1.2){ o.x*=1.2/n1; o.y*=1.2/n1; } B.push([e,o,x0,y0]); continue; }
      if(ap&&e!==H&&freeR(e)&&!e.cele&&!e.awm&&!(e.lockedBy&&dist(e,e.lockedBy)<1.6)){ const w=H?clamp(dist(e,H)-1.5,0,1):1; if(w>0) L.push([e,w]); } }
    for(let i=0;i<B.length;i++) for(let j=i+1;j<B.length;j++){ const [a,u]=B[i], [b,v]=B[j], X=b.x+v.x-a.x-u.x, Y=b.y+v.y-a.y-u.y, n=Math.hypot(X,Y)||.01; if(n<.9){ const z=(.9-n)/2/n*Math.min(1,dt/.06); u.x-=X*z; u.y-=Y*z; v.x+=X*z; v.y+=Y*z; } }   /* and those who came for him together stand beside each other */
    if(go) for(const [,o,x0,y0] of B){ const d=Math.hypot(o.x-x0,o.y-y0), m=12*dt; if(d>m){ o.x=x0+(o.x-x0)*m/d; o.y=y0+(o.y-y0)*m/d; } }   /* who crosses the very spot he stands on is not thrown to the other side of him in one picture */
    for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++){ const a=L[i][0], b=L[j][0], dx=b.x-a.x, n=Math.hypot(dx,b.y-a.y), id=S.P.indexOf(a)*40+S.P.indexOf(b); if(n>=1){ if(n>1.3) PAIR.delete(id); continue; }
      let s=PAIR.get(id); if(!s||dx*s<-.3) PAIR.set(id,s=dx<0?-1:1); const m=(1-n)/2; T.set(a,(T.get(a)||0)-s*m*L[i][1]); T.set(b,(T.get(b)||0)+s*m*L[j][1]); }
    for(const e of S.P){ const g=T.get(e)||0; let o=OFFS.get(e); if(!o){ if(!g) continue; OFFS.set(e,o={x:0,y:0,b:0}); } if(o.b) continue; o.x+=(clamp(g,-.5,.5)-o.x)*k; o.y=0; if(!g&&Math.abs(o.x)<.01) o.x=0; } }
  const offOf=e=>{ if(offT!==S.t||offP!==S.P) offTick(); const m=e.mvt!=null&&window.MOVES?MOVES.off(e):null; if(m) return m; const o=OFFS.get(e); return o&&(o.x||o.y)?[o.x,o.y]:null; };
  /* THE SIDELINE. Every time a man with the ball goes out: a defender on his feet within a yard and a half shoves him over the line and stops himself at it; with nobody near he eases up over it. He tips toward the stand, on either side of the field */
  function sideEnd(c){ if(!KNOB('sideEnd',1)||!c||c.down||c.fxd||c.seqd||S.fx||!/^(run|stance)$/.test(c.state)) return; const sg=c.x>FC?1:-1, w=xWay(c.vx,c.vy), q=S.P.filter(d=>d.side!==c.side&&!d.down&&!d.fxd&&/^(run|stance|block)$/.test(d.state)).map(d=>[dist(d,c),d]).sort((a,b)=>a[0]-b[0])[0];
    if(q&&q[0]<1.5){ const d=q[1], v=xWay(c.x-d.x,c.y-d.y); if(d.state==='block') d.state='run'; xGo(d,'xShove',sg>0?(v>=6?7:v===1||v===2?1:0):v===5||v===6?5:v===2||v===3?3:4);
      const up=w>4, side=w===(sg>0?0:4); if(side) xGo(c,'xPushF',w); else if(sg>0===up||w===0||w===4) xGo(c,'xPushR',up?(w===5?6:w):3); else xGo(c,'xPushL',up?(w===7?6:w):1); }
    else xGo(c,'xEase',w===2?(sg>0?1:3):w); }
  /* HE KEEPS HIS FEET. Out of a truck or a stiff arm that worked, or past a man who dove and missed right by him: about one in four, once a play, he is over too far, puts his free hand on the grass and runs on; with a man right in front of him, or slowed by the miss, only one long step.
     Never off a juke, a spin or a hurdle, never near the goal line or the sideline. His next tap takes it away in the same frame */
  function stumble(c,p,slow){ const n=KNOB('stumble',.25); if(!(n>0)||S.xfeet||S.over||!c||c.down||c.fxd||S.ball.holder!==c||p&&dist(p,c)>1.05||c.juke&&S.t<c.juke+.15||S.goal-c.y<3||SIDE-Math.abs(c.x-FC)<1.5||Math.hypot(c.vx,c.vy)<2.5) return;
    if(xMix(c.x,c.y,c.num,S.t)>=n) return; const w=xWay(c.vx,c.vy), d=w===6?(c.vx>.3?7:5):w===2?(c.vx>0?1:3):w, v=Math.hypot(c.vx,c.vy); S.xfeet=1;
    xGo(c,slow||S.P.some(q=>q.side!==c.side&&q!==p&&!q.down&&dist(q,c)<2.5&&(q.x-c.x)*c.vx+(q.y-c.y)*c.vy>.5*v*dist(q,c))?'xTrip':'xHand',d); }
  /* THE LATE MEN. A man still running at the pile when it is all over: two of them at most pull up at the edge of it, a heel in and the arms out. Where he stops is what it always was. (Hopping over the legs in his way was drawn and tried: nobody still runs that fast by the time there is a man on the grass, 0 of 450 plays) */
  function late(p,c){ const L=S.late||(S.late={n:0,seen:new Set()}), e=S.fx; if(L.n>1||L.seen.has(p)||!e||e.b!==c||p===e.a||p===e.c2||p.awm||p.cele||p.xk||S.t-(S.endT||0)>1.5) return; L.seen.add(p); if(Math.hypot(p.vx,p.vy)>=2&&xGo(p,'xPull',xWay(p.vx,p.vy))) L.n++; }
  /* (12-23) AFTER THE WHISTLE a man on his feet runs out his last few steps, easing up, and stands with his eyes on the ball; he used
     to freeze in the middle of a stride. He pulls up short of the pile, and a man on the ground slides to a stop as he always did. */
  function coast(p,dt){ const run=!p.down&&p.state==='run', c=S.fx&&S.fx.b||S.carrier||S.ball.holder;
    const pile=run&&c&&c!==p&&dist(p,c)<2.6&&(c.x-p.x)*p.vx+(c.y-p.y)*p.vy>0, k=!run||pile?Math.pow(.85,dt*60):Math.exp(-dt*(GRD?GRD.drag(p):3.1));
    if(pile&&c.down&&KNOB('lateMen',1)) late(p,c);
    p.vx*=k; p.vy*=k; p.x+=p.vx*dt; p.y+=p.vy*dt; if(p.down) return;
    if(p.state==='block'){ if(S.t-(S.endT||0)>.35+((p.num||0)%5)*.09) p.state='stance'; return; }
    if(!run) return; const sp=Math.hypot(p.vx,p.vy); p.ph=(p.ph||0)+sp*dt*1.5;
    if(Math.abs(p.x-FC)>SIDE+4||p.y>S.goal+(GRD&&GRD.drag(p)<3?13:12)) p.vx=p.vy=0;
    if(sp>1) p.facing=face8(p.vx,p.vy,p.facing);
    else { p.state='stance'; p.vx=p.vy=0; if(c&&c!==p) p.facing=face8(c.x-p.x,c.y-p.y,p.facing); } }
  function update(dt){
    S.t+=dt; if(S.knee) return kneeStep(dt); const t=S.t, QB=S.QB, carrier=S.carrier; if(window.PARTY) PARTY.live(S,toY);
    if(S.qThrow&&t>=(S.setT||0)){ const q=S.qThrow; S.qThrow=null; if(S.phase==='live'&&S.ball.holder===QB&&(!S.runCall||S.rpoPull)&&carrier!==QB){ let px=q.px, py=q.py; if(q.r&&!q.r.down){ const l=leadOf(q.r,q.power); [px,py]=toS(l.x,l.y); } throwTo(px,py,q.power,q.r&&!q.r.down?q.r:null); } }
    if(KNOB('kEyes',KINDS.ON.kEyes||0)) eyesTick(dt);
    if(S.seq) runSeq(dt);
    if(S.rpoAt!=null&&t>=S.rpoAt&&S.phase==='live'&&S.ball.holder===QB) rpoGo();
    if(S.ps) runPs();
    const FK=(S.seq&&S.seq.fk)||(S.ps&&S.ps.fk)||1, dtF=dt*FK;   /* the field's pace while a move plays: everyone not in it moves at this (fieldPace) */
    /* PRESS AT THE LINE: a pressing corner gets his hands on an outside receiver as he comes off the line. How long he holds
       him is the matchup: the corner's rating and his team's coverage against the receiver's rating and route running,
       with some luck. A receiver who wins it clean gets a step on him instead. Only at the line, right at the snap. */
    if(!S.jamDone&&t>.02){ S.jamDone=true; S.CB.forEach(c=>{ const m=c.man; if(!c.press||!m||c.role!=='man'||!m.route||m.y>.5||dist(c,m)>2.6) return;
      const cov=clamp((ds(c,'cov')-55)/44,0,1), J=clamp(.26+(erR(ds(c,'cov'))-erR(stat(m,1)))/45+(cov-.5)*.3-(A(m,1)-.5)*.3+gauss()*.12,0,.85);
      if(J<.08){ c.stall=t+1.05; c.stallHard=t+.5; c.stumble=t+.55; c.stumble0=t; m.burst=t+.9; m.rdelay=0; pop('Beat the press','#4C9EFF',m,.2); }
      else { m.jam=t+J; m.rdelay=J; c.jamming=m; if(J>.3) pop('Jammed','#D9325E',m,.2); } }); }
    if(!S.runCall&&!S.plastered&&t>2.1&&S.ball.holder===QB){ S.plastered=true; const R=S.rec.filter(r=>r.route&&!r.down&&r.role!=='protect'), C=S.P.filter(p=>p.side==='d'&&!p.down&&(p.role==='man'||p.role==='zone'||p.role==='deep')), took=new Set();
      C.forEach(p=>{ if(p.role==='man'&&R.includes(p.man)){ p.plaster=p.man; took.add(p.man); } });
      const pairs=[]; R.filter(r=>!took.has(r)).forEach(r=>C.filter(p=>!p.plaster).forEach(p=>pairs.push([dist(p,r),p,r]))); pairs.sort((a,b)=>a[0]-b[0]);
      pairs.forEach(([,p,r])=>{ if(p.plaster||took.has(r)) return; p.plaster=r; took.add(r); }); }
    if(S.runCall&&LAB_ON()) S.eng.forEach(e=>{ if(e.off||e.d.down){ return; } if(e.d.shed&&!e.re) return;
      if(e.next!=null) e.next+=dt-dtF; btTick(e,t);   /* the blocks go round at the field's pace too */
      if(e.lev<=BT_SHED){ e.off=true; e.d.shed=true; e.d.blocked=false; e.d.recover=t+.35; e.o.state='run'; e.o.beat=true; e.o.lostT=t; e.o.lostTo=e.d; e.o.blocking=null; if(e.o2){ e.o2.blocking=null; } return; }
      if(e.lev>=BT_PANCAKE){ e.off=true; const D=e.d; D.down=true; D.missed=true; D.upAt=t+1.1; D.state='down'; if(window.MOVES) MOVES.cake(D,e.o,t); D.blocked=false; D.shed=true; e.o.blocking=null; if(e.o2) e.o2.blocking=null; pop('Pancake','#4C9EFF',D,.2); dust(D,6); if(window.LAB&&LAB.note) LAB.note('pancake'); return; }
      if(e.dbl&&e.o2&&(t>=e.climbAt||e.lev>1.1)&&e.climbTo){ e.dbl=false; const o2=e.o2; e.o2=null; o2.blocking=null; o2.climb=e.climbTo; o2.role='climb'; }
      const m=Math.max(0,e.lev), n=Math.max(0,-e.lev), ax=e.ax0+(e.push||0)*m*.9, ay=.4+m*.5-n*1.1;
      e.o.tx=ax-(e.push||0)*.3; e.o.ty=ay-.45; e.d.tx=ax; e.d.ty=ay+.45; if(e.o2&&e.dbl){ e.o2.tx=ax-(e.push||1)*.9; e.o2.ty=ay-.55; } });
    else S.eng.forEach(e=>{ if(e.d.shed) return; e.w+=e.rate*(e.dbl?.5:1)*dtF*pickHelp()*(KNOB('teChip',1.5)&&teEnd()===e.d?clamp(1-(A(teMan(),0)-.5)*KNOB('teChip',1.5),.2,1):1);
      if(e.w>=1){ e.d.shed=true; e.d.blocked=false; e.o.state='run'; e.o.beat=true; return; }
      const ax=e.o.x0+(e.d.x0-e.o.x0)*.5+(S.runCall?(PLAYS[S.call].wide?1:.3)*PLAYS[S.call].dir*Math.max(0,-e.w)*1.5:0);
      const ay=S.runCall?.4-e.w*1.6:.2-Math.max(0,e.w)*2.2;
      e.o.tx=ax; e.o.ty=ay-.45; e.d.tx=ax; e.d.ty=ay+.45; });
    S.P.forEach(p=>{
      if(p.seqd) return; const dt=dtF;   /* everyone outside a move goes at the field's pace (fieldPace) */
      if(p.down){ p.vx*=.8; p.vy*=.8; return; }
      let tx=p.x,ty=p.y,vmax=p.vmax;
      const ballAir=S.ball.air, hold=S.ball.holder;
      if(p.side==='o'){ if(p.pick&&(hold!==QB||(carrier&&carrier!==QB))&&!(ballAir&&S.tgt===p)) pickOff(p,t); if(p.chipOn&&t>=p.chipT){ if(p.chipOn.lockedBy===p){ p.chipOn.lockedBy=null; p.chipOn.blocked=false; } p.chipOn=null; }
        if(p===carrier){ [tx,ty]=carrierAim(p); vmax=runPace(p); if(p.slow&&t<p.slow) vmax*=p.slowK||.6; }
        else if(S.runCall&&LAB_ON()&&p.pull&&!p.pull.done){ const P=p.pull;
          if(t<P.at){ tx=p.x; ty=p.y-.25; }
          else { const q=P.pts[P.i]; if(q){ tx=q[0]; ty=q[1]; vmax=P.v||Math.max(vmax,PULL_V); if(Math.hypot(p.x-q[0],p.y-q[1])<.7) P.i++; }
            const tg=P.tgt&&!P.tgt.down&&!(P.tgt.lockedBy&&P.tgt.lockedBy!==p)?P.tgt:null;
            const f=tg||S.P.filter(dd=>dd.side==='d'&&!dd.down&&!(dd.blocked&&!dd.shed)&&!dd.lockedBy&&Math.abs(dd.x-P.hx)<3.2&&dd.y<7).sort((a,b)=>dist(a,p)-dist(b,p))[0];
            if(f&&(P.i>=P.pts.length-1||dist(p,f)<2.4)){ tx=f.x; ty=f.y-.6;
              if(dist(p,f)<1.05){ P.done=true;
                if(f.pos==='DL'){ const e={o:p,d:f,lev:.25,ax0:f.x,push:P.kick||(Math.sign(f.x-P.hx)||1),re:true}; f.blocked=true; f.shed=false; f.recover=0; p.blocking=f; p.role=null; S.eng.push(e); }
                else { p.climb=f; p.role=p===S.RB||p.pos==='TE'?'block':'climb'; f.blocked=true; f.lockedBy=p; } } }
            if(P.i>=P.pts.length&&!f){ P.done=true; p.role=null; } } }
        else if(S.runCall&&LAB_ON()&&p.blocking&&!p.blocking.shed&&p.pos!=='OL'){ tx=p.tx; ty=p.ty; }
        else if(S.runCall&&LAB_ON()&&p.pos==='OL'&&!(p.blocking&&!p.blocking.shed)&&p.lostTo&&!p.refit&&t-p.lostT<1.0&&!p.lostTo.down&&carrier){ const D=p.lostTo, c=carrier;
          tx=D.x+(c.x-D.x)*.3; ty=D.y+(c.y-D.y)*.3;
          if(dist(p,D)<.85&&dist(D,c)>1.2){ p.refit=true; const e={o:p,d:D,lev:-.35,ax0:D.x,push:Math.sign(D.x-(S.holeX||0))||1,re:true}; D.shed=false; D.blocked=true; p.blocking=D; S.eng.push(e); } }
        else if(p.pos==='QB'&&S.phase==='live'&&hold===p&&!S.scram&&carrier!==p&&(!S.runCall||PLAYS[S.call].qb)&&!(S.qbDash&&t<S.qbDash.until)&&(()=>{ const fr=S.P.filter(d=>d.side==='d'&&!d.down&&(d.shed||!d.blocked)&&dist(d,p)<3.4); if(!fr.length) return false;
            const th=fr.sort((a,b)=>dist(a,p)-dist(b,p))[0], dx=p.x-th.x, dy=p.y-th.y, d=Math.hypot(dx,dy)||1, side=Math.abs(dx)>.15?Math.sign(dx):(p.x>=0?1:-1), base=Math.max(PLAYS[S.call].qb?-4.9:S.scr?-8:-6.5,-4.5-Math.min(t,1.2)*2.4);
            tx=clamp(p.x+side*2.6+dx/d*.6,FC-SIDE+1,FC+SIDE-1); ty=clamp(p.y+Math.min(0,dy/d)*1.2,base-1.6,base+1); vmax=Math.min(p.vmax*.75,th.vmax*.9); S.qbHome=p.x; return true; })()){ }   /* (user 12-14: "stays within 6 yards of the middle of the field" "this should never have been the case") no pocket limit, only the sidelines; once he has slid he sets up where he is, not back over the ball */
        /* (12-10) THE QB'S FAKE (user: 'they should run their designated route even after they decide hand it off, right now
           they just stand there'): on a zone read he hands off and runs his keep path all the way out, then eases up */
        else if(p.pos==='QB'&&S.read&&S.read.kind==='read'&&S.read.done&&!S.read.kept&&carrier&&carrier!==p){ const K=PLAYS[S.call].read.keep, q=K[p.kmi||0];
          if(q){ tx=q[0]; ty=q[1]; vmax=p.vmax*0.85; if(Math.hypot(p.x-q[0],p.y-q[1])<.6) p.kmi=(p.kmi||0)+1; } else { tx=p.x; ty=p.y+.3; vmax=p.vmax*.35; } }
        else if(p.pos==='QB'){ if(S.qbDash&&t<S.qbDash.until){ tx=S.qbDash.x; ty=S.qbDash.y; vmax=p.vmax*1.4; } else if(!S.runCall||PLAYS[S.call].qb){ tx=S.qbHome!=null?S.qbHome:0; ty=Math.max(PLAYS[S.call].qb?-4.9:S.scr?-8:-6.5,-4.5-t*2.4); } else if(S.jet){ tx=S.ball.holder===p?0:-1.2*(PLAYS[S.call].jdir||PLAYS[S.call].dir); ty=S.ball.holder===p?JET_Y-.75:-4.2; } else { tx=-.6*PLAYS[S.call].dir; ty=S.form==='under'?-2.6:S.form==='pistol'?-3.9:-4.6; } }
        /* (12-08) THE MESH: on a read or an RPO the back rides past the QB while you decide; on a keep or a pull he carries
           out his fake for a second, then eases up */
        else if(S.read&&p===S.RB&&!S.read.done){ const q=PLAYS[S.call].path[p.mi||0]; if(q){ tx=q[0]; ty=q[1]; vmax=S.read.mv; if(Math.hypot(p.x-q[0],p.y-q[1])<.45) p.mi=(p.mi||0)+1; } }
        else if(p.role==='fake'){ const q=PLAYS[S.call].path[p.mi||0]; if(q&&t<(S.handT||0)+1.2){ tx=q[0]; ty=q[1]; if(Math.hypot(p.x-q[0],p.y-q[1])<.6) p.mi=(p.mi||0)+1; } else { tx=p.x; ty=p.y+.3; vmax=p.vmax*.35; } }
        /* THE SCREEN'S LINEMEN, once they let go: out flat to their spots in front of the catch. Before it's caught each takes
           on only a man who comes to him; after, the nearest man who could make the play. */
        else if(p.pos==='OL'&&p.scrSpot&&S.scr&&t>=S.scr.rel){ if(!p.scrGo){ p.scrGo=true; S.eng.filter(e=>e.o===p).forEach(e=>{ e.d.shed=true; e.d.blocked=false; }); p.blocking=null; }
          const c=carrier&&carrier!==QB?carrier:null, own=p.sblk&&!p.sblk.down&&p.sblk.lockedBy===p?p.sblk:null;
          if(own){ tx=own.x+(c?(c.x-own.x)*.15:0); ty=own.y-.7; }
          else { const f=S.P.filter(d=>d.side==='d'&&!d.down&&!(d.lockedBy&&d.lockedBy!==p)&&(c||d.pos!=='DL')).sort((a,b)=>dist(a,p)-dist(b,p))[0];
            if(f&&(c?dist(f,c)<10:dist(f,p)<2.2)){ tx=f.x; ty=f.y-.7; if(dist(p,f)<1.1){ f.blocked=true; f.lockedBy=p; p.sblk=f; } }
            else if(c){ tx=c.x+(p.scrSpot[0]-S.scr.who.x0)*.5; ty=c.y+2.5; } else [tx,ty]=p.scrSpot; } }
        else if(p.pick&&(()=>{ const q=pickGo(p,t); if(!q) return false; [tx,ty]=q; if(p.pos==='OL') tx=pickBeside(p,tx,ty); return true; })()){ if(p.pos==='OL'&&p.pickTill==null) vmax=Math.max(vmax,KNOB('olSlide',6)); }
        else if(p.pos==='OL'){ if(p.blocking&&!p.blocking.shed){ tx=p.tx; ty=p.ty; } else if(p.climb||p.role==='climb'){ const l=p.climb; tx=l.x; ty=l.y-.7; if(dist(p,l)<1.1){ l.blocked=true; l.lockedBy=p; } } else if(carrier&&carrier!==QB){ tx=carrier.x; ty=carrier.y-2; } else { tx=p.x; ty=Math.min(p.y,-1); } }
        else if(ballAir&&p!==hold&&(p===S.tgt||!p.clr&&dist(p,ballAir.to)<3)&&!['wall','stalk','block','lead','protect'].includes(p.role)&&!p.climb){ [tx,ty]=inb(ballAir.to.x,ballAir.to.y); }   /* only the man it's thrown to, and anyone right by the spot, breaks off his route for the ball */
        else if(p.role==='jet'){ tx=p.x+(PLAYS[S.call].jdir||PLAYS[S.call].dir)*4; ty=JET_Y; }
        else if(p.role==='rev'){ const c=S.carrier&&S.carrier!==p?S.carrier:null, jd=PLAYS[S.call].jdir||1, w=PLAYS[S.call].rev.wait||[2.6,-5.2]; tx=c?c.x-jd*.8:w[0]; ty=c?c.y-.9:w[1]; }
        /* (12-23) THE PUSH: the two lined up behind the quarterback stay on his hips and drive him into the pile */
        else if(p.role==='push'){ const sd=Math.sign(p.x0)||1, go=S.carrier===QB; tx=QB.x+sd*(go?.45:.7); ty=QB.y-(go?.85:1.5); if(go&&dist(p,QB)<1.5) p.shove=t; }
        /* the back leads out to the edge and takes the first man he meets there */
        /* LEAD BLOCK ON THE QB DRAW: beside the QB as if to pass-protect, then out in front of him once he takes off,
           going to get the free man nearest him and taking him on */
        else if(p.role==='leadQB'){ const c=S.carrier, ref=c||QB, PQ=PLAYS[S.call], hp=(PQ.path||[]).find(q=>q[1]>=-.5)||[(PQ.dir||1)*3,0],
            aim=c&&c.y>-.5?{x:c.x+c.vx*.3,y:c.y+2}:{x:hp[0],y:Math.min(hp[1],1)+1},   /* (12-21) he leads through the hole: the first free man in it, then the first in front of the QB; it used to be the man nearest the QB, often one in the middle */
            fr=S.P.filter(d=>d.side==='d'&&!d.down&&!d.lockedBy&&!(d.blocked&&!d.shed)&&d.y>ref.y-1), hot=c&&fr.filter(d=>dist(d,c)<2.5).sort((a,b)=>dist(a,c)-dist(b,c))[0],
            f=hot||fr.sort((a,b)=>dist(a,aim)-dist(b,aim))[0];   /* a man about to hit the QB first, wherever he is */
          if(c&&f&&dist(p,f)<1.2){ p.role='block'; p.climb=f; f.blocked=true; f.lockedBy=p; tx=f.x; ty=f.y-.7; }
          else if(!c){ tx=QB.x+.9*(KNOB('leadSide',1)?PQ.dir||1:1); ty=QB.y+.6; }   /* (12-30) on the side the play goes to: he always went to the right, so on the plays to the left he set off from the wrong side of him */
          else if(f&&dist(f,aim)<5){ tx=f.x; ty=f.y-.4; } else { tx=c.x+.4; ty=c.y+2.5; } }
        else if(p.role==='lead'){ const dir=PLAYS[S.call].dir, f=S.P.find(d=>d.side==='d'&&!d.down&&!d.lockedBy&&!(d.blocked&&!d.shed)&&dist(p,d)<1.4);
          if(f){ p.role='block'; p.climb=f; f.blocked=true; f.lockedBy=p; tx=f.x; ty=f.y-.7; } else { tx=dir*7.5; ty=t<.5?-2.8:1; } }
        /* a screen's blocker: the nearest man who could make the play, held */
        else if(p.role==='wall'){ const w=S.P.filter(d=>d.side==='d'&&!d.down&&d.pos!=='DL'&&!(d.lockedBy&&d.lockedBy!==p)).sort((a,b)=>dist(a,p)-dist(b,p))[0];
          if(w){ tx=w.x; ty=w.y-.7; if(dist(p,w)<1.1){ w.blocked=true; w.lockedBy=p; } } }
        /* (12-10) ON AN RPO the receivers out of the read go straight at the man over them at the snap and stay on him (user: 'the
           non available receivers should go block right away') */
        else if(p.role==='stalk'&&S.read&&S.read.kind==='rpo'&&p!==S.read.r){ if(!p.stalkOn||p.stalkOn.down) p.stalkOn=S.P.filter(d=>d.side==='d'&&!d.down&&(d.pos==='CB'||d.pos==='S')&&d!==S.read.C).sort((a,b)=>dist(a,p)-dist(b,p))[0]||null;
          const f=p.stalkOn; if(f){ tx=f.x; ty=f.y-.7; if(dist(p,f)<1.2&&(!f.lockedBy||f.lockedBy===p)){ f.blocked=true; f.lockedBy=p; } } else { tx=p.x; ty=p.y+.5; } }
        else if(p.role==='stalk'&&(LAB_ON()&&(window.LAB||{}).dfb!==false)){ const side=Math.sign(p.x)||1, ref=carrier&&(carrier!==QB||(S.read&&S.read.kept))?carrier:{x:S.holeX||0,y:1.5};
          const f=dfbPick(p,ref,S.P.filter(d=>(d.pos==='CB'||d.pos==='S')&&(Math.sign(d.x)===side||Math.abs(d.x)<3)));
          if(f){ tx=f.x+(ref.x-f.x)*.15; ty=f.y-.8; if(dist(p,f)<1.1&&!f.lockedBy&&(!carrier||dist(f,carrier)>1.2)){ f.blocked=true; f.lockedBy=p; } } else { tx=p.x; ty=p.y+.5; } }
        else if(p.role==='stalk'){ const c=S.CB[p===S.rec[0]?0:1]; tx=c.x; ty=c.y-.8; if(dist(p,c)<1.1&&carrier&&dist(c,carrier)>2){ c.blocked=true; c.lockedBy=p; } }
        else if(p.crk&&p.climb&&p.climb.lockedBy!==p&&(p.climb.down||p.climb.lockedBy||p.climb.y<p.y-.2)&&!crkNext(p)){ tx=p.x; ty=p.y+1; }   /* (12-29) nobody left in front of him */
        else if(p.crk&&p.climb&&p.climb.lockedBy!==p&&p.y<.7&&dist(p,p.climb)>1.6){ tx=(Math.sign(p.x)||1)*5.3; ty=1.6; }   /* round the outside of the tackle first, not through him: he comes at the backer from the side */
        else if(p.role==='block'||p.climb){ const l=p.climb||S.LB[1]; tx=l.x; ty=l.y-.7; if(dist(p,l)<1.1){ l.blocked=true; l.lockedBy=p; } }
        /* (12-23) THE PLAY FAKE: a back kept in on play action runs at the hole first, as if he had it, then finds a man to block */
        else if(p.role==='protect'&&p.pf&&t<.95&&p.pf[p.mi||0]){ const q=p.pf[p.mi||0]; tx=q[0]; ty=q[1]; if(Math.hypot(p.x-q[0],p.y-q[1])<.6) p.mi=(p.mi||0)+1; }
        else if(p.role==='protect'){ const free=S.LB.find(l=>!l.picked&&(!p.pf||l.y<2.2)); if(free){ tx=free.x; ty=free.y-.6; if(dist(p,free)<1){ free.picked=true; free.blocked=true; free.lockedBy=p; } } else if(p.pf){ tx=p.x; ty=Math.min(p.y,-.9); } else { tx=-1.5; ty=-5; } }   /* (12-23) after a play fake he stays at the line for whoever comes, he doesn't run after a backer who has dropped */
        /* (12-21) THE CHIP, on the TE delay and the check release: he blocks first, then runs his route. A rusher already on a
           lineman he knocks back (his blocking: the rusher's progress set back .12 to .4 of the way); a free one he takes on
           himself till he goes */
        else if(p.chipT&&t<p.chipT&&!carrier&&hold===QB){ let f=p.chipOn&&!p.chipOn.down?p.chipOn:null;
          if(!f) f=S.P.filter(d=>d.side==='d'&&!d.down&&(d.role==='rush'||d.role==='blitz')&&dist(d,p)<4.5&&(d.x-QB.x)*(p.x0-QB.x)>=0).sort((a,b)=>dist(a,p)-dist(b,p))[0]||null;
          if(f){ p.chipOn=f; tx=f.x+(QB.x-f.x)*.25; ty=f.y-.55;
            if(!p.chipped&&dist(p,f)<1.15){ p.chipped=true; if(window.LAB) LAB.chipN=(LAB.chipN||0)+1; const e=S.eng.find(q=>q.d===f&&!f.shed); if(e) e.w=Math.max(-.3,(e.w||0)-(.12+.28*A(p,p.pos==='TE'?0:2))); else if(!f.lockedBy){ f.blocked=true; f.lockedBy=p; } dust(f,4); } }
          else { tx=p.x; ty=p.y-.15; } }
        else if(p.role==='fakeRB'){ const d=PLAYS[S.call].dir||1; tx=-d*2.8; ty=.4; if(Math.hypot(p.x-tx,p.y-ty)<.9) p.role='block'; }   /* (12-21) the QB keep's fake: the back sells the handoff the other way */
        else if(p.jam&&t<p.jam&&!carrier){ tx=p.x; ty=p.y+.12; vmax=.8; }
        else if(p.route&&(!carrier||(carrier===QB&&S.scram&&carrier.y<-.2))){ if(p.optR&&!p.custom&&!p.optDone&&p.y>=p.y0+4.4) optBreak(p); if(S.drill&&!p.drill&&t>S.drill.t0+.2){ p.drill=true; if(window.LAB) LAB.drillN=(LAB.drillN||0)+1; }
          /* he won at the break: the man on him has lost a half a yard or more on the cut and is 1.8 yds off him (man coverage only) */
          if(p.brkChk&&t>=p.brkChk){ p.brkChk=0; const m=manOf(p); if(m&&p.brkD!=null&&dist(m,p)>=1.8&&dist(m,p)>=p.brkD+.5){ p.winT=t; if(window.LAB) LAB.winN=(LAB.winN||0)+1; } }
          const r=p.drill?drillPt(p,t):routeTarget(p); if(r){ tx=r[0]; ty=r[1]; } }
        else if(carrier&&p!==carrier&&carrier!==QB&&!S.runCall&&(LAB_ON()&&(window.LAB||{}).dfb!==false)){ const f=dfbPick(p,carrier,S.P.filter(d=>d.side==='d'));
          if(f){ if(f.lockedBy===p){ tx=f.x; ty=f.y-.7; } else { tx=f.x+(carrier.x-f.x)*.25; ty=f.y+(carrier.y-f.y)*.25; if(dist(p,f)<1.1&&dist(f,carrier)>1){ f.blocked=true; f.lockedBy=p; } } }
          else { tx=carrier.x+(p.x<carrier.x?-2:2); ty=carrier.y+1; } }
        else if(carrier&&p!==carrier){ tx=carrier.x+(p.x<carrier.x?-2:2); ty=carrier.y+1; }
      } else {
        if(p.lockedBy&&S.caught&&carrier&&carrier!==QB&&KNOB('blkOff',.5)&&carrier.y>p.y+KNOB('blkOff',.5)){ p.lockedBy=null; p.blocked=false; p.lbt=null; }   /* (12-29) a block down the field is over once the man with the ball is past it */
        const seen=Math.max(0,t-(p.react||.25)); if(p.stall&&t<p.stall) vmax*=(p.stallHard&&t<p.stallHard?.15:.5); p._deep=null;
        /* (user 12-11) no chase slowdown: a defender behind the carrier runs his full speed. It was there when defenders
           outran receivers; on one real-speed scale it only gave the carrier a free step (12,000-play bot: caught from behind
           after getting clear went 5-11% -> 21-28%) */
        if(p.recover&&t<p.recover) vmax*=.3;
        if((S.runCall||(carrier&&carrier!==QB&&(LAB_ON()&&(window.LAB||{}).dfb!==false)))&&LAB_ON()&&p.lockedBy&&!p.down&&dist(p,p.lockedBy)<1.6){ const b=p.lbt&&p.lbt.o===p.lockedBy?p.lbt:(p.lbt={o:p.lockedBy,d:p,lev:0}); btTick(b,t);
          if(b.lev<=BT_SHED){ p.lockedBy=null; p.blocked=false; p.recover=t+.3; p.lbt=null; } else { const m=Math.max(0,b.lev); tx=p.lockedBy.x; ty=p.lockedBy.y+.8+m*.35; vmax=1.2; } }
        else if(p.lockedBy&&!p.down&&dist(p,p.lockedBy)<1.6){ if(p.lockedBy.pick!==p&&Math.random()<dt*Math.max(.9,1.3+2*(ds(p,p.s&&p.s.stop!=null?'stop':'tkl')-stat(p.lockedBy,{TE:0,RB:2,WR:3}[p.lockedBy.pos]??0))/25)){ p.lockedBy=null; p.blocked=false; } else { tx=p.lockedBy.x; ty=p.lockedBy.y+.8; vmax=1.2; } }
        else if(p.blocked&&!p.shed&&p.pos==='DL'){ tx=p.tx; ty=p.ty; }
        /* (12-10) THE OFF CORNER ON THE RPO SLANT has his eyes on the QB: a ball out before the slant breaks is a quick throw in
           front of him, and he drives on it. Thrown on the break, it goes inside, away from him */
        else if(ballAir&&p.olev&&!p.press&&S.read&&S.read.kind==='rpo'&&p.man===S.read.r&&ballAir.t0<(S.read.r.brkT??99)&&t-ballAir.t0>.06){ tx=ballAir.to.x; ty=ballAir.to.y; vmax*=1.05; }
        else if(p.jamming&&t<p.jamming.jam){ tx=p.jamming.x; ty=p.jamming.y+.75; vmax=.8; }
        /* (12-08) THE READ END ONCE THE QB KEEPS IT takes the QB, not the back (user 12-08: he was running away from him). A man
           who crashed down has to stop and turn first, which is the point of keeping it on him. */
        /* (12-10) THE READ END STAYS ON HIS MAN (user: 'based on whatever player the end ends up keying on, they should stay
           focused on them for ~2 seconds after the read is made'): a crasher stays after the back, a man who stayed home stays
           on the QB (who carries out his keep as a fake), for 2 s after the QB decides, whoever has the ball */
        else if(p.role==='read'&&S.read&&S.read.kind==='read'&&S.read.done&&t<(S.handT||0)+2&&(p.crash?S.RB:QB)!==carrier){ const k=p.crash?S.RB:QB, lead=Math.min(.4,dist(p,k)/p.vmax); tx=k.x+k.vx*lead; ty=k.y+k.vy*lead; }
        else if(p.role==='read'&&carrier===QB&&S.read&&S.read.kept&&carrier.y<=.5){ const since=t-(S.handT||0); if(p.set&&carrier.y>p.y+1.2) p.set=0;   /* past him: no longer squared up */
          if(p.crash&&!p.rTurn){ p.rTurn=1; p.acc/=1.7-.5*Df(p,'stop'); }
          /* (12-08) the wrong keep: a man who stayed home is set for him, squared up and balanced, so he mirrors a cut (a juke
             took him half the time, so keeping on him paid as well as keeping on a crasher). The better he is, the more so. */
          if(!p.crash&&!p.rTurn){ p.rTurn=1; p.acc*=1.5+.5*Df(p,'stop'); p.set=t+2.6; }
          if(p.crash&&since<.38-.2*Df(p,'stop')){ tx=p.x+p.vx*.15; ty=p.y+p.vy*.15; vmax*=.3; }
          else { if(p.set&&t<p.set&&dist(p,carrier)<4) vmax*=1.18;   /* a set man's closing burst, the few steps to the QB */ const lead=Math.min(p.crash?.5:.3,dist(p,carrier)/p.vmax); tx=carrier.x+carrier.vx*lead+(p.crash?0:(Math.sign(p.rx0)||1)*0); ty=carrier.y+carrier.vy*lead; } }
        else if(p.role==='scrape'&&!carrier){ tx=p.scr[0]; ty=p.scr[1]; }
        /* (12-09) THE BACKER WHO SITS ON THE SLANT holds the window through the handoff: he has the slant until he is sure the
           back has the ball, then comes downhill (sooner the better he plays the run). That's the run's reward for reading him */
        else if(S.read&&S.read.C===p&&p.role==='window'&&carrier&&carrier===S.RB&&t<(S.handT||0)+0.7+0.25*(1-Df(p,'stop'))){ [tx,ty]=winPt(p); vmax*=.85; }
        else if(carrier&&!scrHold(p,carrier)&&(!S.runCall||p.role==='scrape'||(carrier===S.QB&&!(S.read&&S.read.kept)&&!(KNOB('qbRead',1)&&PLAYS[S.call].qb&&!/sneak$/.test(S.call)))||(p.role==='read'&&!p.crash&&(carrier===QB||t>=(S.handT||0)+.3))||carrier.y>.5||t>=(S.handT||0)+(p.reactR||p.react||.25)+({deep:.26,zone:.15,man:.18}[p.role]??.04)*(S.load?1-KNOB('smKey',.6)*S.loadK:1)+(S.jfake||(S.rev&&S.rev.done)||(S.read&&S.read.kept)?.3:0)+(S.read&&S.read.C===p&&p.bites===false?.6:0)))if(p===lastMan(carrier)){ const cu=KNOB('last',9), gap=p.y-carrier.y, d=dist(p,carrier);
            if(d<KNOB('lastHit',3.4)){ tx=carrier.x+carrier.vx*.25; ty=carrier.y+carrier.vy*.25; }   /* there he is: go and get him */
            else { const mx=clamp(carrier.x+carrier.vx*.4+Math.sign(FC-carrier.x)*Math.min(KNOB('lastIn',.8),Math.abs(FC-carrier.x)),FC-SIDE+1.5,FC+SIDE-1.5);   /* half a step to the inside, so the way that's open is the sideline */
              if(KNOB('meetR',1.2)&&S.caught&&Math.abs(mx-p.x)/p.vmax>gap/Math.max(2,carrier.vy)){ const m=meet(p,carrier); tx=m[0]; ty=Math.min(m[1]+1,S.goal-.5); }   /* (12-29) too far to the side to square up in time: he cuts him off instead */
              else if(gap>cu+1.5){ tx=mx; ty=carrier.y+cu; }
              else { S.lmQ=t; const wx=clamp((mx-p.x)*3.2,-vmax,vmax), wy=clamp((carrier.y+cu-p.y)*2.5,-1.5,vmax*KNOB('lastGive',.45)), v=Math.max(.3,Math.hypot(wx,wy)); tx=p.x+wx; ty=p.y+wy; vmax=Math.min(vmax,v); }   /* squared up: across with him as fast as he can, back only slowly, eyes on him all the while */
              ty=Math.min(ty,S.goal-1.5); } }
        else if(KNOB('meetR',1.2)&&S.caught&&dist(p,carrier)>KNOB('meetR',1.2)) [tx,ty]=meet(p,carrier);
        else { const cy=KNOB('chase',8), far=cy&&carrier.y>cy&&dist(p,carrier)>4.5, lead=far?angleTo(p,carrier):Math.min(1.1,dist(p,carrier)/p.vmax); tx=carrier.x+carrier.vx*lead; ty=carrier.y+carrier.vy*lead; if(far){ tx=clamp(tx,FC-SIDE+.6,FC+SIDE-.6); ty=Math.min(ty,S.goal-.5); } }
        else if(ballAir&&t-ballAir.t0>(p.role==='zone'?KNOB('zoneBreak',1):1)*(p.react||.25)*((ballAir.to.y<p.y-.5||S.P[ballAir.nearI]===p)&&p.pos!=='DL'?.5:p.role==='zone'||p.rally?.66:.8)+soldLag(p)){ tx=ballAir.to.x; ty=ballAir.to.y;
          /* (12-29) one who will not be there when the ball comes down runs for where the receiver goes with it, not for the spot */
          { const RA=KNOB('rallyA',2.5), g=S.tgt; if(RA&&p.pos!=='DL'&&g){ const L=Math.max(0,ballAir.t0+ballAir.dur-t), v=p.vmax*.985; if(Math.hypot(tx-p.x,ty-p.y)-1.2>L*v){ const u=(g.vmax||7.3)*.92, ux=clamp((g.vx||0)/(g.vmax||7.3),-.7,.7)*.7, uy=Math.sqrt(1-ux*ux); let q=0; for(;q<RA;q+=.1) if(Math.hypot(tx+ux*u*q-p.x,ty+uy*u*q-p.y)<=(L+.25+q)*v) break; tx=clamp(tx+ux*u*q,FC-SIDE+.6,FC+SIDE-.6); ty=Math.min(ty+uy*u*q,S.goal-.5); } } } const drv=(ballAir.to.y<p.y-.5||S.P[ballAir.nearI]===p)&&p.pos!=='DL'; vmax=p.vmax*(1+KNOB('airBoost',0)*(drv||(p.role==='zone'&&Math.hypot(ballAir.to.x-p.x,ballAir.to.y-p.y)<9)?.06:.04));   /* (12-21, user: "the defenders close on it quicker than the receivers") no more speed boost while the ball is up: a defender runs his own speed, as the receiver does (it was 4%, 6% driving on it) */ if(drv) p.drive=t; }   /* a short one thrown in front of him he sees early (user 11-25); (user 12-13) any ball landing in front of him, at any depth (the comeback against an off man), and the nearest man to the ball: he sees it early and DRIVES on it (half again as quick to full speed, below) */
        /* (12-08) THE READ END, left unblocked: down the line at the back, or he stays home on the edge, waiting for the QB */
        else if(p.role==='read'){ const R=S.RB, sd=Math.sign(p.rx0)||1, P=PLAYS[S.call].path, q=P[Math.min(P.length-1,(R.mi||0)+1)], mx=R.x*.4+q[0]*.6+sd*.3, my=R.y*.4+q[1]*.6+.4;
          if(t<.12){ tx=p.x; ty=p.y-.15; vmax*=.4; }
          else if(t<p.rT&&p.rLook==='sit'){ tx=p.rx0+sd*.35; ty=p.y-.25; vmax*=.38; }   /* he sits, as if staying home */
          else if(t<p.rT&&p.rLook==='squeeze'){ tx=mx; ty=my; vmax*=.62; }   /* he steps down inside, as if crashing */
          else if(p.crash){ if(!S.carrier){ tx=mx; ty=Math.abs(p.x-mx)>1.5?Math.max(my,-1.1):my; }   /* down the line first, then into the mesh */
          else { const tau=clamp(Math.hypot(R.x-p.x,R.y-p.y)/p.vmax,0,.7); tx=R.x+R.vx*tau+sd*.3; ty=R.y+R.vy*tau+.5; } }
          else if(p.rLook==='squeeze'){ tx=QB.x+sd*2; ty=QB.y+2.6; vmax*=.5; }   /* then flattens out, between the QB and the edge */
          else if(p.sit){ tx=p.sit[0]+sd*.5; ty=p.sit[1]; vmax*=.7; }
          else { tx=p.rx0-sd*.2; ty=-2; vmax*=.7; } }   /* he sits in the QB's lane, waiting for him */
        else if(p.role==='rush'||p.role==='blitz'){ tx=QB.x; ty=QB.y; if(t<.2) ty=p.y; if(p.gap&&t<.85){ tx=p.gap[0]; ty=p.gap[1]; } }
        else if(t<(p.react||.25)){ tx=p.x; ty=p.y+.3; }
        else if(S.runCall&&seen>.45&&hold&&hold!==QB){ tx=hold.x; ty=hold.y; }
        else if(S.runCall&&(p.role==='deep'||p.role==='zone')&&p.pos==='CB'&&KNOB('cbHold',1)){ tx=p.x; ty=p.y; vmax*=.35; }   /* (12-29) a zone corner reads a run as the safety does: he stays where he is until he sees it, and does not run back away from it */
        else if(S.runCall&&p.role==='deep'&&p.pos==='S'&&KNOB('sfHold',1)){ tx=p.x+(QB.x-p.x)*.1; ty=p.y; vmax*=.35; }   /* (12-24) HE READS IT FLAT-FOOTED: on a run a safety used to drop to his spot 16 yards deep as on a pass, and was still 10 to 13 yards away when the back came through the line, so the best run plays went for 10 to 14 yards a third of the time (12% now, 400 plays). Nobody runs faster. sfHold 0 = the old way */
        /* play action and the flea flicker: the backers and safeties step up for the run they see, for a moment */
        else if(S.bite&&t<(p.biteTo||S.bite.until)&&t>=(p.biteFrom||0)&&(p.pos==='LB'||p.pos==='S')&&(p.bites||p.biteTo)&&!p.lockedBy){ tx=S.bite.who.x; ty=S.bite.who.y+2.2; if(S.read&&S.read.C===p){ ty=Math.max(S.bite.who.y+.8,.2); vmax*=1.08; if(S.read.r===S.rec[1]&&KNOB('rpoFill',1)) tx=holeX(PLAYS[S.call]); } }   /* (12-24) RPO stick: he fills the hole the back is headed for, not the spot the back stands on, so handing it off into him costs something and the read counts */   /* (12-09) he fills his gap at the line, not in the backfield in the throwing lane */   /* (12-08) the read backer comes downhill for real: it opens the window behind him */
        else if(p.fool&&t<p.fool.until){ tx=p.fool.x; ty=p.y+.2; }   /* (try-out kEyes) he followed the quarterback's eyes */
        else if(p.role==='spy'){ tx=QB.x; ty=Math.max(QB.y+4.5,2.5); }
        else if(p.role==='window'){ [tx,ty]=winPt(p); vmax*=.85; }   /* (12-09) the RPO slant's sitter, squatting where it's caught */
        /* IN PHASE (user 11-25: covered men had the defender a yard in front, so a ball thrown behind both was the receiver's
           alone): once he has closed on his man he runs hip to hip with him, on his inside, level with him. A cut still wins a
           step on him by his read and his turn; he gets it back by his speed. */
        /* a backer or safety on a man well off him (a back swinging out) takes an angle to where he's going, as a zone man
           carrying one does, instead of trailing him (user 12-07) */
        else if(p.role==='man'){ banjo(p,seen); const m=p.man, at=look(p,m,dt), late=seen>1.7, ph=seen>1.1&&dist(p,m)<1.8, c=ph?.1:late?.4:Math.max(.9,(p.cush||3)*(1-Math.min(1,seen/(p.cushT||1.1))));
          const gap=dist(p,m), lead=p.pos!=='CB'&&gap>3?Math.min(1.1,gap/Math.max(4,p.vmax)):0;
          tx=at.x+p.mvx*(lead||.25)+(p.olev?(m.x<0?-1:1)*(p.press?0.5:1.3):(m.x<0?.55:-.55))*(late&&!ph?0:1);   /* (12-08) olev: outside leverage, the RPO slant's corner */ ty=at.y+Math.max(0,p.mvy)*(ph?.12:lead?Math.max(.3,lead*.6):.3)+c; p.inPhase=ph?m:null; }
        else if(p.plaster&&!p.plaster.down){ const m=p.plaster, ph=dist(p,m)<1.8; tx=m.x+m.vx*.3+(m.x<p.x?(ph?.55:.35):(ph?-.55:-.35)); ty=m.y+Math.max(0,m.vy)*(ph?.12:.35)+(ph?.1:.7); p.inPhase=ph?m:null; }
        else if(p.role==='zone'){ const cov=r=>S.P.some(q=>q!==p&&q.side==='d'&&!q.down&&(q.man===r||q.carry===r||q.plaster===r)&&dist(q,r)<dist(p,r));
          const isRB=r=>r&&r.pos==='RB', rbOut=r=>r.y>-2.5||(Math.abs(r.x)>5&&r.y>-4.5);   /* a back swinging out wide is a threat behind the line too (user 12-06) */
          /* HANDING OFF (user 12-06: open men in zone): a man who has run on past his zone, with a deep defender over the top of
             him, is that defender's; the underneath man lets him go and comes back for whoever comes into his zone under it */
          const handed=r=>r.y>p.spot[1]+4.5&&S.P.some(q=>q!==p&&q.side==='d'&&!q.down&&q.role==='deep'&&q._deep===r);
          if(p.carry&&(p.carry.down||!p.carry.route||Math.hypot(p.carry.x-p.spot[0],p.carry.y-p.spot[1])>(isRB(p.carry)&&p.rbKey?15:11)||cov(p.carry)||handed(p.carry))) p.carry=null;
          if(!p.carry){ let bd=99; S.rec.forEach(r=>{ if(!r.route||r.down||r.pick) return; const d2=Math.min(Math.hypot(r.x-p.spot[0],r.y-p.spot[1]),Math.hypot(r.x-p.x,r.y-p.y)*.9), lim=r.y<p.spot[1]?9:7.5;
              if(d2<lim&&d2<bd&&!cov(r)&&!handed(r)){ bd=d2; p.carry=r; } });
            if(!p.carry&&p.rbKey){ const b=S.rec.find(r=>isRB(r)&&r.route&&!r.down&&rbOut(r)&&!cov(r)&&dist(r,p)<14); if(b) p.carry=b; } }
          if(LAB_ON()&&(window.LAB||{}).rbk!==false&&p.rbKey&&(p.rbAware==null?(p.rbAware=Math.random()<.15+.45*Df(p,'cov')):p.rbAware)){   /* only a backer who reads it: likelier the better he covers */ const b=S.rec.find(q=>isRB(q)&&q.route&&!q.down&&rbOut(q)&&dist(q,p)<14);
            if(b&&p.carry!==b&&!S.P.some(q=>q!==p&&q.side==='d'&&!q.down&&(q.man===b||q.carry===b)&&dist(q,b)<=dist(p,b))){   /* someone further off than him doesn't count (user 12-07: an end dropped from the far side kept the near backer off the back) */ const me=S.P.filter(q=>q.side==='d'&&q.rbKey&&q.role==='zone'&&!q.down).sort((a,c)=>dist(a,b)-dist(c,b))[0]; if(me===p) p.carry=b; } }
          /* THE FLAT HAS AN OWNER (user 12-07: a back swinging to the flat behind the line was nobody's in zone, open almost every
             time). Once he has read it, the underneath man whose zone the flat is takes a back heading out wide to it: the corner
             squatting in Cover 2, the curl-flat man in Cover 3, the hook backer where there is no one else. He leaves the man he
             had if that man has gone on deep past him, is breaking inside to a hook man already on him, or the back is the nearer threat to the flat. */
          if(S.look!=='prevent'&&p.spot&&seen>.3+.4*(1-Df(p,'cov'))){ const fb=S.rec.find(r=>isRB(r)&&r.route&&!r.down&&Math.abs(r.x+r.vx*.6)>5&&Math.abs(r.vx)>1.5&&r.y>-4.8&&r.y<p.spot[1]+1);   /* heading out wide, read from where he is going */
            if(fb&&p.carry!==fb&&Math.sign(fb.x+fb.vx*.6)===Math.sign(p.spot[0]||p.x)){ const F={x:Math.sign(fb.x+fb.vx*.6)*10,y:2}, fd=r=>Math.hypot(r.x-F.x,r.y-F.y), own=S.P.filter(q=>q.side==='d'&&!q.down&&q.role==='zone'&&q.spot&&Math.sign(q.spot[0]||q.x)===Math.sign(F.x)).sort((a,c)=>Math.hypot(a.spot[0]-F.x,a.spot[1]-F.y)-Math.hypot(c.spot[0]-F.x,c.spot[1]-F.y))[0];   /* whose zone the flat is: the spot nearest it */
              if(own===p&&!S.P.some(q=>q!==p&&q.side==='d'&&!q.down&&(q.man===fb||q.carry===fb||q.plaster===fb)&&dist(q,fb)<=dist(p,fb))&&(!p.carry||p.carry.y>p.spot[1]+3||(p.carry.vx*Math.sign(F.x)<-1&&S.P.some(q=>q!==p&&q.side==='d'&&!q.down&&q.role==='zone'&&dist(q,p.carry)<3))||fd(fb)<fd(p.carry))) p.carry=fb; } }
          /* from a way off he takes an angle to where his man is going, not where he is (user 12-06: backers trailed a back
             swinging out to the flat and never got there) */
          if(p.carry){ const at=look(p,p.carry,dt), front=at.y<p.y-1, gap=dist(p,at), lead=gap>3?Math.min(1.1,gap/Math.max(4,p.vmax)):.25; tx=at.x+p.mvx*lead; ty=at.y+(front?.55:1)+Math.max(0,p.mvy)*Math.max(.3,lead*.6); } else { tx=p.spot[0]; ty=p.spot[1]; } }
        else if(p.role==='deep'){ let deep=null; const half=p.spot[0]===0?99:14; S.rec.forEach(r=>{ if(r.route&&!r.down&&r.y>9&&Math.abs(r.x-p.spot[0])<half&&(!deep||r.y>deep.y)) deep=r; }); /* over the top of him, where he's going: and while he's still running at the safety, the safety keeps his depth instead of coming down to meet him and being run past */
          p._deep=deep;
          /* QUICK GAME (user 11-25: off corners gave away everything underneath): a deep corner reads a route that stays short
             off its stem and comes down on it, sooner the better his coverage (.4 s at 99, .75 at 55); anything still going
             deep he respects till .95 as before */
          const shortR=r=>r.route&&Math.max(...r.route.map(q=>q[1]))+r.y0<9, quickR=r=>r.route&&(shortR(r)||r.route[0][1]+r.y0<=8), rd=.4+.35*(1-Df(p,'cov'));
          if(!deep&&p.pos==='CB'&&Math.abs(p.spot[0])>=12&&seen>rd){ let sh=null; S.rec.forEach(r=>{ if(r.route&&!r.down&&Math.sign(r.x)===Math.sign(p.spot[0])&&Math.abs(r.x)>5&&r.y<9&&(seen>.95||shortR(r))&&(!sh||Math.abs(r.x)>Math.abs(sh.x))) sh=r; });
            if(sh){ p._deep=sh; const at=look(p,sh,dt); tx=at.x+p.mvx*.25; ty=at.y+1.5+Math.max(0,p.mvy)*.3;   /* 1.5 yds over him (was 3; user 12-13: "seems like guys are getting open a lot"): close enough to drive on the throw */ deep=null; p.rally=true; } else p.rally=false; }
          /* THE ROBBER (user 12-06: open men in zone): a safety with a half or a quarter and nobody coming deep into it comes
             down, after a second's read, on the open man underneath on his side; anyone who then goes deep there takes him back */
          else if(!deep&&p.pos==='S'&&p.spot[0]!==0&&seen>1.1+.3*(1-Df(p,'cov'))){ let sh=null, bd=99; S.rec.forEach(r=>{ if(!r.route||r.down||r.y>=9||r.y<-1||Math.abs(r.x-p.spot[0])>10) return;
              if(S.P.some(q=>q!==p&&q.side==='d'&&!q.down&&(q.man===r||q.carry===r||q.plaster===r||(q.rally&&q._deep===r))&&dist(q,r)<4)) return; const d=dist(p,r); if(d<bd){ bd=d; sh=r; } });
            if(sh){ p._deep=sh; const at=look(p,sh,dt); tx=at.x+p.mvx*.4; ty=at.y+1.5+Math.max(0,p.mvy)*.3;   /* 1.5 over him, as the corner (was 3, 12-13) */ p.rally=true; } else p.rally=false; } else p.rally=false;
          if(p.rally){ /* closing on the short man, set above */ }
          else if(deep){ const at=look(p,deep,dt), ph=p.pos==='CB'&&seen>1.5&&dist(p,deep)<2.2;   /* a corner who has run with him plays him in phase; a safety stays over the top */
            tx=at.x+p.mvx*.3+(ph?(deep.x<FC?.55:-.55):0); ty=ph?deep.y-.25:p.pos==='CB'?at.y+Math.max(0,p.mvy)*.2+(seen>1.6?.6:1.5):at.y+Math.max(0,p.mvy)*.45+(seen>1.6?1:2.4);   /* (user 12-13: open men in zone) a deep-third corner plays tighter over the top: a fifth of a second of his run ahead and .6 / 1.5 yds (was nearly half a second and 1 / 2.4, which left 3-9 yds under him); a safety keeps the old depth */   /* in phase: at his hip, a touch behind, so a ball led out in front is still the receiver's to win */ if(!ph&&deep.vy>1.5&&deep.y<p.y) ty=Math.max(ty,Math.min(p.y,deep.y+7)); p.inPhase=ph?deep:null; }
          /* THE SLOW PEDAL (user 11-25): an outside third or quarter with nobody threatening him deep yet doesn't sprint to his
             landmark; he pedals, keeping six yards on the man outside on his side with outside leverage, so a quick throw in
             front of him is a short one he can drive on. Once someone gets past 9 he plays over the top as above. */
          else if(p.pos==='CB'&&Math.abs(p.spot[0])>=12){ let o=null; S.rec.forEach(r=>{ if(r.route&&!r.down&&Math.sign(r.x)===Math.sign(p.spot[0])&&Math.abs(r.x)>5&&(!o||Math.abs(r.x)>Math.abs(o.x))) o=r; });
            if(o&&quickR(o)){ tx=o.x+Math.sign(p.spot[0])*1.2; ty=Math.min(p.spot[1],Math.max(o.y+6*(S.look==='prevent'||S.look==='goalline'?1:KNOB('cbCush',1)),p.y-.2)); } else { tx=p.spot[0]; ty=p.spot[1]; } }
          else { tx=p.spot[0]; ty=p.spot[1]; } }
      }
      if(p.side==='d'&&!carrier&&!ballAir){ const m=p.role==='man'?p.man:p.plaster||(p.role==='zone'?p.carry:null)||p._deep; if(m&&!m.down&&m.route){ if(m.pick) ty=Math.max(ty,Math.min(p.y,1.2));   /* a back who stays in to block: the man on him waits for him at the line */ const v=Math.hypot(m.vx,m.vy), dx=m.x-p.x, dy=m.y-p.y, d=Math.hypot(dx,dy);
        /* COVERING A MAN he paces him: never more than .35 a second faster than the receiver can run, so a fast DB closes a
           lost step slowly and a slow one loses ground on a long route; what wins or loses the breaks is his read and his turn */
        if(v>1.5&&d>.8) vmax=Math.min(vmax,m.vmax+.35);
        /* (12-21) THE MISMATCH: a backer in coverage is a step slow in space (95% of his speed till the ball is out), so a tight end
           or back as fast as him gets away from him */
        if(p.pos==='LB') vmax*=KNOB('lbCov',.95); } }
      if(p.burst&&t<p.burst) vmax*=1.18;
      if(p.side==='d') ty=Math.min(ty,S.goal+9.5);
      /* the ball carrier bursts: he gets up to speed quicker than the men chasing him */
      if(p===carrier&&carrier!==QB){ const a0=p.acc; p.acc=a0*1.2*(p.burst&&t<p.burst?1.35:1); steer(p,tx,ty,dt,vmax); p.acc=a0; }
      else if(p.cutUntil&&t<p.cutUntil&&p.route){ const a0=p.acc; p.acc=a0*(p.cutK||1); steer(p,tx,ty,dt,vmax); p.acc=a0; }
      else if(p.drive===t){ const a0=p.acc; p.acc=a0*KNOB('driveK',1.5); steer(p,tx,ty,dt,vmax); p.acc=a0; }   /* (user 12-13) the drive: plants and goes, half again as quick to full speed (the extra quickness came out again 12-24, see SCORE_SET; the early break stays). Replays of 233 real manager throws (40 each):
         caught 63.7% -> 58.6%, the ball short of a man with his defender off in front 71.5% -> 61%, picks 1.0% -> 2.1%; a slower ball
         instead barely touched those (15% slower: 60.4%, the off-man throw unchanged; it took 50% slower to move it, 53% overall) */
      else steer(p,tx,ty,dt,vmax);
      p.x+=p.vx*dt; p.y+=p.vy*dt;
      if(p===QB&&hold===p&&carrier!==p){ const lim=SIDE-.6; if(p.x-FC>lim){ p.x=FC+lim; if(p.vx>0) p.vx=0; } else if(FC-p.x>lim){ p.x=FC-lim; if(p.vx<0) p.vx=0; } }   /* (user 12-14: "if the qb escapes out of bounds they are allowed to come back in") while he holds the ball and the game is moving him (an escape, a slide) he never crosses the sideline; once you scramble, out of bounds ends it as for any runner */
      if(S.home&&(S.home.rain||S.home.snow)&&!p.down&&t>(p.stepT||0)&&Math.hypot(p.vx,p.vy)>2.8){ p.stepT=t+.13+Math.random()*.05; burst(p.x+(Math.random()-.5)*.3,p.y,S.home.snow?8:7,{foot:1,cols:S.home.snow?['#ffffff','#ffffff','#eef4fa']:['#3d86e0','#2f74cc','#5b9cec'],sp:2.2,vz:S.home.snow?2.6:3.2,g:9,life:.55,s:S.home.snow?4:3}); }
      const sp=Math.hypot(p.vx,p.vy); if(p===carrier&&S.cut&&t<S.cut.until+.12) p.facing=p.vy>=-.5?'up':'down';
      if(p.mir&&t<p.mir&&p.mirC) p.facing=p.y>=p.mirC.y?'down':'up';   /* the shuffle: square to the runner */
      if(sp>3&&!p.down&&p.pos!=='OL'&&(!p.hT||t-p.hT>.1)){ const ux=p.vx/sp, uy=p.vy/sp; if(p.hx!=null&&p.hx*ux+p.hy*uy<.7&&!(p.plantUntil>t-.3)){ p.plantUntil=t+.12; p.plantDir=Math.sign(p.hx*uy-p.hy*ux)||1; } p.hx=ux; p.hy=uy; p.hT=t; }
      else if(sp<=3) p.hx=null;
      else if(sp>.6){ p.facing=face8(p.vx,p.vy,p.facing); }
      if(p.hT===t&&(p===carrier&&S.cut&&t<S.cut.until+.12||p.mir&&t<p.mir&&p.mirC)&&KNOB('faceFix',1)) p.facing=face8(p.vx,p.vy,p.facing);   /* (12-30, seen in the joined round) once in a tenth of a second the line above was passed over, and what the cut and the shuffle ask for (up, down) showed for one picture: the runner's back flashed two or three times a cut, and so did the man across from him */
      feet(p,sp,t,dt,carrier,hold);
      if(p.state==='leap') vmax*=.4;
      if(p===S.carrier&&p.lower&&t<p.lower&&!HOLD.has(p.state)) p.state='truck';
      else if(!HOLD.has(p.state)){ if(p.shove===t||p.pick&&p.pickTill!=null||p.blocking&&!p.blocking.shed||p.lockedBy&&dist(p,p.lockedBy)<1.4||(p.pos==='DL'&&p.blocked&&!p.shed)||(p.jam&&t<p.jam)||(p.jamming&&t<p.jamming.jam)) p.state='block'; else if(sp>.6) p.state='run'; else if(t>.05) p.state=p.side==='o'&&p.pos==='OL'?'block':'stance'; }
      if(p.stumble&&t<p.stumble){ p.state='fallF'; p.ff=Math.min(1,Math.floor((t-p.stumble0)/.14)); }
      p.ph+=sp*dt*1.5; if(HOLD.has(p.state)&&p.state!=='dive'&&t>p.until) p.state='run';
      if(p.state==='dive'&&t>p.until){ p.state='down'; p.down=true; }
    });
    S.P.forEach(p=>{ if(p.missed&&p.down&&t>p.upAt){ p.down=false; p.missed=false; p.state='run'; } });
    /* the flea flicker: handed to the back, and a beat later pitched back to the QB to throw */
    if(S.flea&&!S.runCall){ if(t>.3&&!S.fleaOut&&S.ball.holder===QB){ S.fleaOut=true; S.ball.holder=S.RB; hint('Wait for the pitch back'); }
      if(S.fleaOut&&!S.fleaBack&&t>1.0){ S.fleaBack=true; S.ball.holder=QB; S.RB.route=null; S.RB.role='protect'; hint('Tap to lob it · hold to zip it'); } }
    if(S.rev&&!S.rev.done&&S.carrier&&S.carrier!==S.rev.p&&!S.carrier.down&&t>(S.handT||0)+.1&&dist(S.rev.p,S.carrier)<1.7){ const V=S.rev.p, J=S.carrier;
      S.rev.done=true; S.ball.holder=V; S.carrier=V; S.handT=t; V.role=null; V.path=PLAYS[S.call].rev.path.map(a=>[a[0],a[1]]); J.role='lead'; V.chose=null; hint('Reverse'); }
    if(S.runCall&&S.ball.holder===QB&&!S.carrier&&!S.rpoPull&&(S.jet&&!PLAYS[S.call].fake?Math.abs(S.jet.x-QB.x)<.55||t>1.2:t>(PLAYS[S.call].delay||.55))){ const B=S.jet&&!PLAYS[S.call].fake?S.jet:(PLAYS[S.call].qb?QB:S.RB); if(/^toss|^sweep/.test(S.call)){ S.pitchV={t0:t,x:QB.x+.4,y:QB.y}; QB.state='throw'; QB.throw0=t; QB.throwIv=.07; QB.until=t+.3; QB.throwStyle='quick'; }
      S.ball.holder=B; S.carrier=B; S.handT=t; B.role=null; B.path=PLAYS[S.call].path.slice(S.read&&B===S.RB?Math.min(S.RB.mi||0,PLAYS[S.call].path.length-1):0).map(a=>[a[0],a[1]]);
      if(S.read){ S.read.done=true; S.QB.kmi=0; if(S.read.r){ S.read.r.route=null; S.read.r.role='stalk'; } }
      if(LAB_CTL()){ const L=labPathLen(B,B.path), PLc=PLAYS[S.call]; B.chose=null; S.pwEnd=t+clamp(L/Math.max(4,B.vmax)+.5,.6,2);
        if(S.preHole!=null){ const gx=S.preHole; S.preHole=null; c0hole(B,gx); } hint('Hold to wait for a hole · tap ahead to truck'); } else hint('Tap left or right of him to cut'); }
    hoTick(t); hitTick(t);
    if(S.press&&(S.phase!=='live'&&S.phase!=='motion'||S.seq||(S.carrier&&(t>=S.pwEnd||S.carrier.down||S.carrier.y>=-.1)))){ if(S.press.hold) labCommit(null); else S.press=null; }
    if(S.press&&!S.press.hold&&performance.now()-S.press.t0>180) S.press.hold=true;
    if(S.press&&S.press.hold&&S.phase==='live'){ const c=labBack(); if(c) S.gaps=labGaps(c); }
    if(!S.runCall&&S.ball.holder===QB&&!S.carrier&&!(S.qbSafe&&t<S.qbSafe)){ const r=S.P.find(p=>p.side==='d'&&!p.down&&(p.shed||!p.blocked)&&dist(p,QB)<.75);
      const pE=.06+A(QB,3)*.42, esc=!!r&&!r.escTried&&Math.random()<pE;   /* one roll; a share of a 90+ escape QB's escapes is a Houdini (12-11) */
      if(esc&&!S.seq&&!S.ps&&Math.random()<Math.min(specP(QB,'esc',.15,.4),SPEC_CAP/pE)){ r.escTried=true; houdini(QB,r); }
      else if(esc){ r.escTried=true; escWin(r); }
      else if(r){ r.escTried=true; const head=(r.vy*QB.vy+r.vx*QB.vx)<-1, k=Math.random(); fx(r,QB,r.y<QB.y-.3?(k<.5?'tackle':k<.8?'sling':'shoe'):k<.5?'tackle':(head&&k<.8)||k<.72?'hit':k<.82?'wrap':k<.91?'sling':'shoe');
        if(QB.y<=-S.yd) return end('Safety','Sacked in his own end zone. Two points to them.','safety',0);
        if(Math.random()<(.05+Dn(r,hawkOf(r))*.08+(1-A(QB,3))*.05)*(S.home&&(S.home.rain||S.home.snow)?1.5:1)){   /* a wet ball comes loose more: rain or snow, 1.5x */ const spot=fumble(QB); pop('Strip sack','#D9325E',QB); if(S.fx.kind==='sling') S.fx.scene=S.fx.v=undefined;   /* (12-29) the swing is only for a ball he keeps */
          if(Math.random()<.55) return end('Strip sack',(r.name||'#'+r.num)+' knocks it out of his hand and they fall on it.','to',0,spot);
          return end('Strip sack',(r.name||'#'+r.num)+' knocks it loose; your line falls on it.','loss',Math.round(Math.min(QB.y,spot.y))); }
        S.fx.flex=true; pop({sling:'Slung down',shoe:'Chased down'}[S.fx.kind]||'Sack','#D9325E',QB);
        return end('Sacked',(r.name?r.name+' gets him. ':'')+'Down '+Math.max(1,Math.round(-QB.y-1))+' behind the line.','loss',Math.round(QB.y)); } }
    /* the big hit over the middle, a beat after the catch. (user 12-21) Never while a move or a catch scene plays: the man
       Boxed out, Mossed or Ripped away was making it from the grass, and so was a man a receiver juked or spun right after
       the catch. It waits for the scene to end, and a man it left on the ground (or diving) doesn't make it. */
    if(S.bigHit&&!S.seq&&!S.ps&&t>=Math.max(S.bigHit.at,S.secure||0)&&S.carrier&&!S.over){ const d=S.bigHit.d, sk=S.bigHit.sk, c=S.carrier, up=!d.down&&d.state!=='dive', stay=up&&dist(d,c)<2.4&&c.feet&&t<c.feet; S.bigHit=null;
      if(stay&&fromBehind(d,c)) throwOff(c,d); else if(!stay&&up&&dist(d,c)<2.4&&firstMan(c,d)){} else
      if(up&&dist(d,c)<2.4&&fromBehind(d,c)) return tackled(c,d);
      else if(up&&dist(d,c)<2.4){ d.x=c.x+(d.x<c.x?-.5:.5); d.y=c.y+.4;
        if(Math.random()<.34-(sk!=null?sk:A(c,HANDS[c.pos]??2))*.2){ S.caught=false; fx(d,c,'hit'); S.ball.holder=null; return end('Jarred loose',(d.name||'#'+d.num)+' hits him as it arrives and it comes out.','inc',0,{x:c.x+.7,y:c.y-.5}); }
        if(stay) throwOff(c,d); else return tackled(c,d,'hit'); } }
    const air=S.ball.air;
    /* (12-11) a Laser finds his man: the spot it comes down on follows where he will be (up to 2.5 yds in all, 6 yds a second),
       so a man knocked off his route still has it put on him */
    if(air&&air.laser&&air.tgt&&!air.tgt.down&&t>=air.t0&&(air.hom||0)<2.5){ const g=air.tgt, rem=Math.max(0,air.t0+air.dur-t), wx=g.x+(g.vx||0)*rem, wy=g.y+(g.vy||0)*rem, dx=wx-air.to.x, dy=wy-air.to.y, m=Math.hypot(dx,dy), st=Math.min(m,6*dt,2.5-(air.hom||0));
      if(m>.05){ air.to={x:air.to.x+dx/m*st,y:air.to.y+dy/m*st}; air.hom=(air.hom||0)+st; } }
    if(air&&!air.rose&&t>=air.t0+air.dur-.16&&(air.power||0)<=.66&&(air.d>=15||(air.power||0)<.34)){ air.rose=true; const to=air.to, nr=(L)=>L.sort((a,b)=>dist(a,to)-dist(b,to))[0];
      const r=nr(S.rec.filter(x=>!x.down)), d=nr(S.P.filter(p=>p.side==='d'&&!p.down&&p.pos!=='DL'));
      if(r&&d&&dist(r,to)<catchR(r)+.2&&dist(d,to)<1.15){ [r,d].forEach(p=>{ p.state='leap'; p.leap0=t; p.until=t+.4; p.leapH=20; }); r.rose=true; } }
    if(air&&t>=air.t0+air.dur){ S.ball.air=null; return arrive(air); }
    if(air&&t>=air.t0){ const f=(t-air.t0)/air.dur;
      if(f>.12&&f<.88){ const h=2.1*(1-f)+1.3*f+Math.sin(Math.PI*f)*(air.arcT??air.arc),   /* out of his hand at about 6 feet, into the receiver's at his chest */ gx=air.from.x+(air.to.x-air.from.x)*f, gy=air.from.y+(air.to.y-air.from.y)*f;
        for(const p of S.P){ if(p.side!=='d'||p.down||(air.tried&&air.tried.has(p))) continue;
          if(p.pos==='DL'&&S.read&&S.read.kind==='rpo'&&p.blocked&&!p.shed) continue;   /* (12-09) on an RPO a lineman locked up with a blocker is playing the run, his hands on the man: he bats nothing (1 in 5 right slants were batted) */
          if(h>(p.pos==='DL'?2.65:2.5)||Math.hypot(p.x-gx,p.y-gy)>(p.pos==='DL'?.6:.8)) continue;
          (air.tried=air.tried||new Set()).add(p); if(Math.random()>(p.pos==='DL'?.14+Dn(p,'rush')*.12:.3+Dn(p,hawkOf(p))*.25)) continue;
          p.state='leap'; p.leap0=S.t; p.until=S.t+.38; S.ball.air=null; const at={x:gx,y:gy};
          if(Math.random()<.05+Dn(p,hawkOf(p))*.05){ p.state='catch'; p.x=gx; p.y=gy; S.ball.holder=p; pop('Tipped & picked','#D9325E',p); sparks(p,8); celebrateD(p); return end('Intercepted',(p.name||'#'+p.num)+' gets a hand up and it falls to him.','to',0,at); }
          pop(p.pos==='DL'?'Batted down':'Tipped','#D9325E',p); sparks(p,8); return end(p.pos==='DL'?'Batted down':'Tipped away',(p.name||'#'+p.num)+' got a hand on it in the air.','inc',0,at); } } }
    if(S.slipEnd&&t>=S.slipEnd.t){ const p=S.slipEnd.p; S.slipEnd=null; if(p.y<=-S.yd) return end('Safety','He slipped in his own end zone. Two points to them.','safety',0); const y=Math.round(p.y);
      return end('Slipped',(p.name||'#'+p.num)+' lost his footing and went down'+(y>0?', '+y+' yards.':'.'),y>0?'gain':'loss',y); }
    const c=S.carrier;
    if(c&&!c.down&&!S.over&&!S.seq&&!S.ps&&!(c===S.catcher&&t<(S.secure||0))){
      for(const p of S.P){ if(p.side!=='d'||p.down||p.state==='dive'||(p.lockedBy&&dist(p,p.lockedBy)<1.3)) continue;
        /* lost the shuffle: no tackle off this juke. If he gets to him while it lasts, he misses the way a juke beats a man, the
           juke or spin scene, Broke his ankles a share of the time as before (user 12-12: the wins keep their animations) */
        if(p.mirL&&t<p.mirL){ if(dist(p,c)<.95&&(!p.tried||t-p.tried>.5)){ p.tried=t; const el=elK(c), front=((p.x-c.x)*c.vx+(p.y-c.y)*c.vy)/(Math.hypot(c.vx,c.vy)||1)>-.3;
            if(move(c,p,0,el,specShares(c,p,true,front,false,el,pwOf(c),ptOf(c)))) break; dive(p,c); p.missed=true; p.upAt=t+1.1; stumble(c,p); } continue; }
        if(p.recover&&t<p.recover&&LAB_ON()) continue;
        if(c.feet&&t<c.feet&&c===S.catcher&&dist(p,c)<.95&&!(p.pos==='DL'&&p.blocked&&!p.shed)){ p.tried=t; c.fm=1; throwOff(c,p); break; }
        if(p.pos==='DL'&&p.blocked&&!p.shed){ const e=LAB_ON()&&S.runCall?S.eng.find(x=>x.d===p&&!x.off):null, kk=e?clamp(-e.lev,0,1):1; if(dist(p,c)<.6&&Math.random()<dt*2.2*kk*(.2+1.6*Df(p,'stop'))) return tackled(c,p,'tackle'); continue; }
        if(p.role==='read'&&S.read&&S.read.kind==='read'&&S.read.done&&t<(S.handT||0)+2&&(p.crash?S.RB:S.QB)!==c) continue;   /* (12-10) on his man, not the ball */
        if(dist(p,c)<(p.set&&t<p.set&&c===S.QB?1.3:.95)&&(!p.tried||t-p.tried>.5)){ p.tried=t; if(firstMan(c,p)) break; const pw=pwOf(c), el=elK(c);
          const cut=c.juke&&t<c.juke&&!(p.mirW&&t<p.mirW), front=((p.x-c.x)*c.vx+(p.y-c.y)*c.vy)/(Math.hypot(c.vx,c.vy)||1)>-.3;
          const tk=LAB_CTL()&&c.truck&&t<c.truck, pT=ptOf(c);
          const sp=specShares(c,p,cut,front,tk,el,pw,pT);   /* (12-11) which of his wins here are the spectacular ones */
          /* (12-11) THE TRUCK YOU CALL is his power against the man's tackling on the same curve as a juke is his elusiveness (user:
             a 99 juking a 99 tackler was a coin flip, a 99 truck 26%; "elusiveness shouldn't add anything to trucking"). Without the
             call, power alone can still run a man over now and then. */
          if(!cut&&front&&tk){ if(Math.random()<tkOk(p,pT)*(1-(.05+pT*.429))) return tackled(c,p); if(window.LAB&&LAB.note) LAB.note('truck'); startSeq(Math.random()<sp.xTruck?'xTruck':'truck',c,p); break; }
          if(!cut&&front&&pw>0&&Math.random()<.15*pw*(1-.6*Df(p,'tkl'))){ startSeq(Math.random()<sp.xTruck?'xTruck':'truck',c,p); break; }
          /* (try-out kStiff) HE HOLDS HIM OFF: a tackler from beside or behind him, not off a cut and not one he lowers his shoulder at; once in 1.2 s, less and less the further he has run (never past 17 yards, so it makes no long run longer), never with fewer than two men still in front of him, and half as often against a Brick Wall. His price: when the hand does not hold, he was reaching and not driving, and hardly falls forward */
          if(c.pos==='RB'&&!cut&&!tk&&!(c.kst&&t<c.kst)){ const kS=kU(c,'kStiff'); if(kS){ const v=Math.hypot(c.vx,c.vy)||1, al=((p.x-c.x)*c.vx+(p.y-c.y)*c.vy)/(v*(dist(p,c)||1)); if(al<KNOB('stFront',.62)&&!S.P.some(q=>q.side==='d'&&q!==p&&!q.down&&!q.blocked&&!q.lockedBy&&dist(q,c)<1.7)&&S.P.filter(q=>q.side==='d'&&q!==p&&!q.down&&!q.lockedBy&&q.y>c.y+1).length>=KNOB('stAhead',2)){ c.kst=t+1.2; kN('kStiffTryN'); if(Math.random()<KNOB('stK',.22)*kS*(1.25-Df(p,'tkl'))*clamp(1.1-c.y/KNOB('stFar',16),0,1)*(kStyle()==='wall'?.5:1)){ kN('kStiffN'); startSeq('stiff',c,p); break; } c.kstF=t; } } }
          const ok=Math.random()<tkOk(p,el)*(cut?1-JUKE(el)*(p.set&&t<p.set?0.3+.3*(1-Df(p,'stop')):1):1)*(p.set&&t<p.set&&c===S.QB?1-Math.max(0,dist(p,c)-.95)*.6:1);   /* (12-08) p.set: the read end who stayed home, squared up for the keep: harder to juke, and he gets an arm on him a little further out */
          if(ok) return tackled(c,p); if(move(c,p,0,el,sp)) break; dive(p,c); p.missed=true; p.upAt=t+1.1; c.slow=t+.35*(1-pw*.6); c.slowK=.6; stumble(c,p,1); }
        /* THE DIVING TACKLE, the defense's juke: a man a step or two short who can't close (beside him or behind him, the
           runner getting away) lays out for his legs, once a play. It reaches to 2.1 yds but catches less than a tackle, as
           well from his longest reach as from up close (user 12-13: "I dont think dive percentage should vary by distance"), and a cut just before it beats it the way a juke beats a tackle. Miss and he's on the
           ground for a second. Two men at most dive a play, and a man who gets the look takes it 3 times in 10. */
        else if(p.pos!=='DL'&&!p.dived&&!p.blocked&&(!p.tried||t-p.tried>.5)){   /* linemen don't dive */ const dd=dist(p,c), sp=Math.hypot(c.vx,c.vy);
          if(dd>=1.2&&dd<1.8+.6*Df(p,'tkl')&&sp>3&&((c.x-p.x)*c.vx+(c.y-p.y)*c.vy)/(dd*sp)>.3&&runPace(c)>=p.vmax*.97&&(S.dove||0)<2&&(p.dived=true,Math.random()<.2)){   /* a chance, not a habit: a man who gets the look takes it 2 times in 10 (user 12-13, was 3) */
            S.dove=(S.dove||0)+1; p.tried=t; const el=elK(c);
            const base=tkOk(p,el);
            if(Math.random()<base*(.8+.4*Df(p,'tkl'))*.9125*(c.juke&&t<c.juke?1-JUKE(el):1)*   /* .9125: what a dive from 1.2 yds caught, now for every dive (was 1-(dd-.95)*.35, less the further) */(S.home&&(S.home.rain||S.home.snow)?.75:1)){ pop('Diving tackle','#D9325E',p); return tackled(c,p,'shoe'); }
            dive(p,c); p.missed=true; p.upAt=t+1.0; pop(c.juke&&t<c.juke?'Juked the dive':'Dove and missed','#4C9EFF',c,.2); stumble(c,p); } } }
      if(Math.abs(c.x-FC)>SIDE){ end('Out of bounds',spotText(c),c.y>0?'gain':'loss',Math.round(c.y)); return sideEnd(c); }
      if(S.home&&(S.home.rain||S.home.snow)&&c!==S.QB&&Math.hypot(c.vx,c.vy)>4.5&&Math.random()<dt*SLIP) return slip(c,true);   /* the same for everyone running flat out; only a cut is likelier */
      if(c.y>=S.goal) return end('Touchdown',(c.name||'#'+c.num)+' takes it '+S.goal+' yards to the end zone.','td',S.goal);
    }
    /* everyone else on a wet field: a rare slip for a man running flat out, once the play is under way */
    if(S.home&&(S.home.rain||S.home.snow)&&S.phase==='live'&&!S.seq&&!S.ps&&(!S.runCall||S.carrier)){ const rate=SLIP;
      for(const p of S.P){ if(p===S.carrier||p===S.QB||p.pos==='OL'||p.down||p.fxd||p.seqd||p.state==='dive'||(p.blocked&&!p.shed)||p.lockedBy) continue;
        if(Math.hypot(p.vx,p.vy)>4.5&&Math.random()<dt*rate){ slip(p,false,!(S.carrier&&dist(p,S.carrier)<9||!S.carrier)); } } }
    const f=S.ball.air?{x:S.ball.air.from.x+(S.ball.air.to.x-S.ball.air.from.x)*((t-S.ball.air.t0)/S.ball.air.dur),y:S.ball.air.from.y+(S.ball.air.to.y-S.ball.air.from.y)*((t-S.ball.air.t0)/S.ball.air.dur)}:(S.carrier||QB);
    { const e=S.carrier&&f===S.carrier?EDGE:2; S.cam.x+=(clamp(f.x,FC-SIDE+VIEW/2-e,FC+SIDE-VIEW/2+e)-S.cam.x)*Math.min(1,dt*3); } S.cam.y+=(f.y+Math.min(camTop(),4+(S.carrier&&f===S.carrier?clamp((f.vy-5.2)*1.3,0,2.6):0))-S.cam.y)*Math.min(1,dt*3);   /* (12-23) the faster he runs, the further ahead you see */
  }
  const spotText=c=>(c.y>=0?'Gain of '+Math.round(c.y):'Loss of '+Math.round(-c.y))+'.';
  const SLIP=.0143;   /* a running man's slip chance a second on a wet field, rain or snow, ball or no ball */
  function slip(p,isC,quiet){ if(!quiet) pop('Slipped','#F0CE26',p,.2); dust(p,6); p.state='slip'; p._st='slip'; p._st0=S.t; p.down=true; p.vx*=.3; p.vy*=.3;
    /* a ball carrier goes down where he fell: the play runs on a beat so his fall plays out, then the whistle */
    if(isC){ p.juke=0; S.slipEnd={t:S.t+.6,p}; return; }
    p.missed=true; p.upAt=S.t+1.0; }
  function dive(p,c){ p.state='dive'; p.until=S.t+.3; p.facing=FACE[dir4(c.x-p.x,(c.y??p.y)-p.y)]; if(window.MOVES) MOVES.miss(p,c.x-p.x,(c.y??p.y)-p.y,S.t); dust(p,5); }
  /* three ways down: a wrap-up (he's held and taken down forward), a big hit (met head on and knocked back) and a
     shoestring dive from behind (tripped and sent sprawling forward). Both men act it out together. */
  /* a direction on the field as a scene's way: 1 right, -1 left, 'up' the field, 'down' it */
  const dir4=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?(dx>=0?1:-1):(dy>=0?'up':'down');
  /* EIGHT WAYS (user 12-06): which of eight ways a man faces, from where he's going (up the field is +y). Within 30 degrees
     of the way he already faces he keeps it, so a man running near the line between two doesn't flicker. */
  const FACE8=['right','upRight','up','upLeft','left','downLeft','down','downRight'];
  function face8(vx,vy,cur){ const a=Math.atan2(vy,vx), ci=FACE8.indexOf(cur);
    if(ci>=0){ const d=Math.abs(((a-ci*Math.PI/4)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI); if(d<Math.PI/6) return cur; }
    return FACE8[((Math.round(a/(Math.PI/4))%8)+8)%8]; }
  const FACE={'1':'right','-1':'left',up:'up',down:'down'}, OPP={right:'left',left:'right',up:'down',down:'up',upRight:'downLeft',downLeft:'upRight',upLeft:'downRight',downRight:'upLeft'};
  /* put a man where a scene left him: 'across' is the scene's own offset, in sprite pixels along its way */
  function sceneSpot(p,ax,ay,dir,across,isA,lat,wide){ const v=dir==='up'||dir==='down', ds=sceneDir(dir), yd=across*SC/K, ld=(lat||0)*SC/K;
    p.x=ax+(v?(isA?(wide||9)*SC/K:0)+ds*ld:ds*yd); p.y=ay+(v?ds*yd*DK:-ds*ld*DK); }
  function fx(p,c,kind,y0){
    const dir=Math.abs(c.vx)>.9?Math.sign(c.vx):(p.x<c.x?1:-1);
    c.down=true; c.fxd=true; p.fxd=true; p.down=true; xOff(c); xOff(p); S.fx={kind,a:p,b:c,t0:S.t,dir};
    /* head on (wrap, hit, lift) he's met from the side the tackler is on; from behind (shoe, drag) he's chased from it */
    /* the scene's way: met head on (wrap, hit) he faces the tackler; chased (shoe, drag) the tackler comes from behind;
       a standard tackle goes the way he was running */
    if(SCENES[kind]&&(kind!=='sling'||KNOB('slingSc',1)&&(!window.MOVES||MOVES.ready('sling','07')))){ const v=Math.hypot(c.vx,c.vy), sd=kind==='wrap'||kind==='hit'?dir4(p.x-c.x,p.y-c.y):kind==='tackle'&&v>.5?dir4(c.vx,c.vy):dir4(c.x-p.x,c.y-p.y);
      Object.assign(S.fx,{scene:true,ax:c.x,ay:c.y,sdir:sd}); c.facing=FACE[sd]; p.facing=SCENES[kind].A.face>0?c.facing:OPP[c.facing]; }
    dust(c,14); if(kind==='hit') sparks(c,10);
    /* a second man close by piles on */
    const g=S.P.find(d=>d.side==='d'&&d!==p&&!d.down&&!d.seqd&&Math.hypot(d.x-c.x,d.y-c.y)<1.35&&Math.random()<.55);
    if(g){ S.fx.c2=g; g.fxd=true; g.down=true; if(kind!=='hit') pop('Gang tackle','#D9325E',c); }
    if(c.side==='o'&&c.ri!=null) wear(c,kind,!!g);
    if(window.MOVES) MOVES.fx(S.fx,p,c,{K,SC,t:S.t,y0,gap:S.ret?99:S.goal-c.y,need:S.ret?0:S.togo-c.y,sack:c===S.QB&&!S.carrier&&!S.ret,pw:c.side==='o'?(c.pos==='QB'?.25:pwOf(c)):.4}); }   /* (12-23) which drawing of it (v6-moves.js) */
  /* ═══ AFTER THE WHISTLE (12-08) ═══ once the play is dead: the runner who moved the chains points down the field, a
     teammate comes over and gives the man on the grass a hand up, and after a touchdown the nearest teammate runs over
     for a high five. Looks only: the play, the spot and the clock are already settled when any of it starts. */
  /* ═══ THE KICK METER (12-08) ═══ a field goal is kicked, not rolled. The holder kneels seven yards back, the kicker sets,
     and a needle sweeps the bar; a tap kicks it. Stopped in the green it's good; outside, it goes wide to that side. The
     green narrows with the distance (and a little more in the rain or snow) and the needle quickens. Then the ball flies at
     the posts, and the match takes the result as it took the roll before.
     THE VIEW (user 12-08: "looking right at them from where you are taking the field goal ... the top down field view
     wont work here"): for the whole kick the field is drawn from a camera up behind the kicker, turned toward the posts,
     with the same painted men on it, smaller the farther off they are, the stands behind the end zone and the posts ahead.
     WIND (user 12-08): every game has its own, and it turns round with the teams each quarter. Across the field it pushes
     the ball on its way, so he aims into it; in his face the kick plays longer (the good window narrows), at his back
     shorter. The flags on top of the uprights show it, and so does the meter's wind line. The ball slows as it gets to the
     posts, for the suspense.
     THE GREEN IS WHERE IT'S GOOD (12-24, user: "the green zone in the field goal may be misleading, because i dont think
     thats where youre always aiming right?"). It used to stay in the middle whatever the wind did; of the league's first 20
     misses 14 were stopped where the bar looked good, and 32 good ones where it didn't. Now the band is the good window
     itself, to the edge: the wind moves it and makes it wider or narrower.
     THE NEEDLE STOPS WHERE YOU SEE IT (12-25, user: "on kicks the only lag is the time between when you tap and where the bar
     goes"). For a day the browser ran the needle on its own (12-24, "the accuracy bar on the field goal is laggy for some")
     and the page only heard of the tap later: it ran on until then and sprang back to where it was as the finger landed, or
     to a place he never saw, because Safari starts such an animation later than asked. What moves it and what stops it are
     one again: the page puts it there once a frame (runKick, fgPut), and a tap leaves it where it was last put and judges
     that place (fgTap), whatever the clock says. So the page has to be free while it runs: what a kick needs is painted
     before there is a kick (fgSoon), whatever is left waits for the needle to turn at an end of the bar, where nobody taps
     (runKick), and the stands are painted a few rows a frame, as many as the phone can take (kickStand). */
  const fgZone=d=>clamp(.34-(d-18)*.0068,.085,.34)*(S.home&&(S.home.rain||S.home.snow)?.85:1), fgPer=d=>clamp(1.7-(d-18)*.012,1.05,1.7);
  /* (12-23, user: "was just on the 43 and didnt get an option to kick one") offered out to 65 yards, their 48. (12-30, Bryan: "Allow 60 yard field goals") 60 is a kick like any other now: the good window begins to narrow past it,
     not past 57, and then fast, down to what 65 always was. A thumb that stops the needle within .04 s makes 69 in a hundred from 50, 49 from 57, 47 from 60, 39 from 62 and 26 from 65; the NFL makes 40 to 50 from 60 */
  const FGMAX=65, fgFar=d=>d>60?1-(d-60)*.088:1;
  const fgWord=d=>{ const w=fgZone(d); return w>.22?'Easy':w>.15?'Fair':w>.1?'Hard':'Long shot'; };
  function fgNeedle(K,at){ const u=(Math.max(0,(at==null?performance.now():at)-K.m0)/1000/K.per)%1; return u<.5?-1+u*4:3-u*4; }   /* a steady sweep, edge to edge and back */
  /* where the needle stands on the glass: K.np, and nothing else moves it. K.m0 is its clock as well as the meter's; a question on the screen (the loop) stops both */
  function fgPut(K,v){ const n=K.nd&&K.nd.isConnected?K.nd:K.nd=document.getElementById('fgn'); K.np=v; if(n) n.style.transform='translateX('+(50+v*50)+'%)'; }
  /* the game's wind, set with the home side: calm to a gale, more of it in the rain and snow, from any direction */
  function windGen(h,rnd){ const R=rnd||Math.random, r=R(), wet=!!(h&&(h.rain||h.snow)), mph=r<(wet?.18:.36)?Math.round(R()*2):r<(wet?.58:.8)?4+Math.round(R()*8):12+Math.round(R()*(wet?14:9)); return {mph,a:R()*P2}; }   /* (12-11) rnd: a seeded roll, so both phones in a head-to-head game get the same wind */
  /* the wind on this kick, against the way he kicks it: x across (+ left to right), y along (+ at his back). The teams
     change ends each quarter, so it turns round with them. The play lab can set it. */
  function windNow(){ const L=window.LAB&&LAB.wind&&LAB.wind!=='random'?LAB.wind:null;
    if(L) return ({calm:{x:0,y:0},head:{x:0,y:-16},tail:{x:0,y:16},left:{x:-16,y:0},right:{x:16,y:0}})[L]||{x:0,y:0};
    const w=(S.home&&S.home.wind)||{mph:0,a:0}, q=typeof MATCH!=='undefined'&&MATCH&&MATCH._M?(MATCH._M().q||1):1, sg=q%2?1:-1;
    return {x:sg*w.mph*Math.cos(w.a),y:sg*w.mph*Math.sin(w.a)}; }
  function windWords(w){ const m=Math.round(Math.hypot(w.x,w.y)); if(m<3) return 'Calm';
    const along=Math.abs(w.y)>=Math.abs(w.x)*.45, across=Math.abs(w.x)>=Math.abs(w.y)*.45;
    return m+' mph, '+[along?(w.y<0?'in his face':'at his back'):null,across?(w.x>0?'left to right':'right to left'):null].filter(Boolean).join(', '); }
  /* the kick's eleven: the line shoulder to shoulder with a wing each end, the holder down, the kicker set off to his left;
     their block team across from them, a man back in the middle to jump */
  function fgSpots(K){ const x0=K.x0, o=S.P.filter(p=>p.side==='o'), dd=S.P.filter(p=>p.side==='d'), L=[], put=(...a)=>L.push(a);
    o.filter(p=>p.pos==='OL').sort((a,b)=>a.x-b.x).forEach((p,i)=>put(p,x0+(i-2)*1.3,-.9,'stance3','up'));
    const sl=[[-3.9,-1],[3.9,-1],[-5.1,-1.9],[5.1,-1.9]]; o.filter(p=>p.pos!=='OL'&&p!==K.hold&&p!==K.kicker).forEach((p,i)=>{ const q=sl[i]||[(i%2?1:-1)*6,-2]; put(p,x0+q[0],q[1],'stance','up'); });
    put(K.hold,x0+.5,-7,'kneel','left'); put(K.kicker,x0-1.7,-9.7,'stance','upRight');
    dd.filter(p=>p.pos==='DL').forEach((p,i)=>put(p,x0+(i-1.5)*1.3,.95,'stance','down'));
    const ds=[[-3.25,1],[3.25,1],[-4.6,1.1],[4.6,1.1],[.2,6.4],[6,1.4]]; dd.filter(p=>p.pos!=='DL').forEach((p,i)=>{ const q=ds[i]||[(i%2?1:-1)*7,1.5]; put(p,x0+q[0],q[1],'stance','down'); }); return L; }
  function fgSet(K){ fgSpots(K).forEach(([p,x,y,st,f])=>Object.assign(p,{x,y,vx:0,vy:0,state:st,facing:f,down:false,fxd:false,lift:0,blocked:false,lockedBy:null,until:0})); K.base=S.P.map(p=>[p,p.x,p.y]); }
  function fgStart(d,pat,rep){ if(S.phase!=='pre'||S.kick) return; if(!pat&&!rep&&!FP&&typeof MATCH!=='undefined'&&MATCH.act) MATCH.act('fg',{d}); const old=document.getElementById('fgm'); if(old) old.remove();
    /* (user 12-11) a kick ends the clip still recording: the extra point is set and started in one step, so the recorder never
       saw the set-up and the touchdown's clip ran on through the kick (the other side then saw it overhead, then in the kick view) */
    if(REC) recEnd();
    const wd=(rep&&rep.wind)||windNow(), de=clamp(d-wd.y*.35,18,72), x0=FC+BF, c=clamp(-wd.x*.018,-.5,.5);
    const K=S.kick={d,st:'meter',w:fgZone(de)*fgFar(d),w0:fgZone(d)*fgFar(d),c,wind:wd,per:fgPer(de),m0:performance.now(),x0,hold:S.QB,kicker:S.RB,conf:[],pat:pat||null};
    if(rep){ if(rep.c!=null) K.c=rep.c; if(rep.w!=null) K.w=rep.w; }
    const g0=clamp(50+(K.c-K.w)*50,0,100).toFixed(2)+'%', g1=clamp(50+(K.c+K.w)*50,0,100).toFixed(2)+'%', grad=`linear-gradient(90deg,#7E1D37 0%,#D9325E ${g0},#4ade80 ${g0},#4ade80 ${g1},#D9325E ${g1},#7E1D37 100%)`;
    if(window.PARTY&&PARTY.posts) PARTY.posts(true); S.windTxt=windWords(wd); S.phase='kick'; S.ball.holder=null; S.ball.air=null; hint(''); fgSet(K); K.ahead=fgAhead(K); stadSoon(true); K.soon=()=>stadSoon(true);   /* (12-30) if its picture is still on its way (the first kick on a slow line) it stands there the next time the needle turns */
    $('#acts').innerHTML=''; $('#calls').style.visibility='hidden';
    const wm=Math.hypot(wd.x,wd.y), wa=Math.atan2(wd.x,wd.y)*180/Math.PI;
    const o=document.createElement('div'); o.id='fgm';
    o.style.cssText='position:absolute;inset:0;z-index:3;display:flex;align-items:flex-end;justify-content:center;padding:0 12px 14px;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none;';
    o.innerHTML='<div style="width:100%;max-width:420px;background:rgba(14,15,17,.9);border:1px solid var(--ln2,#2E2E2E);padding:10px 12px 10px;">'
      +'<div style="display:flex;justify-content:space-between;gap:8px;font:500 10.5px/1 var(--mono,monospace);letter-spacing:.1em;text-transform:uppercase;color:var(--text3,#9a9a9a)"><span>'+((rep?rep.pat:pat)?'Extra point':'Field goal')+' · '+d+' yards</span><span id="fgw" style="color:#FDFEFC">'+(rep?'':'Tap to kick')+'</span></div>'
      +'<div style="position:relative;height:16px;margin-top:9px;background:#26282c;">'
      +'<div id="fgz" style="position:absolute;inset:0;background:'+grad+'"></div>'
      +'<div style="position:absolute;inset:-5px -6px;overflow:hidden;pointer-events:none"><div id="fgn" style="position:absolute;top:2px;bottom:2px;left:6px;right:6px;will-change:transform"><div style="position:absolute;top:0;bottom:0;left:0;width:3px;margin-left:-1.5px;background:#FDFEFC;box-shadow:0 0 0 1px #111"></div></div></div></div>'
      +'<div id="fgwd" style="display:flex;align-items:center;gap:6px;margin-top:9px;font:700 13px/1 Inter,sans-serif;color:'+(wm>=10?'#F0CE26':'var(--text,#FDFEFC)')+'">'
      +(wm>=3?'<svg width="16" height="16" viewBox="0 0 10 10" style="flex:none;transform:rotate('+wa.toFixed(0)+'deg)"><path d="M5 0L9.2 5H6.2V10H3.8V5H.8Z" fill="currentColor"/></svg>':'')+'<span>'+(wm>=3?Math.round(wm):0)+' mph</span></div></div>';
    $('#fw').appendChild(o);
    /* (user 12-11: "you need to be able to see everything that your opponent does") a kick played back: the needle where they
       stopped it, a beat on the meter, then the kick as it went */
    if(rep){ o.style.cursor='default'; Object.assign(K,{rep:true,pos:rep.pos,good:!!rep.good,st:'run',t1:performance.now()+650}); fgPut(K,K.pos); return; }
    fgPut(K,-1); o.addEventListener('pointerdown',e=>{ e.preventDefault(); fgTap(); }); o.addEventListener('touchstart',()=>fgTap(),{passive:true}); }   /* the first word of the finger counts, whichever it is */
  /* (12-24) the pictures a kick needs: the kicker's steps and his swing, the arms of the men who go up, the two off the edges. A list of jobs, one picture each; a job says whether there was anything to paint */
  let FGX=null;
  function fgAhead(K){ const L=[], t0=S.t, cx=FGX||(FGX=document.createElement('canvas').getContext('2d')), job=(p,face,st,fr,lift)=>{ const n=SPR.size; drawPlayer(cx,kitOf(p),p.num,-9e3,-9e3,face,st,fr,1,lift,p.si); return SPR.size>n; },
      seq=(p,n,step,o)=>{ const q=Object.assign({},p,{_pv:undefined},o(0)); for(let i=0;i<n;i++) L.push(()=>{ Object.assign(q,o(i)); let st=q.state, fr=st==='run'?Math.floor(q.ph||0)%8:0, face=q.facing, lift=q.lift||0; if(window.paintedFrame){ const r=paintedFrame(q,st,fr,face,t0+i*step,lift,false,null); st=r[0]; fr=r[1]; face=r[2]; lift=r[3]; } return job(q,face,st,fr,lift); }); };
    seq(K.kicker,8,1/30,i=>({state:'run',facing:'upRight',vx:3.4,vy:6,ph:i})); seq(K.kicker,24,1/24,()=>({state:'kick',facing:'upRight',vx:0,vy:0}));
    fgSpots(K).forEach(([p,x,y])=>{ if(p.side==='o'||p===K.hold||p===K.kicker) return; const mid=Math.abs(x-K.x0)<1.2&&y<3; if(y>4||p.pos==='DL'&&mid) seq(p,8,.08,i=>({state:'reach',lift:Math.sin(Math.PI*(i+.5)/8)*16})); else if(p.pos!=='DL'&&Math.abs(x-K.x0)>3) ['jog','walk','run'].forEach(st=>{ for(let i=0;i<8;i++) L.push(()=>job(p,x<K.x0?'downRight':'downLeft',st,i,0)); }); });
    fgSpots(K).forEach(([p,,,st,f])=>{ seq(p,1,0,()=>({state:st,facing:f,vx:0,vy:0,lift:0})); L.push(()=>job(p,f,'block',0,0)); }); return L; }   /* and how they stand, and set themselves */
  const fgPaint=L=>{ for(let i=60;i--&&L.length;) if(L.shift()()) return true; return false; };   /* on to the next one there is something to paint for */
  /* (12-25) THEY ARE PAINTED BEFORE THERE IS A KICK, never while the needle runs: once one is likely (third or fourth down in range, the end of a half, a touchdown), between plays, one picture every
     at a time when the gate opens (12-27, v6-pace.js: the men set, the view at rest). Nobody moves for it. The officials' answers are put at the front of their own line at the same time */
  let FSN=null;
  function stadSoon(all){ return typeof STAD!=='undefined'&&!!S.home&&STAD.step(S.home,GRD?GRD.phase():S.home.time||'day',GRD&&!GRD.wet()?'':S.home.snow?'snow':S.home.rain?'rain':'',all,houseC()); }   /* (12-30) the stadium behind it, coloured for the light it is in: a few rows of the picture a turn */
  function fgSoon(){ if(!S.kick&&!FP&&stadSoon()) return true; if(S.kick||FP||!S.QB||!S.RB||!(S.P&&S.P.length)||!/^(pre|done)$/.test(S.phase)) return false; const M=typeof MATCH!=='undefined'&&MATCH&&MATCH.M, td=S.phase==='done'&&!!S.result&&S.result.kind==='td';
    if(!td&&!(S.goal+17<=FGMAX+12&&(S.down>=3||M&&M.clock<45&&(M.q===2||M.q>=4)))) return false;
    const sg=[KIT.o,KIT.d,S.P,S.QB,S.RB]; if(!FSN||!FSN.sg.every((v,i)=>v===sg[i])){ FSN={sg,L:fgAhead({x0:FC+BF,hold:S.QB,kicker:S.RB})}; if(window.PARTY&&PARTY.posts) PARTY.posts(true); }
    return !!FSN.L.length&&fgPaint(FSN.L); }
  /* the needle stays where it was last put, and that place is what counts */
  function fgTap(){ const K=S.kick; if(!K||K.st!=='meter') return; K.pos=K.np; K.good=Math.abs(K.pos-K.c)<=K.w; K.st='run'; K.t1=performance.now(); K.turn=false;
    const w=document.getElementById('fgw'); if(w) w.textContent=''; }
  /* one step of the needle, by the clock of the frame it is shown in (last): its speed is the clock's, however many frames a phone makes. Only when the page stood still for much longer than its frames usually take (K.av),
     or was away (another app, the phone locked), it goes on from where it stood: it never leaps to a place nobody saw it on the way to. K.turn: it has just come to an end of the bar */
  function fgStep(K){ const gap=K.nt==null?0:last-K.nt; if(K.av==null) K.av=16.7; if(gap>Math.max(60,3*K.av)) K.m0+=gap-K.av; if(gap) K.av+=(Math.min(gap,100)-K.av)*.1; K.nt=last; const v=fgNeedle(K,last), end=Math.abs(v)>.9; K.turn=end&&!K.end; K.end=end; fgPut(K,v); }
  /* after the snap: the line sets and holds, their front pushes and the two in the middle go up with their arms high, the
     men off the edges come hard for the holder */
  function fgRush(Kk,t){ const e=clamp(t/.35,0,1);
    Kk.base.forEach(([p,x,y])=>{ if(p===Kk.hold||p===Kk.kicker) return;
      if(p.side==='o'){ p.state='block'; p.y=y-.2*e; return; }
      const mid=Math.abs(x-Kk.x0)<1.2&&y<3;
      if(p.pos==='DL'){ p.y=y-.6*e; p.state=mid&&t>.18&&t<1?'reach':'block'; p.lift=mid&&t>.18&&t<.8?Math.sin(Math.PI*(t-.18)/.62)*14:0; return; }
      if(y>4){ p.state=t>.25&&t<.95?'reach':'stance'; p.lift=t>.25&&t<.85?Math.sin(Math.PI*(t-.25)/.6)*18:0; return; }
      if(Math.abs(x-Kk.x0)>3){ const g=clamp(t/.7,0,1); p.x=x+(Kk.x0-x)*.22*g; p.y=y-1.8*g; p.state=g<1?'run':'stance'; p.ph=(p.ph||0)+.3; p.facing=x<Kk.x0?'downRight':'downLeft'; } }); }
  let KLATE=0;   /* frames of a kick that came late, on this phone: from three on the stands behind it are painted less often or a few rows at a time, on a quick phone as often as ever */
  function runKick(rdt){ const Kk=S.kick; if(!Kk) return; const now=performance.now(); S.t+=rdt; stepParts(rdt); if(!Kk.did) KLATE=clamp(KLATE+(rdt>.024?1:-.01),0,8); Kk.did=false;
    /* the needle first. What is still to be painted, for the kick and for whoever stands round the field (crTick), waits for it to turn: one picture, at an end of the bar */
    if(Kk.st==='meter'){ fgStep(Kk); if(Kk.turn){ Kk.did=true; if(Kk.soon&&Kk.soon()||fgPaint(Kk.ahead)) Kk.turn=false; } return; }
    if(Kk.rep&&now<Kk.t1) for(let i=KLATE<1?2:1;i--;) fgPaint(Kk.ahead);   /* a kick played back has no needle to hold up, only the beat before it goes */
    const KK=Kk.kicker;
    if(Kk.st==='run'){ const a=clamp((now-Kk.t1)/380,0,1); KK.x=Kk.x0-1.7+1.4*a; KK.y=-9.7+2.4*a; KK.vx=a<1?3.4:0; KK.vy=a<1?6:0; KK.ph=(KK.ph||0)+rdt*14; KK.state='run'; KK.facing='upRight';
      fgRush(Kk,a*.38);
      if(a>=1){ const end=S.goal+10, land=end+9, fe=(end+7)/(land+7), rel=Kk.pos-Kk.c, fAt=(r,g)=>FC+(g?(r/Kk.w)*2.3:Math.sign(r||1)*(3.8+(Math.abs(r)-Kk.w)*5)), at=fAt(rel,Kk.good), at0=fAt(Kk.pos,Math.abs(Kk.pos)<=Kk.w);
        const zc=Kk.good?5+clamp((60-Kk.d)*.05,0,2.2):3.33+1+Math.random()*2.5, zpk=Math.min(17,zc/(4*fe*(1-fe)));
        Kk.st='fly'; Kk.t2=now; Kk.F={end,land,fe,at,zpk,drift:at-at0,dur:(.75+Kk.d*.018)*1.15,u:0}; Kk.F.hang=Kk.F.dur*fe*fgHang; if(GRD) GRD.upright(Kk);
        Object.assign(KK,{state:'kick',vx:0,vy:0,facing:'upRight'}); }
      return; }
    if(Kk.st==='fly'){ if(Kk.held) return; const F=Kk.F; F.u+=Math.min(rdt,.05)/F.dur*fgSlow(F); const u=F.u; fgRush(Kk,.38+u*F.dur);
      if(u>=F.fe&&!Kk.said){ Kk.said=now; const w=document.getElementById('fgw'); if(w){ w.textContent=Kk.good?"It's good":'No good'; w.style.color=Kk.good?'#4ade80':'#D9325E'; } }
      if(u>=1.75) fgEnd(); } }
  /* the flight's speed: off the foot at full, easing down to four tenths as it nears the posts, held there till it's
     through (or not), then back up */
  function fgSlow(F){ const u=F.u, fe=F.fe; if(u<.45*fe) return 1; if(u<.8*fe) return 1-.6*(u-.45*fe)/(.35*fe); if(u<fe+.05) return .4; if(u<fe+.15) return .4+.6*(u-fe-.05)/.1; return 1; }
  /* so from the foot to the posts it takes this many times what it would at full speed (the crowd's rise is as long: v6-sound.js) */
  const fgHang=.45+.35*Math.log(2.5)/.6+.2/.4;
  /* ── the view from behind the kicker ── */
  function fg3Cam(Kk){ let e=0; if(Kk.st==='fly'){ const u=clamp(Kk.F.u||0,0,1); e=u*u*(3-2*u); }
    const C={x:Kk.x0-.4,y:-29,z:13+e*1.2,th:(15.7-e*2.5)*Math.PI/180,f:Math.max(W*1.9,H*1.2),cx:W/2,cy:H*.4};   /* up in the stands behind him, long lens */
    C.yw=Math.atan2(FC-C.x,S.goal+10-C.y)*.85;
    /* (12-08) the kicker and the holder stay above the meter, however short the window (user: 'the bar should be under the kicker
       and holder'), and the tops of the posts stay on the screen: on a short or wide window the lens is shortened until both fit */
    const key=W+'x'+H, was=(Kk.fz=Kk.fz||{})[key]; if(Kk.fk!==key&&was){ Kk.fk=key; Kk.ff=was[0]; Kk.fcy=was[1]; }   /* (12-25) a size it has had before is framed as it was then: a film watched from the card changes the size and back, and by then the meter it was fitted over is gone */
    if(Kk.fk!==key){ Kk.fk=key; const m=document.getElementById('fgm'), pn=m&&m.firstElementChild, lim=(pn?pn.getBoundingClientRect().top-cv.getBoundingClientRect().top:H)-14;
      /* (12-30) a stadium stands behind it now (v6-stad.js) and needs room over the last row: the posts' tops a tenth of the way down (it was a twentieth), the kicker's feet right above the meter in any window */
      const C1={...C,z:13,th:15.7*Math.PI/180,f:1,cy:0}, q=P3(C1,Kk.x0-1.7,-9.9,0), p=P3(C1,FC,S.goal+10,14.4), kK=q?q[1]:0, kP=p?p[1]:0, top=H*.1,
        g=typeof STAD!=='undefined'?STAD.geo('bowl'):null, t=g?P3(C1,FC,S.goal+10+g.y(g.n-1),g.z(g.n-1)+126*36/KW()):null, kT=t?t[1]:kP;   /* and what stands on the last row is all there: from close by, and on the smallest phone, the lamps and the board went under the header. The same for all five */
      let f=C.f, cy=C.cy; if(kK>kP){ f=Math.min(f,(lim-top)/(kK-kP),(lim-2)/(kK-Math.min(kT,kP))); cy=lim-f*kK; } Kk.ff=f; Kk.fcy=cy; Kk.fz[key]=[f,cy]; }
    C.f=Kk.ff; C.cy=Kk.fcy; return C; }
  function P3(C,x,y,z){ const dx=x-C.x, dy=y-C.y, dz=z-C.z, cw=Math.cos(C.yw), sw=Math.sin(C.yw), rx=dx*cw-dy*sw, ry=dx*sw+dy*cw, s=Math.sin(C.th), c=Math.cos(C.th), yc=ry*s+dz*c, zc=ry*c-dz*s;
    return zc<.4?null:[C.cx+C.f*rx/zc,C.cy-C.f*yc/zc,C.f/zc]; }
  function fgQuad(C,pts,col,x=ctx){ const q=pts.map(p=>P3(C,p[0],p[1],p[2]||0)); if(q.some(v=>!v)) return; x.fillStyle=col; x.beginPath(); q.forEach((v,i)=>i?x.lineTo(v[0],v[1]):x.moveTo(v[0],v[1])); x.closePath(); x.fill(); }
  /* a line painted on the grass, at least a pixel thick however far off */
  function fgLine(C,x1,x2,y,w,col){ const a=P3(C,x1,y,0), b=P3(C,x2,y,0); if(!a||!b) return; const t=P3(C,(x1+x2)/2,y+w/2,0), u=P3(C,(x1+x2)/2,y-w/2,0), h=t&&u?Math.abs(u[1]-t[1]):1;
    ctx.strokeStyle=col; ctx.lineWidth=Math.max(1,h); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); }
  function fgBar(C,a,b,wd,col){ const p=P3(C,a[0],a[1],a[2]), q=P3(C,b[0],b[1],b[2]); if(!p||!q) return; ctx.strokeStyle=col; ctx.lineWidth=Math.max(1.5,wd*(p[2]+q[2])/2); ctx.beginPath(); ctx.moveTo(p[0],p[1]); ctx.lineTo(q[0],q[1]); ctx.stroke(); }
  /* an official under the posts: arms up for good, waved across for no good */
  function fgRef(sx,sy,s,mode,t){ if(window.PARTY&&PARTY.ref&&PARTY.ref(ctx,sx,sy,s*36/KW()*.62,mode,sx<W/2?0:1)) return; const L=v=>Math.max(1,v*s);
    ctx.fillStyle='#16171a'; ctx.fillRect(sx-L(.17),sy-L(.95),L(.13),L(.95)); ctx.fillRect(sx+L(.04),sy-L(.95),L(.13),L(.95));
    ctx.fillStyle='#F4F6F2'; ctx.fillRect(sx-L(.26),sy-L(1.65),L(.52),L(.72)); ctx.fillStyle='#16171a'; for(let i=-2;i<=2;i+=2) ctx.fillRect(sx+i*L(.1)-L(.035),sy-L(1.65),L(.07),L(.72));
    ctx.fillStyle='#c9a07a'; ctx.fillRect(sx-L(.11),sy-L(1.9),L(.22),L(.24)); ctx.fillStyle='#F4F6F2'; ctx.fillRect(sx-L(.13),sy-L(1.96),L(.26),L(.09));
    ctx.strokeStyle='#F4F6F2'; ctx.lineWidth=L(.1); ctx.beginPath();
    const arm=(sd,x,y)=>{ ctx.moveTo(sx+sd*L(.24),sy-L(1.58)); ctx.lineTo(sx+sd*L(x),sy-L(y)); };
    if(mode==='good'){ arm(-1,.32,2.55); arm(1,.32,2.55); }
    else if(mode==='no'){ const k=Math.sin(t*14)*.25; arm(-1,.8,1.55+k); arm(1,.8,1.55-k); }
    else { arm(-1,.32,.98); arm(1,.32,.98); }
    ctx.stroke(); }
  /* the kept picture B, taken by the camera B.C, as the camera C sees it: the grass by the line of scrimmage and the foot of the stand, the stand (and the sky over it) by its foot and its top row */
  /* (12-30) how the rows of this house's stand rise, and how wide a pixel of its people is taken: on a wide window as on the widest phone (they and the men were specks there) */
  const KG=()=>typeof STAD!=='undefined'?STAD.geo(STAD.kind(S.home)):{n:KROWS,sp:0,y:r=>8.3+r*.95,z:r=>.9+r*.42}, KW=()=>Math.min(W,430);
  function kickBack(B,C,EL){ ctx.save(); if(B.C.th===C.th&&B.C.z===C.z){ ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(B.c,0,0); ctx.restore(); return; }
    const G=KG(), at=c=>[P3(c,FC,0,0),P3(c,FC,EL+8,1),P3(c,FC,EL+G.y(G.n-1),G.z(G.n-1))], [a0,b0,c0]=at(B.C), [a1,b1,c1]=at(C), kx=b1[2]/b0[2], w=B.c.width/DPR, hh=B.c.height/DPR, x0=Math.min(0,b1[0]-b0[0]*kx), x1=Math.max(W,b1[0]+(w-b0[0])*kx),
      kg=(a1[1]-b1[1])/(a0[1]-b0[1]), ks=(b1[1]-c1[1])/(b0[1]-c0[1]), cut=clamp(b0[1],0,hh), yb=b1[1]+(cut-b0[1])*ks, y0=yb-cut*ks;
    ctx.drawImage(B.c,0,cut*DPR,B.c.width,(hh-cut)*DPR,x0,yb,x1-x0,Math.max(H-yb,(hh-cut)*kg)); if(cut>0){ if(y0>0) ctx.drawImage(B.c,0,0,B.c.width,1,x0,0,x1-x0,y0+1);   /* the picture's own top row, the glow of the lights in it */ ctx.drawImage(B.c,0,0,B.c.width,cut*DPR,x0,y0,x1-x0,yb-y0+.6); } ctx.restore(); }
  /* (12-25) WHILE THE NEEDLE RUNS the stands go on moving, but never a whole stand in one frame: a new picture of them grows on a canvas of its own, from the top row down, and takes the kept one's place when it is
     whole. Half the rows a frame, so a new picture every second one; on a phone that falls behind (KLATE) five rows. Counted in frames, because a phone's own clock (Safari's has whole milliseconds) can't say what a
     picture cost it. The camera stands still, so what lies in front of the stand (the wall, the grass, the lights) is painted once and laid over it. Three canvases, the same three for every kick */
  const KCV=[], kickCv=i=>{ const c=KCV[i]||(KCV[i]=document.createElement('canvas')); if(c.width!==cv.width||c.height!==cv.height){ c.width=cv.width; c.height=cv.height; } return c; }, KROWS=22;
  function kickStand(Kk,KEY,C,now,back,people){ const t0=performance.now(); let N=Kk.next; if(!N||N.key!==KEY) N=Kk.next={c:kickCv(Kk.back.c===KCV[1]?0:1),key:KEY,r:0}; const x=N.c.getContext('2d'); x.setTransform(DPR,0,0,DPR,0,0);
    if(!N.r){ N.r=KROWS; N.C=C; N.t=now/1000; N.ms=0; back(x); } const n=KLATE>=3?5:11; people(x,N.r-n,N.r,N.t); N.r=Math.max(0,N.r-n);
    if(!N.r){ x.setTransform(1,0,0,1,0,0); x.drawImage(Kk.fore,0,0); Kk.next=Kk.back; Kk.next.r=0; Kk.back=N; N.at=now; } N.ms+=performance.now()-t0; }
  function drawFG3(){ const Kk=S.kick, C=fg3Cam(Kk), h=S.home||{}, tm=h.time||'day', PAL=fieldPal(), EL1=S.goal+10, now=performance.now(), nowS=now/1000;
    const hc=houseC(), night=tm==='night', G=KG(), Sd=typeof STAD!=='undefined'?STAD:null, lt=GRD?GRD.phase():tm, wx=GRD&&!GRD.wet()?'':h.snow?'snow':h.rain?'rain':'', ART=36/KW();
    const hy=C.cy-C.f*Math.tan(C.th), nearY=C.y+3, X0=C.x-110, X1=C.x+110, WL='rgba(240,243,238,.9)';
    /* (12-24) until the ball is in the air the camera stands still, and most of the work is the stands and the grass: they are kept as they were last painted, and painted again only
       after six times as long as that took. On a quick phone that is nearly every frame, as ever; on one that falls behind (KLATE), nine times a second. (12-25) Behind the meter: a few rows a frame (kickStand) */
    /* (12-24, Bryan: "still seeing a lag on the field goals") in the air too: the camera only tips up a little as it goes, so the picture is laid where the camera has them now (kickBack) */
    const KB=Kk.back, KEY=cv.width+'x'+cv.height+'x'+C.cy, meter=Kk.st==='meter', sees=KB&&KB.key===KEY;
    /* the sky */
    const back=x=>{ const sk=GRD?GRD.sky():night?['#04060c','#0b1120','#18213a']:tm==='dusk'?['#2a1d44','#93506c','#ef9f68']:h.rain||h.snow?['#58636f','#848f9b','#a9b2bb']:['#3a7cc2','#75abe0','#cfe5f5'];
      const g=x.createLinearGradient(0,0,0,hy); g.addColorStop(0,sk[0]); g.addColorStop(.62,sk[1]); g.addColorStop(1,sk[2]); x.fillStyle=g; x.fillRect(0,0,W,H);
    /* (12-30) what stands on the last row, before anybody in it */
      if(Sd) topOf(x);
    /* the ground inside the stands (above them is sky). (12-30) From the wall down to the lower edge of the screen: measured on the grass it fell away as soon as the ball lay on a hash, and the sky showed between the end zone and the wall */
      { const a=P3(C,X0,EL1+8.2,0), b=P3(C,X1,EL1+8.2,0); if(a&&b){ x.fillStyle=PAL.s1; x.beginPath(); x.moveTo(a[0],a[1]); x.lineTo(b[0],b[1]); x.lineTo(b[0],H+9); x.lineTo(a[0],H+9); x.closePath(); x.fill(); } }
    /* (12-23) the stand behind the end zone, the same people as on the field above */
      const n=G.n-1; fgQuad(C,[[X0,EL1+8,.9],[X1,EL1+8,.9],[X1,EL1+G.y(n)+.3,G.z(n)+.1],[X0,EL1+G.y(n)+.3,G.z(n)+.1]],night?'#16181d':'#24272c',x); };
    /* (12-30) THE STADIUM ITSELF (v6-stad.js): pictures laid along a line across the end of the field, in the pixel of the people in front of them. flat puts the pen on such a line: its zero behind the posts, one to a pixel */
    const flat=(x,y,z,draw)=>{ const p=P3(C,FC-11,y,z), q=P3(C,FC+11,y,z), m=P3(C,FC,y,z); if(!p||!q||!m) return; const a=(q[0]-p[0])/22*ART, d=m[2]*ART; if(!(a>0)) return; x.save(); x.imageSmoothingEnabled=a*DPR<.9; x.transform(a,(q[1]-p[1])/22*ART,0,d,m[0],m[1]); draw(Math.floor((-4-m[0])/a),Math.ceil((W+4-m[0])/a)); x.restore(); };
    const along=(x,c,w,y,h)=>(u0,u1)=>{ for(let u=Math.floor(u0/w)*w;u<u1;u+=w) x.drawImage(c,u,y,w+.4,h); };
    const topOf=x=>{ const n=G.n-1, y=EL1+G.y(n)+.6, z=G.z(n), T=Sd.top(h); if(!T) return flat(x,y,z,(u0,u1)=>{ x.fillStyle=night?'#3a3f4a':'#8b8f92'; x.fillRect(u0,-26,u1-u0,30); x.fillStyle=night?'#5a606d':'#b4b7b6'; x.fillRect(u0,-26,u1-u0,3); });
      const {w,h:th,cx,up,boards}=T.T, M=typeof MATCH!=='undefined'&&MATCH&&MATCH.M&&MATCH.M.score||[0,0], own=(h.k||'o')==='o', kit=k=>Sd.lit(k==='h'?crSides().h[0]:crSides().a[0]), bd=Sd.board(T.k,M[0],M[1],kit(own?'h':'a'),kit(own?'a':'h')), y0=-(Sd.UP+th+up);
      /* beside it, as far as the window goes, pieces of the same without a board (by in v6-stad.js), each half a pixel under the one before so that no seam shows */
      flat(x,y,z,(u0,u1)=>{ for(const d of [-1,1]){ const c=T.by.f||T.by[d<0?'l':'r'], n=c.width; for(let i=1,l=d<0?.5-cx-n:w-cx-.5;d<0?l+n>u0:l<u1;i++,l+=d*(n-.5)){ if(T.by.f&&i&1){ x.save(); x.translate(l+n,0); x.scale(-1,1); x.drawImage(c,0,y0); x.restore(); } else x.drawImage(c,l,y0); } }
        x.drawImage(T.c,-cx,y0); for(const [bx,by] of boards) x.drawImage(bd,bx-cx,y0+Sd.UP+by); }); };
    /* the people from row a up to row b, on the canvas x */
    const people=(x,a,b,t)=>{ if(typeof CROWD==='undefined') return; const c=crSides(); CROWD.ask(0,c.h[0],c.h[1],c.day); CROWD.ask(1,c.a[0],c.a[1],c.day); const rows=(a,b)=>CROWD.kick({ctx:x,W,H,KW:KW(),FC,hc,kind:Sd&&Sd.kind(h),night,now:t,rows:b,at:(u,r)=>r<a?null:P3(C,u,EL1+G.y(r),G.z(r))});
      /* (12-30) two decks: the upper one's people, then the face between the two, then the lower one's in front of it */
      const sp=G.sp; if(!sp||a>sp||b<=sp) return rows(a,b); rows(sp,b); const F=Sd.front(h,hc,lt,wx); flat(x,EL1+G.y(sp)-.25,G.z(sp),along(x,F,Sd.BW,-4,Sd.FH)); if(a<sp) rows(a,sp); };
    const fore=()=>{
    /* the wall, padded in the home colour. (12-30) Its own in every kind of stadium */
    fgQuad(C,[[X0,EL1+7.6,0],[X1,EL1+7.6,0],[X1,EL1+7.6,1.1],[X0,EL1+7.6,1.1]],mixC(hc,'#000000',.25)); if(Sd){ const w=Sd.wall(h,hc,lt,wx); flat(ctx,EL1+7.6,0,along(ctx,w,Sd.BW,-1.1/ART,1.1/ART)); }
    /* the field: the grass in its mowed bands, the end zone, the white lines */
    fgQuad(C,[[FC-SIDE,nearY],[FC+SIDE,nearY],[FC+SIDE,EL1],[FC-SIDE,EL1]],PAL.f1);
    for(let a=Math.floor((S.yd+nearY)/5)*5;a<S.yd+S.goal;a+=5){ if(((a/5)%2+2)%2) continue; const y0=Math.max(nearY,a-S.yd), y1=Math.min(S.goal,a+5-S.yd); if(y1>y0) fgQuad(C,[[FC-SIDE,y0],[FC+SIDE,y0],[FC+SIDE,y1],[FC-SIDE,y1]],PAL.f2); }
    fgQuad(C,[[FC-SIDE,S.goal],[FC+SIDE,S.goal],[FC+SIDE,EL1],[FC-SIDE,EL1]],mixC(hc,'#000000',.3));
    for(let k=0;k<10;k+=2) fgQuad(C,[[FC-SIDE,S.goal+k],[FC+SIDE,S.goal+k],[FC+SIDE,S.goal+k+1],[FC-SIDE,S.goal+k+1]],'rgba(255,255,255,.06)');
    if(GRD&&!Kk.rep) GRD.persp(P3,C,nearY,EL1+4);
    if(PAL.w==='snow') for(let i=0;i<60;i++){ const q=P3(C,FC+(hashU(i,3)-.5)*2*SIDE,nearY+hashU(i,7)*(EL1-nearY),0); if(!q) continue; ctx.fillStyle='rgba(240,244,246,.45)'; ctx.beginPath(); ctx.ellipse(q[0],q[1],q[2]*1.4,q[2]*.3,0,0,P2); ctx.fill(); }
    /* the home side's name across the end zone, painted on the grass */
    { const q=P3(C,FC,S.goal+5,0), a=P3(C,FC,S.goal+3.2,0), b=P3(C,FC,S.goal+6.8,0); if(q&&a&&b){ const name=String((h.event&&h.event.label)||h.name||'GFL').toUpperCase(); let fs=q[2]*3.6;
      ctx.save(); ctx.font='800 '+fs+'px Inter, sans-serif'; const tw=ctx.measureText(name).width, room=Math.min(q[2]*34,W*.92); if(tw>room){ fs*=room/tw; ctx.font='800 '+fs+'px Inter, sans-serif'; }
      ctx.translate(q[0],q[1]); ctx.scale(1,Math.max(.08,(a[1]-b[1])/(q[2]*3.6))); ctx.globalAlpha=.75; ctx.fillStyle='#F4F6F2'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(name,0,0); ctx.restore(); } }
    for(let a=Math.ceil((S.yd+nearY)/5)*5;a<=S.yd+S.goal;a+=5) fgLine(C,FC-SIDE,FC+SIDE,a-S.yd,a-S.yd===S.goal?.3:.14,WL);
    for(let y=Math.ceil(nearY);y<S.goal;y++) [-1,1].forEach(sd=>fgLine(C,FC+sd*HASH-.35,FC+sd*HASH+.35,y,.1,'rgba(240,243,238,.7)'));
    fgLine(C,FC-SIDE-.6,FC+SIDE+.6,EL1+.3,.6,WL); [-1,1].forEach(sd=>{ const a=P3(C,FC+sd*(SIDE+.3),nearY,0), b=P3(C,FC+sd*(SIDE+.3),EL1,0); if(a&&b){ ctx.strokeStyle=WL; ctx.lineWidth=Math.max(1,b[2]*.6); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); } });
    fgLine(C,FC-SIDE,FC+SIDE,0,.18,'rgba(76,158,255,.75)');   /* the line of scrimmage */
    };
    if(sees&&meter&&Kk.fore){ if(!(now-Kk.sAt<12)){ Kk.sAt=now; kickStand(Kk,KEY,C,now,back,people); } kickBack(Kk.back,C,EL1); }   /* (12-27) every sixtieth of a second: a screen of 120 paints no more of them than one of 60 */
    else if(sees&&!meter&&now-KB.at<Math.max(KB.ms*6,KLATE>=3?110:0)) kickBack(KB,C,EL1);
    else { const cl=i=>{ const c=kickCv(i), x=c.getContext('2d'); x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,c.width,c.height); x.drawImage(cv,0,0); return c; };
      if(meter){ ctx.save(); ctx.setTransform(DPR,0,0,DPR,0,0); ctx.clearRect(0,0,W,H); fore(); Kk.fore=cl(2); ctx.restore(); } back(ctx); people(ctx,0,KROWS,nowS); if(meter){ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(Kk.fore,0,0); ctx.restore(); } else fore();
      const ms=performance.now()-now, B=Kk.back; Kk.back={c:cl(B&&B.c===KCV[1]?1:0),key:KEY,C,at:now,ms:!B||meter?ms:B.ms+(ms-B.ms)*.4}; Kk.next=null; }
    /* the ball: on the hold, then on its way, the wind bending it back */
    const F=Kk.F, bAt=v=>{ if(F.hit&&v>F.fe) return GRD.clank(F,v,EL1); const r=v/F.fe; return [Kk.x0+(F.at-F.drift-Kk.x0)*r+F.drift*r*r,-7+(F.land+7)*v,Math.max(.16,4*F.zpk*v*(1-v))]; };
    let B, u=0; if(Kk.st!=='fly') B=[Kk.x0,-7,.2]; else { u=Math.min(1,F.u||0); B=bAt(u); }
    const ball=()=>{ const q=P3(C,B[0],B[1],B[2]), sh=P3(C,B[0],B[1],0); if(!q) return;
      /* a tracer behind it, as on the broadcast, so it can be followed against the crowd */
      if(Kk.st==='fly'&&u>.02){ ctx.save(); ctx.lineCap='round'; ctx.lineJoin='round'; for(let pass=0;pass<2;pass++){ ctx.strokeStyle=pass?'rgba(255,246,200,.9)':'rgba(0,0,0,.25)'; ctx.lineWidth=pass?2:4; ctx.beginPath(); let st=0;
        for(let i=0;i<=28;i++){ const v=u*i/28, p=P3(C,...bAt(v)); if(!p) continue; if(st++) ctx.lineTo(p[0],p[1]); else ctx.moveTo(p[0],p[1]); } ctx.stroke(); } ctx.restore(); } if(sh&&B[2]>.3){ ctx.fillStyle='rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(sh[0],sh[1],Math.max(1,sh[2]*.22),Math.max(.6,sh[2]*.07),0,0,P2); ctx.fill(); }
      drawBall(ctx,q[0],q[1],0,Math.max(.5,q[2]*.5/12),u*30,true); };
    /* the posts on the end line, the flags on top showing the wind */
    const posts=()=>{ const Y='#F0CE26', cb=3.33, tp=cb+10.5, hw=3.08, wd=Kk.wind, wm=Math.hypot(wd.x,wd.y), wb=GRD?GRD.wob(Kk):0;
      fgBar(C,[FC,EL1+2,0],[FC+wb*.5,EL1+2,2.1],.55,mixC(hc,'#000000',.15)); fgBar(C,[FC,EL1+2,0],[FC,EL1+2,3.05],.24,Y);
      fgBar(C,[FC,EL1+2,3.05],[FC,EL1+1.1,3.4],.22,Y); fgBar(C,[FC,EL1+1.1,3.4],[FC,EL1,cb],.22,Y);
      fgBar(C,[FC-hw,EL1,cb],[FC+hw,EL1,cb],.22,Y); [-1,1].forEach(sd=>{ const lean=wb*(F&&F.hit===sd?1:.35); fgBar(C,[FC+sd*hw,EL1,cb],[FC+sd*hw+lean,EL1,tp],.17,Y);
        const top=P3(C,FC+sd*hw+lean,EL1,tp); if(!top) return; const fl=Math.sin(nowS*(6+wm*.4)+sd)*.18, k=wm<3?0:Math.min(1,wm/12), ex=wm<3?.05:wd.x/wm*.95*k, ey=wm<3?0:wd.y/wm*.95*k;
        const e1=P3(C,FC+sd*hw+ex+fl*.3,EL1+ey,tp-.25-(1-k)*.7+fl), e2=P3(C,FC+sd*hw,EL1,tp-.45); if(!e1||!e2) return;
        ctx.fillStyle='#E8483A'; ctx.beginPath(); ctx.moveTo(top[0],top[1]); ctx.lineTo(e1[0],e1[1]); ctx.lineTo(e2[0],e2[1]); ctx.closePath(); ctx.fill(); }); };
    const said=Kk.said&&now>=Kk.said, mode=said?(Kk.good?'good':'no'):'';
    [-1,1].forEach(sd=>{ const q=P3(C,FC+sd*3.9,EL1+.9,0); if(q) fgRef(q[0],q[1],q[2],mode,nowS); });
    if(B[1]>EL1) ball();
    posts(); if(typeof RITES!=='undefined'){ const q=P3(C,FC+4.7,EL1+.5,0), q1=P3(C,FC+4.7,EL1+.5,4.2); if(q&&q1) RITES.pole(ctx,q[0],q[1],q[1]-q1[1],q[2]*ART*.8); }
    /* the men, the farthest first */
    if(window.paintEasy) paintEasy(true); S.P.map(p=>({p,q:P3(C,p.x,p.y,0)})).filter(m=>m.q).sort((a,b)=>b.p.y-a.p.y).forEach(({p,q})=>{ let st=p.state, fr=st==='run'?Math.floor(p.ph||0)%8:0, face=p.facing, lift=p.lift||0; const s=q[2]*ART*.62;   /* nearer life size here than on the field above, so the field shows between them and the posts */
      if(window.paintedFrame){ const r=paintedFrame(p,st,fr,face,S.t,lift,false,null); st=r[0]; fr=r[1]; face=r[2]; lift=r[3]; }
      drawPlayer(ctx,kitOf(p),p.num,q[0],q[1],face,st,fr,s,lift*s/1.2,p.si); }); if(window.paintEasy) paintEasy(false);
    if(B[1]<=EL1) ball();
    /* good: the crowd's confetti */
    if(said&&Kk.good&&!Kk.cf){ Kk.cf=1; const own=homeK()==='o', cs=crSides()[own?'h':'a'], cc=[cs[0],'#FDFEFC',mixC(cs[0],'#ffffff',.35)], x0=own?0:W*.62;   /* (12-23) in the colours of the side that likes it: all over at home, on the side where most of them sit on the road */
      for(let i=0;i<(own?70:34);i++) Kk.conf.push({x:x0+Math.random()*(W-x0),y:-10-Math.random()*H*.3,vx:(Math.random()-.5)*40,vy:60+Math.random()*90,c:cc[i%3],s:2+Math.random()*2.5,ph:Math.random()*6}); }
    if(Kk.conf.length){ const dt=Math.min(.05,(now-(Kk.lastF||now))/1000); Kk.conf.forEach(c=>{ c.x+=c.vx*dt+(Kk.wind.x*.8)*dt; c.y+=c.vy*dt; c.ph+=dt*9; ctx.fillStyle=c.c; ctx.fillRect(c.x,c.y,c.s,Math.max(1,c.s*Math.abs(Math.sin(c.ph)))); }); }
    Kk.lastF=now;
    /* the weather and the light */
    if(h.rain||h.snow){ const n0=h.rain?140:90, n=GRD?GRD.fall(n0):n0, wx=Kk.wind.x*(h.rain?6:9);
      for(let i=0;i<n;i++){ const a=hashU(i,13), b=hashU(i,29), sp=h.rain?(700+a*300):(40+a*50), x=((a*W*1.3+nowS*wx)%(W*1.3)+W*1.3)%(W*1.3)-W*.15, y=((b*H+nowS*sp)%H);
        if(h.rain){ ctx.strokeStyle='rgba(205,218,235,.32)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+wx*.014,y+12); ctx.stroke(); }
        else { const r=1+b*1.8, sx=x+Math.sin(nowS*1.3+i)*6; ctx.fillStyle='rgba(248,250,252,.85)'; ctx.fillRect(sx,y,r,r); } }
      if(h.rain){ ctx.fillStyle='rgba(28,42,62,.18)'; ctx.fillRect(0,0,W,H); } }
    if(night){ const q=P3(C,FC,EL1+G.y(G.n-1),G.z(G.n-1)), y=q?q[1]:hy; ctx.fillStyle='rgba(12,14,34,.16)'; ctx.fillRect(0,y,W,H-y); }   /* (12-30) from the last row down: the horizon runs across what stands on it */
    if(GRD) GRD.kickLight(); else if(tm==='dusk'){ const dg=ctx.createLinearGradient(0,0,W,H); dg.addColorStop(0,'rgba(255,140,50,.16)'); dg.addColorStop(1,'rgba(70,30,110,.14)'); ctx.fillStyle=dg; ctx.fillRect(0,0,W,H); }
    /* the cut in from the field above */
    const ci=1-(now-Kk.m0)/260; if(ci>0){ ctx.fillStyle='rgba(8,9,11,'+ci.toFixed(2)+')'; ctx.fillRect(0,0,W,H); } }
  let PREST=null;   /* a replayed punt's kits go back when its view does (puntAbort) */
  let KREST=null;   /* a replayed kick's kits and five go back only when its view does (kickAbort), not when the ball lands */
  function fgEnd(){ const Kk=S.kick; if(!Kk) return; if(Kk.rep){ if(Kk.held) return; Kk.held=true; if(Kk.pat) Kk.pat(Kk.good,Kk); return; }   /* a replayed kick holds where it landed until kickAbort (12-11) */ if(Kk.held) return; const o=document.getElementById('fgm'); if(o) o.remove(); Kk.held=true;
    /* (12-23) the posts and the ball stay in view behind the card that says how it went; kickOff puts the field back when it is answered (at once if no card came up) */
    if(Kk.pat) Kk.pat(Kk.good,Kk); else if(MATCH&&MATCH.kick) MATCH.kick(Kk.d,Kk.good,Kk); const b=document.getElementById('ban'); if(!(b&&b.classList.contains('show'))) kickOff(); }
  function kickOff(){ const Kk=S.kick; if(!Kk||Kk.rep||!Kk.held) return; S.kick=null; S.phase='pre'; $('#calls').style.visibility=''; }
  /* where on the screen the man worth watching is, for the card between plays to keep him in view */
  function focusY(){ if(!S.P||!S.P.length||!H||(typeof STAGE!=='undefined'&&STAGE.on)) return null; if(S.phase==='kick') return H*.42; if(S.ret&&S.phase==='ret'&&S.ret.kind==='mypunt') return toS(S.ret.ex,Math.min(S.ret.ey,S.goal+4))[1]; if(S.ret&&S.phase==='ret') return toS(S.ret.kind==='onside'?S.ret.W.x:S.ret.R.x,S.ret.kind==='onside'?S.ret.W.y:S.ret.R.y)[1];
    const p=S.P.find(q=>CELS.has(q.state)||q.celeAt!=null)||S.carrier||S.catcher||S.picker||S.QB; return p?toS(p.x,p.y)[1]:null; }
  /* ═══ RETURNS AND THE ONSIDE KICK (12-08) ═══ They kick off or punt to you and you run it back with the taps of a run:
     either side of him to cut, ahead of him to truck. Your other men block for him, each taking the man in his lane and
     holding him for as long as he wins the block; the coverage runs at him and tackles the way a defense does on a play.
     After you score you can kick it onside instead: a short hopping kick both sides chase, which you get back now and
     then. Each is its own short phase on the same field; the scrimmage play is untouched. */
  const sAr=p=>p&&p.a&&SPI[p.pos]!=null&&p.a[SPI[p.pos]]!=null?spdPosO(p.pos,p.a[SPI[p.pos]]):A(p,SPI[p&&p.pos]??0);
  const retSpd=p=>p.pos==='RB'?SPD_BASE.RB[0]+sAr(p)*SPD_BASE.RB[1]:p.pos==='WR'?5.3+sAr(p)*2.2:p.pos==='TE'?5.0+sAr(p)*1.8:4.7;
  /* (12-10) ONE SPECIAL-TEAMS UNIT FOR EVERYONE (user: "your returner should be the only player from the actual game that is
     brought over, the other players should be their own players", "the ratings always be the same for everyone else").
     Your returner is the fastest of your back and your two receivers, on his own card. Every other man on a return, a
     punt or an onside kick, yours and theirs, is a generic special-teamer, the same in every game: 80 overall, 80
     tackling. SPEEDS (user 12-10: they "might be too slow to catch up to some of the really faster guys (or even the
     marginally faster guys)"). On the card scale returners run 5.92 to 7.50 yards a second (the fastest of a random back and
     two receivers: middle 5.92, top tenth 6.79, Xavier Worthy 7.50), 27% apart where NFL returners are about 7% apart, and
     the bot found no coverage speed that worked with that: cover men at 6.79 and a returner over 6.5 scored on 15-30% of
     kickoffs while one under 6.0 never did; at 7.5 and 7.8 the fastest few still scored on ~15%. So on a return your
     returner runs his card's speed squeezed into 6.5-7.3 (5.92 or slower 6.5, Xavier Worthy's 7.50 7.3, in the same order;
     user 12-10: "id like the fastest returners to be as fast as the fastest people on the kicking team"), and every cover
     man runs 7.3 (with the LBs at 6.9 and the DL at 6.5 a returner that fast broke clean and scored on 10-16% of kickoffs),
     the kicker and punter 5.32. Your blockers: RB and WR slots 7.3, TE and up-back 6.9, linemen 6.5. TDs by card speed for
     a back with middling elusiveness, 1,500 each, with the lunge (12-10): kickoffs 5.92 0%, 6.21 0%, 6.44 0.2%, 6.79 1.6%,
     7.03 2.9%, 7.26 5.8%, 7.50 10.6%; punts 0.7, 1.1, 1.2, 2.2, 3.6, 4.7, 7.3% (without it 0, 0, 0.3, 2.0, 4.9, 7.9, 13.3%
     and 0.7, 1.3, 1.9, 2.9, 3.9, 5.4, 8.9%). Your QB, TE and the other two stay on the sideline,
     and the defense card you're playing doesn't come into it. */
  const ST_R=80, ST_TKL=80, ST_SPD={RB:7.3,WR:7.3,DB:7.3,TE:6.9,QB:6.9,LB:7.3,OL:6.5,DL:7.3,K:5.32}, RET_BAND=[6.5,ST_SPD.DB], stMid=pos=>ST_SPD[pos]||6.32;
  function retPick(){ const c=[['RB',who(1)],['WR',who(2)],['WR',who(3)]].map(([pos,w])=>({pos,w,v:retSpd({pos,a:w&&w.a,r:(w&&w.r)||ST_R})}));
    return c.sort((a,b)=>b.v-a.v)[0]; }
  function retYou(qb,noRet){ const out=[], add=(pos,num,w)=>{ const p=mk('o',pos,num,w?w.r:ST_R,0,0,4.6,9);
      if(w){ p.name=w.n; p.a=w.a; const sk=w.sk!=null?w.sk:((typeof POOL!=='undefined'&&POOL.find(x=>x.id===w.id))||{}).sk; if(sk!=null) p.si=sk; if(typeof isPurp==='function'&&isPurp(w)) p.purp=true; p.tag=tagOf(w); }   /* his kind of player under his ring too (12-10) */
      p.vmax=w?RET_BAND[0]+clamp((retSpd(p)-5.92)/1.58,0,1)*(RET_BAND[1]-RET_BAND[0]):stMid(pos); p.acc=pos==='OL'?10:15; out.push(p); return p; };
    const rp=noRet?null:retPick(), slots=[['RB',28],['WR',13],['WR',16]]; let R=null;
    if(rp){ const i=rp.pos==='RB'?0:1; R=add(rp.pos,slots[i][1],rp.w); slots.splice(i,1); }
    slots.forEach(([pos,n])=>add(pos,n,null)); add('TE',81,null); [72,66,63,77].forEach(n=>add('OL',n,null)); if(qb) add('QB',15,null);
    out.R=R; return out; }
  function retThem(){ const out=[], add=(pos,num)=>{ const d=mk('d',pos,num,ST_R,0,0,0,0), B=pos==='DL'?'DL':pos==='LB'?'LB':'DB';
      d.vmax=stMid(B); d.s={tkl:ST_TKL,spd:toU(d.vmax)}; d.acc=pos==='DL'?14+.5*4:20+.5*5; out.push(d); return d; };
    add('CB',24); add('S',31); add('LB',54); add('DL',97); add('DL',94); add('LB',52); add('S',42); add('CB',21); return out; }
  /* the field for a kick: no line of scrimmage, the ball in no one's hands, nothing left over from the last play */
  function retBase(yd,goal){ if(REC) recEnd(); BF=0; FC=0; S.nextBF=null; S.yd=yd; S.goal=goal; S.togo=999; S.down=1; S.fourth=false;
    Object.assign(S,{read:null,rpoPull:false,rpoAt:null,t:0,ball:{holder:null,air:null},carrier:null,QB:null,RB:null,rec:[],eng:[],runCall:true,hold:null,qThrow:null,selR:null,drawR:null,slow:0,parts:[],fx:null,stretch:null,bigHit:null,seq:null,pops:[],loose:null,bobble:null,catcher:null,secure:0,ps:null,
      plastered:true,jamDone:true,injury:null,picker:null,dove:0,flashT:null,pitchV:null,slipEnd:null,tgt:null,cut:null,press:null,gaps:null,lastAct:-9,aw:null,over:false,result:null,landed:null,mot:null,jet:null,rev:null,scr:null,bite:null,caught:false,knee:false,kline:0});   /* (12-29) a knee that ended the drive is over: with it still set no tap on the return was heard */
    const o=document.getElementById('fgm'); if(o) o.remove(); S.kick=null;
    S.phase='ret'; hint(''); $('#acts').innerHTML=''; $('#calls').style.visibility='hidden'; $('#res').className='result'; }
  function retStart(o,cb){ if(FP) return;
    if(!o.wait&&S.phase==='ret'&&S.ret&&S.ret.ready&&S.ret.kind===(o.kind!=='punt'?'ko':'punt')){ const T=S.ret; T.ready=false; T.cb=cb; S.t=0; if(LAB_CTL()) hint('Hold to pick a lane'); filmRet(); return; }   /* (12-23) it was already set up behind the kickoff card */
    const ko=o.kind!=='punt', at=ko?-4+Math.random()*8:clamp(o.at,3,97); retBase(0,100);
    const you=retYou(ko), them=retThem(), R=you.R, bl=you.filter(p=>p!==R);   /* the fastest of the back and the two receivers, at his own speed (12-10: no returner boost) */
    const x0=(Math.random()-.5)*12, sk=bl.filter(p=>p.pos==='RB'||p.pos==='WR'), ol=bl.filter(p=>p.pos==='OL'), te=bl.find(p=>p.pos==='TE');
    const T=S.ret={kind:ko?'ko':'punt',ko,cb,R,bl,cov:them,eng:[],st:'air',at0:at,dur:ko?1.55:1.25};
    T.bx1=x0+(Math.random()-.5)*2.4; T.by1=at; T.bx0=x0*.4+(Math.random()-.5)*6; T.by0=at+(ko?26:20);
    Object.assign(R,{x:x0,y:at,facing:'up',state:'stance'});
    const put=(p,x,y,vy)=>{ p.x=x; p.y=y; p.lane=x; p.vy=vy||0; p.facing=p.side==='o'?'up':'down'; };
    if(ko){ const qb=bl.find(p=>p.pos==='QB'); [sk[0],ol[0],ol[1],qb,ol[2],ol[3],te,sk[1]].forEach((p,i)=>put(p,[-18,-11,-6,-1.5,3,7.5,12,18][i]+x0*.25,at+15+Math.random()*4));
      const mid=them.slice(1,6).sort(()=>Math.random()-.5), ord=[them[0],...mid,them[7]]; ord.forEach((d,i)=>put(d,[-21,-14,-7,0,7,14,21][i]+x0*.15+(Math.random()-.5)*2,at+40+Math.random()*7,-d.vmax*(.7+Math.random()*.2)));
      /* two men stay back, a safety and the kicker: each keeps his cushion in front of the returner until he's near */
      const sf=them[6]; put(sf,x0*.3+(Math.random()-.5)*6,at+47,-sf.vmax*.4); sf.safe=8;
      const kk=mk('d','K',3,70,0,0,5.8,12); kk.s={tkl:70,spd:66}; kk.vmax=ST_SPD.K; kk.safe=13; them.push(kk); put(kk,x0*.3,at+53,-1); }
    else { /* a punt: two gunners split wide and a man on each, the rest behind them */
      put(sk[0],-19.5,at+13.5); put(sk[1],19.5,at+13.5); [ol[0],ol[1],te,ol[2],ol[3]].forEach((p,i)=>put(p,[-8,-4,0,4,8][i]+x0*.3,at+8+Math.random()*2));
      const g=[them[0],them[7]], rest=them.filter(d=>!g.includes(d)); put(g[0],-20,at+15,-g[0].vmax*.6); put(g[1],20,at+15,-g[1].vmax*.6);
      rest.forEach((d,i)=>put(d,[-13,-7,-2,3,8,13][i],at+23+Math.random()*3,-d.vmax*.3));
      const pk=mk('d','K',4,68,0,0,5.7,12); pk.s={tkl:66,spd:64}; pk.vmax=ST_SPD.K; pk.safe=10; them.push(pk); put(pk,x0*.2,at+36,-1); }
    /* each blocker starts on the man in his lane, nearest first; one of theirs is left over */
    { const free=them.slice(), bs=bl.slice().sort((a,b)=>Math.min(...free.map(d=>Math.abs(d.x-a.x)))-Math.min(...free.map(d=>Math.abs(d.x-b.x))));
      bs.forEach(b=>{ const d=free.sort((p,q)=>Math.abs(p.x-b.x)-Math.abs(q.x-b.x))[0]; if(d){ b.tgt=d; free.splice(free.indexOf(d),1); } }); }
    S.P=[...you,...them]; S.P.forEach(p=>{ p.awm=false; p.mud=mudLvl(DIRT.get(dKey(p))||0); p.x0=p.x; p.y0=p.y; p.home=p.state; });
    S.cam.x=clamp(x0,FC-SIDE+VIEW/2-2,FC+SIDE-VIEW/2+2); S.cam.y=at+8-(ko&&typeof RITES!=='undefined'?RITES.low(0,at,H/K):0);   /* (12-24) a kickoff starts with the stand behind him in the picture (v6-rites.js) */ if(o.wait){ S.ret.ready=true; buttons(); return; } if(LAB_CTL()) hint('Hold to pick a lane'); buttons(); filmRet(); }
  /* five lanes across what you can see, up at his wall (halfway to their first free man), so each is on the screen to pick */
  function retLanes(R){ const T=S.ret, fr=T.cov.filter(d=>!d.down&&!(d.blocked&&!d.shed)&&d.y>R.y+2).reduce((m,d)=>Math.min(m,d.y),R.y+30), y=Math.min(S.goal-1,clamp((R.y+fr)/2+2,R.y+6,R.y+16)), hw=VIEW/2-2.6;
    return [-1,-.5,0,.5,1].map(k=>({x:clamp(S.cam.x+k*hw,FC-SIDE+2,FC+SIDE-2),y})); }
  function retLane(R,gx){ const a=R.y+Math.max(3,Math.abs(gx-R.x)*.7); R.path=[[gx,a],[gx,a+8]]; R.chose=gx; }
  function retCommit(g){ const T=S.ret; S.press=null; S.gaps=null; if(!T||!g) return; if(T.st==='air'){ T.lane=g.x; return; } if(!T.R.down) retLane(T.R,g.x); }
  /* (12-08) A BLOCKER GETS THREE BLOCKS ON A KICKOFF RETURN (punts: no limit). With no limit, a returner run as well as can be
     (best lane, jukes at the last moment) danced behind his wall while his blockers picked up man after man, and scored on
     1.2-2% of kickoffs, three times the NFL's ~0.5% (user 12-08: return TDs at NFL rates; bot-tested, tests/st19.js in the lab). */
  const RET_NB=3;
  /* (12-10) RETURN TOUCHDOWNS AT THE NFL'S RATES (user: "kick and punt return TD's should match whatever the nfl numbers are").
     NFL regular seasons 2023-25 (NFL.com team tables): kickoff returns 17 TDs in 3,583 (0.47%, 25.8 a return), punt returns
     27 in 2,675 (1.01%, 9.9). Against the one special-teams unit below (12-10), a tackler in the open field misses x1.7 as
     often as on a play on a kickoff and x0.8 on a punt, set by the return bot (tests/st19.js, each return's back and two
     receivers drawn from the card pool) averaged over the ways of playing one (cuts, trucks, lanes; not perfect play, the
     best of them scores ~1.5-2x the average). With the lunge below at .2: kickoffs 25 TDs in 5,000 (0.50%, ~25 a return),
     punts 42 in 5,000 (0.84%, ~11). */
  const RET_MISS={ko:1.7,punt:0.8};
  /* (12-10) THE LUNGE AT HIS HEELS (user: "tone down the TD's for both a little somehow", speeds kept): with the fastest
     returners as fast as the gunners, a returner who got clear could never be caught, and a 7.50 card scored on 13.3% of
     kickoffs and 8.9% of punts. A cover man right behind him (inside 2.5 yards), running his way and not gaining gets one
     lunge at his heels, .2 x (.5 + his tackling) to trip him up (the shoestring tackle). A miss leaves him on his feet, still
     chasing: as a dive that put him down it took men out of the play and TDs went UP. At .6 the 7.50 card fell to 5.3%, too
     much (user: "somewhere in between 13.3 and 5.3 ... the rest should scale accordingly"); at .2 ~10% (8.9% and 10.6% in two
     runs of 1,500) and 7.3% of punts. */
  const RET_DIVE=[2.5,.2];
  /* right behind him, running his way, not gaining: the breakaway a man can only end with a lunge at the heels */
  const chasing=(p,R,r)=>{ const dx=R.x-p.x, dy=R.y-p.y, dd=Math.hypot(dx,dy), rv=Math.hypot(R.vx,R.vy); if(dd>=r||dd<.95||rv<4) return false;
    return (dx*R.vx+dy*R.vy)/(dd*rv)>.8&&((p.vx-R.vx)*dx+(p.vy-R.vy)*dy)/dd<.4; };
  const retBall=T=>{ const f=clamp(S.t/T.dur,0,1); return {x:T.bx0+(T.bx1-T.bx0)*f,y:T.by0+(T.by1-T.by0)*f,f}; };
  function retOver(k,c){ const T=S.ret; if(!T||T.st==='over') return; T.st='over'; T.tEnd=S.t; hint('');
    const y=Math.round(c.y);
    T.res=k==='td'?{td:true,who:c.name||'#'+c.num,len:Math.round(100-T.at0)}:T.ko&&c.y<.5?{tb:true,yd:25,n:0}:{yd:clamp(y,1,99),n:clamp(y,1,99)-Math.round(T.at0)};
    T.wait=k==='td'?2.6:1.7; if(k==='td'||(T.res.n||0)>=40) crNote(1,k==='td'?7:4.5); }
  function retTackled(c,p,kind){
    if(kind==='hit'&&fromBehind(p,c)) kind=null;
    if(!kind&&fromBehind(p,c)) kind=Math.random()<.68?'tackle':'shoe';
    if(!kind){ const head=(p.vx*c.vx+p.vy*c.vy)<-2&&Math.hypot(p.vx,p.vy)>3, behind=!head&&(p.vx*c.vx+p.vy*c.vy)>4, k=Math.random();
      kind=head?(k<.45?'tackle':k<.85?'hit':'wrap'):behind?(k<.68?'tackle':'shoe'):(k<.62?'tackle':k<.86?'hit':'wrap'); }
    const pw=c.pos==='QB'?.25:pwOf(c);
    if(kind==='hit') c.y-=.5; else if(c.vy>1) c.y+=pw*1.8+(c.pos==='RB'?(pw-.5)*1.8*(KNOB('fallK',0.35)-1):0);
    fx(p,c,kind); if(kind==='hit') pop('Big hit','#D9325E',c); if(c.y<12&&S.fx) S.fx.flex=true;   /* pinned deep: the man who made it lets them know */
    retOver('down',c); }
  function retTick(dt){ const T=S.ret; if(!T||T.ready) return; if(T.kind==='onside') return onsTick(dt); if(T.kind==='mypunt') return puntTick(dt*T.sp);
    S.t+=dt; const t=S.t, R=T.R, wet=S.home&&(S.home.rain||S.home.snow);
    if(S.seq) runSeq(dt); if(S.fx) runFx(dt);
    const FK=S.seq&&S.seq.fk||1, dtF=dt*FK; if(FK<1) T.eng.forEach(e=>{ e.until+=dt-dtF; });   /* the field slows with a move here too (fieldPace) */
    /* the catch: up over him in the basket, then he's off */
    if(T.st==='air'&&t>=T.dur){ T.st='live'; Object.assign(R,{state:'basket',until:t+.32,facing:'up'}); S.catcher=R; S.ball.holder=R; S.carrier=R;
      hint(LAB_CTL()?'Hold to pick a lane · tap to cut or truck':'Tap left or right of him to cut · ahead to truck'); if(T.lane!=null){ retLane(R,T.lane); T.lane=null; } }
    if(S.press&&S.press.ret){ if(T.st==='over'||R.down||R.fxd||S.seq){ S.press=null; S.gaps=null; } else { if(!S.press.hold&&performance.now()-S.press.t0>180) S.press.hold=true; if(S.press.hold) S.gaps=retLanes(R); } }
    if(R.path&&R.path.length&&R.y>R.path[0][1]+.5) R.path.shift();   /* never back for a lane point he's past */
    if(S.slipEnd&&t>=S.slipEnd.t){ const p=S.slipEnd.p; S.slipEnd=null; retOver('down',p); }
    /* THE BLOCKS: held for as long as the blocker wins it, sooner if the returner runs right past the man */
    for(const e of T.eng.slice()){ const dt=dtF, b=e.o, d=e.d, gone=()=>{ T.eng.splice(T.eng.indexOf(e),1); b.blocking=null; };
      if(b.down||b.fxd||d.down||d.fxd||d.seqd){ gone(); d.blocked=false; continue; }
      if(T.st==='live'&&R.y>d.y+3) e.until=Math.min(e.until,t);
      if(T.st==='live'&&!e.passT&&dist(d,R)<2.2){ e.passT=1; if(Math.random()<clamp(.3+(d.r-b.r)/60,.1,.6)) e.until=Math.min(e.until,t+.15); }
      if(t>=e.until||T.st==='over'){ d.blocked=false; d.shed=true; d.recover=t+.3; b.cool=t+.7; b.tgt=null; gone(); continue; }
      const L=Math.max(.01,dist(d,R)), ux=(R.x-d.x)/L, uy=(R.y-d.y)/L, v=e.w>0?-.5:.9;
      d.vx=ux*v; d.vy=uy*v; d.x+=d.vx*dt; d.y+=d.vy*dt; b.x=d.x+ux*.72; b.y=d.y+uy*.72; b.vx=d.vx; b.vy=d.vy;
      b.facing=FACE[dir4(d.x-b.x,d.y-b.y)]; d.facing=OPP[b.facing]; b.state=d.state='block'; }
    /* (user 12-13) a pancake 1.5% a block (was 5%), and the blocker stays over the man he put down and takes him again when
       he gets up, so he doesn't peel off and leave him a free lane to the runner */
    const engage=(b,d,again)=>{ if(!again&&Math.random()<.015+Math.max(0,b.r-d.r)/220){ d.down=true; d.missed=true; d.upAt=t+1.2; d.state='down'; if(window.MOVES) MOVES.cake(d,b,t); b.cool=t+.6; b.hold=d; pop('Pancake','#4C9EFF',d,.2); dust(d,6); return; }
      T.eng.push({o:b,d,t0:t,w:(b.r-d.r)/40+gauss()*.15,until:t+clamp(2.1+(b.r-d.r)/25+gauss()*.7,.6,4)}); b.blocking=d; b.nb=(b.nb||0)+1; d.blocked=true; d.shed=false; };
    const freeCov=d=>!d.down&&!d.fxd&&!d.seqd&&!(d.blocked&&!d.shed)&&d.state!=='dive';
    /* YOUR BLOCKERS: back toward him while the ball is up, then on to their men; one who's beaten looks for another */
    for(const b of T.bl){ const dt=dtF; if(b.down||b.fxd||b.seqd||b.blocking||T.th&&b.awm) continue;
      if(T.st==='over'){ b.vx*=.85; b.vy*=.85; b.x+=b.vx*dt; b.y+=b.vy*dt; continue; }
      if(b.hold){ const h=b.hold; if(h.down){ const L=Math.max(.01,dist(h,R)); steer(b,h.x+(R.x-h.x)/L*1.1,h.y+(R.y-h.y)/L*1.1,dt,b.vmax*.6); b.x+=b.vx*dt; b.y+=b.vy*dt; continue; }
        b.hold=null; if(freeCov(h)&&h.y>=R.y-1.5&&!T.eng.some(e=>e.d===h)&&dist(b,h)<1.6){ engage(b,h,true); continue; } }
      let d=b.tgt; if(d&&(!freeCov(d)||d.y<R.y-1.5)) d=b.tgt=null;
      if(!d&&t>(b.cool||0)&&(b.nb||0)<(T.ko?RET_NB:99)){ let bd=12; T.cov.forEach(q=>{ if(!freeCov(q)||q.y<R.y-1.5||T.eng.some(e=>e.d===q)) return; const dd=dist(b,q); if(dd<bd){ bd=dd; d=q; } }); b.tgt=d||null; }
      let tx,ty,vm=b.vmax;
      if(T.st==='air'&&!(T.kind==='punt'&&b.pos==='WR')){ tx=b.lane; ty=b.y0-(T.ko?1.8:1.2); vm*=.5; }   /* a step or two back, then set */
      else if(d){ const L=Math.max(.01,dist(d,R)), tau=clamp(dist(b,d)/(b.vmax+d.vmax),0,.8); tx=d.x+d.vx*tau+(R.x-d.x)/L*1.2; ty=d.y+d.vy*tau+(R.y-d.y)/L*1.2; }   /* to where he'll be, a step on his side of him */
      else { tx=R.x+(b.x<R.x?-2.2:2.2); ty=R.y+3.5; vm*=.9; }
      steer(b,tx,ty,dt,vm); b.x+=b.vx*dt; b.y+=b.vy*dt;
      if(t>(b.cool||0)&&(b.nb||0)<(T.ko?RET_NB:99)&&(T.st!=='air'||(T.kind==='punt'&&b.pos==='WR'))){ const q=T.cov.find(q=>freeCov(q)&&!T.eng.some(e=>e.d===q)&&dist(b,q)<1.3); if(q) engage(b,q); } }
    /* THE COVERAGE: down the field in their lanes, closing on him as they get near; a man who sheds a block takes a beat */
    for(const d of T.cov){ const dt=dtF; if(d.down||d.fxd||d.seqd||d.state==='dive'||(d.blocked&&!d.shed)) continue;
      if(T.st==='over'){ d.vx*=.86; d.vy*=.86; d.x+=d.vx*dt; d.y+=d.vy*dt; continue; }
      let tx,ty; const gap=d.y-R.y, w=clamp((gap-8)/20,0,d.disc??(d.disc=.3+Math.random()*.5));
      if(d.safe&&T.st!=='over'&&(T.st==='air'||gap>d.safe)){ if(T.st==='air') steer(d,d.x*.9+T.bx1*.1,d.y-.6,dt,d.vmax*.3); else steer(d,R.x*.8+d.lane*.2,Math.min(d.y,R.y+d.safe),dt,d.vmax*.85);
        d.x+=d.vx*dt; d.y+=d.vy*dt; continue; }
      if(T.st==='air'){ tx=d.lane*.6+T.bx1*.4; ty=T.by1; }
      else { let tau=dist(d,R)/d.vmax; for(let k=0;k<3;k++) tau=clamp(Math.hypot(R.x+R.vx*tau-d.x,R.y+R.vy*tau-d.y)/d.vmax,0,2.5);   /* the angle to meet him */
        const mx=clamp(R.x+R.vx*tau,FC-SIDE+.5,FC+SIDE-.5), my=R.y+R.vy*tau; tx=mx*(1-w)+d.lane*w; ty=my; }
      let vm=d.vmax; if(d.recover&&t<d.recover) vm*=.5;
      steer(d,tx,ty,dt,vm); d.x+=d.vx*dt; d.y+=d.vy*dt;
      if(wet&&T.st==='live'&&Math.hypot(d.vx,d.vy)>4.5&&Math.random()<dt*SLIP) slip(d,false,dist(d,R)>9); }
    /* THE RETURNER: under the ball while it's up; then the open-field run of a play, his cuts and trucks yours */
    if(!R.down&&!R.fxd&&!R.seqd&&!(T.th&&R.awm)){   /* (12-30) th: he scored and picked how he celebrates (PARTY.back), so he is led */
      if(T.st==='air'){ steer(R,T.bx1,T.by1,dt,R.vmax*.6); }
      else if(T.st==='live'){ let vm=R.vmax; if(R.slow&&t<R.slow) vm*=R.slowK||.6; if(HOLD.has(R.state)&&t<R.until) vm*=.4;
        const a=carrierAim(R)||[R.x,R.y+3]; steer(R,a[0],a[1],dt,vm); }
      else { R.vx*=.86; R.vy*=.86; }
      R.x+=R.vx*dt; R.y+=R.vy*dt;
      if(wet&&T.st==='live'&&Math.hypot(R.vx,R.vy)>4.5&&Math.random()<dt*SLIP) slip(R,true); }
    /* nobody runs through anybody (bar the man with the ball and the men trying to bring him down) */
    { const Q=S.P.filter(p=>!p.down&&!p.fxd&&!p.seqd);
      for(let i=0;i<Q.length;i++) for(let j=i+1;j<Q.length;j++){ const p=Q[i], q=Q[j]; if((p===R&&q.side==='d')||(q===R&&p.side==='d')||p.blocking===q||q.blocking===p) continue;
        const dx=q.x-p.x, dy=q.y-p.y, dd=Math.hypot(dx,dy); if(dd>.7||dd<1e-4) continue; const m=(.7-dd)/2/dd; p.x-=dx*m; p.y-=dy*m; q.x+=dx*m; q.y+=dy*m; } }
    /* how each one looks: the same rules as a play */
    for(const p of S.P){ if(p.fxd||p.seqd||T.th&&(p.awm||p.pr)) continue;
      if(p.missed&&p.down&&t>p.upAt){ p.down=false; p.missed=false; p.state='run'; }
      if(p.state==='dive'&&t>p.until){ p.state='down'; p.down=true; }
      if(p.down) continue;
      const sp=Math.hypot(p.vx,p.vy); if(sp>.6&&p.state!=='block') p.facing=face8(p.vx,p.vy,p.facing);
      if(p===R&&S.cut&&t<S.cut.until+.12) p.facing=p.vy>=-.5?'up':'down';
      if(p===R&&sp>3&&(!p.hT||t-p.hT>.1)){ const ux=p.vx/sp, uy=p.vy/sp; if(p.hx!=null&&p.hx*ux+p.hy*uy<.7&&!(p.plantUntil>t-.3)){ p.plantUntil=t+.12; p.plantDir=Math.sign(p.hx*uy-p.hy*ux)||1; } p.hx=ux; p.hy=uy; p.hT=t; } else if(sp<=3) p.hx=null;
      if(HOLD.has(p.state)){ if(t>p.until&&p.state!=='dive') p.state=sp>.6?'run':'stance'; }
      else if(p.blocking||(p.blocked&&!p.shed)) p.state='block';
      else if(p===R&&p.lower&&t<p.lower) p.state='truck';
      else p.state=sp>.6?'run':'stance';
      if(p.stumble&&t<p.stumble){ p.state='fallF'; p.ff=Math.min(1,Math.floor((t-p.stumble0)/.14)); }
      p.ph+=sp*dt*1.5;
      if(wet&&t>(p.stepT||0)&&sp>2.8){ p.stepT=t+.13+Math.random()*.05; burst(p.x+(Math.random()-.5)*.3,p.y,S.home.snow?8:7,{foot:1,cols:S.home.snow?['#ffffff','#ffffff','#eef4fa']:['#3d86e0','#2f74cc','#5b9cec'],sp:2.2,vz:S.home.snow?2.6:3.2,g:9,life:.55,s:S.home.snow?4:3}); } }
    if(T.st==='air'&&dist(R,{x:T.bx1,y:T.by1})<.4){ R.state='stance'; R.facing='up'; }
    /* the tackle, the broken tackle, the end zone and the sideline: as on a play */
    if(T.st==='live'&&!R.down&&!R.fxd&&!S.seq){
      for(const p of T.cov){ if(p.down||p.fxd||p.seqd||p.state==='dive') continue;
        if(p.blocked&&!p.shed){ if(dist(p,R)<.6&&Math.random()<dt*2.2) return retTackled(R,p,'tackle'); continue; }
        if(p.recover&&t<p.recover) continue;
        if(p.mirL&&t<p.mirL){ if(dist(p,R)<.95&&(!p.tried||t-p.tried>.5)){ p.tried=t; if(move(R,p,0,elOf(R))) break; dive(p,R); p.missed=true; p.upAt=t+1.1; } continue; }   /* lost the shuffle: the juke beats him */
        if(dist(p,R)<.95&&(!p.tried||t-p.tried>.5)){ p.tried=t; const pw=pwOf(R), el=elOf(R);
          const cut=R.juke&&t<R.juke&&!(p.mirW&&t<p.mirW), front=((p.x-R.x)*R.vx+(p.y-R.y)*R.vy)/(Math.hypot(R.vx,R.vy)||1)>-.3, tk=R.truck&&t<R.truck, pT=ptOf(R);
          if(!cut&&front&&tk){ if(Math.random()<1-(1-tkOk(p,pT)*(1-(.05+pT*.429)))*(T.ko?RET_MISS.ko:RET_MISS.punt)) return retTackled(R,p); startSeq('truck',R,p); break; }   /* (12-11) the called truck: power on the juke's curve */
          if(!cut&&front&&pw>0&&Math.random()<.15*pw*(1-.6*Df(p,'tkl'))){ startSeq('truck',R,p); break; }
          const ok=Math.random()<1-(1-tkOk(p,el)*(cut?1-JUKE(el):1))*(T.ko?RET_MISS.ko:RET_MISS.punt);
          if(ok) return retTackled(R,p); if(move(R,p,0,el)) break; dive(p,R); p.missed=true; p.upAt=t+1.1; R.slow=t+.35*(1-pw*.6); R.slowK=.6; stumble(R,p,1); }
        else if(!p.chased&&chasing(p,R,RET_DIVE[0])){   /* the lunge at his heels */
          p.chased=t; if(Math.random()<RET_DIVE[1]*(.5+Df(p,'tkl'))){ const v=Math.hypot(R.vx,R.vy); p.x=R.x-R.vx/v*.9; p.y=R.y-R.vy/v*.9; return retTackled(R,p,'shoe'); } } }   /* a miss leaves him on his feet, still chasing: he only gets the one try */
      if(R.y>=S.goal){ S.cele=null; const k=tdPick(true); startCele(R,k); pop('Touchdown','#4ade80',R); S.flashT=t;
        [-4,4].forEach(o=>burst(R.x+o,R.y,40,{cols:CONF,sp:3.2,vz:7,z:2,g:2.4,life:2.4,s:3})); retOver('td',R); }
      else if(Math.abs(R.x-FC)>SIDE){ retOver('oob',R); sideEnd(R); } }
    if(T.st==='over'&&!T.called&&window.PARTY&&PARTY.back) PARTY.back(S,dt,burst);
    if(T.st==='over'&&!T.called&&t>T.tEnd+T.wait){ T.called=1; S.dirtP=S.P; if(REC){ recFrame(); recEnd(); } if(T.cb) T.cb(T.res); }
    /* the camera: on the ball while it's up, then on him with room ahead */
    const f=R, lead=(T.st==='air'?5:6)-(T.ko&&typeof RITES!=='undefined'?RITES.low(t):0);   /* him low on the screen, the ball coming down from above */
    S.cam.x+=(clamp(f.x,FC-SIDE+VIEW/2-EDGE,FC+SIDE-VIEW/2+EDGE)-S.cam.x)*Math.min(1,dt*3); S.cam.y+=((T.th?f.y+1.5-lead:Math.min(f.y,S.goal+4))+lead-S.cam.y)*Math.min(1,dt*3); }
  /* THE ONSIDE KICK: the kicker pops it into the turf, it hops toward one side, and both lines go after it. A pile, and
     one man comes up with it: yours about one time in twenty, the NFL's rate under its kickoff rules since 2024 (3 of 50 in
     2024, 3 of 41 in 2025, none of 22 into 2026; user 12-08: 'whatever the NFL success rate is'). */
  const ONS_HOPS=[[0,.3,2.6],[.3,.56,1.1],[.56,.76,.55],[.76,.89,.22],[.89,1,.08]];
  function onsStart(cb){ if(FP) return; retBase(35,65); S.togo=10;
    const you=retYou(false,true), them=retThem(), side=Math.random()<.5?-1:1, kx=-side*2.4;
    const Kk=mk('o','K',3,80,kx,-3.4,6.4,14); Kk.facing='up';
    const sk=you.filter(p=>p.pos==='RB'||p.pos==='WR'), rest=you.filter(p=>!sk.includes(p));
    /* the quick men line up on the side it's going, the big men on the other */
    const xs=[-21,-15.5,-10,-4.8,4.8,10,15.5,21], kick=side>0?xs.slice(4).reverse():xs.slice(0,4), far=side>0?xs.slice(0,4):xs.slice(4).reverse();
    [...sk,...rest].forEach((p,i)=>{ const x=i<4?kick[i]:far[i-4]; Object.assign(p,{x,y:-1,lane:x,facing:'up'}); });
    /* their hands team: six across ten yards off, the two safeties deep */
    const FR=[0,2,3,4,5,7]; them.forEach((d,i)=>{ const k=FR.indexOf(i), x=k>=0?[-15,-9,-3.5,3.5,9,15][k]:(i===1?-7:7); Object.assign(d,{x,y:k>=0?10.8+Math.random()*.6:19,lane:x,facing:'down'}); });
    const tx=side*(5.5+Math.random()*6), ty=10.6+Math.random()*2.6;
    /* (12-08) how it ends is picked with who gets it, so the man who comes up with it is always one who got there (user:
       'your player should be near it to get it... a big pile and your or the other teams player can come out of it'):
       clean (theirs only): the first of theirs scoops it and covers up; pile: he dives on it and everyone near piles on, then
       they come off it one at a time; squirt: it pops off his hands toward the man who'll get it, who dives on it */
    const rec=Math.random()<.05, r=Math.random(), story=rec?(r<.5?'pile':'squirt'):(r<.35?'clean':r<.8?'pile':'squirt');
    S.ret={kind:'onside',cb,K:Kk,st:'run',tk:.5,dur:1.5,bx0:kx+side*.25,by0:0,tx,ty,side,rec,story,pl:[]};
    S.P=[Kk,...you,...them]; S.P.forEach(p=>{ p.awm=false; p.mud=mudLvl(DIRT.get(dKey(p))||0); p.off=[(Math.random()-.5)*2.6,(Math.random()-.5)*2]; p.x0=p.x; p.y0=p.y; });
    { const T=S.ret, at=p=>dist(p,{x:tx,y:ty}), byD=a=>a.slice().sort((p,q)=>at(p)-at(q)), D=byD(them), O=byD(you);
      T.F=D[0]; T.W=rec?O[0]:story==='clean'||(story==='pile'&&Math.random()<.5)?D[0]:D[1]; T.F.off=[0,0]; T.W.off=[0,0]; }
    S.cam.x=clamp(tx*.45,FC-SIDE+VIEW/2-2,FC+SIDE-VIEW/2+2); S.cam.y=6.5; buttons(); filmRet(); }
  /* the loose ball after it pops off his hands: two short hops and it sits */
  function sqBall(T){ const q=T.sq, f=clamp((S.t-q.t0)/q.dur,0,1), g=1-Math.pow(1-f,1.6); return {x:q.x0+(q.x1-q.x0)*g,y:q.y0+(q.y1-q.y0)*g,z:.55*Math.abs(Math.sin(Math.PI*f*2))*(1-f),f}; }
  /* onto the pile: off is his spot in it, at a spot of his own instead when he went down somewhere else; the later he's on, the higher */
  function onsDive(T,p,off,at){ T.pl.push(p); const k=T.pl.length;
    p.pile=off||[(Math.random()-.5)*(1.1+k*.1),(Math.random()-.5)*(.8+k*.05)]; p.pa=at||null; p.pileZ=at?0:Math.min(3,Math.floor(k/3));
    p.state='dive'; p.until=S.t+.3; p.facing=FACE[dir4((at?at[0]:T.px)-p.x,(at?at[1]:T.py)-p.y)]; p.down=true; p.vx=p.vy=0; }
  function onsAway(T,p){ const o=p.pile||[p.x-T.px,p.y-T.py], dx=o[0]*2.2+(Math.random()-.5)*1.6, dy=o[1]+(p.side==='o'?-.9:.9), d=Math.hypot(dx,dy)||1, r=3.6+Math.random()*2; p.away=[T.px+dx/d*r,T.py+dy/d*r]; }
  function onsUp(p,t){ const T=S.ret; if(T) onsAway(T,p); p.pile=null; p.pa=null; p.pileZ=0; p.lift=0; p.down=false; p.state='kneel'; p.rise=t+.65; p.facing=p.side==='o'?'up':'down'; }
  function onsBall(T){ const f=clamp((S.t-T.tk)/T.dur,0,1), g=1-Math.pow(1-f,1.5), h=ONS_HOPS.find(q=>f>=q[0]&&f<=q[1])||ONS_HOPS[4];
    return {x:T.bx0+(T.tx-T.bx0)*g,y:T.by0+(T.ty-T.by0)*g,z:h[2]*Math.sin(Math.PI*clamp((f-h[0])/(h[1]-h[0]),0,1)),f}; }
  function onsTick(dt){ const T=S.ret; S.t+=dt; const t=S.t, Kk=T.K, F=T.F; let W=T.W; if(S.fx) runFx(dt);
    if(t<T.tk){ const a=t/T.tk; Kk.x=T.bx0-T.side*.25; Kk.y=-3.4+3.0*a; Kk.vx=0; Kk.vy=6.4; Kk.state='run'; Kk.facing='up'; Kk.ph+=dt*14; }
    else if(!T.kicked){ T.kicked=1; Kk.vy=2; burst(T.bx0,0,8,{cols:DUST,sp:1.6,vz:1.2,life:.4}); }
    const b=onsBall(T);
    if(T.st==='run'&&t>=T.tk) T.st='chase';
    /* the first of theirs to it waits on the spot it's hopping to, and it comes to him */
    if(T.st==='chase'&&b.f>=1&&dist(F,b)<1.1){ T.te=t; T.px=b.x; T.py=b.y;
      if(T.story==='pile'){ onsDive(T,F,[0,0]); T.hid=1; T.st='pile'; pop('Pile-up','#F0CE26',F,.3); }
      else { T.st='touch'; F.state='catchLow'; F.until=t+(T.story==='clean'?.3:.24); F.vx=F.vy=0; if(T.story==='clean') S.ball.holder=F; } }
    if(T.st==='touch'&&t>F.until){ T.te=t;
      if(T.story==='clean'){ T.px=F.x; T.py=F.y; onsDive(T,F,[0,0]); T.st='pile'; }
      else { const dx=W.x-F.x, dy=W.y-F.y, d=Math.hypot(dx,dy)||1, L=Math.min(d*.55,3.2)+.4;
        T.sq={x0:F.x,y0:F.y,x1:F.x+dx/d*L+(Math.random()-.5)*.8,y1:F.y+dy/d*L,t0:t,dur:.7};
        onsDive(T,F,null,[F.x+dx/d*1.3,F.y+dy/d*1.3]); T.st='squirt'; pop('Bobbled','#F0CE26',F,.3); } }
    if(T.st==='squirt'){ const q=sqBall(T), dw=dist(W,q), u=t-T.sq.t0;
      if(u>.3&&(dw<1.15||(u>2.2&&dw<3.5)||u>4)){ T.px=q.x; T.py=q.y; T.te=t; onsDive(T,W,[0,0]); T.hid=1; T.st='pile'; } }
    /* the pile: anyone who gets there in time dives on; it closes a beat after the man who'll come up with it is in */
    if(T.st==='pile'){ const C={x:T.px,y:T.py};
      if(T.pl.length<({clean:4,squirt:7}[T.story]||10)) for(const p of S.P) if(p!==Kk&&!p.pile&&!p.down&&!(p.rise>t)&&dist(p,C)<(p===W?2.2:1.9)) onsDive(T,p);
      if(!W.pile&&t>T.te+2.8){ const c=T.pl.filter(p=>p.side===(T.rec?'o':'d')&&!p.pa); if(c.length&&dist(W,C)>4) W=T.W=c[0]; else onsDive(T,W); }
      if(W.pile&&t>T.te+1.0){ T.st='settle'; T.ts=t; S.P.forEach(p=>{ if(!p.pile&&p!==Kk&&dist(p,C)<3.5) onsAway(T,p); }); } }
    if(T.st==='settle'&&t>T.ts+.7){ T.st='dig'; T.td=t; }
    /* they come off it one at a time, the last one on first; he's at the bottom of it with the ball */
    if(T.st==='dig'&&t>=T.td){ const top=T.pl.filter(p=>p.pile&&p!==W).pop();
      if(top){ onsUp(top,t); T.td=t+.15; }
      else if(t>=T.td+.25){ onsUp(W,t); W.away=null; W.facing='down'; T.hid=0; S.ball.holder=W; S.carrier=W; T.st='rise'; T.tr=t; } }
    if(T.st==='rise'&&t>W.rise){ T.st='up'; T.tu=t; W.rise=0; W.state='ballUp'; W.until=t+9; W.facing='down'; W.vx=W.vy=0;
      if(T.rec){ pop('Recovered','#4ade80',W,.4); burst(W.x,W.y,40,{cols:CONF,sp:2.6,vz:5,z:2,g:2.4,life:1.6,s:3}); } else pop('Their ball','#D9325E',W,.4); crNote(T.rec?1:0,5); }
    if(T.st==='up'&&!T.cel&&t>T.tu+1.0){ T.cel=1; W.until=0; if(T.rec) startCele(W,'celebrate'); else celebrateD(W); }
    if(T.st==='up'&&!T.called&&t>T.tu+2.0){ T.called=1; S.dirtP=S.P; if(REC){ recFrame(); recEnd(); } if(T.cb) T.cb({rec:T.rec,yd:clamp(35+Math.round(T.py),36,64)}); }
    const C=T.st==='chase'?b:T.st==='squirt'?sqBall(T):{x:T.px,y:T.py}, live=T.st==='chase'||T.st==='touch'||T.st==='squirt'||T.st==='pile';
    for(const p of S.P){ if(p===Kk&&t<T.tk) continue;
      if(p.pile){ if(p.state==='dive'&&t>p.until){ p.state='down'; p.lift=p.pileZ*5; } const gx=p.pa?p.pa[0]:T.px+p.pile[0], gy=p.pa?p.pa[1]:T.py+p.pile[1];
        p.x+=(gx-p.x)*Math.min(1,dt*5); p.y+=(gy-p.y)*Math.min(1,dt*5); p.vx=p.vy=0; continue; }
      if(p.rise&&t<p.rise){ p.vx=p.vy=0; continue; }   /* getting up */
      if(HOLD.has(p.state)&&t<p.until) continue;
      if(p===W&&(T.st==='rise'||T.st==='up')){ p.vx=p.vy=0; continue; }   /* he stays up with it */
      let tx=p.x, ty=p.y, vm=p.vmax||6;
      if(live&&t>T.tk+(p.side==='d'?.22:0)){ const k=clamp(dist(p,C)/6,0,1);
        if(p===F&&T.st==='chase'){ tx=T.tx; ty=T.ty; } else { tx=C.x+p.off[0]*k; ty=C.y+p.off[1]*k; } }
      else if(!live&&T.st!=='run'){ if(p.away){ tx=p.away[0]; ty=p.away[1]; vm*=.5; } else { tx=T.px+p.off[0]*1.8; ty=T.py+p.off[1]*1.8+(p.side==='o'?-1.5:1.5); vm*=.35; } }
      if(T.st==='run'&&p!==Kk){ p.vx=p.vy=0; } else { steer(p,tx,ty,dt,vm); p.x+=p.vx*dt; p.y+=p.vy*dt; }
      const sp=Math.hypot(p.vx,p.vy); if(sp>.6) p.facing=face8(p.vx,p.vy,p.facing); if(!HOLD.has(p.state)) p.state=sp>.6?'run':'stance'; p.ph+=sp*dt*1.5; }
    { const Q=S.P.filter(p=>!p.pile);
      for(let i=0;i<Q.length;i++) for(let j=i+1;j<Q.length;j++){ const p=Q[i], q=Q[j], dx=q.x-p.x, dy=q.y-p.y, dd=Math.hypot(dx,dy); if(dd>.7||dd<1e-4) continue; const m=(.7-dd)/2/dd; p.x-=dx*m; p.y-=dy*m; q.x+=dx*m; q.y+=dy*m; } }
    const fy=T.st==='run'?3:Math.min(C.y,T.ty)-3, fx=T.st==='chase'||T.st==='run'?(b.x+T.bx0)*.5:C.x;
    S.cam.x+=(clamp(fx,FC-SIDE+VIEW/2-2,FC+SIDE-VIEW/2+2)-S.cam.x)*Math.min(1,dt*2.5); S.cam.y+=(Math.max(5,fy+6)-S.cam.y)*Math.min(1,dt*2.5); }
  /* (12-23) YOUR PUNT, SEEN. How far it goes is settled before it is kicked (punt() in v6-match.js); this only shows it, in about four seconds: the long snap, two steps, the ball
     up over the field with its shadow on the grass under it and the gunners racing down the sidelines after it, and how it comes down: into the hands of a man who waves for a fair
     catch, or of one who will run it back, a hop or two and a gunner has it, or on into the end zone. Everybody runs as fast as a man runs. A tap goes straight to the end. Nobody in
     it can be tackled, and it leaves no film. */
  const easeS=q=>q*q*(3-2*q), GUNV=13;   /* the whole thing runs a fifth faster than life */
  function puntStart(o,cb){ if(FP){ if(cb) cb(); return; } let sd0=(o.sd!=null?o.sd:Math.floor(Math.random()*1e6))>>>0; const rnd=()=>{ sd0=(sd0+0x6D2B79F5)>>>0; let q=Math.imul(sd0^(sd0>>>15),1|sd0); q=(q+Math.imul(q^(q>>>7),61|q))^q; return ((q^(q>>>14))>>>0)/4294967296; }, c0=o.rep?[0,-6]:[S.cam.x,S.cam.y-(H-HV)*.71/(K||1)], tg0=o.rep?0:S.togo; retBase(o.yd,100-o.yd);   /* c0: the plays slide away and the camera hangs from the whole field now, so it starts that much lower and the picture does not jump */
    const you=retYou(false,true), them=retThem(), pk=mk('o','K',4,80,0,-12.6,6.4,14), by=pos=>you.filter(p=>p.pos===pos), G=by('WR'), ol=by('OL'), te=by('TE')[0], pp=by('RB')[0];
    const put=(p,x,y,st)=>Object.assign(p,{x,y,lane:x,vx:0,vy:0,state:st,facing:p.side==='o'?'up':'down'});
    put(pk,0,-12.6,'stQB'); [te,ol[0],ol[1],ol[2],ol[3]].forEach((p,i)=>put(p,(i-2)*1.8,i===2?-.55:-.95,'stance3')); put(pp,1.7,-5.4,'stRB'); put(G[0],-19,-.9,'stWR'); put(G[1],19,-.9,'stWL');
    const C=[them[0],them[7]], W=them[1], F=them.filter(d=>d!==W&&!C.includes(d));
    C.forEach((d,i)=>put(d,i?18.6:-18.6,1.5,'stCB')); F.forEach((d,i)=>put(d,(i-2)*1.95+.55,1+(i%2)*.4,d.pos==='DL'?'stance3':'stLB'));
    [...F,te,...ol,pp].forEach(p=>{ p.lag=rnd()*.3; p.spd=6.6+rnd()*2.2; });
    const goal=S.goal, tb=o.net>=goal, ex=(rnd()-.5)*2*(SIDE-5), t2=.42, tk=.84, dur=1.8+o.net*.008, near=ex<0?0:1, sd=near?1:-1;
    const arr=(x,y,x0,v)=>.2+Math.hypot(x-x0,y+.9)/v, late=(x,y)=>arr(x,y,sd*19,GUNV)-(tk+dur);   /* how long after the ball a gunner gets there */
    let hop=tb?4+rnd()*3:2.5+rnd()*3, how=tb?'tb':o.run?'run':goal-o.net<10||rnd()<.4?'down':'fair'; if(how==='down'&&late(ex,o.net)>1.2) how='fair'; if(how==='fair'||how==='run') hop=0;
    const ey=tb?goal+2+rnd()*3:o.net, tx=ex*(hop?.9:1), ty=ey-hop, roll=hop?Math.max(.36+hop*.07,how==='down'?late(ex,o.net)+.05:0):0;
    const T=S.ret={kind:'mypunt',cb,rep:!!o.rep,sw:!!o.swap,tg:tg0,sp:o.sp||1,K:pk,W,G,C,L:[te,...ol],F,PP:pp,how,ex,ey,tx,ty,t1:.12,t2,tk,dur,roll,by0:-10.3,zm:9+o.net*.05,c0,cy1:Math.min(ey,goal+1)-4};
    T.cy0=Math.min(0,-14.2+.29*cv.clientHeight*42/(cv.clientWidth||375)); T.te=tk+dur+roll+.45; T.near=G[near]; T.far=G[1-near];
    T.w0=[tx+clamp(ex*.5+(rnd()-.5)*6-tx,-6.5,6.5),Math.min(goal-2,o.net+(tb?-6:3)+rnd()*2)]; T.w1=how==='down'?[clamp(ex+(ex<0?5:-5),3-SIDE,SIDE-3),Math.min(goal-1,ey+2)]:how==='tb'?[T.w0[0],T.w0[1]]:[tx,ty]; put(W,T.w0[0],T.w0[1],'stDeep');
    /* where each gunner is going, from where, and how fast */
    T.run=[[T.near,sd*19,how==='down'?ex:tx-sd*-1.7,how==='down'?ey-.25:ty-(tb?4.5:2),GUNV],[T.far,-sd*19,clamp(tx-sd*5.5,-19,19),ty-6,GUNV*.95]];
    S.P=[pk,...you,...them]; S.P.forEach(p=>{ p.awm=false; p.mud=mudLvl(DIRT.get(dKey(p))||0); }); S.cam.x=c0[0]; S.cam.y=c0[1]; buttons(); }
  function puntBall(T){ const t=S.t; if(t<T.t1) return {x:0,y:-.15,z:.1,a:Math.PI/2};
    if(t<T.tk){ const f=clamp((t-T.t1)/(T.t2-T.t1),0,1); return {x:0,y:-.15-12.2*f,z:.3+f+.3*Math.sin(Math.PI*f),a:f*22}; }
    const f=clamp((t-T.tk)/T.dur,0,1); if(f<1){ const g=1-Math.pow(1-f,1.18); return {x:T.tx*g,y:T.by0+(T.ty-T.by0)*g,z:.7*(1-f)+T.zm*4*f*(1-f)+(T.roll?0:1.9*f),a:f*18}; }
    const u=T.roll?clamp((t-T.tk-T.dur)/T.roll,0,1):1, g=1-Math.pow(1-u,1.7); return {x:T.tx+(T.ex-T.tx)*g,y:T.ty+(T.ey-T.ty)*g,z:Math.abs(Math.sin(Math.PI*2*u))*1.7*(1-u),a:18+u*9}; }
  function puntTick(dt){ const T=S.ret; if(!T||T.called) return; S.t+=dt; const t=S.t, W=T.W, Kk=T.K, f=clamp((t-T.tk)/T.dur,0,1), u=T.roll?clamp((t-T.tk-T.dur)/T.roll,0,1):f<1?0:1;
    /* a man put where he should be by now: the way he went since the last step turns him and moves his legs */
    const to=(p,x,y,rest)=>{ const vx=(x-p.x)/(dt||.016), vy=(y-p.y)/(dt||.016), v=Math.hypot(vx,vy); p.x=x; p.y=y; const s=Math.min(1,9/(v||1)); p.vx=vx*s; p.vy=vy*s; if(v>1){ p.state='run'; p.facing=face8(p.vx,p.vy,p.facing); p.ph+=Math.min(v,11)*dt*1.6; } else { p.state=rest||'stRest'; p.vx=p.vy=0; p.facing=p.side==='o'?'up':'down'; } };
    /* the punter: the ball in his hands, two steps, his foot through it */
    if(t>=T.t2&&!T.got){ T.got=1; S.ball.holder=Kk; }
    if(t>=T.t2&&t<T.tk-.12){ Kk.y=-12.6+2.2*(t-T.t2)/(T.tk-.12-T.t2); Kk.state='run'; Kk.vy=5; Kk.ph+=dt*11; }
    else if(t>=T.tk-.12&&!T.leg){ T.leg=1; Kk.y=-10.4; Kk.state='kick'; Kk.vx=Kk.vy=0; }
    if(t>=T.tk&&!T.kicked){ T.kicked=1; S.ball.holder=null; } if(t>T.tk+.72&&Kk.state==='kick') Kk.state='stRest';
    /* the line holds until the ball is away, then everybody runs after it, each when he can */
    if(t>T.t1){ T.L.forEach(p=>{ if(t>T.tk+.08+p.lag) to(p,p.x+(p.lane*2.1-p.x)*dt*.6,p.y+p.spd*dt); else { p.state='block'; p.y-=.5*dt; } });
      T.F.forEach(p=>{ if(t>T.tk+.3+p.lag) to(p,p.x,p.y+p.spd*.9*dt); else { p.state='block'; p.y+=(.7-.5*(t-T.t1)-p.y)*Math.min(1,dt*9); } }); const pp=T.PP; if(t>T.tk+.1) to(pp,pp.x,pp.y+pp.spd*dt); else pp.state='stLB'; }
    /* the gunners down the sidelines, each with a man on him */
    if(t>T.t1) T.run.forEach(([p,x0,x,y,v],i)=>{ const L=Math.hypot(x-x0,y+.9), d=Math.max(0,t-.2), q=clamp((d*v-(d<.5?v*d*(1-d*2)*.5:0))/L,0,1), bend=Math.pow(q,1.35), px=x0+(x-x0)*bend, py=-.9+(y+.9)*q;
      if(!(i===0&&T.how==='down'&&u>=.96)) to(p,px,py,'stHips'); const e=clamp((t-.2)/.8,0,1), c=p===T.G[0]?T.C[0]:T.C[1], sd=x0<0?-1:1; to(c,px+sd*(-.4+1.5*e),py+2.4*(1-e)-(1+.9*q)*e,'stRest'); });
    /* the man under it: he drifts to where it will come down and waits for it */
    { const q=easeS(clamp((f-.06)/.6,0,1)); W.fxd=false; if(f<1||T.how==='tb'||T.how==='down') to(W,T.w0[0]+(T.w1[0]-T.w0[0])*q,T.w0[1]+(T.w1[1]-T.w0[1])*q,f<1&&f>0?'stDeep':'stHips'); if(W.state!=='run') W.facing='down';
      if(T.how==='fair'&&W.state!=='run'&&f<.93&&f>.3){ W.state='stFair'; W.fxd=true; W.ff=[0,1,0,2][Math.floor(t/.1)%4]; }
      if((T.how==='fair'||T.how==='run')&&f>=.93){ W.x=T.tx; W.y=T.ty; W.vx=W.vy=0; W.facing='down'; if(W.state!=='basket'){ W.state='basket'; W.until=t+9; } if(f>=1&&S.ball.holder!==W){ S.ball.holder=W; S.catcher=W; } } }
    if(T.how==='down'&&u>=.96){ const p=T.near; p.vx=p.vy=0; p.state='catchLow'; p.facing='up'; p.until=t+9; if(u>=1){ S.ball.holder=p; S.catcher=p; } }
    if(T.roll&&f>=1&&!T.hit){ T.hit=1; burst(T.tx,T.ty,5,{cols:S.home&&S.home.snow?['#ffffff','#eef4fa']:DUST,sp:1.2,vz:1.4,life:.4}); }
    const k=easeS(clamp((t-T.tk)/T.dur,0,1)), k0=easeS(clamp(t/.6,0,1)); S.cam.x=T.c0[0]*(1-k0)+clamp(T.tx*k,FC-SIDE+VIEW/2-2,FC+SIDE-VIEW/2+2); const y0=T.c0[1]+(T.cy0-T.c0[1])*k0; S.cam.y=y0+(T.cy1-y0)*k;
    if(t>=T.te){ T.called=1; S.P.forEach(p=>{ if(p.state==='run'||p.state==='block'){ p.state='stRest'; p.vx=p.vy=0; } }); const cb=T.cb; T.cb=null; if(cb) cb(); } }
  function puntSkip(){ const T=S.ret; if(!T||T.kind!=='mypunt'||T.called) return; for(let i=0;i<600&&!T.called;i++) puntTick(1/60); }
  function drawRet(){ const T=S.ret; if(!T) return;
    if(T.kind==='mypunt'){ if(S.ball.holder) return; const q=puntBall(T), [bx,by]=toS(q.x,q.y); drawBall(ctx,bx,by,2+q.z*K,SC*(1+q.z*.055),q.a,false); return; }
    if(T.kind==='onside'){ if(S.ball.holder||T.hid) return;
      if(T.st==='touch'){ const [bx,by]=toS(T.F.x,T.F.y); drawBall(ctx,bx,by,2+.9*K,SC,0,false); return; }
      if(T.sq){ const q=sqBall(T), [bx,by]=toS(q.x,q.y); drawBall(ctx,bx,by,2+q.z*K,SC,(S.t-T.sq.t0)*14*(1-q.f),false); return; }
      const b=onsBall(T), [bx,by]=toS(b.x,b.y); if(S.t<T.tk){ drawBall(ctx,bx,by,2,SC,Math.PI/2,false); return; } drawBall(ctx,bx,by,2+b.z*K,SC,(S.t-T.tk)*11,false); return; }
    if(T.st!=='air'||T.ready) return; const q=retBall(T), [bx,by]=toS(q.x,q.y), u=PU*SC; drawBall(ctx,bx,by,(1-q.f*q.f)*K*9+u*60*q.f,SC,q.f*14,false); }
  /* ═══ MUD (12-08) ═══ in the rain or snow a man's kit gets muddier each time he goes to the ground, and a little every play
     in the trenches. The level is set between plays (never in the middle of one) and rides on him (p.mud), so films show it.
     Looks only. DIRT is per spot on the field (side and number), and starts clean each game (setHome). */
  let DIRT=new Map(); if(window.PARTY) Object.assign(PARTY,{S,cele:startCele});
  const dKey=p=>p.side+':'+p.num, mudLvl=d=>d<1?0:d<2.5?1:d<4.5?2:3;
  function mudAdd(P){ if(!P||!S.home||!(S.home.rain||S.home.snow)) return;
    P.forEach(p=>{ const k=dKey(p); DIRT.set(k,(DIRT.get(k)||0)+(p.grd||p.fxd?.6:0)+(p.pos==='OL'||p.pos==='DL'?.2:.06)); }); }
  function kitOf(p){ const l=p.mud|0, base=KIT[p.side]; if(!l||!base) return p.side; const sn=!!(S.home&&S.home.snow), k=p.side+'m'+l+(sn?'s':'');
    let e=KIT[k]; if(!e||e.base!==base) KIT[k]=e=Object.assign({},base,{base,mud:l,mudc:sn?'#6b5d4c':'#57442f',clod:sn?'#e8eef2':'#2e2418'}); return k; }
  /* BREATH (12-08): in the snow every man's breath shows, a puff off his facemask each breath, quicker when he's running.
     Drawn from the clock and where he is, so a film shows it too. */
  const BDIR={right:[1,0],left:[-1,0],up:[0,-1],upL:[0,-1],down:[0,.8],upRight:[.75,-.55],upLeft:[-.75,-.55],downRight:[.8,.45],downLeft:[-.8,.45]};
  function breath(p,x,y,face,lift,st,fr){ const sp=Math.hypot(p.vx||0,p.vy||0), per=sp>3?.8:1.45, u0=((performance.now()/1000/per)+((p.num||0)*.618))%1; if(u0>.55) return;   /* real time: the game clock stands still between plays, breathing doesn't */
    const u=u0/.55, dv=BDIR[face]||[0,-1], hp=window.headPoint?headPoint(st,fr,face,SC):[0,-27*SC], out=(3.2+u*5.5)*SC,
      bx=x+hp[0]+dv[0]*out, by=y+hp[1]-(lift||0)+dv[1]*out+(1-u*3.5)*SC, r=(1.5+u*2.8)*SC;
    ctx.fillStyle='rgba(240,245,250,'+(.7*(1-u*u)).toFixed(3)+')'; ctx.beginPath(); ctx.arc(bx,by,r,0,P2); ctx.arc(bx+dv[0]*r*.8,by-r*.55,r*.72,0,P2); ctx.fill(); }
  function awStart(kind,yards){ S.aw=null; if(kind!=='td') S.cele=null; const c=S.carrier||(S.ball.holder&&S.ball.holder.side==='o'?S.ball.holder:null); if(!c||c.side!=='o') return;
    const A={c,t0:S.t,res:S.result}, near=(p0,f)=>S.P.filter(p=>p.side==='o'&&p!==p0&&!p.down&&!p.fxd&&f(p)).sort((a,b)=>dist(a,p0)-dist(b,p0))[0];
    /* (user 12-08) none of these every time, and a teammate only comes over for the high five or the hand up: the high five
       as one of the twelve touchdown celebrations, the hand up after about two big hits in five and one tackle in eight, the point on
       about half the first downs without a dance. The play lab can make them every time, or never. */
    const L=window.LAB, some=p=>L&&L.cele==='all'?true:L&&L.cele==='off'?false:Math.random()<p;
    if(kind==='td'){ if(S.cele==='highFive'){ const m=near(c,p=>/^(WR|TE|RB)$/.test(p.pos)&&dist(p,c)<35); if(m) A.five={m,sd:m.x<c.x?-1:1};
      else { S.cele=null; if(c.celeAt!=null) c.celeK='celebrate'; else startCele(c,'celebrate'); } } }   /* nobody near: he celebrates on his own */
    else if(kind==='gain'||kind==='loss'){
      if(kind==='gain'&&yards>=S.togo&&S.togo>0){ A.dance=yards>=10?fdPick():null; S.cele=A.dance; A.first=!!A.dance||some(.5); }   /* (12-08) a dance only on a first down of 10 yards or more */
      const e=S.fx, one=e&&e.b===c&&some(e.kind==='hit'?.4:.12), two=e&&e.b===c&&window.PARTY&&PARTY.pull?PARTY.pull(S,c):0;   /* (12-30) a sack has its own: two of his linemen or nobody (v6-party.js); 0 is not one of those, and it is as it was. The throw of the dice stays where it is */
      if(two) A.help={m:two[0].m,sd:two[0].sd,two}; else if(one&&two===0){ const m=near(c,p=>dist(p,c)<14); if(m) A.help={m,sd:m.x<c.x?-1:1}; } }
    if(A.first||A.help||A.five) S.aw=A; }
  function awGo(p,tx,ty,v,dt){ const dx=tx-p.x, dy=ty-p.y, d=Math.hypot(dx,dy); if(d<.15){ p.vx=p.vy=0; return true; }
    const sp=Math.min(v,d*5); p.vx=dx/d*sp; p.vy=dy/d*sp; p.x+=p.vx*dt; p.y+=p.vy*dt; p.ph=(p.ph||0)+sp*dt*1.5; p.state='run'; p.facing=face8(p.vx,p.vy,p.facing); return false; }
  function aw(dt){ const A=S.aw; if(!A) return; if(A.res!==S.result){ S.P.forEach(p=>{ p.awm=false; }); S.aw=null; return; }
    const t=S.t-A.t0, c=A.c, e=S.fx&&S.fx.b===c?S.fx:null, et=e?S.t-e.t0:9;
    /* a hand up: over to him while he's down, the hand down as he kneels, and he's pulled up */
    if(A.help&&A.help.two){ const o={x:c.x,y:c.y}; if(e&&e.scene&&!e.placed){ const sc=SCENES[e.kind]; sceneSpot(o,e.ax,e.ay,e.sdir,sceneAt(sc.B.k,sc.len)[11],0); }   /* where the fall is going to leave him */ PARTY.pulling(S,A,o,et,dt,awGo); }
    else if(A.help){ const h=A.help, m=h.m; m.awm=true;
      if(!h.there){ if(awGo(m,c.x+h.sd*.95,c.y,5.4,dt)){ h.there=S.t; m.state='stance'; } }
      if(h.there){ m.facing=h.sd<0?'right':'left'; if(!h.pull&&et>=1.0&&et<1.7){ h.pull=S.t; m.state='helpUp'; m.until=S.t+1.0; }
        if(h.pull&&S.t>m.until){ m.state='stance'; m.awm=false; A.help=null; if(window.PARTY) PARTY.off(S,m,c); } }
      if(!h.pull&&et>1.75){ m.awm=false; m.state='stance'; m.vx=m.vy=0; A.help=null; if(window.PARTY) PARTY.off(S,m,c); } }   /* (12-23) too late: he's up already, so he doesn't stand over him */
    /* moving the chains: on his feet, he turns and points down the field */
    if(A.first&&!A.pointed){ const up=(e?et>=(e.end==null?1.65:e.end+.02):t>=.45)&&!xOn(c); if(up&&!c.seqd){ A.pointed=S.t; c.awm=true; c.vx=c.vy=0; const k=A.dance;
      /* (12-08) or a show: to the camera, or side on for the bow and arrow */
      if(k) danceOn(c,k);
      else { c.state='point'; c.until=S.t+1.3+(e&&e.end!=null?.5:0); if(e&&e.end!=null) c.fxd=c.down=false; c.facing=c.x<FC?'upRight':'upLeft'; } } }
    /* the spin: round through every way he can face, a sixteenth of a second each */
    if(A.pointed&&A.dance==='spinFlex'&&c.awm){ const u=S.t-A.pointed; c.facing=u>=.16&&u<.64?SPIN8[Math.floor((u-.16)/.06)%8]:'down'; }
    if(A.pointed&&c.awm&&S.t>c.until){ c.awm=false; c.state='stance'; }
    /* the high five: the nearest man runs over while he celebrates, and they go up for it */
    if(A.five){ const f=A.five, m=f.m, sc=c; m.awm=true;
      if(!f.there){ if(awGo(m,sc.x+f.sd*1.7,sc.y,6.6,dt)){ f.there=S.t; m.state='stance'; m.facing=f.sd<0?'right':'left'; } }
      const ready=sc.cele0!=null&&sc.cele0>=A.t0?S.t>=(sc.danceEnd&&sc.danceEnd>sc.cele0?sc.danceEnd:sc.cele0+1.0):sc.celeAt==null&&(e?et>=1.7:t>=.9);
      if(f.there&&!f.go&&sc.celeAt==null&&ready&&S.t>=f.there+.15){ f.go=S.t; sc.awm=true; sc.vx=sc.vy=0;
        [m,sc].forEach(p=>{ p.state='highFive'; p.until=S.t+.6; }); m.facing=f.sd<0?'right':'left'; sc.facing=f.sd<0?'left':'right'; }
      if(f.go){ const u=S.t-f.go, L=u<.42?Math.max(0,Math.sin(Math.PI*clamp((u-.06)/.3,0,1)))*14:0; m.lift=L; sc.lift=L;
        if(u>.2&&!f.clap){ f.clap=1; burst((m.x+sc.x)/2,sc.y,10,{cols:SPARK,sp:3,vz:.6,z:2.6,g:0,life:.3}); }
        if(u>.6){ m.lift=sc.lift=0; m.state=sc.state='stance'; m.awm=sc.awm=false; A.five=null; } }
      else if(t>6){ m.awm=false; A.five=null; } } }
  /* (12-08) a dance: his own length, the way it reads best (to the camera, side on for the bow and arrow), and the ball set
     down beside him on the side away from his arms */
  function danceOn(p,k){ const f0=p.facing; p.state=k; p.cele0=S.t; p.until=S.t+fdLen(k); p.danceEnd=p.until; S.cele=k;
    p.facing=k==='bowArrow'?(p.x<FC?'right':'left'):k==='griddy'?(p.x<FC?'downRight':'downLeft'):k==='scuba'?'downLeft':'down'; p.ballSd=/right/i.test(p.facing)?-1:1; p.ballAt=null; if(window.PARTY) PARTY.start(S,p,k,f0); }
  function startCele(sc,k){ const f0=sc.facing; sc.celeAt=null; sc.danceEnd=null; if(FDCS.has(k)) return danceOn(sc,k); if(k==='highFive'){ S.cele=k; sc.cele0=null; return; }   /* his teammate comes over for it */ sc.state=k; sc.cele0=S.t; sc.until=S.t+2.2; sc.facing=k==='bow'?(sc.vx>=0?'right':'left'):'down';
    if(k==='spike'){ S.ball.holder=null; S.loose={x0:sc.x,y0:sc.y,to:{x:sc.x+.8,y:sc.y-.6},t0:S.t+.15}; } if(window.PARTY) PARTY.start(S,sc,k,f0); }
  function celebrateD(p){ p.fxd=false; p.down=false; p.lift=0; p.state=p.celeState=['flex','wings','sky','cross','celebrate'][Math.floor(Math.random()*5)]; p.cele0=S.t; p.until=S.t+1.8; p.facing='down'; if(window.PARTY) PARTY.sack(S,p); }
  /* the ball comes out: it bounces to a spot near him */
  function fumble(c){ const spot={x:c.x+(Math.random()-.5)*2.2,y:c.y+(Math.random()-.3)*2}; S.loose={x0:c.x,y0:c.y,to:spot,t0:S.t,h0:70}; S.ball.holder=null; return spot; }   /* (12-24) out of his arm, not off the grass at his feet */
  /* is he coming from behind the man with the ball: behind where he's going, or behind where he's facing if he's stood still */
  function fromBehind(p,c){ const v=Math.hypot(c.vx,c.vy), f={up:[0,1],down:[0,-1],left:[-1,0],right:[1,0],upRight:[.71,.71],upLeft:[-.71,.71],downRight:[.71,-.71],downLeft:[-.71,-.71]}[c.facing]||[0,1], ux=v>1?c.vx/v:f[0], uy=v>1?c.vy/v:f[1];
    return (p.x-c.x)*ux+(p.y-c.y)*uy < -.2; }
  const reaching=p=>!!(p&&S.stretch&&S.stretch.c===p&&S.t>=S.stretch.t0);
  /* he throws the tackler off with the scene the game already has: a stiff arm from behind, his shoulder from the front */
  function throwOff(c,p){ c.feet=0; if(window.LAB) LAB.stayN=(LAB.stayN||0)+1; if(c.feetK){ c.feetK=0; kN('kAfterFirstN'); return startSeq(fromBehind(p,c)?'stiff':Math.random()<.6?'spin':'truck',c,p); } startSeq(fromBehind(p,c)?'stiff':'truck',c,p); }
  /* (12-23) THE FIRST MAN TO HIM after a catch, once a play. A BACK over 77 Receiving who took it under ten yards has him beaten before he has turned round: by half his edge over 77 at most (rbMiss at 99), and only a man
     whose Tackling is below his Receiving. A TIGHT END over 77 After catch throws him off, his shoulder from the front and a stiff arm from behind (teOff at 99, less the better the man
     tackles); when he can't, the man hangs on and is carried (teDrag yards at most, in tackled). At 77 and below nothing changes for either */
  function firstMan(c,p){ if(c!==S.catcher||c.fm||S.runCall||!c.a) return false; const k=c.pos==='RB'?1:c.pos==='TE'&&TE_AFTER?2:0; if(!k) return false; c.fm=1;
    const a=A(c,3), up=clamp((a-.5)*(k===2?KNOB('teUp',2):2),0,1); if(up<=0) return false; if(window.LAB) LAB.fmN=(LAB.fmN||0)+1;
    if(k===1){ if(c.cy>=10||Math.random()>=KNOB('rbMiss',.5)*up*over(a,Df(p,'tkl'))) return false; if(window.LAB) LAB.slipN=(LAB.slipN||0)+1;
      if(fromBehind(p,c)){ dive(p,c); p.missed=true; p.upAt=S.t+1.1; } else startSeq(Math.random()<.5?'spin':'juke',c,p); return true; }
    if(Math.random()<KNOB('teOff',.5)*up*(1.4-.7*Df(p,'tkl'))){ throwOff(c,p); return true; } c.hang=up; return false; }
  /* (12-23) how much further the men behind the quarterback shove him as he goes down: each by how he moves people, the tight end his Blocking, the back his power */
  const shoveOn=c=>c!==S.QB?0:S.P.reduce((s,q)=>s+(q.role==='push'&&!q.down&&q.shove!=null&&S.t-q.shove<.15?KNOB('pushY',.3)+KNOB('pushK',.4)*(q.pos==='TE'?A(q,0):pwOf(q)):0),0);
  function tackled(c,p,kind){
    if(kind==='hit'&&fromBehind(p,c)) kind=null;
    if(!kind&&fromBehind(p,c)) kind=Math.random()<.68?'tackle':'shoe';
    if(!kind){ const head=(p.vx*c.vx+p.vy*c.vy)<-2&&Math.hypot(p.vx,p.vy)>3, behind=!head&&(p.vx*c.vx+p.vy*c.vy)>4, k=Math.random();
      kind=head?(k<.45?'tackle':k<.85?'hit':'wrap'):behind?(k<.68?'tackle':'shoe'):(k<.62?'tackle':k<.86?'hit':'wrap'); }
    const pw=c.pos==='QB'?.25:pwOf(c);
    const y0=c.y; if(kind==='hit') c.y-=.5; else if(c.vy>1) c.y+=shoveOn(c)+(pw*1.8+(c.pos==='RB'?(pw-.5)*1.8*(KNOB('fallK',0.35)-1):0))*(c.kstF&&S.t-c.kstF<.6?KNOB('stFall',.3):1);      /* a strong back falls forward for more; (12-22, even ratings) a little less of it than before, and you see him carry the tackler */
    if(c.hang&&c.vy>1&&kind!=='hit'){ c.y+=KNOB('teDrag',1.6)*c.hang; if(c.y-y0>1.4) kind='wrap'; } c.hang=0;
    fx(p,c,kind,y0); if(kind==='hit') pop('Big hit','#D9325E',c);
    if(KNOB('pushShow',1)&&S.fx.scene&&(c.y>y0||S.fx.v)) S.fx.drv=c.y-y0; if(c.y<=.5) S.fx.flex=true;
    if(c.y<=-S.yd) return end('Safety','Brought down in his own end zone. Two points to them.','safety',0);
    if(Math.random()<(.004+Dn(p,hawkOf(p))*.012+(1-A(c,HANDS[c.pos]??2))*.008)*(S.home&&(S.home.rain||S.home.snow)?1.5:1)){ const spot=fumble(c); pop('Stripped','#D9325E',c);
      if(Math.random()<.55) return end('Fumble',(p.name||'#'+p.num)+' punches it out and they fall on it.','to',0,spot);
      const y=Math.round(c.y); return end('Fumble',(p.name||'#'+p.num)+' knocks it loose, and you fall on it'+(y>=0?' for '+y:', a loss of '+(-y))+'.',y>0?'gain':'loss',y); }
    const who=c.name?(typeof lastN==='function'?lastN(c.name):c.name.split(' ').slice(-1)[0]):'#'+c.num;
    /* CROSSING THE PLANE (user 11-21): falling forward across the goal line is a touchdown; brought down within half a yard
       of it, he stretches the ball out for it, over the line about one time in five for a 65 and half the time for a 99.
       The reach is drawn either way (S.stretch), over the line or just short. */
    if(c.y>=S.goal) return end('Touchdown',who+' falls across the goal line.','td',S.goal);
    { const gap=S.goal-c.y; if(gap>0&&gap<=.5){ const q=clamp(((c.r||75)-65)/34,0,1), ok=Math.random()<.18+.32*q;
        S.stretch={c,x:c.x,y:c.y,t0:S.t+.3,y1:ok?S.goal+.4:S.goal-.12,ok};
        if(ok){ pop('Reaches across','#4ade80',c,1.1); return end('Touchdown',who+' stretches the ball across the goal line.','td',S.goal); }
        pop('Stopped short','#D9325E',c,.9); return end('Stopped short',who+' reaches for the goal line and comes up just short. Brought down by #'+p.num+'.','gain',Math.max(0,Math.round(c.y))); } }
    const y=Math.round(c.y);
    const how={tackle:'Brought down by',hit:'Hit by',shoe:'Tripped up by',wrap:'Wrapped up by',drag:'Dragged down by',sling:'Slung down by'}[kind]||'Brought down by';
    return end(y>=15?'Big play':kind==='hit'&&y<=2?'Big hit':y>0?'Tackled':'Stopped',who+(y>=0?' for '+y:' loses '+(-y))+(S.caught?' after the catch':'')+'. '+how+' #'+p.num+'.',y>0?'gain':'loss',y); }
  /* each frame of a tackle, from its first contact */
  const SCENE_END=1.3, SCENES_ON=()=>KNOB('scenes',1);
  /* (12-30) THE MAN WITH SOMETHING TO SHOW is up as soon as his fall is over, not a beat later (user: "a lot of the cutscenes are very quick and you dont get to see them for long"): e.end is when the drawing of the tackle lets go of
     them all, e.upA when it lets go of the man who made it. Both travel with the scene, so the film of it does the same. Everybody else gets up when he always did */
  const endOf=(e,a)=>a&&e.upA!=null?e.upA:e.end!=null?e.end:SCENE_END;
  function soonUp(kind){ const e=S.fx, A=S.aw; if(!e||!e.scene||S.ret||S.knee||!SCENES_ON()||!(window.PARTY&&PARTY.on)||S.t-e.t0>.3) return; const still=(r,d)=>window.MOVES&&MOVES.stillAt&&MOVES.on&&e.v?MOVES.stillAt(e.v,r):d;
    if(e.a&&(e.flex||(S.result.head==='Strip sack'&&e.a.side==='d'))) e.upA=still('A',.62); if((A&&A.c===e.b&&A.first&&!A.help)||(kind==='td'&&e.b===(S.carrier||S.ball.holder))) e.end=Math.max(still('',.8),e.upA||0);
    /* (12-30) THE MAN WHO MADE THE TACKLE IS UP FIRST (KNOB upFirst: how many of them). Out of a plain tackle he pushes himself up as soon as his own fall is over, while the runner still lies there; the two of them lay still until 1.3 s and rose together. The same drawings of his, a little sooner and quicker.
       Not off a big hit or out of a pile of three, not when the ball came loose, not when either of them has something to show or the runner is helped up, and not where he is still falling when the runner is already on his way up.
       Only where he is free to go: at the runner's feet (ankle), or lying on him and nearer to us (fwd, front). Slung down backwards (drag) the runner sits in his lap, so he can't be the first one up; and further from us than the man under him he would jump behind him as the drawing lets go of him.
       And only when he is up by 1.3 s: there the film of the play stops and stands still for most of a second (it goes by the clock on the wall, so a callout's slow motion makes it shorter), and he would hang there half way up. uf travels with the scene as upA does */
    const n=KNOB('upFirst',.9), w=e.d8, by=SCENE_END-.45-1.5*Math.max(0,(S.slow||0)-S.t), z=e.upA==null&&e.end==null&&(e.v==='ankle'||(e.v==='fwd'&&(w<1||w>3))||(e.v==='front'&&w<5))?still('A',9):9; if(n>0&&z+.05<=by&&/^(gain|loss)$/.test(kind)&&!e.c2&&e.kind!=='hit'&&e.a.side==='d'&&e.b===(S.carrier||S.ball.holder)&&!(A&&A.help)&&S.result.head!=='Fumble'&&!(S.down===4&&S.result.yards<S.togo)&&xMix(e.ax,e.ay,e.a.num,e.t0)<n){ e.upA=Math.min(by,z+.05+.15*xMix(e.ay,e.ax,e.b.num)); e.uf=1; } }
  function runFx(dt){ const e=S.fx; if(!e) return; const t=S.t-e.t0, a=e.a, b=e.b, d=e.dir;
    if(!e.scene){ a.facing=FACE[dir4(b.x-a.x,b.y-a.y)]; if(t<.02) b.facing=a.facing; }
    if(e.scene){ const sc=SCENES[e.kind];
      if(t<endOf(e,1)){ a.state='down'; a.ff=1; } else if(e.uf&&!a.awm){ a.state='stance'; a.facing='down'; } if(t<endOf(e)){ b.state='down'; b.ff=1; }
      if(t>=Math.min(sc.len,Math.min(endOf(e,1),endOf(e))-.1)&&!e.placed){   /* (12-30) a tenth before anybody is let go of: a film has their spots fifteen times a second and slides from one to the next, so he slid up to three yards in it as he got up */ e.placed=1; sceneSpot(b,e.ax,e.ay,e.sdir,sceneAt(sc.B.k,sc.len)[11],0); sceneSpot(a,e.ax,e.ay,e.sdir,sceneAt(sc.A.k,sc.len)[11],1); if(e.v&&window.MOVES) MOVES.place(e,{K,SC,S}); } }
    else
    if(e.kind==='sling'||e.kind==='drag'){}
    else if(e.kind==='wrap'){ a.state=t<.32?'wrap':'down'; a.ff=0; b.state=t<.42?'fallF':'down'; b.ff=Math.min(2,Math.floor(t/.13));
      if(t<.42){ b.x+=d*dt*1.4; } a.x=b.x-d*(t<.32?.55:.4); a.y=b.y+.05; }
    else if(e.kind==='hit'){ b.facing=a.x>b.x?'right':'left'; a.facing=b.facing==='right'?'left':'right';
      a.state=t<.4?'block':'stance'; a.ff=Math.floor(t/.1);
      b.state=t<.36?'fallB':'downB'; b.ff=Math.min(2,Math.floor(t/.12)); if(t<.36){ b.y-=dt*2.4; b.x-=(a.x>b.x?1:-1)*dt*1.2; } }
    else { a.state=t<.3?'dive':'down'; a.ff=0; if(t<.3){ a.x+=(b.x-d*.8-a.x)*Math.min(1,dt*10); a.y+=(b.y-.2-a.y)*Math.min(1,dt*10); }
      b.state=t<.12?'run':t<.48?'fallF':'down'; b.ff=Math.min(2,Math.floor((t-.12)/.12)); if(t<.48){ b.x+=d*dt*2; b.y+=dt*1.5; } }
    if(e.scene){}
    else if(e.kind==='drag'){ a.state=t<.45?'drag':'down'; a.ff=0; b.state=t<.4?'fallB':'downB'; b.ff=Math.min(2,Math.floor(t/.13)); if(t<.4) b.x-=d*dt*1.1; a.x=b.x-d*(t<.45?.7:.9); a.y=b.y-.1; }
    else if(e.kind==='sling'){ a.state=t<.5?'wrap':'down'; a.ff=0; a.x=b.x-d*.5;
      if(t<.45){ b.state='run'; b.ph+=dt*20; b.facing=['right','down','left','up','right'][Math.min(4,Math.floor(t/.09))]; } else { b.state='down'; b.facing=a.facing; } }
    if(e.c2){ const g=e.c2; g.facing=FACE[dir4(b.x-g.x,b.y-g.y)]; if(t<.32){ g.state='dive'; g.x+=(b.x-g.x)*Math.min(1,dt*8); g.y+=(b.y+.25-g.y)*Math.min(1,dt*8); } else g.state='down'; }
    if(t>1.3&&t<1.6){ if(!e.cele&&!e.uf) a.state='kneel'; if(!(b.awm&&e.end!=null)) b.state='kneel'; if(e.c2) e.c2.state='kneel'; }
    else if(t>=1.6){ if(!e.cele){ a.state='stance'; a.facing='down'; } if(!b.awm){ b.state='stance'; b.facing='up'; } b.lift=0; if(e.c2){ e.c2.state='stance'; e.c2.facing='down'; } }
    if(e.flex&&t>(e.scene?endOf(e,1):.85)){ if(!e.cele){ e.cele=1; celebrateD(a); } a.state=a.celeState; a.facing='down'; a.fxd=false; }   /* the man who made it gets up and lets them know */
    if(t>2.4) S.fx=null; }
  /* a receiver's catch radius, and where he will be after a throw of this power gets to him */
  const catchR=r=>KNOB('reachB',1.375)+A(r,HANDS[r.pos]??2)*.7;
  function routeAt(p,t){ const v=p.vmax; let left=Math.max(0,t-.05-(p.rdelay||0))*v, x=p.x0, y=p.y0, px=x, py=y; for(const [rx,ry] of p.route){ const tx=p.x0+rx, ty=p.y0+ry, seg=Math.hypot(tx-x,ty-y); if(left<=seg){ const f=left/seg, [qx,qy]=inb(x+(tx-x)*f,y+(ty-y)*f); return {x:qx,y:qy}; } left-=seg; px=x; py=y; x=tx; y=ty; } const [qx,qy]=p.settle?inb(x,y):routeTail(px,py,x,y,left); return {x:qx,y:qy}; }
  const ARMT=arm=>1.32-arm*.6+(arm-.5)*.6*(1-KNOB('armK',0.7));   /* (12-22, even ratings) how long the ball is in the air by his Arm: the same for a 77, the gap between a weak arm and a cannon 30% smaller */
  /* (12-22) A MAN WHO BLOCKS FIRST, THEN GOES (TE delay, Check release) runs behind his route's clock, and a throw led by the clock came down 3 to 5 yards past him.
     How far behind it he is, in seconds (0 for everyone else), and where he'll be, going from there */
  const behindBy=r=>{ const C=PLAYS[S.call].chk; if(!C||r.pos!==C.who||!r.route||S.carrier) return 0; const off=u=>{ const q=routeAt(r,S.t-u); return Math.hypot(q.x-r.x,q.y-r.y); }; let b=0,bd=99;
    for(let u=0;u<=1.4;u+=.05){ const d=off(u); if(d<bd-.02){ bd=d; b=u; } } for(let u=Math.max(0,b-.05),e=b+.05;u<=e;u+=.01){ const d=off(u); if(d<bd){ bd=d; b=u; } } return b||.001; };
  const goFrom=(r,u,t)=>{ const q0=routeAt(r,S.t-u), q1=routeAt(r,S.t-u+t), go=clamp((Math.hypot(r.vx||0,r.vy||0)+t*4)/r.vmax,0,1); return {x:r.x+(q1.x-q0.x)*go,y:r.y+(q1.y-q0.y)*go}; };
  function leadOf(r,power,k){ const QB=S.QB, late=behindBy(r), arm=A(QB,0), iv=power>.7?.06:power<.3?.13:.1, fl=d=>(.22+d*.03)*(1.45-.8*power)*ARMT(arm)*(k||1)+iv;
    let t=fl(Math.hypot(r.x-QB.x,r.y-QB.y)), q=null;
    for(let i=0;i<2;i++){ const ahead=r.route?routeAt(r,S.t+t):r, lag={x:ahead.x-(ahead.x-r.x)*.08,y:ahead.y-(ahead.y-r.y)*.08}; q=r.route&&!S.carrier&&!r.drill?(late?goFrom(r,late,t):lag):{x:r.x+r.vx*t,y:r.y+r.vy*t}; t=fl(Math.hypot(q.x-QB.x,q.y-QB.y)); }
    /* (try-out kEdge) near the sideline, with a man on him, his ring moves out to the chalk, away from that man; alone he runs on as anybody does */
    if(r.pos==='WR'){ const kE=kU(r,'kEdge'); if(kE){ const sd=Math.sign(q.x-FC), in_=SIDE-1.2-Math.abs(q.x-FC); if(in_<KNOB('edIn',3.4)&&q.y>2) q={x:q.x+sd*kE*KNOB('edOut',1.6)*clamp((KNOB('edIn',3.4)-in_)/2,0,1)*S.P.reduce((m,d)=>d.side==='d'&&!d.down?Math.max(m,clamp((3.2-Math.hypot(d.x-r.x,d.y-r.y))/1.2,0,1)):m,0),y:q.y}; } }
    return q; }
  function throwTo(px,py,power,want){   /* want: the man you threw to (let go in his ring, the RPO man), if any */
    if(S.phase!=='live'||S.ball.holder!==S.QB||(S.runCall&&!S.rpoPull)) return; if(power==null) power=.5;
    /* HE HAS TO HAVE THE BALL FIRST (user 11-25: throws were going out before the QB had dropped): the snap gets to him and he
       sets his feet, .55 s in the gun, .65 in the pistol, .8 under centre, before anything comes out. Tap sooner and he throws
       the moment he's set, to the same man if you aimed at one. */
    if(S.t<(S.setT||0)){ const at=toY(px,py), r=S.rec.filter(q=>q.route&&!q.down).map(q=>{ const l=leadOf(q,power); return [q,Math.hypot(l.x-at.x,(l.y-at.y)*1.4)]; }).sort((a,b)=>a[1]-b[1])[0];
      S.qThrow={px,py,power,r:want&&!want.down?want:r&&r[1]<catchR(r[0])+1.2?r[0]:null}; return; }
    const QB=S.QB, aim=toY(px,py), d=Math.hypot(aim.x-QB.x,aim.y-QB.y);
    const rush=Math.min(...S.P.filter(p=>p.side==='d'&&(p.shed||!p.blocked)).map(p=>dist(p,QB)),99);
    /* accuracy sets how far a throw strays; arm keeps long ones on line and gets them there sooner; pressure costs less the better he escapes */
    const arm=A(QB,0), acc=A(QB,1), zone=1.9*((1.5-acc*1.4+(acc-.682)*1.4*(1-(acc<.682?KNOB('accLo',0.35):KNOB('accHi',0.5))))*(.3+d/20)+(1-arm)*Math.max(0,d-18)/18*.9)+(rush<2.5?1.1*KNOB('pressK',1)*(1-KNOB('pressEsc',0)*A(QB,3)):0)*(S.qbClean&&S.t<S.qbClean?0:1);   /* QB RATINGS. Arm: how fast it gets there (scaling what the zip meter asks for). Accuracy: how far it lands from where you tapped, further on a long throw. Escape: slipping a rusher. Legs: scrambling. */
    /* THE LANDING ZONE: a circle around where he aimed, as big as his accuracy (and, deep, his arm) and a rusher in his face
       make it; the ball is as likely to come down anywhere in it as anywhere else. A great QB's circle is a dot. */
    S.tgt=want&&!want.down?want:S.rec.filter(r=>!r.down&&!r.climb&&!['wall','stalk','block','lead','protect'].includes(r.role)).sort((a,b)=>Math.hypot(a.x-aim.x,a.y-aim.y)-Math.hypot(b.x-aim.x,b.y-aim.y))[0]||null;   /* (12-14: the user zipped balls behind receivers and nobody reacted) the man it is thrown to is the one whose ring you let go in; a ball to open grass goes to the nearest man who can go for it, never a blocker. Before, it was whoever stood nearest the spot: on a lead throw someone else 15-25% of the time, sometimes the back staying in to block */
    /* (12-11, user) ROCKET (arm 90+): a zip only; it gets there in about six tenths of the time, on fire. LASER (accuracy
       90+): it lands exactly where he aimed and follows his man (up to 2.5 yds); if his man can reach it, he catches it, every
       time (user 12-11: that adds, so it is 3% at 90 to 7.5% at 99). A Rocket is one throw in 25 at 90 to one in 10 at 99, only on a ball thrown to a man (at his lead): a rocket is led again
       for its quicker flight, so it still meets him where he will be (user: "make sure that doesn't mess with the intended
       target or outcome of the pass"). The two together never more than SPEC_CAP */
    const tg=S.tgt, onMan=!!tg&&Array.isArray(tg.route)&&(()=>{ const l=leadOf(tg,power); return Math.hypot(l.x-aim.x,l.y-aim.y)<1.2; })();
    const pR=onMan&&power>.66?specP(QB,'arm',.04,.1):0, pL=onMan?specP(QB,'acc',.03,.075):0, kS=Math.min(1,SPEC_CAP/Math.max(pR+pL,1e-9)), qS=Math.random();   /* the two together never more than SPEC_CAP of the throw */
    const rocket=qS<pR*kS, laser=!rocket&&qS<(pR+pL)*kS, RK=.62, aim2=rocket?leadOf(tg,power,RK):aim, d2=Math.hypot(aim2.x-QB.x,aim2.y-QB.y);
    const za=Math.random()*Math.PI*2, zr=laser?0:zone*Math.sqrt(Math.random()), to={x:aim2.x+Math.cos(za)*zr, y:aim2.y+Math.sin(za)*zr};
    /* how he throws it: a bullet comes out quick, a lob with a long wind-up, on the move from the side, a jump pass with a man in his face, or his standard throw */
    const moving=Math.hypot(QB.vx,QB.vy)>2.2, style=rush<1.6?'jump':moving?'run':power>.7?'quick':power<.3?'lob':'standard', iv={quick:.06,lob:.13,run:.08,jump:.09,standard:.1}[style];
    /* a lob hangs: half again as long in the air and high enough to clear the men underneath; a bullet gets there in two thirds of the time, flat */
    const dur=(.22+d2*.03)*(1.45-.8*power)*ARMT(arm)*(rocket?RK:1), arcT=Math.max(.8,d2*(.34-.28*power)), arc=arcT*(rocket?.6:laser?.3:1);   /* a Rocket flies flatter and a Laser flatter still, to look it; the hands at the line still go by the plain arc (arcT), so neither is batted down more */
    /* (user 12-13) THE NEAREST MAN PLAYS THE BALL: the free defender closest to where it will land, if he is within 5 yds, breaks on it at once */
    const nearI=(()=>{ let bi=-1, bd=5; S.P.forEach((p,i)=>{ if(p.side!=='d'||p.pos==='DL'||p.down||(p.lockedBy&&dist(p,p.lockedBy)<1.6)) return; const dd=dist(p,to); if(dd<bd){ bd=dd; bi=i; } }); return bi; })();
    S.ball.air={from:{x:QB.x,y:QB.y},to,aim:aim2,t0:S.t+iv,dur,d:d2,arc,arcT,power,rocket,laser,tgt:laser?tg:null,nearI}; S.ball.holder=null; S.thrown=true;
    if(rocket){ pop('Rocket',SPEC_COL,QB,0,true); burst(QB.x,QB.y,10,{cols:['#FFE08A','#FFB020','#E8471C'],sp:3,vz:1,z:1.4,g:2,life:.35,s:3}); } if(laser) pop('Laser',SPEC_COL,QB,.2,true);
    QB.state='throw'; QB.throw0=S.t; QB.throwIv=iv; QB.throwStyle=style; QB.until=S.t+iv*4; if(window.PARTY) PARTY.throwPick(QB,{t:S.t,style,power,d,rush,aim:aim2}); if(style==='run') QB.facing=QB.vx>=0?'right':'left'; buttons(); hint('');
    hitArm(QB,iv);
  }
  /* A PASS PLAY BETWEEN TWO MEN, acted out together (the contested catch, Mossed, the swat, the undercut pick): both are
     held to the scene while it runs, moved where it puts them, then let go. A catch is his before anyone can hit him. */
  /* It starts at the catch: the real throw has already put the ball in his hands, so nothing comes in from an angle the
     throw didn't. A scene can be one man alone (the edge catches). */
  function passScene(kind,a,b,face){ const sc=SCENES[kind], v=Math.hypot(b.vx,b.vy), sd=face||(v>.5?dir4(b.vx,b.vy):'up'), si=q=>q.si!=null?q.si:((q.num||0)*7)%SKIN.length, c0=sc.catchT||0;
    S.ps={kind,a,b,t0:S.t-c0,c0,fr:[a?[a.x,a.y,high(a)]:null,[b.x,b.y,high(b)]],ax:b.x,ay:b.y,sdir:sd,len:sc.len,who:{A:a?{k:kitOf(a),si:si(a)}:null,B:{k:kitOf(b),si:si(b)}}};
    b.seqd=b.fxd=true; b.facing=FACE[sd]; if(a){ a.seqd=a.fxd=true; a.facing=sc.A.face>0?b.facing:OPP[b.facing]; }
    S.secure=Math.max(S.secure||0,S.t+sc.len-c0);
    { const e0=sceneAt(sc.B.k,c0), e1=sceneAt(sc.B.k,sc.len), o0={}, o1={}; sceneSpot(o0,0,0,sd,e0[11],0); sceneSpot(o1,0,0,sd,e1[11],0); fieldPace(S.ps,b,o1.x-o0.x,o1.y-o0.y,sc.len-c0); } }   /* the field slows with the catch (fieldPace) */
  function runPs(){ const q=S.ps, t=S.t-q.t0, sc=SCENES[q.kind]; specFx(q,q.kind,t,1);
    sceneSpot(q.b,q.ax,q.ay,q.sdir,sceneAt(sc.B.k,Math.min(t,sc.len))[11],0); if(q.a) sceneSpot(q.a,q.ax,q.ay,q.sdir,sceneAt(sc.A.k,Math.min(t,sc.len))[11],1);
    if(t<sc.len){ if(q.fvx!=null){ q.b.vx=q.fvx; q.b.vy=q.fvy; } return; } S.ps=null;
    /* let go: whoever the scene left on the ground stays down a moment; the man with the ball runs on the way it was going */
    [['A',q.a],['B',q.b]].filter(x=>x[1]).forEach(([role,p])=>{ p.seqd=p.fxd=false; const e=sceneAt(sc[role].k,sc.len);
      if(e[1]<20){ p.state=e[2]>0?'down':'downB'; p.ff=1; p.down=true; p.missed=true; p.upAt=S.t+1.1; } else p.state=S.carrier===p&&S.phase==='live'?'run':'stance'; });
    const c=S.carrier; if(c&&(c===q.a||c===q.b)&&S.phase==='live'){ const ds=sceneDir(q.sdir), sp=c.vmax*.8;
      if(q.sdir==='up'||q.sdir==='down'){ c.vx=0; c.vy=ds*sp; } else { c.vx=ds*sp; c.vy=0; } c.facing=FACE[q.sdir]; if(sc.burst&&c===q.b) c.burst=S.t+sc.burst; } }   /* (12-11) boxed out or ripped away: he bursts off the man he put down */
  /* he goes for it: hands up for a high one, low for a short one, stretched out if it's away from him */
  const bobP=(r,zip)=>{ const i=HANDS[r&&r.pos]??2, v=r&&r.a&&r.a[i]!=null?r.a[i]:(r&&r.r)||80, wet=!!(S.home&&(S.home.rain||S.home.snow)); return clamp((80-v)/25,0,1)*(wet?.42:.28)*(zip?1.4:1)*KNOB('bobK',1); };
  function reachFor(r,to){ const off=dist(r,to); r.state=off>.7?'reach':to.y<r.y-.2?'catchLow':'catch'; r.reachL=to.x<r.x; r.until=S.t+.4; r.ph=0; if(window.PARTY) PARTY.missed(S,r); }
  /* it comes off the hands and falls a step or two away */
  /* a man already in the air keeps the jump he has; how high he is now, for the scene he goes into */
  const hop=p=>{ if(p.state!=='leap'||!(S.t-p.leap0<.3)) p.leap0=S.t; }, high=p=>p.state==='leap'?Math.round(Math.max(0,Math.sin(Math.PI*clamp((S.t-p.leap0-.06)/.32,0,1)))*(p.leapH||16)):0;
  function deflect(to,later){ S.loose={x0:to.x,y0:to.y,to:{x:to.x+(Math.random()-.5)*2.4,y:to.y-.6-Math.random()*1.4},t0:S.t+(later||0),h0:later?124:60}; if(later) S.loose.up=S.t; }   /* it falls from the hands that hit it; up: still up there from then on */
  function arrive(a){
    /* a zip is a line drive: nobody goes up for it, it's taken at the chest or knocked down */
    const zip=(a.power||0)>.66, up=st=>zip&&st==='leap'?'reach':st;
    const to=a.to, off=S.rec.filter(r=>!r.down&&!['wall','stalk','block','lead','protect'].includes(r.role)).map(r=>[r,dist(r,to)]).sort((x,y)=>x[1]-y[1])[0], defs=S.P.filter(p=>p.side==='d'&&!p.down&&p.pos!=='DL').map(p=>[p,dist(p,to)]).sort((x,y)=>x[1]-y[1]), def=defs[0], d2=defs[1]?defs[1][1]:99;
    const hip=!!(def&&off&&def[0].olev&&def[0].press&&def[0].man===off[0]&&(off[0].leg||0)<1&&!off[0].burst);   /* (12-09) the RPO slant's pressing corner, on the hip up the stem */
    /* (try-out kEdge) leaning out over the sideline he reaches a ball up to a yard and a half further that way */
    const edK=off&&off[0].pos==='WR'?kU(off[0],'kEdge'):0, edS=edK?Math.sign(to.x-FC):0, edge=edK>0&&Math.abs(to.x-FC)>SIDE-2.2&&(to.x-off[0].x)*edS>0, edOd=edge?Math.hypot(Math.max(0,Math.abs(to.x-off[0].x)-edK*1.6),to.y-off[0].y):0;
    const od=off?(hip?Math.max(off[1],0.45):edge?Math.min(off[1],edOd):off[1]):99, dd=def?(hip?Math.min(def[1],0.35):def[1]):99;
    const rh=off?A(off[0],HANDS[off[0].pos]??2):.5, R=KNOB('reachB',1.375)+rh*.7;   /* (12-11, user: "catch radius should only apply to hands") how far he can reach for it, 1.475 to 2.175 yds; his speed plays no part */
    /* THE BALL COMES DOWN: one roll between the receiver and the nearest defender, by who is nearer the spot and who is
       better at the ball, not who got there first. The receiver can reach 1.475-2.175 yds (his hands), a defender 1.25-1.6 (his
       ball hawk). Both in reach is a jump ball: at the same spot two 99s give the receiver about 55%, the defender a pick
       about 13%, the rest knocked away. Each yard nearer the spot is worth a lot. */
    const d=def&&def[0], hw=d?Df(d,hawkOf(d)):0, Rd=1.25+hw*.35,   /* (user 12-13) reach 1.25 + hawk (was 1.0): a man a step off contests it */ rIn=!!off&&od<=R+.3, dIn=!!d&&dd<=Rd, dd2=defs[1]&&defs[1][0], hw2=dd2?Df(dd2,hawkOf(dd2)):0;
    if(!rIn&&!dIn) return end('Incomplete','Nobody near it.','inc',0,to);
    const r=off?off[0]:null, hands=r?(KNOB('handsB',.9)+A(r,HANDS[r.pos]??2)*KNOB('handsSl',.085))*(S.home&&S.home.rain?.965:1):0, ct=r?(/* a tight end wins a ball in traffic with his Hands, half as much as they count when he is alone (teTraf): in full they were worth more than his other three together. (12-24, Bryan: good tight ends win more of them again) Over 77 they count for more (teTop), so the best hands win a lob the way the best receiver does; under 77 nothing changes, or the ones with poor hands would lose more */ r.pos==='TE'&&TE_AFTER?.5+(A(r,1)-.5)*(A(r,1)>.5?KNOB('teTop',.6):KNOB('teTraf',.5)):CONT[r.pos]!=null?A(r,CONT[r.pos]):r.pos==='RB'&&r.a?RB_JUMP:rh):0,   /* (12-10) no back wins a jump ball: every one plays it like a 60 */ dbl=dIn&&d2<1.6;
    /* (12-11, user: contested was "half priced") A WR's or TE's contested skill owns every ball a defender can reach: it
       wins the jump ball and holds on through the hit; hands own the open ones, the reach and the drops (Madden's catch in
       traffic and spectacular catch in one). A bullet into coverage is taken at the chest, a hands catch. A lob is a true
       jump ball: the better man at the ball counts for more, both ways. A back plays them as before, hands and his 60 jump
       ball averaged. */
    const hasC=!!r&&CONT[r.pos]!=null, lob=(a.power||0)<.34, cs=hasC?(zip?rh+(ct-rh)*KNOB('contZip',0.65):ct):(rh+ct)/2, jK=(hasC&&lob?1.6:1.2)*KNOB('contK',1.75), handsC=hasC&&dIn?(.985-KNOB('holdK',.3)*(1-cs)**2)*(S.home&&S.home.rain?.965:1):hands;
    /* (12-21, user on contested: "Definitely shocking ... how do we fix that?") CONTESTED COUNTS MORE, both ways: the jump
       ball's skill term is 1.75 times what it was (a 50-50 ball against an 86 ball hawk: a 99 wins about 70% and a 65 about
       30%, from 64% and 42%), and holding on through the contact runs .985 at 99, .955 at 85 (as before) and .81 at 65 (was
       .92). Equal men are as even as ever. A tight end against a defensive back is the bigger man: his contested plays .12
       higher there (about five points), never against a backer */
    const csW=cs+(r&&r.pos==='TE'&&d&&(d.pos==='CB'||d.pos==='S')?KNOB('teBig',.12):0);
    /* (12-22, user: "we can look into tight end contested") THE BETTER MAN GETS HIS BODY IN THE WAY: a tight end over 77 Contested (his Hands since 12-23, TE_AFTER) wins more of the ones both can reach, but only
       by how much he is better at the ball than the man on him, so two equals are as even as ever. Never against two (11-19: two men on him should win most), and on a hard throw his Hands count too */
    const bodyUp=hasC&&d&&r.pos==='TE'&&ct>.5?KNOB('teBody',1.5)*clamp((ct-.5)*8,0,1)*(dbl?0:1)*clamp((cs-.5)*2,0,1)*clamp((cs-hw)/.25,0,1):0;
    /* (12-23) A BACK PUTS HIS BODY BETWEEN THE BALL AND THE MAN: on a throw under ten yards both can reach, a back over 77 Receiving wins more of them, by how much better his hands are than the man
       is at the ball (rbBody at 99 on an 86). Nothing against an equal, never against two, and not on a ball down the field: no back wins a jump ball (12-10) */
    const bodyRB=r&&r.pos==='RB'&&r.a&&d&&!dbl&&to.y<10?KNOB('rbBody',1)*clamp((rh-.5)*2,0,1)*clamp((rh-hw)/.25,0,1):0;
    const w=!dIn?1:!rIn?0:1/(1+Math.exp(-(KNOB('jumpB',.24)+bodyUp+bodyRB+3*(dd-od)+(dbl&&KNOB('dblOld',1)?(hasC&&lob?1.6:1.2):jK)*(csW-hw)-(dbl?2.25+.5*hw2:0))));
    const hkB=dIn&&kStyle()==='hawks'&&(d.pos==='CB'||d.pos==='S');   /* (try-out kChar) ball hawks go for the ball, not the man: more of them are picked, and one caught in front of him leaves him on the grass */
    const hwP=dbl?Math.max(hw,hw2):hw, pickP=dIn?.4*(1-w)*((rIn?.08+.22*hwP:.2+.35*hwP)+(dbl?.1:0))*(1-.3*dd/Rd)*(S.home&&S.home.rain?.8:1)*(d.role==='zone'&&to.y<10?.5:1)*(hkB?KNOB('hkPick',1.5):1):0;   /* an underneath man jumping a short throw mostly knocks it down */   /* in the rain a defender holds on less, too: more of them are knocked away */
    const contested=dIn, diving=rIn&&od>R*.8, reach=od>R*.8?.6:clamp(1-(od/R)**2*.6,.6,1);
   /* a ball he has to stretch past a yard for is harder to hold, the further the harder */
    /* (12-21) HARD THROWS AND BAD THROWS NEED HANDS: a bullet to a man in the open is held 5.5% less often at 65 hands (the
       same at 85, more at 99 up to the cap); a ball behind him, against the way he's running, up to 23% less at 65 and 16%
       more at 99. Both even at 85 */
    const rsp=r?Math.hypot(r.vx,r.vy):0, ralong=r&&rsp>2?((to.x-r.x)*r.vx+(to.y-r.y)*r.vy)/rsp:0, rbeh=clamp((-ralong-.3)/1.2,0,1);
    const zipH=zip&&!dIn?1+(rh-.682)*KNOB('zipH',.12):1, behK=1+rbeh*(rh-.682)*KNOB('behH',.5); if(window.LAB&&rbeh>0) LAB.behN=(LAB.behN||0)+1;
    const roll=Math.random(), pC=rIn?w*clamp(handsC*reach*zipH*behK,.05,.985):0;
    const laser=!!a.laser&&rIn&&!!r&&r===a.tgt;   /* (12-11, user) a Laser his man can reach is caught, every time: no drop, no pick, no big hit (the one spectacular that adds, so it tops out at 7.5%) */
    if(!laser&&roll>=pC&&roll<pC+pickP){ d.state=up('leap'); d.leap0=S.t; d.until=S.t+.38; d.x=to.x; d.y=to.y; S.ball.holder=d; S.picker=d;
      const k=dd>.7?'dive':d.y<to.y-.2||(zip&&Math.random()<.6)?'catchLow':Math.random()<(zip?1:.3)?'oneHand':'leap';
      d.state=k==='leap'?'leap':k; d.until=S.t+.35; if(k==='dive') dive(d,to); d.leapH=k==='leap'?18:0; if(window.PARTY) PARTY.caught(S,d,true);
      /* the undercut: he jumps the route in front of the receiver; the high point: he wins it at the top over him */
      if(off&&od<1.4&&k==='catchLow') passScene('pick',d,off[0]); else if(off&&od<1.3&&k==='leap') passScene('contest',off[0],d);
      pop({dive:'Diving pick',catchLow:'Undercut',oneHand:'One-hand pick',leap:'Picked off'}[k],'#D9325E',d); return end('Intercepted',(d.name||'#'+d.num)+(rIn?' won it in the air.':' was the only one who could get to it.'),'to',0,to); }
    if(!rIn){ if(dd>.6&&Math.random()<.5){ dive(d,to); pop('Pass breakup','#D9325E',d); if(off&&od<R+.6) reachFor(off[0],to); deflect(to); }
      else { pop('Swatted','#D9325E',d); if(off&&od<Math.min(R,1.6)){ passScene('swat',d,off[0]); deflect(to,.2); } else deflect(to); }
      return end('Broken up',(d.name||'#'+d.num)+' got a hand on it.','inc',0,to); }
    /* both go up for it when it's contested */
    if(contested){ hop(d); d.state=up('leap'); d.until=S.t+.38; }
    const caught=roll<pC||laser, inHands=!caught&&roll>=w*handsC;
    /* the contested win he makes his own (below: Mossed, Boxed out, Ripped away), rolled here. (12-11) SNATCHED IT: a share
       of a 90+ contested man's own wins, never more than SPEC_CAP of the throw; like the others it leaves the man on the
       grass, so nothing after the catch changes either */
    const winP=.75*clamp((ct-.3)/.7,0,1)**1.3, win=caught&&contested&&!diving&&!!d&&!zip&&hasC&&Math.random()<winP;
    const snatch=win&&Math.random()<Math.min(specP(r,'cont',.15,.4),SPEC_CAP/Math.max(pC*winP,.01));
    if(dbl&&caught&&!snatch) pop('Through two','#4C9EFF',r);
    /* caught past the end line or over the sideline: he had it, but he was out */
    if(caught&&edge&&Math.abs(to.x-FC)>SIDE-1.2) kN('kEdgeN');
    if(caught&&(Math.abs(to.x-FC)>SIDE+(edge?edK*1.1:0)||to.y>S.goal+10)){ reachFor(r,to); pop('Out of bounds','#F0CE26',r); return end('Incomplete',(r.name||'#'+r.num)+' had it, but out of bounds.','inc',0,to); }
    /* a diving catch by a 90+ pair of hands (or a Full extension) with nobody close: he pulls it in, is straight back up and
       running (the play goes on). With a man close it ends where he lands, as any diving catch does */
    /* (12-11) FULL EXTENSION: a share of a 90+ pair of hands' diving catches, never more than SPEC_CAP of the throw */
    const fxS=caught&&diving&&Math.random()<Math.min(specP(r,'hands',.2,.5),SPEC_CAP/Math.max(pC,.01)), fxFree=fxS&&!defs.some(q=>q[1]<2.5);
    if(fxFree){ S.caught=true; S.catcher=r; r.cy=to.y; S.ball.holder=r; S.carrier=r; r.path=null; r.route=null; hint('Tap left or right of him to cut');
      const sd=dir4(to.x-r.x,to.y-r.y), ds=sceneDir(sd), v=sd==='up'||sd==='down', hy=SPEC_HAND*SC/K; r.x=to.x-(v?0:ds*hy); r.y=to.y-(v?ds*hy*DK:0);
      passScene('xDive',null,r,sd); pop('Full extension',SPEC_COL,r,SCENES.xDive.len,true);
      if(to.y>=S.goal) return end('Touchdown',(r.name||'#'+r.num)+' lays out one-handed for it in the end zone.','td',S.goal);
      return; }
    if(caught&&diving){ S.caught=true; S.catcher=r; pop(fxS?'Full extension':'Diving catch',fxS?SPEC_COL:'#4C9EFF',r,fxS?.9:undefined,fxS); { const ux=to.x-r.x, uy=to.y-r.y, ul=Math.hypot(ux,uy)||1; r.x=to.x-ux/ul*.6; r.y=to.y-uy/ul*.6; dive(r,{x:r.x+ux,y:r.y+uy}); } r.until=S.t+.25; S.ball.holder=r;
      const y=Math.round(to.y), td=to.y>=S.goal; return end(td?'Touchdown':'Diving catch',(r.name||'#'+r.num)+' lays out for it'+(td?' in the end zone.':', '+Math.min(y,S.goal-1)+' yards.'),td?'td':'gain',td?S.goal:y); }
    if(caught){ const behind=to.y<r.y-.35&&(r.vy||0)>1.5, wet=!!(S.home&&(S.home.rain||S.home.snow)); S.caught=true; S.catcher=r; r.cy=to.y; r.x=to.x; r.y=to.y; S.ball.holder=r; S.carrier=r; r.path=null; r.route=null; hint('Tap left or right of him to cut'); startConvoy(r);
      /* a short one in coverage: he snaps it straight into a tight, secure carry and keeps running, the better his hands the more often */
      const atLine=to.y>=S.goal+10-1.8, atSide=Math.abs(to.x-FC)>SIDE-2.4;
      if(atLine&&to.y>=S.goal){ passScene('toeDrag',null,r,dir4(r.vx||0,Math.max(.1,r.vy||1))); pop('Toe drag','#4C9EFF',r); }
      else if(atSide){ passScene('sideTap',null,r,to.x>FC?1:-1); pop('Toe tap','#4C9EFF',r); }
      else if(snatch&&d){ passScene('xSnatch',d,r); pop('Snatched it',SPEC_COL,r,SCENES.xSnatch.len,true); }
      /* (12-11, user) A CONTESTED WIN HE MAKES HIS OWN, the more often the better his contested skill: none below about 70,
         one in five at 80, half at 90, three in four at 99. On a high one he can climb over the man (Mossed); or he boxes
         him out and throws him off (Boxed out), or rips it out of his hands (Ripped away). The defender ends on the grass,
         and boxed out or ripped away the receiver bursts off. A plain contested catch leaves the man on him for the tackle.
         Not on a bullet, which is taken at the chest. */
      else if(win){ const hi=a.d>=12||lob, q=Math.random(), k=hi&&q<.45?'mossed':q<(hi?.72:.55)?'boxout':'rip';
        passScene(k,d,r,k==='mossed'?null:d.y>r.y+.5?(r.x>=d.x?1:-1):'up'); pop({mossed:'Mossed',boxout:'Boxed out',rip:'Ripped away'}[k],'#4C9EFF',r); }   /* boxed out or ripped away, he comes down turned upfield with the man behind him and bursts off; if the man is upfield of him he spins off to the side away from him. Never back toward the line, into the next man */
      /* (12-21, user: bobbles "should still happen, if it's not raining, it should happen less ... the threshold for that should
         be much higher ... like an 80") A BOBBLE: any man under 80 hands juggles some of the ones he catches, the lower the more
         (dry 6% at 75, 17% at 65, 28% at 55; wet half as many again; a bullet 1.4 times), slowed while he gets it in */
      else if(!contested&&!laser&&Math.random()<bobP(r,zip)){ const tip=Math.random()<.5; S.bobble={r,t0:S.t,tip}; r.state=tip?'juggle':'catchLow'; r.until=S.t+.48; r.slow=S.t+.48; pop(tip?'Tipped to himself':'Bobbled','#F0CE26',r); if(window.LAB) LAB.bobN=(LAB.bobN||0)+1; }
      else if(d&&dd<1.9&&a.d<15&&!r.rose&&Math.random()<.3+rh*.5){ r.state='catch'; r.tuck=S.t; r.until=S.t+.3; }
      else if(contested&&d&&!zip){ passScene('contest',d,r); pop('Over the top','#4C9EFF',r); }
      else if(contested&&!zip){ hop(r); r.state='leap'; r.until=S.t+.38; }
      else if(contested){ r.state='cradle'; r.until=S.t+.28; }   /* a bullet into traffic: taken into the chest and wrapped up (12-08) */
      else if((od>R*.35&&Math.random()<.5)||(rbeh>.4&&rh>.8)){ r.state='oneHand'; r.until=S.t+.38; pop('One hand','#4C9EFF',r); }   /* (12-21) and a good pair of hands reaching back for one thrown behind him */
      else if(a.d>17){ r.state=behind?'backShoulder':'basket'; r.until=S.t+.3; }   /* over the shoulder, or turned back for one thrown behind him (12-08) */
      else if(a.d<8){ const sl=Math.random()<(wet?.35:.1); r.state=sl?'slide':'catchLow'; r.until=S.t+.28;    /* a short one, into the basket, or on his knees for it (more on a wet field) (12-08) */
        if(sl){ const sn=S.home&&S.home.snow, rn=S.home&&S.home.rain; burst(r.x,r.y,16,{cols:sn?['#ffffff','#e6eef5','#cfd9e3']:rn?['#d6e6f5','#a9c6df','#ffffff']:DUST,sp:2.4,vz:1.6,vx:(r.vx||0)*.5,life:.55}); } }
      else if(od>.6){ r.state=behind&&a.d>=10?'backShoulder':'reach'; r.until=S.t+.3; r.reachL=to.x<r.x; }     /* stretched out for it (or back for it) */
      else { r.state=zip?'cradle':'catch'; r.until=S.t+.25; }
      /* the catch is his first: no tackle lands until his hands have it in, and he's slowed while he secures it */
      if(window.PARTY) PARTY.caught(S,r,r.y>=S.goal); S.secure=Math.max(r.until||0,S.t+.24); r.slowK=r.slow>S.t?.6:.88; r.slow=Math.max(r.slow||0,S.secure);
      { const g=(r.pos==='RB'?Math.max(0,rh-.5):r.pos==='TE'&&TE_AFTER?Math.min(0,rh-.5)+Math.max(0,A(r,3)-.5):rh-.5)*KNOB('gathK',1); if(g){ r.slowK=clamp(r.slowK+g*.6,.35,1); r.slow=S.t+clamp(r.slow-S.t-g*.5,.05,.9); } }   /* (12-22, even ratings) good hands take it on the run, poor hands slow down to gather it; a 77 as before, and no back is worse off for poor hands (user 12-21) */
      if(r.y>=S.goal){ if(!r.seqd&&!r.fxd&&!S.ps&&Math.random()<.35){ r.state='tdFall'; r.until=S.t+1.25; }   /* (12-08) sometimes he falls back and sits there holding it up */
        return end('Touchdown',(r.name||'#'+r.num)+' catches it in the end zone.','td',S.goal); }
      /* (12-22, user: contested "that low") HE KEEPS HIS FEET: after a contested catch, a receiver or tight end over 77 Contested throws off the first man to hit him, from any side,
         this often: a tight end 45% at 99 and 16% at 85 against a 77 tackler (30% and 11% against a 99), a receiver half as often (his power is half his Contested, 12-12). Not with two men
         on him, and on a hard throw his Hands count too. Once a catch, and the next man can still get him. (12-23) With TE_AFTER on not the tight end: the first man to him goes by his After catch, after
         any catch (firstMan) */
      r.feet=contested&&hasC&&ct>.5&&!dbl&&(!win||atSide)&&Math.random()<KNOB('feetK',.45)*clamp((ct-.5)*8,0,1)*(r.pos==='WR'?KNOB('feetW',.5):TE_AFTER?0:1)*(cs-.5)*2*(1.4-.7*Df(d,'tkl'))?S.t+1.1:0;
      /* (12-22) any man within 2.4 yards of a catch past 3 yards tackled him on the spot, so a step of room was worth nothing (2 yards after the catch with a man 2 to 2.4 away,
         12 with him just past it). For a receiver over 77 Route whose man never reached the ball that distance shrinks, by .7 of a yard at 99, if he is the better man */
      /* (try-out kAfter) HE IS OFF THE MOMENT HE HAS IT: no slowing to gather it, the man a step away does not get him on the spot, and the first to reach him may miss */
      const kA=r.pos==='WR'?kU(r,'kAfter'):0, kHit=kA&&!dIn?KNOB('afHit',1)*kA:0;
      if(kA){ kN('kAfterN'); r.slowK=clamp(r.slowK+kA*.3,.35,1); r.slow=S.t+clamp(r.slow-S.t-kA*.2,.05,.9); if(!r.feet&&!dbl&&Math.random()<KNOB('afFirst',.34)*kA*(1.3-.6*(d?Df(d,'tkl'):.5))){ r.feet=S.t+1.7; r.feetK=1; } }
      const hitR=2.4-(r.pos==='WR'&&!dIn&&d?KNOB('rrHit',.5)*1.45*clamp((A(r,1)-.5)*2,0,1)*over(A(r,1),Df(d,'cov')):0)-kHit;
      if(!snatch&&!laser&&(Math.abs(to.x)<5.5||KNOB('hitWide',0))&&to.y>3&&d&&dd<hitR) S.bigHit={d,at:S.t+(contested?.34:.18),sk:contested&&hasC?cs:rh};   /* (12-11) a contested catch holds on through the hit by his contested skill */
      if(hkB&&!S.ps&&!d.seqd&&!d.down&&dd>.15&&Math.random()<KNOB('hkMiss',.3)){ S.bigHit=null; dive(d,to); d.missed=true; d.upAt=S.t+1.15; kN('kHawkMissN'); }
      return; }
    if(dbl) pop('Double covered','#D9325E',r);
    if(diving){ dive(r,to); if(inHands&&!dIn){ const ux=to.x-r.x, uy=to.y-r.y, ul=Math.hypot(ux,uy)||1; S.loose={x0:to.x,y0:to.y,to:{x:to.x+ux/ul*1.5,y:to.y+uy/ul*1.5},t0:S.t+.32,h0:12}; pop('Dropped','#F0CE26',r); } else pop('Just missed','#F0CE26',r); }
    else if(!dIn&&!inHands){ reachFor(r,to); deflect(to); pop(to.y<r.y-.4?'Behind him':'Off his fingertips','#F0CE26',r); }
    /* (12-21, user: "it would be nice to have more animations on drops") A DROP is one of three: off his hands to the grass,
       juggled till it gets away from him, or off his chest (a bullet, half the time) */
    else if(!dIn){ const q=Math.random(); if(window.LAB) LAB.dropN=(LAB.dropN||0)+1;
      if(zip?q<.5:q<.25){ r.state='cradle'; r.until=S.t+.35; S.loose={x0:r.x,y0:r.y,to:{x:r.x+(Math.random()-.5)*1.2,y:r.y+1.1+Math.random()*.6},t0:S.t,h0:50}; pop('Dropped','#F0CE26',r); }
      else if(q<.6){ r.state='juggle'; r.until=S.t+.5; S.loose={x0:r.x,y0:r.y,to:{x:r.x+(Math.random()-.5)*2,y:r.y+.3+Math.random()*.9},t0:S.t+.45,jug:r,h0:36}; pop('Dropped','#F0CE26',r); }
      else { r.state='catchLow'; r.until=S.t+.4; S.loose={x0:r.x,y0:r.y,to:{x:r.x+(Math.random()-.5)*1.6,y:r.y-.8},t0:S.t}; pop('Dropped','#F0CE26',r); } if(window.PARTY) PARTY.drop(S,r,a); }
    else if(dd<1.3){ pop('Broken up','#D9325E',d); passScene('swat',d,r); deflect(to,.2); }
    else { pop('Broken up','#D9325E',d||r); reachFor(r,to); if(d&&dd<1.6&&d.state!=='leap'){ d.state=up('leap'); d.leap0=S.t; d.until=S.t+.38; } deflect(to); }
    end(dIn?'Broken up':'Incomplete',dIn?(dbl?'Double covered'+(d&&d.name?'; '+d.name+' won it.':', and they won it.'):d&&d.name?'Contested, and '+d.name+' won it.':'Contested, and the defender won it.'):diving?'He laid out for it and couldn\'t hold on.':inHands?'Dropped.':'Just out of his reach.','inc',0,to);
  }
  function end(head,body,kind,yards,at){
    if(S.over) return; S.over=true; if(KNOB('endHold',1)){ S.hold=null; S.press=null; S.gaps=null; }   /* (12-30) the throw he was still holding goes with the whistle: the ring, the bars and the dots stood until the thumb came up, and the dots came out of a man on the ground */
    S.endT=S.t; if(S.hx) S.hx=undefined; S.P.forEach(xOff); S.P.forEach(p=>{ if(p.lk&&(p.state==='run'||p.state==='stance')) p.facing=p.lk; p.lk=''; p.bkp=0; }); S.cele=null; S.phase='done'; S.doneAt=performance.now(); S.nx=null; S.ball.air=null; if(at&&kind!=='to') S.landed=at;
    /* (12-23) the big letters say touchdown: the bar and the card say who, and from how far */
    const tw=kind==='td'&&!tryFor2()?S.carrier||S.ball.holder:null, line=tw?(tw.name?(typeof lastN==='function'&&!/^Backup /.test(tw.name)?lastN(tw.name):tw.name):'#'+tw.num)+', '+yards+(yards===1?' yard':' yards'):null;
    S.result={head,body,kind,yards,line,at:at?{x:at.x,y:at.y}:null,injury:S.injury||null};
    if(kind==='gain'||kind==='loss'){ const c=S.carrier||(S.ball.holder&&S.ball.holder.side==='o'?S.ball.holder:S.QB); if(c) S.nextBF=clamp(c.x-FC,-HASH,HASH); }
    if(kind==='td') S.flashT=S.t;   /* the cameras go off */
    if(kind==='td'){ const sc=S.carrier||S.ball.holder; if(sc&&!sc.fxd&&sc.state!=='dive'){ S.cele=null; const k=tdPick(); if(k==='highFive') S.cele=k;
        /* (12-08) a man still finishing his catch (the end-zone fall above all) celebrates once he has finished it */
        if(CATCHING.has(sc.state)&&sc.until>S.t){ sc.celeAt=sc.until; sc.celeK=k; sc.celeOf=S.result; } else if(!(window.PARTY&&PARTY.goes(k))&&GRD&&GRD.leap(sc)){ sc.celeAt=S.t+4; sc.celeK=k; sc.celeOf=S.result; } else startCele(sc,k); } pop('Touchdown','#4ade80',sc||S.QB); const cc=sc||S.QB; [-4,4].forEach(o=>burst(cc.x+o,cc.y,40,{cols:CONF,sp:3.2,vz:7,z:2,g:2.4,life:2.4,s:3}));
      if(S.home&&S.home.event) [-1,1].forEach(sd=>{ burst(FC+sd*(SIDE+12),cc.y+6,60,{cols:(q=>[q[0],'#FDFEFC',mixC(q[0],'#ffffff',.35)])(crSides()[homeK()==='o'?'h':'a']),sp:5,vz:4,z:9,g:1.4,life:1.8,s:3}); }); }
    const col={td:'#4ade80',gain:'#4ade80',loss:'#D9325E',to:'#D9325E',safety:'#D9325E',inc:'#F0CE26'}[kind]||'#FDFEFC';
    if(!S.knee) crPlay(kind,yards,head);
    /* THE FILM CARRIES ITS OWN RESULT (user 12-07): the result's words go on the film as the play ends. The film used to
       copy them off the screen, where they land 0.65s later, so a quick Next (or the save made right after the play) kept
       the play before's words, and a replay showed "Touchdown" on a 5-yard catch. Set before MATCH.played (it saves the
       film) and again after it (it can add an injury to the words). */
    if(S.knee) S.aw=null; else awStart(kind,yards); S.dirtP=S.P;
    soonUp(kind); if(window.PARTY&&!S.knee) PARTY.whistle(S,kind);   /* (12-23) who does what about it */
    const R0=S.result, resOf=()=>S.knee?`<b>${head}</b><span>${esc(R0.body)}</span>`:`<small>They were in ${LOOKS[S.look]} out of a ${S.front||'nickel'}${S.disg?' · '+S.disg:''}${S.load?' · expecting the run':S.light?' · expecting the pass':''}</small><b style="color:${col}">${line?esc(line):head}</b><span>${esc(R0.body)}</span>`;
    if(REC) REC.res=resOf(); if(MATCH) MATCH.played(S.result); const resH=resOf(), rec=REC; if(rec) rec.res=resH;
    setTimeout(()=>{ if(S.result!==R0) return;   /* Next was tapped first: this play's words don't go up on the next one */
      $('#res').innerHTML=resH+(typeof CLIP!=='undefined'?CLIP.btn():''); $('#res').className='result show'; buttons(); },650);
    hint('');
  }
  function hint(s){ $('#hint').textContent=s; $('#hint').style.display=s?'':'none'; }
  /* THE STADIUM around the field, in yards like everything else, so it moves with the camera: a white border, each
     team's sideline (its players standing in their kits between the 30s, the coaches' box marked in yellow), a padded wall
     in the home team's colour, and the stands, full, every seat a fan. Behind each end line the same, with the goalposts. */
  const hashU=(a,b)=>{ const v=Math.sin(a*12.9898+b*78.233)*43758.5453; return v-Math.floor(v); };
  /* (12-23) THE HOUSE COLOUR: the home jersey, or when they're in white the colour the rest of the uniform wears, so the end zones, the wall and the crowd are never a grey blank */
  /* (12-23) a drive or a kick watched with the colours swapped has the OTHER team on offense, so whose stadium it is turns round with it */
  const homeK=()=>{ const k=(S.home&&S.home.k)||'o'; return (FP&&FP.swap)||(S.kick&&S.kick.sw)||(S.ret&&S.ret.sw)?(k==='o'?'d':'o'):k; };
  const houseC=()=>{ const k=KIT[homeK()]; if(!k) return '#3f8fea'; const ok=c=>/^#[0-9a-f]{6}$/i.test(String(c||''))&&lumC(c)<=.62; return [k.jersey[1],k.helmet&&k.helmet[1],k.pants&&k.pants[1],k.sock&&k.sock[1],k.num].find(ok)||k.jersey[1]; };
  /* (12-23) THE PAINT ON THE GRASS, laid out as on a real field: a line every five yards, a short mark for every yard down both hashes and both sidelines, big block numbers turned to face each
     sideline with an arrow to the nearer goal line, the home crest at midfield. All in yards, so it moves and scales with the camera, and under everything that plays. */
  const DGT=['.####./######/##..##/##..##/##..##/##..##/######/.####.','..##../.###../####../..##../..##../..##../######/######','.####./######/##..##/...###/..###./.###../######/######','.####./######/##..##/..###./..####/##..##/######/.####.','...###/..####/.##.##/##..##/######/######/....##/....##','######/######/##..../#####./######/....##/######/#####.'];
  let DGP=null, MIDL=null;
  const midCrest=()=>{ const im=S.home&&S.home.img; if(!im||!im.complete||!im.naturalWidth) return null; if(MIDL&&MIDL.im===im) return MIDL; const n=84, k=Math.min(n/im.naturalWidth,n/im.naturalHeight), w=Math.max(1,Math.round(im.naturalWidth*k)), h=Math.max(1,Math.round(im.naturalHeight*k)), c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); let open=false;
    try{ x.imageSmoothingQuality='high'; x.drawImage(im,0,0,w,h); const q=[[0,0],[w-1,0],[0,h-1],[w-1,h-1]].map(([a,b])=>x.getImageData(a,b,1,1).data[3]); open=q.every(v=>v<40); }catch(e){} return MIDL={im,cv:c,w,h,open}; };
  /* (12-30) THE CUP ON BOTH 25s when it is about something (home.event: the playoffs, the title game of Dynasty, the final of Run it back), five yards high in the same see-through paint as the crest, which keeps midfield. Gold in the final (big), else in the white of the yard lines. Each is drawn once */
  const CUPM=[null,null]; const cupMark=big=>{ const k=big?1:0; if(CUPM[k]||typeof pxTrophy!=='function') return CUPM[k]; const c=pxTrophy(document.createElement('canvas')); if(!big) try{ const x=c.getContext('2d'), I=x.getImageData(0,0,c.width,c.height), q=I.data; for(let i=0;i<q.length;i+=4){ const v=Math.min(1,.45+.6*Math.sqrt((q[i]*.3+q[i+1]*.59+q[i+2]*.11)/255)); q[i]=245*v; q[i+1]=248*v; q[i+2]=241*v; } x.putImageData(I,0,0); }catch(e){} return CUPM[k]=c; };
  function cupPaint(PAL,top,bot){ const ev=S.home&&S.home.event, c=ev&&KNOB('cupPaint',1)?cupMark(ev.big):null; if(!c) return; [25,75].forEach(a=>{ const y=a-S.yd; if(y<bot-4||y>top+4) return; const [cx,cy]=toS(FC,y), h=K*5, w=h*c.width/c.height; ctx.save(); ctx.globalAlpha=PAL.w==='snow'?.34:.5; ctx.imageSmoothingEnabled=false; ctx.drawImage(c,cx-w/2,cy-h/2,w,h); ctx.restore(); }); }
  /* (12-29) THE KICK LINE: late, and level or a field goal behind (MATCH says when), how far he has to get for a kick that is still Fair, as the button under the field names it. fairTo: the longest such kick
     today, in whole yards, always the kick meter's own number. The line is laid like the one to gain; at the right edge stands the length of the kick from there */
  function fairTo(){ for(let d=FGMAX;d>=18;d--) if(fgWord(d)==='Fair') return d; return 0; }
  function kickLine(sl,sr){ const y=toS(0,S.goal-(S.kline-17))[1]; if(y<-20||y>H+20) return; ctx.fillStyle='#8FC7FF'; ctx.fillRect(sl,Math.round(y)-1,sr-sl,2);
    const px=Math.max(11,Math.round(K*1.15)), x=Math.min(W,sr)-5, over=(S.togo-(S.goal-(S.kline-17)))*K, ty=over>1&&over<px+5&&S.togo<S.goal||y<px+4?Math.round(y)+px+3:Math.round(y)-4;   /* under its line when the yellow one would run through it, or the top edge of the field cut it off */ ctx.save(); ctx.font='800 '+px+'px Inter, sans-serif'; ctx.textAlign='right'; ctx.textBaseline='alphabetic'; ctx.lineJoin='round'; ctx.lineWidth=3; ctx.strokeStyle='rgba(8,9,11,.7)'; const w='FG '+S.kline;   /* in the words of the button under the field: a bare 45 beside the 30 looked like a yard number */ ctx.strokeText(w,x,ty); ctx.fillText(w,x,ty); ctx.restore(); }
  function fieldPaint(PAL,top,bot,sl,sr){ if(typeof Path2D==='undefined') return; if(!DGP) DGP=DGT.map(d=>{ const P=new Path2D(); d.split('/').forEach((r,y)=>{ let x=0; while(x<6){ if(r[x]!=='#'){ x++; continue; } let e=x; while(e<6&&r[e]==='#') e++; P.rect(x/6,y/8,(e-x)/6,1/8+.004); x=e; } }); return P; });
    const wv=PAL.wx||PAL.w, wet=(wv==='snow'?.16:wv==='rain'?-.08:0)*(PAL.wk??1), ink=a=>'rgba(245,248,241,'+Math.max(.08,Math.min(1,a+wet))+')', lw=Math.max(1.2,K*.115), tk=K*.68;
    { const y50=50-S.yd, m=y50>bot-8&&y50<top+8?midCrest():null; if(m){ const [cx,cy]=toS(FC,y50), D=K*12.5, k=D/Math.max(m.w,m.h); ctx.save(); ctx.globalAlpha=PAL.w==='snow'?.34:.5; if(!m.open){ ctx.beginPath(); ctx.arc(cx,cy,D/2,0,P2); ctx.clip(); } ctx.imageSmoothingEnabled=false; ctx.drawImage(m.cv,cx-m.w*k/2,cy-m.h*k/2,m.w*k,m.h*k); ctx.restore(); } }
    cupPaint(PAL,top,bot);
    const hx1=toS(FC-HASH,0)[0], hx2=toS(FC+HASH,0)[0];
    for(let yd=Math.max(Math.ceil(bot)-1,-S.yd);yd<=Math.min(top+1,S.goal);yd++){ const y=toS(0,yd)[1], abs=Math.round(S.yd+yd), gl=abs===0||abs===100;
      if(gl){ ctx.fillStyle=ink(.92); ctx.fillRect(sl,y-Math.max(1.4,K*.12),sr-sl,Math.max(2.8,K*.24)); continue; }
      if(abs%5===0){ ctx.fillStyle=ink(abs%10===0?.5:.32); ctx.fillRect(sl,y-lw/2,sr-sl,lw); ctx.fillStyle=ink(.5); ctx.fillRect(hx1-lw/2,y-tk/2,lw,tk); ctx.fillRect(hx2-lw/2,y-tk/2,lw,tk); }
      else { ctx.fillStyle=ink(.42); ctx.fillRect(hx1-tk/2,y-lw/2,tk,lw); ctx.fillRect(hx2-tk/2,y-lw/2,tk,lw); ctx.fillRect(sl+K*.25,y-lw/2,tk,lw); ctx.fillRect(sr-K*.25-tk,y-lw/2,tk,lw); if(abs===2||abs===98){ const cx=(sl+sr)/2; ctx.fillRect(cx-K*.5,y-lw/2,K,lw); } }
      if(abs%10===0){ const n=50-Math.abs(50-abs), up=abs>50?1:abs<50?-1:0, w=1.45*K, h=2.05*K, g=.3*K; ctx.fillStyle=ink(.58);
        [-1,1].forEach(sd=>{ const [x]=toS(FC+sd*(SIDE-13),0); if(x<-h||x>W+h) return; ctx.save(); ctx.translate(x,y); ctx.rotate(-sd*Math.PI/2);
          [[Math.floor(n/10),-g-w],[0,g]].forEach(([d,ox])=>{ ctx.save(); ctx.translate(ox,-h/2); ctx.scale(w,h); ctx.fill(DGP[d]); ctx.restore(); });
          if(up){ const q=sd*up, b=g+w+.32*K, ay=-h/2+.5*K; ctx.beginPath(); ctx.moveTo(q*b,ay-.36*K); ctx.lineTo(q*b,ay+.36*K); ctx.lineTo(q*(b+.95*K),ay); ctx.closePath(); ctx.fill(); } ctx.restore(); }); } } }
  /* the far goalposts stand up over the end line: a padded base, the neck, the bar and both uprights with their ribbons */
  /* (12-23) CHRISTMAS IN THE STADIUM, the same days the coaches wear their hats (CAST.noel, 18 December to 1 January): a garland along the wall behind the far end zone, one swag to two pads, and a wreath on the goalpost. Two small pictures drawn once; nothing blinks */
  let XM=null; const xmas=()=>typeof CAST!=='undefined'&&CAST.noel&&CAST.noel()?XM||(XM=(()=>{ const mk=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d'); f((i,j,k)=>{ x.fillStyle=k; x.fillRect(i,j,1,1); }); return c; }, G=['#17452a','#2f7d45','#58b06c'], ball=(P,i,j,a,b)=>{ P(i,j-1,'#140e12'); P(i+1,j-1,'#140e12'); P(i-1,j,'#140e12'); P(i+2,j,'#140e12'); P(i-1,j+1,'#140e12'); P(i+2,j+1,'#140e12'); P(i,j+2,'#140e12'); P(i+1,j+2,'#140e12'); P(i,j,b); P(i+1,j,a); P(i,j+1,a); P(i+1,j+1,a); };
      const swag=mk(32,12,P=>{ for(let i=0;i<32;i++){ const y=1+Math.round(5*Math.sin(Math.PI*(i+.5)/32)); P(i,y-1,G[0]); P(i,y,i%3===1?G[2]:G[1]); P(i,y+1,i%3===2?G[2]:G[1]); P(i,y+2,i%2?G[1]:G[0]); if(i%4===0) P(i,y+3,G[0]); } ball(P,7,6,'#D9325E','#ff7f9d'); ball(P,15,8,'#F0CE26','#fff0a0'); ball(P,23,6,'#D9325E','#ff7f9d'); [[0,0],[1,0],[0,1],[1,1],[2,1],[0,2],[1,3],[2,3],[31,0],[30,0],[31,1],[30,1],[29,1],[31,2],[30,3],[29,3]].forEach(([i,j])=>P(i,j,'#D9325E')); });
      const ring=mk(19,20,P=>{ for(let j=0;j<18;j++) for(let i=0;i<19;i++){ const d=Math.hypot(i-9,j-8.5); if(d<8.7&&d>3.4) P(i,j,d>7.8||d<4.2?G[0]:(i*7+j*5)%4===0?G[2]:G[1]); } [[9,1],[3,4],[15,4],[2,10],[16,10],[5,15],[13,15]].forEach(([i,j],k)=>{ P(i,j,k%2?'#F0CE26':'#D9325E'); P(i+1,j,k%2?'#F0CE26':'#D9325E'); P(i,j+1,k%2?'#b8960f':'#9c1f41'); P(i+1,j+1,k%2?'#b8960f':'#9c1f41'); }); [[6,14],[7,15],[8,15],[9,15],[10,15],[11,15],[12,14],[6,15],[6,16],[7,16],[11,16],[12,15],[12,16],[8,17],[10,17],[7,18],[11,18],[8,16],[10,16],[9,16],[7,17],[11,17],[6,19],[12,19]].forEach(([i,j])=>P(i,j,'#D9325E')); [[9,14],[9,15],[9,16]].forEach(([i,j])=>P(i,j,'#ff7f9d')); });
      return {swag,ring}; })()):null;
  /* (12-30) ONE WIND: the wind that will bend your kick (windNow) moves the ribbons on the posts, the rain, the snow and the flags in the stand, as hard as it blows, and turns with the quarter as the kick does. WD: it, for this frame (draw).
     On their drive it is not turned round: both benches stay on their side then, and a kick of theirs is shown with the wind they had, which is this one: turned, the ribbons on the posts and the ones behind their kicker would point opposite ways a second apart */
  let WD=null;
  function farPosts(y0,t){ const wm=WD?Math.hypot(WD.x,WD.y):0, wk=wm<4?0:Math.min(1,wm/12), [cx,by]=toS(FC,y0+1.9), [,ly]=toS(FC,y0), hv=K*1.5, bar=ly-3*hv, wd=K*.34, hw=K*3.08, up=K*8.2, Y='#F0CE26', Y2='#B8960F', B=(x,y,w,h,c)=>{ ctx.fillStyle=c; ctx.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h))); };
    if(by<-10||bar-up>H) return; ctx.fillStyle='rgba(0,0,0,.22)'; ctx.fillRect(cx-hw,ly+1,hw*2,Math.max(2,K*.2));
    const nb=by-3*hv; B(cx-wd*.8,nb,wd*1.6,by-nb,Y); B(cx+wd*.3,nb,wd*.5,by-nb,Y2); B(cx-wd*1.7,by-1.9*hv,wd*3.4,1.9*hv,mixC(houseC(),'#000000',.18)); B(cx+wd*.9,by-1.9*hv,wd*.8,1.9*hv,mixC(houseC(),'#000000',.42));
    const sw=window.PARTY&&PARTY.posted?PARTY.posted(ctx,S,toS,SC,K,drawBall):0, dip=sw*K*.26, lay=sw*K*.62;   /* (12-30) somebody has dunked it: the ball behind the bar, and the bar and the uprights swing (0: they stand still) */
    B(cx-wd*.8,nb-wd*.6,wd*1.6,bar+dip-nb+wd*.6,Y);
    [-1,1].forEach(sd=>{ let x=cx+sd*hw, a=bar-up; if(!sw){ B(x-wd*.45,bar-up,wd*.9,up+wd,Y); B(x+wd*.12,bar-up,wd*.33,up,Y2); } else { const n=10, h=up/n; for(let i=0;i<n;i++){ const o=lay*((i+.5)/n)**1.4, y=bar+dip-(i+1)*h; B(x-wd*.45+o,y,wd*.9,h+(i?1:wd),Y); B(x+wd*.12+o,y,wd*.33,h+1,Y2); } x+=lay; a+=dip; }
      const f=Math.sin(t*(5+wm*.3)+sd*2)*K*.18*(WD?.3+.7*wk:1); ctx.fillStyle='#E8483A'; ctx.beginPath(); ctx.moveTo(x,a); if(WD) ctx.lineTo(x+(WD.x<0?-1:1)*K*Math.max(.26,.95*wk*Math.abs(WD.x)/(wm||1)),a+K*(.12+(1-wk)*.7)+f); else ctx.lineTo(x+K*.95,a+K*.12+f); ctx.lineTo(x,a+K*.34); ctx.fill(); });   /* in a calm they hang */
    B(cx-hw-wd*.45,bar+dip-wd*.1,hw*2+wd*.9,wd,Y); B(cx-hw-wd*.45,bar+dip+wd*.62,hw*2+wd*.9,wd*.3,Y2);
    const q=xmas(); if(q){ const w=K*1.75, h=w*20/19; ctx.save(); ctx.imageSmoothingEnabled=false; ctx.drawImage(q.ring,Math.round(cx-w/2),Math.round(by-2.55*hv),Math.round(w),Math.round(h)); ctx.restore(); } }
  /* a name for the end zone: long ones take two lines, so the letters stay big */
  /* (12-24) WHAT IS PAINTED IN AN END ZONE is kept as a picture. Sizing and setting those letters again for every step of a zoom took as long as all the players together; while the zoom moves the picture is laid down
     larger or smaller, and it is painted at its own size when the view comes to rest. (12-25) Never while a play is on: the view creeps to its place for a second or more, and every creep of it had the letters
     sized and set again, about twice a second for as long as the end zone showed. From the snap until the next huddle it is the picture made before the snap, or a second one made for a closer view. Painted on the grass: sized in yards and centred on the field, with the home team's logo either side of the name, all a little see-through like paint on turf */
  const EZ=new Map(), ezOK=w=>w>0&&w<3e4&&K>0&&K<600; let EZK=0, EZR=0, EZB=0; const ezFont=()=>{ try{ return !document.fonts||document.fonts.check('700 20px Silkscreen'); }catch(e){ return true; } };
  try{ document.fonts.load('700 20px Silkscreen').catch(()=>{}); document.fonts.load('600 10px "JetBrains Mono"').catch(()=>{}); }catch(e){}   /* (12-27) asked for before the first end zone is painted, so it is not painted twice */
  function ezArt(name,hc,logo,wd){ const key=name+'|'+hc+'|'+(logo?logo.src:''), e=EZ.get(key), busy=/^(live|ret|done)$/.test(S.phase), ok=ezFont(); if(!e) EZ.size>5&&EZ.clear();
    if(!e){ const o=!busy&&logo&&EZ.get(name+'|'+hc+'|'); if(o&&typeof PACE!=='undefined'&&PACE.on&&(EZB||!PACE.grab())) return o.fit;   /* the logo has come: the picture without it stays until there is a turn */
      const n={fit:ezPaint(null,name,hc,logo,wd,K,ok),near:null}; EZB=1; EZ.set(key,n); return n.fit; }
    if(!busy&&EZR>5&&!EZB&&Math.abs(K-EZK)<K*1e-4){ const kn=W/27, may=()=>typeof PACE==='undefined'||!PACE.on||PACE.grab(); const plain=ok&&!e.fit.ok; if(plain||Math.abs(K/e.fit.K-1)>=.0015){ if(plain||may()){ EZB=1; e.fit=ezPaint(e.fit,name,hc,logo,wd,K,ok); } } else if((!e.near||e.near.ok!==ok&&ok||Math.abs(e.near.K-kn)>.01)&&may()){ EZB=1; e.near=ezPaint(e.near,name,hc,logo,(wd/K)*kn,kn,ok); } }   /* one a frame, and only once the view has stood still for six. plain: painted before the lettering had come, the one thing that does not wait its turn */
    const n=e.near; return n&&n.K>e.fit.K&&K>e.fit.K*1.02?n:e.fit; }
  /* (12-29) and the first one is made before its end zone comes into view, on a turn of its own: it used to be painted in the very frame that needed it, on top of a piece of the stand */
  function ezAhead(name,hc,logo,wd){ const key=name+'|'+hc+'|'+(logo?logo.src:''); if(EZB||EZ.has(key)||typeof PACE==='undefined'||!PACE.on||!ezFont()||!PACE.grab()) return; if(EZ.size>5) EZ.clear(); EZB=1; EZ.set(key,{fit:ezPaint(null,name,hc,logo,wd,K,true),near:null}); }
  function ezPaint(e,name,hc,logo,wd,K,ok){ const c=e?e.c:document.createElement('canvas'), dp=10*K, q=Math.min(DPR0,4096/wd), x=c.getContext('2d'); c.width=Math.ceil(wd*q); c.height=Math.ceil(dp*q); x.setTransform(q,0,0,q,0,0);   /* never wider than 4096, however close the view */
    x.fillStyle='rgba(255,255,255,.055)'; const st=K*2.6; for(let u=-dp;u<wd;u+=st*2){ x.beginPath(); x.moveTo(u,dp); x.lineTo(u+dp,0); x.lineTo(u+dp+st,0); x.lineTo(u+st,dp); x.fill(); }
    const cx=wd/2, em=dp/2, L=ezLines(name), lg=K*5.6, gap=K*1, room=K*(logo?27.5-2*(lg+gap)/K+6:28);
    let fs=K*(L.length>1?3.9:5.4); const set=()=>{ x.font='700 '+fs+'px Silkscreen, Inter, sans-serif'; return Math.max(...L.map(t=>x.measureText(t).width)); }; let tw=set(); if(tw>room){ fs*=room/tw; tw=set(); }
    x.globalAlpha=.88; x.textAlign='center'; x.textBaseline='middle'; x.lineJoin='round'; x.strokeStyle=mixC(hc,'#000000',.55); x.lineWidth=Math.max(2,K*.42);
    L.forEach((t,i)=>{ const y=em+(L.length>1?(i-.5)*Math.min(fs*1.02,K*3.9):0); x.strokeText(t,cx,y); x.fillStyle='#F6F8F3'; x.fillText(t,cx,y); });
    if(logo){ const k=Math.min(lg/logo.naturalWidth,lg/logo.naturalHeight), w=logo.naturalWidth*k, h=logo.naturalHeight*k; [-1,1].forEach(sd=>x.drawImage(logo,cx+sd*(tw/2+gap+lg/2)-w/2,em-h/2,w,h)); }
    return {c,K,q,ok}; }
  const ezLines=n=>{ const w=n.split(/\s+/).filter(Boolean); if(n.length<=11||w.length<2) return [n]; let best=null; for(let i=1;i<w.length;i++){ const a=w.slice(0,i).join(' '), b=w.slice(i).join(' '), m=Math.max(a.length,b.length); if(!best||m<best.m) best={m,l:[a,b]}; } return best.l; };
  /* ── (12-24) SPEED YOU CAN SEE ── the man with the ball, really moving and nobody within three yards of him: a thin line trails off each side of him, longer the faster he truly runs, and a second pair for the very fastest (about 90, 93
     and 95 of Speed; anybody slower leaves none). Measured from where he is drawn, so a film of it shows the same. It changes nothing about him */
  let FS={p:null,t:0,x:0,y:0,v:0,ux:0,uy:0,on:0};
  function fast(p,x,y){ if(p!==S.carrier&&!(S.ret&&p===S.ret.R)) return; if(S.phase!=='live'&&S.phase!=='ret'){ FS.p=null; return; }
    const q=FS, dt=S.t-q.t; if(q.p!==p||dt<0||dt>.3){ FS={p,t:S.t,x:p.x,y:p.y,v:0,ux:0,uy:0,on:0}; return; }
    if(dt>.045){ const dx=p.x-q.x, dy=p.y-q.y, d=Math.hypot(dx,dy), a=Math.min(1,dt*7); q.v+=(d/dt-q.v)*a; if(d>.01){ q.ux+=(dx/d-q.ux)*a; q.uy+=(dy/d-q.uy)*a; }
      const near=S.P.some(o=>o.side!==p.side&&!o.down&&Math.hypot(o.x-p.x,o.y-p.y)<3); q.on=clamp(q.on+(q.v>7.3&&!near?dt/.3:-dt/.15),0,1); q.t=S.t; q.x=p.x; q.y=p.y; }
    if(q.on<=0) return; const n=q.v>7.62?3:q.v>7.48?2:1, m=Math.hypot(q.ux,q.uy)||1, ux=q.ux/m, uy=-q.uy/m, z=SC/1.2, cy=y-17*z, hw=(Math.abs(ux)*15+Math.abs(uy)*12)*z;
    ctx.save(); ctx.lineWidth=Math.max(1,1.3*z); (n===3?[[1,3,2.9],[-1,3,2.9],[1.5,13,1.5],[-1.5,13,1.5]]:n===2?[[1,3,2.4],[-1,3,2.4]]:[[1,5,1.7],[-1,5,1.7]]).forEach(([o,b,l])=>{ const sx=x-uy*hw*o-ux*b*z, sy=cy+ux*hw*o-uy*b*z, ex=sx-ux*K*l*q.on, ey=sy-uy*K*l*q.on, g=ctx.createLinearGradient(sx,sy,ex,ey);
      g.addColorStop(0,'rgba(253,254,252,0)'); g.addColorStop(.25,'rgba(253,254,252,.62)'); g.addColorStop(1,'rgba(253,254,252,0)'); ctx.strokeStyle=g; ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(ex,ey); ctx.stroke(); }); ctx.restore(); }
  /* ── (12-23) WHAT THE CROWD IS TOLD ── crNote: something good for the side with the ball (o 1) or for the defense (o 0), felt for s seconds. It is a property of S, so it goes on the film
     and the stands of a replay do the same. crPlay: how a play came out. crTick: once a frame. crSides: the two crowds' colours, as they are worn today. */
  let CRN=0, CRC=null, CAN=false; const crNote=(o,s)=>{ S.cr={o,s,n:++CRN}; };
  function crPlay(kind,yards,head){ const conv=!!(typeof MATCH!=='undefined'&&MATCH.M&&MATCH.M.conv), key=S.down>=3||conv, made=kind==='td'||(kind==='gain'&&yards>=S.togo), back=kind==='loss'?Math.abs(yards||0):0;
    if(kind==='to'||kind==='safety') return crNote(0,6); if(key&&!made) return crNote(0,S.down===4||conv?5.5:4); if(kind==='td') return crNote(1,7); if(kind==='gain'&&yards>=15) return crNote(1,4.5); if(key&&made) return crNote(1,4); if(back>=5||/^(Sacked|Strip sack)$/.test(head)) crNote(0,4); }
  function crTick(cut){ if(typeof CROWD==='undefined') return;
    /* a film made before this was recorded: the words of its result say what to do */
    if(FP&&FP.them){ if(S.phase==='done'&&!FP.crd&&S.result){ FP.crd=1; const r=S.result; if(/^Field goal good/.test(r.head)) crNote(1,4.5); else if(r.head==='No good') crNote(0,4.5); else crPlay(r.kind,r.yards,r.head); } }   /* their drive in a solo game: made here, so it says how it came out itself */
    else if(FP&&S.phase==='done'&&!FP.crd){ FP.crd=1; const f0=FP.F.fr[0].s, h=f0&&'cr' in f0?'':String(FP.F.res||''); if(/>\s*Touchdown/i.test(h)) crNote(1,7); else if(/>\s*(Intercepted|Fumble|Strip sack|Sacked|Safety)/i.test(h)) crNote(0,5); }
    if(!FP&&S.cr&&(S.phase==='pre'||S.phase==='regroup'||S.phase==='motion'||S.phase==='live')) S.cr=null; CROWD.game(S.home); const g=typeof MATCH!=='undefined'&&MATCH&&MATCH.crowd?MATCH.crowd(((S.home&&S.home.k)||'o')==='o'):null;
    if(S.on) CROWD.watch({S,cut,home:(homeK()==='o')!==!!(FP&&FP.them),dd:FP&&FP.F.m&&FP.F.m.dd,late:!!(g&&g.late),left:g?g.left:0,now:performance.now()/1000}); if(S.on&&typeof RITES!=='undefined') RITES.tick({S,cut,hb:(homeK()==='o')!==!!(FP&&FP.them),film:!!FP,again:!!(FP&&FP.soft),dd:FP&&FP.F.m&&FP.F.m.dd,col:crSides().h,img:S.home&&S.home.img,FC}); const tm=document.getElementById('tms'), under=!!tm&&tm.classList.contains('show'), away=typeof PACE!=='undefined'&&PACE.on||S.on&&S.kick&&!S.kick.turn&&!S.kick.held; if(!away) CROWD.work(under?10:1.2);   /* (12-27) away: the gate in v6-pace.js makes them, when nothing moves; this is for a page without it */   /* (12-24, Bryan: the field goals lag) from the meter until the card nobody is painted: one figure costs a phone two or three frames, and the needle runs or the ball is in the air. (12-25) While it runs only as it turns */   /* (12-24) while the matchup covers the field the stands change into this game's colours two or three times as fast */
    if(typeof CAST!=='undefined'&&!away&&(FP||S.phase!=='live')){ if(under) CAST.work(7); else if(CAN=!CAN) CAST.work(1.5); } }   /* (12-23) quicker while the matchup covers the field and nothing moves */   /* one of them every other frame, never while you play one (a film is only watched: their drive can be the first thing on the screen, and nobody was there) */
  /* (12-30) the manager you play, by his short name, for one sign among your own people (v6-crowd.js): head to head and tournament games, on the phones of the two who play and never for somebody who watches. n: which stand is yours, by
     S.home itself and not by homeK(), which turns round in a film with the colours swapped: the stand would be painted anew in the middle of the game */
  let CRV=null; function crVs(h){ const P=typeof MATCH!=='undefined'&&MATCH&&MATCH.M&&MATCH.M.pvp, L=typeof window!=='undefined'&&window.LAB; if(typeof CROWD==='undefined'||!P||P.spec||!P.doc||L&&L.signHim!=null&&!L.signHim) return null; const o=P.doc[P.role==='a'?'b':'a'], n=(h.k||'o')==='o'?0:1;
    if(!CRV||CRV.id!==P.id||CRV.n!==n||CRV.tid!==(o&&o.tid)){ const w=o&&typeof pvpAbbr==='function'&&CROWD.spell?CROWD.spell(pvpAbbr(o.tid)):''; CRV={id:P.id,tid:o&&o.tid,n,w}; } return CRV.w?CRV:null; }
  function crSides(){ const h=S.home||{}, hk=homeK(), HK=KIT[hk], AK=KIT[hk==='o'?'d':'o'], far=h.k==='d'||!!(typeof MATCH!=='undefined'&&MATCH&&MATCH.M&&MATCH.M.pvp), vs=crVs(h), sg=[h,!!h.event,!!h.rain,!!h.snow,HK,AK,far,vs,!!h.cold];   /* far: it is a manager who visits, you or the friend you play, and his fans came along */ if(CRC&&CRC.sg.every((v,i)=>v===sg[i])) return CRC;
    const all=k=>k?[k.jersey&&k.jersey[1],k.helmet&&k.helmet[1],k.pants&&k.pants[1],k.sock&&k.sock[1],k.num,k.stripe].filter(c=>/^#[0-9a-f]{6}$/i.test(String(c||''))):[], hc=houseC(), day={rain:!!h.rain,snow:!!h.snow,cold:!!h.cold&&!h.rain&&!h.snow,event:!!h.event,white:!!h.event&&lumC(hc)<.34,far,vs};   /* (12-30) cold: a dry day late in the season (coldFor in v6-season.js), for what they wear */
    const hw=day.white?'#ECEEF1':hc, ht=day.white?hc:all(HK).find(c=>distC(c,hc)>95)||'#F4F3EE';
    /* the visitors wear their own colour, or white if that is too close to what the house has on (or their other colour, when the house is all in white) */
    const ah=all(AK), own=ah.filter(c=>lumC(c)<=.72), ac=own.find(c=>distC(c,hw)>=110)||(distC('#ECEEF1',hw)>=110?'#ECEEF1':own[0]||'#2b3038'), at=ah.find(c=>distC(c,ac)>95)||(lumC(ac)>.72?own[0]||'#2b3038':'#F4F3EE');
    return CRC={sg,day,h:[hw,ht],a:[ac,at],hc}; }
  function crStands(EL0,EL1,hc,now){ if(typeof CROWD==='undefined') return; const c=crSides(); CROWD.ask(0,c.h[0],c.h[1],c.day); CROWD.ask(1,c.a[0],c.a[1],c.day);
    CROWD.stand({ctx,W,H,K,SC,DPR,FC,SIDE,toS,EL0:EL0-4.6,EL1:EL1+4.6,edge:SIDE+6.6,hc,kind:typeof STAD!=='undefined'?STAD.kind(S.home):'bowl',now,night:!!(S.home&&S.home.time==='night')}); }
  /* the sideline: where the ball and the sticks are going to be. A play that has ended moves them on at once, so the crew is walking while the cards are up */
  let CRERR=0; let CRF=null; function crSide(hk,ak,now){ if(typeof CROWD==='undefined') return; const f=FP&&FP.F, dd=f&&f.m&&f.m.dd, pt=S.ret&&S.ret.kind==='mypunt'&&S.ret.tg?S.ret:null, dn=dd?dd.d:pt?4:S.down, tg=dd?dd.tg:pt?pt.tg:S.togo, them=!!(FP&&FP.them), r=(!FP||them)&&S.phase==='done'&&S.result, conv=dd?dd.conv:!!(MATCH&&MATCH.M&&MATCH.M.conv), key=them?'them':f||S.home, fresh=CRF!==key; CRF=key;   /* on a drive of theirs the crew walks from play to play, as on yours */
    let ball=S.yd, line=S.yd+tg, down=dn; if(r&&(r.kind==='gain'||r.kind==='loss'||r.kind==='inc')){ ball=clamp(S.yd+(r.kind==='inc'?0:r.yards||0),1,99); if(ball>=line){ line=ball+10; down=1; } else down=Math.min(4,dn+1); }
    CROWD.sideline({ctx,W,H,FC,SIDE,SC,toS,yd:S.yd,ball,line:line>=100?null:line,down,crew:(!S.ret||!!pt)&&!conv,day:crSides().day,now,fresh,who:{S,sides:[crSides().h,crSides().a],kits:[KIT[hk],KIT[ak]],img:S.home&&S.home.img,off:(homeK()==='o')!==them?0:1,carrier:S.ret&&S.ret.R&&S.phase==='ret'?S.ret.R:S.phase==='live'||S.phase==='done'?S.carrier:null,goal:S.goal,live:S.phase==='live'||S.phase==='ret',loose:clearRun()&&S.carrier.y>9},man:(n,num,x,y,face,st,fr,lift,si)=>benchMan(n?ak:hk,num,x,y,face,st,fr,lift,si)}); BMS=0; BML=BMW; BMW=false; }
  /* (12-24) THE BENCH COMES INTO VIEW ALL AT ONCE when the camera pulls back or runs out to a sideline, thirteen men in pictures that may never have been painted: on a slow phone the game stood still for them. One new picture
     a frame, and only when the gate is open (12-27, v6-pace.js: never while the men or the view move); what somebody waits for is made at the next quiet moment (benchNext) (12-25: counted, never timed: an iPhone's clock says a picture took nothing, and then all thirteen came in one frame); the man whose turn has not come keeps the one he had, and one never seen yet comes a few frames later. As long as somebody was left out, the turn is his before anybody's next step */
  const BENCH=new Map(); let BMS=0, BMW=false, BML=false; const benchHas=(k,[face,st,fr],si)=>SPR.has(k+viewOf(face)+st+fiOf(st,fr)+':null:'+si);
  const BQ=new Map(), gated=()=>typeof PACE!=='undefined'&&PACE.on;
  function benchNext(){ for(const [id,[k,q,si]] of BQ){ BQ.delete(id); if(KIT[k]&&!benchHas(k,q,si)){ sprite(k,viewOf(q[0]),q[1],fiOf(q[1],q[2]),null,si); return true; } } return false; }
  /* what he is drawn as while his own picture waits: the one he had, or anything he has of himself standing there, turned his way if there is one */
  function benchElse(k,id,q,si){ const o=BENCH.get(id); if(o&&benchHas(k,o,si)) return o; const L=[[q[0],'stance',0],[q[0],'stRest',0],[q[0],'stHips',0],['downRight','stance',0],['down','stance',0]]; if(/eft/.test(q[0])) L[3]=['downLeft','stance',0]; return L.find(a=>benchHas(k,a,si))||null; }
  function benchMan(k,num,x,y,face,st,fr,lift,si){ const id=k+num; let q=[face,st,fr], fresh=!benchHas(k,q,si); if(gated()){ if(fresh){ const o=benchElse(k,id,q,si); BQ.delete(id); BQ.set(id,[k,q,si]); if(o) q=o; } drawPlayer(ctx,k,num,x,y,q[0],q[1],q[2],SC,lift,si); BENCH.set(id,q); return; } if(fresh&&(BMS>=1||BML)){ const o=BENCH.get(id); if(o&&benchHas(k,o,si)){ q=o; fresh=false; } else if(BMS>=1){ BMW=true; return; } }
    drawPlayer(ctx,k,num,x,y,q[0],q[1],q[2],SC,lift,si); if(fresh) BMS++; BENCH.set(id,q); }
  function stadium(){
    const hk=homeK(), ak=hk==='o'?'d':'o', hc=houseC(), ac=(KIT[ak]&&KIT[ak].jersey[1])||'#3d4049';
    const EL0=-S.yd-10, EL1=S.goal+10, R=(x0,y0,x1,y1,c)=>{ x0+=FC; x1+=FC; const [a,b]=toS(x0,y1),[c2,d]=toS(x1,y0); if(c2<0||a>W||d<0||b>H) return; ctx.fillStyle=c; ctx.fillRect(Math.floor(a),Math.floor(b),Math.ceil(c2-a)+1,Math.ceil(d-b)+1); };
    const xv0=S.cam.x-VIEW/2-2, xv1=S.cam.x+VIEW/2+2, yv0=toY(0,H).y-2, yv1=toY(0,0).y+2;
    ctx.fillStyle='#202327'; ctx.fillRect(0,0,W,H);
    /* (12-23) the stands are the crowd's own file: two sides, each with its own mood, a row of people at a time (v6-crowd.js) */
    const ev=S.home&&S.home.event, nowS=performance.now()/1000, md=typeof CROWD!=='undefined'?CROWD.mood():['calm','calm'];
    crStands(EL0,EL1,hc,nowS); if(typeof RITES!=='undefined'&&!lean()) RITES.cloth(ctx,toS,SC,EL1);
    /* the wall, padded in the home colour, and the grass inside it */
    const SF=typeof STAD!=='undefined'?STAD.field(S.home,hc):null, wc=SF?SF.w:mixC(hc,'#000000',.25);   /* (12-30) each kind of stadium has its own wall (v6-stad.js); the bowl's is this one */
    const PAL=fieldPal(); R(-SIDE-6.6,EL0-4.6,SIDE+6.6,EL1+4.6,wc); R(-SIDE-6,EL0-4,SIDE+6,EL1+4,PAL.s1);
    /* (12-23) the wall behind each end zone: a lit top edge, the seams of the pads, its shade on the grass */
    if(SF&&SF.in) R(-SIDE-6.6,EL1+4.14,SIDE+6.6,EL1+4.36,SF.in); R(-SIDE-6.6,EL1+4.42,SIDE+6.6,EL1+4.6,SF?SF.l:mixC(wc,'#ffffff',.3)); for(let x=-30;x<=30;x+=3) R(x-.05,EL1+4,x+.05,EL1+4.42,SF?SF.s:mixC(wc,'#000000',.45)); R(-SIDE-6,EL1+3.35,SIDE+6,EL1+4,'rgba(0,0,0,.2)');
    { const q=xmas(), [,gy]=toS(0,EL1+5.1); if(q&&gy>-60&&gy<H){ ctx.save(); ctx.imageSmoothingEnabled=false; for(let x=-36;x<36;x+=6){ const a=Math.round(toS(FC+x,0)[0]), b=Math.round(toS(FC+x+6,0)[0]); if(b>0&&a<W) ctx.drawImage(q.swag,a,Math.round(gy),b-a,Math.round((b-a)*12/32)); } ctx.restore(); } }
    for(let y=Math.floor((EL0-4)/7)*7,k=0;y<EL1+4;y+=7,k++){ if(SF){ const c=SF.side[(k%SF.side.length+SF.side.length)%SF.side.length]; R(-SIDE-6.6,y,-SIDE-6.05,y+SF.g,c); R(SIDE+6.05,y,SIDE+6.6,y+SF.g,c); if(SF.p){ R(-SIDE-6.6,y+SF.g,-SIDE-6.05,y+7,SF.p); R(SIDE+6.05,y+SF.g,SIDE+6.6,y+7,SF.p); } continue; } const c=k%3===0?'#F4F1E8':k%3===1?mixC(hc,'#ffffff',.25):'#F0CE26'; R(-SIDE-6.6,y+1,-SIDE-6.05,y+5,c); R(SIDE+6.05,y+1,SIDE+6.6,y+5,c); }
    if(ev){ const bc=ev.big?['#F0CE26','#FDFEFC']:[hc,'#FDFEFC']; for(let y=Math.floor(EL0-4),k=0;y<EL1+4;y+=2,k++){ const c=bc[k%2]; R(-SIDE-6.6,y,-SIDE-6,y+1.4,c); R(SIDE+6,y,SIDE+6.6,y+1.4,c); } }
    for(let yd=Math.floor((EL0-4)/5)*5;yd<EL1+4;yd+=5){ if(((yd/5)%2+2)%2) R(-SIDE-6,yd,SIDE+6,Math.min(yd+5,EL1+4),PAL.s2); }
    /* snow banked along the walls */
    if(PAL.w==='snow') for(let y=Math.floor(EL0-4);y<EL1+4;y+=1.5){ const h=hashU(y*3,5); R(-SIDE-6,y,-SIDE-6+.6+h*1.4,y+1.5,'#eef2f4'); R(SIDE+6-.6-hashU(y*3,9)*1.4,y,SIDE+6,y+1.5,'#eef2f4'); }
    /* the white border all the way round */
    R(-SIDE-.6,EL0-.6,SIDE+.6,EL1+.6,'#E9ECE8');
    /* each sideline: the coaches' box between the 25s, the bench and the team standing about in its kit (home on the left), the chain crew (v6-crowd.js) */
    [[-1,hc],[1,ac]].forEach(([sd,c])=>{ const x=sd*(SIDE+2.2); for(let a=32;a<68;a+=1.2){ const y=a-S.yd; if(y<yv0||y>yv1) continue; R(x-.08,y,x+.08,y+.6,'#F0CE26'); }
      R(sd>0?SIDE+4.9:-SIDE-5.4,33-S.yd,sd>0?SIDE+5.4:-SIDE-4.9,67-S.yd,mixC(c,'#000000',.45)); });
  }
  /* the people outside the lines and the posts: after the field and its marks, so a footprint, a skid or the snow bank behind the end line is under them and never over their legs */
  function around(){ const hk=homeK(), ak=hk==='o'?'d':'o', EL0=-S.yd-10, EL1=S.goal+10, nowS=performance.now()/1000, R=(x0,y0,x1,y1,c)=>{ const [a,b]=toS(FC+x0,y1), [c2,d]=toS(FC+x1,y0); ctx.fillStyle=c; ctx.fillRect(Math.floor(a),Math.floor(b),Math.ceil(c2-a)+1,Math.ceil(d-b)+1); };
    /* looks only: if anything goes wrong with the people along the lines, the field and the play are still drawn */
    ctx.save(); try{ crSide(hk,ak,nowS); }catch(e){ if(!CRERR){ CRERR=1; console.error(e); } } ctx.restore();
    /* the goalposts on each end line */
    const PPL=typeof SIDEL!=='undefined'&&typeof CROWD!=='undefined'?SIDEL:null; if(window.PARTY&&typeof RITES==='undefined') PARTY.flags(ctx,S,toS,SC,{el:EL1,hc:houseC(),half:VIEW/2,w:W,h:H});   /* (12-23) the home team's flags after a touchdown, behind everybody there and the posts; (12-24) they are one of the stadium's own shows now, by its list (v6-rites.js) */
    if(PPL) PPL.far(EL1,1); farPosts(EL1,nowS); if(typeof RITES!=='undefined'){ const [px,py]=toS(FC+4.7,EL1+.5); if(py>-20&&py<H+K*6) RITES.pole(ctx,px,py,K*4.6,SC); } if(PPL){ PPL.far(EL1,0); PPL.shade(EL1); } R(-3.1,EL0-.3,3.1,EL0-.05,'#F0CE26'); R(-.22,EL0-1.4,.22,EL0-.3,'#F0CE26');
  }
  /* (12-23) THE GROUND (v6-ground.js): the marks the game leaves, the light as it moves, weather coming in, what can be knocked over. Without that file the field is as it was. */
  const GRD=typeof makeGround==='function'?makeGround({S,ctx,toS,toY,SIDE,get DPR(){ return DPR; },get lean(){ return lean(); },burst:(x,y,n,o)=>burst(x,y,n,o),film:()=>FP,get W(){ return W; },get H(){ return H; },get K(){ return K; },get FC(){ return FC; },get SC(){ return SC; }}):null;
  let RAYCV=null;
  /* at night the sidelines sit outside the light: their turf is a good deal darker */
  function fieldPal(){ return GRD?GRD.pal(fieldPalOf):fieldPalOf(S.home||{}); }
  function fieldPalOf(h){ const P=fieldPal0(h); if(P.tm==='night'){ P.s1=mixC(P.s1,'#000000',.3); P.s2=mixC(P.s2,'#000000',.3); }   /* .45 until 12-24: nobody out there could be made out */ return P; }
  function fieldPal0(h){ const w=h.snow?'snow':h.rain?'rain':'', tm=h.time;
    if(w==='snow') return {w,tm,f1:'#869b91',f2:'#93a89e',s1:'#c7d0ce',s2:'#d2dad8'};
    if(w==='rain') return {w,tm,f1:'#19492a',f2:'#1c522e',s1:'#13321f',s2:'#163923'};
    if(tm==='day') return {w,tm,f1:'#256a37',f2:'#2c773f',s1:'#1c4a2d',s2:'#205233'};
    return {w,tm,f1:'#1F5A2E',f2:'#246335',s1:'#183f27',s2:'#1b4a2c'}; }
  /* (12-24) behind the card after your extra point the picture goes to your bench for a while: the man who scored is coming down the row (v6-sideline.js). Everything it borrows is put back before the frame is over */
  function benchShot(B){ const Q=['kick','P','togo','pops','fx','phase','carrier','press','ball'].map(k=>[k,S[k],k in S]), c0=[S.cam.x,S.cam.y], v0=[VIEW,K,SC];
    try{ Object.assign(S,{kick:null,P:[],togo:99,pops:[],fx:null,phase:'done',carrier:null,press:null,ball:{holder:null,air:null,x:0,y:0}}); VIEW=B.view; K=W/VIEW; SC=36/VIEW; S.cam.x=FC+B.sd*(SIDE+9.4-VIEW/2); S.cam.y=B.a-S.yd-(HV*.71-B.y)/K; draw(); }
    finally{ Q.forEach(([k,v,had])=>{ if(had) S[k]=v; else delete S[k]; }); S.cam.x=c0[0]; S.cam.y=c0[1]; [VIEW,K,SC]=v0; } }
  function draw(){ if(window.PARTY){ PARTY.S=S; PARTY.FC=FC; }
    if(!W||!S.ball) return;
    if(GRD) GRD.watch();
    WD=KNOB('oneWind',1)?S.kick&&S.kick.wind||windNow():null; if(typeof CROWD!=='undefined') CROWD.wind=WD?WD.x:null;
    if(S.kick){ const B=typeof SIDEL!=='undefined'?SIDEL.shot():null; if(B) benchShot(B); else drawFG3(); return; }   /* a field goal is seen from behind the kicker (12-08) */
    const SM=typeof STAGE!=='undefined'?STAGE.men(K,HV*.71,H):null;   /* (12-23) the warm-ups behind the kickoff card, the walk after the whistle (v6-stage.js) */
    stadium();
    const top=toY(0,0).y+2, bot=toY(0,H).y-2, [sl]=toS(FC-SIDE,0), [sr]=toS(FC+SIDE,0), [ox,oy]=toS(0,0), xl=Math.max(sl,0), xr=Math.min(sr,W);
    const back=-S.yd-10, front=S.goal+10, [,yb]=toS(0,back), [,yf]=toS(0,front);
    const PAL=fieldPal(); ctx.fillStyle=PAL.f1; ctx.fillRect(sl,yf,sr-sl,yb-yf);
    ctx.fillStyle=PAL.f2; for(let yd=Math.floor(bot/5)*5;yd<=top;yd+=5){ if(((Math.floor((S.yd+yd)/5))%2+2)%2) continue; const ya=toS(0,yd)[1], yb2=toS(0,yd+5)[1];
      const y0=Math.max(yf,Math.min(ya,yb2)), y1=Math.min(yb,Math.max(ya,yb2)); if(y1>y0) ctx.fillRect(sl,y0,sr-sl,y1-y0); }
    if(GRD) GRD.cover(sl,sr,yf,yb);
    if(PAL.wx||PAL.w){ const wv=PAL.wx||PAL.w; ctx.globalAlpha=PAL.wk??1; for(let i=0;i<70;i++){ const ay=hashU(i,5)*120-10, wx=FC+(hashU(i,9)-.5)*2*(SIDE-1.5), [px,py]=toS(wx,ay-S.yd); if(py<-20||py>H+20) continue; const w=(1.2+hashU(i,11)*2.4)*K, h=(.35+hashU(i,17)*.5)*K;
        ctx.fillStyle=wv==='rain'?'rgba(120,150,175,.16)':'rgba(240,244,246,.42)'; ctx.beginPath(); ctx.ellipse(px,py,w/2,h/2,0,0,P2); ctx.fill();
        if(wv==='rain'){ ctx.fillStyle='rgba(210,225,240,.14)'; ctx.fillRect(Math.round(px-w*.25),Math.round(py-h*.15),Math.round(w*.4),1); } } ctx.globalAlpha=1; }
    /* END ZONES: the home team's. Its colour, its name painted across each one, orange pylons at the corners */
    { const hc=houseC(), base=mixC(hc,'#000000',.22), name0=String((S.home&&S.home.name)||'GFL').toUpperCase(), ev=S.home&&S.home.event;
      [S.goal,-S.yd-10].forEach(a=>{ const name=ev&&a===S.goal?ev.label:name0; const [,e1]=toS(0,a+10),[,e0]=toS(0,a), im=S.home&&S.home.img, lg=im&&im.complete&&im.naturalWidth?im:null; if((e0<0||e1>H)&&ezOK(sr-sl)) ezAhead(name,hc,lg,sr-sl); if(e0<0||e1>H||!ezOK(sr-sl)) return;   /* a view that is no view (a card taller than the screen, a camera with no place) paints none and keeps none */
        ctx.fillStyle=base; ctx.fillRect(sl,e1,sr-sl,e0-e1); ctx.save(); try{ ctx.beginPath(); ctx.rect(sl,e1,sr-sl,e0-e1); ctx.clip();
        /* stripes, name and logo: one picture (ezArt), laid where the zone is */
        const E=ezArt(name,hc,lg,sr-sl), f=K/E.K, w=E.c.width/E.q*f, h=E.c.height/E.q*f; ctx.imageSmoothingEnabled=f!==1||E.q!==DPR; if(f===1) ctx.drawImage(E.c,Math.round(sl*DPR)/DPR,Math.round(e1*DPR)/DPR,w,h); else ctx.drawImage(E.c,sl,e1,w,h); }finally{ ctx.restore(); } ctx.textBaseline='alphabetic';
        const pw=Math.max(3,Math.round(K*.45)); ctx.fillStyle='#FF6A1C'; [[sl,e0],[sl,e1],[sr,e0],[sr,e1]].forEach(([x,y],i)=>{ if(!GRD||!GRD.gone(a===S.goal,i)) ctx.fillRect(Math.round(x-pw/2),Math.round(y-pw/2),pw,pw); }); }); EZR=Math.abs(K-EZK)<K*1e-4?EZR+1:0; EZK=K; EZB=0; }
    if(GRD) GRD.marks();
    fieldPaint(PAL,top,bot,sl,sr);
    around();
    /* (12-30) A DARK EDGE round the routes and the two lines, one pixel wide: on snow the blue and the yellow were as light as the ground (1.1 and 1.6 to 1), now each stands against its own edge on any ground. LE: its colour. By day it is lighter, so the grass stays light; in snow and rain and at night (ES 1) it has to hold more */
    const ES=PAL.tm==='night'?1:PAL.wx?PAL.wk:0, LE=KNOB('lineEdge',1)?'rgba(8,20,12,'+(.75+.13*ES).toFixed(2)+')':null;
    if((!S.ret||S.ret.kind==='onside'||S.ret.kind==='mypunt')&&S.P.length){ const [,los]=toS(0,0); if(LE){ ctx.fillStyle=LE; ctx.fillRect(sl,Math.round(los)-2,sr-sl,4); } ctx.fillStyle='#4C9EFF'; ctx.fillRect(sl,Math.round(los)-1,sr-sl,2); }
    if(S.press&&S.press.hold&&(S.phase==='live'||S.phase==='ret')&&S.gaps){ const sel=labGapAt(S.press.px,S.press.py); S.gaps.forEach(g=>{ const [gx,gy]=toS(g.x,g.y), a=sel===g?.95:.5, w=Math.max(12,K*1.3), h=Math.max(20,K*2.4);
      ctx.save(); ctx.shadowColor='rgba(74,222,128,'+a+')'; ctx.shadowBlur=14; ctx.fillStyle='rgba(74,222,128,'+(a*.75)+')'; ctx.beginPath(); ctx.roundRect(gx-w/2,gy-h/2,w,h,w/2); ctx.fill(); ctx.restore();
      if(sel===g){ ctx.strokeStyle='#ffffff'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.roundRect(gx-w/2-3,gy-h/2-3,w+6,h+6,w/2+3); ctx.stroke(); } }); }
    if(S.kline>17&&!S.ret&&S.goal>S.kline-17) kickLine(sl,sr);
    if(S.togo<S.goal){ const [,fd]=toS(0,S.togo); if(LE){ ctx.fillStyle=LE; ctx.fillRect(sl,Math.round(fd)-2,sr-sl,4); } ctx.fillStyle='#F0CE26'; ctx.fillRect(sl,Math.round(fd)-1,sr-sl,2); if(GRD) GRD.pulse(sl,sr,fd); }
    if(typeof SIDEL!=='undefined'){ ctx.save(); try{ SIDEL.line(); }catch(e){ if(!CRERR){ CRERR=1; console.error(e); } } ctx.restore(); }
    const OW=arr()?S.P.map(p=>[p.x,p.y]):null; if(OW) S.P.forEach(p=>{ p.x=p.x0; p.y=p.y0; });   /* (12-30) while they come on, the play is on the grass already: from where each man is going to stand */
    if((S.phase==='pre'||OW)&&S.P.length){ ctx.save(); ctx.lineJoin='round'; ctx.lineCap='round';
      /* the edge goes round every dash, not along the whole way (a dark band looks like a stick): dashes of its own, with flat ends. The coloured ones have round ends and are longer by their width than they say, so its dash is that much longer
         again plus a little (e), and the gap that is left stays open: 1.4 px, on the small dots 1.2. ink: over its dark edge a see-through colour would come out darker than it did on the grass, so it lets less through */
      const ink=c=>LE?c.replace(/[\d.]+(?=\)$)/,a=>(1-(1-a)*(.5-.2*ES)).toFixed(2)):c, path=(pts,col,w,dash)=>{ const Q=pts.map(q=>toS(q[0],q[1])), [ax,ay]=Q[Q.length-2], [bx,by]=Q[Q.length-1], an=Math.atan2(by-ay,bx-ax), co=Math.cos(an), si=Math.sin(an),
          line=()=>{ ctx.beginPath(); Q.forEach(([a,b],i)=>{ i?ctx.lineTo(a,b):ctx.moveTo(a,b); }); ctx.stroke(); }, head=()=>{ ctx.beginPath(); ctx.moveTo(bx+co*3,by+si*3); ctx.lineTo(bx-co*5-si*4,by-si*5+co*4); ctx.lineTo(bx-co*5+si*4,by-si*5-co*4); ctx.closePath(); };
        if(LE){ const [a,b]=dash, e=a?clamp((b-w-1.4)/2,.2,.5):0; ctx.strokeStyle=LE; ctx.lineCap='butt'; ctx.lineWidth=w+2; if(a){ ctx.setLineDash([a+w+e*2,b-w-e*2]); ctx.lineDashOffset=w/2+e; } line(); ctx.setLineDash([]); ctx.lineDashOffset=0; ctx.lineCap='round'; ctx.lineWidth=2; head(); ctx.stroke(); }
        ctx.strokeStyle=ctx.fillStyle=ink(col); ctx.lineWidth=w; ctx.setLineDash(dash); line(); ctx.setLineDash([]); head(); ctx.fill(); };
      S.P.forEach(p=>{ if(!p.route) return; let ox=p.x, oy=p.y;
        if(S.mot&&S.mot.p===p){ path([[p.x,p.y],S.mot.to],'rgba(76,158,255,.55)',1.4,[2,3]); [ox,oy]=S.mot.to; }
        path([[ox,oy],...p.route.map(([rx,ry])=>[ox+rx,oy+ry])],p.custom?'rgba(255,255,255,.92)':'rgba(76,158,255,.7)',p.custom?2:1.6,p.custom?[]:[5,4]);
        if(p.optR&&!p.custom){ const e=p.route[p.route.length-1]; [-1,1].forEach(s=>path([[ox+e[0],oy+e[1]],[ox+e[0]+s*5,oy+e[1]+.6]],'rgba(76,158,255,.7)',1.6,[5,4])); } });
      if(S.scr&&!S.runCall) S.P.forEach(p=>{ if(p.scrSpot) path([[p.x,p.y],[p.x,p.y-1.1],p.scrSpot],'rgba(255,255,255,.5)',1.4,[3,4]); });
      if(S.selR&&!S.drawR){ const [a,b]=toS(S.selR.x,S.selR.y); ctx.strokeStyle='#ffffff'; ctx.lineWidth=2; ctx.setLineDash([3,3]); ctx.beginPath(); ctx.arc(a,b-4,16,0,Math.PI*2); ctx.stroke(); ctx.setLineDash([]); }
      if(S.drawR&&S.drawR.pts.length>1) path(S.drawR.pts,'rgba(255,255,255,.95)',2.4,[]);
      if(S.jet){ const J=S.jet, PLj=PLAYS[S.call], d=PLj.jdir||PLj.dir; path([[J.x,J.y],[PLj.jsnap!=null?PLj.jsnap:d*JET_SNAP,JET_Y],[0,JET_Y]],'rgba(255,142,28,.85)',1.8,[4,4]);
        if(PLj.fake) path([[S.RB.x,S.RB.y],...PLj.path.map(([x,y],i,a)=>i===a.length-1?[x,y+1]:[x,y])],'rgba(255,142,28,.85)',2.2,[]); else path([[0,JET_Y],...PLj.path.map(([x,y],i,a)=>i===a.length-1?[x,y+1]:[x,y])],'rgba(255,142,28,.85)',2.2,[]);
        if(PLj.rev){ const e=PLj.path[PLj.path.length-1]; path([e,...PLj.rev.path.map(([x,y],i,a)=>i===a.length-1?[x,y+1]:[x,y])],'rgba(255,142,28,.85)',2.2,[]); } }
      else if(S.runCall&&S.RB) path([PLAYS[S.call].qb?[S.QB.x,S.QB.y]:[S.RB.x,S.RB.y],...PLAYS[S.call].path.map(([x,y],i,a)=>i===a.length-1?[x,y+1]:[x,y])],'rgba(255,142,28,.85)',2.2,[]);
      if(S.mot&&S.runCall) path([[S.mot.p.x,S.mot.p.y],...(S.mot.dip>1?[[S.mot.p.x+(S.mot.to[0]-S.mot.p.x)/S.mot.dip,S.mot.to[1]]]:[]),S.mot.to],'rgba(255,142,28,.7)',1.4,[2,3]);   /* (12-29) a receiver coming in to block */
      if(S.read&&PLAYS[S.call].read) path([[S.QB.x,S.QB.y],...PLAYS[S.call].read.keep.map(([x,y],i,a)=>i===a.length-1?[x,y+1]:[x,y])],'rgba(255,142,28,.7)',1.8,[4,4]);
      /* the lab: each play's blocking, faint and under the players, every mark ending in a flat bar */
      if(S.runCall&&LAB_ON()){ const blk=(pts,col,w,dash)=>{ ctx.strokeStyle=col; ctx.lineWidth=w; ctx.setLineDash(dash); ctx.beginPath(); pts.forEach(([x,y],k)=>{ const [a,b]=toS(x,y); k?ctx.lineTo(a,b):ctx.moveTo(a,b); }); ctx.stroke(); ctx.setLineDash([]);
          const [ax,ay]=toS(...pts[pts.length-2]), [bx,by]=toS(...pts[pts.length-1]), an=Math.atan2(by-ay,bx-ax), px=-Math.sin(an)*5, py=Math.cos(an)*5;
          ctx.beginPath(); ctx.moveTo(bx-px,by-py); ctx.lineTo(bx+px,by+py); ctx.stroke(); };
        const W='rgba(253,254,252,.38)', Wd='rgba(253,254,252,.26)', O='rgba(255,142,28,.45)';
        S.eng.forEach(e=>{ const end=[e.d.x+(e.push||0)*.85,e.d.y+.05]; blk([[e.o.x,e.o.y+.2],end],W,1.5,[]);
          if(e.o2){ blk([[e.o2.x,e.o2.y+.2],end],W,1.5,[]); if(e.climbTo) blk([[e.d.x,e.d.y+.3],[e.climbTo.x,e.climbTo.y-.5]],Wd,1.3,[3,4]); } });
        S.P.forEach(p=>{ const [bx,by]=S.mot&&S.mot.p===p?S.mot.to:[p.x,p.y]; if(p.pull) blk([[bx,by],...p.pull.pts],O,1.6,[4,4]); else if(p.climb&&p.side==='o') blk([[bx,by+.3],[p.climb.x,p.climb.y-.5]],p.crk?O:Wd,p.crk?1.6:1.3,[3,4]); }); }
      ctx.restore(); }
    if(OW) S.P.forEach((p,i)=>{ [p.x,p.y]=OW[i]; });
    /* THE LIGHT, over the stands and the field alike: a warm sun by day, a low orange sun at dusk, under the lights at
       night (a glow from the light towers above), and a grey wash in the rain */
    if(GRD){ if(!lean()) GRD.light(); } else { const h=S.home||{}, tm=h.time; if(tm==='day'&&!h.rain&&!h.snow){ ctx.fillStyle='rgba(255,244,210,.05)'; ctx.fillRect(0,0,W,H); }
      if(tm==='dusk'){ const g=ctx.createLinearGradient(0,0,W,H*.6); g.addColorStop(0,'rgba(255,140,50,.20)'); g.addColorStop(.55,'rgba(230,90,70,.10)'); g.addColorStop(1,'rgba(70,30,110,.18)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
        if(!h.rain&&!h.snow){ const sg=ctx.createRadialGradient(W*.05,-H*.05,4,W*.05,-H*.05,H*.55); sg.addColorStop(0,'rgba(255,214,140,.32)'); sg.addColorStop(.35,'rgba(255,170,90,.12)'); sg.addColorStop(1,'rgba(255,170,90,0)'); ctx.fillStyle=sg; ctx.fillRect(0,0,W,H); } }
      if(h.rain){ ctx.fillStyle='rgba(28,42,62,.2)'; ctx.fillRect(0,0,W,H); } }
    const RF=window.PARTY&&!SM?PARTY.under(ctx,S,toS,SC,K,H,HV):null;   /* (12-23) the official, under everybody; (12-24) after the play in his turn with the others */
    const u=PU*SC;
    const E=S.fx&&S.fx.scene&&S.t-S.fx.t0<endOf(S.fx)?S.fx:null, EA=E&&S.t-E.t0<endOf(E,1);   /* EA: the man who made it is still in the drawing */
    const dk=p=>p.y-(p===S.catcher&&CATCHING.has(p.state)?3:0)-(CELS.has(p.state)?1e4:0)-(p.pileZ||0)*.35;
    /* (12-11) the screen box of every scene drawn this frame: the callouts keep out of it */
    let SB=null; const sbU=()=>{ const b=drawScene.box; if(!b) return; SB=SB?{x0:Math.min(SB.x0,b.x0),x1:Math.max(SB.x1,b.x1),y0:Math.min(SB.y0,b.y0),y1:Math.max(SB.y1,b.y1)}:{...b}; drawScene.box=null; };
    const XE=typeof ENTRY!=='undefined'?ENTRY.men(S.t):null, XR=typeof RITES!=='undefined'?RITES.men():null, XT=XE&&XR?[...XE,...XR]:XE||XR;   /* (12-23) the people of the entrance, in among the men (v6-entry.js) */
    /* (12-23) a ball lying still on the grass after the play with a man standing in front of it goes under him, not over his helmet */
    const looseBall=()=>{ if(S.loose&&(S.loose.d||S.loose.o)&&window.PARTY) PARTY.loose(ctx,S,toS,SC,drawBall); else if(S.loose&&S.t>=S.loose.t0&&!(GRD&&GRD.loose(S.loose))){ const L=S.loose, k=clamp((S.t-L.t0)/.7,0,1), [bx,by]=toS(L.x0+(L.to.x-L.x0)*k,L.y0+(L.to.y-L.y0)*k); drawBall(ctx,bx,by,2+Math.abs(Math.sin(k*Math.PI*2.5))*(1-k)*24+(L.h0||0)*PU*SC*(1-k)*(1-k),SC,k*9); } };
    let GB=null; if(!SM&&S.phase==='done'){ const h=S.ball.holder, L=S.loose, q=h?(S.result&&h.ballOf===S.result?h.ballAt:null):L&&S.t-L.t0>1.3?L.to:null;
      if(q&&S.P.some(m=>m!==h&&!CELS.has(m.state)&&m.y<q.y&&(q.y-m.y)*K<44*SC&&Math.abs(m.x-q.x)*K<15*SC)) GB={x:q.x,y:q.y,own:!!h,xt:h?(c,X,Y)=>drawBall(c,X,Y,2.5*SC,SC,0,false):looseBall}; }
    (SM||[...S.P,...(XT||[]),...(GB?[GB]:[]),...(RF?[RF]:[])]).sort((a,b)=>dk(b)-dk(a)).forEach(p=>{ if(p.xt){ const [X,Y]=toS(p.x,p.y); p.xt(ctx,X,Y,SC); return; }
      const mo=offOf(p), [x,y]=toS(p.x+(mo?mo[0]:0),p.y+(mo?mo[1]:0));   /* (12-23) a beaten man lies where his scene left him */
      if(E&&((p===E.a&&EA)||(p===E.c2&&E.v&&window.MOVES&&MOVES.on&&MOVES.VAR[E.v]&&MOVES.VAR[E.v].C))) return;
      const PS=S.ps;
      if(PS&&p===PS.a) return;
      if(PS&&p===PS.b){ const [ax,ay]=toS(PS.ax,PS.ay), hand=drawScene(ctx,PS.kind,S.t-PS.t0,ax,ay,PS.sdir,SC,{A:PS.who.A?{k:kitOf(PS.a),si:PS.who.A.si}:null,B:{k:kitOf(PS.b),si:PS.who.B.si},/* (12-24) his kit as he is drawn now: a film from the snow, played on a dry field, named one that was never made */at:PS.fr?{A:PS.fr[0]&&{p:PS.a,x:PS.fr[0][0],y:PS.fr[0][1],h:PS.fr[0][2]},B:{p:PS.b,x:PS.fr[1][0],y:PS.fr[1][1],h:PS.fr[1][2]}}:null,c0:PS.c0,toS}); sbU();
        if(hand&&(S.ball.holder===PS.a||S.ball.holder===PS.b)&&!reaching(S.ball.holder)) drawBall(ctx,hand[0],ay,Math.max(2,ay-hand[1]),SC,0,true); return; }
      const Q=S.seq&&S.seq.scene?S.seq:null;
      if(Q&&p===Q.b) return;
      if(Q&&p===Q.a){ const [ax,ay]=toS(Q.ax,Q.ay), si=q=>q.si!=null?q.si:((q.num||0)*7)%SKIN.length;
        const hand=drawScene(ctx,Q.name,S.t-Q.t0,ax,ay,Q.sdir,SC,{A:{k:kitOf(Q.b),si:si(Q.b)},B:{k:kitOf(Q.a),si:si(Q.a)},lat:Q.L||1,sc:Q,nb:S.ball.holder!==p}); sbU();
        if(S.ball.holder===p&&hand&&!reaching(p)) drawBall(ctx,hand[0],ay,Math.max(2,ay-hand[1]),SC,0,true);
        return; }
      if(E&&p===E.b){ const [ax,ay]=toS(E.ax,E.ay-(E.drv||0)*Math.max(0,1-(S.t-E.t0)/.35)), si=q=>q.si!=null?q.si:((q.num||0)*7)%SKIN.length;
        const hand=drawScene(ctx,E.kind,S.t-E.t0,ax,ay,E.sdir,SC,{A:EA?{k:kitOf(E.a),si:si(E.a)}:null,B:{k:kitOf(E.b),si:si(E.b)},C:E.c2?{k:kitOf(E.c2),si:si(E.c2)}:null,at:{A:{p:E.a,x:E.a.x,y:E.a.y},B:{p:E.b,x:E.b.x,y:E.b.y}},toS,sc:E,nb:S.ball.holder!==p||reaching(p)}); sbU();
        if(S.ball.holder===p&&hand&&!reaching(p)) drawBall(ctx,hand[0],ay,Math.max(2,ay-hand[1]),SC,0,true);
        return; }
      if(p._st!==p.state){ p._st=p.state; p._st0=S.t; } const age=S.t-(p._st0||0);
      let st=p.state, fr=p.fxd?(p.ff||0):(st==='run'?p.ph%8:0), face=p.facing, lift=0;
      if(p.lk&&(st==='run'||st==='stance')) face=p.lk; if(p.bkp&&st==='run') fr=(8-fr)%8;
      const snapUp=p===S.QB&&S.snapV&&S.phase==='live'&&S.ball.holder===p&&S.t<S.snapV.d;   /* (12-23) the snap is on its way to him */
      /* frames: a one-off plays through by time, a loop alternates */
      if(ONESHOT[st]) fr=stageOf(ONESHOT[st],age); else if(LOOP.has(st)) fr=Math.floor(age/.12)%2;
      if(st==='slip'&&age>.34){ st='downB'; fr=1; }
      if(st==='catch') fr=(p.ph%8)+100*(p.tuck&&S.t-p.tuck<.6?1+stageOf([.07],age):stageOf(ONESHOT.catch,age));
      if(st==='throw'){ fr=1+Math.min(2,Math.floor((S.t-(p.throw0||0))/(p.throwIv||.1))); if(p.throwStyle==='jump') lift=Math.max(0,Math.sin(Math.PI*clamp((S.t-p.throw0)/.4,0,1)))*12; }
      else if(p===S.QB&&S.ball.holder===p&&(!S.runCall||S.rpoPull)&&S.phase==='live'&&st==='stance'&&!snapUp){ st='throw'; fr=0; }
      if(st==='leap') lift=Math.max(0,Math.sin(Math.PI*clamp((S.t-p.leap0-.06)/.32,0,1)))*(p.leapH||16);
      if(p.lift) lift=p.lift;
      if(st==='celebrate'){ fr=Math.floor((S.t-p.cele0)/.22)%2; lift=Math.abs(Math.sin((S.t-p.cele0)*Math.PI/.44))*12; }
      else if(st==='spike'){ st='throw'; fr=S.t-p.cele0<.15?1:3; }
      else if(st==='dance'){ st=Math.floor((S.t-p.cele0)/.25)%2?'reach':'oneHand'; lift=Math.floor((S.t-p.cele0)/.25)%2?3:0; }
      else if(st==='sky'){ st='catch'; fr=0; }
      else if(st==='ballUp') st='oneHand';   /* (12-08) up out of the onside pile with it */
      else if(st==='cross'){ st='throw'; fr=0; }
      if(st==='reach'&&(face==='up'||face==='down')) face=p.reachL?'upL':'up';
      /* WAITING ON A LOB he doesn't freeze: under the ball he chops his feet, then reaches for it as it comes down */
      { const BA=S.ball.air; if(BA&&p===S.tgt&&!p.down&&!p.fxd&&(st==='run'||st==='stance')&&Math.hypot(p.vx,p.vy)<1.2){ if(BA.t0+BA.dur-S.t<.32){ st='reach'; fr=0; } else { st='run'; fr=Math.floor(S.t*16)%8; } } }
      if(S.knee&&(st==='stance'||st==='stance3')&&p!==S.QB&&(S.phase==='live'||S.phase==='done')){ const q=kneeMan(p,st,face); st=q[0]; fr=q[1]; face=q[2]; }
      if(p.plantUntil&&S.t<p.plantUntil&&st==='run'){ st='plant'; fr=0; }
      if(st==='plant'&&(face==='up'||face==='down')) face=p.plantDir<0?'upL':'up';
      /* PAINTED, second pass: the looser falls, dives, catches and get-ups pick their own drawing by their own clock (v6-painted.js) */
      if(window.paintedFrame){ const q=paintedFrame(p,st,fr,face,S.t,lift,S.ball.holder===p&&S.phase!=='pre',S.fx); st=q[0]; fr=q[1]; face=q[2]; lift=q[3]; }
      if(LYING.has(st)||st==='slide'||st==='tdFall'||st==='getup'||st==='getupS') p.grd=1;
      if(S.knee&&p===S.QB&&st==='kneel'){ const k=kneeDown(); if(k){ st='getup'; fr=k; } }
      if(!p.grd&&p.side==='o'&&!lean()) fast(p,x,y);
      /* a ring under his feet in his tier's colour; on a kick, a punt or an onside kick only the
         returner's (user 12-10: "no need for rings for ratings on the kick off", "the returner can have their ring under them") */
      const upW=st==='tWall'&&p.cele0!=null&&S.t-p.cele0>.25&&S.t-p.cele0<2.6;   /* (12-24) up in the front row: nothing of his is left lying on the grass below */
      if(!LYING.has(st)&&!upW&&p.pos!=='OL'&&(!S.ret||p===S.ret.R)){ ctx.strokeStyle=p.purp?PURPC:TIERC[TIER(p.r)]; ctx.lineWidth=2; ctx.beginPath(); ctx.ellipse(Math.round(x),Math.round(y)+1,13*SC/1.5,4.5*SC/1.5,0,0,P2); ctx.stroke(); }
      /* (12-21) HE WON AT THE BREAK: a ring goes out from under him, so you know to throw it */
      if(p.winT&&S.t-p.winT<.8&&p.side==='o'&&!LYING.has(st)){ const k=(S.t-p.winT)/.8; ctx.strokeStyle='rgba(253,254,252,'+(.9*(1-k)).toFixed(2)+')'; ctx.lineWidth=2.5; ctx.beginPath(); ctx.ellipse(Math.round(x),Math.round(y)+1,(13+k*12)*SC/1.5,(4.5+k*4)*SC/1.5,0,0,P2); ctx.stroke(); }
      if(GRD){ if(!LYING.has(st)) GRD.shade(x,y); } else if(S.home&&S.home.time==='night'&&!LYING.has(st)){ ctx.fillStyle='rgba(20,8,30,.27)'; [[1,1],[-1,1],[1,-1],[-1,-1]].forEach(([dx,dy])=>{ ctx.beginPath(); ctx.ellipse(x+dx*8*SC,y+dy*1.4*SC,10*SC,1.9*SC,dx*dy*.18,0,P2); ctx.fill(); }); }   /* four lights, four shadows, in the dusk shadow's style */
      if(!GRD&&S.home&&S.home.time==='dusk'&&!S.home.rain&&!S.home.snow&&!LYING.has(st)){ ctx.fillStyle='rgba(30,10,40,.22)'; ctx.beginPath(); ctx.ellipse(x+10*SC,y+SC*.3,13*SC,2.2*SC,.18,0,P2); ctx.fill(); }   /* the low sun throws a long shadow */
      /* PAINTED: with the ball in his arms the run is the carry and the throw the throw with the ball, painted in */
      if(window.paintedBall&&S.ball.holder===p&&S.phase!=='pre'&&!(S.bobble&&S.bobble.r===p&&S.t-S.bobble.t0<.45)&&!snapUp&&!(S.pitchV&&p===S.carrier&&S.t-S.pitchV.t0<.32)){ if(st==='run') st='carry'; else if(st==='throw') st='throwB'; }
      if(snapUp){ const V=S.snapV, k=S.t/V.d, [qx,qy]=toS(V.x,V.y); drawBall(ctx,qx+(x+19*u-qx)*Math.sqrt(k),qy+(y-qy)*k,(16+34*k+Math.sin(k*Math.PI)*8)*u,SC,k*5,false); }   /* past his right shoulder into his hands, where it is then carried */
      drawPlayer(ctx,kitOf(p),p.num,x,y,face,st,fr,SC,lift,p.si);
      if(p.ctr&&/^(pre|motion|regroup)$/.test(S.phase)&&p.state==='stance3') drawBall(ctx,x,y,2.5*SC,SC*.8,0,true);   /* (12-23) the ball sits between the center's feet until the snap */
      if(S.home&&S.home.snow&&!LYING.has(st)&&st!=='slide'&&st!=='tdFall') breath(p,x,y,face,lift,st,fr); else if(S.home&&S.home.cold&&!S.home.rain&&!S.home.snow&&S.phase!=='live'&&S.phase!=='ret'&&!LYING.has(st)&&st!=='slide'&&st!=='tdFall') breath(p,x,y,face,lift,st,fr);   /* (12-30) on a cold dry day between the plays only */
      if(STA_ON&&p.ri!=null&&p.side==='o'&&!LYING.has(st)&&!upW){ const v=STA[p.ri]/100, w=Math.round(24*SC/1.5), h=Math.max(3,Math.round(3.2*SC/1.5)), bx=Math.round(x-w/2), by=Math.round(y+7.5*SC/1.5);
        ctx.fillStyle='rgba(8,9,11,.8)'; ctx.fillRect(bx-1,by-1,w+2,h+2); ctx.fillStyle=v>.6?'#4ade80':v>.3?'#F0CE26':'#D9325E'; ctx.fillRect(bx,by,Math.max(1,Math.round(w*v)),h); }
      /* (12-10) HIS KIND OF PLAYER under his ring: his tag's icon, dark on a small plate in his tier's colour, as on his card (below the stamina bar when it shows) */
      if(p.tag&&(p.side==='o'||p.them)&&!LYING.has(st)&&!upW&&(!S.ret||p===S.ret.R)){ const sz=Math.max(13,Math.round(17*SC/1.5)), pl=tagPlate(p.tag,p.purp?PURPC:TIERC[TIER(p.r)],sz); if(pl){ const ringB=y+1+4.5*SC/1.5, staB=STA_ON&&p.ri!=null?Math.round(y+7.5*SC/1.5)+Math.max(3,Math.round(3.2*SC/1.5))+1:ringB; const x0=Math.round(x-sz/2), y0=Math.round(Math.max(ringB,staB)+2); ctx.drawImage(pl,x0,y0,sz,sz); if(p.skl){ const p2=tagPlate(p.skl,p.purp?PURPC:TIERC[TIER(p.r)],sz,true); if(p2) ctx.drawImage(p2,x0+(p.sklS||1)*(sz+1),y0,sz,sz); } } }   /* never smaller than 13px, so it reads on a phone. (try-out) his skill beside it, dark, on the side where nobody stands (the plays lie over the grass under it) */
      if(p.ktag&&p.side==='d'&&!S.ret&&(S.phase==='pre'||S.phase==='motion'||S.phase==='regroup'||S.phase==='live'&&S.t<1.2)&&!LYING.has(st)){ const sz=Math.max(13,Math.round(17*SC/1.5)), pl=tagPlate(p.ktag,TIERC[TIER(p.r)],sz); if(pl) ctx.drawImage(pl,Math.round(Math.max(3,Math.min(W-sz-3,x-sz/2))),Math.round(y-HEADTOP*SC-sz),sz,sz); }   /* (try-out kChar, kShadow) over his head, clear of the helmet (12-24, Bryan: "covering up the players' heads"): he faces you, and a man in front hides his feet; never off the edge of the picture, where the outside corners stand */
      /* the ball stays in his arms, wherever his body is: falling, down, on his back, laid out */
      if(S.ball.holder===p&&S.phase!=='pre'&&!(window.paintedBall&&paintedBall(st,fr))){ const d=face==='left'||face==='upL'||face==='upLeft'||face==='downLeft'?-1:1, side=face==='left'||face==='right'||/^(up|down)(Left|Right)$/.test(face), q=null;
        const bb=S.bobble&&S.bobble.r===p&&S.t-S.bobble.t0<.45?(S.t-S.bobble.t0)/.45:-1;
        if(snapUp) return;
        if(S.pitchV&&p===S.carrier&&S.t-S.pitchV.t0<.32){ const k=(S.t-S.pitchV.t0)/.32, [qx,qy]=toS(S.pitchV.x,S.pitchV.y); drawBall(ctx,qx+(x-qx)*k,qy+(y-qy)*k,(62+Math.sin(k*Math.PI)*30)*u,SC,k*6,false); }
        else if(p.state==='ballUp'&&window.handPoint){ const h=handPoint(st,fr,face,SC); drawBall(ctx,x+h[0],y,Math.max(2,-h[1]+lift),SC,0,true); }
        else if(bb>=0) drawBall(ctx,x,y,60*u+(S.bobble.tip?Math.sin(bb*Math.PI)*34:Math.abs(Math.sin(bb*Math.PI*2))*18)+lift,SC,bb*7,true);
        else if(CATCHING.has(st)&&(p===S.catcher||p===S.picker)){ const h=handPoint(st,fr,face,SC); drawBall(ctx,x+h[0],y,Math.max(2,-h[1]+lift),SC,0,true); }
        else if(S.result&&(FDCS.has(st)||(p.ballAt&&p.ballOf===S.result))&&(p.ballAt&&p.ballOf===S.result||Math.hypot(p.vx||0,p.vy||0)<.6)){
          if(!(p.ballAt&&p.ballOf===S.result)){ p.ballAt={x:p.x+(p.ballSd||1)*13*SC/K,y:p.y-.3}; p.ballOf=S.result; }
          if(!GB||!GB.own){ const [bx,by]=toS(p.ballAt.x,p.ballAt.y); drawBall(ctx,bx,by,2.5*SC,SC,0,false); } }
        else if((FDCS.has(st)||st==='spinMove')&&window.handPoint){ const h=handPoint(st,fr,face,SC); drawBall(ctx,x+h[0],y,Math.max(2,-h[1]+lift),SC,0,true); }
        else if(st==='kneel'&&window.handPoint){ const h=handPoint(st,fr,face,SC); drawBall(ctx,x+h[0],y,Math.max(2,-h[1]+lift),SC,0,true); }
        else if(q) drawBall(ctx,x+d*q[0]*u,y,Math.max(2,q[1]*u),SC,0,true);
        else if(LYING.has(st)||st==='getup'||st==='getupS'){ const h=handPoint(st,fr,face,SC); drawBall(ctx,x+h[0],y,Math.max(2,-h[1]+lift),SC,0,true); }
        else if(p===S.QB&&!S.carrier) drawBall(ctx,x+9*u,y,70*u+lift,SC,-1.1,true);
        else drawBall(ctx,x+(side?d*10:-11)*u,y,56*u+lift,SC,side?-d*.45:-.9,true); } });
    if(window.PARTY) PARTY.over(ctx,S,toS,SC);
    if(GRD) GRD.rays(); else if(S.home&&S.home.time==='night'){ const cw=ctx.canvas.width, chh=ctx.canvas.height, BASE=[92,100,132];
      if(!RAYCV||RAYCV.width!==cw||RAYCV.height!==chh){ RAYCV=document.createElement('canvas'); RAYCV.width=cw; RAYCV.height=chh; }
      const rx=RAYCV.getContext('2d'), mix=v=>'rgb('+BASE.map(c=>Math.round(c+(255-c)*v)).join(',')+')';
      rx.setTransform(1,0,0,1,0,0); rx.globalCompositeOperation='source-over'; rx.fillStyle=mix(0); rx.fillRect(0,0,cw,chh); rx.setTransform(cw/W,0,0,chh/H,0,0); rx.globalCompositeOperation='lighten';
      const ya=toY(0,H).y, yb=toY(0,0).y, LAY=[[25,.3],[21,.5],[17,.68],[13,.84],[9,1]];
      for(let ab=-40;ab<=140;ab+=20){ [[-1,0],[1,0]].forEach(([sd,off])=>{ const yy=ab+off-S.yd; if(yy<ya-30||yy>yb+30) return; const sx=FC+sd*(SIDE+5), ex=FC-sd*14, [x0]=toS(sx,yy), [x1]=toS(ex,yy), edge=5/(SIDE+19);
          LAY.forEach(([hh,v])=>{ const [,t1]=toS(ex,yy+hh), [,b1]=toS(ex,yy-hh), [,t0]=toS(sx,yy+hh*.16), [,b0]=toS(sx,yy-hh*.16);
            const g=rx.createLinearGradient(x0,0,x1,0); g.addColorStop(0,mix(0)); g.addColorStop(edge,mix(v)); g.addColorStop(.6,mix(v*.8)); g.addColorStop(1,mix(0));
            rx.fillStyle=g; rx.beginPath(); rx.moveTo(x0,t0); rx.lineTo(x1,t1); rx.lineTo(x1,b1); rx.lineTo(x0,b0); rx.closePath(); rx.fill(); }); }); }
      ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalCompositeOperation='multiply'; ctx.drawImage(RAYCV,0,0); ctx.restore(); }
    if(GRD) GRD.over();
    if(XE) ENTRY.over(ctx,W,H,toS,S.t);
    if(!lean()){ if(typeof RITES!=='undefined') RITES.over(ctx,W,H,toS,K,SC); if(typeof CROWD!=='undefined') CROWD.glow(ctx); }   /* phones and flashes are lights: over the night, not under it */
    if(S.ret&&!SM) drawRet();
    const air=S.ball.air; if(air){
      /* it comes in at the hands of the man it is thrown to: chest high, or overhead when he goes up for it */
      let hz=32; { let n=null, nd=2.6; for(const p of S.P){ if(p.down) continue; const e=Math.hypot(p.x-air.to.x,p.y-air.to.y); if(e<nd){ nd=e; n=p; } } if(n) hz+=clamp((2.6-nd)/1.2,0,1)*(46+(n.state==='leap'?70*clamp((S.t-(n.leap0||0))/.14,0,1):0)); }
      const f=clamp((S.t-air.t0)/air.dur,0,1), A=clamp((air.arc||2)*K*.85,6,140), x=air.from.x+(air.to.x-air.from.x)*f, y=air.from.y+(air.to.y-air.from.y)*f, HB=window.PARTY?PARTY.airBall(S,air,SC,u,hz*u):null, [bx0,by]=toS(x,y), bx=bx0+(HB?HB.x:0), [fx,fy]=toS(air.from.x,air.from.y), [tx,ty]=toS(air.to.x,air.to.y);
      const [ax,ay]=toS(air.aim.x,air.aim.y); ctx.strokeStyle='rgba(76,158,255,.85)'; ctx.lineWidth=1.5; ctx.beginPath(); ctx.arc(ax,ay,6,0,P2); ctx.stroke();
      const up=g=>Math.sin(g*Math.PI)*A+u*(72-40*g+(hz-32)*g*g*g), lift=up(f)+(HB?HB.y:0), dl=Math.PI*Math.cos(f*Math.PI)*A+u*(3*(hz-32)*f*f-40);
      /* (12-11) a Laser: a beam from his hand to the spot, fading as the ball goes, a red sight on the spot and the ball lit
         red; a Rocket: a tail of fire behind it, and no ghost balls */
      if(air.laser){ ctx.save(); ctx.globalAlpha=.45; ctx.fillStyle='#FF2D55'; ctx.beginPath(); ctx.arc(bx,by-lift,7*SC,0,P2); ctx.fill(); ctx.restore(); }   /* (12-11, user) the ball lit red; no beam */
      if(air.rocket&&f>0){ ctx.save(); for(let k=12;k>=1;k--){ const g=Math.max(0,f-k*.018), gx=air.from.x+(air.to.x-air.from.x)*g, gy=air.from.y+(air.to.y-air.from.y)*g, [sx,sy]=toS(gx,gy), l=up(g), j=(Math.random()-.5)*2*SC;
          ctx.globalAlpha=(1-k/13)*.85; ctx.fillStyle=k<3?'#FFF3B0':k<6?'#FFC83D':k<9?'#FF8A1C':'#D9321C'; ctx.beginPath(); ctx.arc(sx+j,sy-l+j,(1.2+(13-k)*.32)*SC,0,P2); ctx.fill(); }
        ctx.globalAlpha=.5; ctx.fillStyle='#FFB020'; ctx.beginPath(); ctx.arc(bx,by-lift,6*SC,0,P2); ctx.fill(); ctx.restore(); }
      if((air.power||0)>.6&&f>0&&!air.rocket){ for(let k=1;k<=4;k++){ const g=Math.max(0,f-k*.035), gx=air.from.x+(air.to.x-air.from.x)*g, gy=air.from.y+(air.to.y-air.from.y)*g, [sx,sy]=toS(gx,gy);
        ctx.globalAlpha=.42-k*.09; drawBall(ctx,sx,sy,up(g),SC,Math.atan2((ty-fy)-dl,tx-fx),true); } ctx.globalAlpha=1; }
      if(!HB||!HB.hide) drawBall(ctx,bx,by,lift,SC,Math.atan2((ty-fy)-dl,tx-fx)); }   /* (12-23) until it leaves his hand it is painted in it */
    if(S.parts&&S.parts.length&&!lean()){ for(const p of S.parts){ if(p.u) continue; const [x,y]=toS(p.x,p.y), al=Math.max(0,1-p.age/p.life), yy=y-p.z*K*.6;
        if(p.sh==='ring'){ const r=(p.r0+p.gr*p.age)*K; ctx.globalAlpha=al*.9; ctx.strokeStyle=p.col; ctx.lineWidth=Math.max(1.5,2.2*SC*al+.5); ctx.beginPath(); ctx.ellipse(x,yy,r,r*.42,0,0,P2); ctx.stroke(); }   /* (12-11) a shock ring on the grass */
        else if(p.sh==='puff'){ ctx.globalAlpha=al*.45; ctx.fillStyle=p.col; ctx.beginPath(); ctx.arc(x,yy,p.s*SC*.6+p.gr*p.age*K*.5,0,P2); ctx.fill(); }   /* (12-11) a puff of smoke */
        else { ctx.globalAlpha=al; ctx.fillStyle=p.col; ctx.fillRect(Math.round(x-p.s/2),Math.round(yy-p.s/2),p.s,p.s); } } ctx.globalAlpha=1; }
    if(S.stretch&&S.t>=S.stretch.t0){ const R=S.stretch, k=clamp((S.t-R.t0)/.5,0,1), e=1-Math.pow(1-k,3), [cx,cy]=toS(R.x,R.y), [,gl]=toS(0,S.goal), gy=toS(0,R.y1)[1], lift=Math.round(16*SC),
        by=cy+(gy-cy)*e, c=R.c, tone=SKIN[((c.si!=null?c.si:((c.num||0)*7))%SKIN.length+SKIN.length)%SKIN.length], y0=Math.round(cy-lift*.55), y1=Math.round(by-lift), w=Math.max(4,Math.round(3.2*SC));
      /* the goal line lights up under the ball once it gets there: green over it, red short of it */
      if(k>=1){ const hw=Math.round(22*SC); ctx.fillStyle=R.ok?'#4ade80':'#D9325E'; ctx.fillRect(Math.round(cx-hw),Math.round(gl)-1,hw*2,3); }
      ctx.fillStyle='rgba(8,9,11,.75)'; ctx.fillRect(Math.round(cx-w/2)-1,Math.min(y0,y1)-1,w+2,Math.abs(y0-y1)+2);
      ctx.fillStyle=tone[1]; ctx.fillRect(Math.round(cx-w/2),Math.min(y0,y1),w,Math.abs(y0-y1)); ctx.fillStyle=tone[2]; ctx.fillRect(Math.round(cx-w/2),Math.min(y0,y1),Math.max(1,Math.round(w/3)),Math.abs(y0-y1));
      drawBall(ctx,cx,by,lift,SC*1.6,Math.PI/2); }
    if(S.landed&&S.phase==='done'&&!S.loose){ const [x,y]=toS(S.landed.x,S.landed.y); drawBall(ctx,x,y,2,SC,.35); }
    if(S.loose&&S.loose.jug&&S.t<S.loose.t0){ const L=S.loose, k=clamp(1-(L.t0-S.t)/.45,0,1), [bx,by]=toS(L.jug.x,L.jug.y); drawBall(ctx,bx,by,(60+Math.abs(Math.sin(k*Math.PI*2))*40)*(1-.4*k)*PU*SC,SC,k*8); }   /* (12-21) juggled, before it gets away */
    if(S.loose&&S.loose.up!=null&&S.t<S.loose.t0){ const L=S.loose, [bx,by]=toS(L.x0,L.y0); drawBall(ctx,bx,by,(144-20*clamp((S.t-L.up)/(L.t0-L.up),0,1))*PU*SC,SC,(S.t-L.up)*9); }   /* two men have a hand on it */
    if(!GB||GB.own) looseBall();
    /* THE CALLOUTS, a stack: the first one sits just over the play, each one after it goes on top of the stack, and no
       two ever cover each other */
    ctx.font='600 10px JetBrains Mono'; ctx.textAlign='center'; ctx.textBaseline='middle';
    { const live=S.pops.filter(q=>q.p&&S.t-q.t0<=1.4).sort((a,b)=>a.t0-b.t0), put=[], BH=22, GAP=4;
      for(const q of live){ if(q.text==='Touchdown'&&!tryFor2()) continue;   /* the big letters say it */ const age=S.t-q.t0, txt=q.text.toUpperCase(), w=ctx.measureText(txt).width+16, [px,py]=toS(q.p.x,q.p.y), x=clamp(px,w/2+4,W-w/2-4);
        let yy=py-88*SC/1.5-Math.min(age,.4)*30;
        /* (12-11) never over a scene: if it would cover the men in one, it goes up over their heads, and it only ever goes up (no bobbing as a man leaps and lands) */
        if(SB&&Math.abs(x-(SB.x0+SB.x1)/2)<w/2+(SB.x1-SB.x0)/2+4){ const top=SB.y0-6-BH/2; if(yy>top) q.lift=Math.max(q.lift||0,yy-top); }
        yy-=q.lift||0; if(yy<BH&&SB) yy=SB.y1+6+BH/2;
        while(put.some(b=>Math.abs(b.x-x)<(b.w+w)/2+4&&Math.abs(b.y-yy)<BH+GAP)) yy-=BH+GAP; yy=Math.max(BH,yy);
        /* (12-30) a man's mark is said while the play's card comes up: on a short screen its place was behind the card, so it goes right under it */
        if(q.mark){ const R=q.card==null&&$('#res'); if(R&&R.classList.contains('show')) q.card=R.offsetTop+R.offsetHeight; if(q.card) yy=Math.max(yy,q.card+2+BH/2); } put.push({x,y:yy,w});
        ctx.globalAlpha=age>1.1?1-(age-1.1)/.3:1; ctx.fillStyle='rgba(23,23,23,.94)'; ctx.fillRect(Math.round(x-w/2),Math.round(yy-11),Math.round(w),22); ctx.fillStyle=q.col; ctx.fillRect(Math.round(x-w/2),Math.round(yy-11),Math.round(w),2);
        if(q.big){ ctx.strokeStyle=q.col; ctx.lineWidth=2; ctx.strokeRect(Math.round(x-w/2)+1,Math.round(yy-11)+1,Math.round(w)-2,20); }   /* (12-11) a spectacular play: framed in gold */
        ctx.fillStyle=q.big?q.col:'#FDFEFC'; ctx.fillText(txt,Math.round(x),Math.round(yy+1)); ctx.globalAlpha=1; } }
    /* (12-08) the read option and the RPO: who to read, and who to throw it to, until it's decided */
    if(S.read&&!S.read.done&&(S.phase==='pre'||(S.phase==='live'&&(S.read.kind!=='rpo'||S.t<=(PLAYS[S.call].rpo.win||9))))){ const pu=S.phase==='live'?.72+.28*Math.sin(performance.now()/110):1, put=[];
      [[S.read.E||S.read.C,'READ','#F0CE26'],[S.read.r,'THROW','#4C9EFF']].forEach(([q,txt,col])=>{ if(!q) return; const w=ctx.measureText(txt).width+14, [px,py]=toS(q.x,q.y), x=clamp(px,w/2+4,W-w/2-4); let yy=Math.max(11,py-88*SC/1.5); while(put.some(b=>Math.abs(b.x-x)<(b.w+w)/2+4&&Math.abs(b.y-yy)<24)) yy-=24; put.push({x,y:yy,w});
        ctx.globalAlpha=pu; ctx.fillStyle='rgba(23,23,23,.94)'; ctx.fillRect(Math.round(x-w/2),Math.round(yy-10),Math.round(w),20); ctx.fillStyle=col; ctx.fillRect(Math.round(x-w/2),Math.round(yy-10),Math.round(w),2);
        ctx.fillStyle=col; ctx.fillText(txt,Math.round(x),Math.round(yy+1)); ctx.globalAlpha=1; }); }
    ctx.textBaseline='alphabetic';
    /* slow motion shows as a letterbox */
    if(S.hold||(S.press&&S.press.hold&&(S.phase==='live'||S.phase==='ret'))||S.t<(S.slow||0)||readSlow()){ ctx.fillStyle='rgba(6,6,6,.88)'; ctx.fillRect(0,0,W,12); ctx.fillRect(0,H-12,W,12); }
    /* the flight it will take, thrown now: the same arc the ball flies, high and soft at first, flattening as you hold
       toward a zip. Dots for the ball, a faint line on the grass under it. */
    if(S.hold&&S.ball.holder===S.QB){ const k=clamp((performance.now()-S.hold.t0)/750,0,1), [ex,ey]=holdAim(S.hold,k), at=toY(ex,ey), QB=S.QB, d=Math.hypot(at.x-QB.x,at.y-QB.y),
        Aa=clamp(Math.max(.8,d*(.34-.28*k))*K*.85,6,140), col=k<.34?'76,158,255':k<.67?'240,206,38':'255,142,28', n=Math.max(12,Math.round(d*1.6));
      ctx.save(); ctx.strokeStyle='rgba(253,254,252,.16)'; ctx.lineWidth=1.5; ctx.setLineDash([3,4]); ctx.beginPath(); const [qx,qy]=toS(QB.x,QB.y); ctx.moveTo(qx,qy); ctx.lineTo(ex,ey); ctx.stroke(); ctx.setLineDash([]);
      for(let i=1;i<n;i++){ const f=i/n, [gx,gy]=toS(QB.x+(at.x-QB.x)*f,QB.y+(at.y-QB.y)*f), h=Math.sin(f*Math.PI)*Aa+u*(72-40*f), r=1.4+Math.sin(f*Math.PI)*.9;
        ctx.fillStyle='rgba('+col+','+(.9-f*.35).toFixed(2)+')'; ctx.beginPath(); ctx.arc(gx,gy-h,r,0,P2); ctx.fill(); }
      ctx.restore(); }
    /* the press: a ring where the ball is going, filling as you hold, from LOB to ZIP */
    if(S.hold){ const k=clamp((performance.now()-S.hold.t0)/750,0,1), x=S.hold.px, y=S.hold.py, col=k<.5?'#4C9EFF':'#FF8E1C';
      ctx.strokeStyle='rgba(253,254,252,.35)'; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(x,y,13,0,P2); ctx.stroke();
      ctx.strokeStyle=col; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(x,y,13,-Math.PI/2,-Math.PI/2+P2*Math.max(.02,k)); ctx.stroke();
      ctx.font='600 9px JetBrains Mono'; ctx.textAlign='center'; ctx.fillStyle='#FDFEFC'; ctx.fillText(k<.34?'LOB':k<.67?'TOUCH':'ZIP',x,y+28); }
    /* the rain leans and the snow drifts with the wind: a drop up to .45 of its length and along that line, a flake never flatter than 45 degrees, its own swaying counted in, so the ball stays easy to see. Where each comes in at the top is a roll of its own, and a new one for every way down (31 and up): with one for good, every drop fell down its own column again and again in a calm */
    if(S.home&&S.home.rain){ const n=performance.now()/1000, tilt=WD?clamp(WD.x/20,-1,1)*.45:-.28; ctx.strokeStyle='rgba(205,220,240,.38)'; ctx.lineWidth=1; ctx.beginPath();
      for(let i=0,N=GRD?GRD.fall(170):170;i<N;i++){ const a=hashU(i,7), b=hashU(i,13), v=520+a*160, y=((b*H+n*v)%H+H)%H, x=((WD?hashU(i,31+Math.floor(b+n*v/H))*W+y*tilt:a*W-n*70)%W+W)%W, L=9+a*7; ctx.moveTo(Math.round(x),Math.round(y)); ctx.lineTo(Math.round(x+L*tilt),Math.round(y+L)); } ctx.stroke(); }
    if(S.home&&S.home.snow){ const n=performance.now()/1000; ctx.fillStyle='rgba(255,255,255,.85)'; for(let i=0,N=GRD?GRD.fall(140):140;i<N;i++){ const a=hashU(i,7), b=hashU(i,13), v=28+a*30, m=Math.min(30,v-12), y=((b*H+n*v)%H+H)%H, x=(((WD?hashU(i,31+Math.floor(b+n*v/H))*W+y/v*clamp(WD.x*1.5,-m,m):a*W)+Math.sin(n*.8+i)*14)%W+W)%W, z=a>.7?3:2; ctx.fillRect(Math.round(x),Math.round(y),z,z); } }
    /* a cut shows as a pair of chevrons on the side he went */
    if(S.cut&&S.carrier&&S.t<S.cut.t0+.4){ const [x,y]=toS(S.carrier.x,S.carrier.y), a=Math.max(0,1-(S.t-S.cut.t0)/.4), d=S.cut.dir; ctx.strokeStyle='rgba(76,158,255,'+a.toFixed(2)+')'; ctx.lineWidth=2.5;
      [0,8].forEach(o=>{ const bx=x+d*(26+o); ctx.beginPath(); ctx.moveTo(bx-d*5,y-38); ctx.lineTo(bx,y-32); ctx.lineTo(bx-d*5,y-26); ctx.stroke(); }); }
  }
  /* ── FILM (user 11-25): in head to head each of your live plays is recorded, so the other phone can watch your drive on its
     own field: every man's spot and pose, the ball, the camera, the two-man scenes and the callouts, fifteen times a second
     from the hike to a beat after the whistle. Spots go as small whole-number steps from the frame before; everything
     else only when it changes. Played back, the spots are smoothed between frames and the game clock (S.t) runs between
     them too, so the scenes, which are drawn from S.t, play as they did. ── */
  let REC=null, FILMS=[], FILMON=false, FP=null;
  const FHZ=15, PSKIP=new Set(['x','y','ph','vx','vy','hx','hy','hT','mvx','mvy','stepT','acc','vmax','react','turn','x0','y0','tx','ty','w','rate','_tk','leg','seg']);
  const SKEYS=['phase','ball','carrier','catcher','picker','QB','RB','pitchV','snapV','runCall','loose','fx','cut','bobble','stretch','seq','ps','landed','call','togo','goal','yd','jet','tgt','slow','pops','flashT','kind','scr','thrown','caught','secure','knee','kline','ret','sig','cr'];   /* (12-23) sig: what the official signals; cr: what the crowd is reacting to */   /* (12-11) ret: a return or onside kick's own state, so its film draws the kick */
  /* (12-23) A PLAY THE OTHER PHONE HAS NEVER HEARD OF. A film says which play it is, and a phone on an older version looks that name up in a playbook that
     hasn't got it. So the film carries a name every version since December knows (the play itself, else the one it is the flip of, else the plainest of its
     kind), with the real one beside it; and a name this phone doesn't know is read the same way. Only a run's path before the snap and a read's tags are drawn from it. */
  const FILM_NEW=new Set(['teSeam','ystick','tdelay','tcorner','pateseam','tfade','swing','rbOption','checkRel','rbWide','qbPower','qbCounter','qbKeepL','ylead','yleadL','insertR','drift','hsail','teopt']);
  const filmOld=k=>{ const P=PLAYS[k], b=twinOf(k); return !P?k:FILM_NEW.has(b)||NEW16.includes(b)?(P.kind==='run'?'inside':'slants'):b; };
  const filmCall=(real,old,run)=>real&&PLAYS[real]?real:old&&PLAYS[old]?old:run?'inside':'slants';
  function serV(v,d){ if(v==null) return null; const ty=typeof v; if(ty==='number') return Math.round(v*100)/100; if(ty==='string'||ty==='boolean') return v; if(ty!=='object') return undefined;
    const i=S.P.indexOf(v); if(i>=0) return {$:i}; if(d>3||(typeof Image!=='undefined'&&v instanceof Image)||v.nodeType) return undefined;
    if(Array.isArray(v)) return v.map(x=>{ const q=serV(x,d+1); return q===undefined?null:q; });
    const o={}; for(const k in v){ const q=serV(v[k],d+1); if(q!==undefined) o[k]=q; } return o; }
  function pPrims(p){ const o={}; for(const k in p){ if(PSKIP.has(k)) continue; const v=p[k], ty=typeof v; if(ty==='number') o[k]=Math.round(v*100)/100; else if(ty==='string'||ty==='boolean'||v===null) o[k]=v; } return o; }
  /* (12-11) RETURNS AND ONSIDE KICKS ON FILM: recorded from the kick until the result shows, so head to head can send them to the
     other phone (and they land on the clip shelf like any play). m.st says which, for the clip's card. */
  function filmRet(){ if(FILMON&&S.ret){ recStart(); REC.m.st=S.ret.kind; } }
  function recStart(){ REC={r:0,nx:0,fr:[],ev:[],pp:S.P.map(()=>({})),ps:{},q:null,tail:null,m:{fc:FC,bf:BF,n:S.P.length,play:S.call,dd:{d:S.down,tg:S.togo,yd:S.yd,g:S.goal,conv:!!(typeof MATCH!=='undefined'&&MATCH.M&&MATCH.M.conv)}}}; recFrame(); }
  function recFrame(){ const R=REC, F={r:Math.round(R.r*1000),t:Math.round(S.t*1000),v:Math.round(VIEW*100),c:[Math.round(S.cam.x*10),Math.round(S.cam.y*10)]};
    const q=[]; S.P.forEach(p=>q.push(Math.round(p.x*10),Math.round(p.y*10),Math.round((p.ph||0)*10)));
    F.q=R.q?q.map((v,i)=>v-R.q[i]):q; R.q=q;
    const pc=[]; S.P.forEach((p,i)=>{ const cur=pPrims(p), prev=R.pp[i], ch={}; let any=0; for(const k in cur) if(cur[k]!==prev[k]){ ch[k]=cur[k]; any=1; } for(const k in prev) if(!(k in cur)){ ch[k]=null; any=1; } if(any) pc.push(i,ch); R.pp[i]=cur; });
    if(pc.length) F.p=pc;
    const sc={}; let any=0; SKEYS.forEach(k=>{ const v=serV(k==='call'?filmOld(S.call):k==='fx'&&S.fx&&S.fx.v==='sling'?{...S.fx,kind:'wrap'}:S[k],0), js=JSON.stringify(v===undefined?null:v); if(js!==R.ps[k]){ R.ps[k]=js; sc[k]=JSON.parse(js); any=1; } }); if(any) F.s=sc;
    R.fr.push(F); }
  function recTick(rdt){ const R=REC; R.r+=rdt; if(S.phase==='regroup'||S.phase==='pre'){ recEnd(); return; }
    if(R.r>=R.nx){ recFrame(); R.nx=R.r+1/FHZ; }
    /* (user 12-10) a touchdown's film runs on until the celebration is over (six seconds at most), so the other side, who
       can't skip it, sees all of it */
    if(S.phase==='done'){ if(R.tail==null) R.tail=R.r; else { const k=R.r-R.tail, sc=SCENES_ON(), A=S.aw, on=k<(sc?8:6)&&(S.result&&S.result.kind==='td'&&(!!(A&&A.five)||S.P.some(p=>p.celeAt!=null||CELS.has(p.state)))||!!(window.PARTY&&PARTY.tail&&PARTY.tail(S))||
      /* (12-30) and any other play's until whoever has something to show has shown it, also when he has yet to get up for it: a first down, a hand up, a sack (eight seconds at most) */
      !!(sc&&((A&&(A.help||A.first&&(!A.pointed||A.c.awm)))||(S.fx&&S.fx.flex&&S.fx.scene)||(window.PARTY&&PARTY.showing&&PARTY.showing(S)))));
      if(on) R.celeEnd=R.r; if(k>1.3&&!on&&(R.celeEnd==null||R.r-R.celeEnd>.4)){ recFrame(); recEnd(); } } } }
  const filmOf=R=>({m:R.m,fr:R.fr.slice(),ev:R.ev.slice(),res:R.res||''});   /* set by end() as the play ends, never read off the screen */
  let CLIPS=[]; const shelf=c=>{ CLIPS.push(c); if(CLIPS.length>5) CLIPS.shift(); };
  function recEnd(){ if(!REC) return; const f=filmOf(REC); FILMS.push(f); if(GRD) GRD.knows(f); shelf({F:f,swap:false}); REC=null; }
  /* playing one back: spots smoothed between frames, everything else as of the last frame passed */
  const fres=v=>{ if(v&&typeof v==='object'){ if(v.$!=null&&Object.keys(v).length===1) return FP.P[v.$]; if(Array.isArray(v)) return v.map(fres); const o={}; for(const k in v) o[k]=fres(v[k]); return o; } return v; };
  function filmApply(i){ const F=FP.F.fr[i];
    if(F.p) for(let j=0;j<F.p.length;j+=2){ const p=FP.P[F.p[j]], ch=F.p[j+1]; for(const k in ch){ if(ch[k]===null) delete p[k]; else p[k]=ch[k]; } p.ri=null; }
    if(F.s){ for(const k in F.s) S[k]=fres(F.s[k]); if(F.s.fx&&S.fx.v==='sling') S.fx.kind='sling';   /* (12-29) slung down travels as the plain wrap with its name beside it: a phone on an older version has no picture of that kind and stopped drawing the field at it */ if('call' in F.s) S.call=filmCall(FP.F.m&&FP.F.m.play,S.call,S.runCall); }
    if(S.phase==='done'&&!FP.shown){ FP.shown=true; const el=document.querySelector('#res'); if(el&&FP.F.res){ el.innerHTML=FP.F.res; el.className='result show'; } } }
  /* (user 12-11) a drive filmed before its team carried tags (an h2h team saved before 12-10): each of the five gets his tag
     back from the lineup that ran it, matched on spot and rating, written into the film's first frame so clips keep it too */
  function filmTags(F,five){ const f0=F.fr[0]; if(!f0||!f0.p||!five) return; const used=new Set();
    for(let j=0;j<f0.p.length;j+=2){ const ch=f0.p[j+1]; if(!ch||ch.side!=='o'||!/^(QB|RB|WR|TE)$/.test(ch.pos)) continue;
      let k=five.findIndex((w,i)=>w&&!used.has(i)&&w.pos===ch.pos&&Math.round(w.r)===Math.round(ch.r)); if(k<0) k=five.findIndex((w,i)=>w&&!used.has(i)&&w.pos===ch.pos); if(k<0) continue;   /* a rating since refreshed: his spot */ used.add(k); const t=tagOf(five[k]); if(t&&(!ch.tag||t==='Gabe')) ch.tag=t; } }
  function playFilm(F,opt){ opt=opt||{}; if(!F||!F.fr||!F.fr.length){ if(opt.onEnd) opt.onEnd(false); return; }
    /* (user 12-11) clips saved before that fix carry the kick on the end; it stops where the kick starts (the kick view shows it) */
    { const ci=F.fr.findIndex((fr,i)=>i>0&&fr.s&&fr.s.phase==='kick'); if(ci>0){ const lr=F.fr[ci-1].r; F=Object.assign({},F,{fr:F.fr.slice(0,ci),ev:(F.ev||[]).filter(e=>e[0]<=lr)}); } }
    if(opt.five) filmTags(F,opt.five); if(opt.keep) shelf({F,swap:!!opt.swap});
    const X=[]; let acc=null; F.fr.forEach(fr=>{ acc=acc?acc.map((v,i)=>v+fr.q[i]):fr.q.slice(); X.push(acc); });
    const k0={o:KIT.o,d:KIT.d}; if(opt.swap) setKits(k0.d,k0.o);
    FC=F.m.fc; BF=F.m.bf;
    FP={F,X,P:Array.from({length:F.m.n},()=>({})),ci:-1,r:0,sp:opt.sp||1,end:F.fr[F.fr.length-1].r/1000,hold:opt.hold??.8,ev:0,onEnd:opt.onEnd,k0,swap:!!opt.swap,them:!!opt.them,shown:false,tap:!!opt.five};   /* (12-23) them: their drive in a solo game (v6-reel.js), the men already in their own colours */
    plays(false);   /* a play seen again has the whole field: the row of plays comes back with it (restore, or the next down) */
    /* (12-25, Bryan: "the new drive summary with the replays doesnt show the play, it only shows the endzone") a film has the field to itself. A field goal or an extra point holds its
       picture under its card until the card is closed, and draw() paints a kick before anything else: the film ran behind it. The kick is in GAME.snap, so it is back exactly as it was
       when the film is over (and stays off the screen until then) */
    S.kick=null; if(typeof RITES!=='undefined'&&RITES.aside) RITES.aside(1);
    S.P=FP.P; S.ret=null; S.read=null; S.rec=[]; S.hold=null; S.drawR=null; S.selR=null; S.mot=null; S.parts=[]; S.pops=[]; S.stretch=null; S.seq=null; S.ps=null; S.fx=null; S.loose=null; S.landed=null; S.bobble=null; S.pitchV=null; S.snapV=null; S.sig=undefined; S.knee=false; S.kline=0;
    const el=document.querySelector('#res'); if(el) el.className='result';
    FP.ci=0; filmApply(0); filmTick(0); }
  /* (12-30) THEIR TOUCHDOWN GOES ON: a recorded play of a solo game stops six tenths of a second after the whistle. From free (ms into the film) the men are let go of where they are, at the speed they had, and what
     happens after a whistle of mine happens here too: he slows down, has his moment, somebody of theirs joins in, one of mine stands there with his hands on his hips. u: a die of the film's own. over: when he was done */
  function filmLoose(Q){ const fr=Q.F.fr, i=Math.min(Q.ci,fr.length-2), j=Math.max(0,i-3), s=Math.max(.001,(fr[i].r-fr[j].r)/1000), c=S.carrier||S.ball.holder; Q.free=null; if(!c||!window.PARTY||!PARTY.on||!PARTY.theirs) return;
    Q.P.forEach((p,n)=>{ p.vx=(Q.X[i][n*3]-Q.X[j][n*3])/10/s; p.vy=(Q.X[i][n*3+1]-Q.X[j][n*3+1])/10/s; if(HOLD.has(p.state)&&!(p.until>0)) p.until=S.t+.3; }); if(CELS.has(c.state)) c.state=Math.hypot(c.vx,c.vy)>2.6?'run':'stance'; c.cele0=null; S.endT=S.t; if(S.fx&&S.fx.b===c&&S.fx.scene) S.fx.end=Math.max(.8,S.t-S.fx.t0);
    Q.loose={c,on:0,over:null}; Q.loose.k=PARTY.theirs(S,c,Q.u||0); }
  function filmLive(Q,rdt){ const L=Q.loose, c=L.c; Q.r+=rdt; S.t+=rdt; if(S.fx) runFx(rdt); if(S.ps) runPs(); PARTY.after(S,rdt,burst); settle(rdt); stepParts(rdt); const at=CELS.has(c.state)||c.state==='tWave';   /* (he waves the others along once the ball is down: that is part of it) */
    if(!L.on) L.on=at&&c.cele0!=null?1:0; else if(L.over==null&&!(at&&S.t<c.until-.02)) L.over=Q.r;
    const V=25, k=1-Math.exp(-rdt*3.2); VIEW+=(V-VIEW)*Math.min(1,rdt*3.4); if(W){ const z=punch(); K=W/(VIEW*z); SC=36/(VIEW*z); S.cam.x+=(clamp(c.x,FC-SIDE+V/2-2.8,FC+SIDE-V/2+2.8)-S.cam.x)*k; S.cam.y+=(Math.min(c.y,S.goal+7)-.13*HV/K-S.cam.y)*k; } }
  function filmTick(rdt){ const Q=FP, fr=Q.F.fr; if(Q.loose) return filmLive(Q,rdt); Q.r+=rdt*Q.sp; const R=Q.r*1000;
    while(Q.ci+1<fr.length&&fr[Q.ci+1].r<=R){ Q.ci++; filmApply(Q.ci); }
    const a=Math.max(0,Q.ci), b=Math.min(fr.length-1,a+1), fa=fr[a], fb=fr[b], u=b>a?clamp((R-fa.r)/Math.max(1,fb.r-fa.r),0,1):0, XA=Q.X[a], XB=Q.X[b], L=(i)=>(XA[i]+(XB[i]-XA[i])*u)/10;
    Q.P.forEach((p,i)=>{ p.x=L(i*3); p.y=L(i*3+1); p.ph=L(i*3+2); });
    if(Q.soft) filmSoft(Q,R);
    S.t=(fa.t+(fb.t-fa.t)*u)/1000; VIEW=(fa.v+(fb.v-fa.v)*u)/100; if(W){ const z=punch(); K=W/(VIEW*z); SC=36/(VIEW*z); } S.cam.x=(fa.c[0]+(fb.c[0]-fa.c[0])*u)/10; S.cam.y=(fa.c[1]+(fb.c[1]-fa.c[1])*u)/10; if(S.carrier&&S.phase==='live') S.cam.y=Math.min(S.cam.y,S.carrier.y+camTop());
    if(Q.eye) filmEye(Q,rdt);
    while(Q.ev<Q.F.ev.length&&Q.F.ev[Q.ev][0]<=S.t*1000){ const e=Q.F.ev[Q.ev++]; burst(e[1],e[2],e[3],e[4]); }
    stepParts(rdt*Q.sp);
    if(Q.free!=null&&R>=Q.free&&S.phase==='done') filmLoose(Q);
    if(Q.r>Q.end+Q.hold) filmEnd(true); }
  /* A REPLAY AT HALF SPEED (12-23, v6-story.js). A film keeps a man's spot to a tenth of a yard fifteen times a second; slowed
     down, both the rounding and the corner at every frame would show. So his spot (and his step) is the middle of five spots a
     little either side of now, and he has a speed again, which is what a man's running feet are drawn from. */
  function filmSoft(Q,R){ const fr=Q.F.fr, N=fr.length, at=[-60,-30,0,30,60].map(d=>{ const r=clamp(R+d,fr[0].r,fr[N-1].r); let a=clamp(Q.ci,0,N-1); while(a>0&&fr[a].r>r) a--; while(a+1<N&&fr[a+1].r<=r) a++; const b=Math.min(N-1,a+1); return [Q.X[a],Q.X[b],b>a?(r-fr[a].r)/Math.max(1,fr[b].r-fr[a].r):0]; }), w=[1,2,3,2,1];
    const A=at[0], Z=at[4], V=(q,j)=>q[0][j]+(q[1][j]-q[0][j])*q[2]; Q.P.forEach((p,i)=>{ const j=i*3; let x=0, y=0, h=0; for(let k=0;k<5;k++){ const q=at[k]; x+=w[k]*V(q,j); y+=w[k]*V(q,j+1); h+=w[k]*V(q,j+2); }
      p.x=x/90; p.y=y/90; p.ph=h/90; p.vx=(V(Z,j)-V(A,j))/1.2; p.vy=(V(Z,j+1)-V(A,j+1))/1.2; }); }
  /* and its own camera and speed: eye() is asked once a frame and may answer with a spot, a width in yards and a speed */
  function filmEye(Q,rdt){ const e=Q.eye({S,view:VIEW,W,H,r:Q.r,dt:rdt,end:Q.end}); if(!e) return; if(e.v){ VIEW=e.v; if(W){ const z=punch(); K=W/(VIEW*z); SC=36/(VIEW*z); } } if(e.x!=null) S.cam.x=clamp(e.x,FC-SIDE+VIEW/2-2,FC+SIDE-VIEW/2+2); if(e.y!=null) S.cam.y=e.y; if(e.sp) Q.sp=e.sp; }
  function filmEnd(done){ const Q=FP; if(!Q) return; FP=null; if(typeof RITES!=='undefined'&&RITES.aside) RITES.aside(0); if(Q.swap) setKits(Q.k0.o,Q.k0.d);
    Q.P.forEach(p=>{ if(!isFinite(p.vx)||!isFinite(p.vy)) p.vx=p.vy=0; });   /* (12-24) a film keeps no speeds; coast() ran on without one and the whole field was gone while the result still showed */
    /* (12-11) a return's or an onside kick's film leaves its state behind: the live loop must not go on running it */
    if(S.ret){ S.ret=null; if(S.phase==='ret') S.phase='done'; }
    if(S.phase==='live'||S.phase==='motion') S.phase='done';   /* (12-24) and a film that stops before its play does (3 of the league's 495): the live loop went on playing it out */
    if(!S.kick){ const cl=document.getElementById('calls'); if(cl) cl.style.visibility=''; }   /* (12-13) and the plays it hid come back */
    if(Q.onEnd) Q.onEnd(done); }
  let last=0, wasFilm=false, VLO=0;
  /* THE CAMERA PULLS BACK while you're choosing a throw (and before the snap), far enough to keep every receiver and the
     end of his route in view, out to the sideline; once somebody's running with it, it comes back in to 30 yards across.
     The men are drawn smaller as it pulls back, so the picture is the same field, just more of it. */
  /* (12-30) a pass that fell: as the view comes in again, the two who fought for it by the sideline slid out of the picture. The place where it came down stays in it, unless the passer has the word (the hand on his chest: the picture goes back to him) */
  const fellAt=()=>{ const a=S.result.kind==='inc'&&S.result.at; return a&&!(window.PARTY&&PARTY.leaf&&PARTY.leaf(S)==='qMine')?{spot:1,x:clamp(a.x,FC-SIDE,FC+SIDE),y:Math.min(a.y,S.goal+8)}:null; };
  function frame(rdt){ if(S.gl){ if(S.phase!=='regroup'&&S.phase!=='pre'&&S.phase!=='motion') S.gl=false; else { const k=1-Math.exp(-rdt*4.6); S.cam.x-=S.cam.x*k; S.cam.y+=(4-S.cam.y)*k; if(Math.hypot(S.cam.x,S.cam.y-4)<.04){ S.cam={x:0,y:4}; S.gl=false; } } }
    let tgt=30; const QB=S.QB, choosing=S.phase==='pre'||S.phase==='regroup'||S.phase==='motion'||(S.phase==='live'&&!S.runCall&&!S.carrier&&(S.ball.holder===QB||S.ball.air));
    if(choosing&&S.rec){ let span=0; S.rec.forEach(p=>{ span=Math.max(span,Math.abs(p.x-S.cam.x)); if(p.route&&S.phase!=='live') p.route.forEach(([rx])=>span=Math.max(span,Math.abs(p.x+rx-S.cam.x))); else if(p.route) span=Math.max(span,Math.abs(routeAt(p,S.t+.6).x-S.cam.x)); });
      if(W&&(S.phase==='pre'||S.phase==='motion')) VLO=W*(4-Math.min(...S.P.map(p=>p.side==='o'?p.y:0)))/Math.max(40,HV*.29-24);   /* and the man furthest back, with his ring and his marks, stands clear of the plays: on a short phone the quarterback was half under them */
      tgt=clamp(Math.max(2*(span+4),VLO),30,48); }
    /* (12-23) alone in front of everybody the camera comes in a little; on a touchdown it goes in on the man who scored and stays with him */
    let rate=tgt>VIEW?3:1.6; if(!FEEL.off){ if(clearRun()) tgt=27; else if(S.phase==='done'&&S.result&&S.result.kind==='td'){ const p=tdMan(); if(p){ tgt=23; rate=2.4; const k=Math.min(1,rdt*2.6); S.cam.x+=(clamp(p.x,FC-SIDE+VIEW/2-4,FC+SIDE-VIEW/2+4)-S.cam.x)*k; S.cam.y+=(p.y+1.5-S.cam.y)*k; } }
      /* (12-30) any other play: whoever has something to show stays in what the plays leave free of the field. Only as far as it takes, and never once he is in it */
      else if(S.phase==='done'&&S.result&&!S.ret&&HV>200&&SCENES_ON()){ const A=S.aw, p=S.P.find(q=>CELS.has(q.state)&&q.cele0!=null)||(A&&A.first&&A.c)||(S.fx&&S.fx.flex&&S.fx.a)||S.P.find(q=>q.until>S.t+20&&q.cele0==null&&q.awm)||(S.result.head==='Intercepted'&&S.picker)||fellAt(), m=p&&p.spot?66:44;   /* and the man who picked it off, from the whistle on: he was out of the picture before he began */
        if(p){ const [x,y]=toS(p.x,p.y), k=Math.min(1,rdt*3.4), lo=Math.max(150,HV*.42), hi=HV-26; S.cam.y-=(y<lo?y-lo:y>hi?y-hi:0)/K*k; S.cam.x+=(x<m?x-m:x>W-m?x-W+m:0)/K*k; } } }
    if(typeof STAGE!=='undefined'&&STAGE.kind==='walk'){ tgt=24.5; rate=1.5; }
    if(S.ret&&S.ret.kind==='mypunt'){ tgt=S.t<S.ret.tk+.25?42:32; rate=S.t<S.ret.tk+.25?5:1.5; }
    VIEW+=(tgt-VIEW)*Math.min(1,rdt*rate); if(Math.abs(tgt-VIEW)<.02) VIEW=tgt; if(W){ const z=punch(); K=W/(VIEW*z); SC=36/(VIEW*z); } }
  /* ═══ THE FEEL (12-23) ═══ A big moment stops the picture for a beat, shakes it a few pixels and brings it a little closer; a
     touchdown comes up in big pixel letters while the camera goes in on the man who scored; a finger on the field leaves a mark.
     ALL OF IT IS ONLY THE DRAWING: the play's time, the clock, the dice, the taps and the film never know. It never stops the
     picture while the quarterback still has a throw to make, it is rationed (nothing on a plain tackle), it is off in the bots
     and for anyone who has asked their phone for less motion. It reads the field once a frame, so a replayed film has it too. */
  const FEEL={off:(typeof AudioContext==='undefined'&&typeof webkitAudioContext==='undefined')||(typeof matchMedia==='function'&&!!(matchMedia('(prefers-reduced-motion:reduce)')||{}).matches),
    until:0,tr:0,z0:-1e9,pop:null,fl:null,td:null,tap:null};
  /* how long the picture stops (ms) and how hard it shakes (0 to 1), by the callout */
  const JOLT={'Trucked':[60,.42],'Stiff arm':[40,.26],'Steamrolled':[110,.72],'Broke his ankles':[55,.2],'Pancake':[0,.24],'Big hit':[80,.55],'Gang tackle':[50,.36],'Strip sack':[100,.6],'Sack':[85,.5],'Slung down':[50,.36],'Chased down':[50,.36],
    'Stripped':[90,.45],'Pile-up':[50,.3],'Stopped short':[110,.4],'Reaches across':[110,.3],'Mossed':[60,.22],'Ripped away':[50,.24],'Over the top':[45,.2],'Through two':[50,.24],'Snatched it':[45,.14],'One hand':[40,.12],'Full extension':[45,.16],
    'Picked off':[90,.26],'Diving pick':[90,.26],'Undercut':[90,.26],'One-hand pick':[90,.26],'Tipped & picked':[90,.26],'Swatted':[0,.14],'Touchdown':[60,.42]};
  function jolt(ms,k){ if(FEEL.off) return; const n=performance.now(); if(ms&&!(FP&&(FP.sp>1||FP.soft))) FEEL.until=Math.max(FEEL.until,n+ms); FEEL.tr=Math.min(1,FEEL.tr+k); if(k>=.4) FEEL.z0=n; }
  const tryFor2=()=>FP?!!(FP.F.m.dd&&FP.F.m.dd.conv):!!(typeof MATCH!=='undefined'&&MATCH&&MATCH.M&&MATCH.M.conv);
  const tdMan=()=>S.P&&(S.P.find(p=>p.side==='o'&&(p.celeAt!=null||CELS.has(p.state)))||S.carrier||(S.ball&&S.ball.holder));
  function feel(){ const last=S.pops&&S.pops[S.pops.length-1];
    if(last&&last!==FEEL.pop&&(!FEEL.pop||last.t0!==FEEL.pop.t0||last.text!==FEEL.pop.text)){ const j=JOLT[last.text], aiming=S.phase==='live'&&!S.runCall&&!S.carrier&&(S.ball.holder===S.QB||S.hold); if(j&&!aiming) jolt(j[0],j[1]); }
    FEEL.pop=last||null;
    /* the score: the letters, edged in the colour of the team that scored (a two-point try keeps the small tag) */
    if(S.flashT!==FEEL.fl){ if(S.flashT!=null&&S.t-S.flashT<.5&&!tryFor2()){ const k=(FP&&FP.them?KIT.d:KIT.o)||{}, ok=c=>/^#[0-9a-f]{6}$/i.test(String(c||''))&&lumC(c)>.14&&lumC(c)<.8; FEEL.td={t0:performance.now(),n:0,col:[k.jersey&&k.jersey[1],k.helmet&&k.helmet[1],k.trim&&k.trim[1],k.pants&&k.pants[1]].find(ok)||'#F0CE26'}; } FEEL.fl=S.flashT; }
    if(FEEL.td&&!/^(done|live|ret)$/.test(S.phase)) FEEL.td=null; }
  /* a runner with nobody left in front of him */
  const clearRun=()=>{ const c=S.carrier; return !!(c&&S.phase==='live'&&!c.down&&c.vy>4.5&&c.y>3&&!S.P.some(p=>p.side!==c.side&&!p.down&&p.y>c.y-.5&&Math.hypot(p.x-c.x,p.y-c.y)<16)); };
  const punch=()=>FEEL.off?1:1-.055*Math.max(0,1-(performance.now()-FEEL.z0)/190);
  /* (12-24) behind a card, or on a measurement, the stadium's own show says where to look (v6-rites.js): for this one drawing only, the game's camera is back where it was before anything reads it.
     (12-25) never while a film runs: after a touchdown the view stayed on the end zone and its stand, and the play tapped on the drive's field was run out of the picture. (Their drive in a
     solo game stands still on its last picture under its card, and there the show has the view as before) */
  function eyed(){ const e=typeof RITES!=='undefined'&&!(FP&&!FP.them)&&S.phase!=='kick'&&W?RITES.eye({x:S.cam.x,y:S.cam.y,v:VIEW,W,H,HV,FC,goal:S.goal}):null; PE.eye=e; if(!e) return draw(); const z=[S.cam,VIEW,K,SC]; S.cam={x:e.x,y:e.y}; VIEW=e.v; K=W/VIEW; SC=36/VIEW; try{ draw(); } finally { [S.cam,VIEW,K,SC]=z; } }
  function show(){ const n=performance.now(), q=FEEL.tr*FEEL.tr;
    if(q>=.008&&!FEEL.off){ const s=n/1000, dx=Math.round(6*q*(.6*Math.sin(s*67)+.4*Math.sin(s*113+2))), dy=Math.round(5*q*(.6*Math.sin(s*79+1)+.4*Math.sin(s*131))); ctx.save(); ctx.translate(dx,dy); eyed(); ctx.restore(); } else eyed();
    /* the mark under the finger: a square ring that opens, blue for a throw, orange for a runner */
    if(FEEL.tap){ const a=(n-FEEL.tap.t0)/240; if(a>=1) FEEL.tap=null; else { const r=Math.round(9+17*(1-Math.pow(1-a,3))), g=Math.max(3,Math.round(r*.42)), x=Math.round(FEEL.tap.x), y=Math.round(FEEL.tap.y), w=a<.5?3:2; ctx.globalAlpha=1-a*a; ctx.fillStyle=FEEL.tap.col;
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sy])=>{ ctx.fillRect(sx<0?x-r:x+r-g,sy<0?y-r:y+r-w,g,w); ctx.fillRect(sx<0?x-r:x+r-w,sy<0?y-r:y+r-g,w,g); }); ctx.globalAlpha=1; } }
    if(FEEL.td) tdWord(n); }
  function tdWord(n){ const T=FEEL.td, t=(n-T.t0)/1000, G=document.getElementById('scr-game'), L='TOUCHDOWN', N=L.length; if(t>2.15||(G&&G.classList.contains('ban'))){ FEEL.td=null; return; }
    const fs=Math.floor(W/8.2); ctx.save(); ctx.font='700 '+fs+'px Silkscreen, Inter, sans-serif'; const ws=[...L].map(c=>ctx.measureText(c).width), gap=Math.max(1,fs*.03), tot=ws.reduce((a,b)=>a+b,0)+gap*(N-1), k=Math.min(1,(W-26)/tot); let x=(W-tot*k)/2; const cy=Math.round(Math.max(HV*.3,136)), out=clamp((t-1.8)/.3,0,1);
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.lineJoin='miter'; const key=[W,DPR,tot].join(); if(!T.cel||T.cel.key!==key) T.cel=tdCells(L,ws,k,fs,T.col,x,gap*k,key); const C=T.cel;
    for(let i=0;i<N;i++){ const w=ws[i]*k, cx=x+w/2, u=FEEL.off?1:clamp((t-i*.05)/.13,0,1); x+=w+gap*k; if(u<=0) continue; if(u>=1&&T.n<=i){ T.n=i+1; if(!FEEL.off) FEEL.tr=Math.min(.55,FEEL.tr+.13); }
      const s=k*(1+1.5*(1-u)*(1-u)), hot=clamp(1-(t-i*.05-.13)/.5,0,1), dy=out*out*(H*.12)*(1+.12*(i%3)); ctx.save(); ctx.globalAlpha=Math.min(1,u*2)*(1-out); if(u>=1) ctx.drawImage(C.c,i*C.w,0,C.w,C.h,(C.x[i]-C.w/2)/DPR,cy-dy-C.h/2/DPR,C.w/DPR,C.h/DPR); ctx.translate(cx,cy-dy); ctx.scale(s,s); if(u<1){ ctx.shadowColor='rgba(0,0,0,.55)'; ctx.shadowBlur=14; ctx.shadowOffsetY=3; ctx.lineWidth=Math.max(5,fs*.17); ctx.strokeStyle=T.col; ctx.strokeText(L[i],0,0); ctx.shadowColor='transparent'; } ctx.fillStyle=hot>.55?'#FFF7D1':'#FDFEFC'; ctx.fillText(L[i],0,0); ctx.restore(); }
    ctx.restore(); }
  /* (12-25) each letter's edge and its soft shadow, made once for the word: nine blurred shadows a frame, for two seconds, in the end zone, is a lot to ask of a phone */
  function tdCells(L,ws,k,fs,col,x,gap,key){ const m=Math.ceil(26+fs*.17*k*DPR), w=2*Math.ceil(Math.max(...ws)*k*DPR/2+m), h=2*Math.ceil(fs*.8*k*DPR+m), c=document.createElement('canvas'), X=[]; c.width=w*L.length; c.height=h; const g=c.getContext('2d'); g.font='700 '+fs+'px Silkscreen, Inter, sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.lineJoin='miter';
    g.shadowColor='rgba(0,0,0,.55)'; g.shadowBlur=14; g.shadowOffsetY=3; g.lineWidth=Math.max(5,fs*.17); g.strokeStyle=col;
    for(let i=0;i<L.length;i++){ const cx=(x+ws[i]*k/2)*DPR, at=Math.round(cx); X.push(at); x+=ws[i]*k+gap; g.setTransform(DPR*k,0,0,DPR*k,w*(i+.5)+cx-at,h/2); g.strokeText(L[i],0,0); } return {c,w,h,x:X,key}; }
  /* (12-25) KEEPING UP (v6-pace.js): what it is handed, once a frame. lean: the second step of a phone that can't keep up, no confetti, no lights and nothing carried about */
  const lean=()=>typeof PACE!=='undefined'&&PACE.plain, PE={S,get film(){ return FP; },get held(){ return !!VEIL||performance.now()<FEEL.until; },kitOf:p=>kitOf(p),who:i=>who(i),get view(){ return VIEW; },eye:null,kick:fgSoon,bench:benchNext,sharp(q){ const v=Math.min(DPR0,q); if(v!==DPR){ DPR=v; size(); } }};
  /* how far ahead of him the camera may look before his feet leave the bottom of a short screen */
  const camTop=()=>K&&H?Math.max(4,(HV*.29-34)/K):99;
  /* after the whistle: whoever is in nothing runs out, stands up, or starts what he was still to do */
  function settle(dt){ S.P.forEach(p=>{ if(p.fxd||p.awm) return; if(p.state==='spinFlex'&&p.cele0!=null){ const u=S.t-p.cele0; p.facing=u>=.16&&u<.64?SPIN8[Math.floor((u-.16)/.06)%8]:'down'; } if(p.celeAt!=null&&p.celeOf===S.result&&S.t>=p.celeAt){ startCele(p,p.celeK); return; } if(p.state==='dive'&&S.t>p.until){ p.state='down'; } if(HOLD.has(p.state)&&p.state!=='dive'&&S.t>p.until) p.state='stance'; coast(p,dt); }); }
  function loop(now){ if(typeof PACE!=='undefined'&&PACE.skip(now,last)){ requestAnimationFrame(loop); return; } const ms=now-last||0, rdt=Math.min(.04,ms/1000); last=now; if(typeof PACE!=='undefined') try{ PACE.tick(ms,PE); }catch(e){ if(!PE.bad){ PE.bad=1; console.error(e); } } if(S.on){ fit(); if(LVB&&LVB._h&&!(S.phase==='live'&&S.ball&&S.ball.holder===S.QB&&!S.runCall)) corner(''); }
    /* (12-23) a question is up (v6-menus.js ask): everything on the field holds still under it, a kick's needle too */
    if(S.on&&typeof ASK_UP!=='undefined'&&ASK_UP){ const Kk=S.kick; if(Kk){ Kk.m0+=ms; if(Kk.nt!=null) Kk.nt+=ms; if(Kk.t1) Kk.t1+=ms; if(Kk.t2) Kk.t2+=ms; } try{ show(); if(typeof SND!=='undefined') SND.idle(rdt); }catch(e){ console.error(e); } requestAnimationFrame(loop); return; }   /* the stands' noise goes on dying away meanwhile */
    /* (12-30) back from another app in the middle of a play: it stands still under the veil until he touches it. The play is gone (he left the game, or it was played on somewhere else): so is the veil */
    if(VEIL){ if(!veilOK()) veilOff(); else { try{ show(); if(typeof SND!=='undefined') SND.idle(rdt); }catch(e){ console.error(e); } requestAnimationFrame(loop); return; } }
    /* (12-23) the picture stops for a beat on a big hit: nothing moves on, not even the film */
    if(S.on&&!S.kick&&!S.hold&&performance.now()<FEEL.until){ FEEL.tr=Math.max(0,FEEL.tr-.9*rdt); try{ show(); }catch(e){ console.error(e); } requestAnimationFrame(loop); return; } FEEL.tr=Math.max(0,FEEL.tr-1.9*rdt);
    if(S.on&&S.P&&S.P.length&&!FP) frame(rdt);
    try{ if(S.on&&FP){ filmTick(rdt); feel(); show(); } else if(S.on){ const slow=S.t<(S.slow||0)||!!(window.PARTY&&PARTY.slow&&PARTY.slow(S)), dt=rdt*(S.hold||(S.press&&S.press.hold&&(S.phase==='live'||S.phase==='ret'))?.65:1)*(slow?.4:readSlow()?.6:1), M=MATCH;   /* (user 12-13: "speed up the slow mo on the qb passing, and choosing a running lane") holding to throw or to pick a lane 65% speed (was 45%), the read and the back picking his hole 60% (was 40%); a callout's own slow moment as it was */
      if(S.phase==='live'){ update(S.seq?dt*.8:dt); if(S.fx) runFx(dt); if(M&&M.liveTick) M.liveTick(dt); }
      else if(S.phase==='regroup'&&typeof subsUp==='function'&&subsUp()){ /* (12-24) they wait while Subs is open */ }
      else if(S.phase==='regroup'){ runRegroup(rdt); if(M&&M.preTick) M.preTick(rdt); }
      else if(S.phase==='motion') runMotion(rdt);
      else if(S.phase==='pre'){ if(M&&M.preTick) M.preTick(rdt); }
      else if(S.phase==='kick') runKick(rdt);
      else if(S.phase==='ret') retTick(dt);
      else if(S.phase==='done'&&S.t<99){ S.t+=dt; if(S.fx) runFx(dt); if(S.ps) runPs(); if(M&&M.preTick) M.preTick(rdt);
      aw(dt); if(window.PARTY) PARTY.after(S,dt,burst); settle(dt); } stepParts(dt); feel(); show(); if(REC) recTick(rdt); }
      /* (12-23) THE SOUND watches the field once a frame. On a head-to-head film with the colours swapped the ball is the other team's, so the crowd is too */
      const cut=wasFilm&&!FP; wasFilm=!!FP;   /* a film has just gone and the game stands where it stood: nothing has happened, nobody makes a sound about it a second time */
      if(typeof SND!=='undefined'){ const sw=!!((FP&&(FP.swap||FP.them))||(S.kick&&S.kick.sw)||(S.ret&&S.ret.sw)), hm=((S.home&&S.home.k)||'o')==='o'; if(S.on) SND.watch(S,{home:hm!==sw,film:!!FP,quick:!!(FP&&FP.them),dd:FP&&FP.F.m&&FP.F.m.dd,cut,M:MATCH,FC,song:sw?(typeof CPU!=='undefined'&&CPU&&CPU.name):(typeof ME!=='undefined'&&ME&&ME.name)}); else SND.idle(rdt); }
      crTick(cut);
    }catch(e){ console.error(e); }
    requestAnimationFrame(loop); }
  /* the two choices of a quarterback with the ball, in the bottom corners of the field while he has it; the plays are away */
  function corner(h){ if(!LVB||LVB._h===h) return; LVB._h=h; LVB.innerHTML=h; }
  const plays=up=>{ if(CTL) CTL.classList.toggle('away',!up); }, measure=()=>{ const k=W+'x'+H; if(SHK===k||!W||!CTL) return; const h=CTL.offsetHeight||0; if(h>90){ SH=h; SHK=k; fit(); } };
  /* (12-30) HIKE AND NEXT STAND CLEAR OF TIMEOUT (KNOB clearBtn): 3 px lay between them, and a timeout can't be taken back. Android asks for 8 dp between two targets
     (support.google.com/accessibility/android/answer/7101858); a thing that can't be undone shouldn't sit right beside the one that is tapped all the time, room between them makes the slip rarer
     (nngroup.com/articles/proximity-consequential-options). The room is in .acts.clr. And Timeout, which comes up on the result where the thumb may still be cutting, answers a third of a second
     after the whistle, as the cards do (TAPWAIT): on a touch screen a finger that waits for one signal needs .38 s (pmc.ncbi.nlm.nih.gov/articles/PMC6152888), so what comes sooner was meant for the play.
     Next, Hike and all the others answer at once */
  const actsCls=()=>KNOB('clearBtn',1)?'acts clr':'acts', timeOut=()=>{ if(KNOB('clearBtn',1)&&S.phase==='done'&&performance.now()-(S.doneAt||0)<TAPWAIT) return; MATCH.timeout(); };
  function buttons(){
    /* (12-23) nothing has started yet and the match-up sheet was put away: the one thing to do is kick off */
    if(MATCH&&MATCH.waits&&MATCH.waits()){ corner(''); $('#calls').classList.add('off'); const el=$('#acts'); el.className=actsCls(); el._h=''; el.innerHTML='<i></i><button class="go" id="hike">Kick off</button><i></i>'; $('#hike').onclick=()=>MATCH.kickOff(); plays(true); return; }
    if(S.phase==='kick'||S.phase==='ret'){ $('#acts').innerHTML=''; corner(''); plays(false); return; } const acts=h=>{ const el=$('#acts'); el.className=actsCls(); if(el._h===h&&el.firstElementChild) return; el._h=h; el.innerHTML=h; };
    /* (user 12-13: the plays were gone at the snap in head to head) a kick or a return hides the plays, and only a reset that
       still saw that kick or return brought them back; a replay in between (a clip, their drive) forgets the return, so the
       next drive had no plays to pick. Whenever the buttons are drawn and no kick or return is running, the plays show. */
    if(!S.kick&&!S.ret){ const cl=document.getElementById('calls'); if(cl&&cl.style.visibility==='hidden') cl.style.visibility=''; }
    const pre=S.phase==='pre'||!!arr(), live=S.phase==='live'||S.phase==='motion', done=S.phase==='done', qbHas=live&&S.ball.holder===S.QB&&!S.runCall, choose=pre||S.phase==='regroup'; plays(!live); if(!qbHas) corner('');
    /* Run or Pass, then that side's four for this down; on the result screen of a drive that goes on, the next down's four already (12-23) */
    if(CX){ const nx=nextHand(), fresh=!!nx&&!nx.seen, M=MATCH&&MATCH.M; if(nx) nx.seen=true; if(!live) $('#calls').classList.toggle('off',!choose&&!nx);   /* nothing to pick: just Next, and more of the field */
      CX.row({kind:S.kind,hand:(nx||S).hand[S.kind],call:nx?null:S.call,pick:choose||!!nx,choose,live,fresh,subs:typeof subsAvail==='function'&&subsAvail()}); }
    if(pre&&S.fourth){ const fgd=S.goal+17, fg=fgd<=FGMAX, C4=MATCH&&MATCH.clockUI?MATCH.clockUI():{run:false,tos:0};
      acts(`<div class="grp"><button id="punt">Punt</button><button id="fg" ${fg?'':'disabled'}>FG ${fgd}<small>${fgWord(fgd)}</small></button></div><button class="go" id="goforit">Go for it</button><button id="tmo" ${C4.run&&C4.tos>0?'':'disabled'}>Timeout ${'●'.repeat(C4.tos)}${'○'.repeat(Math.max(0,3-C4.tos))}</button>`);
      measure(); $('#goforit').onclick=()=>{ S.fourth=false; buttons(); }; $('#punt').onclick=()=>MATCH.punt(); $('#fg').onclick=()=>{ if(!fg) return; land(); fgStart(fgd); }; $('#tmo').onclick=()=>MATCH.timeout();
      return; }
    const C=MATCH&&MATCH.clockUI?MATCH.clockUI():{run:false,tos:0,canSpike:false}, setting=pre||S.phase==='regroup';
    if(setting){ const fgd=S.goal+17, fgOk=fgd<=FGMAX&&MATCH&&MATCH.kick&&!(MATCH.M&&MATCH.M.conv);
      acts(`<div class="grp"><button id="spk" ${(C.knee||C.canSpike)&&pre?'':'disabled'}>${C.knee?'Knee':'Spike'}</button>${fgOk?`<button id="fgk" ${pre?'':'disabled'}>FG ${fgd}<small>${fgWord(fgd)}</small></button>`:''}</div><button class="go" id="hike" ${pre?'':'disabled'}>Hike</button><button id="tmo" ${C.run&&C.tos>0?'':'disabled'}>Timeout ${'●'.repeat(C.tos)}${'○'.repeat(Math.max(0,3-C.tos))}</button>`);
      $('#hike').onclick=hike; measure(); $('#spk').onclick=()=>{ land(); C.knee?knee():MATCH.spike(); }; $('#tmo').onclick=()=>MATCH.timeout(); const fk=$('#fgk'); if(fk) fk.onclick=()=>{ land(); if(S.phase==='pre') fgStart(fgd); }; return; }
    /* (12-23) live, the plays are away and only what he can do is there, in the corners; after the play Next, in the middle where Hike was */
    if(live){ if(qbHas&&S.phase==='live'&&!FP) corner((S.scram?'<i></i>':'<button type="button" id="scr">Scramble</button>')+'<button type="button" id="away">Throw away</button>'); }
    else { acts(`<i></i><button class="go" id="hike">Next</button>${done&&C.run&&C.tos>0?`<button id="tmo">Timeout ${'●'.repeat(C.tos)}${'○'.repeat(Math.max(0,3-C.tos))}</button>`:'<i></i>'}`); $('#hike').onclick=hike; } { const t=$('#tmo'); if(t) t.onclick=timeOut; }   /* user 11-25: call it on the result screen, before Next starts the clock */
    /* on the result screen the right-hand button can be Timeout instead (v973), so these two are wired only when they are there */
    if($('#away')) $('#away').onclick=()=>{ if(S.phase==='live'&&S.ball.holder===S.QB) end('Thrown away','Out of bounds. Next down.','inc',0); };
    if($('#scr')) $('#scr').onclick=()=>{ if(S.phase==='live'&&S.ball.holder===S.QB&&!S.runCall){ S.carrier=S.QB; S.scram=true; if(KNOB('qbSpd',1)) S.QB.vmax=QBRUN(S.QB); else S.QB.vmax*=1.05; S.QB.acc=400; { const Q=S.QB, h=Math.hypot(Q.vx,Q.vy)||0; Q.vx=h>.3?Q.vx/h*Q.vmax:0; Q.vy=h>.3?Q.vy/h*Q.vmax:Q.vmax; } hint('Tap left or right of him to cut'); buttons(); } };
  }
  /* match each man from the last play to his place in the next one, by side and position */
  function carry(old,shift,dx){ const groups={}, used={}; old.forEach(o=>{ const k=o.side+o.pos; (groups[k]=groups[k]||[]).push(o); });
    S.P.forEach(p=>{ const k=p.side+p.pos, i=used[k]||0; used[k]=i+1; const o=(groups[k]||[])[i]; if(!o) return;
      p.x=clamp(o.x+(dx||0),FC-SIDE+1,FC+SIDE-1); p.y=clamp(o.y+shift,p.y0-14,p.y0+14); p.state='run'; }); }
  /* (12-23) the camera slides over to the next line of scrimmage instead of cutting to it (a cut as before for anyone who has asked for less motion, and in the bots) */
  function glide(c){ if(FEEL.off) return; S.cam={x:clamp(c.x,-14,14),y:clamp(c.y,-18,26)}; S.gl=true; }
  function regroup(yd,down,togo){ const old=S.P.map(p=>({side:p.side,pos:p.pos,x:p.x,y:p.y})), shift=S.yd-yd, FC0=FC, C0=S.cam, el=$('#res'), up=/\bshow\b/.test(el.className);
    sitOnly(yd,down,togo,S.nx&&S.nx.r&&S.nx.at===[yd,down,togo].join()?S.nx:null); carry(old,shift,FC-FC0); S.phase='regroup'; glide({x:C0.x+FC-FC0,y:C0.y+shift}); S.rgT=0; if(up) el.className='result bye'; buttons(); hint('Getting set'); }
  /* the men walk back to the line in their own time, the clock at twice real time with them, and at six once they are set (v6-match.js). There was a
     Hurry button for a day (12-23): gone (12-24, Bryan: "people would just press hurry every single time", "I kind of liked how it was before") */
  function runRegroup(dt){ S.rgT+=dt; let moving=0; const A=arr(); if(A&&A.P!==S.P) onMap(A);
    S.P.forEach(p=>{ const dx=p.x0-p.x, dy=p.y0-p.y, d=Math.hypot(dx,dy);
      if(d>.15){ moving++; const sp=Math.min(d/dt,A?onPace(A,p,d):p.side==='o'?5:4.4); p.x+=dx/d*sp*dt; p.y+=dy/d*sp*dt; p.vx=dx/d*sp; p.vy=dy/d*sp;
        p.facing=face8(dx,dy,p.facing); p.state='run'; p.ph+=sp*dt*1.5; }
      else { p.x=p.x0; p.y=p.y0; p.vx=p.vy=0; p.state=p.home; p.facing=p.side==='o'?'up':'down'; } });
    if(A){ if(!moving||S.rgT>A.end) land(); return; }
    if(!moving||S.rgT>5){ S.P.forEach(p=>{ p.x=p.x0; p.y=p.y0; p.state=p.home; p.facing=p.side==='o'?'up':'down'; }); S.phase='pre'; buttons(); hint(preHint()); } }
  /* (12-30) THE FIRST LINE OF A DRIVE COMES ON (LAB.comeOn=0: they stand there, as before). The defense is first and set after 1.2 seconds, your eleven jog in from the side your bench is
     on and are set before two, while you look at your plays. Nobody waits for it: Hike, Knee, FG or a finger on the field and everybody is in his place at once (land); another card, and
     they run to the new places. Everything was dealt and saved before they set off, and where a man comes from is his place and his number: no die is thrown.
     S.arr is the mark, good for the plays it was made with. Between plays they walk as they always did */
  const arr=()=>S.phase==='regroup'&&S.arr&&S.arr.hand===S.hand?S.arr:null;
  /* who has to be there when: made anew when another card put new men in their places. Nobody holds the ball till he stands */
  function onMap(A){ const old=A.P; A.P=S.P; A.at=new Map(); A.end=0; S.ball.holder=null; S.P.forEach(p=>{ let d=Math.hypot(p.x0-p.x,p.y0-p.y); if(old&&d>7.5){ p.x=p.x0+(p.x-p.x0)*7.5/d; p.y=p.y0+(p.y-p.y0)*7.5/d; d=7.5; }   /* the other card may want him on the other side: he is part of the way there, not three seconds off */
      const at=old?S.rgT+.15+d/8.5:p.side==='d'?.85+d*.04:1.15+d*.055; A.at.set(p,at); A.end=Math.max(A.end,at+.2); });
    if(old){ S.phase='pre'; hint(preHint()); S.phase='regroup'; } }
  /* he slows down as he gets there: a run, a jog, the last two steps */
  const onPace=(A,p,d)=>Math.min(9,Math.max(1.2,1.25*d/Math.max(.03,(A.at.get(p)||0)-S.rgT)));
  function land(){ if(!arr()) return; S.arr=null; S.P.forEach(p=>{ p.x=p.x0; p.y=p.y0; p.vx=p.vy=0; p.state=p.home; p.facing=p.side==='o'?'up':'down'; }); S.ball.holder=S.QB; S.phase='pre'; buttons(); hint(preHint()); }
  function comeOn(){ const M=MATCH&&MATCH.M; if(!KNOB('comeOn',1)||FEEL.off||FP||S.phase!=='pre'||S.kick||S.ret||!S.P||!S.P.length||!M||M.drill||M.conv||(M.otS&&M.otS.college)) return;
    const sd=homeK()==='o'?-1:1, put=[], far=2.4+(S.rec||[]).reduce((m,p)=>(p.route||[]).reduce((n,r)=>Math.max(n,Math.abs(p.x0+r[0])),Math.max(m,Math.abs(p.x0))),13);   /* who lines up next to the bench has the shortest way: nobody comes from so far out that the camera would have to pull back for him */
    S.P.forEach((p,i)=>{ const o=p.side==='o', w=o?sd:-sd, h=hashU((p.num||1)+i*7,3), g=hashU((p.num||1)+i*7,11), way=Math.max(0,...(p.route||[]).map(r=>r[0]*w)), lim=Math.max(p.x0*w+1.5,Math.min(far-(o?way:0),FC*w+SIDE+.6)); let x=w*Math.min(p.x0*w+(o?8.6+h*3.2:4.8+h*2.6),lim), y=p.y0+(o?-1:1)*Math.min(o?1+g*3:.6+g*2.4,.36*Math.abs(x-p.x0));   /* nearly straight across, so they are all seen from the side: one set of drawings for everybody, and the painter stands still while they come */
      for(let n=0;n<9&&put.some(q=>Math.hypot(q[0]-x,q[1]-y)<1.1);n++) y+=o?-.7:.7; put.push([x,y]); p.x=x; p.y=y; p.state='run'; p.facing=face8(p.x0-x,p.y0-y,''); });
    S.arr={hand:S.hand,P:null}; S.rgT=0; S.phase='regroup'; onMap(S.arr); buttons();
    if(W&&HV) VLO=W*(4-Math.min(...S.P.map(p=>p.side==='o'?p.y0:0)))/Math.max(40,HV*.29-24); }   /* as wide from the start as the camera is going to be (frame), or it would come in with them and go out again as they stand */
  /* a finger on the field: they are in their places before anybody else hears of it. S.ran: the receiver it came down on as he ran, a route drawn now is his and not that of the man who stands there */
  $('#fw').addEventListener('pointerdown',e=>{ S.ran=null; if(S.on&&!FP&&arr()&&!(e.target.closest&&e.target.closest('button,.banner,.subs'))){ const b=cv.getBoundingClientRect(), d=q=>{ const [x,y]=toS(q.x,q.y); return Math.hypot(b.left+x-e.clientX,b.top+y-e.clientY); }; const p=(S.rec||[]).slice().sort((p,q)=>d(p)-d(q))[0]; if(p&&d(p)<30) S.ran=p; land(); } },true);
  const preHint=()=>S.fourth?'Fourth down':S.read?(S.read.kind==='read'?'Hike, then read the end: keep it or give it':'Hike, then read your man: throw it or hand it off'):S.jet?'Hike: motion, then tap beside him to cut':S.runCall?(LAB_CTL()?'Hike, then hold to wait for a hole':'Hike, then tap beside the back to cut'):drawOK()?'Draw a route from any receiver, or hike':'Hike, then tap to lob it, hold to zip it';
  /* THE DEFENSE LEARNS YOUR GAME (user 12-16: "how hard would it be for the defense to be smart, and to respond to how you
     play in game. I think the goal here is to make a balanced offense the best path. I still want managers to be able to do
     a run heavy or pass heavy game style"). It remembers every call of the game (MATCH keeps them, M.calls: R a run, P a
     pass, Q the quarterback running; small letters are downs where anyone would have guessed it, and count less), the recent
     ones most. A mix anywhere near even changes nothing. Well past that it leans: against the run it blitzes more and brings
     men down near the line (S.load), which leaves more room to throw; against the pass it covers more and backs off
     (S.light), which leaves more room to run. It leans, it never sells out: the normal looks still come up. */
  function leanOf(){ if(!KNOB('smart',1)) return {run:0,pass:0,qb:0,s:.48};
    const MM=typeof MATCH!=='undefined'&&MATCH&&MATCH.M, C=(window.LAB&&LAB.calls!=null?LAB.calls:MM&&MM.calls)||'', P0=KNOB('smPrior',6), keep=KNOB('smKeep',.93);
    let r=.48*P0, n=P0, q=0, w=1; for(let i=C.length-1;i>=0;i--){ const c=C[i], k=w*(c===c.toLowerCase()?.4:1), u=c.toUpperCase(); n+=k; if(u==='R') r+=k; else if(u==='Q'){ r+=k*.5; q+=k; } w*=keep; }
    const s=r/n, lo=KNOB('smRun0',.52), hi=KNOB('smRun1',.7), p0=KNOB('smPass0',.34), p1=KNOB('smPass1',.17);
    return {run:clamp((s-lo)/(hi-lo),0,1),pass:clamp((p0-s)/(p0-p1),0,1),qb:clamp((q/n-.12)/.25,0,1),s}; }
  function callCoverage(){ const qb=who(0), legs=qb&&qb.a?qb.a[2]:70, w={cover3:.3,man:.2,cover4:.14,cover2:.14,c2man:.08,blitz:.09,cover0:.05,tampa2:.07,cover6:.07,firezone:.06,match:.07,bracket:.04,spy:legs>=85?.09:.02,prevent:0,goalline:0}, add=(o)=>Object.entries(o).forEach(([k,v])=>w[k]=Math.max(.02,w[k]+v));
    const short=S.togo<=2, goal=S.goal<=3, red=S.goal<=12, third=S.down>=3;
    if(short||goal) add({man:.2,cover0:goal?.18:.1,blitz:.14,cover3:.05,cover4:-.1,cover2:-.1,c2man:-.05});
    else if(third&&S.togo>=7) add({cover3:.08,cover2:.06,cover4:.1,cover0:.06,blitz:.05,man:-.08});
    else if(third&&S.togo>=4) add({cover2:.12,c2man:.06,blitz:.04});
    if(red&&!goal) add({man:.1,cover0:.04,cover4:-.06});
    const U=units(), cb=(erR(U.CB[0].s.cov)+erR(U.CB[1].s.cov))/2, wa=who(2), wb=who(3), wr=(((wa&&wa.r)||82)+((wb&&wb.r)||82))/2, m=clamp(1+(cb-wr)/20,.35,1.7);
    ['man','blitz','cover0','c2man','bracket','spy','match'].forEach(k=>w[k]*=m);
    const kq=kStyle(), kLn=kq&&(kq!=='umbrella'||S.goal>20)?KINDS.LEAN[kq]:null; if(kLn){ const f=KNOB('kCharK',1); for(const k in kLn) w[k]*=1+(kLn[k]-1)*f; }   /* (try-out kChar) bend, don't break: inside the 20 an umbrella folds up and plays like anyone */
    { const MM=typeof MATCH!=='undefined'&&MATCH&&MATCH.M, lead=MM?(MM.score[1]||0)-(MM.score[0]||0):0, late=MM&&(MM.q===2||MM.q===4)&&!MM.otS&&MM.clock<=120;
      w.goalline=goal?.35*KNOB('dGoal',3):S.togo<=1?KNOB('dShort1',.2):0;   /* (12-29) the goal line front three times as often there, and now and then with a yard to go */ w.prevent=late&&lead>=4&&S.goal>20?.5:0; if(goal){ ['tampa2','cover6','match','prevent'].forEach(k=>w[k]=0); } }
    /* how far it leans this down: half as far when the down and distance already say the other thing (3rd and long against a
       running team, short yardage against a passing one) */
    const T=leanOf(), long=third&&S.togo>=7, LR=T.run*(long?.5:1), LP=T.pass*(short||goal?.5:1), tot=()=>Object.values(w).reduce((a,b)=>a+b,0);
    S.lean=T; S.load=S.light=false;
    if(LR>0){ const t=tot(); ['cover2','tampa2','cover4','cover6','match','c2man','prevent'].forEach(k=>w[k]*=1-LR*KNOB('smCut',.6)); w.blitz+=t*LR*(KNOB('smBlitz',.14)+KNOB('smBlitz2',.1)*LR); w.cover0+=t*LR*(KNOB('smZero',.08)+KNOB('smZero2',.18)*LR); S.load=Math.random()<LR*KNOB('smLoad',.9); S.loadK=.4+.6*LR; }
    { const H=KNOB('dStack',.6); if(H&&(short||goal)&&!S.load){ S.load=Math.random()<H; S.loadK=.7; } }   /* (12-29) short yardage: a man more in the box, more often than not */
    if(LP>0){ const t=tot(); ['blitz','cover0','firezone','cover4','cover6','tampa2'].forEach(k=>w[k]*=1-LP*KNOB('smPcut',.6)); w.c2man+=t*LP*KNOB('smC2',.22); w.bracket+=t*LP*KNOB('smBr',.16); w.cover2+=t*LP*KNOB('smCv2',.06); S.light=Math.random()<LP*KNOB('smLight',.8); }
    if(T.qb>0) w.spy+=tot()*T.qb*KNOB('smSpy',.2);
    if(kq==='wall'&&!long&&!S.light&&Math.random()<KNOB('wlLoad',.18)&&!S.load){ S.load=true; S.loadK=KNOB('wlK',.45); }   /* (try-out kChar) the wall has a safety down in the box most downs, whatever you have been calling */
    let x=Math.random()*Object.values(w).reduce((a,b)=>a+b,0); for(const [k,v] of Object.entries(w)){ if((x-=v)<=0) return k; } return 'cover3'; }
  function reset(keepLook){
    const rg=S.phase==='regroup', gl=S.gl&&(rg||S.phase==='pre')?S.cam:null, keep=rg?S.P.map(p=>({side:p.side,pos:p.pos,x:p.x,y:p.y})):null;
    /* the defense calls its coverage once a down, and with it who presses and who would bite on a fake: tapping through
       plays shows the same look every time, so you can't shop for a better one */
    if(!keepLook||!S.draws||S.draws.length<24){ S.look=callCoverage(); S.draws=Array.from({length:24},()=>Math.random()); }
    S.phase='pre'; S.landed=null; S.caught=false; S.result=null; S.knee=false; setup(); S.P.forEach(p=>{ p.x0=p.x; p.y0=p.y; p.home=p.state; });
    if(rg){ carry(keep,0); S.phase='regroup'; } if(gl) glide(gl); else S.gl=false;
    $('#res').className='result'; hint(rg?'Getting set':preHint()); buttons();
  }
  /* (12-29) HE TAKES A KNEE (MATCH says when: ahead, inside the last two minutes). The snap comes to him, he goes one step back and down on a knee; both lines come up out of their
     stance and stand there. It is a play like any other for the clock, the down, the save and the film, only nobody runs, blocks or rushes: nothing of update() is asked, and no dice. The men who
     stand are drawn so from S.knee and the play's own time, so a film has them too; on a phone from before today they stay in their stance */
  const KNEE_AT=.6, KNEE_LEN=1.6, kneeLag=p=>.08+.3*hashU((p.num||1)+(p.pos==='OL'||p.pos==='DL'?0:40),p.side==='o'?3:8);
  function knee(){ if(FP||S.phase!=='pre'||document.querySelector('.subs.show,.hx-tray')||!MATCH||!MATCH.clockUI||!MATCH.clockUI().knee) return; if(FILMON) recStart(); if(MATCH.act) MATCH.act('snap');
    Object.assign(S,{t:0,knee:true,runCall:true,read:null,jet:null,mot:null,carrier:null,hold:null,press:null,drawR:null,selR:null,qThrow:null,gaps:null});
    { const C=S.P.find(p=>p.ctr), Q=S.QB; S.snapV=C&&Q?{x:C.x,y:C.y+.3,d:Math.round(Math.max(.07,dist(C,Q)/15)*100)/100}:null; } S.phase='live'; buttons(); hint(''); }
  function kneeStep(dt){ const t=S.t, Q=S.QB, a=S.snapV?S.snapV.d:.1; S.P.forEach(p=>{ if(p===Q) return; p.vx=p.vy=0; if(p.state==='stance3'&&t>=kneeLag(p)) p.state='stance'; });
    if(t<a+.06){ Q.vx=Q.vy=0; Q.state='stance'; Q.facing='up'; } else if(t<KNEE_AT){ Q.vx=0; Q.vy=-2.2; Q.y+=Q.vy*dt; Q.ph=(Q.ph||0)+2.2*dt*1.5; Q.state='run'; Q.facing='up'; Q.bkp=1; } else { Q.vx=Q.vy=0; Q.bkp=0; if(Q.state!=='kneel') Q.facing=S.RB&&S.RB.x>Q.x?'upLeft':'upRight'; Q.state='kneel'; }   /* turned away from the back beside him */
    if(t>=KNEE_LEN) end('Knee','-1 yard','loss',-1); }
  /* and how he gets down there: the last three drawings of a man getting up, the other way round */
  const kneeDown=()=>{ const u=S.t-KNEE_AT; return u<0||u>=.16?0:u<.05?8:u<.1?7:6; };
  /* how a man stands while it goes on: as he was at the line, then up out of it, then at his ease */
  function kneeMan(p,st,face){ const now=performance.now()/1000, u=S.t-kneeLag(p), h=hashU((p.num||1)+(p.side==='o'?0:101),7); if(u<0){ const w=typeof STANCE!=='undefined'&&STANCE.waiting?STANCE.waiting(p,S,now):null; return w?[w[0],w[1],w[2]||face]:[st,0,face]; }
    return u<.13?['stance',0,face]:[h<.42?'stHips':'stRest',[0,1,2,1][Math.floor(now/1.05+h*4)%4],face]; }
  function hike(){ if(FP||document.querySelector('.subs.show,.hx-tray')) return; land(); if(S.phase==='done') return MATCH.next(); if(S.phase!=='pre') return; if(S.drawR&&KNOB('oneFinger',1)) routeEnd(); if(FILMON) recStart();
    if(S.jet||S.mot){ S.phase='motion'; S.mt=0; buttons(); hint('Motion'); return; }
    snap(); }
  /* MAN COVERAGE SET AT THE SNAP (user 12-07): the backers and safeties in man on the tight end and the back are paired by
     where those two line up when the ball is snapped, left with left and right with right, not by the routes the play was
     going to run. A route drawn before the snap is covered like any other, and so is a back the play kept in to block who
     was given a route: in the blitz look the backer nearest him drops onto him. */
  function manAtSnap(){ if(S.runCall) return; const D=S.P.filter(d=>d.side==='d'&&!d.down&&d.role==='man'&&d.pos!=='CB'&&d.man&&/^(TE|RB)$/.test(d.man.pos));
    if(D.length===2){ const [a,b]=D.slice().sort((p,q)=>p.x-q.x), lo=a.man.x<=b.man.x?a.man:b.man; if(a.man!==lo){ const m=a.man, c=a.cush; a.man=b.man; a.cush=b.cush; b.man=m; b.cush=c; } }
    const RB=S.RB; if(S.look==='blitz'&&RB&&RB.route&&!S.P.some(d=>d.side==='d'&&d.man===RB)){ const l=S.LB.filter(d=>!d.down).sort((a,b)=>Math.abs(a.x-RB.x)-Math.abs(b.x-RB.x))[0]; if(l){ l.role='man'; l.man=RB; l.cush=1.6; l.gap=null; } } }
  function snap(){ manAtSnap(); if(!FP&&typeof MATCH!=='undefined'&&MATCH.act) MATCH.act('snap');   /* (12-13) head to head: leaving mid-play counts it as a lost down */
    pickSet(); S.t=0; S.handT=PLAYS[S.call]&&PLAYS[S.call].qb?(PLAYS[S.call].delay||0):0;   /* (12-21) a designed QB run is read from the moment he takes off, as a handoff is from the handoff; it used to keep the last handoff's time */
    { const C=S.P.find(p=>p.ctr), Q=S.QB; S.snapV=C&&Q?{x:C.x,y:C.y+.3,d:Math.round(Math.max(.07,dist(C,Q)/15)*100)/100}:null; }   /* (12-23) the ball comes back to him from the center: a picture, he has had it since the snap as far as the game goes */
    S.setT={under:.8,pistol:.65}[S.form]||.55; S.qThrow=null; S.phase='live'; buttons(); hint(S.runCall?'':'Tap to lob it · hold to zip it'); if(S.read) hint(S.read.kind==='read'?'Read the end: tap to keep it, or let the back have it':PLAYS[S.call].rpo.tip); }
  /* HOW A MAN IN MOTION GETS GOING (user 12-06: they took too long to get going): he steps off at a fifth of his pace and
     is up to it in under half a second, easing in, then holds it. (v1028 eased him up over the whole motion from half his
     average speed: on the long ones that was three seconds of jogging.) motPace: the play's pace, never faster than he can
     run, and how long the motion then takes; motDist: how far he's gone t seconds in. */
  const MOT_UP=.45, MOT_A0=.2, MOT_LOSS=MOT_UP*(1-MOT_A0)/3;
  function motPace(d,T,vmax){ const v=Math.min(Math.max(4,vmax),d/Math.max(.05,T-MOT_LOSS)); return {v,T:d/v+MOT_LOSS}; }
  function motDist(t,v){ if(t>=MOT_UP) return v*(t-MOT_LOSS); const u=t/MOT_UP; return v*(MOT_A0*t+(1-MOT_A0)*MOT_UP*(u-(1-(1-u)**3)/3)); }
  /* a man in motion on a pass: across (or out) to his spot at the play's pace, and snapped as he gets there so he's
     already going when his route starts from that spot; whoever has him in man runs with him */
  /* dx: where the motion is going: each man reads it, then moves on his own. T: how long it takes */
  function zoneBump(p,dx,T,dt){ if(!(LAB_ON()&&(window.LAB||{}).bump!==false)) return;
    S.P.forEach(d=>{ if(d.side!=='d'||d.man===p||d.pos==='DL'||d.role==='man'||d.role==='blitz') return;
      if(d.bx==null){ d.bx=d.x; d.bsx=d.spot?d.spot[0]:null; d.bwait=.1+Math.random()*.3; d.brate=2+Math.random()*1.8; d.bk=(d.pos==='LB'?.35:d.pos==='S'?.3:.15)*(.75+Math.random()*.5); d.bstate=d.state; }
      if(d.bsx!=null) d.spot=[d.bsx+dx*d.bk,d.spot[1]]; if(S.mt<d.bwait) return;
      const tx=d.bx+dx*d.bk*Math.min(1,(S.mt-d.bwait)/Math.max(.3,T-d.bwait)), step=(tx-d.x)*Math.min(1,dt*d.brate); d.x+=step;
      const v=Math.abs(step)/Math.max(dt,1e-3); if(v>.35){ d.state='run'; d.ph=(d.ph||0)+v*dt*1.6; } else if(d.state==='run') d.state=d.bstate||'stance'; }); }
  function runMot(dt){ S.mt+=dt; const M=S.mot, p=M.p, f=Math.min(1,motDist(S.mt,M.v)/M.d), px=p.x, py=p.y;
    p.x=p.x0+(M.to[0]-p.x0)*f; p.y=p.y0+(M.to[1]-p.y0)*Math.min(1,f*(M.dip||1)); p.vx=(p.x-px)/Math.max(dt,1e-3); p.vy=(p.y-py)/Math.max(dt,1e-3); p.state='run';
    p.facing=face8(p.vx,p.vy,p.facing); p.ph+=Math.hypot(p.vx,p.vy)*dt*1.5;
    const C=S.P.find(d=>d.man===p); if(C){ let cx=p.x; if(S.runCall){ const s=Math.sign(p.x0)||1; cx=s*Math.max(6.4,Math.abs(p.x)); if(Math.abs(p.x)<8) C.y+=(Math.max(3.4,C.y)-C.y)*Math.min(1,dt*5); S.P.forEach(d=>{ if(d.side==='d'&&d!==C&&Math.abs(d.y-C.y)<1.3&&Math.abs(d.x-cx)<1.3) cx=d.x+s*1.3; }); }   /* (12-29) a receiver who comes in to block takes his man with him as far as the edge, a step off the line: never onto a man of his own side */
      C.x+=(cx-C.x)*Math.min(1,dt*4); C.state='run'; C.ph+=dt*6; }
    /* LAB (user 12-05): a zone bumps with the motion: backers shift about a third of the way with him, safeties a bit less, zone corners a touch, spots and all */
    zoneBump(p,M.to[0]-p.x0,M.T,dt);
    if(f>=1){ const sp=Math.min(p.vmax,M.v), ux=(M.to[0]-p.x0), uy=(M.to[1]-p.y0), ul=Math.hypot(ux,uy)||1;
      p.vx=ux/ul*sp; p.vy=uy/ul*sp; p.x0=p.x; p.y0=p.y; if(C) C.state='stance'; snap(); } }
  /* the jet goes flat out, up to his top speed as quickly as any man in motion: back and across on a curve, down to the
     depth he takes it at by 45% of the way, never faster than he can run along it, and snapped as he gets to his spot.
     jetAt: where he is s along that curve, and whether he's there. */
  function jetAt(J,x0,x1,s){ const N=48, yAt=f=>J.y0+(JET_Y-J.y0)*(1-(1-Math.min(1,f/.45))**2); let px=x0, py=J.y0, a=0;
    for(let i=1;i<=N;i++){ const x=x0+(x1-x0)*i/N, y=yAt(i/N), l=Math.hypot(x-px,y-py); if(a+l>=s){ const u=l?(s-a)/l:1; return [px+(x-px)*u,py+(y-py)*u,false]; } a+=l; px=x; py=y; }
    return [x1,JET_Y,true]; }
  function runMotion(dt){ if(S.mot&&!S.jet) return runMot(dt); S.mt+=dt; const J=S.jet, dir=PLAYS[S.call].jdir||PLAYS[S.call].dir, x0=J.x0, x1=PLAYS[S.call].jsnap!=null?PLAYS[S.call].jsnap:dir*JET_SNAP;
    const v=Math.max(4,J.vmax), [nx,ny,there]=jetAt(J,x0,x1,motDist(S.mt,v));
    const px=J.x; J.x=nx; J.y=ny; J.vx=(J.x-px)/Math.max(dt,1e-3); J.vy=0; J.state='run'; J.facing=dir>0?'right':'left'; J.ph+=Math.abs(J.vx)*dt*1.5;
    const C=S.CB.find(c=>c.man===J); if(C){ C.x+=(J.x-C.x)*Math.min(1,dt*4); C.state='run'; C.facing=dir>0?'right':'left'; C.ph+=dt*6; }
    if(KNOB('jetBump',1)&&S.look!=='goalline') zoneBump(J,x1-x0,Math.hypot(x1-x0,JET_Y-J.y0)/v+MOT_LOSS,dt);   /* (12-30) the same for the man who gets the ball: a zone moved with every man in motion except the jet, so on a jet sweep nobody was at the edge he ran to */
    if(there){ J.vx=(Math.sign(x1-x0)||dir)*Math.min(J.vmax,v); if(C) C.state='stance'; snap(); } }
  /* THE THROW IS A PRESS. Put a finger where the ball should go: let go at once and it's lobbed, high and soft, over
     whoever is underneath; hold it and it gets flatter and faster, up to a bullet at a second and a half. */
  const fw=$('#fw'); fw.addEventListener('contextmenu',e=>e.preventDefault());
  /* (12-30) ONE FINGER (KNOB oneFinger): the finger that began a hold, a press or a route is the one that aims it and lets it go; the other thumb, or the palm, used to begin it again, and
     whichever came off first threw the ball. Every one of them carries its finger's number (fid; none with the switch off, and then every finger answers, byF). spareF: another one, while
     that finger is down. A new touch the phone calls its first says no other finger is on the glass: whatever is still held then has lost its end on the way, and is let go (letGo) */
  const fid=e=>KNOB('oneFinger',1)?e.pointerId:null, byF=(o,e)=>!!o&&(o.id==null||o.id===e.pointerId), heldF=()=>S.phase==='pre'||S.phase==='regroup'?S.drawR:S.hold||S.press,
    spareF=e=>{ const o=heldF(); return !!o&&o.id!=null&&o.id!==e.pointerId&&e.isPrimary===false; }, letGo=()=>{ S.hold=null; S.press=null; S.gaps=null; S.drawR=null; };
  fw.addEventListener('pointerdown',e=>{ if(!S.on||FP||S.knee||!(S.phase==='live'||S.phase==='ret')||(S.ret&&S.ret.kind==='mypunt')||spareF(e)) return; const r=cv.getBoundingClientRect(); FEEL.tap={x:e.clientX-r.left,y:e.clientY-r.top,t0:performance.now(),col:S.carrier||S.runCall||S.phase==='ret'?'#FF8E1C':'#4C9EFF'}; });
  /* (12-30) a film of the other manager's play, once it has been blown dead: a tap goes on to the next one. His touchdown only where the film of it used to stop, six seconds on */
  fw.addEventListener('pointerdown',e=>{ if(!S.on||!FP||!FP.tap||!FP.shown||!SCENES_ON()||(e.target.closest&&e.target.closest('button,.banner,.subs'))) return; const fr=FP.F.fr, d=fr.find(f=>f.s&&f.s.phase==='done'); if(d&&fr.some(f=>f.s&&f.s.flashT!=null)&&FP.r<d.r/1000+6) return; filmEnd(true); });
  fw.addEventListener('pointerdown',e=>{ if(!S.on||FP||S.knee||spareF(e)) return; const r=cv.getBoundingClientRect(), px=e.clientX-r.left, py=e.clientY-r.top, was=heldF(); if(was&&was.id!=null) letGo();
    if(S.phase==='ret'){ const T=S.ret; if(T&&T.kind==='mypunt') return T.rep?undefined:puntSkip(); if(T&&T.kind!=='onside'&&LAB_CTL()&&(T.st==='live'||T.st==='air')&&!T.ready&&!T.R.down){ S.press={id:fid(e),t0:performance.now(),px,py,x0:px,y0:py,hold:false,ret:true}; try{ fw.setPointerCapture(e.pointerId); }catch(_){} return; }
      if(T&&T.st==='live') labTap(px,py); return; }
    if(drawOK()){ const hit=S.ran?[S.ran,0]:S.rec.map(q=>{ const [a,b]=toS(q.x,q.y); return [q,Math.hypot(a-px,b-py)]; }).sort((a,b)=>a[1]-b[1])[0], on=!!hit&&hit[1]<30, p=on?hit[0]:S.selR;
      if(!p) return; S.drawR={id:fid(e),p,pts:[[p.x,p.y]],moved:false,px,py};
      if(!on){ const w=toY(px,py); S.drawR.pts.push(inb(w.x,w.y)); S.drawR.moved=true; }
      try{ fw.setPointerCapture(e.pointerId); }catch(_){} return; }
    if(S.phase!=='live'&&!(S.phase==='motion'&&LAB_CTL()&&S.runCall)) return;
    if(S.read&&!S.read.done&&S.phase==='live'&&S.ball.holder===S.QB&&!S.carrier){
      /* (12-08) the zone read: a press is the keep, and from there he's the runner: let go quick and he just keeps it, hold on
         and the holes light up, let go on one to take it, as a back would */
      if(S.read.kind==='read'){ readKeep(); S.press={id:fid(e),t0:performance.now(),px,py,x0:px,y0:py,hold:false,keep:true}; try{ fw.setPointerCapture(e.pointerId); }catch(_){} return; }
      /* the RPO is a pass until the back has the ball: press anywhere, tap to lob, hold to zip; he keeps it and the back fakes */
      rpoPass(); S.hold={id:fid(e),px,py,t0:performance.now()}; try{ fw.setPointerCapture(e.pointerId); }catch(_){} return; }   /* LAB: a hold can start in the jet motion; it counts from the snap */
    if(S.ball.holder===S.QB&&!S.runCall&&S.carrier!==S.QB){ S.hold={id:fid(e),px,py,t0:performance.now()}; try{ fw.setPointerCapture(e.pointerId); }catch(_){} return; }
    if(LAB_CTL()&&S.runCall&&!S.press&&!S.seq&&!S.ps&&(S.carrier?!S.carrier.down&&S.carrier.y<-.2&&S.t<S.pwEnd:S.ball.holder===S.QB)){ S.press={id:fid(e),t0:performance.now(),px,py,x0:px,y0:py,hold:false}; try{ fw.setPointerCapture(e.pointerId); }catch(_){} return; }
    labTap(px,py); });
  function labGapAt(px,py){ if(!S.gaps) return null; let best=null,bd=46; S.gaps.forEach(g=>{ const [gx,gy]=toS(g.x,g.y), dd=Math.hypot(gx-px,gy-py); if(dd<bd){ bd=dd; best=g; } }); return best; }
  /* (12-08) the read option's keep, and the RPO's pull and throw */
  function readSlow(){ if(!S.read||S.phase!=='live') return false;
    if(!S.read.done) return !!(S.ball.holder===S.QB&&!S.carrier&&(S.read.kind!=='rpo'||S.t<=(PLAYS[S.call].rpo.win||9)));
    /* (12-10) HANDED TO THE BACK, still slow (user: 'once the ball is with the running back, can we keep it in slow mo for them
       until they choose a hole'): till a hole is picked, the time to pick one runs out or he reaches the line. Holding to pick
       has its own slow motion */
    const c=S.carrier; return !!(LAB_CTL()&&c&&c===S.RB&&!S.read.kept&&!S.read.pulled&&!c.down&&c.chose==null&&S.t<(S.pwEnd||0)&&c.y<-.1&&!(S.press&&S.press.hold)); }
  function readKeep(){ const QB=S.QB, t=S.t; S.read.done=true; S.read.kept=true; S.carrier=QB; S.ball.holder=QB; S.handT=t; S.pwEnd=t;
    QB.path=PLAYS[S.call].read.keep.map(a=>[a[0],a[1]]); QB.chose=null;
    { const q=QB.path[0], dx=q[0]-QB.x, dy=q[1]-QB.y, l=Math.hypot(dx,dy)||1; QB.vx=dx/l*QB.vmax*.6; QB.vy=dy/l*QB.vmax*.6; QB.acc*=1.35; QB.facing=dx<0?'left':'right'; } S.RB.role='fake'; pop('Keep','#4C9EFF',QB,.2);
    /* he's the runner now, as the back is after a handoff: time to pick a hole before the line, then cuts */
    if(LAB_CTL()){ QB.chose=null; S.pwEnd=t+clamp(labPathLen(QB,QB.path)/Math.max(4,QB.vmax)+.5,.6,2); hint('Hold to wait for a hole · tap ahead to truck'); } else hint('Tap left or right of him to cut · ahead to truck'); }
  function rpoPass(){ S.read.done=true; S.read.pulled=true; S.rpoPull=true; S.handT=S.t; S.RB.role='fake'; hint(''); }
  function rpoPull(){ const r=S.read.r; S.read.done=true; S.read.pulled=true; S.rpoPull=true; S.handT=S.t; S.setT=S.t; S.RB.role='fake';
    S.rpoAt=Math.max(S.t+.18,PLAYS[S.call].rpo.at||.6); hint(''); }
  function rpoGo(){ const r=S.read.r; S.rpoAt=null; if(r.down) return; const l=leadOf(r,.85), [px,py]=toS(l.x,l.y); throwTo(px,py,.85,r); }
  /* (user 12-11/12) THE SHUFFLE: a juke no longer beats every man in front of him by itself. The moment he cuts, each free
     defender within 3.5 yards in front of him (not on a block, not down, not diving, not already beaten) gets the juke's own odds,
     his elusiveness against that man's tackling (99 v 99 a coin flip). The man who wins slides with him (a plant, square to
     him, his own dust) and his tackle is a plain one, as if there had been no juke; the man who loses is left and can't tackle
     him off this juke (if he gets to him while it lasts, the juke or spin scene plays, Broke his ankles a share, as before). Men far off or behind him are untouched, so a runner already past everyone still goes. Defensive linemen never shuffle
     (user 12-12): a lineman who gets to him tries the tackle against the juke as before. Runs, catches
     and returns alike. */
  function shuffle(c,dir,fx,fy){ const t=S.t, lat=c.vx, el=elK(c);
    for(const p of S.P){ if(p.side!=='d'||p.pos==='DL'||p.down||p.state==='dive'||(p.missed&&t<(p.upAt||0))) continue;
      if((p.lockedBy&&dist(p,p.lockedBy)<1.3)||(p.blocked&&!p.shed)) continue;
      const dx=p.x-c.x, dy=p.y-c.y, d=Math.hypot(dx,dy); if(d>3.5||dx*fx+dy*fy<-.3) continue;
      if(Math.random()>=tkOk(p,el)*(1-JUKE(el))){ p.mirL=c.juke; p.plantUntil=t+.2; p.plantDir=-dir; p.mir=t+.3; p.mirC=c; dust(p,4,dir*2); if(window.LAB) LAB.mirLossN=(LAB.mirLossN||0)+1; continue; }   /* (user 12-14: "if a defender loses its juke roll I still want the animation played") he bites: feet planted the wrong way, square to him, his own dust, so a lost roll shows; looks only, his path and odds unchanged */
      p.vx=lat*.95+p.vx*.05; p.mirW=t+.5; p.plantUntil=t+.08; p.plantDir=dir; p.mir=t+.3; p.mirC=c; dust(p,4,-dir*2); if(window.LAB) LAB.mirN=(LAB.mirN||0)+1; } }
  function labTap(px,py){
    if(S.carrier&&!S.carrier.down&&S.carrier.state!=='leap'&&!S.seq&&!S.ps){ const c=S.carrier, [cx,cy]=toS(c.x,c.y), dir=px<cx?-1:1, el=c.pos==='RB'?A(c,1):c.pos==='WR'?.2+A(c,1)*.6:.4;
      /* a beat between cuts, a little shorter the more elusive he is: no spamming them */
      if(S.t<Math.max(S.cut?S.cut.t0:-9,S.lastAct||-9)+.95-el*.3) return;
      /* LAB: a tap ahead of him, up the field, lowers the shoulder: better trucking odds for a beat, no extra speed */
      if(LAB_CTL()){ const [ax,ay]=toS(c.x,c.y+3), fx=ax-cx, fy=ay-cy, fl=Math.hypot(fx,fy)||1, vx=px-cx, vy=py-cy, along=(vx*fx+vy*fy)/fl, across=Math.abs(vx*fy-vy*fx)/fl;
        xOff(c); if(along>10&&along>across){ c.truck=S.t+.45; c.lower=S.t+.4; S.lastAct=S.t; dust(c,4,0); return; } }
      /* the plant: he is already going sideways, at nearly full speed, the moment you tap */
      if(S.home&&(S.home.rain||S.home.snow)&&Math.random()<.085){ S.cut={dir,until:S.t+.24,t0:S.t}; c.path=null; slip(c,true); return; }
      const fv=Math.hypot(c.vx,c.vy), fx=fv>.5?c.vx/fv:0, fy=fv>.5?c.vy/fv:1;   /* the way he was going, before the cut */
      S.cut={dir,until:S.t+.24,t0:S.t}; c.path=null; c.juke=S.t+.34; c.plantUntil=S.t+.1; c.plantDir=dir; const sp=c.vmax*(.9+el*.35); c.vx=dir*sp*.88; c.vy=Math.max(.5,c.vy*.3); dust(c,7,-dir*2.5); shuffle(c,dir,fx,fy); } }
  fw.addEventListener('pointermove',e=>{ if(!byF(S.press,e)) return; const r=cv.getBoundingClientRect(); S.press.px=e.clientX-r.left; S.press.py=e.clientY-r.top; if(Math.hypot(S.press.px-S.press.x0,S.press.py-S.press.y0)>12) S.press.hold=true; });
  fw.addEventListener('pointerup',e=>{ const P=S.press; if(!byF(P,e)) return; const r=cv.getBoundingClientRect(), px=e.clientX-r.left, py=e.clientY-r.top;
    if(P.keep&&!P.hold){ S.press=null; return; }
    if(P.ret){ if(P.hold) return retCommit(labGapAt(px,py)); S.press=null; S.gaps=null; if(S.ret&&S.ret.st==='live') labTap(px,py); return; }   /* the tap that kept it is only the keep, not a cut as well */
    if(!P.hold&&performance.now()-P.t0<200){ S.press=null; labTap(px,py); return; } labCommit(labGapAt(px,py)); });
  fw.addEventListener('pointermove',e=>{ const D=S.drawR; if(byF(D,e)){ const r=cv.getBoundingClientRect(), px=e.clientX-r.left, py=e.clientY-r.top;
      if(!D.moved&&Math.hypot(px-D.px,py-D.py)<12) return; const w=toY(px,py), L=D.pts[D.pts.length-1]; if(Math.hypot(w.x-L[0],w.y-L[1])>.3){ D.pts.push(inb(w.x,w.y)); D.moved=true; } return; }
    if(!byF(S.hold,e)) return; const r=cv.getBoundingClientRect(); S.hold.px=e.clientX-r.left; S.hold.py=e.clientY-r.top; });
  /* let go inside a receiver's lead ring and the ball is thrown to the middle of it; accuracy still decides where it lands */
  function holdAim(h,pw){ const at=toY(h.px,h.py); let px=h.px, py=h.py, best=1e9, who=null;
    S.rec.forEach(r=>{ if(!r.route||r.down) return; const q=leadOf(r,pw), d=Math.hypot(q.x-at.x,(q.y-at.y)*1.4); if(d<catchR(r)+.35&&d<best){ best=d; [px,py]=toS(q.x,q.y); who=r; } });
    return [px,py,who]; }
  /* the drawn line becomes his route when the finger lifts, or at the snap if the other thumb hikes first: a lift in the middle of the play used to change his route there and then */
  function routeEnd(){ const D=S.drawR; S.drawR=null; const p=D.p; let len=0; D.pts.forEach((q,i,a)=>{ if(i) len+=Math.hypot(q[0]-a[i-1][0],q[1]-a[i-1][1]); });
      if(!D.moved||len<2){ S.selR=S.selR===p?null:p; return; }
      p.route=rdp(D.pts,.6).slice(1).slice(0,10).map(([x,y])=>[+(x-p.x).toFixed(2),+(y-p.y).toFixed(2)]); p.custom=true; p.role=null; p.leg=0; p.seg=undefined; p.rdelay=0;
      if(S.mot&&S.mot.p===p) S.mot=null; S.selR=null; }
  fw.addEventListener('pointerup',e=>{ if(byF(S.drawR,e)) return routeEnd();
    const h=S.hold; if(!byF(h,e)) return; S.hold=null; if(S.phase!=='live'||S.ball.holder!==S.QB) return; const pw=clamp((performance.now()-h.t0)/750,0,1);
    const [px,py,who]=holdAim(h,pw); throwTo(px,py,pw,who); });
  fw.addEventListener('pointercancel',e=>{ if(!KNOB('oneFinger',1)){ S.hold=null; S.drawR=null; return; } if(byF(S.hold,e)) S.hold=null; if(byF(S.press,e)){ S.press=null; S.gaps=null; } if(byF(S.drawR,e)) S.drawR=null; });   /* (12-30) a press the phone takes away leaves nothing behind: the holes stayed lit, and the next tap picked one */
  /* (12-30) A PLAY WAITS FOR HIM WHEN HE COMES BACK (KNOB awayStop): a call, another app or the lock hides the page and with it the play stands still, but it ran on the moment the page was
     back, before his thumb was. Now it lies under a dark veil with one play sign, and the first touch takes only that away: no throw, no cut. Solid, so nobody can stop a play to study it.
     The kicks, a knee and every film are as they were. The veil is put up as the page goes, so it is there in the first picture he sees; it goes at the click, the last word of a touch, or the
     button under it would get that click (and shortly after a long press, which has none). Only a touch that began on it (own): a finger that was down when he was called away is no answer */
  let VEIL=null; const veilOK=()=>S.on&&!FP&&!S.knee&&(S.phase==='live'||S.phase==='motion'||S.phase==='ret'&&!!S.ret&&(S.ret.kind==='ko'||S.ret.kind==='punt')&&!S.ret.ready&&S.ret.st!=='over'),
    veilOff=()=>{ if(VEIL) VEIL.remove(); VEIL=null; };
  function veilUp(){ if(VEIL||!veilOK()) return; let own=false; const b=VEIL=document.createElement('button'); b.type='button'; b.className='veil'; b.setAttribute('aria-label','Play'); b.style.top=fw.offsetTop+'px'; b.innerHTML='<i></i>';
    b.addEventListener('pointerdown',e=>{ e.stopPropagation(); own=true; }); b.addEventListener('pointerup',()=>{ if(own) setTimeout(()=>{ if(VEIL===b) veilOff(); },90); }); b.addEventListener('contextmenu',e=>e.preventDefault()); b.onclick=e=>{ if(own||!e.detail) veilOff(); }; fw.after(b); }
  if(document.addEventListener) document.addEventListener('visibilitychange',()=>{ if(document.hidden&&KNOB('awayStop',1)){ letGo(); veilUp(); } });
  /* THE NEXT PLAY IN ONE TAP (12-23): the moment a play ends and the drive goes on, the next down's hand is dealt (the same
     deal it always was, only sooner) and its four cards light up under the result. A tap on one is Next and the call at once:
     it goes through MATCH.next like the button, so the clock, a warning, the end of a half and fourth down all come as they
     did. For a third of a second after the whistle the cards don't count a tap: a late juke is not a call. */
  const TAPWAIT=350, dealHand=(togo,goal)=>{ const five=[0,1,2,3,4].map(who); return shortHand({pass:starHand(deal('pass',null,five),five[1],five[4],five),run:deal('run',five[0],five)},togo,goal); };
  function nextHand(){ if(S.phase!=='done'||!S.result||!MATCH||!MATCH.goesOn||!MATCH.goesOn()) return null;
    if(!S.nx||S.nx.r!==S.result){ const M=MATCH.M, hand=dealHand(M.togo,100-M.yd); S.nx={r:S.result,at:[M.yd,M.down,M.togo].join(),hand,pick:null}; } return S.nx; }
  function callKind(k){ if(S.kind===k) return; S.kind=k; if(S.phase==='done'){ buttons(); return; } S.call=S.hand[k][0]; reset(true); }
  function callCard(k){ if(S.phase!=='done'){ S.call=k; reset(true); return; } if(FP||document.querySelector('.subs.show')||performance.now()-(S.doneAt||0)<TAPWAIT) return; const nx=nextHand(); if(nx){ nx.pick=k; MATCH.next(); } }
  function sitOnly(yd,down,togo,nx){ S.kline=0; if(S.nextBF!=null){ BF=S.nextBF; S.nextBF=null; } FC=-BF; S.phase='pre'; S.yd=yd; S.down=down; S.togo=togo; S.goal=100-yd; S.fourth=down===4; S.hand=nx?nx.hand:dealHand(togo,S.goal); S.nx=null; S.call=nx&&nx.pick&&S.hand[S.kind].includes(nx.pick)?nx.pick:S.hand[S.kind][0]; reset(); }
  /* (12-24) THE LINE AS IT STANDS, for a season game left and come back to: the eight plays you were dealt, the one you have up, and what the defense has called.
     It used to be all dealt again, so leaving was a way to shop for a better hand and a softer look. After a play the next hand is out already and the defense
     has not called yet. walk: the men were not at the line yet */
  function lineNow(){ const d=S.phase==='done', nx=S.nx&&S.nx.r===S.result?S.nx:null, r4=x=>Math.round(x*1e4)/1e4;
    return {at:d?(nx?nx.at:null):[S.yd,S.down,S.togo].join(),walk:S.phase!=='pre',bf:r4(S.nextBF!=null?S.nextBF:BF),kind:S.kind,hand:d?(nx&&nx.hand):S.hand,...(d||!S.draws?{}:{call:S.call,look:S.look,draws:S.draws.map(r4),load:!!S.load,loadK:S.loadK||0,light:!!S.light})}; }
  function lineBack(z){ const H=z.hand; if(!H||!H[z.kind]||z.at!==[S.yd,S.down,S.togo].join()||!['pass','run'].every(k=>Array.isArray(H[k])&&H[k].length&&H[k].every(p=>PLAYS[p]))) return;
    S.kind=z.kind; S.hand=H; S.call=H[z.kind].includes(z.call)?z.call:H[z.kind][0];
    if(z.look&&z.draws&&z.draws.length===24){ S.look=z.look; S.draws=z.draws.slice(); S.load=z.load; S.loadK=z.loadK; S.light=z.light; } reset(true); }
  const CX=typeof CALLS!=='undefined'?CALLS.join({S,fw,cv,toS,toY,inb,who,men:()=>menOf(D),def:()=>D,draws:()=>drawOK(),film:()=>!!FP,field:()=>({W,H:HV,K}),kind:callKind,card:callCard}):null;
  addEventListener('resize',()=>size());
  /* (12-13, a friend on Android: "players disappeared, could only see the rings") when the phone resets its graphics
     (switching apps, low memory) every picture kept on the graphics chip comes back blank and the field comes back with
     none of its settings. So when it comes back: sized again (or it is drawn at half size in the top corner) and the
     players' and tackles' pictures dropped, to be painted again as they are next drawn (a moment's work) */
  cv.addEventListener('contextrestored',()=>{ size(); if(typeof SPR!=='undefined'){ SPR.clear(); WORN.forEach(w=>{ w.m=null; }); } if(typeof PACE!=='undefined') PACE.again(); if(window.paintedFlush) paintedFlush(); EZ.clear(); XM=null; });   /* (12-24) and the end zones' paint, the garland and the wreath */
  /* (12-23) and the crowd's rows. (12-27) They are kept in plain memory: what is gone is the stand put together from them, the kept pictures behind a kick (its meter went on over an empty stand until he tapped) and the letters of a touchdown */
  cv.addEventListener('contextrestored',()=>{ if(typeof CROWD!=='undefined') CROWD.flush(); if(typeof STAD!=='undefined') STAD._clear(); const Kk=S.kick; if(Kk) Kk.fore=Kk.back=Kk.next=null; if(FEEL.td) FEEL.td.cel=null; });
  /* and whenever its box changes (the play buttons coming in, the app giving the game the whole screen), so the field is never drawn squashed */
  if(window.ResizeObserver) new ResizeObserver(()=>{ if(!S.on) return; const r=cv.getBoundingClientRect(); if(Math.round(r.width*DPR)===cv.width&&Math.round(r.height*DPR)===cv.height) return; size(); try{ show(); }catch(e){} }).observe(cv);   /* this comes after the frame was drawn and before it is seen, and a new size wipes the canvas: drawn again on the spot, or the field blinks black (12-23) */
  requestAnimationFrame(t=>{ last=t; requestAnimationFrame(loop); });
  return { _feel:FEEL, _punt:{ball:puntBall,skip:puntSkip}, puntShow:puntStart, puntAt:()=>S.phase==='ret'&&S.ret&&S.ret.kind==='mypunt'&&!S.ret.called?puntBall(S.ret).y:null, _readSlow:()=>readSlow(), _rpoThrow(pw){ if(S.read&&S.read.kind==='rpo'&&S.phase==='live'&&S.ball.holder===S.QB&&!S.carrier&&!S.ball.air){ if(!S.read.done) rpoPass(); if(pw!=null){ const r=S.read.r, q=leadOf(r,pw), [px,py]=toS(q.x,q.y); throwTo(px,py,pw,r); } } },   /* (12-09) test hook, as a player's press (pw null: he keeps it) and release (throws, tap pw 0 to hold pw 1) */ _read(a){ if(S.read&&!S.read.done&&S.ball.holder===S.QB&&!S.carrier&&(S.read.kind!=='rpo'||S.t<=(PLAYS[S.call].rpo.win||9))){ if(a==='keep'&&S.read.kind==='read') readKeep(); if(a==='pull'&&S.read.kind==='rpo') rpoPull(); } }, _toS(x,y){ return toS(x,y); }, _dirt(){ return [...DIRT]; }, ret(o,cb){ retStart(o||{kind:'ko'},cb); }, focusY(){ return focusY(); }, kickOff(){ kickOff(); }, onside(cb){ onsStart(cb); }, _ret(){ return S.ret; }, _tick(dt){ if(S.phase==='ret') retTick(dt); else if(S.phase==='motion') runMotion(dt); else if(S.phase==='live'){ update(S.seq?dt*.8:dt); if(S.fx) runFx(dt); if(MATCH&&MATCH.liveTick) MATCH.liveTick(dt); } }, _retLane(x){ const T=S.ret; if(!T) return; if(T.st==='air') T.lane=x; else if(!T.R.down) retLane(T.R,x); }, _tap(px,py){ labTap(px,py); }, _fg:{ start:d=>fgStart(d), tap:()=>fgTap(), needle:()=>S.kick&&S.kick.np, zone:d=>fgZone(d), word:d=>fgWord(d) }, _kitOf(p){ return kitOf(p); }, men(d){ return menOf(d); }, dlab:DLAB, _slip(p,c){ slip(p,!!c); }, staOn(v){ STA_ON=v!==false; if(!STA_ON) STA=STA.map(()=>100); }, hurtOn(v){ HURT_ON=v!==false; }, roster(g){ roster=g.slice(0,5); STA=roster.map(p=>STA_ON&&p&&p.sta!=null?p.sta:100); }, sub(i,p){ if(roster) roster[i]=p; STA[i]=STA_ON&&p&&p.sta!=null?p.sta:100; }, stamina(){ return STA.slice(); }, staSet(a){ if(STA_ON&&a&&a.length===5) STA=a.map(Number); }, ballX(){ return BF; }, setD(d){ D=d; }, windGen(h,rnd){ return windGen(h,rnd); }, setHome(h){ S.home=h; if(h&&!h.wind) h.wind=windGen(h); DIRT=new Map(); if(window.PARTY) PARTY.newGame();if(h&&h.logo){ const im=new Image(); im.src=h.logo; h.img=im; } }, sit(yd,down,togo,bf,at){ if(bf!=null){ BF=bf; S.nextBF=null; } sitOnly(yd,down,togo); if(at) lineBack(at); }, line(){ return lineNow(); },
    returner(){ const r=retPick(); return (r&&r.w&&r.w.n)||''; },
    /* (12-10) the extra point on the kick meter: from their 15, the ball in the middle; cb(good) when it lands */
    /* (12-29) the kick line, handed over as the ball is put down: nothing of it changes while a play is on */
    now(){ try{ if(S.on) show(); }catch(e){ console.error(e); } }, fairTo, kline(d){ if(S.phase!=='live'&&S.phase!=='motion') S.kline=d|0; }, knee,
    comeOn, pat(cb){ BF=0; S.nextBF=null; S.kick=null; sitOnly(85,1,10); fgStart(S.goal+17,cb); }, regroup, refresh(){ buttons(); },
    filmOn(b){ FILMON=!!b; if(!b) REC=null; },
    /* a punt of the drive being watched: o = {yd, net, run, sd, sp, swap}; the same small number (sd) makes the same punt on both phones */
    puntWatch(o,cb){ if(FP) filmEnd(false); if(PREST) PREST(); const k0={o:KIT.o,d:KIT.d}; if(o.swap) setKits(k0.d,k0.o); PREST=()=>{ PREST=null; if(o.swap) setKits(k0.o,k0.d); }; S.kick=null; puntStart(Object.assign({},o,{rep:true}),cb); },
    /* (12-24) A NEW GAME (v6-match.js start). A film, a kick or a punt he walked out on in the middle is dropped where it stood: it used to run on into the
       next game he opened, and put its own kits on both teams when it was done */
    fresh(){ FP=null; PREST=null; KREST=null; if(S.ret||S.kick||S.phase==='live'||S.phase==='motion'){ S.ret=null; S.kick=null; S.phase='pre'; const el=document.getElementById('fgm'), cl=document.getElementById('calls'); if(el) el.remove(); if(cl) cl.style.visibility=''; } },
    puntAbort(){ const T=S.ret; if(T&&T.kind==='mypunt'&&T.rep){ const cb=T.cb; T.cb=null; T.called=1; S.ret=null; S.ball.holder=null; S.phase='pre'; $('#calls').style.visibility=''; if(cb) cb(); } if(PREST) PREST(); },
    /* a kick of the drive being watched, on the meter: o = {pat, yd, d, pos, c, w, good, wind, swap, five}; cb when it lands */
    kickShow(o,cb){ if(FP) filmEnd(false); const k0={o:KIT.o,d:KIT.d}, R0=roster; if(o.swap) setKits(k0.d,k0.o); if(o.five&&o.five.length===5&&o.five.every(Boolean)) roster=o.five;
      let back=false, put=false; const restore=()=>{ if(put) return; put=true; roster=R0; if(o.swap) setKits(k0.o,k0.d); }; KREST=restore;
      const fin=good=>{ if(back) return; back=true; if(!(S.kick&&S.kick.held)) restore(); if(cb) cb(good); };
      BF=0; S.nextBF=null; S.kick=null; S.ret=null; sitOnly(o.pat?85:clamp(o.yd||70,1,99),1,10); fgStart(o.pat?S.goal+17:(o.d||S.goal+17),fin,{pat:!!o.pat,pos:o.pos||0,c:o.c,w:o.w,good:o.good,wind:o.wind});
      if(!S.kick) fin(o.good); else S.kick.sw=!!o.swap; },
    kickAbort(){ const K=S.kick; if(!K||!K.rep) return; const el=document.getElementById('fgm'); if(el) el.remove(); S.kick=null; S.phase='pre'; $('#calls').style.visibility=''; if(K.pat) K.pat(K.good,K); if(KREST){ KREST(); KREST=null; } },
    /* clips: the shelf, finishing the play still recording, and putting the field back as it was after a clip plays on it */
    clips(){ if(REC&&S.phase==='done') recEnd(); return CLIPS.slice(); }, filmDone(){ return !!(FP&&FP.shown); },
    snap(){ const el=document.querySelector('#res'), cl=document.getElementById('calls'); return {S:Object.assign({},S,{cam:Object.assign({},S.cam)}),VIEW,FC,BF,cl:cl?cl.style.visibility:null,res:el?{h:el.innerHTML,c:el.className}:null}; },
    restore(z){ Object.keys(S).forEach(k=>{ if(!(k in z.S)) delete S[k]; }); Object.assign(S,z.S); VIEW=z.VIEW; if(W){ K=W/VIEW; SC=36/VIEW; } FC=z.FC; BF=z.BF; const el=document.querySelector('#res'); if(el&&z.res){ el.innerHTML=z.res.h; el.className=z.res.c; }
      /* (12-25) the plays a kick has hidden stay hidden, and how much of the field shows is right in the very next picture (it was the film's for one) */ const cl=document.getElementById('calls'); if(cl&&z.cl!=null) cl.style.visibility=z.cl; fit(); buttons(); }, filmReset(){ FILMS=[]; REC=null; }, films(){ return REC?[...FILMS,Object.assign(filmOf(REC),{part:1})]:FILMS.slice(); }, filmCount(){ return FILMS.length+(REC?1:0); }, filmStop(){ recEnd(); },
    playFilm, filmFx(o){ if(FP) Object.assign(FP,o); if(o&&o.hype) crNote(1,6); }, filmSpeed(x){ if(FP) FP.sp=x; if(S.ret&&S.ret.rep) S.ret.sp=x; }, filmAbort(){ filmEnd(false); }, filmPlaying(){ return !!FP; },
    qtr(q){ if(GRD) GRD.qtr(q); }, ground:GRD, _draw(){ draw(); }, filmAt(){ return FP?FP.r*1000:null; }, filmSeek(ms){ if(FP) FP.r=Math.max(FP.r,ms/1000); }, filmView(){ return VIEW; }, filmShown(){ return FP&&FP.loose?FP.loose.over:null; },   /* (12-23) for their drives: where the film is, on to a moment in it, how wide it looks */
    /* (12-29) the grass as it is now, for their drives without players (simTurf in v6-match.js): its greens, the weather on it, the light of this quarter (ph; the field out of sight has not come round to it yet) and the house colour */
    grass(){ const h=S.home||{}, g=GRD&&GRD._s(), ph=g?g.LB:h.time||'day', wet=!g||g.cov>=.5; return Object.assign({},fieldPalOf(Object.assign({},h,{time:ph==='late'?'day':ph,rain:wet&&h.rain,snow:wet&&h.snow})),{ph,w:wet?h.snow?'snow':h.rain?'rain':'':'',hc:houseC(),dg:DGT}); },
    /* (12-23) the field before a game has started: midfield, nobody on it yet. It is what is there when the match-up sheet is put away */
    /* (12-23) a man's big number (v6-match.js, played): said over him, and his own side of the stand gets up */
    mile(text,p){ if(!p||S.phase!=='done') return; pop(text,'#F0CE26',p,0); S.pops[S.pops.length-1].mark=true; if(typeof CROWD!=='undefined'){ const n=homeK()==='o'?0:1; CROWD.react(n,n?2.2:3); if(!n&&typeof SND!=='undefined'&&SND.cheer) SND.cheer(.5); } },
    bare(){ retBase(50,50); S.P=[]; S.ret=null; S.phase='pre'; S.cam.x=0; S.cam.y=W?-HV*.21/K:0; },
    show(on){ S.on=on; if(on) size(); }, S, throwTo, toS, leadOf, hike, reset, update, size };
}
