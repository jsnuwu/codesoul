import { PondDuck } from "../characters/duck.js";
import { CaveWorms, caveOpen } from "./cave.js";
import { difficultyOf, trophyHallBounds, combatSupplies, depthLift, depthEntrance, depthSurface, surfaceDepthLift, undergroundRegions, wardrobeItems, armorDyes, respecPrice, slotPrices, smithServices, bossHints, servicePrices, bossPacing, areaWeaponCaps, bossMaterials, endgameUnlocked, materials, upgradePrices, smithUpgradeCap, smithWeaponCap, smithTierOffers, weaponGrade, weaponCapacity, weaponSaleValue, weaponDismantleValue, casinoHall, serpentIslands, areas, weapons, armorItems, keepsakes, potions, potionLimit, limitPotionStock, talismans, armorMachine, shopCatalog, lootItemName, mapLimit, routes, mistBridge, fordAmbushTiming, courierCaptain, forgeCost, forgePaths, bossIndex, bossWeaponLoot, endings, hollowWall, hotPassage, wagonRoute, returnLamps, drainValve, sluiceLanes, bossRooms, arenaGateHalf, actOneBosses, actTwoBosses, actTwoRequired, actTwoWins, fordMillSluice, reaperGrave, rollWeightedLoot } from "../config/data.js";
import { clamp, distance, facing } from "../core/math.js";
import { ashenwatchHouses, ashenwatchWalls, cityBuildings, hillside, hillRadius, landscapes, reliefHeight, trailCoverage } from "./landscape.js";
import { chartSize, surveyTerrain } from "./cartography.js";
import { EyeEncounter } from "../enemies/bosses/eye-encounter.js";
import { SpiderQueenEncounter } from "../enemies/bosses/spider-queen.js";
import { bossArrivals } from "../enemies/bosses/boss-arrival.js";
import { spitMaggots } from "../enemies/minions/depth-combat.js";
import { BanditManager } from "../enemies/minions/bandit.js";

export class World {
  constructor(game) {
    this.game = game;
    this.caveWorms = new CaveWorms(game);
    this.pondDuck = new PondDuck(game);
    this.chests = [];
    this.visited = new Map();
    this.machineUntil = 0;
    this.blackjack=null;
    this.roulette=null;
    this.rouletteSpin=0;
    this.chartCell=null;
    this.chartSinceSave=0;
    this.chartDirty=false;
    this.memory=null;
    this.endingAge=null;
    this.wagon=null;
    this.lastArrival=null;
    this.heatHintAt=0;
    this.areaVisit=0;
    this.spiderQueen=new SpiderQueenEncounter(game);
    this.bossAttempts=new Set();
    this.bandits=new BanditManager(game);
    this.resetPassages();
  }

  resetPassages() {
    this.areaVisit++;
    this.arenaFight=null;
    this.openFight=null;
    this.openSeen=new Set();
    this.fordAmbush=null;
    this.bossIntro=null;
    this.spiderQueen.reset();
    this.arenaEntered=null;
    this.restKindled=null;
    this.game.lockedTarget=null;
    this.bridgeAge=null;
    this.bridgeFromEast=false;
    this.gateOpening=null;
    this.passage=null;
    this.holePassage=null;
    this.endingAge=null;
    this.wagon=null;
    this.lastArrival=null;
    this.bandits?.resetVisit();
  }

  arena(region=this.game.area().id){
    return bossRooms[region];
  }

  arenaGate(room=this.arena()){
    if(!room) return null;
    const [west,,,south]=room.bounds;
    return room.side==='west'?{x:west,y:room.gate,angle:Math.PI/2}:{x:room.gate,y:south,angle:0};
  }

  restStone(region){
    const room=this.arena(region);
    if(!room) return null;
    const gate=this.arenaGate(room);
    return {boss:room.boss,x:gate.x-(room.side==='west'?1.85:0),y:gate.y+(room.side==='south'?1.05:0)};
  }

  arenaFog(){
    const {game}=this,room=this.arena();
    if(!room || this.memory || game.profile.defeatedBosses.includes(room.boss)) return 0;
    return this.arenaEntered===null?1:Math.max(0,1-(game.time-this.arenaEntered)/.75);
  }

  nearbyRestStone(){
    const spot=this.restStone();
    return spot && !this.arenaFight && distance(spot,this.game.player)<1.06?spot:null;
  }

  insideArena(point,room=this.arena(),margin=0){
    if(!room) return false;
    const [west,north,east,south]=room.bounds;
    return point.x>west+margin && point.x<east-margin && point.y>north+margin && point.y<south-margin;
  }

  arenaWall(x,y){
    const room=this.arena();
    if(!room) return false;
    const [west,north,east,south]=room.bounds;
    const band=.19;
    const closed=this.arenaFight===room.boss || this.memory?.id===room.boss;
    if(x>=west-band && x<=east+band){
      if(Math.abs(y-north)<band) return true;
      if(Math.abs(y-south)<band && (room.side!=='south' || closed || Math.abs(x-room.gate)>=arenaGateHalf)) return true;
    }
    if(y>=north-band && y<=south+band){
      if(Math.abs(x-east)<band) return true;
      if(Math.abs(x-west)<band && (room.side!=='west' || closed || Math.abs(y-room.gate)>=arenaGateHalf)) return true;
    }
    return false;
  }

  sameCombatSpace(actor){
    if(actor.region && actor.region!==this.game.area().id) return false;
    if(this.memory) return true;
    const room=this.arena();
    return !room || this.insideArena(this.game.player,room)===this.insideArena(actor,room);
  }

  pendingBossArrival(foe){
    if(foe.kind==='grubMother') return false;
    return !this.memory && !foe.eyeFinale && bossArrivals[foe.bossId] && !foe.arrivalDone;
  }

  startBossArrival(foe,subtitle){
    const {game}=this;
    const {duration,sound}=bossArrivals[foe.bossId];
    const short=this.bossAttempts.has(foe.bossId) || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.bossAttempts.add(foe.bossId);
    this.bossIntro={foe,subtitle,start:game.time,duration:short?.78:duration};
    game.attack=game.roll=0;
    game.combat.clearTechniques();
    game.combat.finishItem();
    game.audio.playAt(sound,foe,14);
  }

  arrivalFocus(){
    if(this.bossIntro){
      const {foe,start,duration}=this.bossIntro;
      return {foe,t:clamp((this.game.time-start)/duration,0,1)};
    }
    if(this.fordAmbush && !this.fordAmbush.foe?.alert){
      const {started,duration}=this.fordAmbush;
      return {foe:courierCaptain,t:clamp((this.game.time-started)/duration,0,1)};
    }
    const queen=this.spiderQueen.actor;
    if(queen?.phase==='assemble') return {foe:queen,t:clamp((this.game.time-queen.phaseAt)/queen.duration,0,1)};
    return null;
  }

  updateArena(dt=0){
    const {game}=this;
    this.bandits?.update(dt);
    const room=this.arena();
    if(this.memory) return;
    if(this.bossIntro){
      const {foe,start,duration,subtitle}=this.bossIntro;
      if(game.time-start<duration) return;
      this.bossIntro=null;
      foe.arrivalDone=true;
      foe.alert=true;
      if(!room) this.openFight=foe.bossId;
      this.openSeen.add(foe.bossId);
      game.ui.showEncounter('arrival',foe,subtitle);
      if(foe.kind==='grubMother') spitMaggots(game.combat,foe,game.player);
      return;
    }
    const sleeper=game.foes.find(foe=>foe.bossId==='grub-mother' && foe.hp>0 && foe.asleep);
    if(sleeper && !sleeper.wakeTime && distance(game.player,sleeper)<7){
      sleeper.wakeFast=this.bossAttempts.has('grub-mother');
      this.bossAttempts.add('grub-mother');
      sleeper.wakeTime=game.time;
      sleeper.alert=true;
      this.openFight=sleeper.bossId;
      this.openSeen.add(sleeper.bossId);
      game.audio.playAt('spit',sleeper,12);
      game.ui.showEncounter('arrival',sleeper,game.area().name);
      game.ui.notify('Die Madenmutter wacht auf');
    }
    if(!room){
      const emerged=this.updateFordAmbush()??this.spiderQueen.updateEntrance();
      const waiting=game.foes.find(foe=>foe.boss && foe.hp>0 && this.pendingBossArrival(foe) && distance(foe,game.player)<7);
      if(waiting){this.startBossArrival(waiting,game.area().name);return;}
      const near=emerged??game.foes.find(foe=>foe.boss && foe.hp>0 && foe.alert && distance(foe,game.player)<7);
      if(near && this.openFight!==near.bossId){
        this.openFight=near.bossId;
        if(!this.openSeen.has(near.bossId)){
          this.openSeen.add(near.bossId);
          game.ui.showEncounter('arrival',near,game.area().name);
        }
      }
      if(this.openFight && !game.foes.some(foe=>foe.bossId===this.openFight && foe.hp>0 &&
        (foe.phase==='brood' || distance(foe,game.player)<12)))
        this.openFight=null;
      return;
    }
    const boss=game.foes.find(foe=>foe.bossId===room.boss && foe.hp>0 && !foe.eyeFinale);
    if(boss && !this.arenaFight && this.insideArena(game.player,room,.31)){
      this.arenaFight=room.boss;
      this.arenaEntered=game.time;
      game.profile.checkpoint=game.area().id;
      game.profile.bossRest=room.boss;
      game.saveProfile();
      game.audio.play('arenaGate');
      this.startBossArrival(boss,room.name);
      if(game.combat.companion.actor && !this.insideArena(game.combat.companion.actor,room)){
        Object.assign(game.combat.companion.actor,{x:game.player.x,y:game.player.y,elevation:game.player.elevation});
      }
    }
    if(!boss && this.arenaEntered===null && this.insideArena(game.player,room,.31)) this.arenaEntered=game.time;
    if(!boss && this.arenaFight && !game.combat.bossDeaths.some(death=>death.actor.bossId===room.boss) &&
       !game.combat.eyeFinale.covers()){
      this.arenaFight=null;
      game.audio.play('arenaGateOpen');
    }
  }

