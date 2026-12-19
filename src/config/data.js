const weaponGrades=[
  {name:'Bronze',color:'#e4ad85',metal:['#a86743','#55362e','#f3c094'],price:20},
  {name:'Silber',color:'#ccddeb',metal:['#a6b8c5','#4a6074','#edf7fc'],price:33},
  {name:'Gold',color:'#f8d67c',metal:['#c9993f','#705021','#fff1ad'],price:49,retired:true},
  {name:'Violett',color:'#d7abff',metal:['#9068bb','#402858','#ecceff'],price:68},
  {name:'Rot',color:'#ffa097',metal:['#ac404b','#591e2a','#ffaaa2'],price:94},
  {name:'Schwarz',color:'#bbb7d0',metal:['#302a3a','#17151d','#a293b3'],aura:'#a885ef',price:125}
];

const weaponFamilies={
  greatsword:{name:'Großschwert',damage:[38,49,61,75,90,109],reach:2.70,cost:34,duration:.76,impact:.32,arc:1.28,postureBonus:1.30},
  sword:{name:'Schwert',damage:[26,35,45,56,69,85],reach:2.16,cost:20,duration:.39,impact:.19,arc:.98},
  spear:{name:'Speer',damage:[25,33,42,52,64,78],reach:3.26,cost:21,duration:.47,impact:.24,arc:.44,tipBonus:1.18},
  scythe:{name:'Sense',damage:[33,44,55,67,81,98],reach:2.87,cost:29,duration:.64,impact:.31,arc:1.62}
};

const gradedWeapons=Object.fromEntries(Object.entries(weaponFamilies).flatMap(([model,{name,damage,...attack}])=>
  weaponGrades.map((grade,index)=>[grade,index]).filter(([grade])=>!grade.retired).map(([grade,index])=>{
    const level=index+1;
    return [model+'-'+level,{...attack,name:name+' · '+grade.name,tier:index+3,grade:level,model,
      damage:damage[index],color:grade.color,metal:grade.metal,aura:grade.aura??grade.color,
      price:grade.price,hiddenUntilFound:true}];
  })
));

export const weapons = {
  fists:{name:'Fäuste',tier:0,damage:12,reach:1.04,cost:12,duration:.32,impact:.20,color:'#cacfcc'},
  blade:{name:'Wanderklinge',tier:0,damage:28,reach:2.05,cost:22,duration:.46,impact:.29,length:.88,width:.105,color:'#a8ffe2'},
  dagger:{name:'Banditendolch',tier:1,grade:1,model:'sword',damage:32,reach:1.72,cost:14,duration:.34,impact:.20,length:.76,width:.08,
    color:'#9da5ad',metal:['#4a4f58','#23262c','#aab1ba'],style:'sabre',hiddenUntilFound:true},
  axe:{name:'Axt',tier:1,damage:38,reach:1.85,cost:32,duration:.68,impact:.35,length:.82,width:.24,color:'#cdd3d0'},
  spear:{name:'Dornspeer',tier:1,damage:30,reach:2.85,cost:19,duration:.48,impact:.25,length:1.28,width:.071,color:'#bed6ff'},
  ashbow:{name:'Eschenbogen',tier:1,model:'bow',ranged:true,damage:26,reach:7.6,cost:22,duration:.72,impact:.27,
    color:'#e4c49a',metal:['#866142','#4b322b','#ecd19b'],hiddenUntilFound:true},
  ironbow:{name:'Eisenholzbogen',tier:2,model:'bow',ranged:true,damage:39,reach:9.2,cost:27,duration:.83,impact:.31,
    color:'#b6c4df',metal:['#79798b','#39394b','#d9def3'],hiddenUntilFound:true},
  ember:{name:'Glutklinge',tier:2,damage:40,reach:2.38,cost:25,duration:.49,impact:.29,length:1.04,width:.12,color:'#ffc581'},
  rivensabre:{name:'Schilfsäbel',tier:1,damage:29,reach:2.18,cost:16,duration:.37,impact:.22,length:1.02,color:'#bcf0c2',style:'sabre'},
  rootmaul:{name:'Wurzelbrecher',tier:2,damage:65,reach:2.30,cost:38,duration:.91,impact:.40,length:1.20,color:'#f2b98b',style:'maul',arc:1.28,hiddenUntilFound:true},
  frostfang:{name:'Reifzahn',tier:2,damage:50,reach:3.26,cost:27,duration:.58,impact:.29,length:1.63,color:'#b3efff',style:'pike',arc:.51,hiddenUntilFound:true},
  kesselrapier:{name:'Kesselrapier',tier:1,damage:34,reach:2.66,cost:16,duration:.36,impact:.20,length:1.28,color:'#e1d8b6',style:'rapier',arc:.47,hiddenUntilFound:true},
  rivethammer:{name:'Niethammer',tier:1,damage:47,reach:2.14,cost:27,duration:.66,impact:.31,length:1.03,color:'#edb79a',style:'maul',hiddenUntilFound:true},
  watchrapier:{name:'Wachrapier',tier:0,damage:26,reach:2.43,cost:15,duration:.38,impact:.20,length:1.10,color:'#cbd8ce',style:'rapier',arc:.48,hiddenUntilFound:true},
  watchhammer:{name:'Wachhammer',tier:0,damage:37,reach:1.98,cost:23,duration:.67,impact:.32,length:.91,color:'#c6ab98',style:'maul',arc:1.10,hiddenUntilFound:true},
  watchshield:{name:'Wachschild',tier:1,damage:20,reach:1.44,cost:16,duration:.49,impact:.27,color:'#d8ba91',style:'shield',
    block:{damage:.21,cost:.68},hiddenUntilFound:true},
  floodshield:{name:'Flutschild',tier:2,damage:27,reach:1.58,cost:19,duration:.55,impact:.30,color:'#b9e8dc',style:'shield',
    block:{damage:.12,cost:.59},hiddenUntilFound:true},
  glasssabre:{name:'Glassäbel',tier:2,damage:48,reach:2.49,cost:23,duration:.44,impact:.24,length:1.20,color:'#d4f4ce',style:'sabre',hiddenUntilFound:true},
  bellhook:{name:'Glockenhaken',tier:2,reach:3.05,cost:33,duration:.88,length:1.46,color:'#ffd28d',style:'hook',hiddenUntilFound:true,
    strikes:[{impact:.54,damage:28,reach:2.32,arc:1.39,sound:'mistSweep'},
      {impact:.25,damage:37,reach:3.05,arc:.40,sound:'mistThrust'}]},
  mistblade:{name:'Nebelgleve',tier:2,reach:3.15,cost:28,duration:.83,length:1.36,color:'#b3f4dd',hiddenUntilFound:true,
    strikes:[
      {impact:.51,damage:19,reach:2.35,arc:1.42,sound:'mistSweep'},
      {impact:.24,damage:26,reach:3.15,arc:.32,sound:'mistThrust'}
    ]},
  waterfallblade:{name:'Wellenklinge',tier:4,grade:1,model:'sword',damage:29,reach:2.20,cost:23,duration:.44,impact:.22,arc:1,
    color:'#81dfef',metal:['#528996','#234651','#d2ffff'],aura:'#76d9ed',hiddenUntilFound:true,
    relic:{kind:'wave',damage:9,description:'Jeder Hieb schickt eine kurze Welle mit 9 Schaden voraus.'}},
  excalibur:{name:'Exkalibur',tier:8,grade:6,model:'sword',damage:118,reach:2.36,cost:26,duration:.46,impact:.22,arc:1.04,
    color:'#ffe298',metal:['#c38f4b','#5b4143','#fff4ba'],aura:'#ffd36d',hiddenUntilFound:true,
    relic:{kind:'storm',damage:18,description:'Ein Treffer ruft einen Blitz mit 18 Schaden. Er kann auf einen nahen Gegner überspringen.'}},
  reaperscythe:{name:'Sense des Todes',tier:8,grade:6,model:'scythe',damage:111,reach:2.87,cost:31,duration:.64,impact:.31,arc:1.60,
    color:'#c3a6f1',metal:['#2c2533','#12101a','#b197d5'],aura:'#a885ef',hiddenUntilFound:true,
    relic:{kind:'drain',damage:4,healing:3,description:'Drei Entzugstreffer. Bei Bossen je 2 Schaden und höchstens einmal 1 LP Heilung.'}},
  echothorn:{name:'Echodorn',tier:4,grade:2,model:'spear',damage:35,reach:3.10,cost:21,duration:.45,impact:.23,arc:.51,
    color:'#8debbb',metal:['#4b8c75','#205043','#d7ffe9'],aura:'#75dea9',hiddenUntilFound:true,
    relic:{kind:'echo',damage:24,description:'Weichst du im letzten Moment aus, trifft dein nächster Stich zusätzlich als Echo.'}},
  ...gradedWeapons
};

export const weaponTechniques={
  mistblade:{name:'Nebelsichel',hint:'Nach einem im Rollen ausgewichenen Treffer sofort angreifen. Die Gleve zieht einen weiten Bogen.',
    cost:24,duration:.52,impact:.30,damage:37,reach:3.12,arc:1.75,sound:'mistSweep'},
  bellhook:{name:'Glockenbrecher',hint:'Angriff halten und bei vollem Balken loslassen. Der Hieb verursacht besonders viel Haltungsschaden.',
    charge:.52,cost:42,duration:.73,impact:.32,damage:36,reach:2.72,arc:.86,postureBonus:2.4,sound:'bellSlam'}
};

