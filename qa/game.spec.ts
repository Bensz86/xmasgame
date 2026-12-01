import { expect, test } from '@playwright/test';
import { game, jumpRate, localeNames, locales, obstacles, pickupPoints, speedLimitAtTier } from '../src/config/game';
import { groupInterval, nextGroup } from '../src/systems/spawns';

function firstArrival(width: number) {
  const { compactWidth, compactPlayerX, firstGroupDelay, initialSpeed, acceleration, spawnLead } = game;
  const playerX = width < compactWidth ? compactPlayerX : game.playerX;
  const spawnSpeed = initialSpeed + acceleration * firstGroupDelay;
  const distance = width + spawnLead - playerX;
  return firstGroupDelay + (Math.sqrt(spawnSpeed ** 2 + 2 * acceleration * distance) - spawnSpeed) / acceleration;
}

test('plays, pauses, saves the result and opens the wish list', async ({ page, isMobile }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url() + ' ' + response.status()); });
  await page.clock.install();
  await page.goto('/');
  const start = page.getByRole('button', { name: 'Indulhat a futam' });
  await expect(start).toBeVisible();
  if (isMobile) {
    expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
    await expect(page.getByText('Érintsd meg a pályát az ugráshoz')).toBeVisible();
    await expect(page.locator('.tap-start')).toBeVisible();
  }
  await page.evaluate(() => { Math.random = () => .5; });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: testInfo.outputPath('start.png'), fullPage: true, scale: 'css' });
  const canvas = page.locator('#game canvas');
  const score = page.locator('#score');
  const health = page.locator('#hearts');
  await expect(canvas).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await page.locator('.stage').evaluate(el => el.clientWidth)).toBe(await page.locator('.arcade').evaluate(el => el.clientWidth));
  const initial = await canvas.evaluate((el: HTMLCanvasElement) => el.width);
  if (!isMobile) await page.keyboard.press('Space');
  else await start.tap();
  await expect(start).toBeHidden();
  if (isMobile) await expect(page.locator('#tap-cue')).toBeVisible();
  await page.clock.runFor((firstArrival(initial) - .42) * 1000);
  if (isMobile) await canvas.tap({ position: { x: 120, y: 120 } });
  else await page.keyboard.press('Space');
  await page.clock.runFor(450);
  await expect(page.locator('#count-beer')).toHaveText('1');
  await expect(health).toHaveAttribute('data-hp', '3');
  await expect(page.locator('#tap-cue')).toBeHidden();
  await page.screenshot({ path: testInfo.outputPath('jump.png'), fullPage: true, scale: 'css' });
  if (isMobile) await page.getByRole('button', { name: 'Szünet', exact: true }).tap();
  else await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Szünet' })).toBeVisible();
  const pausedScore = await score.textContent();
  await page.clock.runFor(1100);
  await expect(score).toHaveText(pausedScore!);
  await page.screenshot({ path: testInfo.outputPath('pause.png'), fullPage: true, scale: 'css' });
  await page.locator('[data-action="resume"]').click();
  await page.clock.runFor(8500);
  await expect(page.getByRole('heading', { name: 'Vége a futamnak' })).toBeVisible();
  await expect(health).toHaveAttribute('data-hp', '0');
  await page.screenshot({ path: testInfo.outputPath('result.png'), fullPage: true, scale: 'css' });
  const best = await page.locator('#best').textContent();
  await expect(page.getByRole('button', { name: 'Új futam' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: 'Vége a futamnak' })).toBeVisible();
  await page.getByRole('button', { name: 'Bensz Kívánságlistája' }).click();
  await expect(page.getByRole('heading', { name: 'Secret Santa' })).toBeVisible();
  await expect(page.getByText('Egy jó búzasör')).toBeVisible();
  expect(await page.locator('#overlay').evaluate(el => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: testInfo.outputPath('wishes.png'), fullPage: true, scale: 'css' });
  await page.getByRole('button', { name: 'Új futam' }).click();
  await expect(health).toHaveAttribute('data-hp', '3');
  await expect(page.locator('#count-beer')).toHaveText('0');
  await page.reload();
  await expect(page.locator('#best')).toHaveText(best!);
  expect(errors).toEqual([]);
});

