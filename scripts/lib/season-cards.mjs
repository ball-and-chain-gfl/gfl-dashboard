/* THE REAL CARDS, IN NODE. The game shapes its card files as the page opens (the new ratings, the speed scale, Gabe
 * Davis, the cap on Speed). This runs that very code, cut out of the built page, on the built files, so a script sees
 * the same 880 cards with the same overalls and tiers the game does.
 *
 *   import { cards } from './lib/season-cards.mjs';
 *   const { POOL, DEFS, TIER, isPurp, AB } = cards();
 */
import fs from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../public/season/', import.meta.url);
const read = f => fs.readFileSync(new URL(f, S), 'utf8').replace(/\r\n/g, '\n');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); if (i < 0 || j < 0) throw new Error('season-cards: the page has no "' + a.slice(0, 60) + '"'); return s.slice(i, j); };
const line = (s, a) => between(s, a, '\n');

export function cards() {
  const page = read('index.html'), eng = read('engine.js');
  const ctx = vm.createContext({ Math, Set, Map, Object, Array, Number, String,
    POOL: JSON.parse(read('rated.json')), DEFS: JSON.parse(read('defenses.json')), ATT: JSON.parse(read('attrs.json')), NEWR: JSON.parse(read('ratings.json')),
    TEA: JSON.parse(read('te-after.json')), ATTR: { TE: [] } });   /* (12-24) the tight ends' four numbers with After catch, as the page loads them; ATTR only takes the label */
  vm.runInContext([
    line(page, 'const PURP_IDS='), between(page, 'const TIER=', 'const RESC='), line(page, 'const RESC='), line(page, 'const clamp='), line(page, 'const AB={'),
    line(eng, 'const SPD_BASE={'), line(eng, 'const SPD_G='), line(eng, 'const POSW={'),
    between(page, "POOL.forEach(p=>{ const q=NEWR[", '\n  const tid='),
    'this.out={POOL,DEFS,TIER,isPurp,AB};'].join('\n'), ctx);
  return ctx.out;
}
