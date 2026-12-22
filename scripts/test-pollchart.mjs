/* THE COACHES' POLL CHART.
 *
 * Two things this holds down. The PALETTE is the standings now rather than
 * twelve arbitrary hues, so the ordering of the ramp is load-bearing: if it
 * ever stops running blue at the top to red at the bottom, the chart is
 * quietly lying about who is winning the room. And the AXIS is the whole
 * season from week one, not just the weeks archived so far, so the chart has
 * to draw seventeen columns on a day when exactly one of them has any data.
 */
import { lifter, assemble } from './lib/lift.mjs';

const M = assemble(lifter(new URL('../public/app.js', import.meta.url)), [
  'const BASE=',
  'function proxyLogo(url){',
  'function teamInitials(name){',
  'const REGULAR_SEASON_END=',
  'function regEndOf(season){',
  /* pollRankNow and pollChartHTML read the merged view — archive plus a week
     every manager has already voted in — so the harness carries it too. With
     _cpRows null below it short-circuits to the archive alone, which is what
     every assertion in sections 1-3 is about. */
  /* playoff weeks are ranked by seed and the season ends on its final standings (user 12-22) */
  'const pollSeason=',
  'const pollRegEnd=',
  'function pollSeedEntry(){',
  'function pollSeedWeeks(){',
  'function pollFinalRanks(sn){',
  'function pollLiveWeekEntry(){',
  'function pollWeeksData(){',
  'const pollWeeks=',
  'const pollChartWeeks=',
  'const POLL_RAMP=',
  'function pollRampColor(rank,n){',
  'function pollRankNow(){',
  'function pollChartRankEnd(){',
  'function pollColor(teamId){',
  'const pollTeam=',
  'function pollLogoOf(teamId){',
  'function pollSeasonWeeks(){',
  'function pollChartHTML(){',
], ['pollChartHTML', 'pollRampColor', 'pollSeasonWeeks', 'pollColor', 'pollRankNow',
    'POLL_RAMP', 'setUp', 'setLogo', 'pollLogoOf', 'setPlayoffs', 'setFinal', 'pollWeeksData'], `
/* the playoffs: the regular season over, the seed table, the live week, the season done */
let _regOver=false, _seedT=[], _wk=1, _done=false;
const poRegOver=()=>_regOver, poSeedTable=()=>_seedT, poSeasonDone=()=>_done, poFinalWeek=()=>17, cpWeek=()=>_wk;
const getSeason=()=>'2026';
function setPlayoffs(seeds,wk,done){ _regOver=!!seeds; _wk=wk||1; _done=!!done;
  _seedT=(seeds||[]).map((id,i)=>({id,seed:i+1,w:12-i,l:2+i,t:0})); }
function setFinal(order){ const T={}; order.forEach((id,i)=>{ T[id]={rank:i+1}; }); _seasonMeta['2026'].teams=T; }
let _logoFile={}; let _polls={weeks:{}}, _teams=[], _franchises=[], _ownerMap={};
let _cpRows=null;                 /* no ballots here: archive-only behaviour */
let _seasonMeta={}; const ALL_SEASONS=['2026'];
/* orders: {week: [teamId,...] best first}. regEnd is the regular season
   length; schedMax is how far the SCHEDULE reaches, which in September is the
   regular season and nothing more. */
function setUp(orders,regEnd,nTeams,schedMax){
  const n=nTeams==null?12:nTeams;
  _teams=Array.from({length:n},(_,i)=>({id:i+1,name:'Team '+(i+1)}));
  _franchises=_teams.map(t=>({owner:'o'+t.id,name:t.name,logo:null}));
  _ownerMap={}; _teams.forEach(t=>{_ownerMap[t.id]='o'+t.id;});
  const re=regEnd==null?14:regEnd;
  const sched=[];
  for(let w=1;w<=(schedMax==null?re:schedMax);w++) sched.push({matchupPeriodId:w});
  _seasonMeta={'2026':{schedule:sched,regEnd:re}};
  _polls={weeks:{}};
  Object.entries(orders).forEach(([w,order])=>{
    _polls.weeks[w]={ballots:9,rank:order.map((id,i)=>({teamId:id,rank:i+1,avg:i+1.1}))};
  });
}
/* every fixture franchise starts with no logo, so this is how a test reaches
   the one path that actually calls proxyLogo */
function setLogo(teamId,url){
  const f=_franchises.find(x=>x.owner===_ownerMap[teamId]);
  if(f) f.logo=url;
}
`);

