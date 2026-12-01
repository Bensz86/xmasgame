import Phaser from 'phaser';
import { game, itemKeys, items, obstacles, pickupPoints, speedLimitAtTier, speedProgress, speedTier, type Item, type Locale, type Obstacle } from '../config/game';
import { Runner } from '../entities/runner';
import { Scenery } from '../systems/scenery';
import { groupInterval, nextGroup } from '../systems/spawns';
import { read, save } from '../systems/storage';
import type { Sound } from '../systems/audio';

export type Mode = 'ready' | 'running' | 'paused' | 'over';
export interface RunState {
  mode: Mode;
  score: number;
  best: number;
  hp: number;
  distance: number;
  counts: Record<Item, number>;
  locale: Locale;
  record: boolean;
  tier: number;
  hasJumped: boolean;
}

type Spawn =
  | { kind: 'obstacle'; key: Obstacle; sprite: Phaser.GameObjects.Image }
  | { kind: 'item'; key: Item; sprite: Phaser.GameObjects.Image; phase: number };

const emptyCounts = () => Object.fromEntries(itemKeys.map(key => [key, 0])) as Record<Item, number>;
const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const storedBest = () => {
  const best = read('best', 0);
  return Number.isFinite(best) ? Math.max(0, best) : 0;
};

export class Run extends Phaser.Scene {
  private player!: Runner;
  private scenery!: Scenery;
  private wind?: Phaser.GameObjects.Graphics;
  private spawns: Spawn[] = [];
  private effects = new Set<Phaser.GameObjects.GameObject>();
  private state: RunState = {
    mode: 'ready', score: 0, best: storedBest(),
    hp: game.maxHp, distance: 0, counts: emptyCounts(), locale: 'hortobagy', record: false,
    tier: 0, hasJumped: false,
  };
  private distance = 0;
  private bonus = 0;
  private speed: number = game.initialSpeed;
  private invulnerable = 0;
  private timer: number = game.firstGroupDelay;
  private lastGroupX = -Infinity;
  private dust = 0;
  private first = true;

  constructor(
    private readonly report: (state: RunState) => void,
    private readonly play: (sound: Sound) => void,
  ) {
    super('run');
  }

  create() {
    this.scenery = new Scenery(this);
    this.player = new Runner(this);
    if (motion) this.wind = this.add.graphics().setDepth(19);
    this.scenery.draw(0, 0);
    this.scale.on(Phaser.Scale.Events.RESIZE, ({ width }: Phaser.Structs.Size) => {
      this.scenery.resize(width);
      this.player.resize(width);
      this.scenery.draw(this.distance, 0);
    });
    this.emit();
  }

  start() {
    if (!this.player) return;
    this.spawns.forEach(({ sprite }) => sprite.destroy());
    this.spawns = [];
    for (const object of this.effects) {
      this.tweens.killTweensOf(object);
      object.destroy();
    }
    this.effects.clear();
    this.wind?.clear();
    this.distance = this.bonus = this.invulnerable = this.dust = 0;
    this.speed = game.initialSpeed;
    this.timer = game.firstGroupDelay;
    this.lastGroupX = -Infinity;
    this.first = true;
    Object.assign(this.state, {
      mode: 'running', score: 0, hp: game.maxHp, distance: 0, counts: emptyCounts(), locale: 'hortobagy',
      record: false, tier: 0, hasJumped: false,
    });
    this.tweens.resumeAll();
    this.cameras.main.resetFX();
    this.player.reset();
    this.scenery.draw(0, 0);
    this.emit();
  }

  jump() {
    if (this.state.mode === 'running') this.player.requestJump();
  }

  togglePause() {
    if (this.state.mode === 'running') {
      this.state.mode = 'paused';
      this.wind?.clear();
      this.player.sprite.anims.pause();
      this.tweens.pauseAll();
    } else if (this.state.mode === 'paused') {
      this.state.mode = 'running';
      this.player.sprite.anims.resume();
      this.tweens.resumeAll();
    } else return;
    this.emit();
  }

  pause() {
    if (this.state.mode === 'running') this.togglePause();
  }

