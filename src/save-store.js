import { areas, armorItems, bossEquipment, bossIndex, companionMaxLife, deliveryStages, endings, forgePaths, keepsakes, trainingArms, weapons, normalizeWeaponLoadout } from "./data.js";
import { loadChart, loadMapNotes } from "./cartography.js";

const defaultAudio={master:65,music:36,effects:75};

export const defaultProfile = ()=>({
  playerName:'',audio:{...defaultAudio},
  area:0,points:0,weapon:'blade',potion:'heal',
  unlocked:['blade','axe'],stock:{heal:1,focus:1},talents:[],collected:[],cleared:[],
  armorOwned:['starter'],armor:{head:null,body:'starter'},offhand:null,machineRoll:null,
  runCleared:[],claimedLoot:[],level:1,xp:0,checkpoint:null,
  echo:null,shortcuts:[],defeatedBosses:[],discoveries:[],charted:{},companion:false,
  companionHp:companionMaxLife,prints:[],coins:0,effectStrength:80,
  practiceComplete:false,delivery:'idle',forgeCores:0,forged:{},mapNotes:{},pinnedHints:[],
  shrines:[],bossMemories:{},memoryTimes:{},ending:null,trainingWeapon:null
});

const saveKey = 'nullschrein-progress-v1';

function loadBossEquipment(snapshot){
  if(!snapshot || !Object.hasOwn(weapons,snapshot.weapon)) return null;
  const armor=Object.fromEntries(['head','body'].map(slot=>[slot,
    armorItems[snapshot.armor?.[slot]]?.slot===slot?snapshot.armor[slot]:null]));
  const offhand=Object.hasOwn(weapons,snapshot.offhand) && snapshot.offhand!=='fists' &&
    snapshot.weapon!==snapshot.offhand?snapshot.offhand:null;
  return bossEquipment({weapon:snapshot.weapon,offhand,armor,forged:snapshot.forged??{}});
}

export class SaveStore {
  load(){
    try{
      const stored=JSON.parse(localStorage.getItem(saveKey));
      if(!stored || !Array.isArray(stored.unlocked) || !Array.isArray(stored.talents) ||
         !Array.isArray(stored.collected)) return defaultProfile();
      const {armorRoll,...saved}=stored;
      const echo=saved.echo;
      const clears=Array.isArray(saved.runCleared)?saved.runCleared:
        Array.isArray(saved.cleared)?saved.cleared:[];
      const legacyArmor=armorRoll===undefined && saved.machineRoll===undefined;
      const previousRoll=['lost','kept','won'].includes(armorRoll)?
        {outcome:armorRoll,stake:'starter',prize:armorRoll==='won'?{id:'jackpot',count:1}:null}:null;
      const owned=Array.isArray(saved.armorOwned)?saved.armorOwned:[];
      const unlocked=saved.unlocked.filter(id=>id!=='fists' && Object.hasOwn(weapons,id));
      const defeatedBosses=Array.isArray(saved.defeatedBosses)?saved.defeatedBosses:
        clears.includes('sanctum')?['eye-keeper']:[];
      const discoveries=Array.isArray(saved.discoveries)?
        saved.discoveries.filter(id=>areas.some(area=>area.sites?.some(site=>site.id===id))):[];
      const unlockedMemories=[...new Set(defeatedBosses.filter(id=>Object.hasOwn(bossIndex,id)))];
      const ending=saved.ending;
      return normalizeWeaponLoadout({
        ...defaultProfile(),...saved,
        playerName:typeof saved.playerName==='string'?saved.playerName.trim().slice(0,24):'',
        audio:Object.fromEntries(Object.entries(defaultAudio).map(([id,fallback])=>{
          const value=saved.audio?.[id];
          return [id,Number.isFinite(value)?Math.max(0,Math.min(100,value)):fallback];
        })),
        unlocked,
        stock:{...defaultProfile().stock,...saved.stock},
        armorOwned:legacyArmor?[...new Set([...owned,'starter'])]:owned,
        armor:{head:saved.armor?.head??null,body:saved.armor?.body??(legacyArmor?'starter':null)},
        machineRoll:saved.machineRoll??previousRoll,
        echo:echo && areas.some(area=>area.id===echo.area) &&
          Number.isFinite(echo.x) && Number.isFinite(echo.y) &&
          Number.isFinite(echo.xp) && echo.xp>0?echo:null,
        discoveries,
        charted:loadChart(saved.charted),
        shortcuts:Array.isArray(saved.shortcuts)?[...new Set(saved.shortcuts.map(id=>id==='sluice'?'eye-gate':id))]:[],
        companion:saved.companion===true,
        companionHp:Number.isFinite(saved.companionHp)?Math.max(0,Math.min(companionMaxLife,saved.companionHp)):companionMaxLife,
        coins:Number.isSafeInteger(saved.coins)?Math.max(0,saved.coins):0,
        prints:Array.isArray(saved.prints)?[...new Set(saved.prints.filter(id=>Object.hasOwn(keepsakes,id)))]:[],
        defeatedBosses,
        ending:ending && Object.hasOwn(endings,ending.choice) && defeatedBosses.includes('eye-keeper')?
          {choice:ending.choice,delivery:deliveryStages.includes(ending.delivery)?ending.delivery:'idle',
            names:ending.names===true,coolant:ending.coolant===true}:null,
        trainingWeapon:trainingArms.includes(saved.trainingWeapon)?saved.trainingWeapon:null,
        shrines:areas.map(area=>area.id).filter(id=>id===saved.checkpoint ||
          Array.isArray(saved.shrines) && saved.shrines.includes(id)),
        bossMemories:Object.fromEntries(unlockedMemories.map(id=>[id,loadBossEquipment(saved.bossMemories?.[id])])
          .filter(([,gear])=>gear)),
        memoryTimes:Object.fromEntries(unlockedMemories.map(id=>[id,saved.memoryTimes?.[id]])
          .filter(([,time])=>Number.isFinite(time) && time>0)),
        effectStrength:Number.isFinite(saved.effectStrength)?Math.max(0,Math.min(100,saved.effectStrength)):80,
        practiceComplete:saved.practiceComplete===true,
        delivery:deliveryStages.includes(saved.delivery)?saved.delivery:'idle',
        forgeCores:Number.isSafeInteger(saved.forgeCores)?Math.max(0,saved.forgeCores):new Set(defeatedBosses).size,
        forged:Object.fromEntries(unlocked.filter(id=>Object.hasOwn(forgePaths,saved.forged?.[id]))
          .map(id=>[id,saved.forged[id]])),
        pinnedHints:Array.isArray(saved.pinnedHints)?[...new Set(saved.pinnedHints.filter(id=>discoveries.includes(id)))]:[],
        mapNotes:loadMapNotes(saved.mapNotes),
        area:Number.isInteger(saved.area) && areas[saved.area]?saved.area:0,
        checkpoint:areas.some(area=>area.id===saved.checkpoint)?saved.checkpoint:null,
        cleared:Array.isArray(saved.cleared)?saved.cleared:[],
        runCleared:Array.isArray(saved.defeatedBosses)?clears:clears.filter(id=>id!=='archive'),
        claimedLoot:Array.isArray(saved.claimedLoot)?saved.claimedLoot:
          saved.collected.filter(id=>typeof id==='string'),
        collected:saved.collected.filter(id=>typeof id==='string')
      });
    }catch{
      return defaultProfile();
    }
  }

  write(profile) {
    try {
      localStorage.setItem(saveKey, JSON.stringify(profile));
    } catch {
      // A blocked storage backend should not interrupt the current game.
    }
  }
}
