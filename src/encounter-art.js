import { clamp } from "./math.js";
import { figureKit } from "./characters.js";

const quietEncounter=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const ice=['#f2fdff','#b5e4f2','#6fa6c0','#33546b'];
const membrane=['#bfe9f7','#7cb7cf','#4a7f99','#22445a'];
const bone=['#f4ecdc','#d3c6ad','#958a76','#56503f'];
const shroud=['#4a3a5c','#2f2440','#1d1529','#0c0812'];
const colossusStone=['#5b4852','#3a2f37','#231b21','#120d11'];

export class EncounterArt {
  constructor(game){
    this.game=game;
  }

  kit(spot,turn=0,lift=0,ink=48,size=1){
    const {game}=this,r=game.sceneRenderer;
    const z=(spot.elevation??game.world.groundHeight(spot.x,spot.y))+lift;
    const c=Math.cos(turn),s=Math.sin(turn);
    return figureKit(r,(u,v,h)=>[spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size],{ink});
  }

  halo(x,y,z,radius,color,alpha,mode='lighter'){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const [sx,sy]=r.project(x,y,z);
    const size=Math.max(1,scale*radius);
    const glow=ctx.createRadialGradient(sx,sy,0,sx,sy,size);
    glow.addColorStop(0,color+Math.round(clamp(alpha,0,1)*255).toString(16).padStart(2,'0'));
    glow.addColorStop(1,color+'00');
    ctx.save();
    ctx.globalCompositeOperation=mode;
    ctx.fillStyle=glow;
    ctx.fillRect(sx-size,sy-size,size*2,size*2);
    ctx.restore();
  }

