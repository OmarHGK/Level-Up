/* ───────── Quest Map world: terrain, backdrops, progression, final boss ───────── */
const BOSS0=()=>({on:true,name:"Final Boss",goal:"",due:"",sty:0}),BS=()=>S.rm.boss||(S.rm.boss=BOSS0());
const BSPR2=px(["...dddd...","..dxxxxd..",".dxeeeexd.","dxxxxxxxxd","dxxwxxwxxd","xxxxxxxxxx","xx.xxxx.xx","dxxxddxxxd",".xxxxxxxx.",".xxx..xxx.","dddd..dddd"],{d:"#4a3a6a",x:"#7a6aa0",e:"#ff4d6d",w:"#a898d0"},BW,BH);
const BSPR3=px(["x...xx...x","xx.xxxx.xx",".xxxxxxxx.",".xxexxexx.",".xxxxxxxx.","..xxwwxx..",".xxxwwxxx.","xxx.rr.xxx","xx.rrrr.xx","x..r..r..x","...x..x..."],{x:"#2f9d52",e:"#ffe14d",w:"#d8f5c8",r:"#ff4d6d"},BW,BH);
const FSPR=px(["....yy....","...yyyy...","....yy....","....ww....","....ww....","...wwww...","...wppw...","..wwppww..","..wwwwww..",".wwwwwwww.","wwwwwwwwww"],{y:"#ffb020",w:"#8a8ac0",p:"#2ee6ff"},BW,BH);
const BSP=[BSPR,BSPR2,BSPR3],BSN=["Demon","Golem","Wyrm"];

/* ── helpers ── */
const hs=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const f1=v=>Math.round(v*10)/10;
const poly=(p,f,st="")=>`<polygon points="${p.map(q=>f1(q[0])+","+f1(q[1])).join(" ")}" style="fill:${f};${st}"/>`;
const gx=(x,y,s,i)=>`<g transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})">${i}</g>`;
const jstate=n=>{const t=TK(n.id);return t.s===2?"done":t.s===1?"act":isOpen(n)?"open":"lock"};
const curNode=()=>{const o=S.rm.n.filter(n=>isOpen(n)).sort((a,b)=>a.x-b.x||a.y-b.y);return o.find(n=>TK(n.id).s===1)||o[0]};

/* smooth closed blob (Catmull-Rom). Starts at angle 0 and runs through the front (y>0) half first. */
function blob(r,rx,ry,N=11,M=5){
  const c=[];for(let i=0;i<N;i++){const a=i/N*6.2832,k=.84+.24*r();c.push([Math.cos(a)*rx*k,Math.sin(a)*ry*k])}
  const o=[];
  for(let i=0;i<N;i++){const p0=c[(i+N-1)%N],p1=c[i],p2=c[(i+1)%N],p3=c[(i+2)%N];
    for(let j=0;j<M;j++){const t=j/M,t2=t*t,t3=t2*t,q=k=>.5*(2*p1[k]+(-p0[k]+p2[k])*t+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);o.push([q(0),q(1)])}}
  return o;
}

