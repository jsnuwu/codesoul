import { abilitySpecs } from "../config/data.js";
import { clamp } from "../core/math.js";

const riftMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const riftMarks='01[]<>#=/:';

function traceRift(ctx,points,color,width,alpha){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.globalAlpha=alpha;
  ctx.stroke();
}

export function drawRiftPath(game){
  const {riftCast,riftWake}=game.combat;
  const effect=riftCast??riftWake;
  if(!effect) return;
  const {sceneRenderer:r,world}=game,{ctx,scale}=r;
  const {x,y}=riftCast?game.player:effect;
  const {angle,age}=effect;
  const spec=abilitySpecs.rift;
  const still=riftMotion?.matches;
  const strength=.20+.80*game.profile.effectStrength/100;
  const q=riftCast?clamp(age/spec.charge,0,1):clamp(age/spec.sweep,0,1);
  const energy=(riftCast?Math.sin(q*Math.PI*.72):clamp(1-age/spec.linger,0,1))*strength;
  const at=(a,dist,z=0)=>{
    const u=x+Math.cos(a)*dist,v=y+Math.sin(a)*dist;
    return r.project(u,v,world.groundHeight(u,v)+z);
  };
  ctx.save();
  ctx.lineCap='round';
  ctx.lineJoin='round';
  ctx.globalCompositeOperation='lighter';
  if(riftCast){
    const dist=.55+q*.5;
    for(let i=0;i<8;i++){
      const a=angle+i*Math.PI/4+(still?0:q*.26);
      traceRift(ctx,[at(a-.13,dist-.11,.042),at(a,dist+.13,.049),at(a+.13,dist-.11,.042)],
        '#ed905b',Math.max(1,scale*.039),energy*(.44+i%3*.15));
    }
  }else{
    for(let lane=0;lane<3;lane++){
      const travel=clamp((age-lane*.09)/spec.sweep,0,1);
      const dist=effect.radius*travel;
      if(dist<.09 || (dist>14 && travel>.95)) continue;
      const points=Array.from({length:73},(_,i)=>{
        const a=angle+i/72*Math.PI*2;
        const kink=still?0:Math.sin(i*1.52+lane*2)*.074*dist;
        return at(a,dist+kink,.047);
      });
      const strength=energy*(1-lane*.23)*(still?.52:.83);
      traceRift(ctx,points,'#aa4129',Math.max(4,scale*.24),strength*.42);
      traceRift(ctx,points,'#f87845',Math.max(1.6,scale*.073),strength*.69);
      traceRift(ctx,points,'#ffdea7',1.25,strength*.97);
    }
    const tail=clamp(1-age/.78,0,1);
    const corona=.76+5.25*(1-tail**2);
    for(let spoke=0;spoke<8;spoke++){
      const a=angle+spoke*Math.PI/4;
      const stem=at(a,corona*.31,.07);
      const bend=at(a+.037,corona*.68,.055);
      const edge=at(a-.023,corona,.047);
      traceRift(ctx,[stem,bend,edge],'#fa8750',Math.max(1.1,scale*.042),tail*.74*strength);
      traceRift(ctx,[bend,at(a+.093,corona*.86,.06)],'#ffbf81',.9,tail*.65*strength);
      const arc=Array.from({length:7},(_,i)=>at(a+.16+i*.064,corona*.82,.047));
      traceRift(ctx,arc,'#ffa56f',1.3,tail*.73*strength);
    }
    const hot=clamp(1-age/.78,0,1);
    ctx.globalAlpha=1;
    r.lighting.groundGlow(x,y,world.groundHeight(x,y)+.036,1+q*3.1,'#e76536',hot*.48*strength);
  }
  ctx.restore();
}

