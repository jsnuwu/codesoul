import { areas, weapons, armorItems, potions, armorMachine, mapLimit, routes } from "./data.js";
import { clamp, distance } from "./math.js";
import { hillside, hillRadius } from "./landscape.js";

export class World {
  constructor(game) {
    this.game = game;
    this.chests = [];
    this.visited = new Map();
    this.machineUntil = 0;
  }

  exits() {
    return routes[this.game.profile.area];
  }

  exitAlong(angle) {
    const exit=this.nearbyExit();
    if(!exit || this.isShortcutLocked(exit)) return null;
    const player=this.game.player;
    const edge=(player.x-exit.x)*exit.dx+(player.y-exit.y)*exit.dy;
    const direction=Math.cos(angle)*exit.dx+Math.sin(angle)*exit.dy;
    return edge>.12 && direction>.4?exit:null;
  }

  nearbyExit() {
    const game = this.game;
    const world = this;
    return world.exits().find(exit=>Math.abs(game.player.x-exit.x)<1.02 && Math.abs(game.player.y-exit.y)<1.15);
  }

  isShortcutLocked(exit) {
    const {profile}=this.game;
    return Boolean(exit.shortcut && !profile.shortcuts.includes(exit.shortcut) ||
      exit.requires?.some(id=>!profile.discoveries.includes(id)));
  }

  gateName(exit) {
    return exit.gate||'Schleusentor';
  }

  exitPrompt(exit) {
    if(!this.isShortcutLocked(exit)) return '';
    return '[E] '+this.gateName(exit)+(exit.canUnlock?' öffnen':' prüfen');
  }

  useExit(exit) {
    if(!this.isShortcutLocked(exit)){
      this.travel(exit);
      return;
    }
    const {game}=this;
    if(exit.requires){
      const lit=exit.requires.filter(id=>game.profile.discoveries.includes(id)).length;
      game.ui.notify('Signaltor · '+lit+' / '+exit.requires.length+' Signalsteine leuchten');
      return;
    }
    if(!exit.canUnlock){
      game.ui.notify(this.gateName(exit)+' lässt sich nur von der anderen Seite öffnen'+
        (exit.opensFrom?' · '+exit.opensFrom:''));
      return;
    }
    game.profile.shortcuts.push(exit.shortcut);
    game.saveProfile();
    game.audio.play('shrine');
    game.ui.notify(this.gateName(exit)+' geöffnet · Weg nach '+areas[exit.index].name);
  }

  nearbySite() {
    const {player}=this.game;
    return this.game.area().sites?.find(site=>distance(site,player)<1.42);
  }

  inspectSite(site) {
    const {game}=this;
    if(!game.profile.discoveries.includes(site.id)){
      game.profile.discoveries.push(site.id);
      game.saveProfile();
      game.audio.play(site.signal?'shrine':'loot');
    }
    const signals=game.area().sites.filter(place=>place.signal);
    const gateOpen=site.signal && signals.every(place=>game.profile.discoveries.includes(place.id));
    game.ui.notify(gateOpen?'Beide Signale leuchten · Das Osttor ist offen':site.text);
  }

  nearbyEcho() {
    const {profile,player}=this.game;
    const echo=profile.echo;
    return echo && echo.area===this.game.area().id && distance(echo,player)<1.06?echo:null;
  }

  recoverEcho(echo) {
    this.game.profile.echo=null;
    const leveled=this.game.gainExperience(echo.xp);
    this.game.ui.notify(echo.xp+' XP geborgen'+(leveled?' · Lvl '+this.game.profile.level:''));
  }

  prepareArea() {
    const game = this.game;
    const world = this;
    const ui = game.ui;
    world.chests=game.area().treasure.map((entry,index)=>{
      const id=game.area().id+'-'+(entry.id||index);
      return {...entry,id,z:world.groundHeight(entry.x+.52,entry.y+.37),
        state:game.profile.collected.includes(id)?'empty':'closed'};
    });
    const encounter=game.area().encounter;
    game.foes=game.profile.runCleared.includes(game.area().id)?[]:(world.visited.get(game.area().id)||
      encounter.filter(foe=>!foe.bossId || !game.profile.defeatedBosses.includes(foe.bossId)).map((foe,i)=>({
        ...foe,maxHp:foe.hp,elevation:0,flash:0,windup:0,recovery:.75+i*.2
      })));
    ui.updateEncounterBar();
  }

  travel(exit) {
    if(this.isShortcutLocked(exit)) return;
    const game = this.game;
    const world = this;
    const sceneRenderer = game.sceneRenderer;
    const combat = game.combat;
    const ui = game.ui;
    const from=game.profile.area;
    const arrival=routes[exit.index].find(route=>route.index===from);
    world.visited.set(game.area().id,game.foes);
    game.profile.area=exit.index;
    game.player.x=arrival.x-arrival.dx*.84;
    game.player.y=arrival.y-arrival.dy*.84;
    game.player.elevation=world.groundHeight(game.player.x,game.player.y);
    sceneRenderer.camera=[game.player.x*.76,game.player.y*.76];
    sceneRenderer.cameraLift=game.player.elevation*sceneRenderer.reveal();
    game.particles=[];
    combat.projectiles=[];
    combat.emptyCans=[];
    combat.pulseWave=combat.riftCast=combat.riftWake=null;
    game.attack=game.roll=0;
    game.aim=Math.atan2(-arrival.dy,-arrival.dx);
    game.sceneRenderer.worldReveal.reset(game.player,game.aim);
    world.prepareArea();
    game.saveProfile();
    ui.notify(game.area().name);
  }

