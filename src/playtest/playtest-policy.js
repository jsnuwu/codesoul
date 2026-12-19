import { abilitySpecs, potions, depthSurface, undergroundRegions, wardrobeItems } from '../config/data.js';

const playtestDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const playtestAngleDelta=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));

const playtestPress=(name,keys,ms=175,interaction,target)=>({name,keys,ms,interaction,target});
const playtestClick=(name,click,interaction,target)=>({name,click,keys:[],ms:115,interaction,target});
const playtestWaitAction=(name='Animation abwarten',ms=130)=>playtestPress(name,[],ms);

export const playtestStyles={
  entdecker:{name:'Entdecker',rest:.62,engage:2.35,rush:false},
  vorsichtig:{name:'Vorsichtig',rest:.82,engage:1.85,rush:false},
  aggressiv:{name:'Aggressiv',rest:.34,engage:4.6,rush:false},
  speedrun:{name:'Speedrun',rest:.5,engage:2.0,rush:true}
};
export const playtestEndings=['share','release'];
export const playtestModes=['campaign','explore'];

export function createPlaytestPlan({style='entdecker',ending='share',mode='campaign',survey,retries=0,allBosses=false}={}){
  if(!Object.hasOwn(playtestStyles,style)) throw new Error('Unbekannter Spielstil: '+style);
  if(!playtestEndings.includes(ending)) throw new Error('Unbekanntes Ende: '+ending);
  if(!playtestModes.includes(mode)) throw new Error('Unbekannter Testmodus: '+mode);
  const tuning=style==='speedrun' && retries>0
    ?{...playtestStyles.speedrun,rush:false,rest:.68}
    :playtestStyles[style];
  return {mode,allBosses,survey:survey??{seen:new Set(),attempted:new Set(),spent:new Map()},visits:new Map(),attempts:new Map(),goal:null,focus:0,
    spent:new Map(),progress:'',stuck:new Set(),events:[],
    style,ending,tuning};
}

function playtestMove(state,target,plan,name,{keys=[],ms=170,precise=false,crossExit=false}={}){
  const {player}=state;
  const point=target.navigation?.step??target;
  const angle=Math.atan2(point.y-player.y,point.x-player.x);
  const penalty=direction=>{
    const x=Math.round(player.x+Math.cos(direction.angle)*.8);
    const y=Math.round(player.y+Math.sin(direction.angle)*.8);
    return Math.min(.95,(plan.visits.get(state.area+'/'+x+'/'+y)??0)*.13);
  };
  const walkingExits=crossExit?[]:[...state.exits,...state.bearings].filter(exit=>exit.walk && !exit.locked);
  const stepLength=keys.includes(' ')?2.4:ms*(keys.includes('Shift')?.006:.004);
  const withinRegion=direction=>{
    const dx=Math.cos(direction.angle)*stepLength,dy=Math.sin(direction.angle)*stepLength;
    return !walkingExits.some(exit=>{
      const outward=dx*exit.dx+dy*exit.dy;
      if(outward<=0) return false;
      const intoGate=(player.x-exit.x)*exit.dx+(player.y-exit.y)*exit.dy;
      if(intoGate+outward<=.10) return false;
      const crossing=Math.max(0,(.10-intoGate)/outward);
      return Math.abs((player.x+dx*crossing-exit.x)*exit.dy-(player.y+dy*crossing-exit.y)*exit.dx)<1.17;
    });
  };
  const ranked=state.directions.filter(direction=>direction.free && withinRegion(direction)).map(direction=>({
    direction,cost:playtestAngleDelta(direction.angle,angle)+(precise||target.navigation?.step?0:penalty(direction))
  })).sort((a,b)=>a.cost-b.cost);
  const chosen=ranked[0]?.direction;
  if(!chosen) return playtestWaitAction('Kein freier Schritt im Nahbereich',145);
  return playtestPress(name,[...chosen.keys,...keys],ms);
}

