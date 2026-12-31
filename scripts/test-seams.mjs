/* What goes from one game into the next (12-30, the check of the joined line). node scripts/test-seams.mjs
   Everybody round the field is a picture for each thing he does, in his club's colours. Until 12-30 they were all kept: some two thousand more, seven megabytes, with every new opponent. */
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../public/season/' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (name, got, want) => { const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) { pass++; console.log('  PASS  ' + name); } else { fail++; console.log('  FAIL  ' + name + '\n          got  ' + g + '\n          want ' + w); } };
const cast = read('cast.js'), match = read('match.js'), line = a => { const i = cast.indexOf(a); if (i < 0) throw new Error('not there any more: ' + a); return cast.slice(i, cast.indexOf('\n', i)); };
/* the three pieces of cast.js themselves, over painters that only say what they were asked for */
const C = new Function(`const CVS=new Map(), WANT=[], ASKED=new Set(), SEEN=new Map(), DOES=new Set(), viewOf=f=>f, frames=n=>({n:2,F:[0,1]}); let spot=-1;
  const canvasOf=(o,n,f,v)=>{ const key=o.wk+o.pk+'|'+n+f+v, c={g:GAMES,d:o.wk+o.pk+'|'+n+v}; CVS.set(key,c); DOES.add(c.d); return c; };
  ${line('let GAMES=0; function newGame()')}\n${line('function get(o,n,f,v,now)')}\n  return canvasOf(o,n,f,v); }\n${line('function need(o,n,faces,k)')}
  return {CVS,DOES,WANT,ASKED,newGame,get,need,canvasOf};`)();
const who = k => ({ wk: 'w', pk: k }), keys = () => [...new Set([...C.CVS.keys()].map(k => k.slice(1).split('|')[0]))].sort().join(' ');
C.newGame(); for (const k of ['home', 'one', 'ref']) for (const f of [0, 1]) C.canvasOf(who(k), 'stand', f, 'down');
C.newGame(); ok('the second game still has the people of the first', keys(), 'home one ref'); for (const k of ['home', 'two', 'ref']) for (const f of [0, 1]) C.get(who(k), 'stand', f, 'down', true);
C.newGame(); ok('by the third the opponent of the first is gone, whoever was seen since stays', keys(), 'home ref two');
ok('   nobody counts as painted who is not', [...C.DOES].sort(), ['whome|standdown', 'wref|standdown', 'wtwo|standdown']);
C.get(who('home'), 'stand', 0, 'down', true); C.need(who('two'), 'stand', ['down']); ok('   and whoever is asked for and there is not painted again', C.WANT.length, 0);
C.newGame(); ok('   he stays because he was asked for, before anybody looked at him', keys(), 'home two');
C.need(who('one'), 'stand', ['down']); ok('   the one who went is painted anew when he comes back', C.WANT.length, 2);
for (let g = 0; g < 40; g++) { C.newGame(); for (let i = 0; i < 50; i++) C.canvasOf(who('g' + g), 'act' + i, 0, 'down'); } ok('forty opponents later there are the pictures of two', C.CVS.size, 100);
ok('every new game says so, once', [match.split('CAST.newGame()').length - 1, /start\(o\)\{[\s\S]{0,900}CAST\.newGame\(\)/.test(match)], [1, true]);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
