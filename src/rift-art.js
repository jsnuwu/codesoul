import { abilitySpecs } from "./data.js";

export function drawRiftArt(game){
  const {riftCast,riftWake}=game.combat;
  if(!riftCast&&!riftWake) return;
  const r=game.sceneRenderer;
  const {ctx}=r;
  const spec=abilitySpecs.rift;
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  if(riftCast){
    const q=riftCast.age/spec.charge;
    const {x,y,elevation}=game.player;
    const cx=x+.37*Math.cos(riftCast.angle),cy=y+.37*Math.sin(riftCast.angle);
    const radius=.49+(1-q)*.63;
    for(let i=0;i<17;i++){
      const angle=game.time*(3+q*7)+i*Math.PI*2/17;
      r.glyph(cx+Math.cos(angle)*radius,cy+Math.sin(angle)*radius,
        elevation+.35+Math.sin(i+q)*.32,i,i%2?'#ff8b67':'#eec7a0',Math.max(7,r.scale*.23));
    }
    const [sx,sy]=r.project(cx,cy,elevation+.69);
    const size=r.scale*(.16+q*.5);
    const glow=ctx.createRadialGradient(sx,sy,0,sx,sy,size);
    glow.addColorStop(0,'#ffbf95bd');glow.addColorStop(.4,'#e2553f70');glow.addColorStop(1,'#e2553f00');
    ctx.fillStyle=glow;
    ctx.fillRect(sx-size,sy-size,size*2,size*2);
  }
  if(riftWake){
    const {x,y,angle,z,reach,age}=riftWake;
    const c=Math.cos(angle),s=Math.sin(angle);
    const grow=Math.min(1,age/.15);
    const fade=Math.max(0,1-age/.69);
    const at=(u,v,h)=>r.project(x+c*u-s*v,y+s*u+c*v,z+h);
    ctx.lineJoin='round';
    ctx.lineCap='round';
    for(let strand=0;strand<3;strand++){
      const path=Array.from({length:25},(_,i)=>{
        const u=(i/24)*reach*grow;
        const edge=Math.sin(i/24*Math.PI);
        const wiggle=Math.sin(i*2.35+strand*2+age*38)*.13;
        const offset=(strand-1)*(.26+edge*.20)+wiggle;
        return at(u,offset,.37+edge*.35+wiggle);
      });
      const stroke=(color,width,opacity)=>{
        ctx.globalAlpha=opacity;
        ctx.strokeStyle=color;
        ctx.lineWidth=Math.max(.7,r.scale*width);
        ctx.beginPath();
        ctx.moveTo(...path[0]);
        for(const point of path.slice(1)) ctx.lineTo(...point);
        ctx.stroke();
      };
      stroke('#cb301a',.26,.31*fade);
      stroke('#ff6a46',.10,.85*fade);
      stroke(strand===1?'#fff5ce':'#ffc5af',.037,fade);
      for(let i=2;i<24;i+=3){
        const v=(strand-1)*.52+Math.sin(i*3+age*17)*.37;
        const u=i/24*reach*grow;
        ctx.globalAlpha=fade*(.35+(i%5)*.10);
        r.glyph(x+c*u-s*v,y+s*u+c*v,z+.35+age*.64,
          i+strand*11,i%2?'#ffd3ab':'#e7684f',Math.max(7,r.scale*.24));
      }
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
    if(!wake||this.reducedMotion?.matches) return;
    const r=this.renderer;
    const {x,y,z,angle,reach,age}=wake;
    const opened=Math.min(1,age/.14);
    const closing=Math.max(0,1-(age-.18)/.44);
    const spread=opened*closing*closing*(3-2*closing);
    if(spread<.02) return;

    const start=r.project(x,y,z+.45);
    const lengthInWorld=reach*Math.min(1,age/.15);
    const end=r.project(x+Math.cos(angle)*lengthInWorld,y+Math.sin(angle)*lengthInWorld,z+.45);
    const dx=end[0]-start[0],dy=end[1]-start[1];
    const length=Math.hypot(dx,dy);
    if(length<10) return;

    const tilt=Math.atan2(dy,dx);
    const spreadPixels=Math.min(24,r.scale*.48,length*.17)*spread;
    const extent=Math.max(32,spreadPixels*2.7,r.scale*1.65);
    const seam=Array.from({length:19},(_,i)=>{
      const u=i/18;
      const taper=Math.sin(u*Math.PI)**.45;
      return [u*length,Math.sin(i*4.83)*spreadPixels*.12*taper,
        spreadPixels*taper*(.7+.3*Math.cos(i*1.74)**2)];
    });
    this.prepareLayer();
    const ctx=this.layerContext;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.globalCompositeOperation='source-over';
    ctx.clearRect(0,0,r.width,r.height);
    ctx.save();
    ctx.translate(...start);
    ctx.rotate(tilt);

    const trace=side=>{
      for(const [u,center,gap] of seam) ctx.lineTo(u,center+side*gap);
    };
    for(const side of [-1,1]){
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0,side*extent);
      trace(side);
      ctx.lineTo(length,side*extent);
      ctx.closePath();
      ctx.clip();

      ctx.translate(0,side*spreadPixels);
      ctx.scale(1,1-spreadPixels/extent);
      ctx.rotate(-tilt);
      ctx.translate(-start[0],-start[1]);
      ctx.drawImage(r.scene,0,0,r.width,r.height);
      ctx.restore();
    }

    ctx.beginPath();
    ctx.moveTo(0,0);
    trace(-1);
    for(let i=seam.length-1;i>=0;i--){
      const [u,center,gap]=seam[i];
      ctx.lineTo(u,center+gap);
    }
    ctx.closePath();
    const hollow=ctx.createLinearGradient(0,-spreadPixels,0,spreadPixels);
    hollow.addColorStop(0,'#812f31');
    hollow.addColorStop(.32,'#160d17');
    hollow.addColorStop(.53,'#080810');
    hollow.addColorStop(1,'#763a2d');
    ctx.fillStyle=hollow;
    ctx.fill();

    for(const side of [-1,1]){
      ctx.beginPath();
      ctx.moveTo(0,0);
      trace(side);
      ctx.lineJoin='round';
      ctx.lineWidth=Math.max(1.1,spreadPixels*.12);
      ctx.strokeStyle='#ed6e547d';
      ctx.stroke();
      ctx.lineWidth=Math.max(.65,spreadPixels*.043);
      ctx.strokeStyle='#ffd6a2';
      ctx.stroke();
    }
    ctx.font=Math.max(7,Math.min(14,r.scale*.26))+'px monospace';
    ctx.textAlign='center';
    ctx.fillStyle='#ffb78e';
    const debris='01<>/{}';
    for(let i=1;i<seam.length-1;i+=2){
      const [u,center,gap]=seam[i];
      ctx.globalAlpha=spread*(.24+i%5*.11);
      ctx.fillText(debris[(i+Math.floor(age*28))%debris.length],u,center+gap*Math.sin(i+age*7)*.66);
    }
    ctx.globalAlpha=1;

    const feather=ctx.createLinearGradient(0,0,length,0);
    feather.addColorStop(0,'#0000');
    feather.addColorStop(.085,'#000');
    feather.addColorStop(.92,'#000');
    feather.addColorStop(1,'#0000');
    ctx.globalCompositeOperation='destination-in';
    ctx.fillStyle=feather;
    ctx.fillRect(0,-extent-2,length,2*extent+4);
    ctx.restore();

    r.display.drawImage(this.layer,0,0,r.width,r.height);
  }

  prepareLayer(){
    const {scene}=this.renderer;
    if(!this.layer){
      this.layer=document.createElement('canvas');
      this.layerContext=this.layer.getContext('2d');
    }
    if(this.layer.width!==scene.width||this.layer.height!==scene.height){
      this.layer.width=scene.width;
      this.layer.height=scene.height;
    }
  }
}
