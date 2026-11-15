/* Concept mini-bosses: 16 ORIGINAL creatures drawn from shaded primitives on a 32x32 grid, mirrored, 1px outline. */
(function(){
const N=32;
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mix=(a,b,t)=>{const A=hx(a),B=hx(b);return "#"+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,"0")).join("")};
const lt=c=>mix(c,"#ffffff",.38),dk=c=>mix(c,"#000000",.42);
function canvas(){
  const g=Array.from({length:N},()=>Array(N).fill(null));
  const put=(x,y,c,sym=true)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<N&&y>=0&&y<N)g[y][x]=c;if(sym){const m=N-1-x;if(m>=0&&m<N&&y>=0&&y<N)g[y][m]=c}};
  return{g,
   P:(x,y,c)=>put(x,y,c),
   E(cx,cy,rx,ry,c,o={}){const sh=o.shade!==false;for(let y=Math.floor(cy-ry);y<=Math.ceil(cy+ry);y++)for(let x=Math.floor(cx-rx);x<=Math.ceil(cx+rx);x++){const nx=(x+.5-cx)/rx,ny=(y+.5-cy)/ry,q=nx*nx+ny*ny;if(q>1)continue;let col=c;if(sh){const l=-ny*.85-Math.abs(nx)*.15;if(l>.5)col=lt(c);else if(l<-.45||q>.82&&ny>0)col=dk(c)}put(x,y,o.col2&&(Math.abs(nx)<.15&&ny<.2)?o.col2:col,o.sym!==false)}},
   R(x,y,w,h,c,o={}){for(let j=0;j<h;j++)for(let i=0;i<w;i++){let col=c;if(o.shade!==false){if(j===0&&h>2)col=lt(c);else if(j===h-1&&h>2)col=dk(c);else if(i===w-1&&w>2)col=dk(c)}put(x+i,y+j,col,o.sym!==false)}},
   LN(x0,y0,x1,y1,c,t=1,sym=true){const dx=Math.abs(x1-x0),dy=Math.abs(y1-y0),sx=x0<x1?1:-1,sy=y0<y1?1:-1;let e=dx-dy,x=x0,y=y0;for(;;){for(let a=0;a<t;a++)for(let b=0;b<t;b++)put(x+a,y+b,c,sym);if(x===x1&&y===y1)break;const e2=2*e;if(e2>-dy){e-=dy;x+=sx}if(e2<dx){e+=dx;y+=sy}}},
   POLY(pts,c,o={}){const ys=pts.map(p=>p[1]),y0=Math.min(...ys),y1=Math.max(...ys);for(let y=y0;y<=y1;y++){const xs=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length];if((a[1]<=y+.5&&b[1]>y+.5)||(b[1]<=y+.5&&a[1]>y+.5))xs.push(a[0]+(y+.5-a[1])/(b[1]-a[1])*(b[0]-a[0]))}xs.sort((p,q)=>p-q);for(let k=0;k<xs.length;k+=2)for(let x=Math.round(xs[k]);x<Math.round(xs[k+1]);x++){const t=(y-y0)/Math.max(1,y1-y0);put(x,y,o.shade===false?c:t<.25?lt(c):t>.8?dk(c):c,o.sym!==false)}}}};
}
const D={
evergreen:[
 {name:"Bramble Boar",f(a){const fur="#7a5236",hd="#8e623f";
  a.LN(7,9,3,3,"#3f8f3c",2);a.LN(10,7,8,1,"#58b04a",2);a.LN(13,6,13,0,"#3f8f3c",2);
  a.E(15.5,20,11,9,fur);a.E(15.5,12,8,7,hd);
  a.E(8,6,3,3,fur);a.P(8,6,"#e8a0a0");
  a.LN(6,16,4,26,"#2f7a38",1);a.LN(5,20,9,22,"#58b04a",1);a.P(5,19,"#f0c04e");
  a.E(15.5,16,5,4,"#c89870");a.P(14,16,"#2a1608");a.P(13,16,"#2a1608");
  a.LN(10,17,8,22,"#f4ecd0",2);a.LN(9,22,8,23,"#f4ecd0",1);
  a.P(11,11,"#ff5040");a.P(12,11,"#ff5040");a.P(11,10,"#1a0a08");a.LN(10,9,13,10,"#3a2010",1);
  a.R(7,26,5,4,"#5a3a24");a.R(6,30,6,2,"#2a1a10");
  a.E(15.5,4,3,2,"#58b04a")}},
 {name:"Spore Matriarch",f(a){
  a.E(15.5,22,6,9,"#e8d8b0");
  a.E(15.5,10,13,8,"#c8483a");a.R(4,14,24,3,"#8a2a28");
  a.E(9,8,2,2,"#fff0d8");a.E(5,12,1,1,"#fff0d8");a.E(13,6,1,1,"#fff0d8");a.E(11,12,1,1,"#fff0d8");
  a.P(13,21,"#2a1a10");a.P(12,21,"#2a1a10");a.P(13,20,"#ffdc6a");a.R(13,25,6,1,"#4a2a1a",{sym:false});a.P(14,26,"#4a2a1a");
  a.LN(10,23,5,27,"#d8c898",2);a.E(4,28,2,2,"#c8483a");
  a.P(3,19,"#ffef9a");a.P(5,16,"#ffef9a");a.P(2,24,"#b8f070");a.P(7,20,"#b8f070");a.R(11,29,10,3,"#5a3a24")}},
 {name:"Hollow Stag",f(a){const bone="#ece4cc";
  a.LN(11,13,7,8,bone,2);a.LN(7,8,4,2,bone,2);a.LN(7,8,10,3,bone,2);a.LN(9,10,5,11,bone,1);a.LN(5,5,2,6,bone,1);
  a.P(5,3,"#58b04a");a.P(7,9,"#58b04a");
  a.E(15.5,27,10,6,"#3f6a3a");a.E(15.5,20,7,8,"#d8d0b8");
  a.E(15.5,17,6,7,bone);a.E(15.5,23,3,3,"#cfc6aa");
  a.E(12,17,2,2,"#10241c",{shade:false});a.P(12,17,"#8cffb8");a.P(14,23,"#4a3a2a");
  a.R(7,26,5,3,"#58b04a");a.P(10,31,"#2a3a22");a.P(14,12,"#3a7a38")}},
 {name:"Briar Spider",f(a){
  const body="#3a4a2a";
  [[10,14,4,9],[10,17,3,15],[10,20,4,22],[11,23,6,28]].forEach(([x,y,tx,ty])=>{a.LN(x,y,tx,y-5,"#2a3a1e",2);a.LN(tx,y-5,tx-1,ty,"#2a3a1e",2);a.P(tx-1,ty+1,"#8cffb8")});
  a.E(15.5,22,7,7,body);a.E(15.5,13,5,4,"#4a5a34");
  a.P(14,12,"#ff4a4a");a.P(12,12,"#ff4a4a");a.P(14,14,"#ffef9a");a.P(11,14,"#ffef9a");
  a.LN(13,16,12,19,"#d8d8b0",1);
  a.LN(10,20,12,23,"#d84a6a",1);a.LN(9,24,11,26,"#d84a6a",1);a.P(15,19,"#8cffb8");a.P(15,22,"#8cffb8")}}
 ],
neon:[
 {name:"Glitch Spider",f(a){
  [[11,15,3,8],[11,17,2,16],[11,19,3,24],[12,21,5,29]].forEach(([x,y,tx,ty])=>{a.LN(x,y,tx,ty,"#ff3df2",2);a.P(tx,ty,"#fff")});
  a.E(15.5,23,6,6,"#5a1a8a");a.R(10,22,12,1,"#ff3df2");a.R(11,25,10,1,"#ff3df2");
  a.E(15.5,15,6,5,"#2a2a7a");a.E(15.5,15,2,2,"#2ee6ff",{shade:false});
  a.E(15.5,9,4,3,"#3a3aa0");a.P(13,9,"#2ee6ff");a.P(12,9,"#2ee6ff");a.P(13,8,"#fff");a.LN(14,11,13,13,"#c8d0ec",1);
  a.R(4,4,3,1,"#2ee6ff",{sym:false});a.R(25,27,4,1,"#ff3df2",{sym:false})}},
 {name:"Firewall Warden",f(a){
  a.R(5,5,22,23,"#3a4aa0");a.R(8,8,16,17,"#161c5a");
  for(let x=5;x<27;x+=5)a.R(x,2,3,3,"#3a4aa0",{sym:false});
  a.E(15.5,16,6,5,"#ffffff");a.E(15.5,16,2.5,4,"#ff3df2",{shade:false});a.P(15,15,"#fff");
  a.LN(6,6,6,27,"#2ee6ff",1);a.LN(25,6,25,27,"#2ee6ff",1);
  a.P(10,10,"#ff9a3a");a.P(11,9,"#ffd23a");a.P(9,12,"#ff5a3a");a.R(11,22,3,2,"#2ee6ff",{sym:true});
  a.R(8,28,5,3,"#2a3270");a.P(14,3,"#ffd23a");a.P(13,2,"#ff5a3a");a.P(12,3,"#ff9a3a")}},
 {name:"Signal Jelly",f(a){
  for(let i=0;i<5;i++){const x=7+i*4;a.LN(x,17,x+(i%2?2:-2),22,"#2ee6ff",2,false);a.LN(x+(i%2?2:-2),22,x+(i%2?-1:1),29,"#2ee6ff",1,false)}
  a.E(15.5,12,11,9,"#d83df2");a.E(15.5,12,7,5,"#ff9af8");a.E(15.5,11,3,2,"#ffffff");
  a.P(10,13,"#12082a");a.P(11,13,"#12082a");a.P(9,12,"#2ee6ff");
  a.R(4,17,24,2,"#8a1ec0");a.P(4,4,"#2ee6ff");a.P(27,6,"#ff3df2");a.P(2,16,"#fff")}},
 {name:"Cyber Mantis",f(a){
  a.E(15.5,20,5,9,"#2a9a8a");a.E(15.5,12,5,4,"#3ad0b0");a.E(15.5,28,3,3,"#1a6a60");
  a.P(13,11,"#ff3df2");a.P(12,11,"#ff3df2");a.LN(12,8,8,2,"#2ee6ff",1);
  a.LN(11,16,5,11,"#c8d0ec",2);a.LN(5,11,3,6,"#fff",2);a.LN(5,11,4,22,"#c8d0ec",2);a.LN(4,22,6,28,"#ffffff",1);
  a.LN(11,20,7,25,"#2a9a8a",1);a.LN(11,23,8,29,"#2a9a8a",1);
  a.R(11,17,10,1,"#ff3df2");a.P(15,19,"#2ee6ff");a.P(15,22,"#2ee6ff")}}
 ],
midnight:[
 {name:"Rime Bat",f(a){
  a.POLY([[12,12],[1,5],[3,13],[2,20],[8,18],[12,23]],"#4a5a9a");
  a.LN(12,12,2,6,"#8ab0f0",1);a.LN(12,13,3,14,"#8ab0f0",1);a.LN(12,16,3,20,"#8ab0f0",1);
  a.E(15.5,18,4,8,"#6a7ab8");a.E(15.5,10,5,5,"#7a8ac8");
  a.POLY([[11,8],[9,1],[14,6]],"#7a8ac8");
  a.P(13,10,"#8af0ff");a.P(12,10,"#8af0ff");a.P(13,13,"#fff");a.P(12,12,"#fff");a.P(15,14,"#ff8aa0");
  a.E(15.5,20,2,4,"#eaf6ff");a.LN(14,26,13,30,"#cfe0ff",1);a.P(6,2,"#fff");a.P(27,8,"#fff")}},
 {name:"Lantern Wisp",f(a){
  a.LN(15,0,15,4,"#9a9ab8",1,false);a.LN(16,0,16,4,"#9a9ab8",1,false);
  a.R(11,4,10,3,"#5a4a30");a.R(12,7,8,1,"#3a2a18");
  a.E(15.5,15,7,8,"#ffe9a0");a.E(15.5,16,3,6,"#fff6d0",{shade:false});a.E(15.5,13,2,3,"#ffffff",{shade:false});
  a.R(10,9,1,13,"#5a4a30");a.R(21,9,1,13,"#5a4a30");a.R(11,22,10,2,"#5a4a30");
  a.E(15.5,28,6,3,"#7a90e0");a.E(9,29,2,2,"#7a90e0");a.E(5,30,1,1,"#b8c8f8");a.P(10,15,"#2a1a10");a.P(11,15,"#2a1a10");a.P(4,10,"#cfe0ff");a.P(27,14,"#cfe0ff")}},
 {name:"Crystal Crab",f(a){
  [[9,23,4,27],[10,25,5,30],[11,22,7,26]].forEach(([x,y,tx,ty])=>{a.LN(x,y,tx,ty,"#2a5a98",2);a.P(tx,ty,"#8ad8ff")});
  a.E(15.5,20,11,6,"#3a8ad8");a.E(15.5,16,8,4,"#5ab8f0");
  a.POLY([[10,15],[11,6],[13,14]],"#bfeaff");a.POLY([[14,15],[15,2],[16,2],[17,15]],"#eaf8ff",{sym:false});a.POLY([[6,17],[5,10],[9,15]],"#8ad8ff");
  a.LN(7,15,3,11,"#3a8ad8",2);a.E(3,8,3,3,"#5ab8f0");a.POLY([[1,5],[3,8],[5,5],[3,10]],"#0c1a44",{sym:true});
  a.P(12,19,"#10183c");a.P(11,19,"#fff");a.P(13,23,"#8af0ff")}},
 {name:"Glacier Tortoise",f(a){
  a.R(5,24,6,6,"#6a8ab0");a.R(4,30,7,2,"#3a4a70");
  a.E(15.5,16,13,10,"#8fb4d8");a.E(15.5,9,9,3,"#ffffff");
  a.POLY([[10,9],[9,2],[13,8]],"#cfeaff");a.POLY([[14,8],[15,0],[17,8]],"#eaf8ff",{sym:false});
  a.R(8,14,16,1,"#5a80b0");a.R(6,19,20,1,"#5a80b0");a.R(14,9,1,14,"#5a80b0",{sym:false});
  a.E(15.5,25,4,4,"#6a8ab0");a.P(13,25,"#8af0ff");a.P(12,25,"#10183c");a.R(14,28,4,1,"#3a4a70",{sym:false});a.P(4,5,"#fff");a.P(27,3,"#fff")}}
 ],
journal:[
 {name:"Scarab Colossus",f(a){
  [[9,14,2,10],[9,19,1,20],[10,24,3,29]].forEach(([x,y,tx,ty])=>{a.LN(x,y,tx,ty,"#b8841e",2);a.P(tx,ty,"#f6c850")});
  a.E(15.5,19,10,11,"#2f64a8");a.R(15,9,2,22,"#f6c850",{sym:false});
  a.E(15.5,9,6,4,"#1c3e72");a.POLY([[11,7],[8,1],[13,6]],"#f6c850");a.POLY([[15,6],[16,0],[17,6]],"#f6c850",{sym:false});
  a.P(13,9,"#8af0ff");a.P(12,9,"#8af0ff");a.E(11,16,2,3,"#5a90d8");a.E(10,22,3,2,"#1c3e72");
  a.LN(8,27,12,29,"#b8841e",1);a.P(15,3,"#e0484f")}},
 {name:"Jackal Priest",f(a){
  a.POLY([[10,8],[8,0],[13,6]],"#2a2a3a");a.P(9,3,"#f6c850");
  a.E(15.5,23,9,9,"#e8dcc0");a.R(11,18,10,1,"#b8a888");a.R(10,24,12,1,"#b8a888");
  a.E(15.5,9,6,5,"#2a2a3a");a.E(15.5,13,3,3,"#3a3a4a");a.P(15,15,"#10081a");a.P(16,15,"#10081a");
  a.P(12,8,"#ffd23a");a.P(11,8,"#ffd23a");a.LN(10,11,12,12,"#10081a",1);
  a.E(15.5,17,8,2,"#f6c850");a.P(15,19,"#2f64a8");a.P(16,19,"#2f64a8");
  a.LN(27,3,27,30,"#c8984e",1,false);a.E(27,3,2,2,"#f6c850",{sym:false});a.P(27,3,"#8af0ff");a.P(4,28,"#f6c850")}},
 {name:"Cobra Queen",f(a){
  a.E(15.5,25,11,6,"#2a7a4a");a.R(9,22,14,1,"#f6c850");a.R(6,26,20,1,"#f6c850");
  a.E(15.5,17,5,7,"#2f8a52");
  a.E(15.5,10,10,8,"#2a7a4a");a.E(10,10,2,4,"#f6c850");a.E(15.5,12,5,6,"#3aa860");
  a.P(13,11,"#ffd23a");a.P(12,11,"#ffd23a");a.P(13,12,"#10081a");a.LN(13,16,12,19,"#fff",1);a.P(15,19,"#e0484f");a.P(14,20,"#e0484f");a.P(17,20,"#e0484f");
  a.R(10,2,12,2,"#f6c850");a.P(15,1,"#e0484f")}},
 {name:"Sun Idol",f(a){
  [[16,4,16,0],[22,6,26,2],[25,12,30,10],[25,19,30,22],[9,6,5,2]].forEach(([x,y,tx,ty])=>a.POLY([[x,y],[tx,ty],[tx+(ty>y?-1:1)*0+2,ty+2]],"#f6c850"));
  a.E(15.5,13,10,11,"#f6c850");a.R(9,5,14,2,"#fff0a8",{shade:false});
  a.E(11,12,3,2,"#1a1a3a",{shade:false});a.P(11,12,"#8af0ff");a.P(12,12,"#fff");
  a.R(13,15,6,2,"#c8984e");a.R(11,20,10,2,"#3a2410");for(let x=12;x<20;x+=2)a.P(x,20,"#fff0a8");
  a.E(4,25,3,3,"#d8a860");a.E(2,22,1,1,"#f6c850");a.P(15,6,"#e0484f");a.P(16,6,"#e0484f");a.E(15.5,29,4,2,"#8a5a20")}}
 ]};
