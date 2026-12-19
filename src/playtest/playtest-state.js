import { endgameUnlocked, upgradePrices, smithUpgradeCap, weaponGrade, weaponDamage, areas, armorItems, activeArmorSet, potionLimit, forgedWeapon, weapons, bossIndex, lootItemName, mapRadius, talents, routes, mistBridge, hollowWall, hotPassage, fordAmbushTiming, fordMillSluice } from '../config/data.js';
import { foundryFooting, huntAttackHits } from '../enemies/bestiary.js';
import { playtestNavigation } from './playtest-navigation.js';
import { queenAttackHits } from '../enemies/bosses/spider-queen.js';
import { chartSize, chartStep } from '../world/cartography.js';

const playtestRound=value=>Math.round(value*100)/100;
const playtestPoint=({x,y})=>({x:playtestRound(x),y:playtestRound(y)});

const playtestDirections=[
  ['ds',0],['s',Math.PI/4],['as',Math.PI/2],['a',3*Math.PI/4],
  ['aw',Math.PI],['w',-3*Math.PI/4],['dw',-Math.PI/2],['d',-Math.PI/4]
];

function playtestPassable(world,exit){
  if(!world.canAccessArea(areas[exit.index].id)) return false;
  if(!world.isShortcutLocked(exit)) return true;
  const {profile}=world.game;
  return Boolean(exit.shortcut && exit.canUnlock && !exit.requires?.some(id=>!profile.discoveries.includes(id)) &&
    (!exit.boss || profile.defeatedBosses.includes(exit.boss)));
}

export function playtestCoverage(game){
  const {world,profile}=game;
  const playable=areas;
  const open=playable.flatMap(area=>area.sites.filter(site=>!site.delivery && world.siteVisible(site) &&
    !profile.discoveries.includes(site.id)).map(site=>area.id+'/'+site.id));
  const loot=playable.flatMap(area=>(area.treasure??[]).map((chest,i)=>({...chest,id:area.id+'-'+(chest.id||i)}))
    .filter(chest=>!profile.collected.includes(chest.id) &&
      (!chest.requiresBoss || profile.defeatedBosses.includes(chest.requiresBoss)) &&
      (!chest.requiresDiscovery || profile.discoveries.includes(chest.requiresDiscovery))).map(chest=>chest.id));
  const bosses=Object.keys(bossIndex).filter(id=>!bossIndex[id].foe.sideBoss);
  return {areas:playable.filter(area=>profile.charted[area.id]?.length).length,areasTotal:playable.length,
    bosses:bosses.filter(id=>profile.defeatedBosses.includes(id)).length,bossesTotal:bosses.length,open,loot,
    missing:playable.filter(area=>!profile.charted[area.id]?.length).map(area=>area.id)};
}

const playtestSecrets=[
  {area:'gorge',id:mistBridge.discovery,clue:'gorge-bridge-hint',name:'Nebelsteg',ability:'pulse',
    x:mistBridge.start-.44,y:mistBridge.y},
  {area:'archive',id:hollowWall.discovery,clue:'archive-tapping',name:'Hohle Wand',ability:'pulse',
    x:hollowWall.x,y:hollowWall.y+1.5},
  {area:'slag',id:hotPassage.discovery,clue:'slag-hot-sign',name:'Kühlgang',ability:'ward',
    x:hotPassage.x,y:hotPassage.y-.28}
];

const playtestSurveyCatalog=[
  ...areas.flatMap(area=>area.sites.filter(site=>!site.delivery && !site.finale && !site.companion && !site.reflection &&
    !playtestSecrets.some(secret=>secret.id===site.id)).map(site=>({
      id:site.id,name:site.name,area:area.name,kind:'site'
    }))),
  ...playtestSecrets.map(entry=>({id:entry.id,name:entry.name,area:areas.find(area=>area.id===entry.area).name,
    clue:entry.clue,kind:'secret'})),
  ...areas.flatMap(area=>(area.treasure??[]).map((chest,i)=>({
    id:area.id+'-'+(chest.id||i),name:chest.randomLoot?'Zufallsbeute':Object.keys(chest.loot??{}).map(lootItemName).join(' · '),area:area.name,kind:'chest'
  })))
];

