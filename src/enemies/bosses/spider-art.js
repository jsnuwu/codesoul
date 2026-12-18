import { clamp } from "../../core/math.js";
import { figureKit } from "../../characters/characters.js";
import { queenLegPath, queenSize } from "./spider-queen.js";

const quietSpiders=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const shell=['#4a3e56','#2e2638','#1c1624','#0b080e'];
const joint=['#5c4a68','#3a2f46','#241c2c','#0e0a12'];
const belly=['#6b2a3a','#4a1a28','#2e0e18','#14050a'];
const wound=['#c8e07a','#8fae3a','#5a7020','#26300c'];
const hex=v=>Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0');

export class SpiderArt {
  constructor(game){
    this.game=game;
  }

  time(){
    return quietSpiders?.matches?0:this.game.time;
  }

  ground(spot){
    return spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
  }

  place(spot,turn,size){
    const z=this.ground(spot),c=Math.cos(turn),s=Math.sin(turn);
    return (u,v,h)=>[spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size];
  }

  kit(spot,turn,size){
    return figureKit(this.game.sceneRenderer,this.place(spot,turn,size),{ink:70});
  }

  drawEncounter(actor,encounter){
    const age=this.game.time-actor.phaseAt;
    const burst=actor.phase==='burst'?Math.min(.94,age/.82):actor.phase==='brood'?1:0;
    if(actor.phase==='brood' && age>.4) return;
    const {ctx}=this.game.sceneRenderer;
    ctx.save();
    if(actor.phase==='brood') ctx.globalAlpha*=1-age/.4;
    this.queen(actor,{turn:actor.turn,pose:encounter.pose(actor),size:queenSize,legs:actor.legs,
      phase2:actor.phase!=='legs' && actor.phase!=='assemble',
      flash:actor.legFlash.map(until=>until>this.game.time),
      assemble:actor.phase==='assemble'?clamp(age/actor.duration,0,1):1,burst});
    ctx.restore();
  }

  drawTell(attack){
    const r=this.game.sceneRenderer;
    if(attack.kind!=='leg'){
      r.ring(attack,attack.radius,attack.kind==='poison'?'#9bc24c42':'#e0e9fa46',true);
      return;
    }
    const points=[r.project(attack.x,attack.y,this.ground(attack)+.04)];
    for(let i=0;i<=14;i++){
      const a=attack.angle-.88+i*1.76/14;
      const x=attack.x+Math.cos(a)*attack.reach,y=attack.y+Math.sin(a)*attack.reach;
      points.push(r.project(x,y,this.ground({x,y})+.04));
    }
    r.polygon(points,'#f08b5d46');
    r.threatStroke('#ffd4ad',Math.max(1.3,r.scale*.03));
  }

  drawFields(encounter){
    const {sceneRenderer:r}=this.game;
    for(const field of encounter.fields){
      if(field.kind==='poison'){
        r.ring(field,field.radius,'#96c24838');
        this.poisonCloud([field.x,field.y,this.ground(field)],1,field.radius/2.7);
        continue;
      }
      r.ring(field,field.radius,'#c6d9e630');
      const {ctx}=r;
      ctx.save();
      ctx.strokeStyle='#e2eff5aa';
      ctx.lineWidth=Math.max(.85,r.scale*.018);
      const point=(i,radius)=>{
        const a=i/10*Math.PI*2;
        const x=field.x+Math.cos(a)*radius,y=field.y+Math.sin(a)*radius;
        return r.project(x,y,this.ground({x,y})+.043);
      };
      for(const ratio of [.34,.65,.98]){
        ctx.beginPath();
        ctx.moveTo(...point(0,field.radius*ratio));
        for(let i=1;i<=10;i++) ctx.lineTo(...point(i,field.radius*ratio));
        ctx.closePath();
        ctx.stroke();
      }
      for(let i=0;i<10;i++){
        ctx.beginPath();ctx.moveTo(...point(i,.04));ctx.lineTo(...point(i,field.radius));ctx.stroke();
      }
      ctx.restore();
    }
    if(encounter.web){
      const shot=encounter.web;
      this.webBlob([shot.x,shot.y,this.ground(shot)+.4+Math.sin(shot.age/.49*Math.PI)*.72],.9);
    }
  }

