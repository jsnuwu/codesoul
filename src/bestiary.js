import { angleDelta, clamp, distance, facing } from "./math.js";
import { sluiceLanes } from "./data.js";

const huntPatterns={
  dragon:{name:'Der Frost bricht auf',color:'#b8eeff',
    attacks:[{kind:'fan',length:7.25,arc:.34,damage:34,time:1.12},
      {kind:'circles',radius:1.6,damage:28,time:.98}]},
  rootwarden:{name:'Die Wurzeln erwachen',color:'#efd48d',
    attacks:[{kind:'lane',length:5.7,width:.65,damage:25,time:.90},
      {kind:'circles',radius:1.37,damage:31,time:1.02}]},
  sluicewarden:{name:'Der Pegel steigt · Zwei Rinnen laufen gleichzeitig voll',color:'#9de4d8'},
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

export function isHuntBoss(foe){return Object.hasOwn(huntPatterns,foe.kind);}
export function isLesser(foe){return lesserKinds.has(foe.kind);}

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
    if(foe.burst.age>.48) foe.burst=null;
  }
  if(!foe.phaseTwo && foe.hp<=foe.maxHp*.5){
    foe.phaseTwo=true;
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
    foe.burst={...intent,age:0};
    foe.recovery=foe.phaseThree?.49:foe.phaseTwo?.59:.92;
    if(intent.timing==='held') foe.recovery=.96;
    foe.opening=foe.recovery+.22;
    const c=Math.cos(intent.angle),s=Math.sin(intent.angle);
    for(const victim of combat.defenders()){
      const dx=victim.x-intent.x,dy=victim.y-intent.y;
      const along=dx*c+dy*s,across=dy*c-dx*s;
      const range=Math.hypot(dx,dy);
      const hit=intent.kind==='circles'?intent.centers.some(center=>distance(victim,center)<=intent.radius):
        intent.kind==='core'?range<=intent.radius:
        intent.kind==='ring'?range>=intent.inner&&range<=intent.radius:
        intent.kind==='fan'?range<=intent.length && Math.abs(angleDelta(intent.angle,Math.atan2(dy,dx)))<=intent.arc:
        along>=0 && along<=intent.length && Math.abs(across)<=intent.width;
      if(hit)
        combat.enemyHit(victim,intent.damage,spec.color,facing(victim,foe),intent.name??(foe.name+' · '+(
          intent.kind==='fan'?'Frostatem':intent.kind==='circles'?'Bodensiegel':'Schlagbahn')));
    }
    game.audio.play(foe.kind==='dragon'?'iceBlast':foe.kind==='founder'?'bellSlam':'rootSlam');
    return;
  }
  if(foe.recovery>0){foe.recovery=Math.max(0,foe.recovery-dt);return;}
  if(gap>6.8){
    world.move(foe,facing(foe,target),dt*foe.speed*(foe.phaseTwo?1.14:1));
    foe.step=1;
    return;
  }
  const molten=foe.kind==='founder'&&foe.phaseThree;
  const cycle=molten?foe.hotPattern:foe.patternCount??0;
  let next=molten && cycle%3===0?bellCenter:spec.attacks[cycle%spec.attacks.length];
  if(foe.kind==='founder'){
    if((molten && cycle%6===5) || (foe.phaseTwo && !molten && next.kind==='lane' && cycle%2===1)) next=heldHammer;
    else if(next.kind==='lane') next={...next,name:'Schneller Hammerschwung',timing:'quick'};
  }
  const angle=facing(foe,target);
  const centers=[{x:target.x,y:target.y}];
  if(foe.phaseTwo && next.kind==='circles'){
    const bump=1.69*(cycle%4===1?1:-1);
    centers.push({x:target.x-Math.sin(angle)*bump,y:target.y+Math.cos(angle)*bump});
    if(foe.phaseThree) centers.push({x:target.x+Math.sin(angle)*bump,y:target.y-Math.cos(angle)*bump});
  }
  const duration=next.timing==='held'?next.time:next.time*(molten?.84:foe.phaseTwo?.77:1);
  foe.intent={...next,x:foe.x,y:foe.y,angle,centers,age:0,duration};
  if(molten) foe.hotPattern++;
  else foe.patternCount=cycle+1;
  game.audio.play(foe.kind==='dragon'?'iceCharge':foe.kind==='rootwarden'?'rootCharge':
    next.timing==='held'?'hammerHeld':next.timing==='quick'?'hammerQuick':
      next.kind==='core'?'bellAway':next.kind==='ring'?'bellIn':'bellCharge');
}

