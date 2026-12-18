const gold=['#ffe9b0','#e0b45e','#a77a32','#5c4019'];
const fur=['#f6f2ea','#d8d0c2','#a8a090','#5e5850'];

export const capeLooks={
  wanderer:{name:'Wanderumhang',cloth:['#8a6e52','#65503a','#433426','#231a12'],length:.1,width:.27,tatter:true,hood:true},
  royal:{name:'Königsmantel',cloth:['#c24a40','#92302a','#5e1c18','#2e0c0a'],trim:gold,length:.05,width:.3,fur:true},
  starry:{name:'Sternennacht',cloth:['#41529a','#2c3a74','#1c254e','#0c1026'],trim:['#eef4ff','#b8c6e0','#7a88a8','#3a4458'],length:.13,width:.28,stars:true}
};

export const hatLooks={
  feather:{name:'Federhut'},
  wizard:{name:'Zauberhut'},
  tricorn:{name:'Dreispitz'}
};

export const wardrobeIds={hat:Object.keys(hatLooks),cape:Object.keys(capeLooks)};

export function drawCape(kit,id,{time=0,pace=0,stride=0,front=0,side=0,drag=0,sprinting=false,seed=0}={}){
  const look=capeLooks[id];
  if(!look) return;
  const cols=5,rows=6;
  const trail=Math.min(.3,.03+(sprinting?.22:.13)*pace+Math.max(0,-front)*.5);
  const lift=Math.max(0,-front)*.3+Math.abs(drag)*.22+pace*.06;
  const wind=.03*Math.sin(time*2.3+seed);
  const grid=[];
  for(let r=0;r<=rows;r++){
    const t=r/rows,row=[];
    for(let c=0;c<=cols;c++){
      const k=c/cols*2-1;
      const wave=Math.sin(time*(3+8*pace)-t*3.4+c*.9+seed)*(.018+.06*pace)*t;
      const flutter=Math.sin(time*(5+10*pace)+c*1.7+r*.8)*.014*t*t*(1+pace*2.5);
      const width=look.width+t*.12;
      let h=.97-t*(.97-look.length)+lift*t*t*.9;
      if(look.tatter && r===rows) h+=c%2?.06:-.01;
      const curve=(1-Math.abs(k)**2)*.05*(1-t*.5);
      const back=-.13-curve-t*(.07+trail*1.15)-lift*t*.25+wave*.6;
      const v=k*width+(side*.3+wind)*t+flutter-drag*.3*t;
      row.push([back,v,h+wave*.4]);
    }
    grid.push(row);
  }
  for(let c=0;c<cols;c++){
    kit.shade([...grid.map(row=>row[c]),...grid.map(row=>row[c+1]).reverse()],look.cloth);
  }
  if(look.trim){
    const hem=grid[rows],edges=[grid.map(row=>row[0]),grid.map(row=>row[cols])];
    kit.line(hem,look.trim[1],.016,{halo:false});
    for(const edge of edges) kit.line(edge,look.trim[1],.012,{halo:false});
  }
  if(look.stars){
    const pulse=.5+.5*Math.sin(time*2.2+seed);
    const spots=[[1,2],[2,4],[3,1],[3,4],[4,3],[5,2],[5,4],[2,1]];
    spots.forEach(([r,c],i)=>{
      const [u,v,h]=grid[r][c];
      const s=.012+.006*((i+pulse*3)%2);
      kit.blob([u-.012,v,h],s,s,s,['#ffffff','#fff6c8','#ffe08a','#a8902e'],{seg:5});
    });
  }
  if(look.fur){
    kit.lathe([-.03,0,.9],[-.03,0,1.01],[[0,.22],[.5,.26],[1,.18]],fur,{ratio:1.15,seg:14,arc:[Math.PI/2-1.9,Math.PI/2+1.9]});
    for(const [u,v] of [[-.2,-.14],[-.24,.05],[-.18,.17],[-.12,-.22]]) kit.blob([u,v,.98],.012,.012,.012,['#3a3430','#2a2420','#1a1612','#0a0806'],{seg:4});
    kit.blob([.18,0,.95],.026,.04,.04,gold,{seg:7});
  }else{
    for(const s of [-1,1]) kit.blob([.15,s*.1,.94],.02,.02,.02,look.trim??gold,{seg:5});
    kit.line([[.15,-.1,.94],[.17,0,.92],[.15,.1,.94]],(look.trim??gold)[1],.008,{halo:false});
  }
  if(look.hood){
    const sway=Math.sin(time*(3+6*pace)+seed)*.02;
    kit.shade([[-.12,-.17,.98],[-.12,.17,.98],[-.27-pace*.06,.12+sway,.8],[-.3-pace*.08,sway,.74],[-.27-pace*.06,-.12+sway,.8]],look.cloth);
  }
}

