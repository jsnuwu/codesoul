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