function playtestMenu(state,plan){
  const {menu,menuOptions:options,upgrades,weapon}=state;
  const tab=id=>playtestClick('Register '+id+' öffnen','[data-tab="'+id+'"]');
  const select=id=>playtestClick('Gegenstand ansehen','[data-inventory-item="'+id+'"]');
  if(menu==='casino' && plan.barFor && state.nearby.site==='casino-bar'){
    if(state.barTime>0) plan.preparedFor=plan.barFor;
    else if(options.casino?.includes('espresso'))
      return playtestClick('Espresso vor dem Bosskampf bestellen','[data-casino-action="espresso"]','casino','espresso');
    else if(!options.casino?.length && (plan.casinoWaiting??0)<15){
      plan.casinoWaiting=(plan.casinoWaiting??0)+1;
      return playtestWaitAction('Auf die Bar warten',160);
    }
    if(!options.casino?.includes('espresso')) plan.preparedFor=plan.barFor;
    return playtestPress('Bar verlassen',['Escape'],100);
  }
  if(menu==='casino'){
    const table=state.sites.find(site=>site.id===state.nearby.site)?.casino;
    if(!plan.casinoPlayed?.has(table)){
      const action=['stand','deal','red','espresso'].find(choice=>options.casino?.includes(choice));
      if(action){
        if(action!=='deal') (plan.casinoPlayed??=new Set()).add(table);
        return playtestClick(action==='espresso'?'Espresso an der Bar bestellen':action==='red'?'Beim Roulette auf Rot setzen':'Blackjack spielen',
          '[data-casino-action="'+action+'"]','casino',action);
      }
      if(!options.casino?.length && (plan.casinoWaiting??0)<15){
        plan.casinoWaiting=(plan.casinoWaiting??0)+1;
        return playtestWaitAction('Auf den Tisch warten',180);
      }
    }
  }
  if(menu==='machine' && !plan.casinoPlayed?.has('slots')){
    (plan.casinoPlayed??=new Set()).add('slots');
    const stake=['coins','focus','heal','mana'].find(id=>options.casinoStakes?.includes(id));
    if(stake) return playtestClick('Am Automaten spielen','[data-casino-stake="'+stake+'"]','casino','slots');
  }
  if(menu==='service'){
    const item=options.wardrobeBuy.find(id=>wardrobeItems[id].price<=state.coins &&
      !state.wardrobeOwned.some(owned=>wardrobeItems[owned].slot===wardrobeItems[id].slot));
    if(item) return playtestClick('Für die Garderobe einkaufen','[data-wardrobe-buy="'+item+'"]','wardrobe',item);
  }
  if(menu==='bank' && !plan.bankUsed){
    plan.bankUsed=true;
    const action=state.coins>=100 && options.bank.includes('deposit')?'deposit':
      state.coins<30 && options.bank.includes('withdraw')?'withdraw':null;
    if(action) return playtestClick(action==='deposit'?'Taler bei der Bank einzahlen':'Taler von der Bank abheben',
      '[data-bank-action="'+action+'"]','bank',action);
  }
  if(menu==='merchant'){
    if(options.confirm || options.loading) return playtestWaitAction();
    if(options.quests.includes('start'))
      return playtestClick('Mara Hilfe anbieten','[data-delivery-action="start"]','quest','start');
    if(options.quests.includes('return'))
      return playtestClick('Maras Lieferung zurückgeben','[data-delivery-action="return"]','quest','return');
    if(options.selectedTab==='forge' && options.forge.includes('upgrade'))
      return playtestClick('Waffe am Schmied aufwerten','[data-forge="upgrade"]','forge','upgrade');
    if(options.tabs.includes('forge') && options.selectedTab!=='forge' && upgrades.canUpgrade)
      return tab('forge');
    const supplies=[];
    if(state.stock.heal+state.healingReserve<state.healingLimit && options.merchant==='kessel-mara') supplies.push('heal');
    if(weapon.ranged && state.arrows<12) supplies.push('arrows');
    supplies.push(...upgrades.weaponOffers);
    if(state.coins>=2500 && !state.armorOwned.includes('summonerHood')) supplies.push('summonerHood');
    if(state.talents.includes('rift') && state.stock.mana<1) supplies.push('mana');
    if(options.selectedTab!=='buy' && options.tabs.includes('buy') && supplies.length)
      return tab('buy');
    const item=supplies.find(id=>options.trades.includes(id));
    if(item) return playtestClick('Beim Händler kaufen','[data-trade-item="'+item+'"]','shop',item);
    if(options.merchant==='kessel-mara' && ['idle','found'].includes(state.delivery) && options.selectedTab!=='delivery')
      return tab('delivery');
  }
  if(menu==='bag'){
    const outfit=state.wardrobeOwned.find(id=>!state.wardrobe[wardrobeItems[id].slot]);
    if(plan.mode==='explore' && outfit)
      return options.selectedTab==='wardrobe'
        ?playtestClick('Kosmetik anlegen','[data-wardrobe-equip="'+outfit+'"]','wardrobe',outfit)
        :tab('wardrobe');
    const armor=upgrades.armor[0];
    const id=armor??(upgrades.weapon!==weapon.id?upgrades.weapon:null);
    if(id){
      if(!options.items.includes(id)) return tab(armor?'armor':'weapons');
      if(options.selected!==id) return select(id);
      if(options.equip) return playtestClick('Ausrüstung anlegen','[data-action="equip"]','equip',id);
    }
    plan.bagBlocked=JSON.stringify(upgrades);
  }
  if(menu==='skills'){
    const order=plan.mode==='explore'?['edge','rift','vigor','breath','dual','pulse','tonic','ward','celerity','renewal','momentum','tumble']:
      ['edge','rift','vigor','breath','celerity','tonic','ward','renewal','momentum','tumble','dual','pulse'];
    const skill=order
      .find(id=>options.skills.includes(id));
    if(skill) return playtestClick('Talent lernen','[data-skill="'+skill+'"]','talent',skill);
    plan.skillsBlocked=state.points;
  }
  return playtestPress('Menü schließen',['Escape'],100);
}

