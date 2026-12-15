/* THE SEASON'S RECORD: WRITTEN ONCE IT IS OVER, AND NOT MOVED AFTER.
 *
 * Two halves. The save is run against a small made-up league and walked through
 * the end of a season: before the last whistle, at it, once ESPN has closed the
 * week, and a week later. Then every season already locked in public/data is
 * checked file by file against the fingerprint taken when it was locked, so a
 * change to a finished season turns this red.
 *
 *   node scripts/test-record.mjs
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import http from 'http';
import crypto from 'crypto';
import { spawn } from 'child_process';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : '   ' + x}`); };

/* ---- a league of twelve, seventeen weeks ---- */
const W = 17, T = 12; let stage = 'before', logo2 = true;
const players = Object.fromEntries(Array.from({ length: 150 }, (_, i) => [i + 1, { pts: 5, slot: 2, started: true, team: i % T + 1, n: 'P' + i, pos: 2 }]));
const core = () => ({ seasonId: 2026, settings: {}, status: {},
  teams: Array.from({ length: T }, (_, i) => ({ id: i + 1, name: 'Team ' + (i + 1), primaryOwner: `{O${i + 1}}`, playoffSeed: i + 1,
    logo: `https://img.test/${i + 1}.png`, rankCalculatedFinal: stage === 'closed' ? i + 1 : 0, record: { overall: { wins: 7, losses: 7, ties: 0, pointsFor: 1500, pointsAgainst: 1500 } } })),
  schedule: Array.from({ length: W * 6 }, (_, i) => { const w = Math.floor(i / 6) + 1, done = w < W || stage === 'closed';
    return { matchupPeriodId: w, winner: done ? 'HOME' : 'UNDECIDED', home: { teamId: i % 6 + 1, totalPoints: done ? 100 : 0 }, away: { teamId: i % 6 + 7, totalPoints: done ? 90 : 0 } }; }) });
const S = v => ({ stringValue: String(v) });
const profile = (id, team, extra) => ({ name: 'x/profiles/' + id, fields: { k1: S('user' + id), k2: S('SECRET'), teamId: S(team), kit: S('{}'), ntSeen: S('[]'),
  pk_2026_w5: S('{"a":1}'), pk_2025_w5: S('old'), tv_td_2026_1_2_3: S('1'), inv: S('[]'), ...extra } });
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), t = u.searchParams.get('type'), send = o => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(o)); };
  if (u.pathname.startsWith('/docs/profiles')) return send({ documents: [...Array.from({ length: T }, (_, i) => profile('m' + i, i + 1)), profile('test', 1)] });
  if (u.pathname === '/docs:runQuery') return send([{ readTime: 'x' }, { document: { name: 'x/bets/b1', fields: { owner: S('m1'), season: S(2026), ts: S(1), status: S('won') } } }, { document: { name: 'x/bets/b2', fields: { owner: S('test'), season: S(2026), ts: S(2), status: S('won') } } }]);
  if (t === 'logo') { if (!logo2 && /\/2\.png/.test(u.searchParams.get('url'))) { r.statusCode = 502; return r.end(); } r.setHeader('content-type', 'image/png'); return r.end(Buffer.alloc(400, 7)); }
  if (t === 'nflstate') return send({ season: 2026, week: W, games: [{ s: 'post' }, { s: stage === 'before' ? 'in' : 'post' }] });
  const teams = Object.fromEntries(Array.from({ length: T }, (_, i) => [i + 1, {}]));
  if (t === 'playerscores') return send({ players });
  if (t === 'draft') return send({ season: 2026, picks: Array(168).fill({}) });
  if (t === 'seasonstats') return send({ season: 2026, players: Array(600).fill({}) });
  if (t === 'lineups') return send({ season: 2026, weeks: Object.fromEntries(Array.from({ length: W }, (_, i) => [i + 1, {}])) });
  if (t) return send({ season: 2026, teams });
  send(core());
});
await new Promise(r => srv.listen(0, r));
const at = `http://localhost:${srv.address().port}`;
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'gfl-record-'));
const has = n => fs.existsSync(path.join(out, n)), read = n => JSON.parse(fs.readFileSync(path.join(out, n), 'utf8'));
const finalFile = path.join(out, 'stub.txt');
fs.writeFileSync(finalFile, JSON.stringify({ cm: { season: '2026', mode: 'transactions', scores: Object.fromEntries(Array.from({ length: T }, (_, i) => [i + 1, i])), breakdown: {} },
  leaderboards: Array.from({ length: T }, (_, i) => ({ teamId: i + 1 })) }));
for (const n of ['transactions', 'trades', 'polls', 'charts']) fs.writeFileSync(path.join(out, `${n}-2026.json`), '{}');
const run = now => new Promise(r => { let o = ''; const k = spawn(process.execPath, ['scripts/archive-season.mjs', '2026'], { env: { ...process.env, GFL_BASE: at + '/api', GFL_DOCS: at + '/docs', GFL_OUT: out, GFL_NOW: now, GFL_FINAL: finalFile } });
  k.stdout.on('data', d => { o += d; }); k.stderr.on('data', d => { o += d; }); k.on('exit', () => r(o)); });
const all = () => Object.fromEntries(fs.readdirSync(out, { recursive: true }).filter(f => /\./.test(f)).map(f => [f, crypto.createHash('md5').update(fs.readFileSync(path.join(out, f))).digest('hex')]));