  spawnFoe(foe,recovery){
    const room=this.arena();
    let {x,y}=foe;
    if(room && !foe.boss && this.insideArena(foe,room)){
      const [west,north,east,south]=room.bounds;
      const spots=[{x:west-.76,y},{x,y:north-.76},{x:east+.76,y},{x,y:south+.76}]
        .filter(spot=>Math.abs(spot.x)<mapLimit && Math.abs(spot.y)<mapLimit && !this.blocked(spot.x,spot.y))
        .sort((a,b)=>distance(a,foe)-distance(b,foe));
      if(spots.length) ({x,y}=spots[0]);
    }
    const level=difficultyOf(this.game.profile);
    const hp=Math.round(foe.hp*(foe.boss?foe.bossId==='eye-keeper'?1.95:2.55:1.26)*(bossPacing[foe.bossId]?.life??1)*(foe.boss?level.bossLife:level.life));
    const actor={...foe,x,y,hp,maxHp:hp,rewardHp:foe.hp,region:this.game.area().id,speed:foe.speed*(foe.boss?1.15:1.06),
      damage:foe.boss?Math.round(foe.damage*1.35):foe.damage,
      elevation:this.groundHeight(x,y),flash:0,windup:0,recovery};
    if(actor.kind==='grubMother' && !actor.half){
      actor.asleep=true;
      actor.wakeTime=0;
      actor.alert=false;
    }
    return actor;
  }

  exits(region=this.game.area().id) {
    if(this.memory) return [];
    const index=areas.findIndex(area=>area.id===region);
    const {defeatedBosses}=this.game.profile;
    return routes[index].filter(exit=>!exit.hiddenUntilOpen || !this.isShortcutLocked(exit) ||
      exit.canUnlock && defeatedBosses.includes(exit.boss));
  }

  eyePrerequisites(){
    const defeated=this.game.profile.defeatedBosses;
    if(defeated.includes('eye-keeper')) return {areas:[],bosses:[],remaining:0};
    const early=actOneBosses.filter(id=>!defeated.includes(id));
    const remaining=Math.max(0,actTwoRequired-actTwoWins(defeated));
    return {areas:[],bosses:[...early,...(remaining?actTwoBosses.filter(id=>!defeated.includes(id)):[])],remaining};
  }

  canAccessArea(id){
    if(id!=='sanctum' && id!=='heart') return true;
    const {bosses,remaining}=this.eyePrerequisites();
    return !remaining && !bosses.length;
  }

  fordWaterlineRevealed(){
    const {defeatedBosses}=this.game.profile;
    return defeatedBosses.includes('founder') || defeatedBosses.includes('eye-keeper');
  }

  exitAlong(angle) {
    const exit=this.nearbyExit();
    if(!exit || exit.door || exit.eyeGate || exit.shaft || exit.finalGate || this.isShortcutLocked(exit)) return null;
    const player=this.game.player;
    const edge=(player.x-exit.x)*exit.dx+(player.y-exit.y)*exit.dy;
    const direction=Math.cos(angle)*exit.dx+Math.sin(angle)*exit.dy;
    return edge>.12 && direction>.4?exit:null;
  }

  nearbyExit() {
    const {player}=this.game;
    let closest=null,best=Infinity;
    for(const exit of this.exits()){
      const dx=Math.abs(player.x-exit.x),dy=Math.abs(player.y-exit.y);
      if(dx>=1.02 || dy>=1.15) continue;
      const gap=dx*dx+dy*dy;
      if(gap<best){closest=exit;best=gap;}
    }
    return closest;
  }

  isShortcutLocked(exit) {
    const {profile}=this.game;
    const opened=exit.shortcut && profile.shortcuts.includes(exit.shortcut);
    const alreadyBeyond=exit.boss==='spider-queen' && (profile.defeatedBosses.includes('eye-keeper') ||
      profile.charted.sanctum?.length || profile.charted.heart?.length);
    return this.fordGateClosed(exit) || !this.canAccessArea(areas[exit.index].id) ||
      Boolean(exit.actTwoGate && !this.canAccessArea('sanctum') ||
        exit.boss && !opened && !alreadyBeyond && !profile.defeatedBosses.includes(exit.boss) ||
        exit.shortcut && !opened ||
        exit.requires?.some(id=>!profile.discoveries.includes(id)));
  }

  gateName(exit) {
    if(this.fordGateClosed(exit)) return 'Versperrter Weg';
    return exit.gate||'Schleusentor';
  }

  exitPrompt(exit) {
    if(this.fordGateClosed(exit)) return 'Der Weg ist versperrt';
    if(exit.actTwoGate && this.isShortcutLocked(exit) || !this.canAccessArea(areas[exit.index].id))
      return '[E] Siegel zum Spinnenhain prüfen';
    if(exit.door) return '[E] '+exit.label;
    if(exit.finalGate) return this.isShortcutLocked(exit)?'[E] Versiegelte Treppe prüfen':'[E] '+(exit.label??exit.gate);
    if(exit.eyeGate){
      const {profile}=this.game;
      if(this.gateOpening!==null) return 'Das Augentor öffnet sich';
      if(!this.isShortcutLocked(exit)) return '[E] Nach '+areas[exit.index].name;
      if(!profile.defeatedBosses.includes(exit.boss)) return '[E] Versiegeltes Augentor prüfen';
      return exit.canUnlock?'[E] Augentor öffnen':'[E] Augentor prüfen';
    }
    if(!this.isShortcutLocked(exit)) return exit.shaft?'[E] '+(exit.label??'Durch den Wartungsschacht'):'';
    return '[E] '+this.gateName(exit)+(exit.canUnlock?' öffnen':' prüfen');
  }

  useExit(exit) {
    if(exit.eyeGate && (this.gateOpening!==null || this.passage)) return;
    if(!this.isShortcutLocked(exit)){
      this.travel(exit);
      return;
    }
    const {game}=this;
    if(this.fordGateClosed(exit)){
      game.ui.notify('Der Weg ist versperrt · Besiege den Furtplünderer');
      return;
    }
    if(exit.actTwoGate || !this.canAccessArea(areas[exit.index].id)){
      const missing=this.eyePrerequisites();
      const detail=[
        missing.remaining?missing.remaining+' Siege in den Außenbezirken fehlen':'',
        missing.bosses.length?'Offene Bosse: '+missing.bosses.map(id=>bossIndex[id].foe.name).join(', '):''
      ].filter(Boolean).join(' · ');
      game.ui.notify('Siegel zum Spinnenhain · '+detail);
      return;
    }
    if(exit.boss && !game.profile.defeatedBosses.includes(exit.boss)){
      game.ui.notify('Der Weg öffnet sich nach dem Sieg über '+bossIndex[exit.boss].foe.name);
      return;
    }
    if(exit.requires){
      const lit=exit.requires.filter(id=>game.profile.discoveries.includes(id)).length;
      game.ui.notify(exit.requiredText??'Signaltor · '+lit+' / '+exit.requires.length+' Signalsteine leuchten');
      return;
    }
    if(!exit.canUnlock){
      game.ui.notify(this.gateName(exit)+' lässt sich nur von der anderen Seite öffnen'+
        (exit.opensFrom?' · '+exit.opensFrom:''));
      return;
    }
    game.profile.shortcuts.push(exit.shortcut);
    game.saveProfile();
    if(exit.eyeGate) this.gateOpening=0;
    game.audio.play(exit.eyeGate?'eyeGate':'shrine');
    game.ui.notify(exit.eyeGate?'Das Augentor gibt nach':
      this.gateName(exit)+' geöffnet · Weg nach '+areas[exit.index].name);
  }

  updatePassages(dt) {
    if(this.holePassage){
      this.holePassage.age+=dt;
      if(this.holePassage.age>=this.holePassage.duration) this.enterDepthRegion(undergroundRegions[0]);
      return true;
    }
    if(this.endingAge!==null){
      this.endingAge+=dt;
      if(this.endingAge>=endings[this.game.profile.ending.choice].duration){
        this.endingAge=null;
        this.game.ui.openEpilogue();
      }
      return true;
    }
    if(this.bridgeAge!==null){
      this.bridgeAge+=dt;
      if(this.bridgeAge>=mistBridge.duration) this.bridgeAge=null;
    }
    if(this.gateOpening!==null){
      this.gateOpening+=dt;
      if(this.gateOpening>=1.15){
        this.gateOpening=null;
        this.game.ui.notify('Augentor geöffnet · Das Schilfarchiv liegt dahinter');
      }
    }
    if(!this.passage){
      const {game}=this;
      if(!game.combat.wardTime && this.hotFloor(game.player.x,game.player.y)){
        game.player.y=hotPassage.y-.13;
        game.player.elevation=this.groundHeight(game.player.x,game.player.y);
        game.audio.play('heatSurge');
        game.ui.notify('Die Steinhaut ist zerbrochen · Du weichst vor der Hitze zurück');
      }
      return false;
    }
    const passage=this.passage;
    const before=passage.age;
    passage.age+=dt;
    if(before<.25 && passage.age>=.25){
      this.travel(passage.origin,true);
    }
    if(passage.age>=.56) this.passage=null;
    return true;
  }

  nearbySite() {
    const {player}=this.game;
    let closest=null,best=1.42;
    for(const site of this.game.area().sites??[]){
      const gap=distance(site,player);
      if(gap<best && this.siteVisible(site) && (!site.fieldValve || this.insidePocket(hotPassage,player))){closest=site;best=gap;}
    }
    return closest;
  }

  nearbySiteOrExit() {
    const {player}=this.game;
    const site=this.nearbySite(),exit=this.nearbyExit();
    if(site && exit && distance(exit,player)<distance(site,player)) return {site:null,exit};
    return {site,exit:site?null:exit};
  }

