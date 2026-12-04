export const weapons = {
  fists:{name:'Fäuste',tier:0,damage:12,reach:1.04,cost:12,duration:.32,impact:.20,color:'#cacfcc'},
  blade:{name:'Wanderklinge',tier:0,damage:24,reach:2.05,cost:22,duration:.46,impact:.29,length:.88,width:.105,color:'#a8ffe2'},
  axe:{name:'Spaltaxt',tier:1,damage:46,reach:1.85,cost:32,duration:.68,impact:.35,length:.82,width:.24,color:'#ffc58b'},
  spear:{name:'Dornspeer',tier:1,damage:30,reach:2.85,cost:19,duration:.48,impact:.25,length:1.28,width:.071,color:'#bed6ff'},
  ember:{name:'Glutklinge',tier:2,damage:40,reach:2.38,cost:25,duration:.49,impact:.29,length:1.04,width:.12,color:'#ffc581'}
};

export function normalizeWeaponLoadout(profile) {
  if(!profile.unlocked.includes(profile.weapon)){
    profile.weapon=(profile.unlocked.includes(profile.offhand)?profile.offhand:profile.unlocked[0])||'fists';
  }
  if(!profile.unlocked.includes(profile.offhand) || profile.weapon===profile.offhand) profile.offhand=null;
  return profile;
}

export const weaponTiers = [
  {name:'Gewöhnlich',color:'#b8c5c6'},
  {name:'Selten',color:'#9cc9fb'},
  {name:'Legendär',color:'#ffc581'}
];

export const armorItems = {
  starter:{name:'Flickwams',slot:'body',guard:.06,colors:['#787673','#4f4944','#35312f']},
  jackpot:{name:'Vergoldeter Schuppenpanzer',slot:'body',guard:.19,colors:['#c3a773','#887250','#5a4837']},
  woven:{name:'Wanderermantel',slot:'body',guard:.12,colors:['#68746c','#3c504b','#293b39']},
  guard:{name:'Furtpanzer',slot:'body',guard:.26,colors:['#a4a8a2','#626d70','#414d53']},
  hood:{name:'Schleierhaube',slot:'head',guard:.09,colors:['#777884','#4b4c5d','#343440']},
  helm:{name:'Schreinmaske',slot:'head',guard:.17,colors:['#afa293','#6e6266','#473e46']},
  reed:{name:'Schilfpanzer',slot:'body',guard:.22,colors:['#81917b','#4e6458','#334a43']}
};

export const armorMachine = {x:-1.6,y:.62,loss:.40,keep:.25};

export const armorSlots = {head:'Kopf',body:'Körper'};

export const rollDuration = .46;

export const abilitySpecs = {
  pulse:{name:'Runenstoß',cost:30,recharge:7},
  ward:{name:'Steinhaut',cost:22,recharge:12}
};

export const potions = {heal:{name:'Zigarette',restore:'45 LP',amount:45,duration:1.05,commit:.57},focus:{name:'Energy',restore:'60 AP',amount:60,duration:.89,commit:.61}};

export const talents = {
  vigor:{name:'Vitalität',effect:'+25 maximales Leben'},
  breath:{name:'Tiefer Atem',effect:'+20 maximale Ausdauer'},
  edge:{name:'Geschärfte Klinge',effect:'+20 % Waffenschaden'},
  renewal:{name:'Zweiter Atem',effect:'+30 % Ausdauerregeneration',requires:'breath'},
  tonic:{name:'Alchemie',effect:'+50 % Wirkung von Zigarette und Energy',requires:'vigor'},
  dual:{name:'Zwei Klingen',effect:'Zweite Waffe ausrüsten',requires:'edge'},
  pulse:{name:'Runenstoß',effect:'[1] Flächenschaden · 30 AP',requires:'dual'},
  ward:{name:'Steinhaut',effect:'[2] 4 Sek. Schadensschutz · 22 AP',requires:'tonic'},
  tumble:{name:'Federtritt',effect:'Ausweichrolle kostet 7 AP weniger',requires:'momentum'},
  momentum:{name:'Nachschub',effect:'+12 AP pro besiegtem Gegner',requires:'renewal'}
};

export const mapRadius = 13;

export const mapLimit = mapRadius-.65;