function playtestCombat(state,plan,nearest,threat){
  const {player,weapon,talents,abilities}=state;
  const target=nearest.queenLegs?.slice().sort((a,b)=>{
    const score=p=>playtestDistance(p,player)+.42*playtestAngleDelta(Math.atan2(p.y-player.y,p.x-player.x),player.aim);
    return score(a)-score(b);
  })[0];
  if(target) nearest={...nearest,...target};
  const gap=playtestDistance(nearest,player);
  const planned=nearest.boss?'Boss':'Gegner';
  const face=Math.atan2(nearest.y-player.y,nearest.x-player.x);
  const faced=playtestAngleDelta(face,player.aim)<(weapon.ranged?.405:.70);
  const rollCost=talents.includes('tumble')?20:27;
  if(threat){
    const toward=Math.atan2(threat.y-player.y,threat.x-player.x);
    if(weapon.shield && player.stamina>=32 && playtestAngleDelta(toward,player.aim)<.95)
      return playtestPress('Schild gegen angekündigten Angriff halten',['c'],Math.max(180,(threat.windup+.07)*1000));
    if(player.stamina>=rollCost){
      const angle=toward+(plan.focus%2?.84:-.84)*Math.PI;
      plan.focus++;
      return playtestMove(state,{x:player.x+Math.cos(angle)*2,y:player.y+Math.sin(angle)*2},plan,
        'Angriff seitlich ausrollen',{keys:[' '],ms:350,precise:true});
    }
    return playtestMove(state,{x:2*player.x-threat.x,y:2*player.y-threat.y},plan,'Abstand gewinnen und Ausdauer erholen');
  }
  if(talents.includes('ward') && !state.ward && abilities.ward===0 && player.hp<player.hpMax*.57 &&
     player.mana>=abilitySpecs.ward.cost && gap<3.9) return playtestPress('Steinhaut vor dem nächsten Treffer nutzen',['2']);
  if(!target && talents.includes('rift') && abilities.rift===0 && player.mana>=abilitySpecs.rift.cost && !nearest.hand && (gap>3.1 || nearest.opening>.73) &&
     (nearest.boss || state.foes.filter(foe=>foe.ready).length>=2))
    return playtestPress('Glutriss bis zum Auslösen halten',['3'],Math.ceil(abilitySpecs.rift.charge*1000)+35);
  if(talents.includes('pulse') && abilities.pulse===0 && player.mana>=abilitySpecs.pulse.cost && gap<2.6 &&
     state.foes.filter(foe=>playtestDistance(foe,player)<2.6).length>1)
    return playtestPress('Mehrere Gegner mit Runenstoß treffen',['1']);
  const finishingHit=!weapon.ranged && nearest.hp<=weapon.damage && !nearest.shielded;
  const reserve=nearest.opening>0 || finishingHit?0:nearest.windup||nearest.boss?rollCost:12;
  if(gap<weapon.reach-.10 && faced && player.stamina>=weapon.cost+reserve)
    return playtestPress(target?'Spinnenbein angreifen':weapon.ranged?'Bogen spannen':nearest.opening>0?'Konterfenster nutzen':planned+' angreifen',['j'],weapon.ranged?650:150);
  if(player.stamina<weapon.cost+reserve && gap<3.1){
    if(plan.tuning.rush && (nearest.opening>.24 || gap>weapon.reach+.45))
      return playtestWaitAction('Ausdauer im sicheren Abstand erholen',160);
    return playtestMove(state,{x:2*player.x-nearest.x,y:2*player.y-nearest.y},plan,'Ausdauer mit Abstand erholen');
  }
  if(weapon.ranged && gap<2.1)
    return playtestMove(state,{x:2*player.x-nearest.x,y:2*player.y-nearest.y},plan,'Abstand für den nächsten Pfeil gewinnen',{ms:180,precise:true});
  return playtestMove(state,nearest,plan,target?'Spinnenbein ins Visier nehmen':planned+' ins Visier nehmen',{precise:true,ms:gap<1.6?65:155});
}

function playtestGiveUp(state,plan,id,name,reason){
  if(plan.stuck.has(id)) return null;
  plan.stuck.add(id);
  plan.events.push({type:'stuck',message:name,target:id,area:state.area,region:state.region,reason,
    notice:state.notice,prompt:state.prompt,player:{x:state.player.x,y:state.player.y}});
  return null;
}

