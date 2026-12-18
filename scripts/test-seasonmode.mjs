/* SEASON MODE: ONE ACCOUNT, ONE TAB, ONE PAGE THAT CARRIES EVERYTHING IT NEEDS.
 *
 *   ONLY BFT                 seasonAllowed() is true for bft and for nobody else,
 *                            signed out included; the nav button starts hidden
 *   NOBODY ELSE GETS IN      switchTab('season') sends anyone else home, and
 *                            seasonGate() hides the button and empties the page
 *   WHERE IT SITS            right after Build a Manager, so the menu's two
 *                            columns put it under Hot Takes; its colour is the
 *                            same in TAB_COLORS and the three accent rules
 *   THE GAME PAGE            public/season/index.html checks the same sign-in,
 *                            and every file it loads is there
 *
 * Run: node scripts/test-seasonmode.mjs
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { lifter } from './lib/lift.mjs';

const NL = String.fromCharCode(10);
let pass = 0, fail = 0;
const ok = (name, got, want) => {
  const g = JSON.stringify(got), w = JSON.stringify(want);
  if (g === w) { pass++; console.log('  PASS  ' + name); return; }
  fail++;
  console.log('  FAIL  ' + name + NL + '          got  ' + g + NL + '          want ' + w);
};
const appUrl = new URL('../public/app.js', import.meta.url);
const src = fs.readFileSync(appUrl, 'utf8'), idx = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const grab = lifter(appUrl);

/* a stub page: one nav button, the page body, and switchTab recording where it was sent */
const mk = (me, active) => {
  const btn = { style: { display: 'none' } }, body = { innerHTML: '<iframe>' }, sent = [];
  const ctx = vm.createContext({ _me: me, _activeTab: active || 'home', sent,
    document: { querySelector: s => s === '.tab-btn[data-tab=season]' ? btn : null, getElementById: id => id === 'season-body' ? body : null },
    switchTab: n => sent.push(n) });
  vm.runInContext([grab('function seasonAllowed(){'), grab('function seasonGate(){'),
    'this.seasonAllowed=seasonAllowed;this.seasonGate=seasonGate;'].join(NL), ctx);
  return { ctx, btn, body, sent };
};

console.log('every manager with a team (open to the league 11-20)');
ok('bft is let in', mk({ k1: 'bft', teamId: '10' }).ctx.seasonAllowed(), true);
ok('Marathon Men (team 1) are let in', mk({ k1: 'mm', teamId: '1' }).ctx.seasonAllowed(), true);
ok('their team id as a number too', mk({ k1: 'mm', teamId: 1 }).ctx.seasonAllowed(), true);
ok('another manager is too', mk({ k1: 'kunk', teamId: '7' }).ctx.seasonAllowed(), true);
ok('an account with no team is not', mk({ k1: 'test' }).ctx.seasonAllowed(), false);
ok('signed out is not', mk(null).ctx.seasonAllowed(), false);
ok('the button starts hidden in the page', /<button class="tab-btn" data-tab="season"[^>]*style="display:none"/.test(idx), true);

