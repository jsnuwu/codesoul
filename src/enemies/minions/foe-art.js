import { clamp } from "../../core/math.js";
import { figureKit, figureTint } from "../../characters/characters.js";

const quietFoes=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const boneRamp=['#f2ead6','#cfc3a6','#93876c','#4f4836'];
const rust=['#b07a5a','#7d5038','#523221','#2a190f'];
const darkSteel=['#8d93a3','#565b68','#33363f','#16171c'];
const leatherRamp=['#8a6a4e','#634a35','#423024','#241911'];
const eliteStyles={
  frenzied:{color:'#ff4b38',label:'Rasend'},
  armored:{color:'#d9b35a',label:'Gepanzert'},
  spectral:{color:'#9fd8ff',label:'Geisterhaft'},
  venom:{color:'#9be35a',label:'Giftig'}
};

export class FoeArt {
  constructor(game){
    this.game=game;
  }

  time(){
    return quietFoes?.matches?0:this.game.time;
  }

  kit(spot,turn=0,ink=50,size=1){
    const {game}=this,r=game.sceneRenderer;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    return figureKit(r,(u,v,h)=>[spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size],{ink});
  }

  halo(spot,height,radius,color,alpha){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const [x,y]=r.project(spot.x,spot.y,z+height);
    const size=Math.max(1,scale*radius);
    const glow=ctx.createRadialGradient(x,y,0,x,y,size);
    glow.addColorStop(0,color+Math.round(clamp(alpha,0,1)*255).toString(16).padStart(2,'0'));
    glow.addColorStop(1,color+'00');
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=glow;
    ctx.fillRect(x-size,y-size,size*2,size*2);
    ctx.restore();
  }

  poseOf(pose){
    return {idle:{raise:0,lunge:0,crouch:0},windup:{raise:1,lunge:-.12,crouch:.08},strike:{raise:-.6,lunge:.28,crouch:.04}}[pose]??{raise:0,lunge:0,crouch:0};
  }

  skeletonWarrior(spot,{turn=0,pose='idle',size=1}={}){
    const time=this.time(),p=this.poseOf(pose);
    const kit=this.kit(spot,turn,60,size);
    const step=Math.sin(time*3)*.04;
    this.game.sceneRenderer.ring(spot,.3*size,'#090f1450');
    for(const side of [-1,1]){
      kit.limb([0,side*.09,.5-p.crouch],[.06+p.lunge*(side>0?1:-.3),side*.1,.26],.03,.028,boneRamp,{seg:6});
      kit.limb([.06+p.lunge*(side>0?1:-.3),side*.1,.26],[.02+p.lunge*(side>0?1:-.3)+step*side,side*.1,.03],.028,.024,boneRamp,{seg:6});
      kit.blob([.08+p.lunge*(side>0?1:-.3)+step*side,side*.1,.03],.07,.035,.03,boneRamp,{seg:6});
    }
    kit.lathe([0,0,.46-p.crouch],[0,0,.56-p.crouch],[[0,.13],[1,.1]],boneRamp,{seg:9});
    kit.limb([0,0,.55-p.crouch],[p.lunge*.5,0,.95-p.crouch],.03,.03,boneRamp,{seg:6});
    for(let k=0;k<4;k++) kit.lathe([p.lunge*.3,0,.66+k*.07-p.crouch],[p.lunge*.3,0,.69+k*.07-p.crouch],[[0,.15-k*.012],[1,.15-k*.012]],boneRamp,{seg:10,arc:[-Math.PI*.95,Math.PI*.95]});
    kit.lathe([p.lunge*.4,0,.86-p.crouch],[p.lunge*.4,0,1.0-p.crouch],[[0,.18],[1,.14]],rust,{seg:10,ratio:1.1});
    const head=[p.lunge*.55+.02,0,1.12-p.crouch];
    kit.blob(head,.1,.09,.1,boneRamp,{seg:9});
    kit.blob([head[0]+.07,0,head[2]-.06],.05,.07,.04,boneRamp,{seg:7});
    for(const eye of [-1,1]) kit.blob([head[0]+.085,eye*.035,head[2]+.01],.02,.025,.025,['#1a0c08','#0d0604','#050202','#000000'],{seg:5});
    kit.lathe([head[0]-.02,0,head[2]+.02],[head[0]-.02,0,head[2]+.14],[[0,.12],[.6,.1],[1,.02]],rust,{seg:9});
    const arm=side=>side>0?[[.05,.17,.9-p.crouch],[.2+p.lunge,.25,.75+p.raise*.35-p.crouch],[.32+p.lunge*1.4,.2,.68+p.raise*.6-p.crouch]]:[[.05,-.17,.9-p.crouch],[.18,-.26,.68],[.26,-.22,.5]];
    for(const side of [-1,1]){
      const [a,b,c]=arm(side);
      kit.limb(a,b,.026,.024,boneRamp,{seg:5});
      kit.limb(b,c,.024,.02,boneRamp,{seg:5});
    }
    const [,,hand]=arm(1);
    const tip=[hand[0]+.35+p.lunge*.4,hand[1]+.05,hand[2]+.55*(p.raise>0?1:-.2)+.2];
    kit.limb(hand,tip,.03,.012,['#d7dce2','#9aa1ab','#5e636c','#2c2f35'],{seg:4});
    kit.lathe([.26,-.28,.5],[.32,-.36,.55],[[0,.22],[1,.2]],rust,{seg:10,roll:Math.PI/2});
    kit.draw();
    const glowEye=this.game.sceneRenderer;
    for(const eye of [-1,1]){
      const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
      const c=Math.cos(turn),s=Math.sin(turn);
      const u=(head[0]+.09)*size,v=eye*.035*size;
      const [x,y]=glowEye.project(spot.x+c*u-s*v,spot.y+s*u+c*v,z+(head[2]+.01)*size);
      glowEye.ctx.fillStyle='#ff9a4a';
      glowEye.ctx.beginPath();glowEye.ctx.arc(x,y,Math.max(1.2,glowEye.scale*.02),0,Math.PI*2);glowEye.ctx.fill();
    }
  }

  archer(spot,{turn=0,draw=.6,size=1}={}){
    const time=this.time();
    const kit=this.kit(spot,turn,60,size);
    const cloak=['#5d6a4a','#424d35','#2d3524','#171c12'];
    this.game.sceneRenderer.ring(spot,.28*size,'#090f1450');
    for(const side of [-1,1]){
      kit.limb([0,side*.08,.5],[.03+side*.06,side*.12,.24],.05,.045,leatherRamp,{seg:6});
      kit.limb([.03+side*.06,side*.12,.24],[side*.08,side*.12,.03],.045,.04,leatherRamp,{seg:6});
      kit.blob([side*.08+.05,side*.12,.04],.08,.045,.04,leatherRamp,{seg:6});
    }
    kit.lathe([0,0,.3],[0,0,.95],[[0,.2],[.4,.17],[.8,.16],[1,.12]],cloak,{seg:12,ratio:1.12});
    kit.line([[.16,.15,.92],[.17,-.14,.55]],leatherRamp[1],.025,{halo:false});
    kit.lathe([-.17,.06,.55],[-.2,.08,1.0],[[0,.06],[1,.07]],leatherRamp,{seg:8});
    for(let k=0;k<4;k++) kit.line([[-.19,.04+k*.02,.98],[-.22,.03+k*.02,1.12]],'#d9c79a',.008,{halo:false});
    kit.blob([0,0,1.08],.1,.09,.1,['#e9c9a6','#c49d7a','#8f6c52','#5a4232'],{seg:9});
    kit.lathe([-.02,0,1.0],[-.08,0,1.28],[[0,.15],[.5,.13],[1,.02]],cloak,{seg:10,arc:[-Math.PI/2+.7,Math.PI*1.5-.7]});
    const pull=clamp(draw,0,1);
    const bowHand=[.5,.02,.98],string=[.22-pull*.25,.06,.98];
    kit.limb([.05,.16,.92],[.28,.1,.96],.035,.03,cloak,{seg:6});
    kit.limb([.28,.1,.96],bowHand,.03,.028,cloak,{seg:6});
    kit.limb([.05,-.16,.92],[string[0]+.02,-.08,.94],.035,.03,cloak,{seg:6});
    kit.limb([string[0]+.02,-.08,.94],string,.03,.028,cloak,{seg:6});
    const bend=.08+pull*.1;
    const top=[bowHand[0]-bend,.02,1.5],bottom=[bowHand[0]-bend,.02,.46];
    kit.line([top,[bowHand[0]+.04,.02,1.24],bowHand,[bowHand[0]+.04,.02,.72],bottom],'#7a4f2c',.025,{halo:false});
    kit.line([top,string,bottom],'#efe8d6',.006,{halo:false});
    if(pull>.1) kit.line([string,[bowHand[0]+.25,.02,.98]],'#c9a36a',.012,{halo:false});
    kit.draw();
    if(pull>.85){
      const r=this.game.sceneRenderer,{ctx,scale}=r;
      const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
      const c=Math.cos(turn),s=Math.sin(turn);
      const [x,y]=r.project(spot.x+c*(bowHand[0]+.25)*size,spot.y+s*(bowHand[0]+.25)*size,z+bowHand[2]*size);
      ctx.save();ctx.globalCompositeOperation='lighter';
      ctx.fillStyle='#fff0c0'+Math.round((.5+.5*Math.sin(time*20))*200).toString(16).padStart(2,'0');
      ctx.beginPath();ctx.arc(x,y,scale*.06,0,Math.PI*2);ctx.fill();ctx.restore();
    }
  }

