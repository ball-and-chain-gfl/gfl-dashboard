/* A HOME WITH ONE PLACE LARGE (12-31, docs/season-mode/v6-modes.js; ?home=modes): the page it writes, on a stand-in screen. Reads files only.
 *
 *   IT OPENS ON WHAT IS NEXT   in every state the map knows; one button does it
 *   ALL SIX ARE REACHED        a button for each at the foot, a page for each, and what it opens is what it opens on the map
 *   ITS BUTTONS KEEP THEIR IDS each once
 *   WHO SEES WHAT              Start new for the admin alone
 *   NOTHING IS TOLD            names, numbers, crests, buttons: no sentence
 *   THE PICTURES               there, as large as the file says, light; whole multiples only
 *
 * Run: node scripts/test-r7-modes.mjs
 */
import fs from 'node:fs'; import vm from 'node:vm';
const R = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), D = 'docs/season-mode/', src = R(D + 'v6-map.js'), mod = R(D + 'v6-modes.js'), css = R(D + 'concept-v6.html');
let pass = 0, fail = 0; const ok = (n, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) { pass++; console.log('  PASS  ' + n); } else { fail++; console.log('  FAIL  ' + n + '\n          got  ' + a + '\n          want ' + b); } };
const store = {}, went = [], C = { console, performance, location: { search: '?home=modes' }, innerWidth: 375, innerHeight: 667, Image: class {}, URLSearchParams, localStorage: { getItem: k => k in store ? store[k] : null, setItem: (k, v) => { store[k] = String(v); } }, getComputedStyle: () => ({ getPropertyValue: () => '0' }), document: { documentElement: { style: { setProperty() {} } }, querySelector: () => null, querySelectorAll: () => [] },
  esc: s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), crest: t => '<img alt="">', recTxt: s => s.w + '–' + s.l, ordinal: n => n + 'th', standings: () => [{ i: 0 }], ACH_ICON: '<svg></svg>', PVP_NS: 'pvptest', pvpTid: () => '1', TRO_TAB: '' };
for (const f of ['hub', 'leaguePicker', 'pvpHub', 'tourOpen', 'tourNew', 'openTrophies', 'openAch', 'pvpOpen', 'pvpAccept']) C[f] = (...a) => { went.push(f + (typeof a[0] === 'string' ? ' ' + a[0] : '')); };
C.window = C; vm.createContext(C); vm.runInContext('let ME={name:"Mine",logo:"m.svg"}, LG=null, QUICK_ONLY=false, PVP_BOX=null, TOUR=null, TOUR_OK=false, MATCH=null, myFinish=()=>null, DYN={rules:()=>({status:"new"}),enter:()=>hub("dyn")}, BACK={cups:()=>[0,0,0],open:()=>hub("back")}, titles=()=>[], WHO="mm", tourKeep=t=>t, tourLast=()=>null, tourLive=T=>!!T&&T.status!=="cancelled", tourAdmin=()=>WHO==="bft", tourCanJoin=T=>!!T.can, tTree=()=>[[{w:null}]], tRoundName=()=>"Quarterfinals", SND={btn:c=>`<button type="button" class="${c}" data-snd aria-label="Sound"></button>`};\n' + src + '\n' + mod + ';globalThis.MAP=MAP;globalThis.MODES=MODES;', C);
const run = s => vm.runInContext(s, C), { MAP, MODES } = C, KEYS = ['season', 'dyn', 'h2h', 'tour', 'back', 'hist'];
const at = (js, w = 375, h = 591) => { for (const k in store) delete store[k]; C.innerWidth = w; C.innerHeight = h; run('LG=null;PVP_BOX={games:[]};TOUR=null;TOUR_OK=true;MATCH=null;DYN.rules=()=>({status:"new"});BACK.cups=()=>[0,0,0];titles=()=>[];WHO="mm";ACH_ON=false;myFinish=()=>null;' + js); return MAP.html(); };
const L = 'LG={phase:"reg",cur:0,rounds:[{label:"Week 7"}],teams:[{st:{w:4,l:2}}]};', DONE = L.replace('reg', 'done'), DY = (w = 'null') => 'DYN.rules=()=>({status:"ok",waiting:()=>' + w + ',s:{rec:[18,10]},season:()=>({n:8,g:[1,0]})});', H = (o = '') => `PVP_BOX.games.push(Object.assign({id:"g1",opp:{tid:"2",name:"Two"},st:"active",turn:"1",at:5,n:2},{${o}}));`, T = 'TOUR={status:"ko",size:8,order:["1","2"],teams:{"1":{name:"Mine"},"2":{name:"Two"},"3":{name:"Three"}},games:[{id:"q",k:"0-0",a:"1",b:"3",r:0}]};', TG = T + 'PVP_BOX.games.push({id:"q",tour:"t",st:"active",turn:"1",opp:{name:"Three"}});',
  WON = 'TOUR={status:"done",champ:"2",teams:{"2":{name:"Two"}},games:[]};', JOIN = 'TOUR={status:"join",size:8,order:["2","3"],teams:{},games:[],can:true};', MANY = Array.from({ length: 12 }, (_, i) => H(`id:"g${i}",at:${i},opp:{name:"Won't you be my Nabers"}`)).join('');
