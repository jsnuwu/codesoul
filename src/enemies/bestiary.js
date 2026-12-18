import { bossPacing } from "../config/data.js";
import { angleDelta, clamp, distance, facing } from "../core/math.js";
import { sluiceLanes } from "../config/data.js";
import { figureKit, figureLocal, figureMotion, figureTurn } from "../characters/characters.js";
import { drawReaper } from './bosses/relic-art.js';

const huntPatterns={
  reaper:{name:'Zweite Phase · Der Tod zerreißt den Boden',color:'#b48fd5',
    attacks:[{kind:'fan',name:'Sensenhieb',length:3.85,arc:1.28,damage:49,time:1.03},
      {kind:'ring',name:'Totenring',radius:4.25,inner:1.38,damage:56,time:1.24},
      {kind:'lane',name:'Seelenschnitt',length:5.1,width:.65,damage:52,time:.97}]},
  dragon:{name:'Der Frost bricht auf',color:'#b8eeff',
    attacks:[{kind:'fan',name:'Drachenfeuer',length:8.2,arc:.40,damage:44,time:1.38},
      {kind:'circles',name:'Flügelschlag',radius:2,damage:34,time:1.15}]},
  rootwarden:{name:'Die Wurzeln erwachen · Der Boden bricht überall auf',color:'#efd48d',
    attacks:[{kind:'lane',name:'Wurzelpeitsche',length:6.4,width:.7,damage:34,time:1.0},
      {kind:'circles',name:'Dornenstoß',radius:1.4,damage:36,time:1.05},
      {kind:'ring',name:'Wurzelring',radius:4.4,inner:1.7,damage:40,time:1.25},
      {kind:'fan',name:'Rankenhieb',length:4.2,arc:.8,damage:32,time:.85},
      {kind:'circles',name:'Wurzelfeld',radius:1.25,damage:38,time:1.3,field:true}]},
  reedwarden:{name:'Die Schilfwache hebt die Flut · Das Schilf wird scharf',color:'#a8e6c8',
    attacks:[{kind:'lane',name:'Schilfspeere',length:7,width:.7,damage:36,time:1.05},
      {kind:'fan',name:'Sensenwind',length:4.6,arc:.75,damage:34,time:.9},
      {kind:'circles',name:'Flutsäulen',radius:1.35,damage:38,time:1.1},
      {kind:'ring',name:'Schilfwirbel',radius:4.2,inner:1.5,damage:40,time:1.3},
      {kind:'core',name:'Sturzflut',radius:2.6,damage:44,time:1.2}]},
  sluicewarden:{name:'Die Seeschlange färbt sich rot · Sie taucht schneller',color:'#9de4d8'},
  founder:{name:'Die Glocke glüht · Achte auf den freien Innenkreis',color:'#ffc58b',
    attacks:[{kind:'lane',name:'Hammerbahn',length:6.4,width:.84,damage:33,time:1.03},
      {kind:'ring',name:'Glockenring',radius:4.15,inner:1.45,damage:38,time:1.19},
      {kind:'circles',name:'Glutsiegel',radius:1.27,damage:28,time:.98}]}
};
const bellCenter={kind:'core',name:'Glockenschlag',radius:2.38,damage:34,time:1.06};
const heldHammer={kind:'lane',name:'Verzögerter Hammerhieb',timing:'held',length:7.18,width:1.02,damage:38,time:1.38};
const foundryChannels=[
  {from:1.18,to:4.10,y:-3.24},{from:5.52,to:10.45,y:-3.24},
  {from:1.30,to:5.30,y:1.76},{from:6.80,to:10.66,y:1.76}
];
const channelWidth=.38;
const foundryWarmup=.95;
export const founderReleaseCue=.30;
const lesserKinds=new Set(['mite','newt']);
const huntReduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

const burstTime=move=>move.kind==='fan'?1.15:.48;
export function isHuntBoss(foe){return Object.hasOwn(huntPatterns,foe.kind);}
export function isLesser(foe){return lesserKinds.has(foe.kind);}

export function frostFieldAt(field,x,y){
  const [west,north,east,south]=field.bounds;
  return x>=west && x<=east && y>=north && y<=south;
}

function dragonDive(game,foe,target){
  const room=game.world.arena();
  const [west,north,east,south]=room.bounds;
  const mid=(west+east)/2;
  const inside=(x,y)=>({x:clamp(x,west+1.12,east-1.12),y:clamp(y,north+1.12,south-1.12)});
  const landing=[inside(target.x,target.y),inside(target.x,target.y+1.05),inside(target.x-.95,target.y)]
    .find(point=>!game.world.blocked(point.x,point.y))??{x:foe.x,y:foe.y};
  const bounds=landing.x<=mid?[west+.22,north+.22,mid,south-.22]:[mid,north+.22,east-.22,south-.22];
  foe.intent={kind:'frostDive',name:'Frostlandung',age:0,duration:1.66,damage:51,radius:2.66,
    x:landing.x,y:landing.y,fromX:foe.x,fromY:foe.y,angle:facing(foe,landing),bounds};
  foe.frostDivePending=false;
  game.audio.play('iceCharge');
  game.ui.notify('Reifschwinge hebt ab · Raus aus dem markierten Kreis');
}

