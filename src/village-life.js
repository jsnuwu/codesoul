const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const townRoutes=[
  [[-8,.9],[-6,1.3],[-4.5,1.8]], [[-4.1,2.1],[-1.4,1.1],[1.5,.9]],
  [[1.8,.7],[4.4,1.2],[6.1,1.8]], [[-4.7,-.5],[-3.4,-1.7],[-2.25,-3.3]],
  [[3.8,1.05],[5.3,-.6],[5,-2.62]], [[-8.8,5.9],[-8.75,9.3],[-8.6,11.9]],
  [[-1.6,-.65],[-1.2,1.1],[-.8,2.5]], [[-9.85,1.1],[-8.8,2.3],[-8.8,5.4]],
  [[7,1.6],[9.1,1.55],[11.3,-.1]], [[-1.1,4.4],[2.5,4.2],[3.6,3.8]]
];
const meadowRoutes=[
  [[-3.1,-.8],[-1.3,-.75],[.6,.15]], [[2.3,.5],[4.2,.7],[7.1,.55]],
  [[-4.1,4.35],[-2.7,4.6],[-1.55,4.45]]
];
const people=['farmer','maid','elder','merchant','guard','drunk','bard','guard','maid','farmer'];
const sayings=['Schönes Wetter heute.','Hast du die Glocke gehört?','Am Tor wird es früh dunkel.','Vorsicht auf den Stegen.'];

export function villageLife(renderer){
  const {game,shopArt,ctx,scale}=renderer,{world,player}=game;
  if(world.memory || !['meadow','kessel'].includes(game.area().id)) return [];
  const town=game.area().id==='kessel',time=quiet?.matches?0:game.time;
  const residents=(town?townRoutes:meadowRoutes).map((route,i)=>{
    const kind=town?people[i]:people[i*2];
    const cycle=kind==='bard'?0:(time*(.21+(i%3)*.035)+i*.73)%(route.length*2-2);
    const step=Math.floor(cycle),next=step<route.length-1?step:2*route.length-3-step;
    const forward=step<route.length-1;
    const [a,b]=forward?[route[next],route[next+1]]:[route[next+1],route[next]];
    const walk=Math.max(0,Math.min(1,(cycle-step-.10)/.82));
    const turn=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const spot={x:a[0]+(b[0]-a[0])*walk,y:a[1]+(b[1]-a[1])*walk,shadowRadius:.29};
    if(!quiet?.matches && Math.hypot(player.x-spot.x,player.y-spot.y)<.8){
      const x=spot.x-Math.sin(turn)*.48,y=spot.y+Math.cos(turn)*.48;
      if(!world.blocked(x,y)) Object.assign(spot,{x,y});
    }
    if(world.blocked(spot.x,spot.y)) Object.assign(spot,{x:a[0],y:a[1]});
    const speech=town && !quiet?.matches && (time+i*3.9)%36<2.8;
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
  const centers=town?[[-3.3,4],[-6.3,2.7],[2.7,4],[5,4.7]]:[[-2.7,3.2],[1.9,1.92]];
  return [...residents,...centers.map(([x,y],i)=>{
    const angle=time*.47+i*2.7;
    const spot={x:x+Math.cos(angle)*.45,y:y+Math.sin(angle)*.37,shadowRadius:.14};
    return {...spot,draw:()=>{if(scale>8) shopArt.chicken(spot,{turn:angle+Math.PI/2,seed:i});}};
  })];
}