let o = await run('2027-01-04T20:00:00Z');
ok('with a game still on, nothing is written', !has('record-2026.json') && !has('picks-2026.json') && /not over/.test(o), o);
stage = 'whistle'; o = await run('2027-01-05T04:20:00Z');
ok('at the last whistle the picks, bets and logos are saved', has('picks-2026.json') && has('bets-2026.json') && has('logos.json'), o);
ok('the standings wait for ESPN to close the week', !has('season-2026.json') && !has('cm-2026.json'));
const p = JSON.stringify(read('picks-2026.json'));
ok('no sign-in details, and nothing from another season', !/SECRET|k1|k2|user|ntSeen|2025/.test(p), p.slice(0, 200));
ok('this season\'s picks, votes and bank are there', /pk_2026_w5/.test(p) && /tv_td_2026/.test(p) && /"inv"/.test(p));
ok('the test account is left out of both', !/"test"/.test(p) && read('bets-2026.json').count === 1);
stage = 'closed'; o = await run('2027-01-05T13:00:00Z');
ok('once the week closes the whole season is on file', ['season', 'draft', 'seasonstats', 'tenure', 'topscorers', 'lineups', 'lineupiq', 'weekly', 'cm', 'final'].every(n => has(`${n}-2026.json`)), o);
ok('the champion and every place are in it', read('final-2026.json').standings.map(x => x.rank).join() === Array.from({ length: T }, (_, i) => i + 1).join());
ok('but it is not locked while corrections can land', read('record-2026.json').locked === false && !read('record-2026.json').missing.length, o);
let was = JSON.stringify(all()); await run('2027-01-06T13:00:00Z');
ok('a second run with nothing new changes no file', JSON.stringify(all()) === was);
logo2 = false; o = await run('2027-01-12T13:00:00Z');
ok('a week after the whistle it locks', read('record-2026.json').locked === true, o);
was = JSON.stringify(all()); stage = 'before'; o = await run('2027-02-01T13:00:00Z');
ok('and after that nothing is written again, whatever ESPN says', JSON.stringify(all()) === was && /locked/.test(o), o);
srv.close(); fs.rmSync(out, { recursive: true, force: true });

/* ---- what the page does with it ---- */
const src = fs.readFileSync('public/app.js', 'utf8').replace(/\r\n/g, '\n');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('not found: ' + a); return src.slice(i, j); };
const page = (files, year = 2027, win = {}, shut = false) => { const asked = []; const f = new Function('fetch', 'nflSeasonYear', 'window', 'BASE', 'seasonShut',
  cut('const CM_LOCK_FROM=', '// ── OFFICIAL COACHING') + cut('let _logoFile=', 'function teamInitials') + 'return {cmLocked,seasonFile,logosLoad,proxyLogo};')
  (async u => { asked.push(u); return { ok: u in files, json: async () => JSON.parse(JSON.stringify(files[u])) }; }, () => year, win, '/api/espn', () => shut); return { ...f, asked }; };
const done = [{ home: {}, away: {}, winner: 'HOME' }], open = [{ home: {}, away: {}, winner: 'UNDECIDED' }];
const cm = { '/data/cm-2026.json': { mode: 'transactions', scores: { 1: 2 }, breakdown: { 1: { detail: { txTypes: ['WAIVER'] } } } } };
let P = page(cm); const L = await P.cmLocked('2026', done);
ok('a finished season\'s Coaching Metric is the saved one', L && L.scores[1] === 2 && L.breakdown[1].detail.txTypes.has('WAIVER'));
P = page(cm); ok('a season still being played never asks for one', (await P.cmLocked('2026', open)) === null && !P.asked.length);
P = page(cm, 2027, { __cmFresh: true }); ok('the save itself reads the live sum', (await P.cmLocked('2026', done)) === null);
P = page({ '/data/season-2026.json': { teams: [{}], schedule: [{}] } });
ok('a past season\'s teams and games come from the file', !!(await P.seasonFile('2026')) && (await P.seasonFile('2027')) === null);
P = page({ '/data/season-2026.json': { teams: [{}], schedule: [{}] } }, 2026); const during = await P.seasonFile('2026');
P = page({ '/data/season-2026.json': { teams: [{}], schedule: [{}] } }, 2026, {}, true);
ok('and the season just finished is read from it once the site has stopped', during === null && !!(await P.seasonFile('2026')));
P = page({ '/data/logos.json': { 'https://a.b/c.png': 'x.png' } }); await P.logosLoad();
ok('a saved crest is used, any other goes through the proxy', P.proxyLogo('http://a.b/c.png') === '/data/logos/x.png' && /type=logo/.test(P.proxyLogo('https://a.b/d.png')));

/* ---- seasons already set in stone ---- */
const D = 'public/data';
const sha = f => crypto.createHash('sha256').update(/\.(svg|json)$/.test(f) ? fs.readFileSync(f, 'utf8').replace(/\r/g, '') : fs.readFileSync(f)).digest('hex');
for (const f of fs.readdirSync(D).filter(x => /^record-\d+\.json$/.test(x))) {
  const r = JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')); if (!r.locked) continue;
  const moved = Object.keys(r.files).filter(n => !fs.existsSync(path.join(D, n)) || sha(path.join(D, n)) !== r.files[n]);
  ok(`${r.season} is exactly as it was locked (${Object.keys(r.files).length} files)`, !moved.length, moved.join(', '));
}
const map = fs.existsSync(`${D}/logos.json`) ? JSON.parse(fs.readFileSync(`${D}/logos.json`, 'utf8')) : {};
ok('every saved logo is there', Object.values(map).every(f => fs.existsSync(`${D}/logos/${f}`)));

console.log(`\n${fail ? 'FAILED' : 'ok'}  ${pass} passed, ${fail} failed`);
process.exitCode = fail ? 1 : 0;
