/* Season Mode: THE TEN MEN OF EACH DEFENSE, from the real players (12-10, user: "yes build them").
 *   NFLRAW=<folder> [PFRDEF=<advstats_season_def.csv>] node docs/season-mode/build-defenders.mjs   -> defmen.json
 * Files (github.com/nflverse/nflverse-data releases), the same folder build-stats.mjs reads: players/players.csv.gz,
 * combine/combine.csv, snap_counts/snap_counts_YYYY.csv.gz (saved snaps_YYYY.csv.gz), pbp/play_by_play_YYYY.csv.gz (saved
 * pbp_YYYY.csv.gz), and pfr_advstats/advstats_season_def.csv (PFR's charting: pressures, targets and yards allowed,
 * passer rating allowed, missed tackles; saved pfr_def.csv, or name it with PFRDEF). Regular season only.
 *
 * WHO: the four linemen, two linebackers, two corners and two safeties who played the most snaps for that defense that
 * season. A linebacker who rushes the passer more than he covers (an edge rusher in a 3-4) plays on the line; the snap
 * files call some safeties DB, so a back's position comes from the player list.
 * WHAT HE'S GOOD AT, each from his own season, shrunk toward his position's average when he played little:
 *   Pass rush  pressures a pass play (PFR)
 *   Run stop   tackles on runs held to 2 yards or less, a run play
 *   Coverage   yards allowed a pass play, and the passer rating thrown at him (PFR)
 *   Ball hawk  interceptions (twice), pass breakups, forced and recovered fumbles, a pass play
 *   Tackling   how seldom he misses (PFR)
 *   Speed      his combine 40 on the one scale everyone runs on (4.22 = 99, 3.6 a tenth); no 40, one from his weight
 * Each skill is where he ranks among every starter at his position in the pool, 55-99. His level (o) is the same kind of
 * rank of his three together. The game keeps the defense card as it is: the ten are set to average to the card's
 * overall, and these numbers decide who the stars are and what each man is best at (v6-engine.js menOf). */
