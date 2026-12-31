// Service worker for the GFL dashboard PWA.
// SHELL (HTML/JS/CSS/icons): NETWORK-FIRST — always load the latest build when
// online, fall back to cache only when offline. This prevents the installed
// app from getting stuck on an old cached version.
// STATIC DATA (/data/*.json): the season being played is network-first (it is
// still being written); finished seasons are stale-while-revalidate.
// TEAM LOGOS (/api/espn?type=logo): cache-first, from a cache that survives
// a version bump, refreshed behind the scenes once a week.
// LIVE DATA (the rest of /api/*) and cross-origin: straight to the network.
const CACHE = 'gfl-v1163';
// The archive lives in its own cache, deliberately NOT carrying the version.
// Every bump of CACHE wipes every other cache on activate, and the shell is
// bumped on every user-facing change — so a season file that has not altered
// since 2022 was being re-downloaded after each deploy. That is ~3.7MB across
// forty requests today, and it grows by about 715KB a season. Keeping it out of
// the versioned cache means an app update costs the shell and nothing else.
const DATA_CACHE = 'gfl-data-v1';
// Logos, the same way and for a stronger reason. They came through the logo
// proxy with a day's browser cache and nothing else: the worker let every
// /api/ request go straight to the network, so a phone that had shown the
// same twelve crests a hundred times asked for them again whenever the HTTP
// cache let go -- and an installed iPhone app lets go often. Half a megabyte
// of PNGs, some of them 1200px wide for a 28px circle, and one cold proxy
// miss measured at ten seconds. Served from here they are there on the first
// frame of every page after the first visit, deploy or no deploy.
//
// A logo's URL changes when its manager changes it, so a cached one is never
// wrong for long; it is still refetched in the background once it is a week
// old. Player headshots go through the same proxy and land here too, so the
// cache is held to the newest LOGO_MAX entries.
const LOGO_CACHE = 'gfl-logo-v1';
const LOGO_FRESH_MS = 7 * 86400000;
const LOGO_MAX = 500;
const APP_SHELL = [
  '/', '/index.html', '/app.js', '/config.js',
  '/manifest.webmanifest', '/logo.png',
  '/theme/site/theme.css',
  '/playoffs.js', '/playoffs.css', '/rootfor.js', '/rootfor.css', '/awards.js', '/awards.css', '/whatif.js', '/whatif.css',
  /* the icons, kept with the app: from the outside server they went blank whenever it was slow as the app opened (12-03) */
  '/vendor/fa/css/all.min.css', '/vendor/fa/webfonts/fa-solid-900.woff2', '/vendor/fa/webfonts/fa-regular-400.woff2',
  '/vendor/fa/webfonts/fa-brands-400.woff2', '/vendor/fa/webfonts/fa-v4compatibility.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(APP_SHELL).catch(() => {})));
  self.skipWaiting();
});

self.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys
        .filter((k) => k !== CACHE && k !== DATA_CACHE && k !== LOGO_CACHE)
        .map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

/* A logo: from the cache if it is there (refreshed behind the scenes once a
   week old), otherwise from the network into the cache. Only a real image is
   kept -- a 502 from a host that is down should fall back to the initials
   this time and be asked for again next time, not be served for a week. */