export const forgeCost=28;
export const weaponSlots=12;
export const slotPrices=[150,240,360,540,800,1100];
export const weaponCapacity=profile=>weaponSlots+(profile.extraWeaponSlots??0);
export const respecPrice=profile=>200+90*(profile.respecs??0);
export const wardrobeItems={
  feather:{slot:'hat',name:'Federhut',icon:'hatFeather',price:150},
  wizard:{slot:'hat',name:'Zauberhut',icon:'hatWizard',price:400},
  tricorn:{slot:'hat',name:'Dreispitz',icon:'hatTricorn',price:900},
  wanderer:{slot:'cape',name:'Wanderumhang',icon:'capeWanderer',price:150},
  royal:{slot:'cape',name:'Königsumhang',icon:'capeRoyal',price:400},
  starry:{slot:'cape',name:'Sternenumhang',icon:'capeStarry',price:900}
};
export const smithServices={whetstone:55,dye:100};
export const armorDyes={
  bronze:{name:'Bronze',colors:['#b68b65','#795941']},
  silver:{name:'Silber',colors:['#bacbd3','#6b7b85']},
  gold:{name:'Gold',colors:['#dfb65e','#966433']},
  violet:{name:'Violett',colors:['#ab75df','#5f3d87']},
  red:{name:'Rot',colors:['#bd5858','#6e292c']},
  black:{name:'Schwarz',colors:['#484652','#1d1b25']}
};
export const maxMana=80;
export const materials={shards:'Splitter',emberstone:'Glutstein',starsteel:'Sternstahl',coreShard:'Kernsplitter',rune:'Rune'};
export const upgradePrices=[
  [15,'shards',2],[25,'shards',3],[35,'shards',4],[45,'shards',4],
  [60,'emberstone',3],[80,'emberstone',3],[110,'starsteel',2],[140,'starsteel',2],
  [200,'coreShard',1],[200,'coreShard',1]
];
export const endgameUnlocked=defeated=>actTwoWins(defeated)>=actTwoRequired;
export function smithUpgradeCap(defeated){
  if(endgameUnlocked(defeated)) return 10;
  if(actTwoWins(defeated)>0) return 8;
  if(defeated.some(id=>['archive-keeper','root-watcher'].includes(id))) return 6;
  return defeated.includes('ford-raider')?4:2;
}

export function smithWeaponCap(defeated){
  if(endgameUnlocked(defeated)) return 5;
  if(actTwoWins(defeated)>0) return 4;
  return defeated.includes('ford-raider')?2:1;
}

export const areaWeaponCaps={depthRoots:4,depthFungi:4,depthBones:4,depthGrubs:4,meadow:1,ford:1,sanctum:5,archive:2,gorge:4,aurora:4,roots:2,kessel:2,slag:4,
  cistern:4,sluiceworks:4,webwood:5,ashenwatch:4,heart:5,casino:5};

const specialGrades={ember:2,rootmaul:4,frostfang:4,kesselrapier:2,rivethammer:2,watchshield:2,
  floodshield:4,glasssabre:2,bellhook:4,mistblade:2,ironbow:2};
export const weaponGrade=id=>weapons[id]?.grade??specialGrades[id]??1;
export const weaponFamily=id=>{
  const weapon=weapons[id];
  if(weapon?.block) return 'Schild';
  return ({bow:'Fernkampf',greatsword:'Großschwert',spear:'Speer',scythe:'Sense',axe:'Axt',sword:'Schwert'})[
    weapon?.model??({maul:'greatsword',pike:'spear',hook:'scythe'})[weapon?.style]??(id==='axe'?'axe':id==='spear'?'spear':'sword')];
};
export const smithTierOffers={'sword-2':43,'spear-2':49,'sword-4':90,'scythe-4':107,'sword-5':140};
export const weaponSaleValue=id=>Math.floor((shopCatalog.smith[id]??shopCatalog.outfitter[id]??smithTierOffers[id]??weapons[id]?.price??
  (20+weaponGrade(id)*12))*.30);
export const weaponDismantleValue=id=>Math.max(1,Math.floor(weaponGrade(id)/2));
export const weaponDamage=weapon=>weapon.strikes?.reduce((sum,strike)=>sum+strike.damage,0)??weapon.damage;

export const forgePaths={
  impact:{name:'Wucht',detail:'+35 % Haltungsschaden'},
  recovery:{name:'Leichtbau',detail:'−30 % Erholungszeit nach dem letzten Treffer'},
  wave:{name:'Wellenrune',detail:'Schickt eine kurze Welle mit 6 Schaden voraus',runeOnly:true},
  storm:{name:'Blitzrune',detail:'Ein Treffer ruft einen Blitz mit 10 Schaden',runeOnly:true}
};

const forgedSpecs=Object.fromEntries(Object.entries(weapons).map(([id,base])=>{
  const last=Math.min(...(base.strikes??[base]).map(strike=>strike.impact));
  const removed=last*.30;
  const recovery={...base,duration:base.duration-removed};
  if(base.strikes) recovery.strikes=base.strikes.map(strike=>({...strike,impact:strike.impact-removed}));
  else recovery.impact=base.impact-removed;
  const specs={impact:{...base,postureBonus:(base.postureBonus??1)*1.35},recovery};
  if(!base.relic && !base.ranged && !base.block){
    for(const [kind,damage] of [['wave',6],['storm',10]])
      specs[kind]={...base,relic:{kind,damage,description:forgePaths[kind].detail}};
  }
  return [id,specs];
}));

const upgradedSpecs=new Map();
export function forgedWeapon(id,path,level=0){
  const base=forgedSpecs[id]?.[path]??weapons[id];
  if(!base || !level) return base;
  const key=id+'/'+(path??'')+'/'+level;
  let spec=upgradedSpecs.get(key);
  if(!spec){
    const scale=damage=>Math.round(damage*(1+.07*level));
    spec={...base,level};
    if(base.strikes) spec.strikes=base.strikes.map(strike=>({...strike,damage:scale(strike.damage)}));
    else spec.damage=scale(base.damage);
    upgradedSpecs.set(key,spec);
  }
  return spec;
}

export function normalizeWeaponLoadout(profile) {
  if(!profile.unlocked.includes(profile.weapon)){
    profile.weapon=(profile.unlocked.includes(profile.offhand)?profile.offhand:profile.unlocked[0])||'fists';
  }
  if(!profile.unlocked.includes(profile.offhand) || profile.weapon===profile.offhand || weapons[profile.offhand]?.block || weapons[profile.offhand]?.ranged || weapons[profile.weapon]?.ranged)
    profile.offhand=null;
  return profile;
}

export const weaponTiers = [
  {name:'Gewöhnlich',color:'#b8c5c6'},
  {name:'Selten',color:'#9cc9fb'},
  {name:'Legendär',color:'#ffc581'},
  ...weaponGrades.map(({name,color},index)=>({name:'Stufe '+(index+1)+' · '+name,color}))
];

export const armorItems = {
  summonerRobe:{name:'Beschwörerrobe',slot:'body',guard:.25,colors:['#715197','#432d60','#211732'],set:'summoner'},
  summonerHood:{name:'Beschwörerkapuze',slot:'head',guard:.15,colors:['#65448c','#3d275b','#1d142d'],set:'summoner'},
  silkMantle:{name:'Spinnenseidenmantel',slot:'body',guard:.29,colors:['#898597','#504658','#302835'],look:'light',set:'stamina',hiddenUntilFound:true},

  starter:{name:'Flickwams',slot:'body',guard:.06,colors:['#787673','#4f4944','#35312f']},
  jackpot:{name:'Vergoldeter Schuppenpanzer',slot:'body',guard:.19,colors:['#c3a773','#887250','#5a4837']},
  woven:{set:'stamina',look:'light',name:'Wanderermantel',slot:'body',guard:.12,colors:['#68746c','#3c504b','#293b39']},
  guard:{set:'life',look:'heavy',name:'Furtpanzer',slot:'body',guard:.26,colors:['#a4a8a2','#626d70','#414d53']},
  hood:{set:'stamina',name:'Schleierhaube',slot:'head',guard:.09,colors:['#777884','#4b4c5d','#343440']},
  helm:{set:'life',name:'Schreinmaske',slot:'head',guard:.17,colors:['#afa293','#6e6266','#473e46']},
  auroraMask:{name:'Polarlichtmaske',slot:'head',guard:.15,colors:['#a4d5c9','#507d82','#33475d']},
  reed:{set:'damage',name:'Schilfpanzer',slot:'body',guard:.22,colors:['#81917b','#4e6458','#334a43']},
  rootcoat:{name:'Wurzelharnisch',slot:'body',guard:.24,colors:['#9a9677','#626b52','#3a4840']},
  reedhood:{set:'damage',name:'Jägerhaube',slot:'head',guard:.13,colors:['#a49974','#5e6950','#343e39']},
  basaltmail:{name:'Basaltkette',slot:'body',guard:.29,colors:['#a5a0ad','#60586b','#383445']},
  frostscale:{name:'Reifschuppenpanzer',slot:'body',guard:.32,colors:['#b8d5d8','#5f8593','#364d62'],hiddenUntilFound:true},
  rootvisor:{name:'Wurzelvisier',slot:'head',guard:.19,colors:['#bc9c74','#776450','#403e38'],hiddenUntilFound:true},
  citycoat:{set:'stock',look:'medic',name:'Feldsanitätsmantel',slot:'body',guard:.25,colors:['#b8a18e','#77615b','#443f48'],hiddenUntilFound:true},
  forgemask:{set:'stock',name:'Feldsanitätsmaske',slot:'head',guard:.21,colors:['#c9ac83','#7b6658','#463839'],hiddenUntilFound:true},
  sluicecoat:{name:'Mantel der Schleusenwache',slot:'body',guard:.28,colors:['#78998b','#45635f','#2b4446'],hiddenUntilFound:true}
};

