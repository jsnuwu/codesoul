import { figureKit } from "../characters/characters.js";

const quietProps=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const ruinStone=['#c9bfb2','#9a8f84','#675e57','#3a3430'];
const mossStone=['#a7b08e','#7d8668','#535a45','#2c3125'];
const wood=['#a77b52','#7a5636','#523822','#2c1d11'];

export class PropArt {
  constructor(game){
    this.game=game;
  }

  kit(spot,turn=0,ink=40){
    const {game}=this,r=game.sceneRenderer;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    return figureKit(r,(u,v,h)=>[spot.x+c*u-s*v,spot.y+s*u+c*v,z+h],{ink});
  }

  block(kit,[u,v,h],[w,d,t],ramp){
    const x0=u-w/2,x1=u+w/2,y0=v-d/2,y1=v+d/2,z0=h,z1=h+t;
    kit.shade([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],ramp);
    kit.shade([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],ramp);
    kit.shade([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],ramp);
    kit.shade([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],ramp);
    kit.shade([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],ramp);
  }

  ruinWall(spot,{turn=0,length=3,seed=1}={}){
    const kit=this.kit(spot,turn,60);
    const rows=4,count=Math.round(length/.5);
    for(let row=0;row<rows;row++) for(let i=0;i<count;i++){
      const hash=Math.abs(Math.sin((i+1)*(row+3)*seed*12.9898))%1;
      const top=Math.sin(i*.9+seed)*1.4+2.2;
      if(row>=top || hash<.08*row) continue;
      const offset=row%2?.25:0;
      this.block(kit,[0,-length/2+i*.5+offset,row*.34],[.42,.47,.32],hash>.7?mossStone:ruinStone);
    }
    kit.draw();
  }

  rockCluster(spot,{size=1,seed=2}={}){
    const kit=this.kit(spot,seed,40);
    for(let i=0;i<4;i++){
      const a=i*2.1+seed,d=i?.35*size:0;
      kit.lathe([Math.cos(a)*d,Math.sin(a)*d,0],[Math.cos(a)*d*.9,Math.sin(a)*d*.9,(.6-i*.12)*size],[[0,(.45-i*.07)*size],[.6,(.35-i*.06)*size],[1,.05*size]],
        i%2?mossStone:ruinStone,{seg:6,ratio:1.2});
    }
    kit.draw();
  }

  fallenColumn(spot,{turn=0,length=2.6}={}){
    const kit=this.kit(spot,turn,50);
    kit.lathe([-length/2,0,.32],[length/2,0,.28],[[0,.3],[.5,.28],[1,.3]],ruinStone,{seg:12,roll:Math.PI/2});
    for(let k=0;k<5;k++){
      const u=-length/2+.25+k*(length-.5)/4;
      kit.line([[u,-.3,.45],[u,.3,.45]],ruinStone[3],.01,{halo:false});
    }
    this.block(kit,[-length/2-.25,0,0],[.6,.75,.2],ruinStone);
    kit.lathe([length/2+.3,.15,0],[length/2+.3,.15,.45],[[0,.32],[1,.26]],mossStone,{seg:10});
    kit.draw();
  }

  fence(spot,{turn=0,length=3,broken=true}={}){
    const kit=this.kit(spot,turn,40);
    const posts=Math.round(length/.6)+1;
    for(let i=0;i<posts;i++){
      const v=-length/2+i*length/(posts-1),lean=broken&&i===2?.25:0;
      kit.limb([0,v,0],[lean,v,.75-lean*.5],.045,.04,wood,{seg:6});
    }
    for(const h of [.3,.6]){
      for(let i=0;i<posts-1;i++){
        if(broken && i===1 && h>.5) continue;
        const v0=-length/2+i*length/(posts-1),v1=v0+length/(posts-1);
        kit.shade([[.03,v0,h],[.03,v1,h+(broken&&i===2?-.15:0)],[.03,v1,h+.08+(broken&&i===2?-.15:0)],[.03,v0,h+.08]],wood);
      }
    }
    kit.draw();
  }

  bridge(spot,{turn=0,length=4.6,width=1.3,water=2.6}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietProps?.matches?0:game.time;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    const at=(u,v,h=0)=>r.project(spot.x+c*u-s*v,spot.y+s*u+c*v,z+h);
    ctx.save();
    ctx.beginPath();
    for(let i=0;i<=32;i++){
      const a=i/32*Math.PI*2,wob=1+Math.sin(a*3+1)*.12+Math.sin(a*5)*.06;
      ctx.lineTo(...at(Math.cos(a)*water*.62*wob,Math.sin(a)*length*.34*wob,-.02));
    }
    ctx.closePath();
    ctx.fillStyle='#6b5a44';ctx.fill();
    ctx.beginPath();
    for(let i=0;i<=32;i++){
      const a=i/32*Math.PI*2,wob=1+Math.sin(a*3+1)*.12+Math.sin(a*5)*.06;
      ctx.lineTo(...at(Math.cos(a)*water*.56*wob,Math.sin(a)*length*.3*wob,-.2));
    }
    ctx.closePath();
    const pond=ctx.createLinearGradient(...at(0,-water,-.2),...at(0,water,-.2));
    pond.addColorStop(0,'#2f6f8f');pond.addColorStop(1,'#1c4a63');
    ctx.fillStyle=pond;ctx.fill();
    ctx.strokeStyle='#bfe7f5';ctx.lineWidth=1;
    for(let i=0;i<7;i++){
      const v=-length*.25+((time*.25+i/7)%1)*length*.5;
      ctx.globalAlpha=.45;
      ctx.beginPath();ctx.moveTo(...at(-water*.3,v,-.19));ctx.lineTo(...at(water*.2,v+.15,-.19));ctx.stroke();
    }
    ctx.globalAlpha=1;
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2;
      const [x,y]=at(Math.cos(a)*water*.62,Math.sin(a)*length*.34,0);
      ctx.strokeStyle='#6f8f3e';ctx.lineWidth=Math.max(1,scale*.03);
      for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(x+(k-1)*scale*.06,y);ctx.lineTo(x+(k-1)*scale*.1,y-scale*(.25+k*.06));ctx.stroke();}
    }
    ctx.restore();
    const kit=this.kit(spot,turn+Math.PI/2,70);
    const planks=Math.round(length/.22);
    for(let i=0;i<planks;i++){
      const t=(i+.5)/planks,u=-length/2+t*length,arch=Math.sin(t*Math.PI)*.42;
      this.block(kit,[u,0,arch],[.19,width,.06],i%3?wood:['#b88a5e','#8a623f','#5e4128','#332214']);
    }
    for(const side of [-1,1]){
      for(let i=0;i<=5;i++){
        const t=i/5,u=-length/2+t*length,arch=Math.sin(t*Math.PI)*.42;
        kit.limb([u,side*width/2,arch-(i===0||i===5?0:.5)],[u,side*width/2,arch+.62],.05,.045,wood,{seg:6});
      }
      for(let i=0;i<5;i++){
        const t0=i/5,t1=(i+1)/5;
        kit.limb([-length/2+t0*length,side*width/2,Math.sin(t0*Math.PI)*.42+.58],[-length/2+t1*length,side*width/2,Math.sin(t1*Math.PI)*.42+.58],.03,.03,wood,{seg:5});
      }
    }
    for(const end of [-1,1]) this.block(kit,[end*(length/2+.15),0,-.05],[.4,width+.2,.08],ruinStone);
    kit.draw();
  }
}
