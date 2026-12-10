// The palace on Explore > Map: every area of the site is a room, every folder a shelf,
// every page a card. Rooms that link sit side by side and share a door; zooming in walks
// into a room, zooming out steps back. The floor plan and the links come from
// .docs/generated/palace.json (written by .docs/tools/palace_data.py); pages you have read
// come from the site's reading history (.docs/reading-history.js), read only.
// Loaded on that page only, by .docs/lazy-libs.js, which calls palace.mount(el) and calls
// the function it returns when the reader leaves the page (every listener goes with it).
(function () {
  'use strict';
  var DATA = '.docs/generated/palace.json';
  var loading = null;
  function data() {
    if (!loading) {
      loading = fetch(DATA).then(function (r) {
        if (!r.ok) throw new Error('palace data: HTTP ' + r.status);
        return r.json();
      });
      loading.catch(function () { loading = null; });
    }
    return loading;
  }
  var SKELETON = '<div class="pl-head"><nav class="pl-crumbs" aria-label="Where you are in the palace"></nav>' +
    '<input class="pl-q" type="search" placeholder="Find a page" list="pl-titles" aria-label="Find a page in the palace"><datalist id="pl-titles"></datalist>' +
    '<button class="pl-full" type="button">Full screen</button></div>' +
    '<div class="pl-wrap" tabindex="0" aria-label="Floor plan of the site. The list under it has the same content.">' +
    '<svg class="pl-map" role="img" aria-label="Floor plan of the site: rooms are areas, cards are pages."></svg>' +
    '<div class="pl-labels"></div><div class="pl-stepbar" hidden></div><button class="pl-recallbtn" type="button" hidden></button></div><div class="pl-legend"></div>' +
    '<div class="pl-panel" aria-live="polite"></div>';

  // opts.from: the route of the page the reader came from ("You are here"); the map opens in its room.
  function mount(root, opts) {
    var ctl = { dead: false, gen: 0, ac: new AbortController(), from: opts && opts.from };
    root.classList.add('palace');
    root.textContent = '';
    var wait = document.createElement('p');
    wait.className = 'pl-loading';
    wait.textContent = 'Opening the palace…';
    root.appendChild(wait);
    var ff = getComputedStyle(root).fontFamily;
    var faces = document.fonts ? Promise.all(['600 14px ', '800 15px ', 'italic 400 12px '].map(function (f) { return document.fonts.load(f + ff); })).catch(function () {}) : null;
    Promise.all([data(), faces]).then(function (r) {
      if (!ctl.dead) build(root, r[0], ctl, null);
    }).catch(function (e) {
      if (ctl.dead) return;
      wait.textContent = 'The palace could not be loaded (' + e.message + '). The table below lists every area and its links.';
    });
    return function stop() {
      ctl.dead = true;
      ctl.ac.abort();
      root.classList.remove('full');
    };
  }

  function build(root, D, ctl, init) {
const me=++ctl.gen,isDead=()=>ctl.dead||ctl.gen!==me;
const sig=ctl.ac.signal,on=(t,ev,fn,o)=>t.addEventListener(ev,fn,Object.assign({signal:sig},o||{}));
root.innerHTML=SKELETON;
const Q=s=>root.querySelector(s);
const FF=getComputedStyle(root).fontFamily||'sans-serif';
const BASE='';
const NS='http://www.w3.org/2000/svg';
const REG=[['Fields','#4f9d93','#11302d'],['Top-level sections','#c9a46a','#30261a']];
const PC=['#ff7a59','#4fd8ff','#ffd23f','#7bd389','#ff5ca8','#b18cff','#5fa8ff','#f4a259'];
const ICON={'System Administration':'🛠️','Schedulers':'🗓️','DevOps':'🚢','Programming':'💻','Tabular Data':'🧮','Data Science':'📊','Digital Image Processing':'🖼️','Tips':'💡','Libraries, Frameworks & Containers':'📦','Business':'💼','Benchmarks':'⏱️','Generative AI':'✨','Deep Learning':'🧠','Reinforcement Learning':'🎮','Problems':'🧩','Data Collection':'🕸️','References':'📚'};
// logo files in .docs/icons/logos (Simple Icons, CC0; see the README there)
const LOGO={'DevOps':['kubernetes','Kubernetes'],'System Administration':['linux','Linux'],'Libraries, Frameworks & Containers':['docker','Docker'],'Benchmarks':['nvidia','NVIDIA'],'Programming':['python','Python'],'Generative AI':['huggingface','Hugging Face'],'Deep Learning':['pytorch','PyTorch'],'Data Science':['jupyter','Jupyter'],'Tabular Data':['pandas','pandas'],'Digital Image Processing':['opencv','OpenCV'],'Reinforcement Learning':['gym','OpenAI Gym'],'Data Collection':['scrapy','Scrapy']};
let full=root.classList.contains('full'),active=false;
const fullBtn=Q('.pl-full'),narrow=root.getBoundingClientRect().width<560;fullBtn.textContent=full?(narrow?'Close':'Close full screen'):(narrow?'⤢':'Full screen');fullBtn.setAttribute('aria-label',full?'Close full screen':'Full screen');
const rebuild=()=>{if(isDead())return;const s={a:st.a,b:st.b,p:st.p,k:st.k};ctl.ac.abort();ctl.ac=new AbortController();build(root,D,ctl,s)};
const setFull=v=>{root.classList.toggle('full',v);rebuild()};
fullBtn.onclick=()=>setFull(!full);
const AR=D.areas.map((a,i)=>{const h=Number.isInteger(a.hue)?a.hue:Math.round((i*137.508)%360);   // the room's own colour, kept in palace.json
return{i,name:a.name,key:a.key,c:a.pages,reg:a.wing,icon:ICON[a.name]||'◆',logo:LOGO[a.name]?[BASE+'.docs/icons/logos/'+LOGO[a.name][0]+'.svg',LOGO[a.name][1]]:null,hue:h,col:`hsl(${h} 55% 62%)`,fill:`hsl(${h} 32% 14%)`,lab:`hsl(${h} 70% 76%)`}});
const sign=(a,px)=>{if(a.logo){const i=document.createElement('span');i.className='logo';i.setAttribute('role','img');i.setAttribute('aria-label',a.logo[1]+' logo');i.style.backgroundImage='url("'+a.logo[0]+'")';i.style.height=i.style.width=px+'px';return i}const s=document.createElement('span');s.textContent=a.icon;s.style.fontSize=px+'px';return s};
const N=D.pages.map((n,i)=>({i,t:n[0],a:n[1],s:n[2],p:n[3],img:n[4]||null,pre:[],nxt:[],rel:[],lnk:[],paths:[]}));
D.edges.forEach(([a,b,k])=>{if(k===2){N[b].pre.push(a);N[a].nxt.push(b)}else if(k===1){N[a].rel.push(b);N[b].rel.push(a)}else{N[a].lnk.push(b);N[b].lnk.push(a)}});
N.forEach(n=>{n.rel=[...new Set(n.rel)].filter(j=>!n.pre.includes(j)&&!n.nxt.includes(j));n.lnk=[...new Set(n.lnk)].filter(j=>!n.pre.includes(j)&&!n.nxt.includes(j)&&!n.rel.includes(j))});
// You are here: the page the reader came from (?from=<route>), marked in its room
const norm=r=>String(r||'').replace(/^\/+/,'').replace(/\.md$/,'').replace(/(^|\/)README$/,'$1');
const HERE=ctl.from?N.findIndex(n=>norm(n.p)===norm(ctl.from)):-1;
const P=D.paths.map((ch,pi)=>({pi,ch,col:PC[pi%PC.length]}));P.forEach(p=>p.ch.forEach((j,k)=>N[j].paths.push([p.pi,k])));
const PIC=2.4;   // picture band: card width / 2.4, the shape of the story sketches
const ctx2=document.createElement('canvas').getContext('2d');const fitCache={};
function fitFont(name,px){const key=name+'|'+Math.round(px);if(fitCache[key])return fitCache[key];let f=15;for(;f>9;f-=0.5){ctx2.font='800 '+f+'px '+FF;if(name.split(' ').every(w=>ctx2.measureText(w).width<=px))break}return fitCache[key]=f}
const pl=(n,one,many)=>n+' '+(n===1?one:(many||one+'s'));
const short=t=>{const parts=t.split(/:\s| — | - /);let s=parts[0].length<8&&parts[1]?parts[0]+' '+parts[1]:parts[0];const q=s.search(/[?!.]\s/);if(q>8)s=s.slice(0,q+(s[q]==='.'?0:1));const pa=s.indexOf(' (');if(pa>12)s=s.slice(0,pa);return s};
const W2={},KD={};D.links.forEach(([A,B,c,kd])=>{const k=A+'-'+B;W2[k]=c;KD[k]=kd});
const kinds=k=>{const [l,r,p]=KD[k];return[l?l+' in the text':'',p?p+' read first':'',r?r+' related':''].filter(Boolean).join(', ')};
const deg=N.map(n=>n.pre.length+n.nxt.length+n.rel.length+n.lnk.length);
AR.forEach(a=>{a.anchor=N.filter(n=>n.a===a.i&&deg[n.i]>0).sort((x,y)=>deg[y.i]-deg[x.i]).slice(0,2).map(n=>n.i)});
const isAnchor=j=>AR[N[j].a].anchor[0]===j;
const nb=AR.map(()=>[]);Object.entries(W2).forEach(([k,c])=>{const [A,B]=k.split('-').map(Number);nb[A].push([B,c]);nb[B].push([A,c])});nb.forEach(l=>l.sort((x,y)=>y[1]-x[1]));
const seenT={};{let v={};try{v=JSON.parse(localStorage.getItem('acot-read'))||{}}catch(e){}N.forEach(n=>{const ts=v['/'+n.p];if(typeof ts==='number')seenT[n.i]=ts})}
const seen={has:j=>seenT[j]!=null};
const DAY=864e5,ageD=j=>(Date.now()-seenT[j])/DAY,strength=j=>Math.exp(-ageD(j)/10);
const ago=j=>{const d=Math.floor(ageD(j));return d<1?'read today':d<2?'read yesterday':'read '+d+' days ago'};
const mixGold=s=>{const a=[232,223,196],b=[255,207,90];return'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*s)).join(',')+')'};

// ---------- layout: wings -> rooms (squarified) -> shelves -> books
const svg=Q('.pl-map'),wrap=Q('.pl-wrap');
const bx=wrap.getBoundingClientRect();
const tall=bx.height/bx.width>1.1,FL=D.floor[tall?'tall':'wide'];
const W=tall?640:1000,H=tall?1000:640;
const HD=Math.max(34,40*W/bx.width);
AR.forEach(a=>{const [x,y,w,h]=FL[a.i];a.x=x+6;a.y=y+6;a.w=w-12;a.h=h-12;a.cx=a.x+a.w/2;a.cy=a.y+a.h/2});
const shelves=[];
// Books are cards with their title. Each room is laid out for the zoom it opens at (a.sf screen px per unit):
// the largest title size (14 down to 10 px, two lines, then one) whose cards all fit; if none fits, the room is laid
// out for a closer zoom (sfc) and titles appear as you pinch in.
AR.forEach(a=>{const grp={};N.filter(n=>n.a===a.i).forEach(n=>(grp[n.s]=grp[n.s]||[]).push(n.i));
 const keys=Object.keys(grp).sort((x,y)=>(x===''?-1:y===''?1:x<y?-1:1));a.shelves=keys.map(k=>[k,grp[k]]);
 a.sf=Math.min(bx.width/(a.w*1.26),bx.height/(a.h*1.26));
 // how many lines a text takes at a font size and width (canvas measure, 6% slack for the web font)
 const mc={};const nLines=(txt,font,f,w)=>{const key=txt+'|'+font+f+'|'+Math.round(w);if(mc[key])return mc[key];ctx2.font=font.replace('F',f);let n=1,line=0;const sp=ctx2.measureText(' ').width;
  for(const word of txt.split(' ')){let ww=ctx2.measureText(word).width*1.06;while(ww>w){n+=line?1:0;line=0;ww-=w;n++}if(line&&line+sp+ww>w){n++;line=ww}else line+=(line?sp:0)+ww}return mc[key]=n};
 const ttl=j=>(isAnchor(j)?'★ ':'')+short(N[j].t);
 const flow=(o,sfc)=>{const hd=Math.min(a.h*sfc*0.3,nLines(a.name+' XX','800 Fpx '+FF,15,a.w*sfc-20)*17.5+26),pad=10,Wp=a.w*sfc-2*pad,Hp=a.h*sfc-hd-pad,CG=6;
  const colW=(Wp-(o.C-1)*14)/o.C,cw=(colW-(o.k-1)*CG)/o.k;if(cw<o.f*8.5)return null;if(strict&&colW>bx.width-24)return null;   // a column never wider than the screen
  const cardH=j=>Math.min(o.lines,nLines(ttl(j),'600 Fpx '+FF,o.f,cw-14))*o.f*1.22+10+picH(j,cw);
  if(strict&&a.shelves.some(([,ids])=>ids.some(j=>nLines(ttl(j),'600 Fpx '+FF,o.f,cw-14)>o.lines)))return null;   // every title whole
  // a page with a picture of its own shows it in a band above its title (the picture is the cue you remember)
  const labH=key=>nLines((key?key.replace(/-/g,' '):'main shelf')+' (cont.)','italic 400 Fpx '+FF,12,colW-12)*15+8;
  let col=0,y=0;const out=[];
  for(const [key,ids] of a.shelves){const rows=Math.ceil(ids.length/o.k),lh=labH(key);
   const rowHs=[];for(let r=0;r<rows;r++)rowHs.push(Math.max(...ids.slice(r*o.k,r*o.k+o.k).map(cardH)));
   if(y>0&&y+lh+rowHs[0]+CG>Hp){col++;y=0}out.push({lab:key,col,y,lh});y+=lh;
   for(let r=0;r<rows;r++){const rh=rowHs[r];if(y+rh+CG>Hp){col++;y=0;out.push({lab:key,col,y,lh,cont:true});y+=lh}if(col>=o.C)return null;
    ids.slice(r*o.k,r*o.k+o.k).forEach((j,c)=>out.push({j,col,x:c*(cw+CG),y,h:rh}));y+=rh+CG}
   y+=8}
  return col<o.C?{out,colW,cw,hd,pad,o,sfc}:null};
 let L=null,strict=true;const picH=(j,cw)=>N[j].img?Math.round(cw/PIC):0;
 const tryAt=(lines,sfc,fmin=10)=>{for(let f=14;f>=fmin;f--)for(const k of [1,2,3])for(let C=1;C<=5;C++){const r=flow({lines,f,k,C},sfc);if(r)return r}return null};
 // open a busy room closer (drag to see the rest) rather than shrink its titles: 13px and up on both
 // desktop and phone (a phone may go closer: its screen holds less)
 {const zm=bx.width>=700?3.2:6;for(const fmin of [13,12]){for(const lines of [4,3]){for(let z=1;!L&&z<zm;z*=1.2)L=tryAt(lines,a.sf*z,fmin);if(L)break}if(L)break}}
 if(!L){const zmax=bx.width<700?4:2.5;for(const lines of (bx.width<700?[4,3,2]:[4,3])){for(let z=1;!L&&z<zmax;z*=1.25)L=tryAt(lines,a.sf*z);if(L)break}}
 if(!L)strict=false;
 for(let z=1;!L&&z<6;z*=1.25)for(const lines of [4,3,2,1]){L=tryAt(lines,a.sf*z);if(L)break}
 const {sfc,colW,cw,hd,pad,o}=L,u=v=>v/sfc;a.sfc=sfc;a.hd=u(hd);
 L.out.forEach(it=>{const x0=a.x+u(pad)+it.col*u(colW+14),y0=a.y+u(hd)+u(it.y);
  if(it.lab!=null){const sh={a:a.i,label:(it.lab?it.lab.replace(/-/g,' '):'main shelf')+(it.cont?' (cont.)':''),x:x0,y:y0,w:u(colW),lh:u(it.lh),rows:[[x0,y0+u(it.lh)-u(4),x0+u(colW)]]};shelves.push(sh);return}
  const n=N[it.j];n.x=x0+u(it.x);n.y=y0;n.w=u(cw);n.h=u(it.h);n.ih=u(picH(it.j,cw));n.cx=n.x+n.w/2;n.cy=n.y+n.h/2;n.f=o.f;n.lines=o.lines;n.sfc=sfc})});
function edgePts(a,b){const dx=b.cx-a.cx,dy=b.cy-a.cy,L=Math.hypot(dx,dy)||1;const s=r=>Math.min((r.w/2)/Math.abs(dx/L||1e-9),(r.h/2)/Math.abs(dy/L||1e-9));const sa=s(a),sb=s(b);return[[a.cx+dx/L*sa,a.cy+dy/L*sa],[b.cx-dx/L*sb,b.cy-dy/L*sb]]}
function segD(A,B){const [s1,s2]=edgePts(A,B),dx=s2[0]-s1[0],dy=s2[1]-s1[1],L=Math.hypot(dx,dy)||1,b=Math.min(60,L*0.22),c=[(s1[0]+s2[0])/2-dy/L*b,(s1[1]+s2[1])/2+dx/L*b];return{d:`M${s1} Q${c} ${s2}`,m:[(s1[0]+2*c[0]+s2[0])/4,(s1[1]+2*c[1]+s2[1])/4],ang:Math.atan2(dy,dx)*180/Math.PI}}
function wall(A,B){const a=AR[A],b=AR[B],T=42;
 if(Math.abs(a.x+a.w-b.x)<=T||Math.abs(b.x+b.w-a.x)<=T){const y0=Math.max(a.y,b.y),y1=Math.min(a.y+a.h,b.y+b.h);if(y1-y0>28){const xa=Math.abs(a.x+a.w-b.x)<=T,x0=xa?a.x+a.w:b.x+b.w,x1=xa?b.x:a.x;return{p:[(x0+x1)/2,(y0+y1)/2],vert:true,gap:Math.abs(x1-x0),ov:y1-y0}}}
 if(Math.abs(a.y+a.h-b.y)<=T||Math.abs(b.y+b.h-a.y)<=T){const x0=Math.max(a.x,b.x),x1=Math.min(a.x+a.w,b.x+b.w);if(x1-x0>28){const ya=Math.abs(a.y+a.h-b.y)<=T,y0=ya?a.y+a.h:b.y+b.h,y1=ya?b.y:a.y;return{p:[(x0+x1)/2,(y0+y1)/2],vert:false,gap:Math.abs(y1-y0),ov:x1-x0}}}
 return null}
const PAIRS=Object.entries(W2).map(([k,c])=>{const [A,B]=k.split('-').map(Number);return{A,B,c,k,door:wall(A,B)}});
AR.forEach(a=>{a.far=PAIRS.filter(p=>!p.door&&(p.A===a.i||p.B===a.i)).map(p=>[p.A===a.i?p.B:p.A,p.c]).sort((x,y)=>y[1]-x[1])});
const nDoor=PAIRS.filter(p=>p.door).length,lDoor=PAIRS.filter(p=>p.door).reduce((s,p)=>s+p.c,0),lAll=PAIRS.reduce((s,p)=>s+p.c,0);

// ---------- draw
const el=(t,at,par)=>{const e=document.createElementNS(NS,t);for(const k in at)e.setAttribute(k,at[k]);(par||svg).appendChild(e);return e};
const gRooms=el('g'),gShelf=el('g'),gBooks=el('g'),gPath=el('g'),gFocus=el('g');
[0,1].forEach(g=>{const rs=AR.filter(a=>a.reg===g);if(!rs.length)return;const x=Math.min(...rs.map(a=>a.x)),y=Math.min(...rs.map(a=>a.y)),x1=Math.max(...rs.map(a=>a.x+a.w)),y1=Math.max(...rs.map(a=>a.y+a.h));el('rect',{x:x-9,y:y-9,width:x1-x+18,height:y1-y+18,rx:10,fill:'none',stroke:REG[g][1],'stroke-opacity':.3,'stroke-dasharray':'6 6','vector-effect':'non-scaling-stroke'},gRooms)});
const roomR=AR.map(a=>el('rect',{x:a.x,y:a.y,width:a.w,height:a.h,rx:4,fill:a.fill,stroke:a.col,'stroke-width':1.5,'vector-effect':'non-scaling-stroke',class:'r','data-r':a.i},gRooms));
const gDoor=el('g'),gFar=el('g');svg.appendChild(gDoor);svg.appendChild(gFar);
PAIRS.forEach(q=>{if(!q.door)return;const d=q.door,L=Math.min(d.ov*0.85,14+9*Math.sqrt(q.c)),G=d.gap+8;
 const r=d.vert?el('rect',{x:d.p[0]-G/2,y:d.p[1]-L/2,width:G,height:L,rx:3},gDoor):el('rect',{x:d.p[0]-L/2,y:d.p[1]-G/2,width:L,height:G,rx:3},gDoor);
 r.setAttribute('class','door');q.el=r});
const arcD=(h,o)=>{const [s1,s2]=edgePts(h,o),mx=(s1[0]+s2[0])/2,my=(s1[1]+s2[1])/2,dx=s2[0]-s1[0],dy=s2[1]-s1[1],L=Math.hypot(dx,dy),b=Math.min(140,L*0.28);let nx=-dy/L,ny=dx/L;if(ny>0){nx=-nx;ny=-ny}return`M${s1} Q${mx+nx*b},${my+ny*b} ${s2}`};
shelves.forEach(sh=>sh.rows.forEach(([x1,y,x2])=>el('line',{x1,y1:y,x2,y2:y,stroke:'#6c8f89','stroke-opacity':.6,'stroke-width':1,'vector-effect':'non-scaling-stroke'},gShelf)));
const bookR=N.map(n=>el('rect',{x:n.x,y:n.y,width:n.w,height:n.h,rx:4/n.sfc,class:'b','data-b':n.i},gBooks));

// ---------- overlay labels
const LB=Q('.pl-labels');
const mk=(cls,txt)=>{const d=document.createElement('div');d.className='lb '+cls;if(txt!=null)d.textContent=txt;LB.appendChild(d);d.style.display='none';return d};
const roomL=AR.map(a=>{const d=mk('room',null);const sg=sign(a,15);sg.classList.add('rs');d.append(sg,'\u2009'+a.name);d.style.color=a.lab;d.anc=document.createElement('em');d.anc.className='anc';d.sub=document.createElement('small');d.append(d.sub,d.anc);return d});
const pillL=AR.map(a=>{const d=mk('pill',a.name);d.style.color=a.lab;return d});
const markL=AR.map(a=>{const d=mk('mark',null);d.sg=sign(a,32);d.appendChild(d.sg);return d});
const shelfL=shelves.map(s=>mk('shelf',s.label));
const bookL=N.map(n=>mk('book',short(n.t)));
const cardL=N.map(n=>mk('card',''));let recall=null;
let extra=[];
// ---------- state, view box
let st={lv:0,a:null,b:null,p:null},hover=null,hoverRoom=null,hoverPath=null;
let vb={x:-20,y:-20,w:W+40,h:H+40},goal=null;
const setVB=v=>{svg.setAttribute('viewBox',`${v.x} ${v.y} ${v.w} ${v.h}`)};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
function fit(x,y,w,h,pad=0.08){const r=wrap.getBoundingClientRect(),asp=r.width/r.height;w*=1+pad*2;h*=1+pad*2;x-=w*pad/(1+pad*2);y-=h*pad/(1+pad*2);
 if(w/h<asp){const nw=h*asp;x-=(nw-w)/2;w=nw}else{const nh=w/asp;y-=(nh-h)/2;h=nh}
 const t={x,y,w,h};if(reduce){vb=t;goal=null}else goal={from:{...vb},to:t,f:0}}
const panel=Q('.pl-panel'),crumbs=Q('.pl-crumbs');
const E=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};

function paint(){
 const a=st.a,b=st.b,p=st.p!=null?P[st.p]:null;
 const near=b!=null?new Set([b,...N[b].pre,...N[b].nxt,...N[b].rel]):null,onP=p?new Set(p.ch):null;
 roomR.forEach((r,i)=>r.classList.toggle('dim',(a!=null&&i!==a&&!(near&&[...near].some(j=>N[j].a===i)))||(p&&!p.ch.some(j=>N[j].a===i))));
 bookR.forEach((r,j)=>{const n=N[j];r.style.fill=seen.has(j)&&j!==b&&!(near&&(N[b].pre.includes(j)||N[b].nxt.includes(j)||N[b].rel.includes(j)))?mixGold(Math.max(.25,strength(j))):'';r.setAttribute('class','b'+(seen.has(j)?' v':'')+(j===b?' f':'')+(near&&j!==b&&(N[b].pre.includes(j)||N[b].nxt.includes(j))?' pre':'')+(near&&N[b].rel.includes(j)?' rel':'')+
  ((near&&!near.has(j))||(onP&&!onP.has(j))||(!near&&!onP&&a!=null&&n.a!==a)?' dim':''))});
 gBooks.style.display=gShelf.style.display=st.lv===0?'none':'';
 if(p){const c=p.ch[st.k||0],nx=p.ch[(st.k||0)+1];bookR[c].classList.add('f');bookR[c].style.fill='';if(nx!=null){bookR[nx].classList.add('pre');bookR[nx].style.fill=''}}
 if(st.lv===0)roomR.forEach((r,i)=>r.classList.toggle('dim',hoverRoom!=null&&i!==hoverRoom&&!PAIRS.some(q=>(q.A===hoverRoom&&q.B===i)||(q.B===hoverRoom&&q.A===i))));
 gDoor.style.display=st.lv===0?'':'none';PAIRS.forEach(q=>{if(!q.el)return;const on=hoverRoom!=null&&(q.A===hoverRoom||q.B===hoverRoom);q.el.setAttribute('class','door'+(hoverRoom==null?'':on?' hot':' cold'))});
 gFar.replaceChildren();if(st.lv===0&&hoverRoom!=null){const h=AR[hoverRoom];h.far.forEach(([B,c])=>{const o=AR[B],d=arcD(h,o),w=3+Math.sqrt(c)*3;el('path',{d,class:'bridge','stroke-width':w,'stroke-opacity':.55,'vector-effect':'non-scaling-stroke'},gFar);el('path',{d,class:'flow','stroke-width':Math.max(2,w*0.45),'vector-effect':'non-scaling-stroke'},gFar)})}
 gFocus.replaceChildren();
 if(p){const k0=st.k||0;for(let k=0;k<p.ch.length-1;k++){const sg=segD(N[p.ch[k]],N[p.ch[k+1]]),cur=k===k0;el('path',{d:sg.d,fill:'none',stroke:cur?'#fff':p.col,'stroke-width':cur?4:2,'stroke-opacity':cur?1:(k<k0?.2:.38),'stroke-linecap':'round','vector-effect':'non-scaling-stroke'},gFocus);if(cur)el('path',{d:sg.d,class:'flow','stroke-width':2.5,'vector-effect':'non-scaling-stroke',style:'stroke:'+p.col},gFocus)}}
 if(b!=null){const n=N[b];const line=(j,col,w)=>{const q=N[j],mx=(n.cx+q.cx)/2,my=(n.cy+q.cy)/2-Math.hypot(q.cx-n.cx,q.cy-n.cy)*0.25;el('path',{d:`M${n.cx},${n.cy} Q${mx},${my} ${q.cx},${q.cy}`,fill:'none',stroke:col,'stroke-width':w,'vector-effect':'non-scaling-stroke','stroke-linecap':'round'},gFocus)};
  n.rel.forEach(j=>{const sg=segD(n,N[j]);el('path',{d:sg.d,fill:'none',stroke:'#b8a4ff','stroke-width':1.8,'stroke-dasharray':'4 4','vector-effect':'non-scaling-stroke'},gFocus)});n.pre.forEach(j=>{const sg=segD(N[j],n);el('path',{d:sg.d,fill:'none',stroke:'#4fd8ff','stroke-width':2.6,'vector-effect':'non-scaling-stroke'},gFocus)});n.nxt.forEach(j=>{const sg=segD(n,N[j]);el('path',{d:sg.d,fill:'none',stroke:'#4fd8ff','stroke-width':2.6,'vector-effect':'non-scaling-stroke'},gFocus)})}
 extra.forEach(d=>d.remove());extra=[];
 if(st.lv===0){PAIRS.forEach(q=>{if(!q.door)return;const d=mk('wallnum',String(q.c));d.title=pl(q.c,'link')+' between '+AR[q.A].name+' and '+AR[q.B].name+': '+kinds(q.k);d.style.display='';d.pos=q.door.p;d.classList.toggle('hot',hoverRoom!=null&&(q.A===hoverRoom||q.B===hoverRoom));if(hoverRoom!=null&&q.A!==hoverRoom&&q.B!==hoverRoom)d.classList.add('cold');extra.push(d)});
  if(hoverRoom!=null){const h=AR[hoverRoom];h.far.forEach(([B,c])=>{const o=AR[B];const q=PAIRS.find(z=>(z.A===h.i&&z.B===B)||(z.B===h.i&&z.A===B));const d=mk('wallnum far',String(c));d.title=pl(c,'link')+' between '+h.name+' and '+o.name+': '+kinds(q.k);d.style.display='';d.pos=edgePts(h,o)[1];extra.push(d)})}}
 if(st.lv===1){const A=AR[a];nb[a].forEach(([B,c])=>{const o=AR[B];const dx=o.cx-A.cx,dy=o.cy-A.cy,t=Math.min(Math.abs((A.w/2-4)/(dx||1e-6)),Math.abs((A.h/2-4)/(dy||1e-6)));const d=mk('door','→ '+o.name+' · '+c);d.style.display='';d.onclick=()=>goRoom(B);const vx=Math.abs((A.w/2-4)/(dx||1e-6))<Math.abs((A.h/2-4)/(dy||1e-6));d.pos=[A.cx+dx*t,A.cy+dy*t];d.nrm=vx?[Math.sign(dx),0]:[0,Math.sign(dy)];extra.push(d)})}
 if(st.lv===2){const n=N[st.b];[...n.pre.map(j=>[N[j],n]),...n.nxt.map(j=>[n,N[j]])].forEach(([A,B])=>{const sg=segD(A,B);const d=mk('arrow','\u27a4');d.style.setProperty('--r',sg.ang+'deg');d.style.setProperty('--c','#4fd8ff');d.style.fontSize='16px';d.style.display='';d.pos=sg.m;extra.push(d)})}
 if(p){const k0=st.k||0,L=p.ch.length;p.ch.forEach((j,k)=>{const d=mk('stop'+(k===k0?' cur':''),k===0?'1 Start':k===L-1?L+' End':String(k+1));d.style.setProperty('--c',p.col);d.style.display='';d.pos=[N[j].x,N[j].y];if(k<k0)d.style.opacity=.5;extra.push(d)});
  for(let k=0;k<L-1;k++){const sg=segD(N[p.ch[k]],N[p.ch[k+1]]);const d=mk('arrow'+(k===k0?' cur':''),'\u27a4');d.style.setProperty('--r',sg.ang+'deg');d.style.setProperty('--c',p.col);d.style.display='';d.pos=sg.m;if(k<k0)d.style.opacity=.3;extra.push(d)}}
}
function crumbsSet(){crumbs.replaceChildren();const add=(t,f)=>{const b=E('button',null,t);b.onclick=f;crumbs.appendChild(b)};add('Palace',goHome);
 if(st.a!=null){crumbs.appendChild(E('span',null,'›'));add(AR[st.a].name,()=>goRoom(st.a))}
 if(st.p!=null){crumbs.appendChild(E('span',null,'›'));crumbs.appendChild(E('span',null,'a path'))}
 if(st.b!=null){crumbs.appendChild(E('span',null,'›'));crumbs.appendChild(E('span',null,'book'))}}
function item(label,sub,fn,col){const l=E('li'),b=E('button');if(col){const d=E('span','dot');d.style.setProperty('--c',col);b.appendChild(d)}b.append(label);if(sub)b.appendChild(E('small',null,' · '+sub));b.onclick=fn;l.appendChild(b);return l}
function books(title,ids,col,max=6){const h=E('div','h3');if(col){const k=E('span','k');k.style.background=col;h.appendChild(k)}h.append(title);panel.appendChild(h);const u=E('ul');
 if(!ids.length)u.appendChild(E('li','none','none yet'));
 ids.slice(0,max).forEach(j=>{const l=item(N[j].t,(st.a!==N[j].a?AR[N[j].a].name:'')+(seen.has(j)?(st.a!==N[j].a?' · ':'')+'read':''),()=>goBook(j));l.firstChild.onmouseenter=()=>{hover=j};l.firstChild.onmouseleave=()=>{hover=null};u.appendChild(l)});
 if(ids.length>max){const l=E('li'),b=E('button',null,'Show '+(ids.length-max)+' more');b.onclick=()=>{u.remove();h.remove();books(title,ids,col,999)};l.appendChild(b);u.appendChild(l)}panel.appendChild(u)}
const pname=p=>short(N[p.ch[0]].t);
const visitedIn=a=>N.filter(n=>n.a===a&&seen.has(n.i)).length;

const mini=document.createElementNS(NS,'svg');mini.setAttribute('class','pl-mini');mini.setAttribute('viewBox',`-10 -10 ${W+20} ${H+20}`);mini.setAttribute('aria-label','Where you are in the palace');wrap.appendChild(mini);
const mel=(t,at)=>{const e=document.createElementNS(NS,t);for(const k in at)e.setAttribute(k,at[k]);mini.appendChild(e);return e};
AR.forEach(a=>{const tt=document.createElementNS(NS,'title');tt.textContent=a.name;roomR[a.i].appendChild(tt);a.mr=mel('rect',{x:a.x,y:a.y,width:a.w,height:a.h,rx:6,fill:a.fill,stroke:a.col,'stroke-width':3,'data-m':a.i});const fs=Math.min(70,Math.min(a.w,a.h)*0.55);if(a.logo){mel('image',{href:a.logo[0],x:a.cx-fs*0.6,y:a.cy-fs*0.5,width:fs*1.2,height:fs,'pointer-events':'none',preserveAspectRatio:'xMidYMid meet'})}else{const tx=mel('text',{x:a.cx,y:a.cy,'font-size':fs,'text-anchor':'middle','dominant-baseline':'central','pointer-events':'none'});tx.textContent=a.icon}});
const mview=mel('rect',{fill:'none',stroke:'#fff','stroke-width':6,rx:6,'pointer-events':'none'}),mdot=mel('circle',{r:16,fill:'#ff5c8a',stroke:'#fff','stroke-width':5,'pointer-events':'none'});
mini.addEventListener('click',e=>{const m=e.target.dataset&&e.target.dataset.m;if(m!=null)goRoom(+m)});
function miniUpd(){const on=st.lv>=1;mini.style.display=on?'block':'none';if(!on)return;const w=mini.getBoundingClientRect().width;mini.style.height=(w*(H+20)/(W+20))+'px';
 AR.forEach(a=>{a.mr.setAttribute('opacity',st.a===a.i?1:.45);a.mr.setAttribute('stroke',st.a===a.i?'#fff':a.col)});
 const x0=Math.max(-10,vb.x),y0=Math.max(-10,vb.y),x1=Math.min(W+10,vb.x+vb.w),y1=Math.min(H+10,vb.y+vb.h);mview.setAttribute('x',x0);mview.setAttribute('y',y0);mview.setAttribute('width',Math.max(0,x1-x0));mview.setAttribute('height',Math.max(0,y1-y0));
 const md=st.b!=null?st.b:HERE>=0&&st.lv===1&&N[HERE].a===st.a?HERE:null;if(md!=null){mdot.style.display='';mdot.setAttribute('cx',N[md].cx);mdot.setAttribute('cy',N[md].cy)}else mdot.style.display='none'}
const legend=Q('.pl-legend');
// Recall: in a room, titles turn to '?' (pictures and folder headings stay as cues); say each, tap to check.
const rbtn=Q('.pl-recallbtn');
function recallUI(){rbtn.hidden=st.lv!==1;if(st.lv!==1)return;const tot=N.filter(n=>n.a===st.a).length;rbtn.textContent=recall?(recall.size<tot?'Stop the test · '+recall.size+' of '+tot:'Done · '+tot+' of '+tot):'\ud83e\udde0 Test my memory';rbtn.setAttribute('aria-pressed',recall?'true':'false');const pb=panel.querySelector('button.recall');if(pb)pb.textContent=recall?'Stop the test':'Test my memory of this room';const m=panel.querySelector('.recallmsg');if(m)m.hidden=!recall}
const toggleRecall=()=>{recall=recall?null:new Set();recallUI();recallMsg()};rbtn.onclick=toggleRecall;
function recallMsg(){recallUI();const m=panel.querySelector('.recallmsg');if(!m||!recall)return;const tot=N.filter(n=>n.a===st.a).length;m.textContent=recall.size<tot?'Picture each card and say its title, then tap it to check. '+recall.size+' of '+tot+' checked. The folder headings are your cues.':'All '+tot+' checked. Come back in a few days and try again: recalling it later is what makes it stick.'}
function setLegend(){recallUI();legend.replaceChildren();if(st.lv===1){legend.style.display='';const l=E('div');l.append(E('b',null,'Each card is a page'),' \u00b7 headings are folders \u00b7 \u2605 most linked \u00b7 gold = read, fading with time');legend.append(l);return}if(st.lv!==0){legend.style.display='none';return}legend.style.display='';const l1=E('div');l1.append(E('b',null,'Click or zoom into a room'),' to walk in. ',E('b',null,'Room size'),' = number of pages (rooms under 3 pages are drawn as 3).');const l2=E('div');const pn=E('span','pill','12');l2.append(pn,' doorway = links between neighbours; wider door, more links. Point at a room: arched bridges show its far links.');const l3=E('div');l3.append(E('b',null,'\u2605'),' = the room\u2019s most linked pages: good first stops.');legend.append(l1,l2,l3)}
function goHome(stay){stay=stay===true;hideBar();st={lv:0,a:null,b:null,p:null};recall=null;setLegend();paint();crumbsSet();panel.replaceChildren();
 panel.appendChild(E('div','h2','The aCupOfTea palace'));
 panel.appendChild(E('p',null,'Every area of the site is a room; inside, every folder is a shelf and every page a book. Click a room, or zoom into it, to walk in; zoom out to step back.'));
 const how=E('p');how.append('A link between two rooms is a pair of pages joined by a link in the text, a \u201cread first\u201d, or a \u201crelated\u201d. Rooms that link are placed side by side where the plan allows: '+nDoor+' of '+PAIRS.length+' linked pairs share a wall ('+lDoor+' of '+lAll+' links). A doorway in a shared wall carries the links between two neighbours: the wider the door, the more links. Point at a room to see its far links as arched bridges.');panel.appendChild(how);panel.appendChild(E('p',null,'Room size is the number of pages; rooms under 3 pages are drawn as 3 so their names fit. Each room keeps its place, colour and sign from visit to visit, so you find it again by where it is, the way you find a room at home; the plan moves only when the site gains an area or a room grows a lot. \u2605 names its most linked pages. A room about technology shows the logo of the tool most of its readers meet there (Kubernetes, Linux, Docker, NVIDIA, Python, Hugging Face, PyTorch, Jupyter, pandas, OpenCV, OpenAI Gym, Scrapy): a memory hook, not a claim that every page uses it. Schedulers, Business, Tips, Problems and References keep a drawn sign.'));
 const r=E('div','reg');REG.forEach(([n,c])=>{const s=E('span');const k=E('span','k');k.style.background=c;s.append(k,n==='Fields'?'Fields (fields/ folder)':'Top-level sections');r.appendChild(s)});panel.appendChild(r);
 const trail=Object.keys(seenT).map(Number).filter(j=>N[j]).sort((x,y)=>seenT[y]-seenT[x]).slice(0,5);if(trail.length){panel.appendChild(E('div','h3','Your trail'));const ut=E('ul');trail.forEach(j=>ut.appendChild(item(N[j].t,AR[N[j].a].name+' \u00b7 '+ago(j),()=>goBook(j))));panel.appendChild(ut)}
 panel.appendChild(E('div','h3','Rooms'));const u=E('ul');[...AR].sort((x,y)=>y.c-x.c).forEach(a=>{const v=visitedIn(a.i);const nm=document.createElement('span');const sg0=sign(a,15);sg0.style.marginRight='8px';nm.append(sg0,a.name);const l=item(nm,pl(a.c,'page')+(v?' · '+v+' read':'')+(nb[a.i].length?'':' · not linked to another room yet'),()=>goRoom(a.i));l.firstChild.onmouseenter=()=>{hoverRoom=a.i;paint()};l.firstChild.onmouseleave=()=>{hoverRoom=null;paint()};u.appendChild(l)});panel.appendChild(u);
 panel.appendChild(E('div','h3','Learning paths'));const u2=E('ul');[...P].sort((x,y)=>y.ch.length-x.ch.length).forEach(p=>u2.appendChild(item(pname(p),pl(p.ch.length,'stop'),()=>goPath(p.pi),p.col)));panel.appendChild(u2);
 if(!stay)fit(-12,-34,W+24,H+(tall?70:46),0.02)}
function goRoom(ai,stay){stay=stay===true;hideBar();const a=AR[ai];st={lv:1,a:ai,b:null,p:null};recall=null;setLegend();hoverRoom=null;hoverPath=null;paint();crumbsSet();panel.replaceChildren();
 {const h=E('div','h2');const sg1=sign(a,22);sg1.style.marginRight='8px';sg1.style.verticalAlign='-3px';h.append(sg1,a.name);panel.appendChild(h)}const v=visitedIn(ai);panel.appendChild(E('p',null,pl(a.c,'page')+' on '+pl(a.shelves.length,'shelf','shelves')+(a.reg===0?' in fields/':' at the top level')+(v?' · '+v+' read':'')+'.'));
 if(HERE>=0&&N[HERE].a===ai){const h=E('div','here');h.append(E('b',null,'\ud83d\udccd You are here: '),N[HERE].t+' ');const o=E('button',null,'Show its links');o.onclick=()=>goBook(HERE);h.appendChild(o);panel.appendChild(h)}
 panel.appendChild(E('p',null,'Each card is one page, with its title; cards under a heading share a folder. \u2605 marks the most linked page, a good first stop. Gold cards are pages you have read on this site in this browser; the gold fades over the days since.'));
 const rb=E('button','recall','Test my memory of this room');const rm=E('p','recallmsg');rm.hidden=true;rb.onclick=toggleRecall;panel.append(rb,rm);
 panel.appendChild(E('div','h3',nb[ai].length?'Linked rooms':'Not linked to another room yet'));const u=E('ul');nb[ai].forEach(([B,c])=>u.appendChild((()=>{const q=PAIRS.find(z=>(z.A===ai&&z.B===B)||(z.B===ai&&z.A===B));return item(AR[B].name,pl(c,'link')+' ('+kinds(q.k)+')'+(q.door?' · next door':' · far'),()=>goRoom(B))})()));panel.appendChild(u);
 const ps=P.filter(p=>p.ch.some(j=>N[j].a===ai));if(ps.length){panel.appendChild(E('div','h3','Learning paths through this room'));panel.appendChild(E('p',null,'Click one to walk it step by step.'));const u2=E('ul');ps.forEach(p=>{const l=item(pname(p),pl(p.ch.length,'stop'),()=>goPath(p.pi),p.col);u2.appendChild(l)});panel.appendChild(u2)}
 a.shelves.forEach(([k,ids])=>books(k?k.replace(/-/g,' '):'Main shelf',ids,null,8));
 if(stay){}else if(a.sfc>a.sf*1.01){const rr=wrap.getBoundingClientRect();panel.insertBefore(E('p',null,'The room is bigger than the screen at a readable size: drag the plan to see the rest, or pinch out for the whole room.'),panel.children[2]);const vw=rr.width/a.sfc,vh=rr.height/a.sfc,m=8/a.sfc,h=HERE>=0&&N[HERE].a===ai?N[HERE]:null,cl=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));   // a room bigger than the screen opens on the page you came from
  fit(a.w+2*m<vw?a.cx-vw/2:h?cl(h.cx-vw/2,a.x-m,a.x+a.w+m-vw):a.x-m,a.h+2*m<vh?a.cy-vh/2:h?cl(h.cy-vh/2,a.y-m,a.y+a.h+m-vh):a.y-m,vw,vh,0)}else fit(a.x,a.y,a.w,a.h,0.13)}
