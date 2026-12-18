import { Howl } from 'howler';
import pulseUrl from '../../assets/boss-pulse.wav?url';
import sluiceUrl from '../../assets/sluice-rumble.wav?url';

export function attachSpatialAudio(audio){
  const pulse=new Howl({src:[pulseUrl],loop:true,volume:0,preload:true});
  const sluice=new Howl({src:[sluiceUrl],pool:4});
  let id=null,previous=0;
  audio.spatial={
    update(){
      const {game}=audio;
      const {master,music}=game.profile.audio;
      const volume=game.active && !game.world.arrivalFocus() && game.combat.eyeFinale.stage!=='rise' &&
        (game.world.arenaFight || game.world.openFight) && !game.ui.menuType && !document.hidden?
        master*music*.34/10000:0;
      if(volume>0 && id===null) id=pulse.play();
      if(id!==null && volume!==previous) pulse.fade(previous,volume,380,id);
      previous=volume;
    },
    effect(name,level,pan){
      if(name!=='sluiceRattle') return;
      const {master,effects}=audio.game.profile.audio;
      const sound=sluice.play();
      sluice.volume(master*effects*.55*level/10000,sound);
      sluice.stereo(pan,sound);
    }
  };
}
