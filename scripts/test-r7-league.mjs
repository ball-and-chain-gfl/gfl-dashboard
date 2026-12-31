/* THE GFL IS TODAY'S TWELVE (12-31): the league called The GFL is the twelve managers' teams under the names they have now, in the picture on the picker and in the season itself. Reads files only: no network, no database.
   Run: node scripts/test-r7-league.mjs */
import fs from 'node:fs';
import vm from 'node:vm';
import { lifter } from './lib/lift.mjs';
const url = n => new URL('../public/season/' + n, import.meta.url), rd = n => fs.readFileSync(url(n), 'utf8').replace(/\r\n/g, '\n');
let pass = 0, fail = 0; const ok = (n, g, w = true) => { const a = JSON.stringify(g), b = JSON.stringify(w); if (a === b) { pass++; console.log('  PASS  ' + n); } else { fail++; console.log('  FAIL  ' + n + '\n          got  ' + a + '\n          want ' + b); } };
const sea = rd('season.js'), hub = rd('hub.js'), pvp = rd('pvp.js'), T = JSON.parse(fs.readFileSync(url('teams.json'), 'utf8')), grab = lifter(url('season.js')), line = (s, a) => { const i = s.indexOf(a); if (i < 0) throw new Error('no ' + a); return s.slice(i); };
const teamsFn = line(pvp, 'const pvpTeams=').match(/^[\s\S]*?\}\)\); \};/)[0];
const world = (me, list, tid = '10') => { const C = vm.createContext({ TEAMS: T, ME: { name: me }, PVP_LEAGUE: list, pvpTid: () => tid, out: null });
  vm.runInContext(grab('function leaguePool(') + '\n' + grab('function leagueNow(') + '\n' + line(sea, 'const leagueOf=').split('\n')[0] + '\n' + teamsFn + '\nout={now:leagueOf({id:"gfl",teams:12}),small:leagueOf({id:"standard",teams:8})}', C); return C.out; };
const NOW = {}; T.forEach(t => { if (!NOW[t.teamId] || t.first > NOW[t.teamId].first) NOW[t.teamId] = t; });
const names = Object.values(NOW).map(t => t.name).sort(), BFT = 'The Bryan Football Team';
ok('there are twelve teams today', names.length, 12);
{ const w = world(BFT, null); ok('on its own the game takes each team by its latest name, and yours is not an opponent', w.now.map(t => t.name).sort(), names.filter(n => n !== BFT)); ok('one team a manager, each with its number', new Set(w.now.map(t => String(t.teamId))).size, 11); ok('the smaller leagues still draw from every team there has been', w.small.length > 20); }
{ const L = Object.values(NOW).map(t => [String(t.teamId), t.teamId === 4 ? 'A Name From This Week' : t.name, 'https://x/' + t.teamId + '.png', '']); const w = world(BFT, L);
  ok('from the dashboard it takes the names of today, a rename included', w.now.map(t => t.name).sort(), names.filter(n => n !== BFT).map(n => n === NOW[4].name ? 'A Name From This Week' : n).sort()); ok('a renamed team shows the picture it has today', w.now.find(t => t.name === 'A Name From This Week').logo, 'https://x/4.png'); }
ok('no past name gets in', T.filter(t => t !== NOW[t.teamId]).filter(t => world(BFT, null).now.some(x => x.name === t.name)).map(t => t.name), []);
ok('a list that is short is no league: every team, as before', world(BFT, [['1', 'Only One', '', '']]).now.length > 20);
ok('the picker draws it and the season plays it', [hub.includes("L=p.id==='gfl'?[ME,...leagueOf(p)]:ring"), sea.includes('opp=leagueOf(P).sort(')], [true, true]);
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
