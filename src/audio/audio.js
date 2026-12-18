import { clamp, distance } from "../core/math.js";

const soundVoices={
  step:[['sine',112,53,.075,.16]],
  swing:[['triangle',280,82,.15,.25]],
  hit:[['triangle',154,42,.13,.29],['square',99,52,.055,.064]],
  hammerHit:[['sine',91,31,.27,.39],['noise',1600,180,.24,.31],['triangle',460,148,.22,.11,.027]],
  shieldClang:[['triangle',1120,420,.15,.25],['noise',2300,370,.18,.18]],
  shieldBreak:[['noise',1800,240,.29,.26],['triangle',236,93,.27,.19]],
  arenaGate:[['noise',950,310,.28,.18],['triangle',162,47,.46,.29,.10]],
  arenaGateOpen:[['triangle',85,145,.34,.15],['noise',690,1240,.37,.09]],
  bossFall:[['sine',91,34,.68,.28],['noise',1260,140,.57,.22,.21],['triangle',289,96,.86,.12,.33]],
  sluiceDrain:[['triangle',172,97,.43,.20],['noise',2300,260,.84,.21,.17]],
  sluiceRattle:[['triangle',125,81,.26,.23],['noise',2400,590,.20,.15,.09],['triangle',91,53,.28,.19,.28],['noise',840,280,.38,.14,.40]],
  sluiceFlood:[['noise',2100,230,.73,.32],['sine',85,32,.36,.25],['triangle',414,160,.23,.09]],
  sluiceSweep:[['triangle',226,68,.22,.21],['noise',970,490,.19,.11]],
  hammerQuick:[['triangle',290,495,.18,.18],['noise',1100,650,.19,.15,.13]],
  hammerHeld:[['noise',780,320,.38,.20],['sine',104,85,.78,.15,.14]],
  charmWind:[['noise',1150,600,.18,.16],['sine',498,680,.19,.12]],
  charmHeat:[['triangle',214,88,.23,.20],['noise',2800,590,.20,.14,.08]],
  rapierHit:[['noise',2700,690,.095,.25],['triangle',990,375,.115,.14]],
  rapierReady:[['sine',710,910,.14,.15],['sine',1020,1240,.19,.12,.08]],
  hurt:[['triangle',130,37,.23,.33]],
  riftCharge:[['sine',83,323,.54,.15],['triangle',124,424,.50,.10]],
  riftBlast:[['triangle',304,52,.35,.30],['sine',880,212,.23,.15],['square',118,72,.17,.08]],
  rush:[['triangle',290,95,.29,.12]],
  land:[['sine',112,44,.20,.17]],
  spit:[['triangle',580,190,.18,.12]],
  roll:[['triangle',205,51,.24,.21]],
  drink:[['sine',185,355,.14,.21],['sine',251,498,.12,.12,.09]],
  light:[['triangle',340,640,.13,.17]],
  heartDoor:[['noise',910,280,.45,.22],['triangle',98,55,.56,.14,.12]],
  lightShared:[['sine',147,196,1.22,.21],['sine',247,294,1.19,.13,.15],['triangle',392,587,.92,.11,.44]],
  lightFreed:[['sine',196,123,1.15,.18],['sine',440,277,1.24,.13,.15],['noise',990,336,1.10,.15,.37]],
  wallResonance:[['triangle',124,50,.41,.30],['noise',1470,230,.65,.25,.10],['sine',255,405,.52,.13,.34]],
  heatSurge:[['noise',980,180,.32,.26],['triangle',190,87,.29,.12]],
  coolant:[['noise',2100,570,.89,.23],['sine',103,55,.71,.18,.10]],
  can:[['sine',1030,814,.13,.20],['triangle',1420,1040,.11,.08,.08]],
  loot:[['sine',440,660,.19,.24],['sine',660,880,.33,.13,.12]],
  shrine:[['sine',196,196,.65,.25],['triangle',294,294,.8,.092,.13]],
  shrineTravel:[['sine',146,292,.42,.18],['triangle',220,439,.58,.13,.06],['sine',440,587,.46,.12,.17]],
  gateRattle:[['noise',2050,590,.15,.22],['triangle',505,341,.19,.12],['noise',2700,1290,.11,.14,.24]],
  distantForge:[['triangle',348,211,.31,.23],['sine',1150,804,.17,.13],['triangle',317,168,.23,.17,.29]],
  gorgeWind:[['noise',420,850,.82,.16],['sine',93,99,.9,.09,.13]],
  fogStep:[['noise',880,240,.15,.24],['triangle',143,64,.18,.13],['noise',1130,512,.09,.10,.19]],
  beetleScuff:[['noise',900,270,.33,.23],['sine',118,61,.38,.16]],
  waterStep:[['noise',1650,470,.13,.19],['sine',116,79,.14,.08]],
  pulse:[['sine',740,160,.28,.18],['triangle',145,44,.39,.24],['sine',1160,630,.33,.10,.045]],
  wardForm:[['triangle',134,58,.28,.19],['triangle',216,97,.23,.15,.08],['sine',475,310,.36,.13,.16]],
  wardHit:[['triangle',204,57,.15,.16],['noise',1800,390,.17,.13],['sine',710,289,.15,.07]],
  wardReady:[['sine',470,605,.19,.12],['sine',735,890,.18,.09,.07]],
  wardCounter:[['triangle',190,47,.39,.24],['noise',1190,372,.33,.26],['noise',2400,860,.20,.16,.41]],
  eyeLock:[['sine',98,196,1.08,.23],['triangle',157,259,.91,.12,.16],['sine',510,726,.39,.1,.61]],
  eyeFracture:[['triangle',185,32,.48,.30],['sine',67,28,.58,.25],
    ['noise',1820,240,.54,.31],['noise',570,180,.42,.15,.20]],
  eyeSealLock:[['sine',112,315,.81,.19],['triangle',182,371,.63,.11,.14]],
  eyeShelter:[['sine',165,229,.67,.19],['triangle',244,436,.74,.15,.14]],
  eyeShelterShift:[['sine',380,280,.52,.21],['sine',490,329,.52,.13,.12]],
  eyeShelterBurst:[['noise',890,290,.29,.26],['triangle',124,58,.31,.22]],
  eyeSeal:[['triangle',204,85,.27,.25],['noise',1220,267,.36,.25],['sine',302,112,.25,.13,.06]],
  eyeFall:[['triangle',153,30,.73,.32],['noise',1850,260,.48,.20,.09],['sine',98,40,1.28,.19,.28]],
  iceCharge:[['sine',98,277,.91,.19],['noise',560,2000,.62,.16,.12]],
  iceBlast:[['noise',2320,293,.52,.33],['triangle',170,42,.35,.23]],
  spiderScare:[['noise',3200,900,.32,.34],['triangle',880,140,.4,.22],['sine',1460,320,.25,.14,.05]],
  rootCharge:[['triangle',82,144,.74,.15],['noise',442,915,.52,.13,.08]],
  rootSlam:[['noise',900,185,.46,.25],['triangle',132,27,.42,.25]],
  foxBite:[['noise',1800,680,.091,.18],['triangle',510,170,.10,.08]],
  foxHit:[['triangle',325,177,.15,.13],['noise',740,395,.09,.07]],
  foxRecall:[['sine',780,960,.16,.22],['sine',879,1140,.23,.17,.14]],
  bellCharge:[['sine',155,195,.84,.17],['triangle',88,103,.74,.15,.06]],
  bellIn:[['sine',260,199,.62,.22],['triangle',392,261,.66,.15],['sine',196,147,.61,.20,.21]],
  bellAway:[['triangle',520,840,.86,.20],['sine',1040,1370,.58,.14,.08]],
  foundryOpen:[['noise',580,1630,.91,.26],['sine',63,34,.97,.30],['noise',2200,620,.58,.17,.34]],
  bellRelease:[['triangle',820,475,.18,.20],['sine',1180,720,.15,.13,.04]],
  bellSlam:[['noise',2150,265,.52,.31],['triangle',147,40,.44,.28],['sine',380,241,.51,.14,.08]],
  eyeGate:[['triangle',105,42,.61,.12],['noise',840,280,.82,.22,.11],
    ['noise',2830,740,.25,.13,.43],['triangle',144,48,.23,.21,.89]],
  gatePass:[['triangle',218,492,.25,.13],['sine',660,186,.43,.12,.18]],
  shaftPass:[['noise',740,180,.20,.18],['triangle',168,68,.29,.12,.11],['noise',470,180,.19,.15,.29]],
  mistBridge:[['noise',383,180,.29,.12],['sine',349,523,.38,.12],
    ['noise',450,151,.21,.12,.21],['sine',523,659,.41,.09,.16]],
  mistSweep:[['noise',850,290,.24,.25],['sine',410,146,.24,.11]],
  mistThrust:[['noise',1470,475,.15,.24],['sine',720,259,.18,.13]],
  death:[['triangle',145,43,.75,.22],['sine',106,43,1.1,.23]],
  reel:[['triangle',420,120,.12,.13],['triangle',500,160,.12,.14,.19],
    ['triangle',630,179,.12,.15,.42],['triangle',740,340,.12,.16,.71]],
  loss:[['triangle',207,100,.42,.22]],
  even:[['sine',392,330,.3,.2]],
  quack:[['sawtooth',640,430,.1,.1],['square',560,380,.09,.05,.012],['sawtooth',600,400,.08,.07,.15]],
  menuMove:[['sine',520,620,.045,.055],['triangle',780,920,.035,.025,.008]],
  menuPick:[['sine',330,520,.09,.11],['triangle',660,990,.11,.07,.018],['sine',990,1320,.08,.04,.05]],
  win:[['sine',392,523,.3,.23],['triangle',523,784,.45,.16,.15]]
};

