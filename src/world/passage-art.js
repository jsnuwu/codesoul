import { mistBridge } from "../config/data.js";
import { clamp } from "../core/math.js";
import { scenicHash } from "./surface.js";

const passageGlyphs='01[]<>+=';
const gentlePassageMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const wetWood=['#777068','#69645b','#827668','#595951','#71695c'];

function passageStroke(ctx,points,color,width,alpha){
  ctx.beginPath();
  points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.globalAlpha=alpha;
  ctx.stroke();
}

export function drawMistBridge(game){
  if(game.area().id!=='gorge') return;
  const {world,sceneRenderer:r,terrain,time}=game;
  const {ctx,scale}=r;
  const {start,end,y,halfWidth,island,duration}=mistBridge;
  const seen=r.worldReveal.visibility(island.x,island.y);
  const shore=r.worldReveal.visibility(start,y);
  const discovered=game.profile.discoveries.includes(mistBridge.discovery);
  const lantern=Math.max(seen,shore*.58);
  const age=world.bridgeAge;
  const still=gentlePassageMotion?.matches;
  if(seen<.015 && shore<.015 && age===null) return;
  const at=(x,side,z=0)=>r.project(x,y+side,z);
  ctx.save();
  if(seen>.015){
    const edge=(angle,scale)=>r.project(island.x+Math.cos(angle)*island.rx*scale,
      island.y+Math.sin(angle)*island.ry*scale,.024);
    ctx.globalAlpha=seen*.56;
    for(let i=0;i<20;i++){
      const a=i/20*Math.PI*2,b=(i+1)/20*Math.PI*2;
      r.polygon([edge(a,1),edge(b,1),edge(b,1.10),edge(a,1.10)],i%3?'#293d43':'#42515a');
    }
    ctx.globalAlpha=seen*.86;
    for(const side of [-1,1]){
      r.lighting.contact(end+.03,y+side*.65,.023,.20,1.08);
      terrain.outcrop(end+.03,y+side*.65,.016,.23,.19,.43,side+9);
    }
  }
  ctx.globalAlpha=shore;
  for(const side of [-1,1]){
    r.lighting.contact(start-.03,y+side*.68,.028,.25,1.12);
    terrain.outcrop(start-.03,y+side*.68,.03,.24,.21,.63,side+7);
    r.glyph(start-.03,y+side*.68,.69,side+2,'#9bafaa',Math.max(7,scale*.18));
  }
  if(lantern>.025){
    const lx=end+.21,ly=y-.57,lz=.83;
    const [px,py]=r.project(lx,ly,lz);
    const size=Math.max(9,scale*1.04);
    const light=ctx.createRadialGradient(px,py,0,px,py,size);
    light.addColorStop(0,'#ffdea6b5');
    light.addColorStop(.24,'#efb66c73');
    light.addColorStop(1,'#efb66c00');
    ctx.globalAlpha=lantern*(still?.88:.85+Math.sin(time*2.7)*.09);
    ctx.fillStyle=light;
    ctx.fillRect(px-size,py-size,size*2,size*2);
    passageStroke(ctx,[r.project(lx,ly,.13),r.project(lx,ly,1.04)],'#41392f',Math.max(1.5,scale*.055),lantern);
    ctx.globalAlpha=lantern;
    r.polygon([[px-3,py-4],[px+3,py-4],[px+4,py+4],[px-4,py+4]],'#ffe0a2');
  }
  if(!discovered && shore>.06){
    const drift=still?.3:(time*.32)%1;
    for(const side of [-1,1]){
      const x=start+.12+drift*.64;
      passageStroke(ctx,[at(start-.09,side*.67,.51),at(x,side*.55,.36),at(x+.30,side*.53,.29)],
        '#c1cbbd',Math.max(.7,scale*.025),shore*(1-drift)*.78);
    }
  }
  if(!discovered && (age===null || age<0)){
    ctx.restore();
    return;
  }

  const count=10;
  const width=(end-start)/count;
  const boards=Array.from({length:count},(_,i)=>{
    const order=world.bridgeFromEast?count-1-i:i;
    const x=start+i*width;
    const reveal=age===null?1:clamp((age-order*.046)/.34,0,1);
    const settling=age===null?1:clamp((age-duration+.67)/.67,0,1);
    const visibility=r.worldReveal.visibility(x+width*.5,y);
    const cover=1-settling*.37;
    const opacity=(reveal*reveal*(3-2*reveal)*cover)*Math.max(visibility,age===null?0:Math.min(.7,shore));
    const load=still?0:Math.max(0,1-Math.hypot(game.player.x-x-width*.5,game.player.y-y)*2);
    const z=.082-.034*load-(still?0:(1-reveal)**2*.14);
    return {i,x,z,opacity,reveal,cover,half:halfWidth+(scenicHash(i,9)-.5)*.11};
  }).filter(board=>board.opacity>.015);

  for(const {x,opacity,i} of boards){
    if(x<-2.9) continue;
    for(let stripe=0;stripe<4;stripe++){
      const shift=still?0:Math.sin(time*3.1+i*.7+stripe)*.058;
      const side=-.45+stripe*.31;
      passageStroke(ctx,[at(x+shift,side,-.06),at(x+width*.46+shift,side+.13,-.08)],
        stripe%2?'#689999':'#b9bd9d',Math.max(.7,scale*.023),opacity*(.20-stripe*.032));
    }
  }
  const ropeHeight=x=>{
    const span=clamp((x-start)/(end-start),0,1);
    return .57-.19*span-.31*Math.sin(span*Math.PI);
  };
  const drawRope=side=>{
    for(const {i,x,z,opacity,half} of boards){
      const lateral=side*.65;
      const cord=[at(x,lateral,ropeHeight(x)),at(x+width*.52,lateral,ropeHeight(x+width*.52)),
        at(x+width,lateral,ropeHeight(x+width))];
      passageStroke(ctx,cord,'#332e29',Math.max(1.6,scale*.046),opacity*.89);
      passageStroke(ctx,cord,'#9b896d',Math.max(.7,scale*.018),opacity*.79);
      if(i%2===0){
        passageStroke(ctx,[cord[1],at(x+width*.52,side*(half-.04),z+.025)],
          '#a19175',Math.max(.6,scale*.018),opacity*.85);
      }
    }
  };
  drawRope(-1);
  for(const {i,x,z,opacity,reveal,cover,half} of boards){
    const skew=(scenicHash(i,16)-.5)*.065;
    const inset=.015+scenicHash(12,i)*.035;
    const atBoard=(u,v,h=0)=>at(x+u+skew*v,v,z+h);
    const deck=[atBoard(inset,-half),atBoard(width-.024,-half,.008),
      atBoard(width-.017,half,-.003),atBoard(inset*.60,half)];
    ctx.globalAlpha=opacity;
    r.polygon([deck[2],deck[3],atBoard(inset*.60,half,-.11),atBoard(width-.017,half,-.11)],'#393831');
    r.polygon([deck[1],deck[2],atBoard(width-.017,half,-.11),atBoard(width-.024,-half,-.11)],'#4b483d');
    r.polygon(deck,wetWood[i%wetWood.length]);
    for(let g=0;g<4;g++){
      const u=.047+g*.050+(scenicHash(i,g*5)-.5)*.029;
      const from=-half+scenicHash(g+4,i)*.24;
      const to=half-scenicHash(g,i+17)*.23;
      passageStroke(ctx,[atBoard(u,from,.009),atBoard(u+skew*.25,from+(to-from)*.55,.012),atBoard(u-.01,to,.01)],
        g%3===0?'#c3b39b':'#34392e',Math.max(.55,scale*.011),opacity*(g%3===0?.34:.53));
    }
    passageStroke(ctx,[deck[0],deck[3],deck[2]],'#b2a488',Math.max(.65,scale*.016),opacity*.55);
    ctx.globalAlpha=opacity*.76;
    ctx.fillStyle='#252a29';
    for(const side of [-1,1]){
      const [px,py]=atBoard(width*.55,side*(half-.075),.012);
      const nail=Math.max(1,scale*.027);
      ctx.fillRect(px,py,nail,nail);
    }
    if(i%2===0){
      ctx.globalAlpha=opacity*(.24+(1-reveal)*.5);
      r.glyph(x+width*.50,y+.02,z+.035,i,'#b9ead6',Math.max(7,scale*.19));
    }
    if(age!==null && !still && (reveal<.98 || cover<.98)){
      const [px,py]=at(x+width*.47,.39,.19+(1-cover)*.28);
      const size=Math.max(4,scale*.65);
      const fog=ctx.createRadialGradient(px,py,0,px,py,size);
      fog.addColorStop(0,'#a4bfbe8c');
      fog.addColorStop(1,'#a4bfbe00');
      ctx.globalAlpha=Math.max(Math.sin(reveal*Math.PI),(1-cover)*cover)*.63;
      ctx.fillStyle=fog;
      ctx.fillRect(px-size,py-size,size*2,size*2);
    }
  }
  drawRope(1);
  ctx.restore();
}

