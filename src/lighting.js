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
    const shadow = ctx.createRadialGradient(0,0,r*.08,0,0,r);
    shadow.addColorStop(0,'#060b11b5');
    shadow.addColorStop(.48,'#080c1164');
    shadow.addColorStop(1,'#080c1100');
    ctx.fillStyle = shadow;
    ctx.fillRect(-r,-r,r*2,r*2);
    ctx.restore();
  }

  finish(area) {
    const {ctx, width, height} = this.renderer;
    const x = width*.57;
    const y = height*.43;
    const radius = Math.max(width,height)*.71;
    const air = ctx.createRadialGradient(x,y,radius*.14,x,y,radius);
    air.addColorStop(0,'#0e142100');
    air.addColorStop(.57,'#1017220c');
    air.addColorStop(1, area === 'sanctum' ? '#1b101c93' : '#08152086');
    ctx.fillStyle = air;
    ctx.fillRect(0,0,width,height);
  }
}