let bookW=W;function goBook(j){hideBar();const n=N[j];const was=seen.has(j)?ago(j):null;st={lv:2,a:n.a,b:j,p:null};recall=null;setLegend();paint();crumbsSet();panel.replaceChildren();
 panel.appendChild(E('div','h2',n.t));panel.appendChild(E('p',null,AR[n.a].name+' › '+(n.s?n.s.replace(/-/g,' '):'main shelf')+(was?' \u00b7 '+was:' \u00b7 not read yet')));
 const o=E('a','open','Open the page');o.href='#/'+n.p;panel.appendChild(o);
 n.paths.forEach(([pi,k])=>{const p=P[pi],d=E('div','onpath');d.style.setProperty('--c',p.col);d.append('Stop '+(k+1)+' of '+p.ch.length+' on a path. ');if(k+1<p.ch.length){const b=E('button',null,'Next: '+short(N[p.ch[k+1]].t));b.onclick=()=>goBook(p.ch[k+1]);d.appendChild(b)}else d.append('Last stop.');panel.appendChild(d)});
 panel.appendChild(E('p',null,'On the plan: a blue arrow points along the reading order (read first \u2192 this page \u2192 what it leads to); a dashed purple line joins a related page.'));
 books('Read first',n.pre,'var(--pre)');books('Leads to',n.nxt,'var(--pre)');books('Related',n.rel,'var(--rel)',5);if(n.lnk.length)books('Also mentioned',n.lnk,null,4);
 const pts=[n,...n.pre,...n.nxt,...n.rel].map(q=>typeof q==='number'?N[q]:q),A=AR[n.a];
 let x0=Math.min(A.x,...pts.map(q=>q.x)),y0=Math.min(A.y,...pts.map(q=>q.y)),x1=Math.max(A.x+A.w,...pts.map(q=>q.x+q.w)),y1=Math.max(A.y+A.h,...pts.map(q=>q.y+q.h));fit(x0,y0,x1-x0,y1-y0,0.06);bookW=goal?goal.to.w:vb.w}