test('pálinka heals, all regions loop and speed steps get closer', async ({ page, isMobile }, testInfo) => {
  test.skip(isMobile, 'The same simulation is exercised on mobile by the input test.');
  await page.clock.install();
  await page.goto('/');
  const start = page.getByRole('button', { name: 'Indulhat a futam' });
  await expect(start).toBeVisible();
  await page.evaluate(() => { Math.random = () => .01; });
  const width = await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.width);
  const hp = page.locator('#hearts');
  await page.keyboard.press('Space');
  await page.clock.runFor(firstArrival(width) * 1000);
  await expect(hp).toHaveAttribute('data-hp', '2');
  await page.clock.runFor(875);
  await page.keyboard.press('Space');
  await page.clock.runFor(400);
  await expect(page.locator('#count-spirit')).toHaveText('1');
  await expect(hp).toHaveAttribute('data-hp', '3');
  await page.screenshot({ path: testInfo.outputPath('heal.png') });
  const score = () => page.locator('#score').textContent().then(Number);
  const pace = [];
  const speedChanges = [3, 6, 8, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
  for (let index = 1; index <= 21; index++) {
    const target = Math.ceil((index * game.localeDistance + 225) / game.distancePerPoint);
    const tier = speedChanges.filter(change => change <= index).length;
    const clockStep = Math.min(1700, 1000000 / speedLimitAtTier(tier));
    for (let i = 0; i < 14 && await score() < target; i++) await page.clock.runFor(clockStep);
    expect(await score()).toBeGreaterThanOrEqual(target);
    const locale = localeNames[locales[index % locales.length]];
    await expect(page.locator('#locale')).toHaveText(locale);
    if (tier) await expect(page.locator('#speed-tier')).toHaveText('TEMPÓ ' + (tier + 1));
    else await expect(page.locator('#speed-tier')).toBeHidden();
    if (index < locales.length) await page.screenshot({ path: testInfo.outputPath(locale + '.png') });
    if (index === 10) await page.screenshot({ path: testInfo.outputPath('wind.png') });
    if ([2, 4, 7].includes(index)) {
      const before = await score();
      await page.clock.runFor(2000);
      pace.push((await score()) - before);
    }
  }
  expect(pace[1]).toBeGreaterThan(pace[0]);
  expect(pace[2]).toBeGreaterThan(pace[1]);
  expect(speedLimitAtTier(1) / speedLimitAtTier(0)).toBeCloseTo(1.15);
  expect(speedLimitAtTier(4) / speedLimitAtTier(3)).toBeCloseTo(1.15);
  expect(await score()).toBeGreaterThan(2600);
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#speed-tier')).toHaveText('TEMPÓ 15');
  await page.screenshot({ path: testInfo.outputPath('tempo-15.png') });
  await page.evaluate(() => { Math.random = () => .5; });
  await page.clock.runFor(5500);
  await expect(hp).toHaveAttribute('data-hp', '0');
  await expect(page.getByRole('heading', { name: 'Vége a futamnak' })).toBeVisible();
});

