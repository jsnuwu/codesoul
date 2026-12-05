import { clamp } from "./math.js";
import { sanctumEyeAnchor } from "./eye-encounter.js";

const eyeAnchor = {x:-12.55,y:-.85,z:1.18,radius:4.35};
const quietEye=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

const eyeArt = (()=>{
  const columns=106,rows=48,cellWidth=6,cellHeight=9;
  const symbols=' .,:;-+=*0123456789ABCDEF%#';
  function raster(w,h,paint){
    const bitmap=document.createElement('canvas');
    bitmap.width=w*cellWidth;
    bitmap.height=h*cellHeight;
    const pen=bitmap.getContext('2d');
    pen.font='10px monospace';
    pen.textAlign='center';
    pen.textBaseline='middle';
    for(let row=0;row<h;row++){
      for(let col=0;col<w;col++){
        const color=paint((col+.5-w/2)/w*2,(row+.5-h/2)/h*2,col,row);
        if(!color) continue;
        const {light,red,green,blue,opacity}=color;
        const seed=((col*127+row*173+col*row*71)%251)/250;
        const density=clamp(Math.round(light*(symbols.length-4)+seed*4),1,symbols.length-1);
        pen.fillStyle='rgba('+red+','+green+','+blue+','+opacity+')';
        pen.fillText(symbols[density],(col+.5)*cellWidth,(row+.5)*cellHeight);
      }
    }
    return bitmap;
  }
  const socket=raster(columns,rows,(x,y,col,row)=>{
    const rim=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(x)/.91,1.58)));
    const upper=-.46*rim-.045*x;
    const lower=.39*rim-.045*x;
    const noise=(Math.sin(col*2.7+row*6.37)*.5+.5)*.11;
    const edgeDistance=Math.min(y-upper,lower-y);
    if(Math.abs(x)<.91 && edgeDistance>0){
      const shade=clamp(.24+edgeDistance*3.5+noise-.31*Math.abs(x),.16,1);
      const vein=Math.max(0,Math.sin(y*63+x*22+Math.sin(x*11)*2)-.84)*(.25+.75*Math.abs(x));
      return {light:shade,red:Math.round(222*shade+18),
        green:Math.round(221*shade+15-vein*35),blue:Math.round(203*shade+18-vein*42),opacity:.94};
    }
    const contour=Math.min(Math.abs(y-upper),Math.abs(y-lower));
    const falloff=clamp(1-Math.hypot(x*.79,y*.87),0,1);
    const crease=Math.exp(-Math.abs(y-upper+.17)*26)*rim;
    const brow=Math.exp(-Math.abs(y-upper+.31+Math.sin(x*5)*.025)*32)*rim;
    const lashes=Math.abs(x)<.86 && y<upper && contour<.18 &&
      Math.sin(col*.91+row*.43+Math.sin(col*.56))>.74;
    const skin=clamp(falloff*(.62+noise)-crease*.29-brow*.36,0,1);
    const lid=contour<.05 && Math.abs(x)<.94;
    const light=lid?.58+noise:lashes?.14:skin;
    if(light<.10) return null;
    return {light,red:Math.round(69+light*99),green:Math.round(43+light*84),
      blue:Math.round(39+light*71),opacity:lid?.84:falloff*.83};
  });
  const iris=raster(40,34,(x,y,col,row)=>{
    const distance=Math.hypot(x,y);
    if(distance>1) return null;
    const angle=Math.atan2(y,x);
    const grain=(Math.sin(col*9.35+row*4.85)*.5+.5)*.11;
    const fibers=(Math.sin(angle*43+distance*5)+Math.cos(angle*71-distance*12)+2)*.25;
    const glow=Math.exp(-Math.pow((distance-.65)*3.1,2));
    const limbus=clamp((1-distance)*9,0,1);
    const highlight=Math.hypot(x+.25,(y+.27)*1.24);
    if(highlight<.125) return {light:1,red:253,green:216,blue:203,opacity:.97};
    if(distance<.34) return {light:.12+grain,red:32,green:25,blue:23,opacity:.88};
    const intensity=clamp((.36+glow*.42+fibers*.23+grain)*limbus,.13,1);
    return {light:intensity,red:Math.round(73+intensity*178),
      green:Math.round(17+intensity*56),blue:Math.round(28+intensity*65),opacity:1};
  });
  return {socket,iris};
})();

