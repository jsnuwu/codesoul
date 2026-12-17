import { Application, Container, Matrix, Sprite, Texture } from 'pixi.js';

export class PixiScene {
  constructor(canvas, raster, onLoss) {
    const view = document.createElement('canvas');
    const context = view.getContext('webgl2', { alpha: true, antialias: false }) ??
      view.getContext('webgl', { alpha: true, antialias: false });
    if (!context) throw new Error('WebGL ist nicht verfügbar.');

    this.app = new Application({
      view, context, autoStart: false, sharedTicker: false, antialias: false,
      width: 1, height: 1, backgroundAlpha: 0
    });
    this.app.stop();
    this.view = view;
    this.layers = Object.fromEntries(['terrain', 'carpet', 'shadows', 'world', 'glyphs'].map(name => [name, new Container()]));
    this.app.stage.addChild(...Object.values(this.layers));
    this.sources = new Map();
    view.className = 'pixi-scene';
    view.setAttribute('aria-hidden', 'true');
    view.hidden = true;
    view.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      onLoss();
    });
    this.sky = document.createElement('canvas');
    this.sky.className = 'pixi-sky';
    this.sky.setAttribute('aria-hidden', 'true');
    this.sky.hidden = true;
    this.skyContext = this.sky.getContext('2d', { alpha: false });
    this.raster = raster;
    raster.className = 'pixi-foreground';
    raster.setAttribute('aria-hidden', 'true');
    raster.hidden = true;
    canvas.before(this.sky, view, raster);
  }

  update(name, canvas, x, y, width, height, refresh = true) {
    let source = this.sources.get(name);
    if (!source || source.canvas !== canvas) {
      if (source) this.release(source);
      const sprite = new Sprite(Texture.from(canvas));
      this.layers[name].addChild(sprite);
      source = { canvas, sprite };
      this.sources.set(name, source);
    }
    const { sprite } = source;
    if (refresh) sprite.texture.update();
    sprite.position.set(x, y);
    sprite.width = width;
    sprite.height = height;
    return sprite;
  }

  skyLayer(width, height, ratio) {
    if (this.sky.width !== width || this.sky.height !== height) {
      this.sky.width = width;
      this.sky.height = height;
    }
    this.skyContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    return this.skyContext;
  }

  drawGround(name, source, matrix, x, y, width, height, ratio, revision) {
    const refresh = this.sources.get(name)?.revision !== revision;
    const sprite = this.update(name, source, 0, 0, source.width, source.height, refresh);
    const [a,b,c,d,tx,ty] = matrix;
    const sx = width / source.width * ratio, sy = height / source.height * ratio;
    sprite.transform.setFromMatrix(new Matrix(a*sx,b*sx,c*sy,d*sy,
      (tx+a*x+c*y)*ratio,(ty+b*x+d*y)*ratio));
    this.sources.get(name).revision = revision;
    this.layers[name].visible = true;
  }

  drawShadows(ground, ratio) {
    const layer = this.layers.shadows;
    const shadows = ground?.shadows;
    layer.visible = Boolean(shadows?.length);
    if (!layer.visible) return;
    this.shadowTexture ??= Texture.from(ground.shadowCanvas);
    while (layer.children.length < shadows.length) layer.addChild(new Sprite(this.shadowTexture));
    for (const [index, sprite] of layer.children.entries()) {
      sprite.visible = index < shadows.length;
      if (!sprite.visible) continue;
      const [x,y,width,height,alpha] = shadows[index];
      sprite.position.set(x*ratio,y*ratio);
      sprite.width = width*ratio;
      sprite.height = height*ratio;
      sprite.alpha = alpha;
    }
  }

  hide() {
    this.view.hidden = true;
    this.sky.hidden = true;
    this.raster.hidden = true;
  }

  draw(scene, glyph, ratio, ground) {
    if (this.app.renderer.gl.isContextLost()) return false;
    const { width, height } = scene;
    if (this.view.width !== width || this.view.height !== height) this.app.renderer.resize(width, height);
    for (const name of ['terrain', 'carpet']) {
      const tile = ground?.[name];
      this.layers[name].visible = Boolean(tile);
      if (tile) this.drawGround(name, ...tile, ratio, ground[name + 'Revision']);
    }
    this.drawShadows(ground, ratio);
    // The browser composites the existing foreground canvas over the ground
    // pass. This avoids uploading the entire viewport just to display it.
    this.layers.world.visible = !ground;
    if (!ground) this.update('world', scene, 0, 0, width, height);
    this.layers.glyphs.visible = Boolean(glyph);
    if (glyph) {
      const { canvas, x, y, width, height, revision } = glyph;
      this.update('glyphs', canvas, x * ratio, y * ratio, width * ratio, height * ratio,
        this.glyphRevision !== revision);
      this.glyphRevision = revision;
    }
    this.app.render();
    this.sky.hidden = !ground;
    this.raster.hidden = !ground;
    this.view.hidden = false;
    return true;
  }

  release({ sprite }) {
    sprite.destroy({ texture: true, baseTexture: true });
  }

  destroy() {
    this.hide();
    this.sky.remove();
    this.raster.remove();
    for (const source of this.sources.values()) this.release(source);
    this.sources.clear();
    this.app.destroy(true, { children: true });
    this.shadowTexture?.destroy(true);
  }
}
