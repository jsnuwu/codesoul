import { gsap } from 'gsap';

export function attachMenuMotion(ui){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const panel=ui.menu.querySelector('.menu-panel')??ui.menuContent;
  const observer=new MutationObserver(()=>{
    if(ui.menu.hidden || reduced.matches){
      gsap.killTweensOf(panel);
      gsap.set(panel,{clearProps:'transform,opacity'});
      return;
    }
    gsap.fromTo(panel,{opacity:.78,y:7},{opacity:1,y:0,duration:.19,
      ease:'power2.out',overwrite:true,clearProps:'transform,opacity'});
  });
  observer.observe(ui.menu,{attributes:true,attributeFilter:['hidden']});
  let animation,loading=false;
  const lootObserver=new MutationObserver(()=>{
    if(ui.findPreview.hidden || reduced.matches || animation || loading) return;
    loading=true;
    import('./loot-motion.js').then(({mountLootMotion})=>{
      animation=mountLootMotion(ui.findPreview);
    }).catch(()=>{}).finally(()=>{loading=false;});
  });
  lootObserver.observe(ui.findPreview,{attributes:true,attributeFilter:['hidden']});
  lootObserver.observe(ui.findPreview,{childList:true});
  const replay=new MutationObserver(()=>{
    if(ui.findPreview.hidden || reduced.matches){animation?.stop();return;}
    animation?.goToAndPlay(0,true);
  });
  replay.observe(ui.findPreview,{attributes:true,attributeFilter:['hidden']});
}
