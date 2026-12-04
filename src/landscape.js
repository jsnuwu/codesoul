export const hillside = {x:-4.7,y:-4.65,rx:2.22,ry:1.98,height:1.42};

export function hillRadius(angle){
  return 1+.08*Math.sin(angle*3+.4)+.065*Math.cos(angle*5);
}
