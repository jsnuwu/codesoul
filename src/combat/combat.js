import { hurtDepthFoe, isDepthFoe, updateDepthFoe } from "../enemies/minions/depth-combat.js";
import { activeBarBuff, barDrinks } from "../world/casino.js";
import { difficultyOf, combatSupplies, bossPacing, enemyMoves, materials, forgedWeapon, armorItems, activeArmorSet, bossEquipment, rollDuration, abilitySpecs, potions, talents, glyphs, mapLimit, weapons, smithYard, shopCatalog, forgePaths, weaponTechniques } from "../config/data.js";
import { clamp, facing, distance, angleDelta } from "../core/math.js";
import { EyeEncounter } from "../enemies/bosses/eye-encounter.js";
import { EyeFinale } from "../enemies/bosses/eye-finale.js";
import { CombatCompanion } from "../characters/companion.js";
import { isHuntBoss, updateHuntBoss, updateFoundryFloor, frostFieldAt } from "../enemies/bestiary.js";
import { updateBandit } from "../enemies/minions/bandit.js";

const meleeNames={stalker:'Sprungangriff des Pirschers',beetle:'Ansturm des Panzerkäfers',
  mite:'Biss der Aschemilbe',newt:'Schnappangriff des Molchs'};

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
    this.eyeEncounter=new EyeEncounter(game);
    this.eyeFinale=new EyeFinale(game);
    this.companion=new CombatCompanion(game);
    this.lifeDelay=0;
    this.playerDeath=null;
    this.bossDeaths=[];
    this.riposteTime=0;
    this.rollRiposte=false;
    this.clearTechniques();
    this.resetAbilities();
  }

  clearTechniques(){
    this.weaponCharge=null;
    this.mistCounter=0;
    this.echoCounter=0;
  }

  techniqueWeapon(id,weapon){
    const {charge,hint,name,postureBonus,...move}=weaponTechniques[id];
    const path=this.workshop?this.workshop.path:this.game.profile.forged[id];
    const recovery=path==='recovery'?move.impact*.30:0;
    return {...weapon,...move,name:weapon.name,strikes:null,technique:name,
      duration:move.duration-recovery,impact:move.impact-recovery,damage:Math.round(move.damage*(1+.07*(weapon.level??0))),
      postureBonus:(weapon.postureBonus??1)*(postureBonus??1)};
  }

  resetAbilities() {
    this.cooldowns=Object.fromEntries(Object.keys(abilitySpecs).map(id=>[id,0]));
    this.pulseWave=null;
    this.wardImpact=null;
    this.wardCharge=0;
    this.riftCast=null;
    this.riftWake=null;
    this.talismanCharge=0;
    this.guardBreak=0;
    this.shieldImpact=null;
    this.resetRelics();
  }

  resetRelics(){
    this.relicWaves=[];
    this.relicBolts=[];
  }

  get swingSpec(){
    return this.attackSpec?.id===this.swingWeapon?this.attackSpec.weapon:
      forgedWeapon(this.swingWeapon,this.game.profile.forged[this.swingWeapon],this.game.profile.weaponLevels?.[this.swingWeapon]);
  }

  get guarding(){
    const {game}=this;
    return game.active && game.equipped().block && !game.ui.menuType && !game.world.passage &&
      !game.attack && !game.roll && !this.usingItem && !this.riftCast && !this.guardBreak && game.input.holding('guard');
  }

  startWorkshop(id,path,mode){
    const {game}=this,{world,sceneRenderer}=game;
    const site=world.nearbySite();
    if(!game.active || game.area().id!=='kessel' || game.ui.menuType!=='workshop' ||
       !this.workshop && !(site?.workshop || site?.shop==='smith') ||
       !Object.hasOwn(weapons,id) || !game.profile.unlocked.includes(id) && !Object.hasOwn(shopCatalog.smith,id) && id!=='fists')
      return false;
    const previous=this.workshop?.previous??{
      player:{...game.player},aim:game.aim,stamina:game.stamina,mana:game.mana,manaDelay:this.manaDelay,zoom:sceneRenderer.targetZoom,
      combat:{cooldowns:{...this.cooldowns},wardTime:this.wardTime,wardCharge:this.wardCharge,
        riposteTime:this.riposteTime,talismanCharge:this.talismanCharge,guardBreak:this.guardBreak,
        shieldImpact:this.shieldImpact,rollRiposte:this.rollRiposte,mistCounter:this.mistCounter,sprintDelay:this.sprintDelay,lifeDelay:this.lifeDelay,
        attackSpec:this.attackSpec,swingWeapon:this.swingWeapon,swingSide:this.swingSide,nextSide:this.nextSide}
    };
    const dummy={x:smithYard.x,y:smithYard.y-1.30,flash:0,posture:0};
    this.clearTechniques();
    this.workshop={id,path:Object.hasOwn(forgePaths,path)?path:null,mode,dummy,previous,
      damage:0,cost:0,broken:false,blockText:'',clock:0};
    game.attack=game.roll=this.wardTime=this.riposteTime=this.talismanCharge=this.guardBreak=this.hitStop=this.sprintDelay=0;
    this.wardCharge=0;
    this.shieldImpact=null;
    this.nextSide=1;
    Object.assign(game.player,{x:smithYard.x,y:smithYard.y,elevation:world.groundHeight(smithYard.x,smithYard.y)});
    game.aim=facing(game.player,dummy);
    sceneRenderer.camera=[smithYard.x*.76,smithYard.y*.76];
    sceneRenderer.worldReveal.reset(game.player,game.aim);
    sceneRenderer.targetZoom=Math.max(sceneRenderer.targetZoom,sceneRenderer.canvas.clientWidth<600?1.86:1.32);
    game.stamina=game.maxEnergy();
    game.mana=game.maxMana();
    this.manaDelay=0;
    game.ui.showMenu('');
    game.ui.refreshStatus();
    return true;
  }

  finishWorkshop(){
    if(!this.workshop) return;
    const {game}=this,{previous}=this.workshop;
    this.workshop=null;
    this.clearTechniques();
    this.projectiles=this.projectiles.filter(shot=>!shot.arrow);
    const {player,aim,stamina,mana,manaDelay,zoom,combat}=previous;
    Object.assign(this,combat);
    Object.assign(game.player,player);
    game.attack=game.roll=this.hitStop=0;
    game.aim=aim;
    game.stamina=stamina;
    game.mana=mana;
    this.manaDelay=manaDelay;
    game.sceneRenderer.targetZoom=zoom;
    game.ui.refreshStatus();
  }

  updateWorkshop(dt){
    const {game,workshop}=this,{dummy}=workshop;
    if(distance(game.player,smithYard)>5.2){this.finishWorkshop();return;}
    dummy.flash=Math.max(0,dummy.flash-dt);
    if(workshop.mode!=='guard') return;
    workshop.clock=(workshop.clock+dt)%3;
    if(workshop.clock>=1.02 && workshop.clock-dt<1.02 && distance(game.player,dummy)<2.50){
      const direction=facing(game.player,dummy);
      if(this.playerCanBeHit()) this.hurt(game.player,34,'#c8d8c6',direction,'Übungshieb');
      else {
        this.enemyHit(game.player,34,'#c8d8c6',direction,'Übungshieb');
        workshop.blockText='Ausgewichen · 0 LP';
      }
    }
  }

  riftInputAngle(){
    const [dx,dy]=this.game.input.movement();
    return dx||dy?Math.atan2(dy,dx)-Math.PI/4:null;
  }

  updateRift(dt) {
    const {game}=this,{world}=game;
    const spec=abilitySpecs.rift;
    if(this.riftCast){
      const cast=this.riftCast;
      if(cast.visit!==world.areaVisit){this.riftCast=null;return;}
      if(!game.input.holding('rift')){
        this.riftCast=null;
        game.ui.notify('Glutriss · '+game.input.label('rift')+' bis zum vollen Balken halten');
        return;
      }
      const direction=cast.age<spec.charge-.10?this.riftInputAngle():null;
      if(direction!==null) game.aim=cast.angle=direction;
      cast.age+=dt;
      if(cast.age>=spec.charge){
        game.mana-=spec.cost;
        this.manaDelay=1.6;
        this.cooldowns.rift=spec.recharge;
        dt=cast.age-spec.charge;
        const {x,y,elevation}=game.player;
        const radius=Math.hypot(mapLimit+Math.abs(x),mapLimit+Math.abs(y));
        this.riftWake={x,y,z:elevation,angle:cast.angle,radius,age:0,visit:cast.visit,hit:new Set()};
        this.riftCast=null;
        game.audio.play('riftBlast');
      }
    }
    const wake=this.riftWake;
    if(!wake) return;
    if(wake.visit!==world.areaVisit || wake.age>=spec.linger){this.riftWake=null;return;}
    wake.age+=dt;
    const reach=wake.radius*clamp(wake.age/spec.sweep,0,1);
    const room=world.arena();
    const inside=world.insideArena(wake,room);
    let landed=false;
    for(const foe of game.foes){
      if(!foe.hp || wake.hit.has(foe) || !world.sameCombatSpace(foe) || distance(wake,foe)>reach ||
         room && world.insideArena(foe,room)!==inside) continue;
      wake.hit.add(foe);
      const damage=foe.eyeFinale?.startsWith('hand')?Math.round(spec.damage*.4):spec.damage;
      this.hurt(foe,damage,'#ffb885',undefined,undefined,0,false);
      if(game.sceneRenderer.worldReveal.visibility(foe.x,foe.y)>.16) game.audio.playAt('hit',foe,7.2);
      landed=true;
    }
    if(landed) this.resolveDefeated();
  }

  cyclePotion() {
    const game = this.game;
    const slots=Object.keys(potions);
    game.profile.potion=slots[(slots.indexOf(game.profile.potion)+1)%slots.length];
    game.saveProfile();
  }

  usePotion(recipient='player') {
    const game = this.game;
    const ui = game.ui;
    if(!game.active || ui.menuType || game.world.passage || game.roll || game.attack || this.usingItem || this.riftCast || this.weaponCharge) return;
    const pet=this.companion.actor;
    const give=recipient==='companion';
    const id=give?'heal':game.profile.potion;
    if(give && (!pet || distance(pet,game.player)>2.35)){
      ui.notify('Geh näher an den Kohlenfuchs heran');
      return;
    }
    if(!game.profile.stock[id]){ui.notify(potions[id].name+' fehlt');return;}
    const full=give?pet.hp>=pet.maxHp:id==='heal'?game.player.hp>=game.maxLife():id==='mana'?game.mana>=game.maxMana():game.stamina>=game.maxEnergy();
    if(full){
      ui.notify(give?'Der Kohlenfuchs ist unverletzt':id==='heal'?'Leben bereits voll':id==='mana'?'Mana bereits voll':'Ausdauer bereits voll');
      return;
    }
    if(give) game.aim=facing(game.player,pet);
    this.usingItem={id,recipient,elapsed:0,committed:false};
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
      if(use.recipient==='companion'){
        const extra=game.profile.talents.includes('kindling')?16:0;
        if(!this.companion.give(amount+extra)){
          this.finishItem();
          game.ui.notify('Der Kohlenfuchs ist außer Reichweite');
          return;
        }
      }else if(use.drink){
        const drink=barDrinks[use.drink];
        game.barBuff={id:use.drink,until:game.time+drink.duration};
        game.audio.play(use.drink==='cigar'?'light':'drink');
        game.ui.notify(drink.name+' · '+drink.detail+' · '+drink.duration+' s');
        return;
      }else if(use.id==='heal'){
        game.player.hp=Math.min(game.maxLife(),game.player.hp+amount);
        this.smokeTime=3.5;
      }else if(use.id==='mana'){
        game.mana=Math.min(game.maxMana(),game.mana+amount);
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
    if(use?.id!=='focus' || !use.committed || use.drink) return;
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

  availableArrows(){
    const {profile}=this.game;
    return profile.ammoType && profile.supplies[profile.ammoType]>0
      ?profile.supplies[profile.ammoType]:profile.arrows;
  }

  useSupply(id){
    const {game}=this,{profile,world}=game;
    const item=combatSupplies[id];
    if(!item || !game.active || game.ui.menuType || this.workshop || world.memory || world.passage || world.holePassage ||
       game.attack || game.roll || this.usingItem || !profile.supplies[id] || item.ammo) return false;
    if(id==='foxFood'){
      if(!this.companion.give(30)){game.ui.notify('Der Kohlenfuchs muss verletzt und in Reichweite sein');return false;}
    }else if(item.oil){
      if(game.equipped().ranged || game.equipped()===weapons.fists){
        game.ui.notify('Öle brauchen eine Nahkampfwaffe');return false;
      }
      this.weaponOil={weapon:profile.weapon,effect:item.oil,hits:6};
    }else{
      const {player}=game;
      const direction=game.lockedTarget?.hp>0 && world.sameCombatSpace(game.lockedTarget)
        ?facing(player,game.lockedTarget):game.aim;
      const bomb=id==='firebomb';
      this.projectiles.push({x:player.x,y:player.y,direction,region:game.area().id,
        arrow:true,utility:id,speed:bomb?7.2:16,life:bomb?.69:.36,damage:bomb?42:23,color:bomb?'#ff8b49':'#e1dae4'});
      game.audio.play('rush',.3);
    }
    profile.supplies[id]--;
    game.saveProfile();
    game.ui.notify(item.name+' benutzt');
    return true;
  }

  applySupplyEffect(foe,effect,arrow=false){
    if(!effect || !foe.hp || !this.game.world.sameCombatSpace(foe)) return;
    if(effect==='frost') foe.frosted=Math.max(foe.frosted??0,foe.boss?1.15:2.55);
    if(effect==='poison') foe.poison={ticks:3,until:this.game.time+.38};
    if(effect==='fire') this.hurt(foe,arrow?15:12,'#ffa35c',undefined,undefined,0,false);
    if(effect==='light'){
      const undead=['skeleton','archer','shieldGuard','boneCrawler','reaper'].includes(foe.kind);
      this.hurt(foe,undead?22:7,'#fff0ae',undefined,undefined,0,false);
    }
  }

  openLine(from,to){
    const {world}=this.game;
    const steps=Math.max(1,Math.ceil(distance(from,to)/.15));
    for(let i=1;i<steps;i++){
      const t=i/steps;
      if(world.blocked(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t)) return false;
    }
    return true;
  }

  burstSupplyBomb(shot){
    const {game}=this;
    game.audio.play('fireImpact');
    this.bombBursts??=[];
    this.bombBursts.push({x:shot.x,y:shot.y,age:0});
    for(const foe of game.foes){
      if(!foe.hp || foe.hop || distance(shot,foe)>1.75 || !game.world.sameCombatSpace(foe) || !this.openLine(shot,foe)) continue;
      this.hurt(foe,shot.damage,shot.color);
    }
    this.resolveDefeated();
  }

  strike(canHold=false) {
    const {game}=this;
    const unarmed=game.equipped()===weapons.fists;
    const alternate=unarmed || Boolean(!this.workshop && !game.equipped().block && !game.equipped().ranged && game.profile.offhand && game.profile.talents.includes('dual'));
    const mistReady=this.mistCounter>0 && !this.workshop;
    const side=mistReady && game.profile.weapon==='mistblade'?1:
      mistReady && alternate && game.profile.offhand==='mistblade'?-1:alternate?this.nextSide:1;
    const id=this.workshop?.id??(side<0 && !unarmed?game.profile.offhand:game.profile.weapon);
    const weapon=forgedWeapon(id,this.workshop?this.workshop.path:game.profile.forged[id],game.profile.weaponLevels?.[id]);
    if(!game.active || game.ui.menuType || game.world.passage || game.attack || game.roll || this.usingItem || this.riftCast || this.weaponCharge) return;
    if(weapon.ranged){
      if(!this.workshop && this.availableArrows()<1){game.ui.notify('Keine Pfeile · Beim Händler nachfüllen');return;}
      if(canHold && game.stamina>=weapon.cost){
        this.weaponCharge={id,side,weapon,age:0,limit:.62,areaVisit:game.world.areaVisit};
        return;
      }
    }
    if(id==='mistblade' && this.mistCounter>0 && this.beginSwing(id,side,this.techniqueWeapon(id,weapon))){
      this.mistCounter=0;
      return;
    }
    if(id==='bellhook' && canHold && game.stamina>=weaponTechniques.bellhook.cost){
      this.weaponCharge={id,side,weapon,age:0,limit:weaponTechniques.bellhook.charge,areaVisit:game.world.areaVisit};
      return;
    }
    this.beginSwing(id,side,weapon);
  }

  beginSwing(id,side,weapon){
    const {game}=this;
    if(game.stamina<weapon.cost) return false;
    if(game.lockedTarget && !this.workshop) game.aim=facing(game.player,game.lockedTarget);
    game.stamina-=weapon.cost;
    if(this.workshop) Object.assign(this.workshop,{cost:weapon.cost,damage:0,broken:false});
    this.swingWeapon=id;
    this.attackSpec={id,weapon};
    const chained=game.time<(this.comboUntil??-1) && this.comboWeapon===id;
    this.comboStep=chained?((this.comboStep??0)+1)%3:0;
    this.comboWeapon=id;
    this.comboUntil=game.time+weapon.duration+.5;
    this.swingSide=side;
    this.nextSide=-side;
    game.attack=weapon.duration;
    game.audio.play('swing');
    return true;
  }

  updateWeaponCharge(dt){
    const charge=this.weaponCharge;
    if(!charge) return;
    const {game}=this;
    if(charge.areaVisit!==game.world.areaVisit){
      this.weaponCharge=null;
      return;
    }
    const {limit}=charge;
    if(!game.input.holding('strike')){
      this.weaponCharge=null;
      if(charge.weapon.ranged){
        const power=clamp(charge.age/limit,0,1);
        const weapon={...charge.weapon,damage:Math.round(charge.weapon.damage*(.65+.65*power)),shotPower:power};
        this.beginSwing(charge.id,charge.side,weapon);
        return;
      }
      if(charge.age>=limit && this.beginSwing(charge.id,charge.side,this.techniqueWeapon(charge.id,charge.weapon))) return;
      this.beginSwing(charge.id,charge.side,charge.weapon);
      return;
    }
    const prev=charge.age;
    charge.age=Math.min(limit,charge.age+dt);
    if(prev<limit && charge.age>=limit) game.audio.play('bellRelease');
  }

  dodge() {
    const game = this.game;
    const ui = game.ui;
    const cost=game.profile.talents.includes('tumble')?20:27;
    const weapon=this.swingSpec;
    const disengage=game.attack>0 && weapon.style==='rapier' && game.attack<=weapon.impact;
    if(!game.active || ui.menuType || game.world.passage || game.stamina<cost || game.roll ||
       (game.attack && !disengage) || this.usingItem || this.riftCast) return;
    const [dx,dy]=game.input.movement();
    if(dx||dy) game.aim=Math.atan2(dy,dx)-Math.PI/4;
    else if(disengage) game.aim+=Math.PI;
    if(disengage) game.attack=0;
    this.weaponCharge=null;
    game.stamina-=cost;
    game.roll=rollDuration;
    this.rollRiposte=false;
    game.audio.play('roll');
  }

  chargeWard(direction){
    const {game}=this;
    this.wardImpact={direction,age:0};
    game.audio.play('wardHit');
    if(game.profile.talisman==='emberband'){
      if(this.talismanCharge<=0) game.audio.play('charmHeat');
      this.talismanCharge=5;
    }
    if(!game.profile.talents.includes('pulse')) return;
    if(!this.wardCharge && this.cooldowns.pulse<Math.min(this.wardTime,abilitySpecs.ward.counterWindow))
      game.audio.play('wardReady');
    this.wardCharge=Math.min(this.wardTime,abilitySpecs.ward.counterWindow);
  }

  strikeShield(damage,direction){
    const {game}=this;
    if(!this.guarding || !Number.isFinite(direction) || Math.abs(angleDelta(game.aim,direction))>=1.17) return damage;
    const block=game.equipped().block;
    const cost=Math.ceil(4+damage*block.cost);
    const broken=game.stamina<cost;
    this.shieldImpact={direction,age:0,broken};
    game.stamina=broken?0:game.stamina-cost;
    const spread=broken?1.8:1.04;
    for(let i=0;i<12;i++){
      game.particles.push({x:game.player.x+Math.cos(direction)*.43,y:game.player.y+Math.sin(direction)*.43,
        z:game.player.elevation+.98+(i%4-1.5)*.064,dir:direction+(i/11-.5)*spread,
        speed:2.2+i%4*.95,age:.14+i%3*.045,color:broken?'#e79b75':'#ffe6b0',glyph:i%2?'*':'/'});
    }
    game.audio.play(broken?'shieldBreak':'shieldClang');
    if(!broken) return damage*block.damage;
    this.guardBreak=.85;
    if(!this.workshop) game.ui.notify('Deckung gebrochen · Zu wenig Ausdauer');
    return damage;
  }

  receiveHit(damage,direction){
    const {game}=this;
    const protection=Object.values(game.profile.armor).reduce((sum,id)=>sum+(armorItems[id]?.guard||0),0);
    return Math.max(1,Math.round(this.strikeShield(damage,direction)*(1-protection)*(this.wardTime>0?.48:1)));
  }

  addPosture(actor,amount,limit){
    actor.postureMax=limit;
    actor.posture=(actor.posture||0)+amount;
    if(actor.posture<limit) return false;
    actor.posture=0;
    return true;
  }

  hurt(actor, damage, color, direction, attackName, postureBonus=1, sound=true, impact=null) {
    const game = this.game;
    const combat = this;
    if(actor.kind==='bandit' && actor.hp>0){
      actor.banditMode='combat';
      actor.alert=true;
      actor.escapeAge=0;
      actor.shadowCooldown=Math.max(actor.shadowCooldown||0,4);
    }
    if(actor===game.player && game.adminGod){
      actor.hp=game.maxLife();
      return;
    }
    if(actor!==game.player && !game.world.sameCombatSpace(actor)) return;
    if(game.world.arrivalFocus() || game.world.pendingBossArrival(actor)) return;
    if(actor.kind==='spiderQueen'){
      game.world.spiderQueen.damage(actor,damage,impact,sound);
      return;
    }
    const flight=actor.kind==='dragon' && actor.intent?.kind==='frostDive' && actor.intent.age/actor.intent.duration;
    if(flight>.06 && flight<.94) return;
    if(actor.kind==='sluicewarden' && (actor.rise??1)<.55) return;
    if(actor.emerging || actor.ambush || actor.eyeFinale && actor.hop) return;
    const guardedEye=actor.eyeFinale && ['left','right'].includes(actor.eyeFinale) && !actor.opened;
    const guardedHand=actor.eyeFinale?.startsWith('hand') && !actor.opened;
    const chargingCore=actor.eyeFinale==='core' && this.eyeFinale.lasers.length>0;
    if(guardedEye || guardedHand || chargingCore){
      damage=Math.max(1,Math.round(damage*(guardedHand?.24:guardedEye?.38:.5)));
      color='#d5bc8c';
    }
    if(actor.summon){this.companion.hitSummon(actor,damage);return;}
    if(actor===this.companion.actor){
      this.companion.hurt(damage);
      return;
    }
    if(isDepthFoe(actor) && !hurtDepthFoe(game,actor,damage)) return;
    let shielded=false;
    if(actor===game.player){
      if(actor.hp<=0) return;
      const before=game.stamina;
      const previousImpact=this.shieldImpact;
      if(!this.workshop) damage=Math.max(1,Math.round(damage*difficultyOf(game.profile).damage));
      damage=this.receiveHit(damage,direction);
      if(this.workshop){
        const impact=previousImpact!==this.shieldImpact?this.shieldImpact:null;
        const label=impact?(impact.broken?'Deckung gebrochen':'Block'):'Hieb getroffen';
        this.workshop.blockText=label+' · '+Math.ceil(before-game.stamina)+' AP · '+damage+' LP im Kampf';
        return;
      }
      combat.lifeDelay=5;
      this.weaponCharge=null;
      combat.finishItem();
      shielded=previousImpact!==this.shieldImpact && !this.shieldImpact.broken;
      if(shielded) color='#c8e4cf';
      if(combat.wardTime>0) combat.chargeWard(direction);
    }
    if(actor.kind==='shieldGuard' && !actor.windup && !actor.opening && !actor.stagger &&
       Math.abs(angleDelta(facing(actor,game.player),actor.guardDirection??0))<.8){
      damage=Math.max(1,Math.round(damage*.42));
      color='#d5bc8c';
    }
    const pacing=bossPacing[actor.bossId];
    const attackGuard=actor.bossId==='ford-raider' && !actor.opening && (actor.windup>0 || actor.lunge>0)?.48:
      pacing?.attackGuard && (actor.intent || actor.dive || actor.kind==='dragon' || actor.kind==='reaper') &&
        !actor.stagger && !(actor.opening>0 && !actor.intent)?pacing.attackGuard:1;
    const postureDamage=damage;
    if(attackGuard<1){
      damage=Math.max(1,Math.round(damage*attackGuard));
      color='#d0bfa1';
    }
    actor.hp=Math.max(0,actor.hp-damage);
    if(actor===game.player && !actor.hp) combat.fatalAttack=attackName;
    if(sound && (!shielded || !actor.hp)) game.audio.play(actor===game.player?'hurt':'hit');
    if(actor!==game.player && actor.hp>0 && postureBonus>0){
      actor.alert=true;
      actor.postureDelay=1.4;
      const limit=pacing?.posture??(actor.boss?255:actor.small?50:actor.kind?62:70);
      const braced=actor.eyeFinale || actor.braced>0;
      const impactDamage=actor.bossId==='ford-raider'?damage:postureDamage;
      if(!braced && this.addPosture(actor,impactDamage*.66*postureBonus*(activeBarBuff(game)?.posture??1),limit)){
        actor.braced=actor.boss?5.4:2.2;
        actor.stagger=actor.boss?.72:.46;
        actor.windup=actor.lunge=0;
        if(actor.intent?.kind==='frostDive'){actor.frostDivePending=true;actor.hop=0;}
        if(actor.intent) actor.intent=null;
        actor.recovery=.28;
        if(actor.boss) game.ui.notify('Haltung gebrochen · '+actor.name);
      }
    }
    actor.flash = .18;
    const scytheHit=this.swingWeapon==='reaperscythe' && Boolean(game.attack);
    const sparks=Math.min(Math.max(0,200-game.particles.length),postureBonus===0?3:scytheHit?7:16);
    for(let i=0;i<sparks;i++){
      game.particles.push({x:actor.x,y:actor.y,z:(actor.elevation||0)+.8,dir:Math.random()*6.28,
        speed:1+Math.random()*4,age:.35+Math.random()*.4,color,glyph:glyphs[i%glyphs.length]});
    }
  }

  resolveDefeated() {
    const game = this.game;
    const ui = game.ui;
    game.world.spiderQueen.settleBrood();
    const keeper=!game.world.memory && game.foes.find(foe=>foe.bossId==='eye-keeper' && !foe.hp && !foe.eyeFinale);
    if(keeper){
      this.startBossDeath(keeper);
      game.foes=game.foes.filter(foe=>foe!==keeper);
      this.eyeFinale.begin(keeper);
    }
    const defeated=game.foes.filter(foe=>!foe.hp);
    const fallen=defeated.filter(foe=>foe.splits);
    for(const foe of defeated) if(foe.bossId && !foe.eyeFinale && foe.kind!=='spiderQueen' &&
      !game.foes.some(actor=>actor.hp>0 && actor.bossId===foe.bossId)) this.startBossDeath(foe);
    if(defeated.some(foe=>foe.eyeFinale==='core')) this.eyeFinale.finish();
    game.foes=game.foes.filter(foe=>foe.hp>0);
    if(game.world.memory){
      const boss=defeated.find(foe=>foe.bossId===game.world.memory.id);
      if(boss && !game.foes.some(foe=>foe.bossId===boss.bossId)){
        if(boss.bossId==='eye-keeper') this.eyeEncounter.defeat(boss);
        game.profile.defeatedBosses.push(boss.bossId);
        game.world.finishMemory(true);
        ui.updateEncounterBar();
      }
      return;
    }
    if(defeated.length){
      const reward=difficultyOf(game.profile).reward;
      for(const foe of defeated){
        if(foe.kind!=='bandit') continue;
        const bonus=Math.round((12+Math.floor(foe.stolenCoins*.12))*reward);
        const recovered=foe.stolenCoins+bonus;
        game.world.credit(recovered);
        game.world.bandits.recovered+=recovered;
        const loot=[['coins',recovered]];
        if(Math.random()<.12 && !game.profile.unlocked.includes('dagger')){
          loot.push(...game.world.grantItem('dagger',1));
        }
        ui.revealLoot(loot);
        ui.notify('Bandit gestellt · '+recovered+' Taler zurück'+(loot.some(([id])=>id==='dagger')?' · Banditendolch gefunden':''));
        game.audio.play('loot');
      }
      const xp=Math.round(defeated.reduce((sum,foe)=>sum+Math.round((foe.rewardHp??foe.maxHp)*.27),0)*reward);
      const base=defeated.reduce((sum,foe)=>{
        const hp=foe.rewardHp??foe.maxHp;
        return sum+(foe.boss?Math.round(hp*.18):Math.max(3,Math.round(hp*.09)));
      },0);
      const coins=Math.round(base*reward*(game.profile.talents.includes('scavenger')?1.30:1));
      game.world.credit(coins);
      const drops={};
      const collect=(id,amount=1)=>drops[id]=(drops[id]??0)+amount;
      for(const foe of defeated){
        if(foe.boss) continue;
        if(foe.elite || foe.veteran){
          collect('shards');
          if(Math.random()<.30) collect('rune');
        }else if(Math.random()<.35) collect('shards');
      }
      for(const [id,count] of Object.entries(drops)) game.world.grantItem(id,count);
      let cores=0;
      const defeatedBosses=[];
      for(const foe of defeated){
        if(foe.bossId==='eye-keeper') this.eyeEncounter.defeat(foe);
        if(foe.bossId && !game.profile.defeatedBosses.includes(foe.bossId) &&
           !game.foes.some(actor=>actor.bossId===foe.bossId)){
          game.profile.defeatedBosses.push(foe.bossId);
          if(foe.bossId==='ford-raider') game.world.openFordGates();
          const timing=game.profile.runTiming;
          if(foe.bossId==='eye-keeper' && timing && timing.finish===null)
            timing.finish=Math.max(timing.start,Date.now());
          game.profile.bossMemories[foe.bossId]=bossEquipment(game.profile);
          defeatedBosses.push(foe.bossId);
          cores++;
        }
      }
      if(cores){
        game.profile.forgeCores+=cores;
        const armorDrops=[['grub-mother','summonerRobe'],['spider-queen','silkMantle']]
          .flatMap(([id,item])=>defeatedBosses.includes(id) && !game.profile.armorOwned.includes(item)?
            game.world.grantItem(item,1):[]);
        if(defeatedBosses.includes('spider-queen')) game.audio.play('arenaGateOpen');
        ui.revealLoot([['forgecore',cores],...armorDrops,...game.world.claimBossWeapons(game.profile.defeatedBosses)]);
      }
      if(defeatedBosses.includes('eye-keeper')) game.world.completeRun();
      const advanced=game.gainExperience(xp);
      const defeatedBoss=defeated.find(foe=>defeatedBosses.includes(foe.bossId));
      if(defeatedBoss) ui.showEncounter('victory',defeatedBoss,'Besiegt');
      ui.notify(defeatedBoss?.bossId==='eye-keeper'?'Die Treppe am Meridian ist frei. In der Furt verstummt der Blick.':
        (advanced?'Lvl '+game.profile.level+' erreicht':'+'+xp+' XP')+' · +'+coins+' Taler'+Object.entries(drops).map(([id,count])=>' · +'+count+' '+materials[id]).join(''));
      if(game.profile.talents.includes('momentum')) game.stamina=Math.min(game.maxEnergy(),game.stamina+defeated.length*12);
    }
    for(const split of fallen){
      const launch=facing(game.player,split);
      const hp=game.profile.area===2?65:46;
      game.foes.push(...Array.from({length:3},(_,i)=>({
        x:split.x,y:split.y,elevation:split.elevation,hp,maxHp:hp,
        damage:game.profile.area===2?20:14,speed:game.profile.area===2?2.80:2.35,
        flash:0,windup:0,recovery:.34+i*.19,small:true,variant:i,
        hop:.48,launch:launch+i*Math.PI*2/3
      })));
      ui.updateEncounterBar();
    }
    if(!game.area().safe && !game.foes.length && !game.world.fordApproach() && !game.world.spiderQueen.approach() &&
       game.world.fordAmbush?.opened!==null && !game.profile.runCleared.includes(game.area().id)){
      game.profile.runCleared.push(game.area().id);
      const firstClear=!game.profile.cleared.includes(game.area().id);
      if(firstClear){
        game.profile.cleared.push(game.area().id);
        game.profile.points++;
      }
      ui.updateEncounterBar();
      game.saveProfile();
      if(!defeated.some(foe=>foe.bossId==='eye-keeper'))
        ui.notify(game.area().name+' gesichert'+(firstClear?' · +1 Talentpunkt':''));
    }
  }

  startBossDeath(foe){
    const {game}=this;
    const duration=foe.bossId==='eye-keeper'?1.68:1.55;
    this.bossDeaths.push({actor:{...foe,hp:1,windup:0,lunge:0,hop:0,flash:0,stagger:0,intent:null,burst:null},
      angle:facing(game.player,foe),age:0,duration});
    this.projectiles=[];
    if(game.sceneRenderer.worldReveal.visibility(foe.x,foe.y)>.16) game.audio.playAt('bossFall',foe,8.5);
  }

  useAbility(id) {
    const game = this.game;
    const ui = game.ui;
    const combat = this;
    if(!game.active || ui.menuType || game.world.passage || game.attack || game.roll || combat.usingItem || combat.riftCast || this.weaponCharge) return;
    const ability=abilitySpecs[id];
    if(!game.profile.talents.includes(id)){ui.notify(ability.name+' im Skilltree lernen');return;}
    if(combat.cooldowns[id]>0){ui.notify(ability.name+' · '+Math.ceil(combat.cooldowns[id])+' s');return;}
    if(game.mana<ability.cost){ui.notify('Zu wenig Mana');return;}
    if(id==='rift'){
      const angle=combat.riftInputAngle()??game.aim;
      game.aim=angle;
      combat.riftCast={angle,age:0,visit:game.world.areaVisit};
      game.audio.play('riftCharge');
      return;
    }
    game.mana-=ability.cost;
    this.manaDelay=1.6;
    combat.cooldowns[id]=ability.recharge;
    if(id==='ward'){
      combat.wardTime=ability.duration;
      combat.wardImpact=null;
      combat.wardCharge=0;
      game.audio.play('wardForm');
      ui.notify('Steinhaut aktiv');
    } else {
      const {x,y}=game.player;
      const counter=combat.wardCharge>0;
      const radius=counter?ability.counterRadius:ability.radius;
      combat.pulseWave={x,y,angle:game.aim,age:0,radius,counter,
        plateAge:abilitySpecs.ward.duration-combat.wardTime};
      if(counter){
        combat.wardTime=combat.wardCharge=0;
        combat.wardImpact=null;
        game.ui.notify('Steinkonter');
      }
      game.audio.play(counter?'wardCounter':'pulse');
      game.world.revealMistBridge(combat.pulseWave);
      game.world.revealHollow(combat.pulseWave);
      for(const foe of game.foes){
        if(!foe.hop && distance(game.player,foe)<radius)
          combat.hurt(foe,counter?ability.counterDamage:ability.damage,counter?'#fbd298':'#c8dcff');
      }
      combat.resolveDefeated();
    }
  }

  playerCanBeHit() {
    const game = this.game;
    return !game.roll || game.roll>rollDuration*.87 || game.roll<rollDuration*.19;
  }

  defenders(){
    const pet=this.companion.actor;
    return [this.game.player,...(pet?.hp>0?[pet]:[]),...this.companion.summons.filter(actor=>actor.hp>0)];
  }

  enemyTarget(foe){
    const {player}=this.game;
    const pet=this.companion.actor;
    if(pet?.hp>0 && distance(pet,player)<6 && distance(pet,foe)+.20<distance(player,foe)) return pet;
    return player;
  }

  canHit(actor){
    return actor.hp>0 && (actor===this.game.player?this.playerCanBeHit():actor===this.companion.actor || Boolean(actor.summon));
  }

  enemyHit(actor,damage,color,direction,name){
    if(this.canHit(actor)){
      this.hurt(actor,Math.round(damage*1.14),color,direction,name);
      return true;
    }
    const {game}=this;
    if(actor===game.player && actor.hp>0 && game.roll && !this.rollRiposte){
      const rapier=weapons[game.profile.weapon]?.style==='rapier' ||
        (!game.equipped().block && weapons[game.profile.offhand]?.style==='rapier');
      const knot=game.profile.talisman==='fogknot';
      const mist=this.workshop?.id==='mistblade' || !this.workshop &&
        (game.profile.weapon==='mistblade' || !game.equipped().block && game.profile.talents.includes('dual') && game.profile.offhand==='mistblade');
      const echo=game.equipped().relic?.kind==='echo' || !this.workshop && !game.equipped().block &&
        game.profile.talents.includes('dual') && weapons[game.profile.offhand]?.relic?.kind==='echo';
      this.rollRiposte=true;
      game.stamina=Math.min(game.maxEnergy(),game.stamina+5);
      if(echo){
        this.echoCounter=1.35;
        game.audio.play('charmWind');
      }
      if(mist){
        this.mistCounter=1.30;
        game.audio.play('mistSweep',.5);
      }
      if(rapier){
        this.riposteTime=1.35;
        game.audio.play('rapierReady');
      }
      if(knot){
        game.stamina=Math.min(game.maxEnergy(),game.stamina+11);
        game.audio.play('charmWind');
      }
    }
    return false;
  }

  scatterFoeDust(foe) {
    for(let i=0;i<8;i++){
      this.game.particles.push({x:foe.x,y:foe.y,z:foe.elevation+.055,
        dir:i*Math.PI/4,speed:1.1+i%3*.45,age:.31+i%3*.04,color:'#c4a984',glyph:i%2?'.':':'});
    }
  }

  stalkInFog(foe,target,gap,dt){
    if(foe.role!=='ambusher' || foe.ambushStarted || foe.alert) return false;
    if(gap>8.3){
      foe.stalkTime=0;
      foe.nextRustle=0;
      return true;
    }
    const {game}=this;
    foe.stalkTime=(foe.stalkTime??0)+dt;
    if(foe.stalkTime>=(foe.nextRustle??0)){
      game.audio.playAt('fogStep',foe,8.5);
      if(!foe.nextRustle && (!game.profile.audio.effects || !game.profile.audio.master))
        game.ui.notify('Leise Schritte im Nebel');
      foe.nextRustle=foe.stalkTime+.72;
    }
    if(foe.stalkTime>=1.43 || gap<2.10){
      foe.ambushStarted=foe.alert=true;
      return false;
    }
    if(foe.stalkTime>.44 && gap<7.25){
      game.world.move(foe,facing(foe,target)+.72,dt*1.72);
      foe.step=1;
    }
    return true;
  }

  shoreShot(foe,target){
    const {world}=this.game;
    for(let i=1;i<8;i++){
      const ratio=i/8;
      if(world.blocked(foe.x+(target.x-foe.x)*ratio,foe.y+(target.y-foe.y)*ratio)) return false;
    }
    return true;
  }

  holdDryBank(foe,target,gap,dt){
    const {world}=this.game;
    const toward=gap<2.35?facing(target,foe):facing(foe,target);
    for(const angle of [toward,toward+Math.PI*.52,toward-Math.PI*.52]){
      const x=foe.x+Math.cos(angle)*dt*foe.speed,y=foe.y+Math.sin(angle)*dt*foe.speed;
      if(Math.hypot(x-foe.leash.x,y-foe.leash.y)>1.65 || world.floodwater(x,y) || world.blocked(x,y)) continue;
      world.move(foe,angle,dt*foe.speed);
      foe.step=1;
      return;
    }
  }

  updateFoe(foe, dt) {
    const game = this.game;
    const world = game.world;
    if(foe.emerging || !world.sameCombatSpace(foe)) return;
    if(game.adminPassive){
      foe.alert=false;
      foe.windup=0;
      foe.lunge=0;
      foe.attackTarget=null;
      return;
    }
    if(foe.kind==='spiderQueen') return world.spiderQueen.updateActor(foe,dt);
    if(foe.queenBrood) return world.spiderQueen.updateBrood(foe,dt);
    if(foe.ambush===true){
      if(game.player.hp>0 && distance(foe,game.player)<2.7 && game.time-(game.lastScare??-99)>5){
        const a=facing(game.player,foe);
        const spot={x:game.player.x+Math.cos(a)*1.1,y:game.player.y+Math.sin(a)*1.1};
        if(!world.blocked(spot.x,spot.y)){foe.x=spot.x;foe.y=spot.y;}
        foe.ambush='drop';
        foe.dropAge=0;
        game.lastScare=game.time;
        game.audio.play('spiderScare');
        game.ui.notify('Eine Spinne lässt sich fallen');
      }
      return;
    }
    if(foe.ambush==='drop'){
      foe.dropAge+=dt;
      if(foe.dropAge>=.85){foe.ambush=null;foe.alert=true;foe.recovery=.35;}
      return;
    }
    if(foe.kind==='bandit') {
      updateBandit(this,foe,dt);
      return;
    }
    const combat = this;
    const move=enemyMoves[foe.kind];
    const locked=foe.windup>0||foe.lunge>0?foe.attackTarget:null;
    const target=locked?.hp>0&&this.defenders().includes(locked)?locked:this.enemyTarget(foe);
    foe.step=Math.max(0,(foe.step||0)-dt*4);
    foe.flash=Math.max(0,foe.flash-dt);
    foe.impact=Math.max(0,(foe.impact||0)-dt);
    foe.opening=Math.max(0,(foe.opening||0)-dt);
    foe.braced=Math.max(0,(foe.braced??0)-dt);
    foe.postureDelay=Math.max(0,(foe.postureDelay||0)-dt);
    if(foe.kind==='founder') updateFoundryFloor(combat,foe,dt);
    if(!foe.postureDelay && foe.posture>0) foe.posture=Math.max(0,foe.posture-dt*24);
    if(foe.eyeFinale){
      foe.stagger=Math.max(0,(foe.stagger||0)-dt);
      return;
    }
    if(foe.stagger>0){
      foe.stagger=Math.max(0,foe.stagger-dt);
      return;
    }
    if(foe.frosted>0){foe.frosted-=dt;dt*=foe.boss?.86:.63;}
    if(isDepthFoe(foe)){updateDepthFoe(combat,foe,dt);return;}
    if(isHuntBoss(foe)){updateHuntBoss(combat,foe,dt);return;}
    if(foe.boss && !foe.phaseTwo && foe.hp<=foe.maxHp*.5){
      foe.phaseTwo=true;
      foe.windup=0;
      foe.recovery=.45;
      if(foe.bossId==='archive-keeper') game.ui.notify('Die Schilfwache hebt die Flut');
      if(foe.bossId==='eye-keeper') game.ui.notify('Das Auge erwacht · Weiche der Lichtspur aus');
    }
    if(foe.bossId==='eye-keeper' && !foe.phaseThree && foe.hp<=foe.maxHp*.25){
      foe.phaseThree=true;
      foe.recovery=Math.min(foe.recovery,.46);
      game.ui.notify('Der Hüter zerfällt · Weiche Siegeln aus und suche sichere Kreise');
    }
    if(foe.bossId==='eye-keeper' && this.eyeEncounter.tell) return;
    if(foe.hop>0){
      world.move(foe,foe.launch,dt*4.2);
      foe.hop=Math.max(0,foe.hop-dt);
      return;
    }
    if(foe.lunge>0){
      world.move(foe,foe.attackDirection,dt*move.speed);
      foe.lunge=Math.max(0,foe.lunge-dt);
      if(!foe.connected && distance(foe,target)<move.hit){
        foe.connected=combat.enemyHit(target,foe.damage,'#ff8368',facing(target,foe),meleeNames[foe.kind]);
      }
      if(!foe.lunge){
        foe.recovery=foe.kind==='beetle'?1.1:.7;
        foe.opening=foe.recovery+.13;
        foe.impact=.26;
        combat.scatterFoeDust(foe);
        game.audio.play('land');
      }
      return;
    }
    const gap=distance(target,foe);
    if(foe.kind==='shieldGuard' && !foe.windup && !foe.recovery) foe.guardDirection=facing(foe,target);
    if(combat.stalkInFog(foe,target,gap,dt)) return;
    const mate=foe.group?game.foes.find(other=>other!==foe && other.hp>0 && other.group===foe.group):null;
    if(foe.role==='watcher' && mate && !mate.alert && !foe.alert) return;
    if(mate?.alert && gap<7.25) foe.alert=true;
    if(foe.boss && !foe.alert && gap<5.5) foe.alert=true;
    if(gap>5.5 && !foe.alert && foe.windup<=0) return;
    foe.alert=foe.boss?foe.alert:gap<8.5;
    if(foe.windup>0){
      foe.windup-=dt;
      if(foe.windup>0) return;
      if(move?.lunge && foe.pattern!=='wave'){
        foe.lunge=move.lunge;
        foe.connected=false;
        combat.scatterFoeDust(foe);
        if(foe.role==='ram' || foe.role==='ambusher') game.audio.playAt('rush',foe);
        else game.audio.play('rush');
      } else if(move?.spread){
        const spider=foe.kind==='spider',archer=foe.kind==='archer';
        for(const offset of move.spread){
          const direction=foe.attackDirection+offset;
          combat.projectiles.push({x:foe.x+Math.cos(direction)*.35,y:foe.y+Math.sin(direction)*.35,
            direction,damage:foe.damage,life:spider?1.26:archer?.78:1.55,
            speed:spider?5.8:archer?12:undefined,color:spider?'#b8e4ae':archer?'#e7c491':undefined,
            enemyArrow:archer,attackName:spider?'Giftspucke der Spinne':archer?'Pfeil des Bogenschützen':'Lichtbolzen des Irrlichts'});
        }
        foe.impact=.22;
        foe.recovery=move.recovery;
        foe.opening=foe.recovery*.82;
        if(spider) game.audio.play('spit');
        else if(foe.group) game.audio.playAt('spit',foe);
      } else {
        foe.impact=.27;
        if(foe.pattern==='wave'){
          for(let i=0;i<5;i++){
            const direction=foe.attackDirection+(i-2)*.24;
            combat.projectiles.push({x:foe.x+Math.cos(direction)*.64,
              y:foe.y+Math.sin(direction)*.64,direction,damage:21,life:.95,color:'#89ccb4',
              attackName:foe.bossId==='ford-raider'?'Splitterwelle des Furtplünderers':'Flutwelle der Schilfwache'});
          }
        } else {
          const reach=move?.reach??(foe.small?1.05:foe.phaseTwo?2.75:2.28);
          if(gap<reach && (!move?.arc || Math.abs(angleDelta(facing(foe,target),foe.attackDirection))<=move.arc))
            combat.enemyHit(target,foe.damage,'#ff8368',facing(target,foe),foe.kind==='skeleton'?'Hieb des Skelettkriegers':foe.name?'Hieb · '+foe.name:'Nahkampfhieb');
        }
        foe.recovery=move?.recovery??(foe.small?.72:foe.phaseThree?.73:foe.phaseTwo?1.03:.82);
        foe.opening=foe.recovery+.10;
      }
    } else if(foe.recovery>0){
      foe.recovery-=dt;
    } else {
      if(['archive-keeper','ford-raider'].includes(foe.bossId) && foe.phaseTwo && gap<5.4 && (foe.nextWave??true)){
        foe.pattern='wave';
        foe.nextWave=false;
        foe.windupLength=.98;
        foe.windup=foe.windupLength;
        foe.attackDirection=facing(foe,target);
        foe.attackTarget=target;
        return;
      }
      const range=foe.role==='shore'?5.65:move?.range??(foe.small?.82:1.75);
      if(foe.role==='shore'){
        if(gap>range || gap<1.6 || !combat.shoreShot(foe,target)){
          combat.holdDryBank(foe,target,gap,dt);
          return;
        }
        if(mate && gap>2.65 && !mate.windup && !mate.lunge && !mate.stagger && mate.recovery>.59) return;
      }
      if(gap>range){
        const flank=mate && gap>range+.4?(foe.role==='flanker'?Math.sign(mate.y-foe.y||1)*.52:foe.role==='ram'?Math.sign(mate.y-foe.y)*.21:0):0;
        world.move(foe,facing(foe,target)+flank,dt*(foe.speed+(foe.small||foe.kind||foe.hp>foe.maxHp/2?0:.45)));
        foe.step=1;
        foe.gait=(foe.gait||0)+dt*foe.speed*5;
      } else if(move?.spread && gap<1.6){
        world.move(foe,facing(foe,target)+Math.PI,dt*foe.speed);
        foe.step=1;
        foe.gait=(foe.gait||0)+dt*foe.speed*5;
      } else {
        foe.pattern='slam';
        if(['archive-keeper','ford-raider'].includes(foe.bossId) && foe.phaseTwo) foe.nextWave=true;
        foe.windupLength=move?.windup??(foe.small?.43:foe.phaseThree?.53:foe.phaseTwo?.72:foe.hp<80?.62:.87);
        foe.windup=foe.windupLength;
        foe.attackDirection=facing(foe,target);
        foe.attackTarget=target;
        if(foe.role==='ram') game.audio.playAt('beetleScuff',foe);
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
      if(shot.arrow){
        const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.24));
        for(let i=0;i<steps && shot.life>0;i++){
          shot.x+=dx/steps;
          shot.y+=dy/steps;
          shot.life-=dt/steps;
          if(shot.life<=0 || world.blocked(shot.x,shot.y) || !world.sameCombatSpace(shot)){
            if(world.blocked(shot.x,shot.y)){shot.x-=dx/steps;shot.y-=dy/steps;}
            shot.life=0;
            if(shot.utility==='firebomb' && world.sameCombatSpace(shot)) this.burstSupplyBomb(shot);
            break;
          }
          const targets=this.workshop?[this.workshop.dummy]:game.foes;
          let impact=null;
          const target=targets.find(foe=>(this.workshop || foe.hp>0) && !foe.hop && !foe.ambush &&
            world.sameCombatSpace(foe) && (foe.kind==='spiderQueen'?
              (impact=world.spiderQueen.arrowPoint(foe,shot)):distance(shot,foe)<(foe.boss?.64:.43)));
          if(!target) continue;
          shot.life=0;
          if(shot.utility==='firebomb'){this.burstSupplyBomb(shot);continue;}
          if(this.workshop){
            target.flash=.22;
            this.workshop.damage+=shot.damage;
            this.workshop.broken=this.addPosture(target,shot.damage*.24,76) || this.workshop.broken;
          }else{
            const previousHP=target.hp;
            this.hurt(target,shot.damage,shot.color,undefined,undefined,.30,true,impact);
            this.applySupplyEffect(target,shot.element,true);
            if(target.hp<previousHP && !shot.summon) this.restoreManaFromHit();
            this.resolveDefeated();
          }
        }
        continue;
      }
      shot.x+=dx;
      shot.y+=dy;
      shot.life-=dt;
      if(shot.life<=0 || world.blocked(shot.x,shot.y)){shot.life=0;continue;}
      const target=this.defenders().find(actor=>actor.hp>0&&distance(shot,actor)<.48);
      if(target){
        combat.enemyHit(target,shot.damage,'#ffb4a1',shot.direction+Math.PI,shot.attackName);
        shot.life=0;
      }
    }
    combat.projectiles=combat.projectiles.filter(shot=>shot.life>0);
  }

  updateRelics(dt){
    const {game}=this,{world}=game;
    let hit=false;
    this.relicBolts=this.relicBolts.filter(bolt=>(bolt.life-=dt)>0);
    for(const wave of this.relicWaves){
      wave.life-=dt;
      if(wave.life<=0) continue;
      wave.x+=Math.cos(wave.angle)*dt*8.6;
      wave.y+=Math.sin(wave.angle)*dt*8.6;
      if(world.blocked(wave.x,wave.y) || !world.sameCombatSpace(wave)){wave.life=0;continue;}
      for(const foe of game.foes){
        if(!foe.hp || foe.hop || wave.hit.has(foe) || !world.sameCombatSpace(foe) || distance(wave,foe)>.69) continue;
        wave.hit.add(foe);
        this.hurt(foe,wave.damage,'#a4f3ff',undefined,undefined,.60,false);
        hit=true;
      }
    }
    this.relicWaves=this.relicWaves.filter(wave=>wave.life>0);
    for(const foe of game.foes){
      if(foe.poison?.until<=game.time && foe.hp>0 && world.sameCombatSpace(foe)){
        this.hurt(foe,foe.boss?3:6,'#a8d078',undefined,undefined,0,false);
        if(--foe.poison.ticks) foe.poison.until+=.45;
        else foe.poison=null;
        hit=true;
      }
      const drain=foe.soulDrain;
      if(!drain || !foe.hp || drain.visit!==world.areaVisit || !world.sameCombatSpace(foe)) continue;
      drain.wait-=dt;
      if(drain.wait>0) continue;
      const hpBefore=foe.hp;
      const damage=Math.min(hpBefore,drain.damage);
      this.hurt(foe,damage,'#9b69b4',undefined,undefined,0,false);
      if(game.player.hp>0) game.player.hp=Math.min(game.maxLife(),game.player.hp+Math.min(hpBefore-foe.hp,drain.healing));
      if(foe.boss) drain.healing=0;
      drain.wait+=.29;
      if(--drain.ticks===0) foe.soulDrain=null;
      hit=true;
    }
    if(hit) this.resolveDefeated();
  }

  strikeRelic(weapon,targets){
    const {game}=this,{player,world}=game;
    const {relic}=weapon;
    if(relic.kind==='wave'){
      const angle=game.aim;
      this.relicWaves.push({x:player.x+Math.cos(angle)*.34,y:player.y+Math.sin(angle)*.34,
        angle,life:.65,damage:relic.damage,hit:new Set()});
      game.audio.play('mistSweep');
    }else if(relic.kind==='storm' && targets.length){
      const struck=new Set(targets);
      for(const foe of targets){
        this.relicBolts.push({to:foe,kind:'storm',life:.28});
        if(foe.hp) this.hurt(foe,relic.damage,'#fff0ae',undefined,undefined,.8,false);
        const next=game.foes.filter(other=>other.hp && !struck.has(other) && world.sameCombatSpace(other) && distance(foe,other)<3.15)
          .sort((a,b)=>distance(foe,a)-distance(foe,b))[0];
        if(!next) continue;
        struck.add(next);
        this.relicBolts.push({from:foe,to:next,kind:'storm',life:.28});
        this.hurt(next,Math.round(relic.damage*.65),'#fff0ae',undefined,undefined,.75,false);
      }
      game.audio.play('wardCounter');
    }else if(relic.kind==='drain'){
      for(const foe of targets) if(foe.hp && foe.soulDrain?.visit!==world.areaVisit)
        foe.soulDrain={wait:.24,ticks:3,damage:foe.boss?2:relic.damage,healing:foe.boss?0:relic.healing,visit:world.areaVisit};
    }else if(relic.kind==='echo' && this.echoCounter>0 && targets.length){
      this.echoCounter=0;
      const foe=targets[0];
      this.relicBolts.push({from:player,to:foe,kind:'echo',life:.28});
      if(foe.hp) this.hurt(foe,relic.damage,'#aaffd7',undefined,undefined,.90,false);
      game.audio.play('mistThrust');
    }
  }

  resolveSwing(strike,weapon) {
    const {game}=this;
    const workshop=this.workshop;
    const damage=Math.round(strike.damage*(game.profile.talents.includes('edge')?1.2:1)*
      (activeArmorSet(game.profile.armor)==='damage'?1.15:1)*(activeBarBuff(game)?.damage??1)*(game.whetstone?1.08:1));
    if(weapon.ranged){
      if(!workshop && this.availableArrows()<1) return;
      const ammo=workshop?null:game.profile.ammoType;
      const element=ammo && game.profile.supplies[ammo]>0?combatSupplies[ammo].ammo:null;
      if(!workshop){
        if(element) game.profile.supplies[ammo]--;
        else game.profile.arrows--;
        game.saveProfile();
      }
      const {player}=game;
      let direction=game.aim;
      if(game.lockedTarget?.hp>0 && game.world.sameCombatSpace(game.lockedTarget)){
        const locked=game.lockedTarget;
        const point=locked.kind==='spiderQueen'?
          game.world.spiderQueen.meleePoint(locked,player,direction,weapon.reach,Math.PI):locked;
        if(point) direction=facing(player,point);
      }
      else if(!workshop){
        const target=game.foes.filter(foe=>foe.hp>0 && !foe.hop && !foe.ambush &&
          (foe.kind!=='spiderQueen' || foe.phase==='body') &&
          distance(player,foe)<=weapon.reach && game.world.sameCombatSpace(foe) &&
          Math.abs(angleDelta(facing(player,foe),direction))<.41)
          .sort((a,b)=>distance(player,a)-distance(player,b))[0];
        if(target) direction=facing(player,target);
      }
      const power=weapon.shotPower??0;
      const speed=12+power*7;
      this.projectiles.push({x:player.x,y:player.y,direction,damage,speed,life:weapon.reach*(.75+.25*power)/speed,
        color:weapon.color,region:game.area().id,arrow:true,element});
      game.audio.play('rapierReady',.35);
      return;
    }
    if(strike.sound) game.audio.play(strike.sound);
    let hit=false;
    let quickCounter=false;
    const relicTargets=[];
    const oil=!workshop && this.weaponOil?.weapon===this.swingWeapon?this.weaponOil:null;
    const poised=weapon.style==='rapier' && this.riposteTime>0;
    const heated=!workshop && game.profile.talisman==='emberband' && weapon.style==='maul' && this.talismanCharge>0;
    const targets=workshop?[workshop.dummy]:game.foes;
    for(const foe of targets){
      const hand=foe.eyeFinale?.startsWith('hand');
      const reach=strike.reach+(poised?.16:0)+(hand?.55:0);
      const arc=(strike.arc??1.05)+(hand?.22:0);
      const point=foe.kind==='spiderQueen'?game.world.spiderQueen.meleePoint(foe,game.player,game.aim,reach,arc):foe;
      if(!point) continue;
      const gap=distance(game.player,point);
      if((workshop || foe.hp>0) && !foe.hop && game.world.sameCombatSpace(foe) &&
         gap<reach && Math.abs(angleDelta(facing(game.player,point),game.aim))<arc){
        const riposte=poised&&!hit;
        const fire=heated&&!hit;
        const opening=workshop?.mode==='opening' || foe.opening>0 && !foe.windup && !foe.lunge && !foe.intent;
        const puncture=weapon.style==='rapier' && opening;
        const posture=(weapon.postureBonus??1)*(weapon.style==='maul' && opening?1.55:1)*(fire?1.30:1);
        const tip=weapon.tipBonus && gap>=strike.reach*.75;
        const total=Math.round((tip?damage*weapon.tipBonus:damage)*(hand && opening?1.24:1))+
          (riposte?12:fire?10:0)+(puncture?5:0);
        if(workshop){
          foe.flash=.22;
          workshop.damage+=total;
          workshop.broken=this.addPosture(foe,total*.8*posture,76) || workshop.broken;
        }else this.hurt(foe,total,tip?weapon.metal[2]:riposte||puncture?'#ffe9b1':fire?'#ffa36e':weapon.color,undefined,undefined,posture,true,point);
        if(oil) this.applySupplyEffect(foe,oil.effect);
        if(weapon.relic) relicTargets.push(foe);
        quickCounter ||= puncture;
        hit=true;
      }
    }
    if(!workshop){
      if(weapon.relic) this.strikeRelic(weapon,relicTargets);
      this.resolveDefeated();
    }
    if(hit){
      if(oil && --oil.hits===0) this.weaponOil=null;
      if(!workshop) this.restoreManaFromHit();
      if(quickCounter) game.attack=Math.max(0,game.attack-.065);
      if(heated){
        this.talismanCharge=0;
        game.audio.play('charmHeat');
      }
      if(poised){
        this.riposteTime=0;
        game.stamina=Math.min(game.maxEnergy(),game.stamina+7);
        game.audio.play('rapierReady');
      }
      const heavy=weapon.style==='maul'||this.swingWeapon==='axe'||weapon.model==='greatsword';
      const thrust=weapon.style==='rapier'||weapon.model==='spear';
      this.hitStop=weapon.model==='greatsword'?.095:heavy?.083:this.swingWeapon==='reaperscythe'?.026:weapon.model==='scythe'?.044:thrust?.022:.033;
      if(heavy || thrust) game.audio.play(heavy?'hammerHit':'rapierHit');
    }
  }

  restoreManaFromHit(){
    const {game}=this;
    game.mana=Math.min(game.maxMana(),game.mana+3);
  }

  update(dt) {
    const game = this.game;
    const world = game.world;
    const ui = game.ui;
    const combat = this;
    if(this.bombBursts){
      for(const burst of this.bombBursts) burst.age+=dt;
      this.bombBursts=this.bombBursts.filter(burst=>burst.age<.45);
    }
    for(const death of combat.bossDeaths) death.age+=dt;
    combat.bossDeaths=combat.bossDeaths.filter(death=>death.age<death.duration);
    if(combat.eyeEncounter.death) combat.eyeEncounter.death.age=Math.min(3,combat.eyeEncounter.death.age+dt);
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
        if(wave.age>=abilitySpecs.pulse.waveDuration) combat.pulseWave=null;
      }
    }
    if(world.memory?.outcome){
      const memory=world.memory;
      if(combat.playerDeath) combat.playerDeath.age+=dt;
      if(memory.wait>0){
        memory.wait=Math.max(0,memory.wait-dt);
        if(memory.wait===0) ui.showMenu('memory-result');
      }
      return;
    }
    if(!game.active){
      if(combat.riftWake){
        combat.riftWake.age+=dt;
        if(combat.riftWake.age>abilitySpecs.rift.linger) combat.riftWake=null;
      }
      if(combat.playerDeath){
        const death=combat.playerDeath;
        death.age=Math.min(1.2,death.age+dt);
        if(!death.shown && death.age>=.72){
          death.shown=true;
          ui.showDeath(death.lost,death.attack);
        }
      }
      return;
    }
    if(ui.menuType){this.weaponCharge=null;return;}
    combat.sporeSlow=Math.max(0,(combat.sporeSlow??0)-dt);
    if(world.updatePassages(dt)) return;
    world.updateArena();
    if(world.arrivalFocus()) return;
    if(combat.eyeFinale.stage==='rise'){
      combat.eyeFinale.update(dt);
      return;
    }
    if(world.memory) world.memory.elapsed+=dt;
    if(combat.hitStop>0){
      const stopped=Math.min(dt,combat.hitStop);
      combat.hitStop-=stopped;
      dt-=stopped;
      if(dt<=0) return;
    }
    combat.updateItem(dt);
    combat.updateRift(dt);
    combat.updateWeaponCharge(dt);
    if(!game.active) return;
    for(const id of Object.keys(combat.cooldowns)) combat.cooldowns[id]=Math.max(0,combat.cooldowns[id]-dt);
    combat.wardTime=Math.max(0,combat.wardTime-dt);
    combat.riposteTime=Math.max(0,combat.riposteTime-dt);
    combat.mistCounter=Math.max(0,combat.mistCounter-dt);
    combat.echoCounter=Math.max(0,combat.echoCounter-dt);
    combat.guardBreak=Math.max(0,combat.guardBreak-dt);
    if(combat.shieldImpact){
      combat.shieldImpact.age+=dt;
      if(combat.shieldImpact.age>=.24) combat.shieldImpact=null;
    }
    combat.talismanCharge=Math.max(0,combat.talismanCharge-dt);
    combat.wardCharge=Math.max(0,combat.wardCharge-dt);
    if(combat.wardImpact){
      combat.wardImpact.age+=dt;
      if(combat.wardTime===0 || combat.wardImpact.age>=.3) combat.wardImpact=null;
    }
    const barBuff=activeBarBuff(game);
    const [dx,dy]=game.input.movement();
    combat.sprintDelay=Math.max(0,combat.sprintDelay-dt);
    const guarding=combat.guarding;
    combat.sprinting=Boolean((dx||dy) && !guarding && game.input.sprinting() && !game.attack && !game.roll && !combat.usingItem && !combat.riftCast && !combat.weaponCharge && combat.sprintDelay===0 && game.stamina>0);
    if(combat.sprinting){
      game.stamina=Math.max(0,game.stamina-dt*(game.profile.talents.includes('ironstride')?16:20));
      if(game.stamina===0) combat.sprintDelay=1.05;
    }
    const ice=game.foes.find(foe=>foe.frostField)?.frostField;
    const frozen=ice && frostFieldAt(ice,game.player.x,game.player.y);
    if((dx || dy) && !game.attack && !game.roll && !combat.riftCast){
      const tipsy=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:barBuff?.tipsy??0;
      game.aim=Math.atan2(dy,dx)-Math.PI/4+tipsy*.45*Math.sin(game.time*1.7)*Math.sin(game.time*.63+1);
      const wading=world.floodwater(game.player.x,game.player.y);
      const {x,y}=game.player;
      const speed=combat.weaponCharge?0:guarding?2.45:combat.usingItem?2:combat.sprinting?6.65:4.05;
      const sanded=(game.banditSandUntil??0)>game.time;
      const brokenGround=game.area().id==='heart' && combat.eyeEncounter.crossesFissure(x,y);
      const slow=sanded?.68:
        world.spiderQueen.webbed(game.player)?.39:
        combat.sporeSlow?.68:frozen?.68:wading?.74:brokenGround?.51:1;
      world.move(game.player,game.aim,dt*speed*slow);
      if(game.player.x!==x || game.player.y!==y) game.audio.step(combat.sprinting,Boolean(combat.usingItem));
      const exit=combat.weaponCharge?null:world.exitAlong(game.aim);
      if(exit) world.travel(exit);
    }
    if(game.roll){
      world.move(game.player,game.aim,dt*(3.25+4.8*Math.sin(game.roll/rollDuration*Math.PI))*(frozen?1.12:1));
      game.roll = Math.max(0,game.roll-dt);
      game.particles.push({x:game.player.x,y:game.player.y,z:game.player.elevation+.3,dir:game.aim+Math.PI,speed:1,age:.28,color:'#8fffe3',glyph:'0'});
    }
    if(game.attack){
      const weapon=combat.swingSpec;
      const previous = game.attack;
      game.attack = Math.max(0,game.attack-dt*(game.profile.talents.includes('celerity')?1.25:1));
      if(weapon.style==='rapier'){
        const thrustTime=clamp(previous-weapon.impact,0,.105)-clamp(game.attack-weapon.impact,0,.105);
        if(thrustTime>0) world.move(game.player,game.aim,thrustTime*4.8);
      }
      for(const strike of weapon.strikes??[weapon]){
        if(previous>strike.impact && game.attack<=strike.impact){
          combat.resolveSwing(strike,weapon);
          if(!game.active) return;
        }
      }
    }
    world.updateArena(dt);
    if(world.arrivalFocus()) return;
    if(combat.workshop){
      combat.updateWorkshop(dt);
      combat.updateProjectiles(dt);
    }else{
      for(const foe of game.foes) combat.updateFoe(foe,dt);
      combat.updateProjectiles(dt);
      if(!game.adminPassive) world.spiderQueen.updateFields(dt);
      combat.updateRelics(dt);
      if(game.player.hp>0 && !game.adminPassive) combat.eyeEncounter.update(dt);
      if(!game.adminPassive) combat.eyeFinale.update(dt);
      if(game.player.hp>0){combat.companion.update(dt);combat.companion.updateSummons(dt);}
    }
    combat.manaDelay=Math.max(0,combat.manaDelay-dt);
    if(!combat.riftCast && !combat.manaDelay) game.mana=Math.min(game.maxMana(),game.mana+dt*(3.2+(barBuff?.mana??0)));
    combat.lifeDelay=Math.max(0,combat.lifeDelay-dt);
    if(!combat.workshop && game.player.hp>0){
      const recovery=Number(combat.lifeDelay===0 && game.profile.talents.includes('mending'))*3+(barBuff?.life??0);
      if(recovery) game.player.hp=Math.min(game.maxLife(),game.player.hp+dt*recovery);
    }
    if(!game.attack && !game.roll && !combat.usingItem && !combat.sprinting && !guarding && combat.sprintDelay===0) game.stamina = Math.min(game.maxEnergy(),game.stamina+dt*(game.profile.talents.includes('renewal')?35.1:27)*(barBuff?.energy??1));
    if(!game.player.hp){
      if(world.memory){
        combat.eyeEncounter.cancel();
        game.audio.play('death');
        combat.playerDeath={age:0,attack:combat.fatalAttack};
        world.finishMemory(false);
        return;
      }
      game.active=false;
      combat.eyeEncounter.cancel();
      game.audio.play('death');
      const lost=game.profile.xp;
      combat.playerDeath={age:0,lost,shown:false,attack:combat.fatalAttack};
      game.attack=game.roll=0;
      combat.riftCast=null;
      combat.clearTechniques();
      const droppedCoins=game.profile.coins;
      game.profile.echo=lost>0 || droppedCoins>0
        ?{area:game.area().id,x:game.player.x,y:game.player.y,xp:lost,coins:droppedCoins}:null;
      game.profile.coins=0;
      game.profile.xp=0;
      game.saveProfile();
    }
  }
}
