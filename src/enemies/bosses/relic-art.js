import { clamp, facing } from '../../core/math.js';
import { figureKit, figureMotion, figureTurn } from '../../characters/characters.js';
import { weaponGeometry } from '../../weapons/weapon-models.js';
import { weapons } from '../../config/data.js';

export function drawRelicSite(game,site){
  const r=game.sceneRenderer;
  const height=game.world.groundHeight(site.x,site.y);
  const at=(x,y,z)=>r.project(site.x+x,site.y+y,height+z);
  if(site.relicSite==='water'){
    const glow=.08*Math.sin(game.time*2.7);
    r.polygon([at(-.31,-.26,.11),at(.16,-.20,.12),at(.26,.26,.45),at(-.23,.29,.43)],'#334a53');
    r.glyph(site.x,site.y,height+.42+glow,6,'#89dceb',Math.max(9,r.scale*.29));
    return;
  }
  const grave=site.relicSite==='grave';
  r.polygon([at(-.72,-.47,.05),at(.68,-.46,.06),at(.82,.43,.09),at(-.57,.51,.08)],'#211e2c');
  const top=grave?.29:.56;
  r.polygon([at(-.63,-.50,.09),at(-.48,-.41,top),at(.51,-.39,top*.89),at(.70,.40,.08)],'#575663');
  r.polygon([at(-.48,-.41,top),at(.51,-.39,top*.89),at(.58,.29,top*.72),at(-.46,.35,top*.84)],'#83808d');
  if(grave){
    if(game.profile.defeatedBosses.includes('reaper')) return;
    r.polygon([at(-.28,-.04,.35),at(.36,-.01,.31),at(.34,.075,.32),at(-.21,.06,.36)],'#1d1827');
    r.glyph(site.x,site.y,height+.42,12,'#b390d8',Math.max(8,r.scale*.22));
  }else if(!game.profile.discoveries.includes(site.id)){
    const bladeColor=game.profile.defeatedBosses.includes(site.weaponBoss)?'#ffe8aa':'#a7d6e5';
    r.polygon([at(-.06,.02,.46),at(.04,.04,.47),at(-.05,.05,1.18),at(-.15,.04,1.18)],bladeColor);
    r.polygon([at(-.29,.025,1.10),at(.16,.02,1.13),at(.17,.02,1.20),at(-.27,.025,1.18)],'#846140');
    r.polygon([at(-.14,.02,1.14),at(-.05,.02,1.14),at(-.07,.02,1.43),at(-.16,.02,1.43)],'#3f2e36');
  }
}

export function drawReaper(game,foe){
  const r=game.sceneRenderer;
  const motion=figureMotion(foe,game.time);
  const direction=figureTurn(motion,foe.intent?.angle??facing(foe,game.player),7,Boolean(foe.intent));
  const windup=foe.intent?clamp(foe.intent.age/foe.intent.duration,0,1):0;
  const release=foe.burst?clamp(1-foe.burst.age/.4,0,1):0;
  const angle=direction-.56-windup*.97+release*2.2;
  const x=Math.cos(direction),y=Math.sin(direction);
  const drape=.095*Math.sin(game.time*4)+.16*release;
  const cloak=['#55505f','#33303f','#211f2a','#110f19'];
  const bones=['#e1d7bc','#b7ae9a','#847d73','#57515a'];
  const at=(f,s,z)=>[foe.x+x*f-y*s,foe.y+y*f+x*s,foe.elevation+z];
  const kit=figureKit(r,at,{flash:foe.flash>0?1:0,ink:32});
  for(const side of [-1,1]){
    kit.limb([.03,side*.13,.68],[.07,side*.17,.26],.052,.042,bones);
    kit.blob([.18,side*.18,.13],.13,.065,.063,bones,{seg:7});
    kit.shade([[-.17,side*.26,1.59],[-.16,side*.38,1.15],[-.46-drape,side*.57,.28],
      [-.44,side*.37,.12],[-.60-drape,side*.19,.22],[-.13,0,1.47]],cloak);
    kit.limb([.04,side*.27,1.38],[.22,side*.38,1.07],.063,.044,bones,{seg:8});
    kit.limb([.22,side*.38,1.07],[.42,side*.27,1.02+windup*.15],.046,.044,bones,{seg:8});
  }
  kit.limb([-.03,0,.62],[.015,0,1.54],.108,.11,cloak);
  for(let rib=0;rib<4;rib++){
    const z=1.39-rib*.13;
    kit.line([[.13,-.14,z],[.225,0,z-.045],[.13,.14,z]],bones[1],.031,{halo:false});
  }
  kit.blob([.045,0,1.64],.235,.227,.28,cloak,{seg:13});
  kit.blob([.15,0,1.61],.146,.146,.154,bones,{seg:11});
  kit.blob([.19,0,1.49],.105,.106,.065,bones,{seg:8});
  for(const side of [-1,1]){
    kit.blob([.273,side*.065,1.625],.031,.037,.026,cloak,{seg:7});
    kit.line([[.301,side*.084,1.627],[.302,side*.050,1.628]],'#d4a2ff',.018,{halo:false});
  }
  const grip=at(.42,.27,1.02+windup*.15);
  const {faces}=weaponGeometry(weapons.reaperscythe);
  kit.worldPart(faces.map(({points,color})=>({color,points:points.map(([u,v,z])=>[
    grip[0]+Math.cos(angle)*u*1.24-Math.sin(angle)*v,
    grip[1]+Math.sin(angle)*u*1.24+Math.cos(angle)*v,
    grip[2]+z+u*(.24+windup*.51-release*.39)
  ])})));
  kit.draw();
}

