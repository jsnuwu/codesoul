import { clamp } from "../core/math.js";
import { figureKit } from "../characters/characters.js";

const quietNature=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const bark=['#8a6a4e','#634a35','#423024','#241911'];
const birchBark=['#f4f1ea','#d6d1c5','#9d978a','#5c574f'];
const leafSets={
  oak:[['#9cc46a','#6f9a45','#4b7030','#2b4419'],['#b6d47c','#86ad52','#5c8236','#35501d']],
  pine:[['#6f9a6a','#4a7548','#30522f','#1a301b'],['#86ad7c','#5c8457','#3c5e39','#203820']],
  birch:[['#d7e48a','#b2c662','#829a42','#4f6227'],['#e9efa3','#c4d672','#93ab4c','#5b6f2c']],
  blossom:[['#ffd6e6','#f3a6c6','#c9729a','#874062'],['#fff0f5','#ffc4da','#e08bb0','#9c4d72']]
};

export class NatureArt {
  constructor(game){
    this.game=game;
  }

  kit(spot,turn=0,ink=40,lift=0){
    const {game}=this,r=game.sceneRenderer;
    const z=(spot.elevation??game.world.groundHeight(spot.x,spot.y))+lift;
    const c=Math.cos(turn),s=Math.sin(turn);
    return figureKit(r,(u,v,h)=>[spot.x+c*u-s*v,spot.y+s*u+c*v,z+h],{ink});
  }

  time(){
    return quietNature?.matches?0:this.game.time;
  }

