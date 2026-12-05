import { armorItems, weapons } from "./data.js";

const itemImages=new Map();

export function paintItemImage(image,id) {
  image.hidden=!id;
  if(!id||image.dataset.item===id) return;
  if(!itemImages.has(id)) itemImages.set(id,drawItemImage(id));
  image.dataset.item=id;
  image.src=itemImages.get(id);
}

function drawItemImage(id){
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
  const glow=id==='ember'?'#d27846':id==='mistblade'?'#6ebaab':equipment?.colors[1]||'#69928c';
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
  } else if(id==='focus'){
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
  } else if(weapons[id]){
    ctx.translate(16,53);
    ctx.rotate(.75);
    if(id==='mistblade'){
      rect(-2,-42,4,50,metal('#9ca99e','#3c4248'));
      rect(-3,-38,6,9,metal('#c9dfd4','#56746e'));
      shape([[-3,-37],[-8,-43],[-13,-51],[-10,-57],[-2,-59],[7,-58],[13,-62],
        [12,-52],[6,-43],[1,-37]],metal('#dcf4e3','#4d8078'));
      shape([[13,-61],[12,-53],[6,-44],[1,-38],[-3,-38],[3,-46],[9,-53]],'#cbffe6');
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
