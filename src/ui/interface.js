import { activeBarBuff } from "../world/casino.js";
import { paintItemImage } from "../items/item-art.js";
import { chartSize, drawAreaMap } from "../world/cartography.js";
import { keyActions } from "./controls.js";
import { slotNumbers } from "../core/save-store.js";
import { PlaytestPanel } from './playtest-archive.js';
import { difficulties, difficultyOf, combatSupplies, wardrobeItems, armorDyes, respecPrice, slotPrices, smithServices, servicePrices, materials, weaponCapacity, weaponFamily, weaponDamage, weaponGrade, upgradePrices, smithUpgradeCap, armorSets, activeArmorSet, limitPotionStock, potionLimit, areas, abilitySpecs, weapons, weaponTiers, armorMachine, armorItems, armorSlots, keepsakes, lootItemName, potions, talismans, talents, forgeCost, forgePaths, forgedWeapon, bossIndex, shopCatalog, weaponTechniques } from "../config/data.js";
import { adminUnlockStorageKey, verifyAdminPassword } from "../core/admin.js";

const machineItemName=id=>id==='coins'?'10 Taler':lootItemName(id);

function formatRunTime(ms,precise=false){
  const duration=Math.max(0,ms);
  const seconds=Math.floor(duration/1000);
  const clock=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
    .map(unit=>String(unit).padStart(2,'0')).join(':');
  return precise?clock+','+String(Math.floor(duration%1000/10)).padStart(2,'0'):clock;
}
const machinePrizeText=prize=>(prize.count>1?prize.count+'× ':'')+machineItemName(prize.id);
const machineOutcomeText=roll=>{
  if(!roll) return '';
  const stake=machineItemName(roll.stake);
  if(roll.outcome==='lost') return 'Verloren · '+stake+' abgegeben';
  if(roll.outcome==='kept') return 'Einsatz behalten · '+stake;
  return 'Jackpot · '+machinePrizeText(roll.prize)+(roll.prize.keepStake?' dazugewonnen':' gewonnen');
};

export class GameInterface {
  constructor(game) {
    this.game = game;
    this.life = document.querySelector('#life');
    this.energy = document.querySelector('#energy');
    this.mana = document.querySelector('#mana');
    this.manaText = document.querySelector('#manaText');
    this.barBuff = document.querySelector('#barBuff');
    this.coinText=document.querySelector('#coinText');
    this.companionStatus=document.querySelector('#companionStatus');
    this.companionLife=document.querySelector('#companionLife');
    this.companionText=document.querySelector('#companionText');
    this.companionControl=document.querySelector('#companionControl');
    this.boss = document.querySelector('#boss');
    this.result = document.querySelector('#result');
    this.bossName = document.querySelector('#bossName');
    this.encounterTitle=document.querySelector('#encounterTitle');
    this.encounterCue=null;
    this.areaName = document.querySelector('#areaName');
    this.areaProgress = document.querySelector('#areaProgress');
    this.playerLevelLabel = document.querySelector('#playerLevel');
    this.playerXpText = document.querySelector('#playerXpText');
    this.playerXpBar = document.querySelector('#playerXp');
    this.lifeText = document.querySelector('#lifeText');
    this.energyText = document.querySelector('#energyText');
    this.weaponText = document.querySelector('#weaponText');
    this.potionText = document.querySelector('#potionText');
    this.weaponImage = document.querySelector('#weaponImage');
    this.potionImage = document.querySelector('#potionImage');
    this.resultNote = this.result.querySelector('p');
    this.deathPlace=this.result.querySelector('.death-place');
    this.deathCause=document.querySelector('#deathCause');
    this.findPreview=document.querySelector('#findPreview');
    this.findUntil=0;
    this.abilityStatus = document.querySelector('#abilityStatus');
    this.guardControl=document.querySelector('#guardControl');
    this.riftCharge=document.querySelector('#riftCharge');
    this.riftProgress=document.querySelector('#riftProgress');
    this.workshopHint=document.querySelector('#workshopHint');
    this.beginnerGoal=document.querySelector('#beginnerGoal');
    this.runTimer=document.querySelector('#runTimer');
    this.runTimerLabel=this.runTimer.firstElementChild;
    this.runTimerValue=this.runTimer.lastElementChild;
    this.memoryHint=document.querySelector('#memoryHint');
    this.shrineTab='travel';
    this.shrineBoss=null;
    this.journalTab='notes';
    this.notice = document.querySelector('#notice');
    this.interact = document.querySelector('#interact');
    this.menu = document.querySelector('#menu');
    this.menuTitle = document.querySelector('#menuTitle');
    this.menuDetail = document.querySelector('#menuDetail');
    this.menuContent = document.querySelector('#menuContent');
    this.closeMenu = document.querySelector('#closeMenu');
    this.resultButton = this.result.querySelector('button');
    this.menuType = "";
    this.invTab='weapons';
    this.invItem=null;
    this.discardPending=null;
    this.mapArea=null;
    this.forgeItem=null;
    this.armorAngle=30;
    this.hintUntil = 0;
    this.adminArea=game.profile.area;
    this.adminBoss=Object.keys(bossIndex)[0];
    this.adminBadge=document.querySelector('#adminBadge');
  }

  refreshStatus() {
    const game = this.game;
    const ui = this;
    ui.updateRunTimer();
    ui.adminBadge.hidden=!game.adminMode;
    ui.life.max=game.maxLife();
    ui.energy.max=game.maxEnergy();
    ui.mana.max=game.maxMana();
    ui.coinText.textContent=game.profile.coins+' Taler';
    ui.areaName.textContent=game.area().name;
    ui.playerLevelLabel.textContent='Lvl '+game.profile.level;
    ui.playerXpText.textContent=game.profile.xp+' / '+game.xpNeeded()+' XP';
    ui.playerXpBar.max=game.xpNeeded();
    ui.playerXpBar.value=game.profile.xp;
    const cleared=game.profile.runCleared.includes(game.area().id)&&!game.foes.some(foe=>foe.boss&&foe.hp>0);
    ui.areaProgress.textContent=cleared?'Gesichert':'';
    ui.weaponText.style.color=weaponTiers[game.equipped().tier].color;
    const level=game.profile.weaponLevels?.[game.profile.weapon]??0;
    ui.weaponText.textContent=game.equipped().name+(level?' +'+level:'')+(game.equipped().ranged?' · '+game.combat.availableArrows()+' Pfeile':'')+(!game.combat.workshop && !game.equipped().ranged && game.profile.offhand?' + '+weapons[game.profile.offhand].name:'');
    paintItemImage(ui.weaponImage,game.combat.workshop?.id??game.profile.weapon);
    paintItemImage(ui.potionImage,game.profile.potion);
    ui.potionText.textContent=potions[game.profile.potion].name+' ×'+game.profile.stock[game.profile.potion];
  }

  updateMeter(bar, label, value) {
    const shown=Math.ceil(value);
    if(bar.value!==shown) bar.value=shown;
    const text=shown+' / '+bar.max;
    if(label.textContent!==text) label.textContent=text;
  }

  notify(text) {
    const game = this.game;
    const ui = this;
    ui.notice.textContent=game.input.hint(text);
    ui.hintUntil=game.time+Math.max(3.8,Math.min(11,text.length/24));
  }

  showDeath(lost,attack){
    const {game}=this;
    const place=game.area().name;
    const checkpoint=areas.find(area=>area.id===game.profile.checkpoint);
    this.result.toggleAttribute('data-death',true);
    this.result.removeAttribute('data-main');
    this.deathPlace.textContent=place;
    const foundryTips={
      Glockenschlag:'Verlasse den hell markierten Kreis vor dem Einschlag.',
      Glockenring:'Der Innenkreis bleibt frei. Weiche nach innen oder ganz aus dem Ring aus.',
      'Verzögerter Hammerhieb':'Der Hammer hält oben. Verlasse die Schlagbahn seitlich, bevor der kurze Ton erklingt.',
      'Schneller Hammerschwung':'Raus aus der Schlagbahn, sobald sie auf dem Boden erscheint.'
    };
    const tip=Object.hasOwn(foundryTips,attack)?foundryTips[attack]:'';
    this.deathCause.textContent=attack?'Letzter Treffer · '+attack+(tip?' · '+tip:''):'';
    this.deathCause.hidden=!attack;
    this.result.querySelector('h2').textContent='Du bist gefallen';
    const coins=game.profile.echo?.coins??0;
    const dropped=[lost?lost+' XP':'',coins?coins+' Taler':''].filter(Boolean).join(' und ');
    this.resultNote.textContent=dropped
      ?dropped+' warten am Todesort. Der Fundort ist auf der Karte markiert. Birg die Beute mit '+game.input.label('interact')+'.'
      :'Du hast kein ungesichertes Echo zurückgelassen.';
    this.resultButton.textContent=game.profile.bossRest && game.world.restStone()?.boss===game.profile.bossRest?'Am Raststein erwachen':checkpoint?'Am Rastschrein erwachen':'Am Gebietseingang erwachen';
    this.resultButton.dataset.wake='yes';
    this.result.hidden=false;
    this.resultButton.focus({preventScroll:true});
  }

  revealLoot(items){
    const rows=items.map(([id,count])=>{
      const card=document.createElement('figure');
      const picture=document.createElement('img');
      picture.alt='';
      paintItemImage(picture,id);
      const label=document.createElement('figcaption');
      label.textContent=(count>1?count+'× ':'')+lootItemName(id);
      if(weapons[id]){
        const profile=this.game.profile;
        const incoming=weaponDamage(forgedWeapon(id,profile.forged[id],profile.weaponLevels[id]));
        const current=weaponDamage(forgedWeapon(profile.weapon,profile.forged[profile.weapon],profile.weaponLevels[profile.weapon]));
        const compare=document.createElement('small');
        compare.textContent=(this.game.profile.weaponOverflow.includes(id)?'Zurückgelegt · ':'')+incoming+' Schaden · ausgerüstet '+current+(weapons[id].relic?' · '+weapons[id].relic.description:'');
        label.append(document.createElement('br'),compare);
      }
      card.append(picture,label);
      return card;
    });
    this.findPreview.replaceChildren(...rows);
    this.findPreview.hidden=false;
    this.findUntil=this.game.time+4.4;
  }

  showEncounter(kind,foe,subtitle){
    const {game,encounterTitle}=this;
    this.encounterCue={visit:game.world.areaVisit,until:game.time+(kind==='victory'?3.4:2.55)};
    encounterTitle.dataset.kind=kind;
    encounterTitle.style.setProperty('--encounter-ink',game.world.arena()?.ink??'#e5c597');
    encounterTitle.querySelector('span').textContent=subtitle;
    encounterTitle.querySelector('strong').textContent=foe.name;
    this.updateEncounterTitle();
  }

  updateEncounterTitle(){
    const cue=this.encounterCue;
    if(!cue) return;
    const {game,encounterTitle}=this;
    if(cue.visit!==game.world.areaVisit || game.time>=cue.until || !game.active){
      this.encounterCue=null;
      encounterTitle.hidden=true;
      return;
    }
    encounterTitle.hidden=Boolean(this.menuType);
  }

  updateEncounterBar() {
    const {foes,world}=this.game;
    const enclosed=world.arena() || world.memory;
    const foe=foes.find(enemy=>enemy.boss && enemy.hp>0 && world.sameCombatSpace(enemy) &&
      (enclosed?enemy.alert || enemy.hp<enemy.maxHp:enemy.bossId===world.openFight));
    this.boss.parentElement.hidden=!foe;
    if(!foe) return;
    if(this.boss.max!==foe.maxHp) this.boss.max=foe.maxHp;
    if(this.boss.value!==foe.hp) this.boss.value=foe.hp;
    let stage='';
    if(foe.kind==='spiderQueen'){
      const legs=foe.legs.filter(Boolean).length;
      stage=foe.phase==='legs'?' · Beine '+legs+'/8':foe.phase==='body'?' · Körper frei':' · Brut';
    }else if(foe.phaseThree) stage=foe.kind==='founder'?' · Überhitzt':' · Zerfall';
    else if(foe.phaseTwo) stage=' · Erwacht';
    const title=foe.name+stage;
    if(this.bossName.textContent!==title) this.bossName.textContent=title;
  }

