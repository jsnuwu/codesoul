import '@fontsource-variable/jetbrains-mono';
import { loadGlyphFont } from "../rendering/glyphs.js";
import { useFigureRig } from "../characters/characters.js";
import { Game } from "./game.js";
import { runPlaytestFrame } from '../playtest/playtest-runner.js';

const query=new URLSearchParams(location.search);
const frameToken=window.parent!==window && query.get('playtest-frame');
const frameStorage=frameToken?new Map():null;
const storage=frameStorage?{getItem:key=>frameStorage.get(key)??null,setItem:(key,value)=>frameStorage.set(key,value)}:undefined;
if(frameToken) document.body.dataset.playtestFrame='';
const game=new Game(document.querySelector('canvas'),{storage});
game.start({schedule:!frameToken});
loadGlyphFont().catch(()=>{});
let storedRenderer=null;
try{storedRenderer=localStorage.getItem('codesoul-renderer');}catch{}
if(!frameToken && (query.get('renderer')==='webgl' || storedRenderer==='webgl')) game.sceneRenderer.enablePixi();
if(frameToken) runPlaytestFrame(game,frameToken,query.get('playtest-mode')==='explore'?'explore':'campaign');

if(!frameToken) window.addEventListener('pointerdown',()=>{
  import('../audio/spatial-audio.js').then(({attachSpatialAudio})=>attachSpatialAudio(game.audio)).catch(()=>{});
},{once:true});

if(!frameToken && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  if(matchMedia('(pointer: fine)').matches)
    import('../rendering/pixi-effects.js').then(({createPixiEffects})=>{
      game.sceneRenderer.gpuEffects=createPixiEffects();
    }).catch(()=>{});
  import('../characters/figure-rig.js').then(({buildFigureRig})=>buildFigureRig()).then(useFigureRig).catch(()=>{});
  game.loadColossusCore=()=>{
    game.loadColossusCore=null;
    import('../enemies/bosses/colossus-core.js').then(({createColossusCore})=>{
      game.colossusCore=createColossusCore();
    }).catch(()=>{});
  };
  import('../ui/menu-motion.js').then(({attachMenuMotion})=>attachMenuMotion(game.ui)).catch(()=>{});
}
