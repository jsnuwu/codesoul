import { chooseAction, createPlaytestPlan } from './playtest-policy.js';
import { readPlaytestState, playtestConsequences, playtestLogState } from './playtest-state.js';

const playtestWait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function playtestKeys(keys,ms){
  for(const key of keys) window.dispatchEvent(new KeyboardEvent('keydown',{key}));
  try{await playtestWait(ms);}
  finally{for(const key of keys) window.dispatchEvent(new KeyboardEvent('keyup',{key}));}
}

export async function runPlaytestFrame(game,token){
  const emit=(kind,payload={})=>window.parent.postMessage({channel:'codesoul-playtest',token,kind,...payload},location.origin);
  const event=(type,{state,...details})=>emit('event',{event:{type,...details,state:state&&playtestLogState(state)}});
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

    let plan=createPlaytestPlan(),state=observe(),deaths=0;
    event('start',{state});
    for(let turn=0;turn<9000;turn++){
      if(!state.active){
        await playtestWait(850);
        state=observe();
        if(!state.result || state.active) break;
        event('death',{state});
        if(++deaths>=3) break;
        click('#result .primary');
        await playtestWait(170);
        state=observe();
        plan=createPlaytestPlan();
        continue;
      }
      const action=chooseAction(state,plan);
      for(const effect of plan.events.splice(0)) emit('event',{event:effect});
      const previous=state;
      if(action.click){
        const button=document.querySelector('#menuContent '+action.click);
        if(button && !button.disabled && !button.closest('[hidden]')) button.click();
        else event('action-unavailable',{message:action.name,state});
        await playtestWait(action.ms);
      }else await playtestKeys(action.keys,action.ms);
      state=observe();
      event('action',{action,state,damage:Math.max(0,previous.player.hp-state.player.hp)});
      for(const effect of playtestConsequences(previous,state,action)) emit('event',{event:effect});
      if(previous.area!==state.area) event('region',{from:previous.region,to:state.region,state});
      if(previous.area===state.area && !previous.shrine.active && state.shrine.active) event('shrine',{state});
      if(state.ending && state.menu==='epilogue') break;
    }
    event('end',{state,coverage:state.coverage});
    emit('finish',{status:state.ending && state.menu==='epilogue'?'done':'incomplete'});
  }catch(error){
    event('error',{message:error.message,state:observe()});
    emit('finish',{status:'error'});
  }
}
