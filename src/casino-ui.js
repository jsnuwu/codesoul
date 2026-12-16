import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { blackjackValue, casinoAction, casinoWager } from './casino.js';

const colorNames={red:'Rot',black:'Schwarz',green:'Null'};
const card=({rank,suit})=>rank+suit;

function CasinoTable({site,world,coins,play}){
  const round=world.blackjack;
  const roulette=world.roulette;
  const tableButton=(id,label,disabled=false)=>h('button',{
    type:'button',key:id,disabled,'data-casino-action':id,onClick:()=>play(id)
  },label);
  const winText=payout=>payout?('Auszahlung: '+payout+' Taler'):'Einsatz verloren';
  if(site.casino==='roulette'){
    return h('section',{className:'casino-table roulette-table','aria-label':'Roulettetisch'},
      h('output',{'aria-live':'polite'},roulette?
        roulette.number+' · '+colorNames[roulette.color]+' · '+winText(roulette.payout):'Setze auf eine Farbe oder die Null.'),
      roulette?h('p',null,'Gast setzte auf '+colorNames[roulette.guest]+(roulette.guestWon?' und gewinnt.':'.')):null,
      h('div',{className:'casino-actions'},Object.entries(colorNames).map(([id,name])=>
        tableButton(id,name,coins<casinoWager))));
  }
  const hand=(name,cards,hidden=false)=>h('div',{className:'casino-hand'},
    h('strong',null,name+(hidden?'':' · '+blackjackValue(cards))),
    h('div',{className:'casino-cards'},cards.map((entry,i)=>h('span',{
      key:i,className:!hidden||i===0?('♥♦'.includes(entry.suit)?'red-card':'dark-card'):'card-back'
    },hidden&&i>0?'◆':card(entry)))));
  return h('section',{className:'casino-table','aria-label':'Blackjacktisch'},
    round?h('div',{className:'casino-hands'},hand('Bank',round.dealer,!round.finished),hand('Du',round.player),
      hand('Gast',round.guest,!round.finished)):
      h('p',null,'Komm näher an 21 als die Bank.'),
    round?.finished?h('output',{'aria-live':'polite'},winText(round.payout)):null,
    h('div',{className:'casino-actions'},round&&!round.finished?
      [tableButton('hit','Karte ziehen'),tableButton('stand','Halten')]:
      tableButton('deal','Karten geben',coins<casinoWager)));
}

export function mountCasinoTable(node,game,site){
  const root=createRoot(node);
  const render=()=>{
    game.ui.menuDetail.textContent=game.profile.coins+' Taler · Einsatz '+casinoWager;
    root.render(h(CasinoTable,{
      site,world:game.world,coins:game.profile.coins,
      play:action=>{
        if(casinoAction(game.world,site,action)){
          game.audio.play('reel');
          render();
        }
      }
    }));
  };
  render();
  return ()=>root.unmount();
}