let stepUI=null;const hideBar=()=>{Q('.pl-stepbar').hidden=true};
function goPath(pi,k0){const p=P[pi];st={lv:3,a:null,b:null,p:pi,k:k0||0};recall=null;setLegend();crumbsSet();panel.replaceChildren();
 panel.appendChild(E('div','h2','Path: '+pname(p)));
 panel.appendChild(E('p',null,pl(p.ch.length,'stop')+', in reading order. Walk it one step at a time: the bright arrow runs from where you are to where you go next; the faint ones show the rest of the way.'));
 const bar=Q('.pl-stepbar'),nar=root.getBoundingClientRect().width<560,prev=E('button',null,nar?'◀':'◀ Back'),nx=E('button',null,nar?'▶':'Next ▶'),pos=E('span','steppos');prev.setAttribute('aria-label','Previous step');nx.setAttribute('aria-label','Next step');bar.replaceChildren(prev,pos,nx);bar.hidden=false;const box=E('div','stepbox');panel.appendChild(box);
 const now=E('div','stepnow');now.style.setProperty('--c',p.col);box.appendChild(now);
 const u=E('ol','steps');p.ch.forEach((j,k)=>{const l=E('li'),b=E('button',null,N[j].t);b.appendChild(E('small',null,' · '+AR[N[j].a].name+(seen.has(j)?' · '+ago(j):'')));b.onclick=()=>setStep(k);l.appendChild(b);u.appendChild(l)});panel.appendChild(u);
 prev.onclick=()=>setStep(st.k-1);nx.onclick=()=>setStep(st.k+1);stepUI={prev,nx,pos,now,u};
 const xs=p.ch.map(j=>N[j]);const x0=Math.min(...xs.map(q=>q.x)),y0=Math.min(...xs.map(q=>q.y)),x1=Math.max(...xs.map(q=>q.x+q.w)),y1=Math.max(...xs.map(q=>q.y+q.h));const rr=wrap.getBoundingClientRect(),scW=Math.min(rr.width/((x1-x0)*1.3),rr.height/((y1-y0)*1.3)),small=xs.some(n=>n.f*scW/n.sfc<9.5);
 if(small)setStep(st.k,false,true);else{fit(x0,y0,Math.max(x1-x0,60),Math.max(y1-y0,60),0.15);setStep(st.k,true)}}
