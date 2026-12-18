import { drawShopIcon, shopIconIds } from "./shop-art.js";
import { armorItems, keepsakes, talents, weapons } from "../config/data.js";
import { weaponGeometry } from '../weapons/weapon-models.js';

const itemImages=new Map();

export function paintItemImage(image,id) {
  image.hidden=!id;
  if(!id||image.dataset.item===id) return;
  if(!itemImages.has(id)) itemImages.set(id,drawItemImage(id));
  image.dataset.item=id;
  image.src=itemImages.get(id);
}

function drawItemImage(id){
  if(shopIconIds.includes(id)){
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    drawShopIcon(canvas.getContext('2d'),48,48,92,id);
    return canvas.toDataURL();
  }
  if(id==='foundryprint') return drawFoundryPrint();
  if(id==='namesprint' || id==='valveprint') return drawDiscoveryPrint(id);
  if(keepsakes[id]) return drawRootPrint();
  if(id.startsWith('talent:') || ['coins','sigil','echo','forgecore','shipment','fogknot','emberband','shards','emberstone','starsteel','coreShard','rune','arrows'].includes(id)) return drawTokenImage(id);
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.scale(1.5,1.5);
  const shape=(path,fill)=>{
    ctx.beginPath();
    ctx.moveTo(...path[0]);
    for(const point of path.slice(1)) ctx.lineTo(...point);
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
  };
  const rect=(x,y,w,h,fill)=>{
    ctx.fillStyle=fill;
    ctx.fillRect(x,y,w,h);
  };
  const metal=(light,dark)=>{
    const gradient=ctx.createLinearGradient(10,9,56,52);
    gradient.addColorStop(0,light);
    gradient.addColorStop(.52,dark);
    gradient.addColorStop(.66,light);
    gradient.addColorStop(1,dark);
    return gradient;
  };
  const equipment=armorItems[id];
  const weapon=weapons[id];
  const glow=weapon?.metal?.[0]??(id==='ember'?'#d27846':id==='mistblade'?'#6ebaab':equipment?.colors[1]||'#69928c');
  const base=ctx.createRadialGradient(31,28,2,31,34,32);
  base.addColorStop(0,glow+'9c');
  base.addColorStop(1,'#0c171800');
  rect(0,0,64,64,base);
  if(id==='heal'){
    ctx.translate(6,47);
    ctx.rotate(-.53);
    rect(2,-4,45,8,'#ded8c4');
    rect(2,-4,12,8,'#9b7955');
    rect(15,-3,28,1,'#fff6dc');
    rect(45,-4,6,8,'#702e27');
    rect(49,-3,3,6,'#ffb164');
    ctx.strokeStyle='#c2cec179';
    ctx.lineWidth=1.5;
    ctx.beginPath();
    ctx.moveTo(51,-4);
    ctx.bezierCurveTo(45,-10,62,-13,54,-23);
    ctx.stroke();
  } else if(id==='focus' || id==='mana'){
    ctx.translate(26,9);
    ctx.rotate(.18);
    rect(-4,3,23,42,metal('#99d2bb','#366f58'));
    rect(-5,0,25,5,metal('#dfded0','#5b8177'));
    rect(-5,42,25,4,metal('#dddacb','#658077'));
    shape([[9,7],[1,24],[8,22],[5,35],[17,17],[10,18]],'#fbebb5');
  } else if(id==='fists'){
    shape([[10,30],[11,22],[27,14],[34,15],[38,23],[35,43],[25,51],[13,47]],metal('#dbbc9b','#765e58'));
    shape([[32,23],[43,16],[53,20],[56,29],[52,45],[44,50],[34,45]],metal('#ac9080','#523f41'));
    for(let i=0;i<3;i++)rect(16+i*5,25-i,2,9,'#503a3e90');
  } else if(id==='axe'){
    ctx.translate(17,52);
    ctx.rotate(.56);
    rect(-2,-48,5,52,metal('#c79d70','#72503b'));
    shape([[-3,-46],[6,-46],[14,-51],[22,-48],[25,-41],[25,-31],[20,-25],[9,-31],[1,-35]],metal('#eef0e1','#737e80'));
    shape([[22,-48],[25,-41],[25,-31],[20,-25],[19,-27],[23,-33],[23,-41]],'#edf0df');
  } else if(weapons[id]?.block){
    const color=weapons[id].color;
    shape([[13,12],[23,7],[41,7],[51,12],[48,38],[42,49],[32,57],[22,49],[16,38]],metal(color,'#51676b'));
    shape([[18,16],[25,12],[39,12],[46,16],[43,37],[38,47],[32,51],[26,47],[21,37]],
      metal(id==='floodshield'?'#6a9c97':'#7b7662','#35494d'));
    shape([[32,16],[37,32],[32,47],[27,32]],color);
  } else if(weapon?.model){
    const faces=weaponGeometry(weapon).faces.map(({points,color})=>({color,points:points.map(([x,y,z])=>[
      x*.61+y*.79,-x*.79+y*.61-z*.58
    ])}));
    const points=faces.flatMap(face=>face.points);
    const [xs,ys]=[points.map(([x])=>x),points.map(([,y])=>y)];
    const [left,right,top,bottom]=[Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys)];
    for(const {points,color} of faces)
      shape(points.map(([x,y])=>[32+(x-(left+right)/2)*32,32+(y-(top+bottom)/2)*32]),color);
  } else if(weapon){
    ctx.translate(16,53);
    ctx.rotate(.75);
    const style=weapons[id].style;
    if(style==='maul'){
      rect(-2,-44,5,50,metal('#bd9c74','#645345'));
      shape([[-15,-47],[-12,-59],[7,-62],[17,-55],[17,-44],[8,-35],[-13,-37]],
        metal('#c9a783','#65514f'));
      shape([[-15,-47],[-12,-59],[-8,-53],[-8,-40],[-13,-37]],'#81706a');
      rect(4,-57,2,18,'#e1bd89');
    }else if(style==='pike'||style==='rapier'){
      rect(-1.6,-53,3.8,58,metal('#d4c8ae','#527783'));
      if(style==='rapier'){
        shape([[1,-65],[4,-23],[2,-9],[-1,-13],[-2,-28]],metal('#f3e5b3','#9b8770'));
        shape([[-10,-13],[-4,-17],[7,-14],[12,-9],[9,-4],[2,-8]],'#c5a474');
      }else{
        shape([[1,-65],[8,-53],[5,-42],[0,-39],[-5,-46],[-6,-55]],metal('#dcf4f4','#4d7999'));
        shape([[1,-65],[1,-40],[-5,-49]],'#a9ecf4');
        rect(-5,-41,10,3,'#c7e9e9');
      }
    }else if(style==='sabre'){
      shape([[-4,-13],[-6,-40],[-5,-56],[3,-62],[2,-47],[5,-16],[2,-11]],metal('#e6f4db','#568477'));
      shape([[3,-62],[2,-47],[4,-23],[2,-15],[-1,-28],[-2,-49]],'#adcfc2');
      rect(-2,-11,5,14,'#555d4a');
      shape([[-8,-16],[9,-14],[8,-9],[-8,-11]],'#a4a477');
    }else if(id==='mistblade'||style==='hook'){
      rect(-2,-42,4,50,metal('#9ca99e','#3c4248'));
      rect(-3,-38,6,9,metal('#c9dfd4','#56746e'));
      shape([[-3,-37],[-8,-43],[-13,-51],[-10,-57],[-2,-59],[7,-58],[13,-62],
        [12,-52],[6,-43],[1,-37]],style==='hook'?metal('#ecd2a2','#957058'):metal('#dcf4e3','#4d8078'));
      shape([[13,-61],[12,-53],[6,-44],[1,-38],[-3,-38],[3,-46],[9,-53]],
        style==='hook'?'#ffdc9b':'#cbffe6');
      shape([[-7,-51],[-2,-56],[3,-57],[-2,-49]],'#3f6564');
      rect(-3,4,6,4,'#a4b8aa');
    }else if(id==='spear'){
      rect(-1.5,-50,3,52,metal('#c39b73','#685039'));
      shape([[0,-64],[6,-53],[0,-43],[-6,-53]],metal('#dfebdf','#72919f'));
      shape([[0,-63],[0,-43],[-5,-53]],'#cbddd6');
    } else {
      const ember=id==='ember';
      if(ember){ctx.shadowColor='#ef7249';ctx.shadowBlur=9;}
      shape([[-4,-13],[-5,-40],[-2,-52],[2,-60],[6,-52],[6,-16],[2,-11]],metal(ember?'#fff0ae':'#e8ebdb',ember?'#b95d41':'#6a8390'));
      ctx.shadowBlur=0;
      shape([[2,-59],[2,-13],[5,-16],[5,-50]],ember?'#ffcd79':'#dce4db');
      shape([[-10,-16],[1,-13],[11,-17],[10,-12],[0,-8],[-9,-11]],'#a98b59');
      rect(-2,-10,5,13,'#79614e');
      rect(-3,1,7,3,'#b29862');
    }
  } else if(equipment?.slot==='head'){
    const [light,mid,dark]=equipment.colors;
    if(id==='hood'){
      shape([[7,47],[12,24],[22,14],[31,10],[44,15],[52,28],[57,49],[42,45],[28,50],[19,45]],metal(light,dark));
      shape([[17,34],[28,21],[41,22],[48,36],[40,45],[23,46]],'#1c262e');
      shape([[11,44],[22,42],[30,50],[14,50]],mid);
    } else{
      shape([[13,17],[30,9],[48,16],[53,30],[48,45],[33,55],[17,47],[11,31]],metal(light,dark));
      shape([[16,27],[26,22],[30,27],[22,32]],'#131e25');
      shape([[34,27],[40,22],[48,26],[42,33]],'#131e25');
      shape([[31,20],[36,35],[32,42],[27,35]],light);
      if(id==='auroraMask'){
        rect(23,26,4,2,'#b2ffd6');
        rect(39,26,5,2,'#b2ffd6');
      }
    }
  } else if(equipment){
    const [light,mid,dark]=equipment.colors;
    shape([[9,21],[21,13],[27,17],[38,17],[45,13],[56,23],[49,34],[45,31],
      [48,53],[34,56],[17,52],[19,32],[14,35]],metal(light,dark));
    shape([[20,33],[43,33],[45,51],[33,54],[19,50]],mid);
    if(id==='starter'||id==='woven'){
      shape([[20,16],[30,23],[40,51],[33,54],[25,32],[16,23]],dark);
      rect(22,33,20,3,'#b1a385');
    }else{
      for(let y=25;y<48;y+=6){
        shape([[19,y],[43,y],[41,y+3],[31,y+5],[22,y+3]],light);
        rect(21,y+4,20,1,dark);
      }
    }
  }
  return canvas.toDataURL('image/png');
}