export function playtestExplorationReport(state,plan){
  if(plan.mode!=='explore') return undefined;
  const {seen,attempted}=plan.survey;
  return playtestSurveyCatalog.map(entry=>{
    const done=(entry.kind==='chest'?state.collected:state.discoveries).includes(entry.id);
    const noticed=seen.has(entry.id) || seen.has(entry.clue);
    const status=done?'done':attempted.has(entry.id)?'blocked':noticed?'noticed':'unseen';
    return {...entry,status};
  });
}

export function playtestWeaponValue(profile,id){
  const weapon=forgedWeapon(id,profile.forged?.[id],profile.weaponLevels?.[id]);
  if(!weapon) return 0;
  const strikes=weapon.strikes??[weapon];
  const edge=profile.talents.includes('edge')?1.2:1;
  const base=strikes.reduce((sum,strike)=>sum+Math.round(strike.damage*edge)*(weapon.tipBonus?(1+(weapon.tipBonus-1)*.45):1),0);
  const relic=weapon.relic;
  const extra=!relic?0:
    relic.kind==='wave'?relic.damage*.85:
    relic.kind==='storm'?relic.damage+relic.damage*.65*.5:
    relic.kind==='drain'?relic.damage*3+relic.healing*3*.6:
    relic.kind==='echo'?relic.damage*.3:0;
  const styled=weapon.style==='rapier'?5*.35:0;
  const heated=profile.talisman==='emberband' && weapon.style==='maul'?10*.3:0;
  const swing=base+extra+styled+heated;
  const reach=Math.min(...strikes.map(strike=>strike.reach??weapon.reach),relic?.kind==='wave'?weapon.reach+1:Infinity);
  const arc=Math.max(...strikes.map(strike=>strike.arc??weapon.arc??1.05));
  const perSecond=swing/weapon.duration;
  const perStamina=swing/weapon.cost;
  const posture=(weapon.postureBonus??1)*(weapon.style==='maul'?1.12:1);
  const guard=weapon.block?1+(1-weapon.block.damage)*.18:1;
  return Math.round((relic?1.35:1)*perSecond**.6*(perStamina*10)**.4*(.72+.28*Math.min(reach/2.4,1.25))*(.92+.08*Math.min(arc,1.6))*posture**.25*guard*10)/10;
}

export function playtestWeaponRanking(profile){
  return profile.unlocked.filter(id=>id!=='fists' && weapons[id] && (!weapons[id].ranged || profile.arrows>0))
    .map(id=>({id,value:playtestWeaponValue(profile,id)}))
    .sort((a,b)=>b.value-a.value);
}