let pass = 0, fail = 0;
const nl = String.fromCharCode(10);
function ok(name, cond, detail) {
  console.log((cond ? '  PASS  ' : '  FAIL  ') + name);
  if (!cond) { if (detail !== undefined) console.log('        ' + detail); fail++; } else pass++;
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const seq = n => Array.from({ length: n }, (_, i) => i + 1);

console.log('1. THE RAMP RUNS BLUE TO RED, IN ORDER');
{
  ok('there is a stop for every place in a twelve team league', M.POLL_RAMP.length === 12);
  ok('every stop is a real six digit colour',
     M.POLL_RAMP.every(c => /^#[0-9a-f]{6}$/.test(c)), M.POLL_RAMP.join(' '));
  ok('first place is the site blue', M.pollRampColor(1, 12) === '#60a5fa');
  ok('last place is the deep red', M.pollRampColor(12, 12) === '#e11d48');
  ok('the site green is on the way through', M.POLL_RAMP.indexOf('#4ade80') > 0);
  ok('and so is the site accent', M.POLL_RAMP.indexOf('#ffb347') > 0);

  /* THE ORDERING IS THE POINT, and the thing that is actually ordered is HUE.
     No single RGB channel is monotone across a spectral ramp -- red dips
     through the cyans before it climbs -- so checking one of those was
     checking the wrong thing. Hue walks steadily down from the blue at 213
     degrees, through green and amber, and past zero into the reds, which is
     why the last two unwrap to negatives rather than jumping to 350. */
  const cols = seq(12).map(r => rgb(M.pollRampColor(r, 12)));
  const hues = cols.map(([r, g, b]) => {
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (!d) return 0;
    const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    const deg = h * 60;
    const pos = (deg + 360) % 360;
    return pos > 300 ? pos - 360 : pos;      // the reds sit just below zero
  });
  ok('hue walks steadily from blue round to red, never back',
     hues.every((h, i) => i === 0 || h < hues[i - 1]), hues.map(h => Math.round(h)).join(','));
  ok('it starts cool', cols[0][2] > cols[0][0] + 100, cols[0].join(','));
  ok('and ends warm', cols[11][0] > cols[11][2] + 100, cols[11].join(','));

  /* neighbours have to be tellable apart -- they are the lines that sit next
     to each other on the chart */
  const gap = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  const worst = cols.slice(1).reduce((m, c, i) => Math.min(m, gap(c, cols[i])), 1e9);
  ok('no two adjacent stops are near-identical', worst > 40, 'closest pair differs by ' + worst);

  /* a league of any size still spans the whole ramp rather than stopping in
     the oranges */
  ok('a ten team league still ends on the deep red', M.pollRampColor(10, 10) === '#e11d48');
  ok('and still starts on the blue', M.pollRampColor(1, 10) === '#60a5fa');
  ok('a fourteen team league interpolates between stops',
     /^#[0-9a-f]{6}$/.test(M.pollRampColor(7, 14)), M.pollRampColor(7, 14));

  ok('a rank off the end of the table clamps rather than going undefined',
     M.pollRampColor(99, 12) === '#e11d48' && M.pollRampColor(0, 12) === '#60a5fa');
  ok('a one team league does not divide by zero',
     /^#[0-9a-f]{6}$/.test(M.pollRampColor(1, 1)));
}

console.log(nl + '2. A TEAM IS COLOURED BY WHERE IT SITS NOW');
{
  /* team 12 climbs from last to first; team 1 falls the other way. The line
     has one colour, and it should be the colour of where it ENDED -- that is
     the end of the chart everybody reads. */
  M.setUp({ 1: seq(12), 2: seq(12).reverse() });
  ok('the latest week is the one that decides', M.pollRankNow()[12] === 1);
  ok('the team on top now draws in blue', M.pollColor(12) === '#60a5fa');
  ok('and the team that fell to last draws in red', M.pollColor(1) === '#e11d48');

  M.setUp({ 1: seq(12) });
  ok('with one week on file it is that week', M.pollColor(1) === '#60a5fa');
  /* a team that has never been ranked still needs a colour rather than
     undefined painted into a stroke attribute */
  ok('a team nobody ranked still gets one', /^#[0-9a-f]{6}$/.test(M.pollColor(99)));
}

console.log(nl + '3. THE WHOLE SEASON IS DRAWN FROM WEEK ONE');
{
  M.setUp({ 1: seq(12) });
  ok('a fourteen week regular season is a fourteen week chart, F after it (user 12-22)',
     M.pollSeasonWeeks() === 14, M.pollSeasonWeeks());

  /* THE BUG THIS FIXES. ESPN publishes the regular season the day the league
     is set up and does not add the playoff brackets until seeding is known --
     so all autumn the schedule stops at 14, and reading the axis off it drew
     a fourteen week chart for a seventeen week season. */
  M.setUp({ 1: seq(12) }, 14, 12, 14);
  ok('a schedule carrying no playoff rows yet is the same chart',
     M.pollSeasonWeeks() === 14, M.pollSeasonWeeks());
  M.setUp({ 1: seq(12) }, 14, 12, 17);
  ok('and a finished season that has them adds no columns for them',
     M.pollSeasonWeeks() === 14, M.pollSeasonWeeks());
  M.setUp({ 1: seq(12) });

  const html = M.pollChartHTML();
  const weekLabels = (html.match(/text-anchor="middle" font-size="10"/g) || []).length;
  ok('all fourteen weeks and F are labelled after one week of voting', weekLabels === 15,
     weekLabels + ' labels');

  /* the ones still to come are dimmed, so the chart shows how much season is
     left instead of ending at the last ballot */
  ok('the week that has been voted on is not dimmed', html.indexOf('opacity="1"') >= 0);
  ok('and the ones still to come are', html.indexOf('opacity="0.5"') >= 0);
  ok('their gridlines are fainter too',
     html.indexOf('opacity="0.22"') >= 0 && html.indexOf('opacity="0.6"') >= 0);

  ok('the rank axis is one row a team', (html.match(/text-anchor="end" font-size="11"/g) || []).length === 12);
  ok('and the week axis says what it is', html.indexOf('>WK<') >= 0);

  /* WITH ONE WEEK ARCHIVED THERE IS NO LINE, ONLY A COLUMN OF CRESTS. That was
     the bug: the chart was 40px wide and twelve teams sat on top of each other
     in it. It has to be a full season wide even with nothing in it. */
  ok('one week of data draws no connecting line', html.indexOf('<polyline') < 0);
  ok('but still draws a dot for every team', (html.match(/<circle/g) || []).length === 12);
}

console.log(nl + '4. IT KEEPS ITS OWN WIDTH AND THE PANEL SCROLLS');
{
  M.setUp({ 1: seq(12) });
  const html = M.pollChartHTML();
  const w = html.match(/class="poll-plot" viewBox="[^"]*" width="(\d+)" height="(\d+)"/);
  ok('the svg is sized in pixels, not stretched to the panel',
     !!w && Number(w[1]) > 600, w ? w[1] : html.slice(0, 200));
  ok('and it is not width="100%" any more', html.indexOf('width="100%"') < 0);
  ok('it sits in the panel that scrolls', html.indexOf('class="poll-chart"') >= 0);

  /* 17 November: the rank numbers are a strip of their own, pinned while the weeks scroll under them */
  const axis = (html.match(/<svg class="poll-axis"[\s\S]*?<\/svg>/) || [''])[0];
  const plot = (html.match(/<svg class="poll-plot"[\s\S]*?<\/svg>/) || [''])[0];
  const nums = [...axis.matchAll(/>(\d+)<\/text>/g)].map(m => +m[1]).join(',');
  ok('the rank numbers are their own strip, one to twelve', nums === seq(12).join(','), nums);
  ok('and the chart that scrolls carries none of them', !/text-anchor="end" font-size="11"/.test(plot));
  const pull = (plot.match(/margin-left:-(\d+)px/) || [])[1], axW = (axis.match(/width="(\d+)"/) || [])[1];
  ok('the chart is pulled back under the strip by exactly its width, so nothing in it moves',
     !!pull && pull === axW, pull + ' vs ' + axW);
  ok('and it says how far across this week reaches, so it can open there', /data-head="\d+"/.test(html));

  /* a shorter season is a narrower chart, which is how an old archived season
     with a ten week regular season stays honest */
  M.setUp({ 1: seq(12) }, 10);
  ok('a ten week regular season is a ten week chart', M.pollSeasonWeeks() === 10, M.pollSeasonWeeks());
  const short = M.pollChartHTML().match(/class="poll-plot" viewBox="[^"]*" width="(\d+)"/);
  ok('and it draws narrower', Number(short[1]) < Number(w[1]), short[1] + ' vs ' + w[1]);

  /* a poll week past all of that still gets a column rather than being drawn
     off the side */
  M.setUp({ 1: seq(12), 18: seq(12) }, 10);
  ok('a poll filed past the regular season is not drawn (user 12-22: no poll in the playoffs)', M.pollSeasonWeeks() === 10, M.pollSeasonWeeks());

  /* a nonsense regular season length falls back rather than drawing a chart
     four pixels wide or four thousand */
  M.setUp({ 1: seq(12) }, 0);
  ok('a zero week season falls back to fourteen', M.pollSeasonWeeks() === 14, M.pollSeasonWeeks());
  M.setUp({ 1: seq(12) }, 99);
  ok('and so does an absurd one', M.pollSeasonWeeks() === 14,
     M.pollSeasonWeeks());
}

console.log(nl + '4b. THE PLAYOFFS ARE SEEDS, THE END IS THE FINAL STANDINGS (user 12-22)');
{
  const J = JSON.stringify, eq = (name, got, want) => ok(name, J(got) === J(want), 'got ' + J(got) + ' want ' + J(want));
  const wks = {}; for (let w = 1; w <= 15; w++) wks[w] = seq(12);
  M.setUp(wks);
  M.setPlayoffs(null, 16);
  eq('before the regular season is over no playoff week is invented, and the week 15 poll on file is dropped',
     Object.keys(M.pollWeeksData()).map(Number).sort((a, b) => a - b).pop(), 14);
  const seeds = [10, 8, 3, 5, 1, 4, 6, 7, 9, 11, 2, 12];
  M.setPlayoffs(seeds, 16);
  const D = M.pollWeeksData();
  eq('weeks 15 and 16, started, are the seeds; 17 is not drawn yet',
     [!!D[15], !!D[16], !!D[17], D[15].seed, D[15].rank.map(e => e.teamId).join()], [true, true, false, true, seeds.join()]);
  eq('the poll actually cast in week 15 is not what week 15 shows', D[15].ballots, 0);
  eq('the badges read the seed', [M.pollRankNow()[10], M.pollRankNow()[12]], [1, 12]);
  let html = M.pollChartHTML();
  eq('but the chart ends at week 14, with F dimmed after it (user 12-22)', [/>F<\/text>/.test(html), (html.match(/<circle/g) || []).length, />15<\/text>/.test(html)], [true, 14 * 12, false]);
  eq('and a line is coloured by where it ends on the chart, week 14, not by its seed', M.pollColor(10) === M.pollRampColor(10, 12), true);
  M.setPlayoffs(seeds, 17, true);
  eq('once the season is done every playoff week is drawn', Object.keys(M.pollWeeksData()).length, 17);
  const fin = [8, 10, 3, 1, 5, 4, 6, 9, 7, 2, 11, 12];
  M.setFinal(fin);
  eq('the final standings rank every team once ESPN finalises', [M.pollRankNow()[8], M.pollRankNow()[10], M.pollRankNow()[12]], [1, 2, 12]);
  html = M.pollChartHTML();
  eq('and the lines end on F, straight after week 14', (html.match(/<circle/g) || []).length, 15 * 12);
  eq('coloured by where they finished', M.pollColor(8) === M.pollRampColor(1, 12), true);
  const heads = [...html.matchAll(/<rect x="([\d.]+)" y="[\d.]+" width="26"/g)].map(m => +m[1]);
  eq('every crest sits on F, the last column', [new Set(heads).size, heads.length], [1, 12]);
  M.setPlayoffs(null, 1);
  M.setUp({ 1: seq(12) });
}

console.log(nl + '5. THE CREST RIDES THE FRONT OF THE LINE');
{
  /* It used to sit in a fixed column at the far left. On a chart you scroll
     sideways that is a legend you cannot see while you are looking at this
     week. */
  M.setUp({ 1: seq(12), 2: seq(12), 3: seq(12) });
  const html = M.pollChartHTML();
  const dots = [...html.matchAll(/<circle cx="(\d+(?:\.\d+)?)"/g)].map(m => Number(m[1]));
  const badges = [...html.matchAll(/<rect x="(\d+(?:\.\d+)?)" y="[\d.]+" width="26"/g)]
    .map(m => Number(m[1]) + 13);
  const lastCol = Math.max(...dots);
  ok('every crest sits on the last week that has been voted on',
     badges.length === 12 && badges.every(b => Math.abs(b - lastCol) < 0.01),
     badges.join(',') + ' vs ' + lastCol);
  ok('which is not the first week', Math.min(...dots) < lastCol);
  ok('there is a line to ride, with three weeks on file',
     (html.match(/<polyline/g) || []).length === 12);

  /* ranks are unique within a week, so twelve crests at one x never collide */
  M.setUp({ 1: seq(12), 2: seq(12) });
  const ys = [...M.pollChartHTML().matchAll(/<rect x="[\d.]+" y="([\d.]+)" width="26"/g)]
    .map(m => Number(m[1]));
  ok('and no two of them land on the same row', new Set(ys).size === 12);
}

console.log(nl + '6. NOTHING DRAWS AS NaN OR undefined');
{
  M.setUp({ 1: seq(12), 4: seq(12).reverse() });      // a gap in the middle
  const html = M.pollChartHTML();
  ok('no NaN in the markup', html.indexOf('NaN') < 0);
  ok('no undefined in the markup', html.indexOf('undefined') < 0);
  ok('a week with no ballot leaves a gap rather than a point at zero',
     (html.match(/<circle/g) || []).length === 24);

  M.setUp({});
  ok('no polls at all draws nothing rather than a broken tag', M.pollChartHTML() === '');
  M.setUp({ 1: [] }, 17, 0);
  ok('and no teams does the same', M.pollChartHTML() === '');
}

console.log(nl + '7. THE CREST GOES THROUGH THE REAL proxyLogo');
{
  /* proxyLogo used to be stubbed here, because its scheme test carries an
     escaped // that the bracket walker read as a line comment and ran off the
     end of app.js on. It is lifted now, so this is the actual function. */
  M.setUp({ 1: seq(12) });
  ok('a franchise with no crest still has no logo', M.pollLogoOf(1) === null);

  M.setLogo(1, 'http://cdn.test/crest.png');
  const url = String(M.pollLogoOf(1));
  ok('a crest is routed through our own proxy rather than hotlinked',
     url.indexOf('/api/espn?type=logo') === 0, url);
  ok('and it is upgraded to https on the way',
     decodeURIComponent(url).indexOf('https://cdn.test/crest.png') > 0, url);

  M.setLogo(1, 'not-a-url');
  ok('something that is not a url is refused rather than proxied',
     M.pollLogoOf(1) === null);
}

console.log(nl + '4. THE SECTION LIVES ON STANDINGS, AND EVERYTHING FOLLOWED IT');
{
  /* Moving a section is four separate things, and forgetting any one of them
     leaves the page looking right and behaving wrong: the markup, the render,
     the async repaint when the archive file lands, and the old page letting go.
     Plain string checks — each of these is an exact line of source. */
  const fs = await import('fs');
  const SRC = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const IDX = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

  ok('League History no longer draws it',
     !SRC.includes('${pollSectionHTML()}'), 'legacy still emits the poll');
  ok('Standings has somewhere to put it', SRC.includes('id="standings-poll"'));
  ok('and renders it when the tab opens', SRC.includes('try{ renderStandingsPoll(); }catch(e){}'));

  /* the one that would fail silently: the archive lands after the page is
     built, so whoever owns the section owns the repaint */
  ok('the archive repaint points at the new page',
     SRC.includes("document.getElementById('standings-poll')) renderStandingsPoll()"),
     'pollsLoad still repaints whatever it used to');
  ok('and not at the old one',
     !SRC.includes("document.getElementById('legacy-body')) renderLeagueHistory()"));

  /* League History hides section headings on desktop — sub-tab buttons name the
     view instead — so the heading had to change class or it would have arrived
     invisible on every screen wider than a phone */
  ok('the poll heading is a real one, not the League History kind',
     SRC.includes('<div class="sec-head"><i class="fa fa-ranking-star"></i>Coaches&apos; Poll</div>')
     || SRC.includes("<div class=\"sec-head\"><i class=\"fa fa-ranking-star\"></i>Coaches' Poll</div>"),
     'poll heading is still .lh-sec-head and would be hidden above 768px');
  ok('League History still hides its own headings on desktop',
     IDX.includes('.lh-sec-head{display:none;}'));

  console.log(nl + '   two sections means a heading each, and chips to move between them');
  ok('the table has its own heading now',
     SRC.includes('<div class="sec-head"><i class="fa fa-list-ol"></i>Standings</div>'));
  ok('the page carries its own chip row',
     SRC.includes('<nav class="sec-nav sec-nav-local" aria-label="Sections on this page" hidden></nav>'));
  /* the chip builder reads .sec-head, so both of the above become chips and
     nothing else on the page does */
  ok('and the chip builder reads that class',
     SRC.includes(".sec-head, .section-header, .lh-sec-head"));
}

console.log(nl + '5. IT ONLY SHOWS FOR THE SEASON IT IS ABOUT');
{
  const fs = await import('fs');
  const SRC = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');

  /* pollsLoad fetches once for the season being PLAYED, so _polls is always the
     live year whatever the picker says — and Standings is a season-scoped tab.
     Without a gate, dropping the picker to 2025 left 2026's ballots sitting
     under a 2025 table, beneath a heading that names no year at all. */
  ok('the section checks the picker against the file it loaded',
     SRC.includes("if(String((_polls&&_polls.season)||'')!==String(getSeason())) return '';"),
     'pollSectionHTML renders whatever season it happens to hold');

  /* a hardcoded 2026 would be right for one year and quietly wrong after */
  ok('and does it without naming a year',
     !/getSeason\(\)\)!==.?.?2026/.test(SRC) && !SRC.includes("getSeason()!=='2026'"));

  /* the gate only helps if a season change actually redraws this half — the
     table was being redrawn on its own, which is why the poll went stale */
  ok('a season change redraws the poll, not just the table',
     SRC.includes(nl + '    renderStandings();'),
     'loadDashboard still calls renderStandingsTable alone');
}

console.log(nl + '6. A WEEK EVERYONE HAS VOTED IN PUBLISHES WITHOUT WAITING FOR TUESDAY');
{
  const { lifter, assemble } = await import('./lib/lift.mjs');
  const g2 = lifter(new URL('../public/app.js', import.meta.url));
  const E = assemble(g2, [
    'const cpWeek=', 'const cpKeyFor=', 'const cpKey=', 'function cpTally(){',
    'function pollLiveWeekEntry(){', 'function pollWeeksData(){',
  ], ['pollLiveWeekEntry', 'pollWeeksData', 'cpTally', 'setRows', 'setPolls', 'setTeams', 'setLocked'],
    ['let _liveInfo={week:2};', 'const getSeason=()=>2026;',
     'const pollRegEnd=()=>14, pollSeedWeeks=()=>({});      /* the regular season: seeds are 4b\'s job */',
     'let _locked=false; const cpLocked=()=>_locked; const setLocked=v=>{_locked=v;};',
     'let _cpRows=null, _polls=null;',
     'let _teams=[];',
     'const setRows=r=>{_cpRows=r;};',
     'const setPolls=p=>{_polls=p;};',
     'const setTeams=t=>{_teams=t;};'].join(nl));

  const IDS = [1,2,3,4,5,6,7,8,9,10,11,12];
  E.setTeams(IDS.map(id => ({ id })));
  /* twelve ballots, deliberately not identical, so an average that is merely
     the first ballot back would fail */
  const ballots = IDS.map((_, i) => IDS.slice(i).concat(IDS.slice(0, i)));
  const rowsFor = k => ballots.map((b, i) => ({ id: 'm' + i, teamId: String(i + 1), [k]: JSON.stringify(b) }));

  E.setPolls({ season: 2026, weeks: { 1: { ballots: 11, rank: [] } } });
  E.setRows(rowsFor('cp_2026_w2'));

  const live = E.pollLiveWeekEntry();
  ok('twelve of twelve publishes', !!live, 'nothing returned with a full slate');
  ok('for the week being voted on', live && live.week === 2);
  ok('and it is marked as not yet frozen', !!(live && live.entry.live));

  /* THE CLAIM THIS FEATURE RESTS ON: the numbers shown early are the numbers
     archive-poll will write on Tuesday. Recomputed here the archiver's way —
     sum of placings over ballots, lowest average first — from its own source. */
  const sum = {};
  IDS.forEach(id => { sum[id] = 0; });
  ballots.forEach(b => b.forEach((id, i) => { sum[id] += i + 1; }));
  const archiverWay = IDS.map(id => ({ teamId: id, avg: +(sum[id] / ballots.length).toFixed(3) }))
    .sort((a, b) => a.avg - b.avg).map((r, i) => ({ rank: i + 1, ...r }));
  ok('the early numbers are the numbers the archiver would write',
     JSON.stringify(live.entry.rank) === JSON.stringify(archiverWay),
     nl + '        early    ' + JSON.stringify(live.entry.rank.slice(0, 3))
     + nl + '        archiver ' + JSON.stringify(archiverWay.slice(0, 3)));
  ok('and it counts the ballots the same way', live.entry.ballots === ballots.length);

  console.log(nl + '   eleven of twelve is still an open week');
  E.setRows(rowsFor('cp_2026_w2').slice(0, 11));
  ok('nothing publishes early', E.pollLiveWeekEntry() === null,
     'published a week somebody could still vote in');

  console.log(nl + '   but once Sunday kicks off, what is in is the poll');
  E.setLocked(true);
  const closed = E.pollLiveWeekEntry();
  ok('eleven of twelve publishes the moment voting closes', !!closed && closed.week === 2 && closed.entry.ballots === 11);
  E.setRows([]);
  ok('but a closed week with no ballots at all puts nothing on the chart', E.pollLiveWeekEntry() === null);
  E.setLocked(false);

  console.log(nl + '   the file wins wherever it has an entry');
  E.setRows(rowsFor('cp_2026_w2'));
  E.setPolls({ season: 2026, weeks: { 2: { ballots: 12, rank: [{ rank: 1, teamId: 9, avg: 1.5 }] } } });
  ok('an archived week is not recomputed', E.pollLiveWeekEntry() === null,
     'a revised ballot could rewrite a frozen week');
  ok('and the archived entry is what shows',
     E.pollWeeksData()[2].rank[0].teamId === 9);

  console.log(nl + '   the merge, and what it needs to work at all');
  E.setPolls({ season: 2026, weeks: { 1: { ballots: 11, rank: [] } } });
  ok('both weeks are present', Object.keys(E.pollWeeksData()).map(Number).sort().join(',') === '1,2');
  E.setRows(null);
  ok('no profile rows, no early week', E.pollLiveWeekEntry() === null);
  ok('and the archive still shows on its own',
     Object.keys(E.pollWeeksData()).join(',') === '1');
}

console.log(nl + '7. NO LINE IS EVER DRAWN OVER A CREST');
{
  /* SVG has no z-index; it paints in document order. Each team used to emit its
     line and its crest in one group, so team 8's polyline went over team 3's
     crest purely because team 3 was drawn first — and on a chart whose whole
     point is lines crossing, that was most of them. Which crests got cut through
     changed with the order of Object.keys. */
  M.setUp({ 1: [1,2,3,4,5,6,7,8,9,10,11,12],
            2: [12,11,10,9,8,7,6,5,4,3,2,1],     // every line crosses every other
            3: [6,1,12,3,8,2,11,4,9,5,10,7] });
  [1,3,5,7,9,11].forEach(id => M.setLogo(id, 'https://example.com/' + id + '.png'));
  const html = M.pollChartHTML();

  const lastLine = html.lastIndexOf('<polyline');
  ok('there are lines to get in the way', lastLine > -1);

  /* the real assertion: nothing that draws a crest appears before the last line */
  const crestStart = html.indexOf('<g><title', lastLine);
  ok('every crest group comes after the last polyline', crestStart > lastLine,
     'lastLine=' + lastLine + ' crestStart=' + crestStart);
  const tail = html.slice(lastLine);
  ok('and the crests really are in that tail', /<image|rx="8"/.test(tail));
  ok('with no polyline hiding among them',
     !/<polyline/.test(html.slice(crestStart)),
     'a line is emitted after a crest');

  /* the tinted disc is the crest's container and must travel with it, or a line
     could still land between the disc and the logo */
  const discIdx = html.indexOf('rx="8"');
  const imgIdx = html.indexOf('<image');
  ok('the disc sits after the lines too', discIdx > lastLine);
  if (imgIdx > -1) ok('and immediately before its own logo, not across the chart',
     imgIdx > discIdx && (imgIdx - discIdx) < 400, 'disc=' + discIdx + ' img=' + imgIdx);

  console.log(nl + '   and the drop-out case still drops out');
  M.setUp({ 1: [1,2,3,4,5,6,7,8,9,10,11,12] });
  ok('a single week still draws its crests',
     /rx="8"/.test(M.pollChartHTML()));
}

console.log(nl + '8. STANDINGS: ONE BUTTON A WEEK, TWO ROWS, ONE PANEL');
{
  /* The weeks used to be a stack of folds, one per week, newest first -- by
     December seventeen full-width bars between the chart and the table. Now
     they are a block of buttons and a single panel under it. */
  const { lifter, assemble } = await import('./lib/lift.mjs');
  const fs = await import('fs');
  const g3 = lifter(new URL('../public/app.js', import.meta.url));
  const W = assemble(g3, [
    'function pollFinalRanks(sn){', 'function pollFinalPanelHTML(){',
    'function pollWeekPanelHTML(w){', 'function pollWeekButtonsHTML(){',
  ], ['pollWeekButtonsHTML', 'pollWeekPanelHTML', 'pollFinalRanks', 'setWk', 'getWk', 'setData', 'setN', 'setFinal'],
    ['let _pollWk=null, _data={}, _n=17;',
     'let _polls={season:2026}, _seasonMeta={};',
     'const getSeason=()=>"2026";',
     'const setFinal=r=>{_seasonMeta={"2026":{teams:r}};};',
     'let _teams=Array.from({length:12},(_,i)=>({id:i+1,name:"Team "+(i+1),wins:12-i,losses:i+2}));',
     'const pollWeeksData=()=>_data;',
     'const pollWeeks=()=>Object.keys(_data).map(Number).sort((a,b)=>a-b);',
     'const pollChartWeeks=()=>pollWeeks();',
     'const pollSeasonWeeks=()=>_n;',
     'const pollTeam=id=>_teams.find(t=>t.id===Number(id))||null;',
     'const pollRampColor=()=>"#60a5fa";',
     'const logoImg=id=>"<i data-logo=\\""+id+"\\"></i>";',
     'const setWk=w=>{_pollWk=w;}; const getWk=()=>_pollWk;',
     'const setData=d=>{_data=d;}; const setN=n=>{_n=n;};'].join(nl));

  const week = order => ({ ballots: 12, rank: order.map((id, i) => ({ teamId: id, rank: i + 1, avg: i + 1.25 })) });
  const IDS = [1,2,3,4,5,6,7,8,9,10,11,12];
  W.setData({ 1: week(IDS), 2: week(IDS.slice().reverse()), 3: week(IDS) });
  W.setWk(null);
  let html = W.pollWeekButtonsHTML();
  const btns = html.match(/<button class="poll-wk[^"]*"/g) || [];

  ok('a button for every week of the season, and F after them',
     btns.length === 18, btns.length + ' buttons');
  ok('laid out as two rows: seventeen weeks and F are nine and nine',
     html.includes('--pwc:9'), (html.match(/--pwc:\d+/) || ['none'])[0]);
  ok('the three weeks with a poll can be pressed',
     (html.match(/onclick="pollWkPick\(\d+\)"/g) || []).length === 3);
  ok('the fourteen without one cannot, and nor can F mid-season',
     (html.match(/\bdisabled\b/g) || []).length === 15);
  ok('nothing is open to start with, the newest week included',
     /<div id="poll-wk-view"><\/div>/.test(html), 'a week opened itself');
  ok('and nothing is drawn as the stack of folds it replaced',
     !html.includes('<details'));

  console.log(nl + '   pressing a week');
  W.setWk(2);
  html = W.pollWeekButtonsHTML();
  ok('lights that button and no other',
     (html.match(/class="poll-wk on"/g) || []).length === 1
     && /class="poll-wk on" data-w="2"/.test(html));
  ok('and lays its poll out underneath, all twelve places',
     (html.match(/class="poll-row"/g) || []).length === 12);
  ok('in that week\'s order, not some other week\'s',
     html.indexOf('data-logo="12"') < html.indexOf('data-logo="1"'),
     'week 2 is the reverse of week 1 and should lead with team 12');
  ok('under a heading that names the week',
     html.includes('Week 2 Poll') && html.includes('12 ballots'));

  console.log(nl + '   a week that is not there');
  W.setWk(9);
  html = W.pollWeekButtonsHTML();
  ok('a remembered week with no poll is let go rather than drawn empty',
     W.getWk() === null && /<div id="poll-wk-view"><\/div>/.test(html));
  ok('and the panel builder refuses it outright', W.pollWeekPanelHTML(9) === '');

  console.log(nl + '   a season of a different length');
  W.setN(18); W.setWk(null);
  ok('eighteen weeks and F is still two rows: ten and nine',
     W.pollWeekButtonsHTML().includes('--pwc:10'));
  W.setN(14);
  ok('fourteen and F is eight and eight, F taking two squares (user 12-22)',
     W.pollWeekButtonsHTML().includes('--pwc:8') && /poll-wk-f poll-wk-f2/.test(W.pollWeekButtonsHTML()));
  W.setN(17);
  ok('an odd season fills both rows already, so F is one square', !/poll-wk-f2/.test(W.pollWeekButtonsHTML()));
  ok('and the span is in the stylesheet', fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8').includes('.poll-wk-f2{grid-column:span 2;}'));
  W.setN(14);
  W.setN(17);

  console.log(nl + '   F: where the season actually finished');
  /* rankCalculatedFinal: zero for everybody until ESPN finalises the year */
  const zero = {}; IDS.forEach(id => { zero[id] = { rank: 0 }; });
  W.setFinal(zero); W.setWk(null);
  html = W.pollWeekButtonsHTML();
  ok('F is drawn while the season is running', /data-w="F"/.test(html));
  ok('but greyed, like a week not polled yet',
     /data-w="F"\s+disabled/.test(html) && !html.includes("pollWkPick('F')"));
  ok('there is no final table to show', W.pollFinalRanks() === null);

  /* a finished season, in an order that is NOT the team ids, so a table that
     merely listed the teams would fail */
  const FIN = [7, 5, 10, 4, 3, 6, 2, 12, 1, 11, 9, 8];
  const done = {}; FIN.forEach((id, i) => { done[id] = { rank: i + 1 }; });
  W.setFinal(done);
  html = W.pollWeekButtonsHTML();
  ok('once ESPN has every place, F can be pressed', html.includes("onclick=\"pollWkPick('F')\""));
  W.setWk('F');
  html = W.pollWeekButtonsHTML();
  ok('pressing it lights F and nothing else',
     (html.match(/class="poll-wk[^"]* on"/g) || []).length === 1 && /poll-wk-f on" data-w="F"/.test(html));
  ok('and lays the final standings out underneath, all twelve',
     (html.match(/class="poll-row"/g) || []).length === 12 && html.includes('Final Standings'));
  const finOrder = [...html.matchAll(/data-logo="(\d+)"/g)].map(m => Number(m[1]));
  ok('in the order the season finished', JSON.stringify(finOrder) === JSON.stringify(FIN),
     JSON.stringify(finOrder));
  ok('with a record beside each team rather than a poll average',
     html.includes('6–8') && !/\d\.\d\d<\/span>/.test(html));

  /* a table with holes in it is not final */
  const partial = Object.assign({}, done, { 8: { rank: 0 } });
  W.setFinal(partial);
  ok('one place missing and F is greyed again', W.pollFinalRanks() === null);
  ok('and a remembered F is let go rather than drawn empty',
     !W.pollWeekButtonsHTML().includes('Final Standings') && W.getWk() === null);
  W.setFinal({});
  ok('no season loaded at all: nothing', W.pollFinalRanks() === null && W.pollWeekPanelHTML('F') === '');

  /* the keypad caps its columns, so a desktop does not stretch nine buttons
     across the page -- and on a phone they shrink rather than wrap a third row */
  const IDX = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  ok('the column count comes from the page, capped at 48px a button',
     IDX.includes('grid-template-columns:repeat(var(--pwc,9),minmax(0,48px))'));
}

console.log(nl + '9. HOMEPAGE: EVERY TEAM\'S BALLOT, ONE CREST EACH');
{
  const { lifter, assemble } = await import('./lib/lift.mjs');
  const fs = await import('fs');
  const g4 = lifter(new URL('../public/app.js', import.meta.url));
  const B = assemble(g4, [
    'function cpBallotOf(teamId){', 'function cpViewPick(teamId){', 'function cpBallotsHTML(){',
  ], ['cpBallotsHTML', 'cpBallotOf', 'cpViewPick', 'setView', 'getView', 'setRows', 'renders'],
    ['let _cpView=null, _cpRows=[], _renders=0;',
     'let _teams=Array.from({length:12},(_,i)=>({id:i+1,name:"Team "+(i+1)}));',
     'const cpKey=()=>"cp_2026_w4";',
     'const teamInitials=n=>String(n||"").slice(0,2);',
     'const avatarHTML=(t,sz)=>"<span class=\\"tm-avatar\\" data-t=\\""+t.id+"\\" data-sz=\\""+sz+"\\"></span>";',
     'const logoImg=id=>"<i data-logo=\\""+id+"\\"></i>";',
     'const renderCoachesPoll=()=>{_renders++;};',
     'const setView=v=>{_cpView=v;}; const getView=()=>_cpView;',
     'const setRows=r=>{_cpRows=r;}; const renders=()=>_renders;'].join(nl));

  const IDS = [1,2,3,4,5,6,7,8,9,10,11,12];
  const rot = k => IDS.slice(k).concat(IDS.slice(0, k));
  /* nine of twelve in -- seven is the reveal, so this is a revealed poll with
     three teams still out: 4, 8 and 11 */
  const rows = IDS.filter(id => ![4, 8, 11].includes(id)).map(id => ({
    id: 'k' + id, teamId: String(id), cp_2026_w4: JSON.stringify(rot(id - 1)) }));
  /* last week's ballot does not count as this week's */
  rows.push({ id: 'k4', teamId: '4', cp_2026_w3: JSON.stringify(IDS) });
  /* and half a ballot is not a ballot */
  rows.push({ id: 'k8', teamId: '8', cp_2026_w4: JSON.stringify([1, 2, 3]) });
  B.setRows(rows); B.setView(null);

  let html = B.cpBallotsHTML();
  ok('all twelve crests are drawn',
     (html.match(/<button class="cp-bt/g) || []).length === 12);
  ok('nine can be pressed -- the teams with a ballot in',
     (html.match(/onclick="cpViewPick\(\d+\)"/g) || []).length === 9);
  ok('three cannot: no ballot, last week\'s ballot, half a ballot',
     (html.match(/\bdisabled\b/g) || []).length === 3
     && ['4', '8', '11'].every(id => new RegExp('disabled[^>]*>[^<]*<span class="tm-avatar" data-t="' + id + '"').test(html.replace(/\n\s*/g, ' '))));
  ok('nothing is open to start with', !html.includes('cp-bview'));

  console.log(nl + '   pressing a crest');
  B.cpViewPick(5);
  ok('remembers which team, and repaints the card', B.getView() === '5' && B.renders() === 1);
  html = B.cpBallotsHTML();
  ok('lights that crest and no other',
     (html.match(/class="cp-bt on"/g) || []).length === 1);
  ok('and lays that team\'s ballot out underneath, all twelve',
     (html.match(/class="cp-res"/g) || []).length === 12);
  const order = [...html.matchAll(/data-logo="(\d+)"/g)].map(m => Number(m[1]));
  ok('in the order that team put them, not the poll\'s',
     JSON.stringify(order) === JSON.stringify(rot(4)), JSON.stringify(order));
  ok('under that team\'s name', html.includes('Team 5</span>'));

  B.cpViewPick(5);
  ok('pressing it again closes it', B.getView() === null && !B.cpBallotsHTML().includes('cp-bview'));

  console.log(nl + '   a ballot that goes away while it is open');
  B.setView('8');
  ok('a remembered team with no full ballot opens nothing',
     !B.cpBallotsHTML().includes('cp-bview'));

  console.log(nl + '   and the gate');
  /* THE POINT OF THE WHOLE CARD: a ballot is a result, and is withheld exactly
     as long as the results are. The grid is drawn in two places and only two:
     the branch that has passed both the reveal and this manager's own vote, and
     the branch for a poll that has CLOSED at Sunday kickoff -- when the ballots
     are final, nobody can vote any more, and there is nothing left to withhold
     from anybody. */
  const SRC = fs.readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const calls = SRC.split('cpBallotsHTML()').length - 1;
  ok('the grid is drawn from exactly two places', calls === 3,
     (calls - 1) + ' call sites besides the definition');
  ok('one of them is the closed poll', /if\(locked\)\{[\s\S]{0,300}?\+results\+cpBallotsHTML\(\);/.test(SRC));
  ok('and that place is behind the reveal AND this manager\'s own ballot',
     SRC.includes('  if(complete&&mineIn){' + nl + '    el.innerHTML=results+cpBallotsHTML();'));
  const IDX = fs.readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  ok('two rows of six equal columns, the full width of the card',
     IDX.includes('.cp-bgrid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:3px;}'));
  ok('crest on the left of the abbreviation, not above it',
     /\.cp-bt\{[^}]*flex-direction:row;/.test(IDX));
  ok('each one a crest with its abbreviation beside it',
     SRC.includes('<span class="cp-bt-ab">${t.abbrev||teamInitials(t.name)}</span></button>'));
  ok('with no caption over them', !SRC.includes('tap a crest'));
  ok('and every-ballot-is-in sits centred', /\.cp-yet-all\{justify-content:center;/.test(IDX));
}

console.log(nl + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
