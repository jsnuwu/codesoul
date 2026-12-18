import { mapRadius } from '../config/data.js';

const hall=(x,y,rx,ry)=>({x,y,rx,ry});
const pillar=(x,y,r,height=1.7)=>({x,y,r,height});
const base=[
  hall(-10,.8,4.6,4.4),hall(-13.6,0,1.7,1.5),hall(-1,.5,6.2,5.6),hall(-4,6.3,2.2,1.4),
  hall(8.6,.5,5,5.6),hall(13.4,0,1.9,1.5),hall(4.5,-3.8,2.6,2)
];

export const caveLayouts={
  depthRoots:{halls:[...base,hall(-6.5,-5.2,2.4,1.8)],
    pillars:[pillar(-1.6,3.3,.75),pillar(3.1,-1.3,.65,1.4),pillar(10,-2.4,.85),pillar(-7.2,-1.4,.55,1.2)],
    lights:[[-9,-2.4,'root'],[2.6,4.6,'root'],[7.2,3.6,'root'],[-1.8,-4.2,'root'],[11.3,2.4,'root']]},
  depthFungi:{halls:[...base,hall(1.5,6.6,2.6,1.6)],
    pillars:[pillar(-2.6,-2.3,.8),pillar(1.9,1.9,.65,1.3),pillar(10.4,2.8,.8),pillar(-8,-1.8,.6,1.4)],
    lights:[[-8.6,3.6,'shroom'],[-4.2,-3.5,'shroom'],[2,6.4,'shroom'],[6.3,-2.8,'shroom'],[11,-2.4,'shroom'],[1.4,-1.2,'crystal']]},
  depthBones:{halls:[...base,hall(8.8,-6,2.2,1.6)],
    pillars:[pillar(1.6,-.7,.85),pillar(-3.6,-1.1,.6,1.3),pillar(6.4,3.4,.7),pillar(-9,-2,.55,1.2)],
    lights:[[-7.8,4,'ember'],[-2.4,3.6,'ember'],[4.4,-4.6,'crystal'],[9.8,2.6,'ember'],[11.6,-1.8,'ember']]},
  depthGrubs:{halls:[...base,hall(10.2,6.8,2,1.9),hall(.2,-5.6,2.8,1.7)],
    pillars:[pillar(-2.4,-1.6,.7),pillar(-4.8,2.8,.6,1.4),pillar(9.6,-3.4,.8),pillar(1.2,4,.65,1.3)],
    lights:[[-8.4,3.4,'ember'],[-1,-4.4,'ember'],[3.2,3.2,'ember'],[9,4.6,'ember'],[11.2,-1.4,'ember'],[-4.6,-3.4,'crystal']]}
};

const reach=(h,x,y)=>((x-h.x)/h.rx)**2+((y-h.y)/h.ry)**2;

export function caveOpen(id,x,y){
  const layout=caveLayouts[id];
  if(!layout) return true;
  if(!layout.halls.some(h=>reach(h,x,y)<1)) return false;
  return !layout.pillars.some(p=>Math.hypot(x-p.x,y-p.y)<p.r);
}

export function caveDepth(id,x,y){
  const layout=caveLayouts[id];
  if(!layout) return 1;
  let inside=-Infinity;
  for(const h of layout.halls) inside=Math.max(inside,1-Math.sqrt(reach(h,x,y)));
  for(const p of layout.pillars) inside=Math.min(inside,(Math.hypot(x-p.x,y-p.y)-p.r)/2.4);
  return inside;
}

const hash=(a,b)=>{const k=Math.sin(a*127.1+b*311.7)*43758.5453;return k-Math.floor(k);};
const rockCache=new Map();