export function readPlaytestState(game,ms=Math.round(game.time*1000)){
  const {world,player,profile,sceneRenderer}=game;
  const text=selector=>{
    const node=document.querySelector(selector);
    return node && !node.closest('[hidden]')?node.textContent.trim():'';
  };
  const enabled=selector=>[...document.querySelectorAll(selector)].filter(node=>!node.disabled&&!node.closest('[hidden]'));
  const options=attribute=>enabled('#menuContent ['+attribute+']').map(button=>button.getAttribute(attribute));
  const visible=(actor,reach=12)=>Math.hypot(actor.x-player.x,actor.y-player.y)<reach &&
    sceneRenderer.worldReveal.visibility(actor.x,actor.y)>.16;
  const navigation=playtestNavigation(world,player);
  const charted=new Set(profile.charted[game.area().id]??[]);
  const cell=value=>Math.max(0,Math.min(chartSize-1,Math.floor((value+mapRadius)/chartStep)));
  const seen=point=>[-1,0,1].some(dy=>[-1,0,1].some(dx=>{
    const column=cell(point.x)+dx,row=cell(point.y)+dy;
    return column>=0 && row>=0 && column<chartSize && row<chartSize && charted.has(row*chartSize+column);
  }));
  const target=(actor,radius)=>({...playtestPoint(actor),navigation:navigation(actor,radius)});
  const exitTarget=exit=>({
    ...target(exit,.84),destination:areas[exit.index].id,label:exit.label??areas[exit.index].name,
    locked:world.isShortcutLocked(exit),walk:!exit.shaft && !exit.finalGate && !exit.eyeGate && !exit.door,dx:exit.dx,dy:exit.dy
  });
  const siteTarget=site=>({...target(site),id:site.id,name:site.name,npc:Boolean(site.npc),shop:site.shop,bank:Boolean(site.bank),service:site.service,hole:site.hole,
    quest:site.delivery,casino:site.casino,healPrice:site.shop==='outfitter'?world.shopGoods(site)?.heal:undefined,
    blocked:site.weaponBoss && (!profile.defeatedBosses.includes(site.weaponBoss) ||
      weaponGrade(site.weaponReward)===6 && !endgameUnlocked(profile.defeatedBosses)) ||
      site.id===fordMillSluice.wheel && !profile.discoveries.includes(fordMillSluice.latch),companion:Boolean(site.companion),finale:Boolean(site.finale),known:profile.discoveries.includes(site.id)});
  const choices=slot=>[null,...profile.armorOwned.filter(id=>armorItems[id].slot===slot)];
  const armorValue=armor=>(armorItems[armor.head]?.guard??0)+(armorItems[armor.body]?.guard??0)+
    ({life:.22,stamina:.13,damage:.15,stock:profile.stock.heal+profile.reserve.heal>6?.19:.05,summoner:.24}[activeArmorSet(armor)]??0);
  const preferredArmor=choices('head').flatMap(head=>choices('body').map(body=>({head,body})))
    .reduce((best,armor)=>armorValue(armor)>armorValue(best)?armor:best,profile.armor);
  const bestArmor=Object.entries(preferredArmor)
    .filter(([slot,id])=>id && profile.armor[slot]!==id).map(([,id])=>id);
  const ranking=playtestWeaponRanking(profile);
  const current=playtestWeaponValue(profile,profile.weapon);
  const bestWeapon=ranking[0] && (ranking[0].value>current || game.equipped().ranged && !profile.arrows)
    ?ranking[0].id:profile.weapon;
  const goods=game.ui.menuType==='merchant' && game.ui.merchant?world.shopGoods(game.ui.merchant)??{}:{};
  const weaponOffers=Object.keys(goods).filter(id=>weapons[id] && !profile.unlocked.includes(id))
    .map(id=>({id,price:goods[id],value:playtestWeaponValue({...profile,unlocked:[...profile.unlocked,id]},id)}))
    .filter(offer=>offer.price<=profile.coins && offer.value>Math.max(current,ranking[0]?.value??0)*1.08)
    .sort((a,b)=>b.value-a.value);
  const level=profile.weaponLevels[profile.weapon]??0;
  const price=upgradePrices[level];
  const canUpgrade=level<smithUpgradeCap(profile.defeatedBosses) && price &&
    profile.coins>=price[0] && profile.materials[price[1]]>=price[2];
  const effectiveDamage=weaponDamage(game.equipped())*(profile.talents.includes('edge')?1.2:1)*
    (activeArmorSet(profile.armor)==='damage'?1.15:1);
  const hitsFor=veteran=>game.area().encounter.filter(foe=>!foe.boss && Boolean(foe.veteran || foe.elite)===veteran)
    .map(foe=>Math.ceil(Math.round(foe.hp*1.26)/Math.max(1,effectiveDamage)));
  const room=world.arena();
  const bossId=world.arenaFight??world.openFight;
  const fordApproach=world.fordApproach();
  const queen=world.spiderQueen;
  const queenActor=queen.actor;
  const queenApproach=queen.approach();
  const queenTell=queenActor?.intent;
  const queenZones=[...queen.fields,...(queenTell && queenTell.duration-queenTell.age<.52?[queenTell]:[])];
  const queenRisk=queenZones.find(zone=>queenAttackHits(zone,player));
  const queenDanger=queenRisk?{
    kind:'spiderQueen',attack:queenRisk.kind,safe:[1.55,2.4,3.55,4.7].flatMap(radius=>Array.from({length:16},(_,i)=>{
      const angle=i*Math.PI/8;
      return {x:player.x+Math.cos(angle)*radius,y:player.y+Math.sin(angle)*radius};
    })).filter(point=>Math.abs(point.x)<mapRadius-1 && Math.abs(point.y)<mapRadius-1 &&
      !world.blocked(point.x,point.y) && !queenZones.some(zone=>queenAttackHits(zone,point)))
      .slice(0,16).map(point=>target(point,.38))
  }:null;
  const arena=room && !profile.defeatedBosses.includes(room.boss) && game.foes.some(foe=>foe.bossId===room.boss || foe.eyeFinale)
    ?room:null;
  const entry=arena?(arena.side==='west'?{x:arena.bounds[0]+.71,y:arena.gate}:{x:arena.gate,y:arena.bounds[3]-.71}):null;
  const restStone=world.restStone();
  const nearbyChest=world.nearbyChest();
  const nearbySite=world.nearbySiteOrExit().site;
  const foyer=game.ui.menuType==='merchant'?game.ui.merchant:null;
  const companion=game.combat.companion.actor;
  const secret=playtestSecrets.find(entry=>entry.area===game.area().id);
  const clue=secret&&game.area().sites.find(site=>site.id===secret.clue);
  const search=clue&&target(clue,1.15);
  const echo=profile.echo?.area===game.area().id && visible(profile.echo)?profile.echo:null;
  const eye=game.combat.eyeEncounter.tell;
  const armSweep=game.combat.eyeFinale.sweepRisk(player);
  const dive=game.foes.find(foe=>foe.intent?.kind==='frostDive')?.intent;
  const eyeDanger=eye?.kind==='sanctuary' && Math.hypot(player.x-eye.target.x,player.y-eye.target.y)<=6.9?
    {kind:'eye',remaining:eye.charge-eye.age,safe:eye.shelters.map(point=>target(point,1.0))}:null;
  const beam=game.combat.eyeFinale.lasers.find(laser=>{
    if(laser.age<laser.charge*.42) return false;
    const c=Math.cos(laser.angle),s=Math.sin(laser.angle),dx=player.x-laser.source.x,dy=player.y-laser.source.y;
    return dx*c+dy*s>-.4 && Math.abs(dy*c-dx*s)<1.05;
  });
  const laserDanger=beam?{kind:'laser',remaining:beam.charge-beam.age,
    safe:[1,-1].map(side=>({x:player.x-Math.sin(beam.angle)*side*1.65,y:player.y+Math.cos(beam.angle)*side*1.65}))
      .filter(point=>world.insideArena(point,room,.4)).map(point=>target(point,.4))}:null;
  const diveDanger=dive && Math.hypot(player.x-dive.x,player.y-dive.y)<dive.radius+.2?{
    kind:'frostDive',remaining:dive.duration-dive.age,
    safe:Array.from({length:12},(_,i)=>{
      const angle=Math.PI*i/6, radius=dive.radius+.83;
      return {x:dive.x+Math.cos(angle)*radius,y:dive.y+Math.sin(angle)*radius};
    }).filter(point=>world.insideArena(point,room,.36)).map(point=>target(point,.40))
  }:null;
  const founder=game.foes.find(foe=>foe.kind==='founder' && foe.hp>0 && world.sameCombatSpace(foe));
  const heated=founder?.foundryAge!==undefined;
  const banks=heated?foundryFooting(player).filter(point=>world.insideArena(point,room,.25)):[];
  const intent=founder?.intent;
  const remaining=intent?intent.duration-intent.age:0;
  let founderDanger=null;
  if(intent && remaining<.70 && !banks.length){
    const hits=huntAttackHits(intent,player,.18);
    const safe=hits?[1,1.65,2.35,3.05].flatMap(radius=>Array.from({length:12},(_,i)=>{
      const angle=Math.PI*i/6;
      return {x:player.x+Math.cos(angle)*radius,y:player.y+Math.sin(angle)*radius};
    })).filter(point=>world.insideArena(point,room,.3) && !huntAttackHits(intent,point,.23) &&
      (!heated || !foundryFooting(point).length)).slice(0,8):[player];
    if(safe.length) founderDanger={kind:'founderSwing',remaining,safe:safe.map(point=>target(point,.25))};
  }
  const foundryDanger=banks.length?{kind:'foundry',safe:banks.map(point=>target(point,.3))}:founderDanger;
  const markedFoe=game.foes.find(foe=>foe.intent && ['rootwarden','sluicewarden'].includes(foe.kind) &&
    foe.hp>0 && world.sameCombatSpace(foe));
  const marked=markedFoe?.intent;
  const markedDanger=marked && marked.duration-marked.age<(marked.move==='wave'?1:.76) && huntAttackHits(marked,player,.15)?{
    kind:'markedAttack',attack:marked.name,remaining:marked.duration-marked.age,
    safe:[1.25,2,2.7,3.55].flatMap(radius=>Array.from({length:16},(_,i)=>{
      const angle=i*Math.PI/8;
      return {x:player.x+Math.cos(angle)*radius,y:player.y+Math.sin(angle)*radius};
    })).filter(point=>world.insideArena(point,room,.38) && !world.blocked(point.x,point.y) &&
      !huntAttackHits(marked,point,.30)).map(point=>target(point,.28)).filter(point=>point.navigation.reachable).slice(0,12)
  }:null;
  return {
    ms,active:game.active,area:game.area().id,region:game.area().name,enteringDepth:Boolean(world.holePassage),
    menu:game.ui.menuType,result:text('#resultTitle'),fatalAttack:game.combat.playerDeath?.attack,
    player:{...playtestPoint(player),hp:playtestRound(player.hp),hpMax:game.maxLife(),stamina:playtestRound(game.stamina),
      staminaMax:game.maxEnergy(),mana:playtestRound(game.mana),aim:playtestRound(game.aim),recovery:playtestRound(Math.max(game.attack,game.roll)),
      potion:Boolean(game.combat.usingItem),recipient:game.combat.usingItem?.recipient},
    weapon:{id:profile.weapon,name:game.equipped().name,reach:game.equipped().reach,cost:game.equipped().cost,damage:game.equipped().damage,totalDamage:weaponDamage(game.equipped()),grade:weaponGrade(profile.weapon),level,ranged:Boolean(game.equipped().ranged),
      shield:Boolean(game.equipped().block)},
    armor:{...profile.armor},wardrobe:{...profile.wardrobe},wardrobeOwned:[...profile.wardrobeOwned],armorOwned:[...profile.armorOwned],upgrades:{armor:bestArmor,weapon:bestWeapon,weaponValue:current,weaponOffers:weaponOffers.map(offer=>offer.id),canUpgrade:Boolean(canUpgrade)},
    estimatedHits:{normal:hitsFor(false),elite:hitsFor(true)},
    coins:profile.coins,bankBalance:profile.bankBalance,bandit:{stolen:world.bandits.stolen,recovered:world.bandits.recovered,active:Boolean(game.foes.some(foe=>foe.kind==='bandit'&&foe.hp>0))},
    materials:{...profile.materials},arrows:game.combat.availableArrows(),weaponCount:profile.unlocked.length,points:profile.points,talents:[...profile.talents],abilities:{...game.combat.cooldowns},
    ward:game.combat.wardTime>0,stock:{...profile.stock},potion:profile.potion,healing:profile.stock.heal,
    healingLimit:potionLimit(profile.armor),healingReserve:profile.reserve.heal,
    barTime:Math.max(0,(game.barBuff?.until??0)-game.time),
    shrine:{...target(game.area().shrine),active:profile.shrines.includes(game.area().id),
      checkpoint:profile.checkpoint===game.area().id},
    exits:world.exits().filter(exit=>playtestPassable(world,exit) && seen(exit)).map(exitTarget),
    regionLinks:Object.fromEntries(areas.map((area,i)=>[area.id,routes[i].filter(exit=>playtestPassable(world,exit))
      .map(exit=>areas[exit.index].id)])),
    bearings:world.exits().filter(exit=>playtestPassable(world,exit) && !seen(exit)).map(exitTarget),
    frontier:Array.from({length:chartSize**2},(_,cell)=>cell).filter(cell=>!charted.has(cell))
      .map(cell=>({x:(cell%chartSize+.5)*chartStep-mapRadius,y:(Math.floor(cell/chartSize)+.5)*chartStep-mapRadius,id:'nebel-'+cell}))
      .map(point=>({...point,navigation:navigation(point,.9)})).filter(point=>point.navigation.reachable),
    chests:world.chests.filter(chest=>chest.state!=='empty' && world.chestVisible(chest) &&
      (!chest.requiresBoss || profile.defeatedBosses.includes(chest.requiresBoss)) && visible(chest))
      .map(chest=>({...target({x:chest.x+.52,y:chest.y+.37},1.20),id:chest.id,state:chest.state})),
    sites:game.area().sites.filter(site=>world.siteVisible(site) && (site.casino || visible(site))).map(siteTarget),
    storySites:game.area().sites.filter(site=>world.siteVisible(site) &&
      (site.delivery || site.companion || site.npc || site.bank || site.hole || site.service || site.finale || site.signal || site.reflection ||
       ['cistern-ledger','cistern-drain','gorge-reaper-grave'].includes(site.id))).map(siteTarget),
    pet:companion?{...playtestPoint(companion),hp:companion.hp,maxHp:companion.maxHp}:null,
    echo:echo?{...target(echo),id:'xp-echo',xp:echo.xp,coins:echo.coins??0}:null,
    arena:arena?{...target(entry),id:arena.boss,name:arena.name,inside:world.arenaFight===arena.boss || world.insideArena(player,arena),
      boss:bossIndex[arena.boss].foe.name}:null,
    bossFight:bossId?{id:bossId,boss:bossIndex[bossId]?.foe.name??bossId}:null,
    bossArrival:Boolean(world.arrivalFocus() || game.combat.eyeFinale.stage==='rise'),
    fordApproach:fordApproach?{...target(fordApproach,.32),id:'ford-approach'}:null,
    fordEmerging:Boolean(world.fordAmbush && game.time-world.fordAmbush.started<fordAmbushTiming.ready),
    queenApproach:queenApproach?{...target(queenApproach,.42),id:queenApproach.id}:null,
    queenEmerging:queenActor?.phase==='assemble',
    finaleFading:game.combat.eyeFinale.stage==='fade',
    danger:armSweep?{kind:'armSweep',...armSweep,safe:[]}:eyeDanger??diveDanger??laserDanger??foundryDanger??markedDanger??queenDanger,
    bossRest:restStone?{...target(restStone,1.05),id:'rest-'+restStone.boss,active:profile.bossRest===restStone.boss}:null,
    secrets:[...playtestSecrets.filter(entry=>profile.discoveries.includes(entry.id)).map(entry=>entry.name),
      ...(profile.discoveries.includes(fordMillSluice.wheel)?['Mühlenpfad in der Furt']:[])],
    secret:secret?{...secret,...target(secret,.43),known:profile.discoveries.includes(secret.id),
      clueRead:profile.discoveries.includes(secret.clue),search,inside:secret.ability==='ward'&&world.insidePocket(hotPassage,player),
      cooldown:game.combat.cooldowns[secret.ability]}:null,
    nearby:{chest:nearbyChest?.id,site:nearbySite?.id,shrine:Boolean(world.nearbyShrine()),
      bossRest:Boolean(world.nearbyRestStone()),echo:Boolean(world.nearbyEcho())},
    foes:game.foes.filter(foe=>foe.hp>0 && !foe.emerging && !['burst','brood'].includes(foe.phase) &&
      world.sameCombatSpace(foe) && visible(foe,9))
      .map(foe=>({...playtestPoint(foe),hp:foe.hp,boss:foe.name??null,ready:Boolean(foe.alert),
        bandit:foe.kind==='bandit'?{mode:foe.banditMode,stolenCoins:foe.stolenCoins,shadowPhase:foe.shadowPhase??null}:undefined,
        windup:playtestRound(foe.intent?foe.intent.duration-foe.intent.age:foe.windup??0),
        attack:foe.intent?.name,
        opening:playtestRound(foe.opening??0),recovery:playtestRound(Math.max(0,foe.recovery??0)),
        queenLegs:foe===queenActor && foe.phase==='legs'?queen.legSpots(foe).map(({x,y,index,hp})=>({x,y,index,hp})):undefined,
        lunge:Boolean(foe.lunge),hand:foe.eyeFinale?.startsWith('hand')??false,shielded:Boolean(foe.eyeFinale && foe.hop)})),
    directions:playtestDirections.map(([keys,angle])=>({
      keys,angle,free:[.16,.33,.51].every(step=>!world.blocked(player.x+Math.cos(angle)*step,player.y+Math.sin(angle)*step))
    })),
    menuOptions:{
      merchant:foyer?.id,loading:Boolean(document.querySelector('.merchant-catalog[data-loading]')),tabs:options('data-tab'),trades:options('data-trade-item'),
      forge:options('data-forge'),bank:options('data-bank-action'),wardrobeBuy:options('data-wardrobe-buy'),wardrobeEquip:options('data-wardrobe-equip'),
      selectedTab:document.querySelector('#menuContent [data-tab][aria-pressed=true]')?.dataset.tab,
      casino:options('data-casino-action'),casinoStakes:options('data-casino-stake'),quests:options('data-delivery-action'),items:options('data-inventory-item'),skills:options('data-skill'),
      equip:Boolean(enabled('#menuContent [data-action="equip"]').length),
      selected:document.querySelector('#menuContent [data-inventory-item][data-equipped]')?.dataset.inventoryItem,
      dialogue:foyer
        ?[...document.querySelectorAll('#menuContent > p')].map(p=>p.textContent.trim()).filter(Boolean):[]
    },
    delivery:profile.delivery,ending:profile.ending?.choice,discoveries:[...profile.discoveries],
    eyeGate:world.eyePrerequisites(),
    loot:[...document.querySelectorAll('#findPreview:not([hidden]) figcaption')].map(node=>node.textContent.trim()).join(' · '),
    collected:[...profile.collected],
    prompt:text('#interact'),notice:text('#notice'),goal:text('#beginnerGoal'),mapLabel:text('#menuTitle'),
    charted:(profile.charted[game.area().id]??[]).length,known:profile.discoveries.length,
    defeated:[...profile.defeatedBosses],
    coverage:playtestCoverage(game)
  };
}

