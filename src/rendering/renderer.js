import { attackFamily, attackMove } from "../weapons/weapon-models.js";
import { caveLayouts, caveOpen, caveRocks } from "../world/cave.js";

import { drawDepthFoe, isDepthFoe } from "../enemies/minions/depth-combat.js";
import { villageLife } from "../world/village-life.js";
import { ShopArt } from "../items/shop-art.js";
import { activeBarBuff } from "../world/casino.js";
import { DepthArt } from "../enemies/minions/depth-art.js";
import { SpiderArt } from "../enemies/bosses/spider-art.js";
import basaltSpriteUrl from '../../assets/furt-basalt.png?url';
import { FoeArt } from '../enemies/minions/foe-art.js';
import { drawBandit } from '../enemies/minions/bandit-art.js';
import { VenueArt } from '../world/venue-art.js';
import { SpiderBiomeArt } from '../world/biome-art.js';
import { EncounterArt } from './encounter-art.js';
import { drawMistbladeSwing, drawPulse, drawWard } from "../combat/ability-art.js";
import { drawEyeGate, drawMistBridge, drawPassageVeil } from "../world/passage-art.js";
import { drawRelicEffects, drawRelicSite } from '../enemies/bosses/relic-art.js';
import { drawRiftArt, drawRiftPath, RiftSplitRenderer } from "../world/rift-art.js";
import { TerrainSurface } from "../world/surface.js";
import { WorldScenery } from "../world/world-art.js";
import { drawFoundryFloor, drawHuntBoss, drawHuntTell, drawLesserFoe, isHuntBoss, isLesser, drawDragonIce } from "../enemies/bestiary.js";
import { SceneLighting } from '../world/lighting.js';
import { drawBossArrival } from '../enemies/bosses/boss-arrival.js';
import { WorldReveal, revealRadius } from '../world/world-reveal.js';
import { trophyHallBounds, enemyMoves, mapRadius, areas, glyphs, fordReflection, fordAmbushTiming, courierCaptain, casinoHall } from "../config/data.js";
import { clamp, facing } from "../core/math.js";
const quietScare=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
import { drawStoneShard, shardHeight } from "../world/debris-art.js";
const quietTrail=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

const bossDebris={
  'ford-raider':['#e6bb8f','#8c6850','#4c4540'],
  'eye-keeper':['#fcc5aa','#bb6658','#583b43'],
  'archive-keeper':['#c8ead1','#719d88','#425f66'],
  'frostwing':['#d9fbff','#89bfdb','#466780'],
  'root-watcher':['#e2cb94','#9b8256','#525340'],
  founder:['#ffe0ae','#b17659','#5a4147'],
  'sluice-warden':['#bbf1dc','#689e96','#435961']
};
const quietBossFall=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

function settle(offset,speed,stiffness,dt){
  const decay=Math.exp(-stiffness*dt);
  const drift=(speed+stiffness*offset)*dt;
  return [(offset+drift)*decay,(speed-stiffness*drift)*decay];
}

export class SceneRenderer {
  constructor(game, canvas) {
    this.game = game;
    this.canvas = canvas;
    this.display = canvas.getContext("2d");
    this.scene = document.createElement("canvas");
    this.ctx = this.scene.getContext("2d");
    this.zoom = 1;
    this.targetZoom = 1;
    this.camera = [0, 0];
    this.cameraLift = 0;
    this.worldReveal = new WorldReveal();
    this.lighting = new SceneLighting(this);
    this.riftSplit = new RiftSplitRenderer(this);
    this.surface = new TerrainSurface(game);
    this.landscapes=new WorldScenery(game);
    this.venue=new VenueArt(game);
    this.shopArt=new ShopArt(game);
    this.depthArt=new DepthArt(game);
    this.spiderArt=new SpiderArt(game);
    this.foeArt=new FoeArt(game);
    this.biome=new SpiderBiomeArt(game);
    this.basaltSprite=new Image();
    this.basaltSprite.src=basaltSpriteUrl;
    this.encounters=new EncounterArt(game);
    this.lastDraw = -Infinity;
  }

  async enablePixi() {
    if (this.pixi) return;
    try {
      const { PixiScene } = await import('./pixi-scene.js');
      this.pixi ??= new PixiScene(this.canvas, this.scene, () => {
        this.pixi?.hide();
        this.draw(0);
        // Release Pixi after its own context-loss handler has finished.
        queueMicrotask(() => this.disablePixi());
      });
    } catch {
      this.disablePixi();
    }
  }

  disablePixi() {
    const pixi = this.pixi;
    this.pixi = null;
    pixi?.destroy();
    delete this.canvas.dataset.renderer;
  }

  webScenery(){
    const biome=this.biome,foes=this.foeArt;
    const trees=[[-6.2,-9],[5.8,-8.4],[-7.4,-2.6],[7,-1.2],[-4.4,3.4],[6.8,4.6],[-7.6,9.8],[3.6,10.6],[1.8,-5.6],[-3.6,-6.8]];
    const items=trees.map(([x,y],i)=>({x,y,draw:()=>biome.deadTree({x,y},{size:1.05+(i%3)*.18,seed:i+1})}));
    const pairs=[[0,9],[9,8],[2,3],[4,6],[5,7],[1,3]];
    for(const [a,b] of pairs){
      const [ax,ay]=trees[a],[bx,by]=trees[b];
      items.push({x:(ax+bx)/2,y:(ay+by)/2,draw:()=>biome.web({x:ax,y:ay},{x:bx,y:by},{sag:.7})});
    }
    for(const [x,y,radius] of [[.4,-7.2,1.3],[-4.2,-.6,1.4],[2.2,4.4,1.2],[-5.8,5.4,1.5],[5.6,6.6,1.3],[-1.6,-2.2,1]])
      items.push({x,y:y-.01,draw:()=>biome.groundWeb({x,y},{radius})});
    for(const [x,y,h] of [[-6,-8.6,2.4],[5.6,-8,2.2],[-4.2,3.8,2.6],[6.6,5,2],[3.4,10.2,2.4],[-7.2,9.4,2.2]])
      items.push({x:x+.3,y:y+.3,draw:()=>biome.hangingCocoon({x:x+.3,y:y+.3},{height:h})});
    for(const [x,y] of [[-3,-4.2],[4.2,2.2],[-6.2,6.6],[1.2,8.6]]) items.push({x,y,draw:()=>biome.bonePile({x,y},{seed:x})});
    for(const [x,y,color] of [[-5.2,-5,'#7fe0c8'],[4.6,-4.6,'#c98bff'],[-2.4,2.4,'#7fe0c8'],[5.2,3.6,'#7fe0c8'],[-5,8.4,'#c98bff'],[2.6,7.4,'#7fe0c8'],[.2,-11,'#7fe0c8']])
      items.push({x,y,draw:()=>biome.glowShrooms({x,y},{color})});
    items.push({x:-1,y:10.2,draw:()=>foes.spiderLair({x:-1,y:10.2},{radius:2,eggs:5})});
    return items;
  }

  trophyHallScenery(){
    const {west,east,north,south}=trophyHallBounds;
    const wall=['#655063','#493948','#352738','#231a28'];
    const terrain=this.game.terrain;
    return [
      {x:0,y:north,wide:true,draw:()=>terrain.block(west,north,0,east-west,.22,2.4,wall)},
      {x:west,y:0,wide:true,draw:()=>terrain.block(west,north,0,.24,south-north,1.35,wall)},
      {x:east,y:0,wide:true,draw:()=>terrain.block(east,north,0,.24,south-north,.58,wall)},
      ...[-5.7,0,5.7].map(x=>({x,y:-5.8,draw:()=>terrain.lantern(x,-5.8)}))
    ];
  }

