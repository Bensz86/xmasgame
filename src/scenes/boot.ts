import Phaser from 'phaser';
import { assetManifest, assetRoot } from '../config/assets';

export class Boot extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload() {
    for (const spec of assetManifest) {
      if (spec.frames === 1) this.load.image(spec.key, assetRoot + spec.file);
      else this.load.spritesheet(spec.key, assetRoot + spec.file, { frameWidth: spec.width, frameHeight: spec.height });
    }
  }

  create() {
    this.scene.start('run');
  }
}