  groundShadow(spot,radius,alpha){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const [sx,sy]=r.project(spot.x,spot.y,z);
    ctx.save();
    ctx.globalAlpha=alpha;
    ctx.fillStyle='#05080c';
    ctx.beginPath();
    ctx.ellipse(sx,sy,scale*radius,scale*radius*.5,0,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  }

  dragonFlight(spot,{turn=0,height=2.6,flap=null,breath=0,size=1.75}={}){
    const {game}=this,time=quietEncounter?.matches?0:game.time;
    const beat=flap??Math.sin(time*5.2);
    this.groundShadow(spot,(1.7-height*.12)*size,.32);
    const kit=this.kit(spot,turn,height+beat*.08,90,size);
    kit.lathe([-.9,0,0],[.75,0,.05],[[0,.12],[.25,.42],[.55,.48],[.85,.34],[1,.18]],ice,{seg:14,ratio:.9,roll:Math.PI/2});
    for(let i=0;i<7;i++) kit.lathe([-.6+i*.2,0,.36-Math.abs(i-3)*.02],[-.52+i*.2,0,.5-Math.abs(i-3)*.03],[[0,.05],[1,0]],ice,{seg:5});
    let neck=[.7,0,.1];
    for(let i=1;i<=4;i++){
      const next=[.7+i*.22,0,.1+Math.sin(i*.6)*.16+(breath>0?-.04*i:0)];
      kit.limb(neck,next,.16-i*.015,.15-i*.015,ice,{seg:9});
      neck=next;
    }
    kit.blob([neck[0]+.16,0,neck[2]],.26,.15,.13,ice,{seg:11});
    kit.lathe([neck[0]+.3,0,neck[2]-.03],[neck[0]+.48,0,neck[2]-.06-breath*.08],[[0,.08],[1,.03]],ice,{seg:7,roll:Math.PI/2});
    for(const side of [-1,1]){
      kit.lathe([neck[0]+.04,side*.08,neck[2]+.1],[neck[0]-.24,side*.17,neck[2]+.34],[[0,.04],[1,0]],bone,{seg:5});
      kit.blob([neck[0]+.26,side*.08,neck[2]+.05],.03,.025,.022,['#ffffff','#bff4ff','#5ed2ff','#1a6c8f'],{seg:5});
    }
    let tail=[-.85,0,0];
    for(let i=1;i<=6;i++){
      const next=[-.85-i*.28,Math.sin(time*2+i*.7)*.08*i,-.04*i+Math.sin(i)*.05];
      kit.limb(tail,next,.14-i*.02,.12-i*.02,ice,{seg:8});
      tail=next;
    }
    kit.shade([[tail[0],tail[1],tail[2]+.02],[tail[0]-.25,tail[1]-.16,tail[2]],[tail[0]-.32,tail[1],tail[2]],[tail[0]-.25,tail[1]+.16,tail[2]]],bone);
    for(const side of [-1,1]){
      const lift=beat*.75;
      const root=[.25,side*.3,.25],elbow=[0,side*1.15,.55+lift*.6],tip=[-.3,side*2.3,.35+lift];
      kit.limb(root,elbow,.08,.06,ice,{seg:7});
      kit.limb(elbow,tip,.06,.03,ice,{seg:7});
      const fingers=[[-.55,side*2.05,.2+lift*.85],[-.8,side*1.6,.1+lift*.6],[-.85,side*.9,.15+lift*.3]];
      kit.shade([root,elbow,tip,fingers[0],fingers[1],fingers[2],[-.55,side*.35,.2]],membrane);
      for(const finger of fingers) kit.line([elbow,finger],ice[2],.012,{halo:false});
    }
    kit.draw();
    if(breath>0) this.fireBreath(spot,{turn,height,neck:neck.map(value=>value*size),power:breath,reach:4.2*size/1.4});
  }

  fireBreath(spot,{turn=0,height=2.6,neck=[1.58,0,.3],power=1,reach=4.2,spread=.42}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    const mouth=[spot.x+c*(neck[0]+.48),spot.y+s*(neck[0]+.48),z+height+neck[2]-.1];
    const land=(u,v)=>[spot.x+c*u-s*v,spot.y+s*u+c*v,z+.05];
    const end=neck[0]+.48+reach;
    const [mx,my]=r.project(...mouth);
    const strength=clamp(power,0,1);
    ctx.save();
    const scorch=r.project(...land(end-reach*.35,0));
    const burn=ctx.createRadialGradient(scorch[0],scorch[1],0,scorch[0],scorch[1],scale*reach*.55);
    burn.addColorStop(0,'#1a0b06'+Math.round(strength*160).toString(16).padStart(2,'0'));
    burn.addColorStop(1,'#1a0b0600');
    ctx.fillStyle=burn;
    ctx.beginPath();ctx.ellipse(scorch[0],scorch[1],scale*reach*.55,scale*reach*.28,0,0,Math.PI*2);ctx.fill();
    ctx.globalCompositeOperation='lighter';
    for(const [width,color,alpha] of [[1,'#ff5a1f',.38],[.65,'#ff9a3c',.55],[.3,'#ffe6a0',.8]]){
      const left=r.project(...land(end,-reach*spread*width)),right=r.project(...land(end,reach*spread*width));
      const flicker=1+Math.sin(time*31+width*7)*.06;
      const grad=ctx.createLinearGradient(mx,my,(left[0]+right[0])/2,(left[1]+right[1])/2);
      grad.addColorStop(0,color+Math.round(alpha*strength*255).toString(16).padStart(2,'0'));
      grad.addColorStop(1,color+'00');
      ctx.fillStyle=grad;
      ctx.beginPath();
      ctx.moveTo(mx,my);
      ctx.quadraticCurveTo(mx+(left[0]-mx)*.55,my+(left[1]-my)*.45*flicker,left[0],left[1]);
      ctx.lineTo(right[0],right[1]);
      ctx.quadraticCurveTo(mx+(right[0]-mx)*.55,my+(right[1]-my)*.45*flicker,mx,my);
      ctx.fill();
    }
    ctx.font='700 '+Math.max(8,scale*.24)+'px monospace';
    for(let i=0;i<22;i++){
      const t=((time*1.6+i*.137)%1);
      const side=Math.sin(i*2.3)*reach*spread*t;
      const [x,y]=r.project(...land(neck[0]+.5+reach*t,side));
      ctx.globalAlpha=strength*(1-t)*.9;
      ctx.fillStyle=i%3?'#ffb35c':'#fff1c2';
      ctx.fillText('*^~'[i%3],x,y-scale*(1-t)*.6);
    }
    ctx.restore();
  }

  reaperAscended(spot,{turn=0,rage=1}={}){
    const {game}=this,time=quietEncounter?.matches?0:game.time;
    const hover=.35+Math.sin(time*1.8)*.08;
    this.groundShadow(spot,.75,.35);
    this.halo(spot.x,spot.y,(spot.elevation??0)+1.4,2.4,'#8c4dff',.25*rage);
    const kit=this.kit(spot,turn,hover,64);
    const strips=11;
    for(let i=0;i<strips;i++){
      const a=i/strips*Math.PI*2,b=(i+1)/strips*Math.PI*2;
      const sway=Math.sin(time*2.6+i*1.7)*.08;
      const hem=-.05-((i*5)%3)*.12+sway*.5;
      kit.shade([[Math.cos(a)*.3,Math.sin(a)*.3,.9],[Math.cos(b)*.3,Math.sin(b)*.3,.9],
        [Math.cos(b)*.58+sway,Math.sin(b)*.58,hem+.1],[Math.cos((a+b)/2)*.62+sway,Math.sin((a+b)/2)*.62,hem-.08],[Math.cos(a)*.58+sway,Math.sin(a)*.58,hem+.12]],shroud);
    }
    kit.lathe([0,0,.6],[0,0,1.55],[[0,.33],[.5,.3],[.85,.32],[1,.24]],shroud,{seg:14,ratio:1.1});
    for(let i=0;i<4;i++) kit.lathe([.08,0,1.0+i*.1],[.12,0,1.04+i*.1],[[0,.2-i*.02],[1,.19-i*.02]],bone,{seg:8,arc:[-Math.PI/2-.9,-Math.PI/2+.9]});
    kit.lathe([-.05,0,1.5],[-.18,0,2.15],[[0,.32],[.4,.3],[.8,.18],[1,.02]],shroud,{seg:14,ratio:1.05});
    kit.blob([.1,0,1.75],.16,.14,.17,bone,{seg:11});
    kit.blob([.2,0,1.66],.09,.11,.05,bone,{seg:8});
    for(const side of [-1,1]){
      kit.blob([.24,side*.06,1.78],.03,.045,.04,['#120818','#0a0510','#05020a','#000000'],{seg:6});
      kit.blob([.265,side*.06,1.78],.012,.016,.014,['#ffffff','#e3c4ff','#a46cff','#4b1f9a'],{seg:5});
    }
    for(const side of [-1,1]){
      const reach=Math.sin(time*1.4+side)*.12*rage;
      const shoulder=[.0,side*.36,1.45],elbow=[.35,side*.75,1.25+reach],hand=[.7,side*.95,1.0+reach];
      kit.limb(shoulder,elbow,.09,.06,shroud,{seg:7});
      kit.limb(elbow,hand,.05,.035,bone,{seg:7});
      for(let f=0;f<4;f++) kit.line([hand,[hand[0]+.38,hand[1]+side*(f-1.5)*.08,hand[2]-.25+f*.05]],bone[1],.012,{halo:false});
    }
    const shaft=[[.55,-.9,.3],[.75,-.95,2.6]];
    kit.limb(shaft[0],shaft[1],.035,.03,['#3a3045','#241d2d','#16111c','#0a070d'],{seg:6});
    const blade=[[.75,-.95,2.6],[1.25,-.7,2.75],[1.75,-.2,2.45],[1.9,.2,2.0],[1.55,-.25,2.38],[1.1,-.68,2.52]];
    kit.shade(blade,['#e7ddff','#a58bd8','#5e4a8a','#2b2045']);
    kit.line(blade.slice(0,4),'#d5c2ff',.012,{halo:false});
    kit.draw();
    const r=game.sceneRenderer,{ctx,scale}=r;
    ctx.save();
    ctx.font=Math.max(8,scale*.24)+'px monospace';
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<9;i++){
      const a=time*.9+i/9*Math.PI*2;
      const [x,y]=r.project(spot.x+Math.cos(a)*1.25,spot.y+Math.sin(a)*1.25,(spot.elevation??0)+1+Math.sin(a*2)*.35);
      ctx.globalAlpha=.55*rage;
      ctx.fillStyle=i%2?'#c9a6ff':'#7f5bff';
      ctx.fillText('◦✦'[i%2],x,y);
    }
    ctx.restore();
  }

