import { clamp, facing } from '../../core/math.js';
import { drawHuntBoss } from '../bestiary.js';
import { drawReaper } from './relic-art.js';

const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export const bossArrivals={
  'archive-keeper':{duration:2.08,sound:'sluiceDrain',accent:'#bae1a2'},
  'root-watcher':{duration:2.3,sound:'rootSlam',accent:'#d6af73'},
  founder:{duration:2.48,sound:'bellSlam',accent:'#f2ad62'},
  'sluice-warden':{duration:2.55,sound:'rootSlam',accent:'#9ddfd9'},
  frostwing:{duration:2.72,sound:'iceCharge',accent:'#bce9f5'},
  reaper:{duration:2.22,sound:'rootCharge',accent:'#ce99ef'},
  'grub-mother':{duration:2.35,sound:'spit',accent:'#e4cbaa'},
  'eye-keeper':{duration:1.55,sound:'eyeLock',accent:'#ffcfab'}
};

const ease=t=>t*t*(3-2*t);
const fade=(low,high,t)=>ease(clamp((t-low)/(high-low),0,1));

function driftingGlyphs(game,spot,count,color,t,{reach=2.3,height=1.6}={}){
  const r=game.sceneRenderer,{ctx}=r;
  const total=r.width<650?Math.ceil(count/2):count;
  ctx.save();
  for(let i=0;i<total;i++){
    const a=i*2.399,age=(t+i*.13)%1,spread=age*reach*(.45+(i%6)*.11);
    const x=spot.x+Math.cos(a)*spread,y=spot.y+Math.sin(a)*spread;
    ctx.globalAlpha=(1-age)*.8;
    r.glyph(x,y,spot.elevation+Math.sin(Math.PI*age)*height,i,color,Math.max(7,r.scale*.18));
  }
  ctx.restore();
}

export function drawBossArrival(game,actor,progress){
  const r=game.sceneRenderer,{ctx}=r;
  const active=progress!==null,still=quiet?.matches;
  if(still && active) return false;
  const t=progress??0;
  const turn=facing(actor,game.player),z=actor.elevation;
  const time=still?0:game.time;
  const ring=(radius,color)=>r.ring(actor,radius,color);
  switch(actor.bossId){
    case 'archive-keeper':{
      const rise=fade(.06,.84,t);
      ring(1.25+.84*rise,'#6dad9a38');
      r.foeArt.reedWarden({...actor,elevation:z-1.72*(1-rise)},{
        size:1.55,turn,pose:t>.58 && t<.9?'windup':'idle',phase2:t>.62,
        walk:null
      });
      if(active) driftingGlyphs(game,actor,20,'#b0e8c1',t,{height:.9});
      return true;
    }
    case 'root-watcher':{
      const rise=fade(.15,.83,t);
      const points=Array.from({length:11},(_,i)=>{
        const a=i*2.399;
        const outward=.85+Math.sin(time*1.6+i)*.12+(i%3)*.1;
        const x=actor.x+Math.cos(a)*outward,y=actor.y+Math.sin(a)*outward;
        return [r.project(x,y,z+.08),r.project(actor.x+Math.cos(a)*.37,actor.y+Math.sin(a)*.37,z+.28+rise*(.5+i%4*.19)),
          r.project(actor.x+Math.cos(a+.7)*.09,actor.y+Math.sin(a+.7)*.09,z+.12+rise*1.7)];
      });
      ctx.save();
      for(const path of points){
        ctx.beginPath();ctx.moveTo(...path[0]);ctx.quadraticCurveTo(...path[1],...path[2]);
        ctx.strokeStyle='#352920';ctx.lineWidth=Math.max(2,r.scale*.14);ctx.stroke();
        ctx.strokeStyle='#9a7951';ctx.lineWidth=Math.max(1,r.scale*.047);ctx.stroke();
      }
      ctx.restore();
      if(rise>.16){
        ctx.save();ctx.globalAlpha*=rise;
        drawHuntBoss(game,{...actor,elevation:z-(1-rise)*1.6});
        ctx.restore();
      }
      if(active) driftingGlyphs(game,actor,16,'#ba9b69',t,{reach:1.7});
      return true;
    }
    case 'founder':{
      const face=fade(.26,.64,t),swing=active && t>.69;
      const pose=swing?'strike':active && t>.53?'windup':Math.sin(time*5.2)>.28?'windup':'strike';
      r.foeArt.bellFounder(actor,{turn:turn+Math.PI*(1-face),pose,size:1.45});
      if(!still) driftingGlyphs(game,actor,15,'#ffb460',active?t:time*.55,{reach:1.25,height:1.2});
      if(swing) r.encounters.bellShockwave(actor,{progress:clamp((t-.69)/.31,0,1),radius:3.4});
      return true;
    }
    case 'sluice-warden':{
      const rise=fade(.16,.76,t);
      ring(1.4+rise*2.8,'#75bbc041');
      r.foeArt.seaSerpent({...actor,elevation:z-.9*(1-rise)},{turn,size:1.7,rise:Math.max(.06,rise),pose:t>.7?'windup':'idle'});
      if(!still) driftingGlyphs(game,actor,active?24:8,'#c9f8f6',active?t:time*.32,{height:active?1.9:.48});
      return true;
    }
    case 'frostwing':{
      if(t<.25){
        r.encounters.dragonFlight({...actor,elevation:z-.42*(1-fade(0,.25,t))},
          {turn,size:1.35,height:0,flap:.03+.19*fade(0,.25,t)});
        if(!still) driftingGlyphs(game,actor,8,'#e1f3fc',time*.35,{reach:1.3,height:.65});
      }else if(t<.84){
        const lift=Math.sin(Math.PI*(t-.25)/.59)*2.12;
        r.encounters.dragonFlight(actor,{turn,size:1.48,height:lift,flap:.39+t*.5});
      }else{
        drawHuntBoss(game,actor);
        ring(1.2+(t-.84)*19,'#b6eaff4b');
      }
      return true;
    }
    case 'reaper':{
      const grave=game.area().sites.find(site=>site.relicSite==='grave')??actor;
      const rise=fade(.14,.77,t),move=fade(.38,1,t);
      const x=grave.x+(actor.x-grave.x)*move,y=grave.y+(actor.y-grave.y)*move;
      const spot={...actor,x,y,elevation:game.world.groundHeight(x,y)};
      r.ring(spot,1.3+.64*rise,'#9672bc50');
      if(!still) driftingGlyphs(game,spot,12,'#b994dc',active?t:time*.3,{height:1.11});
      if(active){
        drawReaper(game,{...spot,elevation:spot.elevation-1.75*(1-rise),
          intent:t>.62?{angle:turn,age:(t-.62)*2.4,duration:1}:null});
      }
      return true;
    }
    case 'grub-mother':{
      const rise=fade(.13,.74,t);
      r.depthArt.grubMother(actor,{turn,size:1.9,coil:1-rise,sleep:1-rise,wake:rise,spit:t>.63?Math.sin((t-.63)/.37*Math.PI):0});
      if(!still) driftingGlyphs(game,actor,active?16:6,'#edcbb2',active?t:time*.33,{reach:1.38,height:.44});
      return true;
    }
    case 'eye-keeper':
      ring(1.04+1.6*t,'#c6937950');
      if(active && !still) driftingGlyphs(game,actor,12,'#f8d1ad',t,{height:2.2});
      game.models.golem({...actor,entranceEye:fade(.21,.89,t)});
      return true;
    default:
      return false;
  }
}
