import { mapRadius } from "../config/data.js";
import { clamp } from "../core/math.js";
import { trailCoverage } from "./landscape.js";
import { caveDepth } from "./cave.js";

const surfacePalettes={
  meadow:[[38,53,43],[85,106,65],[128,108,76],[29,68,70]],
  ford:[[42,58,50],[79,98,73],[122,108,77],[19,60,78]],
  sanctum:[[48,40,52],[87,73,81],[116,97,86],[23,47,65]],
  archive:[[33,50,48],[73,96,79],[107,102,77],[21,66,74]],
  gorge:[[40,45,53],[77,78,78],[118,103,87],[24,56,71]],
  aurora:[[40,63,79],[99,127,129],[139,155,147],[22,76,88]],
  roots:[[32,42,37],[69,89,61],[105,100,72],[18,57,51]],
  casino:[[35,29,44],[62,50,73],[114,86,111],[36,54,60]],
  kessel:[[63,55,52],[108,97,82],[147,127,104],[36,54,60]],
  slag:[[54,38,43],[98,60,55],[135,93,69],[44,52,61]],
  heart:[[39,33,51],[76,54,80],[104,76,87],[36,54,60]],
  cistern:[[28,48,57],[65,96,93],[99,114,103],[13,66,82]],
  sluiceworks:[[25,43,59],[52,77,85],[98,108,99],[13,59,80]],
  ashenwatch:[[38,38,44],[75,68,61],[115,99,77],[19,43,48]],
  webwood:[[16,17,21],[30,31,35],[48,45,47],[12,24,28]],
  trophyhall:[[42,33,45],[78,60,74],[113,88,91],[36,54,60]],
  depthRoots:[[34,31,36],[56,52,58],[78,72,76],[23,31,44]],
  depthFungi:[[28,34,37],[48,58,60],[72,84,84],[20,44,55]],
  depthBones:[[38,31,29],[62,52,47],[92,78,68],[27,28,41]],
  depthGrubs:[[40,25,27],[66,40,40],[94,58,52],[23,27,42]]
};
const coarseSurface=globalThis.matchMedia?.('(pointer: coarse)');
const fieldResolution=5;
const diameter=mapRadius*2;