function playtestTarget(state,plan,target,name,near,interaction){
  if(!target) return null;
  const id=state.area+'/'+(target.id??target.destination??name);
  if(plan.stuck.has(id)) return null;
  const spent=(plan.spent.get(id)??0)+1;
  plan.spent.set(id,spent);
  if(spent>180) return playtestGiveUp(state,plan,id,name,'Ziel nach vielen Versuchen nicht erreicht');
  if(plan.goal?.id!==id) plan.goal={id,x:state.player.x,y:state.player.y,stalls:0};
  const moved=Math.hypot(plan.goal.x-state.player.x,plan.goal.y-state.player.y)>.15;
  if(moved) Object.assign(plan.goal,{x:state.player.x,y:state.player.y,stalls:0});
  else if(++plan.goal.stalls>12) return playtestGiveUp(state,plan,id,name,'Kein Vorankommen');
  const other=state.nearby.bossRest && interaction==='travel'?state.bossRest:
    state.sites.find(site=>site.id===state.nearby.site);
  if((near || playtestDistance(state.player,target)<1.1) && other && other.id!==target.id && ['talk','travel','shrine'].includes(interaction)){
    const dx=target.x-other.x,dy=target.y-other.y,length=Math.hypot(dx,dy)||1;
    return playtestMove(state,{x:target.x+dx/length*.66,y:target.y+dy/length*.66},plan,name,{ms:120,precise:true});
  }
  if(near){
    if((plan.attempts.get(id)??0)>=7 && interaction!=='travel') return playtestGiveUp(state,plan,id,name,'Interaktion ohne Wirkung');
    plan.attempts.set(id,(plan.attempts.get(id)??0)+1);
    if(plan.mode==='explore' && ['talk','loot'].includes(interaction)) plan.survey.attempted.add(target.id);
    return playtestPress(name,['e'],interaction==='travel'?340:155,interaction,target.id);
  }
  if(target.navigation?.reachable===false) return null;
  const gap=playtestDistance(state.player,target);
  if(gap<1.7 && interaction!=='travel'){
    plan.goal.close=(plan.goal.close??0)+1;
    if(plan.goal.close>8){
      const angle=Math.floor(plan.goal.close/8)*Math.PI/3;
      return playtestMove(state,{x:target.x+Math.cos(angle)*1.15,y:target.y+Math.sin(angle)*1.15},plan,name,{ms:150,precise:true});
    }
  }
  return playtestMove(state,target,plan,name,{ms:gap<1.9?120:190});
}

