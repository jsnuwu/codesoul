import { enemyMoves, weapons, armorItems, potions, rollDuration } from "./data.js";
import { clamp, facing } from "./math.js";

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
    const longCoat=body==='citycoat'||body==='woven';
    const foundryVisor=head==='forgemask';
    const unarmed=game.equipped()===weapons.fists;
    const lift=use?clamp(Math.min(use.elapsed/.25,1,(potions[use.id].duration-use.elapsed)/.22),0,1):0;
    const size=1;
    const direction=game.aim;
    const cast=combat.riftCast;
    const charging=combat.weaponCharge;
    const moving=!charging && game.active && game.input.movement().some(Boolean) && !game.attack && !game.roll && !combat.riftCast;
    const activeWeapon=combat.swingSpec;
    const usingGleve=game.attack>0 && Boolean(activeWeapon.strikes);
    const fencing=game.attack>0 && activeWeapon.style==='rapier';
    const thrustStart=(activeWeapon.strikes?.[1].impact??activeWeapon.impact)+.12;
    const gleveThrust=usingGleve||fencing?Math.sin(clamp((thrustStart-game.attack)/.29,0,1)*Math.PI):0;
    const gleveSwing=usingGleve?clamp((.70-game.attack)/.29,0,1):0;
    const gleveRecover=usingGleve?1-clamp((.40-game.attack)/.20,0,1):0;
    const twist=(gleveSwing-.52)*gleveRecover*combat.swingSide*.64;
    const weight=usingGleve||fencing?.18*gleveThrust-.045*gleveRecover:0;
    const stride=moving?Math.sin(game.time*(use?9:combat.sprinting?21:15))*(use?.08:combat.sprinting?.22:.14):0;
    const rollPhase=game.roll?1-game.roll/rollDuration:0;
    const fall=combat.playerDeath?clamp(combat.playerDeath.age/.65,0,1)**1.65:0;
    const buckled=combat.guardBreak>0?Math.sin((1-combat.guardBreak/.85)*Math.PI)**.72:0;
    const hit=combat.shieldImpact&&!combat.shieldImpact.broken?Math.max(0,1-combat.shieldImpact.age/.19):0;
    const turn=game.roll?rollPhase*Math.PI*2:-fall*1.35-buckled*.29-hit*.075;
    const tuck=game.roll?Math.sin(rollPhase*Math.PI)*.34:fall*.25+buckled*.28;
    const forwardX=Math.cos(direction), forwardY=Math.sin(direction);
    const faces=[];
    const bladeSparks=[];
    const palette=a.flash
      ? {steel:['#fff0ce','#dfa779','#a76e57'],trim:['#ffe6af','#d39763','#9c6845'],cloth:['#ddaf88','#a46959','#80514c']}
      : {steel:['#c0c6c3','#7c8790','#353f4b'],trim:['#cfbd9d','#847965','#534e4c'],cloth:['#677478','#48575f','#293740']};
    if(!a.flash){
      palette.steel=armorItems[body]?.colors||palette.cloth;
      if(body==='citycoat') palette.cloth=['#8d7165','#67505a','#493743'];
      if(body==='woven') palette.cloth=['#637069','#42544c','#2b3a36'];
    }
    const breath=!game.roll && !game.attack ? Math.sin(game.time*(moving?8:2.35))*(moving?.018:.009) : 0;
    function point(side,front,height){
      if(usingGleve||fencing){
        const upper=clamp(height/.84,0,1);
        const lean=twist*upper;
        const c=Math.cos(lean),s=Math.sin(lean);
        [side,front]=[side*c+front*s,front*c-side*s+weight*(.28+upper*.72)];
        height-=gleveThrust*.066*upper;
      }
      const vertical=height+breath*Math.max(0,height-.41)-.61;
      const shift=front*Math.cos(turn)+vertical*Math.sin(turn)*(1-tuck);
      const z=.61+vertical*Math.cos(turn)*(1-tuck)-front*Math.sin(turn)-tuck*.19;
      return [
        a.x+(forwardX*shift-forwardY*side)*size,
        a.y+(forwardY*shift+forwardX*side)*size,
        a.elevation+Math.max(.018,z)*size
      ];
    }
    function face(points,color){
      const depth=points.reduce((sum,[x,y,z])=>sum+x+y+.92*z,0)/points.length;
      faces.push({points:points.map(p=>sceneRenderer.project(...p)),color,depth,seed:faces.length});
    }
    function armor(side,front,height,lowerWidth,lowerDepth,upperWidth,upperDepth,thickness,colors){
      function section(w,d,z){
        return Array.from({length:8},(_,i)=>{
          const angle=(i+.5)*Math.PI/4;
          return point(side+Math.cos(angle)*w/2,front+Math.sin(angle)*d/2,z);
        });
      }
      const low=section(lowerWidth,lowerDepth,height);
      const high=section(upperWidth,upperDepth,height+thickness);
      for(let i=0;i<8;i++){
        const next=(i+1)%8;
        const light=Math.cos(direction+(i+1)*Math.PI/4-.45);
        face([low[i],low[next],high[next],high[i]],colors[light>.55?0:light>-.2?1:2]);
      }
      face(high,colors[0]);
    }
    sceneRenderer.ring(a,.31*size,'#090f1460');
    for(const leg of [-1,1]){
      const step=usingGleve||fencing?(leg===combat.swingSide?.32:-.11)*gleveThrust:0;
      const foot=leg*stride+step;
      armor(leg*.139,foot+.09,.02,.127,.29,.132,.21,.093,palette.steel);
      armor(leg*.145,foot*.65,.104,.099,.13,.151,.145,.208,palette.cloth);
      armor(leg*.143,foot*.38,.302,.138,.165,.164,.178,.18,palette.cloth);
      armor(leg*.15,foot*.34+.062,.294,.105,.066,.132,.075,.08,palette.steel);
    }
    {
      const wind=.028*Math.sin(game.time*2.35+a.x*.9+a.y*.7);
      const trail=moving?(combat.sprinting?(longCoat?.31:.17):.09):.013;
      for(let i=0;i<5;i++){
        const side=(i-2)*.103;
        const hem=.12+(i*3%5)*.045;
        const drape=wind+.026*Math.sin(game.time*(moving?11:3)+i*.81);
        face([point(side-.065,-.14,.59),point(side+.058,-.14,.59),
          point(side+.07,-.24+drape-trail,hem+.09),point(side+.017,-.26+drape-trail,hem),
          point(side-.052,-.24+drape-trail,hem+.045)],palette.cloth[1+i%2]);
        face([point(side-.052,.135,.55),point(side+.054,.135,.55),
          point(side+.067,.19+drape,hem+.13),point(side-.037,.176+drape,hem+.07)],
          palette.cloth[i%2]);
      }
      for(const side of [-.135,-.045,.055,.145]){
        const hem=.18+Math.abs(side)*.35;
        const sway=Math.sin(game.time*(moving?9:2)+side*19)*.026;
        face([point(side-.019,-.154,.58),point(side+.005,-.156,.57),
          point(side+.055,-.255+sway,hem),point(side+.016,-.259+sway,hem-.025)],
          palette.cloth[0]);
      }
      armor(0,-.018,.42,.46,.3,.34,.25,.25,palette.cloth);
      const falloff=.06+Math.abs(stride)*.36;
      for(const wing of [-1,1]){
        const tail=.15+Math.sin(game.time*(longCoat&&moving?9.8:4.2)+wing)*.043+falloff+
          (longCoat?moving&&combat.sprinting?.34:.10:0);
        const edge=longCoat?.12:0;
        face([point(wing*.07,-.15,.82),point(wing*.22,-.12,.72),point(wing*.24,-tail-.15,.37),
          point(wing*.18,-tail-.21,.24-edge),point(wing*.08,-tail-.22,.35-edge)],palette.cloth[1]);
        face([point(wing*.19,-.13,.77),point(wing*.224,-.15,.71),point(wing*.26,-tail-.15,.37),
          point(wing*.23,-tail-.17,.35-edge)],palette.trim[1]);
      }
    }
    armor(0,0,.49,.35,.245,.35,.265,.15,palette.cloth);
    armor(0,.01,.620,.31,.225,.423,.273,.197,palette.steel);
    armor(0,0,.806,.425,.26,.29,.204,.106,palette.steel);
    armor(0,.01,.49,.36,.28,.39,.278,.061,palette.trim);
    const badge=a.flash?'#fff0c1':'#c6a579';
    const cloth=a.flash?'#dca47b':'#8c5a51';
    face([point(-.19,.047,.89),point(-.078,.151,.848),point(.035,.154,.866),
      point(.173,.061,.914),point(.064,.061,.974),point(-.092,.047,.957)],cloth);
    const scarf=.054*Math.sin(game.time*4.3)+Math.abs(stride)*.36;
    face([point(-.096,-.13,.934),point(-.171,-.08,.907),point(-.242,-.38-scarf,.77),
      point(-.267,-.55-scarf,.49),point(-.183,-.48-scarf,.58),point(-.116,-.30,.81)],cloth);
    face([point(-.094,.139,.846),point(-.012,.186,.781),point(.041,.183,.81),
      point(-.055,.141,.854)],badge);
    face([point(.102,.144,.49),point(.169,.146,.49),point(.166,.158,.453),point(.109,.160,.45)],badge);
    if(longCoat){
      for(const wing of [-1,1]){
        face([point(wing*.17,.16,.87),point(wing*.064,.178,.69),point(wing*.026,.183,.50),
          point(wing*.079,.174,.50),point(wing*.205,.152,.78)],palette.steel[0]);
        for(let i=0;i<4;i++){
          const h=.55+i*.068,side=wing*(.064+i*.021);
          const stud=body==='citycoat'?'#d9b48c':palette.trim[1];
          face([point(side-.012,.187,h),point(side,.191,h+.013),
            point(side+.012,.188,h),point(side,.19,h-.016)],stud);
        }
      }
    }
    if(['frostscale','basaltmail','rootcoat'].includes(body)){
      for(let row=0;row<3;row++){
        for(let i=0;i<4;i++){
          const side=(i-1.6)*.080+(row%2)*.016;
          const height=.65+row*.069;
          const front=.151+row*.005;
          face([point(side-.031,front,height+.039),point(side+.039,front,height+.034),
            point(side+.036,front+.011,height+.004),point(side-.002,front+.012,height-.019),
            point(side-.032,front+.008,height+.008)],palette.steel[(i+row)%3]);
        }
      }
    }
    {
      face([point(-.19,.175,.84),point(-.09,.18,.89),point(.17,.151,.65),
        point(.06,.158,.616)],palette.cloth[0]);
      for(let i=0;i<4;i++){
        const side=-.145+i*.062;
        const height=.831-i*.051;
        face([point(side,.184,height),point(side+.028,.184,height+.013),
          point(side+.037,.184,height+.001),point(side+.009,.184,height-.012)],palette.trim[1]);
      }
    }
    for(const side of [-1,1]){
      const shoulder=side*.27;
      if(side<0){
        armor(shoulder,0,.773,.218,.257,.117,.17,.171,palette.steel);
        armor(shoulder,.036,.915,.156,.17,.064,.11,.056,palette.trim);
      } else {
        armor(shoulder,0,.76,.14,.18,.12,.15,.13,palette.cloth);
      }
      if(lift && (side===1 || use.id==='heal')){
        const handSide=shoulder*(1-.79*lift);
        const handing=use.recipient==='companion';
        const handFront=.095+(handing?.49:.18)*lift;
        const handHeight=.54+(handing?.05:.49)*lift;
        const pin=(offset,front,height)=>point(handSide+offset,handFront+front,handHeight+height);
        face([point(shoulder-.06,.045,.79),point(shoulder+.06,.045,.79),pin(.052,-.015,0),pin(-.052,-.015,0)],palette.cloth[1]);
        armor(handSide,handFront,handHeight,.092,.084,.085,.076,.085,palette.cloth);
        if(use.id==='focus'){
          const rise=.16*(1-.67*lift);
          const tilt=.14*lift;
          face([pin(-.065,0,.035),pin(.065,0,.035),pin(.068,-tilt,rise+.047),pin(-.068,-tilt,rise+.047)],'#52836a');
          face([pin(-.066,-tilt,rise+.046),pin(.067,-tilt,rise+.046),pin(.063,-tilt-.06,rise+.063),pin(-.06,-tilt-.06,rise+.063)],'#c4e7d2');
          face([pin(-.063,-.004,.065),pin(.061,-.004,.065),pin(.067,-tilt*.36,.074+rise*.36),pin(-.064,-tilt*.36,.074+rise*.36)],'#94d6ac');
        } else if(side<0 && !use.committed){
          armor(handSide,handFront,handHeight+.067,.075,.05,.075,.05,.097,palette.trim);
        }
        continue;
      }
      if(unarmed){
        const punch=game.attack && combat.swingSide===side?
          Math.sin(Math.PI*(1-game.attack/weapons.fists.duration)):0;
        const handSide=shoulder*(1-.45*punch);
        const handFront=.24+.57*punch;
        const handHeight=.73+.14*punch;
        face([point(shoulder-.053,.06,.794),point(shoulder+.053,.06,.794),
          point(handSide+.057,handFront,handHeight),point(handSide-.057,handFront,handHeight)],
          palette.cloth[1]);
        armor(handSide,handFront,handHeight-.042,.113,.113,.106,.106,.091,palette.cloth);
        continue;
      }
      if((usingGleve||fencing) && side===combat.swingSide){
        const handSide=side*(.335-gleveThrust*.19);
        const handFront=.22+gleveThrust*.56;
        const handHeight=.61+gleveThrust*.13;
        face([point(shoulder-.071,.05,.80),point(shoulder+.071,.05,.80),
          point(handSide+.061,handFront,handHeight),point(handSide-.061,handFront,handHeight)],palette.cloth[1]);
        armor(handSide,handFront,handHeight-.04,.119,.122,.11,.115,.092,palette.steel);
        continue;
      }
      armor(shoulder,side*.018,.645,.112,.129,.15,.146,.17,palette.cloth);
      armor(shoulder,.066,.53,.088,.117,.13,.135,.14,palette.cloth);
      armor(shoulder,.095,.54,.15,.18,.15,.16,.115,palette.cloth);
      {
        for(const height of [.60,.67,.73]){
          armor(shoulder,.025,height,.145,.176,.143,.174,.02,palette.steel);
        }
      }
    }
    armor(0,0,.88,.19,.19,.18,.18,.095,palette.cloth);
    {
      const veil=armorItems[head]?.colors||['#525660','#30333b','#23282f'];
      armor(0,0,.944,.171,.187,.178,.171,.255,veil);
      armor(0,.055,.909,.204,.135,.213,.143,.08,palette.cloth);
      face([point(-.10,.106,1.083),point(.10,.106,1.081),point(.074,.130,1.019),
        point(-.065,.128,1.027)],'#282b32');
      face([point(-.071,.133,1.060),point(-.013,.138,1.058),point(-.019,.136,1.042),
        point(-.072,.133,1.044)],'#b6a58c');
      face([point(.016,.139,1.059),point(.074,.133,1.060),point(.068,.135,1.043),
        point(.022,.137,1.041)],'#b6a58c');
      if(foundryVisor){
        armor(0,-.021,1.10,.211,.216,.132,.163,.161,veil);
        face([point(-.123,.133,1.165),point(.127,.133,1.165),point(.107,.183,1.057),
          point(.052,.195,.972),point(-.058,.195,.972),point(-.107,.184,1.055)],veil[1]);
        face([point(-.104,.191,1.089),point(.103,.191,1.089),point(.089,.197,1.065),
          point(-.088,.197,1.065)],'#311e26');
        face([point(-.096,.199,1.082),point(.096,.199,1.083),point(.080,.204,1.073),
          point(-.081,.204,1.072)],'#ffc873');
        face([point(-.014,.193,1.163),point(.018,.19,1.162),point(.015,.209,1.109),
          point(-.019,.206,1.109)],veil[0]);
      }else{
        const brim=[];
        const seam=[];
        const crown=[];
        for(let i=0;i<20;i++){
          const angle=i*Math.PI/10;
          const jitter=1+(i*7%5-2)*.023;
          const side=Math.cos(angle)*(head==='reedhood'?.205:.35)*jitter;
          const front=Math.sin(angle)*(head==='reedhood'?.207:.266)*jitter;
          const height=1.185+side*.24-front*.18;
          brim.push(point(side,front,height));
          seam.push(point(side*.94,front*.94,height+.022));
          crown.push(point(side*.36,front*.38,1.29+side*.11));
        }
        for(let i=0;i<brim.length;i++){
          const j=(i+1)%brim.length;
          face([brim[i],brim[j],seam[j],seam[i]],i%3===0?palette.trim[0]:palette.trim[1]);
          face([seam[i],seam[j],crown[j],crown[i]],veil[i%3]);
        }
        face(crown,veil[0]);
        for(let i=0;i<brim.length;i+=2){
          const j=(i+1)%brim.length;
          face([seam[i],crown[i],crown[j]],veil[(i+1)%3]);
        }
        if(head){
          face([point(-.115,.13,1.112),point(.106,.13,1.112),point(.092,.166,.997),
            point(.017,.168,.961),point(-.084,.154,.987)],veil[1]);
          face([point(-.109,.134,1.084),point(.106,.134,1.087),point(.077,.16,1.068),
            point(-.083,.16,1.066)],veil[0]);
        }
      }
    }
    function drawWeapon(weapon,side){
      const swinging=game.attack && combat.swingSide===side;
      if(weapon.block){
        const raised=combat.guarding;
        const bash=swinging?Math.sin((1-game.attack/weapon.duration)*Math.PI):0;
        const ward=(v,h,depth=0)=>point((raised?.05:.37)+v,.29+depth+bash*.48-hit*.15,(raised?.99:.65)+h+bash*.12-buckled*.22);
        const rim=[[-.28,.28],[-.17,.37],[.17,.37],[.28,.28],[.24,-.20],[0,-.37],[-.24,-.20]];
        const bright=weapon.tier===2;
        for(let i=0;i<rim.length;i++){
          const [u,h]=rim[i],[v,k]=rim[(i+1)%rim.length];
          face([ward(u,h),ward(v,k),ward(v,k,.065),ward(u,h,.065)],bright?'#99beb6':'#b09a76');
          face([ward(u,h,.065),ward(v,k,.065),ward(0,0,.12)],i%2?(bright?'#507e7d':'#666358'):(bright?'#33585f':'#494c4b'));
          face([ward(u,h,.065),ward(v,k,.065),ward(v*.84,k*.84,.081),ward(u*.84,h*.84,.081)],weapon.color);
        }
        face([ward(-.07,0,.12),ward(0,.15,.11),ward(.07,0,.12),ward(0,-.13,.11)],weapon.color);
        return;
      }
      const glaive=Boolean(weapon.strikes || weapon.technique==='Nebelsichel');
      const rapier=weapon.style==='rapier';
      let swing=swinging?side*((1-game.attack/weapon.duration)*3.2-1.1):cast?side*(-.73+cast.age*.46):side*(-.28);
      if(weapon.strikes && swinging){
        const sweep=clamp((.67-game.attack)/.27,0,1);
        const align=clamp((.4-game.attack)/.11,0,1);
        swing=side*(-1.43+2.86*sweep*sweep*(3-2*sweep))*(1-align);
      }
      if(rapier && swinging) swing=side*(-.22)*(1-gleveThrust);
      const thrust=(glaive||rapier) && swinging?gleveThrust:0;
      const raising=charging?.side===side?Math.min(1,charging.age/.42):0;
      const driving=swinging && weapon.technique==='Glockenbrecher'?clamp((game.attack-weapon.impact)/.3,0,1):0;
      swing-=side*(raising*.92+driving*.73);
      const grip=point(side*(.335-thrust*.19),.22+thrust*.56,.61+thrust*.13+raising*.38+driving*.44);
      const angle=direction+swing+(game.roll?Math.sin(rollPhase*Math.PI)*side*.85:0);
      const alongX=Math.cos(angle),alongY=Math.sin(angle);
      const metal=rapier?['#d5c6a2','#7d7972','#f8eabd']:
        weapon.style==='pike'?['#bde9ef','#5e829f','#d4f7ff']:
        weapon.style==='hook'?['#d6a77a','#866051','#ffddaa']:
        glaive?['#9bc7ba','#416861','#daf8e8']:weapon.tier===2?['#e3bc88','#8f5746','#fff0bf']:
        weapon.tier===1?['#baceda','#758d9f',weapon.color]:['#b5c3c6','#707e86','#d7d8ca'];
      const wood=['#746052','#4b3b37'];
      const pos=(u,v,z=0)=>[grip[0]+alongX*u-alongY*v,grip[1]+alongY*u+alongX*v,grip[2]+z];
      function strip(x0,x1,r0,r1,colors){
        face([pos(x0,-r0),pos(x1,-r1),pos(x1,0,r1*.67),pos(x0,0,r0*.67)],colors[0]);
        face([pos(x0,0,r0*.67),pos(x1,0,r1*.67),pos(x1,r1),pos(x0,r0)],colors[1]);
      }
      function blade(sections){
        if(weapon===weapons.ember){
          for(let i=1;i<sections.length;i++){
            const [u0,w0,c0,z0]=sections[i-1];
            const [u1,w1,c1,z1]=sections[i];
            const pulse=.027+Math.sin(game.time*6+i*.8)*.009;
            const edge0=w0+pulse, edge1=w1+pulse;
            face([pos(u0,c0-edge0,z0-.019),pos(u1,c1-edge1,z1-.019),
              pos(u1,c1+edge1,z1-.019),pos(u0,c0+edge0,z0-.019)],'#ed9c544d');
            const drift=Math.sin(game.time*4+i*2.7)*.095;
            bladeSparks.push({point:pos(u1-.07,c1+drift,z1+.095),seed:i});
          }
        }
        for(let i=1;i<sections.length;i++){
          const [u0,w0,c0,z0]=sections[i-1];
          const [u1,w1,c1,z1]=sections[i];
          for(const edge of [-1,1]){
            face([pos(u0,c0,z0+w0*.44),pos(u1,c1,z1+w1*.44),
              pos(u1,c1+edge*w1,z1),pos(u0,c0+edge*w0,z0)],metal[edge>0?1:0]);
            if(w0+w1>.012){
              face([pos(u0,c0+edge*w0*.77,z0+w0*.11),pos(u1,c1+edge*w1*.77,z1+w1*.11),
                pos(u1,c1+edge*w1,z1+.002),pos(u0,c0+edge*w0,z0+.002)],metal[2]);
            }
          }
        }
      }
      if(weapon===weapons.axe){
        const haft=['#99734d','#56402e'];
        strip(-.16,-.075,.034,.027,haft);
        strip(-.075,.56,.027,.035,haft);
        strip(.56,weapon.length+.035,.035,.026,haft);

        const neck=[pos(.65,.069,.055),pos(.82,.064,.055),pos(.82,-.09,.064),pos(.66,-.09,.062)];
        face(neck,'#7f8988');
        face([pos(.65,.069,.012),pos(.82,.064,.012),neck[1],neck[0]],'#4b5555');
        const edge=[[.57,-.286],[.67,-.319],[.77,-.327],[.88,-.309],[.96,-.263]];
        for(let i=1;i<edge.length;i++){
          const [u0,v0]=edge[i-1],[u1,v1]=edge[i];
          const near=pos(u0,v0+.038,.061);
          const far=pos(u1,v1+.038,.061);
          const edgeNear=pos(u0,v0,.027);
          const edgeFar=pos(u1,v1,.027);
          face([pos(.73,-.072,.066),near,far],'#879393');
          face([near,edgeNear,edgeFar,far],'#cdd3d0');
          face([edgeNear,pos(u0,v0+.012,0),pos(u1,v1+.012,0),edgeFar],'#485455');
        }
      } else if(weapon.style==='maul'){
        strip(-.25,.98,.037,.048,wood);
        strip(.89,1.19,.051,.056,metal);
        const top=[pos(.78,-.20,.06),pos(1.11,-.20,.06),pos(1.27,.14,.04),pos(.90,.20,.04)];
        face(top,'#a7826e');
        face([top[0],top[1],pos(1.09,-.22,-.13),pos(.78,-.20,-.11)],'#563f43');
        face([top[1],top[2],pos(1.26,.14,-.12),pos(1.09,-.22,-.13)],'#755451');
        face([pos(.93,-.175,.07),pos(.98,-.10,.074),pos(1.14,.11,.056),pos(1.09,.12,.057)],'#edbd88');
      } else if(rapier){
        strip(-.18,.25,.024,.021,metal);
        face([pos(.04,-.11,.018),pos(.24,-.085,.06),pos(.28,.067,.06),pos(.03,.111,.022)],'#af9471');
        blade([[.23,.023,0,.02],[.48,.018,0,.035],[.92,.010,0,.073],[weapon.length,0,0,.087]]);
      } else if(weapon.style==='pike'){
        strip(-.26,1.06,.029,.019,wood);
        strip(.96,1.18,.032,.019,['#bfd9de','#5a8797']);
        blade([[1.11,.025,0,.011],[1.24,.081,-.009,.030],[1.39,.058,-.017,.041],[weapon.length,0,-.022,.085]]);
      } else if(weapon.style==='sabre'){
        strip(-.13,.19,.029,.023,wood);
        face([pos(.13,-.11,.017),pos(.17,-.16,.038),pos(.24,-.078,.04),pos(.18,.115,.028)],'#9b8661');
        blade([[.16,.028,0,.013],[.37,.038,-.012,.025],[.62,.043,-.050,.047],
          [.85,.033,-.124,.068],[weapon.length,0,-.232,.101]]);
      } else if(weapon===weapons.spear){
        strip(-.18,weapon.length*.76,.025,.014,wood);
        strip(weapon.length*.65,weapon.length*.79,.025,.021,metal);
        blade([[.89,.018,0,.011],[1.015,.057,0,.028],[1.12,.041,0,.04],[weapon.length,0,0,.047]]);
      } else if(glaive){
        strip(-.34,.69,.032,.029,['#665d61','#303037']);
        strip(-.34,-.23,.035,.027,metal);
        strip(.50,.75,.040,.030,metal);
        blade([[.68,.041,0,.028],[.83,.092,-.041,.051],[1.01,.102,-.087,.078],
          [1.22,.065,-.151,.095],[weapon.length,0,-.17,.102]]);
        face([pos(.75,-.022,.052),pos(.87,-.102,.089),pos(1.14,-.207,.11),pos(.88,-.08,.105)],'#c0f1d8');
      } else {
        strip(-.10,.17,.028,.024,wood);
        face([pos(.12,-.155,.018),pos(.17,-.105,.043),pos(.18,.107,.041),
          pos(.12,.155,.018),pos(.135,0,.012)],palette.trim[0]);
        blade([[.16,.048,0,.014],[.28,.052,-.007,.019],[.52,.045,-.024,.028],
          [.73,.032,-.062,.056],[weapon.length,0,-.116,.095]]);
      }
    }
    if(!use && !unarmed) drawWeapon(game.attack&&combat.swingSide===1?activeWeapon:game.equipped(),1);
    if(!combat.workshop && game.profile.offhand && !game.equipped().block && use?.id!=='heal')
      drawWeapon(game.attack&&combat.swingSide===-1?activeWeapon:weapons[game.profile.offhand],-1);
    for(const panel of faces.sort((left,right)=>left.depth-right.depth)){
      if(sceneRenderer.surfaceFace) sceneRenderer.surfaceFace(panel.points,panel.color,panel.seed,'gear');
      else sceneRenderer.polygon(panel.points,panel.color);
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
    const facingAngle=facing(foe,gaze?.target??game.player);
    const c=Math.cos(facingAngle),s=Math.sin(facingAngle);
    const launchHeight=foe.hop>0?Math.sin(foe.hop/.48*Math.PI)*.82:0;
    const step=gaze||foe.windup>0||foe.recovery>0?0:Math.sin(game.time*(small?17:10))*.105;
    const charge=foe.windup>0?1-foe.windup/(foe.windupLength||1):0;
    const slam=foe.impact>0?foe.impact/.27:0;
    const pose=charge*(small?.18:.47)-(foe.stagger>0?.23:0);
    const rock=foe.flash?['#ded7be','#938277','#716365']:
      small?['#929a85','#66776a','#43534f']:foe.phaseThree?['#ad8675','#625056','#352e3d']:
      gaze?['#a28b83','#6e5960','#443b45']:
      foe.phaseTwo?(foe.bossId==='eye-keeper'?['#91817e','#635460','#423843']:['#ad8790','#7e4f62','#4c3445']):
      ['#9b9b99','#627179','#3d4a54'];
    const moss=['#9aaa78','#668050','#435d3d'];
    const glow=foe.windup>0?'#ffe9a8':small?'#152329':'#ffb266';
    const pieces=[];
    function boulder(side,front,z,w,d,height,colors){
      const bevel=.26;
      const footprint=[[-.5+bevel,-.5],[.5-bevel,-.5],[.5,-.5+bevel],
        [.5,.5-bevel],[.5-bevel,.5],[-.5+bevel,.5],[-.5,.5-bevel],[-.5,-.5+bevel]];
      function section(rise,spread){
        return footprint.map(([u,v])=>{
          const localSide=(side+u*w*spread)*scaleFactor;
          const localFront=(front+v*d*spread)*scaleFactor;
          return [foe.x+c*localFront-s*localSide,foe.y+s*localFront+c*localSide,
            foe.elevation+launchHeight+(z+rise*height)*scaleFactor];
        });
      }
      function add(points,color){
        const depth=points.reduce((sum,[x,y,z])=>sum+x+y+.92*z,0)/points.length;
        pieces.push({depth,points:points.map(p=>sceneRenderer.project(...p)),color});
      }
      const base=section(0,.68),middle=section(.38,1),crown=section(1,.68);
      for(let i=0;i<8;i++){
        const n=(i+1)%8;
        add([base[i],base[n],middle[n],middle[i]],colors[2]);
        add([middle[i],middle[n],crown[n],crown[i]],colors[i%3===0?0:1]);
      }
      add(crown,colors[0]);
    }
    sceneRenderer.ring(foe,(small?.29:.48),'#090f1460');
    for(const side of [-1,1]){
      boulder(side*(.23+brace*.19),side*step,.018,.39,.45,.28,rock);
      boulder(side*(.48-brace*.29),.02-pose*.38+slam*.68+brace,.35+pose-slam*.22+brace*.46,.36,.33,.32,rock);
      if(!small) boulder(side*.45,-.04+slam*.21+brace*.36,.61+pose*.67-slam*.10-brace*.19,.48,.44,.38,rock);
    }
    boulder(0,slam*.13+brace*.21,.24+pose*.12-brace*.28,.89,.58,.61,rock);
    boulder(0,.11+brace*.54,.73-brace*.55,.60,.44,small?.39:.49,rock);
    if(foe.bossId==='archive-keeper'){
      boulder(-.28,-.05,1.09,.61,.41,.19,moss);
      boulder(.38,-.11,.91,.39,.34,.19,moss);
    } else if(small){
      boulder(-.11,.07,1.02,.52,.37,.14,moss);
      boulder(.27,-.06,.53,.27,.25,.13,moss);
    } else {
      boulder(-.34,-.03,.857,.28,.26,.12,['#a88a70','#866452','#624d48']);
    }
    for(const piece of pieces.sort((a,b)=>a.depth-b.depth)) sceneRenderer.polygon(piece.points,piece.color);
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
    if(c+s>-.24){
      for(const eye of [-1,1]){
        const x=foe.x+(c*(.315+brace*.54)-s*eye*.125)*scaleFactor;
        const y=foe.y+(s*(.315+brace*.54)+c*eye*.125)*scaleFactor;
        const [px,py]=sceneRenderer.project(x,y,foe.elevation+launchHeight+((small?.91:.94)-brace*.55)*scaleFactor);
        sceneRenderer.ctx.fillStyle=glow;
        sceneRenderer.ctx.fillRect(px-sceneRenderer.scale*.04,py,sceneRenderer.scale*(small?.07:.105),Math.max(1,sceneRenderer.scale*.039));
      }
    }
  }

  drawFoeTell(foe) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    if(foe.kind){
      if(foe.windup<=0) return;
      const move=enemyMoves[foe.kind];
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
    const {ctx}=r;
    const move=enemyMoves[foe.kind];
    const grasshopper=foe.kind==='stalker';
    const spider=foe.kind==='spider';
    const attacking=foe.windup>0 || foe.lunge>0;
    const charge=foe.windup>0?1-foe.windup/foe.windupLength:0;
    const flight=foe.lunge>0?1-foe.lunge/move.lunge:0;
    const lift=this.foeLift(foe);
    const landing=foe.impact>0?Math.sin(foe.impact*Math.PI/.26)*.12:0;
    const angle=attacking?foe.attackDirection:facing(foe,game.player);
    const c=Math.cos(angle),s=Math.sin(angle);
    const at=(u,v,z)=>r.project(foe.x+c*u-s*v,foe.y+s*u+c*v,foe.elevation+lift+z);
    const gait=(foe.gait||0)*2;
    const tuck=charge*charge*.22+landing;
    const body=grasshopper?.55-tuck:spider?.44-tuck*.35:.65-tuck*.29;
    const flash=foe.flash>0;
    const dark=flash?'#a38a68':grasshopper?'#343e24':spider?'#242c37':'#252b33';
    const mid=flash?'#dbc9ad':grasshopper?'#70804a':spider?'#4d6671':'#4c525d';
    const top=flash?'#fff3cf':grasshopper?'#a6ab67':spider?'#85948e':'#8c8787';
    const eye=charge>.4?'#fff0b5':grasshopper?'#e7ab5e':spider?'#d4e5ac':'#f3885c';
    const line=(points,color,width)=>{
      ctx.strokeStyle=color;
      ctx.lineWidth=Math.max(.65,r.scale*width);
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for(const point of points.slice(1)) ctx.lineTo(...point);
      ctx.stroke();
    };
    const facet=(points,color)=>r.polygon(points.map(point=>at(...point)),color);
    const leg=(side,i)=>{
      const rear=grasshopper&&i===0;
      const u=(i-(spider?1.5:1))*.25;
      const sway=Math.sin(gait+i*1.6+side*2)*(foe.step||0)*.13;
      const spread=spider?.59:rear?.46:.34;
      const start=at(u,side*.14,body+.02);
      const knee=at(u-(rear?.28:.06)+sway*.35,side*spread*.78,
        body+(rear?.26:.03)+charge*.06+(rear?-.12*flight:0));
      const foot=at(u+(i-1)*.14+sway+flight*(rear?-.25:.15),side*spread,.035+(attacking?.045:Math.max(0,sway*.38)));
      line([start,knee],dark,rear?.148:.078);
      line([start,knee],mid,rear?.077:.036);
      line([knee,foot],dark,rear?.057:.046);
      line([knee,foot],top,.015);
      line([foot,at(u+(i-1)*.14+sway+.09,side*(spread+.045),.024)],dark,.026);
    };
    ctx.save();
    ctx.lineJoin='round';
    ctx.lineCap='round';
    r.ring(foe,grasshopper?.43:.5,'#080e135d');
    const far=c>s?-1:1;
    const legs=spider?4:3;
    for(let i=0;i<legs;i++) leg(far,i);
    const tail=grasshopper?-.76:spider?-.51:-.62;
    const half=grasshopper?.23:spider?.30:.34;
    facet([[tail,0,body-.06],[-.43,-half,body],[.27,-half*.8,body+.06],
      [.48,0,body+.03],[.24,half,body-.02],[-.44,half,body-.105]],dark);
    for(const side of [-1,1]){
      facet([[tail,0,body-.06],[-.35,0,body+.29],[.21,0,body+.24],
        [.26,half*.89*side,body+.025],[-.43,half*side,body]],side===far?top:mid);
      for(let i=0;i<4;i++){
        const u=-.45+i*.14;
        line([at(u,side*.038,body+.25),at(u-.07,side*half*.72,body+.11)],
          i%2?'#191e2f80':'#e1d7ad60',.021);
      }
    }
    const head=spider?.37:.43;
    facet([[head-.20,-.13,body+.10],[head-.10,0,body+.27],[head+.13,-.11,body+.11],
      [head+.23,0,body+.035],[head+.10,.14,body+.04],[head-.17,.13,body+.11]],mid);
    for(const side of [-1,1]){
      const twitch=Math.sin(game.time*4.2+side+foe.x)*.052;
      const root=at(head+.03,side*.087,body+.16);
      const joint=at(head+.24,side*.15,body+(grasshopper?.35:.19));
      const tip=at(head+(grasshopper?.54:.35),side*(.21+twitch),body+(grasshopper?.52:spider?-.08:.13));
      line([root,joint,tip],grasshopper?top:dark,grasshopper?.018:.065);
      const [x,y]=at(head+.12,side*.102,body+.115);
      ctx.fillStyle=eye;
      ctx.beginPath();
      ctx.arc(x,y,Math.max(1.05,r.scale*.034),0,Math.PI*2);
      ctx.fill();
    }
    for(let i=legs-1;i>=0;i--) leg(-far,i);
    ctx.restore();
    if(charge>.35) r.glyph(foe.x,foe.y,foe.elevation+lift+body+.55,4,eye,Math.max(8,r.scale*.23));
  }

  foeLift(foe){
    return foe.kind==='stalker'&&foe.lunge>0?
      Math.sin(foe.lunge/enemyMoves.stalker.lunge*Math.PI)*.68:0;
  }

  drawWisp(foe) {
    const game = this.game;
    const sceneRenderer = game.sceneRenderer;
    const charge=foe.windup>0?1-foe.windup/foe.windupLength:0;
    const z=foe.elevation+.8+Math.sin(game.time*3+foe.x)*.13;
    const [x,y]=sceneRenderer.project(foe.x,foe.y,z);
    const r=sceneRenderer.scale*(.24+charge*.16);
    sceneRenderer.ring(foe,.3,'#21142669');
    for(let i=0;i<3;i++){
      const angle=i*Math.PI*2/3+game.time*(1.9+charge);
      sceneRenderer.polygon([[x,y],[x+Math.cos(angle-.6)*r,y+Math.sin(angle-.6)*r],
        [x+Math.cos(angle)*r*1.72,y+Math.sin(angle)*r*1.72],
        [x+Math.cos(angle+.45)*r,y+Math.sin(angle+.45)*r]],i%2?'#aa689984':'#ce86c19a');
    }
    sceneRenderer.ctx.fillStyle=foe.flash?'#fff5db':'#f7b3db';
    sceneRenderer.ctx.beginPath();sceneRenderer.ctx.arc(x,y,Math.max(1,r*.48),0,Math.PI*2);sceneRenderer.ctx.fill();
    const ang=foe.attackDirection||0;
    if(foe.windup>0) sceneRenderer.glyph(foe.x+Math.cos(ang)*.5,foe.y+Math.sin(ang)*.5,z,8,'#ffddde',Math.max(9,r*.83));
  }
}