export const armorSets={
  life:{name:'Schutzwacht',bonus:'+25 maximale LP',color:'#f0b887'},
  stamina:{name:'Pfadläufer',bonus:'+30 maximale AP',color:'#a9e3b2'},
  damage:{name:'Schilfwacht',bonus:'+15 % Waffenschaden',color:'#f5a37d'},
  stock:{name:'Feldsanität',bonus:'Bis zu 9 Tränke je Sorte',color:'#ffe2de'},
  summoner:{name:'Beschwörer',bonus:'Irrlicht und Knochenhund kämpfen an deiner Seite',color:'#cca1eb'}
};

export function activeArmorSet(armor){
  const set=armorItems[armor.body]?.set;
  return set===armorItems[armor.head]?.set?set:null;
}

export const potionLimit=armor=>activeArmorSet(armor)==='stock'?9:6;

export function limitPotionStock(profile,withdraw=false){
  const limit=potionLimit(profile.armor);
  for(const id of Object.keys(potions)){
    const overflow=Math.max(0,profile.stock[id]-limit);
    const available=profile.reserve[id]+overflow;
    profile.stock[id]-=overflow;
    const refill=withdraw?Math.min(limit-profile.stock[id],available):0;
    profile.stock[id]+=refill;
    profile.reserve[id]=available-refill;
  }
}

export const keepsakes={
  rootprint:{name:'Mond über den Wurzeln',description:'Ein kleiner, handkolorierter Druck aus dem Wurzelgewölbe.'},
  foundryprint:{name:'Das letzte Schichtlicht',description:'Ein Druck des alten Wartungsschachts mit drei erlöschenden Grubenlampen.'},
  namesprint:{name:'Namen im Kalk',description:'Eine Abreibung der Namen, die im Schilfarchiv hinter Putz verborgen waren.'},
  valveprint:{name:'Die Nacht am Kühlrad',description:'Eine Zeichnung des Kühlrads mit den Kerben der letzten Schicht.'}
};
export const shaftLamps=[[-5.65,-1.80],[-6.72,-3.56],[-5.96,-5.22],[-4.13,-6.20]];

export const armorMachine = {x:-1.6,y:.62,loss:.60,keep:.25};

export const armorSlots = {head:'Kopf',body:'Körper'};
export const companionMaxLife=64;
export const talismans={
  fogknot:{name:'Nebelknoten',effect:'Eine präzise Rolle gibt 11 AP zurück.'},
  emberband:{name:'Glutband',effect:'Fängst du einen Treffer mit Steinhaut ab, verstärkt das deinen nächsten Hammerhieb. Hält 5 Sekunden.'}
};
export const combatSupplies={
  throwingknife:{name:'Wurfmesser',price:18,count:3,detail:'Ein schneller Wurf verursacht 23 Schaden.',throwing:true},
  firebomb:{name:'Brandbombe',price:42,count:1,detail:'Explosion mit 42 Schaden im Umkreis von 1,75 m.',throwing:true},
  oilPoison:{name:'Giftöl',price:35,count:1,detail:'Sechs Treffer vergiften das Ziel kurz.',oil:'poison'},
  oilFrost:{name:'Frostöl',price:38,count:1,detail:'Sechs Treffer verlangsamen das Ziel.',oil:'frost'},
  oilFire:{name:'Feueröl',price:42,count:1,detail:'Sechs Treffer verursachen 12 zusätzlichen Feuerschaden.',oil:'fire'},
  oilLight:{name:'Lichtöl',price:48,count:1,detail:'Sechs Treffer verursachen mehr Schaden an Untoten.',oil:'light'},
  fireArrow:{name:'Feuerpfeile',price:30,count:6,detail:'Treffer verursachen zusätzlichen Feuerschaden.',ammo:'fire'},
  frostArrow:{name:'Frostpfeile',price:32,count:6,detail:'Treffer verlangsamen Gegner.',ammo:'frost'},
  foxFood:{name:'Kohlenfuchsfutter',price:22,count:2,detail:'Stellt 30 LP beim Kohlenfuchs wieder her.'}
};
export const supplyStock=()=>Object.fromEntries(Object.keys(combatSupplies).map(id=>[id,0]));
export const shopCatalog={
  smith:{watchrapier:24,watchhammer:28,kesselrapier:46,rivethammer:58,watchshield:39,ashbow:48,ironbow:105,glasssabre:113,citycoat:72,focus:18,mana:24,arrows:12,shards:9,emberstone:25,starsteel:45,
    ...Object.fromEntries(Object.entries(gradedWeapons).filter(([,weapon])=>weapon.grade===1).map(([id,{price}])=>[id,price]))},
  outfitter:{heal:22,focus:15,mana:25,arrows:13,reedhood:37,woven:42,spear:56,
    ...Object.fromEntries(Object.entries(combatSupplies).map(([id,item])=>[id,item.price]))}
};

export const bossWeaponLoot={
  reaper:'reaperscythe',
  'ford-raider':'sword-2',
  'archive-keeper':'scythe-2',
  'root-watcher':'rootmaul',
  founder:'bellhook',
  'sluice-warden':'spear-6',
  frostwing:'sword-6'
};
export const bossMaterials={
  'ford-raider':['shards',5],'archive-keeper':['emberstone',3],'root-watcher':['emberstone',3],
  founder:['starsteel',2],frostwing:['coreShard',1],reaper:['coreShard',1],'sluice-warden':['coreShard',1],
  'eye-keeper':['coreShard',1],'spider-queen':['starsteel',2]
};
export const deliveryStages=['idle','search','trace','found','returned','kept'];
export const wagonRoute=[{x:7.80,y:.98},{x:8.55,y:3.85},{x:9.11,y:7.20},{x:7.38,y:11.05}];
export const returnLamps=[{x:7.65,y:2.55},{x:8.81,y:6.62},{x:7.05,y:10.45}];
export const fordMillSluice={latch:'ford-mill-latch',wheel:'ford-mill-wheel',west:-2.75,east:7.3,y:5.46,halfWidth:.64};
export const reaperGrave='gorge-reaper-grave';
export const fordReflection={id:'ford-waterline',x:.36,y:-7.60,reflection:true,name:'Schimmernde Wasserlinie',
  text:'Unter dem Spiegelbild liegen Reste eines alten Durchgangs. Die Zisterne ist von Kesselstadt aus zugänglich.'};
export const smithYard={id:'kessel-yard',name:'Ivos Probefläche',x:.10,y:-4.08,workshop:true,
  text:'Hier kannst du Waffen gegen die Puppe testen und mit Schilden einen Übungshieb abfangen.'};
export const drainValve='cistern-drain';
export const serpentIslands=[{x:0,y:4.4,rx:2.2,ry:1.4},{x:-3.9,y:-1.5,rx:1.7,ry:1.5},{x:3.9,y:-1.5,rx:1.7,ry:1.5},
  {x:0,y:-1.5,rx:1.3,ry:1.1},{x:0,y:-6.8,rx:2.4,ry:1.4},{x:-4.6,y:3.9,rx:1.1,ry:.9},{x:4.6,y:3.9,rx:1.1,ry:.9}];
export const casinoHall={west:-13,east:13,north:-13,south:12,door:1.4,doorX:0,car:{x:0,y:0,radius:3.3},
  pillars:Array.from({length:8},(_,i)=>({x:Math.cos(Math.PI/8+i*Math.PI/4)*6,y:Math.sin(Math.PI/8+i*Math.PI/4)*6})),
  bar:{x:0,y:-10.8,length:7}};
export const sluiceLanes={x:[-4.35,0,4.35],from:-9.24,to:6.25,half:.78};
export const hollowWall={x:-4.55,y:-7.65,width:1.86,depth:4.45,dir:-1,discovery:'archive-names'};
export const hotPassage={x:-6.10,y:4.9,width:1.75,depth:4.55,dir:1,heatStart:.22,heatEnd:2.40,discovery:'slag-coolant'};
export const endings={
  share:{name:'Die Lichter der Furt',duration:1.55,action:'Das Licht nach Kesselstadt leiten',
    detail:'Das Restlicht speist die Lampen entlang der alten Wege und in Kesselstadt.'},
  release:{name:'Die erste dunkle Nacht',duration:2.90,action:'Das Restlicht freigeben',
    detail:'Du löst die Bindung des Schreins. Das Licht vergeht unter freiem Himmel.'}
};
export const fordAmbushTiming={burst:.38,land:.96,ready:1.08};
export const spiderQueen={x:9.1,y:1.1,hp:560,damage:37,speed:2.55,kind:'spiderQueen',
  boss:true,bossId:'spider-queen',name:'Die Spinnenkönigin'};
