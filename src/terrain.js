import { FrontierScenery } from "./frontier.js";
import { hillside, hillRadius } from "./landscape.js";

const hillBands=6,hillSegments=24;


const hillPatches=[];
for(let band=0;band<hillBands;band++){
  for(let i=0;i<hillSegments;i++){
    const patch=[];
    for(const [b,index] of [[band,i],[band+1,i],[band+1,i+1],[band,i+1]]){
      const theta=index*Math.PI*2/hillSegments;
      const r=b/hillBands*hillRadius(theta);
      patch.push([hillside.x+Math.cos(theta)*r*hillside.rx,hillside.y+Math.sin(theta)*r*hillside.ry]);
    }
    const shade=Math.round((Math.sin(i*Math.PI*2/hillSegments+.7)*.5+.5)*3);
    hillPatches.push({patch,shade,depth:patch.reduce((sum,[x,y])=>sum+x+y,0)});
  }
}
hillPatches.sort((a,b)=>a.depth-b.depth);

export class TerrainRenderer {
  constructor(game) {
    this.game = game;
    this.frontier = new FrontierScenery(game,this);
  }

  tile(x, y) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const [screenX,screenY]=sceneRenderer.project(x+.5,y+.5);
    if(screenX<-sceneRenderer.scale || screenX>sceneRenderer.width+sceneRenderer.scale || screenY<-sceneRenderer.scale || screenY>sceneRenderer.height+sceneRenderer.scale) return;
    if(game.area().frontier){this.frontier.tile(x,y);return;}
    const causeway=game.world.causeway(x+.5,y+.5);
    const branch=game.profile.area===2 && y>3 && Math.abs(x+.8+Math.sin(y*.66)*.37)<1.05;
    const gorgeTrail=game.profile.area===0 && x<-6 && Math.abs(y+3.4+Math.sin(x*.45)*.38)<.94;
    const path=causeway || branch || gorgeTrail || (x<=-5 || x>=5) && Math.abs(y+.45+Math.sin(x*.72)*.32)<1.07;
    const edge=Math.sin(x*.92+y*.36)*.8+Math.cos(y*.79-x*.27)*.62;
    const field=!path && (game.profile.area===0?x+edge<=.4 || y+edge<-2.9:game.profile.area===1?x+edge<-1.8 || y+edge<-3.8:y>1 && x+edge<-2.4);
    const pond=game.world.floodwater(x+.5,y+.5) || game.profile.area!==0 && !path && x>=2 && x<=6 && y<=-4 && y>=-7;
    const variation=Math.abs((x*31+y*11+x*y*3)%17)%4;
    const wash=Math.sin(x*.29+y*.21)*.64+Math.sin(y*.61-x*.41)*.36;
    const tint=Math.max(0,Math.min(3,Math.floor((wash+1)*1.99)));
    const colors = pond ? ['#1a3945','#1e414e','#244955','#274c55'] :
      field ? ['#2d4038','#354739','#3b503d','#455944'] :
      path ? ['#46483f','#4e5046','#555849','#5e5c4d'] :
      game.profile.area===0?['#303a37','#343d3a','#353f3c','#303937']:
      game.profile.area===1?['#283736','#2c3b39','#30423f','#2a3937']:
      ['#39353b','#3e383d','#413b40','#373338'];
    const baseColor=['#333f3c','#303c40','#3a3942','#2e3b40'][game.profile.area];
    sceneRenderer.polygon([sceneRenderer.project(x,y),sceneRenderer.project(x+1.005,y),sceneRenderer.project(x+1.005,y+1.005),sceneRenderer.project(x,y+1.005)],baseColor);
    if(field || path || pond){
      const edge=(variation*7%5)*.045;
      const corners=pond?[[0,0],[1,0],[1,1],[0,1]]:
        [[0,.09+edge],[.30,0],[.88,.025],[1,.28],[.98,.83],[.67,1],[.12,.95],[.015,.63]];
      sceneRenderer.polygon(corners.map(([u,v])=>sceneRenderer.project(x+u,y+v,.003)),causeway?'#545851':colors[tint]);
    }
    if(!pond && Math.abs(x*19+y*13+x*y*7)%9===2){
      const px=x+.22,py=y+.38;
      sceneRenderer.polygon([sceneRenderer.project(px,py),sceneRenderer.project(px+.15,py-.025,.048),sceneRenderer.project(px+.25,py+.10,.018),sceneRenderer.project(px+.16,py+.18),sceneRenderer.project(px+.035,py+.15)],field?'#596158':'#5d635f');
    }
    if(!pond && variation===2){
      const u=x+.53,v=y+.59;
      sceneRenderer.polygon([sceneRenderer.project(u-.24,v-.18),sceneRenderer.project(u+.14,v-.24),sceneRenderer.project(u+.29,v-.02),sceneRenderer.project(u+.16,v+.18),sceneRenderer.project(u-.12,v+.21)],field?'#34483a':'#3b4540');
    }
    if(causeway){
      for(let slab=0;slab<3;slab++){
        const v=y+slab/3;
        const u=x+(slab%2)*.08;
        sceneRenderer.polygon([sceneRenderer.project(u+.025,v+.035,.012),
          sceneRenderer.project(x+.97,v+.027,.012),sceneRenderer.project(x+.94,v+.308,.012),
          sceneRenderer.project(u+.042,v+.286,.012)],['#63675d','#53594f','#596157'][(variation+slab)%3]);
      }
    } else if(path && variation!==0){
      const u=x+.16+(variation*.19),v=y+.32;
      sceneRenderer.polygon([sceneRenderer.project(u-.21,v-.14),sceneRenderer.project(u+.14,v-.18),sceneRenderer.project(u+.36,v+.02),
        sceneRenderer.project(u+.08,v+.20),sceneRenderer.project(u-.16,v+.13)],'#5d5547');
    }
    if(pond){
      this.ripples(x,y,variation);
    } else if(field){
      this.grass(x,y,tint);
    } else if(!path && variation===2){
      this.gravel(x,y);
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
      const width=.22+(i*3%5)*.11;
      const from=sceneRenderer.project(u,v,.013);
      const dip=sceneRenderer.project(u+width*.47,v+.047,.014);
      const to=sceneRenderer.project(u+width,v-.027,.013);
      ctx.strokeStyle=i===0?'#62a1af68':'#426d8174';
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
    const light=['#788364','#7c8768','#889574','#92a07b'][shade];
    const wind=Math.sin(time*1.72+x*.39+y*.61)*.05;
    ctx.lineWidth=Math.max(.5,sceneRenderer.scale*.012);
    for(let band=0;band<2;band++){
      ctx.strokeStyle=band?light:'#455944';
      ctx.beginPath();
      for(let i=0;i<8;i++){
        const key=seed+i*17+band*51;
        const u=x+.075+(key*29%101)*.0085;
        const v=y+.07+(key*43%97)*.0086;
        const height=.042+(key*13%9)*.013;
        const root=sceneRenderer.project(u,v,.01);
        const tip=sceneRenderer.project(u+wind+(i%3-1)*.025,v-.015,height);
        ctx.moveTo(...root);
        ctx.lineTo(...tip);
      }
      ctx.stroke();
    }
  }

