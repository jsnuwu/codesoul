import { clamp, distance, facing } from '../../core/math.js';
import { mapRadius } from '../../config/data.js';

const allowedAreas=new Set(['meadow','ford','ashenwatch']);

export function banditEligible(area,profile,world){
  return Boolean(area && allowedAreas.has(area.id) && !area.depth && profile.coins>=40 &&
    !world.arena() && !world.memory && !world.openFight);
}

export function updateBandit(combat,foe,dt){
  const {game}=combat,{world}=game;
  if(foe.kind!=='bandit') return false;
  const target=combat.enemyTarget(foe);
  const gap=distance(foe,target);
  foe.step=Math.max(0,(foe.step||0)-dt*4);
  foe.flash=Math.max(0,(foe.flash||0)-dt);

  if(foe.banditMode==='escape'){
    foe.escapeAge=(foe.escapeAge||0)+dt;
    if(foe.hp<=foe.maxHp*.3){
      foe.banditMode='escape';
      foe.escapeAge=0;
      game.ui.notify('Der Bandit versucht zu fliehen');
      return true;
    }
    if(foe.escapeAge>4 && foe.escapeAge<5.2) foe.stumble=.55;
    foe.stumble=Math.max(0,(foe.stumble||0)-dt);
    if(foe.banditRoll>0){
      foe.banditRoll-=dt;
      world.move(foe,foe.banditRollAngle,dt*foe.speed*1.55);
      foe.step=1;
      return true;
    }
    if(!foe.escapeTarget || Math.hypot(foe.escapeTarget.x-foe.x,foe.escapeTarget.y-foe.y)<.55){
      const candidates=[
        {x:-mapRadius+1,y:foe.y},{x:mapRadius-1,y:foe.y},
        {x:foe.x,y:-mapRadius+1},{x:foe.x,y:mapRadius-1}
      ].map(point=>({...point,d:distance(point,foe)})).sort((a,b)=>b.d-a.d);
      foe.escapeTarget=candidates.find(point=>!world.blocked(point.x,point.y))??candidates[0];
    }
    if(foe.escapeAge>1.7 && foe.escapeAge<4 && gap<2.35 && !foe.rollUsed){
      foe.rollUsed=true;
      foe.banditRoll=.28;
      foe.banditRollAngle=facing(foe,target)+Math.PI*.65;
    }
    const speed=foe.escapeAge>4?(foe.stumble?.72:.55):(gap<2.2?.82:1);
    if(!world.blocked(foe.escapeTarget.x,foe.escapeTarget.y))
      world.move(foe,facing(foe,foe.escapeTarget),dt*foe.speed*speed*(foe.stumble?.35:1));
    foe.step=1;
    return true;
  }

  if(foe.hp<=foe.maxHp*.3){
    foe.banditMode='escape';
    foe.escapeAge=0;
    foe.escapeTarget=null;
    game.ui.notify('Der Bandit ist verwundet und flieht erneut');
    return true;
  }
  foe.shadowCooldown=Math.max(0,(foe.shadowCooldown||0)-dt);
  if(foe.shadowPhase){
    foe.shadowAge=(foe.shadowAge||0)+dt;
    if(foe.shadowPhase==='fade'){
      foe.vanish=clamp(foe.shadowAge/.35,0,1);
      if(foe.shadowAge>=.35){
        foe.shadowPhase='invisible';
        foe.shadowAge=0;
        foe.vanish=1;
      }
    }else if(foe.shadowPhase==='invisible'){
      foe.vanish=1;
      const behind=facing(target,foe)+Math.PI;
      const point={x:target.x+Math.cos(behind)*1.15,y:target.y+Math.sin(behind)*1.15};
      if(!world.blocked(point.x,point.y)){foe.x=point.x;foe.y=point.y;}
      if(foe.shadowAge>=1.15){
        foe.shadowPhase='reveal';
        foe.shadowAge=0;
        foe.vanish=0;
        foe.windup=.4;
        foe.windupLength=.4;
        foe.attackDirection=facing(foe,target);
        game.ui.notify('Schattenstich · Ausrollen oder von hinten blocken');
        game.audio.play('wardCounter');
      }
    }else if(foe.shadowPhase==='reveal'){
      foe.vanish=0;
      foe.windup=Math.max(0,(foe.windup||0)-dt);
      if(foe.shadowAge>=.4){
        foe.shadowPhase=null;
        foe.shadowAge=0;
        foe.shadowCooldown=10;
        foe.vanish=0;
        const back=facing(target,foe);
        if(game.roll){
          foe.recovery=.75;
          foe.opening=foe.recovery+.15;
        }else if(game.equipped().block){
          foe.recovery=.65;
          foe.opening=foe.recovery+.12;
          game.ui.notify('Schattenstich geblockt · Bandit offen');
        }else{
          combat.hurt(target,Math.round(game.maxLife()*.75),'#d8b6ff',back,'Schattenstich');
        }
      }
    }
    return true;
  }

  if(foe.shadowCooldown<=0 && gap<7){
    foe.shadowPhase='fade';
    foe.shadowAge=0;
    foe.shadowCooldown=10;
    foe.vanish=.1;
    foe.alert=true;
    return true;
  }

  foe.sandCooldown=Math.max(0,(foe.sandCooldown||0)-dt);
  foe.attackCooldown=Math.max(0,(foe.attackCooldown||0)-dt);
  foe.jumpCooldown=Math.max(0,(foe.jumpCooldown||0)-dt);
  foe.dodgeCooldown=Math.max(0,(foe.dodgeCooldown||0)-dt);

  if(foe.sandCooldown<=0 && gap<4.5){
    foe.sandCooldown=7;
    game.banditSandUntil=game.time+.8;
    game.ui.notify('Sand geworfen · Bewegung verlangsamt');
  }
  if(foe.dodgeCooldown<=0 && gap<2.1){
    foe.dodgeCooldown=7;
    world.move(foe,facing(target,foe)+Math.PI,dt*foe.speed*4.2);
    foe.recovery=.42;
    foe.step=1;
    return true;
  }
  if(foe.jumpCooldown<=0 && gap>2.2 && gap<5.2){
    foe.jumpCooldown=6;
    foe.windup=.68;
    foe.windupLength=.68;
    foe.attackDirection=facing(foe,target);
    foe.banditJump=true;
    foe.jumpConnected=false;
    return true;
  }
  if(foe.windup>0){
    foe.windup-=dt;
    foe.attackDirection=facing(foe,target);
    if(foe.windup<=0){
      if(foe.banditJump){
        foe.banditJump=false;
        foe.lunge=.38;
        foe.attackDirection=facing(foe,target);
      }else if(foe.attackHits){
        foe.attackHits--;
        combat.enemyHit(target,foe.damage,'#ff8368',facing(target,foe),'Dolchhieb des Banditen');
        foe.windup=foe.attackHits?.22:0;
      }
      if(!foe.banditJump && !foe.attackHits){
        foe.recovery=.72;
        foe.opening=foe.recovery+.12;
      }
    }
    return true;
  }
  if(foe.lunge>0){
    world.move(foe,foe.attackDirection,dt*foe.speed*3.4);
    foe.lunge-=dt;
    if(!foe.jumpConnected && distance(foe,target)<1.05){
      foe.jumpConnected=true;
      combat.enemyHit(target,Math.round(foe.damage*1.15),'#ff8368',facing(target,foe),'Sprungstich des Banditen');
    }
    if(foe.lunge<=0){
      foe.recovery=.88;
      foe.opening=1.0;
    }
    return true;
  }
  if(foe.recovery>0){
    foe.recovery=Math.max(0,foe.recovery-dt);
    return true;
  }
  if(gap>1.8){
    world.move(foe,facing(foe,target),dt*foe.speed);
    foe.step=1;
  }else if(foe.attackCooldown<=0){
    foe.attackCooldown=1.35;
    foe.windup=.48;
    foe.windupLength=.48;
    foe.attackHits=2;
    foe.attackDirection=facing(foe,target);
  }
  return true;
}

