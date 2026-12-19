import assert from 'node:assert/strict';
import test from 'node:test';
import { activeArmorSet, actOneBosses, actTwoBosses, areaWeaponCaps, areas, beforeEyeAreas, bossRooms, forgedWeapon, limitPotionStock, rollWeightedLoot, routes, smithUpgradeCap, weaponGrade, weaponSaleValue, weapons } from '../src/config/data.js';
import { blackjackResult, blackjackValue, casinoDeck, rouletteColor } from '../src/world/casino.js';
import { EyeFinale } from '../src/enemies/bosses/eye-finale.js';
import { playtestNavigation } from '../src/playtest/playtest-navigation.js';
import { playtestWeaponRanking } from '../src/playtest/playtest-state.js';
import { defaultProfile, SaveStore } from '../src/core/save-store.js';
import { World } from '../src/world/world.js';
import { banditEligible } from '../src/enemies/minions/bandit.js';

test('Weltwege sind beidseitig und der Start hat genau einen Ausgang',()=>{
  assert.equal(routes[0].length,1);
  assert.equal(areas[routes[0][0].index].id,'ford');
  for(const [index,exits] of routes.entries()){
    for(const exit of exits) assert.ok(routes[exit.index].some(link=>link.index===index));
  }
  assert.ok(!beforeEyeAreas.includes('casino'));
  for(const [from,to] of [['ford','archive'],['archive','roots'],['roots','kessel']]){
    const doors=routes[areas.findIndex(area=>area.id===from)].filter(exit=>!exit.shortcut);
    assert.equal(doors.length,2);
    assert.equal(doors.find(exit=>exit.dx===1).index,areas.findIndex(area=>area.id===to));
  }
});

test('Mooswiese startet ruhig, staffelt Gegner und hat zwei Zufallstruhen',()=>{
  const meadow=areas.find(area=>area.id==='meadow');
  assert.ok(meadow.entry && meadow.campfire && meadow.shrine);
  assert.equal(meadow.treasure.length,2);
  assert.ok(meadow.treasure.every(chest=>chest.randomLoot));
  assert.ok(meadow.encounter.every(foe=>Math.hypot(foe.x-meadow.entry.x,foe.y-meadow.entry.y)>=8.5));
  assert.equal(meadow.encounter.length,5);
  assert.equal(meadow.encounter[0].small,true);
  assert.equal(meadow.encounter[1].small,true);
  assert.equal(meadow.encounter[2].small,true);
  assert.equal(meadow.encounter[3].kind,'mite');
  assert.equal(meadow.encounter[4].kind,'stalker');
  assert.ok(!meadow.encounter.some(foe=>foe.kind==='spider'));
  assert.equal(meadow.lootTable.reduce((sum,entry)=>sum+entry.weight,0),100);
  assert.deepEqual(rollWeightedLoot(meadow.lootTable,()=>0),{coins:26});
  assert.deepEqual(rollWeightedLoot(meadow.lootTable,()=>.999),{coins:10,guard:1});
  assert.ok(areas.every(area=>Array.isArray(area.lootTable)&&area.lootTable.length));
});

test('Bandit erscheint nur außerhalb von Arenen und raubt maximal die Hälfte',()=>{
  const profile=defaultProfile();
  profile.coins=40;
  const world={arena:()=>null,memory:null,openFight:null};
  for(const id of ['meadow','ford','ashenwatch']){
    const area=areas.find(entry=>entry.id===id);
    assert.equal(banditEligible(area,profile,world),true,id);
  }
  assert.equal(banditEligible(areas.find(area=>area.id==='kessel'),profile,world),false);
  assert.equal(banditEligible(areas.find(area=>area.id==='meadow'),{...profile,coins:39},world),false);
  world.arena=()=>({boss:'ford-raider'});
  assert.equal(banditEligible(areas.find(area=>area.id==='ford'),profile,world),false);
  assert.equal(weapons.dagger.name,'Banditendolch');
  assert.equal(Math.floor(profile.coins*.5),20);
});

test('Das Tor zum Finale akzeptiert jede Auswahl von drei Außenbossen',()=>{
  const world=Object.create(World.prototype);
  const gate=routes[areas.findIndex(area=>area.id==='kessel')].find(exit=>exit.actTwoGate);
  const profile=defaultProfile();
  world.game={profile};
  profile.defeatedBosses=[...actOneBosses,...actTwoBosses.slice(0,2)];
  assert.ok(world.isShortcutLocked(gate));
  for(const boss of actTwoBosses){
    profile.defeatedBosses=[...actOneBosses,...actTwoBosses.filter(id=>id!==boss)];
    assert.equal(world.isShortcutLocked(gate),false);
  }
  assert.equal(bossRooms.heart.boss,'eye-keeper');
});

