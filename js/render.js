/* 小朋友下樓梯 — render.js（由 tools/split-single-file.py 從單檔拆出） */
/* ================= Drawing ================= */
function rr(x,y,w,h,r){
  r=Math.min(r,w/2,h/2);ctx.beginPath();
  ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
}
function mix(a,b,t){
  return "rgb("+a.map(function(v,idx){return Math.round(v+(b[idx]-v)*t);}).join(",")+")";
}
function depthT(){return Math.min(1,(floor-1)/85);}

function drawBackground(){
  var t=depthT(),g=ctx.createLinearGradient(0,0,0,H);
  g.addColorStop(0,mix([52,62,74],[20,26,36],t));
  g.addColorStop(0.55,mix([38,46,58],[14,19,27],t));
  g.addColorStop(1,mix([24,30,40],[8,11,16],t));
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);

  /* far wall: big riveted panels, slow parallax */
  var rowH=150,par=scrollDist*0.38,base=Math.floor(par/rowH),off=par%rowH,j,s;
  for(j=-1;j<H/rowH+1;j++){
    var y=j*rowH-off,wr=base+j;
    ctx.fillStyle="rgba(255,255,255,.045)";ctx.fillRect(WALL,y,W-WALL*2,2);
    ctx.fillStyle="rgba(0,0,0,.5)";ctx.fillRect(WALL,y+2,W-WALL*2,3);
    for(s=0;s<2;s++){
      var hx=WALL+hash(wr*3+s*17)*(W-WALL*2);
      var hy=y+26+hash(wr*5+s*29)*(rowH-52);
      var rad=30+hash(wr*7+s)*58;
      var sg=ctx.createRadialGradient(hx,hy,2,hx,hy,rad);
      sg.addColorStop(0,"rgba(0,0,0,.22)");sg.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=sg;ctx.beginPath();ctx.arc(hx,hy,rad,0,Math.PI*2);ctx.fill();
    }
  }
  /* vertical girders */
  [W*0.335,W*0.665].forEach(function(gx){
    var gg=ctx.createLinearGradient(gx-7,0,gx+7,0);
    gg.addColorStop(0,"rgba(0,0,0,.42)");gg.addColorStop(0.5,"rgba(255,255,255,.05)");gg.addColorStop(1,"rgba(0,0,0,.42)");
    ctx.fillStyle=gg;ctx.fillRect(gx-7,0,14,H);
  });

  /* caged work lamps with light cones, alternating sides */
  var lampGap=400,lpar=scrollDist*0.62,lbase=Math.floor(lpar/lampGap),loff=lpar%lampGap;
  for(j=-1;j<H/lampGap+1;j++){
    var ly=j*lampGap-loff+150,lwr=lbase+j;
    var left=((lwr%2)+2)%2===0,lx=left?WALL+24:W-WALL-24;
    var flick=0.92+0.08*Math.sin(timeMs*0.02+lwr*7);
    var cone=ctx.createRadialGradient(lx,ly,4,lx,ly,150);
    cone.addColorStop(0,"rgba(255,166,66,"+(0.34*flick)+")");
    cone.addColorStop(0.5,"rgba(255,140,50,"+(0.12*flick)+")");
    cone.addColorStop(1,"rgba(255,140,50,0)");
    ctx.fillStyle=cone;ctx.beginPath();ctx.arc(lx,ly,150,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="rgba(8,10,13,.9)";ctx.lineWidth=2.4;
    ctx.beginPath();ctx.moveTo(left?WALL:W-WALL,ly-16);ctx.lineTo(lx,ly-7);ctx.stroke();
    ctx.fillStyle="#1c222a";rr(lx-8,ly-9,16,15,3);ctx.fill();
    ctx.fillStyle="#ffcf87";ctx.beginPath();ctx.arc(lx,ly-1,4.4,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="rgba(8,10,13,.85)";ctx.lineWidth=1.4;
    ctx.beginPath();ctx.arc(lx,ly-1,7,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(lx-7,ly-1);ctx.lineTo(lx+7,ly-1);
    ctx.moveTo(lx,ly-8);ctx.lineTo(lx,ly+6);ctx.stroke();
  }

  /* hanging cable, gentle sway */
  ctx.strokeStyle="rgba(10,13,17,.75)";ctx.lineWidth=3;
  ctx.beginPath();
  var sway=Math.sin(timeMs*0.0009)*7;
  ctx.moveTo(W-52,0);
  ctx.quadraticCurveTo(W-46+sway,H*0.3,W-58+sway*1.6,H*0.52);
  ctx.stroke();

  /* drifting dust */
  ctx.fillStyle="rgba(230,224,210,.20)";
  for(j=0;j<30;j++){
    var dx=(hash(j*13)*W+Math.sin(timeMs*0.0004+j)*7+W)%W;
    var dy=((hash(j*29)*H-scrollDist*0.5)%H+H)%H;
    ctx.fillRect(dx,dy,1.7,1.7);
  }

  /* side walls: riveted steel columns */
  [0,W-WALL].forEach(function(wx){
    var wg=ctx.createLinearGradient(wx,0,wx+WALL,0);
    wg.addColorStop(0,mix([26,32,40],[12,16,21],t));
    wg.addColorStop(0.75,mix([44,52,62],[20,26,34],t));
    wg.addColorStop(1,mix([18,23,30],[9,12,17],t));
    ctx.fillStyle=wg;ctx.fillRect(wx,0,WALL,H);
  });
  ctx.fillStyle="rgba(255,176,61,.5)";
  ctx.fillRect(WALL-1.6,0,1.6,H);ctx.fillRect(W-WALL,0,1.6,H);
  var woff=scrollDist%56;
  for(var ry=-56+woff;ry<H;ry+=56){
    ctx.fillStyle="rgba(0,0,0,.55)";
    ctx.fillRect(0,ry,WALL,2.4);ctx.fillRect(W-WALL,ry+28,WALL,2.4);
    ctx.fillStyle="rgba(200,210,220,.5)";
    ctx.beginPath();ctx.arc(WALL/2,ry+14,2.1,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(W-WALL/2,ry+42,2.1,0,Math.PI*2);ctx.fill();
  }
  /* bottom fog */
  var fog=ctx.createLinearGradient(0,H-130,0,H);
  fog.addColorStop(0,"rgba(6,8,11,0)");fog.addColorStop(1,"rgba(6,8,11,.72)");
  ctx.fillStyle=fog;ctx.fillRect(0,H-130,W,130);
}

function drawCeiling(){
  var danger=player&&state==="playing"&&player.y<170;
  var pulse=danger?0.55+0.45*Math.sin(timeMs*0.016):0.3+0.2*Math.sin(timeMs*0.004);
  if(danger){
    var rg=ctx.createLinearGradient(0,CEIL,0,CEIL+110);
    rg.addColorStop(0,"rgba(255,50,60,"+(0.26*pulse)+")");rg.addColorStop(1,"rgba(255,50,60,0)");
    ctx.fillStyle=rg;ctx.fillRect(WALL,CEIL,W-WALL*2,110);
  }
  var g=ctx.createLinearGradient(0,0,0,CEIL);
  g.addColorStop(0,"#3a434e");g.addColorStop(1,"#20262e");
  ctx.fillStyle=g;ctx.fillRect(0,0,W,CEIL-14);
  ctx.fillStyle="#10141a";ctx.fillRect(0,CEIL-16,W,3);
  /* hazard stripe */
  ctx.save();ctx.beginPath();ctx.rect(0,0,W,9);ctx.clip();
  for(var sx=-18;sx<W+18;sx+=36){
    ctx.fillStyle="#e85d1f";
    ctx.beginPath();ctx.moveTo(sx,9);ctx.lineTo(sx+15,0);ctx.lineTo(sx+30,0);ctx.lineTo(sx+15,9);ctx.closePath();ctx.fill();
    ctx.fillStyle="#12151a";
    ctx.beginPath();ctx.moveTo(sx+15,9);ctx.lineTo(sx+30,0);ctx.lineTo(sx+45,0);ctx.lineTo(sx+30,9);ctx.closePath();ctx.fill();
  }
  ctx.restore();
  /* spikes (one shared gradient, not one per spike per frame) */
  var sg=ctx.createLinearGradient(0,CEIL-14,0,CEIL+2);
  sg.addColorStop(0,"#98a4b0");sg.addColorStop(1,"#d7dee6");
  for(var x=WALL;x<W-WALL;x+=16){
    ctx.fillStyle=sg;
    ctx.beginPath();ctx.moveTo(x,CEIL-14);ctx.lineTo(x+8,CEIL+2);ctx.lineTo(x+8,CEIL-14);ctx.closePath();ctx.fill();
    ctx.fillStyle="#46505b";
    ctx.beginPath();ctx.moveTo(x+8,CEIL-14);ctx.lineTo(x+8,CEIL+2);ctx.lineTo(x+16,CEIL-14);ctx.closePath();ctx.fill();
  }
  /* warning lamp */
  var wg=ctx.createRadialGradient(W/2,17,1,W/2,17,34);
  wg.addColorStop(0,"rgba(255,60,60,"+(0.55*pulse)+")");wg.addColorStop(1,"rgba(255,60,60,0)");
  ctx.fillStyle=wg;ctx.beginPath();ctx.arc(W/2,17,34,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="rgba(255,80,80,"+pulse+")";
  ctx.beginPath();ctx.arc(W/2,17,4,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="rgba(0,0,0,.7)";ctx.lineWidth=1.6;
  ctx.beginPath();ctx.arc(W/2,17,6.4,Math.PI,0);ctx.stroke();
}

var PLAT={
  normal:{top:"#b4bec9",mid:"#66717d",bot:"#333c45"},
  beltL:{top:"#31363f",mid:"#22262d",bot:"#12151a"},
  beltR:{top:"#31363f",mid:"#22262d",bot:"#12151a"},
  spring:{top:"#ffc21f",mid:"#a87c10",bot:"#5e4508"},
  fragile:{top:"#c08a52",mid:"#8a5c33",bot:"#4a2f18"},
  spike:{top:"#4c2a30",mid:"#33202a",bot:"#1a1218"}
};
function drawPlatform(p){
  var s=PLAT[p.type],x=p.x,y=p.y;
  if(p.type==="fragile"&&p.triggered){
    var prog=Math.min(1,p.standTime/0.62);
    x+=Math.sin(timeMs*0.1)*2.2*prog;
  }
  var h=p.h-p.squash*4;y+=p.squash*4;
  /* shadow + support brackets */
  ctx.fillStyle="rgba(0,0,0,.45)";rr(x+4,y+h+3,p.w-6,8,4);ctx.fill();
  ctx.fillStyle="rgba(10,13,17,.8)";
  ctx.beginPath();ctx.moveTo(x+10,y+h);ctx.lineTo(x+22,y+h);ctx.lineTo(x+10,y+h+11);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(x+p.w-10,y+h);ctx.lineTo(x+p.w-22,y+h);ctx.lineTo(x+p.w-10,y+h+11);ctx.closePath();ctx.fill();
  /* body */
  var g=ctx.createLinearGradient(0,y,0,y+h);
  g.addColorStop(0,s.top);g.addColorStop(0.4,s.mid);g.addColorStop(1,s.bot);
  ctx.fillStyle=g;rr(x,y,p.w,h,3);ctx.fill();
  ctx.strokeStyle="rgba(0,0,0,.7)";ctx.lineWidth=1.5;rr(x+0.7,y+0.7,p.w-1.4,h-1.4,3);ctx.stroke();
  ctx.fillStyle="rgba(255,255,255,.55)";ctx.fillRect(x+3,y+1.2,p.w-6,1.8);

  if(p.type==="beltL"||p.type==="beltR"){
    var dirn=p.type==="beltL"?-1:1;
    var off=((timeMs*0.11*dirn)%24+24)%24;
    ctx.save();rr(x+4,y+2,p.w-8,8,2);ctx.clip();
    ctx.lineWidth=3.4;ctx.strokeStyle="#ffb03d";ctx.lineCap="round";ctx.lineJoin="round";
    for(var ax=x-24+off;ax<x+p.w;ax+=24){
      ctx.beginPath();
      if(dirn>0){ctx.moveTo(ax,y+2.6);ctx.lineTo(ax+9,y+6);ctx.lineTo(ax,y+9.4);}
      else{ctx.moveTo(ax+9,y+2.6);ctx.lineTo(ax,y+6);ctx.lineTo(ax+9,y+9.4);}
      ctx.stroke();
    }
    ctx.restore();
    [x+11,x+p.w-11].forEach(function(cx){
      ctx.fillStyle="#7c8794";ctx.beginPath();ctx.arc(cx,y+h-4.6,3.8,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="#14181d";ctx.lineWidth=1.6;
      ctx.beginPath();
      ctx.moveTo(cx+Math.cos(p.spin)*3.4,y+h-4.6+Math.sin(p.spin)*3.4);
      ctx.lineTo(cx-Math.cos(p.spin)*3.4,y+h-4.6-Math.sin(p.spin)*3.4);ctx.stroke();
    });
  }else if(p.type==="spring"){
    ctx.save();rr(x+1.5,y+1.5,p.w-3,7,2);ctx.clip();
    ctx.fillStyle="#17191d";
    for(var hx=x-14;hx<x+p.w+14;hx+=20){
      ctx.beginPath();ctx.moveTo(hx,y+8.5);ctx.lineTo(hx+8,y);ctx.lineTo(hx+16,y);ctx.lineTo(hx+8,y+8.5);ctx.closePath();ctx.fill();
    }
    ctx.restore();
    /* coils */
    ctx.strokeStyle="#c7d0da";ctx.lineWidth=3;ctx.lineJoin="round";ctx.lineCap="round";
    [0.24,0.5,0.76].forEach(function(fx){
      var cx=x+p.w*fx,top=y+h-1,bot=y+h+13-p.squash*6;
      ctx.beginPath();
      for(var ci=0;ci<=4;ci++){
        var cy=top+(bot-top)*ci/4,cxx=cx+(ci%2===0?-6:6)*(ci===0||ci===4?0.4:1);
        if(ci===0)ctx.moveTo(cxx,cy);else ctx.lineTo(cxx,cy);
      }
      ctx.stroke();
    });
    ctx.fillStyle="#39424c";rr(x+8,y+h+12-p.squash*6,p.w-16,4.5,2);ctx.fill();
  }else if(p.type==="fragile"){
    var prog2=p.triggered?Math.min(1,p.standTime/0.62):0;
    ctx.fillStyle="rgba(52,28,12,.55)";
    for(var rp=0;rp<5;rp++){
      var rpx=x+10+hash(p.seed+rp*7)*(p.w-20);
      ctx.beginPath();
      ctx.ellipse(rpx,y+5+hash(p.seed*2+rp)*8,6+hash(rp+p.seed)*8,3,0,0,Math.PI*2);ctx.fill();
    }
    ctx.strokeStyle="rgba(26,13,4,"+(0.75+prog2*0.25)+")";
    ctx.lineWidth=1.7+prog2*1.6;ctx.lineJoin="round";
    ctx.beginPath();
    var c1=x+p.w*0.28,c2=x+p.w*0.55,c3=x+p.w*0.8;
    ctx.moveTo(c1,y+1);ctx.lineTo(c1+6,y+8);ctx.lineTo(c1-3,y+h-1);
    ctx.moveTo(c2,y+1);ctx.lineTo(c2-7,y+9);ctx.lineTo(c2+4,y+h-1);
    ctx.moveTo(c3,y+2);ctx.lineTo(c3+5,y+9);ctx.lineTo(c3-2,y+h-2);
    if(prog2>0.35){ctx.moveTo(c1+6,y+8);ctx.lineTo(c2-7,y+9);ctx.lineTo(c3+5,y+9);}
    ctx.stroke();
    /* warning triangle */
    ctx.fillStyle="#ffd23d";
    ctx.beginPath();
    ctx.moveTo(x+p.w/2,y+3.4);ctx.lineTo(x+p.w/2+5.4,y+12.4);ctx.lineTo(x+p.w/2-5.4,y+12.4);
    ctx.closePath();ctx.fill();
    ctx.fillStyle="#241505";ctx.font="900 8.5px 'Noto Sans TC',sans-serif";ctx.textAlign="center";
    ctx.fillText("!",x+p.w/2,y+11.6);
  }else if(p.type==="spike"){
    /* red/black hazard band on the face */
    ctx.save();rr(x+1.5,y+6,p.w-3,h-8,2);ctx.clip();
    ctx.fillStyle="#17191d";ctx.fillRect(x,y+6,p.w,h-6);
    ctx.fillStyle="#c62f3d";
    for(var hzx=x-14;hzx<x+p.w+14;hzx+=22){
      ctx.beginPath();ctx.moveTo(hzx,y+h);ctx.lineTo(hzx+9,y+6);ctx.lineTo(hzx+18,y+6);ctx.lineTo(hzx+9,y+h);ctx.closePath();ctx.fill();
    }
    ctx.restore();
    /* steel spikes on top, same two-facet shading as the ceiling */
    for(var spx=x+3;spx+13<=x+p.w-1;spx+=13){
      var spg=ctx.createLinearGradient(spx,y-13,spx,y+2);
      spg.addColorStop(0,"#e6edf4");spg.addColorStop(1,"#8b97a4");
      ctx.fillStyle=spg;
      ctx.beginPath();ctx.moveTo(spx,y+2);ctx.lineTo(spx+6.5,y-13);ctx.lineTo(spx+6.5,y+2);ctx.closePath();ctx.fill();
      ctx.fillStyle="#454f5a";
      ctx.beginPath();ctx.moveTo(spx+6.5,y-13);ctx.lineTo(spx+13,y+2);ctx.lineTo(spx+6.5,y+2);ctx.closePath();ctx.fill();
      ctx.fillStyle="rgba(198,47,61,.85)";
      ctx.beginPath();ctx.moveTo(spx+5.2,y-9.5);ctx.lineTo(spx+6.5,y-13);ctx.lineTo(spx+7.8,y-9.5);ctx.closePath();ctx.fill();
    }
    /* pulsing red warning lamps at both ends */
    var lampPulse=0.55+0.45*Math.sin(timeMs*0.012+p.seed);
    [x+9,x+p.w-9].forEach(function(lx2){
      var lg=ctx.createRadialGradient(lx2,y+4.6,1,lx2,y+4.6,15);
      lg.addColorStop(0,"rgba(255,60,70,"+(0.5*lampPulse)+")");lg.addColorStop(1,"rgba(255,60,70,0)");
      ctx.fillStyle=lg;ctx.beginPath();ctx.arc(lx2,y+4.6,15,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="rgba(255,80,90,"+lampPulse+")";
      ctx.beginPath();ctx.arc(lx2,y+4.6,3.1,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle="rgba(0,0,0,.75)";ctx.lineWidth=1.2;
      ctx.beginPath();ctx.arc(lx2,y+4.6,3.1,0,Math.PI*2);ctx.stroke();
    });
  }else{
    /* rivets + safety-orange end caps */
    ctx.fillStyle="#e85d1f";
    ctx.fillRect(x+1,y+3,5,h-6);ctx.fillRect(x+p.w-6,y+3,5,h-6);
    ctx.fillStyle="rgba(16,20,25,.8)";
    [x+16,x+p.w/2,x+p.w-16].forEach(function(rvx){
      ctx.beginPath();ctx.arc(rvx,y+h-5,2.2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="rgba(255,255,255,.35)";
      ctx.beginPath();ctx.arc(rvx-0.7,y+h-5.7,0.8,0,Math.PI*2);ctx.fill();
      ctx.fillStyle="rgba(16,20,25,.8)";
    });
    ctx.strokeStyle="rgba(255,255,255,.22)";ctx.lineWidth=1.3;
    ctx.beginPath();
    var scx=x+18+(p.seed*7)%Math.max(12,p.w-56);
    ctx.moveTo(scx,y+4.4);ctx.lineTo(scx+20,y+4.4);ctx.stroke();
  }
}

function limb(x1,y1,x2,y2,x3,y3,width,color){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.stroke();
}
function drawRunner(){
  var pl=player,cx=pl.x+pl.w/2,feetY=pl.y+pl.h;
  /* landing shadow on the platform below — judges the drop */
  var shadowPlat=null;
  platforms.forEach(function(p){
    if(p.y>=feetY-2&&pl.x+pl.w>p.x&&pl.x<p.x+p.w){
      if(!shadowPlat||p.y<shadowPlat.y)shadowPlat=p;
    }
  });
  if(shadowPlat&&!pl.standing){
    var dist=shadowPlat.y-feetY;
    var a=clamp(0.5-dist/520,0.08,0.5),sw=clamp(30-dist*0.03,14,30);
    ctx.fillStyle=shadowPlat.type==="spike"
      ?"rgba(198,47,61,"+Math.min(0.75,a+0.22)+")":"rgba(0,0,0,"+a+")";
    ctx.beginPath();ctx.ellipse(cx,shadowPlat.y-(shadowPlat.type==="spike"?9:-3.5),sw/2,4,0,0,Math.PI*2);ctx.fill();
  }
  if(invuln>0&&state==="playing"&&pl.hurtFlash<=0&&Math.floor(timeMs/95)%2===0)ctx.globalAlpha=0.5;

  var airborne=!pl.standing,falling=airborne&&pl.vy>300,rising=airborne&&pl.vy<-80;
  var running=pl.standing&&Math.abs(pl.vx)>24;
  var speedRatio=clamp(Math.abs(pl.vx)/MOVE_MAX,0,1);
  var squash=pl.landTimer>0?1-0.16*(pl.landTimer/0.14):1;
  var bob=running?Math.abs(Math.sin(pl.runPhase))*2.4:(pl.standing?Math.sin(timeMs*0.004)*0.7:0);
  var lean=clamp(pl.vx/MOVE_MAX,-1,1)*(running?0.2:0.13)+(falling?pl.face*0.05:0);
  var hurt=pl.hurtFlash>0;
  var skin=hurt?"#c4745e":"#d29c72",skinD=hurt?"#a55a47":"#b07f56";

  ctx.save();
  ctx.translate(cx,feetY-bob);
  ctx.rotate(lean);ctx.scale(pl.face*1.22,squash*1.05);
  ctx.lineJoin="round";ctx.lineCap="round";

  /* ---- legs with knees ---- */
  var ph=pl.runPhase;
  var footF,footB,kneeF,kneeB;
  if(running){
    var amp=11+speedRatio*6;
    footF=[Math.sin(ph)*amp,-2-Math.max(0,Math.cos(ph))*6];
    footB=[Math.sin(ph+Math.PI)*amp,-2-Math.max(0,Math.cos(ph+Math.PI))*6];
    kneeF=[footF[0]*0.45+5,-15];kneeB=[footB[0]*0.45+4,-15];
  }else if(rising){
    footF=[7,-9];footB=[-7,-4];kneeF=[9,-17];kneeB=[-3,-16];
  }else if(falling){
    var trail=clamp(pl.vy/MAX_FALL,0,1);
    footF=[9,-3-trail*4];footB=[-10,-8-trail*7];kneeF=[8,-16];kneeB=[-6,-17];
  }else if(pl.landTimer>0){
    footF=[9,-2];footB=[-9,-2];kneeF=[10,-14];kneeB=[-10,-14];
  }else{
    footF=[8.5,-2];footB=[-8.5,-2];kneeF=[8,-15];kneeB=[-7,-15];
  }
  limb(-3.5,-27,kneeB[0],kneeB[1],footB[0],footB[1]-2,9.5,"#3d4a5a");
  limb(3.5,-27,kneeF[0],kneeF[1],footF[0],footF[1]-2,9.5,"#4d5d70");
  ctx.fillStyle="rgba(223,230,236,.55)";
  ctx.beginPath();ctx.arc(kneeB[0],kneeB[1],2.6,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(kneeF[0],kneeF[1],2.6,0,Math.PI*2);ctx.fill();
  /* boots */
  [footB,footF].forEach(function(f){
    ctx.fillStyle="#12151a";rr(f[0]-4.5,f[1]-5,14,5.6,1.8);ctx.fill();
    ctx.fillStyle="#e85d1f";ctx.fillRect(f[0]-4.5,f[1]-1.6,14,1.7);
  });

  /* ---- torso: hi-vis vest over dark work shirt ---- */
  ctx.beginPath();
  ctx.moveTo(-11.5,-47);ctx.lineTo(11.5,-47);ctx.lineTo(9.5,-26);ctx.lineTo(-9.5,-26);
  ctx.closePath();
  ctx.fillStyle=hurt?"#8a3a26":"#e85d1f";ctx.fill();
  ctx.strokeStyle="rgba(30,12,4,.65)";ctx.lineWidth=1.5;ctx.stroke();
  /* reflective stripes */
  ctx.fillStyle="#dfe6ec";
  ctx.fillRect(-10.6,-36.5,21.2,3.4);ctx.fillRect(-10,-29.5,20,3);
  ctx.fillStyle="rgba(255,210,61,.9)";
  ctx.fillRect(-10.6,-34.6,21.2,1.2);ctx.fillRect(-10,-27.9,20,1.1);
  /* shirt V + zipper */
  ctx.beginPath();ctx.moveTo(-5,-47);ctx.lineTo(5,-47);ctx.lineTo(0,-39);ctx.closePath();
  ctx.fillStyle="#252c35";ctx.fill();
  ctx.strokeStyle="rgba(40,16,5,.8)";ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(0,-39);ctx.lineTo(0,-26.5);ctx.stroke();
  /* belt */
  ctx.fillStyle="#15181d";ctx.fillRect(-9.8,-27.6,19.6,3.8);
  ctx.fillStyle="#aeb8c2";ctx.fillRect(-2.6,-27.2,5.2,3);

  /* ---- arms with elbows, gloved hands ---- */
  var handF,handB,elbF,elbB;
  if(running){
    var sw=Math.sin(ph)*9;
    handF=[-sw*0.8,-27-Math.abs(Math.cos(ph))*3];
    handB=[sw*0.8,-27-Math.abs(Math.sin(ph))*3];
    elbF=[handF[0]-5,-37];elbB=[handB[0]-5,-37];
  }else if(airborne){
    var wave=Math.sin(timeMs*0.014)*3;
    handF=[19,-50+wave];handB=[-19,-48-wave];
    elbF=[16,-38];elbB=[-16,-38];
  }else if(pl.landTimer>0){
    handF=[16,-33];handB=[-16,-33];elbF=[14,-41];elbB=[-14,-41];
  }else{
    handF=[13.5,-27];handB=[-13.5,-27];elbF=[12,-37];elbB=[-12,-37];
  }
  limb(-10,-45,elbB[0],elbB[1],handB[0],handB[1],7.5,"#35414f");
  limb(10,-45,elbF[0],elbF[1],handF[0],handF[1],7.5,"#435364");
  ctx.fillStyle="#8a6a42";
  ctx.beginPath();ctx.arc(handB[0],handB[1],3.6,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(handF[0],handF[1],3.6,0,Math.PI*2);ctx.fill();

  /* ---- head: adult, stubble, hard hat + lamp ---- */
  ctx.fillStyle=skinD;ctx.fillRect(-3.4,-51,6.8,5.5);
  ctx.beginPath();
  ctx.moveTo(-8,-62);ctx.lineTo(8,-62);ctx.lineTo(7.4,-52.5);
  ctx.lineTo(4,-48.4);ctx.lineTo(-4,-48.4);ctx.lineTo(-7.4,-52.5);
  ctx.closePath();
  ctx.fillStyle=skin;ctx.fill();
  ctx.strokeStyle="rgba(70,40,20,.5)";ctx.lineWidth=1.1;ctx.stroke();
  ctx.fillStyle=skinD;
  ctx.beginPath();ctx.arc(-8,-55,2,0,Math.PI*2);ctx.fill();
  /* stubble */
  ctx.beginPath();
  ctx.moveTo(-7,-53.4);ctx.lineTo(7,-53.4);ctx.lineTo(4,-48.4);ctx.lineTo(-4,-48.4);
  ctx.closePath();ctx.fillStyle="rgba(40,30,24,.42)";ctx.fill();
  /* face (looking toward facing dir) */
  ctx.strokeStyle="#1c1a18";ctx.lineWidth=2.4;
  ctx.beginPath();ctx.moveTo(-6.4,-57.6);ctx.lineTo(-1.2,-56.4);ctx.stroke();
  ctx.beginPath();ctx.moveTo(6.4,-57.6);ctx.lineTo(1.2,-56.4);ctx.stroke();
  ctx.fillStyle="#14151a";
  if(hurt||falling){
    ctx.strokeStyle="#14151a";ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-5.8,-54.8);ctx.lineTo(-1.8,-54.8);ctx.stroke();
    ctx.beginPath();ctx.moveTo(1.8,-54.8);ctx.lineTo(5.8,-54.8);ctx.stroke();
  }else{
    ctx.beginPath();ctx.arc(-2.6,-54.9,1.45,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(4.6,-54.9,1.45,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle="rgba(96,56,32,.8)";ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(2.2,-54.2);ctx.lineTo(1.2,-51.6);ctx.stroke();
  ctx.strokeStyle="#6e3a2c";ctx.lineWidth=2;
  ctx.beginPath();
  if(hurt){ctx.moveTo(-3.4,-50.2);ctx.lineTo(-1.2,-51.1);ctx.lineTo(1.2,-50.2);ctx.lineTo(3.4,-51.1);}
  else{ctx.moveTo(-2.6,-50.4);ctx.lineTo(3.4,-50.4);}
  ctx.stroke();
  /* hard hat */
  ctx.beginPath();
  ctx.moveTo(-9.4,-59.5);
  ctx.quadraticCurveTo(-9.2,-68.5,0,-68.8);
  ctx.quadraticCurveTo(9.2,-68.5,9.4,-59.5);
  ctx.closePath();
  var hg=ctx.createLinearGradient(-9,-69,9,-59);
  hg.addColorStop(0,hurt?"#a8432a":"#ff8a3d");hg.addColorStop(1,hurt?"#7c2f1c":"#d94f16");
  ctx.fillStyle=hg;ctx.fill();
  ctx.strokeStyle="rgba(60,22,4,.7)";ctx.lineWidth=1.4;ctx.stroke();
  ctx.fillStyle="rgba(255,255,255,.35)";
  ctx.beginPath();ctx.ellipse(-3.6,-65.6,4.6,2,-0.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=hurt?"#8a3a26":"#c2431f";
  rr(-11,-60.6,22,3.2,1.6);ctx.fill();
  ctx.strokeStyle="rgba(60,22,4,.6)";ctx.lineWidth=1;rr(-11,-60.6,22,3.2,1.6);ctx.stroke();
  /* headlamp */
  var lampGlow=ctx.createRadialGradient(6.5,-63,1,6.5,-63,26);
  lampGlow.addColorStop(0,"rgba(255,220,150,.5)");lampGlow.addColorStop(1,"rgba(255,220,150,0)");
  ctx.fillStyle=lampGlow;ctx.beginPath();ctx.arc(6.5,-63,26,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#22262d";rr(3.6,-66.4,6.4,6,1.6);ctx.fill();
  ctx.fillStyle="#ffe9b0";ctx.beginPath();ctx.arc(7.4,-63.4,2.1,0,Math.PI*2);ctx.fill();

  ctx.restore();
  ctx.globalAlpha=1;
}

var vigCache=null;
function draw(){
  ctx.setTransform(DPR*SCALE,0,0,DPR*SCALE,0,0);
  if(shake>0)ctx.translate(rand(-shake,shake),rand(-shake,shake));
  drawBackground();
  platforms.forEach(drawPlatform);
  debris.forEach(function(q){
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(q.rot);
    ctx.fillStyle="#8a5c33";rr(-q.w/2,-q.h/2,q.w,q.h,2);ctx.fill();
    ctx.fillStyle="#c08a52";ctx.fillRect(-q.w/2,-q.h/2,q.w,3);
    ctx.restore();
  });
  drawRunner();
  drawCeiling();
  /* vignette + low-HP pulse (gradients cached per stage size;
     the low-HP one uses globalAlpha for the pulse instead of
     rebuilding the gradient every frame) */
  if(!vigCache||vigCache.w!==W||vigCache.h!==H){
    var vg2=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.44,W/2,H/2,Math.max(W,H)*0.8);
    vg2.addColorStop(0,"rgba(0,0,0,0)");vg2.addColorStop(1,"rgba(0,0,0,.42)");
    var rg2=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.42,W/2,H/2,Math.max(W,H)*0.78);
    rg2.addColorStop(0,"rgba(200,25,40,0)");rg2.addColorStop(1,"rgba(200,25,40,1)");
    vigCache={w:W,h:H,vg:vg2,rg:rg2};
  }
  ctx.fillStyle=vigCache.vg;ctx.fillRect(0,0,W,H);
  if(state==="playing"&&hp<=4&&hp>0){
    ctx.globalAlpha=0.1+0.09*Math.sin(timeMs*0.009);
    ctx.fillStyle=vigCache.rg;ctx.fillRect(0,0,W,H);
    ctx.globalAlpha=1;
  }
  particles.forEach(function(p){
    ctx.globalAlpha=Math.max(0,1-p.life/p.max);
    ctx.fillStyle=p.color;
    ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();
  });
  ctx.globalAlpha=1;
  ctx.textAlign="center";
  floaters.forEach(function(f){
    ctx.globalAlpha=Math.max(0,1-f.life/0.95);
    ctx.font="700 "+f.size+"px 'Barlow Condensed','Noto Sans TC',sans-serif";
    ctx.lineWidth=4.5;ctx.strokeStyle="rgba(5,6,8,.92)";
    ctx.strokeText(f.text,f.x,f.y);
    ctx.fillStyle=f.color;ctx.fillText(f.text,f.x,f.y);
  });
  ctx.globalAlpha=1;
}
