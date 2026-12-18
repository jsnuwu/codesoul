import { clamp, distance, facing } from '../../core/math.js';

const moves={
  digger:{name:'Aufbruch',reach:4.7,radius:1.55,windup:1.05,recovery:1.1},
  worm:{name:'Wurmbiss',reach:3.3,radius:1.35,windup:.86,recovery:1.0},
  sporeling:{name:'Sporenwolke',reach:3.5,radius:2.05,windup:1.15,recovery:1.75},
  batSwarm:{name:'Schwarmstoß',reach:2.75,radius:1.05,windup:.62,recovery:.85},
  boneCrawler:{name:'Knochenhieb',reach:2.0,radius:1.22,windup:.75,recovery:.9},
  grubMother:{name:'Walze',reach:4.25,radius:2.15,windup:1.10,recovery:1.15},
  maggot:{name:'Madenbiss',reach:1.44,radius:.8,windup:.43,recovery:.87}
};

export const isDepthFoe=foe=>Object.hasOwn(moves,foe.kind);

function safeLanding(world,from,point){
  const room=world.arena();
  if(world.blocked(point.x,point.y)) return false;
  return !room || !world.insideArena(from,room) || world.insideArena(point,room,.45);
}

function splitPoint(world,foe,angle,side,taken=[]){
  for(const reach of [1.35,1.15,.95,.75]) for(const bend of [0,.35,-.35,.7,-.7]){
    const a=angle+bend;
    const point={x:foe.x+Math.cos(a)*side*reach,y:foe.y+Math.sin(a)*side*reach};
    if(safeLanding(world,foe,point) && taken.every(other=>Math.hypot(point.x-other.x,point.y-other.y)>=2.7)) return point;
  }
  const room=world.arena();
  if(!room) return {x:foe.x+Math.cos(angle)*side*1.35,y:foe.y+Math.sin(angle)*side*1.35};
  const [west,north,east,south]=room.bounds;
  return {x:clamp(foe.x+Math.cos(angle)*side*1.35,west+.6,east-.6),y:clamp(foe.y+Math.sin(angle)*side*1.35,north+.6,south-.6)};
}

function splitMother(combat,foe){
  const {game}=combat,{world}=game;
  const hp=Math.ceil(foe.hp/2),angle=facing(foe,game.player)+Math.PI/2;
  const points=[];
  for(const side of [-1,1]){
    const point=splitPoint(world,foe,angle,side,points);
    points.push(point);
    game.foes.push({...foe,x:point.x,y:point.y,hp,maxHp:hp,rewardHp:foe.rewardHp*.5,half:true,tearTime:0,
      speed:foe.speed*1.6,recovery:side<0?.35:.85,intent:null,hop:0,turn:facing(foe,game.player),
      flank:side,lane:side});
  }
  game.foes=game.foes.filter(actor=>actor!==foe);
  game.audio.play('rootSlam');
  game.ui.notify('Die Madenmutter ist geteilt · Beide Hälften greifen an');
}

export function spitMaggots(combat,foe,intent){
  const {game}=combat,{world}=game;
  const count=foe.half?3:2;
  const existing=game.foes.filter(actor=>actor.kind==='maggot' && actor.hp>0).length;
  for(let i=0;i<Math.min(count,12-existing);i++){
    const angle=(i-1)*1.8;
    const x=clamp(intent.x+Math.cos(angle)*(1+i*.36),-12,12);
    const y=clamp(intent.y+Math.sin(angle)*(1+i*.36),-12,12);
    const landing=safeLanding(world,foe,{x,y})?{x,y}:safeLanding(world,foe,intent)?{x:intent.x,y:intent.y}:{x:foe.x,y:foe.y};
    const maggot=world.spawnFoe({kind:'maggot',x:foe.x,y:foe.y,hp:39,damage:16,speed:2.7},.3);
    maggot.air={x:foe.x,y:foe.y,landing,age:0};
    maggot.hop=1;
    game.foes.push(maggot);
  }
  game.audio.play('spit');
}

