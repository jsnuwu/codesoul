import { bossIndex, maxMana, forgedWeapon, mapLimit, areas, activeArmorSet, limitPotionStock, normalizeWeaponLoadout } from "../config/data.js";
import { clamp, facing } from "../core/math.js";
import { World } from "../world/world.js";
import { Combat } from "../combat/combat.js";
import { GameInterface } from "../ui/interface.js";
import { SceneRenderer } from "../rendering/renderer.js";
import { TerrainRenderer } from "../world/terrain.js";
import { CharacterRenderer } from "../characters/characters.js";
import { GlyphRenderer } from "../rendering/glyphs.js";
import { BackgroundEye } from "../enemies/bosses/eye.js";
import { SaveStore, defaultProfile } from "../core/save-store.js";
import { GameAudio } from "../audio/audio.js";
import { GameInput } from "../ui/controls.js";
import { createAdminProfile } from "../core/admin.js";

export class Game {
  constructor(canvas, {storage}={}) {
    this.saveStore = new SaveStore(storage);
    const saved=this.saveStore.read();
    this.profile=saved??defaultProfile();
    this.freshRun=!saved;
    this.adminMode=false;
    this.adminGod=false;
    this.adminPassive=false;
    this.adminTimeScale=1;
    this.adminEnemiesCleared=false;
    this.audio = new GameAudio(this);
    this.keys = new Set();
    this.input=new GameInput(this,storage);
    this.time = 0;
    this.previous = performance.now();
    this.active = false;
    this.world = new World(this);
    this.combat = new Combat(this);
    this.ui = new GameInterface(this);
    this.sceneRenderer = new SceneRenderer(this, canvas);
    this.terrain = new TerrainRenderer(this);
    this.models = new CharacterRenderer(this);
    this.typography = new GlyphRenderer(this);
    this.backgroundEye = new BackgroundEye(this);
    this.frame = this.frame.bind(this);
  }

  area() {
    return areas[this.profile.area];
  }

  maxLife() {
    return 100+(this.profile.talents.includes('vigor')?25:0)+(activeArmorSet(this.profile.armor)==='life'?25:0);
  }

  maxEnergy() {
    return 115+(this.profile.talents.includes('breath')?20:0)+(this.profile.talents.includes('endurance')?30:0)+(activeArmorSet(this.profile.armor)==='stamina'?30:0);
  }

  maxMana() {
    return maxMana;
  }

  equipped() {
    const workshop=this.combat?.workshop;
    const id=workshop?.id??this.profile.weapon;
    return forgedWeapon(id,workshop?workshop.path:this.profile.forged[id],this.profile.weaponLevels?.[id]);
  }

  xpNeeded() {
    return 60+(this.profile.level-1)*35;
  }

  gainExperience(amount) {
    this.profile.xp+=amount;
    let advanced=false;
    while(this.profile.xp>=this.xpNeeded()){
      this.profile.xp-=this.xpNeeded();
      this.profile.level++;
      if(this.profile.level%2===0) this.profile.points++;
      advanced=true;
    }
    this.saveProfile();
    return advanced;
  }

  saveProfile() {
    const ui = this.ui;
    if(!this.active && !this.adminMode && !this.saveStore.read()){ui.refreshStatus();return;}
    normalizeWeaponLoadout(this.profile);
    if(this.world.memory){ui.refreshStatus();return;}
    this.profile.mana=this.mana??this.maxMana();
    if(this.adminMode && !this.saveAdminProfile()) return false;
    if(!this.adminMode) this.saveStore.write(this.profile);
    this.world.chartDirty=false;
    this.world.chartSinceSave=0;
    ui.refreshStatus();
    return true;
  }

  saveAdminProfile(profile=this.profile){
    const saved=this.saveStore.writeAdmin(profile);
    if(!saved) this.ui.notify('Admin-Spielstand konnte nicht gespeichert werden');
    return saved;
  }