export function chooseAction(state,plan,strategy='weiter'){
  const {player,weapon,shrine,foes,exits,sites,chests,arena}=state;
  if(plan.mode==='explore'){
    for(const entry of [...sites,...chests]){
      if(plan.survey.seen.has(entry.id)) continue;
      plan.survey.seen.add(entry.id);
      plan.events.push({type:'survey-seen',target:entry.id,area:state.area,region:state.region});
    }
  }
  const tile=state.area+'/'+Math.round(player.x)+'/'+Math.round(player.y);
  plan.visits.set(tile,(plan.visits.get(tile)??0)+1);
  if(state.menu) return playtestMenu(state,plan);
  if(state.bossArrival) return playtestWaitAction('Bossauftritt abwarten',160);
  if(state.enteringDepth) return playtestWaitAction('Landung in der Tiefe abwarten',180);
  if(player.potion || player.recovery>0) return playtestWaitAction();
  if(state.danger?.kind==='armSweep' && state.danger.remaining<=.26 && player.stamina>=27){
    const angle=state.danger.angle+Math.PI*.5;
    return playtestMove(state,{x:player.x+Math.cos(angle)*2,y:player.y+Math.sin(angle)*2},plan,
      'Durch den Armschlag rollen',{keys:[' '],ms:390,precise:true});
  }
  if(state.danger?.kind==='armSweep' && state.danger.remaining<.60)
    return playtestWaitAction('Auf den Armschlag warten',85);
  if(['foundry','founderSwing'].includes(state.danger?.kind)){
    const bank=state.danger.safe.filter(point=>point.navigation.reachable)
      .sort((a,b)=>playtestDistance(a,player)-playtestDistance(b,player))[0];
    if(bank){
      const swing=state.danger.kind==='founderSwing';
      if(swing && playtestDistance(player,bank)<.22) return playtestWaitAction('Glockenschlag außerhalb der Trefferzone abwarten',100);
      return playtestMove(state,bank,plan,swing?'Aus der markierten Trefferzone treten':'Von der glühenden Gussrinne wegtreten',
        {ms:140,keys:swing?['Shift']:[],precise:true});
    }
  }
  if(state.danger?.kind==='spiderQueen'){
    const safe=state.danger.safe.filter(point=>point.navigation.reachable)
      .sort((a,b)=>playtestDistance(a,player)-playtestDistance(b,player))[0];
    if(safe){
      const keys=player.stamina>=(state.talents.includes('tumble')?20:27)?[' ']:['Shift'];
      const name={web:'Aus dem Netz ausweichen',poison:'Giftfeld verlassen',leg:'Dem Beinschlag ausweichen'}[state.danger.attack];
      return playtestMove(state,safe,plan,name,{keys,ms:keys[0]===' '?390:175,precise:true});
    }
  }
  if(state.danger?.kind==='markedAttack' && state.danger.safe.length){
    const dodge=state.danger.remaining<=.26 && player.stamina>=(state.talents.includes('tumble')?20:27);
    return playtestMove(state,state.danger.safe[0],plan,state.danger.attack+' ausweichen',
      {keys:dodge?[' ']:['Shift'],ms:dodge?360:155,precise:true});
  }
  if(state.danger && !['armSweep','foundry','founderSwing','spiderQueen','markedAttack'].includes(state.danger.kind)){
    if(!['frostDive','laser'].includes(state.danger.kind) && state.danger.safe.some(point=>playtestDistance(point,player)<1.17))
      return playtestWaitAction('Im sicheren Kreis auf den Augenimpuls warten',120);
    const safe=[...state.danger.safe].filter(point=>point.navigation.reachable)
      .sort((a,b)=>playtestDistance(a,player)-playtestDistance(b,player))[0];
    if(safe) return playtestMove(state,safe,plan,state.danger.kind==='frostDive'?
      'Aus dem Landekreis sprinten':state.danger.kind==='laser'?'Dem Laser ausweichen':'Zum grünen Schutzkreis laufen',{keys:['Shift'],ms:150,precise:true});
  }

  const hint=/mit (\d)\b/.exec(state.notice);
  if(hint && !foes.length && state.ms-(plan.hintAt??-Infinity)>3000){
    plan.hintAt=state.ms;
    return playtestPress('Hinweis befolgen · Taste '+hint[1],[hint[1]]);
  }
  const ranked=[...foes].sort((a,b)=>(a.shielded-b.shielded)*20+
    (Number(b.hand && b.opening>0)-Number(a.hand && a.opening>0))*4+
    playtestDistance(a,player)-playtestDistance(b,player));
  const nearest=ranked[0];
  const fleeing=ranked.find(foe=>foe.bandit?.mode==='escape');
  if(fleeing){
    return playtestMove(state,fleeing,plan,'Den flüchtenden Banditen einholen',
      {keys:['Shift'],ms:180,precise:true});
  }
  const shadow=ranked.find(foe=>foe.bandit?.shadowPhase==='reveal');
  if(shadow && player.stamina>=27){
    const toward=Math.atan2(shadow.y-player.y,shadow.x-player.x);
    return playtestMove(state,{x:player.x-Math.cos(toward)*2,y:player.y-Math.sin(toward)*2},plan,
      'Schattenstich ausrollen',{keys:[' '],ms:390,precise:true});
  }
  const gap=nearest?playtestDistance(nearest,player):Infinity;
  const threat=ranked.find(foe=>playtestDistance(foe,player)<(foe.boss?4.7:3.0) &&
    (foe.lunge || foe.windup>0 && foe.windup<.29));
  const dangerous=Boolean(nearest && gap<3.8 && (nearest.ready||nearest.windup));
  const {tuning}=plan;
  const bossCombat=Boolean(state.bossFight || ranked.some(foe=>foe.boss && foe.ready));
  const healNeeded=player.hp<player.hpMax*(bossCombat?.55:.45);
  if(healNeeded && state.stock.heal){
    const readyIn=state.potion==='heal'?0:.13;
    const commit=potions.heal.commit+readyIn;
    const safe=ranked.every(foe=>{
      if(!foe.ready && !foe.windup) return true;
      const range=playtestDistance(foe,player);
      if(foe.lunge) return range>7;
      if(foe.windup>0) return foe.windup>commit+.08 || range>(foe.boss?7:4);
      return Math.max(foe.recovery,foe.opening??0)-.12>commit || range>(foe.boss?4.6:3.1) ||
        range>3.4 && foe.boss && state.ms-(plan.healRollAt??-Infinity)<700;
    });
    if(safe && !state.danger){
      if(state.potion!=='heal') return playtestPress('Heiltrank in den Schnellslot wechseln',['f'],130);
      return playtestPress('Heiltrank trinken',['x'],350);
    }
    if(nearest && !state.danger){
      const away=Math.atan2(player.y-nearest.y,player.x-nearest.x);
      const retreat={x:player.x+Math.cos(away)*2,y:player.y+Math.sin(away)*2};
      const rollCost=state.talents.includes('tumble')?20:27;
      if((threat || gap<2.8) && player.stamina>=rollCost && state.ms-(plan.healRollAt??-Infinity)>820){
        const action=playtestMove(state,retreat,plan,'Zum Heilen aus dem Nahkampf rollen',{keys:[' '],ms:390,precise:true});
        if(action.keys.includes(' ')){
          plan.healRollAt=state.ms;
          return action;
        }
      }
      if(!threat) return playtestMove(state,retreat,plan,'Abstand zum Heilen gewinnen',{ms:240,keys:['Shift'],precise:true});
    }
  }
  if(!dangerous && state.stock.mana && player.mana<21){
    if(state.potion!=='mana') return playtestPress('Manatrank in den Schnellslot wechseln',['f'],130);
    return playtestPress('Manatrank trinken',['x'],350);
  }
  if(!dangerous && state.stock.focus && player.stamina<player.staminaMax*.35){
    if(state.potion!=='focus') return playtestPress('Ausdauertrank in den Schnellslot wechseln',['f'],130);
    return playtestPress('Ausdauertrank trinken',['x'],350);
  }
  if(!dangerous && state.pet?.hp>0 && state.pet.hp<state.pet.maxHp*.62 && state.stock.heal>1 &&
     !healNeeded && playtestDistance(player,state.pet)<2.25)
    return playtestPress('Kohlenfuchs mit Heiltrank versorgen',['g'],350);
  if(state.area==='ford' && state.bossFight && healNeeded && !state.stock.heal && !state.danger &&
     !threat && shrine.navigation.reachable){
    if(!state.nearby.shrine)
      return playtestMove(state,shrine,plan,'Ohne Heiltrank zum Furt-Schrein zurückziehen',{keys:['Shift'],ms:200});
    if(ranked.every(foe=>!foe.ready || playtestDistance(player,foe)>=3.2))
      return playtestPress('Während des Überfalls am Furt-Schrein rasten',['e'],155,'shrine');
  }
  if(nearest && (threat || dangerous || gap<tuning.engage || arena?.inside ||
     ['ford','webwood'].includes(state.area) && state.bossFight ||
     strategy==='kämpfen' && gap<5.2))
    return playtestCombat(state,plan,nearest,threat);
  if(state.points>0 && plan.skillsBlocked!==state.points) return playtestPress('Talentbaum öffnen',['k']);
  if((state.upgrades.armor.length || state.upgrades.weapon!==weapon.id || plan.mode==='explore' &&
      state.wardrobeOwned.some(id=>!state.wardrobe[wardrobeItems[id].slot])) && plan.bagBlocked!==JSON.stringify(state.upgrades)) return playtestPress('Ausrüstung vergleichen',['i']);

  if(state.echo && playtestDistance(player,state.echo)<7){
    const recover=playtestTarget(state,plan,state.echo,'Verlorene Beute bergen',state.nearby.echo,'echo');
    if(recover) return recover;
  }

  if(!arena?.inside && (!shrine.active || !shrine.checkpoint || state.healingReserve>0 && state.stock.heal<state.healingLimit ||
     state.pet?.hp===0 || player.hp<player.hpMax*(strategy==='rasten'?.78:tuning.rest) &&
     (playtestDistance(shrine,player)<6.5 || !state.stock.heal))){
    const rest=playtestTarget(state,plan,shrine,'Am Rastschrein rasten',state.nearby.shrine,'shrine');
    if(rest) return rest;
  }

  const progress=[state.known,state.defeated.length,state.collected.length,state.delivery,state.talents.length].join('/');
  if(plan.progress!==progress){
    plan.progress=progress;
    plan.spent.clear();plan.stuck.clear();plan.attempts.clear();
  }
  const expedition=playtestExpedition(state,plan);
  const barStop=plan.mode==='campaign' && ['kessel','casino'].includes(state.area) && expedition!==state.area &&
    state.barTime<=0 && state.coins>=18 && plan.preparedFor!==expedition;
  if(barStop) plan.barFor=expedition;
  const destination=barStop || plan.mode==='explore' && !plan.casinoVisited &&
    state.area==='kessel' && state.coins>=10?'casino':expedition;
  if(state.area==='casino') plan.casinoVisited=true;
  const solving=plan.mode==='explore'?playtestSolveSecret(state,plan):null;
  if(solving) return solving;
  const essential=state.storySites.filter(site=>playtestStorySite(state,site,destination,plan));
  if(state.area==='casino' && barStop){
    const bar=state.sites.find(site=>site.casino==='bar');
    const order=playtestTarget(state,plan,bar,'Zur Bar vor dem Bosskampf',bar?.id===state.nearby.site,'talk');
    if(order) return order;
    plan.preparedFor=expedition;
  }
  if(plan.mode==='explore' && state.area==='casino'){
    const tables=state.sites.filter(site=>site.casino && !plan.casinoPlayed?.has(site.casino) &&
      (site.casino==='bar'?state.coins>=18:state.coins>=10 || site.casino==='slots'));
    essential.unshift(...tables);
  }
  essential.sort((a,b)=>playtestDistance(player,a)-playtestDistance(player,b));
  const nearbySupplies=chests.filter(chest=>chest.id===state.nearby.chest ||
    (state.stock.heal<2 && playtestDistance(player,chest)<3.2) ||
    (state.defeated.length===0 && state.weapon.grade===1 && playtestDistance(player,chest)<4.4));
  const optional=(tuning.rush?nearbySupplies:[...chests,...sites.filter(site=>!site.known &&
    !essential.some(goal=>goal.id===site.id) && !site.casino && !site.finale && !site.quest && !site.blocked)])
    .filter(point=>plan.mode==='explore' || destination===state.area || playtestDistance(player,point)<4.4)
    .sort((a,b)=>playtestDistance(player,a)-playtestDistance(player,b));
  const candidates=plan.mode==='explore'
    ?[...essential.filter(site=>!site.finale),...optional,...essential.filter(site=>site.finale)]
    :[...essential,...optional];
  for(const candidate of candidates){
    const chest=Boolean(candidate.state);
    const action=playtestTarget(state,plan,candidate,chest?(candidate.state==='open'?'Beute einsammeln':'Kiste öffnen'):
      (candidate.npc?'Mit ':'Untersuchen · ')+candidate.name+(candidate.npc?' sprechen':''),
      chest?state.nearby.chest===candidate.id:state.nearby.site===candidate.id,chest?'loot':'talk');
    if(action) return action;
  }

  if(state.fordEmerging) return playtestWaitAction('Den Bodenausbruch abwarten',130);
  const fordApproach=playtestTarget(state,plan,state.fordApproach,'Straße zum Schilfarchiv folgen',false,'explore');
  if(fordApproach) return fordApproach;
  if(state.queenEmerging) return playtestWaitAction('Aufbau der Spinnenkönigin abwarten',130);
  const queenApproach=playtestTarget(state,plan,state.queenApproach,'In die Osthälfte des Spinnenhains gehen',false,'explore');
  if(queenApproach) return queenApproach;

  if(arena && !arena.inside && state.bossRest && (!state.bossRest.active ||
    state.healingReserve>0 && state.stock.heal<state.healingLimit || player.hp<player.hpMax*.85 || state.pet?.hp===0)){
    const rest=playtestTarget(state,plan,state.bossRest,'Am Boss-Raststein rasten',state.nearby.bossRest,'boss-rest');
    if(rest) return rest;
  }
  const enter=arena && !arena.inside
    ?playtestTarget(state,plan,arena,'Durch die Nebelwand',false,'arena'):null;
  if(enter) return enter;
  if(plan.mode==='explore' && !arena && !state.secret?.inside){
    const budget=state.secret&&!state.secret.known?130:85;
    const steps=plan.survey.spent.get(state.area)??0;
    if(steps<budget){
      const scout=playtestScout(state,plan);
      if(scout){
        plan.survey.spent.set(state.area,steps+1);
        return scout;
      }
    }
  }
  const hop=playtestRoute(state,plan,destination);
  const next=exits.filter(exit=>exit.destination===hop && exit.navigation?.reachable!==false)
    .sort((a,b)=>playtestDistance(player,a)-playtestDistance(player,b))[0];
  if(next?.walk && !next.locked && playtestDistance(player,next)<.92)
    return playtestMove(state,{x:next.x+next.dx,y:next.y+next.dy},plan,'Übergang nach '+next.label,{ms:220,precise:true,crossExit:true});
  const travel=playtestTarget(state,plan,next,'Übergang nach '+(next?.label??'außen'),next && playtestDistance(player,next)<.92,'travel');
  if(travel) return travel;
  const bearing=state.bearings.find(exit=>exit.destination===hop && exit.navigation.reachable);
  const approach=playtestTarget(state,plan,bearing,'Weg nach '+(bearing?.label??'außen')+' erkunden',false,'explore');
  if(approach) return approach;
  return playtestScout(state,plan)??playtestWaitAction('Weg suchen',200);
}

