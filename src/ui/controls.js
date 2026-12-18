export const keyActions={
  up:['w','Nach oben'],left:['a','Nach links'],down:['s','Nach unten'],right:['d','Nach rechts'],
  sprint:['shift','Sprinten'],strike:['j','Angreifen'],dodge:[' ','Ausweichen'],guard:['c','Schild halten'],
  interact:['e','Interagieren'],lockOn:['v','Ziel erfassen'],item:['x','Item benutzen'],cycle:['f','Item wechseln'],
  pulse:['1','Runenstoß'],ward:['2','Steinhaut'],rift:['3','Glutriss'],
  healFox:['g','Fuchs versorgen'],recallFox:['h','Fuchs zurückrufen'],
  wheel:['q','Ausrüstung'],bag:['i','Inventar'],skills:['k','Talente'],map:['m','Karte'],journal:['l','Fundbuch'],
  shrine:['t','Rastschrein'],pause:['escape','Einstellungen'],restart:['r','Neuer Durchlauf'],
  zoomIn:['+','Hineinzoomen'],zoomOut:['-','Herauszoomen']
};

const bindingsKey='codesoul-controls-v1';
const padActions={0:'dodge',1:'item',2:'strike',3:'interact',4:'ward',5:'pulse',7:'rift',8:'padMenu',9:'pause',10:'lockOn',11:'zoomIn'};
const padNames={0:'A',1:'B',2:'X',3:'Y',4:'LB',5:'RB',6:'LT',7:'RT',8:'View',9:'Menu',10:'L3',11:'R3'};
const keyNames={' ':'Leertaste',escape:'Esc',shift:'Shift',arrowup:'↑',arrowdown:'↓',arrowleft:'←',arrowright:'→'};
const padBack='B';
const textFields='input:not([type=button]), select, textarea, [contenteditable=true]';
const coarseControls=globalThis.matchMedia?.('(pointer: coarse)');
const touchNames={lockOn:'Ziel',move:'Stick',strike:'Angriff',dodge:'Rolle',sprint:'Stick am Rand',interact:'Benutzen',
  item:'Item',pulse:'Runenstoß',ward:'Steinhaut',rift:'Glutriss',guard:'Schild',map:'Karte',zoom:'Zwei Finger oder + / −'};

function validBinding(key){
  return typeof key==='string' && (key.length===1 || ['shift','arrowup','arrowdown','arrowleft','arrowright'].includes(key));
}

export class GameInput {
  constructor(game,storage){
    this.game=game;
    this.storage=storage;
    this.device=coarseControls?.matches?'touch':'keyboard';
    this.keysDown=new Map();
    this.padMove=[0,0];
    this.padSprint=false;
    this.padButtons=[];
    this.padIndex=null;
    this.padNav='';
    this.padRepeat=0;
    this.padText=null;
    this.capture=null;
    this.touchMove=[0,0];
    this.touchSprint=false;
    this.touchHeld=new Map();
    this.pinchPoints=new Map();
    this.bindings=this.loadBindings();
  }

  loadBindings(){
    let saved;
    try{saved=JSON.parse((this.storage??localStorage).getItem(bindingsKey));}catch{}
    const bindings=Object.fromEntries(Object.entries(keyActions).map(([id,[key]])=>[id,key]));
    for(const id of Object.keys(bindings)){
      const key=saved?.[id];
      if(validBinding(key)) bindings[id]=key;
    }
    if(!saved?.guard){
      const used=new Set(Object.entries(bindings).filter(([id])=>id!=='guard').map(([,key])=>key));
      bindings.guard=['c','v','b','n','z',...Array.from('abcdefghijklmnopqrstuvwxyz0123456789')].find(key=>!used.has(key));
    }
    return new Set(Object.values(bindings)).size===Object.keys(bindings).length?bindings:
      Object.fromEntries(Object.entries(keyActions).map(([id,[key]])=>[id,key]));
  }

  setBinding(id,key){
    if(!Object.hasOwn(keyActions,id) || !validBinding(key)) return false;
    const duplicate=Object.keys(this.bindings).find(action=>action!==id && this.bindings[action]===key);
    if(duplicate) this.bindings[duplicate]=this.bindings[id];
    this.bindings[id]=key;
    this.persistBindings();
    return true;
  }

  persistBindings(){
    try{(this.storage??localStorage).setItem(bindingsKey,JSON.stringify(this.bindings));}catch{}
    this.clearHeld();
    this.refreshLabels();
  }

  resetBindings(){
    this.bindings=Object.fromEntries(Object.entries(keyActions).map(([id,[key]])=>[id,key]));
    this.persistBindings();
  }

