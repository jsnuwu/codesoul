import lottie from 'lottie-web/build/player/lottie_light';

const key=(t,s)=>({t,s,i:{x:[.58],y:[1]},o:{x:[.42],y:[0]}});
const data={
  v:'5.12.0',fr:30,ip:0,op:21,w:64,h:64,nm:'Fundring',ddd:0,assets:[],
  layers:[{
    ty:4,nm:'Ring',ip:0,op:21,st:0,sr:1,
    ks:{o:{a:1,k:[key(0,[0]),key(5,[88]),key(20,[0])]},r:{a:0,k:0},
      p:{a:0,k:[32,32,0]},a:{a:0,k:[0,0,0]},s:{a:1,k:[key(0,[38,38,100]),key(20,[140,140,100])]}},
    shapes:[{ty:'el',p:{a:0,k:[0,0]},s:{a:0,k:[37,37]}},
      {ty:'st',c:{a:0,k:[1,.79,.37,1]},o:{a:0,k:100},w:{a:0,k:2.4},lc:2,lj:2}]
  }]
};

export function mountLootMotion(preview){
  const ring=document.createElement('span');
  ring.className='loot-motion';
  ring.setAttribute('aria-hidden','true');
  preview.after(ring);
  return lottie.loadAnimation({container:ring,renderer:'svg',loop:false,autoplay:true,animationData:data});
}
