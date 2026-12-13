import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cssFile = fs.readdirSync(path.join(root, 'frontend', 'dist', 'assets'))
  .find((name) => /^index-.*\.css$/.test(name));
if (!cssFile) throw new Error('Run the frontend production build before this check.');
const css = fs.readFileSync(path.join(root, 'frontend', 'dist', 'assets', cssFile), 'utf8');
const themes = ['light', 'dark', 'lavender', 'ocean', 'sand', 'emerald'];
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--no-sandbox', '--disable-gpu'],
});

try {
  const page = await browser.newPage();
  await page.setContent(`<style>${css}</style><main><div id="surface"></div><div id="surface-2"></div></main>`);
  const results = [];
  const failures = [];
  for (const theme of themes) {
    const result = await page.evaluate((themeName) => {
      document.documentElement.dataset.theme = themeName;
      const root = getComputedStyle(document.documentElement);
      const color = (value) => {
        const hex = value.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1];
        if (hex) {
          const channels = hex.length === 3 ? [...hex].map((part) => parseInt(part + part, 16)) : hex.match(/../g).map((part) => parseInt(part, 16));
          return [...channels, 1];
        }
        const values = value.match(/[\d.]+/g)?.map(Number);
        if (!values || values.length < 3) throw new Error(`Unsupported color value: ${value}`);
        return [values[0], values[1], values[2], values[3] ?? 1];
      };
      const luminance = (value) => color(value).slice(0, 3).map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);
      const ratio = (foreground, background) => {
        const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
        return (values[0] + 0.05) / (values[1] + 0.05);
      };
      const composite = (foreground, background) => {
        const top = color(foreground);
        const under = color(background);
        const alpha = top[3] + under[3] * (1 - top[3]);
        const channels = top.slice(0, 3).map((channel, index) => (channel * top[3] + under[index] * under[3] * (1 - top[3])) / alpha);
        return `rgb(${channels.map(Math.round).join(', ')})`;
      };
      const token = (name) => root.getPropertyValue(name).trim();
      const surface = token('--surface');
      const surface2 = token('--surface-2');
      const bg = token('--bg');
      const statusBackground = (name) => composite(token(`--${name}-bg`), surface);
      return {
        theme: themeName,
        textOnBg: ratio(token('--fg'), bg),
        textOnSurface: ratio(token('--fg'), surface),
        mutedOnBg: ratio(token('--fg-muted'), bg),
        mutedOnSurface: ratio(token('--fg-muted'), surface),
        mutedOnSurface2: ratio(token('--fg-muted'), surface2),
        primaryTextOnSurface: ratio(token('--primary-text'), surface),
        primaryTextOnSurface2: ratio(token('--primary-text'), surface2),
        labelOnPrimary: ratio(token('--on-primary'), token('--primary')),
        dangerText: ratio(token('--danger-text'), statusBackground('danger')),
        warningText: ratio(token('--warning-text'), statusBackground('warning')),
        successText: ratio(token('--success-text'), statusBackground('success')),
        focusOnBg: ratio(token('--focus'), bg),
        focusOnSurface: ratio(token('--focus'), surface),
      };
    }, theme);
    for (const [sample, value] of Object.entries(result)) {
      if (sample === 'theme') continue;
      const minimum = sample.startsWith('focus') ? 3 : 4.5;
      if (value < minimum) failures.push(`${theme} ${sample} contrast is ${value.toFixed(2)}:1 (minimum ${minimum}:1)`);
    }
    results.push(`${theme}: ${Object.entries(result).filter(([key]) => key !== 'theme').map(([key, value]) => `${key} ${value.toFixed(2)}:1`).join(', ')}`);
  }
  console.log(results.join('\n'));
  if (failures.length) throw new Error(failures.join('\n'));
} finally {
  await browser.close();
}