export function updateHuntBoss(combat,foe,dt){
  if(foe.kind==='sluicewarden'){updateSluiceBoss(combat,foe,dt);return;}
  const {game}=combat;
  const {world}=game;
  const target=combat.enemyTarget(foe);
  const spec=huntPatterns[foe.kind];
  const gap=distance(target,foe);
  if(!foe.alert && gap<6.45) foe.alert=true;
  if(!foe.alert) return;
  if(foe.burst){
    foe.burst.age+=dt;
    if(foe.burst.age>burstTime(foe.burst)) foe.burst=null;
  }
  if(!foe.phaseTwo && foe.hp<=foe.maxHp*.5){
    foe.phaseTwo=true;
    if(foe.kind==='dragon') foe.frostDivePending=true;
    if(foe.kind==='reaper') foe.recovery=Math.max(foe.recovery,.8);
    game.ui.notify(spec.name);
  }
  if(foe.kind==='founder' && !foe.phaseThree && foe.hp<=foe.maxHp*.22){
    foe.phaseThree=true;
    foe.foundryAge=0;
    foe.foundryTick=0;
    foe.hotPattern=0;
    game.audio.play('foundryOpen');
    game.ui.notify('Die Gussrinnen brechen auf · Nutze die Lücken im Boden');
  }
  if(foe.intent){
    const intent=foe.intent;
    const remaining=intent.duration-intent.age;
    intent.age+=dt;
    if(foe.kind==='founder' && remaining>founderReleaseCue && intent.duration-intent.age<=founderReleaseCue)
      game.audio.play('bellRelease');
    if(intent.age<intent.duration) return;
    foe.intent=null;
    foe.hop=0;
    foe.burst={...intent,age:0};
    if(intent.kind==='frostDive'){
      foe.x=intent.x;
      foe.y=intent.y;
      foe.elevation=world.groundHeight(foe.x,foe.y);
      foe.frostField={bounds:intent.bounds};
      foe.recovery=1.38;
      foe.opening=1.54;
      for(const victim of combat.defenders()){
        if(distance(victim,intent)<=intent.radius)
          combat.enemyHit(victim,intent.damage,spec.color,facing(victim,foe),intent.name);
      }
      game.audio.play('iceBlast');
      game.ui.notify('Das Eis breitet sich aus · Reifschwinge ist kurz verwundbar');
      return;
    }
    foe.recovery=foe.phaseThree?.49:foe.phaseTwo?.59:.92;
    if(foe.followUp && intent.kind==='lane'){
      foe.followUp=false;
      foe.recovery=.18;
      foe.patternCount=(foe.patternCount??0)+(huntPatterns[foe.kind].attacks.length-((foe.patternCount??0)%huntPatterns[foe.kind].attacks.length))+(foe.kind==='reedwarden'?1:3);
    }
    if(intent.timing==='held') foe.recovery=foe.phaseThree?.79:.96;
    foe.opening=foe.recovery+.22;
    for(const victim of combat.defenders()){
      if(huntAttackHits(intent,victim))
        combat.enemyHit(victim,intent.damage,spec.color,facing(victim,foe),intent.name??(foe.name+' · '+(
          intent.kind==='fan'?'Frostatem':intent.kind==='circles'?'Bodensiegel':'Schlagbahn')));
    }
    game.audio.play(foe.kind==='dragon'?'iceBlast':foe.kind==='founder'?'bellSlam':'rootSlam');
    return;
  }
  if(foe.recovery>0){
    foe.recovery=Math.max(0,foe.recovery-dt);
    if(foe.kind==='reedwarden' && foe.recovery<foe.opening-.3){
      foe.strafe??=1;
      if(Math.random()<dt*.35) foe.strafe*=-1;
      const around=facing(foe,target)+foe.strafe*Math.PI/2+(gap<2.2?foe.strafe*.6:gap>4?-foe.strafe*.5:0);
      world.move(foe,around,dt*foe.speed*.55);
      foe.step=1;
    }
    return;
  }
  if(foe.kind==='dragon' && (foe.frostDivePending || (foe.patternCount??0)%4===2)){
    foe.patternCount=(foe.patternCount??0)+1;
    foe.hop=1;
    dragonDive(game,foe,game.player);
    return;
  }
  if(gap>(foe.kind==='reaper'?3.85:foe.kind==='reedwarden'?3.4:6.8)){
    world.move(foe,facing(foe,target),dt*foe.speed*(foe.phaseTwo?1.14:1));
    foe.step=1;
    return;
  }
  const molten=foe.kind==='founder'&&foe.phaseThree;
  const cycle=molten?foe.hotPattern:foe.patternCount??0;
  let next=molten && cycle%3===0?bellCenter:spec.attacks[cycle%spec.attacks.length];
  if(foe.kind==='reaper' && foe.phaseTwo && cycle%3===0)
    next={kind:'circles',name:'Knochenbruch',radius:1.73,damage:58,time:1.47};
  if(foe.kind==='reaper' && foe.phaseTwo && cycle%3===2)
    next={...next,name:'Geteilter Seelenschnitt',twin:true,time:1.14};
  if(foe.kind==='dragon' && foe.phaseTwo && next.kind==='fan'){
    next={...next,name:'Breiter Drachenatem',arc:.51,time:1.50};
  }
  if(foe.kind==='founder'){
    if((molten && cycle%6===5) || (foe.phaseTwo && !molten && next.kind==='lane' && cycle%2===1)) next=heldHammer;
    else if(next.kind==='lane') next={...next,name:'Schneller Hammerschwung',timing:'quick'};
  }
  if(foe.kind==='reedwarden' && foe.phaseTwo && cycle%4===3)
    next={kind:'lane',name:'Doppelte Schilfspeere',length:8,width:.8,damage:42,time:.95,twin:true};
  const angle=facing(foe,target);
  const centers=[{x:target.x,y:target.y}];
  if(next.field){
    const count=foe.phaseTwo?6:4;
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2+cycle;
      centers.push({x:target.x+Math.cos(a)*2.4,y:target.y+Math.sin(a)*2.4});
    }
  }
  if(foe.phaseTwo && next.kind==='circles'){
    const bump=1.69*(cycle%4===1?1:-1);
    centers.push({x:target.x-Math.sin(angle)*bump,y:target.y+Math.cos(angle)*bump});
    if(foe.phaseThree) centers.push({x:target.x+Math.sin(angle)*bump,y:target.y-Math.cos(angle)*bump});
  }
  const duration=next.timing==='held'?next.time:next.time*(molten?.84:foe.phaseTwo?.77:1);
  foe.intent={...next,x:foe.x,y:foe.y,angle,centers,age:0,duration,
    damage:Math.round(next.damage*(bossPacing[foe.bossId]?.damage??1))};
  if(molten) foe.hotPattern++;
  else foe.patternCount=cycle+1;
  if((foe.kind==='reedwarden'||foe.kind==='rootwarden') && foe.phaseTwo && next.kind==='lane') foe.followUp=true;
  game.audio.play(foe.kind==='dragon'?'iceCharge':foe.kind==='rootwarden'||foe.kind==='reedwarden'?'rootCharge':
    next.timing==='held'?'hammerHeld':next.timing==='quick'?'hammerQuick':
      next.kind==='core'?'bellAway':next.kind==='ring'?'bellIn':'bellCharge');
}

export function huntAttackHits(intent,point,margin=0){
  const c=Math.cos(intent.angle),s=Math.sin(intent.angle);
  const dx=point.x-intent.x,dy=point.y-intent.y;
  const along=dx*c+dy*s,across=dy*c-dx*s;
  const range=Math.hypot(dx,dy);
  if(intent.kind==='circles') return intent.centers.some(center=>distance(point,center)<=intent.radius+margin);
  if(intent.kind==='core') return range<=intent.radius+margin;
  if(intent.kind==='ring') return range>=intent.inner-margin && range<=intent.radius+margin;
  if(intent.kind==='fan') return range<=intent.length+margin && Math.abs(angleDelta(intent.angle,Math.atan2(dy,dx)))<=intent.arc;
  if(along < -margin || along>intent.length+margin) return false;
  return (intent.twin?Math.abs(Math.abs(across)-1.1):Math.abs(across))<=intent.width+margin;
}

function serpentSpot(game,foe,target){
  const room=game.world.arena();
  const [west,north,east,south]=room?.bounds??[foe.x-4,foe.y-4,foe.x+4,foe.y+4];
  for(let i=0;i<16;i++){
    const a=Math.random()*Math.PI*2,d=2.4+Math.random()*2;
    const spot={x:clamp(target.x+Math.cos(a)*d,west+1,east-1),y:clamp(target.y+Math.sin(a)*d,north+1,south-1)};
    if(!game.world.blocked(spot.x,spot.y) && game.world.floodwater(spot.x,spot.y)) return spot;
  }
  return {x:foe.x,y:foe.y};
}

