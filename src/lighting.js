const sceneGrades={
  meadow:['#ffe2a93e','#142a315a'],ford:['#d8dfb136','#1121337d'],
  sanctum:['#fab68e29','#28132996'],archive:['#c1dfab29','#0c26338b'],
  gorge:['#bfd9f635','#141e328e'],aurora:['#93eddd45','#111b3c7c'],
  roots:['#d0e98f28','#111d268a'],kessel:['#ffd8a844','#231b298f'],
  casino:['#e784b83e','#2215309e'],slag:['#fdb4863f','#2914208c'],heart:['#e1b5f435','#2116348e'],
  cistern:['#a8e7d235','#0a203d96'],sluiceworks:['#94d4df2e','#14223b9b'],
  webwood:['#9fd8c41c','#040508c4']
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
    ctx.save();
    ctx.translate(px + r*.23*length, py + r*.075);
    ctx.scale(length, .4);
    const shadow = ctx.createRadialGradient(-r*.25,0,r*.06,0,0,r);
    shadow.addColorStop(0,'#060b11c9');
    shadow.addColorStop(.48,'#080c1184');
    shadow.addColorStop(1,'#080c1100');
    ctx.fillStyle = shadow;
    ctx.fillRect(-r,-r,r*2,r*2);
    ctx.restore();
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
    const light=ctx.createRadialGradient(0,0,0,0,0,size);
    light.addColorStop(0,color);
    light.addColorStop(.38,color+'72');
    light.addColorStop(1,color+'00');
    ctx.fillStyle=light;
    ctx.fillRect(-size,-size,size*2,size*2);
    ctx.restore();
  }

  finish(area,time) {
    const {ctx,width,height}=this.renderer;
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
