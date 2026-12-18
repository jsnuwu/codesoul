import { mapLimit, spiderQueen } from '../../config/data.js';
import { angleDelta, clamp, distance, facing } from '../../core/math.js';

const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export const queenSize=2.12;
const legLife=156,bodyLife=540,broodLife=44,broodCount=12;
const moves={
  leg:{name:'Beinschlag',windup:.91,recovery:1.04,reach:4.15},
  web:{name:'Netzwurf',windup:.99,recovery:1.2,reach:8.6},
  poison:{name:'Brutgift',windup:1.35,recovery:1.48,reach:9.1,radius:4.45}
};

export const queenTime=game=>quiet?.matches?0:game.time;

export function queenLegPath(index,{step,limp,lunge,rear}){
  const side=index<4?-1:1,row=index%4;
  const base=[.34-row*.2,side*.2,.62];
  const phase=step+index*1.7+(side>0?Math.PI:0);
  const swing=Math.sin(phase)*.16,lift=Math.max(0,Math.sin(phase))*.12;
  const reach=row===0?lunge*.55:0,raise=row===0?rear*.7:0;
  const knee=[base[0]+(.35-row*.2)+swing*.5+reach*.6,side*(.78+row*.06),1.15+lift+raise*.6-limp*.12];
  const foot=[base[0]+(.75-row*.42)+swing+reach,side*(1.28+row*.08),.02+lift*.4+raise];
  return {base,knee,foot};
}

export function queenAttackHits(attack,point){
  return attack.kind==='leg'?
    distance(attack,point)<attack.reach && Math.abs(angleDelta(facing(attack,point),attack.angle))<.88:
    distance(attack,point)<attack.radius;
}

export class SpiderQueenEncounter {
  constructor(game){
    this.game=game;
    this.attempted=false;
    this.reset();
  }

  reset(){
    this.actor=null;
    this.web=null;
    this.fields=[];
    this.debris=[];
    this.sprays=[];
    this.webGrace=0;
  }

  begin(actor,duration){
    const {game}=this;
    this.actor=actor;
    Object.assign(actor,{legs:Array(8).fill(legLife),legFlash:Array(8).fill(0),bodyHp:bodyLife,turn:facing(actor,game.player),
      phase:duration?'assemble':'legs',phaseAt:game.time,duration,alert:!duration,
      emerging:Boolean(duration),patternIndex:0,recovery:.64});
    actor.hp=actor.maxHp=8*legLife+bodyLife+broodLife*broodCount;
    return actor;
  }

  approach(){
    const {game}=this;
    if(game.area().id==='webwood' && !this.actor && !game.world.memory &&
       !game.profile.defeatedBosses.includes(spiderQueen.bossId)) return {id:'webwood-east',x:5.25,y:1.1};
    return null;
  }

  updateEntrance(){
    const {game}=this,approach=this.approach();
    if(approach && game.player.x>4){
      const actor=this.begin(game.world.spawnFoe(spiderQueen,0),this.attempted || quiet?.matches?.9:2.8);
      this.attempted=true;
      game.foes.push(actor);
      game.profile.checkpoint='webwood';
      game.profile.bossRest=null;
      game.saveProfile();
      game.audio.playAt('rootCharge',actor,12);
    }
    const actor=this.actor;
    if(actor?.phase!=='assemble' || game.time-actor.phaseAt<actor.duration) return null;
    Object.assign(actor,{phase:'legs',phaseAt:game.time,emerging:false,alert:true});
    game.audio.playAt('spiderScare',actor,12);
    game.ui.notify('Spinnenkönigin · Weiche aus und trenne die acht Beine ab');
    return actor;
  }

  pose(actor){
    if(actor.intent?.kind==='leg') return 'windup';
    if(actor.strikeUntil>this.game.time) return 'attack';
    if(actor.walkUntil>this.game.time) return 'walk';
    return 'idle';
  }

  legSpots(actor,all=false){
    const pose=this.pose(actor);
    const step=queenTime(this.game)*(pose==='walk'?7:1.2);
    const limp=actor.legs.filter(hp=>!hp).length/8;
    const c=Math.cos(actor.turn),s=Math.sin(actor.turn);
    return actor.legs.flatMap((hp,index)=>{
      if(!hp && !all) return [];
      const {knee,foot}=queenLegPath(index,{step,limp,lunge:Number(pose==='attack'),rear:Number(pose==='windup')});
      const place=([u,v,h])=>({x:actor.x+(u*c-v*s)*queenSize,y:actor.y+(u*s+v*c)*queenSize,
        z:actor.elevation+h*queenSize,index,hp});
      return [place(knee),place(foot)];
    });
  }