export function drawEyeGate(game,exit){
  const {sceneRenderer:r,world,profile,time}=game;
  const {ctx,scale}=r;
  const opacity=ctx.globalAlpha;
  const at=(u,z,depth=0)=>r.project(exit.x-exit.dy*u+exit.dx*depth,exit.y+exit.dx*u+exit.dy*depth,z);
  const locked=world.isShortcutLocked(exit);
  const released=profile.defeatedBosses.includes(exit.boss);
  const progress=locked?0:world.gateOpening!==null?clamp(world.gateOpening/1.15,0,1):1;
  const lift=clamp((progress-.10)/.78,0,1);
  const raised=lift*lift*(3-2*lift);
  const opening=progress>0 && progress<1;
  const still=gentlePassageMotion?.matches;
  const crown=(angle,radius,depth)=>at(Math.cos(angle)*radius,1.44+Math.sin(angle)*radius*.76,depth);
  const archTop=u=>1.44+.76*Math.sqrt(Math.max(0,1.03**2-u**2));
  ctx.save();
  ctx.lineJoin='round';

  for(let i=0;i<3;i++){
    const y=.035+i*.042;
    const d=.70-i*.22;
    const edge=[at(-1.25,y,d),at(1.25,y,d)];
    r.polygon([at(-1.25,y-.038,d),at(1.25,y-.038,d),edge[1],edge[0]],'#332e2d');
    r.polygon([...edge,at(1.25,y,d-.23),at(-1.25,y,d-.23)],i%2?'#5c5653':'#6b615b');
    passageStroke(ctx,edge,'#8e7d70',.95,opacity*.62);
  }

  const entrance=[at(-1.02,.12,-.29),at(-1.02,1.44,-.29),
    ...Array.from({length:11},(_,i)=>crown(Math.PI-i*Math.PI/10,1.03,-.29)),at(1.02,.12,-.29)];
  const [kx,ky]=at(0,.15,-.29);
  const [lx,ly]=at(0,1.96,-.29);
  const tunnel=ctx.createLinearGradient(kx,ky,lx,ly);
  tunnel.addColorStop(0,raised>.65?'#4c3a36':'#29222a');
  tunnel.addColorStop(.58,'#24212a');
  tunnel.addColorStop(1,'#15141c');
  r.polygon(entrance,tunnel);

  if(raised<1){
    const base=2.24*raised;
    const ironDepth=.025;
    for(let i=-4;i<=4;i++){
      const side=i*.207;
      const bottom=base+.05*(i%2?1:0);
      const top=archTop(side)-.035;
      if(bottom>=top) continue;
      const shaft=Math.min(bottom+.14,top);
      const left=at(side-.043,shaft,ironDepth),right=at(side+.046,shaft,ironDepth);
      const point=at(side,bottom,ironDepth+.04);
      r.polygon([point,left,at(side-.043,top,ironDepth),at(side+.046,top,ironDepth),right],'#494347');
      r.polygon([right,at(side+.077,shaft,ironDepth+.06),at(side+.077,top,ironDepth+.06),
        at(side+.046,top,ironDepth),point],'#29262c');
      passageStroke(ctx,[left,at(side-.042,top,ironDepth)],released?'#ba947a':'#81767a',.95,opacity*.85);
    }
    for(const z of [.43,.91,1.41,1.96]){
      const height=z+base;
      if(height>=archTop(0)-.02) continue;
      const span=Math.min(.91,Math.sqrt(Math.max(.02,1.03**2-((Math.max(height,1.44)-1.44)/.76)**2))-.03);
      const face=[at(-span,height,ironDepth+.07),at(span,height,ironDepth+.07),
        at(span,height+.067,ironDepth+.07),at(-span,height+.067,ironDepth+.07)];
      r.polygon(face,'#545056');
      passageStroke(ctx,[face[3],face[2]],'#a09287',.9,opacity*.70);
      ctx.fillStyle=released?'#b8a186':'#80747a';
      for(let j=-4;j<=4;j++){
        if(Math.abs(j*.207)>span-.03) continue;
        const [px,py]=at(j*.207,height+.033,ironDepth+.085);
        const size=Math.max(1,scale*.034);
        ctx.fillRect(px-size*.5,py-size*.5,size,size);
      }
    }
  }

  const stone=['#78716c','#827971','#675f5d','#908479','#6f6866'];
  const masonry=(corners,seed)=>{
    ctx.globalAlpha=opacity;
    r.polygon(corners,stone[seed%stone.length]);
    passageStroke(ctx,[corners[3],corners[2]],'#b2a292',Math.max(.7,scale*.015),opacity*.58);
    passageStroke(ctx,[corners[0],corners[1]],'#2f2c30',Math.max(.7,scale*.019),opacity*.78);
    const [a,b,c,d]=corners;
    for(let i=0;i<3;i++){
      const u=.13+scenicHash(seed,i+12)*.64;
      const v=.23+i*.18;
      const px=(a[0]*(1-u)+b[0]*u)*(1-v)+(d[0]*(1-u)+c[0]*u)*v;
      const py=(a[1]*(1-u)+b[1]*u)*(1-v)+(d[1]*(1-u)+c[1]*u)*v;
      const len=Math.max(1,scale*(.019+i*.019));
      ctx.globalAlpha=opacity*.48;
      ctx.fillStyle=i%2?'#393634':'#aea28d';
      r.polygon([[px-len,py],[px,py-len*.38],[px+len,py],[px+.34*len,py+len*.34]],ctx.fillStyle);
    }
    ctx.globalAlpha=opacity;
  };
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const height=.10+i*.271;
      const width=i===0?.37:i===4?.31:.28;
      const u=side*1.14+(scenicHash(i,side+20)-.5)*.045;
      const front=.32+scenicHash(i,side+18)*.07;
      const edge=side<0?u+width*.5:u-width*.5;
      r.polygon([at(edge,height,-.29),at(edge,height,front),at(edge,height+.264,front),at(edge,height+.264,-.29)],
        side<0?'#423d3d':'#56504d');
      masonry([at(u-width*.5,height,front),at(u+width*.5,height,front),
        at(u+width*.5,height+.264,front),at(u-width*.5,height+.264,front)],i+(side+1)*3);
    }
  }

  for(let i=0;i<11;i++){
    const a=i*Math.PI/11+.012,b=(i+1)*Math.PI/11-.012;
    const front=.33+scenicHash(i,4)*.06;
    const outer=i===5?1.39:1.32;
    const rim=[crown(a,1.03,front),crown(b,1.03,front),crown(b,outer,front),crown(a,outer,front)];
    ctx.globalAlpha=opacity;
    r.polygon([crown(a,1.03,-.30),crown(b,1.03,-.30),rim[1],rim[0]],i%2?'#4e4948':'#56504e');
    r.polygon([rim[3],rim[2],crown(b,outer,-.27),crown(a,outer,-.27)],i%2?'#988b7e':'#8c817b');
    masonry(rim,i+14);
  }

  const emblem=[at(-.205,2.25,.42),at(0,2.37,.43),at(.205,2.25,.42),at(0,2.15,.42)];
  ctx.globalAlpha=opacity;
  r.polygon(emblem,'#493935');
  passageStroke(ctx,[...emblem,emblem[0]],released?'#caa682':'#8b7776',1,opacity*.88);
  passageStroke(ctx,[at(0,2.20,.44),at(0,2.29,.44)],released?'#f1bd86':'#b7927f',1.25,opacity*.94);

  if(opening && !still){
    for(let i=0;i<8;i++){
      const t=clamp((progress-.26-i*.047)*2.1,0,1);
      const u=(scenicHash(i,8)-.5)*(1.55+t*.47);
      const [x,y]=at(u,2.06-t*t*1.61,.14+t*.22);
      const size=Math.max(2,scale*(.043+t*.18));
      const dust=ctx.createRadialGradient(x,y,0,x,y,size);
      dust.addColorStop(0,'#c7ab8e9a');
      dust.addColorStop(1,'#9b816700');
      ctx.globalAlpha=opacity*Math.sin(t*Math.PI)*.67;
      ctx.fillStyle=dust;
      ctx.fillRect(x-size,y-size,size*2,size*2);
    }
  }
  if(raised>.66){
    ctx.globalAlpha=opacity;
    r.lighting.groundGlow(exit.x+exit.dx*.28,exit.y+exit.dy*.28,.14,1.16,'#e1aa72',raised*.29,0,.54);
    for(let i=0;i<5;i++){
      ctx.globalAlpha=opacity*raised*(.42+.11*Math.cos(time*1.25+i));
      r.glyph(exit.x-exit.dy*(i-2)*.21+exit.dx*.45,exit.y+exit.dx*(i-2)*.21+exit.dy*.45,
        .12,i+6,'#c9a989',Math.max(7,scale*.19));
    }
  }
  ctx.restore();
}