test('Das Kolossfinale setzt Spieler und Begleiter aus wiederkehrenden Hindernissen',()=>{
  const room=bossRooms.heart;
  const player={x:4.06,y:-3.5,elevation:0};
  const companion={x:1.71,y:-4.41,elevation:0};
  const game={player,combat:{companion:{actor:companion}},area:()=>({id:'heart'})};
  game.world={
    arena:()=>room,
    insideArena:World.prototype.insideArena,
    blocked(x,y){return finale.covers()?false:x>1.46 && x<6.64 && y>-6.74 && y<-3.21;},
    groundHeight:()=>.4
  };
  const finale=new EyeFinale(game);
  finale.stage='fade';
  finale.update(2.5);
  for(const actor of [player,companion]){
    assert.equal(game.world.blocked(actor.x,actor.y),false);
    assert.equal(game.world.insideArena(actor),true);
    assert.equal(actor.elevation,.4);
  }
  assert.equal(finale.stage,'idle');
});

test('Aschenwacht hat einen Rückweg und zählt nicht zu den Pflichtgebieten',()=>{
  const city=areas.findIndex(area=>area.id==='ashenwatch');
  const town=areas.findIndex(area=>area.id==='kessel');
  assert.ok(city>0);
  assert.ok(routes[town].some(exit=>exit.index===city && exit.dx===1));
  assert.ok(routes[city].some(exit=>exit.index===town && exit.dx===-1));
  assert.ok(!beforeEyeAreas.includes('ashenwatch'));
  for(const kind of ['skeleton','archer','shieldGuard']) assert.ok(areas[city].encounter.some(foe=>foe.kind===kind));
});

test('Truhen stehen außerhalb der Arenen',()=>{
  for(const area of areas){
    const room=bossRooms[area.id]??null;
    for(const chest of area.treasure){
      const inArena=World.prototype.insideArena({x:chest.x+.52,y:chest.y+.37},room);
      assert.equal(inArena,false,area.id+'/'+chest.id);
    }
  }
});

test('Spielstand von früher behält Kartenzellen, Raststein und überschüssigen Vorrat',()=>{
  const values=new Map();
  const storage=new SaveStore({getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)});
  const legacy={...defaultProfile(),area:1,checkpoint:'ford',bossRest:'ford-raider',stock:{heal:11,focus:7},
    chartVersion:undefined,charted:{meadow:[0,84,168]}};
  storage.write(legacy);
  const loaded=storage.read();
  assert.deepEqual(loaded.charted.meadow,[16,112,208]);
  assert.equal(loaded.bossRest,'ford-raider');
  assert.deepEqual(loaded.stock,{heal:6,focus:6,mana:0});
  assert.deepEqual(loaded.reserve,{heal:5,focus:1,mana:0});
  loaded.armor={head:'forgemask',body:'citycoat'};
  assert.equal(activeArmorSet(loaded.armor),'stock');
  limitPotionStock(loaded,true);
  assert.deepEqual(loaded.stock,{heal:9,focus:7,mana:0});
  loaded.armor.body='guard';
  assert.equal(activeArmorSet(loaded.armor),null);
  limitPotionStock(loaded);
  assert.deepEqual(loaded.stock,{heal:6,focus:6,mana:0});
  assert.deepEqual(loaded.reserve,{heal:5,focus:1,mana:0});
});

test('Alte Kisten bleiben leer und gespeicherte Zufallsbeute bleibt beim Laden erhalten',()=>{
  const values=new Map();
  const storage=new SaveStore({getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)});
  storage.write({...defaultProfile(),collected:['meadow-0'],claimedLoot:['meadow-0'],
    chestLoot:{'meadow-1':{coins:18,shards:2},'meadow-woven':{coins:50},unknown:{coins:99}}});
  const profile=storage.read();
  assert.ok(profile.collected.includes('meadow-0'));
  assert.deepEqual(profile.chestLoot,{'meadow-1':{coins:18,shards:2}});
  const world=Object.create(World.prototype);
  world.game={profile,area:()=>areas[0],ui:{updateEncounterBar(){}}};
  world.visited=new Map();
  world.groundHeight=()=>0;
  world.spawnFoe=()=>({});
  world.spawnReaper=()=>{};
  world.prepareArea();
  assert.equal(world.chests[0].state,'empty');
  assert.equal(world.chests[1].state,'open');
  assert.deepEqual(world.chests[1].loot,{coins:18,shards:2});
});

test('Waffentruhen folgen dem Funddeckel und der Schmied folgt den Bossmeilensteinen',()=>{
  for(const area of areas){
    const possibleLoot=area.treasure.flatMap(chest=>chest.randomLoot?area.lootTable.map(entry=>entry.loot):[chest.loot??{}]);
    for(const loot of possibleLoot){
      const finds=Object.keys(loot).filter(id=>Object.hasOwn(weapons,id));
      assert.ok(finds.length<=1,area.id);
      for(const id of finds) assert.ok(weaponGrade(id)<=areaWeaponCaps[area.id],area.id+'/'+id);
    }
  }
  assert.equal(weapons.axe.damage,38);
  assert.equal(forgedWeapon('axe',null,10).damage,65);
  assert.equal(forgedWeapon('axe','wave',3).relic.kind,'wave');
  assert.equal(forgedWeapon('reaperscythe','wave',3).relic.kind,'drain');
  for(const [boss,cap] of [[null,2],['ford-raider',4],['archive-keeper',6],['founder',8],['frostwing',8]])
    assert.equal(smithUpgradeCap(boss?[boss]:[]),cap);
  assert.equal(smithUpgradeCap(['founder','frostwing','sluice-warden']),10);

});