function playtestScout(state,plan){
  const {player}=state;
  const fog=[...state.frontier].sort((a,b)=>playtestDistance(player,a)-playtestDistance(player,b));
  for(const point of fog.filter(point=>!plan.stuck.has(state.area+'/'+point.id)).slice(0,3)){
    const explore=playtestTarget(state,plan,point,'Unbekanntes Gelände erkunden',false,'explore');
    if(explore) return explore;
  }
  return null;
}

function playtestSolveSecret(state,plan){
  const {secret,player,talents,ward}=state;
  if(!secret || secret.known || !talents.includes(secret.ability)) return null;
  if(!secret.clueRead){
    const clue=state.sites.find(site=>site.id===secret.clue);
    if(clue && playtestDistance(player,clue)<5)
      return playtestTarget(state,plan,clue,'Untersuchen · '+clue.name,state.nearby.site===clue.id,'talk');
    if(!state.arena && secret.search?.navigation.reachable && playtestDistance(player,secret.search)>1.4)
      return playtestTarget(state,plan,{...secret.search,id:secret.clue+'-umgebung'},
        'Umgebung absuchen · '+state.region,false,'explore');
    return null;
  }
  const id=state.area+'/'+secret.id+'-ansatz';
  if(plan.stuck.has(id)) return null;
  if(secret.ability==='ward' && (ward || secret.inside)){
    const valve=state.sites.find(site=>site.id===secret.id);
    if(valve && state.nearby.site===valve.id)
      return playtestTarget(state,plan,valve,'Kühlrad öffnen',true,'talk');
    return playtestMove(state,{x:secret.x+.58,y:secret.y+3.68},plan,'Unter Steinhaut den Kühlgang betreten',
      {ms:175,precise:true});
  }
  if(playtestDistance(player,secret)>.78){
    if(secret.navigation?.reachable===false) return null;
    return playtestTarget(state,plan,{...secret,id:secret.id+'-ansatz'},'Hinweis prüfen · '+secret.name,false,'explore');
  }
  if(secret.cooldown>0 || player.mana<(abilitySpecs[secret.ability]?.cost??0)) return playtestWaitAction('Mana sammeln · '+secret.name,200);
  plan.survey.attempted.add(secret.id);
  const attempts=(plan.attempts.get(id)??0)+1;
  plan.attempts.set(id,attempts);
  if(attempts>3) return playtestGiveUp(state,plan,id,secret.name,'Fähigkeit hat den Zugang nicht geöffnet');
  return playtestPress((secret.ability==='pulse'?'Runenstoß':'Steinhaut')+' · '+secret.name,
    [secret.ability==='pulse'?'1':'2'],175,'secret',secret.id);
}