const areaNotes=[[55,65.41,49],[49,58.27,43.65],[41.2,46.25,36.71],[46.25,55,41.2],[41.2,49,36.71],
  [55,73.42,61.74],[32.70,38.89,43.65],[65.41,73.42,55],[36.71,49,41.2],[49,58.27,65.41],
  [32.70,43.65,38.89],[38.89,51.91,46.25]];

export class GameAudio {
  constructor(game){
    this.game=game;
    this.context=null;
    this.nextPhrase=0;
    this.nextStep=0;
    this.nextAmbience=0;
    this.sceneArea=null;
    this.phrase=0;
  }

  unlock(){
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio) return;
    if(!this.context){
      let context;
      try{
        context=new Audio();
      }catch{
        return;
      }
      this.context=context;
      this.master=context.createGain();
      this.music=context.createGain();
      this.effects=context.createGain();
      this.music.connect(this.master);
      this.effects.connect(this.master);
      this.master.connect(context.destination);
      this.refresh(true);
    }
    if(this.context.state==='suspended') this.context.resume().catch(()=>{});
  }

  refresh(immediate=false){
    if(!this.context) return;
    const {master,music,effects}=this.game.profile.audio;
    const now=this.context.currentTime;
    for(const [bus,value] of [[this.master,master],[this.music,music],[this.effects,effects]]){
      if(immediate) bus.gain.setValueAtTime(value/100,now);
      else bus.gain.setTargetAtTime(value/100,now,.035);
    }
  }

  voice(bus,type,from,to,length,volume,start,fadeIn=.012,pan=0){
    const context=this.context;
    const envelope=context.createGain();
    const source=type==='noise'?context.createBufferSource():context.createOscillator();
    let filter=null;
    if(type==='noise'){
      if(!this.noise){
        this.noise=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
        const samples=this.noise.getChannelData(0);
        for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
      }
      source.buffer=this.noise;
      filter=context.createBiquadFilter();
      filter.type='bandpass';
      filter.Q.value=.7;
      filter.frequency.setValueAtTime(from,start);
      filter.frequency.exponentialRampToValueAtTime(to,start+length);
      source.connect(filter);
      filter.connect(envelope);
    }else{
      source.type=type;
      source.frequency.setValueAtTime(from,start);
      source.frequency.exponentialRampToValueAtTime(to,start+length);
      source.connect(envelope);
    }
    envelope.gain.setValueAtTime(.0001,start);
    envelope.gain.exponentialRampToValueAtTime(volume,start+fadeIn);
    envelope.gain.exponentialRampToValueAtTime(.0001,start+length);
    const panner=pan && context.createStereoPanner?.();
    if(panner){
      panner.pan.value=pan;
      envelope.connect(panner);
      panner.connect(bus);
    }else envelope.connect(bus);
    source.onended=()=>{
      source.disconnect();
      filter?.disconnect();
      envelope.disconnect();
      panner?.disconnect?.();
    };
    if(filter) source.start(start,Math.random()*.8);
    else source.start(start);
    source.stop(start+length+.015);
  }

  play(name,offset=0){
    this.playVoices(name,offset,1,0);
  }

  playAt(name,location,radius=8){
    const player=this.game.player;
    const gap=distance(player,location);
    if(gap>=radius) return;
    const pan=clamp(((location.x-player.x)-(location.y-player.y))/(radius*.91),-.94,.94);
    const level=.18+.82*(1-gap/radius)**1.17;
    if(this.context?.state==='running') this.spatial?.effect(name,level,pan);
    this.playVoices(name,0,level,pan);
  }

  playVoices(name,offset,level,pan){
    if(this.context?.state!=='running') return;
    const {master,effects}=this.game.profile.audio;
    if(!master || !effects) return;
    const now=this.context.currentTime+offset;
    for(const [type,from,to,length,volume,delay=0] of (soundVoices[name]??[])){
      this.voice(this.effects,type,from,to,length,volume*level,now+delay,.012,pan);
    }
  }

  step(sprinting,usingItem){
    if(this.context?.state!=='running' || this.nextStep>this.context.currentTime) return;
    this.nextStep=this.context.currentTime+(usingItem?.64:sprinting?.29:.43);
    const {player,world}=this.game;
    this.play(world.floodwater(player.x,player.y)?'waterStep':'step');
  }

  updateAmbience(now){
    const {game}=this;
    if(!game.active || game.ui.menuType || game.world.memory) return;
    const area=game.area().id;
    if(area!==this.sceneArea){
      this.sceneArea=area;
      this.nextAmbience=now+.28;
    }
    if(now<this.nextAmbience) return;
    const sources=game.world.exits().filter(exit=>exit.gate && !exit.shaft && game.world.isShortcutLocked(exit))
      .map(exit=>({x:exit.x,y:exit.y,sound:'gateRattle',radius:5.25,interval:3.3}));
    if(area==='kessel') sources.push({x:3.85,y:-1.85,sound:'distantForge',radius:9,interval:2.55});
    if(area==='ford') sources.push({x:7.35,y:12.45,sound:'distantForge',radius:7.3,interval:2.9});
    if(area==='gorge') sources.push({x:-6.30,y:-7.67,sound:'gorgeWind',radius:8,interval:4.15});
    const nearest=sources.reduce((best,source)=>{
      const gap=distance(game.player,source)/source.radius;
      return gap<1 && (!best||gap<best.gap)?{source,gap}:best;
    },null);
    this.nextAmbience=now+(nearest?nearest.source.interval:.55);
    if(nearest) this.playAt(nearest.source.sound,nearest.source,nearest.source.radius);
  }

  update(){
    this.spatial?.update();
    if(this.context?.state!=='running' || document.hidden) return;
    const {master,music}=this.game.profile.audio;
    const now=this.context.currentTime;
    this.updateAmbience(now);
    if(!master || !music) return;
    if(now<this.nextPhrase) return;
    const notes=areaNotes[this.game.profile.area]??areaNotes[0];
    const root=notes[this.phrase%notes.length];
    this.phrase++;
    this.nextPhrase=now+3.1;
    this.voice(this.music,'sine',root,root,4.0,.22,now,.63);
    this.voice(this.music,'triangle',root*1.5,root*1.5,3.8,.07,now+.22,.78);
    const accent=root*(this.phrase%2===0?4:3);
    this.voice(this.music,'sine',accent,accent,2.1,.075,now+.8,.08);
    if(this.game.profile.defeatedBosses.includes('eye-keeper'))
      this.voice(this.music,'sine',root*5,root*5,1.4,.046,now+1.25,.25);
  }
}