/* ── decoration sprites (local coords, base at 0,0) ── */
const INK="stroke:#4b3b2e;stroke-width:1.3;stroke-linejoin:round";
const crystal=(x,y,s,c)=>gx(x,y,s,poly([[-9,0],[-4,-26],[1,0]],c,"opacity:.9")+poly([[-2,0],[4,-38],[10,0]],c)+poly([[4,-38],[10,0],[1,0]],"#fff","opacity:.22")+poly([[8,0],[12,-18],[16,0]],c,"opacity:.8"));
const rock=(x,y,s,c,l="")=>gx(x,y,s,poly([[-12,0],[-9,-9],[-2,-13],[8,-10],[13,0]],c,l)+poly([[-2,-13],[8,-10],[13,0],[3,0]],"#000","opacity:.18"));
const pine=(x,y,s,c,l="")=>gx(x,y,s,`<rect x="-2" y="-7" width="4" height="8" style="fill:#3a2a1c;${l}"/>`+poly([[-13,-6],[0,-27],[13,-6]],c,l)+poly([[-10,-18],[0,-39],[10,-18]],c,l)+poly([[-7,-30],[0,-50],[7,-30]],c,l));
const oak=(x,y,s,c,l="")=>gx(x,y,s,`<rect x="-3" y="-16" width="6" height="17" style="fill:#4a3322;${l}"/><circle cx="-11" cy="-22" r="10" style="fill:${c};${l}"/><circle cx="11" cy="-22" r="10" style="fill:${c};${l}"/><circle cx="0" cy="-31" r="15" style="fill:${c};${l}"/><circle cx="-4" cy="-35" r="6" style="fill:#fff;opacity:.14"/>`);
const tower=(x,y,s,c)=>gx(x,y,s,`<rect x="-10" y="-46" width="20" height="46" style="fill:${c}"/>`+poly([[-13,-46],[-13,-55],[-8,-55],[-8,-50],[-3,-50],[-3,-55],[3,-55],[3,-50],[8,-50],[8,-55],[13,-55],[13,-46]],c)+`<rect x="-3" y="-34" width="6" height="10" style="fill:var(--a)"/><rect x="-10" y="-46" width="5" height="46" style="fill:#000;opacity:.22"/>`);
const torch=(x,y,s)=>gx(x,y,s,`<rect x="-1.5" y="-20" width="3" height="20" style="fill:#4a3322"/><path class="tf" d="M0 -38C-7 -28 -5 -22 0 -20C5 -22 7 -28 0 -38Z" style="fill:var(--a)"/><path d="M0 -31C-3 -26 -2 -23 0 -22C2 -23 3 -26 0 -31Z" style="fill:#fff6c0"/>`);
const mount=(x,y,s,c,l)=>gx(x,y,s,poly([[-38,0],[-8,-54],[4,-40],[15,-62],[42,0]],c,l)+poly([[-8,-54],[-1,-43],[-9,-39],[-15,-45]],"#fff","opacity:.85")+poly([[15,-62],[23,-45],[13,-47],[9,-52]],"#fff","opacity:.85"));
const shroom=(x,y,s,c)=>gx(x,y,s,`<rect x="-2" y="-8" width="4" height="8" style="fill:#e8e0c8"/><path d="M-9 -8C-9 -21 9 -21 9 -8Z" style="fill:${c}"/><circle cx="-3" cy="-13" r="1.6" style="fill:#fff"/><circle cx="3" cy="-11" r="1.3" style="fill:#fff"/>`);
const bush=(x,y,s,c)=>gx(x,y,s,`<ellipse cx="-7" cy="-3" rx="7" ry="5" style="fill:${c}"/><ellipse cx="8" cy="-3" rx="7" ry="5" style="fill:${c}"/><ellipse cx="0" cy="-6" rx="11" ry="7" style="fill:${c}"/>`);
const pillar=(x,y,s,c,l="")=>gx(x,y,s,poly([[-7,0],[-6,-34],[0,-44],[6,-32],[7,0]],c,l)+poly([[0,-44],[6,-32],[7,0],[1,0]],"#000","opacity:.2"));
const shard=(x,y,s,c)=>gx(x,y,s,poly([[0,-10],[7,0],[0,10],[-7,0]],c,"opacity:.85"));

