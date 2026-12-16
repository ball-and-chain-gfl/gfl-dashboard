/* What If and Season Wrapped read two settled files. They are public, so nothing about a person may be in them, and
   their numbers have to agree with each other and with the season they came from. */
import fs from 'fs';
let pass=0, fail=0; const ok=(n,g,w)=>{ const a=JSON.stringify(g), b=JSON.stringify(w); if(a===b){ pass++; console.log('  PASS  '+n); } else { fail++; console.log('  FAIL  '+n+'\n          got  '+a+'\n          want '+b); } };
const P=new URL('../public/',import.meta.url), raw=f=>fs.readFileSync(new URL(f,P),'utf8'), wi=raw('data/whatif-2026.json'), wr=raw('data/wrapped-2026.json'), W=JSON.parse(wi), R=JSON.parse(wr), ids=Object.keys(R.T);
for(const [n,s] of [['what if',wi],['wrapped',wr]]) ok(n+': no ESPN owner ids, emails or sign-in fields',[/[0-9A-F]{8}-[0-9A-F]{4}-/i.test(s),/@[a-z0-9.-]+\.[a-z]/i.test(s),/"k[12]"|"owner/i.test(s)],[false,false,false]);
ok('all twelve teams are in both',[ids.length,Object.keys(W.M).length,Object.keys(W.S[2026].t).length],[12,12,12]);
const rec=(y,t)=>{ let w=0,l=0; for(const k in W.S[y].g){ const g=W.S[y].g[k][t]; if(!g) continue; const o=W.S[y].g[k][g[1]][0]; g[0]>o?w++:g[0]<o?l++:0; } return [w,l]; };
ok('every 2026 record is the same in both and adds up from the games',ids.filter(t=>JSON.stringify(rec(2026,t))!==JSON.stringify([R.T[t].w,R.T[t].l])||JSON.stringify(W.M[t].r)!==JSON.stringify([R.T[t].w,R.T[t].l])),[]);
for(const y of [2022,2023,2024,2025]){ const s=JSON.parse(raw('data/season-'+y+'.json')); ok(y+': every record is the one ESPN has',s.teams.filter(t=>{ const r=rec(y,t.id); return r[0]!==t.record.overall.wins||r[1]!==t.record.overall.losses; }).map(t=>t.abbrev),[]); }
ok('the old crests it names are on file',Object.values(W.S).flatMap(s=>Object.values(s.t)).filter(t=>t[2]&&!fs.existsSync(new URL('data/logos/'+t[2],P))),[]);
const app=raw('app.js'), idx=raw('index.html'), sw=raw('sw.js');
ok('What If is a page the menu opens',[idx.includes('data-tab="whatif"'),app.includes('id="page-whatif"'),app.includes("if(name==='whatif'")],[true,true,true]);
ok('Wrapped is tied to the season its numbers are from',/const WRAP_SEASON=2026;/.test(app)&&/!==WRAP_SEASON\) return false/.test(app),true);
ok('the new files are kept for offline',['/playoffs.js','/rootfor.js','/whatif.js'].filter(f=>!sw.includes("'"+f+"'")),[]);
console.log('\n'+(fail?'FAILED':'ok')+'  '+pass+' passed, '+fail+' failed'); process.exit(fail?1:0);
