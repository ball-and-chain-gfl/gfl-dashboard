/* AFTER THE LAST GAME THE SITE STOPS WHERE IT IS.
 *
 * Nothing is wiped and nothing moves on until config.season is turned by hand:
 * the same week, the same book, the same plants and the same takes in March and
 * in August as on the night it ended. And with a new season set, all of it runs.
 *
 *   node scripts/test-freeze.mjs
 */
import fs from 'fs';
import { lifter, assemble } from './lib/lift.mjs';
let pass = 0, fail = 0;
const ok = (n, g, w = true) => { const c = JSON.stringify(g) === JSON.stringify(w); c ? pass++ : fail++; console.log(`  ${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : `\n          got  ${JSON.stringify(g)}\n          want ${JSON.stringify(w)}`}`); };
const grab = lifter(new URL('../public/app.js', import.meta.url));
const real = Date.now;
let now = 0; Date.now = () => now;
const make = season => assemble(grab, ['const BK_TZ=', 'function bkChiParts(', 'function bkChiMs(', 'function nflSeasonYear(){', 'let _seasonEnd=', 'function seasonEndAt(',
  'const seasonShut=', 'const leagueNow=', 'const newsNow=', 'function realWeekStart(', 'function tueWeekStart(', 'function bucksWeekKey(', 'const TAKES_TZ=', 'function takesWeekKey(',
  'const PLANT_STAGES=', 'const PLANT_STEP_MS=', 'const PLANT_DRY_STEPS=', 'const PLANT_DEAD_STEPS=', 'const PLANT_CYCLE_STEPS=', 'function plantStageOf(', 'function sbSeason(){'],
['seasonEndAt', 'seasonShut', 'leagueNow', 'newsNow', 'bucksWeekKey', 'takesWeekKey', 'plantStageOf', 'sbSeason', 'nflSeasonYear'],
`const _CFG={season:${season}}, poFinalWeek=()=>17, bucksTestMs=()=>0, plantMsFor=()=>864e5;`);
const at = s => { now = Date.parse(s); };
const wk = M => [M.bucksWeekKey(new Date(now)), M.takesWeekKey(new Date(now))];

const A = make(2026);
ok('2026 ends at 6am Central on Tuesday 5 January', new Date(A.seasonEndAt(2026)).toISOString(), '2027-01-05T12:00:00.000Z');
ok('2027 ends on Tuesday 4 January 2028', new Date(A.seasonEndAt(2027)).toISOString(), '2028-01-04T12:00:00.000Z');
at('2027-01-05T04:15:00Z'); ok('not shut at the last whistle', A.seasonShut(), false); const last = wk(A), plant = now - 2.6 * 864e5, was = A.plantStageOf(plant, 'x').stage;
for (const d of ['2027-01-05T12:00:01Z', '2027-01-12T15:00:00Z', '2027-03-15T16:00:00Z', '2027-08-20T16:00:00Z']) {
  at(d); ok(`${d.slice(0, 10)}: shut, the same week, the same season, the plant as it was`, [A.seasonShut(), wk(A), A.sbSeason(), A.nflSeasonYear(), A.plantStageOf(plant, 'x').revivals], [true, last, 2026, 2026, 0]);
}
ok('a plant does not die over the winter', A.plantStageOf(plant, 'x').stage, was);
ok('news stands a day and a half after the end, so the last results stay', new Date(A.newsNow()).toISOString(), '2027-01-07T00:00:00.000Z');
const B = make(2027);
at('2027-08-31T15:00:00Z'); ok('turned to 2027 in August, everything runs again', [B.seasonShut(), B.leagueNow() === now, B.sbSeason(), B.bucksWeekKey(new Date(now))], [false, true, 2027, '2027-08-31']);
Date.now = real;

/* every way in is shut */
const src = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const has = (fn, n = 260) => { const i = src.indexOf(fn); return i >= 0 && src.slice(i, i + n).includes('seasonShut()'); };
for (const fn of ['async function waterPlant(', 'const eggLive=', 'function bkQuestions(', 'function sbMkShut(', 'async function takesPost(', 'function takesReact(', 'async function ttSend(', 'async function sbPlaceBet(', 'async function cpSubmit(', 'async function pkSubmit('])
  ok(`${fn.replace(/^(async )?(function|const) /, '').replace(/[(=]$/, '')} stops with the season`, has(fn));
const cfg = fs.readFileSync(new URL('../public/config.js', import.meta.url), 'utf8');
ok('config names the season', /^\s*season:\s*\d{4},/m.test(cfg));
const { nflSeasonYear } = await import('./lib/nfl-season.mjs');
ok('and the jobs read the same one', nflSeasonYear(), Number(/^\s*season:\s*(\d{4})/m.exec(cfg)[1]));
for (const f of ['archive-week', 'archive-poll', 'archive-charts', 'archive-trades', 'archive-transactions', 'archive-season', 'settle-bets', 'poll-live'])
  ok(`${f} takes it from there`, /from '\.\/lib\/nfl-season\.mjs'/.test(fs.readFileSync(new URL(`./${f}.mjs`, import.meta.url), 'utf8')));

console.log(`\n${fail ? 'FAILED' : 'ok'}  ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