  arrow(from,to,{progress=.5,height=1}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const t=clamp(progress,0,1);
    const z=from.elevation??this.game.world.groundHeight(from.x,from.y);
    const x=from.x+(to.x-from.x)*t,y=from.y+(to.y-from.y)*t,h=z+height+Math.sin(t*Math.PI)*.4;
    const back=.4;
    const len=Math.hypot(to.x-from.x,to.y-from.y)||1;
    const [hx,hy]=r.project(x,y,h),[tx,ty]=r.project(x-(to.x-from.x)/len*back,y-(to.y-from.y)/len*back,h+.05);
    ctx.save();
    ctx.strokeStyle='#8a5a34';ctx.lineWidth=Math.max(1,scale*.02);
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(hx,hy);ctx.stroke();
    ctx.fillStyle='#c9ced6';ctx.beginPath();ctx.arc(hx,hy,Math.max(1.5,scale*.03),0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e8e0cc';ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(tx-scale*.05,ty-scale*.04);ctx.lineTo(tx+scale*.02,ty-scale*.01);ctx.fill();
    ctx.globalAlpha=.4;ctx.strokeStyle='#ffffff';ctx.lineWidth=1;
    const [sx,sy]=r.project(x-(to.x-from.x)/len*1.2,y-(to.y-from.y)/len*1.2,h+.1);
    ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(tx,ty);ctx.stroke();
    ctx.restore();
  }

  shieldGuard(spot,{turn=0,guard=true,size=1,pose='idle'}={}){
    const p=this.poseOf(pose);
    const kit=this.kit(spot,turn,60,size);
    const tabard=['#3d5a8a','#2c4268','#1d2d48','#0f1828'];
    this.game.sceneRenderer.ring(spot,.34*size,'#090f1450');
    for(const side of [-1,1]){
      kit.limb([0,side*.1,.52],[.05,side*.13,.26],.07,.06,darkSteel,{seg:7});
      kit.limb([.05,side*.13,.26],[.0,side*.13,.03],.06,.055,darkSteel,{seg:7});
      kit.blob([.07,side*.13,.04],.11,.06,.05,darkSteel,{seg:7});
    }
    kit.lathe([0,0,.35],[0,0,.62],[[0,.23],[1,.19]],tabard,{seg:12,ratio:1.15});
    kit.lathe([0,0,.6],[0,0,1.0],[[0,.2],[.5,.22],[1,.17]],darkSteel,{seg:12,ratio:1.18});
    kit.panel([[.24,-.06,.45],[.24,.06,.45],[.24,.06,.98],[.24,-.06,.98]],tabard[0]);
    for(const side of [-1,1]) kit.blob([0,side*.27,.97],.13,.11,.1,darkSteel,{seg:9});
    kit.lathe([0,0,1.0],[0,0,1.3],[[0,.13],[.6,.13],[.9,.1],[1,.04]],darkSteel,{seg:12});
    kit.panel([[.13,-.08,1.15],[.13,.08,1.15],[.13,.08,1.17],[.13,-.08,1.17]],'#07070a');
    kit.line([[0,0,1.3],[-.05,0,1.45],[-.2,0,1.4]],'#c23b3b',.04,{halo:false});
    const shieldOut=guard?.32:.22;
    const s0=[shieldOut,-.25,.45+(guard?.15:0)];
    kit.shade([[s0[0],s0[1]-.22,s0[2]+.55],[s0[0]+.02,s0[1]+.22,s0[2]+.55],[s0[0]+.03,s0[1]+.22,s0[2]],[s0[0]+.02,s0[1],s0[2]-.15],[s0[0],s0[1]-.22,s0[2]]],
      ['#c9cfd8','#8d95a3','#5a616e','#2c3038']);
    kit.panel([[s0[0]+.04,s0[1]-.05,s0[2]+.45],[s0[0]+.04,s0[1]+.05,s0[2]+.45],[s0[0]+.05,s0[1]+.05,s0[2]+.05],[s0[0]+.05,s0[1]-.05,s0[2]+.05]],tabard[0]);
    kit.panel([[s0[0]+.045,s0[1]-.17,s0[2]+.3],[s0[0]+.045,s0[1]+.17,s0[2]+.3],[s0[0]+.05,s0[1]+.17,s0[2]+.22],[s0[0]+.05,s0[1]-.17,s0[2]+.22]],tabard[0]);
    const hand=[.3+p.lunge,.24,.85+p.raise*.4];
    kit.limb([.0,.27,.92],hand,.05,.045,darkSteel,{seg:6});
    kit.limb(hand,[hand[0]+.15+p.lunge,hand[1]+.02,hand[2]+1.0*(p.raise>=0?1:.2)],.025,.015,['#d7dce2','#9aa1ab','#5e636c','#2c2f35'],{seg:5});
    kit.draw();
  }

  elite(spot,{style='frenzied',height=1.2,radius=.7}={}){
    const time=this.time(),r=this.game.sceneRenderer,{ctx,scale}=r;
    const look=eliteStyles[style]??eliteStyles.frenzied;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    this.halo(spot,height*.5,radius*1.6,look.color,.25+.08*Math.sin(time*3));
    ctx.save();
    const [cx,cy]=r.project(spot.x,spot.y,z+.03);
    ctx.strokeStyle=look.color;
    ctx.lineWidth=Math.max(1,scale*.04);
    ctx.globalAlpha=.8;
    ctx.setLineDash([scale*.14,scale*.08]);
    ctx.lineDashOffset=-time*scale;
    ctx.beginPath();ctx.ellipse(cx,cy,scale*radius,scale*radius*.5,0,0,Math.PI*2);ctx.stroke();
    ctx.setLineDash([]);
    const [tx,ty]=r.project(spot.x,spot.y,z+height+.35);
    ctx.globalAlpha=1;
    ctx.fillStyle=look.color;
    ctx.shadowColor=look.color;ctx.shadowBlur=scale*.2;
    ctx.beginPath();
    const w=scale*.16;
    ctx.moveTo(tx-w,ty);ctx.lineTo(tx-w*.6,ty-w*.9);ctx.lineTo(tx-w*.2,ty-w*.3);ctx.lineTo(tx,ty-w*1.1);ctx.lineTo(tx+w*.2,ty-w*.3);ctx.lineTo(tx+w*.6,ty-w*.9);ctx.lineTo(tx+w,ty);
    ctx.closePath();ctx.fill();
    ctx.shadowBlur=0;
    ctx.font='600 '+Math.max(9,scale*.17)+'px system-ui, sans-serif';
    ctx.textAlign='center';
    ctx.fillStyle='#ffffff';
    ctx.fillText(look.label,tx,ty-w*1.4);
    if(style==='frenzied'||style==='venom'){
      for(let i=0;i<10;i++){
        const k=(time*1.1+i*.1)%1,a=i*2.4;
        const [x,y]=r.project(spot.x+Math.cos(a)*radius*.7,spot.y+Math.sin(a)*radius*.7,z+k*height*1.3);
        ctx.globalAlpha=(1-k)*.8;
        ctx.fillStyle=look.color;
        ctx.beginPath();ctx.arc(x,y,Math.max(1,scale*.03),0,Math.PI*2);ctx.fill();
      }
    }
    ctx.restore();
  }

  dissolve(spot,{age=.5,height=1.2,color='#ffb489',radius=.6}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const t=clamp(age,0,1);
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    ctx.save();
    ctx.font='700 '+Math.max(8,scale*.22)+'px monospace';
    for(let i=0;i<40;i++){
      const hash=Math.sin(i*45.17)*43758.5,u=hash-Math.floor(hash);
      const a=i*2.39,start=(i%10)/10*height;
      const drift=t*(.6+u*1.2);
      const [x,y]=r.project(spot.x+Math.cos(a)*(radius*u*.6+drift*.5),spot.y+Math.sin(a)*(radius*u*.6+drift*.5),z+start+drift*1.2);
      ctx.globalAlpha=Math.max(0,1-t*1.15)*(.6+u*.4);
      ctx.fillStyle=i%3?color:'#ffffff';
      ctx.fillText('01<>/+=#%'[i%9],x,y);
    }
    const [cx,cy]=r.project(spot.x,spot.y,z+.03);
    ctx.globalAlpha=(1-t)*.6;
    ctx.fillStyle='#1a1410';
    ctx.beginPath();ctx.ellipse(cx,cy,scale*radius*(1+t),scale*radius*.5*(1+t),0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  fordRaider(spot,{turn=0,pose='idle',phase2=false,size=1.5}={}){
    const time=this.time(),p=this.poseOf(pose);
    const kit=this.kit(spot,turn,80,size);
    const coat=phase2?['#7a3a32','#5a2620','#3a1814','#1e0b09']:['#5e5446','#443c32','#2e2821','#171310'];
    this.game.sceneRenderer.ring(spot,.4*size,'#090f1460');
    for(const side of [-1,1]){
      kit.limb([0,side*.11,.55-p.crouch],[.08+p.lunge*(side>0?1:-.4),side*.15,.28],.08,.07,leatherRamp,{seg:7});
      kit.limb([.08+p.lunge*(side>0?1:-.4),side*.15,.28],[.02+p.lunge*(side>0?1:-.4),side*.15,.03],.07,.065,leatherRamp,{seg:7});
      kit.blob([.09+p.lunge*(side>0?1:-.4),side*.15,.05],.12,.07,.06,['#3a2a1e','#2a1e15','#1b130d','#0d0906'],{seg:7});
    }
    for(let i=0;i<8;i++){
      const a=Math.PI*.6+i/7*Math.PI*.8,sway=Math.sin(time*2+i)*.04;
      kit.shade([[-.12,Math.sin(a)*.2,1.0-p.crouch],[-.12,Math.sin(a+.15)*.22,1.0-p.crouch],[Math.cos(a)*.45+sway,Math.sin(a+.15)*.5,.12+(i%2)*.08],[Math.cos(a)*.42+sway,Math.sin(a)*.46,.18]],coat);
    }
    kit.lathe([p.lunge*.2,0,.42-p.crouch],[p.lunge*.3,0,1.05-p.crouch],[[0,.24],[.4,.27],[.8,.26],[1,.2]],coat,{seg:12,ratio:1.12});
    kit.lathe([p.lunge*.25,0,.5-p.crouch],[p.lunge*.25,0,.58-p.crouch],[[0,.27],[1,.27]],leatherRamp,{seg:12,ratio:1.12});
    kit.blob([.25+p.lunge*.25,0,.54-p.crouch],.03,.06,.05,['#ffe2a0','#d9a84a','#94672c','#4f3314'],{seg:6});
    for(const side of [-1,1]) kit.blob([p.lunge*.3,side*.3,1.0-p.crouch],.15,.12,.12,rust,{seg:9});
    const head=[.05+p.lunge*.4,0,1.2-p.crouch];
    kit.blob(head,.13,.12,.13,['#c99a7a','#a07858','#704f3a','#3e2a1e'],{seg:10});
    kit.lathe([head[0]-.02,0,head[2]-.02],[head[0]-.08,0,head[2]+.2],[[0,.17],[.5,.15],[1,.05]],coat,{seg:12,arc:[-Math.PI/2+.75,Math.PI*1.5-.75]});
    kit.lathe([head[0]+.08,0,head[2]-.12],[head[0]+.11,0,head[2]-.26],[[0,.09],[1,.03]],['#4a3a2e','#33281f','#221a14','#110d0a'],{seg:8});
    kit.panel([[head[0]+.12,.02,head[2]+.04],[head[0]+.12,.08,head[2]+.04],[head[0]+.12,.08,head[2]-.01],[head[0]+.12,.02,head[2]-.01]],'#111111');
    for(const eye of [-1]) kit.blob([head[0]+.12,eye*.045,head[2]+.02],.015,.02,.015,phase2?['#ffffff','#ffb0a0','#ff4b38','#7a1a10']:['#ffffff','#e0e0e0','#a0a0a0','#606060'],{seg:5});
    const hand=[.3+p.lunge,.28,.95+p.raise*.55-p.crouch];
    kit.limb([0,.3,1.0-p.crouch],hand,.07,.06,coat,{seg:7});
    const shaft=[hand[0]+.05,hand[1],hand[2]+(p.raise>0?1.1:p.raise<0?-.4:.5)];
    kit.limb([hand[0]-.25,hand[1],hand[2]-(p.raise>0?.3:0)],shaft,.03,.03,['#5a4632','#3e3022','#2a2017','#15100b'],{seg:6});
    kit.lathe([shaft[0],shaft[1],shaft[2]],[shaft[0]+.28,shaft[1],shaft[2]-.12],[[0,.04],[1,.02]],darkSteel,{seg:6});
    kit.shade([[shaft[0]+.05,shaft[1],shaft[2]+.05],[shaft[0]+.45,shaft[1],shaft[2]-.25],[shaft[0]+.35,shaft[1],shaft[2]-.45],[shaft[0]+.05,shaft[1],shaft[2]-.15]],
      ['#d7dce2','#9aa1ab','#5e636c','#2c2f35']);
    kit.limb([0,-.3,1.0-p.crouch],[.25,-.32,.7],.065,.055,coat,{seg:7});
    kit.draw();
    if(phase2) this.halo(spot,1.0*size,1.4*size,'#ff4b38',.25+.08*Math.sin(time*4));
  }

  reedWarden(spot,{turn=0,pose='idle',phase2=false,size=1.5,walk=null}={}){
    const time=this.time(),p=this.poseOf(pose);
    const bob=walk===null?0:Math.abs(Math.sin(walk))*.04;
    const kit=this.kit({...spot,elevation:(spot.elevation??this.game.world.groundHeight(spot.x,spot.y))+bob*size},turn,80,size);
    const reed=phase2?['#a8e0d0','#6fb3a0','#447a6a','#20423a']:['#c9d68a','#97a85e','#66773a','#36421f'];
    const body=['#6f8a7a','#4e6658','#34473c','#1b261f'];
    this.game.sceneRenderer.ring(spot,.38*size,'#090f1460');
    for(const side of [-1,1]){
      const stride=walk===null?0:Math.sin(walk+(side>0?0:Math.PI))*.2;
      const lift=walk===null?0:Math.max(0,Math.sin(walk+(side>0?0:Math.PI)))*.07;
      const foot=p.lunge*(side>0?1:-.4)+stride;
      kit.limb([0,side*.1,.6],[.05+foot*.6,side*.14,.3+lift],.06,.055,body,{seg:7});
      kit.limb([.05+foot*.6,side*.14,.3+lift],[foot,side*.14,.03+lift],.055,.05,body,{seg:7});
    }
    for(let i=0;i<14;i++){
      const a=i/14*Math.PI*2,sway=Math.sin(time*2.2+i*.7)*.05;
      kit.lathe([Math.cos(a)*.2,Math.sin(a)*.2,.15],[Math.cos(a)*.32+sway,Math.sin(a)*.32,.75+((i*5)%3)*.12],[[0,.04],[1,.01]],reed,{seg:4});
    }
    kit.lathe([p.lunge*.2,0,.55],[p.lunge*.3,0,1.15],[[0,.2],[.5,.22],[1,.16]],body,{seg:12,ratio:1.1});
    for(let k=0;k<3;k++) kit.lathe([p.lunge*.25,0,.7+k*.14],[p.lunge*.25,0,.74+k*.14],[[0,.22],[1,.22]],reed,{seg:12,ratio:1.1});
    const head=[.04+p.lunge*.4,0,1.3];
    kit.blob(head,.12,.11,.12,body,{seg:10});
    kit.panel([[head[0]+.11,-.06,head[2]+.02],[head[0]+.11,.06,head[2]+.02],[head[0]+.11,.06,head[2]-.02],[head[0]+.11,-.06,head[2]-.02]],phase2?'#bff4ff':'#e9f6c0');
    for(let i=0;i<9;i++){
      const a=-Math.PI*.4+i/8*Math.PI*.8,sway=Math.sin(time*1.8+i)*.04;
      kit.lathe([head[0]-.04,Math.sin(a)*.08,head[2]+.08],[head[0]-.18+sway,Math.sin(a)*.22,head[2]+.45+Math.cos(a)*.15],[[0,.025],[1,.005]],reed,{seg:4});
    }
    const hand=[.28+p.lunge,.24,.98+p.raise*.4];
    kit.limb([0,.26,1.08],hand,.05,.045,body,{seg:6});
    kit.limb([0,-.26,1.08],[.3+p.lunge,-.18,.95+p.raise*.3],.05,.045,body,{seg:6});
    const angle=p.raise>0?1.2:p.raise<0?-.15:.6;
    const base=[hand[0]-.6*Math.cos(angle),.0,hand[2]-.6*Math.sin(angle)];
    const tip=[hand[0]+1.1*Math.cos(angle),.0,hand[2]+1.1*Math.sin(angle)];
    kit.limb(base,tip,.025,.025,['#8a6a4e','#634a35','#423024','#241911'],{seg:6});
    kit.shade([[tip[0],.0,tip[2]],[tip[0]+.35*Math.cos(angle)-.15*Math.sin(angle),.0,tip[2]+.35*Math.sin(angle)+.15*Math.cos(angle)],[tip[0]+.55*Math.cos(angle),.0,tip[2]+.55*Math.sin(angle)],[tip[0]+.2*Math.cos(angle)+.08*Math.sin(angle),.0,tip[2]+.2*Math.sin(angle)-.08*Math.cos(angle)]],
      phase2?['#e0fbff','#9fd8ff','#5aa0c8','#2a5a78']:['#eef0e1','#b8bea8','#7e846e','#43473a']);
    kit.draw();
    if(phase2){
      const r=this.game.sceneRenderer,{ctx,scale}=r;
      const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
      ctx.save();
      ctx.fillStyle='#bff4ff';
      for(let i=0;i<16;i++){
        const k=(time*.9+i/16)%1,a=i*2.4;
        const [x,y]=r.project(spot.x+Math.cos(a)*.5*size,spot.y+Math.sin(a)*.5*size,z+(1.4-k*1.3)*size);
        ctx.globalAlpha=k*.8;
        ctx.beginPath();ctx.ellipse(x,y,scale*.02,scale*.04,0,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
      this.halo(spot,1*size,1.3*size,'#6fd0ff',.22);
    }
  }

  eyeKeeper(spot,{turn=0,pose='idle',phase2=false,size=1.6}={}){
    const time=this.time(),p=this.poseOf(pose);
    const kit=this.kit(spot,turn,90,size);
    const stone=['#b3a59a','#857870','#564c48','#2c2625'];
    const glow=phase2?['#ffffff','#ffc8a8','#ff7a4a','#8a2a12']:['#ffffff','#ffd9b8','#e89a6a','#7a4a2a'];
    this.game.sceneRenderer.ring(spot,.45*size,'#090f1460');
    for(const side of [-1,1]){
      kit.limb([0,side*.16,.5-p.crouch],[.06+p.lunge*(side>0?.8:-.3),side*.2,.25],.11,.1,stone,{seg:7});
      kit.blob([.08+p.lunge*(side>0?.8:-.3),side*.2,.08],.16,.12,.1,stone,{seg:7});
    }
    kit.lathe([p.lunge*.2,0,.42-p.crouch],[p.lunge*.3,0,1.1-p.crouch],[[0,.26],[.3,.32],[.7,.33],[1,.24]],stone,{seg:10,ratio:1.15});
    if(phase2) for(let k=0;k<5;k++){
      const a=-Math.PI/2+(k-2)*.35;
      kit.line([[Math.cos(a)*.3+p.lunge*.25,Math.sin(a)*.3,.55+k*.08-p.crouch],[Math.cos(a)*.32+p.lunge*.25,Math.sin(a+.1)*.32,.75+k*.06-p.crouch]],glow[2],.02,{halo:false});
    }
    for(const side of [-1,1]){
      kit.blob([p.lunge*.3,side*.36,1.02-p.crouch],.2,.17,.16,stone,{seg:9});
      for(let k=0;k<2;k++) kit.lathe([p.lunge*.3-.05,side*(.38+k*.08),1.15-p.crouch],[p.lunge*.3-.1,side*(.48+k*.1),1.42-p.crouch-k*.1],[[0,.05],[1,0]],stone,{seg:5});
    }
    const head=[.06+p.lunge*.4,0,1.28-p.crouch];
    kit.blob(head,.17,.17,.16,stone,{seg:10});
    kit.blob([head[0]+.12,0,head[2]],.07,.1,.08,['#1a1214','#0e0a0b','#060405','#000000'],{seg:8});
    kit.blob([head[0]+.17,0,head[2]],.035,.05,.05,glow,{seg:7});
    for(const side of [-1,1]){
      const hand=side>0?[.35+p.lunge,.36,.8+p.raise*.7-p.crouch]:[.3+p.lunge*.6,-.36,.75+p.raise*.5-p.crouch];
      kit.limb([p.lunge*.3,side*.4,.98-p.crouch],hand,.1,.09,stone,{seg:7});
      kit.blob(hand,.14,.13,.13,stone,{seg:8});
    }
    kit.draw();
    this.halo({x:spot.x+Math.cos(turn)*head[0]*size,y:spot.y+Math.sin(turn)*head[0]*size,elevation:spot.elevation},head[2]*size,.6*size,glow[2],phase2?.45:.25);
    if(phase2) this.halo(spot,.8*size,.7*size,glow[2],.35);
  }

  windupMarker(spot,{progress=.5,radius=1.6,color='#ff5a46'}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const t=clamp(progress,0,1);
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const [x,y]=r.project(spot.x,spot.y,z+.02);
    ctx.save();
    ctx.strokeStyle=color;
    ctx.lineWidth=Math.max(1,scale*.04);
    ctx.globalAlpha=.7;
    ctx.beginPath();ctx.ellipse(x,y,scale*radius,scale*radius*.5,0,0,Math.PI*2);ctx.stroke();
    ctx.fillStyle=color+'40';
    ctx.beginPath();ctx.ellipse(x,y,scale*radius*t,scale*radius*.5*t,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  creepySpider(spot,{turn=0,size=1.3,pose='idle',scuttle=null}={}){
    const time=this.time(),p=this.poseOf(pose);
    const walk=scuttle??time*9;
    const chitin=['#5a4a52','#3a2e36','#241c22','#0f0b0e'];
    const belly=['#6a5060','#45303e','#2a1c26','#120a10'];
    const hair='#2a2228';
    const kit=this.kit(spot,turn,110,size);
    this.game.sceneRenderer.ring(spot,.6*size,'#090f1470');
    const rear=p.raise>0?.18:0;
    for(let side of [-1,1]) for(let leg=0;leg<4;leg++){
      const phase=walk+leg*1.6+(side>0?Math.PI:0);
      const lift=Math.max(0,Math.sin(phase))*.12;
      const reach=Math.cos(phase)*.08;
      const root=[.15-leg*.12,side*.12,.32+rear*(leg===0?1:0)];
      const knee=[.25-leg*.18+reach,side*(.5+leg*.04),.7+lift+(leg===0?rear*1.6:0)];
      const foot=[.4-leg*.32+reach*1.6+(leg===0?p.lunge*1.4:0),side*(.82+leg*.05),lift*.4+(leg===0?rear*1.2:0)];
      kit.limb(root,knee,.04,.03,chitin,{seg:6});
      kit.blob(knee,.035,.035,.035,chitin,{seg:6});
      kit.limb(knee,foot,.03,.012,chitin,{seg:6});
      for(let h=0;h<4;h++){
        const t=.2+h*.2;
        const at=[root[0]+(knee[0]-root[0])*t,root[1]+(knee[1]-root[1])*t,root[2]+(knee[2]-root[2])*t];
        kit.line([at,[at[0]+.02,at[1]+side*.04,at[2]+.06]],hair,.006,{halo:false});
        const bt=[knee[0]+(foot[0]-knee[0])*t,knee[1]+(foot[1]-knee[1])*t,knee[2]+(foot[2]-knee[2])*t];
        kit.line([bt,[bt[0]-.03,bt[1]+side*.04,bt[2]+.04]],hair,.005,{halo:false});
      }
    }
    const pulse=quietFoes?.matches?0:Math.sin(time*2.4)*.03;
    kit.lathe([-.25,0,.32],[-1.05,0,.48],[[0,.18],[.25,.42+pulse],[.6,.5+pulse],[.85,.4],[1,.12]],belly,{seg:14,ratio:.85,roll:Math.PI/2});
    for(let k=0;k<5;k++){
      const u=-.45-k*.13;
      kit.blob([u,0,.85-Math.abs(k-2)*.05+pulse],.05,.08-Math.abs(k-2)*.012,.03,['#c8e06a','#94b03a','#5e7420','#2e3a10'],{seg:6});
      for(const side of [-1,1]) kit.blob([u-.04,side*(.24-Math.abs(k-2)*.02),.72-Math.abs(k-2)*.05+pulse],.035,.03,.02,['#c8e06a','#94b03a','#5e7420','#2e3a10'],{seg:5});
    }
    for(let k=0;k<44;k++){
      const a=k/44*Math.PI*2*1.7,u=-.36-((k*7)%11)*.06;
      kit.line([[u,Math.cos(a)*.42,.5+Math.sin(a)*.38],[u-.05,Math.cos(a)*.56,.5+Math.sin(a)*.52]],'#1a1218',.014,{halo:false});
    }
    kit.blob([-1.0,0,.4],.08,.08,.08,['#e8dcc0','#bfae88','#867650','#4a4028'],{seg:6});
    kit.blob([.0,0,.42+rear*.6],.26,.24,.18,chitin,{seg:11});
    for(let k=0;k<16;k++){const a=k/16*Math.PI*2;kit.line([[Math.cos(a)*.2,Math.sin(a)*.2,.52+rear*.6],[Math.cos(a)*.27,Math.sin(a)*.27,.62+rear*.6]],'#1a1218',.01,{halo:false});}
    const head=[.28+p.lunge*.5,0,.45+rear*1.1];
    kit.blob(head,.16,.17,.14,chitin,{seg:10});
    const eyes=[[.13,-.05,.1,.035],[.13,.05,.1,.035],[.11,-.12,.08,.025],[.11,.12,.08,.025],[.08,-.08,.15,.022],[.08,.08,.15,.022],[.05,-.15,.12,.018],[.05,.15,.12,.018]];
    for(const [u,v,h,r] of eyes) kit.blob([head[0]+u,v,head[2]+h-.05],r,r,r,['#ffd0c8','#ff3b2f','#a0130c','#3a0402'],{seg:6});
    for(const side of [-1,1]){
      const open=p.raise>0?.08:Math.max(0,Math.sin(time*5))*.03;
      kit.limb([head[0]+.12,side*.05,head[2]-.06],[head[0]+.26,side*(.06+open),head[2]-.2],.035,.02,['#3a2a1e','#1e140e','#120b07','#050302'],{seg:5});
      kit.lathe([head[0]+.26,side*(.06+open),head[2]-.2],[head[0]+.3,side*(.03+open*.5),head[2]-.34],[[0,.02],[1,0]],['#e8e0d0','#b0a898','#706858','#383028'],{seg:4});
      kit.limb([head[0]+.1,side*.12,head[2]-.04],[head[0]+.25+p.lunge*.3,side*.2,head[2]+.05+rear*.4],.025,.018,chitin,{seg:5});
    }
    kit.draw();
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    const world=(u,v,h)=>r.project(spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const [u,v,h,rad] of eyes){
      const [x,y]=world(head[0]+u+.02,v,head[2]+h-.05);
      const glow=ctx.createRadialGradient(x,y,0,x,y,scale*rad*3*size);
      glow.addColorStop(0,'#ff5a46c0');glow.addColorStop(1,'#ff5a4600');
      ctx.fillStyle=glow;ctx.fillRect(x-scale*rad*3*size,y-scale*rad*3*size,scale*rad*6*size,scale*rad*6*size);
    }
    ctx.restore();
    ctx.save();
    for(const side of [-1,1]){
      const t=(time*.7+(side>0?.5:0))%1;
      const [x0,y0]=world(head[0]+.3,side*.03,head[2]-.34);
      const [x1,y1]=world(head[0]+.3,side*.03,head[2]-.34-t*.35);
      ctx.strokeStyle='#9be35a';ctx.globalAlpha=.8*(1-t*.5);ctx.lineWidth=Math.max(1,scale*.018);
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
      ctx.fillStyle='#b9f07a';
      ctx.beginPath();ctx.ellipse(x1,y1,scale*.025,scale*.035,0,0,Math.PI*2);ctx.fill();
    }
    const [px,py]=world(head[0]+.35,0,.0);
    ctx.globalAlpha=.55;ctx.fillStyle='#6fae3a';
    ctx.beginPath();ctx.ellipse(px,py,scale*.18*size,scale*.08*size,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  spiderLair(spot,{radius=2.2,eggs=4}={}){
    const time=this.time(),r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const at=(a,d,h=0)=>r.project(spot.x+Math.cos(a)*d,spot.y+Math.sin(a)*d,z+h);
    ctx.save();
    ctx.strokeStyle='#e8e6f0';
    ctx.lineWidth=Math.max(1,scale*.012);
    ctx.globalAlpha=.55;
    for(let k=0;k<10;k++){
      const a=k/10*Math.PI*2;
      ctx.beginPath();ctx.moveTo(...at(a,.1,.02));ctx.lineTo(...at(a+Math.sin(k)*.08,radius,.02+((k%3)*.4)));ctx.stroke();
    }
    for(let ring=1;ring<=6;ring++){
      const d=radius*ring/6;
      ctx.beginPath();
      for(let k=0;k<=10;k++){
        const a=k/10*Math.PI*2;
        const [x,y]=at(a,d*(.92+Math.sin(k*3+ring)*.06),.02+((k%3)*.4)*ring/6);
        k?ctx.quadraticCurveTo(...at(a-Math.PI/10,d*.85,.02),x,y):ctx.moveTo(x,y);
      }
      ctx.stroke();
    }
    ctx.restore();
    for(let i=0;i<eggs;i++){
      const a=i*2.1+.4,d=radius*.55;
      const egg={x:spot.x+Math.cos(a)*d,y:spot.y+Math.sin(a)*d,elevation:z};
      const kit=this.kit(egg,a,20);
      const wobble=quietFoes?.matches?0:Math.sin(time*3+i)*.02;
      kit.blob([0,0,.18],.17+wobble,.15,.2,['#e9e4c8','#c2bc96','#8a845c','#4a4630'],{seg:9});
      kit.blob([.06,0,.2],.06,.06,.08,['#6a8a3a','#4a6a28','#2e4618','#16240a'],{seg:6});
      kit.line([[.05,-.1,.1],[.08,.05,.3],[0,.12,.2]],'#c8c0ac',.008,{halo:false});
      kit.draw();
    }
    ctx.save();
    for(let i=0;i<3;i++){
      const a=i*2.5+1;
      const [x,y]=at(a,radius*.8,.02);
      ctx.fillStyle='#d9d4c4';
      ctx.globalAlpha=.85;
      ctx.beginPath();ctx.ellipse(x,y,scale*.12,scale*.06,a,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#8a8272';ctx.lineWidth=1;
      for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(x-scale*.1,y+(k-1)*scale*.02);ctx.lineTo(x+scale*.1,y+(k-1)*scale*.02);ctx.stroke();}
    }
    ctx.restore();
  }
  sluiceWarden(spot,{turn=0,pose='idle',phase2=false,size=1.6}={}){
    const time=this.time(),p=this.poseOf(pose);
    const kit=this.kit(spot,turn,120,size);
    const iron=phase2?['#d9b8a8','#9a7a6e','#5e4a44','#2e2422']:['#b9c4c0','#7d8c88','#4e5c5a','#262e2e'];
    const bronze=['#f2d08a','#c99a4a','#8a6424','#4a3410'];
    const pipe=['#9ab0aa','#6a807a','#44544f','#222c2a'];
    const water=phase2?['#ffffff','#ffd9c8','#ff9a7a','#8a3a2a']:['#ffffff','#bff4ff','#5ac8e8','#1a5a78'];
    this.game.sceneRenderer.ring(spot,.55*size,'#090f1470');
    for(const side of [-1,1]){
      const stepOut=p.lunge*(side>0?1:-.4);
      kit.limb([0,side*.22,.6-p.crouch],[.06+stepOut,side*.3,.3],.14,.12,iron,{seg:9});
      kit.blob([.06+stepOut,side*.3,.3],.1,.1,.1,bronze,{seg:7});
      kit.limb([.06+stepOut,side*.3,.3],[.1+stepOut,side*.32,.06],.12,.11,iron,{seg:9});
      kit.blob([.18+stepOut,side*.33,.06],.22,.15,.07,iron,{seg:9});
      for(let k=0;k<3;k++) kit.blob([.3+stepOut,side*(.24+k*.08),.08],.025,.025,.025,bronze,{seg:5});
    }
    const lean=p.lunge*.3;
    kit.lathe([lean,0,.45-p.crouch],[lean,0,1.2-p.crouch],[[0,.32],[.3,.4],[.7,.42],[1,.3]],iron,{seg:14,ratio:1.12});
    for(let row=0;row<4;row++) for(let k=0;k<7;k++){
      const a=-Math.PI/2+(k-3)*.32;
      kit.blob([lean+Math.cos(a)*.42,Math.sin(a)*.42,.58+row*.16-p.crouch],.018,.018,.018,phase2?['#fff2c0','#ffb04a','#c8641a','#6a2a08']:bronze,{seg:4});
    }
    const gauge=[lean+.43,-.14,.95-p.crouch];
    kit.lathe([gauge[0]-.02,gauge[1],gauge[2]],[gauge[0]+.05,gauge[1],gauge[2]],[[0,.11],[1,.1]],bronze,{seg:12,roll:Math.PI/2});
    kit.lathe([gauge[0]+.05,gauge[1],gauge[2]],[gauge[0]+.06,gauge[1],gauge[2]],[[0,.085],[1,.085]],['#fbf6e8','#e8e0c8','#b8ae94','#6e6650'],{seg:12,roll:Math.PI/2});
    const needle=phase2?.9+Math.sin(time*18)*.15:-.6+Math.sin(time*1.3)*.25;
    kit.line([[gauge[0]+.07,gauge[1],gauge[2]],[gauge[0]+.07,gauge[1]+Math.sin(needle)*.07,gauge[2]+Math.cos(needle)*.07]],phase2?'#ff3b2f':'#2a2a2a',.012,{halo:false});
    for(const side of [-1,1]){
      kit.limb([lean-.1,side*.25,1.15-p.crouch],[lean-.38,side*.35,.8-p.crouch],.05,.05,pipe,{seg:7});
      kit.limb([lean-.38,side*.35,.8-p.crouch],[lean-.3,side*.32,.45-p.crouch],.05,.05,pipe,{seg:7});
      kit.blob([lean-.38,side*.35,.8-p.crouch],.07,.07,.07,bronze,{seg:7});
    }
    const gear=[lean-.42,0,1.05-p.crouch];
    const spin=time*(phase2?3.5:1.2);
    kit.lathe([gear[0]-.04,0,gear[2]],[gear[0]+.04,0,gear[2]],[[0,.34],[1,.34]],bronze,{seg:16,roll:Math.PI/2});
    for(let k=0;k<10;k++){
      const a=spin+k/10*Math.PI*2;
      kit.blob([gear[0],Math.cos(a)*.38,gear[2]+Math.sin(a)*.38],.04,.05,.05,bronze,{seg:5});
    }
    kit.blob([gear[0]-.05,0,gear[2]],.06,.08,.08,iron,{seg:7});
    const head=[.1+lean*1.4,0,1.42-p.crouch];
    kit.blob(head,.24,.23,.22,bronze,{seg:12});
    kit.lathe([head[0]+.14,0,head[2]],[head[0]+.24,0,head[2]],[[0,.13],[1,.12]],bronze,{seg:12,roll:Math.PI/2});
    kit.lathe([head[0]+.24,0,head[2]],[head[0]+.25,0,head[2]],[[0,.1],[1,.1]],water,{seg:12,roll:Math.PI/2});
    for(const side of [-1,1]) kit.lathe([head[0]+.02,side*.2,head[2]],[head[0]+.02,side*.27,head[2]],[[0,.07],[1,.06]],bronze,{seg:10});
    kit.limb([head[0]-.05,0,head[2]+.2],[head[0]-.25,0,head[2]+.42],.03,.03,pipe,{seg:6});
    const arm=p.raise>0?1:p.raise<0?-.5:0;
    const slab=(u,v,z)=>[u+p.lunge*.6,v,z+arm*.75-p.crouch];
    for(const side of [-1,1]){
      const shoulder=[lean,side*.46,1.08-p.crouch];
      const hand=slab(.62,side*.5,.85);
      const elbow=[(shoulder[0]+hand[0])/2-.06,side*.66,(shoulder[2]+hand[2])/2-.1];
      kit.blob(shoulder,.2,.18,.16,iron,{seg:10});
      kit.blob([shoulder[0],shoulder[1]*1.1,shoulder[2]+.12],.08,.08,.08,bronze,{seg:6});
      kit.limb(shoulder,elbow,.12,.1,pipe,{seg:9});
      kit.blob(elbow,.1,.1,.1,bronze,{seg:7});
      kit.limb(elbow,hand,.11,.1,iron,{seg:9});
    }
    kit.shade([slab(.64,-.72,.55),slab(.74,.72,.55),slab(.76,.72,1.25),slab(.66,-.72,1.25)],['#8a9a96','#5e6e6a','#3a4846','#1c2423']);
    kit.shade([slab(.74,-.72,.55),slab(.86,.72,.55),slab(.88,.72,1.25),slab(.76,-.72,1.25)],['#8a9a96','#5e6e6a','#3a4846','#1c2423']);
    for(const z of [.66,.9,1.14]) kit.line([slab(.89,-.7,z),slab(.9,.7,z)],'#c99a4a',.03,{halo:false});
    for(const v of [-.5,0,.5]) for(const z of [.66,.9,1.14]) kit.blob(slab(.9,v,z),.022,.022,.022,bronze,{seg:4});
    kit.lathe(slab(.9,0,.9),slab(.95,0,.9),[[0,.16],[1,.14]],bronze,{seg:12,roll:Math.PI/2});
    for(let k=0;k<6;k++){
      const a=spin*.5+k/6*Math.PI*2;
      kit.line([slab(.95,0,.9),slab(.96,Math.cos(a)*.14,.9+Math.sin(a)*.14)],'#8a6424',.02,{halo:false});
    }
    for(const side of [-1,1]){
      const swing=Math.sin(time*2+side)*.06;
      kit.line([slab(.7,side*.7,1.25),slab(.6+swing,side*.85,.95),slab(.55-swing,side*.9,.6)],'#8a8a86',.025,{halo:false});
    }
    kit.draw();
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    const world=(u,v,h)=>r.project(spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const [px,py]=world(head[0]+.26,0,head[2]);
    const port=ctx.createRadialGradient(px,py,0,px,py,scale*.3*size);
    port.addColorStop(0,(phase2?'#ffb08a':'#9fefff')+'e0');port.addColorStop(1,(phase2?'#ff5a3a':'#3ac8e8')+'00');
    ctx.fillStyle=port;ctx.fillRect(px-scale*.3*size,py-scale*.3*size,scale*.6*size,scale*.6*size);
    ctx.restore();
    ctx.save();
    for(const [u,v,h] of [[lean-.38,.35,.45],[lean-.38,-.35,.45],[.1,.3,.3],[.1,-.3,.3]]){
      for(let k=0;k<6;k++){
        const t=(time*1.6+k/6+u)%1;
        const [x,y]=world(u+t*.05,v*(1+t*.2),h-t*h);
        ctx.globalAlpha=(1-t)*.85;
        ctx.fillStyle=water[1];
        ctx.beginPath();ctx.ellipse(x,y,scale*.02*size,scale*.035*size,0,0,Math.PI*2);ctx.fill();
      }
    }
    if(phase2){
      for(let k=0;k<14;k++){
        const t=(time*.9+k/14)%1;
        const side=k%2?1:-1;
        const [x,y]=world(lean-.3-t*.3,side*(.2+t*.3),1.3+t*1.1);
        const size2=scale*(.12+t*.35)*size;
        const steam=ctx.createRadialGradient(x,y,0,x,y,size2);
        steam.addColorStop(0,'#f4f4f4'+Math.round((1-t)*150).toString(16).padStart(2,'0'));
        steam.addColorStop(1,'#f4f4f400');
        ctx.globalAlpha=1;ctx.fillStyle=steam;
        ctx.fillRect(x-size2,y-size2,size2*2,size2*2);
      }
    }
    const [wx,wy]=world(.3,0,.01);
    ctx.globalAlpha=.45;
    ctx.fillStyle=phase2?'#5a2a22':'#2a6a88';
    ctx.beginPath();ctx.ellipse(wx,wy,scale*.9*size,scale*.42*size,0,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=.6;ctx.strokeStyle=water[1];ctx.lineWidth=1;
    for(let k=0;k<2;k++){
      const t=(time*.8+k*.5)%1;
      ctx.beginPath();ctx.ellipse(wx,wy,scale*(.3+t*.7)*size,scale*(.14+t*.32)*size,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.restore();
    if(phase2) this.halo(spot,1*size,1.5*size,'#ff6a3a',.2+.08*Math.sin(time*6));
  }
  seaSerpent(spot,{turn=0,pose='idle',phase2=false,size=1.6,rise=1}={}){
    const time=this.time(),p=this.poseOf(pose);
    const scales=phase2?['#7a9a8a','#3e5e56','#22362f','#0c1814']:['#8ab89a','#4e7e6a','#2e5244','#132820'];
    const belly=['#d9e0c4','#a8b394','#717a60','#3a3f30'];
    const fin=phase2?['#ff9a8a','#c8483a','#7a1e16','#3a0a06']:['#9ae0d0','#4aa898','#2a6a60','#123430'];
    const glow=phase2?'#ff5a46':'#6af0e0';
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    const world=(u,v,h)=>r.project(spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size);
    const wave=time*1.6;
    ctx.save();
    const [cx,cy]=world(-.6,0,0);
    ctx.globalAlpha=.55;
    ctx.fillStyle=phase2?'#2a1418':'#0e3a4a';
    ctx.beginPath();ctx.ellipse(cx,cy,scale*2.4*size,scale*1.1*size,0,0,Math.PI*2);ctx.fill();
    ctx.restore();
    const humps=[[-2.2,.6,.55],[-1.2,-.4,.7]];
    for(const [u,v,hgt] of humps){
      const kit=this.kit(spot,turn,40,size);
      const h=hgt*rise+Math.sin(wave+u)*.06;
      let prev=[u-.5,v,-.1];
      for(let k=1;k<=6;k++){
        const a=k/6*Math.PI;
        const next=[u-.5*Math.cos(a),v+.05*k/6,-.1+Math.sin(a)*h];
        kit.limb(prev,next,.2,.2,scales,{seg:10});
        if(k<6) kit.lathe([next[0],next[1],next[2]+.15],[next[0]-.08,next[1],next[2]+.38],[[0,.05],[1,0]],fin,{seg:4});
        prev=next;
      }
      kit.draw();
      for(const side of [-1,1]){
        const [x,y]=world(u+side*.48,v+side*.05,.01);
        ctx.save();ctx.strokeStyle='#d9f6ff';ctx.globalAlpha=.7;ctx.lineWidth=Math.max(1,scale*.03);
        const t=(time*.9+u)%1;
        ctx.beginPath();ctx.ellipse(x,y,scale*(.15+t*.35)*size,scale*(.07+t*.16)*size,0,0,Math.PI*2);ctx.stroke();ctx.restore();
      }
    }
    const kit=this.kit(spot,turn,120,size);
    const lean=p.raise>0?-.35:p.raise<0?.5:0;
    const pts=[];
    for(let i=0;i<=9;i++){
      const t=i/9;
      const sway=Math.sin(wave+t*3)*.15*t;
      const arc=t*Math.PI*(.62+(p.raise<0?.25:p.raise>0?-.08:0));
      const radius=1.7*rise;
      const u=-.3+radius*(1-Math.cos(arc))*.9+lean*t*t+p.lunge*t*1.2;
      const h=-.15+radius*Math.sin(arc)*1.25+(p.raise>0?t*t*.35:0);
      pts.push([u,sway,h]);
    }
    for(let i=1;i<pts.length;i++){
      const w0=.38-i*.018,w1=.38-(i+1)*.018;
      kit.limb(pts[i-1],pts[i],w0+.04,w1+.04,scales,{seg:12});
      const mid=pts[i-1].map((v,k)=>(v+pts[i][k])/2);
      kit.blob([mid[0]+w0*.8,mid[1],mid[2]],.05,w0*.75,.12,belly,{seg:6});
      kit.lathe([mid[0]-w0*.7,mid[1],mid[2]+.02],[mid[0]-w0*.7-.28,mid[1],mid[2]+.12],[[0,.07],[1,0]],fin,{seg:4});
      if(i%2) for(const side of [-1,1]) kit.blob([mid[0]+.05,mid[1]+side*w0*.9,mid[2]],.025,.025,.025,[glow,glow,glow,glow],{seg:4});
    }
    const neck=pts[pts.length-1];
    const head=[neck[0]+.45,neck[1],neck[2]-.02];
    const jaw=p.raise>0?.35:p.raise<0?.15:.08+Math.max(0,Math.sin(time*1.5))*.06;
    kit.lathe([neck[0]-.15,neck[1],neck[2]+.05],[head[0]+.6,head[1],head[2]+.02],[[0,.3],[.35,.34],[.75,.22],[1,.1]],scales,{seg:12,roll:Math.PI/2,ratio:.8});
    kit.lathe([neck[0],neck[1],neck[2]-.1-jaw*.2],[head[0]+.55,head[1],head[2]-.22-jaw],[[0,.22],[.7,.15],[1,.06]],belly,{seg:10,roll:Math.PI/2,ratio:.6});
    for(let k=0;k<6;k++){
      const u=neck[0]+.15+k*.08;
      for(const side of [-1,1]){
        kit.lathe([u,neck[1]+side*.1,head[2]-.06],[u+.01,neck[1]+side*.1,head[2]-.16],[[0,.018],[1,0]],['#ffffff','#e8e4d8','#a8a290','#5e584a'],{seg:4});
        kit.lathe([u,neck[1]+side*.08,head[2]-.16-jaw*.9],[u+.01,neck[1]+side*.08,head[2]-.06-jaw*.9],[[0,.016],[1,0]],['#ffffff','#e8e4d8','#a8a290','#5e584a'],{seg:4});
      }
    }
    for(const side of [-1,1]){
      kit.blob([head[0]+.05,side*.17,head[2]+.12],.06,.04,.04,['#ffffff',glow,glow,'#000000'],{seg:6});
      for(let k=0;k<4;k++){
        const a=k*.35;
        kit.lathe([neck[0]-.05+k*.06,side*.16,head[2]+.1],[neck[0]-.35-k*.05,side*(.4+k*.08),head[2]+.35+a*.3],[[0,.04],[1,0]],fin,{seg:4});
      }
      kit.shade([[neck[0]-.05,side*.17,head[2]+.12],[neck[0]-.4,side*.48,head[2]+.5],[neck[0]-.5,side*.55,head[2]+.1],[neck[0]-.2,side*.2,head[2]-.05]],fin);
    }
    for(let k=0;k<3;k++) kit.lathe([neck[0]-.05-k*.12,0,head[2]+.2],[neck[0]-.25-k*.15,0,head[2]+.55-k*.08],[[0,.05],[1,0]],['#e9e4d6','#c4bda8','#8c8570','#4e4a3c'],{seg:5});
    kit.draw();
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const side of [-1,1]){
      const [x,y]=world(head[0]+.07,side*.17,head[2]+.12);
      const g=ctx.createRadialGradient(x,y,0,x,y,scale*.25*size);
      g.addColorStop(0,glow+'e0');g.addColorStop(1,glow+'00');
      ctx.fillStyle=g;ctx.fillRect(x-scale*.25*size,y-scale*.25*size,scale*.5*size,scale*.5*size);
    }
    if(p.raise>0){
      const [mx,my]=world(head[0]+.45,0,head[2]-.1-jaw*.5);
      const g=ctx.createRadialGradient(mx,my,0,mx,my,scale*.5*size);
      g.addColorStop(0,(phase2?'#ffd0c0':'#e0fbff')+'f0');g.addColorStop(1,(phase2?'#ff5a46':'#3ac8e8')+'00');
      ctx.fillStyle=g;ctx.fillRect(mx-scale*.5*size,my-scale*.5*size,scale*size,scale*size);
    }
    ctx.restore();
    ctx.save();
    const [bx,by]=world(pts[0][0],0,0);
    ctx.strokeStyle='#e9fbff';ctx.lineWidth=Math.max(1,scale*.035);
    for(let k=0;k<3;k++){
      const t=(time*.7+k/3)%1;
      ctx.globalAlpha=(1-t)*.8;
      ctx.beginPath();ctx.ellipse(bx,by,scale*(.45+t*1.1)*size,scale*(.2+t*.5)*size,0,0,Math.PI*2);ctx.stroke();
    }
    ctx.fillStyle='#e9fbff';
    for(let k=0;k<14;k++){
      const t=(time*1.4+k/14)%1,a=k*2.4;
      const [x,y]=world(pts[1][0]+Math.cos(a)*.35,Math.sin(a)*.35,pts[1][2]*(1-t));
      ctx.globalAlpha=(1-t)*.8;
      ctx.beginPath();ctx.ellipse(x,y,scale*.02*size,scale*.04*size,0,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    if(phase2) this.halo(spot,2*size,1.8*size,'#ff5a46',.18+.06*Math.sin(time*5));
  }
  bellFounder(spot,{turn=0,pose='idle',phase2=false,size=1.7}={}){
    const time=this.time(),p=this.poseOf(pose);
    const kit=this.kit(spot,turn,130,size);
    const bronze=phase2?['#ffd9a0','#c98a4a','#7e4a24','#3a1e0e']:['#f2c88a','#b9844e','#7a5330','#3a2614'];
    const soot=['#5a5250','#3c3634','#262220','#110f0e'];
    const leather=['#7a5a44','#56402f','#3a2a1f','#1c140e'];
    const iron=['#9a948e','#6a6460','#43403c','#1e1c1a'];
    const molten=phase2?['#ffffff','#fff2b0','#ffb04a','#d0501a']:['#fff4c8','#ffc870','#e07a2a','#8a3a12'];
    const rivet=['#ffe3a8','#d0a060','#8a6430','#4a3010'];
    const lean=p.lunge*.35,crouch=p.crouch;
    const breath=Math.sin(time*1.6)*.02;
    this.game.sceneRenderer.ring(spot,.7*size,'#090f1478');
    for(const side of [-1,1]){
      const out=p.lunge*(side>0?1:-.5);
      kit.limb([0,side*.26,.62-crouch],[.08+out,side*.36,.32],.17,.15,leather,{seg:9});
      kit.blob([.1+out,side*.36,.33],.13,.12,.12,iron,{seg:8});
      kit.limb([.08+out,side*.36,.32],[.12+out,side*.38,.07],.15,.16,iron,{seg:9});
      kit.blob([.24+out,side*.39,.06],.26,.17,.08,soot,{seg:9});
      for(let k=0;k<3;k++) kit.blob([.14+out,side*(.3+k*.07),.2],.02,.02,.02,rivet,{seg:4});
    }
    kit.lathe([lean,0,.5-crouch],[lean,0,1.3-crouch+breath],[[0,.36],[.25,.46],[.6,.5],[.85,.46],[1,.32]],leather,{seg:16,ratio:1.12});
    kit.lathe([lean,0,.72-crouch],[lean,0,1.28-crouch+breath],[[0,.47],[.5,.52],[1,.45]],bronze,{seg:16,ratio:1.12,arc:[-Math.PI/2-1.05,-Math.PI/2+1.05]});
    kit.lathe([lean,0,.48-crouch],[lean,0,.86-crouch],[[0,.42],[1,.46]],leather,{seg:14,ratio:1.12,arc:[-Math.PI/2-.9,-Math.PI/2+.9]});
    const grate=[lean+.5,0,.98-crouch];
    kit.lathe([grate[0]-.02,0,grate[2]],[grate[0]+.04,0,grate[2]],[[0,.2],[1,.19]],iron,{seg:12,roll:Math.PI/2});
    kit.lathe([grate[0]+.04,0,grate[2]],[grate[0]+.05,0,grate[2]],[[0,.15],[1,.15]],molten,{seg:12,roll:Math.PI/2});
    for(const v of [-.1,-.035,.035,.1]) kit.line([[grate[0]+.06,v,grate[2]-.14],[grate[0]+.06,v,grate[2]+.14]],'#1c1a18',.03,{halo:false});
    for(let k=0;k<8;k++){
      const a=-Math.PI/2+(k-3.5)*.26;
      kit.blob([lean+Math.cos(a)*.5,Math.sin(a)*.5,1.2-crouch],.024,.024,.024,rivet,{seg:4});
    }
    if(phase2) for(const [v,h,l] of [[-.32,1.1,.22],[.28,.9,.28],[-.12,.8,.16]]){
      kit.line([[lean+.47,v,h-crouch],[lean+.49,v+.05,h-l*.5-crouch],[lean+.47,v-.03,h-l-crouch]],molten[1],.022,{halo:false});
    }
    const yokeTop=2.45-crouch+breath;
    for(const side of [-1,1]){
      kit.limb([lean-.25,side*.36,1.2-crouch],[lean-.5,side*.62,yokeTop],.05,.045,iron,{seg:6});
    }
    kit.limb([lean-.5,-.66,yokeTop],[lean-.5,.66,yokeTop],.07,.07,soot,{seg:7});
    for(const side of [-1,1]) kit.blob([lean-.5,side*.68,yokeTop],.09,.09,.09,iron,{seg:6});
    const sway=Math.sin(time*(phase2?2.6:1.3))*(phase2?.14:.07)+p.raise*.08;
    const bellTop=[lean-.5,0,yokeTop-.04];
    const bellRim=[lean-.55-sway*.8,0,yokeTop-1.05];
    kit.line([bellTop,[bellTop[0]-sway*.2,0,bellTop[2]-.08]],'#2a2624',.035,{halo:false});
    kit.lathe(bellRim,[bellTop[0]-sway*.15,0,bellTop[2]-.08],[[0,.7],[.05,.62],[.16,.46],[.4,.38],[.7,.36],[.86,.32],[.95,.22],[1,.06]],bronze,{seg:18});
    kit.lathe(bellRim,[bellRim[0],0,bellRim[2]+.06],[[0,.57],[1,.55]],phase2?molten:['#ffe0a8','#d8a060','#94663a','#4a3018'],{seg:18});
    for(const h of [.3,.55]) kit.lathe([bellRim[0]-sway*h*.2,0,bellRim[2]+h*.85],[bellRim[0]-sway*h*.2,0,bellRim[2]+h*.85+.035],[[0,.41-h*.06],[1,.41-h*.06]],['#ffe3a8','#c99a5a','#7a5a30','#3a2810'],{seg:18});
    if(phase2){
      kit.line([[bellRim[0]+.42,.18,bellRim[2]+.05],[bellRim[0]+.36,.1,bellRim[2]+.3],[bellRim[0]+.34,.16,bellRim[2]+.52],[bellRim[0]+.28,.08,bellRim[2]+.76]],molten[1],.03,{halo:false});
      kit.line([[bellRim[0]+.4,-.24,bellRim[2]+.05],[bellRim[0]+.35,-.3,bellRim[2]+.28]],molten[1],.025,{halo:false});
    }
    const head=[.06+lean*1.4,0,1.5-crouch+breath];
    kit.lathe([head[0],0,head[2]-.14],[head[0],0,head[2]+.28],[[0,.27],[.15,.24],[.5,.2],[.8,.17],[1,.05]],bronze,{seg:14});
    kit.lathe([head[0],0,head[2]-.15],[head[0],0,head[2]-.1],[[0,.28],[1,.28]],soot,{seg:14});
    kit.lathe([head[0]+.02,0,head[2]+.02],[head[0]+.02,0,head[2]+.07],[[0,.215],[1,.215]],molten,{seg:14,arc:[-Math.PI/2-.7,-Math.PI/2+.7]});
    for(const side of [-1,1]){
      kit.limb([head[0]-.02,side*.16,head[2]+.16],[head[0]-.1,side*.34,head[2]+.36],.04,.012,soot,{seg:6});
    }
    kit.lathe([head[0]-.04,0,head[2]+.28],[head[0]-.06,0,head[2]+.42],[[0,.05],[1,.04]],iron,{seg:7});
    const raise=p.raise,strike=p.raise<0?1:0;
    const shoulderR=[lean,.52,1.22-crouch];
    const gripR=raise>0?[lean-.1,.66,2.05-crouch]:strike?[lean+.95,.42,.55-crouch]:[lean+.5,.64,.82-crouch];
    const elbowR=[(shoulderR[0]+gripR[0])/2-.05,.78,(shoulderR[2]+gripR[2])/2];
    kit.blob(shoulderR,.24,.22,.2,bronze,{seg:10});
    for(let k=0;k<3;k++) kit.lathe([shoulderR[0]-.05,shoulderR[1]+.05,shoulderR[2]+.1+k*.04],[shoulderR[0]-.08,shoulderR[1]+.12,shoulderR[2]+.26+k*.04],[[0,.045],[1,0]],soot,{seg:5});
    kit.limb(shoulderR,elbowR,.15,.13,leather,{seg:9});
    kit.blob(elbowR,.12,.12,.12,iron,{seg:7});
    kit.limb(elbowR,gripR,.14,.15,soot,{seg:9});
    const hammerHead=raise>0?[gripR[0]-.55,gripR[1],gripR[2]+.55]:strike?[gripR[0]+.75,gripR[1],.18]:[gripR[0]+.15,gripR[1]+.05,gripR[2]+.95];
    kit.limb(gripR,hammerHead,.045,.045,['#8a6a4e','#634a35','#423024','#241911'],{seg:7});
    const du=hammerHead[0]-gripR[0],dh=hammerHead[2]-gripR[2],dl=Math.hypot(du,dh)||1;
    const ax=-dh/dl*.34,az=du/dl*.34;
    const [hx,hy,hz]=[hammerHead[0]+du/dl*.08,hammerHead[1],hammerHead[2]+dh/dl*.08];
    kit.lathe([hx-ax,hy,hz-az],[hx+ax,hy,hz+az],[[0,.24],[.1,.29],[.5,.26],[.9,.29],[1,.24]],iron,{seg:12});
    kit.lathe([hx-ax*1.06,hy,hz-az*1.06],[hx-ax*.94,hy,hz-az*.94],[[0,.3],[1,.3]],bronze,{seg:12});
    kit.lathe([hx+ax*.94,hy,hz+az*.94],[hx+ax*1.06,hy,hz+az*1.06],[[0,.3],[1,.3]],phase2?molten:bronze,{seg:12});
    const shoulderL=[lean,-.52,1.22-crouch];
    const gripL=raise>0?[lean+.55,-.7,.95-crouch]:[lean+.6,-.72,.75-crouch];
    const elbowL=[(shoulderL[0]+gripL[0])/2-.08,-.8,(shoulderL[2]+gripL[2])/2-.05];
    kit.blob(shoulderL,.24,.22,.2,bronze,{seg:10});
    kit.limb(shoulderL,elbowL,.15,.13,leather,{seg:9});
    kit.blob(elbowL,.12,.12,.12,iron,{seg:7});
    kit.limb(elbowL,gripL,.14,.15,soot,{seg:9});
    const tip=raise>0?.4:0;
    const ladle=[gripL[0]+.55,gripL[1]-.12,gripL[2]-.15+tip*.3];
    kit.limb(gripL,ladle,.035,.035,iron,{seg:6});
    kit.lathe([ladle[0],ladle[1],ladle[2]-.18],[ladle[0],ladle[1],ladle[2]+.06],[[0,.1],[.5,.2],[1,.22]],soot,{seg:12});
    kit.lathe([ladle[0],ladle[1],ladle[2]+.04],[ladle[0],ladle[1],ladle[2]+.07],[[0,.19],[1,.19]],molten,{seg:12});
    kit.draw();
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    const world=(u,v,h)=>r.project(spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size);
    const glow=(u,v,h,radius,color,a)=>{
      const [x,y]=world(u,v,h),R=scale*radius*size;
      const g=ctx.createRadialGradient(x,y,0,x,y,R);
      g.addColorStop(0,color+Math.round(clamp(a,0,1)*255).toString(16).padStart(2,'0'));g.addColorStop(1,color+'00');
      ctx.fillStyle=g;ctx.fillRect(x-R,y-R,R*2,R*2);
    };
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    const flicker=.75+.25*Math.sin(time*9)*Math.sin(time*5.3);
    glow(grate[0]+.1,0,grate[2],.45,'#ff9a3a',.55*flicker);
    glow(head[0]+.22,0,head[2]+.04,.3,'#ffb04a',.7*flicker);
    glow(ladle[0],ladle[1],ladle[2]+.1,.35,'#ffb04a',.6*flicker);
    if(phase2){
      glow(bellRim[0],0,bellRim[2]+.1,.75,'#ff7a2a',.45*flicker);
      glow(raise>0?hammerHead[0]:hx,hy,hz,.5,'#ffb04a',.5*flicker);
    }
    ctx.restore();
    ctx.save();
    for(let k=0;k<6;k++){
      const t=(time*1.3+k/6)%1;
      const [x,y]=world(ladle[0]+.1,ladle[1]+.05,ladle[2]-.05-t*(ladle[2]-.05));
      ctx.globalAlpha=1-t*.6;ctx.fillStyle=k%2?'#ffd27a':'#ff8a3a';
      ctx.beginPath();ctx.ellipse(x,y,scale*.025*size,scale*.04*size,0,0,Math.PI*2);ctx.fill();
    }
    ctx.globalCompositeOperation='lighter';
    for(let k=0;k<(phase2?26:12);k++){
      const t=(time*.5+k*.137)%1;
      const a=k*2.4;
      const [x,y]=world(lean-.2+Math.cos(a)*.6,Math.sin(a)*.6,.4+t*2.6);
      ctx.globalAlpha=Math.sin(t*Math.PI)*.9;
      ctx.fillStyle=k%3?'#ff9a3a':'#ffe0a0';
      ctx.beginPath();ctx.arc(x,y,Math.max(1,scale*.022*size),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    if(phase2){
      const [wx,wy]=world(.3,0,.01);
      ctx.save();
      const pool=ctx.createRadialGradient(wx,wy,0,wx,wy,scale*1.1*size);
      pool.addColorStop(0,'#ff8a2a70');pool.addColorStop(.6,'#c8401a40');pool.addColorStop(1,'#c8401a00');
      ctx.globalCompositeOperation='lighter';ctx.fillStyle=pool;
      ctx.save();ctx.translate(wx,wy);ctx.scale(1,.48);ctx.translate(-wx,-wy);
      ctx.fillRect(wx-scale*1.1*size,wy-scale*1.1*size,scale*2.2*size,scale*2.2*size);
      ctx.restore();
      ctx.restore();
      this.halo(spot,1.2*size,1.7*size,'#ff6a2a',.18+.07*Math.sin(time*5));
    }
  }
}