const ST = { 'a new manager': [''], 'a season on': [L], 'a season over': [DONE], 'a season over, Dynasty on': [DONE + DY()], 'a night of Dynasty under way': [DY('{}')], 'one game waits': [L + H()], 'twelve wait': [L + DY() + MANY], 'an invitation': [L + H('st:"invited"')], 'a tournament game, not made yet': [L + T], 'a tournament game': [L + TG], 'both': [L + H() + TG], 'a tournament to join': [L + JOIN], 'one that is over': [L + WON], 'the admin, none on': [L + 'WHO="bft";ACH_ON=true;'], 'the admin, one over': [WON + 'WHO="bft";ACH_ON=true;'], 'the admin, one to join': [JOIN + 'WHO="bft";'], 'much won': [L + DY() + 'BACK.cups=()=>[12,8,4];titles=()=>Array(99);'], 'nothing read yet': ['PVP_BOX=null;TOUR_OK=false;'] };
/* one page of it: the buttons with what they do */
const page = (h, k) => { const i = h.indexOf('<section class="hd-p' + (k === 'h2h' ? ' two' : '') + '" data-k="' + k + '"'), s = h.slice(i, h.indexOf('</section>', i)); return { s, hidden: /^<section[^>]* hidden>/.test(s), b: [...s.matchAll(/<button ([^>]*)>([\s\S]*?)<\/button>/g)].map(m => ({ do: (m[1].match(/data-do="(\w+)"/) || [])[1], g: (m[1].match(/data-g="([^"]*)"/) || [])[1], id: (m[1].match(/ id="([^"]*)"/) || [])[1], go: /hd-go/.test(m[1]), t: m[2].replace(/<[^>]*>/g, '') })) }; };

console.log('it opens on what is next');
{ const bad = [], seen = []; for (const n in ST) { const h = at(ST[n][0]), D = MAP.facts(), shown = KEYS.filter(k => !page(h, k).hidden), p = page(h, D.at), go = p.b.filter(b => b.go); seen.push(D.at);
    if (shown.join() !== D.at || MODES.at !== D.at) bad.push(n + ': shows ' + shown); if (go.length !== 1 || go[0].t !== D.go.t || D.go.id && go[0].g !== String(D.go.id)) bad.push(n + ': ' + JSON.stringify([go, D.go])); if ((h.match(/aria-current="true"/g) || []).length !== 1 || !h.includes(`id="hd-t-${D.at}" aria-current="true"`)) bad.push(n + ': the foot'); }
  ok('in ' + Object.keys(ST).length + ' states, with one main button that says and does it', bad, []); ok('   and all four main places have their turn', [...new Set(seen)].sort(), ['dyn', 'h2h', 'season', 'tour']); }

console.log('all six are reached');
{ const bad = [], NEED = ['bt-new', 'bt-dyn', 'hm-back', 'qgpvp', 'tour-view', 'st-tro', 'hm-how']; for (const n in ST) for (const [w, hh] of [[375, 591], [320, 492], [430, 822], [1280, 724]]) { const h = at(ST[n][0], w, hh), ids = [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1]), D = MAP.facts();
    const twice = ids.filter((x, i) => ids.indexOf(x) !== i); if (twice.length) bad.push(n + ': twice ' + twice); const miss = [...NEED, ...(D.has ? ['bt-cont'] : []), ...(D.quiet.tour ? ['tour-new'] : []), ...(D.ach ? ['bt-ach'] : [])].filter(x => !ids.includes(x)); if (miss.length) bad.push(n + ': no ' + miss); KEYS.forEach(k => { if (!ids.includes('hd-t-' + k) || !page(h, k).s) bad.push(n + ': no way to ' + k); if (page(h, k).b.filter(b => b.go).length !== 1) bad.push(n + ' ' + k + ': not one main button'); }); if (!/data-snd/.test(h)) bad.push(n + ': no sound'); }
  ok('a button at the foot and a page for each; every id there, each once', [...new Set(bad)], []);
  const h = at(L + DY() + MANY); ok('   twelve games: the oldest on the main button, the rest each on its own crest', [(b => [b.find(x => x.go).g, b.filter(x => x.do === 'game' && !x.go).map(x => x.g).join()])(page(h, 'h2h').b)], [['g0', Array.from({ length: 11 }, (_, i) => 'g' + (i + 1)).join()]]);
  const x = at(L + DY() + MANY, 320, 492), g = page(x, 'h2h').b; ok('   on the smallest phone as many as go in, and the list for the others', [g.filter(b => b.do === 'game').length, (b => [b.do, b.t])(g.find(b => /^\+/.test(b.t)))], [6, ['h2h', '+6']]);
  /* what each of them does */
  const DOES = { cont: 'hub next', new: 'leaguePicker', dyn: 'hub dyn', h2h: 'pvpHub', back: 'hub back', hist: 'openTrophies setup', ach: 'openAch setup', tn: 'tourNew' }, wrong = []; at(L); const tap = (d, i) => { went.length = 0; run(`(MODES.DO[${JSON.stringify(d)}]||MAP.DO[${JSON.stringify(d)}])({},${JSON.stringify(i || '')})`); return went.join(); }; for (const d in DOES) if (tap(d) !== DOES[d]) wrong.push(d + ': ' + went); ok('what a button opens is what the map opens', wrong, []);
  ok('   a game, an invitation', [tap('game', 'g7'), tap('terms', 'g8')], ['pvpOpen g7', 'pvpAccept g8']);
  at(L + T); const a = tap('tv'); at(L); const b = tap('tv'); ok('   the tournament when there is one, else the past ones', [a, b, run('TRO_TAB')], ['tourOpen', 'openTrophies setup', 'tour']); }