  meleePoint(actor,from,aim,reach,arc){
    if(actor.emerging || !['legs','body'].includes(actor.phase)) return null;
    const points=actor.phase==='legs'?[...this.legSpots(actor),actor]:[actor];
    return points.filter(point=>distance(from,point)<reach && Math.abs(angleDelta(facing(from,point),aim))<arc)
      .sort((a,b)=>Math.abs(angleDelta(facing(from,a),aim))*1.6+distance(from,a)-
        Math.abs(angleDelta(facing(from,b),aim))*1.6-distance(from,b))[0]??null;
  }

  arrowPoint(actor,shot){
    if(actor.emerging || !['legs','body'].includes(actor.phase)) return null;
    const leg=this.legSpots(actor).sort((a,b)=>distance(a,shot)-distance(b,shot))[0];
    return leg && distance(leg,shot)<.42?leg:distance(actor,shot)<.78?actor:null;
  }

  damage(actor,damage,impact,sound){
    if(actor.emerging || !['legs','body'].includes(actor.phase) || damage<=0) return;
    const {game}=this;
    const point=impact??actor;
    let count=7;
    if(actor.phase==='legs' && Number.isInteger(point.index) && actor.legs[point.index]>0){
      const index=point.index;
      actor.legs[index]=Math.max(0,actor.legs[index]-damage);
      actor.legFlash[index]=game.time+.18;
      if(!actor.legs[index]){
        count=23;
        const turn=facing(actor,point);
        this.debris.push({x:point.x,y:point.y,turn,started:game.time,
          fallHeight:Math.max(.45,point.z-game.world.groundHeight(point.x,point.y))});
        game.audio.playAt('beetleScuff',point,10);
        if(!actor.legs.some(Boolean)){
          Object.assign(actor,{phase:'body',phaseAt:game.time,intent:null,recovery:.96});
          game.ui.notify('Der Körper liegt frei');
        }else if(actor.intent?.leg===index){
          Object.assign(actor,{intent:null,recovery:.55});
        }
      }
    }else{
      const amount=actor.phase==='body'?damage:Math.max(1,Math.floor(damage*.16));
      actor.bodyHp=Math.max(actor.phase==='body'?0:Math.ceil(bodyLife*.42),actor.bodyHp-amount);
      actor.flash=.18;
      if(!actor.bodyHp){
        Object.assign(actor,{phase:'burst',phaseAt:game.time,intent:null});
        if(game.lockedTarget===actor) game.lockedTarget=null;
        this.fields=[];
        this.web=null;
      }
    }
    actor.hp=actor.legs.reduce((sum,hp)=>sum+hp,actor.bodyHp)+broodCount*broodLife;
    if(this.sprays.length>=18) this.sprays.shift();
    this.sprays.push({point:[point.x,point.y,point.z??actor.elevation+.8],count,started:game.time});
    if(sound) game.audio.playAt('land',point,9);
    game.ui.updateEncounterBar();
  }

  updateActor(actor,dt){
    const {game}=this;
    actor.flash=Math.max(0,actor.flash-dt);
    if(actor.phase==='burst'){
      if(game.time-actor.phaseAt>=.82) this.releaseBrood(actor);
      return;
    }
    if(!['legs','body'].includes(actor.phase)) return;
    const target=game.player;
    if(actor.intent){
      const attack=actor.intent;
      attack.age+=dt;
      if(attack.age<attack.duration) return;
      actor.intent=null;
      actor.recovery=moves[attack.kind].recovery;
      actor.opening=actor.recovery;
      this.execute(actor,attack);
      return;
    }
    actor.recovery=Math.max(0,actor.recovery-dt);
    actor.opening=actor.recovery;
    if(actor.recovery>0) return;
    const legs=actor.legs.filter(Boolean).length;
    const gap=distance(actor,target);
    actor.turn=facing(actor,target);
    if(legs && gap>4.1){
      game.world.move(actor,actor.turn,dt*actor.speed*(.34+legs*.0825));
      actor.elevation=game.world.groundHeight(actor.x,actor.y);
      actor.walkUntil=game.time+.1;
      return;
    }
    if(gap>10) return;
    const front=[0,4].filter(i=>actor.legs[i]>0);
    const pattern=front.length?['leg','web','leg','poison']:['web','poison'];
    const kind=pattern[actor.patternIndex++%pattern.length];
    const move=moves[kind];
    const origin=kind==='leg'?actor:target;
    actor.intent={kind,name:move.name,x:origin.x,y:origin.y,angle:actor.turn,
      reach:move.reach,radius:move.radius??1.32,age:0,duration:move.windup,leg:front[0]};
    game.audio.playAt(kind==='leg'?'rootCharge':'spit',actor,12);
  }

