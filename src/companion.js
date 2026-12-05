import { distance, facing } from "./math.js";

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
      draw:()=>this.draw()
    };
  }

  rejoin(){
    if(!this.game.profile.companion){this.actor=null;return;}
    const {player,aim}=this.game;
    this.join({x:player.x-Math.cos(aim)*.68,y:player.y-Math.sin(aim)*.68});
  }

  update(dt){
    const {game}=this;
    const pet=this.actor;
    if(!pet) return;
    if(distance(pet,game.player)>7.8){this.rejoin();return;}
    pet.cooldown=Math.max(0,pet.cooldown-dt);
    pet.pounce=Math.max(0,pet.pounce-dt);
    const targets=game.foes.filter(foe=>foe.hp>0 && !foe.hop && distance(game.player,foe)<4.0 &&
      (foe.alert||foe.hp<foe.maxHp));
    const foe=targets.reduce((nearest,next)=>!nearest||distance(pet,next)<distance(pet,nearest)?next:nearest,null);
    const {aim,player}=game;
    const home={x:player.x-Math.cos(aim)*.94-Math.sin(aim)*.66,
      y:player.y-Math.sin(aim)*.94+Math.cos(aim)*.66};
    const target=foe??home;
    const gap=distance(pet,target);
    const limit=foe?.87:.42;
    pet.pace=Math.max(0,pet.pace-dt*4);
    if(gap>limit){
      pet.angle=facing(pet,target);
      game.world.move(pet,pet.angle,Math.min(gap-limit,dt*(foe?5.8:4.7)));
      pet.pace=1;
    }else if(foe && pet.cooldown===0){
      pet.angle=facing(pet,foe);
      pet.pounce=.30;
      pet.cooldown=2.15;
      game.audio.play('foxBite');
      game.combat.hurt(foe,foe.boss?8:13,'#f1bc8a');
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
    const c=Math.cos(angle),s=Math.sin(angle);
    const leap=Math.sin(pounce/.30*Math.PI);
    const stride=Math.sin(time*16)*pace;
    const at=(u,v,z)=>r.project(x+c*u-s*v,y+s*u+c*v,elevation+z+leap*.22);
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
    facet([[-.43,0,.35],[-.28,-.08,.44],[.21,-.09,.45],[.38,0,.40],[.18,.09,.38]],'#cf9162');
    leg(-far,-.29);leg(-far,.22);
    facet([[.10,-.16,.33],[.20,-.16,.57],[.31,0,.62],[.46,-.105,.43],
      [.56,0,.37],[.37,.16,.34]],'#d79a68');
    for(const side of [-1,1]){
      facet([[.20,side*.13,.50],[.13,side*.16,.73],[.32,side*.15,.57]],'#70443c');
      facet([[.34,side*.09,.49],[.48,side*.09,.47],[.39,side*.13,.45]],'#fbe5af');
    }
    facet([[.51,-.066,.40],[.56,0,.37],[.51,.074,.39]],'#2f292c');
    if(pounce>.05){
      const alpha=ctx.globalAlpha;
      ctx.globalAlpha*=leap;
      r.glyph(x+c*.60,y+s*.60,elevation+.40,2,'#ffd9a6',Math.max(7,r.scale*.18));
      ctx.globalAlpha=alpha;
    }
  }
}