function deco(th,r,rx,ry,ar){
  const out=[],add=(y,s)=>out.push({y,s}),
    sp=sd=>sd===0?[(r()-.5)*180,26+r()*22]:[sd*(116+r()*30),(r()-.5)*40],sc=y=>.8+(y+30)/110,
    put=(f,sd)=>{const[x,y]=sp(sd);add(y,f(x,y,sc(y)))};
  if(ar)for(let i=0;i<7;i++){const a=Math.PI*(1.08+i/6*.84),x=Math.cos(a)*rx*.86,y=Math.sin(a)*ry*.8;
    add(y,th==="neon"?crystal(x,y,1.5,i%2?"var(--m)":"var(--c)"):th==="journal"?pillar(x,y,1,"var(--it1)",INK):pillar(x,y,1.1,th==="evergreen"?"#5f7d58":"#2b303b"))}
  const n=ar?2:3+(r()*2|0);
  if(th==="neon"){
    const C=["var(--c)","var(--m)","var(--g)"];
    for(let i=0;i<n;i++)put((x,y,s)=>crystal(x,y,s,C[r()*3|0]),i%2?1:-1);
    put((x,y,s)=>rock(x,y,s*.8,"#25255e"),0);
    add(-ry-10,shard(-rx-14,-ry*.5,1,"var(--c)"));add(-ry-8,shard(rx+10,-ry*.2,1.3,"var(--m)"));
  }else if(th==="midnight"){
    for(let i=0;i<n;i++)put((x,y,s)=>pine(x,y,s,i%2?"#1d3a3a":"#16302f"),i%2?1:-1);
    put((x,y,s)=>rock(x,y,s,"#3a4250"),0);
    if(!ar){put((x,y,s)=>torch(x,y,s),0);if(r()<.55)put((x,y,s)=>tower(x,y,s*.9,"#2c3340"),r()<.5?1:-1)}
  }else if(th==="evergreen"){
    for(let i=0;i<n;i++)put((x,y,s)=>i%3===2?pine(x,y,s,"#1f7a45"):oak(x,y,s,i%2?"#2f9d52":"#3fb866"),i%2?1:-1);
    put((x,y,s)=>shroom(x,y,s,"#e0568b"),0);put((x,y,s)=>bush(x,y,s,"#2a8048"),0);
  }else{
    put((x,y,s)=>mount(x,y,s*1.1,"var(--it2)",INK),r()<.5?1:-1);
    for(let i=0;i<n-1;i++)put((x,y,s)=>i%2?pine(x,y,s*.9,"#b4c48a",INK):oak(x,y,s*.9,"#cfd8a0",INK),i%2?1:-1);
    put((x,y,s)=>rock(x,y,s*.8,"var(--it2)",INK),0);
  }
  return out.sort((a,b)=>a.y-b.y).map(d=>d.s).join("");
}

function island(i){
  const th=S.theme,r=rng(hs(i.id+th)),o=i.o,rx=o.rx||170,ry=o.ry||58,dp=o.dp||46,pts=blob(r,rx,ry);
  let fh=pts.findIndex((p,k)=>k>3&&p[1]<0);if(fh<0)fh=pts.length-1;
  const fr=pts.slice(0,fh+1),dn=fr.map(p=>[p[0],p[1]+dp]).reverse(),ps=a=>a.map(p=>f1(p[0])+","+f1(p[1])).join(" ");
  let g=`<ellipse class="sh" cx="0" cy="${dp+36}" rx="${f1(rx*.8)}" ry="15"/>`;
  if(th==="evergreen")g+=poly(pts.map(p=>[p[0]*.62,p[1]*.45+dp+24]),"url(#gw2)");
  else{const n=3+(r()*3|0);for(let k=0;k<n;k++){const j=Math.floor((.1+.8*(k+r()*.5)/n)*(fr.length-4)),a=fr[j],b=fr[j+3];
    g+=poly([[a[0],a[1]+dp-3],[b[0],b[1]+dp-3],[(a[0]+b[0])/2+(r()-.5)*10,Math.max(a[1],b[1])+dp+26+r()*40]],"url(#gw2)")}}
  g+=poly([...fr,...dn],"url(#gw)");
  if(th==="evergreen"){const a=fr[Math.floor(fr.length*(.25+r()*.45))];
    g+=`<path class="wf" d="M${f1(a[0])} ${f1(a[1]+2)}V${f1(a[1]+dp+50)}"/><ellipse cx="${f1(a[0])}" cy="${f1(a[1]+dp+52)}" rx="18" ry="5" style="fill:#dffcff;opacity:.35"/>`}
  if(th==="journal"){let h="";for(let k=2;k<fr.length-2;k+=4){const a=fr[k];h+=`M${f1(a[0])} ${f1(a[1]+7)}V${f1(a[1]+dp-6)}`}g+=`<path class="hatch" d="${h}"/>`}
  g+=poly(pts,"url(#gt)")+`<polygon class="hl" points="${ps(pts.map(p=>[p[0]*.72,p[1]*.72-4]))}"/>`;
  if(th==="neon")g+=`<ellipse class="nr" rx="${f1(rx*.55)}" ry="${f1(ry*.5)}"/><ellipse class="nr" rx="${f1(rx*.3)}" ry="${f1(ry*.27)}"/>`;
  g+=`<polygon class="rim" points="${ps(pts)}"/><ellipse class="rg" rx="${f1(rx*.97)}" ry="${f1(ry*.97)}"/>`;
  g+=deco(th,r,rx,ry,o.arena);
  g+=`<polygon class="fog" points="${ps(pts)}"/><g transform="translate(${f1(-rx*.62)} ${f1(ry*.3)})"><g class="flag"><rect x="-1" y="-34" width="2" height="34" style="fill:var(--tx)"/><polygon points="1,-34 18,-28 1,-22" style="fill:var(--g)"/></g></g>`;
  return`<g class="isl ${i.st}" data-i="${i.id}" transform="translate(${f1(i.cx)} ${f1(i.cy)})">${g}</g>`;
}
function terrain(){
  const R=S.rm;if(!R.n.length)return"";
  const B=bpos(),all=R.n.every(n=>TK(n.id).s===2),L=R.n.map(n=>({id:n.id,cx:n.x+NW/2,cy:n.y+NH,st:jstate(n),o:{}}));
  L.push({id:"__end",cx:B.x+BW/2,cy:B.y+24+BH-4,st:all?"done":"lock",o:{rx:178,ry:62,dp:54,arena:1}});
  L.sort((a,b)=>a.cy-b.cy);
  const gr=(id,a,b)=>`<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(${a})"/><stop offset="1" style="stop-color:var(${b})"/></linearGradient>`;
  return`<svg id="tr"><defs>${gr("gt","--it1","--it2")}${gr("gw","--iw1","--iw2")}${gr("gw2","--iw2","--iw3")}</defs>${L.map(i=>island(i)).join("")}</svg>`;
}