export const courierCaptain={x:9.15,y:1.8,hp:187,damage:20,speed:2.55,kind:'stalker',
  boss:true,bossId:'ford-raider',name:'Der Furtplünderer'};

export const rollDuration = .46;

export const abilitySpecs = {
  pulse:{name:'Runenstoß',cost:30,recharge:7,radius:2.8,damage:36,waveDuration:.96,counterRadius:3.65,counterDamage:56},
  ward:{name:'Steinhaut',cost:22,recharge:12,duration:4,counterWindow:1.65},
  rift:{name:'Glutriss',cost:58,recharge:14,charge:.62,damage:74,sweep:.43,linger:1.12}
};

export const potions = {heal:{name:'Heiltrank',restore:'45 LP',amount:45,duration:1.05,commit:.57},focus:{name:'Ausdauertrank',restore:'60 AP',amount:60,duration:.89,commit:.61},mana:{name:'Manatrank',restore:'40 Mana',amount:40,duration:.95,commit:.57}};

export function lootItemName(id){
  return (weapons[id]||armorItems[id]||potions[id]||keepsakes[id]||talismans[id]||combatSupplies[id])?.name||
    ({...materials,arrows:'Pfeile',coins:'Taler',sigil:'Talentpunkt',echo:'XP-Echo',forgecore:'Bosskern',shipment:'Maras Lieferung'}[id]??'Fundstück');
}

export const talents = {
  vigor:{name:'Vitalität',effect:'+25 maximales Leben'},
  breath:{name:'Tiefer Atem',effect:'+20 maximale Ausdauer'},
  edge:{name:'Geschärfte Klinge',effect:'+20 % Waffenschaden'},
  celerity:{name:'Klingenfluss',effect:'+25 % Angriffsgeschwindigkeit',requires:'edge'},
  endurance:{name:'Eiserner Atem',effect:'+30 maximale Ausdauer',requires:'breath'},
  renewal:{name:'Zweiter Atem',effect:'+30 % Ausdauerregeneration',requires:'breath'},
  tonic:{name:'Alchemie',effect:'+50 % Trankwirkung',requires:'vigor'},
  mending:{name:'Nachglut',effect:'3 LP pro Sekunde nach 5 Sek. ohne erlittenen Treffer',requires:'tonic'},
  bond:{name:'Rudelbund',effect:'Kohlenfuchs beißt kräftiger und pausiert kürzer',requires:'vigor'},
  kindling:{name:'Wärmende Glut',effect:'Fuchs füttern heilt zusätzlich 16 LP',requires:'bond'},
  scavenger:{name:'Finderlohn',effect:'+30 % Taler für besiegte Gegner',requires:'momentum'},
  ironstride:{name:'Eisenschritt',effect:'Sprint kostet 20 % weniger Ausdauer',requires:'endurance'},
  dual:{name:'Zwei Klingen',effect:'Zweite Waffe ausrüsten',requires:'edge'},
  pulse:{name:'Runenstoß',effect:'[1] Flächenschaden · schleudert geladene Steinplatten · 30 Mana',requires:'dual'},
  rift:{name:'Glutriss',effect:'[3] 74 Schaden im ganzen Gebiet · 58 Mana',requires:'edge'},
  ward:{name:'Steinhaut',effect:'[2] 4 Sek. Schadensschutz · Treffer lädt kurz den Runenstoß · 22 Mana',requires:'tonic'},
  tumble:{name:'Federtritt',effect:'Ausweichrolle kostet 7 AP weniger',requires:'momentum'},
  momentum:{name:'Nachschub',effect:'+12 AP pro besiegtem Gegner',requires:'renewal'}
};

export const mapRadius = 15;

export const mapLimit = mapRadius-.65;

export const mistBridge = {
  start:-3.45,end:-.75,y:6.4,halfWidth:.54,duration:3.6,
  island:{x:.23,y:6.55,rx:1.55,ry:1.38},
  moat:{x:.23,y:6.55,rx:2.26,ry:2.08},
  discovery:'gorge-mistbridge'
};

