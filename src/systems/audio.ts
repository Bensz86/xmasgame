import { assetRoot, soundFiles } from '../config/assets';
import { read, save } from './storage';

export type Sound = 'jump' | 'hurt' | 'heal' | 'beer' | 'bober' | 'snack' | 'spirit';
export interface Track { title: string; file: string; demo?: number }
interface Preferences { volume: number; muted: boolean; index: number }

const sfx: Record<Sound, number[]> = {
  jump: [440, 660, 880], hurt: [165, 121, 71], heal: [392, 523, 659, 784, 1047],
  beer: [587, 784], bober: [349, 523, 698], snack: [659, 587, 880], spirit: [523, 659, 698],
};
const melodies = [
  [64,67,69,67,64,62,60,55,62,65,67,65,62,60,59,55,64,67,72,71,69,67,64,60,62,65,69,67,64,62,60,0],
  [57,60,64,0,62,60,57,0,55,59,62,0,64,62,59,0,57,60,64,69,67,64,60,57,55,59,62,67,65,62,59,0],
  [67,0,71,74,72,71,69,67,65,0,69,72,71,69,67,64,62,65,69,72,74,72,69,65,67,71,74,76,74,71,67,0],
];
const bass = [[48,43,48,43], [45,43,45,43], [43,41,38,43]];
const midi = (note: number) => 440 * 2 ** ((note - 69) / 12);

export class AudioDesk {
  readonly preferences: Preferences;
  playing = false;
  failed = false;
  private ctx?: AudioContext;
  private music?: GainNode;
  private demoTimer?: number;
  private musicFile = new Audio();
  private demoVoice?: GainNode;
  private soundFiles = new Map<Sound, HTMLAudioElement>();
  private generation = 0;

  constructor(readonly tracks: Track[], customSounds: Sound[], private readonly change: () => void) {
    const saved = read<Partial<Preferences>>('audio', {}) ?? {};
    this.preferences = {
      volume: typeof saved.volume === 'number' ? Math.min(1, Math.max(0, saved.volume)) : .24,
      muted: saved.muted === true,
      index: Number.isInteger(saved.index) && saved.index! >= 0 && saved.index! < tracks.length ? saved.index! : 0,
    };
    this.musicFile.preload = 'none';
    this.musicFile.addEventListener('ended', () => this.move(1));
    for (const key of customSounds) if (key in soundFiles) {
      const sample = new Audio(assetRoot + soundFiles[key]);
      sample.preload = 'none';
      this.soundFiles.set(key, sample);
    }
    this.applyVolume();
  }

  get track() {
    return this.tracks[this.preferences.index];
  }

  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.music = this.ctx.createGain();
        this.music.connect(this.ctx.destination);
        this.applyVolume();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => undefined);
    } catch {
      return;
    }
  }

  setVolume(volume: number) {
    this.preferences.volume = volume;
    this.commit();
  }

  mute() {
    this.preferences.muted = !this.preferences.muted;
    this.commit();
  }

  move(direction: number) {
    if (this.tracks.length < 2) return;
    const wasPlaying = this.playing;
    this.stop();
    this.preferences.index = (this.preferences.index + direction + this.tracks.length) % this.tracks.length;
    this.commit();
    if (wasPlaying) this.start();
  }

  toggle() {
    if (this.playing) {
      this.stop();
      this.change();
    } else this.start();
  }

  effect(key: Sound) {
    if (this.preferences.muted) return;
    this.unlock();
    const sample = this.soundFiles.get(key);
    if (sample) {
      sample.currentTime = 0;
      sample.volume = .35;
      void sample.play().catch(() => this.synthesize(key));
    } else this.synthesize(key);
  }

  private synthesize(key: Sound) {
    if (!this.ctx || this.preferences.muted) return;
    const now = this.ctx.currentTime;
    sfx[key].forEach((frequency, index) => {
      this.tone(frequency, now + .045 * index, .07, key === 'hurt' ? 'sawtooth' : 'square', .045, this.ctx!.destination);
    });
  }

  private start() {
    if (!this.track) return;
    this.unlock();
    this.failed = false;
    this.playing = true;
    const generation = ++this.generation;
    if (this.track.demo !== undefined) this.startDemo(this.track.demo);
    else {
      const url = new URL(assetRoot + this.track.file, location.href).href;
      if (this.musicFile.src !== url) this.musicFile.src = url;
      void this.musicFile.play().catch(() => {
        if (generation !== this.generation) return;
        this.failed = true;
        this.playing = false;
        this.change();
      });
    }
    this.applyVolume();
    this.change();
  }

  private stop() {
    this.generation++;
    this.failed = false;
    this.playing = false;
    this.musicFile.pause();
    clearInterval(this.demoTimer);
    this.demoVoice?.disconnect();
    this.demoVoice = undefined;
    this.applyVolume();
  }

  private startDemo(index: number) {
    const ctx = this.ctx;
    if (!ctx) {
      this.failed = true;
      this.playing = false;
      return;
    }
    const melody = melodies[index] ?? melodies[0];
    const roots = bass[index] ?? bass[0];
    const beat = [.225, .185, .245][index] ?? .225;
    let tick = 0;
    let next = ctx.currentTime + .025;
    const voice = ctx.createGain();
    voice.connect(this.music!);
    const schedule = () => {
      if (next < ctx.currentTime - .5) next = ctx.currentTime;
      while (next < ctx.currentTime + .18) {
        const note = melody[tick % melody.length];
        const root = roots[Math.floor(tick / 8) % roots.length];
        if (note) this.tone(midi(note), next, beat * .9, 'triangle', .30, voice);
        if (tick % 2 === 0) this.tone(midi(root + (tick % 4 === 2 ? 7 : 0)), next, beat * 1.4, 'triangle', .23, voice);
        if (tick % 4 === 2) this.tone(midi(root + 19), next, beat * .58, 'square', .028, voice);
        next += beat;
        tick++;
      }
    };
    schedule();
    this.demoTimer = window.setInterval(schedule, 75);
    this.demoVoice = voice;
  }

  private tone(hz: number, when: number, duration: number, type: OscillatorType, strength: number, out: AudioNode) {
    const ctx = this.ctx!;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = hz;
    gain.gain.setValueAtTime(.0001, when);
    gain.gain.exponentialRampToValueAtTime(strength, when + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, when + duration);
    oscillator.connect(gain).connect(out);
    oscillator.start(when);
    oscillator.stop(when + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }

  private commit() {
    save('audio', this.preferences);
    this.applyVolume();
    this.change();
  }

  private applyVolume() {
    const volume = this.preferences.muted ? 0 : this.preferences.volume;
    this.musicFile.volume = volume;
    if (this.music && this.ctx) this.music.gain.setTargetAtTime(this.playing ? volume : 0, this.ctx.currentTime, .02);
    for (const sample of this.soundFiles.values()) sample.muted = this.preferences.muted;
  }
}
