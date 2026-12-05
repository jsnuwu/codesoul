import { enemyMoves, weapons, armorItems, rollDuration, abilitySpecs, potions, talents, glyphs, mapLimit } from "./data.js";
import { facing, distance, angleDelta } from "./math.js";

export class Combat {
  constructor(game) {
    this.game = game;
    this.swingWeapon = "blade";
    this.swingSide = 1;
    this.nextSide = 1;
    this.wardTime = 0;
    this.projectiles = [];
    this.sprinting = false;
    this.usingItem = null;
    this.smokeTime = 0;
    this.emptyCans = [];
    this.sprintDelay = 0;
    this.resetAbilities();
  }

  resetAbilities() {
    this.cooldowns=Object.fromEntries(Object.keys(abilitySpecs).map(id=>[id,0]));
    this.pulseWave=null;
    this.riftCast=null;
    this.riftWake=null;
  }

  updateRift(dt) {
    const {game}=this;
    const spec=abilitySpecs.rift;
    if(this.riftCast){
      this.riftCast.age+=dt;
      if(this.riftCast.age>=spec.charge){
        dt=this.riftCast.age-spec.charge;
        const {angle}=this.riftCast;
        const {x,y,elevation}=game.player;
        const c=Math.cos(angle),s=Math.sin(angle);
        let reach=.18;
        for(;reach<spec.reach;reach+=.18){
          const u=x+c*reach,v=y+s*reach;
          if(Math.abs(u)>mapLimit||Math.abs(v)>mapLimit||game.world.blocked(u,v)) break;
        }
        this.riftWake={x,y,z:elevation,angle,reach,age:0,hit:new Set()};
        this.riftCast=null;
        game.audio.play('riftBlast');
      }
    }
    const wake=this.riftWake;
    if(!wake) return;
    wake.age+=dt;
    if(wake.age>.69){this.riftWake=null;return;}
    if(wake.age>.24) return;
    const c=Math.cos(wake.angle),s=Math.sin(wake.angle);
    const waveEnd=wake.reach*Math.min(1,wake.age/.15);
    let landed=false;
    for(const foe of game.foes){
      if(foe.hop||wake.hit.has(foe)) continue;
      const x=foe.x-wake.x,y=foe.y-wake.y;
      const along=x*c+y*s,across=y*c-x*s;
      if(along<0||along>waveEnd||Math.abs(across)>spec.width) continue;
      wake.hit.add(foe);
      this.hurt(foe,spec.damage,'#ffb885');
      landed=true;
    }
    if(landed) this.resolveDefeated();
  }

  cyclePotion() {
    const game = this.game;
    game.profile.potion=game.profile.potion==='heal'?'focus':'heal';
    game.saveProfile();
  }

  usePotion() {
    const game = this.game;
    const ui = game.ui;
    if(!game.active || ui.menuType || game.roll || game.attack || this.usingItem || this.riftCast) return;
    const id=game.profile.potion;
    if(!game.profile.stock[id]){ui.notify(id==='heal'?'Kein Heiltrank übrig':'Kein Ausdauertrank übrig');return;}
    if(id==='heal'?game.player.hp>=game.maxLife():game.stamina>=game.maxEnergy()){
      ui.notify(id==='heal'?'Leben bereits voll':'Ausdauer bereits voll');
      return;
    }
    this.usingItem={id,elapsed:0,committed:false};
  }

  updateItem(dt) {
    this.smokeTime=Math.max(0,this.smokeTime-dt);
    const use=this.usingItem;
    if(!use) return;
    const {game}=this;
    const item=potions[use.id];
    use.elapsed+=dt;
    if(!use.committed && use.elapsed>=item.commit){
      use.committed=true;
      const amount=item.amount*(game.profile.talents.includes('tonic')?1.5:1);
      if(use.id==='heal'){
        game.player.hp=Math.min(game.maxLife(),game.player.hp+amount);
        this.smokeTime=3.5;
      } else {
        game.stamina=Math.min(game.maxEnergy(),game.stamina+amount);
      }
      game.profile.stock[use.id]--;
      game.audio.play(use.id==='heal'?'light':'drink');
      game.saveProfile();
    }
    if(use.elapsed>=item.duration) this.finishItem();
  }

