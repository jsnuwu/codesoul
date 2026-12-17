import { clamp } from "./math.js";
import { figureKit } from "./characters.js";

const quietDepth=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const rock=['#77707e','#524b5a','#332e3a','#17141c'];
const dirt=['#7a5a3e','#5a4029','#3a2818','#1c120a'];
const bone=['#f2ead6','#cfc3a6','#93876c','#4f4836'];
const darkBone=['#cfc3a6','#93876c','#5e5544','#2a2418'];
const shroomCap=['#b8f6ff','#5ad2ea','#2a8aa6','#123e4e'];
const shroomStem=['#eae2d2','#c4baa6','#8a8070','#4a4438'];
const sporeCap=['#d9b8ff','#a878e6','#7046ac','#361a58'];
const robe=['#5a4a6e','#3c3050','#261e34','#110c18'];
const rag=['#6e7462','#4e5446','#33382e','#181a14'];
const wood=['#8a6a4a','#634a32','#41301f','#20170e'];
const hex=v=>Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0');

export class DepthArt {
  constructor(game){
    this.game=game;
  }

  time(){
    return quietDepth?.matches?0:this.game.time;
  }

  ground(spot){
    return spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
  }

  kit(spot,turn=0,ink=50,size=1){
    const r=this.game.sceneRenderer,z=this.ground(spot);
    const c=Math.cos(turn),s=Math.sin(turn);
    return figureKit(r,(u,v,h)=>[spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size],{ink});
  }

  place(spot,turn=0,size=1){
    const z=this.ground(spot),c=Math.cos(turn),s=Math.sin(turn);
    return (u,v,h)=>[spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size];
  }

  glow(point,radius,color,alpha){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const [x,y]=r.project(...point),size=Math.max(1,scale*radius);
    const g=ctx.createRadialGradient(x,y,0,x,y,size);
    g.addColorStop(0,color+hex(alpha));g.addColorStop(1,color+'00');
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.fillRect(x-size,y-size,size*2,size*2);ctx.restore();
  }

  holeEntrance(spot,{radius=.42,locked=false}={}){
    const r=this.game.sceneRenderer,{ctx}=r,z=this.ground(spot),time=this.time();
    const ring=(rad,h=0,n=28)=>Array.from({length:n},(_,i)=>{
      const a=i/n*Math.PI*2,j=1+.08*Math.sin(i*2.7)+.05*Math.sin(i*5.1);
      return r.project(spot.x+Math.cos(a)*rad*j,spot.y+Math.sin(a)*rad*j,z+h);
    });
    const fill=(pts,color)=>{ctx.fillStyle=color;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();};
    fill(ring(radius*1.45,.005),'#4a3826');
    fill(ring(radius*1.18,.01),'#5e4630');
    const [cx,cy]=r.project(spot.x,spot.y,z);
    const inner=ring(radius,.012);
    ctx.save();
    ctx.beginPath();inner.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
    const g=ctx.createRadialGradient(cx,cy-r.scale*.05,0,cx,cy,r.scale*radius*1.1);
    g.addColorStop(0,'#000000');g.addColorStop(.55,'#07050a');g.addColorStop(1,'#2a1e14');
    ctx.fillStyle=g;ctx.fillRect(cx-r.scale*radius*1.5,cy-r.scale*radius,r.scale*radius*3,r.scale*radius*2);
    ctx.restore();
    const kit=this.kit(spot,0,40);
    for(let i=0;i<9;i++){
      const a=i/9*Math.PI*2+.3,d=radius*(1.05+.25*(i%3)/2);
      kit.blob([Math.cos(a)*d,Math.sin(a)*d,.03],.05+.02*(i%2),.04,.03,dirt,{seg:5});
    }
    kit.draw();
    ctx.save();ctx.lineCap='round';
    for(let i=0;i<22;i++){
      const a=i/22*Math.PI*2,d=radius*(1.35+.35*((i*7)%5)/5);
      const sway=Math.sin(time*1.6+i)*.03;
      const [x0,y0]=r.project(spot.x+Math.cos(a)*d,spot.y+Math.sin(a)*d,z);
      const [x1,y1]=r.project(spot.x+Math.cos(a)*d+sway,spot.y+Math.sin(a)*d,z+.16+.1*((i*3)%4)/4);
      ctx.strokeStyle=i%3?'#5e8a3a':'#7aa84a';ctx.lineWidth=Math.max(1,r.scale*.018);
      ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(x0,(y0+y1)/2,x1,y1);ctx.stroke();
    }
    ctx.restore();
    if(!locked) this.glow([spot.x,spot.y,z+.05],radius*.9,'#7a5aff',.08+.05*Math.sin(time*1.4));
  }