function setStep(k,noMove,force){const p=P[st.p];k=Math.max(0,Math.min(p.ch.length-1,k));st.k=k;paint();const {prev,nx,pos,now,u}=stepUI,L=p.ch.length,j=p.ch[k];
 prev.disabled=k===0;nx.disabled=k===L-1;pos.textContent=(root.getBoundingClientRect().width<560?'':'Step ')+(k+1)+' of '+L;
 now.replaceChildren();now.append(E('small',null,k===0?'Start here':k===L-1?'Last stop':'You are at'),E('b',null,N[j].t));
 const o=E('a','open','Open the page');o.href='#/'+N[j].p;now.append(o);
 if(k<L-1)now.append(E('small',null,'Then: '+N[p.ch[k+1]].t));
 [...u.children].forEach((li,i)=>li.classList.toggle('cur',i===k));
 if(!noMove){const a=N[j],b=N[p.ch[Math.min(k+1,L-1)]],inV=q=>q.x>=vb.x&&q.x+q.w<=vb.x+vb.w&&q.y>=vb.y&&q.y+q.h<=vb.y+vb.h;
  if(force||!inV(a)||!inV(b)){const rr=wrap.getBoundingClientRect(),x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y),x1=Math.max(a.x+a.w,b.x+b.w),y1=Math.max(a.y+a.h,b.y+b.h),w=Math.max(x1-x0,force?rr.width/a.sfc/1.2:vb.w/1.2),h=Math.max(y1-y0,force?rr.height/a.sfc/1.2:vb.h/1.2);fit((x0+x1)/2-w/2,(y0+y1)/2-h/2,w,h,0.1)}}}

