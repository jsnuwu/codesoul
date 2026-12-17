import { radialLight } from './light-sprites.js';

const sceneGrades={
  meadow:['#ffe2a93e','#142a315a'],ford:['#d8dfb136','#1121337d'],
  sanctum:['#fab68e29','#28132996'],archive:['#c1dfab29','#0c26338b'],
  gorge:['#bfd9f635','#141e328e'],aurora:['#93eddd45','#111b3c7c'],
  roots:['#d0e98f28','#111d268a'],kessel:['#ffd8a844','#231b298f'],
  casino:['#e784b83e','#2215309e'],slag:['#fdb4863f','#2914208c'],heart:['#e1b5f435','#2116348e'],
  cistern:['#a8e7d235','#0a203d96'],sluiceworks:['#94d4df2e','#14223b9b'],
  ashenwatch:['#d4b58a36','#1e192968'],
  webwood:['#9fd8c41c','#040508c4'],
  depthRoots:['#9d89bf23','#100d20a6'],depthFungi:['#77d2d448','#07151db8'],
  depthBones:['#d4b68c26','#16101bb8'],depthGrubs:['#af74bf37','#140b20bb'],
  trophyhall:['#efc89236','#1a12228c']
};

export class SceneLighting {
  constructor(renderer) {
    this.renderer = renderer;
  }

  contact(x, y, z, radius, length = 1) {
    const {ctx, scale, width, height} = this.renderer;
    const [px, py] = this.renderer.project(x, y, z);
    const r = scale * radius;
    if (r < 1 || px < -2*r || px > width+2*r || py < -2*r || py > height+2*r) return;
    const left=px + r*.23*length - r*length;
    const top=py + r*.075 - r*.4;
    this.shadow ??= radialLight([[0,'#060b11c9'],[.48,'#080c1184'],[1,'#080c1100']],-.25,.06);
    const ground=this.renderer.nativeGround;
    if(ground?.shadows){
      ground.shadowCanvas=this.shadow;
      ground.shadows.push([left,top,r*2*length,r*.8,ctx.globalAlpha]);
      return;
    }
    ctx.drawImage(this.shadow,left,top,r*2*length,r*.8);
  }

  groundGlow(x,y,z,radius,color,opacity,angle=0,flatten=.5) {
    const {ctx,scale}=this.renderer;
    const [px,py]=this.renderer.project(x,y,z);
    const size=Math.max(1,radius*scale);
    ctx.save();
    ctx.globalAlpha*=opacity;
    ctx.translate(px,py);
    ctx.rotate(angle);
    ctx.scale(1,flatten);
    this.glows ??= new Map();
    if(!this.glows.has(color)) this.glows.set(color,radialLight([[0,color],[.38,color+'72'],[1,color+'00']]));
    ctx.drawImage(this.glows.get(color),-size,-size,size*2,size*2);
    ctx.restore();
  }

  grade(ctx,area,width,height) {
    const radius=Math.max(width,height)*.78;
    const [lightColor,shadowColor]=sceneGrades[area];
    const light=ctx.createRadialGradient(width*.35,height*.30,0,width*.37,height*.37,radius*.7);
    light.addColorStop(0,lightColor);
    light.addColorStop(.64,lightColor.slice(0,7)+'0a');
    light.addColorStop(1,lightColor.slice(0,7)+'00');
    ctx.fillStyle=light;
    ctx.fillRect(0,0,width,height);
    const air=ctx.createRadialGradient(width*.54,height*.49,radius*.15,width*.52,height*.48,radius);
    air.addColorStop(0,'#0e142100');
    air.addColorStop(.57,'#1017220c');
    air.addColorStop(1,shadowColor);
    ctx.fillStyle=air;
    ctx.fillRect(0,0,width,height);

  }

  finish(area,time) {
    const {ctx,width,height}=this.renderer;
    const ratio=this.renderer.pixelRatio??1;
    const key=[area,width,height,ratio].join('|');
    if(this.gradeKey!==key){
      this.gradeSprite ??= document.createElement('canvas');
      const sprite=this.gradeSprite;
      sprite.width=Math.max(1,Math.round(width*ratio));
      sprite.height=Math.max(1,Math.round(height*ratio));
      const grade=sprite.getContext('2d');
      grade.setTransform(ratio,0,0,ratio,0,0);
      this.grade(grade,area,width,height);
      this.gradeKey=key;
    }
    ctx.drawImage(this.gradeSprite,0,0,width,height);

    const sparks=area==='meadow'||area==='ford'||area==='archive';
    ctx.save();
    ctx.fillStyle=sparks?'#f4dda9':area==='aurora'?'#a6e9db':'#c6c6d1';
    for(let i=0;i<26;i++){
      const drift=(time*(.008+i%4*.003)+i*.137)%1;
      const x=width*drift;
      const y=height*(.18+i*.068% .69)+Math.sin(time*.7+i*2.7)*11;
      ctx.globalAlpha=(.30+.7*Math.sin(drift*Math.PI))*(.12+i%4*.036);
      ctx.beginPath();
      ctx.ellipse(x,y,1+i%3*.42,.65+i%3*.28,.28,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
}
