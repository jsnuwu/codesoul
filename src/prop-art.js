import { figureKit } from "./characters.js";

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

  bridge(spot,{turn=0,length=4,width=1.4}={}){
    const {game}=this,r=game.sceneRenderer,{ctx}=r,time=quietProps?.matches?0:game.time;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    ctx.save();
    ctx.beginPath();
    for(const [u,v] of [[-length/2-.8,-width],[length/2+.8,-width],[length/2+.8,width],[-length/2-.8,width]])
      ctx.lineTo(...r.project(spot.x+c*u-s*v,spot.y+s*u+c*v,z-.25));
    ctx.closePath();
    ctx.fillStyle='#2f6f8f';ctx.fill();
    ctx.strokeStyle='#bfe7f5';ctx.lineWidth=1;
    for(let i=0;i<6;i++){
      const u=-length/2+((time*.4+i/6)%1)*length;
      ctx.globalAlpha=.4;
      ctx.beginPath();
      ctx.moveTo(...r.project(spot.x+c*u-s*(-width*.8),spot.y+s*u+c*(-width*.8),z-.24));
      ctx.lineTo(...r.project(spot.x+c*(u+.3)-s*(-width*.4),spot.y+s*(u+.3)+c*(-width*.4),z-.24));
      ctx.stroke();
    }
    ctx.restore();
    const kit=this.kit(spot,turn,70);
    const planks=Math.round(length/.25);
    for(let i=0;i<planks;i++){
      const u=-length/2+i*length/planks,arch=Math.sin((i+.5)/planks*Math.PI)*.35;
      this.block(kit,[u+.1,0,arch],[.21,width,.06],i%3?wood:['#b88a5e','#8a623f','#5e4128','#332214']);
    }
    for(const side of [-1,1]){
      for(let i=0;i<=4;i++){
        const u=-length/2+i*length/4,arch=Math.sin(i/4*Math.PI)*.35;
        kit.limb([u,side*width/2,arch-.3],[u,side*width/2,arch+.65],.05,.045,wood,{seg:6});
      }
      for(let i=0;i<4;i++){
        const u0=-length/2+i*length/4,u1=u0+length/4;
        kit.limb([u0,side*width/2,Math.sin(i/4*Math.PI)*.35+.6],[u1,side*width/2,Math.sin((i+1)/4*Math.PI)*.35+.6],.03,.03,wood,{seg:5});
      }
    }
    kit.draw();
  }
}
