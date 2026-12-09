/* Katori: read a backlit 7-segment kitchen-scale display from a photo, on the phone (no internet).
   Made for LCD scales such as Etekcity (dark segments on a bright backlit panel).
   readSeg7(canvasOrImage) -> {v, text, conf, box:{x,y,w,h} in source pixels, why} or {v:null, why} */
(function(){
const SEGS={ '1111110':0,'0110000':1,'1101101':2,'1111001':3,'0110011':4,'1011011':5,'1011111':6,'1110000':7,'1111111':8,'1111011':9,'0011111':6,'1110011':9,'0111110':0,'1111010':9,'1011110':6};
function toData(src,maxH){const w0=src.naturalWidth||src.width,h0=src.naturalHeight||src.height;const s=Math.min(1,maxH/Math.max(w0,h0));const c=document.createElement('canvas');c.width=Math.round(w0*s);c.height=Math.round(h0*s);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(src,0,0,c.width,c.height);return{d:x.getImageData(0,0,c.width,c.height),s,x,c}}
function otsu(vals){const H=new Array(256).fill(0);for(const v of vals)H[v|0]++;const n=vals.length;let sum=0;for(let i=0;i<256;i++)sum+=i*H[i];let sB=0,wB=0,best=0,t=128;for(let i=0;i<256;i++){wB+=H[i];if(!wB)continue;const wF=n-wB;if(!wF)break;sB+=i*H[i];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>best){best=v;t=i}}return t}
/* connected components on a mask (Uint8Array w*h) */
function comps(m,w,h,minPx){const lab=new Int32Array(w*h),out=[];let id=0;const st=[];
  for(let i=0;i<w*h;i++){if(!m[i]||lab[i])continue;id++;let n=0,x0=w,x1=0,y0=h,y1=0;st.push(i);lab[i]=id;
    while(st.length){const p=st.pop(),x=p%w,y=(p-x)/w;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      const nb=[p-1,p+1,p-w,p+w];if(x===0)nb[0]=-1;if(x===w-1)nb[1]=-1;for(const q of nb){if(q>=0&&q<w*h&&m[q]&&!lab[q]){lab[q]=id;st.push(q)}}}
    if(n>=minPx)out.push({id,n,x0,x1,y0,y1})}
  return{lab,out}}
/* 1. find the bright display panel */
function findPanel(d){const{width:w,height:h,data:a}=d;const m=new Uint8Array(w*h);
  /* panel = brightest, evenly lit area; use top 6% green-channel brightness among bluish/bright pixels */
  /* backlit LCD: strongly blue and, among blue pixels, the brightest in green (glow and blue light spill are darker green) */
  const G=new Float32Array(w*h);const gs=[];for(let i=0;i<w*h;i++){const r=a[i*4],g=a[i*4+1],b=a[i*4+2];if(b>170&&b-r>90&&b>g+20){G[i]=g;gs.push(g)}else G[i]=-1}
  if(gs.length<w*h*0.001)return null;gs.sort((x,y)=>x-y);const thr=Math.max(85,gs[Math.floor(gs.length*0.55)]);
  for(let i=0;i<w*h;i++)m[i]=G[i]>=thr?1:0;
  /* close small gaps (the digits) so the panel is one blob */
  const m2=new Uint8Array(w*h);const rr=3;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(m[y*w+x]){for(let dy=-rr;dy<=rr;dy++)for(let dx=-rr;dx<=rr;dx++){const X=x+dx,Y=y+dy;if(X>=0&&X<w&&Y>=0&&Y<h)m2[Y*w+X]=1}}}
  m.set(m2);
  const{out}=comps(m,w,h,Math.max(30,w*h*0.002));
  /* grow each blob sideways/up/down while the panel continues a little dimmer (glare, uneven backlight) */
  const ok=(x,y)=>G[y*w+x]>=thr*0.72;
  const grow=c=>{const fr=(x0,x1,y0,y1)=>{let n=0,k=0;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){n++;if(ok(x,y))k++}return n?k/n:0};
    const ya=c.y0+Math.round((c.y1-c.y0)*0.15),yb=c.y1-Math.round((c.y1-c.y0)*0.15),xa=c.x0+Math.round((c.x1-c.x0)*0.1),xb=c.x1-Math.round((c.x1-c.x0)*0.1);
    while(c.x1<w-1&&fr(c.x1+1,c.x1+1,ya,yb)>0.5)c.x1++;while(c.x0>0&&fr(c.x0-1,c.x0-1,ya,yb)>0.5)c.x0--;
    while(c.y1<h-1&&fr(xa,xb,c.y1+1,c.y1+1)>0.5)c.y1++;while(c.y0>0&&fr(xa,xb,c.y0-1,c.y0-1)>0.5)c.y0--};
  out.forEach(grow);
  const C=[];for(const c of out){const bw=c.x1-c.x0+1,bh=c.y1-c.y0+1,fill=c.n/(bw*bh),ar=bw/bh;if(ar<1.2||ar>5)continue;c.sc=c.n*fill*fill;C.push(c)}
  return C.sort((a,b)=>b.sc-a.sc).slice(0,4)}