export class BackgroundEye {
  constructor(game) {
    this.game = game;
    this.gaze = {x: 0, y: 0};
  }

  eyeGeometry() {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const drift = Math.sin(game.time * 2 * Math.PI / 5.8) * .10;
    const anchor=game.area().id==='sanctum'?sanctumEyeAnchor:eyeAnchor;
    const [x,y]=sceneRenderer.project(anchor.x,anchor.y,anchor.z+drift);
    return {x,y,r:anchor.radius*sceneRenderer.scale};
  }

  updateGaze(dt) {
    const game = this.game;
    const backgroundEye = this;
    const sceneRenderer = game.sceneRenderer;
    const eye=backgroundEye.eyeGeometry();
    const target=game.combat.eyeEncounter.tell?.target;
    const [x,y]=target?sceneRenderer.project(target.x,target.y,game.world.groundHeight(target.x,target.y)+.12):
      sceneRenderer.project(game.player.x,game.player.y,game.player.elevation+.85);
    const targetX=clamp((x-eye.x)/Math.max(1,eye.r*3.25),-.95,.95);
    const targetY=clamp((y-eye.y)/Math.max(1,eye.r*2.35),-.8,.8);
    const follow=1-Math.exp(-dt*(target?10:5.2));
    backgroundEye.gaze.x+=(targetX-backgroundEye.gaze.x)*follow;
    backgroundEye.gaze.y+=(targetY-backgroundEye.gaze.y)*follow;
  }

  pressure(){
    const {game}=this;
    if(!game.profile.defeatedBosses.includes('eye-keeper')) return 1;
    const death=game.combat.eyeEncounter.death;
    return game.area().id==='sanctum' && death?1-clamp(death.age/1.55,0,1):0;
  }

  drawHorizonLight(){
    const {sceneRenderer:r}=this.game,{ctx,width,height}=r;
    const pressure=this.pressure();
    const eye=this.eyeGeometry();
    const radius=Math.max(1,width*.72);
    const wash=ctx.createRadialGradient(eye.x,eye.y,0,eye.x,eye.y,radius);
    wash.addColorStop(0,pressure>0?'#ab372d':'#dac8a3');
    wash.addColorStop(1,pressure>0?'#9c343700':'#dac8a300');
    ctx.save();
    ctx.globalAlpha=pressure>0?.27*pressure:.16;
    ctx.fillStyle=wash;
    ctx.fillRect(0,0,width,height);
    ctx.restore();
  }

  drawGroundMarks(){
    const pressure=this.pressure();
    if(pressure<=0) return;
    const {game}=this,{sceneRenderer:r,world,time}=game,{ctx,scale}=r;
    const marks='01=/<>',still=quietEye?.matches;
    const bx=Math.floor(game.player.x/3)*3,by=Math.floor(game.player.y/3)*3;
    ctx.save();
    ctx.font=Math.max(8,scale*.23)+'px monospace';
    for(let i=-4;i<=4;i++) for(let j=-4;j<=4;j++){
      const u=bx+i*3,v=by+j*3;
      const seed=Math.abs(u*19+v*13+(u*v)%23);
      if(seed%4===0) continue;
      const x=u+Math.sin(seed*.37)*.86,y=v+Math.cos(seed*.24)*.86;
      const alpha=r.worldReveal.visibility(x,y);
      if(alpha<.08) continue;
      const phase=still?0:time*2.15+seed*.11;
      ctx.globalAlpha=pressure*alpha*(.22+.16*Math.sin(phase));
      ctx.fillStyle=seed%3===0?'#ee8d7e':'#d86158';
      ctx.fillText(marks[seed%marks.length],...r.project(x,y,world.groundHeight(x,y)+.12));
    }
    ctx.restore();
  }

