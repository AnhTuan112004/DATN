import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const roots = ['frontend/public/images/master-design-v1-6', 'frontend/public/images/design-reference-v1-6'];
const files = (await Promise.all(roots.map(async (directory) => (await readdir(directory))
  .filter((name) => /^v1-6-\d+\.(png|jpe?g)$/i.test(name))
  .map((name) => path.join(directory, name))))).flat().sort();
const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', args: ['--no-sandbox', '--disable-gpu'] });
try {
  const page = await browser.newPage();
  let sourceTotal = 0;
  let outputTotal = 0;
  for (const sourcePath of files) {
    const source = await readFile(sourcePath);
    sourceTotal += source.length;
    const mime = sourcePath.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg';
    const encoded = await page.evaluate(async ({ url, mimeType }) => {
      const image = new Image(); image.src = url; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d'); if (!context) throw new Error('Canvas unavailable');
      context.drawImage(image, 0, 0);
      const blob = await new Promise((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error('WebP encoder failed')), 'image/webp', 0.94));
      const bytes = new Uint8Array(await blob.arrayBuffer()); let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      return { data: btoa(binary), type: blob.type, width: image.naturalWidth, height: image.naturalHeight };
    }, { url: `data:${mime};base64,${source.toString('base64')}`, mimeType: mime });
    if (encoded.type !== 'image/webp') throw new Error(`Invalid output for ${sourcePath}`);
    const targetPath = sourcePath.replace(/\.(png|jpe?g)$/i, '.webp');
    const optimized = Buffer.from(encoded.data, 'base64');
    await writeFile(targetPath, optimized);
    outputTotal += optimized.length;
    console.log(`${path.basename(sourcePath)} ${encoded.width}x${encoded.height}: ${source.length} -> ${optimized.length} bytes`);
  }
  console.log(`${files.length} reference pages: ${(sourceTotal / 1e6).toFixed(2)} MB -> ${(outputTotal / 1e6).toFixed(2)} MB WebP (${Math.round((1 - outputTotal / sourceTotal) * 100)}% smaller). Original files retained as fallback.`);
} finally { await browser.close(); }