  clearHeld(){
    this.keysDown.clear();
    this.game.keys.clear();
    this.padMove=[0,0];
    this.padSprint=false;
    this.touchMove=[0,0];
    this.touchSprint=false;
    this.touchHeld.clear();
    this.pinchPoints.clear();
    this.stickPointer=null;
    this.paintStick();
  }

  label(id,device=this.device){
    if(device==='touch') return touchNames[id]??'Menü';
    if(id==='move') return device==='pad'?'Linker Stick': ['up','left','down','right'].map(key=>this.label(key,'keyboard')).join('/');
    if(id==='zoom') return device==='pad'?'View · Zoom':'Mausrad';
    if(device==='pad'){
      if(id==='sprint') return 'LT';
      if(id==='guard') return 'R3';
      const button=Object.keys(padActions).find(key=>padActions[key]===id);
      return button===undefined?'View':padNames[button];
    }
    const key=this.bindings[id];
    return keyNames[key]??key?.toUpperCase()??'';
  }

  hint(text){
    const actions={E:'interact',T:'shrine','1':'pulse','2':'ward','3':'rift'};
    return text.replace(/\bmit (E|T|[123])\b/g,(_,key)=>'mit '+this.label(actions[key]));
  }

  refreshLabels(){
    for(const label of document.querySelectorAll('[data-control]')){
      const text=this.label(label.dataset.control);
      if(label.textContent!==text) label.textContent=text;
    }
  }

  use(device){
    if(this.device===device) return;
    this.device=device;
    this.refreshLabels();
    if(device!=='touch'){
      this.touchMove=[0,0];
      this.touchSprint=false;
      this.touchHeld.clear();
      this.pinchPoints.clear();
      this.stickPointer=null;
      this.paintStick();
    }
  }

  movement(){
    const keys=this.game.keys;
    const x=+keys.has('d')-keys.has('a'),y=+keys.has('s')-keys.has('w');
    return x||y?[x,y]:this.touchMove.some(Boolean)?this.touchMove:this.padMove;
  }

  sprinting(){
    return this.game.keys.has('shift') || this.padSprint || this.touchSprint;
  }

  holding(id){
    const pad=id==='guard'?11:Object.keys(padActions).find(key=>padActions[key]===id);
    return this.game.keys.has(keyActions[id][0]) || Boolean(this.padButtons[pad]) || [...this.touchHeld.values()].includes(id);
  }

  paintStick(){
    const puck=this.stick?.firstElementChild;
    if(puck) puck.style.transform='translate('+this.touchMove.map(value=>value*68+'%').join(',')+')';
  }

  bindTouch(){
    this.bindPinch(this.game.sceneRenderer.canvas);
    this.touchPanel=document.querySelector('#touchControls');
    this.stick=document.querySelector('#touchStick');
    const pad=this.stick;
    const track=event=>{
      if(event.pointerId!==this.stickPointer) return;
      const rect=pad.getBoundingClientRect();
      const x=(event.clientX-(rect.left+rect.width/2))/(rect.width*.40);
      const y=(event.clientY-(rect.top+rect.height/2))/(rect.height*.40);
      const distance=Math.hypot(x,y);
      this.touchMove=distance<.16?[0,0]:[x/Math.max(1,distance),y/Math.max(1,distance)];
      this.touchSprint=distance>1.17;
      this.paintStick();
    };
    pad.onpointerdown=event=>{
      if(event.pointerType!=='touch' || this.stickPointer!=null) return;
      event.preventDefault();
      this.use('touch');
      this.stickPointer=event.pointerId;
      pad.setPointerCapture?.(event.pointerId);
      track(event);
    };
    pad.onpointermove=track;
    const end=event=>{
      if(event.pointerId!==this.stickPointer) return;
      this.touchMove=[0,0];
      this.touchSprint=false;
      this.stickPointer=null;
      this.paintStick();
    };
    pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=end;
    this.touchButtons=new Map();
    for(const button of this.touchPanel.querySelectorAll('[data-touch-action]')){
      const action=button.dataset.touchAction;
      const needsHold=action==='strike'||action==='rift'||action==='guard';
      this.touchButtons.set(action,button);
      button.onpointerdown=event=>{
        if(!needsHold || event.pointerType!=='touch') return;
        event.preventDefault();
        this.use('touch');
        this.touchHeld.set(event.pointerId,action);
        button.setPointerCapture?.(event.pointerId);
        this.game.controlAction(action);
      };
      button.onpointerup=event=>this.touchHeld.delete(event.pointerId);
      button.onpointercancel=button.onlostpointercapture=event=>{
        if(this.touchHeld.delete(event.pointerId) && action==='strike') this.game.combat.weaponCharge=null;
      };
      button.onclick=event=>{
        if(!needsHold || event.detail===0) this.game.controlAction(action);
      };
    }
  }

