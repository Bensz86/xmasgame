import { expertSpeedProgress, game, itemKeys, jumpRate, obstacleKeys, obstacles, speedProgress, type Item, type Obstacle } from '../config/game';

export interface Group {
  obstacles: { key: Obstacle; offset: number }[];
  item?: Item;
}

const blend = (from: number, to: number, progress: number) => from + (to - from) * progress;
const shortObstacles = ['coal', 'mail', 'alarm'] as const;

export function nextGroup(first: boolean, speed: number, random = Math.random): Group {
  if (first) return { obstacles: [{ key: 'alarm', offset: 0 }], item: 'beer' };
  const progress = speedProgress(speed);
  const group: Group = { obstacles: [] };
  if (random() < blend(game.pickupOnlyChance, game.fastPickupOnlyChance, progress)) {
    if (random() > 1 - game.emptySlotChance) return group;
  } else {
    const key = obstacleKeys[Math.floor(random() * obstacleKeys.length)];
    group.obstacles.push({ key, offset: 0 });
    if (random() < game.extraObstacleChance * progress) {
      const count = random() < game.thirdObstacleChance * progress ? 3 : 2;
      const firstKey = shortObstacles[Math.floor(random() * shortObstacles.length)];
      const cluster: Group['obstacles'] = [{ key: firstKey, offset: 0 }];
      let tallest: number = obstacles[firstKey].height;
      while (cluster.length < count) {
        const previous = cluster[cluster.length - 1];
        const key = shortObstacles[Math.floor(random() * shortObstacles.length)];
        const [minGap, maxGap] = game.clusterGap;
        const width = (obstacles[previous.key].width + obstacles[key].width) * game.obstacleScale / 2;
        const offset = previous.offset + width + blend(minGap, maxGap, random());
        tallest = Math.max(tallest, obstacles[key].height);
        const hitHeight = (tallest - game.obstacleInsetTop) * game.obstacleScale;
        const span = offset + game.playerWidth
          + ((obstacles[firstKey].width + obstacles[key].width) / 2 - game.obstacleInsetWidth) * game.obstacleScale;
        const airtime = 2 * Math.sqrt(game.jumpSpeed ** 2 - 2 * game.gravity * hitHeight) / (game.gravity * jumpRate(speed));
        if (span > speed * (airtime - game.clusterTimingMargin)) break;
        cluster.push({ key, offset });
      }
      if (cluster.length > 1) group.obstacles = cluster;
    }
  }
  if (!group.obstacles.length || random() < game.pickupChance) {
    group.item = random() < blend(game.healChance, game.fastHealChance, progress)
      ? 'spirit' : itemKeys[Math.floor(random() * (itemKeys.length - 1))];
  }
  return group;
}

export function groupInterval(speed: number, random = Math.random) {
  const progress = speedProgress(speed);
  const expert = expertSpeedProgress(speed);
  const min = blend(blend(game.spawnDelay[0], game.fastSpawnDelay[0], progress), game.expertSpawnDelay[0], expert);
  const max = blend(blend(game.spawnDelay[1], game.fastSpawnDelay[1], progress), game.expertSpawnDelay[1], expert);
  const restMin = blend(game.restDelay[0], game.expertRestDelay[0], expert);
  const restMax = blend(game.restDelay[1], game.expertRestDelay[1], expert);
  const restChance = blend(game.restChance, game.expertRestChance, expert);
  const next = random() > 1 - restChance ? blend(restMin, restMax, random()) : blend(min, max, random());
  return { min, next };
}
