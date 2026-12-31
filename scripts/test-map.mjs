/* THE HOME IS A MAP (12-30, docs/season-mode/v6-map.js; Bryan: "there are things overlapping other things").
 *
 *   NOTHING ON ANYTHING   every size of screen from 320x480 to 460x1000 and wide windows: each sign at its fullest (longest name and numbers, marker, three crests, the quiet button) against the
 *                         real pixels of every place and of the road, against each other and against the top (scripts/lib/map-rooms.json: next/r7/m/out7.py writes it with the drawings)
 *   ITS OWN NAME          each name right under its own building, in its middle, and nearer to it than to any other; the four main places alike
 *   IN VIEW               all of it on the screen without scrolling, at every size a phone has
 *   THE PICTURES          there, light, one of their pixels a pixel of the page, and never drawn at another size on a phone
 *   YOU ARE HERE          a head to head game, then a tournament game, then the season, then Dynasty, then a new season
 *   ITS STATES            who sees what: the admin's button only for him, an invitation, a place to join, a champion, the first look before anything is read, a game you just played
 *   NO READ OF ITS OWN    and the tiles are still there behind LAB.mapHome=0
 *
 * Run: node scripts/test-map.mjs
 */
import fs from 'node:fs'; import vm from 'node:vm';
const R = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), D = 'docs/season-mode/', src = R(D + 'v6-map.js'), sea = R(D + 'v6-season.js'), css = R(D + 'concept-v6.html');
let pass = 0, fail = 0; const ok = (n, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { pass++; console.log('  PASS  ' + n); } else { fail++; console.log('  FAIL  ' + n + '\n          got  ' + a + '\n          want ' + b); } };
/* the module on a stand-in page */
const store = {}, C = { console, location: { search: '?home=map' }, innerWidth: 375, innerHeight: 667, Image: class {}, URLSearchParams, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); } }, getComputedStyle: () => ({ getPropertyValue: () => '0' }), document: { documentElement: { style: { setProperty() {} } }, querySelector: () => null },
  esc: s => String(s), crest: t => '<c ' + t.name + '>', recTxt: s => s.w + '–' + s.l, ordinal: n => n + 'th', standings: () => [{ i: 0 }], ACH_ICON: '', PVP_NS: 'pvptest', pvpTid: () => '1', TRO_TAB: '' };
C.window = C; vm.createContext(C); vm.runInContext('let ME={name:"Mine",logo:"m.svg"}, LG=null, QUICK_ONLY=false, PVP_BOX=null, TOUR=null, TOUR_OK=false, MATCH=null, myFinish=()=>null, DYN={rules:()=>({status:"new"})}, BACK={cups:()=>[0,0,0]}, titles=()=>[], WHO="mm", tourKeep=t=>t, tourLast=()=>null, tourLive=T=>!!T&&T.status!=="cancelled", tourAdmin=()=>WHO==="bft", tourCanJoin=T=>!!T.can, tTree=()=>[[{w:null}]], tRoundName=()=>"Quarterfinals";\n' + src + ';globalThis.MAP=MAP;', C);
const run = s => vm.runInContext(s, C), MAP = C.MAP, KEYS = ['season', 'dyn', 'back', 'tour', 'h2h', 'hist'];

