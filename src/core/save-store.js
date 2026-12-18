import { combatSupplies, supplyStock, wardrobeItems, armorDyes, slotPrices, areas, armorItems, bossEquipment, bossIndex, companionMaxLife, deliveryStages, endings, forgePaths, keepsakes, potions, limitPotionStock, talismans, talents, weapons, normalizeWeaponLoadout, materials, maxMana, weaponDismantleValue, weaponSaleValue } from "../config/data.js";
import { loadChart, loadMapNotes } from "../world/cartography.js";

const defaultAudio={master:65,music:36,effects:75};

export const defaultProfile = ()=>({
  playerName:'',audio:{...defaultAudio},
  area:0,points:0,weapon:'blade',potion:'heal',
  unlocked:['blade'],weaponOverflow:[],wardrobe:{hat:null,cape:null},wardrobeOwned:[],extraWeaponSlots:0,respecs:0,armorDye:null,stock:{heal:1,focus:1,mana:0},talents:[],collected:[],cleared:[],
  armorOwned:['starter'],armor:{head:null,body:'starter'},offhand:null,machineRoll:null,
  runCleared:[],claimedLoot:[],chestLoot:{},level:1,xp:0,checkpoint:null,bossRest:null,reserve:{heal:0,focus:0,mana:0},chartVersion:2,
  echo:null,shortcuts:[],defeatedBosses:[],discoveries:[],charted:{},companion:false,
  companionHp:companionMaxLife,summonLife:{wisp:58,boneHound:90},prints:[],coins:0,bankBalance:0,supplies:supplyStock(),ammoType:null,scratchPrize:null,fortuneHints:[],effectStrength:80,
  delivery:'idle',forgeCores:0,forged:{},weaponLevels:{},materials:Object.fromEntries(Object.keys(materials).map(id=>[id,0])),mana:maxMana,arrows:0,mapNotes:{},pinnedHints:[],
  shrines:[],bossMemories:{},memoryTimes:{},ending:null,runTiming:null,
  homecoming:{started:false,wagon:0,moving:false,lamps:[],completed:false},
  talismanOwned:[],talisman:null,difficulty:'normal'
});

const saveKey = 'nullschrein-progress-v1';
const activeSlotKey='codesoul-active-slot-v1';
const adminSaveKey='codesoul-admin-progress-v1';
export const slotNumbers=[1,2,3];
const slotKey=slot=>slot===1?saveKey:saveKey+'-slot-'+slot;
const safeInt=(value,fallback,max=1000000)=>Number.isSafeInteger(value)?Math.min(max,Math.max(0,value)):fallback;
const validList=(value,collection)=>Array.isArray(value)?[...new Set(value.filter(id=>Object.hasOwn(collection,id)))]:[];
const chestIds=new Set(areas.flatMap(area=>area.treasure.map((chest,index)=>area.id+'-'+(chest.id||index))));
const loadChestLoot=saved=>{
  if(!saved || typeof saved!=='object' || Array.isArray(saved)) return {};
  return Object.fromEntries(Object.entries(saved).flatMap(([id,loot])=>{
    if(!chestIds.has(id) || !loot || typeof loot!=='object' || Array.isArray(loot)) return [];
    const items=Object.entries(loot).filter(([item,count])=>
      Number.isSafeInteger(count) && count>0 &&
      (['coins','sigil','arrows'].includes(item) ||
        [weapons,armorItems,potions,materials,combatSupplies].some(collection=>Object.hasOwn(collection,item))));
    return items.length?[[id,Object.fromEntries(items.map(([item,count])=>[item,safeInt(count,0)]))]]:[];
  }));
};

function loadRunTiming(timing,defeatedBosses){
  const start=timing?.start;
  if(!Number.isSafeInteger(start) || start<=0) return null;
  const finish=timing.finish;
  if(!defeatedBosses.includes('eye-keeper')) return {start,finish:null};
  return Number.isSafeInteger(finish) && finish>=start?{start,finish}:null;
}


