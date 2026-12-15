/* THE SEASON'S FINAL NUMBERS, READ OFF THE SITE ITSELF.
 *
 * The Coaching Metric and the Leaderboards are worked out in the page, from
 * rules that change between seasons. Working them out a second time in here
 * would be a second answer, so this opens the real page in a headless browser,
 * waits for it to settle, and writes down what it says.
 *
 * It runs on scripts/preview.mjs, which serves this repo's own page and data
 * and answers every database write itself, so nothing here can touch the
 * league's records. */
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const wait = ms => new Promise(r => setTimeout(r, ms));
const BROWSERS = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'];

/* Runs in the page. Everything it calls is the page's own. */
const READ = season => `(async () => {
  const until = async (f, ms, what) => { const t = performance.now(); for (;;) { let v; try { v = f(); } catch (e) {} if (v) return v;
    if (performance.now() - t > ms) throw new Error('the page never got to: ' + what); await new Promise(r => setTimeout(r, 250)); } };
  await until(() => _cmBreakdownSeason && _teams.length, 90000, 'a loaded season');
  if (String(getSeason()) !== '${season}') { await until(() => [...document.getElementById('season-select').options].some(o => o.value === '${season}'), 30000, 'season ${season} in the list');
    document.getElementById('season-select').value = '${season}'; await loadDashboard(); }
  await until(() => _cmBreakdownSeason === '${season}' && _teams.length, 60000, 'season ${season}');
  await cmTradesLanded('${season}');
  const snap = () => JSON.stringify({ s: _scores, b: _breakdown }, (k, v) => v instanceof Set ? [...v] : v);
  for (let same = 0, was = ''; same < 3;) { const now = snap(); same = now === was ? same + 1 : 0; was = now; await new Promise(r => setTimeout(r, 1500)); }
  await betLeague();
  if (!_bkProfiles) { const r = await gflListProfiles(true); if (r) { _bkProfiles = r; _cpRows = r; } }
  await until(() => _betsAll && _bkProfiles, 30000, 'the bets and the picks');
  try { if (_tourWins == null) await tourWinsPoll(); } catch (e) {}
  const num = v => typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : null;
  const leaderboards = ldRows().map(r => { const b = ldBets(r.ids), k = ldPickRecord(r.prof), m = ldBucks(r.ids, r.prof);
    return { teamId: r.teamId, owner: r.owner, name: r.name, ballKnowledge: num(bkIQFor(r.teamId)), picks: { won: k.w, lost: k.l },
      bets: { placed: b.n, won: b.won, lost: b.lost, open: b.open, staked: num(b.staked), returned: num(b.back), net: num(b.net) },
      bank: num(typeof m === 'number' ? m : m && (m.have ?? m.bal ?? m.balance)) }; });
  return JSON.stringify({ cm: { season: '${season}', mode: _cmMode, scores: _scores, breakdown: _breakdown }, leaderboards },
    (k, v) => v instanceof Set ? [...v] : v);
})()`;

export async function siteFinal(season, { data, port = 5179 } = {}) {
  const bin = BROWSERS.find(b => b && fs.existsSync(b));
  if (!bin) throw new Error('no browser to read the site with');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gfl-final-'));
  const kids = [];
  try {
    const srv = spawn(process.execPath, [fileURLToPath(new URL('../preview.mjs', import.meta.url))], {
      env: { ...process.env, PORT: String(port), GFL_DATA: data || '', ...(process.env.GFL_BASE ? { GFL_LIVE: new URL(process.env.GFL_BASE).origin } : {}) }, stdio: 'ignore' });
    kids.push(srv);
    const url = `http://localhost:${port}/?out`;
    for (let i = 0; i < 40; i++) { try { if ((await fetch(url)).ok) break; } catch {} await wait(250); }
    const web = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${tmp}`, '--no-first-run', '--no-sandbox',
      '--disable-gpu', '--mute-audio', '--window-size=390,844', 'about:blank'], { stdio: 'ignore' });
    kids.push(web);
    const portFile = path.join(tmp, 'DevToolsActivePort');
    for (let i = 0; i < 80 && !fs.existsSync(portFile); i++) await wait(250);
    const dbg = fs.readFileSync(portFile, 'utf8').split('\n')[0].trim();
    const page = (await (await fetch(`http://127.0.0.1:${dbg}/json`)).json()).find(t => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('could not reach the browser')); });
    let seq = 0; const waiting = new Map();
    ws.onmessage = m => { const d = JSON.parse(m.data); if (waiting.has(d.id)) { waiting.get(d.id)(d); waiting.delete(d.id); } };
    const cdp = (method, params = {}) => new Promise(ok => { const id = ++seq; waiting.set(id, ok); ws.send(JSON.stringify({ id, method, params })); });
    await cdp('Page.enable');
    /* a frozen copy of these numbers must not be what the numbers are read from */
    await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `window.__cmFresh=true;` });
    await cdp('Page.navigate', { url });
    await wait(1500);
    const r = await Promise.race([cdp('Runtime.evaluate', { expression: READ(season), awaitPromise: true, returnByValue: true }),
      wait(240000).then(() => ({ result: { exceptionDetails: { text: 'took too long' } } }))]);
    ws.close();
    const bad = r.result && r.result.exceptionDetails;
    if (bad || !r.result || !r.result.result) throw new Error((bad && ((bad.exception && bad.exception.description) || bad.text)) || 'no answer from the page');
    return JSON.parse(r.result.result.value);
  } finally {
    kids.forEach(k => { try { k.kill(); } catch {} });
    await wait(600);
    try { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {}
  }
}
