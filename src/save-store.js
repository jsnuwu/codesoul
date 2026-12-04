import { areas } from "./data.js";

const defaultProfile = ()=>({
  area:0,points:0,weapon:'blade',potion:'heal',
  unlocked:['blade'],stock:{heal:1,focus:1},talents:[],collected:[],cleared:[],
  armorOwned:['starter'],armor:{head:null,body:'starter'},offhand:null,armorRoll:null,
  runCleared:[],claimedLoot:[],level:1,xp:0,checkpoint:null,
  echo:null,shortcuts:[],defeatedBosses:[]
});

const saveKey = 'nullschrein-progress-v1';

export class SaveStore {
  load(){
    try{
      const saved=JSON.parse(localStorage.getItem(saveKey));
      if(!saved || !Array.isArray(saved.unlocked) || !Array.isArray(saved.talents) ||
         !Array.isArray(saved.collected)) return defaultProfile();
      const echo=saved.echo;
      const clears=Array.isArray(saved.runCleared)?saved.runCleared:
        Array.isArray(saved.cleared)?saved.cleared:[];
      const legacyArmor=saved.armorRoll===undefined;
      const owned=Array.isArray(saved.armorOwned)?saved.armorOwned:[];
      return {
        ...defaultProfile(),...saved,
        armorOwned:legacyArmor?[...new Set([...owned,'starter'])]:owned,
        armor:{head:saved.armor?.head??null,body:saved.armor?.body??(legacyArmor?'starter':null)},
        armorRoll:['lost','kept','won'].includes(saved.armorRoll)?saved.armorRoll:null,
        echo:echo && areas.some(area=>area.id===echo.area) &&
          Number.isFinite(echo.x) && Number.isFinite(echo.y) &&
          Number.isFinite(echo.xp) && echo.xp>0?echo:null,
        shortcuts:Array.isArray(saved.shortcuts)?saved.shortcuts:[],
        defeatedBosses:Array.isArray(saved.defeatedBosses)?saved.defeatedBosses:
          clears.includes('sanctum')?['eye-keeper']:[],
        area:Number.isInteger(saved.area) && areas[saved.area]?saved.area:0,
        checkpoint:areas.some(area=>area.id===saved.checkpoint)?saved.checkpoint:null,
        cleared:Array.isArray(saved.cleared)?saved.cleared:[],
        runCleared:Array.isArray(saved.defeatedBosses)?clears:clears.filter(id=>id!=='archive'),
        claimedLoot:Array.isArray(saved.claimedLoot)?saved.claimedLoot:
          saved.collected.filter(id=>typeof id==='string'),
        collected:saved.collected.filter(id=>typeof id==='string')
      };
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