  nearbyMachine() {
    return this.game.profile.area===0 && distance(this.game.player,armorMachine)<1.55;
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
    const {stock,unlocked,armorOwned}=this.game.profile;
    return [
      ...Object.keys(potions).filter(id=>stock[id]>0),
      ...unlocked,
      ...armorOwned
    ];
  }

  machinePrize() {
    const {unlocked,armorOwned}=this.game.profile;
    const pools=[
      Object.keys(potions),
      Object.keys(weapons).filter(id=>id!=='fists' && !unlocked.includes(id)),
      Object.keys(armorItems).filter(id=>id!=='starter' && !armorOwned.includes(id))
    ].filter(pool=>pool.length);
    const pool=pools[Math.floor(Math.random()*pools.length)];
    const id=pool[Math.floor(Math.random()*pool.length)];
    return {id,count:id in potions?2:1,keepStake:true};
  }

  spinArmorMachine(id) {
    const {game}=this;
    const {profile}=game;
    if(!game.active || game.ui.menuType!=='machine' || !this.nearbyMachine() ||
       this.machineUntil>game.time || !this.machineStakes().includes(id)) return;
    const roll=Math.random();
    const outcome=roll<armorMachine.loss?'lost':roll<armorMachine.loss+armorMachine.keep?'kept':'won';
    const prize=outcome==='won'?this.machinePrize():null;
    if(outcome==='lost'){
      if(id in potions){
        profile.stock[id]--;
      } else if(id in armorItems){
        profile.armorOwned=profile.armorOwned.filter(owned=>owned!==id);
        const {slot}=armorItems[id];
        if(profile.armor[slot]===id) profile.armor[slot]=null;
      } else {
        profile.unlocked=profile.unlocked.filter(owned=>owned!==id);
        if(profile.offhand===id) profile.offhand=null;
      }
    }
    if(prize){
      if(prize.id in potions) profile.stock[prize.id]+=prize.count;
      else if(prize.id in armorItems) profile.armorOwned.push(prize.id);
      else profile.unlocked.push(prize.id);
    }
    profile.machineRoll={outcome,stake:id,prize};
    this.machineUntil=game.time+1.35;
    game.audio.play('reel');
    game.audio.play(outcome==='won'?'win':outcome==='lost'?'loss':'even',1.35);
    game.saveProfile();
  }

  nearbyChest() {
    const game = this.game;
    const world = this;
    return world.chests.find(chest=>chest.state!=='empty' &&
      Math.hypot(game.player.x-chest.x-.52,game.player.y-chest.y-.37)<1.64 &&
      Math.abs(game.player.elevation-chest.z)<.65);
  }

  nearbyShrine() {
    const {player} = this.game;
    const shrine = this.game.area().shrine;
    return distance(player, shrine)<1.35 ? shrine : null;
  }

  restAtShrine() {
    const {game} = this;
    if(game.attack || game.roll ||
       game.foes.some(foe=>foe.alert && distance(game.player,foe)<3.15)){
      game.ui.notify('Rasten geht erst, wenn du außer Gefahr bist');
      return;
    }
    game.profile.checkpoint=game.area().id;
    game.player.hp=game.maxLife();
    game.stamina=game.maxEnergy();
    game.profile.stock.heal=Math.max(2,game.profile.stock.heal);
    game.profile.stock.focus=Math.max(1,game.profile.stock.focus);
    game.combat.resetAbilities();
    game.combat.projectiles=[];
    game.saveProfile();
    game.audio.play('shrine');
    game.ui.notify('Rastschrein aktiviert · Leben und Verbrauchsitems aufgefüllt');
  }

