/* 小朋友下樓梯 — audio.js（由 tools/split-single-file.py 從單檔拆出） */
/* ================= Audio + haptics ================= */
var AC=null,noiseBuf=null,lastResumeTry=0;
/* Recovery state. Switching away (app/tab/lock) interrupts the
   context and ducks BGM gain to ~0; coming back must undo ALL of
   that. The previous fix only restored gain inside the
   visibilitychange handler and only called bgmStart from a
   gesture when bgm.started was false — but started stays true
   across a background trip, so if the foreground event was
   missed, its non-gesture resume() was refused by iOS, or the
   gain automation landed on a frozen clock, sound never came
   back no matter what the player tapped. Now: any backgrounding
   or interruption sets audioRecoveryNeeded, foreground events
   attempt recovery, and the first user gesture guarantees it —
   resume + gain restore + scheduler realign + timer check, and
   if resume() is stuck (a known iOS interrupted-state failure
   where the promise never settles or settles without running),
   the AudioContext is rebuilt from scratch. */
var audioRecoveryNeeded=false,audioStuck=false;
var rebuildCooldownUntil=0,resumeWatchdog=null;
function audio(){
  if(!AC){
    try{
      var ctx=new (window.AudioContext||window.webkitAudioContext)();
      AC=ctx;
      /* "playback" session: game audio ignores the iPhone silent
         switch (Safari 17+; no-op where unsupported) */
      if(navigator.audioSession){try{navigator.audioSession.type="playback";}catch(e){}}
      /* iOS puts the context in "interrupted" for calls / Siri /
         lock screen / app switching. Pause the game so the player
         doesn't die while the system owns the audio session, and
         flag recovery so foreground/gesture paths restore sound. */
      ctx.onstatechange=function(){
        if(AC!==ctx)return;
        if(ctx.state==="interrupted"){
          audioRecoveryNeeded=true;
          if(state==="playing")pauseGame();
        }else if(ctx.state==="suspended"){
          audioRecoveryNeeded=true;
        }else if(ctx.state==="running"){
          finishRecovery();
        }
      };
    }catch(e){AC=null;}
  }
  return AC;
}
/* Resume from ANY non-running state. force=true on user gestures;
   background callers are throttled. */
function unlockAudio(force){
  var ac=audio();if(!ac)return null;
  if(ac.state!=="running"){
    var now=Date.now();
    if(force||now-lastResumeTry>1000){
      lastResumeTry=now;
      try{var pr=ac.resume();if(pr&&pr.catch)pr.catch(function(){});}catch(e){}
    }
  }
  return ac;
}
function bgmNeedsRepair(){
  if(!bgmOn||state==="over")return false;
  if(!bgm.started||!bgm.timer||!bgm.gain)return true;
  if(bgm.gain.gain.value<0.01)return true;   // ducked to ~0 and never restored
  if(AC&&(bgm.nextTime<AC.currentTime-0.25||bgm.nextTime>AC.currentTime+0.6))return true;
  return false;
}
function finishRecovery(){
  if(document.hidden)return;   // stay flagged; foreground/gesture completes it
  var need=audioRecoveryNeeded||bgmNeedsRepair();
  audioRecoveryNeeded=false;audioStuck=false;
  /* bgmStart is the repairing kind: restores gain, ensures the
     scheduler timer exists, realigns nextTime to currentTime. */
  if(need&&bgmOn&&state!=="over")bgmStart();
}
function armStuckWatchdog(ac){
  clearTimeout(resumeWatchdog);
  resumeWatchdog=setTimeout(function(){
    if(AC===ac&&ac.state!=="running"&&!document.hidden){
      /* Gesture resume didn't take: context is stuck. Rebuild
         now; if this delayed resume is refused for not being
         inside the gesture, audioRecoveryNeeded stays set and
         the next gesture resumes the fresh context in-gesture. */
      audioStuck=true;
      rebuildAudio();
    }
  },450);
}
function rebuildAudio(){
  var now=Date.now();
  if(now<rebuildCooldownUntil)return;
  rebuildCooldownUntil=now+1500;
  audioStuck=false;
  var old=AC;AC=null;noiseBuf=null;
  if(bgm.timer){clearInterval(bgm.timer);bgm.timer=null;}
  bgm.started=false;bgm.gain=null;bgm.filter=null;
  if(old){
    try{old.onstatechange=null;}catch(e){}
    try{var cp=old.close();if(cp&&cp.catch)cp.catch(function(){});}catch(e){}
  }
  var ac=audio();
  if(!ac){audioRecoveryNeeded=true;return;}
  audioRecoveryNeeded=true;
  try{var pr=ac.resume();if(pr&&pr.catch)pr.catch(function(){});}catch(e){}
  if(ac.state==="running")finishRecovery();
  else if(bgmOn&&state!=="over")bgmStart();
}
/* The one recovery entry point. Foreground events call it with
   fromGesture=false (resume may be refused outside a gesture —
   the flag stays set); every user gesture calls it with true,
   which guarantees sound: healthy state is a cheap no-op, a
   flagged/broken state gets fully repaired, a stuck context is
   rebuilt synchronously inside the gesture. */