  menuButton(label, detail, run, {disabled=false,selected=false,itemId}={}) {
    const ui = this;
    const button=document.createElement('button');
    const subtitle=document.createElement('span');
    subtitle.textContent=detail;
    if(itemId){
      button.className='item-button';
      const image=document.createElement('img');
      image.className='item-image';
      image.alt='';
      paintItemImage(image,itemId);
      const copy=document.createElement('div');
      const title=document.createElement('strong');
      title.textContent=label;
      copy.append(title,subtitle);
      button.append(image,copy);
    }else{
      button.textContent=label;
      button.append(subtitle);
    }
    button.disabled=disabled;
    if(selected) button.dataset.equipped='';
    button.addEventListener('click',run);
    ui.menuContent.append(button);
    return button;
  }

  equip(type, id) {
    const game = this.game;
    const ui = this;
    game.profile[type]=id;
    if(type==='weapon' || type==='offhand') game.combat.clearTechniques();
    if(type==='weapon' && (game.profile.offhand===id || weapons[id]?.ranged)) game.profile.offhand=null;
    game.saveProfile();
    ui.showMenu(ui.menuType);
  }

  weaponStats(item) {
    if(item.strikes){
      const technique=item.style==='hook'?weaponTechniques.bellhook:weaponTechniques.mistblade;
      return 'Sichelhieb + Stoß · '+item.strikes.map(strike=>strike.damage).join(' + ')+
        ' Schaden · '+item.cost+' AP · '+item.reach.toLocaleString('de-DE',{maximumFractionDigits:2})+' m · '+technique.name+' · '+technique.hint;
    }
    const damage=Math.round(item.damage*(this.game.profile.talents.includes('edge')?1.2:1));
    const move=item.ranged?' · Zweihandbogen. Pfeile treffen den ersten Gegner und bleiben an Hindernissen stecken.':item.relic?' · '+item.relic.description:item.style==='rapier'?' · Stiche im Konterfenster verursachen 5 Extraschaden und erholen sich schneller. Nach einem Stich mit einer Rolle zurückweichen.':
      item.style==='maul'?' · 55 % mehr Haltungsschaden im Konterfenster.':
      item.tipBonus?' · +18 % Schaden mit der Speerspitze auf Distanz.':
      item.model==='greatsword'?' · Schwere Hiebe verursachen mehr Haltungsschaden.':
      item.model==='scythe'?' · Weiter Schwung gegen mehrere Gegner.':
      item.block?' · '+this.game.input.label('guard')+' halten. Fängt Treffer von vorne ab. Schwere Hiebe kosten mehr Ausdauer.':'';
    return (item===weapons.fists?'Unbewaffnet':weaponTiers[item.tier].name)+' · '+damage+' Schaden · '+item.cost+' AP · '+
      item.reach.toLocaleString('de-DE')+' m'+move;
  }

  openCasino(site){
    this.casinoSite=site;
    this.showMenu(site.casino==='slots'?'machine':'casino');
  }

  drawCasino(){
    const site=this.casinoSite;
    this.menuTitle.textContent=site.name;
    this.menuDetail.textContent='';
    const table=document.createElement('div');
    this.menuContent.append(table);
    import('./casino-ui.js').then(({mountCasinoTable})=>{
      if(this.menuType==='casino' && table.isConnected) this.closeCasino=mountCasinoTable(table,this.game,site);
    }).catch(()=>{
      if(table.isConnected) table.textContent='Der Tisch konnte nicht geladen werden.';
    });
  }

  drawMachine() {
    const loss=Math.round(armorMachine.loss*100);
    const keep=Math.round(armorMachine.keep*100);
    this.menuDetail.textContent='Pro Dreh ein Item · '+loss+' % Verlust · '+keep+
      ' % Einsatz zurück · '+(100-loss-keep)+' % Zufallsgewinn plus Einsatz zurück';
    this.machineReels=document.createElement('div');
    this.machineReels.className='machine-reels';
    this.machineReels.setAttribute('aria-hidden','true');
    for(let i=0;i<3;i++) this.machineReels.append(document.createElement('span'));
    this.menuContent.append(this.machineReels);
    this.machineResult=document.createElement('p');
    this.machineResult.setAttribute('role','status');
    this.menuContent.append(this.machineResult);
    this.machineItems=document.createElement('div');
    this.machineItems.className='machine-items';
    this.menuContent.append(this.machineItems);
    this.machineRolling=null;
    this.updateMachine();
  }

  updateMachine() {
    const {game}=this;
    const {world,profile}=game;
    const rolling=world.machineUntil>game.time;
    const symbols=world.machineReels();
    for(let i=0;i<3;i++){
      const reel=this.machineReels.children[i];
      if(reel.textContent!==symbols[i]) reel.textContent=symbols[i];
    }
    const result=rolling?machineItemName(profile.machineRoll.stake)+' im Einsatz …':
      machineOutcomeText(profile.machineRoll);
    if(this.machineResult.textContent!==result) this.machineResult.textContent=result;
    if(this.machineRolling===rolling) return;
    this.machineRolling=rolling;
    if(rolling){
      for(const button of this.machineItems.children) button.disabled=true;
      return;
    }
    const stakes=world.machineStakes();
    this.machineItems.replaceChildren();
    if(!stakes.length){
      const empty=document.createElement('p');
      empty.textContent='Kein Einsatz mehr übrig. Du kannst mit den Fäusten weiterkämpfen.';
      this.machineItems.append(empty);
      return;
    }
    for(const id of stakes){
      const stock=id in potions?' · '+profile.stock[id]+' im Vorrat':'';
      const label=machineItemName(id)+' einsetzen'+stock;
      const button=this.menuButton(label,'Möglicher Gewinn: Taler, Tränke oder Material',()=>{
        world.spinArmorMachine(id);
        this.updateMachine();
      },{itemId:id});
      button.dataset.casinoStake=id;
      this.machineItems.append(button);
    }
  }

  appendTabs(parent,options,selected,onChange){
    const row=document.createElement('div');
    row.className='item-tabs';
    for(const [id,label] of options){
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      button.dataset.tab=id;
      button.setAttribute('aria-pressed',String(selected===id));
      button.onclick=()=>onChange(id);
      row.append(button);
    }
    parent.append(row);
  }