  finishItem() {
    const use=this.usingItem;
    this.usingItem=null;
    if(use?.id!=='focus' || !use.committed) return;
    const {aim,player,time}=this.game;
    const forwardX=Math.cos(aim), forwardY=Math.sin(aim);
    this.emptyCans.push({
      x:player.x+.20*forwardX-.23*forwardY,
      y:player.y+.20*forwardY+.23*forwardX,
      height:player.elevation+.69,time,angle:aim+.91
    });
    if(this.emptyCans.length>20) this.emptyCans.shift();
    this.game.audio.play('can',.43);
  }

  strike() {
    const game = this.game;
    const combat = this;
    const ui = game.ui;
    const unarmed=game.profile.weapon==='fists';
    const alternate=unarmed || Boolean(game.profile.offhand && game.profile.talents.includes('dual'));
    const side=alternate?combat.nextSide:1;
    const id=side<0 && !unarmed?game.profile.offhand:game.profile.weapon;
    const weapon=weapons[id];
    if(!game.active || ui.menuType || game.stamina<weapon.cost || game.attack || game.roll || combat.usingItem || combat.riftCast) return;
    game.stamina-=weapon.cost;
    combat.swingWeapon=id;
    combat.swingSide=side;
    combat.nextSide=-side;
    game.attack=weapon.duration;
    game.audio.play('swing');
  }

  dodge() {
    const game = this.game;
    const ui = game.ui;
    const cost=game.profile.talents.includes('tumble')?20:27;
    if(!game.active || ui.menuType || game.stamina<cost || game.roll || game.attack || this.usingItem || this.riftCast) return;
    const dx=+game.keys.has('d')-game.keys.has('a');
    const dy=+game.keys.has('s')-game.keys.has('w');
    if(dx||dy) game.aim=Math.atan2(dy,dx)-Math.PI/4;
    game.stamina-=cost;
    game.roll=rollDuration;
    game.audio.play('roll');
  }

  hurt(actor, damage, color) {
    const game = this.game;
    const combat = this;
    if(actor===game.player){
      combat.finishItem();
      const protection=Object.values(game.profile.armor).reduce((sum,id)=>sum+(armorItems[id]?.guard||0),0);
      damage=Math.max(1,Math.round(damage*(1-protection)*(combat.wardTime>0?.48:1)));
    }
    actor.hp=Math.max(0,actor.hp-damage);
    game.audio.play(actor===game.player?'hurt':'hit');
    if(actor!==game.player && actor.hp>0){
      actor.alert=true;
      actor.postureMax=actor.boss?76:actor.small?33:actor.kind?38:54;
      actor.posture=(actor.posture||0)+damage*.8;
      actor.postureDelay=1.4;
      if(actor.posture>=actor.postureMax){
        actor.posture=0;
        actor.stagger=actor.boss?1.06:.68;
        actor.windup=actor.lunge=0;
        actor.recovery=.28;
        if(actor.boss) game.ui.notify('Haltung des Hüters gebrochen');
      }
    }
    actor.flash = .18;
    for(let i=0;i<20;i++){
      game.particles.push({x:actor.x,y:actor.y,z:(actor.elevation||0)+.8,dir:Math.random()*6.28,
        speed:1+Math.random()*4,age:.35+Math.random()*.4,color,glyph:glyphs[i%glyphs.length]});
    }
  }

  resolveDefeated() {
    const game = this.game;
    const ui = game.ui;
    const fallen=game.foes.find(foe=>foe.splits && !foe.hp);
    const defeated=game.foes.filter(foe=>!foe.hp);
    game.foes=game.foes.filter(foe=>foe.hp>0);
    if(defeated.length){
      const xp=defeated.reduce((sum,foe)=>sum+Math.round(foe.maxHp*.27),0);
      for(const foe of defeated){
        if(foe.bossId && !game.profile.defeatedBosses.includes(foe.bossId)){
          game.profile.defeatedBosses.push(foe.bossId);
        }
      }
      const advanced=game.gainExperience(xp);
      const defeatedBoss=defeated.find(foe=>foe.bossId);
      ui.notify(defeatedBoss?defeatedBoss.name+' besiegt':
        advanced?'Lvl '+game.profile.level+' erreicht':'+'+xp+' XP');
      if(game.profile.talents.includes('momentum')) game.stamina=Math.min(game.maxEnergy(),game.stamina+defeated.length*12);
    }
    if(fallen){
      const launch=facing(game.player,fallen);
      const hp=game.profile.area===2?54:34;
      game.foes.push(...Array.from({length:3},(_,i)=>({
        x:fallen.x,y:fallen.y,elevation:fallen.elevation,hp,maxHp:hp,
        damage:game.profile.area===2?17:11,speed:game.profile.area===2?2.65:2.15,
        flash:0,windup:0,recovery:.34+i*.19,small:true,variant:i,
        hop:.48,launch:launch+i*Math.PI*2/3
      })));
      ui.updateEncounterBar();
    }
    if(!game.foes.length && !game.profile.runCleared.includes(game.area().id)){
      game.profile.runCleared.push(game.area().id);
      const firstClear=!game.profile.cleared.includes(game.area().id);
      if(firstClear){
        game.profile.cleared.push(game.area().id);
        game.profile.points++;
      }
      ui.updateEncounterBar();
      game.saveProfile();
      if(!game.area().optional && game.runComplete()){
        ui.resultButton.textContent='Neuen Durchlauf starten';
        ui.resultButton.dataset.newRun='yes';
        ui.result.querySelector('h2').textContent='Der Schrein ist gesichert';
        ui.resultNote.textContent='Gegner, Kisten und Skilltree werden zurückgesetzt. Level und Ausrüstung bleiben erhalten.';
        ui.result.hidden=false;
        ui.exploreButton.hidden=false;
        game.active=false;
      } else {
        ui.notify(game.area().name+' gesichert'+(firstClear?' · +1 Talentpunkt':''));
      }
    }
  }

