import { clamp } from "./math.js";

export const hillside = {x:-4.7,y:-4.65,rx:2.22,ry:1.98,height:1.42};
export const terrainMarks={
  meadow:'./;:i',ford:'~.,-:',sanctum:'<>/:.',archive:'|i~.:',gorge:'.:_/=',aurora:'.+*:=',roots:'.,|:;'
};

export function hillRadius(angle){
  return 1+.08*Math.sin(angle*3+.4)+.065*Math.cos(angle*5);
}

export const landscapes={
  meadow:{
    sky:['#6d6653','#293d39','#0a1823'],haze:'#c9ae80',ink:'#c4ceb0',weather:'pollen',
    relief:[[1.50,-9.6,3.8,2.95,1.43],[8.65,8.85,3.38,2.72,.88]],
    landmark:{x:1.45,y:-9.9,kind:'watch',solid:.55},
    rock:['#383d33','#505b40','#74815a','#969273'],
    trails:[
      [[-12.5,-3.4],[-8.35,-3.55],[-6.2,-2.36],[-4.0,-.17],[.4,.48],[4.4,.22],[8.25,.84],[12.5,.55]],
      [[-.88,3.25],[-.2,1.15],[.4,.48],[.70,-2.25],[.52,-5.18],[1.55,-7.8]],
      [[-.88,3.25],[-2.63,5.5],[-3.4,8.3],[-4.25,10.15],[-4.25,12.5]]
    ]
  },
  ford:{
    sky:['#777463','#324b4c','#101f2a'],haze:'#c5c6a9',ink:'#b1cfc1',weather:'water',
    relief:[[-1.28,8.55,3.48,2.57,.79],[-8.5,-7.9,3.2,2.55,.9]],
    landmark:{x:-1.26,y:8.60,kind:'mill',solid:.72},
    rock:['#3c4746','#53605a','#738577','#a09e83'],
    trails:[
      [[-12.5,.55],[-7.1,1.55],[-4,.81],[0,.55],[4.7,.35],[8.6,.68],[12.5,.55]],
      [[-7.1,1.55],[-6.4,4.35],[-5.7,6.6],[-7.4,9.3],[-7.4,12.5]],
      [[-5.7,6.6],[-3.5,7.55],[-1.08,6.67],[.25,7.4],[1.55,10.7],[1.55,12.5]]
    ]
  },
  sanctum:{
    sky:['#856759','#493a46','#151b29'],haze:'#d39e81',ink:'#c9acaa',weather:'ash',
    relief:[[-1.70,-9.52,4.0,2.72,1.52],[7.65,8.6,3.68,2.87,.96]],
    landmark:{x:-1.70,y:-9.52,kind:'dial',solid:.66},
    rock:['#403541','#584b53','#7b6e6c','#a49380'],
    trails:[
      [[-12.5,.55],[-9.35,.90],[-7.15,1.7],[-4.0,1.1],[0.2,.1],[4.7,.15],[8.45,.3]],
      [[-.8,12.5],[-.65,8.2],[-1.4,4],[.2,.1],[-.6,-2.5],[-1.74,-5.3],[-1.7,-8.7]]
    ]
  },
  archive:{
    sky:['#61766a','#2c4441','#131f2e'],haze:'#a8b99a',ink:'#a7c7a6',weather:'water',
    relief:[[-6.8,3.0,3.35,2.74,.64],[6.9,-8.3,3.05,2.42,.97]],
    landmark:{x:-6.55,y:2.2,kind:'cloister',solid:.58},
    rock:['#344446','#4d5f56','#6e7c68','#a19f82'],
    trails:[
      [[1.55,-12.5],[1.62,-8.5],[1.28,-4.24],[1.65,.46],[4.85,.54],[8.7,.7],[12.5,.55]],
      [[-12.5,5.8],[-9.1,5.82],[-6.35,3.85],[-3.93,2.74],[-1.2,1.84],[1.65,.46]],
      [[-6.35,3.85],[-7.13,7.85],[-6.85,12.5]]
    ]
  },
  gorge:{
    sky:['#6d656b','#373b51','#161d32'],haze:'#b1bac8',ink:'#b3c2c7',weather:'mist',
    relief:[[-6.54,-9.1,3.60,3.28,1.63],[8.85,3.75,3.66,3.10,1.08]],
    landmark:{x:-6.48,y:-9.85,kind:'organ',solid:.52},
    rock:['#3d3a48','#565161','#77717d','#97939b'],
    trails:[
      [[-12.5,-3.4],[-8.7,-3.4],[-4.4,-3.45],[0,-3.4],[5.3,-3.4],[12.5,-3.4]],
      [[-8.7,-3.4],[-7.24,-5.26],[-6.30,-7.67],[-6.56,-9.1]],
      [[4.64,-3.4],[5.3,-6.29],[6.25,-7.9],[5.3,-10.7],[3.85,-12.5]],
      [[-8.7,-1.9],[-6.3,1.7],[-5.5,5.7],[-4.8,6.4]]
    ]
  },
  aurora:{
    sky:['#4b7c82','#234754','#14213b'],haze:'#a8e7d8',ink:'#b8e4de',weather:'snow',
    relief:[[-1.82,-10.3,3.79,2.65,1.51],[-7.75,5.45,3.45,2.89,1.02]],
    landmark:{x:-1.74,y:-10.44,kind:'cairn',solid:.45},
    rock:['#394e5a','#536e76','#87a19f','#bed0c4'],
    trails:[
      [[-12.5,-3.4],[-8.8,-3.4],[-5.3,-3.4],[0,-3.4],[3.75,-3.4],[9.4,-3.4]],
      [[-5.3,-3.4],[-3.85,-6.5],[-.90,-8.35],[-1.74,-10.3]],
      [[3.75,-3.4],[4.55,.58],[4.18,4.54],[4.5,8.6],[4.3,12.5]]
    ]
  },
  roots:{
    sky:['#626454','#303b37','#11191e'],haze:'#bcc593',ink:'#b6cba3',weather:'spores',
    relief:[[-1.58,2.18,3.46,2.85,.94],[7.22,-7.6,3.8,2.76,1.41]],
    landmark:{x:-1.48,y:2.72,kind:'roots',solid:.57},
    rock:['#3d3932','#555846','#777754','#989276'],
    trails:[
      [[-4.25,-12.5],[-4.25,-9.6],[-6.10,-6.85],[-4.72,-2.9],[-1.15,1.05],[-1.48,2.72]],
      [[-1.15,1.05],[1.3,3.65],[2.55,7.85],[5.9,9.73],[7.1,12.5]],
      [[-4.72,-2.9],[-6.4,-1.2],[-7.65,.85]]
    ]
  }
};

export function reliefHeight(region,x,y){
  let height=0;
  for(const [u,v,rx,ry,peak] of landscapes[region].relief){
    const dx=(x-u)/rx,dy=(y-v)/ry;
    const squareDistance=dx*dx+dy*dy;
    if(squareDistance>1.32) continue;
    const curve=hillRadius(Math.atan2(dy,dx));
    const falloff=Math.max(0,1-squareDistance/(curve*curve));
    height=Math.max(height,peak*falloff**1.65);
  }
  return height;
}

export function trailCoverage(region,x,y){
  let coverage=0;
  for(const [route,path] of landscapes[region].trails.entries()){
    for(let i=1;i<path.length;i++){
      const [ax,ay]=path[i-1],[bx,by]=path[i];
      const dx=bx-ax,dy=by-ay;
      const t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
      const distance=Math.hypot(x-ax-t*dx,y-ay-t*dy);
      const width=(route===0?.85:.57)+Math.sin(x*1.3+y*1.1)*.14;
      coverage=Math.max(coverage,clamp((width-distance)/.46,0,1));
    }
  }
  return coverage;
}
