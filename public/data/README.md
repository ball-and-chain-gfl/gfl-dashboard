# Archived league data

ESPN permanently deletes the detailed transaction log (trades, waiver claims,
FAAB bids) shortly after each season ends. Files in this folder preserve that
data in git before it disappears.

## Files

- `cm-official.json` — official Coaching Metric results per season, from the
  commissioner's spreadsheet. Seasons in the `none` list display
  "no data available" on the site. 2024 used the legacy weighted-metric
  formula (final value only).
- `transactions-<year>.json` — raw transaction snapshots straight from ESPN,
  used automatically by the site when ESPN's own log comes back empty.

## How snapshots happen

The "Archive transactions" workflow on GitHub runs twice a week and again in the
Tuesday rollover (scripts/archive-transactions.mjs). It asks ESPN for every week
of the season, one at a time, which is how ESPN serves the log.

## record-<season>.json — the season, locked

From 2026 a season writes itself down when it ends. Nobody has to run anything.

1. **The last whistle.** `poll-live` starts the "Season record" workflow
   (archive-season.yml): the waiver log with every losing bid, trades and votes,
   everyone's picks and bets, team logos.
2. **ESPN closes the week**, hours later. The Tuesday rollover adds the rest:
   schedule, scores, standings, draft, lineups, player scores, and the Coaching
   Metric (`cm-`) and leaderboards (`final-`) exactly as the site shows them.
3. **A week after the whistle**, stat corrections in, it locks. `record-<season>.json`
   holds a fingerprint of every file, `scripts/test-record.mjs` checks them on
   every push, and no job writes to that season again.

Sign-in details are never copied here. Awards are still added to `awards.json`
by hand once the league has voted.

The site then stays on that season, wiping nothing, until `season` in
public/config.js is turned by hand. The steps are written beside it.

## weekly-<season>.json — archived by scripts/archive-season.mjs

A finished season's per-week player scores, all weeks in one file. These used
to be seventeen separate API calls on every page load, each taking seconds;
they are now one static fetch. Written only for seasons whose every scheduled
game has been played, so an in-progress season still goes to ESPN live.

Run `node scripts/archive-season.mjs` after a season ends. It skips anything
already archived and refuses to write a season that is not finished, so it is
safe to run repeatedly. lineups-<season>.json and lineupiq-<season>.json are
written by the same pass.

## transactions-<season>.json — MUST be captured during the season

ESPN only serves the detailed transaction log while a season is ACTIVE. Once it
ends, mTransactions2 returns no `transactions` key and the activity feed 404s.
That is why 2022-2025 waiver history is gone and cannot be recovered.

Run this weekly while a season is running:

    node scripts/archive-transactions.mjs

It merges with whatever is already archived (keyed by transaction id), so a row
captured in week 3 survives after ESPN stops serving it. Re-running is safe.

Each waiver pickup is stored with `bid` and `nextBid` — the next highest bid on
that same player that same week, or 0 if nobody else was in. Losing claims are
kept in `transactions` as the evidence for `nextBid` but are not themselves
pickups. `node scripts/test-next-bid.mjs` covers that rule.