test('Ältere Profile behalten unterschiedliche Waffen und rechnen Duplikate einmal ab',()=>{
  const values=new Map();
  const storage=new SaveStore({getItem:key=>values.get(key),setItem:(key,value)=>values.set(key,value)});
  const unique=Object.keys(weapons).filter(id=>id!=='fists').slice(0,20);
  assert.ok(unique.includes('ashbow'));
  storage.write({...defaultProfile(),unlocked:[...unique,'axe','axe'],mana:undefined,arrows:undefined,coins:20});
  const loaded=storage.read();
  assert.deepEqual(loaded.unlocked,unique);
  assert.equal(loaded.coins,20+2*weaponSaleValue('axe'));
  assert.equal(loaded.materials.shards,2);
  assert.equal(loaded.arrows,18);
  assert.equal(loaded.mana,80);
  storage.write(loaded);
  assert.equal(storage.read().coins,loaded.coins);
});

test('Ein volles Inventar legt eine neue Waffe zurück und zerlegt nur Duplikate',()=>{
  const profile=defaultProfile();
  profile.unlocked=Object.keys(weapons).filter(id=>id!=='fists').slice(0,12);
  const world=Object.create(World.prototype);
  world.game={profile,active:true,ui:{menuType:'bag'},audio:{play(){}},saveProfile(){}};
  const id='reaperscythe';
  world.grantItem(id,2);
  assert.equal(profile.unlocked.length,12);
  assert.deepEqual(profile.weaponOverflow,[id]);
  assert.equal(profile.materials.shards,3);
  assert.equal(world.claimOverflowWeapon(id),false);
  profile.unlocked.pop();
  assert.equal(world.claimOverflowWeapon(id),true);
  assert.ok(profile.unlocked.includes(id));
  assert.deepEqual(profile.weaponOverflow,[]);
});

test('Exkalibur und die Sense des Todes haben die höchsten Kampfwerte',()=>{
  const profile={...defaultProfile(),unlocked:Object.keys(weapons)};
  assert.deepEqual(playtestWeaponRanking(profile).slice(0,2).map(item=>item.id),['excalibur','reaperscythe']);
});

test('Blackjack behandelt Asse, Blackjack und Auszahlung korrekt',()=>{
  const hand=(...ranks)=>ranks.map(rank=>({rank,suit:'♠'}));
  assert.equal(casinoDeck().length,52);
  assert.equal(blackjackValue(hand('A','A','9')),21);
  assert.equal(blackjackResult({player:hand('A','K'),dealer:hand('9','9')}),25);
  assert.equal(blackjackResult({player:hand('10','Q','2'),dealer:hand('9','9')}),0);
  assert.equal(blackjackResult({player:hand('10','Q'),dealer:hand('10','J')}),10);
  assert.equal(rouletteColor(0),'green');
  assert.equal(rouletteColor(32),'red');
});

test('Armschlag löst erst nach Warnzeit aus und trifft dasselbe Ziel höchstens einmal',()=>{
  const actor={x:4,y:0,hp:100};
  const hits=[];
  const game={audio:{play(){}},combat:{defenders:()=>[actor],enemyHit:(victim,damage)=>hits.push([victim,damage])}};
  const finale=new EyeFinale(game);
  finale.armSweep={source:{hp:30},origin:{x:0,y:0},angle:0,age:0,hit:new Set()};
  finale.updateSweep(1.26);
  assert.equal(hits.length,0);
  assert.ok(finale.sweepRisk(actor).remaining>.2);
  for(let i=0;i<60;i++) finale.updateSweep(.02);
  assert.deepEqual(hits,[[actor,59]]);
  assert.equal(finale.armSweep,null);
});

test('Die Höhlen der Tiefe lassen Eingang, Schrein, Schätze, Gegner und Ausgänge erreichbar',async()=>{
  const { caveOpen } = await import('../src/world/cave.js');
  for(const [index,area] of areas.entries()){
    if(!area.depth) continue;
    const goals=[area.shrine,...area.sites,...area.encounter,...area.treasure.flatMap(t=>[t,{x:t.x+1.29,y:t.y+.98}]),
      ...routes[index].map(exit=>({x:exit.x-exit.dx*.84,y:exit.y-exit.dy*.84}))];
    const step=.3,cell=p=>Math.round((p.x+14.5)/step)+','+Math.round((p.y+14.5)/step);
    const start=[Math.round((area.entry.x+14.5)/step),Math.round((area.entry.y+14.5)/step)];
    const seen=new Set([start+'']),queue=[start];
    while(queue.length){
      const [c,r]=queue.pop();
      for(const [dc,dr] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const next=[c+dc,r+dr];
        if(seen.has(next+'') || !caveOpen(area.id,-14.5+next[0]*step,-14.5+next[1]*step)) continue;
        seen.add(next+'');queue.push(next);
      }
    }
    for(const goal of goals) assert.ok(seen.has(cell(goal)),area.id+' '+goal.x+','+goal.y);
  }
});