function recoverAudio(fromGesture){
  var ac=audio();if(!ac)return;
  if(ac.state==="running"){
    audioStuck=false;
    if(audioRecoveryNeeded||bgmNeedsRepair())finishRecovery();
    return;
  }
  if(fromGesture&&audioStuck){
    rebuildAudio();
    ac=AC;if(!ac)return;
    if(ac.state==="running"){finishRecovery();return;}
  }
  var pr=null;
  try{pr=ac.resume();}catch(e){}
  if(pr&&pr.then){
    pr.then(function(){
      if(AC===ac&&ac.state==="running"){audioStuck=false;finishRecovery();}
      else if(fromGesture)armStuckWatchdog(ac);
    },function(){if(fromGesture)armStuckWatchdog(ac);});
  }
  if(fromGesture)armStuckWatchdog(ac);
}
function tone(f0,f1,dur,type,vol,delay){
  if(!soundOn||!unlockAudio())return;
  var t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();
  o.type=type||"sine";o.frequency.setValueAtTime(f0,t);
  o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
  g.gain.setValueAtTime(vol||0.05,t);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur+0.03);
}
function noise(dur,vol,freq){
  if(!soundOn||!unlockAudio())return;
  if(!noiseBuf){
    noiseBuf=AC.createBuffer(1,AC.sampleRate*0.4,AC.sampleRate);
    var d=noiseBuf.getChannelData(0);
    for(var j=0;j<d.length;j++)d[j]=(Math.random()*2-1)*(1-j/d.length);
  }
  var src=AC.createBufferSource();src.buffer=noiseBuf;
  var f=AC.createBiquadFilter();f.type="lowpass";f.frequency.value=freq||700;
  var g=AC.createGain();g.gain.setValueAtTime(vol,AC.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001,AC.currentTime+dur);
  src.connect(f);f.connect(g);g.connect(AC.destination);src.start();
}
function buzz(pat){if(vibrationOn&&navigator.vibrate){try{navigator.vibrate(pat);}catch(e){}}}
var sfx={
  land:function(hard){noise(0.09,hard?0.16:0.09,hard?520:760);tone(hard?92:118,52,0.1,"triangle",0.07);},
  hurt:function(){tone(320,60,0.28,"sawtooth",0.09);noise(0.18,0.14,2400);buzz([60,40,90]);},
  spring:function(){tone(240,980,0.24,"square",0.045);buzz(18);},
  crack:function(){noise(0.07,0.1,1600);},
  spike:function(){tone(1560,880,0.14,"square",0.04);tone(2210,1240,0.1,"square",0.025,0.02);noise(0.08,0.08,3200);},
  breakP:function(){noise(0.3,0.16,900);tone(150,42,0.3,"triangle",0.08);},
  heal:function(){tone(660,990,0.12,"sine",0.035);},
  mile:function(){tone(523,523,0.1,"triangle",0.06);tone(784,784,0.18,"triangle",0.06,0.1);buzz(25);},
  over:function(){tone(233,175,0.3,"triangle",0.08);tone(155,92,0.55,"triangle",0.08,0.24);buzz([90,60,140]);},
  start:function(){tone(262,392,0.14,"triangle",0.06);}
};

/* ================= BGM: procedural industrial descent =================
   No audio files. A 4-bar loop whose roots literally descend
   D2 -> C2 -> Bb1 -> A1, layered by a smoothed "intensity" value:
   menu/pause = sparse drone + bell motif, playing = sub pulse +
   bass riff, deeper/faster = metal clanks + steam hats, low HP =
   heartbeat thump + faster tempo. Lookahead scheduler (27ms tick,
   140ms horizon) so it never blocks the game loop. */
var BGM_ROOTS=[73.42,65.41,58.27,55.00];       // D2 C2 Bb1 A1
var BGM_BELLS=[293.66,261.63,233.08,220.00];    // D4 C4 Bb3 A3
var BGM_RIFF=[1,1,2,1,1,1.498,2,1.335];        // 8th-note bass pattern
var bgm={started:false,timer:null,step:0,nextTime:0,
         intensity:0.16,tempo:74,boost:0,gain:null,filter:null};