export function scenicHash(x,y){
  let n=Math.imul(x,374761393)+Math.imul(y,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
}

const mix=(from,to,amount)=>from+(to-from)*amount;
function eased(v){return v*v*(3-2*v);}

function surfaceNoise(x,y){
  const u=Math.floor(x),v=Math.floor(y);
  const a=eased(x-u),b=eased(y-v);
  return mix(mix(scenicHash(u,v),scenicHash(u+1,v),a),
    mix(scenicHash(u,v+1),scenicHash(u+1,v+1),a),b);
}

export class TerrainSurface {
  constructor(game){
    this.game=game;
    this.atlases=new Map();
    this.pixelsPerUnit=coarseSurface?.matches?24:34;
    this.mask=document.createElement('canvas');
    this.mask.width=this.mask.height=diameter*3;
    this.maskContext=this.mask.getContext('2d');
    this.coverage=this.maskContext.createImageData(this.mask.width,this.mask.height);
    this.composite=document.createElement('canvas');
    this.composite.width=this.composite.height=diameter*this.pixelsPerUnit;
    this.compositeContext=this.composite.getContext('2d');
  }

  water(x,y,region=this.game.area().id){
    const {game}=this;
    return game.world.floodwater(x,y,region) ||
      ((region==='ford' || region==='sanctum') &&
       Math.hypot((x-4.1)/2.5,(y+5.25)/1.52)<1 && !game.world.causeway(x,y,region));
  }

  path(x,y){
    const {game}=this;
    const region=game.area().id;
    const plaza=region==='kessel'?clamp((3.45-Math.hypot(x*.66,y+.35))*.50,0,.92):0;
    const trail=Math.max(plaza,trailCoverage(region,x,y));
    return game.world.causeway(x,y)?Math.max(.69,trail):trail;
  }

  build(key){
    const area=this.game.area().id;
    const palette=surfacePalettes[area];
    const {pixelsPerUnit}=this;
    const resolution=diameter*pixelsPerUnit;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=resolution;
    const ctx=canvas.getContext('2d');
    const data=ctx.createImageData(resolution,resolution);
    const fieldSize=diameter*fieldResolution+1;
    const water=new Float32Array(fieldSize*fieldSize);
    const paths=new Float32Array(fieldSize*fieldSize);
    const depthArea=this.game.area();
    const cave=depthArea.depth?new Float32Array(fieldSize*fieldSize):null;
    const ember=depthArea.depth?(depthArea.depthLevel??0)/3:0;
    for(let j=0;j<fieldSize;j++){
      for(let i=0;i<fieldSize;i++){
        const x=i/fieldResolution-mapRadius,y=j/fieldResolution-mapRadius;
        water[j*fieldSize+i]=this.water(x,y)?1:0;
        paths[j*fieldSize+i]=this.path(x,y);
        if(cave) cave[j*fieldSize+i]=caveDepth(area,x,y);
      }
    }
    for(let j=0;j<resolution;j++){
      const y=j/pixelsPerUnit-mapRadius;
      const v=j/pixelsPerUnit*fieldResolution;
      const row=Math.floor(v),t=v-row;
      for(let i=0;i<resolution;i++){
        const x=i/pixelsPerUnit-mapRadius;
        const u=i/pixelsPerUnit*fieldResolution;
        const col=Math.floor(u),s=u-col;
        const k=row*fieldSize+col;
        const sample=map=>mix(mix(map[k],map[k+1],s),mix(map[k+fieldSize],map[k+fieldSize+1],s),t);
        const moist=sample(water),trail=sample(paths);
        const patches=surfaceNoise(x*.48+17,y*.48-24);
        const grains=surfaceNoise(x*3.1,y*3.1);
        const speck=scenicHash(i,j);
        const moss=clamp(patches*.99+grains*.29-.13,0,1);
        const grainLine=area==='sanctum'||area==='gorge'||area==='roots'?
          Math.sin((x*.55+y)*11+patches*3):Math.sin((x+y*.52)*8.5+grains*3.8);
        const vein=grainLine*(1.9+grains*2.7);
        const grit=(speck-.5)*(moist>.6?5:13)+(grains-.5)*18+vein;
        const shore=Math.sin(moist*Math.PI)*(6+grains*9);
        const paving=(area==='kessel' || area==='casino') && trail>.37;
        const mortar=paving && (Math.abs((y+.17)% .36)<.026 ||
          Math.abs((x+Math.floor(y/.36)*.19)% .53)<.022)?trail*14:0;
        const shimmer=moist*(Math.sin(y*13+x*4+grains*4)*3+patches*13);
        const offset=(j*resolution+i)*4;
        for(let channel=0;channel<3;channel++){
          const earth=mix(palette[0][channel],palette[1][channel],moss);
          const track=mix(earth,palette[2][channel],trail*(.74+grains*.26));
          data.data[offset+channel]=mix(track,palette[3][channel],moist)+grit+shore+shimmer-mortar;
        }
        if(cave){
          const inside=sample(cave);
          const sx=x*1.25+Math.sin(y*1.7)*.3,sy=y*1.25+Math.sin(x*1.3)*.3;
          const seam=Math.min(Math.abs(sx-Math.round(sx)),Math.abs(sy+Math.floor(sx)*.5-Math.round(sy+Math.floor(sx)*.5)));
          const slab=seam<.035?-22:seam<.06?-9:(scenicHash(Math.floor(sx),Math.floor(sy+Math.floor(sx)*.5))-.5)*14;
          const rift=Math.abs(surfaceNoise(x*.7+40,y*.7-12)-.5);
          const glow=rift<.012+ember*.012?(1-rift/(.012+ember*.012))*(.25+ember*.75):0;
          const shade=clamp(1+inside*3.6,0,1);
          data.data[offset]=(data.data[offset]+slab)*shade+glow*190*shade;
          data.data[offset+1]=(data.data[offset+1]+slab)*shade+glow*62*shade;
          data.data[offset+2]=(data.data[offset+2]+slab)*shade+glow*24*shade;
        }
        data.data[offset+3]=255;
      }
    }
    ctx.putImageData(data,0,0);
    if(this.atlases.size>=5) this.atlases.delete(this.atlases.keys().next().value);
    canvas.pixels=data.data;
    this.atlases.set(key,canvas);
    return canvas;
  }

  draw(){
    const {game}=this;
    const {sceneRenderer:r}=game;
    const area=game.area().id;
    const key=area==='ford' && game.world.fordDrained()?'ford-drained':area;
    const atlas=this.atlases.get(key)||this.build(key);
    this.current=atlas;
    const reveal=r.worldReveal;
    const last=this.lastMask;
    if(!reveal.full && (!last||last.key!==key||Math.hypot(reveal.x-last.x,reveal.y-last.y)>.07||
      Math.hypot(reveal.dx-last.dx,reveal.dy-last.dy)>.04)){
      const size=this.mask.width;
      const {data}=this.coverage;
      for(let y=0;y<size;y++){
        for(let x=0;x<size;x++){
          const alpha=reveal.visibility((x+.5)/3-mapRadius,(y+.5)/3-mapRadius);
          data[(y*size+x)*4+3]=Math.round(alpha*255);
        }
      }
      this.maskContext.putImageData(this.coverage,0,0);
      const {compositeContext:ctx}=this;
      ctx.globalCompositeOperation='copy';
      ctx.drawImage(atlas,0,0);
      ctx.globalCompositeOperation='destination-in';
      ctx.drawImage(this.mask,0,0,atlas.width,atlas.height);
      this.lastMask={key,x:reveal.x,y:reveal.y,dx:reveal.dx,dy:reveal.dy};
    }
    const [ox,oy]=r.project(0,0);
    const [xx,xy]=r.project(1,0),[yx,yy]=r.project(0,1);
    const matrix=[xx-ox,xy-oy,yx-ox,yy-oy,ox,oy];
    const texture=reveal.full?atlas:this.composite;
    if(r.nativeGround){
      r.nativeGround.terrain=[texture,matrix,-mapRadius,-mapRadius,diameter,diameter];
      r.nativeGround.terrainRevision=reveal.full?atlas:this.lastMask;
      return;
    }
    const {ctx}=r;
    ctx.save();
    ctx.transform(...matrix);
    ctx.drawImage(texture,-mapRadius,-mapRadius,diameter,diameter);
    ctx.restore();
  }
}
