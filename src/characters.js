import { enemyMoves, weapons, armorItems, potions, rollDuration } from "./data.js";
import { clamp, facing } from "./math.js";
import { swordBlade, weaponAttackPose, weaponGeometry } from './weapon-models.js';
import { drawCape, drawHat, capeLooks, hatLooks } from './wearables.js';
import { drawSummonerRobe, drawSummonerHood } from './depth-art.js';

const figureView=[.6,.6,.552];
const figureLight=(()=>{const v=[-.36,.2,.91],l=Math.hypot(...v);return v.map(n=>n/l);})();
const figureTints=new Map();
const quietBladeAura=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const legacyWeaponFinishes=[
  ['#e0ac70','#7a4f2c','#ffe0aa','#ff9d4a'],
  ['#dde3ea','#6c7584','#ffffff','#9fdcff'],
  ['#f4d274','#8a6622','#fff3c0','#ffcf55'],
  ['#a08bd0','#3a2d5e','#e0d0ff','#b77cff'],
  ['#bc5b4f','#4c1c20','#ffb8a4','#ff4b38'],
  ['#4d4a56','#141318','#8f8b9c','#c9b4ff']
];
const legacyWeaponGrades={blade:1,watchhammer:1,watchrapier:2,axe:2,rivensabre:2,watchshield:2,
  spear:3,kesselrapier:3,rivethammer:3,frostfang:4,glasssabre:4,floodshield:4,ember:5,bellhook:5,rootmaul:6,mistblade:6};

function weaponAura(grade,auraColor,edgeColor,edge,place,time,strength,side){
  const rank=(grade-1)/5;
  const pulse=.94+.06*Math.sin(time*(2+rank)+side);
  const tint=(color,alpha)=>color+Math.round(255*alpha*strength).toString(16).padStart(2,'0');
  const points=edge.map(vertex=>place(...vertex));
  const bands=[
    {points,color:tint(grade===6?'#44266d':auraColor,(.10+.26*rank)*pulse),size:(.056+.235*rank)*pulse},
    {points,color:tint(auraColor,.28+.35*rank),size:.026+.066*rank},
    {points,color:tint(edgeColor,.54+.34*rank),size:.012+.016*rank}
  ];
  const sparks=[];
  if(!quietBladeAura?.matches){
    for(let i=0;i<grade;i++){
      const flow=(time*(.46+rank*.24)+i*.618+(side+1)*.27)%1;
      const index=Math.min(edge.length-2,Math.floor(flow*(edge.length-1)));
      const t=flow*(edge.length-1)-index;
      const [x,y,z]=edge[index].map((value,axis)=>value+(edge[index+1][axis]-value)*t);
      const drift=Math.sin(flow*Math.PI)*(.024+.11*rank);
      sparks.push({points:[place(x-.023,y-drift*.67,z+drift*.7),place(x+.021,y-drift,z+drift)],
        color:tint(i%2?auraColor:edgeColor,(.27+.55*rank)*Math.sin(flow*Math.PI)),size:.012+.020*rank});
    }
  }
  return {lines:[...bands,...sparks],highlight:bands[2]};
}

export function figureTint(color,toward,amount){
  if(amount<=.004 || !color.startsWith('#')) return color;
  const key=color+toward+Math.round(amount*50);
  let cached=figureTints.get(key);
  if(cached) return cached;
  const read=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
  const from=read(color),to=read(toward),step=Math.round(amount*50)/50;
  cached='#'+from.map((v,i)=>Math.round(v+(to[i]-v)*step).toString(16).padStart(2,'0')).join('')+color.slice(7);
  figureTints.set(key,cached);
  return cached;
}

const figureStates=new WeakMap();
let sampleFigureRig=null;
export function useFigureRig(sample){sampleFigureRig=sample;}
const quietFigureRig=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export function figureMotion(actor,time){
  let state=figureStates.get(actor);
  if(!state){
    state={time,x:actor.x,y:actor.y,vx:0,vy:0,speed:0,angle:null,blends:{},drag:[0,0],dragSpeed:[0,0],impact:0,flashed:false,dt:0};
    figureStates.set(actor,state);
  }
  const dt=clamp(time-state.time,0,.1);
  state.time=time;
  state.dt=dt;
  const dx=actor.x-state.x,dy=actor.y-state.y;
  state.x=actor.x;
  state.y=actor.y;
  if(Math.hypot(dx,dy)>2.5){
    state.vx=state.vy=state.speed=0;
    state.drag=[0,0];
    state.dragSpeed=[0,0];
  }else if(dt>0){
    const follow=1-Math.exp(-dt*11);
    state.vx+=(dx/dt-state.vx)*follow;
    state.vy+=(dy/dt-state.vy)*follow;
    state.speed=Math.hypot(state.vx,state.vy);
    const pull=[-state.vx*.055,-state.vy*.055];
    for(let axis=0;axis<2;axis++){
      const force=(pull[axis]-state.drag[axis])*70-state.dragSpeed[axis]*7.5;
      state.dragSpeed[axis]+=force*dt;
      state.drag[axis]=clamp(state.drag[axis]+state.dragSpeed[axis]*dt,-.4,.4);
    }
  }
  state.rig=quietFigureRig?.matches?null:sampleFigureRig?.(time,state.speed);
  const hit=Boolean(actor.flash);
  if(hit && !state.flashed) state.impact=1;
  state.flashed=hit;
  state.impact*=Math.exp(-dt*8);
  return state;
}

export function figureBlend(state,key,target,rate=9){
  const value=state.blends[key]??target;
  return state.blends[key]=value+(target-value)*(1-Math.exp(-state.dt*rate));
}

export function figureTurn(state,target,rate=14,snap=false){
  if(snap || state.angle===null){
    state.angle=target;
    return target;
  }
  const delta=Math.atan2(Math.sin(target-state.angle),Math.cos(target-state.angle));
  state.angle+=delta*(1-Math.exp(-state.dt*rate));
  return state.angle;
}

export function figureLocal(state,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  return {front:state.drag[0]*c+state.drag[1]*s,side:-state.drag[0]*s+state.drag[1]*c+(state.rig?.twist??0),
    speed:state.speed,squash:state.impact+(state.rig?.lift??0)};
}