export function hurtDepthFoe(game,foe,damage){
  if(foe.kind==='grubMother' && foe.asleep){
    if(!foe.wakeTime){
      foe.wakeFast=game.world.bossAttempts.has('grub-mother');
      game.world.bossAttempts.add('grub-mother');
      foe.wakeTime=game.time;
      foe.wakeAge=0;
      foe.alert=true;
      foe.wokeSpit=false;
      game.world.openFight=foe.bossId;
      game.world.openSeen.add(foe.bossId);
      game.audio.playAt('spit',foe,12);
      game.ui.showEncounter('arrival',foe,game.area().name);
      game.ui.notify('Die Madenmutter wacht auf');
    }
  }
  if(foe.tearTime || foe.collapseTime || foe.air) return false;
  if(foe.kind==='grubMother' && !foe.half && foe.hp-damage<=foe.maxHp*.5){
    foe.hp=Math.ceil(foe.maxHp*.5);
    foe.tearTime=1.2;
    foe.intent=null;
    foe.hop=1;
    game.ui.notify('Die Madenmutter reißt auf');
    return false;
  }
  if(foe.kind==='boneCrawler' && !foe.rebuilt && foe.hp<=damage){
    foe.hp=1;foe.rebuilt=true;foe.collapseTime=1.65;foe.intent=null;
    return false;
  }
  return true;
}

export function updateDepthFoe(combat,foe,dt){
  const {game}=combat,{world}=game;
  if(foe.kind==='grubMother' && foe.asleep){
    const target=combat.enemyTarget(foe);
    foe.turn=facing(foe,target);
    if(foe.wakeTime){
      const duration=foe.wakeFast?.65:1.45;
      foe.wakeAge=(foe.wakeAge??0)+dt;
      if(foe.wakeAge>=duration*.45 && !foe.wokeSpit){
        foe.wokeSpit=true;
        spitMaggots(combat,foe,target);
      }
      if(foe.wakeAge>=duration){
        foe.asleep=false;
        foe.alert=true;
        foe.depthAttacks=0;
        foe.recovery=.35;
      }
    }
    return;
  }
  if(foe.wallHole){
    if(foe.burrowing!=null && foe.burrowing<1.05){
      foe.burrowing+=dt;
      foe.turn=facing(foe,game.player);
      if(foe.burrowing>=1.05) foe.burrowing=null;
      return;
    }
    if(foe.retreating){
      foe.turn=facing(foe,foe.wallHole);
      world.move(foe,foe.turn,dt*foe.speed*1.15);
      if(distance(foe,foe.wallHole)<.5){
        game.foes=game.foes.filter(actor=>actor!==foe);
        game.ui.updateEncounterBar?.();
      }
      return;
    }
    if((foe.depthAttacks??0)>=2 && !foe.intent && foe.recovery<=0 && foe.hp>foe.maxHp*.5){
      foe.retreating=true;
      return;
    }
  }
  if(foe.collapseTime){
    foe.collapseTime=Math.max(0,foe.collapseTime-dt);
    if(!foe.collapseTime) foe.hp=Math.ceil(foe.maxHp*.42);
    return;
  }
  if(foe.tearTime){
    foe.tearTime=Math.max(0,foe.tearTime-dt);
    if(!foe.tearTime) splitMother(combat,foe);
    return;
  }
  if(foe.air){
    const air=foe.air,t=clamp((air.age+=dt)/.59,0,1);
    foe.x=air.x+(air.landing.x-air.x)*t;foe.y=air.y+(air.landing.y-air.y)*t;
    foe.elevation=world.groundHeight(foe.x,foe.y);
    if(t===1){foe.air=null;foe.hop=0;}
    return;
  }
  if(foe.kind==='grubMother' && foe.half){
    for(const other of game.foes){
      if(other===foe || !other.half || other.kind!=='grubMother' || other.hp<=0) continue;
      const gap=distance(foe,other),min=2.55;
      if(gap>=min || gap===0) continue;
      const push=(min-gap)*.5;
      const a=facing(other,foe);
      const move=(actor,dir,amount)=>{
        const nx=actor.x+Math.cos(dir)*amount,ny=actor.y+Math.sin(dir)*amount;
        if(!world.blocked(nx,ny)){actor.x=nx;actor.y=ny;}
      };
      move(foe,a,push);
      move(other,a+Math.PI,push);
    }
  }
  const target=combat.enemyTarget(foe),spec=moves[foe.kind],gap=distance(foe,target);
  if(gap<6.2) foe.alert=true;
  if(!foe.alert) return;
  foe.turn=facing(foe,target);
  if(foe.intent){
    const intent=foe.intent;
    intent.age+=dt;
    if(intent.age<intent.duration) return;
    foe.intent=null;
    foe.recovery=spec.recovery*(foe.half?.63:1);
    foe.opening=foe.recovery+.15;
    if(intent.spit){spitMaggots(combat,foe,intent);return;}
    if(intent.emerge) world.move(foe,facing(foe,intent),Math.min(3.2,distance(foe,intent)));
    for(const victim of combat.defenders()){
      if(distance(victim,intent)>intent.radius) continue;
      if(combat.enemyHit(victim,foe.damage,'#d7ad93',facing(victim,foe),intent.name) &&
         foe.kind==='sporeling' && victim===game.player) combat.sporeSlow=3.25;
    }
    game.audio.play(foe.boss?'rootSlam':'land');
    return;
  }
  if(foe.recovery>0){foe.recovery-=dt;return;}
  const approach=foe.half && Math.abs(foe.flank??1)===1 ? {...target,
    x:target.x+Math.cos(facing(foe,target)+Math.PI/2)*(foe.flank*1.15),
    y:target.y+Math.sin(facing(foe,target)+Math.PI/2)*(foe.flank*1.15)} : target;
  const approachGap=distance(foe,approach);
  if(approachGap>spec.reach){
    world.move(foe,facing(foe,approach),dt*foe.speed);
    return;
  }
  foe.depthAttacks=(foe.depthAttacks??0)+1;
  const spit=foe.boss && foe.depthAttacks%(foe.half?2:3)===0;
  foe.intent={x:approach.x,y:approach.y,age:0,duration:spit?1.12:spec.windup*(foe.half?.78:1),
    radius:spec.radius,name:spit?'Madenwurf':spec.name,spit,emerge:['digger','worm','grubMother'].includes(foe.kind)};
  game.audio.play(foe.boss?'rootCharge':'rush',.55);
}

