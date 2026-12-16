import { clamp } from './math.js';

const weaponLengths={sword:1.08,greatsword:1.48,spear:1.46,scythe:1.25,axe:1.12};
const wrap=['#3b2f33','#1b1619'];
const shaft=['#2f2c35','#141318'];
const binding=['#62514d','#34282b'];
const weaponMeshes=new WeakMap();
const attackPoses={
  sword:{draw:.56,sweep:1.02,pull:.13,reach:.19,lift:.15,drop:.02,twist:.22},
  greatsword:{draw:1.22,sweep:1.26,pull:.16,reach:.26,lift:.46,drop:.05,twist:.39},
  spear:{draw:.10,sweep:.24,pull:.26,reach:.46,lift:.11,drop:.01,twist:.14},
  bow:{draw:0,sweep:.03,pull:.18,reach:.17,lift:.30,drop:.03,twist:.10},
  scythe:{draw:1.45,sweep:1.57,pull:.19,reach:.22,lift:.28,drop:.14,twist:.44}
};

export function weaponAttackPose(weapon,remaining){
  const pose=attackPoses[weapon.model];
  if(!pose||remaining<=0) return null;
  const ease=value=>{
    const t=clamp(value,0,1);
    return t*t*(3-2*t);
  };
  const approach=(weapon.duration-remaining)/(weapon.duration-weapon.impact);
  const release=ease((approach-.64)/.36);
  const recovery=ease((weapon.impact-remaining)/weapon.impact);
  const load=ease(approach/.64)*(1-release);
  const drive=release*(1-recovery);
  return {
    angle:pose.sweep*drive-pose.draw*load,
    front:pose.reach*drive-pose.pull*load,
    lift:pose.lift*load-pose.drop*drive,
    twist:pose.twist*(drive-load),
    drive,load
  };
}

export function swordBlade(length,rapier=false){
  const slim=rapier?.62:1;
  return [[.16,.046*slim,0,.016],[.30,.05*slim,0,.022],[length-.22,.04*slim,0,.06],[length,0,0,.088]];
}