import fs from 'node:fs';
import zlib from 'node:zlib';
const D = new URL('./', import.meta.url);
const RAW = process.env.NFLRAW;
if (!RAW) throw new Error('set NFLRAW to the folder of downloaded files');
const PFRDEF = process.env.PFRDEF || RAW + '/pfr_def.csv';
const read = f => { const b = fs.readFileSync(f); return f.endsWith('.gz') ? zlib.gunzipSync(b).toString() : b.toString(); };
const splitQ = l => { if (l.indexOf('"') < 0) return l.split(','); const o = []; let f = '', q = false;
  for (let i = 0; i < l.length; i++) { const c = l[i];
    if (q) { if (c === '"') { if (l[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { o.push(f); f = ''; } else f += c; }
  o.push(f); return o; };
function table(text, cols) { const L = text.split('\n'); const h = splitQ(L[0].replace(/\r$/, ''));
  const ix = cols.map(c => h.indexOf(c)); const miss = cols.filter((c, k) => ix[k] < 0); if (miss.length) throw new Error('missing columns ' + miss);
  const out = []; for (let i = 1; i < L.length; i++) { const l = L[i].replace(/\r$/, ''); if (!l) continue; const v = splitQ(l);
    const o = {}; for (let k = 0; k < cols.length; k++) o[cols[k]] = v[ix[k]]; out.push(o); } return out; }
const num = v => (v === '' || v == null || v === 'NA') ? 0 : +v || 0;
const ABBR = { '49ers': 'SF', Bears: 'CHI', Bengals: 'CIN', Bills: 'BUF', Broncos: 'DEN', Browns: 'CLE', Buccaneers: 'TB', Cardinals: 'ARI',
  Chargers: 'LAC', Chiefs: 'KC', Colts: 'IND', Commanders: 'WAS', Cowboys: 'DAL', Dolphins: 'MIA', Eagles: 'PHI', Falcons: 'ATL', Giants: 'NYG',
  Jaguars: 'JAX', Jets: 'NYJ', Lions: 'DET', Packers: 'GB', Panthers: 'CAR', Patriots: 'NE', Raiders: 'LV', Rams: 'LA', Ravens: 'BAL',
  Saints: 'NO', Seahawks: 'SEA', Steelers: 'PIT', Texans: 'HOU', Titans: 'TEN', Vikings: 'MIN' };
const defs = JSON.parse(fs.readFileSync(new URL('defenses.json', D)));

/* who's who: play-by-play ids to PFR ids, each man's listed position and weight, and his combine 40 */
const g2p = {}, PL = {};
for (const r of table(read(RAW + '/players.csv.gz'), ['gsis_id', 'pfr_id', 'position', 'weight'])) {
  if (r.gsis_id && r.pfr_id) g2p[r.gsis_id] = r.pfr_id; if (r.pfr_id) PL[r.pfr_id] = { pos: r.position, wt: num(r.weight) }; }
const forty = {}; for (const r of table(read(RAW + '/combine.csv'), ['pfr_id', 'forty'])) if (r.pfr_id && num(r.forty)) forty[r.pfr_id] = num(r.forty);
const adv = {}; for (const r of table(read(PFRDEF), ['season', 'pfr_id', 'tgt', 'yds', 'rat', 'prss', 'comb', 'm_tkl'])) adv[r.pfr_id + '-' + r.season] = r;

const all = [];
for (const season of [...new Set(defs.map(d => d.season))].sort()) {
  /* snaps by man and team */
  const sn = {};
  for (const r of table(read(RAW + `/snaps_${season}.csv.gz`), ['game_type', 'player', 'pfr_player_id', 'position', 'team', 'defense_snaps'])) {
    if (r.game_type !== 'REG' || !num(r.defense_snaps)) continue; const k = r.team + '|' + r.pfr_player_id;
    const o = sn[k] = sn[k] || { team: r.team, pfr: r.pfr_player_id, n: r.player, pos: {}, snaps: 0 }; o.snaps += num(r.defense_snaps); o.pos[r.position] = (o.pos[r.position] || 0) + 1; }
  /* play-by-play: run stops, breakups, takeaways by man; each defense's runs and pass plays */
  const P = {}, T = {}, pm = id => { const p = id && g2p[id]; return p ? (P[p] = P[p] || { stop: 0, pd: 0, int: 0, ff: 0, fr: 0 }) : null; };
  const TK = ['solo_tackle_1_player_id', 'solo_tackle_2_player_id', 'assist_tackle_1_player_id', 'assist_tackle_2_player_id', 'tackle_with_assist_1_player_id', 'tackle_with_assist_2_player_id'];
  for (const r of table(read(RAW + `/pbp_${season}.csv.gz`), ['season_type', 'defteam', 'rush', 'qb_dropback', 'yards_gained', ...TK, 'pass_defense_1_player_id', 'pass_defense_2_player_id',
    'interception_player_id', 'forced_fumble_player_1_player_id', 'fumble_recovery_1_player_id', 'fumble_recovery_1_team'])) {
    if (r.season_type !== 'REG' || !r.defteam) continue; const t = T[r.defteam] = T[r.defteam] || { run: 0, pass: 0 };
    if (r.rush === '1') { t.run++; if (num(r.yards_gained) <= 2) for (const c of TK) { const m = pm(r[c]); if (m) m.stop++; } }
    else if (r.qb_dropback === '1') t.pass++;
    for (const c of ['pass_defense_1_player_id', 'pass_defense_2_player_id']) { const m = pm(r[c]); if (m) m.pd++; }
    { const m = pm(r.interception_player_id); if (m) m.int++; } { const m = pm(r.forced_fumble_player_1_player_id); if (m) m.ff++; }
    { const m = r.fumble_recovery_1_team === r.defteam && pm(r.fumble_recovery_1_player_id); if (m) m.fr++; } }
  for (const d of defs.filter(d => d.season === season)) { const tm = ABBR[d.n], t = T[tm]; if (!t) throw new Error('no plays for ' + d.n + ' ' + season);
    const share = t.run / (t.run + t.pass);
    const men = Object.values(sn).filter(o => o.team === tm).map(o => { const pos = Object.entries(o.pos).sort((a, b) => b[1] - a[1])[0][0], a = adv[o.pfr + '-' + season] || {}, p = P[o.pfr] || {}, pl = PL[o.pfr] || {};
      const prss = num(a.prss), tgt = num(a.tgt);
      const g = /^(DE|DT|NT|DL)$/.test(pos) ? 'DL' : pos === 'LB' ? ((prss + 2) / (tgt + 2) > 1.6 ? 'DL' : 'LB')
        : /^(CB|DB|FS|SS|S)$/.test(pos) ? (/^(SAF|FS|SS|S)$/.test(pl.pos || '') ? 'S' : pl.pos === 'CB' ? 'CB' : /^(FS|SS|S)$/.test(pos) ? 'S' : 'CB') : null;
      return { key: d.id + '-' + season, n: o.n, g, lb: pos === 'LB', snaps: o.snaps, run: o.snaps * share, pass: o.snaps * (1 - share), prss, tgt, yds: num(a.yds), rat: num(a.rat),
        comb: num(a.comb), mt: num(a.m_tkl), stop: p.stop || 0, pd: p.pd || 0, int: p.int || 0, ff: p.ff || 0, fr: p.fr || 0, forty: forty[o.pfr] || null, wt: pl.wt || 0 }; });
    const take = (g, n) => men.filter(m => m.g === g).sort((a, b) => b.snaps - a.snaps).slice(0, n);
    const ten = [...take('DL', 4), ...take('LB', 2), ...take('CB', 2), ...take('S', 2)];
    if (ten.length !== 10) throw new Error(d.n + ' ' + season + ' has ' + ten.length + ' men');
    all.push(...ten); }
}

/* each skill: shrunk toward the position's average by how much he played, then ranked 55-99 among the position's starters */
const SK = { DL: ['rush', 'stop', 'tkl'], LB: ['stop', 'cov', 'tkl'], CB: ['cov', 'hawk', 'tkl'], S: ['cov', 'hawk', 'tkl'] };
const RAWM = { rush: m => [m.prss / Math.max(1, m.pass), m.pass, 150], stop: m => [m.stop / Math.max(1, m.run), m.run, 120],
  tkl: m => [1 - m.mt / Math.max(1, m.comb + m.mt), m.comb + m.mt, 25],
  cov: m => [-(m.yds / Math.max(1, m.pass)) - .004 * (m.tgt ? m.rat : 95), m.pass, 250],
  hawk: m => [(2 * m.int + m.pd + m.ff + m.fr) / Math.max(1, m.pass), m.pass, 300] };
/* how his three make his level: tackling counts least (PFR's missed tackles are few and noisy) */
const LVW = { DL: [.45, .4, .15], LB: [.4, .35, .25], CB: [.5, .3, .2], S: [.5, .3, .2] };
const rank = (G, f, out) => { const v = G.map(f), s = v.slice().sort((a, b) => a - b); G.forEach((m, i) => m[out] = Math.round(55 + 44 * s.filter(x => x < v[i]).length / Math.max(1, s.length - 1))); };
for (const g of ['DL', 'LB', 'CB', 'S']) { const G = all.filter(m => m.g === g);
  for (const k of SK[g]) { const raw = G.map(m => RAWM[k](m)), mean = raw.reduce((a, [v, n]) => a + v * n, 0) / raw.reduce((a, [, n]) => a + n, 0);
    G.forEach((m, i) => { const [v, n, K] = raw[i]; m['_' + k] = (v * n + mean * K) / (n + K); }); rank(G, m => m['_' + k], k); }
  rank(G, m => SK[g].reduce((s, k, i) => s + LVW[g][i] * m[k], 0), 'o');
  /* no 40: the 40 a man of his weight ran at his position */
  const H = G.filter(m => m.forty && m.wt), mw = H.reduce((a, m) => a + m.wt, 0) / H.length, mf = H.reduce((a, m) => a + m.forty, 0) / H.length,
    sl = H.reduce((a, m) => a + (m.wt - mw) * (m.forty - mf), 0) / H.reduce((a, m) => a + (m.wt - mw) ** 2, 0);
  G.forEach(m => { m.f40 = m.forty || (m.wt ? mf + sl * (m.wt - mw) : mf); m.spd = Math.max(40, Math.min(99, Math.round(99 - (m.f40 - 4.22) * 36))); }); }

const out = {};
for (const m of all) (out[m.key] = out[m.key] || []).push({ n: m.n, p: m.g, o: m.o, s: Object.fromEntries(SK[m.g].map(k => [k, m[k]])), spd: m.spd, ...(m.forty ? {} : { est: 1 }) });
fs.writeFileSync(new URL('defmen.json', D), JSON.stringify(out));
console.log('defenses', Object.keys(out).length, 'men', all.length, 'no combine 40', all.filter(m => !m.forty).length, 'linebackers on the line', all.filter(m => m.lb && m.g === 'DL').length);
