import { terrainMarks } from "../world/landscape.js";
import { clamp } from "../core/math.js";
import { mapRadius } from "../config/data.js";

const tones=' .,:;+ox%#@';
const textCode='0123456789ABCDEF{}[]<>/+=';
const glyphsBelow='.,:;_-';
const glyphsMid='01[]{}x+=;:$';
const glyphsAbove='ABCDEF%#80@W';
const codeFragments=[
  '<?php $hp -= $dmg;', 'fn step($dt) => $x;', '$tile["height"] ?? 0',
  'const pos = {x, y};', 'if (hp <= 0) break;', 'let v = dx * dt;',
  'SELECT hp FROM actor;', 'UPDATE tile SET z=1;', 'def move(dx, dy):',
  'for p in particles:', 'fn sample(x: f32)', '0xFF & (flags >> 2)'
];
const maskWidth=6,maskHeight=9;
const codeBackground='#070d12';
const codeFont='"JetBrains Mono Variable", monospace';

const characters=[...new Set(tones+textCode+glyphsBelow+glyphsMid+glyphsAbove+
  codeFragments.join('')+Object.values(terrainMarks).join('')+'|/\\Yv~_()-*')];
const characterIndex=new Map(characters.map((char,i)=>[char,i]));
function buildGlyphMasks(font){
  const canvas=document.createElement('canvas');
  canvas.width=characters.length*maskWidth;
  canvas.height=maskHeight;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.font='600 9px '+font;
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  characters.forEach((char,column)=>ctx.fillText(char,(column+.5)*maskWidth,maskHeight*.53));
  const mask=ctx.getImageData(0,0,canvas.width,maskHeight).data;
  return characters.map((char,column)=>{
    const ink=[];
    for(let y=0;y<maskHeight;y++){
      for(let x=0;x<maskWidth;x++){
        const alpha=mask[(y*canvas.width+column*maskWidth+x)*4+3];
        if(alpha>18) ink.push([x,y,alpha]);
      }
    }
    return ink;
  });
}
let glyphMasks=buildGlyphMasks('monospace');

export async function loadGlyphFont(){
  const loaded=await document.fonts?.load('600 9px "JetBrains Mono Variable"');
  if(loaded?.length) glyphMasks=buildGlyphMasks(codeFont);
}

export class GlyphRenderer {
  constructor(game){
    this.game=game;
    this.samples=document.createElement('canvas');
    this.sampler=this.samples.getContext('2d',{willReadFrequently:true});
    this.shrink=document.createElement('canvas');
    this.shrinkContext=this.shrink.getContext('2d',{willReadFrequently:false});
    this.captured={scene:null,terrain:null};
    this.pending={scene:false,terrain:false};
    this.aligned={scene:null,terrain:null};
    this.deferred=false;
    this.glyphLayer=document.createElement('canvas');
    this.layerContext=this.glyphLayer.getContext('2d');
    this.surfaceLayer=document.createElement('canvas');
    this.surfaceContext=this.surfaceLayer.getContext('2d');
    this.surfaceStrength=0;
    this.glyphBudget=1;
  }

  resize(columns,rows){
    if(this.samples.width===columns && this.samples.height===rows && this.glyphBuffer) return;
    this.samples.width=columns;
    this.samples.height=rows;
    this.glyphLayer.width=columns*maskWidth;
    this.glyphLayer.height=rows*maskHeight;
    this.glyphBuffer=this.layerContext.createImageData(this.glyphLayer.width,this.glyphLayer.height);
    this.glyphPixels=new Uint32Array(this.glyphBuffer.data.buffer);
    this.luminance=new Float32Array(columns*rows);
    this.actorInk=new Uint8Array(columns*rows);
  }