console.log('nothing on anything');
{ const ROOM = JSON.parse(R('scripts/lib/map-rooms.json')), x4 = ['season', 'dyn', 'h2h', 'tour'], NM = { n: { season: 86, dyn: 62, back: 76, tour: 89, h2h: 97, hist: 112 }, x: { season: 75, dyn: 54, back: 71, tour: 78, h2h: 84, hist: 104 } };
  /* what stands at a place at its fullest: [from its top, height, width], as v6-map.js and its styles draw it, measured in the browser; every line in the middle under its building */
  const sign = (n, k) => { const x = n === 'x', nl = x ? 15 : 18, go = t => (x ? 43 : 45) + t, L = [[0, nl, NM[x ? 'x' : 'n'][k]]], f = x ? [] : [[nl, 13, 122]], a = x ? 11 : k === 'h2h' ? 15 : 28; return k === 'season' ? [...L, [nl, 13, x ? 142 : 156], [x ? 24 : 28, 44, go(58) + 4 + 46]] : k === 'dyn' ? [...L, ...f, [a, 44, go(58)]] : k === 'tour' ? [...L, ...f, [a, 44, 112], ...(x ? [[nl, 13, 100], [34, 24, 28]] : [])] : k === 'h2h' ? [...L, [a, 44, x ? 146 : 162]] : k === 'back' ? [...L, [nl, 15, 112]] : [...L, [nl, 15, 100], [nl - 2, 44, 134]]; };
  const at = (w, h) => { const { n, k } = MAP.pick(w, h), L = MAP.LAY[n], pw = Math.round(L.W * k), ph = Math.round(L.H * k), x0 = Math.round((w - pw) / 2), y0 = Math.max(0, Math.round((h - ph) / 2)), B = [['the top', x0 + 8, 4, x0 + pw - 6, n === 'x' ? 33 : 35, 1]];
    KEYS.forEach(p => { const [x, y, bw, bh] = L[p].map(v => Math.round(v * k)); sign(n, p).forEach(([t, hh, ww], i) => { const l = x0 + x + (bw - ww) / 2, y1 = y0 + y + bh + 1 + t; B.push([p + i, l, y1, l + ww, y1 + hh, 0, p]); }); });
    return { n, k, L, B, x0, y0, pw, ph }; };
  const bad = new Map(), miss = [], far = [], whole = [], seen = {}; let sizes = 0; const note = (s, w, h) => { if (!bad.has(s)) bad.set(s, w + 'x' + h); };
  const look = (w, h) => { sizes++; const { n, k, L, B, x0, y0, ph } = at(w, h); if (k % 1 || k > 1 && w <= 460) whole.push(w + 'x' + h);
    /* each name and its building; and what can be tapped at one place under what can be tapped at another */
    const box = p => { const [x, y, bw, bh] = L[p].map(v => v * k); return [x0 + x, y0 + y, x0 + x + bw, y0 + y + bh]; }, gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));
    KEYS.forEach(p => { const N = B.find(b => b[0] === p + 0).slice(1, 5), own = gap(N, box(p)), other = Math.min(...KEYS.filter(q => q !== p).map(q => gap(N, box(q)))); if (own > 12 || other <= own * 2 || other < 4 || Math.abs(N[0] + N[2] - box(p)[0] - box(p)[2]) > 3) far.push(n + ' ' + p + ' ' + own + ' ' + other); });
    for (const b of B) if (b[6]) KEYS.forEach(q => { const c = box(q); if (Math.min(b[3], c[2]) - Math.max(b[1], c[0]) > .5 && Math.min(b[4], c[3]) - Math.max(b[2], c[1]) > .5) note(n + ': ' + b[0] + ' on what taps at ' + q, w, h); });
    seen[n] = (seen[n] || 0) + 1; if (y0 + ph > h + .5) miss.push(w + 'x' + h);
    for (const [name, l, t, r, b, top, own] of B) { if (l < -.5 || r > w + .5 || b > h + .5) note(name + ' over the edge', w, h); for (const p in ROOM[n]) { const S = ROOM[n][p]; for (let i = 0; i < S.length; i += 3) { const y = y0 + S[i] * k; if (Math.min(y + 2 * k, L[p] ? box(p)[3] : 1e9) <= t + .5) continue; if (y >= b - .5) break; if (x0 + S[i + 1] * k < r - .5 && x0 + S[i + 2] * k > l + .5) { note(n + ': ' + name + ' on ' + p, w, h); break; } } } }
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a[6] && a[6] === b[6]) continue; if (Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > .5 && Math.min(a[4], b[4]) - Math.max(a[2], b[2]) > .5) note(n + ': ' + a[0] + ' on ' + b[0], w, h); } };
  for (let w = 320; w <= 460; w += 5) for (let h = 492; h <= 960; h += 7) if (h / w > 1.55) look(w, h);
  const phones = sizes; for (const [w, h] of [[320, 568], [320, 492], [360, 640], [360, 564], [375, 667], [375, 591], [375, 778], [375, 716], [390, 810], [390, 748], [430, 898], [430, 836], [1280, 800], [1280, 738], [768, 1024], [1920, 1080], [820, 1100], [1024, 1290], [1440, 822], [1920, 1002], [2560, 1362], [3840, 2082]]) look(w, h);
  ok('no sign, marker, crest or button on a place, on the road, on another or over the edge, at ' + sizes + ' sizes of screen', [...bad].slice(0, 8), []);
  ok('all of it in view without scrolling', [miss.slice(0, 5), phones > 1000, Object.keys(seen).sort()], [[], true, ['m', 'n', 's', 't', 'u', 'w', 'x']]);
  ok('every name within 12 px of its own building, in its middle, and nearer to it than to any other', [...new Set(far)].slice(0, 8), []);
  ok('never drawn at a part of a pixel: once on a phone, two, three or four times on a large screen', whole.slice(0, 8), []);
  ok('the four main places alike, and larger than the two small ones', Object.keys(MAP.LAY).filter(n => { const L = MAP.LAY[n], w = x4.map(k => L[k][2]), h = x4.map(k => L[k][3]); return Math.max(...w) - Math.min(...w) > 4 || Math.max(...h) - Math.min(...h) > 18 || Math.max(L.back[2], L.hist[2]) > .75 * Math.min(...w); }), []);
  /* no place touches another: every line of one against every line of the next */
  const touch = []; for (const n in ROOM) for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) { const a = ROOM[n][KEYS[i]], b = ROOM[n][KEYS[j]]; for (let x = 0; x < a.length; x += 3) for (let y = 0; y < b.length; y += 3) if (Math.abs(a[x] - b[y]) < 2 && a[x + 1] < b[y + 2] && b[y + 1] < a[x + 2]) touch.push(n + ' ' + KEYS[i] + ' ' + KEYS[j]); }
  ok('no place touches another', [...new Set(touch)], []);
  const big = []; for (const n in MAP.LAY) KEYS.forEach(k => { const b = MAP.LAY[n][k]; if (b[2] < 44 || b[3] < 44) big.push(n + k); const S = ROOM[n][k]; for (let i = 0; i < S.length; i += 3) if (S[i] < b[1] - 1 || S[i] > b[1] + b[3] + 1 || S[i + 1] < b[0] - 1 || S[i + 2] > b[0] + b[2] + 1) { big.push(n + k + ' has pixels outside what can be tapped'); break; } });
  ok('the whole place taps, and none is smaller than a finger', big, []); }

