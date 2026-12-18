import { abilitySpecs } from "../config/data.js";
import { clamp } from "../core/math.js";
import { drawStoneShard, shardHeight } from "../world/debris-art.js";

const fullTurn=Math.PI*2;
const pulseGlyphs='<>+01:';
const wardGlyphs='01+<>:';
const reducedAbilityMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const unit=value=>clamp(value,0,1);
const easeOut=value=>1-(1-value)**3;
const wardStone=['#a19880','#656759','#333b37'];

function drawCounterShards(game,wave,airborne,still) {
  const {sceneRenderer:r,world}=game;
  const {ctx}=r;
  const {plateAge,age,radius}=wave;
  const spin=still?0:easeOut(unit(plateAge/.46))*.35+plateAge*.40;
  ctx.save();
  ctx.globalCompositeOperation='source-over';
  for(let i=0;i<6;i++){
    const time=age-i*.012;
    if(time<0) continue;
    const t=unit(time/.60);
    const angle=spin+i*fullTurn/6;
    const travel=.77+(radius-.55)*t*(1-.18*t);
    const x=wave.x+Math.cos(angle)*travel,y=wave.y+Math.sin(angle)*travel;
    const ground=world.groundHeight(x,y);
    const height=still?.20:shardHeight(time,.67+i%2*.22,1.9+i%3*.42,16,1.26);
    const size=.25+i%3*.038;
    const fade=unit((.76-time)/.22);
    ctx.globalAlpha=fade;
    if(airborne){
      drawStoneShard(r,x,y,ground+.075+height,size,angle+(still?0:time*(i%2?7:-6)),
        still?.28:time*(i%2?-8:10),wardStone);
      if(!still && t>.38){
        for(let j=0;j<3;j++){
          const spread=(j-1)*.32;
          const [sx,sy]=r.project(x+Math.cos(angle+spread)*t*.25,
            y+Math.sin(angle+spread)*t*.25,ground+.08+Math.sin(t*Math.PI)*(.16+j*.05));
          ctx.globalAlpha=fade*Math.sin(t*Math.PI)*.52;
          ctx.fillStyle=j%2?'#e1ba7d':'#8c8770';
          const px=Math.max(1,r.scale*(.022+j*.007));
          ctx.fillRect(sx,sy,px,px);
        }
      }
    }else{
      ctx.globalAlpha=fade*(.88-0.42*unit(height));
      r.lighting.contact(x,y,ground+.027,size*(.85+height*.31),1.24);
      if(!still && height<.23 && time>.35){
        ctx.globalAlpha=fade;
        r.lighting.groundGlow(x,y,ground+.028,size*1.9,'#b49a7b',.19*(1-height/.23),0,.41);
      }
    }
  }
  ctx.restore();
}

function abilityLine(ctx,points,color,width,alpha){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.globalAlpha=alpha;
  ctx.stroke();
}

