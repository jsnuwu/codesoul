import { figureBlend, figureKit, figureLocal, figureMotion, figureTurn } from "./characters.js";
import { distance, facing } from "../core/math.js";
import { activeArmorSet, companionMaxLife } from "../config/data.js";

export class CombatCompanion {
  constructor(game){
    this.game=game;
    this.actor=null;
    this.summons=[];
  }

  join(at){
    const {game}=this;
    this.actor={
      x:at.x,y:at.y,elevation:game.world.groundHeight(at.x,at.y),
      angle:game.aim??0,pace:0,pounce:0,cooldown:.6,shadowRadius:.29,
      hp:game.profile.companionHp,maxHp:companionMaxLife,flash:0,smoke:0,recall:0,
      draw:()=>this.draw()
    };
  }

  rejoin(){
    const {game}=this,{player,aim}=game;
    if(game.profile.companion) this.join({x:player.x-Math.cos(aim)*.68,y:player.y-Math.sin(aim)*.68});
    else this.actor=null;
    this.summons=[];
    this.updateSummons(0);
  }

  rest(){
    const {profile}=this.game;
    profile.summonLife={wisp:58,boneHound:90};
    for(const actor of this.summons) actor.hp=actor.maxHp;
    if(!profile.companion) return;
    profile.companionHp=companionMaxLife;
    if(this.actor) this.actor.hp=companionMaxLife;
  }

  hitSummon(actor,damage){
    actor.hp=Math.max(0,actor.hp-Math.round(damage*.72));
    this.game.profile.summonLife[actor.summon]=actor.hp;
    this.game.world.chartDirty=true;
  }

  updateSummons(dt){
    const {game}=this,{player,world,combat}=game;
    if(activeArmorSet(game.profile.armor)!=='summoner' || world.memory){
      this.summons=[];
      return;
    }
    if(!this.summons.length){
      this.summons=['wisp','boneHound'].map((summon,i)=>{
        const actor={summon,x:player.x-.6,y:player.y+(i?-.65:.65),elevation:player.elevation,
          maxHp:i?90:58,hp:game.profile.summonLife[summon],shadowRadius:.29,cooldown:1.2,turn:game.aim};
        actor.draw=()=>game.sceneRenderer.depthArt[summon](actor,{turn:actor.turn,
          pose:actor.moving?'run':'idle',step:actor.moving?game.time:0});
        return actor;
      });
    }
    for(const actor of this.summons){
      if(!actor.hp) continue;
      actor.cooldown=Math.max(0,actor.cooldown-dt);
      const gap=distance(actor,player);
      if(gap>6 || !world.sameCombatSpace(actor)) Object.assign(actor,{x:player.x,y:player.y,elevation:player.elevation});
      let enemy, nearest=Infinity;
      for(const foe of game.foes){
        if(!foe.hp || !foe.alert || foe.hop || !world.sameCombatSpace(foe) || distance(foe,player)>=7) continue;
        const range=distance(foe,actor);
        if(range<nearest){enemy=foe;nearest=range;}
      }
      const ranged=actor.summon==='wisp';
      const target=enemy??player,reach=enemy?(ranged?4.2:1.12):1.3;
      actor.turn=facing(actor,target);
      actor.moving=distance(actor,target)>reach;
      if(actor.moving) world.move(actor,actor.turn,dt*(ranged?3.5:4.5));
      else if(enemy && !actor.cooldown){
        actor.cooldown=ranged?1.38:1.05;
        if(ranged) combat.projectiles.push({x:actor.x,y:actor.y,direction:actor.turn,damage:13,speed:9,life:.56,
          color:'#a1d9ff',region:game.area().id,arrow:true,summon:true});
        else{
          combat.hurt(enemy,17,'#e1c7ab',undefined,undefined,.40);
          combat.resolveDefeated();
        }
      }
    }
  }

  hurt(damage){
    const {game,actor}=this;
    if(!actor?.hp) return;
    actor.hp=Math.max(0,actor.hp-Math.max(1,Math.round(damage*.70)));
    actor.flash=.24;
    game.profile.companionHp=actor.hp;
    game.world.chartDirty=true;
    game.audio.play('foxHit');
    if(actor.hp===0){
      actor.pounce=0;
      game.ui.notify('Der Kohlenfuchs ist zu Boden gegangen · G zum Aufhelfen');
      game.saveProfile();
    }
  }

  give(amount){
    const {game,actor}=this;
    if(!actor || actor.hp>=actor.maxHp || distance(actor,game.player)>2.35) return false;
    actor.hp=Math.min(actor.maxHp,actor.hp+amount);
    actor.smoke=2.2;
    actor.flash=0;
    actor.cooldown=Math.max(actor.cooldown,.80);
    game.profile.companionHp=actor.hp;
    game.ui.notify('Kohlenfuchs versorgt');
    return true;
  }