  drawInventory(){
    const {game}=this;
    const {profile,world}=game;
    this.menuDetail.textContent=profile.coins.toLocaleString('de-DE')+' Taler';
    const tabs=[
      ['weapons','Waffen',profile.unlocked.length+'/'+weaponCapacity(profile)],
      ['armor','Rüstung',profile.armorOwned.length],
      ['talismans','Talismane',profile.talismanOwned.length],
      ['wardrobe','Garderobe',profile.wardrobeOwned.length],
      ['items','Vorrat',Object.keys(potions).filter(id=>profile.stock[id]>0).length+Object.values(profile.supplies).filter(Boolean).length],
      ['prints','Funde',profile.prints.length]
    ];
    this.appendTabs(this.menuContent,tabs.map(([id,label,count])=>[id,label+' · '+count]),this.invTab,tab=>{
      this.invTab=tab;
      this.invItem=null;
      this.invFilter='';
      this.discardPending=null;
      this.showMenu('bag');
      this.menuContent.querySelector('[data-tab][aria-pressed=true]')?.focus({preventScroll:true});
    });
    const slots=document.createElement('div');
    slots.className='loadout-overview';
    for(const [tab,id,label] of [
      ['weapons',profile.weapon,'Haupthand'],['weapons',profile.offhand,'Nebenhand'],
      ['armor',profile.armor.head,'Kopf'],['armor',profile.armor.body,'Körper'],['talismans',profile.talisman,'Talisman']
    ]){
      const slot=document.createElement('button');
      slot.type='button';
      slot.className='equipment-slot';
      if(id){
        const image=document.createElement('img');
        image.alt='';
        paintItemImage(image,id);
        slot.append(image);
      }else{
        slot.classList.add('empty-slot');
      }
      const text=document.createElement('strong');
      text.textContent=label;
      const name=document.createElement('span');
      name.textContent=id?lootItemName(id):'Leer';
      slot.append(text,name);
      slot.onclick=()=>{
        this.invTab=tab;
        this.invItem=id;
        this.invFilter='';
        this.discardPending=null;
        this.showMenu('bag');
        this.menuContent.querySelector('[data-inventory-item][data-equipped]')?.focus({preventScroll:true});
      };
      slots.append(slot);
    }
    this.menuContent.append(slots);
    const {invTab}=this;
    if(invTab==='weapons' && profile.weaponOverflow.length){
      const stored=document.createElement('details');
      const label=document.createElement('summary');
      label.textContent='Zurückgelegte Waffen · '+profile.weaponOverflow.length;
      stored.append(label);
      for(const id of profile.weaponOverflow){
        const full=profile.unlocked.length>=weaponCapacity(profile);
        const button=this.menuButton(lootItemName(id),full?'Mach zuerst einen Waffenplatz frei.':'Ins Inventar übernehmen',()=>{
          if(world.claimOverflowWeapon(id)){
            this.invItem=id;
            this.showMenu('bag');
          }
        },{disabled:full,itemId:id});
        stored.append(button);
      }
      this.menuContent.append(stored);
    }
    if(invTab==='wardrobe'){
      for(const [slot,label] of [['hat','Hut'],['cape','Umhang']]){
        const heading=document.createElement('h3');
        heading.textContent=label;
        this.menuContent.append(heading);
        for(const id of [null,...profile.wardrobeOwned.filter(id=>wardrobeItems[id].slot===slot)]){
          const item=wardrobeItems[id];
          const button=this.menuButton(item?.name??'Leer','',()=>{
            profile.wardrobe[slot]=id;
            game.saveProfile();
            this.showMenu('bag');
          },{selected:profile.wardrobe[slot]===id,itemId:item?.icon});
          button.dataset.wardrobeEquip=id??slot+'-empty';
        }
      }
      const preview=document.createElement('canvas');
      preview.width=160;preview.height=140;
      preview.setAttribute('aria-label','Vorschau der Garderobe');
      this.menuContent.append(preview);
      game.models.previewArmor(preview,profile.armor,.6);
      return;
    }
    if(invTab==='items'){
      const supplies=document.createElement('details');
      const heading=document.createElement('summary');
      heading.textContent='Wurfwaffen, Öle und Munition';
      supplies.append(heading);
      if(profile.ammoType) supplies.append(this.menuButton('Normale Pfeile verwenden','',()=>{
        profile.ammoType=null;
        game.saveProfile();
        this.showMenu('bag');
      },{itemId:'arrows'}));
      for(const [id,item] of Object.entries(combatSupplies)){
        if(!profile.supplies[id]) continue;
        const button=this.menuButton(item.name+' ×'+profile.supplies[id],item.detail,()=>{
          if(item.ammo){
            profile.ammoType=id;
            game.saveProfile();
            this.showMenu('bag');
          }else{
            this.showMenu('');
            game.combat.useSupply(id);
          }
        },{itemId:id,selected:profile.ammoType===id});
        supplies.append(button);
      }
      this.menuContent.append(supplies);
    }
    if(invTab==='prints'){
      const prints=document.createElement('div');
      prints.className='inventory-prints';
      for(const id of profile.prints) this.appendPrint(prints,id);
      if(!profile.prints.length) this.emptyMessage(prints,'Du hast noch keine Bilder gesammelt.');
      this.menuContent.append(prints);
      return;
    }
    const ids=invTab==='weapons'?(profile.unlocked.length?[...profile.unlocked]:['fists']):
      invTab==='armor'?[...profile.armorOwned]:invTab==='talismans'?[...profile.talismanOwned]:Object.keys(potions);
    const worn=id=>Object.values(profile.armor).includes(id)||profile.talisman===id;
    const order=id=>id===profile.weapon?3:id===profile.offhand?2:worn(id)?1:0;
    ids.sort((a,b)=>invTab==='weapons'?
      weaponFamily(a).localeCompare(weaponFamily(b),'de') || weaponGrade(b)-weaponGrade(a) ||
      (profile.weaponLevels[b]??0)-(profile.weaponLevels[a]??0) || lootItemName(a).localeCompare(lootItemName(b),'de'):
      order(b)-order(a) || (armorItems[b]?.guard??0)-(armorItems[a]?.guard??0) || lootItemName(a).localeCompare(lootItemName(b),'de'));
    if(!ids.length){
      this.emptyMessage(this.menuContent,invTab==='talismans'?'Noch kein Talisman im Gepäck. Einen findest du im Norden der Nebelklamm.':
        'Noch keine Rüstung im Gepäck.');
      return;
    }
    const current=ids.includes(this.invItem)?this.invItem:invTab==='weapons' && ids.includes(profile.weapon)?profile.weapon:ids[0];
    const grid=document.createElement('div');
    grid.className='inventory-columns';
    const shelf=document.createElement('section');
    shelf.className='inventory-shelf';
    const list=document.createElement('div');
    list.className='sorted-items';
    const visibleItems=[];
    const appendItem=(parent,id)=>{
      const status=id===profile.weapon?'Haupthand':id===profile.offhand?'Nebenhand':
        worn(id)?'Ausgerüstet':potions[id]?(profile.potion===id?'Schnellslot · ':'')+'× '+profile.stock[id]:
          armorItems[id]?Math.round(armorItems[id].guard*100)+' % Schutz':weapons[id]?weaponTiers[weapons[id].tier].name:'';
      const level=profile.weaponLevels[id]??0;
      const label=lootItemName(id)+(level?' +'+level:'');
      const button=this.menuButton(label,status,()=>{
        const scroll=list.scrollTop;
        this.invItem=id;
        this.discardPending=null;
        this.showMenu('bag');
        const next=this.menuContent.querySelector('.sorted-items');
        next.scrollTop=scroll;
        next.querySelector('[data-equipped]')?.focus({preventScroll:true});
      },{selected:id===current,itemId:id});
      button.dataset.inventoryItem=id;
      if(order(id)>0) button.classList.add('worn-item');
      if(!status) button.querySelector('span').hidden=true;
      visibleItems.push({button,label:label.toLocaleLowerCase('de')});
      parent.append(button);
    };
    if(invTab==='armor'){
      grid.classList.add('armor-inventory');
      for(const [slot,label] of Object.entries(armorSlots)){
        const armor=ids.filter(id=>armorItems[id].slot===slot);
        if(!armor.length) continue;
        const group=document.createElement('section');
        group.className='inventory-group';
        const heading=document.createElement('h3');
        heading.textContent=label;
        group.append(heading);
        armor.forEach(id=>appendItem(group,id));
        list.append(group);
      }
    }else ids.forEach(id=>appendItem(list,id));
    if(ids.length>5){
      const search=document.createElement('input');
      search.className='inventory-search';
      search.type='search';
      search.placeholder='Gegenstand suchen';
      search.setAttribute('aria-label','Gegenstand suchen');
      search.value=this.invFilter??'';
      const empty=document.createElement('p');
      empty.className='inventory-no-match';
      empty.textContent='Keine passenden Gegenstände.';
      empty.setAttribute('role','status');
      const find=()=>{
        this.invFilter=search.value;
        const query=search.value.trim().toLocaleLowerCase('de');
        for(const {button,label} of visibleItems) button.hidden=!label.includes(query);
        for(const group of list.querySelectorAll('.inventory-group'))
          group.hidden=!group.querySelector('button:not([hidden])');
        empty.hidden=visibleItems.some(({button})=>!button.hidden);
      };
      search.addEventListener('input',find);
      shelf.append(search,empty);
      find();
    }
    shelf.append(list);
    const detail=document.createElement('section');
    detail.className='inventory-detail';
    const title=document.createElement('h3');
    title.textContent=lootItemName(current);
    const thumb=document.createElement('img');
    thumb.alt='';
    paintItemImage(thumb,current);
    const stats=document.createElement('p');
    const item=weapons[current]?forgedWeapon(current,profile.forged[current],profile.weaponLevels[current]):null;
    const equippedStatus=current===profile.weapon?'Haupthand':current===profile.offhand?'Nebenhand':
      worn(current)?'Ausgerüstet':profile.potion===current?'Schnellslot':'';
    if(item){
      const technique=item.strikes?(item.style==='hook'?weaponTechniques.bellhook:weaponTechniques.mistblade):null;
      stats.textContent=technique?technique.name+' · '+technique.hint:
        item.style==='rapier'?'Kurzer, schneller Stich. Im Konterfenster stärker.':
        item.style==='maul'?'Schwere Schläge brechen die Haltung besonders im Konterfenster.':
        item.block?'Mit '+game.input.label('guard')+' Treffer von vorne abfangen.':'';
    }else{
      stats.textContent=armorItems[current]?armorSlots[armorItems[current].slot]+' · '+Math.round(armorItems[current].guard*100)+' % Schutz':
        talismans[current]?.effect??potions[current].restore+' · '+profile.stock[current]+' / '+potionLimit(profile.armor)+' dabei'+
        (profile.reserve[current]?' · '+profile.reserve[current]+' am Rastschrein':'');
    }
    const header=document.createElement('header');
    header.className='inventory-item-header';
    const identity=document.createElement('div');
    if(equippedStatus){
      const badge=document.createElement('p');
      badge.className='inventory-equipped-label';
      badge.textContent=equippedStatus;
      identity.append(badge);
    }
    identity.append(title);
    header.append(thumb,identity);
    detail.append(header);
    if(item){
      const metrics=document.createElement('div');
      detail.append(metrics);
      const edge=profile.talents.includes('edge')?1.2:1;
      const damage=(item.strikes??[item]).map(strike=>Math.round(strike.damage*edge)).join(' + ');
      const values=[['Schaden',damage],['Ausdauer',item.cost+' AP'],['Reichweite',
        item.reach.toLocaleString('de-DE',{maximumFractionDigits:2})+' m']];
      import('./equipment-views.js').then(({mountInventoryMetrics})=>{
        if(metrics.isConnected) this.closeEquipmentView=mountInventoryMetrics(metrics,values);
      }).catch(()=>{if(metrics.isConnected) metrics.textContent=values.map(entry=>entry.join(' ')).join(' · ');});
    }
    if(stats.textContent) detail.append(stats);
    const action=(key,label,run,disabled=false)=>{
      const button=document.createElement('button');
      button.type='button';
      button.dataset.action=key;
      button.textContent=label;
      button.disabled=disabled;
      button.onclick=run;
      detail.append(button);
      return button;
    };
    if(weapons[current]){

      action('equip','In die Haupthand',()=>this.equip('weapon',current),current===profile.weapon);
      if(profile.talents.includes('dual') && current!=='fists' && !weapons[current].block && !weapons[current].ranged && !game.equipped().block && !game.equipped().ranged){
        const off=profile.offhand===current;
        action('offhand',off?'Nebenhand ablegen':'In die Nebenhand',()=>{
          profile.offhand=off?null:current;
          game.saveProfile();
          this.showMenu('bag');
        },profile.weapon===current);
      }
      if(current!=='fists'){
        const comparison=document.createElement('details');
        const summary=document.createElement('summary');
        summary.textContent='Veredelungen vergleichen';
        comparison.append(summary,this.forgeComparison(current));
        detail.append(comparison);
        const pending=this.discardPending===current;
        if(pending) this.emptyMessage(detail,'Das Fundstück verschwindet aus deinem Inventar.');
        const button=action('discard',pending?'Wegwerfen bestätigen':'Wegwerfen',()=>{
          if(pending){
            world.discardWeapon(current);
            this.invItem=null;
            this.discardPending=null;
          }else{
            this.discardPending=current;
          }
          this.showMenu('bag');
        });
        button.classList.add('danger-action');
        if(pending) action('cancel','Behalten',()=>{this.discardPending=null;this.showMenu('bag');});
      }
    }else if(armorItems[current]){
      const {slot}=armorItems[current];
      const equipped=profile.armor[slot]===current;
      const previous=armorItems[profile.armor[slot]];
      if(previous && !equipped){
        const delta=Math.round((armorItems[current].guard-previous.guard)*100);
        stats.textContent+=' · '+(delta>0?'+':'')+delta+' Prozentpunkte gegenüber '+previous.name;
      }
      action('equip',equipped?'Ablegen':armorSlots[slot]+' · Anlegen',()=>{
        profile.armor[slot]=equipped?null:current;
        limitPotionStock(profile,true);
        game.player.hp=Math.min(game.player.hp,game.maxLife());
        game.stamina=Math.min(game.stamina,game.maxEnergy());
        game.saveProfile();
        this.showMenu('bag');
      });
      const set=armorItems[current].set;
      if(set) this.emptyMessage(detail,armorSets[set].name+' · '+armorSets[set].bonus+
        (activeArmorSet(profile.armor)===set?' · Aktiv':' · Zwei Teile'));
      const preview=document.createElement('details');
      const summary=document.createElement('summary');
      summary.textContent='Rüstung am Charakter ansehen';
      preview.append(summary,this.armorPreview({...profile.armor,[slot]:current}));
      detail.append(preview);
    }else if(talismans[current]){
      const equipped=profile.talisman===current;
      action('equip',equipped?'Ablegen':'Anlegen',()=>{
        profile.talisman=equipped?null:current;
        game.combat.talismanCharge=0;
        game.saveProfile();
        this.showMenu('bag');
      });
    }else{
      action('select','In den Schnellslot',()=>this.equip('potion',current),profile.potion===current);
    }
    grid.append(shelf,detail);
    this.menuContent.append(grid);
  }

  armorPreview(gear){
    const figure=document.createElement('figure');
    figure.className='armor-preview';
    const canvas=document.createElement('canvas');
    canvas.width=252;
    canvas.height=192;
    const caption=document.createElement('figcaption');
    const names=[gear.head,gear.body].filter(Boolean).map(lootItemName).join(' · ');
    caption.textContent=names;
    canvas.setAttribute('aria-label','Rüstungsvorschau · '+names);
    canvas.setAttribute('role','img');
    const label=document.createElement('label');
    label.textContent='Ansicht drehen';
    const slider=document.createElement('input');
    slider.type='range';
    slider.min=0;
    slider.max=359;
    slider.value=this.armorAngle;
    const draw=()=>this.game.models.previewArmor(canvas,gear,this.armorAngle*Math.PI/180);
    slider.oninput=()=>{
      this.armorAngle=Number(slider.value);
      draw();
    };
    label.append(slider);
    figure.append(canvas,caption,label);
    draw();
    return figure;
  }

  emptyMessage(parent,label){
    const message=document.createElement('p');
    message.textContent=this.game.input.hint(label);
    parent.append(message);
  }

  appendPrint(parent,id){
    const print=document.createElement('figure');
    print.className='found-print';
    const img=document.createElement('img');
    img.alt=keepsakes[id].description;
    paintItemImage(img,id);
    const caption=document.createElement('figcaption');
    caption.textContent=keepsakes[id].name;
    print.append(img,caption);
    parent.append(print);
  }

  openMerchant(site){
    this.merchant=site;
    this.tradeMode=site.id==='kessel-mara' && ['idle','found'].includes(this.game.profile.delivery)?'delivery':'buy';
    this.forgeItem=null;
    this.showMenu('merchant');
  }

  openTownService(site){
    this.townService=site;
    this.serviceReceipt='';
    this.showMenu('service');
  }

  drawTownService(){
    const {game}=this,{profile,world}=game;
    const site=this.townService,service=site.service,price=servicePrices[service];
    this.menuTitle.textContent=site.name;
    this.menuDetail.textContent=profile.coins+' Taler verfügbar';
    const pay=(title,detail,action,argument,disabled=false)=>{
      this.menuButton(title,detail,()=>{
        if(world.useTownService(site,action,argument) && this.menuType==='service') this.showMenu('service');
      },{disabled});
    };
    if(this.serviceReceipt) this.emptyMessage(this.menuContent,this.serviceReceipt);
    if(service==='hatShop' || service==='capeShop'){
      const slot=service==='hatShop'?'hat':'cape';
      for(const [id,item] of Object.entries(wardrobeItems).filter(([,item])=>item.slot===slot)){
        const owned=profile.wardrobeOwned.includes(id);
        const button=this.menuButton(item.name,owned?'Bereits in der Garderobe':item.price+' Taler',()=>{
          if(world.useTownService(site,'buy',id)) this.showMenu('service');
        },{disabled:owned || profile.coins<item.price,itemId:item.icon});
        button.dataset.wardrobeBuy=id;
      }
      return;
    }
    if(service==='training'){
      const slot=slotPrices[profile.extraWeaponSlots];
      const reset=respecPrice(profile);
      pay('Waffenplatz freischalten',slot?slot+' Taler · +1 Platz':'Alle Plätze freigeschaltet',
        'slot',null,!slot || profile.coins<slot);
      pay('Talente zurücksetzen',reset+' Taler · Gibt alle ausgegebenen Talentpunkte zurück',
        'reset',null,!profile.talents.length || profile.coins<reset);
      return;
    }
    if(service==='scratchKiosk'){
      if(profile.scratchPrize!==null) pay('Los freirubbeln','Gekauftes Los öffnen','reveal');
      else pay('Rubbellos kaufen',price+' Taler · Höchstgewinn 280 Taler','buy',null,profile.coins<price);
      return;
    }
    if(service==='fortuneTeller'){
      const hint=world.fortuneHint();
      if(profile.fortuneHints.includes(hint.id)) this.emptyMessage(this.menuContent,hint.title+' · '+hint.text);
      else pay('Hinweis erfragen',price+' Taler · '+hint.title,'buy',null,profile.coins<price);
      return;
    }
    const destinations=world.serviceDestinations(service);
    if(!destinations.length) this.emptyMessage(this.menuContent,'Aktiviere einen Rastschrein, um das Gebiet hier auszuwählen.');
    for(const {area,index} of destinations)
      pay(area.name,price+' Taler',service==='cartographer'?'map':'travel',index,profile.coins<price);
  }

