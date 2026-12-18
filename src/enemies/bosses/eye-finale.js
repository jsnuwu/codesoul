import { angleDelta, clamp, distance, facing } from "../../core/math.js";
import { paintEye } from "./eye.js";

const riseTime=2.85;
const fadeTime=2.4;
const hoverHeight=3.3;
const laserCharge=1.15;
const laserLock=.45;
const laserWidth=.52;
const laserLength=17;
const armLife=515;
const sweepWarning=1.28;
const sweepMotion=.52;
const handRecovery=2.1;
const handReturn=.42;
const sweepLength=12.4;
const sweepWidth=1.5;
const coreLife=720;
const eyeLife=415;
const handIds={handL:'left',handR:'right'};
const quietFinale=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export class EyeFinale {
  constructor(game){
    this.game=game;
    this.hasRisen=false;
    this.reset();
  }

  reset(){
    this.stage='idle';
    this.phase='hands';
    this.age=0;
    this.lasers=[];
    this.armSweep=null;
    this.recoil=0;
    this.knownParts=[];
    this.beams=[];
    this.volley=0;
    this.delay=0;
    this.bursts=[];
  }

  covers(){
    return this.stage!=='idle' && this.game.area().id==='heart';
  }

  flatness(){
    if(!this.covers()) return 0;
    if(this.stage==='fade') return 1-clamp(this.age/fadeTime,0,1);
    if(this.stage==='rise') return clamp((this.riseAge()-.6)/1.8,0,1);
    return 1;
  }

  begin(keeper){
    const {game}=this,{world}=game;
    const room=world.arena();
    const [west,north,east,south]=room.bounds;
    const center={x:(west+east)/2,y:(north+south)/2};
    this.floor=world.groundHeight(center.x,center.y);
    this.reset();
    this.stage='rise';
    this.riseDuration=(this.hasRisen || quietFinale?.matches)?.82:riseTime;
    this.hasRisen=true;
    this.origin={x:keeper.x,y:keeper.y};
    const back={x:-Math.SQRT1_2,y:-Math.SQRT1_2},across={x:Math.SQRT1_2,y:-Math.SQRT1_2};
    const spot=(behind,side)=>({
      x:clamp(center.x+back.x*behind+across.x*side,west+1.3,east-1.3),
      y:clamp(center.y+back.y*behind+across.y*side,north+1.3,south-1.3)
    });
    this.anchors={left:spot(4.2,-1.35),right:spot(4.2,1.35),core:spot(3.2,0)};
    this.hands={handL:spot(.35,-3.3),handR:spot(.35,3.3)};
    this.back=back;
    game.combat.eyeEncounter.cancel();
    game.combat.eyeEncounter.fissures=[];
    game.combat.projectiles=[];
    for(const id of ['handL','handR']) game.foes.push(this.part(id,armLife,id==='handL'?'Linke Klammerhand':'Rechte Klammerhand'));
    game.audio.play('eyeLock');
    game.ui.notify('Der Koloss erwacht');
    game.ui.updateEncounterBar();
  }

  part(id,hp,name,extra={}){
    const at=this.anchors[handIds[id]??id];
    return {x:at.x,y:at.y,elevation:this.floor,hp,maxHp:hp,rewardHp:60,boss:true,alert:true,eyeFinale:id,name,
      region:'heart',speed:0,damage:36,flash:0,windup:0,recovery:0,posture:0,hop:1,opened:0,
      ...(this.hands[id]??{}),...extra};
  }

  parts(){
    return this.game.foes.filter(foe=>foe.eyeFinale && foe.hp>0);
  }

  update(dt){
    const {game}=this;
    if(this.stage==='idle') return;
    if(game.area().id!=='heart'){this.reset();return;}
    this.age+=dt;
    for(const burst of this.bursts) burst.age+=dt;
    this.bursts=this.bursts.filter(burst=>burst.age<1.1);
    for(const beam of this.beams) beam.age+=dt;
    this.beams=this.beams.filter(beam=>beam.age<.32);
    if(this.stage==='fade'){
      if(this.age>=fadeTime) this.restoreArena();
      return;
    }
    if(this.stage==='rise'){
      if(this.age<this.riseDuration) return;
      this.stage='fight';
      this.delay=.6;
      game.ui.notify('Rolle durch den Armschlag · Greif die goldene Hand am Boden an');
    }
    const parts=this.parts();
    for(const part of parts){
      part.opened=Math.max(0,part.opened-dt);
      part.hop=0;
      part.opening=part.opened;
      part.elevation=this.floor;
      if(part.landed && !part.opened){
        part.returning=(part.returning??0)+dt;
        const t=clamp(part.returning/handReturn,0,1);
        const grip=this.hands[part.eyeFinale];
        part.x=part.landed.x+(grip.x-part.landed.x)*t;
        part.y=part.landed.y+(grip.y-part.landed.y)*t;
        part.elevation+=Math.sin(t*Math.PI)*(quietFinale?.matches?.12:.7);
        part.hop=t<1?1:0;
        if(t===1){part.landed=null;part.returning=0;}
      }
    }
    this.recoil=Math.max(Math.max(0,this.recoil-dt*3),parts.some(part=>part.flash>.12)?.26:0);
    for(const part of this.knownParts??[]) if(!part.hp && !part.burst){
      part.burst=true;
      this.bursts.push({x:part.x,y:part.y,age:0,id:part.eyeFinale});
    }
    this.knownParts=parts;
    if(game.player.hp<=0) return;
    this.updateSweep(dt);
    for(const laser of this.lasers){
      laser.age+=dt;
      if(laser.source.hp>0 && laser.age<laser.charge*laserLock)
        laser.angle=facing(laser.source,game.player)+laser.offset;
    }
    for(const laser of this.lasers.filter(laser=>laser.age>=laser.charge)) this.fire(laser);
    this.lasers=this.lasers.filter(laser=>laser.age<laser.charge);
    const arms=parts.filter(part=>handIds[part.eyeFinale]);
    const eyes=parts.filter(part=>part.eyeFinale==='left'||part.eyeFinale==='right');
    const core=parts.find(part=>part.eyeFinale==='core');
    if(this.phase==='hands' && !arms.length){
      this.phase='eyes';
      this.armSweep=null;
      for(const id of ['left','right']) game.foes.push(this.part(id,eyeLife,id==='left'?'Linkes Auge':'Rechtes Auge'));
      this.delay=1.3;
      game.audio.play('eyeLock');
      game.ui.notify('Die Hände brechen ab · Die Augen erwachen');
      game.ui.updateEncounterBar();
      return;
    }
    if(this.phase==='eyes' && !eyes.length){
      this.phase='core';
      this.lasers=[];
      game.foes.push(this.part('core',coreLife,'Goldener Kern',{bossId:'eye-keeper',hop:0,phaseTwo:true}));
      this.delay=1.4;
      game.loadColossusCore?.();
      game.audio.play('eyeSealLock');
      game.ui.notify('Der Kern liegt offen');
      game.ui.updateEncounterBar();
      return;
    }
    if(this.lasers.length || this.armSweep) return;
    this.delay-=dt;
    if(this.delay>0) return;
    this.volley++;
    if(core){
      const spread=core.hp<core.maxHp*.5?[-.5,-.25,0,.25,.5]:[-.36,0,.36];
      for(const offset of spread) this.lasers.push(this.aim(core,offset,laserCharge*1.05));
      this.delay=core.hp<core.maxHp*.5?1.15:1.65;
    }else if(this.phase==='eyes'){
      if(eyes.length===2){
        const eye=eyes[(this.volley-1)%2];
        this.lasers.push(this.aim(eye,0,laserCharge));
        this.lasers.push(this.aim(eyes[1-(this.volley-1)%2],this.volley%2?.32:-.32,laserCharge*1.25));
        this.delay=1.5;
      }else{
        for(const offset of [-.3,0,.3]) this.lasers.push(this.aim(eyes[0],offset,laserCharge));
        this.delay=1.15;
      }
    }else if(arms.length){
      const preferred=arms[(this.volley-1)%arms.length];
      const ready=part=>!part.landed;
      const arm=ready(preferred)?preferred:arms.find(ready);
      if(!arm){this.delay=.2;return;}
      const origin=this.anchors[handIds[arm.eyeFinale]];
      this.armSweep={source:arm,origin:{...origin,elevation:this.floor},
        angle:facing(origin,game.player),age:0,hit:new Set()};
      this.delay=arms.length===1?.60:.78;
      game.audio.play('hammerHeld');
      return;
    }
    game.audio.play('eyeLock');
  }

  drawHandTargets(){
    if(!this.covers() || this.stage!=='fight' || this.phase!=='hands') return;
    const {game}=this,{display:ctx}=game.sceneRenderer;
    ctx.save();
    ctx.textAlign='center';
    ctx.font='600 11px system-ui';
    for(const hand of this.parts()){
      if(!handIds[hand.eyeFinale]) continue;
      const [x,y]=game.sceneRenderer.project(hand.x,hand.y,hand.elevation+.12);
      const color=hand.opened>0?'#ffe6a4':hand.hop?'#a9968d':'#e6a184';
      ctx.strokeStyle=color;
      ctx.lineWidth=1.5;
      ctx.beginPath();
      ctx.ellipse(x,y+3,19,10,0,0,Math.PI*2);
      ctx.stroke();
      ctx.fillStyle='#160f17ee';
      ctx.fillRect(x-69,y-37,138,23);
      ctx.fillStyle=color;
      const label=hand.eyeFinale==='handL'?'Linke Hand':'Rechte Hand';
      ctx.fillText(hand.opened>0?label+' · offen':hand.hop?label:label+' · gepanzert',x,y-24);
      ctx.fillRect(x-43,y-20,86*hand.hp/hand.maxHp,2);
    }
    ctx.restore();
  }

  sweepRisk(player){
    const sweep=this.armSweep;
    if(!sweep || !sweep.source.hp) return null;
    const relative=angleDelta(facing(sweep.origin,player),sweep.angle);
    const radius=distance(sweep.origin,player);
    if(radius>sweepLength+.2 || Math.abs(relative)>1.24 || radius<.2) return null;
    const when=sweepWarning+sweepMotion*clamp((relative+1.1)/2.2,0,1);
    const started=sweep.age>=sweepWarning;
    if(started && sweep.age>when+.13) return null;
    return {remaining:Math.max(0,when-sweep.age),angle:facing(sweep.origin,player)};
  }

  updateSweep(dt){
    const sweep=this.armSweep;
    if(!sweep) return;
    if(!sweep.source.hp){this.armSweep=null;return;}
    const before=sweep.age;
    sweep.age+=dt;
    const {game}=this;
    const hand=sweep.source,grip=this.hands?.[hand.eyeFinale]??hand;
    const progress=clamp((sweep.age-sweepWarning)/sweepMotion,0,1);
    const lift=clamp(sweep.age/sweepWarning,0,1);
    const armAngle=sweep.angle-1.1+2.2*progress;
    const reach=2.5+(sweepLength-2.5)*Math.min(1,progress*3);
    const [west,north,east,south]=game.world?.arena()?.bounds??[-14,-14,14,14];
    const x=clamp(sweep.origin.x+Math.cos(armAngle)*reach,west+.85,east-.85);
    const y=clamp(sweep.origin.y+Math.sin(armAngle)*reach,north+.85,south-.85);
    if(hand.eyeFinale){
      hand.x=grip.x+(x-grip.x)*lift;
      hand.y=grip.y+(y-grip.y)*lift;
      hand.elevation=this.floor+(quietFinale?.matches?.35:2)*lift*(1-progress);
      hand.hop=1;
    }
    if(sweep.age<sweepWarning) return;
    if(before<sweepWarning){game.audio.play('bellSlam');this.recoil=.85;}
    const angleAt=age=>sweep.angle-1.1+2.2*clamp((age-sweepWarning)/sweepMotion,0,1);
    const lo=angleAt(before),hi=angleAt(sweep.age);
    for(const actor of game.combat.defenders()){
      const radius=distance(sweep.origin,actor);
      if(sweep.hit.has(actor) || radius>sweepLength+.2) continue;
      const bearing=angleDelta((lo+hi)/2,facing(sweep.origin,actor));
      if(Math.abs(bearing)>(hi-lo)/2+Math.atan2(sweepWidth*.5,radius)) continue;
      sweep.hit.add(actor);
      game.combat.enemyHit(actor,59,'#ffb867',undefined,'Koloss · Armschlag');
    }
    if(progress===1){
      hand.opened=handRecovery;
      hand.opening=hand.opened;
      hand.hop=0;
      hand.landed={x:hand.x,y:hand.y};
      this.armSweep=null;
    }
  }

  drawSweep(){
    const sweep=this.armSweep;
    if(!sweep || sweep.age>=sweepWarning) return;
    this.game.sceneRenderer.encounters.colossusArmWarning(sweep.origin,{
      angle:sweep.angle,length:sweepLength
    });
  }

  aim(source,offset,charge){
    return {source,offset,charge,age:0,angle:facing(source,this.game.player)+offset};
  }

  fire(laser){
    const {game}=this,{combat}=game;
    const {source,angle}=laser;
    if(!source.hp) return;
    const c=Math.cos(angle),s=Math.sin(angle);
    this.beams.push({x:source.x,y:source.y,angle,age:0});
    for(const victim of combat.defenders()){
      const dx=victim.x-source.x,dy=victim.y-source.y;
      const along=dx*c+dy*s;
      if(along<-.4 || along>laserLength) continue;
      if(Math.abs(dy*c-dx*s)<=laserWidth)
        combat.enemyHit(victim,source.eyeFinale==='core'?30:36,'#ffb399',facing(victim,source),'Laser · '+source.name);
    }
    if(source.eyeFinale!=='core') source.opened=1.6;
    game.audio.play('eyeFracture');
  }

  finish(){
    if(this.stage==='idle') return;
    this.stage='fade';
    this.age=0;
    this.lasers=[];
    this.armSweep=null;
  }

  restoreArena(){
    const {game}=this,{world}=game;
    this.reset();
    const room=world.arena();
    for(const actor of [game.player,game.combat.companion?.actor]){
      if(!actor || !world.blocked(actor.x,actor.y)) continue;
      const inside=world.insideArena(actor,room);
      const clear=(x,y)=>world.insideArena({x,y},room)===inside &&
        [[0,0],[.22,0],[-.22,0],[0,.22],[0,-.22]].every(([dx,dy])=>!world.blocked(x+dx,y+dy));
      let spot;
      for(let radius=.28;radius<=4 && !spot;radius+=.24){
        for(let i=0;i<16;i++){
          const angle=i*Math.PI/8;
          const x=actor.x+Math.cos(angle)*radius,y=actor.y+Math.sin(angle)*radius;
          if(!clear(x,y)) continue;
          spot={x,y};
          break;
        }
      }
      if(spot) Object.assign(actor,{...spot,elevation:world.groundHeight(spot.x,spot.y)});
    }
  }

  visual(id){
    const at=this.anchors[id];
    const depth=id==='core'?1.6:2.4;
    return [at.x+this.back.x*depth,at.y+this.back.y*depth,this.floor+(id==='core'?hoverHeight*.55:hoverHeight)];
  }

  screenEye(id){
    const {game}=this,r=game.sceneRenderer;
    const sky=game.backgroundEye.eyeGeometry();
    const [ex,ey]=r.project(...this.visual(id));
    const size=r.scale*(id==='core'?1.15:1.45);
    if(this.stage!=='rise') return {x:ex,y:ey,r:size,open:1};
    const start=id==='left'?{x:sky.x,y:sky.y,r:sky.r}:{x:sky.x+sky.r*2.25,y:sky.y+sky.r*.08,r:sky.r*.92};
    const age=this.riseAge();
    const open=clamp((age-(id==='left'?.24:.87))/.8,0,1);
    const travel=quietFinale?.matches?1:clamp((age-1.05)/(riseTime-1.05),0,1);
    const t=travel*travel*(3-2*travel);
    return {x:start.x+(ex-start.x)*t,y:start.y+(ey-start.y)*t,r:start.r+(size-start.r)*t,open};
  }

  riseAge(){
    return this.age*riseTime/(this.riseDuration??riseTime);
  }

  bodyFade(){
    if(this.stage==='rise') return clamp((this.riseAge()-.9)/1.9,0,1);
    if(this.stage==='fade') return 1-clamp(this.age/fadeTime,0,1);
    return 1;
  }

  drawBody(){
    if(!this.covers()) return;
    const fade=this.bodyFade();
    if(fade<=0) return;
    const {game}=this,r=game.sceneRenderer,{ctx,scale,height}=r;
    const [west,north,east,south]=game.world.arena().bounds;
    const end=id=>{
      const [x,y]=r.project(...this.visual(id));
      return {x,y};
    };
    const left=end('left'),right=end('right'),chest=end('core');
    const breath=quietFinale?.matches?0:Math.sin(game.time*1.1)*scale*.08;
    const swayHead=quietFinale?.matches?0:Math.sin(game.time*.83)*scale*.09;
    const rise=quietFinale?.matches || this.stage!=='rise'?0:this.riseAge();
    const liftDuringRise=rise?scale*.95*(1-clamp((rise-1.42)/1.22,0,1)):0;
    const rebound=quietFinale?.matches?0:this.recoil*scale*.12;
    const hx=(left.x+right.x)/2+swayHead,hy=(left.y+right.y)/2-scale*.25+breath+rebound+liftDuringRise;
    const span=Math.max(scale*3,Math.hypot(right.x-left.x,right.y-left.y));
    const headW=span*2.55,headH=span*1.95;
    const shoulderY=hy+headH*.55,shoulderW=span*3.6;
    const waistY=Math.max(chest.y+span*1.1,height+scale*2);
    const arms=[];
    const parts=this.parts();
    const stone=['#3a2f37','#231b21','#120d11','#5b4852'];
    const shade=(x0,y0,x1,y1)=>{
      const g=ctx.createLinearGradient(x0,y0,x1,y1);
      g.addColorStop(0,stone[3]);g.addColorStop(.45,stone[0]);g.addColorStop(1,stone[2]);
      return g;
    };
    const shape=(points,fill,line='#0c080b',sharp=false)=>{
      ctx.beginPath();
      if(sharp) points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      else{
      const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
      const last=points.length-1;
      ctx.moveTo(...mid(points[last],points[0]));
      points.forEach((point,i)=>{
        const next=points[(i+1)%points.length];
        ctx.quadraticCurveTo(point[0],point[1],...mid(point,next));
      });
      }
      ctx.closePath();
      ctx.fillStyle=fill;ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.globalAlpha=.35;
      ctx.strokeStyle='#0d090c';
      ctx.lineWidth=Math.max(1,scale*.02);
      const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
      const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
      for(let k=0;k<6;k++){
        const seed=Math.sin((left+top)*.013+k*7.1)*43758.5453,u=seed-Math.floor(seed);
        let cx=left+(right-left)*u,cy=top+(bottom-top)*((u*7)%1);
        ctx.beginPath();ctx.moveTo(cx,cy);
        for(let j=0;j<4;j++){cx+=Math.sin(u*40+j*2.3)*scale*.35;cy+=Math.cos(u*31+j*1.7)*scale*.3;ctx.lineTo(cx,cy);}
        ctx.stroke();
      }
      const shine=ctx.createLinearGradient(left,top,left,bottom);
      shine.addColorStop(0,'#ffffff22');shine.addColorStop(.3,'#ffffff00');
      ctx.globalAlpha=1;ctx.fillStyle=shine;ctx.fillRect(left,top,right-left,bottom-top);
      ctx.restore();
      ctx.strokeStyle=line;ctx.lineWidth=Math.max(1,scale*.04);ctx.stroke();
    };
    const vein=(points,alpha=.55)=>{
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      ctx.globalAlpha=fade*alpha*(.75+.25*Math.sin(game.time*2.3));
      ctx.strokeStyle='#ff6b55';
      ctx.lineWidth=Math.max(1,scale*.035);
      ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.stroke();
      ctx.restore();
    };
    const [cornerL,cornerT,cornerR]=[[west,south],[west,north],[east,north]].map(([x,y])=>r.project(x,y,this.floor));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cornerL[0]-r.width,cornerL[1]);
    ctx.lineTo(...cornerL);ctx.lineTo(...cornerT);ctx.lineTo(...cornerR);
    ctx.lineTo(cornerR[0]+r.width,cornerR[1]);
    ctx.lineTo(cornerR[0]+r.width,-r.height);ctx.lineTo(cornerL[0]-r.width,-r.height);
    ctx.closePath();
    ctx.clip();
    ctx.globalAlpha=fade*.96;
    const aura=ctx.createRadialGradient(hx,hy+headH,0,hx,hy+headH,shoulderW*1.2);
    aura.addColorStop(0,'#5a1f2a66');aura.addColorStop(1,'#00000000');
    ctx.fillStyle=aura;
    ctx.fillRect(hx-shoulderW*1.2,hy-headH,shoulderW*2.4,shoulderW*2.4);
    for(const side of [-1,1]){
      const id=side<0?'handL':'handR';
      const part=parts.find(actor=>actor.eyeFinale===id);
      if(!part) continue;
      const shoulder=[hx+side*shoulderW*.46,shoulderY+span*.1];
      const sway=quietFinale?.matches?0:Math.sin(game.time*.9+side)*scale*.12;
      const grip=rise?clamp((rise-(side<0?.93:1.28))/.45,0,1):1;
      const hand=r.project(part.x+(1-grip)*.78,part.y+(1-grip)*.55,part.elevation+.12+(1-grip)*1.48);
      const elbow=[shoulder[0]+side*span*1.05,(shoulder[1]+hand[1])/2-span*.35+sway];
      arms.push(()=>{
      const segment=(a,b,wa,wb,bulge=1.12)=>{
        const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
        const mid=[a[0]+dx*.5,a[1]+dy*.5],wm=(wa+wb)/2*bulge;
        shape([[a[0]+nx*wa,a[1]+ny*wa],[mid[0]+nx*wm,mid[1]+ny*wm],[b[0]+nx*wb,b[1]+ny*wb],[b[0]-nx*wb,b[1]-ny*wb],[mid[0]-nx*wm*.9,mid[1]-ny*wm*.9],[a[0]-nx*wa,a[1]-ny*wa]],
          shade(a[0]-nx*wa,a[1]-ny*wa,a[0]+nx*wa,a[1]+ny*wa),undefined,true);
        for(let k=0;k<3;k++){
          const t0=.12+k*.3,t1=t0+.26,w0=(wa+(wb-wa)*t0)*.95,w1=(wa+(wb-wa)*t1)*.9;
          const p0=[a[0]+dx*t0,a[1]+dy*t0],p1=[a[0]+dx*t1,a[1]+dy*t1];
          shape([[p0[0]+nx*w0,p0[1]+ny*w0],[p1[0]+nx*w1,p1[1]+ny*w1],[p1[0]+nx*w1*.15,p1[1]+ny*w1*.15],[p0[0]+nx*w0*.25,p0[1]+ny*w0*.25]],k%2?stone[0]:stone[3],'#0c080b',true);
        }
        ctx.save();
        ctx.globalCompositeOperation='lighter';
        ctx.globalAlpha=fade*.6;
        ctx.strokeStyle='#ff6b55';
        ctx.lineWidth=Math.max(1,scale*.035);
        ctx.beginPath();
        for(let k=0;k<=6;k++){
          const t=k/6,w=(wa+(wb-wa)*t)*(k%2?-.35:.25);
          const x=a[0]+dx*t+nx*w,y=a[1]+dy*t+ny*w;
          k?ctx.lineTo(x,y):ctx.moveTo(x,y);
        }
        ctx.stroke();
        ctx.restore();
      };
      segment(shoulder,elbow,span*.44,span*.36);
      segment(elbow,hand,span*.34,span*.27,1.05);
      shape([[elbow[0]-span*.3,elbow[1]],[elbow[0],elbow[1]-span*.42],[elbow[0]+side*span*.38,elbow[1]-span*.05],[elbow[0],elbow[1]+span*.3]],stone[0],'#0c080b',true);
      for(let k=0;k<3;k++){
        const lift=k*span*.22;
        shape([[shoulder[0]-side*span*.45,shoulder[1]-span*.2+lift],[shoulder[0]+side*span*.15,shoulder[1]-span*.68+lift],[shoulder[0]+side*span*.85,shoulder[1]-span*.25+lift],
          [shoulder[0]+side*span*.7,shoulder[1]+span*.15+lift],[shoulder[0]-side*span*.3,shoulder[1]+span*.1+lift]],k===0?shade(shoulder[0],shoulder[1]-span*.6,shoulder[0],shoulder[1]+span*.4):stone[k],'#0c080b',true);
      }
      for(let k=0;k<2;k++){
        const base=[shoulder[0]+side*span*(.1+k*.4),shoulder[1]-span*(.6-k*.15)];
        shape([[base[0]-span*.12,base[1]],[base[0]+side*span*(.18+k*.1),base[1]-span*(.75-k*.2)],[base[0]+span*.12,base[1]]],stone[3],'#0c080b',true);
      }
      const [fx,fy]=hand;
      if(part.opened>0){
        this.drawHandGlow(ctx,fx,fy,scale);
      }
      {
        shape([[fx-span*.5,fy-span*.38],[fx-span*.18,fy-span*.52],[fx+span*.22,fy-span*.5],[fx+span*.52,fy-span*.34],[fx+span*.56,fy+span*.02],[fx-span*.56,fy+span*.04]],
          shade(fx,fy-span*.5,fx,fy+span*.05),'#0c080b',true);
        for(let f=0;f<4;f++){
          const ox=fx+(f-1.5)*span*.27,len=span*(.3+(f===1||f===2?.06:0));
          shape([[ox-span*.1,fy-span*.06],[ox+span*.1,fy-span*.06],[ox+span*.09,fy+len*.5],[ox-span*.09,fy+len*.5]],stone[1],'#0c080b',true);
          shape([[ox-span*.085,fy+len*.5],[ox+span*.085,fy+len*.5],[ox+side*span*.03,fy+len*1.15]],stone[2],'#0c080b',true);
          ctx.strokeStyle='#0c080b';ctx.lineWidth=Math.max(1,scale*.025);
          ctx.beginPath();ctx.moveTo(ox-span*.09,fy+len*.5);ctx.lineTo(ox+span*.09,fy+len*.5);ctx.stroke();
        }
        shape([[fx-side*span*.5,fy-span*.2],[fx-side*span*.78,fy-span*.02],[fx-side*span*.62,fy+span*.22],[fx-side*span*.42,fy+span*.02]],stone[1],'#0c080b',true);
      }
      vein([[shoulder[0],shoulder[1]],[elbow[0],elbow[1]],[hand[0],hand[1]-span*.2]],.35);
      });
    }
    shape([[hx-shoulderW*.5,shoulderY],[hx+shoulderW*.5,shoulderY],[hx+span*.95,waistY],[hx-span*.95,waistY]],
      shade(hx,shoulderY,hx,waistY));
    for(let i=0;i<5;i++){
      const y=shoulderY+span*(.55+i*.42),w=shoulderW*.42-i*span*.11;
      ctx.strokeStyle='#130d11';ctx.lineWidth=Math.max(1,scale*.05);
      ctx.beginPath();ctx.moveTo(hx-w,y);ctx.quadraticCurveTo(hx,y+span*.2,hx+w,y);ctx.stroke();
    }
    for(const side of [-1,1]){
      shape([[hx+side*span*.15,shoulderY+span*.1],[hx+side*shoulderW*.42,shoulderY+span*.05],[hx+side*shoulderW*.36,shoulderY+span*.95],[hx+side*span*.35,shoulderY+span*1.25]],
        shade(hx,shoulderY,hx,shoulderY+span*1.2),'#0c080b',true);
      shape([[hx+side*span*.2,shoulderY-span*.05],[hx+side*shoulderW*.3,shoulderY-span*.18],[hx+side*shoulderW*.32,shoulderY+span*.05],[hx+side*span*.25,shoulderY+span*.15]],stone[0],'#0c080b',true);
      for(let k=0;k<4;k++){
        const y=shoulderY+span*(1.45+k*.38),w=shoulderW*(.36-k*.035);
        shape([[hx+side*span*.18,y],[hx+side*w,y-span*.12],[hx+side*w*.96,y+span*.1],[hx+side*span*.2,y+span*.2]],stone[k%2?1:2],'#0c080b',true);
      }
    }
    for(let k=0;k<6;k++){
      const y=shoulderY+span*(.3+k*.42);
      shape([[hx-span*.16,y],[hx+span*.16,y],[hx+span*.12,y+span*.34],[hx-span*.12,y+span*.34]],stone[3],'#0c080b',true);
    }
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=fade*(.4+.2*Math.sin(game.time*1.8));
    ctx.strokeStyle='#ff6b55';
    ctx.lineWidth=Math.max(1,scale*.04);
    for(const side of [-1,1]){
      ctx.beginPath();
      ctx.moveTo(hx+side*span*.25,shoulderY+span*.4);
      ctx.lineTo(hx+side*span*.9,shoulderY+span*.7);
      ctx.lineTo(hx+side*span*.7,shoulderY+span*1.1);
      ctx.lineTo(hx+side*shoulderW*.33,shoulderY+span*1.4);
      ctx.stroke();
    }
    ctx.restore();
    const plate=span*.62;
    shape([[chest.x,chest.y-plate],[chest.x+plate,chest.y],[chest.x,chest.y+plate],[chest.x-plate,chest.y]],'#1d151a','#3b2a32',true);
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+Math.PI/4;
      shape([[chest.x+Math.cos(a)*plate*.95,chest.y+Math.sin(a)*plate*.95],[chest.x+Math.cos(a-.25)*plate*1.45,chest.y+Math.sin(a-.25)*plate*1.45],
        [chest.x+Math.cos(a)*plate*1.75,chest.y+Math.sin(a)*plate*1.75],[chest.x+Math.cos(a+.25)*plate*1.45,chest.y+Math.sin(a+.25)*plate*1.45]],stone[0],'#0c080b',true);
    }
    vein([[chest.x,chest.y-plate*1.6],[chest.x,shoulderY-span*.1]],.4);
    shape([[hx-span*.38,hy+headH*.38],[hx+span*.38,hy+headH*.38],[hx+span*.46,shoulderY+span*.2],[hx-span*.46,shoulderY+span*.2]],stone[1]);
    shape([[hx-headW*.5,hy-headH*.12],[hx-headW*.36,hy-headH*.52],[hx,hy-headH*.64],[hx+headW*.36,hy-headH*.52],[hx+headW*.5,hy-headH*.12],
      [hx+headW*.4,hy+headH*.36],[hx,hy+headH*.5],[hx-headW*.4,hy+headH*.36]],shade(hx,hy-headH*.6,hx,hy+headH*.5));
    for(const side of [-1,1]){
      shape([[hx+side*headW*.36,hy-headH*.46],[hx+side*headW*.78,hy-headH*.66],[hx+side*headW*.5,hy-headH*.28]],stone[0],undefined,true);
      shape([[hx+side*headW*.14,hy-headH*.6],[hx+side*headW*.22,hy-headH*.86],[hx+side*headW*.28,hy-headH*.55]],stone[1],undefined,true);
      const socket=side<0?left:right;
      ctx.beginPath();
      ctx.ellipse(socket.x,socket.y+breath,scale*1.62,scale*.98,side*.12,0,Math.PI*2);
      ctx.fillStyle='#0b070a';ctx.fill();
      ctx.strokeStyle='#3a2730';ctx.lineWidth=Math.max(1,scale*.05);ctx.stroke();
    }
    for(const side of [-1,1]){
      const socket=side<0?left:right;
      shape([[socket.x-scale*1.9,socket.y-scale*.55+breath],[socket.x-scale*.6,socket.y-scale*1.35+breath],[socket.x+scale*.9,socket.y-scale*1.3+breath],
        [socket.x+scale*1.95,socket.y-scale*.6+breath],[socket.x+scale*1.4,socket.y-scale*.85+breath],[socket.x-scale*1.3,socket.y-scale*.95+breath]],stone[0]);
      shape([[socket.x+side*scale*.6,socket.y+scale*1.0+breath],[socket.x+side*scale*1.9,socket.y+scale*.5+breath],[socket.x+side*scale*1.7,socket.y+scale*1.5+breath],
        [socket.x+side*scale*.8,socket.y+scale*1.65+breath]],stone[1]);
      for(const [mx,my,mr] of [[hx+side*headW*.3,hy-headH*.4,.5],[hx+side*headW*.42,hy+headH*.1,.35],[hx+side*shoulderW*.38,shoulderY-span*.1,.6]]){
        ctx.save();
        ctx.globalAlpha=fade*.55;
        const moss=ctx.createRadialGradient(mx,my,0,mx,my,scale*mr);
        moss.addColorStop(0,'#3a4626');moss.addColorStop(.7,'#262e18');moss.addColorStop(1,'#262e1800');
        ctx.fillStyle=moss;
        ctx.beginPath();ctx.ellipse(mx,my+breath,scale*mr*1.3,scale*mr*.7,0,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle='#4b6a2c';ctx.lineWidth=Math.max(1,scale*.03);
        for(let k=0;k<3;k++){
          const sway=quietFinale?.matches?0:Math.sin(game.time*1.3+k+mx)*scale*.08;
          ctx.beginPath();ctx.moveTo(mx+(k-1)*scale*mr*.6,my+breath);
          ctx.quadraticCurveTo(mx+(k-1)*scale*mr*.6+sway,my+scale*mr*1.2,mx+(k-1)*scale*mr*.5+sway*2,my+scale*mr*(1.8+k*.3));
          ctx.stroke();
        }
        ctx.restore();
      }
    }
    shape([[hx-headW*.36,hy-headH*.36+breath],[hx-headW*.12,hy-headH*.5+breath],[hx+headW*.12,hy-headH*.5+breath],[hx+headW*.36,hy-headH*.36+breath],
      [hx+headW*.3,hy-headH*.26+breath],[hx,hy-headH*.36+breath],[hx-headW*.3,hy-headH*.26+breath]],stone[2],'#0c080b',true);
    for(const side of [-1,1]){
      shape([[hx+side*headW*.44,hy-headH*.15+breath],[hx+side*headW*.5,hy+headH*.05+breath],[hx+side*headW*.44,hy+headH*.28+breath],[hx+side*headW*.36,hy+headH*.1+breath]],stone[3],'#0c080b',true);
      for(let k=0;k<3;k++){
        ctx.strokeStyle='#0c080b';ctx.lineWidth=Math.max(1,scale*.04);
        ctx.beginPath();ctx.moveTo(hx+side*headW*(.4+k*.02),hy-headH*.02+k*span*.12+breath);ctx.lineTo(hx+side*headW*(.47),hy+k*span*.12+breath);ctx.stroke();
      }
    }
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=fade*(.6+.3*Math.sin(game.time*2.2));
    ctx.strokeStyle='#ff6b55';ctx.lineWidth=Math.max(1,scale*.05);
    const rune=hy-headH*.43+breath;
    ctx.beginPath();ctx.moveTo(hx,rune-span*.12);ctx.lineTo(hx+span*.1,rune);ctx.lineTo(hx,rune+span*.12);ctx.lineTo(hx-span*.1,rune);ctx.closePath();ctx.stroke();
    ctx.beginPath();ctx.moveTo(hx,rune-span*.2);ctx.lineTo(hx,rune+span*.2);ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.strokeStyle='#0c080b';ctx.lineWidth=Math.max(1,scale*.035);ctx.globalAlpha=fade*.8;
    for(const [x0,y0,x1,y1,x2,y2] of [[-.28,-.1,-.2,.05,-.24,.2],[.3,-.18,.22,-.02,.27,.12],[-.1,.28,-.02,.36,-.08,.44],[.12,-.32,.18,-.24,.15,-.14]]){
      ctx.beginPath();ctx.moveTo(hx+headW*x0,hy+headH*y0+breath);ctx.lineTo(hx+headW*x1,hy+headH*y1+breath);ctx.lineTo(hx+headW*x2,hy+headH*y2+breath);ctx.stroke();
    }
    ctx.restore();
    const jawY=hy+headH*.36+breath;
    shape([[hx-headW*.28,jawY-span*.05],[hx+headW*.28,jawY-span*.05],[hx+headW*.22,jawY+span*.32],[hx,jawY+span*.42],[hx-headW*.22,jawY+span*.32]],stone[1]);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=fade*(.55+.25*Math.sin(game.time*2.6));
    ctx.strokeStyle='#ff6b55';
    ctx.lineWidth=Math.max(1,scale*.08);
    ctx.beginPath();
    for(let k=0;k<=8;k++){
      const x=hx-headW*.22+headW*.44*k/8,y=jawY+span*.08+(k%2?span*.05:-span*.02);
      k?ctx.lineTo(x,y):ctx.moveTo(x,y);
    }
    ctx.stroke();
    ctx.restore();
    vein([[hx,hy-headH*.62],[hx,hy-headH*.32]],.5);
    vein([[hx-headW*.42,hy-headH*.05],[hx-headW*.3,hy+headH*.2],[hx-headW*.36,hy+headH*.36]],.35);
    vein([[hx+headW*.4,hy-headH*.15],[hx+headW*.33,hy+headH*.12]],.35);
    ctx.save();
    ctx.globalAlpha=fade*.5;
    ctx.strokeStyle='#ff8a6e';
    ctx.lineWidth=Math.max(1,scale*.03);
    ctx.beginPath();ctx.arc(chest.x,chest.y,span*.9,0,Math.PI*2);ctx.stroke();
    ctx.font=Math.max(8,scale*.3)+'px monospace';ctx.fillStyle='#ff8a6e';ctx.textAlign='center';ctx.textBaseline='middle';
    for(let k=0;k<12;k++){
      const a=k/12*Math.PI*2+(quietFinale?.matches?0:game.time*.2);
      ctx.fillText('01<>/+=#%*~^'[k],chest.x+Math.cos(a)*span*1.05,chest.y+Math.sin(a)*span*1.05);
    }
    ctx.restore();
    ctx.font=Math.max(8,scale*.24)+'px monospace';
    ctx.fillStyle='#ff8c6e';
    for(let i=0;i<26;i++){
      const seed=(i*73)%97/97,angle=i*2.39;
      const x=hx+Math.cos(angle)*shoulderW*.45*seed,y=shoulderY+span*(.3+seed*2.6);
      ctx.globalAlpha=fade*(.18+.2*Math.sin(game.time*1.7+i));
      ctx.fillText('01<>/+='[i%7],x,y);
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha=fade*.96;
    for(const draw of arms) draw();
    ctx.restore();
  }

  drawHandGlow(ctx,x,y,scale){
    const radius=scale*1.85;
    const light=ctx.createRadialGradient(x,y,0,x,y,radius);
    light.addColorStop(0,'#ffd58288');
    light.addColorStop(1,'#ffd58200');
    ctx.fillStyle=light;
    ctx.fillRect(x-radius,y-radius,radius*2,radius*2);
  }

  drawVoid(){
    if(!this.covers()) return;
    const {game}=this,r=game.sceneRenderer,{ctx,width,height}=r;
    const fade=this.stage==='rise'?clamp((this.riseAge()-.4)/1.6,0,1):this.stage==='fade'?1-clamp(this.age/fadeTime,0,1):1;
    if(fade<=0) return;
    ctx.save();
    ctx.globalAlpha=fade*.97;
    const [cx,cy]=r.project(game.player.x,game.player.y,this.floor);
    const wash=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(width,height)*.8);
    wash.addColorStop(0,'#1b1218');
    wash.addColorStop(1,'#050407');
    ctx.fillStyle=wash;
    ctx.fillRect(0,0,width,height);
    const [west,north,east,south]=game.world.arena()?.bounds??[-2.25,-6.94,11.65,5.75];
    ctx.lineWidth=Math.max(.6,r.scale*.012);
    for(let x=Math.ceil(west);x<=east;x++){
      ctx.strokeStyle=x%3?'#3a222b66':'#6a344088';
      ctx.beginPath();ctx.moveTo(...r.project(x,north,this.floor));ctx.lineTo(...r.project(x,south,this.floor));ctx.stroke();
    }
    for(let y=Math.ceil(north);y<=south;y++){
      ctx.strokeStyle=y%3?'#3a222b66':'#6a344088';
      ctx.beginPath();ctx.moveTo(...r.project(west,y,this.floor));ctx.lineTo(...r.project(east,y,this.floor));ctx.stroke();
    }
    ctx.strokeStyle='#d36f6a';
    ctx.lineWidth=Math.max(1,r.scale*.03);
    ctx.globalAlpha=fade*.7;
    ctx.beginPath();
    for(const [x,y] of [[west,north],[east,north],[east,south],[west,south],[west,north]]) ctx.lineTo(...r.project(x,y,this.floor));
    ctx.stroke();
    ctx.restore();
  }

  drawLasers(){
    if(!this.covers()) return;
    const {game}=this,r=game.sceneRenderer,{ctx}=r;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const laser of this.lasers){
      const progress=clamp(laser.age/laser.charge,0,1);
      const {x,y}=laser.source;
      const c=Math.cos(laser.angle),s=Math.sin(laser.angle);
      const [ax,ay]=r.project(x,y,this.floor+.05),[bx,by]=r.project(x+c*laserLength,y+s*laserLength,this.floor+.05);
      const [px,py]=r.project(x+s*laserWidth,y-c*laserWidth,this.floor+.05);
      const half=Math.hypot(px-ax,py-ay);
      const nx=-(by-ay),ny=bx-ax,span=Math.hypot(nx,ny)||1;
      ctx.globalAlpha=.16+progress*.22;
      ctx.fillStyle='#ff7a5a';
      ctx.beginPath();
      ctx.moveTo(ax+nx/span*half,ay+ny/span*half);
      ctx.lineTo(bx+nx/span*half,by+ny/span*half);
      ctx.lineTo(bx-nx/span*half,by-ny/span*half);
      ctx.lineTo(ax-nx/span*half,ay-ny/span*half);
      ctx.fill();
      ctx.globalAlpha=.4+progress*.5;
      ctx.strokeStyle='#ffd0b0';
      ctx.lineWidth=1;
      const [sx,sy]=this.sourcePoint(laser.source);
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();
    }
    for(const beam of this.beams){
      const fade=1-beam.age/.32;
      const c=Math.cos(beam.angle),s=Math.sin(beam.angle);
      const source=this.parts().find(part=>Math.abs(part.x-beam.x)<.01 && Math.abs(part.y-beam.y)<.01);
      const [sx,sy]=source?this.sourcePoint(source):r.project(beam.x,beam.y,this.floor+hoverHeight);
      const [bx,by]=r.project(beam.x+c*laserLength,beam.y+s*laserLength,this.floor+.3);
      for(const [width,color,alpha] of [[r.scale*.42,'#ff5a46',.45],[r.scale*.2,'#ffb08a',.8],[r.scale*.07,'#fff3e6',1]]){
        ctx.globalAlpha=fade*alpha;
        ctx.strokeStyle=color;
        ctx.lineWidth=Math.max(1,width);
        ctx.lineCap='round';
        ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(bx,by);ctx.stroke();
      }
    }
    ctx.restore();
  }

  sourcePoint(part){
    const eye=this.screenEye(part.eyeFinale);
    const gaze=this.gaze(eye);
    return [eye.x+gaze.x*eye.r*.43,eye.y+gaze.y*eye.r*.12];
  }

  gaze(eye){
    const {game}=this,r=game.sceneRenderer;
    const [px,py]=r.project(game.player.x,game.player.y,game.player.elevation+.85);
    return {x:clamp((px-eye.x)/Math.max(1,eye.r*3.25),-.95,.95),y:clamp((py-eye.y)/Math.max(1,eye.r*2.35),-.8,.8)};
  }

  drawEyes(){
    if(!this.covers()) return;
    const {game}=this,r=game.sceneRenderer,{ctx}=r;
    const fading=this.stage==='fade'?1-clamp(this.age/fadeTime,0,1):1;
    this.drawSweep();
    for(const burst of this.bursts){
      if(!handIds[burst.id]) continue;
      const t=burst.age/1.1;
      const count=quietFinale?.matches?5:12;
      ctx.save();
      ctx.globalAlpha=1-t;
      for(let i=0;i<count;i++){
        const angle=i*2.39;
        const spread=t*(.48+i*.13);
        const [x,y]=r.project(burst.x+Math.cos(angle)*spread,burst.y+Math.sin(angle)*spread,
          this.floor+.5+Math.sin(Math.PI*t)*(.3+(i%3)*.33));
        const size=Math.max(2,r.scale*(.075+(i%3)*.04));
        ctx.fillStyle=i%3?'#8f7066':'#f39763';
        r.polygon([[x-size,y],[x,y-size],[x+size,y+.2*size],[x,y+.6*size]],ctx.fillStyle);
      }
      ctx.restore();
    }
    const living=new Map(this.parts().map(part=>[part.eyeFinale,part]));
    for(const id of ['left','right','core']){
      const part=living.get(id);
      const burst=this.bursts.find(entry=>entry.id===id);
      const dormant=id!=='core' && this.stage==='fight' && this.phase==='hands';
      if(!part && !burst && !dormant && !(this.stage==='rise' && id!=='core')) continue;
      const eye=this.screenEye(id);
      const charging=this.lasers.find(laser=>laser.source===part);
      const focus=charging?clamp(charging.age/charging.charge,0,1):0;
      const closing=burst?clamp(burst.age/.7,0,1):0;
      const sleeping=part && id!=='core' && this.stage==='fight' && !part.opened && !charging?.35:0;
      const shutter=Math.max(1-eye.open,closing,sleeping,dormant?.82:0);
      const gaze=this.gaze(eye);
      const bob=quietFinale?.matches?0:Math.sin(game.time*1.7+(id==='right'?2:0))*eye.r*.05;
      if(part?.opened>0 || id==='core' && part){
        const glow=ctx.createRadialGradient(eye.x,eye.y+bob,0,eye.x,eye.y+bob,eye.r*1.3);
        glow.addColorStop(0,id==='core'?'#ffc42dbb':'#ffcf7a44');
        glow.addColorStop(1,'#00000000');
        ctx.save();
        ctx.globalCompositeOperation='lighter';
        ctx.globalAlpha=fading;
        ctx.fillStyle=glow;
        ctx.fillRect(eye.x-eye.r*1.3,eye.y+bob-eye.r*1.3,eye.r*2.6,eye.r*2.6);
        ctx.restore();
      }
      if(id==='core' && this.game.colossusCore && !quietFinale?.matches){
        ctx.save();
        ctx.globalAlpha=fading;
        this.game.colossusCore(ctx,eye.x,eye.y,eye.r*1.35,game.time);
        ctx.restore();
      }else if(id==='core'){
        ctx.save();
        ctx.globalAlpha=fading;
        const radius=eye.r*.76;
        const gradient=ctx.createRadialGradient(eye.x,eye.y,0,eye.x,eye.y,radius);
        gradient.addColorStop(0,'#fffce0');
        gradient.addColorStop(.52,'#ffe184');
        gradient.addColorStop(1,'#da821d');
        ctx.fillStyle=gradient;
        ctx.strokeStyle='#ffdc8a';
        ctx.lineWidth=Math.max(2,r.scale*.044);
        ctx.beginPath();
        for(let i=0;i<6;i++){
          const a=Math.PI*(i/3-.5);
          ctx.lineTo(eye.x+Math.cos(a)*radius*.83,eye.y+Math.sin(a)*radius);
        }
        ctx.closePath();ctx.fill();ctx.stroke();
        ctx.restore();
      }else paintEye(ctx,eye.x,eye.y+bob,eye.r,gaze.x,gaze.y,{focus,shutter,alpha:fading*(burst?1-clamp((burst.age-.5)/.6,0,1):1),
        flash:part?.flash?part.flash*3:0});
      if(part?.opened>0){
        ctx.save();
        ctx.globalAlpha=fading*clamp(part.opened,0,1);
        ctx.strokeStyle='#ffe2a0';
        ctx.lineWidth=Math.max(1,r.scale*.03);
        ctx.setLineDash([r.scale*.12,r.scale*.08]);
        ctx.beginPath();
        ctx.ellipse(...r.project(part.x,part.y,this.floor+.03),r.scale*.75,r.scale*.38,0,0,Math.PI*2);
        ctx.stroke();
        ctx.restore();
      }
      if(part){
        ctx.save();
        ctx.globalAlpha=fading*.5;
        ctx.strokeStyle=id==='core'?'#ff8a72':'#c98a7a';
        ctx.lineWidth=Math.max(1,r.scale*.015);
        ctx.beginPath();
        ctx.moveTo(eye.x,eye.y+bob+eye.r*.3);
        ctx.lineTo(...r.project(part.x,part.y,this.floor+.05));
        ctx.stroke();
        ctx.restore();
      }
    }
  }
}