// Weapon vertices are relative to the grip. x points forward, y across and z up.
export function weaponGeometry(weapon,model=weapon.model,finish=[...weapon.metal,weapon.color]){
  const cached=weaponMeshes.get(weapon);
  if(cached) return cached;
  const length=weapon.length??weaponLengths[model];
  const [light,dark,edge,shine]=finish;
  const glow=shine+(weapon.tier===2?'cc':'88');
  const faces=[];
  let cuttingEdge;
  const face=(points,color)=>faces.push({points,color});

  function strip(a,b,r,s,colors){
    face([[a,-r,0],[b,-s,0],[b,0,s*.67],[a,0,r*.67]],colors[0]);
    face([[a,0,r*.67],[b,0,s*.67],[b,s,0],[a,r,0]],colors[1]);
  }

  function guard(span,depth){
    face([[depth,-span,.02],[depth+.06,-span*.82,.05],[depth+.07,0,.06],
      [depth+.06,span*.82,.05],[depth,span,.02],[depth-.03,0,.01]],'#2b2a33');
    face([[depth+.02,-span*.9,.045],[depth+.06,-span*.82,.05],
      [depth+.06,span*.82,.05],[depth+.02,span*.9,.045]],dark);
    face([[depth+.01,-.03,.06],[depth+.05,0,.075],[depth+.01,.03,.06],[depth-.03,0,.05]],shine);
  }

  function grip(start,end,radius){
    strip(start,end,radius,radius*.92,wrap);
    for(let i=0;i<5;i++){
      const x=start+.028+i*(end-start-.05)/5;
      strip(x,x+.012,radius*1.04,radius,binding);
    }
  }

  function blade(sections){
    cuttingEdge=sections.map(([x,width,y,z])=>[x,y-width,z+.015]);
    for(let i=1;i<sections.length;i++){
      const [a,r,y,z]=sections[i-1],[b,s,v,h]=sections[i];
      for(const side of [-1,1]){
        face([[a,y,z+r*.44],[b,v,h+s*.44],[b,v+side*s,h],[a,y+side*r,z]],side<0?light:dark);
        if(r+s>.012) face([[a,y+side*r*.77,z+r*.11],[b,v+side*s*.77,h+s*.11],
          [b,v+side*s,h+.002],[a,y+side*r,z+.002]],edge);
      }
    }
    for(let i=1;i<sections.length-1;i++){
      const [a,r,y,z]=sections[i-1],[b,s,v,h]=sections[i];
      if(r<.02 || s<.02) continue;
      face([[a,y-.009,z+r*.47],[b,v-.009,h+s*.47],[b,v+.009,h+s*.47],[a,y+.009,z+r*.47]],glow);
    }
  }

  if(model==='bow'){
    const limb=[[-.34,-.67],[-.20,-.56],[.05,-.36],[.14,0],[.05,.36],[-.20,.56],[-.34,.67]];
    cuttingEdge=limb.map(([x,z])=>[x,0,z]);
    for(let i=1;i<limb.length;i++){
      const [a,z]=limb[i-1],[b,h]=limb[i];
      face([[a,-.034,z],[b,-.028,h],[b+.045,.03,h],[a+.045,.033,z]],i%2?light:dark);
      face([[a+.03,.031,z],[b+.03,.029,h],[b+.043,.032,h],[a+.043,.034,z]],edge);
    }
    face([[-.345,0,-.67],[-.336,0,-.67],[-.336,0,.67],[-.345,0,.67]],'#e4dbcb');
    face([[.131,-.036,-.09],[.131,-.036,.09],[.181,.037,.09],[.181,.037,-.09]],'#4d3e35');
  }else if(model==='greatsword'){
    const tip=Math.max(length,1.08);
    grip(-.3,.17,.033);
    face([[-.33,-.04,.02],[-.28,0,.04],[-.33,.04,.02],[-.38,0,.015]],dark);
    guard(.2,.15);
    blade([[.2,.078,0,.022],[.32,.118,0,.03],[.7,.108,0,.055],[tip-.19,.082,0,.08],[tip,0,0,.095]]);
  }else if(model==='axe'){
    const top=length;
    strip(-.3,top+.04,.03,.026,shaft);
    grip(-.27,.05,.033);
    strip(-.32,-.27,.036,.034,[light,dark]);
    const z=.06;
    const cheek=[[top-.26,.03],[top+.03,.03],[top+.04,-.06],[top-.27,-.06]];
    const bit=[[top-.27,-.06],[top+.04,-.06],[top+.13,-.2],[top+.16,-.38],[top+.02,-.42],[top-.2,-.44],[top-.36,-.36],[top-.3,-.2]];
    const poll=[[top-.22,.03],[top-.02,.03],[top-.04,.13],[top-.2,.13]];
    face(poll.map(([x,y])=>[x,y,z]),dark);
    face(cheek.map(([x,y])=>[x,y,z+.01]),dark);
    const mid=bit.map(([x,y])=>[x,y]);
    const ridge=[[top-.25,-.08],[top+.02,-.08],[top+.06,-.24],[top-.22,-.26]];
    face(mid.map(([x,y])=>[x,y,z+.006]),light);
    face(ridge.map(([x,y])=>[x,y,z+.02]),dark);
    const edgeLine=[[top+.16,-.38],[top+.02,-.42],[top-.2,-.44],[top-.36,-.36]];
    cuttingEdge=edgeLine.map(([x,y])=>[x,y,z+.02]);
    for(let i=1;i<edgeLine.length;i++){
      const [a,b]=edgeLine[i-1],[c,d]=edgeLine[i];
      face([[a,b,z+.012],[c,d,z+.012],[c+.01,d+.05,z+.016],[a+.01,b+.05,z+.016]],edge);
    }
    face([[top+.13,-.2,z+.014],[top+.16,-.38,z+.014],[top+.12,-.37,z+.018],[top+.09,-.21,z+.018]],glow);
    face([[top-.16,.0,z+.03],[top-.08,.0,z+.03],[top-.08,-.04,z+.03],[top-.16,-.04,z+.03]],shine);
  }else if(model==='spear'){
    strip(-.28,length-.24,.026,.02,shaft);
    grip(-.13,.14,.030);
    for(const ring of [-.2,.32,length-.3]) strip(ring,ring+.05,.032,.032,[light,dark]);
    face([[length-.28,-.12,.03],[length-.2,-.03,.04],[length-.2,.03,.04],
      [length-.28,.12,.03],[length-.24,0,.03]],dark);
    blade([[length-.25,.024,0,.04],[length-.17,.07,0,.05],[length-.08,.06,0,.065],[length+.12,0,0,.09]]);
  }else if(model==='scythe'){
    strip(-.34,length,.03,.026,shaft);
    grip(-.17,.23,.033);
    strip(-.34,-.26,.034,.03,[light,dark]);
    strip(length-.12,length+.02,.036,.034,[light,dark]);
    const outer=[[length,0],[length+.06,-.14],[length+.04,-.32],[length-.06,-.5],[length-.24,-.66]];
    const inner=[[length-.07,-.02],[length-.04,-.14],[length-.07,-.29],[length-.15,-.43],[length-.24,-.66]];
    cuttingEdge=inner.map(([x,y],i)=>[x,y,.084+(i+1)*.005]);
    for(let i=1;i<outer.length;i++){
      const [a,b]=outer[i-1],[c,d]=outer[i],[e,f]=inner[i-1],[g,j]=inner[i];
      const z=.07+i*.005,h=z+.005;
      const ridgeA=[(a+e)/2,(b+f)/2,z+.02],ridgeB=[(c+g)/2,(d+j)/2,h+.02];
      face([[a,b,z],[c,d,h],ridgeB,ridgeA],light);
      face([ridgeA,ridgeB,[g,j,h],[e,f,z]],dark);
      face([[e,f,z+.004],[g,j,h+.004],[g+(c-g)*.18,j+(d-j)*.18,h+.008],
        [e+(a-e)*.18,f+(b-f)*.18,z+.008]],glow);
    }
    face([[length-.02,.02,.08],[length+.06,.1,.08],[length+.02,.03,.09]],edge);
    face([[length-.055,-.075,.095],[length-.115,-.113,.102],[length-.15,-.068,.085]],light);
  }else{
    const rapier=weapon.style==='rapier';
    grip(-.14,.14,.026);
    face([[-.17,-.035,.018],[-.13,0,.03],[-.17,.035,.018],[-.21,0,.012]],dark);
    guard(rapier?.12:.16,.12);
    blade(swordBlade(length,rapier));
  }
  const geometry={faces,cuttingEdge};
  weaponMeshes.set(weapon,geometry);
  return geometry;
}