export const trophyHallBounds={west:-8,east:8,north:-7,south:7};
const trophies=[
  ['ford-raider','helm','Helm des Furtplünderers'],['archive-keeper','mask','Maske der Schilfwache'],
  ['root-watcher','horn','Horn des Wurzelwächters'],['founder','bell','Glocke des Glockengießers'],
  ['sluice-warden','fang','Zahn der Seeschlange'],['frostwing','fang','Reifschwinges Fangzahn'],
  ['reaper','crown','Krone des Todes'],['eye-keeper','eye','Auge des Hüters'],
  ['grub-mother','mask','Panzer der Madenmutter'],['spider-queen','fang','Fangzahn der Spinnenkönigin']
];
export const undergroundRegions=['depthRoots','depthFungi','depthBones','depthGrubs'];
export const depthSurface='ashenwatch';
export const depthEntrance={id:'meadow-hole',name:'Loch zwischen den Ruinen',x:-6.75,y:-.55,hole:'fall'};
export const surfaceDepthLift={id:'meadow-lift',name:'Wurzelaufzug zur Tiefe',x:-7.6,y:-3.15,hole:'shortcut',requiresBoss:'grub-mother'};
export const depthLift={id:'depth-lift',name:'Wurzelaufzug',x:10.55,y:7.3,hole:'up',requiresBoss:'grub-mother'};
const lootTables={
  bronze:[
    {weight:40,loot:{coins:26}},
    {weight:20,loot:{coins:18,shards:2}},
    {weight:16,loot:{coins:17,heal:1}},
    {weight:12,loot:{coins:15,focus:1}},
    {weight:6,loot:{coins:12,axe:1}},
    {weight:3,loot:{coins:12,woven:1}},
    {weight:2,loot:{coins:10,hood:1}},
    {weight:1,loot:{coins:10,guard:1}}
  ],
  silver:[
    {weight:40,loot:{coins:34}},
    {weight:20,loot:{coins:24,shards:3}},
    {weight:16,loot:{coins:22,heal:1}},
    {weight:10,loot:{coins:20,focus:1}},
    {weight:7,loot:{coins:18,emberstone:1}},
    {weight:3,loot:{coins:16,ironbow:1}},
    {weight:2,loot:{coins:14,helm:1}},
    {weight:1,loot:{coins:12,guard:1}},
    {weight:1,loot:{coins:12,rootcoat:1}}
  ],
  violet:[
    {weight:38,loot:{coins:44}},
    {weight:18,loot:{coins:30,shards:3}},
    {weight:16,loot:{coins:27,heal:1}},
    {weight:10,loot:{coins:25,focus:1}},
    {weight:8,loot:{coins:22,emberstone:2}},
    {weight:4,loot:{coins:20,starsteel:1}},
    {weight:2,loot:{coins:18,'greatsword-4':1}},
    {weight:1,loot:{coins:16,basaltmail:1}},
    {weight:1,loot:{coins:16,rootcoat:1}},
    {weight:1,loot:{coins:16,auroraMask:1}},
    {weight:1,loot:{coins:16,floodshield:1}}
  ],
  red:[
    {weight:35,loot:{coins:52}},
    {weight:20,loot:{coins:40,shards:4}},
    {weight:16,loot:{coins:34,heal:1}},
    {weight:10,loot:{coins:32,focus:1}},
    {weight:8,loot:{coins:28,coreShard:1}},
    {weight:5,loot:{coins:25,'greatsword-5':1}},
    {weight:3,loot:{coins:20,'sword-5':1}},
    {weight:2,loot:{coins:20,citycoat:1}},
    {weight:1,loot:{coins:20,helm:1}}
  ]
};
export function rollWeightedLoot(table,random=Math.random){
  const total=table.reduce((sum,entry)=>sum+entry.weight,0);
  let roll=Math.min(1-Number.EPSILON,Math.max(0,random()))*total;
  for(const entry of table){
    if(roll<entry.weight) return {...entry.loot};
    roll-=entry.weight;
  }
  return {...table.at(-1).loot};
}
const depthFoe=(kind,x,y,hp,damage,speed)=>({kind,x,y,hp,damage,speed});
const depthArea=(id,name,depthLevel,encounter,sites=[])=>({
  id,name,depth:true,depthLevel,underground:true,side:true,
  entry:{x:-12.7,y:0},shrine:{x:-10,y:2.2},sites,
  treasure:[{id:'pocket',x:-4.6,y:5.8,randomLoot:true}],
  encounter
});
export const areas = [
  {id:'meadow',name:'Mooswiese',entry:{x:-10.8,y:.8},campfire:{x:-8.5,y:1.1},sites:[],
    shrine:{x:-10.1,y:2.2},treasure:[
    {x:-9.1,y:4.55,randomLoot:true},
    {x:-7.9,y:-5.65,randomLoot:true}
  ],encounter:[
    {x:-.55,y:1.5,hp:42,damage:9,speed:1.6,small:true,variant:0},
    {x:4.25,y:1.25,hp:51,damage:11,speed:1.72,small:true,variant:1},
    {x:4.95,y:.15,hp:49,damage:11,speed:1.78,small:true,variant:2},
    {x:5.55,y:1.35,hp:30,damage:7,speed:2.18,kind:'mite'},
    {x:10.05,y:1.35,hp:54,damage:12,speed:2.75,kind:'stalker',role:'ambusher'}
  ]},
  {id:'ford',name:'Versunkene Furt',shrine:{x:-7.1,y:1.55},sites:[
    {id:'ford-waterfall',name:'Spalt am Wasserfall',x:6.92,y:-5.05,relicSite:'water',
      text:'Am rechten Ufer führt ein enger Pfad hinter den Wasserfall.'},
    {id:'fox-den',name:'Kohlenfuchs',x:-8.48,y:3.60,companion:true,
      text:'Der Kohlenfuchs begleitet dich.'},
    {id:'ford-mill',name:'Die versunkene Mühle',x:-1.08,y:6.67,
      text:'Zieh den Hebel nördlich der Mühle. Dreh dann das Ablaufrad am Ostufer.'},
    {id:fordMillSluice.latch,name:'Sicherungshebel der Mühle',x:-1.55,y:4.70,sluiceValve:'⌁',
      text:'Hebel gelöst. Dreh das Rad am Ostufer.'},
    {id:fordMillSluice.wheel,name:'Ablaufrad der Mühle',x:6.18,y:5.72,sluiceValve:'↓',
      text:'Wasser abgelassen. Weg und Truhe liegen frei.'},
    {id:'ford-level',name:'Hochwassermarke',x:1.15,y:-2.75,
      text:'Unter dem Nordteich schimmert eine versunkene Treppe.'},
    fordReflection,
    {id:'ford-delivery-tracks',name:'Spuren von Maras Karren',x:8.05,y:1.48,delivery:'tracks',
      text:'Folge dem Ostufer zur roten Laterne.'},
    {id:'ford-delivery-crate',name:'Maras Warenballen',x:8.72,y:-9.29,delivery:'crate',
      text:'Maras Warenballen.'}
  ],treasure:[
    {x:4.7,y:3.85,randomLoot:true},
    {x:-4.6,y:1.55,randomLoot:true},
    {id:'guard',x:-2.2,y:-4.5,randomLoot:true,loot:{sigil:2}},
    {id:'millblade',x:-3.24,y:7.42,randomLoot:true,loot:{sigil:1}},
    {id:'silver-pike',x:3.40,y:5.38,requiresDiscovery:fordMillSluice.wheel,randomLoot:true},
    {id:'waterfall-blade',x:4.35,y:-7.95,requiresDiscovery:'ford-waterfall',requiresBoss:'ford-raider',loot:{waterfallblade:1}}
  ],encounter:[
    {x:2,y:-2,hp:144,damage:25,speed:2.05,splits:true},
    {x:-.65,y:4,hp:68,damage:15,speed:2.18,small:true,variant:0},
    {x:4.25,y:2.25,hp:78,damage:16,speed:2.05,small:true,variant:2},
    {x:6.42,y:7.29,hp:63,damage:15,speed:1.75,kind:'wisp',group:'ford-bank',role:'shore',leash:{x:6.42,y:7.29}},
    {x:7.45,y:4.8,hp:102,damage:20,speed:1.6,kind:'beetle',group:'ford-bank',role:'ram'},
    {x:-3.1,y:-3.4,hp:36,damage:9,speed:2.44,kind:'newt'},
    {x:8.0,y:-4.1,hp:37,damage:9,speed:2.36,kind:'newt'}
  ]},
  {id:'sanctum',name:'Schrein des Auges',shrine:{x:-7.15,y:1.7},sites:[
    {id:'sanctum-dial',name:'Der gebrochene Meridian',x:-1.70,y:-7.02,
      text:'Am Ostufer führt die Treppe in die Herzkammer.'}
  ],treasure:[
    {id:'helm',x:-3.6,y:-4.2,randomLoot:true,loot:{sigil:2}},
    {id:'ember',x:-5.5,y:2.35,requiresBoss:'eye-keeper',loot:{ember:1}}
  ],encounter:[
    {x:.7,y:2.8,hp:83,damage:19,speed:2.25,small:true,variant:2},
    {x:-2.75,y:-2.85,hp:91,damage:20,speed:2.5,small:true,variant:1},
    {x:4.9,y:2.8,hp:101,damage:22,speed:2.4,small:true,variant:0},
    {x:7.2,y:-4.65,hp:92,damage:22,speed:2.1,kind:'wisp'},
    {x:-5.15,y:5.7,hp:88,damage:19,speed:3.4,kind:'stalker'},
    {x:5.65,y:6.4,hp:91,damage:21,speed:2.03,kind:'wisp'},
    {x:3.85,y:8.6,hp:48,damage:11,speed:2.75,kind:'mite'}
  ]},
  {id:'archive',name:'Schilfarchiv',optional:true,entry:{x:1.55,y:-mapLimit+1.35},
    shrine:{x:1.62,y:-8.5},sites:[
      {id:'archive-cloister',name:'Kreuzgang der Pegelmeister',x:-6.35,y:3.85,
        text:'Das Südtor führt zum Wurzelgewölbe.'},
      {id:'archive-tapping',name:'Klopfzeichen im Putz',x:-4.55,y:-6.11,
        text:'Setz Runenstoß vor den drei Bögen ein.'},
      {id:'archive-names',name:'Die Namen hinter dem Kalk',x:-3.67,y:-10.50,requiresDiscovery:'archive-names',
        text:'Der Gang hinter der Wand ist offen.'}
    ],treasure:[
      {id:'reed',x:1.9,y:8.6,requiresBoss:'archive-keeper',loot:{reed:1,reedhood:1}},
      {id:'vault',x:-7.6,y:5.9,randomLoot:true},
      {id:'chalk',x:-5.55,y:-10.45,requiresDiscovery:'archive-names',loot:{namesprint:1,sigil:1}},
      {id:'silver-scythe',x:-5.55,y:7.3,randomLoot:true}
    ],encounter:[
      {x:4.7,y:-4.55,hp:77,damage:14,speed:2.4,kind:'wisp'},
      {x:-4.9,y:-.88,hp:84,damage:17,speed:2.88,kind:'stalker'},
      {x:4.75,y:3.7,hp:92,damage:17,speed:1.89,kind:'wisp'},
      {x:8.6,y:6.4,hp:442,damage:34,speed:2.18,kind:'reedwarden',boss:true,bossId:'archive-keeper',name:'Die Schilfwache'},
      {x:-6.85,y:4.5,hp:81,damage:15,speed:1.83,kind:'spider'},
      {x:-2.6,y:1.85,hp:42,damage:10,speed:2.45,kind:'newt'},
      {x:7.3,y:-5.15,hp:46,damage:11,speed:2.38,kind:'newt'}
    ]},
  {id:'gorge',name:'Nebelklamm',optional:true,frontier:true,
    entry:{x:-mapLimit+1.35,y:-3.4},shrine:{x:-8.7,y:-1.9},sites:[
      {id:reaperGrave,name:'Grab des Todes',x:4.05,y:2.40,relicSite:'grave',text:'Der Tod erhebt sich.'},
      {id:'gorge-low',name:'Signalstein am Ufer',x:-5.5,y:5.7,signal:true,
        text:'Signal aktiviert.'},
      {id:'gorge-high',name:'Signalstein am Basaltbogen',x:6.25,y:-7.9,signal:true,
        text:'Signal aktiviert. Beide Steine öffnen das Osttor.'},
      {id:'gorge-bridge-hint',name:'Geritzter Wegstein',x:-4.8,y:6.4,
        text:'Setz Runenstoß zwischen den beiden Pfosten ein.'},
      {id:'gorge-mistbridge',name:'Insel der Kartografin',x:.57,y:5.86,
        text:'Der Nebelsteg ist frei.'},
      {id:'gorge-overlook',name:'Die Windorgel',x:-6.30,y:-7.67,
        text:'Gegenüber führt ein Pfad zur Furt.'}
    ],treasure:[
      {id:'bank',x:-8.1,y:8.1,randomLoot:true,loot:{sigil:1}},
      {id:'mistblade',x:-.22,y:6.41,requiresDiscovery:mistBridge.discovery,loot:{mistblade:1}},
      {id:'cliffmail',x:-8.05,y:-7.9,randomLoot:true,loot:{sigil:1}},
      {id:'fogknot',x:-8.82,y:-10.40,loot:{fogknot:1}},
      {id:'silver-sword',x:-7.1,y:-8.0,randomLoot:true}
    ],encounter:[
      {x:9.6,y:5.2,hp:864,damage:47,speed:2.47,kind:'reaper',boss:true,bossId:'reaper',sideBoss:true,
        name:'Der Tod',requiresDiscovery:reaperGrave},
      {x:-6.8,y:.9,hp:61,damage:12,speed:2.55,kind:'stalker',group:'gorge-bank',role:'ambusher'},
      {x:-3.5,y:5.2,hp:66,damage:14,speed:1.75,kind:'wisp',group:'gorge-bank',role:'watcher'},
      {x:4.7,y:-5.7,hp:76,damage:14,speed:1.95,small:true,variant:2},
      {x:8.1,y:4.6,hp:108,damage:19,speed:1.65,kind:'beetle'},
      {x:7.1,y:1.35,hp:39,damage:9,speed:2.45,kind:'mite'},
      {x:-7.3,y:-6.95,hp:34,damage:9,speed:2.25,kind:'mite'}
    ]},
  {id:'aurora',name:'Polarlichtbecken',optional:true,frontier:true,
    entry:{x:-mapLimit+1.35,y:-3.4},shrine:{x:-8.8,y:-2},sites:[
      {id:'aurora-excalibur',name:'Schwert im Stein',x:-5.7,y:-3.85,relicSite:'stone',
        weaponReward:'excalibur',weaponBoss:'frostwing',text:'Reifschwinges Frostsiegel zerbricht. Du ziehst Exkalibur.'},
      {id:'mirror',name:'Spiegelobservatorium',x:2.3,y:-5.65,
        text:'Auf der Insel im Nordosten liegt eine Maske.'},
      {id:'aurora-trace',name:'Spur der Kartografin',x:4.5,y:8.6,
        text:'Am Osthang geht es zum Schilfarchiv.'},
      {id:'aurora-cairn',name:'Steine über dem Eis',x:-.90,y:-8.35,
        text:'Ausblick auf den Damm und die Insel.'}
    ],treasure:[
      {id:'island',x:8.3,y:-8.9,randomLoot:true,loot:{sigil:1}},
      {id:'observatory',x:-2.7,y:4.3,randomLoot:true},
      {id:'icehoard',x:-4.05,y:1.35,requiresBoss:'frostwing',loot:{coins:35,coreShard:1,frostscale:1,sigil:2}}
    ],encounter:[
      {x:-4.8,y:4.8,hp:78,damage:16,speed:2.12,kind:'wisp'},
      {x:3.9,y:-.8,hp:87,damage:17,speed:2.72,kind:'stalker'},
      {x:6.4,y:-6.7,hp:98,damage:19,speed:2.14,small:true,variant:1},
      {x:8.25,y:5.55,hp:91,damage:18,speed:1.87,kind:'spider'},
      {x:7.8,y:.55,hp:497,damage:37,speed:2.08,kind:'dragon',boss:true,bossId:'frostwing',name:'Reifschwinge'},
      {x:-1.55,y:5.80,hp:44,damage:11,speed:2.4,kind:'newt'}
    ]},
  {id:'roots',name:'Wurzelgewölbe',optional:true,underground:true,entry:{x:-4.25,y:-10.98},
    shrine:{x:-6.10,y:-6.85},sites:[
      {id:'roots-column',name:'Halle der Wurzeln',x:-1.15,y:1.05,
        text:'Am Nordausgang geht es ins Schilfarchiv.'},
      {id:'roots-cache',name:'Verlassene Werkbank',x:2.55,y:7.85,
        text:'Bei der Werkbank liegt eine Rüstung.'}
    ],treasure:[
      {id:'watch',x:.4,y:6.42,randomLoot:true,loot:{sigil:1}},
      {id:'cistern',x:-7.65,y:.85,randomLoot:true},
      {id:'root-keeper',x:1.1,y:10.3,requiresBoss:'root-watcher',loot:{coins:32,emberstone:2,rootvisor:1,sigil:2}},
      {id:'print',x:-6.22,y:3.45,loot:{rootprint:1}}
    ],encounter:[
      {x:-3.0,y:-4.2,hp:53,damage:12,speed:2.03,kind:'wisp'},
      {x:-4.85,y:1.6,hp:65,damage:13,speed:1.72,kind:'spider'},
      {x:1.4,y:4.4,hp:106,damage:20,speed:1.61,kind:'beetle'},
      {x:5.9,y:6.7,hp:72,damage:15,speed:2.73,kind:'stalker'},
      {x:8.6,y:8.2,hp:468,damage:34,speed:2.19,kind:'rootwarden',boss:true,bossId:'root-watcher',name:'Der Wurzelwächter'},
      {x:-2.55,y:.10,hp:35,damage:8,speed:2.58,kind:'mite'},
      {x:4.25,y:6.8,hp:44,damage:10,speed:2.45,kind:'newt'}
    ]},
  {id:'kessel',name:'Kesselstadt',optional:true,safe:true,entry:{x:-10.98,y:.55},
    shrine:{x:-5.6,y:1.65},sites:[
      {id:'kessel-mara',name:'Mara · Proviant',x:-3.35,y:2.65,npc:true,shop:'outfitter',
        text:'Mara handelt mit Reisebedarf und kauft gebrauchte Ausrüstung.',
        afterEye:'„Die roten Zeichen sind fort. Heute lasse ich die Fenster offen.“'},
      {id:'kessel-ivo',name:'Ivo · Schmiede',x:3.85,y:-1.85,npc:true,shop:'smith',
        text:'„Nach einem Bosskampf wächst mein Angebot. Splitter und Taler bringen auch deine jetzige Waffe weiter.“',
        afterEye:'„Seit das Auge fort ist, glüht die Esse wieder in ihrer eigenen Farbe.“'},
      smithYard,
      {id:'kessel-bank',name:'Bank',x:-2.3,y:-2.45,bank:true,text:'Einlagen sind sicher. Die Bank behält fünf Prozent der Einzahlung.'},
      {id:'kessel-cartographer',name:'Kartograf',x:-6.4,y:-2.3,service:'cartographer'},
      {id:'kessel-wagon',name:'Reisewagen',x:6.25,y:4.7,service:'travelWagon'},
      {id:'kessel-hats',name:'Hutmacher',x:-4.2,y:-5.5,service:'hatShop'},
      {id:'kessel-capes',name:'Schneider',x:.9,y:-6.45,service:'capeShop'},
      {id:'kessel-training',name:'Gildenmeisterin',x:6.8,y:-3.25,npc:true,service:'training'},
      {id:'kessel-nele',name:'Nele · Torwache',x:7.08,y:2.2,npc:true,
        text:'„Im Norden liegt die Zisterne und im Süden das Polarlichtbecken. Nach Osten geht es über Aschenwacht zum Schlackenkamm.“',
        afterEye:'„Die Wege sind wieder sicher.“'}
    ],treasure:[],encounter:[]},
  {id:'slag',name:'Schlackenkamm',optional:true,entry:{x:-10.98,y:1.55},
    shrine:{x:-7.9,y:.38},sites:[
      {id:'slag-bell',name:'Verstummter Glockenguss',x:2.0,y:-4.7,
        text:'Hinter dem Hallenbogen wartet der Glockengießer.'},
      {id:'slag-shift',name:'Schichtbuch',x:-5.05,y:-5.16,
        text:'Die Nordluke führt nach Kesselstadt.'},
      {id:'slag-hot-sign',name:'Warnschild am Kühlgang',x:-6.07,y:3.57,
        text:'Mit Steinhaut über den Steg. Dann das Kühlrad drehen.'},
      {id:'slag-coolant',name:'Kühlrad',x:-5.49,y:8.42,fieldValve:true,
        text:'Der Kühlgang ist frei.'}
    ],treasure:[
      {id:'foundry',x:-1.2,y:-2.2,requiresBoss:'founder',loot:{coins:30,starsteel:1,forgemask:1,sigil:2}},
      {id:'emberband',x:-1.2,y:3.85,requiresBoss:'founder',loot:{emberband:1}},
      {id:'pit',x:-2.0,y:6.1,randomLoot:true},
      {id:'shift-print',x:-6.05,y:-6.83,loot:{foundryprint:1}},
      {id:'coolant',x:-7.05,y:7.92,requiresDiscovery:'slag-coolant',loot:{valveprint:1,coins:14}},
      {id:'echo-thorn',x:-6.75,y:8.88,requiresDiscovery:'slag-coolant',loot:{echothorn:1}}
    ],encounter:[
      {x:6.25,y:-.83,hp:563,damage:38,speed:2.05,kind:'founder',boss:true,bossId:'founder',name:'Der Glockengießer'},
      {x:-3.83,y:3.54,hp:52,damage:13,speed:2.75,kind:'mite'},
      {x:3.25,y:-5.91,hp:56,damage:14,speed:2.34,kind:'newt'},
      {x:6.35,y:6.33,hp:105,damage:20,speed:1.85,kind:'beetle'}
    ]},
  {id:'heart',name:'Herzkammer',underground:true,entry:{x:-10.7,y:8.4},
    shrine:{x:-2.8,y:6.25},sites:[
      {id:'heart-focus',name:'Ergebnis',x:.02,y:-2.56,finale:true,requiresBoss:'eye-keeper',text:'Durchlauf abgeschlossen.'}
    ],treasure:[],encounter:[
    {x:4.15,y:.08,hp:332,damage:42,speed:2.48,boss:true,bossId:'eye-keeper',name:'Hüter des Auges'},
    ]},
  {id:'cistern',name:'Versunkene Zisterne',optional:true,safe:true,underground:true,entry:{x:0,y:8.68},
    shrine:{x:-2.85,y:4.9},sites:[
      {id:'cistern-ledger',name:'Tafel der Furtwache',x:-2.7,y:-2.66,
        text:'Dreh das Rad mit ▼, um den Wartungsgang zu öffnen.'},
      {id:'cistern-fill',name:'Schleusenrad ○',x:-4.25,y:-4.60,sluiceValve:'○',
        text:'Zulauf. Das Schott bleibt zu.'},
      {id:'cistern-level',name:'Schleusenrad ≋',x:3.82,y:-2.88,sluiceValve:'≋',
        text:'Ausgleich. Das Schott bleibt zu.'},
      {id:drainValve,name:'Schleusenrad ▼',x:-3.18,y:-6.78,sluiceValve:'▼',
        text:'Ablauf offen. Der Wartungsgang ist frei.'}
    ],treasure:[
      {id:'floodshield',x:2.46,y:-4.7,randomLoot:true}
    ],encounter:[]},
  {id:'sluiceworks',name:'Alter Schleusengang',optional:true,underground:true,entry:{x:0,y:8.65},
    shrine:{x:-2.9,y:8.05},sites:[
      {id:'sluiceworks-warning',name:'Schild an der Rohrbrücke',x:-2.27,y:6.03,
        text:'Die Schlange zeigt sich nur im Wasser. Bleib auf den Inseln und Stegen.'}
    ],treasure:[
      {id:'watch-coat',x:3.0,y:8.0,requiresBoss:'sluice-warden',loot:{sluicecoat:1,coins:21}}
    ],encounter:[
      {x:1.75,y:-2.85,hp:517,damage:37,speed:2.08,kind:'sluicewarden',boss:true,
        bossId:'sluice-warden',name:'Die Seeschlange'}
    ]},
  {id:'casino',name:'Casino',safe:true,venue:true,entry:{x:0,y:10.9},shrine:{x:3.4,y:10.4},sites:[
    {id:'casino-slots',name:'Spielautomat',x:-3.6,y:6.4,casino:'slots'},
    {id:'casino-blackjack',name:'Blackjack',x:-6.5,y:-6.6,casino:'blackjack'},
    {id:'casino-blackjack-west',name:'Blackjack',x:-10,y:-6.6,casino:'blackjack'},
    {id:'casino-blackjack-east',name:'Blackjack',x:-3.4,y:-6.6,casino:'blackjack'},
    {id:'casino-roulette',name:'Roulette',x:6.5,y:-6.6,casino:'roulette'},
    {id:'casino-roulette-west',name:'Roulette',x:3.4,y:-6.6,casino:'roulette'},
    {id:'casino-roulette-east',name:'Roulette',x:10,y:-6.6,casino:'roulette'},
    {id:'casino-slots-east',name:'Spielautomat',x:3.6,y:6.4,casino:'slots'},
    {id:'casino-bar',name:'Bar',x:0,y:-9.95,casino:'bar'},
    {id:'casino-scratch',name:'Losbude',x:-8.5,y:2.4,service:'scratchKiosk'},
    {id:'casino-fortune',name:'Wahrsagerin',x:8.5,y:2.4,service:'fortuneTeller'}
  ],treasure:[],encounter:[]},
  {id:'webwood',name:'Spinnenhain',optional:true,underground:true,side:true,entry:{x:0,y:-12.9},
    shrine:{x:1.6,y:-11.2},sites:[
      {id:'webwood-note',name:'Zerrissener Zettel',x:-1.3,y:-10.4,text:'Schau nach oben, bevor du stehen bleibst.'}
    ],treasure:[
      {id:'cocoon-cache',x:-6.4,y:6.2,randomLoot:true},
      {id:'lair-hoard',x:5.4,y:8.1,randomLoot:true,loot:{sigil:1}}
    ],encounter:[
      {x:-2.6,y:-4.6,hp:72,damage:15,speed:1.9,kind:'spider',creepy:true},
      {x:3.4,y:1.2,hp:76,damage:16,speed:1.9,kind:'spider',creepy:true},
      {x:.4,y:-7.2,hp:64,damage:15,speed:2,kind:'spider',creepy:true,ambush:true},
      {x:-4.2,y:-.6,hp:68,damage:16,speed:2,kind:'spider',creepy:true,ambush:true},
      {x:2.2,y:4.4,hp:70,damage:16,speed:2,kind:'spider',creepy:true,ambush:true},
      {x:-5.8,y:5.4,hp:74,damage:17,speed:2,kind:'spider',creepy:true,ambush:true},
      {x:5.6,y:6.6,hp:80,damage:17,speed:2,kind:'spider',creepy:true,ambush:true}
    ]},
  {id:depthSurface,name:'Aschenwacht',optional:true,side:true,entry:{x:0,y:12.45},
    shrine:{x:-2.7,y:10.1},sites:[depthEntrance,surfaceDepthLift],treasure:[
      {id:'market-cache',x:-8.5,y:-1.6,randomLoot:true},
      {id:'chapel-cache',x:7.6,y:-9.75,randomLoot:true,loot:{sigil:1}}
    ],encounter:[
      {x:1.55,y:7.6,hp:79,damage:16,speed:2.1,kind:'skeleton'},
      {x:-3.2,y:4.7,hp:98,damage:18,speed:1.75,kind:'shieldGuard',group:'market'},
      {x:-7.9,y:2.3,hp:79,damage:17,speed:1.95,kind:'archer',group:'market'},
      {x:4.2,y:2.05,hp:88,damage:18,speed:2.06,kind:'skeleton'},
      {x:1.12,y:-3.2,hp:111,damage:23,speed:2.08,kind:'skeleton',group:'chapel',role:'flanker',veteran:true,elite:'frenzied'},
      {x:5.25,y:-5.2,hp:108,damage:20,speed:1.82,kind:'shieldGuard',group:'chapel'},
      {x:8.2,y:-7.6,hp:85,damage:20,speed:1.88,kind:'archer',group:'chapel'},
      {x:-5.9,y:-9.4,hp:119,damage:23,speed:2.00,kind:'skeleton',veteran:true,elite:'armored'}
    ]},
  depthArea('depthRoots','Wurzelstollen',0,[
    depthFoe('digger',-4,-2,130,24,2.4),depthFoe('worm',1,.8,150,28,2.1),
    depthFoe('digger',5.4,3.8,137,24,2.45),depthFoe('batSwarm',7.9,-4.5,118,22,3.15)
  ],[{id:'depth-entrance-return',name:'Wurzelleiter',x:-11.25,y:-2.75,hole:'return'}]),
  depthArea('depthFungi','Pilzgrotte',1,[
    depthFoe('sporeling',-5,1.3,143,23,1.7),depthFoe('sporeling',4,-3.3,150,24,1.75),
    depthFoe('worm',-.3,3.8,161,29,2.12),depthFoe('batSwarm',7,2.5,126,24,3.15)
  ]),
  depthArea('depthBones','Knochengrube',2,[
    depthFoe('boneCrawler',-5,2.6,155,28,2.06),depthFoe('boneCrawler',-1,-3.1,172,29,2.09),
    depthFoe('digger',3.3,1.3,165,27,2.35),depthFoe('worm',8,-3.8,181,31,2.2)
  ]),
  depthArea('depthGrubs','Madenhort',3,[
    {...depthFoe('grubMother',5.2,.4,595,42,1.65),boss:true,bossId:'grub-mother',name:'Die Madenmutter',sideBoss:true}
  ],[depthLift]),
  {id:'trophyhall',name:'Trophäenzimmer',safe:true,underground:true,side:true,
    entry:{x:0,y:5.7},shrine:{x:-5.5,y:4.7},
    sites:trophies.map(([boss,trophy,name],i)=>({
      id:'trophy-'+boss,name,trophy,requiresBoss:boss,x:(i%5-2)*2.65,y:i<5?-4.6:-.85,
      text:'Errungen im Kampf gegen '+['den Furtplünderer','die Schilfwache','den Wurzelwächter',
        'den Glockengießer','die Seeschlange','Reifschwinge','den Tod','den Hüter des Auges','die Madenmutter','die Spinnenkönigin'][i]+'.'
    })),treasure:[],encounter:[]}
];
const lootTableByArea={
  meadow:'bronze',ford:'bronze',sanctum:'silver',archive:'silver',gorge:'violet',aurora:'violet',
  roots:'silver',kessel:'silver',slag:'violet',heart:'red',cistern:'violet',sluiceworks:'violet',
  casino:'silver',webwood:'red',ashenwatch:'violet',depthRoots:'violet',depthFungi:'violet',
  depthBones:'violet',depthGrubs:'violet',trophyhall:'red'
};
for(const area of areas) area.lootTable=lootTables[lootTableByArea[area.id]];