  recall(){
    const {game,actor}=this;
    if(!game.active || game.ui.menuType || game.world.passage || !actor) return;
    if(!actor.hp){
      game.ui.notify('Der Kohlenfuchs ist am Boden · G zum Aufhelfen');
      return;
    }
    if(actor.recall>2.65) return;
    actor.recall=3.2;
    actor.pounce=0;
    game.audio.play('foxRecall');
    game.ui.notify('Der Kohlenfuchs läuft zu dir zurück');
  }

  update(dt){
    const {game}=this;
    const pet=this.actor;
    if(!pet) return;
    if(distance(pet,game.player)>7.8){
      pet.x=game.player.x-Math.cos(game.aim)*.68;
      pet.y=game.player.y-Math.sin(game.aim)*.68;
      pet.elevation=game.world.groundHeight(pet.x,pet.y);
    }
    pet.flash=Math.max(0,pet.flash-dt);
    pet.smoke=Math.max(0,pet.smoke-dt);
    pet.recall=Math.max(0,pet.recall-dt);
    if(!pet.hp){pet.pace=0;return;}
    pet.cooldown=Math.max(0,pet.cooldown-dt);
    pet.pounce=Math.max(0,pet.pounce-dt);
    const beingFed=game.combat.usingItem?.recipient==='companion'||pet.smoke>1.3;
    const targets=beingFed||pet.recall>0?[]:game.foes.filter(foe=>foe.hp>0 && !foe.hop && game.world.sameCombatSpace(foe) && distance(game.player,foe)<4.0 &&
      (foe.alert||foe.hp<foe.maxHp));
    const foe=targets.reduce((nearest,next)=>!nearest||distance(pet,next)<distance(pet,nearest)?next:nearest,null);
    const {aim,player}=game;
    const home={x:player.x-Math.cos(aim)*.94-Math.sin(aim)*.66,
      y:player.y-Math.sin(aim)*.94+Math.cos(aim)*.66};
    const target=foe??(game.world.blocked(home.x,home.y)?player:home);
    const gap=distance(pet,target);
    const limit=foe?.87:.42;
    pet.pace=Math.max(0,pet.pace-dt*4);
    if(gap>limit){
      pet.angle=facing(pet,target);
      game.world.move(pet,pet.angle,Math.min(gap-limit,dt*(pet.recall>0?8.3:foe?5.8:4.7)));
      pet.pace=1;
    }else if(foe && pet.cooldown===0){
      pet.angle=facing(pet,foe);
      pet.pounce=.30;
      const bonded=game.profile.talents.includes('bond');
      pet.cooldown=bonded?1.55:1.9;
      game.audio.play('foxBite');
      game.combat.hurt(foe,(foe.boss?10:17)+(bonded?4:0),'#f1bc8a',undefined,undefined,.40);
      game.combat.resolveDefeated();
    }
    const ground=game.world.groundHeight(pet.x,pet.y);
    pet.elevation+=(ground-pet.elevation)*Math.min(1,dt*15);
  }

