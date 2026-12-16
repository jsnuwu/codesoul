import { Application, Container, Sprite, Texture } from 'pixi.js';

export class PixiScene {
  constructor(canvas, onLoss) {
    const view = document.createElement('canvas');
    const context = view.getContext('webgl2', { alpha: false, antialias: false }) ??
      view.getContext('webgl', { alpha: false, antialias: false });
    if (!context) throw new Error('WebGL ist nicht verfügbar.');

    this.app = new Application({
      view, context, autoStart: false, sharedTicker: false, antialias: false,
      width: 1, height: 1, backgroundAlpha: 1
    });
    this.app.stop();
    this.view = view;
    this.layers = Object.fromEntries(['world', 'glyphs'].map(name => [name, new Container()]));
    this.app.stage.addChild(...Object.values(this.layers));
    this.sources = new Map();
    view.className = 'pixi-scene';
    view.setAttribute('aria-hidden', 'true');
    view.hidden = true;
    view.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      onLoss();
    });
    canvas.before(view);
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

  draw(scene, glyph, ratio) {
    if (this.app.renderer.gl.isContextLost()) return false;
    const { width, height } = scene;
    if (this.view.width !== width || this.view.height !== height) this.app.renderer.resize(width, height);
    this.update('world', scene, 0, 0, width, height);
    this.layers.glyphs.visible = Boolean(glyph);
    if (glyph) {
      const { canvas, x, y, width, height, revision } = glyph;
      this.update('glyphs', canvas, x * ratio, y * ratio, width * ratio, height * ratio,
        this.glyphRevision !== revision);
      this.glyphRevision = revision;
    }
    this.app.render();
    this.view.hidden = false;
    return true;
  }

  release({ sprite }) {
    sprite.destroy({ texture: true, baseTexture: true });
  }

  destroy() {
    this.view.hidden = true;
    for (const source of this.sources.values()) this.release(source);
    this.sources.clear();
    this.app.destroy(true, { children: true });
  }
}
