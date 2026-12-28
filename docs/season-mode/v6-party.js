/* ═══ GFL SEASONS: THROWS, CATCHES, DROPS, CELEBRATIONS AND THE OFFICIAL ═══ (12-23)
   Bryan: "fluid, not stiff", more and better animation, the sprites kept. Everything here is drawing and timing: no odds,
   no yards, no spots, no speeds, and nothing waits on it (a throw leaves his hand at the very moment it always did, Next
   is there at once).
   How it hangs together: every move is a run of painted frames made with the painted players' own tools (FLUID3.seq, body3),
   so the men are the same men. Which one a man does is picked once, by dice of its own (never the play's), and kept on the
   man as a plain value the film takes with him, so a drive replayed on another phone shows the same moves; a film from
   before has none and draws as it always did. It loads after v6-painted.js (it wraps its paintedFrame, handPoint and
   paintedBall) and before the engine, which asks it a handful of things:
     PARTY.throwPick   how he throws this one           PARTY.live       each live tick (the ball up by his ear while you aim)
     PARTY.airBall     the ball out of his hand         PARTY.loose      a dropped or a spiked ball on its way down
     PARTY.caught, PARTY.missed, PARTY.drop            how he takes it, misses it, drops it
     PARTY.fresh       which touchdown celebration      PARTY.start      a man begins one
     PARTY.whistle     the play is over                 PARTY.after      each tick after it
   PARTY.on=false puts every one of these back to the old drawing. */