  chart(dt) {
    const {game}=this;
    const area=game.area().id;
    const cells=game.profile.charted[area]??(game.profile.charted[area]=[]);
    const cell=surveyTerrain(game.player,cells,this.chartCell?.area===area?this.chartCell.cell:null);
    if(cell!==null){
      this.chartCell={area,cell};
      this.chartDirty=true;
    }
    if(this.chartDirty){
      this.chartSinceSave+=dt;
      if(this.chartSinceSave>=2.2){
        if(game.adminMode) game.saveProfile();
        else game.saveStore.write(game.profile);
        this.chartDirty=false;
        this.chartSinceSave=0;
      }
    }
  }

  siteVisible(site) {
    const {profile}=this.game;
    if(site.requiresBoss && !profile.defeatedBosses.includes(site.requiresBoss)) return false;
    if(site.hole==='shortcut' && !profile.shortcuts.includes('depth-lift')) return false;
    if(site.companion && profile.companion) return false;
    if(site.reflection) return this.fordWaterlineRevealed() && !profile.discoveries.includes(site.id);
    if(site.requiresDiscovery && !profile.discoveries.includes(site.requiresDiscovery)) return false;
    if(site.delivery==='tracks') return profile.delivery!=='idle';
    if(site.delivery==='crate') return ['trace','found','returned','kept'].includes(profile.delivery);
    return site.id!==mistBridge.discovery || this.game.profile.discoveries.includes(site.id);
  }

  siteText(site){
    return site.afterEye && this.game.profile.defeatedBosses.includes('eye-keeper')?site.afterEye:site.text;
  }

  useHole(site){
    const {game}=this,{profile,sceneRenderer}=game;
    if(this.holePassage || !this.shrineSafe()) return;
    if(site.hole==='shortcut' && !profile.shortcuts.includes('depth-lift')){
      game.ui.notify('Öffne den Wurzelaufzug im Madenhort');
      return;
    }
    if(!profile.discoveries.includes(site.id)) profile.discoveries.push(site.id);
    if(site.hole==='up'){
      if(!profile.defeatedBosses.includes('grub-mother')) return;
      if(!profile.shortcuts.includes('depth-lift')) profile.shortcuts.push('depth-lift');
      this.enterDepthRegion(depthSurface,{x:surfaceDepthLift.x,y:surfaceDepthLift.y+1.23});
    }else if(site.hole==='return') this.enterDepthRegion(depthSurface,{x:depthEntrance.x+.95,y:depthEntrance.y-.7});
    else if(site.hole==='shortcut') this.enterDepthRegion(undergroundRegions.at(-1),{x:depthLift.x-1.1,y:depthLift.y});
    else{
      this.holeCapture=true;
      try{sceneRenderer.draw(0);}finally{this.holeCapture=false;}
      const source=sceneRenderer.scene;
      const image=document.createElement('canvas');
      const [x,y]=sceneRenderer.project(site.x,site.y,this.groundHeight(site.x,site.y));
      const ratio=source.width/sceneRenderer.width;
      const radius=Math.min(source.width,source.height,sceneRenderer.scale*7*ratio)*.5;
      image.width=image.height=Math.max(1,Math.round(radius*2));
      image.getContext('2d').drawImage(source,x*ratio-radius,y*ratio-radius,radius*2,radius*2,0,0,image.width,image.height);
      const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      this.holePassage={age:0,duration:quiet?.45:3.2,image};
      game.audio.play('fall');
    }
    game.saveProfile();
  }

  enterDepthRegion(id,entry){
    const {game}=this,index=areas.findIndex(area=>area.id===id);
    this.visited.set(game.area().id,game.foes);
    const spawn=entry??areas[index].entry;
    this.enterArea(index,spawn,0);
    game.saveProfile();
    game.audio.play('land');
    game.ui.notify(areas[index].name);
  }

  inspectSite(site) {
    const {game}=this;
    const {profile}=game;
    if(site.hole){this.useHole(site);return;}
    if(site.casino){
      game.ui.openCasino(site);
      return;
    }
    if(site.weaponReward){
      if(!profile.defeatedBosses.includes(site.weaponBoss)){
        game.ui.notify('Das Schwert sitzt fest · Besiege Reifschwinge');
        return;
      }
      if(weaponGrade(site.weaponReward)===6 && !endgameUnlocked(profile.defeatedBosses)){
        game.ui.notify('Das Schwert sitzt fest · Gewinne drei Bosskämpfe in den Außenbezirken');
        return;
      }
      if(profile.discoveries.includes(site.id)){
        game.ui.notify('Der Stein ist leer');
        return;
      }
      profile.discoveries.push(site.id);
      const loot=this.grantItem(site.weaponReward,1);
      game.saveProfile();
      game.audio.play('loot');
      game.ui.revealLoot(loot);
      game.ui.notify(site.text);
      return;
    }
    if(site.id===fordMillSluice.wheel && !profile.discoveries.includes(fordMillSluice.latch)){
      game.ui.notify('Das Rad klemmt · Löse zuerst den Sicherungshebel nördlich der Mühle');
      return;
    }
    if(site.id===drainValve && profile.discoveries.includes(site.id)){
      game.ui.notify('Der Ablauf ist offen · Der Riegel am Schott ist frei');
      return;
    }
    if(site.fieldValve){
      if(!profile.discoveries.includes(hotPassage.discovery)){
        profile.discoveries.push(hotPassage.discovery);
        game.audio.play('coolant');
        game.saveProfile();
      }
      game.ui.notify(site.text);
      return;
    }
    if(site.delivery==='crate' && !profile.defeatedBosses.includes(courierCaptain.bossId)){
      game.ui.notify('Der Furtplünderer bewacht Maras Ware');
      return;
    }
    if(site.companion&&!game.profile.companion){
      game.profile.companion=true;
      game.combat.companion.join(site);
    }
    if(!game.profile.discoveries.includes(site.id)){
      game.profile.discoveries.push(site.id);
      game.saveProfile();
      game.audio.play(site.id===drainValve || site.id===fordMillSluice.wheel?'sluiceDrain':site.sluiceValve?'sluiceRattle':site.reflection?'wallResonance':site.signal?'shrine':'loot');
    }
    if(site.id===reaperGrave){
      if(profile.defeatedBosses.includes('reaper')){game.ui.notify('Das Grab ist leer');return;}
      this.spawnReaper();
    }
    if(site.workshop){game.ui.showMenu('workshop');return;}
    if(site.finale){
      game.world.completeRun();
      game.ui.openEpilogue();
      return;
    }
    if(site.id==='kessel-nele' && profile.ending?.choice==='release'){
      game.ui.openHomecoming(site);
      return;
    }
    if(site.delivery==='tracks' && profile.delivery==='search'){
      profile.delivery='trace';
      game.saveProfile();
    }
    if(site.delivery==='crate' && profile.delivery==='trace'){
      profile.delivery='found';
      game.saveProfile();
      game.ui.revealLoot([['shipment',1]]);
      game.audio.play('loot');
      game.ui.notify('Maras Lieferung geborgen · Bring sie nach Kesselstadt oder behalte sie');
      return;
    }
    if(site.delivery==='crate' && profile.delivery==='found'){
      game.ui.openDeliveryCache(site);
      return;
    }
    const signals=game.area().sites.filter(place=>place.signal);
    const gateOpen=site.signal && signals.every(place=>game.profile.discoveries.includes(place.id));
    if(site.service){
      game.ui.openTownService(site);
      return;
    }
    if(site.bank){
      game.ui.openBank(site);
      return;
    }
    if(site.shop){
      game.ui.openMerchant(site);
      return;
    }
    game.ui.notify(gateOpen?'Beide Signalsteine leuchten':this.siteText(site));
  }

  returnToFord(){
    const {game}=this;
    if(!game.active || this.memory || !game.profile.ending || game.ui.menuType!=='epilogue' || game.area().id!=='heart') return false;
    const index=areas.findIndex(area=>area.id==='ford');
    const exit=routes[index].find(route=>route.shortcut==='ford-city-return');
    this.visited.set(game.area().id,game.foes);
    game.ui.showMenu('');
    this.enterArea(index,{x:exit.x-exit.dx*1.65,y:exit.y-exit.dy*1.65},Math.PI*.67);
    game.saveProfile();
    game.audio.play('gatePass');
    game.ui.notify(game.profile.ending.choice==='share'?'Folge den Lichtern am Ostufer nach Kesselstadt':
      'Halte dich am Ostufer · Die Südwache trägt Laternen');
    return true;
  }

  homecomingSite(){
    return this.game.profile.ending?.choice==='share'?'kessel-mara':'kessel-nele';
  }

  homecomingReady(){
    const {ending,homecoming}=this.game.profile;
    return ending?.choice==='share'?homecoming.wagon===wagonRoute.length-1:homecoming.lamps.length===returnLamps.length;
  }

  updateHomecomingQuest(site){
    const {game}=this,{profile}=game;
    if(!game.active || this.memory || !profile.ending || game.ui.menuType!=='homecoming' ||
       site.id!==this.homecomingSite() || this.nearbySite()!==site) return false;
    const home=profile.homecoming;
    if(home.completed) return false;
    if(!home.started) home.started=true;
    else if(this.homecomingReady()){
      home.completed=true;
      this.credit(18);
      game.ui.revealLoot([['coins',18]]);
    }else return false;
    game.saveProfile();
    game.audio.play('loot');
    return true;
  }

  nearbyHomecoming(){
    const {game}=this,{ending,homecoming}=game.profile;
    if(this.memory || game.area().id!=='ford' || !ending || !homecoming.started || homecoming.completed) return null;
    if(ending.choice==='share'){
      const start=wagonRoute[homecoming.wagon];
      return !homecoming.moving && homecoming.wagon<wagonRoute.length-1 && distance(game.player,start)<1.50?
        {type:'wagon',position:start}:null;
    }
    const index=returnLamps.findIndex((point,i)=>!homecoming.lamps.includes(i)&&distance(point,game.player)<1.48);
    return index>=0?{type:'lamp',index,position:returnLamps[index]}:null;
  }