  update(_time: number, delta: number) {
    const dt = Math.min(delta / 1000, .04);
    if (this.state.mode === 'ready') {
      this.scenery.draw(0, dt);
      return;
    }
    if (this.state.mode !== 'running') return;
    const lastScore = this.state.score;
    const lastHp = this.state.hp;
    const lastBonus = this.bonus;
    const lastTotal = this.state.counts.spirit;
    const lastLocale = this.state.locale;
    const lastTier = this.state.tier;
    const steps = Math.max(1, Math.ceil(speedLimitAtTier(lastTier) * dt / game.maxSimulationTravel));
    for (let i = 0; i < steps && this.state.hp; i++) this.simulate(dt / steps);
    this.state.locale = this.scenery.draw(this.distance, dt);
    if (this.wind && this.state.tier >= game.windTier) this.drawWind(this.wind);
    this.state.distance = Math.floor(this.distance / game.distancePerPoint);
    this.state.score = this.state.distance + this.bonus;
    if (this.state.score > this.state.best) {
      this.state.record = true;
      this.state.best = this.state.score;
    }
    if (!this.state.hp) {
      this.state.mode = 'over';
      this.wind?.clear();
      this.persist();
      this.emit();
    } else if (lastScore !== this.state.score || lastHp !== this.state.hp || lastBonus !== this.bonus
      || lastTotal !== this.state.counts.spirit || lastLocale !== this.state.locale || lastTier !== this.state.tier) this.emit();
  }

  private simulate(dt: number) {
    const speedLimit = speedLimitAtTier(this.state.tier);
    const acceleration = this.state.tier
      ? Math.max(game.tierAcceleration, (speedLimit - speedLimitAtTier(this.state.tier - 1)) / game.tierRampTime)
      : game.acceleration;
    this.speed = Math.min(speedLimit, this.speed + acceleration * dt);
    const progress = speedProgress(this.speed);
    const step = this.speed * dt;
    this.distance += step;
    this.state.tier = speedTier(this.distance);
    this.lastGroupX -= step;
    this.invulnerable = Math.max(0, this.invulnerable - dt);
    const landed = this.player.step(dt, this.speed, this.invulnerable, () => {
      this.state.hasJumped = true;
      this.play('jump');
    });
    this.dust -= dt;
    if (motion && this.player.y === game.groundY && (this.dust < 0 || landed)) {
      this.burst(this.player.sprite.x - 10, game.groundY - 2, 0xd7e9f4, landed ? 5 : 2, true);
      this.dust = .14;
    }
    this.timer -= dt;
    if (this.timer <= 0) this.spawn();
    for (const spawn of this.spawns) {
      const { sprite } = spawn;
      sprite.x -= step;
      if (spawn.kind === 'obstacle') {
        const { width, height } = obstacles[spawn.key];
        const hitHeight = (height - game.obstacleInsetTop) * game.obstacleScale;
        if (this.state.hp && !this.invulnerable && this.player.overlaps(
          sprite.x, game.groundY - hitHeight, (width - game.obstacleInsetWidth) * game.obstacleScale, hitHeight,
        )) this.hit(progress);
      } else {
        sprite.y = game.groundY - game.pickupHeight + Math.sin(this.distance / 27 + spawn.phase) * 2;
        if (this.state.hp && this.player.overlaps(
          sprite.x, sprite.y - game.pickupHitHeight * game.itemScale / 2,
          game.pickupHitWidth * game.itemScale, game.pickupHitHeight * game.itemScale,
        )) {
          this.collect(spawn.key, sprite.x, sprite.y);
          sprite.setActive(false);
        }
      }
      if (sprite.x < -40) sprite.setActive(false);
    }
    this.spawns = this.spawns.filter(({ sprite }) => {
      if (!sprite.active) sprite.destroy();
      return sprite.active;
    });

  }

  persist() {
    if (this.state.best > storedBest()) save('best', this.state.best);
  }

