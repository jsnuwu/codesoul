import { weapons, mapLimit, areas, normalizeWeaponLoadout } from "./data.js";
import { clamp, facing } from "./math.js";
import { World } from "./world.js";
import { Combat } from "./combat.js";
import { GameInterface } from "./interface.js";
import { SceneRenderer } from "./renderer.js";
import { TerrainRenderer } from "./terrain.js";
import { CharacterRenderer } from "./characters.js";
import { GlyphRenderer } from "./glyphs.js";
import { BackgroundEye } from "./eye.js";
import { SaveStore, defaultProfile } from "./save-store.js";
import { GameAudio } from "./audio.js";

export class Game {
  constructor(canvas) {
    this.saveStore = new SaveStore();
    this.profile = this.saveStore.load();
    this.audio = new GameAudio(this);
    this.keys = new Set();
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

  runComplete() {
    return areas.every(section=>section.optional || this.profile.runCleared.includes(section.id));
  }

  maxLife() {
    return 100+(this.profile.talents.includes('vigor')?25:0);
  }

  maxEnergy() {
    return 100+(this.profile.talents.includes('breath')?20:0)+(this.profile.talents.includes('endurance')?30:0);
  }

  equipped() {
    return weapons[this.profile.weapon];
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
    normalizeWeaponLoadout(this.profile);
    if(this.world.memory){ui.refreshStatus();return;}
    this.saveStore.write(this.profile);
    this.world.chartDirty=false;
    this.world.chartSinceSave=0;
    ui.refreshStatus();
  }

  reset({wake=false}={}) {
    const ui = this.ui;
    const world = this.world;
    const sceneRenderer = this.sceneRenderer;
    const combat = this.combat;
    ui.showMenu('');
    combat.finishPractice();
    world.visited.delete(this.area().id);
    const checkpoint=wake?areas.findIndex(area=>area.id===this.profile.checkpoint):-1;
    if(checkpoint>=0){
      this.profile.area=checkpoint;
      world.visited.delete(this.area().id);
    }
    const spawn=checkpoint>=0?this.area().shrine:this.area().entry||
      {x:this.profile.area===0?-2:-mapLimit+1.35,y:this.profile.area===0?2:.55};
    this.player={...spawn,hp:this.maxLife(),flash:0,elevation:world.groundHeight(spawn.x,spawn.y)};
    if(wake){
      if(checkpoint>=0) combat.companion.rest();
      sceneRenderer.cameraLift=0;
    }
    sceneRenderer.camera=[this.player.x*.76,this.player.y*.76];
    world.prepareArea();
    world.resetPassages();
    combat.eyeEncounter.reset();
    this.stamina=this.maxEnergy();
    ui.refreshStatus();
    this.particles=[];
    combat.projectiles=[];
    combat.sprinting=false;
    combat.usingItem=null;
    combat.smokeTime=0;
    combat.emptyCans=[];
    combat.sprintDelay=0;
    combat.lifeDelay=0;
    combat.hitStop=0;
    combat.attackSpec=null;
    combat.fatalAttack=null;
    combat.playerDeath=null;
    combat.resultDelay=0;
    this.aim=this.foes.length?facing(this.player,this.foes[0]):0;
    combat.companion.rejoin();
    sceneRenderer.worldReveal.reset(this.player,this.aim);
    this.attack=this.roll=combat.wardTime=0;
    combat.resetAbilities();
    combat.nextSide=1;
    this.active=true;
    ui.result.hidden=true;
    ui.result.removeAttribute('data-death');
    ui.deathCause.hidden=true;
    ui.resultButton.dataset.wake='no';
    ui.findPreview.hidden=true;
    ui.findUntil=0;
    ui.exploreButton.hidden=true;
    ui.resultButton.dataset.newRun='no';
    if(wake) this.saveProfile();
  }

  restartRun() {
    const world = this.world;
    const sceneRenderer = this.sceneRenderer;
    const ui = this.ui;
    world.visited.clear();
    world.chartCell=null;
    world.machineUntil=0;
    const {playerName,audio,effectStrength}=this.profile;
    this.profile={...defaultProfile(),playerName,audio,effectStrength};
    ui.invItem=null;
    ui.invTab='weapons';
    ui.mapArea=null;
    sceneRenderer.zoom=sceneRenderer.targetZoom=1;
    sceneRenderer.cameraLift=0;
    this.reset();
    this.saveProfile();
    ui.notify('Neuer Durchlauf · Mooswiese');
  }

  frame(now) {
    const dt = Math.min(.05, (now - this.previous) / 1000);
    this.previous = now;
    this.time += dt;
    this.combat.update(dt);
    if(this.active && !this.ui.menuType && !this.world.memory) this.world.chart(dt);
    this.audio.update();
    this.ui.updatePrompts();
    if(this.ui.menuType==='machine') this.ui.updateMachine();
    for(const a of [this.player,...this.foes]){
      const target=this.world.groundHeight(a.x,a.y);
      a.elevation+=(target-a.elevation)*(1-Math.exp(-dt*17));
    }
    this.sceneRenderer.updateCamera(dt);
    this.sceneRenderer.renderFrame(now, dt);
    requestAnimationFrame(this.frame);
  }

  bindInput() {
    const ui = this.ui;
    const world = this.world;
    const combat = this.combat;
    const sceneRenderer = this.sceneRenderer;
    window.addEventListener('pointerdown',()=>this.audio.unlock(),{capture:true,passive:true});
    window.addEventListener('keydown', e => {
      this.audio.unlock();
      const key = e.key.toLowerCase();
      if(key==='escape'){
        if(!e.repeat){
          e.preventDefault();
          if(world.memory?.outcome) world.leaveMemory();
          else ui.showMenu(ui.menuType?'':'pause');
        }
        return;
      }
      if(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if(world.memory && ['i','q','k','m','l','r'].includes(key)) return;
      if(ui.menuType==='pause') return;
      const screens={q:'wheel',i:'bag',k:'skills',m:'map',l:'journal'};
      if(ui.menuType==='restart') return;
      if(key in screens){
        if(!e.repeat && (ui.menuType || this.active)){
          e.preventDefault();
          if(key==='m' && ui.menuType!=='map') ui.mapArea=null;
          ui.showMenu(ui.menuType===screens[key]?'':screens[key]);
        }
        return;
      }
      if(ui.menuType) return;
      if(key===' ' && this.active) e.preventDefault();
      this.keys.add(key);
      if(e.repeat) return;
      if(key==='e') world.interact();
      if(key==='t') world.openShrine();
      if(key==='f' && this.active) combat.cyclePotion();
      if(key==='x') combat.usePotion();
      if(key==='g') combat.usePotion('companion');
      if(key==='h') combat.companion.recall();
      if(key==='1') combat.useAbility('pulse');
      if(key==='2') combat.useAbility('ward');
      if(key==='3') combat.useAbility('rift');
      if(key === 'j') combat.strike();
      if(key === ' ') combat.dodge();
      if(key === 'r') ui.showMenu('restart');
    });
    window.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
    window.addEventListener('pagehide',()=>{
      if(this.world.chartDirty && !this.world.memory) this.saveStore.write(this.profile);
    });
    sceneRenderer.canvas.addEventListener('pointerdown', e => { if(e.button===0) combat.strike(); });
    sceneRenderer.canvas.addEventListener('wheel', e => {
      e.preventDefault();
      sceneRenderer.targetZoom = clamp(sceneRenderer.targetZoom*Math.exp(-e.deltaY*.0015),.66,3.8);
    },{passive:false});
  }

  start() {
    this.bindInput();
    this.ui.bindControls();
    this.reset();
    this.active = false;
    this.ui.showWelcome(this.runComplete());
    requestAnimationFrame(this.frame);
  }
}