  casinoScenery(){
    const terrain=this.game.terrain,venue=this.venue,time=this.game.time,quiet=quietScare?.matches;
    const wall=['#3a2140','#2a1730','#1c0f22','#0e0712'];
    const gold=['#f3d38a','#c99a4a','#8a6424','#4a3410'];
    const coats=[['#7b3a8f','#5d2a6e','#401b4c','#260f2e'],['#2f5c4a','#22443a','#16302a','#0b1a16'],['#c9a24a','#9c7a30','#6c5220','#3a2a0e'],
      ['#8a2a30','#6a1e24','#4a1418','#2a0a0c'],['#2a3e6a','#1e2e52','#14203a','#0a1020'],['#d8d4cc','#aaa69e','#7a766e','#46423c']];
    const person=(x,y,turn,i,extra={})=>({x,y,draw:()=>{
      const cheer=quiet?0:Math.max(0,Math.sin(time*1.1+i*1.7))>.85?1:0;
      const look={turn,coat:coats[i%coats.length],hat:i%3===0,bowtie:i%4===1,shades:i%5===2,...extra};
      if(cheer) venue.gambler({x,y},{...look,cheer});
      else this.cachedProp('person'+i+'|'+turn.toFixed(2)+'|'+JSON.stringify(extra),{x,y},()=>venue.gambler({x,y},look));
    }});
    const items=[
      {x:0,y:-13.1,wide:true,draw:()=>terrain.block(-13.1,-13.18,0,26.2,.22,2.9,wall)},
      {x:-13.05,y:0,wide:true,draw:()=>terrain.block(-13.12,-13,0,.24,25,1.7,wall)},
      {x:13.05,y:0,wide:true,draw:()=>terrain.block(12.98,-13,0,.24,25,.6,wall)},
      {x:-7,y:12.1,wide:true,draw:()=>terrain.block(-13,12,0,11.8,.25,.5,wall)},
      {x:7,y:12.1,wide:true,draw:()=>terrain.block(1.2,12,0,11.8,.25,.5,wall)},
      {x:0,y:12.2,draw:()=>venue.casinoDoor({x:0,y:12.12},{turn:-Math.PI/2})},
      ...[[-6,'JACKPOT','#ffd84a'],[0,'CASINO','#2fe0ff'],[6,'ROULETTE','#ff4fd8']].map(([x,label,color])=>
        ({x,y:-12.95,draw:()=>venue.neonWall({x,y:-12.95},{turn:Math.PI/2,label,length:4,color})})),
      {x:-12.9,y:-2,draw:()=>venue.neonWall({x:-12.9,y:-2},{label:'SLOTS',length:4.4,color:'#7dff6a'})},
      ...casinoHall.pillars.map(({x,y})=>({x,y,draw:()=>this.cachedProp('pillar',{x,y},()=>{
        const kit=venue.kit({x,y},0,30);
        kit.lathe([0,0,0],[0,0,3.2],[[0,.3],[.06,.24],[.92,.22],[1,.32]],wall,{seg:10});
        kit.lathe([0,0,3],[0,0,3.3],[[0,.26],[1,.36]],gold,{seg:10});
        kit.lathe([0,0,.28],[0,0,.36],[[0,.27],[1,.27]],gold,{seg:10});
        kit.lathe([0,0,1.6],[0,0,1.68],[[0,.24],[1,.24]],gold,{seg:10});
        kit.draw();
      })})),
      {x:0,y:-10.8,draw:()=>venue.bar({x:0,y:-10.8},{turn:Math.PI/2,length:7})},
      ...[-2.4,0,2.4].map((x,i)=>({x,y:-11.6,draw:()=>this.cachedProp('barkeeper',{x,y:-11.6},()=>venue.barkeeper({x,y:-11.6},{turn:Math.PI/2}))})),
      ...[-2.6,-1.3,1.3,2.6].map((x,i)=>person(x,-9.9,-Math.PI/2,i+2)),
      ...[[-10,'b'],[-3.4,'b'],[3.4,'r'],[10,'r']].flatMap(([x,kind],k)=>[
        {x,y:-7.6,draw:()=>this.cachedProp('croupier',{x,y:-7.6},()=>venue.croupier({x,y:-7.6},{turn:Math.PI/2}))},
        ...[-.7,.7].map((o,i)=>person(x+o,-5.4,-Math.PI/2,k*3+i))
      ]),
      {x:-6.5,y:-7.6,draw:()=>this.cachedProp('croupier',{x:-6.5,y:-7.6},()=>venue.croupier({x:-6.5,y:-7.6},{turn:Math.PI/2}))},
      {x:6.5,y:-7.6,draw:()=>this.cachedProp('croupier',{x:6.5,y:-7.6},()=>venue.croupier({x:6.5,y:-7.6},{turn:Math.PI/2}))},
      ...[-7.6,-5.4].map((x,i)=>person(x,-5.4,-Math.PI/2,i+11)),
      ...[5.4,7.6].map((x,i)=>person(x,-5.4,-Math.PI/2,i+14))
    ];
    const slotRow=(x0,y,turn,count,seed)=>{
      for(let i=0;i<count;i++){
        const x=x0+i*1.05;
        items.push({x,y,draw:()=>{
          const spinning=!quiet && (time*.6+i*.41+seed)%3<.2;
          if(spinning) venue.slotMachine({x,y},{turn,spinning});
          else this.cachedProp('slot'+turn.toFixed(2),{x,y},()=>venue.slotMachine({x,y},{turn}));
        }});
        if((i*7+seed*3)%5===0) items.push(person(x,y+(turn>0?.85:-.85),turn+Math.PI,i+seed));
      }
    };
    for(const [x0,seed] of [[-12.2,1],[5.9,2]]){
      slotRow(x0,3.6,-Math.PI/2,6,seed);
      slotRow(x0,4.3,Math.PI/2,6,seed+2);
      slotRow(x0,7.6,-Math.PI/2,6,seed+4);
      slotRow(x0,8.3,Math.PI/2,6,seed+6);
    }
    for(let i=0;i<4;i++){
      const a=(quiet?0:time*.12)+i*Math.PI/2;
      const x=Math.cos(a)*4.4,y=Math.sin(a)*4.4;
      items.push(person(x,y,a+Math.PI/2,i+20));
    }
    for(const [x,y,turn,i] of [[-1.2,7.8,0,30],[-9,0,.4,32],[9.4,-.6,2.6,33],[-3.6,10.2,-1.4,36]])
      items.push(person(x,y,turn,i));
    for(const [x,y] of [[-8,-3],[8,-3],[-8.6,6],[8.6,6]])
      items.push({x,y,draw:()=>{this.cachedProp('chandelier',{x,y},()=>venue.chandelier({x,y},{height:3.2,part:'body'}));venue.chandelier({x,y},{height:3.2,part:'light'});}});
    return items;
  }

  drawCarpet(bounds){
    const [west,north,east,south]=bounds;
    const unit=24;
    if(!this.carpet){
      const canvas=document.createElement('canvas');
      canvas.width=(east-west)*unit;canvas.height=(south-north)*unit;
      const c=canvas.getContext('2d');
      c.fillStyle='#4a1222';c.fillRect(0,0,canvas.width,canvas.height);
      for(let x=west;x<east;x+=.5) for(let y=north;y<south;y+=.5){
        const odd=(Math.round(x*2)+Math.round(y*2))%2;
        const px=(x-west)*unit,py=(y-north)*unit,h=unit*.25;
        c.beginPath();c.moveTo(px+h,py);c.lineTo(px+2*h,py+h);c.lineTo(px+h,py+2*h);c.lineTo(px,py+h);c.closePath();
        c.fillStyle=odd?'#6a1a30':'#3a0d1a';c.fill();
        c.strokeStyle='#c99a4a55';c.lineWidth=1;c.stroke();
      }
      c.strokeStyle='#d9ad5c';c.lineWidth=3;c.strokeRect(1.5,1.5,canvas.width-3,canvas.height-3);
      this.carpet=canvas;
    }
    const z=this.game.world.groundHeight((west+east)/2,(north+south)/2)+.01;
    const [ox,oy]=this.project(0,0,z),[xx,xy]=this.project(1,0,z),[yx,yy]=this.project(0,1,z);
    const matrix=[xx-ox,xy-oy,yx-ox,yy-oy,ox,oy];
    if(this.nativeGround && !this.landscapes.terrainPanels(this.game.area().id).length){
      this.nativeGround.carpet=[this.carpet,matrix,west,north,east-west,south-north];
      this.nativeGround.carpetRevision=this.carpet;
      return;
    }
    this.ctx.save();
    this.ctx.transform(...matrix);
    this.ctx.drawImage(this.carpet,west,north,east-west,south-north);
    this.ctx.restore();
  }