  colossusArmSweep(origin,{angle=0,progress=.5,length=9,width=1.4,warning=true}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=origin.elevation??game.world.groundHeight(origin.x,origin.y);
    const sweep=angle-1.1+progress*2.2;
    const c=Math.cos(sweep),s=Math.sin(sweep);
    const at=(t,side=0,h=0)=>[origin.x+c*t*length-s*side,origin.y+s*t*length+c*side,z+h];
    if(warning){
      ctx.save();
      for(let k=0;k<=12;k++){
        const a=angle-1.1+k/12*2.2;
        if(a<sweep) continue;
        const [x0,y0]=r.project(origin.x,origin.y,z+.02);
        const [x1,y1]=r.project(origin.x+Math.cos(a)*length,origin.y+Math.sin(a)*length,z+.02);
        ctx.globalAlpha=.18+.12*Math.sin(time*9+k);
        ctx.strokeStyle='#ff5a46';
        ctx.lineWidth=Math.max(1,scale*.05);
        ctx.setLineDash([scale*.2,scale*.12]);
        ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
      }
      ctx.setLineDash([]);
      const [x0,y0]=r.project(...at(0,-width/2,.02)),[x1,y1]=r.project(...at(1,-width/2,.02));
      const [x2,y2]=r.project(...at(1,width/2,.02)),[x3,y3]=r.project(...at(0,width/2,.02));
      ctx.globalAlpha=.35;
      ctx.fillStyle='#ff3a2a';
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.lineTo(x2,y2);ctx.lineTo(x3,y3);ctx.fill();
      ctx.restore();
    }
    const kit=figureKit(r,(u,v,h)=>[origin.x+c*u-s*v,origin.y+s*u+c*v,z+h],{ink:60});
    const segments=5;
    for(let i=0;i<segments;i++){
      const a=[i/segments*length,0,.55-i*.06],b=[(i+1)/segments*length,0,.55-(i+1)*.06];
      kit.limb(a,b,.62-i*.05,.58-i*.05,colossusStone,{seg:10});
      kit.line([[a[0]+.2,-.3,a[2]+.4],[b[0]-.2,.25,b[2]+.38]],'#ff6b55',.02,{halo:false});
    }
    kit.blob([length+.2,0,.32],.65,.75,.36,colossusStone,{seg:12});
    for(let f=0;f<4;f++) kit.limb([length+.5,(f-1.5)*.34,.25],[length+1.1,(f-1.5)*.4,.08],.13,.1,colossusStone,{seg:7});
    kit.draw();
    ctx.save();
    ctx.font=Math.max(8,scale*.26)+'px monospace';
    for(let i=0;i<16;i++){
      const t=(time*2.2+i*.17)%1;
      const [x,y]=r.project(...at(1.05,(i-8)*.18,t*.9));
      ctx.globalAlpha=(1-t)*.8;
      ctx.fillStyle=i%2?'#c6a69a':'#ff8c6e';
      ctx.fillText('#%/<>'[i%5],x+Math.sin(i)*scale*.4*t,y-scale*t*.8);
    }
    ctx.restore();
  }

