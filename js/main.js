/* 小朋友下樓梯 — main.js（由 tools/split-single-file.py 從單檔拆出） */
/* ================= Main loop (fixed-step physics) ================= */
var lastTs=0,acc=0,STEP=1/120;
function frame(ts){
  requestAnimationFrame(frame);
  if(!lastTs)lastTs=ts;
  var dt=Math.min(0.05,(ts-lastTs)/1000);
  lastTs=ts;timeMs=ts;
  if(state==="playing"){
    acc+=dt;
    var guard=0;
    while(acc>=STEP&&guard<8&&state==="playing"){update(STEP);acc-=STEP;guard++;}
    if(guard>=8)acc=0;
  }else if(state==="ready"){
    /* idle drift behind the menu card */
    scrollDist+=16*dt;
    platforms.forEach(function(p){p.y-=16*dt;});
    var last=platforms[platforms.length-1],d=diff();
    if(last&&last.y<H-30)platforms.push(makePlatform(H+40));
    platforms=platforms.filter(function(p){return p.y+p.h>CEIL-20;});
    if(player.standing)player.y=player.standing.y-player.h;
    if(player.y<CEIL+70||player.y>H-40)reset();
    updateFx(dt);
  }else if(state==="over"){
    if(player.y<H+80){player.vy=Math.min(MAX_FALL,player.vy+GRAVITY*dt);player.y+=player.vy*dt;}
    updateFx(dt);
  }
  draw();
}

window.addEventListener("resize",resize);
resize();reset();
requestAnimationFrame(frame);

/* debug hooks for automated checks */
window.__NS={
  state:function(){return{state:state,floor:floor,hp:hp,best:best,diff:diffKey,invuln:invuln,
    x:player.x,y:player.y,vx:player.vx,vy:player.vy,
    standing:!!player.standing,platforms:platforms.length,
    soundOn:soundOn,bgmOn:bgmOn,vibrationOn:vibrationOn,pointers:pointers.size,keys:keyStack.length,
    ctxState:AC?AC.state:null,records:records.slice(),
    plats:platforms.map(function(p){return{x:p.x,y:p.y,w:p.w,type:p.type,visited:p.visited};}),
    types:platforms.map(function(p){return p.type;})};},
  start:startGame,
  setDiff:function(k){if(DIFFS[k]){setDiffUI(k);reset();}},
  sampleTypes:function(k,n,f){
    var keepDiff=diffKey,keepFloor=floor,keepLast=lastType;
    diffKey=k;floor=f;lastType="normal";
    var counts={},seq=[],j;
    for(j=0;j<n;j++){
      var t=pickType();lastType=t;
      counts[t]=(counts[t]||0)+1;seq.push(t);
    }
    var badPairs=0;
    for(j=1;j<seq.length;j++){
      if(seq[j]==="spike"&&(seq[j-1]==="spike"||seq[j-1]==="fragile"||seq[j-1]==="spring"))badPairs++;
      if((seq[j]==="fragile"||seq[j]==="spring")&&seq[j-1]==="spike")badPairs++;
    }
    diffKey=keepDiff;floor=keepFloor;lastType=keepLast;
    return{counts:counts,badPairs:badPairs};
  },
  spawnSpike:function(){
    var cx=player.x+player.w/2;
    var p=makePlatform(player.y+player.h+150,"spike",124,cx-62);
    var safe=makePlatform(p.y+125,"normal",156,cx-78);
    platforms=[p,safe];
    player.y=p.y-player.h-85;player.vy=0;player.vx=0;player.standing=null;
    return{x:p.x,y:p.y,w:p.w};
  },
  hurtCeiling:function(){player.y=CEIL-8;player.standing=null;player.vy=0;},
  bgm:function(){return{on:bgmOn,started:bgm.started,step:bgm.step,
    intensity:bgm.intensity,targetIntensity:bgmTargetIntensity(),
    tempo:bgm.tempo,targetTempo:bgmTargetTempo(),
    ctxState:AC?AC.state:null,gain:bgm.gain?bgm.gain.gain.value:null};},
  setBgm:setBgm,setSfx:setSfx,setVibration:setVibration,buzz:buzz,
  setFloorHp:function(f,h){floor=f;hp=h;updateHUD(true);},
  diffs:function(){return JSON.parse(JSON.stringify(DIFFS));},
  landTest:function(type){var q=makePlatform(player.y+player.h+120,type,150,player.x-60);platforms=[q];player.y=q.y-player.h-70;player.vy=260;player.vx=0;player.standing=null;return{type:type};}
};
