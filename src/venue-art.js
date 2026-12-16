import { clamp } from "./math.js";
import { figureKit } from "./characters.js";

const quietVenue=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const feltGreen=['#3f8a5c','#2c6a45','#1d4a31','#10291b'];
const feltRed=['#9c3a3f','#77272e','#521a20','#2d0e12'];
const rail=['#a46c42','#7b4b2b','#55311b','#2f1a0e'];
const brass=['#ffe3a1','#e0b45e','#a77a32','#5c4019'];
const cabinet=['#3a3550','#2a253b','#1b1727','#0e0b15'];

export class VenueArt {
  constructor(game){
    this.game=game;
  }

  kit(spot,turn=0,ink=36,size=1){
    const {game}=this,r=game.sceneRenderer;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    return figureKit(r,(u,v,h)=>[spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size],{ink});
  }

  box(kit,[u,v,h],[w,d,t],ramp){
    const x0=u-w/2,x1=u+w/2,y0=v-d/2,y1=v+d/2,z0=h,z1=h+t;
    kit.shade([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],ramp);
    kit.shade([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]],ramp);
    kit.shade([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],ramp);
    kit.shade([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]],ramp);
    kit.shade([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],ramp);
  }

  glow(x,y,z,radius,color,alpha){
    const {ctx,scale}=this.game.sceneRenderer;
    const [sx,sy]=this.game.sceneRenderer.project(x,y,z);
    const size=Math.max(1,scale*radius);
    const halo=ctx.createRadialGradient(sx,sy,0,sx,sy,size);
    halo.addColorStop(0,color+Math.round(clamp(alpha,0,1)*255).toString(16).padStart(2,'0'));
    halo.addColorStop(1,color+'00');
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    ctx.fillStyle=halo;
    ctx.fillRect(sx-size,sy-size,size*2,size*2);
    ctx.restore();
  }

  restStone(spot,lit=false){
    const {game}=this,time=game.time;
    const kit=this.kit(spot,.4);
    const stone=['#b8aea4','#8b8079','#5e5552','#37302f'];
    kit.lathe([0,0,0],[0,0,.14],[[0,.46],[1,.4]],['#7d736c','#5a514d','#3d3634','#221d1c'],{seg:12,ratio:1.1});
    kit.lathe([0,0,.12],[.02,.01,1.02],[[0,.21],[.3,.2],[.7,.16],[.92,.12],[1,.02]],stone,{seg:9,ratio:1.45});
    for(let i=0;i<5;i++){
      const z=.3+i*.14;
      kit.line([[.17,-.08+i%2*.04,z],[.18,.05-i%2*.03,z+.05]],lit?'#ffcf7a':'#4a403d',.012,{halo:false});
    }
    kit.blob([.19,0,.78],.03,.05,.05,lit?['#fff3c8','#ffcf7a','#d79a45','#7a4c1e']:['#6e6460','#4d4542','#332d2b','#1f1a19'],{seg:6});
    kit.draw();
    if(lit){
      const pulse=quietVenue?.matches?1:.82+.18*Math.sin(time*2.4);
      this.glow(spot.x,spot.y,(spot.elevation??game.world.groundHeight(spot.x,spot.y))+.8,1.3,'#ffb45e',.42*pulse);
      if(!quietVenue?.matches){
        const {ctx,scale}=game.sceneRenderer;
        ctx.save();
        ctx.font=Math.max(7,scale*.2)+'px monospace';
        ctx.fillStyle='#ffd99a';
        for(let i=0;i<5;i++){
          const rise=(time*.35+i/5)%1;
          ctx.globalAlpha=(1-rise)*.7;
          ctx.fillText('01<>+'[i],...game.sceneRenderer.project(spot.x+Math.sin(i*2.1)*.3,spot.y+Math.cos(i*1.7)*.3,
            (spot.elevation??0)+.6+rise*1.4));
        }
        ctx.restore();
      }
    }
  }

  fogWall(gate,{width=2.4,height=2.2,clearing=0,angle}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietVenue?.matches?0:game.time;
    const z=gate.elevation??game.world.groundHeight(gate.x,gate.y);
    const along=angle??gate.angle??0,c=Math.cos(along),s=Math.sin(along);
    const fade=1-clamp(clearing,0,1);
    if(fade<=0) return;
    ctx.save();
    for(let band=0;band<6;band++){
      const offset=(band-2.5)*.05;
      ctx.beginPath();
      for(let i=0;i<=28;i++){
        const t=i/28-.5;
        const wave=Math.sin(t*8+time*1.4+band*1.3)*.07;
        const top=height*(.78+.22*Math.sin(t*4.5+time*.8+band)*Math.cos(t*Math.PI));
        const [x,y]=r.project(gate.x+c*t*width-s*(offset+wave),gate.y+s*t*width+c*(offset+wave),z+top*(1-Math.abs(t)*.5));
        i?ctx.lineTo(x,y):ctx.moveTo(x,y);
      }
      for(let i=28;i>=0;i--){
        const t=i/28-.5;
        ctx.lineTo(...r.project(gate.x+c*t*width-s*offset,gate.y+s*t*width+c*offset,z));
      }
      ctx.closePath();
      const [top,bottom]=[r.project(gate.x,gate.y,z+height),r.project(gate.x,gate.y,z)];
      const veil=ctx.createLinearGradient(top[0],top[1],bottom[0],bottom[1]);
      veil.addColorStop(0,'#aebdc800');
      veil.addColorStop(.45,'#aebdc8'+Math.round(fade*(band%2?60:85)).toString(16).padStart(2,'0'));
      veil.addColorStop(1,'#d7e2e8'+Math.round(fade*120).toString(16).padStart(2,'0'));
      ctx.fillStyle=veil;
      ctx.fill();
    }
    ctx.font=Math.max(7,scale*.18)+'px monospace';
    ctx.fillStyle='#f4fbff';
    for(let i=0;i<14;i++){
      const t=(i/14-.5)+Math.sin(time*.7+i)*.02;
      const rise=(time*.4+i*.37)%1;
      ctx.globalAlpha=fade*(1-rise)*.5;
      ctx.fillText('~',...r.project(gate.x+c*t*width,gate.y+s*t*width,z+rise*height));
    }
    ctx.restore();
  }

  fogVeil(bounds,{amount=1,seed=0}={}){
    if(amount<=0) return;
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietVenue?.matches?0:game.time;
    const [west,north,east,south]=bounds;
    const z=game.world.groundHeight((west+east)/2,(north+south)/2);
    const strength=clamp(amount,0,1);
    ctx.save();
    ctx.beginPath();
    for(const [x,y] of [[west,north],[east,north],[east,south],[west,south]]) ctx.lineTo(...r.project(x,y,z+.4));
    ctx.closePath();
    ctx.globalAlpha=strength*.88;
    ctx.fillStyle='#4d5862';
    ctx.fill();
    const count=Math.ceil((r.width<600 || quietVenue?.matches?18:48)*Math.max(.4,game.profile.effectStrength/100));
    for(let i=0;i<count;i++){
      const hash=Math.sin(i*12.9898+seed*78.233)*43758.5453,u=hash-Math.floor(hash);
      const hash2=Math.sin(i*39.346+seed*11.135)*24634.6345,v=hash2-Math.floor(hash2);
      const x=west-.4+(east-west+.8)*((u+time*.01*(i%3+1))%1),y=north-.4+(south-north+.8)*v;
      const [sx,sy]=r.project(x,y,z+.5+Math.sin(time*.5+i)*.25);
      const size=scale*(1.1+u*1.5);
      const puff=ctx.createRadialGradient(sx,sy,0,sx,sy,size);
      const tone=['#9aa7b0','#7d8a94','#b6c0c6'][i%3];
      puff.addColorStop(0,tone+'b0');
      puff.addColorStop(.6,tone+'50');
      puff.addColorStop(1,tone+'00');
      ctx.globalAlpha=strength*.85;
      ctx.fillStyle=puff;
      ctx.fillRect(sx-size,sy-size,size*2,size*2);
    }
    ctx.restore();
  }

  casinoSign(spot,{turn=0,label='Casino'}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=game.time;
    const kit=this.kit(spot,turn,40);
    for(const post of [-.55,.55]) kit.limb([0,post,0],[0,post,1.7],.05,.045,['#6f6a72','#4c4850','#34313a','#1d1b21'],{seg:7});
    const board=[[0,-1.0,2.05],[0,.62,2.05],[0,.62,2.35],[0,1.18,1.78],[0,.62,1.2],[0,.62,1.5],[0,-1.0,1.5]];
    kit.panel(board.map(([u,v,h])=>[u-.02,v,h]),'#1a1424');
    kit.panel(board,'#2d1f3d');
    kit.draw();
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    const at=(v,h)=>r.project(spot.x-s*v+c*.04,spot.y+c*v+s*.04,z+h);
    const outline=[...board,board[0]];
    const flicker=quietVenue?.matches?1:(Math.sin(time*23)>-.85?1:.4);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const [width,alpha] of [[.16,.25],[.07,.5],[.025,1]]){
      ctx.strokeStyle='#ff4fd8';
      ctx.globalAlpha=alpha*flicker;
      ctx.lineWidth=Math.max(1,scale*width);
      ctx.lineJoin='round';
      ctx.beginPath();
      outline.forEach(([,v,h],i)=>{const [x,y]=at(v,h);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
      ctx.stroke();
    }
    const bulbs=[];
    for(let i=1;i<outline.length;i++){
      const [,v0,h0]=outline[i-1],[,v1,h1]=outline[i];
      const count=Math.max(1,Math.round(Math.hypot(v1-v0,h1-h0)/.16));
      for(let k=0;k<count;k++){const t=k/count;bulbs.push([v0+(v1-v0)*t,h0+(h1-h0)*t]);}
    }
    bulbs.forEach(([v,h],i)=>{
      const on=quietVenue?.matches||Math.floor(time*6+i)%3!==0;
      const [x,y]=at(v,h+.0);
      ctx.globalAlpha=on?1:.18;
      ctx.fillStyle=i%2?'#ffe27a':'#fff6d6';
      ctx.beginPath();ctx.arc(x,y,Math.max(1.2,scale*.035),0,Math.PI*2);ctx.fill();
      if(on){
        const halo=ctx.createRadialGradient(x,y,0,x,y,scale*.14);
        halo.addColorStop(0,'#ffd76a88');halo.addColorStop(1,'#ffd76a00');
        ctx.fillStyle=halo;ctx.fillRect(x-scale*.14,y-scale*.14,scale*.28,scale*.28);
      }
    });
    const [tx,ty]=at(-.18,1.78);
    ctx.globalAlpha=flicker;
    ctx.font='700 '+Math.max(10,scale*.42)+'px system-ui, sans-serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    for(const [blur,color] of [[scale*.25,'#ff4fd8'],[scale*.08,'#ff9bf0'],[0,'#fff1fd']]){
      ctx.shadowColor=color;ctx.shadowBlur=blur;ctx.fillStyle=color;
      ctx.fillText(label.toUpperCase(),tx,ty);
    }
    ctx.restore();
    this.glow(spot.x,spot.y,z+1.8,2.4,'#ff4fd8',.22*flicker);
  }

  slotMachine(spot,{turn=0,spinning=false}={}){
    const {game}=this,time=game.time;
    const kit=this.kit(spot,turn);
    this.box(kit,[0,0,0],[.5,.62,.5],cabinet);
    this.box(kit,[-.04,0,.5],[.42,.62,.62],cabinet);
    this.box(kit,[-.04,0,1.12],[.46,.66,.16],brass);
    kit.panel([[.18,-.24,.6],[.18,.24,.6],[.18,.24,.98],[.18,-.24,.98]],'#f4ecda');
    for(let reel=0;reel<3;reel++){
      const v=-.16+reel*.16;
      const spin=spinning&&!quietVenue?.matches?Math.floor(time*14+reel*3)%4:reel;
      kit.panel([[.19,v-.06,.66],[.19,v+.06,.66],[.19,v+.06,.92],[.19,v-.06,.92]],['#e9473f','#ffcf4a','#4fb36a','#4a7de0'][spin]);
    }
    kit.limb([.05,.34,.7],[.12,.42,1.0],.022,.018,['#c9ccd4','#8f939c','#5d6068','#33353b'],{seg:6});
    kit.blob([.12,.42,1.02],.05,.05,.05,feltRed,{seg:7});
    kit.panel([[.25,-.26,.42],[.25,.26,.42],[.25,.26,.5],[.25,-.26,.5]],'#11101a');
    kit.draw();
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const blink=quietVenue?.matches?1:.6+.4*Math.sin(time*5+spot.x);
    this.glow(spot.x+Math.cos(turn)*.2,spot.y+Math.sin(turn)*.2,z+1.2,.7,'#ffcf4a',.35*blink);
  }

  blackjackTable(spot,{turn=0,cards=4}={}){
    const table=this.kit(spot,turn,40);
    for(const [u,v] of [[-.32,-.55],[-.32,.55],[.25,-.4],[.25,.4]]) table.limb([u,v,0],[u,v,.62],.04,.04,rail,{seg:6});
    const arc=Array.from({length:15},(_,i)=>{const a=-Math.PI/2+Math.PI*i/14;return [-.38+Math.cos(a)*.62,Math.sin(a)*.82];});
    const ring=(points,h)=>points.map(([u,v])=>[u,v,h]);
    for(let i=1;i<arc.length;i++){
      const [u0,v0]=arc[i-1],[u1,v1]=arc[i];
      table.shade([[u0,v0,.62],[u1,v1,.62],[u1,v1,.7],[u0,v0,.7]],rail);
    }
    table.shade([[-.38,-.82,.62],[-.38,.82,.62],[-.38,.82,.7],[-.38,-.82,.7]],rail);
    table.panel(ring(arc,.7),rail[0]);
    table.draw();
    const top=this.kit(spot,turn,40);
    top.panel(ring(arc.map(([u,v])=>[-.38+(u+.38)*.88,v*.88]),.705),feltGreen[1]);
    top.line(arc.map(([u,v])=>[-.38+(u+.38)*.6,v*.6,.71]),'#e9d9a6',.008,{halo:false});
    for(let i=0;i<cards;i++){
      const a=-Math.PI/2+Math.PI*(i+1)/(cards+1),u=-.38+Math.cos(a)*.42,v=Math.sin(a)*.56;
      top.panel([[u-.06,v-.045,.712],[u+.06,v-.045,.712],[u+.06,v+.045,.712],[u-.06,v+.045,.712]],'#fbf6ec');
      top.panel([[u-.02,v-.02,.714],[u+.02,v-.02,.714],[u+.02,v+.02,.714],[u-.02,v+.02,.714]],i%2?'#c22c35':'#1d1d24');
    }
    for(let i=0;i<4;i++) top.lathe([-.25,-.3+i*.08,.705],[-.25,-.3+i*.08,.725+.012*i],[[0,.035],[1,.035]],i%2?feltRed:brass,{seg:8});
    top.draw();
  }

  rouletteTable(spot,{turn=0,spin=0,part='all'}={}){
    const {game}=this,time=game.time;
    const table=this.kit(spot,turn,40);
    if(part!=='wheel'){
    for(const [u,v] of [[-.45,-.75],[-.45,.75],[.45,-.75],[.45,.75]]) table.limb([u,v,0],[u,v,.62],.04,.04,rail,{seg:6});
    this.box(table,[0,0,.62],[1.05,1.75,.07],rail);
    table.draw();
    const top=this.kit(spot,turn,48);
    top.panel([[.46,-.83,.695],[.46,.83,.695],[-.46,.83,.695],[-.46,-.83,.695]],feltGreen[1]);
    for(let row=0;row<3;row++) for(let col=0;col<6;col++){
      const u=.24-row*.18,v=-.02+col*.14;
      top.panel([[u-.075,v-.06,.7],[u+.075,v-.06,.7],[u+.075,v+.06,.7],[u-.075,v+.06,.7]],(row+col)%2?'#b2232c':'#17151b');
    }
    top.draw();
    }
    if(part==='base') return;
    const wheel=this.kit(spot,turn,48);
    const turnWheel=quietVenue?.matches?0:time*(spin||1.4);
    const disc=(radius,h)=>Array.from({length:20},(_,i)=>{const a=i/20*Math.PI*2;return [Math.cos(a)*radius,-.48+Math.sin(a)*radius,h];});
    wheel.panel(disc(.36,.72),'#6b4a2c');
    wheel.panel(disc(.33,.74),'#a67a4e');
    for(let i=0;i<16;i++){
      const a=turnWheel+i*Math.PI/8,b=a+Math.PI/8;
      wheel.panel([[0,-.48,.745],[Math.cos(a)*.27,-.48+Math.sin(a)*.27,.745],[Math.cos(b)*.27,-.48+Math.sin(b)*.27,.745]],
        i===0?'#2f8f4e':i%2?'#b2232c':'#17151b');
    }
    wheel.blob([0,-.48,.77],.06,.06,.04,brass,{seg:8});
    const ball=-turnWheel*1.7;
    wheel.blob([Math.cos(ball)*.22,-.48+Math.sin(ball)*.22,.76],.022,.022,.022,['#ffffff','#e4e4e4','#b0b0b0','#707070'],{seg:6});
    wheel.draw();
  }

  gambler(spot,{turn=0,coat=['#7b3a8f','#5d2a6e','#401b4c','#260f2e'],cheer=0,hat=true,bowtie=false,vest=null,apron=false,shades=false,size=1}={}){
    const {game}=this,time=game.time,r=game.sceneRenderer;
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    const kit=figureKit(r,(u,v,h)=>[spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size],{ink:36});
    const breathe=quietVenue?.matches?0:Math.sin(time*2.1+spot.x*3)*.015;
    const skin=['#f0cfae','#d4ab88','#a97f63','#74533f'];
    const shirt=['#fdf8ef','#e8dfcc','#bdb19a','#857a66'];
    r.ring(spot,.22*size,'#090f1450');
    for(const side of [-1,1]){
      kit.limb([0,side*.07,.05],[0,side*.07,.46],.05,.065,['#3d3a44','#2b2931','#1d1b21','#100f13'],{seg:7});
      kit.blob([.05,side*.08,.05],.09,.055,.05,['#2d2a30','#1e1c22','#141216','#0a090c'],{seg:7});
    }
    kit.lathe([0,0,.44],[0,0,.92+breathe],[[0,.17],[.5,.16],[1,.12]],vest?shirt:coat,{seg:12,ratio:1.15});
    if(vest) kit.lathe([0,0,.5],[0,0,.9+breathe],[[0,.175],[.5,.165],[1,.125]],vest,{seg:12,ratio:1.15,arc:[-Math.PI/2+.35,Math.PI*1.5-.35]});
    else kit.lathe([0,0,.6],[0,0,.9+breathe],[[0,.06],[1,.05]],shirt,{seg:8,arc:[-Math.PI/2-.4,-Math.PI/2+.4]});
    if(apron) kit.lathe([0,0,.3],[0,0,.72],[[0,.19],[1,.175]],shirt,{seg:10,ratio:1.15,arc:[-Math.PI/2-.9,-Math.PI/2+.9]});
    if(bowtie){
      kit.blob([.17,-.035,.88+breathe],.02,.035,.025,['#e0414b','#b02a33','#7a1b22','#420c10'],{seg:5});
      kit.blob([.17,.035,.88+breathe],.02,.035,.025,['#e0414b','#b02a33','#7a1b22','#420c10'],{seg:5});
    }else if(!vest) kit.blob([.16,0,.86],.025,.06,.03,['#ffd24a','#d9a72a','#9a7114','#5a410a'],{seg:6});
    for(const side of [-1,1]){
      const raise=side>0?cheer*.5:0;
      kit.limb([0,side*.2,.86],[.22,side*.24,.6+raise],.045,.04,vest?shirt:coat,{seg:7});
      kit.blob([.25,side*.24,.6+raise],.04,.04,.04,skin,{seg:6});
    }
    kit.blob([.02,0,1.06+breathe],.1,.09,.1,skin,{seg:9});
    if(shades) kit.panel([[.11,-.07,1.09+breathe],[.11,.07,1.09+breathe],[.11,.07,1.05+breathe],[.11,-.07,1.05+breathe]],'#0b0b10');
    if(hat){
      kit.lathe([-.01,0,1.13+breathe],[-.01,0,1.18+breathe],[[0,.17],[1,.17]],['#2b2730','#1c1a20','#121015','#09080b'],{seg:12});
      kit.lathe([-.01,0,1.17+breathe],[-.01,0,1.33+breathe],[[0,.1],[1,.09]],['#2b2730','#1c1a20','#121015','#09080b'],{seg:10});
      kit.line([[-.01,-.1,1.185+breathe],[-.01,.1,1.185+breathe]],'#b53a43',.025,{halo:false});
    }else kit.lathe([-.02,0,1.1+breathe],[-.03,0,1.17+breathe],[[0,.1],[1,.07]],['#3a2a22','#2a1d17','#1b120e','#0e0907'],{seg:9});
    kit.draw();
  }

  croupier(spot,options={}){
    this.gambler(spot,{hat:false,bowtie:true,vest:['#2a2530','#1c1820','#121015','#09080b'],...options});
  }

  bouncer(spot,options={}){
    this.gambler(spot,{hat:false,shades:true,coat:['#2a2830','#1b1a20','#121116','#08080b'],size:1.22,...options});
  }

  barkeeper(spot,options={}){
    this.gambler(spot,{hat:false,bowtie:true,apron:true,vest:['#6b2730','#4e1b23','#331117','#1c090c'],...options});
  }

  chipStack(spot,{stacks=3}={}){
    const kit=this.kit(spot,0,24);
    const colors=[feltRed,brass,['#5a8fe0','#3d6cba','#284b85','#132648'],['#f4f4f4','#d4d4d4','#9a9a9a','#5a5a5a']];
    for(let i=0;i<stacks;i++){
      const height=.04+((i*7)%4)*.03;
      kit.lathe([i*.09-.09,(i%2)*.06,0],[i*.09-.09,(i%2)*.06,height],[[0,.04],[1,.04]],colors[i%colors.length],{seg:10});
    }
    kit.draw();
  }

  bar(spot,{turn=0,length=2.6}={}){
    const {game}=this;
    const kit=this.kit(spot,turn,40);
    this.box(kit,[0,0,0],[.5,length,.95],['#6b3c24','#4c2918','#321a0e','#1b0d06']);
    this.box(kit,[.02,0,.95],[.6,length+.1,.06],['#c9915a','#9c6a3c','#6c4626','#3a2412']);
    kit.draw();
    const shelf=this.kit(spot,turn,40);
    this.box(shelf,[-.9,0,.0],[.22,length,1.6],['#4c2918','#321a0e','#1b0d06','#0c0503']);
    const bottles=[['#3b9a5a','#2a7444','#1b4e2d','#0e2a18'],['#b8402f','#8c2f22','#5e1f16','#31100b'],['#e6b55a','#b98d3e','#866428','#4a3614'],['#5f8fd8','#4570b4','#2e4f84','#172a48']];
    for(let row=0;row<2;row++) for(let i=0;i<7;i++){
      const v=-length/2+.25+i*(length-.5)/6;
      shelf.lathe([-.8,v,.55+row*.55],[-.8,v,.78+row*.55],[[0,.045],[.6,.045],[.75,.02],[1,.018]],bottles[(i+row)%4],{seg:8});
    }
    shelf.draw();
    this.barkeeper({x:spot.x-Math.cos(turn)*.45,y:spot.y-Math.sin(turn)*.45,elevation:spot.elevation},{turn});
    for(let i=0;i<3;i++){
      const v=-.8+i*.8;
      const glass=this.kit(spot,turn,40);
      glass.lathe([.02,v,1.01],[.02,v,1.13],[[0,.03],[1,.04]],['#e9f6ff','#b9d3e0','#7d98a6','#3e4f58'],{seg:7});
      glass.draw();
    }
    this.glow(spot.x-Math.cos(turn)*.9,spot.y-Math.sin(turn)*.9,(spot.elevation??game.world.groundHeight(spot.x,spot.y))+1.2,1.6,'#ffb45e',.18);
  }

  casinoCarpet(bounds){
    const {game}=this,r=game.sceneRenderer,{ctx}=r;
    const [west,north,east,south]=bounds;
    const z=game.world.groundHeight((west+east)/2,(north+south)/2)+.01;
    ctx.save();
    ctx.beginPath();
    for(const [x,y] of [[west,north],[east,north],[east,south],[west,south]]) ctx.lineTo(...r.project(x,y,z));
    ctx.closePath();
    ctx.fillStyle='#4a1222';
    ctx.fill();
    ctx.clip();
    for(let x=Math.floor(west);x<east;x+=.5) for(let y=Math.floor(north);y<south;y+=.5){
      const odd=(Math.round(x*2)+Math.round(y*2))%2;
      const pts=[[x+.25,y],[x+.5,y+.25],[x+.25,y+.5],[x,y+.25]].map(([px,py])=>r.project(px,py,z));
      ctx.beginPath();pts.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();
      ctx.fillStyle=odd?'#6a1a30':'#3a0d1a';
      ctx.fill();
      ctx.strokeStyle='#c99a4a55';
      ctx.lineWidth=1;
      ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle='#d9ad5c';
    ctx.lineWidth=Math.max(1,r.scale*.04);
    ctx.beginPath();
    for(const [x,y] of [[west,north],[east,north],[east,south],[west,south],[west,north]]) ctx.lineTo(...r.project(x,y,z));
    ctx.stroke();
    ctx.restore();
  }

  chandelier(spot,{height=2.8,part='all'}={}){
    const {game}=this,time=part==='all' && !quietVenue?.matches?game.time:0;
    const z=(spot.elevation??game.world.groundHeight(spot.x,spot.y))+height;
    if(part==='light'){
      this.glow(spot.x,spot.y,z,2.2,'#ffe2a3',.32+.05*Math.sin(game.time*3));
      return;
    }
    const kit=this.kit(spot,time*.1,40);
    kit.line([[0,0,height+1.4],[0,0,height+.3]],'#c9a35a',.012,{halo:false});
    kit.lathe([0,0,height],[0,0,height+.3],[[0,.05],[.5,.55],[1,.12]],brass,{seg:16,ratio:1});
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2;
      kit.lathe([Math.cos(a)*.48,Math.sin(a)*.48,height-.02],[Math.cos(a)*.48,Math.sin(a)*.48,height-.22],[[0,.035],[.6,.025],[1,0]],
        ['#ffffff','#dff6ff','#9fd0e8','#5a8aa3'],{seg:5});
    }
    kit.draw();
    if(part==='body'){
      for(let i=0;i<10;i++){
        const a=i/10*Math.PI*2;
        const [x,y]=game.sceneRenderer.project(spot.x+Math.cos(a)*.48,spot.y+Math.sin(a)*.48,z+.05);
        game.sceneRenderer.ctx.fillStyle='#fff6d8';
        game.sceneRenderer.ctx.beginPath();game.sceneRenderer.ctx.arc(x,y,Math.max(1,game.sceneRenderer.scale*.03),0,Math.PI*2);game.sceneRenderer.ctx.fill();
      }
      return;
    }
    this.glow(spot.x,spot.y,z,2.2,'#ffe2a3',.32+.05*Math.sin(time*3));
    for(let i=0;i<10;i++){
      const a=i/10*Math.PI*2+time*.1;
      this.glow(spot.x+Math.cos(a)*.48,spot.y+Math.sin(a)*.48,z+.05,.18,'#fff6d8',.7);
    }
  }

  neonWall(spot,{turn=0,length=3,color='#2fe0ff',label=''}={}){
    const {game}=this,r=game.sceneRenderer,{ctx,scale}=r,time=quietVenue?.matches?0:game.time;
    const kit=this.kit(spot,turn,30);
    this.box(kit,[0,0,0],[.25,length,2.4],['#2c2234','#1d1624','#120d17','#07050a']);
    kit.draw();
    const z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    const at=(v,h)=>r.project(spot.x+c*.14-s*v,spot.y+s*.14+c*v,z+h);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const [h,shift] of [[2.1,0],[.35,1]]){
      for(const [width,alpha] of [[.14,.25],[.05,.6],[.018,1]]){
        ctx.strokeStyle=shift?'#ff4fd8':color;
        ctx.globalAlpha=alpha*(.8+.2*Math.sin(time*6+shift*2));
        ctx.lineWidth=Math.max(1,scale*width);
        ctx.beginPath();
        for(let i=0;i<=20;i++){
          const v=-length/2+.1+(length-.2)*i/20;
          const [x,y]=at(v,h+Math.sin(i*1.4+time*2)*.04);
          i?ctx.lineTo(x,y):ctx.moveTo(x,y);
        }
        ctx.stroke();
      }
    }
    if(label){
      const [ox,oy]=at(0,1.25),[ax,ay]=at(-1,1.25),[bx,by]=at(0,.25);
      ctx.globalAlpha=1;
      ctx.font='700 100px system-ui, sans-serif';
      const glyph=Math.min(.85,(length*.78)/(ctx.measureText(label).width/100));
      ctx.transform(ax-ox,ay-oy,bx-ox,by-oy,ox,oy);
      ctx.scale(glyph/100,glyph/100);
      ctx.textAlign='center';ctx.textBaseline='middle';
      for(const [blur,fill] of [[.3,color],[0,'#e9fdff']]){ctx.shadowColor=color;ctx.shadowBlur=blur*100;ctx.fillStyle=fill;ctx.fillText(label,0,0);}
    }
    ctx.restore();
  }

  turntable(spot,{radius=2.3}={}){
    const {game}=this,r=game.sceneRenderer,{ctx}=r,time=quietVenue?.matches?0:game.time;
    const kit=this.kit(spot,0,30);
    kit.lathe([0,0,0],[0,0,.18],[[0,radius+.15],[1,radius+.1]],['#2a2430','#1c1820','#121015','#08070a'],{seg:32});
    kit.lathe([0,0,.18],[0,0,.24],[[0,radius],[1,radius]],['#d9d4e0','#a9a3b4','#77707f','#46414c'],{seg:32});
    kit.draw();
    const z=(spot.elevation??game.world.groundHeight(spot.x,spot.y))+.25;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<24;i++){
      const a=i/24*Math.PI*2+time*.6;
      const [x,y]=r.project(spot.x+Math.cos(a)*(radius+.12),spot.y+Math.sin(a)*(radius+.12),z-.04);
      ctx.fillStyle=i%2?'#ff4fd8':'#2fe0ff';
      ctx.globalAlpha=.55+.45*Math.sin(time*6+i);
      ctx.beginPath();ctx.arc(x,y,Math.max(1.5,r.scale*.05),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    this.glow(spot.x,spot.y,z+.6,radius*1.3,'#ffe2a3',.18);
    this.sportsCar({...spot,elevation:z-.01},{turn:time*.35,size:radius/2.6});
  }

  sportsCar(spot,{turn=0,size=1,paint=['#ff4a3a','#d42a22','#8e1712','#4a0906']}={}){
    const {game}=this;
    const kit=this.kit(spot,turn,40,size);
    const black=['#3a3a40','#24242a','#16161a','#0a0a0c'];
    const glass=['#9fd6ff','#5c8fb8','#33506c','#17263a'];
    for(const u of [-.95,.95]) for(const v of [-.62,.62])
      kit.lathe([u,v-.1*Math.sign(v),.24],[u,v+.06*Math.sign(v),.24],[[0,.24],[1,.24]],black,{seg:12});
    kit.shade([[-1.45,-.68,.22],[1.5,-.6,.2],[1.5,.6,.2],[-1.45,.68,.22]],paint);
    this.box(kit,[0,0,.2],[2.9,1.3,.28],paint);
    kit.shade([[1.45,-.62,.48],[.4,-.62,.56],[.4,.62,.56],[1.45,.62,.48]],paint);
    kit.shade([[-1.45,-.66,.5],[-.6,-.66,.56],[-.6,.66,.56],[-1.45,.66,.5]],paint);
    kit.shade([[.4,-.56,.56],[-.1,-.5,.84],[-.1,.5,.84],[.4,.56,.56]],glass);
    kit.shade([[-.1,-.5,.84],[-.7,-.52,.82],[-.7,.52,.82],[-.1,.5,.84]],paint);
    kit.shade([[-.7,-.56,.82],[-.95,-.62,.56],[-.95,.62,.56],[-.7,.56,.82]],glass);
    for(const v of [-.6,.6]) kit.shade([[.35,v,.56],[-.1,v*.85,.82],[-.68,v*.85,.8],[-.92,v,.56]],glass);
    this.box(kit,[-1.45,0,.68],[.2,1.3,.05],black);
    for(const v of [-.5,.5]) kit.lathe([-1.4,v,.5],[-1.4,v,.68],[[0,.03],[1,.03]],black,{seg:5});
    for(const v of [-.42,.42]) kit.panel([[1.51,v-.14,.34],[1.51,v+.14,.34],[1.51,v+.14,.42],[1.51,v-.14,.42]],'#fff8d8');
    for(const v of [-.42,.42]) kit.panel([[-1.46,v-.16,.36],[-1.46,v+.16,.36],[-1.46,v+.16,.42],[-1.46,v-.16,.42]],'#ff2a2a');
    kit.line([[1.5,-.6,.46],[-1.45,-.68,.5]],'#ffd27a',.02,{halo:false});
    kit.line([[1.5,.6,.46],[-1.45,.68,.5]],'#ffd27a',.02,{halo:false});
    kit.draw();
    const c=Math.cos(turn),s=Math.sin(turn),z=spot.elevation??game.world.groundHeight(spot.x,spot.y);
    for(const v of [-.42,.42]) this.glow(spot.x+(c*1.7-s*v)*size,spot.y+(s*1.7+c*v)*size,z+.38*size,.5*size,'#fff3c4',.55);
  }

  casinoDoor(spot,{turn=0}={}){
    const {game}=this,time=game.time;
    const kit=this.kit(spot,turn,40);
    for(const side of [-1,1]) this.box(kit,[0,side*.85,0],[.35,.3,2.4],['#3a2f45','#2a2133','#1b1522','#0d0a11']);
    this.box(kit,[0,0,2.4],[.4,2.1,.35],['#3a2f45','#2a2133','#1b1522','#0d0a11']);
    kit.panel([[-.05,-.7,0],[-.05,.7,0],[-.05,.7,2.4],[-.05,-.7,2.4]],'#ffcf7a');
    kit.draw();
    this.glow(spot.x,spot.y,(spot.elevation??game.world.groundHeight(spot.x,spot.y))+1.2,1.8,'#ffcf7a',.3);
    const rope=this.kit(spot,turn,24);
    for(const v of [-1.5,-.9]) rope.limb([.6,v,0],[.6,v,.7],.025,.025,brass,{seg:6});
    rope.line([[.6,-1.5,.65],[.62,-1.2,.5],[.6,-.9,.65]],'#b02a33',.03,{halo:false});
    rope.draw();
    const c=Math.cos(turn),s=Math.sin(turn);
    this.bouncer({x:spot.x+c*.75-s*1.25,y:spot.y+s*.75+c*1.25,elevation:spot.elevation},{turn:turn+Math.sin(time*.3)*.2});
  }

}