export function drawPulse(game,airborne){
  const wave=game.combat.pulseWave;
  if(!wave) return;
  const r=game.sceneRenderer;
  const {ctx,scale}=r;
  const {x,y,angle,age,counter,radius=abilitySpecs.pulse.radius}=wave;
  const {waveDuration}=abilitySpecs.pulse;
  const still=reducedAbilityMotion?.matches;
  const strength=.24+.76*game.profile.effectStrength/100;
  const fade=unit((waveDuration-age)/.43)*strength;
  const reach=radius*easeOut(unit(age/.36));
  const floor=(a,d,lift)=>{
    const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;
    return r.project(u,v,game.world.groundHeight(u,v)+lift);
  };

  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.lineJoin='round';
  ctx.lineCap='round';
  if(!airborne){
    // Leave the etched runes on the impact boundary as the moving front passes.
    const seal=unit((age-.05)/.17)*fade;
    for(let i=0;i<12;i++){
      const a=angle+i*fullTurn/12;
      const arc=Array.from({length:6},(_,j)=>floor(a+.095+j*.057,radius,.045));
      abilityLine(ctx,arc,counter?'#bd9062':'#7ba8ef',1,.53*seal);
      const notch=[floor(a-.048,radius-.08,.05),floor(a,radius+.025,.05),floor(a+.048,radius-.08,.05)];
      abilityLine(ctx,notch,counter?'#ffe5ac':'#c7edff',1.25,seal*.72);
      if(i%3===0){
        const diamond=[floor(a-.075,radius-.32,.06),floor(a,radius-.50,.06),
          floor(a+.075,radius-.32,.06),floor(a,radius-.16,.06)];
        ctx.globalAlpha=seal*.28;
        r.polygon(diamond,counter?'#caa064':'#5d94f6');
        abilityLine(ctx,[...diamond,diamond[0]],counter?'#f0c687':'#b2d8ff',1,seal*.62);
      }
    }

    // Crisp leading edge, with a second fault just behind it.
    const edgeFade=unit(age/.034)*unit((.55-age)/.29)*strength;
    const echo=radius*easeOut(unit((age-.047)/.42));
    for(const [distance,intensity] of [[echo,.32],[reach,1]]){
      if(distance<.08 || edgeFade<=0) continue;
      const ring=Array.from({length:65},(_,i)=>{
        const a=angle+i*fullTurn/64;
        const jagged=(Math.sin(i*fullTurn/8)+.5*Math.sin(i*fullTurn/16))*Math.min(distance*.06,.047);
        return floor(a,distance+jagged,.055);
      });
      abilityLine(ctx,ring,counter?'#b57039':'#375fda',Math.max(3,scale*.15),edgeFade*intensity*.39);
      abilityLine(ctx,ring,counter?'#dca571':'#7bbaff',Math.max(1.7,scale*.065),edgeFade*intensity*.75);
      abilityLine(ctx,ring,counter?'#ffdeaa':'#e1faff',1,edgeFade*intensity*.94);
    }
    if(!still && reach>.45 && edgeFade>0){
      for(let i=0;i<8;i++){
        const a=angle+i*fullTurn/8;
        const side=i%2?1:-1;
        const root=floor(a-side*.07,reach*.57,.05);
        const fork=floor(a+side*.035,reach*.82,.06);
        abilityLine(ctx,[root,floor(a-side*.085,reach*.69,.05),fork,floor(a,reach,.07)],
          counter?'#e2af7b':'#a4d3ff',1.25,edgeFade*.72);
        abilityLine(ctx,[fork,floor(a+side*.12,reach*.92,.09)],counter?'#ba875e':'#82b9ff',.85,edgeFade*.62);
      }
    }
    if(reach>.35){
      for(let spoke=0;spoke<8;spoke++){
        const a=angle+spoke*fullTurn/8;
        const active=unit((age-.05)/.22)*unit((.73-age)/.43);
        const from=floor(a,Math.max(.15,reach-.63),.055);
        const tip=floor(a,reach+.20,.06);
        const left=floor(a-.084,reach-.24,.052),right=floor(a+.084,reach-.24,.052);
        abilityLine(ctx,[from,left,tip,right,from],counter?'#f0aa68':'#74cef3',Math.max(.85,scale*.029),active*.81);
        if(!still) abilityLine(ctx,[left,floor(a,reach-.27,.24+active*.37),right],
          counter?'#ffe3ac':'#c3eeff',.9,active*.67);
      }
    }

    const [cx,cy]=floor(angle,0,.1);
    const light=Math.max(2,scale*(.48+reach*.67));
    const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,light);
    glow.addColorStop(0,counter?'#efb47690':'#83bdff90');
    glow.addColorStop(.55,counter?'#a7663636':'#3b71db36');
    glow.addColorStop(1,counter?'#a7663600':'#3b71db00');
    ctx.globalAlpha=(still?.25:.65)*unit((.35-age)/.32);
    ctx.fillStyle=glow;
    ctx.fillRect(cx-light,cy-light,light*2,light*2);
  } else {
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font=Math.max(8,Math.min(15,scale*.27))+'px monospace';
    for(let i=0;i<(still?12:24);i++){
      const a=angle+i*fullTurn/(still?12:24)+Math.sin(i*12.7)*.07;
      const t=unit((age-.055-i%4*.015)/.64);
      const energy=Math.sin(t*Math.PI)*fade*(counter?.63:1);
      const distance=reach*(.68+i%4*.075);
      const rise=still?.12:.12+easeOut(t)*(.35+i%5*.22);
      const tip=floor(a,distance,rise);
      if(!still && i%2===0){
        const tail=floor(a-.038,Math.max(0,distance-.46),Math.max(.06,rise-.56));
        const bend=floor(a,distance-.13,rise*.55);
        abilityLine(ctx,[tail,bend,tip],counter?'#ce9c61':'#71abff',1.2,energy*.84);
      }
      ctx.globalAlpha=energy*(i%3===0?.95:.64);
      ctx.fillStyle=counter?(i%3===0?'#f8deb4':'#c6a381'):(i%3===0?'#d8f6ff':'#8cb8f7');
      ctx.fillText(pulseGlyphs[i%pulseGlyphs.length],...tip);
    }
    if(!still && !counter){
      for(let plume=0;plume<6;plume++){
        const t=unit((age-plume*.019)/.64);
        const flare=Math.sin(t*Math.PI)*fade;
        if(flare<.025) continue;
        const a=angle+plume*fullTurn/6+t*.37;
        const radial=radius*(.37+t*.54);
        const atTip=floor(a,radial,.14+Math.sin(t*Math.PI)*1.13);
        abilityLine(ctx,[floor(a-.12,radial-.32,.06),floor(a-.06,radial-.11,.46*flare),atTip],
          '#7bdafb',Math.max(.85,scale*.037),flare*.87);
        ctx.globalAlpha=flare;
        ctx.fillStyle='#ddf7ff';
        ctx.fillText(plume%2?'<':'>',...atTip);
      }
    }
  }
  if(counter) drawCounterShards(game,wave,airborne,still);
  ctx.restore();
}

