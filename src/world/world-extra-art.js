import { clamp } from "../core/math.js";
import { figureKit } from "../characters/characters.js";

const quietExtra=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const alpha=(value)=>Math.round(clamp(value,0,1)*255).toString(16).padStart(2,'0');

export class WorldExtraArt {
  constructor(game){
    this.game=game;
  }

  time(){
    return quietExtra?.matches?0:this.game.time;
  }

  kit(spot,turn=0,ink=40){
    const {game}=this,r=game.sceneRenderer;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    return figureKit(r,(u,v,h)=>[spot.x+c*u-s*v,spot.y+s*u+c*v,z+h],{ink});
  }

  at(x,y,h=0){
    return this.game.sceneRenderer.project(x,y,this.game.world.groundHeight(x,y)+h);
  }

  tintGround(bounds,color,amount){
    const {ctx}=this.game.sceneRenderer;
    const [west,north,east,south]=bounds;
    ctx.save();
    ctx.beginPath();
    for(const [x,y] of [[west,north],[east,north],[east,south],[west,south]]) ctx.lineTo(...this.at(x,y));
    ctx.closePath();
    ctx.fillStyle=color+alpha(amount);
    ctx.fill();
    ctx.restore();
  }

  snowGround(bounds){
    this.tintGround(bounds,'#e9f2f8',.72);
    const {ctx,scale}=this.game.sceneRenderer;
    const [west,north,east,south]=bounds;
    ctx.save();
    ctx.fillStyle='#ffffff';
    for(let i=0;i<120;i++){
      const u=(Math.sin(i*12.9)*43758.5)%1,v=(Math.sin(i*78.2)*24634.6)%1;
      const [x,y]=this.at(west+(east-west)*Math.abs(u),north+(south-north)*Math.abs(v),.01);
      ctx.globalAlpha=.5;
      ctx.beginPath();ctx.ellipse(x,y,scale*.12,scale*.05,0,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  iceSpikes(spot,{count=5,size=1}={}){
    const kit=this.kit(spot,.3,40);
    const ice=['#f4fdff','#bfe9f7','#7cb7cf','#3a6a80'];
    for(let i=0;i<count;i++){
      const a=i*2.4,d=i?.25+(i%3)*.15:0,h=(1.2-i*.15)*size;
      kit.lathe([Math.cos(a)*d,Math.sin(a)*d,0],[Math.cos(a)*d*1.3,Math.sin(a)*d*1.3,h],[[0,.16*size],[1,0]],ice,{seg:5});
    }
    kit.draw();
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const [x,y]=this.at(spot.x,spot.y,.6*size);
    const glow=ctx.createRadialGradient(x,y,0,x,y,scale*1.1*size);
    glow.addColorStop(0,'#bfefff55');glow.addColorStop(1,'#bfefff00');
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=glow;ctx.fillRect(x-scale*1.1*size,y-scale*1.1*size,scale*2.2*size,scale*2.2*size);ctx.restore();
  }

  frozenTree(spot,{size=1}={}){
    const kit=this.kit(spot,.5,50);
    const wood=['#7a7884','#56545e','#3a3840','#1e1d22'];
    const frost=['#ffffff','#e3f4fb','#b2d4e2','#6e94a4'];
    kit.limb([0,0,0],[0,0,1.8*size],.12*size,.06*size,wood,{seg:6});
    for(const [u,v,h] of [[.5,.2,1.4],[-.4,.4,1.6],[.2,-.5,1.7],[-.3,-.3,1.25]]){
      kit.limb([0,0,h*.8*size],[u*size,v*size,h*size+.2],.04*size,.01,wood,{seg:5});
      kit.blob([u*size*.9,v*size*.9,h*size+.22],.08*size,.08*size,.05*size,frost,{seg:6});
    }
    kit.blob([0,0,1.85*size],.14*size,.14*size,.08*size,frost,{seg:7});
    kit.draw();
  }

  lavaCracks(bounds,{seed=1}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    this.tintGround(bounds,'#2a1612',.7);
    const [west,north,east,south]=bounds;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let k=0;k<9;k++){
      const u0=Math.abs(Math.sin(k*12.3+seed)),v0=Math.abs(Math.sin(k*45.1+seed));
      let x=west+(east-west)*u0,y=north+(south-north)*v0;
      const pulse=.6+.4*Math.sin(time*1.8+k);
      for(const [width,color,a] of [[.16,'#ff5a1a',.35],[.06,'#ffb04a',.8],[.02,'#fff2c0',1]]){
        ctx.strokeStyle=color;ctx.globalAlpha=a*pulse;ctx.lineWidth=Math.max(1,scale*width);
        ctx.beginPath();
        let px=x,py=y;
        ctx.moveTo(...this.at(px,py,.02));
        for(let j=0;j<6;j++){
          px+=Math.cos(k+j*1.7)*.5;py+=Math.sin(k*2+j*1.3)*.5;
          ctx.lineTo(...this.at(px,py,.02));
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  slagRocks(spot,{count=4}={}){
    const kit=this.kit(spot,.2,30);
    for(let i=0;i<count;i++){
      const a=i*2.2,d=i?.4:0;
      kit.lathe([Math.cos(a)*d,Math.sin(a)*d,0],[Math.cos(a)*d,Math.sin(a)*d,.45-i*.06],[[0,.32-i*.04],[.7,.22],[1,.05]],['#5a4a46','#3e322f','#271f1d','#120e0d'],{seg:6,ratio:1.2});
    }
    kit.draw();
  }

  embers(bounds,{count=40}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    const [west,north,east,south]=bounds;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<count;i++){
      const u=Math.abs(Math.sin(i*7.1)),v=Math.abs(Math.sin(i*3.3));
      const t=(time*.25+u)%1;
      const [x,y]=this.at(west+(east-west)*u+Math.sin(time+i)*.3,north+(south-north)*v,t*3);
      ctx.globalAlpha=Math.sin(t*Math.PI);
      ctx.fillStyle=i%3?'#ff9a3a':'#ffe0a0';
      ctx.beginPath();ctx.arc(x,y,Math.max(1,scale*.025),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  bookshelf(spot,{turn=0,length=1.6,tilt=0}={}){
    const kit=this.kit(spot,turn,60);
    const wood=['#8a5a3a','#663f26','#452a18','#24150b'];
    const box=(u,v,h,w,d,t,ramp)=>{
      const x0=u-w/2,x1=u+w/2,y0=v-d/2,y1=v+d/2,z0=h,z1=h+t;
      kit.shade([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],ramp);
      kit.shade([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],ramp);
      kit.shade([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],ramp);
    };
    box(-.05,0,0,.35,length,2.1+tilt,wood);
    const colors=[['#8a2a2a','#6a1e1e','#4a1414','#2a0a0a'],['#2a4a6a','#1e3650','#142436','#0a121c'],['#5a6a2a','#44501e','#2e3614','#181c0a'],['#9a7a3a','#7a5e2a','#56401c','#2e220e']];
    for(let shelf=0;shelf<4;shelf++){
      for(let b=0;b<9;b++){
        const v=-length/2+.1+b*(length-.2)/9,h=.12+shelf*.5,tall=.32+((b*7+shelf*3)%4)*.04;
        if((b+shelf)%7===3) continue;
        box(.12,v,h,.18,(length-.2)/9*.85,tall,colors[(b+shelf)%4]);
      }
    }
    kit.draw();
  }

  floodedFloor(bounds,{depth=.5}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    this.tintGround(bounds,'#2a5a6a',.45*depth+.2);
    const [west,north,east,south]=bounds;
    ctx.save();
    ctx.strokeStyle='#bfe9f5';
    ctx.lineWidth=1;
    for(let i=0;i<24;i++){
      const u=Math.abs(Math.sin(i*9.7)),v=Math.abs(Math.sin(i*4.1));
      const t=(time*.4+u)%1;
      const [x,y]=this.at(west+(east-west)*u,north+(south-north)*v,.02);
      ctx.globalAlpha=(1-t)*.5;
      ctx.beginPath();ctx.ellipse(x,y,scale*(.1+t*.5),scale*(.05+t*.25),0,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
  }

  floatingPages(spot,{count=10,radius=1.6}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    ctx.save();
    for(let i=0;i<count;i++){
      const a=time*.3+i*2.1,h=.6+Math.sin(time*.8+i)*.4+i%3*.3;
      const [x,y]=this.at(spot.x+Math.cos(a)*radius*(.5+i%4*.15),spot.y+Math.sin(a)*radius*(.5+i%4*.15),h);
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(time*2+i)*.6);
      ctx.fillStyle='#f4ecd8';ctx.fillRect(-scale*.09,-scale*.06,scale*.18,scale*.12);
      ctx.strokeStyle='#8a7a5a';ctx.lineWidth=1;
      for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(-scale*.07,-scale*.03+k*scale*.025);ctx.lineTo(scale*.07,-scale*.03+k*scale*.025);ctx.stroke();}
      ctx.restore();
    }
    ctx.restore();
  }

  rain(ctx,width,height,{amount=1,wind=.25}={}){
    const time=this.time();
    ctx.save();
    ctx.strokeStyle='#bcd2e0';
    ctx.lineWidth=1;
    ctx.globalAlpha=.45*amount;
    const drops=Math.round(260*amount);
    for(let i=0;i<drops;i++){
      const u=Math.abs(Math.sin(i*12.9898)*43758.5)%1,v=Math.abs(Math.sin(i*78.233)*24634.6)%1;
      const x=(u*width+time*wind*900)%width,y=(v*height+time*1300)%height;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-wind*14,y+18);ctx.stroke();
    }
    ctx.fillStyle='#ffffff';
    for(let i=0;i<40*amount;i++){
      const t=(time*2+i*.13)%1;
      const x=Math.abs(Math.sin(i*3.7))*width,y=Math.abs(Math.sin(i*9.1))*height;
      ctx.globalAlpha=(1-t)*.5*amount;
      ctx.beginPath();ctx.ellipse(x,y,2+t*7,1+t*3,0,0,Math.PI*2);ctx.strokeStyle='#dbe9f2';ctx.stroke();
    }
    ctx.restore();
  }

  snowfall(ctx,width,height,{amount=1}={}){
    const time=this.time();
    ctx.save();
    ctx.fillStyle='#ffffff';
    for(let i=0;i<180*amount;i++){
      const u=Math.abs(Math.sin(i*12.9898)*43758.5)%1,v=Math.abs(Math.sin(i*78.233)*24634.6)%1;
      const size=1+(i%3);
      const x=(u*width+Math.sin(time*.8+i)*20+time*15)%width,y=(v*height+time*(35+size*18))%height;
      ctx.globalAlpha=.5+size*.12;
      ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  lightning(ctx,width,height,{age=.1,seed=3}={}){
    const t=clamp(age/.6,0,1);
    ctx.save();
    ctx.fillStyle='#e8f0ff'+alpha((1-t)*.45);
    ctx.fillRect(0,0,width,height);
    if(t<.5){
      ctx.strokeStyle='#ffffff';
      ctx.shadowColor='#9fc4ff';ctx.shadowBlur=18;
      ctx.lineWidth=3;
      ctx.globalAlpha=1-t*2;
      let x=width*(.3+Math.abs(Math.sin(seed))*.4),y=0;
      ctx.beginPath();ctx.moveTo(x,y);
      while(y<height*.75){
        x+=(Math.sin(y*.05+seed*7)*.5)*40;y+=height*.06;
        ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  night(ctx,width,height,{amount=1}={}){
    const time=this.time();
    ctx.save();
    ctx.fillStyle='#0a1430'+alpha(amount*.55);
    ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#ffffff';
    for(let i=0;i<90;i++){
      const x=Math.abs(Math.sin(i*12.9)*43758.5)%1*width,y=Math.abs(Math.sin(i*78.2)*24634.6)%1*height*.35;
      ctx.globalAlpha=amount*(.3+.5*Math.abs(Math.sin(time*1.5+i)));
      ctx.beginPath();ctx.arc(x,y,i%7===0?1.6:.9,0,Math.PI*2);ctx.fill();
    }
    const moon=ctx.createRadialGradient(width*.82,height*.1,0,width*.82,height*.1,60);
    moon.addColorStop(0,'#fffbe8');moon.addColorStop(.4,'#f2ecd0');moon.addColorStop(.5,'#f2ecd033');moon.addColorStop(1,'#f2ecd000');
    ctx.globalAlpha=amount;ctx.fillStyle=moon;ctx.fillRect(width*.82-60,height*.1-60,120,120);
    ctx.restore();
  }

  windowGlow(spot,{height=.8,radius=.9}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    const [x,y]=this.at(spot.x,spot.y,height);
    const glow=ctx.createRadialGradient(x,y,0,x,y,scale*radius);
    glow.addColorStop(0,'#ffcf7a'+alpha(.55+.08*Math.sin(time*3+spot.x)));
    glow.addColorStop(1,'#ffcf7a00');
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=glow;ctx.fillRect(x-scale*radius,y-scale*radius,scale*radius*2,scale*radius*2);ctx.restore();
  }

  shoreWaves(from,to,{depth=.4}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    ctx.save();
    ctx.strokeStyle='#f4fbff';
    for(let k=0;k<3;k++){
      const t=(time*.5+k/3)%1;
      ctx.globalAlpha=Math.sin(t*Math.PI)*.8;
      ctx.lineWidth=Math.max(1,scale*.04);
      ctx.beginPath();
      for(let i=0;i<=16;i++){
        const s=i/16;
        const x=from.x+(to.x-from.x)*s,y=from.y+(to.y-from.y)*s;
        const nx=-(to.y-from.y),ny=to.x-from.x,len=Math.hypot(nx,ny)||1;
        const push=(1-t)*depth+Math.sin(s*9+time*2)*.05;
        const [px,py]=this.at(x+nx/len*push,y+ny/len*push,.02);
        i?ctx.lineTo(px,py):ctx.moveTo(px,py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  jumpingFish(spot,{phase=null,color='#c9d8e0'}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    const t=phase??((time*.45)%1);
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const jump=t<.5?Math.sin(t/.5*Math.PI):0;
    const [x,y]=r.project(spot.x+t*.6,spot.y,z+jump*.7);
    ctx.save();
    if(jump>0){
      ctx.translate(x,y);ctx.rotate(-Math.cos(t/.5*Math.PI)*.9);
      ctx.fillStyle=color;
      ctx.beginPath();ctx.ellipse(0,0,scale*.14,scale*.05,0,0,Math.PI*2);ctx.fill();
      ctx.beginPath();ctx.moveTo(-scale*.12,0);ctx.lineTo(-scale*.22,-scale*.06);ctx.lineTo(-scale*.22,scale*.06);ctx.fill();
      ctx.fillStyle='#1a2a30';ctx.beginPath();ctx.arc(scale*.08,-scale*.01,scale*.012,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    for(const [s,edge] of [[0,t<.1],[.6,t>.45&&t<.6]]){
      if(!edge) continue;
      const [sx,sy]=r.project(spot.x+s,spot.y,z+.01);
      ctx.save();ctx.strokeStyle='#ffffff';ctx.globalAlpha=.8;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.ellipse(sx,sy,scale*.2,scale*.09,0,0,Math.PI*2);ctx.stroke();ctx.restore();
    }
  }

  smith(spot,{turn=0,hammer=null}={}){
    const time=this.time();
    const swing=hammer??(Math.sin(time*3)*.5+.5);
    const kit=this.kit(spot,turn,70);
    const apron=['#6a4a32','#4c3424','#332318','#1a110b'];
    const skin=['#e0b48c','#b88a64','#86603f','#4e3422'];
    const iron=['#9aa0a8','#6a7078','#44484e','#22242a'];
    this.game.sceneRenderer.ring(spot,.3,'#090f1450');
    for(const side of [-1,1]){
      kit.limb([0,side*.1,.5],[0,side*.12,.05],.075,.065,['#3a3a40','#28282c','#1a1a1e','#0c0c0e'],{seg:7});
      kit.blob([.06,side*.12,.05],.12,.07,.06,['#3a2a1e','#2a1e15','#1b130d','#0d0906'],{seg:7});
    }
    kit.lathe([0,0,.45],[0,0,1.05],[[0,.24],[.5,.27],[1,.2]],['#8a7a6a','#6a5a4c','#4a3e34','#26201a'],{seg:12,ratio:1.15});
    kit.lathe([0,0,.4],[0,0,.95],[[0,.25],[1,.22]],apron,{seg:12,ratio:1.15,arc:[-Math.PI/2-.9,-Math.PI/2+.9]});
    kit.blob([.02,0,1.2],.13,.12,.13,skin,{seg:10});
    kit.lathe([.1,0,1.1],[.14,0,.92],[[0,.1],[1,.03]],['#8a5a3a','#6a4028','#4a2a18','#24140a'],{seg:8});
    kit.lathe([-.02,0,1.26],[-.02,0,1.36],[[0,.13],[1,.1]],['#5a4a3a','#3e3226','#2a2018','#14100a'],{seg:10});
    const hand=[.45,.2,.8+swing*.55];
    kit.limb([0,.28,1.0],[.25,.3,.95+swing*.2],.07,.06,skin,{seg:7});
    kit.limb([.25,.3,.95+swing*.2],hand,.06,.055,skin,{seg:7});
    kit.limb(hand,[hand[0]+.05,hand[1],hand[2]+.35],.025,.025,['#8a6a4e','#634a35','#423024','#241911'],{seg:5});
    kit.lathe([hand[0]-.06,hand[1],hand[2]+.38],[hand[0]+.16,hand[1],hand[2]+.38],[[0,.07],[1,.07]],iron,{seg:8,roll:Math.PI/2});
    kit.limb([0,-.28,1.0],[.4,-.15,.78],.07,.06,skin,{seg:7});
    kit.limb([.4,-.15,.78],[.55,-.05,.72],.02,.02,iron,{seg:5});
    kit.lathe([.55,0,0],[.55,0,.45],[[0,.2],[.5,.12],[1,.16]],iron,{seg:8});
    kit.lathe([.4,0,.48],[.85,0,.55],[[0,.04],[.3,.15],[1,.06]],iron,{seg:8,roll:Math.PI/2,ratio:.6});
    kit.lathe([.58,-.05,.62],[.75,-.05,.63],[[0,.03],[1,.025]],['#ffe0a0','#ff9a3a','#c8501a','#6a200a'],{seg:6,roll:Math.PI/2});
    kit.draw();
    if(swing<.15){
      const r=this.game.sceneRenderer,{ctx,scale}=r;
      const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
      const c=Math.cos(turn),s=Math.sin(turn);
      const [x,y]=r.project(spot.x+c*.62-s*-.05,spot.y+s*.62+c*-.05,z+.64);
      ctx.save();ctx.globalCompositeOperation='lighter';
      for(let i=0;i<14;i++){
        const a=i/14*Math.PI*2,d=scale*(.15+(i%3)*.1);
        ctx.strokeStyle='#ffd27a';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d*.6-scale*.05);ctx.stroke();
      }
      ctx.restore();
    }
  }

  merchantCart(spot,{turn=0}={}){
    const kit=this.kit(spot,turn,60);
    const wood=['#a77b52','#7a5636','#523822','#2c1d11'];
    const canvas=['#e9dcc0','#c9b894','#9a8a66','#5e5238'];
    const box=(u,v,h,w,d,t,ramp)=>{
      const x0=u-w/2,x1=u+w/2,y0=v-d/2,y1=v+d/2,z0=h,z1=h+t;
      kit.shade([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],ramp);
      kit.shade([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],ramp);
      kit.shade([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],ramp);
    };
    for(const side of [-1,1]){
      kit.lathe([0,side*.62,.32],[0,side*.68,.32],[[0,.32],[1,.32]],wood,{seg:12});
      for(let k=0;k<6;k++){const a=k/6*Math.PI*2;kit.line([[0,side*.69,.32],[Math.cos(a)*.28,side*.69,.32+Math.sin(a)*.28]],wood[2],.02,{halo:false});}
    }
    box(0,0,.35,1.3,1.1,.35,wood);
    for(let k=0;k<5;k++){
      const u=-.55+k*.27;
      kit.lathe([u,-.55,.7],[u,.55,.7],[[0,.03],[1,.03]],wood,{seg:5,roll:Math.PI/2});
    }
    kit.lathe([-.65,0,.7],[.65,0,.72],[[0,.55],[.5,.6],[1,.55]],canvas,{seg:12,roll:Math.PI/2,arc:[0,Math.PI]});
    for(let k=0;k<4;k++) kit.lathe([-.4+k*.25,-.2+k*.1,.7],[-.4+k*.25,-.2+k*.1,.88],[[0,.08],[1,.07]],[['#c9a36a','#a07a40','#6e5028','#3a2a12'],['#7a9a4a','#5a7a34','#3c5222','#1e2a10']][k%2],{seg:8});
    kit.limb([.65,.3,.4],[1.3,.3,.3],.03,.03,wood,{seg:5});
    kit.limb([.65,-.3,.4],[1.3,-.3,.3],.03,.03,wood,{seg:5});
    kit.draw();
  }
}

export function drawTitleScreen(ctx,width,height,{time=0,title='CODESOUL',subtitle='Drücke eine Taste'}={}){
  const still=quietExtra?.matches;
  ctx.save();
  const bg=ctx.createRadialGradient(width/2,height*.45,0,width/2,height*.45,Math.max(width,height)*.75);
  bg.addColorStop(0,'#2a2230');bg.addColorStop(.6,'#120e16');bg.addColorStop(1,'#050407');
  ctx.fillStyle=bg;ctx.fillRect(0,0,width,height);
  for(let k=0;k<6;k++){
    const t=still?0:(time*.03+k/6)%1;
    const y=height*(.55+k*.07),drift=Math.sin(time*.2+k)*40;
    const fog=ctx.createLinearGradient(0,y-60,0,y+60);
    fog.addColorStop(0,'#8a809600');fog.addColorStop(.5,'#8a8096'+alpha(.12+k*.02));fog.addColorStop(1,'#8a809600');
    ctx.fillStyle=fog;
    ctx.fillRect(-100+drift+t*20,y-60,width+200,120);
  }
  ctx.fillStyle='#08060a';
  ctx.beginPath();ctx.moveTo(0,height);
  for(let i=0;i<=40;i++){const x=i/40*width,y=height*.72-Math.abs(Math.sin(i*.7))*height*.12-(i===20?height*.2:0)-(i===21||i===19?height*.12:0);ctx.lineTo(x,y);}
  ctx.lineTo(width,height);ctx.fill();
  const eye=ctx.createRadialGradient(width/2,height*.3,0,width/2,height*.3,height*.25);
  eye.addColorStop(0,'#ff8a6e55');eye.addColorStop(1,'#ff8a6e00');
  ctx.fillStyle=eye;ctx.fillRect(0,0,width,height);
  const size=Math.min(width*.11,120);
  ctx.font='600 '+size+'px "Cormorant Garamond", "Times New Roman", serif';
  ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.letterSpacing=(size*.18)+'px';
  ctx.shadowColor='#d9b35a';ctx.shadowBlur=size*.3;
  ctx.fillStyle='#e9d9b0';
  ctx.fillText(title,width/2,height*.38);
  ctx.shadowBlur=0;ctx.letterSpacing='0px';
  ctx.strokeStyle='#b89a5e';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(width*.32,height*.47);ctx.lineTo(width*.68,height*.47);ctx.stroke();
  ctx.font='400 '+Math.max(13,size*.17)+'px system-ui, sans-serif';
  ctx.fillStyle='#d9cbb8';
  ctx.globalAlpha=still?.8:.45+.4*Math.abs(Math.sin(time*1.4));
  ctx.fillText(subtitle,width/2,height*.84);
  ctx.restore();
}

export function drawLoadingScreen(ctx,width,height,{area='Halle des Auges',tip='Rollen macht dich kurz unverwundbar.',progress=.5,time=0}={}){
  ctx.save();
  ctx.fillStyle='#08070a';ctx.fillRect(0,0,width,height);
  const glow=ctx.createRadialGradient(width*.7,height*.4,0,width*.7,height*.4,width*.5);
  glow.addColorStop(0,'#3a2a3a');glow.addColorStop(1,'#08070a');
  ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
  ctx.font='600 '+Math.max(24,height*.06)+'px "Cormorant Garamond", "Times New Roman", serif';
  ctx.fillStyle='#e9dfcb';ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.fillText(area,width*.08,height*.78);
  ctx.font='400 '+Math.max(13,height*.022)+'px system-ui, sans-serif';
  ctx.fillStyle='#b8ac98';
  ctx.fillText(tip,width*.08,height*.84);
  ctx.fillStyle='#2a2430';ctx.fillRect(width*.08,height*.88,width*.3,3);
  ctx.fillStyle='#d9b35a';ctx.fillRect(width*.08,height*.88,width*.3*clamp(progress,0,1),3);
  const spin=quietExtra?.matches?0:time*2;
  ctx.translate(width*.92,height*.88);ctx.rotate(spin);
  ctx.strokeStyle='#d9b35a';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*1.4);ctx.stroke();
  ctx.restore();
}

export function drawMapIcon(ctx,x,y,size,kind){
  ctx.save();
  ctx.translate(x,y);
  const s=size/40;
  ctx.scale(s,s);
  ctx.fillStyle='#14110f';ctx.strokeStyle='#d9b35a';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,0,18,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(kind==='rest'){
    ctx.fillStyle='#ffcf7a';
    ctx.beginPath();ctx.moveTo(-6,10);ctx.lineTo(-4,-8);ctx.quadraticCurveTo(0,-14,4,-8);ctx.lineTo(6,10);ctx.closePath();ctx.fill();
  }else if(kind==='boss'){
    ctx.fillStyle='#e9dfcb';
    ctx.beginPath();ctx.arc(0,-2,9,Math.PI,0);ctx.lineTo(9,6);ctx.lineTo(-9,6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#14110f';ctx.beginPath();ctx.arc(-4,-1,2.5,0,Math.PI*2);ctx.arc(4,-1,2.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e9dfcb';for(let k=-1;k<=1;k++) ctx.fillRect(k*3.5-1,6,2,4);
  }else if(kind==='merchant'){
    ctx.fillStyle='#d9b35a';
    ctx.beginPath();ctx.moveTo(-9,-4);ctx.lineTo(9,-4);ctx.lineTo(7,10);ctx.lineTo(-7,10);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#d9b35a';ctx.beginPath();ctx.arc(0,-4,5,Math.PI,0);ctx.stroke();
  }else if(kind==='casino'){
    ctx.fillStyle='#ff4fd8';
    ctx.font='700 18px serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText('♠',-5,1);ctx.fillStyle='#ffe27a';ctx.fillText('♦',5,1);
  }else if(kind==='shrine'){
    ctx.strokeStyle='#9fdcff';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(0,11);ctx.moveTo(-8,-3);ctx.lineTo(8,-3);ctx.stroke();
  }
  ctx.restore();
}
