import { clamp } from "../../core/math.js";
import { figureKit } from "../../characters/characters.js";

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

  holeEntrance(spot,{radius=.5,locked=false,seed=3}={}){
    const r=this.game.sceneRenderer,z=this.ground(spot),time=this.time();
    drawHole(r.ctx,(u,v)=>r.project(spot.x+u,spot.y+v,z),{radius,time,seed,unit:r.scale,glow:!locked});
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
    const tint=[['#110f14','#1c171b','#e0a070'],['#0e1418','#16222a','#5ad2ea'],['#1a0f0c','#2a1510','#ff7a3a'],['#1e0808','#2e0c0a','#ff4a1e']][depth%4];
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

  caveRock(spot,{rx=.7,ry=.6,height=2,seed=0,depth=0,pillar=false}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,z=this.ground(spot);
    const n=pillar?8:7,rings=[[],[],[]];
    const noise=i=>{const k=Math.sin(i*12.9898+seed*78.233)*43758.5453;return k-Math.floor(k);};
    for(let i=0;i<n;i++){
      const a=i/n*Math.PI*2+seed*.13,j=.82+noise(i)*.3;
      const u=Math.cos(a)*rx*j,v=Math.sin(a)*ry*j,lean=noise(i+9)-.5;
      rings[0].push([spot.x+u,spot.y+v,z]);
      rings[1].push([spot.x+u*(pillar?.74:.82)+lean*.08,spot.y+v*(pillar?.74:.8),z+height*(.42+noise(i+3)*.16)]);
      rings[2].push([spot.x+u*(pillar?.38:.5)-rx*.08,spot.y+v*(pillar?.38:.48)-ry*.06,z+height*(.88+noise(i+5)*.14)]);
    }
    const ember=Math.max(0,depth-1)/2;
    const tones=[['#16131a','#221d27','#2f2934','#3f3744','#564c58'],['#121619','#1b2226','#263035','#334047','#47575c'],
      ['#19130f','#261d18','#352821','#46362c','#5c4a3d'],['#1a0f12','#2a171a','#3a2124','#4d2d2d','#66403b']][depth%4];
    const faces=[];
    for(let band=0;band<2;band++) for(let i=0;i<n;i++){
      const k=(i+1)%n,pts=[rings[band][i],rings[band][k],rings[band+1][k],rings[band+1][i]];
      const mid=pts.reduce((m,p)=>m+p[0]+p[1],0)/4;
      const a=(i+.5)/n*Math.PI*2+seed*.13,light=Math.cos(a+2.35);
      faces.push({pts,mid,tone:clamp(Math.round(1.6+light*1.5)+band,0,4),band,i});
    }
    faces.sort((a,b)=>a.mid-b.mid);
    for(const f of faces){
      const flat=f.pts.map(p=>r.project(...p));
      r.surfaceFace(flat,tones[f.tone],seed*13+f.i,'stone');
      if(scale<18) continue;
      if(f.band===0 && ember>0 && (f.i+seed)%3===0){
        const [a,b,c,d]=flat,t=.3+noise(f.i)*.4;
        ctx.strokeStyle='#ff6a3a'+hex(.35+ember*.4);ctx.lineWidth=Math.max(1,scale*.022);
        ctx.beginPath();
        for(let k=0;k<=4;k++){
          const q=k/4,w=t+(k%2?.07:-.05)*(noise(f.i+k)+.4);
          const x=a[0]+(b[0]-a[0])*w+((d[0]+(c[0]-d[0])*w)-(a[0]+(b[0]-a[0])*w))*q*.85;
          const y=a[1]+(b[1]-a[1])*w+((d[1]+(c[1]-d[1])*w)-(a[1]+(b[1]-a[1])*w))*q*.85;
          k?ctx.lineTo(x,y):ctx.moveTo(x,y);
        }
        ctx.stroke();
      }else if(f.tone>=3 && f.band===1){
        const [a,,c]=flat;
        ctx.strokeStyle='#d8c9c21c';ctx.lineWidth=Math.max(.6,scale*.012);
        ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(c[0],c[1]);ctx.stroke();
      }
    }
    r.surfaceFace(rings[2].map(p=>r.project(...p)),tones[3],seed*13+40,'stone');
  }

  burrowHole(spot,{turn=0,burst=0}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,z=this.ground(spot),time=this.time();
    const place=this.place(spot,turn);
    const ring=(rad,lift,squash=1)=>Array.from({length:14},(_,i)=>{
      const a=i/14*Math.PI*2,j=1+.12*Math.sin(i*2.7+spot.x);
      return r.project(...place(Math.cos(a)*rad*j*.75,Math.sin(a)*rad*j*squash,lift));
    });
    const draw=(pts,fill)=>{ctx.fillStyle=fill;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();};
    draw(ring(.62,.01),'#2a2226');
    draw(ring(.5,.02),'#6f8a4a66');
    draw(ring(.42,.025),'#050307');
    const drip=.5+.5*Math.sin(time*2+spot.y);
    ctx.fillStyle='#9fc25a'+hex(.35+drip*.25);
    for(let i=0;i<5;i++){
      const [x,y]=r.project(...place(Math.cos(i*1.3)*.4*.75,Math.sin(i*1.3)*.42,.03));
      ctx.beginPath();ctx.ellipse(x,y+scale*.03*drip,scale*.025,scale*.04*(1+drip*.6),0,0,Math.PI*2);ctx.fill();
    }
    for(let i=0;i<6;i++){
      const a=i*1.05+spot.y,d=.62+(i%3)*.1;
      const [x,y]=r.project(...place(Math.cos(a)*d*.75,Math.sin(a)*d,.04));
      ctx.fillStyle=i%2?'#4a4048':'#625662';
      ctx.beginPath();ctx.ellipse(x,y,scale*.07,scale*.045,0,0,Math.PI*2);ctx.fill();
    }
    if(burst>0){
      const t=1-burst;
      for(let i=0;i<10;i++){
        const a=i*.63+turn,d=.3+t*1.4*(.6+(i%3)*.2),h=Math.sin(Math.min(1,t*1.4)*Math.PI)*(.4+(i%4)*.15);
        const [x,y]=r.project(...place(Math.cos(a)*d*.75,Math.sin(a)*d,h));
        ctx.fillStyle=(i%2?'#7a6c72':'#a39389')+hex(burst);
        ctx.beginPath();ctx.ellipse(x,y,scale*.06,scale*.05,i,0,Math.PI*2);ctx.fill();
      }
      const [cx,cy]=r.project(spot.x,spot.y,z+.4);
      const dust=ctx.createRadialGradient(cx,cy,0,cx,cy,scale*(.6+t*1.2));
      dust.addColorStop(0,'#9b8c84'+hex(burst*.5));dust.addColorStop(1,'#9b8c8400');
      ctx.fillStyle=dust;ctx.fillRect(cx-scale*2,cy-scale*2,scale*4,scale*4);
    }
  }

  caveLight(spot,{kind='ember',seed=0}={}){
    const time=this.time(),pulse=.75+.25*Math.sin(time*(kind==='ember'?2.6:1.5)+seed);
    if(kind==='shroom'){this.glowShrooms(spot,{seed,count:6});return;}
    const kit=this.kit(spot,seed,42);
    if(kind==='crystal'){
      const shard=['#e9d9ff','#a98be6','#6a4fb0','#2e2150'];
      for(let i=0;i<5;i++){
        const a=i*1.26+seed,d=i?.12:0,h=i?.35+(i%3)*.12:.7;
        kit.lathe([Math.cos(a)*d,Math.sin(a)*d,0],[Math.cos(a)*d*2.4,Math.sin(a)*d*2.4,h],[[0,.07],[.75,.05],[1,0]],shard,{seg:5});
      }
      kit.draw();
      this.glow(this.place(spot)(0,0,.4),1.1,'#9a78ff',.28*pulse);
      return;
    }
    if(kind==='root'){
      kit.limb([0,0,0],[.05,.02,.9],.05,.03,wood,{seg:5});
      kit.lathe([.05,.02,.9],[.05,.02,1.12],[[0,.07],[.5,.09],[1,.05]],['#ffe9b0','#e0b45e','#a77a32','#5c4019'],{seg:8});
      kit.draw();
      this.glow(this.place(spot)(.05,.02,1),.9,'#ffc873',.3*pulse);
      return;
    }
    const r=this.game.sceneRenderer,{ctx,scale}=r,z=this.ground(spot);
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(let i=0;i<5;i++){
      const a=i*1.31+seed*.7+Math.sin(i*3.1)*.4,len=.45+((i*7+seed)%4)*.17;
      const pts=[];
      for(let k=0;k<=5;k++){
        const t=k/5,bend=Math.sin(k*2.3+i*1.7+seed)*.12*t;
        pts.push(r.project(spot.x+Math.cos(a)*len*t-Math.sin(a)*bend,spot.y+Math.sin(a)*len*t+Math.cos(a)*bend,z+.02));
      }
      for(const [color,width] of [['#ff5a28',.05],['#ffd08a',.016]]){
        ctx.strokeStyle=color+hex((color==='#ff5a28'?.55:.6)*pulse);ctx.lineWidth=Math.max(width*20,scale*width)*(1-i*.08);
        ctx.beginPath();pts.forEach(([x,y],k)=>k?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
      }
    }
    ctx.restore();
    this.glow([spot.x,spot.y,z+.3],1.3,'#ff5a28',.26*pulse);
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

  grubNest(spot,{turn=0,size=1}={}){
    const kit=this.kit(spot,turn,35,size);
    for(let i=0;i<18;i++){
      const a=i/18*Math.PI*2;
      const rx=1.45+.18*Math.sin(i*2.7),ry=1.05+.14*Math.cos(i*2.1);
      const u=Math.cos(a)*rx,v=Math.sin(a)*ry;
      kit.blob([u,v,.05],.22+.08*(i%3),.16+.06*(i%2),.07+.03*(i%3),dirt,{seg:6});
      if(i%3===0) kit.limb([u*.55,v*.55,.02],[u*.95,v*.95,.09],.035,.02,wood,{seg:5});
    }
    kit.shade([[-1.2,-.7,0],[1.2,-.7,0],[1.35,.75,0],[-1.35,.75,0]],['#4a3424','#3a2818','#2a1c12','#1a120c']);
    for(let i=0;i<7;i++){
      const a=i*1.1+.3;
      const u=Math.cos(a)*(.55+i%2*.35),v=Math.sin(a)*(.35+i%3*.12);
      kit.lathe([u,v,.01],[u,v,.18+.08*(i%2)],[[0,.14],[.4,.16],[1,0]],['#eadfca','#d2c2a0','#8f7f62','#4a4030'],{seg:8});
    }
    for(let i=0;i<5;i++){
      const a=i*1.26+.5;
      const u=Math.cos(a)*1.05,v=Math.sin(a)*.72;
      kit.lathe([u,v,.03],[u,v,.22],[[0,.12],[.5,.14],[1,.05]],['#d8c8a6','#b8a47c','#7a6a52','#3e3528'],{seg:8});
      kit.blob([u,v,.18],.08,.07,.05,['#efe2c0aa','#d8c8a699','#00000000','#00000000'],{seg:6});
    }
    for(let i=0;i<9;i++){
      const a=i*.72+.1,u=Math.cos(a)*.75,v=Math.sin(a)*.45;
      kit.line([[u,v,.04],[u*.7,v*.7,.16],[u*1.1,v*1.1,.03]],'#9a8a70',.012,{halo:false});
    }
    kit.draw();
  }

  grubMother(spot,{turn=0,pose='idle',phase2=false,spit=0,size=1.9,tear=0,half=false,coil=0,sleep=0,wake=0}={}){
    const time=this.time(),kit=this.kit(spot,turn,55,size);
    const pale=phase2?['#f6e2d2','#e0b8a4','#b07e6e','#5e3a32']:['#fbf3dc','#e6d6ae','#b4a078','#5e5238'];
    const crease=phase2?'#9a4a3a':'#a8946a';
    const rear=pose==='attack'||spit>0?Math.max(spit,.5):0;
    const count=11,segs=[];
    const breath=sleep>0?Math.sin(time*1.35)*.03*sleep:0;
    const twitch=sleep>.5 && Math.sin(time*2.4)>0.96?Math.sin(time*28)*.04*sleep:0;
    const coilAmt=half?0:Math.max(coil*.35,sleep*.26);
    for(let i=0;i<count;i++){
      const s=i/(count-1);
      const wave=Math.sin(time*2.2-s*5)*.12*(1-s*.3)*(1-sleep*.6)+twitch*(1-s);
      const lift=s>.62?(s-.62)/.38:0;
      const u=(-1.25+s*2.2-lift*lift*rear*.5)*(1-coilAmt*.58);
      const h=.42*(1-sleep*.22)+Math.sin(time*3.1-s*6)*.025+lift*lift*rear*.95+breath*(.4+.6*Math.sin(s*Math.PI));
      let rad=.3+.22*Math.sin(Math.PI*Math.min(1,s*1.08))-(s>.9?(s-.9)*1.4:0)+breath*.5;
      if(half) rad=s<.12?.3+s*1.6:rad;
      rad*=1-tear*.75*Math.exp(-(((s-.48)/.09)**2));
      segs.push({u,v:wave+Math.sin(s*Math.PI*1.6)*coilAmt*.43,h:Math.max(h,rad*.85),rad,s});
    }
    for(const {u,v,h,rad,s} of segs){
      if(tear>.98&&Math.abs(s-.48)<.06) continue;
      const wound=tear>0&&Math.abs(s-.48)<.12;
      kit.blob([u,v,h],rad*.62,rad,rad*.92,wound?['#e8907a','#b8524a','#7a2a28','#3a0e0e']:pale,{seg:12});
      if(s>.05&&s<.96) kit.line(Array.from({length:7},(_,k)=>{const a=-Math.PI/2+(k-3)*.45;return [u+rad*.02,v+Math.cos(a+Math.PI/2)*rad*1.01,h+Math.sin(a+Math.PI/2)*rad*.95];}),crease,.012,{halo:false});
      if(s>.15&&s<.8) for(const side of [-1,1]) kit.blob([u,v+side*rad*.75,.07],.05,.05,.06,pale,{seg:6});
    }
    for(let i=1;i<count-2;i++){
      const a=segs[i],b=segs[i+1];
      kit.line([[a.u,a.v,a.h+a.rad*.88],[b.u,b.v,b.h+b.rad*.88]],phase2?'#c8544488':'#8a7a4e66',.05,{halo:false});
    }
    if(half){
      const tail=segs[0];
      kit.blob([tail.u-tail.rad*.5,tail.v,tail.h],.04,tail.rad*.8,tail.rad*.75,['#e8907a','#b8524a','#7a2a28','#3a0e0e'],{seg:10});
    }
    const head=segs[count-1];
    const sleepMouth=sleep>.2?.012:0;
    const open=Math.max(sleepMouth,.06+spit*.12+(pose==='attack'?.05:0)-sleep*.05);
    const mouth=[head.u+head.rad*.55,head.v,head.h+rear*.08];
    kit.blob(mouth,.03,open+.05,open+.04,['#3a0e10','#24080a','#140405','#000000'],{seg:10});
    for(let k=0;k<10;k++){
      const a=k/10*Math.PI*2,rr=open+.06;
      kit.lathe([mouth[0]-.01,mouth[1]+Math.cos(a)*rr,mouth[2]+Math.sin(a)*rr],[mouth[0]+.07,mouth[1]+Math.cos(a)*rr*.55,mouth[2]+Math.sin(a)*rr*.55],[[0,.022],[1,0]],bone,{seg:4});
    }
    for(let k=0;k<6;k++){
      const a=k/6*Math.PI*2+.3;
      kit.lathe([head.u+head.rad*.3,head.v+Math.cos(a)*head.rad*.75,head.h+Math.sin(a)*head.rad*.7],[head.u+head.rad*.55,head.v+Math.cos(a)*head.rad*.95,head.h+Math.sin(a)*head.rad*.9],[[0,.02],[1,0]],pale,{seg:4});
    }
    if(sleep>.15){
      for(let i=0;i<4;i++){
        const a=time*.35+i*1.7;
        const p=segs[2+i*2];
        if(!p) continue;
        const mu=p.u+Math.cos(a)*p.rad*.5;
        const mv=p.v+Math.sin(a)*p.rad*.7;
        const mh=.06+((time*.25+i*.31)%1)*.03;
        kit.blob([mu,mv,mh],.05,.035,.03,['#f6ead0','#dfc89a','#9d8658','#4e4228'],{seg:6});
      }
    }
    kit.draw();
    const place=this.place(spot,turn,size);
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    ctx.save();
    for(let i=1;i<count;i+=2){
      const {u,v,h,rad}=segs[i];
      const [x,y]=r.project(...place(u-rad*.1,v-rad*.35,h+rad*.7));
      ctx.fillStyle='#ffffff55';ctx.beginPath();ctx.ellipse(x,y,scale*size*rad*.18,scale*size*rad*.08,-.4,0,Math.PI*2);ctx.fill();
    }
    if(sleep>.25){
      ctx.textAlign='center';
      ctx.lineJoin='round';
      for(let i=0;i<3;i++){
        const p=((time*.3+i*.34)%1);
        const head=segs[count-1];
        const [x,y]=r.project(...place(head.u+.1+p*.35,head.v-.2-p*.25,head.h+head.rad+.35+p*.9));
        const big=Math.max(14,Math.round(scale*size*(.2+i*.06)));
        ctx.font=`700 ${big}px monospace`;
        ctx.globalAlpha=sleep*Math.sin(p*Math.PI)*.95;
        ctx.lineWidth=Math.max(2,big*.16);
        ctx.strokeStyle='#120c14';ctx.strokeText('z',x,y);
        ctx.fillStyle='#eaf6dc';ctx.fillText('z',x,y);
      }
      ctx.globalAlpha=1;
    }
    if(wake>0 && wake<1){
      const [x,y]=r.project(...place(.9,0,1.1));
      ctx.strokeStyle='#f6e7be'+hex(.35*(1-wake));
      ctx.lineWidth=Math.max(1,scale*.02);
      ctx.beginPath();ctx.arc(x,y,scale*size*(.25+wake*.55),0,Math.PI*2);ctx.stroke();
    }
    for(let k=0;k<4;k++){
      const drip=(time*.7+k*.25)%1;
      const [x,y]=r.project(...place(mouth[0]+.02,mouth[1]+(k-1.5)*.05,mouth[2]-open-drip*.4));
      ctx.fillStyle='#d8e6a0aa';ctx.beginPath();ctx.arc(x,y,scale*size*.018*(1-drip*.5),0,Math.PI*2);ctx.fill();
    }
    if(spit>0) this.glow(place(...mouth),.6*spit,'#d8e6a0',.35*spit);
    ctx.restore();
  }

  maggot(spot,{turn=0,step=null,size=.55,flying=0}={}){
    const time=this.time(),phase=step??time*9,kit=this.kit(spot,turn,40,size);
    const pale=['#fbf3dc','#e6d6ae','#b4a078','#5e5238'];
    for(let i=0;i<6;i++){
      const s=i/5,rad=.12+.08*Math.sin(Math.PI*Math.min(1,s*1.1));
      const wave=Math.sin(phase-s*4)*.08;
      const squash=1+.15*Math.sin(phase*1.5-s*3);
      kit.blob([-.35+s*.7*squash,wave,.14+flying*(1-Math.abs(s-.5))*.1],rad*.7,rad,rad*.9,pale,{seg:8});
    }
    kit.blob([.4,Math.sin(phase-4)*.08,.15],.03,.06,.05,['#3a0e10','#24080a','#140405','#000000'],{seg:6});
    for(const side of [-1,1]) kit.lathe([.4,side*.05,.2],[.48,side*.07,.2],[[0,.015],[1,0]],bone,{seg:4});
    kit.draw();
  }

  worm(spot,{turn=0,emerge=1,step=null,size=1,bite=0}={}){
    const time=this.time(),phase=step??time*3,kit=this.kit(spot,turn,45,size);
    const flesh=['#d89088','#a8645c','#743e3a','#3a1a18'];
    const band=['#c8786e','#94524a','#5e302c','#2c1210'];
    const count=14,pts=[];
    for(let i=0;i<count;i++){
      const s=i/(count-1);
      let u,v,h;
      if(emerge>0){
        const up=s*1.5*emerge;
        const bend=Math.max(0,s-.6)/.4;
        u=Math.sin(phase+s*3)*.12*s+bend*bend*(.45+bite*.35);
        v=Math.cos(phase*.8+s*2.4)*.1*s;
        h=up-bend*bend*(.25-bite*.1);
      }else{
        u=-.9+s*1.8;v=Math.sin(phase*2-s*6)*.18;h=.1;
      }
      pts.push([u,v,Math.max(h,.08)]);
    }
    pts.forEach(([u,v,h],i)=>{
      const s=i/(count-1),rad=.13-(s>.85?(s-.85)*.35:0)+(i===9?.03:0);
      kit.blob([u,v,h],rad,rad,rad*1.05,i===8||i===9?band:flesh,{seg:9});
    });
    const head=pts[count-1],neck=pts[count-2];
    const dir=[head[0]-neck[0],head[1]-neck[1],head[2]-neck[2]],len=Math.hypot(...dir)||1;
    const tip=[head[0]+dir[0]/len*.1,head[1]+dir[1]/len*.1,head[2]+dir[2]/len*.1];
    kit.blob(tip,.05,.09,.09,['#3a0e10','#24080a','#140405','#000000'],{seg:8});
    for(let k=0;k<8;k++){
      const a=k/8*Math.PI*2,o=.07+bite*.04;
      kit.lathe([tip[0],tip[1]+Math.cos(a)*o,tip[2]+Math.sin(a)*o],[tip[0]+dir[0]/len*.08,tip[1]+Math.cos(a)*o*.4,tip[2]+Math.sin(a)*o*.4],[[0,.016],[1,0]],bone,{seg:4});
    }
    if(emerge>0) for(let k=0;k<9;k++){
      const a=k/9*Math.PI*2;
      kit.blob([Math.cos(a)*.24,Math.sin(a)*.24,.03],.08,.07,.05+.03*emerge,dirt,{seg:5});
    }
    kit.draw();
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
  for(let i=0;i<220;i++){
    const a=i*2.399,d=rad*Math.sqrt(((i*.618)%1)*.95+.03);
    const x=Math.cos(a)*d,y=Math.sin(a)*d;
    ctx.strokeStyle=['#5e8a3a','#4e7a30','#86b454','#6a9a40'][i%4];ctx.lineWidth=2;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+2,y-5,x+(i%2?4:-3),y-10-(i%3)*3);ctx.stroke();
  }
  for(const [x,y,c] of [[-rad*.62,-rad*.3,'#ffe08a'],[rad*.55,rad*.45,'#f2ead6'],[rad*.35,-rad*.62,'#c8a0ff'],[-rad*.4,rad*.6,'#f2ead6']]){
    ctx.fillStyle=c;for(let k=0;k<5;k++){ctx.beginPath();ctx.arc(x+Math.cos(k*1.26)*3,y+Math.sin(k*1.26)*3,2.6,0,Math.PI*2);ctx.fill();}
    ctx.fillStyle='#ffcf3a';ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fill();
  }
  const k=rad*.75;
  drawHole(ctx,(u,v)=>[(u-v)*k*.866,(u+v)*k*.5],{radius:.5,time:0,seed:3,unit:k,glow:false});
}

function drawHole(ctx,at,{radius=.5,time=0,seed=3,unit=60,glow=true}={}){
  const noise=i=>{const k=Math.sin(i*12.9898+seed*78.233)*43758.5453;return k-Math.floor(k);};
  const n=40;
  const edge=Array.from({length:n},(_,i)=>{
    const a=i/n*Math.PI*2;
    const jag=.13*Math.sin(a*3+seed)+.08*Math.sin(a*5+seed*2.3)+(noise(i)-.5)*.09+(i%7===3?.07:0);
    return [Math.cos(a),Math.sin(a),1+jag];
  });
  const ring=(scale,du=0,dv=0)=>edge.map(([c,s,k])=>at(c*radius*k*scale+du,s*radius*k*scale+dv));
  const path=pts=>{ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();};
  ctx.save();
  path(edge.map(([c,s],i)=>at(c*radius*(1.75+.25*noise(i+3)),s*radius*(1.75+.25*noise(i+3)))));
  ctx.fillStyle='#2f5222';ctx.fill();
  path(edge.map(([c,s,k],i)=>at(c*radius*(1.28+.1*k+.12*noise(i+11)),s*radius*(1.28+.1*k+.12*noise(i+11)))));
  ctx.fillStyle='#8a6e4e';ctx.fill();
  path(ring(1.16));ctx.fillStyle='#a08462';ctx.fill();
  for(let i=0;i<26;i++){
    const a=noise(i+40)*Math.PI*2,d=radius*(1.15+noise(i+60)*.45);
    const [x,y]=at(Math.cos(a)*d,Math.sin(a)*d);
    const s=unit*radius*(.03+.04*noise(i+80));
    ctx.fillStyle=i%3?'#6e5a44':'#b8a488';ctx.beginPath();ctx.ellipse(x,y,s,s*.7,noise(i)*3,0,Math.PI*2);ctx.fill();
  }
  ctx.strokeStyle='#4a3828';ctx.lineCap='round';
  for(let i=0;i<n;i+=5){
    const [c,s,k]=edge[(i+seed)%n];
    let u=c*radius*k,v=s*radius*k;
    ctx.lineWidth=Math.max(1,unit*.012);
    ctx.beginPath();ctx.moveTo(...at(u,v));
    for(let step=0;step<3;step++){
      const bend=(noise(i*3+step)-.5)*.7;
      const len=radius*(.18+.12*noise(i+step*5));
      u+=(c*Math.cos(bend)-s*Math.sin(bend))*len;v+=(s*Math.cos(bend)+c*Math.sin(bend))*len;
      ctx.lineTo(...at(u,v));
      if(step===1){ctx.moveTo(...at(u,v));ctx.lineTo(...at(u+s*len*.6,v-c*len*.6));ctx.moveTo(...at(u,v));}
    }
    ctx.stroke();
  }
  path(ring(1.07));ctx.fillStyle='#6e6a64';ctx.fill();
  path(ring(1.0,radius*.04,radius*.04));ctx.fillStyle='#3a3632';ctx.fill();
  const inner=ring(.94,radius*.07,radius*.07);
  path(inner);
  const [cx,cy]=at(radius*.08,radius*.08);
  const g=ctx.createRadialGradient(cx,cy,0,cx,cy,unit*radius*1.1);
  g.addColorStop(0,'#000000');g.addColorStop(.7,'#030204');g.addColorStop(1,'#14100c');
  ctx.fillStyle=g;ctx.fill();
  ctx.lineCap='round';
  for(let i=0;i<70;i++){
    const a=noise(i+100)*Math.PI*2,d=radius*(1.55+noise(i+200)*.55);
    const sway=Math.sin(time*1.6+i)*.02;
    const [x,y]=at(Math.cos(a)*d,Math.sin(a)*d);
    const h=unit*(.1+.1*noise(i+300));
    ctx.strokeStyle=['#4e7a30','#5e8a3a','#86b454','#3e6a2a'][i%4];ctx.lineWidth=Math.max(1,unit*.014);
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+sway*unit,y-h*.5,x+(noise(i+400)-.5)*h*.6+sway*unit*2,y-h);ctx.stroke();
  }
  for(let i=0;i<10;i++){
    const a=noise(i+500)*Math.PI*2,d=radius*(1.2+noise(i+600)*.2);
    const [x,y]=at(Math.cos(a)*d,Math.sin(a)*d);
    const h=unit*(.12+.06*noise(i+700));
    ctx.strokeStyle='#5e8a3a';ctx.lineWidth=Math.max(1,unit*.012);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(noise(i)-.5)*h*.4,y-h);ctx.stroke();
  }
  if(glow){
    const pulse=.06+.04*Math.sin(time*1.4);
    const gg=ctx.createRadialGradient(cx,cy,0,cx,cy,unit*radius*1.2);
    gg.addColorStop(0,'#7a5aff'+hex(pulse*2));gg.addColorStop(1,'#7a5aff00');
    ctx.globalCompositeOperation='lighter';ctx.fillStyle=gg;ctx.fillRect(cx-unit*radius*1.3,cy-unit*radius*1.3,unit*radius*2.6,unit*radius*2.6);
  }
  ctx.restore();
}