const cache={};
/* colour variants: courses beyond the 4th reuse the pool with a hue shift (outline stays) */
const HUE=[0,140,250,50];
const shift=(c,deg)=>{if(!deg||c==="#0c0814")return c;let[r,g,b]=hx(c).map(v=>v/255);const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;if(!d)return c;
 const s=d/(1-Math.abs(2*l-1));let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h=((h*60+deg)%360+360)%360;
 const C=(1-Math.abs(2*l-1))*s,X=C*(1-Math.abs((h/60)%2-1)),m=l-C/2,q=h<60?[C,X,0]:h<120?[X,C,0]:h<180?[0,C,X]:h<240?[0,X,C]:h<300?[X,0,C]:[C,0,X];
 return"#"+q.map(v=>Math.round((v+m)*255).toString(16).padStart(2,"0")).join("")};
function grid(t,i){const d=D[t][i],a=canvas();d.f(a);const g=a.g,e=[];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!g[y][x]&&((y>0&&g[y-1][x])||(y<N-1&&g[y+1][x])||(x>0&&g[y][x-1])||(x<N-1&&g[y][x+1])))e.push([y,x]);
 e.forEach(([y,x])=>g[y][x]="#0c0814");return g}
function build(t,i,v){const g=grid(t,i),deg=HUE[v%4],by={};
 for(let y=0;y<N;y++)for(let x=0;x<N;){const c=g[y][x];if(!c){x++;continue}let w=1;while(x+w<N&&g[y][x+w]===c)w++;const k=shift(c,deg);(by[k]=by[k]||[]).push(`M${x} ${y}h${w}v1h-${w}z`);x+=w}
 return Object.entries(by).map(([c,p])=>`<path fill="${c}" d="${p.join("")}"/>`).join("")}
const th=t=>D[t]?t:"evergreen";
window.MINI={
 html:(t,i,w,h,v=0)=>{t=th(t);const k=t+i+"."+(v%4);cache[k]=cache[k]||build(t,i,v);return`<svg viewBox="0 0 ${N} ${N}" width="${w}" height="${h||w}" shape-rendering="crispEdges">${cache[k]}</svg>`},
 name:(t,i)=>D[th(t)][i].name,names:t=>D[th(t)].map(x=>x.name),
 /* deterministic per course slot: same slot -> same sprite forever; neighbouring slots always differ in sprite */
 assign:z=>({i:z%4,v:Math.floor(z/4)%4}),
 _grid:grid,_themes:()=>Object.keys(D),_N:N
};
})();