  interactHomecoming(task){
    const {game}=this,{homecoming}=game.profile;
    if(task.type==='wagon'){
      homecoming.moving=true;
      game.ui.notify('Der Karren fährt los · Bleib in seiner Nähe');
    }else{
      homecoming.lamps.push(task.index);
      game.ui.notify('Laterne entzündet · '+homecoming.lamps.length+' / '+returnLamps.length);
    }
    game.audio.play('shrine');
    game.saveProfile();
  }

  updateEscort(dt){
    const {game}=this,{homecoming,ending}=game.profile;
    if(this.memory || !game.active || game.ui.menuType || this.passage || game.area().id!=='ford' ||
       ending?.choice!=='share'||!homecoming.moving || homecoming.wagon>=wagonRoute.length-1) return;
    const from=wagonRoute[homecoming.wagon],to=wagonRoute[homecoming.wagon+1];
    this.wagon??={...from};
    const wagon=this.wagon;
    if(distance(game.player,wagon)>3.6 || game.foes.some(foe=>foe.hp>0 && foe.alert && distance(foe,wagon)<2.9)) return;
    const gap=distance(wagon,to);
    if(gap<=dt*1.95){
      this.wagon={...to};
      homecoming.wagon++;
      if(homecoming.wagon===wagonRoute.length-1){
        homecoming.moving=false;
        game.ui.notify('Der Karren ist am Stadttor angekommen · Sprich mit Mara');
      }
      game.saveProfile();
    }else{
      const ratio=dt*1.95/gap;
      wagon.x+=(to.x-wagon.x)*ratio;
      wagon.y+=(to.y-wagon.y)*ratio;
    }
  }

  completeRun(){
    const {game}=this,{profile}=game;
    if(this.memory || profile.ending || !profile.defeatedBosses.includes('eye-keeper')) return;
    profile.ending={choice:'share',delivery:profile.delivery,names:profile.discoveries.includes(hollowWall.discovery),
      coolant:profile.discoveries.includes(hotPassage.discovery)};
    game.saveProfile();
  }

  spawnReaper(){
    const {game}=this;
    const {foe,index}=bossIndex.reaper;
    if(game.profile.area!==index || !game.profile.discoveries.includes(reaperGrave) ||
       game.profile.defeatedBosses.includes(foe.bossId) || game.foes.some(actor=>actor.bossId===foe.bossId)) return;
    game.foes.push(this.spawnFoe(foe,.85));
  }

  fordApproach(){
    if(this.memory || this.game.area().id!=='ford' || this.fordAmbush ||
       this.game.profile.defeatedBosses.includes(courierCaptain.bossId)) return null;
    const gate=this.exits().find(exit=>exit.fordAmbush && exit.dx>0);
    return {x:gate.x-9,y:gate.y,gate};
  }

  fordGateClosed(exit){
    return Boolean(exit.fordAmbush && this.fordAmbush && this.fordAmbush.opened===null);
  }

  updateFordAmbush(){
    const {game}=this;
    if(game.area().id!=='ford') return;
    if(!this.fordAmbush){
      const approach=this.fordApproach();
      if(!approach || distance(game.player,approach.gate)>=10 ||
         Math.abs(game.player.y-approach.y)>2.35) return;
      const short=this.bossAttempts.has(courierCaptain.bossId) || globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      this.bossAttempts.add(courierCaptain.bossId);
      this.fordAmbush={started:game.time,duration:short?.79:1.55,opened:null,foe:null};
      game.profile.checkpoint='ford';
      game.profile.bossRest=null;
      game.saveProfile();
      game.audio.play('arenaGate');
      game.audio.playAt('rootCharge',courierCaptain,12);
    }
    const ambush=this.fordAmbush;
    const age=(game.time-ambush.started)*fordAmbushTiming.ready/ambush.duration;
    if(!ambush.foe && age>=fordAmbushTiming.burst){
      ambush.foe=this.spawnFoe(courierCaptain,.64);
      ambush.foe.emerging=true;
      game.foes.push(ambush.foe);
      game.audio.playAt('rootSlam',ambush.foe,12);
    }
    if(ambush.foe?.emerging && age>=fordAmbushTiming.ready){
      ambush.foe.emerging=false;
      ambush.foe.alert=true;
      game.audio.playAt('rush',ambush.foe,12);
      return ambush.foe;
    }
  }

  openFordGates(){
    if(!this.fordAmbush || this.fordAmbush.opened!==null) return;
    this.fordAmbush.opened=this.game.time;
    this.game.audio.play('arenaGateOpen');
  }

  deliver(action,site){
    const {game}=this,{profile,ui}=game;
    if(!game.active || this.nearbySite()!==site) return false;
    const atMara=site.id==='kessel-mara' && ui.menuType==='merchant';
    if(atMara && action==='start' && profile.delivery==='idle'){
      profile.delivery='search';
    }else if(atMara && action==='return' && profile.delivery==='found'){
      profile.delivery='returned';
      this.credit(56);
      ui.revealLoot([['coins',56]]);
    }else if(action==='keep' && profile.delivery==='found' &&
             (atMara || (site.delivery==='crate' && ui.menuType==='delivery'))){
      profile.delivery='kept';
      this.credit(16);
      this.grantItem('heal',1);
      ui.revealLoot([['coins',16],['heal',1]]);
    }else{
      return false;
    }
    game.saveProfile();
    game.audio.play('loot');
    return true;
  }

  shopGoods(site){
    const goods=site.shop==='outfitter' && this.game.profile.defeatedBosses.includes('grub-mother')
      ?{...shopCatalog.outfitter,summonerHood:2500}:shopCatalog[site.shop];
    if(site.shop==='smith'){
      const {defeatedBosses}=this.game.profile;
      const cap=smithWeaponCap(defeatedBosses);
      const stock=Object.fromEntries(Object.entries(goods).filter(([id])=>
        (!weapons[id] || weaponGrade(id)<=cap) &&
        (!['glasssabre','ironbow','starsteel'].includes(id) || actTwoWins(defeatedBosses)>0) &&
        (id!=='emberstone' || defeatedBosses.some(boss=>['archive-keeper','root-watcher'].includes(boss)))));
      for(const [id,price] of Object.entries(smithTierOffers))
        if(weaponGrade(id)<=cap) stock[id]=price;
      return stock;
    }
    if(site.shop!=='outfitter') return goods;
    if(this.game.profile.delivery==='returned') return {...goods,heal:20,focus:15,reed:74};
    if(this.game.profile.delivery==='kept'){
      const {reedhood,...supplies}=goods;
      return {...supplies,heal:38};
    }
    return goods;
  }

  forgeWeapon(site,id,path){
    const {game}=this,{profile}=game;
    if(!game.active || game.ui.menuType!=='merchant' || site.shop!=='smith' || this.nearbySite()!==site ||
       !Object.hasOwn(forgePaths,path) || !profile.unlocked.includes(id) || id==='fists' ||
       profile.forged[id] || (profile.materials.rune<1 && profile.forgeCores<1) || profile.coins<forgeCost) return false;
    if(forgePaths[path].runeOnly && (!profile.materials.rune || weapons[id].relic || weapons[id].ranged || weapons[id].block))
      return false;
    if(profile.materials.rune>0) profile.materials.rune--;
    else profile.forgeCores--;
    profile.coins-=forgeCost;
    profile.forged[id]=path;
    game.saveProfile();
    game.audio.play('hammerHit');
    game.ui.notify(weapons[id].name+' veredelt · '+forgePaths[path].name);
    return true;
  }

  smithService(site,action,color){
    const {game}=this,{profile}=game;
    if(!game.active || game.ui.menuType!=='merchant' || site?.shop!=='smith' || this.nearbySite()!==site ||
       !Object.hasOwn(smithServices,action) || profile.coins<smithServices[action]) return false;
    if(action==='dye'){
      if(!Object.hasOwn(armorDyes,color) || profile.armorDye===color || !profile.armor.body) return false;
      profile.armorDye=color;
    }else{
      if(game.whetstone) return false;
      game.whetstone=true;
    }
    profile.coins-=smithServices[action];
    game.saveProfile();
    game.audio.play('hammerHit');
    return true;
  }

  smithing(merchant,id){
    const {game}=this;
    return game.active && game.ui.menuType==='merchant' && merchant?.shop==='smith' &&
      this.nearbySite()===merchant && game.profile.unlocked.includes(id);
  }

  upgradeWeapon(merchant,id){
    if(!this.smithing(merchant,id)) return false;
    const {game}=this,{profile}=game;
    const level=profile.weaponLevels[id]??0;
    if(level>=smithUpgradeCap(profile.defeatedBosses)) return false;
    const [price,material,count]=upgradePrices[level];
    if(profile.coins<price || profile.materials[material]<count) return false;
    profile.coins-=price;
    profile.materials[material]-=count;
    profile.weaponLevels[id]=level+1;
    game.saveProfile();
    game.audio.play('hammerHit');
    return true;
  }

  transferWeaponLevels(merchant,from,to){
    if(from===to || !this.smithing(merchant,from) || !this.smithing(merchant,to)) return false;
    const {game}=this,{profile}=game;
    const amount=Math.min(Math.floor((profile.weaponLevels[from]??0)/2),
      smithUpgradeCap(profile.defeatedBosses)-(profile.weaponLevels[to]??0));
    if(amount<1 || profile.coins<amount*25) return false;
    profile.coins-=amount*25;
    profile.weaponLevels[from]-=amount;
    profile.weaponLevels[to]=(profile.weaponLevels[to]??0)+amount;
    game.saveProfile();
    return true;
  }

  dismantleWeapon(merchant,id){
    if(!this.smithing(merchant,id) || this.game.profile.unlocked.length<=1) return false;
    this.removeOwned(id);
    this.game.profile.materials.shards+=weaponDismantleValue(id);
    this.game.saveProfile();
    return true;
  }