async function logoRespond(e, request) {
  const cache = await caches.open(LOGO_CACHE);
  const fetchInto = async () => {
    const res = await fetch(request);
    if (res && res.status === 200 && /^image\//i.test(res.headers.get('content-type') || '')) {
      await cache.put(request, res.clone());
      const keys = await cache.keys();
      if (keys.length > LOGO_MAX) await Promise.all(keys.slice(0, keys.length - LOGO_MAX).map((k) => cache.delete(k)));
    }
    return res;
  };
  const hit = await cache.match(request);
  if (hit) {
    const at = Date.parse(hit.headers.get('date') || '') || 0;
    if (Date.now() - at > LOGO_FRESH_MS) e.waitUntil(fetchInto().catch(() => {}));
    return hit;
  }
  try { return await fetchInto(); } catch (err) { return Response.error(); }
}

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin && url.pathname === '/api/espn'
      && url.searchParams.get('type') === 'logo') {
    e.respondWith(logoRespond(e, request));
    return;
  }
  if (url.pathname.startsWith('/api/')) return;      // live data: network
  if (url.pathname.startsWith('/bg/')) return;       // background media: native (range requests)
  if (url.origin !== self.location.origin) return;    // cross-origin: browser handles

  // Static archived data, in the cache that survives a version bump.
  //
  // A FINISHED season's file never changes again, so it is served straight from
  // cache and refreshed behind the scenes — that is the whole point of keeping
  // this cache off the version, and it saves re-downloading megabytes of
  // settled history on every deploy.
  //
  // THE SEASON BEING PLAYED IS NOT THAT. transactions-<current>.json is
  // rewritten by the archiver twice a week and weekly-<current>.json after
  // every week; stale-while-revalidate hands back the PREVIOUS copy and only
  // repairs itself on the load after. That is how the waiver bids captured on
  // Sunday were still reading as an empty file on Monday — the archive was
  // right, the page was a run behind, and nothing looked broken. Two loads to
  // see a number that already exists is not a cache, it is a bug with a
  // fallback. The current season goes network-first, cache only when the
  // network cannot answer.
  if (url.pathname.startsWith('/data/')) {
    e.respondWith((async () => {
      const cache = await caches.open(DATA_CACHE);
      // NFL seasons are named for the year they start, and roll over in March.
      const now = new Date();
      const live = String(now.getUTCMonth() >= 2 ? now.getUTCFullYear() : now.getUTCFullYear() - 1);
      const isLive = url.pathname.includes(live);
      if (isLive) {
        try {
          /* no-cache (it was no-store; both force the server to be asked,
             and no-cache lets an unchanged file come back as a bodiless 304),
             or this is not actually network-first. Vercel serves
             these with max-age=300, so a plain fetch here is answered by the
             browser HTTP cache for five minutes and the worker faithfully
             stores that stale copy — which looked exactly like the bug it was
             meant to fix. The shell branch below has always done this, for the
             same reason. */
          const res = await fetch(request, { cache: 'no-cache' });   // asked every time; an unchanged file is a 304
          if (res && res.status === 200) { cache.put(request, res.clone()); return res; }
        } catch (err) { /* offline: fall through to whatever was kept */ }
        return (await cache.match(request)) || Response.error();
      }
      const cached = await cache.match(request);
      const net = fetch(request).then((res) => {
        if (res && res.status === 200) cache.put(request, res.clone());
        return res;
      }).catch(() => null);
      return cached || (await net) || cache.match('/');
    })());
    return;
  }

  // App shell + everything else same-origin: network-first WITH A TIMEOUT.
  //
  // HTML/JS/CSS/manifest are fetched with cache:'no-store' so a stale HTTP-cache
  // copy can never be handed back to an installed home-screen app. That part
  // stays. What did not work was waiting on it forever: index.html and app.js
  // are about 430KB gzipped between them, and they were downloaded in full on
  // EVERY open — not just after a deploy — with the cached copy used only if the
  // network actually threw. On a phone on a bad signal that is the whole of the
  // "it takes forever to load" complaint, and it happens before a line of the
  // app has run.
  //
  // So the network gets SHELL_TIMEOUT_MS to answer. Past that, whatever is in
  // the cache is served and the request is left running, so the new build lands
  // in the cache and is what opens next time. The app is never STUCK on an old
  // version — which is what network-first was protecting — it is at most one
  // load behind, and only on a connection too slow to have delivered the new one
  // in a second and a half anyway.
  //
  // Nothing is served from cache before the network has had its chance, and a
  // cold cache still waits: there is nothing else to show.
  const SHELL_TIMEOUT_MS = 1500;
  //
  // AND ASKED, NOT RE-DOWNLOADED. 'no-store' fetched all of it on every open:
  // app.js and index.html are ~690KB compressed, every open, every phone,
  // whether or not anything had changed. 'no-cache' still asks the server
  // every time -- a stale copy still cannot be handed back -- but it asks with
  // the copy's ETag, and an unchanged build answers 304 with no body (checked
  // against Vercel: 0 bytes). A deploy changes the ETag and the new build
  // comes down in full, exactly as before.
  const bustable = /\.(?:html|js|css|webmanifest|json)$/.test(url.pathname)
    || url.pathname === '/' || request.mode === 'navigate';
  /* A SCRIPT ASKED FOR BY WHAT IS IN IT (?v=, the Seasons page's) never changes under
     that name. The copy kept is the right one; asking again would hand a page out of
     the cache the next version's file, and it would run half old and half new. */
  const named = url.searchParams.has('v') && url.pathname.endsWith('.js');
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (named) { const kept = await cache.match(request); if (kept) return kept; }
    const net = (async () => {
      let res;
      if (bustable) {
        try { res = await fetch(request, { cache: 'no-cache' }); }
        catch (e2) { res = await fetch(request); }
      } else {
        res = await fetch(request);
      }
      if (res && res.status === 200 && res.type === 'basic') cache.put(request, res.clone());
      return res;
    })();
    const cached = await cache.match(request);
    if (!cached) {
      try { return await net; } catch (err) { return (named && await cache.match(request, { ignoreSearch: true })) || cache.match('/'); }   /* a script that can't be had: the same file's older copy, not a page */
    }
    const settled = await Promise.race([
      net.catch(() => null),
      new Promise((r) => setTimeout(() => r(null), SHELL_TIMEOUT_MS)),
    ]);
    if (settled) return settled;
    // Still in the air, or it failed. Serve what we have and let it finish
    // writing to the cache for next time; an unhandled rejection here would be
    // reported against the worker.
    net.catch(() => {});
    return cached;
  })());
});