export function drawRelicEffects(game){
  const {sceneRenderer:r,combat,world,player}=game;
  const {ctx,scale}=r;
  const line=(points,color,width)=>{
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.strokeStyle=color;
    ctx.lineWidth=Math.max(.85,scale*width);
    ctx.stroke();
  };
  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  for(const wave of combat.relicWaves){
    const c=Math.cos(wave.angle),s=Math.sin(wave.angle);
    const points=Array.from({length:11},(_,i)=>{
      const offset=(i-5)/5;
      const front=(1-offset*offset)*.22;
      const x=wave.x+c*front-s*offset*.68,y=wave.y+s*front+c*offset*.68;
      return r.project(x,y,world.groundHeight(x,y)+.41+front*.30);
    });
    ctx.globalAlpha=Math.min(1,wave.life*4);
    line(points,'#2fbacf55',.18);
    line(points,'#baf7ff',.043);
  }
  for(const bolt of combat.relicBolts){
    const to=r.project(bolt.to.x,bolt.to.y,(bolt.to.elevation??0)+.78);
    const from=bolt.from?r.project(bolt.from.x,bolt.from.y,(bolt.from.elevation??0)+.84):[to[0]-scale*.71,to[1]-scale*3.1];
    const points=Array.from({length:8},(_,i)=>{
      const t=i/7,zig=i%2?1:-1;
      return [from[0]+(to[0]-from[0])*t+zig*Math.sin(t*Math.PI)*scale*.18,
        from[1]+(to[1]-from[1])*t+zig*Math.sin(t*Math.PI)*scale*.072];
    });
    ctx.globalAlpha=Math.min(1,bolt.life*6);
    line(points,bolt.kind==='storm'?'#ffbf645d':'#7be6aa65',.15);
    line(points,bolt.kind==='storm'?'#fff5bf':'#baffdc',.038);
  }
  for(const foe of game.foes){
    if(foe.soulDrain?.visit!==world.areaVisit || !foe.hp || !world.sameCombatSpace(foe)) continue;
    const target=r.project(player.x,player.y,player.elevation+.76);
    const source=r.project(foe.x,foe.y,foe.elevation+.65);
    const points=Array.from({length:9},(_,i)=>{
      const t=i/8;
      return [source[0]+(target[0]-source[0])*t,
        source[1]+(target[1]-source[1])*t-Math.sin(Math.PI*t)*scale*.36];
    });
    ctx.globalAlpha=.72;
    line(points,'#20152e',.13);
    line(points,'#ab83d1',.028);
    const phase=1-foe.soulDrain.wait/.29;
    const [x,y]=points[Math.floor(clamp(phase,0,1)*8)];
    ctx.fillStyle='#efe2ff';
    ctx.fillRect(x-1,y-1,Math.max(2,scale*.06),Math.max(2,scale*.06));
  }
  ctx.restore();
}