export function drawDepthFoe(art,actor){
  const {intent,kind}=actor,turn=actor.turn??0;
  const tell=intent?clamp(intent.age/intent.duration,0,1):0;
  const pose=intent?'windup':actor.opening>0?'strike':'idle';
  if(kind==='digger') art.digger(actor,{turn,burrow:intent?Math.sin(tell*Math.PI)*.8:0,pose});
  if(kind==='worm'){
    const rising=actor.burrowing!=null?clamp(actor.burrowing/1.05,0,1):null;
    const sinking=actor.retreating?clamp(1-distance(actor,actor.wallHole)/1.2,0,1):0;
    art.worm(actor,{turn,emerge:rising!=null?Math.sin(rising*Math.PI)*.9+.05:sinking>0?.9*(1-sinking)+.05:intent?tell:actor.opening>0?.55:0,
      bite:actor.opening>0?1:0,size:actor.wallHole?.85:1});
  }
  if(kind==='sporeling') art.sporeling(actor,{turn,puff:intent?tell:actor.opening>0?.85:0});
  if(kind==='batSwarm') art.batSwarm(actor,{count:7});
  if(kind==='boneCrawler') art.boneCrawler(actor,{turn,collapse:actor.collapseTime?Math.min(1,actor.collapseTime):0});
  if(kind==='maggot') art.maggot(actor,{turn,flying:actor.air?Math.sin(Math.PI*actor.air.age/.59):0});
  if(kind==='grubMother'){
    const wake=actor.asleep&&actor.wakeTime?clamp((actor.wakeAge??0)/(actor.wakeFast?.65:1.45),0,1):0;
    art.grubMother(actor,{turn,pose,phase2:actor.half,half:actor.half,
      size:actor.half?1.35:1.9,spit:intent?.spit?tell:actor.wokeSpit&&actor.asleep?Math.max(0,1-wake*1.6):0,
      tear:actor.tearTime?1-actor.tearTime/1.2:0,sleep:actor.asleep?1-wake*.85:0,wake,coil:actor.asleep?1-wake:0});
  }
}
