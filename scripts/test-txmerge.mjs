/* THE SAVED LOG AND THE LIVE ONE, MERGED ONCE.
 *
 * Two faults found on 15 December 2026, both about ESPN's transaction log.
 *   1. The log is served one scoring period at a time, and the save asked for
 *      the current one only. Whatever ran between the last save of a week and
 *      the week turning over was never picked up: 14 pickups, with their bids.
 *   2. For the first days of a new period the log is empty, the proxy answered
 *      from the activity feed instead, and those rows have no id to match on.
 *      Every pickup of the season counted twice in Waiver ROI.
 *
 *   node scripts/test-txmerge.mjs
 */
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

let pass = 0, fail = 0;
const ok = (n, c, x = '') => { c ? pass++ : fail++; console.log(`  ${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : '   ' + x}`); };
const src = fs.readFileSync('public/app.js', 'utf8');
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); if (a < 0 || b < 0) throw new Error('not found: ' + from); return src.slice(a, b); };

/* ---- the page's merge, lifted as it stands ---- */
const code = cut('const txKeyOf=', '/* A finished season\'s weekly scores can never change again');
const mergeWith = async (archived, live) => {
  const fetchFake = async u => ({ ok: true, json: async () => /\/data\//.test(u) ? { transactions: archived, savedAt: '2026-12-15' } : { transactions: live } });
  const f = new Function('fetch', 'getSeason', 'BASE', `${code}; return txFetch;`)(fetchFake, () => '2026', '/api/espn');
  return (await f()).transactions;
};
const claim = (id, pid, team, bid, status = 'EXECUTED') => ({ id, type: 'WAIVER', teamId: team, bidAmount: bid, scoringPeriodId: 5, status, processDate: 1, items: [{ type: 'ADD', playerId: pid, toTeamId: team }] });
const feed = (pid, team) => ({ type: 'WAIVER', teamId: team, bidAmount: null, scoringPeriodId: 0, status: 'EXECUTED', items: [{ type: 'ADD', playerId: pid, toTeamId: team }] });
const trade = { type: 'TRADE_ACCEPT', teamId: 1, scoringPeriodId: 0, status: 'EXECUTED', items: [{ type: 'TRADE', playerId: 9, fromTeamId: 1, toTeamId: 2 }] };
const picks = t => t.filter(x => x.type === 'WAIVER' && x.status === 'EXECUTED').length;

const saved = [claim('a', 1, 3, 20), claim('b', 2, 4, 5), claim('c', 1, 6, 12, 'FAILED_INVALIDPLAYERSOURCE')];
let m = await mergeWith(saved, [feed(1, 3), feed(2, 4), trade]);
ok('the activity feed does not add a second copy of a saved pickup', picks(m) === 2, `${picks(m)} pickups`);
ok('the losing bid is still there', m.some(t => t.id === 'c'));
ok('a trade from the feed is kept', m.some(t => t.type === 'TRADE_ACCEPT'));
m = await mergeWith(saved, [claim('a', 1, 3, 20), claim('d', 7, 8, 3)]);
ok('a new claim from the real log is added once', picks(m) === 3, `${picks(m)} pickups`);
m = await mergeWith([], [feed(1, 3), feed(2, 4)]);
ok('with nothing saved, the feed is used', picks(m) === 2);

/* ---- the server asks for every week, and keeps sealed bids to itself ---- */
const asked = [];
const real = globalThis.fetch;
globalThis.fetch = async (u) => {
  const url = new URL(String(u)); const p = url.searchParams.get('scoringPeriodId');
  if (url.searchParams.get('view') === 'mTransactions2') asked.push(p);
  const rows = url.searchParams.get('view') !== 'mTransactions2' || /leagueHistory/.test(url.pathname) ? undefined
    : p === '14' ? [claim('wk14', 11, 2, 9), claim('wk14lost', 11, 3, 8, 'FAILED_INVALIDPLAYERSOURCE')]
    : p === null || p === '15' ? [claim('sealed', 12, 4, 99, 'PENDING')] : [];
  return { ok: true, status: 200, json: async () => ({ scoringPeriodId: 15, transactions: rows, topics: [{ messages: [{ messageTypeId: 180, to: 2, targetId: 11 }] }] }) };
};
process.env.ESPN_S2 ||= 'x'; process.env.ESPN_SWID ||= 'x'; process.env.LEAGUE_ID ||= '1';
const handler = (await import(pathToFileURL(path.resolve('api/espn.js')).href)).default;
const call = q => new Promise(res => { const r = { setHeader() {}, status() { return r; }, json(b) { res(b); return r; }, send(b) { res(b); return r; }, end() { res(null); return r; } }; handler({ method: 'GET', query: q, headers: {} }, r); });
const D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [D.UTC(2026, 11, 15)])); } static now() { return D.UTC(2026, 11, 15); } };
const dump = await call({ type: 'txdump', seasonId: '2026' });
ok('the save asks for every week', Array.from({ length: 18 }, (_, i) => String(i)).every(w => asked.includes(w)), asked.join());
ok('last week\'s late claim and its losing bid come back', ['wk14', 'wk14lost'].every(id => dump.transactions.some(t => t.id === id)));
ok('a bid that has not run yet is not handed out', !dump.transactions.some(t => t.id === 'sealed'));
const live = await call({ type: 'transactions', seasonId: '2026' });
ok('early in a week the page gets last week\'s real log, not the feed', live.transactions.some(t => t.id === 'wk14' && t.bidAmount === 9) && live.transactions.every(t => t.id != null), JSON.stringify(live._diag));
ok('and no sealed bid', !live.transactions.some(t => t.id === 'sealed'));
globalThis.fetch = real; globalThis.Date = D;

/* ---- what is on file ---- */
const file = JSON.parse(fs.readFileSync('public/data/transactions-2026.json', 'utf8'));
ok('every saved pickup is one row', new Set(file.waivers.map(w => `${w.playerId}|${w.teamId}|${w.date}`)).size === file.waivers.length);
ok('every saved pickup carries its second-highest bid (0 when nobody else bid)', file.waivers.every(w => Number.isFinite(w.nextBid)));

console.log(`\n${fail ? 'FAILED' : 'ok'}  ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