console.log('the pictures');
for (const n of Object.keys(MAP.LAY)) { const a = fs.readFileSync(new URL('../public/season/art2/map-' + n + '.webp', import.meta.url)), l = fs.statSync(new URL('../public/season/art2/map-' + n + '-lit.webp', import.meta.url)).size, v = a.indexOf('VP8L') > 0 ? a.readUInt32LE(21) : 0, x = [(v & 16383) + 1, (v >> 14 & 16383) + 1]; ok('map-' + n + ': as large as its drawing, nothing lost, light', [x, a.length < 230 * 1024, l < 3 * 1024], [[MAP.LAY[n].W, MAP.LAY[n].H], true, true]); }

console.log('you are here');
{ const st = (js) => { for (const k in store) delete store[k]; run('LG=null;PVP_BOX={games:[]};TOUR=null;TOUR_OK=true;MATCH=null;DYN={rules:()=>({status:"new"})};BACK={cups:()=>[0,0,0]};titles=()=>[];WHO="mm";myFinish=()=>null;tourLast=()=>null;' + js); return MAP.facts(); }, brief = d => [d.at, d.go.t, d.go.do];
  const L = 'LG={phase:"reg",cur:0,rounds:[{label:"Week 7"}],teams:[{st:{w:4,l:2}}]};', DY = 'DYN={rules:()=>({status:"ok",waiting:()=>WAIT,s:{rec:[18,10]},season:()=>({n:8,g:[1,0]})})};', H = (o = '') => `PVP_BOX.games.push(Object.assign({id:"g1",opp:{tid:"2",name:"Two"},st:"active",turn:"1",at:5,n:2},{${o}}));`, T = 'TOUR={status:"ko",size:8,order:["1","2"],teams:{"1":{name:"Mine"},"2":{name:"Two"},"3":{name:"Three"}},games:[{id:"q",k:"0-0",a:"1",b:"3",r:0}]};'; run('var WAIT=null');
  ok('a new player: the stadium, New season', brief(st('')), ['season', 'New season', 'new']);
  ok('a season on: Continue, and New season stays beside it, quieter', (d => [...brief(d), d.quiet.season, d.say.season])(st(L)), ['season', 'Continue', 'cont', 'New season', ['Week 7', '4–2 · 1th']]);
  ok('a head to head game that waits comes before everything', brief(st(L + DY + T + H())), ['h2h', 'Play', 'game']);
  ok('   an invitation after a game of yours, and by itself See terms', [st(L + H('id:"i",st:"invited",at:1') + H()).go.id, brief(st(L + H('st:"invited"')))], ['g1', ['h2h', 'See terms', 'terms']]);
  ok('   their move, one that is over, one that was declined, a tournament game: none of them', ['turn:"2"', 'st:"done"', 'st:"declined"', 'tour:"t",turn:"2"'].map(o => st(L + H(o)).at), ['season', 'season', 'season', 'season']);
  ok('   one you have just played is not yours again from the old list', [st(L + H() + 'MATCH={drivesOf:()=>2};').at, st(L + H('n:3') + 'MATCH={drivesOf:()=>2};').at], ['season', 'h2h']);
  ok('then a tournament game, with who it is against', (d => [...brief(d), d.op.tour[0].name])(st(L + DY + T)), ['tour', 'Play', 'tour', 'Three']);
  ok('   with the game made and his move, straight into it; not when it is theirs', [brief(st(L + T + 'PVP_BOX.games.push({id:"q",tour:"t",st:"active",turn:"1",opp:{}});')), st(L + T + 'PVP_BOX.games.push({id:"q",tour:"t",st:"active",turn:"3",opp:{}});').at], [['tour', 'Play', 'game'], 'season']);
  ok('then a night of Dynasty when no season is on', [brief(st(DY)), brief(st(DY + 'WAIT={};')), (d => [...brief(d), d.quiet.season])(st(L.replace('reg', 'done') + 'WAIT=null;' + DY))], [['dyn', 'Play', 'dyn'], ['dyn', 'Continue', 'dyn'], ['dyn', 'Play', 'dyn', 'New season']]);
  console.log('its states');
  const J = o => `TOUR={status:"join",size:8,order:["2","3"],teams:{},games:[],can:${o}};`;
  ok('a tournament to join is lit; one you cannot join is not', [(d => [d.join, d.lit.tour, d.tour])(st(J(true))), (d => [d.join, d.lit.tour, d.tour])(st(J(false)))], [[1, 1, 'open'], [null, null, 'open']].map(x => x.map(v => v === null ? undefined : v)));
  const adm = (w, js) => { const d = st(js + `WHO="${w}";`); return [d.quiet.tour || null, d.tour]; };
  ok('Start new is there for the admin alone, with none on or one that is over; nobody else has a hint of it', [adm('bft', ''), adm('mm', ''), adm('bft', 'TOUR={status:"done",champ:"2",teams:{"2":{name:"Two"}},games:[]};'), adm('mm', 'TOUR={status:"done",champ:"2",teams:{"2":{name:"Two"}},games:[]};'), adm('bft', J(false))], [['Start new', 'new'], [null, 'hist'], ['Start new', 'open'], [null, 'open'], [null, 'open']]);
  ok('one that is over shows who won', (d => [d.won, d.op.tour[0].name, d.aria.tour])(st('TOUR={status:"done",champ:"2",teams:{"2":{name:"Two"}},games:[]};')), [1, 'Two', 'Won by Two']);
  { st(L + H() + T); run('PVP_BOX=null;TOUR_OK=false;'); const a = MAP.facts(); run('PVP_BOX={games:[]};TOUR_OK=true;TOUR=null;'); const b = MAP.facts(); ok('before anything is read: as this phone last saw it; then as it is', [a.at, a.go.id, a.op.h2h[0].name, a.lit.tour || 0, b.at], ['h2h', 'g1', 'Two', 1, 'season']); }
  { st(''); store['gfl-map-last-pvptest-1'] = '{broken'; let e = null; try { MAP.facts(); } catch (x) { e = String(x); } ok('a copy that cannot be read is no copy', e, null); }
  ok('the crests that wait: all of them counted', (d => [d.nh, d.op.h2h.length])(st(Array.from({ length: 5 }, (_, i) => H('id:"g' + i + '"')).join(''))), [5, 5]); }

