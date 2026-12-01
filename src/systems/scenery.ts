import Phaser from 'phaser';
import { backgroundLayers, layerKeys } from '../config/assets';
import { game, locales } from '../config/game';

export class Scenery {
  private readonly sets: Phaser.GameObjects.TileSprite[][];
  private readonly snow: Phaser.GameObjects.Graphics;
  private readonly flakes = Array.from({ length: 60 }, () => ({
    x: Math.random(), y: Math.random(), speed: 6 + Math.random() * 13, size: Math.random() < .15 ? 2 : 1,
  }));
  private elapsed = 0;

  constructor(private readonly scene: Phaser.Scene) {
    this.sets = locales.map(locale => layerKeys.map((layer, index) => {
      const { height } = backgroundLayers[layer];
      const y = layer === 'ground' ? game.groundY : game.groundY - height;
      return scene.add.tileSprite(0, y, scene.scale.width, height, locale + '-' + layer)
        .setOrigin(0).setVisible(false).setDepth(index * 3);
    }));
    this.snow = scene.add.graphics().setDepth(30);
  }

  resize(width: number) {
    for (const layers of this.sets) for (const sprite of layers) sprite.setSize(width, sprite.height);
  }

  draw(distance: number, dt: number) {
    this.elapsed += dt;
    const line = Math.floor(distance / game.localeDistance);
    const current = line % locales.length;
    const next = (current + 1) % locales.length;
    const remaining = game.localeDistance - distance % game.localeDistance;
    const fade = Phaser.Math.Clamp(1 - remaining / game.localeFadeDistance, 0, 1);
    for (let i = 0; i < this.sets.length; i++) {
      const visible = i === current || (i === next && fade > 0);
      this.sets[i].forEach((sprite, index) => {
        sprite.setVisible(visible);
        if (!visible) return;
        const layer = layerKeys[index];
        const compact = this.scene.scale.width < game.compactWidth;
        const offset = compact ? (layer === 'sky' ? 270 : layer === 'near' ? 49 : 0) : 0;
        sprite.tilePositionX = Math.floor(distance * backgroundLayers[layer].speed) + offset;
        const opaque = layer === 'sky' || layer === 'ground';
        const alpha = i === current ? (opaque ? 1 : 1 - fade) : fade;
        sprite.setAlpha(alpha).setDepth(index * 3 + (i === next ? 1 : 0));
      });
    }
    const width = this.scene.scale.width;
    this.snow.clear();
    for (const flake of this.flakes) {
      const x = ((flake.x * width - this.elapsed * flake.speed * .34 + Math.sin(this.elapsed + flake.y * 10) * 3) % width + width) % width;
      const y = (flake.y * (game.groundY + 9) + this.elapsed * flake.speed) % (game.groundY + 9);
      this.snow.fillStyle(0xdcecff, flake.size === 1 ? .35 : .65);
      this.snow.fillRect(Math.floor(x), Math.floor(y), flake.size, 1);
    }
    return locales[fade >= .5 ? next : current];
  }
}
