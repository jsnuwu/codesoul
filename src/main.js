import { Game } from "./game.js";
import { runPlaytestFrame } from "./playtest-runner.js";

const query=new URLSearchParams(location.search);
const frameToken=window.parent!==window && query.get('playtest-frame');
const frameStorage=frameToken?new Map():null;
const storage=frameStorage?{getItem:key=>frameStorage.get(key)??null,setItem:(key,value)=>frameStorage.set(key,value)}:undefined;
if(frameToken) document.body.dataset.playtestFrame='';
const game = new Game(document.querySelector("canvas"),{storage});
game.start({schedule:!frameToken});
if(frameToken) runPlaytestFrame(game,frameToken,query.get('playtest-mode')==='explore'?'explore':'campaign');