  reset({wake=false,beginRun=true,restoreMana=false,skipRewards=false}={}) {
    const ui = this.ui;
    const world = this.world;
    const sceneRenderer = this.sceneRenderer;
    const combat = this.combat;
    ui.showMenu('');
    combat.finishWorkshop();
    if(!world.canAccessArea(this.area().id)) this.profile.area=areas.findIndex(area=>area.id==='ford');
    world.visited.delete(this.area().id);
    const checkpoint=wake?areas.findIndex(area=>area.id===this.profile.checkpoint && world.canAccessArea(area.id)):-1;
    if(checkpoint>=0){
      this.profile.area=checkpoint;
      world.visited.delete(this.area().id);
    }
    const spawn=checkpoint>=0?(this.profile.bossRest && world.restStone()?.boss===this.profile.bossRest?world.restStone():this.area().shrine):this.area().entry||
      {x:this.profile.area===0?-2:-mapLimit+1.35,y:this.profile.area===0?2:.55};
    this.lockedTarget=null;
    if(wake) limitPotionStock(this.profile,true);
    this.player={...spawn,hp:this.maxLife(),flash:0,elevation:world.groundHeight(spawn.x,spawn.y)};
    if(wake){
      if(checkpoint>=0) combat.companion.rest();
      sceneRenderer.cameraLift=0;
    }
    sceneRenderer.camera=[this.player.x*.76,this.player.y*.76];
    world.prepareArea();
    world.resetPassages();
    combat.eyeEncounter.reset();
    combat.eyeFinale.reset();
    this.stamina=this.maxEnergy();
    this.mana=restoreMana?(this.profile.mana??this.maxMana()):this.maxMana();
    combat.manaDelay=0;
    ui.refreshStatus();
    this.particles=[];
    combat.projectiles=[];
    combat.sprinting=false;
    combat.usingItem=null;
    this.barBuff=null;
    this.whetstone=false;
    combat.weaponOil=null;
    combat.bombBursts=[];
    combat.smokeTime=0;
    combat.emptyCans=[];
    combat.sprintDelay=0;
    combat.lifeDelay=0;
    combat.hitStop=0;
    combat.attackSpec=null;
    combat.fatalAttack=null;
    combat.playerDeath=null;
    combat.riposteTime=0;
    combat.clearTechniques();
    combat.rollRiposte=false;
    combat.bossDeaths=[];
    this.aim=this.foes.length?facing(this.player,this.foes[0]):0;
    combat.companion.rejoin();
    sceneRenderer.worldReveal.reset(this.player,this.aim);
    this.attack=this.roll=combat.wardTime=0;
    combat.resetAbilities();
    combat.nextSide=1;
    this.active=true;
    ui.result.hidden=true;
    ui.result.removeAttribute('data-death');
    ui.result.removeAttribute('data-main');
    ui.pausedRun=false;
    this.runPausedAt=null;
    ui.deathCause.hidden=true;
    ui.resultButton.dataset.wake='no';
    ui.findPreview.hidden=true;
    ui.findUntil=0;
    const startTimer=beginRun && this.freshRun;
    if(startTimer){
      this.profile.runTiming={start:Date.now(),finish:null};
      this.freshRun=false;
    }
    const claimed=this.profile.claimedLoot.length;
    const rewards=skipRewards?[]:world.claimBossWeapons(this.profile.defeatedBosses);
    if(rewards.length) ui.notify('Beute für bereits besiegte Bosse erhalten');
    if(startTimer || wake || this.profile.claimedLoot.length!==claimed) this.saveProfile();
  }

  restartRun() {
    if(this.adminMode){
      this.profile=createAdminProfile();
      this.freshRun=false;
      this.reset({beginRun:false});
      this.ui.showMenu('admin');
      return;
    }
    const world = this.world;
    const sceneRenderer = this.sceneRenderer;
    const ui = this.ui;
    world.visited.clear();
    world.chartCell=null;
    world.machineUntil=0;
    world.blackjack=null;
    world.roulette=null;
    world.rouletteSpin=0;
    world.bossAttempts.clear();
    const {playerName,audio,effectStrength,difficulty}=this.profile;
    this.profile={...defaultProfile(),playerName,audio,effectStrength,difficulty};
    this.freshRun=true;
    ui.invItem=null;
    ui.invTab='weapons';
    ui.mapArea=null;
    ui.journalTab='notes';
    sceneRenderer.zoom=sceneRenderer.targetZoom=1;
    sceneRenderer.cameraLift=0;
    this.reset();
    ui.notify('Neuer Durchlauf · Mooswiese');
  }

