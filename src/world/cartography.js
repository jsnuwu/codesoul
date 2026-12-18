import { areas, mapRadius, wagonRoute, returnLamps, fordMillSluice } from "../config/data.js";
import { clamp } from "../core/math.js";
import { landscapes } from "./landscape.js";

export const chartStep=2;
export const chartSize=mapRadius*2/chartStep;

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

export function loadChart(charted,version=2){
  if(!charted || typeof charted!=='object') return {};
  return Object.fromEntries(areas.filter(area=>Array.isArray(charted[area.id])).map(area=>{
    const previous=version===2?chartSize:13;
    const inset=(chartSize-previous)/2;
    const cells=charted[area.id].filter(i=>Number.isInteger(i) && i>=0 && i<previous**2)
      .map(i=>(Math.floor(i/previous)+inset)*chartSize+i%previous+inset);
    return [area.id,[...new Set(cells)]];
  }));
}

export function loadMapNotes(notes){
  if(!notes || typeof notes!=='object') return {};
  return Object.fromEntries(areas.filter(area=>Array.isArray(notes[area.id])).map(area=>{
    const pins=notes[area.id].filter(pin=>pin && Number.isFinite(pin.x) && Number.isFinite(pin.y) &&
      Math.abs(pin.x)<=mapRadius && Math.abs(pin.y)<=mapRadius && typeof pin.label==='string' && pin.label.trim());
    return [area.id,pins.slice(0,20).map(({x,y,label})=>({x,y,label:label.trim().slice(0,34)}))];
  }));
}

