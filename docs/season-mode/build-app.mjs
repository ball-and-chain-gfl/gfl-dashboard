/* Builds the app's copy of Season Mode from the concept: public/season/.
 *   node docs/season-mode/build-app.mjs
 * The concept (concept-v6.html and the v6-*.js beside it) stays the source. This writes the game alone, with no
 * concept notes and no players panel, sized to fill the frame the BFT's Season Mode tab puts it in, plus the data
 * it reads and every team's crest. */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const D = new URL('./', import.meta.url), OUT = new URL('../../public/season/', import.meta.url);
fs.mkdirSync(new URL('logos/', OUT), { recursive: true });
/* line endings as git leaves them on this machine (core.autocrlf rewrites them to CRLF on a rebase): the build matches on LF */
const read = f => fs.readFileSync(new URL(f, D), 'utf8').replace(/\r\n/g, '\n');
const cut = (s, a, b, rep = '') => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('missing ' + a); return s.slice(0, i) + rep + s.slice(j); };
const put = (s, a, b) => { if (!s.includes(a)) throw new Error('missing ' + a.slice(0, 80)); return s.split(a).join(b); };

let h = read('concept-v6.html');
h = put(h, '<title>Season Mode · concept 6</title>', '<title>GFL Seasons</title>');
h = put(h, '--dots:url(/theme-dots.svg); --spark:url(/theme-sparks.svg);', '--dots:url(/theme/site/dots.svg); --spark:url(/theme/site/sparks-a.svg);');
/* the game fills its frame */
h = put(h, '  @media (prefers-reduced-motion:reduce)', `  html,body{height:100%;overflow:hidden;}
  body>.phone{width:100%;max-width:none;height:100%;border:0;margin:0;}
  /* (12-31) the home goes from edge to edge of any screen; every other screen stays a phone wide, also in the moment before the app has made its frame narrow again */
  @media(min-width:461px){ body>.phone:not(:has(#scr-match.on>.hm)){max-width:460px;margin:0 auto;} }
  .closed{height:100%;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;color:var(--text3);font:500 11px var(--mono);letter-spacing:.1em;text-transform:uppercase;}
  @media (prefers-reduced-motion:reduce)`);
