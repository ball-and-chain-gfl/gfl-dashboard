/* A HOME WITH YOUR TURNS ON TOP (12-31, docs/season-mode/v6-turns.js; Bryan: "one that has your actions available at the top, like any turns that are yours").
 *
 *   WHAT IS YOURS, IN ORDER   head to head games that are your move, invitations, your tournament game, the season, a night of Dynasty that waits; else Dynasty or a new season; last a tournament to join
 *   EVERY STATE               the first one large, the rest in the strip, a count on the place it belongs to; what the top says is not said again below
 *   THE PLACES                all six, the four main ones drawn the same, every id once, the admin's button for the admin alone
 *   PURELY VISUAL             no sentence anywhere, no picture off a whole multiple, no read of its own
 *
 * Run: node scripts/test-r7-turns.mjs
 */
import fs from 'node:fs'; import vm from 'node:vm';
const R = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), D = 'docs/season-mode/', map = R(D + 'v6-map.js'), src = R(D + 'v6-turns.js'), page = R(D + 'concept-v6.html');
let pass = 0, fail = 0; const ok = (n, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { pass++; console.log('  PASS  ' + n); } else { fail++; console.log('  FAIL  ' + n + '\n          got  ' + a + '\n          want ' + b); } };
const store = {}, C = { console, location: { search: '?home=turns' }, innerWidth: 375, innerHeight: 667, Image: class {}, URLSearchParams, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); } }, getComputedStyle: () => ({ getPropertyValue: () => '0' }), document: { documentElement: { style: { setProperty() {} } }, querySelector: () => null },
  esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), crest: t => '<c data-n="' + String(t.name).replace(/"/g, '') + '"></c>', recTxt: s => s.w + '–' + s.l, ordinal: n => n + 'th', standings: () => [{ i: 0 }], ACH_ICON: '<svg></svg>', ACH_ON: false, PVP_NS: 'pvptest', pvpTid: () => '1', TRO_TAB: '' };
C.window = C; vm.createContext(C);
vm.runInContext('let ME={name:"Mine",logo:"m.svg"}, LG=null, QUICK_ONLY=false, PVP_BOX=null, TOUR=null, TOUR_OK=false, MATCH=null, WAIT=null, myFinish=()=>null, DYN={rules:()=>({status:"new"})}, BACK={cups:()=>[0,0,0]}, titles=()=>[], WHO="mm", tourKeep=t=>t, tourLast=()=>null, tourLive=T=>!!T&&T.status!=="cancelled", tourAdmin=()=>WHO==="bft", tourCanJoin=T=>!!T.can, tTree=()=>[[{w:null}]], tRoundName=()=>"Quarterfinals", plqNew=x=>!!x.fresh;\n' + map + src + ';globalThis.MAP=MAP;globalThis.TURNS=TURNS;', C);
const run = s => vm.runInContext(s, C), { MAP, TURNS } = C;
const st = js => { for (const k in store) delete store[k]; run('LG=null;PVP_BOX={games:[]};TOUR=null;TOUR_OK=true;MATCH=null;WAIT=null;ACH_ON=false;DYN={rules:()=>({status:"new"})};BACK={cups:()=>[0,0,0]};titles=()=>[];WHO="mm";myFinish=()=>null;tourLast=()=>null;' + js); return MAP.html(); };
const order = () => TURNS.mine(MAP.facts()).map(a => [a.k, a.t, a.who ? a.who.name : a.nm].join(' '));
/* the page as text: what can be read, piece by piece */
const words = h => h.replace(/<br>/g, ' ').replace(/<svg[\s\S]*?<\/svg>/g, '').split(/<[^>]*>/).map(s => s.trim()).filter(Boolean), ids = h => [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
const tile = (h, k) => { const i = h.indexOf('<div class="ht-t', h.indexOf('class="ht-4"')), T = h.slice(i).split('<div class="ht-t').slice(1); return '<div class="ht-t' + T.find(t => t.includes(`data-k="${k}"`)); }, now = h => h.slice(h.indexOf('<section'), h.indexOf('</section>')), strip = h => (h.match(/<nav[\s\S]*?<\/nav>/) || [''])[0];

const L = 'LG={phase:"reg",cur:0,rounds:[{label:"Week 7"}],teams:[{st:{w:4,l:2}}]};', OVER = (f = 'League champions') => `LG={phase:"done",cur:0,rounds:[{label:"Final"}],teams:[{st:{w:9,l:5}}]};myFinish=()=>({f:"${f}"});`, DY = 'DYN={rules:()=>({status:"ok",waiting:()=>WAIT,s:{rec:[18,10]},season:()=>({n:8,g:[1,0]})})};', DW = DY + 'WAIT={};';
const H = (o = '') => `PVP_BOX.games.push(Object.assign({id:"g1",opp:{tid:"2",name:"Two"},st:"active",turn:"1",at:5,n:2},{${o}}));`, INV = 'PVP_BOX.games.push({id:"i",opp:{tid:"4",name:"Four"},st:"invited",turn:"1",at:1,n:2});', T = 'TOUR={status:"ko",size:8,order:["1","2"],teams:{"1":{name:"Mine"},"3":{name:"Three"}},games:[{id:"q",k:"0-0",a:"1",b:"3",r:0}]};';
const J = 'TOUR={status:"join",size:8,order:["2","3","4"],teams:{},games:[],can:true};', DONE = 'TOUR={status:"done",champ:"2",teams:{"2":{name:"Two"}},games:[]};', MANY = Array.from({ length: 12 }, (_, i) => H(`id:"g${i}",at:${i},opp:{tid:"${i + 2}",name:"Team ${i}"}`)).join('');
const ALL = { 'a new manager': '', 'a season on': L + DY, 'one waits': L + DY + H(), 'twelve wait': L + DW + T + MANY, 'an invitation': L + DY + INV, 'a tournament game': L + DY + T, 'all of it': L + DW + T + INV + H(), 'a tournament to join': L + DY + J, 'to join, and new': J, 'champions': OVER() + DY + DONE + 'BACK={cups:()=>[12,8,4]};titles=()=>[1,1,1,1,1,1,1];ACH_ON=true;', 'missed it': OVER('Missed the playoffs') + DY, 'a night waits': DW, 'groups': L + T.replace('"ko"', '"groups"').replace('games:', 'groups:[["1","3"]],games:'), 'the admin': 'WHO="bft";' + L + DY, 'the admin, one over': 'WHO="bft";' + OVER() + DONE };

console.log('what is yours, in order');
st(L + DW + T + INV + H()); ok('your move, an invitation, the tournament, the season, Dynasty', order(), ['h2h Play Two', 'h2h See terms Four', 'tour Play Three', 'season Continue Week 7', 'dyn Continue Dynasty']);
st(L + DW + T + MANY); ok('twelve games: all of them there, the oldest first, the rest after them', [order().length, order()[0], order()[11], order()[12]], [15, 'h2h Play Team 0', 'h2h Play Team 11', 'tour Play Three']);
st(L + DY); ok('nothing from anybody: the season', order(), ['season Continue Week 7']);
st(OVER() + DY); ok('no season on: Dynasty', order(), ['dyn Play Dynasty']);
st(OVER() + DW); ok('   and a night that waits', order(), ['dyn Continue Dynasty']);
st(''); ok('a new manager: a new season', order(), ['season New season GFL Season']);
st(OVER()); ok('a season over and no Dynasty: a new one', order(), ['season New season GFL Season']);
st(L + J); ok('a tournament you can join stands last', order(), ['season Continue Week 7', 'tour Join Tournament']);
st(L + H('turn:"2"') + H('st:"done"') + H('st:"declined"')); ok('their move, over, declined: not yours', order(), ['season Continue Week 7']);

console.log('the top');
{ const h = st(L + DY + T + INV + H()); ok('the first is the large one, with its crest, its picture, one button', [words(now(h)), /pl-h2h/.test(now(h)), (now(h).match(/<button/g) || []).length, now(h).includes('data-do="game" data-id="g1"')], [['Two', 'Play'], true, 1, true]);
  ok('the rest are in the strip, each one tap', [(strip(h).match(/<button/g) || []).length, words(strip(h))], [3, ['Four', 'See terms', 'Three', 'Play', 'Week 7', 'Continue']]);
  ok('no strip when there is one', strip(st(L)), '');
  ok('how many wait is on the place', [words(tile(h, 'h2h')).pop(), words(tile(st(L + DW + T + MANY), 'h2h')).pop(), words(tile(h, 'tour')).pop(), words(tile(st(L + DW), 'dyn')).pop()], ['2', '12', '1', '1']);
  ok('a night of Dynasty with none waiting has no count', [words(tile(st(DY), 'dyn')), words(tile(st(L + DY), 'dyn'))], [['Dynasty', '18–10'], ['Dynasty', '18–10']]);
  ok('the week on top, the record and the place below: said once', [words(now(st(L))), words(tile(st(L), 'season'))], [['Week 7', 'Continue'], ['GFL Season', '4–2 · 1th', 'New']]);
  ok('a season over: how it went; a long one as the record', [words(tile(st(OVER()), 'season'))[1], words(tile(st(OVER('Missed the playoffs')), 'season'))[1]], ['Champions', '9–5 · 1th']);
  ok('a round of the tournament, room to join, who won it', [words(tile(st(T), 'tour')), words(tile(st(J), 'tour')), /data-n="Two"/.test(tile(st(DONE), 'tour'))], [['Tournament', 'Quarterfinals', '1'], ['Tournament', '3 / 8'], true]);
  st(''); run('PVP_BOX={games:[{st:"done",score:{a:21,b:7},role:"a",opp:{}},{st:"done",score:{a:21,b:7},role:"b",opp:{}},{st:"done",score:{a:3,b:0},role:"a",opp:{},fresh:1},{st:"done",score:{a:3,b:0},role:"a",tour:"t",opp:{}},{st:"done",score:{a:0,b:0},role:"a",ff:"b",opp:{}}]}'); ok('your head to head record: not a tournament game, and not one whose end you have not seen', TURNS.h2hRec(), '2–1'); }

console.log('the places');
{ const need = ['bt-dyn', 'hm-back', 'qgpvp', 'tour-view', 'st-tro', 'hm-how'], twice = [], miss = [], same = [];
  for (const n in ALL) { const h = st(ALL[n]), I = ids(h); if (new Set(I).size !== I.length) twice.push(n); need.concat(/LG=/.test(ALL[n]) ? ['bt-cont', 'bt-new'] : ['bt-new']).forEach(i => { if (!I.includes(i)) miss.push(n + ' ' + i); });
    const P = MAP.KEYS.filter(k => 'season dyn h2h tour'.includes(k)).map(k => tile(h, k)), W = new Set(P.map(t => t.match(/ width="(\d+)"/)[1])); if (W.size !== 1 || P.some(t => (t.match(/<h3>/g) || []).length !== 1)) same.push(n); }
  ok('every id once, none missing, in ' + Object.keys(ALL).length + ' states', [twice, miss], [[], []]); ok('the four are drawn the same size', same, []);
  ok('no season yet: its place starts one; a season: goes on, and the small button starts one', [/id="bt-new"/.test(tile(st(''), 'season')), /bt-cont/.test(tile(st(''), 'season')), [...tile(st(L), 'season').matchAll(/ id="([^"]+)"/g)].map(m => m[1])], [true, false, ['bt-cont', 'bt-new']]);
  const adm = h => [/tour-new/.test(h), /Start new/.test(h)]; ok('Start new for the admin alone; nobody else has a hint of it', [adm(st('WHO="bft";')), adm(st('WHO="bft";' + DONE)), adm(st('WHO="bft";' + J)), ...['', DONE, J, L].map(s => adm(st(s)))].map(x => x.join()), ['true,true', 'true,true', 'false,false', 'false,false', 'false,false', 'false,false', 'false,false']);
  ok('achievements only when they are on', [/bt-ach/.test(st('')), /bt-ach/.test(st('ACH_ON=true;'))], [false, true]); }

console.log('purely visual');
{ const NAMES = new Set(['GFL', 'Seasons', 'How to play', 'GFL Season', 'Dynasty', 'Head to head', 'Tournament', 'Run it back', 'Seasons History', 'Continue', 'Play', 'See terms', 'Join', 'New', 'New season', 'Week 7', 'Champions', 'Quarterfinals', 'Group A', 'Two', 'Three', 'Four']), odd = new Set();
  for (const n in ALL) words(st(ALL[n])).forEach(w => { if (!NAMES.has(w) && !/^Team \d+$/.test(w) && !/^[\d–·\/ +]+(th)?$/.test(w)) odd.add(w); }); ok('only names, numbers and buttons; no sentence', [...odd], []); }
{ const css = page.slice(page.indexOf('/* ═══ HOME: TURNS ON TOP'), page.indexOf('/* ═══ end of turns')), bad = [], big = [];
  for (const k in TURNS.PH) TURNS.PH[k].forEach((h, i) => { if (!h) return; const w = TURNS.WS[i], f = 'public/season/art2/pl-' + k + (w === 176 ? '' : '-' + w) + '.webp', a = fs.existsSync(new URL('../' + f, import.meta.url)) && fs.readFileSync(new URL('../' + f, import.meta.url)); if (!a) return bad.push(f); const at = a.indexOf('VP8L'), v = at > 0 ? a.readUInt32LE(at + 9) : 0, x = a.indexOf('VP8X') > 0 ? [1 + a.readUIntLE(24, 3), 1 + a.readUIntLE(27, 3)] : [1 + (v & 16383), 1 + (v >>> 14 & 16383)]; if (x[0] !== w || x[1] !== h) bad.push(f + ' ' + x); if (a.length > 40000) big.push(f); });
  ok('every picture is there at the size it is drawn at, light', [bad, big], [[], []]);
  ok('whole multiples only, never blurred', [TURNS.SZ.every(z => z[1] === 1 || z[1] === 2), /image-rendering:pixelated/.test(css)], [true, true]);
  ok('no serif, no Silkscreen under 24, nothing that moves by itself, no neon', [/serif[^,]|Cardo/.test(css.replace(/sans-serif/g, '')), /var\(--px\)/.test(css), /animation/.test(css), /text-shadow/.test(css)], [false, false, false, false]);
  ok('its colours: one a section, the tournament purple', ['#FF8E1C', '#3FCF8E', '#FF5A67', '#4C9EFF', '#B56BFF', '#2BC4C4', '#E9E2D0'].filter(c => !css.includes(c)), []); }
ok('a word is never broken while a smaller size holds it whole (Quarterfinals), on top and in the strip', [/function size\(e,S,n\)\{ e\.style\.overflowWrap='normal'/.test(src), /function name\(e\)\{ if\(e\) size\(e,/.test(src), /'\.ht-n b'\)\.forEach\(b=>\{[^}]*size\(b,/.test(src)], [true, true, true]);
ok('no read of its own', /\bfetch\(|pvpGet\(|pvpLoad\(|pvpBoxGet\(|tourGet\(|XMLHttp|setInterval/.test(src), false);
ok('the app and the list of games find it: its root, and the name the map has', [/<div class="mu menu hm ht"><div class="ht-in" id="mp-map">/.test(st('')), R(D + 'v6-pvp.js').includes("'[data-tour],#mp-map'")], [true, true]);
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
