import { itemKeys, locales, obstacleKeys } from './game';

export const assetRoot = `${import.meta.env.BASE_URL}assets/`;
export const backgroundLayers = {
  sky: { width: 640, height: 196, speed: 0.05 },
  far: { width: 640, height: 136, speed: 0.16 },
  near: { width: 640, height: 111, speed: 0.32 },
  ground: { width: 128, height: 36, speed: 1 },
} as const;
export type Layer = keyof typeof backgroundLayers;
export const layerKeys = Object.keys(backgroundLayers) as Layer[];

export const spriteAssets = {
  runner: { file: 'sprites/runner.png', width: 48, height: 56, frames: 14 },
  ...Object.fromEntries(itemKeys.map(key => [key, { file: `sprites/${key}.png`, width: 24, height: 24, frames: 1 }])),
  ...Object.fromEntries(obstacleKeys.map(key => [key, { file: `sprites/${key}.png`, width: 64, height: 40, frames: 1 }])),
};

export const animations = {
  idle: { start: 0, end: 3, rate: 4, repeat: -1 },
  run: { start: 4, end: 9, rate: 12, repeat: -1 },
  jump: { start: 10, end: 11, rate: 6, repeat: 0 },
  hurt: { start: 12, end: 13, rate: 9, repeat: 0 },
} as const;

export const assetManifest = [
  ...Object.entries(spriteAssets).map(([key, spec]) => ({ key, ...spec })),
  ...locales.flatMap(locale => layerKeys.map(layer => ({
    key: `${locale}-${layer}`,
    file: `backgrounds/${locale}-${layer}.png`,
    ...backgroundLayers[layer],
    frames: 1,
  }))),
];

export const soundFiles = Object.fromEntries(
  ['jump', 'hurt', 'heal', 'beer', 'bober', 'snack', 'spirit'].map(key => [key, `sfx/${key}.ogg`]),
);