  openBank(site){
    this.bankSite=site;
    this.showMenu('bank');
  }

  drawBank(){
    const {game}=this,{profile,world}=game;
    this.menuDetail.textContent=profile.coins+' Taler im Gepäck · '+profile.bankBalance+' Taler auf der Bank';
    const label=document.createElement('label');
    label.textContent='Betrag';
    const amount=document.createElement('input');
    amount.type='number';
    amount.min='1';
    amount.max=String(Math.max(profile.coins,profile.bankBalance,1));
    amount.value=String(Math.max(1,Math.min(profile.coins||profile.bankBalance,Math.ceil(Math.max(profile.coins,profile.bankBalance)/4))));
    label.append(amount);
    this.menuContent.append(label);
    for(const [id,title,detail] of [['deposit','Einzahlen','5 % Gebühr'],['withdraw','Abheben','Gebührenfrei']]){
      const button=this.menuButton(title,detail,()=>{
        if(world.transferBank(this.bankSite,amount.valueAsNumber,id==='deposit')) this.showMenu('bank');
        else this.menuDetail.textContent='Dieser Betrag ist nicht verfügbar.';
      },{disabled:id==='deposit'?profile.coins<2:!profile.bankBalance});
      button.dataset.bankAction=id;
    }
  }

  drawMerchant(){
    const {game,merchant}=this;
    const {profile,world}=game;
    this.menuTitle.textContent=merchant.name;
    this.menuDetail.textContent=profile.coins+' Taler verfügbar';
    this.emptyMessage(this.menuContent,world.siteText(merchant));
    if(merchant.shop==='smith'){
      this.menuButton('Zur Probefläche','Waffen und Veredelungen kostenlos ausprobieren',()=>this.showMenu('workshop'));
      this.menuButton(this.game.whetstone?'Klinge ist geschärft':'Waffe am Wetzstein schärfen',
        smithServices.whetstone+' Taler · +8 % Waffenschaden bis zur nächsten Rast',()=>{
          if(world.smithService(merchant,'whetstone')) this.showMenu('merchant');
        },{disabled:this.game.whetstone || profile.coins<smithServices.whetstone});
      const dye=document.createElement('select');
      dye.setAttribute('aria-label','Rüstungsfarbe');
      for(const [id,value] of Object.entries(armorDyes)) dye.append(new Option(value.name,id));
      dye.value=profile.armorDye??Object.keys(armorDyes)[0];
      this.menuContent.append(dye);
      this.menuButton('Rüstung färben',smithServices.dye+' Taler',()=>{
        if(world.smithService(merchant,'dye',dye.value)) this.showMenu('merchant');
      },{disabled:!profile.armor.body || profile.coins<smithServices.dye});
    }
    if(profile.ending?.choice==='share' && merchant.id==='kessel-mara')
      this.menuButton('Der erste Wagen','Rückkehr nach Kesselstadt',()=>this.openHomecoming(merchant));
    if(merchant.id==='kessel-mara' && this.tradeMode!=='delivery'){
      if(profile.delivery==='returned') this.emptyMessage(this.menuContent,'„Für dich gibt es den Proviant zum Freundschaftspreis.“');
      if(profile.delivery==='kept') this.emptyMessage(this.menuContent,'„Über den Warenballen reden wir nicht mehr. Was brauchst du?“');
    }
    const tabs=[['buy','Kaufen'],['sell','Verkaufen']];
    if(merchant.shop==='smith') tabs.push(['forge','Veredeln']);
    if(merchant.id==='kessel-mara') tabs.push(['delivery','Lieferung']);
    this.appendTabs(this.menuContent,tabs,this.tradeMode,mode=>{
      this.tradeMode=mode;
      this.showMenu('merchant');
    });
    if(this.tradeMode==='forge'){this.drawForge(merchant);return;}
    if(this.tradeMode==='delivery'){this.drawDelivery(merchant);return;}
    const selling=this.tradeMode==='sell';
    const goods=world.shopGoods(merchant);
    const ids=(selling?[...profile.unlocked,...profile.armorOwned,...Object.keys(potions)]
      .filter(id=>world.ownedCount(id)>0&&world.resale(id)>0):Object.keys(goods))
      .sort((a,b)=>weapons[a]?.model && weapons[a].model===weapons[b]?.model?
        weapons[a].grade-weapons[b].grade:lootItemName(a).localeCompare(lootItemName(b),'de'));
    if(!ids.length){this.emptyMessage(this.menuContent,'Du hast gerade nichts zum Verkaufen.');return;}
    const items=ids.map(id=>{
      const owned=world.ownedCount(id);
      const cost=selling?world.resale(id):goods[id];
      const status=selling?cost+' Taler erhalten':
        !potions[id]&&owned?'Bereits im Gepäck':profile.weaponOverflow.includes(id)?'Bereits zurückgelegt':cost+' Taler';
      return {id,name:id==='arrows'?'12 Pfeile':(combatSupplies[id]?.count>1?combatSupplies[id].count+' × ':'')+lootItemName(id),detail:weapons[id]?.grade?'Stufe '+weapons[id].grade+' · '+status:status,
        disabled:!selling&&((potions[id]?owned>=potionLimit(profile.armor):owned>0)||profile.coins<cost || Boolean(combatSupplies[id] && profile.supplies[id]+combatSupplies[id].count>99) || Boolean(weapons[id] && (profile.unlocked.length>=weaponCapacity(profile) || profile.weaponOverflow.includes(id))))};
    });
    const trade=id=>{
      if(world.trade(merchant,id,selling)) queueMicrotask(()=>this.showMenu('merchant'));
    };
    const catalog=document.createElement('div');
    catalog.className='merchant-catalog';
    catalog.dataset.loading='';
    this.menuContent.append(catalog);
    import('./equipment-views.js').then(({mountMerchantCatalog})=>{
      if(!catalog.isConnected) return;
      this.closeEquipmentView=mountMerchantCatalog(catalog,items,trade);
      catalog.removeAttribute('data-loading');
    }).catch(()=>{
      if(!catalog.isConnected) return;
      catalog.removeAttribute('data-loading');
      for(const {id,name,detail,disabled} of items){
        const button=this.menuButton(name,detail,()=>trade(id),{disabled,itemId:id});
        button.dataset.tradeItem=id;
        catalog.append(button);
      }
    });
  }

  drawWorkshop(){
    const {game}=this,{workshop}=game.combat;
    this.menuDetail.textContent='Probewaffen und Veredelungen · Kostenlos';
    const field=(label,choices,selected,name)=>{
      const wrapper=document.createElement('label');
      wrapper.className='map-select';
      wrapper.textContent=label;
      const select=document.createElement('select');
      select.dataset.workshop=name;
      for(const [id,title] of choices) select.append(new Option(title,id));
      select.value=selected;
      wrapper.append(select);
      this.menuContent.append(wrapper);
      return select;
    };
    const ids=[...new Set([game.profile.weapon,...game.profile.unlocked,...Object.keys(shopCatalog.smith).filter(id=>weapons[id])])];
    const weapon=field('Waffe',ids.map(id=>[id,weapons[id].name]),workshop?.id??game.profile.weapon,'weapon');
    const path=field('Veredelung',[['','Ohne Veredelung'],...Object.entries(forgePaths).map(([id,value])=>[id,value.name])],
      workshop?.path??'','path');
    const mode=field('Übung',[['strike','Schaden und Haltung'],['opening','Konterfenster'],['guard','Übungshieb blocken']],
      workshop?.mode??'strike','mode');
    const readout=document.createElement('p');
    const change=()=>{
      path.disabled=weapon.value==='fists';
      if(path.disabled) path.value='';
      mode.options[2].disabled=!weapons[weapon.value].block;
      if(mode.value==='guard' && mode.options[2].disabled) mode.value='strike';
      readout.textContent=this.weaponStats(forgedWeapon(weapon.value,path.value));
    };
    for(const input of [weapon,path,mode]) input.addEventListener('change',change);
    change();
    this.menuContent.append(readout);
    this.menuButton('An die Puppe','Schaden, Ausdauer und Haltung werden im Hof angezeigt.',()=>{
      game.combat.startWorkshop(weapon.value,path.value,mode.value);
    }).dataset.workshopStart='';
    if(workshop) this.menuButton('Probe beenden','Zurück zur eigenen Ausrüstung',()=>{
      game.combat.finishWorkshop();
      this.showMenu('');
    }).dataset.workshopStop='';
  }

  forgeComparison(id){
    const section=document.createElement('section');
    section.className='forge-comparison';
    const heading=document.createElement('h4');
    heading.textContent='Veredelungen';
    section.append(heading);
    const {forged}=this.game.profile;
    for(const [path,{name,detail}] of Object.entries(forgePaths)){
      const card=document.createElement('div');
      card.dataset.path=path;
      if(forged[id]===path) card.dataset.chosen='';
      const label=document.createElement('strong');
      label.textContent=name+(forged[id]===path?' · Aktiv':'');
      const copy=document.createElement('span');
      const spec=forgedWeapon(id,path);
      const baseline=weapons[id];
      const format=item=>Math.min(...(item.strikes??[item]).map(strike=>strike.impact)).toLocaleString('de-DE',{maximumFractionDigits:2});
      copy.textContent=path==='recovery'?format(baseline)+' s → '+format(spec)+' s Erholung':detail;
      card.append(label,copy);
      section.append(card);
    }
    return section;
  }

  drawForge(merchant){
    const {world,profile}=this.game;
    this.emptyMessage(this.menuContent,Object.entries(materials).map(([id,name])=>profile.materials[id]+' '+name).join(' · '));
    if(!profile.unlocked.length){this.emptyMessage(this.menuContent,'Du brauchst eine Waffe im Inventar.');return;}
    const pick=document.createElement('select');
    pick.setAttribute('aria-label','Waffe schmieden');
    for(const id of profile.unlocked) pick.append(new Option(weapons[id].name+' +'+(profile.weaponLevels[id]??0),id));
    const id=profile.unlocked.includes(this.forgeItem)?this.forgeItem:profile.weapon;
    pick.value=id;
    pick.onchange=()=>{
      this.forgeItem=pick.value;
      this.showMenu('merchant');
    };
    this.menuContent.append(pick);
    const level=profile.weaponLevels[id]??0;
    const cap=smithUpgradeCap(profile.defeatedBosses);
    if(level<10){
      const [price,material,count]=upgradePrices[level];
      const detail=level<cap?count+' '+materials[material]+' · '+price+' Taler':'Freischaltung durch einen weiteren Boss';
      const action=this.menuButton(weapons[id].name+' auf +'+(level+1)+' aufwerten',detail,()=>{
        if(world.upgradeWeapon(merchant,id)) this.showMenu('merchant');
      },{disabled:level>=cap || profile.materials[material]<count || profile.coins<price});
      action.dataset.forge='upgrade';
    }
    const transferable=profile.unlocked.filter(other=>other!==id && profile.weaponLevels[other]>=2);
    if(transferable.length && level<cap){
      const source=document.createElement('select');
      source.setAttribute('aria-label','Waffe für Stufentransfer');
      for(const other of transferable) source.append(new Option(weapons[other].name+' +'+profile.weaponLevels[other],other));
      this.menuContent.append(source);
      this.menuButton('Stufen auf '+weapons[id].name+' übertragen','Die Hälfte der Stufen der Quellwaffe · 25 Taler je Stufe',()=>{
        if(world.transferWeaponLevels(merchant,source.value,id)) this.showMenu('merchant');
      });
    }
    this.menuButton('Waffe in Splitter zerlegen','Entfernt '+weapons[id].name+' aus dem Inventar',event=>{
      if(this.forgeDiscard!==id){this.forgeDiscard=id;event.currentTarget.firstChild.textContent='Zerlegen bestätigen';return;}
      this.forgeDiscard=null;
      if(world.dismantleWeapon(merchant,id)) this.showMenu('merchant');
    },{disabled:profile.unlocked.length<=1});
    if(profile.forged[id]) return;
    this.menuContent.append(this.forgeComparison(id));
    for(const [path,{name,detail,runeOnly}] of Object.entries(forgePaths)){
      if(runeOnly && (weapons[id].relic || weapons[id].ranged || weapons[id].block)) continue;
      const material=runeOnly?'1 Rune':'1 Rune oder Bosskern';
      const action=this.menuButton(name+' schmieden',detail+' · '+material+' · '+forgeCost+' Taler',()=>{
        if(world.forgeWeapon(merchant,id,path)) this.showMenu('merchant');
      },{disabled:!profile.materials.rune && (runeOnly || !profile.forgeCores) || profile.coins<forgeCost});
      action.dataset.forge=path;
    }
  }

