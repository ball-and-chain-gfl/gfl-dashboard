/* Season Mode ratings rebuild (12-10): a before-and-after page of every offensive card, from ratings-preview.json, with a
 * few example cards drawn the way the game draws them (tag icon under the overall).
 *   node docs/season-mode/build-ratings-page.mjs   -> ratings-preview.html (a static page, phone first) */
import fs from 'node:fs';
import { tagSVG } from './tag-icons.mjs';
const D = new URL('./', import.meta.url);
const { names: NAMES, cards } = JSON.parse(fs.readFileSync(new URL('ratings-preview.json', D), 'utf8'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SHORT = { Arm: 'ARM', Accuracy: 'ACC', Legs: 'LEGS', Escape: 'ESC', Speed: 'SPD', Elusiveness: 'ELU', Power: 'POW', Receiving: 'REC', Hands: 'HND', 'Route running': 'RTE', Contested: 'CON', Blocking: 'BLK' };
const ABR = { Arm: 'Arm', Accuracy: 'Acc', Legs: 'Leg', Escape: 'Esc', Speed: 'Spd', Elusiveness: 'Elu', Power: 'Pow', Receiving: 'Rec', Hands: 'Hnd', 'Route running': 'Rte', Contested: 'Con', Blocking: 'Blk' };
const TIERS = ['legend', 'gold', 'silver', 'bronze'], TN = { legend: 'Legend', gold: 'Gold', silver: 'Silver', bronze: 'Bronze' };
const POS = [['QB', 'Quarterbacks'], ['RB', 'Running backs'], ['WR', 'Receivers'], ['TE', 'Tight ends']];
const SPD = { RB: 0, WR: 0, TE: 2 }, FIXED = { QB: [], RB: [0], WR: [0], TE: [2, 0] };
const PNAME = { QB: 'quarterbacks', RB: 'backs', WR: 'receivers', TE: 'tight ends' };
const TAGDEF = {
  QB: [['Cannon', 'Arm'], ['Surgeon', 'Accuracy'], ['Dual Threat', 'Legs'], ['Escape Artist', 'Escape: slips sacks, makes plays outside the pocket']],
  RB: [['Home-Run Hitter', 'Speed'], ['Ankle Breaker', 'Elusiveness'], ['Wrecking Ball', 'Power'], ['Swiss Army Knife', 'Receiving: a back the offense throws to, with sure hands']],
  WR: [['Burner', 'Speed'], ['Route Artist', 'Route running'], ['Velcro', 'Hands'], ['Jump Ball King', 'Contested: wins jump balls']],
  TE: [['Sixth Lineman', 'Blocking'], ['Safety Blanket', 'Hands'], ['Seam Ripper', 'Speed'], ['Vertical Threat', 'Contested: wins jump balls']] };
const SPEEDTXT = 'his 40, on one scale for every position: 4.22 = 99, 4.36 = 94, 4.55 = 87, 4.70 = 82. The same 40 is the same Speed at any position.';
const MADE = {
  QB: [['Arm', 'his longest throws in the air over his career and this season (Next Gen), completion rate and share of throws 20+ yards'],
    ['Accuracy', 'completion % over expected, on-target throws (PFR), interception-worthy throws (FTN)'],
    ['Legs', 'his 40, rushing yards a play, scramble yards a dropback'],
    ['Escape', 'sacks when pressured, sacks that were his fault (FTN), EPA a play outside the pocket (FTN)']],
  RB: [['Speed', SPEEDTXT], ['Elusiveness', 'broken tackles a touch (PFR), rush yards over expected (Next Gen), 3-cone and shuttle. In the game it also runs his routes.'],
    ['Power', 'yards after contact a carry (PFR), short-yardage and goal-line conversions (a handful of runs counts toward the middle), weight'],
    ['Receiving', 'new, in place of Hands: how many balls he catches (the season, and a snap on the field: the biggest piece), drops (FTN and PFR) and catches in traffic, EPA a target and against man coverage (beating a linebacker), how deep his targets are (real routes, not just checkdowns), yards after the catch over expected. No jump balls. In the game: his hands and catch reach; his routes come from Elusiveness, and jump balls stay low for every back.']],
  WR: [['Speed', SPEEDTXT], ['Route running', 'separation over expected (Next Gen), EPA a target against man coverage, 3-cone'],
    ['Hands', 'drop rate on catchable balls (FTN) and on targets (PFR), and catches in traffic underneath (contested balls under 15 yards)'], ['Contested', 'jump balls only (contested balls 15+ yards downfield or into the end zone): how many he catches, how often he goes up and gets one, end-zone catch rate, height, vertical, weight']],
  TE: [['Blocking', 'share of his snaps on running plays, few targets a pass-play snap, weight, bench. Its own scale, like Speed: it is a role, so it does not rise with his catching (still a stand-in: real blocking grades are paid)'],
    ['Hands', 'drop rate on catchable balls (FTN) and on targets (PFR), and catches in traffic underneath (contested balls under 15 yards)'], ['Speed', SPEEDTXT], ['Contested', 'jump balls only (contested balls 15+ yards downfield or into the end zone): how many he catches, how often he goes up and gets one, end-zone catch rate, height, vertical, weight']] };
const find = (n, y) => cards.find(c => c.n === n && c.season === y);
const EXAMPLES = [['Tyreek Hill', 2023], ['Puka Nacua', 2025], ['Jahmyr Gibbs', 2024], ['Bucky Irving', 2024], ['Dalvin Cook', 2022], ['Evan Engram', 2022], ['Cole Kmet', 2022], ['Josh Allen', 2022]].map(([n, y]) => find(n, y)).filter(Boolean);
const BRONZE = [['Matthew Stafford', 2023], ['Courtland Sutton', 2023], ['Jonathan Taylor', 2023], ['Isaiah Likely', 2024]].map(([n, y]) => find(n, y)).filter(Boolean);
const SHOT = id => `https://a.espncdn.com/combiner/i?img=/i/headshots/nfl/players/full/${id}.png&w=350`;

/* the game's card (tcHTML in v6-season.js), new ratings, tag icon under the overall */
function gameCard(c) { const N = NAMES[c.pos];
  return `<div class="tc t-${c.t1}"><div class="tc-top"><img src="${SHOT(c.id)}" alt="" loading="lazy"><span class="pos">${c.pos}</span><span class="ovr">${c.r1}</span>
<span class="tagi">${tagSVG(c.tag)}<b>${esc(c.tag)}</b></span></div>
<div class="tc-b"><b>${esc(c.n)}</b><small>${c.season}</small><div class="tc-a">${N.map((l, k) => [l, k]).map(([l, k]) => `<div><span>${ABR[l]}</span><i><b style="width:${Math.max(4, (c.a1[k] - 50) / 49 * 100)}%"></b></i><em>${c.a1[k]}</em></div>`).join('')}</div></div></div>`; }
/* a new look for the card, in the game's own pieces: notched corners, the pack cards' pixel dots in his tier colour, the overall in the pixel font, notched badges, pixel-font ratings with segmented bars, his best one lit */
function newCard(c) { const N = NAMES[c.pos], fx = FIXED[c.pos], best = Math.max(...[0, 1, 2, 3].filter(k => !fx.includes(k)).map(k => c.a1[k]));
  return `<div class="ncw t-${c.t1}"><div class="nc"><div class="nc-in"><div class="nc-art"><div class="nc-dots"></div><img src="${SHOT(c.id)}" alt="" loading="lazy">
<div class="nc-ovr"><b>${c.r1}</b><span>${c.pos}</span></div><div class="nc-tier">${c.season}</div><div class="nc-tag">${tagSVG(c.tag)}<b>${esc(c.tag)}</b></div></div>
<div class="nc-nm"><b>${esc(c.n)}</b></div>
<div class="nc-g">${N.map((l, k) => `<div${!fx.includes(k) && c.a1[k] === best ? ' class="hi"' : ''}><span>${SHORT[l]}</span><b>${c.a1[k]}</b><i><s style="width:${Math.max(4, (c.a1[k] - 50) / 49 * 100)}%"></s></i></div>`).join('')}</div></div></div></div>`; }
/* how one card's numbers come about, in plain words */
function howCard(c) { const N = NAMES[c.pos], fx = FIXED[c.pos], free = [0, 1, 2, 3].filter(k => !fx.includes(k)), best = Math.max(...free.map(k => c.a1[k]));
  const lines = [];
  if (c.pos === 'QB') lines.push(`<b>Overall ${c.r1}</b>: his real ${c.season} season (a quarterback's already counts his running).`);
  else { const s = c.a1[SPD[c.pos]], d = s - c.med, mv = c.r1 - c.r0;
    lines.push(`<b>Overall ${c.r1}</b>: his real ${c.season} season had him at ${c.r0}. Speed ${s} is ${d > 0 ? d + ' over' : d < 0 ? -d + ' under' : 'right at'} the middle for ${PNAME[c.pos]} (${c.med}), ${mv > 0 ? 'which lifts him ' + mv : mv < 0 ? 'which drops him ' + -mv : 'so he stays put'}.`); }
  free.sort((x, y) => c.a1[y] - c.a1[x]).forEach(k => lines.push(c.a1[k] === best ? `<b>${N[k]} ${c.a1[k]}</b>: his best, so it matches his overall.` : `<b>${N[k]} ${c.a1[k]}</b>: ${best - c.a1[k]} under his best; his stats here trail.`));
  if (SPD[c.pos] != null) lines.push(`<b>Speed ${c.a1[SPD[c.pos]]}</b>: ${c.forty ? `his ${c.forty.toFixed(2)} 40` : 'no 40 on record, so the middle for ' + PNAME[c.pos]}.`);
  if (c.pos === 'TE') lines.push(`<b>Blocking ${c.a1[0]}</b>: its own scale, from how he is used and his size.`);
  return `<div class="how"><div class="how-h">${esc(c.n)} ${c.season}</div>${lines.map(l => `<p>${l}</p>`).join('')}</div>`; }

const bar = (v, old, hi) => `<div class="bar"><span class="fill${hi ? ' hi' : ''}" style="width:${Math.round((v - 50) * 2)}%"></span><span class="was" style="left:${Math.round((old - 50) * 2)}%"></span></div>`;
function card(c) {
  const N = NAMES[c.pos], best = Math.max(...c.a1), worst = Math.min(...c.a1);
  const rows = N.map((nm, k) => { const v = c.a1[k], o = c.g0[k], d = v - o;
    return `<div class="rt${v === best ? ' best' : v === worst ? ' worst' : ''}"><span class="lb">${SHORT[nm]}</span>${bar(v, o, v === best)}<span class="nv">${v}</span><span class="ov">${(d > 0 ? '+' : '') + d}</span></div>`; }).join('');
  const why = Object.entries(c.comp).map(([k, m]) => `<div class="why-r"><b>${esc(N[k])}</b> ${Object.entries(m).map(([n, x]) => `${esc(n)} <i>${x == null ? '–' : x}</i>`).join(' · ')}</div>`).join('');
  const dO = c.r1 - c.r0;
  return `<article class="c t-${c.t1}"><header><div class="nm">${esc(c.n)} <span class="yr">${c.season}</span></div><div class="ovr"><span class="o0">${c.r0}</span>→<span class="o1">${c.r1}</span>${dO ? `<span class="dO ${dO > 0 ? 'up' : 'dn'}">${dO > 0 ? '+' : ''}${dO}</span>` : ''}</div></header>
<div class="tagline"><span class="tag">${tagSVG(c.tag)}${esc(c.tag)}</span>${c.t0 !== c.t1 ? `<span class="tmove">${TN[c.t0]} → ${TN[c.t1]}</span>` : ''}</div>${rows}
<details class="why"><summary>Where it comes from</summary><p class="hint">Each stat's rank among the ${PNAME[c.pos]}' cards, 0–99.${c.forty ? ' 40: ' + c.forty.toFixed(2) + '.' : ''}</p>${why}</details></article>`; }
const sections = POS.map(([pos, title]) => { const g = cards.filter(c => c.pos === pos).sort((a, b) => b.r1 - a.r1 || b.r0 - a.r0);
  const moves = g.filter(c => c.t0 !== c.t1), tags = {}; g.forEach(c => { tags[c.tag] = (tags[c.tag] || 0) + 1; });
  const L = g.filter(c => c.t1 === 'legend'), med = a => [...a].sort((x, y) => x - y)[a.length >> 1];
  const tiers = TIERS.map(t => { const tg = g.filter(c => c.t1 === t); if (!tg.length) return '';
    return `<details class="tier"${t === 'legend' || t === 'gold' ? ' open' : ''}><summary><span class="tn t-${t}">${TN[t]}</span> <span class="cnt">${tg.length} cards</span></summary><div class="grid">${tg.map(card).join('')}</div></details>`; }).join('');
  return `<section id="${pos}"><h2>${title}</h2>
<div class="facts"><div><b>${moves.length}</b><span>changed tier (${moves.filter(c => c.r1 > c.r0).length} up, ${moves.filter(c => c.r1 < c.r0).length} down)</span></div>
<div><b>${med(L.map(c => Math.max(...c.a1)))} / ${med(L.map(c => Math.min(...c.a1)))}</b><span>a legend's best / worst rating (middle legend)</span></div></div>
<details class="made"><summary>What the ratings are made of</summary>${MADE[pos].map(([n, t]) => `<p><b>${n}</b> ${esc(t)}</p>`).join('')}</details>
<div class="tags">${TAGDEF[pos].map(([t, d]) => `<div class="tg"><span class="ti">${tagSVG(t)}</span><span class="tt"><b>${esc(t)}</b><span>${esc(d)}</span></span><span class="tc2">${tags[t] || 0}</span></div>`).join('')}</div>
${tiers}</section>`; }).join('');
const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>GFL Seasons ratings: before and after</title>
<link href="https://fonts.googleapis.com/css2?family=Silkscreen&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{--bg:#0E1013;--card:#1A1E25;--line:#2C323D;--text:#FDFEFC;--text2:rgba(253,254,252,.76);--text3:rgba(253,254,252,.54);--acc:#3f8fea;--up:#5fd39a;--dn:#ff7b7b;
 --legend:#2F86EB;--gold:#F0CE26;--silver:#C9CED6;--bronze:#C08552;--sans:Inter,system-ui,-apple-system,'Segoe UI',sans-serif;--mono:ui-monospace,'SFMono-Regular',Consolas,monospace;--px:Silkscreen,Inter,sans-serif;
 --p1:#1A1E25;--p2:#242933;--p3:#2C323D;--night:#0E1013;
 --notch:polygon(0 4px,4px 4px,4px 0,calc(100% - 4px) 0,calc(100% - 4px) 4px,100% 4px,100% calc(100% - 4px),calc(100% - 4px) calc(100% - 4px),calc(100% - 4px) 100%,4px 100%,4px calc(100% - 4px),0 calc(100% - 4px));
 --notch2:polygon(0 2px,2px 2px,2px 0,calc(100% - 2px) 0,calc(100% - 2px) 2px,100% 2px,100% calc(100% - 2px),calc(100% - 2px) calc(100% - 2px),calc(100% - 2px) 100%,2px 100%,2px calc(100% - 2px),0 calc(100% - 2px))}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.45 var(--sans)}
