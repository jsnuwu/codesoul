import { clamp } from "./math.js";

const fullTurn=Math.PI*2;
const pulseGlyphs='01+<>:';

export function drawPulse(game){
  const wave=game.combat.pulseWave;
  if(!wave) return;
  const r=game.sceneRenderer;
  const {ctx}=r;
  const {x,y,age}=wave;
  const travel=1-Math.pow(1-clamp(age/.48,0,1),2);
  const trail=1-Math.pow(1-clamp((age-.055)/.48,0,1),2);
  const fade=1-clamp((age-.24)/.48,0,1);
  const radius=.32+2.48*travel;
  const at=(angle,dist,lift)=>{
    const u=x+Math.cos(angle)*dist,v=y+Math.sin(angle)*dist;
    return [u,v,game.world.groundHeight(u,v)+lift];
  };

  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.lineJoin='round';
  for(let ring=0;ring<2;ring++){
    const dist=ring?.28+2.4*trail:radius;
    ctx.beginPath();
    for(let i=0;i<=48;i++){
      const a=i/48*fullTurn;
      const ripple=ring?.014:.045*Math.sin(a*8);
      const point=r.project(...at(a,dist+ripple,.05+.08*fade));
      if(i) ctx.lineTo(...point);
      else ctx.moveTo(...point);
    }
    ctx.lineWidth=ring?1:Math.max(2,r.scale*.095);
    ctx.strokeStyle=ring?'#526fae':'#547fd2';
    ctx.globalAlpha=fade*(ring?.54:.30);
    ctx.stroke();
    if(!ring){
      ctx.strokeStyle='#b9defa';
      ctx.lineWidth=.85;
      ctx.globalAlpha=fade*.84;
      ctx.stroke();
    }
  }

  const fracture=fade*(1-clamp((age-.19)/.35,0,1));
  for(let i=0;i<12;i++){
    const a=fullTurn*i/12;
    const distance=Math.max(.24,radius-.16);
    ctx.beginPath();
    ctx.moveTo(...r.project(...at(a-.033,distance,.045)));
    ctx.lineTo(...r.project(...at(a,radius,.045)));
    ctx.lineTo(...r.project(...at(a+.018,radius+.045,.09+fracture*(.16+i%3*.15))));
    ctx.strokeStyle=i%3?'#a1c9ff':'#e0f1ff';
    ctx.globalAlpha=fracture*.75;
    ctx.lineWidth=i%3?.8:1.45;
    ctx.stroke();
  }

  for(let i=0;i<28;i++){
    const a=fullTurn*i/28+Math.sin(i*9.7)*.055;
    const dist=radius-.09+(i%3)*.07;
    const [sx,sy]=r.project(...at(a,dist,.05+age*(.2+i%4*.18)));
    ctx.globalAlpha=fade*(.36+i%5*.11);
    ctx.fillStyle=i%4?'#8fbdff':'#e2f6ff';
    ctx.font=Math.max(6,Math.min(11,r.scale*.19))+'px monospace';
    ctx.fillText(pulseGlyphs[(i+Math.floor(age*24))%pulseGlyphs.length],sx,sy);
  }
  ctx.restore();
}

export function drawWard(game,front){
  const remaining=game.combat.wardTime;
  if(remaining<=0) return;
  const r=game.sceneRenderer;
  const {ctx}=r;
  const {x,y,elevation,flash}=game.player;
  const age=4-remaining;
  const forming=clamp(age/.28,0,1);
  const settle=1-Math.pow(1-forming,3);
  const breaking=1-clamp(remaining/.38,0,1);
  const hit=clamp(flash/.18,0,1);
  const flare=Math.max(hit,Math.sin(forming*Math.PI)*.82,breaking*.54);

  ctx.save();
  for(let i=0;i<6;i++){
    const a=i/6*fullTurn+age*1.35;
    const c=Math.cos(a),s=Math.sin(a);
    if((c+s>0)!==front) continue;
    const radius=.86+.32*(1-settle)+.55*breaking+.13*hit;
    const u=x+radius*c,v=y+radius*s;
    const z=elevation+.14+settle*(.56+.13*Math.cos(i*2))+Math.sin(age*3+i)*.065-.26*breaking;
    const size=.235+.035*(i%3);
    const plate=(t,h,ridge=0)=>r.project(u-s*t+c*ridge,v+c*t+s*ridge,z+h);
    const tip=plate(-size*.25,-size*1.14);
    const top=plate(size*.52,size*1.22);
    const right=plate(size,.08);
    const left=plate(-size,.05);
    const face=plate(-size*.06,.04,.13);

    ctx.globalAlpha=settle*(1-breaking)*.94;
    r.polygon([tip,left,top,face],'#626254');
    r.polygon([tip,face,right],'#333931');
    r.polygon([top,right,face],'#a09678');
    if(flare>.05){
      ctx.beginPath();
      ctx.moveTo(...left);
      ctx.lineTo(...top);
      ctx.lineTo(...right);
      ctx.lineTo(...tip);
      ctx.closePath();
      ctx.lineWidth=Math.max(2,r.scale*.115);
      ctx.strokeStyle='#b28348';
      ctx.globalAlpha=flare*(1-breaking)*.55;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(...top);
    ctx.lineTo(...face);
    ctx.lineTo(...tip);
    ctx.lineWidth=1;
    ctx.strokeStyle=flare>.25?'#fff1c1':'#d7c08a';
    ctx.globalAlpha=settle*(1-breaking)*(.67+.33*flare);
    ctx.stroke();
    if(front){
      r.glyph(u,v,z+.19,i+2,'#e1c98f',Math.max(6,Math.min(10,r.scale*.20)));
    }
  }
  ctx.restore();
}
