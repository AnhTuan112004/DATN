import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const directory = path.resolve('frontend/public/images/art-v1-6/hrtech-demo');
const sourceFiles = (await readdir(directory)).filter((name) => name.endsWith('.png')).sort();
const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--no-sandbox', '--disable-gpu'],
});

try {
  const page = await browser.newPage();
  let sourceTotal = 0;
  let webpTotal = 0;
  for (const filename of sourceFiles) {
    const sourcePath = path.join(directory, filename);
    const outputPath = sourcePath.replace(/\.png$/i, '.webp');
    const source = await readFile(sourcePath);
    sourceTotal += source.length;
    const encoded = await page.evaluate(async (imageUrl) => {
      const image = new Image();
      image.src = imageUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d', { alpha: false });
      if (!context) throw new Error('Could not create screenshot conversion canvas.');
      context.drawImage(image, 0, 0);
      const blob = await new Promise((resolve, reject) => canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error('WebP encoder returned no image')),
        'image/webp',
        0.94,
      ));
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      return { base64: btoa(binary), width: image.naturalWidth, height: image.naturalHeight, type: blob.type };
    }, `data:image/png;base64,${source.toString('base64')}`);
    if (encoded.type !== 'image/webp') throw new Error(`WebP conversion failed for ${filename}.`);
    const optimized = Buffer.from(encoded.base64, 'base64');
    if (optimized.length >= source.length) {
      console.log(`KEEP PNG ${filename}: WebP was not smaller (${source.length} -> ${optimized.length} bytes).`);
      continue;
    }
    await writeFile(outputPath, optimized);
    webpTotal += optimized.length;
    console.log(`WEBP ${filename} (${encoded.width}x${encoded.height}, ${source.length} -> ${optimized.length} bytes).`);
  }
  const reduction = sourceTotal ? Math.round((1 - webpTotal / sourceTotal) * 100) : 0;
  console.log(`ART05 payload: ${(sourceTotal / 1_000_000).toFixed(2)} MB PNG source; ${(webpTotal / 1_000_000).toFixed(2)} MB WebP; ${reduction}% smaller across ${sourceFiles.length} screenshots.`);
} finally {
  await browser.close();
}
