import { paintItemImage } from "./item-art.js";
import { drawAreaMap } from "./cartography.js";
import { areas, abilitySpecs, weapons, weaponTiers, armorMachine, armorItems, armorSlots, keepsakes, potions, talents } from "./data.js";

const machineItemName=id=>(weapons[id]||armorItems[id]||potions[id])?.name||'';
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
    this.boss = document.querySelector('#boss');
    this.result = document.querySelector('#result');
    this.bossName = document.querySelector('#bossName');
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
    this.findPreview=document.querySelector('#findPreview');
    this.findUntil=0;
    this.abilityStatus = document.querySelector('#abilityStatus');
    this.notice = document.querySelector('#notice');
    this.interact = document.querySelector('#interact');
    this.menu = document.querySelector('#menu');
    this.menuTitle = document.querySelector('#menuTitle');
    this.menuDetail = document.querySelector('#menuDetail');
    this.menuContent = document.querySelector('#menuContent');
    this.closeMenu = document.querySelector('#closeMenu');
    this.resultButton = this.result.querySelector('button');
    this.exploreButton=document.querySelector('#keepExploring');
    this.menuType = "";
    this.hintUntil = 0;
  }

  refreshStatus() {
    const game = this.game;
    const ui = this;
    ui.life.max=game.maxLife();
    ui.energy.max=game.maxEnergy();
    ui.areaName.textContent=game.area().name;
    ui.playerLevelLabel.textContent='Lvl '+game.profile.level;
    ui.playerXpText.textContent=game.profile.xp+' / '+game.xpNeeded()+' XP';
    ui.playerXpBar.max=game.xpNeeded();
    ui.playerXpBar.value=game.profile.xp;
    const cleared=game.profile.runCleared.includes(game.area().id)&&!game.foes.some(foe=>foe.boss&&foe.hp>0);
    ui.areaProgress.textContent=cleared?'Gesichert':'';
    ui.weaponText.style.color=weaponTiers[game.equipped().tier].color;
    ui.weaponText.textContent=game.equipped().name+(game.profile.offhand?' + '+weapons[game.profile.offhand].name:'');
    paintItemImage(ui.weaponImage,game.profile.weapon);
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
    ui.notice.textContent=text;
    ui.hintUntil=game.time+3.8;
  }

  showDeath(lost){
    const {game}=this;
    const place=game.area().name;
    const checkpoint=areas.find(area=>area.id===game.profile.checkpoint);
    this.result.toggleAttribute('data-death',true);
    this.deathPlace.textContent=place;
    this.result.querySelector('h2').textContent='Du bist gefallen';
    this.resultNote.textContent=lost>0
      ?'Dein Echo mit '+lost+' XP wartet am Todesort. Birg es mit E.'
      :'Du hast kein ungesichertes Echo zurückgelassen.';
    this.resultButton.textContent=checkpoint?'Am Rastschrein erwachen':'Am Gebietseingang erwachen';
    this.resultButton.dataset.newRun='no';
    this.resultButton.dataset.wake='yes';
    this.exploreButton.hidden=true;
    this.result.hidden=false;
    this.resultButton.focus({preventScroll:true});
  }

  revealPrint(id){
    const picture=this.findPreview.querySelector('img');
    paintItemImage(picture,id);
    picture.alt=keepsakes[id].description;
    this.findPreview.querySelector('figcaption').textContent=keepsakes[id].name;
    this.findPreview.hidden=false;
    this.findUntil=this.game.time+4.4;
  }

  updateEncounterBar() {
    const foe=this.game.foes.find(enemy=>enemy.boss && enemy.hp>0 && (enemy.alert || enemy.hp<enemy.maxHp));
    this.boss.parentElement.hidden=!foe;
    if(!foe) return;
    if(this.boss.max!==foe.maxHp) this.boss.max=foe.maxHp;
    if(this.boss.value!==foe.hp) this.boss.value=foe.hp;
    const title=foe.name+(foe.phaseThree?' · Zerfall':foe.phaseTwo?' · Erwacht':'');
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
    if(type==='weapon' && game.profile.offhand===id) game.profile.offhand=null;
    game.saveProfile();
    ui.showMenu(ui.menuType);
  }

  weaponStats(item) {
    if(item.strikes){
      return 'Sichelhieb + Stoß · '+item.strikes.map(strike=>strike.damage).join(' + ')+
        ' Schaden · '+item.cost+' AP · '+item.reach.toLocaleString('de-DE',{maximumFractionDigits:2})+' m';
    }
    const damage=Math.round(item.damage*(this.game.profile.talents.includes('edge')?1.2:1));
    return (item===weapons.fists?'Unbewaffnet':weaponTiers[item.tier].name)+' · '+damage+' Schaden · '+item.cost+' AP · '+
      item.reach.toLocaleString('de-DE')+' m';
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
      const button=this.menuButton(label,'Möglicher Gewinn: Tränke, Waffe oder Rüstung',()=>{
        world.spinArmorMachine(id);
        this.updateMachine();
      },{itemId:id});
      this.machineItems.append(button);
    }
  }

  drawInventory() {
    const game = this.game;
    const ui = this;
    ui.menuDetail.textContent='Wähle ein Fundstück zum Anlegen. Klicke einen belegten Slot zum Ablegen.';
    function group(title,className){
      const section=document.createElement('section');
      const heading=document.createElement('h3');
      section.className=className;
      heading.textContent=title;
      section.append(heading);
      ui.menuContent.append(section);
      return section;
    }
    function entry(section,title,info,action,options){
      const button=ui.menuButton(title,info,action,options);
      if(options?.weapon) button.style.setProperty('--weapon-color',weaponTiers[options.weapon.tier].color);
      section.append(button);
    }
    const slots=group('Ausgerüstet','pack-gear');
    for(const [slot,label] of Object.entries(armorSlots)){
      const id=game.profile.armor[slot];
      entry(slots,label,id?armorItems[id].name+' · Ablegen':'Leer',()=>{
        game.profile.armor[slot]=null;
        game.saveProfile();
        ui.showMenu('bag');
      },{disabled:!id,selected:Boolean(id),itemId:id});
    }
    const offhand=game.profile.offhand;
    entry(slots,'Nebenhand',offhand?weapons[offhand].name+' · Ablegen':
      game.profile.talents.includes('dual')?'Leer':'Talent: Zwei Klingen',()=>{
      game.profile.offhand=null;
      game.saveProfile();
      ui.showMenu('bag');
    },{disabled:!offhand,selected:Boolean(offhand),itemId:offhand});
    const armory=group('Waffen','inventory-group');
    for(const id of game.profile.unlocked.length?game.profile.unlocked:['fists']){
      const item=weapons[id];
      const primary=game.profile.weapon===id;
      entry(armory,item.name,(primary?'Haupthand · ':'')+ui.weaponStats(item),
        ()=>ui.equip('weapon',id),{selected:primary,weapon:item,itemId:id});
      if(id!=='fists' && game.profile.talents.includes('dual') && id!==game.profile.weapon){
        entry(armory,'Nebenhand · '+weapons[id].name,offhand===id?'Ausgerüstet':'Als Nebenhand ausrüsten',()=>{
          game.profile.offhand=id;
          game.saveProfile();
          ui.showMenu('bag');
        },{selected:offhand===id,itemId:id});
      }
    }
    const satchel=group('Verbrauchsitems','inventory-group');
    for(const [id,item] of Object.entries(potions)){
      entry(satchel,item.name,item.restore+' · ×'+game.profile.stock[id],()=>ui.equip('potion',id),{selected:game.profile.potion===id,itemId:id});
    }
    const armorBag=group('Rüstung im Rucksack','inventory-group armor-supplies');
    if(!game.profile.armorOwned.length){
      const empty=document.createElement('p');
      empty.textContent='Rüstung findest du in Kisten.';
      armorBag.append(empty);
    }
    for(const id of game.profile.armorOwned){
      const item=armorItems[id];
      const equipped=game.profile.armor[item.slot]===id;
      entry(armorBag,item.name,armorSlots[item.slot]+' · '+Math.round(item.guard*100)+' % Schutz',()=>{
        game.profile.armor[item.slot]=equipped?null:id;
        game.saveProfile();
        ui.showMenu('bag');
      },{selected:equipped,itemId:id});
    }
  }

  drawJournal() {
    this.menuDetail.textContent='Entdeckte Spuren und Hinweise';
    let entries=0;
    for(const area of areas){
      for(const site of area.sites||[]){
        if(!this.game.profile.discoveries.includes(site.id)) continue;
        entries++;
        const entry=document.createElement('article');
        const title=document.createElement('h3');
        const text=document.createElement('p');
        title.textContent=site.name+' · '+area.name;
        text.textContent=site.text;
        entry.append(title,text);
        this.menuContent.append(entry);
      }
    }
    if(!entries){
      const empty=document.createElement('p');
      empty.textContent='Lies einen Wegstein mit E, um den ersten Hinweis einzutragen.';
      this.menuContent.append(empty);
    }
    for(const id of this.game.profile.prints){
      const print=document.createElement('figure');
      print.className='found-print';
      const img=document.createElement('img');
      img.alt=keepsakes[id].description;
      paintItemImage(img,id);
      const caption=document.createElement('figcaption');
      caption.textContent=keepsakes[id].name;
      print.append(img,caption);
      this.menuContent.append(print);
    }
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

  showMenu(type) {
    const game = this.game;
    const ui = this;
    ui.menuType=type;
    game.keys.clear();
    ui.menu.hidden=!type;
    if(!type) return;
    ui.closeMenu.textContent=type==='pause'?'Weiter':'Schließen';
    ui.menuTitle.textContent={wheel:'Ausrüstungsrad',bag:'Inventar',skills:'Skilltree',machine:'Spielautomat',
      pause:'Einstellungen',map:'Karte',journal:'Fundbuch'}[type];
    ui.menuContent.className={wheel:'wheel',bag:'inventory',skills:'skill-tree',machine:'armor-machine',
      pause:'pause-settings',map:'map',journal:'journal'}[type];
    ui.menuContent.replaceChildren();
    if(type==='map'){
      ui.menuDetail.textContent='Erkundetes Gelände';
      drawAreaMap(game,ui.menuContent);
    }else if(type==='journal'){
      ui.drawJournal();
    } else if(type==='pause'){
      ui.menuDetail.textContent=game.active?'Spiel pausiert':'';
      ui.drawPause();
    } else if(type==='machine'){
      ui.drawMachine();
    } else if(type==='bag'){
      ui.drawInventory();
    } else if(type==='skills'){
      ui.menuDetail.textContent=game.profile.points+' Talentpunkte verfügbar';
      for(const [id,talent] of Object.entries(talents)){
        const learned=game.profile.talents.includes(id);
        const locked=talent.requires && !game.profile.talents.includes(talent.requires);
        const detail=talent.effect+(learned?' · Gelernt':locked?' · Braucht '+talents[talent.requires].name:'');
        const button=ui.menuButton(talent.name,detail,()=>{
          game.profile.talents.push(id);
          game.profile.points--;
          if(id==='vigor') game.player.hp+=25;
          if(id==='breath') game.stamina+=20;
          if(id==='endurance') game.stamina+=30;
          game.saveProfile();
          ui.showMenu(type);
        },{disabled:learned||locked||!game.profile.points,selected:learned});
        button.dataset.skill=id;
        if(talent.requires) button.dataset.child='';
      }
    } else {
      ui.menuDetail.textContent='Wähle deine Waffe und dein Schnellitem.';
      const entries=[
        ...Object.entries(weapons).filter(([id,item])=>
          (id!=='fists' || game.profile.weapon==='fists') &&
          (!item.hiddenUntilFound || game.profile.unlocked.includes(id))).map(([id,item])=>{
          const available=id==='fists'||game.profile.unlocked.includes(id);
          return ['weapon',id,item.name,available?ui.weaponStats(item):
            weaponTiers[item.tier].name+' · Nicht im Inventar',!available];
        }),
        ...Object.entries(potions).map(([id,item])=>['potion',id,item.name,
          item.restore+' · ×'+game.profile.stock[id],false])
      ];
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

  updatePrompts() {
    const game = this.game;
    const world = game.world;
    const combat = game.combat;
    const ui = this;
    const echo=game.active && !ui.menuType && world.nearbyEcho();
    const machine=game.active && !ui.menuType && !combat.usingItem && world.nearbyMachine();
    const chest=game.active && !ui.menuType && world.nearbyChest();
    const site=game.active && !ui.menuType && !combat.usingItem && world.nearbySite();
    const shrine=game.active && !ui.menuType && world.nearbyShrine();
    const exit=game.active && !ui.menuType && world.nearbyExit();
    const sealed=chest?.requiresBoss && !game.profile.defeatedBosses.includes(chest.requiresBoss);
    const prompt=echo?'[E] '+echo.xp+' XP bergen':
      machine?'[E] Spielautomat':
      chest?(sealed?'[E] Versiegelte Truhe':chest.state==='closed'?'[E] Kiste öffnen':'[E] Beute einsammeln'):
      site?'[E] '+site.name+(site.signal && !game.profile.discoveries.includes(site.id)?' entzünden':' lesen'):
      shrine?'[E] Am Schrein rasten':exit?(world.exitPrompt(exit)||'[E] Nach '+areas[exit.index].name):'';
    if(ui.interact.textContent!==prompt){
      ui.interact.textContent=prompt;
      ui.interact.hidden=!prompt;
    }
    const counterReady=combat.wardCharge>0 && combat.cooldowns.pulse===0;
    const powers=Object.keys(abilitySpecs).map((id,index)=>[id,index+1])
      .filter(([id])=>game.profile.talents.includes(id)).map(([id,key])=>
      '['+key+'] '+(id==='pulse'&&counterReady?'Steinkonter bereit':abilitySpecs[id].name)+
      (combat.cooldowns[id]>0?' · '+Math.ceil(combat.cooldowns[id])+' s':'')).join(' / ');
    ui.abilityStatus.toggleAttribute('data-counter',counterReady);
    if(ui.abilityStatus.textContent!==powers) ui.abilityStatus.textContent=powers;
    if(ui.hintUntil && game.time>ui.hintUntil){
      ui.notice.textContent='';
      ui.hintUntil=0;
    }
    if(ui.findUntil && game.time>ui.findUntil){
      ui.findPreview.hidden=true;
      ui.findUntil=0;
    }
  }

  bindControls() {
    this.exploreButton.onclick=()=>{
      this.game.active=true;
      this.result.hidden=true;
      this.exploreButton.hidden=true;
    };
    this.closeMenu.onclick = () => this.showMenu("");
    for (const button of document.querySelectorAll(".controls [data-menu]")) {
      button.onclick = () => { if (this.game.active) this.showMenu(button.dataset.menu); };
    }
    this.resultButton.onclick = () => {
      if (this.resultButton.dataset.newRun === "yes") this.game.restartRun();
      else this.game.reset({wake:this.resultButton.dataset.wake === "yes"});
    this.resultButton.dataset.wake = "no";
    };
    document.querySelector("#restartRun").onclick = () => this.game.restartRun();
  }

  showWelcome(complete) {
    this.result.hidden = false;
    this.result.querySelector("h2").textContent = "Betritt den Schrein";
    this.resultButton.textContent = complete ? "Neuen Durchlauf starten" : "Erkundung beginnen";
    this.resultButton.dataset.newRun = complete ? "yes" : "no";
    this.exploreButton.hidden=!complete;
  }
}
