import { createElement as h, useEffect, useRef, useState } from 'react';
import { drawRouletteWheel, rouletteOrder } from './hud-art.js';
import { createRoot } from 'react-dom/client';
import { barDrinks, blackjackValue, casinoAction, casinoWager, rouletteColor } from './casino.js';

const colorNames={red:'Rot',black:'Schwarz',green:'Null'};
const card=({rank,suit})=>rank+suit;

const spinTime=3.4;
const ease=t=>1-Math.pow(1-t,3);

function RouletteWheel({result,onDone}){
  const canvas=useRef(null);
  const state=useRef({wheel:0,ball:0,from:null});
  useEffect(()=>{
    const node=canvas.current;
    if(!node) return;
    const ratio=Math.min(2,devicePixelRatio||1);
    const size=node.clientWidth||260;
    node.width=size*ratio;node.height=size*1.08*ratio;
    const ctx=node.getContext('2d');
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const slice=Math.PI*2/rouletteOrder.length;
    const s=state.current;
    let frame=0,start=performance.now();
    const target=result?rouletteOrder.indexOf(result.number):null;
    const wheelFrom=s.wheel,wheelTo=wheelFrom+Math.PI*2*(quiet?0:2.2)+.6;
    const ballFrom=s.ball,ballEnd=target===null?ballFrom:wheelTo+(target+.5)*slice-Math.PI*2*(quiet?0:5);
    const paint=now=>{
      const t=result?Math.min(1,(now-start)/1000/(quiet?.01:spinTime)):1;
      const k=ease(t);
      const wheel=result?wheelFrom+(wheelTo-wheelFrom)*k:s.wheel+(quiet?0:(now-start)/1000*.25);
      const ball=result?ballFrom+(ballEnd-ballFrom)*k:null;
      ctx.setTransform(ratio,0,0,ratio,0,0);
      ctx.clearRect(0,0,size,size*1.08);
      const radius=size*.44;
      drawRouletteWheel(ctx,size/2,size*.5,radius,{angle:wheel,ball:result?ball:null});
      ctx.fillStyle='#ffe3a1';
      ctx.beginPath();ctx.moveTo(size/2,size*.5-radius*1.12);ctx.lineTo(size/2-7,size*.5-radius*1.25);ctx.lineTo(size/2+7,size*.5-radius*1.25);ctx.fill();
      if(result && t<1){frame=requestAnimationFrame(paint);return;}
      if(result){s.wheel=wheelTo;s.ball=ballEnd;onDone?.();}
      else frame=requestAnimationFrame(paint);
    };
    frame=requestAnimationFrame(paint);
    return ()=>cancelAnimationFrame(frame);
  },[result]);
  return h('canvas',{ref:canvas,className:'roulette-wheel','aria-hidden':'true'});
}

function RouletteBoard({highlight,disabled,tableButton}){
  const cell=(n,extra='')=>tableButton('n'+n,String(n),disabled,'roulette-cell '+rouletteColor(n)+(n===highlight?' hit':'')+extra);
  return h('div',{className:'roulette-board'},
    h('div',{className:'roulette-zero'},cell(0)),
    h('div',{className:'roulette-grid'},[0,1,2].flatMap(row=>Array.from({length:12},(_,col)=>col*3+3-row)).map(n=>cell(n))),
    h('div',{className:'roulette-outside'},[['d1','1–12'],['d2','13–24'],['d3','25–36'],['low','1–18'],['even','Gerade'],
      ['red','Rot'],['black','Schwarz'],['odd','Ungerade'],['high','19–36']].map(([id,label])=>tableButton(id,label,disabled,'roulette-out '+id))));
}

function RouletteTable({world,coins,tableButton,colorNames,winText}){
  const roulette=world.roulette;
  const [shown,setShown]=useState(roulette);
  const first=useRef(roulette);
  const spinning=roulette && roulette!==shown;
  return h('section',{className:'casino-table roulette-table','aria-label':'Roulettetisch'},
    h(RouletteWheel,{result:roulette!==first.current?roulette:null,onDone:()=>setShown(roulette)}),
    h('output',{'aria-live':'polite'},spinning?'Die Kugel rollt … Einsatz auf '+roulette.bet:shown?
      shown.number+' · '+colorNames[shown.color]+' · Einsatz auf '+shown.bet+' · '+winText(shown.payout):'Tippe auf eine Zahl oder ein Feld. Zahl zahlt 36-fach.'),
    !spinning && shown?h('p',null,'Gast setzte auf '+colorNames[shown.guest]+(shown.guestWon?' und gewinnt.':'.')):null,
    h(RouletteBoard,{highlight:spinning?null:shown?.number??null,disabled:coins<casinoWager||spinning,tableButton}));
}

function CasinoTable({site,world,coins,play}){
  const round=world.blackjack;
  const roulette=world.roulette;
  const tableButton=(id,label,disabled=false,className)=>h('button',{
    type:'button',key:id,disabled,className,'data-casino-action':id,onClick:()=>play(id)
  },label);
  const winText=payout=>payout?('Auszahlung: '+payout+' Taler'):'Einsatz verloren';
  if(site.casino==='roulette') return h(RouletteTable,{world,coins,tableButton,colorNames,winText});
  if(site.casino==='bar') return h('section',{className:'casino-table bar-menu','aria-label':'Bar'},
    h('p',null,'Ein Drink füllt Ausdauer auf. Danach dreht sich die Welt ein bisschen.'),
    h('div',{className:'casino-actions'},Object.entries(barDrinks).map(([id,drink])=>
      tableButton(id,drink.name+' · '+drink.price+' Taler · +'+drink.stamina+' AP',coins<drink.price))));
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
    game.ui.menuDetail.textContent=game.profile.coins+' Taler'+(site.casino==='bar'?'':' · Einsatz '+casinoWager);
    root.render(h(CasinoTable,{
      site,world:game.world,coins:game.profile.coins,
      play:action=>{
        if(casinoAction(game.world,site,action)){
          if(site.casino==='bar') return;
          game.audio.play('reel');
          render();
        }
      }
    }));
  };
  render();
  return ()=>root.unmount();
}