  prepareScene(){
    const {game}=this;
    const r=game.sceneRenderer;
    const {width,height}=r;
    this.grid=null;
    this.terrainPixels=null;
    if(width<1||height<1) return;
    const detail=r.reveal();
    const phase=clamp((detail-.12)/.77,0,1);
    const blend=phase*phase*(3-2*phase);
    const cellWidth=(Math.max(4.5,width/200)+detail*(width<640?3.9:4.7))*this.glyphBudget;
    const cellHeight=cellWidth*1.52;
    const columns=Math.ceil(width/cellWidth)+1,rows=Math.ceil(height/cellHeight)+1;
    this.resize(columns,rows);

    // Keep the grid attached to the projected world as the camera moves.
    const [anchorX,anchorY]=r.project(0,0);
    const colOffset=Math.ceil(anchorX/cellWidth),rowOffset=Math.ceil(anchorY/cellHeight);
    const x0=anchorX-colOffset*cellWidth,y0=anchorY-rowOffset*cellHeight;
    this.grid={columns,rows,blend,cellWidth,cellHeight,colOffset,rowOffset,x0,y0};
    this.actorInk.fill(0);
    if(blend>.24) this.terrainPixels=this.sampleScene('terrain');
  }

  markActor(actor,height,radius){
    const grid=this.grid;
    if(!grid || grid.blend<.35) return;
    const r=this.game.sceneRenderer;
    const {x0,y0,columns,rows,cellWidth,cellHeight}=grid;
    const [x,y]=r.project(actor.x,actor.y,(actor.elevation??0)+height*.54);
    const rx=r.scale*radius+cellWidth,ry=r.scale*height*.71+cellHeight*.5;
    const left=Math.max(0,Math.floor((x-rx-x0)/cellWidth));
    const right=Math.min(columns-1,Math.floor((x+rx-x0)/cellWidth));
    const top=Math.max(0,Math.floor((y-ry-y0)/cellHeight));
    const bottom=Math.min(rows-1,Math.floor((y+ry-y0)/cellHeight));
    for(let row=top;row<=bottom;row++){
      const v=(y0+(row+.5)*cellHeight-y)/ry;
      for(let col=left;col<=right;col++){
        const u=(x0+(col+.5)*cellWidth-x)/rx;
        if(u*u+v*v>1) continue;
        const index=row*columns+col;
        this.actorInk[index]=Math.max(this.actorInk[index],actor===this.game.player?2:1);
      }
    }
  }

  sampleGround(){
    const {columns,rows,x0,y0,cellWidth,cellHeight}=this.grid;
    const r=this.game.sceneRenderer;
    const atlas=r.surface?.current;
    if(!atlas?.pixels) return null;
    const size=atlas.width,unit=size/(mapRadius*2);
    const length=columns*rows*4;
    if(!this.groundSample || this.groundSample.length!==length) this.groundSample=new Uint8ClampedArray(length);
    const out=this.groundSample,source=atlas.pixels;
    const across=r.scale*.866,down=r.scale*.46;
    const lift=(r.cameraLift??0)*r.scale;
    for(let row=0;row<rows;row++){
      const sy=y0+(row+.5)*cellHeight;
      const b=(sy-r.height*.52-lift)/down;
      for(let col=0;col<columns;col++){
        const a=(x0+(col+.5)*cellWidth-r.width/2)/across;
        const x=(a+b)/2+r.camera[0],y=(b-a)/2+r.camera[1];
        const px=Math.floor((x+mapRadius)*unit),py=Math.floor((y+mapRadius)*unit);
        const o=(row*columns+col)*4;
        if(px<0||py<0||px>=size||py>=size){out[o+3]=0;continue;}
        const s=(py*size+px)*4;
        const seen=r.worldReveal.visibility(x,y);
        out[o]=source[s];out[o+1]=source[s+1];out[o+2]=source[s+2];out[o+3]=Math.round(source[s+3]*seen);
      }
    }
    return out;
  }