// ---------- input
let down=null,moved=0;const pts=new Map();
const toSvg=(cx,cy)=>{const m=svg.getScreenCTM().inverse(),pt=new DOMPoint(cx,cy).matrixTransform(m);return pt};
on(document,'pointerdown',e=>{active=root.contains(e.target)},{capture:true});svg.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);down={x:e.clientX,y:e.clientY};moved=0;goal=null});
on(window,'pointermove',e=>{
 if(!pts.has(e.pointerId)){const t=e.target;hover=t.dataset&&t.dataset.b!=null?+t.dataset.b:(t.closest&&t.closest('.pl-panel')?hover:null);
  if(st.lv===0&&svg.contains(t)){const r=t.dataset&&t.dataset.r!=null?+t.dataset.r:null;if(r!==hoverRoom){hoverRoom=r;paint()}}svg.style.cursor=t.dataset&&(t.dataset.b!=null||t.dataset.r!=null)?'pointer':'grab';return}
 const prev=pts.get(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);
 if(pts.size===2){const [a,b]=[...pts.values()];const o=[...pts.entries()].find(([k])=>k!==e.pointerId)[1];const d0=Math.hypot(prev[0]-o[0],prev[1]-o[1]),d1=Math.hypot(a[0]-b[0],a[1]-b[1]);zoomAt((a[0]+b[0])/2,(a[1]+b[1])/2,d0/d1);moved+=9;return}
 const dx=e.clientX-prev[0],dy=e.clientY-prev[1];moved+=Math.abs(dx)+Math.abs(dy);if(moved<4)return;const r=wrap.getBoundingClientRect(),k=vb.w/r.width*Math.max(1,(vb.h/r.height)/(vb.w/r.width));vb.x-=dx*k;vb.y-=dy*k});