function updateSluiceBoss(combat,foe,dt){
  const {game}=combat;
  const target=game.player;
  const gap=distance(target,foe);
  if(gap<8.5) foe.alert=true;
  if(!foe.alert) return;
  foe.rise??=1;
  if(foe.burst){
    foe.burst.age+=dt;
    if(foe.burst.age>(foe.burst.kind==='wave'?.9:.55)) foe.burst=null;
  }
  if(!foe.phaseTwo && foe.hp<=foe.maxHp*.5){
    foe.phaseTwo=true;
    game.ui.notify(huntPatterns.sluicewarden.name);
  }
  if(foe.dive){
    const dive=foe.dive;
    dive.age+=dt;
    const t=dive.age/dive.duration;
    foe.rise=t<.35?1-t/.35:t>.65?(t-.65)/.35:0;
    if(t>=.5 && !dive.moved){foe.x=dive.x;foe.y=dive.y;dive.moved=true;}
    if(t>=1){
      foe.dive=null;
      foe.rise=1;
      if(dive.wave) startSerpentMove(game,foe,target,'wave');
    }
    return;
  }
  if(foe.intent){
    const move=foe.intent;
    move.age+=dt;
    if(move.age<move.duration) return;
    const c=Math.cos(move.angle),s=Math.sin(move.angle);
    for(const victim of combat.defenders()){
      const dx=victim.x-move.x,dy=victim.y-move.y;
      const along=dx*c+dy*s,across=dy*c-dx*s;
      const hit=move.kind==='core'?Math.hypot(dx,dy)<=move.radius:
        along>=-.3 && along<=move.length && Math.abs(across)<=move.width;
      if(hit) combat.enemyHit(victim,move.damage,'#9bdfdc',facing(victim,foe),move.name);
    }
    foe.intent=null;
    foe.burst={...move,age:0};
    foe.recovery=move.kind==='wave'?.7:foe.phaseTwo?.45:.7;
    foe.opening=foe.recovery+.4;
    foe.moves=(foe.moves??0)+1;
    game.audio.play(move.kind==='wave'||move.kind==='jet'?'sluiceFlood':'sluiceSweep');
    if(move.chain){startSerpentMove(game,foe,target,move.chain);foe.recovery=0;}
    return;
  }
  if(foe.recovery>0){foe.recovery=Math.max(0,foe.recovery-dt);return;}
  const index=foe.patternCount??0;
  foe.patternCount=index+1;
  if(index%3===2 || gap>6.5){
    const spot=serpentSpot(game,foe,target);
    const wave=index%6===5 || foe.phaseTwo && index%3===2 && index%2===1;
    foe.dive={age:0,duration:foe.phaseTwo?1.0:1.5,x:spot.x,y:spot.y,wave};
    game.audio.play('sluiceRattle',.6);
    return;
  }
  const order=foe.phaseTwo?['bite','jet','coil','bite','jet']:['bite','jet','bite','coil'];
  startSerpentMove(game,foe,target,order[index%order.length]);
}

function startSerpentMove(game,foe,target,kind){
  const angle=facing(foe,target);
  const quick=foe.phaseTwo?.82:1;
  const base={x:foe.x,y:foe.y,angle,age:0};
  if(kind==='bite')
    foe.intent={...base,kind:'lane',move:'bite',name:'Biss der Seeschlange',length:4.4,width:.85,damage:46,duration:1.0*quick};
  else if(kind==='jet')
    foe.intent={...base,kind:'lane',move:'jet',name:'Wasserstrahl',length:10,width:.6,damage:52,duration:1.25*quick,
      chain:foe.phaseTwo && (foe.patternCount??0)%2===0?'wave':null};
  else if(kind==='coil')
    foe.intent={...base,x:target.x,y:target.y,kind:'core',move:'coil',name:'Umschlingen',radius:1.75,damage:58,duration:1.35*quick};
  else{
    const back=4;
    foe.intent={...base,x:foe.x-Math.cos(angle)*back,y:foe.y-Math.sin(angle)*back,kind:'lane',move:'wave',
      name:'Flutwelle',length:16,width:2.4,damage:48,duration:1.5*quick};
    game.ui.notify('Flutwelle · Roll durch die Welle');
  }
  game.audio.play(kind==='wave'?'sluiceFlood':'sluiceSweep',.55);
}

function drawSluiceSurge(game,move,active){
  const {sceneRenderer:r,world}=game,{ctx,scale}=r;
  const {from,to,half}=sluiceLanes;
  const stage=active?clamp(move.age/move.duration,0,1):1-clamp(move.age/.48,0,1);
  const at=(x,y,lift=.042)=>r.project(x,y,world.groundHeight(x,y)+lift);
  const alpha=ctx.globalAlpha;
  const t=huntReduced?.matches?.62:move.age;
  ctx.save();
  for(const x of move.lanes){
    const rim=Array.from({length:15},(_,i)=>from+(to-from)*i/14);
    ctx.globalAlpha=alpha*(active?.20+.30*stage:.82*stage);
    r.polygon([...rim.map(y=>at(x-half,y)),...[...rim].reverse().map(y=>at(x+half,y))],active?'#467f8a':'#5cc8cc');
    for(const side of [-1,1]){
      ctx.globalAlpha=alpha*(active?.62+.30*stage:.9*stage);
      ctx.beginPath();
      rim.forEach((y,i)=>i?ctx.lineTo(...at(x+side*half,y)):ctx.moveTo(...at(x+side*half,y)));
      r.threatStroke(active?'#caedcf':'#beffee',Math.max(1,scale*.039));
    }
    ctx.lineWidth=Math.max(.65,scale*.029);
    ctx.strokeStyle=active?'#b8e3cc':'#e9fff0';
    for(let i=0;i<30;i++){
      const flow=((i*.37+t*(active?2.8:12))%(to-from))+from;
      const u=x+Math.sin(i*15.3)*half*.65;
      ctx.globalAlpha=alpha*(active?.42+.28*stage:stage*.87);
      ctx.beginPath();
      ctx.moveTo(...at(u-.11,flow));
      ctx.lineTo(...at(u,Math.min(to,flow+.17),active?.05:.10));
      ctx.lineTo(...at(u+.12,flow));
      ctx.stroke();
    }
  }
  ctx.globalAlpha=alpha;
  r.ring(move,move.length,active?'#9bd8c034':'#a0e9d340',active);
  ctx.restore();
}

function foundryChannel(point){
  return foundryChannels.find(({from,to,y})=>
    point.x>=from && point.x<=to && Math.abs(point.y-y)<=channelWidth);
}

export function foundryFooting(point){
  const channel=foundryChannel(point);
  if(!channel) return [];
  return [-1,1].map(side=>({x:point.x,y:channel.y+side*(channelWidth+.45)}))
    .filter(at=>!foundryChannel(at));
}

export function updateFoundryFloor(combat,foe,dt){
  if(foe.foundryAge===undefined) return;
  foe.foundryAge+=dt;
  if(foe.foundryAge<foundryWarmup) return;
  foe.foundryTick-=dt;
  if(foe.foundryTick>0) return;
  foe.foundryTick=.72;
  for(const victim of combat.defenders()){
    if(foundryChannel(victim)) combat.enemyHit(victim,14,'#ffc586',facing(victim,foe),'Glühende Gussrinne');
  }
}