  tree(spot,{kind='oak',size=1,seed=1}={}){
    const time=this.time();
    const sway=Math.sin(time*1.1+seed)*.04*size;
    const kit=this.kit(spot,seed,70);
    const trunk=kind==='birch'?birchBark:bark;
    const height=(kind==='pine'?2.6:2.1)*size;
    for(let k=0;k<4;k++){
      const a=k/4*Math.PI*2+seed;
      kit.limb([Math.cos(a)*.08*size,Math.sin(a)*.08*size,.12*size],[Math.cos(a)*.32*size,Math.sin(a)*.32*size,0],.07*size,.03*size,trunk,{seg:5});
    }
    kit.limb([0,0,0],[sway*.3,0,height*.55],.16*size,.11*size,trunk,{seg:8});
    kit.limb([sway*.3,0,height*.55],[sway,0,height*.82],.11*size,.07*size,trunk,{seg:7});
    if(kind==='birch') for(let k=0;k<6;k++) kit.line([[.15*size,(k%2?-.04:.04)*size,(.3+k*.22)*size],[.16*size,(k%2?.03:-.03)*size,(.33+k*.22)*size]],'#2e2a26',.012*size,{halo:false});
    if(kind!=='pine'){
      for(const side of [-1,1]) kit.limb([sway*.3,0,height*.5],[side*.55*size+sway,side*.2*size,height*.72],.06*size,.03*size,trunk,{seg:5});
    }
    const leaves=leafSets[kind]??leafSets.oak;
    if(kind==='pine'){
      for(let k=0;k<4;k++){
        const base=height*(.28+k*.18),radius=(.85-k*.17)*size;
        kit.lathe([sway*(k/4),0,base],[sway*(k/4+.2),0,base+.62*size],[[0,radius],[.6,radius*.55],[1,.02]],leaves[k%2],{seg:9,ratio:1});
      }
    }else{
      const clusters=kind==='birch'?5:7;
      for(let k=0;k<clusters;k++){
        const a=k/clusters*Math.PI*2+seed*1.7,ring=k===0?0:.48*size;
        const lift=height*(.78+((k*37)%5)*.04)+(k===0?.25*size:0);
        const r=(kind==='birch'?.36:.5)*size*(k===0?1.15:1);
        kit.blob([Math.cos(a)*ring+sway,Math.sin(a)*ring,lift],r,r,r*.82,leaves[k%2],{seg:10});
      }
    }
    kit.draw();
    if(kind==='blossom'){
      const r=this.game.sceneRenderer,{ctx,scale}=r;
      const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
      ctx.save();
      for(let i=0;i<10;i++){
        const t=(time*.25+i*.13)%1;
        const [x,y]=r.project(spot.x+Math.sin(i*2.3+t*3)*.9*size,spot.y+Math.cos(i*1.7)*.9*size,z+height*(1-t)*1.05);
        ctx.globalAlpha=Math.sin(t*Math.PI)*.9;
        ctx.fillStyle=i%2?'#ffd6e6':'#f3a6c6';
        ctx.save();ctx.translate(x,y);ctx.rotate(time*2+i);
        ctx.beginPath();ctx.ellipse(0,0,scale*.05,scale*.025,0,0,Math.PI*2);ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  bird(x,y,z,{flap=0,size=1,color='#2e2a30',dir=0}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const [sx,sy]=r.project(x,y,z);
    const w=scale*.34*size,lift=Math.sin(flap)*w*.9;
    ctx.save();
    ctx.translate(sx,sy);
    ctx.scale(Math.cos(dir)>=0?1:-1,1);
    ctx.fillStyle=color;
    ctx.beginPath();ctx.ellipse(0,0,w*.45,w*.22,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(w*.42,-w*.12,w*.16,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e0a23a';
    ctx.beginPath();ctx.moveTo(w*.56,-w*.12);ctx.lineTo(w*.72,-w*.08);ctx.lineTo(w*.56,-w*.04);ctx.fill();
    ctx.fillStyle=color;
    ctx.beginPath();ctx.moveTo(-w*.1,-w*.05);ctx.quadraticCurveTo(-w*.4,-w*.3-lift,-w*.95,-lift*1.1);ctx.quadraticCurveTo(-w*.4,-w*.05,-w*.1,w*.05);ctx.fill();
    ctx.globalAlpha=.85;
    ctx.beginPath();ctx.moveTo(w*.05,-w*.05);ctx.quadraticCurveTo(-w*.2,-w*.35-lift*.8,-w*.6,-lift*.9-w*.1);ctx.quadraticCurveTo(-w*.2,-w*.05,w*.05,w*.05);ctx.fill();
    ctx.globalAlpha=1;
    ctx.beginPath();ctx.moveTo(-w*.42,0);ctx.lineTo(-w*.72,-w*.08);ctx.lineTo(-w*.7,w*.1);ctx.fill();
    ctx.restore();
  }

  birdFlock(tree,{age=null,count=5,size=1,seed=3}={}){
    const time=this.time();
    const z=tree.elevation??this.game.world.groundHeight(tree.x,tree.y);
    const height=2.1*size;
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2+seed;
      const perch={x:tree.x+Math.cos(a)*.45*size,y:tree.y+Math.sin(a)*.45*size,z:z+height*(.95+((i*3)%4)*.05)};
      const color=['#2e2a30','#5a3b2a','#3b4a5e','#7a2f2a'][(i+seed)%4];
      if(age===null){
        const hop=Math.max(0,Math.sin(time*3+i*1.9))*.05;
        this.bird(perch.x,perch.y,perch.z+hop,{flap:0,size:.8,color,dir:a});
        continue;
      }
      const t=Math.max(0,age-i*.12);
      const dir=a+Math.sin(i*1.3)*.4;
      const dist=t*(2.2+i*.3),rise=t*(1.4+(i%3)*.4)+Math.sin(t*3)*.2;
      this.bird(perch.x+Math.cos(dir)*dist,perch.y+Math.sin(dir)*dist,perch.z+rise,{flap:time*22+i*1.7,size:.8+t*.08,color,dir});
    }
    if(age!==null && age<.6){
      const r=this.game.sceneRenderer,{ctx,scale}=r;
      ctx.save();
      for(let i=0;i<8;i++){
        const k=age/.6;
        const [x,y]=r.project(tree.x+Math.cos(i)*.6*k,tree.y+Math.sin(i)*.6*k,z+height-k*1.2);
        ctx.globalAlpha=1-k;
        ctx.fillStyle=(leafSets.oak[0])[i%3];
        ctx.save();ctx.translate(x,y);ctx.rotate(i+k*6);ctx.fillRect(-scale*.05,-scale*.025,scale*.1,scale*.05);ctx.restore();
      }
      ctx.restore();
    }
  }

  butterflies(spot,{count=3,radius=1.2}={}){
    const time=this.time(),r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    ctx.save();
    for(let i=0;i<count;i++){
      const a=time*.6+i*2.1;
      const x=spot.x+Math.cos(a)*radius*(.6+.4*Math.sin(time*.3+i)),y=spot.y+Math.sin(a*1.3)*radius*.8;
      const [sx,sy]=r.project(x,y,z+.5+Math.sin(time*2+i)*.2);
      const open=Math.abs(Math.sin(time*14+i*2));
      const color=['#ffd24a','#8fd0ff','#ff9ad0'][i%3];
      ctx.fillStyle=color;
      for(const side of [-1,1]){
        ctx.beginPath();ctx.ellipse(sx+side*scale*.05*open,sy-scale*.02,scale*.06*open+1,scale*.045,side*.4,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle='#2a2420';ctx.fillRect(sx-1,sy-scale*.04,2,scale*.07);
    }
    ctx.restore();
  }

  rabbit(spot,{turn=0,hop=null}={}){
    const time=this.time();
    const phase=hop??((time*1.4)%1);
    const jump=Math.sin(Math.min(1,phase/.4)*Math.PI)*.18;
    const fur=['#d9c4a8','#b39a7c','#806a52','#4a3c2e'];
    const kit=this.kit(spot,turn,20,jump);
    kit.blob([0,0,.12],.16,.11,.11,fur,{seg:9});
    kit.blob([.15,0,.2],.08,.07,.07,fur,{seg:8});
    for(const side of [-1,1]) kit.lathe([.13,side*.03,.25],[.08,side*.05,.42],[[0,.025],[.5,.03],[1,.01]],fur,{seg:5});
    kit.blob([-.16,0,.14],.04,.04,.04,['#ffffff','#eeeeee','#bbbbbb','#777777'],{seg:6});
    kit.blob([.22,.03,.22],.012,.012,.012,['#111111','#000000','#000000','#000000'],{seg:4});
    kit.draw();
  }

  deer(spot,{turn=0,graze=0}={}){
    const time=this.time();
    const coat=['#c79a6a','#9a7048','#6a4a2e','#3a2818'];
    const kit=this.kit(spot,turn,40);
    const head=graze?Math.max(0,Math.sin(time*.8))*.45:0;
    for(const [u,v] of [[.3,-.1],[.3,.1],[-.3,-.1],[-.3,.1]]) kit.limb([u,v,.55],[u+.02,v,0],.05,.03,coat,{seg:5});
    kit.lathe([-.45,0,.7],[.45,0,.74],[[0,.15],[.4,.22],[.8,.21],[1,.13]],coat,{seg:10,roll:Math.PI/2});
    kit.limb([.38,0,.78],[.55,0,1.05-head],.09,.06,coat,{seg:6});
    kit.lathe([.5,0,1.08-head],[.75,0,1.02-head*1.2],[[0,.07],[1,.035]],coat,{seg:7,roll:Math.PI/2});
    for(const side of [-1,1]){
      kit.lathe([.55,side*.04,1.12-head],[.5,side*.14,1.2-head],[[0,.03],[1,.01]],coat,{seg:4});
      kit.line([[.55,side*.03,1.13-head],[.5,side*.12,1.42-head],[.42,side*.2,1.55-head]],'#e8dcc6',.014,{halo:false});
      kit.line([[.51,side*.1,1.36-head],[.6,side*.16,1.47-head]],'#e8dcc6',.012,{halo:false});
    }
    kit.blob([-.45,0,.78],.05,.04,.06,['#ffffff','#eeeeee','#bbbbbb','#777777'],{seg:6});
    kit.draw();
  }

  fireflies(spot,{count=12,radius=1.6}={}){
    const time=this.time(),r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<count;i++){
      const a=time*.3+i*1.7;
      const [x,y]=r.project(spot.x+Math.cos(a)*radius*Math.sin(i),spot.y+Math.sin(a*1.2)*radius*Math.cos(i*.7),z+.4+Math.sin(time+i)*.3);
      const blink=Math.max(0,Math.sin(time*3+i*2.3));
      const glow=ctx.createRadialGradient(x,y,0,x,y,scale*.18);
      glow.addColorStop(0,'#fff5a8'+Math.round(blink*230).toString(16).padStart(2,'0'));
      glow.addColorStop(1,'#d6ff5a00');
      ctx.fillStyle=glow;
      ctx.fillRect(x-scale*.18,y-scale*.18,scale*.36,scale*.36);
    }
    ctx.restore();
  }

  flowerPatch(spot,{radius=.8,seed=4,colors=['#ffffff','#ffd24a','#c98bff','#ff8fb3']}={}){
    const time=this.time(),r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    ctx.save();
    for(let i=0;i<22;i++){
      const hash=Math.sin(i*12.9+seed*3.1)*43758.5,u=hash-Math.floor(hash);
      const a=i*2.39+seed,d=Math.sqrt(u)*radius;
      const sway=Math.sin(time*1.6+i)*scale*.02;
      const [x,y]=r.project(spot.x+Math.cos(a)*d,spot.y+Math.sin(a)*d,z);
      const h=scale*(.12+u*.12);
      ctx.strokeStyle='#5f8a3a';ctx.lineWidth=Math.max(1,scale*.015);
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+sway,y-h*.5,x+sway*2,y-h);ctx.stroke();
      ctx.fillStyle=colors[i%colors.length];
      for(let p=0;p<5;p++){
        const pa=p/5*Math.PI*2;
        ctx.beginPath();ctx.arc(x+sway*2+Math.cos(pa)*scale*.025,y-h+Math.sin(pa)*scale*.018,scale*.02,0,Math.PI*2);ctx.fill();
      }
      ctx.fillStyle='#ffcf3a';ctx.beginPath();ctx.arc(x+sway*2,y-h,scale*.012,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  mushrooms(spot,{count=5,seed=2}={}){
    for(let i=0;i<count;i++){
      const a=i*2.3+seed,d=.12+(i%3)*.1;
      const at={x:spot.x+Math.cos(a)*d,y:spot.y+Math.sin(a)*d,elevation:spot.elevation};
      const size=.6+((i*7)%4)*.15;
      const kit=this.kit(at,0,10);
      kit.limb([0,0,0],[0,0,.1*size],.02*size,.018*size,['#f4efe2','#d9d1bd','#a59d88','#5e584b'],{seg:5});
      kit.lathe([0,0,.09*size],[0,0,.16*size],[[0,.07*size],[.6,.055*size],[1,.01]],i%2?['#e8634f','#c2402f','#86271c','#4a120c']:['#c99a6a','#a07848','#6e5030','#3a2a18'],{seg:8});
      kit.draw();
      if(i%2){
        const r=this.game.sceneRenderer,{ctx,scale}=r;
        const [x,y]=r.project(at.x,at.y,(spot.elevation??0)+.15*size);
        ctx.fillStyle='#ffffff';
        for(let k=0;k<3;k++){ctx.beginPath();ctx.arc(x+(k-1)*scale*.025*size,y-scale*.01*(k%2),Math.max(1,scale*.008*size),0,Math.PI*2);ctx.fill();}
      }
    }
  }

  fallenLeaves(spot,{radius=1.2,count=18,palette=['#d98a3a','#c9602a','#e8b84a','#8a5a2a']}={}){
    const time=this.time(),r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    ctx.save();
    for(let i=0;i<count;i++){
      const hash=Math.sin(i*78.2)*24634.6,u=hash-Math.floor(hash);
      const a=i*2.39,d=Math.sqrt(u)*radius;
      const [x,y]=r.project(spot.x+Math.cos(a)*d,spot.y+Math.sin(a)*d,z+.01);
      ctx.fillStyle=palette[i%palette.length];
      ctx.save();ctx.translate(x,y);ctx.rotate(i*1.3+Math.sin(time*.8+i)*.15);
      ctx.beginPath();ctx.ellipse(0,0,scale*.06,scale*.03,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#00000033';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-scale*.05,0);ctx.lineTo(scale*.05,0);ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
}