on(window,'pointerup',e=>{const was=pts.has(e.pointerId);pts.delete(e.pointerId);if(!was||!down)return;if(moved<4)click(e);else sem();down=null});
on(window,'pointercancel',e=>{pts.delete(e.pointerId);down=null});
function zoomAt(cx,cy,f){const p=toSvg(cx,cy);const nw=Math.max(40,Math.min(W*2,vb.w*f));f=nw/vb.w;vb.x=p.x-(p.x-vb.x)*f;vb.y=p.y-(p.y-vb.y)*f;vb.w*=f;vb.h*=f}
svg.addEventListener('wheel',e=>{e.preventDefault();goal=null;zoomAt(e.clientX,e.clientY,Math.exp(e.deltaY*0.0015));sem()},{passive:false});
// Zooming is walking: a room that fills most of the view is the room you are in; zooming out steps back.
let semT=null;const sem=()=>{clearTimeout(semT);semT=setTimeout(semantic,180)};
function semantic(){if(goal||pts.size)return;const cx=vb.x+vb.w/2,cy=vb.y+vb.h/2;
 const ov=a=>{const x0=Math.max(a.x,vb.x),x1=Math.min(a.x+a.w,vb.x+vb.w),y0=Math.max(a.y,vb.y),y1=Math.min(a.y+a.h,vb.y+vb.h);return Math.max(0,x1-x0)*Math.max(0,y1-y0)/(vb.w*vb.h)};
 const c=AR.find(a=>cx>=a.x&&cx<=a.x+a.w&&cy>=a.y&&cy<=a.y+a.h);
 if(st.lv===0){if(c&&ov(c)>=.4)goRoom(c.i,true);return}
 if(st.lv===1){if(c&&c.i!==st.a&&ov(c)>=.4){goRoom(c.i,true);return}if(ov(AR[st.a])<.2&&!(c&&ov(c)>=.4))goHome(true);return}
 if(st.lv===2){const n=N[st.b];if(vb.w>W*0.8||vb.h>H*0.8){goHome(true);return}if(vb.w>bookW*1.5)goRoom(c&&ov(c)>=.3?c.i:n.a,true);return}
 if(vb.w>W*0.8||vb.h>H*0.8)goHome(true)}