function read(src){
  const{d,s}=toData(src,900);const PS=findPanel(d);if(!PS||!PS.length)return{v:null,why:'no bright display found'};
  let best=null;const dbg=window.__seg7dbg;const all=[];
  for(const P of PS){if(dbg)window.__seg7dbg={};let r;try{r=readPanel(src,d,s,P)}catch(e){r={v:null,why:'reader error: '+e.message}}all.push({r,dbg:window.__seg7dbg});
    const q=r.v==null?-1:r.conf*10+Math.min(r.text.replace('.','').length,4);r.q=q;if(!best||q>best.q)best=r}
  if(dbg){window.__seg7dbg=all}
  return best}
function readPanel(src,d,s,P){const w=d.width,h=d.height;
  /* 2. crop panel, upscale a bit, use the green channel (segments are darker there) */
  const px=Math.round((P.x1-P.x0)*0.02),py=Math.round((P.y1-P.y0)*0.03);const X0=Math.max(0,P.x0-px),X1=Math.min(w-1,P.x1+px),Y0=Math.max(0,P.y0-py),Y1=Math.min(h-1,P.y1+py);
  const fw=src.naturalWidth||src.width,fh=src.naturalHeight||src.height;const S2=Math.min(fw/w,4);
  const cw=Math.round((X1-X0)*S2),chh=Math.round((Y1-Y0)*S2);const c=document.createElement('canvas');c.width=Math.min(cw,700);c.height=Math.round(chh*c.width/cw);
  const k=c.width/(X1-X0),cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(src,X0/s,Y0/s,(X1-X0)/s,(Y1-Y0)/s,0,0,c.width,c.height);
  const D=cx.getImageData(0,0,c.width,c.height),W=c.width,H=c.height,b=D.data;if(window.__seg7dbg)window.__seg7dbg.crop=c.toDataURL();
  const L=new Float32Array(W*H);for(let i=0;i<W*H;i++)L[i]=b[i*4+1]*0.7+b[i*4]*0.3;
  /* local background: big box blur, segments = clearly darker than surroundings */
  const R=Math.max(6,Math.round(H*0.12));const I=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let row=0;for(let x=0;x<W;x++){row+=L[y*W+x];I[(y+1)*(W+1)+x+1]=I[y*(W+1)+x+1]+row}}
  const diff=new Float32Array(W*H);const dv=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++){const xa=Math.max(0,x-R),xb=Math.min(W,x+R+1),ya=Math.max(0,y-R),yb=Math.min(H,y+R+1);const m=(I[yb*(W+1)+xb]-I[ya*(W+1)+xb]-I[yb*(W+1)+xa]+I[ya*(W+1)+xa])/((xb-xa)*(yb-ya));const v=Math.max(0,m-L[y*W+x]);diff[y*W+x]=v;dv.push(Math.min(255,v*3))}
  const ds=Float32Array.from(diff).sort();const t=Math.max(4,Math.min(otsu(dv)/3,ds[Math.floor(ds.length*0.8)]));const M=new Uint8Array(W*H);for(let i=0;i<W*H;i++)M[i]=diff[i]>t?1:0;
  /* drop anything touching the crop edge (bezel, bowl rim) */
  {const{lab,out:bo}=comps(M,W,H,1);const kill=new Set(bo.filter(o=>o.x0<=1||o.y0<=1||o.x1>=W-2||o.y1>=H-2||(o.x1-o.x0+1)>W*0.5).map(o=>o.id));for(let i=0;i<W*H;i++)if(M[i]&&kill.has(lab[i]))M[i]=0}
  /* 3. straighten the italic digits: pick the shear that makes columns sharpest */
  let bestSh=0,bestV=-1;for(let sh=-0.05;sh<=0.35;sh+=0.025){const col=new Float32Array(W+H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(M[y*W+x]){const xx=Math.round(x+sh*(y-H/2)+H*0.2);if(xx>=0&&xx<col.length)col[xx]++}let v=0;for(const q of col)v+=q*q;if(v>bestV){bestV=v;bestSh=sh}}
  const W2=W+Math.ceil(H*0.4),N=new Uint8Array(W2*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(M[y*W+x]){const xx=Math.round(x+bestSh*(y-H/2)+H*0.2);if(xx>=0&&xx<W2)N[y*W2+xx]=1}
  if(window.__seg7dbg){const q=document.createElement('canvas');q.width=W2;q.height=H;const qx=q.getContext('2d');const id=qx.createImageData(W2,H);for(let i=0;i<W2*H;i++){const v=N[i]?0:255;id.data[i*4]=id.data[i*4+1]=id.data[i*4+2]=v;id.data[i*4+3]=255}qx.putImageData(id,0,0);window.__seg7dbg.mask=q.toDataURL()}
  /* 4. segments are separate blobs */
  const{out}=comps(N,W2,H,Math.max(6,H*H*0.0008));
  let segs=out.filter(o=>{const bw=o.x1-o.x0+1,bh=o.y1-o.y0+1;return bh<H*0.9&&bw<H*0.7});
  /* typical vertical stroke height = median of thin tall blobs */
  const vert=segs.filter(o=>(o.y1-o.y0+1)>(o.x1-o.x0+1)*2.2&&(o.y1-o.y0+1)>H*0.12).map(o=>o.y1-o.y0+1).sort((a,b)=>a-b);
  if(!vert.length)return{v:null,why:'no digits found on the display'};
  const vh=vert[Math.floor(vert.length/2)];
  segs=segs.filter(o=>(o.y1-o.y0+1)<vh*1.45);/* drop long lines (panel edge, bowl rim) */
  const tall=segs.filter(o=>(o.y1-o.y0+1)>vh*0.7);
  /* digit row: the band holding the tall strokes */
  const ys=tall.map(o=>(o.y0+o.y1)/2).sort((a,b)=>a-b);const ym=ys[Math.floor(ys.length/2)];
  const row=tall.filter(o=>Math.abs((o.y0+o.y1)/2-ym)<vh*1.3);
  const dy0=Math.min(...row.map(o=>o.y0)),dy1=Math.max(...row.map(o=>o.y1)),DH=dy1-dy0+1;
  const inRow=o=>o.y0>=dy0-DH*0.1&&o.y1<=dy1+DH*0.1;
  /* decimal point: small square blob at the bottom */
  const dots=segs.filter(o=>{const bw=o.x1-o.x0+1,bh=o.y1-o.y0+1;return inRow(o)&&bw<DH*0.14&&bh<DH*0.14&&bw>DH*0.025&&bh>DH*0.025&&o.y0>dy0+DH*0.78&&bw/bh<2.2&&bh/bw<2.2});
  let parts=segs.filter(o=>inRow(o)&&!dots.includes(o)&&Math.max(o.x1-o.x0+1,o.y1-o.y0+1)>DH*0.16);
  /* group into digits by x overlap */
  parts.sort((a,b)=>a.x0-b.x0);const groups=[];for(const o of parts){const g=groups[groups.length-1];if(g&&o.x0<=g.x1+DH*0.04){g.x1=Math.max(g.x1,o.x1);g.y0=Math.min(g.y0,o.y0);g.y1=Math.max(g.y1,o.y1);g.m.push(o)}else groups.push({x0:o.x0,x1:o.x1,y0:o.y0,y1:o.y1,m:[o]})}
  /* a 0 or 7 can fall apart into two narrow halves: join halves that sit closer than one digit pitch */
  for(let i=0;i<groups.length-1;i++){const a=groups[i],b=groups[i+1];const na=a.x1-a.x0+1<DH*0.17,nb=b.x1-b.x0+1<DH*0.17;if(na&&nb&&b.x1-a.x1<DH*0.36&&a.y1-a.y0+1>DH*0.6&&b.y1-b.y0+1>DH*0.6){a.x1=b.x1;a.y0=Math.min(a.y0,b.y0);a.y1=Math.max(a.y1,b.y1);a.m.push(...b.m);groups.splice(i+1,1);i--}}
  const full=groups.filter(g=>g.y1-g.y0+1>=DH*0.7);
  if(!full.length)return{v:null,why:'no digits found on the display'};
  const gws=full.map(g=>g.x1-g.x0+1).sort((a,b)=>b-a);const DW=gws[0];
  if(window.__seg7dbg){window.__seg7dbg.groups=groups.map(g=>[g.x0,g.x1,g.y0,g.y1]);window.__seg7dbg.DH=[dy0,dy1,DW,vh]}
  const digs=[];
  for(const g of full){const gw=g.x1-g.x0+1;
    if(gw<DW*0.5&&gw<DH*0.3){g.xr=g.x1;digs.push({d:1,g,conf:0.9,bits:'0110000'});continue}
    const px=(x,y)=>x>=0&&x<W2&&y>=0&&y<H&&N[y*W2+x];
    let xr=g.x0;for(let y=Math.round(dy0+DH*.15);y<=Math.round(dy0+DH*.85);y++)for(let x=g.x1;x>xr;x--)if(px(x,y)){xr=x;break}
    g.xr=xr;const x0=(xr-g.x0+1)<DW*0.8?xr-DW+1:g.x0,zw=xr-x0+1;
    /* horizontal stroke: share of columns (middle of digit) with ink in a band */
    const hz=(fy0,fy1)=>{let n=0,c=0;const ya=Math.round(dy0+fy0*DH),yb=Math.round(dy0+fy1*DH);for(let x=Math.round(x0+zw*.3);x<=Math.round(x0+zw*.7);x++){n++;for(let y=ya;y<=yb;y++)if(px(x,y)){c++;break}}return n?c/n:0};
    /* vertical stroke: share of rows with ink in a side band */
    const vt=(fx0,fx1,fy0,fy1)=>{let n=0,c=0;const xa=Math.round(x0+fx0*zw),xb=Math.round(x0+fx1*zw);for(let y=Math.round(dy0+fy0*DH);y<=Math.round(dy0+fy1*DH);y++){n++;for(let x=xa;x<=xb;x++)if(px(x,y)){c++;break}}return n?c/n:0};
    const z=[hz(-.03,.2),vt(.62,1.05,.15,.4),vt(.62,1.05,.6,.85),hz(.78,1.04),vt(-.05,.38,.6,.85),vt(-.05,.38,.15,.4),hz(.4,.6)];
    const bits=z.map(v=>v>0.45?'1':'0').join('');let dval=SEGS[bits],conf=1;
    if(dval==null){let bd=9;for(const k in SEGS){let e=0;for(let i=0;i<7;i++)if(k[i]!==bits[i])e+=k[i]==='1'?0.8:1.2;if(e<bd){bd=e;dval=SEGS[k]}}conf=bd<1?0.5:0.2}
    digs.push({d:dval,g,conf,bits})}
  /* drop strays far to the left (panel edge read as a 1) */
  if(digs.length>2){const xs=digs.map(q=>q.g.xr);const gaps=xs.slice(1).map((x,i)=>x-xs[i]).sort((a,b)=>a-b);const pitch=gaps[Math.floor(gaps.length/2)];while(digs.length>1&&digs[1].g.xr-digs[0].g.xr>pitch*1.6)digs.shift()}
  let dot=-1,dbest=0;const pxN=(x,y)=>x>=0&&x<W2&&y>=0&&y<H&&N[y*W2+x];
  for(let k=0;k<digs.length-1;k++){const g=digs[k].g,nx=digs[k+1].g;let c=0;const xa=g.xr+2,xb=Math.min(nx.x0+Math.round(DW*0.15),g.xr+Math.round(DW*0.45));const yt=Math.round(dy1-DH*0.12);
    for(let x=xa;x<=xb;x++){let up=0;for(let y=Math.round(dy0+DH*0.45);y<yt;y++)if(pxN(x,y)){up=1;break}if(up)continue;for(let y=yt;y<=Math.round(dy1+DH*0.03);y++)if(pxN(x,y))c++}
    for(const o of dots){const oc=(o.x0+o.x1)/2;if(oc>g.xr&&oc<nx.x0+DW*0.2)c+=o.n}
    if(c>DH*DH*0.0025&&c>dbest){dbest=c;dot=k+1}}
  if(window.__seg7dbg)window.__seg7dbg.dots=segs.filter(o=>o.y0>dy0+DH*0.7).map(o=>[o.x0,o.x1,o.y0,o.y1,o.n]);
  const raw=digs.map(q=>q.d).join('');let txt=raw;if(dot>0)txt=raw.slice(0,dot)+'.'+raw.slice(dot);
  /* scales like Etekcity show 0.1 g under 1 kg: with no dot seen, offer both readings */
  const alts=[];if(dot<0&&raw.length>=2&&raw.length<=4){const d1=parseFloat(raw)/10;if(raw.length===4){alts.push(parseFloat(raw))}txt=raw.slice(0,-1)+'.'+raw.slice(-1);if(raw.length===4&&d1>=1000)txt=raw}
  const v=parseFloat(txt);const conf=Math.min(...digs.map(q=>q.conf));
  const k2=1/s;const bx={x:X0*k2,y:Y0*k2,w:(X1-X0)*k2,h:(Y1-Y0)*k2};
  return{v:isFinite(v)?v:null,text:txt,raw,dot,alts,conf,box:bx,why:conf<1?'some digits unclear':'',shear:bestSh,bits:digs.map(q=>q.bits).join(' ')}}
window.readSeg7=function(src){try{return read(src)}catch(e){return{v:null,why:'reader error: '+e.message}}};
})();