function playtestExpedition(state,plan){
  const {defeated,discoveries,eyeGate}=state;
  if(!defeated.includes('ford-raider')) return 'ford';
  if(!defeated.includes('archive-keeper')) return 'archive';
  if(!defeated.includes('root-watcher')) return 'roots';
  if(plan.allBosses){
    const depth=undergroundRegions.indexOf(state.area);
    if(depth>=0) return undergroundRegions[Math.min(depth+1,undergroundRegions.length-1)];
    if(!defeated.includes('founder')) return 'slag';
    if(!defeated.includes('sluice-warden')) return discoveries.includes('cistern-drain')?'sluiceworks':'cistern';
    if(!defeated.includes('frostwing')) return 'aurora';
    if(!defeated.includes('reaper')) return 'gorge';
    if(!defeated.includes('grub-mother')) return depthSurface;
  }
  if(plan.mode==='explore'){
    const depth=undergroundRegions.indexOf(state.area);
    if(depth>=0) return undergroundRegions[Math.min(depth+1,undergroundRegions.length-1)];
    if(!defeated.includes('grub-mother')) return depthSurface;
    if(state.coins>=2500 && !state.armorOwned.includes('summonerHood')) return 'kessel';
  }
  if(eyeGate.remaining && !defeated.includes('founder')) return 'slag';
  if(eyeGate.remaining && !defeated.includes('sluice-warden'))
    return discoveries.includes('cistern-drain')?'sluiceworks':'cistern';
  if(eyeGate.remaining && !defeated.includes('frostwing')) return 'aurora';
  if(!defeated.includes('spider-queen') && !defeated.includes('eye-keeper')) return 'webwood';
  return 'heart';
}

