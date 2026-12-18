import { clamp } from "../core/math.js";
import { figureKit, figureMotion, figureTurn } from "../characters/characters.js";
import { windAt } from "./terrain.js";
import { mapRadius, shaftLamps, hollowWall, hotPassage, wagonRoute, returnLamps, endings, drainValve, sluiceLanes, smithYard, arenaGateHalf, fordMillSluice } from "../config/data.js";
import { ashenwatchHouses, ashenwatchWalls, cityBuildings, landscapes, reliefHeight, trailCoverage, terrainMarks } from "./landscape.js";
import { scenicHash } from "./surface.js";

const stillWorld=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const habitats={
  meadow:[[-8.9,-6.2,'birch'],[-9.5,-5.7,'birch'],[5.7,-3.6,'birch'],[6.4,-3.9,'birch'],
    [2.4,4.35,'flowers'],[4.4,6.32,'flowers'],[-6.3,3.8,'flowers'],[-3.2,8.35,'birch']],
  ford:[[-1.4,-1.7,'reeds'],[1.9,-2.02,'reeds'],[5.65,-1.55,'reeds'],[.25,4.2,'reeds'],
    [5.1,3.43,'reeds'],[2.62,6.74,'reeds'],[-5.65,7.3,'birch']],
  sanctum:[[-5.0,-3.64,'shale'],[-5.65,-5.31,'shale'],[.35,-3.65,'shale'],
    [5.1,2.1,'shale'],[8.3,5.8,'shale'],[-4.8,8.35,'shale']],
  archive:[[-2.25,-3.15,'reeds'],[-3.1,-.28,'reeds'],[-4.05,2.3,'reeds'],[-3.5,4.65,'reeds'],
    [-1.4,5.7,'reeds'],[1.70,2.65,'reeds'],[4.15,6.41,'reeds'],[8.1,-3.35,'reeds']],
  gorge:[[-9,-5.8,'basalt'],[-7.98,-6.2,'basalt'],[-5.61,-6.44,'basalt'],
    [2.84,-7.2,'basalt'],[7.25,-9.6,'basalt'],[6.2,2.55,'basalt'],[-4.8,8.3,'reeds']],
  aurora:[[-8.3,-4.89,'ice'],[-5.5,-5.93,'ice'],[-3.1,-8.7,'ice'],[-5.9,3.2,'ice'],
    [1.27,5.6,'ice'],[7.4,-6.27,'ice'],[9.7,-9.4,'ice'],[6.6,7.4,'ice']],
  roots:[[-3.86,-7.5,'fungi'],[-6.42,-3.43,'fungi'],[-2.55,-4.95,'fungi'],[-3.6,.47,'fungi'],
    [2.9,1.97,'fungi'],[-2.49,4.67,'fungi'],[3.0,5.58,'fungi'],[6.22,7.95,'fungi'],[8.3,10.05,'fungi']],
  kessel:[[-8.75,2.7,'birch'],[5.9,3.8,'flowers'],[9.0,2.7,'birch'],[-1.95,-3.2,'flowers']],
  slag:[[-9,-3.3,'shale'],[-5.7,-3.9,'basalt'],[-3.62,-5.7,'basalt'],[-.9,4.8,'shale'],
    [4.6,-4.6,'basalt'],[7.4,-5.7,'basalt'],[9.3,3.5,'basalt'],[4.9,8.3,'shale']],
  heart:[[-5.4,7.3,'shale'],[5.2,7,'shale'],[-7.6,-5.3,'basalt'],[6.1,-6.8,'basalt']],
  cistern:[[-6.3,4.4,'fungi'],[-4.8,2.25,'shale'],[5.8,4.45,'shale'],[-6.7,-3.9,'fungi'],
    [6.8,-4.2,'basalt'],[-4.3,-6.6,'shale'],[4.4,-7.3,'fungi']],
  sluiceworks:[[-8.05,3.8,'fungi'],[7.48,4.4,'shale'],[-8.3,-6.8,'shale'],[7.68,-7.7,'fungi']],
  ashenwatch:[[-5.7,8.65,'birch'],[6.1,8.8,'shale'],[-9.2,5.1,'shale'],[9.7,3.8,'birch'],
    [-10.2,-4.5,'shale'],[-4.8,-7.2,'birch'],[10.8,-6.8,'shale'],[2.65,-9.6,'shale']],
  webwood:[[-7.2,-6.4,'fungi'],[6.8,-5.2,'shale'],[-7.8,8.2,'fungi'],[7.4,10.2,'shale']]
};

export class WorldScenery {
  constructor(game){
    this.game=game;
    this.relief=new Map();
    this.ranges=new Map();
    this.plants=new Map();
    this.roomScenery=new Map();
    this.footsteps=[];
    this.footOrigin=null;
    this.footIndex=0;
  }

  drawSky(){
    const {game}=this;
    const r=game.sceneRenderer;
    const {ctx,width,height}=r;
    const area=game.area().id,style=landscapes[area];
    const sky=ctx.createLinearGradient(0,0,0,height);
    sky.addColorStop(0,style.sky[2]);
    sky.addColorStop(.39,style.sky[1]);
    sky.addColorStop(.50,style.sky[0]);
    sky.addColorStop(1,style.sky[2]);
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,width,height);