export function drawFoundryFloor(game,foe){
  if(foe.foundryAge===undefined) return;
  const r=game.sceneRenderer,{ctx,scale}=r;
  const open=foe.foundryAge>=foundryWarmup;
  const heat=Math.min(1,foe.foundryAge/foundryWarmup);
  const at=(x,y)=>r.project(x,y,game.world.groundHeight(x,y)+.041);
  const rim=(from,to,y)=>{
    const steps=Math.ceil((to-from)*2);
    return Array.from({length:steps+1},(_,i)=>at(from+(to-from)*i/steps,y));
  };
  ctx.save();
  for(const {from,to,y} of foundryChannels){
    ctx.globalAlpha=open?.88:.26+heat*.39;
    r.polygon([...rim(from,to,y-channelWidth),...rim(to,from,y+channelWidth)],open?'#8f3629':'#482b2c');
    ctx.strokeStyle=open?'#ffc278':'#da835d';
    ctx.lineWidth=Math.max(1,scale*.039);
    ctx.stroke();
    if(open){
      const glow=rim(from+.08,to-.08,y);
      ctx.globalAlpha=.68;
      ctx.strokeStyle='#ff924d';
      ctx.lineWidth=Math.max(2,scale*.071);
      ctx.beginPath();
      ctx.moveTo(...glow[0]);
      for(const point of glow.slice(1)) ctx.lineTo(...point);
      ctx.stroke();
    }
    for(let i=0;i<8;i++){
      const progress=huntReduced?.matches?(i+.2)/8:(i*.137+game.time*.40)%1;
      const x=from+progress*(to-from),side=y+Math.sin(i*12.7)*channelWidth*.63;
      const z=game.world.groundHeight(x,side)+.07+(open?.33*Math.sin(progress*Math.PI):0);
      ctx.globalAlpha=(open?.88:.47)*Math.sin(progress*Math.PI);
      r.glyph(x,side,z,i,open?'#ffe4a0':'#ffaf70',Math.max(7,scale*.22));
    }
  }
  ctx.restore();
}

export function drawDragonIce(game,field,preview=false){
  const {sceneRenderer:r,world}=game,{ctx,scale}=r;
  const [west,north,east,south]=field.bounds;
  const at=(x,y)=>r.project(x,y,world.groundHeight(x,y)+.048);
  const corners=[at(west,north),at(east,north),at(east,south),at(west,south)];
  ctx.save();
  ctx.globalAlpha*=r.worldReveal.visibility((west+east)*.5,(north+south)*.5);
  r.polygon(corners,preview?'#b9dbe434':'#72c2dd61');
  ctx.strokeStyle=preview?'#c6f4f1b3':'#abedebca';
  ctx.lineWidth=Math.max(.85,scale*.029);
  ctx.stroke();
  if(!preview){
    for(let i=0;i<19;i++){
      const u=(i*.417)%1,v=(i*.261+.10)%1;
      const x=west+.16+(east-west-.36)*u,y=north+.21+(south-north-.49)*v;
      ctx.strokeStyle=i%3?'#b3e4ed90':'#e6fcff9f';
      ctx.lineWidth=Math.max(.55,scale*.017);
      ctx.beginPath();
      ctx.moveTo(...at(x,y));
      ctx.lineTo(...at(x+.12,y-.04));
      ctx.lineTo(...at(Math.min(east,x+.29),y+.11));
      ctx.lineTo(...at(Math.min(east,x+.45),y+.08));
      ctx.stroke();
      r.glyph(x,y,.10+world.groundHeight(x,y),i,'#bde6ed',Math.max(7,scale*.18));
    }
  }
  ctx.restore();
}

