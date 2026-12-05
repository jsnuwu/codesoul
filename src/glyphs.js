import { frontierStyles } from "./frontier.js";
import { clamp } from "./math.js";

const tones = ' .,:;+ox%#@';
const textCode = '0123456789ABCDEF{}[]<>/+=';
const codeFragments = [
  '<?php $hp -= $dmg;', 'fn step($dt) => $x;', '$tile["height"] ?? 0',
  'const pos = {x, y};', 'if (hp <= 0) break;', 'let v = dx * dt;',
  'SELECT hp FROM actor;', 'UPDATE tile SET z=1;', 'def move(dx, dy):',
  'for p in particles:', 'fn sample(x: f32)', '0xFF & (flags >> 2)'
];

const glyphCharacters=[...new Set(tones+textCode+codeFragments.join('')+'|/\\Yv~_()-*')];
const glyphIndices=new Map(glyphCharacters.map((char,index)=>[char,index]));
const glyphHues=[[.86,1,1],[.7,1,.75],[.69,.9,1],[1,.74,.72],[1,.87,.66]];
const atlas=document.createElement('canvas');
const glyphWidth=14,glyphHeight=22;
atlas.width=glyphCharacters.length*glyphWidth;
atlas.height=glyphHues.length*8*glyphHeight;
const atlasContext=atlas.getContext('2d');
atlasContext.font='21px monospace';
atlasContext.textAlign='center';
atlasContext.textBaseline='middle';
for(let hue=0;hue<glyphHues.length;hue++){
  for(let shade=0;shade<8;shade++){
    const level=42+shade*29;
    atlasContext.fillStyle='rgb('+glyphHues[hue].map(channel=>Math.round(channel*level)).join(',')+')';
    const y=(hue*8+shade+.53)*glyphHeight;
    glyphCharacters.forEach((char,index)=>atlasContext.fillText(char,(index+.5)*glyphWidth,y));
  }
}

const maskWidth=6,maskHeight=9;
const maskCanvas=document.createElement('canvas');
maskCanvas.width=glyphCharacters.length*maskWidth;
maskCanvas.height=maskHeight;
const maskContext=maskCanvas.getContext('2d',{willReadFrequently:true});
maskContext.font='9px monospace';
maskContext.textAlign='center';
maskContext.textBaseline='middle';
glyphCharacters.forEach((char,index)=>maskContext.fillText(char,(index+.5)*maskWidth,maskHeight*.53));
const maskData=maskContext.getImageData(0,0,maskCanvas.width,maskHeight).data;
const glyphMasks=glyphCharacters.map((char,column)=>{
  const mask=[];
  for(let y=0;y<maskHeight;y++){
    for(let x=0;x<maskWidth;x++){
      const alpha=maskData[(y*maskCanvas.width+column*maskWidth+x)*4+3];
      if(alpha>18) mask.push([y,x,alpha]);
    }
  }
  return mask;
});
const glyphColors=glyphHues.flatMap(hue=>Array.from({length:8},(_,shade)=>{
  const level=42+shade*29;
  const [r,g,b]=hue.map(channel=>Math.round(channel*level));
  return r|(g<<8)|(b<<16);
}));

export class GlyphRenderer {
  constructor(game) {
    this.game = game;
    this.samples = document.createElement("canvas");
    this.sampler = this.samples.getContext("2d", {willReadFrequently: true});
    this.glyphLayer = document.createElement("canvas");
    this.layerContext = this.glyphLayer.getContext("2d");
    this.glyphBudget = 1;
  }