test('faster running pays more and generates larger jumpable groups', ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The spawn rules are shared by all layouts.');
  const counts = [game.initialSpeed, 260, game.speedCeiling].map(speed => {
    let seed = 41;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 2 ** 32;
    };
    const groups = Array.from({ length: 600 }, () => nextGroup(false, speed, random));
    for (const { obstacles: cluster } of groups) {
      if (cluster.length < 2) continue;
      const first = obstacles[cluster[0].key], last = cluster.at(-1)!;
      const height = (Math.max(...cluster.map(({ key }) => obstacles[key].height)) - game.obstacleInsetTop) * game.obstacleScale;
      const clearTime = 2 * Math.sqrt(game.jumpSpeed ** 2 - 2 * game.gravity * height) / (game.gravity * jumpRate(speed));
      const span = last.offset + game.playerWidth
        + ((first.width + obstacles[last.key].width) / 2 - game.obstacleInsetWidth) * game.obstacleScale;
      expect(span / speed).toBeLessThan(clearTime);
    }
    if (speed === game.speedCeiling) {
      expect(new Set(groups.map(group => group.obstacles.length))).toEqual(new Set([0, 1, 2, 3]));
      expect(groups.some(group => !group.obstacles.length && !group.item)).toBe(true);
    }
    return groups.reduce((sum, group) => sum + group.obstacles.length, 0);
  });
  expect(counts[2]).toBeGreaterThan(counts[1]);
  expect(counts[1]).toBeGreaterThan(counts[0]);
  expect(groupInterval(400, () => 0).next).toBeLessThan(groupInterval(125, () => 0).next);
  expect(groupInterval(400, () => 0.99).next).toBeGreaterThan(groupInterval(400, () => 0).next);
  const minAtFifteen = groupInterval(game.speedCeiling, () => 0).min;
  expect(minAtFifteen).toBeLessThan(groupInterval(speedLimitAtTier(9), () => 0).min);
  expect(minAtFifteen).toBeGreaterThan(2 * game.jumpSpeed / (game.gravity * jumpRate(game.speedCeiling)));
  expect(pickupPoints('beer', game.initialSpeed)).toBe(100);
  expect(pickupPoints('beer', game.speedCeiling)).toBe(300);
  expect(pickupPoints('spirit', game.speedCeiling)).toBe(0);
});

test('a running game resizes when the phone rotates', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'portrait', 'This scenario starts in portrait orientation.');
  await page.goto('/');
  await page.getByRole('button', { name: 'Indulhat a futam' }).tap();
  const width = () => page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.width);
  const initial = await width();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(width).toBeGreaterThan(initial);
  expect(await page.locator('.stage').evaluate(el => el.clientWidth)).toBe(await page.locator('.arcade').evaluate(el => el.clientWidth));
  await expect(page.locator('#hearts')).toHaveAttribute('data-hp', '3');
  await page.locator('#game canvas').tap();
  await expect(page.locator('#overlay')).toBeHidden();
});

test('the three M4A tracks play and Space returns to the game', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The regression uses a physical keyboard.');
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      return play.call(this).then(() => {
        document.documentElement.dataset.playing = this.currentSrc;
      });
    };
  });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Indulhat a futam' })).toBeVisible();
  await page.getByRole('button', { name: 'Lejátszás', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(page.locator('#game')).toBeFocused();
  await expect(page.locator('html')).toHaveAttribute('data-playing', /ezcsak\.m4a$/);
  await page.keyboard.press('Space');
  await expect(page.locator('#overlay')).toBeHidden();
  for (const track of ['megjo.m4a', 'mrnaz.m4a']) {
    await page.getByRole('button', { name: 'Következő szám' }).click();
    await expect.poll(() => page.locator('html').getAttribute('data-playing')).toContain(track);
  }
});

test('music controls and preferences work after interaction', async ({ page }) => {
  await page.route('**/assets/content.json', route => route.fulfill({
    json: {
      tracks: [
        { title: 'Havas háztetők', file: 'music/track-01.mp3', demo: 0 },
        { title: 'Kolbászos karácsony', file: 'music/track-02.mp3', demo: 1 },
      ],
      wishes: [],
      wishIntro: '',
    },
  }));
  await page.goto('/');
  const title = page.locator('#track-title');
  await expect(title).toHaveText('Havas háztetők');
  await page.getByRole('button', { name: 'Következő szám' }).click();
  await expect(title).toHaveText('Kolbászos karácsony');
  await page.getByRole('button', { name: 'Lejátszás', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Lejátszás szüneteltetése' })).toBeVisible();
  await page.getByRole('button', { name: 'Lejátszás szüneteltetése' }).click();
  await page.getByRole('slider', { name: 'Hangerő' }).fill('0.42');
  const mute = page.getByRole('button', { name: 'Némítás' });
  await mute.click();
  await page.reload();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await expect(title).toHaveText('Kolbászos karácsony');
  await expect(page.getByRole('slider', { name: 'Hangerő' })).toHaveValue('0.42');
  await expect(page.getByRole('button', { name: 'Lejátszás', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Előző szám' }).click();
  await expect(title).toHaveText('Havas háztetők');
});
