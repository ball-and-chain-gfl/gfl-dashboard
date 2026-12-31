/* ═══ THE SOUND (12-23) ═══
   The crowd is real (12-25, Bryan: no more voices made by a computer): short cuts of five free recordings (tools/sound/real.py says which). The
   field, the claps and the whistles in the stands are baked ahead of time (tools/sound/): pads, helmets, grass, gloves, a whistle with a pea in it.
   They lie on a few small files in snd/ (about 400 KB together) that come in after the first tap, one at a time and never while a play is
   on. Until a file is here, and if it never comes, the older sounds made in code stand in for it.
   It WATCHES the field (SND.watch, once a frame) instead of being called from every play, so a replay sounds the way the play did. The
   first tap on the page starts it (phones allow no sound before one), it plays under whatever music is already on, and an iPhone's silent
   switch mutes it, unless you turned it on with the speaker button yourself: whoever asks for it gets it (12-24, Bryan: "The sound does not
   work for me"). The same button turns it off for good on that phone. Android phones also buzz on contact; iPhones cannot.
   NOTHING PLAYS ALL THE TIME (Bryan 12-23: "the constant wind isnt great"). Every sound answers something that happened; between plays the
   place is nearly silent. The packs, the buttons and the fight songs are still made in code. */
const SND=(()=>{
  /* where each clip lies on its file: name : start : length, in thousandths of a second from the tick the file begins with, and :1 if it can
     go round and round. tools/sound/real.py writes this list (make.py only the field's line); the letters after the ? change with the file, so a new list never cuts an old copy */
  const CUTS=/*CUTS*/{
    'field.mp3?070ad5':'thud1:170:210 pad1:440:70 thud2:570:210 pad2:840:70 thud3:970:210 pad3:1240:70 thud4:1370:210 pad4:1640:70 gear1:1770:180 oof1:2010:200 gear2:2270:180 oof2:2510:204 gear3:2774:180 oof3:3014:194 clack1:3268:70 clack2:3398:70 fall1:3528:340 fall2:3928:360 fall3:4348:320 slide:4728:560 stiff1:5348:210 stiff2:5618:210 grab1:5888:130 grab2:6078:130 soft1:6268:120 soft2:6448:120 smack1:6628:120 smack2:6808:120 swat1:6988:160 swat2:7208:160 foot1:7428:240 foot2:7728:240 step1:8028:85 step2:8173:85 step3:8318:85 line1:8463:500 line2:9023:500 hut1:9583:200 hut2:9843:410 hut3:10313:190 set:10563:250 whistle1:10873:360 whistle2:11293:300 whistle3:11653:780',
    'cheers.m4a?a3f3fc':'cheer1:170:2700 cheer2:2930:2700 cheer3:5690:2700 claps1:8450:3000',
    'groans.m4a?48ada9':'aww1:170:2400 aww2:2630:2400 ohh1:5090:1600 ohh2:6750:1600',
    'roar.m4a?bce7fa':'roar:240:5600:1',
    'touchdown.m4a?3ef166':'td1:170:6600 td2:6830:6600',
    'big.m4a?7d5bcf':'big1:170:4100 big2:4330:4100',
    'air.m4a?1f93fa':'ooh1:170:4600 ooh2:4830:4600 boo:9490:3200',
    'wall.m4a?4014eb':'wall:240:5700:1',
    'near.mp3?2cc7c6':'pipe1:170:978 pipe2:1208:861 pipe3:2129:940',
    'quiet.m4a?fde290':'murmur1:170:4200 murmur2:4430:4200',
    'pads.mp3?c8430e':'real1:170:260 real2:490:260 real3:810:260 real4:1130:260 real5:1450:260' }/*END CUTS*/;
  const AC=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext), KEY='gfl-snd', cl=(v,a,b)=>Math.max(a,Math.min(b,v)), db=x=>Math.pow(10,x/20);
  /* its own dice: the sound never touches the ones the game rolls */
  let sd=(Date.now()^0x5bd1e995)>>>0||1; const R=()=>{ sd^=sd<<13; sd^=sd>>>17; sd^=sd<<5; return (sd>>>0)/4294967296; }, rnd=(a,b)=>a+R()*(b-a);
  let on=true, asked=false; try{ const k=localStorage.getItem(KEY); on=k!=='0'; asked=k==='1'; }catch(e){}   /* asked: turned on by hand */
  let ac=null, main=null, fxB=null, crB=null, crM=null, wx=null, muB=null, far=null, white=null, song=null, SH=0, last=0, LOG=null;
  const log=(...a)=>{ if(LOG) LOG.push([ac?+(ac.currentTime+SH).toFixed(2):0,...a.map(x=>typeof x==='number'?+x.toFixed(2):x)]); };
  /* ── starting it ── */
  const session=()=>{ try{ if(navigator.audioSession) navigator.audioSession.type=asked?'playback':'ambient'; }catch(e){} };
  /* (12-24) after a call, an alarm or a while in the background a phone can leave the sound dead: not running, or "running" with its clock standing
     still. A tap that finds it so, when an earlier one has already asked for it back, starts a new one; the files are kept */
  let tried=0, clk=-1, still=0; const dead=()=>!!tried&&performance.now()-tried>700&&(ac.state!=='running'||still>2);
  function drop(){ const a=ac; ac=null; V.length=0; for(const n in H) delete H[n]; song=null; PW=null; tried=0; clk=-1; still=0; try{ a.close().catch(()=>{}); }catch(e){} }
  function start(){ if(!AC||!on) return; if(ac&&dead()) drop(); if(!ac){ session();
      try{ ac=new AC({latencyHint:'interactive'}); }catch(e){ return; } wire(); setTimeout(load,900); } else load();
    if((ac.state!=='running'||still>2)&&!tried) tried=performance.now(); if(ac.state!=='running'&&ac.resume) ac.resume().catch(()=>{}); }
  /* everything runs into one gate that keeps it from ever clipping. The hits go straight to it, so their snap comes through whole; the stands and
     the music are held together first, the way a microphone in a stadium does it. The crowd passes through the weather, and through how much
     stadium this screen has. far: the other stand throws a whistle, a bark or the band back a third of a second later */
  function wire(){ const press=(th,kn,ra,at,re,to)=>{ const c=ac.createDynamicsCompressor(); c.threshold.value=th; c.knee.value=kn; c.ratio.value=ra; c.attack.value=at; c.release.value=re; c.connect(to); return c; };
    main=gain(1,press(-3,0,20,.001,.09,ac.destination)); const pit=press(-18,12,2,.02,.3,main); fxB=gain(1,main); muB=gain(.5,pit); crM=gain(want,pit); wx=ac.createBiquadFilter(); wx.type='lowpass'; wx.frequency.value=wet?5200:18000; wx.connect(crM); crB=gain(1,wx);
    far=gain(1); const d=ac.createDelay(.6), f=ac.createBiquadFilter(), g=gain(.16,main); d.delayTime.value=.31; f.type='lowpass'; f.frequency.value=2300; far.connect(d); d.connect(f); f.connect(g); white=noiseBuf(ac,2); }
  const gain=(v,to)=>{ const g=ac.createGain(); g.gain.value=v; if(to) g.connect(to); return g; };
  function noiseBuf(c,s){ const b=c.createBuffer(1,Math.round(c.sampleRate*s),c.sampleRate), d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=R()*2-1; return b; }
  if(AC){ const go=()=>{ if(on) start(); }; ['pointerdown','touchend','click','keydown'].forEach(t=>addEventListener(t,go,{capture:true,passive:true}));
    document.addEventListener('visibilitychange',()=>{ if(!ac) return; if(document.hidden) ac.suspend().catch(()=>{}); else if(on&&!away) ac.resume().catch(()=>{}); }); }
  /* (12-24) the app keeps this page alive behind its other tabs: out of sight, it is quiet, and a song does not play on over the standings */
  const seen=()=>{ try{ const f=window.frameElement; return !f||f.getClientRects().length>0; }catch(e){ return true; } }; let away=false;
  if(AC) setInterval(()=>{ if(!ac) return; const s=seen(); if(ac.state==='running'){ if(ac.currentTime===clk) still++; else { still=0; tried=0; } clk=ac.currentTime; } if(!s&&!away){ away=true; if(song){ try{ song.g.disconnect(); }catch(e){} song=null; } ac.suspend().catch(()=>{}); } else if(s&&away){ away=false; if(on&&!document.hidden) ac.resume().catch(()=>{}); } },400);
  const T=()=>ac.currentTime+SH, live=()=>!!(on&&ac&&ac.state==='running');

  /* ── THE FILES ── */
  const PART={}, FILES=Object.keys(CUTS), BUF={}, BAD={}; let going=false, playing=-1e9;
  for(const f of FILES) for(const c of CUTS[f].split(' ')){ const [n,at,d,l]=c.split(':'); PART[n]={f,at:at/1000,d:d/1000,loop:!!l}; }
  const DIR=(typeof document!=='undefined'&&document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')+'snd/';
  const unpack=b=>new Promise((y,n)=>{ const p=ac.decodeAudioData(b,y,n); if(p&&p.catch) p.catch(n); });
  /* every browser puts a different bit of silence in front of a file when it unpacks it: the tick says where the clips really start */
  function tickAt(b){ const d=b.getChannelData(0), n=Math.min(d.length,Math.round(b.sampleRate*.2)); let m=0, i=0; for(let k=0;k<n;k++) m=Math.max(m,Math.abs(d[k])); while(i<n-1&&Math.abs(d[i])<m*.5) i++; return i/b.sampleRate; }
  /* one at a time, the field first, never while a play is on. Three tries each; what will not come is done without */
  function load(){ if(going||!on||!ac||typeof fetch==='undefined') return; const f=FILES.find(k=>!BUF[k]&&!(BAD[k]>2)); if(!f) return; going=true; const again=s=>setTimeout(()=>{ going=false; load(); },s);
    if(performance.now()-playing<400) return again(500);
    fetch(DIR+f).then(r=>{ if(!r.ok) throw r.status; return r.arrayBuffer(); }).then(unpack).then(b=>{ BUF[f]={b,t0:tickAt(b)}; again(80); }).catch(()=>{ BAD[f]=(BAD[f]||0)+1; if(BAD[f]>2) bake(); again(1200*BAD[f]); }); }
  /* one clip. v how loud, r how fast (and high), p left to right, w seconds from now, lp the highs taken off above this, from where in it to
     start, far how much of it comes back off the other stand, to where it goes */
  function clip(n,o){ const p=PART[n], b=p&&BUF[p.f]; if(!b) return null; const t=T()+(o.w||0), r=o.r||1, s=ac.createBufferSource(), g=gain(o.v==null?1:o.v); let x=s; s.buffer=b.b; s.playbackRate.value=r;
    if(o.lp){ const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=o.lp; x.connect(f); x=f; } x.connect(g); x=g;
    if(o.p&&ac.createStereoPanner){ const q=ac.createStereoPanner(); q.pan.value=cl(o.p,-1,1); x.connect(q); x=q; } x.connect(o.to||fxB); if(o.far) g.connect(gain(o.far,far));
    if(p.loop){ s.loop=true; s.loopStart=b.t0+p.at; s.loopEnd=s.loopStart+p.d; s.start(t,s.loopStart+R()*p.d); return {s,g,at:t,end:Infinity}; }
    const from=o.from||0; s.start(t,b.t0+p.at+from,p.d-from); return {s,g,at:t,end:t+(p.d-from)/r}; }
  const LV={}, vr=(n,k)=>{ let i=1+Math.floor(R()*k); if(k>1&&i===LV[n]) i=i%k+1; LV[n]=i; return n+i; };   /* one of the versions, never the same one twice running */
  const one=(n,k,v,o)=>clip(k>1?vr(n,k):n,{v,r:rnd(.95,1.06),...o});
  /* let one go: it dies away over about three times s, from w seconds from now. What was still to come for it is called off first (a clip on its way up stops climbing there and then, a later end is
     brought forward), and one that has not begun yet is never heard */
  const climb=(c,w,d,a,b)=>{ const p=c.g.gain, t=T()+w; p.setValueAtTime(a,t); p.linearRampToValueAtTime(b,t+d); c.up=u=>a+(b-a)*cl((u-t)/d,0,1); };
  const fade=(c,s,w)=>{ const t=T()+(w||0), p=c.g.gain; try{ p.cancelScheduledValues(t); if(t<c.at){ p.setValueAtTime(0,t); c.s.stop(c.at+.01); c.end=t; return; } if(c.up&&!(c.off<t)) p.linearRampToValueAtTime(c.up(t),t); p.setTargetAtTime(0,t,s); c.s.stop(t+s*6); }catch(e){} if(!(c.off<t)) c.off=t; c.end=Math.min(c.end,t+s*6); };

  /* ── THE CROWD ── want: how much of a stadium there is on this screen (0 in the menus). E and G: how high the last cheer and the last groan
     went, dying away; a cheer that is already louder swallows a smaller one. HT: how much the place has in it today. LVL: how loud each clip is
     played, set by measuring what comes out (tools/sound/levels.js): a cheer climbs 24 decibels from nothing to a long gain, and a touchdown
     stands four above that */
  let want=0, E=0, G=0, HT=1, wet=false, hum=0, side=.75, lastOh=-9, lastCh=-9, lastBoo=-1e9; const V=[], H={};
  const LVL={td:.587,big:.31,two:.157,cheer:.096,claps:.106,ooh:.235,aww:.36,ohh:.315,boo:.258,few:.1,roar:.46,wall:.376,murmur:.034,pipe:.079};
  function crowd(n,v,o){ const c=clip(n,{to:crB,...o,v}); if(!c) return null; const t=T(); for(let i=V.length;i--;) if(V[i].end<t) V.splice(i,1); c.k=o.k||''; V.push(c); return c; }
  const duck=(k,s)=>V.forEach(c=>{ if(c.k===k){ fade(c,s); c.k=''; } });
  /* whistles over it, others every time and from somewhere else, so no two cheers are the same. They are as much louder as the cheer is, or
     nobody would hear them in it */
  function solo(v,w){ if(V.length<16&&R()<.32) crowd(vr('pipe',3),LVL.pipe*rnd(.3,.7)*v,{w,p:rnd(-.95,.95),r:rnd(.9,1.12),k:'up'}); }
  function strew(v,s){ const n=Math.round(v*2+v*v*5*R()); for(let i=0;i<n;i++) solo(2.5*db(24*(v-1)),.12+R()*R()*(s||2.8)); }
  /* two versions over each other: one leads, the other stands well behind it on the other side, and next time it is the other way round. Equally loud they
     would blur: twice as many people sound like half as many, and in the end like air */
  function pair(n,k,g,o){ const a=vr(n,k), b=n+(+a.slice(-1)%k+1), p=rnd(.1,.25)*(R()<.5?-1:1), ok=crowd(a,g,{...o,p,r:rnd(.96,1.05)}); if(ok) crowd(b,g*.35,{...o,p:-2.4*p,r:rnd(.94,1.04),w:.05}); return ok; }
  /* a cheer, 0 to 1: a few hands and voices for eight yards, two cheers over each other for a first down, the house for a big play, everybody and
     everything for a touchdown */
  function cheer(v){ v=cl(v||0,0,1); if(!live()||v<.05) return; if(!want){ if(v>=.93){ log('cheer',v); clip(vr('td',2),{v:LVL.td*1.2,to:main}); } else if(v>.5) clip(vr('cheer',3),{v:.2*v,to:main}); return; }   /* no stadium on this screen: a few friends round the table (a Legend out of a pack); the title brings the whole house in */
    if(v<=E+.04) return; log('cheer',v); E=v; G=0; hum=0; lastCh=T(); duck('down',.08); duck('gasp',.12); const r=()=>rnd(.96,1.05), k='up'; let ok;
    if(v>=.93){ hold('roar',0,.5); ok=pair('td',2,LVL.td,{k}); }
    else if(v>=.7){ hold('roar',0,.6); const g=LVL.big*db(24*(v-.85)); ok=pair('big',2,g,{k}); if(ok) crowd('claps1',g*.45,{w:2.3,p:rnd(-.4,.4),k}); }
    else if(v>=.46){ const g=LVL.two*db(24*(v-.6)); ok=pair('cheer',3,g,{k}); if(ok&&R()<.6) crowd('claps1',g*.5,{w:1.1,p:rnd(-.5,.5),k}); }
    else { const g=db(24*(v-.38)), p=rnd(-.5,.5); ok=v<.3&&R()<.35?crowd('claps1',LVL.claps*g,{p,r:r(),k}):crowd(vr('cheer',3),LVL.cheer*g,{p,r:r(),k}); }
    if(ok) strew(v); else made(.42*v*v,1.4+4.2*v,1,1.02,1300+3200*v,900,.12); }
  /* the other way: everybody lets his breath go. A bad one cuts the noise off at once and leaves the place silent for a while */
  function groan(v){ v=cl(v||0,0,1); if(!live()||!want||v<=G+.04) return; log('groan',v); G=v; E=0; duck('up',v>.7?.07:.2); duck('air',.07); hold('roar',0,.1); hold('wall',0,.2); const g=LVL.aww*db(14*(v-1)), k='down';
    if(!(v>.65?pair('aww',2,g,{from:.15,k}):crowd(vr('aww',2),g,{p:rnd(-.3,.3),r:rnd(.96,1.04),from:.17,k}))) made(.34*v,1.5,.86,.6,1100,420,.14);
    if(v>.8) hum=performance.now()+rnd(14,24)*1000; }
  /* the ball hangs. Until 12-24 a whole crowd sang "ooooh", which is nearly the sound of a boo, so a made kick was heard as boos and then cheers. Now it is a real crowd on its way up: the longer the ball is in
     the air the earlier in the rise it starts, and when the ball comes down it has always got equally far (HANG turns it off). d is the time the ball will take; up there the crowd then holds until the ball is
     really down (down(), below), a phone that is behind or a slow moment included, and gives up by itself HOLD seconds late */
  const HANG=true, TOP=3.3, HOLD=.7;
  function ooh(d,v){ if(!HANG||!live()||!want) return; log('ooh',d); duck('air',.07); const w=cl(d,.25,TOP-.1), late=Math.max(0,d-w), k=(v||1)*db(18*(Math.min(1,HT)-1)), r=rnd(.97,1.04), c=crowd(vr('ooh',2),0,{w:late,p:rnd(-.3,.3),r,k:'air',from:Math.max(0,TOP-w*r)}); if(c){ c.as=CREST+20*Math.log10(k)/24; climb(c,late,Math.min(.5,w*.45),0,LVL.ooh*k); fade(c,.17,d+HOLD); } else made(.2,d+.35,.8,1.12,600,1700,d*.9); }
  /* the ball is down, and this is what it came to (g and home as in answer(), 0 for nothing yet). Something to cheer: the crowd that was waiting runs on under the cheer and dies away in it, so there is no hole, and
     the cheer is never smaller than the wait was. Anything else ends the wait quickly */
  const CREST=.67;   /* the cheer (0 to 1) that is as loud as the top of a full wait, and a little */
  function down(g,home){ const c=V.find(q=>q.k==='air'&&q.as); if(c&&g&&(g>0)===home){ c.k=''; answer(g,home,c.as); fade(c,.28,.2); return; } if(g) answer(g,home); if(c&&c.k){ c.k=''; fade(c,.14); } }
  /* a hit you can hear upstairs: a short "ohh!", a moment after it. Where a cheer answers the same thing there is only the cheer: one that has just begun keeps it away, one that comes
     before it calls it off (cheer()) */
  function oh(v){ if(!live()||!want) return; const t=T(); if(t-lastOh<1.1||t-lastCh<.6) return; lastOh=t; log('ohh',v); crowd(vr('ohh',2),LVL.ohh*db(12*(v-1)),{p:rnd(-.35,.35),r:rnd(.96,1.05),w:.12,k:'gasp'}); }
  function boo(v){ const now=performance.now(); if(!live()||!want||now-lastBoo<45000) return; lastBoo=now; log('boo',v); crowd('boo',LVL.boo*v,{p:rnd(-.3,.3),r:rnd(.97,1.03),k:'down'}); if(R()<.7) crowd(vr('pipe',3),LVL.pipe*v,{w:rnd(.3,1.4),p:rnd(-.9,.9),k:'down'}); }
  /* the ones who came for the visitors, in their pockets round the ground */
  function pocket(v){ if(!live()||!want) return; log('pocket',v); crowd(v>.8?vr('big',2):vr('cheer',3),LVL.few*db(14*(v-1)),{p:side,lp:1500,w:.12}); }
  /* the two sounds that can last: a runner on his way (roar), a third down in a noisy house (wall). They are asked for again and again as long as
     they are needed, and stop by themselves when nobody asks */
  function hold(n,l,s){ let h=H[n]; if(!h){ if(!(l>0)||!live()||!want) return; const f=ac.createBiquadFilter(), a=clip(n,{v:0,p:-.2,r:rnd(.97,1.02),to:f}), b=a&&clip(n,{v:0,p:.5,r:1.055,to:f}); if(!a){ if(n==='roar'&&roarBuf&&E<.2) cheer(.45); return; } f.type='lowpass'; f.frequency.value=2200; f.connect(crB); h=H[n]={a,b,f,l:0,on:T(),nx:0}; log(n,'on'); const me=h, look=()=>{ if(H[n]!==me) return; if(performance.now()-me.at>900) hold(n,0,.35); else setTimeout(look,500); }; setTimeout(look,1000); }   /* the field may be put away while it sounds (a card, the bars): then nobody counts the frames, and this stops it */
    /* over it a whistle now and then, never at the same moments; and the two copies take turns in front, so going round is not heard */
    h.at=performance.now(); const u=T(), sw=(u-h.on)/4.7&1; if(l>.3&&u>h.nx){ if(h.nx) solo(LVL[n]*l*5); h.nx=u+rnd(.5,1.5)/(.4+l); }
    if(l>0&&Math.abs(l-h.l)<.03&&sw===h.sw) return; const t=T(), v=LVL[n]*l, k=s||.4; h.l=l; h.sw=sw; h.a.g.gain.setTargetAtTime(sw?v*.35:v,t,k); h.b.g.gain.setTargetAtTime(sw?v:v*.35,t,k); h.f.frequency.setTargetAtTime(2200+4800*l,t,k);
    if(!(l>0)){ log(n,'off'); delete H[n]; h.a.s.stop(t+k*7); h.b.s.stop(t+k*7); } }
  /* a hit makes room for itself: the crowd steps back for a tenth of a second */
  function dip(v){ const t=T(), g=crB.gain; g.cancelScheduledValues(t); g.setTargetAtTime(1-.5*v,t,.006); g.setTargetAtTime(1,t+.09,.11); }
  /* once a frame: moods die away, and a loop nobody asks for stops */
  function tick(dt,now){ E=Math.max(0,E-dt*.15); G=Math.max(0,G-dt*.17); for(const n in H) if(now-H[n].at>700) hold(n,0,.35); }
  /* now and then, when it has been quiet for a good while, people are heard talking */
  function talk(now){ if(!hum){ hum=now+rnd(9,20)*1000; return; } if(now<hum) return; hum=now+rnd(26,48)*1000; if(E>.05||G>.05) return; log('murmur'); crowd(vr('murmur',2),LVL.murmur*rnd(.7,1.1),{p:rnd(-.4,.4),r:rnd(.95,1.05),k:'up'}); }
  /* ── WITHOUT THE FILES ── (no signal, or a browser that cannot unpack them) thirty-four voices holding an "aah", baked once in code, cut into
     whatever is needed */
  let roarBuf=null, baking=false;
  function bake(){ if(baking||!ac) return; const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext; if(!OC) return; baking=true; const sr=22050, sec=4, n=34, X=.6, c=new OC(1,Math.round(sr*(sec+X)),sr), sum=c.createGain(), mix=c.createGain(); sum.gain.value=1/Math.sqrt(n);
    for(let i=0;i<n;i++){ const o=c.createOscillator(), g=c.createGain(), lo=c.createOscillator(), lg=c.createGain(), f0=R()<.4?210+R()*190:95+R()*110; o.type='sawtooth'; o.frequency.value=f0; lo.frequency.value=3.5+R()*3; lg.gain.value=f0*.022; lo.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(sum); g.gain.value=0;
      let t=0; while(t<sec+X){ g.gain.linearRampToValueAtTime(.35+R()*.65,t+.15); t+=.3+R()*.9; o.frequency.linearRampToValueAtTime(f0*(.94+R()*.16),t); } o.start(); lo.start(); }
    const nb=c.createBufferSource(), ng=c.createGain(); nb.buffer=noiseBuf(c,sec+X); ng.gain.value=.25; nb.connect(ng); ng.connect(mix); nb.start(); sum.connect(mix);
    [[620,2.2,1],[1080,2.6,.85],[2550,2.2,.34]].forEach(([f,q,v])=>{ const b=c.createBiquadFilter(), g=c.createGain(); b.type='bandpass'; b.frequency.value=f; b.Q.value=q; g.gain.value=v; mix.connect(b); b.connect(g); g.connect(c.destination); });
    c.startRendering().then(b=>{ const d=b.getChannelData(0), N=Math.round(sr*sec), F=Math.round(sr*X), out=ac.createBuffer(1,N,sr), q=out.getChannelData(0); let pk=0; for(let i=0;i<N;i++){ q[i]=i<F?d[i]*Math.sqrt(i/F)+d[N+i]*Math.sqrt(1-i/F):d[i]; pk=Math.max(pk,Math.abs(q[i])); } for(let i=0;i<N;i++) q[i]*=.8/(pk||1); roarBuf=out; }).catch(()=>{}); }
  function made(v,d,r0,r1,f0,f1,a){ if(!roarBuf) return; const t=T(), s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=gain(0,crB); s.buffer=roarBuf; s.loop=true; s.playbackRate.setValueAtTime(r0,t); s.playbackRate.linearRampToValueAtTime(r1,t+d); f.type='lowpass'; f.frequency.setValueAtTime(f0,t); f.frequency.exponentialRampToValueAtTime(f1,t+d);
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(v+.0002,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(f); f.connect(g); s.start(t,R()*2); s.stop(t+d+.05); V.push({s,g,end:t+d,k:'up'}); }

  /* ── MADE IN CODE ── the small pieces the buttons, the packs, the songs and every stand-in are built from */
  /* a burst of noise through a filter: f the filter's pitch (it can slide to f2), q how narrow, d seconds, v how loud */
  function hiss(o){ const t=(o.at||T())+(o.w||0), s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=gain(0,o.to||fxB); s.buffer=white; s.loop=true; s.playbackRate.value=o.r||1; f.type=o.type||'bandpass'; f.frequency.setValueAtTime(o.f,t); if(o.f2) f.frequency.exponentialRampToValueAtTime(o.f2,t+o.d); f.Q.value=o.q==null?1:o.q;
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(.0002,o.v),t+(o.a||.003)); g.gain.exponentialRampToValueAtTime(.0001,t+o.d); s.connect(f); f.connect(g); s.start(t,R()*1.6); s.stop(t+o.d+.03); }
  /* a note: f its pitch (it can slide to f2) */
  function tone(o){ const t=(o.at||T())+(o.w||0), s=ac.createOscillator(), g=gain(0,o.to||fxB); if(o.wave) s.setPeriodicWave(o.wave); else s.type=o.type||'sine'; s.frequency.setValueAtTime(o.f,t); if(o.f2) s.frequency.exponentialRampToValueAtTime(o.f2,t+(o.fd||o.d));
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(.0002,o.v),t+(o.a||.004)); if(o.h) g.gain.setValueAtTime(o.v,t+(o.a||.004)+o.h); g.gain.exponentialRampToValueAtTime(.0001,t+o.d); s.connect(g); s.start(t); s.stop(t+o.d+.03); }
  let PW=null; const pulse=()=>{ if(PW) return PW; const n=24, re=new Float32Array(n), im=new Float32Array(n), d=.25; for(let k=1;k<n;k++){ re[k]=Math.sin(2*Math.PI*k*d)/(k*Math.PI)*2; im[k]=(1-Math.cos(2*Math.PI*k*d))/(k*Math.PI)*2; } return PW=ac.createPeriodicWave(re,im); };

  /* ── THE FIELD ── the baked sound first, the stand-in made in code after the ||. p: where on the screen it is, left to right. Nothing here
     goes deep: Bryan did not like the boom of a trailer's hits */
  function meet(v,p,w){ w=w||0; const big=v>=.88, k=.12+.46*v, lay=(n,c,g,o)=>one(n,c,k*g,{p,...o,w:w+(o&&o.w||0)}); if(!lay('thud',4,MIX.thud*(REC?.62:1),{r:rnd(1.06,1.2)-.12*v})) return false;
    if(REC&&lay('real',5,MIX.real*(.62+.3*v),{r:rnd(.93,1.07)})){ if(big) lay('thud',4,MIX.thud*.4,{w:rnd(0,.006),r:rnd(.94,1.02)}); return true; }   /* (12-25) pads and breath off a real practice field, all of it in the same instant: one blow, never a knock and another knock; ?hits=old on the page's address plays the ones made here instead */
    if(v>.2) lay('pad',4,MIX.pad*(.5+.5*v),{w:rnd(0,.004),r:rnd(.9,1.08)}); lay('gear',3,MIX.gear,{w:.012+rnd(0,.012),r:rnd(.88,1.12)});
    if(big||v>=.45&&R()<.34) lay('oof',3,MIX.oof*(big?1:.7),{w:rnd(.035,.08)}); if(big){ lay('thud',4,MIX.thud*.5,{w:rnd(.03,.055),r:rnd(.94,1.02)}); if(R()<.45) lay('clack',2,MIX.clack,{w:rnd(0,.005)}); } return true; }
  const REC=!(typeof location!=='undefined'&&/[?&]hits=old/.test(location.search)), MIX={real:1.05,thud:1,pad:1,gear:.18,oof:.34,clack:.45};
  const FX={
    hike(v){ if(!one('line',2,(v||.42)*.72)){ hiss({f:900,q:1.4,d:.05,v:.3}); tone({f:300,f2:190,d:.06,v:.14}); } },
    /* the quarterback's count: a short bark, not every play */
    hut(){ one('hut',3,.24,{far:.6}); }, set(){ one('set',1,.2,{far:.6}); },
    /* two men meet, by how hard (0 to 1), put together on the spot from small banks the way the football games do it, so no two are the same (12-24, Bryan:
       they sounded like bamboo). It is always one soft, heavy blow. Harder is not sharper but fuller: over it the pads close with a short slap, then the
       cloth settles; he loses his breath now and then in a normal one and always in a big one, where they also go on into each other, and sometimes the
       helmets touch */
    hit(v,p){ v=cl(v||0,.1,1); dip(v); if(meet(v,p)) return;
      tone({f:rnd(230,280),f2:130,d:.06,v:.1+.24*v}); hiss({f:rnd(1400,1800),f2:800,q:.8,d:.04+.04*v,v:.22+.42*v}); hiss({f:rnd(3300,4000),q:1.6,d:.03,v:.1+.24*v,w:.008}); },
    grass(v,p){ v=v||.5; if(!one('fall',3,.1+.23*v,{p})) hiss({f:rnd(1900,2800),f2:900,q:.9,d:.11,v:.06+.12*v}); },
    slide(v,p){ v=v||.5; if(!one('slide',1,.12+.22*v,{p})) hiss({f:2600,f2:900,q:.8,d:.26,v:.12}); },
    truck(v,p){ dip(v); if(!meet(.55+.45*v,p)) FX.hit(v,p); else if(!REC) meet(.34,p,rnd(.085,.115)); }, stiff(v,p){ dip(v*.6); if(!one('stiff',2,.2+.24*v,{p})) hiss({f:1500,f2:900,q:.9,d:.07,v:.36}); },
    grab(v,p){ if(!one('grab',2,.12+.26*(v||.5),{p})) hiss({f:3000,q:1,d:.06,v:.1}); },
    slap(p){ if(one('swat',2,.8,{p})) return; hiss({f:2300,q:1.2,d:.045,v:.34}); tone({f:300,f2:190,d:.05,v:.12}); },
    whoosh(p){ const z=cl(p||0,0,1); hiss({f:420+500*z,f2:1500+1900*z,q:1.1,d:.3-.1*z,v:.1+.22*z,a:.06}); },
    catch(z,p){ z=cl(z||0,0,1); if(z>=.5?one('smack',2,.4+.4*z,{p}):one('soft',2,.42+.4*z,{p})) return; hiss({f:rnd(1150,1400),q:1.3,d:.045+.02*z,v:.26+.22*z}); tone({f:280,f2:190,d:.05,v:.1+.1*z}); },
    /* the ball off his hands and onto the grass */
    drop(p){ if(one('soft',2,.4,{r:.86,p})){ one('thud',4,.1,{w:.24,r:1.2,p}); return; } tone({f:260,f2:180,d:.06,v:.12}); hiss({f:700,q:1,d:.05,v:.12}); hiss({f:900,q:.9,d:.05,v:.07,w:.22}); },
    kick(){ if(one('foot',2,.85,{far:.25})) return; tone({f:300,f2:140,d:.08,v:.34}); hiss({f:1700,q:.9,d:.045,v:.4}); },
    step(v,p){ if(!one('step',3,v,{p})) hiss({f:rnd(820,1120),q:.9,d:.045,v:v*.3}); },
    doink(){ [[392,1],[1046,.55],[1730,.3],[2490,.16]].forEach(([f,v])=>tone({f,d:1.2-.6*(f/2600),v:.26*v,type:'triangle'})); hiss({f:2600,q:2,d:.03,v:.3}); },
    /* the official's whistle: a pea rattling in it */
    whistle(long){ if(long?one('whistle3',1,.12,{far:.5,r:rnd(.98,1.02)}):one('whistle',2,.1,{far:.45,r:rnd(.98,1.03)})) return; const t=T(), d=long?.62:.3, g=gain(.55,fxB), am=ac.createOscillator(), ag=gain(.5,g.gain), env=gain(0,g); am.type='square'; am.frequency.setValueAtTime(34,t); am.frequency.linearRampToValueAtTime(44,t+d); am.connect(ag);
      env.gain.setValueAtTime(.0001,t); env.gain.exponentialRampToValueAtTime(.075,t+.02); env.gain.setValueAtTime(.075,t+d-.05); env.gain.exponentialRampToValueAtTime(.0001,t+d); [2740,2905].forEach(f=>{ const o=ac.createOscillator(); o.type='triangle'; o.frequency.setValueAtTime(f*.95,t); o.frequency.exponentialRampToValueAtTime(f,t+.03); o.connect(env); o.start(t); o.stop(t+d+.02); }); am.start(t); am.stop(t+d+.02); },
    /* the stadium's horn, from the roof */
    horn(){ const f=ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value=1300; f.connect(muB); f.connect(far); [146.8,185,220].forEach(k=>{ tone({f:k,d:1.4,h:.95,v:.055,a:.07,type:'sawtooth',to:f}); tone({f:k*1.006,d:1.4,h:.95,v:.045,a:.07,type:'sawtooth',to:f}); }); },
    /* ── the menus and the packs ── */
    tap(){ tone({f:620,f2:480,d:.045,v:.07,type:'triangle'}); },
    tick(k){ const v=.05+.13*(k||0); hiss({f:2100+700*(k||0),q:2.4,d:.022,v}); tone({f:900,f2:600,d:.02,v:v*.5,type:'triangle'}); },
    land(t){ const n={bronze:1,silver:2,gold:3,legend:4}[t]||1; tone({f:250,f2:165,d:.09,v:.26}); hiss({f:1100,f2:600,q:.8,d:.06,v:.22}); for(let i=0;i<n;i++) tone({f:[392,523.3,659.3,784][i],d:.16,v:.1,w:.05+i*.07,wave:pulse()}); },
    shake(){ for(let i=0;i<7;i++) hiss({f:1500+R()*1600,q:1.4,d:.05,v:.09+.012*i,w:i*.068}); },
    rip(t){ hiss({f:900,f2:5200,q:.8,d:.3,v:.34,a:.02}); hiss({f:3200,q:.7,d:.16,v:.2,w:.05}); const big=t==='legend'?1:t==='gold'?.6:t==='silver'?.25:0; tone({f:260,f2:160,d:.14,v:.14+.18*big,w:.03}); if(big>.5) shine(t==='legend'?9:5,.12); },
    flip(t){ hiss({f:2600,f2:1200,q:1,d:.06,v:.13}); const N={bronze:[392],silver:[440,554.4],gold:[523.3,659.3,784],legend:[523.3,659.3,784,1046.5]}[t]; if(N) N.forEach((f,i)=>tone({f,d:.2,v:.08,w:.09+i*.055,wave:pulse()})); if(t==='legend') shine(6,.3); },
    coin(){ tone({f:988,d:.07,v:.09,wave:pulse()}); tone({f:1319,d:.26,v:.09,w:.07,wave:pulse()}); },
    up(){ [523.3,659.3,784].forEach((f,i)=>tone({f,d:.12,v:.08,w:i*.06,wave:pulse()})); },
    no(){ tone({f:196,f2:155,d:.2,v:.11,wave:pulse()}); } };
  Object.keys(FX).forEach(k=>{ const f=FX[k]; FX[k]=(...a)=>{ log(k,...a); return f(...a); }; });
  const shine=(n,w)=>{ for(let i=0;i<n;i++) tone({f:1568*Math.pow(2,[0,2,4,7,9,12,14,16,19][i%9]/12)*(R()<.5?1:.5),d:.3,v:.045,w:w+i*.05,type:'triangle'}); };
  /* the pack wheel ticks as each pack goes by: the belt runs n packs in d seconds on the wheel's own curve */
  function spin(n,d,c){ if(!live()) return; const B=(u,a,b)=>3*(1-u)*(1-u)*u*a+3*(1-u)*u*u*b+u*u*u; let u=0; const t0=T(); for(let k=1;k<=n;k++){ while(u<1&&B(u,c[1],c[3])<(k-.5)/n) u+=.0008; const w=B(u,c[0],c[2])*d; if(k>8||k%2) { const q=k/n; hiss({f:1900+500*q,q:2.6,d:.02,v:.04+.15*q*q,at:t0,w}); } } }

  /* ── THE FIGHT SONGS ── one for every team, written from its name the same way every time: eight bars of march in its own key, a square-wave
     horn over a bass and a snare, from the far end of the stadium. A touchdown plays it; it stops when the next play is up. */
  const seed=s=>{ let h=2166136261; for(const c of String(s||'GFL')){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return ()=>{ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); h^=h>>>16; h=Math.imul(h,1597334677)+1013904223|0; return (h>>>0)/4294967296; }; };
  const SCALE=[0,2,4,5,7,9,11], deg=(k,d)=>k*Math.pow(2,(12*Math.floor(d/7)+SCALE[((d%7)+7)%7])/12);
  /* a one-bar hook, the same shape carried from chord to chord (bars 1, 2, 5 and 6), an answer to it (3 and 7), a turn (4) and a finish on the home note (8) */
  function compose(name){ const r=seed(name), pick=a=>a[Math.floor(r()*a.length)], key=pick([261.63,277.18,293.66,311.13,329.63,349.23,233.08]), prog=pick([[0,3,4,0,0,3,4,0],[0,5,3,4,0,5,4,0],[0,0,3,4,0,3,4,0],[0,4,5,3,0,3,4,0]]), B=60/(148+Math.floor(r()*5)*4), RH=[[1,1,1,1],[1.5,.5,1,1],[1,.5,.5,2],[.5,.5,1,2],[1.5,.5,1.5,.5],[1,1,2],[.5,.5,.5,.5,1,1]], notes=[], bass=[];
    const motif=()=>{ const rh=pick(RH); let k=pick([0,2,4]), d=r()<.6?1:-1, t=0; return rh.map((du,i)=>{ if(i){ if(t%2===0) k=[0,2,4,7].sort((x,y)=>Math.abs(x-(k+d))-Math.abs(y-(k+d)))[0]; else k+=d; if(k>=7||k<=-1||r()<.28) d=-d; } const o=[t,du,k]; t+=du; return o; }); };
    const A=motif(), Q=motif(), turn=[[0,1,4],[1,1,3],[2,2,1]], home=pick([[[0,1,4],[1,1,6],[2,2,7]],[[0,.5,4],[.5,.5,5],[1,1,6],[2,2,7]],[[0,1,2],[1,1,1],[2,2,0]]]);
    for(let b=0;b<8;b++){ const ch=prog[b], up=ch>3?ch-7:ch, m=b===7?home:b===3?turn:b%4===2?Q:A; m.forEach(([t,d,k])=>{ let n=k+(b===7||b===3?0:up); if(n<-1) n+=7; notes.push([(b*4+t)*B,d*B,deg(key,n)*(key<300?2:1),t%2===0]); }); [0,1,2,3].forEach(k=>bass.push([(b*4+k)*B,deg(key/4,(k%2?4:0)+up)])); }
    return {notes,bass,B,len:32*B}; }
  function play(name,bars,v){ if(!live()||song&&song.n===name&&T()<song.end) return; hush(.05); log('song',name); const S=compose(name), lp=ac.createBiquadFilter(), g=gain(v||1,lp), t=T()+.05, end=Math.min(S.len,(bars||8)*4*S.B); lp.type='lowpass'; lp.frequency.value=4600; lp.connect(muB); lp.connect(gain(.5,far)); song={g,n:name,end:t+end};
    S.notes.forEach(([w,d,f,s])=>{ if(w>=end-.01) return; tone({f,d:Math.max(.09,d*.92),h:Math.max(.02,d*.55),v:s?.13:.1,a:.012,at:t,w,wave:pulse(),to:g}); tone({f:f/2,d:Math.max(.09,d*.9),h:d*.5,v:.05,a:.012,at:t,w,type:'square',to:g}); });
    S.bass.forEach(([w,f],i)=>{ if(w>=end-.01) return; tone({f:f*2,d:S.B*.7,v:.16,at:t,w,type:'triangle',to:g}); hiss({f:i%2?2300:190,q:i%2?.7:.8,d:i%2?.09:.08,v:i%2?.09:.16,at:t,w,to:g,type:i%2?'bandpass':'lowpass'}); if(i%4===3) [.5,.75].forEach(k=>hiss({f:2300,q:.7,d:.05,v:.05,at:t,w:w+S.B*k,to:g})); }); }
  /* the drum line by itself, a bar at a time: it calls the song it stands in front of, in the same time. Snares and tenors do the talking; the bass
     drum is a high one */
  function drums(name,sec,v){ if(!live()) return null; hush(.05); log('drums',name,sec); const B=compose(name).B, n=Math.max(2,Math.round(sec/B)), b=sec/n, g=gain(v||1,muB), t=T()+.05; g.connect(gain(.45,far)); const me=song={g,end:t+sec};
    const tap=(w,k)=>{ hiss({f:2700,q:.45,d:.085,v:.62*k,at:t,w,to:g}); tone({f:265,f2:215,d:.045,v:.1*k,at:t,w,to:g,type:'triangle'}); }, tom=(w,f)=>tone({f,f2:f*.8,d:.11,v:.24,at:t,w,to:g,type:'triangle'}), low=w=>{ tone({f:222,f2:184,d:.1,v:.2,at:t,w,to:g,type:'triangle'}); hiss({f:600,q:.8,d:.03,v:.16,at:t,w,to:g}); };
    for(let i=0;i<n;i++){ const last=i===n-1, w=i*b; low(w); if(last){ for(let k=0;k<8;k++) tap(w+k*b/8,.3+.1*k); continue; } tap(w-.018*(i%2),i%2?1.15:.8); if(i%2){ tap(w+b*.5,.5); tap(w+b*.75,.45); } else { tom(w+b*.5,440); tom(w+b*.75,350); } }
    return me; }
  /* THE ENTRANCE (v6-story.js, v6-entry.js). lead: so many seconds in the dark first: at home the drum line, and the place drawing its breath; then they
     come out and it is let go, with the song. In somebody else's house nobody plays for you: boos, and your own from their pockets */
  function enter(home,name,lead){ if(!live()||!want) return; if(lead){ const c=crowd('roar',0,{k:'air',p:rnd(-.3,.3)}), t=T(); if(c){ climb(c,0,lead,.02*LVL.roar,(home?.34:.24)*LVL.roar); fade(c,home?.5:.2,lead); } if(home) drums(name,lead); return; }
    if(home){ cheer(1); play(name,6); } else { boo(1); pocket(.9); } }
  /* HALFTIME: two bars of drums and the home team's song, once */
  function half(name){ if(!live()||!name) return; const B=compose(name).B, me=drums(name,8*B,.8); if(me) setTimeout(()=>{ if(live()&&want&&song===me) play(name,8,.8); },8*B*1000+30); }
  function hush(s){ if(!song||!ac) return; const g=song.g; song=null; try{ g.gain.setTargetAtTime(0,T(),s||.18); setTimeout(()=>{ try{ g.disconnect(); }catch(e){} },1500); }catch(e){} }
  /* ── A BUZZ ON CONTACT (Android) ── */
  const buzz=p=>{ if(on&&typeof navigator!=='undefined'&&navigator.vibrate) try{ navigator.vibrate(p); }catch(e){} };

  /* ── WATCHING THE FIELD ── what changed since the last frame is what just happened */
  /* Q.fly: while a ball hangs that the crowd is waiting for, how to tell that it still does (asked of the field as it is now: a film makes its objects afresh for every frame) */
  const Q={}, DUE=[], SEEN=new Set(), id=x=>(x.kind||x.name||x.text||'')+'@'+Math.round((x.t0||0)*50);
  /* new since the last frame? A film makes its objects afresh, so there it goes by the name and the moment, not by the object */
  const fresh=(n,x)=>{ if(x===Q[n]) return false; Q[n]=x; const k=x?id(x):''; if(k===Q[n+'$']) return false; Q[n+'$']=k; return !!x; };
  /* the words over the field that were not there before */
  function words(S,f){ const P=S.pops; if(!P||P===Q.pops&&P.length===Q.pn) return; Q.pops=P; Q.pn=P.length; for(const w of P){ const k=id(w); if(SEEN.has(k)) continue; SEEN.add(k); if(f) f(w.text||''); } }
  /* everything as it stands, without a sound: while it is off, and when a film goes and the game is back where it stood */
  /* a kickoff or a punt that stands ready behind its card, and the walk after the last whistle, are not a return yet: nobody has kicked the ball */
  const phase=S=>S.phase==='ret'&&S.ret&&S.ret.ready?'wait':S.phase;
  function keep(S){ fresh('fx',S.fx); fresh('seq',S.seq); fresh('ps',S.ps); fresh('loose',S.loose); fresh('air',S.ball&&S.ball.air); if(SEEN.size>99) SEEN.clear(); words(S); Q.phase=phase(S); Q.fin=S.phase==='done'; Q.kst=S.kick?S.kick.st:null; Q.t=S.t; Q.wh=null; Q.on=Q.phase==='live'||Q.phase==='ret'; if(DUE.length) DUE.length=0; if(Q.fly){ Q.fly=null; down(0); } }
  /* how much each word is worth to the side with the ball (below zero: to the other one), and its sound */
  const WORD=[[/^(picked off|undercut|one-hand pick|diving pick|tipped & picked)$/i,-1,()=>{ if(!(performance.now()-Q.pick<400)) FX.catch(.7); }],[/^(stripped|strip sack|their ball)$/i,-1],[/^(mossed|boxed out|ripped away|snatched it|full extension|one hand|toe tap|toe drag|over the top|diving catch|through two)$/i,S=>.5+.28*cl(((S.catcher||{}).y||0)/22,0,1)],
    [/^(swatted|broken up|pass breakup|batted down|tipped)$/i,-.5,()=>{ if(!(performance.now()-Q.sl<400)) FX.slap(); }],[/^dropped$/i,-.62],[/^bobbled$/i,-.3],[/^(off his fingertips|just missed)$/i,-.46],[/^stopped short$/i,-.85],[/^reaches across$/i,.62],[/^recovered$/i,.9],[/^escaped$/i,.42],[/^tipped to himself$/i,.5],
    [/^(juked the dive|dove and missed)$/i,.3,()=>FX.grass(.6)],[/^pancake$/i,.2,()=>FX.hit(.7)],[/^(gang tackle|pile-up)$/i,0,()=>{ for(let i=0;i<3;i++) if(REC) one('grab',2,.2,{w:.06+i*rnd(.09,.14),r:rnd(.85,1.05)}); else meet(.24,0,.05+i*rnd(.06,.12)); }]];   /* the others come down on it with their cloth, not with three more knocks (12-25) */
  /* the moves with the ball: how loud the contact is, and how much of an "ohh!" they are */
  const MOVE={truck:[.8,.5],xTruck:[1,.9],stiff:[.5,.25],xStiff:[.7,.6],shed:[.45,.2],hurdle:[0,.5],xHurdle:[0,.85],xJuke:[0,.8],xHoudini:[0,.7]};
  /* when a man brought down reaches the grass, seconds after the contact, read off the drawing of it (v6-moves.js marks it; in the older ones it is where he is lowest) */
  const LAND={}; function landAt(e){ const V=typeof MOVES!=='undefined'&&MOVES.VAR&&e.v&&MOVES.VAR[e.v], h=V&&V.B&&V.B.k&&V.B.k.find(k=>k.hit); if(h) return h.t; if(LAND[e.kind]==null){ let t=.42; try{ const k=SCENES[e.kind].B.k, lo=Math.min(...k.map(q=>q[1])); t=k.find(q=>q[1]<=lo+5)[0]; }catch(x){} LAND[e.kind]=t; } return LAND[e.kind]; }
  const later=(t,f)=>DUE.push([t,f]);
  /* how it came out, for the side with the ball: -1 the worst, 1 the best. dd: down and distance, where a film carries them */
  function worth(S,dd,home){ const r=S.result&&S.result!==Q.r0?S.result:null, down=dd?dd.d:Q.film?1:S.down, togo=S.togo||10; let k=r&&r.kind, y=r?r.yards||0:0;
    if(!k){ const c=S.carrier||(S.caught?S.catcher:null); if(S.thrown&&!S.caught) k='inc'; else { y=Math.round((S.landed||c||{y:0}).y||0); k=y<0?'loss':'gain'; } if(S.goal&&y>=S.goal) k='td'; }
    if(r&&/^field goal good/i.test(r.head||'')) return .74; if(r&&/^no good/i.test(r.head||'')) return -.8;
    if(k==='td') return Q.conv?.8:1; if(k==='to'||k==='safety') return -1; const big=down>=3||Q.conv, made=k==='gain'&&y>=togo;
    if(big&&!made) return S.goal<=4||down===4||Q.conv?-.92:home?-.5-.26*cl((9-togo)/7,0,1):-.76; if(k==='inc') return Q.deep||R()<.5?-.36:-.2; if(k==='loss') return y<=-5?-.7:-.5;
    return y>=40?.92:y>=20?.85:y>=15?.74:made?(big?(home?down===4?.74:.68:.72):.52):y>=8?.38:y>=5?.2:y<=2&&R()<.6?-.26:0; }
  /* what the place makes of it. Only a touchdown gets everything there is; a ball taken away comes next. Good for the team it is with: a cheer. Bad for them: a groan when it is their own doing, and when the visitors do
     something they go quiet, down to a silence with one corner cheering in it. home: the crowd is with the side that has the ball. A third down
     that fails is worth more to the defense's people than it hurts the others, who saw it coming when it was long */
  let RG=0; const react=g=>{ if(Math.abs(g)>Math.abs(RG)) RG=g; };   /* several things in one instant are one answer: the strongest */
  function answer(g,home,least){ const a=Math.abs(g), v=a===1&&Q.td?(HT<.8?.8:1):Math.min(.92,a*HT); if((g>0)===home) return cheer(Math.max(v,least||0)); if(home){ if(v>=.3) groan(v); return; }
    if(g>=.7) groan(v*.85); else if(g>=.5){ duck('up',.3); hold('wall',0,.4); } if(g>=.45) pocket(v); }
  /* a close game near its end is louder, one that is gone is not, fans who have left make no noise, rain and snow lie on it */
  function mood(S,o){ const M=o.M&&(o.M.M||o.M), h=S.home||{}, w=!!(h.rain||h.snow); let k=1; Q.tight=false; Q.conv=!!(o.dd?o.dd.conv:!Q.film&&M&&M.conv);
    if(M&&M.score&&M.q){ const d=Math.abs((M.score[0]||0)-(M.score[1]||0)), end=!!M.otS||(M.q>=4&&M.clock<=120), late=end||(M.q===2&&M.clock<=120); if(late&&d<=8){ k=end?1.15:1.06; Q.tight=true; } else if(d>21&&M.q>=3) k=.6; else if(d>16&&M.q>=4) k=.75; }
    try{ const c=o.M&&o.M.crowd&&o.M.crowd((h.k||'o')==='o'); if(c&&c.left) k*=1-.5*c.left; }catch(e){} HT=k*(w?.92:1); if(w!==wet){ wet=w; if(wx) wx.frequency.setTargetAtTime(w?5200:18000,T(),.3); } }
  const loud=(S,dd)=>HT>.5&&((dd?dd.d:Q.film?1:S.down)>=3||Q.conv||S.goal<=4||Q.tight);   /* a down the home defense wants */
  /* third down in a noisy house: voices that climb for four seconds. Nobody can shout forever: it sags after eight, and if the
     snap still does not come it is back twice more, softer */
  function din(S,now){ const u=(now-Q.pre)/1000; if(u<.6) return; const k=u<8.5?cl((u-.6)/4,.12,1):u<13?0:u<18?.6:u<27?0:u<32?.45:0; hold('wall',k*(S.down===4||S.goal<=4?.85:.7)*HT,k?.7:1.1); }

  /* the whistle comes when he is down, not when he is hit; at once for a score, a moment later for a ball on the grass */
  const blow=(t,now,td)=>{ if(!Q.quick||td) Q.wh={t:t+(td?.12:rnd(.2,.32)),by:now+(Q.film?1000:2100),td}; };
  function watch(S,o){ o=o||{}; const now=performance.now(), dt=Math.min(.1,(now-last)/1000)||.016, t=S.t||0, was=Q.film; last=now; Q.film=!!o.film; Q.quick=!!o.quick; tick(dt,now); if(S.phase==='live') playing=now;
    const back=S.P!==Q.P&&S.phase==='done'; Q.P=S.P;
    /* off, or a film has gone and the game stands where it stood: nothing has happened. Unless a kick is on its way that very moment: theirs, right after the film of their drive, is a new thing (12-25) */
    if(!live()||o.cut||(!Q.film&&(was||back))){ keep(S); if(!live()||Q.phase!=='ret'||!S.ret||S.ret.st!=='air'||t>.4) return; Q.phase='wait'; }
    const home=o.home!==false, dd=o.dd||null, x0=S.cam?S.cam.x:0, at=p=>p?cl((p.x-x0)/26,-.6,.6):0, ph=phase(S);
    /* what comes a moment later (a body reaching the grass) keeps the field's own time, so slow motion holds it back too */
    if(DUE.length){ if(t<Q.t-.3) DUE.length=0; else for(let i=DUE.length;i--;) if(t>=DUE[i][0]) DUE.splice(i,1)[0][1](); } Q.t=t; { const w=Q.wh; if(w&&(now>=w.by||t>=w.t&&(w.td||t>=Q.land+.1))){ Q.wh=null; FX.whistle(w.td); } }
    if(ph!==Q.phase){ const w=Q.phase; Q.phase=ph; Q.look=Q.open=0; Q.run=false; Q.cx=null; if(ph!=='done'){ DUE.length=0; Q.wh=null; Q.on=false; mood(S,o); }
      if(ph==='pre'||ph==='regroup'){ hush(.3); if(w!=='regroup') Q.pre=now; else Q.pre=Math.max(Q.pre||0,now-1600); } if(ph==='motion'&&R()<.5) FX.set();
      if(ph==='live'||ph==='ret'){ Q.on=true; SEEN.clear(); Q.pops=null; Q.r0=S.result; Q.td=Q.over=Q.deep=false; Q.sag=Q.land=0; hush(); }
      if(ph==='live'&&!(Q.film&&t>.5)){ FX.hike(Q.quick?.2:0); if(!Q.quick&&R()<.55) FX.hut(); if(!home&&loud(S,dd)) Q.sag=now+800; }
      if(ph==='ret'&&S.ret&&S.ret.kind!=='mypunt'&&S.ret.kind!=='onside'){ const P=S.ret; FX.kick(); ooh((P.dur||1.4)-t,.8); Q.fly=S=>!!S.ret&&S.ret.st==='air'; const m=o.M&&(o.M.M||o.M);   /* the first kick of the day, and the first after halftime: the whole place, whoever has it */
        if(m!==Q.km){ Q.km=m; Q.ko=0; } if(m&&!Q.film&&S.ret&&S.ret.kind==='ko'&&(m.q===1||m.q===3)&&Q.ko!==m.q){ Q.ko=m.q; if(m.q===3||!(m.score&&(m.score[0]||m.score[1]))) cheer(m.q===1?.78:.55); } } }
    if((ph==='pre'||ph==='motion')&&!Q.film){ if(!home&&loud(S,dd)) din(S,now); else talk(now); }
    if(Q.sag){ if(ph==='live'&&now<Q.sag) hold('wall',.95*HT,.1); else { Q.sag=0; hold('wall',0,.75); } }
    { const P=S.ret; if(P&&(P.kind==='mypunt'||P.kind==='onside')&&P.kicked&&Q.pk!==P){ Q.pk=P; FX.kick(); buzz(18); ooh(P.dur,P.kind==='onside'?.8:.6); Q.fly=S=>!!S.ret&&S.ret.kind===P.kind&&S.t<P.tk+P.dur; }
      if(P&&P.kind==='mypunt'){ if(P.hit&&Q.pb!==P){ Q.pb=P; FX.drop(); } }
      else if(P&&P.res&&P.st==='over'&&!Q.over){ Q.over=true; blow(t,now,!!P.res.td); hold('roar',0,.4); const n=P.res.n||0; if(!P.res.td&&!P.res.tb) react(n>=60?.92:n>=40?.8:n>=30?.5:.22); } }
    /* the throw, the ball in the air, the catch */
    const air=S.ball&&S.ball.air, a0=Q.air; if(fresh('air',air)){ if(air.aim&&air.aim.x>999){ FX.kick(); Q.deep=true; } else { Q.deep=!Q.quick&&((air.d||0)>24||(air.dur||0)>1.35); if(!Q.quick) FX.whoosh(air.power||0); if(Q.deep){ ooh((air.dur||1)+.05,.85); Q.fly=S=>!!(S.ball&&S.ball.air); } } }
    else if(!air&&a0){ const h=S.ball&&S.ball.holder; if(S.caught&&h){ FX.catch(a0.power||0,at(h)); buzz(8); const y=h.y||0; if(y>=12) react(y>=25?.66:y>=18?.5:.34); } }
    /* the tackle, and the grass under it */
    if(fresh('fx',S.fx)){ const e=S.fx, k=e.kind||'', b=e.b||{}, a=e.a||{}, t0=e.t0||t, rush=b===S.QB&&!S.carrier&&!S.ret, p=at(b), v=k==='hit'?1:({tackle:.62,wrap:.55,drag:.34,shoe:.24}[k]||.7)+(rush?.18:0)+Math.min(.14,Math.hypot((b.vx||0)-(a.vx||0),(b.vy||0)-(a.vy||0))*.012);
      if(Q.quick) FX.hit(v*.6,p); else { FX.hit(v,p); if(k==='wrap'||k==='drag'||k==='tackle') FX.grab(.5,p); buzz(v>.85?[26,18,34]:16); Q.land=t0+landAt(e); later(Q.land,()=>FX.grass(v,p)); if(k==='shoe') later(t0+.12,()=>FX.slide(.4,p)); } if(v>=1) oh(home?.7:1); if(rush) react(-.72); }
    /* a move with the ball */
    if(fresh('seq',S.seq)){ const n=S.seq.name||'', [v,g]=MOVE[n]||[0,.25], p=at(S.seq.a||S.carrier), t0=S.seq.t0||t; if(/truck/i.test(n)){ FX.truck(v,p); later(t0+.34,()=>FX.grass(.7,p)); } else if(/stiff/i.test(n)) FX.stiff(v,p); else if(v) FX.hit(v,p); else { FX.step(.5,p); later(t0+(/hurdle/i.test(n)?.46:.15),()=>FX.step(.6,p)); }
      if(v) buzz(v>.8?28:14); if(g>=.4&&!home) oh(g*.6); if(home) react(g*.6+.08); }   /* (12-24) for their own man's move the home crowd only cheers: the "ohh" is nearly the boo's sound, and it lay under the cheer on his way to a score */
    /* hands on the ball: a fight for it, a swat, a pick, a man laid out */
    if(fresh('ps',S.ps)){ const k=S.ps.kind||'', p=at(S.ps.b), t0=S.ps.t0||t; if(k==='swat'){ Q.sl=now; FX.slap(p); } else if(k==='pick'){ Q.pick=now; FX.catch(.8,p); } else if(k==='contest') FX.grab(.8,p); if(/dive|drag/i.test(k)) later(t0+.44,()=>FX.slide(.6,p)); }
    if(!S.loose) fresh('loose',null); else if(t>=(S.loose.t0||0)&&fresh('loose',S.loose)) FX.drop();
    /* his feet, one sound to every two yards, once he runs in the open. Nobody left in front of him: the place gets up, louder the nearer he is */
    const c=S.carrier; if(c&&!c.down&&(ph==='live'||ph==='ret')){ if(Q.cx!=null){ const d=Math.hypot(c.x-Q.cx,c.y-Q.cy); if(d<1.5){ Q.step=(Q.step||0)+d; if(Q.step>=2.05){ Q.step=0; const sp=d/Math.max(.004,t-Q.ct); if(sp>5.6&&!Q.quick) FX.step(cl((sp-5)*.05,.05,.2),at(c)); } } } Q.cx=c.x; Q.cy=c.y; Q.ct=t;
      if(c.state!=='dive') Q.dive=false; else if(!Q.dive){ Q.dive=true; later(t+.3,()=>FX.slide(.6,at(c))); }
      if(!(now<Q.look)&&S.P&&!c.fxd){ Q.look=now+100; const y=c.y||0, got=y-(S.ret&&S.ret.at0||0), left=(S.goal||50)-y; let ahead=0, near=0; for(const p of S.P){ if(p.side===c.side||p.down||p.y<y-.5) continue; ahead++; const u=p.y-y; if(u<14&&Math.abs(p.x-c.x)<2.6+u*.75) near++; }
        Q.open=!near&&got>3&&(!S.ret||ahead<3)?Q.open+1:0; if(Q.open>1) Q.seen=now;
        if(Q.quick); else if(home){ const l=cl(1-left/58,0,1), w=Q.open>1?.4+.6*l*l:got>18||now-Q.seen<900?.3:0; if(w) hold('roar',w*HT,.4); else if(H.roar) hold('roar',0,.5); } else if(Q.open>1&&!Q.run){ Q.run=true; oh(.5); hold('wall',0,.3); } } }
    /* the word over the field */
    words(S,s=>{ if(/^touchdown$/i.test(s)){ if(!Q.td) score(S,o,home); return; } if(/^big hit$/i.test(s)){ oh(home?.8:1); if(!home) react(-.6); return; }
      const w=WORD.find(([re])=>re.test(s)); if(!w) return; if(w[2]) w[2](); if(w[1]===-1) buzz([60,40,60]); react(typeof w[1]==='function'?w[1](S):w[1]); });
    /* the whistle, and what everybody makes of it */
    if(ph!=='done') Q.fin=false; else if(!Q.on) Q.fin=true; else if(!Q.fin){ Q.fin=true; Q.on=false; const g=worth(S,dd,home), td=Q.td||g===1, C=S.cr; hold('roar',0,td?.6:.4);
      if(!Q.over){ blow(t,now,td); if(!td) react(Q.film&&!dd&&C?(C.o?Math.max(g,.6):Math.min(g,-.7)):g); else if(!Q.td) score(S,o,home); } }
    /* a kick at the posts: they whistle at a visitor's kicker, the ball hangs, and then it is one thing or the other */
    const K=S.kick; if(!K) Q.kst=null; else { if(K.st!==Q.kst){ if(K.st==='meter'&&!home) boo(.9); if(K.st==='fly'){ FX.kick(); buzz(18); ooh(K.F&&K.F.hang||1.9,K.pat?.5:.9); Q.fly=S=>!!S.kick&&S.kick.st==='fly'&&!S.kick.said; } Q.kst=K.st; Q.ks=false; }
      if(K.st==='fly'&&K.said&&!Q.ks){ Q.ks=true; const F=K.F||{}, near=!K.good&&Math.abs(Math.abs((F.at||0)-(o.FC||0))-3.1)<1.1; if(near) FX.doink(); FX.whistle(); react(K.good?(K.pat?.4:.74):K.pat?-.6:-.8); } }
    { const g=!Q.quick||Math.abs(RG)>=.6?RG:0; RG=0; if(Q.fly&&!Q.fly(S)){ Q.fly=null; down(g,home); } else if(g) answer(g,home); } }
  /* a touchdown: the place first, then the horn, then the band a little behind them. In the other team's house: silence, one corner, and boos */
  function score(S,o,home){ Q.td=true; buzz([40,40,40,40,140]); hold('roar',0,.6); if(Q.conv) return react(.8); react(1); const after=(ms,f)=>setTimeout(()=>{ if(live()&&(S.phase==='done'||S.ret)) f(); },ms);
    if(home) after(450,()=>FX.horn()); else if(R()<.6) after(2300,()=>boo(.7)); if(o.song) after(home?1700:1100,()=>play(o.song,8,home?.9:.5)); }

  /* ── the speaker button ── */
  const ICON=()=>`<svg viewBox="0 0 16 16" width="16" height="16" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M1 6h3v4H1zM4 5h1v6H4zM5 4h1v8H5zM6 3h1v10H6z"/>${on?'<path d="M9 6h1v4H9zM11 4h1v2h-1zM12 6h1v4h-1zM11 10h1v2h-1z"/>':'<path d="M9 6h1v1H9zM10 7h1v2h-1zM11 6h1v1h-1zM9 9h1v1H9zM11 9h1v1h-1zM12 5h1v1h-1zM12 10h1v1h-1zM8 5h1v1H8zM8 10h1v1H8z"/>'}</svg>`;
  function set(b){ on=!!b; asked=on; try{ localStorage.setItem(KEY,on?'1':'0'); }catch(e){} if(on){ session(); start(); } else if(ac){ hush(.05); ac.suspend().catch(()=>{}); } if(typeof document!=='undefined') document.querySelectorAll('[data-snd]').forEach(el=>{ el.innerHTML=ICON(); el.setAttribute('aria-pressed',on); }); }
  const btn=cls=>`<button type="button" class="${cls||'sndb'}" data-snd aria-label="Sound" aria-pressed="${on}" onclick="event.stopPropagation();SND.toggle()">${ICON()}</button>`;
  /* which screen: the game has a stadium round it, the menus do not */
  function stadium(v){ if(v===want) return; want=v; if(crM) crM.gain.setTargetAtTime(v,T(),v?.12:.18); if(v){ side=R()<.5?-.75:.75; if(ac) load(); return; } E=G=0; hum=0; for(const n in H) hold(n,0,.12); V.forEach(c=>fade(c,.12)); V.length=0; }
  /* the screens between plays: good news and bad by the banner's own colour, heard from the stands. A touchdown of theirs in their own place gets
     their song. A crowd that is still at it over the same play is not told twice */
  function news(o,away,them){ if(!live()||!o||/ return$/.test(o.tag||'')) return;   /* a return has just been seen and answered on the field */
    if(/^(extra point|two-point try|sim the rest)$/i.test(o.tag||'')||/^(their ball|kick off)$/i.test(o.btn||'')&&!/onside/i.test(o.tag||'')){ FX.tap(); return; }   /* so has the end of your own drive, a kick or a try after it; and a question is not news */
    const c=String(o.col||''), good=/green/.test(c), bad=/red/.test(c), big=o.art==='td_them'; if(o.art==='td'||(!good&&!bad)) { FX.tap(); return; } if(E<.35&&G<.35){ if(good===!away) cheer(big?1:.7); else groan(.9); } if(big&&away&&them&&!song) play(them,4,.8); }
  /* the end of a game: a win brings the house down and your song; a loss empties it */
  function over(won,away,mine,them){ if(!live()) return; stadium(.7); FX.whistle(true); E=G=0; if(!!won!==!!away) cheer(1); else groan(won?.8:1); if(won||away) setTimeout(()=>play(won?mine:them,won?8:4),1100); }
  /* every button clicks, very quietly */
  if(typeof document!=='undefined') document.addEventListener('click',e=>{ const b=e.target&&e.target.closest&&e.target.closest('button,[role="button"]'); if(b&&!b.hasAttribute('data-snd')) F('tap'); },true);
  const F=(k,...a)=>{ if(live()&&FX[k]) try{ FX[k](...a); }catch(e){} };
  const safe=f=>(...a)=>{ try{ return f(...a); }catch(e){ log('error',String(e&&e.stack||e)); } };   /* a sound that goes wrong never stops the game */
  return { fx:F, watch:safe(watch), idle:safe(dt=>{ last=performance.now(); tick(Math.min(.1,dt||.016),last); }), news:safe(news), over:safe(over), enter:safe(enter), half:safe(half), spin:safe(spin), song:safe((n,b)=>play(n,b)), hush, buzz, cheer:safe(cheer), groan:safe(groan), stadium:safe(stadium), toggle(){ set(!on); if(on) setTimeout(()=>F('tap'),60); }, set, btn, get on(){ return on; }, get ac(){ return ac; },
    /* for the checks: a list of moments [seconds, name, ...how] put through the whole works into a buffer, the way a phone would play it */
    _render(L,sec){ const c=new OfflineAudioContext(2,Math.round(44100*(sec||2)),44100), old={ac,main,fxB,crB,crM,wx,muB,far,white,PW,want,on,SH,E,G,song,lastOh,lastCh,lastBoo,LOG,hum}, V0=V.splice(0), H0={...H}; for(const n in H) delete H[n]; Object.defineProperty(c,'state',{get:()=>'running'}); ac=c; PW=null; want=1; on=true; E=G=0; lastOh=lastCh=-9; lastBoo=-1e9; LOG=song=null; wire();
      const D={cheer,groan,ooh,down,oh,pocket,hold,dip,song:play,drums,enter,boo:v=>{ lastBoo=-1e9; boo(v); },clip:(n,v,o)=>clip(n,{v,...o}),stadium:v=>crM.gain.setTargetAtTime(v,T(),.01)}; let e0=0; try{ for(const [w,k,...a] of L){ SH=w; E=Math.max(0,E-(w-e0)*.15); G=Math.max(0,G-(w-e0)*.17); e0=w; (D[k]||FX[k])(...a); } } finally { ({ac,main,fxB,crB,crM,wx,muB,far,white,PW,want,on,SH,E,G,song,lastOh,lastCh,lastBoo,LOG,hum}=old); V.splice(0,V.length,...V0); for(const n in H) delete H[n]; Object.assign(H,H0); } return c.startRendering(); },
    _compose:compose, _log(b){ const l=LOG; LOG=b?[]:null; return l; }, _parts:PART, _levels:LVL, _mix:MIX, _nodes:()=>({crB,fxB,muB}), _state(){ return {on,E:+E.toFixed(2),G:+G.toFixed(2),HT:+HT.toFixed(2),want,wet,song:!!song,st:ac&&ac.state,files:FILES.filter(f=>BUF[f]).length+'/'+FILES.length,bad:Object.keys(BAD).filter(f=>BAD[f]>2),made:!!roarBuf,voices:V.length,holds:Object.fromEntries(Object.entries(H).map(([k,h])=>[k,+h.l.toFixed(2)]))}; } };
})();
if(typeof window!=='undefined') window.SND=SND;