  drawEye() {
    const game = this.game;
    const backgroundEye = this;
    const sceneRenderer = game.sceneRenderer;
    const {x,y,r}=backgroundEye.eyeGeometry();
    const death=game.area().id==='sanctum'?game.combat.eyeEncounter.death:null;
    if(game.profile.defeatedBosses.includes('eye-keeper') && (!death || death.age>=1.55)) return;
    const shutter=death?clamp(death.age/1.29,0,1):0;
    if(r<1 || x+r<0 || x-r>sceneRenderer.width || y+r*.59<0 || y-r*.59>sceneRenderer.height) return;
    const irisX=backgroundEye.gaze.x*r*.43;
    const irisY=backgroundEye.gaze.y*r*.12;
    const tell=game.combat.eyeEncounter.tell;
    const focus=tell?clamp(tell.age/tell.charge,0,1):0;
    const irisRadius=r*(.36-focus*.045);
    const openingHeight=r*.565;
    sceneRenderer.ctx.save();
    sceneRenderer.ctx.translate(x,y);
    if(death){
      sceneRenderer.ctx.globalAlpha=1-clamp((death.age-.78)/.76,0,1);
      sceneRenderer.ctx.scale(1,Math.max(.038,1-shutter**1.53));
    }
    sceneRenderer.ctx.drawImage(eyeArt.socket,-r,-openingHeight,r*2,openingHeight*2);
    sceneRenderer.ctx.beginPath();
    const rimWidth=r*.91;
    for(let i=0;i<=36;i++){
      const u=i/18-1;
      const rim=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(u),1.58)));
      const px=u*rimWidth;
      const py=(-.46*rim-.045*u)*openingHeight;
      if(i===0) sceneRenderer.ctx.moveTo(px,py);
      else sceneRenderer.ctx.lineTo(px,py);
    }
    for(let i=36;i>=0;i--){
      const u=i/18-1;
      const rim=Math.sqrt(Math.max(0,1-Math.pow(Math.abs(u),1.58)));
      sceneRenderer.ctx.lineTo(u*rimWidth,(.39*rim-.045*u)*openingHeight);
    }
    sceneRenderer.ctx.closePath();
    sceneRenderer.ctx.clip();
    sceneRenderer.ctx.beginPath();
    sceneRenderer.ctx.ellipse(irisX,irisY,irisRadius,irisRadius*.99,0,0,Math.PI*2);
    sceneRenderer.ctx.fillStyle='#160f10';
    sceneRenderer.ctx.fill();
    sceneRenderer.ctx.drawImage(eyeArt.iris,irisX-irisRadius,irisY-irisRadius,irisRadius*2,irisRadius*2);
    if(tell){
      const {ctx}=sceneRenderer;
      ctx.globalCompositeOperation='lighter';
      ctx.lineWidth=Math.max(.85,r*.012);
      ctx.strokeStyle='#ffae82';
      ctx.globalAlpha=.25+focus*.6;
      ctx.beginPath();
      ctx.ellipse(irisX,irisY,irisRadius*.76,irisRadius*.72,0,0,Math.PI*2);
      ctx.stroke();
      const shine=ctx.createRadialGradient(irisX,irisY,0,irisX,irisY,irisRadius*.58);
      shine.addColorStop(0,'#ffb19aab');
      shine.addColorStop(1,'#ff907000');
      ctx.fillStyle=shine;
      ctx.fillRect(irisX-irisRadius,irisY-irisRadius,irisRadius*2,irisRadius*2);
    }
    sceneRenderer.ctx.restore();
  }
}