  gravel(x, y) {
    const {sceneRenderer}=this.game;
    const ctx=sceneRenderer.ctx;
    ctx.fillStyle='#80918a72';
    for(let i=0;i<4;i++){
      const [u,v]=sceneRenderer.project(x+.16+i*.18,y+.2+(i*17%7)*.09,.009);
      ctx.fillRect(u,v,Math.max(1,sceneRenderer.scale*.030),Math.max(1,sceneRenderer.scale*.014));
    }
  }

  block(x, y, z, w, d, h, colors) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const a=sceneRenderer.project(x,y,z+h),b=sceneRenderer.project(x+w,y,z+h),c=sceneRenderer.project(x+w,y+d,z+h),f=sceneRenderer.project(x,y+d,z+h);
    sceneRenderer.polygon([f,c,sceneRenderer.project(x+w,y+d,z),sceneRenderer.project(x,y+d,z)],colors[1]);
    sceneRenderer.polygon([b,c,sceneRenderer.project(x+w,y+d,z),sceneRenderer.project(x+w,y,z)],colors[2]);
    sceneRenderer.polygon([a,b,c,f],colors[0]);
  }

  hill() {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const world = game.world;
    const colors=['#35453d','#425346','#4d6050','#5b6b56'];
    for(const {patch,shade} of hillPatches){
      sceneRenderer.polygon(patch.map(([x,y])=>sceneRenderer.project(x,y,world.groundHeight(x,y)+.01)),colors[shade]);
    }
  }

  outcrop(x, y, z, rx, ry, height, seed) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const count=7;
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
    const shades=['#303d45','#404d54','#525e63','#697477','#7b8280'];
    for(let band=0;band<2;band++){
      for(let i=0;i<count;i++){
        const n=(i+1)%count;
        const points=[rings[band][i],rings[band][n],rings[band+1][n],rings[band+1][i]];
        const depth=points.reduce((sum,[u,v,w])=>sum+u+v+w*.92,0)/4;
        facets.push({points,depth,tone:(i+seed)%3+band});
      }
    }
    for(const {points,tone} of facets.sort((a,b)=>a.depth-b.depth)){
      sceneRenderer.polygon(points.map(coords=>sceneRenderer.project(...coords)),shades[tone]);
    }
    sceneRenderer.polygon(rings[2].map(coords=>sceneRenderer.project(...coords)),shades[4]);
  }

  tree(x, y) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const [baseX,baseY]=sceneRenderer.project(x,y,0);
    sceneRenderer.ctx.fillStyle='#111f1a61';
    sceneRenderer.ctx.beginPath();
    sceneRenderer.ctx.ellipse(baseX+sceneRenderer.scale*.23,baseY+sceneRenderer.scale*.08,sceneRenderer.scale*.54,sceneRenderer.scale*.24,-.08,0,Math.PI*2);
    sceneRenderer.ctx.fill();
    const branches=[
      [x,y,0,x-.07,y+.03,1.8,.24],
      [x-.06,y,1.17,x-.56,y-.21,1.98,.12],
      [x-.06,y+.02,1.25,x+.51,y-.08,2.14,.11],
      [x-.05,y+.04,1.45,x+.08,y+.43,2.28,.10]
    ];
    sceneRenderer.ctx.lineCap='round';
    for(const [a,b,z,c,d,v,w] of branches){
      const from=sceneRenderer.project(a,b,z),to=sceneRenderer.project(c,d,v);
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
      const breeze=Math.sin(game.time*1.25+i*.61)*.038;
      const [cx,cy]=sceneRenderer.project(x+u+breeze,y+v,z);
      const points=[];
      for(let n=0;n<14;n++){
        const a=n*Math.PI/7;
        const rough=1+(((n*17+i*11)%9)-4)*.036;
        points.push([cx+Math.cos(a)*rx*sceneRenderer.scale*rough,cy+Math.sin(a)*ry*sceneRenderer.scale*rough]);
      }
      const shade=sceneRenderer.ctx.createLinearGradient(cx,cy-ry*sceneRenderer.scale,cx,cy+ry*sceneRenderer.scale);
      shade.addColorStop(0,i%2?'#627359':'#6a785e');
      shade.addColorStop(.52,'#465b46');
      shade.addColorStop(1,'#2d4135');
      sceneRenderer.polygon(points,shade);
    });
  }

  crate(chest) {
    const game = this.game;
    const terrain = this;
    const sceneRenderer = game.sceneRenderer;
    const {x,y,z,state}=chest;
    const oak=['#9d8159','#635045','#7a624b'];
    const trim=['#b8a790','#4b4846','#595955'];
    terrain.block(x,y,z,1.05,.74,.46,oak);
    if(state==='closed'){
      terrain.block(x,y,z+.45,1.05,.74,.23,oak);
      terrain.block(x+.46,y+.73,z+.39,.13,.035,.15,trim);
    } else {
      terrain.block(x,y,z+.46,1.05,.09,.43,oak);
      terrain.block(x+.1,y+.14,z+.44,.85,.46,.017,['#2d241d','#372722','#30251c']);
      if(state==='open'){
        const lift=.12+Math.sin(game.time*4)*.06;
        sceneRenderer.glyph(x+.46,y+.32,z+.64+lift,0,'#ffde92',Math.max(14,sceneRenderer.scale*.42));
      }
    }
    const frontY=y+.756;
    for(const height of [.13,.27,.39]){
      sceneRenderer.polygon([sceneRenderer.project(x+.035,frontY,z+height),
        sceneRenderer.project(x+1.01,frontY,z+height-.008),
        sceneRenderer.project(x+1.01,frontY,z+height+.012),
        sceneRenderer.project(x+.035,frontY,z+height+.018)],'#43372f');
    }
    for(const offset of [.13,.79]){
      terrain.block(x+offset,y+.725,z+.03,.12,.035,state==='closed'?.65:.40,trim);
    }
  }

  regionalLights() {
    const area=this.game.area().id;
    const lights={
      meadow:[[-8.75,7.53],[-10.9,-4.5]],
      ford:[[-3.8,1.55],[2.9,-.54],[7.25,1.67],[11.3,-.56],[2.72,10]],
      sanctum:[[-5,1.61],[2.65,.71],[-1.95,9.42]],
      gorge:[[-9,-2.1],[-2.8,-4.49],[2.8,-4.49],[7.2,-4.6],[-5.5,5.3]],
      aurora:[[-8.75,-4.6],[1.4,-3.9],[4.5,6.7],[5.5,-8.2]],
      archive:[[.08,-7.15],[2.8,-3.15],[3.6,.67],[-5.9,4.7],[8.65,5.55]]
    };
    return lights[area].map(([x,y])=>({x,y}));
  }

  regionalScenery() {
    const area=this.game.area().id;
    if(this.game.area().frontier) return this.frontier.props();
    if(area==='ford') return [{x:11.1,y:.55,draw:()=>this.arch(11.1,.55)}];
    if(area==='archive'){
      return [
        {x:5.7,y:.55,draw:()=>this.arch(5.7,.55)},
        ...[[-6,-4.8],[-3.5,-1.8],[-7.6,4.98],[7.3,4.3],[9.2,4.6]]
          .map(([x,y],i)=>({x,y,draw:()=>this.archivePillar(x,y,i)})),
        {x:8.83,y:6.25,draw:()=>this.outcrop(8.83,6.25,0,1.37,.96,1.64,4)}
      ];
    }
    if(area==='meadow') return [[-10.2,6.55],[-10.8,9.65],[1,-10.67],[9.8,-5.7]]
      .map(([x,y])=>({x,y,draw:()=>this.tree(x,y)}));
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
    const {sceneRenderer}=this.game;
    const [px,py]=sceneRenderer.project(x,y,.035);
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
    const {sceneRenderer,time}=this.game;
    this.block(x-.09,y-.09,0,.18,.18,.66,['#62574a','#43392f','#3b372f']);
    const [px,py]=sceneRenderer.project(x,y,.74);
    const ctx=sceneRenderer.ctx;
    const r=Math.max(2,sceneRenderer.scale*(.16+Math.sin(time*7+x)*.02));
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
    this.outcrop(x,y,z,.45,.43,.27,12);
    this.outcrop(x-.05,y-.04,z+.16,.32,.27,.54,3);
    const [px,py]=sceneRenderer.project(x-.06,y-.06,z+.75);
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
    sceneRenderer.polygon([sceneRenderer.project(3.14,-5.43,1.94),sceneRenderer.project(4.47,-5.42,1.94),
      sceneRenderer.project(4.57,-5.19,.10),sceneRenderer.project(4.19,-5.05,.035),sceneRenderer.project(3.41,-5.06,.04),sceneRenderer.project(3.04,-5.23,.09)],'#36576b');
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
    for(let i=0;i<17;i++){
      const spread=(game.time*1.7+i*.163)%1;
      const [x,y]=sceneRenderer.project(3.82+(i%9-4)*(.12+spread*.075),-5.22+spread*.62,.045);
      sceneRenderer.ctx.fillStyle=i%2?'#789eb4':'#a0c4d2';
      sceneRenderer.ctx.fillRect(x,y,sceneRenderer.scale*.055,sceneRenderer.scale*.026);
    }
  }
}