const skillInk={
  vigor:['#f0a184','heart'],mending:['#dfb89d','heart'],tonic:['#e4a77b','flame'],
  breath:['#9ccab4','wind'],endurance:['#afd59f','wind'],renewal:['#a4d5a5','wind'],ironstride:['#d3d5a6','stride'],
  edge:['#c9dded','blade'],celerity:['#efe2ad','blade'],dual:['#d5aee9','blade'],
  pulse:['#b8e4ff','pulse'],rift:['#f4af81','flame'],ward:['#dec68e','ward'],
  bond:['#f7b981','paw'],kindling:['#f7ce9e','paw'],scavenger:['#f0d182','coin'],
  tumble:['#add6d2','stride'],momentum:['#d3dc99','stride']
};

function drawTokenImage(id){
  const image=document.createElement('canvas');
  image.width=image.height=96;
  const ctx=image.getContext('2d');
  const key=id.split(':').at(-1);
  const [ink,design]=id==='fogknot'?['#afdcdc','knot']:id==='emberband'?['#f5a782','band']:
    ['forgecore','shards','emberstone','starsteel','coreShard','rune','arrows'].includes(id)?[({shards:'#bcb4a8',emberstone:'#f18d65',starsteel:'#a9c5ed',coreShard:'#e8be64',rune:'#c2a0ef',arrows:'#e3c697'})[id]??'#ffa270','core']:id==='shipment'?['#d7c19a','parcel']:
    id==='coins'?['#f5d490','coin']:id==='sigil'?['#ebd6a0','ward']:
    id==='echo'?['#f0a58e','flame']:talents[key]?(skillInk[key]??['#c8dbba','pulse']):['#c8dbba','pulse'];
  const glow=ctx.createRadialGradient(49,45,2,49,44,55);
  glow.addColorStop(0,ink+'5b');
  glow.addColorStop(1,'#19252b00');
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,96,96);
  ctx.lineWidth=3.4;
  ctx.lineCap=ctx.lineJoin='round';
  ctx.strokeStyle=ctx.fillStyle=ink;
  const lines=points=>{
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();
  };
  const ring=(x,y,radius,fill=false)=>{
    ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);
    if(fill) ctx.fill();else ctx.stroke();
  };
  if(design==='knot'){
    lines([[17,52],[30,35],[46,38],[58,57],[71,66],[80,50],[65,31],[51,36],[40,58],[27,64],[17,52]]);
    lines([[28,63],[27,76],[19,82]]);lines([[68,64],[69,77],[76,82]]);
  }else if(design==='band'){
    ring(48,53,24);ring(48,53,19);
    lines([[37,32],[44,23],[48,12],[51,25],[60,33],[53,44],[44,45],[37,32]]);
  }else if(design==='core'){
    lines([[48,18],[69,32],[77,54],[61,74],[34,75],[19,51],[30,30],[48,18]]);
    lines([[48,18],[43,45],[55,52],[46,72]]);
    lines([[43,45],[22,49]]);lines([[55,52],[74,52]]);
  }else if(design==='parcel'){
    lines([[20,36],[47,20],[76,38],[76,67],[48,80],[20,65],[20,36],[48,52],[76,38]]);
    lines([[48,52],[48,80]]);lines([[33,27],[61,44],[61,74]]);
  }else if(design==='blade'){
    lines([[28,71],[34,63],[61,29],[75,20],[71,35],[39,66],[28,71]]);
    lines([[28,56],[47,73]]); lines([[28,50],[49,23]]);
    if(key==='dual') lines([[71,72],[47,52],[30,25],[44,34],[71,72]]);
  }else if(design==='heart'){
    lines([[49,72],[21,47],[23,31],[34,25],[48,35],[61,25],[75,32],[77,47],[49,72]]);
    if(key==='mending'){lines([[42,47],[56,47]]);lines([[49,40],[49,55]]);}
  }else if(design==='wind'){
    lines([[19,53],[60,53],[70,48],[70,38],[60,33],[52,37]]);
    lines([[27,65],[53,65],[59,70],[54,76]]);
    if(key!=='breath') lines([[23,39],[39,39],[48,33],[44,24]]);
  }else if(design==='paw'){
    for(let i=0;i<4;i++) ring(25+i*14,35+(i===0||i===3?7:0),4,true);
    lines([[31,62],[38,54],[48,48],[56,55],[64,64],[59,71],[49,67],[37,71],[31,62]]);
  }else if(design==='coin'){
    ring(48,48,26);ring(48,48,19);
    lines([[48,34],[42,42],[55,52],[48,62]]);lines([[48,31],[48,65]]);
  }else if(design==='stride'){
    lines([[25,65],[39,66],[52,76],[67,74],[64,62],[50,59],[51,26],[37,26],[34,55],[25,65]]);
    if(key==='momentum') lines([[59,40],[72,40],[69,50],[81,32]]);
  }else if(design==='ward'){
    lines([[48,20],[72,33],[71,57],[61,69],[48,78],[35,68],[25,56],[25,34],[48,20]]);
    lines([[48,33],[55,46],[47,53],[53,63]]);
  }else if(design==='flame'){
    lines([[47,77],[33,72],[25,57],[40,36],[40,50],[51,36],[55,21],[70,45],[70,63],[61,74],[47,77]]);
    lines([[46,69],[42,59],[52,53],[59,63],[53,72]]);
  }else{
    ring(48,48,27);ring(48,48,18);
    lines([[49,38],[59,48],[49,59],[38,48],[49,38]]);
  }
  ctx.globalAlpha=.72;
  ctx.font='9px monospace';
  for(let i=0;i<4;i++) ctx.fillText('01<>'.charAt(i),11+i*23,85);
  return image.toDataURL('image/png');
}