  holeIntro(ctx,width,height,t,{paintScene=null}={}){
    const ease=x=>x<.5?2*x*x:1-(-2*x+2)**2/2;
    const cx=width/2,cy=height/2;
    if(t<1.6){
      const appear=clamp(t/.35,0,1);
      ctx.save();
      ctx.fillStyle=`rgba(4,3,8,${.55*appear})`;ctx.fillRect(0,0,width,height);
      const zoom=t<1.15?1:1+ease(clamp((t-1.15)/.45,0,1))*9;
      const shake=t>1.1&&t<1.3?Math.sin(t*90)*8*(1.3-t)/.2:0;
      const rad=Math.min(width,height)*.28*appear;
      ctx.translate(cx+shake,cy-height*.04);
      ctx.beginPath();ctx.arc(0,0,rad*(t<1.15?1:1+ease(clamp((t-1.15)/.45,0,1))*3),0,Math.PI*2);
      ctx.save();ctx.clip();
      ctx.scale(zoom,zoom);
      if(paintScene) paintScene(ctx,rad);
      else paintMeadow(ctx,rad);
      ctx.restore();
      ctx.lineWidth=4;ctx.strokeStyle='#e0b45e';ctx.beginPath();ctx.arc(0,0,rad,0,Math.PI*2);if(t<1.15) ctx.stroke();
      ctx.restore();
      if(t<1.2){
        const a=clamp((t-.25)/.2,0,1)*clamp((1.2-t)/.1,0,1);
        ctx.save();ctx.globalAlpha=a;
        ctx.font=`700 ${Math.round(height*.07)}px serif`;ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#000000aa';ctx.fillText('Loch',cx+3,cy+height*.3+3);
        ctx.fillStyle='#f2ead6';ctx.fillText('Loch',cx,cy+height*.3);
        ctx.restore();
      }
      if(t>1.45){ctx.fillStyle=`rgba(0,0,0,${clamp((t-1.45)/.15,0,1)})`;ctx.fillRect(0,0,width,height);}
      return;
    }
    const f=t-1.6,fall=clamp(f/1.5,0,1);
    ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);
    const speed=900+f*1400;
    ctx.save();ctx.translate(cx,cy);
    for(let ring=0;ring<14;ring++){
      const depth=((ring*.14-f*speed/1200)%2+2)%2;
      const s=1/(.15+depth),alpha=clamp(1-depth/2,0,1);
      const w=width*.42*s,h=height*.6*s;
      ctx.strokeStyle=`rgba(${130+ring%3*16},${92+ring%2*10},${58},${alpha})`;
      ctx.lineWidth=Math.max(2,10*s*(1-fall*.3));
      ctx.beginPath();ctx.ellipse(0,0,w,h,0,0,Math.PI*2);ctx.stroke();
    }
    for(let i=0;i<40;i++){
      const a=i*2.399,base=((i*.37+f*(1.4+i%5*.2))%1);
      const d=Math.min(width,height)*(.08+base*.9);
      const size=(4+i%4*3)*(.4+base*1.6);
      ctx.fillStyle=i%4?'#5a4029':'#8a6a4a';
      ctx.beginPath();ctx.ellipse(Math.cos(a)*d,Math.sin(a)*d*1.2-base*40,size,size*1.6,a,0,Math.PI*2);ctx.fill();
    }
    ctx.strokeStyle='#6a4a2a';ctx.lineWidth=5;
    for(let i=0;i<7;i++){
      const a=i*.9+1,base=((i*.21+f*1.1)%1),d=Math.min(width,height)*(.25+base*.7);
      ctx.beginPath();ctx.moveTo(Math.cos(a)*d*1.4,Math.sin(a)*d*1.4);
      ctx.quadraticCurveTo(Math.cos(a+.3)*d,Math.sin(a+.3)*d,Math.cos(a)*d*.75,Math.sin(a)*d*.75+20);ctx.stroke();
    }
    ctx.restore();
    const vignette=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(width,height)*.6);
    vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#000000ee');
    ctx.fillStyle=vignette;ctx.fillRect(0,0,width,height);
    if(f>1.3){
      const land=clamp((f-1.3)/.4,0,1);
      ctx.fillStyle=`rgba(200,180,150,${Math.sin(land*Math.PI)*.55})`;ctx.fillRect(0,0,width,height);
    }
  }

  caveSky(ctx,width,height,{depth=0}={}){
    const time=this.time();
    const tint=[['#10131a','#1a1d26','#5ad2ea'],['#0e1418','#16222a','#5ad2ea'],['#141210','#221c18','#d9c79a'],['#120e18','#1e1628','#9a78ff']][depth%4];
    const g=ctx.createLinearGradient(0,0,0,height);
    g.addColorStop(0,'#040306');g.addColorStop(.45,tint[0]);g.addColorStop(1,tint[1]);
    ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
    const layer=(seed,top,drop,color,count)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,0);
      for(let i=0;i<=count;i++){
        const x=i/count*width,k=Math.sin(i*12.9898+seed)*43758.5453,n=k-Math.floor(k);
        const tip=top+drop*(.25+n*.75)*(i%2?1:.35);
        ctx.lineTo(x-width/count*.35,top+drop*.1);ctx.lineTo(x,tip);ctx.lineTo(x+width/count*.35,top+drop*.1);
      }
      ctx.lineTo(width,0);ctx.closePath();ctx.fill();
    };
    layer(1.3,height*.05,height*.22,'#1a1620',18);
    layer(4.7,height*.0,height*.16,'#0e0c12',11);
    const floor=(seed,base,rise,color,count)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,height);
      for(let i=0;i<=count;i++){
        const x=i/count*width,k=Math.sin(i*78.233+seed)*12543.31,n=k-Math.floor(k);
        ctx.lineTo(x-width/count*.3,base);ctx.lineTo(x,base-rise*n*(i%3?1:.4));ctx.lineTo(x+width/count*.3,base);
      }
      ctx.lineTo(width,height);ctx.closePath();ctx.fill();
    };
    floor(2.1,height*.42,height*.12,'#15121a',14);
    ctx.save();ctx.globalCompositeOperation='lighter';
    for(let i=0;i<14;i++){
      const k=Math.sin(i*91.7+depth)*1000,n=k-Math.floor(k);
      const x=width*((i*.137+n*.3)%1),y=height*(.25+.2*((i*.61)%1));
      const pulse=.5+.5*Math.sin(time*(.8+n)+i);
      const rad=height*(.02+.03*n);
      const glow=ctx.createRadialGradient(x,y,0,x,y,rad*3);
      glow.addColorStop(0,tint[2]+hex(.32*pulse+.12));glow.addColorStop(1,tint[2]+'00');
      ctx.fillStyle=glow;ctx.fillRect(x-rad*3,y-rad*3,rad*6,rad*6);
    }
    for(let i=0;i<26;i++){
      const n=(Math.sin(i*33.1)*999)%1,x=width*Math.abs(n),speed=.15+.1*(i%4);
      const y=((time*speed+i*.173)%1)*height*.5+height*.06;
      ctx.fillStyle='#9fc8d8'+hex(.35);ctx.fillRect(x,y,1.5,6);
    }
    for(let i=0;i<40;i++){
      const x=(i*197+Math.sin(time*.2+i)*30)%width,y=(i*113+time*6*(1+i%3))%(height*.5)+height*.1;
      ctx.fillStyle='#e6dcc8'+hex(.12+.1*((i*7)%3)/3);ctx.fillRect(x,y,2,2);
    }
    ctx.restore();
    const fog=ctx.createLinearGradient(0,height*.3,0,height*.55);
    fog.addColorStop(0,tint[2]+'00');fog.addColorStop(1,tint[2]+'14');
    ctx.fillStyle=fog;ctx.fillRect(0,height*.3,width,height*.25);
  }

  stalagmite(spot,{height=1.2,seed=0}={}){
    const kit=this.kit(spot,seed,45);
    kit.lathe([0,0,0],[.04,.02,height],[[0,.26],[.3,.18],[.7,.08],[1,0]],rock,{seg:9,ratio:1.1});
    if(height>.9) kit.lathe([.18,.12,0],[.2,.15,height*.45],[[0,.13],[.6,.06],[1,0]],rock,{seg:7});
    kit.draw();
  }

  glowShrooms(spot,{count=5,seed=0,spore=false}={}){
    const time=this.time(),kit=this.kit(spot,seed,40);
    const cap=spore?sporeCap:shroomCap;
    const items=Array.from({length:count},(_,i)=>{const a=i*2.4+seed,d=.08+.12*((i*7)%4)/4;return [Math.cos(a)*d,Math.sin(a)*d,.12+.16*((i*5)%3)/2];});
    for(const [u,v,h] of items){
      kit.limb([u,v,0],[u,v,h],.025,.02,shroomStem,{seg:6});
      kit.lathe([u,v,h-.02],[u,v,h+.05],[[0,h*.55],[.6,h*.45],[1,0]],cap,{seg:10});
    }
    kit.draw();
    const pulse=.7+.3*Math.sin(time*1.8+seed);
    this.glow(this.place(spot)(0,0,.2),.7,spore?'#a878e6':'#5ad2ea',.22*pulse);
  }

  bonePile(spot,{seed=0}={}){
    const kit=this.kit(spot,seed,40);
    for(let i=0;i<7;i++){
      const a=i*1.9+seed,d=.05+.1*(i%3);
      const u=Math.cos(a)*d,v=Math.sin(a)*d;
      kit.limb([u-.12,v,.03+i*.01],[u+.12,v+.04*(i%2?1:-1),.03+i*.01],.022,.022,bone,{seg:6});
    }
    kit.blob([.02,.04,.1],.09,.08,.08,bone,{seg:8});
    kit.blob([.09,.04,.09],.02,.02,.02,['#0a0806','#0a0806','#0a0806','#000000'],{seg:5});
    kit.draw();
  }

  rootLift(spot,{lift=0,turn=0}={}){
    const time=this.time(),kit=this.kit(spot,turn,45),up=lift*3;
    for(const [u,v] of [[-.45,-.45],[-.45,.45],[.45,-.45],[.45,.45]]){
      kit.line([[u,v,.1+up],[u*.7,v*.7,4.5]],'#4a3420',.05,{halo:false});
    }
    kit.shade([[-.55,-.55,.1+up],[.55,-.55,.1+up],[.55,.55,.1+up],[-.55,.55,.1+up]],wood);
    kit.shade([[.55,-.55,.0+up],[.55,.55,.0+up],[.55,.55,.1+up],[.55,-.55,.1+up]],wood);
    kit.shade([[-.55,.55,.0+up],[.55,.55,.0+up],[.55,.55,.1+up],[-.55,.55,.1+up]],wood);
    for(const v of [-.3,0,.3]) kit.line([[-.55,v,.11+up],[.55,v,.11+up]],'#2a1c10',.015,{halo:false});
    kit.limb([.45,.45,.1+up],[.45,.45,.8+up],.03,.03,wood,{seg:5});
    kit.lathe([.45,.45,.8+up],[.45,.45,.98+up],[[0,.06],[.5,.07],[1,.04]],['#ffe9b0','#e0b45e','#a77a32','#5c4019'],{seg:8});
    kit.draw();
    this.glow(this.place(spot,turn)(.45,.45,.9+up),.6,'#ffc873',.3+.05*Math.sin(time*7));
  }

  digger(spot,{turn=0,burrow=0,pose='idle',size=1}={}){
    const time=this.time(),sink=burrow*.55,kit=this.kit(spot,turn,50,size);
    const dig=pose==='attack'?Math.sin(time*14)*.12:Math.sin(time*3)*.03;
    const fur=['#6a5a4e','#4a3e36','#2e2622','#161210'];
    if(burrow>0) for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2;kit.blob([Math.cos(a)*.42,Math.sin(a)*.42,.04],.1,.08,.06*burrow+.02,dirt,{seg:5});
    }
    if(burrow<1){
      kit.blob([-.05,0,.32-sink],.36,.3,.3,fur,{seg:12});
      kit.blob([.3,0,.36-sink],.17,.16,.15,fur,{seg:10});
      kit.lathe([.42,0,.34-sink],[.56,0,.32-sink],[[0,.07],[1,.035]],['#e8a8a0','#c07870','#8a4a44','#4a2220'],{seg:8});
      for(const s of [-1,1]){
        kit.blob([.43,s*.07,.43-sink],.015,.02,.015,['#ffb0a0','#ff5a46','#a82a1a','#4a0e08'],{seg:5});
        const paw=[.42+dig*(s>0?1:-1),s*.3,.14-sink];
        kit.limb([.15,s*.22,.28-sink],paw,.07,.06,fur,{seg:7});
        for(let c=-1;c<=1;c++) kit.lathe([paw[0]+.02,paw[1]+c*.04,paw[2]],[paw[0]+.17,paw[1]+c*.05,paw[2]-.06],[[0,.022],[1,0]],bone,{seg:5});
      }
    }
    kit.draw();
  }

  sporeling(spot,{turn=0,puff=0,step=null,size=1}={}){
    const time=this.time(),phase=step??time*6,kit=this.kit(spot,turn,45,size);
    const bob=Math.abs(Math.sin(phase))*.04;
    for(const s of [-1,1]) kit.limb([0,s*.09,.3+bob],[Math.sin(phase)*s*.1,s*.1,.02],.05,.04,shroomStem,{seg:6});
    kit.lathe([0,0,.25+bob],[0,0,.6+bob],[[0,.17],[.6,.15],[1,.12]],shroomStem,{seg:10});
    const swell=1+puff*.25;
    kit.lathe([0,0,.55+bob],[0,0,.85+bob],[[0,.42*swell],[.4,.4*swell],[.8,.26*swell],[1,0]],sporeCap,{seg:14});
    for(let i=0;i<6;i++){const a=i*1.05;kit.blob([Math.cos(a)*.26*swell,Math.sin(a)*.26*swell,.7+bob],.035,.035,.02,['#fff6ff','#f0d8ff','#c8a0f0','#6a4a90'],{seg:5});}
    for(const s of [-1,1]) kit.blob([.15,s*.05,.47+bob],.015,.02,.02,['#fff6c8','#ffe08a','#c8a040','#5a4010'],{seg:5});
    kit.draw();
    const place=this.place(spot,turn,size);
    this.glow(place(0,0,.7),.6,'#a878e6',.18+puff*.3);
    if(puff>0){
      const r=this.game.sceneRenderer,{ctx,scale}=r;
      ctx.save();
      for(let i=0;i<18;i++){
        const a=i*2.399,d=(.3+puff*1.4)*((i%5)/5*.6+.4);
        const [x,y]=r.project(...place(Math.cos(a)*d,Math.sin(a)*d,.5+(i%4)*.12+puff*.3));
        ctx.fillStyle='#c8a0ff'+hex(.45*(1-puff*.6));
        ctx.beginPath();ctx.arc(x,y,scale*(.06+.05*(i%3))*(1+puff),0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
  }

  batSwarm(spot,{count=6,radius=.8,height=1.4,seed=0}={}){
    const time=this.time();
    const wing=['#4a3e4e','#302834','#1e1822','#0c0a0e'];
    for(let i=0;i<count;i++){
      const a=time*(1.6+i%3*.3)+i*(Math.PI*2/count)+seed;
      const at={x:spot.x+Math.cos(a)*radius*(.7+.3*Math.sin(i)),y:spot.y+Math.sin(a)*radius,elevation:this.ground(spot)+height+.25*Math.sin(time*3+i)};
      const kit=this.kit(at,a+Math.PI/2,40,.7);
      const flap=Math.sin(time*22+i*1.7);
      kit.blob([0,0,0],.09,.06,.06,wing,{seg:7});
      kit.blob([.08,0,.03],.05,.045,.045,wing,{seg:6});
      for(const s of [-1,1]){
        kit.blob([.11,s*.025,.06],.008,.012,.012,['#ffb0a0','#ff5a46','#a82a1a','#4a0e08'],{seg:4});
        kit.shade([[.04,s*.05,.02],[-.04,s*.05,.02],[-.1,s*.22,flap*.12],[0,s*.32,.06+flap*.16],[.06,s*.2,flap*.1]],wing);
      }
      kit.draw();
    }
  }

  boneCrawler(spot,{turn=0,collapse=0,step=null,size=1}={}){
    const time=this.time(),phase=step??time*9,kit=this.kit(spot,turn,45,size);
    const drop=collapse*.32;
    if(collapse<.98){
      kit.blob([.32,0,.34-drop],.13,.12,.12,bone,{seg:10});
      for(const s of [-1,1]) kit.blob([.43,s*.05,.35-drop],.02,.025,.025,['#c8ffb8','#7dff6a','#3a9a2a','#123a0a'],{seg:5});
      kit.lathe([.4,0,.24-drop],[.46,0,.22-drop],[[0,.06],[1,.04]],darkBone,{seg:6});
      for(let i=0;i<4;i++) kit.lathe([.18-i*.1,0,.3-drop],[.1-i*.1,0,.3-drop],[[0,.14-i*.015],[1,.13-i*.015]],bone,{seg:10,arc:[-Math.PI*.95,Math.PI*-.05]});
      kit.line([[.2,0,.34-drop],[-.32,0,.3-drop],[-.5,0,.18-drop]],bone[1],.03);
    }
    for(let leg=0;leg<6;leg++){
      const s=leg%2?1:-1,row=Math.floor(leg/2);
      const u=.12-row*.18,lift=Math.max(0,Math.sin(phase+leg*1.3))*.08*(1-collapse);
      const knee=[u+.05,s*(.32+collapse*.1),.32-drop*1.1+lift];
      const foot=[u+.12-row*.04+Math.sin(phase+leg)*.06*(1-collapse),s*(.48+collapse*.15),.02+lift*.5];
      kit.limb([u,s*.1,.28-drop],knee,.025,.02,bone,{seg:5});
      kit.limb(knee,foot,.02,.012,bone,{seg:5});
    }
    if(collapse>.6){
      kit.blob([.22+collapse*.1,.12,.08],.11,.1,.09,bone,{seg:8});
      for(let i=0;i<5;i++) kit.limb([-.2+i*.1,-.2+i*.07,.03],[-.05+i*.1,-.1+i*.05,.04],.02,.02,bone,{seg:5});
    }
    kit.draw();
    if(collapse>.3&&collapse<.99) this.glow(this.place(spot,turn,size)(0,0,.2),.5,'#7dff6a',.25*Math.sin(collapse*Math.PI));
  }

  shepherd(spot,{turn=0,pose='idle',phase2=false,size=1.8,cast=0}={}){
    const time=this.time(),kit=this.kit(spot,turn,55,size);
    const sway=Math.sin(time*1.4)*.04,raise=pose==='attack'||cast>0?Math.max(cast,.6):0;
    kit.lathe([0,0,.02],[-.04,0,1.15],[[0,.5],[.3,.38],[.7,.28],[1,.2]],rag,{seg:14,ratio:1.1});
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2,len=.12+.08*((i*7)%3)/2+.03*Math.sin(time*2+i);
      kit.shade([[Math.cos(a)*.48,Math.sin(a)*.5,.05],[Math.cos(a+.3)*.48,Math.sin(a+.3)*.5,.05],[Math.cos(a+.15)*.52,Math.sin(a+.15)*.54,.05-len]],rag);
    }
    kit.lathe([-.06,0,1.05],[-.06,0,1.3],[[0,.32],[.5,.3],[1,.2]],robe,{seg:12,ratio:1.15});
    kit.blob([.0+sway,0,1.42],.17,.15,.18,rag,{seg:12,shape:[[0,.6],[.3,.95],[.6,1],[.85,.8],[1,.3]]});
    kit.blob([.1+sway,0,1.38],.1,.1,.12,bone,{seg:10});
    for(const s of [-1,1]){
      kit.blob([.19+sway,s*.04,1.4],.012,.025,.02,['#c8fff0','#6affd8','#2a9a7a','#0a3a2a'],{seg:5});
      kit.line([[0+sway,s*.1,1.52],[-.08,s*.26,1.78],[-.02,s*.38,1.9],[-.16,s*.42,2.02]],darkBone[1],.035);
      kit.line([[-.06,s*.3,1.82],[.04,s*.42,1.86]],darkBone[1],.025);
    }
    const staffHand=[.32,.36,.85+raise*.55];
    const freeHand=[.3+raise*.2,-.34,.82+raise*.3];
    for(const [s,hand] of [[1,staffHand],[-1,freeHand]]){
      const shoulder=[0,s*.3,1.22],elbow=[(shoulder[0]+hand[0])/2,s*.4,(shoulder[2]+hand[2])/2-.08];
      kit.limb(shoulder,elbow,.09,.07,rag,{seg:7});
      kit.limb(elbow,hand,.07,.05,rag,{seg:7});
      kit.limb(hand,[hand[0]+.08,hand[1],hand[2]-.02],.035,.02,darkBone,{seg:5});
    }
    const top=[staffHand[0]+.05,staffHand[1],staffHand[2]+1.0];
    kit.limb([staffHand[0]-.02,staffHand[1],.02+raise*.5],top,.03,.025,wood,{seg:6});
    kit.line([top,[top[0]+.2,top[1],top[2]+.12],[top[0]+.36,top[1],top[2]],[top[0]+.32,top[1],top[2]-.12]],wood[1],.04);
    const lamp=[top[0]+.32,top[1],top[2]-.32+Math.sin(time*2.2)*.03];
    kit.line([[top[0]+.32,top[1],top[2]-.12],lamp],'#2a2420',.012,{halo:false});
    kit.lathe([lamp[0],lamp[1],lamp[2]-.12],[lamp[0],lamp[1],lamp[2]],[[0,.07],[.5,.09],[1,.05]],['#c8fff0','#6affd8','#2a9a7a','#0a3a2a'],{seg:8});
    kit.lathe([lamp[0],lamp[1],lamp[2]],[lamp[0],lamp[1],lamp[2]+.04],[[0,.06],[1,.03]],darkBone,{seg:8});
    kit.draw();
    const place=this.place(spot,turn,size);
    this.glow(place(...lamp),.9,'#6affd8',.45+.1*Math.sin(time*5));
    this.glow(place(.19,0,1.4),.4,'#6affd8',.25);
    const souls=phase2?6:3;
    for(let i=0;i<souls;i++){
      const a=time*(.9+i*.05)+i*Math.PI*2/souls,d=.85+.1*Math.sin(time*2+i);
      const p=place(Math.cos(a)*d,Math.sin(a)*d,1.1+.25*Math.sin(time*1.7+i*1.3));
      this.wisp({x:p[0],y:p[1],elevation:p[2]-.5},{size:.55,color:'#6affd8',tail:a+Math.PI/2});
    }
    if(cast>0) this.glow(place(freeHand[0],freeHand[1],freeHand[2]),.9*cast,'#6affd8',.5*cast);
  }

  wisp(spot,{size=1,color='#8ad8ff',tail=null}={}){
    const time=this.time(),r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=this.ground(spot)+.5*size+.08*Math.sin(time*2.4+spot.x)*size;
    const [x,y]=r.project(spot.x,spot.y,z);
    const rad=scale*.13*size;
    this.glow([spot.x,spot.y,z],.7*size,color,.4);
    ctx.save();
    const dir=tail??time*.7;
    for(let i=5;i>0;i--){
      const back=i*.06*size,wob=Math.sin(time*8+i)*.02*size;
      const [tx,ty]=r.project(spot.x-Math.cos(dir)*back+wob,spot.y-Math.sin(dir)*back,z+i*.03*size);
      ctx.fillStyle=color+hex(.12+.06*(5-i));
      ctx.beginPath();ctx.arc(tx,ty,rad*(1-i*.13),0,Math.PI*2);ctx.fill();
    }
    const g=ctx.createRadialGradient(x-rad*.3,y-rad*.3,0,x,y,rad);
    g.addColorStop(0,'#ffffff');g.addColorStop(.45,color);g.addColorStop(1,color+'00');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,rad,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#0a1a24';
    for(const s of [-1,1]){ctx.beginPath();ctx.ellipse(x+s*rad*.28,y-rad*.05,rad*.09,rad*.15,0,0,Math.PI*2);ctx.fill();}
    ctx.restore();
  }

  boneHound(spot,{turn=0,step=null,size=1,pose='idle'}={}){
    const time=this.time(),phase=step??time*10,kit=this.kit(spot,turn,45,size);
    const run=pose==='run'?1:.35,bob=Math.abs(Math.sin(phase))*.03*run;
    kit.line([[.32,0,.5+bob],[.1,0,.46+bob],[-.2,0,.44+bob],[-.36,0,.46+bob],[-.52,0,.56+bob+Math.sin(time*6)*.04]],bone[1],.035);
    for(let i=0;i<5;i++) kit.lathe([.12-i*.07,0,.4+bob],[.08-i*.07,0,.4+bob],[[0,.13-i*.012],[1,.12-i*.012]],bone,{seg:10,arc:[-Math.PI*.95,-Math.PI*.05],roll:0});
    kit.blob([-.3,0,.42+bob],.1,.12,.08,darkBone,{seg:8});
    kit.blob([.42,0,.58+bob],.12,.09,.1,bone,{seg:9});
    kit.lathe([.5,0,.55+bob],[.66,0,.52+bob],[[0,.06],[1,.035]],bone,{seg:7});
    kit.lathe([.5,0,.47+bob],[.62,0,.46+bob],[[0,.035],[1,.02]],darkBone,{seg:6});
    for(const s of [-1,1]){
      kit.blob([.52,s*.05,.62+bob],.018,.022,.018,['#c8f0ff','#6ac8ff','#2a6a9a','#0a2a3a'],{seg:5});
      kit.lathe([.38,s*.06,.66+bob],[.32,s*.08,.78+bob],[[0,.03],[1,0]],bone,{seg:5});
    }
    for(const [u,s,off] of [[.18,1,0],[.18,-1,Math.PI],[-.28,1,Math.PI],[-.28,-1,0]]){
      const swing=Math.sin(phase+off)*.14*run,lift=Math.max(0,Math.sin(phase+off))*.06*run;
      const knee=[u+swing*.4+(u<0?-.05:.04),s*.12,.24+lift];
      kit.limb([u,s*.1,.4+bob],knee,.03,.025,bone,{seg:5});
      kit.limb(knee,[u+swing,s*.12,.02+lift],.025,.02,bone,{seg:5});
    }
    kit.draw();
    this.glow(this.place(spot,turn,size)(.52,0,.62),.35,'#6ac8ff',.3);
  }
}

export function drawSummonerRobe(kit,{time=0,pace=0,side=0,front=0}={}){
  const flare=pace*.06+Math.max(0,-front)*.15;
  const hem=[];
  for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2,wave=Math.sin(time*(2.4+5*pace)+i*1.3)*.03;
    const back=Math.cos(a)<0?flare:0;
    hem.push([Math.cos(a)*(.27+back)-back*.6,Math.sin(a)*(.3+side*.1)+side*.08,.12+wave+(i%2?.04:0)]);
  }
  for(let i=0;i<16;i++){
    const a=i/16*Math.PI*2,b=(i+1)/16*Math.PI*2;
    kit.shade([[Math.cos(a)*.18,Math.sin(a)*.2,.58],[Math.cos(b)*.18,Math.sin(b)*.2,.58],hem[(i+1)%16],hem[i]],robe);
  }
  const rune=`hsl(${270+20*Math.sin(time*1.3)},90%,72%)`;
  kit.line([[.2,0,.56],[.26,0,.14]],rune,.014,{halo:false});
  for(const z of [.24,.4]) kit.line([[.235,-.06,z],[.25,0,z+.05],[.235,.06,z]],rune,.01,{halo:false});
  kit.lathe([0,0,.56],[0,0,.62],[[0,.185],[1,.18]],darkBone,{ratio:1.15,seg:12});
  kit.blob([.2,0,.59],.025,.05,.04,bone,{seg:7});
  for(const s of [-1,1]){
    kit.blob([-.01,s*.29,1.0],.1,.08,.06,bone,{seg:8,shape:[[0,.4],[.4,1],[.8,.9],[1,.3]]});
    kit.lathe([-.03,s*.3,1.05],[-.06,s*.36,1.17],[[0,.03],[1,0]],bone,{seg:5});
  }
}

