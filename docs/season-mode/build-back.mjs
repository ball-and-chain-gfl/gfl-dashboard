/* RUN IT BACK (12-24): the league's own playoff and last place games, 2022 to 2025, as levels (v6-back.js).
 *
 * build-app.mjs calls build() and writes public/season/back.json. Its two sources lie in past/:
 *   past-teams.json  every team of every season (worked out and checked 12-24): t its id that year, o its OWNER, n the name it had, a its letters, l its logo that year, r won and
 *                    lost, sd its seed, f where it finished, c the ESPN ids of its five (QB RB WR WR TE, the season is the team's), d its defense
 *   games24.json     six games a year: the final, two semifinals, two first rounds, last place; w who won, l who lost, ws and ls what they scored
 * Only ids go in the file: what a card is worth is always what the game says it is worth today.
 * A TEAM IS ITS OWNER: names, logos and even the ids have moved from one manager to another, so whose colours it wears today is looked up by o.
 * A CREST: y is the one it had that year, as the league's site keeps it (/data/logos/); l is the game's own picture for that name, for where the site has none.
 *
 * A look at it on its own: node docs/season-mode/build-back.mjs */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export function make(past, games, teams) {
  const crest = new Map(teams.map(t => [t.name, t.logo || 0])), years = Object.keys(past.s).sort(), today = past.s[years[years.length - 1]], out = { v: 1, now: {}, t: {}, g: [] };
  today.forEach(t => { out.now[t.o] = t.t; });   /* the team an owner has now; whoever has left the league is not in it */
  const team = (y, id, any) => { const k = y + '-' + id, x = past.s[y].find(q => q.t === id); if (!x) throw new Error('build-back: no team ' + k); if (x.x && !any) throw new Error('build-back: ' + k + ' has a stand-in');
    const own = x.l && x.l[0] !== '~' ? x.l : 0; out.t[k] = { o: x.o, n: x.n, a: x.a, y: own, l: x.l ? (x.l[0] === '~' ? 'logos/' + x.l.slice(1) : crest.get(x.n) || 0) : 0, r: x.r, sd: x.sd, f: x.f, c: x.c, d: x.d }; return k; };
  /* a level is called after the team you take: the one that lost, and nobody lost twice in the same year's six */
  for (const g of games) { const k = team(g.y, g.l), w = team(g.y, g.w); if (out.g.some(q => q.k === k)) throw new Error('build-back: ' + k + ' twice'); out.g.push({ k, r: g.r, wk: g.wk, w, ls: g.ls, ws: g.ws }); }
  /* and everybody else of those years, for a game between any two of them (one of the 48 has a stand-in at tight end, a card of that year like the others) */
  for (const y of new Set(games.map(g => String(g.y)))) for (const t of past.s[y]) if (!out.t[y + '-' + t.t]) team(y, t.t, true);
  return out; }

const D = new URL('./', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, D), 'utf8'));
export const build = teams => make(J('past/past-teams.json'), J('past/games24.json'), teams || J('teams.json'));
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const b = build(); console.log(JSON.stringify(b).length + ' bytes, ' + b.g.length + ' games, ' + Object.keys(b.t).length + ' teams'); b.g.forEach(g => console.log(g.k.padEnd(8), g.r.padEnd(6), b.t[g.k].n, g.ls, '-', g.ws, b.t[g.w].n)); }