export function playtestConsequences(before,after,action){
  const events=[];
  const describe=(type,message,detail={})=>events.push({type,message,...detail});
  if(before.bandit.stolen<after.bandit.stolen)
    describe('bandit-theft','Bandit hat '+(after.bandit.stolen-before.bandit.stolen)+' Taler gestohlen',{coins:after.bandit.stolen-before.bandit.stolen});
  if(before.bandit.recovered<after.bandit.recovered)
    describe('bandit-recovered','Gestohlene Taler zurückgeholt',{coins:after.bandit.recovered-before.bandit.recovered});
  for(const [id,title] of [['heal','Heiltrank'],['focus','Ausdauertrank'],['mana','Manatrank']]){
    if(before.stock[id]>after.stock[id] && before.area===after.area && !action.click){
      const life=Math.max(0,Math.round(after.player.hp-before.player.hp));
      const companion=before.player.recipient==='companion';
      describe('potion',title+(companion?' für den Kohlenfuchs':'')+' verbraucht',{item:id,life,stock:after.stock[id],recipient:companion?'companion':'player'});
    }
  }
  if(before.echo && !after.echo && action.interaction==='echo') describe('loot',[before.echo.xp?before.echo.xp+' XP':'',before.echo.coins?before.echo.coins+' Taler':''].filter(Boolean).join(' und ')+' geborgen');
  if(!before.pet && after.pet) describe('companion','Kohlenfuchs hat sich dem Agenten angeschlossen');
  if(action.interaction==='shrine' && after.player.hp>before.player.hp)
    describe('rest','Am Rastschrein geheilt',{life:Math.round(after.player.hp-before.player.hp)});
  if(action.interaction==='secret' && !before.discoveries.includes(action.target) && after.discoveries.includes(action.target))
    describe('secret',action.name+' · Zugang geöffnet',{target:action.target});
  for(const item of after.collected.filter(id=>!before.collected.includes(id))) describe('loot',after.loot||'Beute eingesammelt',{item});
  if(action.interaction==='talk' && (after.menuOptions.merchant || after.known>before.known || after.delivery!==before.delivery)){
    const lines=after.menuOptions.dialogue.length?after.menuOptions.dialogue:
      [after.notice].filter(line=>line&&line!==before.notice);
    describe('dialogue',action.name,{speaker:action.target,lines});
  }
  if(action.interaction==='casino') describe('casino',action.name,{coins:after.coins});
  if(action.interaction==='boss-rest' && after.bossRest?.active && !before.bossRest?.active)
    describe('rest','Boss-Raststein aktiviert',{boss:after.bossRest.id});
  if(action.interaction==='forge' && after.weapon.level>before.weapon.level)
    describe('forge',after.weapon.name+' auf +'+after.weapon.level+' aufgewertet',{level:after.weapon.level,price:before.coins-after.coins});
  if(before.arrows>after.arrows && action.keys.includes('j'))
    describe('ranged','Pfeil abgefeuert',{arrows:after.arrows});
  if(action.interaction==='bank' && before.bankBalance!==after.bankBalance)
    describe('bank',action.name,{coins:after.coins,balance:after.bankBalance});
  if(action.interaction==='shop' && after.coins<before.coins)
    describe('purchase',lootItemName(action.target)+' gekauft',{price:before.coins-after.coins});
  if(after.delivery!==before.delivery){
    const progress={search:'Suche angenommen',trace:'Spuren gefunden',found:'Warenballen geborgen',
      returned:'Warenballen zurückgegeben',kept:'Warenballen behalten'};
    describe('quest','Maras Lieferung · '+(progress[after.delivery]??after.delivery),{lines:after.menuOptions.dialogue});
  }
  for(const talent of after.talents.filter(id=>!before.talents.includes(id)))
    describe('talent',talents[talent].name+' gelernt',{talent});
  if(after.weapon.id!==before.weapon.id) describe('equip',after.weapon.name+' ausgerüstet · Kampfwert '+before.upgrades.weaponValue+' → '+after.upgrades.weaponValue);
  for(const id of Object.values(after.armor).filter(id=>id&&!Object.values(before.armor).includes(id)))
    describe('equip',lootItemName(id)+' angelegt');
  for(const boss of after.defeated.filter(id=>!before.defeated.includes(id)))
    describe('boss',bossIndex[boss]?.foe.name+' besiegt',{boss});
  if(after.ending && !before.ending) describe('ending',after.ending==='share'?
    'Das Licht nach Kesselstadt geleitet':'Das Restlicht freigegeben',{choice:after.ending});
  return events;
}

export function playtestLogState(state){
  const {ms,active,area,region,menu,player,weapon,armor,stock,coins,bandit,points,shrine,foes,delivery,ending,pet,echo,
    prompt,notice,goal,charted,known,defeated,fatalAttack,secrets,bossFight,bossArrival}=state;
  return {ms,active,area,region,menu,player,weapon,armor,stock,coins,bandit,points,shrine,foes,delivery,ending,pet,echo,
    prompt,notice,goal,charted,known,defeated,fatalAttack,secrets,arenaBoss:bossFight?.boss??null,bossFight,bossArrival};
}
