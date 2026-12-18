/* 小朋友下樓梯 — world.js（由 tools/split-single-file.py 從單檔拆出） */
/* ================= World setup ================= */
function resize(){
  var r=stage.getBoundingClientRect();
  if(r.width<10||r.height<10)return;
  var oldH=H;
  SCALE=r.width/VW;W=VW;H=r.height/SCALE;
  DPR=Math.min(2.5,window.devicePixelRatio||1);
  canvas.width=Math.round(r.width*DPR);canvas.height=Math.round(r.height*DPR);
  if(player){
    player.x=clamp(player.x,WALL,W-WALL-player.w);
    /* Anchor the world to the bottom edge so a height change
       (rotate, browser chrome showing/hiding, split screen)
       doesn't drop the player past the fall line or teleport
       platforms. Never shove the player into the ceiling. */
    var dy=H-oldH;
    if(Math.abs(dy)>0.5){
      if(dy<0)dy=Math.max(dy,(CEIL+8)-player.y);
      player.y+=dy;
      if(platforms)platforms.forEach(function(p){p.y+=dy;});
    }
  }
}
function pickType(){
  if(floor<5)return "normal";
  var d=diff(),t=Math.min(1,(floor-5)/65);
  var fragile=floor>=8?(0.07+t*0.10)*d.special:0;
  var belt=(0.13+t*0.06)*d.special;
  var spring=0.09*d.special;
  /* spike plates: hard mode only, from B6, 6% rising to 12% with depth */
  var spike=(diffKey==="hard"&&floor>=6)
    ?0.06+0.06*Math.min(1,(floor-6)/70):0;
  var r=Math.random(),type;
  if(r<fragile)type="fragile";
  else if(r<fragile+belt)type=Math.random()<0.5?"beltL":"beltR";
  else if(r<fragile+belt+spring)type="spring";
  else if(r<fragile+belt+spring+spike)type="spike";
  else type="normal";
  /* never stack traps into an unsolvable sequence: no spike after a
     spike / fragile / spring, and no fragile / spring right after a spike,
     so there is always a safe platform to route through */
  if(type==="fragile"&&(lastType==="fragile"||lastType==="spring"||lastType==="spike"))type="normal";
  if(type==="spring"&&(lastType==="spring"||lastType==="spike"))type="normal";
  if(type==="spike"&&(lastType==="spike"||lastType==="fragile"||lastType==="spring"))type="normal";
  return type;
}
function makePlatform(y,forceType,forceW,forceX){
  var d=diff(),t=Math.min(1,(floor-1)/70);
  var type=forceType||pickType();
  var w=forceW||rand(d.w[0]-t*26,d.w[1]-t*26);
  if(type==="spring")w=Math.min(w,rand(88,108));
  if(type==="fragile")w=Math.max(w,104);
  if(type==="spike"&&!forceW)w=clamp(w,92,120);   // narrow enough to fall past
  var x;
  if(forceX!=null)x=forceX;
  else{
    x=rand(WALL+6,W-WALL-6-w);
    if(platforms.length){
      var prev=platforms[platforms.length-1];
      var pc=prev.x+prev.w/2,cc=x+w/2;
      /* tighter reach around a spike plate so skipping it stays possible */
      var maxDelta=(type==="spike"||prev.type==="spike")?150:196;
      if(Math.abs(cc-pc)>maxDelta){
        cc=pc+Math.sign(cc-pc)*maxDelta;
        x=clamp(cc-w/2,WALL+6,W-WALL-6-w);
      }
    }
  }
  lastType=type;
  return{id:++platSeq,x:x,y:y,w:w,h:17,type:type,standTime:0,triggered:false,
         broken:false,visited:false,squash:0,seed:Math.random()*100,spin:rand(0,6)};
}
function reset(){
  floor=1;hp=MAX_HP;invuln=0;shake=0;scrollDist=0;elapsed=0;runTime=0;
  landings=0;platSeq=0;lastType="normal";startRamp=0;bgm.boost=0;
  platforms=[];particles=[];debris=[];floaters=[];
  player={x:W/2-14,y:150,w:28,h:67,vx:0,vy:0,face:1,standing:null,
          airTime:0,runPhase:0,hurtFlash:0,landTimer:0,coyote:0,deadSpin:0};
  var start=makePlatform(226,"normal",168,W/2-84);
  start.visited=true;platforms.push(start);
  player.y=start.y-player.h;player.standing=start;
  var y=226,d=diff();
  while(y<H+140){y+=rand(d.gap[0],d.gap[1]);platforms.push(makePlatform(y));}
  updateHUD(true);
}

