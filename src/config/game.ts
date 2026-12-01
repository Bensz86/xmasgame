const firstSpeedLimit = 225;
const speedStepMultiplier = 1.15;
const regionsBetweenSteps = [
  3, 3,       // Until the displayed level reaches 3.
  2, 2, 2,    // Until the displayed level reaches 6.
  1, 1, 1, 1, 1, 1, 1, 1, 1, // The remaining steps to level 15.
];
let totalRegions = 0;
const speedThresholds = regionsBetweenSteps.map(regions => totalRegions += regions);
const difficultySpeed = firstSpeedLimit * speedStepMultiplier ** 6;
const expertStartSpeed = firstSpeedLimit * speedStepMultiplier ** 9;

export const game = {
  height: 232,
  groundY: 196,
  playerX: 65,
  compactPlayerX: 32,
  compactWidth: 350,
  playerWidth: 20,
  playerHeight: 41,
  runnerScale: 1.23,
  obstacleScale: 1.22,
  itemScale: 1.18,
  gravity: 735,
  jumpSpeed: 337,
  jumpBuffer: 0.1,
  maxHp: 3,
  invulnerability: 1.25,
  hurtDuration: 0.23,
  initialSpeed: 125,
  firstSpeedLimit,
  speedCeiling: firstSpeedLimit * speedStepMultiplier ** speedThresholds.length,
  tierAcceleration: 50,
  tierRampTime: 1.25,
  maxSimulationTravel: 20,
  windTier: 4,
  fastSpawnDelay: [0.96, 1.42],
  expertSpawnDelay: [0.78, 1.07],
  expertJumpRate: 1.3,
  fastInvulnerability: 0.68,
  fastPickupOnlyChance: 0.09,
  fastHealChance: 0.045,
  extraObstacleChance: 0.60,
  thirdObstacleChance: 0.55,
  clusterGap: [7, 27],
  clusterTimingMargin: 0.12,
  restChance: 0.22,
  restDelay: [1.95, 2.75],
  expertRestDelay: [1.26, 1.84],
  expertRestChance: 0.12,
  emptySlotChance: 0.28,
  acceleration: 3.2,
  firstGroupDelay: 1.05,
  spawnLead: 26,
  spawnDelay: [1.32, 1.88],
  obstacleInsetWidth: 7,
  obstacleInsetTop: 5,
  pickupChance: 0.79,
  pickupOnlyChance: 0.23,
  healChance: 0.13,
  pickupOffset: 3,
  pickupHeight: 75,
  pickupHitWidth: 18,
  pickupHitHeight: 16,
  maxPickupMultiplier: 3,
  distancePerPoint: 9,
  localeDistance: 2600,
  localeFadeDistance: 360,
} as const;

export const items = {
  beer: { title: 'Búzasör', score: 100, color: 0xffc76a },
  bober: { title: 'Hód (Bober)', score: 150, color: 0xffa574 },
  snack: { title: 'Diákcsemege', score: 75, color: 0xe9a4ff },
  spirit: { title: 'HáziPálinka', score: 0, color: 0x7dffd3 },
} as const;

export type Item = keyof typeof items;
export const itemKeys = Object.keys(items) as Item[];
export const obstacles = {
  alarm: { title: '7:00 AM', width: 31, height: 29 },
  mail: { title: 'E-mail', width: 32, height: 28 },
  deadline: { title: 'DEADLINE', width: 40, height: 33 },
  office: { title: 'Kormányablak', width: 39, height: 34 },
  police: { title: 'Trafipax', width: 47, height: 30 },
  factory: { title: 'Akkumulátorgyár', width: 38, height: 37 },
  coal: { title: 'Szén', width: 36, height: 23 },
  switch: { title: 'Virgács', width: 28, height: 37 },
} as const;

export type Obstacle = keyof typeof obstacles;
export const obstacleKeys = Object.keys(obstacles) as Obstacle[];
export const locales = ['hortobagy', 'bekescsaba', 'napoly', 'eszakisark', 'cinqueterre', 'debrecen', 'toszkana', 'szentpetervar'] as const;
export type Locale = typeof locales[number];
export const localeNames: Record<Locale, string> = {
  hortobagy: 'Hortobágy',
  bekescsaba: 'Békéscsaba',
  napoly: 'Nápoly',
  eszakisark: 'Északi-sark',
  cinqueterre: 'Cinque Terre',
  debrecen: 'Debrecen',
  toszkana: 'Toszkána',
  szentpetervar: 'Szentpétervár',
};

export function speedTier(distance: number) {
  const regions = Math.floor(distance / game.localeDistance);
  const next = speedThresholds.findIndex(threshold => regions < threshold);
  return next < 0 ? speedThresholds.length : next;
}

export function speedLimitAtTier(tier: number) {
  return game.firstSpeedLimit * speedStepMultiplier ** tier;
}

export function speedProgress(speed: number) {
  return Math.max(0, Math.min(1, (speed - game.initialSpeed) / (difficultySpeed - game.initialSpeed)));
}

export function expertSpeedProgress(speed: number) {
  return Math.max(0, Math.min(1, (speed - expertStartSpeed) / (game.speedCeiling - expertStartSpeed)));
}

export function jumpRate(speed: number) {
  return 1 + (game.expertJumpRate - 1) * expertSpeedProgress(speed);
}

export function pickupPoints(item: Item, speed: number) {
  const multiplier = 1 + (game.maxPickupMultiplier - 1) * speedProgress(speed);
  return Math.round(items[item].score * multiplier);
}
