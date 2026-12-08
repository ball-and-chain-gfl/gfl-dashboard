/* THE SEASON BETS KNOW THE STANDINGS (user 12-08).
 *
 * The futures board used to price every season market off the rating alone, so
 * with one week left it had BFT +200 to win a West it had already clinched.
 * Now the rest of the regular season is played out on the Playoff Outlook's own
 * runs (poSimulate) and every market is read off the finishes (sbFuturesOdds).
 * These are the standings after week 13 of 2026, with week 14 still to play:
 *
 *   CLINCHED     a team nobody can catch is in, at one, and decided
 *   GONE         a team that cannot get there is at nothing, and decided
 *   LIVE         a race still on stays priced on both sides
 *   CONSERVED    one conference winner each, six in the field, two at each end
 *   THE OUTLOOK  asking for the extra markets changes none of its numbers
 *   FINISHED     with nothing left to play, every market is simply the table
 *
 * Run: node scripts/test-season-futures.mjs
 */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';

const SRC = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
const grab = lifter(new URL('../public/app.js', import.meta.url));
const M = assemble(grab, [
  'function schedNormCdf(z){', 'function schedInvNorm(p){',
  'const PO_RUNS=', 'const PO_TEAM_SD=', 'function poRng(seed){',
  'function poSimulate(list,base,games,spots,focus,tally){',
  'const sbDoneOf=', 'const sbOpen=', 'function sbFuturesOdds(list,confOf,base,games,spots){',
  'function sbFoldOutright(base,sim,fw){',
], ['poSimulate', 'sbFuturesOdds', 'sbFoldOutright', 'sbDoneOf', 'schedNormCdf'],
  'const schedWkSd=()=>26*Math.SQRT2;');

let pass = 0, fail = 0;
const ok = (name, cond, detail) => {
  console.log((cond ? '  PASS  ' : '  FAIL  ') + name);
  if (!cond) { if (detail !== undefined) console.log('        ' + detail); fail++; } else pass++;
};
const near = (a, b, tol) => Math.abs(a - b) <= tol;
const live = p => p > 0 && p < 1;

/* 2026 after week 13: w-l, points for, points against, best week */
const T = {
  TING: ['East', 9, 4, 1557.1, 1500.1, 147.4], GOOB: ['East', 8, 5, 1637.3, 1506.5, 144.6],
  KUNK: ['East', 6, 7, 1479.3, 1625.8, 156.4], MCM: ['East', 6, 7, 1335.7, 1506.0, 136.6],
  MWM: ['East', 5, 8, 1435.2, 1525.1, 142.4], KW: ['East', 3, 10, 1418.9, 1735.8, 139.0],
  BFT: ['West', 9, 4, 1820.2, 1432.3, 196.5], FMAN: ['West', 7, 6, 1597.4, 1382.2, 170.0],
  SW: ['West', 7, 6, 1541.6, 1596.8, 156.3], Bi: ['West', 7, 6, 1530.1, 1453.1, 160.6],
  MM: ['West', 7, 6, 1476.8, 1425.8, 156.9], WGLR: ['West', 4, 9, 1311.8, 1451.9, 136.9],
};
const list = Object.keys(T);
const confOf = {}, base = {};
list.forEach(o => { const [c, w, l, pf, pa, hi] = T[o]; confOf[o] = c; base[o] = { w, l, t: 0, pf, pa, hi }; });
const ppg = o => T[o][3] / 13;
/* week 14, priced the way the Schedule prices a game: the projected margin over the spread */
const game = (a, b) => ({ a, b, w: 14, muA: ppg(a), muB: ppg(b),
  p: M.schedNormCdf((ppg(a) - ppg(b)) / (26 * Math.SQRT2)) });
const wk14 = [game('MCM', 'BFT'), game('KW', 'WGLR'), game('Bi', 'FMAN'),
  game('KUNK', 'MWM'), game('SW', 'TING'), game('MM', 'GOOB')];
const F = M.sbFuturesOdds(list, confOf, base, wk14, 6);
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);

console.log('1. THE WEST IS BFT\'S, AND THE BOARD SAYS SO');
{
  ok('BFT wins the West in every finish', F.conf.BFT === 1, F.conf.BFT);
  ok('so the market is decided for BFT', M.sbDoneOf(F.conf.BFT) === 'won');
  ok('and nobody else in the West can win it',
    ['FMAN', 'SW', 'Bi', 'MM', 'WGLR'].every(o => F.conf[o] === 0 && M.sbDoneOf(F.conf[o]) === 'out'));
}