/* no concept notes, no players panel: the body is the phone */
h = cut(h, '<div class="page">', '      <div class="phone" id="app">');
h = cut(h, '      <div class="side">', '<script>', '');
h = put(h, '      <div class="phone" id="app">', '<div class="phone" id="app">');
h = h.replace(/(<div class="scr" id="scr-final"><\/div>\n      <\/div>\n)/, '$1');
h = h.replace(/      <\/div>\n    <\/div>\n  <\/section>\n<\/div>\n\n/, '');
h = put(h, '<script src="v6-pvp.js"></script>', '<script src="pvp.js"></script>');
/* the tag icons (12-10): the module the cards use, as a plain script the field reads */
h = put(h, `<script type="module">import { TAG_ICONS } from './tag-icons.mjs'; window.TAG_ICONS=TAG_ICONS;</script>\n`, '<script src="tags.js"></script>\n');
h = put(h, '<script src="v6-sprites.js"></script>\n<script src="v6-painted.js"></script>\n<script src="v6-stance.js"></script>\n<script src="v6-moves.js"></script>\n<script src="v6-cast.js"></script>\n<script src="v6-party.js"></script>\n<script src="v6-sound.js"></script>\n<script src="v6-engine.js"></script>\n<script src="v6-match.js"></script>\n<script src="v6-season.js"></script>', '<script src="sprites.js"></script>\n<script src="painted.js"></script>\n<script src="stance.js"></script>\n<script src="moves.js"></script>\n<script src="cast.js"></script>\n<script src="party.js"></script>\n<script src="sound.js"></script>\n<script src="engine.js"></script>\n<script src="match.js"></script>\n<script src="season.js"></script>');
h = put(h, '<script src="v6-hub.js"></script>', '<script src="hub.js"></script>');
h = put(h, '<script src="v6-tour.js"></script>', '<script src="tour.js"></script>');
h = put(h, '<script src="v6-crowd.js"></script>', '<script src="crowd.js"></script>');
h = put(h, '<script src="v6-sideline.js"></script>', '<script src="sideline.js"></script>');   /* who stands along the lines, and what they do */
h = put(h, '<script src="v6-pace.js"></script>', '<script src="pace.js"></script>');   /* keeping up on a slow phone */
h = put(h, '<script src="v6-show.js"></script>', '<script src="show.js"></script>');   /* what makes one club's entrance different, which game gets one (12-24) */
h = put(h, '<script src="v6-entry.js"></script>', '<script src="entry.js"></script>');   /* mascot, flags, cheerleaders and band at the run-out */
h = put(h, '<script src="v6-stage.js"></script>', '<script src="stage.js"></script>');   /* the warm-ups behind the kickoff card, the walk off after the whistle */
h = put(h, '<script src="v6-rites.js"></script>', '<script src="rites.js"></script>');   /* what the stadium does during a game (12-24) */
h = put(h, '<script src="v6-ground.js"></script>', '<script src="ground.js"></script>');
h = put(h, '<script src="v6-stad.js"></script>', '<script src="stad.js"></script>');   /* the five kinds of stadium (12-30) */
h = put(h, '<script src="v6-reel.js"></script>', '<script src="reel.js"></script>');   /* their drives with real players (12-23) */
h = put(h, '<script src="v6-calls.js"></script>', '<script src="calls.js"></script>');
h = put(h, '<script src="v6-story.js"></script>', '<script src="story.js"></script>');
h = put(h, '<script src="v6-screens.js"></script>', '<script src="screens.js"></script>');
h = put(h, '<script src="v6-dyn.js"></script>', '<script src="dyn.js"></script>');
h = put(h, '<script src="v6-menus.js"></script>', '<script src="menus.js"></script>');
h = put(h, '<script src="v6-howto.js"></script>', '<script src="howto.js"></script>');   /* how to play, off the home (12-24) */
h = put(h, '<script src="v6-back.js"></script>', '<script src="back.js"></script>');   /* the league's own playoff games, played again (12-24) */
h = put(h, '<script src="v6-turns.js"></script>', '<script src="turns.js"></script>'); h = put(h, '<script src="v6-modes.js"></script>', '<script src="modes.js"></script>');
h = put(h, '<script src="v6-life.js"></script>', '<script src="life.js"></script>');   /* people on the lane, small games on the fields (12-31) */
h = put(h, '<script src="v6-map.js"></script>', '<script src="map.js"></script>');   /* the home, a map (12-30) */
/* BFT only for now: the page checks the sign-in the app already keeps on this device */
h = put(h, `(async()=>{
  const j=u=>fetch(u).then(r=>r.json());`, `(async()=>{
  const me=(()=>{ try{ return JSON.parse(localStorage.getItem('gfl-me')||'null'); }catch(e){ return null; } })();
  /* BFT and Marathon Men (team 1) both play everything */
  const full=!!me&&!!me.teamId, quick=false;   /* every manager with a team (user 11-20) */
  if(!full&&!quick){ document.getElementById('app').innerHTML='<div class="closed">GFL Seasons isn\\'t open yet</div>'; return; }
  QUICK_ONLY=!full; window.ACH_ON=!!me&&me.k1==='bft'; window.ACCT=me&&me.k1?String(me.k1):null; window.SHUT=window.ACCT!=='bft'&&!(!window.ACCT&&/^(localhost|127\\.0\\.0\\.1)$/.test(location.hostname));   /* (12-31) Dynasty and Run it back are not open to everybody yet: "Coming soon". Shut unless the sign-in says otherwise; only the test page on this computer, which has no sign-in, is open without one */   /* the account the season's cloud copy is kept under */   /* achievements: the BFT's for now */
  const j=u=>fetch(u).then(r=>r.json());`);
h = put(h, `ME=TEAMS.find(t=>/Bryan/.test(t.name))||TEAMS[0];`, `const tid=new URLSearchParams(location.search).get('team');
  /* team ids are reused across seasons: the newest name to hold the id is the team now */
  ME=TEAMS.filter(t=>tid&&String(t.teamId)===tid).sort((a,b)=>(b.first||0)-(a.first||0))[0]||TEAMS.find(t=>/Bryan/.test(t.name))||TEAMS[0];
  /* the app hands over the team's name and logo as they are now: a rename or a new picture shows up (new seasons take it;
     a season already under way keeps what it started with) */
  { const qp=new URLSearchParams(location.search), qn=qp.get('name'), ql=qp.get('logo'); if(qn||ql) ME=Object.assign({},ME,qn?{name:qn}:{},ql?{logo:ql}:{}); }`);
/* the players panel's drawing goes; the boot keeps its close */
h = cut(h, '  /* the sheet: the players close up', '})();\n</script>', '');
fs.writeFileSync(new URL('index.html', OUT), h);
{ const { TAG_ICONS } = await import(new URL('tag-icons.mjs', D)); fs.writeFileSync(new URL('tags.js', OUT), '/* GFL Seasons tag icons, built from docs/season-mode/tag-icons.mjs */\nwindow.TAG_ICONS=' + JSON.stringify(TAG_ICONS) + ';\n'); }

