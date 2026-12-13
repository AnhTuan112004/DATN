import { chromium } from 'playwright';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const iconDir = path.join(root, 'frontend', 'public', 'icons');
const svg = await readFile(path.join(iconDir, 'peopleinsight-app.svg'), 'utf8');
const iconData = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
await mkdir(iconDir, { recursive: true });

const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
try {
  for (const [name, size, inset] of [
    ['peopleinsight-192.png', 192, 0],
    ['peopleinsight-512.png', 512, 0],
    ['peopleinsight-maskable-512.png', 512, 77],
    ['apple-touch-icon.png', 180, 0],
  ]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(`<html><body style="margin:0;width:${size}px;height:${size}px;display:grid;place-items:center;background:#10132b"><img src="${iconData}" style="width:${size - inset * 2}px;height:${size - inset * 2}px" /></body></html>`);
    await page.locator('img').evaluate((image) => image.decode());
    await page.screenshot({ path: path.join(iconDir, name), animations: 'disabled' });
    await page.close();
  }
} finally {
  await browser.close();
}