  private drawWind(wind: Phaser.GameObjects.Graphics) {
    wind.clear();
    const x = this.player.sprite.x;
    const y = this.player.y;
    for (let lane = 0; lane < 7; lane++) {
      const phase = ((this.distance + lane * 19) % 87) / 87;
      const tip = Math.round(x + 4 - phase * 54 - (lane % 3) * 3);
      const length = Math.round(9 + phase * 24);
      const alpha = Math.sin(Math.PI * phase) * .64;
      const height = y - 10 - lane * 7;
      wind.fillStyle(lane % 3 ? 0xbaf5ff : 0x94eccd, alpha * .5);
      wind.fillRect(tip - length, height, length, 2);
      wind.fillStyle(0xedfeff, alpha);
      wind.fillRect(tip - Math.round(length * .62), height, Math.round(length * .62), 1);
    }
  }

  private spawn() {
    const group = nextGroup(this.first, this.speed);
    const interval = groupInterval(this.speed);
    const x = Math.max(this.scale.width + game.spawnLead, this.lastGroupX + this.speed * interval.min);
    const tailOffset = group.obstacles.at(-1)?.offset ?? 0;
    if (group.obstacles.length) this.lastGroupX = x + tailOffset;
    for (const obstacle of group.obstacles) this.addObstacle(obstacle.key, x + obstacle.offset);
    if (group.item) this.spawns.push({
      key: group.item, kind: 'item', phase: Math.random() * Math.PI * 2,
      sprite: this.add.image(x + game.pickupOffset + tailOffset / 2, game.groundY - game.pickupHeight, group.item).setScale(game.itemScale).setDepth(18),
    });
    this.first = false;
    this.timer += interval.next + tailOffset / this.speed;
  }

  private addObstacle(key: Obstacle, x: number) {
    this.spawns.push({
      key, kind: 'obstacle',
      sprite: this.add.image(x, game.groundY, key).setOrigin(.5, 1).setScale(game.obstacleScale).setDepth(17),
    });
  }

  private hit(progress: number) {
    this.state.hp--;
    this.invulnerable = game.invulnerability + (game.fastInvulnerability - game.invulnerability) * progress;
    this.player.hurt();
    this.play('hurt');
    if (motion) {
      this.cameras.main.shake(120, .006, true);
      this.cameras.main.flash(130, 180, 51, 79, true);
    }
    this.burst(this.player.sprite.x, this.player.y - 22, 0xff8595, 10);
  }

  private collect(key: Item, x: number, y: number) {
    const item = items[key];
    const points = pickupPoints(key, this.speed);
    this.state.counts[key]++;
    this.bonus += points;
    const heals = key === 'spirit' && this.state.hp < game.maxHp;
    if (heals) this.state.hp++;
    this.play(heals ? 'heal' : key);
    this.burst(x, y, item.color, 12);
    const label = key === 'spirit' ? (heals ? '+1 HP' : 'MAX HP') : '+' + points;
    const popup = this.add.text(x + 30, y - 29, label, {
      fontFamily: 'monospace', fontStyle: 'bold', fontSize: '13px', color: '#' + item.color.toString(16),
      stroke: '#172039', strokeThickness: 3,
    }).setOrigin(.5).setDepth(32);
    this.fade(popup, { y: popup.y - (motion ? 22 : 0), duration: 650 });
    if (heals) this.burst(this.player.sprite.x, this.player.y - 18, item.color, 13);
  }

  private burst(x: number, y: number, color: number, count: number, ground = false) {
    if (!motion) return;
    for (let i = 0; i < count; i++) {
      const size = i % 4 === 0 ? 3 : 2;
      const dot = this.add.rectangle(x, y, size, size, color, .86).setDepth(25);
      this.fade(dot, {
        x: x + (ground ? -3 - Math.random() * 17 : (Math.random() - .5) * 54),
        y: y - 4 - Math.random() * (ground ? 8 : 22),
        duration: ground ? 240 : 380 + Math.random() * 220,
      });
    }
  }

  private fade(object: Phaser.GameObjects.GameObject, tween: { x?: number; y: number; duration: number }) {
    this.effects.add(object);
    this.tweens.add({
      targets: object, ...tween, alpha: 0, ease: 'Quad.easeOut',
      onComplete: () => { this.effects.delete(object); object.destroy(); },
    });
  }

  private emit() {
    this.report(this.state);
  }
}
