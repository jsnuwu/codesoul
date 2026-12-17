const suits=['♠','♥','♣','♦'];
const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const redNumbers=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
export const casinoWager=10;

export function casinoDeck(random=Math.random){
  const cards=suits.flatMap(suit=>ranks.map(rank=>({rank,suit})));
  for(let i=cards.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [cards[i],cards[j]]=[cards[j],cards[i]];
  }
  return cards;
}

export function blackjackValue(hand){
  let aces=0,total=0;
  for(const {rank} of hand){
    if(rank==='A'){aces++;total+=11;}
    else total+=Number(rank)||10;
  }
  while(total>21 && aces>0){total-=10;aces--;}
  return total;
}

export function blackjackResult(round){
  const player=blackjackValue(round.player), dealer=blackjackValue(round.dealer);
  if(player>21) return 0;
  if(player===21 && round.player.length===2 && !(dealer===21 && round.dealer.length===2)) return 25;
  if(dealer===21 && round.dealer.length===2 && round.player.length!==2) return 0;
  return dealer===player?10:dealer>21 || player>dealer?20:0;
}

export const barDrinks={
  espresso:{name:'Espresso',price:18,duration:90,detail:'+25 % Ausdauerregeneration',energy:1.25},
  schnaps:{name:'Schnaps',price:30,duration:75,detail:'+12 % Waffenschaden, leichtes Torkeln',damage:1.12,tipsy:.42},
  whisky:{name:'Whisky',price:36,duration:90,detail:'+35 % Haltungsschaden',posture:1.35},
  absinth:{name:'Absinth',price:42,duration:90,detail:'+2,6 Mana pro Sekunde, grüner Schimmer',mana:2.6,tipsy:.24,tint:true},
  cigar:{name:'Zigarre',price:48,duration:110,detail:'+0,65 Leben pro Sekunde',life:.65}
};
export const activeBarBuff=game=>game.barBuff?.until>game.time?barDrinks[game.barBuff.id]:null;

export function rouletteBet(action){
  if(['red','black'].includes(action)) return {label:action==='red'?'Rot':'Schwarz',pays:2,wins:n=>rouletteColor(n)===action};
  if(action==='green') return {label:'Null',pays:36,wins:n=>n===0};
  if(action==='even') return {label:'Gerade',pays:2,wins:n=>n>0 && n%2===0};
  if(action==='odd') return {label:'Ungerade',pays:2,wins:n=>n%2===1};
  if(action==='low') return {label:'1–18',pays:2,wins:n=>n>=1 && n<=18};
  if(action==='high') return {label:'19–36',pays:2,wins:n=>n>=19};
  const dozen=/^d([123])$/.exec(action);
  if(dozen){const k=Number(dozen[1]);return {label:(k*12-11)+'–'+k*12,pays:3,wins:n=>n>=k*12-11 && n<=k*12};}
  const single=/^n(\d{1,2})$/.exec(action);
  if(single && Number(single[1])<=36){const k=Number(single[1]);return {label:'Zahl '+k,pays:36,wins:n=>n===k};}
  return null;
}

export function rouletteColor(number){
  return number===0?'green':redNumbers.has(number)?'red':'black';
}

export function casinoAction(world,site,action){
  const {game}=world,{profile}=game;
  if(!game.active || game.ui.menuType!=='casino' || world.nearbySite()!==site) return false;
  const finish=credits=>{profile.coins+=credits;game.saveProfile();};
  if(site.casino==='bar'){
    const drink=barDrinks[action];
    if(!drink || profile.coins<drink.price || game.combat.usingItem) return false;
    profile.coins-=drink.price;
    game.saveProfile();
    game.ui.showMenu('');
    game.combat.usingItem={id:'focus',drink:action,recipient:'self',elapsed:0,committed:false};
    return true;
  }
  if(site.casino==='roulette'){
    const bet=rouletteBet(action);
    if(!bet || profile.coins<casinoWager) return false;
    profile.coins-=casinoWager;
    const number=Math.floor(Math.random()*37),color=rouletteColor(number);
    const payout=bet.wins(number)?casinoWager*bet.pays:0;
    const guest=['red','black'][Math.random()<.5?0:1];
    world.roulette={number,color,payout,guest,guestWon:guest===color,bet:bet.label};
    world.rouletteSpin=(world.rouletteSpin??0)+1.4+number*.17;
    finish(payout);
    return true;
  }
  if(site.casino!=='blackjack') return false;
  let round=world.blackjack;
  if(action==='deal'){
    if(profile.coins<casinoWager || round && !round.finished) return false;
    profile.coins-=casinoWager;
    const deck=casinoDeck();
    round=world.blackjack={deck,player:[deck.pop(),deck.pop()],dealer:[deck.pop(),deck.pop()],
      guest:[deck.pop(),deck.pop()],finished:false};
    if(blackjackValue(round.player)!==21 && blackjackValue(round.dealer)!==21){finish(0);return true;}
  }else if(!round || round.finished || !['hit','stand'].includes(action)) return false;
  if(action==='hit'){
    round.player.push(round.deck.pop());
    if(blackjackValue(round.player)<21) return true;
  }
  if(action==='stand' || blackjackValue(round.player)===21 && round.player.length>2)
    while(blackjackValue(round.dealer)<17) round.dealer.push(round.deck.pop());
  while(blackjackValue(round.guest)<17) round.guest.push(round.deck.pop());
  while(blackjackValue(round.dealer)<17 && blackjackValue(round.guest)<=21) round.dealer.push(round.deck.pop());
  round.finished=true;
  round.payout=blackjackResult(round);
  round.guestWon=blackjackResult({player:round.guest,dealer:round.dealer})>casinoWager;
  finish(round.payout);
  return true;
}