  caveScenery(){
    const {game}=this,area=game.area(),id=area.id,depth=area.depthLevel??0;
    const worms=game.world.caveWorms;
    const model=depth===1?'glowShrooms':depth===2?'bonePile':'stalagmite';
    const decor=[[-5,-4],[1,5],[6,-4],[9,4],[-8,4],[-11.6,3.6],[3.2,-5.4],[12,-1.6],[-6.6,1.8]]
      .filter(([x,y])=>caveOpen(id,x,y)).map(([x,y],i)=>{
        const spot={x,y};
        return {...spot,draw:()=>this.cachedProp(model+i,spot,()=>this.depthArt[model](spot,{seed:i}))};
      });
    return [
      ...caveRocks(id).map(rock=>({...rock,y:rock.y-(rock.pillar?0:rock.row?.6:.35)*(1-rock.front),x:rock.x-(rock.pillar?0:rock.row?.6:.35)*(1-rock.front),
        rock,shadowRadius:rock.rx*1.1,draw:()=>this.depthArt.caveRock(rock,{...rock,depth})})),
      ...(worms.area===id?worms.holes??[]:[]).map(hole=>({...hole,shadowRadius:.05,draw:()=>{
        const crack=worms.cracks.find(c=>c.x===hole.x && c.y===hole.y);
        this.depthArt.burrowHole(hole,{turn:hole.turn,burst:crack?1-crack.age/1.4:0});
      }})),
      ...(caveLayouts[id]?.lights??[]).map(([x,y,kind],i)=>({x,y,shadowRadius:.2,draw:()=>this.depthArt.caveLight({x,y},{kind,seed:i})})),
      ...decor
    ];
  }

  cachedProp(key,spot,paint){
    if(this.captureSurface || this.reveal()>.05){paint();return;}
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const [px,py]=this.project(spot.x,spot.y,z);
    const ratio=this.pixelRatio??1;
    const id=key+'|'+Math.round(this.scale*2)+'|'+ratio;
    this.propCache??=new Map();
    let sprite=this.propCache.get(id);
    if(!sprite){
      if(this.propCache.size>160) this.propCache.clear();
      const size=Math.ceil(this.scale*7);
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(size*ratio);canvas.height=Math.ceil(size*ratio);
      const context=canvas.getContext('2d');
      context.setTransform(ratio,0,0,ratio,(size/2-px)*ratio,(size*.72-py)*ratio);
      const main=this.ctx;
      this.ctx=context;
      try{paint();}finally{this.ctx=main;}
      sprite={canvas,size};
      this.propCache.set(id,sprite);
    }
    this.ctx.drawImage(sprite.canvas,px-sprite.size/2,py-sprite.size*.72,sprite.size,sprite.size);
  }

  drawCasinoProp(site){
    if(site.casino==='slots'){
      if(this.game.world.machineUntil>this.game.time) this.venue.slotMachine(site,{spinning:true});
      else this.cachedProp('slot-site',site,()=>this.venue.slotMachine(site));
    }
    if(site.casino==='blackjack'){
      const cards=this.game.world.nearbySite?.()===site?this.game.world.blackjack?.player.length??4:4;
      this.cachedProp('blackjack-site'+cards,site,()=>this.venue.blackjackTable(site,{turn:-Math.PI/2,cards}));
    }
    if(site.casino==='roulette'){
      this.cachedProp('roulette-base',site,()=>this.venue.rouletteTable(site,{turn:-Math.PI/2,part:'base'}));
      this.venue.rouletteTable(site,{turn:-Math.PI/2,spin:this.game.world.rouletteSpin??0,part:'wheel'});
    }
  }

  reveal() {
    const sceneRenderer = this;
    return clamp((sceneRenderer.zoom-1.05)/1.8,0,1);
  }

  project(x, y, z=0) {
    const sceneRenderer = this;
    const u=x-sceneRenderer.camera[0], v=y-sceneRenderer.camera[1];
    return [sceneRenderer.width/2+(u-v)*sceneRenderer.scale*.866+(sceneRenderer.fordShake??0),
      sceneRenderer.height*.52+(u+v)*sceneRenderer.scale*.46-(z-sceneRenderer.cameraLift)*sceneRenderer.scale];
  }

  polygon(points, color) {
    const sceneRenderer = this;
    sceneRenderer.ctx.fillStyle=color;
    sceneRenderer.ctx.beginPath();
    points.forEach(([x,y],i) => i?sceneRenderer.ctx.lineTo(x,y):sceneRenderer.ctx.moveTo(x,y));
    sceneRenderer.ctx.closePath();
    sceneRenderer.ctx.fill();
    if(this.captureSurface) this.game.typography.occludeInk(points);
  }

  surfaceFace(points,color,seed,material){
    this.polygon(points,color);
    if(this.captureSurface) this.game.typography.stampInk(points,seed,material);
  }

  glyph(x, y, z, seed, color, size) {
    const game = this.game;
    const sceneRenderer = this;
    const [sx,sy]=sceneRenderer.project(x,y,z);
    sceneRenderer.ctx.fillStyle = color;
    sceneRenderer.ctx.font = size+'px monospace';
    sceneRenderer.ctx.fillText(glyphs[(seed+Math.floor(game.time*5+seed*.71))%glyphs.length],sx,sy);
  }

  ring(actor, r, color, danger=false) {
    const game = this.game;
    const sceneRenderer = this;
    const world = game.world;
    const pts=Array.from({length:48},(_,i) => {
      const a=i/48*Math.PI*2;
      const x=actor.x+Math.cos(a)*r,y=actor.y+Math.sin(a)*r;
      return sceneRenderer.project(x,y,world.groundHeight(x,y)+.025);
    });
    sceneRenderer.polygon(pts,color);
    if(danger) this.threatStroke('#ffd6a3',Math.max(1.25,this.scale*.029));
  }

  threatStroke(color,width){
    const {ctx}=this;
    ctx.save();
    ctx.strokeStyle='#251919';
    ctx.lineWidth=width+2.6;
    ctx.stroke();
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    ctx.stroke();
    ctx.restore();
  }

  windingUp(foe){
    return foe.windup>0 || foe.intent ||
      foe.bossId==='eye-keeper' && this.game.combat.eyeEncounter.tell;
  }

  drawEnemyWarnings(){
    const {display:ctx,game}=this;
    ctx.save();
    for(const foe of game.foes){
      if(!game.world.sameCombatSpace(foe) || !this.windingUp(foe) ||
         this.worldReveal.visibility(foe.x,foe.y)<.13) continue;
      const height=foe.boss?2.54:(enemyMoves[foe.kind]?.height??(foe.small?.82:1.61))+.30;
      const [x,y]=this.project(foe.x,foe.y,foe.elevation+height);
      if(x<0 || y<0 || x>this.width || y>this.height) continue;
      ctx.fillStyle='#23171a';
      ctx.beginPath();
      ctx.moveTo(x,y-8);ctx.lineTo(x+8,y);ctx.lineTo(x,y+8);ctx.lineTo(x-8,y);ctx.closePath();
      ctx.fill();
      ctx.strokeStyle='#ffd2a0';
      ctx.lineWidth=1.4;
      ctx.stroke();
      ctx.fillStyle='#ffdda9';
      ctx.fillRect(x-1,y-4,2,4.8);
      ctx.fillRect(x-1,y+2,2,2);
    }
    ctx.restore();
  }

  updateCamera(dt) {
    const {player}=this.game;
    const step=Math.min(Math.max(dt,0),.05);
    if(this.follow && this.follow.camera!==this.camera) this.zoomVelocity=0;
    const zoomSpeed=Math.max(-5,Math.min(5,this.zoomVelocity??0));
    [this.zoom,this.zoomVelocity]=settle(this.zoom-this.targetZoom,zoomSpeed,10,step).map((v,i)=>i?v:v+this.targetZoom);
    const framed=.76+this.reveal()*.24;
    let follow=this.follow;
    if(!follow || follow.camera!==this.camera || Math.hypot(player.x-follow.x,player.y-follow.y)>2.5){
      follow=this.follow={camera:this.camera,x:player.x,y:player.y,lead:[0,0],speed:[0,0]};
    }
    const velocity=step>0?[(player.x-follow.x)/step,(player.y-follow.y)/step]:[0,0];
    follow.x=player.x;
    follow.y=player.y;
    const lean=1-Math.exp(-step*2.6);
    const arrival=quietBossFall?.matches?null:this.game.world.arrivalFocus();
    const arrivalWeight=arrival?.foe?.region==='depthGrubs'?.32:.48;
    for(let axis=0;axis<2;axis++){
      const lead=quietBossFall?.matches?0:Math.max(-1.1,Math.min(1.1,velocity[axis]*.17));
      follow.lead[axis]+=(lead-follow.lead[axis])*lean;
      const finale=this.game.combat.eyeFinale;
      const pull=finale.covers() && !(quietBossFall?.matches && finale.stage==='rise')?finale.bodyFade()*.38:0;
      const key=axis?'y':'x';
      const locked=this.game.lockedTarget;
      const focus=arrival?.foe[key]??locked?.[key]??(pull?finale.anchors.core[key]:0);
      const weight=arrival?Math.sin(arrival.t*Math.PI)*arrivalWeight:locked?(quietBossFall?.matches?.18:.32):pull;
      const target=(player[key]*(1-weight)+focus*weight)*framed+follow.lead[axis]*framed;
      const [offset,speed]=settle(this.camera[axis]-target,follow.speed[axis],8.5,step);
      this.camera[axis]=target+offset;
      follow.speed[axis]=speed;
    }
    const lift=player.elevation*this.reveal();
    this.cameraLift+=(lift-this.cameraLift)*(1-Math.exp(-step*7));
  }

