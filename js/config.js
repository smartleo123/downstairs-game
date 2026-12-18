/* 小朋友下樓梯 — config.js（由 tools/split-single-file.py 從單檔拆出） */
/* ================= DOM ================= */
var stage=document.getElementById("stage"),canvas=document.getElementById("game"),ctx=canvas.getContext("2d");
var floorVal=document.getElementById("floorVal"),hpVal=document.getElementById("hpVal"),hpBar=document.getElementById("hpBar");
var speedVal=document.getElementById("speedVal"),bestVal=document.getElementById("bestVal"),diffVal=document.getElementById("diffVal");
var toast=document.getElementById("toast"),cueL=document.getElementById("cueL"),cueR=document.getElementById("cueR");
var startOverlay=document.getElementById("startOverlay"),pauseOverlay=document.getElementById("pauseOverlay"),overOverlay=document.getElementById("overOverlay");
var MAX_HP=12,hpCells=[],i;
for(i=0;i<MAX_HP;i++){var c=document.createElement("i");hpBar.appendChild(c);hpCells.push(c);}

/* ================= Tuning (original NS-SHAFT rhythm) ================= */
var VW=420;                 // logical width; height follows the stage aspect
var WALL=16,CEIL=38;        // wall thickness / spike tip line
var GRAVITY=2150,MAX_FALL=1080;
var MOVE_MAX=348;           // snappy: full speed in ~80ms, stop in ~90ms
var ACCEL_G=4400,ACCEL_A=3900,DECEL=3900;
var BELT_SPEED=132,SPRING_VY=-845;   // fixed bounce height, predictable
var DIFFS={
  normal:{label:"普通",scroll:80, accel:0.82,cap:205,gap:[102,116],w:[116,148],special:1.0},
  hard:  {label:"困難",scroll:98, accel:1.05,cap:242,gap:[106,122],w:[104,134],special:1.3}
};
var diffKey="normal";

var W=420,H=760,SCALE=1,DPR=1;   // logical W/H, px-per-logical-unit
var state="ready";               // ready | playing | paused | over
var best=1,prevBest=1,runSeq=0,records=[],soundOn=true,bgmOn=true,vibrationOn=true;
var player,platforms,particles,debris,floaters;
var scrollDist,floor,hp,invuln,shake,timeMs,elapsed,runTime,landings,platSeq,lastType,toastTimer,startRamp;

function clamp(v,a,b){return v<a?a:(v>b?b:v);}
function rand(a,b){return a+Math.random()*(b-a);}
function hash(n){var x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}
function diff(){return DIFFS[diffKey];}
function scrollSpeed(){
  var d=diff();
  return Math.min(d.cap,d.scroll+(floor-1)*d.accel)*startRamp;
}
function speedLevel(){return 1+Math.floor((floor-1)/10);}
