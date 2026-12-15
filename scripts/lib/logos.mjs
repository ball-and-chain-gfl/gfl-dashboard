/* A TEAM'S CREST, KEPT AS A PICTURE.
 *
 * A season file holds the address of each logo, and most of those are uploads
 * ESPN throws away once the team changes it: two of 2025's were gone by
 * December. This keeps the picture itself in public/data/logos, with
 * logos.json saying which address each one stands for; app.js (proxyLogo)
 * uses the saved one whenever there is one. */
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const EXT = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/jpg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
export const logoKey = u => String(u || '').replace(/^http:\/\//i, 'https://');

export async function saveLogos(teams, { base, out, say = console.log }) {
  const dir = path.join(out, 'logos'), mapFile = path.join(out, 'logos.json');
  let map = {}; try { map = JSON.parse(fs.readFileSync(mapFile, 'utf8')); } catch {}
  const before = JSON.stringify(map), files = new Set(), dead = [];
  for (const t of teams) {
    const url = logoKey(t.logo); if (!/^https:/i.test(url)) continue;
    const name = String(t.name || '').trim();
    if (map[url] && fs.existsSync(path.join(dir, map[url]))) { files.add(`logos/${map[url]}`); continue; }
    let buf = null, ext = '';
    for (let a = 0; a < 2 && !buf; a++) try {
      const r = await fetch(`${base}?type=logo&url=${encodeURIComponent(url)}`);
      ext = EXT[String(r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase()] || '';
      if (r.ok && ext) buf = Buffer.from(await r.arrayBuffer());
    } catch {}
    /* an svg is a document, and this one would be served from our own address */
    if (buf && ext === 'svg' && /<script|\son\w+\s*=|javascript:/i.test(buf.toString('utf8'))) buf = null;
    if (!buf || buf.length < 100 || buf.length > 3e6) { dead.push(name); say(`logo: ${name} could not be saved`); continue; }
    const id = `${crypto.createHash('sha256').update(url).digest('hex').slice(0, 12)}.${ext}`;
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, id), buf);
    map[url] = id; files.add(`logos/${id}`);
    say(`logo: ${name} saved (${Math.round(buf.length / 1024)} KB)`);
  }
  if (JSON.stringify(map) !== before) fs.writeFileSync(mapFile, JSON.stringify(map, null, 1) + '\n');
  return { files: [...files].sort(), dead };
}
