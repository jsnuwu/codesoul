import { figureKit } from './characters.js';

const quietDuck=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const pond={x:4.1,y:-5.25,rx:2.5,ry:1.52};
const plush=['#fffde8','#fdf1b8','#efd88a','#a88a48'];
const beak=['#ffb45a','#f08a2a','#b85a14','#5a2a08'];
const felt=['#3a3a40','#1e1e22','#111114','#050506'];
const steel=['#ffffff','#e4eaf0','#b8c2cc','#7a8590'];
const grip=['#ffb6c8','#f08aa4','#b85a74','#5a2234'];
const ink=['#1a1410','#0e0a08','#060404','#000000'];

export function drawDuck(r,spot,{turn=0,bob=0,raise=0}={}){
  const c=Math.cos(turn),s=Math.sin(turn),z=(spot.elevation??0)+bob;
  const kit=figureKit(r,(u,v,h)=>[spot.x+(c*u-s*v)*.85,spot.y+(s*u+c*v)*.85,z+h*.85],{ink:40});
  kit.blob([-.02,0,.24],.34,.3,.26,plush,{seg:12});
  kit.blob([.04,0,.5],.24,.23,.22,plush,{seg:12});
  kit.blob([-.3,0,.3],.08,.07,.06,plush,{seg:8});
  for(const side of [-1,1]) kit.blob([-.02,side*.29,.3],.13,.05,.1,plush,{seg:8});
  kit.blob([.27,0,.47],.08,.075,.035,beak,{seg:9});
  for(const side of [-1,1]) kit.blob([.21,side*.09,.56],.025,.025,.03,ink,{seg:6});
  kit.blob([.03,0,.685],.27,.26,.022,felt,{seg:14});
  kit.lathe([.03,0,.69],[.02,0,.86],[[0,.145],[.6,.135],[.85,.11],[1,0]],felt,{seg:12});
  kit.lathe([.03,0,.695],[.03,0,.735],[[0,.152],[1,.15]],['#4a3a3e','#2a2024','#141012','#000000'],{seg:12});
  const hand=[.1,.33,.3+raise*.1];
  const lean=.55+raise*.35;
  const axis=[Math.sin(lean)*.55,.12,Math.cos(lean)];
  const side=[-.6,.72,-.1];
  const at=(along,across)=>[hand[0]+axis[0]*along+side[0]*across,hand[1]+axis[1]*along+side[1]*across,hand[2]+axis[2]*along+side[2]*across];
  kit.limb(at(-.13,0),at(.02,0),.026,.03,grip,{seg:7});
  kit.blob(at(.03,0),.012,.04,.03,steel,{seg:6});
  const length=.42,blade=[];
  for(let k=0;k<=6;k++){const t=k/6;blade.push(at(.04+t*length,.05*(1-t*t*.6)));}
  for(let k=6;k>=0;k--){const t=k/6;blade.push(at(.04+t*length,-.065*Math.sqrt(1-t)*(1-t*.2)));}
  kit.shade(blade,steel);
  kit.line([at(.05,.03),at(.04+length*.9,.012)],'#ffffff',.006,{halo:false});
  for(const along of [-.1,-.04]) kit.blob(at(along,0),.008,.008,.008,['#f4f4f4','#d0d0d0','#909090','#404040'],{seg:5});
  kit.draw();
}

export class PondDuck {
  constructor(game){
    this.game=game;
    this.visit=-1;
    this.present=false;
    this.angle=0;
    this.speed=.18;
    this.turn=0;
    this.raised=0;
    this.quackAt=0;
  }

  update(dt){
    const {game}=this,{world}=game;
    if(game.area().id!=='ford' || world.memory || world.fordDrained?.()){this.present=false;this.visit=-1;return;}
    if(this.visit!==world.areaVisit){
      this.visit=world.areaVisit;
      this.present=Math.random()<.25;
      this.angle=Math.random()*Math.PI*2;
    }
    if(!this.present) return;
    const spot=this.spot();
    const gap=Math.hypot(game.player.x-spot.x,game.player.y-spot.y);
    const near=gap<2.6;
    this.speed+=((near?.75:.18)-this.speed)*Math.min(1,dt*3);
    this.angle+=this.speed*dt;
    const next=this.spot(this.angle+.05);
    const heading=Math.atan2(next.y-spot.y,next.x-spot.x);
    const look=Math.atan2(game.player.y-spot.y,game.player.x-spot.x);
    const watching=!near && gap<6 && Math.sin(game.time*.6+this.angle*3)>.55;
    this.raised+=((watching?1:0)-this.raised)*Math.min(1,dt*4);
    const target=watching?look:heading;
    this.turn+=Math.atan2(Math.sin(target-this.turn),Math.cos(target-this.turn))*Math.min(1,dt*3);
    if(near && game.time>=this.quackAt){
      this.quackAt=game.time+3.5;
      game.audio.playAt('quack',spot,9);
    }
  }

  spot(angle=this.angle){
    const wobble=.55+.12*Math.sin(angle*2.3);
    return {x:pond.x+Math.cos(angle)*pond.rx*wobble,y:pond.y+Math.sin(angle)*pond.ry*wobble};
  }

  scenery(){
    if(!this.present) return [];
    const {game}=this,r=game.sceneRenderer,spot=this.spot();
    const time=quietDuck?.matches?0:game.time;
    const elevation=game.world.groundHeight(spot.x,spot.y);
    return [{...spot,shadowRadius:.01,draw:()=>{
      const {ctx,scale}=r;
      for(let i=0;i<2;i++){
        const grow=((time*.7+i*.5)%1);
        const [x,y]=r.project(spot.x,spot.y,elevation+.02);
        ctx.strokeStyle='#d8f2ff'+Math.round((1-grow)*90).toString(16).padStart(2,'0');
        ctx.lineWidth=Math.max(1,scale*.02);
        ctx.beginPath();ctx.ellipse(x,y,scale*(.32+grow*.5),scale*(.16+grow*.25),0,0,Math.PI*2);ctx.stroke();
      }
      drawDuck(r,{...spot,elevation},{turn:this.turn,bob:Math.sin(time*2.4)*.03,raise:this.raised});
    }}];
  }
}