  ownedCount(id){
    const {profile}=this.game;
    if(Object.hasOwn(weapons,id)) return Number(profile.unlocked.includes(id));
    if(Object.hasOwn(armorItems,id)) return Number(profile.armorOwned.includes(id));
    if(Object.hasOwn(keepsakes,id)) return Number(profile.prints.includes(id));
    if(Object.hasOwn(talismans,id)) return Number(profile.talismanOwned.includes(id));
    return Object.hasOwn(potions,id)?profile.stock[id]:0;
  }

  credit(amount){
    const {profile}=this.game;
    profile.coins=Math.min(Number.MAX_SAFE_INTEGER,profile.coins+amount);
  }

  grantItem(id,count){
    const {profile}=this.game;
    if(weapons[id]){
      if(this.ownedCount(id) || profile.weaponOverflow.includes(id)){
        this.credit(weaponSaleValue(id)*count);
        profile.materials.shards+=weaponDismantleValue(id)*count;
        return [['coins',weaponSaleValue(id)*count],['shards',weaponDismantleValue(id)*count]];
      }
      if(profile.unlocked.length>=weaponCapacity(profile)){
        profile.weaponOverflow.push(id);
        if(count>1) return [[id,1],...this.grantItem(id,count-1)];
        return [[id,1]];
      }
      profile.unlocked.push(id);
      if(count>1) return [[id,1],...this.grantItem(id,count-1)];
    }
    else if(armorItems[id]) profile.armorOwned.push(id);
    else if(keepsakes[id]) profile.prints.push(id);
    else if(talismans[id]) profile.talismanOwned.push(id);
    else if(potions[id]){profile.stock[id]+=count;limitPotionStock(profile);}
    else if(Object.hasOwn(materials,id)) profile.materials[id]+=count;
    else if(combatSupplies[id]) profile.supplies[id]=Math.min(99,profile.supplies[id]+count);
    else if(id==='arrows') profile.arrows=Math.min(999,profile.arrows+count);
    else if(id==='sigil') profile.points+=count;
    else if(id==='coins') this.credit(count);
    return [[id,count]];
  }

  claimOverflowWeapon(id){
    const {game}=this,{profile}=game;
    if(!game.active || game.ui.menuType!=='bag' || profile.unlocked.length>=weaponCapacity(profile) ||
       !profile.weaponOverflow.includes(id)) return false;
    profile.weaponOverflow=profile.weaponOverflow.filter(weapon=>weapon!==id);
    this.grantItem(id,1);
    game.saveProfile();
    game.audio.play('loot');
    return true;
  }

  claimBossWeapons(bossIds){
    const {profile}=this.game;
    const rewards=[];
    const endgame=endgameUnlocked(profile.defeatedBosses);
    for(const boss of bossIds){
      const key='boss-weapons:'+boss;
      if(!profile.defeatedBosses.includes(boss)) continue;
      const material=bossMaterials[boss];
      if(material && !profile.claimedLoot.includes('boss-material:'+boss)){
        profile.claimedLoot.push('boss-material:'+boss);
        rewards.push(...this.grantItem(...material));
      }
      if(!profile.claimedLoot.includes(key) && (weaponGrade(bossWeaponLoot[boss])<6 || endgame)){
        profile.claimedLoot.push(key);
        if(bossWeaponLoot[boss]) rewards.push(...this.grantItem(bossWeaponLoot[boss],1));
      }
    }
    return rewards;
  }

  removeOwned(id){
    if(!this.ownedCount(id) || id==='fists' || keepsakes[id] || talismans[id]) return false;
    const {profile}=this.game;
    if(weapons[id]){
      profile.unlocked=profile.unlocked.filter(weapon=>weapon!==id);
      delete profile.forged[id];
      delete profile.weaponLevels[id];
      if(profile.offhand===id) profile.offhand=null;
    }else if(armorItems[id]){
      profile.armorOwned=profile.armorOwned.filter(armor=>armor!==id);
      const {slot}=armorItems[id];
      if(profile.armor[slot]===id) profile.armor[slot]=null;
      limitPotionStock(profile);
    }else{
      profile.stock[id]--;
    }
    return true;
  }

  discardWeapon(id){
    const {game}=this;
    if(!game.active || game.ui.menuType!=='bag' || !Object.hasOwn(weapons,id) || !this.removeOwned(id)) return false;
    game.saveProfile();
    game.ui.notify(lootItemName(id)+' weggeworfen');
    return true;
  }

  resale(id){
    if(potions[id]) return id==='heal'?8:6;
    if(weapons[id] && id!=='fists') return weaponSaleValue(id);
    if(armorItems[id]) return Math.max(5,Math.round(armorItems[id].guard*86));
    return 0;
  }

  trade(merchant,id,selling){
    const {game}=this;
    if(!game.active || game.ui.menuType!=='merchant' || this.nearbySite()!==merchant) return false;
    if(selling){
      const value=this.resale(id);
      if(!value || !this.removeOwned(id)) return false;
      this.credit(value);
      game.ui.notify(lootItemName(id)+' verkauft · +'+value+' Taler');
    }else{
      const goods=this.shopGoods(merchant);
      if(!goods || !Object.hasOwn(goods,id)) return false;
      const price=goods[id];
      if(game.profile.coins<price || combatSupplies[id] && game.profile.supplies[id]+combatSupplies[id].count>99 || (potions[id]?game.profile.stock[id]>=potionLimit(game.profile.armor):this.ownedCount(id)) ||
         weapons[id] && (game.profile.unlocked.length>=weaponCapacity(game.profile) || game.profile.weaponOverflow.includes(id))) return false;
      game.profile.coins-=price;
      game.ui.revealLoot(this.grantItem(id,id==='arrows'?12:combatSupplies[id]?.count??1));
      game.ui.notify(lootItemName(id)+' gekauft');
    }
    game.audio.play('loot');
    game.saveProfile();
    return true;
  }

  fortuneHint(){
    const defeated=this.game.profile.defeatedBosses;
    const id=[...actOneBosses,...(endgameUnlocked(defeated)?[]:actTwoBosses),'eye-keeper']
      .find(boss=>!defeated.includes(boss))??'loot';
    return {id,title:bossIndex[id]?.foe.name??'Ein Fund im Gras',
      text:bossHints[id]??'In der Mooswiese verbirgt sich ein Loch, das du nach dem Wurzelwächter betreten kannst.'};
  }

  serviceDestinations(service){
    const {game}=this,{profile}=game;
    return areas.map((area,index)=>({area,index})).filter(({area})=>profile.shrines.includes(area.id) &&
      (service==='cartographer'? (profile.charted[area.id]?.length??0)<chartSize**2:
        area!==game.area() && this.canAccessArea(area.id)));
  }

  useTownService(site,action,destination){
    const {game}=this,{profile,ui}=game;
    const service=site?.service;
    if(!game.active || ui.menuType!=='service' || this.nearbySite()!==site ||
       !Object.hasOwn(servicePrices,service)) return false;
    if(service==='hatShop' || service==='capeShop'){
      const item=wardrobeItems[destination];
      if(action!=='buy' || !item || item.slot!==(service==='hatShop'?'hat':'cape') ||
         profile.wardrobeOwned.includes(destination) || profile.coins<item.price) return false;
      profile.coins-=item.price;
      profile.wardrobeOwned.push(destination);
      game.saveProfile();
      game.audio.play('loot');
      ui.serviceReceipt=item.name+' gekauft';
      return true;
    }
    if(service==='training'){
      const price=action==='slot'?slotPrices[profile.extraWeaponSlots]:respecPrice(profile);
      if(!price || profile.coins<price || action==='reset' && !profile.talents.length) return false;
      if(action==='slot') profile.extraWeaponSlots++;
      else if(action==='reset'){
        profile.points+=profile.talents.length;
        profile.talents=[];
        profile.offhand=null;
        game.combat.resetAbilities();
        game.player.hp=Math.min(game.player.hp,game.maxLife());
        game.stamina=Math.min(game.stamina,game.maxEnergy());
      }else return false;
      profile.coins-=price;
      ui.serviceReceipt=action==='slot'?'Ein weiterer Waffenplatz ist frei.':'Deine Talentpunkte stehen wieder zur Verfügung.';
      game.saveProfile();
      game.audio.play('loot');
      return true;
    }
    const price=servicePrices[service];
    if(service==='scratchKiosk' && action==='reveal'){
      if(profile.scratchPrize===null) return false;
      const prize=profile.scratchPrize;
      this.credit(prize);
      profile.scratchPrize=null;
      ui.serviceReceipt=prize?prize+' Taler gewonnen.':'Das Los hat keinen Treffer.';
      game.audio.play(prize?'win':'loss');
    }else{
      if(profile.coins<price) return false;
      if(service==='scratchKiosk'){
        if(action!=='buy' || profile.scratchPrize!==null) return false;
        const roll=Math.random();
        profile.scratchPrize=roll<.47?0:roll<.77?20:roll<.96?45:280;
        ui.serviceReceipt='';
      }else if(service==='fortuneTeller'){
        const {id}=this.fortuneHint();
        if(action!=='buy' || profile.fortuneHints.includes(id)) return false;
        profile.fortuneHints.push(id);
      }else{
        const entry=this.serviceDestinations(service).find(({index})=>index===destination);
        if(!entry) return false;
        const {area,index}=entry;
        if(service==='travelWagon'){
          if(action!=='travel' || !this.shrineSafe()) return false;
          profile.coins-=price;
          return this.arriveAtShrine(index,'Mit dem Wagen angekommen');
        }
        if(action!=='map') return false;
        profile.charted[area.id]=Array.from({length:chartSize**2},(_,cell)=>cell);
        ui.serviceReceipt='Karte ergänzt · '+area.name;
      }
      profile.coins-=price;
      game.audio.play('loot');
    }
    game.saveProfile();
    return true;
  }

