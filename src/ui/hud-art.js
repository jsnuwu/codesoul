import { clamp } from "../core/math.js";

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

export function drawCigaretteIcon(ctx,x,y,size,filled=1,time=0){
  const s=size/100;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(s,s);
  ctx.rotate(-.5);
  if(!filled){
    ctx.strokeStyle='#d9e2ea55';
    ctx.lineWidth=3;
    ctx.setLineDash([6,5]);
    ctx.strokeRect(-40,-7,80,14);
    ctx.restore();
    return;
  }
  const paper=ctx.createLinearGradient(0,-7,0,7);
  paper.addColorStop(0,'#ffffff');paper.addColorStop(.5,'#ece6d6');paper.addColorStop(1,'#b9b19d');
  ctx.fillStyle=paper;
  ctx.fillRect(-14,-7,52,14);
  const filter=ctx.createLinearGradient(0,-7,0,7);
  filter.addColorStop(0,'#e7a865');filter.addColorStop(.5,'#c07a3f');filter.addColorStop(1,'#7e4a22');
  ctx.fillStyle=filter;
  ctx.fillRect(-40,-7,26,14);
  ctx.fillStyle='#f6d3a066';
  for(let i=0;i<9;i++) ctx.fillRect(-38+i*3,-5+(i%3)*3,1.5,1.5);
  ctx.fillStyle='#d9b88a';
  ctx.fillRect(-15,-7,2,14);
  const ash=ctx.createLinearGradient(38,0,46,0);
  ash.addColorStop(0,'#3a2a22');ash.addColorStop(1,'#8a817a');
  ctx.fillStyle=ash;
  ctx.fillRect(38,-7,7,14);
  const ember=ctx.createRadialGradient(42,0,0,42,0,14);
  ember.addColorStop(0,'#fff2c2');ember.addColorStop(.3,'#ff8a2a');ember.addColorStop(1,'#ff4a1a00');
  ctx.globalCompositeOperation='lighter';
  ctx.fillStyle=ember;
  ctx.fillRect(28,-14,28,28);
  ctx.globalCompositeOperation='source-over';
  ctx.strokeStyle='#e7ecef88';
  ctx.lineWidth=2.5;
  ctx.lineCap='round';
  const drift=Math.sin(time*1.7)*4;
  ctx.beginPath();
  ctx.moveTo(47,-4);
  ctx.bezierCurveTo(56,-14+drift,40,-24-drift,52,-36+drift);
  ctx.stroke();
  ctx.restore();
}