export function drawWard(game,front){
  const {wardTime,wardImpact,wardCharge}=game.combat;
  if(wardTime<=0) return;
  const r=game.sceneRenderer;
  const {ctx,scale}=r;
  const {x,y,elevation}=game.player;
  const age=abilitySpecs.ward.duration-wardTime;
  const still=reducedAbilityMotion?.matches;
  const spin=still?0:easeOut(unit(age/.46))*.35+age*.40;
  const fracture=unit((.42-wardTime)/.42);
  const glow=wardImpact?1-unit(wardImpact.age/.3):0;
  const plates=Array.from({length:6},(_,i)=>{
    const angle=i*fullTurn/6+spin;
    return {i,angle,depth:Math.cos(angle)+Math.sin(angle)};
  }).filter(plate=>(plate.depth>0)===front).sort((a,b)=>a.depth-b.depth);

  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.font=Math.max(7,Math.min(14,scale*.25))+'px monospace';
  for(const {i,angle} of plates){
    const c=Math.cos(angle),s=Math.sin(angle);
    const forming=unit((age-i*.026)/.28);
    const settle=easeOut(forming);
    const fade=unit(wardTime/.15);
    const direction=wardImpact?.direction;
    const hit=glow*(direction===undefined?1:Math.max(0,Math.cos(angle-direction))**2);
    const ignition=Math.sin(forming*Math.PI);
    const stored=wardCharge>0?(still?.61:.57+Math.sin(age*12)*.15):0;
    const shine=Math.max(hit,ignition*.84,fracture*.55,stored);
    const distance=.77+(1-settle)*.64+(still?0:hit*.15+fracture**2*.36);
    const u=x+c*distance,v=y+s*distance;
    const height=settle*(.65+i%2*.31);
    const z=elevation+.14+height+(still?0:Math.sin(age*3+i)*.047-fracture**2*.40);
    const point=(t,h,ridge=0)=>r.project(u-s*t+c*ridge,v+c*t+s*ridge,z+h);
    const lightAlpha=settle*fade*(.35+.65*game.profile.effectStrength/100);
    const size=.27+i%3*.037;
    const shear=(i%2?.13:-.13)*size;
    const crown=point(size*.31+shear,size*1.25,.04);
    const shoulder=point(-size*.88,size*.70);
    const heel=point(-size*.71,-size*.58,.035);
    const keel=point(-size*.15+shear,-size*1.08,.07);
    const edge=point(size*.72,-size*.49);
    const corner=point(size,size*.48);
    const face=point(shear,size*.17,.19);
    const fissure=point(-size*.30,-size*.25,.138);
    const ground=game.world.groundHeight(u,v);

    const seamAlpha=lightAlpha*(.33+.61*shine);
    const arc=Array.from({length:9},(_,j)=>{
      const a=angle-.49+j*.118;
      return r.project(x+Math.cos(a)*(.79+hit*.07),y+Math.sin(a)*(.79+hit*.07),elevation+.1);
    });
    abilityLine(ctx,arc,'#c38d51',Math.max(2,scale*.073),seamAlpha*.38);
    abilityLine(ctx,arc,'#ffe0a3',.9,seamAlpha*.78);

    ctx.globalAlpha=lightAlpha;
    r.lighting.contact(u,v,ground+.024,size*.72,1.03);
    ctx.globalAlpha=lightAlpha*(.25+.39*shine);
    r.lighting.groundGlow(u,v,ground+.026,.36,'#d7a464',.32,0,.38);
    ctx.globalAlpha=lightAlpha;
    r.polygon([shoulder,crown,face,heel],'#4b534c');
    r.polygon([crown,corner,face],'#8a8067');
    r.polygon([corner,edge,keel,face],'#333d36');
    r.polygon([heel,face,keel],'#202a29');
    r.polygon([shoulder,point(-size*.51,size*.66,.08),face],'#687166');
    abilityLine(ctx,[shoulder,point(-size*.44,size*.41,.11),point(-size*.50,-size*.17,.09),heel],
      '#303a34',.85,lightAlpha*.64);
    abilityLine(ctx,[corner,point(size*.63,size*.08,.085),point(size*.42,-size*.16,.10),edge],
      '#9b8c71',.75,lightAlpha*.58);
    abilityLine(ctx,[heel,shoulder,crown,corner],'#baac87',1,lightAlpha*.68);
    abilityLine(ctx,[crown,face,fissure,keel],'#c38a46',Math.max(2,scale*.10),seamAlpha*.56);
    abilityLine(ctx,[crown,face,fissure,keel],shine>.38?'#fff1c8':'#e0b174',1,seamAlpha);
    if(front){
      ctx.globalAlpha=lightAlpha*(.55+shine*.45);
      ctx.fillStyle='#ffe2ab';
      ctx.fillText(wardGlyphs[i],...point(size*.32,size*.14,.12));
    }

    const debris=Math.max(ignition*.65,hit,fracture);
    if(still || debris<.04) continue;
    for(let j=0;j<4;j++){
      const offset=(j-1.5)*.24;
      const fall=fracture**2*(.22+j*.13);
      const drift=fracture*(.18+j*.085)+hit*.14+(1-settle)*.18;
      const [px,py]=point(offset*(.7+debris),.07+(j%2?.25:-.20)-fall,drift);
      const chip=Math.max(1.7,scale*(.055+j%3*.012));
      ctx.globalAlpha=debris*fade*(.52+j%3*.12);
      r.polygon([[px-chip,py],[px+chip*.44,py-chip*.68],[px+chip*.32,py+chip]],j%2?'#e7b97e':'#8e8067');
    }
  }
  if(wardImpact && glow>0){
    const direction=wardImpact.direction??game.aim;
    const depth=Math.cos(direction)+Math.sin(direction);
    if((depth>0)===front){
      const progress=1-glow;
      const distance=still?.92:.92+easeOut(progress)*.58;
      const height=elevation+.7+progress*.18;
      const sparks=Array.from({length:9},(_,j)=>{
        const a=direction+(j-4)*(.16+progress*.07);
        const lift=.12*Math.sin(j*Math.PI/8);
        return r.project(x+Math.cos(a)*distance,y+Math.sin(a)*distance,height+lift);
      });
      ctx.globalCompositeOperation='lighter';
      abilityLine(ctx,sparks,'#ca8239',Math.max(3,scale*.13),glow*.52);
      abilityLine(ctx,sparks,'#ffdea1',1.4,glow*.9);
    }
  }
  ctx.restore();
}