function figureHull(points){
  if(points.length<4) return points;
  const sorted=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const turn=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lower=[],upper=[];
  for(const p of sorted){
    while(lower.length>1 && turn(lower.at(-2),lower.at(-1),p)<=0) lower.pop();
    lower.push(p);
  }
  for(let i=sorted.length-1;i>=0;i--){
    const p=sorted[i];
    while(upper.length>1 && turn(upper.at(-2),upper.at(-1),p)<=0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0,-1).concat(upper.slice(0,-1));
}

export function figureKit(r,place,{outline='#0b1116',flash=0,ink=32}={}){
  const parts=[];
  const deep=r.reveal?r.reveal():0;
  const width=clamp(r.scale*.027,1,4.4);
  const brighten=color=>{
    if(flash) color=figureTint(color,'#fff1d2',flash*.72);
    return deep?figureTint(color,'#f4ecd6',deep*.34):color;
  };
  const toWorld=([f,s,h])=>place(f,s,h);
  const depthOf=([x,y,z])=>x+y+.92*z;
  const unit=v=>{const l=Math.hypot(...v)||1;return v.map(n=>n/l);};
  const sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  function tone(ramp,normal){
    const lit=dot(normal,figureLight);
    return brighten(ramp[Math.min(ramp.length-1,lit>.64?0:lit>.2?1:lit>-.3?2:3)]);
  }
  function add(faces,center,lines=[]){
    if(faces.length || lines.length) parts.push({faces,lines,depth:depthOf(toWorld(center))});
  }
  const detail=clamp(r.scale/86,.5,1)*(1-deep*.42);
  function lathe(a,b,profile,ramp,{seg=10,ratio=1,arc=null,roll=0,cull=true}={}){
    seg=Math.max(5,Math.round(seg*detail));
    const axis=sub(b,a),length=Math.hypot(...axis)||1,dir=axis.map(v=>v/length);
    const reference=Math.abs(dir[1])<.9?[0,1,0]:[1,0,0];
    const e1=unit(sub(reference,dir.map(v=>v*dot(reference,dir))));
    const e2=cross(dir,e1);
    const [start,end]=arc??[0,Math.PI*2];
    const steps=arc?Math.max(2,Math.round(seg*(end-start)/(Math.PI*2))):seg;
    const rings=profile.map(([t,radius])=>{
      const middle=a.map((v,i)=>v+axis[i]*t);
      return {middle:toWorld(middle),points:Array.from({length:steps+(arc?1:0)},(_,j)=>{
        const angle=start+(end-start)*j/steps+roll;
        const u=Math.cos(angle)*radius*ratio,w=Math.sin(angle)*radius;
        return toWorld(middle.map((v,i)=>v+e1[i]*u+e2[i]*w));
      })};
    });
    const faces=[];
    for(let i=1;i<rings.length;i++){
      const low=rings[i-1],high=rings[i];
      const count=arc?steps:steps;
      for(let j=0;j<count;j++){
        const n=arc?j+1:(j+1)%steps;
        const points=[low.points[j],low.points[n],high.points[n],high.points[j]];
        const center=points.reduce((sum,p)=>sum.map((v,k)=>v+p[k]/4),[0,0,0]);
        const axisPoint=low.middle.map((v,k)=>(v+high.middle[k])/2);
        const normal=unit(sub(center,axisPoint));
        if(cull && dot(normal,figureView)<-.06) continue;
        faces.push({points,color:tone(ramp,normal)});
      }
    }
    add(faces,a.map((v,i)=>(v+b[i])/2));
  }
  function blob(center,front,side,height,ramp,options={}){
    const [f,s,h]=center;
    const shape=options.shape??[[0,0],[.1,.62],[.3,.93],[.55,1],[.78,.9],[.93,.6],[1,0]];
    lathe([f,s,h-height],[f,s,h+height],shape.map(([t,k])=>[t,k*front]),ramp,{...options,ratio:side/front});
  }
  function limb(a,b,ra,rb,ramp,options={}){
    const length=Math.hypot(...sub(b,a))||1;
    lathe(a,b,[[-ra/length,0],[-ra*.55/length,ra*.84],[0,ra],[1,rb],[1+rb*.55/length,rb*.84],[1+rb/length,0]],ramp,
      {seg:options.seg??8,...options});
  }
  function panel(points,color,{cull=false,depth=0}={}){
    const world=points.map(toWorld);
    if(cull){
      const normal=unit(cross(sub(world[1],world[0]),sub(world[2],world[0])));
      if(dot(normal,figureView)<0) return;
    }
    const center=points.reduce((sum,p)=>sum.map((v,k)=>v+p[k]/points.length),[0,0,0]);
    center[0]+=depth;
    add([{points:world,color:brighten(color)}],center);
  }
  function shade(points,ramp,options={}){
    const world=points.map(toWorld);
    const normal=unit(cross(sub(world[1],world[0]),sub(world[2],world[0])));
    const facing=dot(normal,figureView);
    if(options.cull && facing<0) return;
    const center=points.reduce((sum,p)=>sum.map((v,k)=>v+p[k]/points.length),[0,0,0]);
    add([{points:world,color:tone(ramp,facing<0?normal.map(v=>-v):normal)}],center);
  }
  function line(points,color,size,{halo=true}={}){
    const center=points.reduce((sum,p)=>sum.map((v,k)=>v+p[k]/points.length),[0,0,0]);
    add([],center,[{points:points.map(toWorld),color:brighten(color),size,halo}]);
  }
  function worldPart(faces,lines=[]){
    if(!faces.length) return;
    const all=faces.flatMap(face=>face.points);
    parts.push({faces:faces.map(face=>({points:face.points,color:brighten(face.color)})),lines,ordered:true,
      depth:all.reduce((sum,p)=>sum+depthOf(p),0)/all.length});
  }
  function draw(){
    const {ctx}=r;
    ctx.save();
    ctx.lineJoin='round';
    ctx.lineCap='round';
    let seed=0;
    const area=points=>Math.abs(points.reduce((sum,p,i)=>{
      const q=points[(i+1)%points.length];
      return sum+p[0]*q[1]-q[0]*p[1];
    },0))*.5;
    for(const part of parts) part.screen=part.faces.map(face=>face.points.map(p=>r.project(...p)));
    const inked=new Set();
    if(ink && r.surfaceFace && r.captureSurface){
      const ranked=parts.flatMap(part=>part.faces.map((face,i)=>({face,size:area(part.screen[i])})))
        .filter(entry=>entry.size>=45).sort((a,b)=>b.size-a.size).slice(0,ink);
      for(const entry of ranked) inked.add(entry.face);
    }
    for(const part of parts.sort((a,b)=>a.depth-b.depth)){
      const screen=part.screen;
      const hull=screen.length?figureHull(screen.flat()):null;
      if(outline && hull){
        ctx.beginPath();
        for(const points of part.ordered?screen:[hull]){
          points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
          ctx.closePath();
        }
        ctx.strokeStyle=outline;
        ctx.lineWidth=width;
        ctx.stroke();
      }
      const typography=r.captureSurface?r.game?.typography:null;
      if(part.ordered){
        part.faces.forEach((face,i)=>{
          if(inked.has(face)) r.surfaceFace(screen[i],face.color,seed++,'gear');
          else r.polygon(screen[i],face.color);
          ctx.strokeStyle=face.color;
          ctx.lineWidth=.8;
          ctx.stroke();
        });
      }else{
        const buckets=new Map();
        part.faces.forEach((face,i)=>{
          if(!buckets.has(face.color)) buckets.set(face.color,[]);
          const points=screen[i];
          const signed=points.reduce((sum,p,k)=>{const q=points[(k+1)%points.length];return sum+p[0]*q[1]-q[0]*p[1];},0);
          buckets.get(face.color).push(signed<0?[...points].reverse():points);
        });
        if(typography && hull) typography.occludeInk(hull);
        for(const [color,shapes] of buckets){
          ctx.beginPath();
          for(const points of shapes){
            points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
            ctx.closePath();
          }
          ctx.fillStyle=color;
          ctx.fill();
          ctx.strokeStyle=color;
          ctx.lineWidth=.8;
          ctx.stroke();
        }
        if(typography) part.faces.forEach((face,i)=>{
          if(inked.has(face)) typography.stampInk(screen[i],seed++,'gear');
        });
      }
      for(const stroke of part.lines){
        const points=stroke.points.map(p=>r.project(...p));
        ctx.beginPath();
        points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
        if(outline && stroke.halo){
          ctx.strokeStyle=outline;
          ctx.lineWidth=Math.max(1,r.scale*stroke.size)+width*1.3;
          ctx.stroke();
        }
        ctx.strokeStyle=stroke.color;
        ctx.lineWidth=Math.max(.7,r.scale*stroke.size);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  return {lathe,blob,limb,panel,shade,line,worldPart,draw,deep};
}

export class CharacterRenderer {
  constructor(game) {
    this.game = game;
  }

  previewArmor(canvas,armor,direction){
    const {game}=this;
    const ctx=canvas.getContext('2d');
    const {width,height}=canvas;
    const scale=Math.min(width*.49,height*.54);
    const light=ctx.createRadialGradient(width*.47,height*.47,12,width*.45,height*.54,width*.59);
    light.addColorStop(0,'#465450');
    light.addColorStop(.63,'#243339');
    light.addColorStop(1,'#111a22');
    ctx.fillStyle=light;
    ctx.fillRect(0,0,width,height);
    const project=(x,y,z)=>[width*.47+(x-y)*scale*.866,height*.83+(x+y)*scale*.46-z*scale];
    ctx.fillStyle='#10171bdd';
    ctx.beginPath();
    ctx.ellipse(width*.47,height*.83,scale*.37,scale*.105,0,0,Math.PI*2);
    ctx.fill();
    const sceneRenderer={ctx,scale,project,ring(){},polygon:game.sceneRenderer.polygon};
    const profile={...game.profile,armor,weapon:'fists',offhand:null};
    const weapon=weapons.fists;
    const combat={swingSpec:weapon,swingSide:1};
    this.actor({x:0,y:0,elevation:0},{profile,sceneRenderer,combat,equipped:()=>weapon,
      attack:0,roll:0,aim:direction,time:0,active:false});
  }

  actor(a,game=this.game) {
    const combat = game.combat;
    const sceneRenderer = game.sceneRenderer;
    const use=combat.usingItem;
    const {body,head}=game.profile.armor;
    const capeId=capeLooks[game.profile.wardrobe?.cape]?game.profile.wardrobe.cape:null;
    const hatId=hatLooks[game.profile.wardrobe?.hat]?game.profile.wardrobe.hat:null;
    const longCoat=body==='citycoat'||body==='woven';
    const foundryVisor=head==='forgemask';
    const unarmed=game.equipped()===weapons.fists;
    const lift=use?clamp(Math.min(use.elapsed/.25,1,(potions[use.id].duration-use.elapsed)/.22),0,1):0;
    const size=1;
    const cast=combat.riftCast;
    const charging=combat.weaponCharge;
    const motion=figureMotion(a,game.time);
    const direction=figureTurn(motion,game.aim,15,Boolean(game.attack||game.roll||charging||cast||combat.guarding||use||combat.playerDeath));
    const moving=!charging && game.active && game.input.movement().some(Boolean) && !game.attack && !game.roll && !combat.riftCast;
    const pace=figureBlend(motion,'pace',moving?1:0,moving?10:7);
    const drift=figureLocal(motion,direction);
    const activeWeapon=combat.swingSpec;
    const usingGleve=game.attack>0 && Boolean(activeWeapon.strikes);
    const fencing=game.attack>0 && activeWeapon.style==='rapier';
    const attackPose=weaponAttackPose(activeWeapon,game.attack);
    const clothPose=attackPose && weaponAttackPose(activeWeapon,Math.min(activeWeapon.duration,game.attack+.055));
    const thrustStart=(activeWeapon.strikes?.[1].impact??activeWeapon.impact)+.12;
    const gleveThrust=usingGleve||fencing?Math.sin(clamp((thrustStart-game.attack)/.29,0,1)*Math.PI):0;
    const gleveSwing=usingGleve?clamp((.70-game.attack)/.29,0,1):0;
    const gleveRecover=usingGleve?1-clamp((.40-game.attack)/.20,0,1):0;
    const twist=attackPose?attackPose.twist*combat.swingSide:(gleveSwing-.52)*gleveRecover*combat.swingSide*.64;
    const weight=attackPose?attackPose.front*.36:usingGleve||fencing?.18*gleveThrust-.045*gleveRecover:0;
    const stride=Math.sin(game.time*(use?9:combat.sprinting?21:15))*(use?.08:combat.sprinting?.25:.17)*pace;
    const lean=clamp(drift.speed*.016,0,.085)*pace-drift.front*.25;
    const squash=drift.squash*.075;
    const rollPhase=game.roll?1-game.roll/rollDuration:0;
    const fall=combat.playerDeath?clamp(combat.playerDeath.age/.65,0,1)**1.65:0;
    const buckled=combat.guardBreak>0?Math.sin((1-combat.guardBreak/.85)*Math.PI)**.72:0;
    const hit=combat.shieldImpact&&!combat.shieldImpact.broken?Math.max(0,1-combat.shieldImpact.age/.19):0;
    const turn=game.roll?rollPhase*Math.PI*2:-fall*1.35-buckled*.29-hit*.075;
    const tuck=game.roll?Math.sin(rollPhase*Math.PI)*.34:fall*.25+buckled*.28;
    const forwardX=Math.cos(direction), forwardY=Math.sin(direction);
    const weaponFaces=[];
    const bladeSparks=[];
    const bladeLight=[];
    const bladeHighlights=[];
    const auraStrength=(game.profile.effectStrength??80)/100*(1-fall);
    const ramp=colors=>[figureTint(colors[0],'#fff6e4',.22),...colors];
    const armorTint=armorItems[body]?.colors||['#787673','#4f4944','#35312f'];
    const accent={jackpot:'#ffd27a',frostscale:'#a6ecff',basaltmail:'#ff936a',rootcoat:'#bfe384',reed:'#ade3a0',guard:'#d9e4ff',
      woven:'#a3ebc9',citycoat:'#ffd08c'}[body]??'#bb8cff';
    const glow=[figureTint(accent,'#ffffff',.55),accent,figureTint(accent,'#000000',.35),figureTint(accent,'#000000',.62)];
    const cloth=[figureTint('#3e3846',armorTint[0],.1),figureTint('#26222d',armorTint[1],.1),'#18161d','#0c0b0f'];
    const trousers=['#3f3b46','#2c2932','#1e1c23','#121116'];
    const plate=['#7f8597',figureTint('#363944',armorTint[0],.3),figureTint('#22232b',armorTint[1],.22),'#0c0d11'];
    const edgeLine=figureTint('#c9cfdc',accent,.12);
    const glowSpots=[];
    const look=armorItems[body]?.look??'knight';
    const heavy=look==='heavy',light=look==='light',medic=look==='medic';
    const facingViewer=forwardX*figureView[0]+forwardY*figureView[1]>-.12;
    const leather=['#6d554b','#48372f','#2e231f','#1a1311'];
    const metal=plate;
    const hoodTint=armorItems[head]?.colors?.[1];
    const tabard=['#f6f3ec','#ddd7cb','#aaa397','#6e6961'];
    const hood=hoodTint?[figureTint('#433d4d',hoodTint,.28),figureTint('#2b2733',hoodTint,.24),'#1a171f','#0c0b0f']:cloth;
    const bob=Math.abs(stride)*.12;
    const kit=figureKit(sceneRenderer,(front,side,height)=>point(side,front,height>.42?height+bob:height),
      {flash:a.flash?1:0,ink:46});
    const breathe=!game.roll && !game.attack ? Math.sin(game.time*(2.35+5.65*pace))*(.009+.009*pace) : 0;
    function point(side,front,height){
      if(usingGleve||fencing||attackPose){
        const upper=clamp(height/.84,0,1);
        const lean=twist*upper;
        const c=Math.cos(lean),s=Math.sin(lean);
        [side,front]=[side*c+front*s,front*c-side*s+weight*(.28+upper*.72)];
        height-=(attackPose?attackPose.load*.105+attackPose.drive*.035:gleveThrust*.066)*upper;
      }
      front+=lean*Math.max(0,height-.3);
      side*=(1+squash*.6)*(height>.7?1.04:.9)*(light?.8:heavy?1.16:1);
      height*=(1-squash)*1.1;
      const vertical=height+breathe*Math.max(0,height-.41)-.61;
      const shift=front*Math.cos(turn)+vertical*Math.sin(turn)*(1-tuck);
      const z=.61+vertical*Math.cos(turn)*(1-tuck)-front*Math.sin(turn)-tuck*.19;
      return [
        a.x+(forwardX*shift-forwardY*side)*size,
        a.y+(forwardY*shift+forwardX*side)*size,
        a.elevation+Math.max(.018,z)*size
      ];
    }
    function face(points,color){
      weaponFaces.push({points,color});
    }
    sceneRenderer.ring(a,.31*size,'#090f1460');
    for(const leg of [-1,1]){
      const step=attackPose?(leg===combat.swingSide?.25:-.12)*attackPose.drive-.07*attackPose.load:
        usingGleve||fencing?(leg===combat.swingSide?.32:-.11)*gleveThrust:0;
      const foot=leg*stride+step;
      const raise=Math.max(0,Math.sin(game.time*(use?9:combat.sprinting?21:15)+(leg>0?Math.PI*.5:-Math.PI*.5)))*.07*pace;
      const ankle=[foot,leg*.115,.1+raise];
      const knee=[foot*.5+.05+raise*.6,leg*.11,.31+raise*.5];
      const hip=[0,leg*.09,.52];
      kit.limb(knee,hip,.07,.088,trousers);
      kit.limb(ankle,knee,.062,.07,plate,{seg:8});
      kit.blob([knee[0]+.05,knee[1],knee[2]+.01],.056,.064,.06,plate,{seg:8});
      kit.lathe([knee[0]+.09,knee[1],knee[2]+.02],[knee[0]+.17,knee[1],knee[2]+.06],[[0,.024],[1,0]],plate,{seg:5});
      kit.limb([foot-.005,leg*.115,.08+raise],[foot,leg*.115,.21+raise],.074,.07,plate,{seg:8});
      kit.blob([foot+.06,leg*.12,.065+raise],.14,.08,.066,plate,{seg:9});
      kit.line([[foot+.02,leg*.12,.13+raise],[foot+.16,leg*.12,.09+raise]],plate[0],.009,{halo:false});
    }
    if(capeId) drawCape(kit,capeId,{time:game.time,pace,stride,front:drift.front,side:drift.side,
      drag:(clothPose?.twist??0)*combat.swingSide,sprinting:combat.sprinting,seed:a.x*.9+a.y*.7});
    else {
      const wind=.028*Math.sin(game.time*2.35+a.x*.9+a.y*.7);
      const trail=.03+(combat.sprinting?.26:.12)*pace+Math.max(0,-drift.front)*.75;
      const lift=Math.max(0,-drift.front)*.32;
      const strips=6;
      const edge=i=>-.27+i*.54/strips;
      for(let i=0;i<strips;i++){
        const left=edge(i),right=edge(i+1);
        const phase=game.time*(3.2+7*pace)+i*1.3;
        const drag=(clothPose?.twist??0)*combat.swingSide;
        const sway=wind+.035*Math.sin(phase)+drift.side*.5*(1+i*.08)-drag*.55;
        const hem=(longCoat?.08:.14)+((i*7)%3)*.05-Math.abs(stride)*.1+lift*(.8+i%2*.4)+Math.abs(drag)*.26;
        const back=-.32-trail*(1+(i%3)*.15);
        const seamLeft=[(back-.15)*.5+sway*.18,left+sway*.23,.57+Math.abs(drag)*.12];
        const seamRight=[(back-.15)*.5+sway*.18,right+sway*.23,.57+Math.abs(drag)*.12];
        kit.shade([[-.15,left*.9,.9],[-.15,right*.9,.9],seamRight,seamLeft],cloth);
        kit.shade([seamLeft,seamRight,[back+sway,right*1.12+sway*.62,hem+.05],
          [back-.04+sway,(left+right)*.56+sway*.62,hem-.03],[back+sway,left*1.12+sway*.62,hem+.06]],cloth);
      }
    }
    for(const wing of [-1,1]){
      const sway=.025*Math.sin(game.time*2.6+wing*1.7)+drift.side*.25;
      const flare=Math.max(0,-drift.front)*.2+pace*.05;
      const drape=[cloth[1],cloth[2],cloth[3],'#060508'];
      kit.shade([[.02,wing*.29,.97],[.1,wing*.33,.9],[.12+sway*.3,wing*(.4+flare),.5],[.1,wing*(.45+flare),.2],
        [-.04,wing*(.42+flare),.28],[-.1+sway,wing*(.44+flare),.13],[-.16,wing*(.38+flare),.3],[-.14,wing*.29,.92]],drape);
    }
    const skirtLow=longCoat?.18:.27;
    if(body==='summonerRobe') drawSummonerRobe(kit,{time:game.time,pace,side:drift.side,front:drift.front});
    kit.lathe([0,0,skirtLow],[0,0,.6],[[0,.205],[.45,.18],[1,.152]],medic?tabard:cloth,{ratio:1.14,seg:12});
    if(heavy) kit.lathe([0,0,.3],[0,0,.6],[[0,.235],[.5,.215],[1,.18]],plate,{ratio:1.14,seg:14});
    if(!light) for(const side of [-1,1]){
      kit.shade([[.155,side*.03,.6],[.15,side*.16,.58],[.2,side*.18,.4],[.21,side*.04,.42]],plate,{cull:true});
      kit.shade([[.05,side*.18,.6],[-.05,side*.2,.58],[-.06,side*.24,.4],[.06,side*.22,.42]],plate,{cull:true});
    }
    {
      const flap=drift.side*.3+Math.sin(game.time*2.1)*.015;
      kit.shade([[.17,-.07,.56],[.17,.07,.56],[.25+Math.max(0,-drift.front)*.1,.08+flap,.2],[.23,flap,.25],[.25,-.08+flap,.19]],cloth);
    }
    kit.lathe([0,0,.56],[0,0,.63],[[0,.162],[1,.162]],leather,{ratio:1.15,seg:12});
    kit.blob([.17,0,.595],.02,.045,.04,plate,{seg:6});
    kit.blob([.19,0,.595],.012,.018,.018,glow,{seg:5});
    if(facingViewer && !game.roll) glowSpots.push([point(0,.2,.595),accent,.06]);
    kit.blob([.02,.2,.52],.065,.042,.06,medic?['#f6f3ec','#ddd7cb','#aaa397','#6e6961']:leather,{seg:7});
    if(medic){
      kit.panel([[.088,.2,.5],[.088,.24,.5],[.088,.24,.56],[.088,.2,.56]].map(([u,v,h])=>[u-.002,v-.02,h]),'#d8262e');
      glowSpots.push([point(.2,.09,.53),'#ff5a5a',.04]);
    }
    if(heavy){
      kit.blob([.19,0,.6],.03,.07,.055,['#ffe9b0','#d9ad5c','#94672c','#4f3314'],{seg:8});
      for(let i=0;i<7;i++){
        const a=-Math.PI/2+(i-3)*.32;
        kit.line([[Math.cos(a)*.24+.02,Math.sin(a)*.24,.56],[Math.cos(a)*.26+.02,Math.sin(a)*.26,.32]],edgeLine,.007,{halo:false});
      }
    }
    if(light){
      kit.line([[.2,.17,.92],[.21,-.15,.6]],leather[0],.016,{halo:false});
      for(let i=0;i<3;i++) kit.lathe([.205,.1-i*.08,.84-i*.06],[.225,.13-i*.08,.92-i*.06],[[0,.012],[1,0]],plate,{seg:4});
    }
    if(!light && !heavy && !medic){
      kit.shade([[.2,-.05,.6],[.2,.05,.6],[.24+Math.max(0,-drift.front)*.08,.06,.26],[.24+Math.max(0,-drift.front)*.08,-.06,.26]],
        [figureTint(accent,'#000000',.05),figureTint(accent,'#000000',.3),figureTint(accent,'#000000',.55),'#1a1222']);
      kit.line([[.21,-.05,.59],[.25,-.06,.27]],['#ffe9b0','#d9ad5c','#94672c','#4f3314'][1],.006,{halo:false});
      kit.line([[.21,.05,.59],[.25,.06,.27]],['#ffe9b0','#d9ad5c','#94672c','#4f3314'][1],.006,{halo:false});
    }
    kit.lathe([0,0,.6],[0,0,.99],[[0,.152],[.35,.162],[.75,.176],[1,.13]],cloth,{ratio:1.17,seg:12});
    if(light){
      kit.lathe([0,0,.67],[0,0,.94],[[0,.165],[.5,.18],[1,.155]],leather,{ratio:1.17,seg:12,arc:[-Math.PI/2-.95,-Math.PI/2+.95]});
      kit.line([[.19,-.12,.92],[.2,.12,.7]],leather[2],.018,{halo:false});
    }else if(medic){
      kit.lathe([0,0,.66],[0,0,.97],[[0,.172],[.45,.194],[.85,.19],[1,.163]],tabard,
        {ratio:1.17,seg:14,arc:[-Math.PI/2-1.15,-Math.PI/2+1.15]});
      kit.panel([[.215,-.035,.72],[.215,.035,.72],[.215,.035,.92],[.215,-.035,.92]],'#d8262e');
      kit.panel([[.216,-.1,.79],[.216,.1,.79],[.216,.1,.85],[.216,-.1,.85]],'#d8262e');
    }else kit.lathe([0,0,.67],[0,0,.96],[[0,.168],[.45,.19],[.85,.186],[1,.16]],plate,
      {ratio:heavy?1.24:1.17,seg:14,arc:[-Math.PI/2-1.12,-Math.PI/2+1.12]});
    if(!light && !medic) kit.line([[.2,0,.7],[.212,0,.93]],edgeLine,.01,{halo:false});
    kit.line([[.19,-.13,.9],[.2,0,.94],[.19,.13,.9]],edgeLine,.009,{halo:false});
    kit.line([[.19,.15,.93],[.2,-.12,.66]],leather[1],.02,{halo:false});
    kit.blob([.215,.03,.79],.014,.022,.022,glow,{seg:6});
    if(facingViewer && !game.roll) glowSpots.push([point(.03,.22,.79),accent,.075]);
    kit.line([[.2,-.16,.68],[.215,0,.66],[.2,.16,.68]],edgeLine,.008,{halo:false});
    kit.lathe([0,0,.92],[0,0,1.0],[[0,.15],[.6,.13],[1,.1]],light?leather:plate,{ratio:1.12,seg:12});
    if(heavy){
      kit.lathe([0,0,.9],[0,0,1.04],[[0,.19],[.6,.17],[1,.13]],plate,{ratio:1.15,seg:14});
      for(const side of [-1,1]) kit.blob([-.01,side*.3,.99],.15,.13,.12,plate,{seg:10});
    }
    if(light) for(const side of [-1,1]) kit.blob([0,side*.26,.94],.09,.07,.06,leather,{seg:8});
    for(const side of [-1,1]){
      for(let lame=0;lame<(light?0:heavy?4:3);lame++){
        const z=.93-lame*.06,out=.245+lame*(heavy?.03:.022)+(heavy?.025:0);
        kit.lathe([0,side*(out-.06),z-.05],[0,side*(out+.02),z+.04-lame*.01],[[0,.125-lame*.01],[.55,.12-lame*.012],[1,.05]],plate,
          {seg:9,ratio:1.08,arc:side<0?[-Math.PI*1.2,.2]:[-Math.PI-.2,Math.PI*.2]});
      }
      if(!light && !medic && !heavy){
        kit.lathe([-.01,side*.29,.98],[-.07,side*.39,1.13],[[0,.034],[1,0]],plate,{seg:5});
        kit.lathe([.05,side*.3,.94],[.08,side*.42,1.02],[[0,.024],[1,0]],plate,{seg:5});
      }
      if(heavy){
        kit.line([[.06,side*.22,1.06],[-.02,side*.38,1.04],[-.1,side*.4,.93]],['#ffe9b0','#d9ad5c','#94672c','#4f3314'][1],.012,{halo:false});
        kit.blob([.05,side*.36,1.02],.018,.018,.018,['#ffe9b0','#d9ad5c','#94672c','#4f3314'],{seg:5});
      }
      if(!light && !heavy && !medic) kit.line([[.09,side*.25,.96],[.04,side*.32,.97],[-.04,side*.31,.98]],accent,.008,{halo:false});
      if(medic) kit.panel([[0,side*.31,.9],[0,side*.31,.99],[.05,side*.31,.99],[.05,side*.31,.9]].map(([u,v,h],i)=>[u+.02,v,h]),'#d8262e');
      kit.line([[.1,side*.26,.98],[.02,side*.34,.99],[-.08,side*.3,1.0]],edgeLine,.009,{halo:false});
      kit.line([[.08,side*.28,.87],[-.06,side*.33,.88]],edgeLine,.007,{halo:false});
    }
    const gripFor=(weapon,side)=>{
      if(weapon.block){
        const raised=combat.guarding;
        const swinging=game.attack && combat.swingSide===side;
        const bash=swinging?Math.sin((1-game.attack/weapon.duration)*Math.PI):0;
        return [.24+bash*.48-hit*.15,(raised?.05:.37)-.06,(raised?.99:.65)+bash*.12-buckled*.22];
      }
      const swinging=game.attack && combat.swingSide===side;
      if(weapon.ranged) return [.25+(swinging?.29:0),swinging?.12:.29,swinging?.88:.63];
      if(swinging && attackPose) return [.22+attackPose.front,side*(.335+.07*attackPose.load-.14*attackPose.drive),.61+attackPose.lift];
      const glaive=Boolean(weapon.strikes || weapon.technique==='Nebelsichel');
      const thrust=(glaive||weapon.style==='rapier'||weapon.model==='spear') && swinging?gleveThrust:0;
      const raising=charging?.side===side?Math.min(1,charging.age/.42):0;
      const driving=swinging && weapon.technique==='Glockenbrecher'?clamp((game.attack-weapon.impact)/.3,0,1):0;
      return [.22+thrust*.56,side*(.335-thrust*.19),.61+thrust*.13+raising*.38+driving*.44];
    };
    const mainWeapon=game.attack&&combat.swingSide===1?activeWeapon:game.equipped();
    const offWeapon=!combat.workshop && game.profile.offhand && !game.equipped().block && !game.equipped().ranged && use?.id!=='heal'?
      (game.attack&&combat.swingSide===-1?activeWeapon:weapons[game.profile.offhand]):null;
    for(const side of [-1,1]){
      const shoulder=[0,side*.215,.86];
      let hand;
      if(lift && (side===1 || use.id==='heal')){
        const handing=use.recipient==='companion';
        hand=[.095+(handing?.49:.18)*lift,side*.27*(1-.79*lift),.54+(handing?.05:.49)*lift];
      }else if(unarmed){
        const punch=game.attack && combat.swingSide===side?Math.sin(Math.PI*(1-game.attack/weapons.fists.duration)):0;
        hand=[.24+.57*punch,side*.27*(1-.45*punch),.73+.14*punch-.06];
      }else if(side===1 && !use){
        hand=gripFor(mainWeapon,1);
      }else if(side===-1 && mainWeapon.ranged && game.attack && !use){
        hand=[.22-.22*(attackPose?.load??0),.10,.88];
      }else if(side===-1 && offWeapon){
        hand=gripFor(offWeapon,-1);
      }else{
        const swing=-stride*side*1.4;
        hand=attackPose?[.07-.14*attackPose.drive,side*(.27+.11*attackPose.load),.5+.2*attackPose.load]:[.07+swing,side*.27,.5];
      }
      const reach=[hand[0]-shoulder[0],hand[1]-shoulder[1],hand[2]-shoulder[2]];
      const span=Math.hypot(...reach);
      const bend=Math.max(0,.46-span)*.9;
      const elbow=[shoulder[0]+reach[0]*.5-bend*.5-.03,shoulder[1]+reach[1]*.5+side*(.06+bend*.4),shoulder[2]+reach[2]*.5-bend*.25];
      kit.limb(shoulder,elbow,.072,.062,cloth,{seg:8});
      kit.blob(elbow,heavy?.065:.05,heavy?.07:.055,heavy?.065:.05,light?leather:plate,{seg:7});
      kit.limb(elbow,hand,heavy?.08:.064,heavy?.07:.056,light?leather:plate,{seg:8});
      kit.line([[elbow[0]+(hand[0]-elbow[0])*.55,elbow[1]+(hand[1]-elbow[1])*.55,elbow[2]+(hand[2]-elbow[2])*.55+.06],
        [elbow[0]+(hand[0]-elbow[0])*.55,elbow[1]+(hand[1]-elbow[1])*.55,elbow[2]+(hand[2]-elbow[2])*.55-.06]],leather[1],.012,{halo:false});
      kit.blob(hand,heavy?.075:.062,heavy?.068:.056,heavy?.066:.054,light?leather:plate,{seg:8});
      if(lift && side===1 && use.drink==='beer'){
        const rise=.16*(1-.67*lift),tilt=.14*lift;
        kit.limb([hand[0]-tilt*.2,hand[1],hand[2]+.02],[hand[0]-tilt,hand[1],hand[2]+rise+.08],.075,.07,['#ffd36a','#e6a93a','#a8711c','#5c3a0a']);
        kit.blob([hand[0]-tilt,hand[1],hand[2]+rise+.1],.07,.07,.035,['#ffffff','#f4efe2','#d9d2bf','#9a927e']);
        kit.limb([hand[0]-tilt*.2,hand[1]+.07,hand[2]+.04],[hand[0]-tilt*.6,hand[1]+.1,hand[2]+rise],.018,.018,['#f6f1e4','#d9d2bf','#a8a08a','#6a6452']);
      }else if(lift && side===1 && use.drink==='cocktail'){
        const rise=.16*(1-.67*lift),tilt=.14*lift;
        const top=[hand[0]-tilt,hand[1],hand[2]+rise+.1];
        kit.limb([hand[0]-tilt*.2,hand[1],hand[2]],[hand[0]-tilt*.5,hand[1],hand[2]+rise*.5],.012,.012,['#ffffff','#dff6ff','#9fd0e8','#5a8aa3']);
        kit.lathe([hand[0]-tilt*.5,hand[1],hand[2]+rise*.5],top,[[0,.01],[1,.07]],['#ff9ac8','#ff5fa8','#c8327a','#6a1240'],{seg:10});
        kit.limb(top,[top[0]+.02,top[1]+.05,top[2]+.09],.006,.006,['#9a7a4a','#7a5a30','#5a3e1a','#2e1e0a']);
        kit.lathe([top[0]+.02,top[1]+.05,top[2]+.09],[top[0]+.02,top[1]+.05,top[2]+.11],[[0,.06],[1,0]],['#7dff6a','#4ac83a','#2a8a22','#124a10'],{seg:8});
      }else if(lift && (side===1 || use.id==='heal') && use.id==='focus' && !use.drink){
        const rise=.16*(1-.67*lift),tilt=.14*lift;
        kit.limb([hand[0]-tilt*.2,hand[1],hand[2]+.04],[hand[0]-tilt,hand[1],hand[2]+rise+.06],.06,.05,['#a9e8c4','#7cc59b','#52836a','#2f5a45']);
        kit.blob([hand[0]-tilt,hand[1],hand[2]+rise+.08],.03,.03,.03,['#e9fff0','#c4e7d2','#94d6ac','#52836a']);
      }
    }
    kit.limb([0,0,.95],[0,0,1.02],.07,.07,cloth,{seg:8});
    const peak=head==='reedhood'?.03:.07;
    if(head==='summonerHood') drawSummonerHood(kit,{time:game.time,pace});
    else {
      kit.lathe([-.03,0,.9],[-.04,0,1.0],[[0,.27],[.6,.22],[1,.15]],hood,{seg:14,ratio:1.12,arc:[-Math.PI/2+.62,Math.PI*1.5-.62]});
      kit.blob([-.035,0,1.1],.13,.13,.14,hood,{seg:12,shape:[[0,.55],[.25,.92],[.55,1],[.8,.85],[1,.4]]});
      if(!hatId) kit.lathe([-.07,0,1.19],[-.15-peak,0,1.27+peak],[[0,.09],[.6,.05],[1,0]],hood,{seg:6});
    }
    kit.blob([.045,0,1.08],.075,.086,.088,['#141218','#0d0c10','#08070a','#040305'],{seg:10});
    const eyes=foundryVisor?['#fff4d2','#ffc873','#d78f4f','#6b3a22']:glow;
    if(heavy){
      kit.lathe([.0,0,.97],[.0,0,1.27],[[0,.16],[.55,.165],[.85,.15],[1,.09]],plate,{seg:14,ratio:1.05});
      kit.lathe([.0,0,1.26],[.0,0,1.33],[[0,.06],[1,0]],plate,{seg:8});
      kit.panel([[.165,-.075,1.07],[.165,.075,1.07],[.165,.075,1.095],[.165,-.075,1.095]],'#07060a');
      kit.line([[.168,0,.99],[.168,0,1.06]],edgeLine,.012,{halo:false});
      kit.line([[.16,-.1,1.2],[.17,0,1.24],[.16,.1,1.2]],edgeLine,.01,{halo:false});
    }
    for(const eye of [-1,1]){
      kit.blob([heavy?.17:.115,eye*.034,1.08],.01,.022,.009,eyes,{seg:6});
      if(facingViewer && !game.roll) glowSpots.push([point(eye*.034,.12,1.08),eyes[1],.07]);
    }
    if(foundryVisor || head==='helm' || head==='auroraMask' || head==='rootvisor'){
      const mask=head==='auroraMask'?['#c9eee5','#7fb3b0','#4b6c73','#26343e']:plate;
      kit.lathe([.05,0,1.0],[.05,0,1.15],[[0,.09],[.5,.095],[1,.08]],mask,{seg:10,arc:[-Math.PI/2-.95,-Math.PI/2+.95]});
      kit.line([[.142,-.05,1.085],[.142,.05,1.085]],foundryVisor?'#ffc873':accent,.012,{halo:false});
    }
    kit.line([[.08,-.115,.99],[.1,-.105,1.1],[.07,-.05,1.19],[.04,0,1.22],[.07,.05,1.19],[.1,.105,1.1],[.08,.115,.99]],
      figureTint(hood[0],'#ffffff',.1),.012,{halo:false});
    if(heavy){
      for(const side of [-1,1]) kit.lathe([-.02,side*.13,1.2],[-.08,side*.27,1.36],[[0,.035],[.6,.022],[1,0]],['#ffe9b0','#d9ad5c','#94672c','#4f3314'],{seg:6});
      kit.line([[.1,0,1.29],[0,0,1.34],[-.12,0,1.27]],['#ffe9b0','#d9ad5c','#94672c','#4f3314'][1],.016,{halo:false});
    }
    if(light){
      const scarf=['#c2464f','#8c2f3a','#5e1d26','#320d13'];
      kit.lathe([.0,0,.96],[.0,0,1.03],[[0,.13],[1,.12]],scarf,{seg:12,ratio:1.1});
      const flutter=game.time*(4+8*pace);
      for(const tail of [-1,1]){
        const sway=Math.sin(flutter+tail)*.05+drift.side*.4;
        kit.shade([[-.1,tail*.04,1.0],[-.1,tail*.09,.98],[-.34-pace*.18,tail*.12+sway,.86+Math.sin(flutter*1.3+tail)*.04],
          [-.32-pace*.18,tail*.06+sway,.9]],scarf);
      }
    }
    if(medic){
      kit.line([[.08,-.12,.99],[.1,-.11,1.1],[.07,-.05,1.19],[.04,0,1.22],[.07,.05,1.19],[.1,.11,1.1],[.08,.12,.99]],'#f6f3ec',.016,{halo:false});
      if(facingViewer && !game.roll) glowSpots.push([point(0,.22,.82),'#ff3b3b',.11]);
    }
    if(hatId) drawHat(kit,hatId,{time:game.time,pace,front:drift.front,side:drift.side,seed:a.x+a.y,base:heavy?1.3:1.2});
    if(head==='reedhood') for(let i=0;i<5;i++) kit.line([[.06,(i-2)*.05,1.25-Math.abs(i-2)*.03],[.12,(i-2)*.06,1.16-Math.abs(i-2)*.04]],'#a49974',.008,{halo:false});
    function drawWeapon(id,weapon,side){
      const grade=weapon.grade??legacyWeaponGrades[id]??1;
      const finish=weapon.metal?[...weapon.metal,weapon.color]:legacyWeaponFinishes[grade-1];
      const [light,dark,edge,shine]=finish;
      const swinging=game.attack && combat.swingSide===side;
      if(weapon.block){
        const glowA=shine+(weapon.tier===2?'cc':'88');
        const raised=combat.guarding;
        const bash=swinging?Math.sin((1-game.attack/weapon.duration)*Math.PI):0;
        const ward=(v,h,depth=0)=>point((raised?.05:.37)+v,.29+depth+bash*.48-hit*.15,(raised?.99:.65)+h+bash*.12-buckled*.22);
        const rim=[[-.28,.3],[-.12,.36],[.12,.36],[.28,.3],[.25,-.12],[.12,-.3],[0,-.4],[-.12,-.3],[-.25,-.12]];
        for(let i=0;i<rim.length;i++){
          const [u,h]=rim[i],[v,k]=rim[(i+1)%rim.length];
          face([ward(u,h),ward(v,k),ward(v,k,.065),ward(u,h,.065)],light);
          face([ward(u,h,.065),ward(v,k,.065),ward(0,0,.12)],i%2?'#2a2833':'#1d1c24');
          face([ward(u,h,.065),ward(v,k,.065),ward(v*.86,k*.86,.08),ward(u*.86,h*.86,.08)],dark);
        }
        face([ward(-.015,.27,.125),ward(.015,.27,.125),ward(.015,-.3,.125),ward(-.015,-.3,.125)],glowA);
        face([ward(-.2,.08,.12),ward(.2,.08,.12),ward(.2,.05,.12),ward(-.2,.05,.12)],glowA);
        face([ward(-.06,.065,.13),ward(0,.14,.13),ward(.06,.065,.13),ward(0,-.01,.13)],shine);
        return;
      }
      const glaive=Boolean(weapon.strikes || weapon.technique==='Nebelsichel');
      const rapier=weapon.style==='rapier';
      const stabbing=rapier||weapon.model==='spear';
      let swing=swinging?side*((1-game.attack/weapon.duration)*3.2-1.1):cast?side*(-.73+cast.age*.46):side*(-.28);
      if(weapon.strikes && swinging){
        const sweep=clamp((.67-game.attack)/.27,0,1);
        const align=clamp((.4-game.attack)/.11,0,1);
        swing=side*(-1.43+2.86*sweep*sweep*(3-2*sweep))*(1-align);
      }
      if(stabbing && swinging) swing=side*(-.22)*(1-gleveThrust);
      const driving=swinging && weapon.technique==='Glockenbrecher'?clamp((game.attack-weapon.impact)/.3,0,1):0;
      const raising=charging?.side===side?Math.min(1,charging.age/.42):0;
      swing-=side*(raising*.92+driving*.73);
      if(swinging && attackPose) swing=side*(attackPose.angle-.28);
      if(weapon.ranged && swinging) swing=0;
      const [front,across,height]=gripFor(weapon,side);
      const grip=point(across,front,height);
      const angle=direction+swing+(game.roll?Math.sin(rollPhase*Math.PI)*side*.85:0);
      const alongX=Math.cos(angle),alongY=Math.sin(angle);
      const model=weapon.model??(id==='axe'?'axe':weapon.style==='maul'?'greatsword':
        id==='spear'||weapon.style==='pike'?'spear':
        glaive||weapon.style==='hook'?'scythe':'sword');
      const broad=weapon.model==='greatsword'||weapon.model==='scythe';
      const pitch=broad?.21+(swinging && attackPose?attackPose.load*.52-attackPose.drive*.24:0):weapon.ranged?0:weapon.model?.08:0;
      const grow=model==='greatsword'||model==='sword'||model==='axe'?1.28:1.15;
      const pos=(u,v,z=0)=>[grip[0]+(alongX*u-alongY*v)*grow,grip[1]+(alongY*u+alongX*v)*grow,grip[2]+z+u*pitch*grow];
      if(id==='ember'){
        const sections=swordBlade(weapon.length);
        for(let i=1;i<sections.length;i++){
          const [u0,w0,c0,z0]=sections[i-1],[u1,w1,c1,z1]=sections[i];
          const pulse=.027+Math.sin(game.time*6+i*.8)*.009;
          const edge0=w0+pulse,edge1=w1+pulse;
          face([pos(u0,c0-edge0,z0-.019),pos(u1,c1-edge1,z1-.019),
            pos(u1,c1+edge1,z1-.019),pos(u0,c0+edge0,z0-.019)],'#ff5a3a4d');
          const drift=Math.sin(game.time*4+i*2.7)*.095;
          bladeSparks.push({point:pos(u1-.07,c1+drift,z1+.095),seed:i});
        }
      }
      const {faces,cuttingEdge}=weaponGeometry(weapon,model,finish);
      for(const {points,color} of faces){
        if(!weapon.ranged || !swinging || color!=='#e4dbcb') face(points.map(point=>pos(...point)),color);
      }
      if(weapon.ranged && swinging)
        bladeLight.push({points:[pos(-.34,0,-.67),point(.10,.22-.22*(attackPose?.load??0),.88),pos(-.34,0,.67)],color:'#e4dbcb',size:.013,halo:false});
      if(auraStrength>0 && !weapon.ranged){
        const aura=weaponAura(grade,weapon.aura??shine,edge,cuttingEdge,pos,quietBladeAura?.matches?0:game.time,auraStrength,side);
        bladeLight.push(...aura.lines);
        bladeHighlights.push(aura.highlight);
      }
    }
    if(!use && !unarmed)
      drawWeapon(game.attack&&combat.swingSide===1?combat.swingWeapon:combat.workshop?.id??game.profile.weapon,mainWeapon,1);
    if(offWeapon)
      drawWeapon(game.attack&&combat.swingSide===-1?combat.swingWeapon:game.profile.offhand,offWeapon,-1);
    kit.worldPart(weaponFaces,bladeLight);
    kit.draw();
    const depth=sceneRenderer.reveal?.()??0;
    if(depth<.6){
      const ctx=sceneRenderer.ctx;
      const fade=1-depth/.6;
      ctx.save();
      ctx.globalCompositeOperation='lighter';
      for(const [spot,color,radius] of glowSpots){
        const [x,y]=sceneRenderer.project(...spot);
        const size=sceneRenderer.scale*radius*1.5*(1+.12*Math.sin(game.time*3.1+x*.01));
        const halo=ctx.createRadialGradient(x,y,0,x,y,size);
        halo.addColorStop(0,color+Math.round(210*fade).toString(16).padStart(2,'0'));
        halo.addColorStop(.3,color+Math.round(95*fade).toString(16).padStart(2,'0'));
        halo.addColorStop(1,color+'00');
        ctx.fillStyle=halo;
        ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
      }
      ctx.restore();
    }
    for(const spark of bladeSparks){
      sceneRenderer.glyph(...spark.point,spark.seed,'#ffb96cd9',Math.max(6,sceneRenderer.scale*.16));
    }
    if(combat.smokeTime>0 && !game.roll){
      this.drawCigarette(point(.035,.146,1.063),point(.035,.32,1.075),combat.smokeTime);
    } else if(use?.id==='heal' && !use.committed && !combat.smokeTime){
      const grip=point(.27*(1-.79*lift),.098+.18*lift,.59+.49*lift);
      this.drawCigarette(grip,point(.27*(1-.79*lift),.24+.18*lift,.59+.49*lift),0);
      if(use.elapsed>.34){
        const flame=point(.052,.37,1.10);
        const [fx,fy]=sceneRenderer.project(...flame);
        const flicker=Math.sin(game.time*65)*.34;
        sceneRenderer.polygon([[fx-2,fy+2],[fx-1,fy-2],[fx+flicker,fy-5],[fx+2,fy],[fx+1,fy+2]],'#ffad68');
        sceneRenderer.glyph(...point(.07,.41,1.15),1,'#ffd899',Math.max(6,sceneRenderer.scale*.19));
      }
    }
    return bladeHighlights;
  }

  drawCigarette(start,tip,smokeTime) {
    const {sceneRenderer,time}=this.game;
    const {ctx,scale}=sceneRenderer;
    const [x,y]=sceneRenderer.project(...tip);
    ctx.strokeStyle='#e3d3b9';
    ctx.lineWidth=Math.max(1,scale*.048);
    ctx.beginPath();
    ctx.moveTo(...sceneRenderer.project(...start));
    ctx.lineTo(x,y);
    ctx.stroke();
    if(!smokeTime) return;
    ctx.fillStyle='#ffae6f';
    ctx.beginPath();
    ctx.arc(x,y,Math.max(1.35,scale*.048),0,Math.PI*2);
    ctx.fill();
    const fade=Math.min(smokeTime*2,1);
    ctx.save();
    for(let i=0;i<4;i++){
      const rise=(time*1.35+i*.25)%1;
      const offset=Math.sin(rise*4+time*2)*scale*.09;
      ctx.globalAlpha=fade*(1-rise)*.53;
      ctx.fillStyle='#b8c2bf';
      ctx.beginPath();
      ctx.arc(x+offset,y-scale*rise*.6,Math.max(1,scale*(.038+rise*.075)),0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }

  golem(foe) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const small=foe.small;
    const scaleFactor=small?[.54,.48,.52][foe.variant]:1.21;
    const encounter=foe.bossId==='eye-keeper'?game.combat.eyeEncounter:null;
    const gaze=encounter?.tell;
    const aftershock=encounter?.sealBurst??encounter?.fissures.at(-1);
    const focus=gaze?clamp(gaze.age/gaze.charge,0,1):0;
    const recoil=aftershock?.age<.34?1-aftershock.age/.34:0;
    const brace=gaze?Math.sin(focus*Math.PI)*.17+focus*.13:.13*recoil+.095*Math.sin(recoil*Math.PI);
    const motion=figureMotion(foe,game.time);
    const facingAngle=figureTurn(motion,facing(foe,gaze?.target??game.player),small?12:7,Boolean(gaze||foe.windup>0||foe.impact>0));
    const c=Math.cos(facingAngle),s=Math.sin(facingAngle);
    const launchHeight=foe.hop>0?Math.sin(foe.hop/.48*Math.PI)*.82:0;
    const walking=figureBlend(motion,'walk',!gaze && foe.windup<=0 && foe.recovery<=0 && motion.speed>.25?1:0,6);
    const step=Math.sin(game.time*(small?17:10))*.105*walking;
    const squash=figureLocal(motion,facingAngle).squash*.09;
    const heave=Math.sin(game.time*1.7+foe.x*1.3)*.018*(1-walking);
    const charge=foe.windup>0?1-foe.windup/(foe.windupLength||1):0;
    const slam=foe.impact>0?foe.impact/.27:0;
    const pose=charge*(small?.18:.47)-(foe.stagger>0?.23:0);
    const rock=foe.flash?['#ded7be','#938277','#716365']:
      small?['#929a85','#66776a','#43534f']:foe.phaseThree?['#ad8675','#625056','#352e3d']:
      gaze?['#a28b83','#6e5960','#443b45']:
      foe.phaseTwo?(foe.bossId==='eye-keeper'?['#91817e','#635460','#423843']:['#ad8790','#7e4f62','#4c3445']):
      ['#9b9b99','#627179','#3d4a54'];
    const moss=['#c3d18e','#9aaa78','#668050','#435d3d'];
    const glow=foe.windup>0?'#fff2bf':small?'#1e3a3c':'#ffb266';
    const stone=[figureTint(rock[0],'#fff4dd',.2),...rock];
    const k=scaleFactor;
    const kit=figureKit(sceneRenderer,(f,side,h)=>{
      const sway=h>.45?heave*(h-.45):0;
      return [foe.x+(c*f-s*side*(1+squash*.6))*k,foe.y+(s*f+c*side*(1+squash*.6))*k,foe.elevation+launchHeight+(h*(1-squash)+sway)*k];
    },{flash:foe.flash?1:0,outline:'#0d1114'});
    const raider=foe.bossId==='ford-raider',keeper=foe.bossId==='eye-keeper',archive=foe.bossId==='archive-keeper';
    const lean=-charge*.16+slam*.2+brace*.2;
    const raise=small?charge*.5:charge*1.05;
    sceneRenderer.ring(foe,(small?.29:.48),'#090f1460');
    for(const side of [-1,1]){
      const foot=[side*step*.9,side*(.25+brace*.17),.11];
      kit.limb([foot[0],foot[1],.14],[lean*.3,side*.2,.42],.13,.15,stone,{seg:9});
      kit.blob(foot,.21,.16,.12,stone,{seg:10});
    }
    kit.blob([lean*.6,0,.62+pose*.1-brace*.28],.4,.47,.33,stone,{seg:14});
    if(!small) kit.blob([lean*.7-.05,0,.86-brace*.3],.3,.36,.18,stone,{seg:12});
    const head=[.1+lean+brace*.4,0,(small?.92:1.04)-brace*.55];
    kit.blob(head,small?.24:.25,small?.27:.26,small?.19:.17,stone,{seg:12});
    for(const eye of [-1,1]) kit.blob([head[0]+(small?.21:.22),eye*.105,head[2]+.025],.035,.05,.024,[glow,glow,glow,glow],{seg:7});
    kit.lathe([head[0],0,head[2]+.02],[head[0]+.02,0,head[2]+.09],[[0,small?.25:.26],[1,small?.24:.25]],
      [rock[1],rock[2],rock[2],rock[2]],{seg:12,ratio:small?1.1:1.04,arc:[-Math.PI/2-.85,-Math.PI/2+.85]});
    for(const side of [-1,1]){
      const shoulder=[lean*.6,side*(.47-brace*.25),.86+pose*.2-brace*.2];
      const fist=[.2-charge*.78+slam*.9+brace*.55,side*(.52-brace*.22+charge*.3),.38+raise*1.05-slam*.32+brace*.28];
      const elbow=[(shoulder[0]+fist[0])/2-.06,side*(.6-brace*.2),(shoulder[2]+fist[2])/2+.04];
      if(!small) kit.blob(shoulder,.24,.22,.2,raider?stone:stone,{seg:11});
      kit.limb(shoulder,elbow,small?.11:.15,small?.1:.13,stone,{seg:9});
      kit.limb(elbow,fist,small?.1:.13,small?.12:.16,stone,{seg:9});
      kit.blob(fist,small?.15:.22,small?.15:.21,small?.14:.2,stone,{seg:11});
      if(raider){
        kit.lathe([shoulder[0],shoulder[1],shoulder[2]+.12],[shoulder[0]-.05,shoulder[1]+side*.12,shoulder[2]+.42],[[0,.08],[.6,.045],[1,0]],
          ['#f3e3c4','#d8c09a','#a48a6c','#6d5946'],{seg:8});
        kit.lathe([fist[0],fist[1],fist[2]-.05],[fist[0],fist[1],fist[2]+.08],[[0,.215],[1,.215]],['#c79a76','#9b6a4f','#6e4637','#45302a'],{seg:12});
      }
    }
    if(raider){
      kit.lathe([lean*.6,0,.44],[lean*.6,0,.56],[[0,.43],[1,.44]],['#e08a6a','#b95a46','#843a33','#562528'],{seg:16,ratio:1.12});
      kit.shade([[lean*.6-.35,.1,.5],[lean*.6-.42,.22,.5],[lean*.6-.6,.26,.16],[lean*.6-.52,.1,.14]],['#e08a6a','#b95a46','#843a33','#562528']);
      for(const side of [-1,1]) kit.lathe([head[0],side*.15,head[2]+.08],[head[0]+.08,side*.3,head[2]+.33],[[0,.06],[.6,.035],[1,0]],
        ['#f3e3c4','#d8c09a','#a48a6c','#6d5946'],{seg:7});
    }
    if(keeper){
      const open=gaze?.4+focus*.6:.55;
      kit.blob([lean*.6+.36,0,.7],.06,.2,.17*open+.02,['#fff4ec','#f0dad4','#c9aaa6','#8f716f'],{seg:12});
      kit.blob([lean*.6+.4,0,.7],.03,.09,.09*open+.01,gaze?['#ffe9a8','#ffcf70','#e08844','#8f4b2a']:['#d98aa0','#a95a7a','#743c58','#46233a'],{seg:10});
    }
    if(archive){
      kit.blob([lean*.5-.18,-.22,1.02],.26,.22,.11,moss,{seg:10});
      kit.blob([lean*.5-.1,.3,.95],.2,.18,.1,moss,{seg:9});
      for(let i=0;i<5;i++) kit.line([[lean*.5-.3,(i-2)*.08,.9],[lean*.5-.42-(i%2)*.05,(i-2)*.12,1.45+(i%3)*.08]],i%2?'#d9cf8f':'#b4a865',.026);
      kit.shade([[.42+lean*.6,-.2,.42],[.44+lean*.6,.2,.42],[.47+lean*.6,.18,.78],[.45+lean*.6,-.18,.8]],['#e3dccb','#bdb39d','#8c8370','#5d5649'],{cull:true});
    }else if(small){
      kit.blob([head[0]-.05,0,head[2]+.13],.2,.22,.07,moss,{seg:10});
      kit.blob([-.05,.3,.62],.12,.1,.06,moss,{seg:8});
    }else if(!raider && !keeper){
      kit.blob([lean*.6-.2,-.3,.92],.15,.14,.07,['#c9a88a','#a88a70','#866452','#624d48'],{seg:9});
    }
    kit.draw();
    if(foe.phaseThree){
      const ctx=sceneRenderer.ctx,opacity=ctx.globalAlpha;
      const flicker=.65+.23*Math.sin(game.time*11+focus*3);
      for(let i=0;i<8;i++){
        const h=.24+i*.088;
        const side=Math.sin(i*1.82)*.17;
        const u=(.34+c*.01)*scaleFactor;
        ctx.globalAlpha=opacity*flicker*(.64+.35*Math.cos(i));
        sceneRenderer.glyph(foe.x+c*u-s*side,foe.y+s*u+c*side,
          foe.elevation+launchHeight+(h-brace*.33)*scaleFactor,i,'#f8af7c',Math.max(7,sceneRenderer.scale*.16));
      }
      ctx.globalAlpha=opacity;
    }
  }

  drawFoeTell(foe) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    if(foe.kind){
      if(foe.windup<=0) return;
      const move=enemyMoves[foe.kind];
      if(move.arc){
        const z=foe.elevation+.034;
        const points=[sceneRenderer.project(foe.x,foe.y,z)];
        for(let i=0;i<=10;i++){
          const a=foe.attackDirection+move.arc*(i/5-1);
          points.push(sceneRenderer.project(foe.x+Math.cos(a)*move.reach,foe.y+Math.sin(a)*move.reach,z));
        }
        sceneRenderer.polygon(points,'#f195644f');
        sceneRenderer.threatStroke('#ffd6aa',Math.max(1,sceneRenderer.scale*.027));
        return;
      }
      const reach=move.lunge?move.lunge*move.speed+.28:move.range+1;
      const charge=1-foe.windup/foe.windupLength;
      const color=foe.kind==='spider'?'#adc991':foe.kind==='wisp'?'#d87bba':'#e49c5e';
      const ctx=sceneRenderer.ctx;
      for(const offset of move.spread||[0]){
        const direction=foe.attackDirection+offset;
        const c=Math.cos(direction),s=Math.sin(direction);
        const at=(u,v)=>sceneRenderer.project(foe.x+c*u-s*v,foe.y+s*u+c*v,foe.elevation+.035);
        const width=move.hit?move.hit*.65:.12;
        sceneRenderer.polygon([at(0,-width),at(reach,-width),at(reach,width),at(0,width)],color+'32');
        sceneRenderer.threatStroke('#f6c99c',Math.max(1,sceneRenderer.scale*.025));
        ctx.strokeStyle=color+(charge>.7?'cb':'69');
        ctx.lineWidth=Math.max(1,sceneRenderer.scale*.018);
        ctx.beginPath();
        ctx.moveTo(...at(reach*charge,-width));
        ctx.lineTo(...at(reach*charge,width));
        ctx.stroke();
      }
    } else if(foe.windup>0 || foe.impact>0){
      if(foe.pattern==='wave' && foe.bossId==='archive-keeper' && foe.windup>0){
        const points=[sceneRenderer.project(foe.x,foe.y,foe.elevation+.034)];
        for(let i=0;i<9;i++){
          const angle=foe.attackDirection-.52+i*.13;
          points.push(sceneRenderer.project(foe.x+Math.cos(angle)*5.5,
            foe.y+Math.sin(angle)*5.5,foe.elevation+.034));
        }
        sceneRenderer.polygon(points,'#86d2b24c');
        sceneRenderer.threatStroke('#e0ffc3',Math.max(1,sceneRenderer.scale*.027));
      }
      const reach=foe.pattern==='wave'?1.65:foe.small?1.05:foe.phaseTwo?2.75:2.28;
      const echo=foe.impact>0;
      sceneRenderer.ring(foe,echo?reach*(1-foe.impact*.95):reach,
        foe.pattern==='wave'?(foe.bossId==='archive-keeper'?'#7fcaa879':'#ca7ee655'):echo?'#ffa37569':'#e15e373f',!echo);
      for(let i=0;i<16;i++){
        const a=i/16*Math.PI*2+game.time*.4;
        sceneRenderer.glyph(foe.x+reach*Math.cos(a),foe.y+reach*Math.sin(a),foe.elevation+.04,i,'#ff9b72',Math.max(8,sceneRenderer.scale*.22));
      }
    }
  }

  drawCrawler(foe) {
    const {game}=this;
    const r=game.sceneRenderer;
    const move=enemyMoves[foe.kind];
    const grasshopper=foe.kind==='stalker';
    const spider=foe.kind==='spider';
    const attacking=foe.windup>0 || foe.lunge>0;
    const charge=foe.windup>0?1-foe.windup/foe.windupLength:0;
    const flight=foe.lunge>0?1-foe.lunge/move.lunge:0;
    const lift=this.foeLift(foe);
    const landing=foe.impact>0?Math.sin(foe.impact*Math.PI/.26)*.12:0;
    const motion=figureMotion(foe,game.time);
    const angle=figureTurn(motion,attacking?foe.attackDirection:facing(foe,game.player),11,attacking);
    const c=Math.cos(angle),s=Math.sin(angle);
    const squash=figureLocal(motion,angle).squash*.1;
    const breath=Math.sin(game.time*2.6+foe.x*2)*.012;
    const gait=(foe.gait||0)*2;
    const tuck=charge*charge*.22+landing;
    const body=grasshopper?.55-tuck:spider?.44-tuck*.35:.65-tuck*.29;
    const flash=foe.flash>0;
    const dark=flash?'#a38a68':grasshopper?'#343e24':spider?'#242c37':'#33271f';
    const mid=flash?'#dbc9ad':grasshopper?'#70804a':spider?'#4d6671':'#76563f';
    const top=flash?'#fff3cf':grasshopper?'#a6ab67':spider?'#85948e':'#b98d5e';
    const eye=charge>.4?'#fff0b5':grasshopper?'#e7ab5e':spider?'#d4e5ac':'#f3885c';
    const ramp=[figureTint(top,'#fff6e0',.18),top,mid,dark];
    const kit=figureKit(r,(u,v,z)=>{
      const swell=z>.2?breath*(z-.2)*2:0;
      return [foe.x+c*u-s*v*(1+squash*.5),foe.y+s*u+c*v*(1+squash*.5),foe.elevation+lift+z*(1-squash)+swell];
    },{flash:flash?1:0,outline:'#090c0f'});
    const legLine=(points,size,color=dark)=>kit.line(points,color,size);
    r.ring(foe,grasshopper?.43:.5,'#080e135d');
    const beetle=!spider && !grasshopper;
    const legs=spider?4:3;
    for(const side of [-1,1]){
      for(let i=0;i<legs;i++){
        const rear=grasshopper&&i===0;
        const lead=i===legs-1;
        const u=(i-(spider?1.5:1))*(spider?.17:.22);
        const sway=Math.sin(gait+i*1.6+side*2)*(foe.step||0)*.13;
        const spread=spider?.58:rear?.42:.34;
        const raise=spider&&lead?charge*.45:0;
        const start=[u*.6,side*.1,body+.02];
        if(rear){
          const fold=charge*.12-flight*.18;
          const knee=[u-.32+fold,side*.3,body+.36-charge*.1+flight*.1];
          const foot=[u+.02+flight*-.3,side*.36,.035];
          kit.limb(start,knee,.07,.05,ramp,{seg:7});
          legLine([knee,foot],.034);
          legLine([foot,[foot[0]+.1,foot[1]+side*.03,.025]],.02);
          continue;
        }
        const knee=[u-.04+sway*.35+raise*.25,side*spread*.74,body+.22+charge*.05+raise*.55];
        const foot=[u+(i-1)*.13+sway+flight*.15+raise*.45,side*spread,.035+(attacking?.045:Math.max(0,sway*.38))+raise*(body+.25)];
        legLine([start,knee],spider?.045:.04);
        legLine([knee,foot],spider?.03:.028);
      }
    }
    if(spider){
      const rearLift=charge*.1;
      kit.blob([-.27,0,body+.1+rearLift],.27,.25,.2,ramp,{seg:13});
      for(let i=0;i<3;i++) kit.line([[-.4+i*.1,-.08,body+.29+rearLift-Math.abs(i-1)*.02],[-.4+i*.1,.08,body+.29+rearLift-Math.abs(i-1)*.02]],
        flash?'#fff7dc':'#d7e6b4',.016,{halo:false});
      kit.blob([.13,0,body+.04],.17,.15,.11,ramp,{seg:11});
      for(const side of [-1,1]){
        kit.lathe([.26,side*.05,body+.0],[.31,side*.04,body-.13+charge*.06],[[0,.03],[1,0]],[top,mid,dark,dark],{seg:6});
        kit.blob([.27,side*.045,body+.09],.022,.024,.022,[eye,eye,eye,dark],{seg:6});
        kit.blob([.25,side*.095,body+.08],.016,.018,.016,[eye,eye,eye,dark],{seg:5});
      }
    }else if(grasshopper){
      kit.limb([-.66,0,body-.02],[.3,0,body+.07],.1,.13,ramp,{seg:11});
      kit.shade([[-.05,-.07,body+.18],[-.05,.07,body+.18],[-.7,.09,body+.09],[-.72,-.08,body+.08]],
        [figureTint(top,'#f6ffdf',.3),top,mid,dark]);
      kit.blob([.42,0,body+.12],.14,.12,.14,ramp,{seg:11});
      for(const side of [-1,1]){
        kit.blob([.47,side*.095,body+.17],.045,.035,.05,[eye,eye,eye,dark],{seg:7});
        const twitch=Math.sin(game.time*4.2+side+foe.x)*.052;
        kit.line([[.5,side*.05,body+.24],[.72,side*(.16+twitch),body+.52+charge*.08],[.95,side*(.24+twitch),body+.58]],top,.012,{halo:false});
      }
    }else{
      const pitch=charge*.12;
      kit.blob([-.06,0,body-.02+pitch],.42,.34,.27,ramp,{seg:14,shape:[[0,.82],[.22,1],[.5,.95],[.8,.62],[1,0]]});
      kit.line([[.3,0,body+.18+pitch*.4],[-.05,0,body+.27+pitch],[-.44,0,body+.12+pitch*1.6]],dark,.016,{halo:false});
      kit.line([[.12,-.18,body+.22+pitch],[-.2,-.22,body+.21+pitch*1.2]],flash?'#fff7dc':'#e2ddd2',.012,{halo:false});
      const dip=charge*.14;
      kit.blob([.38,0,body-.02-dip],.15,.15,.11,ramp,{seg:11});
      kit.lathe([.46,0,body+.02-dip],[.68+charge*.05,0,body+.2-dip*1.8],[[0,.06],[.6,.035],[1,0]],
        [figureTint(top,'#fff6e0',.35),top,mid,dark],{seg:8});
      for(const side of [-1,1]) kit.blob([.47,side*.09,body+.03-dip],.025,.025,.025,[eye,eye,eye,dark],{seg:6});
    }
    kit.draw();
    if(charge>.35) r.glyph(foe.x,foe.y,foe.elevation+lift+body+.55,4,eye,Math.max(8,r.scale*.23));
  }

  foeLift(foe){
    return foe.kind==='stalker'&&foe.lunge>0?
      Math.sin(foe.lunge/enemyMoves.stalker.lunge*Math.PI)*.68:0;
  }

  drawWisp(foe) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const {ctx}=sceneRenderer;
    const charge=foe.windup>0?1-foe.windup/foe.windupLength:0;
    const z=foe.elevation+.8+Math.sin(game.time*3+foe.x)*.13;
    const [x,y]=sceneRenderer.project(foe.x,foe.y,z);
    const r=sceneRenderer.scale*(.24+charge*.1);
    const edge=clamp(sceneRenderer.scale*.024,1,4);
    sceneRenderer.ring(foe,.3,'#21142669');
    ctx.save();
    ctx.lineCap='round';
    ctx.lineJoin='round';
    for(let i=0;i<3;i++){
      const sway=Math.sin(game.time*4+i*2.1+foe.x)*r*.4;
      ctx.beginPath();
      ctx.moveTo(x+(i-1)*r*.3,y+r*.25);
      ctx.quadraticCurveTo(x+sway,y+r*1.1,x+sway*1.5+(i-1)*r*.3,y+r*(1.55+i*.18));
      ctx.strokeStyle='#b46aa64d';
      ctx.lineWidth=r*(.34-i*.07);
      ctx.stroke();
    }
    const spin=game.time*(1.9+charge*3.4);
    const reach=r*(1.8-charge*.6);
    for(let i=0;i<3;i++){
      const angle=spin+i*Math.PI*2/3;
      const point=(a,k)=>[x+Math.cos(a)*reach*k,y+Math.sin(a)*reach*k*.82];
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(...point(angle-.8,.95),...point(angle,1));
      ctx.quadraticCurveTo(...point(angle+.8,.95),x,y);
      ctx.fillStyle=foe.flash?'#fff1e4':i%2?'#bf74adbf':'#e29bd2cc';
      ctx.strokeStyle='#2b122a';
      ctx.lineWidth=edge;
      ctx.stroke();
      ctx.fill();
    }
    const core=Math.max(1.5,r*(.5+charge*.28));
    const light=ctx.createRadialGradient(x-core*.3,y-core*.3,core*.1,x,y,core);
    light.addColorStop(0,'#fffaf3');
    light.addColorStop(.55,foe.flash?'#fff5db':'#f7b6dc');
    light.addColorStop(1,foe.flash?'#f2d3b4':'#c26aa6');
    ctx.beginPath();
    ctx.arc(x,y,core,0,Math.PI*2);
    ctx.strokeStyle='#2b122a';
    ctx.lineWidth=edge;
    ctx.stroke();
    ctx.fillStyle=light;
    ctx.fill();
    if(sceneRenderer.captureSurface){
      const span=core*1.35;
      game.typography.stampInk([[x-span*.45,y-span],[x+span*.45,y-span],[x+span,y-span*.4],[x+span,y+span*.4],
        [x+span*.45,y+span],[x-span*.45,y+span],[x-span,y+span*.4],[x-span,y-span*.4]],foe.x*7,'gear');
    }
    if(charge>0){
      ctx.beginPath();
      ctx.ellipse(x,y,r*(2.1-charge*1.2),r*(2.1-charge*1.2)*.82,0,0,Math.PI*2);
      ctx.strokeStyle='rgba(255,226,230,'+(.25+charge*.65).toFixed(2)+')';
      ctx.lineWidth=Math.max(1,edge*.9);
      ctx.stroke();
    }
    ctx.restore();
    const ang=foe.attackDirection||0;
    if(foe.windup>0) sceneRenderer.glyph(foe.x+Math.cos(ang)*.5,foe.y+Math.sin(ang)*.5,z,8,'#ffddde',Math.max(9,r*.83));
  }
}