(function(G){
'use strict';
const FL=G.FLUID3, S3=G.STATES3, B3=G.BODY3, P=G.PAINTED; if(!FL||!S3||!B3||!P) return;
const seq=FL.seq, cp=o=>JSON.parse(JSON.stringify(o)), K=(t,o,base)=>Object.assign({t},cp(base||{}),o);
const A3=(x,y,z,px,py,pz)=>({h3:[x,y,z],p:[px,py,pz]}), clamp=(v,a,b)=>v<a?a:v>b?b:v;
/* dice of its own: what a man does for show never moves the dice a play is decided with */
let sd=((Date.now()^0x5bd1e995)>>>0)||1; const rnd=()=>{ sd^=sd<<13; sd>>>=0; sd^=sd>>>17; sd^=sd<<5; sd>>>=0; return sd/4294967296; }, pickOf=a=>a[Math.floor(rnd()*a.length)];
const AR0=A3(1.6,8.4,-.9,-1,.1,.4), AL0=A3(2.0,8.2,.9,-1,.1,-.4);
const ST3={hip:[0,-17.4],lean:.15,R:{a:[2.4,16.6],toe:[2.4,.6]},L:{a:[-2.8,16.4],toe:[2.2,1.0]},aR:AR0,aL:AL0};
const PARTY=G.PARTY={on:true,noRef:true,rnd,pickOf};   /* (12-24) noRef: no official out on the field. Bryan was shown referee signals on 12-08 and did not pick them; noRef=false puts him back */

/* ═══ 1. THE THROWS ═══
   A right-hander, left foot toward the man he throws to. Each is wound up to W seconds before the ball goes and followed
   through after; the game's own release (throwIv, .06 to .13 s) decides how fast the wind-up is played, never the other way
   round. While you aim, the ball is already up by his ear (LOAD), so a throw starts from there. */
const W=.125, TF=24, REL=Math.round(W*TF);
/* the ball in the throwing hand: held from behind, nose up and forward */
const inHand=(F,dx,dy)=>{ const h=F.armR.hand, x=h[0]+(dx||.7), y=h[1]+(dy||-1.1), z=h[2]||0; F.ball={a:[x-2.0,y+.5,z],b:[x+2.0,y-.7,z],hh:1.95,hand:'R'}; return F; };
const atChest=F=>{ const a=F.armR.hand, b=F.armL.hand, m=[(a[0]+b[0])/2+.8,(a[1]+b[1])/2-.6,((a[2]||0)+(b[2]||0))/2]; F.ball={a:[m[0]-1.5,m[1]+1.3,m[2]],b:[m[0]+1.5,m[1]-1.3,m[2]],hh:1.95,hand:'both'}; return F; };
const GUARD=A3(6.6,-.6,.6,.1,1,-.5);            /* the front arm out toward his man */
const EARP=[-.5,.7,1];
/* aiming: at his chest, up by his ear with the weight on his back foot, then he bounces there, ready */
const LK=(t,b,o)=>Object.assign({t,hip:[-1.3,-16.5+b],lean:-.06,tw:-4.2,R:{a:[-3.0,15.9-b],toe:[2.4,.6]},L:{a:[5.0,15.6-b],toe:[2.3,.2]},aR:A3(-1.6,-5.0,3.4,...EARP),aL:A3(5.0,1.6,2.2,.1,1,-.6),head:[.5,-.4]},o);
const LOADK=[{t:0,hip:[-.3,-16.9],lean:.06,tw:-2.2,R:{a:[-3.2,16.3],toe:[2.4,.6]},L:{a:[3.4,16.2],toe:[2.4,.6]},aR:A3(4.4,1.8,-3.6,-.3,1,.8),aL:A3(3.0,2.2,3.4,-.2,1,-.7),head:[.3,-.3]},
  LK(.09,-.2),LK(.18,0),LK(.32,.5),LK(.46,-.1),LK(.6,.5),LK(.74,0)];
const LOAD=seq(LOADK,{fps:20});
/* a set overhand throw: he steps into it, elbow through first, high release, and his arm comes down across him while the back foot follows */
const SET_=[LK(0,0,{aR:A3(-2.8,-6.0,3.2,...EARP),aL:GUARD,lean:-.1,hip:[-1.5,-16.5]}),
  {t:.08,hip:[.4,-16.3],lean:.08,tw:-1.4,roll:-.1,R:{a:[-5.0,15.0],toe:[2.0,1.5]},L:{a:[6.4,14.8],toe:[2.4,.5]},aR:A3(-3.4,-8.2,3.0,1,-.3,1),aL:A3(4.6,3.2,1.4,-1,.6,-.7),head:[.7,-.2]},
  {t:W,hip:[1.6,-16.3],lean:.24,tw:2.4,roll:-.2,R:{a:[-7.0,14.0],toe:[1.2,2.2]},L:{a:[5.0,15.2],toe:[2.4,.6]},aR:A3(6.0,-9.4,.4,.1,.4,1),aL:A3(.6,5.2,-.8,-1,0,-.8),head:[.9,0]},
  {t:W+.06,hip:[2.4,-15.8],lean:.44,tw:4.4,roll:-.14,R:{a:[-8.4,12.0],toe:[.2,2.4]},L:{a:[4.2,15.0],toe:[2.4,.6]},aR:A3(10.2,-1.0,-3.0,0,.4,1),aL:A3(-3.0,6.4,-2.8,-1,-.1,-.6),head:[.8,.2]},
  {t:W+.14,hip:[2.8,-15.4],lean:.58,tw:5.0,roll:-.06,R:{a:[-7.0,11.4],toe:[-.6,2.4]},L:{a:[3.0,14.8],toe:[2.4,.6]},aR:A3(5.4,7.4,-6.8,.3,.2,1),aL:A3(-4.6,5.8,-3.2,-1,-.3,-.6),head:[.6,-.4]},
  {t:W+.27,hip:[2.2,-16.0],lean:.36,tw:3.2,R:{a:[2.6,14.6],toe:[2.4,-.2]},L:{a:[-.4,15.8],toe:[2.4,.7]},aR:A3(3.2,8.4,-6.0,.2,0,1),aL:A3(-2.4,7.4,-1.6,-1,0,-.5),head:[.6,-.8]},
  {t:W+.42,hip:[.8,-17.0],lean:.12,tw:.8,R:{a:[3.6,16.4],toe:[2.4,.6]},L:{a:[-2.6,16.3],toe:[2.2,1.0]},aR:A3(2.4,8.2,-2.6,-1,.1,.5),aL:A3(1.6,8.2,.6,-1,.1,-.4),head:[.5,-.8]},
  K(W+.55,{head:[.3,-.7]},ST3)];
/* a flick: no stride, the ball straight from his ear, all forearm, the hand left hanging out where it went */
const FLICK_=[LK(0,.2,{hip:[-.6,-16.8],tw:-3.0,lean:0,L:{a:[3.8,16.0],toe:[2.4,.6]},aR:A3(-.6,-5.4,2.6,...EARP),aL:A3(4.4,2.4,1.6,.1,1,-.6)}),
  {t:.08,hip:[0,-16.8],lean:.06,tw:-.8,R:{a:[-3.6,16.2],toe:[2.4,.6]},L:{a:[3.8,16.2],toe:[2.4,.6]},aR:A3(.6,-8.0,1.8,1,.1,1),aL:A3(3.6,4.4,1.0,-1,.6,-.6),head:[.5,-.3]},
  {t:W,hip:[.6,-16.7],lean:.14,tw:1.6,R:{a:[-4.2,15.8],toe:[2.2,1.1]},L:{a:[3.4,16.2],toe:[2.4,.6]},aR:A3(8.2,-6.4,-.4,0,.8,1),aL:A3(1.8,6.0,.2,-1,.2,-.6),head:[.7,-.1]},
  {t:W+.06,hip:[1.0,-16.6],lean:.2,tw:2.8,R:{a:[-4.8,15.4],toe:[1.9,1.6]},L:{a:[3.0,16.0],toe:[2.4,.6]},aR:A3(10.4,-2.8,-1.6,0,1,.8),aL:A3(.4,7.0,-.6,-1,.1,-.6),head:[.7,0]},
  {t:W+.2,hip:[1.0,-16.7],lean:.18,tw:2.6,R:{a:[-4.4,15.6],toe:[2.0,1.4]},L:{a:[2.8,16.2],toe:[2.4,.6]},aR:A3(10.0,-1.4,-1.8,0,1,.8),aL:A3(.8,7.2,-.4,-1,.1,-.6),head:[.7,-.2]},
  {t:W+.34,hip:[.4,-17.1],lean:.14,tw:1.0,R:{a:[-2.6,16.3],toe:[2.4,.6]},L:{a:[2.4,16.6],toe:[2.4,.6]},aR:A3(4.6,6.0,-1.8,-1,.4,.6),aL:A3(1.8,8.0,.6,-1,.1,-.4),head:[.4,-.5]},
  K(W+.46,{},ST3)];
/* a jump pass: up off both feet with a man in his face, the ball let go at the top, legs hanging, and down again (the game lifts him) */
const JUMP_=[LK(0,.9,{hip:[-.4,-15.6],lean:.05,tw:-3.4,R:{a:[-2.6,14.8],toe:[2.4,.6]},L:{a:[3.4,14.8],toe:[2.4,.6]},aR:A3(-1.6,-6.2,2.6,...EARP),aL:GUARD}),
  {t:.08,hip:[0,-17.6],lean:-.04,tw:-1.2,R:{a:[-3.2,16.6],toe:[.6,2.4]},L:{a:[2.2,14.4],toe:[1.4,2.0]},aR:A3(-2.2,-9.0,2.4,1,-.2,1),aL:A3(4.4,2.0,1.2,-1,.8,-.6),head:[.6,-.4]},
  {t:W,hip:[.4,-17.8],lean:.08,tw:2.0,roll:-.08,R:{a:[-5.4,14.2],toe:[-.2,2.5]},L:{a:[3.6,13.2],toe:[1.6,1.9]},aR:A3(4.6,-10.2,.2,.1,.2,1),aL:A3(1.4,5.4,-.6,-1,.2,-.8),head:[.7,-.4]},
  {t:W+.07,hip:[.8,-17.6],lean:.24,tw:3.8,roll:-.06,R:{a:[-7.4,11.6],toe:[-1.0,2.3]},L:{a:[4.4,12.4],toe:[1.8,1.7]},aR:A3(10.0,-3.4,-2.6,0,.5,1),aL:A3(-1.8,6.8,-2.0,-1,0,-.7),head:[.7,-.2]},
  {t:W+.17,hip:[1.0,-17.0],lean:.3,tw:4.2,R:{a:[-5.0,13.8],toe:[.2,2.4]},L:{a:[2.6,15.0],toe:[1.6,1.9]},aR:A3(7.4,5.4,-5.2,.2,.3,1),aL:A3(-2.8,7.0,-2.2,-1,-.1,-.6),head:[.6,-.2]},
  {t:W+.3,hit:1,hip:[.8,-15.0],lean:.4,tw:2.4,R:{a:[-3.6,14.4],toe:[2.2,1.0]},L:{a:[3.8,14.4],toe:[2.4,.6]},aR:A3(5.0,7.4,-3.8,-.2,.2,1),aL:A3(-1.0,7.8,-1.4,-1,0,-.5),head:[.5,-.3]},
  {t:W+.42,hip:[.4,-16.8],lean:.2,tw:.8,R:{a:[-2.8,16.2],toe:[2.4,.6]},L:{a:[2.8,16.4],toe:[2.4,.6]},aR:A3(2.6,8.2,-2.0,-1,.1,.5),aL:A3(1.6,8.2,.4,-1,.1,-.4),head:[.4,-.6]},
  K(W+.55,{},ST3)];
/* sidearm, round a rusher: he leans away from him and slings it from the hip, the arm flat and long */
const SIDE_=[LK(0,.6,{hip:[-1.6,-16.0],lean:0,roll:.14,tw:-4.8,L:{a:[5.0,15.2],toe:[2.4,.6]},aR:A3(-4.8,-.8,7.0,-.3,.8,.6),aL:A3(5.4,2.6,1.4,.1,1,-.6)}),
  {t:.08,hip:[-.2,-15.6],lean:.16,roll:.3,tw:-1.6,R:{a:[-4.6,14.8],toe:[2.0,1.4]},L:{a:[6.0,14.2],toe:[2.4,.6]},aR:A3(-3.6,1.8,9.6,1,.2,.6),aL:A3(3.8,4.2,.6,-1,.5,-.8),head:[.6,0]},
  {t:W,hip:[1.2,-15.4],lean:.3,roll:.34,tw:2.8,R:{a:[-6.6,13.4],toe:[1.2,2.2]},L:{a:[5.0,14.4],toe:[2.4,.6]},aR:A3(8.6,.6,6.0,.4,.6,1),aL:A3(-.4,5.6,-2.6,-1,0,-.9),head:[.8,.2]},
  {t:W+.06,hip:[1.8,-15.2],lean:.4,roll:.24,tw:4.8,R:{a:[-7.6,12.2],toe:[.4,2.4]},L:{a:[4.2,14.4],toe:[2.4,.6]},aR:A3(10.6,1.0,-1.6,.2,.8,1),aL:A3(-3.0,5.4,-4.6,-1,-.2,-.8),head:[.8,.2]},
  {t:W+.16,hip:[2.0,-15.2],lean:.44,roll:.1,tw:5.1,R:{a:[-6.8,12.2],toe:[.2,2.4]},L:{a:[3.6,14.6],toe:[2.4,.6]},aR:A3(4.4,3.0,-8.8,.6,.3,1),aL:A3(-4.2,5.0,-4.6,-1,-.3,-.7),head:[.7,-.1]},
  {t:W+.3,hip:[1.4,-16.2],lean:.26,tw:2.6,R:{a:[-1.6,15.4],toe:[2.4,.2]},L:{a:[1.8,16.0],toe:[2.4,.6]},aR:A3(3.6,6.8,-6.2,.3,.1,1),aL:A3(-1.6,7.6,-1.8,-1,0,-.5),head:[.5,-.5]},
  {t:W+.44,hip:[.4,-17.0],lean:.14,tw:.6,R:{a:[2.4,16.4],toe:[2.4,.6]},L:{a:[-2.0,16.4],toe:[2.3,.8]},aR:A3(2.2,8.2,-2.0,-1,.1,.5),aL:A3(1.6,8.2,.6,-1,.1,-.4),head:[.4,-.6]},
  K(W+.56,{},ST3)];
/* the deep ball: leaning right back with the front leg kicked up, he steps down into it and heaves, and it carries him forward a hop with the back leg flying */
const HEAVE_=[LK(0,.2,{hip:[-2.6,-16.4],lean:-.34,tw:-5.0,roll:.06,R:{a:[-1.6,16.0],toe:[2.4,.6]},L:{a:[9.4,7.4],toe:[2.2,-1.2],z:[-6.4,-8.0,-8.6]},aR:A3(-6.6,-3.4,3.6,-.2,.7,1),aL:A3(8.6,-4.4,.8,.1,1,-.5),head:[.5,-.7]}),
  {t:.07,hip:[-.6,-16.6],lean:-.14,tw:-3.0,roll:-.1,R:{a:[-4.2,15.6],toe:[1.9,1.6]},L:{a:[9.6,11.4],toe:[2.4,-.6],z:[-5.0,-6.4,-6.8]},aR:A3(-6.4,-6.6,3.2,.8,-.2,1),aL:A3(6.6,.4,1.4,-.6,1,-.7),head:[.8,-.5]},
  {t:W,hip:[1.8,-16.4],lean:.2,tw:2.2,roll:-.26,R:{a:[-7.8,13.6],toe:[.8,2.3]},L:{a:[7.0,14.2],toe:[2.4,.4]},aR:A3(4.8,-10.2,1.2,.2,.2,1),aL:A3(.4,4.6,-1.4,-1,-.1,-.9),head:[1,-.1]},
  {t:W+.06,hip:[3.2,-15.6],lean:.5,tw:4.8,roll:-.2,R:{a:[-10.8,9.4],toe:[-1.4,2.1]},L:{a:[4.8,14.8],toe:[2.4,.6]},aR:A3(10.4,-1.6,-3.2,0,.4,1),aL:A3(-4.6,5.2,-3.6,-1,-.3,-.7),head:[.9,.2]},
  {t:W+.14,hip:[4.0,-15.6],lean:.7,tw:5.2,roll:-.1,R:{a:[-12.4,5.2],toe:[-2.2,1.2]},L:{a:[2.4,15.2],toe:[2.4,.6]},aR:A3(5.4,7.4,-7.2,.3,.2,1),aL:A3(-7.0,2.6,-4.6,-1,-.5,-.6),head:[.6,-.6]},
  {t:W+.25,hip:[3.8,-17.6],lean:.5,tw:4.0,R:{a:[-2.0,13.0],toe:[1.2,2.2]},L:{a:[-2.0,16.6],toe:[1.0,2.3]},aR:A3(2.8,8.6,-6.6,.2,0,1),aL:A3(-4.6,6.2,-3.4,-1,-.2,-.6),head:[.6,-1]},
  {t:W+.36,hit:1,hip:[3.0,-15.8],lean:.36,tw:2.0,R:{a:[5.0,14.8],toe:[2.4,.4]},L:{a:[-5.0,14.4],toe:[1.6,1.8]},aR:A3(2.8,8.2,-4.6,-.4,0,1),aL:A3(-1.4,7.8,-1.6,-1,0,-.5),head:[.6,-1]},
  {t:W+.52,hip:[1.4,-17.0],lean:.06,tw:.4,R:{a:[3.4,16.4],toe:[2.4,.6]},L:{a:[-2.8,16.2],toe:[2.2,1.0]},aR:A3(2.0,8.4,-1.6,-1,.1,.5),aL:A3(1.8,8.2,.8,-1,.1,-.4),head:[.2,-1.1]},
  K(W+.68,{head:[.1,-1]},ST3)];
/* on the run: his legs keep going under him; toward the side he runs to, or back across his body the other way */
const RL=[{R:{a:[6.6,12.8],toe:[2.4,.1]},L:{a:[-7.6,12.4],toe:[-.2,2.4]}},{R:{a:[1.0,16.4],toe:[2.4,.6]},L:{a:[-3.6,10.6],toe:[.6,2.4]}},{R:{a:[-6.6,14.2],toe:[1.2,2.2]},L:{a:[4.6,11.0],toe:[1.8,1.6]}},
  {L:{a:[6.6,12.8],toe:[2.4,.1]},R:{a:[-7.6,12.4],toe:[-.2,2.4]}},{L:{a:[1.0,16.4],toe:[2.4,.6]},R:{a:[-3.6,10.6],toe:[.6,2.4]}},{L:{a:[-6.6,14.2],toe:[1.2,2.2]},R:{a:[4.6,11.0],toe:[1.8,1.6]}}];
const rl=(i,o)=>Object.assign({},cp(RL[i%6]),o);
const RUNT_=[Object.assign({t:0},rl(4,{hip:[-.4,-16.8],lean:.12,tw:-4.2,aR:A3(-2.4,-6.0,3.0,...EARP),aL:A3(5.6,1.4,1.0,.1,1,-.6),head:[.5,-.4]})),
  Object.assign({t:.07},rl(5,{hip:[0,-17.4],lean:.2,tw:-1.0,roll:-.1,aR:A3(-2.8,-8.4,3.0,1,-.2,1),aL:A3(4.4,3.0,1.0,-1,.7,-.6),head:[.7,-.3]})),
  Object.assign({t:W},rl(0,{hip:[.4,-17.6],lean:.28,tw:2.6,roll:-.16,aR:A3(6.4,-9.0,.6,.1,.4,1),aL:A3(1.0,5.4,-.8,-1,.1,-.8),head:[.9,-.1]})),
  Object.assign({t:W+.07},rl(1,{hip:[.6,-16.8],lean:.38,tw:4.4,roll:-.1,aR:A3(10.2,-1.4,-2.8,0,.5,1),aL:A3(-2.4,6.4,-2.4,-1,0,-.6),head:[.9,0]})),
  Object.assign({t:W+.16},rl(2,{hip:[.6,-17.2],lean:.42,tw:4.4,aR:A3(5.2,7.4,-6.4,.3,.2,1),aL:A3(-4.0,5.8,-2.6,-1,-.2,-.5),head:[.7,-.3]})),
  Object.assign({t:W+.27},rl(3,{hip:[.4,-17.6],lean:.36,tw:1.6,aR:A3(1.8,8.4,-4.0,-.6,0,.8),aL:A3(-.6,7.4,-.6,-1,0,-.4),head:[.6,-.4]})),
  Object.assign({t:W+.38},rl(4,{hip:[.2,-16.8],lean:.3,tw:-.6,aR:A3(-2.4,6.6,-.6,-1,.1,.4),aL:A3(3.6,5.6,.6,-1,.2,-.4),head:[.5,-.4]}))];
const CROSS_=[Object.assign({t:0},rl(4,{hip:[-.4,-16.8],lean:.02,tw:-1.6,aR:A3(-1.8,-6.6,3.4,...EARP),aL:A3(1.4,1.8,-5.4,.3,1,-.2),head:[.2,-.5]})),
  Object.assign({t:.07},rl(5,{hip:[0,-17.4],lean:.04,tw:1.6,roll:-.16,aR:A3(-.6,-9.6,2.0,.6,-.2,1),aL:A3(.8,4.6,-3.6,-1,.6,-.6),head:[.2,-.4]})),
  Object.assign({t:W},rl(0,{hip:[.2,-17.6],lean:.08,tw:4.4,roll:-.26,aR:A3(3.6,-8.8,-5.2,.6,.3,1),aL:A3(-2.4,5.8,-1.8,-1,.1,-.7),head:[.2,-.3]})),
  Object.assign({t:W+.07},rl(1,{hip:[.2,-16.8],lean:.16,tw:5.2,roll:-.2,aR:A3(4.4,-1.2,-10.0,.7,.5,.6),aL:A3(-4.2,5.2,-2.8,-1,-.1,-.6),head:[.3,-.2]})),
  Object.assign({t:W+.16},rl(2,{hip:[.2,-17.2],lean:.24,tw:5.0,roll:-.08,aR:A3(2.4,6.4,-8.4,.7,.2,.8),aL:A3(-4.6,5.4,-2.6,-1,-.2,-.5),head:[.4,-.3]})),
  Object.assign({t:W+.27},rl(3,{hip:[.2,-17.6],lean:.3,tw:2.0,aR:A3(1.4,8.2,-4.6,-.4,0,.8),aL:A3(-.8,7.4,-.8,-1,0,-.4),head:[.5,-.4]})),
  Object.assign({t:W+.38},rl(4,{hip:[.2,-16.8],lean:.3,tw:-.6,aR:A3(-2.4,6.6,-.6,-1,.1,.4),aL:A3(3.6,5.6,.6,-1,.2,-.4),head:[.5,-.4]}))];
/* the seven, painted when first needed: the ball in his hand up to the frame it leaves on */
const THROWS={thSet:SET_,thFlick:FLICK_,thJump:JUMP_,thSide:SIDE_,thHeave:HEAVE_,thRun:RUNT_,thCross:CROSS_}, TH={};
for(const k in THROWS){ const q=TH[k]=seq(THROWS[k],{fps:TF}); q.frames.forEach((F,i)=>{ if(i<REL) inHand(F); }); S3[k]={frames:()=>q.frames}; FL.SEQ[k]={st:k,s:q,o:0}; }
LOAD.frames.forEach((F,i)=>i<1?atChest(F):inHand(F)); S3.thLoad={frames:()=>LOAD.frames}; FL.SEQ.thLoad={st:'thLoad',s:LOAD,o:0};
PARTY.TH=TH; PARTY.THN=Object.keys(THROWS);
/* how he throws this one, from what is happening: the engine's own style (quick, lob, run, jump, standard) and release stay as they are */
const upFace=(dx,dy)=>{ const a=Math.atan2(dx,Math.max(.01,dy))*180/Math.PI, b=Math.abs(a); return b<24?'up':b<70?(a>0?'upRight':'upLeft'):a>0?'right':'left'; };
PARTY.throwPick=(QB,o)=>{ const dx=o.aim.x-QB.x, dy=o.aim.y-QB.y, r=rnd(), only=G.LAB&&G.LAB.tv; let k='thSet', f=upFace(dx,dy);
  if(o.style==='run'){ const v=QB.vx>=0?1:-1, across=dx*v<-1.5; k=across?'thCross':'thRun'; f=!across&&(f==='left'||f==='right')?f:v>0?'upRight':'upLeft'; }
  else if(o.style==='jump') k=o.d<15&&Math.abs(dx)<9?(r<.7?'thJump':'thSide'):(r<.55?'thSide':r<.8?'thSet':'thJump');
  else if(o.d>=27) k=r<.72?'thHeave':'thSet';
  else if(o.rush<2.6&&r<.4) k='thSide';
  else if(o.d<13&&o.power>.3) k=r<(o.power>.7?.8:.5)?'thFlick':r<.94?'thSet':'thSide';
  QB.tv=only&&TH[only]?only:k; QB.tf=f; QB.tp=QB.load0!=null&&o.t-QB.load0>.07?1:0; QB.load0=null; };
/* the ball goes up by his ear while your finger is down (or while he waits to be set for a throw already asked for), and he turns to where you point */
PARTY.live=(S,toY)=>{ if(PARTY.on){ readying(S); inFront(S); } const q=S.QB; if(!q||!PARTY.on) return; const h=S.hold||(S.qThrow&&(S.setT||0)-S.t<.2?S.qThrow:null);
  if(h&&S.phase==='live'&&S.ball.holder===q&&!S.carrier&&!q.down&&!q.fxd&&Math.hypot(q.vx||0,q.vy||0)<(q.load0==null?1.4:2)){ if(q.load0==null) q.load0=S.t; const a=toY(h.px,h.py); q.tf=upFace(a.x-q.x,a.y-q.y); } else if(q.load0!=null&&q.state!=='throw') q.load0=null; };
/* where his hand is as it leaves it, so the ball starts from there and joins its own path a tenth of a second later (the path, the spot and the time it gets there are the game's) */
const RH=new Map(), handAt=(k,face,s)=>{ const v=viewOf(face), key=k+v; let h=RH.get(key); if(!h){ h=B3.points(TH[k].frames[REL],v,{}).handR; RH.set(key,h); } return [(mirrored(face)?-1:1)*(h[0]+.8)*s,-(h[1]-1.2)*s]; };
const handC=(k,face,s)=>{ const v=viewOf(face), key=k+v; let h=RH.get(key); if(!h){ const F=CT[k].frames[5], P_=B3.points(F,v,{}); h=[(P_.handR[0]+P_.handL[0])/2,(P_.handR[1]+P_.handL[1])/2]; RH.set(key,h); } return [(mirrored(face)?-1:1)*h[0]*s,-h[1]*s]; };
PARTY.airBall=(S,air,s,u,end)=>{ if(PARTY.on){ const r=S.tgt, left=air.t0+air.dur-S.t; if(r&&r.cp&&!r.down&&left<.15&&left>=0&&OPEN.has(r.state)){ const e=1-left/.15, h=handC(r.cp,r.facing,s); return {x:h[0]*e,y:(h[1]-(end||32*u))*e}; } }   /* end: how high the ball comes in without it */
  const q=S.QB; if(!PARTY.on||!q||!q.tv||!TH[q.tv]||q.throw0==null||Math.abs(air.t0-q.throw0-q.throwIv)>.035) return null;
  if(S.t<air.t0) return {hide:1,x:0,y:0}; const k=(S.t-air.t0)/.11; if(k>=1) return null; const e=(1-k)*(1-k), h=handAt(q.tv,q.tf||q.facing,s), j=q.tv==='thJump'?Math.sin(Math.PI*clamp(q.throwIv/.4,0,1))*12:0; return {x:h[0]*e,y:(h[1]+j-72*u)*e}; };

/* ═══ 2. THE CATCHES ═══
   Each one is whole: the hands go out before the ball gets there (C0 seconds of it, played while it's still in the air), it
   lands in them, gives, and is brought in to the ribs and away under his right arm, his legs running on under him all the
   while. The ball is painted into his hands from the moment he has it, so it never hangs beside him. A catch the engine
   makes by itself (the scenes: Mossed, the toe drag, the sideline tap and so on) is left alone. */
const C0=.2, CF=24, HS=[-17.6,-16.8,-17.2,-17.6,-16.8,-17.2];
/* legs at a point of his stride with his hips sunk by d: the feet stay where they are and the knees bend for it */
const st_=(i,d,o)=>{ const r=cp(RL[i%6]), k=d||0; ['R','L'].forEach(s=>{ r[s].a[1]=Math.max(4,r[s].a[1]-k); }); return Object.assign({hip:[0,HS[i%6]+k]},r,o); };
/* legs of a man who has stopped or is only drifting */
const pl_=(d,o)=>Object.assign({hip:[0,-17.2+(d||0)],R:{a:[-3.6,16.2-(d||0)],toe:[2.4,.6]},L:{a:[3.8,16.2-(d||0)],toe:[2.4,.6]}},o);
const G2=(x,y,w,lift)=>({aR:A3(x,y,-5.5+w,-.5,1,.7),aL:A3(x-.2,y+(lift||.3),5.5-w,-.5,1,-.7)});   /* both hands, w either side of the middle */
const CARR=A3(3.0,4.6,-1.9,-1,.3,.7), PUMPF=A3(5.0,4.2,.6,-.8,.6,-.5), PUMPB=A3(-1.8,6.8,.2,-1,.2,-.5);
/* the ball from both hands (b) to under the right arm (u) */
const twoH=F=>{ const a=F.armR.hand, b=F.armL.hand; return [(a[0]+b[0])/2+.7,(a[1]+b[1])/2-.5,((a[2]||0)+(b[2]||0))/2]; };
const ballIn=(F,u,tilt)=>{ const a=F.armR.hand, m=twoH(F), az=a[2]==null?3.6:a[2], c=[a[0]-1.5,a[1]-1.25,az+.4], x=m[0]+(c[0]-m[0])*u, y=m[1]+(c[1]-m[1])*u, z=m[2]+(c[2]-m[2])*u, an=(tilt==null?-.75:tilt)*(1-u), L=2.45; F.ball={a:[x-Math.cos(an)*L,y-Math.sin(an)*L,z+.4*u],b:[x+Math.cos(an)*L,y+Math.sin(an)*L,z-.4*u],hh:1.95,hand:u>.5?'R':'both',flank:u>.5?3:null}; return F; };
const CTCH={
/* at his eyes, in stride: hands out in front of his face, a give, and down to the ribs */
cHands:{b:[.34,.5],k:[Object.assign({t:0,lean:.24,tw:1.4,head:[.2,-.5]},st_(0,0,{aR:A3(1.8,5.0,-2.2,-1,.6,.6),aL:A3(4.2,2.6,1.4,-.8,.8,-.6)})),
  Object.assign({t:.1,lean:.2,tw:1.0,head:[.3,-.6]},st_(1,0,G2(7.4,-1.4,1.7))), Object.assign({t:C0,lean:.22,tw:.6,head:[.5,-.3]},st_(2,0,G2(9.2,-3.6,1.5))),
  Object.assign({t:.27,lean:.24,tw:.3,head:[.6,0]},st_(2,.3,G2(6.8,-1.6,1.4))), Object.assign({t:.36,lean:.3,tw:-.2,head:[.8,.5]},st_(3,.3,{aR:A3(5.0,3.2,-2.6,-.7,1,.7),aL:A3(5.2,2.6,4.6,-.3,1,-.6)})),
  Object.assign({t:.46,lean:.34,tw:-.4,head:[.8,.5]},st_(4,.2,{aR:A3(3.6,4.6,-1.6,-1,.5,.7),aL:A3(5.4,3.6,6.4,.1,1,-.4)})), Object.assign({t:.58,lean:.32,tw:.3},st_(5,0,{aR:CARR,aL:A3(4.6,4.4,1.6,-.6,.8,-.6)}))]},
/* a short one at his belt: he sinks for it, folds over it and is off */
cLow:{b:[.32,.46],k:[Object.assign({t:0,lean:.28,tw:1.2,head:[.2,-.5]},st_(3,.3,{aR:A3(3.6,5.4,-2.4,-.9,.7,.7),aL:A3(3.8,5.2,2.4,-.9,.7,-.7)})),
  Object.assign({t:.1,lean:.36,tw:.7,head:[.5,-.1]},st_(4,1,G2(6.6,3.4,1.8))), Object.assign({t:C0,lean:.46,tw:.3,head:[.7,.3]},st_(5,1.8,G2(7.8,3.4,1.5))),
  Object.assign({t:.27,lean:.56,tw:0,head:[.8,.6]},st_(5,2.4,G2(5.4,5.0,1.2))), Object.assign({t:.36,lean:.5,tw:-.4,head:[.7,.3]},st_(0,1.6,{aR:A3(3.8,5.2,-2.0,-1,.6,.7),aL:A3(4.6,4.4,6.0,0,1,-.4)})),
  Object.assign({t:.46,lean:.4,tw:0,head:[.5,-.2]},st_(1,.6,{aR:A3(3.2,4.8,-1.8,-1,.3,.7),aL:A3(2.6,5.6,2.4,-.8,.8,-.5)})), Object.assign({t:.56,lean:.32,tw:.4},st_(2,0,{aR:CARR,aL:PUMPF}))]},
/* down at his shoe tops, without breaking stride: right over it, both hands under the ball, and up with it */
cScoop:{b:[.4,.54],k:[Object.assign({t:0,lean:.44,tw:.8,head:[.6,-.3]},st_(0,.8,{aR:A3(3.6,6.8,-2.4,-1,.4,.7),aL:A3(4.0,6.4,2.0,-1,.4,-.7)})),
  Object.assign({t:.1,lean:.86,tw:.4,head:[.9,-.4]},st_(1,2.8,G2(4.8,8.8,1.8))), Object.assign({t:C0,lean:1.14,tw:0,head:[1,-.6]},st_(1,4.4,G2(4.0,10.4,1.5))),
  Object.assign({t:.28,lean:1.1,tw:0,head:[1,-.2]},st_(2,4.2,G2(4.6,8.6,1.3))), Object.assign({t:.38,lean:.8,tw:-.3,head:[.9,.1]},st_(3,2.6,G2(4.4,5.4,1.6))),
  Object.assign({t:.48,lean:.54,tw:-.4,head:[.7,0]},st_(4,1,{aR:A3(3.6,5.0,-1.8,-1,.4,.7),aL:A3(4.8,4.2,5.4,0,1,-.4)})), Object.assign({t:.6,lean:.36,tw:.3},st_(5,0,{aR:CARR,aL:A3(4.4,4.6,1.2,-.7,.7,-.5)}))]},
/* over his shoulder in stride: head back finding it, both hands laid out ahead of him, it drops in and he never slows */
cOver:{b:[.38,.54],k:[Object.assign({t:0,lean:.1,tw:1.6,head:[-1.0,.1]},st_(0,0,{aR:PUMPB,aL:PUMPF})),
  Object.assign({t:.1,lean:.06,tw:.8,head:[-1.6,.3]},st_(1,0,G2(7.4,-1.6,2.0))), Object.assign({t:C0,lean:.04,tw:.3,head:[-1.9,.5]},st_(2,0,G2(9.8,-4.6,1.8))),
  Object.assign({t:.28,lean:.1,tw:.1,head:[-1.1,.2]},st_(3,0,G2(8.6,-2.0,1.5))), Object.assign({t:.38,lean:.2,tw:0,head:[0,.1]},st_(4,0,G2(6.0,1.8,1.5))),
  Object.assign({t:.48,lean:.28,tw:-.3,head:[.5,.2]},st_(5,0,{aR:A3(3.8,4.4,-1.6,-1,.5,.7),aL:A3(5.4,3.4,5.8,.1,1,-.4)})), Object.assign({t:.6,lean:.3,tw:.3},st_(0,0,{aR:CARR,aL:A3(4.4,4.4,1.2,-.7,.7,-.5)}))]},
/* thrown behind him: he sits down on it, turns his shoulders right back for it, and spins out of it the way he was going */
cBack:{b:[.38,.54],k:[Object.assign({t:0,lean:.1,tw:-1.6,head:[-.3,-.4]},st_(5,.3,{aR:A3(-1.0,2.6,2.6,-.4,1,.8),aL:A3(3.6,3.6,3.0,-.8,.8,-.6)})),
  Object.assign({t:.1,hit:1,lean:-.16,roll:.08,tw:-3.8,head:[-1.2,-.2]},pl_(1.6,{aR:A3(-4.6,-3.6,3.0,.2,1,.8),aL:A3(2.0,-2.6,7.6,.3,.9,-.4)})), Object.assign({t:C0,lean:-.3,roll:.14,tw:-4.8,head:[-1.8,.1]},pl_(2.2,{hip:[1.0,-15.0],aR:A3(-6.6,-6.0,2.6,.3,1,.7),aL:A3(-1.6,-6.2,9.0,.4,.8,0)})),
  Object.assign({t:.28,lean:-.14,roll:.1,tw:-4.0,head:[-1,.1]},pl_(2.4,{hip:[.6,-14.8],aR:A3(-2.0,-1.0,1.6,-.2,1,.8),aL:A3(1.8,-1.2,7.6,.3,1,0)})), Object.assign({t:.38,lean:.18,roll:0,tw:-1.0,head:[.3,0]},pl_(1.8,{R:{a:[-5.0,14.0],toe:[1.8,1.6]},L:{a:[4.6,14.6],toe:[2.4,.6]},aR:A3(3.2,3.8,-1.6,-.8,.8,.7),aL:A3(4.8,3.0,5.8,.1,1,-.4)})),
  Object.assign({t:.48,lean:.4,tw:1.4,head:[.8,.1]},st_(2,.8,{aR:A3(3.0,4.8,-1.8,-1,.3,.7),aL:A3(4.6,4.6,2.6,-.5,.9,-.5)})), Object.assign({t:.6,lean:.36,tw:.4},st_(3,0,{aR:CARR,aL:PUMPB}))]},
/* a bullet, or a crowd round him: it hits him in the chest, he gives with it and folds over it with both arms round it */
cBody:{b:[.52,.66],k:[Object.assign({t:0,lean:.16,tw:.8,head:[.2,-.4]},st_(2,.4,{aR:A3(3.4,4.6,-2.2,-.8,.9,.7),aL:A3(3.8,4.2,2.4,-.8,.9,-.7)})),
  Object.assign({t:.1,lean:.1,tw:.3,head:[.2,-.3]},st_(3,1,G2(6.8,.6,1.9))), Object.assign({t:C0,lean:-.02,tw:0,head:[.4,.4]},st_(4,1.6,G2(5.6,1.6,1.5))),
  Object.assign({t:.26,hit:1,lean:.4,tw:0,chest:-.2,head:[1.2,1.2]},st_(4,2.6,{aR:A3(3.0,4.2,-6.2,-.2,1,.9),aL:A3(3.4,2.8,6.6,-.1,1,-.9)})), Object.assign({t:.38,lean:.56,tw:.2,head:[1.3,1.2]},st_(5,2.4,{aR:A3(2.6,4.6,-6.6,-.2,1,.9),aL:A3(3.2,3.2,6.8,-.1,1,-.9)})),
  Object.assign({t:.5,lean:.5,tw:-.2,head:[1,.7]},st_(0,1.4,{aR:A3(2.8,4.6,-4.4,-.7,.8,.8),aL:A3(3.8,3.4,6.6,0,1,-.6)})), Object.assign({t:.64,lean:.38,tw:.3,head:[.4,0]},st_(1,.4,{aR:CARR,aL:A3(4.4,3.8,4.4,-.2,1,-.5)}))]},
/* wide of him: everything he's got out to that side, one long line from his back foot to his fingers, still running */
cReach:{b:[.4,.56],k:[Object.assign({t:0,lean:.24,roll:.06,tw:-.6,head:[.3,-.4]},st_(3,0,{aR:A3(3.4,2.4,1.4,-.5,1,.7),aL:A3(4.6,3.0,2.6,-.6,.9,-.5)})),
  Object.assign({t:.1,lean:.28,roll:.22,tw:-1.8,head:[.6,-.2]},st_(4,.6,{aR:A3(6.4,-3.4,6.0,0,1,.4),aL:A3(5.6,-1.6,7.6,.2,1,0)})), Object.assign({t:C0,lean:.36,roll:.36,tw:-2.6,head:[1,0]},st_(5,1.2,{aR:A3(6.2,-5.6,7.8,.1,1,.3),aL:A3(4.4,-4.4,9.4,.3,1,.2)})),
  Object.assign({t:.28,lean:.38,roll:.3,tw:-2.0,head:[.9,.2]},st_(5,1.6,{aR:A3(5.4,-1.8,4.2,-.1,1,.6),aL:A3(4.8,-1.0,8.6,.2,1,0)})), Object.assign({t:.38,lean:.38,roll:.12,tw:-.8,head:[.7,.4]},st_(0,1.2,{aR:A3(4.4,3.2,-1.2,-.7,.9,.7),aL:A3(4.8,2.4,6.4,.1,1,-.3)})),
  Object.assign({t:.5,lean:.36,roll:.02,tw:0,head:[.6,.2]},st_(1,.4,{aR:A3(3.4,4.6,-1.6,-1,.4,.7),aL:A3(4.6,4.2,4.6,-.2,1,-.4)})), Object.assign({t:.62,lean:.32,tw:.3},st_(2,0,{aR:CARR,aL:PUMPF}))]}};
/* the high point, for a jump the engine gives him: off one foot, everything stretched to the ball, back arched, one knee driven up, then pulled down into his lap and the landing in his knees */
const HIGH_=[{t:0,hip:[-.4,-14.0],lean:.3,R:{a:[-3.0,12.8],toe:[2.4,.8]},L:{a:[3.0,13.4],toe:[2.4,.6]},aR:A3(-3.0,6.4,1.0,-1,.1,.6),aL:A3(-2.6,6.6,-1.0,-1,.1,-.6),head:[.4,-.6]},
  {t:.06,hip:[.2,-17.4],lean:.06,R:{a:[4.4,12.4],toe:[2.0,1.4]},L:{a:[-1.6,16.9],toe:[1.4,2.2]},aR:A3(5.4,-2.4,-1.4,.2,1,.8),aL:A3(5.2,-2.0,1.4,.2,1,-.8),head:[.1,-.6]},
  {t:.13,hip:[.6,-18.0],lean:-.14,R:{a:[6.8,8.0],toe:[1.4,2.0]},L:{a:[-3.2,16.6],toe:[-.4,2.5]},aR:A3(3.2,-10.4,-2.8,.8,.2,1),aL:A3(3.0,-10.2,2.8,.8,.2,-1),head:[-.8,-.3]},
  {t:.2,hip:[.8,-18.0],lean:-.2,R:{a:[6.6,8.0],toe:[1.2,2.1]},L:{a:[-4.6,16.0],toe:[-1.0,2.4]},aR:A3(2.4,-11.0,-3.2,.9,0,1),aL:A3(2.2,-10.9,3.2,.9,0,-1),head:[-1.1,-.2]},
  {t:.27,hip:[.6,-17.8],lean:-.02,R:{a:[4.8,10.6],toe:[1.6,1.9]},L:{a:[-3.8,15.6],toe:[.2,2.4]},aR:A3(5.0,-5.2,-3.4,.2,1,.8),aL:A3(4.8,-5.0,3.6,.2,1,-.8),head:[0,.2]},
  {t:.34,hip:[.4,-17.4],lean:.22,R:{a:[2.8,14.6],toe:[2.2,1.0]},L:{a:[-3.0,15.8],toe:[1.6,1.8]},aR:A3(4.6,2.2,-2.8,-.5,1,.7),aL:A3(4.8,1.8,4.6,-.2,1,-.6),head:[.8,.6]},
  {t:.41,hit:1,hip:[.4,-14.4],lean:.52,R:{a:[3.6,13.6],toe:[2.4,.6]},L:{a:[-3.6,13.2],toe:[2.4,.8]},aR:A3(3.4,4.8,-2.0,-1,.5,.7),aL:A3(4.6,3.6,6.0,0,1,-.4),head:[1,.6]},
  {t:.52,hip:[.2,-16.6],lean:.38,R:{a:[-3.6,14.8],toe:[2.0,1.2]},L:{a:[4.6,14.6],toe:[2.4,.4]},aR:CARR,aL:A3(4.4,4.2,3.4,-.4,1,-.5),head:[.5,.1]},
  Object.assign({t:.64,lean:.32,tw:.3},st_(3,0,{aR:CARR,aL:PUMPB}))];
/* it goes by: hands shut on nothing at the end of the reach, they come down, his head goes with them, and he runs out of it */
const MISS_=[Object.assign({t:0,lean:.24,tw:1.0,head:[.2,-.5]},st_(0,0,{aR:A3(2.6,4.6,-2.0,-1,.6,.6),aL:A3(4.2,2.6,1.8,-.8,.8,-.6)})),
  Object.assign({t:.1,lean:.26,tw:.6,head:[.4,-.4]},st_(1,0,G2(8.0,-3.0,2.2))), Object.assign({t:C0,lean:.36,tw:0,head:[.8,-.2]},st_(2,0,G2(9.8,-5.0,2.0))),
  Object.assign({t:.27,lean:.42,tw:0,head:[1,-.1]},st_(3,.3,G2(10.0,-3.2,.6))), Object.assign({t:.38,lean:.34,tw:0,head:[.6,.3]},st_(4,.6,G2(6.4,3.2,2.2))),
  Object.assign({t:.52,lean:.2,tw:0,head:[.5,.9]},st_(5,.6,{aR:A3(2.0,8.0,-.8,-1,.1,.5),aL:A3(2.2,8.0,.8,-1,.1,-.5)})), Object.assign({t:.66,lean:.14,tw:0,head:[.4,1.0]},st_(0,.4,{aR:AR0,aL:AL0}))];
/* the same catch by a man who is pulling up (the end zone, a pick: the play is over as he has it): his legs run it out and set */
const setLegs=(ks,from)=>ks.map(k=>{ if(k.t<from) return k; const d=Math.max(0,k.hip[1]+17.2), n=cp(k), q=pl_(d*.7+(k.t<from+.06?1.1:0),{}); n.hip=[k.hip[0],q.hip[1]]; n.R=q.R; n.L=q.L; return n; });
/* mirrored to his left up to the moment it's in, then brought to the right arm like the others */
const mir=k=>{ const n=cp(k), f=a=>a.h3?{h3:[a.h3[0],a.h3[1],-a.h3[2]],p:[a.p[0],a.p[1],-a.p[2]]}:a; const g=l=>{ const q=cp(l); if(q.z) q.z=q.z.map(v=>-v); return q; }; n.R=g(k.L); n.L=g(k.R); n.aR=f(k.aL); n.aL=f(k.aR); if(k.roll) n.roll=-k.roll; if(k.tw) n.tw=-k.tw; return n; };
const halfMir=ks=>ks.map((k,i)=>{ if(k.t>=.36) return k; const n=mir(k); n.R=cp(k.R); n.L=cp(k.L); return n; });
CTCH.cReachL={b:CTCH.cReach.b,k:halfMir(CTCH.cReach.k)}; CTCH.cBackL={b:CTCH.cBack.b,k:halfMir(CTCH.cBack.k)};
const CT={}, reg=(k,q)=>{ S3[k]={frames:()=>q.frames}; FL.SEQ[k]={st:k,s:q,o:0}; return q; }, eas=(a,b,t)=>{ const u=clamp((t-a)/(b-a),0,1); return u*u*(3-2*u); };
for(const k of Object.keys(CTCH)) CTCH[k+'S']={b:CTCH[k].b,k:setLegs(CTCH[k].k,.3)};
for(const k in CTCH){ const c=CTCH[k], q=CT[k]=reg(k,seq(c.k,{fps:CF})); q.frames.forEach((F,i)=>{ const t=i/CF; if(t>=C0-.005) ballIn(F,eas(c.b[0],c.b[1],t),k==='cScoop'?-.2:k==='cOver'?-1:-.75); }); }
const HB=.1; { const q=CT.cHigh=reg('cHigh',seq(HIGH_,{fps:CF})); }
reg('cHighB',{fps:CF,len:CT.cHigh.len,at:CT.cHigh.at,frames:CT.cHigh.frames.map((F,i)=>ballIn(cp(F),eas(.4,.54,i/CF),-1))});   /* the same jump with the ball in it */
CT.cMissS=reg('cMissS',seq(setLegs(MISS_,.3),{fps:CF}));
PARTY.CT=CT;

/* ═══ 3. DROPS ═══ each picks up from the hands he had out for it (C0). The ball's own way to the grass goes with the drop. */
const BK=(t,o)=>Object.assign({},o,{t});
const DROPS={
/* off his hands and straight up: he goes after it, once, twice, and it comes down past him */
dUp:[CTCH.cHands.k[0],CTCH.cHands.k[1],CTCH.cHands.k[2],
  BK(.27,st_(3,.2,{lean:.12,head:[-.6,-.2],aR:A3(8.4,-6.4,-2.6,-.2,1,.8),aL:A3(8.2,-6.0,2.6,-.2,1,-.8)})), BK(.38,pl_(.6,{lean:-.08,head:[-1.6,.2],aR:A3(5.0,-9.6,-3.6,.5,.6,1),aL:A3(4.6,-8.4,1.6,.5,.6,-1)})),
  BK(.48,pl_(1.4,{lean:.04,head:[-1.2,.2],aR:A3(7.4,-5.4,-3.0,-.2,1,.9),aL:A3(6.8,-8.6,3.0,.3,.8,-1)})), BK(.58,pl_(1.8,{lean:.24,head:[.2,.3],aR:A3(8.8,-.6,-4.4,-.3,1,.8),aL:A3(8.6,-1.4,4.4,-.3,1,-.8)})),
  BK(.68,pl_(2.8,{lean:.56,head:[.8,.4],aR:A3(6.8,6.4,-4.4,-.7,.8,.8),aL:A3(6.6,6.6,4.4,-.7,.8,-.8)})), BK(.84,pl_(1.2,{lean:.42,head:[.8,.9],aR:A3(2.8,8.4,-2.2,-1,.2,.7),aL:A3(2.8,8.4,2.2,-1,.2,-.7)})), BK(1.0,pl_(.2,{lean:.16,head:[.5,1.0],aR:AR0,aL:AL0}))],
/* straight through them: his hands clap shut behind it and he's left looking at them */
dThru:[CTCH.cHands.k[0],BK(.1,st_(1,0,Object.assign({lean:.2,tw:1,head:[.3,-.6]},G2(7.6,-.4,3.0)))),BK(C0,st_(2,0,Object.assign({lean:.22,tw:.5,head:[.5,-.3]},G2(9.2,-1.6,2.9)))),
  BK(.25,st_(2,.4,Object.assign({lean:.26,head:[.6,0]},G2(7.8,-.6,.5)))), BK(.34,st_(3,.8,Object.assign({lean:.34,head:[.7,.6]},G2(5.8,1.4,.4)))), BK(.46,pl_(1.4,Object.assign({lean:.3,head:[1,1.2]},G2(6.8,2.2,1.4)))),
  BK(.6,pl_(.8,{lean:.22,head:[1,1.3],aR:A3(6.2,2.6,-.6,-.6,1,.8),aL:A3(6.2,2.6,.6,-.6,1,-.8)})), BK(.82,pl_(.4,{lean:.2,head:[1,1.3],aR:A3(6.0,2.8,-.2,-.6,1,.8),aL:A3(6.0,2.8,.2,-.6,1,-.8)})), BK(1.0,pl_(.2,{lean:.14,head:[.5,1.0],aR:AR0,aL:AL0}))],
/* late with his hands: it's on his facemask before they're up, his head goes back with it and he staggers */
dHelm:[BK(0,st_(0,0,{lean:.24,tw:.8,head:[.3,-.3],aR:PUMPB,aL:PUMPF})), BK(.1,st_(1,0,Object.assign({lean:.2,tw:.4,head:[.4,-.4]},G2(6.6,-.6,3.0)))), BK(C0,st_(2,0,Object.assign({lean:.16,head:[.3,-.4]},G2(8.4,-3.2,3.6)))),
  BK(.25,st_(2,.4,Object.assign({lean:-.14,head:[-2.4,.6]},G2(6.8,-4.2,3.4)))), BK(.33,pl_(1.0,{hip:[-1.4,-16.2],lean:-.34,head:[-2.2,.6],R:{a:[-5.2,14.8],toe:[2.2,.9]},L:{a:[4.8,14.4],toe:[2.0,-.6]},aR:A3(3.4,-6.4,-.8,.2,1,1),aL:A3(3.2,-6.2,.8,.2,1,-1)})),
  BK(.45,pl_(1.6,{hip:[-2.2,-15.6],lean:-.12,head:[-.8,.4],R:{a:[-4.0,14.6],toe:[2.4,.6]},L:{a:[5.2,14.2],toe:[2.4,.4]},aR:A3(3.6,-4.6,-1.6,.2,1,1),aL:A3(3.4,-4.4,1.6,.2,1,-1)})), BK(.6,pl_(1.8,{hip:[-1.6,-15.4],lean:.3,head:[.8,.8],aR:A3(3.4,-3.6,-1.8,.2,1,1),aL:A3(3.2,-3.4,1.8,.2,1,-1)})),
  BK(.8,pl_(1.4,{hip:[-1.0,-15.8],lean:.34,head:[.9,1],aR:A3(3.2,-3.4,-1.6,.2,1,1),aL:A3(3.0,-3.2,1.6,.2,1,-1)})), BK(1.0,pl_(.2,{lean:.14,head:[.5,.8],aR:AR0,aL:AL0}))],
/* gone before he has it: his head turns up the field and his arms tuck a ball that isn't there; two strides on he knows */
dEarly:[CTCH.cLow.k[0],BK(.1,st_(4,.6,Object.assign({lean:.34,tw:.4,head:[.6,-.2]},G2(6.4,2.4,2.0)))),BK(C0,st_(5,.6,{lean:.4,tw:-.6,head:[1.2,-.9],aR:A3(5.0,3.6,-2.4,-.8,.8,.7),aL:A3(5.4,3.0,4.2,-.2,1,-.5)})),
  BK(.28,st_(0,.2,{lean:.42,tw:-.4,head:[1.2,-1],aR:A3(3.4,4.8,-1.8,-1,.4,.7),aL:A3(5.0,3.8,5.2,0,1,-.4)})), BK(.38,st_(1,0,{lean:.4,tw:.3,head:[1.1,-1],aR:CARR,aL:PUMPF})), BK(.48,st_(2,0,{lean:.38,tw:.4,head:[1,-.8],aR:CARR,aL:PUMPB})),
  BK(.58,st_(3,.6,{lean:.2,tw:0,head:[.4,.4],aR:A3(3.6,4.8,-1.4,-1,.5,.7),aL:A3(3.6,5.4,1.2,-.9,.6,-.6)})), BK(.7,pl_(2.2,{lean:-.1,head:[-.4,.9],R:{a:[-2.6,14.2],toe:[2.4,.6]},L:{a:[5.8,13.6],toe:[2.2,-.6]},aR:A3(5.6,4.4,1.6,-.6,1,.7),aL:A3(5.6,4.4,-1.6,-.6,1,-.7)})),
  BK(.86,pl_(.9,{lean:.06,head:[.2,1.1],aR:A3(4.4,5.8,3.4,-.6,1,.6),aL:A3(4.4,5.8,-3.4,-.6,1,-.6)})), BK(1.02,pl_(.2,{lean:.12,head:[.5,1],aR:AR0,aL:AL0}))],
/* off his pads: he shuts his arms on it, it's already out in front, and he grabs down after it */
dChest:[CTCH.cBody.k[0],CTCH.cBody.k[1],CTCH.cBody.k[2],BK(.25,st_(4,2,{lean:.24,head:[.9,1],aR:A3(3.6,3.0,-6.0,-.2,1,.9),aL:A3(3.8,2.2,6.2,-.1,1,-.9)})),
  BK(.34,st_(5,1.6,Object.assign({lean:.5,head:[1.1,.6]},G2(7.8,1.2,2.6)))), BK(.44,pl_(3.4,Object.assign({lean:.82,head:[1,.2]},G2(8.0,6.4,1.0)))), BK(.56,pl_(4.6,Object.assign({lean:1.02,head:[1,0]},G2(5.6,9.4,2.0)))),
  BK(.72,pl_(3.0,{lean:.8,head:[1,.4],aR:A3(3.4,8.4,-2.4,-1,.3,.7),aL:A3(3.4,8.4,2.4,-1,.3,-.7)})), BK(.88,pl_(1,{lean:.36,head:[.8,1],aR:A3(2.2,8.6,-1.4,-1,.1,.6),aL:A3(2.2,8.6,1.4,-1,.1,-.6)})), BK(1.02,pl_(.2,{lean:.14,head:[.5,1.0],aR:AR0,aL:AL0}))]};
const DT={}; for(const k in DROPS) DT[k]=reg(k,seq(DROPS[k],{fps:CF})); PARTY.DT=DT;
/* and what he does about it */
const ONHELM={aR:A3(1.6,-5.0,-1.4,.3,.3,1.2),aL:A3(1.4,-4.8,1.4,.3,.3,-1.2)};
const RX={
/* both hands on his helmet, bent back, then over, and shaking it off */
rxHelm:[BK(0,pl_(.2,{lean:.14,head:[.5,1],aR:AR0,aL:AL0})), BK(.18,pl_(0,{lean:.02,head:[-.2,0],aR:A3(4.6,.6,1.2,-.4,1,1),aL:A3(4.4,.8,-1.2,-.4,1,-1)})), BK(.34,pl_(0,Object.assign({lean:-.16,head:[-1.6,.4]},ONHELM))), BK(.7,pl_(-.1,Object.assign({lean:-.2,head:[-1.9,.5]},ONHELM))),
  BK(.95,pl_(1.4,Object.assign({lean:.34,head:[1,1.2]},ONHELM))), BK(1.35,pl_(1.7,Object.assign({lean:.4,head:[1.2,1.3]},ONHELM))), BK(1.6,pl_(.3,{lean:.2,head:[.6,1.1],aR:A3(2.6,7.4,1.6,-1,.4,.7),aL:A3(2.6,7.4,-1.6,-1,.4,-.7)})), BK(1.8,pl_(.1,{lean:.14,head:[.5,1],aR:AR0,aL:AL0}))],
/* down on his knees, slaps the grass, twice, and sits back on his heels */
rxSlap:[BK(0,pl_(.2,{lean:.14,head:[.5,1],aR:AR0,aL:AL0})), BK(.14,{hip:[.4,-13.6],lean:.42,head:[.8,.8],R:{a:[-3.2,12.6],toe:[2.0,1.4]},L:{a:[4.0,13.0],toe:[2.4,.6]},aR:A3(4.4,6.0,1.2,-.6,.9,.8),aL:A3(4.4,6.0,-1.2,-.6,.9,-.8)}),
  BK(.28,{hit:1,hip:[.4,-9.6],lean:.3,head:[.6,.4],R:{a:[-6.8,8.4],toe:[-2.4,.4]},L:{a:[-7.4,8.4],toe:[-2.4,.4]},aR:A3(1.2,-7.4,3.6,1,0,1),aL:A3(5.0,5.8,-1.4,-.6,1,-.8)}),
  BK(.38,{hip:[.8,-8.8],lean:.9,head:[1,-.2],R:{a:[-7.2,7.8],toe:[-2.4,.4]},L:{a:[-7.8,7.8],toe:[-2.4,.4]},aR:A3(5.4,9.6,2.0,.2,.6,1),aL:A3(4.2,8.6,-1.8,-.6,.9,-.8)}), BK(.54,{hip:[.4,-9.4],lean:.36,head:[.6,.4],R:{a:[-6.8,8.4],toe:[-2.4,.4]},L:{a:[-7.4,8.4],toe:[-2.4,.4]},aR:A3(1.4,-7.2,3.6,1,0,1),aL:A3(4.4,7.4,-1.6,-.6,1,-.8)}),
  BK(.64,{hip:[.8,-8.6],lean:.96,head:[1,-.1],R:{a:[-7.2,7.6],toe:[-2.4,.4]},L:{a:[-7.8,7.6],toe:[-2.4,.4]},aR:A3(5.2,9.8,2.0,.2,.6,1),aL:A3(4.0,8.8,-1.8,-.6,.9,-.8)}), BK(.86,{hip:[-1.6,-8.0],lean:.5,head:[1,1.3],R:{a:[-5.4,7.0],toe:[-2.4,.4]},L:{a:[-6.0,7.0],toe:[-2.4,.4]},aR:A3(4.6,7.6,1.2,-.6,.8,.8),aL:A3(4.6,7.6,-1.2,-.6,.8,-.8)}),
  BK(1.3,{hip:[-1.8,-7.9],lean:.46,head:[1,1.4],R:{a:[-5.2,6.9],toe:[-2.4,.4]},L:{a:[-5.8,6.9],toe:[-2.4,.4]},aR:A3(4.6,7.6,1.2,-.6,.8,.8),aL:A3(4.6,7.6,-1.2,-.6,.8,-.8)}), BK(1.52,{hip:[.6,-12.0],lean:.5,head:[.8,.5],R:{a:[-5.6,10.6],toe:[1.6,1.8]},L:{a:[4.4,11.4],toe:[2.4,.6]},aR:A3(3.4,8.0,.6,-1,.4,.7),aL:A3(5.2,6.6,-.4,-.4,1,-.7)}), BK(1.75,pl_(.1,{lean:.14,head:[.4,.4],aR:AR0,aL:AL0}))],
/* claps once, hard, and that's that */
rxClap:[BK(0,pl_(.2,{lean:.14,head:[.5,1],aR:AR0,aL:AL0})), BK(.14,pl_(.3,{lean:.02,head:[.2,.3],aR:A3(4.6,1.4,5.2,0,1,.6),aL:A3(4.6,1.4,-5.2,0,1,-.6)})), BK(.24,pl_(1.2,Object.assign({lean:.3,head:[.7,.5]},G2(6.6,1.6,.3)))), BK(.34,pl_(1.3,Object.assign({lean:.34,head:[.8,.6]},G2(6.4,2.0,.3)))),
  BK(.48,pl_(.5,{lean:.16,head:[.4,.2],aR:A3(4.8,4.2,2.4,-.6,1,.7),aL:A3(4.8,4.2,-2.4,-.6,1,-.7)})), BK(.62,pl_(0,{lean:.12,head:[.3,-.2],aR:AR0,aL:AL0}))]};
const RT={}; for(const k in RX) RT[k]=reg(k,seq(RX[k],{fps:20})); PARTY.RT=RT;
/* a man who has just had his moment doesn't hang his head after it: feet wide, hands on his hips, chest out, a slow breath, and every so often he nods to himself */
const PROUD=o=>Object.assign({t:0,hip:[-.1,-17.4],lean:-.04,R:{a:[1.7,16.5],toe:[2.4,.6],z:[3.1,3.7,4.2]},L:{a:[-1.3,16.4],toe:[2.3,.7],z:[-3.1,-3.7,-4.2]},aR:A3(-.9,8.0,-1.2,-.9,0,1.8),aL:A3(-.9,8.0,1.2,-.9,0,-1.8),head:[-.4,-.4]},o);
const prd=u=>{ const w=((u%4.4)+4.4)%4.4; return w>2.9&&w<3.5?(w<3.05||(w>3.2&&w<3.35)?3:4):[0,1,2,1][Math.floor(w/.55)%4]; }, prs=o=>[{},{hip:[-.2,-17.6],lean:-.06},{hip:[-.3,-17.7],lean:-.09,head:[-.6,-.4]},{head:[.3,.3]},{head:[.7,.9],lean:0}].map(q=>seq([PROUD(Object.assign(q,o))],{fps:1}).frames[0]);
reg('aProud',{len:4,at:prd,frames:prs()}); reg('aProudB',{len:4,at:prd,frames:prs({aR:A3(3.0,4.8,-1.9,-1,.3,.7)}).map(f=>inHand(f,.2,-.3))});

/* ═══ 4. CELEBRATIONS ═══
   Played by their own clock from the moment he starts (cele0). The five stiff old touchdown ones (they were borrowed catch and
   throw frames) are drawn afresh under their old names; the rest are new. Nobody leaves the ground but on his own legs. */
const ST0=o=>Object.assign({t:0},cp(ST3),o), stand=(t,o)=>BK(t,pl_(0,Object.assign({lean:.1,aR:AR0,aL:AL0,head:[.3,-.5]},o)));
/* feet apart, square to us: how wide (w) and how deep (d) */
const WD=(d,w,o)=>Object.assign({hip:[0,-17.0+d],R:{a:[.6,16.0-d],toe:[2.3,.8],z:[2.1+w*.55,2.1+w,2.4+w]},L:{a:[.2,16.0-d],toe:[2.3,.8],z:[-2.1-w*.55,-2.1-w,-2.4-w]}},o);
const WIDE=(x,y,z)=>({aR:A3(x,y,z,0,1,.2),aL:A3(x,y,-z,0,1,-.2)}), UPA=(z,x)=>({aR:A3(x||1.4,-10.7,z,1,.2,1),aL:A3(x||1.4,-10.7,-z,1,.2,-1)});
const CEL={
/* leaps of joy: two of them, both fists, and a roar with his arms thrown up */
jCheer:{lift:[[.1,.5,13],[.62,1.0,11]],k:[ST0({}),BK(.1,WD(3.2,1,{lean:.3,head:[.6,.3],hit:1,aR:A3(-2.6,7.0,1.6,-1,.1,.6),aL:A3(-2.6,7.0,-1.6,-1,.1,-.6)})),
  BK(.22,Object.assign({hip:[0,-17.8],lean:-.06,head:[-.4,-.3],R:{a:[3.4,12.4],toe:[1.4,2.1]},L:{a:[-3.0,15.0],toe:[.4,2.4]}},UPA(2.2))),BK(.36,Object.assign({hip:[0,-17.8],lean:-.12,head:[-.8,-.2],R:{a:[4.6,10.4],toe:[1.2,2.2]},L:{a:[-4.2,13.0],toe:[-.6,2.4]}},UPA(3.4))),
  BK(.52,WD(3.4,1.4,{hit:1,lean:.28,head:[.6,.2],aR:A3(4.4,-1.0,-.6,-.4,1,1),aL:A3(4.4,-1.0,.6,-.4,1,-1)})),BK(.64,WD(1.2,1.2,{lean:.1,head:[0,-.2],aR:A3(4.8,.8,-.4,-.6,1,1),aL:A3(3.8,-3.6,.4,-.2,1,-1)})),
  BK(.78,Object.assign({hip:[0,-17.8],lean:-.08,head:[-.6,-.2],R:{a:[-3.0,14.6],toe:[.2,2.4]},L:{a:[4.4,10.8],toe:[1.2,2.2]}},{aR:A3(1.2,-10.8,2.0,1,.2,1),aL:A3(3.6,.6,-.6,-.6,1,-1)})),BK(.9,Object.assign({hip:[0,-17.8],lean:-.12,head:[-.8,-.1],R:{a:[-3.8,13.2],toe:[-.4,2.4]},L:{a:[4.4,11.6],toe:[1.2,2.2]}},{aR:A3(1.0,-10.8,3.0,1,.2,1),aL:A3(3.8,1.2,-.8,-.6,1,-1)})),
  BK(1.02,WD(3.2,2.2,{hit:1,lean:.3,head:[.7,.4],aR:A3(4.4,2.4,1.0,-.5,1,1),aL:A3(4.4,2.4,-1.0,-.5,1,-1)})),BK(1.16,WD(.4,2.4,Object.assign({lean:-.16,head:[-1.4,.1]},UPA(4.0)))),BK(1.3,WD(3.6,2.8,{hit:1,lean:.26,head:[.2,.1],aR:A3(3.4,3.4,2.6,-.9,.7,.9),aL:A3(3.4,3.4,-2.6,-.9,.7,-.9)})),BK(1.4,WD(3.0,2.8,{lean:.18,head:[-.4,.2],aR:A3(3.2,3.8,3.0,-.9,.7,.9),aL:A3(3.2,3.8,-3.0,-.9,.7,-.9)})),
  BK(1.54,WD(.2,2.4,Object.assign({lean:-.18,head:[-1.6,.2]},UPA(4.6)))),BK(1.66,WD(3.8,2.8,{hit:1,lean:.3,head:[.3,.1],aR:A3(3.4,3.4,2.6,-.9,.7,.9),aL:A3(3.4,3.4,-2.6,-.9,.7,-.9)})),BK(1.76,WD(3.0,2.8,{lean:.12,head:[-.8,.3],aR:A3(3.2,3.8,3.2,-.9,.7,.9),aL:A3(3.2,3.8,-3.2,-.9,.7,-.9)})),BK(1.98,WD(2.6,2.8,{lean:-.02,head:[-1.5,.4],aR:A3(3.0,4.2,3.6,-.9,.7,.9),aL:A3(3.0,4.2,-3.6,-.9,.7,-.9)})),stand(2.25)]},
/* a real spike: right up over his head, everything thrown into it, then chest out and arms wide */
jSpike:{ball:.36,k:[ST0({aR:A3(5.0,3.2,-3.4,-.4,1,.9),aL:A3(5.0,3.2,3.4,-.4,1,-.9)}),BK(.12,WD(.6,.6,{lean:-.06,tw:-2.6,head:[.3,-.2],aR:A3(-1.6,-6.0,4.2,-.3,.6,1),aL:A3(6.4,.6,.6,-.2,1,-.8)})),
  BK(.26,{hip:[-.8,-17.4],lean:-.3,tw:-4.0,head:[-.6,-.2],R:{a:[-3.6,16.2],toe:[2.2,1.2]},L:{a:[6.0,12.2],toe:[2.0,1.2]},aR:A3(-2.6,-10.6,2.6,.2,.4,1),aL:A3(7.4,-3.6,-1.0,.1,1,-.8)}),BK(.34,{hip:[.6,-16.2],lean:.3,tw:1.4,head:[.6,0],R:{a:[-5.4,14.4],toe:[1.6,1.9]},L:{a:[5.2,14.8],toe:[2.4,.6]},aR:A3(6.6,-8.2,.4,.4,.2,1),aL:A3(1.4,4.4,-3.2,-1,.2,-.8)}),
  BK(.42,{hit:1,hip:[1.4,-14.6],lean:.82,tw:4.0,head:[1,.4],R:{a:[-6.8,12.4],toe:[.6,2.4]},L:{a:[4.6,13.6],toe:[2.4,.6]},aR:A3(6.6,8.8,-1.4,.4,.2,1),aL:A3(-4.4,4.6,-4.0,-1,-.2,-.8)}),BK(.62,{hip:[1.2,-14.4],lean:.9,tw:3.4,head:[1,.6],R:{a:[-6.4,12.4],toe:[.8,2.4]},L:{a:[4.6,13.4],toe:[2.4,.6]},aR:A3(3.4,10.4,-2.2,.2,.1,1),aL:A3(-4.0,5.6,-3.6,-1,-.1,-.8)}),
  BK(.84,WD(1.0,1.6,Object.assign({lean:.16,head:[.6,.4]},WIDE(2.0,6.4,5.4)))),BK(1.0,WD(.3,2.4,Object.assign({lean:-.2,head:[-1.2,.1]},WIDE(.6,-1.4,10.4)))),BK(1.16,WD(.5,2.4,Object.assign({lean:-.24,head:[-1.5,.2]},WIDE(1.0,-2.4,10.0)))),
  BK(1.32,WD(3.8,3.2,{hit:1,lean:.4,head:[.8,.4],aR:A3(4.4,5.6,-.8,.2,.4,1.2),aL:A3(4.4,5.6,.8,.2,.4,-1.2)})),BK(1.48,WD(3.0,3.2,{lean:.1,head:[-1.0,.4],aR:A3(3.6,5.6,4.8,.2,.2,1.2),aL:A3(3.6,5.6,-4.8,.2,.2,-1.2)})),BK(1.62,WD(3.2,3.2,{lean:.12,roll:.07,head:[-1.2,.4],aR:A3(3.8,5.2,5.2,.2,.2,1.2),aL:A3(3.8,5.8,-4.6,.2,.2,-1.2)})),BK(1.76,WD(3.0,3.2,{lean:.12,roll:-.07,head:[-1.2,.4],aR:A3(3.8,5.8,4.6,.2,.2,1.2),aL:A3(3.8,5.2,-5.2,.2,.2,-1.2)})),BK(1.92,WD(3.2,3.2,{lean:.12,roll:.05,head:[-1.1,.4],aR:A3(3.8,5.4,5.0,.2,.2,1.2),aL:A3(3.8,5.6,-4.8,.2,.2,-1.2)})),stand(2.2)]},
/* both hands to the sky: a kiss off his fingers, then up, his head back with them */
jSky:{k:[ST0({}),BK(.22,WD(.2,.4,{lean:.1,head:[.6,.5],aR:A3(4.0,-1.6,-4.6,0,1,1),aL:A3(4.2,2.6,3.6,-.2,1,-.8)})),BK(.46,WD(.5,.4,{lean:.14,head:[.8,.7],aR:A3(3.8,-3.0,-5.0,0,1,1),aL:A3(4.0,2.8,4.0,-.2,1,-.8)})),BK(.62,WD(0,.6,{lean:0,head:[-.2,.1],aR:A3(6.6,-5.4,-1.4,.2,1,1),aL:A3(5.4,-2.6,1.6,.1,1,-.8)})),
  BK(.82,WD(0,.8,Object.assign({lean:-.14,head:[-1.6,.3]},UPA(1.0,2.0)))),BK(1.2,WD(.3,.8,Object.assign({lean:-.2,head:[-1.9,.4]},UPA(1.6,1.4)))),BK(1.6,WD(0,.8,Object.assign({lean:-.16,head:[-1.7,.3]},UPA(1.2,1.8)))),BK(1.85,WD(.3,.6,{lean:.06,head:[.2,.2],aR:A3(4.6,-1.2,-1.0,-.2,1,1),aL:A3(4.6,-1.2,1.0,-.2,1,-1)})),stand(2.1)]},
/* the bow: arms open to the house, one across his waist and one behind him, right down, and up again */
jBow:{k:[ST0({}),BK(.24,pl_(-.1,Object.assign({lean:-.1,head:[-.4,-.3]},WIDE(1.6,-1.0,8.6)))),BK(.4,pl_(0,{lean:0,head:[.2,-.2],aR:A3(5.8,.4,6.0,.1,1,.8),aL:A3(-1.6,5.6,-4.4,-1,.1,-.4)})),BK(.62,{hip:[-1.2,-16.6],lean:.72,head:[1,.2],R:{a:[-6.4,14.2],toe:[1.6,1.8]},L:{a:[3.4,15.6],toe:[2.4,.6]},aR:A3(4.4,4.4,-5.4,.6,.6,.8),aL:A3(-4.6,3.0,1.4,-.6,-.6,-1)}),
  BK(.82,{hip:[-1.8,-16.2],lean:1.12,head:[.8,1],R:{a:[-6.8,13.6],toe:[1.4,2.0]},L:{a:[3.2,15.4],toe:[2.4,.6]},aR:A3(3.6,4.6,-5.6,.6,.6,.8),aL:A3(-4.4,1.4,1.4,-.6,-.6,-1)}),BK(1.24,{hip:[-1.8,-16.2],lean:1.16,head:[.8,1.1],R:{a:[-6.8,13.6],toe:[1.4,2.0]},L:{a:[3.2,15.4],toe:[2.4,.6]},aR:A3(3.6,4.6,-5.6,.6,.6,.8),aL:A3(-4.4,1.4,1.4,-.6,-.6,-1)}),
  BK(1.5,pl_(0,{lean:.2,head:[.4,.1],aR:A3(6.8,1.4,2.2,.1,1,.8),aL:A3(-.6,6.0,-4.0,-1,.1,-.4)})),BK(1.68,pl_(-.1,Object.assign({lean:-.12,head:[-.5,-.2]},WIDE(1.4,-1.6,9.0)))),BK(1.95,pl_(-.1,Object.assign({lean:-.1,head:[-.4,-.2]},WIDE(1.6,-1.0,8.8)))),stand(2.15)]}};
/* the dance: side to side, one foot out and both arms thrown the other way, four times, and two hands to the camera */
{ const side=(t,s,o)=>{ const k=BK(t,{hip:[0,-15.6],lean:.14,roll:.2,tw:1.6,head:[.2,-.1],R:{a:[.6,14.6],toe:[2.3,.8],z:[3.6,4.2,4.6]},L:{a:[.4,14.0],toe:[2.2,.9],z:[-5.4,-9.2,-9.8]},aR:A3(4.6,2.4,-8.4,.2,1,0),aL:A3(3.0,-1.6,-8.6,.2,1,-.6)}); return Object.assign(s<0?mir(k):k,o); };
  const upb=t=>BK(t,WD(-.2,.8,{lean:.04,head:[0,-.4],aR:A3(5.0,.2,-2.6,-.2,1,1),aL:A3(5.0,.2,2.6,-.2,1,-1)})), k=[ST0({}),upb(.12)]; for(let i=0;i<6;i++){ k.push(side(.26+i*.26,i%2?-1:1)); if(i<5) k.push(upb(.39+i*.26)); }
  k.push(upb(1.68),BK(1.8,WD(1.4,2.2,{hit:1,lean:.2,head:[.6,.2],aR:A3(8.4,-.2,1.2,.1,1,.8),aL:A3(8.4,-.2,-1.2,.1,1,-.8)})),BK(2.05,WD(1.1,2.2,{lean:.16,head:[.5,.1],aR:A3(8.2,-.6,1.4,.1,1,.8),aL:A3(8.2,-.6,-1.4,.1,1,-.8)})),stand(2.25)); CEL.jDance={k}; }
/* on his knees: he drops into it at a run and slides, thrown right back with his arms out, then both fists (the game moves him) */
CEL.tKnees={ball:9,k:[Object.assign({t:0},rl(4,{hip:[0,-16.8],lean:.26,aR:PUMPB,aL:PUMPF,head:[.4,-.4]})),BK(.1,{hip:[-.6,-13.4],lean:.02,head:[-.2,-.2],R:{a:[-4.8,11.8],toe:[-1.4,2.0]},L:{a:[-1.0,12.4],toe:[.4,2.4]},aR:A3(1.6,3.6,6.4,-.2,1,.4),aL:A3(1.6,3.6,-6.4,-.2,1,-.4)}),
  BK(.2,Object.assign({hit:1,hip:[0,-9.2],lean:-.24,head:[-1,0],R:{a:[-6.6,8.0],toe:[-2.4,.4],z:[3.6,3.8,3.8]},L:{a:[-7.0,8.0],toe:[-2.4,.4],z:[-3.6,-3.8,-3.8]}},WIDE(.8,-.8,10.2))),BK(.42,Object.assign({hip:[.4,-8.9],lean:-.48,head:[-1.8,.4],R:{a:[-7.0,7.7],toe:[-2.4,.4],z:[3.8,4,4]},L:{a:[-7.4,7.7],toe:[-2.4,.4],z:[-3.8,-4,-4]}},WIDE(.4,-3.0,10.2))),
  BK(.86,Object.assign({hip:[.4,-8.9],lean:-.44,head:[-1.7,.4],R:{a:[-7.0,7.7],toe:[-2.4,.4],z:[3.8,4,4]},L:{a:[-7.4,7.7],toe:[-2.4,.4],z:[-3.8,-4,-4]}},WIDE(.6,-1.8,10.4))),BK(1.04,{hip:[0,-9.0],lean:.2,head:[.8,.4],R:{a:[-6.6,7.8],toe:[-2.4,.4],z:[3.6,3.8,3.8]},L:{a:[-7.0,7.8],toe:[-2.4,.4],z:[-3.6,-3.8,-3.8]},aR:A3(4.6,.6,-.4,-.4,1,1),aL:A3(4.6,.6,.4,-.4,1,-1)}),
  BK(1.2,Object.assign({hip:[.2,-9.2],lean:-.3,head:[-1.6,.3],R:{a:[-6.8,8.0],toe:[-2.4,.4],z:[3.6,3.8,3.8]},L:{a:[-7.2,8.0],toe:[-2.4,.4],z:[-3.6,-3.8,-3.8]}},UPA(3.6))),BK(1.7,Object.assign({hip:[.2,-9.2],lean:-.26,head:[-1.5,.3],R:{a:[-6.8,8.0],toe:[-2.4,.4],z:[3.6,3.8,3.8]},L:{a:[-7.2,8.0],toe:[-2.4,.4],z:[-3.6,-3.8,-3.8]}},UPA(4.2))),
  BK(1.9,{hip:[1.0,-12.0],lean:.46,head:[.6,-.2],R:{a:[-6.2,10.4],toe:[1.2,2.1]},L:{a:[5.4,11.2],toe:[2.4,.6]},aR:A3(3.6,6.6,.2,-.8,.8,.8),aL:A3(5.2,5.6,-.4,-.4,1,-.8)}),stand(2.15)]};
/* up into the stand: he goes up it chest first, arms over the padding and his feet off the grass, and they get their hands on him */
CEL.tWall={hang:[.14,.36,2.5,2.72,13],k:[BK(0,{hip:[0,-15.0],lean:.36,head:[.2,-.5],R:{a:[-4.4,13.4],toe:[1.8,1.6]},L:{a:[4.0,13.8],toe:[2.4,.6]},aR:A3(-3.6,6.0,1.0,-1,.1,.6),aL:A3(-3.2,6.2,-1.0,-1,.1,-.6)}),BK(.14,{hip:[0,-17.6],lean:.06,head:[-.4,-.2],R:{a:[4.6,11.4],toe:[1.6,1.9]},L:{a:[-3.0,16.4],toe:[-.2,2.4]},aR:A3(4.2,-9.0,3.2,.2,1,1),aL:A3(4.2,-9.0,-3.2,.2,1,-1)}),
  BK(.32,{hip:[0,-16.8],lean:.16,head:[.4,-.4],R:{a:[3.4,12.0],toe:[.6,2.4],z:[3.6,3.4,3.2]},L:{a:[-1.8,15.4],toe:[-1.0,2.3],z:[-3.0,-3.4,-3.4]},aR:A3(6.0,-5.4,6.4,0,1,.8),aL:A3(6.0,-5.4,-6.4,0,1,-.8)}),
  ...[[.48,0],[.66,1],[.8,0],[.96,1],[1.1,0],[1.3,2],[1.46,3],[1.6,2],[1.76,3],[1.9,2],[2.08,0],[2.24,1],[2.38,0]].map(([t,m],i)=>{ const o=i%2, hi=A3(1.6,-10.8,3.0,.6,.3,1), wd=A3(3.0,-4.6,9.0,0,1,.4), in_=A3(5.4,-2.4,2.6,-.2,1,1), L=a=>A3(a[0],a[1],-a[2],a[3],a[4],-a[5]), w=[3.0,-4.6,9.0,0,1,.4], h=[1.6,-10.8,3.0,.6,.3,1], n=[5.4,-2.4,2.6,-.2,1,1]; return BK(t,{hip:[0,-16.6+(m===3?.7:0)],lean:m===2?-.02:.12,head:[m===2?-.9:m===3?.6:o?-.2:.5,-.3],roll:o?.09:-.09,R:{a:o?[.8,14.6]:[-3.2,11.8],toe:[-1.4,2.1],z:[3.4,3.2,3.2]},L:{a:o?[-3.4,12.0]:[.6,14.8],toe:[-1.4,2.1],z:[-3.2,-3.4,-3.4]},aR:m===2?hi:m===3?in_:m?wd:hi,aL:m===2?L(h):m===3?L(n):m?L(h):L(w)}); }),
  BK(2.5,{hip:[0,-17.0],lean:-.02,head:[0,-.2],R:{a:[1.4,15.6],toe:[1.0,2.3]},L:{a:[-1.2,15.6],toe:[1.0,2.3]},aR:A3(4.4,-4.6,4.6,0,1,.8),aL:A3(4.4,-4.6,-4.6,0,1,-.8)}),BK(2.74,WD(3.0,.8,{hit:1,lean:.4,head:[.6,.4],aR:A3(3.4,6.4,2.0,-1,.6,.8),aL:A3(3.4,6.4,-2.0,-1,.6,-.8)})),stand(2.95)]};
/* the fake: he grabs the back of his leg, hops, limps, bends over it... and comes up dancing */
{ const L=(t,b,o)=>BK(t,Object.assign({hip:[0,-16.4+b],lean:.4,head:[.9,.8],R:{a:[4.2,14.8-b],toe:[2.2,-.9],z:[3.0,3.4,3.6]},L:{a:[-1.6,15.2-b],toe:[2.4,.6],z:[-2.4,-2.6,-2.6]},aR:A3(-1.8,9.6,.4,-1,-.1,.8),aL:A3(1.0,.8,-8.6,-.2,1,-.6)},o));
  const grid=(t,s)=>{ const k=BK(t,{hip:[0,-16.2],lean:.12,roll:.08,head:[0,-.2],R:{a:[3.6,12.6],toe:[2.0,-1.2],z:[3.4,5.0,6.2]},L:{a:[-1.0,15.0],toe:[2.4,.6],z:[-2.8,-2.8,-2.8]},aR:A3(-2.0,6.6,3.0,-1,.1,.6),aL:A3(5.6,1.0,1.2,-.2,1,-.8)}); return s<0?mir(k):k; };
  CEL.tHammy={k:[Object.assign({t:0},rl(1,{hip:[0,-16.8],lean:.24,aR:PUMPF,aL:PUMPB,head:[.4,-.4]})),L(.12,0,{hit:1,head:[.4,-.6]}),L(.26,-.9,{R:{a:[3.4,12.4],toe:[1.8,1.6],z:[3.0,3.4,3.4]}}),L(.4,.8),L(.54,-.8,{R:{a:[3.4,12.6],toe:[1.8,1.6],z:[3.0,3.4,3.4]}}),L(.68,.9),
    BK(.86,WD(2.0,1.0,{lean:.8,head:[1,1.1],aR:A3(3.6,7.8,1.0,-1,.4,.8),aL:A3(3.6,7.8,-1.0,-1,.4,-.8)})),BK(1.16,WD(2.0,1.0,{lean:.82,head:[1,1.2],aR:A3(3.6,7.8,1.0,-1,.4,.8),aL:A3(3.6,7.8,-1.0,-1,.4,-.8)})),
    BK(1.3,WD(0,1.4,{hit:1,lean:-.14,head:[-.6,0],aR:A3(6.6,-3.6,2.0,0,1,.8),aL:A3(3.0,3.6,-6.4,0,1,-.4)})),BK(1.46,WD(.4,1.4,{lean:-.08,head:[-.3,0],aR:A3(8.4,-1.4,1.4,0,1,.8),aL:A3(2.0,4.2,-6.6,0,1,-.4)})),
    grid(1.62,1),grid(1.76,1),grid(1.9,-1),grid(2.04,-1),grid(2.18,1),grid(2.32,1),grid(2.46,-1),grid(2.6,-1),BK(2.76,WD(1.0,2.2,Object.assign({lean:-.1,head:[-.6,0]},WIDE(1.4,-1.0,9.8)))),BK(2.95,WD(.8,2.2,Object.assign({lean:-.1,head:[-.6,0]},WIDE(1.4,-1.0,9.8)))),stand(3.15)]}; }
/* rowing: he sits down on the grass and pulls, and whoever's near sits down behind him and pulls with him */
{ const cat=t=>BK(t,{hip:[-2.2,-4.4],lean:.5,head:[.6,-.2],R:{a:[9.0,3.6],toe:[1.6,-2.0],z:[3.4,2.8,2.8]},L:{a:[9.4,3.6],toe:[1.6,-2.0],z:[-3.4,-2.8,-2.8]},aR:A3(9.8,1.6,-2.8,0,1,.6),aL:A3(9.8,1.6,2.8,0,1,-.6)}), fin=t=>BK(t,{hip:[-3.6,-4.3],lean:-.44,head:[-.2,.4],R:{a:[14.4,3.4],toe:[1.0,-2.3],z:[2.6,2.6,2.6]},L:{a:[14.8,3.4],toe:[1.0,-2.3],z:[-2.6,-2.6,-2.6]},aR:A3(2.2,3.4,-.6,-1,.5,.8),aL:A3(2.2,3.4,.6,-1,.5,-.8)}), k=[ST0({}),BK(.16,pl_(4.2,{lean:.34,head:[.6,.2],aR:A3(3.0,7.4,2.0,-1,.4,.7),aL:A3(3.0,7.4,-2.0,-1,.4,-.7)}))]; k.push(BK(.34,{hit:1,hip:[-2.6,-4.4],lean:-.1,head:[.2,0],R:{a:[11.4,3.6],toe:[1.2,-2.2]},L:{a:[11.8,3.6],toe:[1.2,-2.2]},aR:A3(5.6,3.4,-1.0,-.4,1,.8),aL:A3(5.6,3.4,1.0,-.4,1,-.8)}));
  for(let i=0;i<4;i++) k.push(cat(.56+i*.62),fin(.86+i*.62)); k.push(BK(3.0,Object.assign(fin(0),{lean:-.3},UPA(4.0))),BK(3.3,Object.assign(fin(0),{lean:-.34},UPA(4.6))));
  k.push(BK(3.5,{hip:[0,-9.0],lean:.6,head:[.6,-.2],R:{a:[-4.6,8.0],toe:[1.2,2.1]},L:{a:[6.4,8.2],toe:[2.4,.6]},aR:A3(1.4,8.8,1.0,-1,.1,.7),aL:A3(5.4,6.0,-.6,-.4,1,-.8)}),stand(3.74)); k.forEach(q=>{ q.t=+q.t; }); CEL.tRow={k}; }
/* the pylon: off his feet at the line, laid out over it with the ball at the end of his arm, down on his chest and sliding, then up on a knee with it in the air */
CEL.tPylon={lie:1,ball:9,k:[Object.assign({t:0},rl(4,{hip:[.4,-15.6],lean:.62,aR:A3(5.6,1.6,1.4,-.4,1,.6),aL:A3(-2.6,6.0,-.6,-1,.1,-.5),head:[.6,-.6]})),{t:.08,hip:[.8,-17.6],lean:1.02,R:{a:[-9.0,12.2],toe:[-.6,2.4]},L:{a:[-2.6,11.6],toe:[-1.0,2.3]},aR:A3(9.8,-4.4,1.6,0,1,.6),aL:A3(5.4,1.6,-4.4,-.2,1,-.6),head:[1,-.9]},
  {t:.18,hip:[1.2,-16.4],lean:1.4,R:{a:[-15.0,3.2],toe:[-2.2,1.2]},L:{a:[-12.8,6.0],toe:[-2.0,1.6]},aR:A3(10.8,-3.0,1.6,0,1,.6),aL:A3(7.0,.8,-5.6,0,1,-.6),head:[1.4,-1.2]},{t:.28,hip:[1.2,-10.8],lean:1.54,R:{a:[-16.0,-1.0],toe:[-2.4,.4]},L:{a:[-15.0,2.0],toe:[-2.4,.6]},aR:A3(11.0,-1.6,1.6,0,1,.6),aL:A3(8.4,1.6,-4.6,0,1,-.6),head:[1.4,-1.1]},
  {t:.38,hit:1,hip:[1.0,-4.2],lean:1.58,R:{a:[-13.0,-6.0],toe:[-1.8,-1.7]},L:{a:[-14.0,-3.4],toe:[-2.2,-1.0]},aR:A3(10.8,1.2,1.4,0,1,.6),aL:A3(8.0,2.8,-3.6,0,1,-.6),head:[.8,-.4]},{t:.52,hip:[.8,-3.5],lean:1.55,R:{a:[-15.8,-2.2],toe:[-2.3,-.8]},L:{a:[-16.2,-.4],toe:[-2.1,.7]},aR:A3(10.8,1.8,1.4,0,1,.6),aL:A3(7.4,3.0,-3.0,0,1,-.6),head:[.9,-.6]},
  {t:.84,hip:[.6,-3.4],lean:1.55,R:{a:[-16.0,-1.4],toe:[-2.3,-.8]},L:{a:[-16.3,.2],toe:[-2.1,.7]},aR:A3(10.6,1.8,1.4,0,1,.6),aL:A3(6.4,3.2,-2.6,-.2,1,-.6),head:[.9,-.4]},{t:1.02,hip:[-.6,-9.0],lean:1.0,R:{a:[-7.6,7.8],toe:[-2.4,.4]},L:{a:[3.4,8.2],toe:[2.4,.6]},aR:A3(5.4,5.4,-1.0,-.6,1,.8),aL:A3(5.4,7.6,-1.0,-.4,1,-.8),head:[.6,-.6]},
  {t:1.2,hip:[-.4,-11.6],lean:.1,R:{a:[-6.8,8.8],toe:[-2.4,.6]},L:{a:[7.4,9.8],toe:[2.4,.6]},aR:A3(5.0,-6.4,1.6,0,1,1),aL:A3(4.4,5.6,-1.2,-.4,1,-.8),head:[0,-.4]},{t:1.36,hip:[-.4,-11.8],lean:-.12,R:{a:[-6.6,9.0],toe:[-2.4,.6]},L:{a:[7.6,10.0],toe:[2.4,.6]},aR:A3(2.6,-10.6,2.6,.4,.4,1),aL:A3(4.2,5.8,-1.4,-.4,1,-.8),head:[-1.0,.1]},
  {t:1.8,hip:[-.4,-11.8],lean:-.12,R:{a:[-6.6,9.0],toe:[-2.4,.6]},L:{a:[7.6,10.0],toe:[2.4,.6]},aR:A3(2.4,-10.7,2.6,.4,.4,1),aL:A3(4.2,5.8,-1.4,-.4,1,-.8),head:[-1.0,.1]},BK(2.0,{hip:[.8,-14.6],lean:.4,R:{a:[-5.6,12.4],toe:[1.2,2.1]},L:{a:[4.6,13.4],toe:[2.4,.6]},aR:A3(4.2,2.4,-1.0,-.6,1,.8),aL:A3(4.4,6.6,-1.0,-.6,1,-.7),head:[.5,-.3]}),stand(2.2,{aR:CARR})]};
/* over the line on the high-step: he doesn't stop, he struts on into the end zone with it held out for everybody, comes round to us, and shows it to the top row */
{ const sw=k=>{ const n=cp(k); n.R=cp(k.L); n.L=cp(k.R); n.aL=A3(3.4,4.4,-2.4,-.5,1,-.6); return n; }, st=(t,s)=>{ const k=BK(t,{hip:[0,-16.8],lean:-.1,head:[-.5,-.1],R:{a:[-5.2,14.4],toe:[1.4,2.0]},L:{a:[6.2,15.0],toe:[2.3,-.6]},aR:A3(1.0,-1.4,9.8,0,1,.2),aL:A3(-2.8,6.0,-2.6,-1,.1,-.5)}); return s<0?sw(k):k; }, ps=(t,s)=>{ const k=BK(t,{hip:[.2,-17.9],lean:-.14,head:[-.7,-.1],R:{a:[-.4,17.0],toe:[2.3,.8]},L:{a:[4.4,10.8],toe:[1.6,1.9]},aR:A3(1.0,-2.8,9.6,0,1,.2),aL:A3(.6,6.6,-3.0,-.8,.6,-.6)}); return s<0?sw(k):k; };
  CEL.tShow={ball:9,k:[Object.assign(ps(0,1),{t:0}),st(.13,1),ps(.28,-1),st(.43,-1),ps(.58,1),st(.73,1),ps(.88,-1),BK(1.02,WD(1.6,1.4,{hit:1,lean:.04,head:[.2,.1],aR:A3(1.4,.6,9.4,0,1,.2),aL:A3(2.6,4.6,-3.8,-.2,1,-.6)})),BK(1.2,WD(.2,1.6,{lean:-.12,head:[-.6,.1],aR:A3(1.0,-3.4,9.8,0,1,.2),aL:A3(.8,-.4,-10.2,0,1,-.2)})),BK(1.42,WD(1.0,1.6,{lean:.02,head:[0,.2],aR:A3(3.4,-4.6,3.4,0,1,1),aL:A3(2.0,4.8,-4.0,-.4,1,-.7)})),
    BK(1.56,WD(-.1,1.4,{lean:-.14,head:[-1.1,.1],aR:A3(1.6,-10.7,2.4,.4,.4,1),aL:A3(1.6,5.6,-3.8,-.8,.6,-.8)})),BK(1.74,WD(1.4,1.6,{lean:-.02,head:[-.5,.2],aR:A3(3.0,-7.2,3.6,0,1,1),aL:A3(1.6,5.6,-3.8,-.8,.6,-.8)})),BK(1.88,WD(-.1,1.4,{lean:-.16,head:[-1.2,.1],aR:A3(1.4,-10.8,2.6,.4,.4,1),aL:A3(1.6,5.6,-3.8,-.8,.6,-.8)})),BK(2.16,WD(.2,1.4,{lean:-.14,head:[-1.1,.1],aR:A3(1.4,-10.7,2.8,.4,.4,1),aL:A3(1.6,5.6,-3.8,-.8,.6,-.8)})),stand(2.4,{aR:CARR})]}; }
/* ── moving the chains ── the chop: his whole arm from behind him, over the top and down the field, twice */
CEL.fChop={k:[ST0({}),BK(.16,{hip:[-1.4,-16.0],lean:-.1,tw:-3.6,head:[.2,-.3],R:{a:[-3.4,15.2],toe:[2.4,.6]},L:{a:[4.8,14.8],toe:[2.2,.2]},aR:A3(-6.8,-4.6,3.4,-.2,1,1),aL:A3(5.4,2.4,1.4,-.2,1,-.7)}),BK(.24,{hip:[0,-16.6],lean:.04,tw:-1.0,head:[.3,-.2],R:{a:[-4.6,15.0],toe:[2.0,1.4]},L:{a:[5.8,14.8],toe:[2.4,.6]},aR:A3(-.6,-10.8,3.0,-.6,.4,1),aL:A3(3.0,4.6,0,-.8,.8,-.7)}),
  BK(.33,{hit:1,hip:[1.8,-15.4],lean:.28,tw:3.4,head:[.8,-.2],R:{a:[-7.2,13.2],toe:[1.2,2.1]},L:{a:[4.4,14.4],toe:[2.4,.6]},aR:A3(10.8,-1.4,-1.4,0,1,.8),aL:A3(-3.4,5.6,-1.8,-1,.1,-.6)}),BK(.62,{hip:[1.7,-15.6],lean:.26,tw:3.2,head:[.8,-.3],R:{a:[-7.0,13.4],toe:[1.2,2.1]},L:{a:[4.4,14.6],toe:[2.4,.6]},aR:A3(10.8,-1.0,-1.2,0,1,.8),aL:A3(-3.2,5.8,-1.6,-1,.1,-.6)}),
  BK(.76,{hip:[.4,-16.4],lean:.04,tw:-2.0,head:[.4,-.2],R:{a:[-5.4,14.6],toe:[2.0,1.4]},L:{a:[5.4,15.0],toe:[2.4,.6]},aR:A3(1.0,-9.6,2.2,-.6,.6,1),aL:A3(2.4,4.8,-.2,-.8,.8,-.7)}),BK(.85,{hit:1,hip:[1.8,-15.2],lean:.32,tw:3.8,head:[.9,-.2],R:{a:[-7.4,13.0],toe:[1.2,2.1]},L:{a:[4.4,14.2],toe:[2.4,.6]},aR:A3(10.9,-.8,-1.6,0,1,.8),aL:A3(-3.8,5.4,-2.0,-1,.1,-.6)}),BK(1.25,{hip:[1.7,-15.5],lean:.28,tw:3.4,head:[.8,-.3],R:{a:[-7.0,13.4],toe:[1.2,2.1]},L:{a:[4.4,14.4],toe:[2.4,.6]},aR:A3(10.9,-1.2,-1.4,0,1,.8),aL:A3(-3.4,5.6,-1.8,-1,.1,-.6)}),stand(1.45)]};
/* feed me: a bowl in one hand, a spoon in the other, four big helpings */
{ const bowl=A3(6.2,3.2,3.2,-.2,1,-.8), dn=(t,o)=>BK(t,WD(.8,1.4,Object.assign({lean:.24,head:[.7,.7],aR:A3(6.6,4.4,-3.4,-.1,.8,1.4),aL:bowl},o))), up=(t,o)=>BK(t,WD(0,1.4,Object.assign({lean:-.02,head:[0,-.2],aR:A3(4.6,-3.4,-4.6,0,.2,1.8),aL:bowl},o))), k=[ST0({}),dn(.18)]; for(let i=0;i<4;i++) k.push(up(.32+i*.3),dn(.47+i*.3)); k.push(BK(1.52,WD(.6,1.4,{lean:-.14,head:[-.8,.1],aR:A3(3.0,3.8,-2.2,-.4,1,1),aL:A3(3.0,3.8,2.2,-.4,1,-1)})),BK(1.8,WD(.3,1.4,{lean:-.1,head:[-.6,.1],aR:A3(3.0,4.0,-2.2,-.4,1,1),aL:A3(3.0,4.0,2.2,-.4,1,-1)})),stand(2.0)); CEL.fFeed={k}; }
/* the chains: he hauls them in himself, hand over hand, leaning back on them, and points where they go */
{ const pull=(t,s)=>{ const k=BK(t,{hip:[-1.4,-15.4],lean:-.12,tw:-3.4,head:[.4,-.1],R:{a:[-4.8,14.0],toe:[2.2,1.0]},L:{a:[6.2,13.6],toe:[2.2,-.4]},aR:A3(-4.4,3.2,2.4,-.8,.6,1),aL:A3(10.4,-.4,.6,0,1,-.7)}); if(s<0){ k.tw=3.4; k.lean=.1; k.hip=[-.4,-15.6]; k.aR=A3(10.4,-.4,-.6,0,1,.7); k.aL=A3(-4.4,3.2,-2.4,-.8,.6,-1); } return k; }, k=[ST0({}),pull(.16,-1)]; for(let i=0;i<6;i++) k.push(pull(.34+i*.18,i%2?-1:1)); k.push(BK(1.42,{hit:1,hip:[1.6,-15.6],lean:.26,tw:3.2,head:[.8,-.3],R:{a:[-7.0,13.4],toe:[1.2,2.1]},L:{a:[4.4,14.6],toe:[2.4,.6]},aR:A3(10.8,-1.6,-1.2,0,1,.8),aL:A3(-3.2,5.8,-1.6,-1,.1,-.6)}),BK(1.75,{hip:[1.5,-15.7],lean:.24,tw:3.0,head:[.8,-.3],R:{a:[-6.8,13.6],toe:[1.2,2.1]},L:{a:[4.4,14.7],toe:[2.4,.6]},aR:A3(10.8,-1.8,-1.2,0,1,.8),aL:A3(-3.2,5.8,-1.6,-1,.1,-.6)}),stand(1.95)); CEL.fChain={k}; }
/* ── the defense ── sumo: down wide, one leg up and slammed, then the other, then the roar */
{ const HK={aR:A3(3.2,6.6,2.6,-.6,.6,1),aL:A3(3.2,6.6,-2.6,-.6,.6,-1)}, sq=(t,o)=>BK(t,WD(5.0,5.4,Object.assign({hit:1,lean:.4,head:[.4,-.4]},HK,o))), lg=t=>BK(t,Object.assign({hip:[0,-14.2],lean:.24,roll:-.34,head:[.2,-.3],R:{a:[.4,7.4],toe:[1.6,1.6],z:[8.4,12.6,13.6]},L:{a:[.2,13.2],toe:[2.3,.8],z:[-4.0,-4.6,-4.8]}},HK)), kk=[ST0({}),sq(.18),lg(.42),lg(.54),sq(.68),sq(.82)]; kk.push(mir(lg(1.06)),mir(lg(1.18)),sq(1.32),sq(1.46),BK(1.66,WD(2.4,4.4,{lean:.16,head:[-.8,.2],aR:A3(4.6,-3.4,4.4,0,1,1),aL:A3(4.6,-3.4,-4.4,0,1,-1)})),BK(2.0,WD(2.8,4.4,{lean:.22,head:[-1,.3],aR:A3(4.8,-2.8,4.0,0,1,1),aL:A3(4.8,-2.8,-4.0,0,1,-1)})),stand(2.25)); CEL.sSumo={k:kk,dust:[.68,1.32]}; }
/* the uppercut: down low, one fist thrown right up past his chin with the knee after it, then the other, and he lets it out */
{ const dn=(t,s)=>{ const k=BK(t,WD(4.2,2.0,{hit:1,lean:.52,tw:-2.6,head:[.7,.3],aR:A3(-3.6,8.6,2.4,-1,-.1,.8),aL:A3(5.4,3.0,-1.6,-.2,1,-.9)})); return s<0?mir(k):k; }, up=(t,s,b)=>{ const k=BK(t,{hip:[.4,-17.8+(b||0)],lean:-.16,tw:2.6,head:[-.9,-.1],R:{a:[-1.0,16.4],toe:[1.8,1.7],z:[2.6,3.0,3.2]},L:{a:[5.6,8.6],toe:[1.4,2.0],z:[-2.8,-2.8,-2.8]},aR:A3(4.0,-10.0,-2.0,.2,.8,1),aL:A3(-1.0,6.2,-3.0,-1,.1,-.8)}); return s<0?mir(k):k; };
  CEL.sPump={k:[ST0({}),dn(.16,1),up(.31,1),up(.46,1,.4),dn(.66,-1),up(.81,-1),up(.96,-1,.4),BK(1.14,WD(3.4,3.4,{hit:1,lean:.34,head:[.8,.2],aR:A3(3.4,6.4,4.6,.2,.2,1.2),aL:A3(3.4,6.4,-4.6,.2,.2,-1.2)})),BK(1.3,WD(2.6,3.4,{lean:.1,head:[-1.2,.4],aR:A3(3.6,5.6,5.2,.2,.2,1.2),aL:A3(3.6,5.6,-5.2,.2,.2,-1.2)})),BK(1.72,WD(3.0,3.4,{lean:.14,head:[-1.3,.4],aR:A3(3.8,5.4,5.0,.2,.2,1.2),aL:A3(3.8,5.4,-5.0,.2,.2,-1.2)})),stand(1.98)],dust:[1.14]}; }
/* the axe: both hands on it, over his shoulder, down through the log, twice, and he dusts his hands */
{ const top=t=>BK(t,WD(.2,2.6,{lean:-.22,tw:-2.4,head:[-.2,-.2],aR:A3(-1.4,-10.4,-2.4,-.2,.6,1),aL:A3(-1.0,-10.2,6.6,.4,.6,-1)})), dn=(t,o)=>BK(t,WD(3.2,3.0,Object.assign({hit:1,lean:.78,tw:0,head:[.9,.2],aR:A3(6.8,7.6,-4.6,0,1,.8),aL:A3(6.8,7.8,4.8,0,1,-.8)},o))), k=[ST0({}),BK(.16,WD(.6,2.4,{lean:.14,head:[.4,.2],aR:A3(5.0,4.6,-3.0,-.4,1,.9),aL:A3(5.2,4.6,4.4,-.4,1,-.9)})),top(.36),top(.46),dn(.58),dn(.76),top(.98),top(1.08),dn(1.2),dn(1.4)];
  k.push(BK(1.6,WD(.6,2.0,{lean:.06,head:[.2,0],aR:A3(5.6,1.4,-5.4,-.2,1,1),aL:A3(5.4,2.6,4.8,-.2,1,-1)})),BK(1.72,WD(.6,2.0,{lean:.06,head:[.2,0],aR:A3(5.4,2.6,-4.8,-.2,1,1),aL:A3(5.6,1.4,5.4,-.2,1,-1)})),BK(1.84,WD(.6,2.0,{lean:.06,head:[.2,0],aR:A3(5.6,1.4,-5.4,-.2,1,1),aL:A3(5.4,2.6,4.8,-.2,1,-1)})),stand(2.05)); CEL.sAxe={k,dust:[.58,1.2]}; }
/* not here: one finger, side to side */
{ const w=(t,s)=>BK(t,WD(.1,1.2,{lean:.02,roll:s*.03,head:[.1,-.1],aR:A3(4.4,-6.0,.6+s*2.4,0,1,1),aL:A3(1.4,6.6,.6,-.8,.2,-1.2)})), k=[ST0({}),BK(.16,WD(.1,1.2,{lean:.02,head:[.1,-.1],aR:A3(4.6,-3.4,.4,0,1,1),aL:A3(1.4,6.8,.4,-.8,.2,-1.2)}))]; for(let i=0;i<8;i++) k.push(w(.28+i*.13,i%2?1:-1)); k.push(stand(1.46)); CEL.dWag={k}; }
/* a picture of the whole secondary: arms folded and leaning back, down on one knee, and pointing at the lens */
CEL.pFold={k:[ST0({}),BK(.2,WD(.2,1.4,{lean:.04,head:[.2,0],aR:A3(5.0,2.2,-7.0,0,1,.8),aL:A3(5.4,2.8,7.0,0,1,-.8)})),BK(.4,WD(.2,1.6,{lean:-.2,head:[-.9,.1],aR:A3(4.4,2.0,-7.4,0,1,.8),aL:A3(4.8,2.8,7.4,0,1,-.8)})),BK(1.0,WD(.3,1.6,{lean:-.22,head:[-.7,.3],aR:A3(4.4,2.0,-7.4,0,1,.8),aL:A3(4.8,2.8,7.4,0,1,-.8)})),BK(1.2,WD(.3,1.6,{lean:-.2,head:[-1,.0],aR:A3(4.4,2.0,-7.4,0,1,.8),aL:A3(4.8,2.8,7.4,0,1,-.8)})),BK(2.0,WD(.2,1.6,{lean:-.2,head:[-.8,.2],aR:A3(4.4,2.0,-7.4,0,1,.8),aL:A3(4.8,2.8,7.4,0,1,-.8)})),stand(2.3)]};
CEL.pKneel={k:[ST0({}),BK(.2,{hip:[0,-13.4],lean:.3,head:[.4,.2],R:{a:[6.0,11.8],toe:[2.4,.6]},L:{a:[-4.6,11.4],toe:[.4,2.4]},aR:A3(5.0,4.2,.6,-.4,1,.8),aL:A3(3.0,6.8,-2.0,-1,.4,-.8)}),BK(.36,{hit:1,hip:[0,-11.4],lean:.1,head:[.1,0],R:{a:[8.6,8.8],toe:[2.4,.6],z:[4.0,4.4,4.6]},L:{a:[-6.4,8.4],toe:[-2.4,.6],z:[-3.0,-3.2,-3.2]},aR:A3(6.4,3.4,.4,-.2,1,.9),aL:A3(3.6,-3.6,-6.6,0,1,-1)}),
  BK(1.1,{hip:[0,-11.4],lean:.04,head:[-.2,.1],R:{a:[8.6,8.8],toe:[2.4,.6],z:[4.0,4.4,4.6]},L:{a:[-6.4,8.4],toe:[-2.4,.6],z:[-3.0,-3.2,-3.2]},aR:A3(6.4,3.4,.4,-.2,1,.9),aL:A3(3.2,-4.6,-6.2,0,1,-1)}),BK(2.0,{hip:[0,-11.4],lean:.08,head:[0,0],R:{a:[8.6,8.8],toe:[2.4,.6],z:[4.0,4.4,4.6]},L:{a:[-6.4,8.4],toe:[-2.4,.6],z:[-3.0,-3.2,-3.2]},aR:A3(6.4,3.4,.4,-.2,1,.9),aL:A3(3.6,-3.6,-6.6,0,1,-1)}),stand(2.3)]};
CEL.pFlex={k:[ST0({}),BK(.2,WD(1.6,1.8,{lean:.24,head:[.6,.3],aR:A3(3.6,5.0,3.0,-.2,.6,1),aL:A3(3.6,5.0,-3.0,-.2,.6,-1)})),BK(.38,WD(.4,2.2,{hit:1,lean:-.1,head:[-.5,.1],aR:A3(.8,-6.4,2.6,0,.2,1.2),aL:A3(.8,-6.4,-2.6,0,.2,-1.2)})),BK(.9,WD(.9,2.2,{lean:-.12,roll:.06,head:[-.6,.1],aR:A3(1.0,-5.6,2.0,0,.2,1.2),aL:A3(1.0,-5.6,-2.0,0,.2,-1.2)})),BK(1.4,WD(.4,2.2,{lean:-.12,roll:-.06,head:[-.6,.1],aR:A3(.8,-6.4,2.6,0,.2,1.2),aL:A3(.8,-6.4,-2.6,0,.2,-1.2)})),BK(2.0,WD(.8,2.2,{lean:-.1,head:[-.5,.1],aR:A3(1.0,-5.8,2.2,0,.2,1.2),aL:A3(1.0,-5.8,-2.2,0,.2,-1.2)})),stand(2.3)]};
/* ── when it goes the other way ── down on a knee with his head bowed; hands on his hips, a look at the grass and a kick at it */
{ const kn=(t,o)=>BK(t,Object.assign({hip:[0,-11.8],lean:.3,head:[.9,1],R:{a:[8.6,9.2],toe:[2.4,.6]},L:{a:[-6.4,8.8],toe:[-2.4,.6]},aR:A3(5.6,4.0,-1.4,-.2,1,.9),aL:A3(5.4,7.4,1.0,-.4,1,-.8)},o)); CEL.lKnee={k:[ST0({}),BK(.24,{hip:[0,-14.8],lean:.36,head:[.8,.8],R:{a:[5.2,13.2],toe:[2.4,.6]},L:{a:[-4.2,12.8],toe:[.8,2.3]},aR:A3(4.4,5.6,-.6,-.6,1,.8),aL:A3(4.2,6.6,.4,-.6,1,-.8)}),kn(.42,{hit:1,hip:[0,-11.4]}),kn(.62),kn(1.2,{lean:.36,head:[1,1.3]}),kn(1.9,{lean:.4,head:[1.1,1.4],aR:A3(4.4,-1.6,-4.6,0,1,1)}),kn(2.6,{lean:.4,head:[1.1,1.4],aR:A3(4.4,-1.8,-4.6,0,1,1)})]}; }
{ const HP={aR:A3(-.6,6.6,.2,-.6,.1,1.3),aL:A3(-.6,6.6,-.2,-.6,.1,-1.3)}, h=(t,o)=>BK(t,pl_(0,Object.assign({lean:.06,head:[.3,.1]},HP,o))); CEL.lHips={k:[ST0({}),h(.26),h(.7,{lean:.14,head:[.7,1]}),h(1.0,{lean:.14,head:[.7,1.1]}),BK(1.14,pl_(0,Object.assign({lean:.1,head:[.6,1],R:{a:[-5.0,14.8],toe:[1.8,1.6]},L:{a:[2.0,16.2],toe:[2.4,.6]}},HP))),BK(1.24,pl_(0,Object.assign({lean:.02,head:[.5,1],R:{a:[7.4,14.0],toe:[2.2,-.8]},L:{a:[.6,16.4],toe:[2.4,.6]}},HP))),h(1.42,{lean:.1,head:[.6,.9]}),h(1.8,{lean:-.04,head:[-.8,.2]}),h(2.4,{lean:.12,head:[.7,1]})]}; }
/* ── the ones who only watch him score ── both arms straight up where they stand, and a hop or two with them */
CEL.mUp={lift:[[.34,.62,5],[.7,.98,6]],k:[ST0({}),BK(.14,WD(1.8,.8,{lean:.2,head:[.5,.2],aR:A3(4.2,4.4,2.0,-.6,.8,1),aL:A3(4.2,4.4,-2.0,-.6,.8,-1)})),BK(.28,WD(.1,1.0,Object.assign({hit:1,lean:-.06,head:[-.6,0]},UPA(1.4)))),BK(.48,WD(-.4,1.0,Object.assign({lean:-.1,head:[-.9,0]},UPA(2.0)))),BK(.66,WD(1.4,1.2,Object.assign({lean:0,head:[-.4,.1]},UPA(2.4,2.0)))),BK(.84,WD(-.4,1.0,Object.assign({lean:-.1,head:[-.9,0]},UPA(1.6)))),BK(1.04,WD(1.0,1.2,Object.assign({lean:0,head:[-.4,.1]},UPA(2.2,1.8)))),BK(1.5,WD(.2,1.0,Object.assign({lean:-.06,head:[-.7,0]},UPA(1.8)))),BK(1.74,WD(.2,.8,{lean:.08,aR:A3(4.4,-.6,2.4,-.2,1,1),aL:A3(4.4,-.6,-2.4,-.2,1,-1)})),stand(1.98)]};
const CQ={}, CREAL={celebrate:'jCheer',spike:'jSpike',dance:'jDance',bow:'jBow',sky:'jSky'};
for(const k in CEL){ const c=CEL[k], q=CQ[k]=reg(k,seq(c.k,{fps:20,lie:c.lie})); if(c.ball) q.frames.forEach((F,i)=>{ if(i/20<c.ball){ const h=F.armR.hand, z=h[2]||0; F.ball=k==='tPylon'||k==='tShow'||k==='tKnees'?{a:[h[0]-1.6,h[1]-1.6,z],b:[h[0]+2.6,h[1]-1.0,z],hh:1.95,hand:'R'}:{a:[h[0]-1.9,h[1]-1.3,z],b:[h[0]+2.1,h[1]-1.0,z],hh:1.95,hand:'R'}; } }); }
Object.assign(CQ,RT); PARTY.CQ=CQ;

/* the high-step: his run over the last yards with nobody near him, knees up to his chest and the ball held out for everybody (his feet keep the pace his legs had) */
{ const up=(t,s)=>{ const k=BK(t,{hip:[-.4,s?-17.6:-16.9],lean:-.1,head:[-.4,-.3],R:{a:[6.8,s?6.6:9.4],toe:[1.0,2.3]},L:{a:[s?-.6:-2.4,s?16.6:15.6],toe:[2.0,s?1.6:1.0]},aR:A3(1.0,s?-3.4:-1.8,9.4,0,1,.2),aL:A3(4.4,s?-1.0:2.2,-1.0,-.6,1,-.5)}); return k; }, sw=k=>{ const n=cp(k); n.R=cp(k.L); n.L=cp(k.R); n.aL=A3(-1.6,6.4,-.8,-1,.2,-.5); return n; };
  const k=[up(0,0),up(.17,1),up(.34,0),sw(up(.5,0)),sw(up(.67,1)),sw(up(.84,0)),up(1,0)]; k[2].R.a=[5.2,11.4]; k[5].L.a=[5.2,11.4]; const q=reg('tHigh',seq(k,{fps:16})); PARTY.HN=16; q.frames.forEach(F=>{ const h=F.armR.hand, z=h[2]||0; F.ball={a:[h[0]-1.6,h[1]-1.6,z],b:[h[0]+2.6,h[1]-1.0,z],hh:1.95,hand:'R'}; }); CQ.tHigh=q; }

/* ═══ which one ═══ the engine has already decided what happened (its state names say how he takes it); this only says how it looks */
const DIR={up:[0,1],upRight:[.7,.7],right:[1,0],downRight:[.7,-.7],down:[0,-1],downLeft:[-.7,-.7],left:[-1,0],upLeft:[-.7,.7]};
const FIT={catch:['cHands','cHands','cLow'],catchLow:['cLow','cScoop'],basket:['cOver'],backShoulder:['cBack'],reach:['cReach'],cradle:['cBody'],leap:['cHigh']};
const headOf=p=>{ const m=Math.hypot(p.vx||0,p.vy||0); return m>1?[p.vx/m,p.vy/m]:DIR[p.facing]||DIR.up; };
/* in the last fifth of a second of the ball's flight his hands go out for it, the way this one is coming to him */
function readying(S){ const air=S.ball&&S.ball.air, q=S.tgt; if(!air||!q||q.down||air.prep||S.t<air.t0+air.dur-C0-.02) return; air.prep=1;
  const rem=Math.max(0,air.t0+air.dur-S.t), h=headOf(q), dx=air.to.x-q.x-(q.vx||0)*rem, dy=air.to.y-q.y-(q.vy||0)*rem, d=Math.hypot(dx,dy); if(d>3.4) return;
  const lat=h[0]*dy-h[1]*dx, fwd=h[0]*dx+h[1]*dy, zip=(air.power||0)>.66, side=lat>0?'L':''; q.cs=Math.hypot(q.vx||0,q.vy||0)<1.6?1:0;
  q.cp=fwd<-.35&&air.d>=8&&!q.cs?'cBack'+side:Math.abs(lat)>.6?'cReach'+side:zip?(rnd()<.5?'cBody':'cHands'):air.d>17?'cOver':air.d<8?(rnd()<.55?'cLow':'cScoop'):rnd()<.7?'cHands':'cLow'; }
/* he has it: the catch he was already going into if it fits what happened, else one that does */
PARTY.caught=(S,r,done)=>{ r.cv=null; if(!PARTY.on||(S.bobble&&S.bobble.r===r)||(S.ps&&S.ps.b===r)) return; if(r.state==='oneHand'){ r.cv='oneHandX'; r.cv0=S.t; return; } const L=FIT[r.state]; if(!L) return; const wide=r.cp&&/^c(Reach|Back)/.test(r.cp); let k=r.state==='leap'?'cHigh':r.cp&&(wide||r.state!=='cradle')?r.cp:pickOf(L); r.cp=null;
  if(k==='cHigh'){ r.cv=k; r.cv0=r.leap0; return; } if(done) k+='S'; r.cv=k; r.cv0=S.t; };
/* it's gone by him */
PARTY.missed=(S,r)=>{ if(PARTY.on){ r.cv='cMissS'; r.cv0=S.t; } };
/* dropped: one of five (or the old juggle), never the same one twice running, and the ball goes the way that drop sends it */
let lastDrop=''; const offHim=(r,q)=>{ let [x,y]=q; if(Math.abs(x)<1.15&&y>-.45){ x=(Math.abs(x)>.1?Math.sign(x):rnd()<.5?-1:1)*(1.15+rnd()*.5); y=Math.min(y,.5); } return {x:r.x+x,y:r.y+y}; };
PARTY.drop=(S,r,a)=>{ if(!PARTY.on) return; const zip=(a.power||0)>.66; if(S.loose&&S.loose.jug&&rnd()<.25){ S.loose.to=offHim(r,[S.loose.to.x-r.x,S.loose.to.y-r.y]); return; }
  const L=(zip?['dChest','dThru','dHelm','dEarly','dChest']:['dUp','dThru','dHelm','dEarly','dChest','dUp']).filter(k=>k!==lastDrop), only=G.LAB&&G.LAB.dv, k=only&&DT[only]?only:pickOf(L); lastDrop=k; r.cv=k; r.cv0=S.t;
  const ux=a.to.x-a.from.x, uy=a.to.y-a.from.y, ul=Math.hypot(ux,uy)||1, u=[ux/ul,uy/ul], h=headOf(r), s=(rnd()-.5)*1.2, q={dUp:[u[0]*.9+s,u[1]*.9],dThru:[u[0]*3.2,u[1]*3.2],dHelm:[-u[0]*1.5+s,-u[1]*1.5],dEarly:[h[0]*.7+s*.6,h[1]*.7-.2],dChest:[h[0]*1.1+s*.4,h[1]*1.1]}[k];
  S.loose={x0:r.x,y0:r.y,to:offHim(r,q),t0:S.t,d:k,f:r.facing}; };
/* spiked: out of his hand at the grass in front of him, then up off it well over his head, and two smaller hops away */
function spiked(ctx,S,toS,s,draw){ const L=S.loose, t=S.t-L.t0; if(t<0) return; const [x0,y0]=toS(L.x0,L.y0), [x1,y1]=toS(L.to.x,L.to.y), T=.075, hx=-5*s, m=x1>x0?1:-1; if(t<T){ const k=t/T; draw(ctx,x0+hx*(1-k)+m*3*s*k,y0+4*s*k,(44-42*k)*s,s,1.2); return; }
  let r=t-T, h=0, v=182, g=430, k=0; const D=[2*v/g,2*v*.46/g,2*v*.2/g], tot=D[0]+D[1]+D[2]; for(let i=0,q=v;i<3;i++){ if(r<D[i]){ h=q*r-g*r*r/2; break; } r-=D[i]; q*=i?.44:.46; } k=Math.min(1,(t-T)/tot); draw(ctx,x0+m*3*s+(x1-x0-m*3*s)*(1-(1-k)*(1-k)),y0+4*s+(y1-y0-4*s)*k,2*s+Math.max(0,h)*s,s,Math.min(t,T+tot)*13); }
/* the ball after a drop, from the very hands (or the facemask) it came off: up or down as that drop sends it, two small bounces, and it lies there. [speed up, pull down] in sprite pixels a second */
const FALL={dUp:[84,400],dThru:[4,210],dHelm:[62,340],dEarly:[-16,300],dChest:[30,320]};
PARTY.loose=(ctx,S,toS,s,draw)=>{ const L=S.loose; if(L.d==='spike') return spiked(ctx,S,toS,s,draw); const t=Math.max(0,S.t-L.t0), [v,g]=FALL[L.d], face=L.f, vw=viewOf(face), F=DT[L.d].frames[6], P_=B3.points(F,vw,{}), m=mirrored(face)?-1:1; let a=[(P_.handR[0]+P_.handL[0])/2,(P_.handR[1]+P_.handL[1])/2];
  if(L.d==='dHelm'||L.d==='dChest'){ const k=Math.min(1,t/.05), b=L.d==='dHelm'?[P_.head[0]+3,P_.head[1]]:[P_.hip[0]+6,P_.hip[1]-7]; a=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]; }
  const h0=-a[1], T=(v+Math.sqrt(v*v+2*g*h0))/g, k=Math.min(1,t/T), far=Math.min(1,k*.82+.18*(t>T?Math.min(1,(t-T)/.4):0)); let h=t<T?h0+v*t-g*t*t/2:0;
  if(t>=T){ let r=t-T, b=Math.sqrt(2*g*h0+v*v)*.36; for(let i=0;i<2;i++){ const d=2*b/g; if(r<d){ h=b*r-g*r*r/2; break; } r-=d; b*=.45; } }
  const [x0,y0]=toS(L.x0,L.y0), [x1,y1]=toS(L.to.x,L.to.y), e=1-k; draw(ctx,x0+(x1-x0)*far+m*a[0]*s*e,y0+(y1-y0)*far,2+Math.max(0,h)*s,s,t<T+.45?t*8:(T+.45)*8); };

/* ═══ 5. AFTER THE WHISTLE ═══ who does what. Nothing here waits, and nothing waits on it: Next is up the moment it always was, and the next play starts from wherever the men have got to.
   A man being led through something is his own (awm, as the engine's own high five and hand up), and lets go when it's done. */
PARTY.FIRST=['fChop','fFeed','fChain']; PARTY.TDS=['tWall','tKnees','tShow','tPylon','tHammy','tRow']; PARTY.SACK=['sSumo','sPump','sAxe']; const POSES=['pFold','pKneel','pFlex'];
PARTY.SHOW=[...PARTY.FIRST,...PARTY.TDS,...PARTY.SACK,...POSES,'dWag',...Object.values(CREAL)];                      /* drawn in front of everybody */
PARTY.PUT=Object.values(CREAL).filter(k=>k!=='jSpike');   /* the ball set down on the grass beside him */
PARTY.HOLDS=[...PARTY.SHOW,'lKnee','lHips','mUp',...Object.keys(RT)]; const SIDE=26.65, calm=!!(G.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const D2=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y), LAID=new Set(['down','downB','dive','fallF','fallB','slip','kneel','getup','getupS']);
const busy=(S,p)=>p.down||p.fxd||p.seqd||LAID.has(p.state)||(S.ps&&(p===S.ps.a||p===S.ps.b))||(S.fx&&(p===S.fx.a||p===S.fx.b||p===S.fx.c2)&&S.t-S.fx.t0<1.7);
const TURN=['up','upRight','right','downRight','down','downLeft','left','upLeft'], tix=f=>{ const i=TURN.indexOf(f); return i<0?0:i; };
const faceOf=(dx,dy,cur)=>{ const a=Math.atan2(dx,dy)*4/Math.PI, c=tix(cur); let d=((a-c)%8+8)%8; if(d>4) d-=8; return Math.abs(d)<.62?TURN[c]:TURN[((Math.round(a)%8)+8)%8]; };
let PLAN=null; const plan=S=>{ if(!PLAN||PLAN.res!==S.result) PLAN={res:S.result,t0:S.t,acts:[],turn:new Map()}; return PLAN; };
/* he comes round to it an eighth at a time instead of snapping there */
const swing=(S,p,to,from)=>{ if(from) p.facing=from; plan(S).turn.set(p,{f:to,at:S.t}); };
/* the steps of an act: each is asked every tick until it says it's done */
const wait=s=>{ let z=null; return (p,S)=>{ if(z==null) z=S.t; return S.t-z>=s; }; }, ready=(p,S)=>!busy(S,p), turn=f=>{ let on; return (p,S)=>{ if(!on){ on=1; p.awm=true; if(p.state==='run') p.state='stance'; swing(S,p,f); } return p.facing===f; }; };
const go=(x,y,v)=>(p,S,dt)=>{ p.awm=true; const dx=x-p.x, dy=y-p.y, d=Math.hypot(dx,dy); if(d<.22) return true; const w=Math.min(v,1.4+d*3.4), k=Math.min(1,dt*7); p.vx=(p.vx||0)+(dx/d*w-(p.vx||0))*k; p.vy=(p.vy||0)+(dy/d*w-(p.vy||0))*k; p.x+=p.vx*dt; p.y+=p.vy*dt; p.ph=(p.ph||0)+Math.hypot(p.vx,p.vy)*dt*1.5; p.state='run'; p.facing=faceOf(p.vx,p.vy,p.facing); return false; };
const play=(k,o)=>{ o=o||{}; let on; return (p,S,dt)=>{ if(!on){ on=1; p.awm=true; p.celeAt=null; p.state=k; p.pv=1; p.jn=o.jn||0; p.cele0=o.at!=null?o.at:S.t; p.until=o.until||(o.hold?S.t+99:p.cele0+CQ[k].len); if(!o.move) p.vx=p.vy=0; } if(o.move) o.move(p,S.t-p.cele0,dt); return S.t>=p.until-.02; }; };
const act=(S,p,...s)=>{ const A=S.aw; if(!p||(A&&((A.help&&A.help.m===p)||(A.five&&A.five.m===p)))) return; const W=plan(S); W.acts=W.acts.filter(a=>a.p!==p||!(a.dead=1)); W.acts.push({p,s,i:0,t0:S.t}); };
/* up off the grass first: he's let go of by whatever put him there, and given as long as it takes to stand */
const upLen=(S,p)=>{ const e=S.fx, q=e&&e.scene&&(p===e.a||p===e.b)&&FL.sceneUp&&FL.sceneUp(e.kind,p===e.a?'A':'B')||FL.SEQ.upF; return q&&q.s?Math.min(.8,q.s.len):.7; };
const rise=()=>{ let z=null, n=0; return (p,S)=>{ const e=S.fx, on=e&&(p===e.a||p===e.b||p===e.c2); if(z==null){ if(p.seqd||(S.ps&&(p===S.ps.a||p===S.ps.b))||(on&&S.t-e.t0<1.3)||((p.state==='dive'||p.state==='slide'||p.state==='tdFall')&&S.t<(p.until||0)+.2)) return false;
    const mv=G.MOVES&&MOVES.rising?MOVES.rising(p,S.t):0; n=mv?mv:on?Math.max(0,1.3+upLen(S,p)-(S.t-e.t0)):p.down||LAID.has(p.state)?upLen(S,p):0; z=S.t; p.awm=true; p.down=p.fxd=false; p.lift=0; p.vx=p.vy=0; if(S.stretch&&S.stretch.c===p) S.stretch=null; } if(p.state!=='run') p.state='stance'; return S.t-z>=n; }; };
/* out of his run in a couple of strides, not on the spot */
const brake=(p,S,dt)=>{ const v=Math.hypot(p.vx||0,p.vy||0); p.awm=true; if(v<2.6) return true; const k=Math.exp(-4.6*dt); p.vx*=k; p.vy*=k; p.x=clamp(p.x+p.vx*dt,FCx()-SIDE-1,FCx()+SIDE+1); p.y+=p.vy*dt; p.ph=(p.ph||0)+v*dt*1.5; p.state='run'; return false; };
/* somewhere to show it: on the screen a man is a yard and a half wide and, close up, more than three tall, so with somebody that near in front of him (or a little nearer behind) he takes a few steps to where nobody is */
const room=(S,p,x,y)=>{ let m=9; for(const q of S.P) if(q!==p) m=Math.min(m,Math.hypot((q.x-x)/1.75,(q.y-y)/(q.y<y?3.5:2.3))); return m; };
const aside=()=>{ let g=null; return (p,S,dt)=>{ if(!g){ if(room(S,p,p.x,p.y)>=1) return true; let b=null, bs=-9; for(const d of [1.5,2.2,3]) for(let i=0;i<12;i++){ const a=i*Math.PI/6, x=p.x+Math.cos(a)*d, y=p.y+Math.sin(a)*d; if(Math.abs(x-FCx())>SIDE-.8||y>S.goal+9||y<-S.yd-9) continue; const s=Math.min(1.15,room(S,p,x,y))-d*.1; if(s>bs){ bs=s; b=[x,y]; } } if(!b) return true; g=go(b[0],b[1],4.6); } return g(p,S,dt); }; };
/* and then the show itself, the way the engine starts one; the act lets go of him when it's over */
const begin=k=>(p,S)=>{ if(S.aw&&S.aw.c===p&&S.aw.pointed) S.aw.pointed=S.t; p.vx=p.vy=0; p.clr=1; PARTY.cele(p,k); p.clr=0; return true; };
const over=(p,S)=>{ if(p.state==='spinFlex'&&p.cele0!=null){ const u=S.t-p.cele0; p.facing=u>=.16&&u<.64?SPIN8[Math.floor((u-.16)/.06)%8]:'down'; } return S.t>=p.until-.02; };
/* and when it's over: he stands there and takes it in, or a few easy steps first (pr: his film knows) */
const proud=(p,S)=>{ p.pr=1; return true; };
const basks=()=>{ let g=null, z=null; return (p,S,dt)=>{ if(z==null){ z=S.t; p.pr=1; p.state='stance'; p.vx=p.vy=0; g=rnd()<.6?go(clamp(p.x+toMid(p)*(2.4+rnd()*2.6),FCx()-SIDE+1,FCx()+SIDE-1),p.y>S.goal+9?S.goal+8:p.y-rnd()*.8,2.1):null; } return S.t-z<.35?false:!g||S.t-z>5||g(p,S,dt); }; };
PARTY.after=(S,dt,burst)=>{ if(!PLAN||PLAN.res!==S.result||!PARTY.on){ if(!PARTY.on||!S.result) return; plan(S); } const W=PLAN;
  if(!W.late&&S.t-W.t0>.04){ W.late=1; const M=typeof MATCH!=='undefined'&&MATCH&&MATCH.M; if(M&&M.down>4&&/^(gain|loss|inc)$/.test(W.res.kind)){ down(S); if(!(S.sig&&S.t-S.sig.t0<.3&&S.sig.k==='nogood')) say(S,'turn'); else W.after=S.t+1.9; } }   /* the drive died on fourth down */
  if(W.after&&S.t>W.after){ W.after=0; say(S,'turn'); }   /* incomplete first, then the ball goes the other way */
  for(const a of W.acts){ if(a.dead) continue; if(a.i<a.s.length&&a.s[a.i]===ready&&S.t-a.t0>4){ a.dead=1; continue; } while(!a.dead&&a.i<a.s.length&&a.s[a.i](a.p,S,dt)) a.i++; if(!a.dead&&a.i>=a.s.length){ a.dead=1; a.p.awm=false; a.p.celeAt=null; a.p.vx=a.p.vy=0; if(PARTY.HOLDS.includes(a.p.state)||a.p.state==='run'||CELS.has(a.p.state)) a.p.state='stance'; } }
  for(const [p,T] of W.turn){ if(S.t<T.at) continue; T.at=S.t+.042; const a=tix(p.facing), d=(tix(T.f)-a+8)%8; if(d) p.facing=TURN[(a+(d<=4?1:7))%8]; if(p.facing===T.f) W.turn.delete(p); }
  if(burst) for(const p of S.P){ const c=p.pv&&CEL[CREAL[p.state]||p.state]; if(!c||!c.dust) continue; const u=S.t-p.cele0; for(const d of c.dust) if(u>=d&&u-dt<d) burst(p.x,p.y-.2,9,{cols:['#8f8a80','#b8b2a6','#6d685f'],sp:1.9,vz:1.3,z:.1,life:.45}); } };

/* ── touchdowns: eighteen now, each as likely as the next out of the ones that fit where he is, and none twice in a game ── */
const USED=new Set(); PARTY.newGame=()=>{ USED.clear(); lastDrop=''; FN=''; };
const homeMan=(S,c)=>((S.home&&S.home.k)||'o')===c.side, FCx=()=>PARTY.FC||0, mates=(S,c,d)=>S.P.filter(p=>p!==c&&p.side===c.side&&!busy(S,p)&&!p.awm&&D2(p,c)<d).sort((a,b)=>D2(a,c)-D2(b,c));
const clear=(S,c)=>S.P.reduce((m,p)=>p.side===c.side||p.down?m:Math.min(m,D2(p,c)),99);
const wide=(S,c,d)=>{ const x=c.x+(c.vy>1?c.vx/c.vy:0)*d-FCx(); return Math.abs(x)>SIDE-5.5&&Math.abs(x)<SIDE-.4; };
/* (12-24) the two long ones are not for a man who has to get up first: he'd still be at it when the film of it, six seconds, stops */
const onFeet=(S,c)=>!busy(S,c)&&!/^(tdFall|slide)$/.test(c.state);
const FITS={tWall:(S,c)=>homeMan(S,c)&&!calm&&c.x-FCx()<5&&onFeet(S,c),
  tKnees:(S,c)=>!calm&&c.state==='run'&&Math.hypot(c.vx||0,c.vy||0)>3.5,tShow:(S,c,a)=>a!=null&&!calm,tPylon:(S,c,a)=>a!=null&&!calm&&wide(S,c,a),tHammy:()=>true,tRow:(S,c)=>onFeet(S,c)&&mates(S,c,5.5).length>0};
const pool=(S,c,list,a)=>{ const L=list.filter(k=>!FITS[k]||(!S.ret&&FITS[k](S,c,a))); let F=L.filter(k=>!USED.has(k)); if(!F.length){ L.forEach(k=>USED.delete(k)); F=L; } return F; };
PARTY.fresh=list=>{ const S=PARTY.S, c=S&&((S.ret&&S.ret.R)||S.carrier||(S.ball&&S.ball.holder)); if(!c||!PARTY.on) return pickOf(list.filter(k=>!PARTY.TDS.includes(k))); if(list.length<8) return pickOf(list);
  const d=c.tdk, fits=d&&(d==='tShow'||d==='tPylon'?onFeet(S,c):!FITS[d]||FITS[d](S,c)), k=fits&&list.includes(d)?d:pickOf(pool(S,c,list));   /* the draw from eight yards out only counts if it still suits him: he may have been brought down over the line since */
  c.tdk=null; USED.add(k); PARTY.ALL=list; return k; };
/* two of them begin before the line, so with nobody near him the draw is made eight yards out: he may high-step it in at the same speed, or lay out over the pylon from the same stride */
let ALLTD=null; function inFront(S){ const c=S.carrier; if(!c||c.down||c.state!=='run'||S.over||S.fx||S.seq||S.ps||calm){ return; } const d=S.goal-c.y; if(d>8||d<0||!(c.vy>3)){ return; } const n=clear(S,c);
  if(c.tdz==null){ if(n<5) return; c.tdz=1; const L=G.LAB&&LAB.dance, all=(typeof TDALL!=='undefined'?TDALL:null)||ALLTD; if(!all) return; c.tdk=L&&PARTY.TDS.includes(L)?L:G.LAB&&LAB.cele?null:pickOf(pool(S,c,all,d)); }
  if(c.tdk==='tShow'){ if(n<2.8){ c.hs=null; c.tdk=null; } else if(c.hs==null) c.hs=S.t; } else if(c.tdk==='tPylon'&&d<1.3){ if(n<2.4) c.tdk=null; else if(c.py0==null) c.py0=S.t; } }
const toMid=p=>p.x<FCx()?1:-1;
const FACING={fChop:p=>toMid(p)>0?'upRight':'upLeft',fChain:p=>toMid(p)>0?'right':'left',tHammy:p=>toMid(p)>0?'downRight':'downLeft',tRow:p=>toMid(p)>0?'right':'left',tPylon:p=>toMid(p)>0?'upLeft':'upRight'};
/* he starts one: his own length, round to it from the way he was facing, and whatever goes with it */
/* where he goes up: the home people's end of the stand (the visitors have the right of it), between the ones who stand along the wall there */
const WALLX=[-19.9,-17.5,-15.2,-12.4,-9.35,-6.65];
const MVS=new Set(['tWall','tKnees','tPylon','tShow']);
/* (12-24) the ones he's already running to, or that take their time: no snowbank first. He'd dive into it with his pylon dive half done, or still be up on the wall when the film stops */
PARTY.goes=k=>PARTY.on&&(MVS.has(k)||k==='tRow');
PARTY.start=(S,p,k,f0)=>{ if(!PARTY.on) return;
  /* before he starts: up off the grass, out of his run, and clear of the others */
  if(!p.clr&&!S.ret&&!MVS.has(k)&&S.result){ const e=S.fx, on=e&&p===e.b&&S.t-e.t0<2.1, v=Math.hypot(p.vx||0,p.vy||0); if(k==='spike'){ S.ball.holder=p; S.loose=null; } p.facing=f0||p.facing; p.state=!on&&v>2.6?'run':'stance'; p.cele0=null; p.celeAt=S.t+99; p.celeOf=null; p.until=p.danceEnd=S.t+99; act(S,p,on?rise():brake,aside(),begin(k),over,basks()); return; }
  const q=CQ[CREAL[k]||k]; p.hs=null; if(q){ p.pv=1; p.jn=0; p.until=p.cele0+q.len; if(p.danceEnd) p.danceEnd=p.until; if(FACING[k]) p.facing=FACING[k](p); p.ballSd=(p.facing==='left'||p.facing==='downLeft'||p.facing==='upLeft'?-1:1)*(k==='tRow'?2:1); }
  if(S.ret) return; if(k!=='spinFlex'&&f0) swing(S,p,p.facing,f0);
  const run=()=>{ p.state='run'; p.cele0=null; p.celeAt=S.t+9; p.celeOf=null; }, v0=Math.max(4,Math.hypot(p.vx||0,p.vy||0)); let sd=toMid(p);
  /* (12-24) on his knees he slides about five yards across: toward the middle, or the other way if a man is standing in that lane and the other one is free */
  if(k==='tKnees'){ const free=d=>Math.abs(p.x+d*5.4-FCx())<SIDE-1?[2,3.6,5.2].reduce((m,u)=>Math.min(m,room(S,p,p.x+d*u,p.y+.9)),9):-1; if(free(sd)<1&&free(-sd)>=1) sd=-sd; }
  if(k==='spike'&&S.loose){ Object.assign(S.loose,{d:'spike',f:'down',t0:S.t+.36,to:{x:p.x+1.9*sd,y:p.y-.5}}); }
  else if(k==='tShow'){ let z=0; plan(S).turn.delete(p); p.facing=f0||'up'; act(S,p,play('tShow',{move:(q,u,dt)=>{ const w=u<.95?Math.max(3.4,v0*Math.exp(-7*u)):3.4*Math.exp(-9*(u-.95)); if(u<1.4){ q.y+=w*dt; q.x=clamp(q.x+(q.vx||0)*Math.exp(-7*u)*dt,FCx()-SIDE+1,FCx()+SIDE-1); } if(!z&&u>.93){ z=1; swing(S,q,'down'); } }}),basks()); }
  else if(k==='tWall'){ run(); plan(S).turn.delete(p); const x0=p.x-FCx(), x=WALLX.reduce((a,b)=>Math.abs(b-x0)<Math.abs(a-x0)?b:a); act(S,p,go(FCx()+x,S.goal+13.5,Math.max(7.6,Math.min(9,v0))),(q,S)=>{ q.facing='up'; return true; },play('tWall'),turn('down'),basks()); }
  else if(k==='tKnees'){ run(); plan(S).turn.delete(p); let z=null; const f=sd>0?'downRight':'downLeft';
    act(S,p,(q,S,dt)=>{ if(z==null) z=S.t; const u=clamp((S.t-z)/.34,0,1), w=Math.min(8,v0), a=u*1.9, vx=Math.sin(a)*w*sd, vy=Math.cos(a)*w; q.awm=true; q.vx=vx; q.vy=vy; q.x+=vx*dt; q.y+=vy*dt; q.ph=(q.ph||0)+w*dt*1.5; q.facing=faceOf(vx,vy,q.facing); return u>=1; },(q,S)=>{ q.facing=f; return true; },
      play('tKnees',{move:(q,u,dt)=>{ const w=u<.12?6.6:6.6*Math.exp(-2.1*(u-.12)); if(u<1.5){ q.x+=sd*w*dt; q.y-=w*.22*dt; } }}),basks()); }
  else if(k==='tPylon'){ const at=p.py0!=null?p.py0:S.t, ux=(p.vx||0)/v0, uy=(p.vy||v0)/v0; p.py0=null; plan(S).turn.delete(p); p.facing=FACING.tPylon(p); act(S,p,play('tPylon',{at,move:(q,u,dt)=>{ const w=v0*(u<.36?1:Math.exp(-6*(u-.36))); if(u<1){ q.x=clamp(q.x+ux*w*dt,FCx()-SIDE-1,FCx()+SIDE+1); q.y+=uy*w*dt; } }}),basks()); }
  else if(k==='tRow'){ const a=p, t0=S.t, f=p.facing; mates(S,p,5.5).slice(0,2).forEach((m,i)=>{ let n=0; act(S,m,go(p.x-sd*1.95*(i+1),p.y,7.2),turn(f),(q,S)=>{ q.vx=q.vy=0; if(!n) n=Math.ceil((S.t-t0)/.62); return S.t>=t0+n*.62; },(q,S,dt)=>{ if(n>3) return true; if(!q.rw) q.rw=play('tRow',{jn:n,until:t0+CQ.tRow.len}); return q.rw(q,S,dt); }); }); } };

/* ── the defense ── a sack: one of three of its own three times in four, else one of the old ones; he gets up off the grass first */
PARTY.sack=(S,p)=>{ if(!PARTY.on) return; p.pv=1; p.jn=0; const e=S.fx, L=G.LAB&&LAB.dance, sk=e&&e.flex&&e.a===p; if(sk&&(PARTY.SACK.includes(L)||rnd()<.75)) p.state=p.celeState=PARTY.SACK.includes(L)?L:pickOf(PARTY.SACK);
  if(e&&e.a===p&&!S.ret&&S.result){ const k=p.state; e.flex=false; p.celeState=p.state='stance'; p.cele0=null; p.until=S.t+99; act(S,p,rise(),aside(),show(k),over,proud); return; }
  const q=CQ[CREAL[p.state]||p.state]; p.until=S.t+(q?q.len:1.8); };
/* a defender's: the same, from whichever way he's facing round to us */
const show=k=>(p,S)=>{ const q=CQ[CREAL[k]||k], f=p.facing; p.awm=true; p.vx=p.vy=0; p.state=p.celeState=k; p.pv=1; p.jn=0; p.cele0=S.t; p.until=S.t+(q?q.len:1.8); swing(S,p,'down',f); return true; };
/* he scored on the ground: a tackle that carried him over, a stretch for the line, a dive, a ball he went down with. He gets up, and then he has his own like anybody else, out of the ones a man can start standing still */
function grounded(S,c){ const k=tdPick(); c.celeAt=S.t+99; c.celeOf=null; S.cele=k;
  if(k==='highFive'){ const m=mates(S,c,35).find(p=>/^(WR|TE|RB)$/.test(p.pos)); if(!m) return act(S,c,rise(),aside(),begin('celebrate'),over,basks()); S.aw={c,t0:S.t,res:S.result,five:{m,sd:m.x<c.x?-1:1}}; return act(S,c,rise()); }
  act(S,c,rise(),...(MVS.has(k)?[]:[aside()]),begin(k),over,basks()); }
/* ── the whistle ── most plays end with nothing special */
let lastRx=''; const some=p=>{ const L=G.LAB; return L&&L.cele==='all'?true:L&&L.cele==='off'?false:rnd()<p; };
PARTY.whistle=(S,kind)=>{ if(!PARTY.on) return; const L=G.LAB||{}; say(S,sigOf(S,kind));
  if(kind==='inc'){ const r=S.P.find(p=>p.side==='o'&&DT[p.cv]&&p.cv0===S.t);
    if(r){ if(!some(.7)) return; const only=RT[L.rx]?L.rx:null, k=only||pickOf(Object.keys(RT).filter(x=>x!==lastRx)); lastRx=k; const f=r.facing==='up'?'down':r.facing==='upRight'||r.facing==='right'?'downRight':r.facing==='upLeft'||r.facing==='left'||r.facing==='upL'?'downLeft':r.facing;
      const s=[wait(DT[r.cv].len-C0-.03),ready,turn(f),play(k)]; if(k==='rxClap') s.push(go(r.x*.8,Math.max(r.y-7,Math.min(r.y,-1)),4.8)); act(S,r,...s); return; }
    const b=(S.pops||[]).filter(o=>o.t0>=S.t-.02&&/^(Broken up|Swatted|Pass breakup)$/.test(o.text)&&o.p&&o.p.side==='d')[0]; if(b&&some(.4)) act(S,b.p,ready,wait(.12),turn('down'),play('dWag')); return; }
  if(kind==='td'){ const w=S.carrier||(S.ball&&S.ball.holder)||S.P.find(p=>p.celeAt!=null||CELS.has(p.state)); flagsOut(S,w); watched(S,w); const c=S.carrier||(S.ball&&S.ball.holder); if(c&&c.side==='o'&&!S.ret&&S.cele!=='highFive'&&c.celeAt==null&&!CELS.has(c.state)) grounded(S,c); }
  if(kind==='to'){ const e=S.fx, h=S.result&&S.result.head; if(h==='Intercepted'&&S.picker) picked(S,S.picker); else if(h==='Strip sack'&&e&&e.a&&e.a.side==='d'&&some(.6)) act(S,e.a,rise(),aside(),show(PARTY.SACK.includes(L.dance)?L.dance:pickOf(PARTY.SACK)),over,proud); down(S); } };
/* he pulled a man up who's got something to show: a couple of steps back out of his way */
PARTY.off=(S,m,c)=>{ if(PARTY.on&&S.aw&&S.aw.dance) act(S,m,aside()); };
/* a pick: now and then the whole secondary runs to the end zone with him (or gathers where he is, if it's a long way off) and poses for the camera; sometimes he does his own thing; often neither */
function picked(S,d){ if(!some(.55)){ if(some(.5)) act(S,d,ready,wait(.1),turn('down'),play(pickOf(['pFlex','tShow']))); return; }
  const m=S.P.filter(p=>p!==d&&p.side===d.side&&/^(CB|S|LB)$/.test(p.pos)&&!p.down&&!LAID.has(p.state)&&D2(p,d)<24).sort((a,b)=>D2(a,d)-D2(b,d)).slice(0,4), far=S.goal+3.4-d.y, run=far<22&&!calm, all=[d,...m].sort((a,b)=>a.x-b.x), n=all.length, w=2.15, cy=run?S.goal+3.4:d.y, lim=SIDE-2-w*n/2,
    /* (12-24) a step or two over, if one of the others is standing where they line up: nobody is in the middle of their picture */
    free=x=>S.P.reduce((m,q)=>q.side===d.side||q.down?m:Math.min(m,Math.hypot(Math.max(0,Math.abs(q.x-x)-w*(n-1)/2)/1.6,(q.y-cy)/(q.y<cy?3.4:1.6))),1), cx=[0,1.6,-1.6,3.2,-3.2,4.8,-4.8].map(o=>clamp(d.x-FCx()+o,-lim,lim)+FCx()).reduce((a,b)=>free(b)>free(a)+.15?b:a), P0=[...POSES,...POSES], o0=Math.floor(rnd()*3); if(calm&&n>1) all.length=1;
  all.forEach((p,i)=>act(S,p,ready,wait(p===d?.05:rnd()*.2),go(cx+(i-(n-1)/2)*w,cy-(p===d?0:.15),8),turn('down'),wait(rnd()*.12),play(p===d?'tShow':P0[o0+i%3]))); }
/* it has gone the other way: the quarterback goes down on a knee, the tight end stands with his hands on his hips; one, both or neither */
function down(S){ const Q=S.QB, te=S.P.find(p=>p.side==='o'&&p.pos==='TE'); if(Q&&some(.6)) act(S,Q,ready,wait(.25+rnd()*.35),turn(toMid(Q)>0?'right':'left'),play('lKnee',{hold:1})); if(te&&some(.6)) act(S,te,ready,wait(.45+rnd()*.5),turn(toMid(te)>0?'downRight':'downLeft'),play('lHips',{hold:1})); }

/* drawn over the men: the front rows get their hands on the man who jumped up to them */
PARTY.over=(ctx,S,toS,s)=>{ if(!PARTY.on||!S.P) return; for(const p of S.P){ if(p.state!=='tWall'||p.cele0==null) continue; const u=S.t-p.cele0; if(u<.3||u>2.5) continue; const [x,y]=toS(p.x,p.y), q=Math.max(1,Math.round(s*1.5)), in_=clamp((u-.3)/.18,0,1)*clamp((2.5-u)/.12,0,1);
    [[-19,-31,-7,-41,0],[18,-33,7,-42,2],[-13,-60,-3,-51,4],[12,-61,3,-50,1],[-20,-45,-6,-37,3],[20,-47,6,-38,5]].forEach(([fx,fy,tx,ty,c],i)=>{ const k=in_*(.8+.2*Math.sin(u*15+i*2.1)), n=6, sk=SKIN[(c*3+i+(p.num||0))%SKIN.length]; for(let j=0;j<=n;j++){ const w=j/n*k, ax=x+(fx+(tx-fx)*w)*s, ay=y+(fy+(ty-fy)*w)*s; ctx.fillStyle='rgba(12,13,16,.85)'; ctx.fillRect(Math.round(ax)-1,Math.round(ay)-1,q+2,q+2); } for(let j=0;j<=n;j++){ const w=j/n*k, ax=x+(fx+(tx-fx)*w)*s, ay=y+(fy+(ty-fy)*w)*s; ctx.fillStyle=j<2?(i%2?'#e0b43a':'#E6E8EB'):sk[1]; ctx.fillRect(Math.round(ax),Math.round(ay),q,q); } }); } };

/* ═══ 6. THE OFFICIAL AND THE FLAGS ═══ both out of the people round the field (v6-cast.js)
   The referee, in his white cap, belongs to the picture and to nothing else: no man, no pass, no tap knows he's there. Where he is comes from the ball and the clock as they
   stand (so a film from before has him too), and what he signals is one small value the film takes with it (S.sig: {k: his pose, t0, f: which way the flags run}). */
const cast=()=>typeof CAST!=='undefined'&&CAST.len?CAST:null, REFT={p:'#ffffff',q:'#15171b',head:1}, POSTT={p:'#ffffff',q:'#15171b'}; let CN=0;
const refMan=()=>CAST.who('ref',REFT,3), postMan=i=>CAST.who('ref',POSTT,i?8:6);
/* one of them on the field; a picture that isn't painted yet is asked for and painted a little later, never several in one go and seldom while a play is on */
/* what an official has to say can't wait for its turn to be painted: those few pictures are done on the spot (one a frame, once a game) */
const SAID=new Set(['td','nogood','first','turn','safety']);
const stood=(ctx,o,k,t,x,y,f,s)=>{ const C=CAST, S=PARTY.S, live=S&&S.phase==='live'; if(live&&!(typeof PACE!=='undefined'&&PACE.on)&&C.left()&&++CN%20===0) C.work(.01);   /* the engine paints ahead for everybody between plays; during a play he does it himself. (12-25) Not in the kick view: a picture there held up the needle */
  return C.put(ctx,o,k,t,x,y,f,s,0,!o.last||SAID.has(k)); };
/* ── the flags ── the home team has scored, and about half the time (nearly always in the playoffs) five of them come running along the back of the end zone with the colours, behind the posts, for as long as
   anybody stays to look. Never on the road, never with less motion asked for, never while he's up in the front row there. */
let FA=null, FT=null; const hex=c=>/^#[0-9a-f]{6}$/i.test(String(c||''));
const flagMen=(S,hc)=>{ const im=S.home&&S.home.img, ok=im&&im.complete&&im.naturalWidth?im.src:'', key=hc+ok; if(FT&&FT.key===key) return FT.a; const main=k=>k&&[k.jersey[1],k.helmet&&k.helmet[1],k.pants&&k.pants[1],k.sock&&k.sock[1],k.num], hk=(S.home&&S.home.k)||'o', K=typeof KIT!=='undefined'?[KIT[hk],KIT[hk==='o'?'d':'o']].map(main).find(a=>a&&a.includes(hc)):null, q=(K||[]).find(c=>hex(c)&&distC(c,hc)>90)||'#f4f6f2';
  const cr=ok?CAST.crest(im):null, a=[0,1,2].map(i=>{ const o=CAST.who('flag',{p:hc,q},[4,9,14][i]); o.crest=cr; return o; }); FT={key,a}; return a; };
let FN=''; PARTY.flags=(ctx,S,toS,s,o)=>{ const g=S.sig;
  if(PARTY.on&&cast()&&!calm&&S.phase==='pre'&&hex(o.hc)&&FN!==o.hc){ FN=o.hc; flagMen(S,o.hc).forEach(m=>CAST.need(m,'runFlag',['right'])); }   /* their run is painted ahead, once a game, between plays */
  if(!PARTY.on||!cast()||!g||!g.f||g.k!=='td'||calm||S.phase!=='done'){ FA=null; return; } const u=S.t-g.t0-.3, fc=FCx(); if(u<0||u>30||!hex(o.hc)) return;
  if(!FA||FA.t0!==g.t0){ const d=g.f>0?1:-1, a=S.cam.x-d*(o.half+1.2), b=fc+d*(SIDE-1.5); FA={t0:g.t0,d,a,L:Math.max(8,Math.abs(b-a))}; } const men=flagMen(S,o.hc);
  for(let i=4;i>=0;i--){ const q=u*8.4-i*4.3; if(q<0||q>FA.L*2) continue; const back=q>FA.L, d=back?-FA.d:FA.d, [x,y]=toS(FA.a+FA.d*(back?2*FA.L-q:q),o.el+(back?2.0:2.7)); if(x<-60*s||x>o.w+60*s||y<-20||y>o.h+90*s) continue; stood(ctx,men[i%3],'runFlag',u+i*.23,x,y,d>0?'right':'left',s); } };
/* ── where he is ── behind the quarterback and off to his right while a play is called and run, a jog after the ball once it's past the line and never nearer to it than nine yards; then
   up to the spot, to whichever side of it has room, for what he has to say. Kept in yards of the field itself, so he walks on with the game from one down to the next. A step away from
   anybody who comes at him. He's never waited for: a play that starts again before he's done finds him on his way back. */
let O=null;
const turnTo=(f,to)=>{ const a=tix(f), d=(tix(to)-a+8)%8; return d?TURN[(a+(d<=4?1:7))%8]:f; };
/* a film that doesn't say (one from before, or a drive made up for the other team): he goes by what he sees, as the play ends */
const seen=(S,ob)=>{ if(S.phase!=='done'||S.ret) return O.sn=null; if(!O.sn){ const B=S.ball||{}, h=B.holder; O.sn={k:h&&h.side==='o'&&h.y>=S.goal-.3?'td':h&&h.side==='d'?'turn':!h&&(S.loose||S.landed)?'nogood':h&&S.togo>0&&h.y>=S.togo?'first':null,t0:S.t}; } return O.sn.k?O.sn:null; };
/* HV: the height of the field above the play cards, which the camera goes by. After a play the cards are away and all of H can be seen */
function refMove(S,K,H,now,s,HV){ const MH=46*s/K, yd=S.yd||0, fc=FCx(), rest=S.phase==='pre'||S.phase==='regroup'||S.phase==='motion', done=S.phase==='done', B=S.ball||{}, pt=!!(S.ret&&S.ret.kind==='mypunt'), ret=S.ret&&S.ret.kind!=='onside'&&!pt?S.ret:null;
  const ob=(ret&&ret.R)||B.holder||(S.loose&&(S.loose.to||S.loose))||(B.air&&B.air.to)||S.landed||S.QB||{x:0,y:0}, qy=S.QB?S.QB.y:-5, home=pt?[8.6,-14.2]:ret?[ob.x+6,ob.y-11]:[7.4,Math.max(Math.min(-9.9,qy-4.9),-yd-12)], vb=S.cam.y-(H-.71*HV)/K;
  if(!O||(O.P!==S.P&&(!rest||Math.hypot(O.x+fc-home[0],O.y-yd-home[1])>32))) O={x:home[0]-fc,y:home[1]+yd,vx:0,vy:0,ph:0,f:'up',t:S.t,w:now,ft:0};
  const dt=rest?clamp((now-O.w)/1000,0,.05):clamp(S.t-O.t,0,.1); O.P=S.P; O.t=S.t; O.w=now; if(!done){ O.sg=null; O.at=null; O.sd=0; O.key=null; }
  let x=O.x+fc, y=O.y-yd, tx=home[0], ty=home[1], top=5.4;
  /* the ball is dead: to the nearest place by it where nobody stands over him */
  if(done){ if(O.at&&!O.sg&&Math.hypot(ob.x-O.at.x,(ob.y-O.at.y)/1.5)<3) O.at=null;   /* a man sliding his way: another spot */
    if(!O.at){ const sp={x:clamp(ob.x,fc-SIDE,fc+SIDE),y:ob.y>=S.goal-.5?S.goal+2.6:ob.y}; let best=-9; for(const sd of [1,-1]) for(const w of [4.8,7,9.5]) for(const h of [3.4,1.2,5.4]){ const a=sp.x+sd*w, b=sp.y-h; if(Math.abs(a-fc)>SIDE+1) continue; let m=2.2; for(const q of S.P) m=Math.min(m,q.down?Math.hypot((q.x-a)/3,(q.y-b)/1.8):Math.hypot((q.x-a)/1.8,(q.y-b)/3.6)); m+=(sd*(fc-sp.x)>0?.12:0)-(w-4.8)*.09-Math.abs(h-3.4)*.06-Math.hypot(a-x,b-y)*.02; if(m>best){ best=m; O.at={x:a,y:b,sd}; } } if(!O.at) O.at={x,y,sd:1}; }
    if(y<vb-MH) y=vb-MH; tx=O.at.x; ty=O.sd?O.at.y:Math.max(O.at.y,vb+3.4);   /* the picture may have gone on with the man who scored: he comes up into it to say it, and only then stays put */
    top=Math.hypot(tx-x,ty-y)>7?8.2:7.2; }
  else if(!rest&&!pt&&ob.y>.5&&(B.holder!==S.QB||ob.y>1)){ const sd=ob.x-fc>7?-1:1; tx=clamp(ob.x+sd*6,fc-SIDE+2,fc+SIDE-2); ty=Math.max(home[1],ob.y-9.5); top=6.6; }
  else if(!rest&&!ret&&S.QB&&B.holder===S.QB) tx=clamp(S.QB.x*.5+7.4,fc-SIDE+1,fc+SIDE-1);
  if(!rest&&!pt&&y<vb-MH) y=vb-MH;   /* he can't be seen down there: he comes in from the bottom of the picture, never from half a field away */
  let ux=0, uy=0; if(!O.sg) for(const q of S.P){ if(q.down) continue; const a=(x-q.x)/1.7, b=(y-q.y)/2.2, d=Math.hypot(a,b)||.1; if(d<1){ ux+=a/d*(1-d)*7; uy+=b/d*(1-d)*7; } }
  const dx=tx-x, dy=ty-y, d=Math.hypot(dx,dy), stop=O.sg||(d<(rest?.25:.7)&&!ux&&!uy), w=stop?0:Math.min(top,1+d*2.2), k=Math.min(1,dt*(stop?11:5)); O.vx+=((stop?0:dx/(d||1)*w)+ux-O.vx)*k; O.vy+=((stop?0:dy/(d||1)*w)+uy-O.vy)*k; x+=O.vx*dt; y+=O.vy*dt;
  const v=Math.hypot(O.vx,O.vy); O.ph=(O.ph+v*dt/3.1)%1; O.mv=v>.7; O.bk=O.mv&&!done&&!rest&&O.vy<-.2&&v<3.4;
  /* what he has to say, once he can be seen saying it */
  const g=S.sig===undefined?seen(S,ob):S.sig; if(done&&g&&CAST.len(g.k)&&O.key!==g.k+g.t0){ const u=S.t-g.t0; if(u<0||u>5) O.key=g.k+g.t0; else { const up=S.cele==='tWall'&&g.k==='td', hid=S.P.some(q=>!q.down&&Math.abs(q.x-x)<1.5&&q.y<y&&y-q.y<3.4);   /* on his way there he says it as soon as nobody stands in front of him; with a man on his way into the stand, once he has caught the picture up */
    if(u>(g.k==='td'?.12:.22)&&y>vb+1.7&&(d<1.4||(up?u>3.4:u>(g.k==='td'?.35:.6)&&(!hid||u>1.5)))){ O.key=g.k+g.t0; O.sd=1; O.sg={k:g.k,t:S.t}; } } }
  if(O.sg&&S.t-O.sg.t>CAST.len(O.sg.k)){ O.sg=null; if(O.at){ O.at.x=x; O.at.y=y; } }   /* said: he stays where he said it */
  const sk=O.sg&&O.sg.k, f=sk==='first'||sk==='turn'?(sk==='first'?'up':'down')+(O.at&&O.at.sd<0?'Left':'Right'):sk?'down':O.mv?(O.bk?'up':faceOf(O.vx,O.vy,O.f)):done||(!rest&&ob.y>1)?faceOf(ob.x-x,ob.y-y,O.f):'up';
  O.ft+=dt; if(O.f!==f&&O.ft>.04){ O.f=turnTo(O.f,f); O.ft=0; }
  O.x=x-fc; O.y=y+yd; return [x,y]; }
PARTY.under=(ctx,S,toS,s,K,H,HV)=>{ if(!PARTY.on||PARTY.noRef||!cast()||S.drill||!S.P||!S.P.length||!S.cam){ O=null; return null; } if(S.phase==='pre') PARTY.posts(); const now=performance.now(), [x,y]=refMove(S,K,H,now,s,HV||H), q=toS(x,y); if(q[1]<-8||q[1]>H+40*s||!isFinite(q[0])) return null;
  let k='stand', t=now/1000; if(O.sg){ k=O.sg.k; t=S.t-O.sg.t; } else if(O.mv){ k='jog'; t=(O.bk?1-O.ph:O.ph)*CAST.len('jog'); }
  /* (12-24) once the play is over he stands among them like anybody else: a man nearer to us covers him, and he covers the line he has come up behind. While it's on he stays under everybody */
  const put=()=>stood(ctx,refMan(),k,t,q[0],q[1],O.f,s); if(S.phase==='done') return {x,y,xt:put}; put(); };
/* the two under the posts, in black caps: arms up for good, waved off for no good */
/* (12-24) both their answers are painted before anybody kicks: between plays from the first snap of a game on, and at the front of the line once the meter is up. They used to be painted as the ball went through */
let PG=null; PARTY.posts=now=>{ if(!PARTY.on||!cast()) return; const ask=()=>['stand','td','nogood'].forEach(k=>[0,1].forEach(i=>CAST.need(postMan(i),k,['down']))); if(now) CAST.first(ask); else if(PG!==CAST){ PG=CAST; ask(); } };
let RG={m:null,t:0}; PARTY.ref=(ctx,x,y,s,mode,i)=>{ if(!PARTY.on||!cast()) return false; const now=performance.now()/1000; if(RG.m!==mode) RG={m:mode,t:now}; const u=now-RG.t; if(mode==='good') stood(ctx,postMan(i),'td',Math.min(u,.42),x,y,'down',s); else if(mode==='no') stood(ctx,postMan(i),'nogood',u<.3?u:u<2.7?.3+(u-.3)%.68:u-2.04,x,y,'down',s); else stood(ctx,postMan(i),'stand',now+i*.9,x,y,'down',s); return true; };
/* what he says about the way it ended; plenty of plays end with nothing */
const sigOf=(S,kind)=>{ const M=typeof MATCH!=='undefined'&&MATCH&&MATCH.M, R=S.result||{}; return kind==='td'?'td':M&&M.conv?'nogood':S.ret?null:kind==='inc'?'nogood':kind==='safety'?'safety':kind==='to'?'turn':kind==='gain'&&S.togo>0&&R.yards>=S.togo?'first':null; };
const say=(S,k)=>{ S.sig=k?{k,t0:S.t}:null; };
/* now and then one or two of his own who are near and on their feet throw their arms up where they stand (nobody runs over); now and then a man he beat puts his hands on his hips */
const watched=(S,c)=>{ if(!c||S.ret) return; if(some(.5)) mates(S,c,17).filter(p=>/^(stance|run|block)$/.test(p.state)).slice(0,rnd()<.4?1:2).forEach(m=>act(S,m,ready,wait(.12+rnd()*.5),play('mUp')));
  if(some(.4)){ const d=S.P.filter(p=>p.side!==c.side&&!busy(S,p)&&!p.awm&&D2(p,c)<13&&D2(p,c)>1.6).sort((a,b)=>D2(a,c)-D2(b,c))[0]; if(d) act(S,d,ready,wait(.4+rnd()*.4),turn(toMid(d)>0?'downRight':'downLeft'),play('lHips',{hold:1})); } };
/* a home touchdown sometimes brings the flags out, from the side of the field he's nearer */
const flagsOut=(S,c)=>{ const L=G.LAB, M=typeof MATCH!=='undefined'&&MATCH&&MATCH.M; if(!c||!S.sig||calm||(M&&M.conv)||!homeMan(S,c)||S.cele==='tWall'||c.state==='tWall') return; if(L&&L.flags!=null?L.flags:rnd()<(S.home&&S.home.event?.85:.5)) S.sig.f=c.x<FCx()?1:-1; };
/* painted ahead, one at a time: the everyday throws and the everyday catch with the runs, before the tackles; the rest, the official and the flags after everything a play needs */
if(G.PAINTX&&PAINTX.WARM){ const W=PAINTX.WARM, put=(vs,sts)=>{ const a=[]; for(const v of vs) for(const st of sts) for(let i=0;i<S3[st].frames().length;i++) a.push([v,st,i]); return a; }, at=W.findIndex(w=>w&&w[1]==='dive');
  W.splice(at<0?W.length:at,0,...put(['back','qback'],['thLoad','thSet','thFlick']),...put(['side','back','qback'],['cHands']));
  W.push(...put(['back','qback'],['thHeave','thSide','thJump']),...put(['qback'],['thRun','thCross']),...put(['side','back','qback'],['cBody','cHigh','cLow','cBack','cReach']),...put(['front','qfront','side'],['aProud','aProudB']),...put(['front','qfront'],['mUp'])); }
const SIGNS=[[refMan,'jog',['up','upRight','right','downRight','down']],[refMan,'stand',['up','down']],[refMan,'td',['down']],[refMan,'nogood',['down']],[refMan,'first',['upRight']],[refMan,'turn',['downRight']],[()=>postMan(0),'td',['down']],[()=>postMan(1),'td',['down']],[()=>postMan(0),'nogood',['down']],[()=>postMan(1),'nogood',['down']]];
if(G.PAINTX) PAINTX.people=()=>{ if(cast()) CAST.first(()=>SIGNS.forEach(([who,k,F])=>CAST.need(who(),k,F))); };   /* (12-27) the gate asks for them first thing behind the matchup card: nobody waits for an official's arms */
if(G.PAINTX&&PAINTX.WARM&&cast()) for(const [who,k,F] of SIGNS){
  const n=CAST._frames(k).F.length*F.length; PAINTX.WARM.push(()=>CAST.need(who(),k,F)); for(let i=0;i<n;i++) PAINTX.WARM.push(()=>CAST.work(.01)); }

/* ═══ WIRING ═══ each man asks here first; null is the old drawing */
const oldPF=G.paintedFrame, oldPB=G.paintedBall, oldHP=G.handPoint;
const mine=(p,t,fx)=>{ const V=p._pv||(p._pv={}); V.seen=t; V.fall=V.up=V.tuck=V.k=V.stood=null; if(fx&&(p===fx.a||p===fx.b)) V.sc=fx; };
const OFFEET=new Set(['run','stance','throw','block']);
function throwing(p,st,face,t,lift){
  if(p.load0!=null&&p.state!=='throw'&&(st==='throw'||st==='stance'||st==='run')&&t-p.load0<30){ const u=t-p.load0, q=LOAD; return ['thLoad',q.at(u<.6?u:.18+(u-.18)%.56),p.tf||face,lift]; }
  if(!p.tv||p.throw0==null||!OFFEET.has(st)) return null; const q=TH[p.tv]; if(!q) return null;
  const u=t-p.throw0, iv=p.throwIv||.1; if(u<0) return null;
  if(u>iv+q.len-W) return PARTY.S&&PARTY.S.phase==='live'&&((st==='stance'&&p.state==='stance')||(p.state==='run'&&Math.hypot(p.vx||0,p.vy||0)<1))?['thSet',TH.thSet.frames.length-1,p.tf||face,0]:null;   /* it's gone: he stands and watches it */
  { const V=p._pv||(p._pv={}); if(p.state!=='throw'&&Math.hypot(p.vx||0,p.vy||0)>(p.tv==='thRun'||p.tv==='thCross'?9:2.2)){ if(V.run0==null) V.run0=t; if(t-V.run0>.09) V.ran=p.throw0; } else V.run0=null; if(V.ran===p.throw0) return null; }   /* off and running already (a bump isn't) */
  const x=u<iv?(p.tp?.04+(u/iv)*(W-.041):(u/iv)*(W-.001)):W+u-iv;
  return [p.tv,q.at(x),p.tf||face,p.tv==='thJump'?lift:0]; }
const OPEN=new Set(['run','stance','block','catch','catchLow','reach','basket','backShoulder','cradle','juggle','leap','oneHand']);
function catching(p,st,t,lift,holder){ const S=PARTY.S, air=S&&S.ball&&S.ball.air, V=p._pv||(p._pv={}); if(!OPEN.has(p.state)){ V.cx=p.cv0; return null; }
  if(air&&p.cp&&p===S.tgt&&!p.down&&p.state!=='leap'&&p.state!=='block'){ const u=C0-(air.t0+air.dur-t); if(u>0&&u<C0+.05) return [p.cp+(p.cs?'S':''),Math.min(4,CT[p.cp].at(u)),p.facing,lift]; }
  if(p.state==='leap'&&(!p.cv||p.cv0!==p.leap0)&&p.leap0!=null&&p.side==='o'&&t-p.leap0<.6) return ['cHigh',CT.cHigh.at(t-p.leap0),p.facing,lift];
  if(!p.cv||p.cv0==null||V.cx===p.cv0) return null; const u=t-p.cv0; if(u<0) return null;
  if(p.cv==='oneHandX'){ const q=FL.SEQ.oneHandX.s; return u+.1<q.len?['oneHandX',q.at(u+.1),p.facing,lift]:null; }
  if(p.cv==='cHigh') return u<CT.cHigh.len?[holder?'cHighB':'cHigh',CT.cHigh.at(Math.max(u,.06)),p.facing,lift]:null;
  const q=CT[p.cv]||DT[p.cv]; return q&&u+C0<q.len?[p.cv,Math.max(5,q.at(u+C0)),p.facing,lift]:null; }
/* a show, from the moment he began it (pv: his film knows about these; an older one draws the old way) */
const arc=(c,u)=>{ if(c.hang){ const [a,b,d,e,h]=c.hang; return u<a||u>e?0:u<b?h*Math.sin((u-a)/(b-a)*Math.PI/2):u<d?h:h*(1-((u-d)/(e-d))**2); } let y=0; if(c.lift) for(const [a,b,h] of c.lift) if(u>a&&u<b) y=h*Math.sin(Math.PI*(u-a)/(b-a)); return y; };
function acting(p,st,fr,face,t,holder,fx){ if(p.state==='run'&&st==='run'&&!p.down){ if(p.py0!=null&&t>=p.py0) return ['tPylon',CQ.tPylon.at(t-p.py0),FACING.tPylon(p),0]; if(p.hs!=null) return ['tHigh',Math.floor(((((p.ph||0)%8)+8)%8)/8*16)%16,face,0]; return null; }
  if(p.pr&&p.state==='stance'&&st==='stance'&&!p.down) return [holder?'aProudB':'aProud',prd(t-(p.cele0||0)),face==='up'?'down':face,0];
  if(!p.pv||p.cele0==null) return null; const k=CREAL[p.state]||p.state, q=CQ[k]; let u=t-p.cele0; if(!q) return null; if(p.jn&&u>=.5) u+=p.jn*.62; if(u<0) return null; const c=CEL[k];
  return [k,Math.min(q.frames.length-1,q.at(u)),face,c?arc(c,u):0]; }
G.paintedFrame=function(p,st,fr,face,t,lift,holder,fx){
  if(holder&&p.ballAt&&PARTY.S&&p.ballOf===PARTY.S.result) holder=false;   /* it's on the grass where he put it */
  if(PARTY.on){ const free=!p.fxd&&!p.seqd, q=acting(p,st,fr,face,t,holder,fx)||(!free?null:throwing(p,st,face,t,lift)||((p.cv||p.cp||p.state==='leap')&&!p.awm?catching(p,st,t,lift,holder):null)); if(q){ mine(p,t,fx); return q; } }
  return oldPF(p,st,fr,face,t,lift,holder,fx); };
G.paintedBall=function(state,f){ if(state==='thLoad'||state==='aProudB'||CT[state]&&f>=5||state==='cHighB') return true; if(CQ[state]) return !!(CQ[state].frames[f]&&CQ[state].frames[f].ball); return oldPB(state,f); };
})(window);
