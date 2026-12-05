import { drawRiftArt, RiftSplitRenderer } from "./rift-art.js";
import { TerrainSurface } from "./surface.js";
import { frontierStyles } from "./frontier.js";
import { SceneLighting } from './lighting.js';
import { WorldReveal, revealRadius } from './world-reveal.js';
import { enemyMoves, weapons, mapRadius, areas, glyphs, armorMachine } from "./data.js";
import { clamp } from "./math.js";

export class SceneRenderer {
  constructor(game, canvas) {
    this.game = game;
    this.canvas = canvas;
    this.display = canvas.getContext("2d", {alpha: false});
    this.scene = document.createElement("canvas");
    this.ctx = this.scene.getContext("2d", {alpha: false, willReadFrequently: true});
    this.zoom = 1;
    this.targetZoom = 1;
    this.camera = [0, 0];
    this.cameraLift = 0;
    this.worldReveal = new WorldReveal();
    this.lighting = new SceneLighting(this);
    this.riftSplit = new RiftSplitRenderer(this);
    this.surface = new TerrainSurface(game);
    this.lastDraw = -Infinity;
  }

  reveal() {
    const sceneRenderer = this;
    return clamp((sceneRenderer.zoom-1.05)/1.8,0,1);
  }

  project(x, y, z=0) {
    const sceneRenderer = this;
    const u=x-sceneRenderer.camera[0], v=y-sceneRenderer.camera[1];
    return [sceneRenderer.width/2+(u-v)*sceneRenderer.scale*.866,sceneRenderer.height*.52+(u+v)*sceneRenderer.scale*.46-(z-sceneRenderer.cameraLift)*sceneRenderer.scale];
  }

  polygon(points, color) {
    const sceneRenderer = this;
    sceneRenderer.ctx.fillStyle=color;
    sceneRenderer.ctx.beginPath();
    points.forEach(([x,y],i) => i?sceneRenderer.ctx.lineTo(x,y):sceneRenderer.ctx.moveTo(x,y));
    sceneRenderer.ctx.closePath();
    sceneRenderer.ctx.fill();
  }

  glyph(x, y, z, seed, color, size) {
    const game = this.game;
    const sceneRenderer = this;
    const [sx,sy]=sceneRenderer.project(x,y,z);
    sceneRenderer.ctx.fillStyle = color;
    sceneRenderer.ctx.font = size+'px monospace';
    sceneRenderer.ctx.fillText(glyphs[(seed+Math.floor(game.time*5+seed*.71))%glyphs.length],sx,sy);
  }

  ring(actor, r, color) {
    const game = this.game;
    const sceneRenderer = this;
    const world = game.world;
    const pts=Array.from({length:48},(_,i) => {
      const a=i/48*Math.PI*2;
      const x=actor.x+Math.cos(a)*r,y=actor.y+Math.sin(a)*r;
      return sceneRenderer.project(x,y,world.groundHeight(x,y)+.025);
    });
    sceneRenderer.polygon(pts,color);
  }

  updateCamera(dt) {
    const game = this.game;
    const sceneRenderer = this;
    const blend=1-Math.exp(-dt*8);
    sceneRenderer.zoom+=(sceneRenderer.targetZoom-sceneRenderer.zoom)*blend;
    const framed=.76+sceneRenderer.reveal()*.24;
    sceneRenderer.camera[0]+=(game.player.x*framed-sceneRenderer.camera[0])*blend;
    sceneRenderer.camera[1]+=(game.player.y*framed-sceneRenderer.camera[1])*blend;
    sceneRenderer.cameraLift+=(game.player.elevation*sceneRenderer.reveal()-sceneRenderer.cameraLift)*blend;
  }

