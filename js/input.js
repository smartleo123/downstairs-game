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
/* Backgrounding (app switch / tab switch / lock / bfcache):
   flag recovery, pause, duck. Foregrounding attempts recovery
   immediately, but iOS often refuses resume() outside a user
   gesture — the flag stays set and the first tap completes it
   (see gestureUnlock). Events differ across Safari and embedded
   WebViews, so listen to all of them; recoverAudio is a no-op
   when everything is already healthy. */
document.addEventListener("visibilitychange",function(){
  if(document.hidden){
    audioRecoveryNeeded=true;clearInput();pauseGame();bgmDuck(0.0001);
  }else{
    recoverAudio(false);
  }
});
window.addEventListener("blur",function(){
  audioRecoveryNeeded=true;clearInput();pauseGame();
});
window.addEventListener("focus",function(){recoverAudio(false);});
window.addEventListener("pagehide",function(){
  audioRecoveryNeeded=true;clearInput();pauseGame();bgmDuck(0.0001);
});
window.addEventListener("pageshow",function(){recoverAudio(false);});

function setDiffUI(k){
  diffKey=k;
  document.querySelectorAll("#diffBox button[data-diff]").forEach(function(b){
    b.classList.toggle("sel",b.getAttribute("data-diff")===k);
  });
  diffVal.textContent=diff().label;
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
var sfxToggles=[document.getElementById("sfxToggle"),document.getElementById("sfxTogglePause")];
var vibToggles=[document.getElementById("vibToggle"),document.getElementById("vibTogglePause")];
function syncToggles(){
  bgmToggles.forEach(function(b){b.setAttribute("aria-checked",bgmOn?"true":"false");});
  sfxToggles.forEach(function(b){b.setAttribute("aria-checked",soundOn?"true":"false");});
  vibToggles.forEach(function(b){b.setAttribute("aria-checked",vibrationOn?"true":"false");});
  soundBtn.textContent=soundOn?"♪":"✕";
  soundBtn.classList.toggle("off",!soundOn);
  soundBtn.setAttribute("aria-pressed",soundOn?"true":"false");
}
function setBgm(on){
  bgmOn=on;syncToggles();
  if(on){recoverAudio(true);if(state!=="over")bgmStart();}
  else bgmStop(0.03);
}
function setSfx(on){
  soundOn=on;syncToggles();
  if(on){recoverAudio(true);tone(523,659,0.09,"sine",0.05);}
}
function setVibration(on){
  vibrationOn=on;syncToggles();
  if(on)buzz(25);   /* confirm on Android; safe no-op where unsupported (iOS Safari) */
}
bgmToggles.forEach(function(b){
  b.addEventListener("click",function(){setBgm(!bgmOn);});
});
sfxToggles.forEach(function(b){
  b.addEventListener("click",function(){setSfx(!soundOn);});
});
vibToggles.forEach(function(b){
  b.addEventListener("click",function(){setVibration(!vibrationOn);});
});
soundBtn.addEventListener("click",function(){setSfx(!soundOn);});
syncToggles();
setDiffUI(diffKey);
/* EVERY gesture is a recovery opportunity: first tap after
   returning to the page must bring sound back even if the
   foreground events were missed or their resume() was refused.
   recoverAudio(true) is a cheap no-op when audio is healthy,
   so movement taps during play cost nothing. click is included
   for WebViews that synthesize it without pointer events;
   touchend covers older iOS resume quirks. */
function gestureUnlock(){recoverAudio(true);}
window.addEventListener("pointerdown",gestureUnlock);
window.addEventListener("keydown",gestureUnlock);
window.addEventListener("touchend",gestureUnlock,{passive:true});
window.addEventListener("click",gestureUnlock);