console.log('the rest');
ok('no read of its own: it asks nothing and nobody', /\bfetch\(|pvpGet\(|pvpLoad\(|pvpBoxGet\(|tourGet\(|XMLHttp|setInterval/.test(src), false);
ok('it is the home, with the tiles behind LAB.mapHome=0', [sea.includes("if(typeof MAP!=='undefined'&&MAP.on()){ $('#scr-match').innerHTML=MAP.html(); MAP.show(); hmWatch(); if(typeof tourWire==='function') tourWire(); pvpBadge(); return; }"), sea.includes('<div class="bento'), run('LAB={mapHome:0};MAP.on()'), run('LAB={};MAP.on()'), run('QUICK_ONLY=true;MAP.on()')], [true, true, false, true, false]);
ok('a tap on a name or a fact is that place\'s own, whatever button stands close under it; and the admin\'s Start new is the only door to a new tournament', [src.includes("g.querySelectorAll('h2,.mp-say>:not(button),.mp-act>:not(button)').forEach(x=>{ x.onclick=()=>{}; });"), (src.match(/tourNew\(\)/g) || []).length], [true, 1]);
ok('the app is told it is the home (hmSay looks for it there), and it fits itself when the frame or the bar changes', [src.includes('return `<div class="mu menu hm mp">'), sea.includes("function hmFit(){ if(typeof MAP!=='undefined'&&MAP.fit()) return;")], [true, true]);
{ const st = css.slice(css.indexOf('/* ═══ THE MAP ═══'), css.indexOf('/* ═══ /THE MAP ═══')); ok('small letters: nothing over 15 px but the name at the top, which is 24; no serif, no Silkscreen, no gradients, no hard shadows, nothing that moves by itself', [[...st.matchAll(/(\d+)px\/[\d.]+(?:px)? var|font-size:(\d+)px/g)].map(m => +(m[1] || m[2])).filter(v => v > 15), /Cardo|serif\b|--px\)/.test(st.replace(/sans-serif/g, '')), /gradient/.test(st), /shadow:[^;]*\b[1-9]\d*px [1-9]\d*px 0/.test(st), /animation/.test(st)], [[24, 20], false, false, false, false]); }
console.log('not open to this manager yet (12-31, Bryan: Dynasty and Run it back are the BFT\'s for now)');
{ const html=()=>MAP.html(), pl=(h,k)=>(h.match(new RegExp('<div class="mp-pl[^>]*data-k="'+k+'"[\\s\\S]*?(?=<div class="mp-pl|</div></div></div>$)'))||[''])[0];
  C.SHUT=true; Object.keys(store).forEach(k=>delete store[k]); run('PVP_BOX={games:[]}; TOUR=null; LG=null; WHO="mm"'); run('DYN={rules:()=>{ throw Error("asked"); }}; BACK={cups:()=>{ throw Error("asked"); }}'); let h=html(), F=MAP.facts();
  ok('both are grey, say Coming soon and cannot be tapped', ['dyn','back'].map(k=>[/mp-pl[^"]* shut"/.test(pl(h,k)),/<p>Coming soon<\/p>/.test(pl(h,k)),/ disabled>/.test(pl(h,k)),/mp-go|mp-pips|mp-cups/.test(pl(h,k))]), [[true,true,true,false],[true,true,true,false]]);
  ok('the other four are as they always were', ['season','tour','h2h','hist'].some(k=>/shut|disabled|Coming soon/.test(pl(h,k))), false);
  ok('nothing of the two is asked for, and the next thing to do is never Dynasty', [F.at,F.go.do,!!F.lit.dyn], ['season','new',false]);
  const lock=(R('public/season/index.html').match(/window\.SHUT=[^;]+;/)||[''])[0], who=(ACCT,hostname)=>{ const x={location:{hostname},ACCT}; x.window=x; vm.runInNewContext(lock,x); return x.SHUT; }, SHUTS_=[who('bft','gfl-dashboard.vercel.app'),who('mm','gfl-dashboard.vercel.app'),who(null,'gfl-dashboard.vercel.app'),who('mm','localhost'),who(null,'localhost')].join()==='false,true,true,true,false';   /* a sign-in without its name is shut too */
  C.SHUT=false; run('DYN={rules:()=>({status:"ok",waiting:()=>null,s:{rec:[3,1]},season:()=>null})}; BACK={cups:()=>[1,0,0]}'); h=html();
  ok('the BFT has both as before', [/shut|disabled|Coming soon/.test(h),/mp-go" data-do="dyn"/.test(pl(h,'dyn')),/mp-cups/.test(pl(h,'back'))], [false,true,true]);
  ok('the doors themselves are shut too', [/function enter\(\)\{ if\([^)]*window\.SHUT\) return;/.test(R(D+'v6-dyn.js')),/async function open\(y\)\{ if\([^)]*window\.SHUT\) return;/.test(R(D+'v6-back.js')),SHUTS_], [true,true,true]);
  ok('a grey outline for every drawing', Object.entries(MAP.LAYS).flatMap(([s,L])=>Object.keys(L).filter(n=>!fs.existsSync(new URL('../public/season/art2/'+s+'-'+n+'-shut.webp',import.meta.url)))), []); }

console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
