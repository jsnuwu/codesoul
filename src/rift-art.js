import { abilitySpecs } from "./data.js";
import { clamp } from "./math.js";

export function drawRiftArt(game){
  const {riftCast}=game.combat;
  if(!riftCast) return;
  const r=game.sceneRenderer;
  const {ctx}=r;
  const q=riftCast.age/abilitySpecs.rift.charge;
  const {x,y,elevation}=game.player;
  const cx=x+.37*Math.cos(riftCast.angle),cy=y+.37*Math.sin(riftCast.angle);
  const radius=.38+(1-q)*.42;

  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=.35+q*.4;
  for(let i=0;i<8;i++){
    const angle=game.time*(3+q*7)+i*Math.PI/4;
    r.glyph(cx+Math.cos(angle)*radius,cy+Math.sin(angle)*radius,
      elevation+.35+Math.sin(i+q)*.22,i,i%2?'#ff8b67':'#eec7a0',Math.max(6,r.scale*.16));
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
    const {x,y,z,angle,age}=wake;
    const {display:ctx,width,height,scale}=r;
    const opening=clamp(age/.065,0,1);
    const closing=clamp((.59-age)/.43,0,1);
    const spread=opening*closing*closing*(3-2*closing);
    if(spread<.02) return false;

    const [sx,sy]=r.project(x,y,z+.45);
    const [ex,ey]=r.project(x+Math.cos(angle),y+Math.sin(angle),z+.45);
    const tilt=Math.atan2(ey-sy,ex-sx);
    const gap=this.reducedMotion?.matches?0:Math.min(4.5,1.8+scale*.06)*spread;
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

    const shimmer=Math.max(0,1-age/.65);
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