  useAbility(id) {
    const game = this.game;
    const ui = game.ui;
    const combat = this;
    if(!game.active || ui.menuType || game.attack || game.roll || combat.usingItem || combat.riftCast) return;
    const ability=abilitySpecs[id];
    if(!game.profile.talents.includes(id)){ui.notify(ability.name+' im Skilltree lernen');return;}
    if(combat.cooldowns[id]>0){ui.notify(ability.name+' · '+Math.ceil(combat.cooldowns[id])+' s');return;}
    if(game.stamina<ability.cost){ui.notify('Zu wenig Ausdauer');return;}
    game.stamina-=ability.cost;
    combat.cooldowns[id]=ability.recharge;
    if(id==='rift'){
      combat.riftCast={angle:game.aim,age:0};
      game.audio.play('riftCharge');
      return;
    }
    game.audio.play('ability');
    if(id==='ward'){
      combat.wardTime=4;
      ui.notify('Steinhaut aktiv');
    } else {
      const {x,y}=game.player;
      combat.pulseWave={x,y,age:0};
      for(const foe of game.foes){
        if(!foe.hop && distance(game.player,foe)<2.8) combat.hurt(foe,36,'#c8dcff');
      }
      combat.resolveDefeated();
    }
  }

  playerCanBeHit() {
    const game = this.game;
    return !game.roll || game.roll>rollDuration*.87 || game.roll<rollDuration*.19;
  }

  scatterFoeDust(foe) {
    for(let i=0;i<8;i++){
      this.game.particles.push({x:foe.x,y:foe.y,z:foe.elevation+.055,
        dir:i*Math.PI/4,speed:1.1+i%3*.45,age:.31+i%3*.04,color:'#c4a984',glyph:i%2?'.':':'});
    }
  }

