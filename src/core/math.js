export const clamp = (v, min, max) => Math.max(min, Math.min(v, max));
export const facing = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
export const angleDelta = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));