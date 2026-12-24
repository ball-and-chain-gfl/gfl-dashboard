/* Season Mode, NEW KINDS OF PLAYERS (12-23, a try-out, off by default): the real numbers behind the new stats and the defenses' characters.
 *   NFLRAW=<folder of nflverse files> node docs/season-mode/build-kinds.mjs   -> kinds.json
 * The same free nflverse files build-stats.mjs reads (play by play, FTN charting, participation to 2025, Next Gen Stats, PFR), 2022 on, regular season.
 * Nothing here touches ratings.json: these numbers live beside the four each card has.
 *
 *   EYES     (quarterback)  FTN read_thrown: how often, and how well (EPA), he throws to a man who was not his first read
 *   STIFF    (running back) runs around the end over what the league gains there (play by play run_gap), broken tackles a touch (PFR), weight
 *   AFTER    (receiver)     yards after the catch over expected (play by play xyac_mean_yardage, Next Gen), broken tackles a catch (PFR)
 *   EDGE     (receiver)     catches over expected on balls outside the numbers 8+ yards downfield (play by play pass_location, cp), created catches (FTN)
 * and for each defense how it plays: how often it sends a blitz (FTN n_blitzers), plays man or two deep safeties (participation), stacks the box (FTN),
 * takes the ball away, and gives up yards but not points. (Kick and punt returns are counted too, for the log only: no switch uses them yet.) */
import fs from 'node:fs';
import zlib from 'node:zlib';
const D = new URL('./', import.meta.url);
const RAW = process.env.NFLRAW; if (!RAW) throw new Error('set NFLRAW to the folder of downloaded files');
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
const stats = JSON.parse(fs.readFileSync(new URL('stats.json', D), 'utf8')), ratings = JSON.parse(fs.readFileSync(new URL('ratings.json', D), 'utf8')), defs = JSON.parse(fs.readFileSync(new URL('defenses.json', D), 'utf8'));
const ABBR = { '49ers': 'SF', Bears: 'CHI', Bengals: 'CIN', Bills: 'BUF', Broncos: 'DEN', Browns: 'CLE', Buccaneers: 'TB', Cardinals: 'ARI', Chargers: 'LAC', Chiefs: 'KC', Colts: 'IND', Commanders: 'WAS', Cowboys: 'DAL', Dolphins: 'MIA', Eagles: 'PHI', Falcons: 'ATL', Giants: 'NYG',
  Jaguars: 'JAX', Jets: 'NYJ', Lions: 'DET', Packers: 'GB', Panthers: 'CAR', Patriots: 'NE', Raiders: 'LV', Rams: 'LA', Ravens: 'BAL', Saints: 'NO', Seahawks: 'SEA', Steelers: 'PIT', Texans: 'HOU', Titans: 'TEN', Vikings: 'MIN' };
