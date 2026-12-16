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

export function rouletteColor(number){
  return number===0?'green':redNumbers.has(number)?'red':'black';
}

export function casinoAction(world,site,action){
  const {game}=world,{profile}=game;
  if(!game.active || game.ui.menuType!=='casino' || world.nearbySite()!==site) return false;
  const finish=credits=>{profile.coins+=credits;game.saveProfile();};
  if(site.casino==='roulette'){
    if(!['red','black','green'].includes(action) || profile.coins<casinoWager) return false;
    profile.coins-=casinoWager;
    const number=Math.floor(Math.random()*37),color=rouletteColor(number);
    const payout=color===action?casinoWager*(color==='green'?36:2):0;
    const guest=['red','black'][Math.random()<.5?0:1];
    world.roulette={number,color,payout,guest,guestWon:guest===color};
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