  openDeliveryCache(site){
    this.deliverySite=site;
    this.showMenu('delivery');
  }

  drawDelivery(site){
    const {game}=this,{profile,world}=game;
    const lines={
      idle:'„Mein Karren hätte längst hier sein sollen. Schau in der Furt am Ostufer, wo der Weg nach Süden abbiegt.“',
      search:'Suche am Ostufer der Versunkenen Furt nach Maras Karren.',
      trace:'Die Schleifspuren führen vom Karren das Ostufer hinauf zur roten Lagerlaterne.',
      found:'Maras Warenballen ist geborgen. Du kannst ihn abgeben oder für dich öffnen.',
      returned:'„Danke. Ab jetzt bekommst du meinen Reiseproviant günstiger. Schau dir auch den Schilfpanzer an.“',
      kept:'„Ich habe von meinem Warenballen gehört. Ab jetzt gibt es hier nur den kleinen Reisevorrat.“'
    };
    this.emptyMessage(this.menuContent,lines[profile.delivery]);
    const cache=site.delivery==='crate';
    const add=(id,name,detail)=>{
      const button=this.menuButton(name,detail,()=>{
        if(world.deliver(id,site)) this.showMenu(cache?'':'merchant');
      });
      button.dataset.deliveryAction=id;
    };
    if(profile.delivery==='idle') add('start','Nach der Lieferung suchen','Versunkene Furt');
    if(profile.delivery==='found'){
      if(!cache) add('return','Lieferung zurückgeben','56 Taler und günstigerer Proviant bei Mara');
      add('keep','Lieferung behalten','16 Taler und ein Heilmittel. Maras Angebot ändert sich.');
    }
  }

  drawMap(){
    const {game}=this,{profile}=game;
    const known=areas.filter(area=>area===game.area() || profile.charted[area.id]?.length ||
      area.sites?.some(site=>profile.discoveries.includes(site.id)));
    const area=known.find(area=>area.id===this.mapArea)??game.area();
    this.mapArea=area.id;
    this.menuDetail.textContent=game.input.device==='touch'?
      'Tippe auf die Karte, um eine Markierung zu setzen.':'Klicke auf die Karte, um eine Markierung zu setzen.';
    const label=document.createElement('label');
    label.className='map-select';
    label.textContent='Gebiet';
    const select=document.createElement('select');
    for(const region of known){
      const pinned=region.sites?.some(site=>profile.pinnedHints.includes(site.id));
      select.append(new Option((pinned?'◆ ':'')+region.name,region.id));
    }
    select.value=area.id;
    select.onchange=()=>{
      this.mapArea=select.value;
      this.showMenu('map');
    };
    label.append(select);
    this.menuContent.append(label);
    drawAreaMap(game,this.menuContent,area);
  }

  drawJournal() {
    this.menuDetail.textContent='Entdeckte Spuren und Hinweise';
    let entries=0;
    const {game}=this,{profile}=game;
    if(profile.ending){
      this.appendTabs(this.menuContent,[['notes','Hinweise'],['ending','Abschluss']],this.journalTab,tab=>{
        this.journalTab=tab;
        this.showMenu('journal');
      });
      if(this.journalTab==='ending'){this.drawRunSummary();return;}
    }
    if(profile.charted.ford?.length && !profile.defeatedBosses.includes('eye-keeper')){
      const missing=game.world.eyePrerequisites();
      const entry=document.createElement('article');
      const title=document.createElement('h3');
      const detail=document.createElement('p');
      title.textContent='Das Siegel am Schrein des Auges';
      detail.textContent=game.world.canAccessArea('sanctum')?'Das Osttor in Kesselstadt zum Spinnenhain steht offen.':
        'Das Osttor zum Spinnenhain öffnet sich nach drei Siegen über die Bosse in den Außenbezirken.';
      entry.append(title,detail);
      if(missing.areas.length || missing.bosses.length){
        const open=document.createElement('p');
        open.textContent=[
          missing.remaining?missing.remaining+' Siege in den Außenbezirken fehlen':'',
          missing.bosses.length?'Offene Bosse · '+missing.bosses.map(id=>bossIndex[id].foe.name).join(', '):''
        ].filter(Boolean).join(' · ');
        entry.append(open);
      }
      this.menuContent.append(entry);
    }
    const hints=[];
    for(const area of areas){
      for(const site of area.sites||[]){
        if(profile.discoveries.includes(site.id)) hints.push({area,site});
      }
    }
    const isPinned=id=>profile.pinnedHints.includes(id);
    hints.sort((a,b)=>Number(isPinned(b.site.id))-Number(isPinned(a.site.id)));
    for(const {area,site} of hints){
      entries++;
      const entry=document.createElement('article');
      const title=document.createElement('h3');
      const text=document.createElement('p');
      title.textContent=site.name+' · '+area.name;
      text.textContent=game.input.hint(game.world.siteText(site));
      if(site.id==='kessel-mara' && profile.delivery==='search')
        text.textContent+=' Suche den Karren am Ostufer der Versunkenen Furt.';
      const actions=document.createElement('div');
      actions.className='journal-actions';
      const pin=document.createElement('button');
      pin.type='button';
      pin.textContent=isPinned(site.id)?'Lösen':'Anheften';
      pin.dataset.pinHint=site.id;
      pin.setAttribute('aria-pressed',String(isPinned(site.id)));
      pin.onclick=()=>{
        profile.pinnedHints=isPinned(site.id)?profile.pinnedHints.filter(id=>id!==site.id):[...profile.pinnedHints,site.id];
        game.saveProfile();
        this.showMenu('journal');
      };
      const locate=document.createElement('button');
      locate.type='button';
      locate.textContent='Auf Karte zeigen';
      locate.onclick=()=>{
        this.mapArea=area.id;
        this.showMenu('map');
      };
      actions.append(pin,locate);
      entry.append(title,text,actions);
      this.menuContent.append(entry);
    }
    if(!entries){
      const empty=document.createElement('p');
      empty.textContent='Lies einen Wegstein mit E, um den ersten Hinweis einzutragen.';
      this.menuContent.append(empty);
    }
    for(const id of this.game.profile.prints) this.appendPrint(this.menuContent,id);
  }

  openEpilogue(){
    this.showMenu('epilogue');
  }

  openHomecoming(site){
    this.homecomingContact=site;
    this.showMenu('homecoming');
  }

  drawHomecoming(){
    const {game}=this,{profile,world}=game;
    const {homecoming,ending}=profile;
    const contact=this.homecomingContact;
    const share=ending.choice==='share';
    this.menuTitle.textContent=share?'Der erste Wagen':'Laternen für die Furt';
    this.menuDetail.textContent=contact.name;
    this.emptyMessage(this.menuContent,world.siteText(contact));
    if(homecoming.completed) return;
    if(!homecoming.started) this.emptyMessage(this.menuContent,share?
      '„Begleite den Karren am Ostufer zum Stadttor.“':
      '„Entzünde drei Laternen am Ostufer und komm zurück.“');
    else if(!world.homecomingReady()) this.emptyMessage(this.menuContent,share?
      'Begleite den Karren am Ostufer bis zum südlichen Stadttor.':
      'Laternen entzündet · '+homecoming.lamps.length+' / 3');
    if(!homecoming.started || world.homecomingReady()){
      const start=this.menuButton(homecoming.started?'Auftrag abschließen':'Auftrag annehmen',share?'Maras Karren':'Neles Laternen',()=>{
        if(world.updateHomecomingQuest(contact)) this.showMenu('homecoming');
      });
      start.dataset.homecomingAction='';
    }
  }

  drawEpilogue(){
    const {runTiming}=this.game.profile;
    this.menuTitle.textContent='Hüter des Auges besiegt';
    this.menuDetail.textContent=runTiming?.finish!=null?
      'Zielzeit '+formatRunTime(runTiming.finish-runTiming.start,true):'Durchlauf abgeschlossen';
    this.menuButton('Ergebnis im Fundbuch','Zielzeit, Bosse und Funde',()=>{
      this.journalTab='ending';
      this.showMenu('journal');
    });
    if(this.game.area().id==='heart')
      this.menuButton('Zur Versunkenen Furt','Zurück zur Furt',()=>this.game.world.returnToFord());
    this.menuButton('Weiter erkunden','',()=>this.showMenu(''));
  }

  drawRunSummary(){
    const {profile}=this.game,{runTiming}=profile;
    const section=(title,rows)=>{
      const panel=document.createElement('section');
      panel.className='run-summary';
      const headline=document.createElement('h3');
      headline.textContent=title;
      const list=document.createElement('ul');
      for(const row of rows){
        const entry=document.createElement('li');
        entry.textContent=row;
        list.append(entry);
      }
      panel.append(headline,list);
      this.menuContent.append(panel);
    };
    if(runTiming?.finish!=null) section('Zielzeit',[formatRunTime(runTiming.finish-runTiming.start,true)]);
    section('Besiegte Bosse',profile.defeatedBosses.filter(id=>Object.hasOwn(bossIndex,id)).map(id=>{
      const time=profile.memoryTimes[id];
      return bossIndex[id].foe.name+(time?' · Bestzeit '+time.toLocaleString('de-DE',{maximumFractionDigits:2})+' s':'');
    }));
    section('Sammelbilder · '+profile.prints.length+' / '+Object.keys(keepsakes).length,
      profile.prints.length?profile.prints.map(lootItemName):['Du hast noch keine Bilder gesammelt.']);
    if(profile.prints.length){
      const gallery=document.createElement('div');
      gallery.className='summary-gallery';
      for(const id of profile.prints) this.appendPrint(gallery,id);
      this.menuContent.append(gallery);
    }
    this.menuButton('Ergebnis ansehen','Zielzeit und Abschluss',()=>this.openEpilogue());
    this.menuButton('Weiter erkunden','Fundbuch schließen',()=>this.showMenu(''));
  }

  drawAudioSettings() {
    const {game}=this;
    const audio=document.createElement('fieldset');
    audio.className='audio-settings';
    const heading=document.createElement('legend');
    heading.textContent='Audio';
    audio.append(heading);
    for(const [id,title] of [['master','Gesamtlautstärke'],['music','Musik'],['effects','Soundeffekte']]){
      const row=document.createElement('label');
      row.className='setting-row';
      const label=document.createElement('span');
      label.textContent=title;
      const slider=document.createElement('input');
      slider.type='range';
      slider.min=0;
      slider.max=100;
      slider.value=game.profile.audio[id];
      slider.setAttribute('aria-label',title);
      const value=document.createElement('span');
      value.className='setting-value';
      value.setAttribute('aria-hidden','true');
      value.textContent=slider.value+' %';
      slider.addEventListener('input',()=>{
        game.profile.audio[id]=Number(slider.value);
        value.textContent=slider.value+' %';
        game.audio.refresh();
        game.saveProfile();
      });
      row.append(label,slider,value);
      audio.append(row);
    }
    this.menuContent.append(audio);
  }

  drawGraphicsSettings({full=false}={}) {
    const {game}=this;
    const effect=document.createElement('label');
    effect.className='setting-row';
    const effectLabel=document.createElement('span');
    effectLabel.textContent='Visuelle Effektstärke';
    const control=document.createElement('input');
    control.type='range';
    control.min=0;
    control.max=100;
    control.value=game.profile.effectStrength;
    const amount=document.createElement('span');
    amount.className='setting-value';
    amount.textContent=control.value+' %';
    amount.setAttribute('aria-hidden','true');
    control.oninput=()=>{
      game.profile.effectStrength=Number(control.value);
      amount.textContent=control.value+' %';
      game.saveProfile();
    };
    effect.append(effectLabel,control,amount);
    this.menuContent.append(effect);
    if(!full) return;
    const pixiRow=document.createElement('label');
    pixiRow.className='setting-row';
    const pixiLabel=document.createElement('span');
    pixiLabel.textContent='GPU-Darstellung (WebGL)';
    const pixi=document.createElement('input');
    pixi.type='checkbox';
    let stored=null;
    try{stored=localStorage.getItem('codesoul-renderer');}catch{}
    pixi.checked=stored==='webgl';
    const pixiValue=document.createElement('span');
    pixiValue.className='setting-value';
    pixiValue.textContent=pixi.checked?'An':'Aus';
    pixi.onchange=()=>{
      try{localStorage.setItem('codesoul-renderer',pixi.checked?'webgl':'canvas');}catch{}
      pixiValue.textContent=pixi.checked?'An':'Aus';
      if(pixi.checked) game.sceneRenderer.enablePixi();
      else this.emptyMessage(this.menuContent,'Wird beim nächsten Laden der Seite ausgeschaltet.');
    };
    pixiRow.append(pixiLabel,pixi,pixiValue);
    this.menuContent.append(pixiRow);
  }