function drawRootPrint(){
  const image=document.createElement('canvas');
  image.width=260;
  image.height=158;
  const pen=image.getContext('2d');
  const path=(points,color)=>{
    pen.beginPath();
    points.forEach(([x,y],i)=>i?pen.lineTo(x,y):pen.moveTo(x,y));
    pen.closePath();pen.fillStyle=color;pen.fill();
  };
  pen.fillStyle='#beab7d';
  pen.fillRect(0,0,260,158);
  pen.fillStyle='#172422';
  pen.fillRect(8,8,244,142);
  const glow=pen.createRadialGradient(159,47,5,159,47,73);
  glow.addColorStop(0,'#8e9770');glow.addColorStop(1,'#172422');
  pen.fillStyle=glow;
  pen.fillRect(10,11,240,136);
  pen.fillStyle='#ebd59d';
  pen.beginPath();pen.arc(161,48,18,0,Math.PI*2);pen.fill();
  path([[10,102],[46,89],[74,94],[97,78],[128,93],[160,76],[197,91],[250,67],[250,147],[10,147]],'#31473c');
  path([[10,125],[46,108],[79,117],[115,99],[158,112],[205,91],[250,98],[250,147],[10,147]],'#203834');
  pen.font='10px monospace';
  for(let i=0;i<91;i++){
    const x=13+(i*61)%232,y=15+(i*43+i%7*9)%128;
    pen.fillStyle=i%4===0?'#abac7c':'#5d786a';
    pen.fillText(' .,:~+'.charAt(i%6),x,y);
  }
  for(const [x,y,side] of [[15,18,1],[52,10,1],[244,12,-1],[249,40,-1]]){
    pen.strokeStyle='#20281e';
    pen.lineWidth=7;
    pen.lineCap='round';
    pen.beginPath();pen.moveTo(x,y);
    pen.bezierCurveTo(x+side*35,y+9,x+side*41,y+45,x+side*70,y+58);
    pen.stroke();
    pen.strokeStyle='#766c4e';pen.lineWidth=1.5;pen.stroke();
  }
  pen.strokeStyle='#85744b';pen.lineWidth=1;
  pen.strokeRect(4.5,4.5,251,149);
  return image.toDataURL('image/png');
}