const T = {}, at = (g, s) => (T[g + '|' + s] ||= {}), DF = {}, dt = (t, s) => (DF[t + '|' + s] ||= {}), inc = (o, k, v = 1) => { o[k] = (o[k] || 0) + v; };
const LG = {};   /* the league's own rates a season */
for (const y of [2022, 2023, 2024, 2025, 2026]) { const G = (LG[y] = {});
  const ftn = new Map(); if (has(`ftn_${y}.csv`)) for (const f of table(read(`ftn_${y}.csv`), ['nflverse_game_id', 'nflverse_play_id', 'read_thrown', 'n_blitzers', 'n_pass_rushers', 'n_defense_box', 'is_screen_pass', 'is_play_action', 'is_qb_out_of_pocket', 'is_created_reception', 'is_throw_away'])) ftn.set(f.nflverse_game_id + '|' + f.nflverse_play_id, f);
  const part = new Map(); if (has(`part_${y}.csv`)) for (const p of table(read(`part_${y}.csv`), ['nflverse_game_id', 'play_id', 'was_pressure', 'defense_man_zone_type', 'defense_coverage_type'])) part.set(p.nflverse_game_id + '|' + p.play_id, p);
  const pbp = table(read(`pbp_${y}.csv.gz`), ['game_id', 'play_id', 'season_type', 'play_type', 'posteam', 'defteam', 'qb_dropback', 'pass_attempt', 'rush_attempt', 'sack', 'qb_scramble', 'two_point_attempt', 'complete_pass', 'air_yards', 'pass_location', 'run_location', 'run_gap', 'yards_after_catch', 'xyac_mean_yardage',
    'yardline_100', 'down', 'ydstogo', 'yards_gained', 'epa', 'cp', 'cpoe', 'passer_player_id', 'receiver_player_id', 'rusher_player_id', 'interception', 'pass_defense_1_player_id', 'fumble_forced', 'touchdown', 'td_team', 'out_of_bounds', 'drive', 'fixed_drive', 'fixed_drive_result', 'drive_inside20', 'punt_returner_player_id', 'kickoff_returner_player_id', 'return_yards', 'kickoff_attempt', 'punt_attempt', 'first_down', 'qb_kneel', 'qb_spike', 'touchback', 'punt_fair_catch', 'kickoff_fair_catch']);
  const drives = {};
  for (const p of pbp) { if (p.season_type !== 'REG') continue; const key = p.game_id + '|' + p.play_id, f = ftn.get(key), q = part.get(key), epa = num(p.epa) || 0, air = num(p.air_yards), comp = p.complete_pass === '1';
    if (p.kickoff_attempt === '1' && p.kickoff_returner_player_id && p.touchback !== '1' && p.kickoff_fair_catch !== '1') { const r = num(p.return_yards); if (r != null) { const o = at(p.kickoff_returner_player_id, y); inc(o, 'kr'); inc(o, 'krY', r); inc(G, 'kr'); inc(G, 'krY', r); } }
    if (p.punt_attempt === '1' && p.punt_returner_player_id && p.punt_fair_catch !== '1' && p.touchback !== '1') { const r = num(p.return_yards); if (r != null) { const o = at(p.punt_returner_player_id, y); inc(o, 'pr'); inc(o, 'prY', r); inc(G, 'pr'); inc(G, 'prY', r); } }
    if (p.two_point_attempt === '1' || p.qb_kneel === '1' || p.qb_spike === '1') continue;
    const isPass = p.pass_attempt === '1' && p.sack !== '1', isRun = p.rush_attempt === '1' && p.qb_scramble !== '1', db = p.qb_dropback === '1'; if (!db && !isRun) continue;
    const d = p.defteam && dt(p.defteam, y); if (d) { inc(d, 'pl'); inc(d, 'yds', num(p.yards_gained) || 0); inc(d, 'epa', epa);
      const dk = p.game_id + '|' + p.fixed_drive + '|' + p.defteam; if (!drives[dk]) { drives[dk] = 1; inc(d, 'dr'); if (p.fixed_drive_result === 'Touchdown') inc(d, 'drTD'); if (p.drive_inside20 === '1') { inc(d, 'rz'); if (p.fixed_drive_result === 'Touchdown') inc(d, 'rzTD'); } }
      if (db) { inc(d, 'db'); if (p.sack === '1') inc(d, 'sk'); if (p.interception === '1') inc(d, 'int'); if (p.pass_defense_1_player_id) inc(d, 'pd'); if (isPass) { inc(d, 'att'); if (comp) inc(d, 'cmp'); if ((num(p.yards_gained) || 0) >= 20) inc(d, 'x20'); if (air != null) { inc(d, 'air', air); inc(d, 'airN'); } }
        if (f && f.n_pass_rushers !== '') { inc(d, 'fN'); const b = num(f.n_blitzers) || 0; if (b >= 1) { inc(d, 'blz'); inc(d, 'blzEpa', epa); } if ((num(f.n_pass_rushers) || 0) >= 6) inc(d, 'allout'); }
        if (q) { if (q.defense_man_zone_type === 'MAN_COVERAGE') { inc(d, 'man'); inc(d, 'mz'); } else if (q.defense_man_zone_type === 'ZONE_COVERAGE') inc(d, 'mz');
          const c = q.defense_coverage_type; if (c) { inc(d, 'cv'); if (/COVER_2|COVER_4|COVER_6|2_MAN/.test(c)) inc(d, 'two'); if (/COVER_0/.test(c)) inc(d, 'c0'); }
          if (q.was_pressure !== '' && q.was_pressure != null) { inc(d, 'pN'); if (yes(q.was_pressure)) inc(d, 'prs'); const n4 = f && num(f.n_pass_rushers) <= 4; if (n4) { inc(d, 'p4N'); if (yes(q.was_pressure)) inc(d, 'p4'); } } } }
      if (isRun) { inc(d, 'run'); inc(d, 'runY', num(p.yards_gained) || 0); if ((num(p.yards_gained) || 0) <= 0) inc(d, 'stuff'); } if (p.fumble_forced === '1') inc(d, 'ff');
      if (f && (p.down === '1' || p.down === '2') && num(f.n_defense_box) != null) { inc(d, 'boxN'); inc(d, 'box', num(f.n_defense_box)); if (num(f.n_defense_box) >= 8) inc(d, 'box8'); } }
    if (db && p.passer_player_id) { const o = at(p.passer_player_id, y);
      if (f && isPass && !yes(f.is_throw_away)) { const rd = (f.read_thrown || '').trim(); inc(G, 'rd_' + rd); if (/^[0-9]+$/.test(rd) || rd === 'CHK' || rd === 'DES' || rd === 'SD') { inc(o, 'rdN'); if (rd === '1') { inc(o, 'rd1'); inc(o, 'rd1E', epa); } else if (/^[2-9]/.test(rd)) { inc(o, 'rd2'); inc(o, 'rd2E', epa); inc(G, 'rd2'); inc(G, 'rd2E', epa); const c = num(p.cpoe); if (c != null) { inc(o, 'rd2C', c); inc(o, 'rd2CN'); } } } }
      if (f) { const b = num(f.n_blitzers) || 0; if (b >= 1) { inc(o, 'bz'); inc(o, 'bzE', epa); inc(G, 'bz'); inc(G, 'bzE', epa); } if (yes(f.is_qb_out_of_pocket) && isPass) { inc(o, 'mv'); inc(o, 'mvE', epa); const c = num(p.cpoe); if (c != null) { inc(o, 'mvC', c); inc(o, 'mvCN'); } } } }
    if (isPass && p.receiver_player_id) { const o = at(p.receiver_player_id, y), c = num(p.cp), cc = num(p.cpoe);
      if (p.pass_location !== 'middle' && air != null && air >= 8 && cc != null) { inc(o, 'sdN'); inc(o, 'sd', cc / 100); if (comp) inc(o, 'sdR'); if (f && yes(f.is_created_reception)) inc(o, 'sdCr'); inc(G, 'sdN'); inc(G, 'sd', cc / 100); }
      if (comp && p.out_of_bounds === '1') inc(o, 'oob');
      if (air != null && air >= 20 && cc != null) { inc(o, 'dpN'); inc(o, 'dp', cc / 100); }
      const x = num(p.xyac_mean_yardage); if (comp && x != null) { inc(o, 'yN'); inc(o, 'yO', (num(p.yards_after_catch) || 0) - x); inc(G, 'yN'); inc(G, 'yO', (num(p.yards_after_catch) || 0) - x); }
      if (+p.down >= 3 && num(p.ydstogo) >= 3) { const tg = num(p.ydstogo), b = tg <= 5 ? 'a' : tg <= 9 ? 'b' : 'c'; inc(o, 'td' + b); inc(G, 'td' + b); if (p.first_down === '1') { inc(o, 'tdc' + b); inc(G, 'tdc' + b); } }
      if (f && yes(f.is_screen_pass)) { inc(o, 'scr'); inc(o, 'scrY', num(p.yards_gained) || 0); inc(G, 'scr'); inc(G, 'scrY', num(p.yards_gained) || 0); } }
    if (isRun && p.rusher_player_id) { const o = at(p.rusher_player_id, y), g = p.run_gap === 'end' ? 'e' : p.run_location === 'middle' || p.run_gap === 'guard' ? 'm' : 't', yd = Math.min(25, num(p.yards_gained) || 0); inc(o, 'r' + g); inc(o, 'ry' + g, yd); inc(G, 'r' + g); inc(G, 'ry' + g, yd); if (yd >= 12) inc(o, 'big'); inc(o, 'rN'); } }
  console.log(y, 'reads', JSON.stringify(Object.fromEntries(Object.entries(G).filter(([k]) => k.startsWith('rd_')))), 'end run', (G.rye / G.re).toFixed(2), 'middle', (G.rym / G.rm).toFixed(2), 'kick return', (G.krY / G.kr).toFixed(1), 'punt return', (G.prY / G.pr).toFixed(1)); }