function loadBossEquipment(snapshot){
  if(!snapshot || !Object.hasOwn(weapons,snapshot.weapon)) return null;
  const armor=Object.fromEntries(['head','body'].map(slot=>[slot,
    armorItems[snapshot.armor?.[slot]]?.slot===slot?snapshot.armor[slot]:null]));
  const offhand=Object.hasOwn(weapons,snapshot.offhand) && !weapons[snapshot.offhand].block && snapshot.offhand!=='fists' &&
    snapshot.weapon!==snapshot.offhand?snapshot.offhand:null;
  return bossEquipment({weapon:snapshot.weapon,offhand,armor,forged:snapshot.forged??{},talisman:snapshot.talisman,weaponLevels:Object.fromEntries([snapshot.weapon,offhand].filter(Boolean).map(id=>[id,safeInt(snapshot.weaponLevels?.[id],0,10)]))});
}

function decodeProfile(stored){
    try{
      if(!stored || !Array.isArray(stored.unlocked) || !Array.isArray(stored.talents) ||
         !Array.isArray(stored.collected)) return null;
      const {armorRoll,...saved}=stored;
      const echo=saved.echo;
      const clears=Array.isArray(saved.runCleared)?saved.runCleared:
        Array.isArray(saved.cleared)?saved.cleared:[];
      const legacyArmor=armorRoll===undefined && saved.machineRoll===undefined;
      const previousRoll=['lost','kept','won'].includes(armorRoll)?
        {outcome:armorRoll,stake:'starter',prize:armorRoll==='won'?{id:'jackpot',count:1}:null}:null;
      const owned=validList(saved.armorOwned,armorItems);
      const ownedWeapons=saved.unlocked.filter(id=>id!=='fists' && Object.hasOwn(weapons,id));
      const unlocked=[...new Set(ownedWeapons)];
      const duplicates=ownedWeapons.filter((id,i)=>ownedWeapons.indexOf(id)!==i);
      const supplies=Object.fromEntries(Object.keys(materials).map(id=>[id,safeInt(saved.materials?.[id],0)]));
      supplies.shards+=duplicates.reduce((sum,id)=>sum+weaponDismantleValue(id),0);
      const defeatedBosses=Array.isArray(saved.defeatedBosses)?saved.defeatedBosses:
        clears.includes('sanctum')?['eye-keeper']:[];
      const discoveries=Array.isArray(saved.discoveries)?
        saved.discoveries.filter(id=>areas.some(area=>area.sites?.some(site=>site.id===id))):[];
      const unlockedMemories=[...new Set(defeatedBosses.filter(id=>Object.hasOwn(bossIndex,id)))];
      const ending=saved.ending;
      const validEnding=ending && Object.hasOwn(endings,ending.choice) && defeatedBosses.includes('eye-keeper');
      const home=saved.homecoming;
      const stock=Object.fromEntries(Object.keys(potions).map(id=>[id,safeInt(saved.stock?.[id],id==='mana'?0:1)]));
      const talismanOwned=validList(saved.talismanOwned,talismans);
      const armor=Object.fromEntries(['head','body'].map(slot=>[slot,
        Object.hasOwn(armorItems,saved.armor?.[slot]) && armorItems[saved.armor[slot]].slot===slot
          && owned.includes(saved.armor[slot])?saved.armor[slot]:slot==='body'&&legacyArmor&&!saved.armor?.body?'starter':null]));
      const roll=saved.machineRoll??previousRoll;
      const knownItem=id=>['coins','arrows'].includes(id) || [weapons,armorItems,potions,materials].some(items=>Object.hasOwn(items,id));
      const goodRoll=roll && ['lost','kept','won'].includes(roll.outcome) && knownItem(roll.stake) &&
        (roll.outcome!=='won' || knownItem(roll.prize?.id));

      const shortcuts=Array.isArray(saved.shortcuts)?saved.shortcuts:[];
      const migratedShortcuts=[...new Set(shortcuts.flatMap(id=>id==='sluice'?['eye-gate']:
        id==='slag-pass'?[id,'service-shaft']:[id]))];
      const checkpoint=saved.bossRest==='eye-keeper' && saved.checkpoint==='sanctum'?'heart':saved.checkpoint;
      const wardrobeOwned=validList(saved.wardrobeOwned,wardrobeItems);
      const wardrobe=Object.fromEntries(['hat','cape'].map(slot=>{
        const item=saved.wardrobe?.[slot];
        return [slot,wardrobeOwned.includes(item) && wardrobeItems[item].slot===slot?item:null];
      }));
      const profile=normalizeWeaponLoadout({
        ...defaultProfile(),...saved,
        chestLoot:loadChestLoot(saved.chestLoot),
        playerName:typeof saved.playerName==='string'?saved.playerName.trim().slice(0,24):'',
        audio:Object.fromEntries(Object.entries(defaultAudio).map(([id,fallback])=>{
          const value=saved.audio?.[id];
          return [id,Number.isFinite(value)?Math.max(0,Math.min(100,value)):fallback];
        })),
        wardrobe,wardrobeOwned,
        extraWeaponSlots:safeInt(saved.extraWeaponSlots,0,slotPrices.length),
        respecs:safeInt(saved.respecs,0),
        armorDye:Object.hasOwn(armorDyes,saved.armorDye)?saved.armorDye:null,
        unlocked,weaponOverflow:validList(saved.weaponOverflow,weapons).filter(id=>id!=='fists' && !unlocked.includes(id)),
        stock,armor,reserve:Object.fromEntries(Object.keys(potions).map(id=>[id,safeInt(saved.reserve?.[id],0)])),
        bossRest:Object.hasOwn(bossIndex,saved.bossRest) &&
          areas[bossIndex[saved.bossRest].index].id===checkpoint?saved.bossRest:null,
        talents:validList(saved.talents,talents),talismanOwned,
        talisman:talismanOwned.includes(saved.talisman)?saved.talisman:null,
        potion:Object.hasOwn(potions,saved.potion)?saved.potion:'heal',
        xp:safeInt(saved.xp,0),level:Math.max(1,safeInt(saved.level,1,100000)),points:safeInt(saved.points,0),
        armorOwned:legacyArmor?[...new Set([...owned,'starter'])]:owned,
        machineRoll:goodRoll?roll:null,
        echo:echo && areas.some(area=>area.id===echo.area) &&
          Number.isFinite(echo.x) && Number.isFinite(echo.y) &&
          (safeInt(echo.xp,0)>0 || safeInt(echo.coins,0,Number.MAX_SAFE_INTEGER)>0)
          ?{area:echo.area,x:echo.x,y:echo.y,xp:safeInt(echo.xp,0),coins:safeInt(echo.coins,0,Number.MAX_SAFE_INTEGER)}:null,
        supplies:Object.fromEntries(Object.keys(combatSupplies).map(id=>[id,safeInt(saved.supplies?.[id],0,99)])),
        ammoType:combatSupplies[saved.ammoType]?.ammo?saved.ammoType:null,
        bankBalance:safeInt(saved.bankBalance,0,Number.MAX_SAFE_INTEGER),
        scratchPrize:[0,20,45,280].includes(saved.scratchPrize)?saved.scratchPrize:null,
        fortuneHints:[...new Set((Array.isArray(saved.fortuneHints)?saved.fortuneHints:[])
          .filter(id=>id==='loot' || Object.hasOwn(bossIndex,id)))],
        discoveries,
        charted:loadChart(saved.charted,saved.chartVersion??1),chartVersion:2,
        shortcuts:migratedShortcuts,
        companion:saved.companion===true,
        summonLife:{wisp:safeInt(saved.summonLife?.wisp,58,58),boneHound:safeInt(saved.summonLife?.boneHound,90,90)},
        companionHp:Number.isFinite(saved.companionHp)?Math.max(0,Math.min(companionMaxLife,saved.companionHp)):companionMaxLife,
        coins:Math.min(Number.MAX_SAFE_INTEGER,safeInt(saved.coins,0,Number.MAX_SAFE_INTEGER)+duplicates.reduce((sum,id)=>sum+weaponSaleValue(id),0)),
        materials:supplies,arrows:safeInt(saved.arrows,unlocked.some(id=>weapons[id].ranged)?18:0,999),
        mana:Number.isFinite(saved.mana)?Math.max(0,Math.min(maxMana,saved.mana)):maxMana,
        weaponLevels:Object.fromEntries(unlocked.map(id=>[id,safeInt(saved.weaponLevels?.[id],0,10)])),
        prints:Array.isArray(saved.prints)?[...new Set(saved.prints.filter(id=>Object.hasOwn(keepsakes,id)))]:[],
        defeatedBosses,
        runTiming:loadRunTiming(saved.runTiming,defeatedBosses),
        ending:validEnding?
          {choice:ending.choice,delivery:deliveryStages.includes(ending.delivery)?ending.delivery:'idle',
            names:ending.names===true,coolant:ending.coolant===true}:null,
        homecoming:validEnding && home?{started:home.started===true,wagon:safeInt(home.wagon,0,3),
          moving:home.moving===true,lamps:Array.isArray(home.lamps)?[...new Set(home.lamps.filter(id=>[0,1,2].includes(id)))]:[],
          completed:home.completed===true}:defaultProfile().homecoming,
        shrines:areas.map(area=>area.id).filter(id=>id===checkpoint ||
          Array.isArray(saved.shrines) && saved.shrines.includes(id)),
        bossMemories:Object.fromEntries(unlockedMemories.map(id=>[id,loadBossEquipment(saved.bossMemories?.[id])])
          .filter(([,gear])=>gear)),
        memoryTimes:Object.fromEntries(unlockedMemories.map(id=>[id,saved.memoryTimes?.[id]])
          .filter(([,time])=>Number.isFinite(time) && time>0)),
        difficulty:['easy','normal','hard'].includes(saved.difficulty)?saved.difficulty:'normal',
        effectStrength:Number.isFinite(saved.effectStrength)?Math.max(0,Math.min(100,saved.effectStrength)):80,
        delivery:deliveryStages.includes(saved.delivery)?saved.delivery:'idle',
        forgeCores:Number.isSafeInteger(saved.forgeCores)?Math.max(0,saved.forgeCores):new Set(defeatedBosses).size,
        forged:Object.fromEntries(unlocked.filter(id=>Object.hasOwn(forgePaths,saved.forged?.[id]))
          .map(id=>[id,saved.forged[id]])),
        pinnedHints:Array.isArray(saved.pinnedHints)?[...new Set(saved.pinnedHints.filter(id=>discoveries.includes(id)))]:[],
        mapNotes:loadMapNotes(saved.mapNotes),
        area:Number.isInteger(saved.area) && areas[saved.area]?saved.area:0,
        checkpoint:areas.some(area=>area.id===checkpoint)?checkpoint:null,
        cleared:Array.isArray(saved.cleared)?saved.cleared:[],
        runCleared:Array.isArray(saved.defeatedBosses)?clears:clears.filter(id=>id!=='archive'),
        claimedLoot:Array.isArray(saved.claimedLoot)?saved.claimedLoot:
          saved.collected.filter(id=>typeof id==='string'),
        collected:saved.collected.filter(id=>typeof id==='string')
      });
      limitPotionStock(profile);
      return profile;
    }catch{
      return null;
    }
}

