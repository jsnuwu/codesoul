const radialCache = new Map();

// Coordinates are normalized to the outer radius so a sprite can be reused
// across camera zooms and pixel densities.
export function radialLight(stops, startX=0, startRadius=0) {
  const key = JSON.stringify([stops, startX, startRadius]);
  let sprite = radialCache.get(key);
  if (!sprite) {
    const radius = 64;
    sprite = document.createElement('canvas');
    sprite.width = sprite.height = radius * 2;
    const context = sprite.getContext('2d');
    const gradient = context.createRadialGradient(
      radius + startX*radius, radius, startRadius*radius, radius, radius, radius
    );
    for (const [position, color] of stops) gradient.addColorStop(position, color);
    context.fillStyle = gradient;
    context.fillRect(0, 0, sprite.width, sprite.height);
    radialCache.set(key, sprite);
  }
  return sprite;
}