  stampGlyph(char, hue, shade, x, y, w, h) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const column=glyphIndices.get(char);
    if(column===undefined || char===' ') return;
    sceneRenderer.ctx.drawImage(atlas,column*glyphWidth,(hue*8+shade)*glyphHeight,glyphWidth,glyphHeight,x,y,w,h);
  }

  renderGlyphs() {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const typography = this;
    const detail = sceneRenderer.reveal();
    const blend = detail*detail*(3-2*detail);
    const cellWidth = (Math.max(5,sceneRenderer.width/183) + blend*9)*typography.glyphBudget;
    const cellHeight = cellWidth*1.52;
    const columns = Math.max(1,Math.floor(sceneRenderer.width/cellWidth));
    const rows = Math.max(1,Math.floor(sceneRenderer.height/cellHeight));
    if(typography.samples.width!==columns || typography.samples.height!==rows){
      typography.samples.width=columns;
      typography.samples.height=rows;
      typography.glyphLayer.width=columns*maskWidth;
      typography.glyphLayer.height=rows*maskHeight;
      typography.glyphBuffer=typography.layerContext.createImageData(typography.glyphLayer.width,typography.glyphLayer.height);
      typography.glyphPixels=new Uint32Array(typography.glyphBuffer.data.buffer);
    }
    typography.glyphPixels.fill(0);
    typography.sampler.drawImage(sceneRenderer.scene,0,0,columns,rows);
    const pixels=typography.sampler.getImageData(0,0,columns,rows).data;
    sceneRenderer.ctx.fillStyle='#05080b';
    sceneRenderer.ctx.globalAlpha=blend*.67;
    sceneRenderer.ctx.fillRect(0,0,sceneRenderer.width,sceneRenderer.height);
    const stride=typography.glyphLayer.width;
    const regional=frontierStyles[game.area().id]?.marks;
    const tick=Math.floor(game.time*(3+blend*3));
    for(let row=0;row<rows;row++){
      for(let col=0;col<columns;col++){
        const index=(row*columns+col)*4;
        const r=pixels[index],g=pixels[index+1],b=pixels[index+2];
        const light=(r*3+g*6+b)/10;
        if(light<24-8*blend) continue;
        const left=index-(col>0?4:0);
        const above=index-(row>0?columns*4:0);
        const edge=clamp(Math.max(
          Math.abs(r-pixels[left])+Math.abs(g-pixels[left+1])+Math.abs(b-pixels[left+2]),
          Math.abs(r-pixels[above])+Math.abs(g-pixels[above+1])+Math.abs(b-pixels[above+2])
        )/105,0,1)*clamp((light-31)/65,0,1);
        const living=g>r*1.10 && g>b*1.07;
        const water=b>g*1.065 && g>r*1.16;
        const material=living?'|/\\Yv':water?'~_()/-':textCode;
        const seed=(row*37+col*13)%97;
        if(blend<.28 && light<94 && edge<.12 && seed%7>1+(water?1:0)) continue;
        const ambient=.032+clamp((light-24)/135,0,1)*.13;
        const opacity=clamp((ambient+edge*.48+(living||water?.055:0))*(1-blend)+blend*.94,0,1);
        const tone=Math.min(tones.length-1,Math.max(1,Math.round((light-11)/19)));
        const step=water?Math.floor(game.time*7+col*.25-row*.4+700):
          living?Math.floor((tick+col*.8+row*.36)/2):0;
        const code=codeFragments[(row*7+Math.floor(col/22)*3)%codeFragments.length];
        let character=tones[tone];
        if(blend>.74 && light>38 && regional) character=code[col%22%code.length];
        else if(regional && seed%5<3) character=regional[(step+tick+seed)%regional.length];
        else if(living || water) character=material[(step+seed*3)%material.length];
        else if(blend>.45 && light>38) character=code[col%22%code.length];
        else if(seed%10<4+edge*4+blend*5) character=textCode[seed*3%textCode.length];
        const hue=living?1:water?2:r>g*1.14?(g>b*1.18?4:3):0;
        const shade=clamp(Math.round((light*1.48-27)/29),0,7);
        const mask=glyphMasks[glyphIndices.get(character)];
        if(!mask) continue;
        const color=glyphColors[hue*8+shade];
        const offset=row*maskHeight*stride+col*maskWidth;
        for(const [dy,dx,alpha] of mask){
          typography.glyphPixels[offset+dy*stride+dx]=color|(Math.round(alpha*opacity)<<24);
        }
      }
    }
    sceneRenderer.ctx.globalAlpha=1;
    typography.layerContext.putImageData(typography.glyphBuffer,0,0);
    sceneRenderer.ctx.drawImage(typography.glyphLayer,0,0,sceneRenderer.width,sceneRenderer.height);
  }
}