export function drawPassageVeil(game){
  const passage=game.world.passage;
  if(!passage) return;
  const renderer=game.sceneRenderer;
  const {display:ctx,width,height,scale}=renderer;
  const darkness=clamp(Math.min(passage.age/.23,(.56-passage.age)/.28),0,1);
  ctx.save();
  if(passage.origin.shaft || passage.origin.finalGate || gentlePassageMotion?.matches){
    ctx.globalAlpha=darkness;
    ctx.fillStyle='#100c19';
    ctx.fillRect(0,0,width,height);
  }else{
    const gate=passage.age>=.25?passage.destination:passage.origin;
    const [x,y]=renderer.project(gate.x,gate.y,.93);
    const size=Math.max(14,scale*(.44+(1-darkness)*3.2));
    const veil=ctx.createRadialGradient(x,y,0,x,y,size*2.2);
    veil.addColorStop(0,darkness>.93?'#170f19':'#30232587');
    veil.addColorStop(.51,'#1d1725');
    veil.addColorStop(1,'#100c19');
    ctx.globalAlpha=darkness;
    ctx.fillStyle=veil;
    ctx.fillRect(0,0,width,height);
    ctx.globalAlpha=Math.sin(darkness*Math.PI)*.63;
    ctx.fillStyle='#d5b08c';
    ctx.font=Math.max(8,scale*.21)+'px monospace';
    ctx.textAlign='center';
    for(let i=-6;i<=6;i++){
      const side=i*(scale*.24+(1-darkness)*scale*.13);
      ctx.fillText(passageGlyphs[(i+9+Math.floor(passage.age*24))%passageGlyphs.length],
        x+side,y+Math.cos(i*.47)*scale*.21);
    }
  }
  ctx.restore();
}