export const areas = [
  {id:'meadow',name:'Mooswiese',shrine:{x:-.88,y:3.25},treasure:[
    {x:-4.6,y:1.55,loot:{axe:1,heal:2}},
    {x:-5.05,y:-5.14,loot:{focus:2}},
    {id:'woven',x:-3.95,y:4.7,loot:{woven:1,sigil:2}},
    {id:'hood',x:3.85,y:-4.55,loot:{hood:1,sigil:1}},
    {id:'root',x:-9.75,y:7.8,loot:{heal:2,focus:1}}
  ],encounter:[
    {x:1.6,y:-1.6,hp:64,damage:13,speed:1.75,small:true,variant:0},
    {x:3.85,y:1.65,hp:52,damage:12,speed:1.6,small:true,variant:1},
    {x:4.6,y:-3.15,hp:49,damage:10,speed:2.05,small:true,variant:2},
    {x:6.7,y:2.65,hp:54,damage:12,speed:3.05,kind:'stalker'},
    {x:-7.6,y:-3.3,hp:45,damage:10,speed:2.6,kind:'stalker'},
    {x:-8.8,y:5.2,hp:65,damage:13,speed:2.75,kind:'stalker'}
  ]},
  {id:'ford',name:'Versunkene Furt',shrine:{x:-7.1,y:1.55},treasure:[
    {x:4.7,y:3.85,loot:{spear:1,focus:2}},
    {x:-4.6,y:1.55,loot:{heal:2}},
    {id:'guard',x:-2.2,y:-4.5,loot:{guard:1,sigil:2}},
    {id:'bank',x:7.7,y:6.25,loot:{heal:1,focus:1}}
  ],encounter:[
    {x:2,y:-2,hp:144,damage:25,speed:2.05,splits:true},
    {x:-.65,y:4,hp:68,damage:15,speed:2.18,small:true,variant:0},
    {x:4.25,y:2.25,hp:78,damage:16,speed:2.05,small:true,variant:2},
    {x:-6.6,y:-4.7,hp:63,damage:15,speed:1.75,kind:'wisp'},
    {x:7.45,y:4.8,hp:72,damage:17,speed:2.85,kind:'stalker'}
  ]},
  {id:'sanctum',name:'Schrein des Auges',shrine:{x:-7.15,y:1.7},treasure:[
    {x:-4.6,y:1.55,loot:{heal:2,focus:2}},
    {id:'helm',x:-3.6,y:-4.2,loot:{helm:1,sigil:2}},
    {id:'ember',x:5.7,y:-.5,requiresBoss:'eye-keeper',loot:{ember:1}}
  ],encounter:[
    {x:3.2,y:-2.2,hp:228,damage:38,speed:2.48,splits:true,boss:true,bossId:'eye-keeper',name:'Hüter des Auges'},
    {x:.7,y:2.8,hp:83,damage:19,speed:2.25,small:true,variant:2},
    {x:-2.75,y:-2.85,hp:91,damage:20,speed:2.5,small:true,variant:1},
    {x:4.9,y:2.8,hp:101,damage:22,speed:2.4,small:true,variant:0},
    {x:7.2,y:-4.65,hp:92,damage:22,speed:2.1,kind:'wisp'},
    {x:-5.15,y:5.7,hp:88,damage:19,speed:3.4,kind:'stalker'},
    {x:5.65,y:6.4,hp:91,damage:21,speed:2.03,kind:'wisp'}
  ]},
  {id:'archive',name:'Schilfarchiv',optional:true,entry:{x:1.55,y:-mapLimit+1.35},
    shrine:{x:1.62,y:-8.5},treasure:[
      {id:'reed',x:7.75,y:5.4,requiresBoss:'archive-keeper',loot:{reed:1,sigil:1}},
      {id:'vault',x:-7.6,y:5.9,loot:{heal:2,focus:2}}
    ],encounter:[
      {x:4.7,y:-4.55,hp:77,damage:14,speed:2.4,kind:'wisp'},
      {x:-4.9,y:-.88,hp:84,damage:17,speed:2.88,kind:'stalker'},
      {x:4.75,y:3.7,hp:92,damage:17,speed:1.89,kind:'wisp'},
      {x:8.4,y:5.05,hp:184,damage:26,speed:2.18,boss:true,bossId:'archive-keeper',name:'Die Schilfwache'},
      {x:-6.85,y:4.5,hp:73,damage:16,speed:2.54,kind:'stalker'}
    ]}
];

const east=mapLimit-.25;
const west=-east;
export const routes=[
  [{index:1,x:east,y:.55,dx:1,dy:0}],
  [{index:0,x:west,y:.55,dx:-1,dy:0},{index:2,x:east,y:.55,dx:1,dy:0},
    {index:3,x:1.55,y:east,dx:0,dy:1}],
  [{index:1,x:west,y:.55,dx:-1,dy:0},{index:3,x:-.8,y:east,dx:0,dy:1,shortcut:'sluice'}],
  [{index:1,x:1.55,y:west,dx:0,dy:-1},{index:2,x:east,y:.55,dx:1,dy:0,shortcut:'sluice',canUnlock:true}]
];

export const glyphs = '01ABCDEF{}[]<>/+=.';
