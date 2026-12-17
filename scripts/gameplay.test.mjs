import assert from 'node:assert/strict';
import test from 'node:test';
import { activeArmorSet, areas, beforeEyeAreas, beforeEyeBosses, bossRooms, limitPotionStock, routes, weapons } from '../src/data.js';
import { blackjackResult, blackjackValue, casinoDeck, rouletteColor } from '../src/casino.js';
import { EyeFinale } from '../src/eye-finale.js';
import { playtestNavigation } from '../src/playtest-navigation.js';
import { playtestWeaponRanking } from '../src/playtest-state.js';
import { defaultProfile, SaveStore } from '../src/save-store.js';
import { World } from '../src/world.js';

test('Weltwege sind beidseitig und der Start hat genau einen Ausgang',()=>{
  assert.equal(routes[0].length,1);
  assert.equal(areas[routes[0][0].index].id,'ford');
  for(const [index,exits] of routes.entries()){
    for(const exit of exits) assert.ok(routes[exit.index].some(link=>link.index===index));
  }
  assert.ok(!beforeEyeAreas.includes('casino')&&!beforeEyeBosses.includes('reaper'));
});

test('Weg zur Herzkammer beginnt auf der richtigen Seite der Arenawand',()=>{
  const room=bossRooms.sanctum;
  const world={
    game:{profile:{discoveries:[],shortcuts:[]},combat:{eyeFinale:{covers:()=>false}}},
    arena:()=>room,
    blocked(x,y){return World.prototype.arenaWall.call(this,x,y);}
  };
  const navigate=playtestNavigation(world,{x:-2.03,y:-2.83});
  const route=navigate({x:-1.7,y:-8.81},.84);
  assert.ok(route.reachable);
  assert.ok(route.step.x>room.bounds[0],JSON.stringify(route.step));
});

test('Das Kolossfinale setzt Spieler und Begleiter aus wiederkehrenden Hindernissen',()=>{
  const room=bossRooms.sanctum;
  const player={x:4.06,y:-3.5,elevation:0};
  const companion={x:1.71,y:-4.41,elevation:0};
  const game={player,combat:{companion:{actor:companion}},area:()=>({id:'sanctum'})};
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
  assert.ok(routes[town].some(exit=>exit.index===city && exit.dy===-1));
  assert.ok(routes[city].some(exit=>exit.index===town && exit.dy===1));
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