/* ── parallax backdrops (CSS tiles + a few transform-animated divs) ── */
const tile=(w,h,i)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${i}</svg>`)}")`;
const starSet=(seed,n,w,h,cols,mx)=>{const r=rng(seed);let s="";for(let i=0;i<n;i++)s+=`<circle cx='${f1(r()*w)}' cy='${f1(r()*h)}' r='${f1(.5+r()*mx)}' fill='${cols[r()*cols.length|0]}' opacity='${f1(.35+r()*.65)}'/>`;return s};
const ridge=(w,h,seed,base,amp,fill)=>{const r=rng(seed),st=w/14,y0=base-r()*amp;let d=`M0 ${h}L0 ${f1(y0)}`;for(let i=1;i<14;i++)d+=`L${f1(i*st)} ${f1(base-r()*amp*(i%3?1:1.5))}`;return`<path d='${d}L${w} ${f1(y0)}L${w} ${h}Z' fill='${fill}'/>`};
const woods=(w,h,seed,n,fill,mn,mx)=>{const r=rng(seed);let s="";for(let i=0;i<n;i++){const x=12+r()*(w-24),t=mn+r()*(mx-mn),k=t*.22;s+=`<polygon points='${f1(x-k)},${h} ${f1(x)},${f1(h-t)} ${f1(x+k)},${h}' fill='${fill}'/>`}return s};
const contours=()=>{const r=rng(77);let s="";[[150,120],[470,300]].forEach(([cx,cy])=>{for(let k=1;k<=6;k++)s+=`<ellipse cx='${cx}' cy='${cy}' rx='${f1(k*26+r()*8)}' ry='${f1(k*16+r()*6)}' fill='none' stroke='#a99b7e' stroke-opacity='.4' stroke-width='1.2' transform='rotate(${f1(r()*20-10)} ${cx} ${cy})'/>`});return s};
const at=(x,y)=>`left:calc(640px + (100% - 1280px) * ${f1(x)});top:calc(420px + (100% - 840px) * ${f1(y)})`;
const LY=(k,bg,o={})=>`<div class="lyr" data-k="${k}"${o.ly?` data-ly="${o.ly}"`:""} style="background-image:${bg};${o.rdg?"top:auto;bottom:-60px;height:360px;background-repeat:repeat-x;background-position:0 100%;":""}${o.st||""}">${o.in||""}</div>`;
const RDG=o=>({rdg:1,ly:50,...o});
const cloud=(x,y,c,s)=>`<div class="cld" style="${at(x,y)};background:radial-gradient(closest-side,${c},transparent);animation-delay:-${Math.round(x*140)}s;width:${Math.round(380*s)}px"></div>`;
function backdrop(){
  const th=S.theme;
  if(th==="neon")return LY(.03,tile(520,520,starSet(1,70,520,520,["#fff","#9fe8ff","#ffb0f8"],1.1)),{st:"animation:tw 7s ease-in-out infinite alternate"})
    +LY(.07,tile(800,800,starSet(2,18,800,800,["#2ee6ff","#ff3df2","#ffffff"],2.1)),{st:"animation:tw 4s ease-in-out infinite alternate-reverse"})
    +LY(.05,"none",{in:`<div style="position:absolute;${at(.74,.1)};width:130px;height:130px"><svg viewBox="-65 -65 130 130" width="130" height="130"><defs><radialGradient id="pg" cx=".35" cy=".3"><stop offset="0" stop-color="#8a6cff"/><stop offset="1" stop-color="#1c1050"/></radialGradient></defs><circle r="34" fill="url(#pg)"/><ellipse rx="58" ry="13" fill="none" stroke="#ff3df2" stroke-opacity=".5" stroke-width="3" transform="rotate(-18)"/><path d="M-58 0A58 13 0 0 0 58 0" fill="none" stroke="#ff3df2" stroke-opacity=".85" stroke-width="3" transform="rotate(-18)"/></svg></div><div style="position:absolute;${at(.12,.7)};width:70px;height:70px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#7ff 0,#2ee6ff55 40%,transparent 70%);opacity:.5"></div>`});
  if(th==="midnight")return LY(.02,tile(600,600,starSet(5,34,600,600,["#e6e9ef","#9fb4cc"],.9)),{st:"animation:tw 8s ease-in-out infinite alternate"})
    +LY(.03,"none",{in:`<div style="position:absolute;${at(.8,.12)};width:84px;height:84px;border-radius:50%;background:radial-gradient(circle at 36% 34%,#fff 0,#dfe6f3 45%,#a9b5cb 100%);box-shadow:0 0 70px 18px #8fa8d655"></div>`})
    +LY(.06,tile(900,300,ridge(900,300,11,160,110,"#121722")),RDG())
    +LY(.12,tile(800,260,ridge(800,260,12,150,90,"#171d2a")),RDG())
    +LY(.2,tile(700,200,woods(700,200,13,26,"#0c1017",50,120)),RDG())
    +LY(.1,"none",{in:cloud(.2,.25,"#9fb4cc22",1)+cloud(.6,.6,"#9fb4cc1c",1.4)});
  if(th==="evergreen")return LY(.04,"none",{in:[.18,.42,.7].map((x,i)=>`<div style="position:absolute;${at(x,0)};width:${90+i*30}px;height:70%;background:linear-gradient(180deg,#d8ffd02e,transparent 80%);transform:skewX(-22deg);transform-origin:0 0"></div>`).join("")})
    +LY(.06,tile(900,300,ridge(900,300,21,170,100,"#0e2a1f")),RDG())
    +LY(.12,tile(800,240,woods(800,240,22,44,"#0f3624",60,140)),RDG())
    +LY(.22,tile(700,200,woods(700,200,23,22,"#08200f",70,170)),RDG())
    +LY(.1,"none",{in:cloud(.1,.3,"#bfffe022",1.2)+cloud(.55,.7,"#bfffe01a",1.6)})
    +LY(.15,"none",{in:Array.from({length:16},(_,i)=>{const r=rng(900+i);return`<i class="ffl" style="${at(r(),r())};animation-delay:-${f1(r()*7)}s;animation-duration:${f1(5+r()*5)}s"></i>`}).join("")});
  return LY(0,tile(240,240,`<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 .36 0 0 0 0 .28 0 0 0 0 .16 0 0 0 .5 -.12'/></filter><rect width='240' height='240' filter='url(#n)'/>`))
    +LY(.05,tile(640,420,contours()))
    +LY(.1,"none",{in:cloud(.2,.2,"#ffffffaa",1.1)+cloud(.65,.65,"#ffffff88",1.5)})
    +LY(.02,"none",{in:`<div style="position:absolute;${at(.06,.76)};width:130px;height:136px;opacity:.55"><svg viewBox="-56 -60 112 116" width="130" height="136" style="stroke:#4b3b2e"><circle r="38" fill="none" stroke-width="1.5"/><circle r="30" fill="none" stroke-width=".8" stroke-dasharray="2 3"/><polygon points="0,-46 6,-6 0,0 -6,-6" fill="#4b3b2e"/><polygon points="0,46 6,6 0,0 -6,6" fill="none"/><polygon points="-46,0 -6,-6 0,0 -6,6" fill="none"/><polygon points="46,0 6,-6 0,0 6,6" fill="none"/><text y="-49" text-anchor="middle" font-size="11" font-family="serif" style="fill:#4b3b2e;stroke:none">N</text></svg></div>`});
}