console.log('who sees what');
{ const adm = [], oth = []; for (const n in ST) { const h = at(ST[n][0]); (run('WHO') === 'bft' ? adm : oth).push([n, /tour-new|Start new|admin/i.test(h)]); } ok('Start new is there for the admin, with none on or one over', adm.map(x => x[1]), [true, true, false]); ok('   and nobody else has a hint of it', oth.filter(x => x[1]), []); }

console.log('nothing is told');
{ const words = new Set(); for (const n in ST) at(ST[n][0]).replace(/<\/?(?:button|div|span|section|nav|p|h2|em|b|i)\b[^>]*>/g, '\n').replace(/<[^>]*>/g, '').split('\n').map(t => t.trim()).filter(Boolean).forEach(t => words.add(t)); const long = [...words].filter(t => t.split(/\s+/).length > 3 && !/Nabers/.test(t) || /[.!?]$/.test(t)); ok('names, numbers and buttons, none longer than three words', long, []); ok('   nothing in a state’s own word', [...words].filter(t => /waiting|your turn|final|live|locked|none|no /i.test(t) && !/finals$/i.test(t)), []); }

console.log('the pictures');
{ const bad = [], dim = f => { const b = fs.readFileSync(new URL('../' + f, import.meta.url)), i = b.indexOf('VP8L'), j = b.indexOf('VP8X'); if (j > 0) return [1 + b.readUIntLE(j + 12, 3), 1 + b.readUIntLE(j + 15, 3), b.length]; const v = b.readUInt32LE(i + 9); return [(v & 0x3fff) + 1, (v >> 14 & 0x3fff) + 1, b.length]; };
  for (const s in MODES.ART) for (const k of KEYS) { const [w, h, n] = dim('public/season/art2/pl-' + k + s + '.webp'), A = MODES.ART[s][k]; if (w !== A[0] || h !== A[1] || n > 48000) bad.push(k + s + ' ' + [w, h, n]); } for (const k of KEYS) { const [w, h, n] = dim('public/season/art2/pd-' + k + '.webp'); if (!at('').includes(`pd-${k}.webp" width="${w}" height="${h}"`) || n > 6000) bad.push('foot ' + k); }
  ok('each as large as the file says, and light', bad, []); ok('the four main places are the same size, at every size', Object.values(MODES.ART).map(A => new Set(['season', 'dyn', 'h2h', 'tour'].map(k => A[k][0])).size), [1, 1, 1]);
  const st = css.slice(css.indexOf('/* ═══ HOME: ONE PLACE LARGE ═══'), css.indexOf('/* ═══ end of modes ═══')); ok('never blurred', (st.match(/image-rendering:pixelated/g) || []).length, 3);
  ok('Silkscreen at 24 px only, no serif, nothing that moves by itself', [(st.match(/\d+px\/\d+px var\(--px\)/g) || []), /Cardo|serif\)|--serif/.test(st), /animation/.test(st), /requestAnimationFrame\((?!\(\)=>document\.fonts)|setInterval/.test(mod)], [['24px/20px var(--px)'], false, false, false]); }

console.log('the rest');
ok('no read of its own', /\bfetch\(|pvpGet\(|pvpLoad\(|pvpBoxGet\(|tourGet\(|XMLHttp|setInterval/.test(mod), false);
ok('the app knows it as the home, and the game’s own pages find it (an invitation, the list)', [mod.includes('<div class="mu menu hm hd">'), mod.includes('id="mp-map" data-tour')], [true, true]);
console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
