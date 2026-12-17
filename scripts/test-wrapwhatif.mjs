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
/* What If's moves (12-16): the Willys' week 14 call was missing because a bench man projected HIGHER counted as a no-brainer */
const mv=Object.entries(W.M).flatMap(([t,m])=>['bad','good'].flatMap(k=>m[k].map(x=>({t,side:k,...x})))), mar=(t,w)=>{ const g=W.S[2026].g[w][t]; return g[0]-W.S[2026].g[w][g[1]][0]; }, hill=mv.find(x=>x.t==='6'&&x.side==='bad'&&x.k==='bench'&&x.w===14&&x.who==='Justice Hill');
ok('the Willys sat Justice Hill for Audric Estime in week 14, and it cost them the playoffs',hill&&[hill.x,hill.flip,hill.po],['Audric Estime',true,1]);
ok('a lineup call turned a week only when the gap beat the margin, and the margin is the real one',mv.filter(x=>x.k==='bench').filter(x=>Math.abs(x.m-Math.abs(mar(x.t,x.w)))>.06||(x.flip&&(x.side==='bad')!==(mar(x.t,x.w)<0))||Math.abs(x.d-Math.abs(x.a-x.b))>.11||(Math.abs(x.d-x.m)>.11&&x.flip!==(x.d>x.m&&(x.side==='bad')===(mar(x.t,x.w)<0)))).map(x=>x.t+' w'+x.w+' '+x.who),[]);
ok('a move that cost a week names a loss, one that won a week names a win',mv.flatMap(x=>(x.wk||[]).filter(w=>(x.side==='bad')!==(mar(x.t,w)<0)).map(w=>x.t+' w'+w)),[]);
ok('nothing after week 14, when the season these moves are about ended',mv.filter(x=>x.w>14).length,0);
ok('best and worst are the weeks one move turned',Object.entries(W.M).filter(([t,m])=>{ const n=k=>new Set(m[k].flatMap(x=>x.k==='bench'?(x.flip?[x.w]:[]):x.wk||[])).size; return m.best[0]!==m.r[0]+n('bad')||m.worst[0]!==m.r[0]-n('good'); }).map(x=>x[0]),[]);
const zz=ids.flatMap(t=>['bad','good'].flatMap(k=>W.M[t][k].flatMap(x=>(x.z||[]).map(z=>({t,k,x,z})))));
ok('every week a move turns says who comes in and who goes out, and it is enough to turn it',zz.filter(({k,x,z})=>!z.i.length||!z.u.length||(k==='bad'?z.d<=z.m:z.d>=-z.m)||Math.abs(z.i.reduce((a,q)=>a+q[1],0)-z.u.reduce((a,q)=>a+q[1],0)-z.d)>.75&&x.k!=='drop').map(q=>[q.t,q.x.who,q.z]),[]);
ok('the best and worst records are the weeks on the page',ids.filter(t=>{ const n=k=>new Set(zz.filter(q=>q.t===t&&q.k===k).map(q=>q.z.w)).size; return W.M[t].best[0]-W.M[t].r[0]!==n('bad')||W.M[t].r[0]-W.M[t].worst[0]!==n('good'); }),[]);
ok('every player in a swap has a name',[...new Set(zz.flatMap(({z})=>[...z.i,...z.u].map(q=>q[0])))].filter(p=>p&&!W.P[p]),[]);
const lg=ids.flatMap(t=>W.M[t].bad.filter(x=>x.lg).map(x=>[t,x])); ok('the eight long shots are in, each tagged, each one a loss it would have won',[lg.length,lg.every(([,x])=>x.k==='bench'&&x.lg>3&&x.flip&&x.z.length===1)],[8,true]);
const six=ids.slice().sort((a,b)=>R.T[b].w-R.T[a].w||R.T[b].pf-R.T[a].pf).slice(0,6); ok('only a team that missed could have been put in the playoffs, and only one that made it could have missed',mv.filter(x=>x.po&&(x.po>0)===six.includes(x.t)).map(x=>x.t+' '+x.who),[]);
ok('Wrapped\'s wrong call is one of What If\'s',ids.filter(t=>{ const b=R.WR[t].bench; return b&&!W.M[t].bad.some(x=>x.k==='bench'&&x.w===b.w&&x.who===b.who&&x.x===b.x&&x.flip===b.flip); }),[]);
/* ALL MOVES is scored the way the app scores (12-16): "arent using the principles that we use on the app", "where are the other categories" */
const near=(a,b,e=.5)=>Math.abs(a-b)<=e, sum=l=>l.reduce((a,q)=>a+q.v,0), cash=(n)=>(n||0)*W.R, then=x=>(x.nx||[]).reduce((a,q)=>a+sum(q.gv)-sum(q.sv)+cash(q.cg)-cash(q.cs),0);
const net=x=>sum(x.gv)-sum(x.sv)+cash(x.cg)-cash(x.cs)+(x.via||[]).reduce((a,q)=>a+Math.max(0,q.v),0);
ok('a trade is what came back less what was given up, linked trades as one',mv.filter(x=>x.k==='trade'&&!near(x.d,net(x.full||x))).map(x=>[x.t,x.w,x.who,x.d]),[]);
ok('a pickup is his starts less the overbid, and what he was traded for next',mv.filter(x=>x.k==='pick'&&!near(x.d,x.vs-x.oc+then(x))).map(x=>[x.t,x.w,x.who,x.d]),[]);
ok('the overbid costs the waiver rate on every dollar',mv.filter(x=>x.k==='pick'&&!near(x.oc,x.om*W.O,.06)).map(x=>[x.t,x.who]),[]);
ok('a dollar in a trade is on the players\' scale, well under what an overbid costs',W.R>0&&W.R<W.O/3&&mv.filter(x=>x.k==='trade').every(x=>x.rate===W.R),true);
const wat=mv.find(x=>x.t==='1'&&x.k==='trade'&&x.who[0]==='Christian Watson'); ok('the Marathon Men get credit for turning Christian Watson into Chuba Hubbard',wat&&[wat.side,wat.full.gv.map(q=>q.who),wat.full.sv.map(q=>q.who),wat.full.via.map(q=>q.who)],['good',['Chuba Hubbard'],['Josh Allen','DK Metcalf','Derrick Henry'],['Christian Watson']]);
ok('his one week there does not count against them',near(wat.d,wat.full.gv[0].v-sum(wat.full.sv)-50*W.R),true);
ok('a linked trade is one card: its later step is on its own only when it went the other way',mv.filter(x=>x.full).flatMap(x=>mv.filter(y=>y.k==='trade'&&y.t===x.t&&y!==x&&y.x.some(n=>x.full.via.some(q=>q.who===n))&&!!y.in!==(y.side===x.side)).map(y=>[x.t,y.who])),[]);
ok('a traded player who went on to be the main piece of another trade is followed there',mv.filter(x=>x.k==='trade').flatMap(x=>mv.filter(y=>y.k==='trade'&&y.t===x.t&&y!==x&&y.w>=x.w&&y.x.length===1&&x.who.includes(y.x[0])).filter(y=>!(x.nx||[]).some(q=>q.f===y.x[0])).map(y=>[x.t,y.x[0]])),[]);
ok('every kind of move is on both sides of the league',['bench','trade','pick','drop','draft'].filter(k=>!['good','bad'].every(sd=>mv.some(x=>x.side===sd&&x.k===k&&!x.lg))),[]);
ok('paid off is a plus and cost you is a minus',mv.filter(x=>x.k!=='bench'&&!x.flip&&((x.k==='drop'?-x.vs:x.k==='draft'?x.sc:x.d)>0)!==(x.side==='good')).map(x=>[x.t,x.k,x.who]),[]);
const app=raw('app.js'), idx=raw('index.html'), sw=raw('sw.js');
ok('a team first in the league at a position keeps it as its best, the rest go by points; the weak spot the other way round',ids.filter(t=>{ const x=R.WX[t], top=x.pos.filter(q=>q.rk===1), low=x.pos.filter(q=>q.rk===ids.length), d=l=>l.map(q=>q.d); return x.sup.d!==Math.max(...d(top.length?top:x.pos))||top.length&&x.sup.rk!==1||x.weak.d!==Math.min(...d(low.length?low:x.pos))||low.length&&x.weak.rk!==ids.length; }),[]);
const mg=t=>R.WR[t].wk.map(q=>q.m), by=a=>ids.find(t=>R.T[t].a===a), runs=t=>{ let n=1,b=1; mg(t).forEach((x,i,a)=>{ if(i){ n=(x>0)!==(a[i-1]>0)?n+1:1; b=Math.max(b,n); } }); return b; }, big=t=>mg(t).filter(x=>Math.abs(x)>15).length;
ok('nobody shares a manager type, and the two written by hand are true',[new Set(ids.map(t=>R.WX[t].type.n)).size,runs(by('MM')),Math.max(...ids.filter(t=>R.T[t].a!=='MM').map(runs))<10,mg(by('MM')).slice(3,5).every(x=>x<0),big(by('MWM')),Math.max(...ids.filter(t=>R.T[t].a!=='MWM').map(big))<13],[12,10,true,true,13,true]);
ok('What If is a page the menu opens',[idx.includes('data-tab="whatif"'),app.includes('id="page-whatif"'),app.includes("if(name==='whatif'")],[true,true,true]);
ok('Wrapped is tied to the season its numbers are from',/const WRAP_SEASON=2026;/.test(app)&&/!==WRAP_SEASON\) return false/.test(app),true);
ok('the new files are kept for offline',['/playoffs.js','/rootfor.js','/whatif.js'].filter(f=>!sw.includes("'"+f+"'")),[]);
console.log('\n'+(fail?'FAILED':'ok')+'  '+pass+' passed, '+fail+' failed'); process.exit(fail?1:0);
