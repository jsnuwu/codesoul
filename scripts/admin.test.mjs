import assert from 'node:assert/strict';
import test from 'node:test';
import { areas, armorItems, bossIndex, combatSupplies, materials, routes, talismans, talents, wardrobeItems, weapons } from '../src/config/data.js';
import { createAdminProfile, verifyAdminPassword } from '../src/core/admin.js';
import { defaultProfile, SaveStore } from '../src/core/save-store.js';

test('Admin-Spielstand bleibt von den normalen Spielständen getrennt',()=>{
  const values=new Map();
  const storage=new SaveStore({getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)});
  storage.write({...defaultProfile(),coins:37},1);
  storage.write({...defaultProfile(),coins:81},2);
  storage.write({...defaultProfile(),coins:126},3);
  assert.equal(storage.writeAdmin(createAdminProfile()),true);
  assert.equal(storage.read(1).coins,37);
  assert.equal(storage.read(2).coins,81);
  assert.equal(storage.read(3).coins,126);
  assert.equal(storage.readAdmin().runTiming,null);
  assert.equal(storage.slot,1);
});

test('Admin-Profil startet mit freigeschalteter Ausrüstung und allen Gebieten',()=>{
  const profile=createAdminProfile();
  assert.deepEqual(new Set(profile.unlocked),new Set(Object.keys(weapons).filter(id=>id!=='fists')));
  assert.deepEqual(new Set(profile.shrines),new Set(areas.map(area=>area.id)));
  assert.deepEqual(new Set(profile.defeatedBosses),new Set(Object.keys(bossIndex)));
  assert.deepEqual(new Set(profile.armorOwned),new Set(Object.keys(armorItems)));
  assert.deepEqual(new Set(profile.wardrobeOwned),new Set(Object.keys(wardrobeItems)));
  assert.deepEqual(new Set(profile.talismanOwned),new Set(Object.keys(talismans)));
  assert.deepEqual(new Set(profile.talents),new Set(Object.keys(talents)));
  assert.ok(Object.keys(combatSupplies).every(id=>profile.supplies[id]>0));
  assert.ok(Object.keys(materials).every(id=>profile.materials[id]>0));
  assert.ok(profile.shortcuts.includes('depth-lift'));
  assert.deepEqual(new Set(profile.shortcuts),new Set(['depth-lift',...routes.flat().map(exit=>exit.shortcut).filter(Boolean)]));
  assert.equal(profile.runTiming,null);
});

test('Passwortprüfung normalisiert Unicode vor dem Hashen',async()=>{
  let encoded='';
  const cryptoProvider={subtle:{async digest(algorithm,value){
    assert.equal(algorithm,'SHA-256');
    encoded=new TextDecoder().decode(value);
    return new Uint8Array(32).buffer;
  }}};
  assert.equal(await verifyAdminPassword('e\u0301',cryptoProvider),false);
  assert.equal(encoded,'é');
});