function drawDiscoveryPrint(id){
  const image=document.createElement('canvas');
  image.width=260;
  image.height=158;
  const pen=image.getContext('2d');
  const steam=id==='valveprint';
  const ink=steam?'#dca187':'#eee0ab';
  pen.fillStyle=steam?'#ad8273':'#bcb189';
  pen.fillRect(0,0,260,158);
  const wash=pen.createRadialGradient(130,87,9,130,80,134);
  wash.addColorStop(0,steam?'#64423e':'#656853');
  wash.addColorStop(1,'#22232b');
  pen.fillStyle=wash;
  pen.fillRect(8,8,244,142);
  const line=(points,color,width=2)=>{
    pen.beginPath();
    points.forEach(([x,y],i)=>i?pen.lineTo(x,y):pen.moveTo(x,y));
    pen.lineWidth=width;pen.strokeStyle=color;pen.stroke();
  };
  if(steam){
    line([[32,124],[86,124],[86,86],[194,86],[194,44],[231,44]],'#39333a',15);
    line([[31,122],[85,122],[85,83],[191,83],[191,42],[231,42]],'#ac7971',4);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      line([[130,79],[130+36*Math.cos(a),79+36*Math.sin(a)]],ink,3.4);
    }
    pen.strokeStyle=ink;
    pen.lineWidth=5;
    pen.beginPath();pen.arc(130,79,34,0,Math.PI*2);pen.stroke();
    for(const x of [154,177,200]){
      pen.strokeStyle='#c9d4c393';pen.lineWidth=2;
      pen.beginPath();pen.moveTo(x,62);pen.bezierCurveTo(x-16,38,x+15,31,x+5,20);pen.stroke();
    }
  }else{
    for(let column=0;column<3;column++){
      const x=48+column*80;
      line([[x-25,123],[x-25,57],[x-18,40],[x,28],[x+18,40],[x+25,57],[x+25,123]],'#9e9377',4);
      for(let i=0;i<7;i++){
        const w=12+(i*19+column*5)%30;
        const y=61+i*8.6;
        line([[x-w*.5,y],[x+w*.5,y-.23]],i%2?ink:'#a7a287',1.8);
      }
    }
    line([[13,128],[244,128]],'#8f8b70',3.3);
    line([[29,24],[44,54],[41,66],[55,99]],'#292a30',1.8);
  }
  pen.font='10px monospace';
  for(let i=0;i<96;i++){
    pen.fillStyle=i%4===0?'#dcbf9770':'#bca98b45';
    pen.fillText('01.:'.charAt(i%4),12+i*59%237,14+i*37%130);
  }
  pen.strokeStyle='#5e554a';
  pen.strokeRect(4.5,4.5,251,149);
  return image.toDataURL('image/png');
}