export const bossIndex=Object.fromEntries([
  ...areas.flatMap((area,index)=>area.encounter.filter(foe=>foe.bossId).map(foe=>[foe.bossId,{foe,index}])),
  [courierCaptain.bossId,{foe:courierCaptain,index:1}],
  [spiderQueen.bossId,{foe:spiderQueen,index:areas.findIndex(area=>area.id==='webwood')}]
]);
export const difficulties={
  easy:{name:'Leicht',detail:'Gegner treffen kaum und fallen schnell. Zum entspannten Erkunden.',damage:.4,life:.6,bossLife:.55,reward:1},
  normal:{name:'Normal',detail:'So, wie das Spiel gedacht ist.',damage:1,life:1,bossLife:1,reward:1},
  hard:{name:'Schwer',detail:'Gegner treffen härter und halten mehr aus. Mehr Taler und Erfahrung.',damage:1.35,life:1.25,bossLife:1.3,reward:1.2}
};
export const difficultyOf=profile=>difficulties[profile?.difficulty]??difficulties.normal;

export const bossPacing={
  'ford-raider':{life:1.42,posture:260},
  'archive-keeper':{life:1.24,posture:280},
  'root-watcher':{life:1.3,posture:305,damage:.84,attackGuard:.63},
  founder:{life:1.45,posture:350,attackGuard:.43},
  'sluice-warden':{life:1.48,posture:345,attackGuard:.35},
  frostwing:{life:1.5,posture:380,attackGuard:.30},
  reaper:{life:1.32,posture:430,attackGuard:.28},
  'eye-keeper':{life:1.33,posture:185},
  'grub-mother':{life:1.42,posture:380,attackGuard:.58}
};
export const servicePrices={scratchKiosk:30,fortuneTeller:28,cartographer:65,travelWagon:35,training:200,hatShop:150,capeShop:150};
export const bossHints={
  'ford-raider':'Weiche zur Seite aus, wenn die Waffe über dem Kopf steht. Danach bleibt der Plünderer kurz stehen.',
  'archive-keeper':'Verlasse die markierten Bahnen früh. Nach den Speeren folgt manchmal noch ein Hieb.',
  'root-watcher':'Rolle seitlich aus der Wurzelpeitsche. Nach dem Wurzelfeld liegt der Weg zum Wächter kurz frei.',
  'sluice-warden':'Kämpfe von den Inseln aus. Greif an, sobald die Seeschlange ganz aus dem Wasser ragt.',
  founder:'Beim Glockenring ist der Innenkreis sicher. Im Finale bleiben Lücken zwischen den Gussrinnen.',
  frostwing:'Verlasse den Landekreis. Direkt nach der Landung ist Reifschwinge am Boden angreifbar.',
  reaper:'Bei seinem Totenring ist der Innenkreis sicher. Nach dem Seelenschnitt lohnt sich der Konter.',
  'spider-queen':'Triff zuerst die acht Beine seitlich. Rolle aus dem Netz oder der Giftwolke und räume nach dem Platzen die Brut ab.',
  'eye-keeper':'Rolle durch den Armschlag und triff die goldene Hand am Boden. Erst danach kommen Augen und Kern.'
};
export const actOneBosses=['ford-raider','archive-keeper','root-watcher'];
export const actTwoBosses=['sluice-warden','founder','frostwing','reaper'];
export const actTwoRequired=3;
export const beforeEyeAreas=['meadow','ford','archive','roots','kessel','webwood'];
export const beforeEyeBosses=[...actOneBosses,...actTwoBosses];
export const actTwoWins=defeated=>actTwoBosses.filter(id=>defeated.includes(id)).length;