  drawPause() {
    const {game}=this;
    const nameLabel=document.createElement('label');
    nameLabel.className='setting-row';
    const nameText=document.createElement('span');
    nameText.textContent='Spielername';
    const name=document.createElement('input');
    name.type='text';
    name.maxLength=24;
    name.autocomplete='off';
    name.placeholder='Name über deiner Figur';
    name.value=game.profile.playerName;
    name.addEventListener('input',()=>{
      game.profile.playerName=name.value.trim().slice(0,24);
      game.saveProfile();
    });
    nameLabel.append(nameText,name);
    this.menuContent.append(nameLabel);

    this.drawAudioSettings();
    this.drawGraphicsSettings();
    if(!game.world.memory){
      this.menuButton('Tastenbelegung','Tastatur anpassen und Controller-Belegung ansehen',()=>this.showMenu('bindings'));
      if(game.adminMode){
        this.menuButton('Admin-Werkzeuge','Gebiete, Bosse und Spielansicht steuern',()=>this.showMenu('admin'));
        this.menuButton('Admin verlassen','Zum normalen Spielstand zurückkehren',()=>game.leaveAdminMode());
      }else this.menuButton('Spielstände','Spielstand wechseln oder neues Spiel beginnen',()=>this.showMenu('saves'));
    }
    if(game.world.memory) this.menuButton('Erinnerung verlassen','Zum Rastschrein zurückkehren',()=>game.world.leaveMemory());
  }

  drawShrine(){
    const {game}=this,{world,profile}=game;
    this.menuDetail.textContent=game.area().name;
    this.appendTabs(this.menuContent,[['travel','Reisen'],['bosses','Boss-Erinnerungen']],this.shrineTab,tab=>{
      this.shrineTab=tab;
      this.showMenu('shrine');
    });
    const note=document.createElement('p');
    note.className='shrine-notice';
    note.setAttribute('role','status');
    this.menuContent.append(note);
    if(this.shrineTab==='travel'){
      const destinations=areas.filter(area=>area!==game.area()&&profile.shrines.includes(area.id)&&world.canAccessArea(area.id));
      if(!destinations.length) note.textContent='Aktiviere einen weiteren Rastschrein mit E, um zwischen beiden zu reisen.';
      for(const area of destinations){
        const button=this.menuButton(area.name,'Am Rastschrein ankommen',()=>world.shrineTravel(areas.indexOf(area)));
        button.dataset.travelShrine=area.id;
      }
      return;
    }
    const defeated=Object.keys(bossIndex).filter(id=>profile.defeatedBosses.includes(id));
    if(!defeated.length){note.textContent='Nach deinem ersten Boss-Sieg findest du hier seine Erinnerung.';return;}
    note.textContent='Im Duell verbrauchte Gegenstände bleiben dir in der Welt erhalten. Für Erinnerungen gibt es keine Beute.';
    const label=document.createElement('label');
    label.className='map-select';
    label.textContent='Boss';
    const select=document.createElement('select');
    for(const id of defeated) select.append(new Option(bossIndex[id].foe.name,id));
    const id=defeated.includes(this.shrineBoss)?this.shrineBoss:defeated[0];
    select.value=id;
    select.onchange=()=>{
      this.shrineBoss=select.value;
      this.showMenu('shrine');
    };
    label.append(select);
    this.menuContent.append(label);
    const {foe,index}=bossIndex[id];
    const record=profile.memoryTimes[id];
    this.emptyMessage(this.menuContent,areas[index].name+(record?' · Bestzeit '+record.toLocaleString('de-DE',{maximumFractionDigits:2})+' s':''));
    const fight=this.menuButton('Mit aktueller Ausrüstung antreten',foe.name,()=>world.startMemory(id,false));
    fight.dataset.memoryMode='current';
    const gear=profile.bossMemories[id];
    const first=this.menuButton('Ausrüstung vom ersten Sieg',
      gear?[gear.weapon,gear.offhand,gear.armor.head,gear.armor.body,gear.talisman].filter(Boolean).map(lootItemName).join(' · '):
        'Für diesen früheren Sieg ist keine Ausrüstung gespeichert.',
      ()=>world.startMemory(id,true),{disabled:!gear});
    first.dataset.memoryMode='first';
  }

  drawBindings(){
    const {input}=this.game;
    this.menuDetail.textContent=input.capture?'Neue Taste drücken · Esc bricht ab':'Tastatur';
    if(input.capture){
      this.emptyMessage(this.menuContent,keyActions[input.capture][1]+' · '+input.label(input.capture,'keyboard'));
      return;
    }

    this.emptyMessage(this.menuContent,'Controller · Linker Stick bewegt. A wählt im Menü, B geht zurück. View öffnet das Spielmenü.');
    this.emptyMessage(this.menuContent,'Im Kampf: X Angriff, A Rolle, Y Interagieren, B Heilmittel, LB Steinhaut, RB Runenstoß, RT halten für Glutriss.');
    const list=document.createElement('div');
    list.className='bindings-list';
    for(const [id,[,label]] of Object.entries(keyActions)){
      const button=this.menuButton(label,input.label(id,'keyboard'),()=>{
        input.capture=id;
        this.showMenu('bindings');
      });
      button.dataset.bindAction=id;
      list.append(button);
    }
    this.menuContent.append(list);
    this.menuButton('Standardbelegung wiederherstellen','Tastatur',()=>{
      input.resetBindings();
      this.showMenu('bindings');
    });
  }

  drawAdminTools(){
    const {game}=this;
    const toggle=(label,enabled,run)=>{
      const button=this.menuButton(label,enabled?'An':'Aus',run);
      button.setAttribute('aria-pressed',String(enabled));
    };
    toggle('Gott-Modus',game.adminGod,()=>{
      game.adminGod=!game.adminGod;
      this.showMenu('admin');
    });
    toggle('Gegner passiv',game.adminPassive,()=>{
      game.setAdminPassive(!game.adminPassive);
      this.showMenu('admin');
    });

    const timeLabel=document.createElement('label');
    timeLabel.className='map-select';
    timeLabel.textContent='Zeitlupe';
    const timeSelect=document.createElement('select');
    for(const [value,label] of [['1','Normal'],['0.5','×0,5'],['0.25','×0,25']])
      timeSelect.append(new Option(label,value));
    timeSelect.value=String(game.adminTimeScale);
    timeSelect.onchange=()=>{game.adminTimeScale=Number(timeSelect.value);};
    timeLabel.append(timeSelect);
    this.menuContent.append(timeLabel);

    const zoomLabel=document.createElement('label');
    zoomLabel.className='map-select';
    zoomLabel.textContent='Kamera-Zoom';
    const zoom=document.createElement('input');
    zoom.type='range';
    zoom.min='.66';
    zoom.max='3.8';
    zoom.step='.05';
    zoom.value=String(game.sceneRenderer.targetZoom);
    const zoomValue=document.createElement('output');
    zoomValue.textContent=Number(zoom.value).toFixed(2)+'×';
    zoom.oninput=()=>{
      game.sceneRenderer.targetZoom=Number(zoom.value);
      zoomValue.textContent=Number(zoom.value).toFixed(2)+'×';
    };
    zoomLabel.append(zoom,zoomValue);
    this.menuContent.append(zoomLabel);

    const difficultyLabel=document.createElement('label');
    difficultyLabel.className='map-select';
    difficultyLabel.textContent='Schwierigkeit';
    const difficulty=document.createElement('select');
    for(const [id,level] of Object.entries(difficulties)) difficulty.append(new Option(level.name,id));
    difficulty.value=game.profile.difficulty;
    difficulty.onchange=()=>{
      game.profile.difficulty=difficulty.value;
      game.world.visited.delete(game.area().id);
      game.world.enterArea(game.profile.area,{...game.player},game.aim);
      game.saveProfile();
      this.showMenu('admin');
    };
    difficultyLabel.append(difficulty);
    this.menuContent.append(difficultyLabel);

    const areaLabel=document.createElement('label');
    areaLabel.className='map-select';
    areaLabel.textContent='Gebiet';
    const areaSelect=document.createElement('select');
    for(const [index,area] of areas.entries()) areaSelect.append(new Option(area.name,String(index)));
    this.adminArea=String(this.adminArea);
    areaSelect.value=this.adminArea;
    const locationLabel=document.createElement('label');
    locationLabel.className='map-select';
    locationLabel.textContent='Ankunft';
    const locationSelect=document.createElement('select');
    for(const [id,label] of [['entry','Eingang'],['shrine','Schrein'],['boss','Boss']])
      locationSelect.append(new Option(label,id));
    const refreshBossOption=()=>{
      const available=Object.values(bossIndex).some(entry=>entry.index===Number(areaSelect.value));
      locationSelect.querySelector('option[value="boss"]').disabled=!available;
      if(locationSelect.value==='boss'&&!available) locationSelect.value='entry';
    };
    areaSelect.onchange=()=>{
      this.adminArea=areaSelect.value;
      refreshBossOption();
    };
    refreshBossOption();
    areaLabel.append(areaSelect);
    locationLabel.append(locationSelect);
    this.menuContent.append(areaLabel,locationLabel);
    this.menuButton('Dorthin reisen','Alle Gebiete sind erreichbar',()=>{
      game.adminTeleport(Number(areaSelect.value),locationSelect.value);
    });

    const bossLabel=document.createElement('label');
    bossLabel.className='map-select';
    bossLabel.textContent='Boss';
    const bossSelect=document.createElement('select');
    for(const [id,{foe,index}] of Object.entries(bossIndex))
      bossSelect.append(new Option(foe.name+' · '+areas[index].name,id));
    if(!Object.hasOwn(bossIndex,this.adminBoss)) this.adminBoss=Object.keys(bossIndex)[0];
    bossSelect.value=this.adminBoss;
    bossSelect.onchange=()=>{this.adminBoss=bossSelect.value;};
    bossLabel.append(bossSelect);
    this.menuContent.append(bossLabel);
    this.menuButton('Boss wiederbeleben','Zum Boss reisen und den Kampf neu starten',()=>{
      game.adminSetBoss(bossSelect.value,false,true);
    });
    this.menuButton('Boss als besiegt markieren','Boss im Gebiet entfernen',()=>{
      game.adminSetBoss(bossSelect.value,true);
    });

    this.menuButton('Gegner im Gebiet entfernen','Alle Gegner sofort ausblenden',()=>game.adminClearFoes());
    this.menuButton('Gegner neu spawnen','Gegner und Bosse des Gebiets erneut laden',()=>{
      game.adminRespawnFoes();
      this.showMenu('admin');
    });
    this.menuButton('Karte vollständig aufdecken','Alle Kartenbereiche dauerhaft im Admin-Spielstand zeigen',()=>{
      const cells=Array.from({length:chartSize**2},(_,index)=>index);
      game.profile.charted=Object.fromEntries(areas.map(area=>[area.id,[...cells]]));
      game.world.chartDirty=false;
      game.saveProfile();
      game.ui.notify('Alle Karten aufgedeckt');
    });
  }

  drawPadMenu(){
    const {game}=this;
    const touch=game.input.device==='touch';
    this.menuDetail.textContent=touch?'Wähle eine Aktion':'Steuerkreuz wählt · A öffnet · B zurück';
    const buttons=game.world.memory?[['shrine','Erinnerung verlassen'],['pause','Einstellungen']]:
      [['wheel','Ausrüstung'],['bag','Inventar'],['skills','Talente'],['map','Karte'],['journal','Fundbuch'],
       ['shrine','Rastschrein'],['cycle','Item wechseln'],['pause','Einstellungen']];
    if(game.profile.companion) buttons.push(['healFox','Fuchs versorgen'],['recallFox','Fuchs zurückrufen']);
    buttons.push(['zoomIn','Hineinzoomen'],['zoomOut','Herauszoomen']);
    if(touch && !game.world.memory) buttons.push(['restart','Neuer Durchlauf']);
    for(const [id,caption] of buttons)
      this.menuButton(caption,'',()=>{
        this.showMenu('');
        game.controlAction(id);
      });
  }

