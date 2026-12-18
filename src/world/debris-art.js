const stoneCorners=[
  [-.91,-.37,.14],[-.36,-.68,.66],[.71,-.48,.21],[.81,.37,-.31],
  [-.29,.60,-.58],[-.79,.42,.12],[.19,.25,.69],[.28,-.35,-.65]
];
const stoneFaces=[
  [0,1,6,5],[1,2,6],[2,3,6],[3,4,5,6],[0,5,4,7],[0,7,2,1],[2,7,4,3]
];

export function drawStoneShard(renderer,x,y,z,size,yaw,roll,colors) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const a=Math.cos(roll),b=Math.sin(roll);
  const points=stoneCorners.map(([u,v,w])=>{
    const side=v*a-w*b, lift=v*b+w*a;
    return [x+(u*c-side*s)*size,y+(u*s+side*c)*size,z+lift*size];
  });
  const facets=stoneFaces.map(face=>{
    const vertices=face.map(i=>points[i]);
    const depth=vertices.reduce((sum,[u,v,w])=>sum+u+v+w*.92,0)/vertices.length;
    const [p,q,r]=vertices;
    const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2];
    const vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const light=(nx*.48-ny*.39-nz*.78)/(Math.hypot(nx,ny,nz)||1);
    const color=colors[light>.31?0:light>-.2?1:2];
    return {depth,color,points:vertices.map(vertex=>renderer.project(...vertex))};
  });
  facets.sort((p,q)=>p.depth-q.depth);
  for(const facet of facets) renderer.polygon(facet.points,facet.color);
}

export function shardHeight(time,height,velocity,gravity,rebound){
  const firstContact=(velocity+Math.sqrt(velocity**2+2*gravity*height))/gravity;
  if(time<firstContact) return height+velocity*time-gravity*time*time*.5;
  const bounceTime=time-firstContact;
  return Math.max(0,rebound*bounceTime-gravity*bounceTime*bounceTime*.5);
}