  lockOn(target,{radius=.7,height=1.2}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=target.elevation??game.world.groundHeight(target.x,target.y);
    const [cx,cy]=r.project(target.x,target.y,z+height*.55);
    const size=scale*radius*(1+Math.sin(time*4)*.05);
    ctx.save();
    ctx.translate(cx,cy);
    ctx.rotate(time*.6);
    ctx.strokeStyle='#fff1d6';
    ctx.lineWidth=Math.max(1.2,scale*.03);
    ctx.shadowColor='#ffcf7a';ctx.shadowBlur=scale*.15;
    for(let k=0;k<4;k++){
      ctx.rotate(Math.PI/2);
      ctx.beginPath();
      ctx.moveTo(size,size*.45);ctx.lineTo(size,size);ctx.lineTo(size*.45,size);
      ctx.stroke();
    }
    ctx.restore();
    const [tx,ty]=r.project(target.x,target.y,z+height+.45);
    ctx.save();
    ctx.fillStyle='#ffe6a8';
    ctx.shadowColor='#ffcf7a';ctx.shadowBlur=scale*.2;
    const bob=Math.sin(time*3)*scale*.05;
    ctx.beginPath();
    ctx.moveTo(tx,ty+bob);ctx.lineTo(tx-scale*.09,ty-scale*.12+bob);ctx.lineTo(tx,ty-scale*.24+bob);ctx.lineTo(tx+scale*.09,ty-scale*.12+bob);
    ctx.closePath();ctx.fill();
    ctx.restore();
  }