  renderFrame(now, dt) {
    const sceneRenderer = this;
    const typography = this.game.typography;
    if(now-sceneRenderer.lastDraw>=10.5){
      const started=performance.now();
      sceneRenderer.draw(sceneRenderer.lastDraw===-Infinity?dt:Math.min(.08,(now-sceneRenderer.lastDraw)/1000));
      const elapsed=performance.now()-started;
      sceneRenderer.frameCost=(sceneRenderer.frameCost??elapsed)*.9+elapsed*.1;
      if(elapsed>14 && typography.glyphBudget<2.2) typography.glyphBudget=Math.min(2.2,typography.glyphBudget+.06);
      else if(elapsed<7 && typography.glyphBudget>1) typography.glyphBudget=Math.max(1,typography.glyphBudget-.006);
      sceneRenderer.lastDraw=now;
    }
  }

  drawPlayerName() {
    const {profile,player}=this.game;
    if(!profile.playerName) return;
    const [x,y]=this.project(player.x,player.y,player.elevation+1.68);
    const ctx=this.display;
    ctx.save();
    ctx.font='600 13px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    const width=ctx.measureText(profile.playerName).width+14;
    ctx.fillStyle='#0a1119de';
    ctx.fillRect(x-width/2,y-9,width,18);
    ctx.fillStyle='#f0e2c6';
    ctx.fillText(profile.playerName,x,y);
    ctx.restore();
  }

  drawArenaName(){
    const {game,display}=this;
    const {world,player}=game;
    const room=world.arena();
    if(!room || world.memory || world.arenaFight || world.insideArena(player,room)) return;
    const [west,,,south]=room.bounds;
    const [x,y]=room.side==='west'?[west,room.gate]:[room.gate,south];
    if(Math.hypot(player.x-x,player.y-y)>3.5) return;
    const [px,py]=this.project(x,y,world.groundHeight(x,y)+2.17);
    display.save();
    display.font='600 12px system-ui';
    display.textAlign='center';
    const width=display.measureText(room.name).width+14;
    display.fillStyle='#131b20eb';
    display.fillRect(px-width*.5,py-13,width,20);
    display.fillStyle=room.ink;
    display.fillText(room.name,px,py);
    display.restore();
  }

  drawFordBreach(age,quiet){
    const {game,ctx,scale}=this;
    const {x,y}=courierCaptain,{world,terrain}=game,{burst,land}=fordAmbushTiming;
    const ground=world.groundHeight(x,y);
    const mound=clamp(age/burst,0,1)*clamp(1-(age-burst)/.19,0,1);
    if(mound>.02) terrain.outcrop(x,y,ground,.85,.67,.09+.49*mound,6,
      ['#393129','#4c4031','#61513d','#786246','#98815c']);
    if(age<burst) return;
    const t=age-burst;
    const visibility=this.worldReveal.visibility(x,y);
    if(visibility<.025) return;
    ctx.save();
    ctx.globalAlpha=visibility*clamp(1-t/.96,0,1);
    const drift=quiet?.38:t;
    for(let i=0;i<(quiet?3:9);i++){
      const direction=i*2.399;
      const spread=.24+drift*(.72+(i%4)*.31);
      const u=x+Math.cos(direction)*spread,v=y+Math.sin(direction)*spread;
      const height=shardHeight(drift,.11,2+(i%4)*.54,10,.68);
      drawStoneShard(this,u,v,world.groundHeight(u,v)+height+.06,.065+i%3*.045,direction+drift*4,drift*6,
        ['#a48960','#806648','#533d2c']);
    }
    const dust=clamp((age-land)/.48,0,1);
    if(dust>0 && dust<1){
      const [px,py]=this.project(x,y,ground+.22);
      const radius=scale*(quiet?1.18:.93+.73*dust);
      const haze=ctx.createRadialGradient(px,py,0,px,py,radius);
      haze.addColorStop(0,'#b0986a99');
      haze.addColorStop(1,'#b0986a00');
      ctx.globalAlpha=visibility*(1-dust);
      ctx.fillStyle=haze;
      ctx.fillRect(px-radius,py-radius,radius*2,radius*2);
    }
    ctx.restore();
  }