  bindPinch(canvas){
    const {game,pinchPoints}=this;
    const canZoom=()=>game.active && !game.ui.menuType && game.world.endingAge===null;
    const point=event=>[event.clientX,event.clientY];
    const spread=()=>{
      if(pinchPoints.size!==2) return 0;
      const [[x,y],[u,v]]=pinchPoints.values();
      return Math.hypot(u-x,v-y);
    };
    canvas.addEventListener('pointerdown',event=>{
      if(event.pointerType!=='touch' || !canZoom()) return;
      pinchPoints.set(event.pointerId,point(event));
      canvas.setPointerCapture?.(event.pointerId);
    });
    canvas.addEventListener('pointermove',event=>{
      if(!pinchPoints.has(event.pointerId)) return;
      const previous=spread();
      pinchPoints.set(event.pointerId,point(event));
      const next=spread();
      if(canZoom() && previous>=16 && next>=16) game.zoomBy(next/previous);
    });
    const forget=event=>pinchPoints.delete(event.pointerId);
    for(const type of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(type,forget);
  }

  updateTouch(){
    const {game,touchPanel}=this;
    if(!touchPanel) return;
    const visible=this.device==='touch' && game.active && !game.ui.menuType && game.world.endingAge===null;
    document.body.toggleAttribute('data-touch',this.device==='touch');
    touchPanel.hidden=!visible;
    if(!visible) return;
    const guard=this.touchButtons.get('guard');
    guard.hidden=!game.equipped().block;
    guard.toggleAttribute('data-guarding',game.combat.guarding);
    for(const action of ['pulse','ward','rift']){
      const button=this.touchButtons.get(action);
      button.hidden=Boolean(game.combat.workshop) || !game.profile.talents.includes(action);
      button.disabled=game.combat.cooldowns[action]>0;
    }
    const item=this.touchButtons.get('item');
    item.disabled=Boolean(game.combat.workshop);
    this.touchButtons.get('map').disabled=Boolean(game.combat.workshop);
    const label=game.profile.potion==='heal'?'Heilen':game.profile.potion==='mana'?'Mana':'Ausdauer';
    if(item.textContent!==label) item.textContent=label;
  }

  keyboard(event){
    this.game.audio.unlock();
    this.use('keyboard');
    const key=event.key.toLowerCase();
    if(this.capture){
      event.preventDefault();
      if(key!=='escape' && !this.setBinding(this.capture,key)) return;
      this.capture=null;
      this.game.ui.showMenu('bindings');
      return;
    }
    if(this.padText) this.closePadText();
    if(key!=='escape' && event.target instanceof Element && event.target.matches(textFields)) return;
    if(event.ctrlKey || event.metaKey || event.altKey) return;
    const action=key==='escape'?'pause':Object.keys(this.bindings).find(id=>this.bindings[id]===key);
    if(!action) return;
    if(key===' ' && this.game.ui.menuType && event.target instanceof HTMLButtonElement) return;
    if(this.game.active || action==='pause') event.preventDefault();
    if(this.game.world.endingAge!==null) return;
    const canonical=keyActions[action][0];
    if(!this.game.ui.menuType){
      this.game.keys.add(canonical);
      this.keysDown.set(key,canonical);
    }
    if(!event.repeat) this.game.controlAction(action);
  }

  release(key){
    const held=this.keysDown.get(key.toLowerCase());
    if(held!==undefined) this.game.keys.delete(held);
    this.keysDown.delete(key.toLowerCase());
  }

  poll(){
    if(this.storage) return;
    const game=this.game;
    const pads=Array.from(navigator.getGamepads?.()??[]).filter(Boolean);
    const pad=pads.find(candidate=>candidate.index===this.padIndex)??pads[0];
    if(!pad){
      if(this.padIndex!==null){
        this.padIndex=null;
        this.padButtons=[];
        if(this.device==='pad') game.combat.weaponCharge=null;
        this.padMove=[0,0];
        this.padSprint=false;
        this.padNav='';
        this.closePadText();
        this.use('keyboard');
      }
      return;
    }
    if(this.padIndex!==pad.index){
      this.padIndex=pad.index;
      this.padButtons=[];
      this.padNav='';
    }
    const pressed=pad.buttons.map(button=>button.pressed || button.value>.52);
    const just=id=>pressed[id]&&!this.padButtons[id];
    const ax=pad.axes[0]??0,ay=pad.axes[1]??0;
    const movement=[+Boolean(pressed[15])-Boolean(pressed[14]),+Boolean(pressed[13])-Boolean(pressed[12])];
    const x=movement[0]||ax,y=movement[1]||ay;
    if(pressed.some((_,id)=>just(id)) || Math.hypot(x,y)>.29){
      this.use('pad');
      game.audio.unlock();
    }
    const dialog=!game.ui.menu.hidden?game.ui.menu:!game.ui.result.hidden?game.ui.result:null;
    this.padMove=dialog || Math.hypot(x,y)<.22?[0,0]:[x,y];
    this.padSprint=!dialog && Boolean(pressed[6]);
    if(game.world.endingAge===null){
      if(dialog){
        this.navigate(dialog,x,y);
        if(just(0)) this.activate(dialog);
        if(just(1)||just(9)){
          if(this.padText) this.closePadText();
          else if(game.ui.menuType) game.controlAction('pause');
          else if(just(9)) game.controlAction('pause');
        }
      }else{
        this.padNav='';
        for(const [button,action] of Object.entries(padActions)){
          if(just(button) && !(action==='zoomIn' && game.equipped().block)) game.controlAction(action);
        }
      }
    }
    this.padButtons=pressed;
  }

  navigate(dialog,x,y){
    const direction=Math.abs(x)>.55 && Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):
      Math.abs(y)>.55?(y<0?'up':'down'):'';
    if(!direction){this.padNav='';return;}
    const now=this.game.time;
    if(direction===this.padNav && now<this.padRepeat) return;
    this.padRepeat=now+(direction===this.padNav?.13:.31);
    this.padNav=direction;
    const horizontal=direction==='left' || direction==='right';
    const delta=direction==='left'||direction==='up'?-1:1;
    const focused=document.activeElement;
    if(horizontal && !this.padText && dialog.contains(focused)){
      if(focused instanceof HTMLSelectElement){
        this.adjustSelect(dialog,focused,delta);
        return;
      }
      if(focused.matches('input[type=range]')){
        if(delta>0) focused.stepUp();else focused.stepDown();
        focused.dispatchEvent(new Event('input'));
        return;
      }
    }
    const root=this.padText?.panel??dialog;
    const options=this.focusables(root);
    if(!options.length) return;
    const index=options.indexOf(focused);
    options[index<0?(delta>0?0:options.length-1):(index+delta+options.length)%options.length].focus();
  }

