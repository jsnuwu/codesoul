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
    this.present=false;
    this.x=pond.x;
    this.y=pond.y;
    this.goal=null;
    this.rest=0;
    this.turn=0;
    this.raised=0;
    this.quackAt=0;
  }

  pick(away=null){
    for(let i=0;i<12;i++){
      const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*.72;
      const point={x:pond.x+Math.cos(a)*pond.rx*d,y:pond.y+Math.sin(a)*pond.ry*d};
      if(!away || Math.hypot(point.x-away.x,point.y-away.y)>2.4) return point;
    }
    return {x:pond.x,y:pond.y};
  }

  update(dt){
    const {game}=this,{world}=game;
    this.present=game.area().id==='ford' && !world.memory && !world.fordDrained?.();
    if(!this.present) return;
    const player=game.player;
    const gap=Math.hypot(player.x-this.x,player.y-this.y);
    const near=gap<2.6;
    if(near && (!this.goal || Math.hypot(this.goal.x-player.x,this.goal.y-player.y)<2.4)){
      this.goal=this.pick(player);
      this.rest=0;
    }
    if(!this.goal){
      this.rest-=dt;
      if(this.rest<=0) this.goal=this.pick();
    }
    let heading=this.turn;
    if(this.goal){
      const dx=this.goal.x-this.x,dy=this.goal.y-this.y,left=Math.hypot(dx,dy);
      heading=Math.atan2(dy,dx)+Math.sin(game.time*1.7)*.35;
      const step=Math.min(left,(near?.9:.28)*dt);
      this.x+=Math.cos(heading)*step;
      this.y+=Math.sin(heading)*step;
      if(left<.12){this.goal=null;this.rest=1+Math.random()*3.5;}
    }
    const look=Math.atan2(player.y-this.y,player.x-this.x);
    const watching=!this.goal && gap<6;
    this.raised+=((watching && Math.sin(game.time*.8)>.3?1:0)-this.raised)*Math.min(1,dt*4);
    const target=watching?look:heading;
    this.turn+=Math.atan2(Math.sin(target-this.turn),Math.cos(target-this.turn))*Math.min(1,dt*(this.goal?2.2:1.2));
    if(near && game.time>=this.quackAt){
      this.quackAt=game.time+3.5;
      game.audio.playAt('quack',this,9);
    }
  }

  spot(){
    return {x:this.x,y:this.y};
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
