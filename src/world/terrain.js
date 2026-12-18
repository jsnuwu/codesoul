import { scenicHash } from "./surface.js";
import { FrontierScenery } from "./frontier.js";
import { hillside, hillRadius } from "./landscape.js";
import { returnLamps } from "../config/data.js";
const quietWater=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export function windAt(time,x,y){
  const calm=quietWater?.matches?.3:1;
  return (Math.sin(time*1.72+x*.39+y*.61)*.06+Math.sin(time*.61+x*.13-y*.08)*.055+Math.sin(time*2.9+x*.83-y*.4)*.012)*calm;
}

const hillSamples=Array.from({length:6},(_,band)=>
  Array.from({length:40},(_,i)=>{
    const angle=i*Math.PI*2/40;
    const radius=(band+1)/6*hillRadius(angle);
    return [hillside.x+Math.cos(angle)*radius*hillside.rx,
      hillside.y+Math.sin(angle)*radius*hillside.ry];
  })).flat();

function hillOutline(points){
  const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const hull=[];
  for(const point of points.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
    while(hull.length>1&&turn(hull.at(-2),hull.at(-1),point)<=0) hull.pop();
    hull.push(point);
  }
  const lower=hull.length;
  for(let i=points.length-2;i>=0;i--){
    while(hull.length>lower&&turn(hull.at(-2),hull.at(-1),points[i])<=0) hull.pop();
    hull.push(points[i]);
  }
  return hull;
}

export class TerrainRenderer {
  constructor(game) {
    this.game = game;
    this.frontier = new FrontierScenery(game,this);
  }

  tileInfo(x,y){
    const {game}=this;
    const region=game.area().id;
    const key=region+'|'+(region==='ford'?game.world.fordDrained():'')+'|'+game.profile.discoveries.length;
    if(this.tileKey!==key){this.tileKey=key;this.tiles=new Map();}
    const id=x*64+y;
    let info=game.combat?.eyeFinale?.covers()?null:this.tiles.get(id);
    if(!info){
      const r=game.sceneRenderer;
      const high=game.world.groundHeight(x+.5,y+.5)>.15;
      const water=!high && r.surface.water(x+.5,y+.5);
      info={high,water,path:!high && !water && r.surface.path(x+.5,y+.5)>.21,seed:scenicHash(x,y)};
      if(!game.combat?.eyeFinale?.covers()) this.tiles.set(id,info);
    }
    return info;
  }

  surfaceDetails(x,y){
    const {game}=this;
    const {sceneRenderer:r}=game;
    const [sx,sy]=r.project(x+.5,y+.5);
    if(sx<-r.scale || sx>r.width+r.scale || sy<-r.scale || sy>r.height+r.scale) return;
    const info=this.tileInfo(x,y);
    if(info.high) return;
    const seed=info.seed;
    if(info.water){
      if(seed>.24) this.ripples(x,y,Math.floor(seed*8));
      return;
    }
    const path=info.path;
    const region=game.area().id;
    if((region==='kessel'||region==='heart'||region==='cistern'||region==='sluiceworks'||region==='ashenwatch')&&path) this.cobbles(x,y);
    if(seed>.45 && !path && !['gorge','sanctum','kessel','slag','heart','cistern','sluiceworks','webwood','ashenwatch'].includes(region)){
      this.grass(x,y,Math.floor(seed*4));
    }
    if(seed>.46) this.gravel(x,y);
    if(!path && seed>.93 && game.area().id==='meadow') this.wildflowers(x,y);
    if(game.area().id==='gorge' && game.world.causeway(x+.5,y+.5) && Math.abs(x)<4){
      this.bridgeGrain(x,y);
    }
  }

  cobbles(x,y){
    const {sceneRenderer:r}=this.game,{ctx}=r;
    ctx.strokeStyle='#514940a0';
    ctx.lineWidth=Math.max(.56,r.scale*.014);
    ctx.beginPath();
    for(let row=0;row<3;row++){
      const v=y+row*.33,step=row%2?.13:.02;
      ctx.moveTo(...r.project(x,v,.020));
      ctx.lineTo(...r.project(x+1,v,.020));
      for(let col=0;col<4;col++){
        const u=x+step+col*.25;
        ctx.moveTo(...r.project(u,v,.020));
        ctx.lineTo(...r.project(u+.015,v+.32,.020));
      }
    }
    ctx.stroke();
  }

  bridgeGrain(x,y){
    const {sceneRenderer:r}=this.game;
    const {ctx}=r;
    for(let i=0;i<5;i++){
      const u=i*.2+.026+scenicHash(x*5+i,y)*.036;
      const from=r.project(x+u,y+.012,.018);
      const to=r.project(x+u,y+.987,.018);
      ctx.strokeStyle=i%2?'#30262793':'#c897694b';
      ctx.lineWidth=Math.max(.6,r.scale*.016);
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.lineTo(...to);
      ctx.stroke();
    }
  }

  wildflowers(x,y){
    const {sceneRenderer:r,time}=this.game;
    const {ctx}=r;
    for(let i=0;i<4;i++){
      const u=x+.12+scenicHash(x*8+i,y)*.72;
      const v=y+.12+scenicHash(y*8+i,x)*.72;
      const base=r.project(u,v,.01);
      const tip=r.project(u+Math.sin(time*1.6+i)*.04,v,.16+i*.044);
      ctx.strokeStyle='#7d946b';
      ctx.lineWidth=Math.max(.7,r.scale*.014);
      ctx.beginPath();
      ctx.moveTo(...base);
      ctx.lineTo(...tip);
      ctx.stroke();
      ctx.fillStyle=i%2?'#d1ba8d':'#ac858e';
      ctx.beginPath();
      ctx.ellipse(...tip,Math.max(1.05,r.scale*.045),Math.max(.7,r.scale*.025),-.28,0,Math.PI*2);
      ctx.fill();
    }
  }