  drawBossDeaths(){
    const {game,ctx,scale}=this;
    for(const death of game.combat.bossDeaths){
      const {actor,age,duration,angle}=death;
      const visibility=this.worldReveal.visibility(actor.x,actor.y);
      if(visibility<.07) continue;
      const colors=bossDebris[actor.bossId];
      const collapse=clamp((age-.10)/.60,0,1);
      const fall=collapse*collapse*(3-2*collapse);
      const shade=clamp((duration-age)/.58,0,1);
      const [x,y]=this.project(actor.x,actor.y,actor.elevation);
      ctx.save();
      ctx.globalAlpha=visibility*shade;
      ctx.translate(x,y);
      if(!quietBossFall?.matches) ctx.rotate((Math.cos(angle)-Math.sin(angle))*.30*fall);
      ctx.scale(1+fall*.19,1-fall*.70);
      ctx.translate(-x,-y);
      if(isHuntBoss(actor)) drawHuntBoss(game,actor);
      else if(actor.kind) game.models.drawCrawler(actor);
      else game.models.golem(actor);
      ctx.restore();
      const spread=actor.kind==='dragon'?2.9:actor.kind==='sluicewarden'?2.35:1.65;
      const time=quietBossFall?.matches?.39:Math.max(0,age-.20);
      if(age>.20){
        ctx.save();
        ctx.globalAlpha=visibility*shade*.85;
        for(let i=0;i<11;i++){
          const direction=i*2.399+angle;
          const reach=time*(.45+i%5*.25)*spread;
          const u=actor.x+Math.cos(direction)*reach,v=actor.y+Math.sin(direction)*reach;
          const z=game.world.groundHeight(u,v)+shardHeight(time,.32+i%4*.19,1.1+i%3*.55,9.3,.96);
          drawStoneShard(this,u,v,z,.065+i%4*.034,direction+time*3+i,time*5,colors);
        }
        ctx.restore();
      }
      if(age<.75){
        ctx.save();
        ctx.globalAlpha=visibility*(.35*(1-age/.75));
        this.ring(actor,.47+age*2.22,colors[1]+'25');
        ctx.strokeStyle=colors[0];
        ctx.lineWidth=Math.max(.75,scale*.022);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawEnemyBars() {
    const ctx=this.display;
    for(const foe of this.game.foes){
      if(foe.boss || foe.hp<=0 || !this.game.world.sameCombatSpace(foe) || foe.role==='ambusher' && !foe.alert) continue;
      const alpha=this.worldReveal.visibility(foe.x,foe.y);
      if(alpha<.2) continue;
      ctx.globalAlpha=alpha;
      const modelHeight=(enemyMoves[foe.kind]?.height??(foe.small?.82:1.61))+this.game.models.foeLift(foe);
      const hop=foe.hop>0?Math.sin(foe.hop/.48*Math.PI)*.82:0;
      const leap=foe.lunge>0?Math.sin(foe.lunge/.31*Math.PI)*.42:0;
      const [x,y]=this.project(foe.x,foe.y,foe.elevation+modelHeight+hop+leap);
      if(x<-30 || x>this.width+30 || y<0 || y>this.height+10) continue;
      const length=Math.max(23,Math.min(52,this.scale*(foe.small?.65:.85)));
      ctx.fillStyle='#101619ed';
      ctx.fillRect(x-length/2-1,y-7,length+2,6);
      ctx.fillStyle=foe.alert?'#d57f69':'#b57663';
      ctx.fillRect(x-length/2,y-6,length*foe.hp/foe.maxHp,4);
      if(foe.posture>0){
        ctx.fillStyle='#d5bc8c';
        ctx.fillRect(x-length/2,y,length*foe.posture/foe.postureMax,2);
      }
    }
    ctx.globalAlpha=1;
  }

  drawWeaponTrail(weapon,opacity=1){
    const {game,ctx,scale}=this;
    const {player,aim,combat}=game;
    const style=attackMove(weapon,combat.comboStep??0)?.trail;
    if(!style || quietTrail?.matches) return;
    const elapsed=weapon.impact-game.attack;
    const thrust=style==='thrust';
    const span=thrust?.15:style==='spin'?.26:.19;
    const phase=clamp((elapsed+.035)/span,0,1);
    if(!game.attack || elapsed<-.035 || phase>=1 || !game.profile.effectStrength) return;
    const heavy=['greatsword','scythe'].includes(attackFamily(weapon));
    const reach=weapon.reach,arc=weapon.arc??.9,side=combat.swingSide;
    const point=(angle,distance,height)=>this.project(player.x+Math.cos(angle)*distance,
      player.y+Math.sin(angle)*distance,player.elevation+height);
    const path=t=>{
      if(style==='backhand') return [aim-(t*2-1)*arc*side,reach*(.9+.1*Math.sin(t*Math.PI)),.62+t*.12];
      if(style==='flat') return [aim+(t*2-1)*arc*1.2*side,reach*(.92+.08*Math.sin(t*Math.PI)),.55];
      if(style==='overhead'){const a=.15+t*1.75;return [aim,reach*Math.max(.2,Math.sin(a)),.6+Math.cos(a)*1.05];}
      if(style==='rise') return [aim+(1-t*2)*arc*.35*side,reach*(.75+.25*Math.sin(t*Math.PI)),.15+t*1.1];
      if(style==='spin') return [aim+side*((t-1)*3.8+.35),reach*.95,.62];
      return [aim+(t*2-1)*arc*side,reach*(.90+.10*Math.sin(t*Math.PI)),.95-t*(heavy?.55:.5)];
    };
    const brightness=Math.sin(phase*Math.PI)**.56*game.profile.effectStrength/100*opacity;
    const color=weapon.oil?.color??weapon.color;
    const edge=weapon.metal?.[2]??color;
    ctx.save();
    ctx.globalAlpha*=brightness;
    ctx.lineCap='round';
    if(thrust){
      const tip=point(aim,reach,.67);
      const tail=Math.max(.24,phase*.69);
      this.polygon([point(aim-.047,reach*tail,.62),tip,point(aim+.047,reach*tail,.62)],color+'60');
      ctx.beginPath();
      ctx.moveTo(...point(aim,reach*tail,.62));
      ctx.lineTo(...tip);
    }else{
      const front=clamp(.17+phase*1.72,0,1);
      const back=Math.max(0,front-(style==='spin'?.7:.54));
      const outer=[],inner=[];
      for(let i=0;i<=14;i++){
        const u=i/14,t=back+(front-back)*u;
        const [angle,radius,height]=path(t);
        outer.push(point(angle,radius,height));
        inner.unshift(point(angle,radius*(1-(heavy?.23:.15)*Math.sin(u*Math.PI)),height-(style==='overhead'||style==='rise'?.12:.045)*Math.sin(u*Math.PI)));
      }
      this.polygon([...outer,...inner],color+'55');
      ctx.beginPath();
      outer.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    }
    ctx.lineWidth=Math.max(.85,scale*(heavy?.035:.024));
    ctx.strokeStyle=edge;
    ctx.stroke();
    ctx.restore();
  }

  draw(dt) {
    const game = this.game;
    const sceneRenderer = this;
    const {clientWidth:width,clientHeight:height}=sceneRenderer.canvas;
    // An embedded or hidden viewport can temporarily have no drawable area.
    if(!width || !height) return;
    const backgroundEye = game.backgroundEye;
    const terrain = game.terrain;
    const models = game.models;
    const combat = game.combat;
    const world = game.world;
    const typography = game.typography;
    const ui = game.ui;
    const fordAmbush=world.fordAmbush;
    const fordAge=fordAmbush?(game.time-fordAmbush.started)*fordAmbushTiming.ready/fordAmbush.duration:Infinity;
    const quietFord=quietScare?.matches;
    const finaleRise=combat.eyeFinale.stage==='rise'?combat.eyeFinale.riseAge():0;
    const gripShake=finaleRise>1.5 && finaleRise<1.96?3*clamp(1-(finaleRise-1.5)/.46,0,1):0;
    this.fordShake=quietFord?0:Math.sin(game.time*72)*(5*clamp(1-fordAge/.65,0,1)+gripShake);
    const ratio=Math.min(devicePixelRatio||1,1.35,1440/width,980/height);
    const pixelWidth=Math.max(1,Math.round(width*ratio)),pixelHeight=Math.max(1,Math.round(height*ratio));
    sceneRenderer.width=width;
    sceneRenderer.height=height;
    if(sceneRenderer.canvas.width!==pixelWidth || sceneRenderer.canvas.height!==pixelHeight){
      sceneRenderer.canvas.width=pixelWidth;
      sceneRenderer.canvas.height=pixelHeight;
      sceneRenderer.scene.width=pixelWidth;
      sceneRenderer.scene.height=pixelHeight;
    }
    sceneRenderer.ctx.setTransform(ratio,0,0,ratio,0,0);
    sceneRenderer.pixelRatio=ratio;
    const barBuff=activeBarBuff(game);
    const tipsy=quietScare?.matches?0:barBuff?.tipsy??0;
    const split=combat.riftWake;
    let usePixi=Boolean(this.pixi && !tipsy && !split && !world.holePassage && !world.holeCapture && !this.pixi.app.renderer.gl.isContextLost());
    const ground=usePixi && this.reveal()<=.12 && !combat.eyeFinale.covers()?{}:null;
    if(ground && game.area().venue) ground.shadows=[];
    this.nativeGround=ground;
    const worldWidth=sceneRenderer.width<sceneRenderer.height?23.5:28.1;
    sceneRenderer.scale=Math.min(sceneRenderer.width/worldWidth,sceneRenderer.height/17.8)*sceneRenderer.zoom*(combat.eyeFinale.covers()?1-.3*combat.eyeFinale.bodyFade():1);
    const trophyhall=game.area().id==='trophyhall';
    this.worldReveal.full=Boolean(game.area().venue || trophyhall);
    this.worldReveal.update(game.player,dt);
    const sceneContext=this.ctx;
    if(ground){
      sceneContext.clearRect(0,0,pixelWidth/ratio,pixelHeight/ratio);
      this.ctx=this.pixi.skyLayer(pixelWidth,pixelHeight,ratio);
    }
    try {
      if(game.area().depth){
        this.depthArt.caveSky(this.ctx,width,height,{depth:game.area().depthLevel??0});
      }else{
        this.landscapes.drawSky();
        if(!trophyhall){
          backgroundEye.drawHorizonLight();
          backgroundEye.updateGaze(dt);
          backgroundEye.drawEye();
        }
      }
    } finally { this.ctx=sceneContext; }
    const minX=Math.max(-mapRadius,Math.floor(game.player.x-revealRadius));
    const maxX=Math.min(mapRadius,Math.ceil(game.player.x+revealRadius));
    const minY=Math.max(-mapRadius,Math.floor(game.player.y-revealRadius));
    const maxY=Math.min(mapRadius,Math.ceil(game.player.y+revealRadius));
    this.surface.draw();
    this.landscapes.drawRelief();
    if(game.area().venue) this.drawCarpet([-13,-13,13,12]);
    for(let x=minX;x<maxX;x++){
      for(let y=minY;y<maxY;y++){
        const alpha=this.worldReveal.visibility(x+.5,y+.5);
        if(alpha<.015) continue;
        this.ctx.globalAlpha=alpha;
        if(!game.area().venue) terrain.surfaceDetails(x,y);
        if(alpha<.985) this.worldReveal.drawFragments(this,x,y,alpha,game.time);
      }
    }
    this.ctx.globalAlpha=1;
    if(!game.area().depth && !trophyhall) backgroundEye.drawGroundMarks();
    this.landscapes.drawAir();
    if(game.area().frontier) terrain.frontier.atmosphere();
    this.landscapes.drawFootsteps(dt);
    drawMistBridge(game);
    this.landscapes.drawMillCauseway();
    if(game.area().id==='cistern') this.landscapes.drawCisternFlow();
    combat.eyeEncounter.drawGround();
    combat.eyeFinale.drawVoid();
    combat.eyeFinale.drawBody();
    const voided=combat.eyeFinale.covers();
    const room=world.arena(),fog=world.arenaFog(),stone=world.restStone();
    const concealed=!world.memory && room && !world.insideArena(game.player,room) && fog>0;
    let shownFoes=voided||concealed?game.foes.filter(foe=>world.sameCombatSpace(foe)):game.foes;
    const queen=world.spiderQueen.actor;
    if(queen?.phase==='brood' && game.time-queen.phaseAt>=.4) shownFoes=shownFoes.filter(foe=>foe!==queen);
    if(fog>0){
      const [west,north,east,south]=room.bounds;
      const {x,y}=game.player;
      if(x>west-revealRadius && x<east+revealRadius && y>north-revealRadius && y<south+revealRadius)
        this.venue.fogVeil(room.bounds,{amount:fog,seed:game.profile.area});
    }
    const ford=game.area().id==='ford' && !world.memory;
    if(ford && world.fordWaterlineRevealed()) terrain.hiddenReflection(fordReflection);
    const sharedLight=game.profile.ending?.choice==='share' && ['ford','kessel'].includes(game.area().id);
    const patrol=this.landscapes.homecomingLights();
    const lamps=voided?[]:terrain.regionalLights().filter(at=>this.worldReveal.visibility(at.x,at.y)>.15);
    for(const torch of lamps){
      terrain.lampPool(torch.x,torch.y,sharedLight?2.36:1.95);
      if(game.area().id==='ford') terrain.lanternReflection(torch.x,torch.y);
    }
    for(const guard of patrol) if(this.worldReveal.visibility(guard.x,guard.y)>.16)
      terrain.lampPool(guard.x,guard.y,1.26);
    if(!voided) terrain.lampPool(game.area().shrine.x,game.area().shrine.y,1.12);
    if(game.area().depth) for(const [x,y,kind] of caveLayouts[game.area().id]?.lights??[])
      if(this.worldReveal.visibility(x,y)>.1) this.lighting.groundGlow(x,y,world.groundHeight(x,y)+.03,kind==='ember'?2.1:1.7,
        {ember:'#e2582c',crystal:'#9a78ff',shroom:'#5ad2ea',root:'#ffbf6e'}[kind],kind==='ember'?.34:.26);
    if(fordAge<1.44) this.drawFordBreach(fordAge,quietFord);
    if(world.spiderQueen.actor) this.spiderArt.drawFields(world.spiderQueen);
    for(const foe of shownFoes){
      if(foe.frostField) drawDragonIce(game,foe.frostField);
      if(foe.kind==='founder') drawFoundryFloor(game,foe);
      const visibility=this.worldReveal.visibility(foe.x,foe.y);
      if(visibility>.12){
        if(this.windingUp(foe))
          this.lighting.groundGlow(foe.x,foe.y,world.groundHeight(foe.x,foe.y)+.032,
            foe.boss?1.52:1.05,'#e7956f',Math.min(visibility,.42));
      }
      const tell=foe.intent??foe.burst;
      if(visibility>.12 || tell?.kind==='frostDive' && this.worldReveal.visibility(tell.x,tell.y)>.12){
        if(foe.kind==='spiderQueen'){
          if(foe.intent) this.spiderArt.drawTell(foe.intent);
        }
        else if(foe.queenBrood){
          if(foe.windup>0) this.ring(foe,1.14,'#dc9c6833');
        }
        else if(isDepthFoe(foe) && foe.intent) this.ring(foe.intent,foe.intent.radius,'#e5a165',true);
        else if(isHuntBoss(foe)) drawHuntTell(game,foe);
        else models.drawFoeTell(foe);
      }
    }
    const swing=combat.swingSpec;
    if(attackMove(swing,combat.comboStep??0)) this.drawWeaponTrail(swing);
    else if(!swing.ranged && game.attack>0 && combat.swingWeapon!=='fists' && !swing.strikes && Math.abs(game.attack-swing.impact)<.095){
      for(let i=0;i<13;i++){
        const thrust=swing.style==='rapier';
        const a=game.aim+(i-6)*(thrust?.023:swing.technique?(swing.arc??.9)/6:.15);
        const reach=swing.reach*(thrust?.30+i*.052:swing.technique?.91:.8);
        sceneRenderer.glyph(game.player.x+reach*Math.cos(a),game.player.y+reach*Math.sin(a),game.player.elevation+.6,i,swing.color,Math.max(9,sceneRenderer.scale*.27));
      }
    }
    if(game.profile.area===0) terrain.hill();
    const shrine=game.area().shrine;
    const echo=game.profile.echo;
    const scenery=voided?(combat.companion.actor?[combat.companion.actor]:[]):[
      ...(game.area().campfire?[{...game.area().campfire,draw:()=>this.landscapes.campfire(game.area().campfire)}]:[]),
      ...(game.area().sites||[]).filter(site=>!world.memory&&!site.companion&&!site.finale&&!site.fieldValve&&!site.reflection&&world.siteVisible(site)).map(site=>({...site,
        draw:()=>site.trophy?this.cachedProp('trophy-'+site.trophy,site,()=>this.shopArt.trophyStand(site,{kind:site.trophy,turn:Math.PI/2})):
          site.hole==='fall'?this.depthArt.holeEntrance(site):
          site.hole?this.cachedProp('root-lift',site,()=>this.depthArt.rootLift(site,{lift:1})):
          site.service && this.shopArt[site.service]?this.cachedProp(site.service,site,()=>this.shopArt[site.service](site)):site.bank?this.cachedProp('bank-counter',site,()=>this.shopArt.bankCounter(site)):site.npc?this.landscapes.npc(site):site.delivery?this.landscapes.deliveryLandmark(site):
          site.casino?this.drawCasinoProp(site):site.sluiceValve?this.landscapes.sluiceValve(site):site.relicSite?drawRelicSite(game,site):terrain.frontier.site(site)})),
      ...(game.area().id==='kessel'?[this.landscapes.workshopProp(),{x:-8.6,y:14.1,draw:()=>{
        this.venue.casinoDoor({x:-8.6,y:14.25},{turn:-Math.PI/2});
        this.venue.casinoSign({x:-6.7,y:12.7},{turn:.9});
      }}]:[]),
      ...(game.area().venue?this.casinoScenery():[]),
      ...villageLife(this),
      ...(trophyhall?this.trophyHallScenery():[]),
      ...(game.area().depth?this.caveScenery():[]),
      ...(game.area().id==='depthGrubs'?[{x:5.2,y:.4,draw:()=>this.cachedProp('grub-nest-wide',{x:5.2,y:.4},()=>this.depthArt.grubNest({x:5.2,y:.4},{turn:-.6,size:1.75}))}]:[]),
      ...(game.area().id==='webwood'?this.webScenery():[]),
      ...world.pondDuck.scenery(),
      ...(ford?[{...fordReflection,draw:()=>this.landscapes.deadLantern(fordReflection)},
        ...[{x:-3.5,y:-3.25},{x:7.7,y:-7.9},{x:8.9,y:5.7}].map(spot=>({...spot,draw:()=>{
          if(!this.basaltSprite.naturalWidth) return;
          const [x,y]=this.project(spot.x,spot.y,world.groundHeight(spot.x,spot.y));
          const size=this.scale*2.15;
          this.ctx.drawImage(this.basaltSprite,x-size*.5,y-size*.77,size,size);
        }}))]:[]),
      ...combat.emptyCans.map(can=>terrain.emptyCan(can)),
      ...(stone&&!world.memory?[{...stone,draw:()=>{
        this.venue.restStone(stone,game.profile.bossRest===stone.boss);
        if(world.restKindled!==null) this.encounters.restKindle(stone,{age:game.time-world.restKindled});
      }}]:[]),
      ...(game.profile.area===0?[5,9,13].map(x=>({x,y:.55,draw:()=>this.encounters.guideTorch({x,y:.55})})):[]),
      ...(echo?.area===game.area().id?[{...echo,draw:()=>{
        if(echo.xp) terrain.drawEcho(echo);
        if(echo.coins) this.shopArt.droppedCoins(echo,{amount:echo.coins});
      }}]:[]),
      ...world.exits().filter(exit=>exit.shortcut||exit.gate||exit.finalGate||exit.fordAmbush).map(exit=>({...exit,
        draw:()=>{
          if(exit.shaft||exit.finalGate) this.landscapes.shaftHatch(exit);
          else if(exit.eyeGate) drawEyeGate(game,exit);
          else if(exit.boss==='spider-queen'){
            if(world.isShortcutLocked(exit)) this.spiderArt.gateWeb(exit);
          }
          else if(!exit.fordAmbush || exit.gate) terrain.sluice(exit,world.isShortcutLocked(exit) && !world.fordGateClosed(exit));
          if(exit.fordAmbush && fordAmbush){
            const height=fordAmbush.opened===null?clamp(fordAge/.28,0,1):clamp(1-(game.time-fordAmbush.opened)/.52,0,1);
            terrain.fordBramble(exit,quietFord?Number(fordAmbush.opened===null):height);
          }
        }})),
      ...(!world.memory?[{...shrine,draw:()=>terrain.shrine(shrine,game.profile.shrines.includes(game.area().id))}]:[]),
      ...lamps.map(({x,y})=>({x,y,draw:()=>terrain.lantern(x,y)})),
      ...this.landscapes.shaftLights(),
      ...this.landscapes.arenaProps(),
      ...world.spiderQueen.debris.map(leg=>({...leg,shadowRadius:.19,
        draw:()=>{
          const age=game.time-leg.started;
          const drop=shardHeight(age,leg.fallHeight,0,14,.34);
          const elevation=world.groundHeight(leg.x,leg.y)+(quietScare?.matches?0:drop);
          this.spiderArt.severedLeg({...leg,elevation},{turn:leg.turn,twitch:Math.max(0,1-age/.5)});
        }})),
      ...this.landscapes.fieldWalls(),
      ...this.landscapes.homecomingProps(patrol),
      ...(combat.companion.actor?[combat.companion.actor]:
        (game.area().sites||[]).filter(site=>!world.memory && site.companion && world.siteVisible(site)).map(site=>({...site,shadowRadius:.29,
          draw:()=>combat.companion.draw({...site,elevation:world.groundHeight(site.x,site.y)})}))),
      ...combat.companion.summons.filter(actor=>actor.hp>0),
      ...terrain.regionalScenery(),
      this.landscapes.landmark(),
      ...this.landscapes.habitat(),
      ...(game.profile.area===0?[{x:-7.9,y:-6.83,draw:()=>terrain.tree(-7.9,-6.83)}]:[]),
      ...(!game.area().frontier && !game.area().underground && !game.area().safe && game.area().id!=='slag' && game.profile.area!==2?
        [{x:-4.56,y:-1.31,draw:()=>terrain.tree(-4.56,-1.31)}]:[]),
      ...world.chests.filter(chest=>world.chestVisible(chest)).map(chest=>({x:chest.x+.52,y:chest.y+.37,draw:()=>terrain.crate(chest)})),
      ...(game.profile.area===1 || game.profile.area===2?[{x:3.82,y:-5.5,draw:()=>terrain.waterfall()}]:[]),
      ...(game.profile.area===2?[-3.4,-1.5,.4].map(x=>({x,y:-5.7,draw:()=>terrain.outcrop(x,-5.7,0,.46,.39,2.1,Math.round((x+4)*7))})):[])
    ];
    const props=concealed?scenery.filter(item=>!world.insideArena(item,room,.25)):scenery;
    const margin=this.scale*6;
    const actors=[...props,game.player,...shownFoes].filter(item=>{
      if(item===game.player || item.wide) return true;
      const [sx,sy]=this.project(item.x,item.y,item.elevation??world.groundHeight(item.x,item.y));
      return sx>-margin && sx<this.width+margin && sy>-margin && sy<this.height+margin*.6;
    });
    for(const item of actors){
      const alpha=this.worldReveal.visibility(item.x,item.y);
      if(alpha<.025) continue;
      this.ctx.globalAlpha=alpha;
      const isPlayer=item===game.player;
      const radius=item.shadowRadius??(item.draw?.69:item.boss?.97:item.small?.39:.57);
      this.lighting.contact(item.x,item.y,world.groundHeight(item.x,item.y)+.018,
        isPlayer?.49:radius,item.draw?1.38:1.04);
    }
    this.ctx.globalAlpha=1;
    drawPulse(game,false);
    drawRiftPath(game);
    typography.prepareScene();
    typography.startSurfaceInk();
    this.captureSurface=typography.surfaceStrength>0;
    let bladeHighlights=[];
    for(const item of actors.sort((a,b)=>a.x+a.y-b.x-b.y)){
      const alpha=item===game.player?1:this.worldReveal.visibility(item.x,item.y);
      if(alpha<.02) continue;
      const hiddenInFog=item.role==='ambusher' && !item.alert;
      this.ctx.globalAlpha=hiddenInFog?alpha*(.22+.44*clamp((item.stalkTime??0)/1.4,0,1)):
        !item.draw && item!==game.player && this.windingUp(item) && alpha>.12?Math.max(alpha,.87):alpha;
      if(item===game.player) typography.markActor(item,1.35,.49);
      else if(item===combat.companion.actor) typography.markActor(item,.77,.53);
      else if(!item.draw && item.kind!=='dragon' && !hiddenInFog){
        const height=enemyMoves[item.kind]?.height??(item.boss?2.16:item.small?.98:1.55);
        typography.markActor(item,height,item.boss?1.22:.73);
      }
      if(item===game.player){
        drawWard(game,false);
        bladeHighlights=models.actor(item);
        drawWard(game,true);
      }
      else if(item.draw) item.draw();
      else if(world.pendingBossArrival(item) && drawBossArrival(game,item,
        world.bossIntro?.foe===item?world.arrivalFocus().t:null)){}
      else if(item.kind==='spiderQueen') this.spiderArt.drawEncounter(item,world.spiderQueen);
      else if(item.emerging){
        const {burst,land}=fordAmbushTiming;
        const lift=quietFord?0:Math.sin(Math.PI*clamp((fordAge-burst)/(land-burst),0,1))*1.28;
        models.drawCrawler({...item,elevation:item.elevation+lift});
      }
      else if(item.eyeFinale){}
      else if(isDepthFoe(item)) drawDepthFoe(this.depthArt,item);
      else if(item.ambush===true){}
      else if(item.kind==='bandit'){
        const turn=item.windup>0||item.lunge>0?item.attackDirection:facing(item,game.player);
        const pose=item.banditMode==='escape'?'run':item.shadowPhase==='reveal'||item.windup>0?'windup':item.lunge>0?'strike':'idle';
        drawBandit(this,item,{turn,pose,step:item.gait??game.time*item.speed*.55,vanish:item.vanish??0,time:game.time,size:1});
      }
      else if(item.ambush==='drop') this.biome.spiderDrop(item,{progress:item.dropAge/.85,foeArt:this.foeArt});
      else if(item.creepy) this.foeArt.creepySpider(item,{turn:facing(item,game.player),size:item.queenBrood?.48:item.big?1.6:1.15,
        pose:item.windup>0?'windup':item.lunge>0?'strike':'idle',scuttle:item.step?game.time*12:0});
      else if(['skeleton','archer','shieldGuard'].includes(item.kind)){
        const turning=item.windup>0 || item.impact>0;
        const turn=turning?item.attackDirection:item.guardDirection??facing(item,game.player);
        const pose=item.windup>0?'windup':item.impact>0?'strike':'idle';
        if(item.kind==='archer') this.foeArt.archer(item,{turn,draw:item.windup>0?1-item.windup/item.windupLength:0});
        else if(item.kind==='shieldGuard')
          this.foeArt.shieldGuard(item,{turn,pose,guard:!item.windup && !item.opening && !item.stagger});
        else this.foeArt.skeletonWarrior(item,{turn,pose,size:item.veteran?1.17:1});
        if(item.elite) this.foeArt.elite(item,{style:item.elite});
      }
      else if(isHuntBoss(item)) drawHuntBoss(game,item);
      else if(isLesser(item)) drawLesserFoe(game,item);
      else if(item.kind==='wisp') models.drawWisp(item);
      else if(item.kind) models.drawCrawler(item);
      else models.golem(item);
    }
    this.ctx.globalAlpha=1;
    for(const spray of world.spiderQueen.sprays)
      this.spiderArt.hitSpray(spray.point,{age:(game.time-spray.started)/.75,count:spray.count});
    drawPulse(game,true);
    drawMistbladeSwing(game);
    drawRiftArt(game);
    combat.eyeEncounter.drawGaze();
    combat.eyeEncounter.drawDebris();
    combat.eyeEncounter.drawDeath();
    if(game.area().id==='webwood' && !voided){
      this.biome.fogBank([-12,-13,12,12],{density:1.1});
      this.biome.gloom([-14,-14,14,14],{strength:.9});
      const scare=game.time-(game.lastScare??-99);
      if(scare<.9) this.biome.scareFlash(this.ctx,this.width,this.height,quietScare?.matches?.6:scare);
    }
    combat.eyeFinale.drawLasers();
    combat.eyeFinale.drawEyes();
    if(game.lockedTarget) this.encounters.lockOn(game.lockedTarget,{height:game.lockedTarget.boss?1.8:1.1});
    for(const burst of combat.bombBursts??[]) this.shopArt.fireBomb(burst,{height:.1,explode:Math.max(.02,burst.age/.45)});
    for(const shot of combat.projectiles){
      if(shot.utility==='throwingknife'){this.shopArt.throwingKnife(shot,{angle:shot.direction});continue;}
      if(shot.utility==='firebomb'){this.shopArt.fireBomb(shot,{height:.67});continue;}
      if(shot.element){this.shopArt.elementArrow(shot,{angle:shot.direction,element:shot.element});continue;}
      const z=world.groundHeight(shot.x,shot.y)+.67;
      const [x,y]=sceneRenderer.project(shot.x,shot.y,z);
      const trail=(shot.arrow || shot.enemyArrow)?.76:.48;
      const [tailX,tailY]=sceneRenderer.project(shot.x-Math.cos(shot.direction)*trail,shot.y-Math.sin(shot.direction)*trail,z);
      sceneRenderer.ctx.strokeStyle=shot.color||'#e99cc3';
      sceneRenderer.ctx.lineWidth=Math.max(1,sceneRenderer.scale*((shot.arrow || shot.enemyArrow)?.03:.045));
      sceneRenderer.ctx.beginPath();sceneRenderer.ctx.moveTo(tailX,tailY);sceneRenderer.ctx.lineTo(x,y);sceneRenderer.ctx.stroke();
      sceneRenderer.ctx.fillStyle='#ffefea';
      sceneRenderer.ctx.beginPath();sceneRenderer.ctx.arc(x,y,Math.max(1.5,sceneRenderer.scale*.057),0,Math.PI*2);sceneRenderer.ctx.fill();
    }
    const strength=.21+.79*game.profile.effectStrength/100;
    for(const p of game.particles){
      p.life??=p.age;
      p.origin??=[p.x,p.y,p.z];
      const t=clamp(1-p.age/p.life,0,1);
      const ease=2-t;
      const [ox,oy,oz]=p.origin;
      const [x,y]=sceneRenderer.project(ox+(p.x-ox)*ease,oy+(p.y-oy)*ease,oz+(p.z-oz)*ease-t*t*.22);
      const fade=Math.min(1,t/.12)*(1-t*t*t);
      const size=Math.max(8,sceneRenderer.scale*.24*(1.08-t*.38));
      sceneRenderer.ctx.globalAlpha=fade*strength;
      sceneRenderer.ctx.font=size+'px monospace';
      sceneRenderer.ctx.fillStyle=p.color;
      sceneRenderer.ctx.save();
      sceneRenderer.ctx.translate(x,y);
      sceneRenderer.ctx.rotate(Math.sin((p.dir??0)*3)*t*.7);
      sceneRenderer.ctx.fillText(p.glyph,0,0);
      sceneRenderer.ctx.restore();
    }
    sceneRenderer.ctx.globalAlpha=1;
    this.captureSurface=false;
    this.drawBossDeaths();
    this.lighting.finish(game.area().id,game.time);
    // Full conversion samples the CPU scene. Its glyphs stay in that scene so all
    // foreground code highlights and relic effects keep their original ordering.
    const glyph=typography.renderGlyphs(usePixi && !ground && typography.grid?.blend===0);
    typography.finishSurfaceInk();
    if (!glyph) drawRelicEffects(game);
    const codeWarning=clamp((this.reveal()-.62)/.33,0,1);
    if(codeWarning){
      if(attackMove(swing,combat.comboStep??0)) this.drawWeaponTrail(swing,codeWarning*.72);
      if(bladeHighlights.length){
        const {ctx,scale}=this;
        ctx.save();
        ctx.globalAlpha=codeWarning*.87;
        ctx.setLineDash([scale*.037,scale*.043]);
        for(const {points,color,size} of bladeHighlights){
          ctx.beginPath();
          points.forEach((point,i)=>{
            const [x,y]=this.project(...point);
            if(i) ctx.lineTo(x,y);
            else ctx.moveTo(x,y);
          });
          ctx.strokeStyle=color;
          ctx.lineWidth=Math.max(.85,scale*size);
          ctx.stroke();
        }
        ctx.restore();
      }
      for(const foe of game.foes){
        const tell=foe.intent?.kind==='frostDive'?foe.intent:foe;
        if(!world.sameCombatSpace(foe) || !this.windingUp(foe) || this.worldReveal.visibility(tell.x,tell.y)<.13) continue;
        this.ctx.globalAlpha=.72*codeWarning;
        if(isDepthFoe(foe) && foe.intent) this.ring(foe.intent,foe.intent.radius,'#e5a165',true);
        else if(isHuntBoss(foe)) drawHuntTell(game,foe);
        else models.drawFoeTell(foe);
      }
      this.ctx.globalAlpha=codeWarning;
      combat.eyeEncounter.drawGround();
      combat.eyeFinale.drawLasers();
      this.ctx.globalAlpha=1;
    }
    if (usePixi) {
      try { usePixi=this.pixi.draw(this.scene,glyph,ratio,ground); }
      catch { this.disablePixi(); usePixi=false; }
    }
    this.nativeGround=null;
    if (!usePixi && ground) {
      this.disablePixi();
      this.draw(0);
      return;
    }
    if (usePixi) {
      this.canvas.dataset.renderer='webgl';
      this.display.clearRect(0,0,pixelWidth,pixelHeight);
      if (glyph) {
        const raster=this.ctx;
        this.ctx=this.display;
        this.ctx.setTransform(ratio,0,0,ratio,0,0);
        try { drawRelicEffects(game); }
        finally { this.ctx=raster; this.display.setTransform(1,0,0,1,0,0); }
      }
    } else {
      delete this.canvas.dataset.renderer;
      this.pixi?.hide();
      if (glyph) {
        this.ctx.drawImage(glyph.canvas,glyph.x,glyph.y,glyph.width,glyph.height);
        drawRelicEffects(game);
      }
    }
    if(!usePixi && !this.riftSplit.draw(split,ratio)){
      const display=sceneRenderer.display;
      if(tipsy>0){
        const {width:cw,height:ch}=sceneRenderer.scene,t=game.time;
        display.save();
        display.translate(cw/2,ch/2);
        display.rotate(Math.sin(t*1.3)*.025*tipsy);
        display.translate(-cw/2,-ch/2);
        display.drawImage(sceneRenderer.scene,0,0);
        display.globalAlpha=.32*tipsy;
        display.drawImage(sceneRenderer.scene,Math.sin(t*2.1)*16*tipsy,Math.cos(t*1.7)*7*tipsy);
        display.restore();
      }else display.drawImage(sceneRenderer.scene,0,0);
      if(barBuff?.tint){
        display.save();
        display.fillStyle='#488c4316';
        display.fillRect(0,0,pixelWidth,pixelHeight);
        display.restore();
      }
    }
    if(this.gpuEffects && game.profile.effectStrength>0 && !quietBossFall?.matches){
      try{this.gpuEffects.draw(this,dt,ratio);}catch{this.gpuEffects.destroy();this.gpuEffects=null;}
    }
    sceneRenderer.display.setTransform(ratio,0,0,ratio,0,0);
    sceneRenderer.display.font='600 12px system-ui';
    sceneRenderer.display.textAlign='center';
    for(const exit of combat.eyeFinale.covers()?[]:world.exits()){
      const [x,y]=sceneRenderer.project(exit.x,exit.y,.25);
      if(x<0||x>sceneRenderer.width||y<0||y>sceneRenderer.height) continue;
      if(this.worldReveal.visibility(exit.x,exit.y)<.2) continue;
      const label=world.isShortcutLocked(exit)?world.gateName(exit):exit.label??areas[exit.index].name;
      const labelWidth=sceneRenderer.display.measureText(label).width+18;
      sceneRenderer.display.fillStyle='#14191de8';
      sceneRenderer.display.fillRect(x-labelWidth/2,y-14,labelWidth,23);
      sceneRenderer.display.fillStyle='#e7c994';
      sceneRenderer.display.fillText(label,x,y+1);
    }
    combat.eyeFinale.drawHandTargets();
    sceneRenderer.drawEnemyBars();
    sceneRenderer.drawEnemyWarnings();
    sceneRenderer.drawArenaName();
    combat.eyeEncounter.drawShelterLabels();
    sceneRenderer.drawPlayerName();
    drawPassageVeil(game);
    if(world.holePassage){
      const {age,duration,image}=world.holePassage;
      const time=duration<1?age/duration*.75:age;
      this.depthArt.holeIntro(this.display,width,height,time,{
        paintScene:(ctx,radius)=>ctx.drawImage(image,-radius,-radius,radius*2,radius*2)
      });
    }
    sceneRenderer.display.setTransform(1,0,0,1,0,0);
    ui.updateMeter(ui.life,ui.lifeText,game.player.hp);
    ui.updateMeter(ui.energy,ui.energyText,game.stamina);
    ui.updateMeter(ui.mana,ui.manaText,game.mana);
    ui.updateCompanionMeter();
    ui.energy.toggleAttribute('data-sprint',combat.sprinting);
    ui.updateEncounterBar();
  }
}