function bgmTargetIntensity(){
  if(state==="playing"){
    var v=0.34+Math.min(0.34,Math.max(0,floor-1)/160)
           +Math.min(0.18,(speedLevel()-1)*0.035)+bgm.boost;
    if(hp<=4)v+=0.16;
    if(hp<=2)v+=0.10;
    return Math.min(1,v);
  }
  if(state==="paused")return 0.18;
  if(state==="ready")return 0.16;
  return 0;
}
function bgmTargetTempo(){
  if(state==="playing"){
    var t=Math.min(128,96+(speedLevel()-1)*4);
    if(hp<=4)t+=6;
    return t;
  }
  return 74;
}
function bgmEnsureGraph(){
  if(!unlockAudio())return false;
  if(!bgm.gain){
    bgm.filter=AC.createBiquadFilter();
    bgm.filter.type="lowpass";bgm.filter.frequency.value=5200;bgm.filter.Q.value=0.4;
    bgm.gain=AC.createGain();bgm.gain.gain.value=0;
    bgm.filter.connect(bgm.gain);bgm.gain.connect(AC.destination);
  }
  return true;
}
function bgmEnv(g,t,peak,attack,decay){
  g.gain.setValueAtTime(0.0001,t);
  g.gain.linearRampToValueAtTime(Math.max(0.0002,peak),t+attack);
  g.gain.exponentialRampToValueAtTime(0.0001,t+attack+decay);
}
function bgmTone(freq,t,dur,type,peak,filterFreq,slideTo,attack){
  var o=AC.createOscillator(),g=AC.createGain();
  o.type=type||"sine";o.frequency.setValueAtTime(freq,t);
  if(slideTo)o.frequency.exponentialRampToValueAtTime(Math.max(20,slideTo),t+dur);
  bgmEnv(g,t,peak,attack||0.008,dur);
  if(filterFreq){
    var f=AC.createBiquadFilter();f.type="lowpass";f.frequency.value=filterFreq;
    o.connect(f);f.connect(g);
  }else o.connect(g);
  g.connect(bgm.filter);
  o.start(t);o.stop(t+dur+(attack||0.008)+0.05);
}
function bgmNoise(t,dur,peak,filterType,freq,q,attack){
  if(!noiseBuf){
    noiseBuf=AC.createBuffer(1,AC.sampleRate*0.4,AC.sampleRate);
    var d=noiseBuf.getChannelData(0);
    for(var j=0;j<d.length;j++)d[j]=(Math.random()*2-1)*(1-j/d.length);
  }
  var src=AC.createBufferSource();src.buffer=noiseBuf;src.loop=true;
  var f=AC.createBiquadFilter();f.type=filterType;f.frequency.value=freq;f.Q.value=q||0.8;
  var g=AC.createGain();bgmEnv(g,t,peak,attack||0.004,dur);
  src.connect(f);f.connect(g);g.connect(bgm.filter);
  src.start(t,Math.random()*0.25);src.stop(t+dur+(attack||0.004)+0.05);
}
function bgmClank(freq,t,peak){
  /* inharmonic partials + band-passed noise = struck steel */
  bgmTone(freq,t,0.16,"square",peak*0.5,3800);
  bgmTone(freq*1.51,t,0.11,"square",peak*0.32,4600);
  bgmTone(freq*2.74,t,0.07,"sine",peak*0.4);
  bgmNoise(t,0.05,peak*0.7,"bandpass",2600,1.4);
}
function bgmScheduleStep(step,t){
  var bar=Math.floor(step/16)%4,s=step%16;
  var root=BGM_ROOTS[bar],inten=bgm.intensity;
  var barDur=60/bgm.tempo*4,playing=state==="playing";

  if(s===0){
    /* shaft drone: root + fifth, slow swell under everything */
    bgmTone(root*2,t,barDur,"triangle",0.020+inten*0.014,900,null,barDur*0.35);
    bgmTone(root*3,t,barDur,"triangle",0.010+inten*0.008,1100,null,barDur*0.35);
    /* descending bell motif — prominent in menu, recessive in game */
    if(!playing||inten<0.78){
      var bellPeak=playing?0.020:0.042;
      bgmTone(BGM_BELLS[bar],t,1.15,"triangle",bellPeak);
      bgmTone(BGM_BELLS[bar]*2,t,0.5,"sine",bellPeak*0.35);
      bgmTone(BGM_BELLS[bar],t+60/bgm.tempo*0.75,0.8,"triangle",bellPeak*0.4);
    }
  }
  if(!playing&&s===8){
    bgmTone(BGM_BELLS[bar]*0.75,t,0.9,"triangle",0.024);
  }
  /* sub pulse on every beat — the falling heartbeat of the shaft */
  if(s%4===0){
    var pulsePeak=playing?0.10+inten*0.075:0.055;
    bgmTone(root,t,0.24,"sine",pulsePeak,null,root*0.72);
    bgmTone(root*2,t,0.07,"triangle",pulsePeak*0.35,700);
  }
  /* low-HP heartbeat: extra thump between beats */
  if(playing&&hp<=4&&(s===3||s===11)){
    bgmTone(55,t,0.18,"sine",0.11,null,40);
  }
  if(playing&&hp<=4&&s%4===2){
    bgmClank(root*24,t,0.016);
  }
  /* bass riff (8ths) once the descent is underway */
  if(inten>0.28&&s%2===0){
    var rf=root*2*BGM_RIFF[s/2];
    bgmTone(rf,t,0.16,"sawtooth",0.030+inten*0.030,420+inten*950);
  }
  /* metal clanks on off-beats as pressure builds */
  if(inten>0.48&&(s===6||s===14))bgmClank(root*16*(s===14?1.335:1),t,0.030+inten*0.022);
  if(inten>0.74&&s===11)bgmClank(root*21.3,t,0.034);
  /* steam hiss hats */
  if(inten>0.58&&s%2===1){
    bgmNoise(t,0.035,(s%4===3?0.020:0.012)+inten*0.008,"highpass",6500,0.7);
  }else if(inten>0.84){
    bgmNoise(t,0.025,0.008,"highpass",7200,0.7);
  }
  /* machinery exhale once a bar */
  if(inten>0.40&&s===12){
    bgmNoise(t,0.34,0.014,"bandpass",850,0.9,0.14);
  }
}
function bgmSchedule(){
  if(!bgmOn||!bgm.started||!AC)return;
  /* Don't spam resume() from the scheduler: outside a gesture
     iOS refuses it anyway. Flag recovery instead — foreground
     events and the next gesture do the actual repair. */
  if(AC.state!=="running"){audioRecoveryNeeded=true;return;}
  /* Realign if the schedule fell behind (timers throttled while
     the clock ran) or jumped into the far future (clock froze
     or reset across an interruption) — either way the notes
     would be inaudible. Legit nextTime is never >0.35s ahead. */
  if(bgm.nextTime<AC.currentTime-0.25||bgm.nextTime>AC.currentTime+0.6)
    bgm.nextTime=AC.currentTime+0.06;
  while(bgm.nextTime<AC.currentTime+0.14){
    bgm.boost=Math.max(0,bgm.boost-0.012);
    bgm.intensity+=(bgmTargetIntensity()-bgm.intensity)*0.07;
    bgm.tempo+=(bgmTargetTempo()-bgm.tempo)*0.07;
    bgmScheduleStep(bgm.step,bgm.nextTime);
    bgm.nextTime+=60/bgm.tempo/4;
    bgm.step=(bgm.step+1)%64;
  }
}
/* Idempotent and repairing: safe to call when BGM is already
   running. Always restores gain (a background trip ducks it to
   ~0), ensures the scheduler timer actually exists even if
   started was left true, and realigns a stale/far-future
   nextTime. The old version only did this on the !started
   transition, so a background trip left started=true with
   gain at ~0 and no path ever repaired it. */