  execute(actor,attack){
    const {game}=this;
    if(attack.kind==='leg'){
      actor.strikeUntil=game.time+.25;
      for(const victim of game.combat.defenders()){
        if(queenAttackHits(attack,victim))
          game.combat.enemyHit(victim,spiderQueen.damage,'#df9f9e',facing(victim,actor),attack.name);
      }
      game.audio.playAt('rootSlam',actor,12);
    }else if(attack.kind==='web'){
      this.web={x:actor.x,y:actor.y,from:{x:actor.x,y:actor.y},to:{x:attack.x,y:attack.y},age:0};
    }else{
      this.fields.push({kind:'poison',x:attack.x,y:attack.y,radius:attack.radius,until:game.time+5,nextTick:game.time});
    }
  }

  releaseBrood(actor){
    const {game}=this,{world}=game;
    Object.assign(actor,{phase:'brood',phaseAt:game.time});
    for(let i=0;i<broodCount;i++){
      const angle=i*2.399,radius=.9+(i%4)*.43;
      const x=clamp(actor.x+Math.cos(angle)*radius,-mapLimit+.25,mapLimit-.25);
      const y=clamp(actor.y+Math.sin(angle)*radius,-mapLimit+.25,mapLimit-.25);
      const spot=world.blocked(x,y)?actor:{x,y};
      const child=world.spawnFoe({kind:'spider',small:true,creepy:true,queenBrood:true,
        x:spot.x,y:spot.y,hp:broodLife,damage:13,speed:2.9},.12+(i%5)*.11);
      Object.assign(child,{hp:broodLife,maxHp:broodLife,alert:true});
      game.foes.push(child);
    }
    game.ui.notify('Die Brut strömt aus · Besiege alle kleinen Spinnen');
    game.audio.playAt('rootSlam',actor,12);
  }

  updateBrood(foe,dt){
    const {game}=this;
    const target=game.combat.enemyTarget(foe);
    const gap=distance(foe,target);
    const angle=facing(foe,target);
    foe.flash=Math.max(0,foe.flash-dt);
    if(foe.stagger>0){
      foe.stagger=Math.max(0,foe.stagger-dt);
      return;
    }
    if(foe.windup>0){
      foe.windup=Math.max(0,foe.windup-dt);
      if(!foe.windup){
        if(gap<1.38) game.combat.enemyHit(target,13,'#abc670',facing(target,foe),'Biss der Spinnenbrut');
        foe.recovery=1.1;
      }
    }else if(foe.recovery>0) foe.recovery=Math.max(0,foe.recovery-dt);
    else if(gap<1.02){
      foe.windup=.54;
      foe.attackDirection=angle;
    }else{
      game.world.move(foe,angle,foe.speed*dt);
      foe.elevation=game.world.groundHeight(foe.x,foe.y);
      foe.step=1;
    }
  }

  settleBrood(){
    if(this.actor?.phase!=='brood') return;
    this.actor.hp=this.game.foes.reduce((sum,foe)=>sum+(foe.queenBrood?foe.hp:0),0);
    this.game.ui.updateEncounterBar();
  }

  updateFields(dt){
    if(!this.actor) return;
    const {game}=this;
    this.sprays=this.sprays.filter(spray=>game.time-spray.started<.75);
    if(this.web){
      const web=this.web;
      const t=clamp((web.age+=dt)/.49,0,1);
      const next={x:web.from.x+(web.to.x-web.from.x)*t,y:web.from.y+(web.to.y-web.from.y)*t};
      const blocked=game.world.blocked(next.x,next.y);
      if(!blocked) Object.assign(web,next);
      if(blocked || t>=1){
        this.fields.push({kind:'web',x:web.x,y:web.y,radius:1.62,until:game.time+4.4});
        this.web=null;
      }
    }
    this.fields=this.fields.filter(field=>game.time<field.until);
    if(game.roll>0) this.webGrace=game.time+.52;
    for(const field of this.fields){
      if(field.kind!=='poison' || field.nextTick>game.time) continue;
      field.nextTick=game.time+.72;
      for(const victim of game.combat.defenders()) if(distance(field,victim)<field.radius)
        game.combat.enemyHit(victim,9,'#a4bf52',undefined,'Gift der Spinnenkönigin');
    }
  }

  webbed(point){
    return this.game.time>=this.webGrace && this.fields.some(field=>field.kind==='web' && distance(field,point)<field.radius);
  }
}