export class BanditManager {
  constructor(game){
    this.game=game;
    this.resetVisit();
  }
  resetVisit(){
    this.spawned=false;
    this.timer=9+Math.random()*8;
    this.stolen=0;
    this.recovered=0;
  }
  update(dt){
    const {game}=this,{world}=game,area=game.area();
    if(!game.active || game.ui.menuType || world.memory || world.openFight || world.arenaFight) return;
    const alive=game.foes.find(foe=>foe.kind==='bandit'&&foe.hp>0);
    if(alive){
      if(alive.banditMode==='escape' && (alive.escapeAge||0)>=15){
        game.foes=game.foes.filter(foe=>foe!==alive);
        game.ui.notify('Der Bandit ist mit den Talern entkommen');
        game.audio.play('loss');
        game.ui.updateEncounterBar?.();
      }
      return;
    }
    if(this.spawned || !banditEligible(area,game.profile,world)) return;
    this.timer-=dt;
    if(this.timer>0) return;
    const behind=game.aim+Math.PI;
    const candidate={
      x:clamp(game.player.x+Math.cos(behind)*6,-mapRadius+1,mapRadius-1),
      y:clamp(game.player.y+Math.sin(behind)*6,-mapRadius+1,mapRadius-1)
    };
    if(world.blocked(candidate.x,candidate.y)) return;
    const stolen=Math.floor(game.profile.coins*.5);
    game.profile.coins-=stolen;
    game.saveProfile();
    const bandit=world.spawnFoe({
      kind:'bandit',name:'Vermummter Bandit',x:candidate.x,y:candidate.y,
      hp:68,damage:12,speed:2.25
    },.35);
    Object.assign(bandit,{
      banditMode:'escape',stolenCoins:stolen,escapeAge:0,escapeTarget:null,
      rollUsed:false,shadowCooldown:10,alert:true,elevation:world.groundHeight(candidate.x,candidate.y)
    });
    game.foes.push(bandit);
    this.spawned=true;
    this.stolen+=stolen;
    game.ui.notify('Bandit raubt '+stolen+' Taler · Sprinten und einholen');
    game.audio.playAt?.('loss',bandit,10);
    game.ui.updateEncounterBar?.();
  }
}