export const bossRooms={
  heart:{boss:'eye-keeper',name:'Halle des Auges',bounds:[-2.25,-6.94,11.65,5.75],side:'west',gate:1.55,ink:'#d9a09a'},
  archive:{boss:'archive-keeper',name:'Halle der Pegelmeister',bounds:[2.85,1.30,12.85,11.85],side:'west',gate:6.3,ink:'#a7c7b1'},
  gorge:{boss:'reaper',name:'Hof der Gebeine',bounds:[4.75,-2.30,13.75,11.20],side:'west',gate:2.40,ink:'#b489d4'},
  aurora:{boss:'frostwing',name:'Reifschwinges Horst',bounds:[.55,-6.45,13.50,6.85],side:'west',gate:.73,ink:'#b7e7ed'},
  roots:{boss:'root-watcher',name:'Wurzelkammer',bounds:[3.00,2.60,13.75,13.75],side:'west',gate:8.29,ink:'#d7bd85'},
  slag:{boss:'founder',name:'Glockengießerei',bounds:[.62,-5.75,11.70,4.85],side:'west',gate:.33,ink:'#ecbd8d'},
  sluiceworks:{boss:'sluice-warden',name:'Schleusenhalle',bounds:[-6.82,-9.41,6.82,6.43],side:'south',gate:0,ink:'#a0ded5'}
};
export const arenaGateHalf=1.28;