function updateSluiceBoss(combat,foe,dt){
  const {game}=combat;
  const target=combat.enemyTarget(foe);
  const gap=distance(target,foe);
  if(gap<7.7) foe.alert=true;
  if(!foe.alert) return;
  if(foe.burst){
    foe.burst.age+=dt;
    if(foe.burst.age>.48) foe.burst=null;
  }
  if(!foe.phaseTwo && foe.hp<=foe.maxHp*.5){
    foe.phaseTwo=true;
    game.ui.notify(huntPatterns.sluicewarden.name);
  }
  if(foe.intent){
    const move=foe.intent;
    move.age+=dt;
    if(move.age<move.duration) return;
    const heavy=move.kind==='sluice';
    const {from,to,half}=sluiceLanes;
    for(const victim of combat.defenders()){
      const gap=distance(move,victim);
      const channel=heavy && victim.y>=from && victim.y<=to && move.lanes.some(x=>Math.abs(victim.x-x)<=half);
      const swing=gap<move.length && (heavy || Math.abs(angleDelta(move.angle,facing(move,victim)))<=move.arc);
      if(channel || swing){
        const damage=swing?move.damage:foe.phaseTwo?36:31;
        combat.enemyHit(victim,damage,'#9bdfdc',swing?facing(victim,foe):-Math.PI/2,
          swing?move.name:'Wasserstoß aus der Schleuse');
      }
    }
    foe.intent=null;
    foe.burst={...move,age:0};
    foe.recovery=heavy?1.12:.45;
    foe.opening=heavy?1.25:.56;
    game.audio.play(heavy?'sluiceFlood':'sluiceSweep');
    return;
  }
  if(foe.recovery>0){foe.recovery=Math.max(0,foe.recovery-dt);return;}
  if(gap>4.5){
    game.world.move(foe,facing(foe,target),dt*foe.speed*(foe.phaseTwo?1.12:1));
    foe.step=1;
    return;
  }
  const index=foe.patternCount??0;
  const heavy=index%2===0;
  const angle=facing(foe,target);
  if(heavy){
    const channel=(Math.floor(index/2)+1)%sluiceLanes.x.length;
    const adjacent=(channel+1)%sluiceLanes.x.length;
    const lanes=(foe.phaseTwo?[channel,adjacent]:[channel]).map(i=>sluiceLanes.x[i]);
    foe.intent={kind:'sluice',name:'Schotthieb',x:foe.x,y:foe.y,angle,lanes,length:1.68,
      damage:43,duration:foe.phaseTwo?1.33:1.24,age:0};
    for(const x of lanes) game.audio.playAt('sluiceRattle',{x,y:Math.max(sluiceLanes.from,target.y-1.6)},11);
  }else{
    foe.intent={kind:'fan',name:'Querhieb der Schleusenwache',x:foe.x,y:foe.y,angle,length:3.64,arc:.89,
      damage:27,duration:foe.phaseTwo?.61:.79,age:0};
    game.audio.play('sluiceSweep',.52);
  }
  foe.patternCount=index+1;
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

export function updateFoundryFloor(combat,foe,dt){
  if(foe.foundryAge===undefined) return;
  foe.foundryAge+=dt;
  if(foe.foundryAge<foundryWarmup) return;
  foe.foundryTick-=dt;
  if(foe.foundryTick>0) return;
  foe.foundryTick=.72;
  for(const victim of combat.defenders()){
    const inChannel=foundryChannels.some(({from,to,y})=>
      victim.x>=from && victim.x<=to && Math.abs(victim.y-y)<=channelWidth);
    if(inChannel) combat.enemyHit(victim,14,'#ffc586',facing(victim,foe),'Glühende Gussrinne');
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

export function drawHuntTell(game,foe){
  const move=foe.intent??foe.burst;
  if(!move) return;
  if(move.kind==='sluice'){
    drawSluiceSurge(game,move,Boolean(foe.intent));
    return;
  }
  const r=game.sceneRenderer,{ctx,scale}=r;
  const opacity=ctx.globalAlpha;
  const active=!!foe.intent;
  const stage=active?clamp(move.age/move.duration,0,1):1-clamp(move.age/.48,0,1);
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
  const r=game.sceneRenderer;
  const {ctx}=r,alpha=ctx.globalAlpha;
  const dragon=foe.kind==='dragon';
  const founder=foe.kind==='founder';
  const intent=foe.intent;
  const action=intent?clamp(intent.age/intent.duration,0,1):0;
  const aim=intent?.angle??facing(foe,game.player);
  const c=Math.cos(aim),s=Math.sin(aim);
  const still=huntReduced?.matches;
  const idle=still?0:Math.sin(game.time*(dragon?3.4:2.6))*.065;
  const leap=dragon && intent?.kind==='circles' && !still?Math.sin(action*Math.PI)*.74:0;
  const bodyScale=dragon?1.40:founder?1.45:foe.kind==='sluicewarden'?1.52:1.22;
  const at=(u,v,z)=>r.project(foe.x+(c*u-s*v)*bodyScale,foe.y+(s*u+c*v)*bodyScale,
    foe.elevation+z*bodyScale+leap);
  const poly=(verts,color)=>r.polygon(verts.map(point=>at(...point)),color);
  const line=(verts,color,width)=>{
    ctx.strokeStyle=color;
    ctx.lineWidth=Math.max(.7,r.scale*width);
    ctx.beginPath();
    verts.forEach((point,i)=>i?ctx.lineTo(...at(...point)):ctx.moveTo(...at(...point)));
    ctx.stroke();
  };
  const far=c>s?-1:1;
  const flash=foe.flash>0;
  const crest=dragon?'#b9dbe5':'#b0a579';
  const dark=dragon?'#344d62':'#3e4239';
  const skin=flash?'#f0e2cf':dragon?'#728c9d':'#7b6f53';
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  if(foe.kind==='sluicewarden'){
    const brace=foe.stagger>0?.24*Math.sin(foe.stagger*Math.PI*4):0;
    const lifting=intent?.kind==='sluice'?Math.sin(action*Math.PI*.72)*1.12:action*.45;
    const arm=foe.burst?.age<.29?-.65*(1-foe.burst.age/.29):lifting;
    const plate=flash?'#d8ece1':'#709b91';
    for(const side of [-1,1]){
      line([[-.20,side*.26,.60],[-.10,side*.34,.29],[.15,side*.37,.05]],'#344f53',.27);
      line([[.0,side*.36,.38],[.17,side*.40,.07]],'#80a297',.076);
    }
    poly([[-.36,-.31,.45],[.25,-.40,.63],[.28,0,1.04],[.18,.34,.72],[-.38,.29,.49]],'#3c575a');
    poly([[-.34,0,1.08],[.16,-.33,1.13],[.43,-.15,.84],[.37,.19,.82],[.14,.36,1.07],[-.34,.19,1.0]],plate);
    poly([[.11,-.18,.80],[.43,-.16,.85],[.39,.17,.84],[.17,.23,.74],[.21,0,.60]],'#3b555b');
    for(let i=0;i<4;i++) line([[.415,(i-1.5)*.084,.85],[.24,(i-1.5)*.071,.68]],'#c0bfa1',.021);
    poly([[-.12+brace,-.18,1.17],[.15+brace,-.15,1.51],[.32+brace,-.02,1.44],[.36+brace,.18,1.24],[.06+brace,.22,1.15]],plate);
    line([[.28+brace,-.11,1.29],[.37+brace,.04,1.28],[.33+brace,.16,1.28]],foe.phaseTwo?'#d9fff0':'#81d1cb',.039);
    line([[.04,-.26,1.02],[.23,-.52,.79+arm*.55],[.55,-.58,.85+arm*.63]],'#567b77',.23);
    line([[.02,.29,1.01],[.28,.48,.74+arm*.55],[.55,.47,.86+arm*.63]],'#82a699',.18);
    line([[.29,-.39,.64+arm*.67],[1.02,-.48,.78+arm]],'#4e4b46',.09);
    poly([[.83,-.69,.75+arm],[1.20,-.67,.77+arm],[1.20,-.24,.81+arm],[.87,-.25,.78+arm]],'#9da9a0');
    poly([[.83,-.69,.75+arm],[1.20,-.67,.77+arm],[1.16,-.65,.53+arm],[.81,-.65,.52+arm]],'#527279');
  }else if(founder){
    const side=far===1?-1:1;
    const lifted=intent?.timing==='held'?Math.min(1,action/.29)*1.12:
      intent?.timing==='quick'?Math.sin(action*Math.PI*.69)*.75:
      intent?.kind==='core'?Math.min(1,action/.58)*1.3:action*.83;
    const hammer=foe.burst?.age<.34?-.72*(1-foe.burst.age/.34):lifted;
    for(const sign of [-1,1]){
      line([[-.17,sign*.25,.57],[-.10,sign*.32,.23],[.11,sign*.37,.04]],'#473544',.23);
      line([[-.18,sign*.26,.54],[-.07,sign*.34,.25],[.13,sign*.37,.06]],'#93725e',.085);
    }
    poly([[-.38,-.29,.49],[.14,-.38,.55],[.31,.0,1.10],[.13,.37,.73],[-.40,.29,.51]],'#5d494a');
    poly([[-.35,0,1.04],[.22,-.27,1.15],[.39,.05,.80],[.19,.31,.79],[-.19,.23,.69]],'#a0816c');
    poly([[-.15,-.21,1.14],[.04,-.16,1.49],[.27,.09,1.47],[.38,.16,1.20],[.10,.26,1.14]],'#c0a184');
    line([[.26,-.10,1.31],[.34,.04,1.29],[.28,.19,1.26]],foe.phaseThree?'#fff5b0':'#e6a764',.035);
    line([[.04,side*.17,.97],[.31,side*.47,.79+hammer*.38],[.49,side*.51,.69+hammer*.50]],'#a1846e',.17);
    line([[.21,side*.50,.49+hammer*.31],[.95,side*.55,.80+hammer]],'#604940',.076);
    poly([[.77,side*.72,.76+hammer],[1.10,side*.69,.82+hammer],[1.25,side*.42,.74+hammer],
      [.94,side*.37,.56+hammer],[.76,side*.62,.58+hammer]],'#ab856f');
    line([[.80,side*.69,.77+hammer],[1.12,side*.67,.81+hammer]],'#ead39b',.039);
    for(let i=0;i<5;i++){
      const z=foe.elevation+.44+i*.153;
      ctx.globalAlpha=alpha*(.54+.29*Math.sin(game.time*4+i));
      r.glyph(foe.x+.17*c,foe.y+.17*s,z,i,'#f8bc84',Math.max(7,r.scale*.18));
    }
    ctx.globalAlpha=alpha;
  }else if(dragon){
    const wing=(side)=>{
      const flutter=still?0:Math.sin(game.time*4.3+action*5)*(.17+.17*action);
      const joint=[-.12,side*.33,.97],corner=[-.41,side*1.11,1.67+flutter],
        tip=[-1.10,side*1.98,1.02+flutter],lower=[-1.24,side*1.10,.71+flutter*.34];
      const jointTip=[-.92,side*1.50,.90+flutter*.69];
      const torn=[-1.24,side*1.43,.68+flutter*.45];
      const elbow=[-.81,side*.65,.72];
      poly([joint,corner,tip,jointTip,torn,lower,elbow],side===far?'#4a6279':'#7c93a4');
      poly([joint,corner,lower],'#9fb5bd');
      poly([corner,tip,jointTip,lower],side===far?'#647e92':'#8fa6b1');
      poly([joint,lower,elbow],'#5b758a');
      line([joint,corner,tip],dark,.087);
      line([corner,lower],dark,.061);
      line([corner,jointTip],side===far?'#708998':'#506a7e',.034);
      line([joint,elbow,lower],dark,.044);
    };
    wing(far);
    const tail=Math.sin(game.time*3)*.42;
    line([[-.44,0,.62],[-1.18,.03,.43],[-1.82,tail*.48,.30],[-2.25,tail,.41]],dark,.23);
    line([[-.67,0,.61],[-1.24,.06,.46],[-1.78,tail*.48,.34],[-2.26,tail,.45]],skin,.074);
    for(const side of [-1,1]){
      const stride=still?0:Math.sin(game.time*12+side)*foe.step*.13;
      line([[.08,side*.26,.56],[.28,side*.48,.31],[.59+stride,side*.49,.04]],dark,.20);
      line([[-.55,side*.26,.50],[-.61,side*.50,.29],[-.26-stride,side*.50,.04]],dark,.21);
      line([[.54,side*.47,.05],[.79,side*.53,.034]],crest,.037);
    }
    poly([[-1.03,0,.59],[-.62,-.43,.57],[.34,-.32,.66],[.82,-.05,.81],[.43,.38,.52],
      [-.63,.37,.45]],dark);
    poly([[-.89,-.06,.73],[-.58,0,1.06],[.32,0,1.16],[.73,0,.99],[.28,.37,.69],[-.58,.36,.71]],skin);
    for(let i=0;i<6;i++){
      const u=-.60+i*.154;
      const z=1.03-((i-3)**2)*.012;
      poly([[u-.04,.08,z],[u+.12,.105,z+.012],[u+.08,.31,z-.28],[u-.03,.29,z-.252]],
        i%2?'#839fad':'#5d7a92');
    }
    wing(-far);
    const lift=.82+idle+(intent?.kind==='fan'?action*.24:0);
    poly([[.30,0,.91],[.69,-.19,lift+.31],[1.26,-.12,lift+.22],[1.43,0,lift+.08],
      [1.18,.13,lift+.03],[.68,.22,lift+.08]],skin);
    line([[.70,-.16,lift+.24],[.46,-.22,lift+.51]],crest,.062);
    line([[.72,.16,lift+.23],[.48,.25,lift+.53]],crest,.062);
    line([[.76,.14,lift+.09],[1.17,.10,lift+.055],[1.36,.026,lift+.06]],dark,.058);
    for(let i=0;i<6;i++) poly([[-.82+i*.213,.01,1.03+idle],[-.96+i*.213,-.04,1.26+idle],
      [-.68+i*.213,-.06,1.05+idle]],crest);
    const [ex,ey]=at(.93,-far*.111,lift+.18);
    ctx.fillStyle=foe.phaseTwo?'#fbf2bf':'#b6f7ff';
    ctx.fillRect(ex-2,ey-1,4,2);
  }else{
    const weight=.97+idle-action*.18;
    for(const side of [-1,1]){
      const arm=intent?.kind==='lane'?-.05+action*.79:.15;
      line([[-.06,side*.30,weight],[(1-side)*.1,side*.69,.51],[arm,side*.74,.08]],dark,.26);
      line([[-.06,side*.31,weight+.025],[.12,side*.67,.55],[arm+.12,side*.76,.13]],skin,.103);
      line([[-.34,side*.28,.69],[-.47,side*.39,.13],[-.20,side*.46,.06]],dark,.23);
      line([[.37,side*.24,1.08],[.48,side*.39,1.44],[.33,side*.53,1.92]],skin,.094);
      line([[.47,side*.39,1.44],[.59,side*.57,1.62]],crest,.044);
    }
    poly([[-.64,0,.53],[-.33,-.46,.75],[.20,-.41,.84],[.53,0,1.23],
      [.18,.43,.70],[-.41,.37,.49]],dark);
    poly([[-.61,-.06,.75],[-.29,.025,1.21],[.33,.01,1.27],[.51,.19,1.02],
      [.18,.38,.76],[-.47,.34,.65]],skin);
    poly([[.32,-.23,1.05],[.41,-.16,1.45],[.73,.02,1.47],[.83,.08,1.20],
      [.55,.25,1.02]],crest);
    line([[.70,-.09,1.32],[.80,.05,1.31],[.68,.19,1.30]],'#4e3e3a',.046);
  }
  if(foe.phaseTwo || intent){
    for(let i=0;i<9;i++){
      const u=-.66+i*.21;
      ctx.globalAlpha=alpha*(.46+.33*Math.sin(i+game.time*5));
      r.glyph(foe.x+c*u,foe.y+s*u,foe.elevation+leap+.87+i*.052,i,crest,Math.max(7,r.scale*.18));
    }
  }
  ctx.restore();
}

export function drawLesserFoe(game,foe){
  const r=game.sceneRenderer,{ctx}=r;
  const mite=foe.kind==='mite';
  const angle=foe.lunge>0?foe.attackDirection:facing(foe,game.player);
  const c=Math.cos(angle),s=Math.sin(angle);
  const pace=foe.step*Math.sin(game.time*16);
  const at=(u,v,z)=>r.project(foe.x+c*u-s*v,foe.y+s*u+c*v,foe.elevation+z);
  const poly=(verts,color)=>r.polygon(verts.map(point=>at(...point)),color);
  const base=mite?'#614127':'#304a46',skin=foe.flash?'#fff2cd':mite?'#a57f48':'#648b75';
  ctx.save();
  ctx.lineCap='round';
  for(let i=0;i<6;i++){
    const side=i%2?1:-1,u=-.17+Math.floor(i/2)*.17;
    ctx.beginPath();
    ctx.moveTo(...at(u,side*.1,.19));
    ctx.lineTo(...at(u+pace*.06,side*.22,.12));
    ctx.lineTo(...at(u+.045,side*.28,.04));
    ctx.strokeStyle=base;
    ctx.lineWidth=Math.max(1,r.scale*.044);
    ctx.stroke();
  }
  if(!mite) poly([[-.21,0,.21],[-.56,-.11,.03],[-.73,-.03,.07],[-.42,.06,.06]],base);
  poly([[-.34,0,.19],[-.17,-.18,.19],[.24,-.14,.20],[.40,0,.22],[.24,.14,.16],[-.20,.17,.14]],base);
  poly([[-.29,0,.23],[-.15,0,mite?.41:.33],[.22,0,.33],[.37,.11,.21],[.13,.14,.19],[-.24,.13,.20]],skin);
  ctx.fillStyle=mite?'#ffe9a7':'#d7f0be';
  for(const side of [-1,1]){
    const [x,y]=at(.30,side*.071,.24);
    ctx.fillRect(x-1,y-1,2.1,2.1);
  }
  ctx.restore();
}