export function drawRiftArt(game){
  const {riftCast,riftWake}=game.combat;
  if(!riftCast&&!riftWake) return;
  const {sceneRenderer:r,time,world}=game;
  const {ctx,scale}=r;
  const still=riftMotion?.matches;
  const strength=.20+.80*game.profile.effectStrength/100;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  if(riftCast){
    const q=riftCast.age/abilitySpecs.rift.charge;
    const {x,y,elevation}=game.player;
    const angle=riftCast.angle;
    for(let i=0;i<14;i++){
      const a=angle+i*Math.PI/7+(still?0:time*(2+q*5));
      const radius=.20+(1-q)*(.47+i%3*.09);
      const base=elevation+.24+q*.56+i%3*.12;
      ctx.globalAlpha=(.25+q*.42)*strength;
      r.glyph(x+Math.cos(a)*radius,y+Math.sin(a)*radius,base,i,'#ff8b67',Math.max(7,scale*.23));
      if(i%2===0 && !still){
        const edge=r.project(x+Math.cos(a)*radius,y+Math.sin(a)*radius,base);
        const tail=r.project(x+Math.cos(a-.14)*(radius+.19),y+Math.sin(a-.14)*(radius+.19),base-.26);
        traceRift(ctx,[tail,edge],'#fa9061',1.1,q*.72*strength);
      }
    }
  }else{
    const energy=clamp(1-riftWake.age/abilitySpecs.rift.linger,0,1);
    for(const foe of riftWake.hit){
      if(r.worldReveal.visibility(foe.x,foe.y)<.10) continue;
      const z=world.groundHeight(foe.x,foe.y);
      const h=still?.75:.67+.97*(1-energy);
      const lower=r.project(foe.x,foe.y,z+.055);
      const mid=r.project(foe.x-.06,foe.y,z+h*.63);
      const tip=r.project(foe.x+.08,foe.y,z+h);
      traceRift(ctx,[lower,mid,tip],'#f76d44',Math.max(2,scale*.086),energy*.56*strength);
      traceRift(ctx,[lower,mid,tip],'#ffe0a2',1,energy*.91*strength);
      ctx.globalAlpha=energy*.8*strength;
      r.glyph(foe.x+.08,foe.y,z+h+.045,3,'#ffd880',Math.max(7,scale*.19));
    }
    ctx.font=Math.max(7,scale*.18)+'px monospace';
    for(let i=0;i<(still?0:22)*strength;i++){
      const phase=(1-energy)*(1+i%4*.17);
      const a=riftWake.angle+i*2.399;
      const d=(.35+phase*(2.5+i%5*.42));
      const x=riftWake.x+Math.cos(a)*d,y=riftWake.y+Math.sin(a)*d;
      ctx.globalAlpha=energy*(.38+i%3*.15)*strength;
      ctx.fillStyle=i%3?'#e98461':'#ffe3bd';
      ctx.fillText(riftMarks[i%riftMarks.length],...r.project(x,y,world.groundHeight(x,y)+.10+phase*.87));
    }
  }
  ctx.restore();
}

export class RiftSplitRenderer {
  constructor(renderer){
    this.renderer=renderer;
    this.reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  }

  draw(wake,ratio){
    if(!wake) return false;
    const r=this.renderer;
    const strength=r.game.profile.effectStrength/100;
    if(strength<.12) return false;
    const {x,y,z,angle,age}=wake;
    const {display:ctx,width,height,scale}=r;
    const opening=clamp(age/.065,0,1);
    const closing=clamp((.59-age)/.43,0,1);
    const spread=opening*closing*closing*(3-2*closing);
    if(spread<.02) return false;

    const [sx,sy]=r.project(x,y,z+.45);
    const [ex,ey]=r.project(x+Math.cos(angle),y+Math.sin(angle),z+.45);
    const tilt=Math.atan2(ey-sy,ex-sx);
    const gap=this.reducedMotion?.matches?0:Math.min(4.5,1.8+scale*.06)*spread*strength;
    const extent=Math.max(Math.hypot(sx,sy),Math.hypot(width-sx,sy),
      Math.hypot(sx,height-sy),Math.hypot(width-sx,height-sy))+12;
    const overscan=(gap+2)/Math.min(width,height);
    const marginX=width*overscan,marginY=height*overscan;
    const step=Math.max(9,Math.hypot(width,height)/65);
    const points=Math.ceil(extent/step);
    const edge=(i,side)=>side*gap+gap*.18*(Math.sin(i*3.8+side)+.45*Math.sin(i*2.7));

    ctx.save();
    ctx.setTransform(ratio,0,0,ratio,0,0);
    if(!gap) ctx.drawImage(r.scene,0,0,width,height);
    ctx.translate(sx,sy);
    ctx.rotate(tilt);

    // Paint behind both cut edges before compositing the two shifted scene halves.
    if(gap){
      ctx.fillStyle='#32141a';
      ctx.fillRect(-points*step,-gap-2,points*step*2,gap*2+4);
    }
    for(const side of gap?[-1,1]:[]){
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-points*step,edge(-points,side));
      ctx.lineTo(-points*step,side*extent);
      ctx.lineTo(points*step,side*extent);
      for(let i=points;i>=-points;i--) ctx.lineTo(i*step,edge(i,side));
      ctx.closePath();
      ctx.clip();
      ctx.translate(0,side*gap);
      ctx.rotate(-tilt);
      ctx.translate(-sx,-sy);
      ctx.drawImage(r.scene,-marginX,-marginY,width+marginX*2,height+marginY*2);
      ctx.restore();
    }

    const shimmer=Math.max(0,1-age/.65)*strength;
    const glint=Math.max(20,Math.min(54,scale*1.35));
    const light=ctx.createLinearGradient(-glint,0,glint*2,0);
    light.addColorStop(0,'#e56b69');
    light.addColorStop(.33,'#ffb4a1');
    light.addColorStop(.51,'#fff5ee');
    light.addColorStop(.72,'#f8a797');
    light.addColorStop(1,'#e56b69');
    for(const side of gap?[-1,1]:[0]){
      ctx.beginPath();
      ctx.moveTo(-points*step,edge(-points,side));
      for(let i=1-points;i<=points;i++) ctx.lineTo(i*step,edge(i,side));
      ctx.globalAlpha=shimmer*.45;
      ctx.strokeStyle='#e44742';
      ctx.lineWidth=2.2;
      ctx.stroke();
      ctx.globalAlpha=shimmer;
      ctx.strokeStyle=light;
      ctx.lineWidth=.85;
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }
}