export function drawHuntTell(game,foe){
  const move=foe.intent??foe.burst;
  if(!move) return;
  if(move.kind==='frostDive'){
    const {sceneRenderer:r}=game,{ctx,scale}=r;
    const active=Boolean(foe.intent);
    if(active) drawDragonIce(game,move,true);
    ctx.save();
    const stage=active?clamp(move.age/move.duration,0,1):1-clamp(move.age/.48,0,1);
    ctx.globalAlpha*=active?.76+stage*.24:stage*.8;
    r.ring(move,move.radius,active?'#eabb9d47':'#b1e6f18c',active);
    r.ring(move,move.radius*(active?Math.max(.06,stage):1-stage*.25),'#e2feff25');
    if(active){
      const [x,y]=r.project(move.x,move.y,game.world.groundHeight(move.x,move.y)+.08);
      ctx.font='650 '+Math.max(10,Math.min(15,scale*.29))+'px system-ui';
      ctx.textAlign='center';
      ctx.fillStyle='#ffedda';
      ctx.strokeStyle='#222024';
      ctx.lineWidth=3.5;
      ctx.strokeText('Frostlandung',x,y);
      ctx.fillText('Frostlandung',x,y);
    }
    ctx.restore();
    return;
  }
  const {encounters}=game.sceneRenderer;
  if(foe.kind==='dragon' && move.kind==='fan' && foe.intent && move.age>move.duration*.62)
    encounters.fireBreath(move,{turn:move.angle,height:1.45,power:(move.age/move.duration-.62)*.9,reach:move.length*.35,spread:.2});
  if(foe.intent?.move==='wave') encounters.floodWave(move,{angle:move.angle,length:move.length,width:move.width*2,progress:clamp(move.age/move.duration,0,1)*.5});
  if(!foe.intent){
    const progress=clamp(move.age/burstTime(move),0,1);
    if(foe.kind==='dragon' && move.kind==='fan') encounters.fireBreath(move,{turn:move.angle,height:1.45,power:1-progress*progress,reach:move.length,spread:.5});
    if(foe.kind==='dragon' && move.kind==='circles') encounters.wingGust(move,{strength:1-progress,radius:3.8});
    if(foe.kind==='rootwarden' && move.kind==='lane') encounters.rootBurst(move,{angle:move.angle,length:move.length,progress});
    if(foe.kind==='rootwarden' && move.kind==='circles') for(const center of move.centers) encounters.rootBurst(center,{angle:move.angle,length:1.2,progress});
    if(foe.kind==='rootwarden' && move.kind==='ring') for(let i=0;i<8;i++){const a=i/8*Math.PI*2;encounters.rootBurst(move,{angle:a,length:move.radius,progress});}
    if(foe.kind==='reedwarden' && move.kind==='lane') for(const side of move.twin?[-1.1,1.1]:[0])
      encounters.reedSpikes({x:move.x-Math.sin(move.angle)*side,y:move.y+Math.cos(move.angle)*side},{angle:move.angle,progress,count:9,spacing:move.length/9});
    if(foe.kind==='reedwarden' && (move.kind==='core'||move.kind==='circles')) for(const center of move.kind==='core'?[move]:move.centers)
      encounters.floodWave(center,{angle:move.angle,length:move.radius*2,width:move.radius*2,progress:.5+progress*.5});
    if(foe.kind==='reedwarden' && move.kind==='ring') for(let i=0;i<6;i++){const a=i/6*Math.PI*2;
      encounters.reedSpikes({x:move.x+Math.cos(a)*move.inner,y:move.y+Math.sin(a)*move.inner},{angle:a,progress,count:4,spacing:(move.radius-move.inner)/4});}
    if(foe.kind==='founder' && ['ring','core'].includes(move.kind)) encounters.bellShockwave(move,{progress,radius:move.radius});
    if(foe.kind==='founder' && move.kind==='circles') for(const center of move.centers) encounters.moltenPool(center,{radius:move.radius,progress:1-progress});
    if(foe.kind==='reaper' && move.kind==='circles') for(const center of move.centers) encounters.fallingPillar(center,{progress,height:3});
    if(move.move==='jet') encounters.sluiceJet(move,{angle:move.angle,length:move.length,power:1-progress});
    if(move.move==='wave') encounters.floodWave(move,{angle:move.angle,length:move.length,width:move.width*2,progress:.5+progress*.5});
  }
  if(move.kind==='sluice'){
    drawSluiceSurge(game,move,Boolean(foe.intent));
    return;
  }
  const r=game.sceneRenderer,{ctx,scale}=r;
  const opacity=ctx.globalAlpha;
  const active=!!foe.intent;
  const stage=active?clamp(move.age/move.duration,0,1):1-clamp(move.age/burstTime(move),0,1);
  const releasing=active && foe.kind==='founder' && move.duration-move.age<=founderReleaseCue;
  const color=releasing?'#ffd293':huntPatterns[foe.kind].color;
  const at=(x,y,z=0)=>r.project(x,y,game.world.groundHeight(x,y)+.035+z);
  const offset=(u,v)=>at(move.x+Math.cos(move.angle)*u-Math.sin(move.angle)*v,
    move.y+Math.sin(move.angle)*u+Math.cos(move.angle)*v);
  const surface=(points)=>{
    ctx.globalAlpha=opacity*(active?(releasing?.39:.18+.12*stage):.59*stage);
    r.polygon(points,color);
    ctx.strokeStyle=color;
    ctx.lineWidth=Math.max(.85,scale*.025);
    ctx.globalAlpha=opacity*(active?.74+.26*stage:stage*.8);
    if(active) r.threatStroke(releasing?'#fff5d5':'#ffb780',ctx.lineWidth*(releasing?1.45:1));
    else ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin='round';
  if(move.kind==='circles' || move.kind==='core'){
    for(const center of move.kind==='core'?[move]:move.centers){
      const shape=Array.from({length:28},(_,i)=>{
        const a=i/28*Math.PI*2;
        return at(center.x+Math.cos(a)*move.radius,center.y+Math.sin(a)*move.radius);
      });
      surface(shape);
      ctx.globalAlpha=opacity*(active?.47+.35*stage:stage*.70);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        const x=center.x+Math.cos(a)*move.radius*.83,y=center.y+Math.sin(a)*move.radius*.83;
        const lift=active||huntReduced?.matches?.055:(1-stage)*1.12;
        r.glyph(x,y,game.world.groundHeight(x,y)+lift,i,color,Math.max(7,scale*.21));
      }
    }
  }else if(move.kind==='ring'){
    ctx.beginPath();
    for(const radius of [move.radius,move.inner]){
      for(let i=0;i<36;i++){
        const angle=i/36*Math.PI*2;
        const point=at(move.x+Math.cos(angle)*radius,move.y+Math.sin(angle)*radius);
        if(i) ctx.lineTo(...point);
        else ctx.moveTo(...point);
      }
      ctx.closePath();
    }
    ctx.fillStyle=color;
    ctx.globalAlpha=opacity*(active?(releasing?.39:.18+.12*stage):.59*stage);
    ctx.fill('evenodd');
    ctx.strokeStyle=color;
    ctx.lineWidth=Math.max(.9,scale*.029);
    ctx.globalAlpha=opacity*(active?.75+stage*.25:.44+stage*.4);
    if(active) r.threatStroke(releasing?'#fff5d5':'#ffb780',ctx.lineWidth*(releasing?1.45:1));
    else ctx.stroke();
  }else if(move.kind==='fan'){
    const rim=Array.from({length:16},(_,i)=>{
      const a=move.angle+move.arc*(i/15*2-1);
      return at(move.x+Math.cos(a)*move.length,move.y+Math.sin(a)*move.length);
    });
    surface([at(move.x,move.y),...rim]);
  }else{
    surface([offset(0,-move.width),offset(move.length,-move.width),offset(move.length,move.width),offset(0,move.width)]);
  }
  if(!active && move.length && !huntReduced?.matches){
    for(let i=0;i<21;i++){
      const along=move.length*(.12+((i*.141+(1-stage)*.28)%1)*.86);
      const side=Math.sin(i*12.7)*(move.width??along*move.arc*.85);
      const x=move.x+Math.cos(move.angle)*along-Math.sin(move.angle)*side;
      const y=move.y+Math.sin(move.angle)*along+Math.cos(move.angle)*side;
      ctx.globalAlpha=opacity*stage*(.38+i%3*.20);
      r.glyph(x,y,game.world.groundHeight(x,y)+.08+(1-stage)*i%5*.26,i,color,Math.max(7,scale*.22));
    }
  }
  if(active && foe.kind==='founder' && (move.kind==='core' || move.kind==='ring' || move.timing)){
    const [x,y]=at(move.x,move.y,2.50);
    ctx.globalAlpha=opacity;
    ctx.font='600 '+Math.max(11,Math.min(16,scale*.30))+'px system-ui';
    ctx.textAlign='center';
    ctx.lineWidth=3.5;
    ctx.strokeStyle='#1d151a';
    ctx.fillStyle='#ffe2a8';
    const label=move.timing==='held'?(releasing?'Jetzt zur Seite':'Der Hammer hält oben'):
      move.timing==='quick'?'Raus aus der Schlagbahn':move.kind==='core'?'Raus aus dem Lichtkreis':'In den freien Innenkreis';
    ctx.strokeText(label,x,y);
    ctx.fillText(label,x,y);
  }
  ctx.restore();
}