  switchSlot(slot,difficulty='normal'){
    if(this.adminMode) return false;
    if(this.world.memory) return false;
    if(this.ui.pausedRun) this.resumeRunTimer();
    if(this.world.chartDirty) this.saveProfile();
    if(this.saveStore.slot!==slot){
      if(!this.saveStore.activate(slot)) return false;
    }
    this.combat.finishWorkshop();
    const saved=this.saveStore.read();
    const {audio,effectStrength}=this.profile;
    this.profile=saved??{...defaultProfile(),audio,effectStrength,difficulty};
    this.freshRun=!saved;
    this.world.visited.clear();
    this.world.chartCell=null;
    this.world.chartDirty=false;
    this.world.machineUntil=0;
    this.world.blackjack=null;
    this.world.roulette=null;
    this.world.rouletteSpin=0;
    this.sceneRenderer.zoom=this.sceneRenderer.targetZoom=1;
    this.ui.invTab='weapons';
    this.ui.invItem=null;
    this.ui.mapArea=null;
    this.ui.journalTab='notes';
    this.reset({wake:Boolean(this.profile.checkpoint),restoreMana:true});
    this.audio.refresh();
    this.ui.notify('Spielstand '+slot+' geladen');
    return true;
  }

  enterAdminMode(){
    const saved=this.saveStore.readAdmin();
    const profile=saved??createAdminProfile();
    if(!saved && !this.saveStore.writeAdmin(profile)) return false;
    this.adminMode=true;
    this.profile=profile;
    this.adminGod=true;
    this.adminPassive=true;
    this.adminTimeScale=1;
    this.adminEnemiesCleared=false;
    this.freshRun=false;
    this.world.visited.clear();
    this.world.chartCell=null;
    this.world.chartDirty=false;
    this.world.machineUntil=0;
    this.world.blackjack=null;
    this.world.roulette=null;
    this.world.rouletteSpin=0;
    this.sceneRenderer.zoom=this.sceneRenderer.targetZoom=1;
    this.audio.refresh();
    this.reset({beginRun:false});
    this.ui.showMenu('admin');
    return true;
  }

  leaveAdminMode(){
    if(!this.adminMode) return false;
    this.saveProfile();
    this.adminMode=false;
    this.adminGod=false;
    this.adminPassive=false;
    this.adminTimeScale=1;
    this.adminEnemiesCleared=false;
    const saved=this.saveStore.read();
    this.profile=saved??defaultProfile();
    this.freshRun=!saved;
    this.world.visited.clear();
    this.world.chartCell=null;
    this.world.chartDirty=false;
    this.world.machineUntil=0;
    this.world.blackjack=null;
    this.world.roulette=null;
    this.world.rouletteSpin=0;
    this.sceneRenderer.zoom=this.sceneRenderer.targetZoom=1;
    this.audio.refresh();
    this.reset({beginRun:false,restoreMana:true,skipRewards:true});
    this.active=false;
    this.ui.showWelcome(Boolean(this.profile.ending));
    return true;
  }

  adminTeleport(index,place='entry'){
    if(!this.adminMode || !areas[index]) return false;
    const area=areas[index];
    const boss=Object.values(bossIndex).find(entry=>entry.index===index)?.foe;
    const entry=area.entry??{x:index===0?-2:-mapLimit+1.35,y:index===0?2:.55};
    const spawn=place==='shrine'?(area.shrine??entry):place==='boss'&&boss?
      {x:boss.x-2.2,y:boss.y+1.2}:entry;
    if(place==='boss' && boss){
      this.profile.defeatedBosses=this.profile.defeatedBosses.filter(id=>id!==boss.bossId);
      this.profile.runCleared=this.profile.runCleared.filter(id=>id!==area.id);
      this.world.visited.delete(area.id);
    }
    this.adminEnemiesCleared=false;
    this.world.caveWorms.reset();
    this.ui.showMenu('');
    this.world.enterArea(index,spawn,0);
    this.player.hp=this.maxLife();
    this.stamina=this.maxEnergy();
    this.mana=this.maxMana();
    this.saveProfile();
    this.ui.showMenu('admin');
    return true;
  }

  adminSetBoss(id,defeated,travel=false){
    if(!this.adminMode || !Object.hasOwn(bossIndex,id)) return false;
    const {index,foe}=bossIndex[id];
    this.profile.defeatedBosses=defeated?
      [...new Set([...this.profile.defeatedBosses,id])]:this.profile.defeatedBosses.filter(boss=>boss!==id);
    if(travel || this.profile.area===index){
      const spawn=travel?{x:foe.x-2.2,y:foe.y+1.2}:this.player;
      this.ui.showMenu('');
      this.world.visited.delete(areas[index].id);
      this.adminEnemiesCleared=false;
      this.world.caveWorms.reset();
      this.world.enterArea(index,spawn,0);
      this.player.hp=this.maxLife();
      this.stamina=this.maxEnergy();
      this.mana=this.maxMana();
    }
    this.saveProfile();
    this.ui.showMenu('admin');
    return true;
  }