  ripples(x, y, variant) {
    const {sceneRenderer,time}=this.game;
    const ctx=sceneRenderer.ctx;
    ctx.lineWidth=Math.max(.65,sceneRenderer.scale*.016);
    for(let i=0;i<3;i++){
      const drift=(time*.23+i*.29+variant*.137)%1;
      const u=x+.13+i*.115;
      const v=y+.12+drift*.75;
      const width=.20+(i*3%5)*.135;
      const from=sceneRenderer.project(u,v,.013);
      const dip=sceneRenderer.project(u+width*.47,v+.047,.014);
      const to=sceneRenderer.project(u+width,v-.027,.013);
      ctx.strokeStyle=i===0?'#8ebfbd64':'#628bab43';
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.quadraticCurveTo(...dip,...to);
      ctx.stroke();
    }
  }

  grass(x, y, shade) {
    const {sceneRenderer,time}=this.game;
    const ctx=sceneRenderer.ctx;
    const seed=Math.abs(x*71+y*139+x*y*11);
    const light=['#697d49','#84935e','#9ba568','#adb579'][shade];
    const wind=windAt(time,x+.5,y+.5)*1.25;
    const {player}=this.game;
    const pet=this.game.combat.companion.actor;
    const push=(actor,u,v)=>{
      if(!actor) return [0,0];
      const dx=u-actor.x,dy=v-actor.y,gap=Math.hypot(dx,dy);
      if(gap>.55 || gap<.001) return [0,0];
      const strength=(1-gap/.55)*.09;
      return [dx/gap*strength,dy/gap*strength];
    };
    const near=Math.hypot(x+.5-player.x,y+.5-player.y)<1.3 || pet && Math.hypot(x+.5-pet.x,y+.5-pet.y)<1.3;
    ctx.lineWidth=Math.max(.5,sceneRenderer.scale*.012);
    for(let band=0;band<2;band++){
      ctx.strokeStyle=band?light:'#455944';
      ctx.beginPath();
      for(let i=0;i<8;i++){
        const key=seed+i*17+band*51;
        const u=x+.075+(key*29%101)*.0085;
        const v=y+.07+(key*43%97)*.0086;
        const height=.075+(key*13%9)*.025;
        const root=sceneRenderer.project(u,v,.01);
        const flutter=Math.sin(time*(2.6+key%5*.31)+key)*.014;
        const [pushX,pushY]=near?push(player,u,v).map((value,k)=>value+push(pet,u,v)[k]):[0,0];
        const tip=sceneRenderer.project(u+wind+flutter+pushX+(i%3-1)*.025,v-.015+pushY,height-Math.hypot(pushX,pushY)*.35);
        ctx.moveTo(...root);
        ctx.quadraticCurveTo(root[0]+(tip[0]-root[0])*.25,tip[1]+(root[1]-tip[1])*.30,...tip);
      }
      ctx.stroke();
    }
  }

  gravel(x, y) {
    const {sceneRenderer}=this.game;
    const ctx=sceneRenderer.ctx;
    ctx.fillStyle='#80918a72';
    ctx.beginPath();
    for(let i=0;i<4;i++){
      const [u,v]=sceneRenderer.project(x+.16+i*.18,y+.2+(i*17%7)*.09,.009);
      ctx.rect(u,v,Math.max(1,sceneRenderer.scale*.030),Math.max(1,sceneRenderer.scale*.014));
    }
    ctx.fill();
  }

  block(x,y,z,w,d,h,colors){
    const r=this.game.sceneRenderer;
    const at=(u,v,e)=>r.project(x+u,y+v,z+e);
    const corner=Math.min(w,d)*.13;
    const chamfer=Math.min(h*.32,corner,.09);
    if(chamfer<.018 || r.scale*Math.min(w,d)<12){
      const high=[at(0,0,h),at(w,0,h),at(w,d,h),at(0,d,h)];
      const front=at(0,d,0),joint=at(w,d,0);
      r.polygon([high[3],high[2],joint,front],colors[1]);
      r.polygon([high[1],high[2],joint,at(w,0,0)],colors[2]);
      r.polygon(high,colors[0]);
      return;
    }
    const footprint=[[corner,0],[w-corner,0],[w,corner],[w,d-corner],[w-corner,d],
      [corner,d],[0,d-corner],[0,corner]];
    const base=footprint.map(([u,v])=>at(u,v,0));
    const shoulder=footprint.map(([u,v])=>at(u,v,h-chamfer));
    const crown=footprint.map(([u,v])=>at(u+(w*.5-u)*chamfer/w,v+(d*.5-v)*chamfer/d,h));
    for(const i of [2,3,4,5]){
      const n=i+1;
      r.polygon([base[i],base[n],shoulder[n],shoulder[i]],i<4?colors[2]:colors[1]);
      r.polygon([shoulder[i],shoulder[n],crown[n],crown[i]],i===4?colors[0]:colors[1]);
    }
    r.polygon(crown,colors[0]);
  }