export function drawSummonerHood(kit,{time=0,pace=0}={}){
  const hood=robe;
  kit.lathe([-.04,0,.92],[-.05,0,1.02],[[0,.29],[.6,.24],[1,.16]],hood,{seg:14,ratio:1.12,arc:[-Math.PI/2+.7,Math.PI*1.5-.7]});
  kit.blob([-.05,0,1.12],.16,.16,.17,hood,{seg:12,shape:[[0,.5],[.25,.92],[.55,1],[.8,.86],[1,.45]]});
  const sway=Math.sin(time*(2+4*pace))*.02;
  kit.lathe([-.12,0,1.2],[-.3-pace*.05,sway,1.12],[[0,.1],[.6,.06],[1,0]],hood,{seg:7});
  kit.blob([.05,0,1.09],.08,.095,.1,['#0a0810','#060509','#030204','#000000'],{seg:10});
  for(const s of [-1,1]) kit.line([[.02,s*.13,1.22],[-.04,s*.2,1.34],[.02,s*.24,1.42]],bone[1],.02);
  kit.blob([.13,0,1.26],.02,.035,.035,['#f0d8ff','#b878ff','#7038c8','#2a0c5a'],{seg:6});
}

function paintMeadow(ctx,rad){
  ctx.fillStyle='#3e6a2e';ctx.fillRect(-rad,-rad,rad*2,rad*2);
  for(let i=0;i<60;i++){
    const a=i*2.399,d=rad*Math.sqrt((i*.618)%1);
    const x=Math.cos(a)*d,y=Math.sin(a)*d*.8;
    ctx.strokeStyle=i%3?'#5e8a3a':'#86b454';ctx.lineWidth=2;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+2,y-6,x+(i%2?4:-3),y-12);ctx.stroke();
  }
  for(const [x,y,c] of [[-rad*.55,-rad*.3,'#ffe08a'],[rad*.5,rad*.35,'#f2ead6'],[rad*.3,-rad*.5,'#c8a0ff']]){
    ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,4,0,Math.PI*2);ctx.fill();
  }
  ctx.fillStyle='#5e4630';ctx.beginPath();ctx.ellipse(0,0,rad*.3,rad*.17,0,0,Math.PI*2);ctx.fill();
  const g=ctx.createRadialGradient(0,-2,0,0,0,rad*.22);
  g.addColorStop(0,'#000');g.addColorStop(.7,'#08060a');g.addColorStop(1,'#2a1e14');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,rad*.22,rad*.12,0,0,Math.PI*2);ctx.fill();
}
