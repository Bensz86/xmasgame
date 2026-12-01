import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const origin = process.env.BKR_DEV_URL || 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: process.env.BKR_BROWSER || undefined });
try {
  const page = await browser.newPage();
  await page.route('**/__paint', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Asset render</title>' }));
  await page.goto(origin + '/__paint');
  const files = await page.evaluate(async backgroundsOnly => {
    const { placeholder } = await import('/src/art.ts');
    const { assetManifest } = await import('/src/config/assets.ts');
    const images = assetManifest
      .filter(({ file }) => !backgroundsOnly || file.startsWith('backgrounds/'))
      .map(({ key, file }) => [file, placeholder(key).split(',')[1]]);
    if (backgroundsOnly) return images;
    const runner = new Image();
    runner.src = placeholder('runner');
    await runner.decode();
    const badge = document.createElement('canvas');
    badge.width = badge.height = 32;
    const context = badge.getContext('2d');
    context.imageSmoothingEnabled = false;
    context.fillStyle = '#211d36';
    context.fillRect(0, 0, 32, 32);
    context.drawImage(runner, 10, 0, 32, 32, 0, 2, 32, 32);
    images.push(['favicon.png', badge.toDataURL('image/png').split(',')[1]]);
    return images;
  }, process.argv.includes('--backgrounds'));
  for (const [file, png] of files) {
    const output = resolve('public/assets', file);
    await mkdir(dirname(output), { recursive: true });
    try {
      await writeFile(output, Buffer.from(png, 'base64'), { flag: process.argv.includes('--overwrite') ? 'w' : 'wx' });
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
  }
  console.log('Processed ' + files.length + ' PNG assets. Existing files are kept unless --overwrite is set.');
} finally {
  await browser.close();
}