  gateWeb(exit){
    const r=this.game.sceneRenderer,{ctx}=r,z=this.ground(exit);
    const at=(u,h)=>r.project(exit.x,exit.y+u,z+h);
    ctx.save();
    ctx.strokeStyle='#d5e0dcbb';
    ctx.lineWidth=Math.max(1,r.scale*.023);
    const strand=(a,b)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();};
    for(let i=0;i<8;i++){
      const side=i%2?1:-1;
      strand(at(0,.82),at(side*1.36,Math.floor(i/2)*.55+.05));
    }
    for(const scale of [.34,.66,1]){
      for(const side of [-1,1]){
        for(let i=0;i<3;i++)
          strand(at(side*1.36*scale,.82+(.55*i-.77)*scale),at(side*1.36*scale,.82+(.55*(i+1)-.77)*scale));
        strand(at(side*1.36*scale,.82-.77*scale),at(-side*1.36*scale,.82+.88*scale));
      }
    }
    ctx.restore();
  }

  queen(spot,{turn=0,pose='idle',legs=[1,1,1,1,1,1,1,1],flash=[],assemble=1,burst=0,size=1.6,phase2=false,web=0,poison=0}={}){
    const time=this.time(),r=this.game.sceneRenderer;
    const legCount=legs.filter(Boolean).length;
    const limp=(8-legCount)/8;
    const grounded=legCount===0;
    const walking=pose==='walk';
    const step=walking?time*7:time*1.2;
    const lunge=pose==='attack'?1:0;
    const rear=pose==='windup'?1:0;
    const lean=legs.slice(0,4).filter(Boolean).length-legs.slice(4).filter(Boolean).length;
    const drop=grounded?.42:limp*.22;
    const tilt=lean*.04;
    const swell=1+burst*.45;
    if(assemble<.6) return this.swarm(spot,{turn,assemble,size});
    const fade=clamp((assemble-.6)/.4,0,1);
    if(assemble<1) this.swarm(spot,{turn,assemble:.6,size,fade:1-fade});
    const kit=this.kit({...spot,elevation:this.ground(spot)-drop*size},turn,size);
    if(burst<1){
      legs.forEach((alive,i)=>{
        if(!alive || fade<1 && (i%4)*.105>fade) return;
        const {base,knee,foot}=queenLegPath(i,{step,limp,lunge,rear});
        const mid=[(knee[0]+foot[0])/2,(knee[1]+foot[1])/2,knee[2]*.55];
        const palette=flash[i]?wound:shell;
        kit.limb(base,knee,.07,.06,palette,{seg:7});
        kit.blob(knee,.075,.075,.075,flash[i]?wound:joint,{seg:7});
        kit.limb(knee,mid,.06,.045,palette,{seg:7});
        kit.limb(mid,[foot[0],foot[1],foot[2]+drop],.045,.02,palette,{seg:6});
      });
      if(fade<.43){kit.draw();return;}
      const build=clamp((fade-.35)/.65,.18,1);
      const breathe=Math.sin(time*2.2)*.02;
      const abdomen=[-.55,tilt*2,.78+breathe];
      kit.blob(abdomen,.62*swell*build,.5*swell*build,.48*swell*build,phase2?belly:shell,{seg:16});
      kit.blob([.18,tilt,.74],.34*build,.3*build,.26*build,shell,{seg:12});
      const head=[.48+lunge*.2,tilt*.5,.72+rear*.25];
      kit.blob(head,.2,.2,.17,shell,{seg:10});
      for(const s of [-1,1]){
        kit.lathe([head[0]+.12,s*.08,head[2]-.08],[head[0]+.3+lunge*.1,s*.05,head[2]-.28+rear*.15],[[0,.05],[1,.012]],joint,{seg:5});
        kit.limb([head[0]+.05,s*.14,head[2]-.02],[head[0]+.32,s*.24,head[2]-.18],.03,.02,joint,{seg:5});
      }
      const eyes=[[.17,-.07,.08,.035],[.17,.07,.08,.035],[.15,-.13,.12,.022],[.15,.13,.12,.022],[.13,-.04,.14,.02],[.13,.04,.14,.02],[.1,-.1,.15,.016],[.1,.1,.15,.016]];
      const eyeRamp=phase2?['#fff0b8','#ff7a4a','#b8302a','#4a0e08']:['#f6ffd0','#c8e05a','#7a9a2a','#2a3a0a'];
      for(const [du,dv,dh,s] of eyes) kit.blob([head[0]+du,head[1]+dv,head[2]+dh],s,s,s,eyeRamp,{seg:5});
      if(burst>0) for(let k=0;k<7;k++){
        const a=k/7*Math.PI*2;
        kit.blob([abdomen[0]+Math.cos(a)*.45*swell,abdomen[1]+Math.sin(a)*.38*swell,abdomen[2]+.22],.08,.08,.06*burst,wound,{seg:5});
      }
      kit.draw();
      this.crawlers(spot,turn,size,{abdomen,swell,drop,legs,time,step,limp,lunge,rear,fade:fade*(1-burst)});
      const place=this.place(spot,turn,size);
      this.glow(place(head[0]+.15,head[1],head[2]+.1-drop),.35,phase2?'#ff7a4a':'#c8e05a',.25);
      if(web>0) this.webBlob(place(head[0]+.3+web*2.5,head[1],head[2]-drop+Math.sin(web*Math.PI)*.6),web);
      if(poison>0) this.poisonCloud(place(head[0]+.2,0,head[2]-drop),poison,size);
    }
    if(burst>0) this.burstSpray(spot,turn,size,burst);
  }

  crawlers(spot,turn,size,{abdomen,swell,drop,legs,time,step,limp,lunge,rear,fade}){
    if(fade<=0) return;
    const r=this.game.sceneRenderer,{ctx,scale}=r,place=this.place(spot,turn,size);
    const tiny=Math.max(1.2,scale*size*.016);
    const points=[];
    const narrow=r.width<650 || quietSpiders?.matches;
    for(let i=0;i<(narrow?14:34);i++){
      const lane=i*2.399,speed=.18+(i%5)*.05;
      const a=lane+time*speed*(i%2?1:-1),b=.25+.55*((Math.sin(time*.4+i*1.3)+1)/2);
      const u=abdomen[0]+Math.cos(a)*Math.sin(b*Math.PI*.5)*.52*swell;
      const v=abdomen[1]+Math.sin(a)*Math.sin(b*Math.PI*.5)*.42*swell;
      const h=abdomen[2]+Math.cos(b*Math.PI*.5)*.34*swell-drop;
      points.push({p:place(u,v,h),dir:a+Math.PI/2,ph:i});
    }
    for(let i=0;i<(narrow?4:10);i++){
      const u=.18+Math.cos(i*2.1+time*.3)*.26,v=Math.sin(i*2.1+time*.3)*.22;
      points.push({p:place(u,v,.92-drop),dir:i*2.1+time*.3+Math.PI/2,ph:i+40});
    }
    legs.forEach((alive,i)=>{
      if(!alive) return;
      const {base,knee}=queenLegPath(i,{step,limp,lunge,rear});
      const k=(time*.35+i*.37)%1;
      points.push({p:place(base[0]+(knee[0]-base[0])*k,base[1]+(knee[1]-base[1])*k,base[2]+(knee[2]-base[2])*k+.06-drop),dir:Math.atan2(knee[1]-base[1],knee[0]-base[0]),ph:i+60});
    });
    ctx.save();
    ctx.globalAlpha=.85*fade;
    ctx.lineCap='round';
    for(const {p,dir,ph} of points){
      const [x,y]=r.project(...p);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(dir*.5);
      ctx.strokeStyle='#07050a';
      ctx.lineWidth=Math.max(.8,tiny*.35);
      for(let l=0;l<4;l++){
        const o=(l-1.5)*tiny*.55,w=Math.sin(time*18+ph+l*1.7)*tiny*.45;
        ctx.beginPath();ctx.moveTo(o,0);ctx.lineTo(o+w,-tiny*1.3);ctx.moveTo(o,0);ctx.lineTo(o-w,tiny*1.3);ctx.stroke();
      }
      ctx.fillStyle='#07050a';
      ctx.beginPath();ctx.ellipse(0,0,tiny*1.05,tiny*.75,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#8a7a9a';
      ctx.beginPath();ctx.arc(-tiny*.3,-tiny*.3,Math.max(.5,tiny*.25),0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  swarm(spot,{turn=0,assemble=0,size=1.6,fade=1}={}){
    const time=this.time(),r=this.game.sceneRenderer,{ctx,scale}=r,place=this.place(spot,turn,size);
    const k=clamp(assemble/.6,0,1),tiny=Math.max(1.4,scale*size*.02);
    ctx.save();
    ctx.globalAlpha*=fade;
    ctx.lineCap='round';
    const count=quietSpiders?.matches?60:r.width<650?110:220;
    for(let i=0;i<count;i++){
      const a=i*2.399,from=6+((i*37)%7);
      const start=[Math.cos(a)*from,Math.sin(a)*from];
      const d=Math.min(1,Math.max(0,(k-(i%9)*.05)/.7)),e=d*d*(3-2*d);
      const heap=.9*Math.sqrt(((i*.618)%1)),ha=i*1.7;
      const end=[-.2+Math.cos(ha)*heap,Math.sin(ha)*heap*.8,.1+(1-heap)*.9*k];
      const wob=(1-e)*Math.sin(time*9+i)*.25;
      const p=place(start[0]+(end[0]-start[0])*e+wob,start[1]+(end[1]-start[1])*e,end[2]*e);
      const [x,y]=r.project(...p);
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(a);
      ctx.strokeStyle='#07050a';
      ctx.lineWidth=Math.max(.8,tiny*.35);
      for(let l=0;l<4;l++){
        const o=(l-1.5)*tiny*.55,w=Math.sin(time*22+i+l*1.7)*tiny*.5;
        ctx.beginPath();ctx.moveTo(o,0);ctx.lineTo(o+w,-tiny*1.3);ctx.moveTo(o,0);ctx.lineTo(o-w,tiny*1.3);ctx.stroke();
      }
      ctx.fillStyle='#07050a';ctx.beginPath();ctx.ellipse(0,0,tiny,tiny*.7,0,0,Math.PI*2);ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  severedLeg(spot,{turn=0,size=1.6,twitch=0}={}){
    const time=this.time(),kit=this.kit(spot,turn,size);
    const flick=Math.sin(time*14)*.05*twitch;
    kit.limb([-.55,0,.06],[0,.08,.1+flick],.065,.06,shell,{seg:7});
    kit.blob([0,.08,.1+flick],.07,.07,.07,joint,{seg:7});
    kit.limb([0,.08,.1+flick],[.6,-.04,.05],.055,.02,shell,{seg:6});
    kit.blob([-.6,0,.06],.06,.075,.075,wound,{seg:6});
    kit.draw();
  }

  webBlob(point,web){
    const r=this.game.sceneRenderer,{ctx,scale}=r,[x,y]=r.project(...point),s=scale*(.12+web*.2);
    ctx.save();
    ctx.strokeStyle='#eef2f6cc';ctx.lineWidth=Math.max(1,scale*.012);
    for(let i=0;i<8;i++){const a=i/8*Math.PI*2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*s,y+Math.sin(a)*s*.7);ctx.stroke();}
    for(const k of [.35,.7,1]){ctx.beginPath();ctx.ellipse(x,y,s*k,s*k*.7,0,0,Math.PI*2);ctx.stroke();}
    ctx.restore();
  }

  poisonCloud(point,poison,size){
    const time=this.time(),r=this.game.sceneRenderer,{ctx,scale}=r,[x,y]=r.project(point[0],point[1],this.ground({x:point[0],y:point[1]}));
    const radius=scale*4.5*size*.6*poison;
    ctx.save();
    ctx.fillStyle='#7dbf3a'+hex(.16*poison);
    ctx.beginPath();ctx.ellipse(x,y,radius,radius*.55,0,0,Math.PI*2);ctx.fill();
    for(let i=0;i<26;i++){
      const a=i*2.399+time*.2,d=Math.sqrt((i*.618)%1)*radius;
      ctx.fillStyle='#a8e05a'+hex(.18*poison);
      ctx.beginPath();ctx.arc(x+Math.cos(a)*d,y+Math.sin(a)*d*.55-((time*12+i*9)%20),scale*(.12+.08*(i%3)),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  burstSpray(spot,turn,size,burst){
    const r=this.game.sceneRenderer,{ctx,scale}=r,place=this.place(spot,turn,size),time=this.time();
    ctx.save();
    for(let i=0;i<(r.width<650 || quietSpiders?.matches?24:60);i++){
      const a=i*2.399,v=.6+(i%7)*.25,t=burst;
      const p=place(-.55+Math.cos(a)*v*t*2.2,Math.sin(a)*v*t*2.2,.6+Math.sin(t*Math.PI)*.9*(i%3===0?1:.4));
      const [x,y]=r.project(...p);
      if(i%3===0){ctx.fillStyle='#a8c84a'+hex(.7*(1-t));ctx.beginPath();ctx.arc(x,y,scale*.05*(1.2-t),0,Math.PI*2);ctx.fill();continue;}
      const tiny=Math.max(1.4,scale*size*.02);
      ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeStyle='#07050a';ctx.lineWidth=Math.max(.8,tiny*.35);
      for(let l=0;l<4;l++){const o=(l-1.5)*tiny*.55,w=Math.sin(time*22+i+l)*tiny*.5;ctx.beginPath();ctx.moveTo(o,0);ctx.lineTo(o+w,-tiny*1.3);ctx.moveTo(o,0);ctx.lineTo(o-w,tiny*1.3);ctx.stroke();}
      ctx.fillStyle='#07050a';ctx.beginPath();ctx.ellipse(0,0,tiny,tiny*.7,0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    ctx.restore();
  }

  hitSpray(point,{age=0,count=16}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    ctx.save();
    for(let i=0;i<(r.width<650 || quietSpiders?.matches?Math.ceil(count*.55):count);i++){
      const a=i*2.399,v=.4+(i%5)*.15;
      const p=[point[0]+Math.cos(a)*v*age*2,point[1]+Math.sin(a)*v*age*2,Math.max(0,point[2]+Math.sin(age*Math.PI)*.5-age*.4)];
      const [x,y]=r.project(...p),tiny=Math.max(1.3,scale*.026);
      ctx.globalAlpha=clamp(1.4-age,0,1);
      ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.strokeStyle='#07050a';ctx.lineWidth=Math.max(.8,tiny*.35);
      for(let l=0;l<4;l++){const o=(l-1.5)*tiny*.55,w=Math.sin(time*24+i+l)*tiny*.5;ctx.beginPath();ctx.moveTo(o,0);ctx.lineTo(o+w,-tiny*1.3);ctx.moveTo(o,0);ctx.lineTo(o-w,tiny*1.3);ctx.stroke();}
      ctx.fillStyle='#07050a';ctx.beginPath();ctx.ellipse(0,0,tiny,tiny*.7,0,0,Math.PI*2);ctx.fill();ctx.restore();
    }
    ctx.restore();
  }

  glow(point,radius,color,alpha){
    const r=this.game.sceneRenderer,{ctx,scale}=r,[x,y]=r.project(...point),size=Math.max(1,scale*radius);
    const g=ctx.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,color+hex(alpha));g.addColorStop(1,color+'00');
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.fillRect(x-size,y-size,size*2,size*2);ctx.restore();
  }
}
