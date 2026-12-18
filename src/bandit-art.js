import { figureKit } from './characters.js';

const leather=['#3a3640','#25222b','#16141a','#08070a'];
const scale=['#4a4652','#2e2b34','#1c1a20','#0a090c'];
const hood=['#7d8a96','#5a6672','#3a444e','#1a2026'];
const cloak=['#8692a0','#626e7c','#424c58','#1e242c'];
const voidFace=['#0a0a0d','#050507','#020203','#000000'];
const blade=['#3c3a44','#1e1c24','#0e0d12','#000000'];
const pouch=['#8a6a44','#64482c','#3e2a18','#1a1008'];
const coin=['#ffe9a0','#e8c060','#a8822c','#5a4010'];
const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export function drawBandit(r,spot,{turn=0,pose='idle',step=0,vanish=0,full=false,time=0,size=1}={}){
  const {ctx}=r;
  const t=quiet?.matches?0:time;
  const c=Math.cos(turn),s=Math.sin(turn),z=spot.elevation??0;
  const place=(u,v,h)=>[spot.x+(c*u-s*v)*size,spot.y+(s*u+c*v)*size,z+h*size];
  const run=pose==='run'?1:0,strike=pose==='strike'?1:0,windup=pose==='windup'?1:0;
  const stride=run?Math.sin(step*Math.PI*2):0;
  const lean=.12+run*.16+strike*.1+windup*.05;
  const breathe=Math.sin(t*2.2)*.012;
  const torso=u=>u+lean;
  ctx.save();
  ctx.globalAlpha*=1-vanish*.92;

  const back=figureKit(r,place,{ink:20});
  const drag=.08+run*.2+Math.sin(t*1.7)*.04;
  const strips=9;
  for(let i=0;i<strips;i++){
    const a=-.3+i*.6/strips,b=a+.6/strips+.03;
    const sway=Math.sin(t*2.6+i*1.3)*.05*(1+run);
    const hem=.1+((i*5)%3)*.08+run*.06+Math.sin(t*3+i)*.03;
    const top=[[torso(-.06),a*.85,.95],[torso(-.06),b*.85,.95]];
    const low=[[-.16-drag+sway,b*1.05+sway*.3,hem+.04],[-.19-drag+sway*1.2,(a+b)*.53,hem-.07],[-.16-drag+sway,a*1.05+sway*.3,hem+.02]];
    back.shade([top[0],top[1],low[0],low[1],low[2]],cloak);
  }
  ctx.save();
  ctx.globalAlpha*=.84;
  back.draw();
  ctx.restore();

  const kit=figureKit(r,place,{ink:30});
  for(const leg of [-1,1]){
    const swing=leg*stride*.22;
    const hip=[.02,leg*.1,.5];
    const knee=[.16+swing+windup*.04,leg*.14,.3+Math.max(0,-leg*stride)*.06];
    const ankle=[-.02+swing*1.3-strike*leg*.08,leg*.14,.08+Math.max(0,leg*stride)*.05];
    kit.limb(hip,knee,.06,.07,leather,{seg:7});
    kit.limb(knee,ankle,.055,.05,scale,{seg:7});
    for(let k=1;k<4;k++){
      const q=k/4,p=[knee[0]+(ankle[0]-knee[0])*q+.05,knee[1]+(ankle[1]-knee[1])*q,knee[2]+(ankle[2]-knee[2])*q];
      kit.line([[p[0],p[1]-.04,p[2]],[p[0]+.02,p[1],p[2]-.02],[p[0],p[1]+.04,p[2]]],'#5e5a66',.006,{halo:false});
    }
    kit.blob([ankle[0]+.07,ankle[1],ankle[2]-.03],.12,.055,.05,leather,{seg:8});
    kit.lathe([ankle[0]+.17,ankle[1],ankle[2]-.03],[ankle[0]+.26,ankle[1],ankle[2]-.01],[[0,.03],[1,0]],leather,{seg:5});
  }
  kit.limb([.02,0,.5],[torso(.08),0,.9+breathe],.13,.16,leather,{seg:10});
  kit.blob([torso(.06),0,.76+breathe],.15,.17,.12,scale,{seg:9});
  kit.line([[torso(.17),-.1,.88],[torso(.2),0,.7],[torso(.17),.1,.88]],'#55505e',.008,{halo:false});
  kit.blob([.0,.17,.5],full?.08:.055,full?.07:.05,full?.09:.06,pouch,{seg:8});
  if(full) for(let k=0;k<3;k++) kit.blob([.03+k*.02,.2,.58+k*.012],.018,.008,.018,coin,{seg:5});
  kit.line([[-.02,-.13,.52],[.08,0,.5],[-.02,.13,.52]],'#2a2420',.012,{halo:false});

  const shoulderL=[torso(.06),-.2,.88+breathe],shoulderR=[torso(.06),.2,.88+breathe];
  const elbowR=strike?[torso(.3),.22,.84]:windup?[torso(-.05),.32,.98]:[torso(.2),.3,.66];
  const handR=strike?[torso(.52),.16,.82]:windup?[torso(-.12),.3,1.12]:[torso(.34),.28,.6];
  const elbowL=[torso(.16),-.3,.68-run*.04],handL=[torso(.3+run*.06),-.34,.6+strike*.08];
  kit.limb(shoulderR,elbowR,.05,.045,leather,{seg:7});
  kit.limb(elbowR,handR,.045,.04,scale,{seg:7});
  kit.limb(shoulderL,elbowL,.05,.045,leather,{seg:7});
  kit.limb(elbowL,handL,.045,.04,scale,{seg:7});
  for(const [hand,side] of [[handL,-1],[handR,1]]){
    kit.blob(hand,.045,.04,.04,scale,{seg:7});
    if(side<0) for(let k=-1;k<=1;k++)
      kit.lathe([hand[0]+.03,hand[1]+k*.025,hand[2]],[hand[0]+.1,hand[1]+k*.03,hand[2]-.05],[[0,.012],[1,0]],scale,{seg:4});
  }

  kit.blob([torso(.14),0,1.07+breathe],.19,.19,.2,hood,{seg:11});
  kit.lathe([torso(.0),0,1.16+breathe],[torso(-.26),0,.98+breathe],[[0,.13],[.5,.09],[1,0]],hood,{seg:8});
  kit.blob([torso(.27),0,1.04+breathe],.07,.12,.13,voidFace,{seg:9});
  for(const side of [-1,1]) kit.shade([[torso(.06),side*.2,.96],[torso(.2),side*.24,.9],[torso(.14),side*.2,.72],[torso(-.02),side*.24,.8]],hood);

  const curve=[];
  const dir=strike?[1,-.1,.05]:windup?[.25,.05,-.9]:[.75,0,.55];
  const len=Math.hypot(...dir),d=dir.map(v=>v/len),bend=[-d[2]*.4,0,d[0]*.4];
  for(let k=0;k<=7;k++){
    const q=k/7,arc=Math.sin(q*Math.PI*.9)*.09;
    curve.push([handR[0]+d[0]*(.05+q*.46)+bend[0]*arc,handR[1]+d[1]*(.05+q*.46),handR[2]+d[2]*(.05+q*.46)+bend[2]*arc]);
  }
  const width=q=>.04*(1-q*.85);
  const upper=curve.map((p,k)=>[p[0],p[1]-width(k/7),p[2]+.01]);
  const lower=curve.map((p,k)=>[p[0],p[1]+width(k/7)*.6,p[2]-.01]).reverse();
  kit.shade([...upper,...lower],blade);
  kit.line(upper,'#8a8698',.006,{halo:false});
  kit.limb([handR[0]-d[0]*.08,handR[1],handR[2]-d[2]*.08],[handR[0]+d[0]*.04,handR[1],handR[2]+d[2]*.04],.022,.022,leather,{seg:6});
  kit.draw();
  ctx.restore();

  if(vanish>0 && vanish<1){
    const [x,y]=r.project(...place(0,0,.7));
    for(let k=0;k<9;k++){
      const a=k*.7+t*2,rad=r.scale*size*(.2+vanish*.7)*(.6+(k%3)*.2);
      ctx.fillStyle='rgba(12,14,20,'+(.35*(1-vanish))+')';
      ctx.beginPath();ctx.ellipse(x+Math.cos(a)*rad,y-Math.sin(a)*rad*.6-vanish*r.scale*.4,r.scale*.16,r.scale*.11,a,0,Math.PI*2);ctx.fill();
    }
  }
}
