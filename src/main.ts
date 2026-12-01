import Phaser from 'phaser';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import './style.css';
import { assetRoot } from './config/assets';
import { game as settings } from './config/game';
import { Boot } from './scenes/boot';
import { Run } from './scenes/run';
import { AudioDesk } from './systems/audio';
import { Dashboard, type Content } from './ui/dashboard';

const root = document.querySelector<HTMLElement>('#app')!;

async function start() {
  const response = await fetch(assetRoot + 'content.json');
  if (!response.ok) throw new Error('A tartalom nem tölthető be.');
  const content: Content = await response.json();
  const ui = new Dashboard(root, content);
  const audio = new AudioDesk(content.tracks, content.sounds ?? [], () => ui.updateAudio());
  const run = new Run(state => ui.report(state), key => audio.effect(key));
  ui.connect(run, audio);
  const parent = ui.gameElement;
  const nativeWidth = () => Math.max(168, Math.round(settings.height * parent.clientWidth / Math.max(1, parent.clientHeight)));
  const instance = new Phaser.Game({
    type: Phaser.CANVAS, parent, width: nativeWidth(), height: settings.height,
    pixelArt: true, antialias: false, roundPixels: true, backgroundColor: '#192a50',
    audio: { noAudio: true },
    scale: { mode: Phaser.Scale.NONE },
    scene: [Boot, run],
    banner: false,
  });
  const observer = new ResizeObserver(() => {
    const width = nativeWidth();
    if (width !== instance.scale.width) instance.scale.resize(width, settings.height);
  });
  instance.events.once(Phaser.Core.Events.READY, () => observer.observe(parent));
}

void start().catch(error => {
  console.error(error);
  root.textContent = 'A játék betöltése sikertelen. Frissítsd az oldalt az újrapróbálkozáshoz.';
});