for (const [a, b] of [['v6-howto.js', 'howto.js'], ['v6-life.js', 'life.js'], ['v6-map.js', 'map.js'], ['v6-turns.js', 'turns.js'], ['v6-modes.js', 'modes.js'], ['v6-back.js', 'back.js'], ['v6-sprites.js', 'sprites.js'], ['v6-painted.js', 'painted.js'], ['v6-stance.js', 'stance.js'], ['v6-moves.js', 'moves.js'], ['v6-party.js', 'party.js'], ['v6-sound.js', 'sound.js'], ['v6-engine.js', 'engine.js'], ['v6-match.js', 'match.js'], ['v6-season.js', 'season.js'], ['v6-hub.js', 'hub.js'], ['v6-pvp.js', 'pvp.js'], ['v6-tour.js', 'tour.js'], ['v6-crowd.js', 'crowd.js'], ['v6-cast.js', 'cast.js'], ['v6-sideline.js', 'sideline.js'], ['v6-pace.js', 'pace.js'], ['v6-show.js', 'show.js'], ['v6-entry.js', 'entry.js'], ['v6-stage.js', 'stage.js'], ['v6-rites.js', 'rites.js'], ['v6-ground.js', 'ground.js'], ['v6-reel.js', 'reel.js'], ['v6-stad.js', 'stad.js'], ['v6-calls.js', 'calls.js'], ['v6-story.js', 'story.js'], ['v6-screens.js', 'screens.js'], ['v6-dyn.js', 'dyn.js'], ['v6-menus.js', 'menus.js']]) fs.copyFileSync(new URL(a, D), new URL(b, OUT));
for (const f of ['rated.json', 'defenses.json', 'attrs.json', 'ratings.json', 'defmen.json', 'reel.json', 'kinds.json']) fs.copyFileSync(new URL(f, D), new URL(f, OUT));
fs.copyFileSync(new URL('men.bin', D), new URL('men.bin', OUT));   /* every man in every pose, drawn once (build-men.mjs) */
fs.copyFileSync(new URL('te-after.json', D), new URL('te-after.json', OUT));   /* the tight ends' four numbers with After catch in them (build-te-after.mjs) */
 /* the game-day pictures: six pixel stadiums */
fs.mkdirSync(new URL('art2/', OUT), { recursive: true });
for (const f of fs.readdirSync(new URL('art2/', D))) fs.copyFileSync(new URL('art2/' + f, D), new URL('art2/' + f, OUT));
/* what stands behind a kick in each kind of stadium (tools/stad/cut.py), and the five small pictures for the locker room */
fs.mkdirSync(new URL('stad/', OUT), { recursive: true });
for (const f of fs.readdirSync(new URL('stad/', D))) fs.copyFileSync(new URL('stad/' + f, D), new URL('stad/' + f, OUT));
/* the crowd and the field, as sound (tools/sound/real.py cuts the crowd and the hits, tools/sound/make.py makes the rest of the field) */
fs.mkdirSync(new URL('snd/', OUT), { recursive: true });
for (const f of fs.readdirSync(new URL('snd/', D))) fs.copyFileSync(new URL('snd/' + f, D), new URL('snd/' + f, OUT));
/* every team's crest: any of them can be in your league, and its kit colours come from it */
const teams = JSON.parse(read('teams.json'));
teams.forEach(t => { if (t.logo && fs.existsSync(new URL(t.logo, D))) fs.copyFileSync(new URL(t.logo, D), new URL(t.logo, OUT)); else t.logo = null; });
fs.writeFileSync(new URL('teams.json', OUT), JSON.stringify(teams));
/* the past teams and their 24 games: ids only (build-back.mjs) */
{ const { build } = await import(new URL('build-back.mjs', D)); fs.writeFileSync(new URL('back.json', OUT), JSON.stringify(build(teams))); }
/* every script is asked for by what is in it (?v=): after an update a page kept on the phone gets its own scripts back, never half old and half new (sw.js) */
h = h.replace(/<script src="([\w-]+\.js)">/g, (m, f) => `<script src="${f}?v=${createHash('sha1').update(fs.readFileSync(new URL(f, OUT), 'utf8').replace(/\r\n/g, '\n')).digest('hex').slice(0, 8)}">`);
fs.writeFileSync(new URL('index.html', OUT), h);
console.log('built public/season/', fs.readdirSync(OUT).join(' '));