function click(e){const t=document.elementFromPoint(e.clientX,e.clientY);if(!t)return;
 if(recall&&t.dataset.b!=null&&N[+t.dataset.b].a===st.a&&!recall.has(+t.dataset.b)){recall.add(+t.dataset.b);recallMsg();return}
 if(t.dataset.b!=null){goBook(+t.dataset.b);return}
 if(t.dataset.r!=null){const r=+t.dataset.r;if(st.lv!==1||st.a!==r)goRoom(r);return}
 if(t===svg){if(st.lv===2||st.lv===3){st.a!=null?goRoom(st.a):goHome()}else if(st.lv===1)goHome()}}
const dl=Q('datalist');N.forEach(n=>dl.appendChild(new Option(n.t)));
const q=Q('.pl-q');q.addEventListener('change',()=>{const v=q.value.trim().toLowerCase();if(!v)return;const n=N.find(x=>x.t.toLowerCase()===v)||N.find(x=>x.t.toLowerCase().includes(v));if(n){goBook(n.i);q.blur()}});
on(window,'keydown',e=>{if(!root.contains(document.activeElement)&&!active&&!full)return;if(full&&e.key==='Escape'&&document.activeElement!==q){setFull(false);return}if(st.lv===3&&document.activeElement!==q&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){setStep(st.k+(e.key==='ArrowRight'?1:-1));return}if(e.key!=='Escape'||document.activeElement===q)return;if(st.lv>=2&&st.a!=null)goRoom(st.a);else goHome()});

// ---------- frame: animate view box, place labels
function place(el,x,y,show,maxw){if(!show){el.style.display='none';return}const m=svg.getScreenCTM();const p=new DOMPoint(x,y).matrixTransform(m);const r=wrap.getBoundingClientRect();
 if(p.x<r.left-40||p.x>r.right+40||p.y<r.top-10||p.y>r.bottom+10){el.style.display='none';return}el.style.display='';el.style.left=(p.x-r.left)+'px';el.style.top=(p.y-r.top)+'px';if(maxw)el.style.maxWidth=Math.max(0,maxw*m.a-10)+'px';return m.a}