function drawFoundryPrint(){
  const image=document.createElement('canvas');
  image.width=260;
  image.height=158;
  const pen=image.getContext('2d');
  pen.fillStyle='#c2a887';
  pen.fillRect(0,0,260,158);
  pen.fillStyle='#201e26';
  pen.fillRect(8,8,244,142);
  pen.save();
  pen.beginPath();
  pen.rect(10,10,240,138);
  pen.clip();
  const shape=(points,color)=>{
    pen.beginPath();
    points.forEach(([x,y],i)=>i?pen.lineTo(x,y):pen.moveTo(x,y));
    pen.closePath();
    pen.fillStyle=color;
    pen.fill();
  };
  shape([[0,28],[140,69],[251,9],[260,152],[142,88],[0,152]],'#392f35');
  shape([[0,147],[134,82],[147,82],[260,147]],'#5b4341');
  shape([[5,147],[139,84],[23,154]],'#b37b5e');
  shape([[230,157],[143,85],[245,150]],'#806557');
  for(const [x,y,width,height] of [[140,86,20,30],[139,109,66,79],[139,150,125,155]]){
    pen.strokeStyle='#836759';
    pen.lineWidth=Math.max(2,width*.073);
    pen.beginPath();
    pen.moveTo(x-width,y);
    pen.lineTo(x-width,y-height*.63);
    pen.quadraticCurveTo(x,y-height*1.14,x+width,y-height*.63);
    pen.lineTo(x+width,y);
    pen.stroke();
  }
  for(const [x,y,size] of [[48,105,24],[88,90,15],[119,76,8]]){
    const glow=pen.createRadialGradient(x,y,1,x,y,size*1.5);
    glow.addColorStop(0,'#ffd392');glow.addColorStop(.24,'#c27b50');glow.addColorStop(1,'#77403000');
    pen.fillStyle=glow;
    pen.fillRect(x-size*1.5,y-size*1.5,size*3,size*3);
    pen.fillStyle='#ffdc9f';
    pen.fillRect(x-size*.095,y-size*.17,size*.19,size*.33);
  }
  pen.font='10px monospace';
  for(let i=0;i<101;i++){
    const x=12+(i*67)%235,y=14+(i*39+i%9*13)%129;
    pen.fillStyle=i%4===0?'#b18c725d':'#e9b38b31';
    pen.fillText('01.:'.charAt(i%4),x,y);
  }
  pen.restore();
  pen.strokeStyle='#88705a';
  pen.strokeRect(4.5,4.5,251,149);
  return image.toDataURL('image/png');
}