  guideTorch(spot,{lit=true}={}){
    const {game}=this,time=quietEncounter?.matches?0:game.time;
    const kit=this.kit(spot,0,0,24);
    kit.limb([0,0,0],[0,0,1.25],.045,.035,['#7a5a3c','#583f28','#3b2a1a','#22180f'],{seg:6});
    kit.lathe([0,0,1.2],[0,0,1.38],[[0,.06],[1,.09]],['#8d8f96','#5f6168','#3e4046','#202226'],{seg:8});
    kit.draw();
    if(!lit) return;
    const z=(spot.elevation??game.world.groundHeight(spot.x,spot.y))+1.45;
    const r=game.sceneRenderer,{ctx,scale}=r;
    const [x,y]=r.project(spot.x,spot.y,z);
    ctx.save();
    for(const [w,h,color] of [[.16,.42,'#ff7a2a'],[.1,.3,'#ffc25a'],[.05,.18,'#fff3c8']]){
      const flick=1+Math.sin(time*19+w*40)*.12;
      ctx.fillStyle=color;
      ctx.beginPath();
      ctx.moveTo(x-scale*w,y);
      ctx.quadraticCurveTo(x-scale*w*.6,y-scale*h*.6*flick,x+Math.sin(time*7)*scale*.03,y-scale*h*flick);
      ctx.quadraticCurveTo(x+scale*w*.6,y-scale*h*.6*flick,x+scale*w,y);
      ctx.fill();
    }
    ctx.restore();
    this.halo(spot.x,spot.y,z,1.6,'#ff9a3c',.35);
  }

  guideBanner(spot,{turn=0,color=['#c23b3b','#962b2e','#661c20','#3a0d10'],emblem='#f0d79a'}={}){
    const {game}=this,time=quietEncounter?.matches?0:game.time;
    const kit=this.kit(spot,turn,0,28);
    kit.limb([0,0,0],[0,0,2.1],.04,.035,['#4b4652','#34303a','#232028','#121015'],{seg:6});
    kit.limb([0,-.05,2.0],[0,.62,2.0],.025,.025,['#4b4652','#34303a','#232028','#121015'],{seg:5});
    kit.blob([0,0,2.14],.06,.06,.06,['#ffe9b0','#d9ad5c','#94672c','#4f3314'],{seg:6});
    const cols=5;
    for(let i=0;i<cols;i++){
      const v0=.02+i/cols*.58,v1=.02+(i+1)/cols*.58;
      const w0=Math.sin(time*2.4+i*.8)*.06*i/cols,w1=Math.sin(time*2.4+(i+1)*.8)*.06*(i+1)/cols;
      kit.shade([[w0,v0,1.98],[w1,v1,1.98],[w1,v1,.95+(i%2)*.06],[w0,v0,.95+((i+1)%2)*.06]],color);
    }
    kit.panel([[.03,.22,1.65],[.03,.42,1.65],[.03,.42,1.35],[.03,.22,1.35]],emblem);
    kit.panel([[.035,.29,1.62],[.035,.35,1.62],[.035,.35,1.38],[.035,.29,1.38]],color[2]);
    kit.draw();
  }

  guideStone(spot,{glow='#7fe0ff'}={}){
    const {game}=this,time=quietEncounter?.matches?0:game.time;
    const kit=this.kit(spot,.6,0,24);
    kit.lathe([0,0,0],[0,0,.55],[[0,.2],[.6,.16],[1,.05]],['#a7a2a0','#7b7573','#524d4c','#2e2a2a'],{seg:7,ratio:1.3});
    kit.line([[.17,0,.15],[.12,0,.42]],glow,.02,{halo:false});
    kit.line([[.12,0,.42],[.17,.06,.33]],glow,.02,{halo:false});
    kit.draw();
    this.halo(spot.x,spot.y,(spot.elevation??game.world.groundHeight(spot.x,spot.y))+.35,.8,glow,.25+.12*Math.sin(time*2));
  }
}
