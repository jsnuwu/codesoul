const soundVoices={
  step:[['sine',112,53,.075,.16]],
  swing:[['triangle',280,82,.15,.25]],
  hit:[['triangle',154,42,.13,.29],['square',99,52,.055,.064]],
  hurt:[['triangle',130,37,.23,.33]],
  riftCharge:[['sine',83,323,.54,.15],['triangle',124,424,.50,.10]],
  riftBlast:[['triangle',304,52,.35,.30],['sine',880,212,.23,.15],['square',118,72,.17,.08]],
  rush:[['triangle',290,95,.29,.12]],
  land:[['sine',112,44,.20,.17]],
  spit:[['triangle',580,190,.18,.12]],
  roll:[['triangle',205,51,.24,.21]],
  drink:[['sine',185,355,.14,.21],['sine',251,498,.12,.12,.09]],
  light:[['triangle',340,640,.13,.17]],
  can:[['sine',1030,814,.13,.20],['triangle',1420,1040,.11,.08,.08]],
  loot:[['sine',440,660,.19,.24],['sine',660,880,.33,.13,.12]],
  shrine:[['sine',196,196,.65,.25],['triangle',294,294,.8,.092,.13]],
  ability:[['triangle',288,92,.42,.26],['sine',104,52,.6,.21]],
  death:[['triangle',145,43,.75,.22],['sine',106,43,1.1,.23]],
  reel:[['triangle',420,120,.12,.13],['triangle',500,160,.12,.14,.19],
    ['triangle',630,179,.12,.15,.42],['triangle',740,340,.12,.16,.71]],
  loss:[['triangle',207,100,.42,.22]],
  even:[['sine',392,330,.3,.2]],
  win:[['sine',392,523,.3,.23],['triangle',523,784,.45,.16,.15]]
};

const areaNotes=[[55,65.41,49],[49,58.27,43.65],[41.2,46.25,36.71],[46.25,55,41.2],[41.2,49,36.71],[55,73.42,61.74]];

export class GameAudio {
  constructor(game){
    this.game=game;
    this.context=null;
    this.nextPhrase=0;
    this.nextStep=0;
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

  voice(bus,type,from,to,length,volume,start,fadeIn=.012){
    const context=this.context;
    const oscillator=context.createOscillator();
    const envelope=context.createGain();
    oscillator.type=type;
    oscillator.frequency.setValueAtTime(from,start);
    oscillator.frequency.exponentialRampToValueAtTime(to,start+length);
    envelope.gain.setValueAtTime(.0001,start);
    envelope.gain.exponentialRampToValueAtTime(volume,start+fadeIn);
    envelope.gain.exponentialRampToValueAtTime(.0001,start+length);
    oscillator.connect(envelope);
    envelope.connect(bus);
    oscillator.onended=()=>{
      oscillator.disconnect();
      envelope.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start+length+.015);
  }

  play(name,offset=0){
    if(this.context?.state!=='running') return;
    const {master,effects}=this.game.profile.audio;
    if(!master || !effects) return;
    const now=this.context.currentTime+offset;
    for(const [type,from,to,length,volume,delay=0] of soundVoices[name]){
      this.voice(this.effects,type,from,to,length,volume,now+delay);
    }
  }

  step(sprinting,usingItem){
    if(this.context?.state!=='running' || this.nextStep>this.context.currentTime) return;
    this.nextStep=this.context.currentTime+(usingItem?.64:sprinting?.29:.43);
    this.play('step');
  }

  update(){
    if(this.context?.state!=='running' || document.hidden) return;
    const {master,music}=this.game.profile.audio;
    if(!master || !music) return;
    const now=this.context.currentTime;
    if(now<this.nextPhrase) return;
    const notes=areaNotes[this.game.profile.area];
    const root=notes[this.phrase%notes.length];
    this.phrase++;
    this.nextPhrase=now+3.1;
    this.voice(this.music,'sine',root,root,4.0,.22,now,.63);
    this.voice(this.music,'triangle',root*1.5,root*1.5,3.8,.07,now+.22,.78);
    const accent=root*(this.phrase%2===0?4:3);
    this.voice(this.music,'sine',accent,accent,2.1,.075,now+.8,.08);
  }
}
