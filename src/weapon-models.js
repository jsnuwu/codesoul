const grips=['#896653','#433537','#b89573'];

const weaponSilhouettes={
  sword:{haft:[-.18,.20,.030],guard:[[.10,-.148],[.165,-.13],[.187,.13],[.10,.148]],
    blade:[[.17,0,.064],[.32,0,.061],[.88,0,.049],[1.08,0,0]]},
  greatsword:{haft:[-.34,.26,.043],guard:[[.06,-.26],[.22,-.20],[.24,.20],[.06,.26]],
    blade:[[.22,0,.116],[.37,0,.17],[1.18,0,.148],[1.38,0,.093],[1.48,0,0]]},
  spear:{haft:[-.35,1.08,.026],guard:[[.96,-.042],[1.10,-.035],[1.10,.035],[.96,.042]],
    blade:[[1.06,0,.027],[1.22,0,.081],[1.36,0,.049],[1.58,0,0]]},
  scythe:{haft:[-.36,1.25,.033],guard:[[1.16,-.077],[1.30,-.063],[1.30,.058],[1.16,.058]],
    blade:[[1.23,-.025,.062],[1.20,-.17,.102],[1.12,-.33,.102],[.99,-.48,.080],[.81,-.59,.046],[.63,-.63,0]]}
};

// Models share a grip origin. x is forward, y is across the weapon and z is height.
const weaponMeshes=new WeakMap();

export function weaponMesh(weapon){
  const cached=weaponMeshes.get(weapon);
  if(cached) return cached;
  const {haft,guard,blade}=weaponSilhouettes[weapon.model];
  const [start,end,radius]=haft;
  const [light,shadow,edge]=weapon.metal;
  const faces=[];
  const add=(color,points)=>faces.push({color,points});
  const shaft=(a,b,r,colors)=>{
    add(colors[0],[[a,-r,0],[b,-r,0],[b,0,r],[a,0,r]]);
    add(colors[1],[[a,0,r],[b,0,r],[b,r,0],[a,r,0]]);
  };
  shaft(start,end,radius,grips);
  shaft(start-.025,start+.055,radius*1.35,[light,shadow]);
  for(let i=1;i<=5;i++){
    const a=start+i*.047;
    shaft(a,a+.011,radius*1.06,[grips[2],grips[0]]);
  }
  add(light,guard.map(([x,y])=>[x,y,.032]));
  add(shadow,[...guard.slice(2).map(([x,y])=>[x,y,.032]),...guard.slice(2).reverse().map(([x,y])=>[x,y,-.021])]);
  for(let i=1;i<blade.length;i++){
    const [a,y,r]=blade[i-1],[b,v,s]=blade[i];
    const ridgeA=[a,y,.024+r*.41],ridgeB=[b,v,.024+s*.41];
    const leftA=[a,y-r,.024],leftB=[b,v-s,.024];
    const rightA=[a,y+r,.024],rightB=[b,v+s,.024];
    add(light,[ridgeA,ridgeB,leftB,leftA]);
    add(shadow,[ridgeA,rightA,rightB,ridgeB]);
    add(edge,[leftA,leftB,[b,v-s*.81,.029],[a,y-r*.81,.029]]);
  }
  weaponMeshes.set(weapon,faces);
  return faces;
}