export function caveRocks(id){
  if(rockCache.has(id)) return rockCache.get(id);
  const layout=caveLayouts[id],rocks=[];
  if(!layout) return [];
  const free=(x,y,gap)=>rocks.every(r=>Math.hypot(r.x-x,r.y-y)>gap);
  layout.halls.forEach((h,hi)=>{
    const around=Math.PI*(3*(h.rx+h.ry)-Math.sqrt((3*h.rx+h.ry)*(h.rx+3*h.ry)));
    const count=Math.max(6,Math.round(around/1.05));
    for(let i=0;i<count;i++){
      const a=i/count*Math.PI*2+hi*.37;
      for(const [ring,row] of [[1.1,0],[1.42,1]]){
        const x=h.x+Math.cos(a)*h.rx*ring,y=h.y+Math.sin(a)*h.ry*ring;
        if(Math.abs(x)>mapRadius+.4 || Math.abs(y)>mapRadius+.4) continue;
        if(layout.halls.some(o=>reach(o,x,y)<1.18)) continue;
        if(!free(x,y,row?.95:.72)) continue;
        const nx=Math.cos(a)/h.rx,ny=Math.sin(a)/h.ry,len=Math.hypot(nx,ny);
        const facing=(nx+ny)/len/Math.SQRT2,front=Math.max(0,facing);
        const seed=Math.round(hash(x,y)*997);
        const size=.62+hash(y,x)*.32+row*.18;
        const tall=(2.5+hash(seed,1)*1.1+row*.6)*(.58-.42*facing);
        rocks.push({x,y,rx:size,ry:size*(.8+hash(seed,2)*.3),height:Math.max(.34,tall),seed,front,row});
      }
    }
  });
  for(const p of layout.pillars)
    rocks.push({x:p.x,y:p.y,rx:p.r*1.05,ry:p.r,height:p.height,seed:Math.round(hash(p.x,p.y)*997),pillar:true});
  rockCache.set(id,rocks);
  return rocks;
}

export function caveBurrows(id){
  const layout=caveLayouts[id];
  if(!layout) return [];
  const spots=[];
  layout.halls.forEach(h=>{
    if(h.rx<2.5) return;
    for(let i=0;i<9;i++){
      const a=i/9*Math.PI*2+.4;
      const x=h.x+Math.cos(a)*h.rx*.9,y=h.y+Math.sin(a)*h.ry*.9;
      const wall={x:h.x+Math.cos(a)*h.rx*1.12,y:h.y+Math.sin(a)*h.ry*1.12};
      if(caveOpen(id,wall.x,wall.y) || !caveOpen(id,x,y) || Math.abs(x)>12.6 || Math.abs(y)>12.6) continue;
      if(Math.hypot(x+12.7,y)<3.4 || spots.some(s=>Math.hypot(s.x-x,s.y-y)<4.6)) continue;
      spots.push({x,y,turn:Math.atan2(h.y-y,h.x-x)});
    }
  });
  return spots;
}

export class CaveWorms {
  constructor(game){
    this.game=game;
    this.reset();
  }

  reset(){
    this.area=null;
    this.timer=6;
    this.spawned=0;
    this.cracks=[];
  }

  update(dt){
    const {game}=this,{world}=game,area=game.area();
    if(!area.depth){this.area=null;return;}
    if(this.area!==area.id){this.reset();this.area=area.id;this.holes=caveBurrows(area.id);}
    this.cracks=this.cracks.filter(c=>(c.age+=dt)<1.4);
    if(!game.active || game.ui.menuType || world.memory || world.holePassage || world.passage) return;
    const limit=game.profile.runCleared.includes(area.id)?1:area.depthLevel===3?2:3+Math.min(1,area.depthLevel);
    const alive=game.foes.filter(foe=>foe.wallHole && foe.hp>0).length;
    if(this.spawned>=limit || alive>=2) return;
    this.timer-=dt;
    if(this.timer>0) return;
    const {player}=game;
    const holes=this.holes.filter(h=>{const d=Math.hypot(h.x-player.x,h.y-player.y);return d>3.2 && d<9.5;});
    if(!holes.length){this.timer=1.5;return;}
    const hole=holes[Math.floor(Math.random()*holes.length)];
    const worm=area.encounter.find(foe=>foe.kind==='worm')??{hp:150,damage:28,speed:2.1};
    const actor=world.spawnFoe({kind:'worm',x:hole.x,y:hole.y,hp:Math.round(worm.hp*.62),damage:Math.round(worm.damage*.85),speed:worm.speed*1.08},.2);
    Object.assign(actor,{wallHole:hole,burrowing:0,alert:true,turn:hole.turn,recovery:.4});
    game.foes.push(actor);
    this.spawned++;
    this.timer=area.depthLevel===3?14:10-area.depthLevel;
    this.cracks.push({...hole,age:0});
    const left=Math.max(0,200-game.particles.length);
    for(let i=0;i<Math.min(14,left);i++)
      game.particles.push({x:hole.x,y:hole.y,z:.4+Math.random()*.8,dir:hole.turn+(Math.random()-.5)*2.2,
        speed:1+Math.random()*2.6,age:.5+Math.random()*.5,color:i%3?'#8a7f86':'#c7b7a4',glyph:'.:,#*'[i%5]});
    game.audio.playAt?.('rootSlam',hole,10);
    game.ui.updateEncounterBar?.();
  }
}