  sampleScene(kind='scene'){
    const {columns,rows,x0,y0,cellWidth,cellHeight,colOffset,rowOffset}=this.grid;
    const r=this.game.sceneRenderer;
    if(kind==='scene' && this.grid.blend<.05){
      const ground=this.sampleGround();
      if(ground) return ground;
    }
    const stored=this.captured[kind];
    const area=this.game.area().id;
    this.frame=(this.frame??0)+(kind==='scene'?1:0);
    const fits=stored && stored.area===area && this.frame-stored.frame<5 && stored.columns===columns && stored.rows===rows &&
      Math.abs(stored.cellWidth-cellWidth)<.001 && Math.abs(stored.colOffset-colOffset)<columns*.2 && Math.abs(stored.rowOffset-rowOffset)<rows*.2;
    if(!this.deferred || !fits){
      if(this.shrink.width!==columns || this.shrink.height!==rows){
        this.shrink.width=columns;
        this.shrink.height=rows;
      }
      this.shrinkContext.clearRect(0,0,columns,rows);
      this.shrinkContext.drawImage(r.scene,-x0/cellWidth,-y0/cellHeight,r.width/cellWidth,r.height/cellHeight);
      const data=this.shrinkContext.getImageData(0,0,columns,rows).data;
      this.captured[kind]={data,columns,rows,cellWidth,colOffset,rowOffset,area,frame:this.frame};
      return data;
    }
    if(!this.pending[kind]){
      if(this.shrink.width!==columns || this.shrink.height!==rows){
        this.shrink.width=columns;
        this.shrink.height=rows;
      }
      this.shrinkContext.clearRect(0,0,columns,rows);
      this.shrinkContext.drawImage(r.scene,-x0/cellWidth,-y0/cellHeight,r.width/cellWidth,r.height/cellHeight);
      this.pending[kind]=true;
      const meta={columns,rows,cellWidth,colOffset,rowOffset,area,frame:this.frame};
      createImageBitmap(this.shrink).then(bitmap=>{
        if(this.samples.width!==meta.columns || this.samples.height!==meta.rows){
          this.samples.width=meta.columns;
          this.samples.height=meta.rows;
        }
        this.sampler.clearRect(0,0,meta.columns,meta.rows);
        this.sampler.drawImage(bitmap,0,0);
        bitmap.close?.();
        this.captured[kind]={...meta,data:this.sampler.getImageData(0,0,meta.columns,meta.rows).data};
      },()=>{this.deferred=false;}).finally(()=>{this.pending[kind]=false;});
    }
    const shiftX=stored.colOffset-colOffset,shiftY=stored.rowOffset-rowOffset;
    if(!shiftX && !shiftY) return stored.data;
    let target=this.aligned[kind];
    if(!target || target.length!==stored.data.length) target=this.aligned[kind]=new Uint8ClampedArray(stored.data.length);
    for(let row=0;row<rows;row++){
      const source=Math.min(rows-1,Math.max(0,row+shiftY))*columns;
      for(let col=0;col<columns;col++){
        const from=(source+Math.min(columns-1,Math.max(0,col+shiftX)))*4,to=(row*columns+col)*4;
        target[to]=stored.data[from];
        target[to+1]=stored.data[from+1];
        target[to+2]=stored.data[from+2];
        target[to+3]=stored.data[from+3];
      }
    }
    return target;
  }

  startSurfaceInk(){
    const r=this.game.sceneRenderer;
    this.surfaceStrength=clamp((r.reveal()-.43)/.48,0,1);
    this.surfaceFaces=0;
    if(!this.surfaceStrength) return;
    const width=Math.ceil(r.width),height=Math.ceil(r.height);
    if(this.surfaceLayer.width!==width || this.surfaceLayer.height!==height){
      this.surfaceLayer.width=width;
      this.surfaceLayer.height=height;
    }
    this.surfaceContext.clearRect(0,0,width,height);
  }

  surfacePath(points){
    const {surfaceContext:ctx,surfaceLayer}=this;
    if(!points.some(([x,y])=>x>-140 && x<surfaceLayer.width+140 && y>-140 && y<surfaceLayer.height+140)) return false;
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();
    return true;
  }

  occludeInk(points){
    if(!this.surfaceStrength || !this.surfaceFaces || !this.surfacePath(points)) return;
    const ctx=this.surfaceContext;
    ctx.globalCompositeOperation='destination-out';
    ctx.globalAlpha=this.game.sceneRenderer.ctx.globalAlpha;
    ctx.fill();
    ctx.globalCompositeOperation='source-over';
    ctx.globalAlpha=1;
  }