console.log('\n2. THE EAST IS STILL A RACE BETWEEN TWO');
{
  ok('the Tinglers and the Goobers are both live', live(F.conf.TING) && live(F.conf.GOOB),
    `${F.conf.TING} / ${F.conf.GOOB}`);
  ok('the Tinglers lead it, one win clear', F.conf.TING > F.conf.GOOB);
  ok('and between them they are all of it', near(F.conf.TING + F.conf.GOOB, 1, 1e-9));
  ok('nobody at six wins or fewer can get there',
    ['KUNK', 'MCM', 'MWM', 'KW'].every(o => F.conf[o] === 0));
}

console.log('\n3. THE PLAYOFF FIELD');
{
  ok('six places, every finish', near(sum(F.playoffs), 6, 1e-9), sum(F.playoffs));
  ok('BFT, the Tinglers and the Goobers are in',
    ['BFT', 'TING', 'GOOB'].every(o => F.playoffs[o] === 1), ['BFT', 'TING', 'GOOB'].map(o => F.playoffs[o]).join(' '));
  /* The Goobers at 8-5 can be caught on record by four 7-6 teams, but those
     four play each other or the Goobers this week, so at most three get there:
     the head-to-heads clinch it, which a floor-and-ceiling count cannot see. */
  ok('the Goobers are in on the head-to-heads alone', M.sbDoneOf(F.playoffs.GOOB) === 'won');
  ok('the Wigglers, Whittingham and the Miners are out',
    ['WGLR', 'KW', 'MWM'].every(o => F.playoffs[o] === 0));
  ok('the four 7-6 teams are all still live',
    ['FMAN', 'SW', 'Bi', 'MM'].every(o => live(F.playoffs[o])));
}

console.log('\n4. BOTH ENDS OF THE TABLE');
{
  ok('two top seeds, every finish', near(sum(F.top2), 2, 1e-9));
  ok('BFT is a top-two seed', F.top2.BFT === 1);
  ok('the second bye is between the Tinglers and the Goobers',
    near(F.top2.TING + F.top2.GOOB, 1, 1e-9) && live(F.top2.TING) && live(F.top2.GOOB));
  ok('two bottom seeds, every finish', near(sum(F.bot2), 2, 1e-9));
  ok('Whittingham is in the bottom two', F.bot2.KW === 1);
}

console.log('\n5. THE POINTS MARKETS');
{
  ok('BFT has the most points, 183 clear with a week left', F.mostPf.BFT === 1);
  /* points against is what the other side scores, so even 110 clear is not quite certain */
  ok('Whittingham very nearly has the most points against, 110 clear', F.mostPa.KW > 0.99 && F.mostPa.KW < 1, F.mostPa.KW);
  ok('the fewest points is the Wigglers or Motor City, 24 apart',
    near(F.fewPf.WGLR + F.fewPf.MCM, 1, 0.01) && live(F.fewPf.WGLR) && live(F.fewPf.MCM),
    `${F.fewPf.WGLR} / ${F.fewPf.MCM}`);
  ok('BFT\'s 196.5 is very nearly the best week, but not certainly',
    F.highWeek.BFT > 0.9 && F.highWeek.BFT < 1, F.highWeek.BFT);
}

console.log('\n6. THE WINS LINES');
{
  const pBft = 1 - wk14[0].p;
  ok('BFT over 9.5 is the chance they win this week', near(F.winsOver('BFT', 9.5), pBft, 0.03),
    `${F.winsOver('BFT', 9.5)} vs ${pBft}`);
  ok('BFT over 8.5 is already won', F.winsOver('BFT', 8.5) === 1);
  ok('Whittingham over 4.5 is already lost', F.winsOver('KW', 4.5) === 0);
  ok('every team\'s mean is its wins plus what is left to win',
    near(F.mean.BFT, 9 + pBft, 0.03), F.mean.BFT);
}

console.log('\n7. THE OUTLOOK IS UNTOUCHED, AND THE SAME FOOTBALL GIVES THE SAME NUMBER');
{
  const plain = M.poSimulate(list, base, wk14, 6, null);
  const asked = M.poSimulate(list, base, wk14, 6, null, () => {});
  ok('the playoff odds are the same with or without the tally',
    list.every(o => plain.made[o] === asked.made[o] && plain.mean[o] === asked.mean[o]));
  ok('and the futures read the Outlook\'s own field', list.every(o => F.playoffs[o] === plain.made[o]));
  const again = M.sbFuturesOdds(list, confOf, base, wk14, 6);
  ok('a second run is identical', JSON.stringify([again.conf, again.mostPf, again.highWeek, again.top2])
    === JSON.stringify([F.conf, F.mostPf, F.highWeek, F.top2]));
}

