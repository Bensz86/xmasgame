import Phaser from 'phaser';
import { animations } from '../config/assets';
import { game, jumpRate } from '../config/game';

export class Runner {
  readonly sprite: Phaser.GameObjects.Sprite;
  y: number = game.groundY;
  private velocity = 0;
  private buffered = 0;
  private hurtTime = 0;
  private pose: keyof typeof animations = 'idle';

  constructor(scene: Phaser.Scene) {
    for (const [key, spec] of Object.entries(animations)) {
      if (!scene.anims.exists(key)) scene.anims.create({
        key, frames: scene.anims.generateFrameNumbers('runner', { start: spec.start, end: spec.end }),
        frameRate: spec.rate, repeat: spec.repeat,
      });
    }
    this.sprite = scene.add.sprite(game.playerX, game.groundY, 'runner').setOrigin(.5, .98).setScale(game.runnerScale).setDepth(20);
    this.resize(scene.scale.width);
    this.reset();
  }

  reset() {
    this.y = game.groundY;
    this.velocity = this.buffered = this.hurtTime = 0;
    this.sprite.setY(this.y).setAlpha(1);
    this.pose = 'idle';
    this.sprite.anims.resume();
    this.sprite.play(this.pose);
  }

  resize(width: number) {
    this.sprite.x = width < game.compactWidth ? game.compactPlayerX : game.playerX;
  }

  requestJump() {
    this.buffered = game.jumpBuffer;
  }

  hurt() {
    this.hurtTime = game.hurtDuration;
    this.pose = 'hurt';
    this.sprite.play('hurt');
  }

  step(dt: number, speed: number, invulnerable: number, jump: () => void) {
    const y = this.y;
    if (this.buffered > 0 && this.y >= game.groundY) {
      this.velocity = -game.jumpSpeed;
      this.buffered = 0;
      jump();
    }
    this.buffered = Math.max(0, this.buffered - dt);
    this.hurtTime = Math.max(0, this.hurtTime - dt);
    if (this.velocity !== 0 || this.y < game.groundY) {
      const airborneStep = dt * jumpRate(speed);
      this.y = Math.min(game.groundY, this.y + this.velocity * airborneStep + .5 * game.gravity * airborneStep ** 2);
      this.velocity = this.y >= game.groundY ? 0 : this.velocity + game.gravity * airborneStep;
    }
    this.sprite.y = Math.round(this.y);
    this.sprite.alpha = invulnerable > 0 && Math.floor(invulnerable * 16) % 2 ? .4 : 1;
    const pose = this.y < game.groundY ? 'jump' : 'run';
    if (this.hurtTime === 0 && this.pose !== pose) {
      this.pose = pose;
      this.sprite.play(pose);
    }
    return y < game.groundY && this.y === game.groundY;
  }

  overlaps(x: number, top: number, width: number, height: number) {
    return Math.abs(x - this.sprite.x) < (width + game.playerWidth) / 2
      && this.y > top && this.y - game.playerHeight < top + height;
  }
}
