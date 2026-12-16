import { clamp } from "./math.js";

const quietHud=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export function drawDeathScreen(ctx,width,height,age,{title='Du bist gefallen',hint='Am Rastplatz geht es weiter'}={}){
  const fade=clamp(age/1.1,0,1);
  const spread=quietHud?.matches?1:clamp(age/2.2,0,1);
  ctx.save();
  ctx.fillStyle='#000000';
  ctx.globalAlpha=fade*.55;
  ctx.fillRect(0,0,width,height);
  const bandHeight=height*.2;
  const band=ctx.createLinearGradient(0,height/2-bandHeight,0,height/2+bandHeight);
  band.addColorStop(0,'#00000000');
  band.addColorStop(.5,'#000000e6');
  band.addColorStop(1,'#00000000');
  ctx.globalAlpha=fade;
  ctx.fillStyle=band;
  ctx.fillRect(0,height/2-bandHeight,width,bandHeight*2);
  const size=Math.max(28,Math.min(width*.075,96));
  ctx.font='600 '+size+'px "Cormorant Garamond", "Times New Roman", serif';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.letterSpacing=(size*(.04+.12*spread))+'px';
  ctx.shadowColor='#7a0d0d';
  ctx.shadowBlur=size*.5;
  ctx.fillStyle='#a3191f';
  ctx.globalAlpha=fade*(.85+.15*spread);
  ctx.fillText(title.toUpperCase(),width/2,height/2);
  ctx.shadowBlur=0;
  ctx.letterSpacing='0px';
  ctx.font='400 '+Math.max(12,size*.22)+'px system-ui, sans-serif';
  ctx.fillStyle='#d9cbb8';
  ctx.globalAlpha=clamp((age-1.4)/.8,0,1)*.8;
  ctx.fillText(hint,width/2,height/2+size*.95);
  ctx.restore();
}

const iconLooks={
  knight:{plate:['#8f95a7','#3b3e49','#1a1b21'],trim:'#b98cff',mark:'spikes'},
  heavy:{plate:['#9aa0b0','#444855','#1d1f26'],trim:'#d9ad5c',mark:'horns'},
  light:{plate:['#9c7660','#5a3e30','#2a1c16'],trim:'#c2464f',mark:'scarf'},
  medic:{plate:['#f6f3ec','#cfc8ba','#8f897d'],trim:'#d8262e',mark:'cross'}
};

export function drawArmorIcon(ctx,x,y,size,look='knight'){
  const style=iconLooks[look]??iconLooks.knight;
  const s=size/100;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(s,s);
  const plate=ctx.createLinearGradient(-40,-40,40,50);
  plate.addColorStop(0,style.plate[0]);plate.addColorStop(.55,style.plate[1]);plate.addColorStop(1,style.plate[2]);
  ctx.fillStyle=plate;
  ctx.strokeStyle='#0b0b10';
  ctx.lineWidth=3;
  ctx.beginPath();
  const wide=look==='heavy'?1.18:look==='light'?.82:1;
  ctx.moveTo(-26*wide,-30);ctx.lineTo(26*wide,-30);ctx.lineTo(34*wide,-14);ctx.lineTo(28*wide,30);ctx.lineTo(0,42);ctx.lineTo(-28*wide,30);ctx.lineTo(-34*wide,-14);
  ctx.closePath();ctx.fill();ctx.stroke();
  for(const side of [-1,1]){
    ctx.beginPath();
    ctx.ellipse(side*36*wide,-24,(look==='heavy'?18:look==='light'?9:14),(look==='heavy'?14:8),side*.3,0,Math.PI*2);
    ctx.fill();ctx.stroke();
    if(style.mark==='spikes'){
      ctx.beginPath();ctx.moveTo(side*40,-30);ctx.lineTo(side*56,-48);ctx.lineTo(side*46,-24);ctx.closePath();ctx.fill();ctx.stroke();
    }
    if(style.mark==='horns'){
      ctx.fillStyle=style.trim;
      ctx.beginPath();ctx.moveTo(side*14,-30);ctx.quadraticCurveTo(side*30,-52,side*40,-58);ctx.lineTo(side*22,-32);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle=plate;
    }
  }
  ctx.strokeStyle=style.trim;
  ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(-20*wide,-22);ctx.lineTo(0,-12);ctx.lineTo(20*wide,-22);ctx.stroke();
  if(style.mark==='cross'){
    ctx.fillStyle=style.trim;
    ctx.fillRect(-5,-6,10,30);ctx.fillRect(-15,4,30,10);
  }else if(style.mark==='scarf'){
    ctx.fillStyle=style.trim;
    ctx.beginPath();ctx.moveTo(-24,-30);ctx.lineTo(24,-30);ctx.lineTo(18,-20);ctx.lineTo(-18,-20);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.moveTo(14,-22);ctx.lineTo(30,6);ctx.lineTo(22,8);ctx.lineTo(8,-20);ctx.closePath();ctx.fill();
  }else{
    const gem=ctx.createRadialGradient(0,8,0,0,8,10);
    gem.addColorStop(0,'#ffffff');gem.addColorStop(.4,style.trim);gem.addColorStop(1,style.trim+'00');
    ctx.fillStyle=gem;
    ctx.beginPath();ctx.arc(0,8,10,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}

export function drawFlaskIcon(ctx,x,y,size,kind='heal',fill=1){
  const s=size/100;
  const liquid=kind==='heal'?['#ff6b6b','#c0272d','#6e0f14']:['#7fe6a8','#2e9a5e','#11452a'];
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(s,s);
  ctx.beginPath();
  ctx.moveTo(-10,-40);ctx.lineTo(10,-40);ctx.lineTo(10,-18);
  ctx.bezierCurveTo(34,-8,34,40,0,40);
  ctx.bezierCurveTo(-34,40,-34,-8,-10,-18);
  ctx.closePath();
  ctx.fillStyle='#1a1f26cc';
  ctx.fill();
  ctx.save();
  ctx.clip();
  const level=40-70*clamp(fill,0,1);
  const potion=ctx.createLinearGradient(0,level,0,40);
  potion.addColorStop(0,liquid[0]);potion.addColorStop(.5,liquid[1]);potion.addColorStop(1,liquid[2]);
  ctx.fillStyle=potion;
  ctx.fillRect(-40,level,80,90);
  ctx.fillStyle='#ffffff30';
  ctx.fillRect(-40,level,80,4);
  ctx.restore();
  ctx.lineWidth=3.5;
  ctx.strokeStyle='#d9e2ea';
  ctx.stroke();
  ctx.fillStyle='#8a5a34';
  ctx.fillRect(-12,-50,24,12);
  ctx.strokeRect(-12,-50,24,12);
  ctx.fillStyle='#ffffff55';
  ctx.beginPath();ctx.ellipse(-12,6,4,14,-.2,0,Math.PI*2);ctx.fill();
  ctx.restore();
}

export function drawFlaskBelt(ctx,x,y,size,kind,count,capacity){
  for(let i=0;i<capacity;i++) drawFlaskIcon(ctx,x+i*size*.62,y,size*.6,kind,i<count?1:0);
}