  adminClearFoes(){
    if(!this.adminMode) return false;
    this.foes=[];
    this.adminEnemiesCleared=true;
    this.combat.projectiles=[];
    this.combat.bossDeaths=[];
    this.combat.eyeEncounter.cancel();
    this.combat.eyeFinale.reset();
    this.world.spiderQueen.reset();
    this.world.caveWorms.reset();
    this.world.visited.set(this.area().id,[]);
    this.ui.updateEncounterBar();
    this.saveProfile();
    return true;
  }

  setAdminPassive(enabled){
    if(!this.adminMode) return false;
    this.adminPassive=Boolean(enabled);
    if(this.adminPassive){
      this.combat.projectiles=[];
      for(const foe of this.foes){
        foe.alert=false;
        foe.windup=0;
        foe.lunge=0;
        foe.attackTarget=null;
      }
    }
    return true;
  }

  adminRespawnFoes(){
    if(!this.adminMode) return false;
    const region=this.area().id;
    this.profile.runCleared=this.profile.runCleared.filter(id=>id!==region);
    this.profile.defeatedBosses=this.profile.defeatedBosses.filter(id=>bossIndex[id]?.index!==this.profile.area);
    this.world.visited.delete(region);
    this.adminEnemiesCleared=false;
    this.world.caveWorms.reset();
    this.world.enterArea(this.profile.area,{...this.player},this.aim);
    this.saveProfile();
    return true;
  }

  frame(now) {
    const dt = Math.max(0, Math.min(.05, (now - this.previous) / 1000));
    this.previous = now;
    this.step(dt);
    if(!this.ui.result.hasAttribute('data-main')) this.sceneRenderer.renderFrame(now, dt);
    requestAnimationFrame(this.frame);
  }

  step(dt) {
    dt*=this.adminMode?this.adminTimeScale:1;
    this.time += dt;
    this.input.poll();
    if(this.lockedTarget && (!this.foes.includes(this.lockedTarget) || !this.world.sameCombatSpace(this.lockedTarget) ||
      Math.hypot(this.lockedTarget.x-this.player.x,this.lockedTarget.y-this.player.y)>11)) this.lockedTarget=null;
    if(this.adminGod){
      this.player.hp=this.maxLife();
      this.stamina=this.maxEnergy();
      this.mana=this.maxMana();
    }
    this.combat.update(dt);
    if(this.adminGod){
      this.player.hp=this.maxLife();
      this.stamina=this.maxEnergy();
      this.mana=this.maxMana();
    }
    this.world.updateEscort(dt);
    this.world.pondDuck.update(dt);
    if(!this.adminPassive && !this.adminEnemiesCleared) this.world.caveWorms.update(dt);
    if(this.active && !this.ui.menuType && !this.world.memory) this.world.chart(dt);
    this.audio.update();
    this.ui.updatePrompts();
    this.input.updateTouch();
    if(this.ui.menuType==='machine') this.ui.updateMachine();
    for(const a of [this.player,...this.foes]){
      const target=this.world.groundHeight(a.x,a.y);
      a.elevation+=(target-a.elevation)*(1-Math.exp(-dt*17));
    }
    this.sceneRenderer.updateCamera(dt);
  }

  pauseRunTimer(){
    const timing=this.profile.runTiming;
    if(!this.runPausedAt && timing && timing.finish==null) this.runPausedAt=Date.now();
  }

  resumeRunTimer(){
    const timing=this.profile.runTiming;
    if(this.runPausedAt && timing && timing.finish==null){
      timing.start+=Date.now()-this.runPausedAt;
      this.runPausedAt=null;
      this.saveProfile();
    }
  }

  toMainMenu(){
    this.pauseRunTimer();
    this.saveProfile();
    this.active=false;
    this.ui.pausedRun=true;
    this.input.clearHeld();
    this.ui.showWelcome(Boolean(this.profile.ending));
  }