  updateFoe(foe, dt) {
    const game = this.game;
    const world = game.world;
    const combat = this;
    const move=enemyMoves[foe.kind];
    foe.step=Math.max(0,(foe.step||0)-dt*4);
    foe.flash=Math.max(0,foe.flash-dt);
    foe.impact=Math.max(0,(foe.impact||0)-dt);
    foe.postureDelay=Math.max(0,(foe.postureDelay||0)-dt);
    if(!foe.postureDelay && foe.posture>0) foe.posture=Math.max(0,foe.posture-dt*24);
    if(foe.stagger>0){
      foe.stagger=Math.max(0,foe.stagger-dt);
      return;
    }
    if(foe.boss && !foe.phaseTwo && foe.hp<=foe.maxHp*.5){
      foe.phaseTwo=true;
      foe.windup=0;
      foe.recovery=.45;
      game.ui.notify(foe.bossId==='archive-keeper'?'Die Schilfwache hebt die Flut':'Der Hüter des Auges erwacht');
    }
    if(foe.hop>0){
      world.move(foe,foe.launch,dt*4.2);
      foe.hop=Math.max(0,foe.hop-dt);
      return;
    }
    if(foe.lunge>0){
      world.move(foe,foe.attackDirection,dt*move.speed);
      foe.lunge=Math.max(0,foe.lunge-dt);
      if(!foe.connected && combat.playerCanBeHit() && distance(foe,game.player)<move.hit){
        foe.connected=true;
        combat.hurt(game.player,foe.damage,'#ff8368');
      }
      if(!foe.lunge){
        foe.recovery=foe.kind==='beetle'?1.1:.7;
        foe.impact=.26;
        combat.scatterFoeDust(foe);
        game.audio.play('land');
      }
      return;
    }
    const gap=distance(game.player,foe);
    if(foe.boss && !foe.alert && gap<5.5) foe.alert=true;
    if(gap>5.5 && !foe.alert && foe.windup<=0) return;
    foe.alert=foe.boss?foe.alert:gap<8.5;
    if(foe.windup>0){
      foe.windup-=dt;
      if(foe.windup>0) return;
      if(move?.lunge){
        foe.lunge=move.lunge;
        foe.connected=false;
        combat.scatterFoeDust(foe);
        game.audio.play('rush');
      } else if(move?.spread){
        const spider=foe.kind==='spider';
        for(const offset of move.spread){
          const direction=foe.attackDirection+offset;
          combat.projectiles.push({x:foe.x+Math.cos(direction)*.35,y:foe.y+Math.sin(direction)*.35,
            direction,damage:foe.damage,life:spider?1.26:1.55,
            speed:spider?5.8:undefined,color:spider?'#b8e4ae':undefined});
        }
        foe.impact=.22;
        foe.recovery=move.recovery;
        if(spider) game.audio.play('spit');
      } else {
        foe.impact=.27;
        if(foe.pattern==='wave'){
          const tide=foe.bossId==='archive-keeper';
          const rays=tide?5:8;
          for(let i=0;i<rays;i++){
            const angle=tide?(i-2)*.24:i*Math.PI/4;
            const direction=foe.attackDirection+angle;
            combat.projectiles.push({x:foe.x+Math.cos(direction)*.64,
              y:foe.y+Math.sin(direction)*.64,direction,damage:tide?17:24,
              life:tide?.95:1.04,color:tide?'#89ccb4':undefined});
          }
        } else {
          const reach=foe.small?1.05:foe.phaseTwo?2.75:2.28;
          if(combat.playerCanBeHit() && gap<reach) combat.hurt(game.player,foe.damage,'#ff8368');
        }
        foe.recovery=foe.small?.72:foe.phaseTwo?1.03:.82;
      }
    } else if(foe.recovery>0){
      foe.recovery-=dt;
    } else {
      if(foe.phaseTwo && gap<5.4 && (foe.nextWave??true)){
        foe.pattern='wave';
        foe.nextWave=false;
        foe.windupLength=foe.bossId==='archive-keeper'?.98:1.18;
        foe.windup=foe.windupLength;
        foe.attackDirection=facing(foe,game.player);
        return;
      }
      const range=move?.range??(foe.small?.82:1.75);
      if(gap>range){
        world.move(foe,facing(foe,game.player),dt*(foe.speed+(foe.small||foe.kind||foe.hp>foe.maxHp/2?0:.45)));
        foe.step=1;
        foe.gait=(foe.gait||0)+dt*foe.speed*5;
      } else if(move?.spread && gap<1.6){
        world.move(foe,facing(foe,game.player)+Math.PI,dt*foe.speed);
        foe.step=1;
        foe.gait=(foe.gait||0)+dt*foe.speed*5;
      } else {
        foe.pattern='slam';
        if(foe.phaseTwo) foe.nextWave=true;
        foe.windupLength=move?.windup??(foe.small?.43:foe.phaseTwo?.72:foe.hp<80?.62:.87);
        foe.windup=foe.windupLength;
        foe.attackDirection=facing(foe,game.player);
      }
    }
  }

  updateProjectiles(dt) {
    const game = this.game;
    const combat = this;
    const world = game.world;
    for(const shot of combat.projectiles){
      const speed=shot.speed??7.5;
      const dx=Math.cos(shot.direction)*speed*dt,dy=Math.sin(shot.direction)*speed*dt;
      shot.x+=dx;
      shot.y+=dy;
      shot.life-=dt;
      if(shot.life<=0 || world.blocked(shot.x,shot.y)){shot.life=0;continue;}
      if(distance(shot,game.player)<.48){
        if(combat.playerCanBeHit()) combat.hurt(game.player,shot.damage,'#ffb4a1');
        shot.life=0;
      }
    }
    combat.projectiles=combat.projectiles.filter(shot=>shot.life>0);
  }