function bgmStart(){
  if(!bgmOn||!bgmEnsureGraph())return;
  var now=AC.currentTime;
  bgm.gain.gain.cancelScheduledValues(now);
  bgm.gain.gain.setTargetAtTime(state==="paused"?0.45:0.9,now,0.14);
  if(!bgm.started){
    bgm.started=true;bgm.step=0;bgm.nextTime=now+0.06;
  }else if(bgm.nextTime<now-0.25||bgm.nextTime>now+0.6){
    bgm.nextTime=now+0.06;
  }
  if(!bgm.timer)bgm.timer=setInterval(bgmSchedule,27);
  bgmSchedule();
}
function bgmStop(fade){
  if(bgm.timer){clearInterval(bgm.timer);bgm.timer=null;}
  bgm.started=false;
  if(bgm.gain&&AC){
    var now=AC.currentTime;
    bgm.gain.gain.cancelScheduledValues(now);
    bgm.gain.gain.setTargetAtTime(0.0001,now,fade||0.03);
  }
}
function bgmDuck(level){
  if(bgm.gain&&AC){
    bgm.gain.gain.setTargetAtTime(level,AC.currentTime,0.18);
  }
}
function bgmEnding(){
  bgmStop(0.05);
  if(!bgmOn||!bgmEnsureGraph())return;
  var now=AC.currentTime;
  bgm.gain.gain.cancelScheduledValues(now);
  bgm.gain.gain.setValueAtTime(0.9,now);
  bgm.gain.gain.setTargetAtTime(0.0001,now+1.35,0.3);
  bgmClank(1174.66,now,0.05);
  bgmTone(73.42,now,1.15,"triangle",0.17,420,36.71);
  bgmTone(55.00,now+0.30,1.05,"sine",0.15,null,36.71);
  bgmTone(220.00,now+0.12,1.2,"triangle",0.045,null,110.00);
  bgmNoise(now,0.55,0.05,"lowpass",500,0.7,0.02);
}