export function bossEquipment(profile){
  const {weapon,offhand,armor,forged,talisman}=profile;
  return {weapon,offhand,armor:{...armor},talisman:Object.hasOwn(talismans,talisman)?talisman:null,forged:Object.fromEntries([weapon,offhand]
    .filter(id=>id && Object.hasOwn(forgePaths,forged[id])).map(id=>[id,forged[id]])),
    weaponLevels:Object.fromEntries([weapon,offhand].filter(Boolean).map(id=>[id,profile.weaponLevels?.[id]??0]))};
}

const boundary=mapLimit-.25;
const directions={east:[1,0],west:[-1,0],north:[0,-1],south:[0,1]};
const exitFor=(id,direction,lane,options={})=>{
  const [dx,dy]=directions[direction];
  return {index:areas.findIndex(area=>area.id===id),x:dx?dx*boundary:lane,y:dy?dy*boundary:lane,dx,dy,...options};
};
export const routes=areas.map(()=>[]);
function connect(from,fromExit,to,toExit){
  routes[areas.findIndex(area=>area.id===from)].push(exitFor(to,...fromExit));
  routes[areas.findIndex(area=>area.id===to)].push(exitFor(from,...toExit));
}
connect('meadow',['east',.55],'ford',['west',.55,{fordAmbush:true}]);
connect('ford',['east',1.8,{fordAmbush:true,boss:'ford-raider',gate:'Weg zum Schilfarchiv'}],'archive',['west',1.8]);
connect('archive',['east',-1.6,{boss:'archive-keeper',gate:'Weg zum Wurzelgewölbe'}],'roots',['west',.42]);
connect('roots',['east',-.6,{boss:'root-watcher',gate:'Weg nach Kesselstadt'}],'kessel',['west',.55]);
connect('kessel',['north',.4,{shaft:true,label:'Zur Versunkenen Zisterne'}],'cistern',
  ['south',0,{x:0,y:9.52,shaft:true,label:'Treppe nach Kesselstadt'}]);
connect('cistern',['north',-.28,{x:-.28,y:-8.27,shaft:true,gate:'Schott zum Wartungsgang',requires:[drainValve],
  requiredText:'Dreh das Ablaufventil mit ▼, um das Schott zu öffnen.',label:'In den Alten Schleusengang'}],
  'sluiceworks',['south',0,{x:0,y:9.52,shaft:true,label:'Zurück zur Versunkenen Zisterne'}]);
connect('kessel',['east',-6.2],'ashenwatch',['west',-.7]);
connect('ashenwatch',['east',.8],'slag',['west',1.55]);
connect('kessel',['south',.5],'aurora',['north',-5.8]);
connect('aurora',['south',-.3,{boss:'frostwing',gate:'Weg in die Nebelklamm'}],'gorge',['north',-3.85]);
connect('kessel',['east',5.75,{actTwoGate:true,gate:'Siegel zum Spinnenhain'}],'webwood',['west',1.1]);
connect('webwood',['east',1.1,{boss:spiderQueen.bossId,gate:'Netz zum Schrein des Auges'}],'sanctum',['west',.55]);
connect('sanctum',['east',-8.8,{x:11.5,y:-8.8,finalGate:true,gate:'Treppe zur Herzkammer',label:'Zur Herzkammer'}],
  'heart',['west',8.4,{x:-11.5,y:8.4,finalGate:true,label:'Zurück zum Schrein des Auges'}]);
connect('kessel',['south',-8.6,{door:true,label:'Casino'}],'casino',['south',0,{x:0,y:12.3,door:true,label:'Nach Kesselstadt'}]);
connect('kessel',['north',-5.8,{y:-9,door:true,label:'Trophäenzimmer'}],
  'trophyhall',['south',0,{y:trophyHallBounds.south-.25,door:true,label:'Zurück nach Kesselstadt'}]);
for(let i=1;i<undergroundRegions.length;i++)
  connect(undergroundRegions[i-1],['east',0],undergroundRegions[i],['west',0]);
for(const [branch,cityGate,branchGate,id,boss] of [
  ['sluiceworks',['north',6.55],['south',-6.2],'serpent-return','sluice-warden'],
  ['slag',['east',-10.2],['west',-6.94],'service-shaft','founder'],
  ['gorge',['south',7.1],['north',6.5],'reaper-return','reaper'],
  ['ford',['west',7.1],['east',-7.6],'ford-city-return','root-watcher']
]){
  connect('kessel',[...cityGate,{shaft:true,shortcut:id,hiddenUntilOpen:true,opensFrom:areas.find(area=>area.id===branch).name}],
    branch,[...branchGate,{shaft:true,shortcut:id,boss,hiddenUntilOpen:true,canUnlock:true,label:'Abkürzung nach Kesselstadt'}]);
}

export const enemyMoves = {
  bandit:{range:1.85,reach:1.72,arc:.70,windup:.48,recovery:.72,height:1.28},
  archer:{range:6.4,windup:1.05,spread:[0],recovery:1.22,height:1.45},
  shieldGuard:{range:1.78,reach:2.16,arc:.78,windup:.86,recovery:1.05,height:1.45},
  skeleton:{range:1.77,reach:1.98,arc:.75,windup:.77,recovery:.88,height:1.36},
  stalker:{range:2.9,windup:.64,lunge:.36,speed:8.1,hit:.86,height:1.04},
  beetle:{range:4.15,windup:.94,lunge:.58,speed:7.6,hit:1.04,height:1.02},
  spider:{range:4.7,windup:.94,spread:[-.19,0,.19],recovery:1.36,height:.87},
  wisp:{range:4.2,windup:.82,spread:[0],recovery:1.15,height:1.38},
  mite:{range:1.85,windup:.46,lunge:.29,speed:5.8,hit:.56,height:.52},
  newt:{range:2.33,windup:.54,lunge:.32,speed:6.12,hit:.66,height:.62}
};

export const glyphs = '01ABCDEF{}[]<>/+=.';