export function drawHuntBoss(game,foe){
  if(foe.kind==='reaper'){
    if(foe.phaseTwo) game.sceneRenderer.encounters.reaperAscended(foe,{turn:foe.intent?.angle??facing(foe,game.player),
      rage:foe.intent?Math.min(1,foe.intent.age/foe.intent.duration+.55):.55});
    else drawReaper(game,foe);
    return;
  }
  const r=game.sceneRenderer;
  if(foe.kind==='sluicewarden'){
    const move=foe.intent;
    const pose=move?(move.move==='bite' && move.age>move.duration*.8?'strike':'windup'):foe.burst?'strike':'idle';
    const turn=move?.move==='coil'?facing(foe,move):move?.angle??facing(foe,game.player);
    r.foeArt.seaSerpent(foe,{turn,pose,phase2:foe.phaseTwo,rise:foe.rise??1,size:1.7});
    if(move?.move==='coil'){
      const t=clamp(move.age/move.duration,0,1);
      for(let i=0;i<5;i++){
        const a=i/5*Math.PI*2+t*1.4;
        const d=move.radius*(1.3-t*.35);
        r.foeArt.seaSerpent({x:move.x+Math.cos(a)*d,y:move.y+Math.sin(a)*d,elevation:foe.elevation},
          {turn:a+Math.PI/2,phase2:foe.phaseTwo,rise:Math.min(1,t*2.2)*.32,size:.9});
      }
    }
    return;
  }
  if(foe.kind==='reedwarden'){
    const pose=foe.intent?'windup':foe.burst?'strike':'idle';
    if(foe.phaseTwo) r.encounters.phaseAura(foe,{kind:'water',height:2.4,radius:1.5});
    r.foeArt.reedWarden(foe,{turn:foe.intent?.angle??facing(foe,game.player),pose,phase2:Boolean(foe.phaseTwo),size:1.55,
      walk:foe.step>.25 && !foe.intent?game.time*7:null});
    return;
  }
  if(foe.kind==='rootwarden' && foe.phaseTwo) r.encounters.phaseAura(foe,{kind:'overgrown',height:2.2,radius:1.5});
  if(foe.kind==='founder'){
    const pose=foe.intent?'windup':foe.burst?'strike':'idle';
    r.foeArt.bellFounder(foe,{turn:foe.intent?.angle??facing(foe,game.player),pose,phase2:Boolean(foe.phaseTwo||foe.phaseThree),size:1.45});
    return;
  }
  const {ctx}=r,alpha=ctx.globalAlpha;
  const dragon=foe.kind==='dragon';
  const founder=foe.kind==='founder';
  const intent=foe.intent;
  const action=intent?clamp(intent.age/intent.duration,0,1):0;
  const motion=figureMotion(foe,game.time);
  const aim=figureTurn(motion,intent?.angle??facing(foe,game.player),dragon?4.5:5.5,Boolean(intent));
  const c=Math.cos(aim),s=Math.sin(aim);
  const squash=figureLocal(motion,aim).squash*.05;
  const still=huntReduced?.matches;
  const idle=still?0:Math.sin(game.time*(dragon?3.4:2.6))*.065;
  const diving=dragon && intent?.kind==='frostDive';
  const flight=diving?clamp((action-.14)/.86,0,1):0;
  const glide=flight*flight*(3-2*flight);
  const originX=diving?foe.x+(intent.x-foe.x)*glide:foe.x;
  const originY=diving?foe.y+(intent.y-foe.y)*glide:foe.y;
  const leap=diving?(still?.9:4.6*Math.sin(Math.PI*action)**.6):
    dragon && intent?.kind==='circles' && !still?Math.sin(action*Math.PI)*.74:0;
  if(diving){
    r.encounters.dragonFlight({x:originX,y:originY,elevation:foe.elevation},{turn:aim,height:leap,
      gust:action<.22?{strength:1-action/.22,radius:3.3}:null});
    return;
  }
  if(dragon) game.typography.markActor({x:originX,y:originY,elevation:foe.elevation+leap},2.16,2.35);
  const bodyScale=dragon?1.40:founder?1.45:foe.kind==='sluicewarden'?1.52:1.22;
  const at=(u,v,z)=>r.project(originX+(c*u-s*v)*bodyScale,originY+(s*u+c*v)*bodyScale,
    foe.elevation+z*bodyScale+leap);
  const far=c>s?-1:1;
  const flash=foe.flash>0;
  const crest=dragon?'#b9dbe5':'#b0a579';
  const kit=figureKit(r,(u,v,z)=>[originX+(c*u-s*v*(1+squash*.5))*bodyScale,originY+(s*u+c*v*(1+squash*.5))*bodyScale,
    foe.elevation+z*(1-squash)*bodyScale+leap],
    {flash:flash?1:0,outline:'#090c10',ink:44});
  const burst=foe.burst?.age<.34?1-foe.burst.age/.34:0;
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  if(foe.kind==='sluicewarden'){
    const brace=foe.stagger>0?.24*Math.sin(foe.stagger*Math.PI*4):0;
    const lifting=intent?.kind==='sluice'?Math.sin(action*Math.PI*.72)*1.12:action*.45;
    const arm=foe.burst?.age<.29?-.65*(1-foe.burst.age/.29):lifting;
    const plate=['#d8f2e6','#9cc9bb','#6a978b','#3d5c58'];
    const cloth=['#6f8f8c','#4f6d6c','#3c575a','#263a3d'];
    const iron=['#c6cbc0','#9da9a0','#6b7b78','#435052'];
    const lean=-arm*.08+brace;
    for(const side of [-1,1]){
      kit.limb([-.05,side*.22,.58],[.0,side*.3,.27],.13,.11,cloth,{seg:9});
      kit.limb([.0,side*.3,.27],[.12,side*.34,.07],.11,.1,plate,{seg:9});
      kit.blob([.18,side*.35,.06],.17,.12,.07,iron,{seg:9});
    }
    kit.lathe([lean,0,.42],[lean,0,1.12],[[0,.3],[.3,.34],[.7,.38],[1,.25]],cloth,{seg:14,ratio:1.15});
    kit.lathe([lean,0,.55],[lean,0,1.08],[[0,.33],[.5,.4],[1,.31]],plate,{seg:14,ratio:1.15,arc:[-Math.PI/2-1.15,-Math.PI/2+1.15]});
    for(let i=0;i<4;i++) kit.line([[.4+lean,(i-1.5)*.1,.98],[.32+lean,(i-1.5)*.085,.64]],'#e6e5c6',.016,{halo:false});
    const head=[.12+lean*1.4,0,1.33];
    kit.blob(head,.2,.19,.2,plate,{seg:12});
    kit.lathe([head[0]+.03,0,head[2]-.04],[head[0]+.03,0,head[2]+.02],[[0,.205],[1,.205]],
      [foe.phaseTwo?'#ffffff':'#e9fff5',foe.phaseTwo?'#d9fff0':'#81d1cb','#3f7d79','#1f3c3b'],{seg:12,arc:[-Math.PI/2-.8,-Math.PI/2+.8]});
    for(const side of [-1,1]){
      const shoulder=[lean,side*.4,1.02];
      const hand=[.6+arm*.05,side*.5,.84+arm*.72];
      const elbow=[(shoulder[0]+hand[0])/2-.05,side*.58,(shoulder[2]+hand[2])/2-.08];
      kit.blob(shoulder,.17,.16,.14,plate,{seg:10});
      kit.limb(shoulder,elbow,.13,.11,cloth,{seg:9});
      kit.limb(elbow,hand,.11,.1,plate,{seg:9});
    }
    const slab=(u,v,z)=>[u,v,z+arm*.72];
    kit.shade([slab(.62,-.62,.62),slab(.72,.62,.62),slab(.74,.62,1.08),slab(.64,-.62,1.08)],iron);
    kit.shade([slab(.72,-.62,.62),slab(.82,.62,.62),slab(.84,.62,1.08),slab(.74,-.62,1.08)],iron);
    kit.shade([slab(.64,-.62,1.08),slab(.74,.62,1.08),slab(.84,.62,1.08),slab(.74,-.62,1.08)],iron);
    for(const z of [.72,.9,1.02]) kit.line([slab(.84,-.6,z),slab(.86,.6,z)],'#5d6a66',.016,{halo:false});
  }else if(founder){
    const side=far===1?-1:1;
    const lifted=intent?.timing==='held'?Math.min(1,action/.29)*1.12:
      intent?.timing==='quick'?Math.sin(action*Math.PI*.69)*.75:
      intent?.kind==='core'?Math.min(1,action/.58)*1.3:action*.83;
    const hammer=foe.burst?.age<.34?-.72*(1-foe.burst.age/.34):lifted;
    const bronze=['#f6cf98','#c98d5e','#8f5b3e','#55342a'];
    const apron=['#9b8476','#6d5650','#4f3d3b','#2f2425'];
    const molten=foe.phaseThree?['#fffbe0','#fff5b0','#ffcf70','#c97a3a']:['#ffe2a8','#f0b16c','#c7783f','#7a3f26'];
    const lean=-hammer*.1;
    for(const sign of [-1,1]){
      kit.limb([-.05,sign*.2,.55],[0,sign*.28,.25],.12,.1,apron,{seg:9});
      kit.limb([0,sign*.28,.25],[.12,sign*.32,.06],.1,.09,apron,{seg:9});
      kit.blob([.17,sign*.33,.06],.15,.11,.07,bronze,{seg:9});
    }
    kit.lathe([lean,0,.42],[lean*1.2,0,1.2],[[0,.42],[.25,.38],[.6,.3],[.85,.27],[1,.18]],bronze,{seg:16,ratio:1.08});
    kit.lathe([lean,0,.42],[lean,0,.5],[[0,.44],[1,.43]],molten,{seg:16,ratio:1.08});
    kit.lathe([lean,0,.5],[lean*1.1,0,.98],[[0,.39],[.6,.32],[1,.28]],apron,{seg:14,ratio:1.08,arc:[-Math.PI/2-1,-Math.PI/2+1]});
    const head=[.1+lean*1.4,0,1.36];
    kit.blob(head,.19,.18,.18,bronze,{seg:12});
    kit.lathe([head[0]+.02,0,head[2]-.06],[head[0]+.02,0,head[2]+.04],[[0,.19],[1,.19]],molten,{seg:12,arc:[-Math.PI/2-.75,-Math.PI/2+.75]});
    kit.blob([lean,-side*.36,1.04],.15,.14,.13,bronze,{seg:10});
    kit.limb([lean,-side*.36,1.0],[.2,-side*.42,.72],.11,.1,bronze,{seg:9});
    kit.limb([.2,-side*.42,.72],[.32,-side*.36,.58],.1,.09,apron,{seg:8});
    const shoulder=[lean,side*.36,1.04];
    const grip=[.42-hammer*.12,side*.5,.72+hammer*.62];
    const elbow=[(shoulder[0]+grip[0])/2-.05,side*.52,(shoulder[2]+grip[2])/2-.04];
    kit.blob(shoulder,.16,.15,.14,bronze,{seg:10});
    kit.limb(shoulder,elbow,.12,.11,bronze,{seg:9});
    kit.limb(elbow,grip,.11,.1,apron,{seg:9});
    const headAt=[.95-hammer*.25,side*.55,.82+hammer*.95];
    kit.limb([grip[0]-.1,grip[1],grip[2]-.06],headAt,.035,.035,['#a58468','#7a5d49','#584232','#3a2b22'],{seg:7});
    kit.limb([headAt[0]-.08,headAt[1]-.17,headAt[2]],[headAt[0]+.06,headAt[1]+.17,headAt[2]],.13,.13,
      foe.phaseThree?molten:['#d6b89c','#ab856f','#7a5a4c','#4c3631'],{seg:10});
    kit.line([[headAt[0]+.13,headAt[1]-.13,headAt[2]+.05],[headAt[0]+.13,headAt[1]+.13,headAt[2]+.05]],'#ffe3a8',.02,{halo:false});
    kit.draw();
    for(let i=0;i<5;i++){
      const z=foe.elevation+.44+i*.153;
      ctx.globalAlpha=alpha*(.54+.29*Math.sin(game.time*4+i));
      r.glyph(foe.x+.17*c,foe.y+.17*s,z,i,'#f8bc84',Math.max(7,r.scale*.18));
    }
    ctx.globalAlpha=alpha;
  }else if(dragon){
    const ice=['#eaf7fb','#a9c8d4','#6d8ea0','#344d62'];
    const belly=['#f5fbfd','#cfe3ea','#97b6c2','#5e7c8b'];
    const membrane=['#c9e6ef','#8fb0c0','#5f8095','#3a5367'];
    const fan=intent?.kind==='fan'?action:0;
    const wing=(side)=>{
      const flutter=still?0:Math.sin(game.time*4.3+action*5)*(.17+.17*action);
      const spread=1+fan*.15;
      const joint=[-.12,side*.33,.97],corner=[-.41,side*1.11*spread,1.67+flutter+fan*.2],
        tip=[-1.1,side*1.98*spread,1.02+flutter],lower=[-1.24,side*1.1,.71+flutter*.34];
      const jointTip=[-.92,side*1.5*spread,.9+flutter*.69];
      const torn=[-1.24,side*1.43,.68+flutter*.45];
      const elbow=[-.81,side*.65,.72];
      kit.shade([joint,corner,lower,elbow],membrane);
      kit.shade([corner,tip,jointTip,torn,lower],membrane);
      kit.limb(joint,corner,.06,.045,ice,{seg:7});
      kit.limb(corner,tip,.045,.02,ice,{seg:7});
      kit.line([corner,lower],ice[3],.03);
      kit.line([corner,jointTip],ice[2],.024);
    };
    wing(far);
    const tail=Math.sin(game.time*3)*.42;
    kit.limb([-.5,0,.62],[-1.15,.03,.44],.18,.12,ice,{seg:10});
    kit.limb([-1.15,.03,.44],[-1.78,tail*.48,.33],.12,.07,ice,{seg:9});
    kit.limb([-1.78,tail*.48,.33],[-2.25,tail,.42],.07,.02,ice,{seg:8});
    for(const side of [-1,1]){
      const stride=still?0:Math.sin(game.time*12+side)*foe.step*.13;
      kit.limb([.12,side*.24,.58],[.3,side*.42,.3],.11,.08,ice,{seg:8});
      kit.limb([.3,side*.42,.3],[.58+stride,side*.46,.05],.08,.06,ice,{seg:8});
      kit.limb([-.52,side*.24,.55],[-.62,side*.45,.3],.13,.09,ice,{seg:8});
      kit.limb([-.62,side*.45,.3],[-.28-stride,side*.47,.05],.09,.06,ice,{seg:8});
      kit.line([[.6+stride,side*.46,.05],[.78+stride,side*.5,.035]],crest,.03);
    }
    kit.limb([-.62,0,.72],[.38,0,.86],.36,.3,ice,{seg:14});
    kit.limb([-.5,0,.6],[.32,0,.7],.28,.24,belly,{seg:12,arc:[Math.PI*.25,Math.PI*.75]});
    for(let i=0;i<6;i++){
      const u=-.6+i*.17;
      kit.lathe([u,0,1.03-((i-3)**2)*.01+idle*.4],[u-.08,0,1.27-((i-3)**2)*.012+idle*.4],[[0,.07],[1,0]],[crest,crest,'#8fb6c4','#5d7a92'],{seg:6});
    }
    wing(-far);
    const rear=fan*.28;
    const lift=.82+idle+fan*.38;
    const neck=[.42,0,.94];
    const skull=[1.05-rear,0,lift+.22];
    kit.limb(neck,[.78-rear*.6,0,lift+.12],.24,.17,ice,{seg:11});
    kit.limb([.72-rear*.6,0,lift+.16],skull,.17,.13,ice,{seg:11});
    kit.limb(skull,[1.4-rear,0,lift+.14-fan*.08],.13,.07,ice,{seg:10});
    kit.limb([skull[0]+.02,0,skull[2]-.1],[1.36-rear,0,lift-.04-fan*.2],.09,.05,belly,{seg:8});
    for(const side of [-1,1]){
      kit.lathe([skull[0]-.05,side*.1,skull[2]+.1],[skull[0]-.32,side*.2,skull[2]+.4],[[0,.05],[1,0]],[crest,crest,'#8fb6c4','#5d7a92'],{seg:6});
      kit.blob([skull[0]+.1,side*.11,skull[2]+.07],.035,.02,.025,[foe.phaseTwo?'#fffbe0':'#e6fdff',foe.phaseTwo?'#fbf2bf':'#b6f7ff','#6fb8c7','#3a6b78'],{seg:6});
    }
    if(fan>.2){
      const [mx,my]=at(1.42-rear,0,lift+.05-fan*.1);
      const glow=ctx.createRadialGradient(mx,my,0,mx,my,r.scale*bodyScale*.32*fan);
      glow.addColorStop(0,'#f3feffcc');
      glow.addColorStop(1,'#b8eeff00');
      kit.draw();
      ctx.fillStyle=glow;
      ctx.beginPath();ctx.arc(mx,my,r.scale*bodyScale*.32*fan,0,Math.PI*2);ctx.fill();
    }
  }else{
    const bark=['#d6c193','#a68d63','#725f43','#433626'];
    const moss=['#c3d18e','#94a868','#62784a','#3c4d33'];
    const lane=intent?.kind==='lane'?action:0;
    const stomp=intent?.kind==='circles'?action:0;
    const weight=.97+idle-action*.18;
    const lean=-lane*.32+burst*.34;
    for(const side of [-1,1]){
      kit.limb([-.3,side*.26,.68],[-.42,side*.36,.32+(side===far?stomp*.3:0)],.16,.13,bark,{seg:9});
      kit.limb([-.42,side*.36,.32+(side===far?stomp*.3:0)],[-.22,side*.44,.06+(side===far?stomp*.38:0)],.13,.12,bark,{seg:9});
      for(let i=-1;i<=1;i++) kit.line([[-.2,side*.44,.06],[-.05,side*(.44+i*.1),.02]],bark[3],.035);
    }
    kit.lathe([-.5+lean,0,.45],[.25+lean,0,1.25],[[0,.34],[.35,.44],[.75,.42],[1,.26]],bark,{seg:14,ratio:1.15});
    kit.blob([-.12+lean,0,1.26],.36,.38,.12,moss,{seg:12});
    const head=[.52+lean*1.3,0,1.24+idle+lane*.14];
    kit.blob(head,.22,.2,.19,bark,{seg:12});
    for(const side of [-1,1]){
      kit.blob([head[0]+.17,side*.08,head[2]+.02],.03,.035,.03,['#fff6d0','#ffe9a0','#d2a24e','#7a5a2a'],{seg:6});
      kit.limb([head[0]-.05,side*.12,head[2]+.12],[head[0]+.05,side*.39,head[2]+.5],.045,.03,bark,{seg:7});
      kit.limb([head[0]+.05,side*.39,head[2]+.5],[head[0]-.07,side*.55,head[2]+.88],.03,.018,bark,{seg:6});
      kit.limb([head[0]+.05,side*.39,head[2]+.5],[head[0]+.2,side*.58,head[2]+.7],.025,.012,['#f0dea6','#b0a579','#7d7650','#4c4834'],{seg:6});
      const shoulder=[.05+lean,side*.4,1.06];
      const raise=lane*1.75-burst*.4;
      const hand=[.3-lane*.75+burst*.8,side*(.7+lane*.12),.1+raise+(1-lane)*.05];
      const elbow=[(shoulder[0]+hand[0])/2+.05,side*.74,(shoulder[2]+hand[2])/2+.1];
      kit.blob(shoulder,.18,.17,.15,moss,{seg:10});
      kit.limb(shoulder,elbow,.15,.12,bark,{seg:9});
      kit.limb(elbow,hand,.12,.11,bark,{seg:9});
      for(let i=-1;i<=1;i++) kit.line([hand,[hand[0]+.16,hand[1]+i*.1,hand[2]-.1]],bark[3],.035);
    }
  }
  if(!founder && !(dragon && intent?.kind==='fan' && action>.2)) kit.draw();
  if(foe.phaseTwo || intent){
    for(let i=0;i<9;i++){
      const u=-.66+i*.21;
      ctx.globalAlpha=alpha*(.46+.33*Math.sin(i+game.time*5));
      r.glyph(originX+c*u,originY+s*u,foe.elevation+leap+.87+i*.052,i,crest,Math.max(7,r.scale*.18));
    }
  }
  ctx.restore();
}