  hill() {
    const {game}=this;
    const {sceneRenderer:r,world}=game;
    const {ctx}=r;
    const [x,y]=r.project(hillside.x,hillside.y,hillside.height*.55);
    const slope=ctx.createRadialGradient(x-r.scale*.62,y-r.scale*.63,0,x,y,r.scale*3.0);
    slope.addColorStop(0,'#798263');
    slope.addColorStop(.52,'#626e53');
    slope.addColorStop(1,'#3c463a');
    const outline=hillOutline(hillSamples.map(([u,v])=>r.project(u,v,world.groundHeight(u,v)+.01)));
    r.polygon(outline,slope);
    const alpha=ctx.globalAlpha;
    for(let i=0;i<180;i++){
      const a=i*2.39996;
      const distance=Math.sqrt((i+.5)/180)*.94;
      const u=hillside.x+Math.cos(a)*hillside.rx*distance;
      const v=hillside.y+Math.sin(a)*hillside.ry*distance;
      const [px,py]=r.project(u,v,world.groundHeight(u,v)+.028);
      ctx.globalAlpha=alpha*(.22+scenicHash(i,4)*.36);
      ctx.fillStyle=i%3?'#293b31':'#a4a173';
      ctx.fillRect(px,py,Math.max(1,r.scale*.029),Math.max(.7,r.scale*.020));
    }
    ctx.globalAlpha=alpha;
  }

