/* What goes from one game into the next (12-30, the check of the joined line). node scripts/test-seams.mjs
   Everybody round the field is a picture for each thing he does, in his club's colours. Until 12-30 they were all kept: some two thousand more, seven megabytes, with every new opponent.
   A game he leaves takes its card, its locked buttons and an injury's card with it.
   SRC=<another public/season folder> runs it on another copy */
import fs from 'node:fs';
const DIR = process.env.SRC ? 'file:///' + process.env.SRC.replace(/\\/g, '/').replace(/\/?$/, '/') : new URL('../public/season/', import.meta.url).href;
const read = f => fs.readFileSync(new URL(f, DIR), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const group = (n, f) => { console.log(n); try { f(); } catch (e) { fail++; console.log('  FAIL  ' + n + ': ' + (e && e.message)); } }, ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  PASS  ' + name); } else { fail++; console.log('  FAIL  ' + name + '\n          got  ' + g + '\n          want ' + w); } };
const cast = read('cast.js'), match = read('match.js'), season = read('season.js'), line = a => { const i = cast.indexOf(a); if (i < 0) throw new Error('not there any more: ' + a); return cast.slice(i, cast.indexOf('\n', i)); };

group('THE DRAWINGS OF AN OPPONENT', () => {   /* the three pieces of cast.js themselves, over painters that only say what they were asked for */
const C = new Function(`const CVS=new Map(), WANT=[], ASKED=new Set(), SEEN=new Map(), viewOf=f=>f, frames=n=>({n:2,F:[0,1]}); let spot=-1;
  const canvasOf=(o,n,f,v)=>{ const key=o.wk+o.pk+'|'+n+f+v, c={g:GAMES,k:o.kind==='ref'}; CVS.set(key,c); return c; };
  ${line('let GAMES=0; function newGame()')}\n${line('function get(o,n,f,v,now)')}\n  return canvasOf(o,n,f,v); }\n${line('function need(o,n,faces,k)')}
  return {CVS,WANT,ASKED,newGame,get,need,canvasOf};`)();
const who = k => ({ wk: 'w', pk: k }), keys = () => [...new Set([...C.CVS.keys()].map(k => k.slice(1).split('|')[0]))].sort().join(' ');
C.newGame(); for (const k of ['home', 'one', 'ref']) for (const f of [0, 1]) C.canvasOf(who(k), 'stand', f, 'down');
C.newGame(); ok('the second game still has the people of the first', keys(), 'home one ref'); for (const k of ['home', 'two', 'ref']) for (const f of [0, 1]) C.get(who(k), 'stand', f, 'down', true);
C.newGame(); ok('by the third the opponent of the first is gone, whoever was seen since stays', keys(), 'home ref two');
C.get(who('home'), 'stand', 0, 'down', true); C.need(who('two'), 'stand', ['down']); ok('   and whoever is asked for and there is not painted again', C.WANT.length, 0);
C.newGame(); ok('   he stays because he was asked for, before anybody looked at him', keys(), 'home two');
C.need(who('one'), 'stand', ['down']); ok('   the one who went is painted anew when he comes back', C.WANT.length, 2);
for (let g = 0; g < 40; g++) { C.newGame(); for (let i = 0; i < 50; i++) C.canvasOf(who('g' + g), 'act' + i, 0, 'down'); } ok('forty opponents later there are the pictures of two', C.CVS.size, 100);
C.canvasOf({ wk: 'w', pk: 'off', kind: 'ref' }, 'nogood', 0, 'down'); for (let g = 0; g < 5; g++) C.newGame(); ok('an official and his signals stay: they are asked for ahead only once', [keys(), cast.includes("g:GAMES,k:o.kind==='ref'}; CVS.set(key,c)")], ['off', true]);
ok('every new game says so, once', [match.split('CAST.newGame()').length - 1, /start\(o\)\{[\s\S]{0,900}CAST\.newGame\(\)/.test(match)], [1, true]); });

group('A GAME HE LEAVES', () => {   /* the page's own offField and hurtNotice */
  const off = season.match(/function offField\(\)\{.*\}/)[0].replace(/\/\*.*$/, ''), leave = $ => new Function('SIM', 'GAME', '$', off + ' return offField;')({ stop() {} }, { show() {} }, $)();
  { const has = {}, N = {}; leave(k => N[k] = N[k] || (has[k] = new Set(['lock']), { className: 'banner show', classList: { remove: c => has[k].delete(c) }, style: { removeProperty() {} } }));
    ok('with a card up: the card goes, and the buttons it had locked are free, the play buttons and the drive\'s', [N['#ban'].className, ...['#ctrl', '#drive'].map(k => has[k] ? has[k].size : 'not looked at'), /function pvpLeaveNow\(\)\{ offField\(\);/.test(season), /MATCH\.keep\(true\); offField\(\);/.test(season)], ['banner', 0, 0, true, true]); }
  { const card = { className: 'hurtn show' }; leave(k => k === '#hurtn' ? card : { classList: { remove() {} }, style: { removeProperty() {} } });
    const late = [], put = [], M = { gid: 4 }, say = new Function('setTimeout', '$', 'document', 'performance', 'M', 'esc', 'SHOT', 'isBackup', match.match(/  function hurtNotice\(p,inj,sub\)\{[\s\S]*?\},450\); \}/)[0] + ' return ()=>hurtNotice({n:"A"},{n:"B"},{n:"C"});')(g => late.push(g), k => k === '#scr-game' ? { appendChild: e => put.push(e) } : null, { createElement: () => ({}) }, { now: () => 0 }, M, String, String, () => true);
    const after = g => { put.length = 0; M.gid = 4; M.away = false; late.length = 0; say(); g(); try { late[0](); } catch (e) {} return put.length; };
    ok('the card of an injury goes too, also one that was still on its way when he left; in the same game it comes up', [card.className, after(() => {}), after(() => { M.away = true; }), after(() => { M.gid = 5; })], ['hurtn', 1, 0, 0]); } });
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
