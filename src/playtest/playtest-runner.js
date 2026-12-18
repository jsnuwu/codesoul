import { chooseAction, createPlaytestPlan } from './playtest-policy.js';
import { readPlaytestState, playtestConsequences, playtestLogState, playtestExplorationReport } from './playtest-state.js';

const playtestWait=ms=>new Promise(resolve=>setTimeout(resolve,ms));

export async function runPlaytestFrame(game,token,mode){
  const renderer=game.sceneRenderer;
  let lastPresentation=-Infinity;
  async function advance(ms){
    for(let remaining=ms;remaining>0;remaining-=20){
      const dt=Math.min(remaining,20)/1000;
      game.step(dt);
      renderer.worldReveal.update(game.player,dt);
    }
    const now=performance.now();
    if(now-lastPresentation>=120){
      renderer.renderFrame(now,.02);
      lastPresentation=now;
    }
    await playtestWait(25);
    return observe();
  }
  async function playKeys(keys,ms){
    for(const key of keys) window.dispatchEvent(new KeyboardEvent('keydown',{key}));
    try{return await advance(ms);}
    finally{for(const key of keys) window.dispatchEvent(new KeyboardEvent('keyup',{key}));}
  }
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
    click('#result .primary');
    click('[data-load-slot="2"]');
    document.querySelector('#menu:not([hidden]) [data-difficulty="normal"]')?.click();
    await advance(80);
    const success=game.active && !game.ui.menuType;
    event('save-slot',{success,reproduction:'Startbildschirm → Spielstände → Neues Spiel in Slot 2.',
      message:errors.at(-1),state:observe()});
    if(!success){
      if(document.querySelector('#menu').hidden) click('#result .primary');
      click('[data-active-slot]');
      document.querySelector('#menu:not([hidden]) [data-difficulty="normal"]')?.click();
    }
    game.profile.audio.master=0;
    game.audio.refresh();
    await playKeys(['m'],80);
    event('map',{success:game.ui.menuType==='map',state:observe()});
    await playKeys(['Escape'],60);

    let plan=createPlaytestPlan({mode}),state=observe(),deaths=0;
    const deathsByArea={};
    event('start',{state});
    for(let turn=0;turn<9000;turn++){
      if(!state.active){
        state=await advance(850);
        if(!state.result || state.active) break;
        event('death',{state});
        deaths++;
        const place=state.area??'unbekannt';
        deathsByArea[place]=(deathsByArea[place]??0)+1;
        if(deathsByArea[place]>=6 || deaths>=15){
          event('stuck',{message:`${deathsByArea[place]} Tode hier, ${deaths} insgesamt`,reason:'Lauf nach zu vielen Toden beendet',region:state.region,state});
          break;
        }
        click('#result .primary');
        state=await advance(170);
        plan=createPlaytestPlan({mode,survey:plan.survey});
        continue;
      }
      const action=chooseAction(state,plan);
      for(const effect of plan.events.splice(0)) emit('event',{event:effect});
      const previous=state;
      if(action.click){
        const button=document.querySelector('#menuContent '+action.click);
        if(button && !button.disabled && !button.closest('[hidden]')) button.click();
        else event('action-unavailable',{message:action.name,state});
        state=await advance(action.ms);
      }else state=await playKeys(action.keys,action.ms);
      event('action',{action,state,damage:Math.max(0,previous.player.hp-state.player.hp)});
      for(const effect of playtestConsequences(previous,state,action)) emit('event',{event:effect});
      if(previous.area!==state.area) event('region',{from:previous.region,to:state.region,state});
      if(mode==='explore' && (turn%125===0 || previous.area!==state.area))
        event('survey',{survey:playtestExplorationReport(state,plan)});
      if(previous.area===state.area && !previous.shrine.active && state.shrine.active) event('shrine',{state});
      if(state.ending && state.menu==='epilogue') break;
    }
    event('end',{state,coverage:state.coverage,survey:playtestExplorationReport(state,plan)});
    emit('finish',{status:state.ending && state.menu==='epilogue'?'done':'incomplete'});
  }catch(error){
    event('error',{message:error.message,state:observe()});
    emit('finish',{status:'error'});
  }
}
