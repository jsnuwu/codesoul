import { areas } from "./data.js";

const defaultProfile = ()=>({
  area:0,points:0,weapon:'blade',potion:'heal',
  unlocked:['blade'],stock:{heal:1,focus:1},talents:[],collected:[],cleared:[],
  armorOwned:[],armor:{head:null,body:null},offhand:null,
  runCleared:[],claimedLoot:[],level:1,xp:0,checkpoint:null
});

const saveKey = 'nullschrein-progress-v1';

export class SaveStore {
  load(){
    try{
      const saved=JSON.parse(localStorage.getItem(saveKey));
      if(!saved || !Array.isArray(saved.unlocked) || !Array.isArray(saved.talents) ||
         !Array.isArray(saved.collected)) return defaultProfile();
      return {
        ...defaultProfile(),...saved,
        area:Number.isInteger(saved.area) && areas[saved.area]?saved.area:0,
        checkpoint:areas.some(area=>area.id===saved.checkpoint)?saved.checkpoint:null,
        cleared:Array.isArray(saved.cleared)?saved.cleared:[],
        runCleared:Array.isArray(saved.runCleared)?saved.runCleared:
          Array.isArray(saved.cleared)?saved.cleared.slice():[],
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
