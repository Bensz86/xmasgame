import { assetRoot } from '../config/assets';
import { game, itemKeys, items, localeNames } from '../config/game';
import type { Run, RunState, Mode } from '../scenes/run';
import type { AudioDesk, Sound, Track } from '../systems/audio';
import { icon } from './icons';

interface Wish { title: string; detail: string; icon: string }
export interface Content { tracks: Track[]; wishes: Wish[]; wishIntro: string; sounds?: Sound[] }

const snowflake = icon('star');
const itemImage = (key: string) => '<img class="item-pixel" src="' + assetRoot + 'sprites/' + key + '.png" alt="">';
const padded = (score: number) => String(score).padStart(5, '0');

export class Dashboard {
  private mode?: Mode;
  private showingWishes = false;
  private run?: Run;
  private audio?: AudioDesk;
  private readonly elements: Record<string, HTMLElement>;

  constructor(root: HTMLElement, private readonly content: Content) {
    root.dataset.touch = String(navigator.maxTouchPoints > 0 && matchMedia('(any-pointer: coarse)').matches);
    root.innerHTML = [
      '<main class="cabinet">',
      ' <header class="masthead">',
      '  <div class="brand"><div class="brand-icon">' + icon('gift') + '</div><div><span class="brand-name">BENSZITÓ</span><span class="brand-sub">SECRET SANTA</span></div></div>',
      '  <div class="key-guide"><span class="keyboard-hint"><kbd>SPACE</kbd> Ugrás <kbd>ESC</kbd> Szünet</span><span class="touch-hint">Érintsd meg a pályát az ugráshoz</span></div>',
      ' </header>',
      ' <section class="arcade" aria-label="Benszitó Krisztmas Run">',
      '  <div class="hud">',
      '   <div class="hud-cell score-cell"><span class="eyebrow">PONTSZÁM</span><strong id="score">00000</strong></div>',
      '   <div class="hud-cell best-cell"><span class="eyebrow">' + icon('trophy') + ' REKORD</span><strong id="best">00000</strong></div>',
      '   <div class="health"><span class="eyebrow">ÉLET</span><div id="hearts" class="hearts" role="img" aria-label="3 életpont">' + icon('heart').repeat(game.maxHp) + '</div></div>',
      '   <button id="pause" class="control pause-control" type="button" aria-label="Szünet" title="Szünet (Esc)" disabled>' + icon('pause') + '</button>',
      '  </div>',
      '  <div class="stage" id="stage">',
      '   <div class="canvas" id="game" tabindex="-1" aria-label="Játéktér"></div>',
      '   <div class="location">' + icon('pin') + '<span id="locale">Hortobágy</span></div>',
      '   <span id="speed-tier" class="speed-tier" hidden></span>',
      '   <span id="tap-cue" class="tap-cue" hidden>TAP TAP <span>Érintsd meg a pályát!</span></span>',
      '   <div class="overlay mode-loading" id="overlay"><span class="loading" role="status">Pálya betöltése…</span></div>',
      '  </div>',
      '  <div class="inventory" aria-label="Összegyűjtött tárgyak">',
      '   <span class="eyebrow loot-label">ZSÁKMÁNY</span>',
      ...itemKeys.map(key => '   <div class="loot loot-' + key + '" role="group" aria-label="' + items[key].title + '" title="' + items[key].title + '">' + itemImage(key) + '<span class="loot-name" aria-hidden="true">' + items[key].title + '</span><strong id="count-' + key + '">0</strong></div>'),
      '  </div>',
      ' </section>',
      ' <section class="soundbar" aria-label="Zenelejátszó">',
      '  <div class="track-art">' + icon('note') + '</div>',
      '  <div class="track"><span class="eyebrow" id="track-source">SZITTYA TESSH · KARÁCSONYI EP</span><strong id="track-title">—</strong></div>',
      '  <div class="transport">',
      '   <button id="prev" class="control" type="button" aria-label="Előző szám">' + icon('prev') + '</button>',
      '   <button id="play" class="control play-control" type="button" aria-label="Lejátszás">' + icon('play') + '</button>',
      '   <button id="next" class="control" type="button" aria-label="Következő szám">' + icon('next') + '</button>',
      '  </div>',
      '  <div class="volume">',
      '   <button id="mute" class="control" type="button" aria-label="Némítás" aria-pressed="false">' + icon('volume') + '</button>',
      '   <input id="volume" aria-label="Hangerő" type="range" min="0" max="1" step=".01" value=".24">',
      '  </div>',
      ' </section>',
      '</main>',
    ].join('\n');

    this.elements = Object.fromEntries([...root.querySelectorAll<HTMLElement>('[id]')].map(element => [element.id, element]));
    this.elements.pause.addEventListener('click', () => this.run?.togglePause());
    this.elements.game.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0) this.run?.jump();
    });
    this.elements.overlay.addEventListener('click', event => {
      const action = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-action]')?.dataset.action;
      if (action === 'start') this.start();
      if (action === 'resume') this.run?.togglePause();
      if (action === 'wishes' || action === 'results') {
        this.showingWishes = action === 'wishes';
        this.renderOverlay('over', this.last!);
        this.elements.overlay.querySelector<HTMLElement>('[data-action]')?.focus({ preventScroll: true });
      }
    });
    this.elements.play.addEventListener('click', () => {
      this.audio?.toggle();
      if (this.mode === 'ready' || this.mode === 'running') this.elements.game.focus({ preventScroll: true });
    });
    this.elements.prev.addEventListener('click', () => this.audio?.move(-1));
    this.elements.next.addEventListener('click', () => this.audio?.move(1));
    this.elements.mute.addEventListener('click', () => this.audio?.mute());
    this.elements.volume.addEventListener('input', event => this.audio?.setVolume(Number((event.target as HTMLInputElement).value)));
    window.addEventListener('keydown', event => {
      if (event.code === 'Space' && this.mode === 'over'
        && this.elements.overlay.contains(event.target as Node)) {
        event.preventDefault();
        return;
      }
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return;
      if (event.code === 'Escape' || event.code === 'KeyP') {
        this.run?.togglePause();
        return;
      }
      if (!['Space', 'ArrowUp'].includes(event.code) || (event.target as HTMLElement)?.closest('button,input')) return;
      event.preventDefault();
      if (this.mode === 'running') this.run?.jump();
      else if (this.mode === 'ready') this.start();
      else if (this.mode === 'paused') this.run?.togglePause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.run?.pause();
        this.run?.persist();
      }
    });
    window.addEventListener('pagehide', () => this.run?.persist());
  }

  private last?: RunState;

  connect(run: Run, audio: AudioDesk) {
    this.run = run;
    this.audio = audio;
    this.updateAudio();
  }

  get gameElement() {
    return this.elements.game;
  }

  report(state: RunState) {
    this.last = state;
    this.setText('score', padded(state.score));
    this.setText('best', padded(state.best));
    this.setText('locale', localeNames[state.locale]);
    this.elements['speed-tier'].hidden = state.tier === 0;
    this.setText('speed-tier', 'TEMPÓ ' + (state.tier + 1));
    this.elements['tap-cue'].hidden = state.mode !== 'running' || state.hasJumped || state.distance >= 52;
    const hearts = this.elements.hearts;
    if (hearts.dataset.hp !== String(state.hp)) {
      hearts.dataset.hp = String(state.hp);
      hearts.setAttribute('aria-label', state.hp + ' életpont');
      [...hearts.children].forEach((heart, i) => heart.classList.toggle('empty', i >= state.hp));
    }
    for (const key of itemKeys) this.setText('count-' + key, String(state.counts[key]));
    if (state.mode !== this.mode) {
      const focusWasInside = this.elements.overlay.contains(document.activeElement);
      this.mode = state.mode;
      this.showingWishes = false;
      const pause = this.elements.pause as HTMLButtonElement;
      pause.disabled = state.mode !== 'running' && state.mode !== 'paused';
      const paused = state.mode === 'paused';
      pause.innerHTML = icon(paused ? 'play' : 'pause');
      pause.setAttribute('aria-label', paused ? 'Folytatás' : 'Szünet');
      pause.title = paused ? 'Folytatás (Esc)' : 'Szünet (Esc)';
      this.renderOverlay(state.mode, state);
      if (state.mode === 'running') {
        if (focusWasInside || document.activeElement === pause) (document.activeElement as HTMLElement)?.blur();
      } else if (state.mode === 'paused' || state.mode === 'over') {
        this.elements.overlay.querySelector<HTMLElement>('[data-action]')?.focus({ preventScroll: true });
      }
    }
  }

  updateAudio() {
    const audio = this.audio;
    if (!audio) return;
    const title = audio.failed ? 'A zeneszám nem tölthető be' : audio.track?.title ?? 'Nincs zeneszám';
    this.setText('track-title', title);
    this.elements['track-title'].title = title;
    this.setText('track-source', audio.track?.demo !== undefined ? '8 BITES PRÓBAZENE' : 'SZITTYA TESSH · KARÁCSONYI EP');
    const play = this.elements.play as HTMLButtonElement;
    play.innerHTML = icon(audio.playing ? 'pause' : 'play');
    play.setAttribute('aria-label', audio.playing ? 'Lejátszás szüneteltetése' : 'Lejátszás');
    play.disabled = !audio.track;
    const mute = this.elements.mute;
    mute.innerHTML = icon(audio.preferences.muted ? 'mute' : 'volume');
    mute.setAttribute('aria-pressed', String(audio.preferences.muted));
    (this.elements.volume as HTMLInputElement).value = String(audio.preferences.volume);
    for (const button of ['prev', 'next']) (this.elements[button] as HTMLButtonElement).disabled = audio.tracks.length < 2;
  }

  private start() {
    this.audio?.unlock();
    this.run?.start();
  }

  private renderOverlay(mode: Mode, state: RunState) {
    const overlay = this.elements.overlay;
    overlay.className = 'overlay mode-' + mode + (this.showingWishes ? ' mode-wishes' : '');
    if (mode === 'running') {
      overlay.innerHTML = '';
      return;
    }
    if (mode === 'ready') {
      overlay.innerHTML = [
        '<div class="intro">',
        ' <div class="edition">' + snowflake + ' KARÁCSONYI FUTAM ' + snowflake + '</div>',
        ' <h1>Benszitó<br><em>Krisztmas Run</em></h1>',
        ' <p>Ugord át a határidőket. Szedd össze a zsákmányt.</p>',
        ' <button class="primary" data-action="start" type="button">' + icon('play') + ' Indulhat a futam</button>',
        ' <span class="tap-start">TAP TAP <span>Koppints a pályára az ugráshoz!</span></span>',
        '</div>',
      ].join('\n');
      return;
    }
    if (mode === 'paused') {
      overlay.innerHTML = '<div class="panel compact"><h2>Szünet</h2><div class="actions"><button class="primary" data-action="resume" type="button">' +
        icon('play') + ' Folytatás</button><button class="secondary" data-action="start" type="button">' + icon('replay') + ' Újrakezdés</button></div></div>';
      return;
    }
    if (this.showingWishes) {
      overlay.innerHTML = '<div class="panel wishes"><h2>' + icon('gift') + ' Secret Santa</h2><p id="wish-intro"></p><ul id="wish-list"></ul><div class="actions">' +
        '<button class="secondary" data-action="results" type="button">Eredmény</button><button class="primary" data-action="start" type="button">Új futam</button></div></div>';
      overlay.querySelector('#wish-intro')!.textContent = this.content.wishIntro;
      const wishList = overlay.querySelector('#wish-list')!;
      for (const wish of this.content.wishes) {
        const row = document.createElement('li');
        if (itemKeys.some(key => key === wish.icon)) row.innerHTML = itemImage(wish.icon);
        const description = document.createElement('div');
        const title = document.createElement('strong');
        const detail = document.createElement('span');
        title.textContent = wish.title;
        detail.textContent = wish.detail;
        description.append(title, detail);
        row.append(description);
        wishList.append(row);
      }
      return;
    }
    overlay.innerHTML = [
      '<div class="panel results">',
      ' <h2>Vége a futamnak</h2>',
      ' <div class="result-score"><strong>' + padded(state.score) + '</strong><span>' + (state.record ? 'ÚJ REKORD' : 'PONT') + '</span></div>',
      ' <p>' + state.distance + ' m &nbsp;·&nbsp; ' + itemKeys.reduce((total, key) => total + state.counts[key], 0) + ' tárgy</p>',
      ' <div class="actions"><button class="primary" data-action="start" type="button">' + icon('replay') + ' Új futam</button>',
      ' <button class="secondary" data-action="wishes" type="button">' + icon('gift') + ' Bensz Kívánságlistája</button></div>',
      '</div>',
    ].join('\n');
  }

  private setText(id: string, value: string) {
    if (this.elements[id].textContent !== value) this.elements[id].textContent = value;
  }
}
