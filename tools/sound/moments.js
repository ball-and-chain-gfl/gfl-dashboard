/* WHOLE MOMENTS, the way a phone plays them, put into sound files so they can be listened to away from the game.
     T=170 node tools/look.mjs tools/sound/moments.js <out-prefix> index > moments.json     then     python tools/sound/moments.py moments.json <folder>
   Every line is [second, sound, ...how], the same calls the game makes while it watches a play. */
const out={}; await until(()=>typeof SND!=='undefined'&&typeof GAME!=='undefined'&&GAME); SND.set(true); await until(()=>{ const [a,b]=SND._state().files.split('/'); return a===b||SND._state().bad.length; },40000);
const run=(from,to,sp)=>{ const L=[]; for(let t=from;t<to;t+=sp) L.push([t,'step',.11]); return L; }, up=(from,to,a,b)=>{ const L=[]; for(let t=from;t<to;t+=.2) L.push([t,'hold','roar',a+(b-a)*(t-from)/(to-from),.4]); L.push([to,'hold','roar',0,.6]); return L; }, wall=(from,to)=>{ const L=[]; for(let t=from;t<to;t+=.25) L.push([t,'hold','wall',Math.min(.8,.12+.7*(t-from)/4),.7]); return L; };
const DEF=SND._levels.defense, SONG='Buff Tuna', S=(...a)=>a.flat().sort((x,y)=>x[0]-y[0]), one=(...a)=>[a];
const J={
 '01-touchdown-at-home':[S(one(0,'hike'),one(0,'hut'),one(1.1,'whoosh',.6),one(1.9,'catch',.6),run(2.1,5.2,.29),up(2.5,5.2,.42,1),one(5.2,'cheer',1),one(5.35,'whistle',true),one(5.65,'horn'),one(6.9,'song',SONG,6,.9)),17],
 '02-touchdown-in-their-house':[S(one(0,'hike'),run(.5,3.2,.29),one(1.5,'oh',.5),one(3.2,'groan',.85),one(3.2,'pocket',1),one(3.35,'whistle',true),one(4.3,'song',SONG,6,.5),one(5.5,'boo',.7)),14],
 '03-third-down-in-their-house':[S(one(0,'clip','defense1',DEF),one(2.4,'clip','defense1',DEF),wall(.4,5.6),one(5.6,'hike'),one(5.6,'hut'),one(6.4,'hold','wall',0,.75),one(6.9,'whoosh',.5),one(7.5,'slap'),one(7.5,'cheer',.76),one(8,'drop'),one(8.3,'whistle')),11.5],
 '04-first-down':[S(one(0,'hike'),run(.7,2.6,.29),one(2.6,'hit',.7),one(2.6,'grab',.5),one(2.6,'cheer',.6),one(3.05,'grass',.7),one(3.2,'whistle')),6.5],
 '05-deep-ball-caught':[S(one(0,'hike'),one(1.6,'whoosh',.9),one(1.6,'ooh',1.8),one(3.4,'catch',.9),one(3.4,'cheer',.66),run(3.6,5,.29),one(5,'hit',.75),one(5,'grab',.5),one(5.02,'cheer',.92),one(5.45,'grass',.8),one(5.6,'whistle')),10],
 '06-deep-ball-knocked-down':[S(one(0,'hike'),one(1.6,'whoosh',.9),one(1.6,'ooh',1.7),one(3.3,'slap'),one(3.3,'groan',.55),one(3.8,'drop'),one(4,'whistle')),6.5],
 '07-big-hit':[S(one(0,'hike'),run(.6,1.8,.29),one(1.8,'hit',1),one(1.85,'oh',1),one(2.25,'grass',1),one(2.4,'whistle')),4.5],
 '08-run-over':[S(one(0,'hike'),run(.6,1.9,.29),one(1.9,'truck',.9),one(1.9,'oh',.6),one(1.9,'cheer',.4),one(2.25,'grass',.7),run(2.5,3.4,.29),one(3.4,'hit',.6),one(3.4,'grab',.5),one(3.4,'cheer',.6),one(3.9,'grass',.7),one(4,'whistle')),7],
 '09-intercepted-at-home':[S(one(0,'hike'),one(1.5,'whoosh',.6),one(2.4,'catch',.8),one(2.4,'groan',.92),one(4,'hit',.6),one(4.4,'grass',.6),one(4.6,'whistle')),7],
 '10-field-goal-at-home':[S(one(0,'kick'),one(0,'ooh',1.9,.9),one(1.35,'whistle'),one(1.35,'cheer',.74)),7],
 '11-coming-out-at-night':[S(one(0,'enter',true,SONG,1.35),one(1.35,'enter',true,SONG)),11.5],
 '12-coming-out-in-their-house':[S(one(0,'enter',false,SONG)),5],
 '13-halftime':[S(one(0,'drums',SONG,3.1,.8),one(3.15,'song',SONG,8,.8)),17],
 '14-everyday-carry':[S(one(0,'hike'),one(0,'hut'),run(.7,2,.29),one(2,'hit',.62),one(2,'grab',.5),one(2.45,'grass',.62),one(2.6,'whistle')),4.5] };
const only=(location.search.match(/only=([^&]+)/)||[])[1]; out.rate=22050; out.m={};
for(const [n,[L,sec]] of Object.entries(J)){ if(only&&!n.includes(only)) continue; const b=await SND._render(L.map(([w,...q])=>[w+.6,...q]),sec+.6), a=b.getChannelData(0), r=b.getChannelData(1), i0=Math.round(.5*44100), N=(b.length-i0)>>1, I=new Int16Array(N*2); let pk=0;
  for(let i=0;i<N;i++) for(let c=0;c<2;c++){ const d=c?r:a, k=i0+i*2, v=(d[k]+d[k+1])/2; pk=Math.max(pk,Math.abs(d[k])); I[i*2+c]=Math.max(-32767,Math.min(32767,v*32767)); }
  const u=new Uint8Array(I.buffer); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); out.m[n]={peak:+pk.toFixed(2),b:btoa(s)}; }
return out;