  interact() {
    const game = this.game;
    const ui = game.ui;
    const world = this;
    if(!game.active || ui.menuType || game.combat.usingItem || game.combat.riftCast) return;
    const echo=world.nearbyEcho();
    if(echo){world.recoverEcho(echo);return;}
    if(world.nearbyMachine() && !game.attack && !game.roll &&
       !game.foes.some(foe=>foe.alert && distance(game.player,foe)<3.15)){
      ui.showMenu('machine');
      return;
    }
    const chest=world.nearbyChest();
    if(!chest){
      const site=world.nearbySite();
      if(site){world.inspectSite(site);return;}
      if(world.nearbyShrine()) world.restAtShrine();
      else {
        const exit=world.nearbyExit();
        if(exit) world.useExit(exit);
      }
      return;
    }
    if(chest.requiresBoss && !game.profile.defeatedBosses.includes(chest.requiresBoss)){
      ui.notify(chest.requiresBoss==='archive-keeper'?
        'Die Schilfwache hält diese Kiste versiegelt':'Der Hüter des Auges hält diese Kiste versiegelt');
      return;
    }
    if(chest.state==='closed'){
      chest.state='open';
      ui.notify('Kiste geöffnet');
      return;
    }
    const freshReward=!game.profile.claimedLoot.includes(chest.id);
    const collectedNow=Object.entries(chest.loot).filter(([id])=>
      id==='sigil'?freshReward:id in weapons?!game.profile.unlocked.includes(id):
      id in armorItems?!game.profile.armorOwned.includes(id):true);
    for(const [id,count] of collectedNow){
      if(id in weapons){
        if(!game.profile.unlocked.includes(id)) game.profile.unlocked.push(id);
      } else if(id in armorItems){
        if(!game.profile.armorOwned.includes(id)) game.profile.armorOwned.push(id);
      } else if(id==='sigil'){
        game.profile.points+=count;
      } else {
        game.profile.stock[id]+=count;
      }
    }
    chest.state='empty';
    game.profile.collected.push(chest.id);
    if(freshReward) game.profile.claimedLoot.push(chest.id);
    if(collectedNow.length) game.audio.play('loot');
    ui.notify(collectedNow.length?collectedNow.map(([id,count])=>
      (count>1?count+'× ':'')+(weapons[id]||potions[id]||armorItems[id]||{name:'Talentpunkt'}).name).join(' · '):
      'Diese Ausrüstung hast du bereits');
    game.saveProfile();
  }

  blocked(x, y) {
    const game = this.game;
    const treePresent=!game.area().frontier && game.profile.area!==2;
    const waterfallPresent=!game.area().frontier && game.profile.area!==0;
    if(game.profile.area===0 && Math.hypot(x-armorMachine.x,y-armorMachine.y)<.52) return true;
    if(treePresent && x>-5.09 && x<-4.03 && y>-1.84 && y<-.78) return true;
    if(waterfallPresent && x>1.46 && x<6.64 && y>-6.74 && y<-3.21) return true;
    return game.area().treasure.some(o=>x>o.x-.24 && x<o.x+1.29 && y>o.y-.24 && y<o.y+.98);
  }

  move(actor, angle, amount) {
    const game = this.game;
    const world = this;
    const nextX=clamp(actor.x+Math.cos(angle)*amount,-mapLimit,mapLimit);
    const nextY=clamp(actor.y+Math.sin(angle)*amount,-mapLimit,mapLimit);
    const solid=actor===game.player || game.foes.includes(actor);
    if(!solid || !world.blocked(nextX,actor.y)) actor.x=nextX;
    if(!solid || !world.blocked(actor.x,nextY)) actor.y=nextY;
  }

  causeway(x, y) {
    const area=this.game.profile.area;
    if(this.game.area().id==='gorge') return Math.abs(y+3.4)<.96;
    if(this.game.area().id==='aurora'){
      return Math.abs(y+3.4)<.95 || x>3 && Math.abs(x-4.3-Math.sin(y*.5)*.49)<1.08;
    }
    if(area===1){
      return Math.abs(y-.55-Math.sin(x*.47)*.34)<1.02 ||
        y>1 && Math.abs(x-1.55-Math.sin(y*.5)*.49)<.92;
    }
    if(area===3){
      return y<.65 && Math.abs(x-1.55-Math.sin(y*.51)*.65)<1.15 ||
        x>1.3 && Math.abs(y-.55-Math.sin(x*.41)*.38)<1.11;
    }
    return false;
  }

  floodwater(x, y) {
    const area=this.game.profile.area;
    if(this.causeway(x,y)) return false;
    if(this.game.area().id==='gorge') return Math.abs(x-Math.sin(y*.35)*.72)<2.64;
    if(this.game.area().id==='aurora'){
      const island=Math.hypot((x-8.8)/2.05,(y+8.4)/1.7)<1;
      return !island && Math.hypot((x-5.8)/5.7,(y+5.7)/5.85)<1;
    }
    if(area===3){
      return Math.hypot((x+3.1)/5.5,(y+4.3)/5.5)<1 ||
        Math.hypot((x-3.1)/4.3,(y-4.8)/3.7)<1;
    }
    if(area!==1) return false;
    const north=Math.hypot((x-2.6)/5.7,(y+4.0)/3.35)<1;
    const south=Math.hypot((x-3.1)/5.2,(y-4.1)/2.9)<1;
    return north || south;
  }

  groundHeight(x, y) {
    const game = this.game;
    if(game.profile.area!==0) return 0;
    const u=(x-hillside.x)/hillside.rx,v=(y-hillside.y)/hillside.ry;
    const r=Math.hypot(u,v)/hillRadius(Math.atan2(v,u));
    return hillside.height*Math.pow(Math.max(0,1-r*r),1.6);
  }
}