.wrap{max-width:1100px;margin:0 auto;padding:20px 16px 60px}
h1{font:600 28px/1.15 Georgia,serif;margin:6px 0 8px}h2{font:700 20px var(--sans);margin:34px 0 12px;padding-top:6px;border-top:1px solid var(--line)}
.kicker{font:600 11px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--acc)}
.lede{color:var(--text2);margin:0 0 12px;max-width:720px}.lede b{color:var(--text)}
ol.how{margin:0 0 14px;padding-left:20px;color:var(--text2);max-width:720px}ol.how li{margin:5px 0}ol.how b{color:var(--text)}
nav{position:sticky;top:0;z-index:5;background:rgba(14,16,19,.94);backdrop-filter:blur(6px);display:flex;gap:6px;padding:10px 16px;margin:0 -16px;border-bottom:1px solid var(--line)}
nav a{flex:1;text-align:center;font:600 12px var(--mono);letter-spacing:.08em;color:var(--text);text-decoration:none;border:1px solid var(--line);border-radius:10px;padding:9px 0;background:var(--card)}
.box{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px;margin:0 0 14px;box-shadow:0 2px 10px rgba(0,0,0,.25)}
.box h3{font:700 15px var(--sans);margin:0 0 4px}.box .sub{font-size:13px;color:var(--text3);margin:0 0 10px}
.spt{width:100%;border-collapse:collapse;font-size:13px}.spt td{padding:7px 4px;border-top:1px solid var(--line);vertical-align:top}.spt td:first-child{font:600 12px var(--mono);white-space:nowrap;color:var(--text)}.spt td:nth-child(2){font-weight:800;text-align:center}.spt td:last-child{color:var(--text2)}
/* the game's cards */
.tcs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
@media (min-width:640px){.tcs{grid-template-columns:repeat(4,minmax(0,1fr))}}
.tc{--tc:var(--line);border:2px solid transparent;background:linear-gradient(var(--p1),var(--p1)) padding-box,var(--tc) border-box;clip-path:var(--notch2);display:flex;flex-direction:column;min-width:0}
.tc.t-legend{--tc:var(--legend)}.tc.t-gold{--tc:var(--gold)}.tc.t-silver{--tc:var(--silver)}.tc.t-bronze{--tc:var(--bronze)}
.tc-top{position:relative;height:84px;background:var(--p2);overflow:hidden}
.tc-top img{position:absolute;left:50%;bottom:0;height:78px;transform:translateX(-50%)}
.tc-top .pos{position:absolute;left:7px;top:7px;font:700 10px/1 var(--sans);letter-spacing:.08em;color:var(--text2);background:var(--night);padding:4px 5px;clip-path:var(--notch2)}
.tc-top .ovr{position:absolute;right:7px;top:6px;font:400 24px/1 var(--px);color:var(--tc);text-shadow:0 2px 0 rgba(0,0,0,.6)}
.tc-top .tagi{position:absolute;left:6px;bottom:6px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;gap:4px;padding:3px 5px 3px 4px;background:var(--tc);color:#0E1013;clip-path:var(--notch2)}
.tc-top .tagi svg{flex:0 0 auto;width:11px;height:11px}
.tc-top .tagi b{font:800 7px/1.15 var(--sans);letter-spacing:.05em;text-transform:uppercase;color:#0E1013}
.tc-b{padding:8px 9px 9px;display:flex;flex-direction:column;gap:6px;flex:1}
.tc-b>b{font:700 13.5px/1.2 var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tc-b>small{font:500 11px/1.3 var(--sans);color:var(--text3);margin-top:-4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tc-a{display:flex;flex-direction:column;gap:5px}
.tc-a div{display:grid;grid-template-columns:30px 1fr 20px;align-items:center;gap:6px;font:700 9px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--text3)}
.tc-a i{display:block;height:5px;background:repeating-linear-gradient(90deg,var(--p3) 0 3px,transparent 3px 5px)}
.tc-a i b{display:block;height:100%;background:repeating-linear-gradient(90deg,var(--tc) 0 3px,transparent 3px 5px)}
.tc-a em{font:700 11px/1 var(--sans);font-style:normal;color:var(--text);text-align:right}
/* the new card */
.ncs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
@media (min-width:640px){.ncs{grid-template-columns:repeat(4,minmax(0,1fr))}}
@keyframes shine{to{transform:translateX(120%)}}
.ncw{--tc:var(--line);min-width:0;filter:drop-shadow(0 6px 10px rgba(0,0,0,.4))}
.ncw.t-legend{--tc:var(--legend);filter:drop-shadow(0 0 9px color-mix(in srgb,var(--legend) 55%,transparent))}.ncw.t-gold{--tc:var(--gold);filter:drop-shadow(0 0 9px color-mix(in srgb,var(--gold) 45%,transparent))}
.ncw.t-silver{--tc:var(--silver)}.ncw.t-bronze{--tc:var(--bronze)}
.nc{position:relative;padding:2px;background:var(--tc);clip-path:var(--notch2)}
.nc-in{background:var(--p1);clip-path:var(--notch2);display:flex;flex-direction:column;overflow:hidden}
.nc::after{content:'';position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.4) 50%,transparent 65%);transform:translateX(-120%);pointer-events:none;z-index:3}
.nc:hover::after{animation:shine .9s ease-out}
.nc-art{position:relative;height:112px;background:linear-gradient(180deg,color-mix(in srgb,var(--tc) 22%,var(--p2)),var(--p2) 70%);overflow:hidden;border-bottom:1px dashed color-mix(in srgb,var(--tc) 60%,transparent)}
.nc-dots{position:absolute;inset:0;background:color-mix(in srgb,var(--tc) 55%,transparent);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='6'%3E%3Crect width='2' height='2' fill='%23fff'/%3E%3C/svg%3E") 0 0/6px 6px repeat,linear-gradient(#000,transparent 85%);-webkit-mask-composite:source-in;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='6' height='6'%3E%3Crect width='2' height='2' fill='%23fff'/%3E%3C/svg%3E") 0 0/6px 6px repeat,linear-gradient(#000,transparent 85%);mask-composite:intersect}
.nc-art img{position:absolute;left:50%;bottom:0;height:100px;transform:translateX(-50%)}
.nc-ovr{position:absolute;left:7px;top:6px;display:flex;flex-direction:column;align-items:center;gap:4px;z-index:1}
.nc-ovr b{font:400 30px/1 var(--px);color:var(--tc);text-shadow:0 2px 0 rgba(0,0,0,.6)}
.nc-ovr span{font:700 10px/1 var(--sans);letter-spacing:.08em;color:var(--text2);background:var(--night);padding:4px 5px;clip-path:var(--notch2)}
.nc-tier{position:absolute;right:7px;top:8px;z-index:1;font:600 9.5px/1 var(--mono);letter-spacing:.06em;color:var(--tc);border:1px solid color-mix(in srgb,var(--tc) 50%,transparent);padding:3px 4px;background:var(--night)}
.nc-tag{position:absolute;left:6px;bottom:6px;z-index:1;display:flex;align-items:center;gap:4px;padding:3px 5px 3px 4px;background:var(--tc);color:#0E1013;clip-path:var(--notch2);white-space:nowrap}
.nc-tag svg{flex:0 0 auto;width:11px;height:11px}.nc-tag b{font:800 7px/1.15 var(--sans);letter-spacing:.05em;text-transform:uppercase}
.nc-nm{display:flex;margin:8px 8px 6px;padding:5px 7px;background:var(--p2);box-shadow:inset 2px 0 0 var(--tc)}
.nc-nm b{font:700 13px/1.2 var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nc-nm i{font:500 10px/1 var(--mono);font-style:normal;color:var(--text3)}
.nc-g{display:grid;grid-template-columns:1fr 1fr;gap:3px;padding:0 8px 8px}
.nc-g div{background:var(--p3);padding:6px 6px 6px 7px;display:grid;grid-template-columns:1fr auto;align-items:center;row-gap:5px;clip-path:var(--notch2)}
.nc-g span{font:700 9px/1 var(--sans);letter-spacing:.06em;color:var(--text3)}
.nc-g b{font:400 15px/1 var(--px);color:var(--text)}
.nc-g i{grid-column:1/-1;display:block;height:4px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.1) 0 3px,transparent 3px 5px)}
.nc-g s{display:block;height:100%;background:repeating-linear-gradient(90deg,var(--tc) 0 3px,transparent 3px 5px)}
.nc-g .hi{background:color-mix(in srgb,var(--tc) 22%,var(--p2));box-shadow:inset 2px 0 0 var(--tc)}.nc-g .hi span{color:var(--tc)}.nc-g .hi b{color:var(--tc)}
.hows{display:grid;grid-template-columns:1fr;gap:8px;margin-top:10px}@media (min-width:720px){.hows{grid-template-columns:1fr 1fr}}
.how{background:var(--p2);border-radius:10px;padding:10px 12px}.how-h{font:700 13px var(--sans);margin-bottom:4px}.how p{margin:3px 0;font-size:13px;color:var(--text2)}.how b{color:var(--text)}
/* the list */
.facts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}.facts div{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.facts b{display:block;font:700 20px var(--sans)}.facts span{font-size:12px;color:var(--text2)}
details>summary{cursor:pointer;list-style:none}details>summary::-webkit-details-marker{display:none}
.made{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin-bottom:10px}.made summary{font:600 12px var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--text2)}
.made p{margin:8px 0 0;font-size:13px;color:var(--text2)}.made b{color:var(--text)}
.tags{display:grid;grid-template-columns:1fr;gap:6px;margin-bottom:14px}.tg{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:8px 10px}
.ti{flex:0 0 auto;width:32px;height:32px;border-radius:8px;background:var(--p3);color:var(--gold);display:flex;align-items:center;justify-content:center}.ti svg{width:18px;height:18px}
.tt{flex:1;display:flex;flex-direction:column;font-size:13px;color:var(--text2);min-width:0}.tt b{color:var(--text);font-size:14px}.tc2{font:600 12px var(--mono);color:var(--text3)}
.tag{display:inline-flex;align-items:center;gap:5px;font:700 11px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:#0E1013;background:var(--gold);border-radius:6px;padding:3px 7px 3px 5px;white-space:nowrap}.tag svg{width:13px;height:13px}
.tier{margin:12px 0}.tier>summary{display:flex;align-items:center;gap:10px;padding:8px 0}.tn{font:700 13px var(--mono);letter-spacing:.1em;text-transform:uppercase}.cnt{font-size:13px;color:var(--text3)}
.tn.t-legend{color:var(--legend)}.tn.t-gold{color:var(--gold)}.tn.t-silver{color:var(--silver)}.tn.t-bronze{color:var(--bronze)}
.grid{display:grid;grid-template-columns:1fr;gap:10px}
.c{background:var(--card);border:1px solid var(--line);border-left:3px solid var(--line);border-radius:12px;padding:12px;box-shadow:0 2px 10px rgba(0,0,0,.25)}
.c.t-legend{border-left-color:var(--legend)}.c.t-gold{border-left-color:var(--gold)}.c.t-silver{border-left-color:var(--silver)}.c.t-bronze{border-left-color:var(--bronze)}
.c header{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.nm{font:600 16px var(--sans)}.yr{font:500 12px var(--mono);color:var(--text3)}
.c .ovr{font:600 13px var(--mono);color:var(--text2);white-space:nowrap}.o1{font-size:18px;color:var(--text);margin-left:2px}.dO{margin-left:6px;font-size:12px}.up{color:var(--up)}.dn{color:var(--dn)}
.tagline{display:flex;align-items:center;gap:8px;margin:6px 0 8px;flex-wrap:wrap}.tmove{font:600 11px var(--mono);color:var(--text2)}
.rt{display:grid;grid-template-columns:38px 1fr 26px 38px;align-items:center;gap:8px;margin:4px 0}.lb{font:600 11px var(--mono);letter-spacing:.06em;color:var(--text2)}
.bar{position:relative;height:8px;background:#232833;border-radius:4px}.fill{position:absolute;left:0;top:0;bottom:0;background:#4a5568;border-radius:4px}.fill.hi{background:var(--acc)}
.was{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--text3);border-radius:1px}
.nv{font:700 15px var(--sans);text-align:right}.ov{font:500 11px var(--mono);color:var(--text3);text-align:right}
.rt.best .lb,.rt.best .nv{color:var(--text)}.rt.worst .nv{color:var(--dn)}
.why{margin-top:8px}.why summary{font:600 11px var(--mono);letter-spacing:.06em;color:var(--text3);text-transform:uppercase}
.hint{font-size:12px;color:var(--text3);margin:6px 0}.why-r{font-size:12px;color:var(--text2);margin:4px 0}.why-r b{color:var(--text)}.why-r i{font-style:normal;font-family:var(--mono);color:var(--text)}
.key{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--text2);margin:6px 0 4px}.key i{display:inline-block;width:2px;height:12px;background:var(--text3);vertical-align:middle;margin-right:5px}
@media(min-width:720px){.grid{grid-template-columns:1fr 1fr}.tags{grid-template-columns:1fr 1fr}h1{font-size:34px}}
@media(min-width:1040px){.grid{grid-template-columns:1fr 1fr 1fr}}
</style></head><body><div class="wrap">
<div class="kicker">GFL Seasons · preview, not live</div>
<h1>Ratings: before and after</h1>
<p class="lede">Every offensive card, rebuilt from stats that show <b>how</b> he plays rather than how big his season was. Nothing here is in the game yet.</p>
<ol class="how"><li><b>Overall:</b> the real season, nudged by speed (a quarterback's real season only). Each position keeps the same number of 99s and legends; who holds them moves. Overalls and tiers are the game's: it lifts every overall under 88 onto its 68-99 card scale (a 79 shows as 82), and the ratings built from the overall get the same lift, so a number means what a defender's does.</li>
<li><b>Speed:</b> his 40, on one scale for every position: 4.22 = 99, 4.36 = 94, 4.55 = 87, 4.70 = 82.</li>
<li><b>His best rating is his overall.</b> Each other rating sits below it by how far his stats there trail, judged against cards of his level. A legend's weakest bottoms out around the low 70s. A tight end's Blocking stands on its own, like Speed.</li>
<li><b>Tag:</b> his best rating. Speed (a tight end's Blocking) takes it instead when it's in the top 30% at his position and stands out more. One tag, no combos. Its icon and name sit on the card's photo.</li>
<li><b>Small samples:</b> a stat from a handful of plays (short-yardage runs, jump balls, end-zone and traffic catches) counts toward the middle, so two extra conversions can't swing a rating.</li></ol>

<div class="box"><h3>In the game</h3><p class="sub">How some cards would look: the tag on the photo, Speed back on the card as a bar.</p>
<div class="tcs">${EXAMPLES.map(gameCard).join('')}</div>
<h3 style="margin:16px 0 8px">Bronze</h3>
<div class="tcs">${BRONZE.map(gameCard).join('')}</div>
<details class="made" style="margin:10px 0 0"><summary>How these cards add up</summary><div class="hows">${[...EXAMPLES, ...BRONZE].map(howCard).join('')}</div></details></div>

<div class="box"><h3>A new card look</h3><p class="sub">The same cards in the game's own style, with more going on: a bigger photo on the pack cards' pixel dots in his tier colour, the overall over his position, the season top right, ratings in the pixel font with his best one lit up. Hover a card for the shine.</p>
<div class="ncs">${EXAMPLES.map(newCard).join('')}</div>
<h3 style="margin:16px 0 8px">Bronze</h3>
<div class="ncs">${BRONZE.map(newCard).join('')}</div></div>

<div class="box"><h3>Speed against the defense</h3><p class="sub">For the game step (not built yet): Speed becomes his top speed, and defenders get real 40 times on the same scale. Each man keeps his place among the players at his position, matched to the same place in real 40s (players drafted in rounds 1-3 since 2010): corners' middle is 4.45, safeties 4.48, linebackers 4.62, linemen 4.87. Today the defenders are faster than real life: a receiver outruns only 1 corner in 9.</p>
<table class="spt"><tr><td>4.29</td><td>96</td><td>Tyreek Hill. Faster than almost every defender (96% of corners).</td></tr>
<tr><td>4.36</td><td>94</td><td>Jahmyr Gibbs. Outruns about 9 corners and safeties in 10.</td></tr>
<tr><td>4.42</td><td>92</td><td>Evan Engram. Faster than 2 corners in 3, 3 safeties in 4, nearly every linebacker.</td></tr>
<tr><td>4.55</td><td>87</td><td>Bucky Irving. Outruns 1 corner in 10 and 1 safety in 4, but 3 linebackers in 4.</td></tr>
<tr><td>4.70</td><td>82</td><td>No corner or safety; 1 linebacker in 4.</td></tr></table></div>

<div class="box"><h3>Against the defenders</h3><p class="sub">For the game step (not built yet). A number should mean the same on both sides, so the ten players behind each defense card get the offense card's shape: his best rating is his overall, the other two trail it the way an offense card's do at that overall. The defense cards themselves don't change. A corner on the 2022 Patriots, today coverage 98, ball hawk 99, tackling 95, becomes ball hawk 98, coverage 86, tackling 79.</p>
<table class="spt"><tr><td>Offense minus defense</td><td>Today</td><td>New</td></tr>
<tr><td>Route running vs coverage</td><td>-3</td><td>-2</td></tr>
<tr><td>Hands vs ball hawk</td><td>-2</td><td>-1</td></tr>
<tr><td>Contested vs ball hawk</td><td>-2</td><td>-2</td></tr>
<tr><td>Elusiveness vs tackling</td><td>-2</td><td>-1</td></tr>
<tr><td>Power vs tackling</td><td>-3</td><td>-1</td></tr>
<tr><td>Blocking vs run stop</td><td>-2</td><td>-2</td></tr>
<tr><td>Blocking vs pass rush</td><td>-2</td><td>-2</td></tr>
<tr><td>Escape vs pass rush</td><td>-1</td><td>-3</td></tr></table>
<table class="spt" style="margin-top:10px"><tr><td>How often he is faster</td><td>Today</td><td>New</td></tr>
<tr><td>Receiver vs corner</td><td>11%</td><td>44%</td></tr>
<tr><td>Receiver vs safety</td><td>9%</td><td>54%</td></tr>
<tr><td>Back vs linebacker</td><td>49%</td><td>77%</td></tr>
<tr><td>Back vs safety</td><td>17%</td><td>44%</td></tr>
<tr><td>Tight end vs linebacker</td><td>4%</td><td>38%</td></tr>
<tr><td>Tight end vs safety</td><td>1%</td><td>11%</td></tr></table>
<p class="sub" style="margin:10px 0 0">The defense keeps the +2 edge it plays with today. How these play out on the field gets tuned in the bot tests.</p></div>

<div class="key"><span><i></i>his rating in the game today</span><span>small number: change from today</span><span style="color:var(--dn)">red: his weakest</span></div>
<nav>${POS.map(([p]) => `<a href="#${p}">${p}</a>`).join('')}</nav>
${sections}
<p class="hint" style="margin-top:30px">Data: nflverse (play-by-play, FTN Data charting under CC-BY-SA 4.0, Next Gen Stats, Pro Football Reference advanced stats, participation, combine). Photos: ESPN. Built ${new Date().toISOString().slice(0, 10)}.</p>
</div></body></html>`;
fs.writeFileSync(new URL('ratings-preview.html', D), html);
console.log('page', (html.length / 1024).toFixed(0) + ' KB', cards.length, 'cards,', EXAMPLES.length + BRONZE.length, 'examples');