/* ── journey HUD, boss caption, end marker, map markup ── */
const JS={done:"d",act:"a",open:"o",lock:"k"};
function jhud(){
  const R=S.rm;if(!R.n.length)return"";
  const b=BS(),ord=[...R.n].sort((p,q)=>p.x-q.x||p.y-q.y),sts=ord.map(jstate),d=sts.filter(s=>s==="done").length,n=ord.length,pct=Math.round(d/n*100),
    nx=ord.find((x,i)=>sts[i]==="act")||ord.find((x,i)=>sts[i]==="open"),
    goal=b.on?b.name:(b.goal||"Journey's End");
  return`<div class="jh"><div class="jt"><b>JOURNEY</b><span>${d}/${n} · ${pct}%</span></div>${n<=28?`<div class="jp">${sts.map(s=>`<i class="${JS[s]}"></i>`).join("")}<i class="${d===n?"d":"b"}" title="${esc(goal)}"></i></div>`:`<div class="jbar"><i style="width:${pct}%"></i></div>`}<div class="jn">${nx?`Next: <b>${esc(TK(nx.id).x)}</b>`:d===n?`<b>★ ${b.on?esc(b.name)+" defeated":"Journey complete"}</b>`:"No quest available"}</div></div>`;
}
function bcap(){
  const b=BS(),R=S.rm,n=R.n.length,left=n-R.n.filter(x=>TK(x.id).s===2).length;let due="";
  if(b.due){const k=Math.round((pdate(b.due)-sod(new Date()))/DAY);due=k<0?`${-k}d overdue`:k===0?"due today":`due in ${k}d`}
  const ttl=b.on?b.name:(b.goal||"Journey's End"),
    sub=b.on?(left?`🔒 ${left} quest${left>1?"s":""} to unseal`:"★ Defeated"):(left?`${left} quest${left>1?"s":""} to go`:"★ Journey complete");
  return`<div class="bcap"><b>${esc(ttl)}</b>${b.on&&b.goal?`<small>${esc(b.goal)}</small>`:""}<small class="st2">${sub}${due?` · ${due}`:""}</small></div>`;
}
function road(){
  const R=S.rm,B0=R.n.length?bpos():null,pl=new Set(R.n.map(n=>n.id)),tray=S.c.flatMap(c=>c.t.filter(t=>!pl.has(t.id)).map(t=>({t,c}))).sort((a,b)=>(a.t.s===2)-(b.t.s===2)),n0=R.n[0]&&R.n[0].id,IC={done:"✓",act:"▶",open:"◆",lock:"🔒"};
  return`<div class="rd"><div class="tray"><h4>Tasks</h4><div class="mu sm">Drag a task onto the map. New tasks link after the previous one. Drag from a right port to a left port to rewire; click a path to remove it. Right-drag pans, wheel zooms.</div>${tray.map(({t,c})=>`<div class="tt" draggable="true" data-id="${t.id}"><em style="color:var(--${PC[c.k]})">${esc(c.n)}</em>${esc(t.x)}</div>`).join("")||'<div class="mu sm">All tasks placed.</div>'}</div><div id="cv"><div id="bk">${backdrop()}</div><div id="ws">${terrain()}<svg id="eg"></svg>${R.n.map(n=>{const t=TK(n.id),c=find(n.id)[0],s=jstate(n);return`<div class="nd ${s}" data-n="${n.id}" title="${esc(t.x)}" style="left:${n.x}px;top:${n.y}px"><i class="pi" data-in="${n.id}"></i><i class="nst">${IC[s]}</i><div class="nc" style="color:var(--${PC[c.k]})">${n.id===n0?"★ START · ":""}${esc(c.n)}</div><div class="nt">${esc(t.x)}</div><div class="nb"><span class="pr p${t.p}">${PN[t.p]}</span><span class="df d${t.d}">${DN[t.d]}</span><button data-a="nd" data-id="${n.id}">${s==="done"?"Undo":"Done"}</button><button class="x" data-a="nx" data-id="${n.id}">✕</button></div><i class="po" data-out="${n.id}"></i></div>`}).join("")}${B0?`<div id="bs" class="${BS().on?"boss":"fin"}" style="left:${B0.x}px;top:${B0.y}px"><div class="bhp"><i></i></div>${BS().on?(BSP[BS().sty]||BSPR):FSPR}${bcap()}</div><div id="hero"></div>`:""}</div>${R.n.length?jhud():'<div class="emp">Drag a task from the tray to start your journey</div>'}<div class="cvc"><button data-a="loc" title="Center the map on your hero">◎ Locate</button><button data-a="zo" title="Zoom out">−</button><button data-a="zi" title="Zoom in">+</button></div></div></div>`;
}
function eg(tmp){
  const R=S.rm,pt=id=>R.n.find(n=>n.id===id),GY=NH+4,P=(a,b)=>`M${a.x} ${a.y}C${a.x+70} ${a.y},${b.x-70} ${b.y},${b.x} ${b.y}`;
  let rb="",gl="",ed="",hit="";
  const add=(d,st,i)=>{rb+=`<path class="rb0" d="${d}"/><path class="rb1" d="${d}"/>`;if(st!=="ek")gl+=`<path class="gl ${st}" d="${d}"/>`;ed+=`<path class="ed ${st}" d="${d}" marker-end="url(#ar)"/>`;if(i!=null)hit+=`<path class="eh" data-e="${i}" d="${d}"/>`};
  R.e.forEach((e,i)=>{const a=pt(e[0]),b=pt(e[1]),ta=TK(e[0]),tb=TK(e[1]);add(P({x:a.x+NW,y:a.y+GY},{x:b.x,y:b.y+GY}),ta.s===2?(tb.s===2?"ec":"el"):"ek",i)});
  if(R.n.length){const B=bpos();R.n.filter((n,i)=>i>0&&!R.e.some(e=>e[0]===n.id)).forEach(n=>add(P({x:n.x+NW,y:n.y+GY},{x:B.x-12,y:B.y+24+BH-6}),TK(n.id).s===2?"el":"ek"))}
  if(tmp){const a=pt(tmp.from);ed+=`<path class="ed el" d="${P({x:a.x+NW,y:a.y+GY},tmp)}"/>`}
  $("eg").innerHTML=`<defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:var(--acc)"/></marker></defs>${rb}${gl}${ed}${hit}`;
}