  stampInk(points,seed,material){
    if(!this.surfaceStrength || this.surfaceFaces>=155 || points.length<3) return;
    const [a,b]=points,c=points[2],d=points.at(-1);
    const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
    const width=Math.max(length(a,b),length(d,c)),height=Math.max(length(a,d),length(b,c));
    const area=Math.abs(points.reduce((sum,p,i)=>{
      const q=points[(i+1)%points.length];
      return sum+p[0]*q[1]-q[0]*p[1];
    },0))*.5;
    if(area<45 || width<8 || height<6 || !this.surfacePath(points)) return;
    this.surfaceFaces++;
    const ctx=this.surfaceContext,r=this.game.sceneRenderer;
    const size=clamp(r.scale*.083,5,12);
    const rows=Math.max(1,Math.min(4,Math.floor(height/(size*1.17))));
    const cols=Math.max(1,Math.min(9,Math.floor(width/(size*.83))));
    const offset=Math.abs(Math.trunc(seed))%codeFragments.length;
    ctx.save();
    ctx.clip();
    ctx.globalAlpha=r.ctx.globalAlpha*this.surfaceStrength*(material==='stone'?.67:.88);
    ctx.fillStyle=material==='stone'?'#d8d1b3':'#fff0c8';
    ctx.font='600 '+size+'px '+codeFont;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    for(let row=0;row<rows;row++){
      const v=(row+.52)/rows;
      const left=[a[0]+(d[0]-a[0])*v,a[1]+(d[1]-a[1])*v];
      const right=[b[0]+(c[0]-b[0])*v,b[1]+(c[1]-b[1])*v];
      let angle=Math.atan2(right[1]-left[1],right[0]-left[0]);
      if(Math.cos(angle)<0) angle+=Math.PI;
      const code=codeFragments[(offset+row)%codeFragments.length].replaceAll(' ',';');
      for(let col=0;col<cols;col++){
        const u=(col+.53)/cols;
        const x=left[0]+(right[0]-left[0])*u,y=left[1]+(right[1]-left[1])*u;
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(angle);
        ctx.fillText(code[(col+offset)%code.length],0,0);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  finishSurfaceInk(){
    if(this.surfaceStrength && this.surfaceFaces)
      this.game.sceneRenderer.ctx.drawImage(this.surfaceLayer,0,0);
  }

  renderGlyphs(asTexture=false){
    if(!this.grid) return;
    const {game}=this;
    const {ctx,width,height}=game.sceneRenderer;
    const {columns,rows,blend,cellWidth,cellHeight,colOffset,rowOffset,x0,y0}=this.grid;
    const present=(x,y)=>{
      const width=columns*cellWidth,height=rows*cellHeight;
      if(asTexture) return {canvas:this.glyphLayer,x,y,width,height,revision:this.glyphRevision};
      ctx.drawImage(this.glyphLayer,x,y,width,height);
    };
    const kept=this.kept;
    this.glyphTick=(this.glyphTick??0)+1;
    const slow=(game.sceneRenderer.frameCost??0)>9;
    if(blend<.05 && kept && this.glyphTick%(slow?3:2) && kept.columns===columns && kept.rows===rows &&
       Math.abs(kept.cellWidth-cellWidth)<.001 && Math.abs(kept.colOffset-colOffset)<3 && Math.abs(kept.rowOffset-rowOffset)<3){
      return present(x0+(colOffset-kept.colOffset)*cellWidth,y0+(rowOffset-kept.rowOffset)*cellHeight);
    }
    this.kept={columns,rows,cellWidth,colOffset,rowOffset};
    const pixels=this.sampleScene();
    const terrain=this.terrainPixels;
    const light=this.luminance;
    for(let i=0;i<light.length;i++){
      const p=i*4;
      light[i]=(pixels[p]*3+pixels[p+1]*6+pixels[p+2])*.1*pixels[p+3]/255;
    }

    this.glyphPixels.fill(0);
    const stride=this.glyphLayer.width;
    const regional=terrainMarks[game.area().id];
    const tick=Math.floor(game.time*4);
    for(let row=0;row<rows;row++){
      const wy=row-rowOffset;
      for(let col=0;col<columns;col++){
        const i=row*columns+col,p=i*4;
        const level=light[i];
        if(level<21-blend*6) continue;
        const dx=light[i+(col+1<columns?1:0)]-light[i-(col>0?1:0)];
        const dy=light[i+(row+1<rows?columns:0)]-light[i-(row>0?columns:0)];
        const edge=clamp((Math.abs(dx)+Math.abs(dy))/64,0,1);
        const red=pixels[p],green=pixels[p+1],blue=pixels[p+2];
        const change=terrain?Math.abs(red-terrain[p])+Math.abs(green-terrain[p+1])+Math.abs(blue-terrain[p+2]):0;
        const volume=clamp((change-30)/91,0,1);
        const actor=this.actorInk[i];
        const outline=actor?clamp((change-24)/70,0,1)*clamp((blend-.35)/.48,0,1):0;
        const wx=col-colOffset;
        const seed=(Math.imul(wx,97)^Math.imul(wy,257))>>>0;
        const living=green>red*1.12 && green>blue*1.08;
        const water=blue>green*1.08 && green>red*1.18;
        if(blend<.19 && edge<.2 && level<100 && seed%8>1+(water?1:0)) continue;
        if(blend>.7 && volume<.13 && level<51 && edge<.20 && seed%3===0) continue;
        const tone=clamp((level-23)/133,0,1);
        const foliageOrWater=living||water;
        const ambient=.038+tone*.13+(foliageOrWater?.039:0);
        const opacity=clamp((ambient+edge*.43)*(1-blend)+(.39+tone*.48+edge*.18+volume*.34)*blend+
          outline*.29-(actor && volume<.16 && blend>.70?.18:0),0,1);
        let char=tones[1+Math.round(tone*(tones.length-2))];
        if(blend>.24){
          if(outline>.34 && edge>.34) char='[]<>|/\\'[seed%7];
          else if(edge>.49 && seed%3){
            const ax=Math.abs(dx),ay=Math.abs(dy);
            const contour=ax>ay*1.65?'|[]':ay>ax*1.65?'-_=':dx*dy>0?'/<':'\\>';
            char=contour[seed%contour.length];
          }else if(level<42 || (level<77 && volume<.19 && edge<.32)){
            char=glyphsBelow[seed%glyphsBelow.length];
          }else if(level>122){
            char=glyphsAbove[seed%glyphsAbove.length];
          }else if(water && seed%4===0){
            const flow='~_()/-';
            char=flow[(seed+tick)%flow.length];
          }else if(living && seed%4===0){
            const leaves='|/\\Yv';
            char=leaves[seed%leaves.length];
          }else{
            const line=codeFragments[(Math.abs(wy*7+Math.floor(wx/18)*3))%codeFragments.length];
            char=line[((wx%line.length)+line.length)%line.length];
            if(char===' ') char=glyphsMid[seed%glyphsMid.length];
          }
        }else if(seed%5<2){
          char=regional[(seed+(water?tick:0))%regional.length];
        }else if(edge>.24 || seed%5===3){
          char=textCode[seed%textCode.length];
        }

        const ink=glyphMasks[characterIndex.get(char)];
        if(!ink?.length) continue;
        const gain=(1.34+blend*(volume*.58-.04))*(1+edge*.22)+outline*.33;
        const lift=7+blend*(8+volume*18)+outline*(actor===2?47:35);
        const color=clamp(Math.round(red*gain+lift),0,255)|
          (clamp(Math.round(green*gain+lift),0,255)<<8)|
          (clamp(Math.round(blue*gain+lift),0,255)<<16);
        const start=row*maskHeight*stride+col*maskWidth;
        for(const [x,y,alpha] of ink){
          this.glyphPixels[start+y*stride+x]=color|(Math.round(alpha*opacity)<<24);
        }
      }
    }

    // At full conversion the gaps are empty space, so the former surfaces cannot show through.
    if(blend>0){
      ctx.globalAlpha=blend;
      ctx.fillStyle=codeBackground;
      ctx.fillRect(0,0,width,height);
    }
    ctx.globalAlpha=1;
    this.layerContext.putImageData(this.glyphBuffer,0,0);
    this.glyphRevision=(this.glyphRevision??0)+1;
    return present(x0,y0);
  }
}