export class SaveStore {
  constructor(storage){
    this.storage=storage;
    this.slot=1;
    try{
      const current=Number((this.storage??localStorage).getItem(activeSlotKey));
      if(slotNumbers.includes(current)) this.slot=current;
    }catch{}
  }

  read(slot=this.slot){
    if(!slotNumbers.includes(slot)) return null;
    try{return decodeProfile(JSON.parse(String((this.storage??localStorage).getItem(slotKey(slot))).replace(/"(greatsword|sword|spear|scythe)-3"/g,'"$1-4"')));}catch{return null;}
  }

  readAdmin(){
    try{return decodeProfile(JSON.parse((this.storage??localStorage).getItem(adminSaveKey)));}catch{return null;}
  }

  load(){return this.read()??defaultProfile();}

  activate(slot){
    if(!slotNumbers.includes(slot)) return false;
    try{(this.storage??localStorage).setItem(activeSlotKey,String(slot));}catch{return false;}
    this.slot=slot;
    return true;
  }

  write(profile,slot=this.slot){
    if(!slotNumbers.includes(slot)) return false;
    try{
      (this.storage??localStorage).setItem(slotKey(slot),JSON.stringify(profile));
      return true;
    }catch{return false;}
  }

  writeAdmin(profile){
    try{
      (this.storage??localStorage).setItem(adminSaveKey,JSON.stringify(profile));
      return true;
    }catch{return false;}
  }
}