  adjustSelect(dialog,select,delta){
    const position=[...dialog.querySelectorAll('select')].indexOf(select);
    const index=Math.max(0,Math.min(select.options.length-1,select.selectedIndex+delta));
    if(index===select.selectedIndex) return;
    select.selectedIndex=index;
    select.dispatchEvent(new Event('change'));
    dialog.querySelectorAll('select')[position]?.focus();
  }

  focusables(root){
    return [...root.querySelectorAll('button:not(:disabled), input:not(:disabled):not([type=hidden]):not([type=file]), select:not(:disabled), a[href], summary')]
      .filter(node=>node.getClientRects().length && !node.closest('[hidden]'));
  }

  activate(dialog){
    const target=document.activeElement;
    if(!dialog.contains(target)){
      this.focusables(dialog)[0]?.focus();
      return;
    }
    if(target.matches('input[type=text]')) this.openPadText(target,dialog);
    else if(target instanceof HTMLSelectElement) this.adjustSelect(dialog,target,1);
    else if(target.matches('input[type=range]')) this.navigate(dialog,0,1);
    else if(target instanceof HTMLElement) target.click();
  }

  openPadText(input,dialog){
    this.closePadText();
    const panel=document.createElement('div');
    panel.className='pad-text';
    panel.setAttribute('role','group');
    panel.setAttribute('aria-label','Bildschirmtastatur');
    const value=document.createElement('output');
    const update=text=>{input.value=text.slice(0,input.maxLength>0?input.maxLength:40);value.textContent=input.value || 'Leer';};
    panel.append(value);
    const add=(name,action)=>{
      const button=document.createElement('button');
      button.type='button';
      button.textContent=name;
      button.onclick=action;
      panel.append(button);
    };
    for(const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789') add(letter,()=>update(input.value+letter));
    add('Leerzeichen',()=>update(input.value+' '));
    add('Löschen',()=>update(input.value.slice(0,-1)));
    add('Fertig',()=>this.closePadText(true));
    this.padText={input,panel,before:input.value};
    update(input.value);
    dialog.querySelector('.panel').append(panel);
    panel.querySelector('button').focus();
  }

  closePadText(commit=false){
    if(!this.padText) return;
    const {input,panel,before}=this.padText;
    this.padText=null;
    if(!commit) input.value=before;
    else input.dispatchEvent(new Event('input'));
    panel.remove();
    if(input.isConnected) input.focus();
  }
}