/* ================= HUD / feedback ================= */
var shownFloor=-1,shownHp=-1,shownSpeed=-1;
function updateHUD(force){
  if(force||floor!==shownFloor){
    shownFloor=floor;floorVal.textContent=floor;
    if(floor>best){best=floor;bestVal.textContent=best;
      var mb=document.getElementById("menuBestVal");if(mb)mb.textContent=best;}
  }
  var sl=speedLevel();
  if(force||sl!==shownSpeed){shownSpeed=sl;speedVal.textContent=sl;}
  if(force||hp!==shownHp){
    shownHp=hp;hpVal.textContent=hp;
    hpCells.forEach(function(cell,idx){
      cell.className=idx<hp?("on"+(hp<=4?" low":"")):"";
    });
  }
}
function showToast(msg){
  toast.textContent=msg;toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer=setTimeout(function(){toast.classList.remove("show");},1600);
}
function floater(x,y,text,color,size){
  floaters.push({x:x,y:y,text:text,color:color,size:size||16,life:0});
}
function dust(x,y,n,spread,color){
  for(var j=0;j<n;j++)particles.push({
    x:x+rand(-14,14),y:y,vx:rand(-spread,spread),vy:rand(-70,-8),
    life:0,max:rand(0.3,0.65),r:rand(1.6,3.8),color:color||"rgba(205,200,188,.75)"});
}

/* ================= Damage / healing (original NS-SHAFT) ================= */
function hurt(amount,x,y,label){
  if(invuln>0||state!=="playing")return false;
  hp=Math.max(0,hp-amount);
  invuln=1.25;player.hurtFlash=0.4;shake=9;bgm.boost=Math.max(bgm.boost,0.14);
  floater(x,y,label,"#ff5560",22);
  dust(x,y+10,12,150,"rgba(198,47,61,.85)");
  sfx.hurt();updateHUD();
  if(hp<=0)gameOver("hp");
  return true;
}

/* ================= Flow ================= */
function startGame(){
  recoverAudio(true);clearInput();prevBest=best;runSeq++;
  reset();state="playing";
  startOverlay.hidden=true;pauseOverlay.hidden=true;overOverlay.hidden=true;
  sfx.start();bgmStart();
}
function toMenu(){
  clearInput();runSeq++;
  reset();state="ready";
  startOverlay.hidden=false;pauseOverlay.hidden=true;overOverlay.hidden=true;
  bgmStart();
}
function pauseGame(){
  if(state==="playing"){state="paused";clearInput();pauseOverlay.hidden=false;bgmDuck(0.45);}
}
function resumeGame(){
  if(state==="paused"){state="playing";pauseOverlay.hidden=true;recoverAudio(true);bgmStart();}
}
function gameOver(reason){
  if(state==="over")return;
  state="over";clearInput();sfx.over();bgmEnding();shake=Math.max(shake,7);
  records.push(floor);records.sort(function(a,b){return b-a;});records=records.slice(0,5);
  document.getElementById("overTitle").textContent=reason==="fall"?"墜入深處":"被尖刺擊倒";
  document.getElementById("overFloor").textContent=floor;
  var mins=Math.floor(runTime/60),secs=Math.floor(runTime%60);
  document.getElementById("overMsg").innerHTML=
    "存活 <b>"+mins+":"+("0"+secs).slice(-2)+"</b>・踩穩 <b>"+landings+"</b> 層・"+
    diff().label+"模式"+(floor>prevBest&&floor>1?"<br><b style='color:#ffb03d'>新紀錄！</b>":"");
  var html="<div style='border:0;color:#9aa3ad;font-size:11px;letter-spacing:.3em'>本次最佳五名</div>";
  var recIdx=records.indexOf(floor);
  records.forEach(function(r,idx){
    html+="<div"+(idx===recIdx?" class='me'":"")+"><span>第 "+(idx+1)+" 名</span><span>B"+r+" F</span></div>";
  });
  document.getElementById("records").innerHTML=html;
  var overSeq=runSeq;
  setTimeout(function(){if(state==="over"&&overSeq===runSeq)overOverlay.hidden=false;},520);
}
