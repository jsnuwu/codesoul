import { areas, armorItems, bossIndex, combatSupplies, forgePaths, materials, maxMana, routes, slotPrices, talismans, talents, weapons, wardrobeItems } from "../config/data.js";
import { chartSize } from "../world/cartography.js";
import { defaultProfile } from "./save-store.js";

const adminPasswordHash='3a94e27f6ac4ab91d7c5e3bb523e9aabdd3687a1ec7519d908c1f02e226d89a5';
export const adminUnlockStorageKey='codesoul-admin-unlocked-v1';

export async function verifyAdminPassword(value,cryptoProvider=globalThis.crypto){
  const normalized=value.normalize('NFC');
  const digest=await cryptoProvider.subtle.digest('SHA-256',new TextEncoder().encode(normalized));
  const hash=[...new Uint8Array(digest)].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  return hash===adminPasswordHash;
}

export function createAdminProfile(){
  const profile={
    ...defaultProfile(),
    area:0,coins:999999,runTiming:null,level:99,points:0,
    unlocked:Object.keys(weapons).filter(id=>id!=='fists'),weaponOverflow:[],weapon:'blade',
    weaponLevels:Object.fromEntries(Object.keys(weapons).map(id=>[id,10])),
    forged:Object.fromEntries(Object.keys(weapons).filter(id=>forgePaths[id]).map(id=>[id,'impact'])),
    extraWeaponSlots:slotPrices.length,
    armorOwned:Object.keys(armorItems),
    armor:{head:Object.keys(armorItems).find(id=>armorItems[id].slot==='head')??null,
      body:Object.keys(armorItems).find(id=>armorItems[id].slot==='body')??null},
    wardrobeOwned:Object.keys(wardrobeItems),wardrobe:{hat:'wizard',cape:'royal'},
    talismanOwned:Object.keys(talismans),talisman:Object.keys(talismans)[0]??null,
    talents:Object.keys(talents),stock:{heal:99,focus:99,mana:99},
    supplies:Object.fromEntries(Object.keys(combatSupplies).map(id=>[id,99])),
    materials:Object.fromEntries(Object.keys(materials).map(id=>[id,999])),
    arrows:999,mana:maxMana,shrines:areas.map(area=>area.id),
    shortcuts:[...new Set(['depth-lift',...routes.flat().map(exit=>exit.shortcut).filter(Boolean)])],
    defeatedBosses:Object.keys(bossIndex),discoveries:areas.flatMap(area=>(area.sites??[]).map(site=>site.id)),
    chartVersion:2,charted:Object.fromEntries(areas.map(area=>[area.id,Array.from({length:chartSize**2},(_,index)=>index)]))
  };
  return profile;
}