if (process.env.DUMP) fs.writeFileSync(process.env.DUMP, JSON.stringify({ T, DF, LG }));

/* ── from tallies to a number ─────────────────────────────────────────────────────────────────────────
 * Each part is pulled toward the position's average by how little he played, put on a common scale (standard deviations from the position's mean), added up
 * by its weight and ranked. The rank is then read off the numbers that position's other three stats already have, so a new stat is spread like the old ones
 * (about one card in ten at 90 or better, half under 75), and like them it never passes his overall. */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), shr = (a, n, p, k) => ((a || 0) + p * k) / ((n || 0) + k), SPD = { RB: 0, WR: 0, TE: 2 };
const cards = Object.entries(stats).filter(([k]) => ratings[k]).map(([k, s]) => ({ k, pos: s.pos, n: s.n, season: s.season, s, x: T[s.gsis + '|' + s.season] || {}, r: ratings[k].r, a: ratings[k].a }));
const of = p => cards.filter(c => c.pos === p), sum = (g, f) => g.reduce((s, c) => s + (f(c) || 0), 0);
function z(g, f) { const v = g.map(f), ok = v.filter(x => x != null && isFinite(x)), m = ok.reduce((a, b) => a + b, 0) / ok.length, sd = Math.sqrt(ok.reduce((a, b) => a + (b - m) ** 2, 0) / ok.length) || 1; return v.map(x => x == null || !isFinite(x) ? 0 : clamp((x - m) / sd, -2.6, 2.6)); }
function number(g, parts, key) { const Z = parts.map(([w, f]) => z(g, f).map(v => v * w)), q = g.map((_, i) => Z.reduce((s, a) => s + a[i], 0)), ref = g.flatMap(c => c.a.filter((_, i) => i !== SPD[c.pos])).sort((a, b) => a - b);
  const ord = q.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]); ord.forEach(([, i], r) => { g[i][key + 'P'] = (r + 1) / ord.length; g[i][key] = Math.min(g[i].r, ref[Math.round((r + .5) / ord.length * (ref.length - 1))]); }); }
{ const g = of('QB'), N = sum(g, c => c.x.rdN), R2 = sum(g, c => c.x.rd2), E2 = sum(g, c => c.x.rd2E);
  number(g, [[.6, c => shr(c.x.rd2E, c.x.rdN, E2 / N, 120)], [.4, c => shr(c.x.rd2, c.x.rdN, R2 / N, 120)]], 'eyes'); }
{ const g = of('RB'), bt = c => (c.s.adv.rush && c.s.adv.rush.brk_tkl || 0) + (c.s.adv.rec && c.s.adv.rec.brk_tkl || 0), tch = c => (c.s.adv.rush && c.s.adv.rush.att || 0) + (c.s.adv.rec && c.s.adv.rec.rec || 0), B = sum(g, bt) / sum(g, tch);
  number(g, [[.5, c => { const L = LG[c.season]; return shr((c.x.rye || 0) - (c.x.re || 0) * L.rye / L.re, c.x.re, 0, 30); }], [.25, c => shr(bt(c), tch(c), B, 60)], [.25, c => c.s.body && c.s.body.wt]], 'stiff'); }
{ const g = of('WR'), rc = c => c.s.adv.rec && c.s.adv.rec.rec || 0, bt = c => c.s.adv.rec && c.s.adv.rec.brk_tkl || 0, B = sum(g, bt) / sum(g, rc), ny = c => c.s.ngs && c.s.ngs.receiving && c.s.ngs.receiving.avg_yac_above_expectation;
  number(g, [[.5, c => shr(c.x.yO, c.x.yN, 0, 25)], [.35, c => shr(bt(c), rc(c), B, 30)], [.15, ny]], 'after');
  const CR = sum(g, c => c.x.sdCr) / sum(g, c => c.x.sdN);
  number(g, [[.6, c => shr(c.x.sd, c.x.sdN, 0, 30)], [.4, c => shr(c.x.sdCr, c.x.sdN, CR, 30)]], 'edge'); }