console.log(NL + 'nobody without a team gets in');
{ const s = mk({ k1: 'kunk', teamId: '7' }); s.ctx.seasonGate(); ok('a manager sees the button', s.btn.style.display, ''); }
{ const s = mk({ k1: 'test' }); s.ctx.seasonGate(); ok('no team: no button', s.btn.style.display, 'none'); ok('and the page is emptied', s.body.innerHTML, ''); }
{ const s = mk(null, 'season'); s.ctx.seasonGate(); ok('signing out while on it goes home', s.sent, ['home']); }
ok('switchTab turns everyone else away before anything renders',
  /function switchTab\(name\)\{\s*if\(name==='season'&&!seasonAllowed\(\)\) name='home';/.test(src), true);
ok('switchTab renders it', /if\(name==='season'\) renderSeason\(\);/.test(src), true);
ok('every sign-in and sign-out passes the gate', /function applyMe\(\)\{\s*seasonGate\(\);/.test(src), true);

console.log(NL + 'where it sits');
ok('right after Build a Manager, so it lands under Hot Takes',
  /data-tab="bam"[^\n]*\n[^\n]*\n\s*<button class="tab-btn" data-tab="season"/.test(idx), true);
ok('the tab is named', /TAB_LABELS=\{[^}]*season:'GFL Seasons'/.test(src), true);
const hex = (src.match(/TAB_COLORS=\{[^}]*season:'(#[0-9A-Fa-f]{6})'/) || [])[1];
ok('one colour everywhere', [hex, idx.includes(`.tab-btn[data-tab=season]{--tc:${hex};}`), idx.includes(`html[data-tabaccent=season]{--h1a:${hex};`),
  idx.includes(`[data-tabaccent=season]{--accent:${hex};`)], ['#5BC489', true, true, true]);
ok('it has a page to land on', /<div class="tab-page" id="page-season">/.test(src), true);

console.log(NL + 'the game page');
const page = fs.readFileSync(new URL('../public/season/index.html', import.meta.url), 'utf8');
ok('it checks the same sign-in itself (a team)', /localStorage\.getItem\('gfl-me'\)[\s\S]{0,300}const full=!!me&&!!me\.teamId/.test(page), true);
ok('and anyone without one gets nothing of a season', /QUICK_ONLY=!full;/.test(page), true);
const wanted = [...page.matchAll(/<script src="([^"/][^"]*)"/g)].map(m => m[1]).concat([...page.matchAll(/j\('([^']+\.json)'\)/g)].map(m => m[1]));
ok('it loads its eight scripts (the tag icons first, the painted players right after the sprites) and six data files (the new ratings and each defense\'s real ten with them)', wanted.length, 14);
ok('the painted players load between the sprites and the engine', /<script src="sprites\.js"><\/script>\n<script src="painted\.js"><\/script>\n<script src="engine\.js"><\/script>/.test(page.replace(/\r\n/g, '\n')), true);
ok('every one of them is there', wanted.filter(f => !fs.existsSync(new URL('../public/season/' + f, import.meta.url))), []);
/* 11-25: the play clock waits for Next; the QB sets before a throw; screens; drawn routes in quick games only */
const eng = fs.readFileSync(new URL('../public/season/engine.js', import.meta.url), 'utf8'), mat = fs.readFileSync(new URL('../public/season/match.js', import.meta.url), 'utf8');
ok('the engine asks the painted players for each man it draws', [eng.includes('if(window.paintedFrame){ const q=paintedFrame(p,st,fr,face,S.t,lift,'), eng.includes('function face8(vx,vy,cur){')], [true, true]);
const pnt = fs.readFileSync(new URL('../public/season/painted.js', import.meta.url), 'utf8');
ok('the painted players warm up a picture at a time in free time, resting twice as long after each, never all at once as the page opens (12-06: it froze iPhones for seconds)', [pnt.includes('timeRemaining:()=>8'), pnt.includes("window.addEventListener('load',warmGo,{once:true})"), pnt.includes('setTimeout(()=>later(warm),Math.max(8,2*(performance.now()-t0)))')], [false, true, true]);
ok('the tackle and catch scenes wear the kits the two sides have on now, kept per kit and only for the kits in use, the muddy ones too (12-06: jerseys changed colour in the scenes from the second game on, and after a replay; 12-08 mud)', [pnt.includes("const ik=e.key+'|'+k+'|'+si"), pnt.includes('const kk=c||NOKIT; let by=SIMG.get(kk);'), pnt.includes('const live=new Set(Object.values(KIT)); for(const q of [...SIMG.keys()]) if(!live.has(q)) SIMG.delete(q)')], [false, true, true]);
/* 12-06: a man in motion took up to three seconds to get going (v1028 eased him up over the whole motion); now he's at
   the play's pace within half a second, and never faster than he can run, the jet included on his curve back and across */
{ const grabE = lifter(new URL('../public/season/engine.js', import.meta.url)), M = vm.createContext({ JET_Y: -2.5 });
  vm.runInContext([(eng.match(/const MOT_UP=[^;]*;/) || [''])[0], grabE('function motPace(d,T,vmax){'), grabE('function motDist(t,v){'), grabE('function jetAt(J,x0,x1,s){'),
    'this.motPace=motPace; this.motDist=motDist; this.jetAt=jetAt;'].join(NL), M);
  const speed = (t, v) => (M.motDist(t + 1e-4, v) - M.motDist(t, v)) / 1e-4, r2 = x => Math.round(x * 100) / 100;
  const jp = M.motPace(15.5, 1.05, 6.4), mo = M.motPace(3.9, .55, 6.4), slow = M.motPace(1, 1, 6.4);
  ok('a long motion (jet play action) is at his top speed and done in about two and a half seconds, not three and a half', [jp.v, jp.T < 2.6, speed(.3, jp.v) >= .9 * jp.v, speed(.5, jp.v) <= jp.v + 1e-6], [6.4, true, true, true]);
  ok('a quick motion runs flat out, and a motion slower than his top speed keeps the play\'s own time', [mo.v, r2(mo.T), r2(slow.T), slow.v < 2], [6.4, .73, 1, true]);
  let fast = 0, t = 0, p = [-9.5, -.6], end = null; const J = { y0: -.6 };
  for (; t < 3; t += 1 / 120) { const [x, y, there] = M.jetAt(J, -9.5, -3.4, M.motDist(t, 6.4)); fast = Math.max(fast, Math.hypot(x - p[0], y - p[1]) * 120); p = [x, y]; if (there) { end = [r2(t), x, y]; break; } }
  ok('the jet is flat out on his way back and across, never faster than his top speed, and gets to his spot in about a second', [fast <= 6.4 * 1.01, end && end[0] < 1.3, end && end.slice(1)], [true, true, [-3.4, -2.5]]); }
ok('the play clock does not run while a result waits for Next', mat.includes("preTick(dt){ if(M.poss!=='me'||!M.run||M.stop||M.pend||"), true);
ok('a throw tapped before the QB is set waits for him', eng.includes('if(S.t<(S.setT||0)){') && eng.includes('S.setT={under:.8,pistol:.65}[S.form]||.55'), true);
ok('both screens send three linemen out', [eng.includes("scr:{who:'RB'"), eng.includes("scr:{who:'TE'")], [true, true]);
ok('the screen setup sits after the run-play else, not inside it', eng.indexOf('if(!PL.jet) S.jet=null;') < eng.indexOf('S.scr=null; if(!runCall&&PL.scr)'), true);
ok('drawing routes works in every mode, before the snap of a pass play', eng.includes("function drawOK(){ return S.phase==='pre'&&!S.runCall&&!S.jet; }"), true);
ok('head to head overtime is college overtime too', mat.includes('function pvpOtNext()') && mat.includes('college:true,first,had:{a:0,b:0}'), true);
ok('screen receivers wait at their spot', eng.includes('w.settle=true;') && eng.includes('return p.settle?inb(x,y):routeTail('), true);
ok('head to head films: one doc per player per game, checkpoint after every play, the other side deleted at the end (by a player, never a spectator)', [mat.includes("const filmId=(id,role)=>PVP_NS+'film_'+id+'_'+role"), mat.includes("ddMe(); bug(); if(GAME.refresh) GAME.refresh(); if(M.pvp&&M.pvp.mine) pvpCk(); },"), mat.includes('if(M.pvp&&!M.pvp.spec){ const P=M.pvp; pvpFilmDel(P);')], [true, true, true]);
ok('a reopened game picks its drive up from the checkpoint', mat.includes('if(ck) return pvpResume(ck,') && mat.includes('return pvpMyTurn(yd,tr,last?'), true);
ok('the engine records only when told to (head to head), from the hike', eng.includes('if(FILMON) recStart();') && eng.includes('if(REC) recTick(rdt); }'), true);
ok('clips: a Clip button on the result bar, its choices only on tap, the last five plays kept', [mat.includes('window.CLIP={btn:clipBtn,menu:clipMenu,make:clipMake};'), eng.includes("typeof CLIP!=='undefined'?CLIP.btn():''"), eng.includes('if(CLIPS.length>5) CLIPS.shift();')], [true, true, true]);
ok('the result-screen buttons never wire a button that is not there', eng.includes("if($('#away')) $('#away').onclick=") && eng.includes("if($('#scr')) $('#scr').onclick="), true);
ok('a two-point try takes no time off the clock', mat.includes("liveTick(dt){ if(M.poss==='me'&&!M.conv) tick(dt); }"), true);
ok('Gabe Davis: 99 in all four, purple, still a Legend', [fs.readFileSync(new URL('../public/season/index.html', import.meta.url), 'utf8').includes('PURP_IDS=new Set([4243537])'), fs.readFileSync(new URL('../public/season/index.html', import.meta.url), 'utf8').includes("if(isPurp(p)){ p.r=99; if(p.a) p.a=p.a.map(()=>99); p.tag='Gabe'; }"), eng.includes('ctx.strokeStyle=p.purp?PURPC:TIERC[TIER(p.r)];')], [true, true, true]);
{ const pv=fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url), 'utf8');
  ok('head to head has a Gabe game: five Gabes, a 99 Legend defense, no draft, made only there', [pv.includes("['gabe','Gabe game']"), pv.includes("return [mk('QB',2023),mk('RB',2023),w1,w2,mk('TE',2022)];") && pv.includes("r:99,a:[99,99,99,99].map((v,i)=>i===SPI[pos]?96:v)"), pv.includes("return Object.assign({},d,{r:99,a:[99,99,99,99]});"), pv.includes("if(rules.mode==='gabe'){")], [true, true, true, true]); }
ok('the turn badge (12-18): checked on any page and on coming back to the app, every two minutes while waiting on the other manager, and shown on the menu button too', [
  src.includes('const GS_INV_GAP=60*1000;'), src.includes("if(name!=='season'){ try{ gsInvPoll(); }catch(e){} } try{ gsWaitSync(); }catch(e){}"),
  src.includes('const GS_WAIT_GAP=2*60*1000;'), src.includes("if(document.visibilityState==='visible'&&_activeTab!=='season'){ try{ gsInvPoll(); }catch(e){} }"),
  src.includes("e.className='nav-gs-badge'; nb.insertBefore(e,nb.firstChild);"), idx.includes('#floatnav #tab-dd-btn.has-gs{width:auto;}')], [true, true, true, true, true, true]);
{ const rd=n=>fs.readFileSync(new URL('../public/season/'+n, import.meta.url), 'utf8'), pv=rd('pvp.js'), tr=rd('tour.js'), mt=rd('match.js'), ix=rd('index.html');
  ok('head to head and tournaments have a Bank (12-18): the five tiers are spent one spot at a time, the defense spun as ever', [
    pv.includes("['pack','One pack'],['bank','Bank'],['gabe','Gabe game']"), tr.includes("['pack','One pack'],['bank','Bank'],['gabe','Gabe game']"),
    pv.includes("(R.mode==='pack'||R.mode==='bank')&&tot!==5?' disabled'"), tr.includes("ok=inv&&((R.mode!=='pack'&&R.mode!=='bank')||tot===5)"),
    pv.includes("PVP_BANK={packs:tz}; PVP_FORCE=[null,null,null,null,null,rules.dst&&rules.dst!=='any'?rules.dst:null]"), pv.includes("(R.mode==='bank'?'Bank: ':'One pack: ')"),
    mt.includes('&&DR.i<5&&') && mt.includes('return stageBank();'), mt.includes('function stageBank(){'), (pv.match(/PVP_FORCE=null; PVP_BANK=null;/g)||[]).length===5,
    ix.includes('.pvb button:disabled .pk{opacity:.3;}'), ix.includes('.mu.pv .qs-seg[data-k=mode] button:last-child:nth-child(odd){grid-column:1/-1;}')], Array(11).fill(true)); }
{ const pv=fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url), 'utf8'), line=pv.slice(pv.indexOf('const pvpGone='), pv.indexOf('\n', pv.indexOf('const pvpGone=')));
  const gone=new Function('pvpFinSeen', line+' return pvpGone;')(x=>!!x.seen);
  ok('head to head (12-15): a declined invite leaves the list, at once for whoever declined and after one look for whoever sent it; everything still going, and a final not seen yet, stays',
    [{st:'declined',role:'b'},{st:'declined',role:'a'},{st:'declined',role:'a',seen:1},{st:'invited',role:'b'},{st:'invited',role:'a'},{st:'active',role:'b'},{st:'done',role:'b'},{st:'done',role:'b',seen:1}].map(gone), [true,false,true,false,false,false,false,true]);
  ok('the live head-to-head file and the copy it is built from match', pv===fs.readFileSync(new URL('../docs/season-mode/v6-pvp.js', import.meta.url), 'utf8'), true); }
