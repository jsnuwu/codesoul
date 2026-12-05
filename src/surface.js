import { mapRadius } from "./data.js";
import { clamp } from "./math.js";

const surfacePalettes={
  meadow:[[43,49,39],[74,87,56],[96,81,62],[31,55,61]],
  ford:[[42,51,48],[58,75,60],[88,79,63],[19,48,60]],
  sanctum:[[48,43,51],[64,59,61],[90,75,78],[27,38,53]],
  archive:[[40,49,47],[60,74,60],[85,83,67],[22,49,60]],
  gorge:[[43,40,47],[63,62,54],[100,77,66],[21,40,53]],
  aurora:[[40,55,64],[70,92,91],[93,105,104],[21,58,66]]
};
const pixelsPerUnit=34;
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
    this.mask=document.createElement('canvas');
    this.mask.width=this.mask.height=diameter*3;
    this.maskContext=this.mask.getContext('2d');
    this.coverage=this.maskContext.createImageData(this.mask.width,this.mask.height);
    this.composite=document.createElement('canvas');
    this.composite.width=this.composite.height=diameter*pixelsPerUnit;
    this.compositeContext=this.composite.getContext('2d');
  }

  water(x,y){
    const {game}=this;
    return game.world.floodwater(x,y) ||
      (!game.area().frontier && game.profile.area!==0 &&
       Math.hypot((x-4.1)/2.5,(y+5.25)/1.52)<1 && !game.world.causeway(x,y));
  }

  path(x,y){
    const {game}=this;
    if(game.world.causeway(x,y)) return true;
    if(game.area().frontier) return false;
    return (Math.abs(x)>4 && Math.abs(y+.45+Math.sin(x*.72)*.32)<.94) ||
      (game.profile.area===0 && x<-6 && Math.abs(y+3.4+Math.sin(x*.45)*.38)<.87) ||
      (game.profile.area===2 && y>3 && Math.abs(x+.8+Math.sin(y*.66)*.37)<1.02);
  }

  build(){
    const area=this.game.area().id;
    const palette=surfacePalettes[area];
    const resolution=diameter*pixelsPerUnit;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=resolution;
    const ctx=canvas.getContext('2d');
    const data=ctx.createImageData(resolution,resolution);
    const fieldSize=diameter*fieldResolution+1;
    const water=new Float32Array(fieldSize*fieldSize);
    const paths=new Float32Array(fieldSize*fieldSize);
    for(let j=0;j<fieldSize;j++){
      for(let i=0;i<fieldSize;i++){
        const x=i/fieldResolution-mapRadius,y=j/fieldResolution-mapRadius;
        water[j*fieldSize+i]=this.water(x,y)?1:0;
        paths[j*fieldSize+i]=this.path(x,y)?1:0;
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
        const moss=clamp(patches*.83+grains*.29-.12,0,1);
        const vein=Math.sin((x+y*.52)*8.5+grains*3.8)*1.8;
        const grit=(speck-.5)*(moist>.6?5:12)+(grains-.5)*16+vein;
        const shore=Math.sin(moist*Math.PI)*9;
        const shimmer=moist*(Math.sin(y*13+x*4+grains*4)*2+patches*10);
        const offset=(j*resolution+i)*4;
        for(let channel=0;channel<3;channel++){
          const earth=mix(palette[0][channel],palette[1][channel],moss);
          const track=mix(earth,palette[2][channel],trail*(.74+grains*.26));
          data.data[offset+channel]=mix(track,palette[3][channel],moist)+grit+shore+shimmer;
        }
        data.data[offset+3]=255;
      }
    }
    ctx.putImageData(data,0,0);
    this.atlases.set(area,canvas);
    return canvas;
  }

  draw(){
    const {game}=this;
    const {sceneRenderer:r}=game;
    const area=game.area().id;
    const atlas=this.atlases.get(area)||this.build();
    const reveal=r.worldReveal;
    const last=this.lastMask;
    if(!last||last.area!==area||Math.hypot(reveal.x-last.x,reveal.y-last.y)>.07||
      Math.hypot(reveal.dx-last.dx,reveal.dy-last.dy)>.04){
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
      this.lastMask={area,x:reveal.x,y:reveal.y,dx:reveal.dx,dy:reveal.dy};
    }
    const [ox,oy]=r.project(0,0);
    const [xx,xy]=r.project(1,0),[yx,yy]=r.project(0,1);
    const {ctx}=r;
    ctx.save();
    ctx.transform(xx-ox,xy-oy,yx-ox,yy-oy,ox,oy);
    ctx.drawImage(this.composite,-mapRadius,-mapRadius,diameter,diameter);
    ctx.restore();
  }
}