  update(dt) {
    const game = this.game;
    const world = game.world;
    const ui = game.ui;
    const combat = this;
    for(const p of game.particles){
      world.move(p,p.dir,dt*p.speed);
      p.z += dt;
      p.age -= dt;
    }
    game.particles = game.particles.filter(p => p.age>0);
    game.player.flash = Math.max(0,game.player.flash-dt);
    if(!ui.menuType || !game.active){
      const wave=combat.pulseWave;
      if(wave){
        wave.age+=dt;
        if(wave.age>=.72) combat.pulseWave=null;
      }
    }
    if(!game.active){
      if(combat.riftWake){
        combat.riftWake.age+=dt;
        if(combat.riftWake.age>.69) combat.riftWake=null;
      }
      return;
    }
    if(ui.menuType) return;
    combat.updateItem(dt);
    combat.updateRift(dt);
    if(!game.active) return;
    for(const id of Object.keys(combat.cooldowns)) combat.cooldowns[id]=Math.max(0,combat.cooldowns[id]-dt);
    combat.wardTime=Math.max(0,combat.wardTime-dt);
    const dx = +game.keys.has('d')-game.keys.has('a');
    const dy = +game.keys.has('s')-game.keys.has('w');
    combat.sprintDelay=Math.max(0,combat.sprintDelay-dt);
    combat.sprinting=Boolean((dx||dy) && game.keys.has('shift') && !game.attack && !game.roll && !combat.usingItem && !combat.riftCast && combat.sprintDelay===0 && game.stamina>0);
    if(combat.sprinting){
      game.stamina=Math.max(0,game.stamina-dt*20);
      if(game.stamina===0) combat.sprintDelay=1.05;
    }
    if((dx || dy) && !game.attack && !game.roll && !combat.riftCast){
      game.aim=Math.atan2(dy,dx)-Math.PI/4;
      const wading=world.floodwater(game.player.x,game.player.y);
      const {x,y}=game.player;
      const speed=combat.usingItem?2:combat.sprinting?6.65:4.05;
      world.move(game.player,game.aim,dt*speed*(wading?.74:1));
      if(game.player.x!==x || game.player.y!==y) game.audio.step(combat.sprinting,Boolean(combat.usingItem));
      const exit=world.exitAlong(game.aim);
      if(exit) world.travel(exit);
    }
    if(game.roll){
      world.move(game.player,game.aim,dt*(3.25+4.8*Math.sin(game.roll/rollDuration*Math.PI)));
      game.roll = Math.max(0,game.roll-dt);
      game.particles.push({x:game.player.x,y:game.player.y,z:game.player.elevation+.3,dir:game.aim+Math.PI,speed:1,age:.28,color:'#8fffe3',glyph:'0'});
    }
    if(game.attack){
      const weapon=weapons[combat.swingWeapon];
      const previous = game.attack;
      game.attack = Math.max(0,game.attack-dt);
      if(previous>weapon.impact && game.attack<=weapon.impact){
        for(const foe of game.foes){
          if(!foe.hop && distance(game.player,foe)<weapon.reach &&
             Math.abs(angleDelta(facing(game.player,foe),game.aim))<1.05) combat.hurt(foe,Math.round(weapon.damage*(game.profile.talents.includes('edge')?1.2:1)),weapon.color);
        }
        combat.resolveDefeated();
      }
    }
    for(const foe of game.foes) combat.updateFoe(foe,dt);
    combat.updateProjectiles(dt);
    if(!game.attack && !game.roll && !combat.usingItem && !combat.sprinting && combat.sprintDelay===0) game.stamina = Math.min(game.maxEnergy(),game.stamina+dt*(game.profile.talents.includes('renewal')?40.3:31));
    if(!game.player.hp){
      game.active=false;
      game.audio.play('death');
      ui.resultButton.textContent='Am Pfad erwachen';
      ui.resultButton.dataset.newRun='no';
      ui.resultButton.dataset.wake='yes';
      ui.exploreButton.hidden=true;
      const lost=game.profile.xp;
      game.profile.echo=lost>0?{area:game.area().id,x:game.player.x,y:game.player.y,xp:lost}:null;
      game.profile.xp=0;
      game.saveProfile();
      ui.resultNote.textContent=lost>0
        ?lost+' XP sind am Todesort zurückgeblieben. Birg sie mit E, bevor du erneut fällst.'
        :'Dein Level und deine Ausrüstung bleiben erhalten.';
      ui.result.querySelector('h2').textContent='Du bist gefallen';
      ui.result.hidden=false;
    }
  }
}