ok('a timeout can be called from the result screen', eng.includes('done&&C.run&&C.tos>0?'), true);

const teams = JSON.parse(fs.readFileSync(new URL('../public/season/teams.json', import.meta.url), 'utf8'));
ok('a blitz never takes the back off a route his play gives him (motion screen, 12-04)', [eng.includes("RB.route=null; RB.role='protect'; } }   /* not on a screen to him"), eng.includes("if(!RB.route) RB.role='protect';")], [false, true]);
ok('open men (12-06): a blitzing backer never leaves his man; the back has a man in the blitz; man on a wide man lines up over him; zone backers take an angle and see a back swinging out', [eng.includes("free=LB.filter(l=>l.role==='zone'||l.role==='spy')"), eng.includes("if(look==='blitz'&&!runCall&&RB.route){"), eng.includes('[...LB,...SF].forEach(d=>{ const m=d.role===\'man\'&&d.man; if(!m||Math.abs(m.x)<5.5) return;'), eng.includes('lead=gap>3?Math.min(1.1,gap/Math.max(4,p.vmax)):.25'), eng.includes('rbOut=r=>r.y>-2.5||(Math.abs(r.x)>5&&r.y>-4.5)')], [true, true, true, true, true]);
ok('zones hold (12-06): deep men handed off, a zone blitzer swapped for a dropping end who is not blocked, and two-deep safeties rob underneath', [eng.includes('const handed=r=>r.y>p.spot[1]+4.5&&'), eng.includes('||cov(p.carry)||handed(p.carry))) p.carry=null;'), eng.includes("free=LB.filter(l=>l.role==='zone'||l.role==='spy')"), eng.includes("if(!runCall&&rushers.length) pairs.forEach(pr=>{ if(pr[1].role==='zone')"), eng.includes("else if(!deep&&p.pos==='S'&&p.spot[0]!==0&&seen>1.1+.3*(1-Df(p,'cov')))")], [true, true, true, true, true]);
ok('checkdowns (12-07): the backers on the tight end and the back trade them by the side each is heading, a second ahead; a backer well off his man takes an angle', [eng.includes('function banjo(p,seen){'), eng.includes('if(Math.abs(ax-bx)>1.5&&(p.x<q.x)!==(ax<bx)){'), eng.includes("else if(p.role==='man'){ banjo(p,seen);"), eng.includes("lead=p.pos!=='CB'&&gap>3?Math.min(1.1,gap/Math.max(4,p.vmax)):0")], [true, true, true, true]);
ok('coverage (12-07b): man on the tight end and the back is paired at the snap by where they line up, and a back drawn a route in the blitz look gets a backer', [eng.includes('function manAtSnap(){'), eng.includes('function snap(){ manAtSnap();'), eng.includes("if(S.look==='blitz'&&RB&&RB.route&&!S.P.some(d=>d.side==='d'&&d.man===RB)){")], [true, true, true]);
ok('coverage (12-07b): no half-speed freeze at every corner of a route (the press jam keeps its own)', [eng.includes('d.stall=S.t+.12+rr*.8'), eng.includes('c.stall=t+1.05; c.stallHard=t+.5;')], [false, true]);
ok('coverage (12-07b): someone further off the back than the backer does not keep him off; the flat has an owner in zone', [eng.includes('(q.man===b||q.carry===b)&&dist(q,b)<=dist(p,b))){'), eng.includes('THE FLAT HAS AN OWNER'), eng.includes("S.look!=='prevent'&&p.spot&&seen>.3+.4*(1-Df(p,'cov'))")], [true, true, true]);
{ const pvp = fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url), 'utf8');
  ok('head-to-head (12-07): no score beside Your move / Their move, only on Final; watching a drive, the down line shows whose ball and not the result till the recap', [pvp.includes(":yours?'Your move':'Their move');"), pvp.includes("move'+(sc"), pvp.includes("'Final '+sc"), mat.includes("$('#dd').innerHTML='<span><b class=\"dn\">'+(lab?lab:P.spec?esc(ini(nm))+' ball':'Their ball')+'</b></span>';"), mat.includes("'Their ball')+'</b> '+esc(p.call")], [true, false, true, true, false]); 
  ok('two-point tries (12-10): saved as a play of their own with film, played in the replay and Watch as the try, never a drive play or the way the drive ended', [mat.includes("else if(M.pvp&&M.pvp.mine) pvpRec({from:M.yd,to:good?100:M.yd,kind:'two',good,"), mat.includes("if(!own&&!stPlay(p)) MATCH.cpuTick(p.s||5,p); }"), mat.includes("const PL=d.plays.filter(p=>p.kind!=='two'&&p.kind!=='pat'&&p.kind!=='ret'&&p.kind!=='onside'), L=PL[PL.length-1]||{};"), mat.includes("(lab?' · '+lab.toLowerCase():' · play '+pi+' of '+NP)")], [true, true, true, true]);
}
ok('a replay shows every play with its own result (12-07): the film takes the words as the play ends, never off the screen, and a quick Next keeps the old words off the next play', [eng.includes("res:R.res||''"), eng.includes('if(REC) REC.res=resOf(); if(MATCH) MATCH.played(S.result);'), eng.includes('if(S.result!==R0) return;'), eng.includes("res:((document.querySelector('#res')")], [true, true, true, false]);
ok('every crest it names is there', teams.filter(t => t.logo && !fs.existsSync(new URL('../public/season/' + t.logo, import.meta.url))).map(t => t.name), []);