  transferBank(site,amount,deposit){
    const {game}=this,{profile}=game;
    if(!game.active || game.ui.menuType!=='bank' || !site?.bank || this.nearbySite()!==site ||
       !Number.isSafeInteger(amount) || amount<=0) return false;
    const available=deposit?profile.coins:profile.bankBalance;
    const fee=deposit?Math.ceil(amount/20):0;
    const receiving=deposit?profile.bankBalance:profile.coins;
    if(amount>available || amount<=fee || receiving>Number.MAX_SAFE_INTEGER-(amount-fee)) return false;
    if(deposit){
      profile.coins-=amount;
      profile.bankBalance+=amount-fee;
    }else{
      profile.bankBalance-=amount;
      this.credit(amount);
    }
    game.saveProfile();
    game.audio.play('loot');
    return true;
  }

  nearbyEcho() {
    const {profile,player}=this.game;
    const echo=profile.echo;
    return echo && echo.area===this.game.area().id && distance(echo,player)<1.06?echo:null;
  }

  recoverEcho(echo) {
    const {game}=this;
    game.profile.echo=null;
    this.credit(echo.coins??0);
    const leveled=game.gainExperience(echo.xp);
    const rewards=[...(echo.xp?[['echo',echo.xp]]:[]),...(echo.coins?[['coins',echo.coins]]:[])];
    game.ui.notify(rewards.map(([id,count])=>count+' '+(id==='echo'?'XP':'Taler')).join(' · ')+' geborgen'+
      (leveled?' · Lvl '+game.profile.level:''));
    game.ui.revealLoot(rewards);
  }

  prepareArea() {
    const game = this.game;
    const world = this;
    const ui = game.ui;
    if(this.memory){
      world.chests=[];
      const {foe}=bossIndex[this.memory.id];
      const actor=this.spawnFoe(foe,1.04);
      game.foes=[foe.kind==='spiderQueen'?this.spiderQueen.begin(actor,0):actor];
      ui.updateEncounterBar();
      return;
    }
    world.chests=game.area().treasure.map((entry,index)=>{
      const id=game.area().id+'-'+(entry.id||index);
      const rolledLoot=game.profile.chestLoot[id];
      return {...entry,id,loot:rolledLoot??entry.loot,lootTable:entry.randomLoot?game.area().lootTable:null,
        z:world.groundHeight(entry.x+.52,entry.y+.37),
        state:game.profile.collected.includes(id)?'empty':rolledLoot?'open':'closed'};
    });
    const encounter=game.area().encounter;
    const cleared=game.profile.runCleared.includes(game.area().id);
    const visited=world.visited.get(game.area().id);
    game.foes=(game.area().id==='webwood'?visited?.filter(foe=>foe.kind!=='spiderQueen' && !foe.queenBrood):visited)||
      encounter.filter(foe=>!foe.requiresDiscovery && (foe.bossId?!game.profile.defeatedBosses.includes(foe.bossId):!cleared))
        .map((foe,i)=>this.spawnFoe(foe,.75+i*.2));
    this.spawnReaper();
    ui.updateEncounterBar();
  }

  travel(exit,throughGate=false) {
    if(this.memory || this.arenaFight || this.isShortcutLocked(exit)) return;
    const game = this.game;
    const world = this;
    const ui = game.ui;
    const from=game.profile.area;
    const returns=routes[exit.index].filter(route=>route.index===from);
    const arrival=returns.find(route=>route.shortcut===exit.shortcut)??returns[0];
    if((exit.eyeGate || exit.shaft || exit.finalGate) && !throughGate){
      this.passage={age:0,origin:exit,destination:arrival};
      game.attack=game.roll=0;
      game.audio.play(exit.shaft?'shaftPass':exit.finalGate?'heartDoor':'gatePass');
      return;
    }
    world.visited.set(game.area().id,game.foes);
    this.enterArea(exit.index,{x:arrival.x-arrival.dx*.84,y:arrival.y-arrival.dy*.84},
      Math.atan2(-arrival.dy,-arrival.dx),throughGate?this.passage:null);
    this.lastArrival={...arrival,area:game.area().id};
    game.saveProfile();
    ui.notify(game.area().name);
  }

  enterArea(index,spawn,aim,passage=null){
    const {game}=this,{combat,sceneRenderer}=game;
    combat.finishWorkshop();
    game.profile.area=index;
    Object.assign(game.player,spawn);
    game.player.elevation=this.groundHeight(spawn.x,spawn.y);
    sceneRenderer.camera=[game.player.x*.76,game.player.y*.76];
    sceneRenderer.cameraLift=game.player.elevation*sceneRenderer.reveal();
    game.particles=[];
    combat.projectiles=[];
    combat.bombBursts=[];
    combat.resetRelics();
    combat.emptyCans=[];
    combat.pulseWave=combat.riftCast=combat.riftWake=null;
    combat.wardImpact=null;
    combat.sporeSlow=0;
    combat.wardCharge=0;
    combat.hitStop=0;
    combat.riposteTime=0;
    combat.clearTechniques();
    combat.bossDeaths=[];
    combat.talismanCharge=0;
    combat.eyeEncounter.cancel();
    combat.eyeFinale.reset();
    this.resetPassages();
    this.passage=passage;
    game.attack=game.roll=0;
    game.aim=aim;
    combat.companion.rejoin();
    sceneRenderer.worldReveal.reset(game.player,aim);
    this.prepareArea();
  }

  nearbyMachine() {
    const site=this.nearbySite();
    return site?.casino==='slots';
  }

  machineReels() {
    const {time,profile}=this.game;
    const results={lost:['0','0','0'],kept:['0','1','0'],won:['+','+','+']};
    const result=results[profile.machineRoll?.outcome]||['?','?','?'];
    const symbols=['0','1','+','<>'];
    return result.map((symbol,i)=>this.machineUntil-time>(2-i)*.18
      ?symbols[(Math.floor(time*(12+i*3))+i)%symbols.length]:symbol);
  }

  machineStakes() {
    const {stock,coins}=this.game.profile;
    return [...(coins>=10?['coins']:[]),...Object.keys(potions).filter(id=>stock[id]>0)];
  }

  machinePrize(roll){
    const {profile}=this.game;
    const black=Object.keys(weapons).filter(id=>weapons[id].grade===6 && !weapons[id].relic && !this.ownedCount(id) && !profile.weaponOverflow.includes(id));
    if(profile.defeatedBosses.includes('eye-keeper') && black.length && roll>=.98)
      return {id:black[Math.floor(Math.random()*black.length)],count:1};
    return [{id:'coins',count:32},{id:'shards',count:2},{id:'heal',count:1},{id:'mana',count:1}][Math.floor(Math.random()*4)];
  }

  spinArmorMachine(id) {
    const {game}=this;
    const {profile}=game;
    if(!game.active || game.ui.menuType!=='machine' || !this.nearbyMachine() ||
       this.machineUntil>game.time || !this.machineStakes().includes(id)) return;
    const roll=Math.random();
    const outcome=roll<armorMachine.loss?'lost':roll<armorMachine.loss+armorMachine.keep?'kept':'won';
    const prize=outcome==='won'?this.machinePrize(roll):null;
    if(outcome==='lost'){
      if(id==='coins') profile.coins-=10;
      else if(id in potions){
        profile.stock[id]--;
      } else if(id in armorItems){
        profile.armorOwned=profile.armorOwned.filter(owned=>owned!==id);
        const {slot}=armorItems[id];
        if(profile.armor[slot]===id) profile.armor[slot]=null;
      } else this.removeOwned(id);
    }
    limitPotionStock(profile);
    if(prize){
      const loot=this.grantItem(prize.id,prize.count);
      if(id==='coins' && prize.id!=='coins') loot.push(...this.grantItem('coins',32));
      game.ui.revealLoot(loot);
    }
    profile.machineRoll={outcome,stake:id,prize};
    this.machineUntil=game.time+1.35;
    game.audio.play('reel');
    game.audio.play(outcome==='won'?'win':outcome==='lost'?'loss':'even',1.35);
    game.saveProfile();
  }

  chestAbove() {
    const {player}=this.game;
    return this.chests.find(chest=>chest.state!=='empty' && this.chestVisible(chest) &&
      Math.hypot(player.x-chest.x-.52,player.y-chest.y-.37)<1.64 && chest.z-player.elevation>=.65);
  }

  nearbyChest() {
    const game = this.game;
    const world = this;
    return world.chests.find(chest=>chest.state!=='empty' && this.chestVisible(chest) &&
      Math.hypot(game.player.x-chest.x-.52,game.player.y-chest.y-.37)<1.64 &&
      Math.abs(game.player.elevation-chest.z)<.65 &&
      (chest.requiresDiscovery!==hollowWall.discovery || this.insidePocket(hollowWall,game.player)) &&
      (chest.requiresDiscovery!==hotPassage.discovery || this.insidePocket(hotPassage,game.player)));
  }

  chestVisible(chest) {
    return !chest.requiresDiscovery || this.game.profile.discoveries.includes(chest.requiresDiscovery);
  }

  nearbyShrine() {
    const {player} = this.game;
    const shrine = this.game.area().shrine;
    return distance(player, shrine)<1.35 ? shrine : null;
  }

  shrineSafe(){
    const {game}=this;
    return game.active && !this.memory && !this.passage && !game.attack && !game.roll &&
      !game.combat.usingItem && !game.combat.riftCast &&
      !game.foes.some(foe=>foe.hp>0 && distance(game.player,foe)<(foe.alert?5.25:2.5)) &&
      !game.combat.projectiles.some(shot=>distance(game.player,shot)<3.15);
  }

  openShrine(){
    const {game}=this;
    if(this.memory){this.leaveMemory();return;}
    if(!this.nearbyShrine()) return;
    if(!this.shrineSafe()){
      game.ui.notify('Der Rastschrein ist erst außer Gefahr verfügbar');
      return;
    }
    if(this.fordAmbush?.opened===null){
      game.ui.notify('Die Schnellreise ist während des Überfalls versperrt');
      return;
    }
    if(!game.profile.shrines.includes(game.area().id)){
      game.ui.notify('Aktiviere diesen Rastschrein zuerst mit E');
      return;
    }
    game.ui.showMenu('shrine');
  }