/* THE SKILL: a man has it or he does not. The best at his position in the real number, whatever his overall (a cheap card can carry one); a receiver who is among the best in both gets the one he ranks higher in */
const SKILL = { QB: [['eyes', 'kEyes', .885]], RB: [['stiff', 'kStiff', .88]], WR: [['after', 'kAfter', .9], ['edge', 'kEdge', .9]] };
for (const c of cards) { const b = (SKILL[c.pos] || []).filter(([k, , t]) => c[k + 'P'] > t).sort((p, q) => c[q[0] + 'P'] - c[p[0] + 'P'])[0]; if (b) c.skill = b[1]; }
/* THE DEFENSES: how far each is from its own season's average in what gives it a character. Man coverage and two deep safeties are in the participation file, which stops
   at 2025; for 2026 the other parts carry it. A card gets the one it is furthest out in, if it is far enough out; the rest play it straight */
const kd = d => d.id + '-' + d.season, dc = defs.map(d => ({ d, x: DF[ABBR[d.n] + '|' + d.season] || {} })), byS = f => { const out = new Map(); for (const y of [2022, 2023, 2024, 2025, 2026]) { const g = dc.filter(c => c.d.season === y), Z = z(g, f); g.forEach((c, i) => out.set(kd(c.d), Z[i])); } return id => out.get(id) || 0; };
const D1 = { blz: byS(c => c.x.blz / c.x.fN), six: byS(c => c.x.allout / c.x.fN), man: byS(c => c.x.mz > 100 ? (c.x.man || 0) / c.x.mz : null), two: byS(c => c.x.cv > 100 ? c.x.two / c.x.cv : null), box: byS(c => c.x.box8 / c.x.boxN), runY: byS(c => c.x.runY / c.x.run),
  ypp: byS(c => c.x.yds / c.x.pl), td: byS(c => c.x.drTD / c.x.dr), rz: byS(c => c.x.rzTD / c.x.rz), x20: byS(c => c.x.x20 / c.x.att), hands: byS(c => ((c.x.pd || 0) + 2 * (c.x.int || 0)) / c.x.att), ff: byS(c => (c.x.ff || 0) / c.x.pl), cmp: byS(c => c.x.cmp / c.x.att) };
