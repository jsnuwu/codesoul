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

  dragonFlight(spot,{turn=0,height=2.6,flap=null,breath=0,size=1.75,gust=null}={}){
    const {game}=this,time=quietEncounter?.matches?0:game.time;
    const beat=flap??Math.sin(time*5.2);
    const near=gust??clamp(1-(height-.4)/2.2,0,1);
    if(near>0) this.wingGust(spot,{strength:near,radius:2.2*size});
    this.groundShadow(spot,(1.7-height*.12)*size,.32);
    const kit=this.kit(spot,turn,height+beat*.08,90,size);
    kit.lathe([-1.05,0,0],[.8,0,.06],[[0,.08],[.2,.2],[.45,.27],[.7,.24],[.88,.18],[1,.12]],ice,{seg:10,ratio:.72,roll:Math.PI/2});
    kit.lathe([-.7,0,-.12],[.55,0,-.08],[[0,.05],[.4,.13],[.8,.12],[1,.05]],['#f7f1df','#d9cfb6','#a39880','#5e5646'],{seg:8,ratio:.6,roll:Math.PI/2,arc:[Math.PI*.15,Math.PI*.85]});
    for(let i=0;i<9;i++) kit.lathe([-.85+i*.2,0,.2-Math.abs(i-4)*.012],[-.79+i*.2,0,.36-Math.abs(i-4)*.02],[[0,.04],[1,0]],bone,{seg:4});
    for(const side of [-1,1]){
      kit.limb([.45,side*.14,-.05],[.6,side*.2,-.35],.06,.045,ice,{seg:6});
      kit.limb([-.55,side*.15,-.05],[-.45,side*.22,-.38],.07,.05,ice,{seg:6});
      for(const leg of [[.6,side*.2,-.35],[-.45,side*.22,-.38]]) for(let f=0;f<3;f++) kit.line([leg,[leg[0]+.08,leg[1]+(f-1)*.05,leg[2]-.08]],bone[2],.01,{halo:false});
    }
    let neck=[.7,0,.1];
    for(let i=1;i<=4;i++){
      const next=[.7+i*.22,0,.1+Math.sin(i*.6)*.16+(breath>0?-.04*i:0)];
      kit.limb(neck,next,.12-i*.012,.11-i*.012,ice,{seg:8});
      neck=next;
    }
    kit.lathe([neck[0]-.05,0,neck[2]+.02],[neck[0]+.5,0,neck[2]-.04],[[0,.1],[.4,.11],[.8,.07],[1,.03]],ice,{seg:8,ratio:.8,roll:Math.PI/2});
    kit.lathe([neck[0]+.12,0,neck[2]-.08-breath*.06],[neck[0]+.46,0,neck[2]-.12-breath*.12],[[0,.06],[1,.02]],ice,{seg:6,ratio:.7,roll:Math.PI/2});
    for(let t=0;t<4;t++) kit.lathe([neck[0]+.2+t*.07,.035,neck[2]-.08],[neck[0]+.2+t*.07,.035,neck[2]-.13],[[0,.012],[1,0]],['#ffffff','#e6e6e6','#b0b0b0','#707070'],{seg:4});
    for(const side of [-1,1]){
      kit.lathe([neck[0]+.04,side*.08,neck[2]+.1],[neck[0]-.24,side*.17,neck[2]+.34],[[0,.04],[1,0]],bone,{seg:5});
      kit.blob([neck[0]+.26,side*.08,neck[2]+.05],.03,.025,.022,['#ffffff','#bff4ff','#5ed2ff','#1a6c8f'],{seg:5});
    }
    let tail=[-.85,0,0];
    for(let i=1;i<=6;i++){
      const next=[-.85-i*.28,Math.sin(time*2+i*.7)*.08*i,-.04*i+Math.sin(i)*.05];
      kit.limb(tail,next,.1-i*.013,.085-i*.013,ice,{seg:7});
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
    const strength=clamp(power,0,1);
    const start=neck[0]+.48;
    const mouth=[spot.x+c*start,spot.y+s*start,z+height+neck[2]-.1];
    const land=start+reach*.55;
    const ground=(u,v,h=0)=>[spot.x+c*u-s*v,spot.y+s*u+c*v,z+h];
    const stream=t=>{
      const fall=Math.min(1,t/.55);
      const u=start+reach*t;
      const h=(height+neck[2]-.1)*(1-fall*fall*(3-2*fall));
      return [u,h];
    };
    ctx.save();
    const [sx,sy]=r.project(...ground(land+reach*.15,0,.02));
    const burn=ctx.createRadialGradient(sx,sy,0,sx,sy,scale*reach*.5);
    burn.addColorStop(0,'#140805'+Math.round(strength*190).toString(16).padStart(2,'0'));
    burn.addColorStop(.7,'#2a0f0560');
    burn.addColorStop(1,'#2a0f0500');
    ctx.fillStyle=burn;
    ctx.beginPath();ctx.ellipse(sx,sy,scale*reach*.5,scale*reach*.25,0,0,Math.PI*2);ctx.fill();
    const puffs=[];
    for(let i=0;i<130;i++){
      const seed=Math.sin(i*91.7)*43758.5453,rand=seed-Math.floor(seed);
      const t=(time*1.35+i/130+rand*.03)%1;
      const [u,h]=stream(t*.95);
      const widen=.1+t*reach*spread*.7;
      const v=(rand-.5)*2*widen+Math.sin(time*9+i)*.05*t;
      const lift=t>.5?(t-.5)*.9*rand:0;
      puffs.push({t,point:ground(u,v,h+lift+.05),size:(.2+t*.75)*(.7+rand*.6),rand});
    }
    puffs.sort((a,b)=>a.point[0]+a.point[1]-b.point[0]-b.point[1]);
    for(const puff of puffs){
      if(puff.t<.55) continue;
      const [x,y]=r.project(...puff.point);
      const size=scale*puff.size*1.5;
      const smoke=ctx.createRadialGradient(x,y-size*.3,0,x,y-size*.3,size);
      smoke.addColorStop(0,'#2a2220'+Math.round(strength*(1-puff.t)*170).toString(16).padStart(2,'0'));
      smoke.addColorStop(1,'#2a222000');
      ctx.fillStyle=smoke;
      ctx.fillRect(x-size,y-size*1.3,size*2,size*2);
    }
    ctx.globalCompositeOperation='lighter';
    for(const puff of puffs){
      const [x,y]=r.project(...puff.point);
      const heat=1-puff.t;
      const size=scale*puff.size;
      const core=heat>.7?'#fff4cf':heat>.45?'#ffc65a':heat>.2?'#ff7a26':'#c93a14';
      const flame=ctx.createRadialGradient(x,y,0,x,y,size);
      flame.addColorStop(0,core+Math.round(strength*Math.min(1,heat*1.6)*235).toString(16).padStart(2,'0'));
      flame.addColorStop(.55,'#ff6a1c'+Math.round(strength*heat*120).toString(16).padStart(2,'0'));
      flame.addColorStop(1,'#ff3a0a00');
      ctx.fillStyle=flame;
      ctx.beginPath();
      ctx.moveTo(x-size,y);
      ctx.quadraticCurveTo(x-size*.7,y-size*(1.2+puff.rand*.6),x+Math.sin(time*13+puff.rand*9)*size*.3,y-size*(1.6+heat));
      ctx.quadraticCurveTo(x+size*.7,y-size*(1.2+puff.rand*.6),x+size,y);
      ctx.quadraticCurveTo(x,y+size*.6,x-size,y);
      ctx.fill();
    }
    for(let i=0;i<9;i++){
      const a=i/9*Math.PI*2+time*.4;
      const rad=(.25+((time*.8+i*.31)%1)*.6)*reach*.35;
      const [x,y]=r.project(...ground(land+reach*.15+Math.cos(a)*rad,Math.sin(a)*rad*.9,0));
      const lick=scale*(.18+.12*Math.sin(time*17+i*3));
      ctx.fillStyle='#ff8a2a'+Math.round(strength*170).toString(16).padStart(2,'0');
      ctx.beginPath();
      ctx.moveTo(x-lick*.5,y);
      ctx.quadraticCurveTo(x,y-lick*2.6,x+lick*.5,y);
      ctx.fill();
    }
    const [mx,my]=r.project(...mouth);
    const glow=ctx.createRadialGradient(mx,my,0,mx,my,scale*.6);
    glow.addColorStop(0,'#fff2c8'+Math.round(strength*220).toString(16).padStart(2,'0'));
    glow.addColorStop(1,'#ff8a2a00');
    ctx.fillStyle=glow;
    ctx.fillRect(mx-scale*.6,my-scale*.6,scale*1.2,scale*1.2);
    ctx.font='700 '+Math.max(7,scale*.16)+'px monospace';
    for(let i=0;i<18;i++){
      const t=(time*.9+i*.137)%1;
      const [x,y]=r.project(...ground(land+Math.sin(i*2.3)*reach*.35,Math.cos(i*1.7)*reach*.25,t*1.8));
      ctx.globalAlpha=strength*(1-t)*.9;
      ctx.fillStyle=i%2?'#ffb35c':'#fff1c2';
      ctx.fillText('·*'[i%2],x+Math.sin(time*3+i)*scale*.2,y);
    }
    ctx.restore();
  }

  wingGust(spot,{strength=1,radius=3.2}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const power=clamp(strength,0,1);
    if(power<=0) return;
    ctx.save();
    for(let ring=0;ring<3;ring++){
      const t=(time*.9+ring/3)%1;
      const rad=radius*(.25+t*.85);
      const [cx,cy]=r.project(spot.x,spot.y,z+.03);
      ctx.globalAlpha=power*(1-t)*.75;
      ctx.strokeStyle='#f2ecdc';
      ctx.lineWidth=Math.max(1,scale*(.12-t*.08));
      ctx.setLineDash([scale*.5,scale*.25]);
      ctx.lineDashOffset=-time*scale*2;
      ctx.beginPath();ctx.ellipse(cx,cy,scale*rad,scale*rad*.5,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.setLineDash([]);
    for(let i=0;i<40;i++){
      const seed=Math.sin(i*57.3)*24634.6345,rand=seed-Math.floor(seed);
      const a=i/40*Math.PI*2+rand*.3;
      const t=(time*1.2+rand)%1;
      const rad=radius*(.2+t*.95);
      const [x0,y0]=r.project(spot.x+Math.cos(a)*rad*.62,spot.y+Math.sin(a)*rad*.62,z+.08+t*.25*rand);
      const [x1,y1]=r.project(spot.x+Math.cos(a)*rad,spot.y+Math.sin(a)*rad,z+.06+t*.3*rand);
      ctx.globalAlpha=power*(1-t)*.95;
      ctx.strokeStyle=i%4===0?'#b6d67c':'#efe6cc';
      ctx.lineWidth=Math.max(1.2,scale*.045);
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
      if(i%5===0){
        ctx.fillStyle='#8fae58';
        ctx.save();ctx.translate(x1,y1);ctx.rotate(time*6+i);
        ctx.fillRect(-scale*.05,-scale*.02,scale*.1,scale*.04);
        ctx.restore();
      }
    }
    for(let i=0;i<14;i++){
      const a=i/14*Math.PI*2;
      const t=(time*.7+i*.21)%1;
      const rad=radius*(.35+t*.75);
      const [x,y]=r.project(spot.x+Math.cos(a)*rad,spot.y+Math.sin(a)*rad,z+.15+t*.3);
      const size=scale*(.35+t*.6);
      const dust=ctx.createRadialGradient(x,y,0,x,y,size);
      dust.addColorStop(0,'#d8c8a6'+Math.round(power*(1-t)*190).toString(16).padStart(2,'0'));
      dust.addColorStop(1,'#c9b99a00');
      ctx.globalAlpha=1;
      ctx.fillStyle=dust;
      ctx.fillRect(x-size,y-size,size*2,size*2);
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
  floodWave(origin,{angle=0,progress=.5,length=6,width=3.2}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=origin.elevation??game.world.groundHeight(origin.x,origin.y);
    const c=Math.cos(angle),s=Math.sin(angle);
    const front=length*clamp(progress,0,1);
    const at=(u,v,h)=>r.project(origin.x+c*u-s*v,origin.y+s*u+c*v,z+h);
    const lip=v=>front-.35*(1-Math.cos(v/width*Math.PI));
    const crest=v=>(1.5+.25*Math.sin(v*2.1+time*3.5))*(1-Math.pow(Math.abs(v)/(width*.55),2)*.85);
    ctx.save();
    ctx.beginPath();
    for(let i=0;i<=20;i++){const v=(i/20-.5)*width;ctx.lineTo(...at(Math.max(0,front-3),v,.03));}
    for(let i=20;i>=0;i--){const v=(i/20-.5)*width;ctx.lineTo(...at(lip(v),v,.03));}
    ctx.closePath();
    ctx.fillStyle='#2b7da3aa';
    ctx.fill();
    for(let layer=0;layer<4;layer++){
      const back=layer*.32;
      ctx.beginPath();
      for(let i=0;i<=28;i++){const v=(i/28-.5)*width;ctx.lineTo(...at(lip(v)-back,v,crest(v)*(1-layer*.2)));}
      for(let i=28;i>=0;i--){const v=(i/28-.5)*width;ctx.lineTo(...at(lip(v)-back-.9,v,.03));}
      ctx.closePath();
      const [tx,ty]=at(front-back,0,1.6),[bx,by]=at(front-back-.8,0,0);
      const body=ctx.createLinearGradient(tx,ty,bx,by);
      body.addColorStop(0,layer?'#8fd6ef':'#d9f6ff');
      body.addColorStop(.4,layer?'#2f8fbf':'#4bb3dc');
      body.addColorStop(1,'#14506ecc');
      ctx.fillStyle=body;
      ctx.globalAlpha=layer?.7:.95;
      ctx.fill();
    }
    ctx.globalAlpha=1;
    ctx.beginPath();
    for(let i=0;i<=28;i++){
      const v=(i/28-.5)*width,curl=Math.sin(i*1.9+time*6)*.06;
      ctx.lineTo(...at(lip(v)+.12+curl,v,crest(v)+.05));
    }
    ctx.strokeStyle='#ffffff';
    ctx.lineWidth=Math.max(2,scale*.13);
    ctx.lineCap='round';
    ctx.stroke();
    ctx.fillStyle='#f4fdff';
    for(let i=0;i<46;i++){
      const v=(((i*.618)%1)-.5)*width,t=(time*1.8+i*.091)%1;
      const [x,y]=at(lip(v)+.15+t*.4,v,crest(v)+.1+Math.sin(t*Math.PI)*.7);
      ctx.globalAlpha=(1-t)*.95;
      ctx.beginPath();ctx.arc(x,y,Math.max(1.2,scale*.07*(1-t*.6)),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  reedSpikes(origin,{angle=0,progress=.6,count=7,spacing=.7}={}){
    const {game}=this,time=quietEncounter?.matches?0:game.time;
    const reed=['#d9e7a8','#9fbf6a','#5f7d3a','#2e3d1c'];
    for(let i=0;i<count;i++){
      const grow=clamp(progress*count-i*.6,0,1);
      if(grow<=0) continue;
      const u=i*spacing,v=Math.sin(i*2.1)*.25;
      const spot={x:origin.x+Math.cos(angle)*u-Math.sin(angle)*v,y:origin.y+Math.sin(angle)*u+Math.cos(angle)*v};
      spot.elevation=origin.elevation??game.world.groundHeight(spot.x,spot.y);
      this.groundShadow(spot,.45,.25);
      const kit=this.kit(spot,i,0,30);
      for(let k=0;k<5;k++){
        const a=k/5*Math.PI*2+i;
        const tip=[Math.cos(a)*.32*grow,Math.sin(a)*.32*grow,(1.5+((k+i)%3)*.55)*grow];
        kit.lathe([Math.cos(a)*.12,Math.sin(a)*.12,0],tip,[[0,.09],[.7,.04],[1,0]],reed,{seg:5});
      }
      kit.draw();
      if(grow<1){
        const r=game.sceneRenderer,{ctx,scale}=r;
        const [x,y]=r.project(spot.x,spot.y,spot.elevation);
        ctx.save();ctx.font=Math.max(7,scale*.2)+'px monospace';ctx.fillStyle='#8a7a5a';
        for(let d=0;d<6;d++){ctx.globalAlpha=1-grow;ctx.fillText('.,\'`'[d%4],x+Math.cos(d+time)*scale*.4*grow,y-scale*.3*grow*(d%3));}
        ctx.restore();
      }
    }
  }

  rootBurst(origin,{angle=0,length=5,progress=.6}={}){
    const {game}=this,time=quietEncounter?.matches?0:game.time;
    const root=['#a07a52','#76553a','#4c3624','#2a1c12'];
    const reach=length*clamp(progress,0,1);
    const z=origin.elevation??game.world.groundHeight(origin.x,origin.y);
    const c=Math.cos(angle),s=Math.sin(angle);
    const kit=figureKit(game.sceneRenderer,(u,v,h)=>[origin.x+c*u-s*v,origin.y+s*u+c*v,z+h],{ink:60});
    for(let strand=-1;strand<=1;strand++){
      let prev=[0,strand*.3,-.1];
      for(let i=1;i<=10;i++){
        const u=i/10*reach;
        const arch=Math.sin(i*1.3+strand)*.35+.45;
        const next=[u,strand*.3+Math.sin(i*.9+strand*2+time*.5)*.25,arch*(i<10?1:.2)];
        kit.limb(prev,next,.11-i*.006,.1-i*.006,root,{seg:7});
        if(i%3===0) kit.lathe(next,[next[0]+.05,next[1]+.12,next[2]+.3],[[0,.04],[1,0]],['#d9cba0','#a89a70','#6e6448','#3a3424'],{seg:4});
        prev=next;
      }
    }
    kit.draw();
    const r=game.sceneRenderer,{ctx,scale}=r;
    ctx.save();
    ctx.font=Math.max(8,scale*.24)+'px monospace';
    for(let i=0;i<14;i++){
      const t=(time*1.5+i*.19)%1;
      const [x,y]=r.project(origin.x+c*reach+Math.sin(i)*.6,origin.y+s*reach+Math.cos(i)*.6,z+t*.8);
      ctx.globalAlpha=1-t;ctx.fillStyle='#7a5a3a';
      ctx.fillText('#%*'[i%3],x,y);
    }
    ctx.restore();
  }

  sluiceJet(origin,{angle=0,length=6,power=1,height=.9}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=origin.elevation??game.world.groundHeight(origin.x,origin.y);
    const c=Math.cos(angle),s=Math.sin(angle);
    const at=(u,v,h)=>r.project(origin.x+c*u-s*v,origin.y+s*u+c*v,z+h);
    const strength=clamp(power,0,1);
    ctx.save();
    for(const [width,color,alpha] of [[.55,'#2f8fbf',.35],[.32,'#7fd6f2',.6],[.12,'#f2fdff',.9]]){
      ctx.strokeStyle=color;
      ctx.globalAlpha=alpha*strength;
      ctx.lineWidth=Math.max(1,scale*width);
      ctx.lineCap='round';
      ctx.beginPath();
      for(let i=0;i<=24;i++){
        const u=i/24*length;
        const [x,y]=at(u,Math.sin(u*3-time*14)*.05,height*(1-Math.pow(i/24,2)*.7));
        i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      ctx.stroke();
    }
    ctx.fillStyle='#e8fbff';
    for(let i=0;i<40;i++){
      const t=(time*2.5+i/40)%1;
      const u=length*(.85+t*.25),v=Math.sin(i*3.7)*t*1.4;
      const [x,y]=at(u,v,height*.3+Math.sin(t*Math.PI)*.8);
      ctx.globalAlpha=strength*(1-t);
      ctx.beginPath();ctx.arc(x,y,Math.max(1,scale*.05*(1-t*.5)),0,Math.PI*2);ctx.fill();
    }
    for(let ring=0;ring<2;ring++){
      const t=(time*1.8+ring*.5)%1;
      const [x,y]=at(length,0,.03);
      ctx.globalAlpha=strength*(1-t)*.6;
      ctx.strokeStyle='#bfefff';
      ctx.lineWidth=Math.max(1,scale*.04);
      ctx.beginPath();ctx.ellipse(x,y,scale*(.3+t*1.2),scale*(.15+t*.6),0,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }

  moltenPool(spot,{radius=1.6,progress=1}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const size=radius*clamp(progress,0,1);
    const [x,y]=r.project(spot.x,spot.y,z+.02);
    ctx.save();
    ctx.beginPath();
    for(let i=0;i<=28;i++){
      const a=i/28*Math.PI*2,wob=1+Math.sin(a*5+time*1.3)*.08+Math.sin(a*3)*.06;
      ctx.lineTo(x+Math.cos(a)*scale*size*wob,y+Math.sin(a)*scale*size*wob*.5);
    }
    ctx.closePath();
    const lava=ctx.createRadialGradient(x,y,0,x,y,scale*size);
    lava.addColorStop(0,'#fff0b0');lava.addColorStop(.35,'#ffb030');lava.addColorStop(.75,'#e0521a');lava.addColorStop(1,'#5a1a0a');
    ctx.fillStyle=lava;
    ctx.fill();
    ctx.strokeStyle='#2a0f08';ctx.lineWidth=Math.max(1,scale*.05);ctx.stroke();
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<8;i++){
      const t=(time*.8+i*.23)%1,a=i*2.4;
      const bx=x+Math.cos(a)*scale*size*.55,by=y+Math.sin(a)*scale*size*.27;
      ctx.globalAlpha=(1-t)*.8;
      ctx.strokeStyle='#fff2c0';
      ctx.lineWidth=Math.max(1,scale*.02);
      ctx.beginPath();ctx.arc(bx,by,scale*.08*t+1,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
    this.halo(spot.x,spot.y,z+.3,size*1.4,'#ff7a2a',.3);
  }

  bellShockwave(spot,{progress=.5,radius=4}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const [x,y]=r.project(spot.x,spot.y,z+.04);
    ctx.save();
    for(let k=0;k<3;k++){
      const t=clamp(progress-k*.12,0,1);
      if(t<=0) continue;
      const rad=radius*t;
      ctx.globalAlpha=(1-t)*.85;
      ctx.strokeStyle=k?'#ffd27a':'#fff4d6';
      ctx.lineWidth=Math.max(1,scale*(.18-t*.14));
      ctx.beginPath();ctx.ellipse(x,y,scale*rad,scale*rad*.5,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.font='700 '+Math.max(9,scale*.3)+'px serif';
    ctx.fillStyle='#ffe6a8';
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2,rad=radius*progress;
      ctx.globalAlpha=(1-progress)*.9;
      ctx.fillText('♪♫'[i%2],x+Math.cos(a)*scale*rad,y+Math.sin(a)*scale*rad*.5-scale*.3);
    }
    ctx.restore();
  }

  fallingPillar(spot,{progress=.5,height=5}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const t=clamp(progress,0,1);
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const [x,y]=r.project(spot.x,spot.y,z+.02);
    ctx.save();
    ctx.globalAlpha=.25+t*.5;
    ctx.strokeStyle='#ff5a46';
    ctx.lineWidth=Math.max(1,scale*.04);
    ctx.setLineDash([scale*.15,scale*.1]);
    ctx.beginPath();ctx.ellipse(x,y,scale*.9,scale*.45,0,0,Math.PI*2);ctx.stroke();
    ctx.restore();
    this.groundShadow(spot,.4+t*.5,.15+t*.35);
    if(t<1){
      const kit=this.kit(spot,.3,height*(1-t*t),40);
      kit.lathe([0,0,0],[0,0,1.8],[[0,.46],[.1,.4],[.9,.4],[1,.48]],['#b3a59a','#857870','#564c48','#2c2625'],{seg:12});
      for(let k=0;k<3;k++) kit.lathe([0,0,.4+k*.45],[0,0,.43+k*.45],[[0,.42],[1,.42]],['#8a7d74','#5e544f','#3c3533','#1f1b1a'],{seg:12});
      kit.line([[.38,0,.3],[.36,.1,1.3]],'#ff6b55',.02,{halo:false});
      kit.draw();
    }else{
      const kit=this.kit(spot,.3,0,40);
      for(let i=0;i<6;i++){
        const a=i*1.05;
        kit.blob([Math.cos(a)*(.4+i%3*.25),Math.sin(a)*(.4+i%2*.3),.12],.2+i%3*.06,.18,.14,['#b3a59a','#857870','#564c48','#2c2625'],{seg:6});
      }
      kit.draw();
      ctx.save();
      ctx.font=Math.max(8,scale*.26)+'px monospace';
      for(let i=0;i<16;i++){
        const k=(time*1.4+i*.11)%1;
        const [px,py]=r.project(spot.x+Math.cos(i)*k*1.4,spot.y+Math.sin(i)*k*1.4,z+Math.sin(k*Math.PI)*.8);
        ctx.globalAlpha=1-k;ctx.fillStyle='#c6a69a';
        ctx.fillText('#%/'[i%3],px,py);
      }
      ctx.restore();
    }
  }
  restKindle(spot,{age=0}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const t=clamp(age/1.4,0,1);
    const [x,y]=r.project(spot.x,spot.y,z);
    const [tx,ty]=r.project(spot.x,spot.y,z+4*t);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const beam=ctx.createLinearGradient(x,y,tx,ty);
    beam.addColorStop(0,'#ffcf7acc');beam.addColorStop(1,'#ffcf7a00');
    ctx.fillStyle=beam;
    ctx.beginPath();ctx.moveTo(x-scale*.35,y);ctx.lineTo(tx-scale*.08,ty);ctx.lineTo(tx+scale*.08,ty);ctx.lineTo(x+scale*.35,y);ctx.fill();
    for(let k=0;k<3;k++){
      const ring=(t+k*.25)%1;
      ctx.globalAlpha=(1-ring)*.8;
      ctx.strokeStyle='#ffd99a';
      ctx.lineWidth=Math.max(1,scale*.05);
      ctx.beginPath();ctx.ellipse(x,y,scale*(.4+ring*1.8),scale*(.2+ring*.9),0,0,Math.PI*2);ctx.stroke();
    }
    ctx.font=Math.max(8,scale*.22)+'px monospace';
    ctx.fillStyle='#fff1c8';
    for(let i=0;i<24;i++){
      const k=(time*.6+i/24)%1,a=i*2.4;
      const [gx,gy]=r.project(spot.x+Math.cos(a)*(1-k)*1.2,spot.y+Math.sin(a)*(1-k)*1.2,z+k*2.4);
      ctx.globalAlpha=Math.sin(k*Math.PI)*.9;
      ctx.fillText('01<>+='[i%6],gx,gy);
    }
    ctx.restore();
  }

  respawnFlash(spot,{age=0}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale,width,height}=r;
    const t=clamp(age/1.2,0,1);
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    ctx.save();
    ctx.fillStyle='#fff6e0';
    ctx.globalAlpha=(1-t)*.55;
    ctx.fillRect(0,0,width,height);
    ctx.restore();
    this.halo(spot.x,spot.y,z+.9,2.8*(1-t*.4),'#ffe2a3',(1-t)*.9);
    const [x,y]=r.project(spot.x,spot.y,z+.02);
    ctx.save();
    ctx.strokeStyle='#fff1c8';
    ctx.globalAlpha=1-t;
    ctx.lineWidth=Math.max(1,scale*.06);
    ctx.beginPath();ctx.ellipse(x,y,scale*(.3+t*2.2),scale*(.15+t*1.1),0,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }

  fogDispel(gate,{progress=.5,width=2.4,height=2.2,angle=0}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=gate.elevation??game.world.groundHeight(gate.x,gate.y);
    const c=Math.cos(angle),s=Math.sin(angle);
    const t=clamp(progress,0,1);
    ctx.save();
    for(let i=0;i<60;i++){
      const seed=Math.sin(i*33.7)*12345.678,rand=seed-Math.floor(seed);
      const along=(rand-.5)*width,rise=((i*.37)%1)*height;
      const drift=t*(1.2+rand*1.6);
      const [x,y]=r.project(gate.x+c*along+s*drift*(i%2?1:-1)*.6,gate.y+s*along-c*drift*(i%2?1:-1)*.6,z+rise+t*1.4*rand);
      const size=scale*(.25+rand*.35)*(1+t);
      const puff=ctx.createRadialGradient(x,y,0,x,y,size);
      puff.addColorStop(0,'#dfe9ee'+Math.round((1-t)*170).toString(16).padStart(2,'0'));
      puff.addColorStop(1,'#dfe9ee00');
      ctx.fillStyle=puff;
      ctx.fillRect(x-size,y-size,size*2,size*2);
    }
    ctx.restore();
  }

  setAura(spot,{color='#b98cff',age=.4,height=1.3}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const t=clamp(age/1.6,0,1);
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    this.halo(spot.x,spot.y,z+height*.6,1.6*(1+t),color,(1-t)*.6);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let k=0;k<3;k++){
      const ring=clamp(t*1.4-k*.15,0,1);
      if(ring<=0) continue;
      const [x,y]=r.project(spot.x,spot.y,z+ring*height*1.2);
      ctx.globalAlpha=(1-ring)*.9;
      ctx.strokeStyle=color;
      ctx.lineWidth=Math.max(1,scale*.05);
      ctx.beginPath();ctx.ellipse(x,y,scale*(.55+ring*.2),scale*(.28+ring*.1),0,0,Math.PI*2);ctx.stroke();
    }
    ctx.font='700 '+Math.max(8,scale*.22)+'px monospace';
    ctx.fillStyle=color;
    for(let i=0;i<12;i++){
      const a=i/12*Math.PI*2+time*2;
      const [x,y]=r.project(spot.x+Math.cos(a)*.65,spot.y+Math.sin(a)*.65,z+t*height*1.5*((i%3)/3+.4));
      ctx.globalAlpha=(1-t);
      ctx.fillText('✦+'[i%2],x,y);
    }
    ctx.restore();
  }

  phaseAura(spot,{kind='fire',height=2.2,radius=1.4}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietEncounter?.matches?0:game.time;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const palette={fire:['#ff7a2a','#ffd27a','#c93a14'],overgrown:['#7fd96a','#d6ffb0','#3a7a2a'],water:['#4fc3f0','#d9f6ff','#1d6a8c'],storm:['#b98cff','#f1e6ff','#5a2d9c']}[kind];
    this.halo(spot.x,spot.y,z+height*.5,radius*1.6,palette[0],.28);
    ctx.save();
    if(kind==='fire'){
      ctx.globalCompositeOperation='lighter';
      for(let i=0;i<26;i++){
        const a=i/26*Math.PI*2,k=(time*1.2+i*.17)%1;
        const [x,y]=r.project(spot.x+Math.cos(a)*radius*(.8+Math.sin(i)*.2),spot.y+Math.sin(a)*radius*(.8+Math.sin(i)*.2),z+k*height);
        const size=scale*(.22*(1-k)+.05);
        ctx.fillStyle=k<.4?palette[1]:palette[0];
        ctx.globalAlpha=(1-k)*.85;
        ctx.beginPath();ctx.moveTo(x-size,y);ctx.quadraticCurveTo(x,y-size*3,x+size,y);ctx.fill();
      }
    }else if(kind==='overgrown'){
      for(let i=0;i<10;i++){
        const a=i/10*Math.PI*2+time*.1;
        ctx.strokeStyle=palette[2];
        ctx.lineWidth=Math.max(1,scale*.05);
        ctx.beginPath();
        for(let k=0;k<=12;k++){
          const h=k/12*height,wob=Math.sin(k*.9+i+time)*.12;
          const [x,y]=r.project(spot.x+Math.cos(a+wob)*radius*(1-k/24),spot.y+Math.sin(a+wob)*radius*(1-k/24),z+h);
          k?ctx.lineTo(x,y):ctx.moveTo(x,y);
        }
        ctx.stroke();
        const [fx,fy]=r.project(spot.x+Math.cos(a)*radius*.6,spot.y+Math.sin(a)*radius*.6,z+height*.9);
        ctx.fillStyle=i%2?'#ff8fd0':'#ffe37a';
        ctx.beginPath();ctx.arc(fx,fy,Math.max(2,scale*.07),0,Math.PI*2);ctx.fill();
      }
    }else if(kind==='water'){
      for(let i=0;i<3;i++){
        const k=(time*.7+i/3)%1;
        const [x,y]=r.project(spot.x,spot.y,z+.05);
        ctx.globalAlpha=(1-k)*.7;
        ctx.strokeStyle=palette[1];
        ctx.lineWidth=Math.max(1,scale*.05);
        ctx.beginPath();ctx.ellipse(x,y,scale*radius*(.6+k),scale*radius*(.3+k*.5),0,0,Math.PI*2);ctx.stroke();
      }
      ctx.fillStyle=palette[1];
      for(let i=0;i<20;i++){
        const a=i/20*Math.PI*2+time*1.5,h=(Math.sin(time*2+i)*.5+.5)*height;
        const [x,y]=r.project(spot.x+Math.cos(a)*radius*.9,spot.y+Math.sin(a)*radius*.9,z+h);
        ctx.globalAlpha=.8;
        ctx.beginPath();ctx.arc(x,y,Math.max(1,scale*.045),0,Math.PI*2);ctx.fill();
      }
    }else{
      ctx.globalCompositeOperation='lighter';
      ctx.strokeStyle=palette[1];
      ctx.lineWidth=Math.max(1,scale*.035);
      for(let i=0;i<4;i++){
        if(Math.sin(time*13+i*2)<.2) continue;
        const a=i*1.7+Math.floor(time*6);
        ctx.beginPath();
        let [px,py]=r.project(spot.x+Math.cos(a)*radius,spot.y+Math.sin(a)*radius,z+height);
        ctx.moveTo(px,py);
        for(let k=1;k<=5;k++){
          [px,py]=r.project(spot.x+Math.cos(a+k*.3)*radius*(1-k*.12)+Math.sin(k*7+time*20)*.15,spot.y+Math.sin(a+k*.3)*radius*(1-k*.12),z+height*(1-k/5));
          ctx.lineTo(px,py);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