  shrineTravel(index){
    const {game}=this;
    const destination=areas[index];
    if(game.ui.menuType!=='shrine' || !this.nearbyShrine() || !this.shrineSafe() || this.fordAmbush?.opened===null ||
       !destination || destination===game.area() || !this.canAccessArea(destination.id) ||
       !game.profile.shrines.includes(destination.id)) return false;
    return this.arriveAtShrine(index,'Am Rastschrein angekommen');
  }

  arriveAtShrine(index,label){
    const {game}=this;
    const destination=areas[index];
    this.visited.set(game.area().id,game.foes);
    game.ui.showMenu('');
    this.enterArea(index,destination.shrine,0);
    game.profile.checkpoint=destination.id;
    game.profile.bossRest=null;
    game.saveProfile();
    game.audio.play('shrineTravel');
    game.ui.notify(label+' · '+destination.name);
    return true;
  }

  startMemory(id,firstGear){
    const {game}=this,{profile,combat,ui}=game;
    const original=bossIndex[id];
    const gear=profile.bossMemories[id];
    if(ui.menuType!=='shrine' || !original || !profile.defeatedBosses.includes(id) ||
       !this.nearbyShrine() || !this.shrineSafe() || this.fordAmbush?.opened===null || firstGear && !gear) return false;
    game.saveProfile();
    const state={cooldowns:combat.cooldowns,wardTime:combat.wardTime,lifeDelay:combat.lifeDelay,
      eyeEncounter:combat.eyeEncounter,nextSide:combat.nextSide,smokeTime:combat.smokeTime,
      guardBreak:combat.guardBreak,talismanCharge:combat.talismanCharge};
    this.memory={id,profile,origin:{...game.player},aim:game.aim,stamina:game.stamina,mana:game.mana,manaDelay:game.combat.manaDelay,state,elapsed:0};
    this.visited.set(game.area().id,game.foes);
    const duel=structuredClone(profile);
    if(firstGear){
      Object.assign(duel,structuredClone(gear));
      duel.unlocked=[...new Set([...duel.unlocked,gear.weapon,gear.offhand].filter(weapon=>weapon && weapon!=='fists'))];
    }
    duel.echo=null;
    duel.defeatedBosses=duel.defeatedBosses.filter(boss=>boss!==id);
    duel.area=original.index;
    game.profile=duel;
    const {foe,index}=original;
    const starts=[[-3.65,0],[-2.65,-2.70],[0,-3.56],[2.65,-2.65],[0,3.8]];
    const points=starts.map(([x,y])=>({x:clamp(foe.x+x,-mapLimit+1,mapLimit-1),
      y:clamp(foe.y+y,-mapLimit+1,mapLimit-1)}));
    const room=this.arena();
    const usable=point=>(!room || this.insideArena(point,room,.3)) && !this.blocked(point.x,point.y);
    const spawn=points.find(point=>usable(point) && !this.floodwater(point.x,point.y))??
      points.find(usable)??foe;
    combat.eyeEncounter=new EyeEncounter(game);
    combat.resetAbilities();
    combat.wardTime=combat.lifeDelay=0;
    combat.smokeTime=0;
    combat.playerDeath=null;
    combat.nextSide=1;
    game.player={...spawn,hp:game.maxLife(),flash:0};
    game.stamina=game.maxEnergy();
    game.mana=game.maxMana();
    game.combat.manaDelay=0;
    ui.showMenu('');
    this.enterArea(index,spawn,facing(spawn,foe));
    combat.companion.rest();
    ui.refreshStatus();
    ui.notify('Erinnerung · '+foe.name);
    game.audio.play('shrineTravel');
    return true;
  }

  finishMemory(won){
    const {game,memory}=this;
    if(!memory || memory.outcome) return;
    memory.outcome=won?'won':'lost';
    memory.wait=won?(game.combat.bossDeaths[0]?.duration??1.4):.75;
    if(won){
      const previous=memory.profile.memoryTimes[memory.id]??Infinity;
      const seconds=Math.max(.01,Math.round(memory.elapsed*100)/100);
      if(seconds<previous){
        memory.profile.memoryTimes[memory.id]=seconds;
        if(game.adminMode) game.saveAdminProfile(memory.profile);
        else game.saveStore.write(memory.profile);
      }
    }
    game.active=false;
    game.attack=game.roll=0;
    game.combat.projectiles=[];
    game.combat.riftCast=null;
    game.combat.finishItem();
  }

  leaveMemory(){
    const {game,memory}=this;
    if(!memory) return;
    const {audio,effectStrength,playerName}=game.profile;
    game.profile=memory.profile;
    Object.assign(game.profile,{audio,effectStrength,playerName});
    this.memory=null;
    game.player=memory.origin;
    game.stamina=memory.stamina;
    game.mana=memory.mana;
    game.combat.manaDelay=memory.manaDelay;
    game.combat.playerDeath=null;
    game.combat.fatalAttack=null;
    game.combat.resetAbilities();
    game.combat.usingItem=null;
    game.active=true;
    game.ui.showMenu('');
    this.enterArea(game.profile.area,game.player,memory.aim);
    Object.assign(game.combat,memory.state);
    game.saveProfile();
    game.audio.play('shrineTravel');
    game.ui.notify('Zurück am Rastschrein');
  }

  restAtShrine(spot=null) {
    const {game} = this;
    if(game.attack || game.roll ||
       game.foes.some(foe=>foe.alert && this.sameCombatSpace(foe) && distance(game.player,foe)<3.15)){
      game.ui.notify('Rasten geht erst, wenn du außer Gefahr bist');
      return;
    }
    game.profile.checkpoint=game.area().id;
    game.profile.bossRest=spot?.boss??null;
    if(spot) this.restKindled=game.time;
    else if(!game.profile.shrines.includes(game.area().id)) game.profile.shrines.push(game.area().id);
    limitPotionStock(game.profile,true);
    game.player.hp=game.maxLife();
    game.stamina=game.maxEnergy();
    game.whetstone=false;
    game.mana=game.maxMana();
    game.combat.manaDelay=0;
    game.combat.companion.rest();
    game.combat.resetAbilities();
    game.combat.projectiles=[];
    game.saveProfile();
    game.audio.play('shrine');
    game.ui.notify(spot?'Raststein aktiviert':'Rastschrein aktiviert · T öffnet Reisen und Erinnerungen');
  }

  interact() {
    const game = this.game;
    const ui = game.ui;
    const world = this;
    if(!game.active || ui.menuType || world.memory || world.passage || world.endingAge!==null || game.combat.usingItem || game.combat.riftCast) return;
    if(game.combat.workshop){ui.showMenu('workshop');return;}
    const echo=world.nearbyEcho();
    if(echo){world.recoverEcho(echo);return;}
    const returning=world.nearbyHomecoming();
    if(returning){world.interactHomecoming(returning);return;}
    if(world.nearbyMachine() && !game.attack && !game.roll &&
       !game.foes.some(foe=>foe.alert && this.sameCombatSpace(foe) && distance(game.player,foe)<3.15)){
      ui.showMenu('machine');
      return;
    }
    const stone=world.nearbyRestStone();
    if(stone){world.restAtShrine(stone);return;}
    const chest=world.nearbyChest();
    if(!chest){
      const {site,exit}=world.nearbySiteOrExit();
      if(site){world.inspectSite(site);return;}
      if(world.nearbyShrine()) world.restAtShrine();
      else if(exit) world.useExit(exit);
      return;
    }
    if(chest.requiresBoss && !game.profile.defeatedBosses.includes(chest.requiresBoss)){
      const guardian=game.area().encounter.find(foe=>foe.bossId===chest.requiresBoss);
      ui.notify(guardian?guardian.name+' hält diese Kiste versiegelt':'Diese Kiste ist versiegelt');
      return;
    }
    if(chest.state==='closed'){
      chest.state='open';
      if(chest.randomLoot){
        chest.loot={...chest.loot,...rollWeightedLoot(chest.lootTable)};
        game.profile.chestLoot[chest.id]=chest.loot;
        game.saveProfile();
      }
      ui.notify('Kiste geöffnet');
      return;
    }
    const freshReward=!game.profile.claimedLoot.includes(chest.id);
    const collectedNow=Object.entries(chest.loot)
      .filter(([id])=>id==='sigil'?freshReward:
        Object.hasOwn(weapons,id) || !this.ownedCount(id) || Object.hasOwn(potions,id))
      .flatMap(([id,count])=>Object.hasOwn(weapons,id) && weaponGrade(id)>(areaWeaponCaps[game.area().id]??5)
        ?[...this.grantItem('coins',weaponSaleValue(id)*count),...this.grantItem('shards',weaponDismantleValue(id)*count)]
        :this.grantItem(id,count));
    chest.state='empty';
    game.profile.collected.push(chest.id);
    delete game.profile.chestLoot[chest.id];
    if(freshReward) game.profile.claimedLoot.push(chest.id);
    if(collectedNow.length){
      game.audio.play('loot');
      ui.revealLoot(collectedNow);
    }
    ui.notify(collectedNow.length?collectedNow.map(([id,count])=>
      (count>1?count+'× ':'')+lootItemName(id)).join(' · '):
      'Diese Ausrüstung hast du bereits');
    game.saveProfile();
  }