  resumeRun(){
    const {ui}=this;
    this.resumeRunTimer();
    ui.pausedRun=false;
    ui.showMenu('');
    ui.result.hidden=true;
    ui.result.removeAttribute('data-main');
    this.active=true;
  }

  controlAction(action){
    const {ui,world,combat}=this;
    if(world.endingAge!==null) return;
    if(action==='pause'){
      if(combat.workshop && !ui.menuType){
        combat.finishWorkshop();
        return;
      }
      if(world.memory?.outcome) world.leaveMemory();
      else if(ui.menuType) ui.showMenu('');
      else if(this.active && !world.memory) this.toMainMenu();
      else if(this.active) ui.showMenu('pause');
      return;
    }
    if(world.arrivalFocus() || combat.eyeFinale.stage==='rise') return;
    if(combat.workshop && action==='padMenu'){
      ui.showMenu('workshop');
      return;
    }
    if(combat.workshop && !['interact','strike','dodge','zoomIn','zoomOut','guard'].includes(action)) return;
    const menus=['wheel','bag','skills','map','journal','padMenu'];
    if(world.memory && (menus.includes(action) && action!=='padMenu' || action==='restart')) return;
    if(ui.menuType==='pause'||ui.menuType==='restart'||ui.menuType==='bindings'||ui.menuType==='saves') return;
    if(menus.includes(action)){
      if(ui.menuType || this.active){
        if(action==='map' && ui.menuType!=='map') ui.mapArea=null;
        ui.showMenu(ui.menuType===action?'':action);
      }
      return;
    }
    if(ui.menuType || !this.active) return;
    const actions={
      interact:()=>world.interact(),shrine:()=>world.openShrine(),
      lockOn:()=>{
        const gap=foe=>Math.hypot(foe.x-this.player.x,foe.y-this.player.y);
        this.lockedTarget=this.lockedTarget?null:this.foes.filter(foe=>foe.hp>0 && gap(foe)<9 &&
          world.sameCombatSpace(foe) && this.sceneRenderer.worldReveal.visibility(foe.x,foe.y)>.25)
          .sort((a,b)=>gap(a)-gap(b))[0]??null;
      },
      cycle:()=>combat.cyclePotion(),item:()=>combat.usePotion(),
      healFox:()=>combat.usePotion('companion'),recallFox:()=>combat.companion.recall(),
      pulse:()=>combat.useAbility('pulse'),ward:()=>combat.useAbility('ward'),rift:()=>combat.useAbility('rift'),
      strike:()=>combat.strike(true),dodge:()=>combat.dodge(),restart:()=>ui.showMenu('restart'),
      zoomIn:()=>this.zoomBy(1.19),zoomOut:()=>this.zoomBy(1/1.19)
    };
    actions[action]?.();
  }

  zoomBy(factor){
    const renderer=this.sceneRenderer;
    renderer.targetZoom=clamp(renderer.targetZoom*factor,.66,3.8);
  }

  bindInput() {
    const {world,combat,sceneRenderer,input}=this;
    input.bindTouch();
    window.addEventListener('pointerdown',event=>{
      this.audio.unlock();
      input.use(event.pointerType==='touch'?'touch':'keyboard');
    },{capture:true,passive:true});
    window.addEventListener('keydown',event=>input.keyboard(event));
    window.addEventListener('keyup',event=>input.release(event.key));
    window.addEventListener('blur',()=>{input.clearHeld();combat.weaponCharge=null;});
    window.addEventListener('pagehide',()=>{
      if(!world.memory && (world.chartDirty || this.profile.mana!==this.mana)){
        this.profile.mana=this.mana;
        if(this.adminMode) this.saveAdminProfile();
        else this.saveStore.write(this.profile);
      }
    });
    sceneRenderer.canvas.addEventListener('pointerdown',event=>{
      if(event.button===0 && event.pointerType!=='touch' && world.endingAge===null) combat.strike();
    });
    sceneRenderer.canvas.addEventListener('wheel',event=>{
      event.preventDefault();
      input.use('keyboard');
      this.zoomBy(Math.exp(-event.deltaY*.0015));
    },{passive:false});
  }

  start({schedule=true}={}) {
    this.bindInput();
    this.ui.bindControls();
    this.input.refreshLabels();
    this.reset({beginRun:false,restoreMana:true});
    this.active = false;
    this.ui.showWelcome(Boolean(this.profile.ending));
    if(schedule) requestAnimationFrame(this.frame);
  }
}
