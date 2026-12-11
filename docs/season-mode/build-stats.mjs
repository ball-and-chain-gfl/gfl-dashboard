/* Season Mode: each offensive card's real-season stat sheet, from nflverse's free data, for the ratings rebuild (12-10).
 *   NFLRAW=<folder of downloaded files> node docs/season-mode/build-stats.mjs   -> stats.json { "espnId-season": {...} }
 * Files (github.com/nflverse/nflverse-data releases): players/players.csv.gz, pbp/play_by_play_YYYY.csv.gz,
 * ftn_charting/ftn_charting_YYYY.csv (hand-charted by FTN Data, CC-BY-SA 4.0, 2022 on), pbp_participation/pbp_participation_YYYY.csv
 * (2016-2025), nextgen_stats/ngs_{receiving,passing,rushing}.csv.gz, pfr_advstats/advstats_season_{rec,rush,pass}.csv,
 * snap_counts/snap_counts_YYYY.csv.gz, combine/combine.csv. Saved as pbp_YYYY.csv.gz, ftn_YYYY.csv, part_YYYY.csv,
 * ngs_*.csv.gz, pfr_{rec,rush,pass}.csv, snaps_YYYY.csv.gz, combine.csv, players.csv.gz. Regular season only. */
import fs from 'node:fs';
import zlib from 'node:zlib';
const D = new URL('./', import.meta.url);
const RAW = process.env.NFLRAW;
if (!RAW) throw new Error('set NFLRAW to the folder of downloaded files');
const read = f => { const b = fs.readFileSync(RAW + '/' + f); return f.endsWith('.gz') ? zlib.gunzipSync(b).toString() : b.toString(); };
const has = f => fs.existsSync(RAW + '/' + f);
const splitQ = l => { if (l.indexOf('"') < 0) return l.split(','); const o = []; let f = '', q = false;
  for (let i = 0; i < l.length; i++) { const c = l[i];
    if (q) { if (c === '"') { if (l[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true; else if (c === ',') { o.push(f); f = ''; } else f += c; }
  o.push(f); return o; };
function table(text, cols) { const L = text.split('\n'); const h = splitQ(L[0].replace(/\r$/, ''));
  const ix = cols.map(c => h.indexOf(c)); const miss = cols.filter((c, k) => ix[k] < 0); if (miss.length) throw new Error('missing columns ' + miss);
  const out = []; for (let i = 1; i < L.length; i++) { const l = L[i].replace(/\r$/, ''); if (!l) continue; const v = splitQ(l);
    const o = {}; for (let k = 0; k < cols.length; k++) o[cols[k]] = v[ix[k]]; out.push(o); } return out; }
const num = v => (v === '' || v == null || v === 'NA') ? null : +v;
const yes = v => v === 'TRUE' || v === '1' || v === 'true';

/* the cards, and who they are in nflverse's ids */
const rated = JSON.parse(fs.readFileSync(new URL('rated.json', D), 'utf8'));
const players = table(read('players.csv.gz'), ['gsis_id', 'display_name', 'espn_id', 'pfr_id', 'height', 'weight', 'position']);
const byEspn = new Map(players.filter(p => p.espn_id).map(p => [String(+p.espn_id), p]));
const cards = rated.filter(p => ['QB', 'RB', 'WR', 'TE'].includes(p.pos));
const who = new Map(); let unmatched = [];
for (const c of cards) { const p = byEspn.get(String(c.id)); if (p && p.gsis_id) who.set(c.id, p); else unmatched.push(c.n + ' ' + c.season); }
const gsisSet = new Set([...who.values()].map(p => p.gsis_id));
console.log('cards', cards.length, 'matched', cards.length - unmatched.length, unmatched.length ? 'unmatched: ' + [...new Set(unmatched)].join(', ') : '');

/* per player-season tallies from the play-by-play, with FTN's charting and the participation data joined on each play */
const T = {}, at = (g, s) => (T[g + '|' + s] ||= { rec: {}, pass: {}, rush: {}, snap: {} });
const inc = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; };
for (const y of [2022, 2023, 2024, 2025, 2026]) {
  if (!has(`pbp_${y}.csv.gz`)) { console.log('no pbp', y); continue; }
  const ftn = new Map(); if (has(`ftn_${y}.csv`)) for (const f of table(read(`ftn_${y}.csv`), ['nflverse_game_id', 'nflverse_play_id', 'is_catchable_ball', 'is_contested_ball', 'is_created_reception', 'is_drop', 'is_interception_worthy', 'is_qb_out_of_pocket', 'is_qb_fault_sack', 'is_throw_away']))
    ftn.set(f.nflverse_game_id + '|' + f.nflverse_play_id, f);
  const part = new Map(); if (has(`part_${y}.csv`)) for (const p of table(read(`part_${y}.csv`), ['nflverse_game_id', 'play_id', 'offense_players', 'was_pressure', 'defense_man_zone_type']))
    part.set(p.nflverse_game_id + '|' + p.play_id, p);
  const pbp = table(read(`pbp_${y}.csv.gz`), ['game_id', 'play_id', 'season_type', 'play_type', 'qb_dropback', 'pass_attempt', 'rush_attempt', 'sack', 'qb_scramble',
    'two_point_attempt', 'complete_pass', 'air_yards', 'yards_after_catch', 'xyac_mean_yardage', 'yardline_100', 'down', 'ydstogo', 'goal_to_go', 'first_down',
    'rush_touchdown', 'pass_touchdown', 'yards_gained', 'epa', 'cpoe', 'passer_player_id', 'receiver_player_id', 'rusher_player_id', 'interception']);
  let fj = 0, pj = 0, n = 0;
  for (const p of pbp) { if (p.season_type !== 'REG' || p.two_point_attempt === '1') continue;
    const key = p.game_id + '|' + p.play_id, f = ftn.get(key), q = part.get(key), epa = num(p.epa) || 0, air = num(p.air_yards), comp = p.complete_pass === '1';
    const isPass = p.pass_attempt === '1' && p.sack !== '1', isRun = p.rush_attempt === '1';
    if (!(p.qb_dropback === '1' || isRun)) continue; n++; if (f) fj++; if (q) pj++;
    /* everyone on the field: a snap on a designed run or a pass play */
    if (q && q.offense_players) { const run = p.play_type === 'run' && p.qb_scramble !== '1';
      for (const g of q.offense_players.split(';')) if (gsisSet.has(g)) { const s = at(g, y).snap; inc(s, 'n'); inc(s, run ? 'run' : 'pass'); } }
    if (p.qb_dropback === '1' && p.passer_player_id && gsisSet.has(p.passer_player_id)) { const a = at(p.passer_player_id, y).pass;
      inc(a, 'db'); inc(a, 'epa', epa); if (p.sack === '1') inc(a, 'sack'); if (p.qb_scramble === '1') { inc(a, 'scr'); inc(a, 'scrYds', num(p.yards_gained) || 0); }
      if (isPass) { inc(a, 'att'); if (comp) inc(a, 'comp'); if (p.interception === '1') inc(a, 'int');
        const c = num(p.cpoe); if (c != null) { inc(a, 'cpoe', c); inc(a, 'cpoeN'); }
        if (air != null && air >= 20) { inc(a, 'dAtt'); if (comp) inc(a, 'dComp'); } }
      if (f) { inc(a, 'fj'); if (p.sack === '1' && yes(f.is_qb_fault_sack)) inc(a, 'faultSack'); if (isPass && yes(f.is_interception_worthy)) inc(a, 'intW');
        if (yes(f.is_qb_out_of_pocket)) { inc(a, 'oop'); inc(a, 'oopEpa', epa); } }
      if (q && q.was_pressure !== '' && q.was_pressure != null) { inc(a, 'pj'); if (yes(q.was_pressure)) { inc(a, 'press'); if (p.sack === '1') inc(a, 'pressSack'); } } }
    if (isPass && p.receiver_player_id && gsisSet.has(p.receiver_player_id)) { const r = at(p.receiver_player_id, y).rec;
      inc(r, 'tgt'); inc(r, 'epa', epa); if (comp) { inc(r, 'rec'); inc(r, 'yac', num(p.yards_after_catch) || 0); const x = num(p.xyac_mean_yardage); if (x != null) { inc(r, 'xyac', x); inc(r, 'xyacN'); } }
      if (air != null) { inc(r, 'air', air); inc(r, 'airN'); if (air >= 20) { inc(r, 'dTgt'); if (comp) inc(r, 'dRec'); }
        const yl = num(p.yardline_100); if (yl != null && air >= yl) { inc(r, 'ezTgt'); if (comp) inc(r, 'ezRec'); } }
      if (f) { inc(r, 'fj'); if (yes(f.is_catchable_ball)) { inc(r, 'catchable'); if (yes(f.is_drop)) inc(r, 'drop'); }
        if (yes(f.is_contested_ball)) { inc(r, 'cont'); if (comp) inc(r, 'contRec');
          /* a jump ball is thrown 15+ yards downfield or into the end zone; the rest are catches in traffic underneath */
          const yl = num(p.yardline_100), jb = air != null && (air >= 15 || (yl != null && air >= yl)) ? 'contJ' : 'contU'; inc(r, jb); if (comp) inc(r, jb + 'Rec'); } if (yes(f.is_created_reception)) inc(r, 'created'); }
      if (q && q.defense_man_zone_type) { const m = q.defense_man_zone_type === 'MAN_COVERAGE' ? 'man' : q.defense_man_zone_type === 'ZONE_COVERAGE' ? 'zone' : null;
        if (m) { inc(r, m + 'T'); inc(r, m + 'Epa', epa); if (comp) inc(r, m + 'Rec'); } } }
    if (isRun && p.rusher_player_id && gsisSet.has(p.rusher_player_id)) { const r = at(p.rusher_player_id, y).rush;
      inc(r, 'att'); inc(r, 'yds', num(p.yards_gained) || 0); inc(r, 'epa', epa); if (p.qb_scramble !== '1') inc(r, 'designed');
      const dn = num(p.down), tg = num(p.ydstogo), yl = num(p.yardline_100);
      if (((dn === 3 || dn === 4) && tg != null && tg <= 2) || (p.goal_to_go === '1' && yl != null && yl <= 2)) { inc(r, 'sy'); if (p.first_down === '1' || p.rush_touchdown === '1') inc(r, 'syConv'); } }
  }
  console.log(y, 'plays', n, 'with FTN charting', (100 * fj / n).toFixed(1) + '%', 'with participation', (100 * pj / n).toFixed(1) + '%');
}

/* season summaries: Next Gen Stats (week 0 = the regular season), PFR's advanced stats, snap counts, the combine */
const ngs = {}, career = {};
for (const [k, cols] of [['receiving', ['avg_cushion', 'avg_separation', 'avg_intended_air_yards', 'catch_percentage', 'avg_yac_above_expectation', 'targets']],
  ['passing', ['avg_time_to_throw', 'avg_intended_air_yards', 'aggressiveness', 'max_completed_air_distance', 'max_air_distance', 'completion_percentage_above_expectation', 'attempts']],
  ['rushing', ['efficiency', 'avg_time_to_los', 'rush_attempts', 'rush_yards_over_expected_per_att', 'rush_pct_over_expected']]]) {
  for (const r of table(read(`ngs_${k}.csv.gz`), ['season', 'season_type', 'week', 'player_gsis_id', ...cols])) {
    if (r.season_type !== 'REG' || r.week !== '0' || !gsisSet.has(r.player_gsis_id)) continue;
    if (k === 'passing' && r.max_air_distance) (career[r.player_gsis_id] ||= []).push(num(r.max_air_distance));   /* an arm is a trait: every season's longest throw */
    const o = ((ngs[r.player_gsis_id + '|' + r.season] ||= {})[k] = {}); cols.forEach(c => { o[c] = num(r[c]); }); } }
const pfr = {};
for (const [k, cols] of [['rec', ['tgt', 'rec', 'brk_tkl', 'drop', 'drop_percent', 'adot', 'yac']], ['rush', ['att', 'yac_att', 'ybc_att', 'brk_tkl', 'att_br']],
  ['pass', ['pass_attempts', 'on_tgt_pct', 'bad_throw_pct', 'times_pressured', 'pressure_pct', 'scrambles', 'scramble_yards_per_attempt', 'pocket_time']]]) {
  /* a player traded mid-season has a row per team and a 2TM/3TM row for the whole season: use that one */
  const tmCol = k === 'pass' ? 'team' : 'tm', rowsBy = {};
  for (const r of table(read(`pfr_${k}.csv`), ['season', 'pfr_id', tmCol, ...cols])) if (r.pfr_id) (rowsBy[r.pfr_id + '|' + r.season] ||= []).push(r);
  for (const [key, rs] of Object.entries(rowsBy)) { const r = rs.find(x => /^\dTM$/.test(x[tmCol])) || rs[0];
    const o = ((pfr[key] ||= {})[k] = {}); cols.forEach(c => { o[c] = num(r[c]); }); } }
const snaps = {};
for (const y of [2022, 2023, 2024, 2025, 2026]) if (has(`snaps_${y}.csv.gz`)) for (const r of table(read(`snaps_${y}.csv.gz`), ['season', 'game_type', 'pfr_player_id', 'offense_snaps'])) {
  if (r.game_type !== 'REG') continue; const k = r.pfr_player_id + '|' + r.season; snaps[k] = (snaps[k] || 0) + (num(r.offense_snaps) || 0); }
const combine = {};
for (const r of table(read('combine.csv'), ['pfr_id', 'ht', 'wt', 'forty', 'bench', 'vertical', 'broad_jump', 'cone', 'shuttle'])) if (r.pfr_id) combine[r.pfr_id] = r;
const inches = h => { if (!h) return null; const m = String(h).match(/^(\d+)-(\d+)$/); return m ? +m[1] * 12 + +m[2] : num(h); };

const out = {};
for (const c of cards) { const p = who.get(c.id); if (!p) continue; const k = p.gsis_id + '|' + c.season, t = T[k] || { rec: {}, pass: {}, rush: {}, snap: {} };
  const cb = combine[p.pfr_id] || {};
  out[c.id + '-' + c.season] = { n: c.n, pos: c.pos, season: c.season, gsis: p.gsis_id, pfr: p.pfr_id || null, rec: t.rec, pass: t.pass, rush: t.rush, snap: t.snap,
    ngs: ngs[k] || {}, maxAir: c.pos === 'QB' ? career[p.gsis_id] || [] : undefined, adv: pfr[p.pfr_id + '|' + c.season] || {}, offSnaps: snaps[p.pfr_id + '|' + c.season] || null,
    body: { ht: inches(cb.ht) ?? inches(p.height), wt: num(cb.wt) ?? num(p.weight), vert: num(cb.vertical), broad: num(cb.broad_jump), cone: num(cb.cone), shuttle: num(cb.shuttle), bench: num(cb.bench) } }; }
fs.writeFileSync(new URL('stats.json', D), JSON.stringify(out));
const S = Object.values(out); const cov = (f, pos) => S.filter(s => (!pos || pos.includes(s.pos)) && f(s)).length + '/' + S.filter(s => !pos || pos.includes(s.pos)).length;
console.log('stat sheets', S.length, '| charted targets', cov(s => s.rec.fj > 0, ['WR', 'TE', 'RB']), '| NGS receiving', cov(s => s.ngs.receiving, ['WR', 'TE']),
  '| NGS passing', cov(s => s.ngs.passing, ['QB']), '| NGS rushing', cov(s => s.ngs.rushing, ['RB']), '| PFR rec', cov(s => s.adv.rec, ['WR', 'TE', 'RB']),
  '| PFR rush', cov(s => s.adv.rush, ['RB']), '| PFR pass', cov(s => s.adv.pass, ['QB']), '| snaps (participation)', cov(s => s.snap.n > 0, ['TE']),
  '| combine 3-cone', cov(s => s.body.cone != null), '| vertical', cov(s => s.body.vert != null));