export function drawMistbladeSwing(game){
  const weapon=game.combat.swingSpec;
  if(!weapon.strikes || !game.attack) return;
  const r=game.sceneRenderer;
  const {ctx,scale}=r;
  const {player,aim,attack}=game;
  const [sweep,thrust]=weapon.strikes;
  const side=game.combat.swingSide;
  const still=reducedAbilityMotion?.matches;
  const at=(angle,reach,z)=>r.project(player.x+Math.cos(angle)*reach,player.y+Math.sin(angle)*reach,player.elevation+z);
  const swing=unit((sweep.impact+.10-attack)/.23);
  const jab=unit((thrust.impact+.075-attack)/.22);
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.lineCap='round';
  if(swing>0 && swing<1){
    const fade=Math.sin(swing*Math.PI);
    const edge=Array.from({length:15},(_,i)=>{
      const t=i/14;
      const angle=aim+side*(-sweep.arc+2*sweep.arc*(still?t:t*easeOut(swing)));
      return at(angle,sweep.reach-.13*Math.sin(t*Math.PI),.73+.16*t);
    });
    const trail=edge.map(([x,y],i)=>[x,y+Math.sin(i/14*Math.PI)*scale*.115]);
    ctx.globalAlpha=fade*.41;
    r.polygon([...edge,...trail.reverse()],weapon.color);
    abilityLine(ctx,edge,weapon.color,1.3,fade*.9);
  }
  if(jab>0 && jab<1){
    const fade=Math.sin(jab*Math.PI);
    const reach=thrust.reach*(still?1:.45+.55*easeOut(jab));
    for(let i=-1;i<=1;i++){
      const angle=aim+i*.055;
      const line=[at(angle,.73,.60),at(angle,reach*.79,.73+.09*i),at(aim,reach,.76)];
      abilityLine(ctx,line,i?weapon.color:'#fff4d3',i?1:1.75,fade*(i?.54:.95));
    }
  }
  ctx.restore();
}
