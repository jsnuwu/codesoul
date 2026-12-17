const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const townRoutes=[
  [[-7.7,.45],[-6,.3],[-4.7,.7]], [[-3.8,1],[-1.4,1.1],[1.5,.9]],
  [[1.8,.7],[4.4,1.2],[5.6,1.3]], [[-4.7,-.5],[-3.8,-1.2],[-3.65,-3.55]],
  [[5.35,1.05],[6.55,-.25],[7.25,-1.9]], [[-9.65,10.1],[-9.55,10.65],[-9.25,11.15]],
  [[-1.6,-.65],[-1.2,1.1],[-.8,2.5]], [[-8.45,.65],[-8.4,2.3],[-8.6,4.25]],
  [[7.8,.15],[8.65,1],[9.05,2.05]], [[-1.1,4.4],[1.4,4.2],[2.5,3.55]]
];
const chickenYards=[[-2,5.65],[-6.6,3.15],[1.85,4.6],[5.35,3.35]];
const people=['farmer','maid','elder','merchant','guard','drunk','bard','guard','maid','farmer'];
const sayings=['Schönes Wetter heute.','Hast du die Glocke gehört?','Am Tor wird es früh dunkel.','Vorsicht auf den Stegen.'];

export function villageLife(renderer){
  const {game,shopArt,ctx,scale}=renderer,{world,player}=game;
  if(world.memory || game.area().id!=='kessel') return [];
  const reduced=quiet?.matches,time=reduced?0:game.time;
  const entrances=[game.area().shrine,...game.area().sites,...world.exits()];
  const clear=(x,y)=>!world.blocked(x,y) && entrances.every(point=>Math.hypot(point.x-x,point.y-y)>1.05);
  const residents=townRoutes.map((route,i)=>{
    const kind=people[i];
    const cycle=kind==='bard'?0:(time*(.21+(i%3)*.035)+i*.73)%(route.length*2-2);
    const step=Math.floor(cycle),next=step<route.length-1?step:2*route.length-3-step;
    const forward=step<route.length-1;
    const [a,b]=forward?[route[next],route[next+1]]:[route[next+1],route[next]];
    const walk=Math.max(0,Math.min(1,(cycle-step-.10)/.82));
    const turn=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const spot={x:a[0]+(b[0]-a[0])*walk,y:a[1]+(b[1]-a[1])*walk,shadowRadius:.29};
    if(!reduced && Math.hypot(player.x-spot.x,player.y-spot.y)<.8){
      const x=spot.x-Math.sin(turn)*.48,y=spot.y+Math.cos(turn)*.48;
      if(clear(x,y)) Object.assign(spot,{x,y});
    }
    if(!clear(spot.x,spot.y)) Object.assign(spot,{x:a[0],y:a[1]});
    const speech=!reduced && (time+i*3.9)%36<2.8;
    return {...spot,draw:()=>{
      shopArt.villager(spot,{turn,kind,seed:i,step:walk>0 && walk<1?time*3+i:0});
      if(!speech || Math.hypot(player.x-spot.x,player.y-spot.y)>4.5) return;
      const [x,y]=renderer.project(spot.x,spot.y,world.groundHeight(spot.x,spot.y)+1.62);
      ctx.save();
      ctx.font='600 10px system-ui';ctx.textAlign='center';
      const text=sayings[i%sayings.length],width=ctx.measureText(text).width+14;
      ctx.fillStyle='#141b20ed';
      ctx.fillRect(x-width/2,y-13,width,17);
      ctx.fillStyle='#f0dfc7';ctx.fillText(text,x,y);
      ctx.restore();
    }};
  });
  return [...residents,...chickenYards.map(([x,y],i)=>{
    const angle=time*.47+i*2.7;
    const spot={x:x+Math.cos(angle)*.45,y:y+Math.sin(angle)*.37,shadowRadius:.14};
    return {...spot,draw:()=>{if(scale>8) shopArt.chicken(spot,{turn:angle+Math.PI/2,seed:i});}};
  })];
}
