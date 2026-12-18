import { mapLimit } from "../../config/data.js";
import { clamp, distance, facing } from "../../core/math.js";
import { drawStoneShard, shardHeight } from "../../world/debris-art.js";

const gazeCharge=1.08;
const gazeWidth=.60;
const sealCharge=.86;
const sealRadius=.91;
const fissureLimit=4;
const sanctuaryRadius=6.9;
const shelterRadius=1.38;
const shelterFootprint=Array.from({length:23},(_,i)=>(i-11)*.14).flatMap(x=>
  Array.from({length:23},(_,i)=>(i-11)*.14).filter(y=>Math.hypot(x,y)<=shelterRadius+.13).map(y=>({x,y})));
const eyeMarks='01<>/+=';
const faultStone=['#a38b7d','#726063','#40343e'];
const gentleEyeMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
export const sanctumEyeAnchor={x:-9.85,y:-.18,z:1.26,radius:4.35};

export class EyeEncounter {
  constructor(game){
    this.game=game;
    this.reset();
  }

  reset(){
    this.fissures=[];
    this.death=null;
    this.cancel();
  }

  defeat(keeper){
    this.cancel();
    this.death={x:keeper.x,y:keeper.y,z:keeper.elevation,age:0};
    this.game.audio.play('eyeFall');
  }

  drawDeath(){
    const {game,death}=this;
    if(game.area().id!=='heart' || !death || death.age>1.65) return;
    const r=game.sceneRenderer,{ctx,scale}=r;
    const {x,y,z,age}=death;
    const fade=1-clamp(age/1.65,0,1);
    ctx.save();
    r.lighting.groundGlow(x,y,z+.04,1.9+age*.68,'#e99863',fade*.44,0,.5);
    ctx.font=Math.max(7,scale*.21)+'px monospace';
    const still=gentleEyeMotion?.matches;
    for(let i=0;i<16;i++){
      const a=i/16*Math.PI*2;
      const d=.12+(still?.21:age*(.66+i%5*.24));
      const h=still?.15:shardHeight(age,.62+i%4*.19,1.13+i%4*.31,11,1.37);
      ctx.globalAlpha=fade*(.68+i%3*.15);
      drawStoneShard(r,x+Math.cos(a)*d,y+Math.sin(a)*d,z+h+.092,.11+i%4*.036,
        a+(still?0:age*4.8),still?.4:age*6,faultStone);
      if(i%2===0 && !still){
        ctx.fillStyle='#ffb489';
        ctx.fillText(eyeMarks[i%eyeMarks.length],...r.project(x+Math.cos(a)*d*.81,y+Math.sin(a)*d*.81,z+h+.39));
      }
    }
    ctx.restore();
  }

  cancel(){
    this.tell=null;
    this.sealBurst=null;
    this.sanctuaryBurst=null;
    this.sanctuaryTurn=0;
    this.lastKind=null;
    this.delay=.65;
  }

  crossesFissure(x,y){
    return this.fissures.some(fault=>this.nearFault(fault,x,y,.39));
  }

