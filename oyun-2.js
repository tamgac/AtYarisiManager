/* ===== TEMA 2: hipodrom manzarası (bir kez çizilir, arka plan ve başlık bandında kullanılır) ===== */
(function(){
"use strict";
const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;if(f<0){r*=1+f;g*=1+f;b*=1+f}else{r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f}return"rgb("+(r|0)+","+(g|0)+","+(b|0)+")"}
const COATS={doru:{body:"#7b4a27",points:"#1c1410",mane:"#17110d"},koyu:{body:"#4b2f1d",points:"#15100c",mane:"#120d0a"},al:{body:"#a9632f",points:null,mane:"#8a4d22"},kir:{body:"#bcb9b2",points:"#77736e",mane:"#8d8a85"},yagiz:{body:"#28211e",points:null,mane:"#141110"}};
function legIK(px,py,tx,ty,L1,L2,bend){
  const dx=tx-px,dy=ty-py;let d=Math.hypot(dx,dy);
  let s=1;const mx=(L1+L2)*.995;if(d>mx)s=Math.min(1.16,d/mx);
  const l1=L1*s,l2=L2*s;d=Math.min(d,(l1+l2)*.999);
  const a=Math.atan2(dy,dx),A=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),ja=a+bend*A;
  return{jx:px+Math.cos(ja)*l1,jy:py+Math.sin(ja)*l1,fx:px+Math.cos(a)*d,fy:py+Math.sin(a)*d};
}
function limb(c,ax,ay,bx,by,wa,wb,col){
  const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy)||1e-6,nx=-dy/l,ny=dx/l;
  c.fillStyle=col;c.beginPath();
  c.moveTo(ax+nx*wa/2,ay+ny*wa/2);c.lineTo(bx+nx*wb/2,by+ny*wb/2);c.lineTo(bx-nx*wb/2,by-ny*wb/2);c.lineTo(ax-nx*wa/2,ay-ny*wa/2);c.closePath();c.fill();
  c.beginPath();c.arc(ax,ay,wa/2,0,TAU);c.fill();c.beginPath();c.arc(bx,by,wb/2,0,TAU);c.fill();
}
const DUTY=.18;
const LEGS=[{hind:1,st:0,far:1},{hind:0,st:.36,far:1},{hind:1,st:.09,far:0},{hind:0,st:.47,far:0}];
function footPath(ph,st,xF,xB,lift){
  let p=(ph-st)%1;if(p<0)p+=1;
  if(p<DUTY){return{x:lerp(xF,xB,p/DUTY),y:0};}
  const s=(p-DUTY)/(1-DUTY),e=s<.5?2*s*s:1-Math.pow(-2*s+2,2)/2;
  return{x:lerp(xB,xF,e),y:lift*Math.sin(Math.PI*Math.pow(s,.8))};
}
function drawHorse(c,f,ph,o){
  const C=COATS[f.coat],st=o.stand||0,dr=o.drive||0,g=1-st;
  const pitch=.05*Math.cos(TAU*(ph-.12))*g,bob=.055*Math.cos(TAU*(ph-.82))*g;
  const cp=Math.cos(pitch),sp=Math.sin(pitch);
  const B=(x,y)=>{const dy=y-1.15;return[x*cp-dy*sp,1.15+x*sp+dy*cp+bob]};
  const body=C.body,farC=shade(body,-.3),pts=C.points||shade(body,-.12),farP=C.points?shade(C.points,-.25):shade(body,-.4);
  /* bacak iskeleti */
  const legs=LEGS.map((l,k)=>{
    const bx=l.hind?-.55:.48,by=l.hind?1.24:1.30,L1=l.hind?.66:.74,L2=l.hind?.58:.44;
    const fp=footPath(ph,l.st,l.hind?.55:.62,l.hind?-.60:-.50,l.hind?.36:.55);
    const sx=(l.hind?-.04:.02)+(l.far?.07:-.05);
    const x=lerp(fp.x,sx,st),y=lerp(fp.y,0,st),n=clamp(x/.6,-1,1);
    const pv=B(bx+(l.hind?.08:.10)*n*g,by),off=l.far?.07:0;
    const lf=clamp(y/.25,0,1);
    const ik=legIK(pv[0]+off,pv[1],bx+x-.06*(1-lf)+off,y+.13,L1,L2,l.hind?-1:1);
    const ca=Math.atan2(ik.fy-ik.jy,ik.fx-ik.jx),pa=lerp(-1.14,ca-.9,lf);
    return{l,k,pv,off,ik,hx:ik.fx+Math.cos(pa)*.135,hy:ik.fy+Math.sin(pa)*.135,pa};});
  const drawLeg=L=>{const l=L.l,ik=L.ik,far=l.far,sock=f.sock.includes(L.k);
    limb(c,L.pv[0]+L.off,L.pv[1]-.06,ik.jx,ik.jy,l.hind?.40:.28,.125,far?farC:body);
    limb(c,ik.jx,ik.jy,ik.fx,ik.fy,.115,.095,far?farP:pts);
    limb(c,ik.fx,ik.fy,L.hx,L.hy,.095,.10,sock?(far?'#b9b4aa':'#ece7dc'):(far?farP:pts));
    limb(c,L.hx,L.hy,L.hx+Math.cos(L.pa)*.05,L.hy+Math.sin(L.pa)*.055,.115,.13,'#15110e');};
  legs.filter(L=>L.l.far).forEach(drawLeg);
  /* kuyruk */
  const tb=B(-.90,1.46),tw=Math.sin(TAU*ph+1)*.07*g;
  c.lineCap='round';c.strokeStyle=C.mane;
  [[.15,.42],[.10,.66],[.055,.86]].forEach(([w,len],q)=>{c.lineWidth=w;c.beginPath();c.moveTo(tb[0],tb[1]);
    c.bezierCurveTo(tb[0]-.32*len*g-.08*st,tb[1]+.03*g-.2*st*len,tb[0]-.68*len*g-.12*st,tb[1]-.04*g+tw*.6-.6*st*len,tb[0]-len*g-.14*st,tb[1]-.3*len*g+tw*1.5-st*len*.95);c.stroke();});
  /* gövde */
  const gr=c.createLinearGradient(0,1.72,0,.78);gr.addColorStop(0,shade(body,.13));gr.addColorStop(.5,body);gr.addColorStop(1,shade(body,-.3));
  const path=pp=>{c.beginPath();const a=B(pp[0],pp[1]);c.moveTo(a[0],a[1]);for(let i=2;i<pp.length;i+=4){const q=B(pp[i],pp[i+1]),e=B(pp[i+2],pp[i+3]);c.quadraticCurveTo(q[0],q[1],e[0],e[1]);}c.closePath();};
  path([.50,1.63, .04,1.50,-.44,1.60, -.76,1.69,-.93,1.42, -1.0,1.20,-.82,1.02, -.64,.93,-.42,.98, -.08,.83,.34,.84, .66,.84,.79,1.08, .90,1.30,.78,1.52, .66,1.67,.50,1.63]);
  c.fillStyle=gr;c.fill();
  /* boyun ve baş */
  const na=lerp(.64-.10*dr+.10*Math.cos(TAU*(ph-.1)),1.0,st);
  const n0=B(.64,1.46),nb=na+pitch,ux=Math.cos(nb),uy=Math.sin(nb),vx=-uy,vy=ux;
  const pc=[n0[0]+ux*.80,n0[1]+uy*.80];
  const tB=B(.36,1.67),bB=B(.80,1.13),tP=[pc[0]+vx*.14,pc[1]+vy*.14],bP=[pc[0]-vx*.19,pc[1]-vy*.19];
  c.beginPath();c.moveTo(tB[0],tB[1]);
  c.quadraticCurveTo((tB[0]+tP[0])/2+vx*.10,(tB[1]+tP[1])/2+vy*.10,tP[0],tP[1]);
  c.lineTo(bP[0],bP[1]);
  c.quadraticCurveTo((bB[0]+bP[0])/2+vx*.06,(bB[1]+bP[1])/2+vy*.06,bB[0],bB[1]);
  c.closePath();c.fillStyle=gr;c.fill();
  const ha=nb-lerp(1.12,1.5,st),hx=Math.cos(ha),hy=Math.sin(ha),kx=-hy,ky=hx;
  const HP=(u,v)=>[pc[0]+hx*u+kx*v,pc[1]+hy*u+ky*v];
  const hp=[[-.04,.13],[.30,.115],[.56,.07],[.635,0],[.59,-.08],[.38,-.09],[.14,-.18],[-.08,-.13]].map(p=>HP(p[0],p[1]));
  c.beginPath();c.moveTo(hp[0][0],hp[0][1]);
  for(let i=1;i<=hp.length;i++){const a=hp[i%hp.length],b=hp[(i+1)%hp.length];c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}
  c.closePath();c.fillStyle=shade(body,-.04);c.fill();
  if(f.blaze){const a=HP(.14,.105),b=HP(.56,.055);c.strokeStyle='#efeae0';c.lineWidth=.035;c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();}
  let e1=HP(-.02,.11),e2=HP(-.13,.27),e3=HP(.06,.14);c.fillStyle=shade(body,-.15);c.beginPath();c.moveTo(e1[0],e1[1]);c.lineTo(e2[0],e2[1]);c.lineTo(e3[0],e3[1]);c.closePath();c.fill();
  e1=HP(.17,.045);c.fillStyle='#0c0a09';c.beginPath();c.arc(e1[0],e1[1],.024,0,TAU);c.fill();
  e1=HP(.58,-.005);c.fillStyle=shade(body,-.45);c.beginPath();c.arc(e1[0],e1[1],.02,0,TAU);c.fill();
  /* yular */
  c.strokeStyle='#2a1c12';c.lineWidth=.022;c.beginPath();
  let q1=HP(.44,.09),q2=HP(.44,-.09);c.moveTo(q1[0],q1[1]);c.lineTo(q2[0],q2[1]);
  q1=HP(.02,.08);const bit=HP(.50,-.055);c.moveTo(q1[0],q1[1]);c.lineTo(bit[0],bit[1]);c.stroke();
  /* yele */
  c.strokeStyle=C.mane;c.lineWidth=.07;c.beginPath();c.moveTo(tB[0]+ux*.08,tB[1]+uy*.08);
  c.quadraticCurveTo((tB[0]+tP[0])/2+vx*.12,(tB[1]+tP[1])/2+vy*.12,tP[0],tP[1]);c.stroke();
  c.lineWidth=.045;for(let i=0;i<6;i++){const t=.12+i*.15,bx2=lerp(tB[0],tP[0],t),by2=lerp(tB[1],tP[1],t),bl=Math.sin(Math.PI*t)*.10,fl=Math.sin(TAU*ph+i*1.3)*.02*g;
    const mx=bx2+vx*(bl+.01),my=by2+vy*(bl+.01);c.beginPath();c.moveTo(mx,my);c.lineTo(mx-ux*.13*g+vx*(.035+fl)-st*.02,my-uy*.13*g+vy*(.035+fl)-st*.10);c.stroke();}
  {const fk=HP(.05,.13),fe=HP(.16,.17);c.lineWidth=.05;c.beginPath();c.moveTo(fk[0],fk[1]);c.lineTo(fe[0]-ux*.08*g,fe[1]-uy*.02);c.stroke();}
  /* eyer örtüsü ve numara */
  const s1=B(.40,1.58),s2=B(-.16,1.56),s3=B(-.18,1.18),s4=B(.38,1.14);
  c.fillStyle=o.mine?'#f6e7a8':'#f5f3ee';c.beginPath();c.moveTo(s1[0],s1[1]);c.lineTo(s2[0],s2[1]);c.lineTo(s3[0],s3[1]);c.lineTo(s4[0],s4[1]);c.closePath();c.fill();
  c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=.015;c.stroke();
  const nc=B(.11,1.36);c.save();c.translate(nc[0],nc[1]);c.rotate(pitch);c.scale(.01,-.01);c.fillStyle='#14110f';c.font='700 '+(f.no>9?25:30)+'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(String(f.no),0,1);c.restore();
  const g1=B(.28,1.14),g2=B(.31,.86);c.strokeStyle='#241a12';c.lineWidth=.05;c.beginPath();c.moveTo(g1[0],g1[1]);c.lineTo(g2[0],g2[1]);c.stroke();
  /* jokey */
  const jp=Math.sin(TAU*(ph-.1)),up=st*.16;
  const F=B(.25,1.41),K=B(.47,1.79+up*.3),Hp=B(-.07-.02*jp*g,1.92+.02*jp*g),Sh=B(.46+.05*dr*jp-.14*st,2.07-.03*dr+up),
        Hd=[Sh[0]+.20-.05*st,Sh[1]+.10+.02*st],Ha=[n0[0]+ux*(.36+.04*dr*jp)+vx*.17,n0[1]+uy*(.36+.04*dr*jp)+vy*.17];
  const st0=B(.14,1.57);c.strokeStyle='#1b1410';c.lineWidth=.02;c.beginPath();c.moveTo(st0[0],st0[1]);c.lineTo(F[0],F[1]);c.stroke();
  /* dizginler */
  c.strokeStyle='#2a1c12';c.lineWidth=.018;c.beginPath();c.moveTo(bit[0],bit[1]);c.lineTo(Ha[0],Ha[1]);c.stroke();
  limb(c,Hp[0],Hp[1],K[0],K[1],.19,.13,'#f2f0ea');
  limb(c,K[0],K[1],F[0],F[1],.115,.085,'#16130f');
  limb(c,F[0]-.02,F[1]-.03,F[0]+.13,F[1]-.045,.075,.06,'#16130f');
  const [sb,sl,scp,pat]=f.silk;
  limb(c,Hp[0],Hp[1],Sh[0],Sh[1],.28,.27,sb);
  if(pat===1)limb(c,lerp(Hp[0],Sh[0],.38),lerp(Hp[1],Sh[1],.38),lerp(Hp[0],Sh[0],.66),lerp(Hp[1],Sh[1],.66),.285,.28,sl);
  if(pat===2)for(const t of[.2,.52,.84])limb(c,lerp(Hp[0],Sh[0],t-.07),lerp(Hp[1],Sh[1],t-.07),lerp(Hp[0],Sh[0],t+.07),lerp(Hp[1],Sh[1],t+.07),.285,.28,sl);
  const ae=legIK(Sh[0],Sh[1]-.04,Ha[0],Ha[1],.32,.30,-1);
  limb(c,Sh[0],Sh[1]-.04,ae.jx,ae.jy,.12,.10,sl);limb(c,ae.jx,ae.jy,ae.fx,ae.fy,.10,.08,sl);
  c.fillStyle='#e3b48d';c.beginPath();c.arc(ae.fx,ae.fy,.045,0,TAU);c.fill();
  c.strokeStyle='#1b1410';c.lineWidth=.016;c.beginPath();c.moveTo(ae.fx,ae.fy);c.lineTo(ae.fx-.42,ae.fy+.16-.06*jp*dr);c.stroke();
  c.fillStyle='#e3b48d';c.beginPath();c.arc(Hd[0],Hd[1],.105,0,TAU);c.fill();
  c.fillStyle=scp;c.beginPath();c.arc(Hd[0],Hd[1]+.012,.122,-.25,Math.PI+.35);c.closePath();c.fill();
  limb(c,Hd[0]+.07,Hd[1]+.03,Hd[0]+.2,Hd[1]-.005,.04,.025,scp);
  c.strokeStyle='#101216';c.lineWidth=.04;c.beginPath();c.moveTo(Hd[0]+.035,Hd[1]-.01);c.lineTo(Hd[0]+.105,Hd[1]-.03);c.stroke();
  /* yakın bacaklar */
  legs.filter(L=>!L.l.far).forEach(drawLeg);
}


const hh=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
function paint(W,H){
  const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d"),hz=H*.56;
  let g=x.createLinearGradient(0,0,0,hz);g.addColorStop(0,"#141c44");g.addColorStop(.42,"#3b3f7c");g.addColorStop(.74,"#a9688c");g.addColorStop(.92,"#f0a877");g.addColorStop(1,"#fbd39a");
  x.fillStyle=g;x.fillRect(0,0,W,H);
  g=x.createRadialGradient(W*.74,hz,0,W*.74,hz,W*.42);g.addColorStop(0,"rgba(255,230,170,.85)");g.addColorStop(.25,"rgba(255,190,130,.35)");g.addColorStop(1,"rgba(255,190,130,0)");x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let i=0;i<16;i++){x.fillStyle="rgba(255,"+(170+hh(i)*50|0)+","+(150+hh(i+3)*40|0)+","+(.10+hh(i+7)*.14)+")";x.beginPath();x.ellipse(hh(i+1)*W,H*(.1+hh(i+2)*.36),W*(.08+hh(i+4)*.14),H*(.008+hh(i+5)*.014),0,0,TAU);x.fill();}
  for(let i=0;i<70;i++){x.fillStyle="rgba(255,255,255,"+(.15+hh(i*3)*.5)+")";x.fillRect(hh(i)*W,hh(i+50)*H*.3,1.4,1.4);}
  x.fillStyle="#2b2c58";x.beginPath();x.moveTo(0,hz);for(let k=0;k<=60;k++){const u=k/60;x.lineTo(u*W,hz-H*(.035+.022*Math.sin(u*7.3)+.012*Math.sin(u*19+1)));}x.lineTo(W,hz);x.fill();
  x.fillStyle="#232449";for(let i=0;i<46;i++){if(hh(i*2.1)<.35)continue;const bw=W*(.008+hh(i)*.014),bh=H*(.02+hh(i+9)*.06);x.fillRect(W*.6+i*W*.009,hz-bh,bw,bh);}
  /* tribün */
  const sx=W*.04,sw=W*.5,sb=hz+H*.035,st=hz-H*.2;
  x.fillStyle="#171d3c";x.beginPath();x.moveTo(sx,sb);x.lineTo(sx,st+H*.03);x.lineTo(sx+sw,st+H*.05);x.lineTo(sx+sw,sb);x.fill();
  x.fillStyle="#232b55";x.beginPath();x.moveTo(sx-W*.012,st);x.lineTo(sx+sw+W*.02,st+H*.03);x.lineTo(sx+sw+W*.02,st+H*.045);x.lineTo(sx-W*.012,st+H*.018);x.fill();
  for(let r=0;r<6;r++)for(let k=0;k<64;k++){if(hh(r*31+k)<.3)continue;const wx=sx+W*.006+k*(sw-W*.012)/64,wy=st+H*.062+r*H*.024+(k/64)*H*.018;x.fillStyle="rgba(255,"+(205+hh(k+r)*40|0)+",140,"+(.45+hh(k*7+r)*.5)+")";x.fillRect(wx,wy,(sw/64)*.62,H*.011);}
  for(let k=0;k<4;k++){const fx=sx+sw*(.08+k*.27);x.strokeStyle="#0f1430";x.lineWidth=2;x.beginPath();x.moveTo(fx,st+k*H*.008);x.lineTo(fx,st-H*.05);x.stroke();x.fillStyle=["#c9363c","#e2bd58","#f4f1e8","#c9363c"][k];x.beginPath();x.moveTo(fx,st-H*.05);x.lineTo(fx+W*.016,st-H*.042);x.lineTo(fx,st-H*.034);x.fill();}
  /* ışık direkleri */
  for(const fxr of[.02,.3,.58,.9]){const fx=W*fxr,ty=hz-H*.34;x.strokeStyle="#10142c";x.lineWidth=3;x.beginPath();x.moveTo(fx,hz+H*.03);x.lineTo(fx,ty);x.stroke();x.fillStyle="#10142c";x.fillRect(fx-W*.012,ty-H*.012,W*.024,H*.016);
    g=x.createRadialGradient(fx,ty,0,fx,ty,H*.2);g.addColorStop(0,"rgba(255,248,220,.75)");g.addColorStop(.12,"rgba(255,240,200,.28)");g.addColorStop(1,"rgba(255,240,200,0)");x.fillStyle=g;x.fillRect(fx-H*.2,ty-H*.2,H*.4,H*.4);}
  for(let i=0;i<9;i++){const tx=W*(.6+i*.045+hh(i)*.02),th=H*(.07+hh(i+3)*.06);x.fillStyle="#141a36";x.beginPath();x.ellipse(tx,hz+H*.03-th*.6,th*.33,th*.62,0,0,TAU);x.fill();}
  /* pist */
  const ty0=hz+H*.035;g=x.createLinearGradient(0,ty0,0,H);g.addColorStop(0,"#2f7a48");g.addColorStop(.5,"#215c38");g.addColorStop(1,"#123a26");x.fillStyle=g;x.fillRect(0,ty0,W,H-ty0);
  x.fillStyle="rgba(255,255,255,.045)";for(let k=-6;k<14;k+=2){x.beginPath();x.moveTo(W*.5+(k-.5)*W*.05,ty0);x.lineTo(W*.5+(k+.5)*W*.05,ty0);x.lineTo(W*.5+(k+.5)*W*.2,H);x.lineTo(W*.5+(k-.5)*W*.2,H);x.fill();}
  g=x.createLinearGradient(0,ty0,0,ty0+H*.12);g.addColorStop(0,"rgba(255,200,140,.28)");g.addColorStop(1,"rgba(255,200,140,0)");x.fillStyle=g;x.fillRect(0,ty0,W,H*.12);
  const rail=(y,th,gap,ph)=>{x.strokeStyle="rgba(240,238,230,.9)";x.lineWidth=th;x.beginPath();x.moveTo(0,y);x.lineTo(W,y);x.stroke();x.lineWidth=th*.6;x.beginPath();for(let px=ph;px<W;px+=gap){x.moveTo(px,y);x.lineTo(px-gap*.07,y+th*7);}x.stroke();};
  rail(ty0+H*.012,H*.004,W*.022,4);
  /* atlar */
  const F=[["doru",["#1f4fa8","#f2c230","#f2c230",1],[1]],["kir",["#37a6de","#37a6de","#0f2a5c",0],[]],["al",["#d21f26","#f5f5f5","#d21f26",1],[2,3]],["koyu",["#7a3fb0","#f4f4ef","#7a3fb0",2],[3]],["yagiz",["#f08a1c","#22201e","#22201e",1],[0]],["doru",["#16a79a","#f4f4ef","#f4f4ef",0],[]],["al",["#2c9e3f","#f2c230","#2c9e3f",1],[1]]];
  const P=[[.30,.70,.78,.08],[.40,.715,.82,.55],[.47,.745,.9,.31],[.56,.72,.84,.9],[.61,.765,.96,.18],[.70,.74,.9,.66],[.79,.79,1.04,.43]];
  P.map((q,i)=>i).sort((a,b)=>P[a][1]-P[b][1]).forEach(i=>{const q=P[i],s=H*.105*q[2],px=W*q[0],py=H*q[1];
    x.fillStyle="rgba(0,0,0,.3)";x.beginPath();x.ellipse(px+s*.2,py+s*.03,s*1.2,s*.14,0,0,TAU);x.fill();
    x.save();x.translate(px,py);x.scale(s,-s);drawHorse(x,{coat:F[i][0],silk:F[i][1],sock:F[i][2],no:i+1,blaze:i===2},q[3],{stand:0,drive:.7,mine:i===2});x.restore();});
  rail(H*.9,H*.008,W*.045,20);
  g=x.createRadialGradient(W/2,H*.5,H*.35,W/2,H*.5,W*.75);g.addColorStop(0,"rgba(0,0,10,0)");g.addColorStop(1,"rgba(0,0,20,.5)");x.fillStyle=g;x.fillRect(0,0,W,H);
  return c;
}
function apply(){
  try{const small=Math.min(innerWidth,screen.width||9999)<760,c=paint(small?1100:1760,small?620:990);
    document.documentElement.style.setProperty("--pano",'url("'+c.toDataURL("image/jpeg",.84)+'")');}catch(e){}
}
function lum(h){h=String(h||"").replace("#","");if(h.length===3)h=h.replace(/./g,"$&$&");const n=parseInt(h,16);if(isNaN(n))return 0;
  const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255);}
/* ekürinin forma renkleri arayüze işlenir: başlık bandı, üst çizgi, seçili menü */
function silks(x,y){const r=document.documentElement.style,a=x||(G&&G.silk1)||"#c8102e",b=y||(G&&G.silk2)||"#ffffff";
  r.setProperty("--s1",a);r.setProperty("--s2",b);r.setProperty("--s1t",lum(a)>.42?"#12161d":"#ffffff");}
function hero(){
  try{const t=document.getElementById("hbTitle");if(!t||typeof G==="undefined"||!G)return;
    const b=document.getElementById("tab"+G.tab);
    t.textContent=b?DIL.asil(b).replace(/\(\d+\)/g,"").replace(/[^\p{L}\p{N}&\s]/gu,"").trim():"";
    const ob=(G.online&&typeof olBekleyenler==="function")?olBekleyenler():null;
    document.getElementById("hbSub").textContent=G.stable+", "+G.year+" sezonu, "+G.day+". gün"+(ob&&OL.mems.length>1?(ob.bekle.length?". Günü bitirmesi beklenen: "+ob.bekle.map(m=>m.id===OL.mid?"sen":m.stable).join(", "):". Herkes hazır"):"");silks();fotoGun();}catch(e){}
}
/* ===== Hipodrom fotoğrafları =====
   index.html'in yanındaki "foto" klasörüne aşağıdaki adlarla konan JPEG'ler kendiliğinden kullanılır (kod değişikliği gerekmez):
   veliefendi, ankara, izmir, adana, bursa, sanliurfa, elazig, kocaeli, antalya, diyarbakir  (örn. foto/ankara.jpg)
   Veliefendi için ayrıca: veliefendi-yaz (güneşli gün), veliefendi-kis (yağmurlu gün ve kış aylarında ana menü)
   Oyunda o gün koşu olan hipodromun fotoğrafı görünür; ana menüde eldeki fotoğraflardan biri açılır.
   Dosyası olmayan hipodromda gömülü Veliefendi fotoğrafı kalır. */
const FOTO_AD=["veliefendi","ankara","izmir","adana","bursa","sanliurfa","elazig","kocaeli","antalya","diyarbakir"],FOTO_EK=["veliefendi-yaz","veliefendi-kis"],FOTO_VAR={};
let fotoNow="?",fotoHazir=false;
/* ad: foto klasöründeki dosya adı; "" = gömülü havadan Veliefendi */
function fotoSet(ad){if(ad&&!FOTO_VAR[ad])ad="";if(ad===fotoNow)return;fotoNow=ad;const r=document.documentElement.style;
  if(ad)r.setProperty("--pano",'url("foto/'+ad+'.jpg")');else r.removeProperty("--pano");
  const c=document.getElementById("fotoCredit");if(c)c.style.visibility=ad?"hidden":"";}
/* Veliefendi: kış aylarında yağışlı ya da karlı günde kış fotoğrafı, kış dışı güneşli günde yaz fotoğrafı, arada havadan görünüm */
function fotoVeli(d){const hava=weatherOf(d),kis=tamYil()&&mevsimOf(d)===0;
  if(kis&&hava===2&&FOTO_VAR["veliefendi-kis"])return "veliefendi-kis";
  if(!kis&&hava===0&&FOTO_VAR["veliefendi-yaz"])return "veliefendi-yaz";
  return FOTO_VAR["veliefendi"]?"veliefendi":"";}
function fotoGun(){if(!fotoHazir)return;let ad=null;
  try{for(const t of ((G.program&&G.program.pair)||[])){if(t===0){ad=fotoVeli(G.day);break;}if(FOTO_VAR[FOTO_AD[t]]){ad=FOTO_AD[t];break;}}
    if(ad===null)ad=fotoVeli(G.day);}catch(e){ad="";}
  fotoSet(ad||"");}
/* ana menü gerçek takvime bakar: kış aylarında kış, yaz aylarında yaz fotoğrafı; diğer aylarda eldekilerden biri */
function fotoMenu(){if(!fotoHazir)return;const ay=new Date().getMonth()+1,mevsim=(ay===12||ay<=2)?"veliefendi-kis":(ay>=6&&ay<=8)?"veliefendi-yaz":"";
  if(mevsim&&FOTO_VAR[mevsim])return fotoSet(mevsim);
  const pool=[""].concat(FOTO_AD.concat(FOTO_EK).filter(a=>FOTO_VAR[a]&&a!=="veliefendi-kis"));fotoSet(pool[Date.now()%pool.length]);}
(function(){const hepsi=FOTO_AD.concat(FOTO_EK);let kalan=hepsi.length;const bitti=()=>{if(--kalan>0)return;fotoHazir=true;
    if(document.body.classList.contains("inGame"))fotoGun();else fotoMenu();};
  hepsi.forEach(a=>{const im=new Image();im.onload=()=>{if(im.naturalWidth>=600)FOTO_VAR[a]=1;bitti();};im.onerror=bitti;im.src="foto/"+a+".jpg";});})();
if(typeof kimCiz==="function"){const _kc=kimCiz;window.kimCiz=function(){const r=_kc.apply(this,arguments);try{if(!G||!document.getElementById("scrGame").classList.contains("active"))silks(PICK1,PICK2);}catch(e){}return r;};}
if(typeof showTab==="function"){const _st=showTab;window.showTab=function(n){const r=_st.apply(this,arguments);hero();return r;};}
/* ANA EKRANA EKLEME: sw.js çevrimdışı açılışı ve her açılışta güncel sürümü sağlar (yalnız http/https'te; dosyadan açınca devre dışı) */
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
  window.addEventListener("load",()=>{navigator.serviceWorker.register("./sw.js").catch(()=>{});});
}
/* telefonda, henüz ana ekrana eklenmemişse ana menüde bir kez nasıl ekleneceğini söyle */
(function(){try{
  const uygulama=(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)||navigator.standalone===true;
  if(uygulama||!window.matchMedia||!matchMedia("(pointer: coarse)").matches)return;
  window.addEventListener("load",()=>{const m=document.getElementById("scrSaves");if(!m||m.querySelector(".anaEkranIpucu"))return;
    const p=document.createElement("p");p.className="anaEkranIpucu";
    p.textContent=("standalone" in navigator)
      ?"Uygulama gibi kullanmak için: Safari'de Paylaş düğmesine, sonra Ana Ekrana Ekle'ye dokun. Kayıtlı kariyerin uygulamaya kendiliğinden geçmez; kartındaki Taşı düğmesiyle aktarırsın."
      :"Uygulama gibi kullanmak için: tarayıcı menüsünden Ana ekrana ekle'yi seç. Kayıtlı kariyerin uygulamaya kendiliğinden geçmezse kartındaki Taşı düğmesiyle aktarırsın.";
    m.appendChild(p);});
}catch(e){}})();
/* Dokunmatik ekranda tarayıcı, dokunulan öğeye :hover uygular ve başka yere dokunulana kadar bırakmaz
   (ör. "Günü Bitir" basıldıktan sonra beyaz kalır). Faresi olmayan cihazda :hover kuralları yüklemede kaldırılır;
   basma tepkisini :active verir. Kurallar tek tek sarılmak yerine burada toplu ayıklanıyor: stil üç ayrı blokta ve bir kısmı başkasının. */
(function(){try{
  if(!window.matchMedia||matchMedia("(hover: hover) and (pointer: fine)").matches)return;
  const ayikla=kurallar=>{for(let i=kurallar.length-1;i>=0;i--){const k=kurallar[i];
    if(k.cssRules&&!k.selectorText){try{ayikla(k.cssRules);}catch(e){}continue;}
    if(!k.selectorText||k.selectorText.indexOf(":hover")<0)continue;
    /* seçici listesini yalnız en dıştaki virgüllerden böl: :is(a, b) gibi parantez içi virgüller ayrı seçici değildir */
    const parca=[];let der=0,bas=0;const T=k.selectorText;
    for(let c=0;c<T.length;c++){const ch=T[c];if(ch==="("||ch==="[")der++;else if(ch===")"||ch==="]")der--;else if(ch===","&&der===0){parca.push(T.slice(bas,c));bas=c+1;}}
    parca.push(T.slice(bas));
    const kalan=parca.filter(x=>x.indexOf(":hover")<0);
    try{if(kalan.length)k.selectorText=kalan.join(",");else (k.parentRule||k.parentStyleSheet).deleteRule(i);}catch(e){}}};
  [...document.styleSheets].forEach(sh=>{try{ayikla(sh.cssRules);}catch(e){}});
}catch(e){}})();
/* telefonda menü kapalı gelir, "Menü" düğmesiyle açılır, bir sayfa seçilince kapanır (yoksa 15 düğme ekranın yarısını kaplıyor) */
function mobMenu(ac){const a=(ac===undefined)?!document.body.classList.contains("menuAcik"):!!ac;document.body.classList.toggle("menuAcik",a);
  const b=document.getElementById("mobMenuBtn");if(b){b.textContent=a?"Menüyü kapat":"Menü";b.setAttribute("aria-expanded",a?"true":"false");}
  try{altGuncelle();}catch(e){}}
/* alt gezinme çubuğu: hangi sayfadaysak o düğme işaretli; çubukta olmayan sayfalarda ve menü açıkken "Diğer" */
function altGuncelle(){
  const n=document.getElementById("altCubuk");if(!n||typeof G==="undefined"||!G)return;
  const acik=document.body.classList.contains("menuAcik"),t=String(G.tab),var_=!!n.querySelector('button[data-t="'+t+'"]');
  n.querySelectorAll("button").forEach(b=>{const d=b.getAttribute("data-t");b.classList.toggle("on",acik?d==="m":(d===t||(d==="m"&&!var_)));});
  const r=document.getElementById("altRozet"),g=document.getElementById("inbxB");
  if(r)r.textContent=((g&&g.textContent)||"").replace(/[^0-9]/g,"");
}
window.altGuncelle=altGuncelle;
/* ===== ALT ÇUBUK KISAYOLLARI: hangi dört sayfanın duracağını oyuncu seçer (cihazda saklanır) ===== */
const ALT_VARSAYILAN=[0,11,1,5];
const ALT_SAYFA={0:["Genel","Genel Bakış",'<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v10h13V10"/>'],
 11:["Takvim","Takvim",'<rect x="3.5" y="5" width="17" height="15.5" rx="1"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'],
 1:["Ahırım","Ahırım",'<path d="M7.5 20.5C4.6 18.7 3 15.8 3 12.2 3 7 7 3.5 12 3.5s9 3.5 9 8.7c0 3.6-1.6 6.5-4.5 8.3"/><path d="m7.5 20.5 1.8-3.2C7.7 16.2 7 14.4 7 12.4 7 9.4 9.2 7.5 12 7.5s5 1.9 5 4.9c0 2-.7 3.8-2.3 4.9l1.8 3.2"/>'],
 5:["Program","Yarış Programı",'<path d="M5 21V4"/><path d="M5 4h13l-2.5 4 2.5 4H5"/>'],
 3:["Pazar","At Pazarı",'<path d="M3 12.5V4h8.5l9 9-8.5 8.5z"/><circle cx="7.6" cy="8.6" r="1.4"/>'],
 2:["İdman","Antrenman",'<circle cx="12" cy="13.5" r="7"/><path d="M12 13.5V9.5M9.5 3h5M12 3v3.5"/>'],
 10:["Gelen","Gelen Kutusu",'<path d="M3 13.5 5.5 5h13L21 13.5V19H3z"/><path d="M3 13.5h5l1.5 2.5h5l1.5-2.5h5"/>'],
 4:["Transfer","Transfer Teklifleri",'<path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/>'],
 13:["Büyük Koşu","Büyük Koşu Yolu",'<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5A3.5 3.5 0 0 1 16.5 11M12 14v4M8.5 20h7"/>'],
 14:["Bahis","Bahislerim",'<path d="M3.5 7h17v3.2a1.8 1.8 0 0 0 0 3.6V17h-17v-3.2a1.8 1.8 0 0 0 0-3.6z"/><path d="M14 8.5v7"/>'],
 9:["Jokeyler","Jokeyler",'<path d="M4.5 15.5a7.5 7.5 0 0 1 15 0z"/><path d="M19.5 15.5H23"/>'],
 6:["Personel","Personel",'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>'],
 7:["Sıralama","Sıralamalar",'<path d="M5 20V11M12 20V5M19 20v-6"/>'],
 21:["Rakipler","Rakipler",'<circle cx="8" cy="8.5" r="3.2"/><circle cx="16" cy="8.5" r="3.2"/><path d="M2.5 19.5a5.6 5.6 0 0 1 9.5-4 5.6 5.6 0 0 1 9.5 4"/>'],
 12:["Kariyer","Kariyerim & Rekorlar",'<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z"/>'],
 8:["Başarı","Başarılar",'<circle cx="12" cy="14.5" r="5"/><path d="M9 10 6.5 3.5h11L15 10"/>'],
 16:["Veteriner","Veteriner",'<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>'],
 15:["Kupalar","Kupa Odası",'<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 5.6H4.7a3.2 3.2 0 0 0 3.2 4.1M16.5 5.6h2.8a3.2 3.2 0 0 1-3.2 4.1M12 13.5v3.4M8.2 20h7.6M9.7 20l.6-3.1h3.4l.6 3.1"/>']};
const ALT_SIRA=[0,11,1,5,3,2,16,10,4,13,14,9,6,7,21,12,8,15];
function altOku(){
  try{const a=JSON.parse(localStorage.getItem("atmAltCubuk")||"null");
    if(Array.isArray(a)){const t=[...new Set(a.map(Number).filter(x=>ALT_SAYFA[x]))].slice(0,4);if(t.length)return t;}}catch(e){}
  return ALT_VARSAYILAN.slice();
}
function altCiz(){
  const k=document.getElementById("altKisa");if(!k)return;
  k.innerHTML=altOku().map(t=>'<button data-t="'+t+'" onclick="showTab('+t+')"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ALT_SAYFA[t][2]+'</svg><span>'+ALT_SAYFA[t][0]+'</span></button>').join("");
  try{altGuncelle();}catch(e){}
}
let ALT_SECIM=[];
function altDuzenCiz(){
  const kutu=document.getElementById("altSecKutu");if(!kutu)return;
  kutu.innerHTML=ALT_SIRA.map(t=>{const n=ALT_SECIM.indexOf(t);
    return '<button type="button" class="cip'+(n>=0?" on":"")+'" onclick="altSec('+t+')"><b>'+(n>=0?(n+1)+". ":"")+ALT_SAYFA[t][1]+'</b></button>';}).join("");
  const d=document.getElementById("altSecDurum");if(d)d.textContent=ALT_SECIM.length?ALT_SECIM.length+"/4 seçili: "+ALT_SECIM.map(t=>ALT_SAYFA[t][0]).join(", "):"En az bir sayfa seç.";
}
function altSec(t){const n=ALT_SECIM.indexOf(t);
  if(n>=0)ALT_SECIM.splice(n,1);else if(ALT_SECIM.length>=4)return toast("Dört kısayol dolu. Önce birini kaldır.");else ALT_SECIM.push(t);
  altDuzenCiz();}
function altDuzen(){
  try{mobMenu(false);}catch(e){}
  ALT_SECIM=altOku();
  document.getElementById("modalBox").innerHTML="<h3>Alt çubuğu düzenle</h3>"
    +"<p style='margin:6px 0 10px'>Alt çubukta en çok dört kısayol durur. Seçmek ya da kaldırmak için dokun; sıra, dokunma sırandır. Diğer ve Günü Bitir hep yerinde kalır.</p>"
    +"<div class='cipSira' id='altSecKutu'></div><p class='muted' id='altSecDurum' style='margin:8px 0 0'></p>"
    +"<div class='flexrow altDugme' style='margin-top:14px'><button class='sec' onclick='closeModal()'>Vazgeç</button><button class='sec' onclick='ALT_SECIM_SIFIR()'>Varsayılan</button><button onclick='altKaydet()'>Kaydet</button></div>";
  document.getElementById("modalBg").classList.add("show");altDuzenCiz();
}
function ALT_SECIM_SIFIR(){ALT_SECIM=ALT_VARSAYILAN.slice();altDuzenCiz();}
function altKaydet(){
  if(!ALT_SECIM.length)return toast("En az bir sayfa seç.");
  try{localStorage.setItem("atmAltCubuk",JSON.stringify(ALT_SECIM));}catch(e){}
  closeModal();altCiz();toast("Alt çubuk güncellendi.");
}
window.altDuzen=altDuzen;window.altSec=altSec;window.altKaydet=altKaydet;window.ALT_SECIM_SIFIR=ALT_SECIM_SIFIR;window.altCiz=altCiz;
altCiz();
/* çubuktaki "Günü Bitir": yazısı asıl düğmeden gelir (online ligde hazır sayısı ya da kapanış sayacı) */
function altBitirYaz(){
  const f=document.getElementById("fabNext"),y=document.getElementById("altBitirYazi"),b=document.getElementById("altBitir");if(!f||!y||!b)return;
  const t=(DIL.asil(f)||"").replace(/[^\p{L}\p{N}\s\/():.,-]/gu,"").trim();let k="Günü Bitir",bekle=false,m;
  if(/^Durdur/.test(t))k="Durdur";
  else if((m=t.match(/Hazırsın.*?(\d+\/\d+)/))){k="Hazırsın "+m[1];bekle=true;}
  else if((m=t.match(/Günü Bitir\s*\((\d+\/\d+)/)))k="Günü Bitir "+m[1];
  else if((m=t.match(/Kapanış:?\s*(.+)/))){k="Kapanış "+m[1];bekle=true;}
  if(y.textContent!==k)y.textContent=k;b.classList.toggle("bekle",bekle);
}
(function(){const f=document.getElementById("fabNext");if(!f)return;altBitirYaz();
  try{new MutationObserver(altBitirYaz).observe(f,{childList:true,characterData:true,subtree:true});}catch(e){}
})();
/* ===== KARİYERİ TAŞIMA: tek kişilik kariyer dosya ya da metin olarak başka cihaza / ana ekrandaki uygulamaya aktarılır (sunucu yok) ===== */
const b64Yaz=u=>{let t="";for(let i=0;i<u.length;i+=0x8000)t+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(t);};
const b64Oku=t=>{const b=atob(t.replace(/\s+/g,"")),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
async function kariyerMetin(json){
  try{if(typeof CompressionStream==="function"){
    const buf=await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer();
    return "ATM1:"+b64Yaz(new Uint8Array(buf));}}catch(e){}
  return "ATM0:"+b64Yaz(new TextEncoder().encode(json));
}
async function kariyerCoz(txt){
  txt=String(txt||"").trim();if(!txt)throw new Error("Boş");
  if(txt[0]==="{")return txt;
  const m=txt.match(/ATM([01]):([A-Za-z0-9+\/=\s]+)/);if(!m)throw new Error("Bu bir kariyer metni değil.");
  const u=b64Oku(m[2]);
  if(m[1]==="0")return new TextDecoder().decode(u);
  if(typeof DecompressionStream!=="function")throw new Error("Bu tarayıcı sıkıştırılmış metni açamıyor. Dosyayla dene.");
  return await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
}
let TASI=null;
function kariyerTasi(id){
  let d=null;try{d=localStorage.getItem("atmenajer_"+id);}catch(e){}
  if(!d)return toast("Kayıt okunamadı!");
  const meta=slots().find(x=>x.id===id)||{},ad=String(meta.stable||"kariyer");
  const dosyaAd="at-menajeri-"+(ad.toLowerCase().replace(/ç/g,"c").replace(/ğ/g,"g").replace(/ı/g,"i").replace(/ö/g,"o").replace(/ş/g,"s").replace(/ü/g,"u").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"kariyer")+"-"+(meta.year||"")+"-gun"+(meta.day||"")+".json";
  const icerik='{"atMenajeri":1,"surum":"'+SURUM+'","kariyer":'+d+(e9=>e9?',"sube":'+e9:'')(esEsi(id)&&localStorage.getItem('atmenajer_'+esEsi(id)))+'}';
  TASI={dosya:null,ad:dosyaAd,icerik,metin:""};
  try{TASI.dosya=new File([icerik],dosyaAd,{type:"application/json"});}catch(e){}
  document.getElementById("modalBox").innerHTML="<h3>Kariyeri taşı</h3>"
    +"<p style='margin:6px 0 12px'><b>"+ad.replace(/[<>&]/g,"")+"</b>, "+(meta.year||"")+" sezonu, "+(meta.day||"")+". gün. Bu cihazdaki kayıt yerinde kalır; diğer tarafta bir kopyası açılır.</p>"
    +"<div class='tasiYol'><b>1. Dosya olarak</b><p class='muted'>Başka telefona ya da bilgisayara göndermek için. Karşı tarafta ana menüde \"Başka cihazdan kariyer yükle\"ye dokunup dosyayı seçersin.</p>"
    +"<button onclick='kariyerDosya()'>Dosyayı gönder ya da indir</button></div>"
    +"<div class='tasiYol'><b>2. Kopyala, yapıştır</b><p class='muted'>Aynı telefonda Safari'den ana ekrandaki uygulamaya geçirmek için en kolayı. Kopyala, uygulamayı aç, \"Başka cihazdan kariyer yükle\"de yapıştır.</p>"
    +"<button id='tasiKopya' onclick='kariyerKopya()' disabled>Hazırlanıyor</button></div>"
    +"<div class='flexrow altDugme' style='margin-top:16px;justify-content:flex-end'><button class='sec' onclick='closeModal()'>Kapat</button></div>";
  document.getElementById("modalBg").classList.add("show");
  kariyerMetin(icerik).then(t=>{if(!TASI)return;TASI.metin=t;const b=document.getElementById("tasiKopya");if(b){b.disabled=false;b.textContent="Kariyeri kopyala ("+Math.max(1,Math.round(t.length/1024))+" KB metin)";}});
}
function kariyerDosya(){
  if(!TASI)return;
  try{if(TASI.dosya&&navigator.canShare&&navigator.canShare({files:[TASI.dosya]})){navigator.share({files:[TASI.dosya],title:"At Menajeri kariyeri"}).catch(()=>{});return;}}catch(e){}
  try{const u=URL.createObjectURL(new Blob([TASI.icerik],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download=TASI.ad;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast("Dosya indirildi: "+TASI.ad);}
  catch(e){toast("Dosya hazırlanamadı. Kopyala, yapıştır yolunu dene.");}
}
function kariyerKopya(){
  if(!TASI||!TASI.metin)return;
  const tamam=()=>toast("Kopyalandı. Diğer tarafta \"Başka cihazdan kariyer yükle\"de yapıştır."),
    eski=()=>{try{const t=document.createElement("textarea");t.value=TASI.metin;t.setAttribute("readonly","");t.style.cssText="position:fixed;top:0;left:0;opacity:0";document.body.appendChild(t);t.select();t.setSelectionRange(0,t.value.length);const ok=document.execCommand("copy");t.remove();ok?tamam():toast("Kopyalanamadı. Dosya yolunu dene.");}catch(e){toast("Kopyalanamadı. Dosya yolunu dene.");}};
  try{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(TASI.metin).then(tamam,eski);else eski();}catch(e){eski();}
}
function kariyerAl(){
  document.getElementById("modalBox").innerHTML="<h3>Başka cihazdan kariyer yükle</h3>"
    +"<p style='margin:6px 0 12px'>Diğer cihazda ya da tarayıcıda kariyer kartındaki \"Taşı\" ya da altındaki \"Bütün kariyerleri yedekle\" düğmesiyle aldığın dosyayı seç ya da kopyaladığın metni yapıştır. Buradaki kariyerlerine dokunulmaz; yüklenen kariyer listeye ayrıca eklenir.</p>"
    +"<div class='tasiYol'><b>Dosya</b><input type='file' id='alDosya' accept='.json,application/json,text/plain' onchange='kariyerAlDosya(this)' style='display:block;margin-top:8px;width:100%'></div>"
    +"<div class='tasiYol'><b>Metin</b><textarea id='alMetin' rows='4' placeholder='Kopyaladığın metni buraya yapıştır' autocapitalize='none' autocorrect='off' spellcheck='false' style='display:block;width:100%;margin:8px 0'></textarea>"
    +"<button onclick='kariyerAlMetin()'>Metinden yükle</button></div>"
    +"<p id='alDurum' class='rTxt' style='margin-top:8px;min-height:18px'></p>"
    +"<div class='flexrow altDugme' style='margin-top:10px;justify-content:flex-end'><button class='sec' onclick='closeModal()'>Kapat</button></div>";
  document.getElementById("modalBg").classList.add("show");
}
const alHata=m=>{const e=document.getElementById("alDurum");if(e)e.textContent=m;else toast(m);};
function kariyerAlDosya(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  if(f.size>8e6)return alHata("Bu dosya bir kariyer kaydı olamayacak kadar büyük.");
  const r=new FileReader();r.onload=()=>kariyerYukle(String(r.result||""));r.onerror=()=>alHata("Dosya okunamadı.");r.readAsText(f);
}
function kariyerAlMetin(){const t=document.getElementById("alMetin");kariyerYukle(t?t.value:"");}
async function kariyerYukle(ham){
  let g=null,b9=null;
  try{const j=JSON.parse(await kariyerCoz(ham));g=(j&&j.atMenajeri&&j.kariyer)?j.kariyer:j;b9=j&&j.sube||null;}
  catch(e){return alHata(/Boş/.test(e.message)?"Önce dosya seç ya da metni yapıştır.":(/kariyer metni|tarayıcı/.test(e.message)?e.message:"Okunamadı. Metnin tamamını kopyaladığından emin ol."));}
  if(g&&g.atMenajeri===2)return YDK.geri(g);
  if(!g||typeof g!=="object"||![3,4,5].includes(g.v)||typeof g.stable!=="string"||!Array.isArray(g.owned)||typeof g.day!=="number")return alHata("Bu dosyada geçerli bir kariyer yok.");
  if(g.online)return alHata("Online lig kariyeri böyle taşınmaz; online ligde oyuncu kodunla girersin.");
  g.stable=g.stable.replace(/[<>&"'`]/g,"").slice(0,40)||"Eküri";
  const id="s"+Date.now().toString(36);g.slot=id;
  try{esIceri(g,b9,id);localStorage.setItem("atmenajer_"+id,JSON.stringify(g));}
  catch(e){return alHata("Bu cihazda kayıt için yer kalmadı. Eski bir kariyeri silip yeniden dene.");}
  const a=slots();a.push({id,stable:g.stable,year:g.year||2026,y0:g.y0||2026,day:g.day||1,sLen:g.sLen||0,ts:Date.now(),...(g.ulke?{u:g.ulke}:{}),...(g.es?{es:g.es.slot,ek:g.es.ana?0:1}:{})});setSlots(a);
  TASI=null;closeModal();renderSaves();toast("Kariyer yüklendi: "+g.stable+", "+(g.year||"")+" sezonu, "+g.day+". gün");
}
window.kariyerTasi=kariyerTasi;window.kariyerAl=kariyerAl;window.kariyerDosya=kariyerDosya;window.kariyerKopya=kariyerKopya;window.kariyerAlDosya=kariyerAlDosya;window.kariyerAlMetin=kariyerAlMetin;window.kariyerYukle=kariyerYukle;window.tasiDurum=()=>TASI;
/* ===== KOŞU SONUCU: programa dönmeden sıradaki işe geçiş ===== */
function sonrakiNe(){
  try{
    if(!G||G.gk||G.online||(typeof R!=="undefined"&&R&&R.demo))return null;
    const s=G.program.races.find(r=>!r.done&&(G.entries[r.id]||[]).length);
    if(s)return {ad:"Sıradaki koşum ▸",rid:s.id};
    const k=kuponluKosular()[0];if(k)return {ad:"Kuponlu koşu ▸",rid:k.id};
    return {ad:G.day>=SD()?"Sezonu bitir ▸":"Günü bitir ▸",rid:null};
  }catch(e){return null;}
}
function sonrakiCiz(){
  const bb=document.getElementById("btnBack"),bs=document.getElementById("btnSonraki");if(!bb||!bs)return;
  const acik=bb.style.display!=="none"&&document.getElementById("scrRace").classList.contains("active"),n=acik?sonrakiNe():null;
  bs.style.display=n?"inline-block":"none";if(n)bs.textContent=n.ad;
  document.body.classList.toggle("ikiDugme",!!n);
}
function sonrakiAdim(){
  const n=sonrakiNe();if(!n)return backFromRace();
  backFromRace();sonrakiCiz();
  if(n.rid!=null)return runRace(n.rid);
  const g=G.day;nextDay();
  try{if(G&&G.day!==g&&document.getElementById("scrGame").classList.contains("active"))showTab(0);}catch(e){}
}
window.sonrakiAdim=sonrakiAdim;window.atOzet=atOzet;
if(typeof backFromRace==="function"){const _bf=backFromRace;window.backFromRace=function(){const r=_bf.apply(this,arguments);try{sonrakiCiz();sonucKapat();}catch(e){}return r;};}
(function(){const bb=document.getElementById("btnBack");if(!bb)return;
  try{new MutationObserver(sonrakiCiz).observe(bb,{attributes:true,attributeFilter:["style"]});}catch(e){}})();
/* ===== AT ÖZETİ: telefonda at adına dokununca tam sayfa yerine alttan açılan kısa panel ===== */
function atOzet(i){
  const h=HORSES[i];if(!h)return;
  const owned=G.owned.includes(i),p=horsePrice(i),s=owned?horseState(i):null,sp=srfPref(i),st=G.stats[i]||{runs:0,w:0,p:0,earn:0};
  const kutu=(a,b)=>'<div class="ozKutu"><b>'+a+'</b><span>'+b+'</span></div>';
  const t9=ATTIP.yazi(i);let html='<div class="aYb" style="margin-bottom:10px">'+atYuz(i,'b')+'<div><h3>'+h[0]+' '+breedBadge(h[1])+'</h3>'
    +'<p class="muted" style="margin:2px 0 0">'+ageOf(i)+' yaşında '+(h[2]==="E"?"erkek":"dişi")+', sahibi '+h[5]+(owned?" (senin ahırında)":"")+'</p><p class="muted" style="margin:2px 0 0">'+t9.ad+', '+t9.y+'. '+t9.n+'</p></div></div>'
    +'<div class="ozIzgara">'+kutu(hpOf(i),"Güç")+(owned?kutu("%"+s.cond,"Kondisyon")+kutu((s.form>=0?"+":"")+s.form,"Form"):kutu(fmt(p),"Fiyat"))
    +kutu(mesK(idealDist(i)),"İdeal mesafe")+kutu(sp===0?"Çim":sp===1?"Kum":"Her pist","Pist")+(owned?kutu(st.w+"/"+st.runs,"Galibiyet"):"")+'</div>';
  if(owned){
    if(!(G.inj[i]>0))html+='<p class="glSat">'+galopSatir(i)+'</p>';
    const yazili=[];Object.keys(G.entries||{}).forEach(rid=>(G.entries[rid]||[]).forEach(e=>{if(e.h===i){const r=G.program.races.find(x=>String(x.id)===String(rid));if(r&&!r.done)yazili.push([r,e]);}}));
    if(G.inj[i]>0)html+='<p class="rTxt" style="margin:10px 0">'+injLabel(i)+': '+G.inj[i]+' gün koşamaz.</p>';
    else if(yazili.length)html+='<p style="margin:10px 0"><b>Bugün kayıtlı:</b> '+yazili.map(x=>x[0].name+", "+mesY(x[0].dist)+" "+x[0].srf+", jokey "+JOCKEYS[x[1].j][0]).join("; ")+'</p>';
    else{
      const uy=G.program.races.filter(r=>!r.done&&myEligible(r).includes(i));
      if(uy.length)html+='<p style="margin:10px 0 4px"><b>Bugün girebileceği koşular</b></p>'+uy.slice(0,4).map(r=>'<div class="ozKosu"><span><b>'+r.name+'</b><small>'+TRACKS[r.track]+", "+mesY(r.dist)+" "+r.srf+", "+fmt(r.purse)+(s.cond<70?" (kondisyonu düşük)":"")+'</small></span><button onclick="closeModal();openEntry('+r.id+','+i+')">Koşuya yaz</button></div>').join("");
      else html+='<p class="muted" style="margin:10px 0">Bugün girebileceği koşu yok'+(s.cond<70?"; kondisyonu da düşük, dinlenmesi iyi olur":"")+'.</p>';
    }
  }else if(!isStud(i)){
    html+='<p style="margin:10px 0">'+(G.owned.length>=barnCap()?'<span class="rTxt">Ahırın dolu ('+G.owned.length+'/'+barnCap()+').</span>':G.money<p?'<span class="rTxt">Kasan yetmiyor (kasa '+fmt(G.money)+').</span>':'Kasanda '+fmt(G.money)+' var.')+'</p>';
  }
  html+='<div class="flexrow altDugme" style="margin-top:14px"><button class="sec" onclick="closeModal()">Kapat</button><button class="sec" onclick="closeModal();showHorse('+i+',true)">Tam profil</button>'
    +((!owned&&!isStud(i))?'<button '+((G.money<p||G.owned.length>=barnCap())?'disabled':'')+' onclick="closeModal();buyHorse('+i+');showTab(G.tab)">Satın al</button>':'')+'</div>';
  const mb=document.getElementById("modalBg");document.getElementById("modalBox").innerHTML=html;mb.classList.add("show","ozetAcik");
}
if(typeof showHorse==="function"){const _so=showHorse;window.showHorse=function(i,tam){
  let ozet=false;
  try{ozet=!tam&&TELEFON()&&window.CMP==null&&G&&!document.querySelector("#tabContent .profHead")&&!document.getElementById("modalBg").classList.contains("show")&&document.getElementById("scrGame").classList.contains("active");}catch(e){}
  return ozet?atOzet(i):_so.call(this,i);};}
if(typeof show==="function"){const _sh=show;window.show=function(id){const r=_sh.apply(this,arguments);if(id==="scrGame"||id==="scrYear")try{kimBirak()}catch(e){}return r;};}
if(typeof closeModal==="function"){const _cm=closeModal;window.closeModal=function(){const r=_cm.apply(this,arguments);try{if(document.querySelector("#modalBox .kimlik"))kimBirak()}catch(e){}try{document.getElementById("modalBg").classList.remove("ozetAcik");}catch(e){}return r;};}
document.getElementById("modalBg").addEventListener("click",e=>{if(e.target===e.currentTarget&&e.currentTarget.classList.contains("ozetAcik"))closeModal();});
/* ===== KOŞU SONUCU EKRANI: koşu bitince izleme görüntüsü kapanır; süre, ganyan, AGF ve ikramiyeli resmî sonuç tek başına görünür ===== */
function sonucAc(){
  if(typeof R==="undefined"||!R||!R.finished||R.demo||!R.sonucHtml)return;
  const sc=document.getElementById("scrRace"),k=document.getElementById("sonucKart");if(!sc||!k)return;
  const r=R.race,tv=R.tv||{},kutu=(a,b)=>'<div class="ozKutu"><b>'+a+'</b><span>'+b+'</span></div>';
  let oz="";
  try{
    if(isFinite(tv.finish)&&tv.finish>0)oz+=kutu(tvClock(tv.finish),"Derece");
    if(tv.sections&&isFinite(tv.sections[0]))oz+=kutu(tvClock(tv.sections[0]),"Son 800");
    if(tv.sections&&isFinite(tv.sections[1]))oz+=kutu(tvClock(tv.sections[1]),"Son 400");
    if(R.margin!==undefined&&!R.protDeg)oz+=kutu(String(marginName(R.margin)).toLocaleLowerCase("tr-TR"),"Fark");
  }catch(e){}
  k.innerHTML='<div class="card sonucIc">'+R.sonucHtml.replace(/🏁\s*/,"")+(R.order[0]&&R.order[0].mine&&(KLIP.olur()||FOTOM.olur())?'<div class="klS">'+(KLIP.olur()?'<button type="button" onclick="KLIP.ac()">Kazanma klibini hazırla</button> ':'')+(FOTOM.olur()?'<button type="button" class="iki" onclick="FOTOM.ac()">Fotoğraf çek</button>':'')+'</div>':"")
    +(oz?'<div class="sonucOzet">'+oz+'</div>':"")+PRZ.kart(R)
    +'<p class="sonucNot">'+(r?mesY(r.dist)+" "+r.srf+", "+TRACKS[r.track]+", ikramiye "+fmt(r.purse)+". ":"")+'Geçmek için ekrana dokun.</p></div>';
  const t=k.querySelector(".tSonuc"),o=k.querySelector(".sonucOzet"),j9=k.querySelector('.jokRap');if(o&&j9)o.after(j9);if(t&&o)t.parentNode.insertBefore(o,t);
  try{const tb=R.gk?null:tvTablo.kur(R);if(tb){const sol=document.createElement('div');sol.className='sol';sol.append(tb);if(o)sol.append(o);if(j9)sol.append(j9);k.prepend(sol)}}catch(e){console.warn('ganyan tablosu',e)}
  k.hidden=false;sc.classList.add("sonuc");
  try{window.scrollTo(0,0);}catch(e){}
}
function sonucKapat(){const sc=document.getElementById("scrRace"),k=document.getElementById("sonucKart");if(sc)sc.classList.remove("sonuc");if(k)k.hidden=true;}
window.sonucAc=sonucAc;window.sonucKapat=sonucKapat;
/* tekrar izlemeler görüntüyü geri açar; "Resmî sonuç"a dönünce sonuç ekranı yeniden gelir */
["reviewStretch","watchLine","playShow"].forEach(ad=>{const f=window[ad];if(typeof f==="function")window[ad]=function(){sonucKapat();return f.apply(this,arguments);};});
if(typeof returnResult==="function"){const _rr=returnResult;window.returnResult=function(){const x=_rr.apply(this,arguments);try{sonucAc();}catch(e){}return x;};}
if(typeof runRace==="function"){const _rn=runRace;window.runRace=function(){sonucKapat();try{const h=localStorage.getItem('atmKosuHiz2'),e=document.getElementById('raceSpeed');if(e)e.value=['0.5','1','2','4'].includes(h)?h:'1';}catch(e){}return _rn.apply(this,arguments);};}
/* sonuç ekranına dokununca geç: düğme ya da bağlantı dışında bir yere dokunmak "Devam Et"tir */
document.getElementById("sonucKart").addEventListener("click",e=>{if(e.target.closest("button,a,select,input"))return;backFromRace();});
/* koşu bittikten sonra görüntüye dokunmak, tur atmayı ve özeti beklemeden sonuca geçirir */
document.getElementById("trackWrap").addEventListener("click",e=>{
  try{
    if(typeof R==="undefined"||!R||!R.finished||R.komiser||R.tartiB||R.demo||R.phase!=="done"||e.target.closest("button,select,a,#preOdds"))return;
    if(!document.getElementById("skipShow").hidden)return endShow();          /* özet oynuyorsa atla */
    if(R.showBoard){R.board=R.showBoard;R.showBoard=null;return endShow();}   /* tur atma bekleniyorsa atla */
    if(R.review||R.lens)return returnResult();                                /* tekrar izleniyorsa sonuca dön */
  }catch(err){}
});
/* telefonda kayıt penceresi: açılır listeler yerine büyük seçim düğmeleri; jokeyde üç hazır seçenek */
const TELEFON=()=>window.matchMedia("(max-width:700px)").matches;
function cipYap(sel,etiket){
  const kutu=document.createElement("div");kutu.className="cipSira";
  [...sel.options].forEach(o=>{const b=document.createElement("button");b.type="button";b.className="cip"+(o.value===sel.value?" on":"");
    const e=etiket(o);b.innerHTML="<b></b><small></small>";b.firstChild.textContent=e[0];b.lastChild.textContent=e[1]||"";if(!e[1])b.lastChild.remove();
    b.disabled=o.disabled;
    b.onclick=()=>{sel.value=o.value;sel.dispatchEvent(new Event("change"));kutu.querySelectorAll(".cip").forEach(x=>x.classList.toggle("on",x===b));};
    kutu.appendChild(b);});
  sel.style.display="none";sel.parentNode.insertBefore(kutu,sel);
}
function kayitTelefon(){
  try{
    if(!TELEFON()||!ENTRY_R)return;
    const sh=document.getElementById("selH"),sj=document.getElementById("selJ"),st=document.getElementById("selT"),r=ENTRY_R;
    if(!sh||!sj||!st)return;
    if(sh.options.length<=6)cipYap(sh,o=>{const t=DIL.asil(o),i=t.indexOf(" — form ");const ad=i>0?t.slice(0,i):t;const p=(t.match(/\((.*)\)\s*$/)||[])[1]||"";
      return [ad,p.replace(/kond /,"kondisyon ").replace(/[^\p{L}\p{N}\s%·,✓✗]/gu,"").replace(/\s+/g," ").trim()];});
    const TAL={"":["Serbest bırak","at karakterine göre koşar"],A:["Öne çıkar","tempoyu o kursun"],D:["Ortada izle","rahat takip"],F:["Finişte bastır","geride bekle"]};
    cipYap(st,o=>TAL[o.value]||[o.textContent,""]);
    const acik=[...sj.options].filter(o=>!o.disabled).map(o=>+o.value);
    if(acik.length){
      const al={};[...sj.options].forEach(o=>{if(o.disabled)al[+o.value]=1;});
      const on=antrenorJokey(r,al),iyi=acik.slice().sort((a,b)=>jSkill(b)-jSkill(a))[0],ucuz=acik.slice().sort((a,b)=>rideFee(a,r)-rideFee(b,r))[0];
      const kutu=document.createElement("div");kutu.className="cipSira";
      const ekle=(ad,k)=>{if(k==null||k<0)return;const b=document.createElement("button");b.type="button";b.className="cip";b.dataset.j=k;
        b.innerHTML="<b></b><small></small>";b.firstChild.textContent=ad;b.lastChild.textContent=JOCKEYS[k][0]+", "+fmt(rideFee(k,r));
        b.onclick=()=>{sj.value=String(k);sj.dispatchEvent(new Event("change"));};kutu.appendChild(b);};
      ekle("Önerilen",on);if(iyi!==on)ekle("En iyi",iyi);if(ucuz!==on&&ucuz!==iyi)ekle("En ucuz",ucuz);
      const isaret=()=>{let ilk=true;kutu.querySelectorAll(".cip").forEach(x=>{const u=x.dataset.j===sj.value&&ilk;x.classList.toggle("on",u);if(u)ilk=false;});};
      sj.addEventListener("change",isaret);sj.parentNode.insertBefore(kutu,sj);isaret();
      const n=document.createElement("p");n.className="muted";n.style.margin="6px 0 4px";n.textContent="Başka bir jokey istersen listeden seç:";sj.parentNode.insertBefore(n,sj);
    }
    const dug=document.querySelector("#modalBox>.flexrow:last-child");if(dug)dug.classList.add("altDugme");
  }catch(e){}
}
if(typeof refreshTop==="function"){const _rt=refreshTop;window.refreshTop=function(){const r=_rt.apply(this,arguments);try{altGuncelle();}catch(e){}return r;};}
if(typeof openEntry==="function"){const _oe=openEntry;window.openEntry=function(){const r=_oe.apply(this,arguments);onerilenJokeySec();kayitTelefon();return r;};}

window.mobMenu=mobMenu;
if(typeof showTab==="function"){const _st2=showTab;window.showTab=function(){const r=_st2.apply(this,arguments);try{mobMenu(false);}catch(e){}return r;};}
window.hero=hero;window.loadRaceMedia=yarisDosyalari; /* online yoklama (kim bekleniyor satırı) bu bloğun dışından çağırır */
/* büyük yarış dosyaları (at modeli 1,2 MB, hipodrom sesi 0,3 MB) ana menüyü bekletmesin:
   kariyer ekranı açılınca 1,5 sn sonra arka planda, koşu ekranı açılınca beklemeden istenir */
/* Büyük dosyalar (at modeli, spiker) parçalar halinde gelir; hepsi inince birleştirilip ilgili <script> etiketine verilir. */
function parcaliYukle(id,ad,n){const e=document.getElementById(id);if(!e||e.getAttribute("src")||e.dataset.yuk)return;e.dataset.yuk="1";
  const P=(window.__parca=window.__parca||{});let kalan=n;
  for(let k=1;k<=n;k++){const s=document.createElement("script");s.async=true;s.src="./"+ad+"."+k+".js";
    s.onload=()=>{s.remove();if(--kalan)return;const a=P[ad]||[];if(a.filter(Boolean).length<n){e.dataset.yuk="";window.__yd=0;return;}
      const u=URL.createObjectURL(new Blob(a,{type:"text/javascript"}));delete P[ad];e.addEventListener("load",()=>URL.revokeObjectURL(u),{once:true});e.async=true;e.src=u;};
    s.onerror=()=>{s.remove();e.dataset.yuk="";window.__yd=0;};
    document.head.appendChild(s);}}
/* 3D sahnenin fotoğraf kaplamaları (foto/ klasörü). Dosyadan açılışta (file:) tarayıcı dokuya izin vermez: çizim dokular kullanılır. */
window.fotoAl=function(ad){const F=window.__foto||(window.__foto={});if(F[ad])return F[ad];const yerel=window.__foto9&&window.__foto9[ad];if(!yerel&&location.protocol==="file:")return null;const im=new Image();im.decoding="async";im.src=yerel||"foto/"+ad+(/^agac9|^dag-|[789]$/.test(ad)?".webp":".jpg");return F[ad]=im;};
/* koşulacak hipodromun ağaç ve çiçek resimleri: koşu ekranı açılınca inmeye başlar */
window.saha9Ad=function(track){const F=["plane","pine","palm","palm","pine","dry","dry","pine","palm","dry"][track]||(track>10?disGor(+track).flora:"plane"),kis=typeof G!=="undefined"&&G&&mevsimOf(G.day)===0&&F!=="palm",t=typeof getGrade==="function"&&getGrade()===1?"m":"";
 return [...{plane:[2,7,1,8,9,5,6],pine:[7,2,9,8,1,6,5],palm:[10,7,8,3,2,12,5],dry:[9,3,1,7,6,4]}[F].map(k=>kis?({1:41,2:42,9:0}[k]??k):k).filter(Boolean),...(+track===6?[15]:[]),11,20,21,22,30].flatMap(k=>["agac9-"+k+t,"agac9-"+k+"n"+t]).concat(t?[]:["yaprak9"],[[],["dag-ankara"],["dag-izmir"],["dag-ova"],["dag-bursa"],["dag-ova"],["dag-elazig"],["dag-kartepe"],["dag-antalya"],["dag-ova"]][track]||(track>10&&disGor(+track).dag?[disGor(+track).dag[0]]:[]))};
function yukle7(){
 const v=document.getElementById("gorunum7").value;
 if(v!=="v6"){["cim9","cimn9","kum9","kumn9","cim8","kum8","leke8","kisi9","tuy7","gok9","gokt9","gokb9","goky9"].forEach(fotoAl);return}
  ["pano2-gunduz","doku-cim","doku-kum","tribun-seyirci"].forEach(fotoAl); /* gün batımı ve gece panoraması o ışık seçilince iner */
}
document.getElementById("gorunum7").onchange=yukle7;
function yarisDosyalari(){yukle7();try{if(typeof R!=="undefined"&&R&&R.race&&document.getElementById("gorunum7").value!=="v6"&&getGrade()>0)saha9Ad(R.race.track).forEach(fotoAl)}catch(e){}if(window.__yd)return;window.__yd=1;
  {const e=document.getElementById("raceStockFile");if(e&&!e.getAttribute("src")){e.async=true;e.onerror=()=>{e.removeAttribute("src");window.__yd=0};e.src="./at-safkan-v4.js"}}
  window.eskiSesIste=()=>{const e=document.getElementById("trackAudio");if(e&&!e.getAttribute("src")){e.async=true;e.src="./hipodrom-ses-v1.js"}};SES3.indir().then(()=>{if(!MUTE&&sfx.ctx)SES3.yukle()},()=>{});
  [["agacFile","./agac-v2.js"],["torenFile","./toren-v2.js"]].forEach(d=>{const e=document.getElementById(d[0]);if(e&&!e.getAttribute("src")){e.async=true;if(d[0]==="torenFile")e.addEventListener("load",()=>{try{torenPaketi()}catch(h){}},{once:true});e.src=d[1];}});}
if(typeof show==="function"){const _sh=show;window.show=function(id){const r=_sh.apply(this,arguments);document.body.classList.toggle("inGame",id==="scrGame"||id==="scrRace");if(id==="scrGame"){hero();setTimeout(yarisDosyalari,1500);}else if(id==="scrRace")yarisDosyalari();else if(id==="scrSaves")fotoMenu();try{olHaberCiz();}catch(e){}try{mobMenu(false);}catch(e){}return r;};}
if(typeof showHorse==="function"){const _sp=showHorse;window.showHorse=function(){const r=_sp.apply(this,arguments);try{if(document.querySelector("#tabContent .profHead"))document.getElementById("hbTitle").textContent="At profili";}catch(e){}return r;};}
/* Arka plan artık fotoğraf. Çizim manzaraya dönmek için: apply(); */
})();
const donAd=(ad,irk)=>{const x=Math.abs(hashStr(ad))%997/997,T9=irk==='A'?[[4,.27],[6,.40],[0,.60],[7,.67],[1,.73],[2,.91],[5,.98],[3,1]]:[[0,.38],[7,.51],[1,.66],[2,.83],[5,.94],[3,.97],[4,.985],[6,1]];return T9.find(q=>x<q[1]+1e-9)[0]},donSec=h=>donAd(HORSES[h][0],HORSES[h][1]);
/* ===== SATIŞ HALKASI: müzayede salonunun 3B sahnesi (28.12.2026-2) =====
   Kapalı salon: kadife perde önünde kürsü ve müzayedeci, iki yanda ışıklı pano, ortada halka. At sağdan girer, kürsünün önünde durur, satılınca soldan çıkar.
   Atın donu, akıtması ve sekisi koşudakiyle aynıdır (adından gelir). Kendi küçük çizicisi vardır; koşu sahnesine dokunmaz.
   Yerler: x sağa, y yukarı, z salona (kameraya) doğru; 1 birim = 1 metre. ===== */
/* görünüş yalnız ad ile ırktan gelir: haradaki tay, ahıra geçince de aynı görünür */
const gorAd=(ad,irk)=>{const tohum=hashStr(ad)>>>0,q=k=>(Math.imul(tohum^k*0x9E3779B1,0x85EBCA6B)>>>8)%1000/1000,n=q(6),sk=q(7);
 return{don:donAd(ad,irk),akitma:n<.34?0:n<.56?1.4:1.9+(n-.56)*2.1,seki:sk<.42?0:Math.floor(q(10)*16),r:[q(1),q(2),q(3),q(4),q(5)]}},atGorunum=i=>gorAd(HORSES[i][0],HORSES[i][1]);
/* ===== KALABALIK İNSANLARI (31.12.2026) =====
   Kişi oluşturucunun insanları kendi giysisi ve duruşuyla Blender'da hafifletildi: 1-4 bin üçgen, hepsi tek dokuda (kisi/halk-*.js; gorsel3/halk).
   Her tip tek çizimdir; baş çevirme, kol kaldırma, coşku ekran kartında hesaplanır. Üst giysi, pantolon ve saç rengi kişiden kişiye değişir. */
const HALK3=(()=>{
 const P={},HZ={};
 const f16=(d,o,n,k,sc)=>{const a=new Int16Array(d.b.slice(d.o+o,d.o+o+n*k*2)),r=new Float32Array(n*k);for(let c=0;c<k;c++){let t=0;for(let i=0;i<n;i++){t=(t+a[c*n+i])<<16>>16;r[i*k+c]=t*sc}}return r};
 function coz(d){const u8=(o,n,k)=>{const a=new Uint8Array(d.b,d.o+o,n*k),r=new Uint8Array(n*k);for(let c=0;c<k;c++)for(let i=0;i<n;i++)r[i*k+c]=a[c*n+i];return r};
  const tip=d.H.L.map(q=>({...q,l:q.l.map(m=>{const a=new Int16Array(d.b.slice(d.o+m.t,d.o+m.t+m.nt*6)),t=new Uint16Array(m.nt*3);let s=0;for(let i=0;i<t.length;i++){s=s+a[i]&65535;t[i]=s}return{nv:m.nv,nt:m.nt,p:f16(d,m.p,m.nv,3,1/(d.H.o||16384)),n:Int8Array.from(u8(m.n,m.nv,3),v=>v<<24>>24),u:f16(d,m.u,m.nv,2,1/32767),w:u8(m.w,m.nv,4),b:u8(m.b,m.nv,1),t}})}));
  return{H:d.H,tip,im:d.doku.a}}
 const yukle=ad=>P[ad]||(P[ad]=KISI.indir(ad).then(coz).then(p=>HZ[ad]=p).catch(e=>{delete P[ad];throw e}));
 /* doku her çizicide bir kez; zayıf cihazda yarı boy */
 const dokular=new WeakMap;
 function doku(T,p,yari){let m=dokular.get(p);if(!m)dokular.set(p,m={});const k=yari?'y':'t';if(m[k])return m[k];let im=p.im;if(yari){const c=document.createElement('canvas');c.width=im.width>>1;c.height=im.height>>1;c.getContext('2d').drawImage(im,0,0,c.width,c.height);im=c}
  const t=new T.Texture(im);t.colorSpace=T.SRGBColorSpace;t.flipY=false;t.anisotropy=yari?2:4;t.premultiplyAlpha=false;t.needsUpdate=true;return m[k]=t}
 const GL=`attribute vec4 aK;attribute float aB;attribute vec4 iA,iU;attribute vec3 iL,iS;
uniform vec3 uSo[2],uEl[2],uBoy,uKal;uniform vec4 uUa[2],uFa[2];uniform float uT,uC,uTur,uVar;varying vec4 vTon;varying float vBol;
vec3 donH(vec3 p,vec3 e,float w){float c=cos(w),s=sin(w);return p*c+cross(e,p)*s+e*dot(e,p)*(1.-c);}
void halkPoz(inout vec3 p,inout vec3 n){
 float f=iA.w,cs=smoothstep(.10+.55*fract(f*7.31),.34+.55*fract(f*7.31),uC),u=aK.z*2.-1.,w=abs(u),fr=abs(aK.w*2.-1.);
 float kR=iA.y,kL=iA.z;
 /* coşma: sakin duran kişinin yerini aynı kişinin sevinen hâli alır (uTur 1 ve 2); kollar aşağıdan yukarı kalkar, sonra sallanır */
 if(uTur>.5&&uVar>.5){float es=.16+.55*fract(f*7.31);if(uTur<1.5?uC>es:uC<=es){p=vec3(0.,-90.,0.);return;}
  if(uTur>1.5){float kl=1.-smoothstep(es,es+.10,uC),dl=uT*(6.2+fract(f*5.3)*2.4)+f*9.;kR=kl+(1.-kl)*(.055+.055*sin(dl));kL=kl+(1.-kl)*(.055+.055*sin(dl+.5+fract(f*3.1)*.9));}}
 if(w>.02){int i=u>0.?0:1;float k=u>0.?kR:kL;if(k>.001){vec4 F=uFa[i],U=uUa[i];p=donH(p-uEl[i],F.xyz,F.w*k*fr)+uEl[i];n=donH(n,F.xyz,F.w*k*fr);p=donH(p-uSo[i],U.xyz,U.w*k*w)+uSo[i];n=donH(n,U.xyz,U.w*k*w);}}
 /* baş: istenen yöne döner, kendi hâlinde de biraz oynar */
 float yw=(iA.x+.16*sin(uT*.31+f*40.)*sin(uT*.13+f*17.))*aK.x;p=donH(p-uBoy,vec3(0.,1.,0.),yw)+uBoy;n=donH(n,vec3(0.,1.,0.),yw);
 /* gövde: soluk ve ağırlık değiştirme */
 float gv=aK.y,s1=.012*sin(uT*.47+f*31.)*gv,s2=(.006*sin(uT*1.7+f*23.)+.05*cs)*gv;p=donH(p-uKal,vec3(0.,0.,1.),s1)+uKal;p=donH(p-uKal,vec3(1.,0.,0.),s2)+uKal;
 p.y+=abs(sin(uT*(4.6+f*1.8)+f*5.))*.13*cs*step(.42,fract(f*9.1));}
`;
 function malz(T,p,t,o,ort){
  const q=p.H.L[t],m=new T[o.std?'MeshStandardMaterial':'MeshLambertMaterial']({map:doku(T,p,o.yari),...(o.std?{roughness:.86,metalness:0}:{})}),v3=(a,i)=>new T.Vector3(a[i],a[i+1],a[i+2]),v4=(a,i)=>new T.Vector4(a[i],a[i+1],a[i+2],a[i+3]),R=q.kR,L=q.kL;if(o.std)m.envMapIntensity=o.cevre??.7;const cift=!o.lod;if(cift)m.side=T.DoubleSide; /* yakındaki kişide ceketin içi de çizilir (koyu): etek ile pantolon arasından arkası görünmez */
  /* uAna: üst giysinin ortalama rengi. Koyu ceketi açık renge boyarken dikişteki gömlek pikselleri de çarpılıp parlak çizgi oluyordu; ceketten çok açık piksel boyanmaz */
  const U={uSo:{value:[v3(R,0),v3(L,0)]},uEl:{value:[v3(R,3),v3(L,3)]},uUa:{value:[v4(R,6),v4(L,6)]},uFa:{value:[v4(R,10),v4(L,10)]},uBoy:{value:new T.Vector3(...q.J[3])},uKal:{value:new T.Vector3(...q.J[0])},uT:ort.uT,uC:ort.uC,uTur:{value:q.es!==undefined?2:o.esi&&o.esi.has(t)?1:0},uVar:ort.uVar||(ort.uVar={value:0}),uAna:{value:new T.Vector3(...(q.ana||[1,1,1]))}};
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=GL+s.vertexShader.replace('#include <beginnormal_vertex>','vec3 hP=position,hN=normal;halkPoz(hP,hN);vec3 objectNormal=hN;').replace('#include <begin_vertex>','vec3 transformed=hP;vBol=aB;vTon=aB<.5?vec4(vec3(iU.w),0.):aB<1.5?vec4(iU.xyz,1.):aB<2.5?vec4(iL,0.):aB<3.5?vec4(iS,0.):vec4(vec3(.62)+.66*fract(iA.w*vec3(37.1,53.7,71.3)),0.);');
   s.fragmentShader='varying vec4 vTon;varying float vBol;uniform vec3 uAna;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {float mk=mix(1.,clamp((1.-diffuseColor.a)*2.,0.,1.),vTon.w);mk*=1.-vTon.w*smoothstep(1.9,3.,dot(diffuseColor.rgb,vec3(.3,.6,.1))/max(.02,dot(uAna,vec3(.3,.6,.1))));diffuseColor.rgb*=mix(vec3(1.),vTon.rgb,mk);diffuseColor.a=1.;${cift?'if(!gl_FrontFacing){if(vBol<.5||vBol>2.5)discard;diffuseColor.rgb*=.62;}':''}}`)};
  m.customProgramCacheKey=()=>'halk3'+(o.std?'s':'l')+(cift?'2':'');return m}
 /* L: [{t,x,y,z,r,b,f,yaw,ust,alt,sac,ten}] — ust: '#..' ya da null. o: {lod,std,yari,golge,cevre} */
 function diz(T,p,L,o={}){
  const grup=new T.Group,ort=o.ort||{uT:{value:0},uC:{value:0}},yer=new Array(L.length),mt=new Map,m4=new T.Matrix4,q4=new T.Quaternion,ek=new T.Vector3(0,1,0),V=new T.Vector3,S=new T.Vector3,r1=new T.Color,mesh=[],bol={};L.forEach((k,i)=>(bol[k.t]??=[]).push(i));
  const lin=(h,a)=>{if(!h)return[1,1,1];r1.set(h);return[r1.r/Math.max(a[0],.02),r1.g/Math.max(a[1],.02),r1.b/Math.max(a[2],.02)].map(v=>Math.min(v,6))};
  for(const ts in bol){const t=+ts,ix=bol[ts],n=ix.length,q=p.tip[t],l=q.l[Math.min(o.lod||0,q.l.length-1)],g=new T.BufferGeometry,A=new Float32Array(n*4),U=new Float32Array(n*4),Lr=new Float32Array(n*3),Sr=new Float32Array(n*3);
   g.setAttribute('position',new T.BufferAttribute(l.p,3));g.setAttribute('normal',new T.BufferAttribute(l.n,3,true));g.setAttribute('uv',new T.BufferAttribute(l.u,2));g.setAttribute('aK',new T.BufferAttribute(l.w,4,true));g.setAttribute('aB',new T.BufferAttribute(l.b,1));g.setIndex(new T.BufferAttribute(l.t,1));
   const M=new T.InstancedMesh(g,malz(T,p,t,o,ort),n);M.frustumCulled=false;M.castShadow=!!o.golge;M.receiveShadow=!!o.golge;
   ix.forEach((i,k)=>{const a=L[i],b=a.b||1;m4.compose(V.set(a.x,a.y||0,a.z),q4.setFromAxisAngle(ek,a.r||0),S.set(b,b,b));M.setMatrixAt(k,m4);A.set([a.yaw||0,0,0,a.f??Math.random()],k*4);U.set([...lin(a.ust,q.ana),a.ten||1],k*4);Lr.set(a.alt||[1,1,1],k*3);Sr.set(a.sac||[1,1,1],k*3);yer[i]=[mesh.length,k]});
   const at=(ad,x,c,dy)=>{const e=new T.InstancedBufferAttribute(x,c);if(dy)e.setUsage(T.DynamicDrawUsage);g.setAttribute(ad,e);return e};M.userData.A=at('iA',A,4,1);at('iU',U,4);at('iL',Lr,3);at('iS',Sr,3);
   if(o.golge)M.customDepthMaterial=derin(T,M.material,ort);mesh.push(M);grup.add(M)}
  const yaz=(i,c,v)=>{const [m,k]=yer[i],a=mesh[m].userData.A;if(Math.abs(a.array[k*4+c]-v)>1e-4){a.array[k*4+c]=v;a.needsUpdate=true}};
  const sif=new T.Matrix4().makeScale(0,0,0),asil=new Map,gizle=(i,v)=>{const [m,k]=yer[i],M=mesh[m],a=M.instanceMatrix;if(!!v===asil.has(i))return;if(v){const o=new T.Matrix4;M.getMatrixAt(k,o);asil.set(i,o);M.setMatrixAt(k,sif)}else{M.setMatrixAt(k,asil.get(i));asil.delete(i)}a.needsUpdate=true};
  return{grup,mesh,ort,L,p,gizle,say:L.length,kare(t,c=0){ort.uT.value=t;ort.uC.value=c},yaw:(i,v)=>yaz(i,0,v),el:(i,v,sol)=>yaz(i,sol?2:1,v),
   /* kaldırılmış elin yeri ve ön kolun yönü (kendi ekseninde): elde tutulan pala için */
   elYeri(i,k){const q=p.H.L[L[i].t].kR,v=j=>new T.Vector3(q[j],q[j+1],q[j+2]),So=v(0),El=v(3),H=v(14),F=v(10),U=v(6),f=e=>{const a=e.clone().sub(El).applyAxisAngle(F,q[13]*k).add(El);return a.sub(So).applyAxisAngle(U,q[9]*k).add(So)},h=f(H),e=f(El);return{h,y:h.clone().sub(e).normalize()}},
   at(){for(const M of mesh){M.geometry.dispose();M.material.dispose();if(M.customDepthMaterial)M.customDepthMaterial.dispose();M.dispose()}}}}
 function derin(T,m,ort){const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),o=m.onBeforeCompile;d.onBeforeCompile=s=>{const y={uniforms:{},vertexShader:'',fragmentShader:''};o(y);Object.assign(s.uniforms,y.uniforms);s.vertexShader=GL+s.vertexShader.replace('#include <begin_vertex>','vec3 hP=position,hN=vec3(0.,1.,0.);halkPoz(hP,hN);vec3 transformed=hP;')};d.customProgramCacheKey=()=>'halk3d';return d}
  /* soğuk günde kısa kollu ya da gömlekli tipin yerine geçen (halk-a sırası) */
 const sogukT=t=>({0:1,2:8,4:7,5:14,9:7,13:11,15:12,16:11})[t]??t;
 /* iki paketten karışık küçük topluluk: t 100 ve üstü halk-w'den. kim(t): o tipin eklemleri */
 const karma=(T,p,w,L,o)=>{const g=new T.Group;for(const [q,l] of [[p,L.filter(k=>k.t<100)],[w,L.filter(k=>k.t>99).map(k=>({...k,t:k.t-100}))]])if(l.length)g.add(diz(T,q,l,o).grup);return{grup:g,kim:t=>t>99?w.H.L[t-100]:p.H.L[t]}};
 return{yukle,diz,hazir:ad=>HZ[ad]||null,doku,sogukT,karma}})();
/* ===== MÜZAYEDE SALONUNUN İZLEYİCİLERİ (31.12.2026) =====
   Halkanın çevresinde üç sıra koltuk; sekiz rakip sahip her zaman aynı yerinde oturur, gerisi öteki alıcılar. Baş atı izler, teklif veren numara palasını kaldırır.
   Teklif gelince köşede küçük bir yayın penceresi açılır: karşı kameradan teklif veren görünür. Oyuncunun kendi görünüşü ön sırada, koridorun sağındadır. ===== */
const SALON=(()=>{
 const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},OT=.455,KH=.543/* oturanın kalça ekleminin yerden yüksekliği: herkes aynı koltukta oturur, boyu ne olursa olsun */,MZ0=.2;
 /* köşesi yuvarlak kutu, köşe renkli */
 function kutular(T,L){const P=[],N=[],C=[],I=[],r9=new T.Color;for(const [w,h,d,x,y,z,ren,o={}] of L){const s=o.s||3,g=new T.BoxGeometry(w,h,d,s,s,s),p=g.attributes.position,r=Math.min(o.r??.04,w/2,h/2,d/2),b=P.length/3,c=Math.cos(o.a||0),q=Math.sin(o.a||0);r9.set(ren);
   for(let i=0;i<p.count;i++){const v=[p.getX(i),p.getY(i),p.getZ(i)],k=[w,h,d].map((e,j)=>Math.max(-e/2+r,Math.min(e/2-r,v[j]))),n=v.map((e,j)=>e-k[j]),l=Math.hypot(...n)||1,X=k.map((e,j)=>e+n[j]/l*r),nn=n.map(e=>e/l);const Y=X[1]*c-X[2]*q,Z=X[1]*q+X[2]*c,ny=nn[1]*c-nn[2]*q,nz=nn[1]*q+nn[2]*c;P.push(X[0]+x,Y+y,Z+z);N.push(nn[0],ny,nz);const k9=.78+.22*Math.max(0,ny);C.push(r9.r*k9,r9.g*k9,r9.b*k9)}
   for(const i of g.index.array)I.push(b+i);g.dispose()}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);return g}
 /* yuvarlak üst köşeli, yana doğru kavisli levha */
 function panel(T,w,h,d,r,bomb,n){const g=new T.BoxGeometry(w,h,d,n,n,2),p=g.attributes.position,cx=w/2-r,cy=h/2-r;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(Math.abs(x)>cx&&y>cy){const a=Math.abs(x)-cx,b=y-cy,l=Math.hypot(a,b);if(l>r){x=Math.sign(x)*(cx+a/l*r);y=cy+b/l*r}}const ke=Math.max(Math.abs(x)/(w/2),y>0?y/(h/2):0);z*=1-.45*Math.max(0,(ke-.86)/.14);p.setXYZ(i,x,y,z+bomb*(x/(w/2))**2)}g.computeVertexNormals();return g}
 function kur(q,p){
  const {T,sc,mobil}=q,S={yer:[],pala:[]},us=typeof AMR!=='undefined'&&AMR.on,rk=us?8:0,rn=q.rasgele(7411),SR=mobil?2:3,R=[5.65,6.75,7.85];
  /* koltuk yerleri: sıra, taraf, açı */
  for(let k=0;k<SR;k++){const a0=Math.asin(1.72/R[k]),da=.67/R[k];for(const s of [1,-1])for(let a=a0,n=0;a<(mobil?.80:1.16);a+=da,n++)S.yer.push({k,s,n,a:a*s,x:Math.sin(a*s)*R[k],z:MZ0+Math.cos(a)*R[k],y:k*.13,r:a*s+pi})}
  /* rakiplerin sabit yerleri: ilk iki sıra, iki tarafa dağılmış; [sıra, taraf, sıradaki yeri] */
  const RY=[[0,-1,1],[0,1,3],[0,-1,4],[1,-1,2],[1,1,1],[0,1,5],[1,-1,5],[1,1,4]],bul=(k,s,n)=>S.yer.find(y=>y.k===k&&y.s===s&&y.n===n);RY.forEach(([k,s,n],i)=>{const y=bul(k,s,n)||S.yer.find(y=>y.t===undefined&&y.k<2&&y.s===s);y.t=rk+i;y.rk=i});
  const ben=!mobil&&bul(0,1,0);if(ben)ben.ben=1;
  /* ötekiler: yan yana aynı kişi gelmez */
  const tip=p.tip.map((_,i)=>i).filter(i=>i<rk||i>=rk+8),kul={};for(const y of S.yer){if(y.t!==undefined||y.ben)continue;if(rn()>(y.k===0?.86:y.k===1?.78:.66))continue;const kom=S.yer.filter(o=>o.t!==undefined&&Math.hypot(o.x-y.x,o.z-y.z)<2.3).map(o=>o.t),A=tip.filter(i=>!kom.includes(i)).sort((a,b)=>(kul[a]||0)-(kul[b]||0)||rn()-.5);y.t=A[0]??tip[0];kul[y.t]=(kul[y.t]||0)+1}
  const RENK={koyu:['#1f2a4a','#2b2d33','#5d5f66','#6b4a33','#2f3a34'],acik:['#dfe8f4','#f2f2ef','#d9cfe0','#cfe0d2','#e7ddcb'],canli:['#6a1f2c','#1f2a4a','#2f4432','#1b5a78','#5a2a50']},parlak=a=>a[0]*.3+a[1]*.6+a[2]*.1;
  S.dolu=S.yer.filter(y=>y.t!==undefined);S.L=S.dolu.map(y=>{const q9=p.H.L[y.t],b=parlak(q9.ana),A=b>.45?RENK.acik:b<.06?RENK.koyu:RENK.canli,serbest=y.rk===undefined&&kul[y.t]>1;return{t:y.t,x:y.x,y:y.y+OT-(q9.oy??OT),z:y.z,r:y.r,f:rn(),b:1,ust:serbest&&rn()<.75?A[rn()*A.length|0]:null,sac:serbest&&rn()<.55?(k=>[k,k*.95,k*.88])(.42+rn()*.62):null,ten:serbest?.86+rn()*.2:1}});
  /* yan yana oturanların üstü aynı renk olmasın: rakipler sabit, komşuları ona göre giyinir */
  {const c9=new T.Color,lab=h=>{c9.set(h);return[c9.r,c9.g,c9.b].map(Math.cbrt)},ren=i=>{const l=S.L[i];return l.ust?lab(l.ust):p.H.L[l.t].ana.map(v=>Math.cbrt(Math.max(v,0)))},uz=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),Hr=[...RENK.koyu,...RENK.acik,...RENK.canli,'#7d7466','#8f6f45','#39525e'],bitti=new Set;
   S.dolu.forEach((y,i)=>{if(y.rk!==undefined)bitti.add(i)});const sira=S.dolu.map((_,i)=>i).filter(i=>!bitti.has(i));for(const i of sira){const y=S.dolu[i],K=[...bitti].filter(j=>Math.hypot(S.dolu[j].x-y.x,S.dolu[j].z-y.z)<1.75).map(ren),en=c=>K.length?Math.min(...K.map(k=>uz(k,c))):9;if(en(ren(i))<.17){const A=Hr.map(h=>[h,en(lab(h))+rn()*.10]).sort((a,b)=>b[1]-a[1]);S.L[i].ust=A[rn()*3|0][0]}bitti.add(i)}}
  S.H=HALK3.diz(T,p,S.L,{std:1,lod:mobil?1:0,yari:mobil,cevre:.55});sc.add(S.H.grup);
  /* koltuklar: kavisli ceviz sırt kabuğu, döşemeli oturak ve sırt, dökme demir yanlar */
  {const kad='#5b1420',ah='#4a2b18',ka='#14100d',n=S.yer.length,o=new T.Object3D,koy=(g,m)=>{const M=new T.InstancedMesh(g,m,n);S.yer.forEach((y,i)=>{o.position.set(y.x,y.y,y.z);o.rotation.set(0,y.r,0);o.updateMatrix();M.setMatrixAt(i,o.matrix)});M.frustumCulled=false;M.receiveShadow=true;sc.add(M);return M};
   const g=kutular(T,[[.50,.13,.46,0,OT-.065,.05,kad,{r:.055,s:mobil?3:6}],[.05,.042,.36,-.290,.652,.03,ah,{r:.018,s:2}],[.05,.042,.36,.290,.652,.03,ah,{r:.018,s:2}],[.030,.40,.05,-.290,.43,.16,ka,{r:.010,s:1}],[.030,.40,.05,.290,.43,.16,ka,{r:.010,s:1}],[.030,.62,.07,-.290,.33,-.17,ka,{r:.010,s:1}],[.030,.62,.07,.290,.33,-.17,ka,{r:.010,s:1}],[.10,.035,.40,-.290,.018,-.02,ka,{r:.012,s:1}],[.10,.035,.40,.290,.018,-.02,ka,{r:.012,s:1}],[.46,.05,.34,0,OT-.155,.04,ka,{r:.02,s:1}]]),d=panel(T,.50,.60,.075,.13,.030,mobil?8:14),dc=[];
   {const r9=new T.Color(kad),P=d.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i),k=.80+.24*Math.max(0,y/.3)*.5+(Math.abs(Math.sin(P.getX(i)*31.4))>.985?-.16:0);dc.push(r9.r*k,r9.g*k,r9.b*k)}d.setAttribute('color',new T.Float32BufferAttribute(dc,3))}d.deleteAttribute('uv');d.rotateX(-.16);d.translate(0,OT+.285,-.232);
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});m.envMapIntensity=.42;koy(g,m);koy(d,m);
   const t=q.tex(256,512,(c,w,h)=>{const r=q.rasgele(733);c.fillStyle='#5a3520';c.fillRect(0,0,w,h);for(let i=0;i<240;i++){const x=r()*w,k=r(),s9=(r()-.5)*34;c.strokeStyle=k<.55?`rgba(28,13,6,${.10+r()*.22})`:`rgba(196,126,74,${.05+r()*.13})`;c.lineWidth=.6+r()*3;c.beginPath();c.moveTo(x,0);c.bezierCurveTo(x+s9,h*.3,x-s9,h*.7,x+s9*.4,h);c.stroke()}}),mk=q.std(0xffffff,{map:t,roughness:.36});mk.envMapIntensity=.75;const k=panel(T,.555,.66,.016,.15,.034,mobil?8:14);k.rotateX(-.16);k.translate(0,OT+.270,-.292);koy(k,mk);
   /* sıra numarası: pirinç plaka */
   if(!mobil){const pr=q.std(0xc19a55,{metalness:1,roughness:.34}),e=new T.CylinderGeometry(.026,.026,.006,20);e.rotateX(pi/2-.16);e.translate(0,OT+.470,-.345);koy(e,pr)}}
  /* sıraların basamakları ve halının kenarı */
  {const hal=q.std(0x2a1216,{roughness:.96});for(let k=0;k<SR;k++){const g=new T.CylinderGeometry(R[k]+(k===SR-1?1.3:.56),R[k]+(k===SR-1?1.3:.56),.13*k+.02,72,1,false,-1.30,2.60);if(k===0)continue;const h=new T.RingGeometry(R[k]-.56,R[k]+(k===SR-1?1.6:.56),72,1,-pi/2-1.30,2.60),m=q.put(h,hal,0,y0(k),MZ0);m.rotation.x=-pi/2;m.receiveShadow=true;const f=q.put(new T.CylinderGeometry(R[k]-.56,R[k]-.56,.13,72,1,true,-1.30,2.60),q.std(0x1a0c0e,{roughness:.9,side:T.DoubleSide}),0,y0(k)-.065,MZ0);f.receiveShadow=true;g.dispose()}
   const h=new T.RingGeometry(4.95,R[0]+.56,72,1,-pi/2-1.30,2.60),m=q.put(h,hal,0,.012,MZ0);m.rotation.x=-pi/2;m.receiveShadow=true}
  function y0(k){return k*.13+.004}
  /* halkayı ayıran alçak parmaklık: ceviz dikmeler, pirinç küpeşte */
  {const RB=4.72,n=mobil?22:34,A=1.30,ce=q.std(0x3a2213,{roughness:.45}),pr=q.std(0xb98d45,{metalness:1,roughness:.32});pr.envMapIntensity=1;const I=new T.InstancedMesh(new T.CylinderGeometry(.020,.026,.62,8),ce,n+1),o=new T.Object3D;for(let i=0;i<=n;i++){const a=-A+2*A*i/n;o.position.set(Math.sin(a)*RB,.31,MZ0+Math.cos(a)*RB);o.updateMatrix();I.setMatrixAt(i,o.matrix)}I.castShadow=true;I.frustumCulled=false;sc.add(I);for(const [y,r,mt] of [[.63,.030,pr],[.34,.014,ce],[.05,.030,ce]]){const t=q.put(new T.TorusGeometry(RB,r,8,90,2*A),mt,0,y,MZ0);t.rotation.set(pi/2,0,pi/2-A);t.castShadow=y>.5}}
  /* karşı duvar yalnız yayın penceresinde görünür */
  {const g=new T.CylinderGeometry(10.6,10.6,6,48,1,true,-1.5,3.0),t=q.tex(1024,512,(c,w,h)=>{c.fillStyle='#1c120c';c.fillRect(0,0,w,h);const n=16;for(let i=0;i<n;i++){const x=i/n*w,u=w/n;const gr=c.createRadialGradient(x+u/2,h*.44,4,x+u/2,h*.44,u*1.5);gr.addColorStop(0,'rgba(255,196,120,.62)');gr.addColorStop(.25,'rgba(210,130,66,.25)');gr.addColorStop(1,'rgba(120,70,30,0)');c.fillStyle='rgba(74,45,26,.85)';c.fillRect(x+6,h*.12,u-12,h*.62);c.strokeStyle='rgba(190,130,80,.25)';c.lineWidth=2;c.strokeRect(x+12,h*.15,u-24,h*.56);if(i%2){c.fillStyle=gr;c.fillRect(x-u,0,u*3,h);c.fillStyle='#ffe2b0';c.fillRect(x+u/2-5,h*.38,10,h*.09)}}}),m=new T.MeshBasicMaterial({map:t,side:T.BackSide,toneMapped:true}),o=q.put(g,m,0,3,MZ0);o.layers.set(1)}
  /* numara palaları: iki tane, sırayla kullanılır */
  const palaKur=()=>{const k=new T.Group,c=document.createElement('canvas');c.width=128;c.height=160;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.MeshStandardMaterial({map:t,roughness:.6});m.envMapIntensity=.5;for(const a of [0,pi]){const e=new T.Mesh(new T.PlaneGeometry(.150,.188),m);e.rotation.y=a;e.position.set(0,.205,a?-.002:.002);k.add(e)}const s=new T.Mesh(new T.CylinderGeometry(.008,.010,.205,10),q.std(0x3a2213,{roughness:.5}));s.position.y=.022;k.add(s);k.visible=false;sc.add(k);return{k,c,t,no:-1,i:-1}};S.pala=[palaKur(),palaKur()];
  S.RK={};S.RH={};if(!mobil){S.pala[1].k.traverse(o=>o.layers.set(2));rakipIndir(q,S,us)}if(ben)kendin(q,S,ben);kollar(q,S,us);return S}
 /* teklif verirken eli kalkık hâlleri ayrı ayrı benzetildi (kisi/halk-kt, halk-ku): el kalkınca oturan hâlinin yerine geçer */
 async function kollar(q,S,us){try{const p=await HALK3.yukle(us?'halk-ku':'halk-kt');if(q.bitti)return;const D=S.dolu.filter(y=>y.rk!==undefined);S.KY=D.map(y=>y.rk);S.K=HALK3.diz(q.T,p,D.map(y=>({t:y.rk,x:y.x,y:y.y+OT-(p.H.L[y.rk].oy??OT),z:y.z,r:y.r,f:S.L[S.dolu.indexOf(y)].f})),{std:1,lod:q.mobil?1:0,yari:q.mobil,cevre:.55});D.forEach((_,i)=>S.K.gizle(i,1));q.sc.add(S.K.grup);S.kk=-1}catch(e){console.warn('Eli kalkık alıcılar',e)}}
 /* oyuncunun kendi görünüşü: oturmuş, sağ eli kalkabilir */
 async function kendin(q,S,y){try{const g=await KISI.hazirla(kimGor(G.kim||{}));if(q.bitti)return;const k=KISI.kur(q.T,g,{ekuri:[G.silk1||'#b3202c',G.silk2||'#f2f2ef'],kavra:true});k.kok.scale.setScalar(k.olc);const K=new q.T.Group;K.add(k.kok);K.position.set(y.x+Math.sin(y.r)*.335,y.y,y.z+Math.cos(y.r)*.335);K.rotation.y=y.r;q.sc.add(K);S.ben={k,K,y,el:0,olc:k.olc}}catch(e){console.warn('Salondaki sahip',e)}}
 /* oturan sahibin duruşu: teklif verirken palayı gerçekten kavrar; sap avucun içinden geçer, el kalkarken pala dikilir. b: {k,olc,bak}, u: elin kalkışı */
 function otur(S,b,g,u,eg=0){const o=1/b.olc,h=v=>v.map(x=>x*o),kar=(a,c)=>a.map((v,i)=>v+(c[i]-v)*u),p={t:g,o:1.7+eg*9,ag:0,com:{x:0,y:b.k.J.bkok[1]-b.k.taban-KH*o,z:-.40},gov:[eg,-.03],bas:[(b.bak||0)-eg,.05],L:{h:h([.285,.698,-.205+eg*.6]),y:[.25,-.8,-.7],av:[-.05,-1,0]},R:{h:h(kar([-.285,.698,-.205],[-.33,1.40,.10])),y:kar([-.25,-.8,-.7],[-.7,-.4,-.2]),av:kar([.05,-1,0],[.2,.1,.9])}};
  b.sap=null;if(b.k.kavra)b.k.kavra.value.set(.12,.12+.88*Math.min(1,u*4));
  if(u>.02&&b.k.kavra){const V=b.v9||(b.v9=[0,1].map(()=>S.pala[0].k.position.clone()));V[0].set(...h(kar([-.285,.722,-.115],[-.33,1.42,.12])));V[1].set(.10-.06*u,.35+.65*u,.94-.88*u).normalize();b.k.sapla(p,'R',V[0],V[1],{y:p.R.y,tur:4})}
  b.k.dur(p);if(u>.02)b.sap=b.k.sap('R')}
 function benDur(S,g){const b=S.ben;if(!b)return;b.bak=S.bakBen||0;otur(S,b,g,b.el)}
 /* palayı kişinin kavradığı sapa oturtur; yüzü kürsüye bakar */
 function palaTut(T,P,b,r){const M=b.k.I.kok.matrixWorld,Y=b.sap.d.clone().transformDirection(M),Z=new T.Vector3(Math.sin(r),0,Math.cos(r));Z.addScaledVector(Y,-Z.dot(Y)).normalize();P.k.position.copy(b.sap.o).applyMatrix4(M);P.k.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3().crossVectors(Y,Z),Y,Z))}
 /* RAKİPLERİN GERÇEK GÖRÜNÜŞÜ (1.1.2027): salondaki herkes hafif modeldir; yayın penceresi açılınca teklif veren rakip, yüzü ve giysisiyle ayrıntılı kişi olarak çizilir.
    Ayrıntılı kişi yalnız pencerede görünür (2. katman). Giysiler sırayla arka planda iner, kişi ilk teklifinde kurulur, salon kapanınca silinir. 0-7 Türkiye, 8-15 Amerika (EZ sırası) */
 const RG=[{c:'k',y:0.82,k:0.12,b:-0.2,t:1.4,s:'kut',sr:'#d9d5cd',u:'ceket',ur:'#6a1f2c',ud:0,g:'#f2f4f7',a:'kumas',ar:'#2b2d33',p:'klasik',f:{burunBoy:0.2,dudak:-0.3,yanak:0.2}},{c:'e',y:0.68,k:0.8,b:0.2,t:2.4,s:'acik',sr:'#5b554e',sk:'biyik',u:'ceket',ur:'#6b4a33',ud:2,g:'#dfe8f4',a:'kumas',ar:'#2b2d33',p:'klasik',f:{yuzDolgun:0.8,burunEn:0.5,ceneEn:0.5,kasAci:-0.3}},{c:'e',y:0.24,k:-0.12,b:0.5,t:2,s:'cok',sr:'#14100e',sk:'kirli',u:'takim',ur:'#1f2a4a',ud:1,g:'#f2f4f7',bo:'kravat',br:'#6a1f2c',p:'klasik',l:'gunes',f:{ceneEn:0.3,ceneCik:0.3,yanak:-0.4}},{c:'e',y:0.95,k:0.05,b:-0.3,t:3,s:'kisa',sr:'#d9d5cd',sk:'biyik',u:'kazak',ur:'#2f4432',a:'kumas',ar:'#5d5f66',p:'bagcik',h:'kasket',hr:'#5b5348',f:{burunBoy:0.6,yanak:-0.5,kulak:0.5}},{c:'k',y:0.18,k:-0.25,b:0.3,t:1.8,s:'kuyruk',sr:'#4a2c1a',u:'ceket',ur:'#5d5f66',ud:0,g:'#f2f4f7',a:'kumas',ar:'#1f2a4a',p:'klasik',l:'kemik',f:{elmacik:0.3,ceneEn:-0.2}},{c:'e',y:0.46,k:0.02,b:0.1,t:2.2,s:'yan',sr:'#4a4038',sk:'kirli',u:'mont',ur:'#2f4432',a:'kot',p:'bot',l:'kemik',f:{kafaEn:-0.2,burunKemer:0.4}},{c:'e',y:0.4,k:-0.65,b:-0.95,t:2.8,s:'ucnum',sr:'#2a1a11',u:'polo',ur:'#2f4432',a:'kot',p:'spor',f:{ceneEn:0.4,elmacik:0.6,yanak:-0.6}},{c:'e',y:0.05,k:0.06,b:0.6,t:2,s:'kisa',sr:'#14100e',sk:'top',u:'ceket',ur:'#111318',g:'#111318',a:'kot',p:'spor',f:{burunBoy:-0.3,ceneCik:0.4,dudak:0.2}},{c:'e',y:0.56,k:0.42,b:0.1,t:1.6,s:'yok',u:'takim',ur:'#5d5f66',g:'#dfe8f4',bo:'kravat',br:'#1f2a4a',p:'klasik',f:{yuzDolgun:0.4,kafaEn:0.4}},{c:'k',y:0.5,k:0.3,b:-0.1,t:1.5,s:'bob',sr:'#8a3a1c',u:'kruvaze',ur:'#1f2a4a',a:'kumas',ar:'#1f2a4a',p:'klasik',f:{yuzDolgun:0.4}},{c:'e',y:0.34,k:0.22,b:0.2,t:2.3,s:'kisa',sr:'#2a1a11',sk:'kirli',u:'gomlek',ur:'#dfe8f4',a:'kumas',ar:'#1f2a4a',p:'bagcik',f:{burunEn:0.3}},{c:'k',y:0.1,k:-0.3,b:0.4,t:1,s:'uzun',sr:'#c79a5b',u:'gomlek',ur:'#f2f2ef',a:'kot',p:'spor',f:{dudak:0.3}},{c:'e',y:0.78,k:0.38,b:-0.1,t:1.3,s:'acik',sr:'#d9d5cd',u:'kruvaze',ur:'#2b2d33',bo:'kravat',br:'#6a1f2c',p:'klasik',l:'kemik',f:{yuzDolgun:0.5,burunUc:0.4}},{c:'e',y:0.12,k:0.34,b:0.3,t:2.6,s:'kivir',sr:'#14100e',u:'kazak',ur:'#6a1f2c',a:'kot',p:'spor',f:{burunBoy:0.3}},{c:'k',y:0.7,k:0.5,b:-0.4,t:1.8,s:'orgu',sr:'#8b8782',u:'ceket',ur:'#2f4432',ud:2,a:'kumas',ar:'#6b4a33',p:'klasik',f:{yuzDolgun:0.6}},{c:'e',y:0.6,k:-0.2,b:0.5,t:1.7,s:'kisa',sr:'#8b8782',u:'ceket',ur:'#b89f7a',ud:3,g:'#f2f2ef',a:'kumas',ar:'#6b4a33',p:'bagcik',h:'fotr',hr:'#b89f7a',f:{burunBoy:0.5,burunKemer:0.5}}],RGUL=[0.25, 0.05, 0.55, 0.1, 0.25, 0.35, 0.2, 0.5, 0.05, 0.3, 0.45, 0.4, 0.5, 0.1, 0.35, 0.2];
 async function rakipIndir(q,S,us){await new Promise(r=>setTimeout(r,3500));for(const y of S.dolu.filter(y=>y.rk!==undefined).sort((a,b)=>a.k-b.k)){if(q.bitti)return;try{S.RH[y.rk]=await KISI.hazirla(KISI.temiz(RG[(us?8:0)+y.rk]))}catch(e){return}}}
 function rakip(q,S,rk,y){let b=S.RK[rk];if(b)return b;const g=S.RH&&S.RH[rk];if(!g)return null;
  try{const k=KISI.kur(q.T,g,{ekuri:['#b3202c','#f2f2ef'],kavra:true}),K=new q.T.Group;k.kok.scale.setScalar(k.olc);K.add(k.kok);K.position.set(y.x+Math.sin(y.r)*.335,y.y,y.z+Math.cos(y.r)*.335);K.rotation.y=y.r;K.traverse(o=>{o.layers.set(2);o.receiveShadow=o.castShadow=false});q.sc.add(K);
   return S.RK[rk]={k,K,y,olc:k.olc,gul:RGUL[rk+(typeof AMR!=='undefined'&&AMR.on?8:0)]}}catch(e){console.warn('Ayrıntılı rakip',e);S.RH[rk]=null;return null}}
 const NO=[27,8,51,14,36,63,5,90,42];
 function palaYaz(P,no){if(P.no===no)return;P.no=no;const x=P.c.getContext('2d');x.fillStyle='#f4f1e6';x.fillRect(0,0,128,160);x.strokeStyle='#8a1a24';x.lineWidth=9;x.strokeRect(8,8,112,144);x.fillStyle='#15181c';x.textAlign='center';x.textBaseline='middle';x.font='800 88px "ATM Dar",Arial';x.fillText(String(no),64,86);P.t.needsUpdate=true}
 /* her kare. L: satıştaki at, g: saniye, s: salon saati */
 function kare(q,S,g,s,L,z){
  S.H.kare(g);const T=q.T,hx=q.at&&q.at.k.visible?q.at.k.position.x-.9:0,hz=q.at?q.at.k.position.z:-1.5,v=S.v9||(S.v9=new T.Vector3);
  /* yeni teklif: kim? */
  if(L){const n=L.tek.length,an=L.k+'_'+n;if(S.an!==an){const ilk=S.an===undefined;S.an=an;if(n&&!ilk){const m=L.kim;S.tek={t:g,rk:mzYapay(m)?+m[1]:-1,ben:m===z.ben,m,f:L.fiyat}}else if(!n)S.tek=null}
   if(L.bit&&S.sat!==L.k){S.sat=L.k;if(L.kim!==null)S.tek={t:g,rk:mzYapay(L.kim)?+L.kim[1]:-1,ben:L.kim===z.ben,m:L.kim,f:L.fiyat,sat:1}}}
  const e=S.tek,yas=e?g-e.t:99,kalk=e&&!e.sat?yum(yas/.30)*(1-yum((yas-1.7)/.45)):0,ak=e&&e.rk>=0?S.dolu.findIndex(y=>y.rk===e.rk):-1;
  if(S.ak!==ak){if(S.ak>=0)S.H.el(S.ak,0);S.ak=ak}if(ak>=0)S.H.el(ak,kalk);
  {const kk=S.K&&ak>=0&&kalk>.90?S.KY.indexOf(e.rk):-1;if(S.K){S.K.kare(g);if(S.kk!==kk){if(S.kk>=0){S.K.gizle(S.kk,1);S.H.gizle(S.ki,0)}if(kk>=0){S.K.gizle(kk,0);S.H.gizle(ak,1);S.ki=ak}S.kk=kk}}}if(S.ben){S.ben.el=e&&e.ben?kalk:0}
  const tx=e&&yas<1.5?ak>=0?S.dolu[ak]:e.ben&&S.ben?S.ben.y:null:null;
  /* baş: ata bakar; yakınındaki teklif verirse ona döner. Saniyede on kez yeter */
  if(g-(S.bt||0)>.1){S.bt=g;S.dolu.forEach((y,i)=>{let ux=hx-y.x,uz=hz-y.z;if(tx&&tx!==y&&Math.hypot(tx.x-y.x,tx.z-y.z)<2.6&&S.L[i].f>.25){ux=tx.x-y.x;uz=tx.z-y.z}let a=Math.atan2(ux,uz)-y.r;a=Math.atan2(Math.sin(a),Math.cos(a));a=Math.max(-.95,Math.min(.95,a*.85));y.yw=(y.yw??a)+(a-(y.yw??a))*.16;S.H.yaw(i,y.yw);if(S.K&&y.rk!==undefined)S.K.yaw(S.KY.indexOf(y.rk),y.yw)});if(S.ben){const y=S.ben.y;let a=Math.atan2(hx-y.x,hz-y.z)-y.r;S.bakBen=Math.max(-.7,Math.min(.7,Math.atan2(Math.sin(a),Math.cos(a))*.8))}}
  if(S.ben){benDur(S,g)}
  /* pala */
  const P=S.pala[0];P.k.visible=kalk>.25;if(P.k.visible){if(ak>=0){const y=S.dolu[ak],l=S.L[ak],Kq=S.kk>=0?S.K.p.H.L[S.KY[S.kk]]:null,{h,y:yo}=Kq&&Kq.av?{h:new T.Vector3(...Kq.av),y:new T.Vector3(...Kq.pal)}:S.H.elYeri(ak,kalk),ly=Kq?S.K.L[S.kk].y:l.y,c=Math.cos(y.r),n=Math.sin(y.r);palaYaz(P,NO[e.rk]);P.k.position.set(l.x+h.x*c+h.z*n,ly+h.y,l.z-h.x*n+h.z*c).addScaledVector(v.set(yo.x*c+yo.z*n,yo.y,-yo.x*n+yo.z*c),Kq?-.045:.055);P.k.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());P.k.rotateY(y.r)}else if(S.ben&&e.ben){const b=S.ben;b.K.updateMatrixWorld(true);palaYaz(P,1);if(b.sap)palaTut(T,P,b,b.y.r);else{v.set(...b.k.I.avuc.R).applyMatrix4(b.k.I.kok.matrixWorld);P.k.position.copy(v);P.k.position.y+=.02;P.k.rotation.set(0,b.y.r,0)}}else P.k.visible=false}
  /* yayın penceresi */
  const hd=e?ak>=0?S.dolu[ak]:e.ben&&S.ben?S.ben.y:null:null,goster=hd&&yas<(e.sat?3.4:2.7);S.pip=goster?{y:hd,e,yas,ak,kalk,g}:null}
 /* küçük pencereyi çizer: [sol, üst, en, boy] css pikseli */
 function pencere(q,S,kutu){const d=q.kap.parentNode.querySelector('.mzPip');if(!S||!S.pip||!kutu){if(d&&!d.hidden)d.hidden=true;return}const {y,e,yas,ak,kalk,g}=S.pip,T=q.T,[x,u,w,h]=kutu,fx=Math.sin(y.r),fz=Math.cos(y.r),c=S.cam||(S.cam=new T.PerspectiveCamera(27,1,.3,40)),kay=.42*(y.s>0?-1:1),b=yas*.05;
  c.layers.enable(1);c.aspect=w/h;c.position.set(y.x+fx*(2.35-b)+fz*kay,y.y+1.40,y.z+fz*(2.35-b)-fx*kay);c.lookAt(y.x+fx*.15,y.y+1.10,y.z+fz*.15);c.updateProjectionMatrix();
  if(d){if(d.hidden)d.hidden=false;const st=x+','+u+','+w+','+h;if(S.pk!==st){S.pk=st;d.style.cssText='left:'+x+'px;top:'+u+'px;width:'+w+'px;height:'+h+'px'}const R=e.rk>=0&&EZ.L()[e.rk],ad=e.ben?((G.kim||{}).ad||G.stable):R?R.s:'',alt=e.sat?e.ben?'Senin oldu':R?'"'+R.a+'"':'Satıldı':fmt(e.f),m=ad+'|'+alt;if(S.pm!==m){S.pm=m;d.lastElementChild.innerHTML='<b>'+escH(ad)+'</b><span>'+escH(alt)+'</span>'}}
  const r=q.ren,H=q.kap.parentNode.clientHeight,oto=r.shadowMap.autoUpdate,I=q.isik,es=I&&[I.ana.intensity,I.kenar.intensity,I.yari.intensity,I.kenar.position.clone(),I.kenar.target.position.clone(),r.toneMappingExposure];if(I){I.ana.intensity=1.7;I.kenar.intensity=2.7;I.yari.intensity=1.25;I.kenar.position.set(y.x+fx*3.2-fz*1.5*(y.s>0?-1:1),y.y+2.45,y.z+fz*3.2+fx*1.5*(y.s>0?-1:1));I.kenar.target.position.set(y.x,y.y+1.0,y.z);I.kenar.updateMatrixWorld();I.kenar.target.updateMatrixWorld();r.toneMappingExposure=1.12}/* teklif veren rakip: sade modeli gizlenir, yerine ayrıntılısı çizilir */
  const D9=ak>=0&&S.RK?rakip(q,S,e.rk,y):null,kv9=S.kk>=0,P9=S.pala[0].k,g9=P9.visible;if(D9){D9.bak=y.yw||0;otur(S,D9,g,e.sat?0:kalk,(e.rk%5-2)*.022);if(D9.k.canli){const c9=(g*.31+e.rk*.17)%1;D9.k.canli.kap.value=c9<.045?Math.sin(c9/.045*Math.PI):0;D9.k.canli.gul.value=Math.min(1,D9.gul+(e.sat?.45:.12*kalk))}D9.K.updateMatrixWorld(true);const Q=S.pala[1];Q.k.visible=!!D9.sap&&kalk>.25&&!e.sat;if(Q.k.visible){palaYaz(Q,NO[e.rk]);palaTut(T,Q,D9,y.r);Q.k.updateMatrixWorld(true)}for(const i in S.RK)S.RK[i].K.visible=S.RK[i]===D9;P9.visible=false;kv9?S.K.gizle(S.kk,1):S.H.gizle(ak,1);c.layers.enable(2)}else c.layers.disable(2);
  /* ön sıradakiler pencerede görüntüyü kapatmasın */
  const on9=[];if(ak>=0)S.dolu.forEach((o,i)=>{if(i!==ak&&o.k<y.k&&Math.hypot(o.x-y.x,o.z-y.z)<1.9){S.H.gizle(i,1);on9.push(i)}});const bg9=S.ben&&!e.ben&&S.ben.y.k<y.k&&Math.hypot(S.ben.y.x-y.x,S.ben.y.z-y.z)<1.9&&S.ben.K.visible;if(bg9)S.ben.K.visible=false;
  r.shadowMap.autoUpdate=false;r.setScissorTest(true);r.setViewport(x,H-u-h,w,h);r.setScissor(x,H-u-h,w,h);r.render(q.sc,c);r.setScissorTest(false);r.setViewport(0,0,q.kap.parentNode.clientWidth,H);if(D9){P9.visible=g9;kv9?S.K.gizle(S.kk,0):S.H.gizle(ak,0)}for(const i of on9)S.H.gizle(i,0);if(bg9)S.ben.K.visible=true;r.shadowMap.autoUpdate=oto;if(I){I.ana.intensity=es[0];I.kenar.intensity=es[1];I.yari.intensity=es[2];I.kenar.position.copy(es[3]);I.kenar.target.position.copy(es[4]);r.toneMappingExposure=es[5];I.kenar.updateMatrixWorld();I.kenar.target.updateMatrixWorld()}}
 function kapat(q,S){q.bitti=1;if(!S)return;try{S.H.at();if(S.K)S.K.at();if(S.ben)S.ben.k.at();for(const i in S.RK||{})S.RK[i].k.at()}catch(e){}}
 return{kur,kare,pencere,kapat}})();
window.HALK3=HALK3;window.SALON=SALON;
/* ===== SOLUK BUĞUSU (31.12.2026): soğuk havada burundan çıkan buğu =====
   Koşuda ve sabah galobunda ayrı bir sistem var; bu modül padok, hara avlusu ve ana menünün sabah sahnesi içindir. Hareket ekran kartında hesaplanır. */
const NEFES=(()=>{
 /* soğuk mu: kış ayları ya da kar yağan gün */
 const soguk=(gun,pist)=>{try{return mevsimOf(gun??G.day)===0||typeof karli==='function'&&!!karli(gun??G.day,pist??0)}catch(e){return false}};
 function kur(T,sc,n=64,o={}){
  const g=new T.InstancedBufferGeometry,q=new T.PlaneGeometry(1,1),P=new Float32Array(n*4).fill(-99),V=new Float32Array(n*4);g.index=q.index;g.setAttribute('position',q.attributes.position);const a=new T.InstancedBufferAttribute(P,4),b=new T.InstancedBufferAttribute(V,4);a.setUsage(T.DynamicDrawUsage);b.setUsage(T.DynamicDrawUsage);g.setAttribute('aP',a);g.setAttribute('aV',b);g.instanceCount=n;
  const U={zm:{value:0},renk:{value:new T.Color(o.renk??0xeef3f7)},guc:{value:o.guc??.46}},m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:U,
   vertexShader:`attribute vec4 aP,aV;uniform float zm;varying vec2 vK;varying vec3 vH;
void main(){vK=position.xy;float o=1.05+.45*fract(aV.w*7.3),t=(zm-aP.w)/o;if(t<0.||t>1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float s=t*o;vec3 p=aP.xyz+aV.xyz*(1.-exp(-3.2*s))/3.2+vec3(.05*sin(aV.w*19.+s*2.),.10*s+.10*s*s,.05*cos(aV.w*23.+s*2.));
 vec4 mv=viewMatrix*vec4(p,1.);float d=aV.w*6.28+s*.7,c=cos(d),n=sin(d);mv.xy+=mat2(c,n,-n,c)*position.xy*mix(.05,.42+.20*fract(aV.w*3.7),sqrt(t))*${(o.boy??1).toFixed(2)};vH=vec3((1.-t)*(1.-t)*smoothstep(0.,.07,t),aV.w,t);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`precision highp float;varying vec2 vK;varying vec3 vH;uniform vec3 renk;uniform float guc;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float g1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
void main(){float r=length(vK)*2.,n=g1(vK*3.2+vH.y*37.)*.62+g1(vK*7.5+vH.y*91.)*.38,a=vH.x*guc*(1.-smoothstep(.05,1.,r+.62*(n-.42)));if(a<.004)discard;gl_FragColor=vec4(renk,a);
 #include <colorspace_fragment>
}`}),M=new T.Mesh(g,m);M.frustumCulled=false;M.renderOrder=6;sc.add(M);let i=0;const p0=new T.Vector3,p1=new T.Vector3,dn=[];
  const cik=(x,y,z,vx,vy,vz,t)=>{const k=i*4;P[k]=x;P[k+1]=y;P[k+2]=z;P[k+3]=t;V[k]=vx;V[k+1]=vy;V[k+2]=vz;V[k+3]=Math.random();i=(i+1)%n;a.needsUpdate=b.needsUpdate=true};
  return{M,cik,/* a: at modeli (S.yap), k: sıra, t: saniye, hiz: solunum sıklığı */
   at(a,k,t,hiz=.42){const d=dn[k]||(dn[k]={s:-9}),f=(t*hiz+k*.377)%1;if(f>.36||t-d.s<.075&&t>=d.s)return;d.s=t;for(const s of [-1,1]){p0.set(...a.noktaTasi('kafa',[s*.052,1.668,1.712])).applyMatrix4(a.kok.matrixWorld);p1.set(...a.noktaTasi('kafa',[s*.115,1.560,1.800])).applyMatrix4(a.kok.matrixWorld).sub(p0).normalize();const h=1.05+.5*Math.random();cik(p0.x,p0.y,p0.z,p1.x*h,p1.y*h,p1.z*h,t+Math.random()*.03)}},
   kare(t){U.zm.value=t},sil(){sc.remove(M);g.dispose();m.dispose()}}}
 return{soguk,kur}})();
window.NEFES=NEFES;
const HALKA=(()=>{
 let A=null,istek=0;
 const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),HIZ=1.55,ADIM=1.86,GIR=7.0,DUR0=1.25,KALK=.9,GEN0=.33,FAZ0=.22; /* DUR0, KALK: durma ve kalkma süresi; GEN0, FAZ0: ayakta dururken bacakların açıklığı ve yeri (dört bacak da görünür) */
 /* yavaşlayan atın adımı da kısalır, ayak yerde kaymaz: hız oranı u iken adım boyu GEN0+(1-GEN0)u; duruşa dek kalan döngü */
 const kalanFaz=(u,sure)=>HIZ*sure/ADIM*(u/(1-GEN0)-GEN0/(1-GEN0)**2*Math.log((GEN0+(1-GEN0)*u)/GEN0));
 /* jokey ve eyer yokken gövdenin kuytusu yeniden hesaplandı (gorsel3/halka): ayrıntı düzeyi başına köşe farkları */
 const KUYTU=['eNrtfQdwFEfT6EqInIMB40ROBkeMMeDPmChyBgewsQ3Y2MYEY5ICIAkQIEDkLBDKOed4ylk66XTK4U53upzz3YbXsyeBsMH1v6/qvapX79qwtzvT0zPd09PT09usKYrEKYpUUQAWqUIoVmiI4vp6PXnxYUIBo6atnbpx/VvlkgPeOoq6FlqMU+QGR5fGG+0KnFq3kdyx3dUjXm3JIVyPb8gjqdp1O1sox3xjO0ktv0tuv5umrac+mpNJkHPnufltCSIpii98bzvxwac3nAM97ydlZlcUVHxR4JtLHvCNDLgSEX7br5iVnlibG8/KrGMV1dbNPaw+9teVvw4/cj6bGt+anJRbW1tTWc3XCHlqg9bIl1uW/hG+89uTxy7cjqmoamTHF1ZXsJnMdq7I0Go0KkRSfafYguu0Ag0pE7Y0Ea0Sg0UlNBMKgcisaDN972IhyG++3eN3NzGlqr45sZ7ZxOG1VAjLVTqhVm8ymQ2tLTqhVEiwTaYKimohKbh2cFQUIdm286Drzb9iWc1RLHZSeEtrS3Vben1Hfmcjv1aSp6o0sNNlRqOxSGeWaXQyvLYsiUoG+Z6R7zjMqouIiubmtvNaGouV6cWZBplWriZwQs8l5VyynsqIZeJqhVmZT3md8K8rS+FmpDK4Am6ngSXl4iaDXibgCYGUN0XdP6qRUT//vPfqlfPhyd4h9W2Z+fJ0Y55Wj5NqqqmpvoRF+V4s5+efvQlylwYSQpmMxL8/HBIak5zI4XJTBXnpsmRdmiY5o66Cb6ZEzHqqvJTJZFFUHnWF8j0npyhlRcz+Q2WtkW1JHEZmp9hg0GYpScJIioQUh6KK2bmZDU2XiiJigssi1QaC2n23MSQ2IbaliCPTGlQEgePSTqohnyqob6OoEi5bqRSUUzhlBFXadTajqi6wPVaUrUpJTEzSZnFkDTKSrKHIpwFMjs5MGSnq6PXg2pqI1rb4tNb4VINUbTIaZYRBSqaXFcZQGSAEOQWcnT54KKQ2oCG0rS1InhmZbUyt0Uv09ThOlBTExOXVURROWEicAEzq+LGj1695n3AOzmzwDwqKrH4UxFTHapTpOllHs6qVlJGdTETx3MM0CuFfOXfkus+tACYrsrqpsa6+RZuUqu80WrRkUyKsGJ9HAWjNAB7pce60y4mj16+mswLCA1hPQ5/w5MY0vbJaalaQJOV/4zRCvODuedst8FZA1rnqgBpmFfvJvRqZPjZRp001FbdaxCRZ5UpQZ2ma3eB12u2C5wWPBwGuD4qKIsPDQ8uZIc1PmHdYQQFxppSkrBqjUWWQivDyIPK343SL9Zv2H96yYavLaY+rtx54Bl6Lv+aXeDawsjQ+OJJdcq8jXm9KBCYMIi7IB8frGSTlRX79ALX8ctmC77bu/eHkhROePt43Qu+lZQfHRlWURVYw/cL8HvP1GjNbrRcS1AmKIk46E9Q9ur/N7p7ZyYGBfnceRDASEooyksrL0xLKiuuC2eXMah+1IcxkNhmMmSyhQItnuv3wVTdnP3xx9PBPWzafvO5+Ozc+OiY/P7k4t7AsvZhRlFYVF1T54LF/VKrZbDThOF5dQVjbbDvhcSA5NSU5paCYUZial5mTVlCSWBvUofT3DzbqjexOqdiMXzr1K0FtB+w1m3/yD/WJDEoLTA0oL81mFGen52bmFKQwq5lxj574RRtS8fw8C99gMREqkxxnWoxFycTTb7eQ5NET1g6j0zOOnr50KT8vKq24uLSspMK/gqPy1ekNcRkEbm6V4voGQUs9bjGbzThJkVu++P73Q3RDlrqRk5X11eE/r1dEZhVEpZaUFdU0+Pkpnz5OyrJkWQg2QSY+JY9tseAWK2canvvpo4+i05hZeRklOdmFBUXpcX56k88jC24qJXIycgjc+Nfh7Su6pcdpZgoz4jOvOSXE1ZbV1RYy4nOCqsNCRU80AcpHRnOgyZSWXZxkjDIRtwli3bLDFPVIkCnh+d642HEtMJ9ZnV/byQ1X6DQGS3CcIZXIInIIyy9WphVZopyOjOVbKh2nj/Str64oLEmvVWv8jJZsgiBvGR9YzEv/8/5/1i/fsgOQxbzTO6Pshg5wwNwu3I/MbU6WSaKilD5+ydEEOe9DtOKowrsDsVl2sVnldU2VtZx0gTRYqtM/wZMsuJncbPx0zj7AaZKcths8BMOu/x6dG5HQUs2qrW1mpKsYMUpfC46TlnCzJQ04wQ8RpoWOW7ft7dKHlg5WRtqjj7Gzl92vl5WymioLsovkGaowaaTiqW8AHoNbjuMk/iON3eaaeefmg4/tMP+MckZdQV1rfV1De1mtIjs/JfjxY5yYtpMmWcIXzAwd1uuMe2iRf1lrLYtZ2FlUFZ+pCSIePcKPf2hZQPPE4fsMxLxqmurzFYFmn2vE5b/2zCO3gG6L0x+nqftdGHTDK7a8JDNdGq4jwPIQE1ctso541o2E4Cy7zIL6ymYRefvGLaj81fLupg2ktRqUiCv46MknGIb5hWY3CLNaeJ3qaPLhfSeCXErgViwy9ob/mY7sQM/LoxJrSpvZ9e2VgvvkWfLk0tk0Ca6I/2kU1ut+YExKdUtTBHXG/PvPJLnF2kNI0jt2zLJidgObB+RgRmch+0UJBW33nxReZJQw2Q0cnrRQo+wMobwP4cSn61GrG0m769il7eRNyrR3NkkuXU5QJC8w0c+7v11cVk1jXXsGRR4jYaLIzaSVj7Bmr0sVAfZ2LbykVCO5eLN1xgTNOdLOr4csCM4vZWcTYcEUvoegiNXWNmRFomvr45lBM4IYnFZ2hbBFeONHctJ4ul2sKOjaJd8hQ8sLzPHEUcL01RerNlkZqq/lKgLmBkfll2REkeRVatPaLpvMF8pDuXcCvMPKhO3qdj1+/GfjtMVdy4cUB0QmMIVG0oCT5OwVdP/C/BBhQkAun3zy1GjlIig4MORJTKQ8xbQan2ttmJAcGhoQERbAU6rNEekW/PDcjdZJieZKmBrtzkUbrb23iKq8DX+ClFZ/1TW1ouRDSAZiDXQ5d+bXZFexQnsnTH+GWDhlxbc7ia4yTk2nMl5/cds2R/pRWGLQGm7q8bUb0JM8X6VeuOu7HXSVRJmm84ffRpY6Ww2O2effo8KOHV1sSrUWF+JHK1WRQqvV4Kt2/bBrd3dtc5rOe9m31mUvV2kuHSM2fr3eWtfGSjKRP+/4tZuSQmteCc5AeSdL6/cLatuqjbQsorZ898uWn7+nMbiyXIPBjM8lKZEwYQX5+fpvdnUbK7682nKE2PCL9alZJVbt+nnPtq7KxgxPayem+7tIcuc3BGWdjXZGtvfJn9Zv+XDP4q2ru3DL1Hr8l18cv93YTVncrJEaSHLzvi2r9tCT3l5udCOWfrZxmbW+XaRI3fTdEoJ6Afx2HN667fdPN+6j/g5F/EzDX8SOnzZvdiSof4XihnUbP938shq59trJfS47/rOqRxlOnnY/+Pumfb/3KGNKVVdddz97bE1J89qzA/Fex/zJ+9KBw7sRP9Krl6+c/t4JaQZbZLiwx/LXNxT5rA1HaTYZv8f/ROPRKS+7/OV+5Li11mA6SJztRqw8d9HjwIVDZ0mym6l6RkTQreueugtkz5F3SG+bL71QQrHP37pz4cE9Elb2i1ze0z4yvUo28bWpzn9eeHLnHxUZDwQxN6+aX94qskp5xf/+NRKcRpMZf17eWHj5UchD0x3cUhWT4qnxDTMCgXy/EpYsUhFyOtBoZaquvCPELybGN1rb3a6+ODGxWRKblhKLvE0EWeVBsb7XlOIotVpPUuHFXhnJMUqNluYs/Lo0XWLlMTAxhVXQ9kh+Jy9GJFObuleqb1BoXmDQdUZcHNqzmdkRV9suZN8K4AkV3QwE5+XXPEhpjIzgNAvV9Nb3oLQsPdkEA4y9e7so0zu9LADU20ovLSuVXZpSVnKuvtNCUJXJ9wAroSyrrDjUP7JYqtEgrMLya3fPJiVH3SkzkJkF/vdCk+Prmg1WAmW3Q6PDgiIjsovgsa4kLTqZT9NNKoiL8Q26E/BEoiFpKebFFxUXB4enRMZn1rTqwOJTZXmpaWmsJonUCD0TZZk1ecF+Yo1aAxuMX1SpVCU3oy6YJQlR6UWlXImIpMoZaSEcrtyo19GbEFlQGJBZza5WSxVivUpLayQjNSowp6ZdJpIpgMeKgqLoUE6nWCkxGMnSnMyQ5OIKhYgAuiRVWJQWkcNTyoTgkudlxCTFNDO5aqUZntILSpsESjFOpSempNULVGq1WKEzk7kVFdnJ8YyONrFcqdEowckjyWI2X63SCME5ICuLG+VKLVGUX5LbKZLDfALkFmYUZTC0chWZV1Jex+FLRGKhRkPkl0ilCoVaB1OSm59XUt0pkclMFjgDkmkFyRktfKVWrdPK5WqVhWK2VkkVSq1CbTJBH2RxCaOtvVqv1Oj1RHlhdotApSfzSzpVGpWGIKtLmdUNrUqjVkfXk5VtQrVKbzaTrBq1Wqk1mE1kc5NBbTCQlVrEZ01DRVELV2I0maFnsoanMxgNWpxVzy3jmcw6aGgmgSjPojcRpFAq0sK5x0IWlZebzHo9STbjZAnXYqTI6gaWSk+A0UUDNAKpRqbYZDEacKqZ3QLz1G42GkHilbgRb+JxpCKFyQhbPvJUyeZ2GbBlNhhx6MlCNrW28OV6nKCEKtLUCW04HE6HAFwXkk+SHBUMB9wwGDi3o0VMUTA8qrWDtiZEmwGiByQlo/WVJDtVcGkRiOAKm6BcCRgkKWzv5Kv0qIhn3ej5fJwieOiOFBF0CSWTI1FoSFIsMcDZj5RqzJSVJCmVgh2kl41CjRO0hTVYayhSrlIbaDRLVwBDZrZ2oVCC4ilVKLBBwvJXoUUILXSgm4QO3aq0ZrPFiqvVamnXS2NCKEi/zRYL0lRaqhRppLsCPNQADZOkxwb8E4QGtdWbELYOR0iE3mKmqcLcEYTB6rORJgtF6GBmcYLuAqcpEjoD/WSyPhGEyYIqwCmxjouE5oQF2X66eyMtKOsAaSboZ5oCPKPeCGQayR6lpN5g7nYsu4GwoiO1p28NRmBWg0hqDDqkHBqdvotfpJ/WtjB2JEBCa7YOjFCjYsrKDUGCtoMiGREjRLfBRDQ0XfPUNfCu/pVKhdFkeYZFPR9bFytE953IYvXl0OhoMwt1BJosUiTRQZmEIsDtoUQSBRoX0bW/KWg0NUnKjPSEwN8OHq8TJo3kSdRGWtgCLewzAiUJGkryhWoCYgR6nYHEkVGSy1EPuIUDZ3c4I7d1duosJKeJ2y6Ua2n5EeZWpQ6Yp0ztVF0rDMBsMZmaxUDEJDCBcsDJBjfXs6VgGS2mmnZYEyZ2owiWpLk0Hy0Qs7mRNtYEbkHA7BTrELu1HXwL9FusA3qWsiq8msms4kB3sFhg9THZtQ31TBlSNXio4aKxFTQhtisLNUiniPLKOlrLCUKoIsqq2kGP0OGjOAuiOozCbKjJKCmV0jKnl0BpSn0Hn6Ry4DZNTpJZ5S06qii/oa25FWk/dJxdxJXALk8+CvIKist4EJN7KzYtsig3J0qsQtPi/P3hg0ePPvV+cuOEz52yvNIsZgWjpDynoq66praFnre9nq4p0RXR6eGZtewiFrOyOj+PkRKfVANhm507Dl8sT2KnppbXlmQUFjILy5thkVN7fnaOPu0fV1uYU1peVFTQ3ExRB+6d8opiJyTklFbHF5VHRybHF5TWdB0zyB07dx/688jNKnYYi5UUWpvLKq/MyWLEl5YWVpRkh5eIQMg7f9zzs8eD0Nr4KnZ+ZWZybF5xUlq13kjt+uFgUFEdKyasrjwjr5Adn1hcyyzKZdU1FLNaqhnpMTlpGZIOGU79sO9iiT+cFmvLi2oyaxgVpYyqbE5LR3ZpnbAsNCCroKQiNpzZLKTI4wcPOF29EhAQEtdQV1uVnVCaXJXILCspyc3KZDKzy9iZhRV5/NxmNpORV1NUXNXA5PDzy9js0vLszILqqtzkpNiiNP8Iq8YfPnDgxImbD/xrakNrWMH1kQ0MNjOnMqmmIT05n1GY08xjxUtLmbG16bXldY0tTQnC1BZ2djW3NqEx8Ekd43FcdEFCXkBOaG5kC7JT1IljwbVBNbX1UfUN0TXsipiYJHFeRm5ankCQ2xRWk8cKVzU21uUXx9Y0MLOKI6vr2XHB7Nys5qjIijJ2enzEpQcpAenp8U+iouLL8yvMsI2QJ4+ePnHi6MPTDx+V+7PDw8MjYuJa0jgtiXGRzHwenyUszRFEtDekNCnqG6Mj64OlAU0poQ+ZT6uZZ+/WXGrMqbnlV5x5jZUYmZjsHXbF897VW498guMjUwrYTaCObmecT7lcPOfsWu0fWF0TGsCOKo9qykhKjZaE+CWHyKN1GmHdY01HPav+psdfLodcD5z680rmzaj4qNyw479fCHAJ90uvyglNL6nJzm1gilvFGqTuLqfPXva6ecr3YnxGNaumqi1CEB/pF6QNCfEz6ILv3WKL70rqXTxbDu5rZvweF88+EBDR2hjUGuZxvzyvRSCQUeSFO95XPZ5eu+F/OzA8sJJZywytCQsOCaqP4IQE+skVwboblgsdDY0Xj7EOCk/f8+vg1rTUtnUYNPRaIs6sPej4547j7h6e18/duXTJ6/pd9/sXYj2v+l/0TPCtLK8o9ysP9CuvZAYG1ARUxgQr/LTE41sWnYrXwGrsSDp4yC08wNuPy5XBNoBvPLHyxKKv5q/+8dBZr5tXfH0vh1wMjXtQVRb1tLK8uuzpkyBhmB94T4/9LNpLjU1OZ0UZWe5ekTckQh74u8TGhV9vXnD4pt+NGJ+06355kQXhIXnF5f7+FX7NofzHmsc6f9Otm8RVyw3htZPs5rbjJxPO3QtRSCCia0IGhVzw9c5Tv7hcvxVw4+nTW4yg8NiCqLDwkpCyspIyn3q+xkf32HTV5MU7kxSRnnUjITrliUwLZoj4bNnpB6mPGE8j7ydF3c3MjSouiAos8Pd7+vSJX6BEpdH66B9fNdy7+/jqnZRorlikgj2TIr/+Ze/yDZsOnPM/zQjPS4sKjWTkJCcnJuXkZOclZabkxEUWZIXmBhUV+heU+HODVFr9Q8v9yyTpGxSoaA3gxCTJLUaTkd4bkyP23LgZHcaIDn6cWlSUnVOQn5mRlpqSkZQQGx+VE5pfkFfyqDPwqa9GTUDAJeBeGil6nBCT6L/D6dyD7PKU5KTg0JgkRnFJaWpKZmZKXAYjzOdJW5BS6u/nY/R5aIZIms4UKlEZ0ebNaVGIa37/3aM4OyKpAKKORclwiYvJ880TAp86n3uk99Pwxyp+TLRAa9Qi7RBVt3H4HJ9H8SeSI9LzCirSkrOKsjNTYqLycpIi84qCq8LCNFp10D0iJJB8HBkJPgO9K1aLUy6eij9/41ISq66mrDSrODU7tOQJM0Sj0+JGzxgy0i8qLCQhUgHbM6kKr7/qxp/te5fBLmAlRCXnhOQUxEZx4jT+2iskdTcgJpoI1qjVaGMm0B4jUsZ//5rzmbkLxx666OYVGJBdVV1bG5HOSAwLjAtRq9TBWreIoMAYPTgtONrG55zKPmdnZ9erj539iZBk94z42syG6ob6priQjPjEighmbFOLMEarUpoe+ZCxEcg1KG8vFW3Kz5zSv7KgqbiyLiktlpEbL4pTy/TB5O04KihAbSQo73pZCOZ6435wRWNsbnFlRipHplBEZYQrIvVmd+g3xkwQkuqaANeYM17tqRP6X+uF2dmdD/BKqWxltzc2FzFqskvZVU2JjVXywqy8WN31S+eTUonQaPCnQCt4HHnnlWK7aZhPe0NpCTO/pKkkK7ukoEQqy1HJFSqjPthCxlCBYchTB6m0jTmSnxvP5lZVVjOra5kd4iKZTJGbnpUSQqaQ8WGkRqOm3R0Lyc8ZcD7x7sMPhmLXg/NYxbUVVfVtkmqlvlypsjwGlNRcCkceN8j6adjF+X3Ka7it7HpOq6C2g82WKuQsZa4xMpMMAseRIjoSOt/sH5laVVfT3sSXNkvLWhXMulJVpOUJ5aczoekiiIJW+d1Ur+t2H9hhdt6VmcyWFl4rT9CuFNcrVPq6h3fItOLQSMqs0sMEE8FBwV6s4hJWHU+gkjXyWRplHjuHfJhWCc4VLngUFR0yZIRdTU4jV8SRNurNhMk/AXYl2jttiJbxAsPulaXV1pWWsZm1dRK5RsiR8Zt0zJJasoh8lFdURAUZFci9AfTLwhEPayuVPAvOzIqJoggL7aiR9QJuyr0gr6cD/IrYTezqhmqlQgueYwQVp6MP/xBQJ4O9I6dft+tt14sR1tQkUHdIIcJPRrHrmEqrExqYcXfO3dLb5ZWspiY5R6vnEYVwLizKjpDrDGZLUpgkvJX/7q0piSVNOimXKGVTzfDOSIYcZzQIMo+f7DNmSnx5E4HDGS6ZhFd7Fh3tq0ok0oe+3pGhH4+ZnlvTUNsgt3QSZHs7xShALn4+uyRc9KTMN6wkrtQAKkS1tzRVA7dgZsS1PHlEfC2uE9V3VJBkEa+6ntBoUKCEgBXLCfJNKS6qNctNsCVQ1RShVdDeeAo//HFaWEJ8YRYBukyByEuAHhqnSWtE58WkkPKIwPiosHzwas1sfi1PBhyQtPMdExXGEQhrm8xqOJzo6YWIgjUQ2VSSHdIOcRXy9uhThwKmg1cnUjdS7Y1oJgkLOh2aOPWdaqkF+Y3g+4P7SZnklEpG8VtBpSj6qEJQWrlYJuYJG5ooi5k+npAmIw5nPHQ2AQYslEbbqeigJDw4ieJmOIXQimLSyoA9s/WYQUhJnViq5gmRd4/rEN8mnVEgJgkZOMHQrQHOS6ScUKlFMni2ANcEadAZdUaRRaBGfKHgAU6fkoRwYoHTKEHqNQS82SNNJqNBrTYoTSieAS+M4AwiNhlEKoUBzlxo4Rr1UrlUB7YEHQXgraxKpoHjD2WxHu2BpEYjUKpkOGE9qoD4NFqREiIiejQOPX0UMUoFQh0SrwFO1RYzrgFtheibxaShVZq0WEzWUxpfAKOwaE300YU0QyBIawDVgIM9fVCHPsw8XG2kzziKTiR4HToSE+g4AfONyimLAI7YRhViEkQMQ9WZNHCWBQG0I7sPfKKDmtECp2edHiwpbg1imUHTcAOtGBRu1GnNMoVGbbI6ypRJp6AZhPM4zJpaT5ejU7jBgtMIEB/BQcLoZAJTrtbKjWbEuFmvpqwHyq7QGmnWKM10fyY9/aOkVAo4gcAhHWm5GqymmbQeAkmDSglvheE1Lbwvk6GDsUyt7T6Q6uiDMfiSJigy6tRqBQydPn2r4RWxmZBI5EqYPmu8Uy3X4CZ0AqYMBkKt0irlMiWtfDqVAqJlGr1KAmEdOOjDkVqnsuBKI0QGTGq9XCOVKyRw0KZQzAA4hBdqcpgdrVqpVKnUCrVaJhOp0eEWFjAor8GoUcrlMo0SoktAUqvrDsoThBlmXqtUSU0WNCYzZVFAt3o0t6hWrVbpYHxaHRws6SIt7KV6HYr9UjoSEOlKA0QlKNwaoYU+kU7qdEYLHdYAWvSh2HqvN5roIqS1UGJAfoUeYju0ddQbDAYTHO4NUE9PhZ4+NAC6wQgFEE5CIzDodBYaF+kWtOg6HkMBSFFP94ta6nQGyHWgB4XMn1avQ+U6vVavRUoB4QAtqoXogIFASgMcUmooNiJyoMhqcDZIUBiNiZaVCgVk1CA/NapX6tSgnzoVBDTRglApNaARuBHulRolKlECHlBXyeQgeAW8sYDGKqlcguIWcqVUTo9LIRbLYf4EEpGeEkulUhCixAA8U52dYEHQoARikVCJbLtAIiTouE47l88VSGANUW3II2vvRBSbOCKF2kw1cfn8ToTU1A6lrY0KZPyo5k6eBXrp4HLFMBGNjW0QM4M4W0MTr8OsR+rDFeilwFRzm4DfCmEFbiNHjBSdw+fWsaAfklvXWtZe0a40W0heB68ULbYOAb9Q0YniVrzKBjZMDtXKkhjB9wAMbiU7LbXYaFJBjLODWyZSwht5cAZrqgtKIIAIWwELAhAcZjsjLae906DXWMyp6RnVrdUihRw2rOLMlKzg0vjSeoHWJIPgbWhi0EOfG1cDg0o7lYRcD5aESItJ83ULOOp89Ziz64Vg35hC/7TCHLNJKpfxazJDLyf6+5V2NDbW1qQympp0BpFIrdAzyoKzzl/OvekZLudJcbVK3inhGsxJtzxDyzlyLqfVJOjQJAfejM28WNQgUfLEisLQwJzbEKM0EhJuQtx9fnBgQmKWRqfRw9tlqUQh7VSWpRaElqXGigwqjSIjNaKNMKrNBo1MJqwXPC1OTlGCOYW1r1dkJfESynIVEPLV1FdFWfQWi16lkekbM7NTYEcxaZUCgVTXUq0Sa/PyTFohVyAW6IRNfEURjpuknXyOSM2XdNTIM3LBBCggdGtoJCCmY9J3GpqNInGHVlmAIncNsnaLDGJ0so7KWgirmFnw1pLQKnNgXeE4p64SrA+HnYlsu9ncyhGDPZShB0LYzAK6BOw8RUQr3syVFOQrZCp5EbeQrDEotTkMg8JkqSwj8VoDxOxyc/MpJfix5UkWooEnSUKhnk4u11zOZ+ThSQlguHGyugAODRIjOBu89rrq1CqF0O/6Ee8bbk5nT12+9PSe+1kvr6MeZo+rJ4Iv41xcW10oyBDCCmtpr81L82VUlj/MCfRVqw7ndhRkut2P93J3vncnG29U4ca6Gj7P+qqN01bLrAgrZT0SXBYaLIwiRlS85bEPbkIZC2ZzfVVjq1jEYEhghWrq8pLqxCGSvPiHMuO9uz4WMvxeXp0cQmm86prKsqoaVk5WZk4wh5MlCGCptX6FoUEi2PJMTUk6o0mgqs3KYTDKyvIyouIyg+JL0qpMQWyiIik5O4hMIiWEHuwWT5QrhUGYyhIS4nOronNCyxl8rlHFqjJnpEL8F+KoeqI+QwarG1a0qCUDPLnCGl6DplhgLDBa8lg1YGRg2TA722EbpeBU19ZSE1lZ0c6Tq0rY7Iaa5uLWzlq+XNzepONoNBZSB/t4Y2uGOAt2CR6vktMklnUgNZAa0A5UJxPxSUVpo7RexVEo5DKdDuycXK3nw7sB8KTq2niywjIJbOngnRBqjlaj0km0HXK+GJl0CMbnyeUdsN/qLHqxGEyX3qyE9dqUWyyXSnWwOA3IQeBLOtv5LWKd0ayQ6kiTgcdVtlUVggOlUUiMOp5YrtKiYxwctYzQs4nDrylWyjRaPQwc3CZSqYUtvAL5OGYCbaJ6jVFjMGtNaoueTk6CZnoLyvUCd8MsbeXhFhNE6lEkGKKr4GvgfIWymVWrQ2YIEk2gCWTiqBQWUot8BAvOl3I1Co4JGDfgSpIOAFvDwzrIMjOA82VCQUUgx1PoVCqNVIncNOhDbUFOF4ocw9kapEFAPhTYTzmuRVFT2NCRl4F8EBFwbjbqkKtqRtFm2KKEAoMBp307khLLpUIjbrDQPo4SUOixkzKNCDYgVEYHxdFWqTXDcEn67Tlu9UopDU7XwZ1SrJFoYTOlHQVSopLjtBdBCdRKnKaNXhPITIR18+PzBJ1iszVGDa+29FIYpdlMB1mp1nYBGFbaCWxp5ra0d/J0KGuMbBE2KgiapridzzGa4B0LSJOvFOl1KtBDiwW1pxQAsCDoSC69aSlNeqNRDz6oATqADdxkVlvEBHp9ZwaPVUf7FejVE2EClwGOHkqcdhGJrmwIlDhiot+OGCmzlo5to3ejtIcEVkiFpGNEHi/ymIyUUmimI/9mZffLA3CEBPAMo8EJFfKAkGup14tpZwZcHaNIK9V3xdehSG6NuQOuSq6XoTcJanid1VpyddO3UfWBztu2//j1rt0/ba1M/s5D+P2uPSj+bn237cL57sffv9+758cc35/2H88xqulyjebY/gP79v98eL8zS4vcOLoTizDuqKtLyE/7/jh+RQCy63o9QTWfPeQdzNWD0e8eD9mkj0jN7xSaulOkgJ3OtqLYsLgW68ths7imGCd7vpbGNUaxxtoRaQFfha3mlsro95W0B0nouzy5Zw0wG9jABjawgQ1sYIMXwe5/E9/+VeV2/10X9q8i2Mvuf68cwYB+vV7Sm/3/YER2fV9B1r5P377/whu8hhno8LLSXv8gaG8/aFCfF0qGjxvV83FIjxb2vV7am7Wrcb369sAcOPZFnPFvjBnUs1uHaT1EZveiVBz6D+l+fr/7ZuDfcPu+IP1ez2oc+ox8e2iPqhG9eyK+3f/5oPsMtLMKBe4Hz/qnMOe/sbh/z9K3Z494LlM7q8ymz3j7VXPnMOiT/jNnzoC7yS+Uj5g/G8NmYNPhv2lTsUkviLDvkPEr37Oze9daPXXqVAybOmXKlMmTJmOTAbomZN64sZ99/N67M2fMABJTJk+eNGnSM+ozUPGM6dOh3K57tBPWvPfutGlQMqWLwvD3Niz/aPqMqV2PAwdNfjbEN9dNmdJ1O2fh5ndpxkDUQ+bPem/6jGnTpk6bjHS9DzYYe/+r6XDbRXDzmq9nTOk9CHsNm7x24WTo6BnBQTM+m7X9o5nTnpUMxCbNggECc1Pgz2SY8P7YvM2z182YPm0tDHHJM8SRYz9atP2b+TtmzXx3xprp6xH/fbChX3+1bNfqDSuXrVm8ZMrilV8u+nLJ0kVLFn2xqHsGvtu8afUGR8c1U9csWr1s8aovV9rRNXPeXX3s962btq/dsnrjjHXLvly1eNXKlY6OGEarxxuT35mybI3jVo8jv25cv3Xt+lXWxTkBm/UpzR5mN/v97Y4O9li//tibULBh7hfbTq1Gre1plf3PVpfdO7/dtHYlNgAbMHUsksqCtRvXwzgcrXM760O7DVs2fbwNewNRXrp69fz9a1evxrDF2I+ztm9evWolCPrDfv/BlsNgv931x4Zvtrj8sGXDmlWA/NYIB2DAbskfqxw/7vVenzl9AOXXY79udHFeu97R0Q4biq2w63MYsz/sdfznkxtWrljdzw4bYLfqp42O9q+N3797wAAXu69OHjq6be2qVY4Os+3Wvjn/5p7x/ncWfLVyosOAnXtX9sK+HPLWim/63Du1bwfIzhEb8NMHU8aHDHsz/vi6UR8GTe8/YmRa5J8n/ti9YbXj259P8p6y6rM8n7zvN6zabnds6ZSwzSsdV6zob/fr7KU7vvk+yHv7b4fWQMn4wf13nr/43b27j0oKa39z3b/Nca7d/EVuLazo/bu/+W3juqlDPH2uHNp/2uXIzz+vjvdJyrnk5bZt/dqV68c9eOwTxapzfbTe8V7i7er2htxdp9x+3L582Yrlw79uqSnjcgJvxly9dvPG6pXLV6ywu5tRWt7UmnLXw3fj6hVbey/IKOFW5vtEHzqw/B27g9UdbW3RCZvXrXZc4Ti895KW5ryspMc7VjmOt08/31DZUOx77ZtVq1dNamrISsgN2LhswK1zVQW+QcyiwpsHv3XsY4fNvJ7WkhwbEhLqnw/JDluWL8fCQrjljMdrV65Yju3JZzY5OYL6PPQNLCs5vGL5sqXY1EHYiit5VWdW2C19mhkWcruwoKBA7ogduX+tuSD1t82rlqLJT/JLbQrbvBpoLEOKmRLFl5RJuCnpHN9Vy1a6r0xsEKVfO7p+i+OK5Ut7OWDbjnr+GqKU7F4BuLejz19dhmH3PV3iPFcss8dGjZnx/bXfHj0sUbFqHJdhoc4+As2WVcv725941KkTbtq0fMHMvexfby7FCjc5rliKgfkdsOOPzswd9Fh3HvztzLXO1XYOI7APvttQo07wcl0ObA1dU1OxYtmX6//8ffe5878uhQFu33KOs3x5n7XLsP57/KGhPbbkvUXCwAu7HZctY69dCijjV+47EX1gOYxw8bIl9osCGMuXL8Pm+x0DRR3a740b1auXzjm5DAAW0vufv3eTkf7Tsg83Xl5C75pDd21d2mvctqfYh8sW02tu25EDS7DVSzD7Ce8dDPO+GvHrCnr3mHHtIvSNbVz69qSZx7HB7852Wws44yZMX78UCG3Yj6itXffrUkRk9d6DS5ZarfKBX5YswcbOfHfXr8uh91Vu2NRVfy5ejA16c+qKFVCDOS2Gpx1LaDM3aR8MaMz6JYu3b4VCbNV8bMeRX9Bd394rvkJ0B0/cu3U1agDQbyi6geK3F327FareWb1mCV2BLkMWbl+Mzf0GqL6+ecvaxZjdXMBd7WhtiQ0ZPWrOCnS7ftVSVPQpUFq8YRWyFHarljgiMn2XLcHs7Pt8sIRu8sEqzB5h9u6zFCrpNtjQmYA9C+EuWWId0tIly+HXjn4YvGLSEiRP65AwuwULUHGvXvbzrS0QXQf4QeVQPXPhkgUYNnHFRCj6/HNrk2kTFyyAP9ikBQsnAN68BRMmTFiI2c+H68IJ6GHCAgTwA3Zy4sQJEz6DAmsFNJ84YSK6oy8IteuX3m67bsC6dt9Non8mTcS6ULDn2NbfZ80nYM+faRoTrDjQ2koN/WetsGJbL92lCNna9bOCZzABw3rg2cAGNrCBDWxgAxvYwAY2sIENbGADG9jABjawgQ1sYAMb2MAGNrCBDWxgAxv8X4OTryj3OPff0XM6+4oKF8+XlzsffzUxN7eT/y1fLq+scHO/cOTfWrq+dKAuri8ZnsuFF57PuDm/IMKDPR7c/2WULn+e6Enl1Is4Z06dekEKTm5Xf3/28PBF3CNnznTfPqNy8W99Hn3h6Y9nd+c9zrif71Fz6uYL0+T17PbiCddH3fcHzrjt+acEz54/3LP0lNvx5yPGrnaVOb9qAuBTXIdeOjF//fKS0jv09dezzufu7N2z51914qir04nDf/z6+KWV7pjvs/vfumfQ6be/zbir84kbzx8v/9mj6jk/7i4eP9I338NsubrdfVbhgwVg9zBXJ7iNtJZc8TgHivXtJuwnYO/AizPj4n7GfX+PgrXYc7kDlGBAzc3jF79/sHLo5FlnN+ert/Y92d1dFIKFuLocvvZv0vnj6T+KFqCJP3XkiNe+vb9gP/ytciP8XbT/yPmTJ5zd3Z0uHNr9ow+UTKfrtmLuiEksFdt668f7kKGL8VZ9nYmUzNXFzaObNCTZXXY7fvUarRxmTPtWAUrWc3q+GCCNe0nm3EuXjru50lm4do//OObmRleFYtddu5bkgrY578FoWNiDP5083FzcD3cJ3F6Acm2Xu1+ChLbBKqwC42HYD9ePurnQQ+vEPsPqsU0rZmx4vPfgRbQ8h0xSazLkLm5PsPLXOe8MG5OW28fd3dOJHl0t0Tnk460r6lt3H3JxwbRslctRjImtk4sxw5T4iyc8nX4GpIGKwa2MKV9Kt5/FckX9hioj837zcvY4jlaOcdD6drsZ70zJ3HYYwxR9F6enHrmH6EZjzKR59gpLr2MnnOhVHhvymuWD/CmjseZPo/88fu7YPszBUitQf/3A7c8T5y7/EJEdOdby6btXLxy/cPQaxmDUu166cuJ2MAxwxPyqwup5F44c+gob87ZywdHjbscPeR+ilSN9wJLP879fd8b9lPeFv/6yCqdXTWba0xOnDhy8EoJhHe38j7P/cj/lcuzeASy3l3LOll+un9n//RaE2G/w4MVhbs4eV/ZiWLN5hibO46CL650AqJE+uHnc1e3P7ZjEwbTQ093Vze3yH7/uwgYMdxD0L/j60Hk3VzdXl5M3DkMHplBnVzePg+FIyoKf3c75YCIVNvmsq6srrXSdve3eNDQ4H9uDjTNlf33rgrO7i7M7qMlI57Mu7k47IUESpcsvdTrr8ls4UjtMAX9/Ou7idOD4JWcPj9sxWP+FMmcnj1u7d2zdjuoJIzYltdzd2enKV+hx6Z/nkdL95O5yFnRUj+l7Dys46ep8zunEgVtQ/lWw09lj4RswI37L6eTxQ1u3YXzhWadAaHo+HA1ZAln3Mzcf/C6EllzWXy4ezhci8f7TMaaT24nD9/02o+Jq10uw6BnLw37/0eV8MCq5cMbpMoYJv4X0UzdPWptjg1z2f+sXCsI79C3CyPZ2PXlyPW3bMGzsHyfRYDDPk+swNrawdOnJH7dhZ0Kt05W5x8Pt5NFLYdhxN5rBGV+GOztjRY7u52d3G3qXE2EYFgEZwXdOOR26f/UrYAPg7Jnj9Hpywg44n9mOBZw6dR5w1l7wOEOvHtcA2nZ5WHftMx7dm0OQ0zG4Hj916thFkMBvLkewM+7I2B1wPuVOzwBtShAODMftAYY9OAs8H6LH5uqOOe/9Dt3tvn6GXuzHXF0eb+2i7EVvr1cAzdUJtpuzbscDe2yZrmDB3fbRe+s1sJ770Lr06h7USRcXF3q8f7jT4qMtgbMTUqGre5CxBTbpncPDxWoUXbqcmHM99hp353/uxs99FhfnlzkOHk49NyuPv+/qLh7YS3Z6l/+ZP/I/9Vv+BdxtbqwNbGADG9jABjawgQ1sYAMb2MAGNrCBDWxgAxvYwAY2sIENbGADG9jABjb4/xJGvqLcMvC/ozfA9IoK4+uvKJ/4amKmXu/8t3wNeiVN87BpH/xby97TXlaqI15C6rVZLzzjQ1/g8a15PR7ML+1LQ19HfTwF+/t3YHs8U/0m9XwW9p636NnDmhdxKy3PvkLb5x8ff+2CF5n/4tldA7/vqKk9agyLe+KNnfPstqZBsb77Ptc0ZM0/uBr4ztRP1/Z47jVg+pLnT4X0td+Q1181Abnt8+e/rFz7wcqXlGbS19T21yc6rl679l91onrw+CnzFi3f9NLKUdiWZ/cZ3Uy/s/RFJNWw16f2EEtJ8fP7/s8/1Tt0yJgN9A2kt3L7DH4+6iwsAUvGBqLP46VZS4pfnwIrMN4Pi8H6ffj5C31lDxjQb1TPOQjAHDb0eEyj89zecNz2D1YKmwcPHPzW/KUrNj+bpxQsZNCYef/5N+l8sfUfRckY+kbvnI/nOK5ZiW16SeX1rLLGtqG97Ea9M2vBuo0b6Y4Q+GPawejXD/PPiVmD5cEExUf7I6202Pd/vbs1JPqxB8+c/58l1hHmPA1Aacyy598ahnYPQ68MGDTYbigWD8+Psks4pPW7xIkY7tDPihUT5e0Dqb0XMJaSNDoMHD1vubU8IScP5YZbPoQ82fs5WBjKAS/G+g0aiRJisSRIwY7DHqf4+4p0DnbDoSSu2OPc7fsmu41YdEVZQmrurcbQvkPeGEkvNt+Mx55eSVW5+WYz1Rdzvx/Zaxp0GXrWq6T4eif8r8iGoA9PuhVVlIVV332gsGA+3mXxT4O9ZRJy4FvISJwviC+4Eupdym6E5eh+Jjo/SEeP0tctipEaGOKVrTMOoz/X/ND/rOejggD3GzGRYe0DBr/1JXb+jO+FCwnJet3ggZNWbbv71MM9OQn+fyQOE2ZjjExPrU43fBForrdbWETkLW+WwbgBO3vJI5nVrhn65th3ad176Jbo6x31sD+GGwf17footNu99NDoBgrrPWAdND7nGRLLlBl7kx9Pxh6cOxuSXFzee6AjndHp7uEenWLo7+AAa/L8xQfuybI6zeB3UIqye1m1qffA3quxcx5nApTDBg4YPGTcrM8xT/cznufvZzXgAwf3Hzhs9Ogh8IVe96hhQwaP6o/U0e1K0aDRn2DnPbHLA4YNHUHr/KVLly54XX1j9BzM66xvdKl42IiRo14bDf05jBo9+o2lK63p8o9HjB41aS29BFCKaLrh9TdnT5k9bty4d7dg7jcujn5r3GcfLlmzGtVfvYxduH9r+OsTPqEFcK+u/TWkM9Tw8cCFF+Z14fxNrmHMxLen0ksiLOSt8TPXb8EuX8l+c+KMT9etxTwvCsc7gjpP2bTZmqZ5+eLT+eusq+921ZAxr83a7n3lOnaVO2Dapys30FmeNwd9BNbn1v3ArJgRk7dYs6UnzIUUUSBzbcg0Oln0caj8y6+2fgMrdj69au8WDJ0w8SfaHGLYjZxJtLWpm7gb0uMf3PWZtHEn1m+ndboeJfHUE9//6DusfuAO9HwnIPSNcfDV3NenPuj+hvfIKZD7uQvDgtPxdz5bM3/Hd3RTjv2706wf5sznA7HoXv2nAk5orcCe3iGH0pnBQ8eNtxrlN7o3i7h3ZqOh9Ok7632gyhg5Bxvw+idQkt9JjaJT4Ol5Q5odBfsgbAGpXEhGnU+Prf8obOxK2pgk59qPo3eMXqM3ftdFuaIOXUEw5kFvwbbXTs78+rlNEfSC6aOQGCyjFoLo04bB7YfvddW2avBh9Hj/Yx32AHQZPQ51VbQGo7WV/xm6Svp3GcWu74q3qJ53QQ63irsnPN+KzMOHvMQ0qkX6ntt+jx3fKrYRL/M8yBf9qf+DPhxuc2NtYAMb2MAGNrCBDWxgAxvYwAY2sIENbGADG9jABjawgQ1sYAMb2MAGNrDB/5fAeUU5r+W/o8d9FUFR28vLhcJXE1MpZP8tX8pXVcgVKpn431pq1C8rlb5kJFqDFnsxUfeFbBe8J2cv51JKX+0VPdOFDboXcRxML2a2KAZqno9F8TfmLIZXJdC+Ik/meUqPgcAG2ffEeyFZp/9z1sxG47NWBrtB+n/0MGBQX8yA9cx87d1DMNaso96DXpmbbCEp6mXl9nYvy6p+i77a9RncH8Zl/FedIAf260uR+Mtzs/tiz3Obu7O+h/Yl/4bUu19PVvr2EFG/5/yMGjnIWgHJe9TQHg0+wD7EhmG90Qws6xJVX/Tw3hvwWdQhf+sLf22EwwvpU7OwET0f0bcksUE4Sf6DFbt+b4+xt1AY+bxuAfZWLzvq36Xzz2qUP/ZGP5IgKaj8ez8oKde+T/+BQya/OZYiYBw0AeuXYV/DXqOTzuZgo98EYcLHbPcufxclpU0ZMdYq0+1WIuN7Ufb9e6G7fdgfG5fCx2Gxcc8zz6HdzMXDP/xg6qB+GHxyFNvw8Tvjh1hTuj/DFg3tyl/bsOPtJdhskOAXH014fcjwvn27svn3/o4+1zp5FCj1jlV/YBswyOv+z6L3Bg+mp3c35IbvwBzWrX19/eqF76E83d37x0yUrhoz/DVsy+GDP+zbT+zbOXbkO2NHI+yVv69rsOR998tv6z4bPRob+cWu0a8DwTJ+9Z+H5/w0e8q0N1Dym+rQkQMph9pXfTse+6T4yO4t7H5fvv/muDdRom3Dwazf54WX7d+9FXL55XZJgUUf0+l2b40MjQj85ps5+2dNfYOWWG+lpI7xOAr7cueGD2dNHz/hHayBSmqaMeeNIXOmjp82cebk0TpJkO+8d2fMnjgDCwjq3eeDuZPfmgwfATUnRMSUj3b46LN3MVGdJHTI672mf/zpFDqTcZo5tkA/Fu89us+CmR915TaqCsIYXJL6fOFcSAz+WDM+Lm6I2TxyFjy93zwujlHV1GfRLBpV2qlKyjGNfeNTwBtQnaVMEdcoBn6JsiD7FlbWKwZ+MhfjC0yZDbI+/QfNWfDpPKxBY2hpqsyuq8epPn0HvfH5p4ArZkp69x+2YC4ykuVVvd5ciHGbsLp2A+WwEPVRW1XRXM4eMG0exmorrmU3SNQ6BbIPbQIhSQ79BL4PXABY1UKxGXWAWVPT6xqwgTOHj9QZBkAPIkGt3IRN+XzePDQyrKAEE3dUq5UOIz9Fjx0tIpT7yBcpLNC8HCuvaW6XqhR6IzYOTU4rV+8w6JM5WFmRUG1yGDZ3DsapU5g/mQmmjhZXGfyRSUZMsv6bgU6VSqvuNzO/qBJrURuo/mMmjULFlXr7MdBFJ0+p0uon0xuJwQg8FMJ9qRHZ9FxMzDX0Gjh83Gg60R6gWWM0mugUcTCXeQoTvRD0xgGAWllRa7AbiJm7zDirEzBJfACmx2mtz8+rM5uwYhahY3T/mwqTBZpD1niB0Gzq38feoQ9NzURYjakZk5rJXlgjYSGBZKkBt+4DlDXNnOoy/A7dWedMupHFgerVG9CFfQZgve3Q4pTb9XWg6fbuvlTD3gDJ6O32sC4HOnRZwkEjaWvYLutP/xKDBgzu/XybsVrYQYMHQ2XfwQP6Prcpg4ZBqutIlKU8bMhQqJWiNPfB3Za1z9CRw2nuB4+gk15RDis2YgSq1g21Gm1r+vjIUVbTMHpY1+Y15nkXr43qlv5zGP7sbvSoUS8xjWNHvf7SPFlsTJe9x174JxQ9656R+B/6LaP/C19nLGYDG9jABjawgQ1sYAMb2MAGNrCBDWxgAxvYwAY2sIENbPD/JPwvEJadLQ==','eNrtW3dgVMXWnwWC0kF4PH3iE5AiCHYRAX2SEEAiTYr6AYqNpwgqqISWACH00EFASCC9kR5I78mShLRNspuE9LLJbrb3W2feuZuQoI/3fd8f78/9JXvvzJlzZs7MnDlT7r1ExxIDIQqp6WQzuZNDNkh/PE9WeORLarE3tXsp2URarvJzAt/8B/YndW/vDzmeWHZb7l9zRlp9N7M6aduGXyt8E6XJUlmlyaZoMq9yD7xa9iCxTCZpp2ydVgvH0I1dOq2CVbH4nzvzaptqWwvSrRqF1lKvLssgBJNmQnjDkc8vJTe0NSrkHUWGgnIbTVGFvLXx3O9ke0xjV1Ebr8UFOHrPuaDquJQuStOhIYT8c8fZM8eOJLW1pmrTzBwhxnoiIVo1IXqZZmd4cHV+jkbOSEjB/frqM+RUIMlobk7spqksjbITKwIyo8iDkPi2RJ7nxKS9iyM7JDVRGmXqXWsWj0mwhapsSqNUBhvJSickuLKq3peqrOWCCQ8akzNHQxtNZosG43rM4zRQBh/1C06n2G5CThwPCa6+datdQxkZHcZBe/cTcvxy8JH4kmpZsDWMMsuuEzsOHvzZI/ja9YjEkjCJpPpmYkZWqc/33xGybt3K7SeSLyb/djf7fmQxHcN9sZuQNa5f7d2TXBEoT6VoK8fxQNlzPjbnXlJRqV+QsUDdxrHklD3brJ1bTmUXxaVn5qZRNMuTkJRyyd0qX0beyHCZUGpQRF5ofmpxSnlCrC2f5WkJlczP3cm3ZqWViKXSNtNNpk5Nc2tdIasOU/Wu3MLOCKUhjeUBMQGY4ohnRmX+LaOV9eVyL1O/zge+rgxJZmZWmTQ9krFlv8cSotqUdd7rfHSBxT8hi+NB2XvluarF746NLWioLfaneG76xrVdIpHoRFRDbo42JkMdxsZi/IZIlFFRraZwEoPXbIF8/U6USMsbIpWsL//b0i9JcfMbhxrKa9U34nZDljOzLqEacUuJNDsz8SZPCn2H+1RI0nUFJvwN6FTaEMJzftyvi/An5MnQA8xH7xNyUS5KKMf8SuittyLqZB0dPIeFFvv9dPihbCUaF9eyF5La0PPFdbGp5/AL5F5ZqQzzswluaMgqknSq9ZHTBf5T81suuruxWFrSVIY5ftka0h01U0TNiSlowWHLcVvTzbttdxTZwKm9Lm7caVtCiC44LEmCbwnSinAKrqnhCkLCFQGrCYkL5mwYkzvJHUZC2nTpoOkhvJkQpsAGjMpuzsrP4T+DYKt5wSZMlIaZ9n42X1q6hKRZgtpNmKiztSCr47749use26pOs3jwSzZ8SUigO/dpElB0zEohD3VliYE0maO/XQtlrSZy/zlQEvct6WZ+WbW6R7ZF8btpMy+EGr5yJupN7wiFfbdm2RoMpg/2x7kqV5BefPX2RuEm5te/jXtJq9f03LW/Hj4Dt28+2kFq1Gc/Z4V0TFI2goblZ0+fhFhOr0iDxUz/Soj39f09cRuzA5NEXxJ3CsOwJvuv/M7RQpP1pP4sGEZgdfulW73iFRcYqHzB2SsVxccDdZHhQRQoHx0CKedJVlFOTHoytIe+m4SawDLJbRLarFQbeRKWVZAQirNDonREdr2wQSHkVnVVnFSSdi6Z5e8cjUmpA02v0CTLRMTFJbd+SzSQzGvJhQ1Gchu6iySpKFJYlNDE47D0+yoVzizL7zbhSiamjRInd1JmS3Cr0aDjcIY4pErSrdCQe+I4va3wPk43Kpic2noji8XJaV16Q15Jdk57s9mgxaVKo4nT8ZI8XCo3KUw4TSy30q3YDIMt28A01eu1er2RkeXYSq28CmymzkQrq4w0TTAvKTSzBCtoo7W2lLExxTYrZaVYmZzHD4gVyyQdMHDLcbuaIyqMW20UWH69nOcxNhMatxmaGMxznVqGV+ImcKBQP6wG68NaLHhWVScRKEDTMURoXSz8YzOFsdZiwAaeUBYMWrBCJ2OzmQJ2ASwnsAnjnzdhXiBCP3LQqZinWRtlwxzGFoqAFpiYaNaerQUSheYFGo9NIASFmIVxSjPgl4FqshiAkefNgkoG4NKBvnZDEPLvLZrHFqFYAiWoKKMQ5LqECGQG4a72VqEUjug7W4y8lm3hoaJsp7KTZ/V0GyFNNRxTCzbHyWyQHac2Q05slayRKTAQVoLZLChBkkuklfWE5zgJR0wYF0HzYlzL45I6zBvKizHOFhrJQlLu15BurCXFlDQ3CyrslRBdeDGu9DLMGjFX/GIrc3LvN0D+WzyTpLIySWl+TLLknvbzjZsOlqbeKT1wL/p+WYNPrEwqTYzPyiVka1VEdVxoRXlecfxtDfnyi+99MxKL0soaqM2/FFbXlNbezSuStOcQfnfx9duFVXdyKuqKIsT5t8nZPSeDE2qSs0pKGmWl+eqq/NT7stLozLx4cUIitCP3o9euS1W1uZLyqoLc+q686sh4aWlj/R1DY5W65sat4LqCiIMHwiqrImtr43K60/IlNQ8K4lOK6oNlKQG1uUWyU+nJmHgkRsTdjmu8mxBd0FSvyNXWhtUcyUz6OSHy1mXfs34S6HnvqydDYiKq6zPCTFcfuHvsaDjTdK5i2+0f06ukXd3kSFxQSVVXZGCoMTw80GC+JutWtaQEN0WZvS9dOB3gGxIYIg0olwdePrXvoFdbc7vGxh9a7rb70pmK/NIASVBwmC4Q5jtFh0x5VHFNpaEOXlq1Z82XxyNPRsSUhBqOpPsY9Iuv+4UGimPy/RtuWi/ji+zZhm7BvrccO+jx7cWcgOz020VF4uKIZrmf+XRcVCx9NzUlrjA7MjcgIEhl8L15Ne7boOSwwuSkxLS80HuhN9hgeXASmO3FS+L8iuIQf1NcUnJQ1b6o7Oq84sz0lAT/WwZjEHXNIpgz3+13tTw5XZyZrTDFhhhjGPZsZevJxs3JWTE5Mb+dwzejKcGscWniyeyM1ITK8KhoYlggfz27Li0qRxEfFseDk+OV5yfMGeh53icxuKYyPiGGxsdijZMOiQYcE5c9eBBf1mgKh9WIkefqpXkJmsRgTDhRdJGmW3eBV3XEtYguZRblN7ZIZJLi+nztqcJAqDvXqhXNQ37lxcXFaq3BmgLzUSh346JPXkVbZZM0V4cJQ3DkhbAKWW2jSl9jpXm+tE0ua9BmFrF0NF/rc3pwjQGnhTb5XhMN6dBrWvU3LFbMv+ojqq+uqrFKsCyCNITfV6qlWCIMUf5CvkxaY2qnCnUQi3mqMo4RHMDVoU73E0urcYIw4CKjc+9qZb467P9idb2K501RRfUUi3GBfKqFryUdREw0ICRLlnGFLYQ6p34j+rY0Bef4F0ttPN/SKk3UmlQtlbTdJUTiSikUEJIWzivU9QRGJGOmeKzGdG07wwi+B3M6u0MDP8GCkfKkW03kLEsp1RpLB4HJmWY5XsPQRt7uWUgXz1FKlgfHZuO0lI0HB2yzcaxFWE5gI7HSOgPPYMxoMEdjFquNQvezJtYC3oeSyzmKpYVSKMFrccRoFhwe1K6FE1wjLThDs5nmWRrkWKGHQBx8MQ2OVUgD9WnSIwptoOKNJgYT2ggreCK3T7FQbfBHPKvRQHmCpM0maECsPOGtKguNtXpw2yathSOcXq8yYA3FG40UTI6MRW+ClTXD8YxNbdabzIKnhvpAqTB9mM3EaIUqWgmxWmENY8Y2G0OsLGF4As6cUFAhK2eFZBuxWmzEJky3HLZCErFYbVZisQh6W6AFzRYzZ4U6mo0wJ5tMRj0BDY16I2XRCcoTvYno1RxH1KpuyMSoZYiedFvl2m6K05EOJWvFREHkCiPT0k5UhHR282AUzZ2EPJCzxIYbWts5Iu+EkKyEaW1va8G4zExkXVwRxdtwdVoqxzeHFDfpwFZyTDciUgo15pyisK77tCk41mKlwnZ57Yo7HRTyIK0+tyovuUOrg3lRmZR54vTtdoOqzaQ00ipNfEj3bypdW0aeLsxkNal04q40jjOaNEWUNcBmzUzquGNUWjBnVT0wc+auxrxsRt+m1erEts52gnW0mrc0mWllOcNV6xsIx4k5sBgay7GZ5+hWjm9XiHXW/Hs14px8JZOnMqkrWAPbaWuNyVZySaby1BsXvfx/uXDk2j6f/WwiR2WQFmmpor36CifrFKZBaVlkyf3uvEw/zDDdFSa+oSo/Mc0cGJFM59uqKkoyw4z3oK/q1R3S3NyYwiKGSs3OICqlgqUr5BVVJsLCskHZVdTOYmtzudZQVaRtsBjzNarohlaLGrqyRqvksFGr1mksBp5vbmuXa8F9Maxef08L44CXq2hYEdis2Ep3WDHu1lZJNYI1ga2DddEWFuwGRhEn74B68/pmaCmLQQ0DoUMH6xoDjS0W2mYT+AkLTh12kRxjIVqMlQzDwh4MRh8YCoxUBSXsL6DKStgTGbXYvmbBqm4jMKk43KHhGJ4Wpnoi7xZkupS0iceNbS0PdAzYJsy8FMvrKJoWFh0Ua4FxZoF1CWEZnmVg/NHCGsnC8RZGWD7ACALXwSrsE7uguF5wMZyWVWLGCgNAGJEwZAxmizC4aze0hhRv/uzrz7xz/wlZuX/5OWzkPDzFwrgI37G7CQZq/U5a2LkRS2p8AVDbG2ENShhWYxVcBvdwlY0ccMCB/x9E/yfHgIeBgX0kpz9JDbTHn3iMbD9t4Kg/Zjro2WH2wGC4TB/3GJ16RYdM/PsjpQ3qUUI0tic273EKPytoaA8983S/4OxBfXmPdO6hTZn19z7SW0NmzgAKBJ+aN/0FBMzDP3j5xWlTp7yA0MvvvDRj+lSBdeaLL8LVHnxixYfzpowRBCbY42tmTUHzZr44Y/p0oA0ehVxnCsQPP50xfZrTK+iNaQhB/nPfc1suiMxy/fhjN/TJ1wsXvr8IuTm/jwY8CRrP2rZ19dKFKxB6c5WLW4+6aAJoN3vKuqUIrfPwRkuhckBYueq1Wa8tH+Tmsna5G/oAvbfhwA9ffYBmQ9LagU+9vHX9ctF2H/ddHmuXLvmLaKLHoKGi//EcOHH0hSi3JZMnLNuycONKkWhO6Lu+pz4Y9+JT+dEeX3+20u2DJUPOff2h07E10u3rT/pVx3ouGbnOb/sv60u8btb8eKG9fPNFr8aWkFD/lUsGjLlfX1dw09v1U6f0rB3z65a4SW5uOCPO8l+5THShwr/+0GA0szE5Pt+/YklASFvOBw1Lxg1YvDjcQ6xdJEIxW9dGLlaVmNxQwkeHZ4andCp3LROhzaKqpT9sdXWdYcj8ecCezz5avHgJQve2Llq08KisdRBaq/BB3y849vIeH9HA5a5oRocrdFqguytyRaPeXTTIzRWNSN/rBp362npXl78vC5gN5jXJZV8UQue3om/RBBe0eus0ZyQatWURckZjJi1DaPNK5xGukzdCA7+AnJxXfjxnzTpnyED4ocHAidBatAgiT4yfKZCWuDg7LwD1RZOdXRc5i+a5OCPnBbPeme+M5rsgFzTA5V17Z81Hg+bDdf6C+fMnQ3Ty5MmTJqFJkyZNhj87kMhOEEqdJBienQaw33sidoLA6fBNDjjggAMOOOCAAw444MD/Ao++0OE/pex9LFWAV7/MsT+mnDzgab+fELj2P0Z0T8/t0KH9vv3EfT/0Uu3XXzwfp+cR+F2yhw7s6SP+6LXNfv9GYOhVxbO/3H1ndzwMev4KlysI/XD0ykPKzm/+vZTP9+87i87019H7O2C81ZsYHo522olHBQ03fPmwHby8extjj9fv0KBn+7PrgK2dp8+Or+2R/afgZKKHnrkOocu/HEafIq/D++zHCXMEcrNLJprww+Gtdp6Xr5/cBwXwaDHyGNFl2LVtJHp+y4V9HldR7TO1OXnSv2qPHpU0LRwPGprVHrtWHIed56CBwxtOobxR0et9dvtMDYNcYt33oBGvLvvZ/buCe3O9fkHR7ezZE78V7Kk48SNae3j3r+dcdh3yPLMOMemZAT8d+OknNLRlxv5r8ktomNeZzXXHd3tGItOQBYePfjMUdX2649j+39xRtqend5wHssIpzAmP/d5Ih3Yf/vgy2vej+2p05PYCxf79e703rsIoAl1Ga0IQGr3ns0ju8r719lodA6VyPPadHoIObQ9EHp8fC927Hs3YAH3/E6TK9q4QmBZ4o3xgDz4VAftxtBtM9KPDxw6gFOjA858AYR1yR9DJ+06CwXx8XGj92997A5d7GHJf6+lu770L6IdvDnvc7OsKb/QdmPJ59LNgFx52E/EOFLrxD2PgUXv3eET2PwwZBxxwwAEHHHDAAQcccMCB/yqovhDzp5Tn7dfRj5Hp52Sm/TGlivQ8554FP6dnHiM6tefGDnp6ZT9R8Q/0yAP28mGP01PQpucpOZnaR8wb6mK/L4dfS68qT47oK7dtXt/jePOrwsYYoezJS3spo+cu//dSop9+fh4qEkI9e+m/wmPfwWt6E1PC0Vzh/sxU4WF/YlzfE9Fehc2jRnwIIo+8ApCaDM/535y/oudB/1CE8nvoQUEI5ZaMQ7FoxHihYok9pwIxNyJQfjG7yM7jV23FUEAGuoGG/Z6b++T7x9EdCxo7djFKKDse+cA/7/dhI8ILrhZaYVd5nZ4eYUFeh45li+MsyC8x7IGKnxW8FnLxt4xA3r7pLc8tFEefs9pQwLnDlkHvnxsTVT3lULJm1Min71YPGTZ0BTp5Iz22hhrihLyOXh/yxvFK5DV00Ltn9fSIFejoseDR4988jo5n1XHPvjQe+Y8eOW7teORzFnl3jxk3HvbhtjFu99GE2TNXoYkfXTz5zN8m/81lrY/wGgAKgNY+Nm1FyJnstp7WngpKXX5q4pwziF+4Co2MnRIxaSO6AtvxAXCYga5Nth9mXO9ANzfB6cLrmzZDrBZaO+yZaUNQGEpH78IT8pc+gzcLOuGZ9CvQojE1wtsV0TldwDVrA6r6fKBgezTKQ++5jR63uq8rVCgNw94fvQVhuWmMQHpKODT45E8W8GRfiO0L0f+JxQEHHHDAAQcccMABBxxw4L8K5WNCPdDYr4bHyOj699YD/rR3p009m1Vh34ofI0o/3KEPsT6Sn/VRFu3Qx+k5vH/P1P+SvW0o7jtmGNxLHuk0/GHyIx/HDBB2088hxA15eLzgRKh/L2X88CcIGtq/DRsO+Y96WI/5zyF7fk9wwvXlYai3oOG9r93/ZYrQGqJHmmTLx4I47sng2dfgoX8P/Z3x8Kb7EIJeQgOf4AU+ZN8yboSXr7c9P84eRi7/mD0JQtvgJf0xy7b98PL4OvSF2/tPjxiLNu4cnPLdB9uXTZy46vuWn+AMYeyyvz5TMh2NFdVt/2nTq+itr2XrXpkxIUZ48/65WdNQZ078rEnP34wbP/J1NP4N1dzZz1mnRA16bWgO8+Irb8ePdBo8501UOT2yrYqZvwAxpqyn50wsR/SQt+fK6mqHvYWa6zM1E+bWocbsmtqhb09HRTan0W9hVCpGHXU63XA4Q6gzviVDw2YOn4vY17tq9BYazX2zFM1DE5AKNsQN6IWOQoXxzR4DAaXkZmZ4IbINfAEZ5NY2aiQqgO8heKGD8ih725dTqBBOPR5wg4TzHivYTK3IwiIxUiAn+E6ADO75ioFxguRKXvhyoEzBAXHgYMQ/OdzJfr6iQSNGjxo5oq8rxiL1X6Az0EjhcGaU/QOMsUIfCwWOf8QC+j/N6P+Y4k9HTeMcXsMBBxxwwAEHHHBAwL8AbTjHKA=='],kuyt=[];const kuytuCoz=l=>kuyt[l]||(kuyt[l]=new Response(new Blob([Uint8Array.from(atob(KUYTU[l]),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer().then(b=>new Uint8Array(b)));
 const tuval=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return c};
 /* --- ortak: çizici, kısa yollar, insan malzemesi, eyersiz at (veteriner sayfası da kullanır) --- */
 function temel(kap,kuytu){
  const T=window.THREE,gr=Math.max(1,getGrade()),mobil=gr<2,S0=window.racingStock.safkan,D=TOREN.hazir,ren=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'}),cv=ren.domElement,sc=new T.Scene,cam=new T.PerspectiveCamera(24,1,.5,60);
  /* yaprak kenarlarında (alphaToCoverage) saydam kalan pikselden sayfanın rengi sızmasın */
  cv.style.background='#000';
  ren.toneMapping=T.ACESFilmicToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
  const tex=(w,h,f,o={})=>{const t=new T.CanvasTexture(tuval(w,h,f));t.colorSpace=o.veri?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=mobil?2:8;if(o.tekrar){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...o.tekrar)}return t},rasgele=s=>()=>(s=s*16807%2147483647)/2147483647;
  const put=(g,m,x=0,y=0,z=0,p=sc)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o},std=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.7,metalness:0,...o}),kutu=new T.BoxGeometry(1,1,1),blok=(m,x,y,z,a,b,c,p)=>{const o=put(kutu,m,x,y,z,p);o.scale.set(a,b,c);return o},golge=(o,at=true,al=true)=>{o.castShadow=at;o.receiveShadow=al;return o};
  /* insanlar */
  if(typeof KAR!=='undefined')KAR.v=0;const S=safkanKur(T,S0,{kalite:gr,gece:false,yagmur:false}),kd=new T.Texture(D.doku);kd.colorSpace=T.SRGBColorSpace;kd.flipY=false;kd.anisotropy=mobil?2:8;kd.needsUpdate=true;
  const kisiM=(ren9,ay9)=>{const kis9=seyisKis(ay9),m=new T.MeshStandardMaterial({map:kd,roughness:.78,metalness:0,alphaTest:.42,side:T.DoubleSide}),U={uTon:{value:new T.Color(ren9)}};m.envMapIntensity=.6;
   m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='attribute float aAo;varying float vAo'+(kis9?',vKol':'')+';\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAo=aAo;'+(kis9?'\nvKol=0.;\n#ifdef USE_SKINNING\nfor(int i=0;i<4;i++){int b9=int(skinIndex[i]+.5);if(b9==4||b9==5||b9==7||b9==8)vKol+=skinWeight[i];}\n#endif':''));
    s.fragmentShader='varying float vAo'+(kis9?',vKol':'')+';uniform vec3 uTon;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 {float yr=step(vMapUv.x,.3333)*step(vMapUv.y,.5)+step(.6667,vMapUv.x)*step(vMapUv.y,.2100),kr=yr*clamp((1.-diffuseColor.a)/.1216,0.,1.);diffuseColor.rgb*=mix(vec3(1.),uTon*.94+.03,kr);if(yr>.5)diffuseColor.a=1.;${kis9?'float kl9=smoothstep(.42,.60,vKol)*(1.-min(yr,1.));diffuseColor.rgb=mix(diffuseColor.rgb,(uTon*.94+.03)*.80,kl9);':''}}`).replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(1.,vAo,.50);').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse*=mix(.45,1.,vAo);reflectedLight.indirectSpecular*=vAo;')};m.customProgramCacheKey=()=>'halka-kisi'+(kis9?'k':'');return m};
  /* at: jokeysiz ve eyersiz, yalnız başlık */
  const basG=[0,1,2].map(l=>{const g=S.LOD[l].t,y=g.clone(),k=new Set([S.ix.kafa,S.ix.cene,S.ix.boyun3]),si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,sx=g.index.array,o=[];for(let i=0;i<sx.length;i+=3){let ok=true;for(let j=0;j<3;j++){const v=sx[i+j];let b=0;for(let q=1;q<4;q++)if(sw[v*4+q]>sw[v*4+b])b=q;if(!k.has(si[v*4+b]))ok=false}if(ok)o.push(sx[i],sx[i+1],sx[i+2])}y.setIndex(o);y.boundingSphere=g.boundingSphere;return y});
  const LV=mobil?1:0,govG=S.LOD[LV].g.clone();{const e=govG.attributes.aAo.array,n9=e.length;if(kuytu.length>=2*n9){govG.setAttribute('aAo',new T.BufferAttribute(kuytu.slice(0,n9),1,true));
   /* örtünün altında sırt içe basıktı: gövde kendi yüzeyine geri çıkar */
   }const P=Float32Array.from(govG.attributes.position.array);if(kuytu.length>=2*n9)for(let i=0;i<n9;i++){const d=kuytu[n9+i]/255*.050;if(!d)continue;const x=P[3*i],y=P[3*i+1]-1.36,l=Math.hypot(x,y)||1;P[3*i]+=x/l*d;P[3*i+1]+=y/l*d}
   /* böğür çukuru dolunca o bölgenin yüzey yönü de değişir: ince gövdeden hesaplanıp paketlendi */
   if(kuytu.length>=5*n9){const N9=govG.attributes.normal=govG.attributes.normal.clone(),k=new Int8Array(kuytu.buffer,kuytu.byteOffset+2*n9,3*n9);for(let i=0;i<n9;i++){const x=k[i],y=k[n9+i],z=k[2*n9+i];if(x||y||z){const l=Math.hypot(x,y,z);N9.setXYZ(i,x/l,y/l,z/l)}}}
   govG.boundingSphere=S.LOD[LV].g.boundingSphere;
   govG.setAttribute('position',new T.BufferAttribute(P,3))}basG.push(govG);
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),u9=V(),b9=V(),e9=V(),kay9=(o,a,b)=>{u9.copy(b).sub(a);const l=u9.length()||1e-3;o.position.copy(a).addScaledVector(u9,.5);o.scale.set(1,l/(o.geometry.parameters.height||1),1);o.quaternion.setFromUnitVectors(V(0,1,0),u9.multiplyScalar(1/l))};
  /* ahırda ve yolda ağızlık olmaz: gem halkası çıkarılır, başlık yulara döner */
  function yular(){for(const y of basG.slice(0,3)){const p=y.attributes.position.array,x=y.index.array,o=[],G9=[S.H.gem.L,S.H.gem.R||[-S.H.gem.L[0],S.H.gem.L[1],S.H.gem.L[2]]];for(let i=0;i<x.length;i+=3){let u=9;for(const g of G9){let m=0;for(let j=0;j<3;j++){const v=x[i+j]*3;m=Math.max(m,Math.hypot(p[v]-g[0],p[v+1]-g[1],p[v+2]-g[2]))}u=Math.min(u,m)}if(u>.056)o.push(x[i],x[i+1],x[i+2])}y.setIndex(o)}}
  /* bulutlu ve karlı günde güneş gölgesi silikleşir: insanın ve atın altına yumuşak koyuluk konur, yoksa havada duruyor gibi görünürler. uz: atın boyu k'nin hangi ekseninde */
  let tbM=null;const taban=(k,en=.85,boy=.95,guc=.60)=>{if(typeof G==='undefined'||!G||!(weatherOf(G.day)>0||typeof KAR!=='undefined'&&KAR.v))return null;if(!tbM)tbM=tex(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=8;i++){const r=i/8;g.addColorStop(r,'rgba(0,0,0,'+(Math.pow(1-r*r,1.6)).toFixed(3)+')')}c.fillStyle=g;c.fillRect(0,0,w,h)});const d=new T.Mesh(new T.PlaneGeometry(en,boy),new T.MeshBasicMaterial({map:tbM,color:0x000000,transparent:true,opacity:guc,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));d.rotation.x=-pi/2;d.position.y=.014-(k.userData.y||0);d.renderOrder=1;k.add(d);return d};
  /* yağmurda dışarıdaki at ıslanır */
  let isl9=0;const atl9=[],islat=k=>{isl9=k;for(const a of atl9)a.parca[0].material.userData.u.uIsl.value.set(k,-9,9,0)};
  function atYap(i,g0){const g=g0||atGorunum(i),a=S.yap({no:1,...g,forma:0xffffff,forma2:0xffffff,desen:0,kask:0,ortu:['#ffffff','#111111'],buyuk:false,kapuson:null,post:false,bandaj:null,bandajArka:false}),k=new T.Group;a.ayrinti(LV);a.parca[1].geometry=basG[LV];a.parca[0].geometry=govG;for(const m of a.parca)golge(m);a.kok.scale.setScalar(a.olc);k.add(a.kok);k.rotation.y=-pi/2;k.visible=false;sc.add(k);atl9.push(a);if(isl9)islat(isl9);return{i,a,k}}
  return{T,gr,mobil,D,ren,cv,sc,cam,kap,tex,rasgele,put,std,kutu,blok,golge,S,kisiM,basG,govG,LV,V,u9,b9,e9,kay9,atYap,islat,taban,yular,raf:0,son:0,at:null}}
 function kur(kap,kuytu){
  const B9=temel(kap,kuytu),{T,gr,mobil,D,ren,cv,sc,cam,tex,rasgele,put,std,kutu,blok,golge,S,kisiM,basG,V,b9,e9,kay9,atYap}=B9;ren.toneMappingExposure=1.05;sc.background=new T.Color(0x07080a);
  /* ortam yansıması: karanlık salonda tavandaki ışık kutuları */
  {const e=new T.Scene,k=(c,g,x,y,z,a,b,d)=>{const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(g),side:T.DoubleSide}),o=new T.Mesh(kutu,m);o.position.set(x,y,z);o.scale.set(a,b,d);e.add(o)};
   k(0x3a2f26,.9,0,0,0,30,14,30);k(0x4a3320,.8,0,-6.6,0,28,.4,28);k(0xfff0d8,16,-5,6.2,5,6,.3,3);k(0xfff0d8,16,5,6.2,5,6,.3,3);k(0xffe6c4,9,0,6.2,-4,9,.3,2);k(0xdfeaff,2.2,0,2.5,14.6,16,3,.3);
   const pm=new T.PMREMGenerator(ren);sc.environment=pm.fromScene(e,.03).texture;pm.dispose()}
  /* ışıklar: gölge düşüren ana ışık, arkadan kenar ışığı, yumuşak dolgu */
  const ana=new T.DirectionalLight(0xffeccf,3.0);ana.position.set(-3.6,7.6,6.4);ana.target.position.set(0,.8,-.2);ana.castShadow=true;ana.shadow.mapSize.set(mobil?1024:2048,mobil?1024:2048);Object.assign(ana.shadow.camera,{left:-7,right:7,top:4.2,bottom:-4,near:1,far:20});ana.shadow.bias=-.0006;ana.shadow.normalBias=.018;ana.shadow.radius=4;sc.add(ana,ana.target);
  const kenar=new T.DirectionalLight(0xfff4e2,1.5);kenar.position.set(4.5,6.2,-4.5);kenar.target.position.set(0,1.2,0);const yari=new T.HemisphereLight(0xfff0de,0x3a2a1c,.55);sc.add(kenar,kenar.target,yari);B9.isik={ana,kenar,yari};
  /* halka zemini: koyu kahverengi talaş; ortası aydınlık, kenarı karanlık */
  {const cz=(c,w,h)=>{const r=rasgele(4177);c.fillStyle='#5a4230';c.fillRect(0,0,w,h);for(let i=0;i<15000;i++){const x=r()*w,y=r()*h,l=5+r()*16,a=r()*pi,g=r();c.strokeStyle=g<.34?`rgba(40,25,14,${.25+r()*.35})`:g<.72?`rgba(118,90,64,${.22+r()*.35})`:`rgba(158,128,96,${.14+r()*.26})`;c.lineWidth=1.5+r()*3;for(const dx of [0,w,-w])for(const dy of [0,h,-h]){if(x+dx<-20||x+dx>w+20||y+dy<-20||y+dy>h+20)continue;c.beginPath();c.moveTo(x+dx,y+dy);c.lineTo(x+dx+Math.cos(a)*l,y+dy+Math.sin(a)*l);c.stroke()}}};
   const m=std(0xffffff,{map:tex(1024,1024,cz,{tekrar:[7,7]}),roughness:.96});m.bumpMap=m.map;m.bumpScale=3.2;m.envMapIntensity=.5;
   m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vYer;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYer=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader='varying vec3 vYer;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float u9=length((vYer.xz-vec2(0.,.1))*vec2(.62,1.));diffuseColor.rgb*=mix(1.06,.20,smoothstep(1.0,6.4,u9));')};
   const f=golge(put(new T.PlaneGeometry(34,30),m,0,0,8),false);f.rotation.x=-pi/2}
  /* arka duvar: altta ceviz lambri, üstte kadife perde; hafif kavisli */
  const DR=11.5,DZ=8.1,duvarZ=x=>DZ-Math.sqrt(DR*DR-x*x);
  const ahsap=(g,koyu)=>(c,w,h)=>{const r=rasgele(g);c.fillStyle=koyu;c.fillRect(0,0,w,h);for(let i=0;i<260;i++){const x=r()*w,k=r();c.strokeStyle=k<.5?`rgba(20,9,3,${.06+r()*.16})`:`rgba(196,128,72,${.04+r()*.10})`;c.lineWidth=.6+r()*3.4;c.beginPath();c.moveTo(x,0);const s=(r()-.5)*26;c.bezierCurveTo(x+s,h*.3,x-s,h*.7,x+s*.4,h);c.stroke()}};
  const ceviz=std(0xffffff,{map:tex(512,512,ahsap(901,'#4a2a17')),roughness:.42});ceviz.envMapIntensity=.55;const cevizK=std(0xffffff,{map:tex(512,512,ahsap(377,'#2e190e')),roughness:.40});cevizK.envMapIntensity=.55;const pirinc=std(0xb98d45,{metalness:1,roughness:.30});pirinc.envMapIntensity=1.1;
  {const n=mobil?380:760,ps=[],uv=[],ix=[],rk=[],Y=[1.24,2.2,3.4,5.6];for(let i=0;i<=n;i++){const a=-1.02+2.04*i/n,p=Math.sin(i/n*pi*74)*.085+Math.sin(i/n*pi*25+1.3)*.035+Math.sin(i/n*pi*163)*.014,koyu=.34+.66*yum((.10-p)/.20);for(let j=0;j<4;j++){const R=DR+p*(.75+.25*j/3);ps.push(Math.sin(a)*R,Y[j],DZ-Math.cos(a)*R);uv.push(i/n*30,j/3);rk.push(koyu,koyu,koyu)}if(i)for(let j=0;j<3;j++){const q=(i-1)*4+j;ix.push(q,q+4,q+1,q+1,q+4,q+5)}}
   const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(rk,3));g.setIndex(ix);g.computeVertexNormals();
   const m=new T.MeshPhysicalMaterial({vertexColors:true,color:0x12492f,roughness:.92,metalness:0,sheen:1,sheenRoughness:.42,sheenColor:new T.Color(0x2f7a55),side:T.DoubleSide});m.envMapIntensity=.32;m.onBeforeCompile=s=>{s.vertexShader='varying float vUst,vYan;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvUst=position.y;vYan=abs(position.x);');s.fragmentShader='varying float vUst,vYan;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(1.,.16,smoothstep(2.3,4.8,vUst))*mix(1.,.45,smoothstep(3.5,7.5,vYan));')};
   golge(put(g,m),false);
   const lt=tex(512,512,(c,w,h)=>{ahsap(733,'#331c0f')(c,w,h);const k=54,e=(x0,y0,x1,y1,r9,g9)=>{c.strokeStyle=r9;c.lineWidth=g9;c.beginPath();c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke()};c.fillStyle='rgba(74,42,22,.55)';c.fillRect(k,k,w-2*k,h-2*k);
     for(const [q,a,b] of [[k,'rgba(0,0,0,.55)','rgba(214,150,92,.34)'],[k+30,'rgba(214,150,92,.30)','rgba(0,0,0,.45)']]){e(q,q,w-q,q,a,8);e(q,q,q,h-q,a,8);e(q,h-q,w-q,h-q,b,8);e(w-q,q,w-q,h-q,b,8)}},{tekrar:[1,1]});
   const lm=std(0xffffff,{map:lt,roughness:.44,side:T.DoubleSide});lm.envMapIntensity=.45;lm.onBeforeCompile=s=>{s.vertexShader='varying float vYan;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYan=abs(position.x);');s.fragmentShader='varying float vYan;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(1.,.42,smoothstep(2.6,7.5,vYan));')};
   const lam=new T.CylinderGeometry(DR-.06,DR-.06,1.24,64,1,true,pi-1.02,2.04),L=golge(put(lam,lm,0,.62,DZ),false);L.geometry.attributes.uv.array.forEach((v,i,a)=>{if(i%2===0)a[i]=v*18});
   for(const [y,k] of [[1.26,.035],[.10,.05]]){const t=put(new T.TorusGeometry(DR-.10,k,6,90,2.04),y>1?pirinc:cevizK,0,y,DZ);t.rotation.set(-pi/2,0,pi/2-1.02+pi/2-pi/2);t.rotation.set(pi/2,0,-pi/2-1.02)}}
  /* kürsü */
  const KZ=-2.35,kur9=new T.Group;kur9.position.set(0,0,KZ);sc.add(kur9);
  golge(blok(cevizK,0,.62,-.35,3.5,1.24,1.5,kur9));golge(blok(ceviz,0,1.78,.30,3.1,1.10,.14,kur9));golge(blok(cevizK,0,2.36,.18,3.3,.07,.56,kur9));golge(blok(cevizK,0,1.25,.36,3.5,.09,.16,kur9));
  for(const x of [-1.52,1.52])golge(blok(cevizK,x,1.80,.33,.13,1.12,.20,kur9));for(const x of [-1.1,1.1]){golge(blok(ceviz,x,.62,.42,.98,.92,.04,kur9))}
  {const t=tex(1024,300,(c,w,h)=>{c.fillStyle='#0e2f22';c.fillRect(0,0,w,h);c.strokeStyle='#c9a050';c.lineWidth=7;c.strokeRect(14,14,w-28,h-28);c.lineWidth=2;c.strokeRect(27,27,w-54,h-54);c.fillStyle='#e7cf92';c.textAlign='center';c.textBaseline='middle';c.font='700 128px "ATM Dar",Arial';c.fillText(amrMi()?'BLUEGRASS':'AJK',w/2,112,w-90);c.font='600 60px "ATM Dar",Arial';c.fillText('Safkan Müzayedesi',w/2,214)});const m=std(0xffffff,{map:t,roughness:.55});m.envMapIntensity=.5;put(new T.PlaneGeometry(2.42,.71),m,0,1.80,.378,kur9)}
  /* mikrofon, tokmak altlığı, kâğıtlar */
  const siyah=std(0x14161a,{roughness:.45,metalness:.3});{const m=put(new T.CylinderGeometry(.007,.007,.44,6),siyah,.10,2.60,.16,kur9);m.rotation.x=-.55;put(new T.SphereGeometry(.026,12,10),siyah,.10,2.785,.045,kur9);golge(put(new T.CylinderGeometry(.075,.082,.03,20),cevizK,-.34,2.41,.14,kur9));const k=blok(std(0xece7da,{roughness:.9}),.42,2.40,.12,.30,.008,.21,kur9);k.rotation.y=.12}
  /* iki yandaki ışıklı panolar */
  const pano=(x,w)=>{const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*1.16/w);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const g=new T.Group,z=duvarZ(x)+.34;g.position.set(x,2.36,z);g.rotation.y=-Math.asin(x/DR)*1.25;sc.add(g);golge(blok(siyah,0,0,-.05,w+.12,1.28,.10,g),true,false);const m=new T.MeshBasicMaterial({map:t,toneMapped:false});put(new T.PlaneGeometry(w,1.16),m,0,0,.004,g);return{c,t,x:c.getContext('2d'),y:''}};
  const P1=pano(-3.75,3.35),P2=pano(3.75,3.35);
  function panoYaz(P,anahtar,f){if(P.y===anahtar)return;P.y=anahtar;const {x:c}=P,w=P.c.width,h=P.c.height;c.fillStyle='#07090b';c.fillRect(0,0,w,h);f(c,w,h);c.fillStyle='rgba(0,0,0,.20)';for(let i=0;i<h;i+=4)c.fillRect(0,i,w,1);P.t.needsUpdate=true}
  const sig=(c,m,W,b)=>{let s=b;do{c.font='700 '+s+'px "ATM Dar",Arial';if(c.measureText(m).width<=W)break;s-=4}while(s>40);return s};
  /* insanlar */
  const muz=S.insan(S.geo(D.H.antrenor.g,D),D.H.antrenor.J,kisiM('#7a1220'),false),muzK=new T.Group;muzK.add(muz.kok);muzK.position.set(-.12,1.24,KZ-.42);sc.add(muzK);golge(muz.ag);
  const kat=S.insan(S.geo(D.H.sahip.g,D),D.H.sahip.J,kisiM('#1b2a4a'),false),katK=new T.Group;katK.add(kat.kok);katK.position.set(.98,1.24,KZ-.46);katK.rotation.y=-.10;sc.add(katK);golge(kat.ag);
  const tok=new T.Group;sc.add(tok);{const b=golge(put(new T.CylinderGeometry(.030,.030,.095,16),cevizK,0,0,0,tok));b.rotation.z=pi/2;for(const x of [-.036,.036]){const h=put(new T.TorusGeometry(.0305,.0035,6,18),pirinc,x,0,0,tok);h.rotation.y=pi/2}const s=golge(put(new T.CylinderGeometry(.0085,.011,.23,10),ceviz,0,0,.125,tok));s.rotation.x=pi/2}
  const sey=S.seyis({g:S.geo(D.H.seyis.g,D),J:D.H.seyis.J,m:kisiM('#0f4a33')}),seyK=new T.Group;seyK.add(sey.kok);sc.add(seyK);golge(sey.ag);
  const ip=golge(put(new T.CylinderGeometry(.0085,.0085,1,6),std(0x4a2a18,{roughness:.55})),true,false),sark=golge(put(new T.CylinderGeometry(.008,.006,.42,6),ip.material),true,false);
  return{...B9,muz,muzK,kat,sey,seyK,ip,sark,tok,panoYaz,P1,P2,sig,KZ,sira:null,isR:1,el:0,h:null,z:null}}
 /* serbest alan: üst şeritle alt pano arasında kalan yer */
 function boyut(q){
  const e=q.kap.parentNode,w=e.clientWidth,h=e.clientHeight;if(!w||!h)return;const al=s=>{const x=e.querySelector(s);return x&&x.offsetParent!==null&&x.offsetHeight?x.getBoundingClientRect():null},r0=e.getBoundingClientRect(),u=al('.mzUst'),p=[al('.mzAt'),al('.mzSoz')].filter(Boolean),yat=innerHeight<=560&&innerWidth>=600,pn=yat?al('.mzPano'):null;
  const y0=u?u.bottom-r0.top:0,y1=p.length?Math.min(...p.map(x=>x.top))-r0.top:h,x1=pn?pn.left-r0.left:w,k=[w,h,y0|0,y1|0,x1|0].join();if(q.bk===k)return;q.bk=k;
  const dpr=Math.min(devicePixelRatio||1,q.mobil?1.6:2);q.ren.setPixelRatio(dpr);q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';
  /* görülen yükseklik en az 3.35 m, genişlik en az 3.5 m */
  const ah=Math.max(80,y1-y0),aw=Math.max(80,x1),orta=!p.length,m=orta?Math.max(4.9,9.6*ah/aw*(aw<700?.62:1)):Math.max(3.30,4.45*ah/aw),U=12.6,H9=m*h/ah;q.cam.fov=2*Math.atan(H9/2/U)*180/pi;q.cam.aspect=w/h;q.cam.setViewOffset(w,h,(w-x1)/2,h/2-(y0+y1)/2,w,h);q.cam.updateProjectionMatrix();q.kay=orta?0:-.42*yum((1.9-aw/ah)/.9);
  /* yayın penceresi: serbest alanın sol altı, dar ekranda sol üstü */
  if(orta)q.pipK=null;else{const dar=aw<620,pw=Math.round(dar?Math.max(118,aw*.36):Math.min(300,Math.max(210,aw*.225))),ph=Math.round(pw*.62);q.pipK=[dar?8:18,Math.round(dar?y0+8:y1-ph-18),pw,ph]}} /* dar ekranda seyis de görünsün diye biraz sola bakar */
 function kare(q,t){
  const z=q.z,h=q.h,s=mzSimdi()-(z&&z.lig?MZS.GEC:0),L=h&&h.L||null,T=q.T,g=t/1000;boyut(q);
  /* at değişimi: salona girecek at sahnede yokken kurulur */
  const iste=L?L.i:null;if(iste!==null&&(!q.at||q.at.i!==iste)){if(q.at)sil(q,q.at);if(q.sira&&q.sira.i===iste){q.at=q.sira;q.sira=null}else q.at=q.atYap(iste);q.at.k.visible=true}
  const sonraki=z&&z.lot&&(L?z.lot[L.k+1]:h&&h.durum==='geri'?z.lot[0]:null);if(sonraki&&!q.sira&&(!q.at||q.at.i!==sonraki[0])&&(!L||s>L.acik+1500))q.sira=q.atYap(sonraki[0]);
  if(q.at&&L){
   const a=q.at.a,ad=ADIM*a.stil.adim/ADIM,tg=(s-L.bas)/1000,tv=(GIR-HIZ*DUR0*.5)/HIZ,tk=L.bit?(s-L.bit)/1000-1.6:-1;let x,u,faz; /* x: durduğu yere göre (ileri +), u: hız oranı */
   if(tk>0){u=Math.min(1,tk/KALK);x=tk<KALK?HIZ*tk*tk/KALK/2:HIZ*(tk-KALK/2);faz=FAZ0+kalanFaz(u,KALK)/ad+(tk>KALK?HIZ*(tk-KALK)/ADIM/ad:0)}
   else if(tg<tv){u=1;x=HIZ*tg-GIR;faz=FAZ0-(kalanFaz(1,DUR0)+HIZ*(tv-tg)/ADIM)/ad}
   else{u=Math.max(0,1-(tg-tv)/DUR0);x=-HIZ*DUR0*.5*u*u;faz=FAZ0-kalanFaz(u,DUR0)/ad}
   a.poz({faz,w:0,yur:GEN0+(1-GEN0)*u,t:g,guc:0,ter:0,hiz:0});q.at.k.position.set(.25-x,0,0);q.at.k.updateMatrixWorld(true);
   /* seyis: atın yakın yanında, başının hizasında yürür; at durunca bir iki adım öne geçip ona döner. yer: 0 yanında, 1 önünde */
   const yer=tk>0?1-ara(-.2,1.1,tk):ara(tv-.1,tv+DUR0+.35,tg),k=q.seyK,yuru=tk>0?ara(0,.5,tk):1-ara(tv+DUR0-.15,tv+DUR0+.35,tg);
   const sx=.25-x-1.36-1.02*yer,sz=.80-.52*yer;if(q.sx9===undefined||Math.abs(sx-q.sx9)>.6){q.sx9=sx;q.sf9=0}q.sf9+=Math.hypot(sx-q.sx9,sz-(q.sz9??sz))/1.30;q.sx9=sx;q.sz9=sz;
   k.position.set(sx,0,sz);k.rotation.y=-pi/2+yer*(pi/2+1.02);
   const M9=q.sey.ag.skeleton.boneMatrices;let av;
   if(yuru<1){q.sey.dur({t:g,o:2.2,gov:[.04,.01],bas:[-.10+.10*Math.sin(g*.4),.02],R:{h:[-.05,1.24,.42],y:[-.7,-1,-.3],av:[.5,-.6,0]},L:{h:[.13,1.02,.35],y:[.7,-1,-.3],av:[-.6,-.5,0]}});av=q.sey.avuc.R.slice();if(yuru>0)q.y9=(q.y9||new Float32Array(M9.length)),q.y9.set(M9)}
   if(yuru>0){q.sey.poz({faz:q.sf9,t:g,sagEl:[-.36,1.36,.40],bak:-.10});if(yuru<1){for(let i=0;i<M9.length;i++)M9[i]=q.y9[i]+(M9[i]-q.y9[i])*yuru;av=q.sey.avuc.R.map((v,i)=>av[i]+(v-av[i])*yuru)}else av=q.sey.avuc.R}
   k.updateMatrixWorld(true);q.b9.set(...a.noktaTasi('cene',q.S.H.gem.L)).applyMatrix4(a.kok.matrixWorld);q.e9.set(...av).applyMatrix4(k.matrixWorld);q.kay9(q.ip,q.b9,q.e9);q.b9.copy(q.e9);q.b9.y-=.36;q.b9.x+=.05+.03*Math.sin(g*2.1);q.b9.z+=.04;q.kay9(q.sark,q.e9,q.b9);
   q.seyK.visible=q.ip.visible=q.sark.visible=Math.abs(x)<9.5}
  else{q.seyK.visible=q.ip.visible=q.sark.visible=false;if(q.at)q.at.k.visible=false}
  /* müzayedeci: teklif gelince o yöne el uzatır, satışta tokmağı vurur */
  let vur=0,uzat=0,yon=0;if(L){const n=L.tek.length;if(q.n9!==L.k+'_'+n){q.n9=L.k+'_'+n;q.tk9=n?g:-9;q.yon9=n?(hashStr('y'+n+L.i)%3-1)*.24:0}uzat=ara(0,.22,g-q.tk9)*(1-ara(.9,1.35,g-q.tk9));yon=q.yon9;if(L.bit&&L.kim!==null){const v=(s-L.bit-MZS.KAPAN)/1000+.30;vur=v>0&&v<.9?v:0}}
  const kal=vur?vur<.22?yum(vur/.22):vur<.30?1-(vur-.22)/.08:vur<.40?.35*Math.sin((vur-.30)/.10*pi):0:0,M=q.muz;
  M.dur({t:g,o:.7,gov:[.05*Math.sin(g*.31)+yon*uzat,.03],bas:[.22*Math.sin(g*.23)+yon*uzat*1.6,.05+.04*(1-uzat)],L:{h:[.27+.10*uzat,1.16+.27*uzat,.36+.18*uzat],y:[.8,-1,-.35],av:[-.2,-1+.6*uzat,.1+.5*uzat]},R:{h:[-.27,1.20+.27*kal,.42-.08*kal],y:[-.8,-1,-.35],av:[.5,-.85,0]}});
  q.kat.dur({t:g,o:3.3,gov:[.02,.10],bas:[.10*Math.sin(g*.19)+.12*uzat,.30-.22*uzat],L:{h:[.16,1.16,.40],y:[.8,-1,-.3],av:[0,-1,.1]},R:{h:[-.12+.03*Math.sin(g*1.3),1.17,.42+.015*Math.sin(g*2.6)],y:[-.8,-1,-.3],av:[0,-1,.1]}});
  q.muzK.updateMatrixWorld(true);q.e9.set(...M.avuc.R).applyMatrix4(q.muzK.matrixWorld);q.tok.position.set(q.e9.x+.01,q.e9.y+.008,q.e9.z+.13);q.tok.rotation.set(-.10-.75*kal,0,0);q.tok.position.y+=.09*kal;q.tok.position.z+=-.02*kal;
  /* panolar */
  const lot=z&&z.lot;if(L){const ben=L.kim===z.ben;q.panoYaz(q.P1,'a'+L.k,(c,W,H)=>{c.textBaseline='middle';c.textAlign='left';c.fillStyle='#ffd24a';c.font='700 '+(H*.52|0)+'px "ATM Dar",Arial';const n=String(L.k+1+(z.bas||0));c.fillText(n,38,H*.52);const x0=60+c.measureText(n).width+26;c.fillStyle='#f4f2ea';const b=q.sig(c,HORSES[L.i][0],W-x0-30,H*.36|0);c.fillText(HORSES[L.i][0],x0,H*.38);c.font='500 '+(H*.18|0)+'px "ATM Dar",Arial';c.fillStyle='#c9c7be';c.fillText(mzTanim(L.i),x0,H*.70)});
   q.panoYaz(q.P2,'b'+L.fiyat+'|'+L.kim+'|'+L.bit,(c,W,H)=>{c.textBaseline='middle';c.textAlign='center';c.fillStyle=L.bit?'#ff5a4a':'#ffd24a';const f=fmt(L.fiyat),b=q.sig(c,f,W-60,H*.52|0);c.fillText(f,W/2,H*.40);c.fillStyle='#f4f2ea';c.font='600 '+(H*.19|0)+'px "ATM Dar",Arial';c.fillText(L.kim===null?(L.bit?'Satılmadı':'Açılış'):(L.bit?'Satıldı: ':'')+(ben?z.lig?G.stable:'Sen':mzAd(z,L.kim)),W/2,H*.77,W-50)})}
  else{q.panoYaz(q.P1,'bos',(c,W,H)=>{c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f4f2ea';c.font='700 '+(H*.34|0)+'px "ATM Dar",Arial';c.fillText('Safkan Müzayedesi',W/2,H*.5,W-60)});q.panoYaz(q.P2,'bos',(c,W,H)=>{c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffd24a';c.font='700 '+(H*.40|0)+'px "ATM Dar",Arial';c.fillText('AT TV',W/2,H*.5)})}
  /* kamera: salondan, ağır ağır gezinir; çekiç yaklaştıkça biraz yaklaşır */
  const yak=L&&!L.bit&&L.kim!==null?ara(MZS.SES1,MZS.CEKIC,s-L.t):0;q.yak=(q.yak||0)+(yak-(q.yak||0))*.04;const dr=Math.sin(g*.11)*.9;q.cam.position.set(dr+q.kay,2.05+.12*Math.sin(g*.07),12.6-1.5*q.yak);q.cam.lookAt(dr*.12+q.kay,1.40,0);
  if(q.salon)SALON.kare(q,q.salon,g,s,L,z);q.ren.render(q.sc,q.cam);SALON.pencere(q,q.salon,q.pipK)}
 function sil(q,o){o.a.at();q.sc.remove(o.k)}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Satış halkası',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* at, insan ve yazı paketleri inene kadar bekler; 3B kapalıysa boş döner */
 async function bekle(kap,surer,o={}){
  if(typeof G!=='undefined'&&G&&G.view3d===false||getGrade()<1||!window.THREE)return null;try{loadRaceMedia()}catch(e){}
  /* seyislerin kendi insan modeli önceden iner: sahne açıldıktan sonra kıyafeti değişmesin (yavaş bağlantıda en çok 1,6 sn beklenir) */
  const sy=o.seyis===0||getGrade()<2?null:KISI.seyisHazir(o.seyis||2,o.ay).catch(()=>null);
  for(let i=0;i<300;i++){if(!surer()||!kap.isConnected)return null;if(window.racingStock&&window.racingStock.safkan&&window.TOREN&&torenPaketi())break;await new Promise(f=>setTimeout(f,100))}
  if(!surer()||!kap.isConnected||!(window.racingStock&&window.TOREN&&TOREN.hazir))return null;try{await document.fonts.load('700 60px "ATM Dar"')}catch(e){}
  if(sy)await Promise.race([sy,new Promise(f=>setTimeout(f,1600))]);if(!surer()||!kap.isConnected)return null;return kuytuCoz(Math.max(1,getGrade())<2?1:0)}
 function bosalt(q){cancelAnimationFrame(q.raf);if(window.SALON)SALON.kapat(q,q.salon);try{for(const o of [q.at,q.sira])if(o)o.a.at();for(const a of q.uzakAt9||[])a.at();q.S.dispose();for(const g of q.basG)g.dispose();q.sc.traverse(o=>{if(o.geometry)o.geometry.dispose();for(const m of [].concat(o.material||[])){for(const k of ['map','bumpMap'])if(m[k])m[k].dispose();m.dispose()}});q.ren.dispose();q.ren.forceContextLoss()}catch(e){}q.cv.remove()}
 async function ac(kap){
  kapat();const no=++istek,ku=await bekle(kap,()=>no===istek);
  if(!ku||no!==istek||!kap.isConnected)return;let q;try{q=kur(kap,ku)}catch(e){console.warn('Satış halkası',e);return}A=q;q.z=MZ;q.h=MZ&&MZ.hal||null;q.cv.className='mzYeni3';kap.append(q.cv);boyut(q);q.ren.compile(q.sc,q.cam);dongu(q);
  /* izleyiciler ayrı dosyada: inince yerlerini alırlar */
  HALK3.yukle('halk-o').then(p=>{if(A===q){q.salon=SALON.kur(q,p);q.ren.compile(q.sc,q.cam)}}).catch(e=>console.warn('Salon',e))}
 function kapat(){istek++;const q=A;A=null;if(q)bosalt(q)}
 /* koşu ve padok: sırt örtünün altında içe basıktır; örtünün arkasında kalan şerit eski yüzeyine döner, yoksa sağrıda örtünün gerisinde basamak ve koyu noktalar görünür */
 function govdeDuz(S){for(const l of [0,1])kuytuCoz(l).then(k=>{const g=S.LOD[l].g,a=g.attributes,A=a.aAo.array,n=A.length,P=a.position.array,t=S.LOD[l].t.attributes,U=t.uv.array,Q=t.position.array;if(k.length<5*n||g.userData.duz9)return;g.userData.duz9=1;let zr=9;for(let i=0;i<U.length/2;i++)if(U[2*i]<.402&&U[2*i+1]>.645)zr=Math.min(zr,Q[3*i+2]);if(zr>0)return;
  const Y=new Int8Array(k.buffer,k.byteOffset+2*n,3*n),z1=zr+.045,z0=zr+.015;for(let i=0;i<n;i++){const z=P[3*i+2];if(z>z1||P[3*i+1]<.9)continue;const f=Math.min(1,(z1-z)/(z1-z0)),d=k[n+i]/255*.050*f;if(d){const x=P[3*i],y=P[3*i+1]-1.36,r=Math.hypot(x,y)||1;P[3*i]+=x/r*d;P[3*i+1]+=y/r*d}A[i]=Math.max(A[i],A[i]+(k[i]-A[i])*f);const x=Y[i],y=Y[n+i],w=Y[2*n+i];if(f>.5&&(x||y||w)){const r=Math.hypot(x,y,w);a.normal.setXYZ(i,x/r,y/r,w/r)}}
  a.position.needsUpdate=a.normal.needsUpdate=a.aAo.needsUpdate=true}).catch(e=>console.warn('Gövde',e))}
 return{temel,govdeDuz,bekle,bosalt,sil,ac,kapat,durum(z,h){if(A){A.z=z;A.h=h}},sahne:()=>A,kare:t=>A&&kare(A,t)}})();
window.HALKA=HALKA;
/* ===== TARAMA: veteriner görüntüleri (28.12.2026-3) =====
   Ultrason her karede hesapla çizilir (doku katmanları + benek gürültüsü), röntgen kendi modelimizden üretilmiş filmdir (gorsel3/klinik/rontgen.c).
   Hepsi temsilidir; ölçüler sakatlığın gününden gelir. ===== */
const TARAMA=(()=>{
 const W=640,H=420,N=256,G9=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
 let benek=null;const zar=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 function benekKur(){ /* yana doğru yayılmış benek: gerçek ultrasonda olduğu gibi derinlikte iri */
  const r=zar(77),a=new Float32Array(N*N);for(let i=0;i<a.length;i++)a[i]=Math.sqrt(-2*Math.log(1-r()*.9999));const b=new Float32Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let t=0,w=0;for(let k=-2;k<=2;k++){const g=Math.exp(-k*k/2.6);t+=a[y*N+(x+k&N-1)]*g;w+=g}b[y*N+x]=t/w}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++)a[y*N+x]=(b[(y+N-1&N-1)*N+x]*.35+b[y*N+x]+b[(y+1&N-1)*N+x]*.35)/1.7;return benek=a}
 const gur=(p,x,y)=>{const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b),h=(m,n)=>{let k=Math.imul(m,374761393)+Math.imul(n,668265263)+Math.imul(p,1274126177)|0;k=Math.imul(k^k>>>13,1274126177);return((k^k>>>16)>>>0)%65536/65535};return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
 /* doku haritası: yer 'ybt' | 'dbt' | 'ab', sid 0-1 */
 const harita=new Map;
 function kurHarita(yer,sid,toh){
  const k=yer+sid.toFixed(2)+toh;if(harita.has(k))return harita.get(k);const E=new Float32Array(W*H),O=300,B=12,S=[]; /* sol 300: enine kesit, sağ: boyuna */
  const ks=yer==='ybt'?1+.45*sid:1,kd=yer==='dbt'?1+.28*sid:1,ka=yer==='ab'?1+.35*sid:1,cx=(toh%7-3)*.045;
  const L={ybt:{v:u=>.150+.070*u*u,a:.60,b:.056*ks},dbt:{v:u=>.312+.02*u*u,a:.44,b:.084*kd},icl:{v:u=>.452+.03*u*u,a:.42,b:.036},ab:{v:u=>.605,a:.47,b:.072*ka}},le=L[yer],la=le.a*(.16+.40*sid),lb=le.b*(.42+.40*sid),lv=le.v(cx)+.01;
  for(let y=0;y<H;y++){const v=y/H;for(let x=0;x<W;x++){let e=0;
   if(x<O){const u=(x-O/2)/(O/2),kv=.030+.055*u*u,q=v-kv;if(q>0){
     e=.17+.10*gur(3,u*9,v*26);if(q<.012)e=.95;else if(q<.020)e=.35;else if(q<.032)e=.72;else if(q<.05)e=.34;
     const el=(o,b)=>{const a=(u/o.a)**2+((v-o.v(u))/o.b)**2;if(a<1.35){const ic=1-G9(.88,1.06,a),ke=Math.exp(-(((a-1)/.10)**2));e=e*(1-ic)+b*ic+.20*ke}};el(L.icl,.50);el(L.ab,.60);el(L.dbt,.74);el(L.ybt,.66);
     for(const s of [-1,1]){const d=Math.hypot((u-s*.60)*.78,(v-.40)*1.2)/.052;if(d<1.5){const ic=1-G9(.8,1,d);e=e*(1-ic)+.02*ic+.32*Math.exp(-(((d-1.08)/.13)**2))}}
     const kb=.755+.085*u*u;if(v>kb){const m=v-kb;e=m<.016?1.15:.045+.10*Math.exp(-m*16)}
     {const g=.34*(gur(9,u*16+4,v*60)-.5),d=Math.sqrt(((u-cx)/la)**2+((v-lv)/lb)**2)+g;const i=1-G9(.72,1.06,d);e*=1-.86*i}
     e*=(1-G9(.82,.97,Math.abs(u)))}}
   else if(x>O+B){const u=(x-O-B)/(W-O-B),eg=.012*(u-.5),q=v-.030;if(q>0){e=.18+.09*gur(5,u*12,v*30);if(q<.012)e=.95;else if(q<.020)e=.35;else if(q<.032)e=.72;else if(q<.05)e=.34;
     const bant=(o,b,k9)=>{const a=Math.abs(v-eg-o.v(0))/o.b;if(a<1.25){const lif=.52+.62*gur(11,u*2.6,(v-eg)*H*.52+k9),ic=1-G9(.90,1.05,a);e=e*(1-ic)+b*lif*ic+.24*Math.exp(-(((a-1.02)/.09)**2))}};bant(L.icl,.52,3);bant(L.ab,.62,17);bant(L.dbt,.80,31);bant(L.ybt,.72,47);
     const kb=.755+.02*Math.sin(u*2.2);if(v>kb){const m=v-kb;e=m<.014?1.15:.045+.10*Math.exp(-m*16)}
     {const lx=.16+.22*sid,g=.40*(gur(13,u*22,v*52)-.5),d=Math.sqrt(((u-.52)/lx)**2+((v-eg-lv)/(lb*.92))**2)+g,i=1-G9(.70,1.08,d);e*=1-.84*i}
     e*=G9(0,.02,u)*(1-G9(.98,1,u))}}
   E[y*W+x]=e*(1-.30*v)}}
  if(harita.size>5)harita.clear();const o={E,lez:{x:(O/2+cx*O/2)/W,y:lv,a:la*O/2/W,b:lb,x2:(O+B+.52*(W-O-B))/W,a2:(.16+.22*sid)*(W-O-B)/W},oran:Math.round(100*la*lb/(le.a*le.b)),boy:(1.1+3.2*sid)};harita.set(k,o);return o}
 const yaz9=(c,t,x,y,b,r,h='left',k=600)=>{c.font=k+' '+b+'px "ATM Dar",Arial';c.textAlign=h;c.fillStyle=r;c.fillText(t,x,y)};
 let im=null;
 /* o: {yer, sid, toh, ad, tarih, ayak}; t: saniye (prob hafifçe oynar) */
 function ultrason(cv,o,t=0){
  if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const c=cv.getContext('2d'),P=benek||benekKur(),m=kurHarita(o.yer,o.sid,o.toh),E=m.E;im??=c.createImageData(W,H);const d=im.data,f=t*2.2,i0=Math.floor(f),fr=f-i0,ka=(n)=>[Math.imul(n,97)&N-1,Math.imul(n,57)&N-1],[ax,ay]=ka(i0),[bx,by]=ka(i0+1);
  for(let y=0,q=0,p=0;y<H;y++){const y1=(y+ay&N-1)*N,y2=(y+by&N-1)*N;for(let x=0;x<W;x++,p++,q+=4){const e=E[p];if(e<.004){d[q]=3;d[q+1]=4;d[q+2]=6;d[q+3]=255;continue}const s=P[y1+(x+ax&N-1)]*(1-fr)+P[y2+(x+bx&N-1)]*fr;let g=e*(.30+.62*s);g=g>1.25?1.25:g;g=255*(g<1?Math.pow(g,1.12)*.92:.92+.3*(g-1));d[q]=g*.97;d[q+1]=g;d[q+2]=g*1.02+3;d[q+3]=255}}
  c.putImageData(im,0,0);c.textBaseline='alphabetic';
  yaz9(c,o.ad||'',12,H-14,19,'#e8ecef','left',700);yaz9(c,o.tarih||'',12+c.measureText(o.ad||'').width+14,H-14,16,'#9fb0bb');yaz9(c,'10 MHz  4 cm',W-14,H-14,16,'#9fb0bb','right');
  yaz9(c,'ENİNE',12,H-40,15,'#7fd0e8');yaz9(c,'BOYUNA',324,H-40,15,'#7fd0e8');if(o.ayak)yaz9(c,o.ayak,W-14,H-40,16,'#7fd0e8','right');
  c.fillStyle='rgba(200,220,230,.55)';for(let i=0;i<=8;i++){const y=14+i*(H*.86-14)/8;c.fillRect(306,y,i%2?4:8,1.5)}
  /* ölçü artıları: lezyonun iki ucu */
  const z=m.lez,a=(x,y)=>{c.strokeStyle='#ffd24a';c.lineWidth=2;c.beginPath();c.moveTo(x-6,y);c.lineTo(x+6,y);c.moveTo(x,y-6);c.lineTo(x,y+6);c.stroke()},cz=(x1,x2,y)=>{a(x1,y);a(x2,y);c.setLineDash([2,5]);c.lineWidth=1.4;c.beginPath();c.moveTo(x1+8,y);c.lineTo(x2-8,y);c.stroke();c.setLineDash([])};
  cz((z.x-z.a*1.04)*W,(z.x+z.a*1.04)*W,z.y*H);cz((z.x2-z.a2)*W,(z.x2+z.a2)*W,z.y*H);return m}
 const film={};
 function filmAl(tur){return film[tur]||(film[tur]=new Promise((f,h)=>{const i=new Image;i.onload=()=>f(i);i.onerror=h;i.src='./foto/rontgen-'+tur+'.webp'}))}
 /* bulgunun filmdeki yeri (0-1) ve halka büyüklüğü */
 const YERI={apse:[.735,.86,.10],kirik:[.80,.88,.095],ezik:[.70,.865,.105]};
 async function rontgen(cv,o){
  const i=await filmAl(o.yer);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const c=cv.getContext('2d');c.fillStyle='#05070a';c.fillRect(0,0,W,H);const s=W/i.width,h=i.height*s,ay=o.ters;c.save();if(ay){c.translate(W,0);c.scale(-1,1)}c.drawImage(i,0,H-h,W,h);c.restore();
  const q=YERI[o.yer],x=(ay?1-q[0]:q[0])*W,y=H-h+q[1]*h,r=q[2]*W;c.strokeStyle='#ffd24a';c.lineWidth=2.4;c.beginPath();c.ellipse(x,y,r,r*.62,0,0,7);c.stroke();
  c.textBaseline='alphabetic';yaz9(c,o.ad||'',12,28,21,'#e8ecef','left',700);yaz9(c,o.tarih||'',12,49,17,'#9fb0bb');yaz9(c,o.ayak||'',12,72,19,'#7fd0e8','left',700)}
 /* kalp ekranı: atın dinlenik nabzı dakikada 28-44 atımdır; iz soldan sağa süpürür. o: {nab, ates, sol, ad, tarih} */
 const ekgF=f=>{const e=(m,s,a)=>a*Math.exp(-(((f-m)/s)**2));return e(.085,.016,.10)+e(.125,.018,.13)-e(.232,.0075,.13)+e(.248,.0078,1)-e(.268,.0095,.34)+e(.445,.040,.26)-e(.51,.030,.05)};
 function ekg(cv,o,t){if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const c=cv.getContext('2d'),X0=16,X1=W-172,Y=H*.52,A=H*.36,SN=6;c.fillStyle='#04090a';c.fillRect(0,0,W,H);c.strokeStyle='rgba(60,120,100,.22)';c.lineWidth=1;c.beginPath();for(let x=X0;x<=X1;x+=28.2){c.moveTo(x,70);c.lineTo(x,H-26)}for(let y=70;y<=H-26;y+=28.2){c.moveTo(X0,y);c.lineTo(X1,y)}c.stroke();
  const P=60/o.nab,bas=(t%SN)/SN,ciz=(a,b,ren,kal)=>{c.strokeStyle=ren;c.lineWidth=kal;c.beginPath();for(let x=Math.max(0,a);x<=b;x+=.0016){const s=t-((bas-x+1)%1)*SN,f=((s/P)%1+1)%1,y=Y-A*(ekgF(f)+.012*Math.sin(s*2.1))+A*.18;x===Math.max(0,a)?c.moveTo(X0+x*(X1-X0),y):c.lineTo(X0+x*(X1-X0),y)}c.stroke()};
  for(const [r,k] of [['rgba(60,255,150,.20)',7],['#46f59a',2.4]]){c.lineJoin='round';ciz(0,bas,r,k);ciz(bas+.045,1,r,k)}c.fillStyle='#d8ffe9';c.beginPath();{const f=((t/P)%1+1)%1;c.arc(X0+bas*(X1-X0),Y-A*(ekgF(f)+.012*Math.sin(t*2.1))+A*.18,4,0,7);c.fill()}
  const vur=((t/P)%1+1)%1<.32,x=W-146;c.textBaseline='alphabetic';yaz9(c,o.ad||'',X0,30,21,'#e8ecef','left',700);yaz9(c,o.tarih||'',X0,52,17,'#9fb0bb');yaz9(c,'NABIZ',x,96,17,'#46f59a','left',700);yaz9(c,String(o.nab),x,158,68,'#46f59a','left',700);if(vur){c.fillStyle='#ff5a4a';c.beginPath();const a=x+112,b=88;c.moveTo(a,b+7);c.bezierCurveTo(a-13,b-3,a-7,b-13,a,b-5);c.bezierCurveTo(a+7,b-13,a+13,b-3,a,b+7);c.fill()}
  yaz9(c,'ATEŞ',x,222,17,'#ffd24a','left',700);yaz9(c,o.ates.toFixed(1).replace('.',','),x,268,46,'#ffd24a','left',700);yaz9(c,'°C',x+92,268,19,'#ffd24a');yaz9(c,'SOLUNUM',x,326,17,'#7fd0e8','left',700);yaz9(c,String(o.sol),x,372,46,'#7fd0e8','left',700)}
 /* ısı haritası: KLINIK'in çizdiği resim + derece çubuğu; sakat yer ve öbür taraf aynı anda okunur */
 function termal(cv,im,n,o){if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const c=cv.getContext('2d');c.drawImage(im,0,0,W,H);const x=n[0]*W,y=n[1]*H,g=c.createLinearGradient(0,H-46,0,84),R=[[0,'#0a0630'],[.2,'#8c30bd'],[.42,'#dc5aae'],[.64,'#fbac5a'],[.84,'#ffe570'],[1,'#fffff0']];for(const [a,b] of R)g.addColorStop(a,b);c.fillStyle=g;c.fillRect(W-34,84,14,H-130);c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=1;c.strokeRect(W-34.5,83.5,15,H-129);yaz9(c,'39°',W-40,92,17,'#fff','right');yaz9(c,'34°',W-40,(84+H-46)/2+6,17,'#fff','right');yaz9(c,'29°',W-40,H-44,17,'#fff','right');
  c.strokeStyle='#fff';c.lineWidth=2.2;c.beginPath();c.moveTo(x-15,y);c.lineTo(x-5,y);c.moveTo(x+5,y);c.lineTo(x+15,y);c.moveTo(x,y-15);c.lineTo(x,y-5);c.moveTo(x,y+5);c.lineTo(x,y+15);c.stroke();const s=x>W*.55?-1:1,a=x+s*24;c.fillStyle='rgba(5,7,10,.72)';c.fillRect(s>0?a-6:a-90,y-44,96,34);yaz9(c,o.sic.toFixed(1).replace('.',',')+' °C',s>0?a:a-84,y-19,25,'#fff','left',700);
  yaz9(c,o.ad||'',12,28,21,'#e8ecef','left',700);yaz9(c,o.tarih||'',12,49,17,'#b9c4cc');yaz9(c,'Öbür taraf '+(o.sic-o.fark).toFixed(1).replace('.',',')+' °C, fark '+o.fark.toFixed(1).replace('.',','),12,H-16,19,'#ffd24a','left',700)}
 return{ultrason,rontgen,ekg,termal,filmAl,W,H}})();
/* ===== NALBANT (28.12.2026-3): görünüşü ve deri önlüğü =====
   Önlük ayrı bir dosya değildir: tişörtle pantolonun üstüne, aynı kemiklere bağlı ikinci bir kat çizilir; biçimi noktaların dinlenme duruşundaki
   yerinden hesaplanır (göğüslük, bel kuşağı, omuz askıları, iki bacağa ayrılan etek). y: KISI.kur'un döndürdüğü kişi */
const NALBANT={s:{c:'e',y:.52,k:.45,m:.7,s:'kisa',sr:'#4a2c1a',sk:'biyik',u:'tisort',ur:'#39424b',a:'kot',p:'bot',pr:'#4a2f1e',h:'kasket',hr:'#4a4038',f:{ceneEn:.5,burunEn:.4}},
 onluk(T,y){
  const J=y.J,v=a=>new T.Vector3(...a),u={uBk:{value:v(J.bkok)},uGg:{value:v(J.bgogus)},uKl:{value:v(J.buylukL)},uDz:{value:v(J.bbaldirL)},uAl:{value:0}};
  const mal=(alt)=>{const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.66,side:T.DoubleSide});m.envMapIntensity=.7;m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uAl:{value:alt?1:0}});
   s.vertexShader='uniform vec3 uBk;uniform float uAl;varying vec3 vBas;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBas=position;transformed+=normal*(uAl>.5?mix(.0085,.0165,smoothstep(uBk.y-.17,uBk.y-.05,position.y)):.0095);');
   s.fragmentShader=`uniform vec3 uBk,uGg,uKl,uDz;uniform float uAl;varying vec3 vBas;
float oh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float og(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(oh(i),oh(i+vec3(1,0,0)),f.x),mix(oh(i+vec3(0,1,0)),oh(i+vec3(1,1,0)),f.x),f.y),mix(mix(oh(i+vec3(0,0,1)),oh(i+vec3(1,0,1)),f.x),mix(oh(i+vec3(0,1,1)),oh(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader.replace('#include <map_fragment>',`
 vec3 b9=vBas;float ax=abs(b9.x),bel=uBk.y+.075,ust=uGg.y+.115,ek,ky,kay=0.;
 { /* göğüslük ve etek */
  float hw=mix(.215,.128,smoothstep(bel-.01,bel+.095,b9.y)),gv=b9.z>uGg.z-.01?min(hw-ax,ust-b9.y):-1.;gv=min(gv,b9.y-bel+.03);
  float ph=atan(b9.x,b9.z-uBk.z+.015),et=min((1.52-abs(ph))*.165,bel+.03-b9.y);
  float t=clamp((uKl.y-b9.y)/(uKl.y-uDz.y),0.,1.);vec2 mk=mix(uKl.xz,uDz.xz,t);float dx=ax-mk.x,dz=b9.z-mk.y,th=atan(dx,dz),bc=min(min((1.42-th)*.088,(th+1.02)*.088),b9.y-uDz.y+.045);
  float ger=smoothstep(uKl.y-.055,uKl.y-.005,b9.y);et=mix(bc,max(et,bc),ger);if(b9.y<uKl.y-.055)et=bc;
  ek=max(gv,et);
  /* kuşak ve askılar */
  float ku=.0185-abs(b9.y-bel);float as=b9.y>bel?.0125-abs(ax-mix(.088,.098,smoothstep(bel,ust,b9.y))):-1.;if(b9.z>uGg.z-.01&&b9.y<ust-.03)as=-1.;kay=max(ku,uAl<.5?as:-1.);ky=max(ek,kay);}
 if(ky<0.)discard;
 {float n1=og(b9*vec3(9.,7.,9.)),n2=og(b9*vec3(38.,30.,38.)+3.),n3=og(b9*260.),iz=smoothstep(.62,.80,og(b9*vec3(24.,9.,24.)+11.));
  vec3 dr=mix(vec3(.082,.034,.014),vec3(.176,.082,.036),n1*.65+n2*.35);dr*=.86+.20*n3;dr=mix(dr,vec3(.33,.19,.10),iz*.32*smoothstep(uKl.y+.02,uDz.y+.10,b9.y));
  float dk=1.-smoothstep(.0012,.0022,abs(ky-.0105)),ks=step(.42,fract((b9.y+ax*.8)*92.));dr*=mix(.45,1.,smoothstep(0.,.0055,ky));dr=mix(dr,vec3(.50,.40,.25),dk*ks*.8);
  if(kay>0.&&kay>ek-.004){dr=vec3(.052,.024,.012)*(.8+.4*n2);dr*=mix(.5,1.,smoothstep(0.,.004,kay));dr=mix(dr,vec3(.46,.37,.23),(1.-smoothstep(.0010,.0018,abs(kay-.0050)))*ks*.8);}
  diffuseColor.rgb=dr;}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float q=og(vBas*240.)*.0007+og(vBas*vec3(46.,28.,46.))*.0022;vec3 sx9=dFdx(-vViewPosition),sy9=dFdy(-vViewPosition),r1=cross(sy9,normal),r2=cross(normal,sx9);float dt=dot(sx9,r1);vec3 gr=sign(dt)*(dFdx(q)*r1+dFdy(q)*r2);normal=normalize(abs(dt)*normal-gr*.9);}`)};m.customProgramCacheKey=()=>'onluk1';return m};
  const L=[];for(const p of y.parca){const alt=p.name==='kot'||p.name==='kumasPant';if(p.name!=='tisort'&&!alt)continue;const x=y.I.ekle(p.geometry,mal(alt));x.name='onluk';x.castShadow=x.receiveShadow=true;L.push(x)}return L}};
/* ===== AT HASTANESİ: veteriner sayfasının 3B sahnesi (28.12.2026-3) =====
   Fayanslı muayene salonu. At kendi donuyla durur, seyis yularını tutar, veteriner sakat yere eğilir. Sakat yer atın gövdesi üstünde ışır (işaret ayrı bir
   örtü değildir: aynı iskelete bağlı ikinci bir kabuk, noktaya uzaklığa göre boyanır). Termal kipte at, ısı haritasıyla çizilir.
   Atın sakat tarafı hep kameraya bakar: sağdaki sakatlıkta at öbür yöne döner. ===== */
const KLINIK=(()=>{
 let A=null,istek=0;const VET={c:'k',y:.30,s:'kuyruk',sr:'#4a2c1a',u:'ceket',ur:'#eef1f0',ud:0,g:'#5f9c86',a:'kumas',ar:'#3f6f61',p:'spor',pr:'#e9e9e6',f:{burunEn:-.2,dudak:.2}},NALB=NALBANT.s;
 const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a));
 /* sakat yerler: kemik, dinlenme duruşundaki yer (sol taraf), ışıma yarıçapı, kadraj yüksekliği, veterinerin işi */
 const YER={omuz:{k:'kurekL',p:[.225,1.30,.60],r:.20,h:1.75,is:'el'},sirt:{k:'orta',p:[.15,1.555,-.10],r:.20,h:1.75,is:'el'},sagri:{k:'sagri',p:[.235,1.47,-.55],r:.21,h:1.75,is:'el'},but:{k:'uylukL',p:[.20,1.17,-.70],r:.18,h:1.7,is:'el'},
  apse:{k:'otirnakL',p:[.20,.050,.66],r:.085,h:1.42,is:'ayak'},kirik:{k:'otirnakL',p:[.20,.055,.69],r:.075,h:1.42,is:'ayak'},ezik:{k:'otirnakL',p:[.20,.040,.64],r:.085,h:1.42,is:'ayak'},
  ybt:{k:'oincikL',p:[.185,.375,.520],r:.10,h:1.42,is:'prob'},dbt:{k:'oincikL',p:[.185,.330,.530],r:.10,h:1.42,is:'prob'},ab:{k:'oincikL',p:[.190,.420,.545],r:.10,h:1.42,is:'prob'},kalp:{k:'orta',p:[.262,1.02,.40],r:.10,h:1.75,is:'kalp'}};
 /* kaldırılan ön ayak: önkol öne, incik geriye bükülür */
 const KALDIR={onkolL:.62,oincikL:-1.72,obilekL:-.55,otirnakL:-.25}; /* artı öne, eksi arkaya */
 const KALDIRA={uylukL:-.10,baldirL:-.42,aincikL:-.80,abilekL:-.45,atirnakL:-.30};
 function kur(kap,kuytu){
  const B=HALKA.temel(kap,kuytu),{T,mobil,D,ren,sc,tex,rasgele,put,std,kutu,blok,golge,S,kisiM,V}=B;ren.toneMappingExposure=.98;sc.background=new T.Color(0xcfd6d4);const oda=new T.Group;sc.add(oda);
  {const e=new T.Scene,k=(c,g,x,y,z,a,b,d)=>{const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(g),side:T.DoubleSide}),o=new T.Mesh(kutu,m);o.position.set(x,y,z);o.scale.set(a,b,d);e.add(o)};
   k(0xc9d2d0,1.0,0,0,0,30,12,30);k(0x7d8a8c,.8,0,-5.8,0,28,.4,28);k(0xffffff,9,-4,5.4,3,7,.3,1.2);k(0xffffff,9,4,5.4,3,7,.3,1.2);k(0xffffff,6,0,5.4,8,9,.3,1.2);k(0xdcebff,7,-5,2.2,-14.6,5,2.2,.3);k(0xdcebff,7,5,2.2,-14.6,5,2.2,.3);
   const pm=new T.PMREMGenerator(ren);sc.environment=pm.fromScene(e,.03).texture;pm.dispose()}
  const ana=new T.DirectionalLight(0xfff8ee,2.5);ana.position.set(-3.2,7.4,6.2);ana.target.position.set(0,.8,0);ana.castShadow=true;ana.shadow.mapSize.set(mobil?1024:2048,mobil?1024:2048);Object.assign(ana.shadow.camera,{left:-5.5,right:5.5,top:4,bottom:-3.4,near:1,far:19});ana.shadow.bias=-.0006;ana.shadow.normalBias=.018;ana.shadow.radius=5;sc.add(ana,ana.target);
  const pen=new T.DirectionalLight(0xdfeaff,1.3);pen.position.set(3.8,5.2,-5.5);pen.target.position.set(0,1,0);sc.add(pen,pen.target);const yari=new T.HemisphereLight(0xffffff,0x9aa4a4,.55);sc.add(yari);
  /* zemin: benekli kauçuk karo */
  {const t=tex(1024,1024,(c,w,h)=>{const r=rasgele(911);c.fillStyle='#66757a';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const g=r();c.fillStyle=g<.4?'rgba(40,52,58,.55)':g<.75?'rgba(150,164,168,.5)':'rgba(196,206,206,.4)';const s=1+r()*2.6;c.fillRect(r()*w,r()*h,s,s*(.6+r()*.7))}c.strokeStyle='rgba(30,40,44,.75)';c.lineWidth=5;for(let i=0;i<=2;i++){c.beginPath();c.moveTo(i*w/2,0);c.lineTo(i*w/2,h);c.moveTo(0,i*h/2);c.lineTo(w,i*h/2);c.stroke()}},{tekrar:[9,8]});
   const m=std(0xffffff,{map:t,roughness:.60});m.envMapIntensity=.55;const f=golge(put(new T.PlaneGeometry(18,16),m,0,0,4.6,oda),false);f.rotation.x=-pi/2}
  /* arka duvar: altta fayans, üstte sıva; arada çelik bordür */
  const DZ=-2.7;{const f=tex(1024,512,(c,w,h)=>{const r=rasgele(57);c.fillStyle='#8fa39d';c.fillRect(0,0,w,h);for(let j=0;j<8;j++)for(let i=-1;i<9;i++){const g=r();c.fillStyle=`rgb(${206+g*14|0},${222+g*12|0},${216+g*12|0})`;c.fillRect(i*128+(j%2)*64+2,j*64+2,124,60);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(i*128+(j%2)*64+2,j*64+2,124,5)}},{tekrar:[11.2,1.15*1.25]});
   const m=std(0xffffff,{map:f,roughness:.28});m.envMapIntensity=.7;golge(put(new T.PlaneGeometry(18,1.5),m,0,.75,DZ,oda),false);const s=std(0xe9ebe6,{roughness:.93});s.envMapIntensity=.55;golge(put(new T.PlaneGeometry(18,3.6),s,0,3.3,DZ,oda),false)}
  const celik=std(0xc3c9cc,{metalness:1,roughness:.27});celik.envMapIntensity=1;const beyaz=std(0xf1f3f1,{roughness:.45}),koyu=std(0x20262a,{roughness:.5});golge(blok(celik,0,1.52,DZ+.02,18,.05,.03,oda),false);golge(blok(koyu,0,.05,DZ+.02,18,.10,.03,oda),false);
  /* buzlu camlı pencereler: arkadan gündüz ışığı */
  for(const x of [-4.55,4.75]){const c=new T.MeshBasicMaterial({color:new T.Color(0xeaf3ff).multiplyScalar(1.5)});put(new T.PlaneGeometry(1.9,1.0),c,x,2.55,DZ+.012,oda);for(const [a,b,g,h] of [[0,.53,2.04,.07],[0,-.53,2.04,.07],[-.985,0,.07,1.1],[.985,0,.07,1.1],[0,0,.05,1.0]])blok(beyaz,x+a,2.55+b,DZ+.03,g,h,.06,oda)}
  /* duvar yazısı */
  {const t=tex(1024,200,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#1f5b46';c.textBaseline='middle';c.textAlign='left';c.font='700 118px "ATM Dar",Arial';const kr=amrMi()?'USA':'AJK';c.fillText(kr,8,h*.5);const x=30+c.measureText(kr).width;c.fillStyle='#33413d';c.font='600 104px "ATM Dar",Arial';c.fillText('At Hastanesi',x,h*.5)});const m=new T.MeshStandardMaterial({map:t,transparent:true,roughness:.8});oda.yazi=put(new T.PlaneGeometry(2.55,.50),m,-1.72,2.62,DZ+.012,oda)}
  /* duvardaki büyük ekran: tarama burada da görünür */
  const ek=document.createElement('canvas');ek.width=TARAMA.W;ek.height=TARAMA.H;{const c=ek.getContext('2d');c.fillStyle='#0b1114';c.fillRect(0,0,ek.width,ek.height)}const ekT=new T.CanvasTexture(ek);ekT.colorSpace=T.SRGBColorSpace;ekT.anisotropy=4;
  oda.cerceve=golge(blok(koyu,1.42,2.52,DZ+.06,1.62,1.10,.07,oda),true,false);const ekM=new T.MeshBasicMaterial({map:ekT,toneMapped:false}),ekP=put(new T.PlaneGeometry(1.54,1.54*TARAMA.H/TARAMA.W),ekM,1.42,2.52,DZ+.10,oda);
  /* ilaç dolabı ve tezgâh */
  {const x=3.35;golge(blok(beyaz,x,.45,DZ+.30,1.7,.90,.56,oda));golge(blok(celik,x,.92,DZ+.30,1.76,.04,.60,oda));for(const a of [-.42,.42]){blok(std(0xdfe4e1,{roughness:.5}),x+a,.45,DZ+.586,.78,.80,.01,oda);blok(celik,x+a*.2,.62,DZ+.60,.02,.16,.02,oda)}
   const r=rasgele(23),rk=[0xe9e5d8,0x8a4b22,0x2d6aa0,0xffffff,0x3c7d56,0xb0141d];for(let i=0;i<9;i++){const h=.09+r()*.12,g=.022+r()*.020,m=std(rk[r()*6|0],{roughness:.35});golge(put(new T.CylinderGeometry(g,g,h,12),m,x-.72+i*.165+r()*.04,.94+h/2,DZ+.20+r()*.14,oda));put(new T.CylinderGeometry(g*.6,g*.6,.02,10),beyaz,0,0,0,oda).position.set(x-.72+i*.165,.95+h,DZ+.24)}}
  /* arka taraftaki muayene demirleri (travay) */
  const boru=(x1,y1,z1,x2,y2,z2,r=.030)=>{const a=V(x1,y1,z1),b=V(x2,y2,z2),l=a.distanceTo(b),o=golge(put(new T.CylinderGeometry(r,r,l,14),celik,0,0,0,oda));o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),b.sub(a).normalize());return o};
  for(const x of [-.98,1.62]){boru(x,0,-.62,x,1.56,-.62,.034);golge(put(new T.CylinderGeometry(.075,.075,.016,18),celik,x,.008,-.62,oda))}for(const y of [.74,1.16])boru(-.98,y,-.62,1.62,y,-.62,.026);
  /* tavandan inen muayene lambası */
  const lam=new T.Group;sc.add(lam);{golge(put(new T.CylinderGeometry(.30,.26,.09,40),beyaz,0,0,0,lam),true,false);const y=put(new T.CircleGeometry(.24,40),new T.MeshBasicMaterial({color:new T.Color(0xfff8ea).multiplyScalar(2.2)}),0,-.047,0,lam);y.rotation.x=pi/2;const k=put(new T.CylinderGeometry(.020,.020,1.9,10),celik,0,.98,0,lam);k.castShadow=false}
  const spot=new T.SpotLight(0xfff6e6,0,7,.22,.75,1.2);sc.add(spot,spot.target);
  /* kişiler */
  /* veteriner: kısa beyaz önlük, altı cerrahi yeşil (kişi oluşturucudan). Boyu ve taban payı W'nin ölçeğine ve yüksekliğine yazılır */
  const vy=KISI.kur(T,VET,{}),vet=vy.I,vetK=new T.Group;vy.kok.scale.setScalar(1);vet.kok.position.y=0;vetK.scale.setScalar(vy.olc);vetK.userData.y=-vy.taban*vy.olc;vetK.add(vy.kok);sc.add(vetK);vet.canli=vy.canli;
  const sey=S.seyis({g:S.geo(D.H.seyis.g,D),J:D.H.seyis.J,m:kisiM('#0f4a33')}),seyK=new T.Group;seyK.add(sey.kok);sc.add(seyK);golge(sey.ag);
  const ip=golge(put(new T.CylinderGeometry(.0085,.0085,1,6),std(0x4a2a18,{roughness:.55})),true,false),sark=golge(put(new T.CylinderGeometry(.008,.006,.42,6),ip.material),true,false);
  /* ultrason başlığı */
  const prob=new T.Group;sc.add(prob);golge(put(new T.CylinderGeometry(.016,.020,.10,14),beyaz,0,.05,0,prob));golge(put(new T.BoxGeometry(.052,.030,.020),std(0x9aa7ad,{roughness:.4}),0,-.012,0,prob));
  /* sakat yerin ışıması ve ısı haritası: gövdeyle aynı iskelete bağlı iki kabuk */
  const uN={value:V(0,-9,0)},uR={value:.1},uG={value:0},uS={value:1},uH={value:0};
  const isM=new T.MeshBasicMaterial({color:0xff2a12,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  isM.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN,uR,uG,uH});s.vertexShader='varying vec3 vYer;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvYer=(modelMatrix*vec4(transformed,1.)).xyz;');s.fragmentShader='varying vec3 vYer;uniform vec3 uN;uniform float uR,uG,uH;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float d9=distance(vYer,uN)/uR,k9=exp(-d9*d9*1.6),h9=exp(-pow((d9-1.12)/.075,2.))*.55*uH;diffuseColor.rgb=mix(vec3(1.,.10,.03),vec3(1.,.62,.18),k9*k9);diffuseColor.a=clamp((k9*.95+h9)*uG,0.,1.);if(diffuseColor.a<.004)discard;')};isM.customProgramCacheKey=()=>'klinik-isi1';
  const teM=new T.MeshStandardMaterial({roughness:1});teM.onBeforeCompile=s=>{Object.assign(s.uniforms,{uN,uR,uS});s.vertexShader='varying vec3 vYer,vBas;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvBas=position;').replace('#include <project_vertex>','#include <project_vertex>\nvYer=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader=`varying vec3 vYer,vBas;uniform vec3 uN;uniform float uR,uS;
float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gu(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 isi(float t){t=clamp(t,0.,1.);vec3 a=vec3(.02,.01,.10),b=vec3(.24,.03,.46),c=vec3(.72,.10,.42),d=vec3(.96,.42,.10),e=vec3(1.,.80,.16),f=vec3(1.,1.,.88);return t<.2?mix(a,b,t/.2):t<.42?mix(b,c,(t-.2)/.22):t<.64?mix(c,d,(t-.42)/.22):t<.84?mix(d,e,(t-.64)/.2):mix(e,f,(t-.84)/.16);}
`+s.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
 {float yk=vBas.y,go=clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);
  float t=mix(.20,.60,smoothstep(.10,1.05,yk));t+=.05*smoothstep(1.0,1.35,yk)*(1.-smoothstep(1.45,1.62,yk));t+=.10*(gu(vBas*vec3(5.,4.,4.))-.5)+.07*(gu(vBas*vec3(13.,9.,11.)+7.)-.5);
  t+=.07*exp(-pow((vBas.z-.42)/.16,2.))*smoothstep(.8,1.1,yk);t+=.10*smoothstep(1.55,1.95,yk)*exp(-pow((vBas.z-1.30)/.20,2.));t-=.10*(1.-smoothstep(.0,.11,yk));t-=.30*pow(1.-go,2.2);
  float d9=distance(vYer,uN)/(uR*1.25);t+=uS*(.50*exp(-d9*d9*1.35)+.10*exp(-d9*d9*.28));gl_FragColor=vec4(isi(t),1.);}`).replace('#include <tonemapping_fragment>','')};teM.customProgramCacheKey=()=>'klinik-termal1';
  /* sargı: gövdeyle aynı iskelete bağlı, dışa şişen kabuk. uSb: alt, üst, bacağın z'si, taraf (1 sol, -1 sağ, 0 ikisi); uSc: ne kadarı sarıldı, tırnak sargısı mı */
  const uSb={value:new T.Vector4(.16,.47,.555,0)},uSc={value:new T.Vector2(1,0)},uSr={value:new T.Color('#1f5b46')},saM=new T.MeshStandardMaterial({roughness:.94});saM.envMapIntensity=.55;
  saM.onBeforeCompile=s=>{Object.assign(s.uniforms,{uSb,uSc,uSr});s.vertexShader='uniform vec4 uSb;uniform vec2 uSc;varying vec3 vBas;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vBas=position;{float ust=mix(uSb.x,uSb.y,uSc.x),a=smoothstep(uSb.x,uSb.x+.016,position.y)*(1.-smoothstep(ust-.016,ust,position.y));transformed+=normal*(uSc.y>.5?.008:.013)*a;}`);
   s.fragmentShader='uniform vec4 uSb;uniform vec2 uSc;uniform vec3 uSr;varying vec3 vBas;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 float ust9=mix(uSb.x,uSb.y,uSc.x);if(vBas.y<uSb.x+.0015||vBas.y>ust9-.0015||abs(vBas.z-uSb.z)>.20||(uSb.w!=0.&&vBas.x*uSb.w<0.))discard;
 {float ac=atan(vBas.z-uSb.z,(abs(vBas.x)-.185)*1.2),y=vBas.y-ac*.0052,ad=uSc.y>.5?.046:.036,k=fract(y/ad),w=fwidth(y/ad),kn=1.-.42*(1.-smoothstep(.02,.02+max(.07,w*1.5),k))-.10*k;float ip=sin(y*5200.)*.5+.5,fw=fwidth(y)*5200.;kn*=1.-.16*ip*(1.-smoothstep(1.,3.,fw));
  vec3 c=uSc.y>.5?vec3(.42,.44,.47):uSr;float pk=uSc.y>.5?0.:max(1.-smoothstep(.018,.021,vBas.y-uSb.x),1.-smoothstep(.018,.021,ust9-vBas.y));c=mix(c,vec3(.86,.85,.82),pk);diffuseColor.rgb=c*mix(kn,1.-.10*ip*0.,pk);}`).replace('#include <roughnessmap_fragment>','float roughnessFactor=uSc.y>.5?.42:roughness;')};saM.customProgramCacheKey=()=>'klinik-sargi1';
  /* yürüyüş bandı: at yerinde yürür, aksadığı görünür */
  const bant=new T.Group;sc.add(bant);bant.visible=false;const bT=tex(512,128,(c,w,h)=>{const r=rasgele(31);c.fillStyle='#24282b';c.fillRect(0,0,w,h);for(let i=0;i<2600;i++){c.fillStyle=`rgba(${r()<.5?'10,12,14':'92,98,102'},${.10+r()*.22})`;c.fillRect(r()*w,r()*h,1+r()*3,1+r()*2)}c.fillStyle='rgba(6,8,9,.8)';for(let x=0;x<w;x+=64)c.fillRect(x,0,5,h);c.fillStyle='rgba(120,126,130,.35)';for(let x=5;x<w;x+=64)c.fillRect(x,0,2,h)},{tekrar:[3.6,1]});
  {const g=put(new T.PlaneGeometry(3.6,.92),std(0xffffff,{map:bT,roughness:.88}),0,.112,.02,bant);g.rotation.x=-pi/2;golge(g,false);golge(blok(koyu,0,.050,.02,3.9,.10,1.02,bant));for(const z of [-.52,.56])golge(blok(celik,0,.125,z,3.9,.035,.07,bant));for(const x of [-1.86,1.86]){const c=golge(put(new T.CylinderGeometry(.055,.055,.98,20),celik,x,.070,.02,bant));c.rotation.x=pi/2}}
  const gos=document.createElement('canvas');gos.width=256;gos.height=128;const gosT=new T.CanvasTexture(gos);gosT.colorSpace=T.SRGBColorSpace;const gosG=new T.Group;bant.add(gosG);golge(blok(celik,0,.66,-.56,.05,1.3,.05,gosG));golge(blok(koyu,0,1.36,-.54,.46,.26,.06,gosG));put(new T.PlaneGeometry(.42,.21),new T.MeshBasicMaterial({map:gosT,toneMapped:false}),0,1.36,-.505,gosG);
  /* aletler: stetoskop, lazer başlığı, nalbant çekici */
  const ste=new T.Group;sc.add(ste);ste.visible=false;const steH=golge(put(new T.CylinderGeometry(.0045,.0045,1,8),std(0x15181b,{roughness:.45}),0,0,0,ste),true,false),steD=golge(put(new T.CylinderGeometry(.022,.022,.014,20),celik,0,0,0,ste),true,false);
  const laz=new T.Group;sc.add(laz);laz.visible=false;golge(put(new T.CylinderGeometry(.017,.021,.15,16),std(0x2b3136,{roughness:.35}),0,.095,0,laz));golge(put(new T.CylinderGeometry(.011,.015,.03,14),celik,0,.008,0,laz));put(new T.SphereGeometry(.0085,10,8),new T.MeshBasicMaterial({color:new T.Color(0xff2a1a).multiplyScalar(5),toneMapped:false}),0,-.008,0,laz);
  const cek=new T.Group;sc.add(cek);cek.visible=false;golge(put(new T.CylinderGeometry(.011,.014,.30,10),std(0x8a5a30,{roughness:.6}),0,.10,0,cek));{const b=golge(put(new T.CylinderGeometry(.014,.016,.095,14),celik,0,.25,0,cek));b.rotation.z=pi/2}
  return{...B,saM,uSb,uSc,uSr,bant,bT,gos,gosT,gosG,ste,steH,steD,laz,cek,ayD:0,yuK:0,yol:0,celik,oda,ana,pen,yari,lam,spot,vet,vetK,sey,seyK,ip,sark,prob,isM,teM,uN,uR,uG,uS,uH,ek,ekT,ekP,ekM,kb:null,hal:null,kip:'yakin',k0:null,gec:0}}
 /* atı kurar: ışıma ve ısı kabukları gövdeyle aynı geometriyi kullanır */
 function at(q,i){if(q.at){if(q.at.i===i)return;HALKA.sil(q,q.at)}const o=q.at=q.atYap(i);o.isi=o.a.takili(q.govG,q.isM);o.isi.renderOrder=3;o.isi.castShadow=false;o.ter=o.a.takili(q.govG,q.teM);o.ter.visible=false;o.sar=o.a.takili(q.govG,q.saM);o.sar.visible=false;o.k.visible=true;
  /* gövdenin o yükseklik ve boydaki yüzeyi: el oraya değer */
  o.yuz=(y,z)=>{const P=q.govG.attributes.position.array;let m=.2,u=9;for(let r=.03;r<.09&&u>8;r+=.02)for(let i=0;i<P.length;i+=3){if(P[i]<.05)continue;const d=Math.hypot(P[i+1]-y,P[i+2]-z);if(d<r&&d<u){u=d;m=P[i]}}return m};
  /* yürüyüşte her ayağın yere bastığı an: aksama başı o an kaldırır */
  o.orta={};for(const [ad,b] of [['L','otirnakL'],['R','otirnakR'],['aL','atirnakL'],['aR','atirnakR']]){const z0=ad.length>1?-.70:.64,sx=ad.endsWith('L')?.19:-.19,P=[];for(let i=0;i<24;i++){o.a.poz({faz:i/24,w:0,yur:1,t:0});P.push(o.a.noktaTasi(b,[sx,.03,z0]))}const mn=Math.min(...P.map(v=>v[1])),D=P.map((v,i)=>[i,v]).filter(v=>v[1][1]<mn+.018),oz=D.reduce((a,v)=>a+v[1][2],0)/D.length;o.orta[ad]=D.sort((a,b)=>Math.abs(a[1][2]-oz)-Math.abs(b[1][2]-oz))[0][0]/24}}
 /* o: {i, yer|null, taraf 'L'|'R', arka} ; yer yoksa sağlam at */
 async function nalYap(q){if(q.nal||q.nalB)return q.nalB;return q.nalB=(async()=>{try{await KISI.hazirla(NALB);if(A!==q)return;const y=KISI.kur(q.T,NALB,{}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.userData.y=-y.taban*y.olc;NALBANT.onluk(q.T,y);K.add(y.kok);K.visible=false;q.sc.add(K);y.I.canli=y.canli;q.nal={K,i:y.I};q.ren.compile(q.sc,q.cam)}catch(e){console.warn('Nalbant',e)}})()}
 function goster(o){const q=A;KLINIK.son=o;if(!q)return;if(o.yer&&SAKAT[o.yer]&&SAKAT[o.yer].t==='nal')nalYap(q);const y=q.hal&&q.hal.i===o.i;q.hal=o;at(q,o.i);q.T0=null;if(!y)q.gec=0}
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;const d=Math.min(devicePixelRatio||1,q.mobil?1.6:2);q.ren.setPixelRatio(d);q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h}return true}
 const cev=(n,arka)=>arka?n.replace('onkol','baldir').replace('oincik','aincik').replace('obilek','abilek').replace('otirnak','atirnak'):n;
 function kare(q,t){
  if(!boyut(q)||!q.at||!q.hal)return;const {T,at:o,hal:h}=q,g=t/1000;q.T0??=g;const s=g-q.T0,Y=h.yer?YER[h.yer]:null,yon=h.taraf==='R'?1:-1,sg=h.taraf==='R'?-1:1,ter=q.kip==='termal'&&Y&&Y.is==='el'&&!q.ted,yuru=q.kip==='yuru'&&!q.ted,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;q.yuK+=((yuru?1:0)-q.yuK)*(q.sabit?1:Math.min(1,dt*2.6));if(!yuru&&q.yuK<.01)q.yuK=0;q.yol+=1.55*q.yuK*dt;const yk=q.yuK,Z=q.ted,zt=Z?g-(Z.t0??=g):0;
  /* at */
  const ayak=Y&&Y.is==='ayak'&&q.kip!=='genel'?ara(.2,1.3,s)*(1-Math.min(1,yk*3)):Y&&Y.is==='ayak'&&Z?1:0,bek=Y&&Y.is==='prob'?.10:0,SD=h.taraf==='R'?'R':'L',ekle={};
  if(ayak){const K=h.arka?KALDIRA:KALDIR;for(const k in K)ekle[k.replace(/L$/,SD)]=K[k]*ayak}
  if(bek)ekle['onkol'+SD]=bek*(h.arka?0:1);
  /* aksama: sakat ayak yere basarken baş kalkar, sağlam ayak basarken iner; arkada kalça yükselir */
  if(yk>0&&Y&&h.sid!=null){const F=q.yol/1.86,arka=h.arka||h.yer==='sagri'||h.yer==='but',m=o.orta[(arka?'a':'')+SD]??.25,c=Math.cos((F-m)*2*pi),A=yk*(.45+.75*h.sid)*(h.yer==='sirt'?.25:1);if(arka){ekle.boyun1=-.055*c*A;ekle.sagri=(ekle.sagri||0)+.030*c*A;ekle['uyluk'+SD]=-.07*A*Math.cos((F-m-.45)*2*pi)}else{ekle.boyun1=.13*c*A;ekle.kafa=.05*c*A;ekle['onkol'+SD]=(ekle['onkol'+SD]||0)-.08*A*Math.cos((F-m-.45)*2*pi)}}
  o.a.poz({faz:yk>0?q.yol/1.86+.22:.22,w:0,yur:.33+.67*yk,t:g,guc:0,ter:0,hiz:0,ekle});o.k.rotation.y=yon*pi/2;o.k.position.set(yon<0?.25:-.25,.112*Math.min(1,yk*4),0);o.k.updateMatrixWorld(true);
  const nk=(n,p)=>{const k=n.replace(/L$/,SD),v=q.V(...o.a.noktaTasi(k,[p[0]*sg,p[1],p[2]]));return v.applyMatrix4(o.a.kok.matrixWorld)};
  let N=null;if(Y){let kn=Y.k,p=Y.p.slice();if(h.arka){kn=cev(kn,1);p=[p[0]-.012,p[1],p[2]-(kn.startsWith('atirnak')?1.31:1.345)]}N=nk(kn,p);q.uN.value.copy(N);q.uR.value=Y.r;q.uH.value=Y.is==='el'?1:0}
  const nab=.72+.28*Math.sin(g*3.1);q.uG.value=Y&&!ter&&Y.is!=='kalp'?nab*ara(.5,1.4,s)*(Z?1-.75*yum(zt/Z.sure):1):0;q.uS.value=ter?.9+.1*Math.sin(g*2):0;
  /* seyis: atın başında, yuları tutar */
  const kx=yon*(1.36+1.02),K=q.seyK;K.position.set((yon<0?.25:-.25)+kx,0,.28+.34*Math.min(1,yk*2));K.rotation.y=yon<0?1.02:-1.02;
  q.sey.dur({t:g,o:2.2,gov:[.04,.01],bas:[-.10+.10*Math.sin(g*.4),.02],R:{h:[-.05,1.24+.05*yk,.42],y:[-.7,-1,-.3],av:[.5,-.6,0]},L:{h:[.13,1.02,.35],y:[.7,-1,-.3],av:[-.6,-.5,0]}});K.updateMatrixWorld(true);
  q.b9.set(...o.a.noktaTasi('cene',q.S.H.gem[yon<0?'L':'R'])).applyMatrix4(o.a.kok.matrixWorld);q.e9.set(...q.sey.avuc.R).applyMatrix4(K.matrixWorld);q.kay9(q.ip,q.b9,q.e9);q.b9.copy(q.e9);q.b9.y-=.36;q.b9.x+=.05;q.b9.z+=.04;q.kay9(q.sark,q.e9,q.b9);
  /* muayene eden: veteriner; nal işinde nalbant */
  const nb=Z&&Z.tip==='nalbant'&&q.nal,W=nb?q.nal.K:q.vetK,kis=nb?q.nal.i:q.vet,ye=(v)=>{const p=q.V().copy(v);W.updateMatrixWorld(true);return W.worldToLocal(p).toArray()},el3=s9=>{W.updateMatrixWorld(true);return q.V(...kis.avuc[s9]).applyMatrix4(W.matrixWorld)};q.prob.visible=q.ste.visible=q.laz.visible=q.cek.visible=false;
  if(q.nal)q.nal.K.visible=!!nb&&!ter;q.vetK.visible=!nb&&!ter;const by=W.userData.y,ayakta=q.kip==='genel'&&!Z||yk>.02||!Y;
  if(kis.canli){const c=(g*.29)%1;kis.canli.kap.value=c<.05?Math.sin(c/.05*pi):0;kis.canli.bak.value.set(0,ayakta?.02:.16)}
  if(ayakta&&(!Y||Y.is!=='kalp'||yk>.02)){ /* kenarda durur, ata bakar */
   const vx=yk>.02?-yon*1.75:yon*-1.55,vz=yk>.02?1.02:.62;W.position.set(vx,by,vz);W.rotation.y=Math.atan2((N?N.x:0)-vx,(N?N.z:0)-vz)*(yk>.02?1:.8);kis.dur({t:g,o:.7,gov:[0,-.03],bas:[.05*Math.sin(g*.5),yk>.02?.10:-.02],R:{h:[-.018,.965,.225],y:[-.8,-1,-.3],av:[.25,.1,-1],bil:-.15},L:{h:[.030,.985,.250],y:[.8,-1,-.3],av:[-.25,.1,-1],bil:-.15}})}
  else if(Y.is==='el'||Y.is==='kalp'){ /* ayakta, eli sakat kasın ya da kalbin üstünde */
   const lz=Z&&(Z.tip==='yogun'||Z.tip==='masaj'),yan=h.yer==='omuz'||Y.is==='kalp'?-1:1;W.position.set(N.x+yan*-yon*-.50,by,N.z+(lz?.42:.36));W.rotation.y=Math.atan2(N.x-W.position.x,N.z-W.position.z);const el=yan*-yon*-1>0?'R':'L',ob=el==='R'?'L':'R',f=.010*Math.sin(g*2.6),M=q.V().copy(N);
   if(lz){M.x+=.085*Math.cos(zt*3.1);M.y+=.060*Math.sin(zt*4.3);if(Z.tip==='yogun'){M.z+=.012;q.laz.position.copy(M)}}
   const e=ye(M),ic=k=>k==='R'?1:-1,duz={av:[0,-1,.1],bil:-1.12};if(lz&&Z.tip==='yogun')e[2]-=.13;else e[2]-=.016;e[1]+=lz?0:f;
   /* öteki el: masajda yanında çalışır, dinlerken ve muayenede atın sırtına yaslanır */
   let iki;if(lz&&Z.tip==='masaj')iki={h:[e[0]+(ob==='L'?.15:-.15),e[1]+.03*Math.sin(zt*4.3+2),e[2]+.004],y:[ob==='L'?.9:-.9,-.6,-.4],...duz};else if(lz)iki=null;else{const pz=(Y.is==='kalp'?.40:Y.p[2])+(yan<0?-1:1)*.30*-1,py=Y.is==='kalp'?1.30:Math.min(1.44,Y.p[1]+.06),pp=nk('orta',[o.yuz(py,pz),py,pz]),u=ye(pp);u[2]-=.014;iki={h:u,y:[ob==='L'?.9:-.9,-.7,-.3],...duz}}
   kis.dur({t:g,o:.7,gov:[0,-.10],bas:[0,Math.max(-.42,Math.min(.10,(N.y-1.45)*.45))],[el]:{h:e,y:[el==='R'?-.8:.8,-.7,-.4],...(lz&&Z.tip==='yogun'?{av:[ic(el)*.9,-.35,.1]}:duz)},...(iki?{[ob]:iki}:{})});
   if(lz&&Z.tip==='yogun'){q.laz.visible=true;q.laz.quaternion.setFromUnitVectors(q.V(0,1,0),el3(el).sub(M).normalize())}
   if(Y.is==='kalp'&&!Z){q.ste.visible=true;q.steD.position.copy(N);q.steD.quaternion.setFromUnitVectors(q.V(0,1,0),q.V(0,0,1));const bn=q.V(0,kis.boy()-.05,.085).applyMatrix4(W.matrixWorld);q.kay9(q.steH,bn,N)}}
  else{ /* çömelmiş: bir dizi yerde */
   const am=Z&&Z.tip==='ameliyat',uz=Y.is==='ayak'?.42:.40;W.position.set(N.x+yon*uz,by,N.z+.24);W.rotation.y=Math.atan2(N.x-W.position.x,N.z-.02-W.position.z);const e=ye(N),f=.006*Math.sin(g*1.9);
   const c={y:.50,z:-.10,L:{k:[.03,0,.20],d:[.10,.55,1],e:0},R:{k:[-.02,.055,-.34],d:[-.16,-.05,1],e:.95}};let R,L;
   if(am){const w=zt*5.2,yy=-.10+.20*Math.min(1,zt/Z.sure);R={h:[e[0]+.075*Math.cos(w)-.02,e[1]+yy,e[2]-.05+.055*Math.sin(w)],y:[-.9,-.4,-.3],av:[.4,-.1,1]};L={h:[e[0]-.075*Math.cos(w)+.03,e[1]+yy-.03,e[2]-.05-.055*Math.sin(w)],y:[.9,-.4,-.3],av:[-.4,-.1,1]}}
   else if(nb){const u=(zt/.56)%1,ind=u<.30?1-yum(u/.30):yum((u-.30)/.70);R={h:[e[0]-.16-.05*ind,e[1]+.10+.17*ind,e[2]-.10-.06*ind],y:[-.9,-.3,-.4],av:[.5,-.5,.5]};L={h:[e[0]+.065,e[1]+.055,e[2]-.03],y:[.9,-.5,-.3],av:[-.8,.2,.4]}}
   else if(Y.is==='prob'){R={h:[e[0]-.035,e[1]+.02+f,e[2]-.075],y:[-.9,-.4,-.3],av:[.2,-.2,1],buk:.1};L={h:[e[0]+.09,e[1]+.13,e[2]-.02],y:[.9,-.4,-.3],av:[-.7,0,.6]}}
   else{R={h:[e[0]-.07,e[1]+.015,e[2]-.03],y:[-.9,-.5,-.3],av:[.8,.3,.4]};L={h:[e[0]+.075,e[1]+.05,e[2]-.02],y:[.9,-.5,-.3],av:[-.8,.2,.4]}}
   kis.dur({t:g,o:.7,com:c,gov:[0,-.60],bas:[.03*Math.sin(g*.6),nb?-.24:-.06],R,L});
   if(nb){q.cek.visible=true;const p=el3('R');q.cek.position.copy(p);q.cek.quaternion.setFromUnitVectors(q.V(0,1,0),q.V().copy(N).sub(p).normalize());const v=Math.floor(zt/.56-.30);if(v>=0&&v!==Z.vur&&zt<Z.sure-.2){Z.vur=v;tink()}}
   else if(Y.is==='prob'&&!am){q.prob.visible=true;q.prob.position.copy(N);q.prob.quaternion.setFromUnitVectors(q.V(0,1,0),el3('R').sub(N).normalize())}}
  W.position.y=by;q.oda.yazi.position.x=yon*1.72;q.oda.cerceve.position.x=q.ekP.position.x=-yon*1.42;
  /* sargı: tendonda iki bacağa, tırnakta tek ayağa. Yakından bakarken çözülür; ameliyatın sonunda sarılır */
  {const tn=Y&&Y.is==='prob',ti=Y&&Y.is==='ayak',am=Z&&Z.tip==='ameliyat',v=(tn||ti)&&!ter&&(am||!Z&&(q.kip==='genel'||yk>.02));o.sar.visible=v;if(v){if(tn)q.uSb.value.set(h.arka?.170:.150,h.arka?.530:.475,h.arka?-.765:.560,am?sg:0);else q.uSb.value.set(-.004,.125,h.arka?-.655:.655,sg);q.uSc.value.set(am?Math.max(.05,yum((zt-.5)/(Z.sure-1.1))):1,ti?1:0);if(h.renk)q.uSr.value.set(h.renk)}}
  /* bant */
  q.bant.visible=yk>.02;if(yk>.02){q.bT.offset.x=((yon<0?-1:1)*-q.yol/1.0)%1;q.gosG.position.x=yon*1.98;q.bant.position.x=yon<0?.10:-.10;const hiz=(1.55*3.6*yk);if(!q.gosS||t-q.gosS>220){q.gosS=t;const c=q.gos.getContext('2d');c.fillStyle='#05080a';c.fillRect(0,0,256,128);c.fillStyle='#ffb52e';c.textAlign='center';c.textBaseline='middle';c.font='700 74px "ATM Dar",Arial';c.fillText(hiz.toFixed(1).replace('.',','),128,56);c.fillStyle='#9aa7ad';c.font='600 25px "ATM Dar",Arial';c.fillText('km/sa',128,106);q.gosT.needsUpdate=true}}
  /* lamba: ameliyatta oda kararır, ışık bacağa iner */
  {const am=Z&&Z.tip==='ameliyat'?yum(zt/.6)*(1-yum((zt-Z.sure+.5)/.5)):0,x=N&&!ayakta?N.x*.8:0;q.lam.position.set(x+(yon<0?.25:-.25),2.92,.95);q.lam.rotation.set(N&&!ayakta?-.30:0,0,N&&!ayakta?(q.lam.position.x-N.x)*.35:0);q.spot.position.set(q.lam.position.x,2.8,1.0);q.spot.target.position.copy(N&&!ayakta?N:q.V(0,1,0));q.spot.target.updateMatrixWorld();q.spot.intensity=N&&!ayakta?16*ara(.3,1.2,s)*(1+1.6*am):0;q.ana.intensity=2.5*(1-.62*am);q.yari.intensity=.55*(1-.55*am);q.pen.intensity=1.3*(1-.5*am)}
  /* termal: oda ve insanlar gizlenir */
  const gizle=ter=>{for(const x of [q.oda,q.lam,q.seyK,q.ip,q.sark])x.visible=!ter;if(ter){q.vetK.visible=q.prob.visible=q.ste.visible=q.laz.visible=false;if(q.nal)q.nal.K.visible=false}o.ter.visible=ter;for(const m of o.a.parca)m.visible=!ter;o.isi.visible=!ter;q.sc.background.set(ter?0x0a0618:0xcfd6d4)};
  /* kas sakatlığında duvar ekranı ve film: aynı sahnenin ısı haritası bir kez çizilir */
  if(Y&&Y.is==='el'&&h.termal&&!h.tzB&&s>.02){h.tzB=1;try{gizle(true);const w=640,hh=420,rt=new T.WebGLRenderTarget(w,hh,{samples:4}),cm=q.cam.clone();cm.aspect=w/hh;cm.fov=2*Math.atan(2.72/2/12.6)*180/pi;cm.updateProjectionMatrix();cm.position.set(yon*.12,1.62,12.6);cm.lookAt(yon*.12,1.20,0);const us=q.uS.value;q.uS.value=1;q.ren.setRenderTarget(rt);q.ren.render(q.sc,cm);const bu=new Uint8Array(w*hh*4);q.ren.readRenderTargetPixels(rt,0,0,w,hh,bu);q.ren.setRenderTarget(null);rt.dispose();q.uS.value=us;const c=document.createElement('canvas');c.width=w;c.height=hh;const x=c.getContext('2d'),im=x.createImageData(w,hh);for(let y=0;y<hh;y++)for(let i=0;i<w;i++){const a=((hh-1-y)*w+i)*4,b=(y*w+i)*4;for(let e=0;e<3;e++)im.data[b+e]=SRGB[bu[a+e]];im.data[b+3]=255}x.putImageData(im,0,0);cm.updateMatrixWorld();const pv=q.V().copy(N).project(cm);h.termal(c,[(pv.x+1)/2,(1-pv.y)/2])}catch(e){console.warn('Termal',e)}q.vetK.visible=true}
  gizle(ter);if(ter)o.sar.visible=false;
  /* kamera: genel, sakat yer ya da bant; aralarında yumuşak geçer */
  const as=q.cam.aspect,ykn=(q.kip==='yakin'||Z)&&N&&!yuru,kl=Y&&Y.is==='kalp',hed=yuru?{x:yon*.16,y:1.14,z:0,h:Math.max(2.55,3.95/as),d:9.5,a:yon*-.16,yu:.34}:ykn?{x:kl?N.x+yon*.10:N.x+(Y.is==='el'?0:yon*.10),y:kl?1.30:Y.is==='el'?Math.min(1.36,N.y+.02):.64,z:N.z*.5,h:Math.max(Y.h,Y.h*1.25/as)*(Z?.86:1),d:6.2,a:yon*-.20,yu:Y.is==='el'||kl?.35:.42}:{x:yon*.18,y:1.36,z:0,h:Math.max(2.95,4.55/as),d:12.6,a:.0,yu:.70};
  if(!q.k0||q.gec===0)q.k0={...hed};q.gec=1;const f=q.sabit?1:1-Math.pow(.945,dt*60||1);for(const k in hed)q.k0[k]+=(hed[k]-q.k0[k])*f;const k=q.k0,dr=Math.sin(g*.13)*.025;q.cam.fov=2*Math.atan(k.h/2/k.d)*180/pi;q.cam.updateProjectionMatrix();const a=k.a+dr;q.cam.position.set(k.x+Math.sin(a)*k.d,k.y+k.yu,k.z+Math.cos(a)*k.d);q.cam.lookAt(k.x,k.y,k.z);
  /* duvar ekranı */
  if(q.ekC&&(!q.ekS||t-q.ekS>140)){q.ekS=t;const c=q.ek.getContext('2d');try{c.drawImage(q.ekC,0,0,q.ek.width,q.ek.height);q.ekT.needsUpdate=true}catch(e){}}
  q.ren.render(q.sc,q.cam);
  /* etiketin ucu: sakat yerin ekrandaki yeri */
  if(q.uc){const v=N?q.V().copy(N).project(q.cam):null;q.uc(v?[(v.x+1)/2,(1-v.y)/2]:null)}
  if(Z&&zt>Z.sure){q.ted=null;const c=Z.cb;Z.cb=null;if(c)c()}}
 const SRGB=new Uint8Array(256).map((_,i)=>{const x=i/255;return Math.round(255*(x<=.0031308?x*12.92:1.055*Math.pow(x,1/2.4)-.055))});
 /* çekiç sesi */
 function tink(){try{if(typeof MUTE!=='undefined'&&MUTE)return;const a=sfx.ctx??=sesYeni(),t=a.currentTime,g=a.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.11,t+.002);g.gain.exponentialRampToValueAtTime(.0001,t+.34);g.connect(a.destination);for(const [f,v] of [[2140,1],[3385,.5],[5120,.28]]){const o=a.createOscillator(),h=a.createGain();o.type='sine';o.frequency.value=f*(1+Math.random()*.012);h.gain.value=v;o.connect(h);h.connect(g);o.start(t);o.stop(t+.36)}}catch(e){}}
 /* tedaviyi oynatır, bitince cb çağrılır. Sahne yoksa hemen çağırır. tip: yogun, masaj, nalbant, ameliyat */
 async function tedavi(tip,cb){const q=A;if(!q||!q.hal||!q.hal.yer){cb();return false}if(tip==='nalbant'&&!q.nal){await nalYap(q);if(A!==q){cb();return false}}
  q.ted={tip,cb,sure:{yogun:3.8,masaj:3.4,nalbant:3.3,ameliyat:4.4}[tip]||3,t0:null,vur:-1};return true}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected||q.kap.offsetParent===null)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Klinik',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* kap: kutu; uc: etiket için geri çağrı; ekran: tarama tuvali */
 async function ac(kap,o,uc,ekran){
  if(A){A.kap=kap;A.uc=uc;A.ekC=ekran;A.bk='';kap.prepend(A.cv);goster(o);return true}
  KLINIK.son=o;const no=++istek;const vh=KISI.hazirla(VET).catch(()=>null);if(o.yer&&SAKAT[o.yer]&&SAKAT[o.yer].t==='nal')KISI.hazirla(NALB).catch(()=>{});const ku=await HALKA.bekle(kap,()=>no===istek);if(!await vh)return false;if(!ku||no!==istek||!kap.isConnected)return false;let q;try{q=kur(kap,ku)}catch(e){console.warn('Klinik',e);return false}
  A=q;q.uc=uc;q.ekC=ekran;kap.prepend(q.cv);goster(KLINIK.son);boyut(q);q.ren.compile(q.sc,q.cam);dongu(q);return true}
 function kapat(){istek++;const q=A;A=null;if(!q)return;try{q.isM.dispose();q.teM.dispose();q.ekT.dispose()}catch(e){}HALKA.bosalt(q)}
 return{ac,kapat,goster,tedavi,tink,son:null,kip(k){if(A)A.kip=k},acik:()=>!!A,sahne:()=>A,kare:t=>A&&kare(A,t),YER}})();
/* ===== VETERİNER SAYFASI (28.12.2026-3): sakat ve yorgun atlar, 3B muayene, tarama görüntüsü, tedavi, risk =====
   Sakatlık türleri ve bedelleri eskisi gibidir (kas, nal, tendon). Yeni olan: hangi bacak, hangi kas; geçmiş kayıtları; koşarsa ne kadar riskli.
   G.injD[at] = {y: yer, s: taraf, a: arka mı, g: gün, yl: yıl, b: toplam gün, k: nerede}; G.injLog = geçmiş ===== */
const SAKAT={
 omuz:{t:'kas',ad:'Omuz kası zorlanması',kisa:'omuz',bel:'Ön bacağını öne uzatırken adımı kısalıyor, omzuna dokununca irkiliyor.'},
 sirt:{t:'kas',ad:'Sırt kası tutulması',kisa:'sırt',bel:'Eyer yerine basınca beli çöküyor, virajda rahat dönemiyor.'},
 sagri:{t:'kas',ad:'Sağrı kası zorlanması',kisa:'sağrı',bel:'Kalkarken arka bacaklarından güç alamıyor.'},
 but:{t:'kas',ad:'Arka but kası zorlanması',kisa:'arka but',bel:'Arka bacağını öne çekerken adımını erken kesiyor.'},
 apse:{t:'nal',ad:'Tırnak apsesi',bel:'Ayağına basmak istemiyor, tırnağı sıcak.',bul:'Röntgende taban ile tırnak kemiği arasında gaz cebi var.'},
 kirik:{t:'nal',ad:'Nal düşmesi, tırnak duvarı kırığı',bel:'Nal koparken tırnak duvarından parça almış.',bul:'Röntgende ön kenardan kopan yer görünüyor, kemik sağlam.'},
 ezik:{t:'nal',ad:'Taban ezilmesi',bel:'Sert bir şeye basmış, adımını kısa tutuyor.',bul:'Röntgende kemik sağlam, tabanda sıvı toplanmış.'},
 ybt:{t:'tendon',ad:'Yüzeysel tendon yırtığı',bel:'İnciğin arkası şiş ve sıcak, bastırınca ayağını çekiyor.'},
 dbt:{t:'tendon',ad:'Derin tendon zorlanması',bel:'Topuğun üstünde sertlik var, dörtnalda bacağını sakınıyor.'},
 ab:{t:'tendon',ad:'Asıcı bağ zorlanması',bel:'Bileğin üstü hassas, dönüşlerde aksıyor.'}};
const SAKAT_YER={kas:['omuz','sirt','sagri','but'],nal:['apse','kirik','ezik'],tendon:['ybt','ybt','dbt','ab']};
/* sakatlığın yeri ve kaydı; ortak kuraya dokunmaz (Math.random) */
function sakatKayit(i,t,kosu){
 const L=SAKAT_YER[t]||SAKAT_YER.kas,y=L[Math.random()*L.length|0],a=t==='nal'?Math.random()<.4:y==='ab'&&Math.random()<.4;
 (G.injD=G.injD||{})[i]={y,s:Math.random()<.5?'L':'R',a:a?1:0,g:G.day,yl:G.year,b:G.inj[i],k:kosu?'kosu':'idman'};
 const L9=G.injLog=G.injLog||[];L9.push({h:i,d:G.day,y:G.year,t,s:G.injD[i],n:G.inj[i]});if(L9.length>80)L9.splice(0,L9.length-80);return t}
/* kaydı olmayan (bu sürümden önce sakatlanan) at için yer adından çıkar, hep aynı kalır */
function sakatBilgi(i){
 if(!(G.inj[i]>0))return null;const t=(G.injT||{})[i]||'kas';let d=(G.injD||{})[i];
 if(!d||SAKAT[d.y]?.t!==t){const h=hashStr(HORSES[i][0]+t)>>>0,L=SAKAT_YER[t];d=(G.injD=G.injD||{})[i]={y:L[h%L.length],s:h>>5&1?'L':'R',a:t==='nal'&&h>>7&1?1:0,g:G.day,yl:G.year,b:G.inj[i],k:''}}
 const [a,b]=t==='tendon'?[9,18]:[2,7];return{...d,t,kalan:G.inj[i],top:Math.max(d.b,G.inj[i]),sid:Math.max(.05,Math.min(1,(Math.max(d.b,G.inj[i])-a)/(b-a))),...{S:SAKAT[d.y]}}}
const sakatNerede=d=>(d.s==='L'?'Sol ':'Sağ ')+(d.S.t==='kas'?d.S.kisa:(d.a?'arka':'ön')+' ayak');
/* bugün koşarsa ve bu idmanla bir haftada sakatlanma ihtimali (oyunun kendi kurallarından) */
function riskKosu(i,kond){if(BEL.al(i))return BEL.kosuR(i,0);const c=kond??horseState(i).cond,bs=gearOf(i).includes('BS')?.7:1,th=((G.injHist||{})[i]||0)*.03,tc=G.trainer>=0?1-Math.min(.5,TRAINERS[G.trainer][1]/35):1;let t=0;for(let k=24;k<=34;k++){const n=Math.max(25,c-Math.round(k*bs));t+=Math.min(1,(.02+th+(n<55?.06:0)+(n<40?.10:0)+(n<30?.15:0))*tc)}return t/11}
function riskIdman(i){if(idmVar()&&G.owned.includes(i))return 1-idmTahmin(i,7).reduce((t,x)=>t*(1-(x.r||0)),1);const r={R:0,K:.008,S:.025,M:.012}[G.train[i]||'R'],k=1-Math.min(.5,(G.trainer>=0?TRAINERS[G.trainer][1]:0)/35);return 1-Math.pow(1-r*k,7)}
const VT={i:-1,kip:'yakin',buyuk:false,saat:0,no:0};
const yuzde1=x=>'%'+(x*100<9.95?(Math.round(x*1000)/10).toString().replace('.',','):Math.round(x*100));
const ameliyatBedeli=i=>Math.round((350000+hpOf(i)*3000)/1000)*1000;
function vtSira(){const p=i=>G.inj[i]>0?-1000-G.inj[i]:BEL.al(i)?-500:horseState(i).cond;return G.owned.slice().sort((a,b)=>p(a)-p(b))}
function vtGit(i){VT.i=i;VT.kip='yakin';if(window.closeModal)closeModal();showTab(16)}
function vtRozet(){const b=document.getElementById('vtB');if(!b)return;const n=G?G.owned.filter(i=>G.inj[i]>0||BEL.al(i)).length:0;b.textContent=n?'('+n+')':''}
function viewVet(){
 if(!G.owned.length)return '<div class="card"><h3>Veteriner</h3><p class="muted" style="margin-top:6px">Önce at satın al.</p></div>';
 return '<div class="vt"><div class="vtListe" id="vtListe" role="listbox" aria-label="Atlar"></div><div class="vtSag"><div class="vtSahne" id="vtSahne"><svg class="vtCizgi" id="vtCizgi" aria-hidden="true"><path/><circle r="5"/></svg><div class="vtEtiket" id="vtEtiket"></div><p class="vtNot" id="vtNot" hidden></p><div class="vtKip" id="vtKip"></div><figure class="vtTara" id="vtTara" hidden><canvas id="vtTuval" width="640" height="420"></canvas><button type="button" id="vtBuyut" onclick="vtBuyut()"></button></figure></div><div id="vtBilgi"></div></div></div>'}
/* sayfa açılınca: seçili atı bul, sahneyi kur */
function vtAc(){if(!document.getElementById('vtSahne'))return;if(!G.owned.includes(VT.i))VT.i=vtSira()[0];vtCiz(true)}
function vtSec(i){if(VT.i===i)return;VT.i=i;VT.kip='yakin';VT.buyuk=false;vtCiz()}
function vtKip(k){VT.kip=k;KLINIK.kip(k);const d=sakatBilgi(VT.i)||BEL.bilgi(VT.i);vtKipCiz(d);if(k==='yakin'&&!d)vtKalp()}
/* bantta yürüyüş notu: topallık 0-5 ölçeğinde, sakatlığın yeri ve ağırlığına göre */
function vtNot(d){const e=document.getElementById('vtNot');if(!e)return;e.hidden=VT.kip!=='yuru';if(e.hidden)return;if(!d){const c=horseState(VT.i).cond;e.innerHTML='<b>Topallık yok</b><span>'+(c<55?'Adımları eşit ama kısa, yorgunluğu belli.':'Dört ayağına eşit basıyor.')+'</span>';return}
 const n=d.bel||d.y==='sirt'?1:d.sid<.34?2:d.sid<.7?3:4,arka=d.a||d.y==='sagri'||d.y==='but',yn=d.s==='L'?'sol':'sağ';e.innerHTML='<b>Topallık 5 üzerinden '+n+'</b><span>'+(d.y==='sirt'?'Sırtını tutuyor, adımları kısa.':arka?(yn==='sol'?'Sol':'Sağ')+' arka ayağına basarken kalçası yükseliyor.':(yn==='sol'?'Sol':'Sağ')+' ön ayağına basarken başını kaldırıyor.')+'</span>'}
/* kalp sesi: ekrandaki atımlarla aynı anda, 7 saniye */
function vtKalp(){try{if(typeof MUTE!=='undefined'&&MUTE)return;const a=sfx.ctx??=sesYeni();a.resume?.();const {nab}=vtOlcu(VT.i,null),P=60/nab,s=performance.now()/1000,f0=(s/P)%1,t0=a.currentTime,no=VT.no;let ilk=((.25-f0+1)%1)*P;if(VT.ses)try{VT.ses.disconnect()}catch(e){}const ana=VT.ses=a.createGain();ana.gain.value=.9;ana.connect(a.destination);
 const vur=(t,f,g,u)=>{const o=a.createOscillator(),k=a.createGain(),l=a.createBiquadFilter();l.type='lowpass';l.frequency.value=150;o.type='triangle';o.frequency.setValueAtTime(f*1.5,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);k.gain.setValueAtTime(.0001,t);k.gain.exponentialRampToValueAtTime(g,t+.014);k.gain.exponentialRampToValueAtTime(.0001,t+u);o.connect(l);l.connect(k);k.connect(ana);o.start(t);o.stop(t+u+.02)};
 for(let t=ilk;t<7;t+=P){vur(t0+t,46,.75,.17);vur(t0+t+.40,62,.45,.12)}}catch(e){}}
const vtGenelMi=d=>{document.getElementById('vtSahne').classList.toggle('genel',VT.kip!=='yakin');vtNot(d)};
function vtBuyut(){VT.buyuk=!VT.buyuk;const e=document.getElementById('vtTara');e.classList.toggle('buyuk',VT.buyuk);document.getElementById('vtBuyut').textContent=VT.buyuk?'Küçült':'Büyüt'}
function vtKipCiz(d){const e=document.getElementById('vtKip');if(!e)return;vtGenelMi(d);const L=[['yakin',d?'Yakından':'Kalbini dinle'],['genel',DIL.en?'Whole<i> horse</i>':'Genel<i> görünüm</i>'],...(d&&d.t==='kas'&&!d.bel?[['termal','Termal<i> kamera</i>']]:[]),['yuru',DIL.en?'Treadmill':'<i>Bantta y</i><u>Y</u>ürüt']];e.innerHTML=L.map(([k,a])=>'<button type="button" class="'+(VT.kip===k?'on':'')+'" onclick="vtKip(\''+k+'\')">'+a+'</button>').join('')}
function vtCiz(ilk){
 const i=VT.i,d=sakatBilgi(i)||BEL.bilgi(i),no=++VT.no,el=x=>document.getElementById(x);
 el('vtListe').innerHTML=vtSira().map(k=>{const s=sakatBilgi(k),c=horseState(k).cond;return '<button type="button" role="option" aria-selected="'+(k===i)+'" class="'+(k===i?'on':'')+'" onclick="vtSec('+k+')"><b>'+HORSES[k][0]+'</b><span class="'+(s?'kotu':c<70||BEL.al(k)?'orta':'')+'">'+(BEL.al(k)?'Belirti var':s?({kas:'Kas',nal:'Ayak',tendon:'Tendon'}[s.t]+', '+s.kalan+' gün'):'Kondisyon %'+c)+'</span></button>'}).join('');
 if((!d||d.bel)&&VT.kip==='termal')VT.kip='yakin';vtKipCiz(d);KLINIK.kip(VT.kip);
 el('vtEtiket').innerHTML=d?'<b>'+sakatNerede(d)+'</b><span>'+(d.bel?'Belirti':d.S.ad)+'</span>':'';el('vtEtiket').hidden=!d;el('vtCizgi').style.display=d?'':'none';
 el('vtBilgi').innerHTML=d?d.bel?BEL.kart(i):vtSakat(i,d):vtSaglam(i);
 /* tarama */
 const tv=el('vtTuval'),tb=el('vtTara'),adi=d?{kas:'Termal kamera',nal:'Röntgen',tendon:'Ultrason'}[d.t]:'Kalp ekranı',cg=d?d.g:G.day,o={yer:d&&d.y,sid:d?d.sid:0,toh:(hashStr(HORSES[i][0]+cg)>>>0)%9973,ad:HORSES[i][0],tarih:dateStr(cg).replace(/ [^ ]+$/,'')+' '+G.year,ayak:d?sakatNerede(d).toLocaleUpperCase('tr-TR').replace(' AYAK',''):'',ters:!!d&&d.s==='R'},olc=vtOlcu(i,d);
 tb.hidden=!!d&&(d.t==='kas'||!!d.bel);tb.classList.toggle('buyuk',VT.buyuk);tb.setAttribute('aria-label',adi);el('vtBuyut').textContent=VT.buyuk?'Küçült':'Büyüt';clearInterval(VT.saat);
 const akis=(f,ms)=>{const g=()=>{if(no!==VT.no||!tv.isConnected)return clearInterval(VT.saat);if(document.hidden||tv.offsetParent===null&&!KLINIK.acik())return;f()};g();VT.saat=setInterval(g,ms)};
 if(d&&d.bel);else if(d&&d.t==='tendon'){let t=0;akis(()=>{TARAMA.ultrason(tv,o,t);t+=.12},120)}
 else if(d&&d.t==='nal')TARAMA.rontgen(tv,o).catch(()=>{tb.hidden=true});
 else if(!d)akis(()=>TARAMA.ekg(tv,{...o,...olc},performance.now()/1000),66);
 /* sahne */
 const kap=el('vtSahne'),h=d?{i,yer:d.y,taraf:d.s,arka:!!d.a,sid:d.sid,renk:G.silk1,termal:(im,n)=>{if(no!==VT.no||!tv.isConnected)return;TARAMA.termal(tv,im,n,{...o,...olc});tb.hidden=false}}:{i,yer:'kalp',taraf:'L',renk:G.silk1},uc=p=>{const c=el('vtCizgi'),e=el('vtEtiket');if(!c||!e||!p||e.hidden)return;const W=kap.clientWidth,H=kap.clientHeight,x=p[0]*W,y=p[1]*H,ew=e.offsetWidth,eh=e.offsetHeight,tr=el('vtTara'),tg=tr&&!tr.hidden&&tr.offsetParent!==null&&!VT.buyuk?tr.offsetLeft:W,ey=Math.max(W<700?54:10,y-Math.max(70,H*.26)-eh*.5),sag=x<W*.55&&(x+46+ew<tg-8||ey+eh<tr.offsetTop-8),ex=Math.max(10,Math.min(W-ew-10,sag?x+46:x-ew-46));e.style.transform='translate('+ex.toFixed(1)+'px,'+ey.toFixed(1)+'px)';const kx=ex+(x>ex+ew/2?ew:0);c.firstChild.setAttribute('d','M'+x.toFixed(1)+' '+y.toFixed(1)+'L'+kx.toFixed(1)+' '+(ey+eh/2).toFixed(1));c.lastChild.setAttribute('cx',x.toFixed(1));c.lastChild.setAttribute('cy',y.toFixed(1))};
 const yok=()=>{if(no===VT.no&&kap.isConnected){kap.classList.add('duz');kap.classList.remove('bekle');el('vtCizgi').style.display='none';el('vtEtiket').style.transform='translate(14px,56px)'}};
 if(ilk||!KLINIK.acik()){if(!KLINIK.acik())kap.classList.add('bekle');KLINIK.ac(kap,h,uc,tv).then(ok=>{kap.classList.remove('bekle');if(!ok)yok();else KLINIK.kip(VT.kip)})}
 else{KLINIK.goster(h);const q=KLINIK.sahne();if(q){q.ekC=tv;q.uc=uc}}}
/* isimli koşular: atın yaşı, ırkı, gücü uyuyor mu (hak kazanma ayrı) */
const buyukUygun=(i,n)=>hpOf(i)>=n[3]&&eligible(i,{named:true,name:n[1],breed:n[2],lo:-99,hi:200});
/* o günkü ölçüler: yazıda, ekranda ve filmde aynı sayı görünür */
function vtOlcu(i,d){const h=hashStr(HORSES[i][0]+G.day)>>>0,c=horseState(i).cond;if(d)return{nab:(d.t==='tendon'?48:44)+h%6,ates:(d.y==='apse'?38.5:38.1)+(h>>4)%5/10,sol:14+(h>>7)%5,fark:Math.round((1.6+1.6*d.sid)*10)/10,sic:Math.round((35.9+1.4*d.sid+(h>>9)%4/10)*10)/10};return{nab:30+h%8+(c<55?6:0),ates:37.5+(h>>4)%6/10,sol:10+(h>>7)%4+(c<55?3:0)}}
const vtGun=d=>d<=SD()?dateStr(d):'gelecek sezon';
/* iyileşme basamakları: her türün kendi sırası; günler toplam süreye dağılır */
const VT_PLAN={kas:[['Soğuk kompres',.22],['Elde yürüyüş',.55],['Hafif tırıs',1]],nal:[['Sargı ve temizlik',.35],['Kuru zeminde dinlenme',.75],['Yeni nal',1]],tendon:[['Soğuk su ve sargı',.25],['Elde yürüyüş',.55],['Hafif tırıs',.8],['Kısa kenter',1]]};
function vtPlan(d){const g=Math.max(0,d.top-d.kalan),bas=G.day-g,L=VT_PLAN[d.t]||VT_PLAN.kas;let o=0;const S=L.map(([ad,k],i)=>{const a=o,b=i===L.length-1?d.top:Math.max(a+1,Math.round(d.top*k));o=Math.min(d.top,b);return{ad,a,b:o}}).filter(x=>x.b>x.a);
 const gun=x=>vtGun(x).replace(/ [^ ]+$/,'');return '<ol class="vtAdim">'+S.map(x=>{const du=g>=x.b?'bit':g>=x.a?'su':'';return '<li class="'+du+'"><i></i><b>'+x.ad+'</b><span>'+(x.b-x.a===1?gun(bas+x.a):gun(bas+x.a)+' - '+gun(bas+x.b-1))+'</span></li>'}).join('')+'<li class="son"><i></i><b>Koşabilir</b><span>'+gun(bas+d.top)+'</span></li></ol>'}
/* veterinerin önerisi: hangi tedavi, neden */
function vtOneri(i,d,son,kac){
 if(d.t==='nal'&&d.kalan>1)return G.money>=60000?['Nalbant','Bu sakatlık nalbantla yarına biter, beklemenin faydası yok.']:['Dinlendir','Kasan nalbanta yetmiyor, dinlenmeyle de geçer.'];
 if(d.t==='kas'&&d.kalan>1){const y=Math.max(1,Math.floor(d.kalan/2)),b=kac.find(n=>n[0]>=G.day+y);if(G.money>=d.kalan*8000*4&&b)return['Yoğun tedavi','Bu tedaviyle '+b[1]+' koşusuna yetişir.'];return d.kalan>=5&&G.money>=d.kalan*8000*20?['Yoğun tedavi','Süre uzun, tedavi kasana göre ucuz.']:['Dinlendir','Kas kendi kendine iyileşir, acele etmeye değmez.']}
 if(d.t==='tendon'){const c=ameliyatBedeli(i),n=(G.injHist||{})[i]||1;if(G.money>=c*2.5&&(n>1||hpOf(i)>=70||d.kalan>10))return['Ameliyat',n>1?'Aynı bacak daha önce de sakatlandı. Ameliyat bu zinciri kırar.':'İyi bir at. Riski silmek ileride daha çok koşu demek.'];return['Dinlendir',G.money<c?'Ameliyat parası şu an kasanda yok. Sabırla dinlenirse yine koşar.':'Ameliyat kasanın büyük bölümünü götürür. Dinlenip hafif koşularla dönebilir.']}
 return['Dinlendir','Az kaldı, bekle.']}
function vtSakat(i,d){
 const {nab,ates:at,fark}=vtOlcu(i,d),gec=Math.max(0,d.top-d.kalan),don=G.day+d.kalan;
 const har=d.t==='tendon'?{boy:1.1+3.2*d.sid,oran:Math.round(100*(.16+.40*d.sid)*(.42+.40*d.sid))}:null,bul=d.t==='kas'?'Termal kamerada bu bölge öbür taraftan '+fark.toFixed(1).replace('.',',')+' derece daha sıcak.':d.t==='nal'?d.S.bul:'Ultrasonda '+har.boy.toFixed(1).replace('.',',')+' cm uzunluğunda koyu bir bölge var, tendon kesitinin yüzde '+har.oran+' kadarı etkilenmiş.';
 let s='<div class="card vtTeshis"><h3>'+HORSES[i][0]+': '+d.S.ad+'</h3><p>'+d.S.bel+' '+bul+'</p><p class="muted">'+(d.k?vtGun(d.g)+' günü '+(d.k==='kosu'?'koşuda':'idmanda')+' sakatlandı. ':'')+'Nabız '+nab+', ateş '+at.toFixed(1).replace('.',',')+' °C.</p>';
 s+='<div class="vtSure"><p><b>'+(d.kalan===1?'Yarın':vtGun(don)+' günü')+' koşabilir.</b> '+(gec?gec+' gün geçti, ':'')+d.kalan+' gün kaldı.</p></div>'+vtPlan(d);
 let kac=[],son=null;try{const L=NAMED.filter(n=>n[0]>=G.day&&buyukUygun(i,n));kac=L.filter(n=>n[0]<don);son=L.find(n=>n[0]>=don);if(kac.length)s+='<p class="rTxt">Kaçıracağı büyük koşu: '+kac.map(n=>n[1]+' ('+dateStr(n[0])+')').join(', ')+'.</p>';if(son&&son[0]-don<45)s+='<p>Yetişebileceği ilk büyük koşu: '+son[1]+', '+dateStr(son[0])+'.</p>'}catch(e){}
 s+='</div>';
 /* tedaviler */
 const K=[],yet=c=>G.money>=c;K.push(['Dinlendir',vtGun(don)+' günü döner.'+(d.t==='tendon'?' Tendon kendi hâline bırakılırsa her koşuda yeniden sakatlanma ihtimali '+yuzde1(((G.injHist||{})[i]||1)*.03)+' artar.':''),'Ücretsiz',null,'Şu anki plan']);
 if(d.t==='kas'&&d.kalan>1){const y=Math.max(1,Math.floor(d.kalan/2));K.push(['Yoğun tedavi','Masaj, lazer ve soğuk kompres. Süre yarıya iner: '+vtGun(G.day+y)+' günü döner.',fmt(d.kalan*8000),yet(d.kalan*8000)?'vtTedavi('+i+',\'yogun\')':'','Uygula'])}
 if(d.t==='nal'&&d.kalan>1)K.push(['Nalbant','Tırnağı temizler, onarır, yeni nal çakar. Yarın koşabilir.',fmt(60000),yet(60000)?'vtTedavi('+i+',\'nalbant\')':'','Çağır']);
 if(d.t==='tendon'){const c=ameliyatBedeli(i),y=Math.max(5,Math.floor(d.kalan*.55));K.push(['Ameliyat',(y<d.kalan?'Süre kısalır: '+vtGun(G.day+y)+' günü döner. ':'')+'Yeniden sakatlanma riski silinir.',fmt(c),yet(c)?'vtOnay('+i+',\'ameliyat\')':'','Ameliyat et'])}
 K.push(['Erken dönüş','Bugün koşabilir ama kondisyonu 20, formu 3 düşer.'+(d.t==='tendon'?' Tendonun yeniden yırtılma ihtimali artar.':''),'Riskli',d.kalan<=4?'vtOnay('+i+',\'erken\')':'',d.kalan<=4?'İdmana döndür':'Son 4 günde açılır']);
 const on=vtOneri(i,d,son,kac);
 s+='<div class="card"><h3>Tedavi</h3><div class="vtTedavi">'+K.map(([a,b,c,f,g])=>'<div class="vtSecenek'+(a===on[0]?' oneri':'')+'"><div><b>'+a+'</b>'+(a===on[0]?'<em>Veterinerin önerisi</em>':'')+'<p>'+b+(a===on[0]?' '+on[1]:'')+'</p></div><span class="vtUcret">'+c+'</span>'+(f===null?'<span class="vtPlan">'+g+'</span>':'<button type="button" '+(f?'onclick="'+f+'"':'disabled')+'>'+(f||!/^₺|YTL/.test(c)?g:'Paran yetmiyor')+'</button>')+'</div>').join('')+'</div></div>';
 return s+vtGecmis(i)}
/* tedavi önce sahnede yapılır, sonra kayda geçer. Sahne kapalıysa hemen */
const VT_YAZI={yogun:'Lazer tedavisi yapılıyor',masaj:'Masaj yapılıyor',nalbant:'Nalbant çalışıyor',ameliyat:'Ameliyat bitti, sargı sarılıyor'};
function vtTedavi(i,tip){
 if(VT.ted)return;const f={yogun:()=>fastHeal(i),masaj:()=>physio(i),nalbant:()=>nalbant(i),ameliyat:()=>surgery(i)}[tip],kap=document.getElementById('vtSahne');
 if(!KLINIK.acik()||!kap)return f();VT.ted=1;const no=VT.no,b=document.createElement('div');b.className='vtIs';b.setAttribute('role','status');b.textContent=VT_YAZI[tip];kap.append(b);kap.classList.add('is');document.querySelectorAll('#tabContent .vtSecenek button').forEach(x=>{x.disabled=true});VT.kip='yakin';KLINIK.kip('yakin');try{const y=kap.getBoundingClientRect();if(y.top<60||y.bottom>innerHeight)kap.scrollIntoView({block:'start',behavior:'smooth'})}catch(e){}
 let bit=false;const son=()=>{if(bit)return;bit=true;VT.ted=0;b.remove();kap.classList.remove('is');f()};KLINIK.tedavi(tip,son);setTimeout(son,7000)}
function vtOnay(i,k){
 if(k==='ameliyat'){if(confirm(HORSES[i][0]+' ameliyat edilsin mi? '+fmt(ameliyatBedeli(i))+' ödenecek.'))vtTedavi(i,'ameliyat')}
 else if(confirm(HORSES[i][0]+' tam iyileşmeden idmana dönsün mü? Kondisyonu 20 düşecek.'))earlyReturn(i)}
function vtSaglam(i){
 const c=horseState(i).cond,ol=vtOlcu(i,null),rk=riskKosu(i),ri=riskIdman(i),gec=(G.injHist||{})[i]||0,ant=G.trainer>=0?Math.round(100*Math.min(.5,TRAINERS[G.trainer][1]/35)):0,sn=Math.max(25,c-29),tam=Math.ceil((100-c)/(idmVar()?idmCarp(i,true).din:3+(G.feed?1:0)));
 const bar=(ad,x,not)=>'<div class="vtRisk"><span>'+ad+'</span><b class="'+(x>.10?'kotu':x>.045?'orta':'iyi')+'">'+yuzde1(x)+'</b><div class="vtCubuk"><i class="'+(x>.10?'kotu':x>.045?'orta':'iyi')+'" style="width:'+Math.min(100,Math.max(x>0?1:0,Math.round(x*100)))+'%"></i></div><p class="muted">'+not+'</p></div>';
 let s='<div class="card vtTeshis"><h3>'+HORSES[i][0]+': '+(c<55?'yorgun':'sağlam')+'</h3><p>'+(c<55?'Bacaklarında sakatlık yok ama yorgun. Bu hâlde koşturma.':c<80?'Bacakları temiz, biraz daha dinlenmesi iyi olur.':'Bacakları temiz, koşmaya hazır.')+' Nabız '+ol.nab+', ateş '+ol.ates.toFixed(1).replace('.',',')+' °C.</p>';
 s+=bar('Bugün koşarsa sakatlanma ihtimali',rk,'Koşu kondisyonunu %'+c+' seviyesinden %'+sn+' dolayına indirir.'+(sn<55?' %55 altına düşen atta ihtimal hızla artar.':'')+(gec?' Eski tendon sakatlığı her koşuya '+yuzde1(gec*.03)+' ekliyor.':'')+(ant?' Antrenörün riski %'+ant+' azaltıyor.':''));
 s+=bar('Bu idmanla bir haftada sakatlanma ihtimali',ri,idmVar()?idmVetSoz(i):(G.train[i]||'R')==='R'?'Dinleniyor, idman riski yok.':'Program: '+TRAIN[G.train[i]].ad+'. Dinlenmede risk sıfırdır.');
 const f=physioCost(i),bek=(G.physio||{})[i]!==undefined?5-(G.day-G.physio[i]):0;
 s+='</div><div class="card"><h3>Bakım</h3><div class="vtTedavi">'+(c<100?'<div class="vtSecenek"><div><b>Dinlendir</b><p>'+tam+' gün sonra %100 kondisyona ulaşır.</p></div><span class="vtUcret">Ücretsiz</span>'+(idmVar()?idmDinlenir(i,tam)?'<span class="vtPlan">Şu anki plan</span>':'<button type="button" onclick="idmDinlendir('+i+','+tam+');save();showTab(16)">Dinlenmeye al</button>':(G.train[i]||'R')==='R'?'<span class="vtPlan">Şu anki plan</span>':'<button type="button" onclick="G.train['+i+']=\'R\';save();showTab(16)">Dinlenmeye al</button>')+'</div>':'')
  +(c<95?'<div class="vtSecenek"><div><b>Fizyoterapi</b><p>Kondisyonu hemen 9 artırır. Bir ata 5 günde bir yapılır.</p></div><span class="vtUcret">'+fmt(f)+'</span><button type="button" '+(bek>0||G.money<f?'disabled':'onclick="vtTedavi('+i+',\'masaj\')"')+'>'+(bek>0?bek+' gün sonra':G.money<f?'Paran yetmiyor':'Uygula')+'</button></div>':'')
  +(c>=100?'<p class="muted">Bakıma ihtiyacı yok.</p>':'')+'</div></div>';
 return s+vtGecmis(i)}
function vtGecmis(i){const L=(G.injLog||[]).filter(x=>x.h===i).reverse();if(!L.length)return '<div class="card"><h3>Sakatlık geçmişi</h3><p class="muted">Bu atın senin ahırında kayıtlı sakatlığı yok.</p></div>';
 return '<div class="card"><h3>Sakatlık geçmişi</h3><table><tr><th>Tarih</th><th>Teşhis</th><th>Nerede</th><th style="text-align:right">'+(DIL.en?'Time':'Süre')+'</th></tr>'+L.slice(0,12).map(x=>{const S=SAKAT[x.s.y]||SAKAT.omuz;return '<tr><td class="vtTek">'+(x.y===G.year?dateStr(x.d).replace(/ [^ ]+$/,''):x.y)+'</td><td>'+S.ad+', '+sakatNerede({...x.s,S}).toLocaleLowerCase('tr-TR')+'</td><td>'+(x.s.k==='kosu'?'Koşu':'İdman')+'</td><td class="vtTek" style="text-align:right">'+x.n+' gün</td></tr>'}).join('')+'</table></div>'}
/* ===== AHIRIM: ekürinin ahırı, 3B (28.12.2026-4) =====
   Uzun bir ahır koridoru: iki yanda ahşap bölmeler, atlar yarım kapının üstünden başını uzatır. Seçilen atın yanına kamera süzülür, oyuncunun kendi kişisi atın
   başındadır: sever, havuç verir, tımarlar. Kapı ve pencere demirleri ekürinin renginde, kapılarda pirinç isim levhası, koridorun başında haranın tabelası.
   Dokular ve eşya Poly Haven ile ambientCG'den (CC0). Yerler: z koridor boyunca (kamera -z'ye bakar), x sağa, y yukarı; birim metre. ===== */
const AHIR=(()=>{
 let A=null,istek=0,pak=null;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t;
 const YAN=2.2,BOL=3.2,KAPI=1.30,GOV=1.02; /* koridorun yarısı, bölme boyu, kapı eni, atın gövde ortasının kapıya uzaklığı */
 const zBol=k=>-(Math.floor(k/2)+.5)*BOL,yanBol=k=>k%2?1:-1; /* 0 solda, 1 sağda, sonra içeri doğru */
 const DOKU={sedir:'ahir-sedir',sedirN:'ahir-sedir-n',zemin:'ahir-zemin',zeminN:'ahir-zemin-n',saman:'ahir-saman',samanN:'ahir-saman-n',tavan:'ahir-tavan',dis:'ahir-dis',esya:'ahir-esya',esyaN:'ahir-esya-n',cim9:'cim9',cimn9:'cimn9'};
 function paket(){return pak||(pak=(async()=>{const im=ad=>/^cim/.test(ad)?DISMEKAN.resim(ad):new Promise((ok,ret)=>{const i=new Image;i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=()=>ret(new Error(ad));i.src='./foto/'+ad+'.webp?v=1'}),js=new Promise((ok,ret)=>{if(window.AHIR9)return ok();const s=document.createElement('script');s.src='./ahir-v1.js?v=1';s.onload=ok;s.onerror=()=>ret(new Error('ahir-v1.js'));document.head.append(s)});
  const L=Object.entries(DOKU),r=await Promise.all([js,...L.map(([,f])=>im(f))]),D={};L.forEach(([k],i)=>D[k]=r[i+1]);const e=await safkanAc(window.AHIR9.veri);return{D,e}})().catch(e=>{pak=null;throw e}))}
 /* --- birleştirici: aynı malzemeli bütün parçalar tek geometriye --- */
 const yigin=()=>({p:[],n:[],u:[],t:[]});
 /* kutu; ry: y ekseninde dönüş, k: dokunun metre karşılığı, yat: tahta yatay döner, kay: doku kayması */
 function kutu(y,cx,cy,cz,sx,sy,sz,o={}){const c=Math.cos(o.ry||0),s=Math.sin(o.ry||0),cr=Math.cos(o.rz||0),sr=Math.sin(o.rz||0),k=1/(o.k||1.3),kx=o.kay||0,h=[sx/2,sy/2,sz/2];
  for(const [ax,ay,az,g] of [[0,1,2,1],[0,1,2,-1],[2,1,0,1],[2,1,0,-1],[0,2,1,1],[0,2,1,-1]]){if(o.atla&&o.atla.includes(az*2+(g<0?1:0)))continue;const b=y.p.length/3;for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const v=[0,0,0],n=[0,0,0];v[ax]=i*h[ax];v[ay]=j*h[ay];v[az]=g*h[az];n[az]=g;
    const x1=v[0]*cr-v[1]*sr,y1=v[0]*sr+v[1]*cr,nx=n[0]*cr-n[1]*sr,ny=n[0]*sr+n[1]*cr;y.p.push(cx+x1*c+v[2]*s,cy+y1,cz-x1*s+v[2]*c);y.n.push(nx*c+n[2]*s,ny,-nx*s+n[2]*c);let U=(v[ax]+h[ax])*k+kx,W=(v[ay]+h[ay])*k;if(o.yat)[U,W]=[W+kx,U];y.u.push(U,W)}
   const ters=(ax===0&&ay===1?1:ax===2?1:-1)*g<0;y.t.push(...(ters?[b,b+2,b+1,b,b+3,b+2]:[b,b+1,b+2,b,b+2,b+3]))}}
 /* dik ya da yatay çubuk */
 function cubuk(y,x1,y1,z1,x2,y2,z2,r,n=8){let dx=x2-x1,dy=y2-y1,dz=z2-z1;const l=Math.hypot(dx,dy,dz);dx/=l;dy/=l;dz/=l;let ax=Math.abs(dy)<.9?[0,1,0]:[1,0,0],ux=ax[1]*dz-ax[2]*dy,uy=ax[2]*dx-ax[0]*dz,uz=ax[0]*dy-ax[1]*dx,q=Math.hypot(ux,uy,uz);ux/=q;uy/=q;uz/=q;const vx=dy*uz-dz*uy,vy=dz*ux-dx*uz,vz=dx*uy-dy*ux,b=y.p.length/3;
  for(let i=0;i<=n;i++){const a=i/n*2*pi,c=Math.cos(a),s=Math.sin(a),nx=ux*c+vx*s,ny=uy*c+vy*s,nz=uz*c+vz*s;for(const [X,Y,Z,w] of [[x1,y1,z1,0],[x2,y2,z2,l]]){y.p.push(X+nx*r,Y+ny*r,Z+nz*r);y.n.push(nx,ny,nz);y.u.push(i/n*.2,w)}}for(let i=0;i<n;i++){const a=b+i*2;y.t.push(a,a+2,a+1,a+1,a+2,a+3)}}
 const geo=(T,y)=>{const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(y.p),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(y.n),3));g.setAttribute('uv',new T.BufferAttribute(new Float32Array(y.u),2));g.setIndex(y.p.length/3>65535?new T.BufferAttribute(new Uint32Array(y.t),1):new T.BufferAttribute(new Uint16Array(y.t),1));return g};
 function kur(kap,kuytu,P,N,gece){
  const B=HALKA.temel(kap,kuytu),{T,mobil,ren,sc,tex,rasgele,put,std,golge,S,V}=B,O={};ren.toneMappingExposure=gece?1.55:1.0;B.yular();YAGIS.sar(haraAna());const an=mobil?4:12;
  const dk=(k,veri,r=1)=>{const t=new T.Texture(P.D[k]);t.colorSpace=veri?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=an;t.repeat.set(r,r);t.needsUpdate=true;return t},sira=Math.max(3,Math.ceil(N/2)),SON=-sira*BOL-1.0,BAS=3.4;
  const ek1=new T.Color(G.silk1||'#0f4a33'),ek2=new T.Color(G.silk2||'#f2f2ee'),h9={};ek1.getHSL(h9);const boya=new T.Color().setHSL(h9.h,Math.min(.75,h9.s),Math.max(.10,Math.min(.30,h9.l*.55)));
  /* gökyüzü kutusu: pencereden gelen gündüz ya da lambaların sarısı */
  {const e=new T.Scene,bg=new T.BoxGeometry(1,1,1),k=(c,g,x,y,z,a,b,d)=>{const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(g),side:T.DoubleSide}),o=new T.Mesh(bg,m);o.position.set(x,y,z);o.scale.set(a,b,d);e.add(o)};k(0x6b4d33,gece?.85:.75,0,0,0,14,9,30);k(0x4a4038,gece?.3:.7,0,-4.3,0,13,.3,29);if(gece){for(let i=-2;i<3;i++)k(0xffc37a,14,0,3.6,i*5,1.1,.3,1.1);k(0x31415f,1.2,0,.5,-14.6,4,4,.3)}else{k(0xeaf3ff,10,0,1.2,-14.6,4.2,5,.3);k(0xfff3df,9,0,1.2,14.6,6,5,.3);for(const s of [-1,1])for(let i=-2;i<3;i++)k(0xf4f8ff,5,s*3.2,4.2,i*5.5,1.6,.2,2.2)}const pm=new T.PMREMGenerator(ren);sc.environment=pm.fromScene(e,.03).texture;pm.dispose()}
  sc.background=new T.Color(gece?0x0d1118:0xcfdce6);sc.fog=new T.Fog(gece?0x1a1512:0xd9cfbd,14,46);
  /* ışıklar */
  const kapa=!gece&&weatherOf(G.day)>0,ana=new T.DirectionalLight(gece?0xffd2a0:kapa?0xe8eef6:0xfff1d8,gece?2.1:kapa?1.35:2.7);/* kapalı havada kapıdan güneş vurmaz */ana.castShadow=true;ana.shadow.mapSize.set(mobil?1024:2048,mobil?1024:2048);Object.assign(ana.shadow.camera,{left:-4.6,right:4.6,top:4.4,bottom:-4.4,near:.5,far:16});ana.shadow.bias=-.0005;ana.shadow.normalBias=.020;ana.shadow.radius=4;sc.add(ana,ana.target);
  const kars=new T.DirectionalLight(gece?0xc9a88a:0xdfeaff,gece?.80:1.15);sc.add(kars,kars.target);const yari=new T.HemisphereLight(gece?0xffdcb4:0xf4f1ea,0x4a3a2c,gece?.95:.72);sc.add(yari);
  /* --- yapı --- */
  const ah=yigin(),ah2=yigin(),de=yigin(),ze=yigin(),si=yigin(),ta=yigin(),sa=yigin(),pi9=yigin(),ic=yigin(),be=yigin();
  /* zemin: balıksırtı; yanlarda koyu oluk */
  {const u=BAS-SON,b=ze.p.length/3;ze.p.push(-YAN,0,BAS,YAN,0,BAS,YAN,0,SON-2,-YAN,0,SON-2);ze.n.push(0,1,0,0,1,0,0,1,0,0,1,0);const k=1/1.9;ze.u.push(0,0,2*YAN*k,0,2*YAN*k,(u+2)*k,0,(u+2)*k);ze.t.push(b,b+1,b+2,b,b+2,b+3);for(const s of [-1,1])kutu(be,s*(YAN-.14),.004,(BAS+SON)/2,.10,.010,u,{k:1})}
  for(let i=-1;i<=sira;i++)for(const s of [-1,1]){const z0=-i*BOL,zc=z0-BOL/2; /* bölme: z0 .. z0-BOL */
   if(i<sira){const X=s*YAN,yd=s>0?-pi/2:pi/2,yer=(a,b,c)=>[X+(s>0?1:-1)*(-c),b,zc+(s>0?1:-1)*a*-1],kt=(y,a,b,c,w,h,d,o={})=>{const [x,q,z]=yer(a,b,c);kutu(y,x,q,z,w,h,d,{ry:yd,...o})};
    /* a: bölme boyunca (kapı ortada), b: yükseklik, c: koridora doğru */
    const w=(BOL-KAPI)/2-.07,dolu=i>=0&&(i*2+(s>0?1:0))<N,ky=i*.37+(s>0?.61:.13);
    for(const g of [-1,1]){const a=g*(KAPI/2+w/2+.035);kt(ah,a,.66,0,w,1.18,.05,{kay:ky+g*.21});kt(de,a,1.275,0,w,.05,.075);kt(de,a,.055,0,w,.05,.075);kt(de,a,2.36,0,w,.05,.075);for(let x=a-w/2+.045;x<a+w/2-.02;x+=.092){const [px,,pz]=yer(x,0,0);cubuk(de,px,1.29,pz,px,2.34,pz,.0095,mobil?5:7)}
     kt(de,g*(KAPI/2+.02),1.2,.012,.055,2.36,.075);kt(ah2,g*BOL/2,1.72,0,.17,3.44,.20,{kay:ky})}
    /* kapı: alt yarı tahta, üst yarı açık; çapraz kuşak */
    const ko=.055;kt(ah2,0,.665,ko,KAPI-.03,1.16,.045,{kay:ky+.4});kt(de,0,1.262,ko,KAPI-.02,.055,.07);kt(de,0,.075,ko,KAPI-.02,.055,.07);for(const g of [-1,1])kt(de,g*(KAPI/2-.035),.665,ko,.05,1.18,.066);{const l=Math.hypot(KAPI-.1,1.1),r=Math.atan2(1.1,KAPI-.1);kt(de,0,.665,ko+.020,l,.045,.022,{rz:s>0?r:r})}
    kt(be,KAPI/2-.12,.86,ko+.045,.030,.20,.030,{k:1});kt(de,0,2.36,.012,KAPI,.05,.075);
    if(!dolu&&i>=0){for(let x=-KAPI/2+.10;x<KAPI/2-.05;x+=.092){const [px,,pz]=yer(x,0,.02);cubuk(de,px,1.29,pz,px,2.34,pz,.0095,mobil?5:7)}}
    /* kapı üstü: sıva, kiriş */
    kt(si,0,2.92,-.02,BOL,1.06,.10,{k:2.2});kt(ah2,0,2.44,.045,BOL,.13,.10,{yat:1,kay:ky});
    /* içerisi: loş duvarlar, saman yatak */
    kt(ic,0,1.7,-3.3,BOL,3.4,.05,{k:1.3,kay:ky});kt(sa,0,.05,-1.62,BOL-.06,.16,3.1,{k:1.15,kay:ky});if(i<sira)kutu(ic,X+s*1.66,1.45,z0-BOL,3.25,2.9,.06,{k:1.3});if(i===-1)kutu(ic,X+s*1.66,1.45,z0,3.25,2.9,.06,{k:1.3})}}
  /* çatı: iki yana eğimli tahta, makaslar, sırtta ışıklık */
  {const L=BAS-SON+2,zc=(BAS+SON)/2-1;for(const s of [-1,1]){const a=.50,l=2.95;kutu(ta,s*(Math.cos(a)*l/2+.22),3.42+Math.sin(a)*(YAN+.45-(Math.cos(a)*l/2+.22))/Math.cos(a)*1.0,zc,l,.05,L,{rz:-s*a,k:1.25,atla:[2]});}
   for(let i=-1;i<=sira;i++){const z=-i*BOL;kutu(ah2,0,3.44,z,2*YAN+.35,.20,.15,{yat:1,k:1.3});kutu(ah2,0,4.02,z,.13,1.0,.13,{k:1.3});for(const s of [-1,1])kutu(ah2,s*1.20,4.02,z,2.72,.15,.12,{rz:-s*.50,yat:1,k:1.3})}
   if(!gece){const m=new T.MeshBasicMaterial({color:new T.Color(0xf3f8ff).multiplyScalar(1.55),fog:false});const p=put(new T.PlaneGeometry(.62,L),m,0,4.63,zc);p.rotation.x=pi/2}}
  /* ön duvarın gerisi görünmez; uçtaki büyük kapı: gün ışığı ve padok */
  {const t=dk('dis'),m=new T.MeshBasicMaterial({map:t,fog:false});t.wrapS=t.wrapT=T.ClampToEdgeWrapping;m.color.set(gece?0x141d33:0xffffff).multiplyScalar(gece?1:1.35);/* karlı günde resimdeki çimen beyazdır */if(KAR.v){m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)),y9=smoothstep(.0,.16*l+.004,diffuseColor.g-max(diffuseColor.r*.92,diffuseColor.b));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.82,.85)*(.34+1.22*sqrt(l)),y9*${(.88*KAR.v).toFixed(2)}*mix(.45,1.,smoothstep(.62,.40,vMapUv.y)));}`)};m.customProgramCacheKey=()=>'ahir-dis-kar'+KAR.v}YAGIS.kur(B,{sehir:haraAna(),kutu:[9,5.4,3],mer:[0,2.5,SON-2.3],adet:300});put(new T.PlaneGeometry(9.6,5.83),m,0,1.72,SON-4.4);
   const ci=yigin();for(const y of [.52,.86,1.20])kutu(ci,0,y,SON-3.3,9.6,.10,.035,{k:1});for(let x=-4.5;x<=4.6;x+=1.5)kutu(ci,x,.66,SON-3.3,.10,1.32,.09,{k:1});{const cm=std(gece?0x59627a:0xf4f3ee,{roughness:.7});golge(put(geo(T,ci),cm),false);YAGIS.malz(B,[cm])}
   {const y=DISMEKAN.cim(B,P.D,{w:9.6,h:3.4,y:-.012,z:SON-3.0,renk:gece?0x2a3340:0xffffff});y.material.fog=false;YAGIS.malz(B,[y.material])}
   kutu(si,0,3.62,SON-.75,2*YAN+.6,1.5,.16,{k:2.2});for(const s of [-1,1]){kutu(ah2,s*(YAN-.02),1.5,SON-.7,.22,3.0,.24,{});kutu(ah,s*(YAN+.02),1.44,SON-1.36,1.05,2.88,.07,{ry:s*1.30,kay:.3})}
   if(!gece){/* kapıdan yere düşen ışık */const g=tex(256,256,(c,w,h)=>{const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(255,244,220,.95)');q.addColorStop(1,'rgba(255,244,220,0)');c.fillStyle=q;c.fillRect(0,0,w,h)}),p=put(new T.PlaneGeometry(2*YAN-.5,6.5),new T.MeshBasicMaterial({map:g,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:kapa?.20:.42,fog:false}),0,.012,SON+2.4);p.rotation.x=-pi/2}}
  const nk=t=>new T.Vector2(t,t),mAh=std(0xffffff,{map:dk('sedir'),normalMap:dk('sedirN',1),normalScale:nk(.9),roughness:.50}),mAh2=std(0xb8a494,{map:dk('sedir'),normalMap:dk('sedirN',1),normalScale:nk(.9),roughness:.60}),mIc=std(gece?0x5a5046:0x94847a,{map:dk('sedir'),roughness:.9}),mDe=std(boya,{metalness:.35,roughness:.38}),mZe=std(0xffffff,{map:dk('zemin'),normalMap:dk('zeminN',1),normalScale:nk(1.1),roughness:.70}),mSi=std(0xe9e2d3,{roughness:.95}),mTa=std(0xe8d8c8,{map:dk('tavan'),roughness:.85}),mSa=std(0xffffff,{map:dk('saman'),normalMap:dk('samanN',1),normalScale:nk(1.4),roughness:1}),mBe=std(0x23262a,{metalness:.6,roughness:.45});
  mAh.envMapIntensity=.75;mAh2.envMapIntensity=.6;mZe.envMapIntensity=.7;mIc.envMapIntensity=.30;mSi.envMapIntensity=.55;mTa.envMapIntensity=1.6;mTa.emissive=new T.Color(0xffffff);mTa.emissiveMap=mTa.map;mTa.emissiveIntensity=gece?.05:.13;mSa.envMapIntensity=.45;
  /* sıva: mala izleri, hafif leke, kirişin altında ve kapı üstünde toz */
  mSi.onBeforeCompile=s=>{s.vertexShader='varying vec3 vSv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSv=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader='varying vec3 vSv;\n'+DISMEKAN.GUR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 pS9=abs(vSv.x)>1.9?vec2(vSv.z,vSv.y):vec2(vSv.x,vSv.y);float s1=gur10(pS9*1.3+4.),s2=gur10(pS9*vec2(5.1,7.3)+11.),s3=gur10(pS9*vec2(34.,21.)),s4=gur10(pS9*90.),iz=gur10(vec2(pS9.x*3.1,pS9.y*.45)+31.);
 float toz=smoothstep(3.02,3.42,vSv.y)*.55+(1.-smoothstep(2.42,2.66,vSv.y))*.45;diffuseColor.rgb*=vec3(1.05,1.02,.97)*(.93+.10*s1+.06*(s2-.5)+.03*(s3-.5));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.57,.46),clamp(toz*(.35+.6*s2)+smoothstep(.70,.92,iz)*.14,0.,.60));`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float h9=s2*.013+s3*.0022+s4*.0006;vec3 sx9=dFdx(-vViewPosition),sy9=dFdy(-vViewPosition),r1=cross(sy9,normal),r2=cross(normal,sx9);float dt9=dot(sx9,r1);normal=normalize(abs(dt9)*normal-sign(dt9)*(dFdx(h9)*r1+dFdy(h9)*r2)*.8);}`)};mSi.customProgramCacheKey=()=>'ahir-siva1';
  /* bölmenin içi koridordan loştur: derine indikçe kararır */
  for(const m of [mIc,mSa]){m.onBeforeCompile=s=>{s.vertexShader='varying vec3 vDn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDn=position;');s.fragmentShader='varying vec3 vDn;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`{float dx=smoothstep(${(YAN-.2).toFixed(2)},${(YAN+2.4).toFixed(2)},abs(vDn.x));outgoingLight*=mix(1.,.34,dx);}\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'ahir-ic1'}
  for(const [y,m,g] of [[ah,mAh,1],[ah2,mAh2,1],[de,mDe,1],[ze,mZe,0],[si,mSi,0],[ta,mTa,0],[sa,mSa,0],[ic,mIc,0],[be,mBe,0]]){const o=golge(put(geo(T,y),m),!!g,true);o.matrixAutoUpdate=false}
  /* --- eşya --- */
  const aM=std(0xffffff,{map:dk('esya'),normalMap:dk('esyaN',1),roughness:.72});aM.map.flipY=aM.normalMap.flipY=false;aM.envMapIntensity=.6;const parla=new T.MeshBasicMaterial({color:new T.Color(0xffd6a0).multiplyScalar(gece?5.5:1.6)});
  const eg={};for(const ad in P.e.H)eg[ad]=P.e.H[ad].map(m=>{const b=P.e.b,o=P.e.o,q=new Uint16Array(b.slice(o+m.p,o+m.p+m.nv*6)),nn=new Int8Array(b.slice(o+m.n,o+m.n+m.nv*4)),uu=new Uint16Array(b.slice(o+m.u,o+m.u+m.nv*4)),t=new Uint16Array(b.slice(o+m.t,o+m.t+m.nt*6)),p=new Float32Array(m.nv*3),u=new Float32Array(m.nv*2);for(let i=0;i<m.nv;i++){for(let c=0;c<3;c++)p[3*i+c]=m.mn[c]+q[3*i+c]/65535*(m.mx[c]-m.mn[c]);u[2*i]=(m.hc%4+uu[2*i]/65535*.996+.002)/4;u[2*i+1]=(Math.floor(m.hc/4)+uu[2*i+1]/65535*.996+.002)/3}
   const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nn,4,true));g.setAttribute('uv',new T.BufferAttribute(u,2));g.setIndex(new T.BufferAttribute(t,1));return{g,cam:m.cam}});
  const koy=(ad,x,y,z,ry=0,ol=1,rx=0,rz=0)=>{const k=new T.Group;for(const {g,cam} of eg[ad]){const m=golge(new T.Mesh(g,cam?parla:aM),!cam,!cam);k.add(m)}k.position.set(x,y,z);k.rotation.set(rx,ry,rz);k.scale.setScalar(ol);sc.add(k);return k};
  for(let i=2;i<sira+1;i+=2){const z=-i*BOL-.02;koy('lamba',0,3.44,z,i,.80)}if(sira<3)koy('lamba',0,3.44,-2*BOL,1,.8);
  koy('kova',-YAN+.30,0,-BOL*1+.12,.6);koy('supurge',YAN-.13,.02,-BOL*1+.02,-pi/2,1.0,0,-.10);koy('sandik',YAN-.36,0,-BOL*2,pi/2,1);koy('tekne',-YAN+.42,0,-BOL*2-.05,.3,.9);koy('hortum',-YAN+.02,1.02,-BOL*3,pi/2,1);koy('fener',YAN-.34,.355,-BOL*2+.16,.5,1.25);
  /* saman balyaları: girişte sağda */
  {const y=yigin(),ip=yigin(),r=rasgele(41),bl=(x,h,z,ry)=>{kutu(y,x,h,z,1.0,.42,.48,{ry,k:.95,yat:1,kay:r()});for(const e of [-.25,.25])kutu(ip,x+Math.cos(ry)*e,h,z-Math.sin(ry)*e,.012,.428,.488,{ry,k:1})};bl(YAN-.36,.21,1.35,1.52);bl(YAN-.34,.21,2.40,1.60);bl(YAN-.36,.63,1.86,1.56);golge(put(geo(T,y),mSa.clone()));golge(put(geo(T,ip),std(0x9c3a2a,{roughness:.8})),false)}
  koy('sepet',YAN-.36,.84,1.74,.4,1.15);
  /* dolu bölmelerin yanında asılı yular ve ip; kimi panelde ekürinin renginde katlanmış örtü */
  {const r=rasgele(913),Yl=[],Ip=[],Or=[],Kn=[],V3=(x,y,z)=>new T.Vector3(x,y,z),hat=(L,ic,rd,n,cev,kapali)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(L.map(p=>ic(...p)),!!kapali,'catmullrom',.5),n,rd,cev,!!kapali);return g};
   const bir=L=>{const y={p:[],n:[],u:[],t:[]};for(const g of L){const b=y.p.length/3,a=g.attributes;for(const q of a.position.array)y.p.push(q);for(const q of a.normal.array)y.n.push(q);for(const q of a.uv.array)y.u.push(q);for(const q of g.index.array)y.t.push(q+b);g.dispose()}return geo(T,y)};
   for(let k=0;k<N;k++){const s=yanBol(k),zc=zBol(k),ic=(a,b,c)=>V3(s*(YAN-c),b,zc-s*a),a0=KAPI/2+.10,sg=(r()-.5)*.03,n1=mobil?12:22,cv=mobil?4:6;
    /* kanca ve yular */
    Kn.push(hat([[a0,1.90,.06],[a0,1.89,.11],[a0,1.84,.135],[a0,1.815,.115]],ic,.0075,8,cv));
    const Y=(L,rd,n=n1,kp=false,yr=Yl)=>yr.push(hat(L.map(([a,b,c])=>[a0+a+sg*(1.9-b),b,c]),ic,rd,n,cv,kp));
    Y([[0,1.845,.125],[.055,1.78,.115],[.078,1.66,.105],[.070,1.545,.112]],.0095);Y([[0,1.845,.125],[-.055,1.78,.115],[-.080,1.66,.105],[-.072,1.545,.112]],.0095);
    Y([[.072,1.548,.112],[.040,1.515,.150],[-.040,1.512,.152],[-.072,1.548,.112],[-.045,1.560,.088],[.045,1.560,.088]],.0095,n1,true);Y([[.060,1.665,.108],[.020,1.630,.140],[-.030,1.632,.140],[-.062,1.665,.108]],.0075);Y([[0,1.512,.152],[.004,1.585,.146],[.002,1.632,.140]],.0070,10);
    /* ip: burunluktan sarkar, kancaya iki tur sarılır */
    const u1=.97+r()*.16;Y([[0,1.512,.152],[.030,1.34,.140],[.048,(u1+1.45)/2,.118],[.030,u1,.104],[-.012,u1-.035,.100],[-.052,u1+.03,.104],[-.064,1.40,.110],[-.030,1.72,.132],[.006,1.850,.142],[.036,1.72,.140],[.060,1.36,.122],[.046,u1+.13,.108],[.006,u1+.085,.112],[-.030,u1+.15,.118],[-.034,1.46,.132],[-.010,1.80,.146],[0,1.842,.132]],.0078,mobil?34:70,false,Ip);
    /* örtü: panelin üst demirinden aşağı katlanmış */
    if((k*7+3)%5<3){const w=(BOL-KAPI)/2-.07,aO=-(KAPI/2+w/2+.035),W=w*.80,H=.50+r()*.07,NX=mobil?8:18,NY=mobil?7:14,P=[],U=[],X=[],f1=r()*6,g=new T.BufferGeometry;for(let j=0;j<=NY;j++)for(let i=0;i<=NX;i++){const u=i/NX,v=j/NY,a=aO+(u-.5)*W*(1-.03*v),dal=(.010*Math.sin(u*11+f1)+.006*Math.sin(u*23+f1*2))*(.25+.9*v);let b,c;if(v<.16){const q=v/.16*pi*.5+pi*.5;b=1.300+.036*Math.sin(q);c=.030-.045*Math.cos(q)}else{b=1.300-(v-.16)/.84*H+.007*Math.sin(u*9+f1)*v;c=.075+dal+.012*(v-.16)}const p=ic(a,b,c);P.push(p.x,p.y,p.z);U.push(s>0?1-u:u,1-v)}for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const q=j*(NX+1)+i;s>0?X.push(q,q+1,q+NX+1,q+1,q+NX+2,q+NX+1):X.push(q,q+NX+1,q+1,q+1,q+NX+1,q+NX+2)}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(X);g.computeVertexNormals();Or.push(g)}}
   const mY=std(0x6b3a1c,{roughness:.58}),mI=std(0xd8cdb6,{roughness:.95}),mK=std(0xb98d45,{metalness:1,roughness:.32});mY.envMapIntensity=.6;mI.envMapIntensity=.45;
   if(Yl.length){const q=golge(put(bir(Yl),mY));q.matrixAutoUpdate=false;const i9=golge(put(bir(Ip),mI));i9.matrixAutoUpdate=false;const k=golge(put(bir(Kn),mK),false);k.matrixAutoUpdate=false}
   if(Or.length){const t=tex(512,384,(c,w,h)=>{const q=rasgele(77);c.fillStyle='#'+ek1.getHexString();c.fillRect(0,0,w,h);c.strokeStyle='#'+ek2.getHexString();c.lineWidth=w*.040;c.strokeRect(w*.045,-h*.2,w*.91,h*1.14);c.lineWidth=2;c.strokeStyle='rgba(0,0,0,.28)';c.setLineDash([7,5]);c.strokeRect(w*.072,-h*.2,w*.856,h*1.10);c.setLineDash([]);const hf=(String(G.stable||'A').trim()[0]||'A').toLocaleUpperCase('tr');c.beginPath();c.arc(w*.5,h*.62,h*.155,0,7);c.lineWidth=h*.022;c.strokeStyle='#'+ek2.getHexString();c.stroke();c.fillStyle='#'+ek2.getHexString();c.textAlign='center';c.textBaseline='middle';c.font='800 '+Math.round(h*.20)+'px "ATM Dar",Arial';c.fillText(hf,w*.5,h*.632);for(let i=0;i<2600;i++){c.fillStyle=q()<.5?'rgba(255,255,255,.035)':'rgba(0,0,0,.05)';c.fillRect(q()*w,q()*h,1.5,3.5)}}),m=std(0xffffff,{map:t,roughness:.95,side:T.DoubleSide});m.envMapIntensity=.45;const q=golge(put(bir(Or),m));q.matrixAutoUpdate=false}}
  /* haranın tabelası: ilk makasın önünde asılı */
  {const ad=(G.kim&&G.kim.hara||'').trim()||(G.stable||'Ahırım'),t=tex(1024,190,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h),q='#'+boya.clone().getHexString();c.fillStyle=q;c.fillRect(0,0,w,h);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(0,0,0,.22)');c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='#d8b25a';c.lineWidth=7;c.strokeRect(13,13,w-26,h-26);c.fillStyle='#f0dca4';c.textAlign='center';c.textBaseline='middle';let s=104;do{c.font='700 '+s+'px "ATM Dar",Arial';s-=4}while(c.measureText(ad.toLocaleUpperCase('tr-TR')).width>w-90&&s>40);c.fillText(ad.toLocaleUpperCase('tr-TR'),w/2,h*.53)});const p=put(new T.PlaneGeometry(2.55,.473),std(0xffffff,{map:t,roughness:.5}),0,3.20,-BOL+.11);golge(p,false,false);const ar=golge(put(new T.BoxGeometry(2.61,.53,.045),mAh2,0,3.20,-BOL+.08))}
  /* tozlar: ışıkta ağır ağır süzülür */
  {const n=mobil?60:140,p=new Float32Array(n*3),r=rasgele(3);for(let i=0;i<n;i++){p[3*i]=(r()-.5)*3.6;p[3*i+1]=.3+r()*3;p[3*i+2]=2-r()*(BOL*3+2)}const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));O.toz=new T.Points(g,new T.PointsMaterial({color:0xfff0d0,size:.012,transparent:true,opacity:gece?.25:.55,depthWrite:false,map:tex(32,32,(c)=>{const q=c.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,32,32)})}));sc.add(O.toz)}
  /* havuç */
  {const g=new T.ConeGeometry(.017,.17,12);g.rotateX(pi);O.havuc=new T.Group;const h=golge(put(g,std(0xe0681c,{roughness:.55}),0,0,0,O.havuc));for(let i=0;i<3;i++){const y=put(new T.ConeGeometry(.005,.07,5),std(0x3f7a2c,{roughness:.8}),(i-1)*.007,.115,0,O.havuc);y.rotation.z=(1-i)*.25}O.havuc.visible=false;sc.add(O.havuc);const f=golge(put(new T.BoxGeometry(.075,.032,.145),std(0x6a3d1f,{roughness:.6})));put(new T.BoxGeometry(.066,.022,.136),std(0x1d1814,{roughness:1}),0,-.025,0,f);f.visible=false;O.firca=f}
  return{...B,...O,ana,kars,yari,N,gece,atlar:[],kisi:null,sec:-1,k0:null,iz:[],SON,sira,mBe,ek1,ek2,boya}}
 /* isim levhası: pirinç, kapının koridora bakan yüzünde */
 function levha(q,k,ad){const {T}=q,s=yanBol(k),t=q.tex(512,96,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#e9cf8a');g.addColorStop(.5,'#c49a45');g.addColorStop(1,'#a57c2f');c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='rgba(70,44,10,.7)';c.lineWidth=4;c.strokeRect(9,9,w-18,h-18);c.fillStyle='#2a1c08';c.textAlign='center';c.textBaseline='middle';let z=58;do{c.font='700 '+z+'px "ATM Dar",Arial';z-=3}while(c.measureText(ad).width>w-48&&z>22);c.fillText(ad,w/2,h*.54)}),m=q.std(0xffffff,{map:t,metalness:.55,roughness:.36}),p=q.put(new T.PlaneGeometry(.62,.116),m,s*(YAN-.084),1.02,zBol(k));p.rotation.y=s>0?-pi/2:pi/2;return p}
 function dizAt(q,L){ /* L: at numaraları, bölme sırasıyla */
  const eski=q.atlar;q.atlar=L.map((i,k)=>{const v=eski.find(o=>o.i===i&&o.bol===k);if(v)return v;return{i,bol:k,s:yanBol(k),z:zBol(k),o:null,lev:levha(q,k,HORSES[i][0]),yaw:0,pit:0,hy:0,hp:0,t0:0,geri:0,hgeri:0,cig:0,r:q.rasgele((hashStr(HORSES[i][0])>>>0)%2147483646+1)}});
  for(const o of eski)if(!q.atlar.includes(o)){if(o.o){o.o.a.at();q.sc.remove(o.o.k)}q.sc.remove(o.lev);o.lev.material.map.dispose();o.lev.material.dispose();o.lev.geometry.dispose()}}
 function atKur(q,h){const o=h.o=q.atYap(h.i);o.k.visible=true;o.k.rotation.y=h.s>0?-pi/2:pi/2;h.gv=q.V();return o}
 /* seçili atın yanında duran oyuncu */
 async function kisiKur(q){const g=KISI.temiz(sahipGorunus({mine:1},false));try{await KISI.hazirla(g)}catch(e){return}if(A!==q)return;const y=KISI.kur(q.T,g,{ekuri:[G.silk1,G.silk2],kavra:true}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.userData.y=-y.taban*y.olc;K.add(y.kok);K.visible=false;q.sc.add(K);q.kisi={y,K,I:y.I,canli:y.canli,x:0,z:0,r:0};q.ren.compile(q.sc,q.cam)}
 const HEDEF={sev:{p:[0,2.00,1.60],b:'kafa'},tim:{p:[.095,1.80,.98],b:'boyun2'},havuc:{p:[0,1.655,1.80],b:'kafa'}};
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;const d=Math.min(devicePixelRatio||1,q.mobil?1.6:2);q.ren.setPixelRatio(d);q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h}return true}
 function kare(q,t){
  if(!boyut(q))return;const g=t/1000,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;const yk=q.sabit?1:1-Math.pow(.93,dt*60),as=q.cam.aspect,S=q.atlar.find(h=>h.i===q.sec),is=q.is&&S?q.is:null,it=is?g-(is.t0??=g):0;
  /* kamera */
  let hd;if(S){const s=S.s,dar=as<1.35;hd={x:-s*(dar?1.35:1.10),y:1.66,z:S.z+(dar?2.75:2.35),bx:s*(dar?1.02:.98),by:dar?1.42:1.50,bz:S.z-.12,f:dar?47:36}}else{const dar=as<1.35;hd={x:.18,y:1.74,z:dar?3.3:2.9,bx:0,by:1.46,bz:-5,f:dar?56:43}}
  if(!q.k0)q.k0={...hd};const uz=Math.abs(hd.z-q.k0.z)>5?.55:1;for(const k in hd)q.k0[k]+=(hd[k]-q.k0[k])*yk*uz*.8;const k=q.k0,sal=q.sabit?0:1;q.cam.fov=k.f;q.cam.near=.08;q.cam.far=70;q.cam.updateProjectionMatrix();q.cam.position.set(k.x+.018*Math.sin(g*.31)*sal,k.y+.010*Math.sin(g*.43)*sal,k.z);q.cam.lookAt(k.bx,k.by,k.bz);
  q.ana.target.position.set(k.bx*.4,0,k.bz+(S?0:2.4));q.ana.position.set(k.bx*.4+(S?-S.s*2.6:-2.2),6.6,q.ana.target.position.z+4.6);q.kars.target.position.copy(q.ana.target.position);q.kars.position.set(q.ana.target.position.x+(S?S.s*2:3),4.5,q.ana.target.position.z-6);
  /* atlar */
  let yap=0;for(const h of q.atlar){const uzak=q.cam.position.z-h.z,gor=uzak>-1.2&&uzak<(q.mobil?13:22);if(!h.o&&gor&&yap<(q.sabit?99:1)){atKur(q,h);yap++}if(!h.o)continue;h.o.k.visible=gor;if(!gor)continue;const c=horseState(h.i).cond,yor=c<55?1:0,sec=h===S,R=h.r;
   if(!h.bas){h.bas=1;h.faz=R()*20;h.t0=g+R()*4}
   if(g>h.t0){h.t0=g+2.2+R()*4.5;const z=R();h.hy=(R()-.5)*(yor?.5:1.15);h.hp=(yor?.16:0)+(R()-.45)*.22;h.hgeri=!sec&&z<.12?1:0;h.cig=z>.72?1:0;if(z>.90)h.silk=g}
   let hy=h.hy,hp=h.hp,hge=h.hgeri;if(sec){hge=0;const kx=q.kisi&&q.kisi.K.visible;hy=(h.s>0?1:-1)*(kx?-.42:.34)+h.hy*.14;hp=(kx?.62:.1)+h.hp*.3;if(is){if(is.tip==='sev'){hp=.80;hy=(h.s>0?1:-1)*-.50}if(is.tip==='havuc'){hp=.55;hy=(h.s>0?1:-1)*-.80}if(is.tip==='tim'){hp=.40;hy=(h.s>0?1:-1)*.06}}}
   const e=q.sabit?1:1-Math.pow(.965,dt*60);h.yaw+=(hy-h.yaw)*e;h.pit+=(hp-h.pit)*e;h.geri+=(hge-h.geri)*e*.6;const y=h.yaw,p=h.pit,sk=h.silk&&g-h.silk<.9?Math.sin((g-h.silk)/.9*pi)*Math.sin((g-h.silk)*17)*.16:0,cg=(sec&&is&&is.tip==='havuc'&&it>1.5||h.cig)?.05+.05*Math.sin(g*8.5):0,ku=sec&&is?-.05:.10*Math.sin(g*.9+h.faz)+(R===0?0:0);
   h.o.a.poz({faz:.22,w:0,yur:.12,t:g+h.faz,guc:0,ter:0,hiz:0,yan:{boyun1:y*.22+sk*.3,boyun2:y*.30+sk*.4,boyun3:y*.24,kafa:y*.32+sk},ekle:{boyun1:-.02+p*-.45+yor*.10,boyun2:p*-.25,boyun3:p*-.15,kafa:p*.55-.05,cene:-cg*1.6,kulakL:ku,kulakR:-ku*.7}});
   const ol=h.o.a.olc;h.o.k.position.set(h.s*(YAN+GOV*ol+h.geri*.85),.13,h.z);h.o.k.updateMatrixWorld(true)}
  /* oyuncu */
  if(q.kisi){const y=q.kisi,K=y.K,bo=y.y.olc;let P9;if(S&&S.o){const s=S.s;P9={x:s*1.13,z:S.z-.60};K.visible=true;const kafa=q.V(...S.o.a.noktaTasi('kafa',[0,1.86,1.62])).applyMatrix4(S.o.a.kok.matrixWorld);
     if(y.at!==S.i){y.at=S.i;y.x=P9.x;y.z=P9.z;y.r=Math.atan2(kafa.x-P9.x,kafa.z-P9.z)*.55}y.r+=(Math.atan2(kafa.x-P9.x,kafa.z-P9.z)*.62-y.r)*yk;K.position.set(P9.x,K.userData.y,P9.z);K.rotation.y=y.r;K.updateMatrixWorld(true);
     const yer=v=>K.worldToLocal(q.V().copy(v)).toArray(),tip=is?is.tip:'dur',el=s>0?'L':'R',ob=s>0?'R':'L',ic=el==='R'?-1:1;const nok=(a,b)=>q.V(...S.o.a.noktaTasi(b,a)).applyMatrix4(S.o.a.kok.matrixWorld);let R1={};q.havuc.visible=q.firca.visible=false;
     const gir=is?ara(0,.7,it)*(1-ara(is.sure-.6,is.sure,it)):0;
     if(tip==='sev'||tip==='dur'){const u=tip==='sev'?.055*Math.sin(it*3.4):.012*Math.sin(g*1.1),h9=nok([-s*.0,1.985-u,1.575+u*.9],'kafa');/* alnı */const yn=nok([0,1.94-u,1.66+u*.9],'kafa');const e=yer(yn);e[2]-=.018;R1[el]={h:e,y:[ic*.9,-.8,-.2],av:[0,-.55,.85],bil:-.55}}
     if(tip==='havuc'){const ag=yer(nok([0,1.60,1.80],'kafa')),b=[ic*.22,1.12,.30],h=[0,1,2].map(i=>kar(b[i],ag[i]+(i===1?-.055:0),gir));R1[el]={h,y:[ic*.8,-1,-.3],av:[0,1,.2]};if(it<is.sure-1.25){q.havuc.visible=true;const a=q.V(...(y.I.avuc[el]||h)).applyMatrix4(K.matrixWorld);q.havuc.position.copy(a);q.havuc.position.y+=.035;q.havuc.rotation.set(0,y.r,pi/2*.85);const ye=ara(1.4,is.sure-1.3,it);q.havuc.scale.setScalar(1-.75*ye)}}
     if(tip==='tim'){const u=(it*.85)%1,v=u<.72?u/.72:1-(u-.72)/.28,h9=nok([-s*0+.0,0,0],'boyun2');const pz=kar(1.22,.80,v),py=kar(1.90,1.66,v),yo=nok([(s>0?-1:1)*-.0,py,pz],'boyun2'),si2=nok([(s>0?1:-1)*.10,py,pz],'boyun2'),e=yer(si2);e[2]-=.03;const b=[ic*.2,1.15,.28],h=[0,1,2].map(i=>kar(b[i],e[i],gir));R1[el]={h,y:[ic*.9,-.6,-.4],av:[0,-.35,1],bil:-.5};q.firca.visible=true;const a=q.V(...(y.I.avuc[el]||h)).applyMatrix4(K.matrixWorld);q.firca.position.copy(a);q.firca.rotation.set(pi/2,y.r,0)}
     /* havucu ve fırçayı parmaklarıyla tutar, severken eli açıktır */if(y.y.kavra){const t9=tip==='havuc'?.72:tip==='tim'?.55:.10;q.tut9=(q.tut9??.1)+(t9-(q.tut9??.1))*yk;y.y.kavra.value.set(el==='L'?q.tut9:.16,el==='R'?q.tut9:.16)}
     y.I.dur({t:g,o:.4,gov:[0,-.03-.05*gir],bas:[(s>0?1:-1)*.10+.05*Math.sin(g*.5),-.02],...R1});y.canli.gul.value+=((is?.9:.35)-y.canli.gul.value)*yk;y.canli.bak.value.set(0,.05)}
    else{K.visible=true;K.position.set(-.62,K.userData.y,-2.7);K.rotation.y=.16;K.updateMatrixWorld(true);y.at=null;q.havuc.visible=q.firca.visible=false;y.I.dur({t:g,o:.4,gov:[.06*Math.sin(g*.3),-.01],bas:[.22*Math.sin(g*.33),.01]});y.canli.gul.value=.45}
    const c=(g*.27)%1;y.canli.kap.value=c<.045?Math.sin(c/.045*pi):0}
  if(q.toz){q.toz.rotation.y=0;const p=q.toz.geometry.attributes.position;for(let i=0;i<p.count;i++){let v=p.getY(i)+dt*.018*Math.sin(g*.3+i*1.7);p.setY(i,v>3.4?.3:v<.2?3.2:v);p.setX(i,p.getX(i)+dt*.012*Math.cos(g*.2+i))}p.needsUpdate=true}
  q.ren.render(q.sc,q.cam);
  /* isim etiketleri */
  if(q.uc){const L=[];for(const h of q.atlar){if(!h.o||!h.o.k.visible){L.push([h.i,null]);continue}const v=q.V(...h.o.a.noktaTasi('kafa',[0,2.32,1.46])).applyMatrix4(h.o.a.kok.matrixWorld).project(q.cam);L.push([h.i,v.z<1&&Math.abs(v.x)<1.15?[(v.x+1)/2,(1-v.y)/2,q.cam.position.z-h.z]:null])}q.uc(L,S?S.i:-1)}
  if(is&&it>is.sure){q.is=null;const c=is.cb;is.cb=null;if(c)c()}}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected||q.kap.offsetParent===null)return;const y=q.kap.getBoundingClientRect();if(y.bottom<0||y.top>innerHeight)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Ahır',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* kap: kutu; L: at numaraları; N: bölme sayısı; sec: seçili at (-1 genel); uc: etiket geri çağrısı */
 async function ac(kap,L,N,sec,uc){
  if(A&&A.N===N){A.kap=kap;A.uc=uc;A.bk='';kap.prepend(A.cv);dizAt(A,L);A.sec=sec;return true}
  if(A)kapat();const no=++istek,pp=paket().catch(e=>(console.warn('Ahır dosyası',e),null)),ku=await HALKA.bekle(kap,()=>no===istek),P=await pp;if(!ku||!P||no!==istek||!kap.isConnected)return false;let q;const s=new Date().getHours();try{q=kur(kap,ku,P,N,AHIR.gece??(s<7||s>=18))}catch(e){console.warn('Ahır',e);return false}
  A=q;q.uc=uc;kap.prepend(q.cv);dizAt(q,L);q.sec=sec;boyut(q);kisiKur(q);dongu(q);return true}
 function kapat(){istek++;const q=A;A=null;if(!q)return;try{for(const h of q.atlar)if(h.o)h.o.a.at();if(q.kisi)q.kisi.y.at()}catch(e){}q.at=null;q.sira=null;HALKA.bosalt(q)}
 const SURE={sev:3.6,havuc:4.2,tim:4.6};
 return{ins:{yigin,kutu,cubuk,geo},ac,kapat,sec(i){if(A){A.sec=i;A.is=null}},diz(L){if(A)dizAt(A,L)},yap(tip,cb){const q=A;if(!q||q.sec<0||!q.kisi){if(cb)cb();return false}q.is={tip,cb,sure:SURE[tip]||3,t0:null};return true},acik:()=>!!A,sahne:()=>A,kare:t=>A&&kare(A,t),gece:null,SURE}})();
/* ===== AHIRIM SAYFASI (28.12.2026-4): ahırın 3B görüntüsü, atınla ilgilenme, güven =====
   Güven 0-100: seninle her gün bir kez ilgilenince artar. Yüksek güven atı koşudan önce sakin tutar. */
const AH={i:-2,no:0,yazi:0};
/* ===== HARAN SAYFASI (31.12.2026): Ahırım sekmesinde çiftliğin yukarıdan görünüşü =====
   AH.i=-2 harayı, -1 ahırın içini, 0 ve üstü seçili atı gösterir. Kademe yükselince yeni yapılar gözünün önünde yükselir. */
const CF={sehir:null,insa:0,yakin:''};
const CF_YAPI=[null,'Küçük tavla ve bir padok','Uzun tavla ve iki padok','Kuleli tavla, üç padok, yürüyüş makinesi ve saman deposu','Batı kanadı, at havuzu ve kendi idman pistin','Üç kanatlı avlu, saat kulesi, dört padok ve malikâne'];
/* kendi yürüyüş makinen ve havuzun: koşu sonrası programı yarı fiyatına */
const cfInd=t=>typeof G==='undefined'||!G||G.online?1:t==='m'?((G.barn||1)>=3?.5:1):t==='h'?((G.barn||1)>=4?.5:1):1;
const cfVar=()=>!(G.view3d===false||getGrade()<1||!window.THREE);
const cfAdi=()=>((G.kim&&G.kim.hara)||'').trim()||G.stable||'Haran';
function cfSehir(){const L=haralar().map(h=>h.s);if(CF.sehir===null||!L.includes(CF.sehir))CF.sehir=haraAna();return CF.sehir}
function cfVeri(){const s=cfSehir(),ana=s===haraAna(),b=CIFTLIK.bilgi();if(haralar().length>1&&typeof atYeri==='function'){b.atlar=b.atlar.filter(i=>atYeri(i)===s);if(!ana)b.anneler=[]}if(!ana){b.duz=2;b.baska=1;b.sehirNo=b.us?0:s}return b}
/* çiftliği sahne kutusunda açar */
function cfAc(kap,uc){AHIR.kapat();const no=AH.no,o=cfVeri();if(CF.insa){o.insa=1;CF.insa=0}if(CF.yakin){o.yakin=CF.yakin;CF.yakin=''}kap.classList.add('bekle');kap.classList.remove('duz');return CIFTLIK.ac(kap,o,uc).then(ok=>{if(no!==AH.no)return;kap.classList.remove('bekle');if(!ok&&kap.isConnected)kap.classList.add('duz')})}
/* sahnenin altındaki düğmeler: yakınlaş, uzaklaş; birden çok hara varsa şehirler */
function cfKip(){const L=haralar(),s=cfSehir();return(L.length>1?L.map(h=>'<button type="button" class="'+(h.s===s?'on':'')+'" onclick="CF.sehir='+h.s+';ahCiz(true)">'+escH(haraSehirAd(h.s))+'</button>').join(''):'')+'<button type="button" class="cfZ" aria-label="Yakınlaş" onclick="CIFTLIK.yak(.82)">+</button><button type="button" class="cfZ" aria-label="Uzaklaş" onclick="CIFTLIK.yak(1.22)">&minus;</button>'}
const haraSehirAd=s=>String((typeof SEHIR!=='undefined'&&SEHIR[s])||'');
function cfBilgi(){const s=cfSehir(),ana=s===haraAna(),l=ana?(G.barn||1):2,y=G.heykel,A=y?[]:[...G.owned,...(G.studs||[]).map(x=>x.h)].filter(i=>HEYKEL.uygun(i));
 return '<div class="card cfK"><h3>'+escH(cfAdi())+'</h3><p class="muted">'+escH(haraSehirAd(s))+(ana?'. Kademe '+l+'/5':', ikinci haran')+'.</p><p>'+CF_YAPI[l]+'.'+(ana&&l<5?' Sonraki kademede: '+CF_YAPI[l+1].charAt(0).toLocaleLowerCase('tr-TR')+CF_YAPI[l+1].slice(1)+'.':'')+(ana&&l>=3&&!G.online?' '+(l>=4?'Yürüyüş makinesi ve havuz kendinin':'Yürüyüş makinesi kendinin')+', koşu sonrası programlar yarı fiyatına.':'')+'</p>'
  +(ana&&!G.online?y?'<p>Avluda <b>'+escH(y.ad)+'</b> heykeli duruyor: '+escH(y.n)+', '+y.y+'.</p>':A.length?'<div class="ahD">'+A.slice(0,3).map(i=>'<button type="button" onclick="HEYKEL.sor('+i+')">'+escH(HORSES[i][0])+' heykelini diktir</button>').join('')+'</div>':'<p class="muted">İsimli bir koşu kazanan atının bronz heykeli avluya dikilebilir.</p>':'')+'</div>'+(ana?barnHtml():'')}
/* başka yerden haraya: kademe yükselince ve heykel dikilince */
function ahKusAc(ne){AH.i=-2;CF.sehir=haraAna();if(ne==='insa')CF.insa=1;else if(ne)CF.yakin=ne;showTab(1);const e=document.getElementById('ahSahne');if(e)e.scrollIntoView({block:'start',behavior:'smooth'})}
function guvenOf(i){const g=(G.guven||{})[i];if(g!==undefined)return g;const h=hashStr(HORSES[i][0]+"güven")>>>0;return 26+h%22+Math.min(15,ageOf(i)*2)}
const guvenAd=g=>g<35?"Çekingen":g<55?"Alışıyor":g<78?"Güveniyor":"Sana bağlı";
const ilgiGun=()=>G.year*1000+G.day;
function ilgiVar(i){return (G.ilgi||{})[i]===ilgiGun()}
/* günün ilk ilgisi güveni artırır; güven yükseldikçe artış küçülür */
function ilgilen(i,tip){if(ilgiVar(i))return 0;const g=guvenOf(i),a=Math.max(1,Math.round(({tim:7,havuc:6,sev:5}[tip]||5)*(1-g/118)));G.guven=G.guven||{};G.guven[i]=Math.min(100,g+a);G.ilgi=G.ilgi||{};G.ilgi[i]=ilgiGun();save();return a}
function ahSira(){return G.owned.filter(i=>!dunUzakta(i))}
function viewStable(){
 const L=ahSira();if(AH.i>=0&&!L.includes(AH.i))AH.i=-1;if(AH.i===-2&&!cfVar())AH.i=-1;
 return '<div class="vt ahr"><div class="vtListe" id="ahListe" role="listbox" aria-label="Atların"></div><div class="vtSag"><div class="vtSahne ahSahne" id="ahSahne"><div class="ahEt" id="ahEt"></div><p class="vtNot ahNot" id="ahNot" role="status" hidden></p><div class="vtKip" id="ahKip"></div></div><div id="ahBilgi"></div></div></div>'
  +(L.length?ahTablo(L):'')+tayKart()+KAN.kart()+studFarmHtml()}
function ahAc(){if(!document.getElementById('ahSahne'))return;ahCiz(true)}
function ahSec(i){AH.i=AH.i===i?-1:i;ahCiz()}
function ahKip(){const e=document.getElementById('ahKip');if(!e)return;const i=AH.i,k=!!AH.is;e.innerHTML=i===-2?cfKip():i<0?'':[['sev','Sev'],['havuc','Havuç ver'],['tim','Tımarla']].map(([a,b])=>'<button type="button" class="'+(AH.is===a?'on':'')+'" '+(k?'disabled ':'')+'onclick="ahYap(\''+a+'\')">'+b+'</button>').join('')+'<button type="button" '+(k?'disabled ':'')+'onclick="ahSec('+i+')">Ahıra dön</button>'}
function ahYaz(m,ms){const e=document.getElementById('ahNot');if(!e)return;clearTimeout(AH.yazi);e.innerHTML=m;e.hidden=false;AH.yazi=setTimeout(()=>{e.hidden=true},ms||3200)}
function ahYap(tip){const i=AH.i;if(i<0||AH.is)return;AH.is=tip;ahKip();const son=()=>{if(!AH.is)return;AH.is=null;const a=ilgilen(i,tip),g=Math.round(guvenOf(i));if(AH.i!==i||!document.getElementById('ahSahne'))return;ahYaz(a?'<b>Güven +'+a+'</b><span>'+HORSES[i][0]+': '+guvenAd(g).toLocaleLowerCase('tr-TR')+', '+g+'/100</span>':'<b>Bugünlük bu kadar yeter</b><span>Güven günde bir kez artar.</span>');ahKip();ahBilgi()};
 if(!AHIR.acik()||!AHIR.yap(tip,son)){son();return}setTimeout(son,(AHIR.SURE[tip]||4)*1000+2500);ahSes(tip)}
/* kişneme yok; burundan soluma ve havuç çıtırtısı */
function ahSes(tip){try{if(typeof MUTE!=='undefined'&&MUTE)return;const a=sfx.ctx??=sesYeni();a.resume?.();const n=a.sampleRate*1.2|0,b=a.createBuffer(1,n,a.sampleRate),d=b.getChannelData(0);let y=0;for(let i=0;i<n;i++){y=y*.72+(Math.random()*2-1)*.28;d[i]=y}
 const uf=(t,s,g,f)=>{const o=a.createBufferSource(),l=a.createBiquadFilter(),k=a.createGain();o.buffer=b;l.type='bandpass';l.frequency.value=f;l.Q.value=.7;k.gain.setValueAtTime(.0001,t);k.gain.exponentialRampToValueAtTime(g,t+s*.25);k.gain.exponentialRampToValueAtTime(.0001,t+s);o.connect(l);l.connect(k);k.connect(a.destination);o.start(t,Math.random()*.3,s+.05)},t0=a.currentTime;
 if(tip==='havuc'){for(let i=0;i<5;i++)uf(t0+1.75+i*.40+Math.random()*.05,.075,.20,2100+Math.random()*900);uf(t0+.7,.45,.07,520)}else if(tip==='tim')for(let i=0;i<4;i++)uf(t0+.6+i*.98,.62,.05,3400);else{uf(t0+.9,.55,.10,430);uf(t0+1.55,.40,.06,520)}}catch(e){}}
function ahListe(){const L=ahSira(),e=document.getElementById('ahListe');if(!e)return;e.innerHTML=(cfVar()?'<button type="button" role="option" aria-selected="'+(AH.i===-2)+'" class="'+(AH.i===-2?'on':'')+'" onclick="AH.i=-2;ahCiz()"><b>Haran</b><span>Yukarıdan, kademe '+(G.barn||1)+'/5</span></button>':'')+'<button type="button" role="option" aria-selected="'+(AH.i===-1)+'" class="'+(AH.i===-1?'on':'')+'" onclick="AH.i=-1;ahCiz()"><b>Ahırın tamamı</b><span>'+L.length+' at, '+barnCap()+' bölme</span></button>'+L.map(k=>{const s=G.inj[k]>0,c=horseState(k).cond;return '<button type="button" role="option" aria-selected="'+(k===AH.i)+'" class="'+(k===AH.i?'on':'')+'" onclick="AH.i='+k+';ahCiz()"><b>'+HORSES[k][0]+'</b><span class="'+(s?'kotu':c<70?'orta':'')+'">'+(s?'Sakat, '+G.inj[k]+' gün':'Kondisyon %'+c)+'</span></button>'}).join('')}
function ahCiz(ilk){
 const no=++AH.no,kap=document.getElementById('ahSahne');if(!kap)return;AH.is=null;ahListe();ahKip();ahBilgi();const n=document.getElementById('ahNot');if(n)n.hidden=true;
 const uc=(E,sec)=>{const e=document.getElementById('ahEt');if(!e)return;const W=kap.clientWidth,H=kap.clientHeight,Y=[];let k=0;for(const [i,p] of E){let b=e.children[k];if(!b){b=document.createElement('button');b.type='button';b.tabIndex=-1;e.append(b)}k++;if(b.dataset.i!==String(i)){b.dataset.i=i;b.onclick=()=>{AH.i=i;ahCiz()};b.innerHTML='<b>'+HORSES[i][0]+'</b><i></i>'}const c=horseState(i).cond,s=G.inj[i]>0,r=s?'kotu':c<55?'kotu':c<70?'orta':'iyi';if(b.className!==r)b.className=r;const kus=AH.i===-2,gor=p&&sec<0&&(kus?p[2]<190:p[2]<17&&p[2]>1.4);b.style.visibility=gor?'visible':'hidden';if(gor){const o=kus?Math.max(.70,Math.min(.92,1.02-p[2]/260)):Math.max(.62,Math.min(1,5.2/p[2])),w=b.offsetWidth*o,x=Math.max(4,Math.min(W-w-4,p[0]*W-w/2)),y=Math.max(4,p[1]*H-30*o);Y.push([p[2],b,x,y,w,b.offsetHeight*o,o])}}while(e.children.length>k)e.lastChild.remove();
  /* adlar üst üste binmesin: uzaktaki, yakındakinin altına kayar; yer kalmazsa görünmez */
  Y.sort((a,b)=>a[0]-b[0]);const kon=[];for(const L of Y){const [z,b,x,,w,h,o]=L;let y=L[3],c;for(let d=0;d<4&&(c=kon.find(r=>x<r[0]+r[2]&&r[0]<x+w&&y<r[1]+r[3]&&r[1]<y+h));d++)y=c[1]+c[3]+2;
   if(c||y+h>H-2){b.style.visibility='hidden';continue}kon.push([x,y,w,h]);b.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) scale('+o.toFixed(3)+')';b.style.zIndex=Math.round(100-z*4)}};
 const yok=()=>{if(no===AH.no&&kap.isConnected){kap.classList.add('duz');kap.classList.remove('bekle')}};
 if(AH.i===-2){cfAc(kap,uc);return}CIFTLIK.kapat();if(ilk||!AHIR.acik()){if(!AHIR.acik())kap.classList.add('bekle');AHIR.ac(kap,ahSira(),barnCap(),AH.i,uc).then(ok=>{if(kap.isConnected)kap.classList.remove('bekle');if(!ok)yok();else AHIR.sec(AH.i)})}
 else{AHIR.diz(ahSira());AHIR.sec(AH.i);const q=AHIR.sahne();if(q)q.uc=uc}}
/* seçili atın kartı ya da ahırın durumu */
function ahBilgi(){const e=document.getElementById('ahBilgi');if(!e)return;const i=AH.i;if(i===-2){e.innerHTML=cfBilgi();return}if(i<0){e.innerHTML=G.owned.length?barnHtml():'<div class="card"><h3>Ahırın boş</h3><p style="margin:8px 0 12px">Bölmeler hazır. Kasanda '+fmt(G.money)+' var.</p><button type="button" onclick="showTab(3)">At pazarına git</button></div>'+barnHtml();return}
 const h=HORSES[i],s=horseState(i),g=Math.round(guvenOf(i)),sp=srfPref(i),inj=G.inj[i]>0,kay=G.program.races.filter(r=>!r.done&&(G.entries[r.id]||[]).some(x=>x.h===i)),uy=inj||bugunKostu(i)?[]:G.program.races.filter(r=>!r.done&&eligible(i,r)&&qualifies(i,r)),tr=idmVar()?idmBugunSoz(i):{R:'Dinleniyor',K:'Hafif idman',S:'Ağır idman',M:'Orta idman'}[G.train[i]||'R']||'Dinleniyor';
 const cub=(ad,v,y,r)=>'<div class="ahO"><span>'+ad+'</span><b>'+y+'</b><div class="vtCubuk"><i class="'+r+'" style="width:'+Math.max(0,Math.min(100,v))+'%"></i></div></div>';
 e.innerHTML='<div class="card ahK"><h3>'+h[0]+'</h3><p class="muted">'+ageOf(i)+' yaşında '+(h[2]==='E'?'erkek':'dişi')+' '+(h[1]==='A'?'Arap':'İngiliz')+'. '+mesS(idealDist(i))+', '+(sp===0?'çim sever':sp===1?'kum sever':'her pistte koşar')+'. '+tr+'.</p><div class="ahOl">'+cub('Güç',hpOf(i),hpOf(i),'')+cub('Kondisyon',s.cond,'%'+s.cond,s.cond<55?'kotu':s.cond<70?'orta':'')+cub('Form',50+s.form*5,(s.form>0?'+':'')+s.form,s.form<0?'orta':'')+cub('Güven',g,guvenAd(g),g<35?'orta':'')+'</div><p>'
  +(inj?'<b class="rTxt">Sakat. '+G.inj[i]+' gün koşamaz.</b>':bugunKostu(i)?'Bugün koştu, dinleniyor.':dunBagli(i)?dunNerede(i).replace(/^./,c=>c.toLocaleUpperCase('tr-TR'))+'.':kay.length?'<b class="gTxt">Bugün kayıtlı: '+kay.map(r=>r.name).join(', ')+'</b>':uy.length?'Bugün girebileceği koşu: '+uy.map(r=>r.name).join(', ')+'.':'Bugün ona uygun koşu yok.')+' Kariyeri: '+s.st.runs+' koşu, '+s.st.w+' galibiyet, '+fmt(s.st.earn)+' kazanç.'+(ilgiVar(i)?'':' Bugün henüz ilgilenmedin.')+'</p>'+bakSatir(i)+nalAhir(i)+'<div class="ahD"><button type="button" onclick="showHorse('+i+')">Profil</button><button type="button" class="sec" onclick="showTab(2)">İdman</button><button type="button" class="sec" onclick="VT.i='+i+';showTab(16)">Veteriner</button>'+(G.online?'':'<button type="button" class="sec" onclick="satAc('+i+')">'+(satP(i)?'Satışta, '+fmt(satP(i)):'Sat')+'</button>')+'</div></div>'}
function ahTablo(L){const sr=L.map(i=>{const h=HORSES[i],s=horseState(i),inj=G.inj[i]>0,u=G.program.races.filter(r=>!r.done&&eligible(i,r)&&qualifies(i,r)),k=G.program.races.filter(r=>!r.done&&(G.entries[r.id]||[]).some(e=>e.h===i)),sp=srfPref(i),d=G.dev&&G.dev[i]||0,
  du=inj?'<span class="rTxt">Sakat, '+G.inj[i]+' gün koşamaz</span>':bugunKostu(i)?'<span class="muted">bugün koştu, dinleniyor</span>':k.length?'<span class="gTxt">Bugün kayıtlı: '+k.map(r=>r.name).join(', ')+'</span>':u.length?'<span class="gTxt">Bugün: '+u.map(r=>r.name).join(', ')+'</span>':'<span class="muted">bugün uygun koşu yok</span>';
  return '<tr><td>'+atYuz(i)+hLink(i)+(h[6]?'<br><span class="ahUn">'+h[6]+'</span>':'')+'<br><span class="muted">'+mesS(idealDist(i))+', '+(sp===0?'çim sever':sp===1?'kum sever':'her pist')+', '+styleName(i)+(gearOf(i).length?', '+gearOf(i).map(x=>GEAR[x].ad).join(', '):'')+'</span><span class="mobSat muted">'+(h[1]==='A'?'Arap':'İngiliz')+', '+(h[2]==='E'?'erkek':'dişi')+', '+ageOf(i)+' yaş, '+s.st.runs+' koşu '+s.st.w+' galibiyet, kazanç '+fmt(s.st.earn)+'</span><br>'+du+'</td><td>'+breedBadge(h[1])+'</td><td>'+h[2]+'</td><td>'+ageOf(i)+'</td><td>'+hpBar(hpOf(i))+(d>0?' <span class="gTxt">artıyor</span>':d<0?' <span class="rTxt">düşüyor</span>':'')+'</td><td>%'+s.cond+'</td><td>'+(s.form>=0?'+':'')+s.form+'</td><td>'+Math.round(guvenOf(i))+'</td><td>'+s.st.runs+' koşu, '+s.st.w+' birincilik, '+s.st.p+' tabela</td><td>'+fmt(s.st.earn)+'</td></tr>'}).join('');
 return '<div class="card"><h3>Atların</h3><table class="tAhir"><tr><th>At</th><th>Irk</th><th>C</th><th>Yaş</th><th>Güç</th><th>Kondisyon</th><th>Form</th><th>Güven</th><th>Kariyer</th><th>Kazanç</th></tr>'+sr+'</table><p class="muted" style="margin-top:8px">Her atın bakımı günde '+fmt(UPKEEP)+'. Kondisyon koşudan sonra düşer, dinlenen at her gün toparlar. Güven, atla ilgilendikçe artar.</p></div>'}
/* ===== DIŞ MEKÂN (28.12.2026-4): haranın avlusu, yol ve öteki açık hava sahnelerinin ortak parçaları =====
   Gök, dağ, çim ve ağaç resimleri koşudakilerle aynı dosyalardır (Poly Haven, CC0 ve kendi ürettiklerimiz). q: HALKA.temel sonucu, D: resimler */
const DISMEKAN=(()=>{
 const pi=Math.PI,TB={"ts2":{"no":1,"boy":4.557,"yar":2.937,"el":[0.1571,0.6283],"S":[2.9561,2.9561],"alt":[-0.0354,-0.0749]},"jak":{"no":2,"boy":19.469,"yar":13.076,"el":[0.1571,0.6283],"S":[13.221,13.221],"alt":[-0.3139,-2.0634]},"is1":{"no":3,"boy":5.027,"yar":2.795,"el":[0.1571,0.6283],"S":[2.6805,2.7471],"alt":[-0.0922,-0.3403]},"is2":{"no":4,"boy":3.407,"yar":3.329,"el":[0.1571,0.6283],"S":[3.3593,3.3593],"alt":[-0.083,-0.3973]},"sb":{"no":5,"boy":3.239,"yar":3.035,"el":[0.1571,0.6283],"S":[3.0071,3.0071],"alt":[-0.0774,-0.7423]},"sl":{"no":6,"boy":2.339,"yar":1.188,"el":[0.1571,0.6283],"S":[1.2016,1.2016],"alt":[-0.0156,-0.1431]},"fistik":{"no":7,"boy":9.754,"yar":5.433,"el":[0.1571,0.6283],"S":[5.3666,5.3666],"alt":[-0.0712,-0.1752]},"servi":{"no":8,"boy":14.63,"yar":1.297,"el":[0.1571,0.6283],"S":[7.3522,6.1498],"alt":[-0.1248,-0.2983]},"kavak":{"no":9,"boy":17.477,"yar":2.183,"el":[0.1571,0.6283],"S":[8.8042,7.4797],"alt":[-0.2032,-0.6622]},"palmiye":{"no":10,"boy":9.663,"yar":3.25,"el":[0.1571,0.6283],"S":[5.0037,4.6446],"alt":[-0.0861,-0.2198]},"simsir":{"no":11,"boy":1.351,"yar":1.079,"el":[0.1571,0.6283],"S":[1.0904,1.0904],"alt":[-0.0941,-0.4162]},"zakkum":{"no":12,"boy":2.106,"yar":1.567,"el":[0.1571,0.6283],"S":[1.5723,1.5723],"alt":[-0.1344,-0.6215]},"ladin":{"no":15,"boy":9.125,"yar":2.761,"el":[0.1571,0.6283],"S":[4.7055,4.4522],"alt":[-0.2894,-1.305]},"ts2k":{"no":41,"boy":4.417,"yar":2.817,"el":[0.1571,0.6283],"S":[2.8372,2.8372],"alt":[-0.0345,-0.0739]},"jakk":{"no":42,"boy":19.414,"yar":12.913,"el":[0.1571,0.6283],"S":[12.9966,12.9966],"alt":[-0.312,-1.9367]},"is1k":{"no":43,"boy":4.972,"yar":2.77,"el":[0.1571,0.6283],"S":[2.6524,2.7184],"alt":[-0.0919,-0.3234]}},ACIK={sb:1.75,sl:1.05,servi:1.45,kavak:.70,simsir:1.05,jak:1.15,ladin:1.15},YESIL={sb:.78,sl:.62,is2:.35,jak:.30,is1:.15},KISLIK={ts2:'ts2k',jak:'jakk',is1:'is1k'},BEK=new Map();
 const resim=ad=>{if(!BEK.has(ad))BEK.set(ad,new Promise((ok,ret)=>{const o=/^agac9|^dag-|[789]$/.test(ad)&&window.fotoAl?window.fotoAl(ad):null,i=o||new Image,b=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));if(i.complete&&i.naturalWidth)return b();i.addEventListener('load',b,{once:true});i.addEventListener('error',()=>{BEK.delete(ad);ret(new Error(ad))},{once:true});if(!o)i.src='./foto/'+ad+'.webp?v=1'}));return BEK.get(ad)};
 const topla=async L=>{const u=[...new Set(L)],r=await Promise.all(u.map(resim)),D={};u.forEach((a,i)=>D[a]=r[i]);return D};
 const doku=(q,D,ad,veri,tekrar=1)=>{const {T}=q,t=new T.Texture(D[ad]);t.colorSpace=veri?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=q.mobil?4:12;t.repeat.set(tekrar,tekrar);t.needsUpdate=true;return t};
 const GUR=`float h10(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gur10(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h10(i),h10(i+vec2(1.,0.)),f.x),mix(h10(i+vec2(0.,1.)),h10(i+vec2(1.,1.)),f.x),f.y);}
`;
 /* gök resmi dar açıda büyür: yumuşak (iki kere kübik) örnekleme + piksel altı bükülme, bulut kenarı bulanık ya da bloklu değil tel tel görünür. n: bükülme (resim pikseli) */
 const GOKNET=`vec3 gokOrn9(sampler2D t,vec2 u){vec2 z=vec2(textureSize(t,0)),p=u*z-.5,f=fract(p);p-=f;vec4 n=vec4(1.,2.,3.,4.)-f.xxxx,o=vec4(1.,2.,3.,4.)-f.yyyy,a=n*n*n,b=o*o*o;vec4 X=vec4(a.x,a.y-4.*a.x,a.z-4.*a.y+6.*a.x,0.),Y=vec4(b.x,b.y-4.*b.x,b.z-4.*b.y+6.*b.x,0.);X.w=6.-X.x-X.y-X.z;Y.w=6.-Y.x-Y.y-Y.z;X/=6.;Y/=6.;vec4 c=p.xxyy+vec2(-.5,1.5).xyxy,s=vec4(X.xz+X.yw,Y.xz+Y.yw),k=(c+vec4(X.yw,Y.yw)/s)/z.xxyy;float w=s.x/(s.x+s.y),v=s.z/(s.z+s.w);return mix(mix(textureLod(t,k.yw,0.).rgb,textureLod(t,k.xw,0.).rgb,w),mix(textureLod(t,k.yz,0.).rgb,textureLod(t,k.xz,0.).rgb,w),v);}
float gokH9(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float gokG9(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(gokH9(i),gokH9(i+vec2(1.,0.)),f.x),mix(gokH9(i+vec2(0.,1.)),gokH9(i+vec2(1.,1.)),f.x),f.y);}
vec3 gokNet9(sampler2D t,vec2 u,float g){vec2 z=vec2(textureSize(t,0)),q=u*z;mat2 d=mat2(.8,.6,-.6,.8);vec2 a=q*.42,b=d*q*.97+17.,c=d*d*q*2.1+41.;float n1=gokG9(a),n2=gokG9(b),n3=gokG9(c),m1=gokG9(a+91.),m2=gokG9(b+91.),m3=gokG9(c+91.);vec2 w=vec2(n1+.55*n2+.30*n3,m1+.55*m2+.30*m3)-.925;q+=w*g;vec3 r=gokOrn9(t,q/z);vec3 y=textureLod(t,(q+vec2(3.5,-3.5))/z,0.).rgb;float k=dot(abs(r-y),vec3(1.));return r*(1.+(n2*.5+n3*.5-.5)*min(.16,k*.9));}
`;
 function gokNet(m,g=2.4,ek=''){const e=m.onBeforeCompile;m.onBeforeCompile=s=>{if(e)e(s);s.fragmentShader=GOKNET+s.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb*=gokNet9(map,vMapUv,'+g.toFixed(2)+');')};m.customProgramCacheKey=()=>'goknet'+g+ek;m.needsUpdate=true;return m}
 /* gökteki güneşin resimdeki yeri: [u, yükseklik] */
 const GUNES={gok9:[.47,42],goka9:[.575,6],gokb9:[.47,48],gokt9:[.5,38],goky9:[.5,50],gokk9:[.5,40],gokg9:[.5,30]};
 function kubbeGeo(T,R){const g=new T.BufferGeometry,ps=[],uv=[],ix=[],A=64,E=[-6,0,1,2,3.5,5,7,10,14,19,25,32,40,50,62,76,90];E.forEach((e,j)=>{for(let i=0;i<=A;i++){const u=i/A,a=u*2*pi,c=Math.cos(e*pi/180)*R;ps.push(-Math.cos(a)*c,Math.sin(e*pi/180)*R,Math.sin(a)*c);uv.push(u,Math.max(.004,Math.min(.996,Math.pow(Math.max(0,e)/90,.62))));if(j&&i){const k=j*(A+1)+i,b=k-A-1;ix.push(b-1,b,k-1,b,k,k-1)}}});g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);return g}
 /* gök kubbesi ve yansıma ortamı; yon: ışığın geldiği yatay açı (atan2(x,z)) */
 function gok(q,D,ad,yon,o={}){const {T,sc,ren}=q,t=doku(q,D,ad);t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=false;t.minFilter=T.LinearFilter;const a=GUNES[ad][0]*2*pi,don=yon-Math.atan2(-Math.cos(a),Math.sin(a)),M=new T.Mesh(kubbeGeo(T,420),new T.MeshBasicMaterial({map:t,side:T.DoubleSide,depthWrite:false,fog:false,toneMapped:false}));if(ad!=='gokg9'&&getGrade()>0)gokNet(M.material,o.net);M.rotation.y=don;M.renderOrder=-9;M.frustumCulled=false;sc.add(M);
  const e=new T.Scene,k=new T.Mesh(kubbeGeo(T,60),new T.MeshBasicMaterial({map:t,side:T.DoubleSide,color:new T.Color(o.gokGuc??1.25,o.gokGuc??1.25,o.gokGuc??1.25),toneMapped:false}));k.rotation.y=don;e.add(k);const z=new T.Mesh(new T.CircleGeometry(60,32),new T.MeshBasicMaterial({color:new T.Color(o.zemin??0x5d5a44).multiplyScalar(o.zeminGuc??.9),toneMapped:false}));z.rotation.x=-pi/2;z.position.y=-.8;e.add(z);
  if(o.gunes!==0){const s=new T.Mesh(new T.SphereGeometry(3.2,12,10),new T.MeshBasicMaterial({color:new T.Color(1,.93,.80).multiplyScalar(o.gunes??60),toneMapped:false})),el=GUNES[ad][1]*pi/180;s.position.set(Math.sin(yon)*Math.cos(el)*50,Math.sin(el)*50,Math.cos(yon)*Math.cos(el)*50);e.add(s)}
  if(o.ufuk){const u=new T.Mesh(new T.CylinderGeometry(55,55,5,40,1,true),new T.MeshBasicMaterial({color:new T.Color(o.ufuk),side:T.DoubleSide,toneMapped:false}));u.position.y=1.2;e.add(u)}
  const p=new T.PMREMGenerator(ren);sc.environment=p.fromScene(e,0).texture;p.dispose();return M}
 const DAG={1:['dag-ankara',8,0xf2efe6,.10],2:['dag-izmir',8,0xe9ece6,.14],3:['dag-ova',6,0xb9c9dc,.42],4:['dag-bursa',13,0xe6ecf2,.12],5:['dag-ova',6,0xffffff,.22],6:['dag-elazig',13,0xf4efe8,.10],7:['dag-kartepe',15,0xf2f6ee,.05],8:['dag-antalya',15,0xeaeceb,.10],9:['dag-ova',6,0xf0e2d0,.34],0:['dag-ova',5,0xc4d0dc,.46]};
 AMR.P.forEach(p=>{const k=AMR_IKL[p.ey];DAG[p.i]=p.kod==='ARC'?['dag-antalya',13,0xeae4d8,.16]:k==='dag'?['dag-elazig',11,0xf2ece2,.12]:k==='col'?['dag-ankara',8,0xf6e2cc,.12]:k==='kb'?['dag-kartepe',11,0xeef4f0,.14]:k==='kal'?['dag-izmir',8,0xf0e8d8,.18]:['dag-ova',5,0xcfdadf,.42]});
 DAG[10]=['dag-ova',4,0xe6d8c2,.55];DAG[11]=['dag-ova',5,0xc4d4d6,.46];DAG[12]=['dag-ova',5,0xc6d2dc,.46];DAG[13]=['dag-bursa',9,0xdfe8f0,.30];
 function dag(q,D,sehir,pus,ek=0,parlak=1){const {T,sc}=q,[ad,ust,ton,pk]=DAG[sehir],t=doku(q,D,ad);t.wrapT=T.ClampToEdgeWrapping;const R=400,A=96,B=6,ps=[],uv=[],ix=[];for(let i=0;i<=A;i++){const a=i/A*2*pi;for(let j=0;j<=B+1;j++){const v=j?(j-1)/B:0,e=(j?-.6+(ust+.6)*v:-6)*pi/180;ps.push(Math.sin(a)*R,R*Math.tan(e),-Math.cos(a)*R);uv.push(i/A,Math.max(.004,Math.min(.996,v)));if(i&&j){const k=i*(B+2)+j,b=k-B-2;ix.push(b-1,b,k-1,b,k,k-1)}}}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);const m=new T.MeshBasicMaterial({map:t,color:new T.Color(ton).multiplyScalar(parlak),transparent:true,depthWrite:false,fog:false,toneMapped:false,side:T.DoubleSide});
  const kr9=typeof KAR==='undefined'?0:KAR.v;m.onBeforeCompile=s=>{s.uniforms.pus9={value:new T.Color(pus)};s.fragmentShader='uniform vec3 pus9;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>\n ${kr9?`{float l9=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34+.95*l9)*vec3(.95,.985,1.03),${(.74*kr9).toFixed(2)});}`:''}diffuseColor.rgb=mix(diffuseColor.rgb,pus9,min(1.,${(pk+ek).toFixed(3)}+(1.-smoothstep(0.,.22,vMapUv.y))*.30));`)};m.customProgramCacheKey=()=>'dis-dag'+(pk+ek).toFixed(3)+(kr9?'k'+kr9:'');const M=new T.Mesh(g,m);M.frustumCulled=false;M.renderOrder=-8;sc.add(M);return M}
 /* çim: iki ölçekli leke ile tekrar gizlenir */
 function cim(q,D,o={}){const {T,put}=q,m=q.std(o.renk??0xffffff,{map:doku(q,D,'cim9'),normalMap:doku(q,D,'cimn9',1),normalScale:new T.Vector2(o.nk??.9,o.nk??.9),roughness:.95});m.envMapIntensity=.55;m.onBeforeCompile=s=>{s.uniforms.kay9=m.userData.kay={value:0};s.vertexShader='uniform float kay9;varying vec2 vYr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec4 yr9=modelMatrix*vec4(position,1.);vYr=yr9.xz+vec2(kay9,0.);').replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vec2 u9=(y9.xz+vec2(kay9,0.))/2.6;vMapUv=u9;vNormalMapUv=u9;}');
   s.fragmentShader='varying vec2 vYr;\n'+GUR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float a=gur10(vYr*.17+3.),b=gur10(vYr*.63+9.),c=gur10(vYr*2.3);vec3 dt=diffuseColor.rgb*4.7;float ku=clamp(smoothstep(.42,.78,b*.6+c*.4)*${(o.kuru??.45).toFixed(2)}*1.1+${((o.kuru??.45)*.25).toFixed(3)},0.,1.);float dik9=abs(dot(normalize(vNormal),normalize(vViewPosition)));/* yatay bakınca otun uçları görünür, aradaki koyuluk azalır */
  diffuseColor.rgb=mix(vec3(1.),dt,mix(.40,.85,smoothstep(.16,.72,dik9)))*mix(1.10,1.,smoothstep(.10,.60,dik9))*mix(mix(vec3(.052,.098,.020),vec3(.085,.135,.030),a),vec3(.170,.150,.062),ku)*(.80+.34*b)*${(o.parlak??1).toFixed(2)};}`)};m.customProgramCacheKey=()=>'dis-cim2'+(o.kuru??.45)+(o.parlak??1);const M=put(new T.PlaneGeometry(o.w??160,o.h??160),m,o.x??0,o.y??0,o.z??0);M.rotation.x=-pi/2;M.receiveShadow=true;return M}
 /* uzun ot öbekleri: her öbek yelpaze gibi açılan ince yapraklar. yer(i,r) -> [x,z,boy] ya da null; döner: rüzgâr saati */
 function otlar(q,o){const {T,mobil}=q,r=q.rasgele(o.tohum||71),Y=o.Y||(mobil?5:9),g=new T.InstancedBufferGeometry,p=[],n9=[],u=[],ix=[];for(let i=0;i<Y;i++){const a=r()*2*pi,eg=.12+r()*.34,h=.62+r()*.38,w=.016+r()*.012,c=Math.cos(a),s=Math.sin(a),b=p.length/3,ox=(r()-.5)*.10,oz=(r()-.5)*.10;for(let j=0;j<=2;j++){const v=j/2,e=eg*v*v,W=w*(1-v*.86);p.push(ox+c*e-s*W,h*v*(1-.12*v),oz+s*e+c*W,ox+c*e+s*W,h*v*(1-.12*v),oz+s*e-c*W);n9.push(c*.35,.9,s*.35,c*.35,.9,s*.35);u.push(v,i/Y,v,i/Y)}for(let j=0;j<2;j++){const k=b+j*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n9,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);const K=[];for(let i=0;i<o.n;i++){const y=o.yer(i,r);if(y)K.push(y[0],y[1],y[2],r())}g.setAttribute('ot9',new T.InstancedBufferAttribute(new Float32Array(K),4));g.instanceCount=Math.round(K.length/4*(typeof KAR==='undefined'?1:1-.80*KAR.v));
  const Z=o.Z||{value:0},dp=o.dip||0,m=q.std(0xffffff,{side:T.DoubleSide,roughness:.85});m.envMapIntensity=.5;m.onBeforeCompile=s=>{s.uniforms.zam9=Z;s.vertexShader='attribute vec4 ot9;uniform float zam9;varying vec3 vOt;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;{float a=ot9.w*6.283,c=cos(a),s=sin(a);transformed.xz=mat2(c,s,-s,c)*transformed.xz;transformed*=vec3(.8+ot9.w*.5,1.,.8+ot9.w*.5)*ot9.z;float v=uv.x*uv.x;transformed.x+=v*ot9.z*(.10*sin(zam9*1.7+ot9.x*.9+ot9.y*.6)+.05*sin(zam9*3.9+ot9.x*2.3));transformed.xz+=ot9.xy;vOt=vec3(uv.x,ot9.w,uv.y);}`);
   s.fragmentShader='varying vec3 vOt;\n'+s.fragmentShader.replace('#include <color_fragment>',`{vec3 d=mix(vec3(${(.060+.062*dp).toFixed(3)},${(.105+.075*dp).toFixed(3)},${(.022+.020*dp).toFixed(3)}),vec3(.170,.250,.055),vOt.x),e=mix(vec3(.13,.115,.045),vec3(.34,.30,.13),vOt.x);float k=clamp(${(o.kuru||0).toFixed(2)}+step(.86,fract(vOt.y*7.3+vOt.z*3.1))*.55,0.,1.);diffuseColor.rgb=mix(d,e,k)*(.82+.40*fract(vOt.y*13.7))*${(o.parlak??1).toFixed(2)};}`)};m.customProgramCacheKey=()=>'dis-ot'+(o.kuru||0)+(o.parlak??1)+dp;const M=new T.Mesh(g,m);M.frustumCulled=false;M.receiveShadow=true;M.userData.karsiz=1;q.sc.add(M);return Z}
 /* yaprak ayrıntısı (yaprak9): resim büyüyünce siluet yaprak yaprak kesilir, yüzünde tek tek yapraklar belirir; uzakta kendiliğinden söner */
 const YAPRAK_BAS=`uniform sampler2D yT9;varying vec2 vMt9;vec3 yy9=vec3(.5);float yg9=0.;
void yap9(vec4 t,inout float k,inout vec3 z){vec2 g=fwidth(vMt9)*320.;float px=max(g.x,g.y),yp=smoothstep(-.004,.02,t.g-t.r*.92);yg9=(1.-smoothstep(8.,17.,px))*yp;if(yg9<.01){yg9=0.;return;}
 yy9=texture2D(yT9,vMt9*.625).rgb;k=mix(k,smoothstep(.14,.40,t.a*1.18+yy9.g*.66-.655),yg9);z*=mix(1.,(.24+1.52*yy9.r)*mix(.62,1.14,yy9.g),yg9);}
`;
 /* ağaç: sekiz yönden çizilmiş resim, ışığı oyunda hesaplanır. L: [x,z,boy,dönüş,ton,y] */
 const agacAd=(tur,kis)=>{if(kis&&KISLIK[tur])tur=KISLIK[tur];return tur};
 const agacDosya=(L,kis,mobil)=>L.flatMap(t=>{const n=TB[agacAd(t,kis)].no;return['agac9-'+n+(mobil?'m':''),'agac9-'+n+(mobil?'nm':'n'),...(mobil?[]:['yaprak9'])]});
 function agac(q,D,tur,L,o={}){if(o.guz&&!['ts2','jak','kavak'].includes(tur))o={...o,guz:false};const {T,sc,mobil}=q,ad=agacAd(tur,o.kis),cip=/k$/.test(ad),yap=!mobil&&!cip&&!!D.yaprak9,b=TB[ad],n=L.length,g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));g.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(n*4),e=new Float32Array(n*3);L.forEach((s,i)=>{a.set([s[0],s[5]??-.05,s[1],s[2]/b.boy],i*4);e.set([s[3]??0,s[4]??.5,0],i*3)});g.setAttribute('kok9',new T.InstancedBufferAttribute(a,4));g.setAttribute('ek9',new T.InstancedBufferAttribute(e,3));g.instanceCount=n;
  const dk=(k,v)=>{const t=doku(q,D,'agac9-'+b.no+k,v);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;return t},U={rT9:{value:dk(mobil?'m':'')},nT9:{value:dk(mobil?'nm':'n',1)},olc9:{value:new T.Vector4(b.S[0],b.S[1],b.alt[0],b.alt[1])},el9:{value:(b.el[0]+b.el[1])*.5},kay9:{value:0},sar9:{value:o.sar||0},...(yap?{yT9:{value:D.yT9||(D.yT9=doku(q,D,'yaprak9',1))}}:{})},yes=o.guz?.0:YESIL[ad]||0;
  const kose=gol=>`attribute vec4 kok9;attribute vec3 ek9;uniform vec4 olc9;uniform float el9,kay9,sar9;varying vec4 vU9;varying float vW9,vT9;varying vec3 vSag9,vUst9,vBak9;varying vec2 vMt9;
`,yer=gol=>`
 vec3 c9=kok9.xyz;if(sar9>0.){c9.x=mod(c9.x+kay9+sar9*.5,sar9)-sar9*.5;}float w9=kok9.w;vec3 bk9=${gol?'normalize(vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]))':'normalize(cameraPosition-(c9+vec3(0.,olc9.x*w9*.8,0.)))'};
 float st9=step(el9,asin(clamp(bk9.y,-1.,1.)));vec3 sag9=normalize(vec3(bk9.z,1e-5,-bk9.x)),ust9=cross(bk9,sag9);float S9=mix(olc9.x,olc9.y,st9)*w9,al9=mix(olc9.z,olc9.w,st9)*w9;vec3 P9=c9+sag9*position.x*S9+ust9*(position.y*2.*S9+al9);
 float f9=mod((atan(bk9.x,bk9.z)-ek9.x)*1.2732395+16.,8.),i9=floor(f9);vW9=f9-i9;vec2 q9=vec2(position.x*.5+.5,position.y)*.994+.003;vU9=vec4((i9+q9.x)*.125,(1.-st9)*.5+q9.y*.5,(mod(i9+1.,8.)+q9.x)*.125,0.);vT9=ek9.y;vSag9=sag9;vUst9=ust9;vBak9=bk9;vMt9=vec2(position.x*S9+kok9.x*.37,position.y*2.*S9+kok9.z*.21);vec4 mvPosition=viewMatrix*vec4(P9,1.);gl_Position=projectionMatrix*mvPosition;`;
  const ornek=`uniform sampler2D rT9;varying vec4 vU9;varying float vW9,vT9;varying vec3 vSag9,vUst9,vBak9;
vec4 al9(sampler2D t){float w=smoothstep(.28,.72,vW9);vec4 a=texture2D(t,vU9.xy${cip?',.9':''}),b=texture2D(t,vU9.zy${cip?',.9':''});float k=a.a*(1.-w)+b.a*w;return vec4((a.rgb*a.a*(1.-w)+b.rgb*b.a*w)/max(k,1e-3),k);}
${cip&&ad!=='kavak'?`float ust9k(sampler2D t,float d){float w=smoothstep(.28,.72,vW9);return texture2D(t,vU9.xy+vec2(0.,d),.9).a*(1.-w)+texture2D(t,vU9.zy+vec2(0.,d),.9).a*w;}
`:''}float kap9(float a){vec2 p=vU9.xy*vec2(3072.,768.);float l=max(0.,.5*log2(max(dot(dFdx(p),dFdx(p)),dot(dFdy(p),dFdy(p)))));return a*(1.+.24*l);}
`;
  const kr9=typeof KAR==='undefined'?0:KAR.v,m=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide});m.alphaToCoverage=true;m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=kose()+s.vertexShader.replace('#include <project_vertex>',yer(false)).replace('#include <defaultnormal_vertex>','vec3 transformedNormal=vec3(0.,0.,1.);');
   s.fragmentShader=ornek+(yap?YAPRAK_BAS:'')+'uniform sampler2D nT9;float ao9=1.,kv9=1.,sn9=0.;\n'+GUR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec4 t=al9(rT9);kv9=kap9(t.a);vec3 z=t.rgb;${kr9&&cip&&ad!=='kavak'?'{float d9=max(fwidth(vU9.y)*1.5,.0016);sn9=clamp((t.a*1.15-ust9k(rT9,d9))*2.1,0.,1.)*.75+clamp((t.a*1.15-ust9k(rT9,d9*2.4))*1.5,0.,1.)*.45;}':''}${cip?'kv9=smoothstep(.04,.50,kv9);':(yap?'yap9(t,kv9,z);':'')+'kv9=clamp((kv9-.5)/max(fwidth(kv9),.08)+.5,0.,1.);'}if(kv9<.02)discard;float l=dot(z,vec3(.3,.59,.11)),yp=smoothstep(-.004,.012,t.g-t.r*.92);
  ${o.guz?'vec3 gz=mix(vec3(1.55,.98,.20),mix(vec3(1.75,.62,.14),vec3(.95,1.02,.32),step(.62,vT9)),step(.34,vT9));z=mix(z,l*gz*1.55,yp*(.62+.38*gur10(vU9.xy*vec2(260.,65.))));':''}
  ${yes?`z=mix(z,l*mix(vec3(.62,1.30,.30),vec3(.92,1.28,.40),vT9),${yes.toFixed(2)});`:''}${ad==='kavak'&&!o.guz?'z=mix(z,vec3(l),.20)*vec3(1.,.97,1.04);':''}${/k$/.test(ad)?'z=(z*1.55+vec3(.030,.024,.018))*smoothstep(.0,.45,t.a);':''}z*=mix(vec3(.80,.86,.80),vec3(1.16,1.10,1.02),vT9)*${((ACIK[ad]||1)*(o.parlak??1)).toFixed(2)};diffuseColor.rgb=z;}`).replace('#include <normal_fragment_begin>',`float faceDirection=1.;float wn9=smoothstep(.28,.72,vW9);vec3 e9=mix(texture2D(nT9,vU9.xy).rgb,texture2D(nT9,vU9.zy).rgb,wn9);ao9=e9.b*e9.b;vec2 xy9=e9.xy*2.-1.;${yap?'xy9+=vec2(yy9.b-.5,fract(yy9.b*7.3)-.5)*1.1*yg9;':''}vec3 nd9=normalize(vSag9*xy9.x+vUst9*xy9.y+vBak9*sqrt(max(.05,1.-dot(xy9,xy9))));
 vec3 normal=normalize((viewMatrix*vec4(nd9,0.)).xyz);vec3 nonPerturbedNormal=normal;${kr9?`{vec2 k9=vU9.xy*vec2(150.,38.)+vT9*41.;float fw=max(fwidth(k9.x),fwidth(k9.y)),n9=gur10(k9)*.34+mix(.5,gur10(k9*3.1),1.-smoothstep(.12,.34,fw))*.30+mix(.5,gur10(k9*9.7),1.-smoothstep(.04,.11,fw))*.36;
  vec3 eb=mix(texture2D(nT9,vU9.xy,2.6).rgb,texture2D(nT9,vU9.zy,2.6).rgb,wn9);vec2 xb=eb.xy*2.-1.;float yb=normalize(vSag9*xb.x+vUst9*xb.y+vBak9*sqrt(max(.05,1.-dot(xb,xb)))).y;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.67,.75),smoothstep(${cip?'.02,.50':'.16,.58'},mix(nd9.y,yb,${cip?'.45':'.72'})*.90+(n9-.5)*.80)*${(.92*kr9).toFixed(2)}*${cip?'mix(.55,1.,smoothstep(.02,.40,ao9))':'mix(smoothstep(.10,.55,ao9),smoothstep(.10,.50,eb.b*eb.b),.7)'});${cip&&ad!=='kavak'?`{float s9=clamp(sn9*(.55+.9*n9),0.,1.)*${kr9.toFixed(2)};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.70,.77),s9);}`:''}}`:''}`).replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 #if NUM_DIR_LIGHTS>0
 {vec3 L=directionalLights[0].direction;float nl=dot(normal,L),sr=clamp((nl+.42)/1.42,0.,1.);sr*=sr;float ge=pow(max(dot(-normalize(vViewPosition),L),0.),3.);reflectedLight.directDiffuse=directionalLights[0].color*diffuseColor.rgb*.31831*(sr*mix(.16,1.12,ao9)+ge*(.30+.7*ao9)*${/^(servi|ladin)/.test(ad)?'.07':'.55'}*vec3(1.05,1.12,.45));}
 #endif
 reflectedLight.indirectDiffuse*=mix(.34,1.12,ao9)${ad==='servi'?'*1.9':''};
 #if NUM_DIR_LIGHTS>0
 reflectedLight.indirectDiffuse+=directionalLights[0].color*diffuseColor.rgb*.31831*vec3(.80,.94,1.08)*(.20+.12*nd9.y)*mix(.40,1.,ao9)${ad==='servi'?'*2.1':''}; /* gökten gelen ışık: gölgede kalan ağaç kararmaz */
 #endif`).replace('#include <fog_fragment>','#include <fog_fragment>\ngl_FragColor.a=kv9;')};m.customProgramCacheKey=()=>'dis-agac'+ad+(yap?'y':'')+(o.guz?'g':'')+(o.parlak??1)+(kr9?'k'+kr9:'');
  const M=new T.Mesh(g,m);M.frustumCulled=false;M.userData.kay=U.kay9;if(o.golge){const d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});d.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader=kose()+s.vertexShader.replace('#include <project_vertex>',yer(true));s.fragmentShader=ornek+s.fragmentShader.replace('#include <map_fragment>','{if(kap9(al9(rT9).a)<.45)discard;}')};d.customProgramCacheKey=()=>'dis-agacg';M.castShadow=true;M.customDepthMaterial=d}
  /* yere düşen gölge: ağacın güneşten görünen kendi resmi yere yatırılır, gövdenin dibinde yumuşak koyuluk kalır (gölge haritası uzaktaki ağaca yetişmez) */
  else{const G9={value:new T.Vector3(.45,.72,.5)},gm=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:{rT9:U.rT9,olc9:U.olc9,kay9:U.kay9,sar9:U.sar9,gn9:G9,gr9:{value:b.yar},gk9:{value:(o.parlak??1)>1.02?.56:.22}},
   vertexShader:`attribute vec4 kok9;attribute vec3 ek9;uniform vec4 olc9;uniform float kay9,sar9,gr9;uniform vec3 gn9;varying vec4 vU9;varying float vW9,vF9;varying vec2 vG9;
void main(){vec3 c9=kok9.xyz;if(sar9>0.){c9.x=mod(c9.x+kay9+sar9*.5,sar9)-sar9*.5;}vec2 h9=normalize(gn9.xz+1e-4);float w9=kok9.w,co9=min(length(gn9.xz)/max(gn9.y,.05),2.4),S9=olc9.x*w9,on9=clamp(gr9/olc9.x*.56,.04,.60),y9=position.y*(1.+on9)-on9,u9=position.x*S9,v9=y9<0.?y9*2.*S9:max(0.,y9*2.*S9+olc9.z*w9)*co9;
 float f9=mod((atan(h9.x,h9.y)-ek9.x)*1.2732395+16.,8.),i9=floor(f9);vW9=f9-i9;vec2 q9=vec2(position.x*.47+.5,y9);vU9=vec4((i9+q9.x)*.125,.5+max(q9.y,0.)*.495,(mod(i9+1.,8.)+q9.x)*.125,y9);vG9=vec2(u9,v9)/max(gr9*w9,.1);
 vec4 P9=modelMatrix*vec4(c9.x+h9.y*u9-h9.x*v9,c9.y+.070,c9.z-h9.x*u9-h9.y*v9,1.);vF9=1.-smoothstep(48.,115.,distance(cameraPosition,P9.xyz));gl_Position=projectionMatrix*viewMatrix*P9;}`,
   fragmentShader:`uniform sampler2D rT9;uniform float gk9;varying vec4 vU9;varying float vW9,vF9;varying vec2 vG9;
void main(){float y=vU9.w,a=0.,lo=${mobil?'1.1+2.1':'2.0+2.5'}*max(y,0.),w=smoothstep(.28,.72,vW9);a=texture2D(rT9,vU9.xy,lo).a*(1.-w)+texture2D(rT9,vU9.zy,lo).a*w;a=smoothstep(.05,.62,a)*(1.-.30*max(y,0.))*smoothstep(-.002,.02,y);float d=exp(-dot(vG9,vG9)*4.2)*.85;a=(1.-(1.-a)*(1.-d))*gk9*vF9;if(a<.004)discard;gl_FragColor=vec4(.012,.022,.034,a);}`}),G=new T.Mesh(g,gm);G.frustumCulled=false;G.renderOrder=-3;let is9=null;G.onBeforeRender=(r9,s9)=>{if(!is9||!is9.parent){is9=null;s9.traverse(x=>{if(!is9&&x.isDirectionalLight&&(x.castShadow||x.intensity>1.4))is9=x})}if(is9)G9.value.copy(is9.position).sub(is9.target.position).normalize()};M.add(G)}
  (o.kap||sc).add(M);return M}
 return{gokNet,GOKNET,otlar,resim,topla,doku,gok,dag,cim,agac,agacDosya,DAG,GUNES,GUR,YAPRAK_BAS}})();
/* ===== YAN SAHNELERDE YAĞIŞ (1.1.2027): yağmurlu günde koşu dışındaki açık hava sahnelerine de yağmur yağar, yere damla sıçrar, at ıslanır; karlı günde kar taneleri düşer.
   Taneler kameranın çevresindeki kutuda dolanır, hesabı ekran kartı yapar; çizilirken kendi saatini okur, sahnelerin döngüsüne karışmaz. ===== */
/* karın gücü (0-1): dış mekân parçaları (ağaç, ot, dağ) kurulurken buna bakar */
const KAR={v:0},karS9=s=>(s=s??0,amrMi()&&s<AMR_T0?haraAna():s),gokYag9=s=>karli(G.day,karS9(s))?'gokk9':'goky9'; /* Amerika'daki harada bazı sahneler şehri 0 verir: kar yine haranın gerçek yerinden sorulur */
const YAGIS=(()=>{
 const tur=s=>weatherOf(G.day)!==2?'':karli(G.day,karS9(s))?'kar':'yagmur';
 /* o: {sehir, kutu:[en,boy,derinlik], adet, yer: sıçramanın yüksekliği (yoksa sıçrama yok), alan:[x0,x1,z0,z1]} */
 function kur(q,o={}){const t=tur(o.sehir??(q.o&&(q.o.sehir??q.o.sehirNo)));if(!t)return null;const {T,sc,mobil}=q,kar=t==='kar',cz=!kar,K=o.kutu||[20,9,18],n=Math.round((o.adet||(kar?1500:1300))*(mobil?.5:1)),r=(s=>()=>(s=s*16807%2147483647)/2147483647)(4177);
  const ka=cz?2:1,a=new Float32Array(n*ka*4),u=new Float32Array(n*ka);for(let i=0;i<n*ka;i++){if(cz&&i%2){a.copyWithin(i*4,i*4-4,i*4);u[i]=1}else for(let k=0;k<4;k++)a[i*4+k]=r()}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*ka*3),3));g.setAttribute('tohum',new T.BufferAttribute(a,4));g.setAttribute('uc',new T.BufferAttribute(u,1));
  const U={uT:{value:0},uPix:{value:600},uMer:{value:new T.Vector3},uKutu:{value:new T.Vector3(...K)},uHiz:{value:kar?new T.Vector3(.7,-1.15,.3):new T.Vector3(1.5,-10.5,.7)},uGuc:{value:o.guc??(kar?.9:.30)},uRenk:{value:kar?new T.Vector3(.96,.975,1):new T.Vector3(.84,.89,.94)}};
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,uniforms:U,vertexShader:`attribute vec4 tohum;attribute float uc;uniform float uT,uPix;uniform vec3 uKutu,uMer,uHiz;varying vec2 vF;varying float vY;
void main(){vec3 h=uHiz*(.78+.5*tohum.w),p=tohum.xyz*uKutu+h*uT;${kar?'p.xz+=.28*vec2(sin(uT*1.3+tohum.w*40.),cos(uT*1.1+tohum.w*55.));':''}p=mod(p-uMer+uKutu*.5,uKutu)+uMer-uKutu*.5;vY=p.y;${cz?'p-=normalize(h)*uc*.34*(.7+.6*tohum.w);':''}
 vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;vF=vec2(smoothstep(.5,1.8,-mv.z),uc);${kar?'gl_PointSize=clamp(.042*uPix/max(.6,-mv.z)*(.55+.9*tohum.w),1.3,uPix*.02);':''}}`,
   fragmentShader:`precision highp float;varying vec2 vF;varying float vY;uniform float uGuc;uniform vec3 uRenk;void main(){if(vY<${(o.yer??0).toFixed(2)})discard;${kar?'float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uRenk,uGuc*vF.x*(1.-smoothstep(.25,1.,r)));':'gl_FragColor=vec4(uRenk,uGuc*vF.x*(1.-vF.y*.85));'}}`});
  const M=cz?new T.LineSegments(g,m):new T.Points(g,m);M.frustumCulled=false;M.renderOrder=6;
  M.onBeforeRender=(re,_,c)=>{U.uT.value=performance.now()/1000%600;U.uPix.value=re.domElement.height;const e=c.matrixWorld.elements;if(o.mer)U.uMer.value.set(...o.mer);else U.uMer.value.set(e[12]-e[8]*K[2]*.38,Math.max(K[1]/2+(o.yer??0),e[13]-K[1]*.22),e[14]-e[10]*K[2]*.38)};sc.add(M);let H9=null;
  /* ıslak taşta damla sıçraması: her halka her turda başka yerde açılıp söner */
  if(cz&&o.alan){const ns=mobil?110:340,[x0,x1,z0,z1]=o.alan,gh=new T.InstancedBufferGeometry,p=new T.PlaneGeometry(2,2);p.rotateX(-Math.PI/2);gh.index=p.index;gh.setAttribute('position',p.attributes.position);gh.setAttribute('uv',p.attributes.uv);gh.instanceCount=ns;const s=new Float32Array(ns);for(let i=0;i<ns;i++)s[i]=r()*97;gh.setAttribute('sd',new T.InstancedBufferAttribute(s,1));
   const mh=new T.ShaderMaterial({transparent:true,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,uniforms:{uT:U.uT,uA:{value:new T.Vector4(x0,x1,z0,z1)}},vertexShader:`attribute float sd;uniform float uT;uniform vec4 uA;varying vec2 vU;varying float vO;
float h1(float x){return fract(sin(x*127.1)*43758.5453);}void main(){float w=uT*(1.7+h1(sd)*.9)+sd,k=floor(w);vO=fract(w);vU=uv*2.-1.;float b=(.018+.085*sqrt(vO))*(.7+.6*h1(k+sd*3.1));gl_Position=projectionMatrix*viewMatrix*vec4(mix(uA.x,uA.y,h1(k*1.37+sd)),${((o.yer??0)+.006).toFixed(3)},mix(uA.z,uA.w,h1(k*2.11+sd*1.7)),1.)+projectionMatrix*viewMatrix*vec4(position.x*b,0.,position.z*b,0.);}`,
    fragmentShader:`precision highp float;varying vec2 vU;varying float vO;void main(){float r=length(vU),a=smoothstep(.52,.80,r)*(1.-smoothstep(.86,1.,r))+.5*(1.-smoothstep(.0,.30,r))*step(vO,.22);a*=(1.-vO)*(1.-vO)*.48;if(a<.01)discard;gl_FragColor=vec4(.86,.90,.94,a);}`});
   const H=new T.Mesh(gh,mh);H.frustumCulled=false;H.renderOrder=3;sc.add(H);H9=H}
  if(cz&&q.islat&&!o.mer)q.islat(o.islak??.46);return{tur:t,M,H:H9}}
 /* ---- kar örtüsü: yukarı bakan her yüzey (çatı, çit, yol, çayır, dal) beyazlanır; altı kapalı yerler ve atla insanlar olduğu gibi kalır ----
    bugün yağıyorsa tam örtü, dün yağdıysa yer yer erimiş. Sahne kurulurken önce sar(şehir), en sonda ort(q) çağrılır. */
 const ortu=s=>{s=karS9(s);return karli(G.day,s)?1:G.day>1&&karli(G.day-1,s)&&weatherOf(G.day)<2?.60:0};
 const sar=s=>KAR.v=ortu(s);
 const KGL=`varying vec3 vKar9;uniform float uKarG,uKarK;uniform vec4 uKarB[3];uniform float uKarY[3];
float kh9(vec2 p){p=fract(p*vec2(234.34,435.35));p+=dot(p,p+34.23);return fract(p.x*p.y);}
float kn9(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(kh9(i),kh9(i+vec2(1.,0.)),f.x),mix(kh9(i+vec2(0.,1.)),kh9(i+vec2(1.,1.)),f.x),f.y);}
`;
 function karla(M,T,U,az){const once=M.onBeforeCompile,ank=Object.prototype.hasOwnProperty.call(M,'customProgramCacheKey')?M.customProgramCacheKey:()=>once.toString(),std=!!M.isMeshStandardMaterial;
  M.onBeforeCompile=function(s,r){once.call(this,s,r);if(!s.vertexShader.includes('#include <project_vertex>')||!s.fragmentShader.includes('#include <normal_fragment_maps>'))return;Object.assign(s.uniforms,U);s.uniforms.uKarK=M.userData.karKay||{value:0};
   s.vertexShader='varying vec3 vKar9;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{vec4 k9=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n k9=instanceMatrix*k9;\n#endif\n vKar9=(modelMatrix*k9).xyz;}');
   s.fragmentShader=KGL+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 yk9=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;vec2 kp=vKar9.xz-vec2(uKarK,0.);float up=dot(normal,yk9),bg=kn9(kp*.11+5.),n=kn9(kp*.33)*.36+kn9(kp*1.3+7.)*.34+kn9(kp*5.1+3.)*.30;
  float kr=smoothstep(.28,.60,up*.80+(n-.5)*.98+(uKarG-1.)*.60-${(az||0).toFixed(2)})*min(1.,uKarG*1.35);for(int i=0;i<3;i++)if(vKar9.y<uKarY[i])kr*=1.-smoothstep(-.55,.25,min(min(vKar9.x-uKarB[i].x,uKarB[i].y-vKar9.x),min(vKar9.z-uKarB[i].z,uKarB[i].w-vKar9.z))+(n-.5)*1.1);
  float ince=kn9(kp*23.)*.5+kn9(kp*61.)*.5;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.475,.535,.635),vec3(.655,.695,.755),clamp(.20+.55*bg+.55*(n-.5)+.45*kr,0.,1.))*(.93+.12*ince),kr);${std?'roughnessFactor=mix(roughnessFactor,.90,kr);':''}{float e0=.35,hx=kn9((kp+vec2(e0,0.))*.55)-kn9((kp-vec2(e0,0.))*.55),hz=kn9((kp+vec2(0.,e0))*.55)-kn9((kp-vec2(0.,e0))*.55);vec3 ks=normalize((viewMatrix*vec4(-hx*.9,1.,-hz*.9,0.)).xyz);normal=normalize(mix(normal,ks,kr*.62));}}`)};
  M.customProgramCacheKey=()=>ank.call(M)+'|kar'+(az||0);M.needsUpdate=true}
 /* o: {muaf:[kar tutmayan gruplar], kapali:[[x0,x1,z0,z1,üst]], az:[[malzeme, azaltma]]} */
 function ort(q,o={}){if(!KAR.v)return;const {T,sc}=q,gor=new Set,atla=new Set,kp=(o.kapali||[]).slice(0,3),U={uKarG:{value:KAR.v},uKarB:{value:[0,1,2].map(i=>new T.Vector4(...(kp[i]||[1,-1,1,-1])))},uKarY:{value:[0,1,2].map(i=>kp[i]?kp[i][4]:-99)}},az=new Map(o.az||[]);
  for(const g of o.muaf||[])g&&g.traverse&&g.traverse(x=>atla.add(x));
  sc.traverse(m=>{if(!m.isMesh||m.isSkinnedMesh||atla.has(m)||m.userData.karsiz)return;for(const M of Array.isArray(m.material)?m.material:[m.material]){if(!M||gor.has(M)||M.alphaToCoverage||!(M.isMeshStandardMaterial||M.isMeshLambertMaterial)||M.transparent&&M.opacity<.95)continue;gor.add(M);karla(M,T,U,az.get(M)??M.userData.karAz??(/ahir-zemin|kum9/.test(M.map&&M.map.image&&M.map.image.src||'')?.26:0))}});q.ren.toneMappingExposure*=1-.10*KAR.v;
  sc.add(new T.HemisphereLight(0xdfe8f4,0xc4cfdc,.30*KAR.v))}
 /* kapalı sahnenin dışarıda kalan parçaları: yalnız verilen malzemeler */
 const malz=(q,L,az)=>{if(KAR.v)for(const M of L)karla(M,q.T,{uKarG:{value:KAR.v},uKarB:{value:[0,1,2].map(()=>new q.T.Vector4(1,-1,1,-1))},uKarY:{value:[-99,-99,-99]}},az)};
 return{tur,kur,ortu,sar,ort,malz}})();
/* ===== NAKLİYE: haranın avlusunda at kamyonu, atın rampadan yüklenişi ve yol (28.12.2026-4) =====
   Kamyon kendi modelimizdir (gorsel3/kamyon): ekürinin renginde boyanır, yanına haranın adı yazılır. Seyis atı rampadan çıkarır, kapaklar kapanır, kamyon yola çıkar.
   Kamyonun önü -x, sol yanı +z (kameraya bakan yan); birim metre. ===== */
const NAKIL=(()=>{
 let A=null,istek=0;const pak={};const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,DM=DISMEKAN,{yigin,kutu,cubuk,geo}=AHIR.ins;
 const HIZ=1.32,ADIM=1.86,GEN0=.33;
 function paket(k){return pak[k]||(pak[k]=(async()=>{if(!(window.KAMYON9&&window.KAMYON9[k]))await new Promise((ok,ret)=>{const s=document.createElement('script');s.src='./kamyon-'+k+'.js?v=1';s.onload=ok;s.onerror=()=>ret(new Error('kamyon-'+k));document.head.append(s)});const e=await safkanAc(window.KAMYON9[k]);delete window.KAMYON9[k];return e})().catch(e=>{delete pak[k];throw e}))}
 const hava=s=>{const y=weatherOf(G.day)>0,m=mevsimOf(G.day);return{yag:y,kis:m===0,guz:m===3,gok:y?gokYag9(s):m===0?'gokb9':'gok9'}};
 const AGAC=['jak','fistik','servi','kavak','ts2','simsir'];
 /* --- kamyon --- */
 const EKK=`attribute vec4 aRen,aEk;varying vec4 vRen,vEk;\n`,EKP=`varying vec4 vRen,vEk;uniform vec4 uIs;uniform float uDon;\n`;
 function kaplama(q,V){const {T}=q,L=q.L9,W=2048,H=Math.round(W*(V.A.Y1-V.A.Y0)/(V.A.X1-V.A.X0));
  return q.tex(W,H,(c,w,h)=>{const S=w/(V.A.X1-V.A.X0),X=x=>(x-V.A.X0)*S,Y=y=>(V.A.Y1-y)*S,A9=V.A,cz=(f,r,g)=>{c.beginPath();f();c.strokeStyle=r;c.lineWidth=g;c.stroke()};
   c.fillStyle=L.a;c.fillRect(0,0,w,h);
   /* geniş kuşak: önden arkaya yükselen iki şerit */
   const kz=A9.KS1,bant=(d,k,r)=>{c.beginPath();c.moveTo(X(A9.X0),Y(1.30+d));c.bezierCurveTo(X(-1.4),Y(1.30+d),X(-.2),Y(1.21+d),X(kz-2.1),Y(1.27+d));c.bezierCurveTo(X(kz-1.15+d*.3),Y(1.36+d),X(kz-.72+d*.2),Y(2.0+d*1.2),X(kz-.36-d*.4),Y(A9.UST+.35));c.lineTo(X(kz-.36-d*.4+k*1.05),Y(A9.UST+.35));c.bezierCurveTo(X(kz-.46+k*.72),Y(1.72+d-k*.5),X(kz-.95+k*.35),Y(1.24+d-k),X(kz-2.1),Y(1.13+d-k*.62));c.bezierCurveTo(X(-.2),Y(1.10+d-k*.55),X(-1.4),Y(1.28+d-k*.55),X(A9.X0),Y(1.30+d-k*.5));c.closePath();c.fillStyle=r;c.fill()};
   bant(0,.44,L.b);bant(.085,.055,L.b);bant(-.37,.04,L.b);
   /* alt etek */
   c.fillStyle=L.k;c.fillRect(0,Y(.94),w,h);
   /* haranın adı */
   const ad=L.ad.toLocaleUpperCase('tr-TR'),x0=-1.02,x1=A9.KS1-1.12;let s=.66*S;do{s*=.96;c.font='700 '+s+'px "ATM Dar",Arial'}while(c.measureText(ad).width>(x1-x0-.80)*S&&s>40);const tw=c.measureText(ad).width,bw=.80*S,tx=X(x0)+Math.max(0,((x1-x0)*S-tw-bw)/2),ty=Y(1.86);
   const at=document.querySelector('.anaLogo path');if(at){const p=new Path2D(at.getAttribute('d')),k=.72*S/697;c.save();c.translate(tx-.02*S,ty+.20*S);c.scale(k,k);c.translate(-227,433);c.fillStyle=L.y;c.fill(p);c.restore()}
   c.font='700 '+s+'px "ATM Dar",Arial';c.textBaseline='alphabetic';c.textAlign='left';c.lineJoin='round';c.strokeStyle=L.a;c.lineWidth=.045*S;c.fillStyle=L.y;c.fillText(ad,tx+bw,ty+s*.33);c.font='600 '+.135*S+'px "ATM Dar",Arial';c.letterSpacing=.036*S+'px';c.fillStyle=L.y;c.fillText('SAFKAN YARIŞ ATI NAKLİYESİ',tx+bw,ty+s*.33+.205*S);c.letterSpacing='0px';
   /* panel ekleri, yan kapı, dolap kapakları */
   const cg=(f)=>{cz(f,'rgba(255,255,255,.22)',.012*S);c.save();c.translate(-.004*S,-.004*S);cz(f,'rgba(0,0,0,.62)',.0085*S);c.restore()};
   for(let x=-1.0;x<A9.KS1-.6;x+=1.24)cz(()=>{c.moveTo(X(x),Y(A9.UST-.14));c.lineTo(X(x),Y(.96))},'rgba(0,0,0,.13)',.006*S);
   cg(()=>c.roundRect(X(-1.90),Y(2.52),.68*S,1.54*S,.05*S));
   const D9=A9.ARK.length>1?[[-1.98,-.72],[-.62,.98],[3.72,4.52]]:[[-1.98,-.72],[-.62,1.00],[2.24,3.32]];for(const [a,b] of D9)cg(()=>c.roundRect(X(a),Y(.905),(b-a)*S,.375*S,.03*S));
   /* yolun tozu */
   const g=c.createLinearGradient(0,Y(.42),0,Y(1.15));g.addColorStop(0,'rgba(96,84,66,.30)');g.addColorStop(1,'rgba(96,84,66,0)');c.fillStyle=g;c.fillRect(0,0,w,h)})}
 function malzemeler(q,V,P){
  const {T,mobil}=q,L=q.L9,U=q.isU={value:new T.Vector4(.25,.15,.2,1)},DO=q.donU={value:0},ek=(m,f)=>{m.onBeforeCompile=s=>{s.uniforms.uIs=U;s.uniforms.uDon=DO;s.vertexShader=EKK+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRen=aRen;vEk=aEk;');s.fragmentShader=EKP+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse*=vEk.x;reflectedLight.indirectSpecular*=mix(vEk.x,1.,.25)*vEk.x;');f&&f(s)};return m},Boya=mobil?T.MeshStandardMaterial:T.MeshPhysicalMaterial,vernik=mobil?{}:{clearcoat:1,clearcoatRoughness:.05};
  const boya=ek(new Boya({map:kaplama(q,V),roughness:mobil?.34:.46,metalness:0,...vernik}));boya.customProgramCacheKey=()=>'nk-boya';
  const detay=ek(new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:1}),s=>{s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','vec3 rn9=pow(vRen.rgb,vec3(2.2));rn9=mix(rn9,vec3(.34,.345,.35),uDon*vEk.w);diffuseColor.rgb*=rn9;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vRen.a;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vEk.y;').replace('#include <emissivemap_fragment>',`{float c=floor(vEk.z*255.+.5);float g=c<.5?0.:c<1.5?uIs.x*9.:c<2.5?uIs.y*2.2:c<3.5?uIs.z*2.4:c<4.5?0.:c<5.5?uIs.w*2.2:uIs.x*3.2;totalEmissiveRadiance+=rn9*g;}`)});detay.customProgramCacheKey=()=>'nk-detay';
  const cam=ek(new T.MeshStandardMaterial({color:0x59646c,roughness:.03,metalness:1}));cam.envMapIntensity=1.1;cam.customProgramCacheKey=()=>'nk-cam';
  const kt=new T.Texture(P.D[V.A.kab]),km=new T.Texture(P.D[V.A.kab+'-m']);kt.colorSpace=T.SRGBColorSpace;for(const t of [kt,km]){t.anisotropy=mobil?4:12;t.needsUpdate=true}
  const kabin=ek(new Boya({map:kt,roughness:1,metalness:0,...vernik}),s=>{s.uniforms.tMas={value:km};s.uniforms.uBoya={value:new T.Color(L.a)};s.fragmentShader='uniform sampler2D tMas;uniform vec3 uBoya;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n vec3 ma9=texture2D(tMas,vMapUv).rgb;diffuseColor.rgb*=mix(vec3(1.),uBoya,ma9.r);').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(ma9.g,'+(mobil?'.34':'.46')+',ma9.r);').replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n'+(mobil?'':'material.clearcoat*=clamp(ma9.r+ma9.b,0.,1.);'))});kabin.customProgramCacheKey=()=>'nk-kabin';
  const plaka=ek(new T.MeshStandardMaterial({roughness:.4,map:q.tex(512,112,(c,w,h)=>{c.fillStyle='#f3f3ef';c.fillRect(0,0,w,h);c.fillStyle='#1d3f94';c.fillRect(0,0,44,h);c.fillStyle='#fff';c.font='700 24px Arial';c.textAlign='center';c.fillText('TR',22,h-14);c.strokeStyle='#15171a';c.lineWidth=6;c.strokeRect(3,3,w-6,h-6);c.fillStyle='#15171a';c.font='700 88px "ATM Dar",Arial';c.textBaseline='middle';c.letterSpacing='4px';c.fillText(L.plaka,w/2+22,h/2+5)})}));plaka.customProgramCacheKey=()=>'nk-boya';
  const arka=ek(new Boya({roughness:mobil?.34:.46,...vernik,map:q.tex(1024,1048,(c,w,h)=>{c.fillStyle=L.a;c.fillRect(0,0,w,h);c.fillStyle=L.b;c.beginPath();c.moveTo(0,h*.80);c.bezierCurveTo(w*.3,h*.74,w*.7,h*.62,w,h*.30);c.lineTo(w,h*.62);c.bezierCurveTo(w*.7,h*.86,w*.3,h*.92,0,h*.94);c.closePath();c.fill();const at=document.querySelector('.anaLogo path');if(at){const p=new Path2D(at.getAttribute('d')),k=.62*w/697;c.save();c.translate(w*.19,h*.40);c.scale(k,k);c.translate(-227,433);c.fillStyle=L.y;c.fill(p);c.restore()}const ad=L.ad.toLocaleUpperCase('tr-TR');let s=130;do{c.font='700 '+s+'px "ATM Dar",Arial';s-=4}while(c.measureText(ad).width>w*.84&&s>40);c.textAlign='center';c.fillStyle=L.y;c.strokeStyle=L.a;c.lineWidth=10;c.lineJoin='round';c.strokeText(ad,w/2,h*.55);c.fillText(ad,w/2,h*.55)})}));arka.customProgramCacheKey=()=>'nk-boya';
  const tahta=ek(new T.MeshStandardMaterial({color:0xffffff,map:DM.doku(q,P.D,'ahir-sedir'),normalMap:DM.doku(q,P.D,'ahir-sedir-n',1),roughness:.88}),s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n {float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.25)*3.4*pow(vRen.rgb,vec3(2.2));}')});tahta.envMapIntensity=.6;tahta.customProgramCacheKey=()=>'nk-tahta';
  return{boya,detay,cam,kabin,plaka,arka,tahta}}
 function kamyonKur(q,P,k){
  const {T}=q,V=P.e.H,b=P.e.b,o=P.e.o,MZ=malzemeler(q,V,P),K={k,A:V.A,kok:new T.Group,g:{},mz:MZ},al=(C,p,n)=>new C(b.slice(o+p,o+p+n*C.BYTES_PER_ELEMENT));
  for(const m of V.m){const nv=m.nv,ps=al(Uint16Array,m.p,nv*3),p=new Float32Array(nv*3);for(let i=0;i<nv*3;i++)p[i]=m.mn[i%3]+ps[i]/65535*(m.mx[i%3]-m.mn[i%3]);const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(al(Int8Array,m.n,nv*4),4,true));g.setAttribute('aRen',new T.BufferAttribute(al(Uint8Array,m.c,nv*4),4,true));g.setAttribute('aEk',new T.BufferAttribute(al(Uint8Array,m.e,nv*4),4,true));
   if(m.u!==undefined){const us=al(Uint16Array,m.u,nv*2),u=new Float32Array(nv*2);for(let i=0;i<nv*2;i++)u[i]=m.um[i%2]+us[i]/65535*(m.ux[i%2]-m.um[i%2]);g.setAttribute('uv',new T.BufferAttribute(u,2))}g.setIndex(new T.BufferAttribute(al(m.b32?Uint32Array:Uint16Array,m.t,m.nt*3),1));(K.g[m.g]||(K.g[m.g]=[])).push([g,MZ[m.s]])}
  const grup=(ad,kap)=>{const G9=new T.Group;for(const [g,m] of K.g[ad]||[])G9.add(q.golge(new T.Mesh(g,m),m!==MZ.cam,true));(kap||K.kok).add(G9);return G9};
  K.govde=grup('govde');K.ara=new T.Group;K.kok.add(K.ara);K.ara.add(K.govde);K.rampa=grup('rampa',K.ara);K.rampa.position.set(V.A.KS1+.035,V.A.TAB-.03,0);K.kanat=[1,-1].map(s=>{const w=grup('kanat',K.ara);w.position.set(V.A.KS1+.045,V.A.TAB-.02,s*1.075);w.userData.s=s;return w});
  K.teker=[[V.A.ON,'teker0'],...V.A.ARK.map(x=>[x,'teker1'])].map(([x,g])=>{const w=grup(g);w.position.set(x,V.A.TR,0);return w});
  /* rampa amortisörleri */
  const m1=q.std(0x2b2d30,{roughness:.4,metalness:.5}),m2=q.std(0xd8dadd,{roughness:.12,metalness:1}),c1=new T.CylinderGeometry(.024,.024,1,10),c2=new T.CylinderGeometry(.012,.012,1,8);K.amor=(V.m.some(m=>m.g==='kanat')?[1,-1]:[]).map(s=>{const a=q.golge(new T.Mesh(c1,m1)),b9=q.golge(new T.Mesh(c2,m2));K.ara.add(a,b9);return{s,a,b:b9}});
  K.RA=Math.asin((V.A.TAB-.03)/V.A.RH);{const g=dip(q,V.A.KS1+4.9,3.5,.95,.42);g.position.set((V.A.KS1-4.0)/2,.012,0);K.kok.add(g);K.dipR=dip(q,2.9,2.9,.72,.5);K.dipR.position.set(V.A.KS1+1.05,.014,0);K.kok.add(K.dipR)}K.kok.position.set(0,0,0);q.sc.add(K.kok);return K}
 /* yere yakın yumuşak karartı: gök ışığının giremediği yer */
 const dip=(q,w,h,gu=.8,k=.5)=>{const {T}=q,t=q.tex(256,128,(c,W,H)=>{const n=26;for(let i=0;i<n;i++){const a=i/n;c.fillStyle=`rgba(0,0,0,${(1.6/n).toFixed(4)})`;const x=W*.5*a*k,y=H*.5*a*Math.min(1,k*w/h);c.beginPath();c.roundRect(x,y,W-2*x,H-2*y,Math.min(W,H)*.22*(1-a*.6));c.fill()}}),m=new T.MeshBasicMaterial({map:t,color:0x000000,transparent:true,opacity:gu,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.rotation.x=-pi/2;o.renderOrder=1;return o};
 /* rampa: 1 açık, 0 kapalı; kanat: 1 açık */
 function rampaKoy(q,K,r,kn){K.dipR.material.opacity=.72*r;K.rampa.rotation.z=-r*(pi/2+K.RA);for(const w of K.kanat){const s=w.userData.s;w.rotation.y=-s*(.0+(1-kn)*(-pi+.02))*1;w.visible=kn>.02||r>.03;w.position.z=s*(1.035-.02*(1-kn))}
  for(const o of K.amor){const a=new q.T.Vector3(K.A.KS1+.02,1.98,o.s*1.150),b=new q.T.Vector3(.05,.72,o.s*1.105).applyAxisAngle(q.T.Object3D.DEFAULT_UP.clone().set(0,0,1),K.rampa.rotation.z).add(K.rampa.position),d=b.clone().sub(a),l=d.length(),u=d.clone().multiplyScalar(1/l),kq=new q.T.Quaternion().setFromUnitVectors(new q.T.Vector3(0,1,0),u),L1=.62;o.a.position.copy(a).addScaledVector(u,L1/2);o.a.scale.set(1,L1,1);o.a.quaternion.copy(kq);o.b.position.copy(a).addScaledVector(u,l/2);o.b.scale.set(1,l,1);o.b.quaternion.copy(kq);o.a.visible=o.b.visible=l>.5}}
 /* --- avlu --- */
 function avluKur(q,D,H,o){
  const {T,put,std,golge,tex,rasgele,sc,mobil}=q,av=new T.Group;sc.add(av);const yag=H.yag,koy=x=>av.add(x)&&x;
  const L=q.L9,boya=new T.Color(L.a),hs={};boya.getHSL(hs);const kap9=new T.Color().setHSL(hs.h,Math.min(.72,hs.s),Math.max(.12,Math.min(.34,hs.l*.62)));
  /* yer: kilit taşı avlu, çevresi çim */
  const cm=DM.cim(q,D,{w:260,h:220,z:-30,y:-.03,kuru:H.kis?.8:H.guz?.7:.4,renk:H.kis?0xd8d2b4:0xffffff});av.add(cm);
  const zm=std(yag?0x9a9da3:0xf2f0ee,{map:DM.doku(q,D,'ahir-zemin'),normalMap:DM.doku(q,D,'ahir-zemin-n',1),normalScale:new T.Vector2(1,1),roughness:yag?.34:.82});zm.envMapIntensity=yag?.9:.6;zm.onBeforeCompile=s=>{s.vertexShader='varying vec2 vYr;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vYr=y9.xz;vMapUv=y9.xz/2.1;vNormalMapUv=vMapUv;}');s.fragmentShader='varying vec2 vYr;\n'+DM.GUR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n {float a=gur10(vYr*.35),b=gur10(vYr*1.3+5.);{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.68);}diffuseColor.rgb*=.78+.30*a+.18*b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.17,.10),smoothstep(.62,.85,b*.6+gur10(vYr*4.)*.4)*.28);}`)};zm.customProgramCacheKey=()=>'nk-zemin';
  {const p=put(new T.PlaneGeometry(44,15.4),zm,2,0,.9,av);p.rotation.x=-pi/2;p.receiveShadow=true}
  const y1=yigin(),y2=yigin(),y3=yigin(),y4=yigin(),y5=yigin(),y6=yigin(),yb=yigin(),y7=yigin();
  /* kaldırım taşı, çit */
  kutu(yb,2,.03,-6.85,44,.12,.14,{k:1});kutu(yb,-4.8,-.02,-7.60,33.6,.064,1.40,{k:1});kutu(yb,2,.03,8.65,44,.12,.14,{k:1});
  /* hara binası: sıva duvar, taş subasman, ahşap yarım kapılar, kiremit çatı */
  const Z=-8.3,B0=-21,B1=11.4,W=B1-B0,kapX=[];for(let x=B1-2.6;x>B0+1;x-=3.7)kapX.push(x);
  let onc=B1;for(const x of kapX){const a=x+.66,w=onc-a;kutu(y1,a+w/2,1.55,Z,w,3.1,.32,{k:2.4});kutu(yb,a+w/2,.24,Z+.045,w,.60,.34,{k:1});onc=x-.66;kutu(y1,x,2.76,Z,1.32,.68,.32,{k:2.4});
   for(const s of [-1,1])kutu(y2,x+s*.70,1.22,Z+.10,.14,2.44,.30,{});kutu(y2,x,2.44,Z+.12,1.62,.16,.32,{yat:1});kutu(y3,x,.66,Z+.10,1.24,1.18,.06,{});kutu(y7,x,1.255,Z+.118,1.24,.10,.09,{k:1});kutu(y7,x,.12,Z+.118,1.24,.10,.09,{k:1});for(const s of [-1,1])kutu(y7,x+s*.57,.67,Z+.116,.10,1.05,.085,{k:1});{const l=Math.hypot(1.04,1.03);kutu(y7,x,.687,Z+.132,l,.085,.05,{rz:Math.atan2(1.03,1.04),k:1})}
   /* üst kapı kanadı: duvara açık */
   kutu(y3,x+1.36,1.84,Z+.20,1.20,1.10,.05,{});for(const g of [1.34,2.34])kutu(y7,x+1.36,g,Z+.235,1.20,.10,.034,{k:1});for(const s of [-1,1])kutu(y7,x+1.36+s*.55,1.84,Z+.234,.10,.92,.032,{k:1});{const l=Math.hypot(1.0,.90);kutu(y7,x+1.36,1.84,Z+.232,l,.08,.026,{rz:Math.atan2(.90,1.0),k:1})}
   kutu(y4,x,1.5,Z-1.7,1.9,3.1,.1,{k:1});kutu(y4,x-.8,1.5,Z-.86,.16,3.1,1.7,{k:1});kutu(y4,x+.8,1.5,Z-.86,.16,3.1,1.7,{k:1});kutu(y4,x,2.95,Z-.86,1.9,.16,1.7,{k:1});kutu(y4,x,.02,Z-.86,1.9,.05,1.7,{k:1})}
  {const w=onc-B0;kutu(y1,B0+w/2,1.55,Z,w,3.1,.32,{k:2.4})}kutu(y1,B1-.16,1.55,Z-3.2,.32,3.1,6.4,{k:2.4,ry:0});kutu(yb,B1+.03,.24,Z-3.2,.12,.60,6.4,{k:1});
  /* çatı: saçak, mertek uçları, alınlık */
  const eg=.40,l1=4.6,cx=(B0+B1)/2,Lc=W+1.4;{const c=Math.cos(eg),s=Math.sin(eg),yo=3.12,g=new T.PlaneGeometry(Lc,l1,Math.round(Lc/2),4),t=tex(512,512,(c9,w,h)=>{c9.fillStyle='#8f4a30';c9.fillRect(0,0,w,h);const r=rasgele(77);for(let j=0;j<8;j++)for(let i=0;i<10;i++){const x=i*w/10,y=j*h/8,k=.72+r()*.5,g9=c9.createLinearGradient(x,0,x+w/10,0);const rn=(a,b,d,m)=>`rgb(${a*k*m|0},${b*k*m|0},${d*k*m|0})`;g9.addColorStop(0,rn(70,34,22,1));g9.addColorStop(.18,rn(150,78,50,1));g9.addColorStop(.45,rn(196,112,76,1));g9.addColorStop(.72,rn(150,76,48,1));g9.addColorStop(1,rn(62,30,20,1));c9.fillStyle=g9;c9.fillRect(x,y,w/10,h/8);const gg=c9.createLinearGradient(0,y,0,y+h/8);gg.addColorStop(0,'rgba(0,0,0,.55)');gg.addColorStop(.16,'rgba(0,0,0,.05)');gg.addColorStop(.86,'rgba(255,230,200,.10)');gg.addColorStop(1,'rgba(20,8,4,.35)');c9.fillStyle=gg;c9.fillRect(x,y,w/10,h/8)}},{tekrar:[Lc/2.3,l1/2.4]}),m=std(0xffffff,{map:t,roughness:yag?.5:.86,side:T.DoubleSide});m.bumpMap=t;m.bumpScale=4;const p=golge(put(g,m,cx,yo+Math.sin(eg)*l1/2-.34,Z-Math.cos(eg)*l1/2+.92,av));p.rotation.x=-(pi/2-eg);
   for(let x=B0-.4;x<B1+.6;x+=.72)kutu(y2,x,yo-.285,Z+.42,.085,.12,1.0,{k:1.3,yat:0});kutu(y2,cx,yo-.20,Z+.40,Lc,.035,1.06,{yat:1,k:1.2});kutu(y6,cx,yo-.27,Z+.955,Lc,.12,.11,{k:1});for(let x=B1-.9;x>B0;x-=10.6)cubuk(y6,x,yo-.3,Z+.26,x,.12,Z+.26,.045,8);
   const u=[[B1+.02,yo-.05,Z+.1],[B1+.02,yo-.05,Z-6.6],[B1+.02,yo+1.62,Z-3.3]],b=y1.p.length/3;for(const v of u){y1.p.push(...v);y1.n.push(1,0,0);y1.u.push(v[2]/2.4,v[1]/2.4)}y1.t.push(b,b+1,b+2)}
  /* duvar fenerleri */
  const lm=new T.MeshBasicMaterial({color:H.fener?new T.Color(0xffa64d).multiplyScalar(1.7):new T.Color(0xffdfae).multiplyScalar(yag?1.6:.9)});for(let i=0;i<kapX.length;i+=2){const x=kapX[i]-1.26;kutu(y6,x,2.30,Z+.24,.12,.05,.16,{k:1});kutu(y6,x,2.02,Z+.27,.15,.02,.15,{k:1});for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])cubuk(y6,x+a*.065,2.02,Z+.27+b*.065,x+a*.065,2.26,Z+.27+b*.065,.007,5);put(new T.BoxGeometry(.075,.16,.075),lm,x,2.13,Z+.27,av)}
  /* tabela */
  {const ad=L.ad.toLocaleUpperCase('tr-TR'),t=tex(1024,190,(c,w,h)=>{c.fillStyle='#'+kap9.getHexString();c.fillRect(0,0,w,h);c.strokeStyle='#d8b25a';c.lineWidth=8;c.strokeRect(13,13,w-26,h-26);c.fillStyle='#f0dca4';c.textAlign='center';c.textBaseline='middle';let s=112;do{c.font='700 '+s+'px "ATM Dar",Arial';s-=4}while(c.measureText(ad).width>w-90&&s>40);c.fillText(ad,w/2,h*.53)}),x=(kapX[1]+kapX[2])/2;golge(put(new T.BoxGeometry(2.7,.50,.06),[y2,y2,y2,y2,0,y2].map((_,i)=>i===4?std(0xffffff,{map:t,roughness:.5}):std(0x3a2a1e)),x,2.50,Z+.325,av))}
  const sd=DM.doku(q,D,'ahir-sedir'),sn=DM.doku(q,D,'ahir-sedir-n',1),mAh=std(0xa68b76,{map:sd,normalMap:sn,roughness:.7}),mKp=std(kap9,{normalMap:sn,roughness:.42});mAh.envMapIntensity=mKp.envMapIntensity=.6;
  const siva=std(0xf0e9da,{roughness:.95,map:tex(512,512,(c,w,h)=>{const r=rasgele(19);c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){const x=r()*w,y=r()*h,k=20+r()*70;const g=c.createRadialGradient(x,y,0,x,y,k);g.addColorStop(0,`rgba(${r()<.5?'150,138,118':'255,252,244'},.045)`);g.addColorStop(1,'rgba(150,138,118,0)');c.fillStyle=g;c.fillRect(x-k,y-k,2*k,2*k)}},{tekrar:[1,1]})});siva.envMapIntensity=.55;
  for(const [y,m,g] of [[y1,siva,1],[y2,mAh,1],[y3,mKp,1],[y4,std(0x1b1713,{roughness:1}),0],[yb,std(0xb4aca0,{roughness:.92}),1],[y6,std(0x24272b,{roughness:.45,metalness:.5}),1],[y7,std(0xe9e1cd,{normalMap:sn,roughness:.5}),1]]){m.envMapIntensity=Math.min(m.envMapIntensity,.6);const o9=golge(new T.Mesh(geo(T,y),m),!!g,true);av.add(o9)}
  /* beyaz padok çiti */
  {const c=yigin(),hat=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.round(l/2.4),ry=-Math.atan2(z1-z0,x1-x0);for(let i=0;i<=n;i++)kutu(c,kar(x0,x1,i/n),.64,kar(z0,z1,i/n),.11,1.36,.11,{k:1,ry});for(const y of [.42,.80,1.18])kutu(c,(x0+x1)/2,y,(z0+z1)/2,l,.13,.04,{k:1,ry})};hat(13.6,-7.2,46,-7.2);hat(13.6,-7.2,13.6,-40);hat(13.6,-22,60,-22);hat(-60,-26,13.6,-40);const m=std(0xf1f1ec,{roughness:.6});m.envMapIntensity=.6;av.add(golge(new T.Mesh(geo(T,c),m)))}
  /* ağaçlar */
  const r=rasgele(911),n=(a,b)=>a+(b-a)*r(),ag=(t,L9,o9={})=>DM.agac(q,D,t,L9,{kis:H.kis,guz:H.guz,parlak:yag?1.0:1.55,kap:av,...o9});
  ag('kavak',Array.from({length:15},(_,i)=>[24+i*3.4+n(-.4,.4),-46+n(-1,1),n(13,17),n(0,6),r()]));ag('jak',[[17.5,-15.5,9.5,1.2,.4],[-9,-19,13,.4,.6],[-20,-18,12,2.2,.3],[4,-21,11,4,.7],[40,-31,10,3,.5]]);ag('fistik',[[27,-30,8.6,2,.4],[33,-33,9.2,4,.6],[-30,-22,10,1,.5]]);ag('servi',[[12.9,-11.4,6.4,0,.5],[12.9,-14.6,6.9,2,.4]]);ag('ts2',Array.from({length:12},(_,i)=>[-50+i*9.5+n(-2,2),-62+n(-6,6),n(5,8),n(0,6),r()]));
  ag('simsir',kapX.map((x,i)=>[x-1.30-(i%2?0:.02),Z+.62,.78+.1*r(),n(0,6),r()]).filter((_,i)=>i%2));
  return av}
 /* --- yol --- */
 function yolKur(q,D,H){
  const {T,put,std,sc,rasgele}=q,yo=new T.Group;yo.visible=false;sc.add(yo);const kay={value:0},SS=.55;
  const as=std(H.yag?0x54575c:0x77787a,{roughness:H.yag?.34:.93});as.envMapIntensity=H.yag?.9:.5;as.userData.karAz=.56;as.userData.karKay=kay;as.onBeforeCompile=s=>{s.uniforms.kay9=kay;s.vertexShader='varying vec2 vYr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYr=(modelMatrix*vec4(position,1.)).xz;');
   s.fragmentShader='uniform float kay9;varying vec2 vYr;\n'+DM.GUR+`float ser(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec2 p=vec2(vYr.x-kay9,vYr.y);float w=fwidth(p.y)+.006,g=0.;for(int i=0;i<6;i++)g+=gur10(vec2((p.x+float(i)*${(SS/6).toFixed(3)})*9.,p.y*60.));g/=6.;float iz=ser(vYr.y,.62,1.22,.25)+ser(vYr.y,-1.22,-.62,.25);diffuseColor.rgb*=.80+.26*g+.10*gur10(p*vec2(.12,1.4));diffuseColor.rgb*=1.-.16*iz;
  float cz=ser(p.y,-2.00,-1.86,w)+ser(p.y,5.42,5.56,w);float k=mod(p.x,9.),ks=clamp((min(k+${SS.toFixed(2)},3.)-max(k,0.))/${SS.toFixed(2)},0.,1.)+clamp((min(k-9.+${SS.toFixed(2)},3.)-max(k-9.,0.))/${SS.toFixed(2)},0.,1.);cz+=ser(p.y,1.80,1.94,w)*ks;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.86,.82),clamp(cz,0.,1.)*.88);}`)};as.customProgramCacheKey=()=>'nk-asfalt';
  {const p=put(new T.PlaneGeometry(420,9.6),as,0,0,1.75,yo);p.rotation.x=-pi/2;p.receiveShadow=true}
  const ot=std(0xffffff,{map:DM.doku(q,D,'cim9'),roughness:1});ot.envMapIntensity=.5;ot.userData.karKay=kay;ot.onBeforeCompile=s=>{s.uniforms.kay9=kay;s.vertexShader='varying vec2 vYr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYr=(modelMatrix*vec4(position,1.)).xz;');s.fragmentShader='uniform float kay9;varying vec2 vYr;\n'+DM.GUR+s.fragmentShader.replace('#include <map_fragment>',`
 {vec2 p=vec2(vYr.x-kay9,vYr.y);vec3 t=vec3(0.);for(int i=0;i<6;i++)t+=texture2D(map,(p+vec2(float(i)*${(SS/6).toFixed(3)},0.))/2.6).rgb;t/=6.;float a=gur10(p*.05+3.),b=gur10(p*.23);vec3 k=${H.kis?'vec3(1.25,1.0,.62)':'vec3(1.55,1.12,.50)'};t=mix(vec3(1.),t*4.7,.8)*mix(vec3(.060,.105,.022),vec3(.090,.135,.032),a)*(.8+.35*b);t=mix(t,t*k,smoothstep(.35,.7,a*.6+b*.4)*${H.kis?'.9':'.75'});float c=smoothstep(2.9,2.2,min(abs(p.y+3.05)*2.4,abs(p.y-6.6)*2.4));t=mix(t,vec3(.20,.175,.135)*(.8+.4*b),c*.8);diffuseColor.rgb*=t;}`)};ot.customProgramCacheKey=()=>'nk-ot'+(H.kis?1:0);
  {const p=put(new T.PlaneGeometry(420,300),ot,0,-.05,-20,yo);p.rotation.x=-pi/2;p.receiveShadow=true}
  /* korkuluk: uzun ray ve kayan direkler */
  const ga=std(0xb6babd,{roughness:.42,metalness:.75}),ry=yigin();for(const [y,h,d] of [[.70,.07,.05],[.60,.10,.02],[.50,.07,.05]])kutu(ry,0,y,-3.05+d*.4,420,h,.03+d,{k:3});yo.add(q.golge(new T.Mesh(geo(T,ry),ga)));const dr=yigin();for(let i=0;i<60;i++)kutu(dr,-120+i*4,.32,-3.13,.09,.72,.12,{k:1});const DR=q.golge(new T.Mesh(geo(T,dr),ga));yo.add(DR);
  const r=rasgele(5),n=(a,b)=>a+(b-a)*r(),ag=(t,m,z0,z1,b0,b1,sar)=>DM.agac(q,D,t,Array.from({length:m},()=>[n(-sar/2,sar/2),n(z0,z1),n(b0,b1),n(0,6),r()]),{kis:H.kis,guz:H.guz,parlak:H.yag?1.0:1.55,kap:yo,sar}),AG=[ag('ts2',26,-34,-9,4,7,170),ag('jak',12,-80,-26,9,14,200),ag('kavak',18,-95,-50,13,18,230),ag('fistik',7,-44,-16,7,10,210)];
  return{yo,kay,DR,AG}}
 /* --- çul: atın gövdesine oturan, ekürinin renginde yol örtüsü --- */
 /* kumaş gövdeye yapışmaz: kaburgadan sağrıya gergin durur, en geniş yerden aşağı salınır (31.12.2026) */
 function culGeo(T,g0){if(g0.userData.cul9)return g0.userData.cul9;const P=g0.attributes.position,SI=g0.attributes.skinIndex,SW=g0.attributes.skinWeight,n=P.count,Z0=-1.16,DZ=.025,NZ=78,Y0=.84,DY=.0125,NY=84,W=new Float32Array(NZ*NY).fill(-1),Yt=new Float32Array(NZ).fill(0),ID=g0.index.array,ss=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  /* gövdenin her kesitte ve yükseklikte yarı genişliği: üçgenler sık örneklenir */
  const koy=(x,y,z)=>{const i=Math.round((z-Z0)/DZ),j=Math.round((y-Y0)/DY);if(i<0||i>=NZ)return;const k=i*NY+j;if(j>=0&&j<NY&&Math.abs(x)>W[k])W[k]=Math.abs(x);if(Math.abs(x)<.05&&y>Yt[i])Yt[i]=y};
  for(let t=0;t<ID.length;t+=3){const A=ID[t],B=ID[t+1],C=ID[t+2],za=P.getZ(A),ya=P.getY(A);if(za<Z0-.1||za>.86||ya<Y0-.1)continue;const ax=P.getX(A),bx=P.getX(B),by=P.getY(B),bz=P.getZ(B),cx=P.getX(C),cy=P.getY(C),cz=P.getZ(C),L=Math.max(Math.hypot(ax-bx,ya-by,za-bz),Math.hypot(ax-cx,ya-cy,za-cz),Math.hypot(bx-cx,by-cy,bz-cz)),m=Math.min(14,Math.ceil(L/.009));for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){const u=i/m,v=j/m,w=1-u-v;koy(ax*w+bx*u+cx*v,ya*w+by*u+cy*v,za*w+bz*u+cz*v)}}
  for(let i=0;i<NZ;i++){let son=-1;for(let j=NY-1;j>=0;j--){const k=i*NY+j,y=Y0+j*DY;if(y>Yt[i]){W[k]=0;son=0;continue}if(W[k]<0)W[k]=Math.max(0,son);son=W[k]=Math.max(W[k],son-.0016)}}
  /* gergin kumaş: çukurların üstünden geçer */
  const T0=W.slice(),gc=(D,al,m,s)=>{for(let q=0;q<m;q++)for(let i=1;i<NZ-1;i++){const o=.5*(D[al(i-1)]+D[al(i+1)])-s;if(o>D[al(i)])D[al(i)]=o}};gc(Yt,i=>i,70,.0002);for(let j=0;j<NY;j++)gc(W,i=>i*NY+j,90,.00012);
  for(let i=0;i<NZ;i++)for(let j=NY-2;j>=0;j--){const y=Y0+j*DY,k=i*NY+j;if(y<Yt[i])W[k]=Math.max(W[k],W[k+1]-.0016)}
  const al=(D,z,j)=>{const f=Math.max(0,Math.min(NZ-1.001,(z-Z0)/DZ)),i=f|0,k=f-i;return j===undefined?D[i]+(D[i+1]-D[i])*k:D[i*NY+j]+(D[(i+1)*NY+j]-D[i*NY+j])*k},gen=(z,y)=>{const f=Math.max(0,Math.min(NY-1.001,(y-Y0)/DY)),j=f|0,k=f-j;return al(W,z,j)+(al(W,z,j+1)-al(W,z,j))*k};
  const NU=72,M=24,NV=2*M+1,V=new Float32Array((NU+1)*NV*3),I=[],ek9=-.965,et=z=>.965+.05*ss(.1,.62,z)-.02*Math.sin(z*2.6)+.12*ss(-.80,-.965,z)**2,on=y=>.665+.34*Math.max(0,y-1.32);
  for(let a=0;a<=NU;a++){const u=a/NU;for(let b=-M;b<=M;b++){const v=Math.abs(b)/M;let z=ek9+u*1.63,y=0;for(let q=0;q<3;q++){const yt=al(Yt,z)+.018+.012*ss(.15,.35,z),h=et(z);y=yt-(yt-h)*(.18*v+.82*Math.pow(v,1.75));z=ek9+u*(on(y)-ek9)}
    const as=ss(1.40,1.0,y),x=b?Math.max(.012*v*4,gen(z,y)+.017+.013*as+.0075*Math.sin(z*19.+Math.sin(z*7.)*1.4+(b<0?1.3:0))*as+.004*Math.sin(z*43.)*ss(1.2,1.0,y)):0,k=(a*NV+b+M)*3;V[k]=b<0?-x:x;V[k+1]=y;V[k+2]=z}}
  for(let a=0;a<NU;a++)for(let b=0;b<NV-1;b++){const k=a*NV+b;I.push(k,k+1,k+NV,k+1,k+NV+1,k+NV)}
  /* kemik ağırlıkları en yakın gövde noktasından; etek, karnın üstündeki sıradan asılır */
  const G9=new Map(),hz=.08,ank=(x,y,z)=>((x/hz|0)+40)*10000+((y/hz|0)+4)*100+((z/hz|0)+40);for(let i=0;i<n;i++){const y=P.getY(i),z=P.getZ(i);if(y<1.10||z<-1.2||z>.95)continue;const k=ank(P.getX(i),y,z),L=G9.get(k);L?L.push(i):G9.set(k,[i])}
  const NN=(NU+1)*NV,si=new Uint16Array(NN*4),sw=new Float32Array(NN*4);for(let i=0;i<NN;i++){const x=V[i*3],y=Math.max(1.15,V[i*3+1]),z=V[i*3+2];let en=-1,ed=9;for(let r=1;r<=3&&en<0;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++)for(let c=-r;c<=r;c++)for(const k of G9.get(ank(x+a*hz,y+b*hz,z+c*hz))||[]){const d=(P.getX(k)-x)**2+(P.getY(k)-y)**2+(P.getZ(k)-z)**2;if(d<ed){ed=d;en=k}}if(en<0)en=0;si.set([SI.getX(en),SI.getY(en),SI.getZ(en),SI.getW(en)],i*4);sw.set([SW.getX(en),SW.getY(en),SW.getZ(en),SW.getW(en)],i*4)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(V,3));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));
  /* her noktanın arka, ön ve alt kenara kumaş boyunca uzaklığı */
  const K9=new Float32Array(NN*3),uz=(i,j)=>Math.hypot(V[i*3]-V[j*3],V[i*3+1]-V[j*3+1],V[i*3+2]-V[j*3+2]);for(let b=0;b<NV;b++){for(let a=1;a<=NU;a++)K9[(a*NV+b)*3]=K9[((a-1)*NV+b)*3]+uz(a*NV+b,(a-1)*NV+b);for(let a=NU-1;a>=0;a--)K9[(a*NV+b)*3+1]=K9[((a+1)*NV+b)*3+1]+uz(a*NV+b,(a+1)*NV+b)}for(let a=0;a<=NU;a++)for(let b=M-1;b>=0;b--)for(const s of [-1,1]){const i=a*NV+M+s*b,j=a*NV+M+s*(b+1);K9[i*3+2]=b||s>0?K9[j*3+2]+uz(i,j):K9[i*3+2]}
  g.setAttribute('ken9',new T.BufferAttribute(K9,3));g.setIndex(I);g.computeVertexNormals();return g0.userData.cul9=g}
 function culKur(q,a){const {T}=q,L=q.L9,m=new T.MeshStandardMaterial({color:0xffffff,roughness:.92,side:T.DoubleSide});m.envMapIntensity=.45;let g0=q.govG;try{g0=culGeo(T,q.govG)}catch(e){console.warn('Çul',e)}const ser=g0!==q.govG;
  m.onBeforeCompile=s=>{s.uniforms.cA={value:new T.Color(L.a)};s.uniforms.cB={value:new T.Color(L.b)};s.vertexShader='varying vec3 vDr;'+(ser?'attribute vec3 ken9;varying vec3 vKn;':'')+'\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vDr=position;`+(ser?'vKn=ken9;':'transformed+=objectNormal*(.016+.012*smoothstep(1.30,1.0,position.y));')).replace('#include <project_vertex>',`#include <project_vertex>
 {vec4 o9=mvPosition;o9.xyz*=1.-.030/max(.5,length(o9.xyz));o9=projectionMatrix*o9;gl_Position.z=o9.z/o9.w*gl_Position.w;} /* yelenin dipteki telleri kumaşı delmesin */`);
   s.fragmentShader='varying vec3 vDr;'+(ser?'varying vec3 vKn;':'')+'uniform vec3 cA,cB;\n'+DM.GUR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float z=vDr.z,y=vDr.y,al=.965+.05*smoothstep(.1,.62,z)-.02*sin(z*2.6)`+(ser?'+.12*pow(1.-smoothstep(-.965,-.80,z),2.)':'')+`,on=.665+.34*max(0.,y-1.32),ar=`+(ser?'-.965':'-1.02')+`;float d=min(min(y-al,on-z),z-ar);`+(ser?'d=min(min(vKn.x,vKn.y),vKn.z);':'if(d<0.)discard;if(y<1.30&&abs(vDr.x)<.075&&z>.5)discard;')+`
  float br=1.-smoothstep(.028,.032,d),ik=smoothstep(.052,.054,d)*(1.-smoothstep(.060,.062,d));vec3 c=mix(cA,cB,max(br,ik));float dk=sin(y*210.)*.5+.5,k2=sin(z*210.)*.5+.5;c*=.86+.10*dk*k2+.12*gur10(vec2(z*9.,y*5.));float kv=abs(fract(z*2.6+y*1.1)-.5)*2.,kw=abs(fract(z*2.6-y*1.1)-.5)*2.;c*=1.-.16*(smoothstep(.95,1.,kv)+smoothstep(.95,1.,kw))*(1.-br);diffuseColor.rgb=c;}`)};m.customProgramCacheKey=()=>'nk-cul'+(ser?2:0);
  const s=new T.SkinnedMesh(g0,m),p0=a.parca[0];s.bindMode='detached';s.bind(p0.skeleton,p0.bindMatrix);s.frustumCulled=false;s.castShadow=s.receiveShadow=true;a.kok.add(s);return s}
 /* renkler: beyaza yakın formada yazı koyu, koyu formada açık */
 function renkler(q,o){const {T}=q,G9=o.g||G;const a=new T.Color(G9.silk1||'#0f4a33'),b=new T.Color(G9.silk2||'#f2f2ee'),lum=c=>{const x=c.clone().convertLinearToSRGB?c.getRGB({},T.SRGBColorSpace):c;return .3*x.r+.59*x.g+.11*x.b},la=lum(a),lb=lum(b),hx=c=>'#'+c.getHexString();let B2=b;if(Math.abs(la-lb)<.14&&Math.hypot(a.r-b.r,a.g-b.g,a.b-b.b)<.25)B2=new T.Color(la>.5?0x1c2530:0xf2f2ee);const yz=la>.55?new T.Color(0x14181d):new T.Color(0xffffff);
  q.L9={a:hx(a),b:hx(B2),y:hx(yz),k:hx(a.clone().multiplyScalar(.45)),ad:(G9.kim&&G9.kim.hara||'').trim()||(o.stable||G9.stable||'Hara'),plaka:['34','06','35','01','16','63','23','41','07','21'][o.g?0:haraAna()]+(o.arac?' HARA '+o.arac:' KİRA 1')};}
 /* öteki sahnelerde kapakları kapalı duran kamyon */
 async function kamyon(q,k){const [e,D]=await Promise.all([paket(k),DM.topla(['ahir-sedir','ahir-sedir-n',...(k?['kamyon-kabin','kamyon-kabin-m']:['kamyon-eski','kamyon-eski-m'])])]);if(q.bitti)return null;if(!q.L9)renkler(q,{arac:k});const K=kamyonKur(q,{e,D},k);rampaKoy(q,K,0,0);return K}
 function kur(kap,ku,P,o){
  const B=HALKA.temel(kap,ku),{T,sc,ren,mobil,S,D:TD,golge,put,std}=B;B.yular();const H=hava(o.sehirNo),q={...B,o,H,kisi:null,is:null,k0:null,at:null};ren.toneMappingExposure=H.yag?1.42:1.0;YAGIS.sar(o.sehirNo);YAGIS.kur(q,{sehir:o.sehirNo,alan:[-9,9,-2.5,7],kutu:[26,11,22],adet:KAR.v?2400:1300});
  renkler(q,o);
  const yon=.62,el=H.yag?.95:.72;q.dome=DM.gok(q,P.D,H.gok,yon,{zemin:H.yag?0x55575a:0x8a8172,zeminGuc:H.yag?.7:.9,gokGuc:H.yag?1.55:1.25,gunes:H.yag?0:42,ufuk:H.yag?0x5d6660:0x6d7a55});DM.dag(q,P.D,o.sehirNo||0,H.yag?0xa9adb2:0xbfd0de,H.yag?.35:.05);
  sc.fog=new T.Fog(H.yag?0xa9adb2:0xc3d3df,40,H.yag?190:330);
  const ana=q.ana=new T.DirectionalLight(H.yag?0xe9eef5:0xfff0d6,H.yag?1.15:3.3);ana.position.set(Math.sin(yon)*Math.cos(el)*24,Math.sin(el)*24,Math.cos(yon)*Math.cos(el)*24);ana.castShadow=true;ana.shadow.mapSize.set(mobil?1536:3072,mobil?1024:2048);Object.assign(ana.shadow.camera,{left:-10.5,right:10.5,top:7.5,bottom:-7,near:2,far:50});ana.shadow.bias=-.0006;ana.shadow.normalBias=.022;ana.shadow.radius=H.yag?9:3;sc.add(ana,ana.target);sc.add(new T.HemisphereLight(H.yag?0xdfe5ec:0xcfe0f2,0x6d6350,H.yag?.75:.45));
  q.avlu=avluKur(q,P.D,H,o);CIFTLIK.uzak(q,P.D,{kap:q.avlu,sehir:o.sehirNo,us:amrMi(),kuru:H.kis?.8:H.guz?.7:.4,yas:[[-46,-30,62,40]],cit:[[-112,-40,-52,10],[-100,-78,-50,-46],[66,-34,110,10]],at:[[-66,-14,1.2],[-84,-24,-.7],[-72,-58,2.2],[82,-12,.4]]});Object.assign(q,{yol9:yolKur(q,P.D,H)});YAGIS.ort(q);q.K=kamyonKur(q,P,o.arac||0);
  q.sey=S.seyis({g:S.geo(TD.H.seyis.g,TD),J:TD.H.seyis.J,m:B.kisiM(G.silk1||'#0f4a33')});q.seyK=new T.Group;q.seyK.add(q.sey.kok);sc.add(q.seyK);golge(q.sey.ag);q.seyD=dip(B,.95,.8,.62,.9);q.seyK.add(q.seyD);q.ip=golge(put(new T.CylinderGeometry(.0085,.0085,1,6),std(0x8a1f22,{roughness:.7})),true,false);q.sark=golge(put(new T.CylinderGeometry(.008,.006,.42,6),q.ip.material),true,false);
  return q}
 async function kisiKur(q){const g=KISI.temiz(sahipGorunus({mine:1},false));try{await KISI.hazirla(g)}catch(e){return}if(A!==q)return;const y=KISI.kur(q.T,g,{ekuri:[G.silk1,G.silk2]}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.userData.y=-y.taban*y.olc;K.add(y.kok);const g9=dip(q,.95,.8,.7,.9);g9.position.y=.013-K.userData.y;K.add(g9);q.sc.add(K);q.kisi={y,K,I:y.I,canli:y.canli}}
 /* yolun yüksekliği: avlu, rampa, kasa tabanı */
 const yerY=(K,x)=>{const x0=K.A.KS1+.035,h=K.A.TAB-.03,x1=x0+K.A.RH*Math.cos(K.RA);return x>=x1?0:x>=x0?(x1-x)/(x1-x0)*h+.030:K.A.TAB+.014},yerO=(K,x)=>(yerY(K,x-.16)+yerY(K,x-.05)+yerY(K,x+.05)+yerY(K,x+.16))/4;
 /* atın yürüyüşü: yer, adım dönüsü ve hız oranı önceden hesaplanır */
 function yurumeKur(K,bas,son,ad){const N=[],dt=1/60,x9=K.A.KS1+.035+K.A.RH*Math.cos(K.RA);let x=bas,f=.22,u=0,t=0;while(x>son+.004&&t<30){const kl=x-son,hd=Math.min(1,Math.sqrt(Math.max(0,kl)/.55)*1.0,1),kp=x>x9-.2&&x<x9+1.6?.62:1,h=Math.max(.05,Math.min(hd,kp));u+=(h-u)*.06;const v=HIZ*u;x-=v*dt;f+=v*dt/(ADIM*ad*(GEN0+(1-GEN0)*u));N.push([x,f,u]);t+=dt}return{N,sure:t,al(t){const i=Math.max(0,Math.min(N.length-1,t*60)),a=Math.floor(i),b=Math.min(N.length-1,a+1),k=i-a;return N[a].map((v,j)=>v+(N[b][j]-v)*k)}}}
 const YR={ramp:1.9,kanat:.7,yola:.9,cikis:3.4,yol:8.2};
 function zaman(q){const y=q.yur.sure+.5,k=y+YR.kanat,r=k+YR.ramp,m=r+YR.yola,c=m+YR.cikis;return{y,k,r,m,c,s:c+YR.yol}}
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;q.ren.setPixelRatio(Math.min(devicePixelRatio||1,q.mobil?1.6:2));q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h}return true}
 const bekleX=K=>K.A.KS1+2.13+K.A.RH; /* atın rampadan önce durduğu yer */
 function atKoy(q,x,f,u,g){const o=q.at,K=q.K,c=o.a.olc,xF=x-.60*c,xH=x+.68*c,yF=yerO(K,xF),yH=yerO(K,xH),p=Math.atan2(yF-yH,xH-xF),ic=ara(K.A.KS1+1.1,K.A.KS1-1.4,x),z=-.10-.43*ic;q.atG.position.set(x,yF+(yH-yF)*(.60/1.28),z);q.atG.rotation.set(0,0,-p);const eg=Math.max(0,p);o.a.poz({faz:f,w:0,yur:GEN0+(1-GEN0)*u,t:g,guc:0,ter:0,hiz:0,ekle:{boyun1:-.30*eg-.05,boyun2:-.12*eg,kafa:.30*eg},yan:u<.2?{boyun1:.05*Math.sin(g*.5),kafa:.12*Math.sin(g*.37)}:null});q.atG.updateMatrixWorld(true);o.dip.position.set(x+.05,.013,z);o.dip.visible=x>K.A.KS1+2.9;return{x,z,p,yF}}
 function seyKoy(q,x,yr,f,g,an){const K=q.K,k=q.seyK,ic=ara(K.A.KS1+1.1,K.A.KS1-1.2,x),sx=x-1.36+.30*ic,sz=kar(.72,.44,ic)-(1-yr)*.05;k.position.set(sx-(1-yr)*.55,yerO(K,sx-(1-yr)*.55),sz-(1-yr)*.30);k.rotation.y=-pi/2+(1-yr)*(pi/2+.75);q.seyD.visible=x-1.36>K.A.KS1+2.1;q.seyD.position.y=.013;const M9=q.sey.ag.skeleton.boneMatrices;let av;if(yr<1){q.sey.dur({t:g,o:2.2,gov:[.04,.01],bas:[-.10+.10*Math.sin(g*.4),.02],R:{h:[-.05,1.24,.42],y:[-.7,-1,-.3],av:[.5,-.6,0]},L:{h:[.13,1.02,.35],y:[.7,-1,-.3],av:[-.6,-.5,0]}});av=q.sey.avuc.R.slice();if(yr>0)(q.y9=q.y9||new Float32Array(M9.length)).set(M9)}
  if(yr>0){q.sey.poz({faz:f,t:g,sagEl:[-.33,1.17,.34],bak:-.10});if(yr<1){for(let i=0;i<M9.length;i++)M9[i]=q.y9[i]+(M9[i]-q.y9[i])*yr;av=q.sey.avuc.R.map((v,i)=>av[i]+(v-av[i])*yr)}else av=q.sey.avuc.R}
  k.updateMatrixWorld(true);q.b9.set(...q.at.a.noktaTasi('cene',q.S.H.gem.L)).applyMatrix4(q.at.a.kok.matrixWorld);q.e9.set(...av).applyMatrix4(k.matrixWorld);q.kay9(q.ip,q.b9,q.e9);q.b9.copy(q.e9);q.b9.y-=.36;q.b9.x+=.05+.03*Math.sin(g*2.1);q.b9.z+=.04;q.kay9(q.sark,q.e9,q.b9)}
 function kare(q,t){
  if(!boyut(q))return;const g=t/1000,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;const yk=q.sabit?1:1-Math.pow(.94,dt*60),as=q.cam.aspect,K=q.K,is=q.is;let s=-1;if(is){is.t0??=g;s=g-is.t0}const Z=q.at?zaman(q):null,yolda=is&&Z&&s>Z.c;
  if(q.at&&!q.sif){q.sif=1}
  /* at ve seyis */
  const BX=bekleX(K),KD=K.A.KS1-3.45;let hedefX=BX;if(q.at){let x=BX,f=.22,u=0,yr=0;if(is){const w=q.yur.al(Math.min(s,q.yur.sure));x=w[0];f=w[1];u=s>q.yur.sure?0:w[2];yr=ara(0,.45,s)*(1-ara(q.yur.sure-.5,q.yur.sure,s))}q.sf9=is?((q.sf9||0)+Math.abs(x-(q.sx9??x))/1.30):0;q.sx9=x;atKoy(q,x,f,u,g);seyKoy(q,x,yr,q.sf9,g);hedefX=x;const gor=!is||s<Z.r;q.atG.visible=q.seyK.visible=q.ip.visible=q.sark.visible=gor}else q.seyK.visible=q.ip.visible=q.sark.visible=false;
  if(q.nf===undefined)q.nf=q.H.kis&&!q.H.yag||NEFES.soguk()?NEFES.kur(q.T,q.sc,60):null;if(q.nf){if(q.at&&q.atG.visible)q.nf.at(q.at.a,0,g,is?.42:.34);q.nf.kare(g);q.nf.M.visible=!yolda}
  /* kapaklar ve kamyon */
  const kn=is?1-ara(Z.y,Z.k,s):1,rm=is?1-ara(Z.k-.1,Z.r,s):1;rampaKoy(q,K,rm,kn);const cal=is?ara(Z.r+.1,Z.r+.5,s):0;q.isU.value.set(.10+.90*cal,is?(.10+.9*(1-ara(Z.m-.1,Z.m,s))*cal+.25*cal):.10,is&&cal?(yolda?.10:(Math.sin(g*8.5)>0?1:.05)):.12,1);
  let kx=0,hz=0;if(is&&s>Z.m&&!yolda){const w=s-Z.m;kx=-.5*1.5*w*w;hz=1.5*w}K.kok.position.x=kx;let don=kx/K.A.TR;if(yolda){const w=s-Z.c;hz=22;q.yol9.kay.value=w*22;don=-w*22*.31/K.A.TR;q.yol9.DR.position.x=(w*22)%4;for(const a of q.yol9.AG)a.userData.kay.value=w*22}q.donU.value=yolda?.85:0;for(const w of K.teker)w.rotation.z=-don*-1;
  K.ara.position.y=cal&&!yolda?.0012*Math.sin(g*70)*cal:yolda?.010*Math.sin(g*9.1)+.006*Math.sin(g*15.7+1):0;K.ara.rotation.z=yolda?.0022*Math.sin(g*5.3):is&&s>Z.m&&!yolda?-.010*(1-ara(Z.m+.6,Z.m+2,s)):0;K.ara.rotation.x=yolda?.004*Math.sin(g*3.1):0;K.kok.position.z=yolda?-.02:0;
  if(q.avlu.visible===!!yolda){q.avlu.visible=!yolda;q.yol9.yo.visible=!!yolda;if(q.kisi)q.kisi.K.visible=!yolda;q.k0=null}
  /* oyuncu: kenardan izler, kamyon kalkınca el sallar */
  if(q.kisi&&!yolda){const y=q.kisi,P9=y.K;P9.position.set(KD+(as<1.35?9.0:9.60),P9.userData.y,as<1.35?1.15:.95);const hd=is&&s>Z.m?kx-1:hedefX-1.2,ac=Math.atan2(hd-P9.position.x,(is&&s>Z.m?.5:-.3)-P9.position.z);y.r=(y.r??ac)+(ac-(y.r??ac))*yk;P9.rotation.y=y.r;const el=is?ara(Z.m+.3,Z.m+.9,s):0,sl=Math.sin(g*7)*.10*el;y.I.dur({t:g,o:.4,gov:[.03*Math.sin(g*.4),-.01],bas:[.05*Math.sin(g*.5),.01],...(el?{R:{h:[-.24-.24*el+sl,kar(.98,1.84,el),kar(.10,.24,el)],y:[-1,-.35,-.25],av:[0,.1,1]}}:{})});y.canli.gul.value+=((el?.9:.4)-y.canli.gul.value)*yk;const c=(g*.27)%1;y.canli.kap.value=c<.045?Math.sin(c/.045*pi):0}
  /* kamera */
  const dar=as<1.35;let hd;const KM=(px,py,pz,bx,by,bz,f)=>({x:px,y:py,z:pz,bx,by,bz,f});
  if(yolda){const w=(s-Z.c)/YR.yol,e=yum(w);hd=dar?KM(kar(-11.5,-3.5,e),1.55,kar(8.4,12.5,e),kar(-1.6,.2,e),1.7,0,46):KM(kar(-11.2,2.5,e),kar(1.15,1.9,e),kar(6.4,11.5,e),kar(-1.4,.1,e),kar(1.65,1.75,e),0,kar(34,33,e))}
  else if(is&&s>Z.m-.3)hd=dar?KM(13.2+KD,1.75,7.6,5.2+KD+kx*.2,1.45,-.9,48):KM(12.6+KD,1.75,7.4,3.6+KD+kx*.22,1.45,-1,34);
  else if(is&&s>1.2&&s<Z.k+.4)hd=dar?KM(9.4+KD,2.0,6.2,4.3+KD,1.45,-.1,50):KM(9.8+KD,1.85,6.4,3.1+KD,1.5,-.1,34);
  else hd=dar?KM(10.4+KD,1.75,9.6,5.0+KD,1.5,0,46):KM(8.3+KD*.6,1.7,13.0+KD*.9,3.05+KD*.5,1.60,0,30.5);
  if(!q.k0)q.k0={...hd};const k=q.k0,yv=yolda?1:yk*.55;for(const c in hd)k[c]+=(hd[c]-k[c])*yv;const sal=q.sabit?0:1;q.cam.fov=k.f;q.cam.near=.2;q.cam.far=900;q.cam.updateProjectionMatrix();q.cam.position.set(k.x+.04*Math.sin(g*.23)*sal,k.y+.02*Math.sin(g*.31)*sal+(yolda?.008*Math.sin(g*13):0),k.z);q.cam.lookAt(k.bx,k.by,k.bz);
  const lx=yolda?0:Math.max(-2,Math.min(4,k.bx));q.ana.target.position.set(lx,0,0);q.ana.position.set(lx+Math.sin(.62)*Math.cos(.72)*24,Math.sin(.72)*24,Math.cos(.62)*Math.cos(.72)*24);
  q.ren.render(q.sc,q.cam);if(is){if(is.bil)is.bil(yolda?Math.min(1,(s-Z.c)/YR.yol):0,yolda?'yol':s<Z.y?'yukle':'kapat');if(s>Z.s){q.is=null;q.k0=null;const c=is.cb;if(c)c()}}}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected||q.kap.offsetParent===null)return;const y=q.kap.getBoundingClientRect();if(y.bottom<0||y.top>innerHeight)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Nakliye',e);kapat()}};q.raf=requestAnimationFrame(f)}
 function atSec(q,i){if(q.at&&q.at.i===i)return;if(q.at){q.at.a.at();q.sc.remove(q.atG,q.at.dip);q.at=null}if(i===undefined||i===null)return;const o=q.atYap(i);o.k.visible=true;q.atG=new q.T.Group;q.sc.add(q.atG);q.sc.remove(o.k);q.atG.add(o.k);o.k.rotation.y=-pi/2;q.at=o;o.cul=culKur(q,o.a);o.dip=dip(q,2.7,1.25,.62,.8);q.sc.add(o.dip);const c=new q.T.Color(q.L9.a),U=o.a.parca[0].material.userData.u;if(U&&U.uBan)U.uBan.value.set(c.r,c.g,c.b,1);q.yur=yurumeKur(q.K,bekleX(q.K),1.05,o.a.stil.adim/ADIM*ADIM)}
 async function ac(kap,o){
  if(A){A.kap=kap;A.bk='';kap.prepend(A.cv);goster(o);return true}
  const no=++istek,H=hava(o.sehirNo),mob=getGrade()<2,F=['ahir-zemin','ahir-zemin-n','ahir-sedir','ahir-sedir-n','cim9','cimn9',H.gok,DM.DAG[o.sehirNo||0][0],...(o.arac?['kamyon-kabin','kamyon-kabin-m']:['kamyon-eski','kamyon-eski-m']),...DM.agacDosya(AGAC,H.kis,mob)],pp=Promise.all([paket(o.arac||0),DM.topla(F)]).then(([e,D])=>({e,D})).catch(e=>(console.warn('Nakliye dosyası',e),null)),ku=await HALKA.bekle(kap,()=>no===istek),P=await pp;if(!ku||!P||no!==istek||!kap.isConnected)return false;let q;try{q=kur(kap,ku,P,o);atSec(q,o.i)}catch(e){console.warn('Nakliye',e);return false}
  q.P=P;A=q;kap.prepend(q.cv);boyut(q);kisiKur(q);dongu(q);return true}
 function goster(o){const q=A;if(!q)return;if((o.arac||0)!==(q.o.arac||0)||(o.sehirNo||0)!==(q.o.sehirNo||0)){const kap=q.kap;kapat();ac(kap,o);return}q.o=o;if(!q.is)atSec(q,o.i)}
 function kapat(){istek++;const q=A;A=null;if(!q)return;try{if(q.at)q.at.a.at();if(q.kisi)q.kisi.y.at()}catch(e){}q.at=null;q.sira=null;HALKA.bosalt(q)}
 return{ins:{culKur,dip,hava,avluKur,renkler,paket,rampaKoy},kamyon,ac,kapat,goster,oynat(bil,cb){const q=A;if(!q||!q.at||q.is)return false;q.is={t0:null,bil,cb};q.sx9=undefined;return true},acik:()=>!!A,sahne:()=>A,kare:t=>A&&kare(A,t),zaman:()=>A&&A.at&&zaman(A),atla(){if(A&&A.is){const c=A.is.cb;A.is=null;A.k0=null;if(c)c()}}}})();
/* ===== HAVALİMANI (31.12.2026): apronda yer hizmetleri, pistin çevresinde yolcu terminali, kule, hangarlar, park etmiş uçaklar, taksi yolu, tabelalar ve şehir.
   Hepsi kendi çizdiğimiz geometri; park eden uçaklar yük uçağının kendi modeli, başka renkte. ===== */
const MEYDAN9=(()=>{
 const pi=Math.PI,DM=DISMEKAN,{yigin,kutu,cubuk,geo}=AHIR.ins,sh=Math.sin,ch=Math.cos;
 /* bir yığını döndürüp taşıyarak ötekine ekler */
 const ekle=(H,y,x,z,r=0,yy=0)=>{const c=ch(r),s=sh(r),b=H.p.length/3;for(let i=0;i<y.p.length;i+=3){const a=y.p[i],d=y.p[i+2],n=y.n[i],m=y.n[i+2];H.p.push(x+a*c+d*s,y.p[i+1]+yy,z-a*s+d*c);H.n.push(n*c+m*s,y.n[i+1],-n*s+m*c)}for(const v of y.u)H.u.push(v);for(const v of y.t)H.t.push(v+b)};
 const RENK=['sari','beyaz','siyah','gri','cam','lacivert','kirmizi','gumus'],bos=()=>Object.fromEntries(RENK.map(r=>[r,yigin()]));
 const teker=(Y,x,z,r,w=.24)=>{cubuk(Y.siyah,x,r,z-w/2,x,r,z+w/2,r,16);cubuk(Y.gri,x,r,z-w/2-.012,x,r,z+w/2+.012,r*.52,12);for(const s of [-1,1]){const y=Y.siyah,b=y.p.length/3,n=16,zz=z+s*w/2;y.p.push(x,r,zz);y.n.push(0,0,s);y.u.push(0,0);for(let i=0;i<=n;i++){const a=i/n*2*pi;y.p.push(x+ch(a)*r,r+sh(a)*r,zz);y.n.push(0,0,s);y.u.push(0,0)}for(let i=0;i<n;i++)s>0?y.t.push(b,b+1+i,b+2+i):y.t.push(b,b+2+i,b+1+i)}};
 /* araçlar: burunları -x yönünde */
 const ARAC={
  cekici(Y){kutu(Y.sari,-.05,.62,0,2.5,.46,1.42);kutu(Y.sari,-.86,.98,0,.86,.30,1.30);kutu(Y.sari,.95,.98,0,.62,.30,1.30);kutu(Y.siyah,.22,.92,0,.62,.14,1.10);kutu(Y.siyah,.52,1.22,0,.12,.56,1.02,{rz:-.12});cubuk(Y.gri,-.36,1.1,0,-.16,1.42,0,.02,6);cubuk(Y.siyah,-.16,1.40,-.17,-.16,1.40,.17,.025,6);for(const [a,b] of [[-.42,.60],[-.42,-.60],[.72,.60],[.72,-.60]])cubuk(Y.gri,a,1.1,b,a,2.02,b,.026,6);kutu(Y.sari,.15,2.05,0,1.5,.06,1.42);kutu(Y.siyah,-1.32,.52,0,.10,.26,1.42);kutu(Y.kirmizi,.15,2.13,0,.16,.10,.16);for(const x of [-.82,.78])for(const z of [-.62,.62])teker(Y,x,z,.34)},
  araba(Y,yuk=1){kutu(Y.gri,0,.50,0,3.5,.12,1.75);kutu(Y.sari,0,.45,.89,3.5,.10,.03);kutu(Y.sari,0,.45,-.89,3.5,.10,.03);cubuk(Y.gri,-1.72,.42,0,-2.55,.40,0,.035,6);for(const x of [-1.2,1.2])for(const z of [-.66,.66])teker(Y,x,z,.21,.16);
   if(yuk){/* hava yükü konteyneri: bir alt köşesi kesik */const y=Y.gumus,b0=y.p.length/3,P=[[-1.0,.57],[1.0,.57],[1.55,1.05],[1.55,2.16],[-1.0,2.16]];const X=(p,z,nx,ny,nz)=>{y.p.push(p[0]-.25,p[1],z);y.n.push(nx,ny,nz);y.u.push(p[0]*.5,p[1]*.5)};for(const s of [-1,1]){const b=y.p.length/3;for(const p of P)X(p,s*.77,0,0,s);for(let i=1;i<4;i++)s>0?y.t.push(b,b+i,b+i+1):y.t.push(b,b+i+1,b+i)}for(let i=0;i<5;i++){const p=P[i],q=P[(i+1)%5],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy),b=y.p.length/3;for(const [e,z] of [[p,-.77],[q,-.77],[q,.77],[p,.77]])X(e,z,dy/l,-dx/l,0);y.t.push(b,b+1,b+2,b,b+2,b+3)}
    for(const s of [-1,1])for(const x of [-1.22,-.2,.75])kutu(Y.gri,x,1.36,s*.782,.05,1.56,.02);kutu(Y.lacivert,-.25,1.78,.786,1.5,.26,.012);kutu(Y.lacivert,-.25,1.78,-.786,1.5,.26,.012)}},
  tanker(Y){kutu(Y.siyah,.2,.86,0,8.4,.24,.95);kutu(Y.beyaz,-3.45,1.62,0,1.85,1.55,2.3);kutu(Y.beyaz,-3.28,2.52,0,1.45,.40,2.2);kutu(Y.cam,-4.34,2.18,0,.10,.74,2.04,{rz:-.10});for(const s of [-1,1])kutu(Y.cam,-3.45,2.16,s*1.155,1.15,.62,.02);kutu(Y.siyah,-4.42,.95,0,.14,.40,2.3);cubuk(Y.gumus,-2.2,2.18,0,4.2,2.18,0,1.16,28);cubuk(Y.gumus,-2.2,2.18,0,-2.42,2.18,0,1.02,24);for(const x of [-2.2,4.2]){const y=Y.gumus,b=y.p.length/3,n=24,s=x<0?-1:1;y.p.push(x+s*.18,2.18,0);y.n.push(s,0,0);y.u.push(0,0);for(let i=0;i<=n;i++){const a=i/n*2*pi;y.p.push(x,2.18+ch(a)*1.16,sh(a)*1.16);y.n.push(s*.75,ch(a)*.6,sh(a)*.6);y.u.push(0,0)}for(let i=0;i<n;i++)s>0?y.t.push(b,b+1+i,b+2+i):y.t.push(b,b+2+i,b+1+i)}
   for(const s of [-1,1])kutu(Y.kirmizi,1.0,2.18,s*1.163,6.3,.26,.012);kutu(Y.gri,1,3.37,0,5.6,.05,.62);cubuk(Y.gri,4.42,1,.5,4.42,3.4,.5,.024,6);cubuk(Y.gri,4.42,1,-.5,4.42,3.4,-.5,.024,6);kutu(Y.sari,4.36,.72,0,.10,.22,2.3);kutu(Y.sari,-3.45,2.80,0,.28,.13,.9);for(const x of [-3.2,1.9,3.15])for(const z of [-.98,.98])teker(Y,x,z,.50,.30)},
  otobus(Y){kutu(Y.beyaz,0,1.62,0,11.6,2.36,2.62);kutu(Y.cam,.1,2.02,0,11.0,.98,2.66);kutu(Y.cam,-5.80,1.84,0,.05,1.5,2.36);kutu(Y.lacivert,0,.98,0,11.62,.30,2.65);kutu(Y.siyah,0,.46,0,11.2,.24,2.4);kutu(Y.beyaz,0,2.86,0,10.6,.14,2.3);kutu(Y.gri,1.5,3.0,0,2.6,.22,1.6);for(const x of [-3.7,3.6])for(const z of [-1.14,1.14])teker(Y,x,z,.48,.28)},
  guc(Y){kutu(Y.sari,0,.98,0,2.5,1.10,1.42);kutu(Y.siyah,-.62,1.02,.715,.90,.62,.01);kutu(Y.siyah,-.62,1.02,-.715,.90,.62,.01);cubuk(Y.gri,.8,1.52,.3,.8,1.95,.3,.05,8);kutu(Y.gri,0,.38,0,2.6,.12,1.2);for(const x of [-.85,.85])for(const z of [-.60,.60])teker(Y,x,z,.24,.16);cubuk(Y.gri,-1.25,.38,0,-2.0,.30,0,.03,6)},
  takip(Y){kutu(Y.sari,0,.78,0,4.5,.62,1.80);kutu(Y.sari,.55,1.34,0,2.9,.62,1.66);kutu(Y.cam,.55,1.36,0,2.94,.44,1.70);kutu(Y.cam,-.98,1.32,0,.24,.46,1.50,{rz:-.5});kutu(Y.siyah,.5,1.92,0,.30,.42,1.5);kutu(Y.siyah,-2.24,.62,0,.10,.30,1.8);kutu(Y.siyah,2.24,.62,0,.10,.30,1.8);for(const x of [-1.42,1.42])for(const z of [-.80,.80])teker(Y,x,z,.34,.22)}};
 /* yığınları tek malzeme başına bir ağ yapar */
 function agla(q,Y,K,at=true){const {T,golge}=q,M=q.mM||(q.mM=mal(q));for(const r of RENK)if(Y[r].p.length)K.add(golge(new T.Mesh(geo(T,Y[r]),M[r]),at,true))}
 function mal(q){const {std}=q,s=(c,r,m=0,e=.7)=>{const x=std(c,{roughness:r,metalness:m});x.envMapIntensity=e;return x};return{sari:s(0xe0a010,.45),beyaz:s(0xeef0ef,.38),siyah:s(0x17191b,.80,0,.5),gri:s(0x8a9094,.45,.5),cam:s(0x141c22,.10,.2,1.1),lacivert:s(0x1c3f78,.45),kirmizi:s(0xb3201f,.45),gumus:s(0xc9ced2,.34,.65,1)}}
 const arac=(q,K,tip,x,z,r,at=true,...ek)=>{const Y=bos();ARAC[tip](Y,...ek);const g=new q.T.Group;agla(q,Y,g,at);g.position.set(x,0,z);g.rotation.y=r;K.add(g);return g};
 /* park etmiş uçak: yük uçağının modeli, kendi rengiyle */
 function ucakKoy(q,g,mz,K,a,b,x,z,r,ol=1.2){const {T,golge}=q,m=mz({...q,L9:{a,b}}),k=new T.Group,M=q.M;for(const ad of ['govde','takim'])k.add(golge(new T.Mesh(g[ad],m),true,true));const kp=new T.Group;kp.position.set(0,M.yU,M.zU);kp.add(golge(new T.Mesh(g.kapi,m),true,true));k.add(kp);k.scale.setScalar(ol);k.position.set(x,0,z);k.rotation.y=r;K.add(k);return k}
 /* yer görevlileri: fosforlu yelekli insanlar kalabalık paketinden */
 function gorevliler(q,K,L){if(q.mobil||getGrade()<2)return;HALK3.yukle('halk-a').then(p=>{if(q.kapandi||!q.cv.isConnected)return;const d=HALK3.diz(q.T,p,L.map(o=>({y:0,b:1,f:.37,alt:[.34,.36,.42],sac:[1,1,1],...o,t:disSoguk(haraAna())?HALK3.sogukT(o.t):o.t})),{std:1,lod:0,golge:true});K.add(d.grup);q.gorev=d}).catch(e=>console.warn('Yer görevlisi',e))}
 const yelek='#cfe01a',turuncu='#ff6a1a';
 /* ---- 1: apron ---- */
 function apron(q,K,g,mz){const {T,golge}=q,yag=q.H.yag;
  /* yük katarı, tanker, güç ünitesi */
  arac(q,K,'cekici',1.2,12.4,.03);[4.9,9.3,13.7].forEach((x,i)=>arac(q,K,'araba',x+1.0,12.4+.10*i,.03+.01*i,true,i!==2));
  arac(q,K,'tanker',17.5,-13.4,-.05);arac(q,K,'guc',-24.6,-3.4,.55);arac(q,K,'takip',-31.5,-12.5,-.42);
  arac(q,K,'otobus',30,-35,.02,false);arac(q,K,'cekici',-46,-33,2.7,false);[-49.6,-53.9].forEach(x=>arac(q,K,'araba',x,-34.6+(x+49.6)*-.42,2.7,false,1));
  /* takozlar ve koniler */
  {const y=yigin(),b=yigin(),kon=(x,z)=>{const n=14,r0=.17,h=.62;kutu(y,x,.025,z,.42,.05,.42);for(const [a0,a1,w] of [[0,.36,y],[.36,.60,b],[.60,1,y]]){const o=w.p.length/3,R0=r0*(1-a0*.86),R1=r0*(1-a1*.86);for(let i=0;i<=n;i++){const a=i/n*2*pi;for(const [R,v] of [[R0,a0],[R1,a1]]){w.p.push(x+ch(a)*R,.05+v*h,z+sh(a)*R);w.n.push(ch(a)*.97,.24,sh(a)*.97);w.u.push(0,0)}}for(let i=0;i<n;i++){const p=o+i*2;w.t.push(p,p+1,p+2,p+1,p+3,p+2)}}};
   for(const [x,z] of [[-22.4,2.6],[-22.6,-2.4],[-2.6,11.2],[-2.2,-11.2],[3.2,22.8],[3.6,-22.6],[-13.2,8.8],[-5.6,9.0]])kon(x,z);
   /* takoz: üçgen kesitli, sarı */const tk=yigin(),tkz=(x,z,s,w=.62)=>{const P=[[0,0],[.34*s,0],[.06*s,.21]],b0=tk.p.length/3;for(let i=0;i<3;i++){const p=P[i],q9=P[(i+1)%3],dx=q9[0]-p[0],dy=q9[1]-p[1],l=Math.hypot(dx,dy),o=tk.p.length/3,k=s;for(const [e,zz] of [[p,-w/2],[q9,-w/2],[q9,w/2],[p,w/2]]){tk.p.push(x+e[0],e[1],z+zz);tk.n.push(k*dy/l,-k*dx/l,0);tk.u.push(0,0)}s>0?tk.t.push(o,o+1,o+2,o,o+2,o+3):tk.t.push(o,o+2,o+1,o,o+3,o+2)}for(const e of [-1,1]){const o=tk.p.length/3;for(const p of P){tk.p.push(x+p[0],p[1],z+e*w/2);tk.n.push(0,0,e);tk.u.push(0,0)}(e*s>0)?tk.t.push(o,o+1,o+2):tk.t.push(o,o+2,o+1)}};
   for(const [x,z,rr] of [[-11.52,.30,.62],[-11.52,-.30,.62],[2.9,4.2,.60],[2.9,-4.2,.60]])for(const s of [-1,1])tkz(x+s*rr,z,s);{const mt=q.std(0xe3a70c,{roughness:.6,side:T.DoubleSide});mt.envMapIntensity=.6;K.add(golge(new T.Mesh(geo(T,tk),mt)))}
   const mt=q.std(yag?0xd2480f:0xf0560f,{roughness:.62}),mb=q.std(0xf0efe9,{roughness:.6});mt.envMapIntensity=mb.envMapIntensity=.6;K.add(golge(new T.Mesh(geo(T,y),mt)),golge(new T.Mesh(geo(T,b),mb)))}
  /* aydınlatma direkleri, çit */
  {const Y=bos();for(const x of [-84,-40,4,48,92]){cubuk(Y.gri,x,0,-45.5,x,19,-45.5,.17,10);kutu(Y.gri,x,19.1,-45.5,4.6,.16,.5);for(let i=0;i<5;i++)kutu(Y.beyaz,x-1.9+i*.95,18.75,-45.1,.62,.44,.24,{});kutu(Y.sari,x,.6,-45.5,.9,1.2,.9)}agla(q,Y,K,false)}
  ucakKoy(q,g,mz,K,'#1c4f8f','#f2b632',74,-37,.0);ucakKoy(q,g,mz,K,'#0f6e62','#e9ece8',-104,-30,pi+.02);
  /* park yeri numarası */
  {const t=q.tex(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#d8a312';c.font='700 210px "ATM Dar",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('A7',w/2,h*.55)}),m=new T.MeshStandardMaterial({map:t,transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-3}),p=new T.Mesh(new T.PlaneGeometry(4.6,4.6),m);p.rotation.set(-pi/2,0,pi/2);p.position.set(-31.5,.012,2.9);p.receiveShadow=true;K.add(p)}
  gorevliler(q,K,[{t:13,x:-4.4,z:7.6,r:-1.9,ust:yelek,f:.21},{t:4,x:.2,z:10.2,r:-2.5,ust:turuncu,f:.63},{t:13,x:-19.6,z:3.6,r:1.75,ust:yelek,f:.88},{t:4,x:14.4,z:-10.2,r:-2.7,ust:yelek,f:.44}]);
 }
 /* ---- 2: pist çevresi ---- */
 function cevre(q,K,P,g,mz,beton){const {T,golge,put,std,tex,rasgele,mobil}=q,H=q.H,yag=H.yag,Y=bos(),r=rasgele(4021),n=(a,b)=>a+(b-a)*r();
  /* taksi yolu, bağlantılar, terminal apronu */
  {const m=std(yag?0x5c5f61:0x7d7f7e,{roughness:yag?.40:.93});m.envMapIntensity=yag?.8:.5;m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vYr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYr=(modelMatrix*vec4(position,1.)).xz;');s.fragmentShader='varying vec2 vYr;\n'+DM.GUR+'float se9(float x,float a,float b){float w=fwidth(x)+.004;return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec2 p=vYr;float g=gur10(p*vec2(.4,1.7)),k=gur10(p*.09);diffuseColor.rgb*=.62+.18*g+.16*k;float z=p.y+62.,c=se9(abs(z),0.,.16)+se9(abs(abs(z)-8.4),0.,.12);
  for(int i=0;i<3;i++){float x0=i==0?-168.:i==1?34.:206.;float d=step(-53.,p.y)*se9(abs(p.x-x0),0.,.16);c+=d;float b=step(-26.5,p.y)*step(p.y,-25.2)*se9(abs(p.x-x0),0.,9.5)*(se9(p.y,-26.4,-26.2)+se9(p.y,-25.9,-25.7)+(se9(p.y,-25.5,-25.35))*step(.5,fract(p.x*.45)));c+=b;}
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.56,.05),clamp(c,0.,1.)*.88);}`)};m.customProgramCacheKey=()=>'mey-asf';
   const d=(w,h,x,z,y=.012)=>{const p=put(new T.PlaneGeometry(w,h),m,x,y,z,K);p.rotation.x=-pi/2;p.receiveShadow=true};d(900,18,0,-62);for(const x of [-168,34,206])d(19,40,x,-33.5,.008);
   const p=put(new T.PlaneGeometry(330,86),beton,28,.006,-117,K);p.rotation.x=-pi/2;p.receiveShadow=true}
  /* yolcu terminali: cam cephe, dalgalı çatı, körükler */
  const X0=-92,X1=148,ZF=-158,ZB=-186;
  {const cp=tex(1024,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#5b7284');g.addColorStop(.45,'#33485a');g.addColorStop(1,'#16222c');c.fillStyle=g;c.fillRect(0,0,w,h);const rr=rasgele(31);for(let i=0;i<16;i++)for(let j=0;j<4;j++){if(rr()<.55){c.fillStyle=`rgba(${rr()<.6?'255,226,170':'190,214,232'},${(.05+rr()*.20).toFixed(2)})`;c.fillRect(i*64+3,j*64+3,58,58)}}c.strokeStyle='rgba(208,216,220,.85)';c.lineWidth=3;for(let i=0;i<=16;i++){c.beginPath();c.moveTo(i*64,0);c.lineTo(i*64,h);c.stroke()}for(let j=0;j<=4;j++){c.beginPath();c.moveTo(0,j*64);c.lineTo(w,j*64);c.stroke()}},{tekrar:[1,1]}),mc=std(0xffffff,{map:cp,roughness:.16,metalness:.35});mc.envMapIntensity=1.15;const y=yigin();kutu(y,(X0+X1)/2,8.2,(ZF+ZB)/2,X1-X0,8.4,ZF-ZB,{k:33.6});for(let i=1;i<y.u.length;i+=2)y.u[i]*=4;K.add(golge(new T.Mesh(geo(T,y),mc),false,true));
   kutu(Y.gri,(X0+X1)/2,2.0,(ZF+ZB)/2,X1-X0+1.2,4.0,ZF-ZB+1.2);for(let x=X0+4;x<X1;x+=8.5)kutu(Y.siyah,x,1.6,ZF+.62,4.4,2.9,.06);
   /* çatı */
   const N=mobil?40:96,M=8,ps=[],uv=[],ix=[];for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){const u=i/N,v=j/M,x=X0-5+(X1-X0+10)*u,z=ZF+6.5-(ZF-ZB+13)*v;ps.push(x,13.0+2.6*sh(pi*Math.min(1,v*1.12))-1.1*v+1.15*sh(x*.105),z);uv.push(x/3.2,v*8);if(i&&j){const k=i*(M+1)+j,b=k-M-1;ix.push(b-1,b,k-1,b,k,k-1)}}
   const cg=new T.BufferGeometry;cg.setAttribute('position',new T.Float32BufferAttribute(ps,3));cg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cg.setIndex(ix);cg.computeVertexNormals();const ct=tex(128,64,(c,w,h)=>{c.fillStyle='#eef0f0';c.fillRect(0,0,w,h);c.fillStyle='rgba(90,100,108,.45)';c.fillRect(0,0,4,h);c.fillStyle='rgba(255,255,255,.7)';c.fillRect(5,0,3,h)},{tekrar:[1,1]}),mk=std(0xe6e9ea,{map:ct,roughness:.42,metalness:.35,side:T.DoubleSide});mk.envMapIntensity=.85;K.add(golge(new T.Mesh(cg,mk),false,true));
   for(let x=X0+2;x<X1;x+=17)cubuk(Y.beyaz,x,4,ZF+5.0,x,13.4,ZF+3.4,.22,8)}
  /* park yerleri: burnu terminale dönük uçaklar, körükler */
  const F=[['#c8202c','#f4f4f2'],['#1c4f8f','#f2b632'],['#0f6e62','#e9ece8'],['#e06a14','#2b2f36'],['#5a2a7a','#e9c94a']],PX=[-62,-10,42,94,146];
  (mobil?PX.slice(1,3):PX).forEach((x,i)=>{ucakKoy(q,g,mz,K,F[i][0],F[i][1],x,-125,-pi/2);kutu(Y.beyaz,x+7.6,5.4,-152.5,3.1,3.0,12.5,{ry:0});kutu(Y.cam,x+7.6,5.7,-152.5,3.14,1.1,11.4);kutu(Y.beyaz,x+5.2,5.4,-145.6,6.6,3.2,3.4);cubuk(Y.gri,x+7.6,0,-149,x+7.6,4,-149,.26,10)});
  /* kontrol kulesi */
  {const x=-128,z=-150,cy=(r0,r1,h,y,m,s=28)=>{const o=put(new T.CylinderGeometry(r1,r0,h,s),m,x,y+h/2,z,K);golge(o,false,true)},M=q.mM||(q.mM=mal(q)),b=std(0xd5d6d2,{roughness:.8});b.envMapIntensity=.6;cy(4.0,2.7,34,0,b);cy(2.7,5.4,3.2,34,b);cy(5.6,5.6,.7,37.2,M.beyaz);cy(5.0,5.7,3.9,37.9,M.cam,12);cy(6.2,6.0,.8,41.8,M.beyaz);cubuk(Y.gri,x,42.6,z,x,51,z,.10,6);cubuk(Y.gri,x+1.8,42.6,z,x+1.8,46.5,z,.06,6);kutu(Y.beyaz,x+9,3.4,z-4,16,6.8,15);kutu(Y.cam,x+9,4.6,z+3.52,14.6,1.5,.05);const k=q.kulI=put(new T.SphereGeometry(.34,8,6),new T.MeshBasicMaterial({color:0xff2a1c}),x,51.2,z,K);k.material.toneMapped=false}
  /* hangarlar: tonoz çatı, açık kapı */
  for(const [x,z,w,d,h,rn] of [[216,-128,52,40,15,'beyaz'],[276,-126,52,40,15,'gri'],[-224,-138,60,44,17,'beyaz'],[-296,-134,60,44,17,'gri']]){kutu(Y[rn],x,h*.32,z,w,h*.64,d);const y=Y[rn],n=18,b=y.p.length/3;for(let i=0;i<=n;i++){const a=pi*i/n,c=ch(a),s=sh(a);for(const e of [.5,-.5]){y.p.push(x+c*w/2,h*.64+s*h*.40,z+e*d);y.n.push(c*.6,s,0);y.u.push(i,e)}}for(let i=0;i<n;i++){const p=b+i*2;y.t.push(p,p+1,p+2,p+1,p+3,p+2)}{const b2=y.p.length/3;y.p.push(x,h*.64,z+d/2);y.n.push(0,0,1);y.u.push(0,0);for(let i=0;i<=n;i++){const a=pi*i/n;y.p.push(x+ch(a)*w/2,h*.64+sh(a)*h*.40,z+d/2);y.n.push(0,0,1);y.u.push(0,0)}for(let i=0;i<n;i++)y.t.push(b2,b2+1+i,b2+2+i)}
   kutu(Y.siyah,x,h*.34,z+d/2+.06,w*.80,h*.66,.1);for(const s of [-1,1])kutu(Y.lacivert,x+s*w*.33,h*.34,z+d/2+.16,w*.17,h*.66,.2);kutu(Y.lacivert,x,h*.70,z+d/2+.1,w*.9,1.1,.1)}
  /* radar, tanklar, ışık direkleri, servis yolu araçları */
  {const M=q.mM;golge(put(new T.SphereGeometry(5.4,24,16),M.beyaz,-172,15.2,-196,K),false,true);cubuk(Y.gri,-172,0,-196,-172,11,-196,2.4,14);for(let i=0;i<3;i++){cubuk(Y.beyaz,330+i*19,0,-150,330+i*19,10,-150,7.6,28);cubuk(Y.gri,330+i*19,10,-150,330+i*19,10.5,-150,7.3,28)}
   for(let x=-100;x<=180;x+=40){cubuk(Y.gri,x,0,-78,x,21,-78,.18,8);kutu(Y.beyaz,x,21,-78,4.8,.5,.7)}}
  q.hiz9=[];const yurut=(tip,x,z,hz,...e)=>q.hiz9.push([arac(q,K,tip,x,z,hz>0?pi:0,false,...e),x,hz]);yurut('otobus',70,-82,-5.5);yurut('tanker',-70,-84.5,4.2);yurut('takip',150,-81,-9);{const k=arac(q,K,'cekici',10,-87,pi,false);q.hiz9.push([k,10,3.6]);[4.5,8.9,13.3].forEach(d=>{const a=arac(q,K,'araba',10-d,-87,pi,false,1);q.hiz9.push([a,10-d,3.6])})}
  /* pist kenarı: mesafe ve yön tabelaları, yaklaşma ışıkları (PAPI), rüzgâr tulumu */
  {const lv=(yz,bg,fg,x,z,ry=0,w=2.3)=>{const t=tex(256,112,(c,W,h)=>{c.fillStyle=bg;c.fillRect(0,0,W,h);c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(7,7,W-14,h-14);c.fillStyle=fg;let s=84;do{c.font='700 '+s+'px "ATM Dar",Arial';s-=4}while(c.measureText(yz).width>W-34);c.textAlign='center';c.textBaseline='middle';c.fillText(yz,W/2,h*.55)}),m=std(0xffffff,{map:t,roughness:.5,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.16}),o=golge(put(new T.BoxGeometry(w,w*.44,.16),[0,0,0,0,1,1].map(i=>i?m:q.mM.siyah),x,.42+w*.22,z,K));o.rotation.y=ry;for(const s of [-1,1])cubuk(Y.gri,x+s*w*.34*ch(ry),0,z-s*w*.34*sh(ry),x+s*w*.34*ch(ry),.5,z-s*w*.34*sh(ry),.045,6)};
   lv('09 - 27','#a81512','#ffffff',-47,24.5,.10,2.7);lv('B2','#d9a50c','#14161a',-50.6,24.3,.10,1.5);lv('A','#14161a','#e6b012',-8,-22,0,1.8);lv('B2','#14161a','#e6b012',20,-22,0,1.9);lv('09 - 27','#a81512','#ffffff',47.5,-24,0,2.8);lv('A5','#d9a50c','#14161a',-152,-22,0,2);
   const pk=[0xff3a24,0xff3a24,0xfff6e4,0xfff6e4];for(let i=0;i<4;i++){const x=-60-i*0,z=20.5+i*3.4;kutu(Y.beyaz,x,.62,z,1.0,.46,1.1);for(const s of [-1,1])cubuk(Y.gri,x,0,z+s*.36,x,.45,z+s*.36,.035,6);const l=put(new T.CircleGeometry(.15,14),new T.MeshBasicMaterial({color:new T.Color(pk[i]).multiplyScalar(1.6)}),x+.512,.64,z,K);l.rotation.y=pi/2;l.material.toneMapped=false}
   const tl=q.tulum=new T.Group;tl.position.set(-13.5,4.35,27.5);K.add(tl);cubuk(Y.beyaz,-13.5,0,27.5,-13.5,4.5,27.5,.07,8);const tt=tex(320,32,(c,w,h)=>{for(let i=0;i<5;i++){c.fillStyle=i%2?'#f4f2ec':'#e2510e';c.fillRect(i*w/5,0,w/5,h)}},{}),tg=new T.CylinderGeometry(.19,.42,2.9,18,8,true);tg.rotateZ(-pi/2);tg.translate(1.55,0,0);{const p9=tg.attributes.position,u9=tg.attributes.uv;for(let i=0;i<p9.count;i++)u9.setXY(i,(p9.getX(i)-.1)/2.9,.5)}const tm=std(0xffffff,{map:tt,side:T.DoubleSide,roughness:.8}),tz=q.tulT={value:0};tm.onBeforeCompile=s=>{s.uniforms.zt9=tz;s.vertexShader='uniform float zt9;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float k=max(0.,position.x)/3.;transformed.y+=-.42*k*k+.10*k*sin(zt9*5.-position.x*2.4);transformed.z+=.13*k*sin(zt9*3.7-position.x*1.9);}')};tm.customProgramCacheKey=()=>'tulum';tl.add(golge(new T.Mesh(tg,tm)))}
  /* tel çit ve bakım yolu */
  {const m=new T.MeshStandardMaterial({color:0x9aa09c,transparent:true,opacity:.42,roughness:.7,side:T.DoubleSide,depthWrite:false}),p=put(new T.PlaneGeometry(1100,2.3),m,0,1.15,-205,K);for(let x=-300;x<=330;x+=6)cubuk(Y.gri,x,0,-205,x,2.5,-205,.05,5)}
  agla(q,Y,K,false);
  /* şehir: ufukta blok blok yapılar */
  {const pt=tex(128,128,(c,w,h)=>{c.fillStyle='#e9e6df';c.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<4;j++){c.fillStyle='#6d7d8a';c.fillRect(i*32+8,j*32+7,16,15);c.fillStyle='rgba(255,255,255,.35)';c.fillRect(i*32+8,j*32+7,16,3)}},{tekrar:[1,1]});const TN=[0xd9d3c6,0xc7c9c8,0xd8c0a6],B=[yigin(),yigin(),yigin()],bn=(x,z,h)=>{const w=n(14,26),d=n(12,20),k=Math.floor(r()*3);kutu(B[k],x,h/2,z,w,h,d,{k:12.8,ry:n(-.4,.4)});if(r()<.5)kutu(B[k],x+n(-2,2),h+1.2,z,w*.35,2.4,d*.4,{k:12.8})},sk=mobil?.45:1;
   for(let i=0;i<230*sk;i++){const x=n(-980,820),k=.5+.5*sh(x*.009+1.2);bn(x,n(-820,-560),n(11,22)+Math.pow(r(),3)*52*k)}for(let i=0;i<150*sk;i++){const z=n(-620,420);bn(n(-1080,-840),z,n(11,22)+Math.pow(r(),3)*46*(.4+.6*Math.abs(sh(z*.011))))}for(let i=0;i<60*sk;i++)bn(n(700,900),n(-560,80),n(10,20)+Math.pow(r(),3)*34);
   B.forEach((y,i)=>{const m=std(TN[i],{map:pt,roughness:.9});m.envMapIntensity=.6;K.add(golge(new T.Mesh(geo(T,y),m),false,false))})}
  /* ağaçlar: terminalin arkası, uzak kenarlar */
  const ag=(t,L)=>DM.agac(q,P.D,t,L,{kis:H.kis,guz:H.guz,parlak:yag?1.0:1.5,kap:K}),dz=(k,x0,x1,z0,z1,b0,b1)=>Array.from({length:Math.round(k*(mobil?.5:1))},()=>[n(x0,x1),n(z0,z1),n(b0,b1),n(0,6),r()]);
  ag('jak',[...dz(120,-760,700,-420,-212,9,14),...dz(90,-820,-470,-300,330,9,14),...dz(40,360,680,-300,60,9,13),...dz(10,-180,-140,-118,-98,8,10)]);ag('kavak',[...dz(70,-760,700,-430,-215,13,19),...dz(60,-820,-480,-300,330,13,19)]);ag('fistik',[...dz(50,-760,700,-400,-210,8,12),...dz(44,-800,-470,-300,330,8,12)]);
  /* pistin kıyısında uzun ot, kuru başaklar */
  {const s0=q.sc.children.length;q.otZ=DM.otlar(q,{n:mobil?1600:7600,tohum:313,kuru:H.kis?.75:H.guz?.6:.28,parlak:yag?1.2:1.85,yer:(i,r)=>{const x=-88+r()*128,z=17+Math.pow(r(),.8)*31.5;return Math.abs(x+47)<3.6&&z>21&&z<27?null:[x,z,.15+.26*r()*r()+(r()<.04?.20:0)]}});DM.otlar(q,{n:mobil?1400:11000,Y:mobil?3:5,Z:q.otZ,dip:.9,tohum:317,kuru:H.kis?.6:H.guz?.5:.22,parlak:yag?1.15:1.7,yer:(i,r)=>{const x=-88+r()*128,z=26+Math.pow(r(),.62)*22.5;return[x,z,.075+.065*r()]}});for(const o of q.sc.children.slice(s0)){q.sc.remove(o);K.add(o)}}
 }
 function kare(q,s,g,uc){if(uc){if(q.otZ)q.otZ.value=g;if(q.tulT){q.tulT.value=g;q.tulum.rotation.y=.35+.10*sh(g*.6)}if(q.hiz9)for(const [k,x,h] of q.hiz9)k.position.x=x+h*(s-10.9);if(q.kulI)q.kulI.visible=(g%1.4)<.7}else if(q.gorev)q.gorev.kare(g,0)}
 return{apron,cevre,kare}})();
/* ===== UÇAK (30.12.2026): atın boksuyla uçağa yüklenmesi ve kalkış. Model kendimizin (gorsel3/tribun/ucak.py); kuyruk, motor halkası ve kanat ucu ekürinin rengindedir. ===== */
const UCAK=(()=>{
 let A=null,istek=0,pk=null;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,DM=DISMEKAN,{yigin,kutu,geo}=AHIR.ins,{culKur,dip,hava}=NAKIL.ins;
 const O=1.2,YER=4.56,KX=-9.48,PZ=3.76,S9={kalk:[.7,5.2],kay:[5.5,8.1],kapi:[8.3,10.2],ucus:10.9,son:19.4},AG9=['jak','fistik','servi','kavak'];
 function paket(){return pk||(pk=(async()=>{if(!(window.UCAK9&&window.UCAK9.ucak))await new Promise((ok,ret)=>{const s=document.createElement('script');s.src='./ucak-v1.js?v=1';s.onload=ok;s.onerror=()=>ret(new Error('ucak'));document.head.append(s)});const e=await safkanAc(window.UCAK9.ucak);delete window.UCAK9.ucak;return e})().catch(e=>{pk=null;throw e}))}
 function malzeme(q){const {T,L9}=q,m=new T.MeshStandardMaterial({color:0xffffff,roughness:.6,metalness:0});m.envMapIntensity=1;
  m.onBeforeCompile=s=>{s.uniforms.cA={value:new T.Color(L9.a)};s.uniforms.cB={value:new T.Color(L9.b)};s.uniforms.uKO={value:new T.Vector3(0,q.M.yU,q.M.zU)};
   s.vertexShader='attribute vec4 aRen,aEk;varying vec4 vRen,vEk;varying vec3 vYe;uniform vec3 uKO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRen=vec4(pow(aRen.rgb,vec3(2.2)),aRen.a);vEk=aEk;vYe=position;if(aEk.z>.0607&&aEk.z<.0647){vYe+=uKO;vEk.x=1.;}if(aEk.z>.0647&&aEk.z<.0686)vEk.x=max(vEk.x,.62);');
   s.fragmentShader='varying vec4 vRen,vEk;varying vec3 vYe;uniform vec3 cA,cB;\n'+DM.GUR+'float cz9(float d,float w){float f=fwidth(d);return 1.-smoothstep(w-f,w+f,abs(d));}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float yv9=vEk.z*255.,cam9=step(19.5,yv9)*step(yv9,20.5);vec3 rn=vRen.rgb;float pr9=vRen.a;
 if(yv9>11.5&&yv9<12.5)rn=cA;else if(yv9>13.5&&yv9<14.5)rn=cB;
 if(yv9>14.5&&yv9<16.5){float x=vYe.x,y=vYe.y-4.35,wx=x+17.;
  float ka=smoothstep(-.93,-.97,y);rn=mix(rn,vec3(.36,.385,.405),ka);
  float g=-.95+3.5*smoothstep(9.,24.5,x),f=fwidth(y)+.004;float al=smoothstep(g+f,g-f,y)*step(x,30.);rn=mix(rn,cA,al*smoothstep(9.,9.6,x));rn=mix(rn,cB,smoothstep(.07+f,.07-f,abs(y-g-.13))*smoothstep(9.2,12.,x));
  /* kokpit camları, kapı izleri, kaplama birleşimleri */
  float on=1.28+.95*max(0.,y-.30),c9=smoothstep(on-.02,on+.02,wx)*smoothstep(2.62,2.58,wx)*smoothstep(.33,.36,y)*smoothstep(.93+.0*x,.90,y);c9*=1.-max(cz9(abs(vYe.z)-.0,.035),max(cz9(wx-1.98,.03),cz9(abs(vYe.z)-.62-.12*(wx-1.4),.03)));rn=mix(rn,vec3(.010,.013,.018),c9);pr9=mix(pr9,.06,c9);
  float kp=0.;for(int i=0;i<2;i++){float k0=i==0?4.6:34.2,yy=i==0?0.:.42;vec2 d=abs(vec2(wx-k0,y-.42-yy))-vec2(.42,.92);float e=max(d.x,d.y);kp=max(kp,cz9(e,.014));}rn*=1.-.62*kp;
  float pn=cz9(mod(wx,2.35)-1.17,.006)+cz9(abs(y)-.62,.004);rn*=1.-.10*min(1.,pn)*(1.-c9);rn*=.965+.05*gur10(vec2(x*.7,y*2.+vYe.z));}
 diffuseColor.rgb*=rn*mix(1.,.72+.28*vEk.x,1.-cam9);`).replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(pr9,.05,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=vEk.y;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n if(yv9>2.5&&yv9<3.5)totalEmissiveRadiance+=vec3(1.,.93,.80)*1.3;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse*=vEk.x;reflectedLight.indirectSpecular*=mix(vEk.x,1.,cam9*.6);')};m.customProgramCacheKey=()=>'ucak1';return m}
 const zemin=(q,pist)=>{const {T,std}=q,H=q.H,m=std(H.yag?0x6b6e70:0x9a9c9a,{roughness:H.yag?.38:.92});m.userData.karAz=pist?.60:.50;m.envMapIntensity=H.yag?.9:.55;
  m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vYr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYr=(modelMatrix*vec4(position,1.)).xz;');
   s.fragmentShader='varying vec2 vYr;\n'+DM.GUR+'float ser(float x,float a,float b){float w=fwidth(x)+.004;return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}\n'+s.fragmentShader.replace('#include <color_fragment>',pist?`#include <color_fragment>
 {vec2 p=vYr;float g=gur10(p*vec2(.35,2.2)),k=gur10(p*vec2(.05,.5));diffuseColor.rgb*=.46+.14*g+.10*k;float iz=smoothstep(5.2,2.6,abs(abs(p.y)-3.6))*(.55+.45*gur10(p*vec2(.06,3.)));diffuseColor.rgb*=1.-.45*iz;
  float c=ser(abs(p.y),14.2,14.8)+ser(p.y,-.45,.45)*ser(mod(p.x,30.),0.,18.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.80,.77),clamp(c,0.,1.)*.86);}`:`#include <color_fragment>
 {vec2 p=vYr;float g=gur10(p*.8),h=gur10(p*3.7),k=gur10(floor(p/6.)*3.1+.5);diffuseColor.rgb*=.74+.16*g+.08*h+.10*k;vec2 d=abs(fract(p/6.)-.5)*6.;float dz=smoothstep(2.955,2.985,max(d.x,d.y));diffuseColor.rgb*=1.-.45*dz;
  float yg=smoothstep(.62,.80,gur10(p*.42+9.))*smoothstep(12.,2.,length(p-vec2(-1.,7.)));diffuseColor.rgb*=1.-.35*yg;
  float sr=ser(p.y,-.10,.10)*ser(p.x,-60.,-13.),kr=ser(abs(p.y),23.0,23.18)*ser(p.x,-26.,34.)+ser(p.x,-26.,-25.82)*ser(abs(p.y),0.,23.18);float ks=step(.5,fract((p.x+p.y)*.25));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.52,.05),sr*.85);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.80,.80,.78),vec3(.60,.06,.05),ks),clamp(kr,0.,1.)*.80);
  float by=ser(p.y,9.0,9.12)*ser(p.x,-40.,20.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.80,.78),by*.8);}`)};m.customProgramCacheKey=()=>'ucak-z'+(pist?1:0);return m};
 function kur(kap,ku,P,o){
  const B=HALKA.temel(kap,ku),{T,sc,ren,mobil,S,D:TD,golge,put,std,tex}=B;B.yular();const H=hava(o.sehirNo),q={...B,o,H,kisi:null,at:null,k0:null};ren.toneMappingExposure=H.yag?1.40:1.0;YAGIS.sar(o.sehirNo);q.yg=YAGIS.kur(q,{sehir:o.sehirNo,alan:[-16,14,-6,12],kutu:[44,16,40],adet:1700});
  const a=new T.Color(G.silk1||'#0f4a33'),b=new T.Color(G.silk2||'#f2f2ee'),lum=c=>{const x=c.getRGB({},T.SRGBColorSpace);return .3*x.r+.59*x.g+.11*x.b},hx=c=>'#'+c.getHexString(),la=lum(a),A2=la>.86?new T.Color(lum(b)>.86?0x1c2f4a:b):a,B2=la>.86?a:Math.abs(la-lum(b))<.10?new T.Color(la>.5?0x1c2530:0xf2f2ee):b;q.L9={a:hx(A2),b:hx(B2)};
  const yon=.62,el=H.yag?.95:.72;q.dome=DM.gok(q,P.D,H.gok,yon,{zemin:H.yag?0x55575a:0x8c8b86,zeminGuc:H.yag?.7:.85,gokGuc:H.yag?1.55:1.25,gunes:H.yag?0:42,ufuk:H.yag?0x5d6660:0x6d7a55});q.dagM=DM.dag(q,P.D,o.sehirNo||0,H.yag?0xa9adb2:0xbfd0de,H.yag?.35:.05);sc.fog=new T.Fog(H.yag?0xa9adb2:0xc3d3df,90,H.yag?260:520);
  const ana=q.ana=new T.DirectionalLight(H.yag?0xe9eef5:0xfff0d6,H.yag?1.15:3.3);q.gun=new T.Vector3(Math.sin(yon)*Math.cos(el),Math.sin(el),Math.cos(yon)*Math.cos(el));ana.castShadow=true;ana.shadow.mapSize.set(mobil?2048:4096,mobil?1024:2048);Object.assign(ana.shadow.camera,{left:-27,right:27,top:15,bottom:-15,near:2,far:120});ana.shadow.bias=-.0005;ana.shadow.normalBias=.03;ana.shadow.radius=H.yag?8:2.5;sc.add(ana,ana.target,new T.HemisphereLight(H.yag?0xdfe5ec:0xcfe0f2,0x77736a,H.yag?.75:.5));
  /* uçak, yükleyici, boks */
  q.M=P.e.H.A;const g=TRB11.geo(T,P.e),m=q.mz=malzeme(q),par=(ad,k,ayri)=>{const x=golge(new T.Mesh(g[ad],m));k.add(x);return x};
  const u=q.ucak=new T.Group;sc.add(u);const ic=q.ic=new T.Group;ic.scale.setScalar(O);u.add(ic);par('govde',ic);q.takim=par('takim',ic);const M=P.e.H.A;q.kapi=new T.Group;q.kapi.position.set(0,M.yU,M.zU);ic.add(q.kapi);par('kapi',q.kapi);
  /* gövde yazısı: silindir parçasına oturur */
  {const n=14,R=M.R+.012,x0=-5.5,L=8.2,a0=.045,a1=.515,ps=[],nr=[],uv=[],ix=[];for(let j=0;j<=n;j++){const w=a0+(a1-a0)*j/n;for(let i=0;i<2;i++){ps.push(x0+i*L,M.YC+R*Math.sin(w),R*Math.cos(w));nr.push(0,Math.sin(w),Math.cos(w));uv.push(i,j/n)}if(j){const q0=(j-1)*2;ix.push(q0,q0+1,q0+2,q0+2,q0+1,q0+3)}}
   const y=new T.BufferGeometry;y.setAttribute('position',new T.Float32BufferAttribute(ps,3));y.setAttribute('normal',new T.Float32BufferAttribute(nr,3));y.setAttribute('uv',new T.Float32BufferAttribute(uv,2));y.setIndex(ix);
   const t=tex(1536,192,(c,W,H9)=>{c.clearRect(0,0,W,H9);c.fillStyle=lum(A2)>.62?'#1c2f4a':q.L9.a;c.font='italic 700 176px "ATM Dar","Arial Narrow",Arial';c.textBaseline='middle';c.textAlign='left';c.fillText('AT KARGO',14,H9*.55)});q.yazi=new T.Mesh(y,new T.MeshStandardMaterial({map:t,transparent:true,roughness:.32,metalness:.05,polygonOffset:true,polygonOffsetFactor:-2}));ic.add(q.yazi)}
  const yk=q.yuk=new T.Group;yk.position.set(KX,0,PZ);sc.add(yk);par('arac',yk);q.plat=new T.Group;yk.add(q.plat);par('plat',q.plat);
  q.boks=new T.Group;sc.add(q.boks);{const x=par('boks',q.boks);x.scale.y=.94}
  const cel=std(0x8d6a14,{roughness:.55,metalness:.1});q.mk=[];for(const z of [-.86,.86])for(let k=0;k<4;k++)q.mk.push([golge(put(new T.CylinderGeometry(.062,.062,1,8),cel)),z,k]);
  /* apron */
  const ap=q.apron=new T.Group;sc.add(ap);{const p=put(new T.PlaneGeometry(260,190),zemin(q,0),0,0,-10,ap);p.rotation.x=-pi/2;p.receiveShadow=true}
  const duv=std(0xc9cdcf,{roughness:.62,metalness:.15}),koyu=std(0x5b6469,{roughness:.6,metalness:.2}),cam=std(0x1f2d38,{roughness:.12,metalness:.3}),yg=yigin(),y2=yigin(),y3=yigin();
  kutu(yg,-22,6.2,-62,58,12.4,24,{});kutu(y2,-22,12.9,-62,59,1.0,25,{});for(let i=0;i<4;i++)kutu(y2,-43+i*14,4.6,-49.9,12.2,9.0,.3,{});for(let i=0;i<4;i++)for(let j=0;j<4;j++)kutu(y3,-47+i*14+j*2.7,7.6,-49.6,2.2,1.4,.2,{});
  kutu(yg,34,4.2,-56,46,8.4,16,{});kutu(y3,34,5.9,-47.9,44,2.2,.2,{});kutu(y3,34,2.6,-47.9,44,1.7,.2,{});kutu(y2,34,8.7,-56,47,.7,17,{});
  kutu(yg,72,11,-78,4.6,22,4.6,{});kutu(y3,72,24.2,-78,7.4,3.0,7.4,{});kutu(y2,72,26.1,-78,8.2,.7,8.2,{});kutu(y2,72,22.4,-78,8.0,.6,8.0,{});
  for(const [y,m9] of [[yg,duv],[y2,koyu],[y3,cam]])ap.add(golge(new T.Mesh(geo(T,y),m9),false,true));
  {const t=tex(1024,128,(c,W,H9)=>{c.clearRect(0,0,W,H9);c.fillStyle='#27343c';c.font='700 104px "ATM Dar","Arial Narrow",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('KARGO TERMİNALİ',W/2,H9*.54)});const p=put(new T.PlaneGeometry(20,2.5),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.7}),-22,10.9,-49.7,ap)}
  /* pist ve çayır */
  const ps=q.pist=new T.Group;ps.visible=false;sc.add(ps);{const p=put(new T.PlaneGeometry(900,30),zemin(q,1),0,.02,0,ps);p.rotation.x=-pi/2;p.receiveShadow=true;
   const ot=std(0xffffff,{map:DM.doku(q,P.D,'cim9'),roughness:1});ot.envMapIntensity=.5;ot.onBeforeCompile=s=>{s.vertexShader='varying vec2 vYr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvYr=(modelMatrix*vec4(position,1.)).xz;');s.fragmentShader='varying vec2 vYr;\n'+DM.GUR+s.fragmentShader.replace('#include <map_fragment>',` {vec2 p=vYr;vec3 t=mix(vec3(1.),texture2D(map,p/3.1).rgb*4.7,.8);float a=gur10(p*.03+3.),b=gur10(p*.17);diffuseColor.rgb*=t*mix(vec3(.066,.105,.026),vec3(.105,.135,.040),a)*(.8+.35*b);}`)};ot.customProgramCacheKey=()=>'ucak-ot';const c=put(new T.PlaneGeometry(2700,2200),ot,0,-.02,-40,ps);c.rotation.x=-pi/2;c.receiveShadow=true;
   const l=new T.MeshBasicMaterial({color:0xfff2cf}),I=new T.InstancedMesh(new T.SphereGeometry(.13,6,5),l,60),x=new T.Object3D;for(let i=0;i<60;i++){x.position.set(-290+i*20,.22,i%2?15.6:-15.6);x.updateMatrix();I.setMatrixAt(i,x.matrix)}ps.add(I)}
  const r=B.rasgele(77),n=(a,b)=>a+(b-a)*r(),ag=(t,k,z0,z1,b0,b1)=>DM.agac(q,P.D,t,Array.from({length:k},()=>[n(-190,190),n(z0,z1),n(b0,b1),n(0,6),r()]),{kis:H.kis,guz:H.guz,parlak:H.yag?1.0:1.5,kap:ap});ag('jak',22,-150,-96,9,14);ag('kavak',20,-160,-110,13,18);ag('fistik',14,-130,-92,8,11);
  try{MEYDAN9.apron(q,ap,g,malzeme);MEYDAN9.cevre(q,ps,P,g,malzeme,zemin(q,0))}catch(e){console.warn('Havalimanı',e)}
  YAGIS.ort(q,{muaf:[q.ucak,q.yuk,q.boks,...q.mk.map(x=>x[0])]});
  /* seyis platformda */
  q.sey=S.seyis({g:S.geo(TD.H.seyis.g,TD),J:TD.H.seyis.J,m:B.kisiM(G.silk1||'#0f4a33')});q.seyK=new T.Group;q.seyK.add(q.sey.kok);sc.add(q.seyK);golge(q.sey.ag);
  return q}
 async function kisiKur(q){const g=KISI.temiz(sahipGorunus({mine:1},false));try{await KISI.hazirla(g)}catch(e){return}if(A!==q)return;const y=KISI.kur(q.T,g,{ekuri:[G.silk1,G.silk2]}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.add(y.kok);K.position.set(-15.9,-y.taban*y.olc,6.9);q.sc.add(K);q.kisi={K,I:y.I,y,canli:y.canli}}
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;q.ren.setPixelRatio(Math.min(devicePixelRatio||1,q.mobil?1.5:2));q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h}return true}
 function kare(q,t){
  if(!boyut(q))return;const g=t/1000,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;q.t0??=g;const s=q.s9=g-q.t0,uc=s>=S9.ucus,as=q.cam.aspect,dar=as<1.35;
  /* platform, boks, kapı */
  const h=kar(1.25,YER,ara(...S9.kalk,s)),kz=ara(...S9.kay,s),bz=kar(PZ,-.40,kz),kp=ara(...S9.kapi,s);q.plat.position.y=h;q.kapi.rotation.x=-(1-kp)*2.35;
  q.boks.position.set(KX+.25,h+.01,bz);const bv=kp<1;q.boks.visible=!uc&&bv;
  for(const [o,z,k] of q.mk){const y0=.95,y1=h-.34,ym=(y0+y1)/2,e=Math.floor(k/2),a=k%2?1:-1,ya=e?ym:y0,yb=e?y1:ym,w=2.55*Math.sqrt(Math.max(.05,1-Math.pow((yb-ya)/5.4,2)));q.b9.set(KX-a*w,ya,PZ+z);q.e9.set(KX+a*w,yb,PZ+z);q.kay9(o,q.b9,q.e9)}
  if(q.at){const o=q.at;q.atG.visible=!uc&&bv;q.atG.position.set(KX+.30,h+.17,bz);const hr=1-.6*kz;o.a.poz({faz:.22,w:0,yur:.33,t:g,guc:0,ter:0,hiz:0,ekle:{boyun1:-.02+.05*Math.sin(g*.45),boyun2:.03*Math.sin(g*.31),kafa:.06*Math.sin(g*.62)},yan:{boyun1:.10*Math.sin(g*.37)*hr,kafa:.20*Math.sin(g*.29+1)*hr}})}
  /* seyis: yükselirken atın başında, boks girerken kenarda bekler */
  {const k=q.seyK,ge=ara(S9.kay[0]-.3,S9.kay[0]+.9,s);k.visible=!uc;k.position.set(KX-2.32-.45*ge,h+.005,PZ+.42+.45*ge);k.rotation.y=pi/2+.55*ge;const el=1-ge;q.sey.dur({t:g,o:2.2,gov:[.03,.01],bas:[-.16+.10*Math.sin(g*.4),.02],R:{h:[kar(-.24,-.10,el),kar(.98,1.42,el),kar(.12,.46,el)],y:[-.8,-.7,-.4],av:[.4,-.4,el]},L:{h:[.22,.96,.14],y:[.8,-.8,-.3],av:[-.4,-.4,0]}})}
  if(q.kisi){const y=q.kisi;y.K.visible=!uc;y.r=Math.atan2(KX-y.K.position.x,PZ-y.K.position.z);y.K.rotation.y=y.r;const el=ara(S9.kapi[0]+.2,S9.kapi[0]+.8,s),sl=Math.sin(g*7)*.10*el;y.I.dur({t:g,o:.4,gov:[.03*Math.sin(g*.4),-.01],bas:[.05*Math.sin(g*.5),-.10*ara(1,4.5,s)],...(el?{R:{h:[-.24-.24*el+sl,kar(.98,1.84,el),kar(.10,.24,el)],y:[-1,-.35,-.25],av:[0,.1,1]}}:{})});y.canli.gul.value=.4+.5*el;const c=(g*.27)%1;y.canli.kap.value=c<.045?Math.sin(c/.045*pi):0}
  q.apron.visible=!uc;q.pist.visible=uc;if(q.yg&&q.yg.H)q.yg.H.visible=!uc;q.dagM.scale.setScalar(uc?2.9:1);{const y=q.H.yag;q.sc.fog.near=uc?(y?130:220):90;q.sc.fog.far=uc?(y?620:1250):y?260:520}q.yuk.visible=!uc;for(const o of q.mk)o[0].visible=!uc;
  /* kalkış: hızlanır, burun kalkar, tırmanır */
  let ux=0,uy=0,ac=0;if(uc){const w=s-S9.ucus,v0=52,iv=3.2;ux=118-v0*w-.5*iv*w*w;const kl=Math.max(0,w-3.1);ac=.20*yum(kl/1.7);uy=kl>1.0?.5*3.4*Math.pow(kl-1.0,2)+.6*(kl-1.0):0;q.takim.visible=true;q.takim.scale.y=1}
  const PV=4.1;q.ucak.position.set(ux+PV,uy,0);q.ucak.rotation.z=-ac;q.ic.position.set(-PV,0,0);
  /* kamera */
  let P9;const KM=(px,py,pz,bx,by,bz,f)=>[px,py,pz,bx,by,bz,f];
  if(uc){const e=ara(S9.ucus,S9.son,s);const uz=Math.hypot(ux+26,dar?60:50),f=Math.atan((dar?34:21)/uz)*2*180/pi;P9=KM(-26,2.3,dar?60:50,ux*.97-1.5,6.6+uy*.96+uz*.012,0,Math.max(dar?20:15,Math.min(dar?58:40,f)))}
  else if(s<S9.kay[0]-.2){const e=ara(-.6,3.4,s),e2=ara(.4,S9.kay[0],s);P9=dar?KM(kar(-24,-19.5,e),2.0,kar(24,16.5,e),kar(-7.5,-9.6,e),kar(3.6,4.3,e2),kar(0,2.6,e),50):KM(kar(-28.5,-18.9,e),kar(1.9,2.4,e),kar(22.5,14.2,e),kar(-5.2,-9.0,e),kar(4.4,4.4,e2),kar(-.6,2.0,e),kar(42,34,e))}
  else if(s<S9.kapi[0]+.1){const e=ara(S9.kay[0]-.2,S9.kapi[0],s);P9=dar?KM(-15.6,6.4,14.0,-9.4,5.6,1.4,44):KM(kar(-15.4,-14.6,e),kar(6.0,5.7,e),kar(12.6,11.2,e),-9.1,5.75,1.2,kar(31,28,e))}
  else{const e=ara(S9.kapi[0],S9.ucus,s);P9=dar?KM(-27,2.0,26,-7,5.0,0,52):KM(kar(-27.5,-29.5,e),1.9,kar(21,23,e),kar(-6.5,-4.5,e),5.2,0,kar(38,40,e))}
  const bol=uc?3:s<S9.kay[0]-.2?0:s<S9.kapi[0]+.1?1:2;if(!q.k0||q.bol!==bol){q.k0=P9.slice();q.bol=bol}const k=q.k0,yk=uc?1:1-Math.pow(.90,dt*60);for(let i=0;i<7;i++)k[i]+=(P9[i]-k[i])*(q.sabit?1:yk);q.cam.fov=k[6];q.cam.near=.4;q.cam.far=1600;q.cam.updateProjectionMatrix();q.cam.position.set(k[0]+(uc?0:.05*Math.sin(g*.23)),k[1]+(uc?.02*Math.sin(g*11)*Math.exp(-Math.abs(ux+26)/40):.03*Math.sin(g*.31)),k[2]);q.cam.lookAt(k[3],k[4],k[5]);
  const mx=uc?ux:-6;q.ana.target.position.set(mx,uc?Math.min(6,uy*.5):0,0);q.ana.position.copy(q.gun).multiplyScalar(60).add(q.ana.target.position);
  MEYDAN9.kare(q,s,g,uc);ses(q,s,ux,uy);if(q.bil)q.bil(s,uc);q.ren.render(q.sc,q.cam);if(s>S9.son&&!q.bitti){q.bitti=true;if(q.cb)q.cb()}}
 /* motor sesi: süzülmüş gürültü, uçak kameranın önünden geçerken yükselir */
 function ses(q,s,ux,uy){if(MUTE||q.sessiz)return;try{if(!q.sn){const c=sfx.ctx??=sesYeni();if(c.state!=='running')return;const n=c.createBufferSource(),b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;n.buffer=b;n.loop=true;const f=c.createBiquadFilter(),l=c.createBiquadFilter(),v=c.createGain();f.type='bandpass';f.frequency.value=260;f.Q.value=.6;l.type='lowpass';l.frequency.value=900;v.gain.value=0;n.connect(f).connect(l).connect(v).connect(c.cikis9||c.destination);n.start();q.sn={c,n,f,l,v}}
  const {c,f,l,v}=q.sn,uc=s>=S9.ucus,uz=uc?Math.hypot(ux+26,54,uy):60,gu=uc?.34*Math.min(1,58/uz)*(1-ara(S9.son-1.2,S9.son+.2,s)):.030+.02*ara(8,10.6,s);v.gain.setTargetAtTime(gu,c.currentTime,.12);f.frequency.setTargetAtTime(uc?(ux>-26?620:380):240,c.currentTime,.5);l.frequency.setTargetAtTime(uc?kar(4200,1500,Math.min(1,uz/260)):700,c.currentTime,.2)}catch(e){q.sessiz=true}}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Uçak',e);const c=q.cb;kapat();if(c)c()}};q.raf=requestAnimationFrame(f)}
 async function ac(kap,o){kapat();const no=++istek,H=hava(o.sehirNo),mob=getGrade()<2,F=['cim9',H.gok,DM.DAG[o.sehirNo||0][0],...DM.agacDosya(AG9,H.kis,mob)],pp=Promise.all([paket(),DM.topla(F)]).then(([e,D])=>({e,D})).catch(e=>(console.warn('Uçak dosyası',e),null)),ku=await HALKA.bekle(kap,()=>no===istek),P=await pp;if(!ku||!P||no!==istek||!kap.isConnected)return false;
  try{await document.fonts.load('700 60px "ATM Dar"')}catch(e){}let q;try{q=kur(kap,ku,P,o);const a=q.atYap(o.i);a.k.visible=true;q.atG=new q.T.Group;q.sc.add(q.atG);q.sc.remove(a.k);q.atG.add(a.k);a.k.rotation.y=-pi/2;q.at=a;a.cul=culKur(q,a.a);const c=new q.T.Color(q.L9.a),U=a.a.parca[0].material.userData.u;if(U&&U.uBan)U.uBan.value.set(c.r,c.g,c.b,1)}catch(e){console.warn('Uçak',e);return false}
  q.bil=o.bil;q.cb=o.cb;A=q;kap.prepend(q.cv);boyut(q);kisiKur(q);
  /* ilk karede takılmasın: iki bölüm de önce bir kez çizilir */
  try{q.pist.visible=q.apron.visible=true;q.ren.compile(q.sc,q.cam)}catch(e){}dongu(q);return true}
 function kapat(){istek++;const q=A;A=null;if(!q)return;q.kapandi=1;try{if(q.gorev)q.gorev.at();if(q.sn){q.sn.v.gain.setTargetAtTime(0,q.sn.c.currentTime,.08);setTimeout(()=>{try{q.sn.n.stop()}catch(e){}},400)}}catch(e){}try{if(q.at)q.at.a.at();if(q.kisi)q.kisi.y.at()}catch(e){}q.at=null;q.sira=null;HALKA.bosalt(q)}
 return{ac,kapat,acik:()=>!!A,sahne:()=>A,kare:(s)=>{const q=A;if(q){q.sabit=true;q.t0=0;q.gs=s-.016;kare(q,s*1000)}},SURE:S9}})();
window.UCAK=UCAK;
/* perde: atın uçağa binişi ve kalkışı; istenince geçilir, 3 boyut kapalıysa hiç açılmaz */
function ucakGoster(i,alt,sonra){
 if(window.__toplu||typeof G==='undefined'||!G||G.view3d===false||getGrade()<1||!window.THREE||document.getElementById('ucP')){if(sonra)sonra();return}
 const e=document.createElement('div');e.id='ucP';e.setAttribute('role','dialog');e.setAttribute('aria-label','Uçağa yükleme');e.innerHTML='<div class="ucS bekle"></div><div class="ucY"><div><b></b><span></span></div><button type="button">Geç</button></div>';
 const at=HORSES[i][0],b=e.querySelector('b'),a=e.querySelector('span'),d=e.querySelector('button'),odak=document.activeElement;b.textContent=at+' uçağa alınıyor';a.textContent=alt||'';let bitti=false,bol=0,kpt=false;
 const bit=()=>{if(bitti)return;bitti=true;removeEventListener('keydown',tus,true);UCAK.kapat();e.classList.add('git');setTimeout(()=>e.remove(),260);try{odak&&odak.isConnected&&odak.focus()}catch(x){}try{if(kpt){if(G.tab===17)hrAc();else if(G.tab===1)ahAc()}}catch(x){}if(sonra)sonra()},tus=x=>{if(x.key==='Escape'){x.stopPropagation();bit()}};
 d.onclick=bit;addEventListener('keydown',tus,true);document.body.append(e);d.focus();try{AHIR.kapat();NAKIL.kapat();kpt=true}catch(x){}
 const S9=UCAK.SURE;UCAK.ac(e.querySelector('.ucS'),{i,sehirNo:amrMi()?0:haraAna()%10,bil:(s,uc)=>{const k=uc?3:s>S9.kapi[0]?2:s>S9.kay[0]?1:0;if(k!==bol){bol=k;b.textContent=[at+' uçağa alınıyor','Boks uçağa giriyor','Kapı kapanıyor',at+' yola çıktı'][k]}},cb:()=>{d.textContent='Devam';setTimeout(bit,900)}}).then(ok=>{if(!ok)bit();else e.querySelector('.ucS').classList.remove('bekle')})}
/* ===== PADOKTA JOKEYLE KONUŞMA, 3B (28.12.2026-5) =====
   Eyerleme bölmesinin (TERBOX) üstüne kurulur: at eyerli ve numaralı, sahibin karşısında jokey durur. Formasının ve kaskının deseni atın yarışta taşıdığı formanın aynısıdır.
   Jokey konuşurken eliyle anlatır, dinlerken kırbacını iki eliyle tutar, karar verilince kaskına dokunup selam verir. ===== */
/* kadın jokey adları (iki kadroda geçenler) */
function jokKadinMi(ad){return /^(EMMA|OLIVIA|KATIE|ROSIE|JULIE|HANNAH|GRACE|LUCY|SARAH|ANNA|MARIA|SOFIA|CHLOE|ALICE|JANE|LAURA|AMY|NINA|RUTH|HELEN|CLARA|EMILY|MEGAN)\b/i.test(ad||'')}
const TALS=(()=>{
 const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,kar3=(a,b,t)=>[kar(a[0],b[0],t),kar(a[1],b[1],t),kar(a[2],b[2],t)];
 /* koşudaki atın aynısı: eyer, kolan, dizgin, numara örtüsü; binicisi yok */
 function eyerli(q,o){const T=q.T,h9=hashStr(HORSES[o.i][0])>>>0,a=q.S.yap({no:o.no||1,...atGorunum(o.i),forma:G.silk1||'#0f4a33',forma2:G.silk2||'#f2c500',desen:G.desen||4,kask:h9%6,ortu:['#ffcf2b','#112138'],buyuk:!q.mobil,yakin:!q.mobil,kapuson:null,post:false,bandaj:null,bandajArka:false}),k=new T.Group;
  a.ayrinti(q.LV);for(const m of a.parca)q.golge(m);
  /* takımın içindeki binici ve kırbaç çıkarılır; eyer, kolan, başlık ve örtü kalır */
  {const e=a.parca[1].geometry,g=e.clone(),b0=q.S.ix.bkok,si=e.attributes.skinIndex.array,sw=e.attributes.skinWeight.array,x=e.index.array,y=[];for(let i=0;i<x.length;i+=3){let ok=true;for(let j=0;ok&&j<3;j++){const v=x[i+j];let b=0;for(let c=1;c<4;c++)if(sw[v*4+c]>sw[v*4+b])b=c;if(si[v*4+b]>=b0)ok=false}if(ok)y.push(x[i],x[i+1],x[i+2])}g.setIndex(y);g.boundingSphere=e.boundingSphere;
   /* yakından bakılınca örtünün eteği yer yer tüyün içine giriyordu: örtü bir santim dışarı alınır */
   const P=Float32Array.from(e.attributes.position.array),N=e.attributes.normal.array,u=e.attributes.uv.array,nk=N instanceof Float32Array?1:N instanceof Int8Array?127:32767;for(let i=0;i<P.length/3;i++)if(u[2*i]<.401&&u[2*i+1]>.645){const k=.006+.012*yum((u[2*i+1]-.70)/.25);for(let c=0;c<3;c++)P[3*i+c]+=N[3*i+c]/nk*k}g.setAttribute('position',new T.BufferAttribute(P,3));a.parca[1].geometry=g;q.takG=g}
a.kok.scale.setScalar(a.olc);k.add(a.kok);k.rotation.y=-pi/2;q.sc.add(k);q.formaD=a.parca[1].material.map;return{i:o.i,a,k}}
 /* jokeyin yüzü adından gelir: aynı jokey hep aynı kişidir */
 function gorunus(j){const h=hashStr(JOCKEYS[j][0]+'yuz')>>>0,r=k=>((Math.imul(h^k*0x9E3779B1,0x85EBCA6B)>>>9)%1000)/1000,ap=JOCKEYS[j][5]==='AP',f={};['kafaEn','yuzDolgun','ceneEn','ceneCik','elmacik','burunBoy','burunEn','burunKemer','gozBoy','kasYer','agizEn','dudak','kulak'].forEach((k,i)=>{f[k]=(r(i+3)-.5)*1.1});f.yuzDolgun=-.35-r(20)*.5;f.elmacik=.2+r(21)*.5;
  if(h===627090556)return{c:'e',y:.46,k:-.92,m:.5,b:-1,t:2.25,s:'ucnum',sr:'#120e0c',sk:'kirli',kb:3,gz:0,u:'esofman',g:'#ffffff',a:'binici',ar:'#f3f1ea',p:'cizme',pr:'#141318',h:'yok',l:'yok',f:{kafaEn:-.30,yuzDolgun:-.78,ceneEn:.10,ceneCik:.15,elmacik:.62,burunBoy:.35,burunEn:.18,burunKemer:.25,gozBoy:-.10,kasYer:-.35,agizEn:.62,dudak:-.18,kulak:.12}};
  /* koşudaki jokeyle aynı kişi: yüz tipi, ten, saç ve sakal aynı tohumdan (atlar.js jokeyTip) okunur; üstüne kişiye özgü küçük farklar gelir */
  const q=i=>((Math.imul(h^i*0x9E3779B1,0x85EBCA6B)>>>9)%1000)/1000,us=typeof AMR!=='undefined'&&AMR.on,kad=jokKadinMi(JOCKEYS[j][0]),yuz=kad?(q(40)<.6?4:11):us&&q(41)<.36?(q(41)<.18?5:6):[0,1,2,3,7,8,9,10][Math.floor(q(42)*8)],yas=yuz===8;
  const TP={1:{ceneEn:.6,ceneCik:.5,burunKemer:.65,burunBoy:.3,yuzDolgun:-.85,elmacik:.75,kulak:.4,kasYer:-.3},2:{kafaEn:.6,yuzDolgun:.05,ceneEn:.25,ceneCik:-.4,yanak:.6,burunEn:.6,burunBoy:-.35,dudak:.5,gozBoy:.25},3:{kafaEn:-.75,ceneCik:.35,burunBoy:.7,burunKemer:.4,agizEn:-.4,yuzDolgun:-.75,alin:.5,kulak:.45,kasAci:.3},4:{burunBoy:-.35,burunUc:.4,dudak:.55,gozBoy:.4,kafaEn:-.2},5:{burunEn:.9,dudak:.95,agizEn:.35,elmacik:.45,burunKemer:-.5,ceneCik:.2},6:{gozEgim:.5,gozBoy:-.45,elmacik:.7,burunKemer:-.5,kafaEn:.5,burunBoy:-.2},7:{burunEn:.6,dudak:.55,agizEn:.45,ceneEn:.5,elmacik:.6,kasYer:-.35,yuzDolgun:-.45},8:{yuzDolgun:-.25,burunBoy:.45,kulak:.7,agizEn:.2,kasYer:-.45,dudak:-.5,burunEn:.3},9:{burunKemer:1,burunUc:-.6,burunBoy:.55,ceneCik:-.45,yuzDolgun:-.65,agizEn:.25,gozAra:-.3},10:{burunUc:.85,burunKemer:-.7,burunBoy:-.45,ceneEn:.65,kafaEn:.4,dudak:-.45,ceneCik:.35,kasAci:-.3},11:{gozEgim:.45,gozBoy:-.1,burunBoy:-.4,dudak:.4,kafaEn:.15,yanak:.3}}[yuz]||{ceneEn:.1};
  const F9={};['kafaEn','yuzDolgun','ceneEn','ceneCik','elmacik','yanak','burunBoy','burunEn','burunKemer','burunUc','gozBoy','gozEgim','gozAra','kasYer','kasAci','agizEn','dudak','alin','kulak'].forEach((k,i)=>{F9[k]=Math.max(-1,Math.min(1,(TP[k]??(k==='yuzDolgun'?-.55:k==='elmacik'?.3:0))+(r(80+i)-.5)*.62))});
  const t0=(1.7+1.5*q(22)-1.7)/1.5,ti=yuz===5?5+Math.floor(q(43)*3):Math.min(4,Math.floor(t0*4.4+(yuz===7?.8:0))),kr=q(23)<.4,se=q(45),sk=kad||ap&&!kr?'yok':kr?'kirli':se<.30?(q(46)<.5?'top':'kirli'):q(47)<.10?'biyik':'yok';
  return{c:kad?'k':'e',y:yas?.70+.10*r(1):ap?.10+.08*r(1):.18+.38*r(1),k:-.80-.2*r(2),m:.5,b:-1,t:[.7,1.35,2.0,2.7,3.4,4.2,5.0,5.7][ti],s:'ucnum',sr:yas&&q(44)<.6?'#8d8a86':yuz===5||yuz===6?'#120e0c':['#14100e','#2a1a11','#4a2c1a'][h%3],sk,kb:1+h%4,gz:yuz===5||yuz===6||yuz===7?0:r(24)<.66?0:1+Math.floor(r(25)*3),u:'esofman',g:'#ffffff',a:'binici',ar:'#f3f1ea',p:'cizme',pr:'#141318',h:'yok',l:'yok',gul:.02+.30*r(70),f:F9}}
 /* gömleği yarış formasına çevirir: gövdenin ve kolların deseni koşudaki dokudan okunur */
 function forma(q,y){const T=q.T,I=y.I,J=k=>I.S[I.sx[k]],dk=q.formaD;y.kok.traverse(o=>{if(!/^(gomlek|kazak|esofman)$/.test(o.name)||!o.isMesh)return;const g=o.geometry,p=g.attributes.position.array,si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,n=p.length/3,f=new Float32Array(n*4),e9=new Float32Array(n*3),yk=J('bbas')[1]-.015,yb=J('bkok')[1]+.03,yo=J('bkolL')[1],xo=Math.abs(J('bkolL')[0]);
   /* kol evi: koltuk altından aşağıda kol ile gövdenin arasındaki boşluğun ortası, yukarıda omuza doğru eğilen çizgi */
   const kol=i=>{let k=0;for(let c=0;c<4;c++){const b=si[4*i+c];if(b>=4&&b<=9)k+=sw[4*i+c]/255}return k},NB=30,ga=new Float32Array(NB).fill(0),ka=new Float32Array(NB).fill(9),yd=y=>Math.max(0,Math.min(NB-1,Math.floor((yo+.04-y)/.02)));for(let i=0;i<n;i++){const x=Math.abs(p[3*i]),b=yd(p[3*i+1]);if(kol(i)>.6)ka[b]=Math.min(ka[b],x);else if(kol(i)<.4)ga[b]=Math.max(ga[b],x)}
   const orta=[];for(let b=0;b<NB;b++)if(ka[b]<8&&ga[b]>0&&(yo+.04-b*.02)<yo-.15)orta.push((ka[b]+ga[b])/2);const xk=orta.length?orta.slice(0,6).reduce((a,b)=>a+b,0)/Math.min(6,orta.length):xo+.005,dikis=y=>{const t=yum((yo+.045-y)/.17);return kar(xo+.028,xk,t)};
   for(let i=0;i<n;i++){const x=p[3*i],yy=p[3*i+1],z=p[3*i+2],s=x>0?'L':'R',A=J('bkol'+s),B=J('bonkol'+s),C=J('bel'+s),u1=Math.hypot(A[0]-B[0],A[1]-B[1],A[2]-B[2]),u2=Math.hypot(C[0]-B[0],C[1]-B[1],C[2]-B[2]),alt=yy<B[1],ax=alt?B:A,bx=alt?C:B,L=alt?u2:u1,t=((x-ax[0])*(bx[0]-ax[0])+(yy-ax[1])*(bx[1]-ax[1])+(z-ax[2])*(bx[2]-ax[2]))/(L*L),cx=ax[0]+(bx[0]-ax[0])*t,cz=ax[2]+(bx[2]-ax[2])*t;
    f.set([yy<yo-.17?(kol(i)>.5?.05:-.05):Math.abs(x)-dikis(yy),Math.max(0,Math.min(1,(yk-yy)/(yk-yb))),x,z-J('bgogus')[2]],4*i);e9.set([Math.max(0,Math.min(1,(alt?u1+t*u2:t*u1)/(u1+u2))),(x-cx)*(s==='L'?1:-1),z-cz],3*i)}
   g.setAttribute('aF9',new T.BufferAttribute(f,4));g.setAttribute('aE9',new T.BufferAttribute(e9,3));const m=o.material,e=m.onBeforeCompile,k=m.customProgramCacheKey?m.customProgramCacheKey():'';
   m.onBeforeCompile=(s,r)=>{if(e)e.call(m,s,r);s.uniforms.uF9={value:dk};s.vertexShader='attribute vec4 aF9;attribute vec3 aE9;varying vec4 vF9;varying vec3 vE9;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF9=aF9;vE9=aE9;');
    s.fragmentShader='uniform sampler2D uF9;varying vec4 vF9;varying vec3 vE9;\n'+s.fragmentShader.replace('diffuseColor.rgb=kr*ks.xyz;',`diffuseColor.rgb=kr*ks.xyz;{float g9=atan(vF9.z,-vF9.w)/6.28319+.5,k9=fract(atan(vE9.y,-vE9.z)/6.28319+.5),l9=dot(diffuseColor.rgb,vec3(.3,.59,.11));
  vec3 a9=textureLod(uF9,vec2(clamp(g9,.0006,.9994),(6.+vF9.y*420.)/1024.),0.).rgb,b9=textureLod(uF9,vec2(max(vE9.x*.496,.004),(438.+k9*210.)/1024.),0.).rgb;float w9=max(fwidth(vF9.x),1e-4),s9=smoothstep(-w9,w9,vF9.x);
  diffuseColor.rgb=mix(a9,b9,s9)*mix(1.,clamp(l9/.8,.55,1.1),.7)*(1.-.35*(1.-smoothstep(0.,.0022+w9,abs(vF9.x))));ks.w=.62;}`)};if(m.userData.u)m.userData.u.uP.value.fill(.62);m.customProgramCacheKey=()=>k+'|forma9';m.needsUpdate=true})}
 /* kask: koşudaki kılıfın aynı deseni; siperliği, çene kayışı ve üstüne kaldırılmış gözlüğü */
 function kask(q,y){const T=q.T,I=y.I,p=I.ag.geometry.attributes.position.array,yb=I.S[I.sx.bbas][1];let yu=-9,x0=9,x1=-9;for(let i=0;i<p.length;i+=3)yu=Math.max(yu,p[i+1]);let za=-9,zg=9;for(let i=0;i<p.length;i+=3)if(p[i+1]>yu-.09&&p[i+1]<yu-.03){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);za=Math.max(za,p[i+2]);zg=Math.min(zg,p[i+2])}
  let cy=9,cz=0;for(let i=0;i<p.length;i+=3)if(p[i+2]>za-.035&&p[i+1]<yu-.17&&p[i+1]>yb-.02&&Math.abs(p[i])<.012&&p[i+1]<cy){cy=p[i+1];cz=p[i+2]}if(cy>8){cy=yu-.22;cz=za-.03}
  const G9=new T.Group;G9.matrixAutoUpdate=false;y.kok.add(G9);const mx=(x0+x1)/2,mz=(za+zg)/2,rx=(x1-x0)/2+.019,rz=(za-zg)/2+.021,oy=yu-.098,ry=yu+.021-oy,NU=48,NV=14,ps=[],uv=[],ix=[];
  /* kabuk: önde kaşın üstünde, yanda ve arkada daha aşağıda biter */
  for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const a=i/NU*2*pi,on=Math.cos(a),son=on>0?kar(1.72,1.50,on):kar(1.72,1.98,-on),f=j/NV*son,s=Math.pow(Math.max(0,Math.sin(Math.min(f,pi/2))),.86),asagi=f>pi/2?(f-pi/2):0,c=Math.cos(Math.min(f,pi/2)),dar=1-.10*asagi*asagi;ps.push(mx+Math.sin(a)*rx*s*dar,oy+ry*Math.pow(c,.92)-asagi*.118,mz+on*rz*s*dar);uv.push(.5+.5*i/NU,(432+8+j/NV*206)/1024)}
  for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i;ix.push(a,a+NU+1,a+1,a+1,a+NU+1,a+NU+2)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();const kum=q.std(0xffffff,{map:q.formaD,roughness:.46,side:T.DoubleSide});q.golge(q.put(g,kum,0,0,0,G9));
  /* siperlik */
  {const P=[],U=[],X=[],N=20,on=1.50;for(let i=0;i<=N;i++){const a=(i/N-.5)*1.9,s=Math.pow(Math.sin(on),.86),x=mx+Math.sin(a)*rx*s,z=mz+Math.cos(a)*rz*s,y0=oy+ry*Math.pow(Math.max(0,Math.cos(on)),.92)+.006,u=.052*Math.pow(Math.cos((i/N-.5)*pi),.6);for(const [k,d] of [[0,0],[.5,-.004],[1,-.016]]){P.push(x+Math.sin(a)*u*k*.55,y0+d*(u/.052),z+Math.cos(a)*u*k);U.push(.52+.02*k,(432+16)/1024)}}for(let i=0;i<N;i++)for(let k=0;k<2;k++){const a=i*3+k;X.push(a,a+3,a+1,a+1,a+3,a+4)}const e=new T.BufferGeometry;e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setAttribute('uv',new T.Float32BufferAttribute(U,2));e.setIndex(X);e.computeVertexNormals();q.golge(q.put(e,kum,0,0,0,G9))}
  /* kabuğun kenarı: kılıfın altından görünen kara, pütürlü kask ve şakaktaki yastık */
  const J9=q.S.jokeyTip({jok:hashStr(JOCKEYS[q.o.j]?.[0]+'yuz')>>>0,r:[.5,.5,.5,.5,.5],forma:'#ffffff'}),yer9=(a,f,kal)=>{const s=Math.pow(Math.sin(Math.min(f,pi/2)),.86),c=Math.cos(Math.min(f,pi/2)),as=f>pi/2?f-pi/2:0,dr=1-.10*as*as,nx=Math.sin(a)*s/rx,ny=c/ry,nz=Math.cos(a)*s/rz,l=Math.hypot(nx,ny,nz)||1;return[mx+Math.sin(a)*rx*s*dr+nx/l*kal,oy+ry*Math.pow(Math.max(0,c),.92)-as*.118+ny/l*kal,mz+Math.cos(a)*rz*s*dr+nz/l*kal]},
   ag9=(P,nx,ny,m,ciz=true)=>{const X=[];for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const a=j*nx+i;X.push(a,a+nx,a+1,a+1,a+nx,a+nx+1)}const e=new T.BufferGeometry;e.setAttribute('position',new T.Float32BufferAttribute(P.flat(),3));e.setIndex(X);e.computeVertexNormals();m.side=T.DoubleSide;return q.golge(q.put(e,m,0,0,0,G9),ciz,false)};
  {const kara=q.std(0x101113,{roughness:.55}),P=[],N=49;for(let j=0;j<5;j++)for(let i=0;i<N;i++){const a=i/(N-1)*2*pi,on=Math.cos(a),son=on>0?kar(1.72,1.50,on):kar(1.72,1.98,-on),f=son-.03+[0,.05,.10,.115,.10][j]*(on>.2?1:.8);P.push(yer9(a,f,[-.004,-.003,-.004,-.009,-.016][j]))}ag9(P,N,5,kara)}
  /* gözlük kaskın üstünde: bombeli cam, burun oyuğu, renkli çerçeve, köpük etek, lastik */
  {const lm=q.std(J9.kutu[2],{roughness:.66}),cam=q.std(J9.kutu[0],{roughness:.05,metalness:.30}),cer=q.std(J9.kutu[1],{roughness:.42}),kop=q.std(0x121214,{roughness:.95});cam.envMapIntensity=1.9;
   const ust=a=>1.075+.035*Math.pow(a/.86,2),alt=a=>1.405-.120*Math.exp(-Math.pow(a/.135,2))-.075*Math.pow(Math.abs(a)/.86,4),bom=(a,v)=>.0165+.0065*(1-Math.pow(2*v-1,2))-.010*Math.pow(Math.abs(a)/.86,3),NX=41,NY=11,P=[];
   for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const a=(i/(NX-1)*2-1)*.86,v=j/(NY-1);P.push(yer9(a,ust(a)+(alt(a)-ust(a))*v,bom(a,v)))}ag9(P,NX,NY,cam);
   const K=[];for(let i=0;i<NX;i++){const a=(i/(NX-1)*2-1)*.86;K.push([a,0])}for(const v of [.25,.5,.75])K.push([.86,v]);for(let i=NX-1;i>=0;i--){const a=(i/(NX-1)*2-1)*.86;K.push([a,1])}for(const v of [.75,.5,.25])K.push([-.86,v]);
   const C=K.map(([a,v])=>new T.Vector3(...yer9(a,ust(a)+(alt(a)-ust(a))*v,bom(a,v)+.0008))),cv=new T.CatmullRomCurve3(C,true);q.golge(q.put(new T.TubeGeometry(cv,180,.0036,8,true),cer,0,0,0,G9),true,false);
   const E=[];for(const t of [0,1])for(const [a,v] of [...K,K[0]]){const b=1.045;E.push(yer9(a*(t?b:1),ust(a)+(alt(a)-ust(a))*(t?.5+(v-.5)*1.10:v),t?.0012:bom(a,v)))}ag9(E,K.length+1,2,kop);
   const L=[],N=57;for(let j=0;j<3;j++)for(let i=0;i<N;i++){const a=.84+(2*pi-1.68)*i/(N-1);L.push(yer9(a,1.27+[-.075,0,.075][j]+.10*Math.pow(Math.sin((a-.84)/(2*pi-1.68)*pi),2),[.0030,.0044,.0030][j]))}ag9(L,N,3,lm)}
  /* çene kayışı: yanağın yüzeyini izler, çenenin altından geçer */
  {let ya9=cy;y.kok.traverse(o=>{if(!o.isMesh||o!==y.I.ag&&o.name!=='govde')return;const a=o.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3)if(Math.abs(a[i]-mx)<.016&&a[i+2]>cz-.037&&a[i+2]<cz-.012&&a[i+1]>yb-.02&&a[i+1]<ya9)ya9=a[i+1]});ya9=Math.max(ya9,cy-.022);const yuz=(y,z)=>{let m=0;for(let i=0;i<p.length;i+=3)if(Math.abs(p[i+1]-y)<.011&&Math.abs(p[i+2]-z)<.013)m=Math.max(m,Math.abs(p[i]-mx));return m},P=[];for(let k=0;k<=7;k++){const f=k/8,y=kar(oy-.030,cy+.012,f),z=kar(mz+.026,cz-.030,Math.pow(f,1.25)),x=yuz(y,z);P.push([Math.max(.02,(k?Math.min(x||rx*.8,P[k-1][0]+.001):rx*.90)+.0032),y,z])}
   for(let k=1;k<P.length-1;k++)P[k][0]=(P[k-1][0]+2*P[k][0]+P[k+1][0])/4;const L=[...P.map(v=>[mx+v[0],v[1],v[2]]),[mx,Math.min(cy-.0035,ya9-.0042),cz-.026],...P.slice().reverse().map(v=>[mx-v[0],v[1],v[2]])],c=new T.CatmullRomCurve3(L.map(v=>new T.Vector3(...v)));const m9=q.std(J9.kutu[3],{roughness:.7}),nn=90,S9=[];m9.side=T.DoubleSide;
   /* yassı kayış: yüzeye yatık şerit; çenede deri yastık, sağda toka */
   for(const w of [-1,1])for(let i=0;i<=nn;i++){const t=i/nn,o=c.getPointAt(t),g=c.getTangentAt(t),dis=new T.Vector3(o.x-mx,0,o.z-(mz-.01)).normalize(),y=new T.Vector3().crossVectors(g,dis).normalize();S9.push([o.x+y.x*.0052*w+dis.x*.0012,o.y+y.y*.0052*w,o.z+y.z*.0052*w+dis.z*.0012])}ag9(S9,nn+1,2,m9);
   const o=c.getPointAt(.5),ce=q.std(J9.kutu[4],{roughness:.85}),cg=new T.SphereGeometry(1,18,10);cg.scale(.021,.0075,.013);q.golge(q.put(cg,ce,o.x,o.y+.001,o.z+.004,G9),true,false);const tk=c.getPointAt(.30),tg=new T.BoxGeometry(.004,.016,.012);q.put(tg,q.std(0x2a2b2f,{roughness:.4}),tk.x-.0015,tk.y,tk.z,G9)}
  q.kask9=G9;
  /* dik yaka: gömleğin boyun çizgisinden çıkar, boynu izler; önde alçak, ensede yüksek. Göğüsle birlikte döner */
  {const N=64,TG9=[y.I.ag.geometry];y.kok.traverse(o=>{if(o.isMesh&&o.name==='govde')TG9.push(o.geometry)});let gg=null;y.kok.traverse(o=>{if(!gg&&o.isMesh&&/^(gomlek|kazak|esofman)$/.test(o.name))gg=o.geometry});
   const g=gg.attributes.position.array,X0=gg.index.array,te=new Map,ky=i=>{const a=[0,1,2].map(c=>Math.round(g[3*i+c]*2e4)).join();if(!te.has(a))te.set(a,i);return te.get(a)},ke=new Map;for(let t=0;t<X0.length;t+=3){const q3=[ky(X0[t]),ky(X0[t+1]),ky(X0[t+2])];for(let c=0;c<3;c++){const a=q3[c],b=q3[(c+1)%3],k=a<b?a+'_'+b:b+'_'+a;ke.set(k,(ke.get(k)||0)+1)}}
   const kv=new Set;for(const [k,n] of ke)if(n===1)k.split('_').forEach(v=>kv.add(+v));const H9=[...kv].filter(v=>g[3*v+1]>yb-.12&&Math.abs(g[3*v]-mx)<.14);let boyZ=0;for(const v of H9)boyZ+=g[3*v+2]/H9.length;
   const ha=H9.map(v=>[Math.atan2(g[3*v]-mx,g[3*v+2]-boyZ),g[3*v+1],Math.hypot(g[3*v]-mx,g[3*v+2]-boyZ)]).sort((a,b)=>a[0]-b[0]),oku9=a=>{a=a>pi?a-2*pi:a;let i=ha.findIndex(v=>v[0]>=a);if(i<0)i=0;const b=ha[i],c=ha[(i+ha.length-1)%ha.length],d=((b[0]-c[0]+4*pi)%(2*pi))||1,f=((a-c[0]+4*pi)%(2*pi))/d;return[c[1]+(b[1]-c[1])*f,c[2]+(b[2]-c[2])*f]};
   const yum9=(L,n)=>{for(let t=0;t<n;t++)L=L.map((v,i)=>(L[(i+N-1)%N]+2*v+L[(i+1)%N])/4);return L},ac9=i=>i/N*2*pi,B9=[...Array(N)].map((_,i)=>oku9(ac9(i))),by=yum9(B9.map(v=>v[0]),4),br=yum9(B9.map(v=>v[1]),4),
    /* boyun derisi: eksenden çıkan yatay ışının üçgenlerle kesiştiği en uzak yer */
    U9=[],K9=[];for(const G0 of [...TG9,gg])for(let X9=G0.index.array,p=G0.attributes.position.array,t=0;t<X9.length;t+=3){const q3=[X9[t],X9[t+1],X9[t+2]].map(v=>[p[3*v]-mx,p[3*v+1],p[3*v+2]-boyZ]),lo=Math.min(...q3.map(v=>v[1])),hi=Math.max(...q3.map(v=>v[1]));if(hi<yb-.12||lo>yb+.08||q3.every(v=>Math.hypot(v[0],v[2])>.15))continue;(G0===gg?K9:U9).push([lo,hi,q3])}
   const kes9=(L0,a,h,ust)=>{const dx=Math.sin(a),dz=Math.cos(a);let m=0;for(const [lo,hi,q3] of L0){if(h<lo||h>hi)continue;const ks=[];for(let c=0;c<3;c++){const A=q3[c],B=q3[(c+1)%3];if((A[1]-h)*(B[1]-h)<=0&&A[1]!==B[1]){const f=(h-A[1])/(B[1]-A[1]);ks.push([A[0]+(B[0]-A[0])*f,A[2]+(B[2]-A[2])*f])}}if(ks.length<2)continue;const [A,B]=ks,s0=A[0]*dz-A[1]*dx,s1=B[0]*dz-B[1]*dx;if(s0*s1>0||s0===s1)continue;const f=s0/(s0-s1),r=(A[0]+(B[0]-A[0])*f)*dx+(A[1]+(B[1]-A[1])*f)*dz;if(r>0&&r<ust)m=Math.max(m,r)}return m},ten9=(a,h,yk)=>kes9(U9,a,h,yk+.012+.020*Math.max(0,Math.cos(a)));
   const boy=a=>.025+.011*(.5-.5*Math.cos(a)),S9=[[-.013,.0006],[-.0125,.0032],[-.006,.0044],[0,.0052],[.30,.0050],[.62,.0046],[.90,.0047],[1.0,.0038],[1.0,.0016],[.86,.0004]],P=[],U=[];let alt=br;
   for(const [s,k] of S9){const yy=by.map((v,i)=>v+(s<=0?s*(.22+.78*Math.cos(ac9(i))**2):s*boy(ac9(i))));let rr=s<=0?br.map((v,i)=>s<0?Math.max(v,Math.min(v+.009,kes9(K9,ac9(i),yy[i],v+.035))):v):yy.map((v,i)=>{const t=ten9(ac9(i),v,alt[i]);return t>.03?Math.min(t,alt[i]+.001+.014*Math.max(0,Math.cos(ac9(i)))):alt[i]-.0015});rr=yum9(rr,6).map((v,i)=>Math.max(v,s>0?ten9(ac9(i),yy[i],alt[i]):0));if(s>0)rr=yum9(rr,2);if(s>0)alt=rr;
    for(let i=0;i<=N;i++){const j=(i+N/2)%N,a=ac9(j);P.push([mx+Math.sin(a)*(rr[j]+k),yy[j],boyZ+Math.cos(a)*(rr[j]+k)]);U.push(.25+.5*i/N,9/1024)}}
   const hy=S9,m=q.std(0xffffff,{map:q.formaD,roughness:.62}),X=[];for(let j=0;j<hy.length-1;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i;X.push(a,a+1,a+N+1,a+1,a+N+2,a+N+1)}const e=new T.BufferGeometry;e.setAttribute('position',new T.Float32BufferAttribute(P.flat(),3));e.setAttribute('uv',new T.Float32BufferAttribute(U,2));e.setIndex(X);e.computeVertexNormals();m.side=T.DoubleSide;/* yaka boynun derisiyle aynı kemik ağırlıklarını taşır: baş eğilince deri kumaşı delmez */{const L9=[];for(const G0 of TG9){const p=G0.attributes.position.array;for(let v=0;v<p.length;v+=3)if(p[v+1]>yb-.16&&p[v+1]<yb+.10&&Math.abs(p[v]-mx)<.16)L9.push([p[v],p[v+1],p[v+2],G0.attributes.skinIndex,G0.attributes.skinWeight,v/3])}const si=new Uint16Array(P.length*4),sw=new Float32Array(P.length*4);P.forEach((o,i)=>{const b9={};for(const v of L9){const d=(v[0]-o[0])**2+(v[1]-o[1])**2+(v[2]-o[2])**2;if(d>.0016)continue;const w=1/(d+4e-5)**2;for(let c=0;c<4;c++){const k=v[3].getComponent(v[5],c),u=v[4].getComponent(v[5],c);if(u)b9[k]=(b9[k]||0)+w*u}}const s4=Object.entries(b9).sort((a,b)=>b[1]-a[1]).slice(0,4),t=s4.reduce((a,b)=>a+b[1],0)||1;{let kl=255;s4.forEach(([k,u],c)=>{si[4*i+c]=+k;const v=c?Math.round(u/t*255):0;sw[4*i+c]=v;kl-=v});sw[4*i]=kl}});e.setAttribute('skinIndex',new T.BufferAttribute(si,4));e.setAttribute('skinWeight',new T.BufferAttribute(new Uint8Array(sw),4,true));const M9=y.I.ekle(e,m);M9.name='yaka9';q.golge(M9)}}}
 /* formanın altında kalan ten çizilmez: ince gövdede omuz kumaştan dışarı çıkıyordu */
 function tenKes(y){const I=y.I,J=k=>I.S[I.sx[k]];y.kok.traverse(o=>{if(o.name!=='govde'||!o.isMesh)return;const g=o.geometry,p=g.attributes.position.array,si=g.attributes.skinIndex.array,sw=g.attributes.skinWeight.array,x=g.index.array,r=[],yb=J('bbas')[1],gor=v=>{let b=0;for(let c=1;c<4;c++)if(sw[4*v+c]>sw[4*v+b])b=c;const k=si[4*v+b],X=p[3*v],Y=p[3*v+1],Z=p[3*v+2];if(k===3||k===6||k===9)return true;if(k===5||k===8){const w=J(k===5?'belL':'belR');return Math.hypot(X-w[0],Y-w[1],Z-w[2])<.045}return k<3&&Y>yb-.13&&Math.abs(X)<.075};for(let i=0;i<x.length;i+=3)if(gor(x[i])||gor(x[i+1])||gor(x[i+2]))r.push(x[i],x[i+1],x[i+2]);g.setIndex(r)})}
 function giydir(q){const y=q.jok.y;tenKes(y);forma(q,y);kask(q,y);const T=q.T,m=q.std(0x1b1512,{roughness:.45});q.kir=q.golge(q.put(new T.CylinderGeometry(.0042,.0066,1,8),m),true,false);q.kirS=q.golge(q.put(new T.CylinderGeometry(.0105,.0105,1,10),q.std(0x2a2d33,{roughness:.7})),true,false);q.kirU=q.golge(q.put(new T.BoxGeometry(.021,.075,.005),q.std(0x17130f,{roughness:.6})),true,false);q.ren.compile(q.sc,q.cam)}
 /* --- duruşlar. h: avucun yeri, y: dirsek yönü, av: avucun baktığı yön --- */
 function kare(q,g,dt,as){const o=q.o,d=q.dr||(q.dr={kip:'anlat',t0:g}),dar=as<1.05,t9=g-d.t0,yer={j:dar?[.34,1.30]:[.52,1.36],s:dar?[1.36,1.18]:[1.72,1.22]};
  /* yumuşak geçiş: konuşma, dinleme, selam */
  d.k??={an:0,se:0};const hed={an:d.kip==='anlat'?1:0,se:d.kip==='selam'?(t9<1.5?ara(0,.32,t9)*(1-ara(1.05,1.5,t9)):0):0},yk=q.sabit?1:1-Math.pow(.90,dt*60);d.k.an+=(hed.an-d.k.an)*yk;d.k.se=hed.se;
  if(q.jok){const y=q.jok,K=y.K,an=d.k.an,se=d.k.se;K.visible=true;K.position.set(yer.j[0],K.userData.y,yer.j[1]);K.rotation.y=pi/2-.62;
   const el=an*(1-se)*(.5+.5*Math.sin(g*1.35))*(.55+.45*Math.sin(g*.61+1)),v=Math.sin(g*2.7)*.03*an,by=y.I.boy(),L0=[.10,1.00,.27],L1=[.25,1.19+v,.36+v*.6],R0=[-.13,.99,.265],S1=[.150,by+.150,.150],R1=[-.16,.90,.21],L=kar3(kar3(L0,L1,el),S1,se),R=kar3(R0,R1,se);
   y.I.dur({t:g,o:1.1,gov:[.05+.05*Math.sin(g*.5)*an,.01+.05*se],bas:[-.02+.10*Math.sin(g*.72)*an,.02+.05*Math.sin(g*2.1)*an*(Math.sin(g*.43)>0?1:.2)-.10*se-(d.kip==='dinle'?.03*Math.max(0,Math.sin(g*1.1)):0)],R:{h:R,y:[-.7,-1,-.35],av:[.35,.45,-.6]},L:{h:L,y:se>.35?[1,-.25,.15]:[.7,-1,-.35],av:se>.35?[-.35,-.85,-.35]:el>.35?[-.55,.75,.05]:[-.35,.45,-.6]}});
   if(y.y.kavra)y.y.kavra.value.set(1-Math.max(ara(.10,.45,el),ara(.1,.5,se)),1);const c=(g*.31+.4)%1;y.canli.kap.value=c<.05?Math.sin(c/.05*pi):0;y.canli.gul.value=(q.gul9??=gorunus(o.j).gul??.18)+.35*ara(.2,1,t9)*(d.kip==='selam'?1:0);
   if(q.kask9){const M=y.I.ag.skeleton.boneMatrices;q.kask9.matrix.fromArray(M,48);q.kask9.matrixWorldNeedsUpdate=true}K.updateMatrixWorld(true);
   /* kırbaç: iki elin arasında, selamda sağ elde aşağı sarkar */
   if(q.kir){const A=q.V(...y.I.avuc.R).applyMatrix4(K.matrixWorld),B=q.V(...y.I.avuc.L).applyMatrix4(K.matrixWorld),y9=B.sub(A).normalize(),eg=ara(.02,.5,el);y9.lerp(q.V(.42,-.72,.55).normalize(),Math.max(eg,ara(.02,.4,se))).normalize();const s=A.clone().addScaledVector(y9,-.15),m=A.clone().addScaledVector(y9,.06),u=A.clone().addScaledVector(y9,.50);q.kay9(q.kirS,s,m);q.kay9(q.kir,m,u);q.kirU.position.copy(u).addScaledVector(y9,.032);q.kirU.quaternion.copy(q.kir.quaternion)}}
  if(q.kisi){const y=q.kisi,P=y.K,an=d.k.an,ko=1-an;P.visible=true;P.position.set(yer.s[0],P.userData.y,yer.s[1]);P.rotation.y=-pi/2+.50;const e=ko*(d.kip==='dinle'?.5+.5*Math.sin(g*1.2+.6):0);
   y.I.dur({t:g,o:.4,gov:[-.03+.02*Math.sin(g*.4),.02],bas:[.02+.05*Math.sin(g*.5),.05+(an>.5?.045*Math.max(0,Math.sin(g*1.25)):0)],R:{h:kar3([-.018,.965,.225],[-.24,1.17+.03*Math.sin(g*2.4),.36],e),y:[-.8,-1,-.3],av:e>.35?[.5,.75,.1]:[.25,.1,-1],bil:e>.35?0:-.15},L:{h:[.030,.985,.250],y:[.8,-1,-.3],av:[-.25,.1,-1],bil:-.15}});const c=(g*.27)%1;y.canli.kap.value=c<.045?Math.sin(c/.045*pi):0;y.canli.gul.value=.10+.25*(d.kip==='selam'?1:0)}}
 /* kamera: yayın kurgusu gibi keserek geçer. Açılışta ikisi ve at, jokey konuşurken yüzü, arada at ve sahibinin omzu. Dar pencerede yatay sığdırılır */
 function kam(q,s,as){const d=q.dr||{},KM=(px,py,pz,bx,by,bz,f,en)=>({x:px,y:py,z:pz,bx,by,bz,f:Math.max(f,2*Math.atan(Math.tan(en*pi/360)/as)*180/pi)}),t=d.kip==='anlat'&&d.t0>.5?s-d.t0:-1;
  const k=q.sabit?q.kam:d.kip==='selam'||d.kip==='dinle'?'genel':t<0?'genel':[['jokey',8],['at',12],['jokey',19],['genel',24]].find(x=>t%24<x[1])[0];if(q.kk9!==k){q.kk9=k;q.ks9=s;q.k0=null}
  const yk=q.sabit?0:Math.min(.10,(s-q.ks9)*.007),R=k==='jokey'?KM(1.28,1.50,3.45,.50,1.36,1.32,26,30):k==='at'?KM(-1.55,1.55,4.7,-.35,1.22,.2,31,40):k==='kask'?KM(1.35,1.62,2.35,.52,1.52,1.36,22,22):k==='portre'?KM(2.31,1.56,2.63,.53,1.475,1.365,12.5,12.5):KM(.50,1.50,5.15,.36,1.10,.6,33,45);
  R.x+=(R.bx-R.x)*yk;R.y+=(R.by-R.y)*yk;R.z+=(R.bz-R.z)*yk;return R}
 return{eyerli,gorunus,giydir,kare,kam}})();
/* ===== EYERLEME BÖLMESİ: koşudan önce atın son hâli, 3B (28.12.2026-5) =====
   Padoğun numaralı bölmeleri önünde seyis atı tutar. Terleyen atın tüyü koyulaşır, boynunda ve kasığında köpük birikir, karnından damla düşer; huzursuz at başını savurur.
   Veteriner gelirse kalbini dinler. Yerler: x sağa, y yukarı, z kameraya; atın başı sola bakar (-x). ===== */
/* ===== TARTI ODASI, 3B (29.12.2026) =====
   Jokeyler koşudan önce eyerleriyle birlikte tartılır: kancalarda o koşunun formaları, duvarda kilo tablosu, masada tartı görevlisi, pencerede padok.
   Oda Blender'da kurulup ışığı hesaplanmış resimdir (gorsel3/tarti); odanın sade biçimine kameradan yansıtılır. Formalar beyaz resmedildi, rengi burada koşan atın formasıyla çarpılır.
   Jokey, eyeri, numara örtüsü, görevli ve iki gösterge canlıdır. Yakın çekimin arkası gerçek mercek bulanıklığıyla ayrı resimdir.
   Yerler: x sağa, y yukarı, z bize doğru; metre. ===== */
const TARTIODA=(()=>{
 let A=null,istek=0,pak=null;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t;
 const GOZ=[1.70,1.56,5.42],HED=[-.33,1.12,.55],TX=Math.tan(31*pi/180),TY=TX*1440/2200,YG=[.95,1.54,4.35],YH=[-.27,1.26,2.18],YX=Math.tan(19.5*pi/180),YY=YX*.625,POZ=.74,ORT=12;
 /* kes: formasız duvarın resimdeki yeri (sol, alt, sağ, üst); kancalar: ilk yer, aralık, yükseklik, öne çıkma */
 const KES=[.36,.50,1,.78],KESY=[.46,.60,1,1],KN=12,AX=-1.12,AD=.322,AY=1.938,AZ=.082,DON=[-.114,.046,-.097,.105,.002,-.169,.029,.1,-.091,.169,.128,-.158],EGI=[.009,-.001,.015,.001,-.013,-.006,-.022,-.013,-.023,.012,.006,-.009];
 const PX=-.28,PY=.066,PZ=2.18,PA=27*pi/180,HB=[.73135,-.16499,.66174,-.91987,0,.9703,.24192,1.2,-.682,-.17693,.70963,2.13566,0,0,0,1],ATL=[1024,512,256,168];
 const im=ad=>new Promise((ok,ret)=>{const i=new Image;i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=()=>ret(new Error(ad));i.src='./foto/'+ad+'.webp?v=1'});
 const paket=()=>pak||(pak=Promise.all(['tarti','tarti-bos','tarti-yakin','tarti-yakinbos','tarti-ortam'].map(im)).then(([ana,bos,yakin,ybos,ortam])=>({ana,bos,yakin,ybos,ortam})).catch(e=>{pak=null;throw e}));
 /* asılı forma: Blender'daki kuralın aynısı (tarti.py, gomlek); no: kanca, kıvrımların tohumu */
 function gomlek(no){const V=[],U=[],F=[],f=[0,1,2,3,4].map(k=>(no*7.31+k*2.39)%6.283),S=Math.sin,C=Math.cos,us=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p),
   tup=(sat,cem,dik)=>{const b0=V.length/3;for(let j=0;j<=sat;j++)for(let i=0;i<=cem;i++){const [p,u]=dik(j/sat,i/cem);V.push(...p);U.push(...u)}for(let j=0;j<sat;j++)for(let i=0;i<cem;i++){const a=b0+j*(cem+1)+i;F.push(a,a+1,a+cem+2,a,a+cem+2,a+cem+1)}};
  tup(22,48,(v,s)=>{const a=s*2*pi,ux=s<=.5?s:s-1,cx=S(a),cz=C(a),gen=.146+.012*yum((v-.05)/.1)-.026*yum((v-.14)/.2)+.010*yum((v-.5)/.5),der=.014+.026*yum(v/.16)-.004*yum((v-.4)/.6),k=yum((v-.06)/.55),x=gen*us(cx,.86),kiv=.013*S(46*x+f[0]+1.6*v)+.009*S(83*x+f[1]-2.2*v)+.006*S(131*x+f[2]),omz=.010*S(30*(Math.abs(x)-.35*v)+f[3])*yum(v/.1)*(1-yum((v-.35)/.4)),z=der*us(cz,.80)+(kiv*k+omz)*(cz>0?1:-.55)*Math.min(1,Math.abs(cz)*2.2),om=Math.max(0,Math.abs(x)-.048);let y=-.020-.34*om*(1-yum(v/.24))-.555*v-.012*S(46*x+f[0]+1.2)*k*v;if(v<.02&&Math.abs(x)<.05)y+=.006;return[[x*(1-.05*k),y,z],[ux,(8+416*v)/1024]]});
  for(const s9 of [-1,1])tup(12,16,(v,s)=>{const a=s*2*pi,r=.041-.007*v,eg=.030*yum(v/.25)+.030*v+.008*S(3.2*v+s9+f[4]),cy=-.052-.385*v,dd=.026-.003*v,k=1+(.12*S(5*a+f[1]*s9+4*v)+.07*S(9*a+f[2]))*yum(v*2.2),x=s9*(.138+eg+r*S(a)*k*(1-.35*(1-yum(v/.12)))),z=.010*S(2.4*v+f[3]*s9)*v+dd*C(a)*k*yum(.25+v/.10)+.006*S(10*v+s9+f[0]);return[[x,cy-.018*S(a)*(1-yum(v/.3)),z],[(8+500*v)/1024,(437+212*s)/1024]]});
  tup(2,20,(v,s)=>{const a=s*2*pi;return[[.048*S(a),-.012+.024*v+.008*C(a)*(1-v)-.018*Math.max(0,C(a)),.028*C(a)+.004],[s<=.5?s:s-1,.010]]});return{V,U,F}}
 /* eyer: atın yarış takımındaki eyer ve keçesi; aynı renkli bağlı parçalar arasından yerine göre seçilir */
 function eyerParca(q){const T=q.T,g=q.S.LOD[0].t,P=g.attributes.position.array,U=g.attributes.uv.array,X=g.index.array,N=P.length/3,key=new Map,ana=new Int32Array(N);for(let i=0;i<N;i++){const k=P[3*i].toFixed(4)+P[3*i+1].toFixed(4)+P[3*i+2].toFixed(4);if(!key.has(k))key.set(k,i);ana[i]=key.get(k)}
  const par=Int32Array.from({length:N},(_,i)=>i),bul=x=>{while(par[x]!==x){par[x]=par[par[x]];x=par[x]}return x};for(let i=0;i<X.length;i+=3){const a=bul(ana[X[i]]);par[bul(ana[X[i+1]])]=a;par[bul(ana[X[i+2]])]=bul(a)}
  const K=new Map;for(let i=0;i<X.length;i+=3){const r=bul(ana[X[i]]);let k=K.get(r);if(!k)K.set(r,k={t:[],y0:9,y1:-9,z0:9,z1:-9,u0:9,u1:-9});for(let j=0;j<3;j++){const v=X[i+j];k.t.push(v);k.y0=Math.min(k.y0,P[3*v+1]);k.y1=Math.max(k.y1,P[3*v+1]);k.z0=Math.min(k.z0,P[3*v+2]);k.z1=Math.max(k.z1,P[3*v+2]);k.u0=Math.min(k.u0,U[2*v]);k.u1=Math.max(k.u1,U[2*v])}}
  const L=[...K.values()].filter(k=>k.u1-k.u0<.02&&k.y0>1.49&&k.y1<1.83&&k.z0>-.2&&k.z1<.42).sort((a,b)=>b.t.length-a.t.length);
  return L.slice(0,4).map((k,n)=>{const no=new Map,p=[],x=k.t.map(v=>{const a=ana[v];if(!no.has(a)){no.set(a,p.length/3);p.push(P[3*a],P[3*a+1]-1.63,P[3*a+2]-.115)}return no.get(a)}),e=new T.BufferGeometry;e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.setIndex(x);e.computeVertexNormals();return{g:e,bez:n===1}})}
 function kur(kap,kuytu,P){
  const q=HALKA.temel(kap,kuytu),{T,ren,sc,tex,std,put,golge}=q;q.P=P;ren.toneMappingExposure=POZ;ren.setClearColor(0x101312,1);q.cam=new T.PerspectiveCamera(40,1,.1,40);ren.autoClear=true;
  const pv=(g,h,tx,ty)=>{const c=new T.PerspectiveCamera(2*Math.atan(ty)*180/pi,tx/ty,.1,40);c.position.set(...g);c.lookAt(...h);c.updateMatrixWorld(true);return{c,m:new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)}};q.kA=pv(GOZ,HED,TX,TY);q.kY=pv(YG,YH,YX,YY);
  const doku=(i,duz)=>{const t=new T.Texture(i);t.colorSpace=T.SRGBColorSpace;t.anisotropy=q.mobil?2:4;t.minFilter=duz?T.LinearFilter:T.LinearMipmapLinearFilter;t.generateMipmaps=!duz;t.needsUpdate=true;return t};q.tA=doku(P.ana);q.tB=doku(P.bos,1);q.tY=doku(P.yakin,1);q.tZ=doku(P.ybos,1);
  /* çevre ışığı: tartının durduğu yerden çekilmiş */
  {const i=P.ortam,c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data,n=c.width*c.height,h=new Uint16Array(n*4),L=new Uint16Array(256);for(let v=0;v<256;v++)L[v]=T.DataUtils.toHalfFloat(ORT*Math.pow(v/255,2.6));for(let y=0;y<c.height;y++)for(let a=0;a<c.width;a++){const s=((c.height-1-y)*c.width+a)*4,o=(y*c.width+a)*4;h[o]=L[d[s]];h[o+1]=L[d[s+1]];h[o+2]=L[d[s+2]];h[o+3]=15360}
   const t=new T.DataTexture(h,c.width,c.height,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;const pm=new T.PMREMGenerator(ren);q.or=pm.fromEquirectangular(t).texture;pm.dispose();t.dispose();sc.environment=q.or}
  {const l=q.gun=new T.DirectionalLight(0xe9f1ff,1.55);l.position.set(PX-1.5,4.6,PZ+.55);l.target.position.set(PX,.9,PZ);l.castShadow=true;l.shadow.mapSize.set(q.mobil?1024:2048,q.mobil?1024:2048);Object.assign(l.shadow.camera,{left:-1.1,right:2.6,top:1.5,bottom:-1.5,near:.5,far:9});l.shadow.radius=6;l.shadow.bias=-.0004;l.shadow.normalBias=.012;sc.add(l,l.target);const m=new T.DirectionalLight(0xfff1dc,1.15);m.position.set(1.4,3.6,5.2);m.target.position.set(PX,1.2,PZ);sc.add(m,m.target)}
  /* --- resmi yüzeylere yansıtan malzemeler --- */
  q.gor=new Float32Array(KN);q.bosK=new Float32Array(KN+1).fill(1);const vs='uniform mat4 PV;varying vec4 q;varying vec3 w9;varying vec2 u9;void main(){vec4 w=modelMatrix*vec4(position,1.);w9=w.xyz;q=PV*w;u9=uv;gl_Position=projectionMatrix*viewMatrix*w;}',son='\n#include <colorspace_fragment>\n';
  const sm=(uniforms,vertexShader,fragmentShader,o={})=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide,toneMapped:false,...o});
  const mo=q.mo=sm({t:{value:q.tA},PV:{value:q.kA.m}},vs,'uniform sampler2D t;varying vec4 q;void main(){gl_FragColor=vec4(texture2D(t,q.xy/q.w*.5+.5).rgb,1.);'+son+'}');
  const BOS=`uniform float bos[${KN+1}];float bosluk(vec3 g,vec3 w){float r=(${AZ}-g.z)/(w.z-g.z),x=g.x+(w.x-g.x)*r,y=g.y+(w.y-g.y)*r,k=clamp((x-(${AX.toFixed(3)}))/${AD},-.5,${KN-.5}),i=floor(k),f=k-i,a=i<0.?1.:bos[int(i)],b=bos[int(min(i+1.,${KN}.))],m=max(a*(1.-smoothstep(.62,.92,f)),b*(1.-smoothstep(.62,.92,1.-f)));return m*smoothstep(1.08,1.20,y)*(1.-smoothstep(2.02,2.10,y));}`;
  /* duvar ve askı tahtası: boş kancanın arkasında formasız resim görünür */
  const md=q.md=sm({t:{value:q.tA},tb:{value:q.tB},PV:{value:q.kA.m},g9:{value:new T.Vector3(...GOZ)},kes:{value:new T.Vector4(...KES)},bos:{value:q.bosK}},vs,`uniform sampler2D t,tb;uniform vec3 g9;uniform vec4 kes;${BOS}varying vec4 q;varying vec3 w9;
   void main(){vec2 u=q.xy/q.w*.5+.5;vec3 c=texture2D(t,u).rgb;float m=bosluk(g9,w9)*smoothstep(kes.x,kes.x+.006,u.x)*smoothstep(kes.y,kes.y+.01,u.y);if(m>.003)c=mix(c,texture2D(tb,(u-kes.xy)/(kes.zw-kes.xy)).rgb,m);gl_FragColor=vec4(c,1.);${son}}`);
  /* formalar: resimdeki beyaz kumaş x forma deseni */
  q.atlC=document.createElement('canvas');q.atlC.width=ATL[0];q.atlC.height=ATL[1];q.atl=new T.CanvasTexture(q.atlC);q.atl.colorSpace=T.SRGBColorSpace;q.atl.flipY=false;q.atl.minFilter=T.LinearFilter;q.atl.generateMipmaps=false;
  const fvs=`attribute float aNo;uniform mat4 PV;uniform float gor[${KN}];varying vec4 q;varying vec2 u9;varying float n9;void main(){vec4 w=modelMatrix*vec4(position,1.);q=PV*w;u9=uv;n9=aNo;gl_Position=gor[int(aNo+.5)]<.5?vec4(9.,9.,9.,1.):projectionMatrix*viewMatrix*w;}`,
   renk=`vec3 desen(){float n=floor(n9+.5);vec2 p=vec2(fract(u9.x),u9.y/${(654/1024).toFixed(5)});p=clamp(p,vec2(.002),vec2(.998));vec2 h=vec2(mod(n,4.)*${ATL[2]}.,floor(n/4.)*${ATL[3]}.);return textureLod(k,(h+.5+p*vec2(${ATL[2]-1}.,${ATL[3]-1}.))/vec2(${ATL[0]}.,${ATL[1]}.),0.).rgb;}`;
  q.mf=sm({t:{value:q.tA},k:{value:q.atl},PV:{value:q.kA.m},gor:{value:q.gor}},fvs,`uniform sampler2D t,k;varying vec4 q;varying vec2 u9;varying float n9;${renk}void main(){vec3 c=texture2D(t,q.xy/q.w*.5+.5).rgb,b=desen();gl_FragColor=vec4(c*(b*.95+.025)/.80,1.);${son}}`);
  q.mt=sm({k:{value:q.atl},PV:{value:q.kY.m},gor:{value:q.gor}},fvs,`uniform sampler2D k;varying vec4 q;varying vec2 u9;varying float n9;${renk}void main(){gl_FragColor=vec4(sqrt(desen()*.95+.025),1.);}`);
  {const p=[],u=[],n=[],x=[],M=new T.Matrix4,e=new T.Euler,v=new T.Vector3;for(let i=0;i<KN;i++){const g=gomlek(i),b=p.length/3;M.makeRotationFromEuler(e.set(0,DON[i],-EGI[i],'YXZ')).setPosition(AX+i*AD,AY,AZ);for(let j=0;j<g.V.length;j+=3){v.set(g.V[j],g.V[j+1],g.V[j+2]).applyMatrix4(M);p.push(v.x,v.y,v.z);n.push(i)}u.push(...g.U);for(const k of g.F)x.push(b+k)}
   const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('aNo',new T.Float32BufferAttribute(n,1));g.setIndex(x);q.gf=g}
  /* --- odanın sade biçimi --- */
  const O=q.oda=new T.Group;sc.add(O);const koy=(w,h,x,y,z,ry=0,rx=0,m=mo)=>{const o=put(new T.PlaneGeometry(w,h),m,x,y,z,O);o.rotation.set(rx,ry,0,'YXZ');return o},kutu=(x,y,z,a,b,c,m=mo)=>q.blok(m,x,y,z,a,b,c,O),M9=(o,m)=>{o.matrixAutoUpdate=false;o.matrix.copy(m).multiply(new T.Matrix4().compose(o.position,o.quaternion,o.scale));return o},sil=(r,h,x,y,z)=>put(new T.CylinderGeometry(r,r,h,20),mo,x,y,z,O);
  koy(6.8,6.2,0,0,2.9,0,-pi/2);koy(6.8,6.2,0,2.8,2.9,0,pi/2);koy(6.8,2.9,0,1.4,0,0,0,md);koy(6.2,2.9,-3.3,1.4,2.9,pi/2);koy(6.2,2.9,3.3,1.4,2.9,-pi/2);
  kutu(.651,1.95,.013,3.902,.135,.026,md);kutu(-2.02,1.86,.040,1.09,.69,.077);kutu(-2.86,1.70,.012,.62,.86,.026);kutu(0,.54,.010,6.6,1.09,.040);kutu(-3.28,.54,2.85,.045,1.09,5.7);kutu(.75,.445,.27,4.10,.032,.42);
  for(const x of[-1.05,.07,1.43,2.55])for(const z of[.09,.45])kutu(x,.20,z,.04,.42,.04);for(const x of[-.50,.62,1.72,2.55])kutu(x,.60,.27,.46,.26,.34);for(const x of[.08,1.18,2.15])kutu(x,.54,.27,.24,.16,.26);sil(.078,.80,-3.02,.40,.115);
  const TM=new T.Matrix4().makeTranslation(PX,0,PZ).multiply(new T.Matrix4().makeRotationY(PA)),HM=q.HM=new T.Matrix4().set(...HB);M9(kutu(0,.0335,0,.84,.066,.84),TM);M9(kutu(-.52,.026,-.34,.24,.042,.16),TM);{const y=q.V(-.55,0,-.34).applyMatrix4(TM);sil(.021,1.06,y.x,.57,y.z)}M9(kutu(0,0,0,.34,.215,.060),HM);
  /* masa ve üstündekiler: görevlinin önünü bunlar kapatır */
  kutu(1.56,.765,1.98,1.30,.034,.70);kutu(1.56,.42,2.285,1.24,.66,.030);for(const s of[-1,1])kutu(1.56+s*.61,.375,1.98,.05,.75,.60);{const m=new T.Matrix4().makeTranslation(1.93,0,1.90).multiply(new T.Matrix4().makeRotationY(-162*pi/180));M9(kutu(0,1.045,0,.44,.27,.020),m);M9(kutu(0,.88,-.03,.05,.20,.03),m);M9(kutu(0,.789,-.02,.24,.012,.17),m)}sil(.038,.095,1.46,.83,1.80);sil(.024,.07,1.46,.905,1.80);kutu(1.10,.812,1.86,.118,.056,.062);kutu(1.25,.80,1.86,.116,.034,.061);
  q.forO=put(q.gf,q.mf,0,0,0,O);q.forO.frustumCulled=false;
  /* yerdeki yumuşak gölgeler: resmin üstüne yalnız gölge düşer */
  const gm=o=>new T.ShadowMaterial({opacity:o,color:0x0b0f12});{const a=put(new T.PlaneGeometry(.84,.84),gm(.36),0,0,0,sc);a.receiveShadow=true;a.rotation.order='YXZ';a.rotation.set(-pi/2,PA,0);a.position.set(PX,PY+.0015,PZ);a.renderOrder=1;const c=put(new T.PlaneGeometry(1.28,.68),gm(.34),1.56,.7835,1.98,sc);c.receiveShadow=true;c.rotation.x=-pi/2;c.renderOrder=1;q.golY=[a,c]}
  {const t=tex(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(0,0,0,.92)');g.addColorStop(.45,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}),m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:.62,toneMapped:false});q.dip=new T.Group;for(const s of[-1,1]){const o=put(new T.PlaneGeometry(.17,.34),m,s*.075,.0022,.045,q.dip);o.rotation.x=-pi/2;o.renderOrder=2}q.dip.position.set(PX+.05,PY,PZ-.03);q.dip.rotation.y=PA;sc.add(q.dip)}
  /* --- göstergeler --- */
  const eki=(w,h,W,H)=>{const c=document.createElement('canvas');c.width=W;c.height=H;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=q.mobil?2:8;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,toneMapped:false,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));o.renderOrder=3;sc.add(o);return{c,x:c.getContext('2d'),t,o}};
  q.ibre=eki(.285,.125,512,224);q.ibre.o.matrixAutoUpdate=false;q.ibre.o.matrix.copy(HM).multiply(new T.Matrix4().makeTranslation(0,.018,.0330));q.pano=eki(1.02,.62,1024,622);q.pano.o.position.set(-2.02,1.86,.0835);
  /* --- yakın çekimin arkası: bulanık resim, aynı bulanıklıkta forma renkleri --- */
  {const o=(d)=>new T.WebGLRenderTarget(480,300,{depthBuffer:d,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});q.r1=o(true);q.r2=o(false);q.st=new T.Scene;q.forT=new T.Mesh(q.gf,q.mt);q.forT.frustumCulled=false;q.st.add(q.forT);
   q.bul=sm({t:{value:q.r1.texture}},'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}','uniform sampler2D t;varying vec2 u;void main(){vec4 s=texture2D(t,u);float n=1.;for(int i=0;i<30;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.7)/30.)*2.7;s+=texture2D(t,u+vec2(cos(a),sin(a))*r/vec2(480.,300.));n+=1.;}gl_FragColor=s/n;}',{depthTest:false,depthWrite:false});q.sb=new T.Scene;const f=new T.Mesh(new T.PlaneGeometry(2,2),q.bul);f.frustumCulled=false;q.sb.add(f)
   q.my=sm({t:{value:q.tY},tb:{value:q.tZ},k:{value:q.r2.texture},PV:{value:q.kY.m},kes:{value:new T.Vector4(...KESY)},g9:{value:new T.Vector3(...YG)},bos:{value:q.bosK}},vs,`uniform sampler2D t,tb,k;uniform vec4 kes;uniform vec3 g9;${BOS}varying vec4 q;varying vec3 w9;void main(){vec2 u=q.xy/q.w*.5+.5;vec3 c=texture2D(t,u).rgb;vec4 b=texture2D(k,u);float m=bosluk(g9,w9)*(1.-smoothstep(.10,.80,b.a))*smoothstep(kes.x,kes.x+.01,u.x)*smoothstep(kes.y,kes.y+.02,u.y);if(m>.003)c=mix(c,texture2D(tb,(u-kes.xy)/(kes.zw-kes.xy)).rgb,m);vec3 z=b.rgb+(1.-b.a)*.894427;gl_FragColor=vec4(c*z*z/.80,1.);${son}}`,{depthTest:false,depthWrite:false});
   const a=q.arka=put(new T.PlaneGeometry(16,10),q.my,0,0,0,sc),y=q.V(...YH).sub(q.V(...YG)).normalize();a.position.set(...YG).addScaledVector(y,8);a.lookAt(...YG);a.renderOrder=-10;a.frustumCulled=false;a.visible=false}
  /* --- eyer ve numara örtüsü: jokeyin kollarında --- */
  {const g=q.eyG=new T.Group,d=std(0x17100c,{roughness:.40}),b=std(0xe9e6de,{roughness:.86,side:T.DoubleSide});d.side=T.DoubleSide;const e=new T.Group;for(const p of eyerParca(q))golge(put(p.g,p.bez?b:d,0,0,0,e));e.rotation.set(.10,pi/2,0,'YXZ');e.position.set(0,.115,.005);g.add(e);
   /* örtü: eyerin altından öne sarkar, numarası görünür */
   const N=30,W=26,p=[],u=[],x=[],rn=[];for(let j=0;j<=N;j++)for(let i=0;i<=W;i++){const t=j/N,s=(i/W-.5)*2,e=yum((t-.40)/.5),yo=t<.42?[.040-.012*Math.cos(t/.42*pi),kar(-.13,.150,t/.42)]:[.052-.300*(t-.42)/.58,.150+.026*yum((t-.42)/.14)-.020*yum((t-.6)/.4)],kv=(.0095*Math.sin(s*6.4+.7+t*1.2)+.0035*Math.sin(s*13+2.1-t*2))*e+.018*e*Math.cos(s*1.5),da=1-.085*e+.02*Math.sin(t*7)*e;p.push(s*.170*da,yo[0]-(.016*s*s+.007*Math.sin(s*8.6+2))*e,yo[1]+kv);u.push((5+i/W*400)/1024,(655+5+359*Math.max(0,(t-.30)/.70))/1024);{const h=1-.34*e*yum(.5-kv*24)-.10*e*yum((t-.86)/.14)-.45*(1-yum((t-.36)/.16));rn.push(h,h,h)}}
   for(let j=0;j<N;j++)for(let i=0;i<W;i++){const a=j*(W+1)+i;x.push(a,a+W+1,a+1,a+1,a+W+1,a+W+2)}const o=new T.BufferGeometry;o.setAttribute('position',new T.Float32BufferAttribute(p,3));o.setAttribute('uv',new T.Float32BufferAttribute(u,2));o.setAttribute('color',new T.Float32BufferAttribute(rn,3));o.setIndex(x);o.computeVertexNormals();q.ortM=std(0xdedede,{roughness:.86,side:T.DoubleSide,vertexColors:true});q.ort=golge(put(o,q.ortM,0,0,0,g));g.visible=false}
  q.kk='genel';q.ka=0;q.kaH=0;q.bak=[0,0];q.hed=[0,0];return q}
 /* --- içerik: koşunun formaları ve kilo tablosu --- */
 const takim=(q,x,b)=>q.S.takimDoku({no:x.no,forma:x.f.a,forma2:x.f.b,desen:x.f.d,kask:x.f.k,ortu:x.ortu,r:[.5,.5,.5,.5,.5],buyuk:b});
 function doldur(q){const c=q.atlC.getContext('2d'),L=q.o.L;c.clearRect(0,0,...ATL.slice(0,2));for(let i=0;i<KN&&i<L.length;i++){const t=takim(q,L[i],false),S=t.image.width;c.drawImage(t.image,0,0,S,Math.round(S*654/1024),(i%4)*ATL[2],Math.floor(i/4)*ATL[3],ATL[2],ATL[3]);t.dispose()}q.atl.needsUpdate=true}
 /* kancalar: tartıdaki jokeyin forması askıda değildir */
 function askila(q){for(let i=0;i<KN;i++){const v=i<q.o.L.length&&i!==q.k;q.gor[i]=v?1:0;q.bosK[i]=v?0:1}q.bosK[KN]=1;const {ren}=q,e=ren.getClearColor(new q.T.Color),a=ren.getClearAlpha(),b=ren.shadowMap.autoUpdate;ren.shadowMap.autoUpdate=false;ren.setClearColor(new q.T.Color().setRGB(Math.sqrt(.8),Math.sqrt(.8),Math.sqrt(.8),q.T.LinearSRGBColorSpace),0);ren.setRenderTarget(q.r1);ren.clear();ren.render(q.st,q.kY.c);ren.setRenderTarget(q.r2);ren.render(q.sb,q.kY.c);ren.setRenderTarget(null);ren.setClearColor(e,a);ren.shadowMap.autoUpdate=b}
 function panoCiz(q){const {x:c,c:C,t}=q.pano,L=q.o.L,W=C.width,H=C.height,n=L.length,ik=n>9,sat=ik?Math.ceil(n/2):Math.max(6,n),bh=74,h=Math.min(62,(H-bh-14)/sat),kw=ik?W/2:W;c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,W,H);c.fillStyle='#0c3a29';c.fillRect(0,0,W,bh-10);c.textBaseline='middle';c.fillStyle='#e9f3ee';c.textAlign='left';c.font='700 38px "Barlow Condensed","Arial Narrow",Arial';c.fillText(q.o.bas||'Tartı',26,33);c.textAlign='right';c.fillText('KİLO',W-26,33);
  L.forEach((r,i)=>{const kl=ik&&i>=sat?1:0,y=bh+(i-kl*sat)*h+h/2,x0=kl*kw,s=q.k===i,ta=q.ta[i];if(s){c.fillStyle='#123f7a';c.fillRect(x0+8,y-h/2+2,kw-16,h-4)}c.font='700 '+Math.round(h*.62)+'px "Barlow Condensed","Arial Narrow",Arial';c.textAlign='center';c.fillStyle=r.ben?'#ffcf4d':'#9fb4aa';c.fillText(r.no,x0+44,y+2);c.textAlign='left';c.fillStyle=ta||s?'#f2f6f4':'#6d7d76';let ad=r.jad;const en=kw-(ik?190:230);while(ad.length>4&&c.measureText(ad).width>en)ad=ad.slice(0,-1);c.fillText(ad,x0+78,y+2);
   if(ta||s&&q.tk&&q.tk.bit){c.textAlign='right';c.fillStyle=r.eksik?'#ff5b4d':r.faz?'#ffb13d':'#7df0ac';c.fillText(tartiYaz(r.eksik?r.kg-r.eksik:r.kg),x0+kw-24,y+2)}});t.needsUpdate=true}
 const tartiYaz=k=>(Math.round(k*10)/10).toFixed(1).replace('.',',');
 /* yedi parçalı rakam */
 const PRC={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcfgd'};
 function ibreCiz(q,m,renk){const {x:c,c:C,t}=q.ibre,W=C.width,H=C.height;c.fillStyle='#000';c.fillRect(0,0,W,H);const h=150,w=84,k=17,y0=36;let x=W-84;c.save();c.transform(1,0,-.09,1,14,0);
  const par=(a,X)=>{const Y=y0,b=k/2,o={a:[[X+b,Y],[X+w-b,Y]],b:[[X+w,Y+b],[X+w,Y+h/2-b]],c:[[X+w,Y+h/2+b],[X+w,Y+h-b]],d:[[X+b,Y+h],[X+w-b,Y+h]],e:[[X,Y+h/2+b],[X,Y+h-b]],f:[[X,Y+b],[X,Y+h/2-b]],g:[[X+b,Y+h/2],[X+w-b,Y+h/2]]}[a];c.beginPath();c.moveTo(...o[0]);c.lineTo(...o[1]);c.stroke()};c.lineWidth=k;c.lineCap='round';
  const s=String(m);for(let i=s.length-1;i>=0;i--){const z=s[i];if(z===','){c.fillStyle=renk;c.beginPath();c.arc(x+2,y0+h,11,0,7);c.fill();x-=18;continue}x-=w;c.strokeStyle='#0c1512';for(const a of 'abcdefg')par(a,x);if(PRC[z]){c.strokeStyle=renk;for(const a of PRC[z])par(a,x)}x-=36}c.restore();c.fillStyle=renk;c.font='700 40px Arial';c.textAlign='left';c.textBaseline='alphabetic';c.fillText('kg',W-64,H-36);t.needsUpdate=true}
 /* --- kişiler --- */
 const GOREVLI={c:'e',y:.66,k:.18,m:.35,b:.15,t:2.2,s:'kisa',sr:'#8b8782',sk:'biyik',kb:2,gz:0,u:'takim',ur:'#24314a',ud:0,g:'#f2f4f7',by:'kravat',a:'kumas',ar:'ayni',p:'klasik',pr:'#1b1512',h:'yok',l:'kemik',f:{yuzDolgun:.3,burunBoy:.3,kulak:.4}};
 async function kisiKur(q,g,ekuri,kavra){g=KISI.temiz(g);await KISI.hazirla(g);if(A!==q)return null;const y=KISI.kur(q.T,g,{ekuri,kavra}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.userData.y=-y.taban*y.olc;K.add(y.kok);K.visible=false;for(const m of y.malz)if(m.envMapIntensity!=null)m.envMapIntensity*=1.28;return{y,K,I:y.I,canli:y.canli}}
 function kisiAt(q,k){const y=q[k];if(!y)return;q[k]=null;q.sc.remove(y.K);y.K.remove(q.eyG);y.K.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh){o.geometry.dispose();if(o.material&&o.material.dispose)o.material.dispose()}});try{y.y.at()}catch(e){}}
 async function jokey(q,k){const no=q.jNo=(q.jNo||0)+1,x=q.o.L[k];q.sirada=k;let y;try{y=await kisiKur(q,TALS.gorunus(x.j),[x.f.a,x.f.b],true)}catch(e){console.warn('Tartı jokeyi',e);return}if(!y)return;if(no!==q.jNo||A!==q){try{y.y.at()}catch(e){}return}
  if(q.jok&&!q.sabit){q.kaH=1;await new Promise(f=>setTimeout(f,190));if(no!==q.jNo||A!==q){try{y.y.at()}catch(e){}return}}
  kisiAt(q,'jok');if(q.formaD)q.formaD.dispose();q.formaD=takim(q,x,!q.mobil);q.ortM.map=q.formaD;q.ortM.needsUpdate=true;q.jok=y;q.sc.add(y.K);q.k=k;
  TALS.giydir(q);for(const a of['kir','kirS','kirU'])if(q[a]){q.sc.remove(q[a]);q[a].geometry.dispose();q[a]=null}
  y.K.add(q.eyG);q.eyG.visible=true;y.K.visible=true;askila(q);q.tk={t0:q.gs||0,x,k,bit:0};q.son7='';panoCiz(q);q.ren.compile(q.sc,q.cam);q.kaH=0;q.ses9=0;if(q.o.uc)q.o.uc('geldi',k)}
 /* --- her kare --- */
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;q.ren.setPixelRatio(Math.min(devicePixelRatio||1,q.mobil?1.6:2));q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.asp=w/h}return true}
 function kare(q,t){
  if(!boyut(q))return;const g=t/1000,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;q.T0??=g;const s=g-q.T0,y=q.jok,tk=q.tk,d=tk?g-tk.t0:0;
  /* tartı: sayı hızla yükselir, bir iki salınıp oturur */
  if(tk){const x=tk.x,h=x.kg-(x.eksik||0),u=d<.55?0:d<2.05?h*(1-Math.exp(-(d-.55)*4.6))*(1+.030*Math.sin((d-.55)*9.5)*Math.exp(-(d-.55)*2.4)):h,ot=d>=2.05;let m=tartiYaz(ot?h:Math.max(0,u)),r='#59ff9c';if(ot)r=x.eksik?'#ff4a3a':x.faz?'#ffb02e':'#59ff9c';if(ot&&x.eksik&&(g*1.9)%1>.62)m='';if(q.son7!==m+r){q.son7=m+r;ibreCiz(q,m,r)}if(ot&&!tk.bit){tk.bit=1;q.ta[tk.k]=1;panoCiz(q);if(q.o.uc)q.o.uc('oturdu',tk.k)}}
  if(y){const K=y.K,by=y.I.boy();K.position.set(PX+.05,PY+K.userData.y,PZ-.03);K.rotation.y=PA+.02;const bk=ara(.4,.9,d)*(1-ara(2.6,3.2,d)),ba=ara(3.1,3.7,d)*(.65+.35*Math.sin(g*.7));
   y.I.dur({t:g,o:1.3,gov:[-.03*bk,-.055],bas:[-.46*bk+.12*ba,-.17*bk-.01],R:{h:[-.152,by-.545,.275],y:[-.30,-1,-.42],av:[.34,.92,-.10]},L:{h:[.152,by-.545,.275],y:[.30,-1,-.42],av:[-.34,.92,-.10]}});if(y.y.kavra)y.y.kavra.value.set(.35,.35);const c=(g*.31+.4)%1;y.canli.kap.value=c<.05?Math.sin(c/.05*pi):0;y.canli.gul.value=.06+.30*ara(2.3,3.0,d)*(tk.x.eksik?0:1);
   if(q.kask9){q.kask9.matrix.fromArray(y.I.ag.skeleton.boneMatrices,48);q.kask9.matrixWorldNeedsUpdate=true}q.eyG.position.set(0,by-.533+.004*Math.sin(g*1.9+1.3),.285)}
  /* görevli masada oturur: tartıya bakar, sayı oturunca kâğıda yazar */
  if(q.gor9){const K=q.gor9.K,y9=q.gor9,yz=ara(2.2,2.8,d)*(1-ara(6.2,6.8,d)),el=(x,y,z)=>K.worldToLocal(q.V(x,y,z)).toArray(),kr=yz*(.5+.5*Math.sin(g*1.1));K.visible=true;K.position.set(1.50,K.userData.y-.44,1.37+.05*yz);K.rotation.y=-.30+.12*yz;K.updateMatrixWorld(true);
   y9.I.dur({t:g*.8,o:2.6,gov:[-.05*(1-yz),-.05-.10*yz],bas:[-.44*(1-yz)+.05*yz,-.02-.24*yz],R:{h:el(kar(1.36,1.47,yz)+.016*Math.sin(g*6.5)*kr,.801,kar(1.73,1.86,yz)+.006*Math.sin(g*9.3)*kr),y:[-.7,-.8,-.2],av:[0,-1,.12]},L:{h:el(1.67,.80,kar(1.73,1.80,yz)),y:[.7,-.8,-.2],av:[0,-1,.12]}});const c=(g*.23+.2)%1;y9.canli.kap.value=c<.05?Math.sin(c/.05*pi):0;y9.canli.gul.value=.05}
  /* kamera: yayın kurgusu gibi oda ile tartı arasında keser */
  const kip=q.sabit?q.kam||'genel':!y?'genel':s<2.4&&!q.kes9?'genel':d<9?'yakin':(d-9)%15<6?'genel':'yakin';if(kip!==q.kk){q.kk=kip;q.ks9=s;if(kip==='yakin')q.kes9=1}const yk=kip==='yakin',as=q.asp,cam=q.cam,kay=q.sabit?0:Math.min(1,(s-(q.ks9||0))/9);
  for(let i=0;i<2;i++)q.bak[i]+=((q.sabit?0:q.hed[i])-q.bak[i])*Math.min(1,dt*4);q.oda.visible=!yk;q.arka.visible=yk;q.pano.o.visible=!yk;if(q.gor9)q.gor9.K.visible=!yk;for(const o of q.golY)o.visible=!yk;q.dip.visible=!yk&&!!y;q.gun.intensity=yk?1.35:1.55;
  if(yk){/* resim sabit, çerçeve ağır ağır daralır */const z=1-.045*kay,ty=Math.min(YY,YX/as)*z;cam.position.set(...YG);cam.fov=2*Math.atan(ty)*180/pi;cam.aspect=as;cam.near=.1;cam.updateProjectionMatrix();cam.lookAt(...YH);const px=.155*Math.max(0,Math.min(1.3,(1.6-as)/.77));if(px>.002)cam.setViewOffset(1000,1000/as,-1000*px,0,1000,1000/as);else if(cam.view)cam.clearViewOffset()}
  else{if(cam.view)cam.clearViewOffset();const dr=as<1.35,z=(1-.03*kay)*(dr?.86:.985),ty=Math.min(TY,TX/as)*z,b=q.bak;cam.position.set(GOZ[0]+b[0]*.06,GOZ[1]+b[1]*.03,GOZ[2]);cam.fov=2*Math.atan(ty)*180/pi;cam.aspect=as;cam.updateProjectionMatrix();cam.lookAt(HED[0]+(dr?.18:0)+b[0]*(dr?.5:.12),HED[1]-.05*(dr?1:0),HED[2])}
  q.ka+=(q.kaH-q.ka)*(q.sabit?1:Math.min(1,dt*14));q.cv.style.opacity=String(Math.max(0,1-q.ka));q.ren.render(q.sc,cam)}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected||q.kap.offsetParent===null)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Tartı odası',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* o: {L:[{i,j,no,kg,faz,eksik,ben,jad,f:{a,b,d,k},ortu}], sec, bas:koşu adı, uc(olay,k)} */
 async function ac(kap,o){kapat();const no=++istek,pp=paket().catch(e=>(console.warn('Tartı dosyası',e),null)),yz=document.fonts?document.fonts.load('700 40px "Barlow Condensed"').catch(()=>{}):0,ku=await HALKA.bekle(kap,()=>no===istek),P=await pp;await yz;if(!ku||!P||no!==istek||!kap.isConnected)return false;let q;try{q=kur(kap,ku,P);q.o=o;q.k=-1;q.ta=o.L.map(()=>0);doldur(q);askila(q);panoCiz(q);ibreCiz(q,'0,0','#59ff9c')}catch(e){console.warn('Tartı odası',e);return false}
  A=q;kap.prepend(q.cv);boyut(q);q.olay=ev=>{if(ev.pointerType!=='mouse')return;const r=kap.getBoundingClientRect();q.hed=[(ev.clientX-r.left)/r.width*2-1,1-(ev.clientY-r.top)/r.height*2]};kap.addEventListener('pointermove',q.olay);dongu(q);
  kisiKur(q,GOREVLI,['#1d5140','#e9e4d8']).then(y=>{if(!y)return;if(A!==q){y.y.at();return}q.gor9=y;q.sc.add(y.K)}).catch(e=>console.warn('Tartı görevlisi',e));if(o.sec>=0)jokey(q,o.sec);return true}
 function kapat(){istek++;const q=A;A=null;if(!q)return;q.jNo=1e9;q.kap.removeEventListener('pointermove',q.olay);for(const k of['jok','gor9'])kisiAt(q,k);for(const t of[q.tA,q.tB,q.tY,q.tZ,q.atl,q.or,q.r1,q.r2,q.formaD,q.ibre.t,q.pano.t])if(t)t.dispose();q.st.traverse(o=>{if(o.geometry)o.geometry.dispose()});q.eyG.traverse(o=>{if(o.geometry)o.geometry.dispose()});HALKA.bosalt(q)}
 return{ac,kapat,sec(k){const q=A;if(!q||!q.o.L[k])return false;if(q.sirada===k&&q.jok)return true;jokey(q,k);return true},acik:()=>!!A,sahne:()=>A,kare:t=>A&&kare(A,t),yaz:tartiYaz}})();
const TERBOX=(()=>{
 let A=null,istek=0;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,DM=DISMEKAN,{yigin,kutu,cubuk,geo}=AHIR.ins,AGAC=['jak','fistik','ts2','simsir','kavak'];
 const VETG={c:'k',y:.30,s:'kuyruk',sr:'#4a2c1a',u:'ceket',ur:'#eef1f0',ud:0,g:'#5f9c86',a:'kumas',ar:'#3f6f61',p:'spor',pr:'#e9e9e6',f:{burunEn:-.2,dudak:.2}};
 function kur(kap,ku,D,o){
  const B=HALKA.temel(kap,ku),{T,sc,ren,mobil,S,D:TD,golge,put,std,tex,rasgele,V}=B,yag=weatherOf(G.day)>0,m9=mevsimOf(G.day),kis=m9===0,guz=m9===3,q={...B,o,k0:null,bol:0};ren.toneMappingExposure=yag?1.35:1.04;YAGIS.sar(o.sehir);YAGIS.kur(q,{sehir:o.sehir,alan:[-5,5,-3,4.5],kutu:[16,8,14]});
  const yon=-.55,el=.74;DM.gok(q,D,o.gok,yon,{zemin:yag?0x55575a:0x86857c,zeminGuc:yag?.7:.9,gokGuc:yag?1.5:1.25,gunes:yag?0:42,ufuk:yag?0x5d6660:0x61704c});sc.fog=new T.Fog(yag?0xa9adb2:0xc3d3df,26,150);
  const ana=new T.DirectionalLight(yag?0xe9eef5:0xfff0d6,yag?1.15:3.2);ana.position.set(Math.sin(yon)*Math.cos(el)*18,Math.sin(el)*18,Math.cos(yon)*Math.cos(el)*18);ana.target.position.set(0,.8,0);ana.castShadow=true;ana.shadow.mapSize.set(mobil?1024:2048,mobil?1024:2048);Object.assign(ana.shadow.camera,{left:-5.4,right:5.4,top:4.2,bottom:-4.2,near:2,far:36});ana.shadow.bias=-.0005;ana.shadow.normalBias=.018;ana.shadow.radius=yag?8:3.5;sc.add(ana,ana.target);sc.add(new T.HemisphereLight(yag?0xdfe5ec:0xcfe0f2,0x5f6250,yag?.75:.5));
  DM.cim(q,D,{w:220,h:180,z:-26,y:-.05,kuru:kis?.7:.35,renk:kis?0xe0dcc4:0xffffff});
  const zm=std(yag?0x8b8e94:0xe2e0dc,{map:DM.doku(q,D,'ahir-zemin'),normalMap:DM.doku(q,D,'ahir-zemin-n',1),roughness:yag?.36:.84});zm.envMapIntensity=yag?.9:.6;zm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vMapUv=y9.xz/1.9;vNormalMapUv=vMapUv;}');s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.45);}')};zm.customProgramCacheKey=()=>'tb-zemin';
  {const p=put(new T.PlaneGeometry(40,9.4),zm,0,0,1.4);p.rotation.x=-pi/2;p.receiveShadow=true}
  /* bölmeler: beyaz sıvalı arka duvar, yeşil ahşap paravanlar, saçak ve numaralar */
  const y1=yigin(),y2=yigin(),y3=yigin(),y4=yigin(),Z=-4.15,EN=2.9;kutu(y1,0,1.5,Z-.1,34,3.0,.2,{k:2.4});kutu(y4,0,.22,Z+.02,34,.46,.06,{k:1});
  for(let i=-6;i<=6;i++){const x=(i+.5)*EN;kutu(y2,x,1.02,Z+1.05,.07,2.04,2.1,{});kutu(y3,x,2.08,Z+1.05,.11,.08,2.16,{k:1});cubuk(y3,x,0,Z+2.12,x,2.75,Z+2.12,.055,mobil?8:12);kutu(y4,x,.05,Z+2.12,.18,.12,.18,{k:1})}
  kutu(y3,0,2.80,Z+2.14,34.4,.22,.12,{k:1});kutu(y2,0,2.98,Z+.95,34.8,.05,2.9,{yat:1,rz:0,k:1.4});kutu(y3,0,2.98,Z+2.42,34.8,.16,.06,{k:1});for(let x=-17;x<=17;x+=.72)kutu(y4,x,2.92,Z+1.2,.06,.09,2.3,{k:1});
  const yes=new T.Color(0x1f4d38),sd=DM.doku(q,D,'ahir-sedir-n',1),MY=std(yes,{normalMap:sd,roughness:.5}),MB=std(0xf1efe8,{roughness:.62}),siva=std(0xece6d8,{roughness:.95,map:tex(256,256,(c,w,h)=>{const r=rasgele(19);c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<300;i++){const x=r()*w,y=r()*h,k=16+r()*40,g=c.createRadialGradient(x,y,0,x,y,k);g.addColorStop(0,'rgba(140,130,112,.020)');g.addColorStop(1,'rgba(140,130,112,0)');c.fillStyle=g;c.fillRect(x-k,y-k,2*k,2*k)}},{tekrar:[1,1]})});for(const m of [MY,MB,siva])m.envMapIntensity=.55;
  for(const [y,m] of [[y1,siva],[y2,MY],[y3,MB],[y4,std(0x9a968c,{roughness:.9})]]){m.envMapIntensity=Math.min(.6,m.envMapIntensity);golge(put(geo(T,y),m))}
  {const n0=(o.no||4)-2,pg=new T.CircleGeometry(.24,28);for(let i=-3;i<=3;i++){const no=n0+i+2;if(no<1)continue;const t=tex(128,128,(c,w,h)=>{c.fillStyle='#f4f1e6';c.beginPath();c.arc(64,64,63,0,7);c.fill();c.lineWidth=6;c.strokeStyle='#1f4d38';c.beginPath();c.arc(64,64,56,0,7);c.stroke();c.fillStyle='#1f4d38';c.font='700 82px "ATM Dar",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(no,64,69)});put(pg,std(0xffffff,{map:t,roughness:.5}),i*EN,2.36,Z+.012)}}
  /* saksılar ve ağaçlar */
  const r=rasgele(77),n=(a,b)=>a+(b-a)*r(),ag=(t,L,o9={})=>DM.agac(q,D,t,L,{kis,guz,parlak:yag?1.0:1.5,...o9});ag('jak',[[-9,-13,11,1,.4],[3,-15,12,3,.6],[13,-13.5,10.5,5,.3]]);ag('fistik',[[-16,-12,9.5,2,.4],[21,-14,10,4,.6]]);ag('ts2',[[-3,-10,6.2,2,.5],[8,-10.5,6.6,4,.7]]);ag('simsir',[[-7.25,Z+2.35,.62,1,.4],[-4.35,Z+2.35,.66,3,.6],[4.35,Z+2.35,.64,5,.5],[7.25,Z+2.35,.6,2,.4]]);
  /* insanlar */
  q.sey=S.seyis({g:S.geo(TD.H.seyis.g,TD),J:TD.H.seyis.J,m:B.kisiM(G.silk1||'#0f4a33')});q.seyK=new T.Group;q.seyK.add(q.sey.kok);sc.add(q.seyK);golge(q.sey.ag);q.taban(q.seyK);const de=std(0x4a2a18,{roughness:.55});q.ip=golge(put(new T.CylinderGeometry(.0085,.0085,1,6),de),true,false);q.sark=golge(put(new T.CylinderGeometry(.008,.006,.42,6),de),true,false);
  q.ste=new T.Group;q.ste.visible=false;sc.add(q.ste);q.steH=golge(put(new T.CylinderGeometry(.0045,.0045,1,8),std(0x15181b,{roughness:.45}),0,0,0,q.ste),true,false);q.steD=golge(put(new T.CylinderGeometry(.022,.022,.014,20),std(0xc9cdd0,{metalness:1,roughness:.2}),0,0,0,q.ste),true,false);
  /* damlalar ve buğu */
  {const N=mobil?26:60,g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3).fill(-9),3));q.dam=new T.Points(g,new T.PointsMaterial({color:0xe9f1f6,size:.016,transparent:true,opacity:.85,depthWrite:false}));q.dam.frustumCulled=false;sc.add(q.dam);q.damL=Array.from({length:N},()=>({t:-r()*3,x:0,z:0,y:0}))}
  YAGIS.ort(q);return q}
 async function kisiKur(q,g,ad,kavra){g=KISI.temiz(g);try{await KISI.hazirla(g)}catch(e){return}if(A!==q)return;const y=KISI.kur(q.T,g,{ekuri:[G.silk1,G.silk2],kavra}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.userData.y=-y.taban*y.olc;K.add(y.kok);q.taban(K);K.visible=false;q.sc.add(K);q[ad]={y,K,I:y.I,canli:y.canli};q.ren.compile(q.sc,q.cam)}
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;q.ren.setPixelRatio(Math.min(devicePixelRatio||1,q.mobil?1.6:2));q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h}return true}
 function kare(q,t){
  if(!boyut(q))return;const g=t/1000,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;q.T0??=g;const s=g-q.T0,yk=q.sabit?1:1-Math.pow(.94,dt*60),as=q.cam.aspect,o=q.at,ter=q.o.ter,hz=Math.max(0,Math.min(1,(ter-.3)/.5)),R=q.rr;
  /* at: terledikçe huzursuz; başını savurur, ön ayağıyla eşeler, kuyruğunu sallar */
  if(!q.hr)q.hr={t:g+1.2,sav:-9,es:-9,y:0,hy:0,p:0,hp:0};const h=q.hr;if(g>h.t){h.t=g+(1.3+R()*2.6)*(1.35-hz*.6);const z=R();h.hy=(R()-.5)*(.25+.55*hz);h.hp=(R()-.4)*(.10+.22*hz);if(z<.42*hz+.08)h.sav=g;else if(z>1-.34*hz&&!q.vetVar)h.es=g}
  const e=q.sabit?1:1-Math.pow(.955,dt*60);h.y+=(h.hy-h.y)*e;h.p+=(h.hp-h.p)*e;const sv=g-h.sav<1.0?Math.sin((g-h.sav)*pi)*Math.sin((g-h.sav)*13):0,es=g-h.es<1.7?Math.sin((g-h.es)/1.7*pi):0,ek=es?es*(.55+.45*Math.sin((g-h.es)*8.2)):0,sol=.020*Math.sin(g*(2.0+2.4*hz));
  o.a.poz({faz:.22,w:0,yur:.24,t:g*(1+.5*hz),guc:0,ter:Math.min(1,ter*1.15),kopuk:terKop(ter),hiz:0,tep:.35*hz*Math.max(0,Math.sin(g*.9)),yan:{boyun1:h.y*.35,boyun2:h.y*.35+sv*.05,boyun3:h.y*.2,kafa:h.y*.25+sv*.10},ekle:{boyun1:h.p*.45-.03+sv*.10,boyun2:h.p*.3+sv*.08,kafa:-h.p*.4+sv*.22,cene:-.05*Math.max(0,Math.sin(g*5.2))*(.3+hz),onkolL:.62*ek,oincikL:-.95*ek,obilekL:-.35*ek}});o.k.position.set(.18,.0,0);o.k.updateMatrixWorld(true);
  /* seyis: atın önünde, kameradan yana */
  const K=q.seyK;K.position.set(-1.92,0,.62);K.rotation.y=pi/2+.62;q.sey.dur({t:g,o:2.2,gov:[.04,.01],bas:[-.10+.10*Math.sin(g*.4),.02],R:{h:[-.05,1.24+.05*sv,.42],y:[-.7,-1,-.3],av:[.5,-.6,0]},L:{h:[.13,1.02,.35],y:[.7,-1,-.3],av:[-.6,-.5,0]}});K.updateMatrixWorld(true);q.b9.set(...o.a.noktaTasi('cene',q.S.H.gem.L)).applyMatrix4(o.a.kok.matrixWorld);q.e9.set(...q.sey.avuc.R).applyMatrix4(K.matrixWorld);q.kay9(q.ip,q.b9,q.e9);q.b9.copy(q.e9);q.b9.y-=.36;q.b9.x+=.05+.02*Math.sin(g*2);q.b9.z+=.04;q.kay9(q.sark,q.e9,q.b9);
  /* sahibi: kenardan bakar; veteriner: kalbini dinler */
  const o9=q.o;if(q.kisi&&!o9.tal){const y=q.kisi,P=y.K;P.visible=as>1.05||!q.vetVar;P.position.set(as<1.05?1.72:2.18,P.userData.y,as<1.05?1.05:.98);P.rotation.y=-pi/2-.45;y.I.dur({t:g,o:.4,gov:[.03*Math.sin(g*.4),-.02],bas:[.06*Math.sin(g*.5),.03],R:{h:[-.018,.965,.225],y:[-.8,-1,-.3],av:[.25,.1,-1],bil:-.15},L:{h:[.030,.985,.250],y:[.8,-1,-.3],av:[-.25,.1,-1],bil:-.15}});const c=(g*.27)%1;y.canli.kap.value=c<.045?Math.sin(c/.045*pi):0;y.canli.gul.value=.1}
  if(o9.tal)TALS.kare(q,g,dt,as);
  q.ste.visible=false;if(q.vet){const y=q.vet,W=y.K,v=q.vetVar;W.visible=!!v;if(v){const N=q.V(...o.a.noktaTasi('orta',[.262,1.02,.40])).applyMatrix4(o.a.kok.matrixWorld);W.position.set(N.x+.50,W.userData.y,N.z+.36);W.rotation.y=Math.atan2(N.x-W.position.x,N.z-W.position.z);W.updateMatrixWorld(true);const ye=p=>W.worldToLocal(q.V().copy(p)).toArray(),e1=ye(N);e1[2]-=.016;const duz={av:[0,-1,.1],bil:-1.12};
    y.I.dur({t:g,o:.7,gov:[0,-.10],bas:[0,Math.max(-.42,Math.min(.10,(N.y-1.45)*.45))],L:{h:e1,y:[.8,-.7,-.4],...duz},R:{h:[-.05,1.20,.29],y:[-.8,-1,-.2],av:[.3,.25,-1]}});q.ste.visible=true;q.steD.position.copy(N);q.steD.quaternion.setFromUnitVectors(q.V(0,1,0),q.V(0,0,1));const bn=q.V(0,y.I.boy()-.05,.085).applyMatrix4(W.matrixWorld);q.kay9(q.steH,bn,N);const c=(g*.29)%1;y.canli.kap.value=c<.05?Math.sin(c/.05*pi):0}}
  /* damlalar: karnın ve göğsün altından */
  {const p=q.dam.geometry.attributes.position,yo=ara(.5,.9,ter);q.dam.visible=yo>.02;if(yo>.02){for(let i=0;i<q.damL.length;i++){const d=q.damL[i];d.t+=dt||.016;if(i>q.damL.length*yo){p.setY(i,-9);continue}if(d.t>=0&&!d.v){d.v=1;const b=R()<.62;const zz=b?-.55+R()*.95:.52+R()*.25,xx=(R()-.5)*(b?.34:.16),w=q.V(...o.a.noktaTasi('orta',[xx,b?.955+Math.abs(xx)*.5:1.08,zz])).applyMatrix4(o.a.kok.matrixWorld);d.x=w.x;d.y=w.y;d.z=w.z}if(d.v){const y=d.y-4.9*d.t*d.t;if(y<.01){d.t=-R()*(3.2-2.2*yo);d.v=0;p.setY(i,-9)}else p.setXYZ(i,d.x,y,d.z)}}p.needsUpdate=true}}
  /* kamera: bütün at, boyun, kasık; veterinerde kalbin yanı */
  const dar=as<1.35,KM=(px,py,pz,bx,by,bz,f)=>({x:px,y:py,z:pz,bx,by,bz,f}),dn=(s%17);let hd;if(q.vetVar)hd=dar?KM(-2.3,1.55,2.9,-.05,1.16,.25,44):KM(-2.6,1.55,3.0,-.02,1.20,.25,33);else if(dn<6.5||q.sabit&&q.kam==='genel')hd=dar?KM(-1.7,1.5,5.0,-.15,1.10,0,46):KM(-1.9,1.5,5.2,-.05,1.10,0,34);else if(dn<11.5)hd=dar?KM(-1.9,1.75,2.5,-.72,1.52,.05,38):KM(-1.9,1.75,2.6,-.66,1.50,.05,30);else hd=dar?KM(1.6,1.05,2.9,.55,1.02,.05,38):KM(1.7,1.05,3.0,.50,1.02,.05,29);
  if(q.sabit&&q.kam==='boyun')hd=KM(-1.9,1.75,2.6,-.66,1.50,.05,30);if(q.sabit&&q.kam==='kasik')hd=KM(1.7,1.05,3.0,.50,1.02,.05,29);if(o9.tal)hd=TALS.kam(q,s,as);if(!q.k0)q.k0={...hd};const k=q.k0;for(const c in hd)k[c]+=(hd[c]-k[c])*(q.sabit?1:yk*.45);const sal=q.sabit?0:1;q.cam.fov=k.f;q.cam.near=.1;q.cam.far=900;q.cam.updateProjectionMatrix();q.cam.position.set(k.x+.03*Math.sin(g*.29)*sal,k.y+.015*Math.sin(g*.37)*sal,k.z);q.cam.lookAt(k.bx,k.by,k.bz);q.ren.render(q.sc,q.cam);
  if(q.vetVar&&g-q.vetVar.t0>(q.vetVar.sure)){const c=q.vetVar.cb;q.vetVar=q.vetVar.kal?{...q.vetVar,sure:1e9,cb:null}:null;if(c)c()}}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected||q.kap.offsetParent===null)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Padok',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* o: {i at, ter 0-1, no kulvar} */
 async function ac(kap,o){
  kapat();const no=++istek,yag=weatherOf(G.day)>0,kis=mevsimOf(G.day)===0;o.gok=yag?gokYag9(o.sehir):kis?'gokb9':'gok9';const pp=DM.topla(['ahir-zemin','ahir-zemin-n','ahir-sedir-n','cim9','cimn9',o.gok,...DM.agacDosya(AGAC,kis,getGrade()<2)]).catch(e=>(console.warn('Padok dosyası',e),null)),ku=await HALKA.bekle(kap,()=>no===istek),D=await pp;if(!ku||!D||no!==istek||!kap.isConnected)return false;let q;
  try{q=kur(kap,ku,D,o);q.rr=q.rasgele((hashStr(HORSES[o.i][0]+G.day)>>>0)%2147483646+1);const a=q.at=o.tal?TALS.eyerli(q,o):q.atYap(o.i);a.k.visible=true;a.k.rotation.y=-pi/2;q.taban(a.k,1.25,2.7,.58)}catch(e){console.warn('Padok',e);return false}
  A=q;kap.prepend(q.cv);boyut(q);kisiKur(q,sahipGorunus({mine:1},false),'kisi').then(()=>{if(A===q)return o.tal?kisiKur(q,TALS.gorunus(o.j),'jok',true).then(()=>{if(A===q&&q.jok)TALS.giydir(q)}):kisiKur(q,VETG,'vet')}).catch(e=>console.warn('Padok kişisi',e));dongu(q);return true}
 function kapat(){istek++;const q=A;A=null;if(!q)return;try{for(const k of ['kisi','vet','jok'])if(q[k])q[k].y.at()}catch(e){}q.sira=null;HALKA.bosalt(q)}
 return{ac,kapat,acik:()=>!!A,sahne:()=>A,kare:t=>A&&kare(A,t),vet(sure,cb,kal){const q=A;if(!q||!q.vet){if(cb)setTimeout(cb,600);return}q.vetVar={t0:q.gs||0,sure,cb,kal};q.k0=null},ter(v){if(A)A.o.ter=v},tal(kip){const q=A;if(q){q.dr={...(q.dr||{}),kip,t0:q.gs||0}}}}})();
/* ===== START MAKİNESİ, yakından (28.12.2026-5) =====
   Makine kendi modelimizdir (gorsel3/start): dolgulu bölmeler, yaylı ön kapaklar, arka kapaklar, tekerlekli şasi. Model +x yönüne koşar; sahnede -x'e çevrilir. */
const STARTM=(()=>{let P=null,HZ=null;const pi=Math.PI;
 function paket(mobil){return P||(P=(async()=>{if(!window.START9)await new Promise((ok,ret)=>{const s=document.createElement('script');s.src='./start-v1'+(mobil?'m':'')+'.js?v=1';s.onload=ok;s.onerror=()=>ret(new Error('start makinesi'));document.head.append(s)});const e=await safkanAc(window.START9);delete window.START9;return HZ=e})().catch(e=>{P=null;throw e}))}
 /* parça geometrileri: {bolme,kapi,arka,ust,uc,cekis}; ger: boyuna uzatma (koşuda bölmeler daha uzundur) */
 function geolar(T,e,ger){const V=e.H,b=e.b,o=e.o,al=(C,p,n)=>new C(b.slice(o+p,o+p+n*C.BYTES_PER_ELEMENT)),G={};for(const m of V.m){const nv=m.nv,ps=al(Uint16Array,m.p,nv*3),p=new Float32Array(nv*3);for(let i=0;i<nv*3;i++)p[i]=m.mn[i%3]+ps[i]/65535*(m.mx[i%3]-m.mn[i%3]);if(ger&&m.g!=='kapi'&&m.g!=='arka')for(let i=0;i<nv*3;i+=3)p[i]=ger(p[i]);const g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(al(Int8Array,m.n,nv*4),4,true));g.setAttribute('aRen',new T.BufferAttribute(al(Uint8Array,m.c,nv*4),4,true));g.setAttribute('aEk',new T.BufferAttribute(al(Uint8Array,m.e,nv*4),4,true));g.setIndex(new T.BufferAttribute(al(Uint16Array,m.t,m.nt*3),1));G[m.g]=g}return{A:V.A,G}}
 /* boya ve dolgu: renk, pürüz, metal ve kuytu köşelerden, vEk.w dolgu; o: {kir toz rengi, met metal payı, anahtar} */
 function malzeme(T,o={}){const U={uLam:{value:.4},uKir:{value:new T.Color(...(o.kir||[.30,.235,.155]))},uMet:{value:o.met??1}},m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:1});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='attribute vec4 aRen,aEk;varying vec4 vRen,vEk;varying vec3 vYe;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRen=aRen;vEk=aEk;vYe=position;');
   s.fragmentShader='varying vec4 vRen,vEk;varying vec3 vYe;uniform float uLam,uMet;uniform vec3 uKir;\nfloat h11(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}\nfloat gr11(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h11(i),h11(i+vec3(1,0,0)),f.x),mix(h11(i+vec3(0,1,0)),h11(i+vec3(1,1,0)),f.x),f.y),mix(mix(h11(i+vec3(0,0,1)),h11(i+vec3(1,0,1)),f.x),mix(h11(i+vec3(0,1,1)),h11(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader.replace('#include <color_fragment>',`vec3 rn9=pow(vRen.rgb,vec3(2.2));float ki9=gr11(vYe*vec3(3.1,4.7,3.1))*.6+gr11(vYe*13.)*.4,to9=smoothstep(.95,.05,vYe.y)*smoothstep(.30,.75,ki9),pd9=vEk.w,mt9=vEk.y*uMet;rn9*=mix(mix(1.,.90+.16*ki9,1.-vEk.y),.86+.30*gr11(vYe*vec3(2.3)),pd9);rn9=mix(rn9,uKir,to9*mix(.50*(1.-vEk.y*.5),.42,pd9));diffuseColor.rgb*=rn9;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vRen.a+(ki9-.5)*mix(.22,.16,pd9)+to9*.25,.12,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mt9;').replace('#include <emissivemap_fragment>','if(vEk.z*255.>2.5)totalEmissiveRadiance+=rn9*uLam*2.4;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse*=vEk.x;reflectedLight.indirectSpecular*=vEk.x*mix(vEk.x,1.,.35);')};m.customProgramCacheKey=()=>'start9'+(o.anahtar||'');return m}
 /* numara levhası ve yan yazı resimleri */
 const levha=(c,w,h,no)=>{c.fillStyle='#f6f4ec';c.fillRect(0,0,w,h);c.fillStyle='#14202b';c.font='700 '+h*.92+'px "ATM Dar",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(no,w/2,h*.55)};
 const yan=(c,w,h,bas,alt,ad)=>{c.fillStyle='#f6f4ec';c.fillRect(0,0,w,h);c.fillStyle='#0f5a42';c.fillRect(0,h*.74,w,h*.26);c.fillStyle='#e9bd2b';c.fillRect(0,h*.705,w,h*.035);const at=document.querySelector('.anaLogo path'),en=h*1.83;c.fillStyle='#0f5a42';if(at){const p=new Path2D(at.getAttribute('d')),k=.40*en/697;c.save();c.translate(w*.5-en*.46,h*.52);c.scale(k,k);c.translate(-227,433);c.fill(p);c.restore()}
  c.textBaseline='middle';c.textAlign='left';const yz=(t,y,h9)=>{let s9=h9*h;do{c.font='700 '+s9+'px "ATM Dar",Arial';s9*=.97}while(c.measureText(t).width>en*.47);c.fillText(t,w*.5-en*.01,h*y)};yz(bas,.29,.46);yz(alt,.575,.21);
  c.fillStyle='#f6f4ec';c.font='700 '+h*.15+'px "ATM Dar",Arial';c.textAlign='center';c.letterSpacing='5px';c.fillText(ad.toLocaleUpperCase('tr-TR'),w/2,h*.875,w*.9);c.letterSpacing='0px'};
 return{paket,geolar,malzeme,levha,yan,get hazir(){return HZ}}})();
/* start çalışması ve koşu günü makineye giriş */
const STARTB=(()=>{
 let A=null,istek=0;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,DM=DISMEKAN,{yigin,kutu,cubuk,geo}=AHIR.ins,AGAC=['jak','fistik','kavak','ts2','servi','simsir'];
 function kur(kap,ku,D,o){
  const B=HALKA.temel(kap,ku),{T,sc,ren,mobil,S,D:TD,golge,put,std,tex,rasgele,V}=B,yag=weatherOf(G.day)>0,m9=mevsimOf(G.day),kis=m9===0,guz=m9===3,q={...B,o,k0:null};ren.toneMappingExposure=yag?1.35:1.02;YAGIS.sar(o.sehir);YAGIS.kur(q,{sehir:o.sehir,alan:[-6,6,-3.5,4.5],kutu:[18,9,16]});
  /* gök, ışık, zemin */
  const yon=.62,el=.70;DM.gok(q,D,o.gok,yon,{zemin:yag?0x6a5f50:0xa08a68,zeminGuc:yag?.7:.85,gokGuc:yag?1.5:1.2,gunes:yag?0:42,ufuk:yag?0x5d6660:0x6b7450});sc.fog=new T.Fog(yag?0xa9adb2:0xc6d4de,30,240);DM.dag(q,D,o.sehir,yag?0xa9b0b6:0xc3d2df,yag?.25:0,yag?.8:1);
  const ana=new T.DirectionalLight(yag?0xe9eef5:0xfff0d6,yag?1.15:3.2);ana.position.set(Math.sin(yon)*Math.cos(el)*22,Math.sin(el)*22,Math.cos(yon)*Math.cos(el)*22);ana.target.position.set(.4,.8,0);ana.castShadow=true;ana.shadow.mapSize.set(mobil?1024:2048,mobil?1024:2048);Object.assign(ana.shadow.camera,{left:-7.4,right:7.4,top:5.4,bottom:-5.4,near:2,far:44});ana.shadow.bias=-.0005;ana.shadow.normalBias=.02;ana.shadow.radius=yag?8:3.2;sc.add(ana,ana.target);q.ana=ana;sc.add(new T.HemisphereLight(yag?0xdfe5ec:0xcfe0f2,0x7a6a50,yag?.75:.5));
  DM.cim(q,D,{w:240,h:120,z:-68,y:-.02,kuru:kis?.6:.3});DM.cim(q,D,{w:240,h:40,z:29,y:-.02,kuru:kis?.6:.3});CIFTLIK.uzak(q,D,{sehir:o.sehir,us:amrMi(),kuru:kis?.6:.3,yas:[[-130,-62,130,50]],cit:[[-70,-104,-14,-68],[2,-108,60,-68]],at:[[-44,-82,.8],[-30,-90,2.0],[34,-84,-1.1]]});
  const zm=std(0xffffff,{map:DM.doku(q,D,'kum9'),normalMap:DM.doku(q,D,'kumn9',1),normalScale:new T.Vector2(1.15,1.15),roughness:yag?.55:.96});zm.envMapIntensity=.6;zm.onBeforeCompile=s=>{s.vertexShader='varying vec2 vYr;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vYr=y9.xz;vMapUv=y9.xz/1.7;vNormalMapUv=vMapUv;}');
   s.fragmentShader='varying vec2 vYr;\n'+DM.GUR+`float iz9(vec2 p){vec2 i=floor(p),r=vec2(0.);float d=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=i+vec2(float(x),float(y));float h=h10(g);if(h<.45)continue;vec2 c=g+.25+.5*vec2(h10(g+7.),h10(g+13.)),q=p-c;float a=(h10(g+3.)-.5)*1.1,cs=cos(a),sn=sin(a);q=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y);float e=length(q*vec2(1.,1.18));float de=.35+.65*h10(g+21.);d=max(d,de*(1.-smoothstep(.10,.26,e))*(.72+.28*smoothstep(.06,.16,e))*smoothstep(-.20,-.06,-q.x+.05));}return d;}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float a=gur10(vYr*.21+3.),b=gur10(vYr*1.1+9.),uz=1.-smoothstep(.25,.9,fwidth(vYr.y)*52./3.14),tr=mix(.5,sin(vYr.y*52.+gur10(vYr*vec2(.9,.4))*2.6)*.5+.5,uz),yk=smoothstep(3.9,1.6,abs(vYr.y))*(.45+.55*gur10(vYr*.8)),iz=iz9(vYr*vec2(3.0,3.4))*yk;vec3 dt=diffuseColor.rgb*4.65;diffuseColor.rgb=dt*mix(vec3(.300,.205,.118),vec3(.375,.268,.160),a*.6+b*.4)*(1.-.17*(1.-tr)*(1.-yk*.8))*(1.-.20*iz*uz)*${yag?'.62':'1.'};}`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {float yk=smoothstep(3.9,1.6,abs(vYr.y));float uz=1.-smoothstep(.25,.9,fwidth(vYr.y)*52./3.14),e=cos(vYr.y*52.+gur10(vYr*vec2(.9,.4))*2.6)*.20*(1.-yk*.75)*uz;vec2 p=vYr*vec2(3.0,3.4);float k=.03,h0=iz9(p)*yk*(.45+.55*gur10(vYr*.8)),hx=iz9(p+vec2(k,0.))*yk*(.45+.55*gur10(vYr*.8)),hz=iz9(p+vec2(0.,k))*yk*(.45+.55*gur10(vYr*.8));vec3 dn=vec3((hx-h0)*2.2*uz,0.,(hz-h0)*2.2*uz+e);normal=normalize(normal+(viewMatrix*vec4(dn,0.)).xyz);}`)};zm.customProgramCacheKey=()=>'sb-kum'+(yag?1:0);
  {const p=put(new T.PlaneGeometry(240,17.2),zm,0,0,-.4);p.rotation.x=-pi/2;p.receiveShadow=true}
  /* korkuluk, uzak ağaçlar */
  {const y=yigin();for(const z of [-9.1]){cubuk(y,-70,1.10,z,70,1.10,z,.055,mobil?8:12);for(let x=-70;x<=70;x+=2.6){cubuk(y,x,0,z-.42,x,.86,z-.24,.034,8);cubuk(y,x,.86,z-.24,x,1.10,z,.030,8)}}const m=std(0xf2f0e8,{roughness:.42});golge(put(geo(T,y),m))}
  {const r=rasgele(41),ag=(t,L,o9={})=>DM.agac(q,D,t,L,{kis,guz,parlak:yag?1.0:1.45,...o9});ag('jak',[[-20,-25,9.5,1,.4],[-7,-29,10.5,2,.6],[9,-26,9,3,.3],[24,-30,11,4,.5],[-37,-33,11,5,.5],[40,-36,10,6,.6]]);ag('fistik',[[-13,-33,9,2,.4],[17,-35,10,4,.6],[-46,-40,10,1,.5]]);ag('kavak',Array.from({length:11},(_,i)=>[-52+i*10.6+r()*3,-52-r()*5,13+r()*4,r()*6,r()]));ag('servi',[[2,-34,8,1,.4],[31,-34,8.5,2,.6]]);ag('ts2',Array.from({length:9},(_,i)=>[-44+i*11+r()*4,-20-r()*3,2.6+r()*1.2,r()*6,r()]))}
  /* makine */
  const M=q.M=STARTM.geolar(T,D.start),MZ=q.MZ=STARTM.malzeme(T),W=M.A.W,K=q.K=new T.Group;K.rotation.y=pi;sc.add(K);
  const koy=(ad,kap,x=0,y=0,z=0,f)=>{const g=golge(new T.Mesh(M.G[ad],MZ));g.position.set(x,y,z);if(f)f(g);kap.add(g);return g},N=q.N=3;
  for(let i=0;i<=N;i++)koy('bolme',K,0,0,(i-N/2)*W);q.onk=[];q.ark=[];
  for(let i=0;i<N;i++){const z=(i-(N-1)/2)*W;koy('ust',K,0,0,z);for(const s of [1,-1]){q.onk.push([koy('kapi',K,M.A.XO+.02,0,z-s*W/2,g=>g.scale.z=s),s,i]);q.ark.push([koy('arka',K,M.A.XA-.02,0,z-s*W/2,g=>g.scale.z=s),s,i])}
   const no=tex(256,128,(c,w,h)=>STARTM.levha(c,w,h,String(N-i))),nm=std(0xffffff,{map:no,roughness:.5});const n1=put(new T.PlaneGeometry(W-.06,.50),nm,1.3475,3.13,z,K);n1.rotation.y=pi/2;const n2=put(new T.PlaneGeometry(W-.06,.50),nm,1.2985,3.13,z,K);n2.rotation.y=-pi/2;const n3=put(new T.PlaneGeometry(.36,.25),nm,-1.4535,2.95,z,K);n3.rotation.y=-pi/2}
  koy('uc',K,0,0,N/2*W);koy('uc',K,0,0,-N/2*W,g=>g.scale.z=-1);koy('cekis',K,0,0,-N/2*W-.02,g=>g.scale.z=-1);
  {const y=tex(1024,560,(c,w,h)=>STARTM.yan(c,w,h,'START','ÇALIŞMASI',G.kim&&G.kim.hara||G.stable||'')),m=std(0xffffff,{map:y,roughness:.45});for(const s of [1,-1]){const p=put(new T.PlaneGeometry(2.50,1.36),m,-.06,1.87,s*(N/2*W+.713),K);if(s<0)p.rotation.y=pi}}
  /* at ve jokey */
  const at=q.atJ=i=>{const g=atGorunum(i),h9=hashStr(HORSES[i][0])>>>0,a=S.yap({no:2,...g,forma:G.silk1||'#0f4a33',forma2:G.silk2||'#f2c500',desen:G.desen||4,kask:h9%6,ortu:['#f4f2ea','#14202b'],buyuk:!mobil,kapuson:null,post:false,bandaj:null,bandajArka:false}),k=new T.Group;a.ayrinti(mobil?1:0);for(const m of a.parca)golge(m);a.kok.scale.setScalar(a.olc);k.add(a.kok);sc.add(k);B.taban(k,1.25,2.7,.58);return{i,a,k}};q.at=at(o.i);
  /* insanlar: seyis, iki görevli */
  const sy=(r)=>{const s=S.seyis({g:S.geo(TD.H.seyis.g,TD),J:TD.H.seyis.J,m:B.kisiM(r)}),k=new T.Group;k.add(s.kok);sc.add(k);golge(s.ag);B.taban(k);return{s,k}};q.sey=sy(G.silk1||'#0f4a33');q.g1=sy('#e0a21c');q.g2=sy('#e0a21c');
  const de=std(0x4a2a18,{roughness:.55});q.ip=golge(put(new T.CylinderGeometry(.0085,.0085,1,6),de),true,false);q.sark=golge(put(new T.CylinderGeometry(.008,.006,.42,6),de),true,false);
  YAGIS.ort(q);return q}
 async function kisiKur(q,g,ad){g=KISI.temiz(g);try{await KISI.hazirla(g)}catch(e){return}if(A!==q)return;const y=KISI.kur(q.T,g,{ekuri:[G.silk1,G.silk2]}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.userData.y=-y.taban*y.olc;K.add(y.kok);q.taban(K);q.sc.add(K);q[ad]={y,K,I:y.I,canli:y.canli};q.ren.compile(q.sc,q.cam)}
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;q.ren.setPixelRatio(Math.min(devicePixelRatio||1,q.mobil?1.6:2));q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h}return true}
 /* kapaklar: açık 1, kapalı 0 */
 function kapaklar(q,on,ar){for(const [g,s,i] of q.onk){const a=i===1?on:0;g.rotation.y=s*(.20+a*1.62)}for(const [g,s,i] of q.ark){const a=i===1?ar:0;g.rotation.y=-s*(.04+a*1.95)}}
 /* ---- ayak çözücü: gövde nasıl durursa dursun tırnak verilen yere basar. Yan düzlemde önce bacağın boyu (dirsek; diz ile topuk birlikte), sonra yönü bulunur ---- */
 function cozKur(S){
  const J=S.J,ix=S.ix,yz=n=>[J[ix[n]][1],J[ix[n]][2]],don=(a,v)=>{const c=Math.cos(a),s=Math.sin(a);return[c*v[0]+s*v[1],-s*v[0]+c*v[1]]},f=(a,b)=>[a[0]-b[0],a[1]-b[1]],ek=(a,b)=>[a[0]+b[0],a[1]+b[1]],ac=v=>Math.atan2(v[1],-v[0]),boy=v=>Math.hypot(v[0],v[1]);
  const G0=yz('gogus'),KU=yz('kurekL'),KO=yz('kolL'),ON=yz('onkolL'),OI=yz('oincikL'),OB=yz('obilekL'),OT=yz('otirnakL'),UY=yz('uylukL'),BA=yz('baldirL'),AI=yz('aincikL'),AB=yz('abilekL'),AT=yz('atirnakL'),R=1.10;
  /* t: 'o' ön, 'a' arka; gp gövde eğimi, kz [y,z] gövde kayması; hy,hz tırnak eklemi; e: diz (4), bilek (5 ön, 6 arka), t tırnağın eğimi. Döner: açılar */
  return function(t,gp,kz,hy,hz,e){const T=[hy,hz],K0=ek(G0,kz);let v,kk=0,A0,B,lo,hi,om;
   if(t==='o'){const Q=ek(K0,don(gp,f(KO,G0)));kk=Math.max(-.22,Math.min(.22,(hz-Q[1]+.20)*.20));const ku=ek(K0,don(gp,f(KU,G0)));om=ek(ku,don(gp+kk,f(KO,KU)));A0=f(ON,KO);const b0=ek(f(OI,ON),don(e[4]||0,ek(f(OB,OI),don(e[5]||0,f(OT,OB)))));B=v=>don(v,b0);lo=1.55;hi=ac(A0)-ac(b0)+.004}
   else{om=ek(K0,don(gp,f(UY,G0)));A0=f(BA,UY);B=v=>don(v,ek(f(AI,BA),don(-R*v,ek(f(AB,AI),don(e[6]||0,f(AT,AB))))));lo=e.lo??-1.45;hi=.42}
   const D=boy(f(T,om)),L=v=>boy(ek(A0,B(v)));/* lo kısa, hi uzun */let a=lo,b=hi;if(D>=L(hi))v=hi;else if(D<=L(lo))v=lo;else{for(let i=0;i<18;i++){const m=(a+b)/2;if(L(m)<D)a=m;else b=m}v=(a+b)/2}
   const th=ac(f(T,om))-ac(ek(A0,B(v)));let r;if(t==='o'){r=[gp,kk,th-gp-kk,v,e[4]||0,e[5]||0,0]}else r=[gp,0,0,th-gp,v,-R*v,e[6]||0,0];let to=0;for(const x of r)to+=x;r[r.length-1]=(e.t||0)-to;return r}}
 const AYAK=[['o','L'],['o','R'],['a','L'],['a','R']],AD9={o:['','kurek','kol','onkol','oincik','obilek','otirnak'],a:['','','','uyluk','baldir','aincik','abilek','atirnak']};
 /* ---- kurgu: atın yolu baştan hesaplanır, kare yalnız zamana bakar ---- */
 const ADIM=1.86,GEN0=.33;
 function kurgu(q,tip){
  const o=q.at,c=o.a.olc,dt=1/60,Y={tip,X:[],F:[],U:[],K:[],G:[],olay:{},adim:[[],[],[],[]],bas:null},zor=tip!=='iyi';let x=6.5,f=.05,u=1,t=0;
  const ekle=(k,g)=>{Y.X.push(x);Y.F.push(f);Y.U.push(u);Y.K.push(k);Y.G.push(g);t+=dt};
  /* xh'ye kadar yürür; hız hz, sonunda duracaksa yavaşlar */
  const yuru=(xh,hz,dur=true,g)=>{let n=0;while(x>xh+.004&&n++<1500){const hd=dur?Math.max(.10,Math.min(1,Math.sqrt((x-xh)/.45))):1;u+=(hd-u)*.085;const v=hz*u;x-=v*dt;f+=v*dt/(ADIM*c*(GEN0+(1-GEN0)*u));ekle(0,g)}},bekle=(sn,g)=>{for(let i=0;i<sn/dt;i++){u+=(0-u)*.12;ekle(0,g)}};
  const DUR=.36;
  if(!zor){yuru(DUR,1.22);Y.olay.icerde=t;bekle(.5)}
  else{
   /* hızla gelir, kapağın önünde çakılır: durduğu an ön sol ayağı ilerdedir (faz .83) */
   const xs=3.62;let y0=Math.floor((6.5-xs)/(ADIM*c));f=.83-(6.5-xs)/(ADIM*c)+y0+1;while(x>xs){x-=1.30*dt;f+=1.30*dt/(ADIM*c);u=1;ekle(0)}
   const t0=t;Y.olay.dur=t;o.a.poz({faz:f,w:0,yur:1,t:0});const ay=AYAK.map(([a,s])=>{const p=o.a.kemikYer((a==='o'?'otirnak':'atirnak')+s);return[p[2],p[1]]});
   /* ayak yerleri dünyada: x = gövde - z*boy */
   const D=ay.map(p=>x-p[0]*c),ye=(i,a,b,x1,h=.11)=>{const L=Y.adim[i],x0=L.length?L[L.length-1][3]:D[i];L.push([t0+a,t0+b,x0,x1,h])};Y.ilk=ay.map(p=>p[1]);
   ye(1,0,.30,x-.72*c,.10);ye(3,0,.34,x+.40*c,.10);
   /* geri geri: çapraz çiftler */
   ye(3,1.05,1.45,x+1.02,.13);ye(0,1.12,1.52,x-.36,.14);ye(2,1.50,1.90,x+1.36,.13);ye(1,1.58,1.98,x-.02,.14);ye(3,1.98,2.34,x+1.52,.10);ye(0,2.06,2.42,x+.16,.12);
   const xb=x,E=8.4,yer=s=>xb-.14*ara(0,.35,s)+.40*ara(.25,1.05,s)+.62*ara(1.05,2.45,s)-(tip!=='girmez'?.16*ara(5.7,7.4,s):0);Y.ik=[t0,t0+E];Y.xb=xb;
   /* son adımlar yürüyüşün başladığı duruşa götürür: geçişte ayak kaymaz */
   {const x9=yer(E);o.a.poz({faz:.05,w:0,yur:GEN0,t:0});const W=AYAK.map(([a,s])=>o.a.kemikYer((a==='o'?'otirnak':'atirnak')+s)[2]);[[3,5.70],[0,6.15],[2,6.60],[1,7.05]].forEach(([i,a])=>ye(i,a,a+.40,x9-W[i]*c,.10))}
   for(let i=0;i<E/dt;i++){x=yer(i*dt);u=0;ekle(1)}
   Y.olay.geri=t0+1.05;Y.olay.saha=t0+3.0;Y.olay.itis=t0+5.2;
   f=.05;u=0;if(tip==='girmez'){bekle(.2);Y.olay.son=t;bekle(4)}
   else{yuru(DUR,1.45);Y.olay.icerde=t;bekle(.5)}
  }
  if(tip!=='girmez'){Y.olay.arka=t;bekle(1.0);Y.olay.on=t;bekle(2.3);if(tip!=='kosu'){Y.olay.zil=t;/* fırlayış */let v=0,yol=0;const x0=x;Y.cik=[];while(yol<150){if(yol>=15&&!Y.son)Y.son=t;v+=(15.2-v)*.0225+.055;yol+=v*dt;x=x0-yol;u=0;Y.cik.push(yol);ekle(2)}}else bekle(1.2)}
  Y.n=Y.X.length;Y.sure=t;Y.son=Y.son||t-.4;return Y}
 const ADIMC=(()=>{const n=720,h=.1,a=new Float32Array(n+1),S=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};let c=.27;a[0]=c;for(let i=0;i<n;i++){const q=S(i*h/36),f=c-Math.floor(c),bas=S((f-.14)/.08)*(1-S((f-.80)/.10)),boy=bas*(.62+.38*q)+(1-bas)*(.42+.58*q);c+=h/(6.6*boy);a[i+1]=c}return{dongu(d){if(d<=0)return a[0];const x=Math.min(n-1,d/h),k=Math.floor(x);return a[k]+(a[k+1]-a[k])*(x-k)},genlik:d=>.62+.38*S(d/36)}})();
 const al=(Y,D,t)=>{const i=Math.max(0,Math.min(Y.n-1,t*60)),a=Math.floor(i),b=Math.min(Y.n-1,a+1);return D[a]+(D[b]-D[a])*(i-a)};
 /* atın o andaki duruşu */
 function atKoy(q,Y,t,g){
  const o=q.at,c=o.a.olc,x=al(Y,Y.X,t),f=al(Y,Y.F,t),u=al(Y,Y.U,t),kip=Y.K[Math.max(0,Math.min(Y.n-1,Math.floor(t*60)))];o.a.kok.rotation.y=-pi/2;o.k.position.set(x,0,0);o.k.rotation.y=0;q.xAt=x;
  if(kip===2){const yol=al(Y,Y.X,Y.olay.zil)-x,b=yol/o.a.stil.adim,w=yum(yol/.85),com=yum((t-Y.olay.zil+.10)/.13)*(1-yum(yol/.55));o.a.poz({faz:ADIMC.dongu(b),w,t:g,guc:.9,kalk:0,cik:yum(yol/.30)*(1-yum((yol-.45)/1.35)),com,ad:ADIMC.genlik(b),hiz:w,ter:0,kel:'R'});o.k.updateMatrixWorld(true);return}
  const O=Y.olay,ic=O.icerde?ara(O.icerde-1.2,O.icerde+.2,t):0,zil=O.zil?ara(O.zil-.9,O.zil-.1,t):0;
  if(kip===1){
   const s=t-Y.ik[0],girmez=Y.tip==='girmez',k2=ara(8.0,8.38,s),kk=ara(0,.22,s)*(1-k2),bas=ara(.05,.50,s),sakin=ara(5.6,6.6,s),it=girmez?0:ara(5.2,5.6,s)*(1-ara(7.6,8.3,s));
   /* şaha kalkış: bir kez, kısa */const sh=ara(3.0,3.42,s)*(1-ara(3.72,4.18,s)),sal=Math.sin(s*7.4);
   const gp=.035*bas*(1-sakin)-.05*ara(.2,.8,s)*(1-ara(2.4,3.0,s))*0+.44*sh+.03*ara(2.7,3.0,s)*(1-ara(3.0,3.3,s))*-1+.012*Math.sin(s*3.1)*(1-k2),coz=q.coz||(q.coz=cozKur(q.S)),J=q.S.J,ix=q.S.ix;
   /* gövde kalçadan döner */const H=J[ix.uylukL],R0=J[ix.gogus],hy=H[1]-R0[1],hz=H[2]-R0[2],cs=Math.cos(gp),sn=Math.sin(gp),cok=.045*bas*(1-sakin*.6)*(1-k2)+.05*sh+.035*it*(.5+.5*Math.sin(s*5.2)),kz=[hy-(cs*hy+sn*hz)-cok,hz-(-sn*hy+cs*hz)],ek={};
   const ac=[0,1,2,3].map(i=>{const [a,sd]=AYAK[i],L=Y.adim[i];let xw=null,yk=.078,fl=0,tp=0;for(const [a0,b0,x0,x1,h] of L){if(t>=b0){xw=x1;continue}if(t>=a0){const v=(t-a0)/(b0-a0),e=yum(v);xw=x0+(x1-x0)*e;const y0=a0===Y.ik[0]?Y.ilk[i]-.078:0;yk=.078+h*Math.sin(pi*Math.min(1,v))+y0*(1-e);fl=Math.sin(pi*v)}break}if(xw===null)xw=L.length?L[0][2]:x;
    let z=(x-xw)/c,e;if(a==='o'){e={4:-.95*fl,5:-.10*(1-fl)-.45*fl,t:-.5*fl};if(sh>0){/* ön ayaklar havada, dizler kırık */const y9=.42+.10*(sd==='L'?1:-.4);yk=kar(yk,.078+y9*1.62,sh);z=kar(z,.74+.09*(sd==='L'?1:-1),sh);e[4]=kar(e[4],-1.42+(sd==='L'?.25:-.1)*sal*.6,sh);e.t=kar(0,-.7,sh);e[5]=kar(e[5],-.55,sh)}}else e={6:-.04-.30*fl,t:-.35*fl};
    return coz(a,gp,kz,yk,z,e)});
   for(let i=0;i<4;i++){const [a,sd]=AYAK[i],N=AD9[a];for(let j=1;j<N.length;j++)if(N[j])ek[N[j]+sd]=ac[i][j]*kk}
   /* boyun havada, burun ileri; kulaklar geride; sonra yumuşar */
   const k3=1-k2,by=((.42*bas-.18*sakin-.10*it)*(1-.5*sh)-.10*sh)*k3;ek.boyun1=by*.55;ek.boyun2=by*.30;ek.boyun3=by*.10;ek.kafa=(.20*bas-.16*sakin)*k3+.10*Math.sin(s*9)*ara(.4,.8,s)*(1-ara(2.6,3.2,s))-.12*sh;ek.kulakL=-.75*bas*(1-sakin);ek.kulakR=-.75*bas*(1-sakin);ek.cene=-.16*bas*(1-sakin)*(.6+.4*Math.sin(s*11));
   o.a.poz({faz:k2>0?.05:f,w:0,yur:k2>0?GEN0*k2:1-kk,t:g,kalk:.8-.35*sh,otur:1-.45*sh,serbest:sh<.05,tep:.6*ara(1,1.4,s)*(1-ara(4.4,5,s))*Math.max(0,Math.sin(s*4)),ekle:{...ek,gogus:gp},yan:{boyun1:.16*Math.sin(s*2.1)*bas*(1-sakin),kafa:.22*Math.sin(s*2.1+.5)*bas*(1-sakin)}});
   o.a.kok.position.y=kz[0]*c;o.a.kok.position.x=-kz[1]*c;o.k.updateMatrixWorld(true);return}
  o.a.kok.position.set(0,0,0);const say=ic*(1-zil);
  o.a.poz({faz:f,w:0,yur:(GEN0+(1-GEN0)*u)*(O.zil?1-ara(O.zil-1.5,O.zil-.5,t):1),t:g,kalk:.8*(1-.85*zil),otur:1-zil,serbest:zil<.1,ekle:{boyun1:.20*ic,boyun2:.10*ic,kafa:-.04*ic+.10*zil,kulakL:.10*zil,kulakR:.10*zil},yan:{boyun1:.10*Math.sin(g*1.1)*say,kafa:.18*Math.sin(g*1.1+.4)*say}});o.k.updateMatrixWorld(true)}
 /* görevlinin yolu: [[t,x,z],...]; yürürken adım atar, dururken o yöne döner */
 function yol(L,t){let i=0;while(i<L.length-1&&t>=L[i+1][0])i++;const a=L[i],b=L[Math.min(L.length-1,i+1)];if(b===a||b[0]<=a[0])return{x:a[1],z:a[2],v:0,y:null};const u=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))),dx=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dz);return{x:a[1]+dx*u,z:a[2]+dz*u,v:l/(b[0]-a[0]),y:l>.05?Math.atan2(dx,dz):null,s:l*u}}
 function kisiYol(k,L,t,g,bakYon,dur){const p=yol(L,t);k.k.position.set(p.x,0,p.z);let top=0;for(let i=1;i<L.length&&L[i][0]<=t;i++)top+=Math.hypot(L[i][1]-L[i-1][1],L[i][2]-L[i-1][2]);top+=p.s||0;const yr=p.v>.15;const hy=yr?p.y:bakYon;k.yo=k.yo===undefined||k.sab?hy:k.yo+(((hy-k.yo+pi*3)%(2*pi)-pi))*.16;k.k.rotation.y=k.yo;if(yr)k.s.poz({faz:top/1.30,t:g,...(dur&&dur.yuru||{})});else k.s.dur({t:g,...(dur||{})});k.k.updateMatrixWorld(true);return p}
 function kare(q,t){
  if(!boyut(q))return;const g=t/1000,as=q.cam.aspect;q.T0??=g;const Y=q.Y||(q.Y=kurgu(q,q.o.tip||'iyi'));let s=q.sn!==undefined?q.sn:g-q.T0;if(q.sn===undefined&&s>Y.sure-.05)s=Y.sure-.05;q.s=s;q.at.k.visible=!(Y.olay.zil&&s>Y.sure-.12);const O=Y.olay;if(q.o.bil&&q.sn===undefined){const Z=q.bilL||(q.bilL=['dur','saha','itis','icerde','on','zil'].filter(k=>O[k]!==undefined).map(k=>[O[k],k]).concat([[Y.son,'son']]).sort((a,b)=>a[0]-b[0]));while(Z.length&&s>=Z[0][0]){const k=Z.shift()[1];q.o.bil(k)}}const x=(atKoy(q,Y,s,g),q.xAt),o=q.at,ye=(k,p)=>k.k.worldToLocal(q.V().copy(p)).toArray();
  /* kapaklar */
  const ark=O.arka?1-ara(O.arka+.15,O.arka+.85,s):1,on=O.on?(s>=(O.zil||1e9)?ara(O.zil,O.zil+.16,s):1-ara(O.on+.35,O.on+.75,s)):1;kapaklar(q,on,ark);
  /* seyis: atın önünde, sonra ön kapaktan çıkıp yana çekilir */
  const zor=Y.tip!=='iyi',son=O.on||1e9,SY=q.sey;SY.sab=q.sn!==undefined;const gx=(O.on&&s>O.on-.55?al(Y,Y.X,O.on-.55):x)-2.02*o.a.olc,cek=Y.ik?ara(Y.ik[0]+.1,Y.ik[0]+.7,s)*(1-ara(Y.ik[0]+6.6,Y.ik[0]+7.4,s)):0,ay=O.on?ara(O.on-.55,O.on+.45,s):0;
  {const sx=gx+(cek?-.30*cek:0)-ay*.35,sz=.10-ay*1.95,hizi=Math.abs(al(Y,Y.X,s+.05)-al(Y,Y.X,s-.05))/.1;SY.k.position.set(sx,0,sz);const yv=ay>0&&ay<1,yo=ay>=1?pi/2-.35:yv?kar(pi/2,pi+.05,ara(0,.25,ay))-(ay>.8?(pi/2+.40)*ara(.8,1,ay):0):cek>.02?pi/2:hizi<.12?pi/2:-pi/2;SY.yo=SY.yo===undefined||SY.sab?yo:SY.yo+((yo-SY.yo+pi*3)%(2*pi)-pi)*.16;SY.k.rotation.y=SY.yo;if(yv&&ay<.97)SY.s.poz({faz:ay*1.98/1.30,t:g});else if(cek>.02||ay>.02||hizi<.12){const R9=q.V(...o.a.noktaTasi('cene',q.S.H.gem.L)).applyMatrix4(o.a.kok.matrixWorld);SY.k.updateMatrixWorld(true);SY.s.dur({t:g,o:2.2,gov:[.05,-.30*cek],bas:[0,.10*cek+.05],com:cek>.02?{x:0,y:.10*cek,z:-.10*cek,L:{k:[.04,0,.22*cek],d:[.1,.05,1],e:0},R:{k:[-.04,0,-.26*cek],d:[-.1,.05,1],e:.15*cek}}:null,R:{h:cek>.02?[-.06,1.20,.46]:[-.10,1.12,.36],y:[-.7,-1,-.3],av:[.5,-.6,0]},L:cek>.02?{h:[.08,1.06,.40],y:[.7,-1,-.3],av:[-.5,-.6,0]}:{h:[.13,1.0,.30],y:[.7,-1,-.3],av:[-.6,-.5,0]}})}else SY.s.poz({faz:-gx/1.30,t:g,bak:-.35});SY.k.updateMatrixWorld(true)}
  /* ip: gem halkasından seyisin eline; at içeri girince bırakılır */
  {const bag=!O.on||s<O.on-.2;q.ip.visible=q.sark.visible=bag;if(bag){q.b9.set(...o.a.noktaTasi('cene',q.S.H.gem.L)).applyMatrix4(o.a.kok.matrixWorld);q.e9.set(...SY.s.avuc.R).applyMatrix4(SY.k.matrixWorld);q.kay9(q.ip,q.b9,q.e9);const a=q.V().copy(q.e9);a.y-=.36;a.x-=.04;q.kay9(q.sark,q.e9,a)}}
  /* iki görevli: kapakların yanında bekler; at direnirse arkasına geçip sırtlarlar; at girince arka kapağı kapatırlar */
  const it=O.itis?ara(O.itis-.35,O.itis+.1,s)*(O.icerde?1-ara(O.icerde-2.5,O.icerde-2.1,s):1-ara(O.itis+2.6,O.itis+3.0,s)):0,ka=O.arka||1e9;
  [[q.g1,-1],[q.g2,1]].forEach(([k,yn])=>{k.sab=q.sn!==undefined;const B0=yn<0?[2.05,-1.42]:zor?[3.05,-2.05]:[2.05,1.42],GR=.985*o.a.olc+.30;let L;if(zor){const xk=al(Y,Y.X,O.itis)+GR;L=[[0,...B0],[O.itis-3.3,...B0],[O.itis-1.15,xk+.62,yn<0?-1.05:-1.25],[O.itis-.2,xk+.04,yn*.33]];if(O.icerde)L.push([O.itis+.3,xk,yn*.33],[O.icerde-2.6,al(Y,Y.X,O.icerde-2.6)+GR,yn*.33],[ka-.05,1.98,yn*.62],[ka+.9,1.86,yn*.42],[ka+2.2,2.5,yn*1.25]);else L.push([O.itis+2.7,xk,yn*.34],[O.itis+4,xk+.8,yn*1.5])}else L=[[0,...B0],[ka-.35,...B0],[ka+.05,1.98,yn*.72],[ka+.9,1.86,yn*.40],[ka+2.2,2.5,yn*1.25]];
   const sag=q.V(...o.a.noktaTasi('sagri',[-yn*.17,1.30,-.905])).applyMatrix4(o.a.kok.matrixWorld),p0=yol(L,s),iten=it>.02,kapat=s>ka-.02&&s<ka+1.0;
   const dur=iten?{o:yn,gov:[0,.62*it],bas:[-yn*.55*it,-.45*it],com:{x:0,y:.16*it,z:.04*it,L:{k:[.02,0,(yn>0?.10:-.62)*it],d:[.1,.05,1],e:(yn>0?0:.55)*it},R:{k:[-.02,0,(yn>0?-.62:.10)*it],d:[-.1,.05,1],e:(yn>0?.55:0)*it}}}:kapat?{o:yn,gov:[0,.18]}:{o:yn,gov:[0,.02],bas:[0,.02]};
   const p=kisiYol(k,L,s,g,iten||kapat?-pi/2:-pi/2-(zor&&s<(O.itis||0)?-.35:yn*.35),dur);if(iten){k.k.position.x=kar(p.x,x+GR-.10*Math.max(0,al(Y,Y.X,O.itis)-x)*0,it);k.k.updateMatrixWorld(true)}if(iten||kapat){const h=kapat?q.V(1.52,1.18,yn*kar(.95,.16,ara(ka+.1,ka+.85,s))):sag,e=ye(k,h);e[2]-=.02;const tut={av:[0,-.1,-1],bil:-.9};k.s.dur({t:g,...dur,L:{h:[e[0]+.10,e[1]+.02,e[2]],y:[.9,-.6,-.2],...tut},R:{h:[e[0]-.10,e[1]-.02,e[2]],y:[-.9,-.6,-.2],...tut}})}k.k.updateMatrixWorld(true)});
  if(q.ant){const K=q.ant.K;K.position.set(3.3,K.userData.y,-2.5);K.rotation.y=-.55;q.ant.I.dur({t:g,o:.4,gov:[.03*Math.sin(g*.4),0],bas:[.08*Math.sin(g*.5),.03],R:{h:[-.018,.965,.225],y:[-.8,-1,-.3],av:[.25,.1,-1],bil:-.15},L:{h:[.030,.985,.250],y:[.8,-1,-.3],av:[-.25,.1,-1],bil:-.15}});const c=(g*.27)%1;q.ant.canli.kap.value=c<.045?Math.sin(c/.045*pi):0}
  /* kamera: planlar arasında kesme, plan içinde ağır kayış */
  const dar=as<1.35,P=[[0,[6.6,1.9,5.4,1.9,1.30,0,36],[6.0,1.85,5.0,1.7,1.30,0,36]]];if(zor){P.push([O.dur-.1,[5.5,1.65,3.9,2.7,1.45,0,37],[6.1,1.6,3.9,3.4,1.40,0,37]],[O.itis-.9,[6.9,1.75,4.1,4.4,1.22,0,37],[6.2,1.7,4.0,3.4,1.25,0,37]])}if(O.icerde)P.push([O.icerde-1.7,[4.6,2.0,3.2,.9,1.45,0,40],[4.2,1.95,3.0,.9,1.45,0,40]],[(O.on||1e9)-.45,[-4.5,1.95,2.7,-.55,1.60,0,34],[-3.5,1.88,1.95,-.62,1.66,0,34]]);if(O.zil)P.push([O.zil-.55,[-8.2,1.25,3.5,-2.2,1.35,0,38],[-8.2,1.15,3.5,-3.4,1.30,0,38]]);
  let i=0;while(i<P.length-1&&s>=P[i+1][0])i++;const u=Math.max(0,Math.min(1,(s-P[i][0])/((P[i+1]?P[i+1][0]:Y.sure)-P[i][0]))),A9=P[i][1],B9=P[i][2],k=q.kam||{x:kar(A9[0],B9[0],u),y:kar(A9[1],B9[1],u),z:kar(A9[2],B9[2],u),bx:kar(A9[3],B9[3],u),by:kar(A9[4],B9[4],u),bz:0,f:kar(A9[6],B9[6],u)};
  if(!q.kam&&O.zil&&s>O.zil){k.bx=Math.max(-14,x-.9);if(x<-7)k.bx=x}
  q.cam.fov=dar&&!q.kam?Math.min(62,k.f*1.45):k.f;q.cam.near=.1;q.cam.far=900;q.cam.updateProjectionMatrix();q.cam.position.set(k.x,k.y,k.z);q.cam.lookAt(k.bx,k.by,k.bz);q.ren.render(q.sc,q.cam)}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected||q.kap.offsetParent===null)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Start',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* o: {i at, sehir} */
 async function ac(kap,o){
  kapat();const no=++istek,yag=weatherOf(G.day)>0,kis=mevsimOf(G.day)===0,mob=getGrade()<2;o.gok=yag?gokYag9(o.sehir):kis?'gokb9':'gok9';const pp=Promise.all([DM.topla(['kum9','kumn9','cim9','cimn9',DM.DAG[o.sehir][0],o.gok,...DM.agacDosya(AGAC,kis,mob)]),STARTM.paket(mob)]).then(([a,s])=>({...a,start:s})).catch(e=>(console.warn('Start dosyası',e),null)),ku=await HALKA.bekle(kap,()=>no===istek,{seyis:3}),D=await pp;if(!ku||!D||no!==istek||!kap.isConnected)return false;let q;
  try{q=kur(kap,ku,D,o);q.rr=q.rasgele((hashStr(HORSES[o.i][0]+G.day)>>>0)%2147483646+1)}catch(e){console.warn('Start',e);return false}
  A=q;kap.prepend(q.cv);boyut(q);if(o.antGiysi)kisiKur(q,o.antGiysi,'ant');dongu(q);return true}
 function kapat(){istek++;const q=A;A=null;if(!q)return;try{for(const k of ['ant'])if(q[k])q[k].y.at()}catch(e){}HALKA.bosalt(q)}
 /* sona atlar */
 return{cozKur,ac,kapat,acik:()=>!!A,sahne:()=>A,kare:t=>A&&kare(A,t),atla(){const q=A;if(q&&q.Y&&q.T0!==undefined&&q.s<q.Y.son)q.T0-=q.Y.son-q.s}}})();
/* ===== PADOK HÂLİ (31.12.2026-1): atların yürüyüşü bir şey anlatır, ekrana yazılmaz =====
   Özgüvenli (oz): boynu kavisli, kulakları ileride, uzun ve sekerek basar. Rahat (ra): boynunu uzatmış, geniş adımla sallanarak yürür. Gergin (ge): başı havada, kısa kısa seker, yan yan gider,
   başını savurur, kuyruğunu çırpar. Şahlanan (sa): gergin at bir an durup şaha kalkar. Keyifsiz (ke): başı önünde, adımı kısa, seyis çeker.
   İpucu atın o günkü hâlinden, kondisyonundan, terinden ve huyundan gelir; alanın çoğu normal yürür, ara sıra yanıltan da çıkar. Kimi atın da değişmeyen bir alışkanlığı vardır.
   Hesap addan ve günden gelir: ligde herkes aynı atı aynı hâlde görür. Koşunun sonucuna dokunmaz. ===== */
const PADHAL=(()=>{
 const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,sin1=(v,a,b)=>v<a?a:v>b?b:v;
 const HIZ=1.52,ADIM=1.86,GEN0=.33;
 /* her koşudan önce böyle olan atlar */
 const aliskanlik=h=>{const z=((hashStr(HORSES[h][0]+'|padok huyu')>>>0)%1000)/1000;return z<.045?'sallar':z<.085?'uzun':z<.115?'oynar':''};
 /* AY: ipucunun gücü (katsayı, zar payı). Ölçü: test/padokist.mjs */
 const AY={oz:.15,ozz:.95,ke:.25,kez:.95,ra:.03,raz:.60,ge:.24,es:.24,yan:.50,sah:.17,rd:-1};
 /* L: [{h, d günün hâli -1..1, ter 0-1, acemi}] */
 function dagit(r,L,gun){
  const n=L.length,O={};if(n<3)return O;const rk=tohumlu(hashStr('padok|'+G.year+'|'+gun+'|'+r.id+'|'+r.track+(typeof kuraEk==='function'?kuraEk():''))^0x51ED270B);
  const A=[...L].sort((a,b)=>a.h-b.h).map(u=>{const z=tohumlu(hashStr(HORSES[u.h][0]+'|padok|'+G.year+'|'+gun+'|'+r.id)^0x2F6E2B1);
   return{h:u.h,d:sin1(u.d||0,-1.3,1.3),s:(gateOf(u.h)?.40:0)+Math.max(0,(u.ter||0)-.42)*1.25+(ageOf(u.h)<=2?.10:0)+(u.acemi?.14:0),z:[z(),z(),z(),z()]}});
  const C=[];for(const a of A){C.push([a,'ge',a.s-.12+AY.ge*(a.z[0]-.5)],[a,'oz',a.d*AY.oz-.45*a.s+AY.ozz*(a.z[1]-.5)],[a,'ke',-a.d*AY.ke+AY.kez*(a.z[2]-.5)]);if(a.s<.12&&a.d>AY.rd)C.push([a,'ra',.18+AY.ra*a.d+AY.raz*(a.z[3]-.5)])}
  C.sort((x,y)=>y[2]-x[2]||x[0].h-y[0].h);
  let K=n<6?1:n<9?2:rk()<.30?2:rk()<.72?3:4;const say={},enc=n>11?2:1;
  /* yanıltan: bir şeyi yokken öyle görünür */
  if(rk()<AY.yan){const B=A.filter(a=>Math.abs(a.d)<.42&&a.s<.45),a=B[Math.floor(rk()*B.length)],t=['oz','ke','ge','oz','ra'][Math.floor(rk()*5)],g=.55+.30*rk();if(a){O[a.h]={t,g,y:1};say[t]=1;K--}}
  for(const [a,t,s] of C){if(K<=0||s<AY.es)break;if(O[a.h]||(say[t]||0)>=enc)continue;O[a.h]={t,g:.55+.45*sin1((s-AY.es)/.55,0,1)};say[t]=(say[t]||0)+1;K--}
  /* şahlanan: alanın en gerginlerinden, on koşuda bir kadar */
  const z9=rk(),E=A.filter(a=>O[a.h]&&O[a.h].t==='ge').sort((a,b)=>b.s-a.s)[0];if(E&&E.s>.38&&z9<AY.sah){O[E.h].t='sa';O[E.h].g=Math.max(.8,O[E.h].g)}
  return O}
 /* koşu sayfasından: henüz koşulmamış koşunun atları */
 function listeden(r,P){return dagit(r,P.map(p=>veri(p,r,G.day)),G.day)}
 /* bir atın verisi. Ligde iki cihazda da, koşudan önce de koşunun girişinde de aynı çıkmalı: yalnız addan, günden ve sunucudaki kayıttan gelenler kullanılır; kariyerde kendi atının kondisyonu ve formu da görünür */
 const terDis=(h,r,gun)=>{const z=((hashStr(HORSES[h][0]+'ter'+G.year+'_'+gun+'_'+r.id+kuraEk())>>>0)%1000)/1000;return Math.min(1,.05+.51*Math.pow(z,1.75)+Math.min(.32,Math.max(0,isi9(gun,r.track)-28)*.012+(gateOf(h)?.10:0)+(ageOf(h)<=2?.06:0)))};
 function veri(u,r,gun){let d=0,ter=0,acemi=false;try{d=gunHal(u.h,gun);const s=u.mine||u.snap?hal9(u,r):null;if(s&&!G.online)d+=sin1(((s.ham||s.cond)-78)*.012,-.55,.25)+sin1((s.form||0)*.03,-.2,.2);
  ter=u.ter>0&&(u.mine||u.stable)?u.ter:s&&s.ter>0?s.ter:terDis(u.h,r,gun);acemi=!G.online&&!!u.mine&&ageOf(u.h)<=3&&terYas(u.h)<1}catch(e){}return{h:u.h,d,ter,acemi}}
 /* koşu ekranından. Günün Koşusunda ve eski kayıtta günün hâli yoktur: atın bu koşudaki gücü oranına göre okunur */
 function kosudan(R9){
  if(R9.pad9)return R9.pad9;const U=R9.runners,r=R9.race;if(R9.demo||!U||U.length<3)return R9.pad9={};
  let L;if(R9.gk||!motorGunu()){const o=U.map(u=>Math.log(Math.max(1.05,u.odds||12))),m=a=>a.reduce((x,y)=>x+y,0)/a.length,mo=m(o),mp=m(U.map(u=>u.perf||0));let a=0,b=0;U.forEach((u,i)=>{a+=(o[i]-mo)*((u.perf||0)-mp);b+=(o[i]-mo)**2});const e=b?a/b:0;L=U.map((u,i)=>({h:u.h,d:sin1(((u.perf||0)-mp-e*(o[i]-mo))/7,-1.2,1.2),ter:u.ter||0}))}
  else L=U.map(u=>veri(u,r,R9.gun||G.day));
  return R9.pad9=dagit(r,L,R9.gun||G.day)}

 /* ---------- yürüyüş ---------- */
 /* v hız, by boyun yüksekliği, kf başın açısı (eksi: çene göğse), ku kulak (artı: ileri), kul kulak oynaması, sln bakınma, ny adımla sallanan baş, u adım boyu, ku1 kuyruk kökü */
 const TIP={no:{v:1.50,by:0,kf:0,ku:.05,kul:1,sln:1,ny:.030,u:1,ku1:0},oz:{v:1.60,by:.20,kf:-.34,ku:.26,kul:.18,sln:.30,ny:.026,u:1,ku1:-.20},ra:{v:1.46,by:-.24,kf:.14,ku:-.12,kul:.40,sln:.55,ny:.080,u:1,ku1:.03},
  ke:{v:1.22,by:-.40,kf:-.02,ku:-.46,kul:.12,sln:.15,ny:.050,u:.72,ku1:.06},ge:{v:1.58,by:.24,kf:.17,ku:-.10,kul:1.9,sln:1.3,ny:.012,u:1,ku1:-.10}};
 const AYAK=[['o','L',0],['a','R',.03],['o','R',.5],['a','L',.53]],AD={o:['','kurek','kol','onkol','oincik','obilek','otirnak'],a:['','','','uyluk','baldir','aincik','abilek','atirnak']};
 let COZ=null,COZS=null;const cozucu=S=>COZS===S?COZ:(COZS=S,COZ=STARTB.cozKur(S));
 /* o: {h, hal, c at ölçüsü, saha: şaha kalkma ânı (sn), kisa: kısa plan} */
 function yeni(o){
  const H=o.hal||{t:'no',g:0},al=o.demo?'':aliskanlik(o.h),tip=H.t==='sa'?'ge':H.t||'no',R9=tohumlu(hashStr(HORSES[o.h][0]+'|yürüyüş|'+(o.tohum||''))^0x7A3C19),rr=(a,b)=>a+(b-a)*R9(),N=TIP.no,T=TIP[tip],g=tip==='no'?0:.45+.55*(H.g||.7),P={};for(const k in N)P[k]=kar(N[k],T[k],g);
  P.by+=rr(-.045,.045);P.kf+=rr(-.035,.035);P.v*=rr(.985,1.015);if(al==='uzun'&&tip==='no'){P.by-=.13;P.kf+=.07}
  const ge=tip==='ge',q={x:0,v:P.v,u:P.u,f:R9(),t:0,jk:ge?1:0,jf:R9(),th:0,sv:0,yon:R9()<.5?-1:1,by:P.by,kf:P.kf,yb:0,uz:0,cek:0,sah:0,kk:0,dy:0,no:0},yn={x:0,jig:0,jigB:ge?rr(2.4,4.6):al==='oynar'?rr(1,3):1e9,sav:.1,savH:0,bak:o.kisa?rr(1.2,3):rr(2,9),bakS:0,bakY:0,top:ge?(o.kisa?rr(1.0,1.6):rr(.6,2)):al==='sallar'?rr(1,4):rr(8,26),tn:0,tt0:0,uz:tip==='ra'?(o.kisa?rr(.7,1.2):rr(1.5,5)):1e9,uzS:0,kuy:ge?rr(.4,1.2):rr(4,14),kuyS:-9,dur:ge&&!o.kisa&&tip==='ge'?rr(7,15):1e9,durS:0,saha:H.t==='sa'?(o.saha??rr(3,8)):1e9,sahS:-9};
  let jig=ge||false;
  const e={hal:H,tip,al,P,q,yn,
   /* vUst: öndeki ata yaklaşınca izin verilen hız; hk: geride kalınca hızlanma */
   adim(dt,vUst=9,hk=1){
    dt=Math.min(.06,Math.max(0,dt));if(!dt)return;q.t+=dt;const t=q.t,ye=(k,h,s)=>{q[k]+=(h-q[k])*(1-Math.exp(-dt*s))};
    /* sekerek yürüme (gergin at) */
    if(t>yn.jigB){jig=!jig;yn.jigB=t+(jig?(ge?rr(2.6,5.5):rr(1.4,2.6)):(ge?rr(1.0,2.4):rr(7,14)))}
    /* şaha kalkış: durur, kalkar, iner, sekerek yürür */
    if(t>=yn.saha&&yn.sahS<0){yn.sahS=t;q.no++;yn.saha=t+(o.kisa?1e9:rr(26,48))}
    const s9=yn.sahS>=0?t-yn.sahS:-1,sahV=s9>=0&&s9<2.35;if(s9>2.35)yn.sahS=-9,jig=true,yn.jigB=t+rr(2,3.4);
    if(t>yn.dur){yn.durS=t+rr(.7,1.3);yn.dur=t+rr(11,22)}
    const dur=t<yn.durS,vH=sahV?0:Math.min(vUst,dur?0:P.v*hk*(1+(ge?.10*Math.sin(t*.9)*g:0)));ye('v',vH,sahV?9:dur?5:3.2);if(q.v<.004)q.v=0;
    ye('jk',jig&&!dur&&!sahV&&q.v>.35?1:0,6);const c=o.c||1,u0=P.u*(q.v>.02?Math.min(1,Math.max(0,q.v/(P.v*.92))):0);ye('u',u0,8);q.x+=q.v*dt;q.f+=q.v*dt/(ADIM*c*(GEN0+(1-GEN0)*q.u));q.jT=.64;q.jf+=dt/q.jT;
    /* sağrıyı yana atma: seyisten uzağa döner */
    if(ge&&t>yn.sav){yn.sav=t+rr(1.3,3.0);yn.savH=(R9()<.72?1:-.45)*rr(.16,.38)*g}ye('th',ge?(q.jk>.3||sahV?yn.savH:yn.savH*.35):0,2.2);
    /* yana bakınma */
    if(t>yn.bak){yn.bakS=t+rr(1.2,2.8);yn.bakY=rr(.16,.38)*(R9()<.6?-1:1);yn.bak=yn.bakS+(ge?rr(1.5,4):tip==='oz'?rr(5,11):tip==='ke'?rr(12,30):rr(5,14))}ye('yb',t<yn.bakS?yn.bakY*(tip==='ke'?.4:tip==='oz'?.6:1):0,3);
    /* boynunu aşağı uzatma */
    if(t>yn.uz){yn.uzS=t+rr(1.8,3.0);yn.uz=yn.uzS+rr(4,9)}ye('uz',t<yn.uzS?1:0,2.4);
    /* baş savurma: iki üç kez üst üste */
    if(t>yn.top){yn.tn=ge?2+Math.floor(R9()*3):al==='sallar'?2+Math.floor(R9()*2):1;yn.tt0=t;yn.top=t+(ge?rr(2.6,5.6):al==='sallar'?rr(4,9):rr(16,40))}
    if(t>yn.kuy){yn.kuyS=t;yn.kuyN=ge?2:1;yn.kuy=t+(ge?rr(1.4,3.4):rr(7,18))}
    q.sah=sahV?ara(.62,1.10,s9)*(1-ara(1.52,1.98,s9)):0;q.kk=sahV?ara(.40,.60,s9)*(1-ara(2.06,2.32,s9)):0;q.s9=s9;ye('by',P.by+(sahV?.16:0),4);ye('kf',P.kf,4)},
   /* atın duruşu. S: iskelet takımı, at: çizilecek at. Döner: poz girdisi ve gövde kayması */
   poz(S,at,t9){
    const t=q.t,J=S.J,ix=S.ix,coz=cozucu(S),kk=Math.max(q.jk,q.kk),ek={},yan={},c=o.c||1,fz=q.f*2*pi,nod=P.ny*g3(q)*Math.sin(2*fz+.7);let kz=[0,0],gp=0;
    const tw=yn.tt0&&t-yn.tt0<yn.tn/2.3?t-yn.tt0:-1,zf=tw>=0?Math.sin(pi*Math.min(1,tw*2.3/yn.tn))**.5:0,ts=tw>=0?Math.sin(tw*2.3*2*pi):0,A9=(ge?.34*g:al==='sallar'?.22:.13)*zf;
    let by=q.by-.24*q.uz,kf=q.kf+.10*q.uz;by+=A9*ts*.75;kf-=A9*Math.sin(tw*2.3*2*pi-.7)*1.35*(tw>=0?1:0);
    const seker=q.jk*(1-q.kk),jy=seker*(.012*Math.cos(4*pi*q.jf)-.006);
    if(q.kk>.001){ /* şaha kalkış: arka ayaklar yerinde, gövde kalçadan döner */
     if(at.padYak!==q.no){at.padYak=q.no;at.poz({faz:q.f,w:0,yur:GEN0,t:0,kalk:.8,otur:1});at.padY=AYAK.map(([a,s])=>{const p=at.kemikYer((a==='o'?'otirnak':'atirnak')+s);return[p[1],p[2]]})}
     const sh=q.sah;gp=.60*sh-.05*ara(.35,.6,q.s9)*(1-ara(.62,.85,q.s9));const H9=J[ix.uylukL],R0=J[ix.gogus],hy=H9[1]-R0[1],hz=H9[2]-R0[2],cs=Math.cos(gp),sn=Math.sin(gp);kz=[hy-(cs*hy+sn*hz)-.07*sh-.02*q.kk,hz-(-sn*hy+cs*hz)-.03*sh];
     AYAK.forEach(([a,sd],i)=>{const Y=at.padY[i];let yk=Y[0],z=Y[1],e9;if(a==='o'){const ip=Math.sin(q.s9*8.5+(sd==='L'?0:1.9));e9={4:kar(0,-1.55+.30*ip,sh),5:kar(-.10,-.70,sh),t:kar(0,-.9,sh)};yk=kar(yk,1.30+(sd==='L'?.10:-.05)+.07*ip,sh);z=kar(z,.86+(sd==='L'?.07:-.05)+.05*ip,sh)}else e9={6:-.04,t:0};
      const w=coz(a,gp,kz,yk,z,e9),N9=AD[a];for(let j=1;j<N9.length;j++)if(N9[j])ek[N9[j]+sd]=w[j]*q.kk});kz=[kz[0]*q.kk,kz[1]*q.kk];gp*=q.kk;by=kar(by,.10,.7*sh);kf-=.22*sh}
    else if(seker>.001){ /* seke seke: çapraz ayaklar birlikte, kısa ve yüksek adım */
     const L9=q.v*q.jT*.54/c;gp=.020*Math.sin(2*pi*q.jf+.6);kz=[jy-.004,0];for(const [a,sd,p0] of AYAK){const p=((q.jf+p0)%1+1)%1,B=.54;let z,fl=0;if(p<B)z=L9*(.5-p/B);else{const w=(p-B)/(1-B);z=L9*(yum(w)-.5);fl=Math.sin(pi*w)}
      const e9=a==='o'?{4:-1.45*fl,5:-.10*(1-fl)-.72*fl,t:-.62*fl}:{6:-.05-.46*fl,t:-.48*fl},w=coz(a,gp,kz,.078+(a==='o'?.27:.17)*fl,(a==='o'?.585:-.665)+z,e9),N9=AD[a];for(let j=1;j<N9.length;j++)if(N9[j])ek[N9[j]+sd]=w[j]*seker}kz=[kz[0]*seker,0];gp*=seker}
    ek.gogus=gp;ek.boyun1=by*.52+nod*.7;ek.boyun2=by*.24+nod*.3;ek.boyun3=by*(tip==='oz'?-.10:.14);ek.kafa=kf-nod*.55-gp*.35;ek.cene=ge?-.10*g*Math.max(0,Math.sin(t*5.2)):0;
    const kT=(tip==='ge'?.34*Math.sign(Math.sin(t*2.7+q.jf*0))*Math.max(0,Math.sin(t*1.1+1)):0)*g;ek.kulakL=P.ku+kT-.55*q.kk-.25*(tw>=0?1:0)*(ge?1:.3);ek.kulakR=P.ku-kT*.8-.55*q.kk-.25*(tw>=0?1:0)*(ge?1:.3);
    const kw=t-yn.kuyS,ks=kw>=0&&kw<yn.kuyN*.62?Math.sin(kw/.62*2*pi)*Math.sin(pi*Math.min(1,kw/(yn.kuyN*.62))):0;ek.kuyruk1=P.ku1-.10*Math.abs(ks)-.30*q.sah;for(const [k,v] of [['kuyruk1',.14],['kuyruk2',.26],['kuyruk3',.30],['kuyruk4',.24],['kuyruk5',.14]])yan[k]=ks*v*(ge?1.25:.8);
    yan.boyun1=q.yb*.34;yan.boyun2=q.yb*.28;yan.kafa=q.yb*.38;if(q.th){yan.boyun1-=q.th*.42;yan.boyun2-=q.th*.26;yan.kafa-=q.th*.16}
    return{ek:{yur:(1-kk)*(GEN0+(1-GEN0)*q.u),ekle:ek,yan,kul:P.kul,sln:P.sln,kalk:.80-.42*q.sah-.10*q.jk,otur:1-.35*q.sah-.12*q.jk,serbest:q.sah<.05&&!ge},faz:q.f,kay:[kz[0]*c,kz[1]*c],ry:q.th*(1-.6*q.sah)}},
   /* seyisin işi: ileri (atın önünde kaç metre), yan, sağ elin yeri, bakış, geri çekilme */
   seyis(){const s=q.sah,k=q.kk;return{ileri:(tip==='ke'?.34*g:tip==='ge'?-.10:tip==='ra'?-.06:0)+.30*s,yan:.10*(ge?g:0)+.34*k,el:[-.36+.02*(ge?1:0),1.36+(ge?.12*g:0)-(tip==='ke'?.10*g:tip==='ra'?.08*g:0)+.42*s,.40-(tip==='ke'?.34*g:0)+.10*s],bak:-.16-(ge?.16*g:0)-(tip==='ke'?.22*g:0)-.25*s,dur:q.v<.25}}};
  const g3=q9=>q9.u*(1-q9.jk*.7);
  return e}
 return{AY,dagit,veri,listeden,kosudan,yeni,aliskanlik,TIP,HIZ,ADIM}})();
/* ===== TAY MODELİ (28.12.2026-5): yetişkin atın iskeleti ve gövdesi tay ölçülerine çekilir: uzun bacak, kısa gövde ve boyun, küçük baş, kısa kabarık kuyruk.
   Her kemiğin kendi ölçeği var; eklem yerleri ana kemikten çocuğa taşınır, yüzey kemik ağırlıklarıyla karışır. Tüy deseni yetişkin ölçüsünden okunur. */
const TAYM=(()=>{
 const O={gogus:[.47,.575,.50],orta:[.47,.575,.50],sagri:[.48,.565,.46],boyun1:[.45,.53,.50],boyun2:[.45,.53,.50],boyun3:[.47,.53,.50],kafa:[.60,.60,.535],cene:[.60,.58,.535],kulak:[.74,.70,.74],kurek:[.46,.575,.50],kol:[.46,.60,.50],onkol:[.50,.66,.50],oincik:[.62,.66,.60],obilek:[.60,.66,.60],otirnak:[.56,.577,.56],uyluk:[.46,.585,.46],baldir:[.47,.70,.60],aincik:[.60,.64,.60],abilek:[.60,.58,.60],atirnak:[.56,.577,.56],kuyruk:[.50,.40,.46],ydizO:[.56,.66,.56],ytopO:[.61,.66,.60],ydizA:[.54,.66,.60],ytopA:[.60,.61,.60]};
 const olc=ad=>O[ad]||O[ad.replace(/[LR]$/,'')]||O[ad.replace(/\d$/,'')]||O.gogus;
 function kur(T,S0,ayar){
  const H0=S0.H,K0=H0.kem,J0=K0.map(k=>k[2]),Q=K0.map(k=>olc(k[0])),J1=[];K0.forEach((k,i)=>{const e=k[1];if(e<0){J1.push([0,.63+(k[2][1]-.95)*.575,.025]);return}const a=J1[e],q=Q[e],d=k[2].map((v,j)=>v-J0[e][j]);J1.push(a.map((v,j)=>v+q[j]*d[j]))});
  const H={...H0,kem:K0.map((k,i)=>[k[0],k[1],J1[i],...k.slice(3)])},S=safkanKur(T,{...S0,H},{...ayar,tay:1}),NB=K0.length;
  const cek=(g,tur)=>{const P=g.attributes.position,N=g.attributes.normal,I=g.attributes.skinIndex,W=g.attributes.skinWeight,n=P.count,p=new Float32Array(n*3),nn=new Float32Array(n*3),es=new Float32Array(n*3);for(let v=0;v<n;v++){const x=[P.getX(v),P.getY(v),P.getZ(v)],m=[N.getX(v),N.getY(v),N.getZ(v)];es.set(x,v*3);let a=[0,0,0],b=[0,0,0],t=0;for(let k=0;k<4;k++){const w=W.getComponent(v,k),i=I.getComponent(v,k);if(!w||i>=NB)continue;t+=w;for(let j=0;j<3;j++){a[j]+=w*(J1[i][j]+Q[i][j]*(x[j]-J0[i][j]));b[j]+=w*m[j]/Q[i][j]}}if(!t){a=x;b=m;t=1}const l=Math.hypot(...b)||1;for(let j=0;j<3;j++){p[v*3+j]=a[j]/t;nn[v*3+j]=b[j]/l}}
   const y=g.clone();y.setAttribute('position',new T.BufferAttribute(p,3));y.setAttribute('normal',new T.BufferAttribute(nn,3));y.setAttribute('aEs',new T.BufferAttribute(es,3));y.boundingSphere=null;return y};
  const L=ayar.kalite>1?0:1,go=cek(ayar.gov||S.LOD[L].g),kl=cek(S.LOD[L].k,1);
  /* tüy deseni yetişkin yerinden */
  const es=m=>{const f=m.onBeforeCompile,k=m.customProgramCacheKey.bind(m);m.onBeforeCompile=function(s,r){f.call(this,s,r);s.vertexShader='attribute vec3 aEs;\n'+s.vertexShader.replace(/vDur=position;/g,'vDur=aEs;')};m.customProgramCacheKey=()=>k()+'tay';return m};
  /* g: atGorunum(i) benzeri görünüş */
  function yap(g){const a=S.yap({no:1,...g,forma:0xffffff,forma2:0xffffff,desen:0,kask:0,ortu:['#ffffff','#111111'],buyuk:false,kapuson:null,post:false,bandaj:null,bandajArka:false});a.ayrinti(L);a.parca[0].geometry=go;a.parca[2].geometry=kl;a.parca[1].visible=false;es(a.parca[0].material);a.kok.scale.setScalar(1);return a}
  return{S,yap,J:J1,bas:J1[0]}}
 return{kur,olc}})();
/* ===== HARADAKİ TAYLAR, 3B (28.12.2026-5) =====
   'padok': çayırda otlayan kısrak, çevresinde koşturup annesine dönen tay. 'dogum': gece doğum bölmesi; tay samanın üstünde doğrulur, iki denemede ayağa kalkar, annesine yürür.
   Yerler: x sağa, y yukarı, z kameraya; birim metre. ===== */
/* ===== ŞAMPİYONUN HEYKELİ (31.12.2026) =====
   İsimli koşu kazanmış atının bronz heykeli haranın avlusuna dikilir: jokeyiyle dörtnalda, granit kaide üstünde, pirinç levhasında adı ve koşusu yazar. Avluyu gösteren her sahnede görünür. */
const HEYKEL=(()=>{
 const UCRET=4000000,ucret=()=>Math.round(UCRET*(typeof P_INF==='function'?P_INF():1)/1e5)*1e5;
 /* atın kazandığı en büyük isimli koşu */
 const koru=i=>{const ad=HORSES[i]&&HORSES[i][0],L=(G.kupa||[]).filter(k=>k.h===ad&&!k.al);if(!L.length)return null;const a=typeof asilAd==='function'?asilAd():'';return L.slice().sort((x,y)=>(y.n===a?1:0)-(x.n===a?1:0)||(y.pr||0)-(x.pr||0))[0]};
 const benim=i=>G.owned.includes(i)||(G.studs||[]).some(s=>s.h===i),uygun=i=>!G.online&&benim(i)&&!!koru(i)&&!(G.heykel&&G.heykel.ad===HORSES[i][0]);
 const dugme=i=>uygun(i)?'<button class="sec" onclick="HEYKEL.sor('+i+')">Heykelini diktir</button>':'';
 function sor(i){const k=koru(i),h=HORSES[i];if(!k)return;const y=G.heykel;document.getElementById('modalBox').innerHTML='<h2>'+escH(h[0])+' heykeli</h2><p style="margin:10px 0">Bronz heykeli haranın avlusuna dikilir. Kaidesinde şu yazar:</p><p class="hyL"><b>'+escH(h[0])+'</b><span>'+escH(gazAdi?gazAdi(k.n):k.n)+', '+k.y+'</span></p>'+(y?'<p style="margin:10px 0">Avludaki '+escH(y.ad)+' heykelinin yerine geçer.</p>':'')+'<p style="margin:10px 0">Bedeli '+fmt(ucret())+'. Kasanda '+fmt(G.money)+' var.</p><div class="flexrow"><button '+(G.money<ucret()?'disabled ':'')+'onclick="HEYKEL.yap('+i+')">Diktir</button><button class="sec" onclick="closeModal()">Vazgeç</button></div>';document.getElementById('modalBg').classList.add('show')}
 function yap(i){const k=koru(i),u=ucret();if(!k||G.money<u)return;G.money-=u;if(typeof addExp==='function')addExp('barn',u);G.heykel={h:i,ad:HORSES[i][0],n:typeof gazAdi==='function'?gazAdi(k.n):k.n,y:k.y,g:atGorunum(i),r:HORSES[i][1]};pushNews('',HORSES[i][0]+' heykeli dikildi',k.n+' şampiyonunun bronz heykeli haranın avlusunda.');save();closeModal();refreshTop();if(typeof ahKusAc==='function')ahKusAc('heykel');else toast('Heykel avluya dikildi.')}
 /* sahneye kurar; q: HALKA.temel, H: G.heykel */
 function kur(q,H,o={}){const {T,S,golge,std,tex}=q,G9=new T.Group,g=H.g||gorAd(H.ad,H.r||'İ'),a=S.yap({no:1,...g,akitma:0,seki:0,forma:0xffffff,forma2:0xffffff,desen:0,kask:0,ortu:['#ffffff','#ffffff'],buyuk:false,kapuson:null,post:false,bandaj:null,bandajArka:false}),k=new T.Group,l=o.lod??(q.mobil?1:0);a.ayrinti(l);
  const bz=(s=1)=>{const m=new T.MeshStandardMaterial({color:0x6b4527,metalness:1,roughness:.40,side:s>1?T.DoubleSide:T.FrontSide});m.envMapIntensity=1.05;m.onBeforeCompile=x=>{x.vertexShader='attribute float aAo;varying float vHk;varying vec3 vHy;\n'+x.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvHk=aAo;vHy=position;');x.fragmentShader='varying float vHk;varying vec3 vHy;\nfloat hk(vec3 p){return fract(sin(dot(floor(p),vec3(12.98,78.23,37.72)))*43758.5);}\nfloat hg(vec3 p){vec3 f=fract(p);f=f*f*(3.-2.*f);vec3 e=vec3(1.,0.,0.);return mix(mix(mix(hk(p),hk(p+e),f.x),mix(hk(p+e.yxy),hk(p+e.xxy),f.x),f.y),mix(mix(hk(p+e.yyx),hk(p+e.xyx),f.x),mix(hk(p+e.yxx),hk(p+e.xxx),f.x),f.y),f.z);}\n'+x.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat pt=smoothstep(.42,.86,(1.-vHk)*.75+hg(vHy*7.)*.34+hg(vHy*23.)*.18-.05);diffuseColor.rgb=mix(diffuseColor.rgb*(.72+.5*vHk),vec3(.17,.29,.24),pt*.62);').replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(1.,.35,pt*.7);').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.78,pt*.8);').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{vec3 s9=reflectedLight.directSpecular;reflectedLight.directSpecular=s9/(1.+max(s9.r,max(s9.g,s9.b))*3.1);}')};m.customProgramCacheKey=()=>'heykel'+s;return m};
  a.parca.forEach((m,i)=>{if(i===2){const u=m.material.userData.u;if(u&&u.cK)u.cK.value.set(.105,.052,.022);golge(m);return}const n=bz(1);m.material=n;if(m.customDepthMaterial)m.customDepthMaterial=undefined;golge(m)});if(a.parca[2]&&o.kilsiz)a.parca[2].visible=false;
  /* yele ve kuyruk: heykelde dolu kütle */
  a.kok.scale.setScalar(a.olc);k.add(a.kok);for(let i=0;i<4;i++)a.poz({faz:o.faz??.625,w:1,t:3+i*.02,guc:.35,hiz:.6});a.kok.updateMatrixWorld(true);k.position.y=1.235;k.rotation.y=o.don??-.6;G9.add(k);
  /* kaide */
  const gr=tex(256,256,(c,w,h)=>{const r=q.rasgele(991);c.fillStyle='#7d7a78';c.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const u=r();c.fillStyle=u<.4?'rgba(52,50,52,.34)':u<.8?'rgba(178,174,170,.30)':'rgba(128,104,96,.30)';c.fillRect(r()*w,r()*h,1+r()*1.6,1+r()*1.6)}},{tekrar:[3.4,2]}),gm=std(0xffffff,{map:gr,roughness:.42});gm.envMapIntensity=.8;const D=o.don??-.6,ka=new T.Group;ka.rotation.y=D;G9.add(ka);const blk=(w,h,d,y)=>{const m=golge(new T.Mesh(new T.BoxGeometry(w,h,d),gm));m.position.y=y;ka.add(m)};blk(2.5,.16,4.0,.08);blk(1.9,.90,3.3,.61);blk(2.1,.14,3.5,1.13);
  /* bronz taban: toynakların bastığı alçak toprak kabartması */
  {const g=new T.SphereGeometry(1,40,12,0,Math.PI*2,0,Math.PI/2),P=g.attributes.position,r=q.rasgele(57),n=[];for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),e=1+.10*Math.sin(x*7+z*5)+.07*Math.sin(z*13+x*3);P.setXYZ(i,x*.50*e,y*(.085+.018*Math.sin(x*9+z*17)),z*1.28*e);n.push(.72+.28*y)}g.computeVertexNormals();g.setAttribute('aAo',new T.Float32BufferAttribute(n,1));const m=golge(new T.Mesh(g,bz(1)));m.material.envMapIntensity=.42;m.material.color.set(0x553419);m.position.set(0,1.194,.16);ka.add(m)}
  const lv=tex(1024,400,(c,w,h)=>{c.fillStyle='#b98f48';c.fillRect(0,0,w,h);const g9=c.createLinearGradient(0,0,w,h);g9.addColorStop(0,'rgba(255,238,190,.35)');g9.addColorStop(.5,'rgba(120,84,30,.18)');g9.addColorStop(1,'rgba(255,230,170,.25)');c.fillStyle=g9;c.fillRect(0,0,w,h);c.strokeStyle='#5c4018';c.lineWidth=10;c.strokeRect(20,20,w-40,h-40);c.fillStyle='#2f2110';c.textAlign='center';c.textBaseline='middle';let s=132;do{c.font='700 '+s+'px "ATM Dar",Arial';s-=4}while(c.measureText(H.ad).width>w-110&&s>40);c.fillText(H.ad,w/2,h*.38);c.font='600 62px "ATM Dar",Arial';c.fillText(H.n+', '+H.y,w/2,h*.72,w-100)}),lm=std(0xffffff,{map:lv,roughness:.36,metalness:.75});lm.envMapIntensity=1;for(const s of [1,-1]){const p=new T.Mesh(new T.PlaneGeometry(1.36,.53),lm);p.position.set(s*.957,.62,0);p.rotation.y=s*Math.PI/2;ka.add(p);const f=new T.Mesh(new T.PlaneGeometry(1.36,.53),lm);f.position.set(0,.62,s*1.657);f.rotation.y=s>0?0:Math.PI;ka.add(f)}
  G9.userData.at=()=>a.at();return G9}
 return{kur,uygun,dugme,sor,yap,ucret,koru}})();
/* ===== HARAN YUKARIDAN (31.12.2026): yatırım yaptıkça büyüyen çiftlik =====
   Ahır kademesi 1 küçük tavla, 5 şampiyonlar harası: yeni kanatlar, padoklar, yürüyüş makinesi, havuz, idman pisti, malikâne. Padoktakiler senin atların, kısrakların ve tayların; kapıdan bakanlar da öyle.
   Yerler: x sağa, y yukarı, z kameraya; birim metre. Avlunun ortası sıfır noktasıdır, tavlanın önü +z'ye bakar. ===== */
const CIFTLIK=(()=>{
 let A=null,istek=0;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,DM=DISMEKAN,{yigin,kutu,cubuk,geo}=AHIR.ins,AGAC=['jak','fistik','servi','kavak','ts2','simsir'];
 /* yerleşim. av: avlu [x,z,en,boy]; bina: [x,z,dönüş,bölme sayısı,kule]; pd: padoklar; yol: kapının uzaklığı; ada: avlunun ortasındaki yeşil göbek; cam: [uzaklık, bakış yüksekliği, bakış z] */
 /* pt: patikalar, son noktası padokta söner */
 const PLAN=[null,
  {av:[0,0,17,11],bina:[[0,-9.4,0,3,0]],pd:[[-31,-10,-11,11]],yol:20,ada:0,cam:[35,1.2,-1],pt:[[[-8,.5],[-11,.5],[-15,0],[-19,-1.5]]]},
  {av:[0,0,24,13],bina:[[0,-10.4,0,5,0]],pd:[[-38,-12,-15,12],[15,-12,36,12]],yol:24,ada:0,cam:[43,1.2,-1],pt:[[[-11.5,1],[-15,1],[-19,.4],[-24,-1.5]],[[11.5,1],[15,1],[19,.4],[24,-1.5]]]},
  {av:[0,0,32,18],bina:[[0,-12.9,0,8,1]],pd:[[-48,-14,-20,12],[-40,18,-6,40],[6,18,40,40]],yol:44,ada:3.2,yurume:[31,-3],sundurma:[29,-19],cam:[58,2,0],pt:[[[-15.5,2],[-20,2],[-25,1],[-31,-1.5]],[[-1.6,14],[-5,17],[-9,20.5],[-15,25]],[[1.6,14],[5,17],[9,20.5],[15,25]],[[15.4,-1],[19,-1.6],[22.6,-3]],[[15.4,-6],[21,-8],[25.6,-14.5]]]},
  {av:[0,0,34,22],bina:[[0,-14.9,0,8,1],[-20.4,1,pi/2,4,0]],pd:[[-58,-20,-28,14],[-46,20,-6,44],[6,20,46,44]],yol:48,ada:4,yurume:[37.5,11.5],havuz:[39.5,-9.5],pist:[0,-74,40,22],sundurma:[-31,-31],cam:[72,3,-6],pt:[[[-13,10.8],[-20,13.4],[-27,11.4],[-36,6]],[[-1.6,15],[-5,18.4],[-9,22.5],[-15,27]],[[1.6,15],[5,18.4],[9,22.5],[15,27]],[[27.4,8],[28.4,9.4],[29.6,10.4]],[[27.4,-6],[28,-7],[29.4,-8]]]},
  {av:[0,0,34,28],bina:[[0,-17.9,0,8,2],[-20.4,.5,pi/2,6,0],[20.4,.5,-pi/2,6,0]],pd:[[-64,-24,-29,18],[-50,24,-6,50],[6,24,50,50],[62,-24,92,18]],yol:54,ada:5,yurume:[37,-23],havuz:[42,2],pist:[0,-88,52,26],sundurma:[-32,-35],ev:[-57,-42],cam:[86,3,-9],pt:[[[-13,13.8],[-21,17.4],[-28.6,14.6],[-38,8]],[[-1.6,18],[-5,21.6],[-9,26.5],[-15,31]],[[1.6,18],[5,21.6],[9,26.5],[15,31]],[[13,13.8],[25,17.6],[44,17.4],[62,11],[70,6]],[[29,3],[30,2.4],[32,2]],[[28.6,-14],[29,-18],[30.2,-21]],[[-50,-35.5],[-38,-28.5],[-12,-26.4],[6,-30],[14,-44]]]}];
 /* uzakta alçak tepeler; haranın olduğu yer düz */
 const tepe=(x,z)=>{const h=Math.hypot(x,z+20),k=ara(150,340,h)*(1-.72*ara(350,470,h));return k?k*(8+9*Math.sin(x*.0113+1.7)*Math.cos(z*.0127+.4)+5*Math.sin(x*.023+z*.017)):0};
 /* yerel ölçüde üretilen yığını dünyaya koyar */
 function tasi(H,Y,x,z,ry,y=0){const c=Math.cos(ry),s=Math.sin(ry);for(const k in Y){const a=Y[k],h=H[k]||(H[k]=yigin()),b=h.p.length/3;for(let i=0;i<a.p.length;i+=3){const X=a.p[i],Z=a.p[i+2],nx=a.n[i],nz=a.n[i+2];h.p.push(X*c+Z*s+x,a.p[i+1]+y,-X*s+Z*c+z);h.n.push(nx*c+nz*s,a.n[i+1],-nx*s+nz*c)}for(const v of a.u)h.u.push(v);for(const t of a.t)h.t.push(t+b)}}
 const dort=(y,P,n,U)=>{const b=y.p.length/3;for(let i=0;i<4;i++){y.p.push(...P[i]);y.n.push(...n);y.u.push(...U[i])}y.t.push(b,b+1,b+2,b,b+2,b+3)},ucgen=(y,P,n)=>{const b=y.p.length/3;for(const v of P){y.p.push(...v);y.n.push(...n);y.u.push(v[2]/2.4,v[1]/2.4)}y.t.push(b,b+1,b+2)};
 const Ys=()=>({siva:yigin(),tas:yigin(),ahsap:yigin(),kapi:yigin(),koyu:yigin(),cati:yigin(),demir:yigin(),cam:yigin(),beyaz:yigin()});
 /* iki yana eğimli kiremit çatı: w boy, d derinlik, h saçak yüksekliği */
 function cati(Y,x,z,w,d,h,eg,sac=1.0,on=0){const c=Math.cos(eg),s=Math.sin(eg);for(const g of [1,-1]){const u=d/2+sac+(g>0?on:0),l=u/c,y0=h+Math.tan(eg)*d/2,y1=y0-u*Math.tan(eg);dort(Y.cati,g>0?[[x-w/2,y1,z+u],[x+w/2,y1,z+u],[x+w/2,y0,z],[x-w/2,y0,z]]:[[x+w/2,y1,z-u],[x-w/2,y1,z-u],[x-w/2,y0,z],[x+w/2,y0,z]],[0,c,g*s],[[0,0],[w/2.3,0],[w/2.3,l/2.4],[0,l/2.4]]);
    kutu(Y.ahsap,x,y1-.06,z+g*(u-.05),w,.14,.10,{k:1})}
   const y0=h+Math.tan(eg)*d/2;kutu(Y.cati,x,y0+.03,z,w+.06,.16,.34,{k:.5});return y0}
 const BOL=3.55,DER=2.80,kapiX=(i,n)=>(i-(n-1)/2)*BOL;
 /* tavla: her bölmenin yarım kapısı, önünde direkli saçak */
 function tavla(n,kule){const Y=Ys(),W=n*BOL+.7,H=3.0,F=DER,eg=.40;kutu(Y.siva,0,1.44,F,W,2.88,.3,{k:2.4});kutu(Y.siva,0,1.44,-F,W,2.88,.3,{k:2.4});for(const s of [-1,1])kutu(Y.siva,s*(W/2-.15),1.44,0,.3,2.88,2*F,{k:2.4});kutu(Y.tas,0,.24,0,W+.10,.5,2*F+.40,{k:1.2});
  for(let i=0;i<n;i++){const x=kapiX(i,n);kutu(Y.koyu,x,1.36,F+.155,1.32,2.42,.02);kutu(Y.kapi,x,.72,F+.19,1.30,1.22,.07,{k:1.1});kutu(Y.kapi,x+1.34,1.90,F+.19,1.20,1.06,.06,{k:1.1});for(const s of [-1,1])kutu(Y.ahsap,x+s*.74,1.32,F+.20,.15,2.62,.12,{k:1});kutu(Y.ahsap,x,2.66,F+.20,1.70,.16,.14,{yat:1,k:1});{const l=Math.hypot(1.12,1.04);kutu(Y.beyaz,x,.72,F+.235,l,.09,.02,{rz:Math.atan2(1.04,1.12),k:1});kutu(Y.beyaz,x,.72,F+.236,l,.09,.02,{rz:-Math.atan2(1.04,1.12),k:1});kutu(Y.beyaz,x,1.29,F+.235,1.30,.09,.03);kutu(Y.beyaz,x,.16,F+.235,1.30,.09,.03)}if(i<n-1)cubuk(Y.demir,x+BOL/2,0,F+1.62,x+BOL/2,2.28,F+1.62,.05,6);kutu(Y.koyu,x,2.15,-F-.155,.9,.55,.02);kutu(Y.ahsap,x,2.15,-F-.17,1.04,.70,.03,{k:1})}
  for(const s of [-1,1])cubuk(Y.demir,s*(W/2-.1),0,F+1.62,s*(W/2-.1),2.28,F+1.62,.05,6);for(const s of [-1,1]){const X=s*(W/2+.02);for(const g of [-1,1]){kutu(Y.kapi,X,1.22,g*.62,.06,2.36,1.20,{k:1.1});kutu(Y.beyaz,X+s*.03,1.22,g*.62,.03,.09,1.20);for(const e of [-1,1])kutu(Y.beyaz,X+s*.03,1.22,g*.62+e*.56,.03,2.36,.08)}kutu(Y.beyaz,X+s*.02,2.44,0,.05,.12,2.6);kutu(Y.beyaz,X,3.34,0,.05,.62,.62);kutu(Y.koyu,X+s*.03,3.34,0,.03,.48,.48)}const yt=cati(Y,0,0,W+1.1,2*F,H,eg,.55,1.45);for(const s of [-1,1])ucgen(Y.siva,s>0?[[W/2,2.86,F+.15],[W/2,2.86,-F-.15],[W/2,yt-.10,0]]:[[-W/2,2.86,-F-.15],[-W/2,2.86,F+.15],[-W/2,yt-.10,0]],[s,0,0]);
  if(kule){const b=kule>1?2.3:1.5,h=kule>1?4.4:1.5,y=yt-.5,q=yt-.5+h;kutu(kule>1?Y.siva:Y.beyaz,0,y+h/2,0,b,h,b,{k:2});if(kule>1)for(const [sx,sz] of [[0,1],[0,-1],[1,0],[-1,0]]){kutu(Y.beyaz,sx*(b/2+.02),q-1.1,sz*(b/2+.02),sx?.05:1.36,1.36,sx?1.36:.05);kutu(Y.koyu,sx*(b/2+.055),q-.92,sz*(b/2+.055),sx?.02:.07,.44,sx?.07:.02);kutu(Y.koyu,sx*(b/2+.055)+(sx?0:.17),q-1.1,sz*(b/2+.055)+(sx?.17:0),sx?.02:.36,.07,sx?.36:.02)}else for(const s of [-1,1])for(let k=0;k<4;k++){kutu(Y.koyu,0,y+.72+k*.17,s*(b/2+.01),b-.5,.06,.02);kutu(Y.koyu,s*(b/2+.01),y+.72+k*.17,0,.02,.06,b-.5)}
   /* piramit külah, rüzgâr gülü */
   const e=b/2+.32,T9=q+e*1.05;for(const [a,c,n9] of [[[-e,e],[e,e],[0,.69,.72]],[[e,e],[e,-e],[.72,.69,0]],[[e,-e],[-e,-e],[0,.69,-.72]],[[-e,-e],[-e,e],[-.72,.69,0]]])ucgen(Y.cati,[[a[0],q,a[1]],[c[0],q,c[1]],[0,T9,0]],n9);cubuk(Y.demir,0,T9-.1,0,0,T9+1.1,0,.03,6);kutu(Y.demir,0,T9+.62,0,.7,.04,.04);kutu(Y.demir,.08,T9+.96,0,.62,.20,.03)}
  return Y}
 /* iki katlı malikâne */
 function malikane(){const Y=Ys(),W=17,D=10,H=6.4,F=D/2;kutu(Y.siva,0,H/2-.06,0,W,H-.12,D,{k:2.6});kutu(Y.tas,0,.35,0,W+.3,.7,D+.3,{k:1.2});kutu(Y.tas,0,3.25,0,W+.12,.16,D+.12,{k:1});for(const g of [1,-1])for(let i=0;i<6;i++)for(const y of [1.75,4.75]){const x=(i-2.5)*2.7;if(g>0&&y<3&&(i===2||i===3))continue;kutu(Y.cam,x,y,g*(F+.03),1.05,1.5,.04);kutu(Y.beyaz,x,y,g*(F+.01),1.28,1.74,.04);kutu(Y.beyaz,x,y,g*(F+.045),.06,1.5,.04);kutu(Y.beyaz,x,y+.18,g*(F+.045),1.05,.06,.04);for(const s of [-1,1])kutu(Y.kapi,x+s*.86,y,g*(F+.05),.42,1.62,.06,{k:1})}
  for(const s of [-1,1])for(const z of [-2.4,.2,2.8])for(const y of [1.75,4.75]){kutu(Y.cam,s*(W/2+.03),y,z,.04,1.5,1.0);kutu(Y.beyaz,s*(W/2+.01),y,z,.04,1.74,1.22)}
  kutu(Y.kapi,0,1.45,F+.05,1.7,2.5,.10,{k:1});for(const x of [-2.6,-.95,.95,2.6])cubuk(Y.beyaz,x,0,F+2.5,x,3.1,F+2.5,.16,10);kutu(Y.beyaz,0,3.22,F+1.35,6.3,.26,2.9);for(const s of [-1,1])kutu(Y.beyaz,s*3.05,3.75,F+1.35,.06,.06,2.8);kutu(Y.beyaz,0,3.98,F+2.72,6.2,.08,.08);for(let i=0;i<=20;i++)kutu(Y.beyaz,-3.05+i*.305,3.65,F+2.72,.05,.62,.05);kutu(Y.tas,0,.12,F+1.6,6.8,.24,3.2,{k:1.2});
  const yt=cati(Y,0,0,W+1.4,D,H,.46,.8);for(const s of [-1,1])ucgen(Y.siva,s>0?[[W/2,H-.14,F],[W/2,H-.14,-F],[W/2,yt-.10,0]]:[[-W/2,H-.14,-F],[-W/2,H-.14,F],[-W/2,yt-.10,0]],[s,0,0]);for(const x of [-5.6,5.4])kutu(Y.tas,x,yt+.3,-1.2,.9,2.2,1.1,{k:1});return Y}
 /* saman sundurması */
 function sundurma(){const Y=Ys(),W=11,D=6.4;for(const x of [-5.3,0,5.3])for(const z of [-3,3])kutu(Y.ahsap,x,1.6,z,.2,3.2,.2,{k:1});kutu(Y.ahsap,0,1.5,-3.05,W,3.0,.07,{k:1.3});cati(Y,0,0,W+.8,D,3.2,.30,.5);return Y}
 /* padoktaki gölgelik: üç yanı kapalı küçük barınak */
 function barinak(){const Y=Ys(),W=5.4,D=3.2;kutu(Y.ahsap,0,1.15,-D/2,W,2.3,.08,{k:1.2});for(const s of [-1,1]){kutu(Y.ahsap,s*W/2,1.15,0,.08,2.3,D,{k:1.2});kutu(Y.ahsap,s*(W/2-.05),1.25,D/2,.16,2.5,.16,{k:1})}cati(Y,0,0,W+.7,D,2.35,.26,.35);return Y}
 /* köy evi */
 function ev(w,d,h){const Y=Ys();kutu(Y.siva,0,h/2-.1,0,w,h-.2,d,{k:3});const yt=cati(Y,0,0,w+.8,d,h,.42,.45);for(const s of [-1,1])ucgen(Y.siva,s>0?[[w/2,h-.22,d/2],[w/2,h-.22,-d/2],[w/2,yt-.10,0]]:[[-w/2,h-.22,-d/2],[-w/2,h-.22,d/2],[-w/2,yt-.10,0]],[s,0,0]);for(const g of [-1,1])for(let x=-w/2+1.4;x<w/2-.8;x+=2.2)kutu(Y.koyu,x,h*.52,g*(d/2+.02),.9,1.1,.04);return Y}
 /* beyaz çit; ray üç sıra */
 function cit(y,x0,z0,x1,z1,o={}){const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/2.6)),ry=-Math.atan2(z1-z0,x1-x0);for(let i=0;i<=n;i++){const t=i/n;kutu(y,kar(x0,x1,t),.66,kar(z0,z1,t),.12,1.34,.12,{ry,k:1})}for(const h of o.iki?[.55,1.1]:[.42,.80,1.18])kutu(y,(x0+x1)/2,h,(z0+z1)/2,l,.12,.045,{ry,k:1})}
 function dikdortgen(y,[x0,z0,x1,z1]){cit(y,x0,z0,x1,z0);cit(y,x1,z0,x1,z1);cit(y,x1,z1,x0,z1);cit(y,x0,z1,x0,z0)}
 const ovalYol=(cx,cz,a,b,n=160)=>{const P=[],duz=a-b;for(let i=0;i<n;i++){const s=i/n*(4*duz+2*pi*b);let x,z,t;if(s<2*duz){x=-duz+s;z=b;t=[1,0]}else if(s<2*duz+pi*b){const q=(s-2*duz)/b;x=duz+Math.sin(q)*b;z=Math.cos(q)*b;t=[Math.cos(q),-Math.sin(q)]}else if(s<4*duz+pi*b){x=duz-(s-2*duz-pi*b);z=-b;t=[-1,0]}else{const q=(s-4*duz-pi*b)/b;x=-duz-Math.sin(q)*b;z=-Math.cos(q)*b;t=[-Math.cos(q),Math.sin(q)]}P.push([cx+x,cz+z,t[0],t[1]])}P.boy=4*duz+2*pi*b;return P};
 const yolda=(P,s)=>{const n=P.length,f=((s/P.boy)%1+1)%1*n,i=f|0,k=f-i,a=P[i],b=P[(i+1)%n];return[kar(a[0],b[0],k),kar(a[1],b[1],k),kar(a[2],b[2],k),kar(a[3],b[3],k)]};
 /* her malzemeye: yavaşça geçen bulut gölgesi ve inşaatta yerden yükselme */
 function canli(q,m,yap,cim){const o=m.onBeforeCompile,k=m.customProgramCacheKey?.call(m);m.onBeforeCompile=s=>{if(o)o.call(m,s);s.uniforms.zB9=q.uB;s.uniforms.yp9=q.uY;s.vertexShader='uniform float yp9;varying vec2 vB9;\n'+s.vertexShader.replace('#include <project_vertex>',(yap?'{vec4 w9=modelMatrix*vec4(transformed,1.);float k9=clamp(yp9*1.9-length(w9.xz)/105.,0.,1.);transformed.y*=1.-pow(1.-k9,3.);}\n':'')+'vB9=(modelMatrix*vec4(transformed,1.)).xz;\n#include <project_vertex>');
   s.fragmentShader='uniform vec2 zB9;varying vec2 vB9;\nfloat bh9(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat bg9(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(bh9(i),bh9(i+vec2(1.,0.)),f.x),mix(bh9(i+vec2(0.,1.)),bh9(i+vec2(1.,1.)),f.x),f.y);}\n'+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{vec2 p9=vB9*.0085+vec2(zB9.x*.012,zB9.x*.004);float b9=bg9(p9)*.68+bg9(p9*2.7+4.)*.32;reflectedLight.directDiffuse*=1.-zB9.y*smoothstep(.52,.72,b9);reflectedLight.directSpecular*=1.-zB9.y*smoothstep(.52,.72,b9);}');if(cim)s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>','{float u9=bg9(vB9*.019+7.)*.65+bg9(vB9*.055+2.)*.35;diffuseColor.rgb*=mix(vec3(.80,.86,.72),vec3(1.22,1.14,1.06),smoothstep(.2,.8,u9));}\n#include <lights_physical_fragment>')};m.customProgramCacheKey=()=>(k||'')+'cf'+(yap?1:0)+(cim?'c':'');return m}
 function kur(kap,ku,D,o){
  const q0=HALKA.temel(kap,ku),q={...q0,o,k0:null,at:null,uB:{value:null},uY:{value:1}},{T,sc,ren,mobil,golge,put,std,tex,rasgele}=q;q0.yular();q.uB.value=new T.Vector2(0,0);const L=PLAN[o.duz],yag=weatherOf(G.day)>0,m9=mevsimOf(G.day),kis=m9===0,guz=m9===3,us=!!o.us;q.L=L;q.kis=kis;q.yag=yag;q.uB.value.y=yag?0:kis?.30:.52;
  const a=new T.Color(G.silk1||'#0f4a33'),hs={};a.getHSL(hs);const kap9=new T.Color().setHSL(hs.h,Math.min(.72,hs.s),Math.max(.12,Math.min(.34,hs.l*.62)));
  /* gök, güneş, uzaktaki dağlar */
  YAGIS.sar(o.sehirNo);YAGIS.kur(q,{sehir:o.sehirNo,kutu:[46,26,44],adet:KAR.v?5200:1900,guc:KAR.v?.9:.20});const yon=.86,el=yag?.95:kis?.50:.60;ren.toneMappingExposure=yag?1.35:kis?1.10:1.02;q.dome=DM.gok(q,D,yag?gokYag9(o.sehirNo):kis?'gokb9':'gok9',yon,{zemin:yag?0x55604a:0x7f8f55,zeminGuc:yag?.7:.9,gokGuc:yag?1.5:1.2,gunes:yag?0:42,ufuk:yag?0x5d6660:0x6b7a50});
  q.dome.material.color.setScalar(yag?1.34:1.26);sc.fog=new T.Fog(yag?0x868d91:kis?0xcdd5da:0xc3d4dd,yag?60:110,yag?420:560);DM.dag(q,D,o.sehirNo||0,yag?0x848b90:0xc3d2df,yag?.25:.04,yag?.8:1);
  const R9=Math.max(44,L.cam[0]*.98),ana=q.ana=new T.DirectionalLight(yag?0xe9eef5:kis?0xffeedd:0xffeacb,yag?1.15:kis?2.7:3.5);ana.position.set(Math.sin(yon)*Math.cos(el)*110,Math.sin(el)*110,Math.cos(yon)*Math.cos(el)*110+L.cam[2]);ana.target.position.set(0,0,L.cam[2]);ana.castShadow=true;const sm=mobil?2048:4096;ana.shadow.mapSize.set(sm,sm);Object.assign(ana.shadow.camera,{left:-R9,right:R9,top:R9*.78,bottom:-R9*.78,near:10,far:240});ana.shadow.bias=-.0009;ana.shadow.normalBias=.10;ana.shadow.radius=yag?7:2;sc.add(ana,ana.target);sc.add(new T.HemisphereLight(0xcfe0f2,0x6d6350,yag?.75:.42));
  /* yer: tepeli çim, otlanmış padoklar, avlu, yollar */
  const kuru=kis?.62:guz?.42:m9===2?.30:.10,arazi=(M,w,h,z0,n)=>{const g=new T.PlaneGeometry(w,h,n,n),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,tepe(p.getX(i),z0-p.getY(i)));g.computeVertexNormals();M.geometry.dispose();M.geometry=g};
  const cm=DM.cim(q,D,{w:10,h:10,z:-60,y:-.05,kuru,nk:1.1,parlak:yag?1.10:1.32});arazi(cm,1000,1000,-60,mobil?70:120);canli(q,cm.material,0,1);
  {const g=[],pm=DM.cim(q,D,{w:10,h:10,y:-.022,kuru:kuru*.7+.06,nk:.8,parlak:yag?1.25:1.62});const P=[],N=[],I=[];for(const p of L.pd){const b=P.length/3;P.push(p[0],-p[1],0,p[2],-p[1],0,p[2],-p[3],0,p[0],-p[3],0);for(let i=0;i<4;i++)N.push(0,0,1);I.push(b,b+2,b+1,b,b+3,b+2)}const e=new T.BufferGeometry;e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setAttribute('normal',new T.Float32BufferAttribute(N,3));e.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(P.length/3*2),2));e.setIndex(I);pm.geometry.dispose();pm.geometry=e;canli(q,pm.material)}
  const zm=std(yag?0x9a9da3:0xf2f0ee,{map:DM.doku(q,D,'ahir-zemin'),normalMap:DM.doku(q,D,'ahir-zemin-n',1),roughness:yag?.34:.84});zm.envMapIntensity=yag?.9:.55;zm.onBeforeCompile=s=>{s.vertexShader='varying vec2 vYr;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vYr=y9.xz;vMapUv=y9.xz/2.1;vNormalMapUv=vMapUv;}');s.fragmentShader='varying vec2 vYr;\n'+DM.GUR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float a=gur10(vYr*.35),b=gur10(vYr*1.3+5.);{float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.68);}diffuseColor.rgb*=.82+.34*a+.22*b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.17,.10),smoothstep(.62,.85,b*.6+gur10(vYr*4.)*.4)*.24);}`)};zm.customProgramCacheKey=()=>'cf-zemin';canli(q,zm);
  /* toprak: kenarı çime yumuşak karışan yol ve pist */
  const toprak=(renk,ad,kenar)=>{const m=std(renk,{map:DM.doku(q,D,'kum9'),roughness:.97,transparent:!!kenar,depthWrite:!kenar,polygonOffset:!!kenar,polygonOffsetFactor:-1,polygonOffsetUnits:-1});m.envMapIntensity=.45;m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vYr,vKn;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\nvKn=uv;{vec4 y9=modelMatrix*vec4(position,1.);vYr=y9.xz;vMapUv=y9.xz/3.4;}');s.fragmentShader='varying vec2 vYr,vKn;\n'+DM.GUR+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float l=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=diffuse*mix(.55,1.55,clamp(l*2.6,0.,1.))*(.82+.34*gur10(vYr*.4)+.10*gur10(vYr*2.));'+(kenar?'float iz=abs(abs(vKn.x-.5)-.21);diffuseColor.rgb*=mix(1.14,.88,smoothstep(0.,.13,iz));float ot=smoothstep(.045,.0,abs(vKn.x-.5))*smoothstep(.35,.7,gur10(vYr*1.3));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.15,.035),ot*.75);diffuseColor.a*=smoothstep(.5,.40,abs(vKn.x-.5)+(gur10(vYr*1.1)-.5)*.12+(gur10(vYr*4.)-.5)*.06)*(vKn.y>1.5?smoothstep(3.,2.62,vKn.y+(gur10(vYr*.9)-.5)*.25):1.);':'')+'}')};m.customProgramCacheKey=()=>'cf-toprak'+ad;return canli(q,m)},yolM=toprak(yag?0x6d6252:0xb09f80,'y',1),kumM=toprak(yag?0x5d4a36:0xb59468,'k');
  const yer=(m,x,z,w,h,y=0,r=1)=>{const p=put(new T.PlaneGeometry(w,h),m,x,y,z);p.rotation.x=-pi/2;p.receiveShadow=true;p.renderOrder=r;return p},[ax,az,aw,ah]=L.av;yer(zm,ax,az,aw,ah,.012,0);
  /* patika: noktalardan geçen yumuşak şerit */
  const serit=(N,g,y=.004,son=0)=>{const c=new T.CatmullRomCurve3(N.map(p=>new T.Vector3(p[0],0,p[1]))),n=Math.ceil(c.getLength()/2),P=[],U=[],I=[],Nr=[];for(let i=0;i<=n;i++){const p=c.getPoint(i/n),t=c.getTangent(i/n);for(const s of [-1,1]){const x=p.x-t.z*s*g/2,z=p.z+t.x*s*g/2;P.push(x,tepe(x,z)+y,z);U.push(s*.5+.5,son?2+i/n:0);Nr.push(0,1,0)}if(i){const b=i*2;I.push(b-2,b-1,b,b,b-1,b+1)}}const e=new T.BufferGeometry;e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setAttribute('normal',new T.Float32BufferAttribute(Nr,3));e.setAttribute('uv',new T.Float32BufferAttribute(U,2));e.setIndex(I);const m=new T.Mesh(e,yolM);m.material.side=T.DoubleSide;m.receiveShadow=true;m.renderOrder=1;sc.add(m)};
  const YB=az+ah/2,YS=L.yol+34;serit([[0,YB-.6],[0,YB+4],[0,(YB+YS)/2],[0,YS-6],[0,YS+1]],5.6);serit([[-420,YS+16],[-260,YS+6],[-120,YS+1],[0,YS],[120,YS+2],[260,YS-8],[420,YS-26]],7.4,.03);
  for(const N of L.pt)serit(N,2.5,.006,1);
  if(L.pist)serit([[ax+aw/2-3,YB-1.5],[ax+aw/2+4,YB-2],[aw/2+10.4,YB-9],[aw/2+10.4,az-ah/2-4],[20,L.pist[1]+L.pist[3]+16],[12,L.pist[1]+L.pist[3]-3]],3,.005);
  const H={};for(const [x,z,r,n,k] of L.bina)tasi(H,tavla(n,k),x,z,r);if(L.ev)tasi(H,malikane(),L.ev[0],L.ev[1],.75);if(L.sundurma)tasi(H,sundurma(),L.sundurma[0],L.sundurma[1],o.duz>4?.9:-.5);
  H.beyaz=H.beyaz||yigin();for(const p of L.pd)dikdortgen(H.beyaz,p);
  /* padok eşyası: barınak, yalak */
  L.pd.forEach((p,i)=>{if((p[2]-p[0])*(p[3]-p[1])>520)tasi(H,barinak(),(p[0]+p[2])/2>0?p[2]-5.2:p[0]+5.2,p[1]+3.2,0);const x=kar(p[0],p[2],(p[0]+p[2])/2>0?.62:.38),z=p[3]-1.7;kutu(H.tas,x,.30,z,2.3,.60,.80,{k:.8});kutu(H.cam,x,.56,z,2.06,.10,.56)});
  /* avlunun kaldırım taşı, saksılar, bağlama demirleri */
  for(const s of [-1,1]){kutu(H.tas,ax,.05,az+s*ah/2,aw,.14,.16,{k:1});kutu(H.tas,ax+s*aw/2,.05,az,.16,.14,ah,{k:1})}
  /* kapı: iki taş ayak, üstünde haranın adı */
  {const z=L.yol+6,b=o.duz>2,h=b?4.6:3.1;for(const s of [-1,1]){if(b){kutu(H.tas,s*3.7,1.5,z,.95,3.0,.95,{k:1.2});kutu(H.beyaz,s*3.7,3.06,z,1.15,.14,1.15);cubuk(H.demir,s*3.7,3.0,z,s*3.7,h+.1,z,.06,6)}else kutu(H.ahsap,s*3.5,1.6,z,.26,3.3,.26,{k:1});cit(H.beyaz,s*(b?4.3:3.8),z,s*(b?30:17),z,{})}
   const ad=((G.kim&&G.kim.hara||'').trim()||(G.stable||'Hara')).toLocaleUpperCase('tr-TR'),t=tex(1024,190,(c,w,h9)=>{c.fillStyle='#'+kap9.getHexString();c.fillRect(0,0,w,h9);c.strokeStyle='#d8b25a';c.lineWidth=8;c.strokeRect(13,13,w-26,h9-26);c.fillStyle='#f0dca4';c.textAlign='center';c.textBaseline='middle';let s=118;do{c.font='700 '+s+'px "ATM Dar",Arial';s-=4}while(c.measureText(ad).width>w-90&&s>40);c.fillText(ad,w/2,h9*.53)}),m=std(0xffffff,{map:t,roughness:.5}),w=b?7.3:6.7;for(const s of [0,1]){const p=golge(put(new T.PlaneGeometry(w,w*.185),m,0,h-.35,z+(s?-.05:.05)));if(s)p.rotation.y=pi}kutu(b?H.demir:H.ahsap,0,h+.36,z,w+.3,.10,.14,{k:1});kutu(b?H.demir:H.ahsap,0,h-1.07,z,w+.3,.08,.12,{k:1})}
  /* idman pisti */
  if(L.pist){const [cx,cz,pa,pb]=L.pist,gen=9,s=new T.Shape,dis=ovalYol(0,0,pa,pb,120),ic=ovalYol(0,0,pa-gen,pb-gen,120);dis.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1]));const d=new T.Path;ic.forEach((p,i)=>i?d.lineTo(p[0],p[1]):d.moveTo(p[0],p[1]));s.holes.push(d);const m=put(new T.ShapeGeometry(s),kumM,cx,.006,cz);m.rotation.x=pi/2;m.scale.z=-1;m.receiveShadow=true;kumM.side=T.DoubleSide;
   for(const [pa1,pb1] of [[pa+.5,pb+.5],[pa-gen-.5,pb-gen-.5]]){const P=ovalYol(cx,cz,pa1,pb1,mobil?64:110),y=H.beyaz;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);kutu(y,(a[0]+b[0])/2,1.02,(a[1]+b[1])/2,l+.02,.09,.10,{ry:-Math.atan2(b[1]-a[1],b[0]-a[0]),k:1});if(i%2===0)kutu(y,a[0],.5,a[1],.08,1.0,.08,{k:1})}}
   for(const [s,h] of [[-.55,0],[.12,1],[.70,2]]){const x=cx+s*(pa-pb),z=cz+pb+.95;kutu(H.beyaz,x,1.3,z,.12,2.6,.12);kutu(H.kapi,x,2.35,z,.62,.62,.05)}
   q.pist=ovalYol(cx,cz,pa-gen/2,pb-gen/2,200)}
  /* yürüyüş makinesi */
  if(L.yurume){const [cx,cz]=L.yurume,y=H.beyaz,n=20;for(const r of [7.6,4.6])for(let i=0;i<n;i++){const a=i/n*2*pi,b=(i+1)/n*2*pi,x0=cx+Math.cos(a)*r,z0=cz+Math.sin(a)*r,x1=cx+Math.cos(b)*r,z1=cz+Math.sin(b)*r;cit(y,x0,z0,x1,z1,{iki:1})}const g=put(new T.RingGeometry(4.6,7.6,48),kumM,cx,.008,cz);g.rotation.x=-pi/2;g.receiveShadow=true;cubuk(H.demir,cx,0,cz,cx,3.6,cz,.16,8);const K=q.kollar=new T.Group;K.position.set(cx,3.4,cz);const kt=yigin();for(let i=0;i<4;i++){const a=i*pi/2,c=Math.cos(a),s=Math.sin(a);cubuk(kt,0,0,0,c*7.3,-.25,s*7.3,.05,6);cubuk(kt,c*6.1,-.21,s*6.1,c*6.1,-1.3,s*6.1,.03,5)}K.add(golge(new T.Mesh(geo(T,kt),canli(q,std(0x9aa0a5,{roughness:.4,metalness:.8})))));const kl=golge(new T.Mesh(new T.ConeGeometry(2.2,1.0,20),canli(q,std(kap9,{roughness:.6}))));kl.position.y=.7;K.add(kl);sc.add(K)}
  /* havuz: ortası ada, çevresi beyaz duvar */
  if(L.havuz){const [cx,cz]=L.havuz,su=new T.MeshPhysicalMaterial({color:0x0c3e4c,roughness:.10,metalness:0,clearcoat:.5});su.envMapIntensity=.9;canli(q,su);su.userData.karAz=9;const w=put(new T.RingGeometry(3.0,7.4,64),su,cx,.42,cz);w.rotation.x=-pi/2;const bm=std(0xf2f2ee,{roughness:.55});for(const [r,h] of [[7.55,.62],[2.9,.62]]){const k=golge(put(new T.CylinderGeometry(r,r,h,56,1,true),bm,cx,h/2,cz));k.material.side=T.DoubleSide;const t=golge(put(new T.TorusGeometry(r,.13,8,64),bm,cx,h,cz));t.rotation.x=pi/2}const z=put(new T.RingGeometry(7.6,10.4,56),zm,cx,.010,cz);z.rotation.x=-pi/2;z.receiveShadow=true;const gc=new T.CircleGeometry(2.85,32),uv=gc.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.274,uv.getY(i)*.274);const c=put(gc,zm,cx,.50,cz);c.rotation.x=-pi/2;c.receiveShadow=true}
  /* saman balyaları */
  {const y=yigin(),r=rasgele(311),bal=(x,z,a,h=0)=>{const c=Math.cos(a)*.62,s=Math.sin(a)*.62,Y0=tepe(x,z);cubuk(y,x-c,.62+h+Y0,z-s,x+c,.62+h+Y0,z+s,.62,16);for(const g of [-1,1]){const b=y.p.length/3,n=16;y.p.push(x+g*c,.62+h+Y0,z+g*s);y.n.push(g*Math.cos(a),0,g*Math.sin(a));y.u.push(.5,.5);for(let i=0;i<=n;i++){const t=i/n*2*pi,u=Math.cos(t)*.62,v=Math.sin(t)*.62;y.p.push(x+g*c-Math.sin(a)*u,.62+h+v+Y0,z+g*s+Math.cos(a)*u);y.n.push(g*Math.cos(a),0,g*Math.sin(a));y.u.push(.5+u*.4,.5+v*.4);if(i)y.t.push(b,b+(g>0?i:i+1),b+(g>0?i+1:i))}}};
   if(L.sundurma){const [x,z]=L.sundurma,a=o.duz>4?.9:-.5;for(let i=0;i<6;i++){const u=-3.6+i*1.42;bal(x+Math.cos(a)*u+Math.sin(a)*1.2,z-Math.sin(a)*u-Math.cos(a)*1.2,a+pi/2);if(i<5)bal(x+Math.cos(a)*(u+.7)+Math.sin(a)*1.2,z-Math.sin(a)*(u+.7)-Math.cos(a)*1.2,a+pi/2,1.1)}}else{const w=L.av[2]/2+3.2;for(let i=0;i<3;i++)bal(w,-ah/2-.5+i*1.5,0);bal(w,-ah/2+.25,0,1.1)}
   q.balya=bal;q.balyaY=y}
  /* malzemeler */
  const sd=DM.doku(q,D,'ahir-sedir'),sn=DM.doku(q,D,'ahir-sedir-n',1),kir=tex(512,512,(c9,w,h)=>{const r=rasgele(77);for(let j=0;j<8;j++)for(let i=0;i<10;i++){const x=i*w/10,y=j*h/8,k=.72+r()*.5,g9=c9.createLinearGradient(x,0,x+w/10,0),rn=(a,b,d)=>`rgb(${a*k|0},${b*k|0},${d*k|0})`;g9.addColorStop(0,rn(70,34,22));g9.addColorStop(.18,rn(150,78,50));g9.addColorStop(.45,rn(196,112,76));g9.addColorStop(.72,rn(150,76,48));g9.addColorStop(1,rn(62,30,20));c9.fillStyle=g9;c9.fillRect(x,y,w/10,h/8);const gg=c9.createLinearGradient(0,y,0,y+h/8);gg.addColorStop(0,'rgba(0,0,0,.55)');gg.addColorStop(.16,'rgba(0,0,0,.05)');gg.addColorStop(.86,'rgba(255,230,200,.10)');gg.addColorStop(1,'rgba(20,8,4,.35)');c9.fillStyle=gg;c9.fillRect(x,y,w/10,h/8)}},{tekrar:[1,1]});
  const siv=tex(512,512,(c,w,h)=>{const r=rasgele(19);c.fillStyle='#fff';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){const x=r()*w,y=r()*h,k=20+r()*70,g=c.createRadialGradient(x,y,0,x,y,k);g.addColorStop(0,`rgba(${r()<.5?'150,138,118':'255,252,244'},.045)`);g.addColorStop(1,'rgba(150,138,118,0)');c.fillStyle=g;c.fillRect(x-k,y-k,2*k,2*k)}},{tekrar:[1,1]});
  const MZ={siva:std(0xf0e9da,{roughness:.95,map:siv}),tas:std(0xb4aca0,{roughness:.92}),ahsap:std(0xa68b76,{map:sd,normalMap:sn,roughness:.7}),kapi:std(kap9,{normalMap:sn,roughness:.42}),koyu:std(0x14110e,{roughness:1}),cati:std(0xffffff,{map:kir,roughness:yag?.5:.86,side:T.DoubleSide,bumpMap:kir,bumpScale:4}),demir:std(0x24272b,{roughness:.45,metalness:.5}),cam:std(0x1a2a36,{roughness:.10}),beyaz:std(0xf1f1ec,{roughness:.6})};q.MZ=MZ;
  for(const k in MZ){MZ[k].envMapIntensity=k==='cam'?1.0:.58;canli(q,MZ[k],1)}
  for(const k in H)if(H[k].p.length)sc.add(golge(new T.Mesh(geo(T,H[k]),MZ[k]),k!=='koyu',true));
  /* yasak yerler: ağaç ve tarla bunlara girmez */
  const yas=[[ax-aw/2-3,az-ah/2-3,ax+aw/2+3,az+ah/2+3],[-5,az,5,YS+6],...L.pd.map(p=>[p[0]-1.5,p[1]-1.5,p[2]+1.5,p[3]+1.5]),...L.bina.map(([x,z,ry,n])=>{const w=(n*BOL+3)/2,d=6;return Math.abs(Math.sin(ry))>.5?[x-d,z-w,x+d,z+w]:[x-w,z-d,x+w,z+d]}),...(L.pist?[[L.pist[0]-L.pist[2]-4,L.pist[1]-L.pist[3]-4,L.pist[0]+L.pist[2]+4,L.pist[1]+L.pist[3]+4],[8,L.pist[1],aw/2+13,YB]]:[]),...[[L.yurume,10],[L.havuz,12.5],[L.sundurma,9],[L.ev,15]].filter(x=>x[0]).map(([p,g])=>[p[0]-g,p[1]-g,p[0]+g,p[1]+g]),[-440,YS-34,440,YS-28].map((v,i)=>i===1?YS-7:i===3?YS+7:v)],bos=(x,z,g=0)=>!yas.some(y=>x>y[0]-g&&x<y[2]+g&&z>y[1]-g&&z<y[3]+g);
  const r=rasgele(5381),K={jak:[],fistik:[],servi:[],kavak:[],ts2:[],simsir:[]},koy=(t,x,z,b,g=2)=>{if(bos(x,z,g))K[t].push([x,z,b,r()*6,r(),tepe(x,z)-.05])};
  tarlalar(q,o,{yas,K,koy,kis,guz,m9,yag,us,kuru});
  /* köy: tepede birkaç ev, ortasında minare (Amerika'da kırmızı ahır ve silo) */
  {const V={},vr=rasgele(907),yv=(cx,cz)=>{const n=us?4:11;for(let i=0;i<n;i++){const a=vr()*2*pi,d=Math.sqrt(vr())*(us?34:30),x=cx+Math.cos(a)*d*1.5,z=cz+Math.sin(a)*d*.8;tasi(V,ev(7+vr()*4,6+vr()*2,us?4.6+vr()*2:3.2+vr()*2.6),x,z,vr()*3,tepe(x,z)-.3)}const y=tepe(cx,cz)-.4;V.beyaz=V.beyaz||yigin();V.demir=V.demir||yigin();if(us){for(const s of [0,5.2]){cubuk(V.beyaz,cx+s,y,cz,cx+s,y+13,cz,2.2,14);const e=yigin();cubuk(V.demir,cx+s,y+13,cz,cx+s,y+13.8,cz,2.0,14)}}else{cubuk(V.beyaz,cx,y,cz,cx,y+17,cz,1.05,12);cubuk(V.beyaz,cx,y+11.5,cz,cx,y+12.3,cz,1.6,12);cubuk(V.beyaz,cx,y+17,cz,cx,y+20,cz,.72,12);cubuk(V.demir,cx,y+20,cz,cx,y+24.5,cz,.32,8);tasi(V,ev(13,12,6),cx+9,cz+2,.3,y)}for(let i=0;i<14;i++){const a=vr()*6.3,d=16+vr()*34;koy(vr()<.5?'kavak':'jak',cx+Math.cos(a)*d*1.5,cz+Math.sin(a)*d*.8,8+vr()*6)}};yv(-205,-215);yv(238,-150);if(!mobil)yv(150,-330);
   const vm={...MZ,siva:us?canli(q,std(0x8e2f24,{roughness:.9})):MZ.siva,cati:us?canli(q,std(0x5c6066,{roughness:.5,metalness:.3})):MZ.cati};for(const k in V)if(V[k].p.length){const m=new T.Mesh(geo(T,V[k]),vm[k]);m.receiveShadow=false;sc.add(m)}}
  {for(let i=0;i<4+o.duz*2;i++){const x=(i%2?1:-1)*(L.cam[0]*.95+r()*46),z=-34-r()*60;if(bos(x,z,2))q.balya(x,z,r()*3)}const m=canli(q,std(0xffffff,{map:DM.doku(q,D,'ahir-saman'),roughness:1,side:T.DoubleSide}));m.envMapIntensity=.4;sc.add(golge(new T.Mesh(geo(T,q.balyaY),m)))}
  /* ağaçlar: yolun iki yanı, binaların arkası, padok gölgesi, uzakta koruluk */
  if(o.duz>2)for(let z=YB+7;z<L.yol+4;z+=6.5)for(const s of [-1,1])K.servi.push([s*4.4,z,6.2+r()*1.6,r()*6,r()]);else for(const s of [-1,1])koy('jak',s*15,L.yol+4,7+r()*1.5,0);
  const Zb=Math.min(...L.bina.map(b=>b[1]))-9;for(let x=-34;x<36;x+=7+r()*3)koy(r()<.5?'jak':'fistik',x,Zb-r()*6,9+r()*4,1);for(const p of L.pd){koy('jak',p[0]-3.5,p[1]-3,8+r()*3,0);koy('ts2',p[2]+3,p[3]+3,4+r()*2,0);K.jak.push([kar(p[0],p[2],(p[0]+p[2])/2>0?.66+r()*.16:.18+r()*.16),kar(p[1],p[3],.36+r()*.2),6.6+r()*2.4,r()*6,r()])}
  for(let i=0;i<(mobil?46:110);i++){const a=r()*2*pi,R=L.cam[0]*1.05+20+r()*r()*230;koy(r()<.40?'jak':r()<.5?'kavak':r()<.6?'fistik':'ts2',Math.sin(a)*R,-20+Math.cos(a)*R*.85,6+r()*8,2)}
  for(const [x,z,ry,n] of L.bina)for(let i=1;i<n;i++){const u=kapiX(i,n)-BOL/2,f=DER+2.05;K.simsir.push([x+Math.cos(ry)*u+Math.sin(ry)*f,z-Math.sin(ry)*u+Math.cos(ry)*f,.78+r()*.12,r()*6,r()])}
  gobek(q,o,L,K,r);
  for(const t in K)if(K[t].length)DM.agac(q,D,t,K[t],{kis,guz,golge:1,parlak:yag?1.0:1.40});
  YAGIS.ort(q);bayrak(q,L.ada?[-aw/2+1.2,YB-1.2]:[aw/2-1,YB-1]);if(!yag&&!mobil)kuslar(q);hayvanlar(q);return q}
 /* uzaktaki tarlalar: kenarları eğri büğrü, her biri başka renk ve yönde ekili; aralarında çalı sıraları */
 function tarlalar(q,o,{yas,K,koy,kis,guz,m9,yag,us,kuru}){const {T,tex,rasgele,sc,mobil}=q,r=rasgele(4177+(o.sehirNo||0)*31),t=tex(256,256,(c,w,h)=>{c.fillStyle='#cfcfcf';c.fillRect(0,0,w,h);for(let i=0;i<8;i++){const y=i*32,g=c.createLinearGradient(0,y,0,y+32);g.addColorStop(0,'rgba(0,0,0,.34)');g.addColorStop(.3,'rgba(255,255,255,.12)');g.addColorStop(.7,'rgba(255,255,255,.20)');g.addColorStop(1,'rgba(0,0,0,.34)');c.fillStyle=g;c.fillRect(0,y,w,32)}for(let i=0;i<4200;i++){c.fillStyle=r()<.5?'rgba(0,0,0,.14)':'rgba(255,255,255,.16)';c.fillRect(r()*w,r()*h,1+r()*5,1+r()*2)}},{tekrar:[1,1]});t.anisotropy=mobil?4:16;
  const RK=m9===0?['#7a684c','#6f7d45','#8a8564','#66743f','#8d7a5a','#7c8650']:m9===1?['#6b9440','#7fa24a','#c3b83e','#83694a','#5f8a3c','#92a35a']:m9===2?['#c9b172','#b99c58','#5f7f36','#b8a23c','#8b6c4c','#a8a05c','#d2bd84']:['#8f6e4c','#a98a58','#76803f','#9c7a50','#c0a668','#6f7440'],c9=new T.Color,P=[],N=[],C=[],U=[],I=[],n=5,Z=[],kk=(i,j)=>{const k=i+','+j;if(!Z[k])Z[k]=[i*64+(r()-.5)*30,-40+j*54+(r()-.5)*26];return Z[k]};
  for(let j=-7;j<=5;j++)for(let i=-7;i<=7;i++){const A=kk(i,j),B=kk(i+1,j),Cc=kk(i+1,j+1),Dd=kk(i,j+1),mx=(A[0]+B[0]+Cc[0]+Dd[0])/4,mz=(A[1]+B[1]+Cc[1]+Dd[1])/4,x0=Math.min(A[0],Dd[0])-6,x1=Math.max(B[0],Cc[0])+6,z0=Math.min(A[1],B[1])-6,z1=Math.max(Cc[1],Dd[1])+6,s=r(),yn=r()<.5,ren=RK[r()*RK.length|0],kr=r();if(yas.some(y=>x1>y[0]&&x0<y[2]&&z1>y[1]&&z0<y[3])||Math.hypot(mx,mz)>470)continue;
   /* çalı sırası */
   for(const [p,s2] of [[A,B],[A,Dd]]){if(r()<.42)continue;const l=Math.hypot(s2[0]-p[0],s2[1]-p[1]),ad=mobil?15:7.5;for(let d=3;d<l-2;d+=ad*(.7+r()*.6)){const k=d/l;koy(r()<.72?'ts2':r()<.5?'jak':'kavak',kar(p[0],s2[0],k)+(r()-.5)*2,kar(p[1],s2[1],k)+(r()-.5)*2,3+r()*4.5,0)}}
   if(s<.22)continue;c9.set(ren);const b=P.length/3,ic=.045,al=(u,v)=>{u=ic+u*(1-2*ic);v=ic+v*(1-2*ic);return[kar(kar(A[0],B[0],u),kar(Dd[0],Cc[0],u),v),kar(kar(A[1],B[1],u),kar(Dd[1],Cc[1],u),v)]},ag=Math.atan2(B[1]-A[1],B[0]-A[0])+(yn?pi/2:0),ca=Math.cos(ag),sa=Math.sin(ag),T9=.86+kr*.28;for(let v=0;v<=n;v++)for(let u=0;u<=n;u++){const [x,z]=al(u/n,v/n);P.push(x,tepe(x,z)+.24,z);N.push(0,1,0);C.push(c9.r*T9,c9.g*T9,c9.b*T9);U.push((x*ca+z*sa)/26,(-x*sa+z*ca)/26);if(u&&v){const k=b+v*(n+1)+u;I.push(k-n-2,k-1,k,k-n-2,k,k-n-1)}}}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);g.computeVertexNormals();const m=canli(q,q.std(0xffffff,{map:t,vertexColors:true,roughness:.98}));m.envMapIntensity=.5;const M=new T.Mesh(g,m);M.receiveShadow=false;sc.add(M)}
 /* avlunun göbeği: yuvarlak çim, şimşir halkası, çiçekler; şampiyonun heykeli buraya dikilir */
 function gobek(q,o,L,K,r){const {T,put,golge,std,sc}=q,R=L.ada,hey=G.heykel&&!o.baska?G.heykel:null;if(R){const c=put(new T.CircleGeometry(R,40),canli(q,std(q.kis?0x5d6a38:0x4c7a2a,{roughness:.96})),0,.06,0);c.rotation.x=-pi/2;c.receiveShadow=true;const k=golge(put(new T.TorusGeometry(R+.06,.13,6,48),q.MZ.tas,0,.05,0));k.rotation.x=pi/2;const n=Math.round(R*7);for(let i=0;i<n;i++){const a=i/n*2*pi;K.simsir.push([Math.cos(a)*(R-.42),Math.sin(a)*(R-.42),.62+r()*.10,r()*6,r()])}}
  /* çiçekler: göbekte halka, kapı yanındaki saksılarda birer öbek; kışın yok */
  if(!q.kis){const F=[];if(R){const m=Math.round(R*(q.mobil?14:26));for(let i=0;i<m;i++){const a=i/m*2*pi+r()*.05,k=R-1.02-(i%2)*.26-r()*.06;F.push([Math.cos(a)*k,Math.sin(a)*k,.36+r()*.10,(i/m*12|0)%4,.05])}}for(const [x,z,ry,n] of L.bina)for(let i=0;i<n;i++){const u=kapiX(i,n)+.98,f=DER+.62;F.push([x+Math.cos(ry)*u+Math.sin(ry)*f,z-Math.sin(ry)*u+Math.cos(ry)*f,.50,(i*3+1)%4,.24])}cicek(q,F)}
  if(!q.kis)for(const [x,z,ry,n] of L.bina)for(let i=0;i<n;i++){const u=kapiX(i,n)+.98,f=DER+.62,s=golge(put(q.SAK||(q.SAK=new T.CylinderGeometry(.30,.22,.34,10)),q.SAKM||(q.SAKM=std(0x9b5a3c,{roughness:.9})),x+Math.cos(ry)*u+Math.sin(ry)*f,.17,z-Math.sin(ry)*u+Math.cos(ry)*f))}
  if(hey&&typeof HEYKEL!=='undefined'){const h=HEYKEL.kur(q,hey,{don:.9,lod:q.mobil?2:1});h.position.set(R?0:-L.av[2]/2+2.6,R?.05:0,R?0:L.av[3]/2-2.8);sc.add(h);q.heykel=h}
  else if(R)K.jak.push([0,0,5.2+R*.35,2.1,.5])}
 /* çiçek öbeği: iki çapraz, bir yatık levha; dört renk. F: [x,z,boy,renk,y] */
 function cicek(q,F){if(!F.length)return;const {T,tex,sc}=q,t=tex(512,128,(c,w,h)=>{const r=q.rasgele(421),R=[['#b92a2a','#dd4f43'],['#e0ae26','#f3d05c'],['#bd3b78','#e077a8'],['#efeade','#ffffff']];for(let k=0;k<4;k++){const X=k*128;c.save();c.beginPath();c.rect(X,0,128,128);c.clip();c.lineCap='round';for(let i=0;i<46;i++){const a=-pi/2+(r()-.5)*2.2,l=46+r()*54,x=X+64+(r()-.5)*40;c.strokeStyle=['#2c5420','#3b6c2c','#4a7d36'][r()*3|0];c.lineWidth=3+r()*5;c.beginPath();c.moveTo(x,128);c.quadraticCurveTo(x+Math.cos(a)*l*.3,128+Math.sin(a)*l*.7,X+64+Math.cos(a)*l*.95,128+Math.sin(a)*l);c.stroke()}for(let i=0;i<17;i++){const x=X+16+r()*96,y=12+r()*70,s=6.5+r()*5,a0=r()*6.28;for(let j=0;j<5;j++){const a=a0+j*1.2566;c.fillStyle=R[k][j%2];c.beginPath();c.ellipse(x+Math.cos(a)*s*.75,y+Math.sin(a)*s*.75,s*.74,s*.54,a,0,6.29);c.fill()}c.fillStyle=k===1?'#7a4a16':'#eebf36';c.beginPath();c.arc(x,y,s*.32,0,6.29);c.fill()}c.restore()}}),P=[],N=[],U=[],I=[];
  for(const [x,z,b,k,y] of F){const a0=x*13.7+z*7.3,u0=k*.25+.004,u1=k*.25+.246,g=b*.62;for(let j=0;j<3;j++){const c=Math.cos(a0+j*1.5708)*g,s=Math.sin(a0+j*1.5708)*g,v=P.length/3;if(j<2){P.push(x-c,y,z-s,x+c,y,z+s,x+c,y+b,z+s,x-c,y+b,z-s);U.push(u0,0,u1,0,u1,1,u0,1)}else{const e=y+b*.70;P.push(x-g,e,z+g,x+g,e,z+g,x+g,e,z-g,x-g,e,z-g);U.push(u0,.32,u1,.32,u1,1,u0,1)}for(let i=0;i<4;i++)N.push(0,1,0);I.push(v,v+1,v+2,v,v+2,v+3)}}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);const m=q.std(0xffffff,{map:t,alphaTest:.42,side:T.DoubleSide,roughness:1});m.envMapIntensity=.5;m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);')};m.customProgramCacheKey=()=>'cf-cicek';const M=new T.Mesh(g,m);M.receiveShadow=true;M.frustumCulled=false;sc.add(M)}
 /* ekürinin bayrağı: direkte dalgalanır */
 function bayrak(q,[x,z]){const {T,put,golge,std,tex}=q,h=8.2,d=golge(put(new T.CylinderGeometry(.045,.07,h,8),std(0xe8e8e4,{roughness:.35,metalness:.3}),x,h/2,z));const t=tex(384,256,(c,w,y)=>{c.fillStyle=G.silk1||'#0f4a33';c.fillRect(0,0,w,y);c.fillStyle=G.silk2||'#f2f2ee';c.beginPath();c.moveTo(0,y*.34);c.lineTo(w,y*.34);c.lineTo(w,y*.66);c.lineTo(0,y*.66);c.fill();const p=document.querySelector('.anaLogo path');if(p){const k=y*.62/697;c.save();c.translate(w*.5-300*k,y*.5+90*k);c.scale(k,k);c.translate(-227,433);c.fillStyle=G.silk1||'#0f4a33';c.fill(new Path2D(p.getAttribute('d')));c.restore()}}),m=std(0xffffff,{map:t,side:T.DoubleSide,roughness:.8}),Z=q.zam||(q.zam={value:0});m.onBeforeCompile=s=>{s.uniforms.zam9=Z;s.vertexShader='uniform float zam9;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;{float k=position.x/2.4;transformed.z+=k*(.26*sin(position.x*3.1-zam9*5.2)+.10*sin(position.x*5.7-zam9*8.3+position.y*1.5));transformed.y-=k*k*.22;transformed.x*=.96;}')};m.customProgramCacheKey=()=>'cf-bayrak';const g=new T.PlaneGeometry(2.4,1.6,16,6);g.translate(1.2,0,0);const b=golge(put(g,m,x+.05,h-1.0,z));b.rotation.y=-.5;b.frustumCulled=false}
 /* kuşlar: iki üçgen kanat, ekran kartında çırpar */
 function kuslar(q){const {T,sc}=q,n=9,P=[],B=[],r=q.rasgele(661);for(let i=0;i<n;i++)for(const s of [-1,1]){P.push(0,0,.16, 0,0,-.14, s*.62,0,-.05);for(let j=0;j<3;j++)B.push(i/n+r()*.0,j===2?1:0,r())}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aK',new T.Float32BufferAttribute(B,3));const m=new T.MeshBasicMaterial({color:0x2a2d31,side:T.DoubleSide}),Z=q.zam||(q.zam={value:0});m.onBeforeCompile=s=>{s.uniforms.zam9=Z;s.vertexShader='uniform float zam9;attribute vec3 aK;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position*1.25;{float i=aK.x*9.,t=zam9*.055+i*.035,a=t*6.283,R=46.+7.*sin(i*2.3);transformed.y+=aK.y*(.10+.44*sin(zam9*(7.5+fract(i*.37)*2.)+i*1.9));float c=cos(-a),s=sin(-a);transformed.xz=mat2(c,s,-s,c)*transformed.xz;transformed+=vec3(cos(a)*R,19.+2.2*sin(i*1.7+zam9*.3)+1.5*fract(i*.61),-26.+sin(a)*R*.8);}`)};m.customProgramCacheKey=()=>'cf-kus';const M=new T.Mesh(g,m);M.frustumCulled=false;sc.add(M)}
 /* atlar: padokta otlayanlar, kısrak ve taylar, yürüyüş makinesindeki, pistteki, avluda gezdirilen, kapıdan bakanlar */
 const cip=(q,k)=>({forma:0xffffff,forma2:0xffffff,desen:0,kask:0,ortu:['#ffffff','#111111'],buyuk:false,kapuson:null,post:false,bandaj:null,bandajArka:false,...k});
 function uzakAt(q,g,olc=1,i=-1){const l=q.mobil?2:1,a=q.S.yap({no:1,...g,...cip(q)}),k=new q.T.Group;a.ayrinti(l);a.parca[1].geometry=q.basG[l];for(const m of a.parca)q.golge(m,true,false);a.kok.scale.setScalar(a.olc*olc);k.add(a.kok);q.sc.add(k);return{a,k,olc:a.olc*olc,i}}
 function hayvanlar(q){const {o,L,mobil,rasgele,T,S,sc,golge}=q,r=rasgele(977),H=q.hayvan=[],pd=L.pd,az=mobil?4:[0,3,5,7,8,10][o.duz];let n=0;
  /* anne ve tay */
  (o.anneler||[]).slice(0,mobil?1:3).forEach((an,i)=>{const p=pd[i%pd.length],x=kar(p[0]+5,p[2]-5,.3+.4*r()),z=kar(p[1]+6,p[3]-5,.35+.3*r());H.push({t:'ot',u:uzakAt(q,an.g),x,z,y:r()*6,f:r()*20,ad:an.ad});if(an.tay)H.push({t:'tay',u:uzakAt(q,an.tay,.62),x,z,p,f:r()*20});n++});
  const At=(o.atlar||[]).slice(),al=()=>At.shift();
  /* avluda seyisin gezdirdiği at */
  if(At.length)H.push({t:'gez',i:At[0],u:uzakAt(q,atGorunum(At[0]),1,al()),f:0});
  if(q.pist&&At.length>1){const i=al(),a=S.yap({no:3,...atGorunum(i),...cip(q,{forma:G.silk1||'#0f4a33',forma2:G.silk2||'#f2f2ee'})}),k=new T.Group,l=mobil?2:1;a.ayrinti(l);for(const m of a.parca)golge(m,true,false);a.kok.scale.setScalar(a.olc);k.add(a.kok);sc.add(k);H.push({t:'pist',i,u:{a,k,olc:a.olc,i},s:20})}
  if(L.yurume&&At.length>1)H.push({t:'makine',i:At[0],u:uzakAt(q,atGorunum(At[0]),1,al()),f:0});
  /* kapıdan bakanlar: en çok dört */
  const kp=Math.min(mobil?1:4,Math.max(0,Math.floor(At.length/3)));for(let k=0;k<kp;k++){const b=L.bina[k%L.bina.length],i=al(),nb=(k*3+1+(k/L.bina.length|0)*2)%b[3],u=kapiX(nb,b[3]),f=DER-1.02;H.push({t:'kapi',i,u:uzakAt(q,atGorunum(i),1,i),x:b[0]+Math.cos(b[2])*u+Math.sin(b[2])*f,z:b[1]-Math.sin(b[2])*u+Math.cos(b[2])*f,y:b[2],f:r()*20})}
  while(At.length&&n<az){const i=al(),p=pd[(n+1)%pd.length];H.push({t:'ot',i,u:uzakAt(q,atGorunum(i),1,i),x:kar(p[0]+4,p[2]-4,.12+.76*r()),z:kar(p[1]+6,p[3]-4,.15+.7*r()),y:r()*6,f:r()*20});n++}
  /* seyis: avluda atın yanında yürür */
  if(H.some(h=>h.t==='gez')&&q.D&&q.D.H.seyis){const TD=q.D;q.sey=S.seyis({g:S.geo(TD.H.seyis.g,TD),J:TD.H.seyis.J,m:q.kisiM(G.silk1||'#0f4a33')});q.seyK=new T.Group;q.seyK.add(q.sey.kok);sc.add(q.seyK);golge(q.sey.ag);q.ip=golge(q.put(new T.CylinderGeometry(.014,.014,1,5),q.std(0x8a1f22,{roughness:.7})),true,false);q.gy=(()=>{const [,,w,h]=L.av,R=L.ada?L.ada+2.6:0;return R?Array.from({length:72},(_,i)=>{const a=i/72*2*pi;return[Math.sin(a)*R*(w>h*1.3?1.28:1.1),Math.cos(a)*R,0,0]}):ovalYol(0,.8,w/2-2.4,h/2-2.6,80)})();if(L.ada){const P=q.gy;let b=0;for(let i=0;i<P.length;i++){const c=P[(i+1)%P.length],l=Math.hypot(c[0]-P[i][0],c[1]-P[i][1]);P[i][2]=(c[0]-P[i][0])/l;P[i][3]=(c[1]-P[i][1])/l;b+=l}P.boy=b}}
  /* çevredeki insanlar */
  if(!mobil&&typeof HALK3!=='undefined')HALK3.yukle('halk-a').then(p=>{if(q.bitti||A!==q&&A)return;const [,,w,h]=L.av,Y=[[w/2-2.6,h/2-2.2,2.6],[w/2-3.5,h/2-1.5,2.0]];if(o.duz>1)Y.push([L.pd[0][2]+.75,kar(L.pd[0][1],L.pd[0][3],.62),-pi/2]);if(L.pist)Y.push([L.pist[0]-6,L.pist[1]+L.pist[3]+1.6,pi],[L.pist[0]-7,L.pist[1]+L.pist[3]+1.7,pi-.3]);if(o.duz>4)Y.push([-44.2,-34.5,.9],[-43.4,-33.6,-2.3]);const d=HALK3.diz(T,p,Y.map(([x,z,y],i)=>({t:disSoguk(haraAna())?HALK3.sogukT((i*5+2)%p.tip.length):(i*5+2)%p.tip.length,x,z,r:y,f:r()})),{std:1,lod:1,yari:true,cevre:.6,golge:1});sc.add(d.grup);q.halk=d}).catch(()=>{});
  /* kamyon: haranın kendi aracı varsa avlunun kenarında durur */
  if(!mobil&&G.nakArac&&!o.baska&&typeof NAKIL!=='undefined'&&NAKIL.kamyon)NAKIL.kamyon(q,G.nakArac).then(K=>{if(q.bitti||!K)return;const [,,w,h]=L.av;K.kok.position.set(w/2+3.4,0,h/2-1.5);K.kok.rotation.y=o.duz>3?pi/2:pi/2;q.kamyon=K}).catch(e=>console.warn('Çiftlik kamyonu',e))}
 const OT={boyun1:-1.38,boyun2:-.55,boyun3:-.45,kafa:1.30};
 function hayvanKare(q,g,dt){for(const h of q.hayvan){const {a,k,olc}=h.u;
   if(h.t==='ot'){const s=g+h.f,c=s%23,kalk=ara(13,14.6,c)*(1-ara(19.5,21.5,c)),ot=1-kalk,cg=Math.sin(s*7.2)*ot,yr=ara(6,6.6,c)*(1-ara(9,9.6,c));/* birkaç adım yürür, yeniden otlar */h.yl=(h.yl||0)+yr*.55*dt;h.x+=Math.sin(h.y)*yr*.55*dt;h.z+=Math.cos(h.y)*yr*.55*dt;const p=q.L.pd.find(p=>h.x>p[0]&&h.x<p[2]&&h.z>p[1]&&h.z<p[3]);if(!p||h.x<p[0]+3||h.x>p[2]-3||h.z<p[1]+6||h.z>p[3]-3.5)h.y+=dt*yr*1.6;a.poz({faz:.22+h.yl/1.86,w:0,yur:.40+.35*yr,t:s,guc:0,ekle:{boyun1:OT.boyun1*ot+.05*kalk,boyun2:OT.boyun2*ot,boyun3:OT.boyun3*ot,kafa:OT.kafa*ot-.06*kalk+.03*cg}});k.position.set(h.x,0,h.z);k.rotation.y=h.y}
   else if(h.t==='kapi'){const s=g+h.f,b=.34*Math.sin(s*.23)+.20*Math.sin(s*.41+1);k.position.set(h.x,0,h.z);k.rotation.y=h.y;k.visible=q.uY.value>.98;a.poz({faz:.22,w:0,yur:.33,t:s,guc:0,ekle:{boyun1:-.10+.05*Math.sin(s*.31),kafa:.10+.04*Math.sin(s*.5)},yan:{boyun1:b*.5,boyun2:b*.4,kafa:b*.5}})}
   else if(h.t==='tay'){const s=g+h.f,R=3.2,c=s%26,kos=ara(4,5.5,c)*(1-ara(14,16.5,c));h.s=(h.s||0)+kos*5.2*dt;const q9=h.s/(R*1.7),x=h.x+Math.cos(q9)*R*1.5,z=h.z+Math.sin(q9)*R,dx=-Math.sin(q9)*1.5,dz=Math.cos(q9);a.poz({faz:h.s/2.1,w:kos>.5?(kos-.5)*2:0,yur:kos>.5?1-(kos-.5)*2:Math.min(1,kos*2)*.9+.10,t:s*1.2,guc:0,ekle:{boyun1:.12*kos}});k.position.set(x,0,z);k.rotation.y=Math.atan2(dx,dz)}
   else if(h.t==='makine'){const [cx,cz]=q.L.yurume;h.f+=dt*1.30/6.1;const t=h.f;k.position.set(cx+Math.cos(t)*6.1,0,cz+Math.sin(t)*6.1);k.rotation.y=Math.atan2(-Math.sin(t),Math.cos(t));a.poz({faz:t*6.1/1.86,w:0,yur:1,t:g,guc:0});if(q.kollar)q.kollar.rotation.y=-(t-.22)}
   else if(h.t==='gez'){h.f+=dt*1.28;const P=q.gy;if(!P){k.visible=false;continue}const p=yolda(P,h.f),yn=Math.atan2(p[2],p[3]);h.yn=h.yn===undefined?yn:h.yn+Math.atan2(Math.sin(yn-h.yn),Math.cos(yn-h.yn))*Math.min(1,dt*4+.0001);k.position.set(p[0],0,p[1]);k.rotation.y=h.yn;a.poz({faz:h.f/(1.86*olc),w:0,yur:1,t:g,guc:0,ekle:{boyun1:-.04}});if(q.sey){const s=p,nx=Math.cos(h.yn),nz=-Math.sin(h.yn),f=1.30;q.seyK.position.set(s[0]+Math.sin(h.yn)*f+nx*.62,0,s[1]+Math.cos(h.yn)*f+nz*.62);q.seyK.rotation.y=h.yn;q.sey.poz({faz:h.f/1.30,t:g,sagEl:[-.33,1.17,.24],bak:-.10});q.seyK.updateMatrixWorld(true);k.updateMatrixWorld(true);q.b9.set(...a.noktaTasi('cene',q.S.H.gem.L)).applyMatrix4(a.kok.matrixWorld);q.e9.set(...q.sey.avuc.R).applyMatrix4(q.seyK.matrixWorld);q.kay9(q.ip,q.b9,q.e9)}}
   else if(h.t==='pist'){h.s+=dt*13.5;const p=yolda(q.pist,h.s);k.position.set(p[0],0,p[1]);k.rotation.y=Math.atan2(p[2],p[3]);a.poz({faz:h.s/6.1,w:1,t:g,guc:.2,hiz:1})}}
  if(q.halk)q.halk.kare(g)}
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;q.ren.setPixelRatio(Math.min(devicePixelRatio||1,q.mobil?1.5:2));q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h}return true}
 function kare(q,t){if(!boyut(q))return;const g=t/1000,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;if(q.zam)q.zam.value=g;q.uB.value.x=g;
  /* inşaat: yeni kademe yerden yükselir */
  if(q.insa!==undefined){q.insa+=dt/3.4;q.uY.value=Math.min(1,q.insa);if(q.insa>=1.05)q.insa=undefined;tozKare(q,Math.min(1,(q.insa??1)))}
  hayvanKare(q,g,dt);const [R,hy,bz]=q.L.cam,m=q.cam,as=m.aspect,m9=q.kam;m.near=.4;m.far=1500;
  if(m9){m.fov=m9[6];m.position.set(m9[0],m9[1],m9[2]);m.lookAt(m9[3],m9[4],m9[5])}
  else{let yk9=q.yk||1,eg9=q.eg,tx=0,ty=hy,tz=bz;if(q.yakin!==undefined){q.yakin+=dt;const k=1-ara(2.6,6.0,q.yakin),h=q.heykel?q.heykel.position:{x:0,y:0,z:0};yk9=kar(yk9,.155,k);eg9=kar(eg9,.17,k);tx=h.x*k;ty=kar(hy,2.0,k);tz=kar(bz,h.z,k);if(q.yakin>6)q.yakin=undefined}if(!q.elde){q.ac+=(q.v||0)*dt;q.v=(q.v||0)*Math.pow(.08,dt);q.don=Math.min(1,(q.don||0)+dt*.25);q.ac+=.012*dt*q.don}else q.don=0;const e=Math.max(.13,Math.min(1.15,eg9)),r=R*yk9*Math.max(1,1.30/as);m.fov=as<1?46:40;m.position.set(tx+Math.sin(q.ac)*Math.cos(e)*r,Math.sin(e)*r+ty,tz+Math.cos(q.ac)*Math.cos(e)*r);m.lookAt(tx,ty,tz)}
  m.updateProjectionMatrix();q.ren.render(q.sc,m);
  /* atların adları */
  if(q.uc){const W=[];for(const h of q.hayvan){if(h.i===undefined||h.t==='pist'&&0)continue;const v=q.V(...h.u.a.noktaTasi('kafa',[0,2.32,1.46])).applyMatrix4(h.u.a.kok.matrixWorld),u=v.distanceTo(m.position);v.project(m);W.push([h.i,h.u.k.visible&&v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1?[(v.x+1)/2,(1-v.y)/2,u]:null])}q.uc(W,-1)}}
 /* inşaat tozu */
 function toz(q){const {T,tex,sc}=q,r=q.rasgele(313),P=[],F=[];const nk=(x,z)=>{P.push(x,.6,z);F.push(r(),r(),r())};for(const [x,z,ry,n] of q.L.bina)for(let i=0;i<n*5;i++){const u=(r()-.5)*(n*BOL+2),f=(r()<.5?-1:1)*(DER+r()*1.5);nk(x+Math.cos(ry)*u+Math.sin(ry)*f,z-Math.sin(ry)*u+Math.cos(ry)*f)}for(const p of q.L.pd)for(let i=0;i<16;i++)nk(kar(p[0],p[2],r()),r()<.5?p[1]:p[3]);const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('aF',new T.Float32BufferAttribute(F,3));const t=tex(64,64,(c,w,h)=>{const e=c.createRadialGradient(32,32,2,32,32,31);e.addColorStop(0,'rgba(255,255,255,.75)');e.addColorStop(.5,'rgba(255,255,255,.30)');e.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=e;c.fillRect(0,0,w,h)}),m=new T.PointsMaterial({map:t,color:0xc9b795,transparent:true,depthWrite:false,size:7,sizeAttenuation:true,opacity:.0}),U={value:0};m.onBeforeCompile=s=>{s.uniforms.tz9=U;s.vertexShader='uniform float tz9;attribute vec3 aF;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.y+=tz9*(2.+4.*aF.x);transformed.xz+=(aF.yz-.5)*5.*tz9;')};const M=new T.Points(g,m);M.frustumCulled=false;M.renderOrder=5;sc.add(M);q.toz9={M,m,U}}
 function tozKare(q,k){if(!q.toz9)return;q.toz9.U.value=k;q.toz9.m.opacity=.55*ara(0,.12,k)*(1-ara(.45,1,k));q.toz9.M.visible=k<1}
 function tut(q){const c=q.cv;c.style.touchAction='pan-y';c.style.cursor='grab';let x=0,y=0,t=0;c.addEventListener('pointerdown',e=>{q.elde=true;q.v=0;x=e.clientX;y=e.clientY;t=e.timeStamp;c.style.cursor='grabbing';try{c.setPointerCapture(e.pointerId)}catch(_){}});c.addEventListener('pointermove',e=>{if(!q.elde)return;const d=-(e.clientX-x)/Math.max(240,q.kap.clientWidth)*2.6,s=Math.max(4,e.timeStamp-t)/1000;q.ac+=d;q.v=q.v*.6+d/s*.4;if(e.pointerType!=='touch')q.eg=Math.max(.13,Math.min(1.15,q.eg+(e.clientY-y)/Math.max(240,q.kap.clientHeight)*1.3));x=e.clientX;y=e.clientY;t=e.timeStamp});const b=e=>{if(!q.elde)return;q.elde=false;c.style.cursor='grab';if(e.timeStamp-t>90)q.v=0;q.v=Math.max(-3,Math.min(3,q.v))};c.addEventListener('pointerup',b);c.addEventListener('pointercancel',b)}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(!q.cv.isConnected||q.kap.offsetParent===null){q.yok=q.yok||t;if(t-q.yok>2500)kapat();return}q.yok=0;if(document.hidden)return;const y=q.kap.getBoundingClientRect();if(y.bottom<0||y.top>innerHeight)return;if(q.mobil&&t-q.son<30)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Çiftlik',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* kariyerden sahne bilgisi */
 function bilgi(){const us=amrMi(),L=G.owned.filter(i=>!(G.inj[i]>0)&&!(typeof dunUzakta==='function'&&dunUzakta(i))).slice(0,18),st=(G.studs||[]).filter(s=>KAN.disi(s)).slice(0,3),ty=(G.tay||[]);return{duz:Math.max(1,Math.min(5,G.barn||1)),us,sehirNo:us?0:haraAna(),atlar:L,anneler:st.length||ty.length?[...st.map(s=>({ad:HORSES[s.h][0],g:atGorunum(s.h),tay:(t=>t?gorAd('TAY '+t.b+t.y,t.irk):null)(ty.find(t=>t.an===HORSES[s.h][0]))})),...ty.filter(t=>!t.an).slice(0,2).map(t=>({g:gorAd('ANNE '+t.b+t.y,t.irk),tay:gorAd('TAY '+t.b+t.y,t.irk)}))]:[]}}
 async function ac(kap,o,uc){if(A)kapat();const no=++istek,kis=mevsimOf(G.day)===0,mob=getGrade()<2,yag=weatherOf(G.day)>0,F=[yag?gokYag9(o.sehirNo):kis?'gokb9':'gok9',DM.DAG[o.sehirNo||0][0],'cim9','cimn9','kum9','ahir-zemin','ahir-zemin-n','ahir-sedir','ahir-sedir-n','ahir-saman',...DM.agacDosya(AGAC,kis,mob)],pp=DM.topla(F).catch(e=>(console.warn('Çiftlik dosyası',e),null)),ku=await HALKA.bekle(kap,()=>no===istek),D=await pp;if(!ku||!D||no!==istek||!kap.isConnected)return false;let q;try{q=kur(kap,ku,D,o)}catch(e){console.warn('Çiftlik',e);return false}
  q.uc=uc||null;q.ac=o.ac??.62;q.eg=o.eg??.30;q.yk=1;A=q;if(o.insa){q.insa=0;q.uY.value=0;toz(q)}if(o.yakin&&q.heykel){q.yakin=0;q.ac=.9}kap.prepend(q.cv);tut(q);boyut(q);q.ren.compile(q.sc,q.cam);dongu(q);return true}
 function kapat(){istek++;const q=A;A=null;if(!q)return;q.bitti=1;try{for(const h of q.hayvan)h.u.a.at();if(q.halk)q.halk.at();if(q.heykel)q.heykel.userData.at()}catch(e){}HALKA.bosalt(q)}
 /* öteki açık hava sahnelerinin çevresi: tepeler, tarlalar, çalı sıraları, köy ve beyaz çitli padoklar. o: {yas, sehir, gun, us, kap, kuru, parlak, cit:[[x0,z0,x1,z1]], at} */
 function uzak(q0,D,o={}){
  if(getGrade()<1)return null;const T=q0.T,gn=o.gun||G.day,yag=weatherOf(gn)>0,m9=mevsimOf(gn),kis=m9===0,guz=m9===3,us=!!o.us,kap=o.kap||new T.Group;if(!o.kap)q0.sc.add(kap);
  const q={...q0,o:{},sc:kap,uB:{value:new T.Vector2(0,0)},uY:{value:1},kis,yag},{std,golge,mobil,rasgele}=q,kuru=o.kuru??(kis?.55:guz?.42:m9===2?.30:.12),yas=o.yas||[[-62,-58,62,62]],bos=(x,z,g=0)=>!yas.some(y=>x>y[0]-g&&x<y[2]+g&&z>y[1]-g&&z<y[3]+g);
  if(q0.sc.fog){q0.sc.fog.near=Math.max(q0.sc.fog.near,yag?45:80);q0.sc.fog.far=Math.max(q0.sc.fog.far,yag?330:600)}
  /* arazi: yakındaki çimin 25 cm altından başlar, uzakta tepeye çıkar */
  {const cm=DM.cim(q,D,{w:10,h:10,z:-60,y:-.27,kuru,nk:1.1,parlak:o.parlak??(yag?1.1:1.45)}),n=mobil?56:96,g=new T.PlaneGeometry(1000,1000,n,n),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,tepe(p.getX(i),-60-p.getY(i)));g.computeVertexNormals();/* sahnenin kendi zemininin altı boş kalır (havuz çukuru görünsün) */{const x=g.index.array,y=[],ic=v=>Math.abs(p.getX(v))<62&&Math.abs(-60-p.getY(v)+4)<62;for(let i=0;i<x.length;i+=3)if(!(ic(x[i])&&ic(x[i+1])&&ic(x[i+2])))y.push(x[i],x[i+1],x[i+2]);g.setIndex(y)}cm.geometry.dispose();cm.geometry=g;cm.receiveShadow=false;kap.add(cm)}
  const r=rasgele(o.tohum||5381),K={jak:[],fistik:[],servi:[],kavak:[],ts2:[]},koy=(t,x,z,b,g=2)=>{if(bos(x,z,g))K[t].push([x,z,b,r()*6,r(),tepe(x,z)-.05])};
  tarlalar(q,{sehirNo:o.sehir},{yas,K,koy,kis,guz,m9,yag,us,kuru});
  /* köy evleri, minare; Amerika'da kırmızı ahır ve silo */
  const V={},vr=rasgele(907),V9=(cx,cz)=>{const n=us?4:10;for(let i=0;i<n;i++){const a=vr()*2*pi,d=Math.sqrt(vr())*32,x=cx+Math.cos(a)*d*1.5,z=cz+Math.sin(a)*d*.8;tasi(V,ev(7+vr()*4,6+vr()*2,us?4.6+vr()*2:3.2+vr()*2.6),x,z,vr()*3,tepe(x,z)-.3)}const y=tepe(cx,cz)-.4;V.beyaz=V.beyaz||yigin();V.demir=V.demir||yigin();if(us)for(const s of [0,5.2]){cubuk(V.beyaz,cx+s,y,cz,cx+s,y+13,cz,2.2,14);cubuk(V.demir,cx+s,y+13,cz,cx+s,y+13.8,cz,2.0,14)}else{cubuk(V.beyaz,cx,y,cz,cx,y+17,cz,1.05,12);cubuk(V.beyaz,cx,y+11.5,cz,cx,y+12.3,cz,1.6,12);cubuk(V.beyaz,cx,y+17,cz,cx,y+20,cz,.72,12);cubuk(V.demir,cx,y+20,cz,cx,y+24.5,cz,.32,8)}for(let i=0;i<14;i++){const a=vr()*6.3,d=16+vr()*34;koy(vr()<.5?'kavak':'jak',cx+Math.cos(a)*d*1.5,cz+Math.sin(a)*d*.8,8+vr()*6)}};
  for(const [x,z] of o.koy||[[-150,-205],[196,-176]])V9(x,z);
  /* beyaz çitli padoklar ve gölgelikleri */
  const y9=yigin();for(const p of o.cit||[]){dikdortgen(y9,p);tasi(V,barinak(),kar(p[0],p[2],.72),p[1]+4,0,0);koy('jak',kar(p[0],p[2],.28),kar(p[1],p[3],.35),7+r()*2,-99);K.jak.push([kar(p[0],p[2],.28),kar(p[1],p[3],.35),7+r()*2.5,r()*6,r(),-.05])}
  if(y9.p.length){const m=std(0xf1f1ec,{roughness:.6});m.envMapIntensity=.6;kap.add(golge(new T.Mesh(geo(T,y9),m),false,false))}
  const RN={siva:us?0x8e2f24:0xeee6d6,cati:us?0x5c6066:0x9c5236,koyu:0x20242a,beyaz:0xf0efea,demir:0x4a5056,ahsap:0x7d6047,tas:0xb4aca0,kapi:0x3f5a46,cam:0x1a2a36};for(const k in V)if(V[k].p.length){const m=std(RN[k]??0xcccccc,{roughness:.9,side:k==='cati'?T.DoubleSide:T.FrontSide});m.envMapIntensity=.55;const M=new T.Mesh(geo(T,V[k]),m);kap.add(M)}
  /* koruluklar */
  for(let i=0;i<(mobil?40:100);i++){const a=r()*2*pi,R=66+r()*r()*230;koy(r()<.40?'jak':r()<.5?'kavak':r()<.6?'fistik':'ts2',Math.sin(a)*R,-20+Math.cos(a)*R*.9,6+r()*8,2)}
  for(const t in K)if(K[t].length&&D[(DM.agacDosya([t],kis,mobil)||[])[0]])DM.agac(q,D,t,K[t],{kis,guz,parlak:yag?1.0:1.45,kap});
  /* uzakta otlayan atlar */
  if(o.at&&!mobil)for(const [x,z,yo] of o.at){try{const u=uzakAt(q,gorAd('UZAK '+x+z,'İ'));u.k.position.set(x,0,z);u.k.rotation.y=yo;u.a.poz({faz:.22,w:0,yur:.2,t:x*3.1,guc:0,ter:0,hiz:0,ekle:(Math.round(Math.abs(x))%3)?{boyun1:OT.boyun1,boyun2:OT.boyun2,boyun3:OT.boyun3,kafa:OT.kafa}:{boyun1:.05,boyun2:0,boyun3:0,kafa:-.06}});(q0.uzakAt9??=[]).push(u.a)}catch(e){console.warn('uzak at',e)}}
  return kap}
 return{uzak,ac,kapat,bilgi,sahne:()=>A,acik:()=>!!A,yak(k){if(A)A.yk=Math.max(.5,Math.min(1.3,A.yk*k))},kare:t=>A&&kare(A,t)}})();
/* ===== ANA MENÜNÜN SABAHI (31.12.2026): son kariyerin haranın avlusunda gün doğumu =====
   En iyi atın avluda, seyis yanında; öteki atların kapılardan bakar, sen birinin alnını seversin. Haranın adı tabelada, kamyonun ve heykelin varsa yerinde.
   Avlu nakliye sahnesininkidir (nakil.js); oyun açılmadan, yalnız kayıttan kurulur: G'ye dokunmaz. Açılana kadar ve zayıf cihazda fotoğraf kalır. ===== */
const SABAH=(()=>{
 let A=null,istek=0;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,DM=DISMEKAN,KAPI=[8.8,5.1,1.4,-2.3,-6.0],KZ=-8.3;
 /* kaydın ayı: menüde G boştur, takvim kayıttan okunur (tam yıl 1 Ocak'ta, eski 84 günlük takvim 1 Nisan'da başlar) */
 const ayG=g=>new Date(g.year||2026,g.sLen===365?0:3,g.day||1).getMonth();
 /* son dört günde haraya kar yağdıysa avlu beyazdır (G boşken karli() çalışmaz, aynı kural kayıttan okunur) */
 const karG=(g,s)=>{if(!g.day||KARSIZ9.includes(s))return 0;const ay=ayG(g);if(ay!==11&&ay>1)return 0;if(g.ulke==='US')return 0;for(let k=0;k<5&&g.day-k>0;k++){const d=g.day-k;if((d*37+11)%10>5&&(d*7+3)%5<3)return[1,.92,.80,.66,.52][k]}return 0};
 /* kayıttan sahne bilgisi: {at:[[ad,ırk],...], g} */
 function bilgi(m,g){let L=Array.isArray(m&&m.at)?m.at.slice():[];if(!L.length&&g&&Array.isArray(g.owned)&&g.ulke!=='US')L=g.owned.filter(i=>HORSES[i]).sort((a,b)=>(HORSES[b][3]||0)-(HORSES[a][3]||0)).slice(0,6).map(i=>[HORSES[i][0],HORSES[i][1]]);if(!L.length)L=[[(m&&m.stable||'AT')+' 1','İ'],[(m&&m.stable||'AT')+' 2','İ']];return{at:L.slice(0,6),g:g||{},stable:m&&m.stable||''}}
 function kur(kap,ku,P,o){
  const B=HALKA.temel(kap,ku),{T,sc,ren,S,D:TD,golge,put,std,tex}=B;B.yular();const g0=o.g,ay=ayG(g0),kis=ay===11||ay<2,guz=ay>=8&&ay<11,H={yag:false,kis,guz,fener:1},q={...B,o,H,at:null,L:[]};ren.toneMappingExposure=1.16;KAR.v=karG(g0,o.sehirNo|0);
  NAKIL.ins.renkler(q,{arac:g0.nakArac||0,g:g0,stable:o.stable});
  /* gün doğumu: ışık sağdan, avlu boyunca alçaktan gelir */
  const yon=1.86,el=.185;q.dome=DM.gok(q,P.D,'goka9',yon,{zemin:0x6d5a45,zeminGuc:.85,gokGuc:1.0,gunes:26,ufuk:0x8a7350,net:3.0});DM.dag(q,P.D,o.sehirNo||0,0xe0b893,.34);sc.fog=new T.Fog(0xe6bf97,16,150);
  const ana=q.ana=new T.DirectionalLight(0xffc083,4.6);ana.position.set(Math.sin(yon)*Math.cos(el)*30,Math.sin(el)*30,Math.cos(yon)*Math.cos(el)*30);ana.target.position.set(1.5,0,-2);ana.position.add(ana.target.position);ana.castShadow=true;ana.shadow.mapSize.set(3072,2048);Object.assign(ana.shadow.camera,{left:-13,right:13,top:8,bottom:-7,near:1,far:62});ana.shadow.bias=-.0007;ana.shadow.normalBias=.024;ana.shadow.radius=4;sc.add(ana,ana.target);sc.add(new T.HemisphereLight(0xcdd6ee,0x7a6250,1.0));{const f=new T.DirectionalLight(0xdfe6f6,.55);f.position.set(-6,7,12);sc.add(f)}
  q.avlu=NAKIL.ins.avluKur(q,P.D,H,o);YAGIS.ort(q);
  /* duvar fenerleri yanıyor: duvarda sıcak ışık havuzu */
  for(const x of [KAPI[0]-1.26,KAPI[2]-1.26,KAPI[4]-1.26]){const p=new T.PointLight(0xffa04a,3.8,5.5,1.9);p.position.set(x,2.10,KZ+.75);sc.add(p);const s=new T.Sprite(q.isM||(q.isM=new T.SpriteMaterial({map:tex(128,128,(c,w,h)=>{const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,214,150,.95)');g.addColorStop(.18,'rgba(255,190,110,.42)');g.addColorStop(1,'rgba(255,160,70,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.62})));s.position.set(x,2.13,KZ+.34);s.scale.setScalar(1.5);sc.add(s)}
  /* güneşin çevresinde yumuşak parıltı */
  {const d=new T.Vector3(Math.sin(yon)*Math.cos(el),Math.sin(el),Math.cos(yon)*Math.cos(el)),s=new T.Sprite(new T.SpriteMaterial({map:tex(256,256,(c,w,h)=>{const g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,244,214,1)');g.addColorStop(.06,'rgba(255,228,176,.80)');g.addColorStop(.22,'rgba(255,196,124,.30)');g.addColorStop(1,'rgba(255,150,80,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}),transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,opacity:.80}));s.position.copy(d).multiplyScalar(360);s.scale.setScalar(300);s.renderOrder=-7;sc.add(s);q.gun=d}
  sis(q);
  /* atlar */
  const at0=o.at[0],a0=q.atYap(-1,gorAd(at0[0],at0[1]));q.ana9=a0;a0.k.visible=true;a0.k.position.set(3.0,0,-.5);a0.k.rotation.y=pi/2;/* karlı sabahta ekürinin renginde çul */if(KAR.v)try{NAKIL.ins.culKur(q,a0.a)}catch(x){console.warn('Çul',x)}const dip=NAKIL.ins.dip(B,3.0,1.5,.92,.45);dip.position.set(3.1,.013,-.5);sc.add(dip);
  o.at.slice(1,5).forEach((h,i)=>{const x=[KAPI[2],KAPI[0],KAPI[1],KAPI[3]][i],a=q.atYap(-1,gorAd(h[0],h[1]));a.a.ayrinti(1);a.a.parca[1].geometry=q.basG[1];a.k.visible=true;a.k.position.set(x+.02,0,KZ-1.34);a.k.rotation.y=0;q.L.push({a,x,f:i*3.7+1.1})});
  /* seyis: atın başında, yuları tutar */
  q.sey=S.seyis({g:S.geo(TD.H.seyis.g,TD),J:TD.H.seyis.J,m:B.kisiM(q.L9.a,ay),ay});q.seyK=new T.Group;q.seyK.add(q.sey.kok);q.seyK.position.set(4.82,0,.05);q.seyK.rotation.y=-.95;sc.add(q.seyK);golge(q.sey.ag);{const d=NAKIL.ins.dip(B,.95,.8,.62,.9);d.position.y=.013;q.seyK.add(d)}q.ip=golge(put(new T.CylinderGeometry(.0085,.0085,1,6),std(0x8a1f22,{roughness:.7})),true,false);
  if(NEFES&&ay!==5&&ay!==6&&ay!==7)q.nf=NEFES.kur(T,sc,110,{renk:0xffe9cf,guc:.52});
  if(g0.heykel&&typeof HEYKEL!=='undefined'){const h=HEYKEL.kur(q,g0.heykel,{don:-.9,lod:1});h.position.set(10.6,0,-3.4);sc.add(h);q.heykel=h}
  return q}
 /* yerden kalkan sabah sisi: çimin üstünde ağır ağır akan tabakalar */
 function sis(q){const {T,sc}=q,U=q.sisU={value:0},m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{zm:U,renk:{value:new T.Color(0xffd9ad)}},vertexShader:'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform float zm;uniform vec3 renk;varying vec2 vU;varying vec3 vW;\n'+DM.GUR+'void main(){vec2 p=vec2(vW.x*.11+vW.z*.31+zm*.035,vW.y*.42);float n=gur10(p)*.6+gur10(p*2.3+vec2(zm*.02,3.))*.4,a=smoothstep(.22,.78,n)*smoothstep(1.,.12,vU.y+(n-.5)*.35)*smoothstep(0.,.10,vU.x)*smoothstep(1.,.90,vU.x);gl_FragColor=vec4(renk,a*.34);\n#include <colorspace_fragment>\n}'});for(const [x,z,w,h] of [[30,-13,44,2.4],[34,-20,60,3.4],[30,-29,90,4.6],[24,-42,130,6.5],[10,-60,190,8]]){const p=new T.Mesh(new T.PlaneGeometry(w,h),m);p.position.set(x,h/2-.05,z);p.renderOrder=4;sc.add(p)}}
 async function sahip(q){const g=kimGor(q.o.g.kim||{});try{await KISI.hazirla(g)}catch(e){return}if(A!==q||!q.L.length)return;const y=KISI.kur(q.T,g,{ekuri:[q.o.g.silk1||'#0f4a33',q.o.g.silk2||'#f2f2ee']}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.add(y.kok);const d=NAKIL.ins.dip(q,.95,.8,.7,.9);K.position.set(q.L[0].x-.47,-y.taban*y.olc,KZ+.93);d.position.y=.013+y.taban*y.olc;K.add(d);K.rotation.y=pi-.75;q.sc.add(K);q.kisi={y,K}}
 function boyut(q){const w=innerWidth,h=innerHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;q.ren.setPixelRatio(Math.min(devicePixelRatio||1,1.6));q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h}return true}
 function kare(q,t){if(!boyut(q))return;const g=t/1000,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;q.sisU.value=g;const a=q.ana9.a,S1=Math.sin;
  /* ana at: ağırlığını değiştirir, çevreye bakar, ara sıra başını silkeler */
  {const c=g%31,sl=ara(19,19.5,c)*(1-ara(20.7,21.4,c)),sv=sl*S1(g*17)*.9,bk=.5*S1(g*.21)+.5*S1(g*.13+1.7),in1=.5+.5*S1(g*.17+.6);a.poz({faz:.22,w:0,yur:.33,t:g,guc:0,ter:0,hiz:0,ekle:{boyun1:-.06+.08*in1,boyun2:.03*S1(g*.3),kafa:.06-.10*in1+.03*sl,kulakL:.22*S1(g*.9)*(1-sl),kulakR:.20*S1(g*.73+1)*(1-sl),kuyruk2:0},yan:{boyun1:.10*bk+.06*sv,boyun2:.10*bk+.08*sv,kafa:.20*bk+.16*sv,kuyruk2:.18*S1(g*1.3)*ara(.2,.8,S1(g*.37))}});q.ana9.k.updateMatrixWorld(true)}
  for(const h of q.L){const s=g+h.f,sec=q.kisi&&h===q.L[0],b=sec?-.34+.06*S1(s*.4):.40*S1(s*.19)+.22*S1(s*.37+2);h.a.a.poz({faz:.22,w:0,yur:.33,t:s,guc:0,ekle:{boyun1:(sec?.20:-.06)+.06*S1(s*.27),boyun2:sec?.10:0,kafa:(sec?-.14:.10)+.05*S1(s*.43),kulakL:.2*S1(s*.8),kulakR:.2*S1(s*.66+2)},yan:{boyun1:b*.45,boyun2:b*.40,kafa:b*.55}});h.a.k.updateMatrixWorld(true)}
  /* seyis */
  {const y=q.sey;y.dur({t:g,o:2.2,gov:[.04,.01],bas:[.12+.18*S1(g*.23),.02],R:{h:[-.16,1.27,.40],y:[-.7,-1,-.3],av:[.4,-.6,.1]},L:{tut:.28,h:[.29,.86,.05+.012*S1(g*.4)],y:[.5,-.4,-1],av:[-.95,-.1,.15]}});q.seyK.updateMatrixWorld(true);q.b9.set(...a.noktaTasi('cene',q.S.H.gem.L)).applyMatrix4(a.kok.matrixWorld);q.e9.set(...y.avuc.R).applyMatrix4(q.seyK.matrixWorld);q.kay9(q.ip,q.b9,q.e9)}
  /* sen: kapıdan bakan atının alnını seversin */
  if(q.kisi){const {y,K}=q.kisi,h=q.L[0].a,u=.05*S1(g*2.1),v=q.V(...h.a.noktaTasi('kafa',[.0,1.93-u,1.62+u*.8])).applyMatrix4(h.a.kok.matrixWorld);K.updateMatrixWorld(true);K.worldToLocal(v);const e=[v.x,v.y-(-y.taban),v.z];y.I.dur({t:g,o:.6,gov:[.05*S1(g*.3),.02],bas:[-.15,.06],L:{h:[e[0]*1,e[1],e[2]-.03],y:[.8,-.8,-.2],av:[-.2,-.5,.8]},R:{h:[-.27,.92,.06],y:[-1,-.5,-.6],av:[.5,-.2,0]}});y.canli.gul.value=.7;const c=(g*.27)%1;y.canli.kap.value=c<.045?S1(c/.045*pi):0}
  if(q.nf){/* öndeki atın burnunun önünde seyis durur: buğusu onun gömleğinde leke gibi kalıyordu, yalnız kapıdaki atlar solur */q.L.forEach((h,i)=>q.nf.at(h.a.a,i+1,g,.26));q.nf.kare(g)}
  /* kamera: çok ağır bir kayış; dar ekranda ata yaklaşır */
  const m=q.cam,as=m.aspect,dar=as<1.25,m9=q.kam||(dar?[1.9,1.55,8.6,2.6,1.75,-1,44]:[-.2,1.58,8.5,3.72,1.62,-2.2,33]);m.fov=m9[6];m.near=.2;m.far=900;m.position.set(m9[0]+.42*S1(g*.045),m9[1]+.05*S1(g*.07),m9[2]+.16*S1(g*.05+1));m.lookAt(m9[3]+.10*S1(g*.045),m9[4],m9[5]);m.updateProjectionMatrix();q.ren.render(q.sc,m)}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden)return;if(document.body.classList.contains('inGame')){kapat();return}/* menünün kendisi görünmüyorsa yavaşla */if(!document.body.classList.contains('anaAcik')&&t-q.son<120)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Sabah',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* kap: #anaSahne; m: kayıt satırı, g: kaydın kendisi */
 async function ac(kap,m,g){
  if(A||!m||!g||g.view3d===false||getGrade()<2||matchMedia('(prefers-reduced-motion:reduce)').matches)return false;const no=++istek,o={...bilgi(m,g),sehirNo:g.ulke==='US'?0:((g.haralar&&g.haralar[0]&&g.haralar[0].s)|0)},ay=ayG(g),kis=ay===11||ay<2;
  const F=['ahir-zemin','ahir-zemin-n','ahir-sedir','ahir-sedir-n','cim9','cimn9','goka9',(DM.DAG[o.sehirNo]||DM.DAG[0])[0],...DM.agacDosya(['jak','fistik','servi','kavak','ts2','simsir'],kis,false)],pp=DM.topla(F).then(D=>({D})).catch(e=>(console.warn('Sabah dosyası',e),null)),ku=await HALKA.bekle(kap,()=>no===istek&&!document.body.classList.contains('inGame'),{seyis:1,ay}),P=await pp;if(!ku||!P||no!==istek||document.body.classList.contains('inGame'))return false;
  let q;try{q=kur(kap,ku,P,o)}catch(e){console.warn('Sabah',e);return false}A=q;q.cv.className='anaUc';kap.insertBefore(q.cv,kap.querySelector('#anaKar'));boyut(q);q.ren.compile(q.sc,q.cam);dongu(q);sahip(q);if(g.nakArac)NAKIL.kamyon(q,g.nakArac).then(K=>{if(A!==q||!K)return;K.kok.position.set(-8.6,0,-3.9)}).catch(()=>{});requestAnimationFrame(()=>requestAnimationFrame(()=>{if(A===q){q.cv.classList.add('gor');kap.classList.add('uc')}}));return true}
 function kapat(){istek++;const q=A;A=null;if(!q)return;q.bitti=1;const k=document.getElementById('anaSahne');if(k)k.classList.remove('uc');try{q.ana9.a.at();for(const h of q.L)h.a.a.at();if(q.kisi)q.kisi.y.at();if(q.heykel)q.heykel.userData.at()}catch(e){}HALKA.bosalt(q)}
 return{ac,kapat,bilgi,acik:()=>!!A,sahne:()=>A,kare:t=>A&&kare(A,t)}})();
window.SABAH=SABAH;
const TAYEV=(()=>{
 let A=null,istek=0;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,kar3=(a,b,t)=>[kar(a[0],b[0],t),kar(a[1],b[1],t),kar(a[2],b[2],t)],DM=DISMEKAN,{yigin,kutu,cubuk,geo}=AHIR.ins,AGAC=['jak','fistik','kavak','ts2','servi','simsir'];
 function ortak(kap,ku,o){const B=HALKA.temel(kap,ku),q={...B,o,k0:null};B.yular();
  /* anne: yularlı, eyersiz */
  const an=q.anne=B.atYap(0,o.anne);an.k.visible=true;an.k.rotation.y=0;an.a.kok.rotation.y=-pi/2;if(o.tip!=='dogum')q.taban(an.k,2.7,1.25,.58);
  const TM=q.TM=TAYM.kur(B.T,window.racingStock.safkan,{kalite:B.gr,gece:false,yagmur:false,gov:B.govG});q.tay=o.taylar.map((g,i)=>{const a=TM.yap(g),k=new B.T.Group;for(const m of a.parca)B.golge(m);a.kok.rotation.y=-pi/2;k.add(a.kok);B.sc.add(k);if(o.tip!=='dogum')q.taban(k,1.5,.8,.52);return{a,k,r:B.rasgele(977+i*131)}});return q}
 /* --- çayır --- */
 function cayir(kap,ku,D,o){
  const q=ortak(kap,ku,o),{T,sc,ren,mobil,golge,put,std,rasgele}=q,yag=weatherOf(G.day)>0,m9=mevsimOf(G.day),kis=m9===0,guz=m9===3;ren.toneMappingExposure=yag?1.35:1.03;YAGIS.sar(o.sehir);YAGIS.kur(q,{sehir:o.sehir,kutu:[20,9,18]});
  const yon=.50,el=.62;DM.gok(q,D,o.gok,yon,{zemin:yag?0x55604a:0x7f8f55,zeminGuc:yag?.7:.9,gokGuc:yag?1.5:1.2,gunes:yag?0:42,ufuk:yag?0x5d6660:0x6b7a50});sc.fog=new T.Fog(yag?0xa9b3b2:0xc6d6dc,34,260);DM.dag(q,D,o.sehir,yag?0xa9b0b6:0xc3d2df,yag?.25:0,yag?.8:1);
  const ana=new T.DirectionalLight(yag?0xe9eef5:0xfff0d6,yag?1.15:3.2);ana.position.set(Math.sin(yon)*Math.cos(el)*22,Math.sin(el)*22,Math.cos(yon)*Math.cos(el)*22);ana.target.position.set(0,.4,0);ana.castShadow=true;ana.shadow.mapSize.set(mobil?1024:2048,mobil?1024:2048);Object.assign(ana.shadow.camera,{left:-8.5,right:8.5,top:6.2,bottom:-6.2,near:2,far:46});ana.shadow.bias=-.0005;ana.shadow.normalBias=.02;ana.shadow.radius=yag?8:3.2;sc.add(ana,ana.target);sc.add(new T.HemisphereLight(yag?0xdfe5ec:0xcfe0f2,0x5f6a3e,yag?.75:.5));
  DM.cim(q,D,{w:260,h:220,z:-40,y:0,kuru:kis?.55:guz?.4:.10,nk:.55,parlak:yag?1.15:1.60});CIFTLIK.uzak(q,D,{sehir:o.sehir,us:amrMi(),kuru:kis?.55:guz?.4:.10,parlak:yag?1.15:1.60,yas:[[-46,-48,46,46]],cit:[[-52,-88,-6,-54],[6,-92,58,-54]],at:[[-30,-68,.8],[-18,-74,2.0],[28,-70,-1.1]]});
  /* beyaz çit: önde değil, arkada ve yanlarda */
  {const y=yigin(),ray=(x1,z1,x2,z2)=>{const l=Math.hypot(x2-x1,z2-z1),n=Math.max(1,Math.round(l/2.5)),r=-Math.atan2(z2-z1,x2-x1);for(let i=0;i<=n;i++){const x=x1+(x2-x1)*i/n,z=z1+(z2-z1)*i/n;kutu(y,x,.68,z,.13,1.36,.13,{ry:r,k:1});kutu(y,x,1.385,z,.17,.05,.17,{ry:r,k:1})}for(const h of [.42,.82,1.22])kutu(y,(x1+x2)/2,h,(z1+z2)/2,l,.145,.045,{ry:r,k:1})};ray(-15,-9.5,15,-9.5);ray(-15,-9.5,-15,10);ray(15,-9.5,15,10);golge(put(geo(T,y),std(0xf4f3ee,{roughness:.62})))}
  /* uzakta tahta sundurma */
  {const y=yigin(),t=yigin();for(const x of [7.4,11.6])for(const z of [-8.6,-5.6])kutu(y,x,1.25,z,.15,2.5,.15,{k:1.3});kutu(y,9.5,1.2,-8.62,4.3,2.3,.05,{k:1.3});for(const x of [7.4,11.6])kutu(y,x,1.2,-7.1,.05,2.3,3.0,{k:1.3});kutu(t,9.5,2.72,-6.95,5.1,.09,4.1,{k:1.6,rz:0});const sd=DM.doku(q,D,'ahir-sedir');golge(put(geo(T,y),std(0x9c9184,{map:sd,normalMap:DM.doku(q,D,'ahir-sedir-n',1),roughness:.85})));golge(put(geo(T,t),std(0x5b6a62,{roughness:.7})));{const s=yigin();kutu(s,9.5,.32,-7.7,1.7,.62,.85,{k:1});golge(put(geo(T,s),std(0xc9a75c,{map:DM.doku(q,D,'ahir-saman'),roughness:1})))}}
  /* ağaçlar, çiçekler ve uzun ot öbekleri */
  const r=rasgele(53),ag=(t,L,o9={})=>DM.agac(q,D,t,L,{kis,guz,parlak:yag?1.0:1.45,...o9});ag('jak',[[-19,-17,10,1,.4],[-8,-19,11.5,2,.6],[20,-18,10,4,.5],[-31,-26,12,5,.5],[34,-27,11,6,.6]]);ag('fistik',[[3,-24,10.5,2,.4],[-24,-31,10,4,.6]]);ag('kavak',Array.from({length:9},(_,i)=>[-48+i*12+r()*3,-46-r()*5,13+r()*4,r()*6,r()]));ag('ts2',[[-12.5,-12,3.2,1,.4],[13.8,-12.2,3.0,3,.6]]);
  q.ruz=DM.otlar(q,{n:mobil?1100:3600,tohum:33,dip:.55,parlak:yag?1.2:1.75,kuru:kis?.6:guz?.42:.04,yer:(i,r)=>{const u=r(),z=8.6-u*u*17,x=(r()-.5)*(9+(8.6-z)*1.25);if(Math.hypot(x*.9,z*1.6)<1.6)return null;return[x,z,(.07+r()*r()*.15)*(kis?.6:1)]}});
  /* kameranın önündeki sık kısa çim: düz resim yerine tek tek yapraklar */
  DM.otlar(q,{n:mobil?2600:15000,Y:mobil?3:5,Z:q.ruz,dip:1,tohum:91,parlak:yag?1.15:1.62,kuru:kis?.5:guz?.34:.05,yer:(i,r)=>{const u=r(),z=8.9-Math.pow(u,1.55)*13,x=(r()-.5)*(6.5+(8.9-z)*1.35);return[x,z,(.050+r()*.050)*(kis?.7:1)]}});
  YAGIS.ort(q);return q}
 /* tayın padokta dolaşması: koşar, yavaşlar, annesinin yanında durur; yol kapalı eğri, hız zamana bağlı */
 function turKur(i){const N=900,P=[],R=5.2+i*.7,a0=i*2.1;for(let k=0;k<=N;k++){const t=k/N*2*pi+a0;P.push([Math.cos(t)*R*(1+.18*Math.sin(2*t+i)),Math.sin(t)*R*.52+.35*Math.sin(3*t)+.3])}const L=[0];for(let k=1;k<=N;k++)L.push(L[k-1]+Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]));
  const boy=L[N],T9=[];let s=0,f=0,t=0;const dt=1/30,PER=30;for(let k=0;k<PER*30;k++){const u=k/30,h=u<2?0:u<4.5?kar(0,6.4,yum((u-2)/2.5)):u<13?6.4+.6*Math.sin(u*1.3):u<16.5?kar(6.4,0,yum((u-13)/3.5)):u<21?0:u<22?kar(0,1.0,yum(u-21)):u<27?1.0:u<28?kar(1.0,0,yum(u-27)):0;s+=h*dt;f+=h*dt/(h>2.2?3.55:1.16);T9.push([s,f,h]);t+=dt}
  return{P,L,boy,T9,PER,son:s,yer(d){d=((d%boy)+boy)%boy;let a=0,b=N;while(b-a>1){const m=(a+b)>>1;if(L[m]<=d)a=m;else b=m}const k=(d-L[a])/((L[b]-L[a])||1);return[kar(P[a][0],P[b][0],k),kar(P[a][1],P[b][1],k)]}}}
 function kareCayir(q,g,dt){
  const s=q.sn!==undefined?q.sn:g-q.T0;if(q.ruz)q.ruz.value=g;
  /* anne: otlar, ara sıra başını kaldırıp tayına bakar */
  const c=(s+3)%17,kalk=ara(9.5,11,c)*(1-ara(14.5,16.5,c)),ot=1-kalk,cig=Math.sin(s*7.2)*ot,ad=Math.max(0,Math.sin(s*.35))**8;
  q.anne.a.poz({faz:.22+.06*ad,w:0,yur:.42,t:g,guc:0,ekle:{boyun1:-1.38*ot+.05*kalk,boyun2:-.55*ot,boyun3:-.45*ot,kafa:1.30*ot-.06*kalk+.03*cig,cene:-.06*Math.max(0,cig),kulakL:.15*kalk,kulakR:.15*kalk},yan:{boyun1:.05*Math.sin(s*.4)*ot+.30*kalk*Math.sin(s*.22),kafa:.20*kalk*Math.sin(s*.22)}});q.anne.k.position.set(.3,0,-.9);q.anne.k.rotation.y=.22;
  const M0=[.3,-.9];let hed=null;
  q.tay.forEach((t,i)=>{const Y=t.Y||(t.Y=turKur(i)),k=((s*30+i*11*30)%(Y.PER*30)),n=Math.floor(k),tur=Math.floor((s*30+i*330)/(Y.PER*30)),a=Y.T9[n],b=Y.T9[Math.min(Y.T9.length-1,n+1)],e=k-n,d=kar(a[0],b[0],e)+tur*Y.son,f=kar(a[1],b[1],e)+tur*Y.T9.at(-1)[1],h=kar(a[2],b[2],e),p=Y.yer(d),p2=Y.yer(d+.35),y=Math.atan2(-(p2[1]-p[1]),p2[0]-p[0]);
   const w=ara(1.6,3.4,h),yr=1-w,dur=1-ara(.05,.5,h),u=(s+i*11)%Y.PER,opuz=ara(17,18.2,u)*(1-ara(20,21,u)),zp=ara(4.6,5.2,u%6.5)*0;t.k.position.set(p[0],0,p[1]);let don=y+pi;t.yo=t.yo===undefined||q.sn!==undefined?don:t.yo+(((don-t.yo+pi*3)%(2*pi)-pi))*Math.min(1,dt*7);t.k.rotation.y=t.yo;
   const kuy=.55*w+.2*Math.sin(s*5)*dur*opuz;t.a.poz({faz:f,w,t:g*1.25,guc:.25*w,yur:yr*(1-dur)*Math.min(1,h/1.0)+.18*dur*0,ekle:{boyun1:.10*w+.12*dur*Math.sin(s*.8)-.35*opuz,boyun2:.06*w-.10*opuz,kafa:.10*opuz-.10*w,kuyruk1:-kuy,kuyruk2:-.25*w,kulakL:.2*dur,kulakR:.2*dur},yan:{boyun1:.25*dur*Math.sin(s*.6+i),kafa:.35*dur*Math.sin(s*.6+i+.4)}});t.k.position.y=.10*w*Math.max(0,Math.sin(f*2*pi+.6))*0;if(i===0)hed=[p[0],p[1],h]});
  /* kamera: anneyle tayı birlikte görür, koşarken biraz çevrilir */
  const as=q.cam.aspect,dar=as<1.35,k=q.k0||(q.k0={bx:hed?hed[0]*.42:0,bz:0}),ya=q.sn!==undefined?1:1-Math.pow(.97,dt*60);k.bx+=((hed?hed[0]*.42:0)-k.bx)*ya;const x=-1.1+1.2*Math.sin(s*.07),m=q.kam;q.cam.fov=m?m[6]:dar?(as<.8?50:40):30;q.cam.near=.1;q.cam.far=900;q.cam.updateProjectionMatrix();if(m){q.cam.position.set(m[0],m[1],m[2]);q.cam.lookAt(m[3],m[4],m[5])}else{q.cam.position.set(x,1.12,8.9);q.cam.lookAt(k.bx,dar?1.52:1.22,0)}}
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;q.ren.setPixelRatio(Math.min(devicePixelRatio||1,q.mobil?1.6:2));q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h}return true}
 function kare(q,t){if(!boyut(q))return;const g=t/1000,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;q.T0??=g;(q.o.tip==='dogum'?kareDogum:q.o.tip==='ziyaret'?kareZiyaret:kareCayir)(q,g,dt);q.ren.render(q.sc,q.cam)}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected||q.kap.offsetParent===null)return;const y=q.kap.getBoundingClientRect();if(y.bottom<0||y.top>innerHeight)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Tay',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* o: {tip, anne görünüş, taylar:[görünüş], sehir, bil} */
 async function ac(kap,o){
  kapat();const no=++istek,yag=weatherOf(G.day)>0,kis=mevsimOf(G.day)===0,mob=getGrade()<2,ic=o.tip==='dogum';o.gok=yag?gokYag9(o.sehir):kis?'gokb9':'gok9';const L=ic?['ahir-sedir','ahir-sedir-n','ahir-saman','ahir-saman-n','ahir-zemin','ahir-zemin-n','ahir-tavan']:['cim9','cimn9','ahir-sedir','ahir-sedir-n','ahir-saman',DM.DAG[o.sehir][0],o.gok,...DM.agacDosya(AGAC,kis,mob)],pp=DM.topla(L).catch(e=>(console.warn('Tay dosyası',e),null)),ku=await HALKA.bekle(kap,()=>no===istek),D=await pp;if(!ku||!D||no!==istek||!kap.isConnected)return false;let q;
  try{q=(ic?bolme:cayir)(kap,ku,D,o)}catch(e){console.warn('Tay',e);return false}
  A=q;kap.prepend(q.cv);boyut(q);if(ic||o.tip==='ziyaret')kisiKur(q,sahipGorunus({mine:1},false),'kisi');dongu(q);return true}
 async function kisiKur(q,g,ad){g=KISI.temiz(g);try{await KISI.hazirla(g)}catch(e){return}if(A!==q)return;const y=KISI.kur(q.T,g,{ekuri:[G.silk1,G.silk2],kavra:true}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.userData.y=-y.taban*y.olc;K.add(y.kok);q.taban(K);q.sc.add(K);q[ad]={y,K,I:y.I,canli:y.canli};q.ren.compile(q.sc,q.cam)}
 function kapat(){istek++;const q=A;A=null;if(!q)return;try{for(const t of q.tay)t.a.at();if(q.kisi)q.kisi.y.at()}catch(e){}HALKA.bosalt(q)}
 /* --- ziyaret: at uzakta otlarken sahibini görür, koşup gelir, yavaşlar, yanında durur. Alnı okşanır, havucunu elinden yer --- */
 const ZYP=[[-11.5,-6.6],[-6.0,-.9],[-2.6,.55],[-.42,.62]],ZYK=[1.50,1.10],ZYB=2.9;let zyT=null;
 function zyYol(){if(zyT)return zyT;const N=500,P=[],L=[0];for(let i=0;i<=N;i++){const t=i/N,u=1-t,b=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];P.push([0,1].map(k=>b.reduce((s,v,j)=>s+v*ZYP[j][k],0)));if(i)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]))}
  const B=L[N],T9=[[0,0,0]];let s=0,f=.12,h=0;const dt=1/60;while(s<B-.003&&T9.length<1500){const kal=B-s,hed=kal>6.4?5.3:kal>.9?1.5:Math.max(.16,Math.sqrt(1.7*kal)),iv=hed>h?3.9:3.7;h+=Math.max(-iv*dt,Math.min(iv*dt,hed-h));s=Math.min(B,s+h*dt);f+=h*dt/kar(1.86,4.1,ara(1.7,3.3,h));T9.push([s,f,h])}
  return zyT={P,L,B,T9,sure:T9.length/60,yer(d){d=Math.max(0,Math.min(B,d));let a=0,b=N;while(b-a>1){const m=(a+b)>>1;if(L[m]<=d)a=m;else b=m}const k=(d-L[a])/((L[b]-L[a])||1);return[kar(P[a][0],P[b][0],k),kar(P[a][1],P[b][1],k)]}}}
 function kareZiyaret(q,g,dt){
  const s=q.sn!==undefined?q.sn:g-q.T0,Y=zyYol(),VAR=ZYB+Y.sure,t=Math.max(0,s-ZYB),n=Math.min(Y.T9.length-1,Math.floor(t*60)),[yol,faz,hiz]=Y.T9[n],var9=ara(VAR-.5,VAR+.5,s),p=Y.yer(yol),p1=Y.yer(Math.max(0,yol-.25)),p2=Y.yer(Math.min(Y.B,yol+.25)),yon=Math.atan2(-(p2[1]-p1[1]),p2[0]-p1[0])+pi,A=q.anne;q.s=s;if(q.ruz)q.ruz.value=g;
  if(q.o.bil&&q.sn===undefined){const L=q.bilL||(q.bilL=[[.05,'otlar'],[2.0,'gordu'],[ZYB+.4,'gelir'],[VAR+.3,'geldi']]);while(L.length&&s>=L[0][0])q.o.bil(L.shift()[1])}
  const ot=1-ara(1.7,2.6,s),bak=ara(1.9,2.7,s)*(1-ara(ZYB+.2,ZYB+1.2,s)),w=.64*ara(1.7,3.3,hiz),yr=(1-w/.64)*Math.min(1,hiz/1.1),hs=q.hv0===undefined?-1:s-q.hv0,uz=hs<0?0:ara(.35,1.05,hs)*(1-ara(3.0,3.8,hs)),cig=hs<0?0:ara(1.35,1.5,hs)*(1-ara(6.4,7.0,hs)),sev=var9*(1-uz)*(hs<0?1:Math.max(1-ara(.1,.5,hs),ara(4.0,4.6,hs))),k9=Math.sin(s*7.2)*ot;
  A.a.poz({faz,w,yur:yr,t:g,guc:.12*w,ekle:{boyun1:-1.38*ot+.10*bak-.40*var9-.16*uz+.05*w,boyun2:-.55*ot-.10*var9-.05*uz,boyun3:-.45*ot-.04*var9,kafa:1.30*ot-.06*bak+.10*var9-.30*uz+.03*k9+.03*var9*Math.sin(s*.8)-.05*w,cene:-.06*Math.max(0,k9)-.12*cig*Math.max(0,Math.sin(s*9.4)),kulakL:.24*bak+.20*var9+.10*Math.sin(s*1.9)*var9,kulakR:.24*bak+.20*var9+.10*Math.sin(s*1.5+1)*var9},yan:{boyun1:.05*Math.sin(s*.4)*ot+.32*bak-.13*uz-.05*var9,boyun2:.10*bak-.10*uz,kafa:.24*bak-.26*uz-.08*var9+.05*var9*Math.sin(s*.6)}});A.k.position.set(p[0],0,p[1]);A.k.rotation.y=yon;A.k.updateMatrixWorld(true);
  if(q.kisi){const y=q.kisi,K=y.K,I=y.I;K.visible=true;K.position.set(ZYK[0],K.userData.y,ZYK[1]);K.rotation.y=-1.42+.10*(1-var9);K.updateMatrixWorld(true);const M=A.a.kok.matrixWorld,te=q.V(...A.a.kemikYer('kafa')).applyMatrix4(M),bu=q.V(...A.a.burunYerel()).applyMatrix4(M),ek=bu.clone().sub(te).normalize(),ust=q.V(0,1,0).addScaledVector(ek,-ek.y).normalize(),yan=ek.clone().cross(ust),yerel=v=>{const a=K.worldToLocal(v);return[a.x,a.y,a.z]},ok=.42+.13*Math.sin(s*1.5);
   const alin=yerel(te.clone().lerp(bu,ok).addScaledVector(ust,.135).addScaledVector(yan,-.02)),yanak=yerel(te.clone().lerp(bu,.40+.05*Math.sin(s*1.5+1)).addScaledVector(yan,.135*(yan.z>0?1:-1))),agiz=yerel(bu.clone().addScaledVector(ek,.07).addScaledVector(ust,-.10)),R0=[-.27,.86,.08],L0=[.27,.86,.08],TT=[.20,1.05,.24],sel=ara(2.0,2.6,s)*(1-ara(ZYB+.9,ZYB+1.6,s)),L1=[.42,1.74+.05*Math.sin(s*6),.20],RH=kar3(R0,alin,sev),LH=kar3(kar3(kar3(L0,L1,sel),yanak,sev*.96),hs<0?L0:kar3(TT,agiz,ara(.55,1.15,hs)),hs<0?0:ara(.05,.45,hs)*(1-ara(3.1,3.8,hs)));
   I.dur({t:g,o:.4,gov:[.03*Math.sin(g*.4),.03+.04*var9],bas:[.04*Math.sin(g*.5)*(1-var9),.02+.05*var9],R:{h:RH,y:[-.8,-1,-.3],av:sev>.4?[.35,-.35,.85]:[1,0,.1]},L:{h:LH,y:[.8,-1,-.3],av:hs>=.3&&hs<3.4?[-.15,.95,.25]:sel>.4?[-.1,.2,1]:sev>.4?[-.85,-.1,.5]:[-1,0,.1]}});const c=(g*.27)%1;y.canli.kap.value=c<.045?Math.sin(c/.045*pi):0;y.canli.gul.value=.35+.55*Math.max(sel,var9);
   if(!q.hvc){const G9=q.hvc=new q.T.Group,h9=new q.T.ConeGeometry(.0165,.17,12);h9.rotateX(pi);q.golge(q.put(h9,q.std(0xe0681c,{roughness:.55}),0,0,0,G9),true,false);for(let i=0;i<3;i++){const y9=q.put(new q.T.ConeGeometry(.005,.07,5),q.std(0x3f7a2c,{roughness:.8}),(i-1)*.007,.115,0,G9);y9.rotation.z=(1-i)*.2}q.sc.add(G9)}
   const hv=hs>=.12&&hs<2.95,v=q.V(...I.avuc.L).applyMatrix4(K.matrixWorld);q.hvc.visible=hv;if(y.y&&y.y.kavra){q.tut9=(q.tut9??.12)+((hv?.72:.12)-(q.tut9??.12))*Math.min(1,dt*9||.15);y.y.kavra.value.set(q.tut9,.12)}if(hv){const kal=hs<1.45?1:hs<1.95?.72:hs<2.45?.44:.20;q.hvc.position.copy(v).addScaledVector(q.V(0,1,0),.030).addScaledVector(bu.clone().sub(v).normalize(),.05*kal);q.hvc.quaternion.setFromUnitVectors(q.V(0,-1,0),bu.clone().sub(v).normalize());q.hvc.scale.set(1,kal,1)}}
  /* kamera: önce sahibinin omzundan uzaktaki at, gelirken yaklaşır, sonra ikisinin yüzü */
  const as=q.cam.aspect,dar=as<1.35?1.30:1,u=ara(ZYB+1.0,VAR+.9,s),u2=ara(VAR+1,VAR+9,s),m=q.kam;q.cam.near=.08;q.cam.far=900;if(m){q.cam.fov=m[6];q.cam.updateProjectionMatrix();q.cam.position.set(m[0],m[1],m[2]);q.cam.lookAt(m[3],m[4],m[5])}else{q.cam.fov=kar(36,27,u)*dar;q.cam.updateProjectionMatrix();q.cam.position.set(kar(3.35,.35,u)-.35*u2,kar(1.78,1.50,u),kar(4.9,5.0,u));q.cam.lookAt(kar(-1.0,.62,u),kar(1.12,1.22,u),kar(-.6,.72,u))}}
 /* --- doğum bölmesi: gece, tek lamba, saman --- */
 function bolme(kap,ku,D,o){
  const q=ortak(kap,ku,o),{T,sc,ren,mobil,golge,put,std,rasgele,tex}=q;ren.toneMappingExposure=1.18;sc.background=new T.Color(0x15110d);sc.fog=new T.Fog(0x15110d,7,17);
  {const e=new T.Scene,bg=new T.BoxGeometry(1,1,1),k=(c,g,x,y,z,a,b,d)=>{const m=new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(g),side:T.DoubleSide}),u=new T.Mesh(bg,m);u.position.set(x,y,z);u.scale.set(a,b,d);e.add(u)};k(0x5a3d24,.75,0,0,0,9,6,9);k(0x8a6a36,.55,0,-2.3,0,8.6,.3,8.6);k(0xffd9a8,20,.5,2.3,.4,.7,.25,.7);k(0x5677b0,2.2,-1.6,.8,-4.2,1.1,.9,.2);const pm=new T.PMREMGenerator(ren);sc.environment=pm.fromScene(e,.03).texture;pm.dispose()}
  const lam=new T.SpotLight(0xffdcb2,mobil?52:58,14,1.12,.80,1.7);lam.position.set(.55,3.05,.75);lam.target.position.set(.1,0,-.1);lam.castShadow=true;lam.shadow.mapSize.set(mobil?1024:2048,mobil?1024:2048);lam.shadow.camera.near=.6;lam.shadow.camera.far=8;lam.shadow.bias=-.0006;lam.shadow.normalBias=.018;lam.shadow.radius=4.5;sc.add(lam,lam.target);q.lam=lam;const ay=new T.DirectionalLight(0x7f9fd8,.55);ay.position.set(-2.2,3.2,-4);sc.add(ay);const on=new T.DirectionalLight(0xffd9b0,.55);on.position.set(-1.5,1.6,5);sc.add(on);sc.add(new T.HemisphereLight(0xffd8ac,0x5a4022,.55));
  const sd=DM.doku(q,D,'ahir-sedir'),sn=DM.doku(q,D,'ahir-sedir-n',1),sm=DM.doku(q,D,'ahir-saman'),smn=DM.doku(q,D,'ahir-saman-n',1),sol=(m,k)=>{m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n {float l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l)*vec3(1.10,.98,.82),diffuseColor.rgb,'+k+');}')};m.customProgramCacheKey=()=>'tay-sol'+k;return m},MT=sol(std(0xd9cdbd,{map:sd,normalMap:sn,roughness:.80}),'.42'),MK=sol(std(0x9d9080,{map:sd,normalMap:sn,roughness:.84}),'.38'),MS=std(0xd8c9a6,{map:sm,normalMap:smn,roughness:1}),MD=std(0x20242a,{roughness:.45,metalness:.6});
  const y=yigin(),k=yigin(),de=yigin(),X=2.95,Z=-2.25;kutu(y,0,1.25,Z,2*X,2.5,.06,{k:1.35});for(const s of [-1,1])kutu(y,s*X,1.25,Z+2.6,.06,2.5,5.2,{k:1.35,kay:s*.3+.4});for(let x=-X;x<=X+.01;x+=X)kutu(k,x,1.75,Z+.05,.17,3.5,.17,{k:1.2});kutu(k,0,2.52,Z+.05,2*X,.15,.15,{yat:1,k:1.2});for(const s of [-1,1])kutu(k,s*(X-.05),2.52,Z+2.6,.15,.15,5.2,{k:1.2});for(let i=0;i<4;i++)kutu(k,0,3.42,Z+.4+i*1.35,2*X+.3,.17,.15,{yat:1,k:1.2});
  /* üst kısım sıva, pencere */
  {const sv=yigin();kutu(sv,0,3.1,Z-.02,2*X,1.2,.05,{k:2});for(const s of [-1,1])kutu(sv,s*(X+.02),3.1,Z+2.6,.05,1.2,5.2,{k:2});golge(put(geo(T,sv),std(0xcbb798,{roughness:.95})),false)}
  {const g=put(new T.PlaneGeometry(1.0,.72),new T.MeshBasicMaterial({map:tex(256,184,(c,w,h)=>{const a=c.createLinearGradient(0,0,0,h);a.addColorStop(0,'#0f1c38');a.addColorStop(1,'#2c4676');c.fillStyle=a;c.fillRect(0,0,w,h);const r=rasgele(5);c.fillStyle='#dfe9ff';for(let i=0;i<34;i++){c.globalAlpha=.3+r()*.7;c.fillRect(r()*w,r()*h*.8,1.6,1.6)}c.globalAlpha=1;const b=c.createRadialGradient(184,48,4,184,48,40);b.addColorStop(0,'rgba(240,246,255,1)');b.addColorStop(.28,'rgba(230,240,255,.95)');b.addColorStop(.32,'rgba(170,195,240,.28)');b.addColorStop(1,'rgba(170,195,240,0)');c.fillStyle=b;c.fillRect(0,0,w,h)}),fog:false,toneMapped:false}),-1.55,1.95,Z+.036);for(const [x,yy,a,b] of [[-1.55,2.33,1.12,.07],[-1.55,1.57,1.12,.07],[-2.08,1.95,.07,.83],[-1.02,1.95,.07,.83],[-1.55,1.95,.035,.74],[-1.55,1.95,1.02,.035]])kutu(k,x,yy,Z+.05,a,b,.06,{k:1.2})}
  /* lamba */
  cubuk(de,.55,3.4,.75,.55,3.16,.75,.012,8);golge(put(geo(T,de),MD),false);{const a=put(new T.ConeGeometry(.21,.17,28,1,true),std(0x1f5a40,{roughness:.4,side:T.DoubleSide}),.55,3.10,.75);const b=put(new T.SphereGeometry(.055,16,12),new T.MeshBasicMaterial({color:new T.Color(0xffd9a0).multiplyScalar(6),toneMapped:true}),.55,3.03,.75)}
  golge(put(geo(T,y),MT));golge(put(geo(T,k),MK));
  /* saman yatak: hafif tümsekli zemin, üstünde saplar */
  {const g=new T.PlaneGeometry(2*X,5.4,60,54),p=g.attributes.position,r=q.yuk=(x,z)=>.035*Math.sin(x*2.1+1)*Math.cos(z*1.9)+.022*Math.sin(x*4.7+z*3.1)+.05*Math.max(0,(Math.abs(x)-1.9))*1.6+.06*Math.max(0,-z-1.2)*.9;g.rotateX(-pi/2);for(let i=0;i<p.count;i++)p.setY(i,r(p.getX(i),p.getZ(i)+.45)-.03);g.computeVertexNormals();const u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*4.6,u.getY(i)*4.2);const m=put(g,MS,0,0,.45);m.receiveShadow=true}
  {const N=mobil?900:3200,g=new T.CylinderGeometry(.0035,.0028,1,4,1,false),m=std(0xffffff,{roughness:.75}),I=new T.InstancedMesh(g,m,N),O=new T.Object3D,r=rasgele(19),c=new T.Color;for(let i=0;i<N;i++){const x=(r()-.5)*2*X*.98,z=-2.1+r()*5,l=.12+r()*.24;O.position.set(x,q.yuk(x,z)+.004+r()*.03,z);O.rotation.set(pi/2+(r()-.5)*.7,0,0);O.rotation.order='YXZ';O.rotation.y=r()*pi*2;O.scale.set(1,l,1);O.updateMatrix();I.setMatrixAt(i,O.matrix);c.setHSL(.115+r()*.02,.45+r()*.2,.38+r()*.24);I.setColorAt(i,c)}I.receiveShadow=true;I.castShadow=!mobil;I.frustumCulled=false;sc.add(I)}
  /* su kovası, havlu */
  {const b=put(new T.CylinderGeometry(.165,.13,.30,24,1,true),std(0x1c4f86,{roughness:.4,side:T.DoubleSide}),2.45,.15,-1.75);golge(b);const s=put(new T.CircleGeometry(.155,24),std(0x20303a,{roughness:.05,metalness:.2}),2.45,.26,-1.75);s.rotation.x=-pi/2}
  q.kurgu=kurguDogum(q);return q}
 /* tayın doğrulması: ön ve arka alçalma, ayak yerleri, adımlar */
 const TAY_AY=[['o','L'],['o','R'],['a','L'],['a','R']],TAD9={o:['','kurek','kol','onkol','oincik','obilek','otirnak'],a:['','','','uyluk','baldir','aincik','abilek','atirnak']};
 const ZAM={dene:3.0,dus:5.0,dene2:6.6,kalk:8.2,dik:9.5,yuru:12.0,em:16.4,son:19.5};
 function kurguDogum(q){const x0=1.02,x1=-.66,A9=[[],[],[],[]],ek=(i,a,b,xa,xb,h=.05)=>A9[i].push([a,b,xa,xb,h]),ofs=[.30,.30,-.39,-.39];
  /* yatarken: ön ayaklar göğsün altında, arka ayaklar karnın altında (yerel z) */const Y0=[.20,.24,-.04,.02],w=z=>x0-z;let n=Y0.map(w);const git=(i,a,b,z,h)=>{const h9=w(z);ek(i,a,b,n[i],h9,h);n[i]=h9};
  git(0,3.0,3.6,.60,.05);git(1,3.25,3.8,.50,.05);git(0,5.15,5.8,.24,.02);git(1,5.05,5.7,.28,.02);git(1,6.55,7.1,.62,.06);git(0,6.75,7.25,.50,.05);git(2,7.4,7.9,-.16,.03);git(3,7.5,8.0,-.10,.03);
  git(3,9.0,9.4,-.46,.09);git(2,9.35,9.75,-.34,.08);git(0,9.8,10.2,.34,.09);git(1,10.35,10.75,.27,.08);git(2,10.9,11.3,-.42,.07);
  const xo=s=>kar(x0,x1,ara(ZAM.yuru-.1,ZAM.em-.2,s)),S=[3,1,2,0];for(let k=0;k<14;k++){const i=S[k%4],a=ZAM.yuru+k*.30,b=a+.40,h=xo(Math.min(ZAM.em,b+.30))-ofs[i]+(k%4<2?.02:-.01);ek(i,a,b,n[i],h,.085);n[i]=h}return{A9,Y0,x0,xo}}
 function kareDogum(q,g,dt){
  const K=q.kurgu,s=q.sn!==undefined?q.sn:g-q.T0,Z=ZAM,t=q.tay[0],a=t.a,S=q.TM.S,J=S.J,ix=S.ix,coz=q.coz||(q.coz=STARTB.cozKur(S));q.s=s;if(q.o.bil&&q.sn===undefined){const L=q.bilL||(q.bilL=[[.05,'yatar'],[Z.dene,'dene'],[Z.dene2,'dene2'],[Z.dik,'dik'],[Z.yuru,'yuru'],[Z.em,'em'],[Z.son,'son']]);while(L.length&&s>=L[0][0])q.o.bil(L.shift()[1])}
  const d1=ara(3.55,4.5,s)*(1-ara(4.95,5.5,s)),d2=ara(7.05,8.1,s),ar=ara(8.2,9.15,s),son9=ara(9.1,10.0,s),tit=ara(3.6,4.2,s)*(1-ara(5,5.4,s))*.5+ara(7.2,8.2,s)*(1-.80*ara(9.8,12.5,s)),em=ara(Z.em-.2,Z.em+.7,s),yr=ara(Z.yuru,Z.yuru+.3,s)*(1-ara(Z.em-.3,Z.em,s));
  const df=.60-.35*d1-.44*d2-.14*son9+.012*Math.sin(s*2.2)*(1-d2),dh=.67-.05*d1-.08*d2-.59*ar+.03*Math.sin(pi*ara(9,10,s))+.012*Math.sin(s*2.2+.4)*(1-ar),gp=(dh-df)/.647+tit*.05*Math.sin(s*8.7)+yr*.02*Math.sin(s*9.8),dus=df+.58*(dh-df)+tit*.012*Math.sin(s*10.3)+yr*.01*Math.sin(s*9.8+1);
  const xo=K.xo(s)+tit*.02*Math.sin(s*5.1)*(1-yr),z0=J[ix.gogus],kz=[-dus,0],ek={},yer=.045;
  TAY_AY.forEach(([tip,sd],i)=>{let xw=K.x0-K.Y0[i],yk=yer+.012,fl=0;for(const [a0,b0,xa,xb,h] of K.A9[i]){if(s>=b0){xw=xb;yk=yer;continue}if(s>=a0){const v=(s-a0)/(b0-a0),e=yum(v);xw=xa+(xb-xa)*e;yk=yer+h*Math.sin(pi*v);fl=Math.sin(pi*v)}break}
   const zl=xo-xw,on=tip==='o';let e;if(on){const D9=Math.hypot(.788-df-yk,zl-.40),kat=Math.max((1-Math.max(ara(3.0,3.5,s)*(1-ara(5.1,5.6,s)),ara(6.55,7.1,s)))*(1-ara(.45,.62,D9)),yum((.56-D9)/.34));e={4:-2.35*kat-.12*tit*Math.max(0,Math.sin(s*7+i))-.75*fl*(1-kat),5:.25*kat-.30*fl,t:1.25*kat-.4*fl}}else{const kat=1-ar;e={lo:-2.35,6:.30*kat-.25*fl,t:.65*kat-.3*fl}}
   const r=coz(tip,gp,kz,yk+.02*(on?1:0)*(1-d2)*0,zl,e),N=TAD9[tip];for(let j=1;j<N.length;j++)if(N[j])ek[N[j]+sd]=r[j]});
  const bas=.5+.5*Math.sin(s*1.3),ay9=Math.max(d1,d2),ner=1-ay9;ek.gogus=gp;ek.boyun1=(-.25*bas*ner+.20*ay9)*(1-em)-.30*em-gp*.55+.05*yr*Math.sin(s*9.8);ek.boyun2=(-.10*bas*ner+.08*ay9)*(1-em)-.02*em-gp*.2;ek.kafa=.10*bas*ner-.05*ay9+.74*em+.05*em*Math.sin(s*11);ek.cene=-.10*em*Math.max(0,Math.sin(s*11));ek.kulakL=.18*Math.sin(s*3.1);ek.kulakR=.18*Math.sin(s*2.7+1);ek.kuyruk1=-.10*em;
  a.poz({faz:0,w:0,yur:0,t:g,ekle:ek,rul:{gogus:.05*tit*Math.sin(s*4.3)+.10*(1-ar)*(1-d2*.5),kolL:.10*tit+.05*ar,kolR:-.10*tit-.05*ar,uylukL:.10*tit+.28*(1-ar),uylukR:-.10*tit+.22*(1-ar)},yan:{boyun1:.22*Math.sin(s*.9)*(1-em)*(1-yr)-.20*em,boyun2:-.28*em,kafa:.30*Math.sin(s*.9+.5)*(1-em)*(1-yr)-.22*em,...(em>.02?Object.fromEntries([1,2,3,4,5].map(k=>['kuyruk'+k,.30*em*Math.sin(s*13-k*.8)*k/4])):{})}});
  a.kok.position.y=-dus+(1-ar)*.035;t.k.position.set(xo,0,.32-.36*ara(Z.yuru,Z.em,s));t.k.rotation.y=-.12*em;t.k.rotation.z=0;
  /* anne: başını tayına uzatır, yalar; tay kalkınca doğrulur, emerken dönüp bakar */
  const eg=kar(kar(.93,.62,ara(8.2,9.4,s)),.22,ara(12.4,14.2,s)),yal=(1-ara(8.4,9.2,s))*Math.sin(s*2.6),b9=ara(Z.em-.4,Z.em+1.2,s);q.anne.a.poz({faz:.22,w:0,yur:.26,t:g*.8,ekle:{boyun1:-1.62*eg+.05*yal,boyun2:-.12*eg-.05*b9,boyun3:-.05*eg,kafa:1.10*eg+.10*yal-.10*b9,kulakL:.2,kulakR:.2,cene:-.05*Math.max(0,yal)},yan:{boyun1:-.42*b9,boyun2:-.42*b9,boyun3:-.30*b9,kafa:-.35*b9+.08*Math.sin(s*1.9)*(1-b9)}});q.anne.k.position.set(-.72,0,-.82);q.anne.k.rotation.y=pi;
  if(q.kisi){const P=q.kisi.K;P.position.set(2.05,P.userData.y,-1.62);P.rotation.y=kar(-.56,-.80,ara(12,15,s));q.kisi.I.dur({t:g,o:.4,gov:[.03*Math.sin(g*.4),.06],bas:[.05*Math.sin(g*.5),-.12],R:{h:[-.018,.965,.225],y:[-.8,-1,-.3],av:[.25,.1,-1],bil:-.15},L:{h:[.030,.985,.250],y:[.8,-1,-.3],av:[-.25,.1,-1],bil:-.15}});const c=(g*.27)%1;q.kisi.canli.kap.value=c<.045?Math.sin(c/.045*pi):0;q.kisi.canli.gul.value=.55}
  q.lam.intensity=(q.mobil?52:58)*(1+.02*Math.sin(g*7.3)+.015*Math.sin(g*3.1));
  const as=q.cam.aspect,dar=as<1.35,P=[[0,[1.9,1.05,3.0],[.42,.42,0],33],[2.9,[1.7,.80,3.1],[.75,.42,.2],30],[8.1,[1.2,1.05,4.1],[.30,.70,0],35],[12.6,[-1.7,1.15,4.0],[-.45,.78,-.1],36]];let i=0;while(i<P.length-1&&s>=P[i+1][0])i++;const k=P[i],u=Math.min(1,(s-k[0])/6),m=q.kam;q.cam.near=.08;q.cam.far=40;q.cam.fov=m?m[6]:k[3]*(dar?1.42:1);q.cam.updateProjectionMatrix();if(m){q.cam.position.set(m[0],m[1],m[2]);q.cam.lookAt(m[3],m[4],m[5])}else{q.cam.position.set(k[1][0]-.25*u,k[1][1]+.05*u,k[1][2]-.15*u);q.cam.lookAt(...k[2])}}
 return{ZAM,havuc(){const q=A;if(!q||q.o.tip!=='ziyaret'||q.s<ZYB+zyYol().sure+.2||q.hv0!==undefined&&q.s-q.hv0<7.2)return false;q.hv0=q.s;return true},ac,kapat,acik:()=>!!A,sahne:()=>A,kare:t=>A&&kare(A,t),atla(){const q=A;if(q&&q.T0!==undefined&&q.s<ZAM.son)q.T0-=ZAM.son-q.s}}})();
/* ===== KOŞU SONRASI BAKIM, 3B (28.12.2026-5) =====
   'yika': ahırın önündeki yıkama yeri. 'makine': yuvarlak yürüyüş makinesi. 'havuz': ortasında adası olan yuvarlak at havuzu.
   Yerler: x sağa, y yukarı, z kameraya; birim metre; yer y=0. Havuz ve makinede açı a: x=cos a, z=sin a. ===== */
const BAKEV=(()=>{
 let A=null,istek=0;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},ara=(a,b,x)=>yum((x-a)/(b-a)),kar=(a,b,t)=>a+(b-a)*t,DM=DISMEKAN,{yigin,kutu,cubuk,geo}=AHIR.ins,AGAC=['jak','fistik','ts2','servi','simsir','kavak'];
 /* --- ortak: gök, ışık, çim, dağ; q döner --- */
 function dis(kap,ku,D,o,{yon,el,gen=6,cimY=-.05,kose=0}){
  const B=HALKA.temel(kap,ku),{T,sc,ren,mobil}=B,gn9=o.gun||G.day,yag=weatherOf(gn9)>0,m9=mevsimOf(gn9),kis=m9===0,guz=m9===3,q={...B,o,D9:D,k0:null,yag,kis,guz,yon,el};B.yular();YAGIS.sar(o.sehir);ren.toneMappingExposure=yag?1.35:1.04;
  DM.gok(q,D,o.gok,yon,{zemin:yag?0x55575a:0x86857c,zeminGuc:yag?.7:.9,gokGuc:yag?1.5:1.25,gunes:yag?0:42,ufuk:yag?0x5d6660:0x61704c});sc.fog=new T.Fog(yag?0xa9adb2:0xc3d3df,30,210);DM.dag(q,D,o.sehir,yag?0xa9b0b6:0xc3d2df,yag?.25:0,yag?.8:1);
  const ana=q.ana=new T.DirectionalLight(yag?0xe9eef5:0xfff0d6,yag?1.15:3.2);q.gunes=new T.Vector3(Math.sin(yon)*Math.cos(el),Math.sin(el),Math.cos(yon)*Math.cos(el));ana.position.copy(q.gunes).multiplyScalar(20);ana.target.position.set(0,.4,0);ana.castShadow=true;ana.shadow.mapSize.set(mobil?1024:2048,mobil?1024:2048);Object.assign(ana.shadow.camera,{left:-gen,right:gen,top:gen*.8,bottom:-gen*.8,near:2,far:44});ana.shadow.bias=-.0005;ana.shadow.normalBias=.02;ana.shadow.radius=yag?8:3.2;sc.add(ana,ana.target);
  sc.add(new T.HemisphereLight(yag?0xdfe5ec:0xcfe0f2,0x5f6250,yag?.75:.5));{const c=DM.cim(q,D,{w:260,h:220,z:kose?0:-30,y:cimY,kuru:kis?.55:guz?.4:.12,nk:1.1,parlak:yag?1.1:1.45});if(kose){c.geometry.dispose();c.geometry=new T.RingGeometry(kose,150,96,3)}}CIFTLIK.uzak(q,D,{sehir:o.sehir,gun:gn9,us:o.us??amrMi(),kuru:kis?.55:guz?.4:.12,parlak:yag?1.1:1.45,yas:[[-54,-52,54,54]],cit:[[-50,-86,-8,-57],[4,-92,52,-57],[60,-46,100,-2],[-104,-40,-60,6]],at:[[-28,-66,.8],[20,-70,2.4],[31,-64,-1.1],[74,-22,1.7],[-78,-14,.3]]});q.rr=q.rasgele(4242);return q}
 /* seyis: ekürinin renginde */
 function seyisKur(q,renk){const {T,S,D:TD,sc,golge}=q,s=S.seyis({g:S.geo(TD.H.seyis.g,TD),J:TD.H.seyis.J,m:q.kisiM(renk||G.silk1||'#0f4a33')}),K=new T.Group;K.add(s.kok);sc.add(K);golge(s.ag);q.taban(K);return{s,K}}
 async function kisiKur(q,g,ad,yer){g=KISI.temiz(g);try{await KISI.hazirla(g)}catch(e){return}if(A!==q)return;const y=KISI.kur(q.T,g,{ekuri:[G.silk1,G.silk2]}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.userData.y=-y.taban*y.olc;K.add(y.kok);q.taban(K);K.visible=!!yer;if(yer){K.position.set(yer[0],yer[1]+K.userData.y,yer[2]);K.rotation.y=yer[3]}q.sc.add(K);q[ad]={y,K,I:y.I,canli:y.canli};q.ren.compile(q.sc,q.cam)}
 /* sarkan ip: iki uç arasında tek parça boru */
 function ip(q,r=.010,renk=0xd9d3c2,N=18){const {T,sc}=q,K=6,g=new T.BufferGeometry,p=new Float32Array((N+1)*K*3),n=new Float32Array((N+1)*K*3),ix=[];for(let i=0;i<N;i++)for(let j=0;j<K;j++){const a=i*K+j,b=i*K+(j+1)%K;ix.push(a,b,a+K,b,b+K,a+K)}g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setIndex(ix);
  const m=new T.Mesh(g,q.std(renk,{roughness:.85,side:T.DoubleSide}));m.frustumCulled=false;m.castShadow=true;sc.add(m);const t=new T.Vector3,u=new T.Vector3,v=new T.Vector3,c=new T.Vector3;
  m.ciz=(a,b,sark=0)=>{for(let i=0;i<=N;i++){const s=i/N;c.lerpVectors(a,b,s);c.y-=sark*4*s*(1-s);t.subVectors(b,a);t.y-=sark*4*(1-2*s);t.normalize();u.set(0,1,0).cross(t).normalize();v.crossVectors(t,u);for(let j=0;j<K;j++){const e=j/K*2*pi,x=Math.cos(e),y=Math.sin(e),k=(i*K+j)*3;for(let q9=0;q9<3;q9++){const w=u.getComponent(q9)*x+v.getComponent(q9)*y;p[k+q9]=c.getComponent(q9)+w*r;n[k+q9]=w}}}g.attributes.position.needsUpdate=g.attributes.normal.needsUpdate=true};return m}
 /* düzlemdeki yansıma: aynalanmış kamerayla küçük bir resme çizilir. M: dünya yerinden resme */
 function ayna(q,y0){const {T,ren,sc}=q,rt=new T.WebGLRenderTarget(16,16,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),vc=new T.PerspectiveCamera,M=new T.Matrix4,a=new T.Vector3,d=new T.Vector3,R=new T.Matrix4,pl=new T.Plane,cp=new T.Vector4,k=new T.Vector4,N=new T.Vector3(0,1,0);
  return{rt,M,ciz(w,h,sakla){const cam=q.cam;if(rt.width!==w||rt.height!==h)rt.setSize(w,h);cam.updateMatrixWorld();a.setFromMatrixPosition(cam.matrixWorld);R.extractRotation(cam.matrixWorld);vc.position.set(a.x,2*y0-a.y,a.z);d.set(0,0,-1).applyMatrix4(R).add(a);d.y=2*y0-d.y;vc.up.set(0,1,0).applyMatrix4(R);vc.up.y*=-1;vc.lookAt(d);vc.near=cam.near;vc.far=cam.far;vc.updateMatrixWorld();vc.projectionMatrix.copy(cam.projectionMatrix);
   M.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
   pl.setFromNormalAndCoplanarPoint(N,a.set(0,y0-.01,0)).applyMatrix4(vc.matrixWorldInverse);cp.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const P=vc.projectionMatrix.elements;k.set((Math.sign(cp.x)+P[8])/P[0],(Math.sign(cp.y)+P[9])/P[5],-1,(1+P[10])/P[14]);cp.multiplyScalar(2/cp.dot(k));P[2]=cp.x;P[6]=cp.y;P[10]=cp.z+1;P[14]=cp.w;
   const v=sakla.map(o=>o.visible);sakla.forEach(o=>o.visible=false);ren.setRenderTarget(rt);ren.render(sc,vc);ren.setRenderTarget(null);sakla.forEach((o,i)=>o.visible=v[i])},at(){rt.dispose()}}}
 /* su altının resmi ve derinliği */
 function altResim(q){const {T,ren,sc}=q,rt=new T.WebGLRenderTarget(16,16,{type:T.HalfFloatType,minFilter:T.LinearFilter,generateMipmaps:false});rt.depthTexture=new T.DepthTexture(16,16);return{rt,ciz(w,h,sakla){if(rt.width!==w||rt.height!==h)rt.setSize(w,h);const v=sakla.map(o=>o.visible);sakla.forEach(o=>o.visible=false);ren.setRenderTarget(rt);ren.render(sc,q.cam);ren.setRenderTarget(null);sakla.forEach((o,i)=>o.visible=v[i])},at(){rt.depthTexture.dispose();rt.dispose()}}}

 /* yuvarlak damla resmi */
 const damMal=(q,boy,op)=>new q.T.PointsMaterial({color:0xf2fafc,size:boy,transparent:true,opacity:op,depthWrite:false,alphaTest:.02,map:q.tex(32,32,(c,w,h)=>{const g=c.createRadialGradient(13,12,1,16,16,15);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.55,'rgba(225,240,246,.75)');g.addColorStop(1,'rgba(200,225,235,0)');c.fillStyle=g;c.fillRect(0,0,w,h)})});
 /* buğu: yumuşak parçalar yükselir, genişler, söner. yer(i) -> doğduğu yer ve hız {x,y,z,vx,vy,vz,s ömür,b boy} */
 function bugu(q,n,guc,yer){const {T,sc,mobil}=q;if(mobil)n=Math.round(n*.5);const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tR:{value:q.tex(128,128,(c,w,h)=>{const r=q.rasgele(17);c.clearRect(0,0,w,h);for(let i=0;i<46;i++){const a=r()*2*pi,d=r()*r()*34,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,k=12+r()*20,g=c.createRadialGradient(x,y,0,x,y,k);g.addColorStop(0,'rgba(255,255,255,.10)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h)}},{veri:true})},uG:{value:guc},uR:{value:new T.Color(q.yag?0xc2c9d0:0xf4f7fa)}},
   vertexShader:'attribute vec4 a9;attribute vec2 b9;varying vec2 vU;varying float vA;void main(){vec4 m=viewMatrix*vec4(a9.xyz,1.);float c=cos(b9.y),s=sin(b9.y);m.xy+=mat2(c,s,-s,c)*position.xy*a9.w;vU=uv;vA=b9.x*smoothstep(.25,1.1,-m.z);gl_Position=projectionMatrix*m;}',fragmentShader:'uniform sampler2D tR;uniform float uG;uniform vec3 uR;varying vec2 vU;varying float vA;void main(){float a=texture2D(tR,vU).a*vA*uG;if(a<.003)discard;gl_FragColor=vec4(uR,a);\n#include <colorspace_fragment>\n}'}),
   g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4),b=new T.InstancedBufferAttribute(new Float32Array(n*2),2);a.usage=b.usage=T.DynamicDrawUsage;g.setAttribute('a9',a);g.setAttribute('b9',b);g.instanceCount=n;const M=new T.Mesh(g,m);M.frustumCulled=false;M.renderOrder=8;sc.add(M);
   const L=Array.from({length:n},(_,i)=>({t:-q.rr()*3,s:.01,d:q.rr()*6.28}));return{M,m,ilerle(dt){for(let i=0;i<n;i++){const p=L[i];p.t+=dt;if(p.t>p.s){const y=yer(i);if(!y){b.setX(i,0);p.t=0;p.s=.2;continue}Object.assign(p,y,{t:0,d:q.rr()*6.28,w:(q.rr()-.5)*.6})}if(p.t<0||!p.b){b.setX(i,0);continue}const u=p.t/p.s;a.setXYZW(i,p.x+p.vx*p.t,p.y+p.vy*p.t,p.z+p.vz*p.t,p.b*(.55+1.1*u));b.setXY(i,Math.min(1,u*5)*(1-u)*(1-u),p.d+p.w*p.t)}a.needsUpdate=b.needsUpdate=true}}}

 /* arkada ahır binası: beyaz sıva, yeşil kapılar, kiremit; üstünde levha */
 function bina(q,D,ad){const {T,golge,put,std,tex,rasgele}=q;
  {const s=yigin(),k=yigin(),b=yigin(),c=yigin(),Z=-17.4;kutu(s,2,1.75,Z,30,3.5,.3,{k:2.4});kutu(s,2,1.75,Z-6,30,3.5,.3,{k:2.4});for(const x of [-13,17])kutu(s,x,1.75,Z-3,.3,3.5,6.3,{k:2.4});for(let i=0;i<8;i++){const x=-10.6+i*3.6;kutu(k,x,1.18,Z+.17,1.35,2.30,.07,{k:1.2});kutu(b,x,1.18,Z+.20,1.56,.09,.05,{k:1});kutu(b,x,2.40,Z+.18,1.62,.12,.10,{k:1});for(const e of [-.76,.76])kutu(b,x+e,1.2,Z+.18,.10,2.4,.10,{k:1})}
   for(const e of [-1,1])kutu(c,2,4.35,Z-3+e*1.98,31,.14,4.45,{k:1.1});golge(put(geo(T,s),std(0xeee8db,{roughness:.95})));golge(put(geo(T,k),std(0x1f4d38,{roughness:.55})));golge(put(geo(T,b),std(0xf3f1ea,{roughness:.6})));
   {const g=new T.BufferGeometry,p=[],u=[],ix=[];for(const [z0,z1] of [[Z+.75,Z-3],[Z-6.75,Z-3]]){const n=p.length/3;p.push(-13.8,3.42,z0,17.8,3.42,z0,17.8,5.25,z1,-13.8,5.25,z1);u.push(0,0,31.6/.9,0,31.6/.9,4.2/.9,0,4.2/.9);z0>z1?ix.push(n,n+1,n+2,n,n+2,n+3):ix.push(n,n+2,n+1,n,n+3,n+2)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
    golge(put(g,std(0xffffff,{roughness:.85,side:T.DoubleSide,map:tex(256,256,(c,w,h)=>{const r=rasgele(23);c.fillStyle='#7d3a24';c.fillRect(0,0,w,h);for(let j=0;j<4;j++)for(let i=0;i<4;i++){const x=i*64,y=j*64,t=r(),g=c.createLinearGradient(x,0,x+64,0);g.addColorStop(0,`rgb(${112+t*30},${50+t*16},${32+t*10})`);g.addColorStop(.5,`rgb(${176+t*34},${88+t*22},${56+t*16})`);g.addColorStop(1,`rgb(${96+t*24},${42+t*12},${28+t*8})`);c.fillStyle=g;c.fillRect(x+1,y,62,60);c.fillStyle='rgba(30,10,5,.55)';c.fillRect(x,y+59,64,5)}},{tekrar:[1,1]})})))}
   const lv=tex(1024,200,(c,w,h)=>{c.fillStyle='#123a5c';c.fillRect(0,0,w,h);c.strokeStyle='#ffffff';c.lineWidth=6;c.strokeRect(14,14,w-28,h-28);c.fillStyle='#ffffff';c.textAlign='center';c.textBaseline='middle';let z=112;do{c.font='700 '+z+'px "ATM Dar",Arial';z-=4}while(c.measureText(ad).width>w-90&&z>40);c.fillText(ad,w/2,h*.54)});golge(put(new T.PlaneGeometry(3.6,.70),std(0xffffff,{map:lv,roughness:.5}),3.9,3.02,Z+.17),false)}}
 /* çevredeki ağaçlar; bos: çalı dikilmeyen açı (giriş) */
 function agaclar(q,D,bos){const {yag,kis,guz}=q;
  {const ag=(t,L,o9={})=>DM.agac(q,D,t,L,{kis,guz,parlak:yag?1.0:1.45,...o9});ag('servi',[[-13.5,-13.5,7.5,1,.4],[-11.6,-14.2,8.4,3,.6],[-16,-8.5,7.8,5,.5],[14.5,-9.5,8,2,.5],[17,-5.5,7.4,4,.6]]);ag('fistik',[[-20,-20,11,2,.4],[23,-14,10.5,4,.6],[20,12,10,1,.5],[-19,10,10.5,3,.5]]);ag('jak',[[-24,-6,10,1,.5],[9,-29,12.5,4,.4],[-6,-30,12,2,.6],[26,3,11,5,.5],[-9,21,11,3,.4],[10,22,10.5,6,.6]]);ag('simsir',Array.from({length:16},(_,i)=>{const a=i/16*2*pi+.18;return[Math.cos(a)*11.9,Math.sin(a)*11.9,.72,i,.3+.5*((i*7)%5)/5]}).filter(([x,z])=>Math.abs((Math.atan2(z,x)-bos+3*pi)%(2*pi)-pi)>.34))}}

 /* =============== HAVUZ =============== */
 const HV={ic:2.55,dis:6.15,yol:4.42,su:-.34,dip:-3.45,ramA:-2.10,ramG:.205,ramD:9.6,hiz:.205}; /* ic, dis: su halkası; yol: atın yüzdüğü yarıçap; ram: rampanın açısı, yarım açısı, dış ucu; hiz: rad/sn */
 const SUGL=`uniform float uZ;uniform vec4 uAt;
float hSu(vec2 p){float r=length(p),b=.0095*sin(dot(p,vec2(3.1,1.7))+uZ*1.9)+.0075*sin(dot(p,vec2(-2.3,3.9))+uZ*2.3)+.0045*sin(dot(p,vec2(6.3,-4.9))+uZ*3.4)+.0030*sin(dot(p,vec2(-9.1,-7.7))-uZ*4.3);
 b+=.020*(gur10(p*2.3+vec2(uZ*.35,-uZ*.22))-.5)+.010*(gur10(p*6.1+vec2(-uZ*.7,uZ*.5))-.5)+.004*(gur10(p*15.+vec2(uZ*1.1,uZ*.9))-.5);
 float da=mod(atan(p.y,p.x)-uAt.x+9.42478,6.28318)-3.14159,s=da*uAt.y,b9=r-uAt.y,bh=max(0.,-s),kol=abs(b9)-(.30+bh*.36);
 b+=uAt.z*(.050*exp(-kol*kol*10.)*exp(-bh*.34)*smoothstep(.75,.1,s)*(.55+.45*sin(bh*5.2-uZ*6.4))+.020*exp(-bh*.55)*smoothstep(.0,-1.,s)*sin(b9*9.+bh*3.)*smoothstep(1.,.2,abs(b9)-bh*.25));
 float d=length(vec2(s*.62-.12,b9));b+=uAt.z*.026*sin(d*10.5-uZ*8.6)*exp(-d*.95)*smoothstep(.18,.55,d);return b;}
`;
 function havuz(kap,ku,D,o){
  const q=dis(kap,ku,D,o,{yon:.62,el:.80,gen:9.6,cimY:-.06,kose:12.3}),{T,sc,ren,mobil,golge,put,std,tex,rasgele,yag,kis,guz}=q,H=HV,a1=H.ramA-H.ramG,a2=H.ramA+H.ramG,dl=mobil?72:144;q.tip='havuz';YAGIS.kur(q,{sehir:o.sehir,kutu:[24,10,22],adet:1200});
  /* halka dilimi: r yarıçapları, y yükseklikleri; açı aralığı b1..b2 */
  const dilim=(L,b1,b2,n,kU=1,kV=1,ters)=>{const p=[],u=[],ix=[],m=L.length;let v=0;const V9=[0];for(let j=1;j<m;j++){v+=Math.hypot(L[j][0]-L[j-1][0],L[j][1]-L[j-1][1]);V9.push(v)}for(let i=0;i<=n;i++){const a=b1+(b2-b1)*i/n,c=Math.cos(a),s=Math.sin(a);for(let j=0;j<m;j++){p.push(c*L[j][0],L[j][1],s*L[j][0]);u.push(a*L[0][0]*kU,V9[j]*kV);if(i&&j){const k=i*m+j,b=k-m;ters?ix.push(b-1,k-1,b,b,k-1,k):ix.push(b-1,b,k-1,b,k,k-1)}}}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g};
  /* mozaik: küçük karo, su çizgisinde koyu bant; su altında ışık ağı oynar */
  const karo=tex(512,512,(c,w,h)=>{const r=rasgele(61),n=16,k=w/n;c.fillStyle='#d9e6ea';c.fillRect(0,0,w,h);for(let i=0;i<n;i++)for(let j=0;j<n;j++){const t=r();c.fillStyle=`rgb(${Math.round(kar(132,176,t))},${Math.round(kar(192,220,t))},${Math.round(kar(208,230,t))})`;c.fillRect(i*k+1.6,j*k+1.6,k-3.2,k-3.2)}},{tekrar:[1,1]}),
   uZ=q.uZ={value:0},uAt=q.uAt={value:new T.Vector4(0,H.yol,1,0)},mK=std(0xffffff,{map:karo,roughness:.35});mK.envMapIntensity=.35;
  mK.onBeforeCompile=s=>{s.uniforms.uZ=uZ;s.vertexShader='varying vec3 vY9;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvY9=(modelMatrix*vec4(position,1.)).xyz;');s.fragmentShader='varying vec3 vY9;uniform float uZ;\n'+DM.GUR+`float agK(vec2 p){float t=uZ*.75;vec2 q=p;float v=0.;for(int i=0;i<3;i++){float k=float(i);q+=vec2(sin(p.y*(1.7+k)+t*(1.1+k*.3)+k),cos(p.x*(1.9+k)-t*(.9+k*.2)+k*2.))*.34;v+=abs(sin(q.x*2.1+q.y*1.3+k*1.7));}return pow(1.-v/3.,3.2);}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float su=smoothstep(${(H.su+.01).toFixed(3)},${(H.su-.03).toFixed(3)},vY9.y),bant=smoothstep(.0,.01,.40-abs(vY9.y+.30)*2.)*step(-.52,vY9.y);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.12,.24,.42),step(-.55,vY9.y));
 float dr=clamp((${H.su.toFixed(2)}-vY9.y)/3.1,0.,1.);vec2 z=vY9.xz+vY9.y*vec2(.55,.35);float a9=agK(z*1.15)*.75+agK(z*2.1+3.)*.45;diffuseColor.rgb*=mix(1.,(.62+1.9*a9)*mix(1.,.62,dr),su)*mix(vec3(1.),vec3(.74,.96,1.),su);}`)};mK.customProgramCacheKey=()=>'hv-karo';
  /* duvarlar ve dip */
  put(dilim([[H.dis,.0],[H.dis,H.dip]],a2,a1+2*pi,dl,1/.8,1/.8),mK);put(dilim([[H.ic,.0],[H.ic,H.dip]],0,2*pi,dl/2,1/.8,1/.8,true),mK);put(dilim([[H.ic,H.dip],[H.dis,H.dip]],0,2*pi,dl/2,1/.8,1/.8,true),mK);
  /* rampa: suya inen eğim ve yan duvarları */
  const egim=1.75,rY=r=>-(H.ramD-r)/(H.ramD-H.dis)*egim;put(dilim([[H.dis,-egim],[H.dis,H.dip]],a1,a2,10,1/.8,1/.8),mK);
  {const mR=std(yag?0x4c5254:0x5a6062,{roughness:.9,map:tex(256,256,(c,w,h)=>{const r=rasgele(9);c.fillStyle='#cfcfcf';c.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const k=r();c.fillStyle=k<.5?`rgba(60,60,60,${.1+r()*.3})`:`rgba(255,255,255,${.1+r()*.3})`;c.fillRect(r()*w,r()*h,1+r()*2,1+r()*2)}c.fillStyle='rgba(40,40,40,.55)';for(let j=0;j<8;j++)c.fillRect(0,j*32,w,5)},{tekrar:[1,1]})});const L=[];for(let j=0;j<=6;j++){const r=kar(H.dis,H.ramD,j/6);L.push([r,rY(r)])}golge(put(dilim(L,a1,a2,8,1/1.2,1/1.2,true),mR),false);
   for(const [a,t] of [[a1,1],[a2,0]]){const p=[],u=[],ix=[];for(let j=0;j<=6;j++){const r=kar(H.dis,H.ramD,j/6),y=rY(r);p.push(Math.cos(a)*r,0,Math.sin(a)*r,Math.cos(a)*r,y,Math.sin(a)*r);u.push(r/.8,0,r/.8,-y/.8);if(j){const k=j*2;t?ix.push(k-2,k-1,k,k-1,k+1,k):ix.push(k-2,k,k-1,k-1,k,k+1)}}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const m=put(g,mK);m.receiveShadow=true}}
  /* güverte: kauçuk karo; kenarda yuvarlak beyaz bordür */
  const zm=std(yag?0x7d7f86:0xd9cdc0,{map:DM.doku(q,D,'ahir-zemin'),normalMap:DM.doku(q,D,'ahir-zemin-n',1),roughness:yag?.35:.80});zm.envMapIntensity=yag?.9:.5;zm.onBeforeCompile=s=>{s.vertexShader='varying vec3 vY9;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vMapUv=y9.xz/1.7;vNormalMapUv=vMapUv;vY9=y9.xyz;}');s.fragmentShader='varying vec3 vY9;float is9=0.;\n'+DM.GUR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float r=length(vY9.xz),l=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(l),diffuseColor.rgb,.62);is9=max(1.-smoothstep(.10,.95,r-${H.dis.toFixed(2)}+(gur10(vY9.xz*1.6)-.5)*1.3),smoothstep(-.9,-.05,r-${H.ic.toFixed(2)}+(gur10(vY9.xz*2.1)-.5)*.8)*step(r,${H.ic.toFixed(2)}));diffuseColor.rgb*=mix(1.,.55,is9);}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.16,is9*.85);')};zm.customProgramCacheKey=()=>'hv-zemin';
  {const g=[dilim([[H.dis+.10,0],[12.5,0]],a2,a1+2*pi,dl,1,1,true),dilim([[H.ramD,0],[12.5,0]],a1,a2,10,1,1,true),new T.CircleGeometry(H.ic-.08,48)];g[2].rotateX(-pi/2);for(const x of g){const m=put(x,zm);m.receiveShadow=true}
   const br=std(0xeef1ef,{roughness:.38}),pr=[[0,-.03],[0,.045],[.03,.068],[.13,.072],[.22,.060],[.26,.02],[.26,-.02]];br.envMapIntensity=.7;golge(put(dilim(pr.map(([r,y])=>[H.dis-.02+r,y]),a2,a1+2*pi,dl,1,1,true),br));golge(put(dilim(pr.map(([r,y])=>[H.ic+.02-r,y]),0,2*pi,dl/2,1,1),br));
   for(const a of [a1,a2]){const y=yigin(),c=Math.cos(a),s=Math.sin(a),l=H.ramD-H.dis;kutu(y,c*(H.dis+l/2),.03,s*(H.dis+l/2),l+.1,.10,.20,{ry:-a,k:1});golge(put(geo(T,y),br))}}
  /* paslanmaz korkuluk: rampada ve güvertenin dışında */
  {const y=yigin(),b=yigin(),mP=std(0xc9ced1,{metalness:.9,roughness:.28}),n=mobil?7:10;for(const a of [a1-.012,a2+.012]){const P=[];for(let r=H.dis+.5;r<=H.ramD+.05;r+=(H.ramD-H.dis-.45)/3)P.push([Math.cos(a)*r,Math.sin(a)*r]);P.forEach(([x,z],i)=>{cubuk(y,x,.0,z,x,1.18,z,.024,n);if(i)for(const h of [.62,1.18])cubuk(y,P[i-1][0],h,P[i-1][1],x,h,z,.022,n)})}golge(put(geo(T,y),mP));
   const R=10.9,adet=30;for(let i=0;i<adet;i++){const a=i/adet*2*pi+.05,c=(i+1)/adet*2*pi+.05;if(Math.abs(((a+c)/2-H.ramA+3*pi)%(2*pi)-pi)<.26)continue;const x1=Math.cos(a)*R,z1=Math.sin(a)*R,x2=Math.cos(c)*R,z2=Math.sin(c)*R,l=Math.hypot(x2-x1,z2-z1),ry=-Math.atan2(z2-z1,x2-x1);kutu(b,x1,.62,z1,.10,1.24,.10,{ry,k:1});for(const h of [.42,.80,1.17])kutu(b,(x1+x2)/2,h,(z1+z2)/2,l,.115,.035,{ry,k:1})}golge(put(geo(T,b),std(0xf4f3ee,{roughness:.55})))}
  bina(q,D,'AT HAVUZU');
  /* can simidi, bank, havlular */
  {const a=-1.18,x=Math.cos(a)*10.75,z=Math.sin(a)*10.75,k=new T.Group,y=yigin();cubuk(y,0,0,0,0,1.75,0,.035,10);k.add(golge(new T.Mesh(geo(T,y),std(0xe7e9e8,{roughness:.5}))));for(let i=0;i<8;i++){const g=new T.TorusGeometry(.27,.058,12,10,pi/4),m=golge(new T.Mesh(g,std(i%2?0xf5f3ee:0xc8241c,{roughness:.55})));m.rotation.z=i*pi/4;m.position.set(0,1.38,.09);k.add(m)}k.position.set(x,0,z);k.rotation.y=Math.atan2(-x,-z);sc.add(k)}
  {const y=yigin(),d=yigin();for(const a of [-.62,.30]){const x=Math.cos(a)*10.1,z=Math.sin(a)*10.1,r=-a+pi/2;for(const e of [-.2,-.07,.06,.19])kutu(y,x+Math.cos(a)*e,.46,z+Math.sin(a)*e,1.7,.035,.105,{ry:r,k:1.3,yat:0});for(const e of [-.62,.62])kutu(d,x-Math.sin(a)*e,.22,z+Math.cos(a)*e,.06,.44,.42,{ry:r,k:1})}golge(put(geo(T,y),std(0xb98c5e,{map:DM.doku(q,D,'ahir-sedir'),roughness:.6})));golge(put(geo(T,d),std(0x2b3034,{metalness:.5,roughness:.5})))}
  agaclar(q,D,H.ramA);
  /* su */
  {const m=q.suM=new T.ShaderMaterial({transparent:mobil,uniforms:{uZ,uAt,tY:{value:null},tK:{value:null},tD:{value:null},mY:{value:new T.Matrix4},uYK:{value:new T.Vector2(.1,900)},uBoy:{value:new T.Vector2(1,1)},uGun:{value:q.gunes},uGr:{value:yag?0:1},uUf:{value:new T.Color(yag?0x9aa4ab:0xb9cfdd)},uTe:{value:new T.Color(yag?0x8a959f:0x5f93c4)}},defines:mobil?{SADE:1}:{},
    vertexShader:DM.GUR+SUGL+'varying vec3 vW;void main(){vec3 p=position;p.y+=hSu(p.xz);vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:DM.GUR+SUGL+`varying vec3 vW;uniform sampler2D tY,tK,tD;uniform mat4 mY;uniform vec2 uYK,uBoy;uniform vec3 uGun,uUf,uTe;uniform float uGr;
float uz(vec2 s){float z=texture2D(tD,s).x*2.-1.;return 2.*uYK.x*uYK.y/(uYK.y+uYK.x-z*(uYK.y-uYK.x));}
void main(){vec2 p=vW.xz;float e=.022,h0=hSu(p);vec3 N=normalize(vec3((h0-hSu(p+vec2(e,0.)))/e,1.,(h0-hSu(p+vec2(0.,e)))/e)),V=normalize(cameraPosition-vW);
 float nv=max(dot(N,V),.0),F=.02+.98*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.y=abs(R.y);
 /* köpük: gövdenin çevresi, göğsün önü, arkadaki iz, duvar dibi */
 float r=length(p),da=mod(atan(p.y,p.x)-uAt.x+9.42478,6.28318)-3.14159,s=da*uAt.y,b9=r-uAt.y,dg=length(vec2(s-clamp(s,-.98,.66),b9))-.285,bh=max(0.,-s-.6);
 float k1=gur10(p*9.+vec2(uZ*.6,-uZ*.4)),k2=gur10(p*27.-uZ*.7),k3=gur10(p*3.3+uZ*.2),kn=k1*.55+k2*.45;
 float kp=uAt.z*(smoothstep(.15,.0,dg+(k1-.5)*.20)*.70+smoothstep(.50,.0,length(vec2(s-.92,b9))-.10)*.60+exp(-bh*.62)*step(.001,bh)*smoothstep(.30+bh*.13,.0,abs(b9))*.62);kp=max(kp,.26*smoothstep(.10,.0,min(${H.dis.toFixed(2)}-r,r-${H.ic.toFixed(2)})));
 float ko=smoothstep(.50,.80,kn*.62+kp*.62)*smoothstep(.02,.22,kp);
 vec3 tu=vec3(.020,.225,.250)*mix(.72,1.15,k3);
#ifdef SADE
 vec3 gk=mix(uUf,uTe,smoothstep(.02,.55,R.y));vec3 c=mix(tu*1.15,gk,F);float al=clamp(mix(.60,1.,F)+ko,0.,1.);
#else
 vec4 y=mY*vec4(vW,1.);vec3 gk=texture2D(tY,y.xy/y.w+N.xz*vec2(.060,.045),1.2).rgb;vec2 sc=gl_FragCoord.xy/uBoy,sk=sc+N.xz*vec2(.045,.030);float zs=gl_FragCoord.z*2.-1.,zw=2.*uYK.x*uYK.y/(uYK.y+uYK.x-zs*(uYK.y-uYK.x)),z9=uz(sk);if(z9<zw){sk=sc;z9=uz(sc);}
 float d=max(0.,z9-zw);vec3 dp=texture2D(tK,sk).rgb;vec3 c=dp*exp(-d*vec3(.62,.135,.105))+tu*(1.-exp(-d*.36));c=mix(c,gk,F);float al=1.;
#endif
 float gl=max(dot(R,uGun),0.);c+=uGr*vec3(1.,.93,.80)*(pow(gl,420.)*15.+pow(gl,60.)*.30);
 c=mix(c,vec3(.80,.88,.90)*mix(.80,1.12,k2)*(uGr>.5?1.:.62),ko*.90);
 gl_FragColor=vec4(c,al);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});m.extensions={};
   const L=[],n=mobil?10:22;for(let j=0;j<=n;j++)L.push([kar(H.ic,H.dis,j/n),0]);q.su=put(dilim(L,0,2*pi,mobil?120:260,1,1,true),m,0,H.su,0);const L2=[];for(let j=0;j<=8;j++)L2.push([kar(H.dis,H.ramD-(-H.su)/egim*(H.ramD-H.dis)+.04,j/8),0]);q.su2=put(dilim(L2,a1,a2,12,1,1,true),m,0,H.su,0);q.su.renderOrder=q.su2.renderOrder=5;q.sakla=[q.su,q.su2];if(!mobil){q.ay=ayna(q,H.su);q.al=altResim(q)}}
  /* sıçrayan damlalar */
  {const N=mobil?70:190,g=new T.BufferGeometry;g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*3).fill(-9),3));q.dam=new T.Points(g,damMal(q,.026,.80));q.dam.frustumCulled=false;q.dam.renderOrder=6;sc.add(q.dam);q.damL=Array.from({length:N},()=>({t:9,s:.5}));q.sakla.push(q.dam)}
  q.se=[seyisKur(q),seyisKur(q)];q.ipler=[ip(q,.0095,0xe6dfca),ip(q,.0095,0xe6dfca)];{/* soğukta ısıtılmış su buğulanır */const so=isi9(G.day,o.sehir);if(so<15){const R=q.rr;q.bug=bugu(q,70,yag?.5:.62*Math.min(1,(17-so)/8),()=>{const a=(q.th||0)+(R()-.45)*2.4,r=kar(H.ic+.3,H.dis-.3,R());return{x:Math.cos(a)*r,y:H.su+.05,z:Math.sin(a)*r,vx:.10+.08*R(),vy:.10+.16*R(),vz:-.05+.1*R(),s:3+R()*3,b:.7+R()*.8}});q.sakla.push(q.bug.M)}}
  YAGIS.ort(q,{kapali:q.kapali});return q}

 /* yüzen at: gövde burnu hafif yukarıda, bacaklar çapraz çiftler hâlinde kürek çeker */
 function yuzPoz(a,g,f,o={}){const w=2*pi,ek={gogus:.115+.012*Math.sin(2*w*f+.6),orta:-.03,boyun1:-.42+.030*Math.sin(2*w*f),boyun2:-.10,boyun3:.06,kafa:.56-.025*Math.sin(2*w*f+.3),cene:-.07-.05*Math.max(0,Math.sin(g*5.4)),kulakL:-.30+.18*Math.sin(g*1.7),kulakR:-.30+.18*Math.sin(g*1.3+1),kuyruk1:-.78,kuyruk2:-.26,kuyruk3:.02,kuyruk4:.16,kuyruk5:.14,kuyruk6:.08};
  for(const [s,p] of [['L',0],['R',.5]]){const u=(f+p)*w,i=Math.sin(u),c=Math.cos(u);ek['kurek'+s]=.05+.10*i;ek['kol'+s]=.12+.22*i;ek['onkol'+s]=.50+.62*i;ek['oincik'+s]=-.95-.72*c+.10*i;ek['obilek'+s]=-.45-.30*c;const v=(f+p+.5)*w,j=Math.sin(v),d=Math.cos(v);ek['uyluk'+s]=.10+.34*j;ek['baldir'+s]=-.42-.34*d;ek['aincik'+s]=.42+.38*d;ek['abilek'+s]=-.10-.42*d}
  a.poz({faz:0,w:0,yur:0,t:g*.6,guc:0,ekle:ek,yan:{boyun1:.10+(o.bak||0)*.5,boyun2:.05,kafa:(o.bak||0),kuyruk1:.20*Math.sin(w*f),kuyruk2:.25*Math.sin(w*f-.8),kuyruk3:.25*Math.sin(w*f-1.6),kuyruk4:.2*Math.sin(w*f-2.4)},rul:{gogus:.028*Math.sin(w*f)}})}
 function kareHavuz(q,g,dt){
  const H=HV,s=q.sn!==undefined?q.sn:g-q.T0,{T,V}=q,h9=H.hiz,a=q.a0+h9*s,f=s*1.02,R=q.rr;q.uZ.value=g;q.uAt.value.x=a;q.th=a;
  const o=q.at,yk=(r,b)=>[Math.cos(b)*r,Math.sin(b)*r],[x,z]=yk(H.yol,a);yuzPoz(o.a,g,f,{bak:.10*Math.sin(s*.5)});o.k.position.set(x,H.su-1.515+.018*Math.sin(4*pi*f+.9),z);o.k.rotation.y=-a;o.k.updateMatrixWorld(true);
  {const U=o.a.parca[0].material.userData.u.uIsl.value;U.set(1,-9,1.60,0)}
  /* seyisler: biri adada, biri güvertede; ipin ucu elde */
  const C=o.a.noktaTasi.bind(o.a),gem=S9=>{const p=q.S.H.gem.L;return V(...C('cene',[S9*Math.abs(p[0]),p[1],p[2]])).applyMatrix4(o.a.kok.matrixWorld)},E=[[7.05,a-.17,1],[1.72,a+.16,-1]];
  E.forEach(([r,b,yn],i)=>{const y=q.se[i],[X,Z]=yk(r,b),hz=h9*r,sl=i?.62:1.30;y.K.position.set(X,0,Z);y.K.rotation.y=-b;const el=i?null:[-.34,1.10,.30],so=i?[.30,1.14,.30]:null;y.s.poz({faz:s*hz/sl+i*.3,t:g,sl,sagEl:el,solEl:so,bak:i?.75:-.55});y.K.updateMatrixWorld(true);const av=y.s.avuc[i?'L':'R'];if(av)q.ipler[i].ciz(gem(i?-1:1),V(...av).applyMatrix4(y.K.matrixWorld),i?.10:.16)});
  /* sıçrama: ön ayaklar göğsün önünde suyu iter */
  {const p=q.dam.geometry.attributes.position,L=q.damL;for(let i=0;i<L.length;i++){const d=L[i];d.t+=dt||.016;if(d.t>d.s){const v=R(),on=v<.72,ph=Math.sin(2*pi*f*1+(i%2?pi:0));if(ph<.1&&R()<.7){p.setY(i,-9);continue}const w=V(...C(on?'gogus':'sagri',on?[(i%2?1:-1)*(.27+R()*.20),1.50,.50+R()*.42]:[(R()-.5)*.6,1.50,-1.02-R()*.3])).applyMatrix4(o.a.kok.matrixWorld);Object.assign(d,{t:0,s:.35+R()*.45,x:w.x,y:H.su+.02,z:w.z});const b=a+pi/2,yn=(R()-.5)*1.7,h=.35+R()*.85;d.vx=Math.cos(b)*h*(on?1:.1)+Math.cos(a)*yn;d.vz=Math.sin(b)*h*(on?1:.1)+Math.sin(a)*yn;d.vy=(on?1.1:.6)+R()*1.5}const y=d.y+d.vy*d.t-4.9*d.t*d.t;if(y<H.su-.02)p.setY(i,-9);else p.setXYZ(i,d.x+d.vx*d.t,y,d.z+d.vz*d.t)}p.needsUpdate=true}
  if(q.bug)q.bug.ilerle(dt||.016);if(q.kisi)kisiDur(q,q.kisi,g);
  /* güneşin gölgesi atı izler */
  q.ana.target.position.set(x*.55,.2,z*.55);q.ana.position.copy(q.gunes).multiplyScalar(20).add(q.ana.target.position);
  /* kamera: önce önden yaklaşırken, sonra yandan, sonra baş yakın */
  const as=q.cam.aspect,dar=as<1.35,KM=(r,b,y,hr,hb,hy,fv)=>{const [X,Z]=yk(r,b),[bx,bz]=yk(hr,hb);return{x:X,y,z:Z,bx,by:hy,bz,f:fv}},dn=s%27,K0=dar?KM(9.4,a+.62,1.95,4.55,a+.04,.10,48):KM(9.2,a+.60,1.72,4.9,a+.05,.20,40),K1=dar?KM(9.9,a+.30,2.3,4.4,a+.02,.04,48):KM(9.5,a+.27,1.95,4.5,a+.02,.14,41),K2=dar?KM(7.3,a+.62,1.25,4.42,a+.28,.18,36):KM(7.4,a+.64,1.15,4.6,a+.25,.16,30);
  return q.kam?KM(q.kam[0],a+q.kam[1],q.kam[2],q.kam[3],a+q.kam[4],q.kam[5],q.kam[6]):Object.assign(dn<11?K0:dn<19?K1:K2,{no:dn<11?0:dn<19?1:2})}
 function kisiDur(q,y,g){const c=(g*.27)%1;y.I.dur({t:g,o:.4,gov:[.03*Math.sin(g*.4),-.02],bas:[.10*Math.sin(g*.5),.06],R:{h:[-.018,.965,.225],y:[-.8,-1,-.3],av:[.25,.1,-1],bil:-.15},L:{h:[.030,.985,.250],y:[.8,-1,-.3],av:[-.25,.1,-1],bil:-.15}});y.canli.kap.value=c<.045?Math.sin(c/.045*pi):0;y.canli.gul.value=.25}
 /* ter örtüsü: gövdenin kendi yüzeyinden kesilir, yanlarda karnı sarmaz, düz sarkar. Omurgaya bağlıdır, bacaklarla uzamaz */
 function ortuGeo(q){if(q.orG)return q.orG;const {T,S}=q,g=q.govG,P=g.attributes.position,N=g.attributes.normal,ix=g.index.array,n=P.count,W=new Float32Array(80),bn=z=>Math.max(0,Math.min(79,Math.round((z+1.4)/.04)));
  for(let i=0;i<n;i++){const y=P.getY(i),z=P.getZ(i);if(y>1.02&&y<1.50&&z>-1.3&&z<1.1){const b=bn(z);W[b]=Math.max(W[b],Math.abs(P.getX(i)))}}for(let t=0;t<4;t++){const e=W.slice();for(let i=1;i<79;i++)W[i]=Math.max(e[i],(e[i-1]+e[i+1])/2)}
  const p=new Float32Array(n*3),nn=new Float32Array(n*3),u=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4),bl=[S.ix.gogus,S.ix.orta,S.ix.sagri],ic=new Uint8Array(n);
  for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),s=x<0?-1:1,ax=Math.abs(x),nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i),k=1-ara(1.10,1.34,y),w=W[bn(z)]*1.0,on=ara(.56,.80,z),dal=.013*Math.sin(z*17+s*1.3)*ara(1.25,.95,y)+.006*Math.sin(z*41+s)*ara(1.2,.95,y),of=.020+.016*ara(1.45,1.2,y)*(ara(.10,.30,z)+ara(-.38,-.62,z));
   let X=kar(ax,Math.max(ax,w),k*(1-on))+Math.abs(nx)*of+dal*(1-on),a=kar(nx*s,1,k*.88*(1-on)),b=kar(ny,.05,k*.9*(1-on)),c=kar(nz,0,k*.85*(1-on))-dal*14*Math.cos(z*17)*.12;const l=Math.hypot(a,b,c)||1;p[3*i]=s*X;p[3*i+1]=y+ny*of*(1-k);p[3*i+2]=z+nz*of;nn[3*i]=s*a/l;nn[3*i+1]=b/l;nn[3*i+2]=c/l;u[3*i]=s*ax;u[3*i+1]=y;u[3*i+2]=z;
   ic[i]=(nx*s>.10||ny>.22||(z>.70&&nz>.25))&&y>.80&&z<1.12?1:0;const f=ara(-.05,.36,z),r=ara(-.22,-.62,z);for(let j=0;j<3;j++){si[4*i+j]=bl[j];sw[4*i+j]=[f,1-f-r,r][j]}}
  const o=[];for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2];if(ic[a]&&ic[b]&&ic[c])o.push(a,b,c)}const G9=new T.BufferGeometry;G9.setAttribute('position',new T.BufferAttribute(p,3));G9.setAttribute('normal',new T.BufferAttribute(nn,3));G9.setAttribute('aDin',new T.BufferAttribute(u,3));G9.setAttribute('skinIndex',new T.BufferAttribute(si,4));G9.setAttribute('skinWeight',new T.BufferAttribute(sw,4));G9.setIndex(o);return q.orG=G9}
 function ortuTak(q,o,r1,r2,harf){const {T,golge}=q,c1=new T.Color(r1),c2=new T.Color(r2),t=q.tex(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.lineWidth=11;c.strokeStyle='#fff';c.beginPath();c.arc(128,128,112,0,7);c.stroke();c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='700 '+(harf.length>2?96:128)+'px "ATM Dar",Arial';c.fillText(harf,128,136)},{veri:true}),m=q.std(0xffffff,{roughness:.96,side:T.DoubleSide});m.envMapIntensity=.45;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{o1:{value:c1},o2:{value:c2},oT:{value:t}});s.vertexShader='attribute vec3 aDin;varying vec3 vDi;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDi=aDin;');
   s.fragmentShader='varying vec3 vDi;uniform vec3 o1,o2;uniform sampler2D oT;\n'+DM.GUR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 p=vDi;float ax=abs(p.x),d1=mix(.93,.50,smoothstep(1.10,1.64,p.y))-p.z,d2=p.y-mix(.925,1.10,smoothstep(.17,.06,ax)*smoothstep(.40,.58,p.z))-.010*sin(p.z*9.+1.),d3=max(ax-.075,p.y-1.40)+step(-.84,p.z),k=min(min(d1,d2),d3);if(k<0.)discard;
 float dk=gur10(vec2(p.z,p.y+p.x)*46.)*.5+gur10(vec2(p.z*1.7,p.y-p.x)*150.)*.5;vec3 c=o1;c=mix(c,o2,step(k,.050));c=mix(c,o1*.55,step(abs(k-.056),.004));
 vec2 u=vec2(.5-(p.z+.52)/.31*sign(p.x),.5+(p.y-1.225)/.31);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)c=mix(c,o2,texture2D(oT,u).a);
 float ky=smoothstep(.93,.90,abs(p.z-.86))*0.;diffuseColor.rgb=c*(.74+.36*dk);if(!gl_FrontFacing)diffuseColor.rgb*=.45;}`)};m.customProgramCacheKey=()=>'ter-ortu';const M=golge(o.a.takili(ortuGeo(q),m));o.ortu=M;return M}
 const harfler=()=>{const a=((G.kim&&G.kim.hara)||G.stable||'').replace(/HARASI|EKÜRİSİ|Harası|Ekürisi/g,'').trim().split(/\s+/).filter(Boolean);return(a.map(x=>x[0]).join('').slice(0,3)||'A').toLocaleUpperCase('tr-TR')};

 /* =============== YÜRÜYÜŞ MAKİNESİ =============== */
 const MK={ic:3.75,dis:5.95,yol:4.85,hiz:.318,kol:6}; /* hiz: rad/sn, 1,54 m/sn yürüyüş */
 function makine(kap,ku,D,o){
  const q=dis(kap,ku,D,o,{yon:-.72,el:.74,gen:8.6,cimY:-.05}),{T,sc,ren,mobil,golge,put,std,tex,rasgele,yag,kis,guz}=q,H=MK,n=mobil?7:12;q.tip='makine';ren.toneMappingExposure=yag?1.36:1.08;
  /* avlu ve kum yol */
  const zm=std(yag?0x7d7f86:0xd6cdc2,{map:DM.doku(q,D,'ahir-zemin'),normalMap:DM.doku(q,D,'ahir-zemin-n',1),roughness:yag?.35:.82});zm.envMapIntensity=yag?.9:.5;zm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vMapUv=y9.xz/1.7;vNormalMapUv=vMapUv;}')};zm.customProgramCacheKey=()=>'mk-zemin';
  {const g=new T.RingGeometry(H.dis+.06,12.2,72,1);g.rotateX(-pi/2);put(g,zm).receiveShadow=true;const k=new T.RingGeometry(H.ic-.10,H.dis+.10,mobil?72:120,4);k.rotateX(-pi/2);const m=std(0xffffff,{map:DM.doku(q,D,'kum9'),normalMap:DM.doku(q,D,'kumn9',1),roughness:.97});m.envMapIntensity=.4;m.userData.karAz=.60;
   m.onBeforeCompile=s=>{s.vertexShader='varying vec2 vY9;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vMapUv=y9.xz/1.5;vNormalMapUv=vMapUv;vY9=y9.xz;}');s.fragmentShader='varying vec2 vY9;\n'+DM.GUR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {float r=length(vY9),a=atan(vY9.y,vY9.x),iz=smoothstep(.75,.0,abs(r-${H.yol.toFixed(2)})),t=gur10(vec2(a*34.,r*7.))*.55+gur10(vec2(a*90.,r*17.))*.45;float l=dot(diffuseColor.rgb,vec3(.33))*4.4;diffuseColor.rgb=mix(vec3(1.),vec3(l),.75)*mix(vec3(.36,.265,.165),vec3(.225,.155,.090),clamp(iz*(.35+.75*t),0.,1.))*${yag?'.62':'1.'};}`)};m.customProgramCacheKey=()=>'mk-kum'+(yag?'y':'');put(k,m,0,.012,0).receiveShadow=true;
   const c=new T.CircleGeometry(H.ic-.06,60);c.rotateX(-pi/2);const e=DM.cim(q,D,{w:1,h:1,y:.012,kuru:kis?.5:.08,parlak:yag?1.1:1.5,nk:1});e.geometry.dispose();e.rotation.x=0;e.geometry=c}
  /* sabit çit: içte ve dışta galvaniz boru; dışta alt kısım ekürinin renginde levha; giriş kapısı */
  {const y=yigin(),l=yigin(),tk=yigin(),br=(R,h,a1,a2,r,N)=>{for(let i=0;i<N;i++){const a=kar(a1,a2,i/N),b=kar(a1,a2,(i+1)/N);cubuk(y,Math.cos(a)*R,h,Math.sin(a)*R,Math.cos(b)*R,h,Math.sin(b)*R,r,n)}},K=-.62,kg=.20;
   for(const [R,hs] of [[H.dis,[.64,1.03,1.42]],[H.ic,[.60,1.02,1.42]]]){const ds=R>5,a1=ds?K+kg:0,a2=ds?K-kg+2*pi:2*pi,N=mobil?48:84;for(const h of hs)br(R,h,a1,a2,h===hs.at(-1)?.034:.026,N);const M=ds?20:12;for(let i=0;i<=M;i++){const a=kar(a1,a2,i/M);if(!ds&&i===M)break;cubuk(y,Math.cos(a)*R,0,Math.sin(a)*R,Math.cos(a)*R,hs.at(-1)+(ds?.06:.04),Math.sin(a)*R,.042,n)}}
   {const N=mobil?40:72,a1=K+kg,a2=K-kg+2*pi;for(let i=0;i<N;i++){const a=kar(a1,a2,(i+.5)/N),w=(a2-a1)/N*H.dis*1.02;kutu(l,Math.cos(a)*(H.dis+.03),.26,Math.sin(a)*(H.dis+.03),.035,.44,w,{ry:-a,k:1})}}
   /* kapı kanadı */{const p=[K-kg+.01,K+kg-.01].map(a=>[Math.cos(a)*H.dis,Math.sin(a)*H.dis]);for(const h of [.20,.64,1.03,1.42])cubuk(y,p[0][0],h,p[0][1],p[1][0],h,p[1][1],.026,n);cubuk(y,p[0][0],.20,p[0][1],p[1][0],1.42,p[1][1],.022,n);for(const e of p)cubuk(y,e[0],.0,e[1],e[0],1.62,e[1],.045,n)}
   const mG=q.mG=std(0xb9c0c4,{metalness:.85,roughness:.38});golge(put(geo(T,y),mG));const h9={},c9=new T.Color(G.silk1||'#0f4a33');c9.getHSL(h9);golge(put(geo(T,l),std(new T.Color().setHSL(h9.h,Math.min(.8,h9.s),Math.max(.12,Math.min(.36,h9.l*.8))),{roughness:.55})))}
  /* dönen kısım: göbek, altı kol, asılı ızgaralar, halatlar */
  {const K=q.don=new T.Group;sc.add(K);const y=yigin(),b=yigin(),iz=[],R=H.dis-.12,yk=2.62;cubuk(y,0,yk-.35,0,0,4.05,0,.075,n+4);for(let i=0;i<H.kol;i++){const a=i/H.kol*2*pi,c=Math.cos(a),s=Math.sin(a),r0=.35;cubuk(y,c*r0,yk,s*r0,c*R,yk,s*R,.050,n);cubuk(y,c*r0,yk+.42,s*r0,c*(R-.5),yk+.06,s*(R-.5),.030,n);for(let j=1;j<5;j++){const r=r0+(R-r0)*j/5;cubuk(y,c*r,yk,s*r,c*(r-.32),yk+.40-.36*((r-r0)/(R-r0)),s*(r-.32),.018,n)}cubuk(b,0,3.98,0,c*(R-.1),yk+.05,s*(R-.1),.009,5);
     const a2=(i+1)/H.kol*2*pi;cubuk(y,c*(H.yol-.9),yk,s*(H.yol-.9),Math.cos(a2)*(H.yol-.9),yk,Math.sin(a2)*(H.yol-.9),.028,n);for(const r of [H.ic+.28,R-.30])cubuk(y,c*r,yk,s*r,c*r,2.02,s*r,.017,n)}
   golge(put(geo(T,y),q.mG,0,0,0,K));golge(put(geo(T,b),std(0x3a3f43,{metalness:.7,roughness:.4}),0,0,0,K));
   /* asılı ızgara: siyah kauçuk çerçeve, ince tel */
   const dr=yigin(),w=R-.30-(H.ic+.28),hh=1.42;for(const e of [-w/2,w/2])kutu(dr,e,-hh/2,0,.045,hh,.045,{k:1});for(const e of [0,-hh])kutu(dr,0,e,0,w+.045,.045,.045,{k:1});for(let i=1;i<12;i++)cubuk(dr,-w/2+w*i/12,0,0,-w/2+w*i/12,-hh,0,.0055,4);for(let i=1;i<11;i++)cubuk(dr,-w/2,-hh*i/11,0,w/2,-hh*i/11,0,.0055,4);const gd=geo(T,dr),md=std(0x1b1d1f,{roughness:.75});q.izg=[];for(let i=0;i<H.kol;i++){const a=i/H.kol*2*pi,m=golge(new T.Mesh(gd,md)),k=new T.Group;k.position.set(Math.cos(a)*(H.ic+R)/2,2.02,Math.sin(a)*(H.ic+R)/2);k.rotation.y=-a;k.add(m);K.add(k);q.izg.push(m)}
   /* göbek: beton kaide, motor kutusu */
   const g=yigin(),m=yigin();cubuk(g,0,0,0,0,.34,0,.62,24);cubuk(m,0,.3,0,0,2.3,0,.13,20);kutu(m,0,.80,0,.52,.78,.52,{k:1});cubuk(m,0,2.12,0,0,2.42,0,.36,24);{const c=new T.CircleGeometry(.62,24);c.rotateX(-pi/2);put(c,std(0xb9b6ae,{roughness:.9}),0,.341,0).receiveShadow=true;const e=new T.CircleGeometry(.36,24);e.rotateX(-pi/2);put(e,std(0x20262b,{roughness:.5}),0,2.421,0)}golge(put(geo(T,g),std(0xb9b6ae,{roughness:.9})));golge(put(geo(T,m),std(0x2a4a3e,{metalness:.3,roughness:.5})))}
  /* kumanda kutusu */
  {const a=-.30,x=Math.cos(a)*6.75,z=Math.sin(a)*6.75,y=yigin(),k=new T.Group;cubuk(y,0,0,0,0,1.0,0,.035,10);kutu(y,0,1.22,0,.40,.50,.18,{k:1});k.add(golge(new T.Mesh(geo(T,y),std(0xd5d9d8,{metalness:.2,roughness:.5}))));const e=new T.Mesh(new T.PlaneGeometry(.34,.44),std(0xffffff,{roughness:.4,map:tex(192,248,(c,w,h)=>{c.fillStyle='#1b2226';c.fillRect(0,0,w,h);c.fillStyle='#0b2c1a';c.fillRect(18,18,w-36,72);c.fillStyle='#57f08a';c.font='700 50px "ATM Dar",Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('5,5 km/s',w/2,57);for(const [x,y,r] of [[52,140,'#2fae4f'],[140,140,'#d6a11c'],[96,200,'#c8241c']]){c.fillStyle=r;c.beginPath();c.arc(x,y,24,0,7);c.fill();c.fillStyle='rgba(255,255,255,.3)';c.beginPath();c.arc(x-7,y-8,9,0,7);c.fill()}})}));e.position.set(0,1.22,.092);k.add(e);k.position.set(x,0,z);k.rotation.y=.5;sc.add(k)}
  bina(q,D,'YÜRÜYÜŞ MAKİNESİ');agaclar(q,D,-.62);
  {const y=yigin(),b=yigin();for(const [x,z,r] of [[7.6,3.6,.9],[-8.2,-2.6,1.8]]){for(const e of [-.2,-.07,.06,.19])kutu(y,x+Math.sin(r)*e,.46,z+Math.cos(r)*e,1.7,.035,.105,{ry:r,k:1.3});for(const e of [-.62,.62])kutu(b,x+Math.cos(r)*e,.22,z-Math.sin(r)*e,.06,.44,.42,{ry:r,k:1})}golge(put(geo(T,y),std(0xb98c5e,{map:DM.doku(q,D,'ahir-sedir'),roughness:.6})));golge(put(geo(T,b),std(0x2b3034,{metalness:.5,roughness:.5})))}
  q.se=[seyisKur(q)];YAGIS.ort(q,{kapali:q.kapali});return q}
 function kareMakine(q,g,dt){
  const H=MK,s=q.sn!==undefined?q.sn:g-q.T0,a=q.a0+H.hiz*s,yk=(r,b)=>[Math.cos(b)*r,Math.sin(b)*r];q.don.rotation.y=-(q.a0+H.hiz*s)+pi/H.kol; /* ızgaralar atların arasına düşer */
  q.izg.forEach((m,i)=>m.rotation.x=.05*Math.sin(s*1.7+i*1.4)+.04);
  q.L.forEach((o,k)=>{const b=a-o.bol*2*pi/H.kol,[x,z]=yk(H.yol+.10*Math.sin(s*.31+k*2),b),y=o.r,ol=o.a.olc||1;o.a.poz({faz:s*H.hiz*H.yol/(1.86*ol)+k*.37,w:0,yur:1,t:g+k*3,guc:0,ekle:{boyun1:-.10+.04*Math.sin(s*.4+k),kafa:.03,kulakL:.12*Math.sin(g*1.3+k),kulakR:.12*Math.sin(g*1.1+k*2)},yan:{boyun1:.10+.10*Math.sin(s*.23+k*1.7),boyun2:.05,kafa:.10*Math.sin(s*.31+k)}});o.k.position.set(x,0,z);o.k.rotation.y=-b});
  {const y=q.se[0],[x,z]=yk(6.95,-.47);y.K.position.set(x,0,z);y.K.rotation.y=-pi/2+.47-.2;y.s.dur({t:g,o:1.4,gov:[.05*Math.sin(g*.3),-.02],bas:[.35*Math.sin(s*.4),.05],R:{h:[-.16,1.18,.34],y:[-.8,-1,-.3],av:[.3,-.7,.2]},L:{h:[.05,1.10,.28],y:[.8,-1,-.3],av:[-.4,-.6,.2]}})}
  if(q.kisi)kisiDur(q,q.kisi,g);
  const as=q.cam.aspect,dar=as<1.35,KM=(r,b,y,hr,hb,hy,f)=>{const [X,Z]=yk(r,b),[bx,bz]=yk(hr,hb);return{x:X,y,z:Z,bx,by:hy,bz,f}},dn=s%30,K0=dar?KM(9.7,a+.42,1.85,4.7,a+.05,1.05,46):KM(9.5,a+.42,1.75,4.9,a+.04,1.15,37),K1=dar?KM(12.6,1.18,3.1,0,0,1.25,56):KM(12.4,1.16,2.9,0,0,1.30,48),K2=dar?KM(1.15,a-.55,1.75,4.9,a+.04,1.12,62):KM(1.1,a-.55,1.72,4.9,a+.06,1.16,52);
  return q.kam?KM(q.kam[0],a+q.kam[1],q.kam[2],q.kam[3],a+q.kam[4],q.kam[5],q.kam[6]):Object.assign(dn<13?K0:dn<21?K1:K2,{no:dn<13?0:dn<21?1:2,kes:1})}

 /* =============== YIKAMA YERİ =============== */
 /* gövdenin yan yüzeyi: (z,y) -> dinlenme duruşunda [x,y,z] ve dışa bakan yön; ince bir ızgarada bir kez aranır */
 function yuzey(q){if(q.yzG)return q.yzG;const g=q.govG,P=g.attributes.position,N=g.attributes.normal,NZ=36,NY=20,z0=-1.05,z1=1.45,y0=.55,y1=1.95,X=new Float32Array(NZ*NY).fill(-1),M=new Array(NZ*NY);for(let i=0;i<P.count;i++){const x=P.getX(i);if(x<.02)continue;const a=Math.round((P.getZ(i)-z0)/(z1-z0)*(NZ-1)),b=Math.round((P.getY(i)-y0)/(y1-y0)*(NY-1));if(a<0||b<0||a>=NZ||b>=NY)continue;const k=a*NY+b;if(x>X[k]){X[k]=x;M[k]=[N.getX(i),N.getY(i),N.getZ(i)]}}
  for(let t=0;t<6;t++)for(let a=0;a<NZ;a++)for(let b=0;b<NY;b++){const k=a*NY+b;if(X[k]<0){let s=0,n=0;for(const [c,e] of [[1,0],[-1,0],[0,1],[0,-1]]){const A9=a+c,B9=b+e;if(A9>=0&&B9>=0&&A9<NZ&&B9<NY&&X[A9*NY+B9]>0){s+=X[A9*NY+B9];n++}}if(n){X[k]=s/n;M[k]=[.95,.1,0]}}}
  return q.yzG=(z,y)=>{const u=Math.max(0,Math.min(NZ-1.001,(z-z0)/(z1-z0)*(NZ-1))),v=Math.max(0,Math.min(NY-1.001,(y-y0)/(y1-y0)*(NY-1))),a=Math.floor(u),b=Math.floor(v),f=u-a,h=v-b,X9=(i,j)=>Math.max(0,X[i*NY+j]);return{p:[X9(a,b)*(1-f)*(1-h)+X9(a+1,b)*f*(1-h)+X9(a,b+1)*(1-f)*h+X9(a+1,b+1)*f*h,y,z],n:M[Math.round(u)*NY+Math.round(v)]||[1,0,0]}}}
 /* su çizgileri: hız yönünde uzayan ince parçalar */
 function serpinti(q,N){const {T,sc}=q,g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);const a=new T.InstancedBufferAttribute(new Float32Array(N*4),4),v=new T.InstancedBufferAttribute(new Float32Array(N*4),4);a.usage=v.usage=T.DynamicDrawUsage;g.setAttribute('a9',a);g.setAttribute('v9',v);g.instanceCount=N;
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{uR:{value:new T.Color(q.yag?0xb9c6cf:0xf3fbff)}},vertexShader:'attribute vec4 a9,v9;varying vec3 vU;void main(){vec3 e=v9.xyz;float l=max(length(e),1e-4);e/=l;vec3 b=normalize(cameraPosition-a9.xyz),s=normalize(cross(e,b));vec3 p=a9.xyz+e*position.y*max(a9.w*2.4,l*.021)+s*position.x*a9.w;vU=vec3(position.xy*2.,v9.w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'uniform vec3 uR;varying vec3 vU;void main(){float r=max(0.,1.-dot(vU.xy,vU.xy));float a=pow(r,.8)*vU.z;if(a<.01)discard;gl_FragColor=vec4(uR*(.72+.5*smoothstep(.2,.9,r)),a);\n#include <colorspace_fragment>\n}'});const M=new T.Mesh(g,m);M.frustumCulled=false;M.renderOrder=7;sc.add(M);return{M,a,v,N,yaz(i,x,y,z,b,vx,vy,vz,al){a.setXYZW(i,x,y,z,b);v.setXYZW(i,vx,vy,vz,al)},bit(){a.needsUpdate=v.needsUpdate=true}}}
 function yika(kap,ku,D,o){
  const q=dis(kap,ku,D,o,{yon:-1.12,el:.80,gen:5.2,cimY:-.05}),{T,sc,ren,mobil,golge,put,std,tex,rasgele,yag,kis,guz,V}=q;q.tip='yika';YAGIS.kur(q,{sehir:o.sehir,kutu:[16,8,14],alan:[-5,5,-3,4]});ren.toneMappingExposure=yag?1.36:1.10;const uZ=q.uZ={value:0};
  /* beton zemin: ıslak, üstünde ince su; su halkaları ve atın yansıması */
  {const m=q.zeM=std(0xffffff,{roughness:.8,map:tex(1024,1024,(c,w,h)=>{const r=rasgele(83);c.fillStyle='#b4b2ab';c.fillRect(0,0,w,h);for(let i=0;i<900;i++){const x=r()*w,y=r()*h,k=20+r()*90,g=c.createRadialGradient(x,y,0,x,y,k),t=r();g.addColorStop(0,t<.5?'rgba(120,116,106,.10)':'rgba(214,212,204,.10)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(x-k,y-k,2*k,2*k)}for(let i=0;i<9000;i++){const t=r();c.fillStyle=t<.6?`rgba(80,78,72,${.10+r()*.25})`:`rgba(235,233,226,${.10+r()*.25})`;c.fillRect(r()*w,r()*h,1+r()*2.4,1+r()*2.4)}},{tekrar:[1,1]})}),U={uZ,tY:{value:null},mY:{value:new T.Matrix4},uYa:{value:mobil?0:1}};q.zeU=U;m.envMapIntensity=.8;
   m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);s.vertexShader='varying vec3 vY9;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vMapUv=y9.xz/3.1;vY9=y9.xyz;}');
    s.fragmentShader='varying vec3 vY9;uniform float uZ,uYa;uniform sampler2D tY;uniform mat4 mY;float sl9=0.,gl9=0.;vec2 dn9=vec2(0.);\n'+DM.GUR+`vec2 halka(vec2 p,float k,float t){vec2 c=floor(p*k),f=fract(p*k)-.5,o=vec2(0.);float h=h10(c+floor(t+h10(c)*7.)),e=fract(t+h10(c)*7.);vec2 m=(vec2(h10(c+h*3.1),h10(c+h*7.7+2.))-.5)*.5,d=f-m;float r=length(d),w=sin((r-e*.42)*46.)*smoothstep(.10,.0,abs(r-e*.42))*(1.-e)*step(.35,h);return d/max(r,.02)*w;}
`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 {vec2 p=vY9.xz;float de=max(abs(p.x),0.),ek=step(.985,fract(p.x/1.6+.5))+step(.985,fract(p.y/1.6+.5));diffuseColor.rgb*=1.-.45*min(1.,ek);float d=length(p*vec2(.42,.62));sl9=${yag?'1.':'smoothstep(1.55,.75,d+(gur10(p*1.7)-.5)*.55)'};gl9=sl9*smoothstep(.40,.62,gur10(p*1.05+7.)*.62+gur10(p*3.3)*.38+.16*smoothstep(1.,.2,d));diffuseColor.rgb*=mix(1.,.50,sl9);
 dn9=(halka(p,2.6,uZ*1.7)+halka(p+3.3,4.1,uZ*2.1)*.7)*smoothstep(1.3,.2,d)+.10*vec2(gur10(p*9.+uZ*1.3)-.5,gur10(p*9.+5.-uZ*1.1)-.5);}`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.42,.10,gl9),sl9);').replace('#include <opaque_fragment>',`{vec3 V9=normalize(cameraPosition-vY9);float F=.03+.97*pow(1.-max(V9.y,0.),5.);if(uYa>.5){vec4 y=mY*vec4(vY9,1.);vec2 u=y.xy/y.w+dn9*.035*gl9;vec3 r9=texture2D(tY,u,mix(3.4,.6,gl9)).rgb;outgoingLight=mix(outgoingLight,r9,clamp(F*1.35*mix(.45,1.,gl9)*sl9,0.,.92));}}
#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'yk-zemin'+(yag?'y':'');m.userData.karAz=9;const p=new T.PlaneGeometry(9.6,6.6);p.rotateX(-pi/2);q.zemin=put(p,m,0,0,.55);q.zemin.receiveShadow=true;q.sakla=[q.zemin];if(!mobil)q.ay=ayna(q,.0)}
  /* bordür, ızgaralı oluk */
  {const y=yigin(),k=yigin();kutu(y,0,.03,3.92,9.9,.14,.16,{k:1});for(const e of [-1,1])kutu(y,e*4.88,.03,.55,.16,.14,6.76,{k:1});golge(put(geo(T,y),std(0xd6d4cc,{roughness:.8})));{const c=yigin();kutu(c,0,.003,-.02,2.60,.004,.40,{k:1});put(geo(T,c),std(0x0d1012,{roughness:.6}))}for(let i=0;i<54;i++)kutu(k,-1.245+i*.047,.010,-.02,.020,.016,.32,{k:1});for(const e of [-.185,.185])kutu(k,0,.011,-.02+e,2.60,.020,.035,{k:1});for(const e of [-1.285,1.285])kutu(k,e,.011,-.02,.035,.020,.40,{k:1});golge(put(geo(T,k),std(0x3b4043,{metalness:.7,roughness:.45})))}
  /* arka duvar: altta mavi beyaz fayans, üstte sıva; musluk, asılı hortum, levha */
  {const Z=-2.72,f=yigin(),s=yigin(),b=yigin(),m=yigin();kutu(f,0,.72,Z,9.8,1.44,.16,{k:1});kutu(s,0,2.10,Z-.01,9.8,1.34,.14,{k:2.2});kutu(b,0,1.47,Z+.02,9.86,.06,.20,{k:1});kutu(b,0,2.82,Z,10.1,.12,.36,{k:1});for(const e of [-1,1])kutu(b,e*4.95,1.40,Z,.24,2.80,.34,{k:1});
   const fy=tex(512,512,(c,w,h)=>{const r=rasgele(31),n=8,k=w/n;c.fillStyle='#c9d3d6';c.fillRect(0,0,w,h);for(let i=0;i<n;i++)for(let j=0;j<n;j++){const t=r()*10;c.fillStyle=j===0?`rgb(${22+t},${74+t},${122+t})`:`rgb(${232+t},${238+t},${238+t})`;c.fillRect(i*k+2,j*k+2,k-4,k-4)}},{tekrar:[1/1.44*.72*2,1/1.44]}),mf=std(0xffffff,{map:fy,roughness:.22});mf.envMapIntensity=.7;fy.repeat.set(1/1.44*1.0,1/1.44);golge(put(geo(T,f),mf));golge(put(geo(T,s),std(0xeee9dd,{roughness:.95})));golge(put(geo(T,b),std(0x1f4d38,{roughness:.55})));
   for(const x of [2.9,-3.3]){cubuk(m,x,.55,Z+.10,x,1.12,Z+.10,.017,8);cubuk(m,x,1.12,Z+.10,x,1.12,Z+.22,.017,8);cubuk(m,x,1.12,Z+.21,x,1.03,Z+.23,.015,8);cubuk(m,x-.05,1.19,Z+.13,x+.05,1.19,Z+.13,.010,8)}golge(put(geo(T,m),std(0xc7cbcc,{metalness:.95,roughness:.25})));
   {const g=new T.TorusGeometry(.24,.016,8,40);for(let i=0;i<5;i++){const h=golge(put(g,std(0x2f7d46,{roughness:.55}),-3.3+(i-2)*.012,.92-i*.012,Z+.13+i*.034));h.rotation.z=i*.5;h.scale.set(1+.04*i,1.08+.03*i,1)}}
   const lv=tex(1024,190,(c,w,h)=>{c.fillStyle='#123a5c';c.fillRect(0,0,w,h);c.strokeStyle='#fff';c.lineWidth=6;c.strokeRect(14,14,w-28,h-28);c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.font='700 108px "ATM Dar",Arial';c.fillText('YIKAMA YERİ',w/2,h*.54)});golge(put(new T.PlaneGeometry(2.5,.46),std(0xffffff,{map:lv,roughness:.5}),1.35,2.30,Z+.075),false)}
  /* kova, sünger rafı, süpürge */
  {const k=new T.LatheGeometry([[0,.0],[.115,.0],[.155,.29],[.165,.30],[.158,.31],[.145,.29],[.108,.02],[0,.02]].map(e=>new T.Vector2(...e)),28);for(const [x,z,r] of [[2.62,-1.35,0x1c5aa0],[3.05,-1.55,0xb3261e]]){const b=golge(put(k,std(r,{roughness:.45,side:T.DoubleSide}),x,.0,z));const c=new T.CircleGeometry(.146,24);c.rotateX(-pi/2);put(c,std(0xb9cdd2,{roughness:.05,metalness:.1}),x,.25,z)}const y=yigin();cubuk(y,3.72,.02,-2.42,3.62,1.42,-2.60,.013,8);golge(put(geo(T,y),std(0xb08b5a,{roughness:.7})));const s=yigin();kutu(s,3.725,.07,-2.41,.40,.12,.07,{k:1});golge(put(geo(T,s),std(0x7a5a2c,{roughness:1})))}
  bina(q,D,'AHIRLAR');agaclar(q,D,9);
  /* insanlar: başını tutan ve yıkayan */
  q.se=[seyisKur(q),seyisKur(q)];const de=std(0x4a2a18,{roughness:.55});q.ip=golge(put(new T.CylinderGeometry(.0085,.0085,1,6),de),true,false);
  q.hor=ip(q,.0135,0x2f7d46,26);q.hor2=ip(q,.0135,0x2f7d46,26);
  {const k=q.tab=new T.Group,m=std(0x20262b,{roughness:.5}),s=std(0xc9cdd0,{metalness:1,roughness:.25});const a=golge(new T.Mesh(new T.CylinderGeometry(.015,.013,.15,14),m));a.rotation.x=pi/2;k.add(a);const b=golge(new T.Mesh(new T.CylinderGeometry(.022,.016,.05,16),s));b.rotation.x=pi/2;b.position.z=.095;k.add(b);const c=golge(new T.Mesh(new T.BoxGeometry(.018,.085,.028),m));c.position.set(0,-.045,-.03);k.add(c);sc.add(k)}
  /* ter bıçağı: kavisli alüminyum ağız, ahşap sap */
  {const k=q.bic=new T.Group,s=std(0xdfe3e5,{metalness:.9,roughness:.25,side:T.DoubleSide});const e=new T.TorusGeometry(.105,.011,8,26,2.3);const a=golge(new T.Mesh(e,s));a.rotation.set(0,pi/2,0);a.position.set(0,-.115,.02);k.add(a);const f=golge(new T.Mesh(new T.CylinderGeometry(.106,.106,.034,26,1,true,-.42,2.3),s));f.rotation.set(0,0,pi/2);f.position.copy(a.position);k.add(f);const b=golge(new T.Mesh(new T.CylinderGeometry(.013,.015,.15,12),std(0x7a4a26,{roughness:.5})));b.position.set(0,.02,0);k.add(b);k.visible=false;sc.add(k)}
  q.sr=serpinti(q,mobil?260:820);q.srL=Array.from({length:q.sr.N},(_,i)=>({t:9,s:0,c:i/q.sr.N}));const R=q.rr,so=isi9(G.day,o.sehir);
  q.bug=bugu(q,54,(yag?.42:.36)+(so<14?.22:0),()=>{const o9=q.at;if(!o9)return null;const f=R(),w=V(...o9.a.noktaTasi(f<.4?'boyun1':'orta',f<.4?[(R()-.5)*.2,1.62+R()*.2,.55+R()*.5]:[(R()-.5)*.35,1.42,-.8+R()*1.2])).applyMatrix4(o9.a.kok.matrixWorld);return{x:w.x,y:w.y,z:w.z,vx:.05+.08*R(),vy:.20+.22*R(),vz:-.02+.05*R(),s:1.7+R()*1.8,b:.42+R()*.5}});
  q.pus=bugu(q,mobil?26:64,.55,()=>{const h=q.carp;if(!h||q.su9<.1)return null;return{x:h.x+(R()-.5)*.22,y:h.y+(R()-.5)*.20,z:h.z+.03,vx:(R()-.3)*.5,vy:.05+R()*.55,vz:.15+R()*.6,s:.35+R()*.55,b:.16+R()*.26}});q.sakla.push(q.sr.M,q.bug.M,q.pus.M);YAGIS.ort(q,{kapali:q.kapali});return q}
 /* suyun değdiği yer: (0-1) boyundan sağrıya, inip çıkarak */
 const YKS={su:13.2,gec:14.6,bic:23.0,son:24.4};
 function kareYika(q,g,dt){
  const {T,V}=q,s0=q.sn!==undefined?q.sn:g-q.T0,s=s0%YKS.son,ilk=s0<YKS.son,o=q.at,Z=YKS,R=q.rr,P=yuzey(q),a=o.a;q.uZ.value=g;const su=ara(.5,.9,s)*(1-ara(Z.su-.3,Z.su,s)),bic=ara(Z.gec-.2,Z.gec+.4,s)*(1-ara(Z.bic-.3,Z.bic+.2,s));
  /* at: rahat durur, su boynuna gelince başını kaldırır, ara sıra silkinir */
  const u9=Math.min(1,Math.max(0,(s-.6)/9.2)),tz=s<9.8?kar(1.12,-.88,u9):kar(-.88,.55,(s-9.8)/3.4),ty=(tz>.62?1.62+.16*(tz-.62):1.24)+(tz>.62?.17:.24)*Math.sin(s*2.7),bk=ara(1.0,.55,tz)*0,ens=Math.max(0,tz-.6)*su;
  a.poz({faz:.22,w:0,yur:.24,t:g,guc:0,ter:0,ekle:{boyun1:.05*Math.sin(g*.5)+.10*ens,boyun2:.05*ens,kafa:-.10*ens+.05*Math.sin(g*.8),cene:-.05*Math.max(0,Math.sin(g*4.6)),kulakL:-.35*ens+.15*Math.sin(g*1.9),kulakR:-.35*ens+.15*Math.sin(g*1.5+1)},yan:{boyun1:-.10*ens+.04*Math.sin(g*.33),boyun2:-.08*ens,kafa:-.14*ens+.08*Math.sin(g*.41),kuyruk1:.10*Math.sin(g*1.3),kuyruk2:.22*Math.max(0,Math.sin(g*.7))*Math.sin(g*2.6),kuyruk3:.22*Math.max(0,Math.sin(g*.7))*Math.sin(g*2.6-.5),kuyruk4:.2*Math.max(0,Math.sin(g*.7))*Math.sin(g*2.6-1)}});o.k.position.set(0,0,0);o.k.updateMatrixWorld(true);
  {const U=a.parca[0].material.userData.u.uIsl.value;U.set(1,ilk?kar(1.55,-1.6,Math.min(1,Math.max(0,(s-.6)/9.4))):-9,9,g*(su>.02||bic>.02?1:.25))}
  const yr=(p,n='orta')=>V(...a.noktaTasi(n,p)).applyMatrix4(a.kok.matrixWorld),kem=z=>z>.72?'boyun1':z>.25?'gogus':z>-.35?'orta':'sagri';
  /* yuları tutan */
  {const K=q.se[0];K.K.position.set(-2.02,0,.42);K.K.rotation.y=pi/2+.40;K.s.dur({t:g,o:2.2,gov:[.04,.01],bas:[-.10+.10*Math.sin(g*.4),.02],R:{h:[-.05,1.24,.42],y:[-.7,-1,-.3],av:[.5,-.6,0]},L:{h:[.13,1.02,.35],y:[.7,-1,-.3],av:[-.6,-.5,0]}});K.K.updateMatrixWorld(true);q.b9.set(...a.noktaTasi('cene',q.S.H.gem.L)).applyMatrix4(a.kok.matrixWorld);q.e9.set(...K.s.avuc.R).applyMatrix4(K.K.matrixWorld);q.kay9(q.ip,q.b9,q.e9)}
  /* yıkayan: suyu tutar, sonra ter bıçağıyla suyu sıyırır */
  {const K=q.se[1],hz=kar(tz,.35,.25),yp=ara(Z.su,Z.gec,s)*(1-ara(Z.bic,Z.son,s)),bz=(s-Z.gec)/(Z.bic-Z.gec),kc=Math.max(0,Math.min(3.999,bz*4)),ks=Math.floor(kc),ki=kc-ks,vz=kar(.30,-.62,ks/3)-.36*yum(Math.min(1,ki/.62)),vy=kar(1.42,1.08,yum(Math.min(1,ki/.62)))+.0,kl=ki>.62?Math.sin((ki-.62)/.38*pi):0;
   const px=kar(-hz*.42+1.0,.62-kar(.30,-.62,Math.min(1,bz*1.05))*.9-.42,yp),pz=kar(1.82,.86,yp);K.K.position.set(px,0,pz);const hd=yp<.5?yr(P(tz,ty).p,kem(tz)):yr(P(vz,vy).p,kem(vz)),yaw=Math.atan2(hd.x-px,hd.z-pz);if(q.yw===undefined||q.sn!==undefined)q.yw=yaw;q.yw+=(yaw-q.yw)*Math.min(1,(dt||.016)*5);K.K.rotation.y=q.yw;K.K.updateMatrixWorld(true);
   const ye=v=>K.K.worldToLocal(V().copy(v)).toArray(),hL=ye(hd),uz=Math.hypot(hL[0],hL[2]);
   const e1=[-.10,1.16+(hL[1]-1.2)*.22,.46],pB=P(vz,vy),e2=ye(yr([pB.p[0]+.045+.16*kl,pB.p[1],pB.p[2]],kem(vz))),el=e1.map((x,i)=>kar(x,e2[i],yp)),al=Math.sin(pi*yp)*.0;
   K.s.dur({t:g,o:.7,gov:[0,-.04-.10*yp],bas:[0,Math.max(-.38,Math.min(.10,(hL[1]-1.45)*.38))],R:{h:[el[0],el[1]-al,el[2]],y:[-.7,-1,-.3],av:yp<.5?[.4,-.5,.3]:[.1,-.2,1]},L:{h:yp<.5?[el[0]+.16,el[1]-.13,el[2]-.16]:[.20,1.02,.26],y:[.8,-1,-.2],av:yp<.5?[-.3,.3,.4]:[-.5,-.5,.2]}});K.K.updateMatrixWorld(true);
   const av=V(...K.s.avuc.R).applyMatrix4(K.K.matrixWorld);q.tab.visible=yp<.5;q.bic.visible=yp>=.5;q.tab.position.copy(av);const yo=V().subVectors(hd,av);yo.y+=.10;yo.normalize();q.tab.quaternion.setFromUnitVectors(V(0,0,1),yo);q.bic.position.copy(av);q.bic.rotation.set(.2,q.yw,0);
   /* hortum: musluktan yere, yerden ele */
   const yer=V(kar(px,1.9,.6),.016,kar(pz,1.3,.3)+.25),ms=V(2.9,.015,-2.42);q.hor2.ciz(ms,yer,-.0);const son=yp<.5?av.clone().addScaledVector(yo,-.09):V(px+.55,.018,pz+.35);q.hor.ciz(yer,son,yp<.5?.32:0);
   /* su: ağızdan gövdeye, oradan sıçrar ve süzülür */
   const agz=av.clone().addScaledVector(yo,.12),L=q.srL,D9=q.sr,hx=V();for(let i=0;i<L.length;i++){const p=L[i],jet=p.c<.46,dam=p.c>.80;p.t+=dt||.016;
    if(p.t>p.s){p.t=0;if(jet){if(su<.05){p.s=.1;D9.yaz(i,0,-9,0,0,0,1,0,0);p.y=0;continue}const dl=.10,q1=Math.max(-1,Math.min(1.3,tz+(R()-.5)*.30)),q2=ty+(R()-.5)*.26,h=yr(P(q1,q2).p,kem(q1));p.x0=agz.x+(R()-.5)*.02;p.y0=agz.y+(R()-.5)*.02;p.z0=agz.z;const T9=Math.hypot(h.x-p.x0,h.y-p.y0,h.z-p.z0)/9.5;p.vx=(h.x-p.x0)/T9;p.vy=(h.y-p.y0)/T9+4.9*T9;p.vz=(h.z-p.z0)/T9;p.s=T9;p.b=.0045+R()*R()*.0105;p.al=.28+.42*R();p.y=1;p.t=R()*T9}
     else if(!dam){/* sıçrayan */const ak=bic>.5&&kl<.05;if(su<.05&&!ak){p.s=.1;p.y=0;D9.yaz(i,0,-9,0,0,0,1,0,0);continue}const q1=ak?vz-.02:tz+(R()-.5)*.34,q2=ak?vy-.06:ty+(R()-.5)*.30,pt=P(q1,q2),h=yr(pt.p,kem(q1));p.x0=h.x;p.y0=h.y;p.z0=h.z+.02;const k=ak?.25:1;p.vx=(R()-.5)*2.6*k;p.vy=(ak?.1:.5+R()*1.9)*k;p.vz=(.35+R()*1.7)*k;p.s=.30+R()*.34;p.b=.0035+R()*R()*.010;p.al=.45+.4*R();p.y=1;p.t=ak?R()*.25:0}
     else{/* karından ve bacaktan damlayan */if(s0<1.6){p.s=.2;p.y=0;D9.yaz(i,0,-9,0,0,0,1,0,0);continue}const b=R()<.7,zz=-.62+R()*1.15,h=yr(b?[(R()-.5)*.34,.93,zz]:[(R()<.5?-1:1)*.16,.72,R()<.5?.42:-.72],b?'orta':'sagri');p.x0=h.x;p.y0=h.y;p.z0=h.z;p.vx=p.vz=0;p.vy=0;p.s=Math.sqrt(2*Math.max(.05,h.y)/9.8);p.b=.004+R()*.005;p.al=.7;p.y=1;p.t=0}}
    if(!p.y)continue;const t=p.t;D9.yaz(i,p.x0+p.vx*t,Math.max(.01,p.y0+p.vy*t-4.9*t*t),p.z0+p.vz*t,p.b,p.vx,p.vy-9.8*t,p.vz,p.al*(jet?1:1-.5*t/p.s))}D9.bit();q.carp=yr(P(tz,ty).p,kem(tz));q.su9=su;q.pus.ilerle(dt||.016)}
  q.bug.ilerle(dt||.016);if(q.kisi)kisiDur(q,q.kisi,g);
  const dar=q.cam.aspect<1.35,KM=(x,y,z,bx,by,bz,f)=>({x,y,z,bx,by,bz,f}),dn=s;const no=dn<6?0:dn<Z.su?1:dn<Z.bic?2:0;return q.kam?KM(...q.kam):{...[dar?KM(-2.2,1.55,5.0,-.05,1.08,.2,50):KM(-2.4,1.50,5.0,.05,1.05,.2,38),dar?KM(1.9,1.9,4.6,.0,1.05,.2,48):KM(-.6,1.35,4.9,.15,1.08,.2,37),dar?KM(-1.6,1.6,3.6,.15,1.12,.1,42):KM(-1.7,1.55,3.6,.15,1.15,.1,34)][no],no}}

 /* =============== NALBANT =============== */
 /* nal: U biçimli ağız, yivi ve çivi delikleri. Yer yüzü -y, ön uç +z. tip: duz, cim (topukta iki mahmuz), kum (önde set), agir (dört mahmuz) */
 function nalKur(q,tip,civi){const {T,std,golge}=q,k=new T.Group,N=46,A9=2.42,w=.0605,b=.067,H9=.0085,ps=[],ix=[],yol=t=>{const f=t*A9,s=Math.sin(f),c=Math.cos(f),g=1-.10*ara(1.5,A9,Math.abs(f));return[w*s*g*(1+.05*ara(.7,1.6,Math.abs(f))),b*c-.006]},en=t=>.0215-.0065*ara(.35,1,Math.abs(t)),
   kes=[[-.5,.18],[-.42,0],[.42,0],[.5,.18],[.5,.82],[.42,1],[-.42,1],[-.5,.82]],K=kes.length;
  for(let i=0;i<=N;i++){const t=-1+2*i/N,p=yol(t),p2=yol(Math.min(1,t+.01)),p1=yol(Math.max(-1,t-.01)),tx=p2[0]-p1[0],tz=p2[1]-p1[1],l=Math.hypot(tx,tz),nx=-tz/l,nz=tx/l,e=en(t)*(i===0||i===N?.62:1);for(const [u,v] of kes)ps.push(p[0]+nx*u*e,-v*H9,p[1]+nz*u*e);if(i)for(let j=0;j<K;j++){const a=(i-1)*K+j,c=(i-1)*K+(j+1)%K;ix.push(a,a+K,c,c,a+K,c+K)}}
  for(const i of [0,N]){const o=i*K;for(let j=1;j<K-1;j++)i?ix.push(o,o+j,o+j+1):ix.push(o,o+j+1,o+j)}
  let g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setIndex(ix);g=g.toNonIndexed();g.computeVertexNormals();const cel=tip==='agir',m=std(cel?0x9aa0a5:0xd9dee2,{metalness:1,roughness:cel?.42:.30,side:T.DoubleSide});m.envMapIntensity=1.15;k.add(golge(new T.Mesh(g,m)));
  const koy=(x,y,z,sx,sy,sz,ry,mt=m,geo9)=>{const o=golge(new T.Mesh(geo9||new T.BoxGeometry(1,1,1),mt));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=ry||0;k.add(o);return o};
  /* yiv ve delikler */
  const ko=std(0x23272a,{metalness:.6,roughness:.7});for(const s of [-1,1]){const v=[],i9=[],n=14;for(let i=0;i<=n;i++){const t=s*(.20+.52*i/n),p=yol(t),p2=yol(t+.01),tx=p2[0]-p[0],tz=p2[1]-p[1],l=Math.hypot(tx,tz),nx=-tz/l,nz=tx/l;for(const u of [-.0022,.0022])v.push(p[0]+nx*u,-H9-.0002,p[1]+nz*u);if(i){const a=(i-1)*2;i9.push(a,a+1,a+2,a+1,a+3,a+2)}}const e=new T.BufferGeometry;e.setAttribute('position',new T.Float32BufferAttribute(v,3));e.setIndex(i9);e.computeVertexNormals();const mm=ko.clone();mm.side=T.DoubleSide;k.add(new T.Mesh(e,mm));
   for(let i=0;i<4;i++){const p=yol(s*(.27+i*.135));koy(p[0],-H9-.0003,p[1],.0052,.0008,.0052,0,ko,new T.CylinderGeometry(.5,.5,1,12))}}
  k.civi=[];if(civi){const mc=std(0xeef1f3,{metalness:1,roughness:.25});for(let i=0;i<4;i++)for(const s of [-1,1]){const p=yol(s*(.27+i*.135)),o=koy(p[0],-H9-.0016,p[1],.0068,.0040,.0068,0,mc,new T.CylinderGeometry(.38,.5,1,10));o.visible=false;k.civi.push(o)}}
  if(tip==='cim')for(const s of [-1,1]){const p=yol(s*.95);koy(p[0],-H9-.0045,p[1]+.002,.013,.010,.013,0)}
  if(tip==='kum'){const n=18;for(let i=0;i<n;i++){const t=-.30+.60*(i+.5)/n,p=yol(t),p2=yol(t+.01);koy(p[0]+ (0),-H9-.0040,p[1]+.004,.0085,.0085,.0050,Math.atan2(p2[0]-p[0],p2[1]-p[1])-pi/2)}}
  if(tip==='agir')for(const t of [-.94,-.34,.34,.94]){const p=yol(t);koy(p[0],-H9-.0055,p[1],.0115,.0115,.0115,0,m,new T.CylinderGeometry(.36,.5,1,14))}
  return k}
 /* tırnağın alt yüzü: çukur taban, ortada çatal ve oluğu, iki yanda derin oluklar, kenarda ak çizgi. Ölçü nalınkiyle aynı eksende (yer yüzü -y, uç +z) */
 function tabanKur(q){const {T,mobil,golge,rasgele}=q,NX=mobil?36:60,NZ=mobil?40:68,X=.058,Z0=-.067,Z1=.060,S=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},R=rasgele(41),f9=[...Array(9)].map((_,i)=>[(R()-.5)*(260+i*130),(R()-.5)*(260+i*130),R()*7]),gur=(x,z)=>{let t=0;f9.forEach(([a,b,c],i)=>t+=Math.sin(x*a+z*b+c)/(1.3+i*.30));return t/4.4};
  const K=['#8d8069','#5b5348','#231e19','#b7a67f'].map(k=>new T.Color(k)),ps=[],rk=[],ix=[],ic=[];
  for(let j=0;j<=NZ;j++)for(let i=0;i<=NX;i++){const x=(i/NX*2-1)*X,z=Z0+(Z1-Z0)*j/NZ,ax=Math.abs(x),r=Math.hypot(x/.0628,z/.0671),t=Math.max(0,Math.min(1,(.024-z)/.088)),hw=t>0?.0018+.0205*Math.pow(t,.85):0,e=ax-hw,n=gur(x,z),kt=t>0&&e<0;
   let y=.0014+.0078*S((.84-r)/.62)+.0005*n,c=K[0].clone().lerp(K[1],.35+.35*n);if(r>.80)c.lerp(K[3],S((r-.80)/.07)*.75);
   if(t>.02&&e>=0){const o=1-S(e/.0085),b=S((t-.42)/.2)*Math.exp(-(((e-.0118)/.0030)**2));y+=(.0102-y)*o;y-=.0036*b;c.lerp(K[2],o*.85)}
   if(kt){const u=ax/hw,ol=Math.exp(-((x/(.0020+.0030*t))**2))*S((t-.28)/.25);y=.0058-.0098*S(t*1.05)+.0040*u**4+.0080*ol+.0004*n;c=K[1].clone().lerp(K[0],.22+.22*n).lerp(K[2],Math.max(ol*.85,.55*u**6))}
   ps.push(x,y,z);rk.push(c.r,c.g,c.b);ic.push(r<.93||kt&&z<-.03)}
  for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const a=j*(NX+1)+i,b=a+1,c=a+NX+1,d=c+1;if(ic[a]&&ic[b]&&ic[c]&&ic[d])ix.push(a,b,c,b,d,c)}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('color',new T.Float32BufferAttribute(rk,3));g.setIndex(ix);g.computeVertexNormals();const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0});m.envMapIntensity=.5;const o=golge(new T.Mesh(g,m));o.visible=false;return o}
 const NLZ={dur:.0,vur1:1.4,adet:8,ara:.62,torpu:6.7,son:8.7,bit:11.4};
 function nalbant(kap,ku,D,o){
  const q=dis(kap,ku,D,o,{yon:.78,el:.80,gen:4.6,cimY:-.05}),{T,sc,ren,mobil,golge,put,std,tex,rasgele,yag,kis,V}=q;q.tip='nal';q.kapali=[[-5.2,5.2,-3,3.1,3.4]];ren.toneMappingExposure=yag?1.36:1.10;
  const zm=std(yag?0x7d7f86:0xd6cdc2,{map:DM.doku(q,D,'ahir-zemin'),normalMap:DM.doku(q,D,'ahir-zemin-n',1),roughness:yag?.35:.82});zm.envMapIntensity=yag?.9:.5;zm.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n{vec4 y9=modelMatrix*vec4(position,1.);vMapUv=y9.xz/1.7;vNormalMapUv=vMapUv;}')};zm.customProgramCacheKey=()=>'mk-zemin';{const g=new T.PlaneGeometry(26,17);g.rotateX(-pi/2);put(g,zm,0,0,-1.5).receiveShadow=true}
  /* sundurma: ahşap direkler, kiremit rengi saçak; arka duvarda nallar asılı */
  const sd={map:DM.doku(q,D,'ahir-sedir'),normalMap:DM.doku(q,D,'ahir-sedir-n',1)};{const a=yigin(),b=yigin(),c=yigin(),Z=-2.55;kutu(a,0,1.38,Z,8.4,2.76,.12,{k:1.3});for(const x of [-4.1,-1.35,1.4,4.1])kutu(b,x,1.38,Z+.09,.14,2.76,.10,{k:1.3});for(const x of [-4.1,4.1]){kutu(b,x,1.42,1.05,.16,2.84,.16,{k:1.3});kutu(b,x,2.80,-.75,.13,.16,3.9,{k:1.3})}kutu(b,0,2.84,1.05,8.5,.18,.14,{k:1.3,yat:1});for(let x=-3.9;x<=4;x+=.78)kutu(b,x,2.98-.0,-.75,.07,.12,3.9,{k:1.3});{const sv=(bmp)=>tex(1024,1024,(c,w,h)=>{const r=rasgele(77);c.fillStyle=bmp?'#808080':'#ece4d3';c.fillRect(0,0,w,h);const lk=(x,y,R9,k)=>{for(const a of [-w,0,w])for(const b9 of [-h,0,h]){if(x+a+R9<0||x+a-R9>w||y+b9+R9<0||y+b9-R9>h)continue;const g=c.createRadialGradient(x+a,y+b9,0,x+a,y+b9,R9);g.addColorStop(0,k);g.addColorStop(1,k.replace(/[\d.]+\)$/,'0)'));c.fillStyle=g;c.fillRect(x+a-R9,y+b9-R9,2*R9,2*R9)}};
     for(let i=0;i<120;i++){const k=r()<.5;lk(r()*w,r()*h,50+r()*170,bmp?(k?'rgba(255,255,255,.10)':'rgba(0,0,0,.10)'):(k?'rgba(255,250,236,.16)':'rgba(150,132,100,.10)'))}
     for(let i=0;i<2600;i++){const k=r()<.5,x=r()*w,y=r()*h,l=8+r()*34,e=r()*pi;c.strokeStyle=bmp?(k?'rgba(255,255,255,.16)':'rgba(0,0,0,.16)'):(k?'rgba(255,252,242,.14)':'rgba(120,104,78,.08)');c.lineWidth=1+r()*3;c.beginPath();c.arc(x,y,l,e,e+.5+r()*1.1);c.stroke()}},{tekrar:[1,1],...(bmp?{ham:1}:{})});
    const g9=std(0xffffff,{map:sv(0),roughness:.95});g9.bumpMap=sv(1);g9.bumpScale=1.6;golge(put(geo(T,a),g9));
    const et=yigin();kutu(et,0,.21,Z+.075,8.4,.42,.05,{k:1.3});const ms=std(0x9a9184,{map:g9.map,roughness:.92});ms.bumpMap=g9.bumpMap;ms.bumpScale=2;golge(put(geo(T,et),ms));
    const kr=tex(1024,256,(c,w,h)=>{const r=rasgele(5);c.clearRect(0,0,w,h);const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(112,88,60,0)');g.addColorStop(.55,'rgba(112,88,60,.12)');g.addColorStop(1,'rgba(84,62,40,.50)');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<420;i++){const y=h*(1-Math.pow(r(),2.2));c.fillStyle='rgba(88,64,42,'+(.06+r()*.16).toFixed(2)+')';c.beginPath();c.ellipse(r()*w,y,1+r()*7,1+r()*4,0,0,7);c.fill()}});const mk=new T.MeshStandardMaterial({map:kr,transparent:true,depthWrite:false,roughness:1});const pk=put(new T.PlaneGeometry(8.38,.62),mk,0,.72,Z+.063);pk.renderOrder=1}
   golge(put(geo(T,b),std(0xa58a72,{...sd,roughness:.75})));
   kutu(c,0,3.09,-.72,8.9,.06,4.35,{yat:1,k:1.2});golge(put(geo(T,c),std(0x8e3f28,{roughness:.8})));
   const lv=tex(768,170,(c,w,h)=>{c.fillStyle='#3a2412';c.fillRect(0,0,w,h);c.strokeStyle='#e3c98c';c.lineWidth=6;c.strokeRect(12,12,w-24,h-24);c.fillStyle='#f1dcab';c.textAlign='center';c.textBaseline='middle';c.font='700 100px "ATM Dar",Arial';c.fillText('NALBANT',w/2,h*.54)});golge(put(new T.PlaneGeometry(1.9,.42),std(0xffffff,{map:lv,roughness:.6}),-2.7,2.24,Z+.075),false);
   const n1=nalKur(q,'duz'),n2=nalKur(q,'agir');for(let i=0;i<(mobil?8:18);i++){const e=(i%3?n1:n2).clone();e.position.set(-3.65+(i%9)*.235,1.78-Math.floor(i/9)*.30,Z+.085);e.rotation.set(-pi/2+.06,0,(i*37%10-5)*.02);e.rotation.order='YXZ';e.scale.setScalar(1.15);sc.add(e)}
   const y=yigin();kutu(y,-2.7,1.86,Z+.07,2.2,.045,.05,{k:1});kutu(y,-2.7,1.56,Z+.07,2.2,.045,.05,{k:1});golge(put(geo(T,y),std(0x6b4a30,{roughness:.7})))}
  /* gaz ocağı: içi kor; tezgâh, kasa, su kovası */
  {const a=yigin(),k=yigin(),t=yigin(),X=2.55,Z=-1.75;for(const e of [-.42,.42])for(const f of [-.22,.22])kutu(k,X+e,.44,Z+f,.05,.88,.05,{k:1});kutu(a,X,.90,Z,1.05,.09,.66,{k:1});kutu(a,X,.30,Z,.98,.05,.58,{k:1});kutu(k,X,1.16,Z,.86,.46,.56,{k:1});kutu(k,X,1.44,Z,.98,.08,.66,{k:1});cubuk(k,X,1.45,Z-.1,X,2.95,Z-.1,.085,14);golge(put(geo(T,a),std(0x6e6a62,{roughness:.9})));golge(put(geo(T,k),std(0x23272a,{metalness:.55,roughness:.55})));const ic=put(new T.PlaneGeometry(.52,.22),new T.MeshBasicMaterial({map:tex(256,108,(c,w,h)=>{const r=rasgele(7),g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#ff8a24');g.addColorStop(1,'#ffd27a');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<120;i++){c.fillStyle=r()<.5?'rgba(255,244,190,.5)':'rgba(200,54,8,.55)';c.beginPath();c.arc(r()*w,h*.45+r()*h*.55,3+r()*11,0,7);c.fill()}}),toneMapped:false}),X,1.12,Z+.283);ic.material.color.setScalar(1.6);q.kor=new T.PointLight(0xff8a3a,2.4,3.4,2);q.kor.position.set(X,1.15,Z+.55);sc.add(q.kor);
   kutu(t,-3.2,.86,-1.95,1.7,.07,.70,{k:1.3,yat:1});for(const e of [-.76,.76])for(const f of [-.28,.28])kutu(t,-3.2+e,.42,-1.95+f,.08,.84,.08,{k:1.3});golge(put(geo(T,t),std(0xa98661,{...sd,roughness:.7})));const b=yigin();kutu(b,-3.45,.99,-1.95,.46,.19,.24,{k:1});cubuk(b,-3.62,1.16,-1.95,-3.28,1.16,-1.95,.012,8);for(const e of [-.17,.17])cubuk(b,-3.45+e,1.08,-1.95,-3.45+e,1.16,-1.95,.010,6);golge(put(geo(T,b),std(0xa1261c,{metalness:.35,roughness:.45})));
   const kv=new T.LatheGeometry([[0,.0],[.13,.0],[.165,.30],[.175,.31],[.168,.32],[.15,.30],[.12,.02],[0,.02]].map(e=>new T.Vector2(...e)),28);golge(put(kv,std(0x7d858a,{metalness:.9,roughness:.4,side:T.DoubleSide}),1.42,0,.55));const su=new T.CircleGeometry(.152,24);su.rotateX(-pi/2);put(su,std(0x5b6d74,{roughness:.04,metalness:.2}),1.42,.255,.55)}
  /* örs: kütük üstünde; gövde, boynuz, düz yüz */
  {const X=-.95,Z=1.42,kt=new T.Group,m=std(0x4b5156,{metalness:.92,roughness:.42}),yz=std(0xb7bdc1,{metalness:1,roughness:.24});m.envMapIntensity=1;const p=new T.Shape;p.moveTo(-.115,0);p.lineTo(.115,0);p.lineTo(.115,.035);p.quadraticCurveTo(.045,.055,.043,.105);p.quadraticCurveTo(.045,.130,.150,.150);p.lineTo(.180,.158);p.lineTo(.180,.235);p.lineTo(-.095,.235);p.lineTo(-.095,.165);p.quadraticCurveTo(-.050,.130,-.047,.105);p.quadraticCurveTo(-.050,.055,-.115,.035);p.closePath();const g=new T.ExtrudeGeometry(p,{depth:.078,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:10});g.translate(0,0,-.039);kt.add(golge(new T.Mesh(g,m)));
   const f=golge(new T.Mesh(new T.BoxGeometry(.262,.006,.084),yz));f.position.set(.045,.243,0);kt.add(f);const bz=new T.LatheGeometry([[0,-.235],[.010,-.228],[.028,-.16],[.040,-.07],[.044,0]].map(e=>new T.Vector2(...e)),22);bz.rotateZ(-pi/2);bz.rotateZ(0);const bm=golge(new T.Mesh(bz,yz));bm.rotation.z=.10;bm.position.set(-.098,.198,0);kt.add(bm);kt.position.set(X,.56,Z);sc.add(kt);const ku9=golge(put(new T.CylinderGeometry(.21,.235,.56,26),std(0x8d6a49,{...sd,roughness:.85}),X,.28,Z));const ce=yigin();for(const h of [.10,.46])cubuk(ce,X,h-.018,Z,X,h+.018,Z,.226,26);golge(put(geo(T,ce),std(0x2c3033,{metalness:.7,roughness:.5})));q.ors=[X,.56+.246,Z]}
  q.nl={};for(const t of ['duz','cim','kum','agir']){const n=nalKur(q,t);n.scale.setScalar(1.25);n.position.set(q.ors[0]+.045,q.ors[1]+.0,q.ors[2]);n.rotation.set(pi,0,0);n.visible=false;sc.add(n);const a=nalKur(q,t,true);a.visible=false;sc.add(a);q.nl[t]={ors:n,ayak:a}}
  /* çekiç, törpü, kıskaç */
  {const ck=()=>{const k=new T.Group,s=std(0xaab0b4,{metalness:1,roughness:.3}),a=golge(new T.Mesh(new T.CylinderGeometry(.013,.015,.058,16),s));a.rotation.x=pi/2;a.position.set(0,.235,.022);k.add(a);const b=golge(new T.Mesh(new T.BoxGeometry(.020,.022,.056),s));b.position.set(0,.235,-.030);k.add(b);const c=golge(new T.Mesh(new T.CylinderGeometry(.0085,.012,.29,12),std(0xb07a45,{roughness:.5})));c.position.set(0,.105,0);k.add(c);sc.add(k);return k};q.cek=ck();const t=q.tor=new T.Group,a=golge(new T.Mesh(new T.BoxGeometry(.040,.34,.006),std(0x666d72,{metalness:.8,roughness:.62,map:tex(64,512,(c,w,h)=>{c.fillStyle='#9a9ea1';c.fillRect(0,0,w,h);c.strokeStyle='rgba(20,22,24,.75)';c.lineWidth=2;for(let y=-64;y<h+64;y+=9){c.beginPath();c.moveTo(0,y);c.lineTo(w,y+30);c.moveTo(0,y+30);c.lineTo(w,y);c.stroke()}})})));t.add(a);const b=golge(new T.Mesh(new T.CylinderGeometry(.012,.014,.11,12),std(0x9a5a2c,{roughness:.5})));b.position.y=-.22;t.add(b);t.visible=false;sc.add(t);const p=yigin();cubuk(p,.007,0,0,.0125,.0,-.31,.0058,8);cubuk(p,-.007,0,0,-.0125,.0,-.31,.0058,8);cubuk(p,.012,0,0,-.010,.0,.07,.0055,8);cubuk(p,-.012,0,0,.010,.0,.07,.0055,8);q.kis=golge(put(geo(T,p),std(0x3a3f43,{metalness:.8,roughness:.45})))}
  q.se=[seyisKur(q)];q.ip=golge(put(new T.CylinderGeometry(.0085,.0085,1,6),std(0x4a2a18,{roughness:.55})),true,false);sc.add(q.tbn=tabanKur(q));
  /* tırnağın tabanı: ölçüsü gövdeden okunur */
  {const P=q.govG.attributes.position;let a=9,b=-9,c=9,e=-9;for(let i=0;i<P.count;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(y<.012&&x>.04&&z>.35){a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);e=Math.max(e,z)}}q.tab9={x:(a+b)/2,z:(c+e)/2,w:b-a,d:e-c}}
  agaclar(q,D,9);YAGIS.ort(q,{kapali:q.kapali});return q}
 function nalSec(q,t){q.nt=t;for(const k in q.nl)q.nl[k].ors.visible=k===t}
 function kareNal(q,g,dt){
  const {T,V}=q,o=q.at,a=o.a,Z=NLZ,cb=q.cak,c=cb?(q.sn!==undefined?q.sn:g-(cb.t0??=g)):-1,is=c>=0,kl=is?ara(.0,.9,c)*(1-ara(Z.son+.9,Z.son+1.7,c)):0,gs=is&&c>Z.son+.0?1:0;
  if(is&&c>Z.bit&&cb.cb&&q.sn===undefined){const f=cb.cb;cb.cb=null;f()}
  /* at: ayağını verir */
  const ek={kolL:.08*kl,onkolL:1.22*kl,oincikL:-2.30*kl,obilekL:-1.02*kl,otirnakL:-.46*kl,boyun1:.05*Math.sin(g*.4)-.08,boyun2:-.04,kafa:.05*Math.sin(g*.6)+.05,kulakL:.18*Math.sin(g*1.3),kulakR:.18*Math.sin(g*1.1+2)};a.poz({faz:.22,w:0,yur:.20,t:g,guc:0,ekle:ek,yan:{boyun1:.10*Math.sin(g*.23),kafa:.10*Math.sin(g*.31),kuyruk1:.12*Math.sin(g*1.1),kuyruk2:.18*Math.max(0,Math.sin(g*.5))*Math.sin(g*2.4),kuyruk3:.2*Math.max(0,Math.sin(g*.5))*Math.sin(g*2.4-.6)},rul:{kolL:.02*kl,onkolL:.13*kl}});
  const X0=.95,Z0=-.55;o.k.position.set(X0,0,Z0);o.k.rotation.y=-pi/2;o.k.updateMatrixWorld(true);const M=a.kok.matrixWorld,W=(n,p)=>V(...a.noktaTasi(n,p)).applyMatrix4(M),tb=q.tab9;
  /* yular */
  {const K=q.se[0];K.K.position.set(X0-1.98,0,Z0+.10);K.K.rotation.y=pi/2+.15;K.s.dur({t:g,o:2.2,gov:[.04,.01],bas:[.15+.10*Math.sin(g*.4),.02],R:{h:[-.05,1.24,.42],y:[-.7,-1,-.3],av:[.5,-.6,0]},L:{h:[.13,1.02,.35],y:[.7,-1,-.3],av:[-.6,-.5,0]}});K.K.updateMatrixWorld(true);q.b9.set(...a.noktaTasi('cene',q.S.H.gem.L)).applyMatrix4(M);q.e9.set(...K.s.avuc.R).applyMatrix4(K.K.matrixWorld);q.kay9(q.ip,q.b9,q.e9)}
  /* tırnaktaki nal: tabana oturur */
  const t9=q.nl[q.nt],p0=W('otirnakL',[tb.x,.0,tb.z+.004]),px=W('otirnakL',[tb.x+.1,.0,tb.z+.004]).sub(p0).normalize(),py=W('otirnakL',[tb.x,.1,tb.z+.004]).sub(p0).normalize(),pz=V().crossVectors(px,py).normalize();for(const k in q.nl)q.nl[k].ayak.visible=k===q.nt&&is&&c>.95;
  {const n=t9.ayak,f=ara(.95,1.35,c);n.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(px,py,pz));n.position.copy(p0).addScaledVector(py,-.05*(1-f));n.scale.set(tb.w/.128,1,tb.d/.134).multiplyScalar(a.olc||1);const v=Math.floor((c-Z.vur1)/Z.ara+.55);n.civi.forEach((e,i)=>{e.visible=c>Z.vur1&&i<=v;const u=(c-Z.vur1)/Z.ara-i;e.position.y=-.0101-.010*(1-ara(-.5,.02,u))})}
  {const n=q.tbn;n.visible=is&&kl>.02;n.quaternion.copy(t9.ayak.quaternion);n.position.copy(p0);n.scale.set(tb.w/.1256,1,tb.d/.1342).multiplyScalar(a.olc||1)}
  t9.ors.visible=!is||c<.5;
  /* nalbant: örste biçim verir, sonra ayağın altına girer */
  q.cek.visible=q.kis.visible=q.tor.visible=false;const y=q.nb;if(y){const K=y.K,I=y.I,ny=py.clone().negate(),el=(s,v)=>{K.updateMatrixWorld(true);return K.worldToLocal(V().copy(v)).toArray()};y.K.visible=true;
   const dun=(v,w=1)=>K.worldToLocal(V().copy(v)),yon=v=>V().copy(v).applyQuaternion(K.quaternion.clone().invert()).normalize(),alet=(o,S,uz,z)=>{/* S: elin tuttuğu sap (yerel); uz: aletin ortası sapın neresinde; z: aletin yüzü (dünya) */const Y=S.d.clone().applyQuaternion(K.quaternion).normalize(),Z9=V().copy(z).addScaledVector(Y,-z.dot(Y)).normalize(),X9=V().crossVectors(Y,Z9);o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X9,Y,Z9));o.position.copy(S.o).applyMatrix4(K.matrixWorld).addScaledVector(Y,uz);o.visible=true},kv=y.y.kavra.value;
   if(!is||c<.35){/* örs başında: sağda çekiç, solda nalı tutan kıskaç */const [ox,oy,oz]=q.ors;kv.set(1,1);K.position.set(ox+.02,K.userData.y,oz-.50);K.rotation.y=0;K.updateMatrixWorld(true);const u=(g*.92)%1,ind=u<.18?1-yum(u/.18):u<.30?.0+.12*Math.sin((u-.18)/.12*pi):yum((u-.30)/.70);
     const poz={t:g,o:.7,gov:[.05,-.30],bas:[-.03,-.34],R:{y:[-.95,-.25,-.35]},L:{y:[.95,-.45,-.25]}},vu=V(ox+.045,oy+.012,oz+.06),fi=.95*ind,H=V(.93,-.02,.36).normalize().multiplyScalar(Math.cos(fi)).add(V(0,Math.sin(fi),0)).normalize(),O=V(ox+.045,oy+.064,oz+.06).addScaledVector(V(.93,-.02,.36).normalize(),-.235).add(V(-.02*ind,.10*ind,-.03*ind));
     const Hl=V(-.80,-.26,.54).normalize(),Ol=V(ox+.12,oy+.016,oz+.0).addScaledVector(Hl,-.235);y.y.sapla(poz,'L',dun(Ol),yon(Hl),{y:[.55,-.55,-1],tur:4});const Sr=y.y.sapla(poz,'R',dun(O),yon(H),{y:[-.55,-.45,-1],tur:4}),Sl=y.y.sap('L');K.updateMatrixWorld(true);alet(q.cek,Sr,0,V(0,-1,0).addScaledVector(V(.93,-.02,.36),-.0));
     {const Y=Sl.d.clone().applyQuaternion(K.quaternion).normalize();q.kis.visible=true;q.kis.position.copy(Sl.o).applyMatrix4(K.matrixWorld).addScaledVector(Y,.235);q.kis.quaternion.setFromUnitVectors(V(0,0,1),Y)}
     const v=Math.floor(g*.92-.18);if(v!==q.vur&&q.sn===undefined){if(q.vur!==undefined&&document.hasFocus())KLINIK.tink();q.vur=v}}
   else if(kl>.02&&c<Z.son+1.2){/* ayak dizlerinin arasında, yüzü kuyruğa dönük */
     K.position.set(p0.x-.395,K.userData.y,p0.z-.022);K.rotation.y=pi/2-.06;K.updateMatrixWorld(true);const T9=c>Z.torpu&&c<Z.son-.1,u=((c-Z.vur1)/Z.ara+1.0)%1,vr=c>Z.vur1-.4&&c<Z.torpu-.3,ind=!vr?.55:u<.22?1-yum(u/.22):yum((u-.22)/.78),kc=Math.max(0,Math.min(7,Math.floor((c-Z.vur1)/Z.ara+.5))),ci=t9.ayak.civi[kc],cp=ci?ci.getWorldPosition(V()):p0.clone(),w=Math.sin(c*11);
     const poz={t:g,o:.7,com:{y:.13,z:-.15,L:{k:[.055,0,.10],d:[.03,.05,1],e:0},R:{k:[-.055,0,.02],d:[-.03,.05,1],e:0}},gov:[0,-1.24],bas:[.02*Math.sin(g*.6),-.02]};
     /* sol el: tırnağın duvarını yandan sarar, parmaklar altından dolanır */
     kv.set(0,1);{const n=dun(p0.clone().addScaledVector(px,-(tb.w*.5+.006)).addScaledVector(ny,-.060).addScaledVector(pz,.030)),A9=yon(V().copy(px).addScaledVector(ny,.55).addScaledVector(pz,-.35));poz.L={h:n.toArray(),y:[.75,-.25,-.6],av:A9.toArray()}}
     const H0=V().copy(px).multiplyScalar(-.98).addScaledVector(pz,-.20).normalize();
     if(T9){const Hr=V().copy(H0).addScaledVector(ny,-.06).normalize(),O=p0.clone().addScaledVector(ny,.022).addScaledVector(Hr,-.235+.055*w).addScaledVector(pz,.018*Math.sin(c*2.1)),S9=y.y.sapla(poz,'R',dun(O),yon(Hr),{y:[-.7,-.45,-.6],uc:.235,tur:10});K.updateMatrixWorld(true);alet(q.tor,S9,.22,ny)}
     else{const fi=.90*ind,H=V().copy(H0).multiplyScalar(Math.cos(fi)).addScaledVector(ny,Math.sin(fi)).normalize(),O=cp.clone().addScaledVector(ny,.0535+.055*ind).addScaledVector(H0,-.235),S9=y.y.sapla(poz,'R',dun(O),yon(H),{y:[-.7,-.45,-.6],uc:.235,tur:10});K.updateMatrixWorld(true);alet(q.cek,S9,0,V().copy(ny).multiplyScalar(-1));const v=vr?Math.floor((c-Z.vur1)/Z.ara+1-.22):-1;if(v>=0&&v!==q.vur2&&q.sn===undefined){q.vur2=v;KLINIK.tink()}}}
   else{/* doğrulur, işine bakar */kv.set(0,0);K.position.set(p0.x-.75,K.userData.y,p0.z+.55);K.rotation.y=pi/2+.6;I.dur({t:g,o:.7,gov:[0,-.05],bas:[0,-.22],R:{h:[-.018,.965,.225],y:[-.8,-1,-.3],av:[.25,.1,-1],bil:-.15},L:{h:[.030,.985,.250],y:[.8,-1,-.3],av:[-.25,.1,-1],bil:-.15}})}
   const e=(g*.29)%1;y.canli.kap.value=e<.05?Math.sin(e/.05*pi):0;y.canli.bak.value.set(0,.10)}
  if(q.kisi)kisiDur(q,q.kisi,g);q.kor.intensity=2.2+.5*Math.sin(g*9)+.3*Math.sin(g*23);
  const dar=q.cam.aspect<1.35,[ox,oy,oz]=q.ors,KM=(x,y,z,bx,by,bz,f)=>({x,y,z,bx,by,bz,f}),P=p0;
  if(q.kam)return KM(P.x+q.kam[0],P.y+q.kam[1],P.z+q.kam[2],P.x+q.kam[3],P.y+q.kam[4],P.z+q.kam[5],q.kam[6]);
  if(!is)return{...(dar?KM(ox-.50,oy+.60,oz+1.12,ox+.05,oy+.05,oz-.02,30):KM(ox-.46,oy+.54,oz+1.05,ox+.07,oy+.05,oz-.02,25)),no:0};
  const Y9=dar?KM(P.x+1.05,P.y+.84,P.z+.84,P.x-.06,P.y+.10,P.z,30):KM(P.x+1.24,P.y+.36,P.z+.40,P.x-.10,P.y+.085,P.z+.03,25),G9=dar?KM(P.x+1.30,P.y+1.0,P.z+1.35,P.x-.10,P.y+.22,P.z,42):KM(P.x+1.25,P.y+.95,P.z+1.25,P.x-.10,P.y+.24,P.z,34);if(c<Z.son+1.1){const n=c<1.25?1:c<5.0?2:3;return{...(n===2?Y9:G9),no:n,kes:1}}
  return{...(dar?KM(X0-2.3,1.45,3.6,X0-.35,.98,Z0,48):KM(X0-2.3,1.40,3.5,X0-.25,1.0,Z0,40)),no:4,kes:1}}

 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight;if(!w||!h)return false;const k=w+'x'+h;if(q.bk!==k){q.bk=k;q.ren.setPixelRatio(Math.min(devicePixelRatio||1,q.mobil?1.6:2));q.ren.setSize(w,h,false);q.cv.style.width=w+'px';q.cv.style.height=h+'px';q.cam.aspect=w/h;q.k0=null}return true}
 const KARE={havuz:kareHavuz,makine:kareMakine,yika:kareYika,nal:kareNal};
 function kare(q,t){
  if(!boyut(q))return;const g=t/1000,dt=Math.min(.06,Math.max(0,g-(q.gs??g)));q.gs=g;q.T0??=g;const hd=KARE[q.tip](q,g,dt);
  /* kamera süzülür; açı büyük değişiyorsa geçiş yumuşaktır */
  const P9=q.hdE,ayn=P9&&P9.no===hd.no;if(!q.k0||(!ayn&&P9&&(hd.kes||P9.kes)))q.k0={...hd};const k=q.k0,y9=q.sn!==undefined?1:1-Math.pow(.955,(dt||.016)*60);for(const c of ['x','y','z','bx','by','bz','f']){if(ayn)k[c]+=hd[c]-P9[c];/* hedefle birlikte gider, geride kalmaz */k[c]+=(hd[c]-k[c])*y9}q.hdE=hd;const cam=q.cam;cam.fov=k.f;cam.near=.12;cam.far=900;cam.updateProjectionMatrix();cam.position.set(k.x,k.y,k.z);cam.lookAt(k.bx,k.by,k.bz);
  const ren=q.ren,sh=ren.shadowMap;if(q.ay){const W=q.cv.width,H=q.cv.height,o=sh.autoUpdate;sh.autoUpdate=false;sh.needsUpdate=true;q.ay.ciz(Math.round(W*.5),Math.round(H*.5),q.sakla);if(q.al){q.al.ciz(W,H,q.sakla);const u=q.suM.uniforms;u.tK.value=q.al.rt.texture;u.tD.value=q.al.rt.depthTexture;u.uBoy.value.set(W,H);u.uYK.value.set(cam.near,cam.far)}{const u=q.suM?q.suM.uniforms:q.zeU;u.tY.value=q.ay.rt.texture;u.mY.value.copy(q.ay.M)}ren.render(q.sc,cam);sh.autoUpdate=o}else ren.render(q.sc,cam)}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected||q.kap.offsetParent===null)return;if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Bakım',e);kapat()}};q.raf=requestAnimationFrame(f)}
 const KUR={havuz,makine,yika,nal:nalbant};
 /* o: {tip, i at, sehir, eslik: [öteki atlar]} */
 async function ac(kap,o){
  kapat();const no=++istek,yag=weatherOf(G.day)>0,kis=mevsimOf(G.day)===0;o.gok=yag?gokYag9(o.sehir):kis?'gokb9':'gok9';const pp=DM.topla(['ahir-zemin','ahir-zemin-n','ahir-sedir','ahir-sedir-n','cim9','cimn9','kum9','kumn9',o.gok,DM.DAG[o.sehir][0],...DM.agacDosya(AGAC,kis,getGrade()<2)]).catch(e=>(console.warn('Bakım dosyası',e),null)),ku=await HALKA.bekle(kap,()=>no===istek),D=await pp;if(!ku||!D||no!==istek||!kap.isConnected)return false;let q;
  try{q=KUR[o.tip](kap,ku,D,o);q.a0=.35;const a=q.at=q.atYap(o.i);a.k.visible=true;if(o.tip!=='havuz')q.taban(a.k,1.25,2.7,.58);if(o.tip==='nal')nalSec(q,o.nal||'duz');if(o.tip==='makine'){a.bol=0;q.L=[a];ortuTak(q,a,G.silk1||'#0f4a33',G.silk2||'#f2f2ee',harfler());(o.eslik||[]).slice(0,2).forEach((i,k)=>{const e=q.atYap(i);e.k.visible=true;q.taban(e.k,1.25,2.7,.58);e.bol=[2,4][k];q.L.push(e)})}}catch(e){console.warn('Bakım',e);return false}
  A=q;kap.prepend(q.cv);boyut(q);if(o.tip==='nal')nalbantKur(q);else{const b=o.tip==='havuz'?.95:-.95,r=o.tip==='havuz'?10.3:7.5;kisiKur(q,sahipGorunus({mine:1},false),'kisi',o.tip==='yika'?[-3.35,0,-1.15,.95]:[Math.cos(b)*r,0,Math.sin(b)*r,-pi/2-b])}dongu(q);return true}
 async function nalbantKur(q){const s=NALBANT.s;try{await KISI.hazirla(s)}catch(e){return}if(A!==q)return;const y=KISI.kur(q.T,s,{kavra:true}),K=new q.T.Group;y.kok.scale.setScalar(1);y.I.kok.position.y=0;K.scale.setScalar(y.olc);K.userData.y=-y.taban*y.olc;NALBANT.onluk(q.T,y);K.add(y.kok);K.visible=false;q.sc.add(K);q.nb={K,y,I:y.I,canli:y.canli};q.ren.compile(q.sc,q.cam)}
 function kapat(){istek++;const q=A;A=null;if(!q)return;try{if(q.kisi)q.kisi.y.at();if(q.nb)q.nb.y.at();if(q.ay)q.ay.at();if(q.al)q.al.at()}catch(e){}q.sira=null;HALKA.bosalt(q)}
 return{ac,kapat,dis,seyisKur,acik:()=>!!A,sahne:()=>A,kare:t=>A&&kare(A,t),nal(t){if(A&&A.nl)nalSec(A,t)},cak(cb){if(A&&A.nl)A.cak={cb};else if(cb)cb()}}})();
/* ===== GAZETENİN KAPAK FOTOĞRAFI, 3B (28.12.2026-5) =====
   Kazanan at, üstünde jokeyi, boynunda çelenk; önünde sahibi kupayı kaldırıyor. Koşu izlenmese de aynı fotoğraf çıkar. Kendi küçük çizicisi bir kare çizer ve kapanır.
   Yerler: x sağa, y yukarı, z kameraya; tören alanındaki duruşlarla aynıdır (toren.js). ===== */
const KUPA9=(q,S)=>{const {T}=q,SFK=S,grade=q.mobil?1:2,night=false,realShade=true,pi=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),netKal=m=>m,tex=(w,h,f)=>q.tex(w,h,f),group=p=>{const g=new T.Group;p.add(g);return g};let st=null;
 function studyo(){if(q.ortam9)return q.ortam9;if(st)return st;const t=q.tex(128,64,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);[[0,'#ffffff'],[.28,'#dbe6f5'],[.45,'#fff8e8'],[.505,'#7d5a34'],[.56,'#d9b27a'],[.70,'#f3dcb0'],[.86,'#8a6236'],[1,'#3a2614']].forEach(([a,k])=>g.addColorStop(a,k));c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#ffffff';for(const x of [14,52,96])c.fillRect(x,6,9,22)});t.mapping=T.EquirectangularReflectionMapping;const pm=new T.PMREMGenerator(q.ren);st=pm.fromEquirectangular(t).texture;pm.dispose();return st}
/* ===== KUPALAR (27.12.2026-3): her isimli koşunun kendi kupası olur, biçimi koşunun adından gelir; plakasında koşunun adı ve yılı yazar.
   Gazi Kupası tektir: en büyüğü, kapağının üstünde dörtnala giden altın at heykeli. Bütün kupalar kendi çizimimizdir. ===== */
/* heykel: kazanan atın iskeletinden bir dörtnal anı alınır, tek parça altın olarak dondurulur */
function atHeykeli(at){
 const L=SFK.LOD[grade>1?1:2],sk=(()=>{let s=null;at.toren.kok.traverse(o=>{if(!s&&o.skeleton)s=o.skeleton});return s})();if(!sk)return null;
 at.toren.poz({faz:.12,w:1,t:0,guc:.6,kalk:0,serbest:true});const M=Float32Array.from(sk.boneMatrices),P=[],I=[];
 for(const g of [L.g,L.k]){const p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,b0=P.length/3,x=g.index.array;if(!si)continue;
  for(let i=0;i<p.count;i++){let a=0,b=0,c=0,w0=0;for(let k=0;k<4;k++){const w=sw.array[i*4+k]/255;if(!w)continue;const m=si.array[i*4+k]*16,X=p.array[i*3],Y=p.array[i*3+1],Z=p.array[i*3+2];w0+=w;a+=w*(M[m]*X+M[m+4]*Y+M[m+8]*Z+M[m+12]);b+=w*(M[m+1]*X+M[m+5]*Y+M[m+9]*Z+M[m+13]);c+=w*(M[m+2]*X+M[m+6]*Y+M[m+10]*Z+M[m+14])}w0=w0||1;P.push(a/w0,b/w0,c/w0)}
  for(let i=0;i<x.length;i++)I.push(x[i]+b0)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g}
/* kesit eğrisi: köşeler keskin kalır, aradaki noktalardan yumuşak eğri geçer */
function kupaEgri(p,k){
 const n=p.length,o=[],B=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),kose=i=>{if(!i||i===n-1)return true;const a=B(p[i-1],p[i]),b=B(p[i],p[i+1]),c=((p[i][0]-p[i-1][0])*(p[i+1][0]-p[i][0])+(p[i][1]-p[i-1][1])*(p[i+1][1]-p[i][1]))/(a*b||1);return c<-.17||Math.min(a,b)<.0075||Math.max(a,b)>4.2*Math.min(a,b)};
 let s=0;for(let i=1;i<n;i++)if(kose(i)){if(i-s<2||k<2)for(let j=s;j<i;j++)o.push(new T.Vector2(...p[j]));else{const c=new T.CatmullRomCurve3(p.slice(s,i+1).map(q=>new T.Vector3(q[0],q[1],0)),false,'centripetal'),m=(i-s)*k;for(let j=0;j<m;j++){const v=c.getPoint(j/m);o.push(new T.Vector2(Math.max(0,v.x),v.y))}}s=i}
 o.push(new T.Vector2(...p[n-1]));return o}
function kupaYap(ana,at,o){ /* o: {ad,yil,gazi,altin,forma,tur,ince} */
 const k=group(ana),n=o.ince?96:grade>1?44:26,egr=o.ince?8:grade>1?4:2,madeni=(r,p)=>{const m=netKal(new T.MeshStandardMaterial({color:r,metalness:1,roughness:p,side:T.DoubleSide,envMap:studyo()}));m.envMapIntensity=night?1.0:1.25;return m};
 const ALT=0xffb638,GUM=0xe9edf2,ana9=madeni(o.altin?ALT:GUM,.16),ikinci=madeni(o.altin?0xf7dca0:ALT,.20),koyu=(()=>{const m=netKal(new T.MeshStandardMaterial({color:0x17120f,roughness:.42,metalness:0,envMap:studyo()}));m.envMapIntensity=.30;return m})(),mine=netKal(new T.MeshStandardMaterial({color:0x0c2a5c,roughness:.22,metalness:.1}));
 const ekle=(g,m)=>{const q=new T.Mesh(g,m);q.castShadow=q.receiveShadow=realShade;k.add(q);return q},torna=(p,m)=>ekle(new T.LatheGeometry(kupaEgri(p,egr),n),m),boru=(p,r,m,s=1)=>{const a=p[0],b=p[p.length-1];return ekle(new T.TubeGeometry(new T.CatmullRomCurve3([[a[0]-.026,a[1]-.004],...p,[b[0]-.026,b[1]+.004]].map(q=>V(s*q[0],q[1],q[2]||0))),o.ince?84:grade>1?32:18,r,o.ince?18:8),m)};
 const kaide=(r,h)=>{torna([[0,0],[r*1.02,0],[r*1.05,h*.10],[r*.98,h*.86],[r*.93,h],[0,h]],koyu);return h};
 let kulp=[.190,.290],tepe=.37,pr=.0835,ph=.036; /* kulpun tutulan yeri, kupanın boyu, plakanın yeri */
 if(o.gazi){
  torna([[0,0],[.116,0],[.120,.006],[.120,.022],[.112,.030],[0,.030]],koyu);torna([[0,.030],[.094,.030],[.097,.036],[.092,.086],[.086,.094],[0,.094]],koyu);torna([[.0965,.0335],[.0995,.0335],[.0995,.0385],[.0965,.0385]],ana9);
  torna([[0,.094],[.066,.094],[.070,.102],[.056,.114],[.026,.130],[.019,.146],[.031,.160],[.019,.174],[.026,.190],[.060,.206],[.094,.236],[.113,.282],[.119,.330],[.112,.374],[.096,.402],[.100,.412],[.097,.418]],ana9);
  torna([[.1175,.300],[.1215,.304],[.1222,.330],[.1195,.352],[.1155,.356]],mine);torna([[.1178,.296],[.1232,.299],[.1178,.303]],ana9);torna([[.1160,.354],[.1212,.357],[.1155,.361]],ana9);
  torna([[.099,.417],[.102,.423],[.086,.436],[.058,.452],[.040,.460],[.040,.468],[0,.468]],ana9); /* kapak */
  for(const s of [-1,1]){boru([[.104,.378],[.142,.414],[.182,.404],[.198,.356],[.188,.302],[.158,.266],[.108,.240]],.0098,ana9,s);const b=ekle(new T.SphereGeometry(.0125,14,10),ana9);b.position.set(s*.150,.418,0)}
  const hg=atHeykeli(at);if(hg){const h=ekle(hg,ana9);const olc=.074;h.scale.setScalar(olc);h.position.set(0,.462,0);h.rotation.y=pi/2;torna([[0,.466],[.034,.466],[.030,.474],[0,.474]],ana9)}
  kulp=[.178,.288];tepe=.60;pr=.0975;ph=.058;
 }else{
  kaide(.082,.075);const T9=o.tur%4;
  if(T9===0){torna([[0,.075],[.062,.075],[.066,.085],[.050,.097],[.022,.112],[.016,.128],[.027,.140],[.016,.153],[.020,.170],[.052,.190],[.086,.222],[.108,.268],[.118,.318],[.121,.352],[.130,.362],[.129,.368],[.118,.364],[.112,.318],[.100,.268],[.070,.215],[0,.196]],ana9);
   for(const s of [-1,1])boru([[.112,.335],[.165,.356],[.196,.318],[.188,.262],[.140,.228],[.082,.216]],.0085,ana9,s)}
  else if(T9===1){ /* geniş kâse, aslanpençesi halkalar */
   torna([[0,.075],[.070,.075],[.074,.083],[.044,.098],[.026,.118],[.024,.134],[.050,.152],[.100,.176],[.142,.216],[.160,.262],[.164,.292],[.176,.300],[.175,.306],[.160,.303],[.152,.262],[.132,.222],[.090,.186],[0,.170]],ana9);torna([[.160,.268],[.1645,.271],[.1655,.281],[.1615,.284]],ikinci);
   for(const s of [-1,1]){const h=ekle(new T.TorusGeometry(.036,.0065,8,grade>1?26:18),ikinci);h.position.set(s*.188,.246,0);const c=ekle(new T.SphereGeometry(.014,12,9),ikinci);c.position.set(s*.166,.276,0)}
   kulp=[.196,.246];tepe=.31}
  else if(T9===2){ /* ince uzun kadeh, kapaklı */
   torna([[0,.075],[.060,.075],[.064,.084],[.040,.098],[.016,.124],[.013,.156],[.024,.170],[.013,.184],[.017,.206],[.046,.228],[.072,.268],[.082,.322],[.084,.374],[.090,.382],[.084,.386],[.074,.384]],ana9);torna([[.0845,.340],[.0885,.344],[.0885,.360],[.0845,.364]],ikinci);
   torna([[.086,.385],[.088,.391],[.070,.408],[.040,.424],[.018,.434],[.012,.446],[.020,.458],[.012,.470],[0,.480]],ikinci);for(const s of [-1,1])boru([[.079,.356],[.120,.384],[.158,.356],[.160,.304],[.126,.262],[.066,.250]],.0070,ikinci,s);kulp=[.158,.320];tepe=.48}
  else{ /* karınlı vazo, burma kulplar */
   torna([[0,.075],[.064,.075],[.068,.084],[.046,.098],[.030,.116],[.050,.140],[.094,.178],[.118,.226],[.116,.272],[.088,.312],[.066,.336],[.064,.356],[.082,.378],[.094,.384],[.092,.390],[.078,.386],[.056,.356]],ana9);torna([[.1175,.224],[.1212,.229],[.1212,.243],[.1175,.248]],ikinci);
   for(const s of [-1,1])boru([[.070,.348],[.128,.372],[.176,.336],[.182,.276],[.156,.226],[.112,.206]],.0080,ana9,s);kulp=[.180,.300];tepe=.39}}
 /* plaka */
 {const t=tex(512,220,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#f7e3a6');g.addColorStop(.5,'#e2bc62');g.addColorStop(1,'#f3dc9a');c.fillStyle=g;c.fillRect(0,0,w,h);c.strokeStyle='#6b4a16';c.lineWidth=8;c.strokeRect(10,10,w-20,h-20);c.fillStyle='#2b1c08';c.textAlign='center';c.textBaseline='middle';const ad=buyukU(o.ad9||o.ad||'');let p=70;do{c.font='800 '+p+'px "Barlow Condensed","Arial Narrow",Arial,sans-serif';p-=3}while(p>26&&c.measureText(ad).width>w-60);c.fillText(ad,w/2,h*.40);c.font='700 46px "Barlow Condensed","Arial Narrow",Arial,sans-serif';c.fillText(o.alt9||(o.yil||'')+' KAZANANI',w/2,h*.74)});t.anisotropy=4;
  const [en9,by9,ra,ru]=o.gazi?[.120,.050,.0977,.0927]:[.088,.040,.0857,.0816],h9=new T.CylinderGeometry(ru,ra,by9,o.ince?28:12,1,true,-en9/ra/2,en9/ra),p=ekle(h9,netKal(new T.MeshStandardMaterial({map:t,metalness:.25,roughness:.42})));p.position.set(0,ph+.004,0)}
 /* eküri renginde kurdele */
 for(const s of [-1,1]){const g=new T.PlaneGeometry(.030,.17,1,6),q=g.attributes.position;for(let i=0;i<q.count;i++){const y=q.getY(i),t=(.085-y)/.17;q.setZ(i,.020*Math.sin(t*5+s)*t);q.setX(i,q.getX(i)+s*.018*t)}g.computeVertexNormals();const b=ekle(g,netKal(new T.MeshStandardMaterial({color:new T.Color(s<0?o.forma.a:o.forma.b),roughness:.45,metalness:0,side:T.DoubleSide})));b.position.set(s*(kulp[0]+(o.gazi?.010:.002)),kulp[1]-(o.gazi?.066:.072),.006)}
 k.scale.setScalar(o.gazi?1.18:[1.12,1.10,1.10,1.12][o.tur%4]);k.userData={kulp,tepe,taban:o.gazi?.120:.086};return k}
 return kupaYap};
const KAPAK=(()=>{
 const pi=Math.PI,DM=DISMEKAN,AGAC=['jak','fistik','servi','simsir'];
 /* o: {at:görünüş, no, forma:[a,b], desen, kask, sahip:görünüş, kosu, yil, hip, sehir, gun, gazi, altin, w, h} -> resim (canvas) ya da null */
 async function cek(o){
  const kap=document.createElement('div');kap.style.cssText='position:fixed;left:-5000px;top:0;width:'+o.w+'px;height:'+o.h+'px;pointer-events:none';kap.setAttribute('aria-hidden','true');document.body.append(kap);let q=null,cik=null;
  try{
   const yag=weatherOf(o.gun)>0,kis=mevsimOf(o.gun)===0;o.gok=yag?'goky9':kis?'gokb9':'gok9';const kis9=KISI.temiz(o.sahip),[D,ku]=await Promise.all([DM.topla(['ahir-zemin','ahir-zemin-n','cim9','cimn9',o.gok,DM.DAG[o.sehir][0],...DM.agacDosya(AGAC,kis,getGrade()<2)]),HALKA.bekle(kap,()=>true),KISI.hazirla(kis9)]);if(!ku)return null;
   q=BAKEV.dis(kap,ku,D,o,{yon:.50,el:.56,gen:4.6,cimY:-.02});const {T,sc,ren,cam,S,D:TD,golge,put,std,tex,V,mobil}=q,y=(a,b)=>[a,-b];ren.toneMappingExposure=yag?1.42:1.14;
   /* halı */
   if(!o.kupasiz){const t=tex(1024,640,(c,a,b)=>{c.fillStyle='#7d0f1c';c.fillRect(0,0,a,b);const r=q.rasgele(4411);for(let i=0;i<14000;i++){c.fillStyle=r()<.5?'rgba(255,120,110,.05)':'rgba(20,0,4,.09)';c.fillRect(r()*a,r()*b,1+r()*3,1+r()*2)}c.strokeStyle='#d9b25a';c.lineWidth=9;c.strokeRect(22,22,a-44,b-44);c.lineWidth=2.5;c.strokeRect(38,38,a-76,b-76)}),p=put(new T.PlaneGeometry(7.4,4.7),std(0xffffff,{map:t,roughness:.96}),.15,.006,.45);p.rotation.x=-pi/2;p.receiveShadow=true}
   /* fon: yayıncı, hipodrom ve koşunun adı sıra sıra */
   {const ad=[['AT TV','italic 900 58px Arial','#f6dc92'],[buyukU(o.hip),'700 46px "ATM Dar",Arial','#ffffff'],[buyukU(o.kosu),'700 46px "ATM Dar",Arial','#f6dc92'],[amrMi()?'AT TV':'AJK','italic 900 58px Arial','#ffffff']],t=tex(mobil?1024:2048,mobil?512:1024,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#123258');g.addColorStop(1,'#0a1b33');c.fillStyle=g;c.fillRect(0,0,w,h);c.scale(w/2048,h/1024);c.textAlign='center';c.textBaseline='middle';for(let j=0;j<8;j++)for(let i=0;i<7;i++){const [m,f,r]=ad[(i+j*2+(j>>1))%4];c.font=f;c.fillStyle=r;c.globalAlpha=.80;const x=146+i*292.6+(j%2?146.3:0),yy=72+j*126;for(const e of [0,-2048])c.fillText(m,x+e,yy,216)}}),p=golge(put(new T.PlaneGeometry(9.4,4.7),std(0xffffff,{map:t,roughness:.85}),.1,2.36,-2.7),false);p.receiveShadow=true;const k=std(0xc8cdd1,{metalness:.8,roughness:.35});for(const x of [-4.65,4.85])golge(put(new T.CylinderGeometry(.05,.05,4.8,14),k,x,2.4,-2.7));golge(put(new T.BoxGeometry(9.7,.07,.07),k,.1,4.74,-2.7))}
   const cic=()=>{const m=new T.MeshStandardMaterial({roughness:.74,metalness:0,side:T.DoubleSide});m.envMapIntensity=.45;m.onBeforeCompile=s=>{s.vertexShader='attribute vec3 aRenk;attribute float aAo;varying vec4 vRk;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRk=vec4(pow(aRenk,vec3(2.2)),aAo);');s.fragmentShader='varying vec4 vRk;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=vRk.rgb*mix(.55,1.,vRk.a);').replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n reflectedLight.indirectDiffuse*=mix(.5,1.,vRk.a);')};m.customProgramCacheKey=()=>'toren-cicek';return m};
   if(!o.kupasiz){const g=S.geo(TD.H.saksi,TD),m=cic();[[-3.0,2.0,1.1],[3.3,2.0,1.1],[-3.1,-1.7,1.0],[3.5,-1.7,1.0]].forEach(([x,z,b],i)=>{const k=golge(put(g,m,x,.01,z));k.rotation.y=i*1.7;k.scale.setScalar(b)})}
   DM.agac(q,D,'jak',[[-9,-12,9,1,.4],[9,-13,10,3,.6]],{kis,parlak:1.35});DM.agac(q,D,'fistik',[[0,-16,11,2,.5]],{kis,parlak:1.35});
   /* at ve jokeyi */
   const a=S.yap({no:o.no||1,...o.at,forma:o.forma[0],forma2:o.forma[1],desen:o.desen??4,kask:o.kask??2,ortu:['#f4f2ea','#14202b'],buyuk:!mobil,kapuson:null,post:false,bandaj:null,bandajArka:false}),AK=new T.Group;a.ayrinti(mobil?1:0);for(const m of a.parca)golge(m);a.kok.scale.setScalar(a.olc);AK.add(a.kok);sc.add(AK);q.at={a,k:AK};const [fx,fz]=[Math.cos(.66),Math.sin(.66)];AK.rotation.y=Math.atan2(fx,fz);
   a.poz({faz:0,w:0,yur:0,t:7.4,kalk:.80,otur:1,serbest:true,selam:1,ekle:{boyun1:.04,kulakL:.10,kulakR:.10}});{let e=9;for(const n of ['otirnakL','otirnakR','atirnakL','atirnakR']){const p=a.kemikYer(n);e=Math.min(e,p[1])}void e}
   if(!o.kupasiz)golge(a.takili(S.geo(TD.H.celenk,TD),cic()));AK.updateMatrixWorld(true);
   /* kupa */
   const kupa=o.kupasiz?null:KUPA9(q,S)(sc,{toren:{kok:a.kok,poz:p=>a.poz(p)}},{...(o.vd||{}),ad:kosuAd9(o.kosu),yil:o.yil,gazi:o.gazi,altin:o.gazi||o.altin||!!o.vd,tur:hashStr('kupa'+o.kosu)%4,forma:{a:o.forma[0],b:o.forma[1]}}),KU=kupa&&kupa.userData;a.poz({faz:0,w:0,yur:0,t:7.4,kalk:.80,otur:1,serbest:true,selam:1,ekle:{boyun1:.04,kulakL:.10,kulakR:.10}});
   /* at sahibi: kupa başının üstünde */
   const Y=KISI.kur(T,kis9,{ekuri:o.forma}),K=new T.Group;Y.kok.scale.setScalar(1);Y.I.kok.position.y=0;K.scale.setScalar(Y.olc);K.add(Y.kok);sc.add(K);q.kisi={y:Y};K.position.set(-.98,-Y.taban*Y.olc,1.24);K.rotation.y=-.10;K.updateMatrixWorld(true);
   if(!kupa){/* yumruğu havada, öteki eli atın omzuna doğru */Y.I.dur({t:2,o:1.3,gov:[.10,.03],bas:[-.06,.03],R:{h:[-.24,1.93,.10],y:[-.9,-.4,-.2],av:[-.1,.1,1]},L:{h:[.30,1.02,.16],y:[.8,-.7,-.4],av:[-.6,-.4,.2]}});if(Y.canli)Y.canli.gul.value=1}else{const kal=1,oy=Y.J.bbas[1]/1.533,ks=kupa.scale.x/Y.olc,tt=1,gx=KU.taban*ks+.012,gy=.050*ks*tt,kh=1.865*kal*oy,kz=.230;Y.I.dur({t:2,o:1.3,gov:[0,.04],bas:[0,.02],L:{h:[gx,kh+gy,kz],y:[.8,-1,-.2],av:[-1,.55,.15]},R:{h:[-gx,kh+gy,kz],y:[-.8,-1,-.2],av:[1,.55,.15]}});const w=K.localToWorld(V(0,kh-Y.taban*0,kz));kupa.position.copy(w);kupa.rotation.y=K.rotation.y;if(Y.canli){Y.canli.gul.value=1;Y.canli.bak.value.set(0,-.02)}}
   /* seyis: yuları tutar */
   const se=BAKEV.seyisKur(q,o.forma[0]);se.K.position.set(1.86,0,.98);se.K.rotation.y=-.22;se.s.dur({t:3,o:2.2,bas:[.06,.01],R:{h:[-.42,1.17,.22],y:[-.6,-1,-.5],av:[.2,-1,0]}});se.K.updateMatrixWorld(true);const ip=golge(put(new T.CylinderGeometry(.009,.009,1,8),std(0xb3202c,{roughness:.6})),true,false);q.b9.set(...a.noktaTasi('cene',S.H.gem.L)).applyMatrix4(a.kok.matrixWorld);q.e9.set(...se.s.avuc.R).applyMatrix4(se.K.matrixWorld);q.kay9(ip,q.b9,q.e9);
   const as=o.w/o.h,dar=as<1.5?1.5/as:1;ren.setPixelRatio(1);ren.setSize(o.w,o.h,false);cam.aspect=as;cam.fov=2*Math.atan(Math.tan(31.5*pi/360)*Math.pow(dar,.75))*180/pi;cam.near=.1;cam.far=900;cam.updateProjectionMatrix();{const k=o.kam||[.16,1.50,7.0,.10,1.56,.70,0];cam.position.set(k[0],k[1],k[2]);cam.lookAt(k[3],k[4],k[5]);if(k[6]){cam.fov=k[6];cam.updateProjectionMatrix()}}
   /* dokuların yüklenmesi için iki kare: ilki ısıtır */
   ren.render(sc,cam);await new Promise(f=>setTimeout(f,o.bekle??180));ren.render(sc,cam);cik=document.createElement('canvas');cik.width=o.w;cik.height=o.h;cik.getContext('2d').drawImage(ren.domElement,0,0)
  }catch(e){console.warn('Kapak fotoğrafı',e);cik=null}
  finally{try{if(q){q.cv=ren9(q);if(q.kisi)q.kisi.y.at();q.sira=null;HALKA.bosalt(q)}}catch(e){}kap.remove()}
  return cik}
 const ren9=q=>q.ren.domElement;
 return{cek}})();
/* ===== GAZETE (28.12.2026-5) =====
   Büyük galibiyetin ertesi sabahı gazete çıkar: kapakta at, jokeyi ve kupayı kaldıran sahibi. Haber koşunun gerçek sonucundan yazılır.
   Kendi atın kazandıysa gazete sabah kendiliğinden açılır; başkasının kazandığı büyük koşular Genel Bakış'taki karttan okunur.
   Kayıtta yalnız koşunun bilgisi durur (G.gaz); sayfa her açılışta yeniden çizilir. Ligde iki oyuncu da aynı haberi okur. */
const GAZ_AD=DIL.en?'HOOFBEAT':'NAL SESİ',GAZ_HIP=['Veliefendi','Ankara 75. Yıl','Şirinyer','Yeşiloba','Osmangazi','Şanlıurfa','Elazığ','Kartepe','Antalya','Diyarbakır','Dubai','York','Paris','Tokyo'];
const gazBuyuk=s=>buyukU(s),
 /* yabancı adlarda I harfinin küçüğü i olur (DIVINE GIFT: Divine Gift), Türkçe adlarda ı (SINIR KARTALI: Sınır Kartalı). At listesindeki yabancı kelimeler: */
 YABI=new Set('ABRUZZI ACOUSTIC ACTION ADALINEBOWMAN ADDICT ADDISON AFAMIA AGAIN AGGRESIVE AGILE AGRESIVE AIBHILIN AIMUS AINT AIR ALITALIA ALKALI ALLIANCE ALLIANOI ALMIGHTY ALRIGHT AMAZING AMERICA AMERICAN ANATOLIAN ANTIGONIA APPROPRIATE ARCTICA ARISTOCAT ASSASSIN ATOMIC ATTRACTIVE AURELIA AUTHORION AUTHORITY AVENGING BALCIDEDE BALDWIN BALTIMORE BANDIDITA BANDIERA BARNADELLI BATAILE BATTERINI BAWIKAL BEAUTIFUL BEGIN BELIEVER BELLAFINA BELLICOSO BERRYWING BIG BIGBOYCAPRICE BIGTIME BIRD BITTERSWEET BLITZ BLIZZARD BOARDING BOMBOLONI BOREALIS BRAIN BRIANA BRIDE BRIDGERTON BRIELLA BRILLIANCE BRILLIANTMAN BRISE BURNING BUSINESS CALEDONIE CALIBRATION CALIFORNIA CALIMERO CALLATIS CAMELIA CANARIA CANDIA CAPITAL CAPTAIN CARITA CARRI CASSOMEISTER CENTURIES CERENITY CETRION CHAIN CHAMPION CHAMPIONS CHARLIE CHARMING CHICA CHILD CHILDREN CHILEAN CHILO CHIRON CID CIRCUIT CITY CIX CLARISSA CLIPS COMING COMPETITOR CONTINUOUS CORDELIA CORDIALE CREATIVE CRIMEAN CRIMINAL CRIMSON DAHIRA DAISY DANCING DANZIBOR DARLING DELICIAS DELIGHT DERNIERE DESTINATION DESTINO DESTRUCTIVE DETERMINED DI DIAMOND DICE DIL DILDAR DIRAXTER DIRE DISASTER DISCOVERY DISTANCE DIVA DIVINE DOLPHIN DUBAI DUBLIN ECLIPSE EGOISTA EIGHTEEN ELITE ELSENORDELOSCIELOS ELYSIUM ENGINE ENTITY EOUATI ESPRIT ESTIMATE ETIQUETTE EUROFIGHTER EVDOXIA EVERYTHING EXIREL EXIT FAIRY FALCONGIRL FANTASTIC FASTWING FELICIA FESTIVAL FIDDLE FIG FIGHT FIGHTING FIGLIA FILIUS FINAL FINALE FINALLY FINESSE FINISH FIRE FIREBLADE FIREWOOD FIRST FIT FIZZY FLASHING FLEXIMAN FLIGHT FLIPENDO FLOKI FLORENTINA FLOWING FLYING FORTHCOMING FORTISSIMO FOUNTAIN FREEZING FREQUENTIST FREYDIS FUCHICHO FURIOUS FURIOUSD GANDOLFINI GENIUS GIANT GIFT GIO GIPSY GIRALAMO GIRL GIVE GIVEN GLACIUS GLADIADOR GLITTER GLOIRE GRAIN GRAVITAS GRAVITY GREENLIFE GRIFFIN GRILS GRINGA GUIDE GULIETTA HAMMERWICH HAPPINESS HAVASUPAI HENAIRE HIDALGO HIGH HILDA HILL HILLS HIRAETH HOLIDAY HORIZON HURRICANE I IBAN ICARDI ICE IDYLL ILGARCAN ILGAZ ILLEGAL IMAGINE IMMOBILIARE IMMORTAL IMPERATORE IMPERIAL IN INCISI INCOME INDIANA INEVITABLE INFERNO INFINITE INFLUENCE INFORMACTION INNERBLOOM INSURANCE INTERVAL INTOCABLE INVENTION INVICTUS INVINCIBLE IQRA IRISH IRMAK IRON IRRITABLE IS ISLAND IT ITS IZZY JIMDEMA JULIESARY JUNIOR KAGAMI KARPATINO KATIE KATRINA KHIOS KHITCHIBA KIMDRAKA KINDBERO KINDNESS KING KINGDOM KINGS KINOWA KINZHAL KISS KLEIN KLIMMORE KNIFE KONNICHIWA KYLIAN KYLIE LADYBIRD LAGRIMAS LANNISTER LEAVING LEONI LIBERATUS LIFE LIGHT LIGHTNING LIKE LILLE LINARES LINDA LINE LINGO LION LISA LISIMBA LITTLE LIVE LIVES LONGEVITY LOVESICK LOVIE LUCIA LUCIELE LUMINA LUPELIUS LUPIN MADRIGOR MAGGIE MAGIC MAGICAL MAGNETIC MAGNIFICANT MAIA MAJESTIC MAMDANI MANCUNIAN MANGUDAI MANIAC MARIA MARINA MARION MARISCAL MAUI MAVERICK MAXIMAND MAXIMUS MEANING MEDGIDIA MEDITERRANEAN MEISTER MELIAN MELONCITTO MELONI MELORIA MERCIER METALIVE MI MICKEY MIDNIGHT MIGELI MILE MILENIUM MILKYWAY MILLENNIUM MILLIONS MIN MINISTER MIO MIRACLE MIRAGE MIRANDA MIRIK MIRROR MISFIT MISS MISSBANG MISSION MISTER MITRA MITROS MONICA MONIQUE MOONFAIRY MORIARTY MOUNTAIN MUHIB MULIER MYBOYFRIEND MYSARIA MYSTIC MYSTICAL MYSTIQUE MYTHICAL NALIN NATIONAL NATIVE NERISSA NI NIGHT NIGHTFLYERS NIGHTMARE NIGHTROW NIKO NINE NINJA NOBIL OFFENSIVE OHIO OHRID OLIVA OLUNIA OPPENHEIMER ORBITAL ORION ORIRI OSIMHEN OSULLIVAN PACIFIC PAGANINI PAPERCLIP PARADISE PARMIGIANO PASSACAGLIA PATRICK PERIWINKLE PERSIAN PETIT PETITE PETRIKORA PICCADILLY PIER PILLOW PILOT PINEAL PINK PIPELINE PIPER PIPO PISTACHIO PIT PITFALL PLIOSAUR POINT PORSHIA POTANIN POTOCHNITSA PRESIDENTS PRIMAL PRIME PRINCE PRINCESS PROMISE PROTI PRYTANIA QUALITY QUEIMADA QUERCYNOIS QUIET QUIQUE RACING RADAGIA RAIDER RAIDERS RAIN RAINBOW RAPID RAZENOID REALISTIC REDATIVE REFLECTION REGIA REGISTA REIGN REMAINS RETTILINEO RHINE RIBELLA RICARDO RICHWOOD RICO RIDE RIDING RIGHT RING RISE RISING RIVELYA RIVER RIVIAN ROCINANTE ROCKIN ROCKING ROLLING ROMANTIC RONNIE ROSARIO RUMBITA RUNNING SAADGIRL SAIL SALONIKATOR SAVIOR SCARGIVER SELLYGIRL SENSHI SENTINEL SEQUOIA SHIMMER SHINDINDINE SHINE SHINING SHINNY SHINO SHIP SHIRIN SIAYER SIBLINGS SIDE SIDNEY SIEGREICH SIENTO SILENT SILKY SILLAGE SILVEN SILVER SIMAZE SINCERO SING SINGLE SINISTRA SIRIUS SISTERS SISTINO SIX SKIN SKYDIVE SNOWDRIFT SOCIAL SOLDIER SOLID SOVEREIGN SOVERIGN SPECIAL SPEEDING SPEEDTAIL SPIC SPICE SPIDER SPIRIT SPIRO SPLENDID SPRING SPRINGS SPRINT STARFIRE STARLINK STEVIA STRIKE SUBUTAI SUFERING SUNLIGHT SUPERIOR SUPERLINE SUPERSONIC SUPINATOR SURPRISE SURVIVOR SUSIE SWIFT SWISS SYNDICATION TALLIN TEMERARIO TENACIOUS THIEF THINDER THIS THRILLER TI TIEDOLI TILO TIME TIMELESS TIMETEX TIMEWARDEN TIMEWAY TIZ TIZONA TIZWAY TONCHI TRALITOS TULIP TURKISH TWISTER TYWIN UNICORN UNION UNPREDICTABLE UYGURGIRL VALDORCIA VALENTINE VALERIA VIA VICENTE VICTIS VICTOR VICTORIA VICTORIFLY VICTORMAN VICTORY VICTORYS VIKING VINCITORE VIOLET VIRGINIA VISENYA VISERRA VITA VIZCAYA VOGLIO VOICE VOILA VOLITIVO WAIT WAITING WAKABAYASHI WARRIOR WARRIORS WASABI WHISPER WHITE WHIZBANG WILD WILL WIN WIND WINDS WINELA WING WINGED WINGS WINNER WINNING WINS WISH WIT WITH WIZARD WORKIN WRIST WRITE YONAGUNI YOSEMITE YURIBOYKA ZENITH ZIBBOOSH ZIO ZIZKA'.split(' ')),
 gazBas=s=>String(s||'').replace(/[^\s.'-]+/g,w=>{if(/^[IVX]{2,}$/.test(w))return w;if(YABI.has(w)||amrMi()&&!DUN_TRK.has(w)&&/^[A-Z’'0-9]+$/.test(w))return w.charAt(0)+w.slice(1).toLowerCase();const k=w.toLocaleLowerCase('tr-TR');return k.charAt(0).toLocaleUpperCase('tr-TR')+k.slice(1)});
/* büyük harf: İngilizcede i, I olur */
const gazUst=s=>DIL.en?DIL.tr(String(s)).toUpperCase():gazBuyuk(s);
const gazAdi=n=>{const s=String(n).replace(/ K\.$/i,' Koşusu');return /^TBMM/.test(s)||/[a-zçğıöşü]/.test(s.replace(/ Koşusu$/,''))?s:gazBas(s)},gazKosu=o=>o.nm?gazAdi(o.n):String(o.n);
/* ad + in eki: Tamgaç'ın, Koç'un, Ali'nin */
function gazIn(ad){const s=String(ad).toLocaleLowerCase('tr-TR').replace(/[^a-zçğıöşü]/g,''),u=[...s].filter(c=>'aeıioöuü'.includes(c)).pop()||'i',e='aı'.includes(u)?'ı':'ei'.includes(u)?'i':'ou'.includes(u)?'u':'ü';return ad+"'"+('aeıioöuü'.includes(s.slice(-1))?'n':'')+e+'n'}
const gazPara=v=>amrMi()?(v/DOLAR>=1e6?String((v/DOLAR/1e6).toFixed(1)).replace('.0','').replace('.',',')+' milyon dolar':(v/DOLAR>=1e4?Math.round(v/DOLAR/1000)+' bin dolar':Math.round(v/DOLAR).toLocaleString('tr-TR')+' dolar')):v>=1e6?String((v/1e6).toFixed(1)).replace('.0','').replace('.',',')+' milyon lira':Math.round(v/1000)+' bin lira';
/* fark: [arasında ... vardı, ... kazandı] */
function gazFark(f){const m=marginName(f).toLocaleLowerCase('tr-TR');return / farkı$/.test(m)?[m,m+'yla']:[m+' fark',m+' farkla']}
/* formanın renkleri ve deseni: koşudaki 3B formayla aynı kural */
function gazForma(u){
 if(u.forma10){const f=u.forma10,h=c=>typeof c==='number'?'#'+c.toString(16).padStart(6,'0'):c;return[h(f.a),h(f.b),f.d,f.k]}
 const t=hashStr(HORSES[u.h][0])>>>0,q=k=>(Math.imul(t^k*0x9E3779B1,0x85EBCA6B)>>>8)%1000/1000,a=u.color||'#c4122f';let b=u.color2||a;
 if(b===a){const n=parseInt(a.slice(1),16),l=((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)/255,s=q(17);b=l>.67?(s<.5?'#14213d':s<.8?'#7a1022':'#0d3b2a'):(s<.62?'#f6f3ea':s<.88?'#f4c21c':'#101318')}
 const k=u.mine?(G.kim||{}):u.stable&&G.online&&OL?kimUye((OL.mems||[]).find(m=>m.stable===u.stable)):null,sec=k&&k.d!=null;return[a,b,sec?+k.d:u.mine?4:Math.floor(q(8)*11),sec?+k.k||0:Math.floor(q(9)*6)]}
/* izlenmeyen koşunun derecesi: izlenenle aynı hız kuralı */
function gazSure(r,U){if(R&&R.tv&&R.tv.finish>0&&isFinite(R.tv.finish))return R.tv.finish;const km=r.dist/1000,p=Math.max(...U.map(u=>u.perf||60));let v=(16.85-.8*(km-1.2))*(r.srf!=='Çim'?.972:1)*(r.breed==='A'?.885:1);v*=1+Math.max(-.02,Math.min(.035,.0018*(p-60)));if(weatherOf(G.day)===2)v*=.98;return r.dist/v+((hashStr(r.name+G.day)>>>0)%100)/100}
/* koşu sonuçlanınca: büyük koşuysa ya da kendi atın kazandıysa haberin bilgisi koşuya yazılır */
function gazNot(r,order,x){
 try{const w=order[0];if(!w||!G||R.demo||R.replay||order.length<2)return;const ben=!!w.mine;if(!r.named&&!ben)return;const L=order.slice(0,5),eku=u=>u.mine?G.stable:(u.stable||HORSES[u.h][5]);
  r.gz={h:L.map(u=>u.h),j:L.map(u=>JOCKEYS[u.j][0]),e:L.map(eku),f:R.protDeg||R.margin==null?null:+(+R.margin).toFixed(5),p:R.photo&&!R.protDeg?1:0,s:+gazSure(r,order).toFixed(2),gy:+(x.gny[w.h]||0).toFixed(2),k:x.sira[w.h]??9,b:ben?1:0,u:!!(w.stable&&!ben)?1:0,c:order.length,no:(w.lane||0)+1,fr:gazForma(w),pr:Math.round(r.purse*ikrPay()[0]),d:R.protDeg&&x.prot&&x.prot.ok&&!(x.dq&&x.dq.p===1)?HORSES[x.prot.a.h][0]:0,...(x.dq&&x.dq.p===1?{dt:HORSES[x.dq.h][0]}:{}),oy:r.oy&&r.oy.h===w.h&&!R.protDeg?r.oy:0,tc:0}}catch(e){console.warn('Gazete notu',e)}}
/* gün kapanırken: o günün en büyük haberi gazeteye girer */
function gazGunluk(){
 try{kupaTopla()}catch(e){console.warn('Kupa kaydı',e)}const P=G.program;if(!P||!P.races)return;const A=P.races.filter(r=>r.gz);if(!A.length)return;
 const puan=r=>r.gz.b*1e4+(asilMi(r.name)?5e3:0)+(r.named?1e3:0)+r.purse/1e6,r=A.sort((a,b)=>puan(b)-puan(a))[0],z=r.gz,h=HORSES[z.h[0]],gazi=asilMi(r.name),L=((G.hlog||{})[z.h[0]]||[]).filter(e=>e.y===G.year),rec=(G.rec&&G.rec.gazi||[]).at(-1);
 let ilk=0;if(z.b&&!G.gazI){const w=Object.values(G.stats||{}).reduce((t,s)=>t+(s.w||0),0);if(w<=1)ilk=1;G.gazI=1}if(!r.named&&!ilk&&z.gy<15)return; /* sıradan galibiyet gazeteye girmez: isimli koşu, ilk zafer ya da büyük sürpriz */
 const o={g:G.day,y:G.year,n:r.name,t:r.track,m:r.dist,pi:r.srf,nm:r.named?1:0,...z,h:z.h.map(i=>HORSES[i][0]),irk:h[1],cins:h[2],yas:ageOf(z.h[0]),bab:h[7]||'',sz:[L.length,L.filter(e=>e.p===1).length],ad:z.b||z.u?(sahipAd(z.e[0])||''):'',gazi:gazi?1:0,tc:(gazi||amrMi()&&r.name===AMR_TAC[2])&&rec&&rec.y===G.year&&rec.tc?1:0,an:z.b&&G.trainer>=0?TRAINERS[G.trainer][0]:'',kz:L.reduce((t,e)=>t+(e.pr||0),0),
  dg:P.races.filter(q=>q!==r&&q.done&&q.result&&q.result[0]).slice(-6).map(q=>[q.name,q.result[0].name]),hv:G.day<SD()?[havaAd(G.day+1).replace(/[^\p{L}\s,]/gu,'').trim(),isi9(G.day+1,r.track),SEHIR[r.track]]:null};
 if(ilk)o.ilk=1;
 (G.gaz=G.gaz||[]).push(o);
 while(G.gaz.length>26){const i=G.gaz.findIndex(q=>!q.b);G.gaz.splice(i<0?0:i,1)}}
/* ===== haberin dili ===== */
/* veda haberi: kariyerin dökümü */
function gazVeda(o){const m=o.om||{},K=m.K||[],at=o.h[0],sahip=o.ad||gazBas(o.e[0]),jk=gazBas(o.j[0]),P=[],q=o.sk;
 P.push(gazYer(o.t)+" dün bir veda vardı. "+gazIn(sahip)+' '+o.yas+' yaşlı '+(o.irk==='A'?'Arap':'İngiliz')+' safkanı '+at+', boynunda çelenkle son kez dolu tribünün önünden geçti. Jokeyi '+jk+' kalabalığı selamladı, tribünden gül yaprakları döküldü.');
 if(q)P.push(q[0]+' koşusu son koşusu oldu. '+(q[1]===1?'Safkan bitişi önde geçti, kariyerini birincilikle kapattı.':q[1]<=3?'Safkan son koşusunda '+q[1]+'. oldu.':'Bu kez ilk üçe giremedi, alkışlar yine de onundu.'));
 P.push((m.sn>1?m.sn+' sezonda ':'Tek sezonda ')+o.sz[0]+' koşuya çıktı, '+o.sz[1]+' kez birinci geldi, '+m.t+' kez ilk üçe girdi. Toplam ikramiyesi '+gazPara(o.kz)+'.');
 if(K.length)P.push((m.n>1?'Kazandığı '+m.n+' kupa arasında ':'Müzesinde ')+K.slice(0,3).map(k=>k[1]+' '+gazAdi(k[0])).join(', ')+(m.n>1||/Kupası$/.test(gazAdi(K[0][0]))?'':' kupası')+' var.');
 if(m.jk&&m.jk[1]>1)P.push('En çok '+gazBas(m.jk[0])+' ile koştu: birlikte '+m.jk[1]+' koşu'+(m.jk[2]?', '+m.jk[2]+' birincilik':'')+'.');
 P.push('Törenin sonunda at sahibi '+sahip+' veda kupasını kaldırdı. '+at+' bundan sonra haradaki çayırda yaşayacak.'+(o.bab?' Safkan, '+o.bab+' yavrusuydu.':''));
 return{ust:'VEDA TÖRENİ  •  '+gazBuyuk(gazPist(o.t)),at,fiil:m.san?'ŞAMPİYONA VEDA':'PİSTLERE VEDA ETTİ',spot:(m.n?m.n+' kupa, ':'')+o.sz[1]+' birincilik. Tribünler '+(m.san?'şampiyonu':'safkanı')+' ayakta uğurladı.',P,sahip,dr:''}}
function gazYazi(o){if(o.yl)return yilYazi(o);
 if(DIL.en&&window.DIL_GAZETE)return DIL_GAZETE.yazi(o);if(o.vd)return gazVeda(o); /* İngilizce haber sözlük dosyasında yazılır */
 const at=o.h[0],kosu=gazKosu(o),boy=o.f==null?null:gazFark(o.f),nb=o.f==null?0:o.f/.013,sec=(hashStr(at+o.y+'_'+o.g)>>>0),dr=tvClock(o.s),sahip=o.ad||gazBas(o.e[0]),irk=o.irk==='A'?'Arap':'İngiliz',g=o.gy?String(o.gy.toFixed(2)).replace('.',','):'';
 let fiil;if(o.tc)fiil='ÜÇLÜ TACI TAMAMLADI';else if(o.gazi)fiil=amrMi()?'DERBY’Yİ KAZANDI':'GAZİ’Yİ KAZANDI';else if(o.ilk)fiil='İLK ZAFERİ GETİRDİ';else if(o.d)fiil='MASADA KAZANDI';else if(o.dt)fiil='TARTIDA KAZANDI';else if(o.f!=null&&o.f<.0015)fiil='BURUN FARKIYLA';else if(nb>=4)fiil='RAKİP TANIMADI';else if(o.gy>=10)fiil='SÜRPRİZ YAPTI';else if(o.f!=null&&o.f<.0065)fiil='SON ANDA GÜLDÜ';else if(o.k===0)fiil='FAVORİ GELDİ, KAZANDI';else fiil=o.nm?['KUPAYI ALDI','KUPAYA UZANDI','KUPANIN SAHİBİ'][sec%3]:'KAZANDI';
 const ust=(o.nm?gazBuyuk(kosu):gazBuyuk(o.n))+'  •  '+gazBuyuk(gazPist(o.t))+'  •  '+gazMesB(o.m,o.t)+' '+gazBuyuk(o.pi);
 /* özet: iki cümle */
 const spot=(o.d?o.d+' bitişte öndeydi, komiserler sırayı değiştirdi. ':o.dt?o.dt+' bitişte öndeydi, tartıda eksik çıkınca diskalifiye edildi. ':boy?(nb<.5?o.h[1]+' ile son metreye kadar yan yana gelen safkan, bitişte '+boy[1]+' öndeydi. ':'Safkan bitişte '+o.h[1]+' ile arasına '+boy[0]+' koydu. '):'')+(o.gy>=10?'Ganyanı '+g+'.':o.k===0?'Koşunun favorisiydi.':'Ganyanı '+g+'.');
 const P=[];
 P.push(gazYer(o.t)+" dün koşulan "+gazMes(o.m,o.t)+' '+(o.nm?gazNe(kosu,o.t):o.n+' koşusunu')+' '+gazIn(sahip)+' '+o.yas+' yaşlı '+irk+' safkanı '+at+' kazandı. Jokeyi '+gazBas(o.j[0])+', derecesi '+dr+'.');
 /* koşunun öyküsü: motorun tuttuğu sıralardan */
 const q=o.oy;if(q&&q.s&&q.s[2]>0){const S=['','ilk','ikinci','üçüncü','dördüncü','beşinci','altıncı','yedinci','sekizinci','dokuzuncu','onuncu'],n=v=>S[v]||v+'.',c=[];
  if(q.g>.24)c.push("Start'ta geç çıkan "+at+' koşuya geriden başladı.');
  const i0=q.s[0],a=q.s[1],b=q.s[2],d=q.s[3];if(i0===1&&a===1&&b===1)c.push(c.length?'Buna rağmen kısa sürede öne geçti ve liderliği bitişe kadar bırakmadı.':'Koşuya önde başlayan safkan liderliği bitişe kadar bırakmadı.');
  else if(a===1&&b===1)c.push('İlk metrelerde '+n(i0)+' sırada giden safkan yarı yolda öne geçti, sonra yerini kimseye vermedi.');
  else if(b>=5)c.push('Son viraja '+n(b)+' sırada giren '+at+', düzlükte rakiplerini tek tek geçti.');else if(b>1)c.push('Son viraja '+n(b)+' sırada giren safkan '+(d===1?'son iki yüz metrede öne geçti ve yerini korudu.':'düzlüğün sonunda öne çıktı.'));else c.push('Safkan, son viraja en önde girdi ve arkasındakilere yol vermedi.');
  if(q.k>2.2)c.push('Virajları dıştan dönmesi de sonucu değiştirmedi.');else if(q.k<.8&&b<=4)c.push('Virajları rayın dibinden dönerek yoldan kazandı.');c.push(q.t===2?'Koşu yüksek tempoda geçti.':q.t===0?'Tempo uzun süre düşük kaldı, koşu düzlükte çözüldü.':'');P.push(c.filter(Boolean).join(' '))}
 P.push((o.d?o.d+' koşuyu önde bitirmişti. Komiser heyeti yol kesme gerekçesiyle bu atı geriye aldı, birincilik '+at+' adına yazıldı. ':o.dt?o.dt+' koşuyu önde bitirmişti. Jokeyi koşu sonu tartısında eksik çıkınca at diskalifiye edildi, birincilik '+at+' adına yazıldı. ':'')+o.h[1]+' ikinci'+(o.h[2]?', '+o.h[2]+' üçüncü':'')+' oldu. '+(o.p?'Kazanan ancak foto finişten sonra belli oldu. ':'')+'Koşuya '+o.c+' at katıldı.');
 P.push((o.k===0?'Bahislerde ilk sırada gösterilen safkan '+g+' ganyan verdi. ':o.gy>=10?'Bahislerde pek şans tanınmayan safkan '+g+' ganyan verdi. ':'Kazananın ganyanı '+g+' oldu. ')+(o.sz[0]>1?'Bu sezon '+o.sz[0]+' kez koşan at '+(o.sz[1]>1?o.sz[1]+' birincilik aldı.':'ilk birinciliğini aldı.'):'Safkanın bu sezonki ilk koşusuydu.'));
 P.push((o.nm?'Kupayı ':'Kazananı ')+'at sahibi '+sahip+(o.nm?' kaldırdı. ':' yerinde karşıladı. ')+'Birincilik ikramiyesi '+gazPara(o.pr)+'.'+(o.bab?' '+at+', '+o.bab+' yavrusu.':'')+(o.tc?(amrMi()?' Safkan aynı yıl Louisville Derby, Old Line Classic ve Long Island Classic koşularını kazanarak Üçlü Taç’a ulaştı.':' Safkan aynı sezonda Tay Deneme, Haliç ve Gazi koşularını kazanarak Üçlü Taç’a ulaştı.'):'')+(o.ilk?' Bu, ekürinin ilk galibiyeti.':''));
 return{ust,at,fiil,spot:spot.trim(),P,sahip,dr}}
/* ===== sayfanın çizimi ===== */
/* Türkçe heceleme: sütun sonunda kelime bölünür */
function gazHece(w){if(DIL.en)return window.DIL_GAZETE?DIL_GAZETE.hece(w):[];const L=[...w],u=c=>'aeıioöuüAEIİOÖUÜ'.includes(c),K=[];let i=0,b=0;const V=[];L.forEach((c,k)=>{if(u(c))V.push(k)});for(let k=1;k<V.length;k++){const ara=V[k]-V[k-1]-1,kes=ara===0?V[k]:V[k]-1;K.push(kes)}return K.filter(k=>k>=2&&w.length-k>=2)}
function gazCiz(o,foto,forma,Q=1){if(o.yl)return yilCiz(o,foto,Q);
 const W=1400,H=1980,c=document.createElement('canvas');c.width=W*Q;c.height=H*Q;const x=c.getContext('2d');x.scale(Q,Q);const Y=gazYazi(o),B='"ATM Gazete Bas",Georgia,serif',A='"ATM Gazete Alt",Georgia,serif',M='"ATM Gazete Metin",Georgia,serif',KO='"ATM Gazete Koyu",Georgia,serif',MU='#1c1a17',KZ='#a3141c',K0=62,K1=W-62,G9=K1-K0;
 let s=(hashStr(o.n+o.g)>>>0)%2147483646+1;const rn=()=>(s=s*16807%2147483647)/2147483647;
 x.fillStyle='#f1ecdf';x.fillRect(0,0,W,H);
 const cizgi=(y,k=2,a=K0,b=K1)=>{x.fillStyle=MU;x.fillRect(a,y,b-a,k)},yaz=(t,px,y,f,r=MU,yan='left',en)=>{x.font=f;x.fillStyle=r;x.textAlign=yan;x.fillText(t,px,y,en)},sig=(t,f,boy,en)=>{let b=boy;for(let i=0;i<40;i++){x.font=f.replace('@',b);if(x.measureText(t).width<=en)break;b=Math.floor(b*.97)}return b};x.textBaseline='alphabetic';
 /* üst bilgi ve başlık */
 const gun=gazTarih(o);yaz(gazUst(gun),K0,52,'21px '+KO);yaz('FİYATI BİR HAVUÇ',K1,52,'21px '+KO,MU,'right');yaz('Yarışseverin günlük gazetesi',W/2,52,'italic 22px '+M,MU,'center');cizgi(66,2);
 x.font='150px '+B;const nl=DIL.en?'HOOF':'NAL',se=DIL.en?'BEAT':'SESİ',o1=x.measureText(nl).width,o2=x.measureText(se).width,k9=Math.min(1,798/(o1+112+o2)),bo=112*k9,g1=o1*k9,g2=o2*k9,X0=W/2-(g1+bo+g2)/2,yb=221-(1-k9)*46;yaz(nl,X0,yb,150*k9+'px '+B,KZ);yaz(se,X0+g1+bo,yb,150*k9+'px '+B,KZ);
 {/* iki kelimenin arasında nal */const cx=0,cy=0;x.save();x.translate(X0+g1+bo/2+1,yb-59*k9);x.scale(k9,k9);x.lineCap='round';x.strokeStyle=MU;x.lineWidth=20;x.beginPath();x.ellipse(cx,cy,33,41,0,-Math.PI*.36,Math.PI*1.36,false);x.stroke();x.fillStyle='#f1ecdf';for(const a of [-.20,.02,.25,.75,.98,1.20]){const t=a*Math.PI;x.save();x.translate(cx+33*Math.cos(t),cy+41*Math.sin(t));x.rotate(t);x.fillRect(-5,-2.6,10,5.2);x.restore()}x.restore()}
 /* kulaklar: hava ve sıradaki büyük koşu */
 {const L=NAMED.filter(n=>n[0]>o.g)[0],kut=(a,b)=>{x.strokeStyle=MU;x.lineWidth=2;x.strokeRect(a,92,b,134)},w=226;kut(K0,w);yaz('BUGÜN HAVA',K0+w/2,122,'19px '+KO,KZ,'center');if(o.hv){yaz(o.hv[1]+'°',K0+w/2,180,'58px '+B,MU,'center');yaz(o.hv[2]+', '+(DIL.en?DIL.tr(o.hv[0]).toLowerCase():o.hv[0].toLocaleLowerCase('tr-TR')),K0+w/2,212,'20px '+M,MU,'center',w-16)}else yaz('Sezon sonu',K0+w/2,176,'30px '+A,MU,'center');
  kut(K1-w,w);yaz('SIRADAKİ BÜYÜK KOŞU',K1-w/2,121,'16px '+KO,KZ,'center',w-20);if(L&&o.y===G.year){const t=gazSatir(x,DIL.tr(gazAdi(L[1])),'27px '+A,w-22).slice(0,2);t.forEach((q,i)=>yaz(q,K1-w/2,(t.length>1?151:166)+i*29,'27px '+A,MU,'center',w-14));yaz(dateStr(L[0]).split(' ').slice(0,2).join(' ')+', '+SEHIR[L[6]],K1-w/2,212,'20px '+M,MU,'center',w-14)}else yaz('Yeni sezonda',K1-w/2,176,'27px '+A,MU,'center')}
 cizgi(244,5);cizgi(253,1.5);
 /* haber başlığı */
 yaz(Y.ust,W/2,292,'27px '+KO,KZ,'center',G9);
 const b1=sig(Y.at,'@px '+B,166,G9),y1=292+26+b1*(/[İÖÜĞ]/.test(Y.at)?.89:.76);yaz(Y.at,W/2,y1,b1+'px '+B,MU,'center');const b2=sig(Y.fiil,'@px '+B,Math.min(118,b1*.9),G9),y2=y1+30+b2*.80;yaz(Y.fiil,W/2,y2,b2+'px '+B,MU,'center');
 let y=y2+44;for(const q of gazDenk(x,Y.spot,'30px '+A,G9-60).slice(0,2)){yaz(q,W/2,y,'30px '+A,MU,'center');y+=38}
 /* fotoğraf */
 y+=-6;const fh=Math.max(586,Math.min(812,1238-y)),fy=y;if(foto){const k=Math.max(G9/foto.width,fh/foto.height),w=G9/k,h=fh/k;x.drawImage(foto,(foto.width-w)/2,Math.max(0,(foto.height-h)*.42),w,h,K0,fy,G9,fh);x.fillStyle='rgba(241,236,223,.07)';x.fillRect(K0,fy,G9,fh)}else gazFotosuz(x,o,K0,fy,G9,fh,B,KO);
 x.strokeStyle=MU;x.lineWidth=2;x.strokeRect(K0,fy,G9,fh);y=fy+fh+27;
 yaz(o.vd?'At sahibi '+Y.sahip+', '+o.h[0]+' ve jokeyi '+gazBas(o.j[0])+' veda töreninde.':o.nm?'At sahibi '+Y.sahip+' kupayla, '+o.h[0]+' ve jokeyi '+gazBas(o.j[0])+' ödül töreninde.':'At sahibi '+Y.sahip+', '+o.h[0]+' ve jokeyi '+gazBas(o.j[0])+' koşudan sonra.',K0,y,'italic 21px '+M,MU,'left',G9-190);yaz('Fotoğraf: AT TV',K1,y,'19px '+KO,MU,'right');y+=16;cizgi(y,1.5);
 /* sütunlar: ikisi haber, sağdaki sonuç ve kısa haberler */
 const ar=34,sw=(G9-2*ar)/3,Y0=y+34,YA=H-92,S1=K0,S2=K0+sw+ar,S3=K0+2*(sw+ar);x.fillStyle='rgba(28,26,23,.55)';x.fillRect(S2-ar/2,y+16,1.2,YA-y-16);x.fillRect(S3-ar/2,y+16,1.2,YA-y-16);
 x.__ham=DIL.en;const S9=gazSutun(x,Y.P,[[S1,Y0+8,sw,YA],[S2,Y0+8,sw,YA]],{f:'25.5px '+M,ad:'25.5px '+M,bas:B,sat:33.5,r:MU,kz:KZ});x.__ham=false;
 if(S9){let a=S9.y+10,X=S9.X;if(S9.si===0||YA-a<150){X=S2;a=S9.si===0?Y0-4:a}if(S9.si===0||YA-a>=150)gazKunye(x,o,Y,X,a,sw,YA,B,M,KO,MU,KZ,forma)}
 let t=Y0-4;const bas=(b)=>{x.fillStyle=KZ;x.fillRect(S3,t-22,sw,34);yaz(b,S3+10,t+3,'21px '+KO,'#f6f1e5');t+=44};
 if(o.vd){const m=o.om||{};bas(m.n?'KUPALARI':'KARİYERİ');for(const [a,b] of m.n?(m.K||[]).map(k=>[gazAdi(k[0]),String(k[1])]):[[o.sz[0]+' koşu',''],[o.sz[1]+' birincilik',''],[m.t+' kez ilk üç','']]){yaz(a,S3,t,'22px '+KO,MU,'left',sw);t+=24;if(b){yaz(b,S3,t,'19px '+M,'#4a453c','left',sw);t+=30}else t+=8}t+=8}else{bas('SONUÇ');o.h.forEach((a,i)=>{yaz(String(i+1),S3+2,t,'25px '+B,i?MU:KZ);yaz(a,S3+30,t,'23px '+KO,MU,'left',sw-34);t+=23;yaz(gazBas(o.j[i]),S3+30,t,'19px '+M,'#4a453c','left',sw-34);t+=30})}t+=16;
 if(o.dg&&o.dg.length&&t<YA-150){bas('DÜN KAZANANLAR');for(const [k,a] of o.dg){if(t>YA-20)break;yaz(a,S3,t,'21px '+KO,MU,'left',sw);t+=22;yaz(k,S3,t,'18px '+M,'#4a453c','left',sw);t+=28}}
 const tk=o.tk9;delete o.tk9;t+=14;if(!tk&&t<YA-120&&o.y===G.year){const L=NAMED.filter(n=>n[0]>o.g).slice(0,4);if(L.length){bas('TAKVİM');for(const n of L){if(t>YA-20)break;yaz(gazAdi(n[1]),S3,t,'21px '+KO,MU,'left',sw);t+=22;yaz(dateStr(n[0]).split(' ').slice(0,2).join(' ')+', '+gazPist(n[6]),S3,t,'18px '+M,'#4a453c','left',sw);t+=28}}}
 cizgi(H-66,2);yaz('AT SAHİBİ MENAJERİ oyununun gazetesidir. Haberler oyundaki sonuçlardan yazılır.',W/2,H-36,'19px '+M,'#4a453c','center');
 gazKagit(x,c,W,H,rn);return c}
/* kağıt: lif, sararma, ortadan kat izi */
function gazKagit(x,c,W,H,rn){
 const n=document.createElement('canvas');n.width=n.height=256;const q=n.getContext('2d'),d=q.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=118+rn()*26+rn()*rn()*40;d.data[i]=v;d.data[i+1]=v*.96;d.data[i+2]=v*.86;d.data[i+3]=26}q.putImageData(d,0,0);q.strokeStyle='rgba(90,76,50,.16)';q.lineWidth=.7;for(let i=0;i<70;i++){const a=rn()*256,b=rn()*256,u=rn()*6.28,l=4+rn()*12;q.beginPath();q.moveTo(a,b);q.quadraticCurveTo(a+Math.cos(u)*l*.5+2,b+Math.sin(u)*l*.5,a+Math.cos(u)*l,b+Math.sin(u)*l);q.stroke()}
 x.save();x.fillStyle=x.createPattern(n,'repeat');x.fillRect(0,0,W,H);const k=x.createRadialGradient(W/2,H/2,H*.34,W/2,H/2,H*.68);k.addColorStop(0,'rgba(150,116,54,0)');k.addColorStop(1,'rgba(150,116,54,.20)');x.fillStyle=k;x.fillRect(0,0,W,H);
 const y=H*.505,g=x.createLinearGradient(0,y-34,0,y+34);g.addColorStop(0,'rgba(60,46,20,0)');g.addColorStop(.46,'rgba(60,46,20,.13)');g.addColorStop(.5,'rgba(60,46,20,.24)');g.addColorStop(.53,'rgba(255,252,240,.34)');g.addColorStop(1,'rgba(255,252,240,0)');x.fillStyle=g;x.fillRect(0,y-34,W,68);x.restore()}
/* 3B fotoğraf çekilemeyen cihazda: forma ve atın adı */
function gazFotosuz(x,o,a,b,w,h,B,KO){const [r1,r2]=o.fr,g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,'#183a5e');g.addColorStop(1,'#0a1b33');x.fillStyle=g;x.fillRect(a,b,w,h);x.save();x.beginPath();x.rect(a,b,w,h);x.clip();x.fillStyle=r1;x.globalAlpha=.92;x.beginPath();x.moveTo(a,b+h);x.lineTo(a+w*.42,b);x.lineTo(a+w*.60,b);x.lineTo(a+w*.18,b+h);x.fill();x.fillStyle=r2;x.beginPath();x.moveTo(a+w*.22,b+h);x.lineTo(a+w*.64,b);x.lineTo(a+w*.70,b);x.lineTo(a+w*.28,b+h);x.fill();x.restore();x.textAlign='center';x.fillStyle='#fff';let p=150;for(;p>40;p-=4){x.font=p+'px '+B;if(x.measureText(o.h[0]).width<w-120)break}x.fillText(o.h[0],a+w/2,b+h*.56);x.font='34px '+KO;x.fillText(gazBuyuk(o.j[0]),a+w/2,b+h*.56+62)}
/* kazananın künyesi ve koşu boyunca yeri: haberin bittiği yerden sütunun dibine */
function gazKunye(x,o,Y,X,y,w,alt,B,M,KO,MU,KZ,forma){
 const yaz=(t,px,py,f,r=MU,yan='left',en)=>{x.font=f;x.fillStyle=r;x.textAlign=yan;x.fillText(t,px,py,en)},bas=t=>{x.fillStyle=KZ;x.fillRect(X,y-22,w,34);yaz(t,X+10,y+3,'21px '+KO,'#f6f1e5');y+=44};
 y+=4;bas(o.vd?'SAFKANIN KÜNYESİ':'KAZANANIN KÜNYESİ');const Lx=X+(forma?118:0),L=DIL.en&&window.DIL_GAZETE?DIL_GAZETE.kunye(o):[['Safkan',o.yas+' yaşlı '+(o.cins==='E'?'erkek':'dişi')+' '+(o.irk==='A'?'Arap':'İngiliz')],['Eküri',gazBas(o.e[0])],o.an&&['Antrenör',gazBas(o.an)],o.bab&&['Babası',o.bab],[o.vd?'Kariyeri':'Bu sezon',o.sz[0]+' koşu, '+o.sz[1]+' birincilik'],o.kz?['Kazancı',gazPara(o.kz)]:null].filter(Boolean),y0=y;
 if(forma)x.drawImage(forma,X+2,y-22,102,107);for(const [a,b] of L){if(y>alt)return;const en=(Lx===X||y>y0+100)?w:w-118,px=(Lx===X||y>y0+100)?X:Lx;yaz(a,px,y,'19px '+M,'#4a453c');x.font='19px '+M;const g=Math.max(82,x.measureText(a).width+10);yaz(b,px+g,y,'20px '+KO,MU,'left',en-g);y+=29}
 y=Math.max(y,y0+100)+14;const q=o.oy,h=alt-y-44;if(!q||!q.s){if(h>70&&o.y===G.year){const L=NAMED.filter(n=>n[0]>o.g).slice(0,6);if(L.length){bas('TAKVİM');for(const n of L){if(y>alt-16)break;yaz(gazAdi(n[1]),X,y,'21px '+KO,MU,'left',w);y+=22;yaz(dateStr(n[0]).split(' ').slice(0,2).join(' ')+', '+gazPist(n[6])+', '+(amrMi()?amrF(n[4]):n[4]+' metre'),X,y,'18px '+M,'#4a453c','left',w);y+=30}o.tk9=1}}return}if(h<90)return;bas('KOŞU BOYUNCA YERİ');
 /* sıralama çizgisi: yukarı birincilik */
 const S=[...q.s.map(v=>v||1),1],en=Math.max(3,...S),yk=Math.min(190,alt-y-26),y1=y+6,px=i=>X+26+i*(w-52)/4,py=v=>y1+14+(v-1)/(en-1)*(yk-28),yuv=m=>Math.round(m/50)*50;
 x.strokeStyle='rgba(28,26,23,.28)';x.lineWidth=1;for(let i=0;i<5;i++){x.beginPath();x.moveTo(px(i),y1);x.lineTo(px(i),y1+yk);x.stroke()}
 x.strokeStyle=KZ;x.lineWidth=5;x.lineJoin='round';x.beginPath();S.forEach((v,i)=>i?x.lineTo(px(i),py(v)):x.moveTo(px(i),py(v)));x.stroke();
 S.forEach((v,i)=>{x.fillStyle=i===4?KZ:MU;x.beginPath();x.arc(px(i),py(v),15,0,7);x.fill();x.textBaseline='middle';yaz(String(v),px(i),py(v)+1,'19px '+KO,'#f6f1e5','center');x.textBaseline='alphabetic'});
 ['.25','.5','.75','.88'].forEach((k,i)=>yaz(yuv(o.m*+k)+' m',px(i),y1+yk+22,'16px '+M,'#4a453c','center'));yaz('bitiş',px(4),y1+yk+22,'17px '+KO,KZ,'center')}
/* forma resmi: oyundaki çizimin aynısı */
async function gazFormaRes(o){try{const s=formaSvg({a:o.fr[0],b:o.fr[1],d:o.fr[2],k:o.fr[3]}).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="240" height="252" '),im=new Image;im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);await im.decode();return im}catch(e){return null}}
/* satırlara böler */
/* iki satıra taşan özet dengeli bölünür: ikinci satırda tek kelime kalmaz */
function gazDenk(x,t,f,en){let L=gazSatir(x,t,f,en);if(L.length!==2)return L;for(let w=en-20;w>en*.5;w-=20){const q=gazSatir(x,t,f,w);if(q.length>2)break;L=q}return L}
function gazSatir(x,t,f,en){x.font=f;const L=[];let s='';for(const w of String(t).split(/\s+/)){const d=s?s+' '+w:w;if(s&&x.measureText(d).width>en){L.push(s);s=w}else s=d}if(s)L.push(s);return L}
/* iki yana yaslı, heceleyerek akan sütun yazısı; ilk paragraf büyük harfle açılır */
function gazSutun(x,P,S,o){
 const w=S[0][2],T=[];/* önce satırlar dizilir, sonra sütunlara konur */
 for(let p=0;p<P.length;p++){let K=P[p].split(/\s+/),harf=null,hs=0,hw=0;if(p===0){harf=P[0][0];K=(P[0].slice(1)).split(/\s+/);x.font=(o.sat*3.05|0)+'px '+o.bas;hw=x.measureText(harf).width+10;hs='ŞÇ'.includes(harf)?4:3}
  let i=0,bas=true;while(i<K.length){x.font=o.f;const gir=hs>0?hw:bas&&p>0?26:0,en=w-gir;
   const L=[];let g=0;const bo=x.measureText(' ').width;while(i<K.length){const q=x.measureText(K[i]).width;if(L.length&&g+bo*.80*L.length+q>en)break;L.push(K[i]);g+=q;i++}
   if(i<K.length){/* sığmayan kelimeyi hecele */const kal=en-g-bo*.88*L.length,sn9=i===K.length-1;let par=null;for(const k of gazHece(K[i])){const u=K[i].slice(0,k)+'-';if(/^[\d.,]+$/.test(K[i])||K[i].length>1&&K[i]===K[i].toLocaleUpperCase('tr-TR'))break;if(K[i].includes("'")&&k>K[i].indexOf("'")-2)break;if(sn9&&K[i].slice(k).replace(/[.,]/g,'').length<4)continue;if(x.measureText(u).width<=kal)par=[u,K[i].slice(k)]}if(par){L.push(par[0]);g+=x.measureText(par[0]).width;K[i]=par[1]}}
   const son=i>=K.length,n9=L.length-1,tam=n9?(en-g)/n9:bo,ara=!n9?bo:son?Math.min(bo,tam):Math.min(bo*2.2,tam),h9=son||tam<=ara?0:Math.min(1.7,(en-g-ara*n9)/(L.reduce((q,k)=>q+k.length,0)-1));/* boşluk açılırsa harfler de biraz açılır, satır kenara oturur */
   T.push({L,gir,ara,h9,p,ilk:bas,son,harf:bas?harf:null});if(hs>0)hs--;bas=false}}
 let si=0,[X,y,,alt]=S[0];const gec=()=>{si++;if(si>=S.length)return false;[X,y,,alt]=S[si];return true};
 for(let i=0;i<T.length;i++){const t=T[i];let kal=0;while(T[i+kal+1]&&T[i+kal+1].p===t.p)kal++;
  /* paragrafın tek satırı sütunun başında ya da dibinde yalnız kalmaz */
  if(y>alt||si<S.length-1&&(kal===1&&!t.ilk&&y+o.sat>alt||t.ilk&&kal>0&&y+o.sat*(kal<3?kal:1)>alt)){if(!gec())return}
  if(t.harf){x.save();x.font=(o.sat*3.05|0)+'px '+o.bas;x.fillStyle=o.kz;x.textAlign='left';x.fillText(t.harf,X-3,y+o.sat*2);x.restore()}
  x.font=o.f;x.fillStyle=o.r;x.textAlign='left';let a=X+t.gir;for(const k of t.L){if(t.h9)for(let c=0;c<k.length;c++)x.fillText(k[c],a+x.measureText(k.slice(0,c)).width+c*t.h9,y);else x.fillText(k,a,y);a+=x.measureText(k).width+t.ara+t.h9*k.length}
  y+=o.sat;if(t.son)y+=6}
 return{si,X,y,w,alt}}
const gazTarih=o=>{/* gazete koşunun ertesi günü çıkar */try{if(o.y===G.year&&o.g<SD()){const [a,b,c]=dateStr(o.g+1).split(' ');return a+' '+b+' '+o.y+(c?', '+c:'')}const t=new Date(gunTarih(o.g).getTime());t.setFullYear(o.y);t.setDate(t.getDate()+1);return t.toLocaleDateString('tr-TR',{day:'numeric',month:'long'})+' '+t.getFullYear()}catch(e){return String(o.y)}};
/* ===== pencere ===== */
let GZP=null;const gazYazitipi=()=>Promise.all(['ATM Gazete Bas','ATM Gazete Alt','ATM Gazete Metin','ATM Gazete Koyu'].map(f=>document.fonts.load('40px "'+f+'"','AĞİŞşğıöüç').catch(()=>{})));
function gazSahip(o){if(o.b)return sahipGorunus({mine:1},false);if(o.u&&G.online&&OL){const m=(OL.mems||[]).find(m=>m.stable===o.e[0]);if(m){const k=kimUye(m);return KISI.temiz(k.g||sahipEski(k.s,k.c))}}return kisGiysi(sahipAdi(o.e[0]))}
async function gazFotograf(o,w,h){try{if(!window.THREE||!KAPAK)return null;return await KAPAK.cek({at:gorAd(o.h[0],o.irk),no:o.no,forma:[o.fr[0],o.fr[1]],desen:o.fr[2],kask:o.fr[3],sahip:gazSahip(o),kosu:o.yl?o.fn?DIL.tr(gazAdi(o.fn)):"AJK":gazKosu(o),yil:o.y,hip:gazPist(o.t),sehir:o.t,gun:o.y===G.year?o.g:G.day,gazi:!!o.gazi,altin:o.pr>=28e6*.5,kupasiz:!o.nm,vd:o.vd?{ad9:o.h[0],alt9:(o.om||{}).yil}:null,w,h})}catch(e){console.warn('Kapak',e);return null}}
async function gazAc(k,oto){
 const o=(G.gaz||[])[k];if(!o)return;gazKapat();o.ok=1;const p=document.createElement('div');p.id='gzPen';p.setAttribute('role','dialog');p.setAttribute('aria-modal','true');p.tabIndex=-1;p.setAttribute('aria-label',GAZ_AD+' gazetesi: '+gazYazi(o).at+' '+gazYazi(o).fiil);
 p.innerHTML='<div class="gzUst"><button type="button" onclick="gazVer(0)" disabled>İndir</button><button type="button" onclick="gazVer(1)" disabled>Gönder</button><button type="button" class="gzKap" onclick="gazKapat()">Kapat</button></div><div class="gzMasa"><p class="gzBek">Gazete baskıda</p></div>';
 document.body.append(p);document.body.classList.add('gzVar');const Z=GZP={o,p,odak:document.activeElement};p.focus({preventScroll:true});try{save()}catch(e){}
 const mob=innerWidth<700;await gazYazitipi();if(GZP!==Z||!G)return;const [f,fr]=await Promise.all([gazFotograf(o,mob?1120:1500,mob?714:956),gazFormaRes(o)]);if(GZP!==Z||!G)return;const c=gazCiz(o,f,fr);Z.c=c;c.toBlob(b=>{Z.b=b},'image/jpeg',.9);c.className='gzKagit gzGel';c.setAttribute('role','img');c.setAttribute('aria-label',gazYazi(o).P.join(' '));const m=p.querySelector('.gzMasa'),Y=gazYazi(o),yz=document.createElement('div');yz.className='gzMetin';yz.setAttribute('translate','no');yz.innerHTML='<h2>'+escH(Y.at)+' '+escH(Y.fiil)+'</h2><p>'+escH(Y.spot)+'</p>'+Y.P.map(t=>'<p>'+escH(t)+'</p>').join('');m.replaceChildren(c,yz);c.onclick=()=>p.classList.toggle('gzYakin');
 p.querySelectorAll('.gzUst button').forEach(b=>b.disabled=false);sfx9g()}
/* kağıt hışırtısı: kısa, yumuşak gürültü */
function sfx9g(){try{const AC=sfx.ctx;if(MUTE||!AC||AC.state!=='running')return;const n=AC.sampleRate*.5|0,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++){const t=i/n;d[i]=(Math.random()*2-1)*Math.pow(1-t,2.2)*(.35+.65*Math.abs(Math.sin(t*26+Math.sin(t*61))))}const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=3200;f.Q.value=.6;g.gain.value=.10;s.connect(f);f.connect(g);g.connect(AC.destination);s.start()}catch(e){}}
function gazKapat(){const Z=GZP;GZP=null;if(!Z)return;Z.p.remove();document.body.classList.remove('gzVar');try{Z.odak&&Z.odak.isConnected&&Z.odak.focus()}catch(e){}}
window.addEventListener('keydown',e=>{if(!GZP)return;if(e.key==='Escape'){e.preventDefault();e.stopPropagation();gazKapat()}else if(e.code==='Space')e.stopPropagation()},true);
/* resim önceden hazırdır: iPhone paylaşım penceresini yalnız dokunuşun hemen ardından açar */
function gazVer(ne){const Z=GZP;if(!Z||!Z.c)return;const ver=b=>{if(!b)return toast('Gazete kaydedilemedi.');const o=Z.o,k={blob:b,at:gazBas(GAZ_AD)+' '+gazBas(o.h[0]),tarih:gazTarih(o),gun:o.g,kosu:gazKosu(o)};ne?gazPaylas(k,o):(fotoIndir(k),toast('Gazete indirildi.'))};Z.b?ver(Z.b):Z.c.toBlob(ver,'image/jpeg',.9)}
async function gazPaylas(k,o){const f=fotoDosya(k);if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],text:o.h[0]+', '+gazKosu(o)+(o.vd?'':' kazananı')})}catch(e){}return}fotoGonder(k,1)}
/* ===== Genel Bakış kartı, arşiv, sabah açılışı ===== */
const gazDun=()=>{const L=G&&G.gaz||[],o=L.at(-1);return o&&o.y===G.year&&o.g===G.day-1?L.length-1:-1};
function gazKart(){const k=gazDun();if(k<0)return'';const o=G.gaz[k],Y=gazYazi(o);return'<div class="card gzKart"><button type="button" class="gzOn" onclick="gazAc('+k+')"><span class="gzAd">'+GAZ_AD+'</span><span class="gzTar">'+escH(gazTarih(o))+'</span><b translate="no">'+escH(Y.at)+'</b><i translate="no">'+escH(Y.fiil)+'</i><small translate="no">'+escH(Y.spot)+'</small><u>Gazeteyi oku</u></button></div>'}
function gazArsiv(){const L=(G&&G.gaz||[]).map((o,k)=>[o,k]).filter(x=>x[0].b).reverse(),D=(G&&G.gaz||[]).map((o,k)=>[o,k]).filter(x=>!x[0].b).reverse().slice(0,8),sat=([o,k])=>{const Y=gazYazi(o);return'<button type="button" class="gzSat" onclick="gazAc('+k+')"><b>'+escH(Y.at)+'</b><span>'+escH(gazKosu(o))+'</span><small>'+escH(gazTarih(o))+'</small></button>'};
 return L.length||D.length?'<div class="card"><h3>Gazete arşivi</h3>'+(L.length?'<div class="gzArs">'+L.map(sat).join('')+'</div>':'<p class="muted">Büyük bir koşu kazandığında gazetenin kapağı burada durur.</p>')+(D.length?'<p class="muted" style="margin:14px 0 6px">Öteki büyük koşular</p><div class="gzArs">'+D.map(sat).join('')+'</div>':'')+'</div>':''}
/* kendi atının kapağı ertesi sabah bir kez kendiliğinden açılır; gün gün atlanırken yalnız sonuncusu */
function gazSabah(){if(!G||window.__toplu||GZP)return;const L=G.gaz||[];let k=-1;for(let i=L.length-1;i>=0&&i>L.length-12;i--)if(L[i].b&&!L[i].ok&&L[i].y===G.year&&G.day-L[i].g<=8){if(k<0)k=i;else L[i].ok=1}if(k<0)return;const g=G;setTimeout(()=>{if(G!==g||GZP||window.__toplu||document.getElementById('modalBg').classList.contains('show')||(raceUI('guide')||{}).open||!document.getElementById('scrGame')?.classList.contains('active'))return;const i=(G.gaz||[]).findIndex(q=>q===L[k]);if(i>=0&&!L[k].ok)gazAc(i,true)},650)}
/* ===== HARALAR SAYFASI: harita, haraların, nakliye aracın ===== */
const HR={s:-1,no:0};
const HR_YAZI=[[-22,-12,'end',21],[16,6,'start',21],[-4,36,'start',21],[0,38,'middle',21],[-2,40,'middle',21],[-2,40,'middle',21],[4,-20,'middle',-21],[16,2,'start',21],[0,40,'middle',21],[16,6,'start',21]]; /* x, y, hiza, 'bugün koşu var' satırının yönü */
function viewHara(){return '<div class="vtSahne hrSahne" id="hrSahne"><p class="vtNot hrNot" id="hrNot"></p><div class="vtKip" id="hrKip"></div></div>'+(esVar()?'<div id="hrEs">'+esKutu()+'</div>':'')+'<div class="hrU"><div class="card hrK"><h3>Haritan</h3><div id="hrHarita"></div></div><div id="hrBilgi"></div></div>'+(esVar()?'':'<div id="hrEs">'+esKutu()+'</div>')+'<div id="hrAlt"></div>'}
function hrAc(){if(!document.getElementById('hrHarita'))return;if(amrMi()?!amrP(HR.s):HR.s<0||HR.s>9)HR.s=haraAna();haraCiz(true);esKaydir()}
function hrSec(s){HR.s=s;haraCiz()}
function haraCiz(ilk){const H=document.getElementById('hrHarita');if(!H)return;HR.no++;if(amrMi()){amrHaraCiz(H);hrBilgi();hrAlt();hrSahne(ilk);return}
 const s=HR.s,bas=haraVar(s)?s:haraAna(),bugun=(G.program&&G.program.pair)||[],kay=[];G.program.races.forEach(r=>(G.entries[r.id]||[]).forEach(e=>{if(!r.done)kay.push([atYeri(e.h),r.track])}));const P=HARITA.s,c1=G.silk1||'#d21f26';
 let g='<svg viewBox="22 62 956 372" role="img" aria-label="Türkiye haritası: haraların ve hipodromlar"><rect x="0" y="0" width="1000" height="463" class="su"/><path d="'+HARITA.kom+'" class="kom"/><path d="'+HARITA.tr+'" class="tr"/>';
 const eg=(a,b)=>{const [x1,y1]=P[a],[x2,y2]=P[b],mx=(x1+x2)/2,my=(y1+y2)/2-Math.hypot(x2-x1,y2-y1)*.16;return 'M'+x1+' '+y1+'Q'+mx.toFixed(1)+' '+my.toFixed(1)+' '+x2+' '+y2};
 for(let k=0;k<10;k++)if(k!==bas&&(k===s||bugun.includes(k)))g+='<path d="'+eg(bas,k)+'" class="yol'+(k===s?' sec':'')+'"/>';
 for(const [a,b] of kay)if(a!==b)g+='<path d="'+eg(a,b)+'" data-y="'+a+'_'+b+'" class="yol kay" style="stroke:'+c1+'"/>';
 for(let k=0;k<10;k++){const [x,y]=P[k],h=haraVar(k),b=bugun.includes(k),[dx,dy,an,d2]=HR_YAZI[k],km=YOL_KM[bas][k];g+='<g class="sh'+(k===s?' sec':'')+(h?' hara':'')+'" onclick="hrSec('+k+')" tabindex="0" role="button" aria-label="'+SEHIR[k]+'" onkeydown="if(event.key===\'Enter\')hrSec('+k+')"><circle cx="'+x+'" cy="'+y+'" r="26" class="dok"/>'+(h?'<path d="M'+x+' '+(y-15)+'l15 11v13h-30v-13z" class="ev" style="fill:'+c1+'"/><path d="M'+(x-4)+' '+(y+9)+'v-9h8v9z" class="kapi"/>':'<circle cx="'+x+'" cy="'+y+'" r="7" class="nok'+(b?' bug':'')+'"/>')+'<text x="'+(x+dx)+'" y="'+(y+dy)+'" text-anchor="'+an+'">'+SEHIR[k]+'<tspan class="km">'+(k===bas?'':' '+km+' km')+'</tspan></text>'+(b?'<text x="'+(x+dx)+'" y="'+(y+dy+d2)+'" text-anchor="'+an+'" class="bg">bugün koşu var</text>':'')+'</g>'}
 H.innerHTML=g+'<circle id="hrNokta" r="9" class="nokta" style="fill:'+c1+'" visibility="hidden"/></svg>';hrBilgi();hrAlt();hrSahne(ilk)}
function hrBilgi(){const e=document.getElementById('hrBilgi'),s=HR.s,[f,g]=HARA_F[s],p=f*1e6,ana=s===haraAna(),var9=haraVar(s),L=haraAt(s);if(!e)return;
 let h='<div class="card hrB"><h3>'+SEHIR[s]+'</h3>';
 if(var9){h+='<p>'+(ana?'Ana haran. ':'')+L.length+' at var, '+haraKap(s)+' at alır.'+(ana?'':' Haftalık gideri '+fmt(g*1000)+'.')+'</p>'+(L.length?'<ul class="hrL">'+L.map(i=>'<li>'+hLink(i)+'<span>Kondisyon %'+horseState(i).cond+'</span></li>').join('')+'</ul>':'<p class="muted">Bu harada at yok.</p>')+(ana?(G.haraSec||G.kim&&G.kim.sehir!=null?'':'<p style="margin-top:10px">Ana haranın şehrini bir kez değiştirebilirsin.</p><label class="hrS"><span>Yeni şehir</span><select onchange="if(this.value!==\'\')haraSehirSec(+this.value)"><option value="">Seç</option>'+(amrMi()?AMR.P.map(p=>p.i):[0,1,2,3,4,5,6,7,8,9]).map(k=>k===s?'':'<option value="'+k+'">'+SEHIR[k]+(amrMi()?', '+amrP(k).ey:'')+'</option>').join('')+'</select></label>'):'<button type="button" class="sec" onclick="haraSat('+s+')">Harayı sat, '+fmt(Math.round(p*.8))+'</button>')}
 else{const km=YOL_KM[haraAna()][s];h+='<p>'+TRACKS[s]+' hipodromu burada. '+SEHIR[haraAna()]+' harandan '+km+' km, '+yolSaat(km)+' saat.'+(yolYorKm(km)?' Yol atın kondisyonunu '+yolYorKm(km)+' düşürür.':'')+'</p><p>Buradan hara alırsan bu şehirde koşan atın yol yormaz. '+HARA_BOL+' at alır, haftalık gideri '+fmt(g*1000)+'.</p><button type="button" '+(G.money<p?'disabled ':'')+'onclick="haraAl('+s+')">Hara al, '+fmt(p)+'</button>'+(G.money<p?'<p class="muted" style="margin-top:6px">Kasanda '+fmt(G.money)+' var.</p>':'')}
 e.innerHTML=h+'</div>'}
function hrAlt(){const e=document.getElementById('hrAlt');if(!e)return;const cok=haralar().length>1,k=G.nakArac||0,y=NAK_ARAC[k+1];
 e.innerHTML='<div class="card"><h3>Nakliye aracın: '+nakArac().ad+'</h3><p style="margin:6px 0 0">'+nakArac().n+'</p>'+(y?'<div class="vtSecenek" style="margin-top:8px"><div><b>'+y.ad+'</b><p>'+y.n+'</p></div><span class="vtUcret">'+fmt(y.f)+'</span><button type="button" '+(G.money<y.f?'disabled ':'')+'onclick="aracAl()">'+(G.money<y.f?'Paran yetmiyor':'Al')+'</button></div>':'')+'</div>'
  +(G.owned.length?'<div class="card"><h3>Atların yeri</h3><div class="hrA hrAb"><b>At</b><b>Bugün</b><b>Hara</b></div>'+G.owned.map(i=>{const a=atYeri(i),r=G.program.races.find(r=>!r.done&&(G.entries[r.id]||[]).some(x=>x.h===i));return '<div class="hrA"><span class="hrAd">'+hLink(i)+'</span><span class="hrGun">'+(r?r.name+', '+SEHIR[r.track]+'. '+yolYazi(i,r.track):'<span class="muted">Kaydı yok</span>')+'</span>'+(cok?'<select aria-label="'+HORSES[i][0]+' için hara" onchange="haraTasi('+i+',this.value)">'+haralar().map(h=>'<option value="'+h.s+'"'+(h.s===a?' selected':'')+'>'+SEHIR[h.s]+' ('+haraAt(h.s).length+'/'+haraKap(h.s)+')</option>').join('')+'</select>':'<span>'+SEHIR[a]+'</span>')+'</div>'}).join('')+(cok?'':'<p class="muted" style="margin-top:8px">İkinci bir hara alınca atlarını haralar arasında taşıyabilirsin.</p>')+'</div>':'')}
/* 3B: kamyon ve yola çıkan at */
function hrYolcu(){const kay=[];G.program.races.forEach(r=>(G.entries[r.id]||[]).forEach(e=>{if(!r.done&&atYeri(e.h)!==r.track)kay.push([e.h,r])}));const s=HR.s;return kay.find(([i])=>atYeri(i)===s)||kay[0]||null}
function hrSahne(ilk){const kap=document.getElementById('hrSahne');if(!kap)return;const y=hrYolcu(),[i,r]=y||[haraAt(HR.s)[0]??G.owned[0],null],d=document.getElementById('hrKip');hrYaz(i,r);
 const izle='<button type="button" id="hrIzle" onclick="hrOynat()">'+(r?'Yolculuğu izle':'Yüklemeyi izle')+'</button>';if(d&&!HR.oynuyor)d.innerHTML=i===undefined?'':izle;
 if(typeof NAKIL==='undefined'){kap.hidden=true;return}const o={i,arac:G.nakArac||0,sehirNo:i===undefined?haraAna():atYeri(i),sehir:SEHIR[i===undefined?haraAna():atYeri(i)]};HR.yolcu=y;HR.at=i;
 if(ilk||!NAKIL.acik()){kap.classList.add('bekle');NAKIL.ac(kap,o).then(ok=>{kap.classList.remove('bekle');const k=G.year+'_'+G.day;if(!ok)kap.hidden=true;else if(r&&HR.oyn!==k){HR.oyn=k;hrOynat()}})}else NAKIL.goster(o)}
function hrYaz(i,r){const n=document.getElementById('hrNot');if(n)n.innerHTML=r?'<b>'+HORSES[i][0]+' '+SEHIR[r.track]+' yolcusu</b><span>'+yolYazi(i,r.track)+'</span>':'<b>'+nakArac().ad+'</b><span>'+(G.owned.length?'Bugün başka şehirde koşan atın yok. Kaydettiğin at buradan yola çıkar.':'Atın olunca buradan yola çıkar.')+'</span>'}
/* yükleme ve yol: kilometre sayılır, haritada nokta ilerler */
function hrOynat(){const d=document.getElementById('hrKip'),n=document.getElementById('hrNot');if(HR.oynuyor||!n)return;const y=HR.yolcu,i=HR.at,ad=HORSES[i][0],r=y&&y[1],a=atYeri(i),km=r?YOL_KM[a][r.track]:0,yol=r&&document.querySelector('#hrHarita [data-y="'+a+'_'+r.track+'"]'),nk=document.getElementById('hrNokta');let son='';
 const bit=()=>{HR.oynuyor=false;if(nk)nk.setAttribute('visibility','hidden');if(document.getElementById('hrKip'))hrSahne()};
 if(!NAKIL.oynat((p,as)=>{if(!n.isConnected)return;const s=as==='yol'?as+Math.round(p*200):as;if(s===son)return;son=s;n.innerHTML=as==='yukle'?'<b>'+ad+' kamyona alınıyor</b><span>Seyis rampadan önce çıkıyor, at arkasından.</span>':as==='kapat'?'<b>Kapaklar kapanıyor</b><span>'+(r?SEHIR[r.track]+' yolu '+km+' km.':'Yük tamam.')+'</span>':'<b>'+(r?SEHIR[a]+' - '+SEHIR[r.track]:'Yolda')+'</b><span>'+(r?Math.round(km*p)+' / '+km+' km':'Kısa bir deneme turu.')+'</span>';
   if(as==='yol'&&yol&&nk){const q=yol.getPointAtLength(yol.getTotalLength()*p);nk.setAttribute('cx',q.x);nk.setAttribute('cy',q.y);nk.setAttribute('visibility','visible')}},bit))return;
 HR.oynuyor=true;if(d)d.innerHTML='<button type="button" onclick="NAKIL.atla()">Atla</button>'}
/* ===== KUPA ODASI, 3B (28.12.2026-5) =====
   Ekürinin çalışma odası: ışıklı ceviz dolapta kazandığın bütün kupalar, duvarda kazanan fotoğrafların ve gazete kapağın.
   Oda Blender'da kurulup ışığı hesaplanmış tek resimdir; resim odanın sade geometrisine kameradan yansıtılır, o yüzden kamera hafifçe oynayınca derinlik doğru görünür.
   Kupalar canlıdır: törendeki kupanın aynısı, dolabın kendi ışığını yansıtır. Kupaya dokununca kaidede döner. Yalnız bir şey oynarken çizilir.
   Yerler: x sağa, y yukarı, z bize doğru; metre. Oda, eşya ve dokular: gorsel3/oda (Poly Haven, CC0). ===== */
const KUPAODA=(()=>{
 let A=null,istek=0,pak=null;const pi=Math.PI,yum=x=>{x=x<0?0:x>1?1:x;return x*x*(3-2*x)},sin=(x,a,b)=>x<a?a:x>b?b:x;
 const GOZ=[0,1.52,5.60],HED=[0,1.20,0],TX=Math.tan(33*pi/180),TY=TX*1440/2200,DU=.36,DA=.50,POZ=1.40,PL=.07,YB=.76,OB=.98,GEN=4*YB+OB+6*PL,TEZ=.84,ORT=12;
 const YG=[0,1.37,3.80],YH=[0,1.195,2.30],YX=Math.tan(18*pi/180),YY=YX*1000/1600,KAI=.9815;
 const BX=[-(OB/2+PL*2+YB*1.5),-(OB/2+PL+YB*.5),0,OB/2+PL+YB*.5,OB/2+PL*2+YB*1.5];
 /* raflar: [bölme, taban, yükseklik]; dolma sırası göz hizasından başlar */
 const RAF=[.84,1.385,1.93],GOZLER=[[1,1],[3,1],[0,1],[4,1],[1,2],[3,2],[0,2],[4,2],[1,0],[3,0],[0,0],[4,0]].map(([b,k])=>({x:BX[b],y:RAF[k],h:.517}));
 const im=ad=>new Promise((ok,ret)=>{const i=new Image;i.onload=()=>(i.decode?i.decode().catch(()=>{}):Promise.resolve()).then(()=>ok(i));i.onerror=()=>ret(new Error(ad));i.src='./foto/'+ad+'.webp?v=1'});
 const paket=()=>pak||(pak=Promise.all(['oda','oda-yakin','oda-ortam','oda-ortam2'].map(im)).then(([oda,yakin,or1,or2])=>({oda,yakin,or1,or2})).catch(e=>{pak=null;throw e}));
 /* kupaların yerleri: en değerli kupa ortadaki kemerin altında */
 function diz(L){const s=L.map((k,i)=>[k,i]).sort((a,b)=>kupaDeger(b[0])-kupaDeger(a[0])||b[0].y-a[0].y||b[0].d-a[0].d),Y=[],n=s.length;let i=0;const koy=(x,y,ol,h)=>{const [k,no]=s[i++];Y.push({k,no,x,y,z:DU*.5+.01,ol,h})};
  if(i<n)koy(0,1.37,1.10,1.075);if(n>2){for(const x of[-.245,.245])if(i<n)koy(x,TEZ,.80,.5)}else if(i<n)koy(0,TEZ,.80,.5);
  const kal=n-i,cift=Math.max(0,kal-GOZLER.length);for(let g=0;g<GOZLER.length&&i<n;g++){const q=GOZLER[g];if(g<cift)for(const s9 of[-.187,.187]){if(i<n)koy(q.x+s9,q.y,.72,q.h)}else koy(q.x,q.y,.82,q.h)}return Y}
 const DOLU=27;
 function kur(kap,kuytu,P){
  const q=HALKA.temel(kap,kuytu),{T,ren,sc,tex}=q;q.P=P;ren.shadowMap.enabled=false;ren.toneMappingExposure=POZ;ren.setClearColor(0x0c0a08,1);q.cam=new T.PerspectiveCamera(40,1,.1,30);q.PV=new T.Matrix4;
  /* yansıtan kamera: resmin çekildiği yer */
  {const c=new T.PerspectiveCamera(2*Math.atan(TY)*180/pi,TX/TY,.1,30);c.position.set(...GOZ);c.lookAt(...HED);c.updateMatrixWorld(true);q.PV.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)}
  const doku=(i,o={})=>{const t=new T.Texture(i);t.colorSpace=T.SRGBColorSpace;t.anisotropy=q.mobil?2:4;t.minFilter=o.duz?T.LinearFilter:T.LinearMipmapLinearFilter;t.generateMipmaps=!o.duz;t.needsUpdate=true;return t};q.odaT=doku(P.oda);q.yakinT=doku(P.yakin,{duz:1});q.yakinT.wrapS=T.MirroredRepeatWrapping;
  /* çevre: 0-12 arası ışık, karekök benzeri eğriyle saklanır */
  const ortam=i=>{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);const d=x.getImageData(0,0,c.width,c.height).data,n=c.width*c.height,h=new Uint16Array(n*4),L=new Uint16Array(256);for(let v=0;v<256;v++)L[v]=T.DataUtils.toHalfFloat(ORT*Math.pow(v/255,2.6));for(let y=0;y<c.height;y++)for(let a=0;a<c.width;a++){const s=((c.height-1-y)*c.width+a)*4,o=(y*c.width+a)*4;h[o]=L[d[s]];h[o+1]=L[d[s+1]];h[o+2]=L[d[s+2]];h[o+3]=15360}
   const t=new T.DataTexture(h,c.width,c.height,T.RGBAFormat,T.HalfFloatType);t.mapping=T.EquirectangularReflectionMapping;t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;const pm=new T.PMREMGenerator(ren),r=pm.fromEquirectangular(t).texture;pm.dispose();t.dispose();return r};
  q.or=[ortam(P.or1),ortam(P.or2)];sc.environment=q.or[0];
  /* raf ışığı: üstten; metalde parıltı, kurdelede hacim verir */
  {const l=new T.DirectionalLight(0xffe2bd,1.6);l.position.set(.4,3,1.6);l.target.position.set(0,1.4,.2);sc.add(l,l.target)}
  /* resmi odaya yansıtan malzeme; k: üstüne işlenen resim (halı, fotoğraf), ref: o yüzeyin resimdeki kendi rengi */
  q.yansi=(k,o={})=>new T.ShaderMaterial({uniforms:{t:{value:q.odaT},PV:{value:q.PV},k:{value:k||null},ref:{value:o.ref||1},soluk:{value:1}},side:T.DoubleSide,transparent:!!o.saydam,toneMapped:false,polygonOffset:!!o.ust,polygonOffsetFactor:-1,polygonOffsetUnits:-2,
   vertexShader:'uniform mat4 PV;varying vec4 q;varying vec2 u9;void main(){vec4 w=modelMatrix*vec4(position,1.);q=PV*w;u9=uv;gl_Position=projectionMatrix*viewMatrix*w;}',
   fragmentShader:'uniform sampler2D t,k;uniform float ref,soluk;varying vec4 q;varying vec2 u9;void main(){vec3 c=texture2D(t,q.xy/q.w*.5+.5).rgb;'+(k?'vec4 b=texture2D(k,u9);c=mix(c,c*b.rgb/ref,b.a);':'')+'gl_FragColor=vec4(c*soluk,1.);\n#include <colorspace_fragment>\n}'});
  const mo=q.mo=q.yansi(),koy=(w,h,x,y,z,ry=0,rx=0,m=mo,p=sc)=>{const o=q.put(new T.PlaneGeometry(w,h),m,x,y,z,p);o.rotation.set(rx,ry,0,'YXZ');return o},kutu=(x,y,z,a,b,c)=>q.blok(mo,x,y,z,a,b,c,sc);
  /* --- odanın sade biçimi --- */
  koy(9,8,0,0,3.2,0,-pi/2);koy(9,8,0,3,3.2,0,pi/2);koy(4.8,3.1,0,1.5,.001);{const l=Math.hypot(1.2,1.55);for(const s of[-1,1])koy(l+.02,3.1,s*2.95,1.5,.775,-s*Math.atan2(1.55,1.2))}for(const s of[-1,1])koy(6,3.1,s*3.55,1.5,4.5,-s*pi/2);
  kutu(0,TEZ/2,DA/2,GEN+.02,TEZ-.002,DA+.01);kutu(0,TEZ-.03,DA/2+.005,GEN+.05,.055,DA+.025);kutu(0,2.60,DU/2,GEN,.265,DU);kutu(0,2.69,DU/2+.05,GEN+.10,.09,DU+.10);
  let x=-GEN/2;for(const w of[YB,YB,OB,YB,YB]){kutu(x+PL/2,(TEZ+2.475)/2,DU/2,PL,2.475-TEZ,DU);x+=PL;if(w===OB){kutu(x+w/2,1.355,DU/2,w,.03,DU)}else for(const y of[1.371,1.916])kutu(x+w/2,y,DU/2,w,.028,DU-.01);x+=w}kutu(x+PL/2,(TEZ+2.475)/2,DU/2,PL,2.475-TEZ,DU);koy(GEN,2.475-TEZ,0,(TEZ+2.475)/2,.021);
  /* kemer köşeleri */
  {const p=[],r=OB/2,n=20,hy=.26,te=2.445;for(const s of[-1,1])for(let i=0;i<n;i++){const a=pi/2*i/n,b=pi/2*(i+1)/n,f=t=>[s*r*Math.cos(t),te-hy+hy*Math.sin(t),DU+.004];p.push(...f(a),...f(b),s*r,te+.03,DU+.004);if(i===n-1)p.push(...f(b),0,te+.03,DU+.004,s*r,te+.03,DU+.004)}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));q.put(g,mo)}
  /* --- kişiye özel yüzeyler: halı, levha, üç çerçeve --- */
  q.cerceve=[[-2.7768,2.08,.5676,1,.60,.416],[-2.7768,1.37,.5676,1,.60,.416],[2.7952,1.75,.5913,-1,.60,.8486]].map(([a,b,c,s,w,h])=>koy(w,h,a,b,c,s*Math.atan2(.7907,.6122),0,q.yansi(q.bos=q.bos||tex(4,4,(c9,w9,h9)=>{c9.clearRect(0,0,w9,h9)}),{ref:.80,ust:1})));
  q.haliO=koy(3.3,2.1,0,.0146,2.05,0,-pi/2,q.yansi(q.bos,{ref:.42,ust:1}));q.levha=koy(.90,.078,0,2.545,.3652,0,0,q.yansi(q.bos,{ref:1,ust:1}));
  /* kupanın altındaki yumuşak gölge */
  const gt=tex(128,128,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,2,w/2,h/2,w/2);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.42,'rgba(0,0,0,.72)');g.addColorStop(.72,'rgba(0,0,0,.22)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h)});q.golM=o=>new T.MeshBasicMaterial({map:gt,transparent:true,depthWrite:false,toneMapped:false,opacity:o});
  q.KG=new T.Group;sc.add(q.KG);q.yer=[];
  /* --- yakın çekim: kaide, arkada bulanık dolap --- */
  const s2=q.sc2=new T.Scene;s2.environment=q.or[1];{const l=new T.DirectionalLight(0xfff0da,2.0);l.position.set(-1.6,3,4.4);l.target.position.set(0,1.2,2.3);s2.add(l,l.target)}q.cam2=new T.PerspectiveCamera(23,1,.1,20);q.cam2.position.set(...YG);q.cam2.lookAt(...YH);
  {const c=new T.PerspectiveCamera(2*Math.atan(YY)*180/pi,YX/YY,.1,30);c.position.set(...YG);c.lookAt(...YH);c.updateMatrixWorld(true);const PV=new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse),m=q.yansi();m.uniforms.PV.value=PV;m.uniforms.t.value=q.yakinT;m.depthWrite=false;const o=koy(8,5,0,1.4,.2,0,0,m,s2);o.renderOrder=-5}
  {const m=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});m.stencilWrite=true;m.stencilRef=1;m.stencilZPass=T.ReplaceStencilOp;const o=q.put(new T.CircleGeometry(.206,72),m,0,KAI-.0004,2.30,s2);o.rotation.x=-pi/2;o.renderOrder=-4;q.gol2=q.put(new T.PlaneGeometry(1,1),q.golM(.85),0,KAI,2.30,s2);q.gol2.rotation.x=-pi/2;q.gol2.renderOrder=-1}
  q.K2=new T.Group;q.K2.position.set(0,KAI,2.30);s2.add(q.K2);q.AY=new T.Group;q.AY.position.set(0,KAI,2.30);q.AY.scale.y=-1;s2.add(q.AY);
  /* Gazi kupasının tepesindeki at: ekürideki safkanın iskeletinden */
  {const a=q.S.yap({no:1,don:0,akitma:0,seki:0,r:[.5,.5,.5,.5,.5],forma:0xffffff,forma2:0xffffff,desen:0,kask:0,ortu:['#ffffff','#111111'],buyuk:false,kapuson:null,post:false,bandaj:null,bandajArka:false}),k=new T.Group;a.kok.scale.setScalar(a.olc);k.add(a.kok);k.visible=false;sc.add(k);q.heykelAt={toren:{kok:a.kok,poz:p=>a.poz(p)}}}
  q.kupaYap=KUPA9(q,q.S);q.bak=[0,0];q.hed=[0,0];q.kip=0;q.gec=0;q.don=.5;q.donH=0;q.uz=-1;return q}
 /* --- içerik --- */
 function temizle(g){for(const o of [...g.children]){g.remove(o);o.traverse(n=>{if(n.geometry&&!n.userData.ortak)n.geometry.dispose();if(n.material){if(n.material.map&&!n.userData.ortak)n.material.map.dispose();if(!n.userData.ortak)n.material.dispose()}})}}
 const kupaOlustur=(q,ana,k,forma,ortam)=>{q.ortam9=q.or[ortam];const g=q.kupaYap(ana,q.heykelAt,{ad:kosuAd9(k.n),yil:k.y,gazi:k.gazi,altin:k.al,tur:hashStr('kupa'+k.n)%4,forma,ince:!!ortam});g.traverse(o=>{o.castShadow=o.receiveShadow=false;const m=o.material;if(m&&m.metalness===1&&!m.oda9){m.oda9=1;m.color.lerp(new q.T.Color(0xfff3dc),.16);m.envMapIntensity=ortam?1.35:1.9}});return g};
 /* o: {L:[kupa], ad:ekürinin adı, renk:[a,b], foto:[resim], gazete:canvas} */
 function doldur(o){const q=A;if(!q)return;q.o=o;const {T}=q,forma={a:o.renk[0],b:o.renk[1]};temizle(q.KG);q.yer=[];
  const Y=diz(o.L).slice(0,DOLU);let i=0;const is=++q.isNo||(q.isNo=1),tak=()=>{if(A!==q||is!==q.isNo)return;const t0=performance.now();while(i<Y.length&&performance.now()-t0<14){const y=Y[i++],G9=new T.Group;G9.position.set(y.x,y.y+.001,y.z);const g=kupaOlustur(q,G9,y.k,forma,0);g.scale.multiplyScalar(y.ol);{const t=(y.h-.035)/g.userData.tepe;if(g.scale.x>t)g.scale.setScalar(t)}g.rotation.y=-y.x*.10;const r=g.userData.taban*g.scale.x,go=new T.Mesh(q.golGeo||(q.golGeo=new T.PlaneGeometry(1,1)),q.golM(.62));go.userData.ortak=1;go.rotation.x=-pi/2;go.scale.set(r*3.4,r*2.9,1);go.position.set(0,.0012,-.004);go.renderOrder=-1;G9.add(go);
     const bh=Math.min(y.h-.02,(g.userData.tepe+.10)*g.scale.x),bw=Math.min(.44,.42*g.scale.x);G9.userData={y,g,ol:g.scale.x,kutu:[bw,bh]};q.KG.add(G9);q.yer.push(G9)}q.kirli=1;if(i<Y.length)requestAnimationFrame(tak)};tak();
  /* halı: zemini birinci renk, kenarı ikinci; kaşmir gibi ince dokulu */
  const kis=(m,u,k)=>{const e=m.material.uniforms.k.value;if(e&&e!==q.bos)e.dispose();m.material.uniforms.k.value=u||q.bos;if(k)m.material.uniforms.ref.value=k};
  kis(q.haliO,q.tex(q.mobil?768:1320,q.mobil?489:840,(c,w,h)=>{const a=new T.Color(o.renk[0]),b=new T.Color(o.renk[1]),hs={};a.getHSL(hs);const z=new T.Color().setHSL(hs.h,Math.min(.62,hs.s),sin(hs.l*.62,.07,.30)),k=w/1320;b.getHSL(hs);const e=new T.Color().setHSL(hs.h,Math.min(.55,hs.s),sin(hs.l*.86,.22,.72)),st=x=>'#'+x.getHexString();c.scale(k,k);w=1320;h=840;c.fillStyle=st(z);c.fillRect(0,0,w,h);
   const cer=(d,l,r)=>{c.strokeStyle=r;c.lineWidth=l;c.strokeRect(d,d,w-2*d,h-2*d)};cer(30,34,st(e));cer(60,5,st(z));cer(74,4,st(e));cer(150,3,st(e));
   /* kenar şeridi: nal dizisi */
   c.strokeStyle=st(e);const nal=(x,y,r,a,l)=>{c.save();c.translate(x,y);c.rotate(a);c.lineWidth=l;c.beginPath();c.arc(0,0,r,.72*pi+.35,2.28*pi-.35);c.stroke();c.restore()};for(let x=128;x<=w-128;x+=66.5){nal(x,112,15,0,6);nal(x,h-112,15,pi,6)}for(let y=178;y<=h-178;y+=69){nal(112,y,15,-pi/2,6);nal(w-112,y,15,pi/2,6)}
   nal(w/2,h/2,96,0,24);c.lineWidth=4;c.beginPath();c.ellipse(w/2,h/2,210,160,0,0,7);c.stroke();c.fillStyle=st(e);c.textAlign='center';c.textBaseline='middle';c.font='700 92px "ATM Gazete Bas",Georgia,serif';c.fillText(String(o.ad||'').trim().charAt(0).toLocaleUpperCase('tr-TR'),w/2,h/2+6);
   const r=q.rasgele(771);for(let i=0;i<26000;i++){c.fillStyle=r()<.5?'rgba(255,255,255,.030)':'rgba(0,0,0,.055)';c.fillRect(r()*w,r()*h,1+r()*4,1+r()*1.4)}}));
  /* pirinç levha: kazılmış ad */
  kis(q.levha,q.tex(1024,88,(c,w,h)=>{const ad=String(o.ad||'').toLocaleUpperCase('tr-TR');let p=60;c.textAlign='center';c.textBaseline='middle';do{c.font='700 '+p+'px "ATM Gazete Bas",Georgia,serif';p-=2}while(p>22&&c.measureText(ad).width>w-90);c.fillStyle='rgba(255,246,214,.9)';c.fillText(ad,w/2+1.5,h/2+5);c.fillStyle='rgba(38,22,6,.96)';c.fillText(ad,w/2,h/2+3)}));
  /* çerçeveler */
  const satirla=m=>{if(!DIL.en)return m.split('\n');const L=[''];for(const w of DIL.tr(m.replace(/\n/g,' ')).split(' ')){if(L.at(-1)&&(L.at(-1)+' '+w).length>19)L.push('');L[L.length-1]=(L.at(-1)+' '+w).trim()}return L};
  const bosK=(w,h,m)=>q.tex(w,h,(c)=>{c.fillStyle='#e9e4d8';c.fillRect(0,0,w,h);c.fillStyle='rgba(60,50,35,.62)';c.textAlign='center';c.textBaseline='middle';c.font='italic 34px "ATM Gazete Metin",Georgia,serif';satirla(m).forEach((s,i,a)=>c.fillText(s,w/2,h/2+(i-(a.length-1)/2)*46))}),resim=i=>{const c=q.tex(i.naturalWidth?1000:Math.min(i.width,1100),i.naturalWidth?693:Math.round(Math.min(i.width,1100)*i.height/i.width),(c9,w,h)=>{c9.imageSmoothingQuality='high';c9.drawImage(i,0,0,w,h)});return c};
  [0,1].forEach(i=>kis(q.cerceve[i],o.foto&&o.foto[i]?resim(o.foto[i]):bosK(720,500,i?'Yeni zaferlere yer var':'İlk zaferin\nfotoğrafı buraya')));q.gazKoy=c=>{kis(q.cerceve[2],resim(c));q.kirli=1};kis(q.cerceve[2],o.gazete?resim(o.gazete):bosK(700,990,'Gazete kapağın\nbüyük zaferden\nsonra buraya'));q.kirli=1}
 /* --- çizim --- */
 function boyut(q){const w=q.kap.clientWidth,h=q.kap.clientHeight,dp=Math.min(window.devicePixelRatio||1,q.mobil?2:2),b=w+'x'+h+'x'+dp;if(!w||!h||b===q.bk)return;q.bk=b;q.ren.setPixelRatio(dp);q.ren.setSize(w,h);q.kirli=1;const a=w/h;q.asp=a;q.ty=Math.min(TY*.96,TX*.987/a);q.ty2=Math.min(YY,YX/a)*(a<1.05?.98:1)}
 function ciz(q){
  const {ren,cam,T}=q,s=q.gec; /* gec 0: oda, 1: kaide */
  if(q.kip2){const c=q.cam2;c.fov=2*Math.atan(q.ty2)*180/pi;c.aspect=q.asp;if(q.asp>1.25)c.setViewOffset(1000,1000/q.asp,130,0,1000,1000/q.asp);else c.clearViewOffset();c.updateProjectionMatrix();q.K2.rotation.y=q.don;q.AY.rotation.y=q.don;ren.render(q.sc2,c)}
  else{const d=q.bak,z=yum(q.yak||0),y=q.yer.find(g=>g.userData.y.no===q.uz);cam.position.set(GOZ[0]+d[0]*(q.asp>1.5?.07:.11),GOZ[1]+d[1]*.045,GOZ[2]);const h=[HED[0]+d[0]*(q.asp<1.15?.68:q.asp>1.5?.13:.26),HED[1]+d[1]*.05,HED[2]];if(y){const p=y.position,m=(y.userData.kutu[1])*.5;h[0]+=(p.x-h[0])*z;h[1]+=(p.y+m-h[1])*z;h[2]+=(p.z-h[2])*z}
   cam.aspect=q.asp;cam.fov=2*Math.atan(q.ty*(1-.62*z))*180/pi;cam.updateProjectionMatrix();cam.lookAt(...h);ren.render(q.sc,cam)}
  q.cv.style.opacity=String(1-Math.min(1,Math.max(0,s)))}
 function kare(q,t){
  boyut(q);const dt=Math.min(.05,(t-(q.t9||t))/1000);q.t9=t;let can=q.kirli;q.kirli=0;
  /* göz fareyi yumuşak izler */
  for(let i=0;i<2;i++){const f=q.hed[i]-q.bak[i];if(Math.abs(f)>.0008){q.bak[i]+=f*Math.min(1,dt*5.5);can=1}else q.bak[i]=q.hed[i]}
  /* üstüne gelinen kupa hafifçe büyür */
  for(const g of q.yer){const u=g.userData,h=u.y.no===q.ustu?1.055:1,f=h-(u.b||1);if(Math.abs(f)>.001){u.b=(u.b||1)+f*Math.min(1,dt*12);u.g.scale.setScalar(u.ol*u.b);can=1}}
  if(q.anim){const a=q.anim;a.t+=dt;can=1;
   if(a.ac){q.yak=a.t/.42;if(a.t<.42)q.gec=yum((a.t-.27)/.15);else{if(!q.kip2){q.kip2=1;q.don=-.55;q.donH=2.2}q.gec=1-yum((a.t-.45)/.22);if(a.t>.70){q.anim=null;q.gec=0}}}
   else{if(a.t<.16)q.gec=yum(a.t/.16);else{if(q.kip2){q.kip2=0;q.yak=.55}q.yak=.55*(1-yum((a.t-.16)/.36));q.gec=1-yum((a.t-.18)/.20);if(a.t>.54){q.anim=null;q.gec=0;q.yak=0;q.uz=-1}}}}
  if(q.kip2){if(!q.tut){q.donH+=((q.dur?0:.42)-q.donH)*Math.min(1,dt*1.7);q.don+=q.donH*dt}can=1}
  if(can)ciz(q)}
 function dongu(q){const f=t=>{if(A!==q)return;q.raf=requestAnimationFrame(f);if(document.hidden||!q.cv.isConnected||q.kap.offsetParent===null){q.t9=t;return}const y=q.kap.getBoundingClientRect();if(y.bottom<0||y.top>innerHeight){q.t9=t;return}if(q.mobil&&t-q.son<24)return;q.son=t;try{kare(q,t)}catch(e){console.warn('Kupa odası',e);kapat()}};q.raf=requestAnimationFrame(f)}
 /* hangi kupa: ekranda kutusu en yakın olan */
 function bul(q,px,py,pay=0){const w=q.kap.clientWidth,h=q.kap.clientHeight;let en=-1,m=1e9;for(const g of q.yer){const {kutu:[bw,bh],y}=g.userData,p=g.position,k=[[-bw/2,0],[bw/2,bh]].map(([a,b])=>{const v=q.V(p.x+a,p.y+b,p.z+.06).project(q.cam);return[(v.x+1)/2*w,(1-v.y)/2*h]}),x0=k[0][0]-pay,x1=k[1][0]+pay,y1=k[0][1]+pay,y0=k[1][1]-pay;if(px<x0||px>x1||py<y0||py>y1)continue;const d=Math.hypot(px-(x0+x1)/2,py-(y0+y1)/2);if(d<m){m=d;en=y.no}}return en}
 const cerBul=(q,px,py)=>{const w=q.kap.clientWidth,h=q.kap.clientHeight;for(let i=0;i<3;i++){const c=q.cerceve[i],g=c.geometry.parameters,k=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>{const v=q.V(a*g.width/2,b*g.height/2,0).applyMatrix4(c.matrixWorld).project(q.cam);return[(v.x+1)/2*w,(1-v.y)/2*h]});let ic=true;for(let j=0;j<4;j++){const a=k[j],b=k[(j+1)%4];if((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0])>0)ic=false}if(ic)return i}return-1};
 function el(q){const e=q.kap;let bas=null;const yer=ev=>{const r=e.getBoundingClientRect();return[ev.clientX-r.left,ev.clientY-r.top,r.width,r.height]};
  q.olay=[['pointermove',ev=>{if(A!==q)return;const [x,y,w,h]=yer(ev);if(bas){const dx=x-bas.x;if(Math.abs(dx)>5||Math.abs(y-bas.y)>5)bas.oy=1;if(q.kip2){q.don=bas.don+dx*.0095;q.donH=0;q.tut=1;q.kirli=1}else if(ev.pointerType!=='mouse')q.hed[0]=sin(bas.h-dx/w*2.4,-1,1);return}
    if(ev.pointerType!=='mouse')return;if(!q.kip2){q.hed=[x/w*2-1,1-y/h*2];const u=bul(q,x,y),c=u<0?cerBul(q,x,y):-1;if(u!==q.ustu){q.ustu=u;if(q.uc)q.uc('ustu',u,x,y)}else if(u>=0&&q.uc)q.uc('yer',u,x,y);e.style.cursor=u>=0||c>=0?'pointer':''}else e.style.cursor='grab'}],
   ['pointerdown',ev=>{if(A!==q||ev.target.closest('button,a,.odaKart'))return;const [x,y]=yer(ev);bas={x,y,don:q.don,h:q.hed[0]};if(q.kip2){q.tut=1;try{e.setPointerCapture(ev.pointerId)}catch(z){}}}],
   ['pointerup',ev=>{if(!bas||A!==q)return;const [x,y]=yer(ev),b=bas;bas=null;q.tut=0;if(b.oy||q.anim)return;if(q.kip2)return;const u=bul(q,x,y,ev.pointerType==='mouse'?0:9);if(u>=0){if(q.uc)q.uc('sec',u);return}const c=cerBul(q,x,y);if(c>=0&&q.uc)q.uc('cerceve',c)}],
   ['pointercancel',()=>{bas=null;q.tut=0}],['pointerleave',()=>{if(A!==q)return;bas=null;q.tut=0;q.hed=[0,0];if(q.ustu>=0){q.ustu=-1;if(q.uc)q.uc('ustu',-1)}}]];for(const [a,f] of q.olay)e.addEventListener(a,f)}
 /* no: listedeki kupa; -1 odaya döner */
 function sec(no){const q=A;if(!q)return false;if(no<0){if(q.kip2||q.anim)q.anim={ac:0,t:q.kip2?0:.16};return true}
  const k=q.o.L[no];if(!k)return false;const {T}=q,forma={a:q.o.renk[0],b:q.o.renk[1]};temizle(q.K2);temizle(q.AY);const g=kupaOlustur(q,q.K2,k,forma,1),ol=k.gazi?.60:.78;g.scale.multiplyScalar(ol);g.position.y=0;
  const r=g.userData.taban*g.scale.x;q.gol2.scale.set(r*3.1,r*3.1,1);
  /* cilalı kaidede yansıması: aynı kupa ters, soluk; yalnız kaidenin üstünde görünür */
  const y=kupaOlustur(q,q.AY,k,forma,1);y.scale.copy(g.scale);y.traverse(o=>{if(!o.material)return;const m=o.material;m.transparent=true;m.opacity=.13;m.depthTest=false;m.depthWrite=false;m.side=T.DoubleSide;m.stencilWrite=true;m.stencilRef=1;m.stencilFunc=T.EqualStencilFunc;o.renderOrder=-3});
  q.uz=no;q.ustu=-1;if(q.kip2){q.don=-.55;q.donH=2.2;q.kirli=1}else q.anim={ac:1,t:0};return true}
 async function ac(kap,o,uc){
  if(A){A.kap=kap;A.uc=uc;A.bk='';el(A);kap.prepend(A.cv);doldur(o);return true}
  const no=++istek,pp=paket().catch(e=>(console.warn('Kupa odası dosyası',e),null)),yz=document.fonts?Promise.all(['700 60px "ATM Gazete Bas"','italic 30px "ATM Gazete Metin"','800 60px "Barlow Condensed"'].map(f=>document.fonts.load(f).catch(()=>{}))):0,ku=await HALKA.bekle(kap,()=>no===istek),P=await pp;await yz;if(!ku||!P||no!==istek||!kap.isConnected)return false;let q;try{q=kur(kap,ku,P)}catch(e){console.warn('Kupa odası',e);return false}
  A=q;q.uc=uc;kap.prepend(q.cv);el(q);boyut(q);doldur(o);dongu(q);return true}
 function kapat(){istek++;const q=A;A=null;if(!q)return;q.isNo=(q.isNo||0)+1;for(const g of[q.KG,q.K2,q.AY])try{temizle(g)}catch(e){}for(const t of[q.odaT,q.yakinT,...q.or])t.dispose();q.sc2.traverse(o=>{if(o.geometry)o.geometry.dispose()});HALKA.bosalt(q)}
 return{ac,kapat,doldur,sec,gazete:c=>{if(A&&A.gazKoy)A.gazKoy(c)},acik:()=>!!A,yakinda:()=>!!(A&&(A.kip2||A.anim&&A.anim.ac)),sahne:()=>A,kare:t=>A&&kare(A,t),DOLU}})();
/* ===== KUPA ODASI SAYFASI (28.12.2026-5): kazanılan kupaların kaydı, 3B oda, kupa kartı, liste =====
   Kayıt G.kupa'dadır: [{n,y,d,h,j,pr,m,t,al}]. Koşu geçmişi sezon sonunda silindiği için kupalar her gün buraya işlenir. */
const kupaGazi=n=>asilMi(n),kupaBilgi=n=>NAMED.find(x=>x[1]===n);
const kupaAltin=(n,y)=>{const b=kupaBilgi(n);return kupaGazi(n)||!b||b[5]*Math.pow(ENF(),Math.max(0,y-((G&&G.y0)||2026)))>=(amrMi()?2e7:28e6)};
/* vitrinde öne çıkma sırası: Gazi, sonra koşunun büyüklüğü */
const kupaDeger=k=>{const b=kupaBilgi(k.n);return(kupaGazi(k.n)?1e12:0)+(b?b[5]:k.pr||0)};
function kupaKaydi(e,y,hl){const b=kupaBilgi(e.r),i=HORSES.findIndex(h=>h[0]===e.h),l=(((hl||{})[i])||[]).find(x=>x.y===y&&x.d===e.d&&x.p===1);return{n:e.r,y,d:e.d,h:e.h,j:l&&l.j||'',pr:e.pr||0,m:b?b[4]:0,t:b?b[6]:null,al:kupaAltin(e.r,y)?1:0}}
/* eksik kupaları tamamlar: bu sezonun geçmişinden ve gazete arşivinden */
function kupaTopla(){
 if(!G)return[];const L=G.kupa=G.kupa||[],v=new Set(L.map(k=>k.y+'|'+k.n+'|'+k.h));const koy=k=>{const a=k.y+'|'+k.n+'|'+k.h;if(!v.has(a)){v.add(a);L.push(k)}};
 for(const e of G.history||[])if(e.p===1&&kupaBilgi(e.r))koy(kupaKaydi(e,G.year,G.hlog));
 for(const o of G.gaz||[])if(o.b&&o.nm&&!o.vd)koy({n:o.n,y:o.y,d:o.g,h:o.h[0],j:(o.j||[])[0]||'',pr:o.pr||0,m:o.m||0,t:o.t??null,al:kupaAltin(o.n,o.y)?1:0});
 L.sort((a,b)=>a.y-b.y||a.d-b.d);return L}
const KO={no:0,sec:-1,kim:null,L:[],foto:[],gzt:null,url:[]};
const kupaAdi=k=>gazAdi(k.n);
const kupaTarih=k=>{try{const t=new Date(gunTarih(k.d).getTime());t.setFullYear(k.y);return t.toLocaleDateString(DIL.en?'en-GB':'tr-TR',{day:'numeric',month:'long'})+' '+k.y}catch(e){return String(k.y)}};
/* odanın sahibi: kendin ya da ligdeki arkadaşın */
function odaUye(){const m=KO.kim&&G.online&&OL?(OL.mems||[]).find(x=>x.id===KO.kim):null;return m?{id:m.id,ad:m.stable,renk:[m.silk1||'#14466a',m.silk2||'#f2f2ee'],ben:false}:{id:null,ad:G.stable||'Ekürin',renk:[G.silk1||'#0f4a33',G.silk2||'#f2f2ee'],ben:true}}
async function odaListe(u){if(u.ben){const L=kupaTopla().slice(),b=esVar()&&esOku();if(b&&b.kupa)for(const k of b.kupa)L.push({...k,es:esOt()});return L.sort((a,b)=>a.y-b.y||a.d-b.d)}
 let hist=[];try{hist=rkDurum(await rkOku(),u.id).hist}catch(e){}const L=hist.filter(e=>e.p===1&&kupaBilgi(e.r)).map(e=>kupaKaydi(e,G.year,G.hlog)),v=new Set(L.map(k=>k.y+'|'+k.n));
 for(const o of G.gaz||[])if(o.u&&o.nm&&(o.e||[])[0]===u.ad&&!v.has(o.y+'|'+o.n))L.push({n:o.n,y:o.y,d:o.g,h:o.h[0],j:(o.j||[])[0]||'',pr:o.pr||0,m:o.m||0,t:o.t??null,al:kupaAltin(o.n,o.y)?1:0});return L.sort((a,b)=>a.y-b.y||a.d-b.d)}
function odaHtml(){
 const uy=G.online&&OL?(OL.mems||[]).filter(m=>m.id!==OL.mid):[];if(KO.kim&&!uy.some(m=>m.id===KO.kim))KO.kim=null;
 return '<div class="oda">'+(uy.length?'<div class="odaKim" role="tablist" aria-label="Kimin odası"><button type="button" role="tab" aria-selected="'+!KO.kim+'" class="'+(KO.kim?'':'on')+'" onclick="odaKimin(null)">Senin odan</button>'+uy.map(m=>'<button type="button" role="tab" aria-selected="'+(KO.kim===m.id)+'" class="'+(KO.kim===m.id?'on':'')+'" onclick="odaKimin(\''+m.id+'\')" translate="no">'+escH(m.stable)+'</button>').join('')+'</div>':'')
  +'<div class="odaCer" id="odaCer"><div class="vtSahne odaSahne bekle" id="odaSahne"><div class="odaAd" id="odaAd" hidden></div><div class="vtKip" id="odaKip"></div></div><div class="odaKart" id="odaKart" role="status" hidden></div></div><div id="odaListe"></div></div>'}
function odaKimin(id){KO.kim=id;KO.sec=-1;document.querySelectorAll('.odaKim button').forEach((b,i)=>{const o=i===0?!id:b.getAttribute('onclick').includes("'"+id+"'");b.classList.toggle('on',o);b.setAttribute('aria-selected',o)});odaAc()}
/* duvardaki iki fotoğraf: önce kupalı koşular, sonra en yeniler */
async function odaFoto(u){if(!u.ben)return[];const an=G.online&&OL?'l:'+OL.lid:'s:'+(G.slot||'');let l=[];try{l=(await album.hepsi()).filter(k=>(k.lig?'l:'+k.lig:'s:'+k.slot)===an)}catch(e){}
 l=l.sort((a,b)=>(b.buyuk?1:0)-(a.buyuk?1:0)||b.t-a.t).slice(0,2);KO.foto=l;const R=[];for(const k of l)try{const y=URL.createObjectURL(k.blob),i=new Image;await new Promise((ok,ret)=>{i.onload=ok;i.onerror=ret;i.src=y});URL.revokeObjectURL(y);R.push(i)}catch(e){}return R}
/* duvardaki gazete: en büyük zaferin kapağı; fotoğrafı arkada hazırlanır */
const odaGazete=u=>{const L=(G.gaz||[]).map((o,i)=>({o,i})).filter(({o})=>u.ben?o.b:o.u&&(o.e||[])[0]===u.ad);return L.sort((a,b)=>(b.o.nm?1:0)-(a.o.nm?1:0)||kupaDeger({n:b.o.n,pr:b.o.pr})-kupaDeger({n:a.o.n,pr:a.o.pr})||b.o.y-a.o.y||b.o.g-a.o.g)[0]||null};
async function odaAc(){
 const kap=document.getElementById('odaSahne');if(!kap||!G)return;const no=++KO.no,u=odaUye();kap.classList.add('bekle');kap.classList.remove('duz');odaKart(-1);const L=await odaListe(u);if(no!==KO.no||!kap.isConnected)return;KO.L=L;KO.u=u;odaListeCiz();
 const g=odaGazete(u);KO.gzt=g;const o={L:L.map(k=>({...k,gazi:kupaGazi(k.n),al:!!k.al})),ad:u.ad,renk:u.renk,foto:[],gazete:null};
 const uc=(ne,i,x,y)=>{if(ne==='sec')odaSec(i);else if(ne==='cerceve'){if(i<2){const k=KO.foto[i];if(k){const j=albumL.findIndex(q=>q.id===k.id);if(j>=0)albumAc(j)}}else if(KO.gzt)gazAc(KO.gzt.i)}else{const e=document.getElementById('odaAd');if(!e)return;if(ne==='ustu'){const k=KO.L[i];e.hidden=!k;if(k)e.innerHTML='<b>'+escH(kupaAdi(k))+'</b><span>'+k.y+', <span translate="no">'+escH(k.h)+'</span></span>'}if(!e.hidden&&x!=null){const w=kap.clientWidth;e.style.transform='translate('+Math.max(6,Math.min(w-e.offsetWidth-6,x-e.offsetWidth/2)).toFixed(0)+'px,'+Math.max(6,y-e.offsetHeight-16).toFixed(0)+'px)'}}};
 const [foto]=await Promise.all([odaFoto(u)]);if(no!==KO.no)return;o.foto=foto;const ok=await KUPAODA.ac(kap,o,uc);if(no!==KO.no||!kap.isConnected)return;kap.classList.remove('bekle');if(!ok){kap.classList.add('duz');return}
 if(KO.sec>=0)odaSec(KO.sec);
 if(g){try{await gazYazitipi();const f=await gazFotograf(g.o,760,484),fr=await gazFormaRes(g.o);if(no!==KO.no||!KUPAODA.acik())return;o.gazete=gazCiz(g.o,f,fr,.72);KUPAODA.gazete(o.gazete)}catch(e){console.warn('Oda gazetesi',e)}}}
function odaSec(i){if(!KO.L[i])return;KO.sec=i;if(KUPAODA.acik())KUPAODA.sec(i);const e=document.getElementById('odaAd');if(e)e.hidden=true;odaKart(i);odaListeCiz();const k=document.getElementById('odaCer');if(k){const r=k.getBoundingClientRect();if(r.top<0||r.top>innerHeight*.55)k.scrollIntoView({block:'start',behavior:'smooth'})}}
function odaDon(){KO.sec=-1;if(KUPAODA.acik())KUPAODA.sec(-1);odaKart(-1);odaListeCiz()}
/* seçilen kupanın kartı */
function odaKart(i){const e=document.getElementById('odaKart'),kp=document.getElementById('odaKip'),k=KO.L[i];if(!e||!kp)return;document.getElementById('odaCer').classList.toggle('acik',!!k);if(!k){e.hidden=true;kp.innerHTML='';return}
 const n=KO.L.length,b=kupaBilgi(k.n),gz=(G.gaz||[]).findIndex(o=>o.y===k.y&&o.n===k.n&&o.h[0]===k.h),f=albumL.findIndex(q=>q.at===k.h&&+q.yil===k.y&&+q.gun===k.d),o=gz>=0?G.gaz[gz]:null,sat=[['At',k.h,1],['Jokey',k.j&&gazBas(k.j),1],['Tarih',kupaTarih(k)],['Hipodrom',k.t!=null?SEHIR[k.t]:''],['Mesafe',k.m?mesU(k.m)+(o&&o.pi?' '+o.pi:''):''],['Derece',o&&o.s?tvClock(o.s):''],['Fark',o&&o.f!=null?marginName(o.f):''],['İkramiye',k.pr?k.es?esPara(k.pr,k.es):fmt(k.pr):'']].filter(x=>x[1]);
 e.innerHTML='<h3>'+escH(kupaAdi(k))+'</h3><p>'+k.y+(kupaGazi(k.n)?', sezonun en büyük kupası':'')+'</p><dl>'+sat.map(([a,v,t])=>'<dt>'+a+'</dt><dd'+(t?' translate="no"':'')+'>'+escH(String(v))+'</dd>').join('')+'</dl>'+(gz>=0||f>=0?'<div class="odaDug">'+(gz>=0?'<button type="button" class="sec" onclick="gazAc('+gz+')">Gazetesi</button>':'')+(f>=0?'<button type="button" class="sec" onclick="albumAc('+f+')">Fotoğrafı</button>':'')+'</div>':'');e.hidden=false;
 kp.innerHTML='<button type="button" onclick="odaDon()">Odaya dön</button>'+(n>1?'<button type="button" onclick="odaSec('+((i+n-1)%n)+')">Önceki kupa</button><button type="button" onclick="odaSec('+((i+1)%n)+')">Sonraki kupa</button>':'')}
/* odanın altı: liste ya da ilk kupanın yolu */
function odaListeCiz(){const e=document.getElementById('odaListe');if(!e)return;const L=KO.L,u=KO.u||odaUye(),gazi=L.filter(k=>kupaGazi(k.n)).length,es=u.ben?(G.career||[]).reduce((t,s)=>t+(s.cups||0),0)+(G.seasonCups||0)-L.filter(k=>!k.es).length:0;
 const s=NAMED.find(n=>n[0]>=G.day),kac=s?s[0]-G.day:0,sonra=s?'<p class="odaSir">Sıradaki kupalı koşu <b>'+escH(gazAdi(s[1]))+'</b>, '+(kac?kac+' gün sonra':'bugün')+'. '+(s[2]==='A'?'Arap':'İngiliz')+' atları, '+(amrMi()?mesU(s[4]):s[4]+' metre')+', '+SEHIR[s[6]]+'.</p>':'';
 e.innerHTML='<div class="card odaKutu"><h3>'+(L.length?(u.ben?'Kupaların':'Kupaları')+' <i>'+L.length+'</i>':u.ben?'Vitrin ilk kupanı bekliyor':'Vitrinde henüz kupa yok')+'</h3>'
  +(L.length?(gazi?'<p class="muted">'+(gazi>1?gazi+(amrMi()?' Derby kupası':' Gazi Kupası')+' ortadaki kemerin altında ve çevresinde.':(amrMi()?'Derby kupası':'Gazi Kupası')+' ortadaki kemerin altında.')+'</p>':'')+'<div class="odaSat">'+L.map((k,i)=>[k,i]).reverse().map(([k,i])=>'<button type="button" class="'+(i===KO.sec?'on':'')+'" onclick="odaSec('+i+')"><b>'+escH(kupaAdi(k))+'</b><span translate="no">'+escH(k.h)+'</span><small>'+k.y+(k.t!=null?', '+SEHIR[k.t]:'')+'</small></button>').join('')+'</div>'
   :'<p>'+(u.ben?'İsimli koşulardan birini kazandığında törende kaldırdığın kupa buraya gelir. ':'')+'</p>')+(u.ben?sonra:'')+(es>0?'<p class="muted">Eski sezonlardan '+es+' kupan daha var. Koşu adları o zaman tutulmadığı için vitrine girmedi.</p>':'')+'</div>'}
window.KUPAODA=KUPAODA;window.KLINIK=KLINIK;window.AHIR=AHIR;window.NAKIL=NAKIL;window.TERBOX=TERBOX;window.STARTB=STARTB;window.STARTM=STARTM;window.TAYM=TAYM;window.TAYEV=TAYEV;
/* ===== HAZIRLIK EKRANI (28.12.2026-2): koşu sahnesi ağırdır. Eskiden düğmeye basınca ekran, sahne kurulana dek donuk kalırdı; resimler sonradan inince sahne bir daha kurulur,
   görüntü ikinci kez takılırdı. Şimdi önce bu ekran çizilir, gereken dosyalar beklenir, sahne bir kez kurulur. Koşan at sayfa meşgulken de koşar: hareketini ekran kartı yürütür. ===== */
const HZR=(()=>{
 let el=null,mesgul=false;const inen=new Set;
 const bekle=ms=>new Promise(f=>setTimeout(f,ms)),boya=()=>new Promise(f=>{let b=false;const g=()=>{if(!b){b=true;f()}};requestAnimationFrame(()=>setTimeout(g,0));setTimeout(g,120)});
 const ogeler=t=>{const v=document.getElementById('gorunum7').value==='v6'||getGrade()<1;return v?[]:['cim9','cimn9','kum9','kumn9','cim8','kum8','leke8','kisi9','tuy7','gok9','gokt9','gokb9','goky9',...saha9Ad(t)]};
 /* q: hipodrom no, üst yazı, alt yazı */
 function goster(q){
  el=document.createElement('div');el.id='hzr9';el.setAttribute('role','status');
  el.innerHTML='<div class="hz9P"><div class="hz9A" aria-hidden="true"><i></i></div><div class="hz9T"><b></b><div><strong></strong><span></span></div></div><div class="hz9C" aria-hidden="true"><i></i></div></div>';
  el.querySelector('b').textContent=buyukU((TRACKS[q.t]||'').split(' (')[0]);el.querySelector('strong').textContent=q.ad;el.querySelector('span').textContent=q.alt;document.body.append(el)}
 const cizgi=x=>{const i=el&&el.querySelector('.hz9C i');if(i)i.style.transform='scaleX('+x.toFixed(3)+')'};
 /* dosyalar: at paketi ve bu hipodromun resimleri; yavaş bağlantıda en çok 7 saniye beklenir, gerisi koşu sırasında iner */
 async function dosyalar(t){
  try{loadRaceMedia()}catch(e){}try{if(getGrade()>0&&torenAcik()&&G&&G.kim)KISI.hazirla(KISI.temiz(G.kim.g||sahipEski(G.kim.s,G.kim.c))).catch(()=>{});if(getGrade()>1&&torenAcik()&&KISI.seyisHazir)KISI.seyisHazir(1).catch(()=>{})}catch(e){}let kp=0;try{if(getGrade()>0&&!STARTM.hazir){kp=1;STARTM.paket(getGrade()<2).catch(()=>{}).then(()=>{kp--})}}catch(e){kp=0}try{if(getGrade()>0&&window.HALK3){kp++;const b9=()=>{kp--},z9=getGrade()<2;Promise.all(halkPaket(t,z9).map(a=>HALK3.yukle(a).catch(()=>0))).then(b9,b9);if(!z9)HALK3.yukle('halk-c').catch(()=>{})}}catch(e){}try{const m9=TRB11.gerek(t);if(m9){kp++;TRB11.paket(m9).catch(e=>console.warn('Tribün',e)).then(()=>{kp--})}}catch(e){}const L=ogeler(t).map(a=>fotoAl(a)).filter(Boolean),bitti=()=>L.filter(im=>im.complete).length+(window.racingStock?4:0),n=L.length+4,t0=performance.now();
  while((bitti()<n||kp)&&performance.now()-t0<7000){cizgi(.06+.64*bitti()/n);await bekle(40)}cizgi(.7)}
 async function ac(q,f){
  if(mesgul)return;if(window.__esit||typeof G!=='undefined'&&G&&G.view3d===false&&!q.demo){f();return}
  mesgul=true;try{if(!MUTE){sfx.ctx??=sesYeni();sfx.ctx.resume()}}catch(e){} /* ses izni dokunuş anında alınır */
  try{goster(q);await boya();await boya();await dosyalar(q.t);cizgi(.92);await boya()}catch(e){console.warn('Hazırlık',e)}
  try{f()}catch(e){console.warn('Koşu açılışı',e)}
  /* bitkilerin dokusu ekran kartına giderken perde kapalı kalır */
  const t1=performance.now();cizgi(1);do{await boya()}while(performance.now()-t1<1500&&typeof R!=='undefined'&&R&&R.mode==='3d'&&R.T&&R.T.hazirMi&&!R.T.hazirMi());
  const e=el;el=null;mesgul=false;if(e){e.classList.add('git');setTimeout(()=>e.remove(),260)}}
 /* atının ya da kuponunun olduğu koşuların hipodrom resimleri, sen programa bakarken arkada iner */
 let sayac=0;function onceden(){clearTimeout(sayac);sayac=setTimeout(()=>{try{
  if(!G||!G.program||navigator.connection&&navigator.connection.saveData||G.view3d===false||getGrade()<1||document.getElementById('gorunum7').value==='v6')return;
  const T=new Set(G.program.races.filter(r=>!r.done&&((G.entries[r.id]||[]).length||kuponVar(r))).map(r=>r.track));for(const t of [...T].slice(0,3))if(!inen.has(t)){inen.add(t);saha9Ad(t).forEach(fotoAl);const m9=TRB11.gerek(t);if(m9)TRB11.paket(m9).catch(()=>{})}}catch(e){}},1600)}
 return{ac,onceden,acik:()=>!!el}})();
{const alt=r=>mesU(r.dist)+' '+(r.srf||''),sar=(ad,q)=>{const o=window[ad];if(typeof o!=='function')return;window[ad]=function(...a){let b=null;try{b=q(...a)}catch(e){}if(!b)return o.apply(this,a);HZR.ac(b,()=>o.apply(this,a))}};
 sar('runRace',id=>{const r=G.program.races.find(x=>x.id===id);return r&&!r.done&&!gecitVar(r)?{t:r.track,ad:r.name,alt:alt(r)}:null});
 sar('previewCourse',(duel,gosteri)=>{const v=i=>document.getElementById(i).value;return{t:+v('gc'),ad:gosteri?'Gazi Koşusu':'Deneme koşusu',alt:v('gd')+' m '+v('gs'),demo:true}});
 sar('olWatch',(gun,i)=>{const d=tekrarlar()[gun][i];return d?{t:d.track,ad:d.name,alt:alt(d)}:null});
 sar('galopIzle',h=>{if(!galopBugun(h))return null;const k=G.program.races.find(r=>!r.done&&(G.entries[r.id]||[]).some(e=>e.h===h));return{t:k?k.track:0,ad:HORSES[h][0],alt:'Sabah galobu'}});
 if(typeof save==='function'){const o=save;window.save=function(){const r=o.apply(this,arguments);HZR.onceden();return r}}}
/* ===== Metin süzgeci: yazının yanındaki emojiler ve süs okları gösterilmeden önce ayıklanır; orta nokta virgüle, uzun tire kısa tireye çevrilir.
   Tek başına simge olan düğmeler (ses gibi) kalır. Oyun metinleri ve kayıtlar değişmez. ===== */
(function(){
  const RE=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{2604}\u{2607}-\u{269F}\u{26A1}-\u{26FF}\u{2700}-\u{2712}\u{2715}\u{2716}\u{2719}-\u{27BF}\u{2B50}\u{2B55}\u{231A}\u{231B}\u{23E9}-\u{23FA}\u{25B6}\u{25B8}\u{FE0F}\u{200D}\u{20E3}]/gu, HAS=/[\p{L}\p{N}]/u;
  function fix(n){const t=n.nodeValue;if(!t||t.length>4000)return;let v=t;
    if(v.indexOf("\u00B7")>-1)v=v.replace(/\s*\u00B7\s*/g,", ");
    if(v.indexOf("\u2014")>-1)v=v.replace(/\u2014/g,"-");
    RE.lastIndex=0;
    if(RE.test(v)){const c=v.replace(RE,"").replace(/ {2,}/g," ");
      if(HAS.test(c))v=/^\s/.test(t)?c:c.replace(/^ +/,"");}
    if(DIL.en)v=DIL.dugum(n,v,t);
    if(v!==t)n.nodeValue=v;}
  function walk(root){if(root.nodeType===3)return fix(root);if(root.nodeType!==1||root.tagName==="SCRIPT"||root.tagName==="STYLE"||root.tagName==="CANVAS")return;
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))fix(n);}
  walk(document.body);
  new MutationObserver(ms=>{for(const m of ms){if(m.type==="characterData")fix(m.target);else m.addedNodes.forEach(walk);}})
    .observe(document.body,{childList:true,subtree:true,characterData:true});
})();
