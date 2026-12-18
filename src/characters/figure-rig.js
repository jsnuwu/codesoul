import * as PIXI from 'pixi.js';

const frames=(values,key)=>values.map(value=>({duration:6,tweenEasing:0,[key]:value}));
const rig={
  version:'5.5',compatibleVersion:'5.5',frameRate:24,name:'codesoul-figures',
  armature:[{
    name:'figure',frameRate:24,type:'Armature',
    bone:[{name:'torso'},{name:'shoulders',parent:'torso'}],
    slot:[],skin:[],
    animation:[
      {name:'idle',duration:24,playTimes:0,bone:[
        {name:'torso',translateFrame:frames([0,-2,0,2],'y')},
        {name:'shoulders',rotateFrame:frames([0,2,0,-2],'rotate')}
      ]},
      {name:'walk',duration:24,playTimes:0,bone:[
        {name:'torso',translateFrame:frames([0,4,0,4],'y')},
        {name:'shoulders',rotateFrame:frames([0,6,0,-6],'rotate')}
      ]}
    ]
  }]
};

export async function buildFigureRig(){
  const previous=globalThis.PIXI;
  globalThis.PIXI=PIXI;
  try{
    const {default:dragonBones}=await import('dragonbones.js');
    const proxy={dbInit(){},dbUpdate(){},dbClear(){},hasDBEventListener:()=>false,dispatchDBEvent(){}};
    class FigureFactory extends dragonBones.BaseFactory {
      constructor(){
        super();
        this._dragonBones=new dragonBones.DragonBones(proxy);
      }

      _buildArmature({armature:data}){
        const armature=dragonBones.BaseObject.borrowObject(dragonBones.Armature);
        armature.init(data,proxy,null,this._dragonBones);
        return armature;
      }
    }
    const factory=new FigureFactory();
    factory.addDragonBonesData(new dragonBones.ObjectDataParser().parseDragonBonesData(rig,1));
    const armature=factory.buildArmature('figure');
    const steps=48;
    const samples=Object.fromEntries(['idle','walk'].map(name=>[name,Array.from({length:steps},(_,index)=>{
      armature.animation.gotoAndStopByProgress(name,index/steps);
      armature.advanceTime(0);
      return {lift:armature.getBone('torso').global.y*.013,twist:armature.getBone('shoulders').global.rotation*.65};
    })]));
    armature.dispose();
    factory.clear(true);
    return (time,speed)=>{
      const name=speed>.45?'walk':'idle';
      const phase=time*(name==='walk'?1.5:1);
      const frame=(phase-Math.floor(phase))*steps;
      const index=Math.floor(frame);
      const a=samples[name][index],b=samples[name][(index+1)%steps],t=frame-index;
      return {lift:a.lift+(b.lift-a.lift)*t,twist:a.twist+(b.twist-a.twist)*t};
    };
  }finally{
    if(previous) globalThis.PIXI=previous;
    else delete globalThis.PIXI;
  }
}
