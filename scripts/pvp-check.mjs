// HEAD-TO-HEAD CHECKER (user 12-03). Every half hour: each unfinished game is the truth, and both managers' lists and the
// tournament's live score are put right wherever they disagree with it.
//
// Why: a drive saves the game first and then the lists and the bracket. When the app closed in between, the game moved on
// and the lists didn't, so both managers waited on each other (2 v 7, 12-03). Phones now resend what they owe and repair
// what they open; this is the net under both.
//
// It can't make anything worse. Every list write goes through the game's own guard, lifted out of v6-pvp.js at run time:
// the list is read first, an entry from earlier in the game is never written over a later one, and the write only lands if
// the list hasn't changed since it was read. The bracket's live score is written against the tournament's version too, and
// only ever forward (more drives). Finished games' results are left to the game, which reports them itself.
//
// Real games only (live/pvp_*, pvpbox_*, pvptour_cur), never the test names. DRY_RUN=1 reports without writing.
// Reads a run: the twelve lists, the tournament, and each unfinished game (about 35 on 12-03).
import fs from 'node:fs';

const DRY = !!process.env.DRY_RUN;
const PVP_DB = { project: 'ball-and-chain-dashboard', key: 'AIzaSyCOfZYqsD3VZmym7AW0DDX_JQnBYCZhJDA' };
const pvpUrl = id => `https://firestore.googleapis.com/v1/projects/${PVP_DB.project}/databases/(default)/documents/live/${encodeURIComponent(id)}?key=${PVP_DB.key}`;
const TEAMS = 12;

/* the guard, exactly as the game has it */
const src = fs.readFileSync(new URL('../docs/season-mode/v6-pvp.js', import.meta.url), 'utf8');
const a = src.indexOf('const pvpRank='), b = src.indexOf("/* this phone's own copy");
if (a < 0 || b < a) throw new Error('the list guard was not found in v6-pvp.js');
let reads = 0;
const counted = async (u, o) => { if (!o || !o.method || o.method === 'GET') reads++; return fetch(u, o); };
const { pvpRank, pvpBoxSet } = new Function('pvpUrl', 'PVP_NS', 'fetch', src.slice(a, b) + ' return {pvpRank,pvpBoxSet};')(pvpUrl, 'pvp', counted);

const getDoc = async id => { reads++; const r = await fetch(pvpUrl(id), { cache: 'no-store' }); if (r.status === 404) return null; if (!r.ok) throw new Error('read ' + id + ' ' + r.status); return r.json(); };
const json = d => { try { return JSON.parse(d.fields.j.stringValue); } catch (e) { return null; } };
/* a side's entry, as the game's pvpBoxes builds it */
const ent = (g, side) => { const o = g[side === 'a' ? 'b' : 'a'];
  return Object.assign({ id: g.id, opp: { tid: o.tid, name: o.name, logo: o.logo }, role: side, st: g.status, n: (g.drives || []).length,
    turn: g.status === 'invited' ? g.b.tid : g.status === 'active' ? g[g.next].tid : '', score: g.score || null, time: g.time, wx: g.wx, at: Date.now() }, g.tour ? { tour: 1 } : {}, g.ff ? { ff: g.ff } : {}); };

const lists = {}, ids = new Set();
for (let t = 1; t <= TEAMS; t++) { const d = await getDoc('pvpbox_' + t); lists[t] = {};
  for (const [k, v] of Object.entries((d && d.fields) || {})) { if (!k.startsWith('g_')) continue; try { const x = JSON.parse(v.stringValue); lists[t][x.id] = x; if (x.st === 'active' || x.st === 'invited') ids.add(x.id); } catch (e) {} } }
const tourDoc = await getDoc('pvptour_cur'), T = tourDoc && json(tourDoc);
if (T && T.status !== 'done' && T.status !== 'cancelled') for (const G of T.games || []) if (G.id && !G.res) ids.add(G.id);

const fixed = [], notes = [];
for (const id of ids) {
  const d = await getDoc('pvp_' + id), g = d && json(d); if (!g || !g.a || !g.b) continue;
  for (const side of ['a', 'b']) { const tid = g[side].tid, want = ent(g, side), have = (lists[tid] || {})[id];
    /* what a manager sees: the state, whose move, the score; an entry from before drives were counted (no n) is judged on those alone */
    const off = !have || have.st !== want.st || (have.ff || null) !== (want.ff || null) || String(have.turn) !== String(want.turn) || JSON.stringify(have.score || null) !== JSON.stringify(want.score || null)
      || (have.n != null && pvpRank(have) < pvpRank(want));
    if (!off) continue;
    const what = `${g[side].name}: ${have ? have.st + ' turn ' + have.turn : 'missing'} -> ${want.st} turn ${want.turn} (drive ${want.n})`;
    if (DRY) { fixed.push('[dry] ' + what); continue; }
    try { fixed.push(((await pvpBoxSet(tid, want)) ? '' : '[already newer] ') + what); } catch (e) { notes.push('list ' + what + ' failed: ' + e.message); } }
  /* the bracket's live score, forward only */
  if (g.tour && g.status !== 'done' && T && T.id === g.tour.id) {
    const L = (g.drives || [])[g.drives.length - 1], G = (T.games || []).find(x => x.k === g.tour.k), n = (g.drives || []).length;
    if (L && L.after && G && !G.res && !(G.live && G.live.n >= n)) {
      if (DRY) { fixed.push(`[dry] bracket ${g.tour.k}: drive ${G.live ? G.live.n : 0} -> ${n}`); continue; }
      for (let k = 0; k < 4; k++) { const td = await getDoc('pvptour_cur'), T2 = td && json(td), G2 = T2 && (T2.games || []).find(x => x.k === g.tour.k);
        if (!G2 || G2.res || (G2.live && G2.live.n >= n)) break;
        G2.live = { a: (g.score && g.score.a) || 0, b: (g.score && g.score.b) || 0, q: L.after.q || 1, clock: L.after.clock || 0, n, at: Date.now() };
        const r = await fetch(pvpUrl('pvptour_cur') + '&currentDocument.updateTime=' + encodeURIComponent(td.updateTime), { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: { kind: { stringValue: 'pvptour' }, j: { stringValue: JSON.stringify(T2) }, at: { stringValue: String(Date.now()) } } }) });
        if (r.ok) { fixed.push(`bracket ${g.tour.k}: drive ${n}`); break; } if (![400, 409, 412].includes(r.status)) { notes.push('bracket write ' + r.status); break; } } } }
  if (g.tour && g.status === 'done' && T && T.id === g.tour.id) { const G = (T.games || []).find(x => x.k === g.tour.k); if (G && !G.res) notes.push(`tournament ${g.tour.k} finished but its result isn't on the bracket yet (the next phone to load it reports it)`); }
}
console.log(`${DRY ? 'DRY RUN. ' : ''}${ids.size} unfinished games checked, ${reads} reads.`);
console.log(fixed.length ? 'Put right:\n  ' + fixed.join('\n  ') : 'Everything agreed.');
if (notes.length) console.log('Notes:\n  ' + notes.join('\n  '));