/* ── post-render: view, hero, boss/journey end, unlock + clear effects ── */
let QS=null;
function post(){
  if(V!=="quest"||!$("cv")){QS=null;return}
  if(VW.fit||(VW.chk&&outside()))fit();VW.chk=0;apply();
  if(!$("hero")){QS=null;return}eg();
  const R=S.rm,B=bpos(),bo=BS(),n=R.n.length,d=R.n.filter(x=>TK(x.id).s===2).length,all=d===n,h=$("hero"),bs=$("bs"),prev=HB,
    un=curNode(),t=un?{x:un.x+NW/2-20,y:un.y-52}:{x:B.x-56,y:B.y+BH-24},s=HP||t;
  h.innerHTML=SPR;h.style.left=s.x+"px";h.style.top=s.y+"px";bs.querySelector(".bhp i").style.width=((bo.on?(n-d):d)/n*100)+"%";
  requestAnimationFrame(()=>requestAnimationFrame(()=>{h.style.left=t.x+"px";h.style.top=t.y+"px"}));
  HP=t;HB={d,n,dead:all};
  const hit=(both)=>{const a=$("hero"),b=$("bs");if(!b)return;b.classList.add("hit");both&&a&&a.classList.add("atk");setTimeout(()=>{b.classList.remove("hit");a&&a.classList.remove("atk")},380)};
  if(all&&prev&&!prev.dead){
    if(bo.on){
      [1000,1500,2000].forEach(ms=>setTimeout(()=>hit(1),ms));
      setTimeout(()=>{const b=$("bs");if(!b)return;b.classList.add("dead");const q=b.getBoundingClientRect();burst(q.left+q.width/2,q.top+q.height/2);toast("BOSS DEFEATED!")},2500);
    }else setTimeout(()=>{const b=$("bs");if(!b)return;b.classList.add("won");const q=b.getBoundingClientRect();burst(q.left+q.width/2,q.top+q.height/2);toast("JOURNEY COMPLETE!")},1200);
  }else if(all)bs.classList.add(bo.on?"dead":"won");
  else if(prev&&prev.n===n&&prev.d<d&&bo.on)setTimeout(()=>hit(0),300);
  const cs={},nl=[];R.n.forEach(x=>cs[x.id]=jstate(x));
  if(QS)R.n.forEach(x=>{const a=QS[x.id],b=cs[x.id];if(!a||a===b)return;const cl=b==="done"?"clr":(a==="lock"?"unl":"");if(!cl)return;if(cl==="unl")nl.push(x.id);
    const e1=document.querySelector(`.nd[data-n="${x.id}"]`),e2=document.querySelector(`.isl[data-i="${x.id}"]`);e1&&e1.classList.add(cl);e2&&e2.classList.add(cl)});
  if(nl.length)toast("Unlocked: "+(nl.length>1?nl.length+" quests":TK(nl[0]).x.slice(0,40)),"e",2200);
  QS=cs;
}

