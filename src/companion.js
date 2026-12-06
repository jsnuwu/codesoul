import { distance, facing } from "./math.js";
import { companionMaxLife } from "./data.js";

export class CombatCompanion {
  constructor(game){
    this.game=game;
    this.actor=null;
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
    if(!this.game.profile.companion){this.actor=null;return;}
    const {player,aim}=this.game;
    this.join({x:player.x-Math.cos(aim)*.68,y:player.y-Math.sin(aim)*.68});
  }

  rest(){
    const {profile}=this.game;
    if(!profile.companion) return;
    profile.companionHp=companionMaxLife;
    if(this.actor) this.actor.hp=companionMaxLife;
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
      pet.cooldown=bonded?1.77:2.15;
      game.audio.play('foxBite');
      game.combat.hurt(foe,(foe.boss?8:13)+(bonded?4:0),'#f1bc8a');
      game.combat.resolveDefeated();
    }
    const ground=game.world.groundHeight(pet.x,pet.y);
    pet.elevation+=(ground-pet.elevation)*Math.min(1,dt*15);
  }

  draw(actor=this.actor){
    if(!actor) return;
    const {sceneRenderer:r,time}=this.game;
    const {ctx}=r;
    const {x,y,elevation,angle=0,pace=0,pounce=0}=actor;
    const down=actor.hp===0;
    const c=Math.cos(angle),s=Math.sin(angle);
    const leap=Math.sin(pounce/.30*Math.PI);
    const stride=Math.sin(time*16)*pace;
    const at=(u,v,z)=>r.project(x+c*u-s*v,y+s*u+c*v,elevation+z*(down?.41:1)+leap*.22);
    const facet=(verts,shade)=>r.polygon(verts.map(point=>at(...point)),shade);
    const far=c>s?-1:1;
    const leg=(side,front)=>{
      const u=front+(side>0?1:-1)*stride*.09;
      facet([[front,side*.13,.26],[front+.095,side*.15,.23],[u+.04,side*.17,.025],
        [u-.05,side*.17,.016]],side===far?'#744b3f':'#392f36');
    };
    leg(far,-.29);leg(far,.22);
    const swing=Math.sin(time*4+x)*.16;
    facet([[-.31,0,.30],[-.65,swing*.52,.31],[-.90,swing,.50],[-.75,swing-.13,.40],
      [-.52,swing-.12,.21]],'#8f5840');
    facet([[-.69,swing*.83,.32],[-.98,swing,.51],[-.84,swing-.10,.54],[-.72,swing-.15,.42]],'#d9b48c');
    facet([[-.44,0,.34],[-.30,-.18,.24],[.21,-.19,.25],[.38,0,.40],[.19,.20,.27],
      [-.32,.19,.23]],'#a76b4c');
    facet([[-.43,0,.35],[-.28,-.08,.44],[.21,-.09,.45],[.38,0,.40],[.18,.09,.38]],
      actor.flash>0?'#ead0ac':'#cf9162');
    leg(-far,-.29);leg(-far,.22);
    facet([[.10,-.16,.33],[.20,-.16,.57],[.31,0,.62],[.46,-.105,.43],
      [.56,0,.37],[.37,.16,.34]],'#d79a68');
    for(const side of [-1,1]){
      facet([[.20,side*.13,.50],[.13,side*.16,.73],[.32,side*.15,.57]],'#70443c');
      if(!down) facet([[.34,side*.09,.49],[.48,side*.09,.47],[.39,side*.13,.45]],'#fbe5af');
    }
    facet([[.51,-.066,.40],[.56,0,.37],[.51,.074,.39]],'#2f292c');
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
