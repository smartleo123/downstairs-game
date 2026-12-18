/* 小朋友下樓梯 — input.js（由 tools/split-single-file.py 從單檔拆出） */
/* ================= Input: multi-touch, last-press wins ================= */
var pointers=new Map(),seq=0,keyStack=[];
/* Drop every held touch/key. Without this, pausing (or dying)
   while holding the screen left a stale pointer in the map and
   the character kept running on resume with no finger down. */
function clearInput(){pointers.clear();keyStack=[];syncCues();}
function inputDir(){
  var bestSeq=-1,dir=0;
  pointers.forEach(function(p){if(p.seq>bestSeq){bestSeq=p.seq;dir=p.side;}});
  if(dir!==0)return dir;
  return keyStack.length?keyStack[keyStack.length-1]:0;
}
function syncCues(){
  var d=state==="playing"?inputDir():0;
  cueL.classList.toggle("on",d<0);cueR.classList.toggle("on",d>0);
}
function sideOf(e){
  var r=stage.getBoundingClientRect();
  return (e.clientX-r.left)<r.width/2?-1:1;
}
stage.addEventListener("pointerdown",function(e){
  if(state!=="playing"||e.target.closest(".overlay"))return;
  e.preventDefault();
  try{stage.setPointerCapture(e.pointerId);}catch(err){}
  pointers.set(e.pointerId,{side:sideOf(e),seq:++seq});
  syncCues();
});
stage.addEventListener("pointermove",function(e){
  var p=pointers.get(e.pointerId);if(!p)return;
  var s=sideOf(e);
  if(s!==p.side){p.side=s;p.seq=++seq;}   // sliding across the midline flips direction
  syncCues();
});
function endPointer(e){pointers.delete(e.pointerId);syncCues();}
stage.addEventListener("pointerup",endPointer);
stage.addEventListener("pointercancel",endPointer);
stage.addEventListener("contextmenu",function(e){e.preventDefault();});
document.addEventListener("gesturestart",function(e){e.preventDefault();});

function keyDir(k){
  if(k==="ArrowLeft"||k==="a"||k==="A")return -1;
  if(k==="ArrowRight"||k==="d"||k==="D")return 1;
  return 0;
}
window.addEventListener("keydown",function(e){
  var d=keyDir(e.key);
  if(d!==0){
    e.preventDefault();
    if(keyStack.indexOf(d)<0)keyStack.push(d);
    syncCues();return;
  }
  if(e.key===" "||e.key==="Enter"){
    e.preventDefault();
    if(state==="ready"||state==="over")startGame();
    else if(state==="paused")resumeGame();
  }else if(e.key==="p"||e.key==="P"||e.key==="Escape"){
    if(state==="playing")pauseGame();else if(state==="paused")resumeGame();
  }
});
window.addEventListener("keyup",function(e){
  /* Space activates a focused button on keyUP. Without this,
     clicking a difficulty/toggle button then pressing Space to
     start also re-clicked that button mid-game (resetting the
     run). Buttons also blur themselves after click, below. */
  if(e.key===" ")e.preventDefault();
  var d=keyDir(e.key);
  if(d!==0){keyStack=keyStack.filter(function(v){return v!==d;});syncCues();}
});
document.addEventListener("click",function(e){
  var b=e.target.closest?e.target.closest("button"):null;
  if(b)b.blur();
});
document.addEventListener("visibilitychange",function(){
  if(document.hidden){
    clearInput();pauseGame();bgmDuck(0.0001);
  }else{
    unlockAudio();
    if(bgmOn&&bgm.started)bgmDuck(state==="paused"?0.45:0.9);
  }
});
window.addEventListener("blur",function(){clearInput();pauseGame();});
window.addEventListener("pagehide",function(){clearInput();pauseGame();});
window.addEventListener("pageshow",function(){unlockAudio();});

function setDiffUI(k){
  diffKey=k;
  document.querySelectorAll("#diffBox button[data-diff]").forEach(function(b){
    b.classList.toggle("sel",b.getAttribute("data-diff")===k);
  });
  diffVal.textContent=diff().label;
  /* spike-plate legend row only exists in hard mode */
  document.getElementById("legendSpike").hidden=(k!=="hard");
}
document.getElementById("diffBox").addEventListener("click",function(e){
  var btn=e.target.closest("button[data-diff]");if(!btn||state!=="ready")return;
  setDiffUI(btn.getAttribute("data-diff"));
  reset();tone(440,560,0.07,"sine",0.04);
});
document.getElementById("startBtn").addEventListener("click",startGame);
document.getElementById("resumeBtn").addEventListener("click",resumeGame);
document.getElementById("restartBtn1").addEventListener("click",startGame);
document.getElementById("restartBtn2").addEventListener("click",startGame);
document.getElementById("menuBtn1").addEventListener("click",toMenu);
document.getElementById("menuBtn2").addEventListener("click",toMenu);
document.getElementById("pauseBtn").addEventListener("click",function(){
  if(state==="playing")pauseGame();else if(state==="paused")resumeGame();
});
var soundBtn=document.getElementById("soundBtn");
var bgmToggles=[document.getElementById("bgmToggle"),document.getElementById("bgmTogglePause")];
var sfxToggle=document.getElementById("sfxToggle");
function syncToggles(){
  bgmToggles.forEach(function(b){b.setAttribute("aria-checked",bgmOn?"true":"false");});
  sfxToggle.setAttribute("aria-checked",soundOn?"true":"false");
  soundBtn.textContent=soundOn?"♪":"✕";
  soundBtn.classList.toggle("off",!soundOn);
  soundBtn.setAttribute("aria-pressed",soundOn?"true":"false");
}
function setBgm(on){
  bgmOn=on;syncToggles();
  if(on){unlockAudio(true);if(state!=="over")bgmStart();}
  else bgmStop(0.03);
}
function setSfx(on){
  soundOn=on;syncToggles();
  if(on){unlockAudio(true);tone(523,659,0.09,"sine",0.05);}
}
bgmToggles.forEach(function(b){
  b.addEventListener("click",function(){setBgm(!bgmOn);});
});
sfxToggle.addEventListener("click",function(){setSfx(!soundOn);});
soundBtn.addEventListener("click",function(){setSfx(!soundOn);});
syncToggles();
setDiffUI(diffKey);
/* iOS Safari: AudioContext may only start/resume after a user
   gesture, and the system can interrupt it at any time (call,
   Siri, lock screen, switching apps). So EVERY gesture re-checks
   and resumes the context — the old code only did this before
   BGM had started, leaving the game permanently silent after an
   interruption. touchend covers older iOS resume quirks. */
function gestureUnlock(){
  unlockAudio(true);
  if(bgmOn&&!bgm.started&&state!=="over")bgmStart();
}
window.addEventListener("pointerdown",gestureUnlock);
window.addEventListener("keydown",gestureUnlock);
window.addEventListener("touchend",gestureUnlock,{passive:true});