const STYLES = { heat: i => .75 * D1.blz(i) + .45 * D1.six(i), nofly: (i, a) => .6 * D1.man(i) + .3 * (a[1] - 80) / 8 - .35 * D1.cmp(i), umbrella: i => .5 * D1.two(i) - .4 * D1.x20(i) + .35 * (D1.ypp(i) - D1.td(i)) - .25 * D1.rz(i),
  hawks: i => .9 * D1.hands(i) + .35 * D1.ff(i), wall: (i, a) => .6 * D1.box(i) - .4 * D1.runY(i) + .25 * (a[2] - 80) / 8 };
const men0 = JSON.parse(fs.readFileSync(new URL('defmen.json', D), 'utf8')), team4 = d => { const m = men0[kd(d)] || null; const av = (P, k) => { const v = (m || []).filter(q => P.includes(q.p || q.pos)).map(q => q.s && q.s[k]).filter(v => v != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : d.r; }; return [av(['DL'], 'rush'), av(['LB', 'CB', 'S'], 'cov'), av(['DL', 'LB'], 'stop'), av(['CB', 'S'], 'hawk')]; };
const NEED = 1.1, kindsD = {}, raw = {}; for (const c of dc) raw[kd(c.d)] = {}; for (const [k, f] of Object.entries(STYLES)) { const v = dc.map(c => f(kd(c.d), team4(c.d))), Z = z(v, x => x); dc.forEach((c, i) => raw[kd(c.d)][k] = +Z[i].toFixed(2)); }   /* each on the same scale, so no character is commoner than another by its makeup */
for (const c of dc) { const [k, top] = Object.entries(raw[kd(c.d)]).sort((p, q) => q[1] - p[1])[0]; if (top >= NEED) kindsD[kd(c.d)] = k; }
const out = { p: {}, d: kindsD }; for (const c of cards) { const o = c.pos === 'QB' ? { kEyes: c.eyes } : c.pos === 'RB' ? { kStiff: c.stiff } : c.pos === 'WR' ? { kAfter: c.after, kEdge: c.edge } : null; if (o) { if (c.skill) o.s = c.skill; out.p[c.k] = o; } }
fs.writeFileSync(new URL('kinds.json', D), JSON.stringify(out));
{ const top = (p, k, n = 14) => of(p).slice().sort((a, b) => b[k] - a[k] || b.r - a.r).slice(0, n).map(c => `${c.n} ${String(c.season).slice(2)} ${c[k]}`).join(', '), few = (p, k) => { const v = of(p).map(c => c[k]).sort((a, b) => a - b); return `half under ${v[v.length >> 1]}, ${v.filter(x => x >= 85).length} at 85+, ${v.filter(x => x >= 90).length} at 90+ of ${v.length}`; };
  for (const [p, k] of [['QB', 'eyes'], ['RB', 'stiff'], ['WR', 'after'], ['WR', 'edge']]) console.log('\n' + p + ' ' + k + ': ' + few(p, k) + '\n  ' + top(p, k));
  for (const [p, l] of Object.entries(SKILL)) for (const [, k] of l) { const g = of(p).filter(c => c.skill === k), t = { bronze: 0, silver: 0, gold: 0, legend: 0 }; g.forEach(c => t[c.r >= 96 ? 'legend' : c.r >= 88 ? 'gold' : c.r >= 80 ? 'silver' : 'bronze']++); console.log(`\nSKILL ${k}: ${g.length} of ${of(p).length} ${JSON.stringify(t)}\n  ` + g.sort((a, b) => b.r - a.r).map(c => `${c.n} ${String(c.season).slice(2)} (${c.r})`).join(', ')); }
  const corr = (g, f, h) => { const v = g.map(c => [f(c), h(c)]), n = v.length, mx = v.reduce((s, q) => s + q[0], 0) / n, my = v.reduce((s, q) => s + q[1], 0) / n, a = v.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0), b = Math.sqrt(v.reduce((s, q) => s + (q[0] - mx) ** 2, 0) * v.reduce((s, q) => s + (q[1] - my) ** 2, 0)); return (a / b).toFixed(2); };
  for (const [p, k] of [['QB', 'eyes'], ['RB', 'stiff'], ['WR', 'after'], ['WR', 'edge']]) console.log(p + ' ' + k + ' goes with the old four: ' + [0, 1, 2, 3].map(i => corr(of(p), c => c[k], c => c.a[i])).join(' ') + ' and with the overall ' + corr(of(p), c => c[k], c => c.r));
  const by = {}; for (const c of dc) { const k = kindsD[kd(c.d)] || 'straight'; (by[k] ||= []).push(c); } for (const [k, L] of Object.entries(by)) console.log(`\n${k} (${L.length}), average overall ${(L.reduce((s, c) => s + c.d.r, 0) / L.length).toFixed(0)}: ` + L.sort((a, b) => (raw[kd(b.d)][k] || 0) - (raw[kd(a.d)][k] || 0)).slice(0, 40).map(c => `${c.d.n} ${String(c.d.season).slice(2)}`).join(', ')); }