console.log('\n8. A FINISHED REGULAR SEASON IS JUST THE TABLE');
{
  /* week 14 as it might go: the home side wins every game by ten */
  const fin = {};
  list.forEach(o => { fin[o] = { ...base[o] }; });
  wk14.forEach(g => { fin[g.a].w++; fin[g.b].l++; fin[g.a].pf += 120; fin[g.b].pf += 110;
    fin[g.a].pa += 110; fin[g.b].pa += 120; });
  const D = M.sbFuturesOdds(list, confOf, fin, [], 6);
  const every = o => Object.values(o).every(p => p === 0 || p === 1);
  ok('every market is decided', [D.conf, D.playoffs, D.top2, D.bot2, D.mostPf, D.fewPf, D.mostPa, D.highWeek].every(every));
  const table = list.slice().sort((a, b) => (fin[b].w - fin[a].w) || (fin[b].pf - fin[a].pf));
  ok('the field is the top six on record, then points', table.slice(0, 6).every(o => D.playoffs[o] === 1)
    && table.slice(6).every(o => D.playoffs[o] === 0), table.join(' '));
  ok('Motor City\'s win over BFT still leaves BFT the West', D.conf.BFT === 1);
  ok('the Tinglers lose, but so do the Goobers, so the East stays with the Tinglers',
    D.conf.TING === 1 && D.conf.GOOB === 0);
  /* and the other way round: the Goobers win and the Tinglers lose, level at 9-5 */
  const alt = {};
  list.forEach(o => { alt[o] = { ...fin[o] }; });
  alt.GOOB.w++; alt.GOOB.l--; alt.MM.w--; alt.MM.l++;
  const E = M.sbFuturesOdds(list, confOf, alt, [], 6);
  ok('level at 9-5, points for gives the Goobers the East', E.conf.GOOB === 1 && E.conf.TING === 0);
}

console.log('\n9. FOLDING THE STANDINGS INTO A MARKET');
{
  const a = M.sbFoldOutright([0.5, 0.3, 0.2], [1, 0, 0], 0.25);
  ok('one team at one decides it, whatever the rating said',
    a.fair.join() === '1,0,0' && a.done.join() === 'won,out,out');
  const b = M.sbFoldOutright([0.5, 0.3, 0.2], [0.6, 0.4, 0], 1);
  ok('with the full evidence the market is the simulation', near(b.fair[0], 0.6, 1e-9) && b.fair[2] === 0);
  ok('and a team it never once produced is gone', b.done[2] === 'out' && b.done[0] === null);
  const c = M.sbFoldOutright([0.5, 0.3, 0.2], [0.2, 0.3, 0.5], 0.5);
  ok('part way in, it is the two mixed', near(c.fair[0], 0.35, 1e-9) && near(c.fair[2], 0.35, 1e-9));
  const d = M.sbFoldOutright([0.5, 0.3, 0.2], [undefined, undefined, undefined], 1);
  ok('and a team the simulation knows nothing about keeps its rating', d.fair.join() === '0.5,0.3,0.2');
}

console.log('\n10. THE BOARD IS WIRED TO IT');
{
  const build = SRC.slice(SRC.indexOf('function sbBuild(){'), SRC.indexOf('/* ── THE MARKET ──'));
  ['fut&&fut.conf', 'fut&&fut.playoffs', "'fa-arrows-up-down',fut)", 'fut&&fut.mostPf', 'fut&&fut.fewPf',
    'fut&&fut.mostPa', 'fut&&fut.highWeek', 'sim:fut&&fut.top2', 'sim:fut&&fut.bot2'].forEach(s =>
    ok('every season market reads the standings: ' + s, build.includes(s)));
  ok('the simulation runs before the markets, behind the re-entry guard',
    build.indexOf('_sbBuilding={rows') > 0 && build.indexOf('_sbBuilding={rows') < build.indexOf('const confs={};')
    && build.includes('if(_sbBuilding&&_sbBuilding.stamp===stamp) return _sbBuilding;')
    && build.includes('finally{ _sbBuilding=null; }'));
  ok('a decided selection is drawn with a tick, not a price', SRC.includes("p.done==='won'?sbDoneCell('Clinched')")
    && SRC.includes("p.done==='yes'?sbDoneCell('Yes')") && SRC.includes("p.done==='o'?sbDoneCell('O '+ln)"));
  ok('and a cash-out on one is worth all of it or none', SRC.includes("if(m.type==='outright') return pk.done==='won'?1:0;"));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
