export const frontierStyles = {
  gorge:{
    sky:'#373545', ground:'#2b2930', water:['#172937','#1d3243','#233c4d'],
    bank:['#39373e','#423c45','#48424b'], road:['#61535a','#594b54','#6c5a5d'],
    marks:'._-:=', glints:'#a58380'
  },
  aurora:{
    sky:'#193d48', ground:'#23363f', water:['#193d48','#234b53','#2a535e'],
    bank:['#314650','#3b535c','#476069'], road:['#4b6264','#577075','#677d7d'],
    marks:'.*+01', glints:'#8acbc0'
  }
};

export class FrontierScenery {
  constructor(game,terrain){
    this.game=game;
    this.terrain=terrain;
  }

  tile(x,y){
    const {game}=this;
    const {sceneRenderer:r,world,time}=game;
    const style=frontierStyles[game.area().id];
    const road=world.causeway(x+.5,y+.5);
    const water=world.floodwater(x+.5,y+.5);
    const palette=water?style.water:road?style.road:style.bank;
    const seed=Math.abs(x*31+y*73+x*y*3);
    const project=(u,v,z=0)=>r.project(x+u,y+v,z);
    r.polygon([project(0,0),project(1.005,0),project(1.005,1.005),project(0,1.005)],style.ground);
    const inset=water?.004:.037;
    r.polygon([project(inset,inset,.007),project(1-inset,inset,.007),
      project(1-inset,1-inset,.007),project(inset,1-inset,.007)],palette[seed%3]);
    if(water){
      if(seed%3===0) this.terrain.ripples(x,y,seed%4);
    } else if(road){
      r.polygon([project(.04,.44,.012),project(.94,.44,.012),
        project(.94,.49,.012),project(.04,.49,.012)],style.ground);
    } else if(seed%6===0){
      const ctx=r.ctx;
      const [px,py]=project(.26,.64,.018);
      ctx.fillStyle=style.glints+'aa';
      ctx.font=Math.max(6,r.scale*.16)+'px monospace';
      ctx.fillText(style.marks[(seed+Math.floor(time*1.6))%style.marks.length],px,py);
    }
  }

  atmosphere(){
    const {game}=this;
    const {sceneRenderer:r,time}=game;
    const {ctx,width,height}=r;
    ctx.save();
    if(game.area().id==='gorge'){
      for(let i=0;i<4;i++){
        const sx=width*((time*.021+i*.27)%1.4-.2);
        const sy=height*(.45+i*.115);
        ctx.save();
        ctx.translate(sx,sy);
        ctx.scale(1,.19);
        const radius=Math.max(100,width*.29);
        const mist=ctx.createRadialGradient(0,0,0,0,0,radius);
        mist.addColorStop(0,'#a5a9c044');
        mist.addColorStop(1,'#a5a9c000');
        ctx.fillStyle=mist;
        ctx.fillRect(-radius,-radius,radius*2,radius*2);
        ctx.restore();
      }
    } else {
      const rows=3;
      const ribbonMarks='.:*+01';
      const colors=['#79f8bd','#70c6e9','#b1a1fa'];
      const size=Math.max(8,Math.min(14,width/78));
      ctx.font=size+'px monospace';
      for(let band=0;band<rows;band++){
        ctx.fillStyle=colors[band];
        for(let i=0,x=0;x<width;x+=size*.78,i++){
          const wave=Math.sin(x/width*8-time*.48+band*.67);
          const y=height*(.22+wave*.082+band*.023)+Math.sin(i*.22+time)*7;
          ctx.globalAlpha=.12+.34*(1+Math.sin(i*.13-time+band))/2;
          ctx.fillText(ribbonMarks[(i+band+Math.floor(time*3))%ribbonMarks.length],x,y);
        }
      }
    }
    ctx.restore();
  }

  props(){
    const area=this.game.area().id;
    const coordinates=area==='gorge'?
      [[-4,-6.8],[-3.4,-5.7],[3.1,-5.2],[3.75,-6.3],[6.8,-8.5],[-5.35,7.3],[3.65,7.45],[9.2,2.1]]:
      [[-6.1,-7],[-2.8,-4.7],[1.3,-5.9],[3.4,-6.1],[8.65,-7.7],[8.8,-9.6],[-4.5,5],[5.3,8.35],[9,4.7]];
    const aurora=area==='aurora';
    const props=coordinates.map(([x,y],seed)=>({x,y,shadowRadius:.43,
      draw:()=>aurora?this.crystal(x,y,seed):this.basalt(x,y,seed)}));
    if(!aurora){
      for(const x of [-2.7,0,2.7]){
        for(const y of [-4.33,-2.47]){
          props.push({x,y,shadowRadius:.19,draw:()=>this.bridgePost(x,y)});
        }
      }
    }
    return props;
  }

  basalt(x,y,seed){
    for(let i=0;i<3;i++){
      const size=.32+i*.12;
      this.terrain.outcrop(x+(i-1)*.33,y+(i%2)*.38,0,size,size*.84,.78+((seed+i*3)%5)*.24,seed+i);
    }
  }

  bridgePost(x,y){
    this.terrain.block(x-.12,y-.1,0,.24,.20,.75,['#a67e70','#5a4850','#423b46']);
    if(x>=2) return;
    this.terrain.block(x,y-.025,.46,2.72,.05,.058,['#a5857d','#6d5357','#584750']);
  }

  crystal(x,y,seed){
    const {sceneRenderer:r,time}=this.game;
    const height=1.1+(seed%4)*.26;
    const p=(u,v,z)=>r.project(x+u,y+v,z);
    const tip=p(.08,.02,height);
    const center=p(.005,.04,height*.34);
    r.polygon([p(-.34,.08,0),p(-.25,-.11,height*.47),tip,center],'#507b84');
    r.polygon([center,tip,p(.34,.06,height*.52),p(.34,.2,0)],'#81bdbe');
    r.polygon([p(-.34,.08,0),center,p(.34,.2,0)],'#355762');
    r.glyph(x,y,height+.08+Math.sin(time*1.7+seed)*.10,seed,'#a3eaca',Math.max(8,r.scale*.22));
  }

  site(site){
    const {game}=this;
    const {x,y}=site;
    const z=game.world.groundHeight(x,y);
    const lit=game.profile.discoveries.includes(site.id);
    const color=lit?'#aaf4b7':site.signal?'#f4ad80':'#ead09c';
    const stone=lit?['#709384','#4b665e','#374e49']:['#858080','#4d505c','#373b46'];
    if(site.id==='mirror'){
      this.terrain.block(x-1.09,y-.91,z,2.18,1.82,.12,stone);
      this.terrain.block(x-.83,y-.65,z+.12,1.66,1.30,.16,stone);
      for(const side of [-1,1]){
        this.crystal(x+side*.77,y-.29,3);
      }
    }
    this.terrain.block(x-.42,y-.36,z,.84,.72,.15,stone);
    this.terrain.block(x-.21,y-.18,z+.15,.42,.36,site.signal?.94:.55,stone);
    const r=game.sceneRenderer;
    r.glyph(x,y+.21,z+(site.signal?1.26:.87)+Math.sin(game.time*2.7)*.055,
      site.id.length,color,Math.max(11,r.scale*.33));
  }
}
