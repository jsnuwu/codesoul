import sheetUrl from '../../../assets/bandit-sheet.png?url';

const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const cell=192,anchor=[.5,.7544],unitHeight=81.41,dirs=8;
const frames={idle:0,run:1,strike:7,windup:8};
let sheet=null;

function image(){
  if(!sheet && typeof Image!=='undefined'){
    sheet=new Image();
    sheet.src=sheetUrl;
  }
  return sheet?.complete && sheet.naturalWidth?sheet:null;
}

export function banditFrame(pose,step=0){
  if(pose==='run') return frames.run+Math.floor(((step%1)+1)%1*6);
  return frames[pose]??frames.idle;
}

export function banditDirection(turn){
  return ((Math.round(turn/(Math.PI*2/dirs))%dirs)+dirs)%dirs;
}

export function drawBandit(r,spot,{turn=0,pose='idle',step=0,vanish=0,time=0,size=1}={}){
  const {ctx}=r;
  const t=quiet?.matches?0:time;
  const [x,y]=r.project(spot.x,spot.y,spot.elevation??0);
  const sprite=image();
  if(sprite){
    const draw=cell*r.scale*size/unitHeight;
    ctx.save();
    ctx.globalAlpha*=1-vanish*.94;
    ctx.drawImage(sprite,banditFrame(pose,step)*cell,banditDirection(turn)*cell,cell,cell,
      x-draw*anchor[0],y-draw*anchor[1],draw,draw);
    ctx.restore();
  }
  if(vanish>0 && vanish<1){
    const [cx,cy]=r.project(spot.x,spot.y,(spot.elevation??0)+.7*size);
    for(let k=0;k<9;k++){
      const a=k*.7+t*2,rad=r.scale*size*(.2+vanish*.7)*(.6+(k%3)*.2);
      ctx.fillStyle='rgba(12,14,20,'+(.35*(1-vanish))+')';
      ctx.beginPath();ctx.ellipse(cx+Math.cos(a)*rad,cy-Math.sin(a)*rad*.6-vanish*r.scale*.4,r.scale*.16,r.scale*.11,a,0,Math.PI*2);ctx.fill();
    }
  }
}