  drawSaves(){
    const {game}=this,{saveStore}=game;
    this.menuDetail.textContent='Ein freier Spielstand startet einen neuen Lauf mit Timer.';
    for(const slot of slotNumbers){
      const profile=slot===saveStore.slot && game.active?game.profile:saveStore.read(slot);
      const section=document.createElement('section');
      section.className='save-card';
      const title=document.createElement('h3');
      title.textContent='Spielstand '+slot+(slot===saveStore.slot?' · Aktiv':'');
      section.append(title);
      const timing=profile?.runTiming;
      const timeStatus=timing?.finish!=null?'Zielzeit '+formatRunTime(timing.finish-timing.start,true):
        timing?'Timer läuft':'Ohne Laufzeit';
      if(profile){
        const tag=document.createElement('small');
        tag.className='save-difficulty';
        tag.dataset.difficulty=profile.difficulty??'normal';
        tag.textContent=difficultyOf(profile).name;
        title.append(' ',tag);
      }
      const resume=this.pausedRun && slot===saveStore.slot;
      if(!profile && this.difficultySlot===slot){
        for(const [id,level] of Object.entries(difficulties)){
          const pick=this.menuButton(level.name,level.detail,()=>{this.difficultySlot=null;game.switchSlot(slot,id);});
          pick.dataset.difficulty=id;
          if(id==='normal') pick.dataset.loadSlot=String(slot);
          section.append(pick);
        }
        section.append(this.menuButton('Zurück','Andere Spielstände ansehen',()=>{this.difficultySlot=null;this.showMenu('saves');}));
        this.menuContent.append(section);
        continue;
      }
      const load=this.menuButton(resume?'Weiterspielen':profile?'Spielen':'Neues Spiel',profile?
        [profile.playerName,areas[profile.area].name,'Stufe '+profile.level,timeStatus].filter(Boolean).join(' · '):
        'Mooswiese · Stufe 1 · Mit Timer · Schwierigkeit wählen',()=>{
          if(resume) return game.resumeRun();
          if(profile) return game.switchSlot(slot);
          this.difficultySlot=slot;
          this.showMenu('saves');
          this.menuContent.querySelector('[data-difficulty="normal"]')?.focus();
        });
      load.dataset.loadSlot=String(slot);
      if(slot===saveStore.slot) load.dataset.activeSlot='';
      section.append(load);
      this.menuContent.append(section);
    }
  }

  showMenu(type) {
    const game = this.game;
    const ui = this;
    const previousType=ui.menuType;
    if(game.world.memory && type && !['pause','memory-result','padMenu'].includes(type)) return;
    if(game.world.endingAge!==null && type) return;
    if(ui.closeCasino){ui.closeCasino();ui.closeCasino=null;}
    if(ui.closeEquipmentView){ui.closeEquipmentView();ui.closeEquipmentView=null;}
    if(ui.menuType==='playtest' && type!=='playtest') ui.playtest?.finish('stopped');
    if(type!=='bag') ui.discardPending=null;
    if(type!=='saves') ui.difficultySlot=null;
    if(type!=='bindings') game.input.capture=null;
    game.input.closePadText();
    if(ui.menuType==='bag' && type!=='bag') ui.invFilter='';
    ui.menuType=type;
    ui.updateEncounterTitle();
    ui.menu.dataset.view=type;
    if(type) game.combat.weaponCharge=null;
    game.input.clearHeld();
    ui.menu.hidden=!type;
    ui.result.inert=Boolean(type);
    if(!type){
      if(!ui.result.hidden) ui.resultButton.focus();
      return;
    }
    ui.closeMenu.textContent=type==='pause'?'Weiter':type==='restart'?'Abbrechen':
      type==='memory-result'?'Zum Rastschrein':'Schließen';
    ui.menuTitle.textContent={wheel:'Ausrüstungsrad',bag:'Inventar',skills:'Skilltree',machine:'Spielautomat',casino:'Casino',
      pause:'Einstellungen',map:'Karte',journal:'Fundbuch',merchant:'Handel',service:'Dienste',bank:'Bank',restart:'Neuen Durchlauf starten?',
      workshop:'Ivos Probefläche',delivery:'Maras Lieferung',shrine:'Rastschrein','memory-result':'Boss-Erinnerung',
      epilogue:'Durchlauf abgeschlossen',padMenu:'Spielmenü',bindings:'Tastenbelegung',saves:'Spielstände',
      playtest:'Spielagent',homecoming:'Rückkehr',audio:'Audio',graphics:'Grafik',admin:'Admin-Werkzeuge'}[type];
    ui.menuContent.className={wheel:'wheel',bag:'inventory',skills:'skill-tree',machine:'armor-machine',casino:'casino-menu',
      pause:'pause-settings',map:'map',journal:'journal',merchant:'merchant-menu',service:'merchant-menu',bank:'merchant-menu',restart:'restart-confirmation',
      workshop:'workshop-menu',delivery:'delivery-menu',shrine:'shrine-panel','memory-result':'memory-result',
      epilogue:'epilogue-panel',padMenu:'pad-menu',bindings:'bindings-panel',saves:'saves-panel',
      playtest:'playtest-panel',homecoming:'homecoming-panel',audio:'pause-settings',graphics:'pause-settings',admin:'pause-settings'}[type];
    ui.menuContent.replaceChildren();
    if(previousType!==type) ui.menuContent.scrollTop=0;
    if(type==='restart'){
      ui.menuDetail.textContent='Beginne wieder auf Stufe 1 mit der Startausrüstung.';
      ui.emptyMessage(ui.menuContent,'Ausrüstung, Talente, Taler, Begleiter und Weltfortschritt werden gelöscht.');
      const confirm=ui.menuButton('Spielstand zurücksetzen','Neues Spiel in der Mooswiese',()=>game.restartRun());
      confirm.classList.add('danger-action');
      ui.menuContent.append(confirm);
    }else if(type==='padMenu'){
      ui.drawPadMenu();
    }else if(type==='bindings'){
      ui.drawBindings();
    }else if(type==='saves'){
      ui.drawSaves();
    }else if(type==='audio'){
      ui.menuDetail.textContent='';
      ui.drawAudioSettings();
    }else if(type==='graphics'){
      ui.menuDetail.textContent='';
      ui.drawGraphicsSettings({full:true});
    }else if(type==='playtest'){
      (ui.playtest??=new PlaytestPanel(ui)).draw();
    }else if(type==='admin'){
      ui.menuDetail.textContent='Admin-Spielstand · F1 öffnet dieses Menü';
      ui.drawAdminTools();
    }else if(type==='homecoming'){
      ui.drawHomecoming();
    }else if(type==='epilogue'){
      ui.drawEpilogue();
    }else if(type==='shrine'){
      ui.drawShrine();
    }else if(type==='memory-result'){
      const {id,outcome,elapsed}=game.world.memory;
      ui.menuTitle.textContent=outcome==='won'?'Erinnerung gemeistert':'Erinnerung verblasst';
      ui.menuDetail.textContent=bossIndex[id].foe.name;
      if(outcome==='won') ui.emptyMessage(ui.menuContent,'Zeit · '+elapsed.toLocaleString('de-DE',{maximumFractionDigits:2})+' s');
      else if(game.combat.fatalAttack) ui.emptyMessage(ui.menuContent,'Letzter Treffer · '+game.combat.fatalAttack);
    }else if(type==='map'){
      ui.drawMap();
    }else if(type==='workshop'){
      ui.drawWorkshop();
    }else if(type==='delivery'){
      ui.menuDetail.textContent='Lager am Ostufer';
      ui.drawDelivery(ui.deliverySite);
    }else if(type==='journal'){
      ui.drawJournal();
    } else if(type==='pause'){
      ui.menuDetail.textContent=game.active?'Spiel pausiert':'';
      ui.drawPause();
    } else if(type==='casino'){
      ui.drawCasino();
    } else if(type==='machine'){
      ui.drawMachine();
    } else if(type==='bag'){
      ui.drawInventory();
    } else if(type==='service'){
      ui.drawTownService();
    } else if(type==='bank'){
      ui.drawBank();
    } else if(type==='merchant'){
      ui.drawMerchant();
    } else if(type==='skills'){
      ui.menuDetail.textContent=game.profile.points+' Talentpunkte verfügbar';
      for(const [id,talent] of Object.entries(talents)){
        const learned=game.profile.talents.includes(id);
        const locked=talent.requires && !game.profile.talents.includes(talent.requires);
        const effect=talent.effect.replace(/^\[[123]\]/,()=> '['+game.input.label(id)+(id==='rift'?' halten':'')+']');
        const detail=effect+(learned?' · Gelernt':locked?' · Braucht '+talents[talent.requires].name:'');
        const button=ui.menuButton(talent.name,detail,()=>{
          game.profile.talents.push(id);
          game.profile.points--;
          if(id==='vigor') game.player.hp+=25;
          if(id==='breath') game.stamina+=20;
          if(id==='endurance') game.stamina+=30;
          game.saveProfile();
          ui.showMenu(type);
        },{disabled:learned||locked||!game.profile.points,selected:learned,itemId:'talent:'+id});
        button.dataset.skill=id;
        if(talent.requires) button.dataset.child='';
      }
    } else {
      ui.menuDetail.textContent='Wähle deine Waffe und dein Schnellitem.';
      const entries=[
        ...Object.entries(weapons).filter(([id])=>id==='fists'?game.profile.weapon==='fists':game.profile.unlocked.includes(id))
          .map(([id,item])=>['weapon',id,item.name,ui.weaponStats(item),false]),
        ...Object.entries(potions).map(([id,item])=>['potion',id,item.name,
          item.restore+' · ×'+game.profile.stock[id],false])
      ];
      ui.menuContent.classList.toggle('wheel-grid',entries.length>6);
      entries.forEach(([kind,id,label,info,disabled],index)=>{
        const button=ui.menuButton(label,info,()=>ui.equip(kind,id),{disabled,selected:game.profile[kind]===id,itemId:id});
        if(kind==='weapon') button.style.setProperty('--weapon-color',weaponTiers[weapons[id].tier].color);
        const angle=index*2*Math.PI/entries.length-Math.PI/2;
        button.style.left=(50+40*Math.cos(angle))+'%';
        button.style.top=(50+35*Math.sin(angle))+'%';
      });
      if(type==='wheel'){
        const label=document.createElement('div');
        label.className='wheelCenter';
        const weapon=document.createElement('strong');
        const potion=document.createElement('span');
        weapon.textContent=game.equipped().name;
        potion.textContent=potions[game.profile.potion].name+' ×'+game.profile.stock[game.profile.potion];
        label.append(weapon,potion);
        ui.menuContent.append(label);
      }
    }
    ui.closeMenu.focus();
  }

  updateRunTimer(){
    const timing=this.game.profile.runTiming;
    this.runTimer.hidden=false;
    this.runTimer.toggleAttribute('data-untimed',!timing);
    const finished=timing?.finish!=null;
    const label=finished?'Zielzeit':'Laufzeit';
    const end=finished?timing.finish:(this.game.runPausedAt??Date.now());
    const text=timing?formatRunTime(end-timing.start,finished):'Ab neuem Lauf';
    if(this.runTimerLabel.textContent!==label) this.runTimerLabel.textContent=label;
    if(this.runTimerValue.textContent!==text) this.runTimerValue.textContent=text;
  }