/* ANIMATIONS AND WEATHER (12-08 round, live 12-10) */
{ const eng = fs.readFileSync(new URL('../public/season/engine.js', import.meta.url), 'utf8');
  ok('mud only in the rain or snow, and every game starts clean', [eng.includes('function mudAdd(P){ if(!P||!S.home||!(S.home.rain||S.home.snow)) return;'), eng.includes('setHome(h){ S.home=h; if(h&&!h.wind) h.wind=windGen(h); DIRT=new Map();')], [true, true]);
  ok('breath shows only in the snow, and not on a man lying down', eng.includes("if(S.home&&S.home.snow&&!LYING.has(st)&&st!=='slide'&&st!=='tdFall') breath(p,x,y,face,lift,st,fr);"), true);
  ok('a first-down dance only on a first down of 10 yards or more, two in three', [eng.includes('A.dance=yards>=10?fdPick():null;'), eng.includes("ch=L&&L.cele==='all'?1:L&&L.cele==='off'?0:.67;")], [true, true]);
  ok('a touchdown celebration is one of twelve, a return has no high five', [eng.includes("const TDC=['celebrate','spike','dance','bow','sky'], TDALL=TDC.concat(FDC,['highFive']);"), eng.includes('return r(noFive?TDALL.slice(0,-1):TDALL); }')], [true, true]);
  /* (combined test copy) the read plays, returns, onside kicks and the kick meter are in this one */ }

