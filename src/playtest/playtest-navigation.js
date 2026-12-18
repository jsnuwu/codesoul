import { mapLimit } from '../config/data.js';

const pathStep=.36;
const pathSide=Math.floor(2*mapLimit/pathStep)+1;
const pathMoves=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]];
const pathTerrain=new WeakMap();
const pathCell=value=>Math.max(0,Math.min(pathSide-1,Math.round((value+mapLimit)/pathStep)));
const pathPoint=index=>({x:index%pathSide*pathStep-mapLimit,y:Math.floor(index/pathSide)*pathStep-mapLimit});

export function playtestNavigation(world,player) {
  const {profile}=world.game;
  const key=[world.areaVisit,world.arenaFight,world.fordAmbush?.opened===null,profile.discoveries.length,
    profile.shortcuts.length,world.game.combat.eyeFinale.covers()].join('/');
  let terrain=pathTerrain.get(world);
  if(terrain?.key!==key){
    const walls=Uint8Array.from({length:pathSide**2},(_,i)=>{
      const {x,y}=pathPoint(i);
      return Number(world.blocked(x,y));
    });
    terrain={key,walls};
    pathTerrain.set(world,terrain);
  }
  const {walls}=terrain;
  const column=pathCell(player.x),row=pathCell(player.y);
  let start=row*pathSide+column;
  if(walls[start]){
    let nearest=Infinity;
    for(let y=Math.max(0,row-1);y<=Math.min(pathSide-1,row+1);y++){
      for(let x=Math.max(0,column-1);x<=Math.min(pathSide-1,column+1);x++){
        const cell=y*pathSide+x;
        if(walls[cell]) continue;
        const point=pathPoint(cell);
        const dx=point.x-player.x,dy=point.y-player.y;
        const gap=Math.hypot(dx,dy);
        if(gap>=nearest || [.25,.5,.75].some(t=>world.blocked(player.x+dx*t,player.y+dy*t))) continue;
        start=cell;
        nearest=gap;
      }
    }
    if(!Number.isFinite(nearest)) return ()=>({reachable:false});
  }
  const links=new Int32Array(walls.length).fill(-1);
  const cost=new Int32Array(walls.length).fill(-1);
  const queue=new Int32Array(walls.length);
  queue[0]=start;cost[start]=0;
  let length=1;
  for(let head=0;head<length;head++){
    const current=queue[head],x=current%pathSide,y=Math.floor(current/pathSide);
    for(const [dx,dy] of pathMoves){
      const nx=x+dx,ny=y+dy,cell=ny*pathSide+nx;
      if(nx<0 || nx>=pathSide || ny<0 || ny>=pathSide || walls[cell] || cost[cell]>=0) continue;
      if(dx && dy && (walls[y*pathSide+nx] || walls[ny*pathSide+x])) continue;
      links[cell]=current;cost[cell]=cost[current]+1;
      queue[length++]=cell;
    }
  }
  return (goal,radius=.63)=>{
    const ax=pathCell(goal.x),ay=pathCell(goal.y),neighborhood=Math.ceil(radius/pathStep);
    let best=-1;
    for(let y=Math.max(0,ay-neighborhood);y<=Math.min(pathSide-1,ay+neighborhood);y++){
      for(let x=Math.max(0,ax-neighborhood);x<=Math.min(pathSide-1,ax+neighborhood);x++){
        const cell=y*pathSide+x,point=pathPoint(cell);
        if(cost[cell]<0 || Math.hypot(point.x-goal.x,point.y-goal.y)>radius) continue;
        if(best<0 || cost[cell]<cost[best]) best=cell;
      }
    }
    if(best<0) return {reachable:false};
    if(cost[best]<2) return {reachable:true,step:goal};
    while(cost[best]>2) best=links[best];
    return {reachable:true,step:pathPoint(best)};
  };
}