  outcrop(x, y, z, rx, ry, height, seed, palette) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const count=height>.72?11:8;
    const rings=[[],[],[]];
    for(let i=0;i<count;i++){
      const angle=(i+seed*.1)*Math.PI*2/count;
      const irregular=.83+((i*19+seed*3)%11)*.03;
      const u=Math.cos(angle)*rx*irregular,v=Math.sin(angle)*ry*irregular;
      rings[0].push([x+u*.88,y+v*.88,z]);
      rings[1].push([x+u,y+v,z+height*(.45+(i*7%5)*.045)]);
      rings[2].push([x+u*.49-rx*.13,y+v*.52-ry*.075,z+height*(.88+(i*3%5)*.03)]);
    }
    const facets=[];
    const basalt=game.area().id==='gorge';
    const shades=palette??(basalt?['#23272f','#30343c','#3d4149','#50545c','#64636b']:
      ['#343b42','#444d53','#586267','#707875','#858884']);
    for(let band=0;band<2;band++){
      for(let i=0;i<count;i++){
        const n=(i+1)%count;
        const points=[rings[band][i],rings[band][n],rings[band+1][n],rings[band+1][i]];
        const depth=points.reduce((sum,[u,v,w])=>sum+u+v+w*.92,0)/4;
        const highlight=Math.cos((i+.5+seed*.1)*Math.PI*2/count+1.65);
        facets.push({points,depth,tone:Math.round((highlight+1)*1.45)+band,band,inkSeed:seed*17+band*8+i});
      }
    }
    const {ctx,scale}=sceneRenderer;
    for(const {points,tone,band,inkSeed} of facets.sort((a,b)=>a.depth-b.depth)){
      const flat=points.map(coords=>sceneRenderer.project(...coords));
      sceneRenderer.surfaceFace(flat,shades[tone],inkSeed,'stone');
      if(scale<20 || height<.45 || tone<2) continue;
      const [a,b,c,d]=flat;
      const ridge=.22+scenicHash(seed,tone+band)*.4;
      ctx.strokeStyle=band?'#bec6b340':'#10171960';
      ctx.lineWidth=Math.max(.55,scale*.011);
      ctx.beginPath();
      ctx.moveTo(a[0]+(d[0]-a[0])*ridge,a[1]+(d[1]-a[1])*ridge);
      ctx.lineTo(b[0]+(c[0]-b[0])*(ridge+.09),b[1]+(c[1]-b[1])*(ridge+.09));
      ctx.stroke();
    }
    const top=rings[2].map(coords=>sceneRenderer.project(...coords));
    const [px,py]=sceneRenderer.project(x,y,z+height);
    const cap=ctx.createLinearGradient(px-rx*scale,py-rx*scale*.43,px+rx*scale,py+rx*scale*.43);
    cap.addColorStop(0,basalt?'#7b7880':'#9a9e8d');
    cap.addColorStop(1,shades[3]);
    sceneRenderer.surfaceFace(top,cap,seed*17+17,'stone');
  }

  tree(x, y) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const ground=game.world.groundHeight(x,y);
    const [baseX,baseY]=sceneRenderer.project(x,y,ground);
    sceneRenderer.ctx.fillStyle='#111f1a61';
    sceneRenderer.ctx.beginPath();
    sceneRenderer.ctx.ellipse(baseX+sceneRenderer.scale*.23,baseY+sceneRenderer.scale*.08,sceneRenderer.scale*.54,sceneRenderer.scale*.24,-.08,0,Math.PI*2);
    sceneRenderer.ctx.fill();
    const branches=[
      [x,y,0,x-.07,y+.03,1.8,.24],
      [x-.06,y,1.17,x-.56,y-.21,1.98,.12],
      [x-.06,y+.02,1.25,x+.51,y-.08,2.14,.11],
      [x-.05,y+.04,1.45,x+.08,y+.43,2.28,.10],
      [x-.13,y+.02,.08,x-.48,y+.11,.012,.16],
      [x+.03,y+.01,.13,x+.36,y+.21,.018,.13],
      [x-.35,y-.14,1.55,x-.74,y+.14,2.12,.061],
      [x+.29,y-.04,1.82,x+.76,y-.31,2.31,.048]
    ];
    const sway=windAt(game.time,x,y)*.9;
    const bend=height=>sway*Math.pow(Math.max(0,height)/2.3,1.6);
    sceneRenderer.ctx.lineCap='round';
    for(const [a,b,z,c,d,v,w] of branches){
      const from=sceneRenderer.project(a+bend(z),b,z+ground),to=sceneRenderer.project(c+bend(v),d,v+ground);
      sceneRenderer.ctx.strokeStyle='#59463a';
      sceneRenderer.ctx.lineWidth=Math.max(1,sceneRenderer.scale*w);
      sceneRenderer.ctx.beginPath();sceneRenderer.ctx.moveTo(...from);sceneRenderer.ctx.lineTo(...to);sceneRenderer.ctx.stroke();
      sceneRenderer.ctx.strokeStyle='#786353';
      sceneRenderer.ctx.lineWidth=Math.max(.6,sceneRenderer.scale*w*.28);
      sceneRenderer.ctx.beginPath();sceneRenderer.ctx.moveTo(from[0]-.025*sceneRenderer.scale,from[1]);sceneRenderer.ctx.lineTo(to[0]-.025*sceneRenderer.scale,to[1]);sceneRenderer.ctx.stroke();
    }
    sceneRenderer.ctx.lineCap='butt';
    const leaves=[
      [-.59,-.19,2.04,.55,.44], [.47,-.28,2.12,.52,.45],
      [-.27,.28,2.16,.63,.43], [.34,.28,2.24,.57,.45],
      [-.1,-.17,2.55,.61,.49], [.16,-.02,2.71,.42,.34]
    ];
    leaves.forEach(([u,v,z,rx,ry],i)=>{
      const breeze=bend(z)+Math.sin(game.time*(1.9+i*.17)+i*.61+x)*.022;
      const [cx,cy]=sceneRenderer.project(x+u+breeze,y+v+breeze*.3,z+ground);
      const points=[];
      for(let n=0;n<14;n++){
        const a=n*Math.PI/7;
        const rough=1+(((n*17+i*11)%9)-4)*.036;
        points.push([cx+Math.cos(a)*rx*sceneRenderer.scale*rough,cy+Math.sin(a)*ry*sceneRenderer.scale*rough]);
      }
      const shade=sceneRenderer.ctx.createLinearGradient(cx,cy-ry*sceneRenderer.scale,cx,cy+ry*sceneRenderer.scale);
      shade.addColorStop(0,i%2?'#7e8961':'#929572');
      shade.addColorStop(.46,'#506c4e');
      shade.addColorStop(1,'#2a423b');
      const crown=sceneRenderer.ctx;
      crown.fillStyle=shade;
      crown.beginPath();
      const last=points.at(-1),first=points[0];
      crown.moveTo((last[0]+first[0])*.5,(last[1]+first[1])*.5);
      points.forEach(([px,py],index)=>{
        const next=points[(index+1)%points.length];
        crown.quadraticCurveTo(px,py,(px+next[0])*.5,(py+next[1])*.5);
      });
      crown.closePath();
      crown.fill();
      const {ctx,scale}=sceneRenderer;
      for(let tone=0;tone<3;tone++){
        ctx.fillStyle=['#a4a97969','#6680568c','#2039237b'][tone];
        ctx.beginPath();
        for(let leaf=0;leaf<18;leaf++){
          const a=leaf*2.39996+tone*.63;
          const distance=Math.sqrt(scenicHash(leaf+tone*17,i+4))*.99;
          const lx=cx+Math.cos(a)*rx*scale*distance;
          const ly=cy+Math.sin(a)*ry*scale*distance;
          const size=scale*(.024+scenicHash(leaf,i+tone*5)*.064);
          ctx.moveTo(lx+size,ly);
          ctx.ellipse(lx,ly,size,size*.55,a+.8+Math.sin(game.time*2.4+leaf*1.7+i)*.2,0,Math.PI*2);
        }
        ctx.fill();
      }
    });
  }

  crate(chest){
    const {game}=this,{sceneRenderer:r}=game,{ctx,scale}=r;
    const {x,y,z,state}=chest;
    const at=(u,v,h)=>r.project(x+u,y+v,z+h);
    const frost=game.area().id==='aurora';
    const timber=frost?['#c4bfab','#657478','#495f65']:['#b28b60','#765543','#4e4038'];
    const brass=frost?['#c1d9cb','#7a9c92','#426a69']:['#d7b78a','#987456','#634f47'];
    this.block(x,y,z,1.05,.74,.45,timber);
    if(state==='closed'){
      const depth=.35,base=.40;
      const lid=(u,angle)=>at(u,.37+Math.cos(angle)*depth,base+Math.sin(angle)*.235);
      for(let i=0;i<8;i++){
        const a=i/8*Math.PI,b=(i+1)/8*Math.PI;
        const shade=['#5a4438','#745342','#967355','#b78d61','#c3a475','#a58160','#866954','#6e5649'][i];
        r.polygon([lid(0,a),lid(1.05,a),lid(1.05,b),lid(0,b)],frost?timber[i<2?2:i<5?0:1]:shade);
        r.polygon([lid(1.05,a),lid(1.05,b),at(1.05,.37,base)],timber[2]);
        for(const strip of [.135,.87])
          r.polygon([lid(strip,a),lid(strip+.078,a),lid(strip+.078,b),lid(strip,b)],brass[i>2&&i<6?0:1]);
      }
    }else{
      this.block(x+.03,y+.015,z+.42,.99,.083,.50,timber);
      this.block(x+.12,y+.12,z+.442,.81,.50,.017,['#2d2925','#392b22','#292424']);
      if(state==='open'){
        const lift=.12+Math.sin(game.time*4)*.06;
        r.lighting.groundGlow(x+.52,y+.36,z+.5,.43,'#ffcb80',.55);
        r.glyph(x+.46,y+.32,z+.64+lift,0,'#ffde92',Math.max(14,scale*.42));
      }
    }
    for(const h of [.11,.24,.355]){
      ctx.beginPath();
      ctx.moveTo(...at(.06,.746,h));
      ctx.lineTo(...at(1.0,.746,h+.012));
      ctx.strokeStyle='#352920a6';
      ctx.lineWidth=Math.max(.65,scale*.026);
      ctx.stroke();
    }
    for(const strip of [.135,.87]){
      this.block(x+strip,y+.725,z+.037,.078,.031,.376,brass);
      for(const h of [.085,.29]) r.polygon([at(strip+.018,.758,h),at(strip+.056,.758,h),
        at(strip+.052,.758,h+.034),at(strip+.014,.758,h+.034)],brass[0]);
    }
    if(state==='closed'){
      this.block(x+.465,y+.721,z+.316,.115,.049,.166,brass);
      const [px,py]=at(.521,.778,.377);
      ctx.fillStyle='#382a24';
      ctx.beginPath();
      ctx.ellipse(px,py,Math.max(1,scale*.017),Math.max(1,scale*.03),.05,0,Math.PI*2);
      ctx.fill();
    }
  }

  regionalLights() {
    const area=this.game.area().id;
    const lights={
      meadow:[[-8.75,7.53],[-10.9,-4.5]],
      ford:[[-3.8,1.55],[2.9,-.54],[7.25,1.67],[11.3,-.56],[2.72,10],[.45,2.1],[6.8,5.96]],
      sanctum:[[-5,1.61],[2.65,.71],[-1.95,9.42]],
      gorge:[[-9,-2.1],[-2.8,-4.49],[2.8,-4.49],[7.2,-4.6],[-5.5,5.3]],
      aurora:[[-8.75,-4.6],[1.4,-3.9],[4.5,6.7],[5.5,-8.2]],
      archive:[[.08,-7.15],[2.8,-3.15],[3.6,.67],[-5.9,4.7],[8.65,5.55]],
      roots:[[-4.7,-9.6],[-4.95,-3.0],[-.65,1.3],[2.19,7.22],[6.62,10.48]],
      casino:[[-9,-9],[9,-9],[-9,8.5],[9,8.5],[0,-5.6]],
      kessel:[[-9.75,.3],[-5.48,-.38],[-2.8,2.1],[-1.95,-1.05],[2.92,-.65],[5.3,1.35],[9.3,.46],[-.72,-5.32]],
      slag:[[-9.2,1.9],[-4.9,.85],[-1.63,-1.0],[3.32,2.08],[6.8,-1.84],[2.7,9.3]],
      heart:[[-2.5,8.9],[2.3,6.95],[-2.32,1.83],[2.61,.12],[-2.38,-4.88],[2.45,-5.1]],
      cistern:[[-1.85,7.85],[1.5,4.2],[-2.65,-2.14],[1.99,-4.07],[-1.18,-8.13]],
      sluiceworks:[[-2.55,7.12],[2.31,5.9],[-6.36,1.15],[6.36,1.15],[-2.15,-7.3],[2.1,-7.3]],
      ashenwatch:[[-1.85,9.2],[1.82,5.25],[-3.25,2.95],[3.0,-5.9],[7.3,-9.2]],
      webwood:[]
    };
    const posts=(lights[area]??[]).map(([x,y])=>({x,y}));
    if(this.game.profile.ending?.choice==='share' && area==='ford')
      posts.push(...returnLamps,{x:6.37,y:11.42});
    if(this.game.profile.ending?.choice==='release' && area==='ford' && !this.game.world.memory)
      posts.push(...returnLamps.filter((_,index)=>this.game.profile.homecoming.lamps.includes(index)));
    return posts;
  }

  regionalScenery() {
    const area=this.game.area().id;
    if(this.game.area().frontier) return this.frontier.props();
    if(area==='ford') return [{x:11.1,y:.55,draw:()=>this.arch(11.1,.55)}];
    if(area==='archive'){
      return [
        {x:5.7,y:.55,draw:()=>this.arch(5.7,.55)},
        ...[[-6,-4.8],[-3.5,-1.8],[-7.6,4.98]]
          .map(([x,y],i)=>({x,y,draw:()=>this.archivePillar(x,y,i)}))
      ];
    }
    if(area==='meadow') return [[-10.2,6.55],[-10.8,9.65],[9.8,-5.7]]
      .map(([x,y])=>({x,y,draw:()=>this.tree(x,y)}));
    if(area==='roots'||area==='kessel'||area==='slag'||area==='casino'||area==='webwood'||area==='ashenwatch') return [];
    if(area==='sluiceworks') return [[-7.15,1.8],[7.15,1.8],[-7.15,-5],[7.15,-5]].map(([x,y],i)=>({
      x,y,draw:()=>this.archivePillar(x,y,i)
    }));
    if(area==='cistern') return [[-3.3,6.5],[3.3,6.5],[-3.3,1.6],[3.3,1.6],[-3.3,-4.2],[3.3,-4.2]].map(([x,y],i)=>({
      x,y,draw:()=>this.archivePillar(x,y,i)
    }));
    if(area==='heart') return [[-4.9,3.5],[5.1,3.6],[-4.6,-4.6],[4.6,-4.48]].map(([x,y],i)=>({
      x,y,draw:()=>this.archivePillar(x,y,i)
    }));
    return [{x:-2.1,y:11.35,draw:()=>this.archivePillar(-2.1,11.35,2)}];
  }

  archivePillar(x,y,seed) {
    this.block(x-.52,y-.48,0,1.04,.96,.20,['#53696a','#2b3c40','#364a50']);
    this.block(x-.38,y-.36,.19,.76,.72,.18,['#697c78','#374e50','#485b5b']);
    this.outcrop(x,y,.34,.44,.43,1.12+(seed%3)*.17,seed+4);
    const renderer=this.game.sceneRenderer;
    for(let i=0;i<4;i++){
      renderer.glyph(x-.14+i*.08,y+.34,.53+(i%2)*.2,i+seed,'#8fae9a',Math.max(8,renderer.scale*.14));
    }
  }

  lampPool(x, y, reach) {
    const {sceneRenderer,world}=this.game;
    const [px,py]=sceneRenderer.project(x,y,world.groundHeight(x,y)+.035);
    const r=reach*sceneRenderer.scale;
    const ctx=sceneRenderer.ctx;
    ctx.save();
    ctx.translate(px,py);
    ctx.scale(1,.54);
    const shade=ctx.createRadialGradient(0,0,0,0,0,r);
    shade.addColorStop(0,'#e8aa5558');
    shade.addColorStop(.42,'#bd85413d');
    shade.addColorStop(1,'#b4883f00');
    ctx.fillStyle=shade;
    ctx.fillRect(-r,-r,r*2,r*2);
    ctx.restore();
  }

  lanternReflection(x,y){
    const {game}=this,{world,time,sceneRenderer:r}=game,{ctx,scale,surface}=r;
    if(!this.reflectionBanks) this.reflectionBanks=new Map();
    const id=x+','+y;
    if(!this.reflectionBanks.has(id)){
      const banks=[];
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8;
        for(const distance of [.27,.54,.88,1.26]){
          const point={x:x+Math.cos(a)*distance,y:y+Math.sin(a)*distance,distance};
          if(surface.water(point.x,point.y)) banks.push(point);
        }
      }
      banks.sort((a,b)=>a.distance-b.distance);
      this.reflectionBanks.set(id,banks.slice(0,15));
    }
    const banks=this.reflectionBanks.get(id);
    if(!banks.length) return;
    const still=quietWater?.matches;
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.lineCap='round';
    const nearest=banks[0];
    const ground=world.groundHeight(nearest.x,nearest.y);
    r.lighting.groundGlow(nearest.x,nearest.y,ground+.036,.78,'#f1ae72',.43,0,.39);
    banks.forEach((point,index)=>{
      const phase=still?0:time*2.8+index*.99;
      const [px,py]=r.project(point.x,point.y,world.groundHeight(point.x,point.y)+.045);
      const span=scale*(.071+.092*(.5+.5*Math.sin(phase)));
      ctx.globalAlpha=(1-point.distance/1.53)*(.28+.33*(.5+.5*Math.cos(phase)));
      ctx.strokeStyle=index%4?'#d59d68':'#ffce98';
      ctx.lineWidth=Math.max(.65,scale*.039);
      ctx.beginPath();ctx.moveTo(px-span,py);ctx.quadraticCurveTo(px,py-1,px+span,py);ctx.stroke();
    });
    ctx.restore();
  }

  hiddenReflection(site){
    const {game}=this,{world,time,sceneRenderer:r}=game,{ctx,scale}=r;
    const still=quietWater?.matches;
    ctx.save();
    ctx.globalCompositeOperation='screen';
    ctx.lineCap='round';
    for(let i=0;i<34;i++){
      const t=i/33;
      const phase=still?i*.66:time*2.35+i*.66;
      const x=site.x+Math.sin(t*2.6)*.95+Math.sin(i*12.98)*.19;
      const y=site.y+.64+t*5.25;
      if(!r.surface.water(x,y)) continue;
      const alpha=r.worldReveal.visibility(x,y);
      if(alpha<.08) continue;
      const [px,py]=r.project(x,y,world.groundHeight(x,y)+.095);
      const reach=scale*(.10+.26*(1-t))*(1+.28*Math.sin(phase));
      ctx.globalAlpha=alpha*(.41+.34*(1-t))*(.78+.22*Math.cos(phase));
      ctx.strokeStyle=i%4?'#d79e66':'#ffe6b4';
      ctx.lineWidth=Math.max(.85,scale*.039);
      ctx.beginPath();
      ctx.moveTo(px-reach,py);
      ctx.quadraticCurveTo(px,py-reach*.12,px+reach,py);
      ctx.stroke();
    }
    ctx.restore();
  }

  emptyCan(can) {
    const {sceneRenderer,time,world}=this.game;
    const age=time-can.time;
    const slide=1-Math.pow(1-Math.min(1,age/.56),2);
    const x=can.x+Math.cos(can.angle)*slide*.49;
    const y=can.y+Math.sin(can.angle)*slide*.49;
    const ground=world.groundHeight(x,y)+.06;
    const fall=Math.min(1,age/.43);
    const bounce=Math.max(0,1-Math.abs(age-.49)/.06)*.075;
    const z=ground+(can.height-ground)*(1-fall*fall)+bounce;
    return {x,y,shadowRadius:.10,draw:()=>{
      const [px,py]=sceneRenderer.project(x,y,z);
      const {ctx,scale}=sceneRenderer;
      const [endX,endY]=sceneRenderer.project(x+Math.cos(can.angle),y+Math.sin(can.angle),z);
      const groundAngle=Math.atan2(endY-py,endX-px);
      const angle=Math.PI*.5*(1-fall)+groundAngle*fall+Math.sin(fall*Math.PI)*1.8;
      const length=Math.max(5,scale*.22);
      const radius=Math.max(1.3,scale*.058);
      ctx.save();
      ctx.translate(px,py);
      ctx.rotate(angle);
      ctx.fillStyle='#547961';
      ctx.fillRect(-length/2,-radius,length,radius*2);
      ctx.fillStyle='#a5d9b8';
      ctx.fillRect(-length*.18,-radius,length*.38,radius*2);
      ctx.fillStyle='#d5dad1';
      ctx.fillRect(-length/2,-radius,Math.max(1,length*.13),radius*2);
      ctx.fillRect(length*.37,-radius,Math.max(1,length*.13),radius*2);
      ctx.restore();
    }};
  }

  armorMachine({x,y}) {
    const {sceneRenderer,world,profile}=this.game;
    const z=world.groundHeight(x,y);
    this.block(x-.52,y-.38,z,1.04,.76,.14,['#787261','#4d4a3e','#323a35']);
    this.block(x-.42,y-.29,z+.14,.84,.59,.98,['#766345','#433e34','#313530']);
    this.block(x-.47,y-.30,z+1.12,.94,.62,.12,['#af9160','#716347','#493f34']);
    const project=(offset,height)=>sceneRenderer.project(x+offset,y+.307,z+height);
    sceneRenderer.polygon([project(-.36,.98),project(.36,.98),project(.36,.58),project(-.36,.58)],'#131d1a');
    const symbols=world.machineReels();
    const {ctx}=sceneRenderer;
    const captionColor=profile.machineRoll?.outcome==='won'?'#ffcd81':'#a9d2a4';
    ctx.save();
    ctx.fillStyle=captionColor;
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.font='600 '+Math.max(7,sceneRenderer.scale*.24)+'px monospace';
    symbols.forEach((value,i)=>ctx.fillText(value,...project((i-1)*.23,.77)));
    ctx.restore();
    this.block(x+.43,y-.04,z+.36,.055,.055,.40,['#b7a488','#80725c','#514a40']);
    this.block(x+.39,y-.075,z+.75,.135,.13,.115,['#c77856','#9b493e','#65382f']);
  }

  lantern(x, y) {
    const {sceneRenderer,time,world}=this.game;
    const z=world.groundHeight(x,y);
    this.block(x-.09,y-.09,z,.18,.18,.66,['#62574a','#43392f','#3b372f']);
    const [px,py]=sceneRenderer.project(x,y,z+.74);
    const ctx=sceneRenderer.ctx;
    const flicker=quietWater?.matches?0:Math.sin(time*7.3+x)*.012+Math.sin(time*13.1+y*3)*.008+Math.sin(time*23.7+x*5)*.004;
    const r=Math.max(2,sceneRenderer.scale*(.16+flicker));
    const glow=ctx.createRadialGradient(px,py,0,px,py,r);
    glow.addColorStop(0,'#fff1c3');
    glow.addColorStop(.34,'#f3bf75b0');
    glow.addColorStop(1,'#e8954100');
    ctx.fillStyle=glow;
    ctx.fillRect(px-r,py-r,r*2,r*2);
  }

  arch(x, y) {
    const {sceneRenderer}=this.game;
    for(const side of [-1,1]){
      const foot=y+side*1.41;
      this.block(x-.32,foot-.32,0,.64,.64,.26,['#68746f','#394745','#434e4b']);
      for(let i=0;i<5;i++){
        this.block(x-.24+(i%2)*.06,foot-.261,.26+i*.29,.44,.53,.275,
          i%2?['#566360','#3a4745','#4a5550']:['#606c64','#414d48','#535d54']);
      }
    }
    const p=(angle,r)=>sceneRenderer.project(x+.26,y+Math.cos(angle)*r,1.56+Math.sin(angle)*r*.69);
    for(let i=0;i<13;i++){
      const a=i/13*Math.PI+.014,b=(i+1)/13*Math.PI-.014;
      sceneRenderer.polygon([p(a,1.13),p(b,1.13),p(b,1.64),p(a,1.64)],
        ['#56615c','#606c64','#6b7369'][i%3]);
    }
  }

  drawEcho(echo) {
    const {sceneRenderer,world,time}=this.game;
    const z=world.groundHeight(echo.x,echo.y);
    const [x,y]=sceneRenderer.project(echo.x,echo.y,z+.04);
    const ctx=sceneRenderer.ctx;
    const r=Math.max(2,sceneRenderer.scale*.38);
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#e17e658d');
    glow.addColorStop(1,'#89485200');
    ctx.fillStyle=glow;
    ctx.fillRect(x-r,y-r,r*2,r*2);
    for(let i=0;i<7;i++){
      const angle=i*Math.PI*2/7;
      const lift=(time*.48+i*.13)%1;
      const spread=.17+lift*.2;
      sceneRenderer.glyph(echo.x+Math.cos(angle)*spread,echo.y+Math.sin(angle)*spread,
        z+.07+lift*.49,i+3,lift<.7?'#ffc9a2':'#9e655d',Math.max(9,sceneRenderer.scale*.2));
    }
  }

  fordBramble(exit, height) {
    if(height<=0) return;
    const {sceneRenderer,world}=this.game;
    const z=world.groundHeight(exit.x,exit.y);
    for(let i=0;i<11;i++){
      const side=(i-5)*.24;
      const at=(u,depth,h)=>sceneRenderer.project(exit.x+depth*exit.dx,exit.y+u*exit.dx,z+h*height);
      sceneRenderer.polygon([at(side-.19,-.25,0),at(side+.18,-.21,0),
        at(side+.08,.08,1.05+i%3*.24),at(side-.08,.21,.65)],i%2?'#576747':'#45523b');
      sceneRenderer.polygon([at(side-.11,-.25,.25),at(side+.12,-.20,.20),
        at(side+(i%2?.28:-.3),-.16,.75),at(side+.03,-.21,.48)],i%2?'#85916a':'#6e7c56');
    }
  }

  sluice(exit, locked) {
    const {sceneRenderer}=this.game;
    const pos=(u,z)=>sceneRenderer.project(exit.x-exit.dy*u,exit.y+exit.dx*u,z);
    for(const offset of [-1.12,1.12]){
      this.outcrop(exit.x-exit.dy*offset,exit.y+exit.dx*offset,0,.37,.38,1.82,6);
    }
    sceneRenderer.polygon([pos(-1.26,1.51),pos(1.26,1.51),pos(1.28,1.88),pos(-1.28,1.91)],'#657573');
    if(locked){
      for(let i=-4;i<=4;i++){
        const side=i*.226;
        sceneRenderer.polygon([pos(side-.038,.02),pos(side+.041,.02),
          pos(side+.044,1.55),pos(side-.040,1.52)],i%2?'#617671':'#4b6260');
      }
    }
  }

  shrine(shrine, lit) {
    const {sceneRenderer,world,time}=this.game;
    const {x,y}=shrine;
    const z=world.groundHeight(x,y);
    const r=sceneRenderer;
    const marble=['#8b947e','#56675e','#374951'];
    this.block(x-.55,y-.46,z,.99,.90,.16,marble);
    this.block(x-.46,y-.38,z+.15,.83,.76,.13,marble);
    const at=(u,v,h)=>r.project(x+u,y+v,z+h);
    const stone=(u,v,h)=>at(-.08+u,v,h+.28);
    for(const side of [-1,1]){
      this.block(x+side*.27-.17,y-.17,z+.26,.17,.35,.55,marble);
      for(const h of [.34,.57,.72]) this.block(x+side*.27-.183,y-.20,z+h,.19,.41,.035,marble);
    }
    for(let i=0;i<9;i++){
      const a=i/9*Math.PI,b=(i+1)/9*Math.PI;
      const ring=(angle,rad)=>stone(Math.cos(angle)*rad,.23,.49+Math.sin(angle)*rad);
      r.polygon([ring(a,.239),ring(b,.239),ring(b,.366),ring(a,.366)],
        ['#adb298','#788b7e','#929e87'][i%3]);
    }
    const [px,py]=r.project(x-.06,y-.06,z+.69);
    const ctx=sceneRenderer.ctx;
    const radius=Math.max(2,sceneRenderer.scale*(lit?.29:.21));
    const halo=ctx.createRadialGradient(px,py,0,px,py,radius);
    halo.addColorStop(0,lit?'#ffe9b7cb':'#c6a5677c');
    halo.addColorStop(1,'#b8884200');
    ctx.fillStyle=halo;
    ctx.fillRect(px-radius,py-radius,radius*2,radius*2);
    sceneRenderer.glyph(x-.12,y-.04,z+.79+Math.sin(time*2)*.025,7,
      lit?'#ffebc4':'#c6a56d',Math.max(9,sceneRenderer.scale*.23));
  }

  waterfall() {
    const game = this.game;
    const terrain = this;
    const sceneRenderer = game.sceneRenderer;
    terrain.outcrop(2.78,-6.1,0,1.04,.68,2.13,3);
    terrain.outcrop(4.87,-6.03,0,1.19,.67,2.22,7);
    terrain.outcrop(3.77,-5.95,0,.91,.66,1.98,5);
    terrain.outcrop(2.41,-5.42,0,.63,.64,.76,9);
    terrain.outcrop(5.1,-5.31,0,.72,.56,.71,6);
    sceneRenderer.polygon([sceneRenderer.project(3.21,-6.24,2.04),sceneRenderer.project(4.45,-6.22,2.04),sceneRenderer.project(4.47,-5.42,1.94),sceneRenderer.project(3.14,-5.43,1.94)],'#56788a');
    const [topX,topY]=sceneRenderer.project(3.8,-5.4,1.98);
    const [bottomX,bottomY]=sceneRenderer.project(3.8,-5.16,.045);
    const sheet=sceneRenderer.ctx.createLinearGradient(topX,topY,bottomX,bottomY);
    sheet.addColorStop(0,'#a5c9ca');
    sheet.addColorStop(.20,'#729fa8dd');
    sheet.addColorStop(.64,'#466b7cdf');
    sheet.addColorStop(1,'#b7d1cb');
    sceneRenderer.polygon([sceneRenderer.project(3.14,-5.43,1.94),sceneRenderer.project(4.47,-5.42,1.94),
      sceneRenderer.project(4.57,-5.19,.10),sceneRenderer.project(4.19,-5.05,.035),
      sceneRenderer.project(3.41,-5.06,.04),sceneRenderer.project(3.04,-5.23,.09)],sheet);
    sceneRenderer.ctx.lineWidth=Math.max(1,sceneRenderer.scale*.028);
    for(let i=0;i<34;i++){
      const x=3.14+(i*19%37)/37*1.34;
      const fall=(game.time*2.7+i*.37)%1;
      const z=1.98*(1-fall);
      const [a,b]=sceneRenderer.project(x+(x-3.8)*fall*.11,-5.39+fall*.16,z);
      const [c,d]=sceneRenderer.project(x+.022+(x-3.8)*fall*.13,-5.35+fall*.23,Math.max(.02,z-.19));
      sceneRenderer.ctx.strokeStyle=i%3?'#648ca6':'#9bc7dc';
      sceneRenderer.ctx.beginPath();sceneRenderer.ctx.moveTo(a,b);sceneRenderer.ctx.lineTo(c,d);sceneRenderer.ctx.stroke();
    }
    const {ctx,scale}=sceneRenderer;
    ctx.save();
    const alpha=ctx.globalAlpha;
    for(let i=0;i<24;i++){
      const spread=(game.time*(.75+i%3*.16)+i*.163)%1;
      const u=3.82+(i%11-5)*(.075+spread*.12);
      const v=-5.22+spread*.83;
      const [x,y]=sceneRenderer.project(u,v,.045+Math.sin(spread*Math.PI)*(.16+i%4*.11));
      ctx.globalAlpha=alpha*(1-spread)*.72;
      ctx.fillStyle=i%2?'#9bc7ca':'#d0e4dd';
      ctx.beginPath();
      ctx.ellipse(x,y,Math.max(.65,scale*(.023+spread*.028)),Math.max(.45,scale*.013),0,0,Math.PI*2);
      ctx.fill();
    }
    const radius=scale*.72;
    const spray=ctx.createRadialGradient(bottomX,bottomY,0,bottomX,bottomY,radius);
    spray.addColorStop(0,'#c7e9dd62');
    spray.addColorStop(1,'#c7e9dd00');
    ctx.globalAlpha=alpha;
    ctx.fillStyle=spray;
    ctx.fillRect(bottomX-radius,bottomY-radius,radius*2,radius*2);
    ctx.restore();
  }
}