  blocked(x, y) {
    const game = this.game;
    const area=game.area();
    if(this.fordAmbush?.opened===null && routes[game.profile.area].some(exit=>
      exit.fordAmbush && Math.abs(x-exit.x)<.22 && Math.abs(y-exit.y)<1.32)) return true;
    if(game.combat?.eyeFinale?.covers()) return this.arenaWall(x,y);
    if(this.arenaWall(x,y)) return true;
    if(area.id==='trophyhall'){
      const {west,east,north,south}=trophyHallBounds;
      if(x<west+.18 || x>east-.18 || y<north+.18 || y>south-.16) return true;
    }
    if(area.venue){
      const hall=casinoHall;
      if((x<hall.west+.15 || x>hall.east-.15 || y<hall.north+.2 || y>hall.south-.1) && !(Math.abs(x-hall.doorX)<hall.door && y>=hall.south-.1 && y<hall.south+1.6))
        return true;
      if(hall.pillars.some(p=>Math.hypot(x-p.x,y-p.y)<.38)) return true;
      if(Math.abs(x-hall.bar.x)<hall.bar.length/2+.1 && Math.abs(y-hall.bar.y)<.45) return true;
    }
    if(area.depth && !caveOpen(area.id,x,y)) return true;
    const treePresent=!area.frontier && !area.underground && !area.safe && area.id!=='slag' && game.profile.area!==2;
    const waterfallPresent=game.profile.area===1 || game.profile.area===2;
    const landmark=landscapes[area.id].landmark;
    if(Math.hypot(x-landmark.x,y-landmark.y)<landmark.solid) return true;
    if(area.id==='ashenwatch'){
      const covers=structure=>Math.abs(x-structure.x)<structure.w/2 && Math.abs(y-structure.y)<structure.d/2;
      if(ashenwatchWalls.some(covers) || ashenwatchHouses.some(covers)) return true;
    }
    if(area.id==='kessel' && cityBuildings.some(house=>Math.abs(x-house.x)<house.w*.48 && Math.abs(y-house.y)<house.d*.47))
      return true;
    const pocket=area.id==='archive'?hollowWall:area.id==='slag'?hotPassage:null;
    if(pocket && !this.memory && this.pocketWall(pocket,x,y)) return true;

    if(treePresent && x>-5.09 && x<-4.03 && y>-1.84 && y<-.78) return true;
    if(waterfallPresent && x>1.46 && x<6.64 && y>-6.74 && y<-3.21) return true;
    if(game.area().id==='gorge' && this.inEllipse(x,y,mistBridge.moat) && !this.onMistIsland(x,y)){
      const plank=x>=mistBridge.start && x<=mistBridge.end && Math.abs(y-mistBridge.y)<mistBridge.halfWidth;
      if(!plank || !game.profile.discoveries.includes(mistBridge.discovery)) return true;
    }
    return !this.memory && game.area().treasure.some(chest=>this.chestVisible(chest) &&
      x>chest.x-.24 && x<chest.x+1.29 && y>chest.y-.24 && y<chest.y+.98);
  }

  pocketWall(pocket,x,y){
    const along=(y-pocket.y)*pocket.dir,side=Math.abs(x-pocket.x);
    if(along>=-.19 && along<=pocket.depth+.22 && Math.abs(side-pocket.width)<.19) return true;
    if(Math.abs(along-pocket.depth)<.22 && side<pocket.width+.19) return true;
    return pocket===hollowWall && Math.abs(along)<.19 && side<pocket.width &&
      !this.game.profile.discoveries.includes(pocket.discovery);
  }

  insidePocket(pocket,point){
    const along=(point.y-pocket.y)*pocket.dir;
    return along>(pocket.heatEnd??.2) && along<pocket.depth &&
      Math.abs(point.x-pocket.x)<pocket.width-.16;
  }

  hotFloor(x,y){
    if(this.game.area().id!=='slag'||this.memory || this.game.profile.discoveries.includes(hotPassage.discovery)) return false;
    const {heatStart,heatEnd,width}=hotPassage;
    return Math.abs(x-hotPassage.x)<width && y>hotPassage.y+heatStart && y<hotPassage.y+heatEnd;
  }

  revealHollow(wave){
    const {game}=this;
    if(this.memory || game.area().id!=='archive' || distance(wave,hollowWall)>wave.radius ||
       game.profile.discoveries.includes(hollowWall.discovery)) return;
    game.profile.discoveries.push(hollowWall.discovery);
    game.saveProfile();
    game.audio.play('wallResonance');
    game.ui.notify('Die hohle Wand weicht · Ein beschrifteter Gang liegt dahinter');
  }

  inEllipse(x,y,ellipse) {
    return ((x-ellipse.x)/ellipse.rx)**2+((y-ellipse.y)/ellipse.ry)**2<1;
  }

  onMistIsland(x,y) {
    return this.inEllipse(x,y,mistBridge.island);
  }

  revealMistBridge(wave) {
    if(this.game.area().id!=='gorge') return;
    const at=clamp(wave.x,mistBridge.start,mistBridge.end);
    if(Math.hypot(wave.x-at,wave.y-mistBridge.y)>wave.radius) return;
    const {game}=this;
    const first=!game.profile.discoveries.includes(mistBridge.discovery);
    this.bridgeAge=-.12;
    this.bridgeFromEast=wave.x>(mistBridge.start+mistBridge.end)/2;
    if(first){
      game.profile.discoveries.push(mistBridge.discovery);
      game.saveProfile();
    }
    game.audio.play('mistBridge',.12);
    game.ui.notify(first?'Nebelsteg entdeckt · Die Bohlen tragen auch im Nebel':'Nebelsteg sichtbar');
  }

  move(actor, angle, amount) {
    const game = this.game;
    const nextX=clamp(actor.x+Math.cos(angle)*amount,-mapLimit,mapLimit);
    const nextY=clamp(actor.y+Math.sin(angle)*amount,-mapLimit,mapLimit);
    const solid=actor===game.player || actor===game.combat.companion.actor || actor.summon || game.foes.includes(actor);
    if(!solid || !this.movementBlocked(actor,nextX,actor.y)) actor.x=nextX;
    if(!solid || !this.movementBlocked(actor,actor.x,nextY)) actor.y=nextY;
  }

  movementBlocked(actor,x,y){
    if(this.blocked(x,y)) return true;
    const {game}=this;
    const room=this.arena();
    if(room && actor.bossId===room.boss && !this.insideArena({x,y},room,.22)) return true;
    if(room && actor.region===game.area().id && !actor.boss &&
       this.insideArena(actor,room)!==this.insideArena({x,y},room)) return true;
    if(actor!==game.player || game.combat.wardTime>0 || !this.hotFloor(x,y)) return false;
    if(game.time>=this.heatHintAt){
      this.heatHintAt=game.time+2.6;
      game.ui.notify('Der Steg glüht · Aktiviere Steinhaut mit 2');
    }
    return true;
  }

  fordDrained(){
    return !this.memory && this.game.profile.discoveries.includes(fordMillSluice.wheel);
  }

  causeway(x,y,region=this.game.area().id) {
    if(region==='sluiceworks') return Math.abs(x)<.5 && y>-6.6 && y<6.4 || Math.abs(y+1.5)<.5 && Math.abs(x)<4.3 || Math.abs(y-3.9)<.45 && Math.abs(x)<4.6;
    if(region==='gorge') return Math.abs(y+3.4)<.96;
    if(region==='aurora'){
      return Math.abs(y+3.4)<.95 || x>3 && Math.abs(x-4.3-Math.sin(y*.5)*.49)<1.08;
    }
    if(region==='ford'){
      const drainage=fordMillSluice;
      return this.fordDrained() && x>=drainage.west && x<=drainage.east && Math.abs(y-drainage.y)<drainage.halfWidth ||
        Math.abs(y-.55-Math.sin(x*.47)*.34)<1.02 ||
        y>1 && Math.abs(x-1.55-Math.sin(y*.5)*.49)<.92;
    }
    if(region==='archive'){
      return y<.65 && Math.abs(x-1.55-Math.sin(y*.51)*.65)<1.15 ||
        x>1.3 && Math.abs(y-.55-Math.sin(x*.41)*.38)<1.11;
    }
    if(region==='roots') return trailCoverage('roots',x,y)>.5;
    return false;
  }

  floodwater(x,y,region=this.game.area().id) {
    if(this.causeway(x,y,region)) return false;
    if(this.groundHeight(x,y,region)>.24) return false;
    if(region==='gorge'){
      if(this.onMistIsland(x,y)) return false;
      return this.inEllipse(x,y,mistBridge.moat) || Math.abs(x-Math.sin(y*.35)*.72)<2.64;
    }
    if(region==='aurora'){
      const island=Math.hypot((x-8.8)/2.05,(y+8.4)/1.7)<1;
      return !island && Math.hypot((x-5.8)/5.7,(y+5.7)/5.85)<1;
    }
    if(region==='archive'){
      return Math.hypot((x+3.1)/5.5,(y+4.3)/5.5)<1 ||
        Math.hypot((x-3.1)/4.3,(y-4.8)/3.7)<1;
    }
    if(region==='roots'){
      return this.inEllipse(x,y,{x:2.9,y:-.88,rx:4.7,ry:3.9}) ||
        this.inEllipse(x,y,{x:-5.5,y:5.8,rx:3.9,ry:4.4});
    }
    if(region==='cistern')
      return this.inEllipse(x,y,{x:4.7,y:1.55,rx:3.60,ry:4.6}) ||
        this.inEllipse(x,y,{x:-5.05,y:-.74,rx:2.55,ry:3.18});
    if(region==='sluiceworks') return x>-6.5 && x<6.5 && y>-9.1 && y<6.1 && !serpentIslands.some(isle=>this.inEllipse(x,y,isle));
    if(region!=='ford') return false;
    const north=Math.hypot((x-2.6)/5.7,(y+4.0)/3.35)<1;
    const south=Math.hypot((x-3.1)/5.2,(y-4.1)/2.9)<1;
    return north || south;
  }

  groundHeight(x,y,region=this.game.area().id) {
    const height=reliefHeight(region,x,y);
    const finale=region==='heart'?this.game.combat?.eyeFinale:null;
    const flat=finale?.flatness()??0;
    if(flat>0) return height+(finale.floor-height)*flat;
    if(region!=='meadow') return height;
    const u=(x-hillside.x)/hillside.rx,v=(y-hillside.y)/hillside.ry;
    if(u*u+v*v>1.32) return height;
    const r=Math.hypot(u,v)/hillRadius(Math.atan2(v,u));
    return Math.max(height,hillside.height*Math.pow(Math.max(0,1-r*r),1.6));
  }
}
