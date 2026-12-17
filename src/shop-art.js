import { clamp } from "./math.js";
import { figureKit } from "./characters.js";

const quietShop=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const wood=['#a77b52','#7a5636','#523822','#2c1d11'];
const darkWood=['#6a4a32','#4c3424','#332318','#1a110b'];
const brass=['#ffe3a1','#e0b45e','#a77a32','#5c4019'];
const stone=['#b8aea4','#8b8079','#5e5552','#37302f'];
const skin=['#e0b48c','#b88a64','#86603f','#4e3422'];
const cloth=c=>({
  purple:['#8a5aa8','#6a4084','#4a2a5e','#2a1636'],
  teal:['#3f8a86','#2c6a66','#1d4a47','#102927'],
  ink:['#3a3a48','#2a2a36','#1c1c26','#0e0e14'],
  cream:['#e9dcc0','#c9b894','#9a8a66','#5e5238'],
  red:['#a8443c','#82302a','#5a1e1a','#30100d'],
  brown:['#8a6a4e','#634a35','#423024','#241911']
}[c]);
const hex=v=>Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0');

export class ShopArt {
  constructor(game){
    this.game=game;
  }

  time(){
    return quietShop?.matches?0:this.game.time;
  }

  kit(spot,turn=0,ink=40,size=1){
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

  world(spot,turn,size=1){
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const c=Math.cos(turn),s=Math.sin(turn);
    return (u,v,h)=>[spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size];
  }

  glow([x,y,z],radius,color,alpha){
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const [sx,sy]=r.project(x,y,z),size=Math.max(1,scale*radius);
    const g=ctx.createRadialGradient(sx,sy,0,sx,sy,size);
    g.addColorStop(0,color+hex(alpha));g.addColorStop(1,color+'00');
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.fillRect(sx-size,sy-size,size*2,size*2);ctx.restore();
  }

  person(kit,{robe,head='hood',hat=null,arms='table',beard=false}={}){
    for(const side of [-1,1]) kit.limb([0,side*.1,.48],[0,side*.11,.04],.07,.06,robe,{seg:7});
    kit.lathe([0,0,.02],[0,0,1.02],[[0,.3],[.35,.24],[.7,.2],[1,.15]],robe,{seg:12,ratio:1.1});
    kit.blob([.02,0,1.16],.12,.115,.13,skin,{seg:10});
    if(beard) kit.lathe([.09,0,1.1],[.13,0,.9],[[0,.09],[1,.02]],['#e9e4da','#c4beb2','#8e897e','#4e4a44'],{seg:8});
    if(head==='hood') kit.blob([-.02,0,1.2],.16,.16,.16,robe,{seg:10,shape:[[0,.6],[.3,.95],[.6,1],[.85,.8],[1,.35]]});
    if(hat==='glasses') for(const side of [-1,1]) kit.blob([.12,side*.045,1.18],.01,.03,.03,['#e9f6ff','#aad6ee','#6a9ab8','#2a4a5e'],{seg:6});
    if(hat==='visor') kit.lathe([.0,0,1.26],[.04,0,1.3],[[0,.15],[1,.13]],['#2f5c4a','#22443a','#16302a','#0b1a16'],{seg:10});
    const reach=arms==='table'?[.42,.2,.72]:[.15,.24,.5];
    for(const side of [-1,1]){
      kit.limb([0,side*.22,.92],[.24,side*.26,.74],.06,.05,robe,{seg:7});
      kit.limb([.24,side*.26,.74],[reach[0],side*reach[1],reach[2]],.05,.045,robe,{seg:7});
      kit.blob([reach[0]+.03,side*reach[1],reach[2]],.045,.04,.035,skin,{seg:6});
    }
  }

  fortuneTeller(spot,{turn=0}={}){
    const time=this.time();
    const behind=this.kit({...spot,x:spot.x-Math.cos(turn)*.55,y:spot.y-Math.sin(turn)*.55},turn,40);
    this.person(behind,{robe:cloth('purple'),head:'hood'});
    for(let i=0;i<5;i++) behind.blob([-.02+Math.cos(i)*.12,Math.sin(i*1.7)*.14,1.0-i*.06],.015,.015,.015,brass,{seg:4});
    behind.draw();
    const kit=this.kit(spot,turn,40);
    kit.lathe([0,0,0],[0,0,.66],[[0,.12],[.1,.06],[.9,.06],[1,.1]],darkWood,{seg:10});
    kit.lathe([0,0,.66],[0,0,.72],[[0,.52],[1,.5]],cloth('ink'),{seg:20});
    kit.lathe([0,0,.5],[0,0,.68],[[0,.48],[1,.52]],cloth('purple'),{seg:20,arc:[-Math.PI/2-1.3,-Math.PI/2+1.3]});
    kit.lathe([0,0,.72],[0,0,.78],[[0,.12],[1,.1]],brass,{seg:10});
    for(const [u,v,a] of [[.25,-.25,.3],[.3,-.05,-.1],[.27,.18,.2]]){
      const c=Math.cos(a),s=Math.sin(a);
      kit.panel([[u-.07*c,v-.07*s,.725],[u+.07*s-.07*c,v-.07*s-.07*c,.725],[u+.07*s+.07*c,v+.07*s-.07*c,.725],[u+.07*c,v+.07*s,.725]],['#f4ecd8','#d9b35a','#7a4ad8'][Math.abs(Math.round(a*10))%3]);
    }
    kit.draw();
    const place=this.world(spot,turn);
    const ball=place(0,0,.92);
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const [bx,by]=r.project(...ball),rad=scale*.15;
    const pulse=.7+.3*Math.sin(time*2.4);
    const g=ctx.createRadialGradient(bx-rad*.3,by-rad*.3,rad*.1,bx,by,rad);
    g.addColorStop(0,'#ffffffee');g.addColorStop(.35,'#d9b8ff'+hex(.85));g.addColorStop(1,'#5a2a9a'+hex(.9));
    ctx.save();ctx.fillStyle=g;ctx.beginPath();ctx.arc(bx,by,rad,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#ffffff55';ctx.lineWidth=1;
    for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(bx,by,rad*(.3+i*.2),time*(1+i*.4),time*(1+i*.4)+1.4);ctx.stroke();}
    ctx.restore();
    this.glow(ball,1.4,'#b07aff',.45*pulse);
  }

  cartographer(spot,{turn=0}={}){
    const behind=this.kit({...spot,x:spot.x-Math.cos(turn)*.6,y:spot.y-Math.sin(turn)*.6},turn,40);
    this.person(behind,{robe:cloth('teal'),head:'none',hat:'glasses',beard:true});
    behind.draw();
    const kit=this.kit(spot,turn,40);
    for(const [u,v] of [[-.3,-.5],[-.3,.5],[.3,-.5],[.3,.5]]) kit.limb([u,v,0],[u,v,.7],.035,.035,wood,{seg:6});
    this.box(kit,[0,0,.7],[.8,1.2,.06],wood);
    kit.panel([[-.32,-.52,.765],[.34,-.48,.765],[.36,.5,.765],[-.3,.54,.765]],'#e9d9b0');
    kit.line([[-.2,-.3,.768],[0,-.1,.768],[.1,.2,.768],[.25,.35,.768]],'#8a5a2a',.012,{halo:false});
    kit.line([[-.25,.2,.768],[-.05,.25,.768],[.15,-.25,.768]],'#4a7aa8',.01,{halo:false});
    kit.blob([.1,.2,.775],.03,.03,.01,['#ff5a4a','#c83a2a','#8a1e14','#4a0a06'],{seg:6});
    for(const v of [-.62,.62]) kit.lathe([-.2,v,.77],[.3,v,.77],[[0,.04],[1,.04]],['#e9d9b0','#c9b890','#9a8a66','#5e5238'],{seg:8,roll:Math.PI/2});
    kit.lathe([.25,-.3,.765],[.25,-.3,.79],[[0,.07],[1,.07]],brass,{seg:12});
    kit.lathe([-.25,.38,.765],[-.25,.38,.86],[[0,.04],[1,.03]],['#2a2a36','#1c1c26','#121218','#06060a'],{seg:8});
    kit.limb([-.25,.38,.86],[-.2,.42,1.05],.006,.002,['#f4f0e8','#d9d4c8','#a8a296','#6a665c'],{seg:4});
    kit.draw();
  }

  bankCounter(spot,{turn=0}={}){
    const time=this.time();
    const behind=this.kit({...spot,x:spot.x-Math.cos(turn)*.7,y:spot.y-Math.sin(turn)*.7},turn,40);
    this.person(behind,{robe:cloth('ink'),head:'none',hat:'visor',arms:'side'});
    behind.draw();
    const kit=this.kit(spot,turn,40);
    this.box(kit,[0,0,0],[.6,2.2,.95],darkWood);
    this.box(kit,[.05,0,.95],[.7,2.3,.06],stone);
    for(let i=0;i<9;i++){
      const v=-1+i*.25;
      kit.lathe([.0,v,1.01],[.0,v,1.75],[[0,.02],[1,.02]],brass,{seg:5});
    }
    kit.lathe([.0,-1.05,1.75],[.0,1.05,1.75],[[0,.035],[1,.035]],brass,{seg:6,roll:Math.PI/2});
    this.box(kit,[.0,0,1.01],[.1,.5,.12],stone);
    for(const [v,n] of [[-.6,4],[-.45,6],[.5,3],[.65,5]])
      for(let k=0;k<n;k++) kit.lathe([.22,v,1.01+k*.025],[.22,v,1.03+k*.025],[[0,.06],[1,.06]],brass,{seg:10});
    const vault=this.kit({...spot,x:spot.x-Math.cos(turn)*1.25,y:spot.y-Math.sin(turn)*1.25},turn,40);
    this.box(vault,[0,0,0],[.2,1.4,1.9],stone);
    vault.lathe([.1,0,.95],[.16,0,.95],[[0,.55],[1,.52]],['#9aa0a8','#6a7078','#44484e','#22242a'],{seg:22,roll:Math.PI/2});
    vault.lathe([.16,0,.95],[.22,0,.95],[[0,.12],[1,.1]],brass,{seg:10,roll:Math.PI/2});
    for(let i=0;i<6;i++){
      const a=i/6*Math.PI*2+time*.2;
      vault.limb([.2,Math.cos(a)*.08,.95+Math.sin(a)*.08],[.2,Math.cos(a)*.28,.95+Math.sin(a)*.28],.015,.015,brass,{seg:4});
    }
    vault.draw();
    kit.draw();
    this.glow(this.world(spot,turn)(.22,-.5,1.1),.6,'#ffd27a',.25);
  }

  travelWagon(spot,{turn=0}={}){
    const time=this.time();
    const kit=this.kit(spot,turn,50);
    const iron=['#6a6460','#4a4642','#2e2c2a','#161514'];
    for(const u of [-.75,.55]) for(const side of [-1,1]){
      const v=side*.7,rim=Array.from({length:18},(_,i)=>{const a=i/18*Math.PI*2;return [u+Math.cos(a)*.4,v,.4+Math.sin(a)*.4];});
      kit.shade(rim,darkWood);
      kit.line([...rim,rim[0]].map(([x,y,z])=>[x,y+side*.01,z]),'#2e2c2a',.035,{halo:false});
      for(let k=0;k<6;k++){const a=k/6*Math.PI;kit.line([[u+Math.cos(a)*.36,v+side*.015,.4+Math.sin(a)*.36],[u-Math.cos(a)*.36,v+side*.015,.4-Math.sin(a)*.36]],'#523822',.02,{halo:false});}
      kit.blob([u,v+side*.03,.4],.06,.04,.06,iron,{seg:6});
    }
    this.box(kit,[-.1,0,.42],[1.9,1.2,.5],wood);
    const arch=Array.from({length:9},(_,i)=>{const a=i/8*Math.PI;return [Math.cos(a)*.64,.92+Math.sin(a)*.6];});
    for(let i=1;i<arch.length;i++){
      const [v0,h0]=arch[i-1],[v1,h1]=arch[i];
      kit.shade([[-1.0,v0,h0],[.8,v0,h0],[.8,v1,h1],[-1.0,v1,h1]],cloth('cream'));
    }
    for(const u of [-1.0,-.4,.2,.8]) kit.line(arch.map(([v,h])=>[u,v,h+.01]),'#523822',.035,{halo:false});
    for(let i=1;i<arch.length;i++){
      const [v0,h0]=arch[i-1],[v1,h1]=arch[i];
      kit.shade([[.8,0,.92],[.8,v0,h0],[.8,v1,h1]],cloth('red'));
    }
    this.box(kit,[.95,0,.7],[.3,1.0,.08],darkWood);
    kit.limb([1.05,-.3,.55],[2.2,-.3,.6],.03,.03,wood,{seg:5});
    kit.limb([1.05,.3,.55],[2.2,.3,.6],.03,.03,wood,{seg:5});
    const step=Math.sin(time*2)*.04;
    const horse=['#7a5a3e','#5a422e','#3c2c1e','#1e160e'];
    for(const [u,v,ph] of [[1.75,-.15,0],[1.75,.15,1],[2.45,-.15,1],[2.45,.15,0]])
      kit.limb([u,v,.72],[u+(ph?step:-step),v,.02],.06,.045,horse,{seg:7});
    kit.lathe([1.6,0,.9],[2.6,0,.92],[[0,.22],[.5,.27],[1,.2]],horse,{seg:12,roll:Math.PI/2,ratio:.8});
    kit.limb([2.55,0,1.02],[2.85,0,1.42],.13,.09,horse,{seg:9});
    kit.lathe([2.8,0,1.45],[3.15,0,1.3],[[0,.1],[.6,.08],[1,.06]],horse,{seg:9});
    for(const side of [-1,1]) kit.limb([2.86,side*.05,1.52],[2.84,side*.07,1.66],.025,.005,horse,{seg:4});
    kit.line([[2.6,0,1.15],[2.8,0,1.5],[2.92,0,1.55]],'#1a120a',.04,{halo:false});
    kit.limb([1.58,0,.95],[1.4,0,.6],.03,.015,['#2a1e12','#1a120a','#0e0a06','#040302'],{seg:4});
    kit.lathe([1.0,.5,1.05],[1.0,.5,1.3],[[0,.06],[.5,.08],[1,.05]],brass,{seg:8});
    kit.draw();
    const lamp=this.world(spot,turn)(1.0,.5,1.18);
    this.glow(lamp,1.0,'#ffcf7a',.45+.1*Math.sin(time*4));
  }

  trophyStand(spot,{kind='bell',turn=0}={}){
    const time=this.time();
    const kit=this.kit(spot,turn,40);
    kit.lathe([0,0,0],[0,0,.12],[[0,.34],[1,.3]],stone,{seg:12});
    kit.lathe([0,0,.12],[0,0,.82],[[0,.2],[.1,.16],[.9,.16],[1,.22]],stone,{seg:12});
    kit.lathe([0,0,.82],[0,0,.9],[[0,.28],[1,.26]],brass,{seg:12});
    const top=.9;
    if(kind==='bell'){
      kit.lathe([0,0,top],[0,0,top+.42],[[0,.22],[.15,.18],[.5,.14],[.85,.12],[1,.04]],['#f2c88a','#b9844e','#7a5330','#3a2614'],{seg:14});
    }else if(kind==='fang'){
      kit.lathe([0,0,top],[.06,0,top+.6],[[0,.07],[.6,.05],[1,0]],['#f4f0e8','#d9d4c8','#a8a296','#6a665c'],{seg:8});
      kit.lathe([0,0,top],[0,0,top+.05],[[0,.1],[1,.09]],['#3a8aa0','#2a6a7e','#1a4a5a','#0a2430'],{seg:10});
    }else if(kind==='horn'){
      kit.lathe([0,0,top],[-.1,0,top+.3],[[0,.09],[1,.07]],['#cfe8ff','#9cc8ea','#6a98ba','#3a5a74'],{seg:8});
      kit.lathe([-.1,0,top+.3],[.08,0,top+.62],[[0,.07],[1,0]],['#cfe8ff','#9cc8ea','#6a98ba','#3a5a74'],{seg:8});
    }else if(kind==='mask'){
      kit.blob([0,0,top+.24],.12,.16,.2,['#e9e4da','#c4beb2','#8e897e','#4e4a44'],{seg:12});
      for(const side of [-1,1]) kit.blob([.11,side*.06,top+.28],.02,.035,.03,['#140d1a','#0c0810','#060408','#000000'],{seg:6});
    }else if(kind==='crown'){
      kit.lathe([0,0,top],[0,0,top+.12],[[0,.2],[1,.2]],['#8a6a4e','#634a35','#423024','#241911'],{seg:12});
      for(let i=0;i<7;i++){const a=i/7*Math.PI*2;kit.limb([Math.cos(a)*.18,Math.sin(a)*.18,top+.1],[Math.cos(a)*.24,Math.sin(a)*.24,top+.36],.025,.008,['#7aa84a','#5a8a34','#3c6222','#1e3410'],{seg:4});}
    }else if(kind==='helm'){
      kit.lathe([0,0,top],[0,0,top+.3],[[0,.16],[.6,.15],[1,.08]],['#d8dde5','#a3aab6','#6d7380','#3b3f48'],{seg:12});
      kit.panel([[.155,-.07,top+.14],[.155,.07,top+.14],[.155,.07,top+.17],[.155,-.07,top+.17]],'#07060a');
    }else{
      kit.blob([0,0,top+.18],.16,.16,.16,['#ffffff','#ffd2c8','#ff6a5a','#8a1e14'],{seg:12});
    }
    kit.draw();
    const shine=this.world(spot,turn)(0,0,top+.3);
    this.glow(shine,.8,'#ffe2a3',.18+.06*Math.sin(time*2+spot.x));
  }

  droppedCoins(spot,{amount=1}={}){
    const time=this.time();
    const kit=this.kit(spot,.3,30);
    const n=Math.min(14,4+Math.round(amount*10));
    for(let i=0;i<n;i++){
      const a=i*2.39,d=.06+Math.sqrt(i)*.07;
      kit.lathe([Math.cos(a)*d,Math.sin(a)*d,.0+i%3*.012],[Math.cos(a)*d,Math.sin(a)*d,.02+i%3*.012],[[0,.06],[1,.06]],brass,{seg:10});
    }
    kit.draw();
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const z=spot.elevation??this.game.world.groundHeight(spot.x,spot.y);
    const [bx,by]=r.project(spot.x,spot.y,z);
    const pulse=.65+.35*Math.sin(time*2.2);
    const beam=ctx.createLinearGradient(bx,by,bx,by-scale*2.6);
    beam.addColorStop(0,'#ffd27a'+hex(.55*pulse));beam.addColorStop(1,'#ffd27a00');
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=beam;
    ctx.beginPath();ctx.moveTo(bx-scale*.18,by);ctx.lineTo(bx-scale*.05,by-scale*2.6);ctx.lineTo(bx+scale*.05,by-scale*2.6);ctx.lineTo(bx+scale*.18,by);ctx.fill();
    for(let i=0;i<8;i++){
      const t=(time*.4+i/8)%1;
      const [sx,sy]=r.project(spot.x+Math.cos(i*2.1)*.25,spot.y+Math.sin(i*2.1)*.25,z+t*1.8);
      ctx.globalAlpha=Math.sin(t*Math.PI);ctx.fillStyle='#fff2c0';
      ctx.beginPath();ctx.arc(sx,sy,Math.max(1,scale*.025),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    this.glow([spot.x,spot.y,z+.1],1.1,'#ffd27a',.35*pulse);
  }

  scratchKiosk(spot,{turn=0}={}){
    const time=this.time();
    const kit=this.kit(spot,turn,40);
    this.box(kit,[0,0,0],[.7,1.1,1.0],['#2f5c4a','#22443a','#16302a','#0b1a16']);
    this.box(kit,[.05,0,1.0],[.8,1.2,.05],brass);
    for(let i=0;i<4;i++) for(let j=0;j<2;j++){
      const v=-.4+i*.26,h=.35+j*.32;
      kit.panel([[.36,v-.1,h],[.36,v+.1,h],[.36,v+.1,h+.24],[.36,v-.1,h+.24]],['#ffd84a','#ff4fd8','#2fe0ff','#7dff6a'][(i+j)%4]);
      kit.panel([[.365,v-.07,h+.05],[.365,v+.07,h+.05],[.365,v+.07,h+.14],[.365,v-.07,h+.14]],'#c9c9d1');
    }
    this.box(kit,[-.05,0,1.05],[.6,1.0,.06],['#2f5c4a','#22443a','#16302a','#0b1a16']);
    kit.panel([[.26,-.45,1.12],[.26,.45,1.12],[.26,.45,1.42],[.26,-.45,1.42]],'#14101a');
    kit.draw();
    const r=this.game.sceneRenderer,{ctx,scale}=r;
    const place=this.world(spot,turn);
    const [lx,ly]=r.project(...place(.27,0,1.27));
    ctx.save();
    ctx.font='700 '+Math.max(8,scale*.2)+'px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.shadowColor='#ffd84a';ctx.shadowBlur=scale*.2;ctx.fillStyle='#ffe98a';
    ctx.globalAlpha=.8+.2*Math.sin(time*4);
    ctx.fillText('LOSE',lx,ly);
    ctx.restore();
  }

  heldItem(kit,hand,kind,lift=1){
    const rise=.16*(1-.67*lift),tilt=.14*lift;
    const base=[hand[0]-tilt*.2,hand[1],hand[2]+.02];
    const top=[hand[0]-tilt,hand[1],hand[2]+rise+.08];
    if(kind==='espresso'){
      kit.lathe(base,[base[0],base[1],base[2]+.07],[[0,.035],[1,.045]],['#ffffff','#e9e4da','#c4beb2','#8e897e'],{seg:10});
      kit.limb([base[0],base[1]+.045,base[2]+.04],[base[0],base[1]+.07,base[2]+.04],.012,.012,['#ffffff','#e9e4da','#c4beb2','#8e897e'],{seg:4});
      kit.lathe([base[0],base[1],base[2]-.005],[base[0],base[1],base[2]+.005],[[0,.07],[1,.07]],['#ffffff','#e9e4da','#c4beb2','#8e897e'],{seg:12});
    }else if(kind==='schnaps'){
      kit.lathe(base,top,[[0,.025],[1,.032]],['#f4fbff','#d6eef8','#a8cce0','#6a8ea3'],{seg:8});
    }else if(kind==='whisky'){
      kit.lathe(base,[base[0],base[1],base[2]+.08],[[0,.05],[1,.05]],['#ffd38a','#e09a3a','#a8641c','#5c3008'],{seg:10});
      kit.blob([base[0]+.01,base[1],base[2]+.06],.025,.025,.025,['#ffffff','#e9f6ff','#bfe0f0','#7aa0b8'],{seg:6});
    }else if(kind==='absinth'){
      kit.lathe(base,[base[0],base[1],base[2]+.05],[[0,.012],[1,.012]],['#f4fbff','#d6eef8','#a8cce0','#6a8ea3'],{seg:6});
      kit.lathe([base[0],base[1],base[2]+.05],top,[[0,.02],[1,.045]],['#c8ff8a','#8ae04a','#4aa82a','#1e5a12'],{seg:10});
    }else if(kind==='cigar'){
      kit.limb([hand[0]+.02,hand[1],hand[2]+.04],[hand[0]+.16,hand[1]+.02,hand[2]+.08],.018,.016,['#8a5a32','#6a4224','#4a2c16','#24140a'],{seg:6});
      kit.blob([hand[0]+.165,hand[1]+.02,hand[2]+.082],.017,.017,.017,['#fff2b0','#ff9a3a','#c8501a','#5a1e08'],{seg:6});
    }
  }

  heldSmoke(at,{age=0}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    ctx.save();
    for(let i=0;i<6;i++){
      const t=(time*.5+i/6)%1;
      const [sx,sy]=r.project(at[0]+Math.sin(t*6+i)*.05,at[1],at[2]+t*.7);
      ctx.globalAlpha=(1-t)*.35;ctx.fillStyle='#d8d2c8';
      ctx.beginPath();ctx.arc(sx,sy,scale*(.03+t*.09),0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }

  throwingKnife(spot,{angle=0,height=.9,spin=0}={}){
    const kit=this.kit({...spot,elevation:(spot.elevation??this.game.world.groundHeight(spot.x,spot.y))+height},angle,30);
    const a=spin;
    const tip=[Math.cos(a)*.22,0,Math.sin(a)*.22],end=[-Math.cos(a)*.14,0,-Math.sin(a)*.14];
    kit.limb([0,0,0],tip,.035,.004,['#f4f8ff','#c8d0dc','#8a94a4','#4a525e'],{seg:4});
    kit.limb([0,0,0],end,.022,.022,['#5a3a22','#3e2816','#2a1a0e','#140c06'],{seg:5});
    kit.draw();
  }

  fireBomb(spot,{height=.8,explode=0}={}){
    const r=this.game.sceneRenderer,{ctx,scale}=r,time=this.time();
    const z=(spot.elevation??this.game.world.groundHeight(spot.x,spot.y));
    if(explode<=0){
      const kit=this.kit({...spot,elevation:z+height},time*3,30);
      kit.blob([0,0,0],.11,.11,.11,['#5a4a3e','#3e322a','#2a201a','#140e0a'],{seg:10});
      kit.lathe([0,0,.09],[0,0,.15],[[0,.035],[1,.03]],['#c9b894','#9a8a66','#6a5e44','#3a3222'],{seg:6});
      kit.limb([0,0,.15],[.04,.02,.22],.006,.004,['#e9dcc0','#c9b894','#9a8a66','#5e5238'],{seg:4});
      kit.draw();
      this.glow([spot.x,spot.y,z+height+.24],.4,'#ffb04a',.7+.3*Math.sin(time*20));
      return;
    }
    const t=clamp(explode,0,1);
    const [cx,cy]=r.project(spot.x,spot.y,z+.3);
    ctx.save();ctx.globalCompositeOperation='lighter';
    const R=scale*(.4+t*1.6);
    const g=ctx.createRadialGradient(cx,cy,0,cx,cy,R);
    g.addColorStop(0,'#fff6d0'+hex(1-t));g.addColorStop(.4,'#ffb04a'+hex((1-t)*.9));g.addColorStop(1,'#c8401a00');
    ctx.fillStyle=g;ctx.fillRect(cx-R,cy-R,R*2,R*2);
    for(let i=0;i<14;i++){
      const a=i/14*Math.PI*2,d=R*(.6+(i%3)*.2);
      ctx.strokeStyle='#ffd27a'+hex(1-t);ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*d*.4,cy+Math.sin(a)*d*.2);ctx.lineTo(cx+Math.cos(a)*d,cy+Math.sin(a)*d*.5-scale*.2*t);ctx.stroke();
    }
    ctx.restore();
    ctx.save();
    const [gx,gy]=r.project(spot.x,spot.y,z+.01);
    ctx.globalAlpha=.5*(1-t*.5);ctx.fillStyle='#2a1a12';
    ctx.beginPath();ctx.ellipse(gx,gy,scale*(.5+t*.6),scale*(.25+t*.3),0,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  elementArrow(spot,{angle=0,height=.9,element='fire'}={}){
    const time=this.time();
    const kit=this.kit({...spot,elevation:(spot.elevation??this.game.world.groundHeight(spot.x,spot.y))+height},angle,30);
    kit.limb([-.4,0,0],[.25,0,0],.012,.012,wood,{seg:4});
    kit.lathe([.25,0,0],[.36,0,0],[[0,.03],[1,0]],element==='fire'?['#fff2b0','#ff9a3a','#c8501a','#5a1e08']:['#ffffff','#bfefff','#6ab8d8','#2a5a74'],{seg:6,roll:Math.PI/2});
    for(const s of [-1,1]) kit.panel([[-.4,0,0],[-.3,s*.05,.02],[-.26,s*.05,.02],[-.34,0,0]],element==='fire'?'#c8401a':'#9fdcff');
    kit.draw();
    const place=this.world({...spot,elevation:(spot.elevation??this.game.world.groundHeight(spot.x,spot.y))+height},angle);
    this.glow(place(.3,0,0),.5,element==='fire'?'#ff8a3a':'#9fdcff',.6+.2*Math.sin(time*15));
  }
}

function tile(ctx,size,accent){
  const s=size/100;
  ctx.fillStyle='#14110f';ctx.strokeStyle=accent??'#b89a5e';ctx.lineWidth=3;
  ctx.beginPath();ctx.roundRect(-46,-46,92,92,14);ctx.fill();ctx.stroke();
  return s;
}

function glass(ctx,path,fill,shine='#ffffff66'){
  ctx.fillStyle=fill;ctx.beginPath();path();ctx.fill();
  ctx.strokeStyle='#e9f6ffaa';ctx.lineWidth=2.5;ctx.stroke();
  ctx.strokeStyle=shine;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-12,-20);ctx.lineTo(-14,6);ctx.stroke();
}

const icons={
  espresso(ctx){
    ctx.fillStyle='#e9e4da';ctx.beginPath();ctx.ellipse(0,26,34,8,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f6f2ea';ctx.beginPath();ctx.moveTo(-20,-6);ctx.lineTo(20,-6);ctx.lineTo(16,22);ctx.lineTo(-16,22);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#f6f2ea';ctx.lineWidth=6;ctx.beginPath();ctx.arc(24,8,8,-1.2,1.2);ctx.stroke();
    ctx.fillStyle='#4a2a14';ctx.beginPath();ctx.ellipse(0,-6,20,5,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#ffffff88';ctx.lineWidth=3;
    for(const x of [-8,4]){ctx.beginPath();ctx.moveTo(x,-14);ctx.bezierCurveTo(x+8,-22,x-8,-28,x,-36);ctx.stroke();}
  },
  schnaps(ctx){
    glass(ctx,()=>{ctx.moveTo(-14,-24);ctx.lineTo(14,-24);ctx.lineTo(10,26);ctx.lineTo(-10,26);ctx.closePath();},'#d6eef844');
    ctx.fillStyle='#f4fbffcc';ctx.fillRect(-11,-8,22,32);
  },
  whisky(ctx){
    glass(ctx,()=>{ctx.rect(-22,-16,44,42);},'#ffffff22');
    ctx.fillStyle='#e09a3acc';ctx.fillRect(-20,2,40,22);
    ctx.fillStyle='#e9f6ffdd';ctx.fillRect(-12,-4,14,14);ctx.fillRect(4,0,12,12);
  },
  absinth(ctx){
    glass(ctx,()=>{ctx.moveTo(-20,-30);ctx.lineTo(20,-30);ctx.lineTo(4,0);ctx.lineTo(4,20);ctx.lineTo(14,28);ctx.lineTo(-14,28);ctx.lineTo(-4,20);ctx.lineTo(-4,0);ctx.closePath();},'#ffffff22');
    ctx.fillStyle='#8ae04acc';ctx.beginPath();ctx.moveTo(-16,-22);ctx.lineTo(16,-22);ctx.lineTo(4,-2);ctx.lineTo(-4,-2);ctx.closePath();ctx.fill();
    ctx.fillStyle='#c9ccd4';ctx.fillRect(-26,-34,52,4);
    ctx.fillStyle='#ffffff';ctx.fillRect(-6,-42,12,8);
  },
  cigar(ctx){
    ctx.rotate(-.4);
    const g=ctx.createLinearGradient(0,-9,0,9);g.addColorStop(0,'#a87048');g.addColorStop(1,'#4a2c16');
    ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(-38,-9,70,18,9);ctx.fill();
    ctx.fillStyle='#c8102e';ctx.fillRect(-22,-9,10,18);ctx.fillStyle='#ffd27a';ctx.fillRect(-20,-3,6,6);
    const e=ctx.createRadialGradient(34,0,0,34,0,14);e.addColorStop(0,'#fff2b0');e.addColorStop(.5,'#ff7a2a');e.addColorStop(1,'#ff7a2a00');
    ctx.fillStyle=e;ctx.fillRect(20,-14,28,28);
  },
  scratchcard(ctx){
    ctx.rotate(-.15);
    ctx.fillStyle='#ffd84a';ctx.beginPath();ctx.roundRect(-34,-24,68,48,6);ctx.fill();
    ctx.fillStyle='#c9c9d1';ctx.beginPath();ctx.roundRect(-26,-12,52,26,4);ctx.fill();
    ctx.fillStyle='#ff4fd8';ctx.font='700 14px system-ui';ctx.textAlign='center';ctx.fillText('777',8,6);
    ctx.fillStyle='#8a8a94';ctx.beginPath();ctx.moveTo(-26,-12);ctx.lineTo(-4,-12);ctx.lineTo(-14,14);ctx.lineTo(-26,14);ctx.closePath();ctx.fill();
    ctx.fillStyle='#14110f';ctx.font='700 9px system-ui';ctx.fillText('LOS',0,-16);
  },
  fortune(ctx){
    const g=ctx.createRadialGradient(-8,-10,2,0,-2,26);g.addColorStop(0,'#ffffff');g.addColorStop(.4,'#d9b8ff');g.addColorStop(1,'#5a2a9a');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,-2,26,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e0b45e';ctx.beginPath();ctx.moveTo(-22,22);ctx.lineTo(22,22);ctx.lineTo(16,32);ctx.lineTo(-16,32);ctx.closePath();ctx.fill();
  },
  throwingknife(ctx){
    ctx.rotate(-.7);
    for(const o of [-10,10]){
      ctx.fillStyle='#d8dde5';ctx.beginPath();ctx.moveTo(o-4,-36);ctx.lineTo(o+4,-36);ctx.lineTo(o+5,6);ctx.lineTo(o,14);ctx.lineTo(o-5,6);ctx.closePath();ctx.fill();
      ctx.fillStyle='#5a3a22';ctx.fillRect(o-4,10,8,22);ctx.fillStyle='#e0b45e';ctx.fillRect(o-6,8,12,4);
    }
  },
  firebomb(ctx){
    ctx.fillStyle='#4a3e34';ctx.beginPath();ctx.arc(0,8,24,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#9a8a66';ctx.fillRect(-7,-20,14,10);
    ctx.strokeStyle='#e9dcc0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,-20);ctx.quadraticCurveTo(10,-30,6,-36);ctx.stroke();
    const e=ctx.createRadialGradient(6,-38,0,6,-38,12);e.addColorStop(0,'#fff2b0');e.addColorStop(.5,'#ff7a2a');e.addColorStop(1,'#ff7a2a00');
    ctx.fillStyle=e;ctx.fillRect(-6,-50,24,24);
    ctx.fillStyle='#ffffff33';ctx.beginPath();ctx.arc(-8,0,7,0,Math.PI*2);ctx.fill();
  },
  oil(ctx,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-6,-22);ctx.lineTo(6,-22);ctx.lineTo(6,-12);ctx.quadraticCurveTo(24,-2,20,18);ctx.quadraticCurveTo(16,30,0,30);ctx.quadraticCurveTo(-16,30,-20,18);ctx.quadraticCurveTo(-24,-2,-6,-12);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#e9f6ffaa';ctx.lineWidth=2.5;ctx.stroke();
    ctx.fillStyle='#7a5636';ctx.fillRect(-7,-32,14,10);
    ctx.fillStyle='#ffffff55';ctx.beginPath();ctx.ellipse(-8,6,4,10,.3,0,Math.PI*2);ctx.fill();
  },
  oilPoison(ctx){icons.oil(ctx,'#7aff4a');ctx.fillStyle='#1e4a12';ctx.font='700 16px system-ui';ctx.textAlign='center';ctx.fillText('☠',0,18);},
  oilFrost(ctx){icons.oil(ctx,'#9fdcff');ctx.strokeStyle='#ffffff';ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.save();ctx.translate(0,12);ctx.rotate(i*Math.PI/3);ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(9,0);ctx.stroke();ctx.restore();}},
  oilFire(ctx){icons.oil(ctx,'#ff8a3a');ctx.fillStyle='#fff2b0';ctx.beginPath();ctx.moveTo(0,2);ctx.quadraticCurveTo(10,12,0,22);ctx.quadraticCurveTo(-10,12,0,2);ctx.fill();},
  oilLight(ctx){icons.oil(ctx,'#fff3b0');ctx.strokeStyle='#ffffff';ctx.lineWidth=2;for(let i=0;i<8;i++){const a=i/8*Math.PI*2;ctx.beginPath();ctx.moveTo(Math.cos(a)*4,12+Math.sin(a)*4);ctx.lineTo(Math.cos(a)*10,12+Math.sin(a)*10);ctx.stroke();}},
  arrow(ctx,head){
    ctx.rotate(-.8);
    for(const o of [-9,0,9]){
      ctx.strokeStyle='#a77b52';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(o,34);ctx.lineTo(o,-24);ctx.stroke();
      ctx.fillStyle=head;ctx.beginPath();ctx.moveTo(o-6,-24);ctx.lineTo(o,-38);ctx.lineTo(o+6,-24);ctx.closePath();ctx.fill();
      ctx.fillStyle='#e9e4da';ctx.beginPath();ctx.moveTo(o,26);ctx.lineTo(o-6,36);ctx.lineTo(o,32);ctx.lineTo(o+6,36);ctx.closePath();ctx.fill();
    }
  },
  fireArrow(ctx){icons.arrow(ctx,'#ff7a2a');ctx.fillStyle='#fff2b0aa';for(const o of [-9,0,9]){ctx.beginPath();ctx.arc(o,-34,5,0,Math.PI*2);ctx.fill();}},
  frostArrow(ctx){icons.arrow(ctx,'#9fdcff');ctx.fillStyle='#ffffffaa';for(const o of [-9,0,9]){ctx.beginPath();ctx.arc(o,-34,4,0,Math.PI*2);ctx.fill();}},
  foxFood(ctx){
    ctx.fillStyle='#8a5a32';ctx.beginPath();ctx.ellipse(0,14,32,14,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#c97a3a';ctx.beginPath();ctx.ellipse(0,8,28,10,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e9dcc0';ctx.beginPath();ctx.moveTo(-6,-2);ctx.lineTo(18,-30);ctx.lineTo(24,-26);ctx.lineTo(4,2);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(20,-30,5,0,Math.PI*2);ctx.arc(25,-25,5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ff9a3a';ctx.beginPath();ctx.arc(-14,4,5,0,Math.PI*2);ctx.arc(-4,6,4,0,Math.PI*2);ctx.fill();
  },
  whetstone(ctx){
    ctx.rotate(-.3);
    ctx.fillStyle='#6a7078';ctx.beginPath();ctx.roundRect(-34,-10,68,24,5);ctx.fill();
    ctx.fillStyle='#9aa0a8';ctx.beginPath();ctx.roundRect(-34,-14,68,10,4);ctx.fill();
    ctx.strokeStyle='#ffffffcc';ctx.lineWidth=2;
    for(const x of [-14,0,14]){ctx.beginPath();ctx.moveTo(x,-24);ctx.lineTo(x+6,-30);ctx.stroke();}
  },
  dye(ctx){
    const colors=['#b0743e','#c9ccd4','#7a4ad8','#c8343a','#2a2630','#ffd84a'];
    colors.forEach((c,i)=>{
      const x=-24+(i%3)*24,y=-10+Math.floor(i/3)*26;
      ctx.fillStyle='#3a3228';ctx.beginPath();ctx.roundRect(x-10,y-6,20,18,4);ctx.fill();
      ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y-4,9,4,0,0,Math.PI*2);ctx.fill();
    });
  },
  mapScroll(ctx){
    ctx.fillStyle='#e9d9b0';ctx.fillRect(-28,-26,56,52);
    ctx.fillStyle='#c9b890';ctx.beginPath();ctx.ellipse(-28,0,6,28,0,0,Math.PI*2);ctx.ellipse(28,0,6,28,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#8a5a2a';ctx.lineWidth=3;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(-18,14);ctx.quadraticCurveTo(-4,-12,14,-8);ctx.stroke();ctx.setLineDash([]);
    ctx.strokeStyle='#c8343a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(10,-14);ctx.lineTo(20,-4);ctx.moveTo(20,-14);ctx.lineTo(10,-4);ctx.stroke();
  },
  wagonTicket(ctx){
    ctx.rotate(-.12);
    ctx.fillStyle='#e9dcc0';ctx.beginPath();ctx.moveTo(-36,-20);ctx.lineTo(36,-20);ctx.lineTo(36,-6);ctx.arc(36,0,6,-Math.PI/2,Math.PI/2,true);ctx.lineTo(36,20);ctx.lineTo(-36,20);ctx.lineTo(-36,6);ctx.arc(-36,0,6,Math.PI/2,-Math.PI/2,true);ctx.closePath();ctx.fill();
    ctx.strokeStyle='#a8443c';ctx.setLineDash([3,3]);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(14,-18);ctx.lineTo(14,18);ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#5a3a22';ctx.beginPath();ctx.arc(-18,6,6,0,Math.PI*2);ctx.arc(2,6,6,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#a8443c';ctx.beginPath();ctx.moveTo(-26,2);ctx.quadraticCurveTo(-8,-18,10,2);ctx.closePath();ctx.fill();
  },
  respec(ctx){
    ctx.strokeStyle='#9fdcff';ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,24,.4,Math.PI*1.8);ctx.stroke();
    ctx.fillStyle='#9fdcff';ctx.beginPath();ctx.moveTo(20,-22);ctx.lineTo(32,-6);ctx.lineTo(14,-6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#ffe3a1';ctx.font='700 22px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('✦',0,2);
  },
  bagSlot(ctx){
    ctx.fillStyle='#7a5636';ctx.beginPath();ctx.moveTo(-26,-6);ctx.quadraticCurveTo(-30,30,0,30);ctx.quadraticCurveTo(30,30,26,-6);ctx.closePath();ctx.fill();
    ctx.fillStyle='#523822';ctx.beginPath();ctx.ellipse(0,-8,22,8,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#e0b45e';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-14,10,Math.PI,0);ctx.stroke();
    ctx.fillStyle='#7dff6a';ctx.font='700 22px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('+',0,12);
  },
  bankBook(ctx){
    ctx.fillStyle='#2f5c4a';ctx.beginPath();ctx.roundRect(-26,-32,52,62,4);ctx.fill();
    ctx.strokeStyle='#e0b45e';ctx.lineWidth=2;ctx.strokeRect(-20,-26,40,50);
    ctx.fillStyle='#e0b45e';ctx.font='700 22px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('T',0,0);
    ctx.fillStyle='#e9dcc0';ctx.fillRect(22,-30,4,58);
  },
  droppedCoins(ctx){
    const g=ctx.createLinearGradient(0,20,0,-40);g.addColorStop(0,'#ffd27a88');g.addColorStop(1,'#ffd27a00');
    ctx.fillStyle=g;ctx.fillRect(-12,-40,24,60);
    for(const [x,y] of [[-14,22],[8,24],[-2,16],[16,16],[-18,12],[4,8]]){
      ctx.fillStyle='#a77a32';ctx.beginPath();ctx.ellipse(x,y+3,11,5,0,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#ffe3a1';ctx.beginPath();ctx.ellipse(x,y,11,5,0,0,Math.PI*2);ctx.fill();
    }
  }
};

export const shopIconIds=Object.keys(icons).filter(id=>id!=='oil' && id!=='arrow');

export function drawShopIcon(ctx,x,y,size,id,{accent}={}){
  const paint=icons[id];
  if(!paint) return;
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size/100,size/100);
  tile(ctx,size,accent);
  ctx.save();
  ctx.beginPath();ctx.roundRect(-46,-46,92,92,14);ctx.clip();
  paint(ctx);
  ctx.restore();
  ctx.restore();
}
