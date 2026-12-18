export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const { view, seasonId, type, scoringPeriodId } = req.query;
  const leagueId = '1327340807';
  const season   = seasonId || '2025';
  const espn_s2  = process.env.ESPN_S2;
  const swid     = process.env.ESPN_SWID;

  if (!espn_s2 || !swid) return res.status(500).json({ error: 'ESPN credentials not configured' });

  const headers = {
    'Cookie': `espn_s2=${espn_s2}; SWID=${swid}`,
    'Accept': 'application/json',
  };
  const BASE = 'https://lm-api-reads.fantasy.espn.com/apis/v3/games/ffl';
  const seasonNum   = parseInt(season, 10);
  /* A SEASON IS HISTORY WHEN ESPN SAYS SO, NOT ON NEW YEAR'S DAY. The final is
     played in January, and ESPN turns the year over on 25 March: until then
     the leagueHistory address answers 404 for the season being played. This
     asked for the calendar year, so at midnight UTC on 1 January -- six in the
     evening Central, before week 17 -- standings, rosters and trades would all
     have stopped loading, and half-played numbers been kept for a month. It
     turns over on 1 April, late on purpose: the live address goes on serving a
     finished season after ESPN has moved on. scripts/test-newyear.mjs. */
  const now = new Date();
  const newestSeason = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1;
  const isHistory    = seasonNum < newestSeason;

  // Build a league URL for a given list of views, choosing the history vs live
  // endpoint. `forceLive` lets us retry a completed-but-recent season on the
  // live endpoint (ESPN often still serves it there, and it carries data the
  // leagueHistory endpoint drops — notably the transaction log).
  function leagueURL(views, { forceLive = false } = {}) {
    const vlist = (Array.isArray(views) ? views : [views]).filter(Boolean);
    const vq = vlist.map(v => `view=${v}`).join('&');
    if (isHistory && !forceLive) {
      return `${BASE}/leagueHistory/${leagueId}?seasonId=${season}${vq ? '&' + vq : ''}`;
    }
    return `${BASE}/seasons/${season}/segments/0/leagues/${leagueId}${vq ? '?' + vq : ''}`;
  }
  const unwrap = d => leagueGames(Array.isArray(d) ? (d[0] || {}) : d);

  // ── ONE WEEK'S ROSTERS, SHARED ───────────────────────────────────────────
  // Seven views (tenure, trades, roster projections, top scorers, lineups,
  // lineup IQ, a player's games) each read every week of the season, and each
  // used to download ESPN's whole mRoster for all of them: 4.7 MB a week, about
  // 84 MB a request, and parsing that was nearly all of this function's CPU
  // (Vercel paused the site for Active CPU on 7 Dec 2026). Now each week comes
  // from rosterweek below: the same data cut to what these views read, about
  // 0.3 MB, and held by the CDN -- an hour for a week that is over, five
  // minutes otherwise -- so it is downloaded once for all of them.
  //
  // It is asked for at the production address only. A host taken from the
  // request could be forged and the answer would then be cached for everyone;
  // previews and local runs simply go to ESPN, as everything did before.
  // Anything wrong with the shared copy also goes straight to ESPN, so the
  // worst case is the old cost, never a different answer.
  // scripts/test-rosterweek.mjs proves every view's answer is unchanged.
  const SHARED_HOST = process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL;
  async function rosterWeek(w) {
    if (SHARED_HOST) {
      try {
        const r = await fetch(`https://${SHARED_HOST}/api/espn?type=rosterweek&seasonId=${season}&w=${w}&v=${ROSTERWEEK_V}`, { signal: AbortSignal.timeout(20000) });
        if (r.ok) {
          const j = await r.json();
          if (j && Array.isArray(j.teams) && Number(j.scoringPeriodId) === Number(w)) return j;
        }
      } catch {}
    }
    const r = await fetch(leagueURL('mRoster', { forceLive: true }) + `&scoringPeriodId=${w}`, { headers });
    if (!r.ok) return null;
    return unwrap(await r.json());
  }

  if (type === 'rosterweek') {
    const w = parseInt(req.query.w, 10);
    if (!(w >= 1 && w <= 18)) return res.status(400).json({ error: 'w must be 1-18' });
    try {
      const r = await fetch(leagueURL('mRoster', { forceLive: true }) + `&scoringPeriodId=${w}`, { headers });
      if (!r.ok) { res.setHeader('Cache-Control', 'no-store'); return res.status(502).json({ error: `espn ${r.status}` }); }
      const data = slimRosterWeek(unwrap(await r.json()), w);
      const latest = Number(data && data.status && data.status.latestScoringPeriod) || 0;
      const over = isHistory || (latest > 0 && w < latest);
      res.setHeader('Cache-Control', over ? 'public, s-maxage=3600' : 'public, s-maxage=300');
      return res.status(200).json(data);
    } catch (err) { res.setHeader('Cache-Control', 'no-store'); return res.status(500).json({ error: err.message }); }
  }

  // ── LOGO PROXY ───────────────────────────────────────────────────────────────
  // Team logos live on hosts that often block hotlinking (mystique-api uploads,
  // twimg, pinimg, etc.). Serving them through our own domain fixes that. ESPN
  // cookies are attached only for *.espn.com hosts.
  if (type === 'logo') {
    const raw = Array.isArray(req.query.url) ? req.query.url[0] : req.query.url;
    if (!raw) return res.status(400).json({ error: 'missing url' });
    let u;
    try { u = new URL(raw); } catch { return res.status(400).json({ error: 'bad url' }); }
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return res.status(400).json({ error: 'bad protocol' });
    const host = u.hostname.toLowerCase();
    if (host === 'localhost' || /^[0-9.]+$/.test(host) || host.includes(':') || host.endsWith('.local') || host.endsWith('.internal'))
      return res.status(400).json({ error: 'bad host' });
    const hdrs = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
      'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
    };
    if (host === 'espn.com' || host.endsWith('.espn.com')) hdrs.Cookie = `espn_s2=${espn_s2}; SWID=${swid}`;
    try {
      const r = await fetch(u.toString(), { headers: hdrs, redirect: 'follow' });
      if (!r.ok) return res.status(502).json({ error: `upstream ${r.status}` });
      const ct = r.headers.get('content-type') || 'image/png';
      if (!/^image\//i.test(ct) && !/svg/i.test(ct)) return res.status(415).json({ error: `not an image: ${ct}` });
      const buf = Buffer.from(await r.arrayBuffer());
      res.setHeader('Content-Type', ct);
      /* A month, at the edge and in the browser. A logo's URL changes when the
         logo does, so the bytes behind one URL are as good as permanent; the
         day this was is what sent phones back for crests they already had, and
         the week at the edge is what left a cold miss -- ten seconds, measured,
         when the host behind it was slow -- for whoever was first. */
      res.setHeader('Cache-Control', 'public, max-age=2592000, s-maxage=2592000, stale-while-revalidate=2592000');
      return res.status(200).send(buf);
    } catch (err) { return res.status(502).json({ error: err.message }); }
  }

  // ── YOUTUBE SOURCE (shared) ──────────────────────────────────────────────────
  // YouTube's RSS feed 404s Vercel's IPs, but the channel page serves normally,
  // so read the feed when it answers and parse the page when it doesn't. Both
  // paths return the same shape.
  const YT_CHANNEL = 'UCUoUwKYMkspanOjX5_6d5-Q';
  const ytHeaders = {
    'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36',
    'Accept-Language': 'en-US,en;q=0.9', 'Accept': '*/*',
  };
  const ytDecode = s => String(s || '')
    .replace(/\\u0026/g, '&').replace(/\\"/g, '"').replace(/\\n/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  const ytThumb = id => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

  // YOUTUBE REBUILT THE CHANNEL GRID AND THIS PARSE WENT SILENT.
  //
  // The videos tab used to ship each entry as a gridVideoRenderer carrying
  // "title":{"runs":[...]} and a publishedTimeText. Both are gone -- zero
  // occurrences on the page today -- replaced by lockupViewModel, whose title is
  // a flat {"content":"..."} and whose age is one unlabelled row of
  // metadataParts. So the old regex found no titles and returned null, which to
  // the caller is indistinguishable from YouTube refusing the request. The
  // fallback looked healthy while doing nothing, and every load fell through to
  // the committed snapshot -- which is why a video posted an hour ago was not
  // on the homepage.
  //
  // Both shapes are read now, current first, so this survives the next change
  // in either direction.
  const ytParsePage = (html) => {
    const out = [], seen = new Set();
    // Splitting on the marker bounds each entry by the START OF THE NEXT ONE,
    // so the first title inside a chunk is unambiguously that entry's own.
    const parts = html.split('"lockupViewModel":{');
    for (let i = 1; i < parts.length && out.length < 15; i++) {
      const chunk = parts[i].slice(0, 60000);
      const id = (chunk.match(/\/vi\/([\w-]{11})\//)
               || chunk.match(/"videoId":"([\w-]{11})"/) || [])[1];
      if (!id || seen.has(id)) continue;
      const title = (chunk.match(/"lockupMetadataViewModel":\{"title":\{"content":"((?:[^"\\]|\\.)*)"/) || [])[1];
      if (!title) continue;                  // shelves and rails carry no title
      seen.add(id);
      out.push({
        videoId: id, title: ytDecode(title), published: null,
        // the age row has no key of its own -- it is the metadataPart that
        // reads like a duration ago, sitting beside the view count
        ageText: (chunk.match(/\{"text":\{"content":"((?:\d+|a|an)\s[a-z]+s?\sago)"\}/) || [])[1] || null,
        thumb: ytThumb(id), description: '',
      });
    }
    if (out.length) return out;

    const re = /"videoId":"([\w-]{11})"/g;   // legacy gridVideoRenderer
    let m;
    while ((m = re.exec(html)) && out.length < 15) {
      const id = m[1];
      if (seen.has(id)) continue;
      const win = html.slice(m.index, m.index + 1600);
      const title = (win.match(/"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"/) ||
                     win.match(/"title":\{"simpleText":"((?:[^"\\]|\\.)*)"/) || [])[1];
      if (!title) continue;                  // shelves and related rails, again
      seen.add(id);
      out.push({
        videoId: id, title: ytDecode(title), published: null,
        ageText: (win.match(/"publishedTimeText":\{"simpleText":"([^"]+)"/) || [])[1] || null,
        thumb: ytThumb(id), description: '',
      });
    }
    return out.length ? out : null;
  };

  async function ytFromRSS() {
    for (const u of [
      `https://www.youtube.com/feeds/videos.xml?channel_id=${YT_CHANNEL}&hl=en`,
      `https://www.youtube.com/feeds/videos.xml?channel_id=${YT_CHANNEL}`,
    ]) {
      try {
        const r = await fetch(u, { headers: ytHeaders });
        if (!r.ok) continue;
        const xml = await r.text();
        if (!xml.includes('<entry>')) continue;
        const list = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 15).map(m => {
          const b = m[1];
          const id = (b.match(/<yt:videoId>(.*?)<\/yt:videoId>/) || [])[1] || null;
          if (!id) return null;
          return {
            videoId: id,
            title: ytDecode((b.match(/<title>(.*?)<\/title>/) || [])[1] || 'Untitled'),
            published: (b.match(/<published>(.*?)<\/published>/) || [])[1] || null,
            ageText: null,
            thumb: (b.match(/url="(https:\/\/i\.ytimg[^"]+)"/) || [])[1] || ytThumb(id),
            description: ytDecode((b.match(/<media:description>([\s\S]*?)<\/media:description>/) || [])[1] || ''),
          };
        }).filter(Boolean);
        if (list.length) return list;
      } catch (e) { /* next url */ }
    }
    return null;
  }

  async function ytFromChannelPage(attempt = 0) {
    try {
      const urls = [
        `https://www.youtube.com/channel/${YT_CHANNEL}/videos?hl=en`,
        `https://m.youtube.com/channel/${YT_CHANNEL}/videos?hl=en`,
        `https://www.youtube.com/channel/${YT_CHANNEL}/videos?hl=en&gl=US`,
      ];
      const r = await fetch(urls[attempt % urls.length], { headers: ytHeaders });
      if (!r.ok) return attempt < 3 ? ytFromChannelPage(attempt + 1) : null;
      const out = ytParsePage(await r.text());
      if (out) return out;
      return attempt < 3 ? ytFromChannelPage(attempt + 1) : null;
    } catch (e) { return attempt < 3 ? ytFromChannelPage(attempt + 1) : null; }
  }

  // last resort: the snapshot committed at public/data/videos.json, refreshed by
  // the scheduled GitHub Action. Keeps the widget and the video list populated
  // even when YouTube refuses every request from this IP.
  async function ytFromSnapshot(req) {
    try {
      const host = req.headers['x-forwarded-host'] || req.headers.host;
      if (!host) return null;
      const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0];
      const r = await fetch(`${proto}://${host}/data/videos.json`);
      if (!r.ok) return null;
      const j = await r.json();
      const list = Array.isArray(j) ? j : (j.videos || []);
      return list.length ? list.map(v => ({ ageText: null, description: '', thumb: ytThumb(v.videoId), ...v, stale: true })) : null;
    } catch (e) { return null; }
  }

  // the watch page carries the description that matchup detection reads
  async function ytDescription(id) {
    try {
      const r = await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, { headers: ytHeaders });
      if (!r.ok) return '';
      const html = await r.text();
      return ytDecode((html.match(/"shortDescription":"((?:[^"\\]|\\.)*)"/) || [])[1] || '');
    } catch (e) { return ''; }
  }

  let ytSource = 'none';
  async function ytVideos({ withDescription = true, allowSnapshot = true } = {}) {
    let list = await ytFromRSS();
    if (list) ytSource = 'rss';
    if (!list) { list = await ytFromChannelPage(); if (list) ytSource = 'page'; }
    if (!list && allowSnapshot) { list = await ytFromSnapshot(req); if (list) ytSource = 'snapshot'; }
    list = list || [];
    if (withDescription && list.length && !list[0].description) {
      list[0].description = await ytDescription(list[0].videoId);
    }
    return list;
  }

  // ── NFL STATE (live change trigger) ─────────────────────────────────────────
  // ESPN's fantasy API has no push, so the only way to notice a score move is to
  // ask again. Asking the *fantasy* endpoint on a tight loop is wasteful; asking
  // the public NFL scoreboard is not, because it says whether anything in the
  // league has actually happened. This returns a small digest of that board, so
  // the client can poll cheaply and only reach for fantasy scores when the NFL
  // itself moved. Deliberately a summary — ~280KB in, a few hundred bytes out.
  // ?week=N&year=YYYY pins the digest to one REGULAR-SEASON week. Without them
  // the scoreboard answers with whatever is current, and in late August that is
  // the PRESEASON — week 4 of it, with games genuinely in progress. Anything
  // deciding "is football being played right now" off the bare call would have
  // closed the sportsbook in August for games no fantasy team was scoring in.
  if (type === 'nflstate') {
    try {
      const wk = parseInt(req.query.week || '', 10);
      const yr = parseInt(req.query.year || season || '', 10);
      const pinned = wk >= 1 && wk <= 18 && yr >= 2000;
      const url = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard'
        + (pinned ? `?seasontype=2&week=${wk}&dates=${yr}` : '');
      const r = await fetch(url, {
        headers: { 'User-Agent': 'gfl-dashboard', Accept: 'application/json' },
      });
      if (!r.ok) return res.status(502).json({ error: `scoreboard ${r.status}` });
      const d = await r.json();
      const games = (d.events || []).map(e => {
        const c = (e.competitions || [])[0] || {};
        const st = c.status || e.status || {};
        const comp = c.competitors || [];
        const home = comp.find(x => x.homeAway === 'home') || {};
        const away = comp.find(x => x.homeAway === 'away') || {};
        return {
          id: e.id,
          n: e.shortName || '',
          s: st.type?.state || '',            // pre | in | post
          p: st.period || 0,
          c: st.displayClock || '',
          h: Number(home.score || 0),
          a: Number(away.score || 0),
          // The two team abbreviations, so a caller can join a player's
          // proTeamId to a game without parsing shortName apart.
          ht: home.team?.abbreviation || '',
          at: away.team?.abbreviation || '',
          // Kickoff, in epoch ms. The Coaches' Poll closes when Sunday's
          // football starts, and which games are Sunday's is a fact about
          // their kickoff, not their state.
          k: Date.parse(e.date || c.date || '') || 0,
        };
      });
      // one string that changes whenever anything on the field does
      const sig = games.map(g => `${g.id}:${g.s}:${g.p}:${g.c}:${g.h}:${g.a}`).join('|');
      const anyLive = games.some(g => g.s === 'in');
      res.setHeader('Cache-Control', 'public, max-age=5, s-maxage=5');
      return res.status(200).json({ week: d.week?.number || null, season: d.season?.year || null,
        // 1 preseason, 2 regular season, 3 postseason. Worth reporting, because
        // an unpinned call in August answers with the preseason.
        seasonType: d.season?.type ?? null, pinned,
        anyLive, count: games.length, sig, games });
    } catch (err) { return res.status(500).json({ error: err.message }); }
  }

  // ── LIVE POINTS (computed from NFL box scores) ──────────────────────────────
  // Scores each starter from the raw NFL box score using this league's own
  // scoring rules, so the live board moves with the game rather than waiting on
  // ESPN's fantasy totals to refresh.
  //
  // Honest about its limits. The box score reports aggregates per group, which
  // is everything passing / rushing / receiving needs — QB, RB, WR and TE are
  // computed exactly. It does NOT carry field goal distances or defensive
  // points-allowed, and this league scores both in tiers, so kickers and D/ST
  // cannot be derived from it. Those keep ESPN's own number and are reported as
  // `espn` in `source`, rather than inventing a total that would drift.
  if (type === 'livepoints') {
    const week = parseInt(scoringPeriodId || req.query.week || '0', 10);
    if (!week) return res.status(400).json({ error: 'week required' });
    try {
      // 1. league scoring rules: statId -> points
      const sr = await fetch(leagueURL(['mSettings']), { headers });
      const sd = sr.ok ? unwrap(await sr.json()) : {};
      const rules = {};
      ((sd.settings?.scoringSettings?.scoringItems) || []).forEach(it => {
        const ov = it.pointsOverrides && (it.pointsOverrides['16'] ?? it.pointsOverrides[16]);
        const p = (ov != null ? ov : it.points);
        if (p) rules[it.statId] = p;
      });

      // 2. this week's rosters — who is actually started
      const rr = await fetch(leagueURL('mRoster', { forceLive: true }) + `&scoringPeriodId=${week}`, { headers });
      const rd = rr.ok ? unwrap(await rr.json()) : {};
      const BENCH = [20, 21, 24];
      const starters = {};           // teamId -> [{pid,name,slot,espn}]
      const pidTeam = {};            // pid -> teamId
      (rd.teams || []).forEach(t => {
        const list = [];
        (t.roster?.entries || []).forEach(e => {
          if (BENCH.includes(e.lineupSlotId)) return;
          const p = e.playerPoolEntry?.player || {};
          const wk = (p.stats || []).find(s => s.statSourceId === 0 && s.scoringPeriodId === week);
          list.push({ pid: e.playerId, name: p.fullName || String(e.playerId),
            slot: e.lineupSlotId, pos: p.defaultPositionId ?? null,
            espn: Math.round((wk?.appliedTotal ?? 0) * 100) / 100 });
          pidTeam[e.playerId] = t.id;
        });
        starters[t.id] = list;
      });

      // 3. NFL box scores for anything that has kicked off
      const sbr = await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard',
        { headers: { 'User-Agent': 'gfl-dashboard', Accept: 'application/json' } });
      const sb = sbr.ok ? await sbr.json() : { events: [] };
      const evs = (sb.events || []).filter(e => {
        const st = (e.competitions || [])[0]?.status?.type?.state;
        return st === 'in' || st === 'post';
      });
      // label -> statId, per box score group
      // Validated against completed week 16 of 2025: 83 of 84 starters matched
      // ESPN exactly. The remainder are two-point conversions, which the box
      // score does not carry at all (they live in play-by-play), so they are
      // knowingly missing and worth 2 points each.
      const MAP = {
        passing:     { YDS: 3,  TD: 4,  INT: 20 },
        rushing:     { YDS: 24, TD: 25 },
        receiving:   { REC: 53, YDS: 42, TD: 43 },
        fumbles:     { LOST: 72 },
        kickReturns: { TD: 101 },
        puntReturns: { TD: 102 },
      };
      const nflPts = {};             // pid -> computed points
      await Promise.all(evs.slice(0, 16).map(async ev => {
        try {
          const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/football/nfl/summary?event=${ev.id}`,
            { headers: { 'User-Agent': 'gfl-dashboard', Accept: 'application/json' } });
          if (!r.ok) return;
          const j = await r.json();
          ((j.boxscore || {}).players || []).forEach(tm => {
            (tm.statistics || []).forEach(grp => {
              const m = MAP[grp.name]; if (!m) return;
              const labels = grp.labels || [];
              (grp.athletes || []).forEach(a => {
                const pid = Number(a.athlete?.id); if (!pid || !pidTeam[pid]) return;
                const vals = a.stats || [];
                Object.entries(m).forEach(([label, statId]) => {
                  const i = labels.indexOf(label); if (i < 0) return;
                  const raw = String(vals[i] ?? '').split('/')[0].replace(/[^0-9.-]/g, '');
                  const n = parseFloat(raw); if (!isFinite(n) || !rules[statId]) return;
                  nflPts[pid] = (nflPts[pid] || 0) + n * rules[statId];
                });
              });
            });
          });
        } catch (e) {}
      }));

      // 4. blend: computed where the box score covers it, ESPN where it cannot
      const teams = {};
      Object.entries(starters).forEach(([tid, list]) => {
        let total = 0; const players = [];
        list.forEach(p => {
          const has = nflPts[p.pid] != null;
          const pts = has ? Math.round(nflPts[p.pid] * 100) / 100 : p.espn;
          total += pts;
          players.push({ ...p, pts, source: has ? 'nfl' : 'espn' });
        });
        teams[tid] = { total: Math.round(total * 100) / 100, players };
      });
      res.setHeader('Cache-Control', 'public, max-age=5, s-maxage=5');
      return res.status(200).json({ season, week, rules: Object.keys(rules).length,
        events: evs.length, computed: Object.keys(nflPts).length, teams });
    } catch (err) { return res.status(500).json({ error: err.message }); }
  }

  // ── YouTube RSS ──────────────────────────────────────────────────────────────
  if (type === 'youtube') {
    try {
      // fresh=1 skips the committed snapshot, so the refresh Action never writes
      // the snapshot back over itself
      const fresh = req.query.fresh === '1';
      const videos = await ytVideos({ allowSnapshot: !fresh });
      // A new video is the one thing on this site people notice immediately, so
      // the edge holds it for five minutes rather than thirty, and revalidates
      // within the hour rather than serving a day-old list while it gets round
      // to it. The feed read is cheap; the staleness was not.
      res.setHeader('Cache-Control', videos.length
        ? 'public, max-age=120, s-maxage=300, stale-while-revalidate=3600'
        : 'public, max-age=15, s-maxage=30');
      return res.status(200).json({ videos, source: ytSource });
    } catch (err) { return res.status(500).json({ error: err.message }); }
  }

  // ── RAW DIAGNOSTIC ───────────────────────────────────────────────────────────
  // Confirms the working transaction source + shows the real record shape.
  // Visit: /api/espn?type=raw&seasonId=2025
  if (type === 'raw') {
    const liveBase = `${BASE}/seasons/${season}/segments/0/leagues/${leagueId}`;
    const histBase = `${BASE}/leagueHistory/${leagueId}?seasonId=${season}`;
    // Valid TransactionType enum values (ESPN rejected "TRADE").
    const SORT = { sortProcessDate: { sortPriority: 1, sortAsc: false } };
    const txFilterTyped = { transactions: {
      filterType: { value: ['WAIVER','FREEAGENT','TRADE_ACCEPT'] },
      limit: 1000, offset: 0, ...SORT,
    }};
    const txFilterAll = { transactions: { limit: 1000, offset: 0, ...SORT } };
    /* kept unsorted on purpose: it is the control that shows the 400 is the
       missing sort and not the endpoint being gone */
    const txFilterNoSort = { transactions: { limit: 1000, offset: 0 } };

    const out = { season, probes: [] };
    async function probe(name, url, filterObj) {
      const p = { name, url };
      const hdrs = filterObj ? { ...headers, 'x-fantasy-filter': JSON.stringify(filterObj) } : headers;
      try {
        const r = await fetch(url, { headers: hdrs });
        p.status = r.status;
        if (!r.ok) { p.body = (await r.text()).slice(0, 220); out.probes.push(p); return; }
        const data = unwrap(await r.json());
        p.topLevelKeys = Object.keys(data || {});
        if (Array.isArray(data.transactions)) {
          p.transactionCount = data.transactions.length;
          p.typeCounts = data.transactions.reduce((a,t)=>{
            const k=String(t&&t.type||'?'); a[k]=(a[k]||0)+1; return a; },{});
          p.withItems = data.transactions.filter(t=>(t.items||[]).length).length;
          p.sampleTransactions = data.transactions.slice(0, 4); // full raw objects
        }
      } catch (e) { p.error = String(e).slice(0, 200); }
      out.probes.push(p);
    }

    const topicsProbe = { topics: {
      filterType: { value: ['ACTIVITY_TRANSACTIONS'] }, limit: 25, limitPerMessageSet: { value: 25 }, offset: 0,
      sortMessageDate: { sortPriority: 1, sortAsc: false },
    }};
    await probe('hist_mTx2_typed', `${histBase}&view=mTransactions2`, txFilterTyped);
    await probe('live_mTx2_typed', `${liveBase}?view=mTransactions2`, txFilterTyped);
    await probe('hist_mTx2_all',   `${histBase}&view=mTransactions2`, txFilterAll);
    await probe('live_mTx2_all',   `${liveBase}?view=mTransactions2`, txFilterAll);
    await probe('live_mTx2_nosort',`${liveBase}?view=mTransactions2`, txFilterNoSort);
    /* ESPN rejects a limit that has no sort, and "sortDate" is evidently not
       the key it wants here. Rather than guess one name per deploy, try the
       plausible ones — and the no-limit case, since a request that never asks
       for a limit cannot be missing the sort that accompanies one. */
    const TYPED = { value: ['WAIVER','FREEAGENT','TRADE_ACCEPT'] };
    await probe('live_mTx2_nolimit', `${liveBase}?view=mTransactions2`,
      { transactions: { filterType: TYPED } });
    await probe('live_mTx2_bare', `${liveBase}?view=mTransactions2`, null);
    for (const key of ['sortExecutionDate','sortProcessDate','sortProposedDate',
                       'sortTransactionDate','sortItemDate','sortScoringPeriodId','sortStatus']) {
      await probe('live_mTx2_' + key, `${liveBase}?view=mTransactions2`,
        { transactions: { filterType: TYPED, limit: 1000, offset: 0,
          [key]: { sortPriority: 1, sortAsc: false } } });
    }
    await probe('live_comm',       `${liveBase}/communication/?view=kona_league_communication`, topicsProbe);
    // Peek at topics shape too (probe only reports `transactions`)
    try {
      const r = await fetch(`${liveBase}/communication/?view=kona_league_communication`, { headers: { ...headers, 'x-fantasy-filter': JSON.stringify(topicsProbe) } });
      out.commStatus = r.status;
      if (r.ok) {
        const d = unwrap(await r.json());
        out.commTopicCount = (d.topics || []).length;
        out.commSample = (d.topics || []).slice(0, 2);
      }
    } catch (e) { out.commError = String(e).slice(0, 200); }
    return res.status(200).json(out);
  }

  // ── Transactions (waivers / free agents / trades) — used for C2/C3 ───────────
  // ── RAW TRANSACTION DUMP ─────────────────────────────────────────────────────
  // Everything ESPN will give us about transactions, unnormalised and unfiltered,
  // for the archiver to freeze while the season is still live.
  //
  // The normalised `transactions` endpoint below is lossy on purpose — it emits
  // only executed moves, because that is all the activity feed carries. Losing
  // waiver bids can only come from mTransactions2, and only while the season is
  // ACTIVE. So this returns the raw arrays and lets the archiver decide, rather
  // than throwing away the one field that makes "next highest bid" possible.
  if (type === 'txdump') {
    const liveBase = `${BASE}/seasons/${season}/segments/0/leagues/${leagueId}`;
    const histBase = `${BASE}/leagueHistory/${leagueId}?seasonId=${season}`;
    /* No filterType: a type filter drops FAILED claims, which ARE the losing
       bids. And sortProcessDate, because ESPN rejects any limit that arrives
       without a sort — "Filter: Limit request must be accompanied by a sort" —
       which is why this dump was returning nothing at all and the 2026 archive
       sat at zero rows with every bid unrecorded. sortDate and five other
       plausible names are all still refused; only this one is accepted. */
    const allTx = { transactions: { limit: 5000, offset: 0,
      sortProcessDate: { sortPriority: 1, sortAsc: false } } };
    const topicsFilter = { topics: {
      filterType:{ value:['ACTIVITY_TRANSACTIONS'] }, limit:1000, limitPerMessageSet:{ value:1000 }, offset:0,
      sortMessageDate:{ sortPriority:1, sortAsc:false },
    }};
    const out = { season, fetchedAt: new Date().toISOString(), sources: [] };
    const grab = async (name, url, filter) => {
      const rec = { name, status: null, count: 0 };
      try {
        const r = await fetch(url, { headers: { ...headers, 'x-fantasy-filter': JSON.stringify(filter) } });
        rec.status = r.status;
        if (r.ok) {
          const d = unwrap(await r.json());
          if (Array.isArray(d.transactions)) { rec.count = d.transactions.length; out.transactions = (out.transactions||[]).concat(d.transactions); }
          if (Array.isArray(d.topics))       { rec.topics = d.topics.length;      out.topics       = (out.topics||[]).concat(d.topics); }
        }
      } catch (e) { rec.error = String(e).slice(0, 160); }
      out.sources.push(rec);
    };
    /* ── ESPN SERVES THIS LOG ONE SCORING PERIOD AT A TIME ───────────────────
       Asked without a period it answers for the current one alone, however high
       the limit. So a claim that ran between the last save of a week and the
       week turning over was never asked for again: fourteen pickups and the
       bids under them were missing from 2026 when this was found in December.
       Every period is asked for by name now, on every save, which is also what
       lets a late run make good an early one that never fired. Periods past
       the current one answer with the same handful of rows, and those merge
       away on their ids. */
    const periods = Array.from({ length: 19 }, (_, i) => i);
    for (let i = 0; i < periods.length; i += 5) {
      await Promise.all(periods.slice(i, i + 5).map(p =>
        grab(`live_mTx2_w${p}`, `${liveBase}?view=mTransactions2&scoringPeriodId=${p}`, allTx)));
    }
    await grab('hist_mTx2_all', `${histBase}&view=mTransactions2`, allTx);
    await grab('live_comm', `${liveBase}/communication/?view=kona_league_communication`, topicsFilter);
    /* one row per id, and no sealed bids: this route is as public as the rest
       (see nativeParse in `transactions`) */
    const byId = new Map();
    (out.transactions || []).forEach((t, i) => {
      if (String(t.type || '').toUpperCase() === 'WAIVER' && /^PENDING/.test(String(t.status || '').toUpperCase())) return;
      byId.set(t.id != null ? String(t.id) : `row${i}`, t);
    });
    out.transactions = [...byId.values()];
    out.topics = out.topics || [];
    return res.status(200).json(out);
  }

  // ESPN only retains the detailed transaction log while a season is ACTIVE.
  // For completed seasons mTransactions2 comes back without a `transactions`
  // key. We try every plausible source and report which one worked; the client
  // falls back to inferring transactions from weekly roster diffs when all of
  // these come back empty.
  if (type === 'transactions') {
    const MSG = { 178:'ADD', 180:'ADD', 179:'DROP', 239:'DROP', 181:'DROP',
                  224:'TRADE', 225:'TRADE', 226:'TRADE', 244:'TRADE', 245:'TRADE', 246:'TRADE' };
    /* THE SORT IS NOT OPTIONAL, AND IT IS CALLED sortProcessDate.
       Without one ESPN answers a flat 400 — "Filter: Limit request must be
       accompanied by a sort" — and sortDate, sortExecutionDate, sortProposedDate
       and four other plausible names all still 400. Only sortProcessDate is
       accepted. This matters because mTransactions2 is the ONLY source carrying
       bid amounts: every request was falling through to the communication feed,
       which has no bids at all, so the waiver half of the coaching metric was
       dividing by its $1 floor for the entire league.

       NO filterType. Filtering by type server-side also drops the failed and
       pending claims, and a losing bid is exactly what the next-highest-bid
       margin is made of. The whole log is small — a couple of hundred rows for
       a season — so it comes back whole and is filtered here, keeping every
       status. */
    const TX_SORT = { sortProcessDate: { sortPriority: 1, sortAsc: false } };
    const txFilter = { transactions: { limit:1000, offset:0, ...TX_SORT } };
    /* Every trade-flavoured type is kept, not just the accept, because ESPN
       files the ACCEPT with an empty items array and hangs the actual player
       movement off the PROPOSAL it points at through relatedTransactionId.
       Filtering to TRADE_ACCEPT alone therefore returns a trade with nobody in
       it — which is how the Trade ROI table briefly showed no players at all. */
    const txKeep = t => t === 'WAIVER' || t === 'FREEAGENT' || t.startsWith('TRADE');
    const topicsFilter = { topics: {
      filterType:{ value:['ACTIVITY_TRANSACTIONS'] }, limit:1000, limitPerMessageSet:{ value:1000 }, offset:0,
      sortMessageDate:{ sortPriority:1, sortAsc:false },
      filterIncludeMessageTypeIds:{ value:[178,179,180,181,224,225,226,239,241,242,243,244,245,246,247,248,249,250,251,252,253,254,255,256,257,258,259] },
    }};
    const liveBase = `${BASE}/seasons/${season}/segments/0/leagues/${leagueId}`;
    const histBase = `${BASE}/leagueHistory/${leagueId}?seasonId=${season}`;

    function normFromComm(topics){
      const txns=[];
      /* ONE MOVEMENT, ONE RECORD.

         ESPN files a trade under two message-type families — 224/225/226 and
         again 244/245/246 — and both describe the same player going the same
         way. Mapping both to TRADE and pushing each meant a four-player trade
         arrived as eight records, so the coaching metric credited every
         incoming player twice and debited every outgoing one twice. It showed
         up as duplicate names on both sides of the Trade ROI table.

         Keyed on the movement itself rather than on the message, so the second
         telling of it is dropped. A player cannot go from the same team to the
         same team twice in one week, so nothing real collides. */
      const seenTrade = new Set();
      (topics||[]).forEach(tp=>{
        const week = tp.scoringPeriodId ?? tp.matchupPeriodId ?? 0;
        (tp.messages||[]).forEach(m=>{
          const bucket = MSG[m.messageTypeId];
          if(!bucket || bucket==='DROP') return;
          const pid = m.targetId!=null ? Number(m.targetId) : null;
          const wk  = m.scoringPeriodId ?? week ?? 0;
          if(bucket==='ADD') txns.push({ type:'WAIVER', teamId:m.to, bidAmount:m.bidAmount??null, scoringPeriodId:wk, status:'EXECUTED', items:[{ type:'ADD', playerId:pid, toTeamId:m.to }] });
          else if(bucket==='TRADE'){
            const k = `${pid}|${m.from}|${m.to}|${wk}`;
            if(seenTrade.has(k)) return;
            seenTrade.add(k);
            txns.push({ type:'TRADE_ACCEPT', teamId:m.from??m.to, scoringPeriodId:wk, status:'EXECUTED', items:[{ type:'TRADE', playerId:pid, fromTeamId:m.from, toTeamId:m.to }] });
          }
        });
      });
      return txns;
    }

    const diag = [];
    async function attempt(name, url, filterObj, parse){
      try{
        const r = await fetch(url, { headers:{ ...headers, 'x-fantasy-filter': JSON.stringify(filterObj) } });
        if(!r.ok){ diag.push({ name, status:r.status }); return []; }
        const data = unwrap(await r.json());
        const txns = parse(data);
        const moves = txns.reduce((n,t)=>n+(String(t.type||'').toUpperCase()==='TRADE_ACCEPT'
          ? (t.items||[]).filter(i=>i.playerId!=null).length : 0),0);
        diag.push({ name, status:200, count:txns.length, tradeMoves:moves });
        return txns;
      }catch(e){ diag.push({ name, error:String(e).slice(0,80) }); return []; }
    }

    /* Resolve each accepted trade back to the items on its proposal, then hand
       back one record per trade. Proposals that were never accepted, and the
       declines, are dropped: they are not player movement. */
    function nativeParse(d){
      const all=(Array.isArray(d.transactions)?d.transactions:[])
        .filter(t=>t&&txKeep(String(t.type||'').toUpperCase()));
      const byId={}; all.forEach(t=>{ if(t.id) byId[t.id]=t; });
      const out=[];
      all.forEach(t=>{
        const type=String(t.type||'').toUpperCase();
        /* A CLAIM THAT HAS NOT PROCESSED YET IS NOBODY ELSE'S BUSINESS.

           This proxy holds ONE ESPN session for the whole league, so every
           manager's browser receives whatever ESPN would show that one
           account -- and ESPN shows an account its own pending waiver claims,
           bid amounts and all. They were reaching all twelve, where a
           notification card read them straight off the wire and announced a
           $123 claim to the eleven people bidding against it.

           A blind bid is the one thing here meant to stay blind until it
           settles. It is dropped at the edge rather than in the card that
           showed it, because the card was not the only reader: the array
           reached every browser, and the archiver writes from this same route
           into a PUBLIC repository.

           Nothing downstream loses anything. Both waiver rules -- app-side
           TX_DEAD and the archiver's DEAD -- already list PENDING as dead, so
           a pending claim has never counted toward a pickup, a spend, or a
           next-highest-bid margin. Those margins are built from EXECUTED rows,
           which ESPN publishes league-wide once a claim has run. FAILED and
           CANCELED stay too: a losing bid is only interesting after it lost. */
        if(type==='WAIVER'&&/^PENDING/.test(String(t.status||'').toUpperCase())) return;
        if(type==='WAIVER'||type==='FREEAGENT'){ out.push(t); return; }
        if(type!=='TRADE_ACCEPT') return;                 // proposals are not movement
        let items=(t.items||[]);
        if(!items.length && t.relatedTransactionId){
          const rel=byId[t.relatedTransactionId];
          if(rel&&(rel.items||[]).length) items=rel.items;
        }
        if(!items.length){
          /* the link can point the other way round */
          const back=all.find(x=>x!==t&&x.relatedTransactionId===t.id&&(x.items||[]).length);
          if(back) items=back.items;
        }
        /* the FAAB in a trade is an item too -- playerId 0, no amount -- and
           it is nobody: Trade ROI would have counted a player called #0 */
        items=items.filter(i=>!/BUDGET/i.test(String(i.type||''))&&Number(i.playerId)!==0);
        out.push({...t, items});
      });
      return out;
    }
    const commParse   = d => normFromComm(d.topics);
    /* ── LAST WEEK'S LOG AS WELL AS THIS WEEK'S ──────────────────────────────
       The log comes one scoring period at a time (see txdump), and for the
       first days of a new one it holds no claim at all. That empty answer used
       to send this to the activity feed, whose rows carry no id, no bid and no
       week, and every pickup of the season came back a second time beside the
       archived one. Last week's period is asked for too, so there is always a
       real log to answer with, and the archive never falls more than a week
       behind it. */
    async function nativeRecent(name, url){
      try{
        const ask = async u => { const r = await fetch(u, { headers:{ ...headers, 'x-fantasy-filter': JSON.stringify(txFilter) } });
          return { status:r.status, data:r.ok ? unwrap(await r.json()) : null }; };
        const now = await ask(url);
        if(!now.data){ diag.push({ name, status:now.status }); return []; }
        const sp = Number(now.data.scoringPeriodId) || 0;
        const prev = sp>1 ? (await ask(`${url}&scoringPeriodId=${sp-1}`).catch(()=>({}))).data : null;
        const rows = new Map();
        [prev, now.data].forEach(d=>((d&&d.transactions)||[]).forEach((t,i)=>rows.set(t.id!=null?String(t.id):`${t.type}${i}`,t)));
        const txns = nativeParse({ transactions:[...rows.values()] });
        diag.push({ name, status:200, count:txns.length, period:sp,
          tradeMoves:txns.reduce((n,t)=>n+(String(t.type||'').toUpperCase()==='TRADE_ACCEPT'?(t.items||[]).filter(i=>i.playerId!=null).length:0),0) });
        return txns;
      }catch(e){ diag.push({ name, error:String(e).slice(0,80) }); return []; }
    }
    // The communication feed is worth trying even for completed seasons — ESPN's
    // retention there varies, and when it works it's the only per-player record.
    const sources = isHistory
      ? [ ['hist_mTx2', `${histBase}&view=mTransactions2`, txFilter, nativeParse],
          ['live_mTx2', `${liveBase}?view=mTransactions2`, txFilter, nativeParse],
          ['live_comm', `${liveBase}/communication/?view=kona_league_communication`, topicsFilter, commParse] ]
      : [ ['live_mTx2', `${liveBase}?view=mTransactions2`, txFilter, nativeParse],
          ['live_comm', `${liveBase}/communication/?view=kona_league_communication`, topicsFilter, commParse] ];

    try{
      let txns=[], source='none';
      for(const [name,url,f,p] of sources){
        txns = !isHistory && name==='live_mTx2' ? await nativeRecent(name, url) : await attempt(name, url, f, p);
        if(txns.length){ source=name; break; }
      }
      /* ── EACH SOURCE FOR WHAT IT ACTUALLY CARRIES ──────────────────────────
         mTransactions2 is the only place bid amounts live, and it is the right
         answer for waivers. It is the WRONG answer for trades: it files the
         accept with an empty items array and hangs the movement off a record
         that this view does not return at all, so trades arrive with nobody in
         them. The communication feed is the mirror image — no bids anywhere,
         but it names every player who moved.

         So neither source is "the" source. Take the waivers from whichever one
         answered, and if that left the trades empty, fill them from the feed
         that has them. Belt and braces on a number the league can see: the
         Trade ROI table went blank once already and the only reason it was
         noticed is that somebody was looking. */
      const moves = t => String(t.type||'').toUpperCase()==='TRADE_ACCEPT'
        ? (t.items||[]).filter(i=>i.playerId!=null).length : 0;
      /* ── ANY TRADE THE LOG LEFT EMPTY, NOT ONLY WHEN THEY ALL ARE ──────────
         This filled from the feed only if NO trade in the log had anybody in
         it. The first accept ESPN filed WITH its players -- the 8-10 trade on
         13 October -- switched the fill off for the whole season, and Rice
         for Adams in week 4, an accept with an empty items array, dropped out
         of Trade ROI. Each empty accept is replaced by the feed's account of
         the movement now, and a movement the log already carries is not taken
         twice: same player, same two teams, within a week of each other. */
      const isAccept = t => String(t.type||'').toUpperCase()==='TRADE_ACCEPT';
      if(txns.length && txns.some(t=>isAccept(t)&&!moves(t))){
        const commTx = await attempt('comm_trades',
          `${liveBase}/communication/?view=kona_league_communication`, topicsFilter, commParse);
        const seen = {};
        const mark = (pid, from, to, wk) => { const k = `${pid}|${from}|${to}`; (seen[k] || (seen[k] = [])).push(Number(wk) || 0); };
        const known = (pid, from, to, wk) => (seen[`${pid}|${from}|${to}`] || []).some(w => Math.abs(w - (Number(wk) || 0)) <= 1);
        txns.filter(t=>isAccept(t)&&moves(t)).forEach(t=>(t.items||[]).forEach(i=>{
          if(i.playerId!=null) mark(i.playerId, i.fromTeamId, i.toTeamId, t.scoringPeriodId); }));
        const extra = commTx.filter(t=>isAccept(t)&&moves(t)).filter(t=>{
          const i = t.items[0];
          if(known(i.playerId, i.fromTeamId, i.toTeamId, t.scoringPeriodId)) return false;
          mark(i.playerId, i.fromTeamId, i.toTeamId, t.scoringPeriodId);
          return true;
        });
        if(extra.length){
          txns = txns.filter(t=>!(isAccept(t)&&!moves(t))).concat(extra);
          source += '+comm_trades';
        }
      }
      const tradeMoves = txns.reduce((n,t)=>n+moves(t),0);
      res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate');
      return res.status(200).json({ transactions:txns, _source:source, _count:txns.length,
        _tradeMoves:tradeMoves,
        _bids:txns.filter(t=>t.bidAmount!=null&&t.bidAmount>0).length, _diag:diag });
    }catch(err){ return res.status(500).json({ error:err.message, transactions:[], _diag:diag }); }
  }

  // ── Player scoring per week — used for C2/C3 calculation ────────────────────
  // players[pid] = { pts, slot, started, team, n, pos }
  //   pts  = ACTUAL fantasy points that week (statSourceId 0), start or bench
  //   slot = lineupSlotId that week (starters vs bench for C3)
  //   team = teamId that rostered the player that week
  if (type === 'playerscores') {
    const week = parseInt(scoringPeriodId || '1', 10);
    // Always use the seasons/{year} endpoint: unlike leagueHistory, it returns
    // TRUE week-specific rosters for completed seasons (verified back to 2022).
    const url  = leagueURL('mRoster', { forceLive: true }) + `${leagueURL('mRoster', { forceLive: true }).includes('?') ? '&' : '?'}scoringPeriodId=${week}`;
    try {
      const r  = await fetch(url, { headers });
      const data = unwrap(await r.json());
      const BENCH_SLOTS = [20, 21, 24]; // bench, IR, taxi/reserve
      const players = {};
      (data.teams || []).forEach(team => {
        (team.roster?.entries || []).forEach(e => {
          const pid = e.playerId;
          if (pid == null) return;
          const stats = e.playerPoolEntry?.player?.stats || [];
          const wk = stats.find(s => s.statSourceId === 0 && s.scoringPeriodId === week);
          // NO STAT LINE FOR THIS WEEK MEANS NO POINTS THIS WEEK — a bye, or a
          // player who was not active. It used to fall back to the roster
          // entry's appliedStatTotal, which is not this week's number at all:
          // it is the total carried on the entry, so a player on bye was
          // recorded with the score he had put up the week before. Jonathan
          // Taylor's 49.6 from week 10 of 2025 appears again in week 11, on the
          // bench, on his bye. About 150 rows a season came from that fallback,
          // some 1,900 points of them, and almost all of them landed on benched
          // players — which is where they do the most damage, because the bench
          // is what "points left on the bench" is measured from.
          const pts = wk?.appliedTotal ?? 0;
          /* the projection for this week: Trade ROI asks whether a man traded away
             would have started for the team that let him go (app.js, c2Charge) */
          const pjRow = stats.find(s => s.statSourceId === 1 && s.scoringPeriodId === week);
          players[pid] = {
            pts,
            pj: pjRow ? +(Number(pjRow.appliedTotal) || 0).toFixed(2) : null,
            slot: e.lineupSlotId,
            started: !BENCH_SLOTS.includes(e.lineupSlotId),
            team: team.id,
            n: e.playerPoolEntry?.player?.fullName || null,
            pos: e.playerPoolEntry?.player?.defaultPositionId ?? null,
          };
        });
      });
      /* This had no cache header, so the edge kept nothing: every call --
         nine on a homepage load, one per week played -- fetched and parsed a
         3.6 MB roster read here, for weeks that finished long ago. Kept by
         its week like the passthrough (LIVE DATA BUDGET, below). */
      res.setHeader('Cache-Control', passthroughCache(false, week, data));
      return res.status(200).json({ week, players });
    } catch (err) { return res.status(500).json({ error: err.message }); }
  }

  // ── Rest-of-season roster projection source ──────────────────────────────────
  //   /api/espn?type=rosterproj&seasonId=2026
  //
  // Response: { season, weeks, teams: { [teamId]: { [playerId]: { n, pos, w: {…} } } } }
  //   w = { [scoringPeriodId]: ESPN's projected points for that player that week }
  //
  // WHY THIS EXISTS. Roster strength was priced off ESPN's SEASON projection —
  // one number describing weeks 1 to 17. From week 2 onward part of that number
  // is football that has already been played, which is also counted in the
  // results half of a share price and the form half of a power rating: the same
  // weeks, twice, through two terms that are supposed to be independent. And a
  // season total cannot answer the only question that matters mid-year, which is
  // what a roster is worth from HERE.
  //
  // ESPN publishes a per-week projection for every player, every week, in
  // advance, and revises it. Josh Jacobs on 2 Sep 2026 reads 0.0 for weeks 1-6,
  // 14.0 in week 7 when he is due back, 0.0 again in week 11 for the bye. That
  // is the injury, the return and the bye, all in the one series — which is why
  // no separate IR handling is needed anywhere downstream. A player who cannot
  // play is worth zero on the weeks he cannot play and his real number after.
  //
  // WHY IT IS SERVER-SIDE. Seventeen mRoster calls is the only way to get it —
  // kona_player_info is asked for weekly splits and returns none. From a browser
  // that is 22 MB, because each response carries every stat line for all 170
  // rostered players and we want six numbers from each. Aggregated here it is
  // about 25 KB, and datacenter-to-ESPN it costs a second.
  // ── Traded players, every week: points and projection, rostered or not ────────
  //   /api/espn?type=playerweeks&seasonId=2026&ids=16800,4870808
  // Response: { season, players: { [id]: { pos, w: { [week]: [pts, proj] } } } }
  // Trade ROI charges the team that traded a man away what he WOULD have scored in
  // its lineup through the end of the season, and once he is a free agent no
  // roster read carries him. ESPN's player card does, in league scoring.
  if (type === 'playerweeks') {
    const ids = String(req.query.ids || '').split(',').map(Number).filter(n => Number.isFinite(n) && n !== 0).slice(0, 120);
    if (!ids.length) return res.status(200).json({ season, players: {} });
    try {
      /* ESPN's player card, once per week: the weekly actuals come with any read (top scoring
         periods), but a week's PROJECTION only on the read made for that week, asked for by its
         stat id, 11 + season + week. The pool (kona_player_info) carries no weekly splits at all. */
      const players = {};
      const last = Math.min(18, Number(req.query.through) || 18);
      const take = (pl, w) => {
        if (pl.id == null) return;
        const row = players[pl.id] || (players[pl.id] = { pos: pl.defaultPositionId ?? null, w: {} });
        (pl.stats || []).forEach(x => {
          if (String(x.seasonId) !== String(season) || x.statSplitTypeId !== 1 || typeof x.appliedTotal !== 'number') return;
          const sw = Number(x.scoringPeriodId); if (!(sw >= 1 && sw <= 18)) return;
          const cell = row.w[sw] || (row.w[sw] = [0, null]);
          if (x.statSourceId === 0) cell[0] = +x.appliedTotal.toFixed(2);
          if (x.statSourceId === 1 && (w == null || sw === w)) cell[1] = +x.appliedTotal.toFixed(2);
        });
      };
      await Promise.all(Array.from({ length: last }, (_, i) => i + 1).map(async w => {
        try {
          const pf = { players: { filterIds: { value: ids },
            filterStatsForTopScoringPeriodIds: { value: 18, additionalValue: [`00${season}`, `11${season}${w}`] } } };
          const pr = await fetch(leagueURL('kona_playercard', { forceLive: true }) + `&scoringPeriodId=${w}`,
            { headers: { ...headers, 'x-fantasy-filter': JSON.stringify(pf) } });
          if (!pr.ok) return;
          (unwrap(await pr.json()).players || []).forEach(e => take(e.player || {}, w));
        } catch {}
      }));
      res.setHeader('Cache-Control', 'public, max-age=300, s-maxage=1800, stale-while-revalidate=1800');
      return res.status(200).json({ season, players });
    } catch (err) { return res.status(500).json({ error: err.message, season, players: {} }); }
  }

  if (type === 'rosterproj') {
    const weekIds = Array.from({ length: 17 }, (_, i) => i + 1);
    try {
      const results = await Promise.all(weekIds.map(async w => {
        try {
          const data = await rosterWeek(w);
          if (!data) return null;
          return { week: w, data };
        } catch { return null; }
      }));
      const teams = {};
      let covered = 0;
      results.forEach(res => {
        if (!res || !res.data) return;
        covered++;
        (res.data.teams || []).forEach(t => {
          const bucket = teams[t.id] || (teams[t.id] = {});
          (t.roster?.entries || []).forEach(e => {
            const pl = e.playerPoolEntry?.player || {};
            const pid = e.playerId;
            if (pid == null) return;
            const row = bucket[pid] || (bucket[pid] = {
              n: pl.fullName || null,
              pos: pl.defaultPositionId ?? 0,
              w: {},
            });
            if (!row.n && pl.fullName) row.n = pl.fullName;
            // statSourceId 1 is the projection; splitTypeId 1 is a single week.
            // Pinned to the week we asked for, because the entry also carries
            // rows for other periods and the season total.
            const st = (pl.stats || []).find(x => x.statSourceId === 1
              && x.statSplitTypeId === 1
              && Number(x.scoringPeriodId) === Number(res.week));
            if (st && typeof st.appliedTotal === 'number') {
              row.w[res.week] = Math.round(st.appliedTotal * 100) / 100;
            }
          });
        });
      });
      if (!covered) return res.status(502).json({ error: 'no weeks returned', season, teams: {} });
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=600, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=300, s-maxage=1800, stale-while-revalidate=1800');
      return res.status(200).json({ season, weeks: covered, teams });
    } catch (err) { return res.status(500).json({ error: err.message, teams: {} }); }
  }

  // ── Season tenure — every week's roster for a season, aggregated ─────────────
  // Response: { season, teams: { [teamId]: { [playerId]: { n, w, s, p } } } }
  //   n = player name, w = weeks rostered, s = weeks started, p = points scored
  //   while on that roster (start or bench).
  // ── Single player's weekly games with GFL matchup context ────────────────────
  //   /api/espn?type=playergames&seasonId=2024&playerId=4243537
  if (type === 'playergames') {
    const pid = parseInt(req.query.playerId, 10);
    if (!pid) return res.status(400).json({ error: 'playerId required' });
    const BENCH_SLOTS = [20, 21, 24];
    const REC = 53, YDS = 42, TD = 43;
    try {
      // schedule for matchup context
      const schedRes = await fetch(leagueURL('mMatchup'), { headers });
      const sched = (unwrap(await schedRes.json()).schedule) || [];
      const weekIds = Array.from({ length: 18 }, (_, i) => i + 1);
      const rosters = await Promise.all(weekIds.map(async w => {
        try {
          const data = await rosterWeek(w);
          if (!data) return null;
          return { week: w, data };
        } catch { return null; }
      }));
      const finalWeek = (() => { for (const rr of rosters) if (rr?.data?.status?.finalScoringPeriod) return rr.data.status.finalScoringPeriod; return 17; })();
      const games = [];
      let name = null;
      rosters.forEach(rr => {
        if (!rr || rr.week > finalWeek) return;
        (rr.data.teams || []).forEach(team => {
          const e = (team.roster?.entries || []).find(x => x.playerId === pid);
          if (!e) return;
          const pl = e.playerPoolEntry?.player || {};
          name = pl.fullName || name;
          const st = (pl.stats || []).find(x => x.statSourceId === 0 && x.scoringPeriodId === rr.week);
          if (!st) return; // bye / didn't play
          const raw = st.stats || {};
          const started = !BENCH_SLOTS.includes(e.lineupSlotId);
          // matchup context
          let opp = null, tp = null, op = null;
          const mu = sched.find(m => m.matchupPeriodId === rr.week && m.home && m.away &&
            (m.home.teamId === team.id || m.away.teamId === team.id));
          if (mu) {
            const home = mu.home.teamId === team.id;
            tp = (home ? mu.home.totalPoints : mu.away.totalPoints) || 0;
            op = (home ? mu.away.totalPoints : mu.home.totalPoints) || 0;
            opp = home ? mu.away.teamId : mu.home.teamId;
          }
          games.push({
            week: rr.week, teamId: team.id, started,
            pts: +(st.appliedTotal ?? 0).toFixed(1),
            rec: raw[REC] || 0, yds: raw[YDS] || 0, td: raw[TD] || 0,
            oppTeamId: opp, teamPts: tp != null ? +tp.toFixed(1) : null, oppPts: op != null ? +op.toFixed(1) : null,
            result: (tp != null && op != null) ? (tp > op ? 'W' : tp < op ? 'L' : 'T') : null,
          });
        });
      });
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=300, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=300, s-maxage=3600, stale-while-revalidate=3600');
      return res.status(200).json({ season, playerId: pid, name, games });
    } catch (err) { return res.status(500).json({ error: err.message, games: [] }); }
  }

  if (type === 'seasontenure') {
    const BENCH_SLOTS = [20, 21, 24];
    const weekIds = Array.from({ length: 18 }, (_, i) => i + 1);
    try {
      const weekResults = await Promise.all(weekIds.map(async w => {
        try {
          const data = await rosterWeek(w);
          if (!data) return null;
          return { week: w, data };
        } catch { return null; }
      }));
      const finalWeek = (() => {
        for (const wr of weekResults) if (wr?.data?.status?.finalScoringPeriod) return wr.data.status.finalScoringPeriod;
        return 17;
      })();
      // The winners' bracket, traced back from the two finalists.
      //
      // ESPN's playoffSeed cannot be trusted in this league — manual matchup
      // edits have put a 7 seed in the bracket while a 6 seed went to the
      // consolation ladder (2025: Lebron's 3rd Leg won the title as the 7
      // seed), and the leagueHistory endpoint does not return playoffTierType.
      // Filtering on the seed silently dropped every game the champion played,
      // so the title team's players got no playoff credit at all. This mirrors
      // buildBracket() in app.js: start from the rank-1 vs rank-2 final and
      // walk backwards, keeping each round's games whose winner is still alive.
      //
      // poWin[wk][teamId]  — team won a bracket game that week
      // poPlay[wk][teamId] — team played a bracket game that week
      // poGP[teamId]       — bracket games the team played all postseason
      //                      (a first-round bye is not a game)
      const poWin = {}, poPlay = {}, poGP = {};
      let byes = {};
      try {
        const sr = await fetch(leagueURL(['mMatchup', 'mTeam', 'mSettings']), { headers });
        if (sr.ok) {
          const sd = unwrap(await sr.json());
          const mpc = sd.settings?.scheduleSettings?.matchupPeriodCount;
          const REG_END = (mpc >= 8 && mpc <= 18) ? mpc : 14; // playoffs start after the regular season
          if (Number(season) >= 2026) byes = playoffByes(sd.schedule, (sd.teams || []).map(t => t.id), REG_END);
          let champ = null, runnerUp = null;
          (sd.teams || []).forEach(t => {
            if (t.rankCalculatedFinal === 1) champ = t.id;
            if (t.rankCalculatedFinal === 2) runnerUp = t.id;
          });
          const played = (sd.schedule || []).filter(m => m.home && m.away
            && ((m.home.totalPoints || 0) > 0 || (m.away.totalPoints || 0) > 0));
          const winnerOf = m => ((m.home.totalPoints || 0) >= (m.away.totalPoints || 0))
            ? m.home.teamId : m.away.teamId;
          const at = w => played.filter(m => m.matchupPeriodId === w);
          if (champ != null && runnerUp != null && played.length) {
            const finalWeek = Math.max(...played.map(m => m.matchupPeriodId || 0));
            const finalGame = at(finalWeek).find(m => {
              const ids = [m.home.teamId, m.away.teamId];
              return ids.includes(champ) && ids.includes(runnerUp);
            });
            if (finalGame) {
              const credit = m => {
                const wk = m.matchupPeriodId;
                (poWin[wk] || (poWin[wk] = {}))[winnerOf(m)] = true;
                const pp = poPlay[wk] || (poPlay[wk] = {});
                [m.home.teamId, m.away.teamId].forEach(id => {
                  pp[id] = true;
                  poGP[id] = (poGP[id] || 0) + 1;
                });
              };
              credit(finalGame);
              let alive = new Set([champ, runnerUp]);
              let w = finalWeek - 1, guard = 0;
              while (w > REG_END && guard++ < 4) {
                const games = at(w).filter(m => alive.has(winnerOf(m)));
                if (!games.length) break;
                games.forEach(credit);
                alive = new Set(games.flatMap(m => [m.home.teamId, m.away.teamId]));
                w--;
              }
            }
          }
        }
      } catch {}
      const teams = {};
      weekResults.forEach(wr => {
        if (!wr || wr.week > finalWeek) return;
        (wr.data.teams || []).forEach(team => {
          const bucket = teams[team.id] || (teams[team.id] = {});
          if (byes[wr.week] && byes[wr.week].has(team.id)) return;   // a playoff bye: no game, so no starts and no points
          (team.roster?.entries || []).forEach(e => {
            const pid = e.playerId;
            if (pid == null) return;
            const stats = e.playerPoolEntry?.player?.stats || [];
            const wk = stats.find(s => s.statSourceId === 0 && s.scoringPeriodId === wr.week);
            const pts = wk?.appliedTotal ?? 0;
            // Byes, games not yet kicked off, the IR slot and (2026 on) a
            // projection of 0 don't count toward tenure -- see tenureAvailable.
            const available = tenureAvailable(e, wr.week, Number(season) >= 2026);
            const rec = bucket[pid] || (bucket[pid] = { n: null, pos: null, w: 0, s: 0, p: 0, sp: 0, pw: 0, pg: 0 });
            rec.n = e.playerPoolEntry?.player?.fullName || rec.n;
            if (rec.pos == null) rec.pos = e.playerPoolEntry?.player?.defaultPositionId ?? null;
            rec.p += pts;
            if (available) {
              rec.w++;
              if (!BENCH_SLOTS.includes(e.lineupSlotId)) {
                rec.s++; rec.sp += pts;
                if (poWin[wr.week] && poWin[wr.week][team.id]) rec.pw++;   // started a bracket win
                if (poPlay[wr.week] && poPlay[wr.week][team.id]) rec.pg++; // started a bracket game
              }
            }
          });
        });
      });
      // Past seasons never change — cache hard. The current season is roster
      // weeks being added as games kick off, and the Player Data tab asks for
      // it again every five minutes: five here too, not an hour.
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=300, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=60, s-maxage=300, stale-while-revalidate=120');
      return res.status(200).json({ season, teams, poGP });
    } catch (err) { return res.status(500).json({ error: err.message, teams: {} }); }
  }

  // ── Top started scorer per team per week (for matchup-history game logs) ────────
  if (type === 'topscorers') {
    const BENCH_SLOTS = [20, 21, 24];
    const weekIds = Array.from({ length: 18 }, (_, i) => i + 1);
    try {
      const weekResults = await Promise.all(weekIds.map(async w => {
        try {
          const data = await rosterWeek(w);
          if (!data) return null;
          return { week: w, data };
        } catch { return null; }
      }));
      const teams = {};
      weekResults.forEach(wr => {
        if (!wr) return;
        (wr.data.teams || []).forEach(team => {
          let best = null;
          (team.roster?.entries || []).forEach(e => {
            if (BENCH_SLOTS.includes(e.lineupSlotId)) return; // starters only
            const stats = e.playerPoolEntry?.player?.stats || [];
            const wk = stats.find(s => s.statSourceId === 0 && s.scoringPeriodId === wr.week);
            const pts = wk?.appliedTotal;
            if (pts == null) return;
            if (!best || pts > best.pts) best = { pid: e.playerId, n: e.playerPoolEntry?.player?.fullName || ('#' + e.playerId), pts: Math.round(pts * 10) / 10 };
          });
          if (best) (teams[team.id] || (teams[team.id] = {}))[wr.week] = best;
        });
      });
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=300, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=300, s-maxage=3600, stale-while-revalidate=3600');
      return res.status(200).json({ season, teams });
    } catch (err) { return res.status(500).json({ error: err.message, teams: {} }); }
  }

  // ── Weekly starting lineups (who scored against whom) ───────────────────────
  // Per week, per team: the players that were actually in the lineup and what
  // they scored. The client pairs these with the schedule to work out which
  // players have done the most damage to a given franchise.
  if (type === 'lineups') {
    const BENCH = [20, 21, 24];
    const weekIds = Array.from({ length: 18 }, (_, i) => i + 1);
    try {
      const weekResults = await Promise.all(weekIds.map(async w => {
        try {
          const data = await rosterWeek(w);
          if (!data) return null;
          return { week: w, data };
        } catch { return null; }
      }));
      const weeks = {}, names = {};
      weekResults.forEach(wr => {
        if (!wr) return;
        (wr.data.teams || []).forEach(team => {
          const arr = [];
          (team.roster?.entries || []).forEach(e => {
            if (BENCH.includes(e.lineupSlotId)) return;         // starters only
            const pl = e.playerPoolEntry?.player || {};
            const wk = (pl.stats || []).find(x => x.statSourceId === 0 && x.scoringPeriodId === wr.week);
            if (!wk) return;                                     // bye / never played
            names[e.playerId] = pl.fullName || ('#' + e.playerId);
            arr.push([e.playerId, Math.round((wk.appliedTotal || 0) * 10) / 10]);
          });
          if (arr.length) (weeks[wr.week] || (weeks[wr.week] = {}))[team.id] = arr;
        });
      });
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=300, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=300, s-maxage=3600, stale-while-revalidate=3600');
      return res.status(200).json({ season, weeks, names });
    } catch (err) { return res.status(500).json({ error: err.message, weeks: {}, names: {} }); }
  }

  // ── Lineup IQ: correct sit/start decisions + points left on the bench ────────
  // For every regular-season week we rebuild that team's optimal lineup from the
  // players it actually rostered, using the same slot template it started that
  // week (RB/WR/TE are all FLEX-eligible). A started slot only counts as a
  // "decision" when the roster held at least one other player eligible for it —
  // one kicker on the roster is not a choice. The slot is correct when the
  // player started is part of the optimal lineup. Byes, IR and players who
  // never took the field are ignored on both sides.
  if (type === 'lineupiq') {
    const BENCH = [20, 21, 24];                       // bench / IR / taxi
    const IR_SLOT = 21;
    // lineupSlotId -> eligible defaultPositionId list
    const SLOT_POS = {
      0:[1], 1:[1], 2:[2], 3:[2,3], 4:[3], 5:[3,4], 6:[4], 7:[1,2,3,4],
      16:[16], 17:[5], 23:[2,3,4],
    };
    const OUT = ['OUT','INJURY_RESERVE','IR','SUSPENSION','PUP','NON_FOOTBALL_INJURY','DOUBTFUL'];
    /* ── 2026 ON: THE LEAGUE'S RULES FOR A LINEUP CALL ─────────────────────────
       The rules below this were wrong about three things. Who could play came
       off the injury report, and a past week's roster snapshot carries TODAY's
       report -- so a man hurt now was 'out' for every week he had played. A
       call was any starting spot anybody else on the roster could fill,
       another starter or a man who never suited up included, so a team
       starting its only two backs banked two right calls for having no choice:
       KW's 29 of 36 was 16 of 23. And it read the week being played, where a
       Sunday starter whose game had not kicked off yet counted as wrong.

         available   projected above 0 that week -- projected 0 is out (every
                     one of them this season scored 0) -- and not on IR
         weeks       finished only: every week before the current one
         lineup      the league's own, so an empty starting spot is a call
         a call      a bench player who could have filled a starting spot,
                     graded by the best lineup (user 12-18; see liqWeek)
         a tie       always right: the best lineup prefers the man started

       Missed points are the best lineup minus the one set, as before.
       Seasons before 2026 keep the old rules and their archived numbers. */
    const rules26 = Number(season) >= 2026;
    try {
      // regular-season length (playoffs start right after it)
      // ESPN's matchupPeriodCount is the number of REGULAR-season matchup
      // periods (playoff weeks come after it), so it is the regular-season end.
      let regEnd = 14, regSource = 'default', regDbg = {}, current = 0, template = null;
      try {
        const sr = await fetch(leagueURL(['mSettings'], { forceLive: true }), { headers });
        if (sr.ok) {
          const sd = unwrap(await sr.json());
          const ss = sd.settings?.scheduleSettings || {};
          current = Number(sd.scoringPeriodId) || 0;
          const lc = sd.settings?.rosterSettings?.lineupSlotCounts || null;
          if (lc) template = Object.entries(lc).filter(([k, v]) => v > 0 && !BENCH.includes(Number(k)))
            .flatMap(([k, v]) => Array(v).fill(Number(k)));
          regDbg = { matchupPeriodCount: ss.matchupPeriodCount, playoffTeamCount: ss.playoffTeamCount,
                     playoffMatchupPeriodLength: ss.playoffMatchupPeriodLength,
                     finalScoringPeriod: sd.status?.finalScoringPeriod,
                     periods: (ss.matchupPeriods ? Object.keys(ss.matchupPeriods).length : null) };
          const n = ss.matchupPeriodCount;
          if (n >= 8 && n <= 18) { regEnd = n; regSource = 'settings'; }
        }
      } catch {}
      if (rules26 && (!current || !template)) throw new Error('league settings unavailable');
      const lastWeek = rules26 ? Math.min(regEnd, current - 1) : regEnd;
      const weekIds = Array.from({ length: Math.max(0, lastWeek) }, (_, i) => i + 1);
      const weekResults = await Promise.all(weekIds.map(async w => {
        try {
          const data = await rosterWeek(w);
          if (!data) return null;
          return { week: w, data };
        } catch { return null; }
      }));
      const teams = {};
      const dbgTeam = req.query.debugTeam ? Number(req.query.debugTeam) : null;
      const detail = [];
      /* ?calls=<teamId>: that team's every call, week by week, for the Lineup IQ
         card. Asked for only when a team is picked, so the reply everyone loads
         stays the size it was. */
      const callsTeam = rules26 && req.query.calls ? Number(req.query.calls) : null;
      const callWeeks = [], callNames = {};
      /* what a miss costs, and the spots nobody could score in (see liqWeek). The
         kickoffs and matchups are read only for a week where a team had such a
         spot: two ESPN calls a week like that, held with the answer. */
      let liqOpts = () => ({}), liqShort = false, curves = null;
      if (rules26) {
        const good = weekResults.filter(Boolean);
        curves = liqCurves(good, SLOT_POS, template);
        let k0 = null;   /* one curve for all, only for a spot without its own */
        const chance = (alt, me, sl) => { const k = curves[sl] || (k0 ??= liqCurve(good)); return 1 / (1 + Math.exp(-k * (alt - me))); };
        const projOf = (e, w) => { const p = (e.playerPoolEntry?.player?.stats || []).find(s => s.statSourceId === 1 && s.scoringPeriodId === w); return p ? Number(p.appliedTotal) || 0 : 0; };
        const on = t => (t.roster?.entries || []).filter(e => !BENCH.includes(e.lineupSlotId));
        const holes = good.filter(wr => (wr.data.teams || []).some(t => { const st = on(t);
          return (t.roster?.entries || []).length && (st.length < template.length || st.some(e => !(projOf(e, wr.week) > 0))); })).map(wr => wr.week);
        const kick = {}, opp = {};
        if (holes.length) try {
          const mr = await fetch(leagueURL(['mMatchupScore'], { forceLive: true }), { headers });
          if (!mr.ok) throw new Error('matchups ' + mr.status);
          (unwrap(await mr.json()).schedule || []).forEach(m => { if (m.home && m.away) {
            const o = opp[m.matchupPeriodId] || (opp[m.matchupPeriodId] = {}); o[m.home.teamId] = m.away.teamId; o[m.away.teamId] = m.home.teamId; } });
          await Promise.all(holes.map(async w => {
            const r = await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard' + `?seasontype=2&week=${w}&dates=${season}`,
              { headers: { 'User-Agent': 'gfl-dashboard', Accept: 'application/json' } });
            if (!r.ok) throw new Error('kickoffs ' + r.status);
            const by = {}; ((await r.json()).events || []).forEach(ev => ((ev.competitions || [])[0]?.competitors || []).forEach(c => { by[Number(c.team?.id)] = Date.parse(ev.date) || 0; }));
            kick[w] = by;
          }));
        } catch { liqShort = true; }
        const ptsOf = (e, w) => { const a = (e.playerPoolEntry?.player?.stats || []).find(s => s.statSourceId === 0 && s.scoringPeriodId === w); return a ? Number(a.appliedTotal) || 0 : 0; };
        liqOpts = (wr, team) => { const him = (wr.data.teams || []).find(t => t.id === (opp[wr.week] || {})[team.id]);
          return { chance, curves, late: (LIQ_LATE[Number(season)] || {})[wr.week] || null, kick: kick[wr.week] || null,
            opp: him && kick[wr.week] ? on(him).map(e => ({ pro: e.playerPoolEntry?.player?.proTeamId, pts: ptsOf(e, wr.week) })) : null }; };
      }
      weekResults.forEach(wr => {
        if (!wr) return;
        (wr.data.teams || []).forEach(team => {
          const entries = team.roster?.entries || [];
          if (!entries.length) return;
          if (rules26) {
            const r = liqWeek(entries, wr.week, template, callsTeam === team.id, liqOpts(wr, team));
            const b = teams[team.id] || (teams[team.id] = { weeks: 0, decisions: 0, correct: 0, missed: 0, projMissed: 0, gaps: [], gone: [], two: [] });
            b.weeks++; b.decisions += r.decisions; b.correct += r.correct; b.missed += r.missed;
            b.projMissed += r.projMissed; b.gaps.push(...r.gaps); b.gone.push(...r.gone); b.two.push(...r.two);
            if (dbgTeam === team.id) detail.push({ week: wr.week, ...r });
            if (r.calls) {
              callWeeks.push({ w: wr.week, opt: r.opt, act: r.act, missed: r.missed, calls: r.calls, lineup: r.lineup });
              const want = new Set([...r.calls.flatMap(c => [c.s && c.s[0], c.b && c.b[0]]), ...r.lineup.flatMap(l => [l[1] && l[1][0], l[2] && l[2][0]])].filter(x => x != null));
              entries.forEach(en => { if (want.has(en.playerId)) callNames[en.playerId] = en.playerPoolEntry?.player?.fullName || ''; });
            }
            return;
          }
          const pool = [];        // everyone who could legally have been started
          const starters = [];    // { slot, player }
          entries.forEach(e => {
            const pl = e.playerPoolEntry?.player || {};
            const wk = (pl.stats || []).find(x => x.statSourceId === 0 && x.scoringPeriodId === wr.week);
            const played = !!wk;                              // no line => bye / never active
            const st = String(e.injuryStatus || pl.injuryStatus || '').toUpperCase();
            const usable = played && e.lineupSlotId !== IR_SLOT && !OUT.includes(st);
            const p = { pid: e.playerId, pos: pl.defaultPositionId ?? null, pts: wk?.appliedTotal ?? 0, usable };
            if (!BENCH.includes(e.lineupSlotId)) starters.push({ slot: e.lineupSlotId, p });
            if (usable) pool.push(p);
          });
          if (!starters.length) return;
          // slot template = exactly what they started, hardest slots filled first
          const slots = starters.map(s => s.slot)
            .sort((a, b) => (SLOT_POS[a]?.length || 9) - (SLOT_POS[b]?.length || 9));
          const remaining = pool.slice().sort((a, b) => b.pts - a.pts);
          const taken = new Set();
          const optimal = new Set();
          let optPts = 0;
          slots.forEach(slot => {
            const ok = SLOT_POS[slot];
            const pick = remaining.find(p => !taken.has(p.pid) && (!ok || ok.includes(p.pos)));
            if (!pick) return;
            taken.add(pick.pid); optimal.add(pick.pid); optPts += pick.pts;
          });
          let actPts = 0, decisions = 0, correct = 0;
          starters.forEach(({ slot, p }) => {
            actPts += p.pts;
            const ok = SLOT_POS[slot];
            // was there any other eligible body on the roster for this slot?
            const alt = pool.some(x => x.pid !== p.pid && (!ok || ok.includes(x.pos)));
            if (!alt) return;
            decisions++;
            if (optimal.has(p.pid)) correct++;
          });
          if (dbgTeam === team.id) {
            const nm = {};
            entries.forEach(e => { nm[e.playerId] = (e.playerPoolEntry?.player?.fullName || '#' + e.playerId); });
            detail.push({
              week: wr.week, actPts: Math.round(actPts * 10) / 10, optPts: Math.round(optPts * 10) / 10,
              decisions, correct,
              started: starters.map(({ slot, p }) => ({ slot, pos: p.pos, n: nm[p.pid], pts: p.pts, inOpt: optimal.has(p.pid) })),
              bench: entries.filter(e => BENCH.includes(e.lineupSlotId)).map(e => {
                const pl = e.playerPoolEntry?.player || {};
                const wk = (pl.stats || []).find(x => x.statSourceId === 0 && x.scoringPeriodId === wr.week);
                return { n: pl.fullName, pos: pl.defaultPositionId, slot: e.lineupSlotId, pts: wk?.appliedTotal ?? null,
                         inj: e.injuryStatus || null, inOpt: optimal.has(e.playerId) };
              }),
            });
          }
          const bucket = teams[team.id] || (teams[team.id] = { weeks: 0, decisions: 0, correct: 0, missed: 0 });
          bucket.weeks++;
          bucket.decisions += decisions;
          bucket.correct += correct;
          bucket.missed += Math.max(optPts - actPts, 0);
        });
      });
      const line = curves ? liqLine(teams, callWeeks, curves) : null;
      Object.values(teams).forEach(t => { t.missed = Math.round(t.missed * 10) / 10;
        if (t.projMissed != null) t.projMissed = Math.round(t.projMissed * 10) / 10; });
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=300, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=300, s-maxage=3600, stale-while-revalidate=3600');
      /* the kickoffs would not load, so a spot left open on a won matchup may be charged: do not keep that answer */
      if (liqShort) res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=60');
      if (callsTeam != null) {
        callWeeks.sort((a, b) => a.w - b.w);
        return res.status(200).json({ season, team: callsTeam, weeks: callWeeks, names: callNames });
      }
      return res.status(200).json({ season, regEnd, regSource, regDbg, teams, ...(line ? { line } : {}), ...(dbgTeam != null ? { detail } : {}) });
    } catch (err) { return res.status(500).json({ error: err.message, teams: {} }); }
  }

  // ── Draft results ─────────────────────────────────────────────────────────────
  if (type === 'draft') {
    try {
      const r = await fetch(leagueURL('mDraftDetail', { forceLive: true }), { headers });
      const data = unwrap(await r.json());
      const picks = (data.draftDetail?.picks || []).map(p => ({
        playerId: p.playerId,
        overall: p.overallPickNumber,
        round: p.roundId,
        roundPick: p.roundPickNumber,
        teamId: p.teamId,
        keeper: !!p.keeper,
      }));
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=300, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=300, s-maxage=86400, stale-while-revalidate=3600');
      return res.status(200).json({ season, picks });
    } catch (err) { return res.status(500).json({ error: err.message, picks: [] }); }
  }

  // ── Season-total player stats (league scoring) — for draft steals/busts ──────
  if (type === 'seasonstats') {
    try {
      const baseUrl = leagueURL('kona_player_info', { forceLive: true }) + '&scoringPeriodId=0';
      const filters = [
        { players: { limit: 600, sortAppliedStatTotal: { sortAsc: false, sortPriority: 1 },
                     filterStatsForSplitTypeIds: { value: [0] } } },
        { players: { limit: 600, sortAppliedStatTotal: { sortAsc: false, sortPriority: 1 } } },
        { players: { limit: 600, sortPercOwned: { sortAsc: false, sortPriority: 1 } } },
      ];
      let data = {};
      const diag = [];
      for (const f of filters) {
        const r = await fetch(baseUrl, { headers: { ...headers, 'x-fantasy-filter': JSON.stringify(f) } });
        if (!r.ok) { diag.push({ status: r.status }); continue; }
        data = unwrap(await r.json());
        diag.push({ status: 200, players: (data.players || []).length });
        if ((data.players || []).length) break;
      }
      res.setHeader('x-diag', JSON.stringify(diag));
      const players = (data.players || []).map(e => {
        const pl = e.player || {};
        const tot = (pl.stats || []).find(st => st.statSourceId === 0 && st.statSplitTypeId === 0 && String(st.seasonId) === String(season));
        return {
          id: pl.id,
          n: pl.fullName || null,
          pos: pl.defaultPositionId ?? null,
          pts: tot?.appliedTotal ?? e.appliedStatTotal ?? 0,
        };
      }).filter(p => p.id != null);
      players.sort((a, b) => b.pts - a.pts);
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=300, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=300, s-maxage=3600, stale-while-revalidate=3600');
      return res.status(200).json({ season, count: players.length, players });
    } catch (err) { return res.status(500).json({ error: err.message, players: [] }); }
  }

  // ── WAIVER ROI'S REPLACEMENT LINES ───────────────────────────────────────────
  //   /api/espn?type=repl&seasonId=2026
  //   { season, current, ranks, weeks: { [week]: { QB, RB, WR, TE, K, DST } } }
  //
  // From 2026 a waiver pickup is scored, every week he is started, against what
  // a replacement player at his position scored that week -- and the league
  // drew that line by rank: the 18th-best QB, 24th RB, 36th WR, 18th TE, 12th K
  // and 12th D/ST, across every player in the NFL, in this league's scoring.
  // One player-card call per position carries every week of the season, read
  // deep enough by ownership that the Nth-best in any week is among them; the
  // ranking is replLinesFrom, below the handler.
  //
  // Only FINISHED weeks -- every week before ESPN's current scoring period. A
  // line half a Sunday old is not a line, and a week with any position missing
  // is left out whole rather than scored against part of a ruler.
  if (type === 'repl') {
    const RANKS = { QB: 18, RB: 24, WR: 36, TE: 18, K: 12, DST: 12 };
    /* key, lineup slot, ESPN position, how many to read */
    const POS = [['QB', 0, 1, 100], ['RB', 2, 2, 200], ['WR', 4, 3, 300], ['TE', 6, 4, 150], ['K', 17, 5, 60], ['DST', 16, 16, 40]];
    try {
      const sr = await fetch(leagueURL('mStatus', { forceLive: true }), { headers });
      if (!sr.ok) throw new Error(`status ${sr.status}`);
      const current = Number(unwrap(await sr.json()).scoringPeriodId) || 0;
      const weeks = {};
      await Promise.all(POS.map(async ([k, slot, posId, limit]) => {
        const f = { players: { filterSlotIds: { value: [slot] }, limit, sortPercOwned: { sortAsc: false, sortPriority: 1 },
          filterStatsForTopScoringPeriodIds: { value: 18, additionalValue: [`00${season}`] } } };
        const r = await fetch(leagueURL('kona_playercard', { forceLive: true }),
          { headers: { ...headers, 'x-fantasy-filter': JSON.stringify(f) } });
        if (!r.ok) throw new Error(`${k} ${r.status}`);
        const lines = replLinesFrom(unwrap(await r.json()).players || [], posId, RANKS[k], season);
        Object.keys(lines).forEach(w => { if (Number(w) < current) (weeks[w] || (weeks[w] = {}))[k] = lines[w]; });
      }));
      Object.keys(weeks).forEach(w => { if (Object.keys(RANKS).some(k => weeks[w][k] == null)) delete weeks[w]; });
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=3600, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=600, s-maxage=3600, stale-while-revalidate=3600');
      return res.status(200).json({ season, current, ranks: RANKS, weeks });
    } catch (err) { return res.status(500).json({ error: err.message, weeks: {} }); }
  }

  // ── Season trades — reconstructed from weekly rosters ────────────────────────
  // ESPN purges the transaction log after a season ends, but weekly rosters
  // survive. A trade = players moving BOTH directions between the same two teams
  // within a ±1 week window (covers trades whose sides landed on different weeks).
  // Each traded player's value = points scored from the week AFTER the trade on.
  if (type === 'seasontrades') {
    const weekIds = Array.from({ length: 18 }, (_, i) => i + 1);
    try {
      const weekResults = await Promise.all(weekIds.map(async w => {
        try {
          const data = await rosterWeek(w);
          if (!data) return null;
          return { week: w, data };
        } catch { return null; }
      }));
      const finalWeek = (() => {
        for (const wr of weekResults) if (wr?.data?.status?.finalScoringPeriod) return wr.data.status.finalScoringPeriod;
        return 17;
      })();
      // week -> pid -> { team, pts, n }
      const wk = {};
      const name = {};
      // ── A TRADE IS A FACT ABOUT THE PAST, SO IT CANNOT BE READ OFF TODAY ──
      // Every roster entry carries how it was acquired and when, and a trade
      // stamps one acquisitionDate on every player in it -- which is what groups
      // them back into a deal further down. That was read off the CURRENT roster
      // only, and a current roster holds nobody who has since left it.
      //
      // So a player traded IN during week 1 and away again in week 4 silently
      // dropped out of the week 1 trade: Davante Adams went to the Mulligans in
      // the opening deal and was traded on in week 4, and the week 1 card lost
      // him -- 108.2 points became 42.4 and the bar above it changed its mind
      // about who won a trade that had already happened. A whole deal can go the
      // same way if every player in it has since moved on, which is what
      // happened to a week 3 swap of two defences.
      //
      // The weekly snapshots already being fetched know better. He is on the
      // Mulligans week 1, 2 and 3 rosters carrying the same acquisitionDate,
      // so the deal is recoverable from any week he is still there. Keyed on
      // date+player and kept at the EARLIEST week seen, because that is the
      // roster that received him and the one the week is counted from.
      const acq = {};
      const takeAcq = (e, teamId, week) => {
        if (!/TRADE/i.test(String(e.acquisitionType || ''))) return;
        const when = Number(e.acquisitionDate) || 0;
        const pid = e.playerId;
        if (!when || pid == null) return;
        const k = `${when}|${pid}`;
        if (acq[k] && acq[k].week <= week) return;
        acq[k] = { pid, to: teamId, week, when,
          n: e.playerPoolEntry?.player?.fullName || acq[k]?.n || `#${pid}` };
      };
      weekResults.forEach(wr => {
        if (!wr || wr.week > finalWeek) return;
        const map = wk[wr.week] = {};
        (wr.data.teams || []).forEach(team => {
          (team.roster?.entries || []).forEach(e => {
            const pid = e.playerId; if (pid == null) return;
            const stats = e.playerPoolEntry?.player?.stats || [];
            const st = stats.find(x => x.statSourceId === 0 && x.scoringPeriodId === wr.week);
            map[pid] = { team: team.id, pts: st?.appliedTotal ?? 0, slot: e.lineupSlotId,
              pro: Number(st?.proTeamId ?? e.playerPoolEntry?.player?.proTeamId) || 0 };
            if (e.playerPoolEntry?.player?.fullName) name[pid] = e.playerPoolEntry.player.fullName;
            takeAcq(e, team.id, wr.week);
          });
        });
      });
      const weeks = Object.keys(wk).map(Number).sort((a, b) => a - b);
      const ptsFrom = (pid, from) => weeks.filter(w => w >= from).reduce((t, w) => t + (wk[w]?.[pid]?.pts || 0), 0);

      /* ── THE SEASON BEING PLAYED: ESPN'S OWN RECORD OF EACH TRADE, AND ONLY THAT ──
         Everything further down this handler REBUILDS trades -- from week-to-week
         roster changes, from acquisition stamps -- because for a finished season
         ESPN has deleted its trade log and a rebuild is all there is. For the
         season being played that was never true, and guessing anyway is how a
         pair of crossing waiver claims became a 'trade' and how a deal agreed and
         upheld in week 5 came out as a week 1 or a week 6 trade.

         ESPN files every trade twice in the league's activity feed: when both
         managers ACCEPT it (messages 224-226, its FAAB as 284) and again when it
         is UPHELD and PROCESSED and the players actually move (244-246, its FAAB
         as 290). A vetoed trade never gets the second one. So a trade here is a
         processed entry, exactly as ESPN wrote it: the players and the money from
         its messages, the time it was agreed from the matching accept, and the
         time it was upheld from its own. Nothing about it is inferred.

           week       the NFL week it was upheld in, off ESPN's own NFL calendar
                      (Wednesday to Tuesday): a deal upheld the Tuesday morning
                      after week 5's football is a week 5 trade
           from       per player, the first week his points count for the side
                      that got him: that week if the trade went through before
                      HIS OWN game kicked off (or he started for them in it);
                      else the week after. (It was the week's FIRST kickoff,
                      Thursday night -- so a deal done on the Sunday morning,
                      with his game still to come, lost the week: Flournoy,
                      Allen, Jonah Coleman and Tre' Harris, user 11-24.)

         The archiver freezes each one the hour it appears (scripts/archive-
         trades.mjs --capture), and after that only the points move. */
      if (!isHistory) {
        const nflHdr = { headers: { 'User-Agent': 'gfl-dashboard', Accept: 'application/json' } };
        const board = async w => {
          try {
            const r = await fetch('https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard'
              + `?seasontype=2&week=${w}&dates=${season}`, nflHdr);
            return r.ok ? await r.json() : null;
          } catch { return null; }
        };
        const b1 = await board(1);
        const cal = ((((b1 && b1.leagues) || [])[0] || {}).calendar || [])
          .find(c => /regular/i.test(String(c.label || ''))) || { entries: [] };
        const weeksCal = (cal.entries || []).map(e => ({ w: Number(e.value) || 0,
          start: Date.parse(e.startDate) || 0, end: Date.parse(e.endDate) || 0 })).filter(e => e.w && e.start);
        const weekOf = t => {
          if (!weeksCal.length || !t) return null;
          if (t < weeksCal[0].start) return weeksCal[0].w;            // agreed before the season
          const e = weeksCal.find(c => t >= c.start && t <= c.end);
          return e ? e.w : weeksCal[weeksCal.length - 1].w;
        };
        const kickCache = {}, boardCache = {};
        const boardOf = w => boardCache[w] || (boardCache[w] = board(w));
        /* when this NFL team's game that week kicked off; null on a bye or unknown */
        const teamKick = async (w, pro) => {
          if (!pro) return undefined;
          const d = await boardOf(w);
          const ev = ((d && d.events) || []).find(e => ((((e.competitions || [])[0] || {}).competitors) || [])
            .some(c => String(c.team && c.team.id) === String(pro)));
          return ev ? (Date.parse(ev.date) || null) : null;
        };
        const firstKick = async w => {
          if (w in kickCache) return kickCache[w];
          const d = await boardOf(w);
          const ks = ((d && d.events) || []).map(e => Date.parse(e.date) || 0).filter(Boolean);
          return (kickCache[w] = ks.length ? Math.min(...ks) : null);
        };
        const BENCH = new Set([20, 21, 24]);
        const startedFor = (pid, tid, w) => { const e = wk[w]?.[pid]; return !!e && e.team === tid && !BENCH.has(Number(e.slot)); };
        let feed = null;
        try {
          const topicsFilter = { topics: { filterType:{ value:['ACTIVITY_TRANSACTIONS'] }, limit:1000,
            limitPerMessageSet:{ value:1000 }, offset:0, sortMessageDate:{ sortPriority:1, sortAsc:false } } };
          const cr = await fetch(`${BASE}/seasons/${season}/segments/0/leagues/${leagueId}`
            + '/communication/?view=kona_league_communication',
            { headers: { ...headers, 'x-fantasy-filter': JSON.stringify(topicsFilter) } });
          if (cr.ok) { const cd = unwrap(await cr.json()); if (Array.isArray(cd.topics)) feed = cd.topics; }
        } catch {}
        if (!feed) {
          /* nothing to go on is said plainly -- the app keeps what the archive holds */
          res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
          return res.status(200).json({ season, count: 0, trades: [], source: 'unavailable' });
        }
        const ACCEPTED = new Set([224, 225, 226]), DONE = new Set([244, 245, 246]);
        const told = feed.map(tp => {
          const ms = tp.messages || [];
          const moves = set => ms.filter(m => set.has(m.messageTypeId) && m.targetId != null
              && Number(m.from) > 0 && Number(m.to) > 0)
            .map(m => ({ pid: Number(m.targetId), from: Number(m.from), to: Number(m.to) }));
          const money = id => ms.filter(m => m.messageTypeId === id && Number(m.from) > 0 && Number(m.to) > 0)
            .map(m => ({ from: Number(m.from), to: Number(m.to), amount: Number(m.targetId) || 0 }));
          const date = Math.max(Number(tp.date) || 0, ...ms.map(m => Number(m.date) || 0));
          return { id: String(tp.id || ''), date, done: moves(DONE), agreed: moves(ACCEPTED),
            faabDone: money(290), faabAgreed: money(284) };
        });
        /* ── A PLAYER'S POINTS DO NOT STOP WHEN NO ROSTER HOLDS HIM ──────────
           ptsFrom reads the weekly rosters, and a roster only holds rostered
           players. So a man let go after a trade stopped scoring for it the day
           he was dropped: Keon Coleman came to BFT in the week 5 deal, went
           back on waivers, and the 15.9 he put up in week 6 never reached the
           card -- it sat at 0.0 while the week went by.

           ESPN's player card carries every week a player played, wherever he
           was, in league scoring. One call for every player in every trade,
           and it answers only the weeks no roster holds him; a rostered week
           still comes off the roster, which is the same number. If the call
           fails, the rosters alone are what there was before. */
        const card = {}, cardPro = {};
        const tradedIds = [...new Set(told.flatMap(t => t.done.map(m => m.pid)))];
        if (tradedIds.length) try {
          const pf = { players: { filterIds: { value: tradedIds },
            filterStatsForTopScoringPeriodIds: { value: 18, additionalValue: [`00${season}`] } } };
          const pr = await fetch(leagueURL('kona_playercard', { forceLive: true }),
            { headers: { ...headers, 'x-fantasy-filter': JSON.stringify(pf) } });
          if (pr.ok) (unwrap(await pr.json()).players || []).forEach(e => {
            const pl = e.player || {}; if (pl.id == null) return;
            if (pl.fullName && !name[pl.id]) name[pl.id] = pl.fullName;
            const m = card[pl.id] = {};
            const pm = cardPro[pl.id] = { cur: Number(pl.proTeamId) || 0 };
            (pl.stats || []).forEach(st => {
              if (st.statSourceId === 0 && st.statSplitTypeId === 1 && String(st.seasonId) === String(season)) {
                m[st.scoringPeriodId] = st.appliedTotal ?? 0;
                if (Number(st.proTeamId) > 0) pm[st.scoringPeriodId] = Number(st.proTeamId);
              }
            });
          });
        } catch {}
        const ptsSince = (pid, from) => weeks.filter(w => w >= from).reduce((t, w) => t + (wk[w]?.[pid] ? (wk[w][pid].pts || 0) : (card[pid]?.[w] || 0)), 0);
        const keyOf = mv => [...new Set(mv.flatMap(m => [m.from, m.to]))].sort((a, b) => a - b).join('-')
          + '|' + mv.map(m => m.pid).sort((a, b) => a - b).join(',');
        const out = [];
        for (const t of told.filter(x => x.done.length)) {
          const teamIds = [...new Set(t.done.flatMap(m => [m.from, m.to]))].sort((a, b) => a - b);
          if (teamIds.length !== 2) continue;
          const k = keyOf(t.done);
          const acc = told.filter(x => x.agreed.length && keyOf(x.agreed) === k && x.date <= t.date)
            .sort((a, b) => b.date - a.date)[0] || null;
          const agreedAt = acc ? acc.date : t.date, upheldAt = t.date;
          const week = weekOf(upheldAt) || 1;
          const kick = await firstKick(week);
          const before = kick != null && upheldAt < kick;
          /* a D/ST's NFL team is in its id (-16000 - team); anyone else's off the roster
             that week, else his player card */
          const proOf = pid => pid < 0 ? (-pid - 16000)
            : (wk[week]?.[pid]?.pro || cardPro[pid]?.[week] || cardPro[pid]?.cur || 0);
          const kicks = {};
          for (const m of t.done) kicks[m.pid] = await teamKick(week, proOf(m.pid));
          const teams = teamIds.map(tid => {
            const players = t.done.filter(m => m.to === tid).map(m => {
              const k = kicks[m.pid];
              /* his own kickoff when it is known (null = a bye: nothing to count that week);
                 the old week-wide test only when his team could not be found */
              const inWeek = k === undefined ? (before || startedFor(m.pid, tid, week))
                : (startedFor(m.pid, tid, week) || (k != null && upheldAt < k));
              const from = inWeek ? week : week + 1;
              return { pid: m.pid, n: name[m.pid] || `#${m.pid}`, pts: +ptsSince(m.pid, from).toFixed(1), from };
            }).sort((a, b) => b.pts - a.pts);
            return { teamId: tid, players, total: +players.reduce((n, p) => n + p.pts, 0).toFixed(1) };
          });
          const faab = t.faabDone.length ? t.faabDone : (acc ? acc.faabAgreed : []);
          const row = { week, teams, at: upheldAt, date: upheldAt, agreedAt, upheldAt, espnId: t.id };
          if (faab.length) row.faab = faab;
          out.push(row);
        }
        out.sort((a, b) => a.upheldAt - b.upheldAt);
        res.setHeader('Cache-Control', 'public, max-age=120, s-maxage=600, stale-while-revalidate=600');
        return res.status(200).json({ season, count: out.length, trades: out, source: 'espn-feed' });
      }

      // Prefer the REAL transaction log when ESPN still has it (live seasons) or
      // when it's been archived — that's authoritative & complete. Reconstruction
      // from rosters is the fallback for seasons ESPN has purged.
      let realTrades = null;
      try {
        const liveBase = `${BASE}/seasons/${season}/segments/0/leagues/${leagueId}`;
        /* ── THE PROPOSALS TOO, BECAUSE THAT IS WHERE A TRADE'S CONTENTS LIVE ───
           ESPN files the ACCEPT with an empty items array and hangs the players
           -- and the FAAB -- off the PROPOSAL it points at. Asking for accepts
           alone left nearly every trade empty here; with the proposals in the
           same answer each accept is resolved through relatedTransactionId,
           either way round, exactly as the transactions route does. */
        const txFilter = { transactions: { filterType:{ value:['TRADE_ACCEPT','TRADE_PROPOSAL'] }, limit:1000, offset:0,
          sortProcessDate:{ sortPriority:1, sortAsc:false } } };
        const tr = await fetch(`${liveBase}?view=mTransactions2`, { headers:{ ...headers, 'x-fantasy-filter': JSON.stringify(txFilter) } });
        if (tr.ok) {
          const td = unwrap(await tr.json());
          const all = td.transactions || [];
          const byId = {}; all.forEach(t => { if (t && t.id) byId[t.id] = t; });
          const itemsOf = tx => {
            if ((tx.items || []).length) return tx.items;
            const rel = tx.relatedTransactionId && byId[tx.relatedTransactionId];
            if (rel && (rel.items || []).length) return rel.items;
            const back = all.find(x => x !== tx && x.relatedTransactionId === tx.id && (x.items || []).length);
            return back ? back.items : [];
          };
          const raw = all.filter(t => t.type === 'TRADE_ACCEPT' || t.type === 'TRADE');
          if (raw.length) {
            realTrades = raw.map(tx => {
              const twk = tx.scoringPeriodId || 0, from = twk + 1;
              const byTeam = {};
              const seen = [];
              /* NOT THE MONEY, BUT NOT FORGOTTEN EITHER. A trade's FAAB is an
                 item of its own -- type ACQUISITION_BUDGET_TRADE, playerId 0, and
                 no amount anywhere on it -- so it went down as a player called
                 #0 and the card printed '#0' where the dollars should have been.
                 It is not a player. But it IS proof the trade carried money, and
                 that is kept (faabSeen) so a trade whose amount the feed never
                 reports says so instead of quietly saying nothing. A defence is a
                 NEGATIVE id, so it is zero that is excluded, not everything below
                 one. Both teams in every item are sides of the deal -- the one
                 that sold a player for money receives no player at all. */
              itemsOf(tx).forEach(it => {
                if (it.toTeamId == null) return;
                if (it.fromTeamId != null && Number(it.fromTeamId) > 0) byTeam[it.fromTeamId] = byTeam[it.fromTeamId] || [];
                if (Number(it.toTeamId) > 0) byTeam[it.toTeamId] = byTeam[it.toTeamId] || [];
                if (/BUDGET/i.test(String(it.type || ''))) {
                  if (Number(it.fromTeamId) > 0 && Number(it.toTeamId) > 0) seen.push({ from: Number(it.fromTeamId), to: Number(it.toTeamId) });
                  return;
                }
                if (it.playerId == null || Number(it.playerId) === 0 || !/TRADE/i.test(String(it.type || ''))) return;
                byTeam[it.toTeamId].push(it.playerId);
              });
              const teams = Object.entries(byTeam).map(([tid, pids]) => {
                const players = pids.map(pid => ({ pid, n: name[pid] || `#${pid}`, pts: +ptsFrom(pid, from).toFixed(1) })).sort((a,b)=>b.pts-a.pts);
                return { teamId: +tid, players, total: +players.reduce((s,p)=>s+p.pts,0).toFixed(1) };
              });
              // A TRADE WITH NO DATE RAISES NO VOTE. ntTrades reads tr.date to
              // decide whether a trade is this week's news, and drops anything
              // without one on the floor -- so a dateless trade is a trade
              // nobody is ever asked about. The log knows when it processed.
              const at = Number(tx.processDate || tx.proposedDate) || 0;
              const row = at ? { week: from, teams, at, date: at } : { week: from, teams };
              if (seen.length) row.faabSeen = seen;
              return row;
            }).filter(t => t.teams.length === 2 && t.teams.some(x => x.players.length));
          }
        }
      } catch {}
      /* ── THE LOG IS ONE TELLING, NOT THE WHOLE STORY ──────────────────────
         This used to return the moment the log held ANY trade with players on
         it, on the theory that the log is authoritative and complete. It is
         neither. ESPN files most accepts with an empty items array and hangs
         the players off a proposal this view does not return, so those trades
         are dropped above as having fewer than two sides -- and returning the
         log then skipped every reconstruction below, which is the only thing
         that knew about them.

         Nothing showed it while no accept carried items. On 13 October one
         did: the 8-10 trade processed that morning, the log came back with
         that one deal, and the tab lost Rashee Rice for Davante Adams in week
         4 -- never archived, so nothing else had it -- along with its place
         in Trade ROI. Weeks 1 and 3 survived only because the archive holds
         them.

         So everything below runs every time, and the log is folded in at the
         end for whatever it knows that the rest does not. */

      // collect directional moves at each week transition
      const moves = [];
      for (let i = 1; i < weeks.length; i++) {
        const w = weeks[i], prev = wk[weeks[i - 1]], cur = wk[w];
        for (const pid in cur) {
          const tp = prev[pid]?.team, t = cur[pid].team;
          if (tp != null && t != null && tp !== t) moves.push({ pid: +pid, from: tp, to: t, week: w });
        }
      }
      const used = new Array(moves.length).fill(false);
      const trades = [];
      const pairKey = (a, b) => a < b ? `${a}|${b}` : `${b}|${a}`;
      for (let i = 0; i < moves.length; i++) {
        if (used[i]) continue;
        const m = moves[i], key = pairKey(m.from, m.to);
        // gather all unused moves on this pair within ±1 week
        const grp = [];
        for (let j = 0; j < moves.length; j++) {
          if (used[j]) continue;
          const n = moves[j];
          if (pairKey(n.from, n.to) === key && Math.abs(n.week - m.week) <= 1) grp.push(j);
        }
        const dirs = new Set(grp.map(j => `${moves[j].from}>${moves[j].to}`));
        if (dirs.size < 2) continue; // not reciprocal → waiver churn, skip
        grp.forEach(j => used[j] = true);
        /* ONE PLAYER GOES ONE WAY IN A DEAL. The window is a week either side,
           so a player who changed hands between the same two teams twice in
           it was gathered twice -- Mike Washington Jr. went 8 to 10 on
           waivers in week 5 and 10 to 8 in the trade that processed on 13
           October, and the card had him received by BOTH sides. The extra leg
           also made this telling look fuller than the feed's and the stamps',
           so it beat both. The later move is the trade; it is the one kept. */
        const lastLeg = {};
        grp.forEach(j => { const mv = moves[j]; if (!lastLeg[mv.pid] || mv.week >= lastLeg[mv.pid].week) lastLeg[mv.pid] = mv; });
        const legs = Object.values(lastLeg);
        if (new Set(legs.map(l => `${l.from}>${l.to}`)).size < 2) continue;
        const tradeWeek = Math.min(...legs.map(l => l.week)); // week players first changed hands
        const teamIds = [...new Set(legs.flatMap(l => [l.from, l.to]))];
        const byTeam = {};
        teamIds.forEach(t => byTeam[t] = []);
        legs.forEach(l => { byTeam[l.to].push(l.pid); });
        const teams = teamIds.map(tid => {
          const players = byTeam[tid].map(pid => ({ pid, n: name[pid] || `#${pid}`, pts: +ptsFrom(pid, tradeWeek).toFixed(1) }))
            .sort((a, b) => b.pts - a.pts);
          return { teamId: tid, players, total: +players.reduce((s, p) => s + p.pts, 0).toFixed(1) };
        });
        /* A GUESS UNTIL SOMETHING ELSE SAYS SO. Two waiver moves in opposite
           directions between the same pair look exactly like a trade from here:
           BFT dropped the Broncos D/ST and KUNK claimed it in week 5, KUNK
           dropped Jacoby Brissett and BFT claimed him in week 6, and this drew
           a 'week 5 trade' nobody ever made -- on the Trades page and in Trade
           ROI. A row from here is only kept if the feed, the acquisition stamps
           or the log confirm it; see THE DIFF NEEDS A WITNESS below. */
        trades.push({ week: tradeWeek, teams, _diff: true });
      }

      /* ── SHARED BY EVERY TELLING OF A TRADE BELOW ──────────────────────────
         Two reconstructions follow this line and both need the same three
         answers: who was in a deal, whether two tellings are the same deal, and
         which week a player turned up on his new roster. They lived inside the
         second one and the first could not see them. */
      const pidsOf = t => [...new Set(t.teams.flatMap(x => x.players.map(p => p.pid)))];
      let feedRead = false, stampsRead = false;   // who could testify -- see THE DIFF NEEDS A WITNESS
      /* A SHARED PLAYER IS NOT ENOUGH TO CALL IT THE SAME DEAL -- anybody traded
         twice in a season is in two of them. Same TEAMS, and everything the
         other telling found sitting INSIDE this one. */
      const sameDeal = (t, pids, teamIds) => {
        const tt = t.teams.map(x => x.teamId);
        if (tt.length !== teamIds.length || !teamIds.every(id => tt.includes(id))) return false;
        /* EITHER DIRECTION. This asked only whether the row already on the pile
           fits inside the new group, which held while the new group was always
           the fuller one. It is not: the activity feed remembers a player the
           acquisition stamps have lost, so the feed's four-player week 1 trade
           arrived first and the stamps' three-player version then failed to
           match it -- one deal drawn as two cards, one of them missing Davante
           Adams. Same teams and one telling inside the other, whichever way
           round it happens to be. */
        const mine = pidsOf(t), has = new Set(pids), ours = new Set(mine);
        return mine.every(p => has.has(p)) || pids.every(p => ours.has(p));
      };
      /* THE WEEK A TRADE HAPPENED IN DOES NOT MOVE, and the rosters are what
         know it: the first week a player appears on the side that RECEIVED him.
         For a deal struck before the season that is week 1, and it is still
         week 1 in December. */
      const firstWeekOn = (pid, tid) => {
        for (const w of weeks) if (wk[w]?.[pid]?.team === tid) return w;
        return weeks[0] || 1;
      };
      /* ...EXCEPT FOR A PLAYER COMING BACK. The first week ever on that roster
         is the first STINT, and a stamp belongs to the latest one: Washington
         started the year with team 8, left, and was traded back on 13 October,
         so 'first week on 8' dated that deal to week 1 and counted every point
         he scored for anybody since. An acquisition stamp is carried by the
         stint it began, so walk back from the first week it was seen while he
         is still on the same roster -- the week that run of weeks started is
         the week the deal did. */
      /* ── THE WEEK OF A MOVE, FROM THE MOVE ITSELF ──────────────────────────
         The week a player arrived on the side that received him, read as the
         first week he is on `to` straight after a week on `from` -- the move
         itself, not merely his first week ever on that roster. That is what
         went wrong twice with Mike Washington Jr.: team 8 in weeks 1-4, team
         10 in week 5, traded back to 8 for week 6. 'First week on 8' said week
         1, and the 13 October trade was archived as a week 1 deal with 20.9 of
         his points on it, most of them scored for other people.

         A deal struck before the season has no week before it, so a player on
         `to` in the very first week counts as arriving then. And a player who
         has already been moved on and never shows on `to` at all -- Keon
         Coleman, cut by BFT after the same trade -- arrived the week after his
         last week on `from`. null only when the rosters know nothing of him. */
      const moveWeek = (pid, from, to) => {
        let explicit = null, opening = null, lastFrom = null;
        weeks.forEach((w, i) => {
          const t = wk[w]?.[pid]?.team;
          if (t === from) lastFrom = w;
          if (t !== to) return;
          if (i > 0 && explicit == null && wk[weeks[i - 1]]?.[pid]?.team === from) explicit = w;
          if (i === 0) opening = w;
        });
        if (explicit != null) return explicit;
        if (opening != null) return opening;
        return lastFrom != null ? lastFrom + 1 : null;
      };
      /* the week a whole deal happened: its earliest move the rosters can place */
      const dealWeek = (moves, fallback) => {
        const ws = moves.map(m => moveWeek(m.pid, m.from, m.to)).filter(w => w != null);
        return ws.length ? Math.min(...ws) : fallback();
      };
      const stintStart = (pid, tid, seen) => {
        let start = Number(seen) || (weeks[weeks.length - 1] || 0) + 1;
        for (let i = weeks.length - 1; i >= 0; i--) {
          const w = weeks[i];
          if (w >= start) continue;
          if (wk[w]?.[pid]?.team === tid) start = w; else break;
        }
        return start;
      };
      // ── AND THE ONE SOURCE THAT KNOWS ABOUT MONEY ───────────────────────────
      // ESPN files a trade's FAAB as its own message in the league's activity
      // feed, type 290, inside the same topic as the player moves:
      //
      //     mt 244   9 -> 10   Eagles D/ST
      //     mt 244  10 ->  9   Dalton Schultz
      //     mt 244  10 ->  9   Saints D/ST
      //     mt 290   9 -> 10   targetId 50      <- fifty dollars
      //
      // targetId is the AMOUNT on a 290, not a player. Nothing else in the
      // payload carries it: the transaction log's bidAmount sits at 0 on every
      // trade ever made in this league, and trade ITEMS have no money field at
      // all. So this feed is the only place the $50 in week 3 exists.
      //
      // It is also the only surviving record of that trade FULL STOP. The
      // weekly diff needs two roster snapshots to compare and the acquisition
      // stamps need the players to still be where the trade put them -- both
      // defeated once a defence is dropped. The feed remembers anyway, so
      // reading it here recovers the whole deal and not just the money.
      try {
        const topicsFilter = { topics: {
          filterType:{ value:['ACTIVITY_TRANSACTIONS'] }, limit:1000,
          limitPerMessageSet:{ value:1000 }, offset:0,
          sortMessageDate:{ sortPriority:1, sortAsc:false } } };
        const cr = await fetch(`${BASE}/seasons/${season}/segments/0/leagues/${leagueId}`
          + '/communication/?view=kona_league_communication',
          { headers: { ...headers, 'x-fantasy-filter': JSON.stringify(topicsFilter) } });
        if (cr.ok) {
          const cd = unwrap(await cr.json());
          feedRead = Array.isArray(cd.topics);
          const TRADE_MT = new Set([224,225,226,244,245,246]);
          const FAAB_MT = 290;
          const topics = {};
          (cd.topics || []).forEach(tp => (tp.messages || []).forEach(m => {
            const t = topics[m.topicId] || (topics[m.topicId] = { moves: [], faab: [], date: 0 });
            if (m.date > t.date) t.date = Number(m.date) || 0;
            // a move to team 0 is a DROP that rode along with the trade, not a trade
            if (TRADE_MT.has(m.messageTypeId) && m.targetId != null
                && Number(m.from) > 0 && Number(m.to) > 0)
              t.moves.push({ pid: Number(m.targetId), from: Number(m.from), to: Number(m.to) });
            if (m.messageTypeId === FAAB_MT && Number(m.from) > 0 && Number(m.to) > 0)
              t.faab.push({ from: Number(m.from), to: Number(m.to), amount: Number(m.targetId) || 0 });
          }));
          Object.values(topics).forEach(t => {
            if (!t.moves.length) return;
            const teamIds = [...new Set(t.moves.flatMap(m => [m.from, m.to]))];
            if (teamIds.length !== 2) return;
            const pids = t.moves.map(m => m.pid);
            const at = trades.findIndex(x => sameDeal(x, pids, teamIds));
            // the feed is the fullest telling there is; only a strictly larger
            // one already on the pile beats it
            if (at >= 0 && pidsOf(trades[at]).length > pids.length) {
              if (t.faab.length) trades[at].faab = t.faab;   // ...but take its money
              delete trades[at]._diff;                       // and it is confirmed
              return;
            }
            const byTeam = {}; teamIds.forEach(id => byTeam[id] = []);
            t.moves.forEach(m => byTeam[m.to].push(m.pid));
            const wk = dealWeek(t.moves, () => Math.min(...t.moves.map(m => firstWeekOn(m.pid, m.to))));
            const teamsOut = teamIds.map(tid => {
              const fromOf = pid => (t.moves.find(m => m.pid === pid && m.to === tid) || {}).from;
              const players = byTeam[tid].map(pid => ({ pid, n: name[pid] || `#${pid}`,
                pts: +ptsFrom(pid, moveWeek(pid, fromOf(pid), tid) ?? wk).toFixed(1) })).sort((a, b) => b.pts - a.pts);
              return { teamId: tid, players, total: +players.reduce((n2, p) => n2 + p.pts, 0).toFixed(1) };
            });
            const row = { week: wk, teams: teamsOut, at: t.date, date: t.date };
            if (t.faab.length) row.faab = t.faab;
            if (at >= 0) {
              row.at = trades[at].at || row.at; row.date = trades[at].date || row.date;
              /* ── AND THE MONEY SURVIVES THE SECOND TELLING ──────────────────
                 ESPN files every trade TWICE, under two topics and two message
                 families -- a 224 set and a 244 set, same players both times.
                 Only the 244 topic carries the 290 that holds the FAAB. So the
                 224 telling arrived second, matched, replaced the row it
                 matched, and took the $50 off the week 3 trade on its way past.
                 A telling that knows nothing about money does not get to say
                 there was none. */
              if (!row.faab && trades[at].faab) row.faab = trades[at].faab;
              trades[at] = row;
            }
            else trades.push(row);
          });
        }
      } catch {}

      // ── TRADES THE WEEKLY DIFF CANNOT SEE ───────────────────────────────────
      // Everything above is reconstructed by watching a player change hands
      // between two weeks of rosters. That needs weeks. Between a draft and the
      // first kickoff there are none, so a trade made in the pre-season is
      // invisible to it — the tab said there were no trades while two managers
      // had just swapped four players.
      //
      // The current roster knows anyway: every entry carries how it was acquired
      // and when. A trade stamps the same acquisitionDate on every player in it,
      // which is what groups them back into one deal, and each player sits on
      // the roster that RECEIVED him, which is what gives each side.
      //
      // Only deals the diff missed are added. A trade already reconstructed from
      // the weekly rosters is the better record of the two — it knows what the
      // players went on to score — so the player set is the key and the
      // reconstruction wins.
      try {
        const lr = await fetch(leagueURL('mRoster', { forceLive: true }), { headers });
        if (lr.ok) {
          const ld = unwrap(await lr.json());
          stampsRead = Array.isArray(ld.teams) && ld.teams.length > 0;
          // the live roster is still read, for anyone acquired since the last
          // weekly snapshot -- it is the most recent week, not the only one
          (ld.teams || []).forEach(team => {
            (team.roster?.entries || []).forEach(e => takeAcq(e, team.id, (weeks[weeks.length - 1] || 0) + 1));
          });
          const groups = {};
          Object.values(acq).forEach(a => { (groups[a.when] || (groups[a.when] = [])).push(a); });
          // ── THE SAME DEAL, TOLD TWICE, NEVER TOLD IDENTICALLY ─────────────
          // This matched on the EXACT player set, which held only while the two
          // tellings agreed about who was in the trade. They no longer do: the
          // weekly diff sees a player who changed hands between two snapshots,
          // and the acquisition stamps see everyone the deal ever moved. A deal
          // the diff caught partially would therefore differ by one player,
          // miss the key, and be pushed a second time -- one trade drawn as two
          // cards, each with half of it.
          //
          // A SHARED PLAYER IS NOT ENOUGH TO CALL IT THE SAME DEAL. The first
          // attempt at this tested overlap alone, which is wrong the moment
          // anybody is traded twice in a season -- Davante Adams went to the
          // Mulligans in the opening deal and on again in week 4, so the two
          // trades share him and would have been fused into one, the later
          // deal overwritten by the earlier.
          //
          // Same TEAMS, and everything the diff found sitting INSIDE this
          // group. That is what 'the same deal, told more fully' means: the
          // acquisition stamps are ESPN's own record of what moved, the diff is
          // an inference from two photographs of a roster, and the inference
          // can only ever be a subset of the record.
          // THE WEEK A TRADE HAPPENED IN DOES NOT MOVE. curWeek DOES.
          //
          // Every trade found here was stamped with the CURRENT scoring period
          // and had its points counted from there, which read correctly for
          // exactly one week. On the Tuesday the league rolled to week 2, an
          // August trade started counting from week 2 — a week nobody had
          // played — so both sides reported 0.0, and week 1, which those
          // players had actually banked, was dropped on the floor. It would
          // have gone back to zero again every Tuesday for the rest of the
          // season, and the bar above it would have kept calling the deal even.
          //
          // The week comes off the rosters instead: the first week each player
          // appears on the side that RECEIVED him. For a deal struck before the
          // season that is week 1, and it is still week 1 in December. For one
          // the weekly diff missed mid-season it is the week he actually
          // arrived, which is the same window the diff would have used.
          Object.keys(groups).sort((a, b) => a - b).forEach(when => {
            const legs = groups[when];
            const teamIds = [...new Set(legs.map(l => l.to))];
            if (teamIds.length !== 2) return;          // not a two-way deal
            const pids = legs.map(l => l.pid);
            // the diff's version of this deal, if it found one at all
            const at = trades.findIndex(t => sameDeal(t, pids, teamIds));
            // ── AND ON A TIE THE STAMPED VERSION WINS ─────────────────────
            // This was >=, so a deal both tellings had in full kept the DIFF's
            // copy. They are not equally good when the player lists match: the
            // diff knows what moved and nothing else, while this one carries
            // the acquisitionDate -- and a trade with no date raises no vote
            // card at all, because ntTrades has nothing to decide whether it is
            // this week's news. The week 4 trade came through here, kept the
            // dateless copy, and nobody was ever asked who won it.
            if (at >= 0 && pidsOf(trades[at]).length > legs.length) { delete trades[at]._diff; return; }
            const other = to => teamIds.find(x => x !== to);   // where each leg came from
            const teamsOut = teamIds.map(tid => {
              const players = legs.filter(l => l.to === tid)
                .map(l => ({ pid: l.pid, n: l.n,
                             pts: +ptsFrom(l.pid, moveWeek(l.pid, other(tid), tid) ?? stintStart(l.pid, tid, l.week)).toFixed(1) }))
                .sort((a, b) => b.pts - a.pts);
              return { teamId: tid, players, total: +players.reduce((s, p) => s + p.pts, 0).toFixed(1) };
            });
            // `date` is what the notification card reads to decide whether a
            // trade happened this week; `at` is kept for ordering.
            const tradeWk = dealWeek(legs.map(l => ({ pid: l.pid, from: other(l.to), to: l.to })),
              () => Math.min(...legs.map(l => stintStart(l.pid, l.to, l.week))));
            const row = { week: tradeWk, teams: teamsOut, at: Number(when), date: Number(when) };
            /* and the money: the stamps know who moved, never what was paid.
               Replacing the feed's row without it took the $125 off the 13
               October trade the moment ESPN processed it. */
            if (at >= 0 && trades[at].faab && !row.faab) row.faab = trades[at].faab;
            if (at >= 0) trades[at] = row; else trades.push(row);
          });
        }
      } catch {}
      // ── AND THE LOG, FOR WHATEVER IT ADDS ───────────────────────────────
      // A deal the reconstructions already have keeps their telling -- they
      // know the week it happened and the money in it -- and only borrows the
      // log's date if it has none. A deal they missed comes in as the log has it.
      (realTrades || []).forEach(lt => {
        const teamIds = lt.teams.map(x => x.teamId);
        const at = trades.findIndex(t => sameDeal(t, pidsOf(lt), teamIds));
        if (at < 0) { trades.push(lt); return; }
        if (!trades[at].date && lt.date) { trades[at].at = lt.at; trades[at].date = lt.date; }
        if (lt.faabSeen && !trades[at].faab) trades[at].faabSeen = lt.faabSeen;
        delete trades[at]._diff;
      });
      /* ── MONEY WE KNOW MOVED AND CANNOT PRICE ─────────────────────────────
         The amount exists in one place only, the feed's 290 message. If it
         never arrives, the trade still carries faabSeen from the log -- the
         card says FAAB with no amount rather than nothing at all, and it is
         written to the function log so it can be chased. */
      trades.forEach(t => {
        if (t.faab && t.faab.length) { delete t.faabSeen; return; }
        if (t.faabSeen) console.warn(`[seasontrades] ${season}: FAAB in the week ${t.week} trade`
          + ` (${t.teams.map(x => x.teamId).join('-')}) with no amount in the feed`);
      });
      // ── THE DIFF NEEDS A WITNESS ────────────────────────────────────────
      // A roster diff only sees a player change hands; it cannot tell a trade
      // from two waiver claims that happen to cross. The feed names every
      // trade the league made, the stamps carry ESPN's own TRADE acquisition
      // type, and the log has the accept -- whichever of them could be read
      // has the final say, and a diff row none of them confirmed is dropped.
      // Only with all three unreadable (a season ESPN has purged) does the
      // diff stand on its own, because then it is the only record there is.
      const witnessed = feedRead || stampsRead || !!(realTrades && realTrades.length);
      for (let i = trades.length - 1; i >= 0; i--) {
        if (!trades[i]._diff) continue;
        if (witnessed) {
          console.warn(`[seasontrades] ${season}: dropped an unconfirmed week ${trades[i].week} 'trade' between `
            + trades[i].teams.map(x => x.teamId).join(' and ') + ' -- the rosters alone saw it');
          trades.splice(i, 1);
        } else delete trades[i]._diff;
      }
      // ── LAST CHANCE AT A DATE ───────────────────────────────────────────
      // Anything still undated gets one from the acquisition stamp of any
      // player in it. A trade without a date is invisible to the vote card, so
      // this is the difference between the league being asked and not; it is
      // cheap, and it cannot invent one where no stamp exists.
      const stampOf = pid => {
        for (const k in acq) if (acq[k].pid === pid) return acq[k].when;
        return 0;
      };
      trades.forEach(t => {
        if (t.date) return;
        for (const p of t.teams.flatMap(x => x.players.map(y => y.pid))) {
          const w = stampOf(p);
          if (w) { t.at = w; t.date = w; return; }
        }
      });
      trades.sort((a, b) => (a.week - b.week) || ((a.at || 0) - (b.at || 0)));

      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=300, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=300, s-maxage=3600, stale-while-revalidate=3600');
      return res.status(200).json({ season, count: trades.length, trades, source: 'reconstructed' });
    } catch (err) { return res.status(500).json({ error: err.message, trades: [] }); }
  }

  // ── PLAYER POOL ──────────────────────────────────────────────────────────────
  // Every player in the league's universe, not only the ones on a GFL roster —
  // Ball Knowledge asks about NFL position groups and league-wide position
  // ranks, and both are wrong if free agents are missing. ESPN gates this
  // behind an X-Fantasy-Filter header, which the generic passthrough does not
  // forward, so the pool gets its own route that builds the filter itself.
  //
  // Returns a compact shape on purpose: the raw payload for 700 players with
  // eighteen weekly splits each is megabytes, and all that is wanted from it is
  // a name, a team, a position, a season total and a line of weekly scores.
  //   /api/espn?type=pool&seasonId=2025&limit=700
  if (type === 'pool') {
    const limit = Math.min(1200, Math.max(1, parseInt(req.query.limit || '700', 10)));
    // splitTypeId 0 is the season row, 1 is a single week; sourceId 0 is what
    // was actually scored rather than what ESPN projected. Asking for both
    // splits in one call is what makes a season total and a week-by-week line
    // come back together.
    const filter = {
      players: {
        limit,
        sortPercOwned: { sortAsc: false, sortPriority: 1 },
        filterStatsForExternalIds: { value: [parseInt(season, 10)] },
        filterStatsForSourceIds: { value: [0, 1] },
        filterStatsForSplitTypeIds: { value: [0, 1] },
      },
    };
    try {
      const r = await fetch(leagueURL('kona_player_info'), {
        headers: { ...headers, 'X-Fantasy-Filter': JSON.stringify(filter) },
      });
      if (!r.ok) return res.status(r.status).json({ error: `ESPN ${r.status}`, players: [] });
      const j = unwrap(await r.json());
      const players = (j.players || []).map(entry => {
        const p = entry.player || {};
        const stats = p.stats || [];
        // statSourceId 0 is what actually happened; 1 is ESPN's projection
        const seasonRow = stats.find(x => x.statSourceId === 0 && x.statSplitTypeId === 0);
        // ESPN's own season projection for the same player
        const projRow = stats.find(x => x.statSourceId === 1 && x.statSplitTypeId === 0);
        const wk = {};
        // ESPN's own PER-WEEK projection, which is the number a manager sees
        // beside a player in the app. It was already being asked for — the
        // filter requests source 1 and split 1 — and then thrown away, so the
        // board priced a week off a season total divided by seventeen. A flat
        // average cannot know about a bye, an injury or the matchup.
        const pw = {};
        stats.forEach(x => {
          const w = x.scoringPeriodId;
          if (!w || w < 1 || w > 18) return;
          const v = x.appliedTotal;
          if (typeof v !== 'number') return;
          if (x.statSourceId === 0 && x.statSplitTypeId === 1) wk[w] = +v.toFixed(1);
          else if (x.statSourceId === 1 && x.statSplitTypeId === 1) pw[w] = +v.toFixed(1);
        });
        return {
          id: p.id, name: p.fullName, proTeamId: p.proTeamId ?? 0,
          pos: p.defaultPositionId ?? 0,
          owned: +((p.ownership && p.ownership.percentOwned) || 0).toFixed(1),
          total: seasonRow && typeof seasonRow.appliedTotal === 'number' ? +seasonRow.appliedTotal.toFixed(1) : 0,
          proj: projRow && typeof projRow.appliedTotal === 'number' ? +projRow.appliedTotal.toFixed(1) : 0,
          weeks: wk,
          projWeeks: pw,
        };
      }).filter(p => p.id && p.name);
      res.setHeader('Cache-Control', isHistory
        ? 'public, max-age=600, s-maxage=2592000, stale-while-revalidate=86400'
        : 'public, max-age=600, s-maxage=7200, stale-while-revalidate=7200');
      const withProjWeeks = players.filter(p => Object.keys(p.projWeeks || {}).length).length;
      return res.status(200).json({ season, count: players.length, withProjWeeks, players });
    } catch (err) { return res.status(500).json({ error: err.message, players: [] }); }
  }

  // ── ATHLETE BIO ──────────────────────────────────────────────────────────────
  // College and draft year are not in the fantasy API at all. They live on
  // ESPN's public site API, which needs no cookies — one call per player, so
  // this is meant to be run once by a script and committed, not called live.
  //   /api/espn?type=athlete&playerId=4362628
  if (type === 'athlete') {
    const pid = parseInt(req.query.playerId, 10);
    if (!pid) return res.status(400).json({ error: 'playerId required' });
    try {
      const r = await fetch(`https://site.web.api.espn.com/apis/common/v3/sports/football/nfl/athletes/${pid}`,
        { headers: { 'Accept': 'application/json' } });
      if (!r.ok) return res.status(r.status).json({ error: `ESPN ${r.status}` });
      const j = await r.json();
      const a = j.athlete || j;
      // "2021: Rd 1, Pk 5 (CIN)" — the year is all that is wanted from it
      const dm = /^(\d{4})/.exec(a.displayDraft || '');
      return res.status(200).json({
        id: pid, name: a.displayName || null,
        college: (a.college && (a.college.name || a.college.shortName)) || null,
        pos: (a.position && a.position.abbreviation) || null,
        team: (a.team && a.team.abbreviation) || null,
        draftYear: dm ? Number(dm[1]) : null,
        draft: a.displayDraft || null,
      });
    } catch (err) { return res.status(500).json({ error: err.message }); }
  }

  // ── Generic view passthrough (supports multiple ?view= params) ───────────────
  /* ONE VIEW DOES NOT PASS THROUGH.

     mPendingTransactions is ESPN's list of claims that have not run yet, and
     because this proxy carries a single league member's session it answers
     with THAT member's live waiver bids, amounts included, to anybody who
     knows the URL. Pending claims were already dropped from type=transactions
     for the same reason; this is the same data through a second door, and
     leaving it open would have made that fix decorative.

     The app has never asked for this view. It is blocked here rather than
     left to the fact that nothing calls it, because 'nothing calls it' is not
     a property anyone maintains. */
  const DENY_VIEWS = /^mPendingTransactions$/i;
  const asked = (Array.isArray(view) ? view : [view]).filter(Boolean);
  if (asked.some(v => DENY_VIEWS.test(String(v).trim())))
    return res.status(403).json({ error: 'that view is not served by this proxy' });
  const views = view || 'mTeam';
  let url = leagueURL(views, { forceLive: req.query.live === '1' });
  if (scoringPeriodId) url += `&scoringPeriodId=${parseInt(scoringPeriodId, 10)}`;
  try {
    const response = await fetch(url, { headers });
    if (!response.ok) {
      const text = await response.text();
      return res.status(response.status).json({ error: `ESPN API ${response.status}`, details: text, url });
    }
    const data = unwrap(await response.json());
    /* A LIVE READ IS NEVER SERVED OLD. Everything else here can sit at the
       edge for a minute and then be handed out stale while it refreshes --
       an unbounded stale-while-revalidate, which on a URL nobody has asked
       for in forty minutes means the first person to ask gets the answer
       from forty minutes ago. That is harmless for a roster page and wrong
       for the request the win-probability recorders write down: it is how
       the scores from 9:50 on a Monday night came to be recorded as the
       final result at 10:30. Live answers keep thirty seconds at the edge
       and are never served past that: the same thirty-second ceiling as
       when they kept ten and went twenty stale, with a third as many fresh
       copies sent out of this function. And what is sent is cut down to
       what the live callers read -- slimLive, below, has the reason. How
       long anything else is kept now depends on the week it is for:
       passthroughCache, below. */
    const live = req.query.live === '1';
    res.setHeader('Cache-Control', passthroughCache(live, scoringPeriodId, data));
    return res.status(200).json(live ? slimLive(data, scoringPeriodId, asked) : slimEspn(data, asked));
  } catch (err) { return res.status(500).json({ error: err.message }); }
}

/* ── LIVE DATA BUDGET ──────────────────────────────────────────────────────────
   On 3 Nov 2026 Vercel paused the whole site for a month: the Hobby plan's
   Fast Origin Transfer allowance -- what this function sends back out -- was
   gone. Everything in the code points at the live read. Every open tab
   asked for the week's matchups every ten seconds while football was on,
   the poller every minute, and each answer was ESPN's whole reply passed
   straight through: every week of the season with a per-stat breakdown for
   both sides, every team's full roster as well as the week's matchup
   rosters, and every player with every stat line he has, the points each
   stat earned, his season outlook and his draft ranks. Measured on week 8
   of 2026, the live matchup read was 5.9 MB a go, re-sent every time the
   edge copy expired.

   IT HAS TO FIT THE FREE PLAN, not just Pro: the league may go back to
   Hobby, whose whole month is about 10 GB of this. Live polling was not the
   only cost. A homepage visit asked for 16.8 MB of ESPN replies -- two
   3.3 MB season reads, then the rosters and scores of every week left --
   and the edge let all of it go stale within thirty to sixty seconds, so
   most visits paid for it again. Three things now apply to every reply
   this passthrough sends:

   1. slimEspn, on every reply, live or not, drops what nothing reads:

        each team     valuesByStat, draftStrategy and tradeBlock
        each side     cumulativeScore keeps wins/losses/ties, loses
                      scoreByStat and statBySlot; rosterForMatchupPeriod*
                      goes (rosterForCurrentScoringPeriod is the roster),
                      and so does the matchup roster itself when neither
                      mMatchup nor mRoster was asked for -- ESPN hangs one
                      off an mMatchupScore read, whose only caller,
                      espnWinProbs, takes winProbability and nothing else
        each entry    acquisitionDate, acquisitionType,
                      pendingTransactionIds; and on its playerPoolEntry
                      keeperValue, keeperValueFuture, lineupLocked,
                      rosterLocked, tradeLocked and onTeamId
        each player   seasonOutlook, outlooks (a written paragraph for every
                      week: ~4.9 KB a player, 890 KB of a roster read),
                      draftRanksByRankType, rankings, ownership,
                      eligibleSlots, lastNewsDate, lastVideoDate,
                      firstName, universeId, droppable and injured
        each stat row appliedStats, variance, appliedTotalCeiling and
                      externalId; and its raw stat line unless the row sits
                      in a MATCHUP roster and is the first of its source.
                      Raw lines are read in exactly one place,
                      livePlayerLeft, only off the FIRST source-0 and FIRST
                      source-1 row, and only for players in a live game's
                      rosterForCurrentScoringPeriod -- never off a team
                      roster. Every other reader finds its row by source,
                      split and period and takes appliedTotal, and every
                      row keeps its ids and appliedTotal, in order, so every
                      find() and filter() lands on the same row with the
                      same number.

      None of these is read anywhere in app.js or the scripts, and
      test-data-budget greps the whole repo to keep it that way.

   2. slimLive goes further on a live read, whose callers -- livePoll, the
      poller, and the roster readers behind weekScores, sbRosters,
      fcLoadSlots and weekTopPerformers -- read one week. The schedule is cut
      to the requested week (all of it, if nothing matches), and teams go
      unless mRoster or mTeam was asked for: ESPN hangs every team's whole
      roster off an mMatchup reply, 780 KB of the week-8 read, and the
      matchup callers take the schedule and nothing else.

   3. passthroughCache sets how long the edge keeps a reply by the week it
      is for, against the league's current week (status.latestScoringPeriod
      -- the reply's own scoringPeriodId only echoes the one asked for):

        a finished week   an hour, then a day stale while it refreshes.
                          Final scores move only for a stat correction
        a week to come    thirty minutes, then an hour stale. Rosters and
                          projections move with a waiver claim, not by
                          the minute
        this week, live   thirty seconds and never older (above)
        this week         a minute, stale while it refreshes, as before
        the whole season  ten minutes, stale while it refreshes. The live
                          board has its own read; this one is standings,
                          the schedule, and a fallback until that arrives

   Measured on week 8 of 2026: the live matchup read 5.9 MB -> 259 KB.
   scripts/test-data-budget.mjs runs the app's own live maths on replies
   before and after, checks the cache rules and a free-plan month built
   from them, and fails if any number moves. Anything new the app reads off
   an ESPN reply has to be kept here first. */
const LIVE_CACHE = 's-maxage=30';
const CURRENT_CACHE = 's-maxage=60, stale-while-revalidate';
const SEASON_CACHE = 's-maxage=600, stale-while-revalidate';
const FUTURE_CACHE = 's-maxage=1800, stale-while-revalidate=3600';
const PAST_CACHE = 's-maxage=3600, stale-while-revalidate=86400';
const ESPN_TEAM_DROP = ['valuesByStat', 'draftStrategy', 'tradeBlock'];
const ESPN_ENTRY_DROP = ['acquisitionDate', 'acquisitionType', 'pendingTransactionIds'];
const ESPN_POOL_DROP = ['keeperValue', 'keeperValueFuture', 'lineupLocked', 'rosterLocked', 'tradeLocked', 'onTeamId'];
const ESPN_PLAYER_DROP = ['seasonOutlook', 'outlooks', 'draftRanksByRankType', 'rankings', 'ownership',
  'eligibleSlots', 'lastNewsDate', 'lastVideoDate', 'firstName', 'universeId', 'droppable', 'injured'];
const ESPN_ROW_DROP = ['appliedStats', 'variance', 'appliedTotalCeiling', 'externalId'];
/* views whose callers read the rosters ESPN hangs off a matchup */
const MATCHUP_ROSTER_VIEWS = /^m(Matchup|Roster)$/i;
/* ROSTERWEEK: what the seven season views never read off a week's mRoster.
   Rankings, outlooks and draft ranks are three quarters of the 4.7 MB; no view
   reads them or ownership. Every view finds its stat line by the week it asked
   for (statSourceId 0 or 1 AND scoringPeriodId === that week), so the season
   totals and other weeks' rows can never be the one found. Everything else --
   names, positions, NFL team, injury fields, slots, acquisition stamps, status
   -- is kept as ESPN sent it. Bump ROSTERWEEK_V if this changes. */
const ROSTERWEEK_V = 1;
const ROSTERWEEK_PLAYER_DROP = ['rankings', 'outlooks', 'seasonOutlook', 'draftRanksByRankType', 'ownership'];
function slimRosterWeek(data, w) {
  (data && data.teams || []).forEach(t => (t && t.roster && t.roster.entries || []).forEach(e => {
    const p = e && e.playerPoolEntry && e.playerPoolEntry.player;
    if (!p) return;
    ROSTERWEEK_PLAYER_DROP.forEach(k => { delete p[k]; });
    if (Array.isArray(p.stats)) p.stats = p.stats.filter(x => x && Number(x.scoringPeriodId) === Number(w));
  }));
  return data;
}
/* ── THE TEAMS ON A BYE, EACH PLAYOFF WEEK ──────────────────────────────────
   { week: Set(team ids) }. The same answer as byeTeams in public/app.js, worked
   out the same way: seeds off the regular season (win percentage, then points
   for); in round one the bottom two's game decides nothing; in round two the
   pair of top-six teams that both lost and the pair of others that both won
   decide nothing. Anyone without a game that counts is on a bye. If the shape
   is not recognised nothing is dropped. scripts/test-byes.mjs holds the two
   together. */
function playoffByes(schedule, teamIds, regEnd) {
  const out = {}, rec = {};
  const games = (schedule || []).filter(m => m.home && m.away);
  const pts = s => s.totalPoints || 0;
  const played = m => pts(m.home) > 0 || pts(m.away) > 0;
  games.forEach(m => {
    if (m.matchupPeriodId > regEnd || !played(m)) return;
    [[m.home, m.away], [m.away, m.home]].forEach(([a, b]) => {
      const r = rec[a.teamId] || (rec[a.teamId] = { w: 0, g: 0, pf: 0 });
      r.g++; r.pf += pts(a); r.w += pts(a) > pts(b) ? 1 : pts(a) === pts(b) ? 0.5 : 0;
    });
  });
  const seeds = Object.keys(rec).map(Number)
    .sort((a, b) => rec[b].w / rec[b].g - rec[a].w / rec[a].g || rec[b].pf - rec[a].pf);
  const at = w => games.filter(m => m.matchupPeriodId === w);
  const top2 = new Set(seeds.slice(0, 2)), bot2 = new Set(seeds.slice(10)), top6 = new Set(seeds.slice(0, 6));
  const both = (m, s) => s.has(m.home.teamId) && s.has(m.away.teamId);
  const filler = w => {
    if (seeds.length !== 12) return [];
    if (w === regEnd + 1) {
      const lo = at(w).filter(m => both(m, bot2)), hi = at(w).filter(m => both(m, top2));
      return lo.length === 1 && hi.length <= 1 ? [...lo, ...hi] : [];
    }
    if (w !== regEnd + 2) return [];
    const won = {};
    at(regEnd + 1).forEach(m => {
      if (both(m, top2) || both(m, bot2) || !played(m)) return;
      const h = pts(m.home) > pts(m.away);
      won[m.home.teamId] = h; won[m.away.teamId] = !h;
    });
    const dead = at(w).filter(m => {
      const a = m.home.teamId, b = m.away.teamId;
      return (both(m, top6) && won[a] === false && won[b] === false)
        || (!top6.has(a) && !top6.has(b) && won[a] === true && won[b] === true);
    });
    return dead.length === 2 ? dead : [];
  };
  [...new Set(games.map(m => m.matchupPeriodId))].filter(w => w > regEnd).forEach(w => {
    const dead = new Set(filler(w)), plays = new Set();
    at(w).forEach(m => { if (!dead.has(m)) { plays.add(m.home.teamId); plays.add(m.away.teamId); } });
    out[w] = new Set((teamIds || []).filter(id => !plays.has(id)));
  });
  return out;
}
/* Does a roster week count toward tenure (roster weeks, starts)?
   Never before the player's game has kicked off (no stat line yet -- and a bye
   has none at all), never from the IR slot.
   2026 on: the player was out if he was projected 0 that week, the same rule
   Lineup IQ uses. A player can play and record nothing, so an empty stat line
   is not "out"; and ESPN's injury status is today's, not that week's.
   Before 2026: the old rule, kept so past seasons keep their numbers. */
const TENURE_OUT_STATUSES = ['OUT', 'INJURY_RESERVE', 'IR', 'SUSPENSION', 'PUP', 'NON_FOOTBALL_INJURY'];
function tenureAvailable(e, week, rules26) {
  const stats = e.playerPoolEntry?.player?.stats || [];
  const wk = stats.find(s => s.statSourceId === 0 && s.scoringPeriodId === week);
  if (!wk || e.lineupSlotId === 21) return false;
  if (rules26) {
    const proj = stats.find(s => s.statSourceId === 1 && s.scoringPeriodId === week);
    return !!proj && Number(proj.appliedTotal) > 0;
  }
  const st = String(e.injuryStatus || e.playerPoolEntry?.player?.injuryStatus || '').toUpperCase();
  return !TENURE_OUT_STATUSES.includes(st);
}
/* ── GAMES THE COMMISSIONER HAS STILL TO FIX IN ESPN (user 12-15) ───────────
   Week 15 of 2026: the league plays Silly Willys v Mulligans and Miners v
   Lebron's 3rd Leg. ESPN drew Silly Willys v Lebron's and Miners v Mulligans,
   and keeps them until the commissioner edits it. Every reply passes through
   here (unwrap), so the page, the live poller, the bet settler and the archives
   all see the league's games.

   Whole sides move, rosters and points with them. It acts only while ESPN shows
   the pairing listed as `espn`. Once ESPN has the league's games this only keeps
   them the same way round, so a bet keeps its name (wk15-9-7-ml). If ESPN shows
   anything else, the commissioner has decided otherwise and ESPN stands. */
const LEAGUE_GAMES = { 2026: { 15: { league: [[6, 2], [9, 7]], espn: [[6, 7], [9, 2]] } } };
function leagueGames(data) {
  const fixes = data && Array.isArray(data.schedule) && LEAGUE_GAMES[data.seasonId];
  if (!fixes) return data;
  const name = pairs => pairs.map(p => [...p].sort((a, b) => a - b).join('-')).sort().join(' ');
  Object.keys(fixes).forEach(wk => {
    const { league, espn } = fixes[wk], ids = new Set(league.flat());
    const games = data.schedule.filter(m => m && m.home && m.away && m.matchupPeriodId === Number(wk)
      && (ids.has(m.home.teamId) || ids.has(m.away.teamId)));
    const now = name(games.map(m => [m.home.teamId, m.away.teamId]));
    if (now !== name(espn) && now !== name(league)) return;
    const side = {};
    games.forEach(m => { side[m.home.teamId] = m.home; side[m.away.teamId] = m.away; });
    const redrawn = now !== name(league);
    league.map(([h, a]) => [games.find(m => m.home.teamId === h || m.away.teamId === h), h, a]).forEach(([m, h, a]) => {
      if (!redrawn && m.home.teamId === h) return;
      m.home = side[h]; m.away = side[a];
      const decided = /^(HOME|AWAY|TIE)$/.test(m.winner || '');
      if (!redrawn) { if (decided && m.winner !== 'TIE') m.winner = m.winner === 'HOME' ? 'AWAY' : 'HOME'; return; }
      /* ESPN's chance to win was against somebody else */
      delete m.home.winProbability; delete m.away.winProbability;
      const d = (m.home.totalPoints || 0) - (m.away.totalPoints || 0);
      if (decided) m.winner = d > 0 ? 'HOME' : d < 0 ? 'AWAY' : 'TIE';
    });
  });
  return data;
}
function passthroughCache(live, scoringPeriodId, data) {
  const asked = parseInt(scoringPeriodId, 10) || 0;
  const now = Number(data && data.status && data.status.latestScoringPeriod) || 0;
  if (asked && now && asked < now) return PAST_CACHE;
  if (asked && now && asked > now) return FUTURE_CACHE;
  if (live) return LIVE_CACHE;
  return asked ? CURRENT_CACHE : SEASON_CACHE;
}
function slimEspn(data, views) {
  if (!data || typeof data !== 'object') return data;
  /* no view list (an internal caller) or no view named (the mTeam default): keep the rosters */
  const keepMatchupRosters = !Array.isArray(views) || !views.length
    || views.some(v => MATCHUP_ROSTER_VIEWS.test(String(v).trim()));
  /* rawLines: a matchup roster keeps the first raw line of each source for livePlayerLeft */
  const slimPlayer = (pl, rawLines) => {
    if (!pl || typeof pl !== 'object') return;
    ESPN_PLAYER_DROP.forEach(k => { delete pl[k]; });
    if (!Array.isArray(pl.stats)) return;
    const firstOf = {};
    pl.stats.forEach(s => {
      if (!s || typeof s !== 'object') return;
      ESPN_ROW_DROP.forEach(k => { delete s[k]; });
      if (!rawLines || firstOf[s.statSourceId]) delete s.stats;
      firstOf[s.statSourceId] = true;
    });
  };
  const slimRoster = (r, rawLines) => {
    ((r && r.entries) || []).forEach(e => {
      if (!e || typeof e !== 'object') return;
      ESPN_ENTRY_DROP.forEach(k => { delete e[k]; });
      const pe = e.playerPoolEntry;
      if (!pe || typeof pe !== 'object') return;
      ESPN_POOL_DROP.forEach(k => { delete pe[k]; });
      slimPlayer(pe.player, rawLines);
    });
  };
  const slimSide = side => {
    if (!side || typeof side !== 'object') return;
    if (side.cumulativeScore) {
      delete side.cumulativeScore.scoreByStat;
      delete side.cumulativeScore.statBySlot;
    }
    Object.keys(side).forEach(k => { if (/^rosterForMatchupPeriod/.test(k)) delete side[k]; });
    if (!keepMatchupRosters) delete side.rosterForCurrentScoringPeriod;
    else slimRoster(side.rosterForCurrentScoringPeriod, true);
  };
  (Array.isArray(data.schedule) ? data.schedule : []).forEach(m => { if (m) { slimSide(m.home); slimSide(m.away); } });
  (Array.isArray(data.teams) ? data.teams : []).forEach(t => {
    if (!t || typeof t !== 'object') return;
    ESPN_TEAM_DROP.forEach(k => { delete t[k]; });
    slimRoster(t.roster, false);
  });
  return data;
}
function slimLive(data, scoringPeriodId, views) {
  if (!data || typeof data !== 'object') return data;
  const week = parseInt(scoringPeriodId, 10) || 0;
  /* no view named is the passthrough's default, mTeam: keep teams then too */
  const wantsTeams = !Array.isArray(views) || !views.length
    || views.some(v => /^m(Roster|Team)$/i.test(String(v).trim()));
  if (!wantsTeams) delete data.teams;
  if (Array.isArray(data.schedule) && week) {
    const wk = data.schedule.filter(m => m && (m.matchupPeriodId || 0) === week);
    if (wk.length) data.schedule = wk;
  }
  return slimEspn(data, views);
}

/* One position's replacement line for every week: the Nth-best score among the
   players at that position with a stat line that week. A bye is not a zero --
   it is not a game -- so a player without a line that week is not in the count.
   Null when fewer than N played. */
function replLinesFrom(players, posId, n, season) {
  const byWeek = {};
  (players || []).forEach(e => {
    const p = (e && e.player) || {};
    if (p.defaultPositionId !== posId) return;
    (p.stats || []).forEach(s => {
      if (s.statSourceId !== 0 || s.statSplitTypeId !== 1 || String(s.seasonId) !== String(season)) return;
      (byWeek[s.scoringPeriodId] || (byWeek[s.scoringPeriodId] = [])).push(Number(s.appliedTotal) || 0);
    });
  });
  const out = {};
  Object.keys(byWeek).forEach(w => {
    const a = byWeek[w].sort((x, y) => y - x);
    out[w] = a.length >= n ? +a[n - 1].toFixed(2) : null;
  });
  return out;
}

/* One team's week under the 2026 lineup rules (see type=lineupiq): the best
   lineup the roster allowed, and how many of the starting spots a bench player
   could have filled were filled by a man in it. */
function liqWeek(entries, w, template, withCalls, o = {}) {
  const SLOT_POS = { 0: [1], 1: [1], 2: [2], 3: [2, 3], 4: [3], 5: [3, 4], 6: [4], 7: [1, 2, 3, 4], 16: [16], 17: [5], 23: [2, 3, 4] };
  const BENCH = [20, 21, 24];
  const ps = (entries || []).map(e => {
    const pl = (e.playerPoolEntry && e.playerPoolEntry.player) || {};
    const st = pl.stats || [];
    const act = st.find(s => s.statSourceId === 0 && s.scoringPeriodId === w);
    const proj = st.find(s => s.statSourceId === 1 && s.scoringPeriodId === w);
    return { pid: e.playerId, pos: pl.defaultPositionId ?? null, slot: e.lineupSlotId, pro: pl.proTeamId,
      /* 210 = games played: projected, and never took the field */
      noShow: !act || !!(act.stats && !(Number(act.stats[210]) > 0)),
      started: !BENCH.includes(e.lineupSlotId), pts: act ? (Number(act.appliedTotal) || 0) : 0,
      proj: proj ? (Number(proj.appliedTotal) || 0) : 0,
      avail: !!proj && Number(proj.appliedTotal) > 0 && e.lineupSlotId !== 21 };
  });
  /* strictest spots first; highest score first, and on a tie the man started */
  const slots = (template || []).slice().sort((a, b) => (SLOT_POS[a]?.length || 9) - (SLOT_POS[b]?.length || 9));
  const pool = ps.filter(p => p.avail).sort((a, b) => b.pts - a.pts || (Number(b.started) - Number(a.started)));
  const best = new Set(); let opt = 0;
  slots.forEach(sl => { const ok = SLOT_POS[sl];
    const p = pool.find(x => !best.has(x.pid) && (!ok || ok.includes(x.pos)));
    if (p) { best.add(p.pid); opt += p.pts; } });
  const starters = ps.filter(p => p.started);
  const act = starters.reduce((s, p) => s + p.pts, 0);
  const bench = ps.filter(p => !p.started && p.avail);
  /* ── THE DEPTH A CALL WAS MADE AGAINST (user 11-24) ──────────────────────────
     A deep bench makes harder calls and leaves more to miss; a thin one makes
     easy calls and leaves little. So each call carries how close the best bench
     option was PROJECTED to the man started (bench minus starter; an empty spot
     is the bench option against nothing), and the week carries what starting
     ESPN's projections would have left on the bench. The app grades calls
     against the league's hit rate on calls that close, and points against the
     projections -- see c4Score. */
  const projSorted = ps.filter(p => p.avail).sort((a, b) => (b.proj - a.proj) || (Number(b.started) - Number(a.started)));
  const byProj = new Set(); let projAct = 0;
  slots.forEach(sl => { const ok = SLOT_POS[sl];
    const p = projSorted.find(x => !byProj.has(x.pid) && (!ok || ok.includes(x.pos)));
    if (p) { byProj.add(p.pid); projAct += p.pts; } });
  /* ── WHAT EACH MISS COST (user 12-17) ──────────────────────────────────────────
     Every man started who is not in the best lineup is set beside one bench man
     who is, same position first, so the differences add up to the week's missed
     points and no point is counted twice. The cost is that difference times the
     chance the projections gave the bench man of outscoring him (o.chance, see
     liqCurve): benching a man projected level costs half, benching the clear
     favourite nearly all of it.

     A SPOT NOBODY COULD SCORE IN -- out, on a bye (projected 0) or empty -- is
     always a wrong call, bench or no bench: somebody could have been picked up
     in the week. It comes back in `gone`, [week, positions, bench man's points
     or null], for the app to charge in full against that or the replacement
     line, whichever is more; the league is taken to get these right every time,
     so they carry no allowance.

     NOT HIS FAULT, so not a call at all:
       hurt   projected, then never took the field: it happened after lineups locked
       late   ruled out once every bench option had already played (LIQ_LATE)
       won    the win was already locked when the last man who could have
              filled the spot kicked off: sitting him was the right move */
  const chance = o.chance || (() => 0.5);
  const inn = [...best].map(pid => ps.find(p => p.pid === pid)).filter(p => !p.started);
  let outs = starters.filter(p => !best.has(p.pid)); const pairOf = new Map();
  outs = outs.filter(x => { const i = inn.findIndex(b => b.pos === x.pos); if (i < 0) return true; pairOf.set(x.pid, inn.splice(i, 1)[0]); return false; });
  outs.sort((a, b) => a.pts - b.pts); inn.sort((a, b) => b.pts - a.pts);
  outs.forEach(x => { const b = inn.shift(); if (b) pairOf.set(x.pid, b); });
  const locked = alts => {
    if (!o.kick || !o.opp || !alts.length) return false;
    const last = Math.max(...alts.map(b => o.kick[b.pro] || 0)); if (!last) return false;
    const side = l => { let sum = 0, left = 0;
      l.forEach(p => { if ((o.kick[p.pro] || 0) >= last) left++; else sum += p.pts; }); return { sum, left }; };
    const me = side(starters), him = side(o.opp);
    return !him.left && me.sum > him.sum;
  };
  const used = new Set(), skip = new Set(), norm = []; let decisions = 0, correct = 0, exc = 0; const gaps = [], gone = [], two = [], calls = [];
  const row = p => (p ? [p.pid, p.pts, p.proj] : null), c3 = v => +v.toFixed(3);
  slots.forEach(sl => { const ok = SLOT_POS[sl];
    const s = starters.find(p => p.slot === sl && !used.has(p.pid));
    if (s) used.add(s.pid);
    const alts = bench.filter(b => !ok || ok.includes(b.pos));
    const dead = !s || !(s.proj > 0);
    const spare = s ? -1 : inn.findIndex(b => !ok || ok.includes(b.pos));
    const pair = s ? pairOf.get(s.pid) || null : spare < 0 ? null : inn.splice(spare, 1)[0];
    const miss = pair ? pair.pts - (s ? s.pts : 0) : 0;
    const why = s && !dead && s.noShow ? 'hurt' : s && dead && o.late && o.late.includes(s.pid) ? 'late' : dead && locked(alts) ? 'won' : '';
    if (why) { exc += miss; if (pair) skip.add(pair.pid); if (withCalls && alts.length) calls.push({ sl, s: row(s), b: row(pair), ex: why }); return; }
    if (dead) { if (pair) skip.add(pair.pid);
      decisions++; gone.push([w, s ? [s.pos] : ok || [], pair ? pair.pts : null]);
      if (withCalls) calls.push({ sl, s: row(s), b: row(pair), ok: 0, g: null, gone: s ? [s.pos] : ok || [] });
      return;
    }
    norm.push({ sl, s });
  });
  /* ── ONE CALL PER BENCH MAN, AGAINST THE PERFECT LINEUP (user 12-18) ─────────────
     Starting 3 of 4 backs is one choice: who sits. So each available bench man who
     could have filled a starting spot is one call, graded by the best lineup: it
     sat him too -- right; it started him -- a miss. A miss is set against the
     starter the best lineup drops for him (pairOf) and costs the points between
     them x his chance on that spot's odds, so the misses add up to the best
     lineup minus the one set. A right one is set against the starter he came
     closest to replacing on each spot's odds: the hardest call he passed on.
     A bench man paired with a spot nobody could score in, or one that was not
     his fault, is counted at that spot instead. On the card a call carries `mv`
     when the man the best lineup drops is at a spot he could not play himself
     (a TE at TE: the TE at FLEX moves over and the WR takes FLEX). */
  const kOf = sl => (o.curves && o.curves[sl]) || null;
  bench.forEach(b => {
    if (skip.has(b.pid)) return;
    const opts = norm.filter(x => (SLOT_POS[x.sl] || []).includes(b.pos));
    if (!opts.length) return;
    const edge = x => (kOf(x.sl) || 1) * (b.proj - x.s.proj);
    const right = !best.has(b.pid); let rival, cost = 0;
    if (!right) { rival = norm.find(x => pairOf.get(x.s.pid) === b); if (!rival) return;
      cost = c3((b.pts - rival.s.pts) * chance(b.proj, rival.s.proj, rival.sl)); }
    else rival = opts.reduce((m, x) => (edge(x) > edge(m) ? x : m));
    decisions++; if (right) correct++;
    const gap = +(b.proj - rival.s.proj).toFixed(2), kk = kOf(rival.sl), d = kk ? c3(kk * gap) : null;
    gaps.push(d == null ? [gap, right ? 1 : 0, cost] : [gap, right ? 1 : 0, cost, d]);
    if (withCalls) calls.push({ sl: rival.sl, s: row(rival.s), b: row(b), ok: right ? 1 : 0, g: gap, ...(d == null ? {} : { d }), c: cost,
      ...(opts.includes(rival) ? {} : { mv: 1 }) });
  });
  /* ── THE PERFECT LINEUP, SPOT BY SPOT, FOR THE CARD (user 12-18) ──────────────
     Tap a week and the card shows the best lineup beside the one set:
     [spot, man started there, best lineup's man there], [pid, pts, proj] or
     null, QB to K with FLEX after TE. At each spot (strictest first) the best
     lineup keeps the man started there, then takes a bench man, then moves one
     over from another spot, so a swap reads as who went in for whom. */
  let lineup = null;
  if (withCalls) {
    const ORDER = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 23: 8, 16: 9, 17: 10 }, at = {};
    const left = [...best].map(pid => ps.find(p => p.pid === pid));
    slots.forEach(sl => { const ok = SLOT_POS[sl];
      const fit = left.filter(p => !ok || ok.includes(p.pos));
      const p = fit.find(x => x.started && x.slot === sl) || fit.find(x => !x.started) || fit[0];
      if (p) { left.splice(left.indexOf(p), 1); (at[sl] || (at[sl] = [])).push(p); } });
    lineup = [];
    [...new Set(template)].sort((a, b) => (ORDER[a] ?? 99) - (ORDER[b] ?? 99)).forEach(sl => {
      const mine = starters.filter(p => p.slot === sl), perf = at[sl] || [], fresh = perf.filter(p => !mine.includes(p));
      template.filter(x => x === sl).forEach((_, i) => { const st = mine[i] || null;
        lineup.push([sl, row(st), row(st && perf.includes(st) ? st : fresh.shift() || null)]); });
    });
  }
  /* excused points leave both sides: not his miss, and his gain is what it was */
  return { decisions, correct, opt: +opt.toFixed(2), act: +act.toFixed(2), missed: +(Math.max(opt - act, 0) - exc).toFixed(2),
    projMissed: +(Math.max(opt - projAct, 0) - exc).toFixed(2), gaps, gone, two, ...(withCalls ? { calls, lineup } : {}) };
}
/* ── HOW OFTEN THE HIGHER PROJECTED MAN REALLY WINS (user 12-17) ─────────────────
   One curve through every pair of rostered men at the same position in the same
   week this season: 1 / (1 + e^(-k x gap)), k fitted to who outscored whom. Level
   projections are a coin flip; on 2026's 34,000 pairs two points is 57% and nine
   is 80%. Nothing in it is anybody's choice of number. */
function liqCurve(weeks) {
  const pairs = [];
  weeks.forEach(({ week, data }) => { const by = {};
    (data.teams || []).forEach(t => ((t.roster && t.roster.entries) || []).forEach(e => {
      const pl = (e.playerPoolEntry && e.playerPoolEntry.player) || {}, st = pl.stats || [];
      const a = st.find(s => s.statSourceId === 0 && s.scoringPeriodId === week), p = st.find(s => s.statSourceId === 1 && s.scoringPeriodId === week);
      if (a && p && Number(p.appliedTotal) > 0) (by[pl.defaultPositionId] || (by[pl.defaultPositionId] = [])).push([Number(p.appliedTotal), Number(a.appliedTotal) || 0]);
    }));
    Object.values(by).forEach(l => l.forEach((a, i) => { for (let j = i + 1; j < l.length; j++) { const b = l[j];
      if (a[0] === b[0] || a[1] === b[1]) continue;
      pairs.push(Math.abs(a[0] - b[0]), (a[0] > b[0]) === (a[1] > b[1]) ? 1 : 0); } }));
  });
  let k = 0;
  for (let n = 0; n < 25; n++) { let g = 0, h = 0;
    for (let i = 0; i < pairs.length; i += 2) { const x = pairs[i], q = 1 / (1 + Math.exp(-k * x)); g += (pairs[i + 1] - q) * x; h += q * (1 - q) * x * x; }
    if (!h) break; const d = g / h; k += d; if (Math.abs(d) < 1e-7) break; }
  return k;
}
/* ── EACH SPOT'S OWN ODDS (user 12-18) ─────────────────────────────────────────────
   liqCurve's curve, fitted once per starting spot on the men who could fill it
   (FLEX pools RB, WR and TE). Projections are far surer at some spots than others:
   in 2026 a bench defense projected 4 behind outscored the starter 22% of the
   time, a bench quarterback 4 behind 40%, and kicker projections told almost
   nothing. What a miss cost and how close a call was both read off these. */
function liqCurves(weeks, slotPos, slots) {
  const byW = weeks.map(({ week, data }) => { const by = {};
    (data.teams || []).forEach(t => ((t.roster && t.roster.entries) || []).forEach(e => {
      if (e.lineupSlotId === 21) return;
      const pl = (e.playerPoolEntry && e.playerPoolEntry.player) || {}, st = pl.stats || [];
      const a = st.find(x => x.statSourceId === 0 && x.scoringPeriodId === week), p = st.find(x => x.statSourceId === 1 && x.scoringPeriodId === week);
      if (a && p && Number(p.appliedTotal) > 0) (by[pl.defaultPositionId] || (by[pl.defaultPositionId] = [])).push([Number(p.appliedTotal), Number(a.appliedTotal) || 0]);
    }));
    return by; });
  const out = {};
  [...new Set(slots)].forEach(sl => { const ok = slotPos[sl]; if (!ok) return;
    const pairs = [];
    byW.forEach(by => { const l = ok.flatMap(pos => by[pos] || []);
      l.forEach((a, i) => { for (let j = i + 1; j < l.length; j++) { const b = l[j];
        if (a[0] === b[0] || a[1] === b[1]) continue;
        pairs.push(Math.abs(a[0] - b[0]), (a[0] > b[0]) === (a[1] > b[1]) ? 1 : 0); } }); });
    let k = 0;
    for (let n = 0; n < 30; n++) { let g = 0, h = 0;
      for (let i = 0; i < pairs.length; i += 2) { const x = pairs[i], q = 1 / (1 + Math.exp(-k * x)); g += (pairs[i + 1] - q) * x; h += q * (1 - q) * x * x; }
      if (!h) break; const d = g / h; k += d; if (Math.abs(d) < 1e-8) break; }
    if (k > 0) out[sl] = +k.toFixed(4); });
  return out;
}
/* ── PAST THE LINE, NOT A CALL (user 12-18) ──────────────────────────────────────────
   The league draws it. Of every start this season of a man projected below a bench
   option, the boldest -- the furthest behind on his own spot's odds -- sets the
   line: a starter favoured by more than that, on his spot's odds, was not a
   choice anybody in the league would have made the other way, so it is not a
   call, right or wrong. In 2026 the four boldest, at four different spots, all
   had about a 1 in 3 chance. A start against the projections is always a call.
   Takes the season's teams and the asked-for team's weeks, drops those calls,
   and gives the line as the bench man's chance, and in points at each spot. */
function liqLine(teams, callWeeks, curves) {
  const all = Object.values(teams).flatMap(b => b.gaps || []);
  const bold = Math.max(0, ...all.filter(g => g[3] != null && g[3] > 0).map(g => g[3]));
  if (!(bold > 0)) return null;
  const far = d => d != null && d < -bold;
  Object.values(teams).forEach(b => { const keep = [];
    (b.gaps || []).forEach(g => { if (far(g[3])) { b.decisions--; if (g[1]) b.correct--; } else keep.push(g); });
    b.gaps = keep; });
  (callWeeks || []).forEach(cw => { cw.calls = cw.calls.map(c => (far(c.d) ? { ...c, ex: 'far' } : c)); });
  const pts = {}; Object.keys(curves).forEach(sl => { pts[sl] = +(bold / curves[sl]).toFixed(1); });
  return { pct: +(100 / (1 + Math.exp(bold))).toFixed(1), pts };
}
/* ── RULED OUT TOO LATE TO SWAP ────────────────────────────────────────────────────
   Season, week, players. ESPN keeps no record of WHEN a man was ruled out, so
   each of these is checked by hand: his own game was the last one left and every
   bench man who could have had the spot had already played. 2026 week 5, DJ
   Moore: inactive 90 minutes before the Monday night game. */
const LIQ_LATE = { 2026: { 5: [3915416] } };
