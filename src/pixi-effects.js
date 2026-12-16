import { Container, Graphics, Renderer, Texture } from 'pixi.js';
import { AdjustmentFilter, AdvancedBloomFilter, GlowFilter, TwistFilter } from 'pixi-filters';
import { Emitter } from '@pixi/particle-emitter';

export function createPixiEffects(){
  const view=document.createElement('canvas');
  const gpu=new Renderer({view,width:1,height:1,backgroundAlpha:0,antialias:false,powerPreference:'low-power'});
  const stage=new Container();
  const sparks=new Container();
  const marks=new Graphics();
  stage.addChild(marks,sparks);
  const glow=new GlowFilter({distance:5,outerStrength:1.55,innerStrength:0,color:0xffa45e,quality:.12});
  const bloom=new AdvancedBloomFilter({threshold:.55,bloomScale:.65,brightness:1,blur:2,quality:2});
  const color=new AdjustmentFilter({saturation:1.12});
  const twist=new TwistFilter({radius:25,angle:0});
  marks.filters=[glow,bloom,color,twist];
  const emitter=new Emitter(sparks,{
    lifetime:{min:.22,max:.40},frequency:1,emit:false,autoUpdate:false,maxParticles:34,particlesPerWave:5,
    behaviors:[
      {type:'alpha',config:{alpha:{list:[{time:0,value:.85},{time:1,value:0}]}}},
      {type:'scaleStatic',config:{min:.14,max:.27}},
      {type:'moveSpeedStatic',config:{min:30,max:72}},
      {type:'rotation',config:{minStart:0,maxStart:360,minSpeed:-90,maxSpeed:90}},
      {type:'colorStatic',config:{color:'ffe6ae'}},
      {type:'textureSingle',config:{texture:Texture.WHITE}}
    ]
  });
  const targets=new WeakMap();
  return {
    draw(r,dt,ratio){
      const {game}=r,{combat}=game;
      const lock=game.lockedTarget;
      const fresh=game.foes.filter(foe=>foe.flash>.10 && (targets.get(foe)??-1)+.22<game.time &&
        game.world.sameCombatSpace(foe) && r.worldReveal.visibility(foe.x,foe.y)>.2);
      const rift=combat.riftWake;
      const encounter=combat.eyeFinale.covers();
      if(!lock && !fresh.length && !rift && !encounter && !emitter.particleCount) return;
      const width=Math.round(r.width),height=Math.round(r.height);
      if(gpu.width!==width || gpu.height!==height) gpu.resize(width,height);
      marks.clear();
      stage.alpha=game.profile.effectStrength/100;
      if(lock){
        const [x,y]=r.project(lock.x,lock.y,lock.elevation+(lock.boss?1.12:.72));
        marks.lineStyle(1.3,0xffd392,.82).drawCircle(x,y,5.5);
      }
      if(encounter){
        for(const beam of combat.eyeFinale.beams){
          const a=r.project(beam.x,beam.y,combat.eyeFinale.floor+2.2);
          const b=r.project(beam.x+Math.cos(beam.angle)*14,beam.y+Math.sin(beam.angle)*14,combat.eyeFinale.floor+.3);
          marks.lineStyle(2.2,0xffb05c,Math.max(0,.66-beam.age*2)).moveTo(...a).lineTo(...b);
        }
      }
      if(rift){
        const [x,y]=r.project(game.player.x,game.player.y,game.player.elevation+.12);
        twist.offset.set(x,y);
        twist.angle=.32;
        marks.lineStyle(1.4,0xa9d9ff,.6).drawEllipse(x,y,18,8);
      }else twist.angle=0;
      for(const foe of fresh){
        const [x,y]=r.project(foe.x,foe.y,foe.elevation+.8);
        targets.set(foe,game.time);
        emitter.updateOwnerPos(x,y);
        emitter.emitNow();
      }
      emitter.update(Math.min(dt,.05));
      gpu.render(stage);
      r.display.setTransform(ratio,0,0,ratio,0,0);
      r.display.drawImage(view,0,0,width,height);
    },
    destroy(){emitter.destroy();stage.destroy({children:true});gpu.destroy(false);}
  };
}
