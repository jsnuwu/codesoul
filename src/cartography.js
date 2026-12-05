import { areas, mapRadius } from "./data.js";
import { clamp } from "./math.js";

const chartStep=2;
const chartSize=mapRadius*2/chartStep;

function chartIndex(x,y){
  const column=clamp(Math.floor((x+mapRadius)/chartStep),0,chartSize-1);
  const row=clamp(Math.floor((y+mapRadius)/chartStep),0,chartSize-1);
  return row*chartSize+column;
}

export function surveyTerrain(player,known,lastCell){
  const cell=chartIndex(player.x,player.y);
  if(cell===lastCell) return null;
  const col=cell%chartSize,row=Math.floor(cell/chartSize);
  const seen=new Set(known);
  for(let dy=-2;dy<=2;dy++){
    for(let dx=-2;dx<=2;dx++){
      const c=col+dx,r=row+dy;
      if(c<0 || r<0 || c>=chartSize || r>=chartSize || dx*dx+dy*dy>5) continue;
      const next=r*chartSize+c;
      if(!seen.has(next)) known.push(next);
    }
  }
  return cell;
}

export function loadChart(charted){
  if(!charted || typeof charted!=='object') return {};
  return Object.fromEntries(areas.filter(area=>Array.isArray(charted[area.id])).map(area=>{
    const cells=charted[area.id].filter(i=>Number.isInteger(i) && i>=0 && i<chartSize**2);
    return [area.id,[...new Set(cells)]];
  }));
}

export function drawJournalMap(game,container){
  const area=game.area();
  const known=new Set(game.profile.charted[area.id]||[]);
  const chart=document.createElement('section');
  chart.className='journal-map';
  const heading=document.createElement('h3');
  heading.textContent=area.name;
  const map=document.createElement('canvas');
  map.width=390;
  map.height=390;
  map.setAttribute('role','img');
  map.setAttribute('aria-label','Karte der erkundeten Teile von '+area.name);
  const ctx=map.getContext('2d');
  const offset=27,unit=map.width-2*offset,tile=unit/chartSize;
  const pixel=(x,y)=>[offset+(x+mapRadius)*unit/(mapRadius*2),
    offset+(y+mapRadius)*unit/(mapRadius*2)];
  ctx.fillStyle='#141d22';
  ctx.fillRect(0,0,map.width,map.height);
  ctx.strokeStyle='#68786a';
  ctx.strokeRect(offset-.5,offset-.5,unit+1,unit+1);
  ctx.fillStyle='#c2b9a2';
  ctx.font='600 13px monospace';
  ctx.textAlign='center';
  ctx.fillText('N',map.width/2,18);
  for(const id of known){
    const c=id%chartSize,r=Math.floor(id/chartSize);
    const x=(c+.5)*chartStep-mapRadius,y=(r+.5)*chartStep-mapRadius;
    const elevation=game.world.groundHeight(x,y);
    ctx.fillStyle=game.sceneRenderer.surface.water(x,y)?'#335668':
      elevation>.75?'#817a60':elevation>.32?'#676650':'#505c4a';
    ctx.fillRect(offset+c*tile+.55,offset+r*tile+.55,tile-1.10,tile-1.10);
    if(game.sceneRenderer.surface.path(x,y)>.30){
      ctx.beginPath();
      ctx.fillStyle='#b9aa81';
      ctx.arc(...pixel(x,y),2.3,0,Math.PI*2);
      ctx.fill();
    }
  }

  const drawMark=(point,label,color)=>{
    const [x,y]=pixel(point.x,point.y);
    ctx.font='600 14px monospace';
    ctx.textBaseline='middle';
    ctx.fillStyle='#12191d';
    ctx.fillRect(x-8,y-8,16,16);
    ctx.fillStyle=color;
    ctx.fillText(label,x,y);
  };

  const named=document.createElement('ul');
  named.className='map-key';
  const marker=(point,symbol,label,color)=>{
    drawMark(point,symbol,color);
    const li=document.createElement('li');
    const key=document.createElement('span');
    key.textContent=symbol;
    key.style.color=color;
    li.append(key,document.createTextNode(label));
    named.append(li);
  };
  if(known.has(chartIndex(area.shrine.x,area.shrine.y)))
    marker(area.shrine,'+',game.profile.checkpoint===area.id?'Aktiver Rastschrein':'Rastschrein','#f2ca8b');
  const sites=(area.sites||[]).filter(site=>game.profile.discoveries.includes(site.id));
  sites.forEach((site,i)=>marker(site,String(i+1),site.name,'#d7e4c4'));
  for(const exit of game.world.exits()){
    const crossed=known.has(chartIndex(exit.x,exit.y));
    if(!crossed || exit.gateEnd) continue;
    const locked=game.world.isShortcutLocked(exit);
    marker(exit,locked?'×':'›',locked?game.world.gateName(exit):areas[exit.index].name,
      locked?'#dda990':'#b8d7dc');
  }
  marker(game.player,'◆','Dein Standort','#ffe5ae');
  chart.append(heading,map,named);
  container.append(chart);
}