export function drawLesserFoe(game,foe){
  const r=game.sceneRenderer;
  const mite=foe.kind==='mite';
  const motion=figureMotion(foe,game.time);
  const angle=figureTurn(motion,foe.lunge>0||foe.windup>0?foe.attackDirection:facing(foe,game.player),13,foe.lunge>0||foe.windup>0);
  const c=Math.cos(angle),s=Math.sin(angle);
  const squash=figureLocal(motion,angle).squash*.14;
  const charge=foe.windup>0?1-foe.windup/(foe.windupLength||1):0;
  const dash=foe.lunge>0?1:0;
  const pace=foe.step*Math.sin(game.time*16);
  const kit=figureKit(r,(u,v,z)=>[foe.x+c*u-s*v*(1+squash*.6),foe.y+s*u+c*v*(1+squash*.6),foe.elevation+z*(1-squash)],
    {flash:foe.flash?1:0,outline:'#0b0d0c',ink:14});
  const shell=mite?['#e2bd7c','#b78a4f','#7f5a31','#4e3520']:['#a9d6a8','#73a585','#4a7563','#2d4a42'];
  const belly=mite?['#f3d9a3','#d3b07a','#a78256','#6c5136']:['#f4e7a3','#d8c47a','#a8935a','#6b5c3a'];
  const eye=charge>.4?'#fff4c2':mite?'#ffe9a7':'#e5ffd0';
  const rear=charge*(mite?.24:.15);
  for(let i=0;i<(mite?6:4);i++){
    const side=i%2?1:-1,row=Math.floor(i/2);
    const u=mite?-.15+row*.15:(row?.2:-.2);
    const swing=pace*(i%3===0?.07:-.07);
    const reach=mite?.27:.22;
    kit.line([[u,side*.08,.15+(u>0?rear:0)],[u+swing*.6,side*reach*.8,.15+(u>0?rear*.8:0)],[u+.05+swing,side*reach,.02]],shell[3],mite?.03:.04);
  }
  if(mite){
    kit.blob([-.09,0,.17+rear*.3],.2,.17,.12,shell,{seg:11});
    kit.line([[-.2,-.06,.28+rear*.3],[-.03,-.08,.3+rear*.3]],shell[0],.012,{halo:false});
    kit.blob([.14,0,.17+rear],.1,.09,.075,belly,{seg:9});
    for(const side of [-1,1]){
      kit.lathe([.2,side*.04,.17+rear],[.3+charge*.04,side*(.06+charge*.05),.12+rear],[[0,.025],[1,0]],belly,{seg:5});
      kit.blob([.21,side*.04,.22+rear],.018,.018,.018,[eye,eye,eye,'#3a2a1a'],{seg:5});
    }
  }else{
    const curl=Math.sin(game.time*5+foe.x)*.08+charge*.12;
    kit.limb([-.24,0,.13],[-.5,curl,.08],.07,.04,shell,{seg:8});
    kit.limb([-.5,curl,.08],[-.72,curl*2,.07+charge*.08],.04,.012,shell,{seg:7});
    kit.limb([-.26,0,.14],[.18,0,.15+rear],.1,.09,shell,{seg:10});
    kit.blob([.02,0,.08],.16,.07,.04,belly,{seg:8});
    for(let i=0;i<3;i++) kit.blob([-.16+i*.13,0,.24+(i===2?rear*.6:0)],.035,.028,.022,['#ffd27a','#e8a94a','#b9762c','#7a4a1a'],{seg:6});
    const lift=charge*.1+dash*.03;
    kit.blob([.29,0,.17+rear+lift],.12,.095,.075,shell,{seg:10});
    kit.shade([[.33,-.07,.13+rear+lift-charge*.06],[.45,0,.12+rear+lift-charge*.09],[.33,.07,.13+rear+lift-charge*.06]],['#ffd0c4','#e8988a','#b56258','#6d3530']);
    for(const side of [-1,1]) kit.blob([.33,side*.065,.22+rear+lift],.022,.02,.022,[eye,eye,eye,'#1d2a24'],{seg:6});
  }
  kit.draw();
}