/* ── locate, zoom, boss settings ── */
function locate(){
  const cv=$("cv");if(!cv||!S.rm.n.length)return;
  const r=cv.getBoundingClientRect(),un=curNode(),B=bpos(),p=un?{x:un.x+NW/2,y:un.y+NH/2}:{x:B.x+BW/2,y:B.y+BH/2},z=Math.max(.8,Math.min(1.3,VW.z));
  VW={x:r.width/2-p.x*z,y:r.height/2-p.y*z,z,fit:false};
  cv.classList.add("glide");apply();setTimeout(()=>cv.classList.remove("glide"),650);
}
function zoomC(f){
  const cv=$("cv");if(!cv)return;const r=cv.getBoundingClientRect(),mx=r.width/2,my=r.height/2,z=Math.min(2.5,Math.max(.1,VW.z*f)),k=z/VW.z;
  VW.x=mx-(mx-VW.x)*k;VW.y=my-(my-VW.y)*k;VW.z=z;VW.fit=false;cv.classList.add("glide");apply();setTimeout(()=>cv.classList.remove("glide"),400);
}
let BD=null;
function bdMark(){document.querySelectorAll("#bdlg [data-bs]").forEach(b=>{const k=b.dataset.bs;if(k==="on")b.classList.toggle("on",(b.dataset.v==="1")===BD.on);else if(k==="sty")b.classList.toggle("on",+b.dataset.v===BD.sty)});$("bdx").hidden=!BD.on}
function openBoss(){
  BD={...BS()};
  $("bdc").innerHTML=`<h3>Final boss</h3><div class="bdh">Tie the end of your journey to a real goal. The boss loses HP as you finish quests. Turn it off to end the map with a completion shrine instead.</div><label>FINAL BOSS</label><div class="seg"><button type="button" data-bs="on" data-v="1">Enabled</button><button type="button" data-bs="on" data-v="0">Disabled</button></div><label>GOAL OR MILESTONE</label><input id="bdg" maxlength="90" placeholder="e.g. Pass the algorithms final" value="${esc(BD.goal)}"><div id="bdx"><label>BOSS NAME</label><input id="bdn" maxlength="40" value="${esc(BD.name)}"><label>LOOK</label><div class="seg">${BSN.map((l,i)=>`<button type="button" data-bs="sty" data-v="${i}">${l}</button>`).join("")}</div></div><label>TARGET DATE (OPTIONAL)</label><input id="bdd" type="date" value="${esc(BD.due||"")}"><div class="row"><button type="button" class="g big" data-bs="save">Save</button><button type="button" data-bs="cx">Cancel</button></div>`;
  bdMark();$("bdlg").showModal();
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-bs]");if(!b||!BD)return;const k=b.dataset.bs;
  if(k==="cx"){$("bdlg").close();BD=null;return}
  if(k==="save"){const bn=$("bdn");BD.name=(bn&&bn.value.trim()||"Final Boss").slice(0,40);BD.goal=$("bdg").value.trim().slice(0,90);BD.due=$("bdd").value||"";S.rm.boss=BD;BD=null;$("bdlg").close();go();toast("Journey end updated");return}
  if(k==="on")BD.on=b.dataset.v==="1";else if(k==="sty")BD.sty=+b.dataset.v;
  bdMark();
});
