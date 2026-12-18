import { clamp } from "../core/math.js";
import { figureKit } from "../characters/characters.js";

const quietBiome=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const deadWood=['#6a5e58','#4a403c','#2e2826','#161211'];
const silk='#e6e4ee';

export class SpiderBiomeArt {
  constructor(game){
    this.game=game;
  }

  time(){
    return quietBiome?.matches?0:this.game.time;
  }

  kit(spot,turn=0,ink=50,lift=0){
    const {game}=this,r=game.sceneRenderer;
    const z=(spot.elevation??game.world.groundHeight(spot.x,spot.y))+lift;
    const c=Math.cos(turn),s=Math.sin(turn);
    return figureKit(r,(u,v,h)=>[spot.x+c*u-s*v,spot.y+s*u+c*v,z+h],{ink});
  }

  point(x,y,h){
    const z=this.game.world.groundHeight(x,y);
    return this.game.sceneRenderer.project(x,y,z+h);
  }

  gloom(bounds,{strength=1}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,width,height}=r;
    const [west,north,east,south]=bounds;
    ctx.save();
    ctx.beginPath();
    for(const [x,y] of [[west,north],[east,north],[east,south],[west,south]]) ctx.lineTo(...this.point(x,y,0));
    ctx.closePath();
    ctx.globalAlpha=.55*strength;
    ctx.fillStyle='#1a1420';
    ctx.fill();
    ctx.restore();
    ctx.save();
    const [px,py]=r.project(game.player.x,game.player.y,game.player.elevation+.6);
    const shade=ctx.createRadialGradient(px,py,Math.min(width,height)*.12,px,py,Math.max(width,height)*.65);
    shade.addColorStop(0,'#00000000');
    shade.addColorStop(.6,'#0a060c'+Math.round(strength*150).toString(16).padStart(2,'0'));
    shade.addColorStop(1,'#050307'+Math.round(strength*235).toString(16).padStart(2,'0'));
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,width,height);
    ctx.restore();
  }

  fogBank(bounds,{density=1,seed=1}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=this.time();
    const [west,north,east,south]=bounds;
    ctx.save();
    for(let i=0;i<40;i++){
      const hash=Math.sin(i*12.9898+seed*7.1)*43758.5453,u=hash-Math.floor(hash);
      const hash2=Math.sin(i*39.346+seed*3.3)*24634.6345,v=hash2-Math.floor(hash2);
      const x=west+(east-west)*((u+time*.008*(1+i%3))%1),y=north+(south-north)*v;
      const [sx,sy]=this.point(x,y,.25+Math.sin(time*.4+i)*.1);
      const size=scale*(1.2+u*1.8);
      const puff=ctx.createRadialGradient(sx,sy,0,sx,sy,size);
      puff.addColorStop(0,'#8a8096'+Math.round(density*60).toString(16).padStart(2,'0'));
      puff.addColorStop(1,'#8a809600');
      ctx.save();
      ctx.translate(sx,sy);
      ctx.scale(1,.55);
      ctx.translate(-sx,-sy);
      ctx.fillStyle=puff;
      ctx.fillRect(sx-size,sy-size,size*2,size*2);
      ctx.restore();
    }
    ctx.restore();
  }

  deadTree(spot,{size=1,seed=1}={}){
    const time=this.time();
    const kit=this.kit(spot,seed,60);
    const h=2.4*size;
    for(let k=0;k<3;k++){
      const a=k*2.1+seed;
      kit.limb([0,0,.1],[Math.cos(a)*.45*size,Math.sin(a)*.45*size,-.02],.09*size,.03*size,deadWood,{seg:5});
    }
    kit.limb([0,0,0],[.05*size,0,h*.6],.15*size,.1*size,deadWood,{seg:7});
    kit.limb([.05*size,0,h*.6],[-.08*size,.05*size,h],.1*size,.03*size,deadWood,{seg:6});
    const branches=[[.7,.3,.75],[-.5,.6,.8],[.4,-.7,.9],[-.6,-.4,.95]];
    for(const [u,v,t] of branches){
      const base=[.03*size,0,h*t*.8];
      const tip=[u*size,v*size,h*t+.25*size];
      kit.limb(base,tip,.05*size,.012*size,deadWood,{seg:5});
      kit.limb(tip,[tip[0]*1.2,tip[1]*1.3+.1,tip[2]+.2*size],.015*size,.005,deadWood,{seg:4});
    }
    kit.draw();
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    ctx.save();
    ctx.strokeStyle=silk;
    ctx.lineWidth=Math.max(.8,scale*.01);
    ctx.globalAlpha=.55;
    for(let k=0;k<branches.length-1;k++){
      const [u0,v0,t0]=branches[k],[u1,v1,t1]=branches[k+1];
      const a=r.project(spot.x+u0*size,spot.y+v0*size,z+h*t0+.25*size),b=r.project(spot.x+u1*size,spot.y+v1*size,z+h*t1+.25*size);
      const sag=Math.sin(time*.7+k)*scale*.04;
      for(let line=0;line<4;line++){
        ctx.beginPath();ctx.moveTo(a[0],a[1]);
        ctx.quadraticCurveTo((a[0]+b[0])/2,(a[1]+b[1])/2+scale*(.25+line*.12)+sag,b[0],b[1]);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  web(from,to,{sag=.6,strands=7}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    const a=this.point(from.x,from.y,from.h),b=this.point(to.x,to.y,to.h);
    const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2+scale*sag;
    const sway=Math.sin(time*.9+from.x)*scale*.05;
    ctx.save();
    ctx.strokeStyle=silk;
    ctx.globalAlpha=.6;
    ctx.lineWidth=Math.max(.8,scale*.012);
    for(let k=0;k<strands;k++){
      const t=k/(strands-1);
      ctx.beginPath();
      ctx.moveTo(a[0],a[1]);
      ctx.lineTo(mx+(t-.5)*scale*.6+sway,my-scale*.3);
      ctx.lineTo(b[0],b[1]);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx+sway,my);
      ctx.lineTo(mx+(t-.5)*scale*1.8+sway,my-scale*(.5+Math.sin(t*Math.PI)*.4));
      ctx.stroke();
    }
    for(let ring=1;ring<=4;ring++){
      ctx.beginPath();
      for(let k=0;k<=12;k++){
        const ang=k/12*Math.PI*2,rad=scale*.18*ring;
        const x=mx+sway+Math.cos(ang)*rad,y=my-scale*.35+Math.sin(ang)*rad*.7;
        k?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      ctx.stroke();
    }
    ctx.fillStyle='#ffffff';
    for(let k=0;k<6;k++){
      const ang=k*1.3+time*.2,rad=scale*.18*(1+k%4);
      ctx.globalAlpha=.4+.4*Math.sin(time*2+k);
      ctx.beginPath();ctx.arc(mx+sway+Math.cos(ang)*rad,my-scale*.35+Math.sin(ang)*rad*.7,Math.max(1,scale*.012),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  groundWeb(spot,{radius=1.4}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const at=(a,d)=>this.point(spot.x+Math.cos(a)*d,spot.y+Math.sin(a)*d,.02);
    ctx.save();
    ctx.strokeStyle=silk;ctx.globalAlpha=.4;ctx.lineWidth=Math.max(.8,scale*.01);
    for(let k=0;k<9;k++){ctx.beginPath();ctx.moveTo(...at(0,0));ctx.lineTo(...at(k/9*Math.PI*2,radius));ctx.stroke();}
    for(let ring=1;ring<=4;ring++){
      ctx.beginPath();
      for(let k=0;k<=9;k++){const [x,y]=at(k/9*Math.PI*2,radius*ring/4);k?ctx.lineTo(x,y):ctx.moveTo(x,y);}
      ctx.stroke();
    }
    ctx.restore();
  }

  hangingCocoon(spot,{height=2.2,size=1}={}){
    const time=this.time();
    const swing=Math.sin(time*.8+spot.x*2)*.06;
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const [tx,ty]=r.project(spot.x,spot.y,z+height+.9);
    const [bx,by]=r.project(spot.x+swing,spot.y,z+height+.35*size);
    ctx.save();
    ctx.strokeStyle=silk;ctx.globalAlpha=.7;ctx.lineWidth=Math.max(1,scale*.012);
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(bx,by);ctx.stroke();
    ctx.restore();
    const kit=this.kit({x:spot.x+swing,y:spot.y,elevation:z},0,20,height-.2*size);
    kit.lathe([0,0,0],[0,0,.6*size],[[0,.05],[.3,.17*size],[.7,.16*size],[1,.04]],['#e9e4d6','#c4bda8','#8c8570','#4e4a3c'],{seg:9});
    for(let k=0;k<5;k++) kit.line([[.15*size,-.1*size,.1*size+k*.1*size],[.15*size,.1*size,.14*size+k*.1*size]],'#a39c86',.008,{halo:false});
    kit.draw();
  }

  bonePile(spot,{seed=2}={}){
    const kit=this.kit(spot,seed,30);
    const bone=['#e9e1cc','#c4b99c','#8a8068','#4a4434'];
    for(let k=0;k<6;k++){
      const a=k*1.9+seed,d=.15+k%3*.12;
      kit.limb([Math.cos(a)*d,Math.sin(a)*d,.03],[Math.cos(a+.8)*(d+.25),Math.sin(a+.8)*(d+.25),.05],.025,.025,bone,{seg:5});
    }
    kit.blob([.05,.05,.1],.1,.09,.09,bone,{seg:8});
    for(const side of [-1,1]) kit.blob([.13,.05+side*.035,.12],.02,.025,.025,['#1a1410','#0d0a08','#050403','#000000'],{seg:5});
    kit.draw();
  }

  glowShrooms(spot,{count=6,color='#7fe0c8'}={}){
    const time=this.time();
    for(let i=0;i<count;i++){
      const a=i*2.3,d=.1+(i%3)*.12;
      const at={x:spot.x+Math.cos(a)*d,y:spot.y+Math.sin(a)*d,elevation:spot.elevation};
      const s=.7+((i*7)%4)*.15;
      const kit=this.kit(at,0,10);
      kit.limb([0,0,0],[0,0,.14*s],.018*s,.015*s,['#c9d6d0','#9aaba4','#6a7a74','#3a4642'],{seg:5});
      kit.lathe([0,0,.12*s],[0,0,.2*s],[[0,.07*s],[.6,.06*s],[1,.01]],['#bff6e6','#7fe0c8','#3fa088','#1a5044'],{seg:8});
      kit.draw();
      const r=this.game.sceneRenderer,{ctx,scale}=r;
      const z=at.elevation??this.game.world.groundHeight(at.x,at.y);
      const [x,y]=r.project(at.x,at.y,z+.17*s);
      const glow=ctx.createRadialGradient(x,y,0,x,y,scale*.4*s);
      glow.addColorStop(0,color+Math.round((.4+.15*Math.sin(time*2+i))*255).toString(16).padStart(2,'0'));
      glow.addColorStop(1,color+'00');
      ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=glow;
      ctx.fillRect(x-scale*.4*s,y-scale*.4*s,scale*.8*s,scale*.8*s);ctx.restore();
    }
  }

  spiderDrop(spot,{progress=.5,height=3.2,foeArt=null}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const t=clamp(progress,0,1);
    const fall=t<.7?Math.pow(t/.7,3):1;
    const hang=height*(1-fall)+(t>.7?Math.sin((t-.7)/.3*Math.PI)*.35:0);
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const [tx,ty]=r.project(spot.x,spot.y,z+height+2);
    const [bx,by]=r.project(spot.x,spot.y,z+hang+.5);
    ctx.save();
    ctx.strokeStyle=silk;ctx.globalAlpha=.8;ctx.lineWidth=Math.max(1,scale*.015);
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(bx,by);ctx.stroke();
    ctx.restore();
    const [sx,sy]=r.project(spot.x,spot.y,z+.02);
    ctx.save();
    ctx.globalAlpha=.25+fall*.4;
    ctx.fillStyle='#000000';
    ctx.beginPath();ctx.ellipse(sx,sy,scale*.6*(.4+fall*.6),scale*.3*(.4+fall*.6),0,0,Math.PI*2);ctx.fill();
    ctx.restore();
    if(foeArt) foeArt.creepySpider({x:spot.x,y:spot.y,elevation:z+hang},{turn:Math.PI*.25,size:1.1,pose:t>.75?'windup':'idle',scuttle:t*40});
  }

  scareFlash(ctx,width,height,age){
    const t=clamp(age/.9,0,1);
    const hit=1-t;
    ctx.save();
    const edge=ctx.createRadialGradient(width/2,height/2,Math.min(width,height)*.25,width/2,height/2,Math.max(width,height)*.7);
    edge.addColorStop(0,'#00000000');
    edge.addColorStop(1,'#3a0006'+Math.round(hit*230).toString(16).padStart(2,'0'));
    ctx.fillStyle=edge;
    ctx.fillRect(0,0,width,height);
    if(t<.15){
      ctx.fillStyle='#ffffff'+Math.round((1-t/.15)*70).toString(16).padStart(2,'0');
      ctx.fillRect(0,0,width,height);
    }
    ctx.strokeStyle='#e6e4ee';
    ctx.globalAlpha=hit*.6;
    ctx.lineWidth=1.2;
    for(const [cx,cy,flip] of [[0,0,1],[width,0,-1],[0,height,1],[width,height,-1]]){
      for(let k=0;k<6;k++){
        const a=(k/5)*Math.PI/2;
        ctx.beginPath();ctx.moveTo(cx,cy);
        ctx.lineTo(cx+flip*Math.cos(a)*width*.22,cy+(cy?-1:1)*Math.sin(a)*height*.3);
        ctx.stroke();
      }
      for(let ring=1;ring<=4;ring++){
        ctx.beginPath();
        for(let k=0;k<=5;k++){
          const a=(k/5)*Math.PI/2,rad=ring/4;
          const x=cx+flip*Math.cos(a)*width*.22*rad,y=cy+(cy?-1:1)*Math.sin(a)*height*.3*rad;
          k?ctx.lineTo(x,y):ctx.moveTo(x,y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