export function drawHat(kit,id,{time=0,pace=0,front=0,side=0,seed=0,base=1.2}={}){
  const look=hatLooks[id];
  if(!look) return;
  const u=-.035,h=base;
  const lag=Math.max(0,-front)*.6+pace*.05;
  if(id==='feather'){
    const felt=['#6c4a8e','#4e3270','#34204e','#1a0e2a'];
    kit.lathe([u,0,h],[u,0,h+.025],[[0,.27],[1,.26]],felt,{seg:18,ratio:1.05});
    kit.lathe([u,0,h+.02],[u-.01,0,h+.16],[[0,.15],[.7,.14],[1,.11]],felt,{seg:14,ratio:1.08});
    kit.lathe([u,0,h+.03],[u,0,h+.065],[[0,.153],[1,.15]],gold,{seg:14,ratio:1.08});
    const sway=Math.sin(time*(3.4+6*pace)+seed)*.035+side*.35;
    const bounce=Math.sin(time*(6+8*pace)+seed)*.02;
    const root=[u-.04,.13,h+.1];
    const mid=[u-.14-lag*.3,.19+sway*.6,h+.22+bounce];
    const tip=[u-.3-lag*.5,.15+sway,h+.17+bounce*1.6];
    const plume=['#fff2b0','#ffd84a','#d9a420','#7a5a0e'];
    kit.shade([root,[root[0],root[1]+.03,root[2]+.03],[mid[0],mid[1]+.05,mid[2]+.03],[tip[0],tip[1]+.02,tip[2]],[mid[0]+.02,mid[1]-.04,mid[2]-.04]],plume);
    kit.line([root,mid,tip],'#fff6d8',.007,{halo:false});
  }else if(id==='wizard'){
    const felt=['#3e4fa2','#2c3a7e','#1c2654','#0c1028'];
    kit.lathe([u,0,h],[u,0,h+.025],[[0,.28],[1,.27]],felt,{seg:18,ratio:1.05});
    const sway=Math.sin(time*(2.6+5*pace)+seed)*.025+side*.25;
    let prev=[u,0,h+.02],radius=.16;
    for(let i=1;i<=5;i++){
      const bend=i*i*.012*(1+lag*4);
      const next=[u-bend,sway*i*.25,h+.02+i*.085];
      const r2=.16*(1-i/5.2);
      kit.lathe(prev,next,[[0,radius],[1,r2]],felt,{seg:12});
      prev=next;radius=r2;
    }
    kit.blob(prev,.022,.022,.022,gold,{seg:5});
    kit.lathe([u,0,h+.025],[u,0,h+.06],[[0,.163],[1,.155]],gold,{seg:14});
    kit.blob([u+.14,0,h+.12],.012,.03,.03,['#ffffff','#fff6c8','#ffe08a','#a8902e'],{seg:5});
  }else if(id==='tricorn'){
    const felt=['#3a3430','#2a2420','#1c1814','#0c0a08'];
    kit.lathe([u,0,h],[u,0,h+.13],[[0,.15],[.7,.145],[1,.12]],felt,{seg:14,ratio:1.06});
    const ring=24,rim=[];
    for(let i=0;i<ring;i++){
      const a=i/ring*Math.PI*2;
      const corner=Math.max(0,Math.cos(3*a));
      const reach=.2+.09*corner**2;
      rim.push([u+Math.cos(a)*reach,Math.sin(a)*reach,h+.03+.12*(1-corner)]);
    }
    for(let i=0;i<ring;i++){
      const a=i/ring*Math.PI*2,b=(i+1)/ring*Math.PI*2;
      kit.shade([[u+Math.cos(a)*.14,Math.sin(a)*.14,h+.01],[u+Math.cos(b)*.14,Math.sin(b)*.14,h+.01],rim[(i+1)%ring],rim[i]],felt);
    }
    kit.line([...rim,rim[0]],gold[1],.012,{halo:false});
    kit.blob([u+.12,.12,h+.11],.02,.035,.035,['#e9dcc0','#c9b894','#9a8a66','#5e5238'],{seg:6});
  }
}