export function drawAreaMap(game,container,area=game.area()){
  const {ui,profile}=game;
  const here=area===game.area();
  const known=new Set(game.profile.charted[area.id]||[]);
  const chart=document.createElement('section');
  chart.className='area-map';
  const heading=document.createElement('h3');
  heading.textContent=area.name;
  const map=document.createElement('canvas');
  map.width=390;
  map.height=390;
  map.setAttribute('aria-label','Karte von '+area.name+'. Klicke ins erkundete Gelände, um eine Markierung zu setzen.');
  const ctx=map.getContext('2d');
  const offset=27,unit=map.width-2*offset,tile=unit/chartSize;
  const subtiles=4,subtile=tile/subtiles,step=chartStep/subtiles;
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
  ctx.fillText('S',map.width/2,map.height-8);
  ctx.fillText('W',13,map.height/2);
  ctx.fillText('O',map.width-13,map.height/2);
  for(const id of known){
    const c=id%chartSize,r=Math.floor(id/chartSize);
    for(let v=0;v<subtiles;v++){
      for(let u=0;u<subtiles;u++){
        const x=c*chartStep+(u+.5)*step-mapRadius,y=r*chartStep+(v+.5)*step-mapRadius;
        const elevation=game.world.groundHeight(x,y,area.id);
        const moist=game.sceneRenderer.surface.water(x,y,area.id);
        ctx.fillStyle=moist?'#335668':elevation>1.10?'#96906d':elevation>.72?'#817a60':
          elevation>.29?'#6a6b55':'#505c4a';
        ctx.fillRect(offset+c*tile+u*subtile,offset+r*tile+v*subtile,subtile+.35,subtile+.35);
      }
    }
  }

  ctx.lineWidth=1.65;
  ctx.lineJoin='round';
  ctx.strokeStyle='#c9b991';
  for(const trail of landscapes[area.id].trails){
    ctx.beginPath();
    let connected=false;
    for(let p=1;p<trail.length;p++){
      const [ax,ay]=trail[p-1], [bx,by]=trail[p];
      const segments=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/.24));
      for(let i=0;i<=segments;i++){
        const t=i/segments;
        const x=ax+(bx-ax)*t,y=ay+(by-ay)*t;
        if(!known.has(chartIndex(x,y))){
          connected=false;
          continue;
        }
        const at=pixel(x,y);
        if(connected) ctx.lineTo(...at);
        else ctx.moveTo(...at);
        connected=true;
      }
    }
    ctx.stroke();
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
    marker(area.shrine,'+',game.profile.checkpoint===area.id?'Aktiver Rastschrein':
      profile.shrines.includes(area.id)?'Freigeschalteter Reisepunkt':'Rastschrein','#f2ca8b');
  const arena=game.world.arena(area.id);
  if(arena){
    const [west,north,east,south]=arena.bounds;
    const gate=game.world.arenaGate(arena);
    const rest=game.world.restStone(area.id);
    if(known.has(chartIndex(rest.x,rest.y))) marker(rest,'+',profile.bossRest===rest.boss?'Aktiver Raststein':'Raststein','#f2ca8b');
    if(known.has(chartIndex(gate.x,gate.y))){
      const [x,y]=pixel(west,north),[right,bottom]=pixel(east,south);
      const defeated=profile.defeatedBosses.includes(arena.boss);
      ctx.strokeStyle=defeated?'#86988b':arena.ink;
      ctx.lineWidth=1.5;
      ctx.strokeRect(x,y,right-x,bottom-y);
      marker(gate,defeated?'✓':'◇',defeated?arena.name+' · Boss besiegt':'Nebelwand',ctx.strokeStyle);
    }
  }
  if(area.id==='ford' && game.world.fordDrained()){
    const {west,east,y}=fordMillSluice;
    ctx.strokeStyle='#d5bc8b';
    ctx.lineWidth=2;
    for(let x=west;x<east;x+=.42){
      if(!known.has(chartIndex(x,y))) continue;
      ctx.beginPath();
      ctx.moveTo(...pixel(x,y));ctx.lineTo(...pixel(Math.min(east,x+.32),y));ctx.stroke();
    }
    if(known.has(chartIndex(east,y))) marker({x:east,y},'↔','Trockener Mühlenpfad','#ebd2a3');
  }
  const sites=(area.sites||[]).filter(site=>!site.reflection && profile.discoveries.includes(site.id));
  sites.forEach((site,i)=>{
    const pinned=profile.pinnedHints.includes(site.id);
    marker(site,pinned?'◆':String(i+1),pinned?site.name+' · Hinweisquelle':site.name,pinned?'#f7ce8c':'#d7e4c4');
  });
  for(const exit of game.world.exits(area.id)){
    const arrival=game.world.lastArrival;
    const arrived=here && arrival?.area===area.id && arrival.x===exit.x && arrival.y===exit.y;
    const locked=game.world.isShortcutLocked(exit);
    const crossed=known.has(chartIndex(exit.x,exit.y)) || arrived || (exit.hiddenUntilOpen && exit.requires?.length && !locked);
    if(!crossed) continue;
    const direction=exit.dx>0?['→','Osten']:exit.dx<0?['←','Westen']:exit.dy>0?['↓','Süden']:['↑','Norden'];
    const name=locked?game.world.gateName(exit):exit.label??areas[exit.index].name;
    marker(exit,locked?'×':exit.shaft||exit.finalGate?'↕':direction[0],
      name+' · '+(arrived?'Hier angekommen':exit.shaft||exit.finalGate?'Treppe / Schacht':direction[1]),
      locked?'#dda990':'#b8d7dc');
  }
  const echo=profile.echo;
  if(echo?.area===area.id) marker(echo,'◇',[echo.xp?echo.xp+' XP':'',echo.coins?echo.coins+' Taler':''].filter(Boolean).join(' · '),'#ff9b82');
  if(area.id==='ford' && profile.ending){
    if(profile.ending?.choice==='share'){
      const position=here && game.world.wagon || wagonRoute[profile.homecoming.wagon];
      if(!profile.homecoming.completed) marker(position,'◆','Maras Karren','#f3c996');
      returnLamps.forEach((point,index)=>{
        if(known.has(chartIndex(point.x,point.y))) marker(point,'✦','Weglicht '+(index+1),'#f3c996');
      });
    }else if(profile.ending?.choice==='release'){
      returnLamps.forEach((point,index)=>{
        if(known.has(chartIndex(point.x,point.y)))
          marker(point,profile.homecoming.lamps.includes(index)?'✦':'✧','Weglaterne '+(index+1),'#f3c996');
      });
    }
  }
  const notes=profile.mapNotes[area.id]??[];
  notes.forEach((pin,index)=>{
    marker(pin,'⚑',pin.label,'#bde6d9');
    const remove=document.createElement('button');
    remove.type='button';
    remove.textContent='Entfernen';
    remove.setAttribute('aria-label',pin.label+' entfernen');
    remove.onclick=()=>{
      notes.splice(index,1);
      game.saveProfile();
      ui.showMenu('map');
    };
    named.lastElementChild.append(remove);
  });
  const plot=document.createElement('div');
  plot.className='map-plot';
  plot.append(map);
  if(here){
    const [px,py]=pixel(game.player.x,game.player.y);
    ctx.beginPath();
    ctx.arc(px,py,8.2,0,Math.PI*2);
    ctx.fillStyle='#101c25';
    ctx.fill();
    ctx.strokeStyle='#fff0bb';
    ctx.lineWidth=2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px,py,3.6,0,Math.PI*2);
    ctx.fillStyle='#ffd675';
    ctx.fill();
    const you=document.createElement('li');
    you.className='map-position';
    const point=document.createElement('span');
    point.textContent='●';
    you.append(point,document.createTextNode('Dein Standort'));
    named.prepend(you);
  }
  const form=document.createElement('form');
  form.className='map-note-form';
  form.hidden=true;
  const input=document.createElement('input');
  input.type='text';
  input.placeholder='z. B. Verschlossene Truhe';
  input.setAttribute('aria-label','Name der Markierung');
  input.required=true;
  input.maxLength=34;
  const save=document.createElement('button');
  save.type='submit';
  save.textContent='Markierung speichern';
  form.append(input,save);
  let draft;
  function markAt(x,y){
    if(notes.length>=20) return;
    draft={x,y};
    form.hidden=false;
    input.focus();
  }
  form.onsubmit=event=>{
    event.preventDefault();
    if(!draft || !input.value.trim() || notes.length>=20) return;
    notes.push({...draft,label:input.value.trim().slice(0,34)});
    profile.mapNotes[area.id]=notes;
    game.saveProfile();
    ui.showMenu('map');
  };
  map.addEventListener('click',event=>{
    const box=map.getBoundingClientRect();
    const x=((event.clientX-box.left)*map.width/box.width-offset)*mapRadius*2/unit-mapRadius;
    const y=((event.clientY-box.top)*map.height/box.height-offset)*mapRadius*2/unit-mapRadius;
    if(Math.abs(x)>mapRadius || Math.abs(y)>mapRadius || !known.has(chartIndex(x,y))) return;
    markAt(x,y);
  });
  if(here){
    const atPlayer=document.createElement('button');
    atPlayer.type='button';
    atPlayer.textContent='Standort markieren';
    atPlayer.disabled=notes.length>=20;
    atPlayer.onclick=()=>markAt(game.player.x,game.player.y);
    plot.append(atPlayer);
  }
  plot.append(form);
  chart.append(heading,plot,named);
  container.append(chart);
}