function playtestStorySite(state,site,destination,plan){
  if(site.companion) return true;
  if(site.hole) return (plan.mode==='explore' || plan.allBosses) && !site.blocked &&
    (site.hole==='fall' && destination===depthSurface && !state.defeated.includes('grub-mother') ||
     site.hole==='up' && state.defeated.includes('grub-mother'));
  if(['hatShop','capeShop'].includes(site.service))
    return plan.mode==='explore' && state.coins>=150 && !state.wardrobeOwned.some(id=>
      wardrobeItems[id].slot===(site.service==='hatShop'?'hat':'cape'));
  if(site.bank) return plan.mode==='explore' && !plan.bankUsed && (state.coins>=100 || state.coins<30 && state.bankBalance>0);
  if(site.npc) return !site.known || state.delivery==='found' && site.id==='kessel-mara' ||
    site.shop==='outfitter' && site.healPrice<=state.coins && state.stock.heal+state.healingReserve<state.healingLimit ||
    site.shop==='smith' && state.upgrades.canUpgrade;
  if(site.quest==='tracks') return state.delivery==='search';
  if(site.quest==='crate') return state.delivery==='trace' && state.defeated.includes('ford-raider');
  if(site.finale) return !site.known;
  if(site.known || destination!==state.area) return false;
  if(state.area==='ford') return site.id==='ford-waterline';
  if(state.area==='cistern') return ['cistern-ledger','cistern-drain'].includes(site.id);
  return state.area==='gorge' && ['gorge-low','gorge-high','gorge-reaper-grave'].includes(site.id);
}

function playtestRoute(state,plan,destination){
  if(destination===state.area) return null;
  const first=new Map(),queue=[state.area];
  for(let head=0;head<queue.length;head++){
    const links=head?state.regionLinks[queue[head]]:[...state.exits,...state.bearings]
      .filter(exit=>exit.navigation.reachable && !plan.stuck.has(state.area+'/'+exit.destination)).map(exit=>exit.destination);
    for(const to of links??[]){
      if(to===state.area || first.has(to)) continue;
      first.set(to,head?first.get(queue[head]):to);
      queue.push(to);
    }
  }
  return first.get(destination)??null;
}