  renderFrame(now, dt) {
    const sceneRenderer = this;
    const typography = this.game.typography;
    if(now-sceneRenderer.lastDraw>=15){
      const started=performance.now();
      sceneRenderer.draw(sceneRenderer.lastDraw===-Infinity?dt:Math.min(.08,(now-sceneRenderer.lastDraw)/1000));
      const elapsed=performance.now()-started;
      if(elapsed>15 && typography.glyphBudget<1.6) typography.glyphBudget=Math.min(1.6,typography.glyphBudget+.04);
      else if(elapsed<8 && typography.glyphBudget>1) typography.glyphBudget=Math.max(1,typography.glyphBudget-.008);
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

  drawEnemyBars() {
    const ctx=this.display;
    for(const foe of this.game.foes){
      if(foe.boss || foe.hp<=0) continue;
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

  draw(dt) {
    const game = this.game;
    const sceneRenderer = this;
    const backgroundEye = game.backgroundEye;
    const terrain = game.terrain;
    const models = game.models;
    const combat = game.combat;
    const world = game.world;
    const typography = game.typography;
    const ui = game.ui;
    const ratio=Math.min(devicePixelRatio||1,1.35,1440/Math.max(1,sceneRenderer.canvas.clientWidth),980/Math.max(1,sceneRenderer.canvas.clientHeight));
    sceneRenderer.width=sceneRenderer.canvas.clientWidth; sceneRenderer.height=sceneRenderer.canvas.clientHeight;
    if(sceneRenderer.canvas.width!==Math.round(sceneRenderer.width*ratio)||sceneRenderer.canvas.height!==Math.round(sceneRenderer.height*ratio)){
      sceneRenderer.canvas.width=Math.round(sceneRenderer.width*ratio);sceneRenderer.canvas.height=Math.round(sceneRenderer.height*ratio);
      sceneRenderer.scene.width=sceneRenderer.canvas.width;
      sceneRenderer.scene.height=sceneRenderer.canvas.height;
    }
    sceneRenderer.ctx.setTransform(ratio,0,0,ratio,0,0);
    const background=sceneRenderer.ctx.createRadialGradient(sceneRenderer.width*.5,sceneRenderer.height*.48,30,sceneRenderer.width*.5,sceneRenderer.height*.5,Math.max(sceneRenderer.width,sceneRenderer.height)*.65);
    const style=frontierStyles[game.area().id];
    background.addColorStop(0,style?.sky??(game.profile.area===2?'#2b2735':'#202f37'));
    background.addColorStop(.56,'#131d27');
    background.addColorStop(1,'#070d17');
    sceneRenderer.ctx.fillStyle=background;sceneRenderer.ctx.fillRect(0,0,sceneRenderer.width,sceneRenderer.height);
    sceneRenderer.scale=Math.min(sceneRenderer.width/27,sceneRenderer.height/17)*sceneRenderer.zoom;
    this.worldReveal.update(game.player,dt);
    backgroundEye.updateGaze(dt);
    backgroundEye.drawEye();
    const minX=Math.max(-mapRadius,Math.floor(game.player.x-revealRadius));
    const maxX=Math.min(mapRadius,Math.ceil(game.player.x+revealRadius));
    const minY=Math.max(-mapRadius,Math.floor(game.player.y-revealRadius));
    const maxY=Math.min(mapRadius,Math.ceil(game.player.y+revealRadius));
    this.surface.draw();
    for(let x=minX;x<maxX;x++){
      for(let y=minY;y<maxY;y++){
        const alpha=this.worldReveal.visibility(x+.5,y+.5);
        if(alpha<.015) continue;
        this.ctx.globalAlpha=alpha;
        terrain.surfaceDetails(x,y);
        if(alpha<.985) this.worldReveal.drawFragments(this,x,y,alpha,game.time);
      }
    }
    this.ctx.globalAlpha=1;
    if(style) terrain.frontier.atmosphere();
    const lamps=terrain.regionalLights().filter(at=>this.worldReveal.visibility(at.x,at.y)>.15);
    for(const torch of lamps) terrain.lampPool(torch.x,torch.y,1.95);
    terrain.lampPool(game.area().shrine.x,game.area().shrine.y,1.12);
    for(const foe of game.foes){
      if(this.worldReveal.visibility(foe.x,foe.y)>.12) models.drawFoeTell(foe);
    }
    const swing=weapons[combat.swingWeapon];
    if(game.attack>0 && combat.swingWeapon!=='fists' && Math.abs(game.attack-swing.impact)<.095){
      for(let i=0;i<13;i++){
        const a=game.aim+(i-6)*.15;
        sceneRenderer.glyph(game.player.x+swing.reach*.8*Math.cos(a),game.player.y+swing.reach*.8*Math.sin(a),game.player.elevation+.6,i,swing.color,Math.max(9,sceneRenderer.scale*.27));
      }
    }
    if(combat.pulseTime>0) sceneRenderer.ring(game.player,.7+(1-combat.pulseTime/.4)*2.1,'#93b7f55b');
    if(combat.wardTime>0) sceneRenderer.ring(game.player,.7,'#c7c78148');
    if(game.profile.area===0) terrain.hill();
    const shrine=game.area().shrine;
    const echo=game.profile.echo;
    const scenery=[
      ...(game.area().sites||[]).map(site=>({...site,draw:()=>terrain.frontier.site(site)})),
      ...combat.emptyCans.map(can=>terrain.emptyCan(can)),
      ...(game.profile.area===0?[{...armorMachine,draw:()=>terrain.armorMachine(armorMachine)}]:[]),
      ...(echo?.area===game.area().id?[{...echo,draw:()=>terrain.drawEcho(echo)}]:[]),
      ...world.exits().filter(exit=>exit.shortcut||exit.gate).map(exit=>({...exit,draw:()=>terrain.sluice(exit,world.isShortcutLocked(exit))})),
      {...shrine,draw:()=>terrain.shrine(shrine,game.profile.checkpoint===game.area().id)},
      ...lamps.map(({x,y})=>({x,y,draw:()=>terrain.lantern(x,y)})),
      ...terrain.regionalScenery(),
      {x:-8.05,y:3.85,draw:()=>terrain.outcrop(-8.05,3.85,0,.81,.65,.76,8)},
      {x:6.95,y:-7.9,draw:()=>terrain.outcrop(6.95,-7.9,0,1.12,.8,1.17,4)},
      {x:8.2,y:5.7,draw:()=>terrain.outcrop(8.2,5.7,0,.65,.53,.69,9)},
      ...(!style && game.profile.area!==2?[{x:-7.9,y:-6.83,draw:()=>terrain.tree(-7.9,-6.83)}]:[]),
      ...(!style && game.profile.area!==2?[{x:-4.56,y:-1.31,draw:()=>terrain.tree(-4.56,-1.31)}]:[]),
      ...world.chests.map(chest=>({x:chest.x+.52,y:chest.y+.37,draw:()=>terrain.crate(chest)})),
      ...(!style && game.profile.area>0?[{x:3.82,y:-5.5,draw:()=>terrain.waterfall()}]:[]),
      ...(game.profile.area===2?[-3.4,-1.5,.4].map(x=>({x,y:-5.7,draw:()=>terrain.outcrop(x,-5.7,0,.46,.39,2.1,Math.round((x+4)*7))})):[]),
      {x:.15,y:-6.25,draw:()=>terrain.outcrop(.15,-6.25,0,.66,.42,1.36,4)},
      {x:-6.42,y:4.6,draw:()=>terrain.outcrop(-6.42,4.6,0,.51,.48,1.09,2)}
    ];
    for(const item of [...scenery,game.player,...game.foes]){
      const alpha=this.worldReveal.visibility(item.x,item.y);
      if(alpha<.025) continue;
      this.ctx.globalAlpha=alpha;
      const isPlayer=item===game.player;
      const radius=item.shadowRadius??(item.draw?.69:item.boss?.97:item.small?.39:.57);
      this.lighting.contact(item.x,item.y,world.groundHeight(item.x,item.y)+.018,
        isPlayer?.49:radius,item.draw?1.38:1.04);
    }
    this.ctx.globalAlpha=1;
    for(const item of [...scenery,game.player,...game.foes].sort((a,b)=>a.x+a.y-b.x-b.y)){
      const alpha=item===game.player?1:this.worldReveal.visibility(item.x,item.y);
      if(alpha<.02) continue;
      this.ctx.globalAlpha=alpha;
      if(item===game.player) models.actor(item);
      else if(item.draw) item.draw();
      else if(item.kind==='wisp') models.drawWisp(item);
      else if(item.kind) models.drawCrawler(item);
      else models.golem(item);
    }
    this.ctx.globalAlpha=1;
    drawRiftArt(game);
    for(const shot of combat.projectiles){
      const z=world.groundHeight(shot.x,shot.y)+.67;
      const [x,y]=sceneRenderer.project(shot.x,shot.y,z);
      const [tailX,tailY]=sceneRenderer.project(shot.x-Math.cos(shot.direction)*.48,shot.y-Math.sin(shot.direction)*.48,z);
      sceneRenderer.ctx.strokeStyle=shot.color||'#e99cc3';
      sceneRenderer.ctx.lineWidth=Math.max(1,sceneRenderer.scale*.045);
      sceneRenderer.ctx.beginPath();sceneRenderer.ctx.moveTo(tailX,tailY);sceneRenderer.ctx.lineTo(x,y);sceneRenderer.ctx.stroke();
      sceneRenderer.ctx.fillStyle='#ffefea';
      sceneRenderer.ctx.beginPath();sceneRenderer.ctx.arc(x,y,Math.max(1.5,sceneRenderer.scale*.057),0,Math.PI*2);sceneRenderer.ctx.fill();
    }
    for(const p of game.particles){
      const [x,y]=sceneRenderer.project(p.x,p.y,p.z);
      sceneRenderer.ctx.globalAlpha=Math.min(1,p.age*4);
      sceneRenderer.ctx.font=Math.max(9,sceneRenderer.scale*.24)+'px monospace';
      sceneRenderer.ctx.fillStyle=p.color;sceneRenderer.ctx.fillText(p.glyph,x,y);
    }
    sceneRenderer.ctx.globalAlpha=1;
    this.lighting.finish(game.area().id,game.time);
    typography.renderGlyphs();
    if(!this.riftSplit.draw(combat.riftWake,ratio)) sceneRenderer.display.drawImage(sceneRenderer.scene,0,0);
    sceneRenderer.display.setTransform(ratio,0,0,ratio,0,0);
    sceneRenderer.display.font='600 12px system-ui';
    sceneRenderer.display.textAlign='center';
    for(const exit of world.exits()){
      const [x,y]=sceneRenderer.project(exit.x,exit.y,.25);
      if(x<0||x>sceneRenderer.width||y<0||y>sceneRenderer.height) continue;
      if(this.worldReveal.visibility(exit.x,exit.y)<.2) continue;
      const label=world.isShortcutLocked(exit)?world.gateName(exit):areas[exit.index].name;
      const labelWidth=sceneRenderer.display.measureText(label).width+18;
      sceneRenderer.display.fillStyle='#14191de8';
      sceneRenderer.display.fillRect(x-labelWidth/2,y-14,labelWidth,23);
      sceneRenderer.display.fillStyle='#e7c994';
      sceneRenderer.display.fillText(label,x,y+1);
    }
    sceneRenderer.drawEnemyBars();
    sceneRenderer.drawPlayerName();
    sceneRenderer.display.setTransform(1,0,0,1,0,0);
    ui.updateMeter(ui.life,ui.lifeText,game.player.hp);
    ui.updateMeter(ui.energy,ui.energyText,game.stamina);
    ui.energy.toggleAttribute('data-sprint',combat.sprinting);
    ui.updateEncounterBar();
  }
}