  draw(actor=this.actor){
    if(!actor) return;
    const {sceneRenderer:r,time}=this.game;
    const {ctx}=r;
    const {x,y,elevation,pounce=0}=actor;
    const down=actor.hp===0;
    const motion=figureMotion(actor,time);
    const angle=figureTurn(motion,actor.angle??0,10,pounce>0||down);
    const pace=figureBlend(motion,'pace',actor.pace??0,8);
    const drift=figureLocal(motion,angle);
    const c=Math.cos(angle),s=Math.sin(angle);
    const leap=Math.sin(pounce/.30*Math.PI);
    const at=(u,v,z)=>r.project(x+c*u-s*v,y+s*u+c*v,elevation+z*(down?.41:1)+leap*.22);
    const kit=figureKit(r,(u,v,z)=>[x+c*u-s*v,y+s*u+c*v,elevation+z*(down?.41:1)+leap*.22],
      {flash:actor.flash>0?1:0,outline:'#170d0b'});
    const fur=['#f6bb7f','#de8d52','#ad5c35','#6f3622'];
    const cream=['#fff4de','#f2d8b0','#cfab80','#977657'];
    const soot=['#6b585a','#45363b','#2c2126','#1a1216'];
    const phase=time*16;
    const crouch=pounce>0?.06*(1-leap):0;
    for(const [front,side,offset] of [[.21,1,0],[.21,-1,Math.PI],[-.21,1,Math.PI],[-.21,-1,0]]){
      const swing=Math.sin(phase+offset)*pace;
      const lift=Math.max(0,Math.cos(phase+offset))*pace*.07+leap*.05;
      const hip=[front,side*.075,.33-crouch];
      const paw=[front+swing*.13+(leap?front*.35:0),side*.085,.035+lift];
      const knee=[(hip[0]+paw[0])/2+(front<0?-.05:.035),side*.085,(hip[2]+paw[2])/2+.02];
      kit.limb(hip,knee,.055,.042,fur,{seg:7});
      kit.limb(knee,paw,.038,.03,soot,{seg:6});
      kit.blob([paw[0]+.025,paw[1],paw[2]],.04,.032,.026,soot,{seg:6});
    }
    const sway=Math.sin(time*(4+pace*3)+x)*(.16-pace*.06)+drift.side*1.4;
    const stream=Math.max(0,-drift.front)*.55+pace*.05;
    const curl=.42+.05*Math.sin(time*2.2+x)-stream*.3;
    kit.limb([-.3,0,.38-crouch],[-.48-stream*.3,sway*.5,curl],.075,.115,fur,{seg:9});
    kit.limb([-.48-stream*.3,sway*.5,curl],[-.66-stream*.55,sway,curl+.11-stream*.25],.115,.07,fur,{seg:9});
    kit.blob([-.7-stream*.6,sway*1.05,curl+.14-stream*.28],.07,.06,.065,cream,{seg:8});
    kit.limb([-.27,0,.37-crouch],[.22,0,.39-crouch],.135,.125,fur,{seg:11});
    kit.blob([.2,0,.33-crouch],.1,.095,.1,cream,{seg:9});
    const nod=Math.sin(time*(2.3+pace*14)+x)*(.02-pace*.008)+(pounce>0?-.05*(1-leap):0)-pace*.025;
    kit.blob([.39,0,.53+nod-crouch],.125,.11,.1,fur,{seg:11});
    kit.limb([.44,0,.5+nod-crouch],[.62,0,.465+nod-crouch],.062,.024,cream,{seg:8});
    kit.blob([.635,0,.468+nod-crouch],.025,.022,.02,soot,{seg:6});
    for(const side of [-1,1]){
      kit.lathe([.35,side*.07,.6+nod-crouch],[.32,side*.1,.79+nod-crouch],[[0,.05],[.55,.034],[1,0]],fur,{seg:7});
      kit.lathe([.33,side*.093,.72+nod-crouch],[.32,side*.1,.79+nod-crouch],[[0,.022],[1,0]],soot,{seg:6});
      if(!down) kit.blob([.5,side*.052,.56+nod-crouch],.016,.022,.017,['#fff8d2','#fbe5af','#d9b77a','#8b6a43'],{seg:6});
    }
    kit.draw();
    if(pounce>.05){
      const alpha=ctx.globalAlpha;
      ctx.globalAlpha*=leap;
      r.glyph(x+c*.60,y+s*.60,elevation+.40,2,'#ffd9a6',Math.max(7,r.scale*.18));
      ctx.globalAlpha=alpha;
    }
    if(actor.smoke>0){
      const alpha=ctx.globalAlpha;
      const tip=at(.65,.087,.38);
      ctx.beginPath();
      ctx.moveTo(...at(.52,.051,.385));
      ctx.lineTo(...tip);
      ctx.strokeStyle='#e7d5b9';ctx.lineWidth=Math.max(.9,r.scale*.024);ctx.stroke();
      ctx.fillStyle='#ffae73';
      ctx.fillRect(tip[0]-1,tip[1]-1,2.2,2.2);
      for(let i=0;i<5;i++){
        const t=(time*.76+i*.17)%1;
        const w=Math.max(1.3,r.scale*(.022+t*.051));
        const [px,py]=at(.65+t*.14,.087+Math.sin(t*7+i)*.062,.45+t*.46);
        ctx.globalAlpha=alpha*(1-t)*Math.min(1,actor.smoke)*.56;
        ctx.strokeStyle='#c1d9d7';ctx.lineWidth=1;
        ctx.beginPath();ctx.ellipse(px,py,w,w*.48,-.35,0,Math.PI*2);ctx.stroke();
      }
      ctx.globalAlpha=alpha;
    }
    if(actor.hp<actor.maxHp){
      const [px,py]=at(.08,0,.91);
      const width=Math.max(15,r.scale*.72);
      ctx.fillStyle=down?'#75423c':'#192022';
      ctx.fillRect(px-width/2-1,py-1,width+2,5);
      ctx.fillStyle='#e3a168';
      ctx.fillRect(px-width/2,py,width*actor.hp/actor.maxHp,3);
    }
    if(actor.recall>2.65){
      const [px,py]=at(.28,0,1.05);
      ctx.strokeStyle='#e7d8ac';
      ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(px-4,py-3);ctx.lineTo(px,py+1);ctx.lineTo(px+4,py-3);ctx.stroke();
    }
  }
}