const wingBox=[0,1].map(g=>{const rs=AR.filter(a=>a.reg===g);return[Math.min(...rs.map(a=>a.x))-9,Math.min(...rs.map(a=>a.y))-9,Math.max(...rs.map(a=>a.y+a.h))+9]});
const wingL=['fields/ \u2014 the Fields wing','Top-level sections'].map((s,g)=>{const d=mk('wing',s);d.style.color=REG[g][1];return d});
function labels(){const m=svg.getScreenCTM(),sc=m.a,r=wrap.getBoundingClientRect();
 wingL.forEach((d,g)=>{const below=tall&&g===1;d.style.transform=below?'none':'';place(d,wingBox[g][0]+4,below?wingBox[g][2]+2:wingBox[g][1]-2,st.lv===0)});
 AR.forEach((a,i)=>{const d=roomL[i];const vis=st.lv===0||st.a===i||(st.lv>=2&&roomR[i].classList.contains('dim')===false)||(st.lv===3&&!roomR[i].classList.contains('dim'));
  const wpx=a.w*sc,hpx=a.h*sc;d.style.fontSize=fitFont(a.name,wpx-34)+'px';const parts=[pl(a.c,'page')];if(wpx>150){parts.push(pl(a.shelves.length,'shelf','shelves'));if(st.lv===0&&a.far.length)parts.push(pl(a.far.reduce((s,f)=>s+f[1],0),'far link'))}if(visitedIn(i)&&wpx>150)parts.push(visitedIn(i)+' read');d.sub.textContent=parts.join(' · ');
  d.anc.textContent=st.lv===0&&a.anchor.length?'★ '+short(N[a.anchor[0]].t):'';
  const fits=fitFont(a.name,wpx-34)>9;place(d,a.x+8/sc,a.y+6/sc,vis&&fits&&hpx>20,a.w);d.sub.style.display=d.anc.style.display='';
  if(d.style.display!=='none'){if(d.anc.scrollHeight>d.anc.clientHeight+1)d.anc.style.display='none';if(d.offsetHeight>hpx-8)d.anc.style.display='none';if(d.offsetHeight>hpx-8)d.sub.style.display='none';if(d.offsetHeight>hpx-8)d.style.display='none'}
  const pd=pillL[i];let lb=d.style.display==='none'?0:d.offsetHeight;pd.want=st.lv===0&&!lb&&vis;pd.style.display='none';
  const ms=Math.max(Math.min(64,Math.min(a.w,a.h)*sc*0.34),Math.min(18,Math.min(a.w,a.h)*sc*0.6));markL[i].style.fontSize=ms+'px';markL[i].sg.style.fontSize='';if(a.logo)markL[i].sg.style.height=(ms*0.95)+'px';place(markL[i],a.cx,Math.max(a.cy,a.y+(lb+ms*0.62+6)/sc),st.lv===0&&ms>=11&&lb+ms*1.1<hpx);});
 shelves.forEach((s,k)=>place(shelfL[k],s.x,s.y,(st.lv===1||st.lv===2)&&s.a===st.a&&s.lh*sc>=15,s.w));
 const show=new Set();if(st.p!=null){const pp=P[st.p];show.add(pp.ch[st.k||0]);if(pp.ch[(st.k||0)+1]!=null)show.add(pp.ch[(st.k||0)+1])}if(st.b!=null){const n=N[st.b];[st.b,...n.pre,...n.nxt,...n.rel].forEach(j=>show.add(j))}if(hover!=null)show.add(hover);
 const onCard=new Set();
 N.forEach(n=>{const d=cardL[n.i],k=sc/n.sfc,fs=n.f*k,p=new DOMPoint(n.x,n.y).matrixTransform(m),wpx=n.w*sc,hpx=n.h*sc;
  if(st.lv===0||fs<9.5||p.x>r.right||p.y>r.bottom||p.x+wpx<r.left||p.y+hpx<r.top){d.style.display='none';return}
  const f=Math.min(16,fs),padY=Math.min(6,5*k),padX=Math.min(9,7*k);
  d.style.display='';d.style.left=(p.x-r.left)+'px';d.style.top=(p.y-r.top)+'px';const ih=n.ih*sc,nl=Math.max(1,Math.min(n.lines,Math.floor((hpx-ih-2*padY)/(f*1.22)+0.02)));d.style.width=wpx+'px';d.style.height=(ih+padY+nl*f*1.22)+'px';d.style.fontSize=f+'px';d.style.padding=(ih+padY)+'px '+padX+'px 0';
  if(n.img&&!d._img){d._img=document.createElement('img');d._img.className='pic';d._img.alt='';d._img.decoding='async';d._img.src=BASE+n.img}if(d._img)d._img.style.height=Math.max(0,ih-Math.min(4,3*k))+'px';
  d.style.webkitLineClamp=String(nl);const hide=recall&&n.a===st.a&&!recall.has(n.i);const tx=hide?'?':(isAnchor(n.i)?'\u2605 ':'')+short(n.t);d.title=n.t;if(d._t!==tx){d.textContent=tx;d._t=tx;if(d._img)d.prepend(d._img)}else if(d._img&&!d._img.isConnected)d.prepend(d._img);d.classList.toggle('q',!!hide);d.classList.toggle('here',n.i===HERE);d.classList.toggle('dim',bookR[n.i].classList.contains('dim'));onCard.add(n.i)});
 N.forEach(n=>{place(bookL[n.i],n.cx,n.y,show.has(n.i)&&!onCard.has(n.i));bookL[n.i].classList.toggle('on',n.i===st.b||n.i===hover)});
 extra.forEach(d=>{place(d,d.pos[0],d.pos[1],true);if(d.nrm&&d.style.display!=='none'){d.style.left=(parseFloat(d.style.left)+d.nrm[0]*(d.offsetWidth/2+8))+'px';d.style.top=(parseFloat(d.style.top)+d.nrm[1]*(d.offsetHeight/2+8))+'px'}});
 // name tags for rooms too small for their label: avoid door numbers, labels and each other
 {const busy=[...LB.querySelectorAll('.lb.room,.lb.wallnum')].filter(e=>e.style.display!=='none').map(e=>e.getBoundingClientRect());
  [...AR].sort((x,y)=>y.c-x.c).forEach(a=>{const pd=pillL[a.i];if(!pd.want)return;const wpx=a.w*sc;pd.style.fontSize=(wpx<60?10:11)+'px';pd.style.maxWidth=Math.max(wpx-4,70)+'px';
   for(const fy of [0,0.5,1]){place(pd,a.cx,a.y+3/sc,true);const h=pd.offsetHeight/sc;const y=a.y+3/sc+(a.h-h-6/sc)*fy;place(pd,a.cx,y,true);const b=pd.getBoundingClientRect();
    if(!busy.some(k=>b.left<k.right&&k.left<b.right&&b.top<k.bottom&&k.top<b.bottom)){busy.push(b);const mk2=markL[a.i];if(mk2.style.display!=='none'){const q=mk2.getBoundingClientRect();if(b.left<q.right&&q.left<b.right&&b.top<q.bottom&&q.top<b.bottom)mk2.style.display='none'}return}}
   pd.style.display='none'})}
 // keep door chips inside the visible map
 extra.forEach(d=>{if(!d.nrm||d.style.display==='none')return;const hw=d.offsetWidth/2+4,hh=d.offsetHeight/2+4;d.style.left=Math.min(r.width-hw,Math.max(hw,parseFloat(d.style.left)))+'px';d.style.top=Math.min(r.height-hh,Math.max(hh,parseFloat(d.style.top)))+'px'});
 if(st.lv===1){const A=AR[st.a],p0=new DOMPoint(A.x,A.y).matrixTransform(m),p1=new DOMPoint(A.x+A.w,A.y+A.h).matrixTransform(m);extra.forEach(d=>{if(!d.nrm||d.style.display==='none')return;const b=d.getBoundingClientRect();if(b.left<p1.x-2&&b.right>p0.x+2&&b.top<p1.y-2&&b.bottom>p0.y+2)d.style.display='none'})}
 // doors on the same wall: spread them so they don't stack
 const ds=extra.filter(d=>d.nrm&&d.style.display!=='none').map(d=>({d,r:d.getBoundingClientRect()}));for(let i=0;i<ds.length;i++)for(let k=0;k<i;k++){const a=ds[i].r,b=ds[k].r;if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom){const dy=b.bottom-a.top+4;ds[i].d.style.top=(parseFloat(ds[i].d.style.top)+dy)+'px';ds[i].r=ds[i].d.getBoundingClientRect()}}
 if(st.lv===1){const A=AR[st.a],p0=new DOMPoint(A.x,A.y).matrixTransform(m),p1=new DOMPoint(A.x+A.w,A.y+A.h).matrixTransform(m),kept=[];extra.forEach(d=>{if(!d.nrm||d.style.display==='none')return;const b=d.getBoundingClientRect();if((b.left<p1.x-2&&b.right>p0.x+2&&b.top<p1.y-2&&b.bottom>p0.y+2)||kept.some(k=>b.left<k.right&&k.left<b.right&&b.top<k.bottom&&k.top<b.bottom))d.style.display='none';else kept.push(b)})}
 // book labels: the open page first; a label that would cover another is hidden, never stacked (the panel lists them all)
 const kept=[];[...show].sort((x,y)=>(x===st.b?-1:y===st.b?1:x===hover?-1:y===hover?1:0)).forEach(j=>{const d=bookL[j];if(d.style.display==='none')return;const q=d.getBoundingClientRect();if(kept.some(k=>q.left<k.right&&k.left<q.right&&q.top<k.bottom&&k.top<q.bottom))d.style.display='none';else kept.push(q)})}
function tick(){if(isDead())return;if(goal){goal.f=Math.min(1,goal.f+0.045);const k=1-Math.pow(1-goal.f,3);['x','y','w','h'].forEach(c=>vb[c]=goal.from[c]+(goal.to[c]-goal.from[c])*k);if(goal.f>=1)goal=null}
 setVB(vb);labels();miniUpd();requestAnimationFrame(tick)}
on(window,'resize',()=>{const r=wrap.getBoundingClientRect();if(!r.width)return;if((r.height/r.width>1.1)!==tall||Math.abs(r.width-bx.width)>40)rebuild();else if(st.lv===0)goHome()});

if(init&&init.b!=null)goBook(init.b);else if(init&&init.p!=null)goPath(init.p,init.k);else if(init&&init.a!=null)goRoom(init.a);else if(!init&&HERE>=0)goRoom(N[HERE].a);else goHome();
if(goal){vb=goal.to;goal=null}tick();
  }

  window.palace = { mount: mount };
})();