  updatePrompts() {
    const game = this.game;
    const world = game.world;
    const combat = game.combat;
    const ui = this;
    ui.updateRunTimer();
    ui.updateEncounterTitle();
    const drink=activeBarBuff(game);
    ui.barBuff.hidden=!drink;
    const buffLabel=drink?drink.name+' · '+Math.ceil(game.barBuff.until-game.time)+' s':'';
    if(ui.barBuff.textContent!==buffLabel) ui.barBuff.textContent=buffLabel;
    const roaming=game.active && !ui.menuType && !world.memory && world.endingAge===null;
    const echo=roaming && world.nearbyEcho();
    const returning=roaming && world.nearbyHomecoming();
    const machine=roaming && !combat.usingItem && world.nearbyMachine();
    const chest=roaming && world.nearbyChest();
    const nearby=roaming?world.nearbySiteOrExit():{};
    const site=!combat.usingItem && nearby.site;
    const exit=nearby.exit;
    const shrine=roaming && world.nearbyShrine();
    const sealed=chest?.requiresBoss && !game.profile.defeatedBosses.includes(chest.requiresBoss);
    const stone=roaming?world.nearbyRestStone():null;
    const prompt=combat.workshop?'':echo?'[E] '+(echo.coins?(echo.xp?echo.xp+' XP und ':'')+echo.coins+' Taler':echo.xp+' XP')+' bergen':
      returning?(returning.type==='wagon'?'[E] Karren anfahren':'[E] Laterne entzünden'):
      stone?'[E] Am Raststein rasten':
      machine?'[E] Spielautomaten':
      chest?(sealed?'[E] Versiegelte Truhe':chest.state==='closed'?'[E] Kiste öffnen':'[E] Beute einsammeln'):
      site?'[E] '+site.name+(site.shop?' · Handeln':site.companion?' ansprechen':
        site.npc?' sprechen':site.delivery==='crate'?' prüfen':site.delivery==='tracks'?' untersuchen':
        site.fieldValve?(game.profile.discoveries.includes(site.id)?' prüfen':' öffnen'):site.finale?' ansehen':
        site.weaponReward?' ziehen':site.relicSite?' untersuchen':
        site.workshop?' öffnen':site.sluiceValve?' drehen':
        site.reflection?' untersuchen':
        site.signal && !game.profile.discoveries.includes(site.id)?' entzünden':' lesen'):
      shrine?(game.profile.shrines.includes(game.area().id)?'[E] Rasten · [T] Schreinmenü':'[E] Rastschrein aktivieren'):
      exit?(world.exitPrompt(exit)||'[E] Nach '+areas[exit.index].name):
      roaming && world.chestAbove()?'Die Kiste liegt höher · über den Hang hinaufsteigen':'';
    const shown=prompt.replaceAll('[E]','['+game.input.label('interact')+']').replaceAll('[T]','['+game.input.label('shrine')+']');
    if(ui.interact.textContent!==shown){
      ui.interact.textContent=shown;
      ui.interact.hidden=!prompt;
    }
    const key=id=>game.input.label(id);
    const {profile}=game;
    this.guardControl.hidden=!game.equipped().block;
    const region=game.area().id;
    let goal='';
    if(roaming){
      if(profile.echo?.area===region) goal='Verlorene Beute · Karte mit '+key('map')+' öffnen';
      else if(region==='meadow' && !profile.charted.ford?.length) goal='Zur Furt · Folge dem Weg nach Osten';
      else if(region==='ford' && !profile.charted.kessel?.length) goal='Kesselstadt · Dem Weg zum Südausgang folgen';
      else if(region==='ford' && profile.homecoming.started && !profile.homecoming.completed)
        goal=world.homecomingReady()?'Zurück nach Kesselstadt':profile.ending.choice==='share'?
          'Maras Karren · Bleib in seiner Nähe und halte den Weg frei':'Neles Laternen · '+profile.homecoming.lamps.length+' / 3';
    }
    ui.beginnerGoal.hidden=!goal;
    if(ui.beginnerGoal.textContent!==goal) ui.beginnerGoal.textContent=goal;
    const counterReady=combat.wardCharge>0 && combat.cooldowns.pulse===0;
    const workshop=combat.workshop;
    const report=workshop?workshop.mode==='guard' && workshop.blockText?workshop.blockText:
      (workshop.mode==='guard'?'Übungshieb · '+key('guard')+' halten':
        workshop.damage+' Schaden · '+workshop.cost+' AP · '+(workshop.broken?'Haltung gebrochen':Math.round(workshop.dummy.posture)+' / 76 Haltung')):
      '';
    ui.workshopHint.hidden=!report || Boolean(ui.menuType);
    const reportText=workshop && report?report+' · '+key('interact')+': Probe ändern':report;
    if(ui.workshopHint.textContent!==reportText) ui.workshopHint.textContent=reportText;
    ui.memoryHint.hidden=!world.memory || Boolean(ui.menuType);
    if(world.memory) ui.memoryHint.textContent='Boss-Erinnerung · '+(game.input.device==='pad'?
      'View → Erinnerung verlassen':key('shrine')+' Zurück zum Rastschrein');
    const touch=game.input.device==='touch';
    const powers=Object.keys(abilitySpecs)
      .filter(id=>game.profile.talents.includes(id))
      .filter(id=>!touch || combat.cooldowns[id]>0 || id==='pulse' && counterReady).map(id=>
      (touch?'':'['+key(id)+(id==='rift'?' halten':'')+'] ')+(id==='pulse'&&counterReady?'Steinkonter bereit':abilitySpecs[id].name+' · '+abilitySpecs[id].cost+' Mana')+
      (combat.cooldowns[id]>0?' · '+Math.ceil(combat.cooldowns[id])+' s':''));
    if(combat.mistCounter>0) powers.unshift('['+key('strike')+'] Nebelsichel bereit');
    if(combat.riposteTime>0) powers.unshift('['+key('strike')+'] Riposte bereit');
    if(combat.talismanCharge>0 && game.profile.talisman==='emberband') powers.unshift('Glutband bereit · '+Math.ceil(combat.talismanCharge)+' s');
    if(combat.guarding) powers.unshift('Schild gehoben');
    ui.abilityStatus.toggleAttribute('data-counter',counterReady);
    const powerLine=powers.join(' / ');
    if(ui.abilityStatus.textContent!==powerLine) ui.abilityStatus.textContent=powerLine;
    const justReleased=combat.riftWake && combat.riftWake.age<.18;
    ui.riftCharge.hidden=!(combat.riftCast || justReleased || combat.weaponCharge) || Boolean(ui.menuType);
    if(combat.weaponCharge){
      const progress=combat.weaponCharge.age/combat.weaponCharge.limit;
      ui.riftProgress.value=progress;
      const chargeName=combat.weaponCharge.weapon.ranged?'Bogen':'Glockenbrecher';
      ui.riftCharge.querySelector('label').textContent=chargeName+(progress>=1?' · Loslassen':' · '+key('strike')+' halten');
    }else if(combat.riftCast){
      ui.riftProgress.value=Math.min(1,combat.riftCast.age/abilitySpecs.rift.charge);
      ui.riftCharge.querySelector('label').textContent=game.input.device==='touch'?'Glutriss · gedrückt halten':'Glutriss · '+key('rift')+' halten';
    }else if(justReleased){
      ui.riftProgress.value=1;
      ui.riftCharge.querySelector('label').textContent='Glutriss ausgelöst';
    }
    if(ui.hintUntil && game.time>ui.hintUntil){
      ui.notice.textContent='';
      ui.hintUntil=0;
    }
    if(ui.findUntil && game.time>ui.findUntil){
      ui.findPreview.hidden=true;
      ui.findUntil=0;
    }
  }

  updateCompanionMeter(){
    const actor=this.game.combat.companion.actor;
    this.companionStatus.hidden=!actor;
    this.companionControl.hidden=!actor;
    if(!actor) return;
    this.companionLife.max=actor.maxHp;
    this.updateMeter(this.companionLife,this.companionText,actor.hp);
    this.companionStatus.toggleAttribute('data-down',actor.hp===0);
    if(actor.hp===0) this.companionText.textContent='Am Boden';
  }

  bindControls() {
    this.closeMenu.onclick = () => this.menuType==='memory-result'?this.game.world.leaveMemory():this.showMenu("");
    document.querySelector('#shrineAction').onclick=()=>{
      if(!this.menuType) this.game.world.openShrine();
    };
    for (const button of document.querySelectorAll(".controls [data-menu]")) {
      button.onclick = () => {
        if(!this.game.active) return;
        if(button.dataset.menu==='map') this.mapArea=null;
        this.showMenu(button.dataset.menu);
      };
    }
    this.resultButton.onclick = () => {
      if(this.result.hasAttribute('data-main')){
        this.playMenuSound('menuPick');
        if(this.game.adminMode) return this.game.resumeRun();
        this.showMenu('saves');
      }
      else this.game.reset({wake:this.resultButton.dataset.wake === 'yes'});
    };
    const mainAction=(selector,type)=>{
      const button=document.querySelector(selector);
      button.onclick=()=>{this.playMenuSound('menuPick');this.showMenu(type);};
    };
    mainAction('.start-audio','audio');
    mainAction('.start-graphics','graphics');
    mainAction('.start-controls','bindings');
    mainAction('.start-saves','saves');
    mainAction('.start-playtest','playtest');
    document.querySelector('.start-admin').onclick=()=>this.openAdminMode();
    window.addEventListener('keydown',event=>{
      if(event.key!=='F1' || !this.game.adminMode || !this.game.active) return;
      event.preventDefault();
      this.showMenu(this.menuType==='admin'?'':'admin');
    });
    this.result.addEventListener('keydown',event=>{
      if(!this.result.hasAttribute('data-main') || this.menuType || !['ArrowDown','ArrowUp'].includes(event.key)) return;
      const items=[...this.result.querySelectorAll('.start-panel button')].filter(button=>button.offsetParent);
      const index=items.indexOf(document.activeElement);
      const next=items[(index+(event.key==='ArrowDown'?1:-1)+items.length)%items.length];
      if(next){
        next.focus();
        this.noteMainMenu(next,true);
      }
      event.preventDefault();
      event.stopPropagation();
    });
    for(const button of this.result.querySelectorAll('.start-panel button')){
      button.addEventListener('pointerenter',()=>this.noteMainMenu(button));
      button.addEventListener('focus',()=>this.noteMainMenu(button));
    }
    document.querySelector("#restartRun").onclick = () => this.showMenu('restart');
  }

  showWelcome(complete) {
    this.result.hidden = false;
    this.result.toggleAttribute('data-main',true);
    const title=this.result.querySelector("h2"),code=document.createElement('span'),soul=document.createElement('span');
    code.textContent='code';
    soul.textContent='soul';
    soul.className='title-soul';
    title.replaceChildren(code,soul);
    this.resultNote.textContent=complete?'Durchlauf abgeschlossen. Erkunde weiter oder lies deinen Abschluss im Fundbuch.':'';
    this.resultButton.textContent = this.game.adminMode?'Admin fortsetzen':'Spielen';
    const summary=this.result.querySelector('.start-summary');
    const {saveStore}=this.game,profile=this.game.active||this.pausedRun?this.game.profile:saveStore.read();
    summary.textContent=this.game.adminMode?['Admin-Spielstand',areas[this.game.profile.area]?.name].filter(Boolean).join(' · '):
      profile?['Spielstand '+saveStore.slot,areas[profile.area]?.name,'Stufe '+profile.level,difficultyOf(profile).name].filter(Boolean).join(' · '):'Neues Spiel';
    document.querySelector('.start-admin').textContent=this.game.adminMode?'Admin verlassen':'Admin';
    this.resultButton.dataset.wake=this.game.profile.checkpoint?'yes':'no';
    this.mainMenuItem=null;
    this.resultButton.focus();
  }

  async openAdminMode(){
    const {game}=this;
    if(game.adminMode){
      game.leaveAdminMode();
      return;
    }
    let unlocked=false;
    try{unlocked=window.sessionStorage.getItem(adminUnlockStorageKey)==='1';}
    catch{
      this.resultNote.textContent='Die Sitzungsfreigabe ist in diesem Browser nicht verfügbar.';
      return;
    }
    if(!unlocked){
      const value=window.prompt('Admin-Passwort');
      if(value===null) return;
      try{unlocked=await verifyAdminPassword(value);}
      catch{
        this.resultNote.textContent='Die Passwortprüfung ist in diesem Browser nicht verfügbar.';
        return;
      }
      if(!unlocked){
        this.resultNote.textContent='Das Passwort stimmt nicht.';
        return;
      }
      try{window.sessionStorage.setItem(adminUnlockStorageKey,'1');}
      catch{
        this.resultNote.textContent='Die Sitzungsfreigabe konnte nicht gespeichert werden.';
        return;
      }
    }
    if(!game.enterAdminMode()){
      this.resultNote.textContent='Der Admin-Spielstand konnte nicht gespeichert werden.';
    }
  }

  playMenuSound(name){
    this.game.audio.unlock();
    this.game.audio.play(name);
  }

  noteMainMenu(button,announce=false){
    if(!this.result.hasAttribute('data-main') || this.menuType || button?.disabled || button?.hidden) return;
    if(this.mainMenuItem===button) return;
    const changed=Boolean(this.mainMenuItem);
    this.mainMenuItem=button;
    if(changed || announce) this.playMenuSound('menuMove');
  }
}