export function drawEnergyCanIcon(ctx,x,y,size,filled=1){
  const s=size/100;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(s,s);
  ctx.rotate(.12);
  if(!filled){
    ctx.strokeStyle='#d9e2ea55';
    ctx.lineWidth=3;
    ctx.setLineDash([6,5]);
    ctx.strokeRect(-20,-38,40,76);
    ctx.restore();
    return;
  }
  const body=ctx.createLinearGradient(-22,0,22,0);
  body.addColorStop(0,'#1f5a44');body.addColorStop(.3,'#5fe3a6');body.addColorStop(.55,'#2a9a6c');body.addColorStop(1,'#0f3326');
  ctx.fillStyle=body;
  ctx.beginPath();
  ctx.moveTo(-20,-32);ctx.lineTo(20,-32);ctx.lineTo(20,32);ctx.quadraticCurveTo(0,38,-20,32);ctx.closePath();
  ctx.fill();
  const rim=ctx.createLinearGradient(-22,0,22,0);
  rim.addColorStop(0,'#7d878e');rim.addColorStop(.35,'#f2f5f7');rim.addColorStop(1,'#5a6268');
  ctx.fillStyle=rim;
  ctx.beginPath();ctx.ellipse(0,-33,20,5,0,0,Math.PI*2);ctx.fill();
  ctx.fillRect(-20,-36,40,4);
  ctx.fillRect(-20,30,40,4);
  ctx.fillStyle='#b9c2c8';
  ctx.beginPath();ctx.ellipse(4,-34,6,2.2,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#fff1a8';
  ctx.strokeStyle='#1b1a10';
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(4,-22);ctx.lineTo(-10,4);ctx.lineTo(0,3);ctx.lineTo(-6,24);ctx.lineTo(11,-4);ctx.lineTo(1,-3);ctx.closePath();
  ctx.fill();ctx.stroke();
  ctx.fillStyle='#ffffff40';
  ctx.fillRect(-14,-28,4,56);
  ctx.restore();
}

export function drawSupplyBelt(ctx,x,y,size,kind,count,capacity,time=0){
  for(let i=0;i<capacity;i++){
    const at=x+i*size*.62;
    if(kind==='heal') drawCigaretteIcon(ctx,at,y,size*.6,i<count,time+i);
    else drawEnergyCanIcon(ctx,at,y,size*.6,i<count);
  }
}

export function drawBossBar(ctx,width,height,{name='Boss',hp=1,max=1,trail=null,phase=''}={}){
  const barWidth=Math.min(width*.62,900),barHeight=Math.max(6,height*.011);
  const x=(width-barWidth)/2,y=height*.86;
  const ratio=clamp(hp/max,0,1),lag=clamp((trail??hp)/max,0,1);
  ctx.save();
  ctx.font='500 '+Math.max(13,height*.022)+'px "Cormorant Garamond", "Times New Roman", serif';
  ctx.textBaseline='bottom';
  ctx.fillStyle='#e9dfcb';
  ctx.shadowColor='#000000';ctx.shadowBlur=6;
  ctx.fillText(name,x,y-6);
  if(phase){
    ctx.textAlign='right';
    ctx.fillStyle='#c9a86a';
    ctx.font='italic 400 '+Math.max(11,height*.017)+'px "Cormorant Garamond", "Times New Roman", serif';
    ctx.fillText(phase,x+barWidth,y-6);
  }
  ctx.shadowBlur=0;
  ctx.fillStyle='#0b0909d9';
  ctx.fillRect(x-2,y-2,barWidth+4,barHeight+4);
  ctx.strokeStyle='#8a7a5c';
  ctx.lineWidth=1;
  ctx.strokeRect(x-2.5,y-2.5,barWidth+5,barHeight+5);
  ctx.fillStyle='#d9b35a';
  ctx.fillRect(x,y,barWidth*lag,barHeight);
  const blood=ctx.createLinearGradient(0,y,0,y+barHeight);
  blood.addColorStop(0,'#c23a34');blood.addColorStop(.5,'#8c1d1d');blood.addColorStop(1,'#5a0f10');
  ctx.fillStyle=blood;
  ctx.fillRect(x,y,barWidth*ratio,barHeight);
  ctx.fillStyle='#ffffff26';
  ctx.fillRect(x,y,barWidth*ratio,barHeight*.35);
  for(const end of [x-6,x+barWidth+6]){
    ctx.fillStyle='#b89a5e';
    ctx.beginPath();ctx.moveTo(end,y+barHeight/2-5);ctx.lineTo(end+4,y+barHeight/2);ctx.lineTo(end,y+barHeight/2+5);ctx.lineTo(end-4,y+barHeight/2);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

const suitShapes={'♠':'#15151b','♣':'#15151b','♥':'#c2242f','♦':'#c2242f'};

export function drawPlayingCard(ctx,x,y,w,{rank='A',suit='♠',faceDown=false,tilt=0}={}){
  const h=w*1.4,r=w*.08;
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(tilt);
  ctx.shadowColor='#00000066';ctx.shadowBlur=w*.12;ctx.shadowOffsetY=w*.05;
  ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,r);
  ctx.fillStyle=faceDown?'#5a1a2c':'#fbf7ee';
  ctx.fill();
  ctx.shadowColor='transparent';
  ctx.strokeStyle=faceDown?'#d9ad5c':'#cfc6b2';
  ctx.lineWidth=Math.max(1,w*.02);
  ctx.stroke();
  if(faceDown){
    ctx.save();
    ctx.beginPath();ctx.roundRect(-w*.38,-h*.42,w*.76,h*.84,r*.6);ctx.clip();
    ctx.strokeStyle='#d9ad5c88';
    for(let i=-6;i<=6;i++){ctx.beginPath();ctx.moveTo(-w*.4+i*w*.08,-h*.42);ctx.lineTo(-w*.4+i*w*.08+h*.3,h*.42);ctx.stroke();}
    ctx.restore();
    ctx.strokeStyle='#d9ad5c88';
    ctx.beginPath();ctx.roundRect(-w*.38,-h*.42,w*.76,h*.84,r*.6);ctx.stroke();
  }else{
    const color=suitShapes[suit]??'#15151b';
    ctx.fillStyle=color;
    ctx.font='700 '+w*.24+'px Georgia, serif';
    ctx.textAlign='left';ctx.textBaseline='top';
    ctx.fillText(rank,-w*.42,-h*.46);
    ctx.font=w*.2+'px Georgia, serif';
    ctx.fillText(suit,-w*.42,-h*.28);
    ctx.font=w*.55+'px Georgia, serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(suit,0,h*.04);
    ctx.rotate(Math.PI);
    ctx.font='700 '+w*.24+'px Georgia, serif';
    ctx.textAlign='left';ctx.textBaseline='top';
    ctx.fillText(rank,-w*.42,-h*.46);
  }
  ctx.restore();
}

const chipColors={1:['#f4f4f4','#3a3a3a'],5:['#c2242f','#fbe9e9'],25:['#2f8f4e','#eaf7ef'],100:['#15151b','#e9d39a'],500:['#6a3a9c','#f1e6ff']};

export function drawChip(ctx,x,y,radius,value=5){
  const [face,edge]=chipColors[value]??chipColors[5];
  ctx.save();
  ctx.translate(x,y);
  ctx.shadowColor='#00000066';ctx.shadowBlur=radius*.3;ctx.shadowOffsetY=radius*.12;
  ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fillStyle=face;ctx.fill();
  ctx.shadowColor='transparent';
  ctx.strokeStyle=edge;ctx.lineWidth=radius*.18;
  ctx.setLineDash([radius*.35,radius*.35]);
  ctx.beginPath();ctx.arc(0,0,radius*.84,0,Math.PI*2);ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth=radius*.05;
  ctx.beginPath();ctx.arc(0,0,radius*.6,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle=edge;
  ctx.font='700 '+radius*.55+'px system-ui, sans-serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(String(value),0,radius*.04);
  ctx.restore();
}

export const rouletteOrder=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const rouletteRed=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

export function drawRouletteWheel(ctx,x,y,radius,{angle=0,ball=null}={}){
  ctx.save();
  ctx.translate(x,y);
  const rim=ctx.createRadialGradient(0,0,radius*.7,0,0,radius*1.08);
  rim.addColorStop(0,'#6b4a2c');rim.addColorStop(1,'#2c1a0e');
  ctx.fillStyle=rim;ctx.beginPath();ctx.arc(0,0,radius*1.08,0,Math.PI*2);ctx.fill();
  const slice=Math.PI*2/rouletteOrder.length;
  rouletteOrder.forEach((number,i)=>{
    const a=angle+i*slice;
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,radius,a,a+slice);ctx.closePath();
    ctx.fillStyle=number===0?'#2f8f4e':rouletteRed.has(number)?'#b2232c':'#17151b';
    ctx.fill();
    ctx.strokeStyle='#d9ad5c';ctx.lineWidth=1;ctx.stroke();
    ctx.save();
    ctx.rotate(a+slice/2);
    ctx.translate(radius*.86,0);
    ctx.rotate(Math.PI/2);
    ctx.fillStyle='#ffffff';
    ctx.font='700 '+radius*.075+'px system-ui, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(String(number),0,0);
    ctx.restore();
  });
  const hub=ctx.createRadialGradient(-radius*.1,-radius*.1,0,0,0,radius*.55);
  hub.addColorStop(0,'#c9915a');hub.addColorStop(1,'#4c2918');
  ctx.fillStyle=hub;ctx.beginPath();ctx.arc(0,0,radius*.55,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#ffe3a1';ctx.lineWidth=radius*.04;
  for(let k=0;k<4;k++){const a=angle*1.3+k*Math.PI/2;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(Math.cos(a)*radius*.45,Math.sin(a)*radius*.45);ctx.stroke();}
  ctx.fillStyle='#ffe3a1';ctx.beginPath();ctx.arc(0,0,radius*.09,0,Math.PI*2);ctx.fill();
  if(ball!==null){
    ctx.fillStyle='#ffffff';ctx.shadowColor='#000000';ctx.shadowBlur=4;
    ctx.beginPath();ctx.arc(Math.cos(ball)*radius*.72,Math.sin(ball)*radius*.72,radius*.045,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}

export function drawRouletteBoard(ctx,x,y,width,{highlight=null}={}){
  const cell=width/13,height=cell*3;
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle='#1f6a40';ctx.fillRect(-cell*.2,-cell*.2,width+cell*.4,height+cell*1.6);
  ctx.strokeStyle='#f2e7c8';ctx.lineWidth=1.5;
  ctx.fillStyle='#2f8f4e';ctx.fillRect(0,0,cell,height);ctx.strokeRect(0,0,cell,height);
  ctx.fillStyle='#ffffff';ctx.font='700 '+cell*.4+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('0',cell/2,height/2);
  for(let col=0;col<12;col++) for(let row=0;row<3;row++){
    const number=col*3+(3-row);
    const cx=cell*(col+1),cy=cell*row;
    ctx.fillStyle=rouletteRed.has(number)?'#b2232c':'#17151b';
    ctx.fillRect(cx,cy,cell,cell);
    ctx.strokeRect(cx,cy,cell,cell);
    if(number===highlight){ctx.fillStyle='#ffe3a155';ctx.fillRect(cx,cy,cell,cell);}
    ctx.fillStyle='#ffffff';
    ctx.fillText(String(number),cx+cell/2,cy+cell/2);
  }
  const outside=['1–18','Gerade','Rot','Schwarz','Ungerade','19–36'];
  outside.forEach((label,i)=>{
    const cx=cell+i*cell*2,cy=height+cell*.15;
    ctx.fillStyle=label==='Rot'?'#b2232c':label==='Schwarz'?'#17151b':'#1f6a40';
    ctx.fillRect(cx,cy,cell*2,cell*.9);ctx.strokeRect(cx,cy,cell*2,cell*.9);
    ctx.fillStyle='#ffffff';ctx.font='600 '+cell*.28+'px system-ui, sans-serif';
    ctx.fillText(label,cx+cell,cy+cell*.45);
  });
  ctx.restore();
}