    const below=game.area().underground;
    let ranges=this.ranges.get(area);
    if(!ranges){
      ranges=Array.from({length:3},(_,layer)=>Array.from({length:68},(_,i)=>{
        return Math.sin(i*.27+layer*2)*.028+Math.sin(i*.093+layer)*.069+
          Math.sin(i*.58+layer)*.019+scenicHash(i,layer+100)*.022;
      }));
      this.ranges.set(area,ranges);
    }
    const horizon=height*(below?.25:.41);
    ctx.save();
    const [lightX,lightY]=[width*(area==='aurora'?.70:.33),height*(below?.23:.41)];
    const spread=Math.max(2,width*.57);
    const bloom=ctx.createRadialGradient(lightX,lightY,0,lightX,lightY,spread);
    bloom.addColorStop(0,style.haze+(below?'39':'68'));
    bloom.addColorStop(.43,style.haze+'23');
    bloom.addColorStop(1,style.haze+'00');
    ctx.fillStyle=bloom;
    ctx.fillRect(0,0,width,height);
    for(let layer=0;layer<ranges.length;layer++){
      const points=ranges[layer],shift=clamp((r.camera[0]-r.camera[1])*.008,-.15,.15);
      const edge=points.map((rise,i)=>[
        width*(i/(points.length-1)*1.5-.25-shift*(.5+layer*.22)),
        horizon+height*(layer*.042+(below?-rise:rise)*(1+layer*.36))]);
      ctx.fillStyle=layer===0?style.sky[0]:layer===1?style.sky[1]:style.sky[2];
      ctx.globalAlpha=below?.36:.52+layer*.10;
      ctx.beginPath();
      edge.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      const end=below?0:height;
      ctx.lineTo(width*1.35,end);
      ctx.lineTo(-width*.35,end);
      ctx.closePath();
      ctx.fill();
      if(layer<2){
        ctx.font=Math.max(8,Math.min(15,width/110))+'px monospace';
        ctx.fillStyle=style.ink;
        for(let i=1;i<edge.length;i++){
          const [x,y]=edge[i];
          if(x<0 || x>width) continue;
          const seed=scenicHash(i,layer+8);
          ctx.globalAlpha=.12+seed*.16;
          ctx.fillText(terrainMarks[area][i%terrainMarks[area].length],x,y+(below?-1:1)*seed*18);
          if(seed>.58) ctx.fillText('.',x+3,y+(below?-1:1)*(9+seed*28));
        }
      }
    }
    if(area==='aurora') this.drawAurora(horizon);
    if(game.profile.ending?.choice==='release' && ['meadow','ford','sanctum','kessel'].includes(area)){
      ctx.globalAlpha=.31;
      ctx.fillStyle='#192242';
      ctx.fillRect(0,0,width,height*.51);
      ctx.fillStyle='#d5daef';
      for(let i=0;i<36;i++){
        const x=width*scenicHash(i,296),y=height*(.039+.29*scenicHash(i,713));
        ctx.globalAlpha=.25+.42*scenicHash(i,35);
        const size=i%7===0?2:1;
        ctx.fillRect(x,y,size,size);
      }
    }
    if(area==='meadow') this.cityBeacon(horizon);
    if(below){
      for(let i=0;i<11;i++){
        const seed=scenicHash(i,626);
        const x=width*(i*.105-.065-(r.camera[0]-r.camera[1])*.006);
        const endX=x+width*(seed-.5)*.11;
        const endY=height*(.13+seed*.25);
        for(let branch=0;branch<2;branch++){
          ctx.globalAlpha=branch?.57:.72;
          ctx.strokeStyle=branch?'#423e2e':'#222623';
          ctx.lineWidth=Math.max(.85,width*(.009+seed*.01)*(branch?.33:1));
          ctx.beginPath();
          ctx.moveTo(x,-3);
          ctx.bezierCurveTo(x-width*.049,height*.13,endX+width*.029,height*.19,endX,endY);
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  drawAurora(horizon){
    const {game}=this,{ctx,width,height}=game.sceneRenderer;
    const time=stillWorld?.matches?0:game.time*.18;
    const weight=.52+game.profile.effectStrength/100*.48;
    ctx.save();
    ctx.globalCompositeOperation='screen';
    for(let i=0;i<3;i++){
      const heightAt=x=>horizon*.54-i*height*.025+
        Math.sin(x/width*4.9+time+i*.74)*height*.039+
        Math.sin(x/width*9.5-time*.64+i)*height*.014;
      const edge=Array.from({length:25},(_,j)=>{
        const x=width*j/24;
        return [x,heightAt(x)];
      });
      const curtain=ctx.createLinearGradient(0,horizon*.06,0,horizon*.77);
      curtain.addColorStop(0,'#1b475800');
      curtain.addColorStop(.38,i===1?'#655dd747':'#477ba64a');
      curtain.addColorStop(.76,i===1?'#8f82daa4':'#60d7b192');
      curtain.addColorStop(1,'#58bdad00');
      ctx.globalAlpha=weight*(.58-i*.11);
      ctx.beginPath();
      edge.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));
      for(const [x,y] of [...edge].reverse()) ctx.lineTo(x,y-height*(.11+i*.011));
      ctx.closePath();
      ctx.fillStyle=curtain;
      ctx.fill();

      ctx.strokeStyle=i===1?'#9cadf0':'#a2ebca';
      ctx.lineWidth=Math.max(.6,width*.0016);
      ctx.globalAlpha=weight*(.35-i*.055);
      ctx.beginPath();
      edge.forEach(([x,y],j)=>j?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.stroke();
    }
    ctx.restore();
  }

  cityBeacon(horizon){
    const r=this.game.sceneRenderer,{ctx,width,height}=r;
    const x=width*(.72-clamp((r.camera[0]-r.camera[1])*.007,-.095,.095));
    const y=horizon-height*.04;
    const s=Math.max(.56,Math.min(1.3,width/1000));
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(s,s);
    ctx.globalAlpha=.72;
    const light=ctx.createRadialGradient(0,-25,2,0,-24,87);
    light.addColorStop(0,'#ffb07097');
    light.addColorStop(.28,'#ee98684c');
    light.addColorStop(1,'#e4865000');
    ctx.fillStyle=light;
    ctx.fillRect(-87,-111,174,174);
    r.polygon([[-35,3],[-32,-11],[-24,-16],[-16,-12],[-12,-22],[-7,-23],[-7,-35],
      [0,-43],[8,-35],[8,-18],[15,-21],[24,-14],[29,-16],[37,2]],'#47403f');
    ctx.fillStyle='#ffcb84';
    for(const [u,v] of [[0,-32],[0,-25],[-9,-12],[14,-12],[28,-8],[-23,-8]])
      ctx.fillRect(u-1.15,v,2.3,4.2);
    ctx.restore();
  }

  terrainPanels(area){
    if(this.relief.has(area)) return this.relief.get(area);
    const panels=[];
    const step=.57;
    const {rock,relief}=landscapes[area];
    for(const [x,y,rx,ry] of relief){
      for(let u=x-rx-.57;u<x+rx+.57;u+=step){
        for(let v=y-ry-.57;v<y+ry+.57;v+=step){
          const pts=[[u,v],[u+step,v],[u+step,v+step],[u,v+step]];
          const z=pts.map(([a,b])=>reliefHeight(area,a,b));
          const peak=Math.max(...z);
          if(peak<.025) continue;
          const gradient=(z[0]+z[3]-z[1]-z[2])*.23+(z[0]+z[1]-z[2]-z[3])*.48;
          const seed=scenicHash(Math.round(u*11),Math.round(v*13));
          const light=clamp(gradient+seed*.07,-.32,.42);
          const color=rock[light>.15?2:light>-.05?1:0];
          const trail=trailCoverage(area,u+step*.5,v+step*.5);
          panels.push({x:u+step*.5,y:v+step*.5,peak,step,
            points:pts.map(([a,b],i)=>[a,b,z[i]+.011]),color,light,seed,trail});
        }
      }
    }
    panels.sort((a,b)=>a.x+a.y-b.x-b.y);
    this.relief.set(area,panels);
    return panels;
  }

  drawRelief(){
    const {game}=this;
    const r=game.sceneRenderer,area=game.area().id;
    const {ctx,scale}=r;
    const atlas=r.surface.atlases.get(area);
    ctx.save();
    for(const tile of this.terrainPanels(area)){
      const visibility=r.worldReveal.visibility(tile.x,tile.y);
      if(visibility<.025) continue;
      const [x,y]=r.project(tile.x,tile.y,tile.peak);
      if(x<-scale || x>r.width+scale || y<-scale || y>r.height+scale) continue;
      const points=tile.points.map(point=>r.project(...point));
      const opacity=visibility*clamp(tile.peak*6.2,.15,1);
      if(atlas){
        const [a,b,c,d]=points,side=tile.step;
        const sx=atlas.width/(2*mapRadius),margin=.047;
        const x0=tile.points[0][0]+mapRadius,y0=tile.points[0][1]+mapRadius;
        ctx.save();
        ctx.globalAlpha=opacity;
        ctx.beginPath();
        const cx=(a[0]+c[0])*.5,cy=(a[1]+c[1])*.5;
        points.forEach(([px,py],i)=>{
          const length=Math.hypot(px-cx,py-cy)||1;
          const u=px+(px-cx)*.41/length,v=py+(py-cy)*.41/length;
          if(i) ctx.lineTo(u,v);
          else ctx.moveTo(u,v);
        });
        ctx.closePath();
        ctx.clip();
        const east=[(b[0]+c[0]-a[0]-d[0])/(2*side),(b[1]+c[1]-a[1]-d[1])/(2*side)];
        const south=[(c[0]+d[0]-a[0]-b[0])/(2*side),(c[1]+d[1]-a[1]-b[1])/(2*side)];
        ctx.transform(...east,...south,a[0],a[1]);
        ctx.drawImage(atlas,(x0-margin)*sx,(y0-margin)*sx,(side+margin*2)*sx,(side+margin*2)*sx,
          -margin,-margin,side+margin*2,side+margin*2);
        ctx.restore();
      }
      ctx.globalAlpha=opacity*(.12+Math.abs(tile.light)*.53);
      r.polygon(points,tile.color);
      if(tile.seed<.71 || tile.trail>.7 || scale<16) continue;
      ctx.globalAlpha=visibility*(tile.seed-.58)*.79;
      ctx.font=Math.max(7,scale*.16)+'px monospace';
      ctx.fillStyle=landscapes[area].ink;
      ctx.fillText(terrainMarks[area][Math.floor(tile.seed*100)%terrainMarks[area].length],x,y+scale*.08);
    }
    ctx.restore();
  }

  landmark(){
    const region=landscapes[this.game.area().id];
    return {...region.landmark,shadowRadius:1.55,
      draw:()=>this[region.landmark.kind](region.landmark.x,region.landmark.y)};
  }

  habitat(){
    const area=this.game.area().id;
    if(!this.plants.has(area)){
      const props=(habitats[area]??[]).map(([x,y,kind],seed)=>({
        x,y,shadowRadius:kind==='birch'?.45:.24,draw:()=>this.plant(x,y,kind,seed)
      }));
      if(area==='kessel') cityBuildings.forEach((house,seed)=>props.push({...house,shadowRadius:1.04,
        draw:()=>this.house(house,seed)}));
      if(area==='ashenwatch'){
        for(const [seed,house] of ashenwatchHouses.entries()){
          props.push({...house,shadowRadius:1.25,
            draw:()=>this.game.sceneRenderer.cachedProp('ashen-house-'+seed,house,()=>this.ruinedHouse(house,seed))});
        }
        for(const [seed,wall] of ashenwatchWalls.entries()){
          props.push({...wall,shadowRadius:Math.max(wall.w,wall.d)*.28,
            draw:()=>this.game.sceneRenderer.cachedProp('ashen-wall-'+seed,wall,()=>this.ruinedWall(wall,seed))});
        }
      }
      this.plants.set(area,props);
    }
    return this.plants.get(area);
  }

  ruinedHouse({x,y,w,d,h},seed){
    const {game}=this,{terrain,world,sceneRenderer:r}=game;
    const z=world.groundHeight(x,y),u=w/2,v=d/2;
    const at=(a,b,c)=>r.project(x+a,y+b,z+c);
    const masonry=['#837767','#564d49','#403b3e'];
    terrain.block(x-u,y-v,z,w,d,.18,masonry);
    terrain.block(x-u,y-v,z+.18,w,d,h-.18,masonry);
    const facade=(a,c)=>at(a,v+.012,c);
    this.facadeOpening(facade,-w*.16,.18,w*.27,h*.67);
    this.facadeOpening(facade,w*.24,.67,w*.17,.49);
    r.polygon([facade(w*.12,.91),facade(w*.34,1.12),facade(w*.34,1.04),facade(w*.12,.83)],'#69574a');
    const roof=['#514747','#514951','#71635d'];
    const breakAt=w*.12;
    const ridge=h+.74;
    r.polygon([at(-u,-v,h),at(-u,0,ridge),at(-u,v,h)],masonry[1]);
    r.polygon([at(u,-v,h),at(u,0,ridge-.20),at(u,v,h)],masonry[2]);
    for(const side of [-1,1]){
      const ridgeEnd=side<0?breakAt+.47:breakAt;
      r.polygon([at(-u-.12,0,ridge),at(ridgeEnd,0,ridge),
        at(breakAt-.42,side*(v+.13),h),at(-u-.12,side*(v+.13),h)],roof[side+1]);
      for(let beam=0;beam<3;beam++){
        const a=breakAt+beam*w*.15;
        r.polygon([at(a,0,ridge-.07),at(a+.07,0,ridge-.07),
          at(a-.12,side*v,h+.04),at(a-.18,side*v,h)],'#81634e');
      }
    }
    const a=seed%2?-u+.4:u-.5;
    terrain.block(x+a-.15,y-v,z+h-.03,.3,.43,.83,masonry);
    terrain.block(x+a-.21,y-v-.07,z+h+.72,.42,.55,.13,roof);
  }

  ruinedWall(wall,seed){
    const {game}=this,{terrain,world}=game;
    const {x,y,w,d,h}=wall;
    const horizontal=w>d;
    const length=horizontal?w:d;
    const depth=horizontal?d:w;
    const z=world.groundHeight(x,y);
    const stones=[
      ['#8d8272','#514c49','#3c393c'],
      ['#7a746d','#494447','#35353c'],
      ['#928b79','#5a524b','#403a3d']
    ];
    const block=(along,across,l,b,level,height,color)=>{
      const u=x-w/2+(horizontal?along:across);
      const v=y-d/2+(horizontal?across:along);
      terrain.block(u,v,z+level,horizontal?l:b,horizontal?b:l,height,color);
    };

    for(let i=0;i<4;i++){
      const along=scenicHash(seed,i+30)*length;
      const side=i%2?-1:1;
      block(along,side<0?-.38:depth+.11,.26,.24,0,.1+scenicHash(seed,i+7)*.18,stones[i%3]);
    }
    block(0,0,length,depth,0,.2,stones[1]);
    const sections=Math.ceil(length/.64);
    const width=length/sections;
    for(let row=0;row<Math.ceil(h/.39);row++){
      for(let section=0;section<sections;section++){
        const step=horizontal?section:sections-1-section;
        const height=h*(.52+.48*scenicHash(seed,step*7));
        const level=.2+row*.36;
        if(level>height) continue;
        const shift=row%2 && step>0 && step<sections-1?.085:0;
        const start=step*width+shift;
        const stone=stones[Math.floor(scenicHash(seed+row,step)*stones.length)];
        block(start,.018,width-.065-shift,depth-.036,level,Math.min(.32,height-level+.08),stone);
      }
    }
  }

  arenaProps(){
    const {game}=this,{world,terrain}=game;
    const room=world.arena();
    if(!room) return [];
    if(this.roomScenery.has(room.boss)) return this.roomScenery.get(room.boss);
    const [west,north,east,south]=room.bounds;
    const rock=landscapes[game.area().id].rock;
    const colors=[rock[2],rock[1],rock[0]];
    const props=[];
    const segment=(fixed,from,to,vertical)=>{
      if(to<=from) return;
      const count=Math.ceil((to-from)/1.31);
      for(let i=0;i<count;i++){
        const step=(to-from)/count;
        const center=from+(i+.5)*step;
        const [x,y]=vertical?[fixed,center]:[center,fixed];
        props.push({x,y,shadowRadius:.25,draw:()=>{
          const w=vertical?.35:step-.035,d=vertical?step-.035:.35;
          const ground=world.groundHeight(x,y);
          const rise=.72+(i%3===0?.19:0);
          terrain.block(x-w*.5,y-d*.5,ground,w,d,rise,colors);
          if(i%3===0) terrain.block(x-w*.53,y-d*.53,ground+rise,w*1.06,d*1.06,.08,[room.ink,rock[2],rock[1]]);
        }});
      }
    };
    const vertical=room.side==='west';
    segment(north,west,east,false);
    segment(east,north,south,true);
    if(vertical){
      segment(south,west,east,false);
      segment(west,north,room.gate-arenaGateHalf,true);
      segment(west,room.gate+arenaGateHalf,south,true);
    }else{
      segment(west,north,south,true);
      segment(south,west,room.gate-arenaGateHalf,false);
      segment(south,room.gate+arenaGateHalf,east,false);
    }
    const [x,y]=vertical?[west,room.gate]:[room.gate,south];
    props.push({x,y,shadowRadius:.61,draw:()=>this.arenaGate(room,x,y,vertical,colors)});
    this.roomScenery.set(room.boss,props);
    return props;
  }

  arenaGate(room,x,y,vertical,colors){
    const {game}=this,{world,terrain,sceneRenderer:r}=game;
    const closed=world.arenaFight===room.boss || world.memory?.id===room.boss;
    const z=world.groundHeight(x,y);
    const at=(u,h)=>r.project(x+(vertical?0:u),y+(vertical?u:0),z+h);
    for(const side of [-1,1]){
      const shift=side*arenaGateHalf;
      const u=x+(vertical?0:shift),v=y+(vertical?shift:0);
      terrain.block(u-.22,v-.22,z,.44,.44,1.58,colors);
      terrain.block(u-.27,v-.27,z+1.57,.54,.54,.12,[room.ink,colors[0],colors[1]]);
    }
    const arch=(angle,rad)=>at(Math.cos(angle)*rad,1.46+Math.sin(angle)*rad*.56);
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI+.012,b=(i+1)/10*Math.PI-.012;
      r.polygon([arch(a,1.03),arch(b,1.03),arch(b,1.33),arch(a,1.33)],colors[i%4===0?1:0]);
    }
    r.polygon([at(-.14,2.025),at(.14,2.025),at(.10,2.21),at(-.10,2.21)],room.ink);
    const gate={x,y,elevation:z};
    if(closed || world.arenaFog()>0) r.venue.fogWall(gate,{
      width:arenaGateHalf*2,height:2.12,angle:vertical?Math.PI/2:0,
      clearing:closed?.24:1-world.arenaFog()
    });
  }

  homecomingLights(){
    const {game}=this,{profile,world,time}=game;
    if(world.memory || profile.ending?.choice!=='release' || game.area().id!=='ford') return [];
    return [0,1].map(index=>{
      const phase=stillWorld?.matches?.27+index*.17:(time*.15+index*.19)%2;
      const progress=(1-Math.abs(phase-1))*(wagonRoute.length-1);
      const segment=Math.min(wagonRoute.length-2,Math.floor(progress));
      const from=wagonRoute[segment],to=wagonRoute[segment+1],mix=progress-segment;
      return {x:from.x+(to.x-from.x)*mix+(index?.46:-.42),y:from.y+(to.y-from.y)*mix,
        facing:Math.atan2(to.y-from.y,to.x-from.x)+(phase<1?0:Math.PI),patrol:true};
    });
  }

  homecomingProps(patrol){
    const {game}=this,{profile,world,terrain,sceneRenderer:r}=game;
    if(world.memory || !profile.ending) return [];
    const home=profile.homecoming;
    if(game.area().id==='kessel'){
      const point={x:-8.48,y:2.73};
      if(profile.ending.choice==='share' && home.completed)
        return [{...point,shadowRadius:.72,draw:()=>this.drawWagon(point)}];
      const watch={x:-8.75,y:-.88};
      return [{...watch,draw:()=>this.npc(watch)}];
    }
    if(game.area().id!=='ford') return [];
    if(profile.ending.choice==='share'){
      if(home.completed) return [];
      const point=world.wagon??wagonRoute[home.wagon];
      return [{...point,shadowRadius:.72,draw:()=>this.drawWagon(point)}];
    }
    const unlit=returnLamps.filter((_,index)=>!home.lamps.includes(index)).map(point=>({...point,draw:()=>{
      const z=world.groundHeight(point.x,point.y);
      terrain.block(point.x-.08,point.y-.08,z,.16,.16,.71,['#7d756b','#51474a','#38323e']);
      r.glyph(point.x,point.y,z+.94,7,'#a29f91',Math.max(8,r.scale*.22));
    }}));
    return [...unlit,...patrol.map(point=>({...point,shadowRadius:.23,draw:()=>this.npc(point)}))];
  }

  drawWagon(point){
    const {game}=this,{terrain,sceneRenderer:r,world}=game,{ctx,scale}=r;
    const {x,y}=point,z=world.groundHeight(x,y);
    const wood=['#b88d66','#785640','#4c3638'];
    terrain.block(x-.52,y-.75,z+.19,1.04,1.50,.24,wood);
    terrain.block(x-.46,y-.62,z+.41,.90,1.15,.42,['#9d876f','#76695b','#50464a']);
    const forward=r.project(x,y-.74,z+.39);
    const hitch=r.project(x,y-1.08,z+.45);
    ctx.strokeStyle='#a28266';
    ctx.lineWidth=Math.max(2,scale*.06);
    ctx.beginPath();ctx.moveTo(...forward);ctx.lineTo(...hitch);ctx.stroke();
    for(const side of [-1,1]){
      for(const depth of [-.49,.47]){
        const [px,py]=r.project(x+side*.54,y+depth,z+.19);
        ctx.fillStyle='#322933';ctx.strokeStyle='#b88d6e';
        ctx.lineWidth=Math.max(1,scale*.034);
        ctx.beginPath();ctx.ellipse(px,py,scale*.13,scale*.20,-.26,0,Math.PI*2);ctx.fill();ctx.stroke();
      }
    }
    r.glyph(x-.12,y+.29,z+.91,5,'#ffdea4',Math.max(8,scale*.21));
  }

  fieldWalls(){
    const region=this.game.area().id;
    const pocket=region==='archive'?hollowWall:region==='slag'?hotPassage:null;
    if(!pocket || this.game.world.memory) return [];
    const {game}=this,{world,terrain,sceneRenderer:r}=game;
    const {x,y,width,depth,dir}=pocket;
    const wall=(u,v,w,d)=>({x:u,y:v,shadowRadius:.19,draw:()=>{
      const z=world.groundHeight(u,v);
      terrain.block(u-w*.5,v-d*.5,z,w,d,.58,['#8a7772','#5f5156','#40383f']);
    }});
    const posts=[];
    for(let i=0;i<5;i++){
      const at=y+depth*(i+.48)/5*dir;
      posts.push(wall(x-width,at,.34,depth*.208),wall(x+width,at,.34,depth*.208));
    }
    posts.push(wall(x,y+dir*depth,width*2+.37,.36));
    const opened=game.profile.discoveries.includes(pocket.discovery);
    if(pocket===hollowWall && !opened){
      posts.push(wall(x,y,width*2,.34),{x,y:y+.1,draw:()=>{
        for(let i=-1;i<=1;i++)
          r.glyph(x+i*.53,y+.22,world.groundHeight(x,y)+.38,i+2,'#d7c6a9',Math.max(9,r.scale*.23));
      }});
    }
    if(pocket===hotPassage){
      posts.push({x,y:y+1.25,draw:()=>this.heatBridge(opened)});
      posts.push({x:x-.61,y:y+3.46,draw:()=>terrain.sluice({x:x-.61,y:y+3.46,dx:0,dy:1},!opened)});
    }
    return posts;
  }

  heatBridge(cooled){
    const {game}=this,{world,sceneRenderer:r,time}=game,{ctx,scale}=r;
    const {x,y,width,heatStart,heatEnd}=hotPassage;
    const at=(u,v)=>r.project(x+u,y+v,world.groundHeight(x+u,y+v)+.047);
    ctx.save();
    const opacity=ctx.globalAlpha;
    const edge=width-.23;
    r.polygon([at(-edge,heatStart),at(edge,heatStart),at(edge,heatEnd),at(-edge,heatEnd)],
      cooled?'#43606a':'#6d2927');
    for(let i=0;i<6;i++){
      const v=heatStart+.06+i*(heatEnd-heatStart)/6;
      r.polygon([at(-edge,v),at(edge,v),at(edge,v+.12),at(-edge,v+.12)],cooled?'#829e9d':'#cc7950');
    }
    r.lighting.groundGlow(x,y+1.4,world.groundHeight(x,y+1.4)+.07,1.8,cooled?'#9bc7cb':'#fa703d',cooled?.25:.63);
    const still=stillWorld?.matches;
    for(let i=0;i<14;i++){
      const t=still?(i+.3)/14:(time*(cooled?.24:.56)+i*.173)%1;
      const u=Math.sin(i*12.7)*edge*.89,v=heatStart+t*(heatEnd-heatStart);
      ctx.globalAlpha=opacity*Math.sin(t*Math.PI)*(cooled?.54:.89);
      r.glyph(x+u,y+v,world.groundHeight(x+u,y+v)+.1+t*.39,i,cooled?'#b4d7d4':'#ffc080',Math.max(8,scale*.24));
    }
    ctx.restore();
  }

  reliquary(x,y){
    const {game}=this,{world,sceneRenderer:r,terrain,time,profile}=game,{ctx,scale}=r;
    const z=world.groundHeight(x,y);
    const {ending}=profile;
    const age=world.endingAge;
    const still=stillWorld?.matches;
    const closing=ending?age===null?1:clamp(age/endings[ending.choice].duration,0,1):0;
    const shared=ending?.choice==='share';
    const color=shared?'#ffa36e':ending?'#b4caf1':'#d99ce3';
    const stone=['#847076','#5b505e','#413945'];
    const at=(u,v,h=0)=>r.project(x+u,y+v,z+h);
    terrain.block(x-1.6,y-1.55,z,3.2,3.1,.18,stone);
    terrain.block(x-1.23,y-1.17,z+.18,2.46,2.34,.27,stone);
    r.polygon([at(-.96,-.68,.46),at(.68,-.96,.46),at(.96,.68,.46),at(-.68,.96,.46)],'#282337');
    for(const side of [-1,1]){
      terrain.block(x+side*1.14-.21,y-.18,z+.39,.43,.43,.76,stone);
      r.polygon([at(side*1.15,-.26,1.14),at(side*1.40,0,1.14),at(side*1.18,.08,1.64),at(side*.95,0,1.20)],stone[0]);
    }
    const embers=(1-closing)**1.45;
    r.lighting.groundGlow(x,y,z+.48,shared?3.46:1.18+2.28*embers,color,shared?.79:.76*embers+.035);
    ctx.save();
    const opacity=ctx.globalAlpha;
    const routes=shared?[-1,1]:[0];
    for(const side of routes){
      for(let i=0;i<32;i++){
        const t=still?(i+.2)/32:(time*.28+i*.097)%1;
        const phase=1-closing;
        const angle=i*2.39+(still?0:time*.69);
        const u=(shared?side*t*(1.0+closing*2.94):0)+Math.cos(angle)*(.15+t*.53*phase);
        const v=(shared?t*2.8*closing:0)+Math.sin(angle)*(.17+t*.44);
        const h=.55+(shared?.28:.67+closing*2.45)*t;
        ctx.globalAlpha=opacity*Math.sin(t*Math.PI)*(shared?.89:embers*.96);
        r.glyph(x+u,y+v,z+h,i,color,Math.max(8,scale*.24));
      }
    }
    ctx.restore();
  }

  shaftLights(){
    const {game}=this;
    if(game.area().id!=='slag') return [];
    return shaftLamps.map(([x,y],i)=>({x,y,shadowRadius:.19,draw:()=>this.shaftLamp(x,y,i)}));
  }

  deliveryLandmark(site){
    const {game}=this,{sceneRenderer:r,world,terrain}=game,{ctx,scale}=r;
    const {x,y}=site,z=world.groundHeight(x,y);
    const p=(u,v,h=0)=>r.project(x+u,y+v,z+h);
    if(site.delivery==='tracks'){
      const step=side=>Array.from({length:10},(_,i)=>{
        const v=-i*.29+.43,u=side*.29+i*i*.008;
        return r.project(x+u,y+v,world.groundHeight(x+u,y+v)+.03);
      });
      ctx.save();
      ctx.strokeStyle='#957656';
      ctx.lineWidth=Math.max(1.4,scale*.048);
      for(const side of [-1,1]){
        const path=step(side);
        ctx.beginPath();ctx.moveTo(...path[0]);
        for(const point of path.slice(1)) ctx.lineTo(...point);
        ctx.stroke();
      }
      ctx.restore();
      terrain.block(x-.42,y-.29,z,.84,.13,.16,['#927153','#674f46','#483a35']);
      return;
    }
    terrain.block(x+.52,y-.25,z,.15,.17,1.12,['#76645b','#564843','#423334']);
    r.lighting.groundGlow(x+.52,y-.18,z+.04,1.85,'#e98364',.57);
    r.polygon([p(-1.32,-1),p(.03,-1),p(.03,-2.16),p(-1.32,-2.16)],'#635147');
    r.polygon([p(-1.32,-1),p(-.67,-1,1.03),p(-.67,-2.16,1.03),p(-1.32,-2.16)],'#646850');
    r.polygon([p(-.67,-1,1.03),p(.03,-1),p(.03,-2.16),p(-.67,-2.16,1.03)],'#4a4b41');
    r.polygon([p(-1.23,-.99),p(-.67,-.99,.92),p(-.07,-.99)],'#2b292a');
    r.polygon([p(-1.28,-.98),p(-.68,-.98,1.01),p(-.90,-.98,.14)],'#9b8768');
    terrain.block(x+.22,y-.93,z,.35,.32,.30,['#a88a64','#76614e','#52433c']);
    const [px,py]=p(.59,-.18,1.08);
    ctx.fillStyle='#ff8e69';
    ctx.fillRect(px-3.5,py-5,7,10);
    if(game.profile.delivery==='trace'){
      terrain.block(x-.53,y-.33,z,.91,.62,.48,['#b99f76','#80684f','#645545']);
      r.polygon([p(-.19,-.33,.49),p(-.06,-.33,.49),p(-.06,.30,.49),p(-.19,.30,.49)],'#534639');
    }
  }

  shaftLamp(x,y,index){
    const {game}=this,{sceneRenderer:r,terrain,world,time}=game,{ctx,scale}=r;
    const height=world.groundHeight(x,y);
    const light=stillWorld?.matches?.57:.42+.40*(.5+.5*Math.sin(time*(3.25+index*.47)+index*4.9));
    const opacity=ctx.globalAlpha;
    r.lighting.groundGlow(x,y,height+.024,1.05,'#ffb174',light*.77);
    terrain.block(x-.115,y-.11,height,.23,.22,.43,['#695854','#493b39','#322a31']);
    const [px,py]=r.project(x,y,height+.49);
    ctx.globalAlpha=opacity*light;
    ctx.fillStyle='#ffcb84';
    const size=Math.max(1.7,scale*.075);
    ctx.fillRect(px-size*.5,py-size*.5,size,size);
    ctx.globalAlpha=opacity;
  }

  shaftHatch(exit){
    const {game}=this,{sceneRenderer:r,world}=game,{ctx,scale}=r;
    const {x,y}=exit;
    const at=(u,v,h=0)=>r.project(x+u,y+v,world.groundHeight(x+u,y+v)+.035+h);
    const quad=(x0,y0,x1,y1,color,h=0)=>r.polygon([at(x0,y0,h),at(x1,y0,h),at(x1,y1,h),at(x0,y1,h)],color);
    const locked=world.isShortcutLocked(exit);
    quad(-.68,-.58,.68,.58,'#74675a');
    quad(-.51,-.45,.51,.45,locked?'#493633':'#13171c',.015);
    ctx.save();
    ctx.strokeStyle=locked?'#ad8b70':'#b2a388';
    ctx.lineWidth=Math.max(1,scale*.041);
    for(let i=-2;i<=2;i++){
      const offset=i*.166;
      ctx.beginPath();
      ctx.moveTo(...(locked?at(offset,-.43,.04):at(-.32,offset,-.018)));
      ctx.lineTo(...(locked?at(offset,.43,.04):at(.32,offset,-.018)));
      ctx.stroke();
    }
    if(!locked) quad(-.52,-.90,.52,-.57,'#5d4940',.13);
    ctx.restore();
  }

  deadLantern(site){
    const {game}=this,{terrain,sceneRenderer:r,world}=game;
    const x=site.x-.60,y=site.y-.14,z=world.groundHeight(x,y);
    const p=(u,v,h)=>r.project(x+u,y+v,z+h);
    terrain.block(x-.27,y-.22,z,.54,.44,.16,['#76756a','#3e5150','#4f5b52']);
    r.polygon([p(-.072,-.07,.15),p(.072,-.07,.15),p(.053,.06,.98),p(-.053,.06,.98)],'#51473b');
    r.polygon([p(-.16,0,.91),p(.15,0,.91),p(.11,0,1.21),p(-.11,0,1.21)],'#797468');
    r.polygon([p(-.10,.004,.96),p(.10,.004,.96),p(.068,.004,1.17),p(-.068,.004,1.17)],'#20252a');
    r.polygon([p(-.15,0,1.20),p(.15,0,1.20),p(0,0,1.36)],'#8b8370');
  }

  campfire(site){
    const {game}=this,{sceneRenderer:r,world}=game;
    const {x,y}=site,z=world.groundHeight(x,y);
    const p=(u,v,h)=>r.project(x+u,y+v,z+h);
    const flicker=stillWorld?.matches?0:Math.sin(game.time*8.6+x)*.06;
    r.lighting.groundGlow(x,y,z+.04,1.9,'#ff9348',.46);
    for(let i=0;i<8;i++){
      const angle=i/8*Math.PI*2;
      const sx=Math.cos(angle)*.48,sy=Math.sin(angle)*.34;
      r.polygon([p(sx-.12,sy,0),p(sx,sy-.09,.04),p(sx+.12,sy,0),p(sx,sy+.09,.04)],i%2?'#736957':'#8c7960');
    }
    r.polygon([p(-.42,-.08,.12),p(-.34,-.16,.19),p(.38,.10,.19),p(.31,.18,.12)],'#4a332a');
    r.polygon([p(-.38,.13,.12),p(-.29,.21,.19),p(.37,-.10,.19),p(.29,-.18,.12)],'#65412f');
    r.polygon([p(0,-.12,.16),p(-.20,.04,.48+flicker),p(-.05,.10,.72+flicker),p(.18,.04,.42),p(.08,-.05,.16)],'#e15e32');
    r.polygon([p(0,-.08,.17),p(-.08,.03,.38+flicker),p(.02,.06,.55+flicker),p(.10,.01,.34),p(.05,-.05,.17)],'#ffd27a');
  }

  cisternWell(x,y){
    const {game}=this,{terrain,sceneRenderer:r,world}=game;
    const z=world.groundHeight(x,y);
    const p=(u,v,h)=>r.project(x+u,y+v,z+h);
    const stone=['#748d88','#425e61','#526e6b'];
    terrain.block(x-1.0,y-.48,z,.28,.96,.85,stone);
    terrain.block(x+.72,y-.48,z,.28,.96,.85,stone);
    terrain.block(x-.72,y-.48,z,1.44,.26,.85,stone);
    terrain.block(x-.72,y+.20,z,1.44,.28,.57,stone);
    r.polygon([p(-.72,-.22,.19),p(.72,-.22,.19),p(.72,.20,.19),p(-.72,.20,.19)],'#142b34');
    for(let i=0;i<6;i++) r.glyph(x-.57+i*.23,y+.36,z+.57,i,'#9cc8be',Math.max(7,r.scale*.18));
  }

  sluiceValve(site){
    const {game}=this,{terrain,sceneRenderer:r,world}=game,{ctx,scale}=r;
    const {x,y}=site,z=world.groundHeight(x,y);
    const p=(u,v,h)=>r.project(x+u,y+v,z+h);
    const palette=['#6c8481','#3d5159','#55666a'];
    const open=[drainValve,fordMillSluice.wheel,fordMillSluice.latch].includes(site.id) && game.profile.discoveries.includes(site.id);
    terrain.block(x-.37,y-.29,z,.74,.58,.21,palette);
    terrain.block(x-.15,y-.13,z+.21,.30,.26,.47,palette);
    const center=p(0,.15,.82);
    const frame=Array.from({length:16},(_,i)=>{
      const a=i/16*Math.PI*2;
      return p(Math.cos(a)*.35,.15,.82+Math.sin(a)*.35);
    });
    r.polygon(frame,open?'#86b4a1':'#a08a69');
    r.polygon(frame.map(([u,v])=>[center[0]+(u-center[0])*.78,center[1]+(v-center[1])*.78]),'#2c4046');
    ctx.save();
    ctx.fillStyle=open?'#d1f6c2':'#f3d9aa';
    ctx.font='700 '+Math.max(14,scale*.33)+'px system-ui';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText(site.sluiceValve,...center);
    ctx.restore();
  }

  drawMillCauseway(){
    const {game}=this,{world,sceneRenderer:r}=game,{ctx,scale}=r;
    if(game.area().id!=='ford' || !world.fordDrained()) return;
    const {west,east,y}=fordMillSluice;
    const segments=Math.ceil((east-west)/.46);
    ctx.save();
    for(let i=0;i<segments;i++){
      const x=west+(east-west)*(i+.5)/segments;
      const offset=(scenicHash(i,15)-.5)*.11;
      const at=(u,v)=>r.project(x+u,y+v+offset,world.groundHeight(x+u,y+v+offset)+.035);
      ctx.globalAlpha=r.worldReveal.visibility(x,y);
      const slab=[at(-.21,-.41),at(.16,-.45),at(.23,-.33),at(.22,.40),at(-.14,.45),at(-.23,.32)];
      r.polygon(slab,['#778581','#8b8b77','#6b7b76'][i%3]);
      ctx.strokeStyle='#c1c4a895';
      ctx.lineWidth=Math.max(.55,scale*.016);
      ctx.beginPath();
      ctx.moveTo(...slab[0]);ctx.lineTo(...slab[1]);ctx.lineTo(...slab[2]);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCisternFlow(){
    const {game}=this,{world,sceneRenderer:r}=game,{ctx,scale}=r;
    const points=[[-5.65,-2.62],[-5.58,-4.36],[-5.18,-5.58],[-4.37,-6.53],[-3.30,-6.77]];
    const at=(x,y)=>r.project(x,y,world.groundHeight(x,y)+.036);
    ctx.save();
    ctx.lineJoin='round';
    ctx.lineCap='round';
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(...at(x,y)):ctx.moveTo(...at(x,y)));
    ctx.strokeStyle='#253d45';
    ctx.lineWidth=Math.max(2,scale*.19);
    ctx.stroke();
    ctx.strokeStyle='#54848a';
    ctx.lineWidth=Math.max(1,scale*.052);
    ctx.stroke();
    const draining=game.profile.discoveries.includes(drainValve);
    const drift=stillWorld?.matches?.45:game.time*(draining?2.45:.95);
    for(let i=1;i<points.length;i++){
      const [x0,y0]=points[i-1],[x1,y1]=points[i];
      const t=(drift+i*.28)%1;
      ctx.globalAlpha=.5*Math.sin(t*Math.PI);
      ctx.strokeStyle='#bbded0';
      ctx.beginPath();
      ctx.moveTo(...at(x0+(x1-x0)*t,y0+(y1-y0)*t));
      ctx.lineTo(...at(x0+(x1-x0)*Math.min(t+.24,1),y0+(y1-y0)*Math.min(t+.24,1)));
      ctx.stroke();
    }
    ctx.restore();
  }

  sluicePipe(_x,y){
    const {game}=this,{terrain,sceneRenderer:r,world}=game,{ctx,scale}=r;
    const stone=['#627d80','#35515c','#476069'];
    const iron=['#7b9b9b','#3e5961','#506e71'];
    terrain.block(-6.3,y-.54,0,12.6,1.08,1.9,stone);
    terrain.block(-6.55,y-.61,0,13.1,.84,.13,iron);
    for(const x of sluiceLanes.x){
      const p=(v,h)=>r.project(x+v,y+.62,world.groundHeight(x+v,y+.62)+h);
      const arch=[[-.82,.12],[-.82,.81],[-.57,1.16],[0,1.34],[.57,1.16],[.82,.81],[.82,.12]];
      r.polygon(arch.map(([v,h])=>p(v,h)),'#111f28');
      ctx.save();
      ctx.lineWidth=Math.max(1.7,scale*.069);
      ctx.strokeStyle='#9bafa3';
      ctx.beginPath();
      arch.forEach(([v,h],i)=>i?ctx.lineTo(...p(v,h)):ctx.moveTo(...p(v,h)));
      ctx.stroke();
      ctx.strokeStyle='#5e7f79';
      ctx.lineWidth=Math.max(1,scale*.046);
      for(const pin of [-.49,-.25,0,.25,.49]){
        ctx.beginPath();ctx.moveTo(...p(pin,.12));ctx.lineTo(...p(pin,1.14-Math.abs(pin)*.38));ctx.stroke();
      }
      ctx.restore();
    }
  }

  workshopDummy(dummy,workshop){
    const {game}=this,{terrain,sceneRenderer:r,world}=game,{ctx,scale}=r;
    const {x,y}=dummy,z=world.groundHeight(x,y);
    const windup=workshop?.mode==='guard' && workshop.clock<1.02?workshop.clock/1.02:0;
    const sway=dummy.flash>0?Math.sin(dummy.flash*42)*.085:0;
    const swing=workshop?.mode==='guard' && workshop.clock>=1.02 && workshop.clock<1.30?
      Math.sin((workshop.clock-1.02)/.28*Math.PI):0;
    const p=(u,v,h)=>r.project(x+u+sway*h,y+v,z+h);
    terrain.block(x-.34,y-.28,z,.68,.56,.14,['#918173','#504843','#65584d']);
    r.polygon([p(-.085,0,.12),p(.085,0,.12),p(.085,0,.98),p(-.085,0,.98)],'#8b674b');
    r.polygon([p(-.39,0,.68),p(-.27,0,1.24),p(.24,0,1.24),p(.40,0,.69),p(.11,0,.52),p(-.16,0,.53)],
      dummy.flash?'#f0d7a4':'#b99261');
    r.polygon([p(-.16,0,1.27),p(-.19,0,1.52),p(.12,0,1.58),p(.20,0,1.32)],'#cfb78b');
    r.polygon([p(-.35,.015,.83),p(-.37,.015,.92),p(.37,.015,.92),p(.37,.015,.83)],'#69574a');
    ctx.save();
    ctx.lineWidth=Math.max(2,scale*.072);
    ctx.strokeStyle='#554c40';
    ctx.beginPath();
    ctx.moveTo(...p(.30,0,.81));ctx.lineTo(...p(.73,swing*.90,.91+windup*.54));ctx.stroke();
    if(windup>.14){
      const tip=p(.71,0,1.05+windup*.62);
      ctx.fillStyle=windup>.74?'#fff1c1':'#ebad70';
      ctx.beginPath();ctx.arc(...tip,Math.max(2,scale*.058),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  workshopProp(){
    const workshop=this.game.combat.workshop;
    const dummy=workshop?.dummy??{x:smithYard.x,y:smithYard.y-1.30,flash:0};
    return {...dummy,shadowRadius:.46,draw:()=>this.workshopDummy(dummy,workshop)};
  }

  facadeOpening(at,u,base,width,height,lit=false){
    const {sceneRenderer:r}=this.game,{ctx,scale}=r;
    const opening=(inset,raise)=>{
      const half=width*.5-inset;
      const bottom=base+raise,shoulder=base+height-width*.47;
      return [at(u-half,bottom),at(u+half,bottom),...Array.from({length:9},(_,i)=>{
        const angle=i*Math.PI/8;
        return at(u+Math.cos(angle)*half,shoulder+Math.sin(angle)*half);
      })];
    };
    r.polygon(opening(-.075,-.02),lit?'#b49a78':'#847564');
    r.polygon(opening(-.025,.007),'#493a34');
    const inside=opening(.025,.027);
    if(lit){
      const [x,y]=at(u,base+height*.68);
      const gold=ctx.createRadialGradient(x,y,0,x,y,Math.max(1,width*scale*.9));
      gold.addColorStop(0,'#ffe1a3');
      gold.addColorStop(.52,'#dca877');
      gold.addColorStop(1,'#75564e');
      r.polygon(inside,gold);
      ctx.strokeStyle='#533d34';
      ctx.lineWidth=Math.max(.65,scale*.034);
      ctx.beginPath();
      ctx.moveTo(...at(u,base+.04));
      ctx.lineTo(...at(u,base+height-.06));
      ctx.moveTo(...at(u-width*.41,base+height*.44));
      ctx.lineTo(...at(u+width*.41,base+height*.44));
      ctx.stroke();
    }else{
      r.polygon(inside,'#262929');
      r.polygon([at(u-width*.30,base+.035),at(u+width*.35,base+.035),at(u+width*.27,base+height*.78),
        at(u-width*.28,base+height*.86)],'#473d35');
      ctx.strokeStyle='#6c5544';
      ctx.lineWidth=Math.max(.65,scale*.018);
      ctx.beginPath();
      for(const slot of [-.18,.06,.24]){
        ctx.moveTo(...at(u+width*slot,base+.05));
        ctx.lineTo(...at(u+width*slot,base+height*.73));
      }
      ctx.stroke();
    }
  }

  house(house,seed){
    const {game}=this,{terrain,sceneRenderer:r,world,time}=game,{ctx,scale}=r;
    const {x,y,w,d,kind}=house;
    const z=world.groundHeight(x,y)-.055;
    const smith=kind==='smith',market=kind==='market';
    const peek=market?1.39:smith?2.16:1.75+seed%3*.14;
    const p=(u,v,h)=>r.project(x+u,y+v,z+h);
    const masonry=smith?['#a18c78','#77685c','#54494a']:['#bcb095','#8e7d66','#65594e'];
    const roof=smith?['#453c44','#77554d','#b48162']:market?['#4a544b','#65715b','#9ca17a']:
      seed%2?['#4c4548','#755d52','#a77f68']:['#454750','#5f666b','#99958f'];
    const full=w*.54,wide=d*.54;
    const ridge=peek+(market?.54:.73);
    const curve=t=>peek+(ridge-peek)*(1-t**1.25)+Math.sin(t*Math.PI)*.105;
    terrain.block(x-w*.5,y-d*.5,z,w,d,.19,masonry);
    terrain.block(x-w*.46,y-d*.43,z+.19,w*.92,d*.88,peek-.13,masonry);
    const front=d*.455;
    const facade=(u,h)=>p(u,front,h);
    const frontPaint=ctx.createLinearGradient(...facade(0,peek),...facade(0,.15));
    frontPaint.addColorStop(0,'#bdae8f');
    frontPaint.addColorStop(.45,masonry[1]);
    frontPaint.addColorStop(1,masonry[2]);
    r.polygon([facade(-w*.455,.20),facade(w*.455,.20),facade(w*.455,peek-.03),facade(-w*.455,peek-.03)],frontPaint);
    const [upperA,upperB]=[facade(-w*.45,peek-.13),facade(w*.45,peek-.13)];
    ctx.strokeStyle='#41362e80';
    ctx.lineWidth=Math.max(.65,scale*.024);
    ctx.beginPath();
    for(let i=0;i<5;i++){
      const level=.36+i*.155;
      ctx.moveTo(...facade(-w*.451,level));ctx.lineTo(...facade(w*.451,level));
      for(let j=0;j<5;j++){
        const u=(j-2.25+(i%2)*.49)*w/6;
        ctx.moveTo(...facade(u,level));ctx.lineTo(...facade(u,level+.155));
      }
    }
    ctx.moveTo(...upperA);ctx.lineTo(...upperB);ctx.stroke();
    this.facadeOpening(facade,.06,.20,w*.285,Math.min(peek-.27,1.14));
    for(const side of [-1,1]) this.facadeOpening(facade,side*w*.32,.64,w*.146,smith?.63:.53,true);
    if(smith) this.facadeOpening(facade,-w*.22,1.42,w*.145,.44,true);
    if(market){
      for(let i=0;i<8;i++){
        const u=w*((i+.10)/8-.52),v=u+w*.12;
        r.polygon([p(u,front,1.28),p(v,front,1.28),p(v,front+.52,1.035),
          p(u,front+.52,1.035),p(u,front+.49,1.12)],i%2?'#b89a6d':'#7d514d');
      }
    }
    const panels=5;
    for(const side of [-1,1]){
      const gradient=ctx.createLinearGradient(...p(0,0,ridge),...p(0,side*wide,peek));
      gradient.addColorStop(0,roof[2]);
      gradient.addColorStop(.45,roof[1]);
      gradient.addColorStop(1,roof[0]);
      const rows=Array.from({length:panels+1},(_,i)=>i/panels);
      const edge=rows.map(t=>p(full,side*wide*t,curve(t)));
      for(let i=panels-1;i>=0;i--){
        const t=rows[i],q=rows[i+1];
        r.polygon([p(-full,side*wide*t,curve(t)),edge[i],edge[i+1],p(-full,side*wide*q,curve(q))],
          side===1?gradient:roof[1]);
      }
      r.polygon([...edge,p(full,side*wide,peek-.12),p(full,0,peek-.12)],roof[0]);
      ctx.strokeStyle=side===1?'#392d32a6':'#b0a09070';
      ctx.lineWidth=Math.max(.65,scale*.023);
      ctx.beginPath();
      for(let i=1;i<rows.length;i++){
        const t=rows[i],prev=rows[i-1];
        ctx.moveTo(...p(-full,side*wide*t,curve(t)+.008));ctx.lineTo(...p(full,side*wide*t,curve(t)+.008));
        const count=scale>30?10:6;
        for(let tile=1;tile<count;tile++){
          const u=-full+2*full*(tile-(i%2)*.33)/count;
          ctx.moveTo(...p(u,side*wide*t,curve(t)+.015));ctx.lineTo(...p(u,side*wide*prev,curve(prev)+.015));
        }
      }
      ctx.stroke();
    }
    terrain.block(x-full,y-.05,z+ridge-.015,full*2,.10,.08,[roof[2],roof[1],roof[0]]);
    if(smith || seed%3===0){
      const u=-w*.25,v=d*.16;
      terrain.block(x+u-.16,y+v-.14,z+peek+.27,.32,.28,.61,masonry);
      terrain.block(x+u-.20,y+v-.18,z+peek+.85,.40,.36,.11,[roof[2],roof[1],roof[0]]);
      if(!stillWorld?.matches){
        const alpha=ctx.globalAlpha;
        for(let i=0;i<6;i++){
          const age=(time*.37+i*.17)%1;
          const breeze=windAt(time,x+u,y+v)*3.2;
          const curl=Math.sin(age*5.2+i*1.9+time*.8)*.09*age;
          const [sx,sy]=p(u+age*(.55+breeze)+curl,v+age*.3-curl*.6,peek+.99+age*1.6-age*age*.25);
          const size=Math.max(3,scale*(.065+.19*(1-(1-age)**2)));
          ctx.globalAlpha=alpha*Math.sin(Math.min(1,age*1.6)*Math.PI*.5)*(1-age)**1.4*.26;
          ctx.fillStyle=smith?'#d8a78d':'#b5b4ab';
          ctx.beginPath();ctx.ellipse(sx,sy,size,size*.62,.4+curl*2,0,Math.PI*2);ctx.fill();
        }
        ctx.globalAlpha=alpha;
      }
    }
  }

  well(x,y){
    const {game}=this,{terrain,sceneRenderer:r}=game,{ctx,scale}=r;
    const z=game.world.groundHeight(x,y);
    const stone=['#b5a389','#81715f','#554d46'];
    const at=(u,v,h)=>r.project(x+u,y+v,z+h);
    const ring=(angle,radius,h)=>at(Math.cos(angle)*radius,Math.sin(angle)*radius,h);
    const count=16;
    const angles=Array.from({length:count},(_,i)=>i/count*Math.PI*2);
    r.polygon(angles.map(a=>ring(a,.84,.12)),'#6f6859');
    r.polygon(angles.map(a=>ring(a,.59,.22)),'#263f45');
    for(let i=0;i<count;i++){
      const a=angles[i]+.014,b=angles[(i+1)%count]-.014+(!angles[(i+1)%count]?Math.PI*2:0);
      if(Math.cos(a)+Math.sin(a)>-.17){
        r.polygon([ring(a,.67,.16),ring(b,.67,.16),ring(b,.67,.61),ring(a,.67,.61)],
          i%3?stone[1]:stone[2]);
      }
      r.polygon([ring(a,.49,.61),ring(a,.72,.61),ring(b,.72,.61),ring(b,.49,.61)],
        i%3?stone[0]:'#9b917a');
    }
    for(const side of [-1,1]){
      terrain.block(x+side*.54-.075,y-.072,z+.13,.15,.15,1.62,['#ac936c','#786350','#4e453c']);
      terrain.block(x+side*.54-.098,y-.095,z+1.66,.196,.19,.12,['#cbb193','#9b7c61','#604f45']);
    }
    terrain.block(x-.66,y-.071,z+1.70,1.32,.14,.12,['#b89a72','#83674f','#5b463e']);
    ctx.beginPath();
    ctx.moveTo(...at(0,.025,1.72));ctx.lineTo(...at(0,.025,.79));
    ctx.strokeStyle='#d3b88a';ctx.lineWidth=Math.max(1,scale*.025);ctx.stroke();
    r.polygon([at(-.12,-.05,.86),at(.12,-.05,.86),at(.09,.08,.67),at(-.08,.08,.67)],'#a98b69');
  }

  furnace(x,y){
    const {game}=this,{terrain,sceneRenderer:r,time}=game;
    const z=game.world.groundHeight(x,y)-.1;
    const stone=['#9d7e71','#6d5351','#4d3e46'];
    terrain.block(x-.88,y-.70,z,1.76,1.4,.24,stone);
    for(let i=0;i<5;i++){
      const width=1.36-i*.13;
      terrain.block(x-width*.5,y-width*.37,z+.21+i*.44,width,width*.74,.43,stone);
    }
    r.lighting.groundGlow(x,y+.65,z+.035,1.47,'#e68b54',.47);
    const at=(u,v,h)=>r.project(x+u,y+v,z+h);
    this.facadeOpening((u,h)=>at(u,.56,h),-.045,.24,.56,.66,true);
    for(let i=0;i<8;i++){
      const t=stillWorld?.matches?i/8:(time*.62+i*.151)%1;
      r.glyph(x+.18*t-i%3*.12,y+.65,z+.43+t*.78,i,'#f1bc86',Math.max(7,r.scale*.18));
    }
  }

  npc(site){
    const {game}=this,{sceneRenderer:r,time}=game;
    const z=game.world.groundHeight(site.x,site.y);
    const motion=figureMotion(site,time);
    const turn=figureTurn(motion,site.facing??Math.atan2(game.player.y-site.y,game.player.x-site.x),site.facing===undefined?3.2:9);
    const c=Math.cos(turn),s=Math.sin(turn);
    const shift=stillWorld?.matches?0:Math.sin(time*.62+site.x*1.7)*.022;
    const kit=figureKit(r,(front,side,h)=>{
      const sway=h>.3?shift*(h-.3):0;
      return [site.x+c*front-s*(side+sway),site.y+s*front+c*(side+sway),z+h];
    });
    const smith=site.shop==='smith',outfitter=site.shop==='outfitter',guard=!site.shop;
    const still=stillWorld?.matches;
    const breathe=still?0:Math.sin(time*2.15+site.x)*.018;
    const coat=smith?['#c48a68','#8f5d48','#683f33','#432823']:outfitter?['#b4c094','#84916f','#5e6a50','#3d4535']:
      ['#9fb2c6','#697d94','#4b5b70','#303b4b'];
    const skin=['#f0cfae','#d4ab88','#a97f63','#74533f'];
    const boots=['#7a665a','#56463f','#3b2f2c','#241c1b'];
    const leather=['#b07a4c','#83532f','#5c3820','#3a2415'];
    const metal=['#f2f1e8','#c0c8ca','#818b93','#4a535c'];
    r.ring(site,.24,'#090f1450');
    for(const side of [-1,1]){
      const stride=site.patrol&&!still?Math.sin(time*8.6+side*Math.PI*.5)*.13:0;
      kit.limb([stride,side*.075,.08],[0,side*.07,.48],.055,.07,['#6b6a66','#4d4c4a','#363634','#232322'],{seg:7});
      kit.blob([stride+.05,side*.08,.06],.1,.06,.055,boots,{seg:8});
    }
    const hem=smith?.34:outfitter?.22:.3;
    kit.lathe([0,0,hem],[0,0,.93+breathe],[[0,smith?.19:.2],[.4,.17],[.8,.17],[1,.12]],coat,{ratio:1.15,seg:12});
    if(outfitter){
      kit.lathe([0,0,hem+.02],[0,0,.72],[[0,.205],[1,.178]],['#fbf0d6','#e2cfa6','#b9a47e','#86744f'],{ratio:1.15,seg:12,arc:[-Math.PI/2-1,-Math.PI/2+1]});
      kit.line([[.12,-.17,.9],[-.05,.18,.55]],leather[2],.02,{halo:false});
      kit.blob([-.04,.21,.52],.08,.05,.08,leather,{seg:8});
    }
    if(smith){
      kit.lathe([0,0,.36],[0,0,.86],[[0,.198],[1,.178]],leather,{ratio:1.15,seg:12,arc:[-Math.PI/2-.9,-Math.PI/2+.9]});
      kit.lathe([0,0,.6],[0,0,.66],[[0,.18],[1,.18]],['#7b6c60','#574a42','#3c332e','#272120'],{ratio:1.16,seg:12});
    }
    if(guard){
      kit.lathe([0,0,.6],[0,0,.65],[[0,.178],[1,.178]],leather,{ratio:1.16,seg:12});
      kit.blob([0,-.19,.86],.095,.085,.07,metal,{seg:9,shape:[[0,.75],[.3,1],[.6,.92],[.85,.62],[1,0]]});
      kit.blob([0,.19,.86],.095,.085,.07,metal,{seg:9,shape:[[0,.75],[.3,1],[.6,.92],[.85,.62],[1,0]]});
    }
    const arm=(side,hand)=>{
      const shoulder=[0,side*.2,.87+breathe];
      const elbow=[(hand[0])*.5-.02,side*.25,(shoulder[2]+hand[2])/2-.03];
      kit.limb(shoulder,elbow,smith?.072:.06,smith?.066:.054,coat,{seg:8});
      kit.limb(elbow,hand,smith?.066:.05,.045,smith?leather:coat,{seg:8});
      kit.blob(hand,.048,.044,.044,skin,{seg:7});
    };
    if(smith){
      const lift=still?0:Math.max(0,Math.sin(time*1.6+site.x))*.18;
      arm(-1,[.12,-.25,.52]);
      arm(1,[.16,.24,.55+lift]);
      kit.limb([.1,.25,.46+lift],[.24,.25,.84+lift],.022,.022,['#a98b6c','#7a604a','#56412f','#3a2a1f'],{seg:6});
      kit.blob([.25,.25,.88+lift],.075,.05,.045,metal,{seg:8});
    }else if(site.patrol){
      arm(-1,[.05,-.24,.52]);
      arm(1,[.24,.2,.68]);
      kit.line([[.24,.2,.66],[.27,.2,.55]],'#3f3a36',.012,{halo:false});
      kit.lathe([.27,.2,.43],[.27,.2,.56],[[0,.05],[.2,.06],[.8,.06],[1,.035]],['#fff7cf','#ffe7a0','#e0a95c','#8a5a2f'],{seg:8});
      kit.blob([.27,.2,.58],.03,.03,.025,['#c99a68','#a5764a','#74502f','#4b331f'],{seg:6});
    }else if(guard){
      arm(-1,[.1,-.24,.55]);
      arm(1,[.14,.24,.64]);
      kit.limb([.16,.26,.05],[.16,.26,1.42],.016,.016,['#a98b6c','#7a604a','#56412f','#3a2a1f'],{seg:6});
      kit.lathe([.16,.26,1.42],[.16,.26,1.6],[[0,.035],[.35,.04],[1,0]],metal,{seg:6});
    }else{
      arm(-1,[.12,-.22,.6]);
      arm(1,[.12,.22,.6]);
    }
    kit.limb([0,0,.9+breathe],[0,0,.98+breathe],.06,.06,skin,{seg:7});
    kit.blob([.01,0,1.07+breathe],.11,.105,.115,skin,{seg:11});
    for(const eye of [-1,1]) kit.blob([.11,eye*.04,1.08+breathe],.01,.014,.012,['#3a2f2c','#2b2220','#1c1615','#100c0b'],{seg:5});
    if(smith){
      kit.blob([.07,0,.99+breathe],.07,.1,.07,['#a3755a','#7a5442','#563a2f','#36241e'],{seg:9});
      kit.lathe([0,0,1.1+breathe],[0,0,1.19+breathe],[[0,.11],[.6,.09],[1,0]],['#8c8780','#6a655f','#4b4743','#302d2b'],{seg:10,ratio:1.02});
    }else if(outfitter){
      kit.lathe([-.01,0,1.06+breathe],[-.02,0,1.21+breathe],[[0,.125],[.55,.112],[1,0]],['#e9a98b','#c97b62','#984f43','#62302b'],{seg:11,ratio:1.05});
      kit.limb([-.09,0,1.08+breathe],[-.19,.03,.96+breathe],.04,.022,['#e9a98b','#c97b62','#984f43','#62302b'],{seg:6});
    }else{
      kit.lathe([0,0,1.08+breathe],[0,0,1.24+breathe],[[0,.13],[.25,.128],[.7,.1],[1,0]],metal,{seg:12});
      kit.lathe([0,0,1.075+breathe],[0,0,1.1+breathe],[[0,.15],[1,.15]],metal,{seg:12});
      if(!site.patrol) kit.limb([-.02,0,1.24+breathe],[-.08,0,1.34+breathe],.022,.008,['#e8b07a','#c9824e','#9a5b34','#61361f'],{seg:5});
    }
    kit.draw();
    if(!site.patrol) r.glyph(site.x,site.y,z+1.5,smith?12:5,'#e9c891',Math.max(7,r.scale*.17));
  }

  plant(x,y,kind,seed){
    const {game}=this;
    const {sceneRenderer:r,world,terrain}=game,{ctx,scale}=r;
    const z=world.groundHeight(x,y);
    const wind=stillWorld?.matches?0:windAt(game.time,x,y)*1.4;
    const at=(u,v,h)=>r.project(x+u,y+v,z+h);
    const opacity=ctx.globalAlpha;
    ctx.save();
    ctx.lineCap='round';
    if(kind==='birch'){
      const tall=1.65+scenicHash(seed,42)*.75;
      const trunk=[at(-.048,0,.01),at(.067,0,.01),at(.18+wind*.18,.04,tall),at(.12+wind*.18,.04,tall)];
      r.polygon(trunk,'#d0cbbb');
      for(let i=0;i<6;i++){
        const height=tall*(.12+i*.135);
        const [px,py]=at(.16*height/tall,.013,height);
        ctx.fillStyle=i%2?'#61594d':'#827869';
        ctx.fillRect(px-scale*.027,py,scale*.077,Math.max(1,scale*.023));
      }
      for(let i=0;i<8;i++){
        const a=i*Math.PI*.71,rad=.24+.39*scenicHash(i,seed+70);
        const u=Math.cos(a)*rad+wind*(rad+.54),v=Math.sin(a)*rad*.69;
        const h=tall+.42+Math.sin(i*1.72)*.43;
        const shade=['#5d6e48','#859265','#a0a06e'][i%3];
        r.polygon([at(u-.32,v,h),at(u-.07,v-.17,h+.24),at(u+.29,v-.13,h+.06),
          at(u+.23,v+.13,h-.18),at(u-.12,v+.13,h-.19)],shade);
        if(i%2===0) r.glyph(x+u,y+v,z+h+.027,i,'#bbbc84',Math.max(7,scale*.12));
      }
    }else if(kind==='reeds'||kind==='flowers'){
      for(let i=0;i<10;i++){
        const seedX=scenicHash(seed*17+i,43);
        const u=(seedX-.5)*1.48,v=(scenicHash(seed*37+i,57)-.5)*.81;
        const h=kind==='reeds'?.46+seedX*.54:.19+seedX*.24;
        const foot=at(u,v,.01),tip=at(u+wind*h*1.6,v+.083,h);
        ctx.beginPath();
        ctx.moveTo(...foot);
        ctx.quadraticCurveTo(...at(u-.08,v,h*.54),...tip);
        ctx.lineWidth=Math.max(.65,scale*(kind==='reeds'?.020:.013));
        ctx.strokeStyle=i%3?'#84916a':'#68775a';
        ctx.stroke();
        ctx.fillStyle=kind==='reeds'?'#ad936b':i%3===0?'#ead79a':'#bbc4ab';
        ctx.beginPath();
        ctx.ellipse(...tip,Math.max(1,scale*.027),Math.max(1,scale*(kind==='reeds'?.065:.028)),-.24,0,Math.PI*2);
        ctx.fill();
      }
    }else if(kind==='fungi'){
      const haze=.43+Math.sin(game.time*.86+seed)*.10;
      r.lighting.groundGlow(x,y,z+.03,.61,'#bfdb8d',stillWorld?.matches?.30:haze);
      for(let i=0;i<7;i++){
        const a=i*2.39,dist=i*.068;
        const u=Math.cos(a)*dist,v=Math.sin(a)*dist;
        const h=.14+scenicHash(i,seed+8)*.21;
        const w=.08+h*.31;
        r.polygon([at(u-.023,v,.006),at(u+.025,v,.006),at(u+.021,v,h),at(u-.03,v,h)],'#868d64');
        r.polygon([at(u-w,v,h),at(u-w*.62,v-.071,h+.073),at(u+w*.64,v-.072,h+.068),at(u+w,v,h),
          at(u+.054,v+.04,h-.011),at(u-.091,v+.036,h-.015)],i%2?'#d3d5a3':'#b0c198');
      }
    }else{
      for(let i=0;i<3;i++){
        const u=(i-1)*.32,v=(i%2-.5)*.39;
        if(kind==='ice'){
          const h=.38+scenicHash(i,seed+29)*.57;
          r.polygon([at(u-.13,v+.02,.02),at(u+.09,v-.043,h),at(u+.11,v+.14,h*.56),at(u+.16,v+.08,.02)],'#78a5aa');
          r.polygon([at(u-.13,v+.02,.02),at(u-.01,v-.033,h*.63),at(u+.09,v-.043,h),at(u+.024,v+.044,.055)],'#b2cfcb');
        }else{
          terrain.outcrop(x+u,y+v,z,.26+(i%2)*.10,.23,kind==='basalt'?.66+i*.28:.28+i*.23,seed*4+i);
        }
      }
    }
    ctx.globalAlpha=opacity;
    ctx.restore();
  }

  drawFootsteps(dt){
    const {game}=this;
    const {player,world,sceneRenderer:r}=game,{ctx,scale}=r;
    const area=game.area().id;
    const previous=this.footOrigin;
    if(!previous || previous.area!==area || Math.hypot(player.x-previous.x,player.y-previous.y)>2.7){
      this.footOrigin={x:player.x,y:player.y,area};
      this.footsteps=[];
    }else if(game.active && !game.ui.menuType && !game.roll &&
      Math.hypot(player.x-previous.x,player.y-previous.y)>(game.combat.sprinting?.56:.41)){
      const side=this.footIndex++%2?.13:-.13;
      const x=player.x-Math.sin(game.aim)*side,y=player.y+Math.cos(game.aim)*side;
      this.footsteps.push({x,y,age:0,angle:game.aim,wet:world.floodwater(x,y)});
      this.footOrigin={x:player.x,y:player.y,area};
    }
    for(const foot of this.footsteps) foot.age+=dt;
    this.footsteps=this.footsteps.filter(foot=>foot.age<(foot.wet?.65:3.75)).slice(-20);
    ctx.save();
    for(const {x,y,age,angle,wet} of this.footsteps){
      if(!wet && area!=='aurora' && area!=='roots' && r.surface.path(x,y)<.22) continue;
      const [px,py]=r.project(x,y,world.groundHeight(x,y)+.027);
      ctx.globalAlpha=wet?(1-age/.65)*.66:(1-age/3.75)*.26;
      ctx.beginPath();
      if(wet){
        const radius=Math.max(2,scale*(.093+(stillWorld?.matches?0:age*.57)));
        ctx.ellipse(px,py,radius,radius*.46,0,.1,Math.PI*1.82);
        ctx.strokeStyle='#accbca';
        ctx.lineWidth=Math.max(.7,scale*.017);
        ctx.stroke();
      }else{
        const c=Math.cos(angle),s=Math.sin(angle);
        ctx.ellipse(px,py,Math.max(1,scale*.097),Math.max(1,scale*.044),
          Math.atan2((c+s)*.46,(c-s)*.866),0,Math.PI*2);
        ctx.fillStyle='#252b28';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  watch(x,y){
    const {terrain,world,sceneRenderer:r,time}=this.game;
    const z=world.groundHeight(x,y)-.12;
    const rough=['#94886c','#655c4f','#4d473e'];
    const point=(u,v,h)=>r.project(x+u,y+v,z+h);
    for(let i=0;i<4;i++){
      const q=1.48-i*.13;
      terrain.block(x-q*.49,y-q*.49,z+i*.18,q,q,.18,rough);
    }
    for(const [u,v,h] of [[-.48,-.42,2.4],[.52,-.41,2.52],[-.47,.45,1.07],[.46,.45,.58]]){
      for(let i=0;i<h/.32;i++){
        const w=.41-(i%2)*.065;
        terrain.block(x+u-w*.5,y+v-.22,z+.68+i*.31,w,.44,.30,rough);
      }
    }
    terrain.block(x-.65,y-.60,z+3.07,1.35,.42,.18,rough);
    const ctx=r.ctx;
    const opacity=ctx.globalAlpha;
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8;
      const flag=t=>point(.12+t*.93,-.33+(stillWorld?.matches?0:Math.sin(time*2.7-t*7)*t*.16),3.0-t*.28);
      ctx.globalAlpha=opacity*(.86+i%2*.10);
      const f=flag(a),g=flag(b);
      r.polygon([f,g,[g[0],g[1]+r.scale*.65*(1-b*.18)],[f[0],f[1]+r.scale*.65*(1-a*.18)]],
        i%2?'#9b7952':'#a98b63');
    }
    ctx.globalAlpha=opacity*.75;
    r.glyph(x+.55,y-.32,z+2.67,4,'#ecd39c',Math.max(8,r.scale*.25));
    ctx.globalAlpha=opacity;
    for(const u of [-.88,.89]) terrain.outcrop(x+u,y+.47,z+.05,.42,.33,.31,Math.round((u+2)*7));
  }

  mill(x,y){
    const {terrain,world,sceneRenderer:r,time}=this.game;
    const z=world.groundHeight(x,y)-.21;
    const wall=['#8c8974','#5b5e56','#404847'];
    terrain.block(x-1.42,y-.72,z,2.85,1.46,.34,wall);
    terrain.block(x-1.16,y-.64,z+.34,1.66,1.34,1.48,wall);
    const p=(u,v,h)=>r.project(x+u,y+v,z+h);
    const back=[p(-1.28,-.73,1.72),p(.60,-.73,1.72),p(.57,-.03,2.27),p(-1.25,-.03,2.27)];
    const front=[back[3],back[2],p(.64,.83,1.74),p(-1.29,.83,1.74)];
    r.polygon(back,'#656960');
    r.polygon(front,'#52483e');
    const millFace=(u,h)=>p(u,.71,h);
    this.facadeOpening(millFace,-.71,.37,.45,.79);
    this.facadeOpening(millFace,.19,.93,.35,.47,true);
    const {ctx,scale}=r;
    const alpha=ctx.globalAlpha;
    for(let i=0;i<8;i++){
      ctx.strokeStyle=i%2?'#877764':'#372f2e';
      ctx.lineWidth=Math.max(.6,scale*.019);
      const u=-1.24+i*.24;
      ctx.beginPath();
      ctx.moveTo(...p(u,-.04,2.27));
      ctx.lineTo(...p(u,.82,1.74));
      ctx.stroke();
    }
    const spin=stillWorld?.matches?.12:time*.39;
    const rim=(angle,radius,depth=.84)=>p(1.13+Math.cos(angle)*radius,depth,1.03+Math.sin(angle)*radius);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6+spin,b=a+Math.PI/6;
      r.polygon([rim(a,.83),rim(b,.83),rim(b,.70),rim(a,.70)],i%2?'#7e674e':'#564b3e');
      r.polygon([rim(a-.023,.02),rim(a-.031,.75),rim(a+.041,.75),rim(a+.12,.02)],'#685447');
      r.polygon([rim(a-.04,.83),rim(a+.05+Math.PI/12,.83),rim(a+.05+Math.PI/12,.83,.68),rim(a-.04,.83,.68)],'#a08b65');
    }
    ctx.globalAlpha=alpha*.79;
    r.polygon([rim(0,.15),rim(Math.PI/2,.22),rim(Math.PI,.15),rim(3*Math.PI/2,.22)],'#9b9880');
    if(!stillWorld?.matches){
      ctx.fillStyle='#bad6c7';
      for(let i=0;i<8;i++){
        const t=(time*.9+i*.13)%1;
        const [px,py]=p(1.33+i%3*.15+t*.44,.90+t*.18,.49*(1-t*t));
        ctx.globalAlpha=alpha*.45*Math.sin(t*Math.PI);
        ctx.fillRect(px,py,1+scale*(1-t)*.028,1+scale*.018);
      }
    }
    ctx.globalAlpha=alpha;
  }

  dial(x,y){
    const {sceneRenderer:r,world,terrain,time}=this.game;
    const z=world.groundHeight(x,y)-.23;
    const pale=['#a69b90','#756963','#504752'];
    const at=(u,v,h)=>r.project(x+u,y+v,z+h);
    for(let i=0;i<3;i++){
      const width=3.12-i*.48;
      terrain.block(x-width/2,y-width*.37,z+i*.125,width,width*.74,.125,pale);
    }
    const hoop=(a,rad=.96,depth=0)=>at(Math.cos(a)*rad,depth,.81+Math.sin(a)*rad);
    for(let i=0;i<14;i++){
      if(i===4 || i===5 || i===6) continue;
      const a=i*Math.PI/14,b=(i+1)*Math.PI/14;
      r.polygon([hoop(a),hoop(b),hoop(b,1.32),hoop(a,1.32)],i%2?'#778184':'#9a9d8e');
      r.polygon([hoop(a,1.32),hoop(b,1.32),hoop(b,1.32,-.18),hoop(a,1.32,-.18)],'#565860');
      if(i%2===0) r.glyph(x+Math.cos(a)*1.16,y-.02,z+.81+Math.sin(a)*1.16,i,'#d4c195',Math.max(7,r.scale*.16));
    }
    const lean=stillWorld?.matches?0:Math.sin(time*.49)*.10;
    r.polygon([at(-.68,.04,.45),at(.41,.19,.41),at(.18+lean,.08,1.80)],'#775950');
    r.polygon([at(.22,-.03,.47),at(.41,.19,.41),at(.18+lean,.08,1.80)],'#b5a284');
    for(let i=0;i<4;i++){
      terrain.outcrop(x-.92+i*.49,y+.93,z+.32,.26,.23,.26,i+8);
    }
  }

  cloister(x,y){
    const {sceneRenderer:r,world,terrain}=this.game;
    const z=world.groundHeight(x,y)-.12;
    const stone=['#8d9480','#5b7066','#3b514c'];
    terrain.block(x-1.60,y-.98,z,3.15,1.98,.17,stone);
    for(const u of [-1.22,-.37,.48,1.31]){
      for(let i=0;i<5;i++){
        const offset=(i%2)*.034;
        terrain.block(x+u-.16+offset,y-.50,z+.17+i*.30,.32-offset,.35,.29,stone);
      }
    }
    for(const u of [-.80,.05,.90]){
      for(let i=0;i<7;i++){
        const a=i*Math.PI/7,b=(i+1)*Math.PI/7;
        const p=(angle,q)=>r.project(x+u+Math.cos(angle)*q,y-.31,z+1.39+Math.sin(angle)*q);
        r.polygon([p(a,.31),p(b,.31),p(b,.47),p(a,.47)],i%2?'#7d8b7b':'#9aa08c');
      }
    }
    for(let i=0;i<11;i++){
      const u=x-1.31+i*.25;
      const v=y+.78+(scenicHash(i,81)-.5)*.49;
      r.glyph(u,v,z+.19+(i%3)*.10,i,'#a8b394',Math.max(7,r.scale*.16));
    }
  }

  organ(x,y){
    const {sceneRenderer:r,world,terrain,time}=this.game;
    const z=world.groundHeight(x,y)-.18;
    const columns=[[-1.42,.51,1.3],[-1.05,.17,2.01],[-.65,-.13,2.87],[-.03,-.21,3.42],
      [.53,-.01,2.74],[1.10,.28,2.16],[1.53,.61,1.48]];
    for(const [i,[u,v,h]] of columns.entries()){
      terrain.outcrop(x+u,y+v,z,.36+i%3*.035,.35,h,4+i);
      if(i%2===0) r.glyph(x+u+.1,y+v+.22,z+h*.56,i,'#afbbbf',Math.max(7,r.scale*.18));
    }
    if(!stillWorld?.matches){
      const ctx=r.ctx,alpha=ctx.globalAlpha;
      for(let i=0;i<8;i++){
        const drift=(time*.25+i*.133)%1;
        ctx.globalAlpha=alpha*Math.sin(drift*Math.PI)*.52;
        r.glyph(x-.96+drift*2.5,y+.35+(i%3)*.08,z+1.31+drift*.51+i*.087,i,'#b4bdc2',Math.max(7,r.scale*.19));
      }
      ctx.globalAlpha=alpha;
    }
  }

  cairn(x,y){
    const {sceneRenderer:r,world,terrain,time}=this.game;
    const z=world.groundHeight(x,y)-.13;
    for(let i=0;i<6;i++){
      const w=1.33-i*.156;
      terrain.outcrop(x+Math.sin(i*2.1)*.15,y+Math.cos(i*1.3)*.13,z+i*.29,w*.57,w*.44,.36,i+37);
    }
    const at=(u,v,h)=>r.project(x+u,y+v,z+h);
    r.polygon([at(.39,-.08,.24),at(.72,.15,.39),at(.91,.02,1.12),at(.43,.11,.52)],'#8dcecc');
    r.polygon([at(.72,.15,.39),at(.94,.39,.36),at(.91,.02,1.12)],'#4c8b9b');
    for(let i=0;i<5;i++){
      const pulse=stillWorld?.matches?0:Math.sin(time*2.1+i)*.13;
      r.glyph(x+.80+i*.15,y+.18+i*.06,z+1.14+i*.12+pulse,i,'#bbe7d6',Math.max(7,r.scale*.17));
    }
  }

  roots(x,y){
    const {sceneRenderer:r,world,terrain,time}=this.game;
    const z=world.groundHeight(x,y)-.16;
    const {ctx}=r,alpha=ctx.globalAlpha;
    const p=(u,v,h)=>r.project(x+u,y+v,z+h);
    for(const side of [-1,1]){
      terrain.outcrop(x+side*1.34,y-.32,z,.55,.47,1.08,side+20);
      for(let j=0;j<4;j++){
        const path=[p(side*(1.72+j*.16),.55+j*.24,.12),
          p(side*(1.24-j*.09),.19,.47+j*.27),
          p(side*(.76+j*.072),-.16,1.35+j*.21),p(side*.32,-.27,2.92-j*.21)];
        ctx.beginPath();
        ctx.moveTo(...path[0]);
        ctx.bezierCurveTo(...path[1],...path[2],...path[3]);
        ctx.strokeStyle=j%2?'#625d39':'#79704a';
        ctx.lineWidth=Math.max(2,r.scale*(.125-j*.022));
        ctx.lineCap='round';
        ctx.stroke();
        ctx.lineWidth=Math.max(.7,r.scale*.019);
        ctx.strokeStyle='#a69d6e';
        ctx.stroke();
      }
    }
    terrain.outcrop(x,y,z,.56,.47,.62,8);
    for(let i=0;i<11;i++){
      const drift=stillWorld?.matches?i/11:(time*.32+i*.118)%1;
      ctx.globalAlpha=alpha*(.22+.58*Math.sin(drift*Math.PI));
      r.glyph(x+Math.cos(i*2.6)*(.35+drift),y+Math.sin(i*2.4)*.60,z+.61+drift*.86,i,'#c7e4a6',
        Math.max(8,r.scale*.18));
    }
    ctx.globalAlpha=alpha;
  }

  drawRegionalWeather(area,strength,still){
    if(strength<=0 || !['ford','aurora','slag'].includes(area)) return;
    const {game}=this,{ctx,width,height,scale}=game.sceneRenderer;
    const time=still?0:game.time;
    const rain=area==='ford',snow=area==='aurora';
    ctx.save();
    if(rain){
      ctx.strokeStyle='#c2dae0';
      ctx.lineWidth=Math.max(.65,scale*.021);
      ctx.globalAlpha=strength*.32;
      ctx.beginPath();
      for(let i=0;i<42;i++){
        const phase=(scenicHash(i,94)+time*(.34+scenicHash(i,57)*.22))%1;
        const x=width*((scenicHash(i,182)+phase*.16)%1),y=height*(.13+phase*.87);
        const length=4+scenicHash(i,202)*11;
        ctx.moveTo(x-length*.23,y-length);
        ctx.lineTo(x,y);
      }
      ctx.stroke();
    }else{
      const count=snow?31:23;
      for(let i=0;i<count;i++){
        const seed=scenicHash(i,27);
        const travel=(scenicHash(i,94)+time*(snow?.075:.11)*(seed+.42))%1;
        const drift=still?0:Math.sin(time*.9+i)*.017;
        const x=width*((scenicHash(i,182)+travel*.13+drift+1)%1);
        const y=height*(.17+(snow?travel:1-travel)*.81);
        const fade=Math.sin(travel*Math.PI);
        const size=Math.max(.65,scale*(.016+seed*.033));
        ctx.globalAlpha=strength*fade*(.22+seed*.53);
        ctx.fillStyle=snow?'#d4eef0':i%4?'#eb9d68':'#ffce87';
        ctx.beginPath();
        ctx.ellipse(x,y,size,size*(snow?1:.60),-.28,0,Math.PI*2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  drawAir(){
    const {game}=this;
    const r=game.sceneRenderer,{ctx,width,height}=r;
    const style=landscapes[game.area().id];
    const still=stillWorld?.matches;
    const time=still?0:game.time;
    const weather=style.weather;
    const speed=weather==='snow'?.021:weather==='ash'?.014:.032;
    const fighting=game.foes.some(foe=>foe.windup>0 || foe.intent);
    const strength=game.profile.effectStrength/100*(fighting?.65:1);
    this.drawRegionalWeather(game.area().id,strength,still);
    ctx.save();
    ctx.globalAlpha=.24+strength*.76;
    for(let i=0;i<4;i++){
      const x=width*((i*.31+time*speed*.37)%1.3-.16);
      const y=height*(.45+i*.13);
      const size=Math.max(4,width*(.27+i*.015));
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(1,weather==='mist'?.19:.25);
      const mist=ctx.createRadialGradient(0,0,0,0,0,size);
      mist.addColorStop(0,style.haze+(weather==='mist'?'40':weather==='spores'?'26':'23'));
      mist.addColorStop(1,style.haze+'00');
      ctx.fillStyle=mist;
      ctx.fillRect(-size,-size,size*2,size*2);
      ctx.restore();
    }
    const marks=weather==='snow'?'..+*':weather==='ash'?'..,:':weather==='water'?'.~':weather==='spores'?'.o+':'.:;';
    ctx.fillStyle=style.ink;
    ctx.font=Math.max(7,Math.min(13,width/105))+'px monospace';
    for(let i=0;i<(still?13:32)*(.35+strength*.65);i++){
      const seed=scenicHash(i,71);
      const drift=(time*speed*(.5+seed)+i*.137)%1;
      const x=width*((seed+drift*.28)%1);
      const row=(i*.382+(weather==='snow'?drift:1-drift)*.16)%1;
      ctx.globalAlpha=(.2+.65*Math.sin(drift*Math.PI))*(.23+seed*.28)*(.23+.77*strength);
      ctx.fillText(marks[i%marks.length],x,height*(.18+row*.68));
    }
    ctx.restore();
  }
}
