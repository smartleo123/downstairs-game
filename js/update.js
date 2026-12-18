/* 小朋友下樓梯 — update.js（由 tools/split-single-file.py 從單檔拆出） */
/* ================= Update ================= */
function landOn(q){
  var pl=player,fallVy=pl.vy;
  pl.y=q.y-pl.h;pl.landTimer=0.14;q.squash=1;
  dust(pl.x+pl.w/2,q.y+2,fallVy>650?12:7,fallVy>650?150:95);
  sfx.land(fallVy>650);
  if(fallVy>760)buzz(22);
  if(q.type==="spring"){
    pl.vy=SPRING_VY;pl.standing=null;pl.airTime=0;pl.coyote=0;
    floater(pl.x+pl.w/2,pl.y-12,"彈射","#ffb03d",16);
    sfx.spring();
  }else if(q.type==="spike"){
    /* hard-mode trap: -5 like the ceiling spikes; the bounce +
       hurt()'s 1.25s invulnerability prevent repeat damage */
    pl.vy=-560;pl.standing=null;pl.airTime=0;pl.coyote=0;
    sfx.spike();
    if(!hurt(5,pl.x+pl.w/2,pl.y-14,"尖刺 -5")){
      floater(pl.x+pl.w/2,pl.y-14,"尖刺","#ff5560",17);
    }
  }else{
    pl.standing=q;pl.vy=0;pl.airTime=0;
    if(q.type==="fragile"&&!q.triggered){q.triggered=true;q.standTime=0;sfx.crack();}
  }
  if(state!=="playing")return;   /* spike plate just killed the player */
  if(!q.visited){
    q.visited=true;landings++;floor++;
    /* Original NS-SHAFT healing: first landing on a new platform
       restores +1 HP (spring plates included, first touch only —
       re-landing on a visited platform heals nothing). Spike
       plates never heal. Capped at MAX_HP. */
    if(q.type!=="spike"&&hp<MAX_HP){
      hp++;sfx.heal();
      floater(pl.x+pl.w/2,pl.y-16,"+1","#7ed957",19);
    }
    if(floor%10===0){showToast("地下 "+floor+" 樓・捲速提升");sfx.mile();bgm.boost=0.18;}
  }
  updateHUD();
}
function breakPlatform(q){
  q.broken=true;sfx.breakP();buzz(30);
  for(var j=0;j<7;j++)debris.push({
    x:q.x+q.w*(j+0.5)/7,y:q.y+8,w:q.w/7-3,h:9,
    vx:rand(-40,40),vy:rand(10,90),rot:rand(-0.4,0.4),vr:rand(-4,4),life:0});
  platforms.splice(platforms.indexOf(q),1);
}
function update(dt){
  elapsed+=dt;runTime+=dt;
  startRamp=Math.min(1,startRamp+dt/1.1);
  var scroll=scrollSpeed()*dt;
  scrollDist+=scroll;
  var pl=player;
  invuln=Math.max(0,invuln-dt);
  pl.hurtFlash=Math.max(0,pl.hurtFlash-dt);
  pl.landTimer=Math.max(0,pl.landTimer-dt);
  pl.coyote=Math.max(0,pl.coyote-dt);
  shake=Math.max(0,shake-dt*30);

  /* platforms rise; keep the shaft stocked below */
  var j,p;
  for(j=platforms.length-1;j>=0;j--){
    p=platforms[j];p.y-=scroll;
    if(p.squash>0)p.squash=Math.max(0,p.squash-dt*6);
    if(p.type==="beltL"||p.type==="beltR")p.spin+=dt*7*(p.type==="beltL"?-1:1);
    /* Once stepped on, a fragile plate collapses on schedule even
       if the player steps off. The old code only counted while
       standing, so re-landing on a half-timed plate broke it
       instantly with no warning shake. */
    if(p.type==="fragile"&&p.triggered&&!p.broken){
      p.standTime+=dt;
      if(p.standTime>=0.62){
        if(pl.standing===p){pl.standing=null;pl.vy=40;pl.airTime=0;}
        breakPlatform(p);continue;
      }
    }
    if(p.y+p.h<CEIL-26)platforms.splice(j,1);
  }
  var d=diff();
  while(platforms.length&&platforms[platforms.length-1].y<H+90){
    var last=platforms[platforms.length-1];
    platforms.push(makePlatform(last.y+rand(d.gap[0],d.gap[1])));
  }

  /* horizontal: velocity-target control, same in air and on ground */
  var dir=inputDir(),target=dir*MOVE_MAX;
  var rate;
  if(dir!==0){
    rate=pl.standing?ACCEL_G:ACCEL_A;
    if(pl.vx!==0&&Math.sign(pl.vx)!==dir)rate*=1.9;   // instant-feeling turn
    pl.face=dir;
  }else rate=DECEL;
  if(pl.vx<target)pl.vx=Math.min(target,pl.vx+rate*dt);
  else if(pl.vx>target)pl.vx=Math.max(target,pl.vx-rate*dt);
  pl.x+=pl.vx*dt;
  if(pl.standing&&(pl.standing.type==="beltL"||pl.standing.type==="beltR")){
    pl.x+=(pl.standing.type==="beltL"?-BELT_SPEED:BELT_SPEED)*dt;
  }
  pl.x=clamp(pl.x,WALL+1,W-WALL-1-pl.w);
  if(pl.standing&&Math.abs(pl.vx)>15)pl.runPhase+=dt*Math.abs(pl.vx)/17;
  syncCues();

  /* vertical */
  var prevFeet=pl.y+pl.h;
  if(pl.standing){
    var sp=pl.standing;
    var overlap=pl.x+pl.w-4>sp.x&&pl.x+4<sp.x+sp.w;
    if(!overlap||sp.broken){
      pl.standing=null;pl.vy=0;pl.airTime=0;pl.coyote=0.09;
    }else{
      pl.y=sp.y-pl.h;pl.vy=0;
    }
  }
  if(!pl.standing){
    pl.airTime+=dt;
    pl.vy=Math.min(MAX_FALL,pl.vy+GRAVITY*dt);
    pl.y+=pl.vy*dt;
    var feet=pl.y+pl.h;
    if(pl.vy>=0){
      var bestPlat=null;
      for(j=0;j<platforms.length;j++){
        p=platforms[j];
        if(p.broken)continue;
        var tol=pl.coyote>0?16:4;   // forgiving edge / coyote landing window
        if(prevFeet<=p.y+tol&&feet>=p.y&&pl.x+pl.w-4>p.x&&pl.x+4<p.x+p.w){
          if(!bestPlat||p.y<bestPlat.y)bestPlat=p;
        }
      }
      if(bestPlat)landOn(bestPlat);
    }
  }

  /* ceiling spikes: -5, knocked back down (original) */
  if(pl.y+3<=CEIL&&state==="playing"){
    hurt(5,pl.x+pl.w/2,CEIL+30,"尖刺 -5");
    pl.y=CEIL+4;pl.standing=null;pl.vy=Math.max(pl.vy,320);
  }
  if(pl.y>H+24)gameOver("fall");
  updateFx(dt);
}
function updateFx(dt){
  var j;
  for(j=particles.length-1;j>=0;j--){
    var p=particles[j];p.life+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=380*dt;
    if(p.life>=p.max)particles.splice(j,1);
  }
  for(j=debris.length-1;j>=0;j--){
    var q=debris[j];q.life+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=1500*dt;q.rot+=q.vr*dt;
    if(q.y>H+40)debris.splice(j,1);
  }
  for(j=floaters.length-1;j>=0;j--){
    var f=floaters[j];f.life+=dt;f.y-=46*dt;
    if(f.life>0.95)floaters.splice(j,1);
  }
}