/* THE DAILY DRILL (12-08) */
{ const sea = fs.readFileSync(new URL('../public/season/season.js', import.meta.url), 'utf8');
  ok('the daily drill is the same on every phone: its own numbers from the date (Eastern), no sort with a random comparator', [sea.includes("const drillDay=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/New_York'});"), sea.includes('function drillRng(day){'), sea.includes("const tiers=['legend','gold','gold','silver','bronze']; for(let i=tiers.length-1;i>0;i--)"), /function drillToday\(\)[\s\S]{0,2600}sort\(\(\)=>/.test(sea)], [true, true, true, false]);
  ok('the drill always takes a touchdown (the kick is only offered on fourth down)', sea.includes('const def=pick([4,4,5,4,5,4]),'), true);
  ok('one try a day: it counts from the start, and a second tap opens the board', [sea.includes('S.days[T.day]={start:Date.now()}; drillSave(S);'), sea.includes('if(S.days[T.day]) return drillBoard(T.day);')], [true, true]);
  ok('every way the drill drive ends goes to its result: their ball, an onside kick, the clock, a touchdown', [mat.includes('function cpuDrive(yd,kick){ if(M.drill) return drillEnd();'), mat.includes('function onside(){ if(M.drill) return drillEnd();'), mat.includes('M.pend=null; M.run=false; if(M.drill) return drillEnd();'), mat.includes('function tdPend(body){ if(M.drill) return banner(')], [true, true, true, true]);
  ok('the home fits the frame under the app nav (12-11): wordmark first, then the column scales; no league chip', [sea.includes('function hmFit(){'), sea.includes('paintArt(); hmFit();'), sea.includes('<span class="hm-lg">')], [true, true, false]);
  ok('on the home only, the frame runs up behind the app nav and the column starts under it (12-11)', [sea.includes("function hmSay(){"), sea.includes("new MutationObserver(()=>hmSay())"), sea.includes("setProperty('--app-top'"), sea.includes("e.data.gfl!=='season-inset'")], [true, true, true, true]);
  { const app=fs.readFileSync(new URL('../public/app.js', import.meta.url),'utf8'), idx=fs.readFileSync(new URL('../public/index.html', import.meta.url),'utf8');
    ok('switching to the Seasons tab moves nothing (12-11): the tab fades without a slide, the game knows the nav from its first paint, the home shows once fitted', [idx.includes('#page-season.tab-page.active{animation:fadein-o'), app.includes("'&top='+(nb+6)"), app.includes("postMessage({gfl:'season-inset',top:t+6}"), sea.includes("get('top')"), sea.includes("F.classList.add('ok')")], [true, true, true, true, true]); }
  { /* (user 12-11: a Burner had his Hands lit, 155 cards like it) each card lights the rating its tag names */
    const line=mat.split('\n').find(l=>l.startsWith('const TAG_AT=')), TAG_AT=new Function(line.replace('const TAG_AT=','return ').replace(/;$/,''))();
    const br=fs.readFileSync(new URL('../docs/season-mode/build-ratings.mjs', import.meta.url),'utf8'), TG=new Function('return '+br.match(/const TAGS = (\{[\s\S]*?\});/)[1])();
    const R=JSON.parse(fs.readFileSync(new URL('../public/season/ratings.json', import.meta.url),'utf8')), tagged=Object.values(R).filter(r=>r.t);
    ok('each tag lights its own rating: the map matches the tag rule, every card', [Object.entries(TG).every(([pos,L])=>L.every((n,i)=>TAG_AT[n]===i)), tagged.length>600&&tagged.every(r=>TAG_AT[r.t]!=null), mat.includes('lit=litOf(p,a,fx)'), fs.readFileSync(new URL('../public/season/season.js', import.meta.url),'utf8').includes('lit=litOf(p,a,fx)')], [true,true,true,true]);
    ok('his tag shows on the roster after the draft and reaches the field in every mode (saved h2h teams, old films)', [mat.includes('<span class="rtag t-'), eng.includes('p.tag=tagOf(w); });'), eng.includes('if(opt.five) filmTags(F,opt.five)'), mat.includes('five:own?(M.lineup'), fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url),'utf8').split('p.r=q.r; if(q.tag) p.tag=q.tag;').length===3], [true,true,true,true,true]); }
  { /* (user 12-11) "you need to be able to see everything that your opponent does": kicks on the meter, the try as it went, Gabe's star */
    const pv=fs.readFileSync(new URL('../public/season/pvp.js', import.meta.url),'utf8'), tg=fs.readFileSync(new URL('../public/season/tags.js', import.meta.url),'utf8');
    ok('your extra point goes on the drive with how it was kicked, and their kicks play back on the meter (h2h and tournaments)', [mat.includes("kind:'pat',good,call:good?'Extra point good'"), mat.includes('...kkOf(K)}); pvpCk(); }'), mat.includes('d:dist,...kkOf(K)'), mat.includes("(p.kind==='pat'||p.kind==='fg')&&p.kk&&GAME.kickShow"), eng.includes('kickShow(o,cb){'), eng.includes('kickAbort(){'), eng.includes('MATCH.kick(Kk.d,Kk.good,Kk)'), mat.includes("p.kind==='two'||p.kind==='pat'||p.kind==='ret'")], [true,true,true,true,true,true,true,true]);
    ok('a stopped two-point try says so, never "No extra point"', [mat.includes('function tryLine(d,pts)'), mat.includes('sub:tryLine(d,them)'), mat.includes('sub:tryLine(d,pts)'), mat.includes("them===7?'Extra point good.':'No extra point.'")], [true,true,true,false]);
    ok('Gabe Davis wears his own star at every spot, old Gabe games too', [tg.includes('"Gabe"'), pv.includes("tag:GABE_TAG}"), eng.includes("isPurp(w))?'Gabe'"), fs.readFileSync(new URL('../public/season/index.html', import.meta.url),'utf8').includes("p.tag='Gabe'")], [true,true,true,true]);
    ok('onside kicks come back one time in twenty', [/const rec=Math\.random\(\)<\.05,/.test(eng)], [true]); }
  { /* (user 12-11) a team on the wheel: tap a side of the scoreboard; the tournament's Teams tab */
    const sea=fs.readFileSync(new URL('../public/season/season.js', import.meta.url),'utf8'), tr=fs.readFileSync(new URL('../public/season/tour.js', import.meta.url),'utf8');
    ok('each scoreboard side (logo, timeouts, score) is one button that opens that team on the wheel', [mat.includes('<button class="tmb" aria-label="See'), mat.includes('onclick="MATCH.team(${me?0:1})"'), mat.includes('team(i){ teamWheel(i); }'), mat.includes("${wheelHTML(five,dst,M.lgGame)}<button class=\"btn w\" id=\"tmw-both\">Both teams</button>"), page.includes('.bug .tmb{position:relative;')], [true,true,true,true,true]);
    ok('the wheel: five and the defense as cards, snapping to the middle, as they are today (Gabe\'s star)', [sea.includes('function wheelHTML(five,dst,lg)'), sea.includes('function wheelOn(root)'), sea.includes("if(isPurp(o)) o.tag='Gabe';"), page.includes('scroll-snap-type:x mandatory'), sea.includes("!o.noSta?")], [true,true,true,true,true]);
    ok('the tournament hub has a Teams tab on the right, every team on its wheel, yours first', [tr.includes("['ld','Leaders','leaders'],['tm','Teams','teams']]"), tr.includes('function tTeamsHTML(T)'), tr.includes("if(TOUR_TAB==='tm'){ wheelOn($('#tr-root'));"), tr.includes("teams:['............'")], [true,true,true,true]); }
  { /* (user 12-11) corners and safeties run 90 to 96, real ten and made-up ten alike */
    const g=fs.readFileSync(new URL('../public/season/engine.js', import.meta.url),'utf8');
    ok('a kick ends the clip still recording (no extra point on the end of a touchdown clip)', [g.includes("if(REC) recEnd();") && /function fgStart\(d,pat,rep\)\{[^\n]*\n[^\n]*\n[^\n]*\n    if\(REC\) recEnd\(\);/.test(g)], [true]);
ok('spectacular plays: never more than 20% of the moment (Rocket and Laser together too)', [g.includes("SPEC_CAP=.2;")], [true]);
ok('leaving mid-play (12-13): a play, kick or return that starts rewrites the head-to-head save as if it went badly; the leave note says so', [eng.includes("function snap(){ manAtSnap(); if(!FP&&typeof MATCH!=='undefined'&&MATCH.act) MATCH.act('snap');"), eng.includes("if(!pat&&!rep&&!FP&&typeof MATCH!=='undefined'&&MATCH.act) MATCH.act('fg',{d});"), /function pvpAct\(kind,o\)/.test(mat)&&/if\(P\) pvpAct\('ret'/.test(mat)&&/pvpAct\('onside'\)/.test(mat)&&/pvpAct\('pat'\)/.test(mat), /act\(kind,o\)\{ pvpAct\(kind,o\); \}/.test(mat), mat.includes("if(M.stop) return after(()=>{});"), !/starts over when you come back/.test(fs.readFileSync(new URL('../docs/season-mode/v6-season.js', import.meta.url),'utf8'))], [true,true,true,true,true,true]);
ok('the plays come back whenever the buttons are drawn with no kick or return running, and after any replay', [g.includes("if(!S.kick&&!S.ret){ const cl=document.getElementById('calls'); if(cl&&cl.style.visibility==='hidden') cl.style.visibility=''; }"), g.includes("if(!S.kick){ const cl=document.getElementById('calls'); if(cl) cl.style.visibility=''; }   /* (12-13)")], [true,true]);
ok('old clips stop where a kick starts', [g.includes("const ci=F.fr.findIndex((fr,i)=>i>0&&fr.s&&fr.s.phase==='kick');")], [true]);
ok('each carrier uses his own four ratings: QB Escape, WR Route running, TE half Speed; power RB Power, TE best of Blocking/Contested, WR half Contested', [g.includes("const elOf=c=>!c?.25:c.pos==='RB'?A(c,1):c.pos==='QB'?A(c,3):c.pos==='WR'?A(c,1):c.pos==='TE'?A(c,2)*.5:.25,"), g.includes("pwOf=c=>!c?0:c.pos==='RB'?A(c,2):c.pos==='TE'?Math.max(A(c,0),A(c,3)):c.pos==='WR'?A(c,3)*.5:0,"), !/A\(c,1\)\*\.5|A\(c,3\)\*\.7/.test(g)], [true,true,true]);
ok('12-13 coverage (user): the ball keeps its speed; a ball landing in front of a defender, at any depth, and the nearest free man within 5 yds: he breaks early and drives on it (1.5x acceleration); reach 1.25 + hawk', [/BALLK/.test(g), g.includes('tgt:laser?tg:null,nearI};'), g.includes("const drv=(ballAir.to.y<p.y-.5||S.P[ballAir.nearI]===p)&&p.pos!=='DL';"), g.includes('if(drv) p.drive=t; }'), g.includes('else if(p.drive===t){ const a0=p.acc; p.acc=a0*1.5; steer(p,tx,ty,dt,vmax); p.acc=a0; }'), g.includes('Rd=1.25+hw*.35,')], [false,true,true,true,true,true]);
ok('12-13 tuning (user): dives 2 in 10 and land about twice as often; return pancakes 1.5% and the blocker stays on the man he put down, taking him again when he gets up', [g.includes('(p.dived=true,Math.random()<.2)'), g.includes("base*(.8+.4*Df(p,'tkl'))"), g.includes('if(!again&&Math.random()<.015+Math.max(0,b.r-d.r)/220)'), g.includes('b.hold=d;')&&g.includes('engage(b,h,true)'), /p\.bite=|biteDir/.test(g)], [true,true,true,true,false]);
ok('the shuffle: every juke rolls the juke odds for each free man in front; the winner slides and tackles plainly, the loser is left and, if he reaches him, the juke scene plays; linemen never shuffle; the loser still shows it, planted the wrong way (user 12-14)', [g.includes('dust(c,7,-dir*2.5); shuffle(c,dir,fx,fy); } }'), g.includes("for(const p of S.P){ if(p.side!=='d'||p.pos==='DL'||p.down||"), g.includes('if(Math.random()>=tkOk(p,el)*(1-JUKE(el))){ p.mirL=c.juke;'), g.includes('p.mirL=c.juke; p.plantUntil=t+.2; p.plantDir=-dir; p.mir=t+.3; p.mirC=c; dust(p,4,dir*2);'), (g.match(/if\(p\.mirL&&t<p\.mirL\)\{ if\(dist\(p,[cR]\)<\.95&&\(!p\.tried\|\|t-p\.tried>\.5\)\)\{ p\.tried=t;[^\n]*\n?[^\n]*if\(move\([cR],p,0,/g)||[]).length, (g.match(/&&!\(p\.mirW&&t<p\.mirW\)/g)||[]).length], [true,true,true,true,2,2]);
ok('corners and safeties: speed floor 92, cap 96, on every defense', [g.includes("const DB_SPD=(pos,v)=>(pos==='CB'||pos==='S')?clamp(v,92,96):v;"), g.includes('s.spd=DB_SPD(pos,clamp(Math.round(m.spd),40,99));'), g.includes('m.s.spd=DB_SPD(m.pos,spdReal(m.pos,m.s.spd));')], [true,true,true]); }
ok('12-13 zone (user: guys getting open a lot): a deep-third corner plays tighter over the top (safeties as before); the quick-read corner and the robber come down to 1.5 yds over a short route (was 3)', [eng.includes("p.pos==='CB'?deep.y+Math.max(0,p.mvy)*.2+(seen>1.6?.6:1.5):deep.y+Math.max(0,p.mvy)*.45+(seen>1.6?1:2.4);"), (eng.match(/ty=sh\.y\+1\.5\+Math\.max\(0,p\.mvy\)\*\.3;/g)||[]).length, eng.includes('ty=sh.y+3+Math.max(0,p.mvy)*.3;')], [true,2,false]);
ok('12-14 corners 40% closer (user: "still seeing outside corners play off a lot", "make it 40%"): a deep-zone corner lines up 40% closer and keeps 40% less on a quick route, never on the goal line or in prevent', [eng.includes("hitWide:1,cbCush:.6};"), eng.includes("if(KNOB('cbCush',1)!==1&&look!=='goalline'&&look!=='prevent') CB.forEach(c=>{ if(c.role==='deep'&&c.y>=4) c.y=Math.max(3,c.y*KNOB('cbCush',1)); });"), eng.includes("Math.max(o.y+6*(S.look==='prevent'||S.look==='goalline'?1:KNOB('cbCush',1)),p.y-.2)")], [true,true,true]);
/* (12-16) the defense learns your game: the lean itself, run on real strings of calls */
{ const a=eng.indexOf('function leanOf(){'), b=eng.indexOf('function callCoverage(){'), lean=c=>new Function('KNOB','clamp','MATCH','window',eng.slice(a,b)+' return leanOf();')((k,d)=>d,(v,l,h)=>Math.max(l,Math.min(h,v)),{M:{calls:c}},{}), x=c=>{ const r=lean(c); return [r.run>.05,r.run>.8,r.pass>.05,r.pass>.8]; };
  ok('12-16 the defense leans on what you call (user: "make a balanced offense the best path"): nothing to start, nothing at an even mix, hard against all runs or all passes', [x(''),x('RPRPRPRPRPRPRPRPRPRP'),x('R'.repeat(20)),x('P'.repeat(20))], [[false,false,false,false],[false,false,false,false],[true,true,false,false],[false,false,true,true]]);
  ok('12-16 it forgets: twelve throws after twenty runs and it has stopped expecting the run', lean('R'.repeat(20)+'P'.repeat(12)).run, 0);
  ok('12-16 downs anyone would have guessed (small letters) count less', lean('P'.repeat(8)+'r'.repeat(8)).s<lean('P'.repeat(8)+'R'.repeat(8)).s, true); }
{ const m=fs.readFileSync(new URL('../docs/season-mode/v6-match.js', import.meta.url),'utf8'), a=m.indexOf('const codeOf='), b=m.indexOf('function pvpInit('), calls=new Function('M',m.slice(a,b)+' return pvpCalls();');
  const p=(kind,call,rp)=>({kind,call,...(rp?{rp}:{})}); ok('12-16 head to head it reads your own drives in the game, older ones with no letter too, never theirs and never kicks', calls({pvp:{role:'b',doc:{drives:[{by:'b',plays:[p('run','Run, 5'),p('loss','Sacked, -6'),p('punt','Punt')]},{by:'a',plays:[p('pass','Pass, 9')]},{by:'b',plays:[p('run','Run, 3','r')]}]},plays:[p('pass','Pass, 4','P')]}}), 'RPrP'); }
ok('12-14 scoring (user: scores in the hundreds, "make these like regular games again"): pass rush x2, pressure x2 less 80% at 99 escape, backers and DBs in coverage half again the turn until the catch (never a blitzer, spy or lineman; the 15% speed came out the same day), breaks read 3x, underneath zones 2 yds shallower and breaking on the throw in 40% of the time, the hit as it arrives on outside throws too; the lab can still switch any one', [eng.includes("const SCORE_SET={rushK:2,pressK:2,pressEsc:.8,covAcc:1.5,covRead:3,zoneDy:2,zoneBreak:.4,hitWide:1,cbCush:.6};"), eng.includes("KNOB('covK'"), eng.includes("window.LAB&&LAB[k]!=null?LAB[k]:SCORE_SET[k]!=null?SCORE_SET[k]:d;"), eng.includes("*(runCall?1:KNOB('rushK',1)*(S.load?1-KNOB('smRush',.25)*S.loadK:1));"), eng.includes("(rush<2.5?1.1*KNOB('pressK',1)*(1-KNOB('pressEsc',0)*A(QB,3)):0)"), (eng.match(/p\.pos!=='DL'&&\(p\.role==='man'\|\|p\.role==='zone'\|\|p\.role==='deep'\)&&!S?\.?carrier&&!S\.runCall\)/g)||[]).length, eng.includes("(Math.abs(to.x)<5.5||KNOB('hitWide',0))&&to.y>3&&d&&dd<2.4"), eng.includes("t-ballAir.t0>(p.role==='zone'?KNOB('zoneBreak',1):1)*(p.react||.25)*(")], [true,false,true,true,true,1,true,true]);
ok('12-14 no pocket limit (user: "this should never have been the case"): the QB slides anywhere to a yard inside the sideline and sets up where he slid or escaped to, never walked back over the ball (a rollout carries on)', [eng.includes("tx=clamp(p.x+side*2.6+dx/d*.6,FC-SIDE+1,FC+SIDE-1); ty=clamp(p.y+Math.min(0,dy/d)*1.2,base-1.6,base+1); vmax=Math.min(p.vmax*.75,th.vmax*.9); S.qbHome=p.x; return true;"), eng.includes("if(!PLAYS[S.call].roll) S.qbHome=S.qbDash.x;"), (eng.match(/,-6,6\)/g)||[]).length], [true,true,0]);
ok('12-14 the QB stays in bounds (user: "if the qb escapes out of bounds they are allowed to come back in"): holding the ball and moved by the game (escape, slide) he stops at the sideline; a scramble still goes out as any runner', [eng.includes("if(p===QB&&hold===p&&carrier!==p){ const lim=SIDE-.6; if(p.x-FC>lim){ p.x=FC+lim; if(p.vx>0) p.vx=0; }"), eng.includes("if(Math.abs(c.x-FC)>SIDE) return end('Out of bounds'"), eng.includes("if(a===S.QB&&S.ball.holder===a&&S.carrier!==a){ const lim=SIDE-.6; a.x=clamp(a.x,FC-lim,FC+lim); }")], [true,true,true]);
ok('12-14 the target is the man you threw to: let go in his ring (or the RPO man) and it is him; a ball to open grass goes to the nearest man who can go for it, never a blocker', [eng.includes("function throwTo(px,py,power,want){"), eng.includes("S.tgt=want&&!want.down?want:S.rec.filter(r=>!r.down&&!r.climb&&!['wall','stalk','block','lead','protect'].includes(r.role))"), eng.includes("const [px,py,who]=holdAim(h,pw); throwTo(px,py,pw,who);"), eng.includes("throwTo(px,py,q.power,q.r&&!q.r.down?q.r:null);"), eng.includes("throwTo(px,py,.85,r);"), eng.includes("throwTo(px,py,pw,r);")], [true,true,true,true,true,true]);
ok('12-13 dives (user): a dive lands as often from his longest reach as from 1.2 yds (.9125, was less the further); the reach itself still grows with his tackling', [eng.includes("*(.8+.4*Df(p,'tkl'))*.9125*(c.juke&&t<c.juke?1-JUKE(el):1)*"), eng.includes("*(1-(dd-.95)*.35)*"), eng.includes("dd>=1.2&&dd<1.8+.6*Df(p,'tkl')")], [true,false,true]);
ok('12-13 jukes and slow motion (user): every juke chance three quarters of what it was (trucks keep theirs); holding to throw or pick a lane 65% speed, the read and the back picking his hole 60%', [eng.includes('const JUKE=el=>(.05+el*.429)*.75;'), (eng.match(/\.05\+el\*\.429/g)||[]).length, (eng.match(/JUKE\(el\)/g)||[]).length, (eng.match(/\.05\+pT\*\.429/g)||[]).length, eng.includes("?.65:1)*(slow?.4:readSlow()?.6:1), M=MATCH;")], [true,1,5,3,true]);
ok('12-13 graphics reset (a friend on Android: players gone, only the rings): when the field comes back it is sized again and the players\' and tackles\' pictures are dropped to be painted again; tag plates and dot fill kept off the graphics chip', [eng.includes("cv.addEventListener('contextrestored',()=>{ size(); if(typeof SPR!=='undefined') SPR.clear(); if(window.paintedFlush) paintedFlush(); });"), pnt.includes('window.paintedFlush=()=>SIMG.clear();'), eng.includes("c.width=c.height=d; const x=c.getContext('2d',{willReadFrequently:true});"), fs.readFileSync(new URL('../public/season/sprites.js', import.meta.url), 'utf8').includes("c.width=c.height=Math.round(step*DPRg); const x=c.getContext('2d',{willReadFrequently:true});")], [true,true,true,true]);
  { /* (user 12-11) byes only in a league game; their kick's result stays on the kick view; the Teams tab picks one team */
    const sea=fs.readFileSync(new URL('../public/season/season.js', import.meta.url),'utf8'), tr=fs.readFileSync(new URL('../public/season/tour.js', import.meta.url),'utf8'), g=fs.readFileSync(new URL('../public/season/engine.js', import.meta.url),'utf8');
    ok('bye weeks show only in a Seasons league game', [sea.includes("!o.noBye&&byeWeek(p)!=null"), sea.includes("noBye:!lg"), sea.includes("MATCH.start({lg:true,"), mat.includes("M.lgGame=!!(o&&o.lg);"), tr.includes("${wheelHTML(five,tm.dst)}")], [true,true,true,true,true]);
    ok('their kick on replay: the result holds on the kick view, no play buttons', [g.includes("if(Kk.rep){ if(Kk.held) return; Kk.held=true;"), g.includes("if(Kk.st==='fly'){ if(Kk.held) return;"), g.includes("const fin=good=>{ if(back) return; back=true; if(!(S.kick&&S.kick.held)) restore();"), g.includes("if(KREST){ KREST(); KREST=null; }"), mat.includes("view('snap'); $('#ctrl').style.display='none'; await new Promise(res=>{ wake=res; GAME.kickShow("), mat.includes("if(!skip) await nap(1300/sp); if(GAME.kickAbort) GAME.kickAbort();")], [true,true,true,true,true,true]);
    ok('Teams tab: a list at the top picks the team, one at a time', [tr.includes('<select id="tw-sel">'), tr.includes("ts.onchange=()=>{ TOUR_TEAM=ts.value; tourView(); }"), page.includes('.tw-pick select{')], [true,true,true]); }
  ok('no chase slowdown (12-11): a defender behind the carrier runs his full speed', [eng.includes('p.y<carrier.y-.4&&!p.lockedBy) vmax*=.96')], [false]);
  ok('a pack card lights his best only when his numbers show (12-11): drawn waiting, lit on the reveal in the pack and the deal', [/class=\\?"hi\\?"'\:''\}><span>/.test(mat), mat.includes("' class=\"hi-w\"'"), mat.includes(".at .hi-w').forEach(x=>x.className='hi')"), sea.includes(".at .hi-w').forEach(x=>x.className='hi')")], [false, true, true, true]);
  ok('the season cards are the new card (12-11), keep his kind of player, and a saved season takes the new overalls and tags', [sea.includes('<div class="tc nc2 t-'), sea.includes("...(p.tag?{tag:p.tag}:{})"), sea.includes("p.a=q.a.slice(); p.r=q.r; if(q.tag) p.tag=q.tag; else delete p.tag;")], [true, true, true]);
  ok('the daily drill is off (12-11): no tile for it on the home', [sea.includes("${typeof drillTile==='function'?drillTile():''}"), sea.includes('THE DRILL IS OFF')], [false, true]);
  ok('a game after a drill has no drill in it, head to head included', mat.includes('M.ot=false; M.otS=null; M.drill=null;'), true);
  ok('no injuries in a drill', /function drillStart\(D\)\{[\s\S]{0,400}GAME\.hurtOn\(false\)/.test(mat), true);
  ok('the board ranks wins by the time left, then how far a drive got', sea.includes('const drillRank=r=>!r?-1:r.won?1000+r.left:r.reach;'), true); }

{ ok('you kick your own extra points on the meter (sim-to-end keeps the 96%), and the result goes back to the extra point, not to a field goal', [mat.includes("btn:'Kick the extra point',btn2:'Go for two'},\n      ()=>patKick((good,K)=>{ if(good) M.score[0]+=1;"), mat.includes('function patKick(cb){ if(M.simAll||!GAME.pat) return cb(Math.random()<.96);'), eng.includes('if(Kk.pat) return Kk.pat(Kk.good,Kk); if(MATCH&&MATCH.kick) MATCH.kick(Kk.d,Kk.good,Kk);'), eng.includes('pat(cb){ BF=0; S.nextBF=null; S.kick=null; sitOnly(85,1,10); fgStart(S.goal+17,cb); },')], [true, true, true, true]); }
{ ok('return touchdowns at the NFL rates: open-field misses x1.7 on kickoffs, x0.8 on punts; no speed boost for the returner or the coverage', [eng.includes('const RET_MISS={ko:1.7,punt:0.8};'), eng.includes('*(T.ko?RET_MISS.ko:RET_MISS.punt);'), eng.includes('R.vmax+=.2'), eng.includes('6.3+sp*1.6)+.2'), eng.includes('RETDIAL')], [true, true, false, false, false]); }
{ ok('one special-teams unit: only the returner off your card, squeezed speed up to gunner speed, every cover man 7.3; ring only under him; named on the banner', [eng.includes('RET_BAND=[6.5,ST_SPD.DB]'), eng.includes('ST_SPD={RB:7.3,WR:7.3,DB:7.3,TE:6.9,QB:6.9,LB:7.3,OL:6.5,DL:7.3,K:5.32}'), /function retThem\(\)\{ const U=units\(\)/.test(eng), eng.includes("p.pos!=='OL'&&(!S.ret||p===S.ret.R)"), mat.includes('is back to return it.'), eng.includes('returner(){ const r=retPick();')], [true, true, false, true, true, true]); }
{ ok('the lunge at his heels: one try from inside 2.5 yards by a man right behind and not gaining; a miss leaves him up', [eng.includes('const RET_DIVE=[2.5,.2];'), eng.includes('else if(!p.chased&&chasing(p,R,RET_DIVE[0])){'), eng.includes("return retTackled(R,p,'shoe'); } } }"), eng.includes('RETDIAL')], [true, true, true, false]); }
console.log(NL + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
