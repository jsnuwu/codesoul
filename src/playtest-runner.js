import { chooseAction } from './playtest-policy.js';
import { readPlaytestState } from './playtest-state.js';

const playtestWait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function playtestKeys(keys,ms){
  for(const key of keys) window.dispatchEvent(new KeyboardEvent('keydown',{key}));
  try{await playtestWait(ms);}
  finally{for(const key of keys) window.dispatchEvent(new KeyboardEvent('keyup',{key}));}
}

export async function runPlaytestFrame(game,token){
  const emit=(kind,payload={})=>window.parent.postMessage({channel:'codesoul-playtest',token,kind,...payload},location.origin);
  const event=(type,details)=>emit('event',{event:{type,...details}});
  const observe=()=>readPlaytestState(game);
  const errors=[];
  window.addEventListener('error',e=>{
    errors.push(e.message);
    event('error',{message:e.message,state:observe()});
  });
  const click=selector=>{
    const button=document.querySelector(selector);
    if(!button || button.disabled || button.closest('[hidden]')) throw Error('Bedienelement fehlt: '+selector);
    button.click();
  };
  try{
    game.profile.audio.master=0;
    click('.start-saves');
    click('[data-load-slot="2"]');
    await playtestWait(80);
    const success=game.active && !game.ui.menuType;
    event('save-slot',{success,reproduction:'Startbildschirm → Spielstände → Neues Spiel in Slot 2.',
      message:errors.at(-1),state:observe()});
    if(!success){
      click('#closeMenu');
      click('#result .primary');
    }
    game.profile.audio.master=0;
    game.audio.refresh();
    await playtestKeys(['m'],80);
    event('map',{success:game.ui.menuType==='map',state:observe()});
    await playtestKeys(['Escape'],60);

    const visits=new Map();
    let state=observe(),deaths=0;
    event('start',{state});
    for(let turn=0;turn<125;turn++){
      if(!state.active){
        await playtestWait(850);
        state=observe();
        if(!state.result || state.active) break;
        event('death',{state});
        if(++deaths>=2) break;
        click('#result .primary');
        await playtestWait(170);
        state=observe();
        continue;
      }
      const tile=state.area+'/'+Math.round(state.player.x)+'/'+Math.round(state.player.y);
      visits.set(tile,(visits.get(tile)??0)+1);
      const action=chooseAction(state,visits);
      const previous=state;
      await playtestKeys(action.keys,action.ms);
      state=observe();
      event('action',{action,state,damage:Math.max(0,previous.player.hp-state.player.hp)});
      if(previous.area!==state.area) event('region',{from:previous.region,to:state.region,state});
      if(previous.area===state.area && !previous.shrine.active && state.shrine.active) event('shrine',{state});
      if(state.area==='kessel') break;
    }
    emit('finish',{status:'done'});
  }catch(error){
    event('error',{message:error.message,state:observe()});
    emit('finish',{status:'error'});
  }
}
