/* ── any slide as a real 1080 x 1920 picture ──
   The page opens itself again in a hidden 405 x 720 frame (?shoot), turns to the slide there with nothing moving,
   and draws exactly what is on it: every colour block, photo, bulb and letter at the place the browser put it.
   No screenshot service and nothing sent anywhere. */
const SHOOT=/[?&]shoot/.test(location.search), PIC_W=1080, PIC_H=1920;
const picWait=ms=>new Promise(r=>setTimeout(r,ms)), picFrame=()=>Promise.race([new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),picWait(250)]);

/* grey, darkened photos (the trade ghosts, the guy you started) are worked out dot by dot, since Safari has no canvas filter */
function picGrey(im,w,h,b){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);const d=x.getImageData(0,0,c.width,c.height),p=d.data;for(let i=0;i<p.length;i+=4)p[i]=p[i+1]=p[i+2]=(p[i]*.2126+p[i+1]*.7152+p[i+2]*.0722)*b;x.putImageData(d,0,0);return c;}
function picBox(x,r,rad){x.beginPath();rad>0&&x.roundRect?x.roundRect(r.x,r.y,r.width,r.height,rad):x.rect(r.x,r.y,r.width,r.height);}
function picText(x,node,s,k){const t=node.data,g=document.createRange(),up=s.textTransform==='uppercase',tab=/tabular/.test(s.fontVariantNumeric),ls=parseFloat(s.letterSpacing)||0;if(!t.trim())return;x.font=`${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;x.fillStyle=s.color;x.textBaseline='alphabetic';x.textAlign='left';const m=x.measureText('Hg');
 for(let i=0;i<t.length;i++){if(/\s/.test(t[i]))continue;g.setStart(node,i);g.setEnd(node,i+1);const r=g.getClientRects()[0];if(!r||!r.width)continue;const c=up?t[i].toUpperCase():t[i];x.fillText(c,tab?r.x+(r.width-ls-x.measureText(c).width)/2:r.x,r.y+(r.height-m.fontBoundingBoxAscent-m.fontBoundingBoxDescent)/2+m.fontBoundingBoxAscent);}}
function picDraw(x,e,op,grey,k){const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden')return;const r=e.getBoundingClientRect(),px=v=>parseFloat(v)||0,rad=px(s.borderTopLeftRadius),fl=/grayscale/.test(s.filter)?+(s.filter.match(/brightness\(([\d.]+)/)||[0,1])[1]:grey;x.save();x.globalAlpha=op*parseFloat(s.opacity);const o=x.globalAlpha;
 if(s.clipPath.startsWith('polygon')){x.beginPath();s.clipPath.slice(8,-1).split(',').forEach((p,i)=>{const [a,b]=p.trim().split(/\s+/).map((v,j)=>/%/.test(v)?parseFloat(v)/100*(j?r.height:r.width):px(v));x[i?'lineTo':'moveTo'](r.x+a,r.y+b);});x.closePath();x.clip();}
 const sh=s.boxShadow.match(/^(rgba?\([^)]+\)) 0px 0px 0px ([\d.]+)px( inset)?/);
 if(sh&&!sh[3]){const n=+sh[2];x.fillStyle=sh[1];picBox(x,{x:r.x-n,y:r.y-n,width:r.width+2*n,height:r.height+2*n},rad?rad+n:0);x.fill();}
 if(!/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor)){x.fillStyle=s.backgroundColor;picBox(x,r,rad);x.fill();}
 if(sh&&sh[3]){const n=+sh[2];x.strokeStyle=sh[1];x.lineWidth=n;x.strokeRect(r.x+n/2,r.y+n/2,r.width-n,r.height-n);}
 if(e.classList.contains('bc')){x.fillStyle='#171717';for(let q=0;q<r.width;q+=13)for(const [a,b] of [[0,2],[5,6],[8,11]])if(q+a<r.width)x.fillRect(r.x+q+a,r.y,Math.min(b-a,r.width-q-a),r.height);}
 [['Top',0,0,1,0],['Bottom',0,1,1,0],['Left',0,0,0,1],['Right',1,0,0,1]].forEach(([n,ox,oy,h,v])=>{const w=px(s['border'+n+'Width']),st=s['border'+n+'Style'];if(!w||st==='none')return;const c=s['border'+n+'Color'];if(st==='dashed'){x.strokeStyle=c;x.lineWidth=w;x.setLineDash([3,3]);x.beginPath();x.moveTo(r.x,r.y+w/2);x.lineTo(r.right,r.y+w/2);x.stroke();x.setLineDash([]);}else{x.fillStyle=c;x.fillRect(ox?r.right-w:r.x,oy?r.bottom-w:r.y,h?r.width:w,v?r.height:w);}});
 if(e.tagName==='CANVAS'){if(e.width)x.drawImage(e,r.x,r.y,r.width,r.height);}
 else if(e.tagName==='IMG'){if(e.naturalWidth){const pl=px(s.paddingLeft),pt=px(s.paddingTop),W=r.width-pl-px(s.paddingRight),H=r.height-pt-px(s.paddingBottom),nw=e.naturalWidth,nh=e.naturalHeight,z=s.objectFit==='contain'?Math.min(W/nw,H/nh):s.objectFit==='cover'?Math.max(W/nw,H/nh):0,w=z?nw*z:W,h=z?nh*z:H,[ax,ay]=s.objectPosition.split(' ').map(v=>/%/.test(v)?parseFloat(v)/100:.5);picBox(x,r,rad);x.clip();x.imageSmoothingQuality='high';const dx=r.x+pl+(W-w)*ax,dy=r.y+pt+(H-h)*ay;x.drawImage(fl===null?e:picGrey(e,w*k,h*k,fl),dx,dy,w,h);}}
 else{ if(/hidden|clip/.test(s.overflowX)){x.beginPath();x.rect(r.x,r.y,r.width,r.height);x.clip();}
  [...e.childNodes].map((n,i)=>[n,i,n.nodeType===1?Math.min(0,parseInt(getComputedStyle(n).zIndex)||0):0]).sort((a,b)=>a[2]-b[2]||a[1]-b[1]).forEach(([n])=>{if(n.nodeType===3)picText(x,n,s,k);else if(n.nodeType===1&&!n.matches('button,script,style,select'))picDraw(x,n,o,fl,k);}); }
 x.restore();}

/* in the hidden frame: turn to slide k and hand back the picture */
async function picTake(k){go(k);const c=cards[k],ims=[...c.querySelectorAll('img'),...document.querySelectorAll('.wr-hd img')];await Promise.all(ims.map(im=>im.complete&&im.naturalWidth?im.decode().catch(()=>{}):new Promise(r=>{im.addEventListener('load',r,{once:true});setTimeout(r,5000);})));await document.fonts.ready;await picFrame();live.forEach(w=>w.still&&w.still());await picFrame();
 const cv=document.createElement('canvas'),K=PIC_W/innerWidth;cv.width=PIC_W;cv.height=PIC_H;const x=cv.getContext('2d');x.scale(K,K);x.fillStyle='#141414';x.fillRect(0,0,innerWidth,innerHeight);picDraw(x,c,1,null,K);picDraw(x,document.querySelector('.wr-hd'),1,null,K);return new Promise((ok,no)=>cv.toBlob(b=>b?ok(b):no(new Error('no picture')),'image/png'));}

/* on the page you see: make it a moment after you land on a slide, so it is ready before you tap */
let picWin=null, picKey='', picQ=Promise.resolve(); const picDone=new Map();
function picOpen(){if(picWin)return picWin;picWin=new Promise(ok=>{const f=document.createElement('iframe');f.id='picframe';f.title='';f.tabIndex=-1;f.setAttribute('aria-hidden','true');f.style.cssText='position:fixed;left:-900px;top:0;width:405px;height:720px;border:0;opacity:0;pointer-events:none;';f.src=location.pathname+'?shoot&still&t='+me;f.onload=async()=>{for(let n=0;n<80&&!f.contentWindow.picReady;n++)await picWait(60);ok(f.contentWindow);};document.body.appendChild(f);});return picWin;}
function picFor(team,k){const key=team+':'+k;if(!picDone.has(key)){const job=picQ.then(async()=>{const w=await picOpen();await w.picTeam(team);const b=await w.picTake(k);return new File([b],'gfl-wrapped-2026-'+(k+1)+'.png',{type:'image/png'});});picQ=job.catch(()=>{});job.catch(()=>picDone.delete(key));picDone.set(key,job);}return picDone.get(key);}