  nearFault(fault,x,y,width){
    const {points}=fault;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      const dx=b.x-a.x,dy=b.y-a.y;
      const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
      if(Math.hypot(x-a.x-t*dx,y-a.y-t*dy)<=width) return true;
    }
    return false;
  }

  update(dt){
    const {game}=this;
    if(game.area().id!=='heart') return;
    for(const fault of this.fissures) fault.age=Math.min(fault.age+dt,12);
    if(this.sealBurst){
      this.sealBurst.age+=dt;
      if(this.sealBurst.age>.59) this.sealBurst=null;
    }
    if(this.sanctuaryBurst){
      this.sanctuaryBurst.age+=dt;
      if(this.sanctuaryBurst.age>.30) this.sanctuaryBurst=null;
    }
    const keeper=game.foes.find(foe=>foe.bossId==='eye-keeper' && !foe.eyeFinale && game.world.sameCombatSpace(foe));
    if(!keeper?.phaseTwo || !keeper.hp){
      if(this.tell) this.cancel();
      return;
    }
    if(this.tell){
      const fault=this.tell;
      fault.age+=dt;
      if(fault.age<fault.charge) return;
      if(fault.kind==='sanctuary'){
        this.releaseSanctuary(keeper,fault);
        return;
      }
      this.tell=null;
      fault.age=0;
      const sealed=fault.kind==='seal';
      if(sealed) this.sealBurst=fault;
      else this.fissures.push(fault);
      this.delay=keeper.phaseThree?1.98:3.2;
      keeper.opening=.88;
      game.audio.play(sealed?'eyeSeal':'eyeFracture');
      const {combat}=game;
      for(const victim of combat.defenders()){
        const struck=sealed?fault.centers.some(center=>distance(victim,center)<=sealRadius):
          this.nearFault(fault,victim.x,victim.y,gazeWidth);
        if(struck)
          combat.enemyHit(victim,sealed?32:34,'#ffb399',facing(victim,keeper),sealed?'Augensiegel':'Lichtspalt des Auges');
      }
      return;
    }
    const full=this.fissures.length>=fissureLimit;
    if((full && !keeper.phaseThree) || distance(keeper,game.player)>7.1) return;
    this.delay-=dt;
    if(this.delay>0 || keeper.stagger>0 || keeper.windup>0) return;
    const target={x:game.player.x,y:game.player.y};
    const index=this.fissures.length;
    const direction=facing(sanctumEyeAnchor,target)+(index%2?.61:-.58);
    const c=Math.cos(direction),s=Math.sin(direction);
    if(keeper.phaseThree && this.lastKind==='seal'){
      const [west,north,east,south]=game.world.arena().bounds;
      const center={x:clamp(keeper.x,west+3.9,east-3.9),y:clamp(keeper.y,north+3.9,south-3.9)};
      const angle=Math.PI*(.17+.28*this.sanctuaryTurn++);
      if(this.setSanctuary(center,angle,0)){
        this.lastKind='sanctuary';
        game.ui.notify('Der Blick wandert · Grüne Kreise schützen dich');
        return;
      }
    }
    if(keeper.phaseThree && (this.lastKind!=='seal' || full)){
      const centers=[target];
      for(const side of [-1,1]){
        const x=target.x-c*.54-s*side*1.52;
        const y=target.y-s*.54+c*side*1.52;
        if(Math.abs(x)<mapLimit && Math.abs(y)<mapLimit && !game.world.blocked(x,y)) centers.push({x,y});
      }
      this.tell={kind:'seal',target,centers,charge:sealCharge,age:0};
      this.lastKind='seal';
      keeper.recovery=Math.max(keeper.recovery,.38);
      game.audio.play('eyeSealLock');
      return;
    }
    const points=Array.from({length:13},(_,i)=>{
      const along=(i-6)*.69;
      const bend=Math.sin(i*2.15+index)*Math.sin(i*Math.PI/12)*.19;
      return {
        x:clamp(target.x+c*along-s*bend,-mapLimit,mapLimit),
        y:clamp(target.y+s*along+c*bend,-mapLimit,mapLimit)
      };
    });
    this.tell={kind:'fault',target,points,c,s,index,charge:keeper.phaseThree?.91:gazeCharge,age:0};
    this.lastKind='fault';
    keeper.recovery=Math.max(keeper.recovery,.5);
    game.audio.play('eyeLock');
  }

  setSanctuary(center,angle,beat,previous=[]){
    const {game}=this,{world}=game;
    const charge=beat?1.30:1.41;
    const point=(direction,radius)=>({x:center.x+Math.cos(direction)*radius,y:center.y+Math.sin(direction)*radius});
    const open=({x,y})=>world.insideArena({x,y}) && !world.blocked(x,y);
    const clear=spot=>shelterFootprint.every(({x,y})=>open({x:spot.x+x,y:spot.y+y}));
    const reachable=(from,to)=>{
      const gap=distance(from,to);
      const steps=Math.max(1,Math.ceil((gap-.76)/.19));
      const length=Math.max(0,gap-.76);
      let walked=0;
      for(let i=1;i<=steps;i++){
        const t=gap?length/gap*i/steps:0;
        const x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t;
        if(!open({x,y})) return false;
        walked+=length/steps/(this.crossesFissure(x,y)?.51:1);
      }
      return walked<=4.05*(charge-.14);
    };
    const pairWorks=pair=>!previous.length || previous.every(from=>pair.some(to=>reachable(from,to))) &&
      pair.every(to=>previous.some(from=>reachable(from,to)));
    let shelters;
    const variants=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6];
    for(const step of variants){
      for(const radius of [3.08,2.55,3.55,4.0]){
        const direction=angle+step*Math.PI/24;
        const pair=[point(direction+Math.PI,radius),point(direction,radius)];
        if(pair.every(clear) && pairWorks(pair) && previous.every(from=>pair.every(to=>distance(from,to)>1.65))){
          shelters=pair;
          break;
        }
      }
      if(shelters) break;
    }
    if(!shelters){
      const choices=variants.flatMap(step=>[3.08,2.55,3.55,4.0].flatMap(radius=>
        [point(angle+step*Math.PI/12,radius),point(angle+step*Math.PI/12+Math.PI,radius)]))
        .filter(spot=>clear(spot) && previous.every(from=>distance(from,spot)>1.65));
      for(const first of choices){
        const second=choices.find(spot=>distance(first,spot)>2*shelterRadius && pairWorks([first,spot]));
        if(second){shelters=[first,second];break;}
      }
    }
    if(!shelters && previous.length) shelters=previous;
    if(!shelters) return false;
    this.tell={kind:'sanctuary',target:center,angle,beat,shelters,charge,age:0};
    game.audio.play(beat?'eyeShelterShift':'eyeShelter');
    return true;
  }

  releaseSanctuary(keeper,attack){
    const {game}=this,{combat}=game;
    this.sanctuaryBurst={...attack,age:0};
    for(const victim of combat.defenders()){
      if(distance(attack.target,victim)<=sanctuaryRadius &&
         !attack.shelters.some(shelter=>distance(shelter,victim)<=shelterRadius))
        combat.enemyHit(victim,35,'#eb9ddb',facing(victim,keeper),'Wandernder Blick');
    }
    game.audio.play('eyeShelterBurst');
    if(attack.beat===0){
      this.setSanctuary(attack.target,attack.angle+Math.PI/2,1,attack.shelters);
      return;
    }
    this.tell=null;
    this.delay=2.15;
    keeper.opening=1.34;
    keeper.recovery=Math.max(keeper.recovery,1.10);
    game.ui.notify('Das Auge schließt sich · Jetzt kontern');
  }

  drawGround(){
    const {game}=this;
    if(game.area().id!=='heart') return;
    const r=game.sceneRenderer;
    const {ctx,scale}=r;
    const project=(fault,p,offset=0,height=.035)=>{
      const x=p.x-offset*fault.s,y=p.y+offset*fault.c;
      return r.project(x,y,game.world.groundHeight(x,y)+height);
    };
    const stroke=(points,color,width,alpha)=>{
      ctx.beginPath();
      points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.strokeStyle=color;
      ctx.lineWidth=width;
      ctx.globalAlpha=alpha;
      ctx.stroke();
    };
    ctx.save();
    ctx.lineJoin='round';
    ctx.lineCap='round';
    const pressure=game.backgroundEye.pressure();
    for(const fault of this.fissures){
      const fresh=pressure*(1-clamp(fault.age/.72,0,1));
      const gap=i=>{
        const fromCenter=Math.abs(i-6);
        const open=clamp((fault.age-fromCenter*.016)/.19,0,1);
        const taper=1-fromCenter*.13;
        return (.24+.24*Math.abs(Math.sin(i*2.4+fault.index)))*taper*(.12+.88*open);
      };
      const north=fault.points.map((p,i)=>project(fault,p,gap(i),.04+gap(i)*.08));
      const south=fault.points.map((p,i)=>project(fault,p,-gap(i)*(.80+.19*Math.sin(i*4.31)),.035+gap(i)*.13));
      const depth=fault.points.map((p,i)=>project(fault,p,0,-gap(i)*.53));
      for(let start=0;start<12;start+=3){
        const middle=fault.points[start+1];
        const seen=r.worldReveal.visibility(middle.x,middle.y);
        if(seen<.025) continue;
        const a=north.slice(start,start+4),b=south.slice(start,start+4);
        const inside=depth.slice(start,start+4);
        const ember=fresh*clamp((fault.age-Math.abs(start+1-6)*.016)/.11,0,1);
        if(ember>.03){
          const across=Math.atan2(a[3][1]-a[0][1],a[3][0]-a[0][0]);
          ctx.globalAlpha=seen;
          const ground=game.world.groundHeight(middle.x,middle.y);
          r.lighting.groundGlow(middle.x,middle.y,ground+.024,1.22,'#dd7650',ember*.22,across,.60);
        }
        ctx.globalAlpha=seen;
        r.polygon([...a,...b.slice().reverse()],'#251b21');
        ctx.save();
        ctx.clip();
        for(let i=0;i<3;i++){
          r.polygon([a[i],a[i+1],inside[i+1],inside[i]],i%2?'#604243':'#583b39');
          r.polygon([inside[i],inside[i+1],b[i+1],b[i]],i%2?'#493035':'#38272e');
        }
        stroke(inside,ember>.10?'#dd7952':'#583236',Math.max(1.25,scale*.056),seen*(.59+.40*ember));
        stroke(inside,'#ffb284',.9,seen*ember*.92);
        ctx.restore();
        stroke(a,'#a18c81',1.25,seen*(.56+.21*ember));
        stroke(b,'#574146',1.45,seen*.78);
      }
      for(let i=1;i<fault.points.length-1;i+=2){
        const p=fault.points[i];
        const seen=r.worldReveal.visibility(p.x,p.y);
        if(seen<.025) continue;
        const sign=i%4===1?1:-1;
        const tip={x:p.x-fault.s*sign*.53+fault.c*.26,y:p.y+fault.c*sign*.53+fault.s*.26};
        const split=[project(fault,p),project(fault,p,sign*.29),project(fault,tip)];
        stroke(split,'#332831',Math.max(1,scale*.037),seen*.88);
        const [tx,ty]=project(fault,tip,0,.03);
        ctx.globalAlpha=seen*.7;
        r.polygon([[tx-2,ty],[tx+2,ty-1],[tx+4,ty+1],[tx+1,ty+2]],'#74635f');
      }
    }
    const fault=this.tell;
    if(fault?.kind==='fault'){
      const progress=clamp(fault.age/fault.charge,0,1);
      const left=fault.points.map(p=>project(fault,p,gazeWidth));
      const right=fault.points.map(p=>project(fault,p,-gazeWidth));
      ctx.globalAlpha=.12+progress*.22;
      r.polygon([...left,...right.slice().reverse()],'#bd6551');
      ctx.globalAlpha=.85;
      r.threatStroke('#ffccaf',Math.max(1.35,scale*.030));
      stroke(left,'#db9478',1.2,.37+progress*.48);
      stroke(right,'#db9478',1.2,.37+progress*.48);
      const center=fault.points.map(p=>project(fault,p));
      stroke(center,'#d46649',Math.max(2,scale*.12),.20+progress*.4);
      stroke(center,'#ffe0b9',1,.35+progress*.50);
      for(let i=1;i<fault.points.length-1;i+=2){
        const p=fault.points[i];
        const a=project(fault,p,-.40),b=project(fault,p,.40);
        stroke([a,b],'#e7b190',1,.21+progress*.36);
      }
      const [x,y]=project(fault,fault.target,0,.06);
      ctx.globalAlpha=.68+progress*.29;
      ctx.strokeStyle='#ffdfb6';
      ctx.lineWidth=1.2;
      ctx.beginPath();
      ctx.ellipse(x,y,scale*(.52-progress*.18),scale*(.29-progress*.10),0,0,Math.PI*2);
      r.threatStroke('#ffccaf',ctx.lineWidth);
    }
    ctx.restore();
    if(this.sealBurst) this.drawSeals(this.sealBurst,true);
    if(fault?.kind==='seal') this.drawSeals(fault,false);
    if(this.sanctuaryBurst) this.drawSanctuary(this.sanctuaryBurst,true);
    if(fault?.kind==='sanctuary') this.drawSanctuary(fault,false);
  }

  drawSanctuary(attack,released){
    const {game}=this,{world,sceneRenderer:r}=game,{ctx,scale}=r;
    const charge=clamp(attack.age/attack.charge,0,1);
    const alpha=released?1-attack.age/.30:1;
    const at=(x,y)=>r.project(x,y,world.groundHeight(x,y)+.048);
    const loop=(center,radius)=>{
      for(let i=0;i<42;i++){
        const theta=i*Math.PI/21;
        const p=at(center.x+Math.cos(theta)*radius,center.y+Math.sin(theta)*radius);
        if(i) ctx.lineTo(...p);else ctx.moveTo(...p);
      }
      ctx.closePath();
    };
    ctx.save();
    ctx.beginPath();
    loop(attack.target,sanctuaryRadius);
    for(const shelter of attack.shelters) loop(shelter,shelterRadius);
    ctx.fillStyle=released?'#c86d9b':'#984d80';
    ctx.globalAlpha=alpha*(released?.47:.18+charge*.19);
    ctx.fill('evenodd');
    if(!released){
      ctx.globalAlpha=.74;
      ctx.beginPath();
      loop(attack.target,sanctuaryRadius);
      r.threatStroke('#eab1cb',Math.max(1,scale*.036));
      for(const shelter of attack.shelters){
        ctx.beginPath();
        loop(shelter,shelterRadius);
        ctx.globalAlpha=.46;
        ctx.fillStyle='#387c71';
        ctx.fill();
        ctx.globalAlpha=1;
        r.threatStroke('#c1ffdb',Math.max(1.7,scale*.047));
      }
    }
    ctx.restore();
  }

  drawShelterLabels(){
    if(this.tell?.kind!=='sanctuary') return;
    const {game}=this,{world,sceneRenderer:r}=game,{display:ctx}=r;
    ctx.save();
    ctx.font='650 11px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    for(const {x,y} of this.tell.shelters){
      const [px,py]=r.project(x,y,world.groundHeight(x,y)+.095);
      ctx.fillStyle='#17322e';
      ctx.fillRect(px-25,py-8,50,16);
      ctx.fillStyle='#c9ffe3';
      ctx.fillText('SICHER',px,py);
    }
    ctx.restore();
  }

  drawSeals(seal,released){
    const {game}=this;
    const r=game.sceneRenderer,{ctx,scale}=r;
    const ramp=clamp(released?1-seal.age/.59:seal.age/seal.charge,0,1);
    const still=gentleEyeMotion?.matches;
    ctx.save();
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font=Math.max(6,scale*.19)+'px monospace';
    for(const [index,center] of seal.centers.entries()){
      const ground=game.world.groundHeight(center.x,center.y);
      const at=(angle,reach,z=.035)=>{
        const x=center.x+Math.cos(angle)*reach,y=center.y+Math.sin(angle)*reach;
        return r.project(x,y,game.world.groundHeight(x,y)+z);
      };
      const rim=Array.from({length:28},(_,i)=>at(i*Math.PI/14,sealRadius));
      ctx.globalAlpha=released?ramp*.44:.17+ramp*.19;
      r.polygon(rim,released?'#b86a3d':'#ac724b');
      ctx.globalAlpha=released?ramp*.86:.50+.40*ramp;
      ctx.strokeStyle=released?'#ffcd9b':'#eec18f';
      ctx.lineWidth=Math.max(.85,scale*.031);
      if(released) ctx.stroke();
      else r.threatStroke('#ffccaf',ctx.lineWidth);
      ctx.globalAlpha=1;
      r.lighting.groundGlow(center.x,center.y,ground+.036,1.12,'#dc7a43',released?.56*ramp:.13+ramp*.19);
      ctx.fillStyle=released?'#ffe3bd':'#e8c595';
      for(let i=0;i<12;i++){
        const a=i/12*Math.PI*2;
        const rise=released&&!still?.06+(1-ramp)*.46:.06;
        ctx.globalAlpha=(released?ramp:.32+ramp*.52)*(i%3===0?1:.70);
        ctx.fillText(eyeMarks[(i+index*2)%eyeMarks.length],...at(a,sealRadius*.91,rise));
      }
      ctx.fillStyle='#ffdfb4';
      ctx.font='600 '+Math.max(7,scale*.26)+'px monospace';
      ctx.globalAlpha=released?ramp*.93:.64+.33*ramp;
      ctx.fillText(index===0?'<0>':'+',...r.project(center.x,center.y,ground+.064));
      ctx.font=Math.max(6,scale*.19)+'px monospace';
    }
    ctx.restore();
  }

  drawDebris(){
    const {game}=this;
    if(game.area().id!=='heart' || gentleEyeMotion?.matches) return;
    const r=game.sceneRenderer;
    const {ctx,scale}=r;
    ctx.save();
    for(const fault of this.fissures){
      if(fault.age>1.2) continue;
      for(let i=1;i<12;i++){
        const t=fault.age-Math.abs(i-6)*.014;
        if(t<=0) continue;
        const p=fault.points[i];
        const side=i%2?1:-1;
        const seen=r.worldReveal.visibility(p.x,p.y);
        if(seen<.02) continue;
        const drift=t*(.63+i%4*.18)*side;
        const x=p.x-fault.s*drift+fault.c*t*.23,y=p.y+fault.c*drift+fault.s*t*.23;
        const dustAlpha=clamp(t/.13,0,1)*(1-clamp(t/1.2,0,1))**2;
        const ground=game.world.groundHeight(x,y);
        const [px,py]=r.project(x,y,ground+.10+t*(.49+i%3*.07));
        const radius=Math.max(2,scale*(.15+t*.31));
        const dust=ctx.createRadialGradient(px,py,0,px,py,radius);
        dust.addColorStop(0,i%3?'#b59a83aa':'#d0a68d98');
        dust.addColorStop(1,'#b59a8300');
        ctx.globalAlpha=seen*dustAlpha*.54;
        ctx.fillStyle=dust;
        ctx.fillRect(px-radius,py-radius,radius*2,radius*2);
        if(t<.78){
          const height=shardHeight(t,.07,2.4+i%4*.58,12,1.15);
          const size=.092+i%3*.036;
          ctx.globalAlpha=seen*clamp((.78-t)/.21,0,1);
          drawStoneShard(r,x,y,ground+size*.5+height,size,i+t*9,t*(i%2?10:-8),faultStone);
          ctx.globalAlpha*=.82;
          if(i%3===0 && t<.51){
            ctx.fillStyle='#ffae7a';
            ctx.font=Math.max(7,scale*.17)+'px monospace';
            ctx.fillText(eyeMarks[i%eyeMarks.length],px,py);
          }
        }
      }
    }
    ctx.restore();
  }

  drawGaze(){
    const {game}=this;
    if(game.area().id!=='heart') return;
    const fault=this.tell||this.sealBurst||this.fissures.at(-1);
    if(!fault || !this.tell && fault.age>.21) return;
    const r=game.sceneRenderer;
    const {ctx}=r;
    const eye=game.backgroundEye.eyeGeometry();
    const target=fault.target;
    const [x,y]=r.project(target.x,target.y,game.world.groundHeight(target.x,target.y)+.12);
    const progress=this.tell?clamp(fault.age/fault.charge,0,1):1-fault.age/.21;
    const sourceX=eye.x+game.backgroundEye.gaze.x*eye.r*.43;
    const sourceY=eye.y+game.backgroundEye.gaze.y*eye.r*.12;
    ctx.save();
    const ray=ctx.createLinearGradient(sourceX,sourceY,x,y);
    ray.addColorStop(0,'#ff916a18');
    ray.addColorStop(1,'#ffd3b3');
    ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=this.tell?.19+progress*.17:progress*.61;
    if(!gentleEyeMotion?.matches){
      const span=Math.hypot(x-sourceX,y-sourceY)||1;
      const nx=(sourceY-y)/span,ny=(x-sourceX)/span;
      const width=1+progress*r.scale*.11;
      ctx.fillStyle=ray;
      ctx.beginPath();
      ctx.moveTo(sourceX+nx,sourceY+ny);
      ctx.lineTo(x+nx*width,y+ny*width);
      ctx.lineTo(x-nx*width,y-ny*width);
      ctx.lineTo(sourceX-nx,sourceY-ny);
      ctx.fill();
    }
    ctx.strokeStyle=ray;
    ctx.lineWidth=this.tell?1:1.75;
    ctx.beginPath();
    ctx.moveTo(sourceX,sourceY);
    ctx.lineTo(x,y);
    ctx.stroke();
    ctx.restore();
  }
}
