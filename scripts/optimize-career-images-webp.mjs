import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve('frontend/public');
const sourceImages = [
  'images/careers/team-concept.jpg',
  'images/careers/office-concept.jpg',
  'images/careers/product-mockup.jpg',
  'images/master-design-v1-6/office-product-01.jpg',
  'images/master-design-v1-6/office-product-02.jpg',
  'images/master-design-v1-6/team-wide-01.jpg',
  'images/master-design-v1-6/team-wide-02.jpg',
  'images/master-design-v1-6/office-wide-01.jpg',
  'images/master-design-v1-6/product-device-01.jpg',
];

const browser = await chromium.launch({
  headless: true,
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  args: ['--no-sandbox', '--disable-gpu'],
});

try {
  const page = await browser.newPage();
  for (const relativePath of sourceImages) {
    const inputPath = path.join(root, relativePath);
    const outputPath = inputPath.replace(/\.jpe?g$/i, '.webp');
    const source = await readFile(inputPath);
    const dataUrl = `data:image/jpeg;base64,${source.toString('base64')}`;
    const encoded = await page.evaluate(async (imageUrl) => {
      const image = new Image();
      image.src = imageUrl;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, 0, 0);
      const webp = await new Promise((resolve, reject) => canvas.toBlob(
        (blob) => blob ? resolve(blob) : reject(new Error('WebP encoder returned no image')),
        'image/webp',
        0.82,
      ));
      const bytes = new Uint8Array(await webp.arrayBuffer());
      let binary = '';
      for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      }
      return { base64: btoa(binary), width: image.naturalWidth, height: image.naturalHeight, type: webp.type };
    }, dataUrl);
    if (encoded.type !== 'image/webp') throw new Error(`WebP conversion failed for ${relativePath}.`);
    const optimized = Buffer.from(encoded.base64, 'base64');
    if (optimized.length >= source.length) {
      console.log(`KEEP JPEG ${relativePath}: WebP was not smaller (${source.length} -> ${optimized.length} bytes).`);
      continue;
    }
    await writeFile(outputPath, optimized);
    const reduction = Math.round((1 - optimized.length / source.length) * 100);
    console.log(`WEBP ${relativePath} -> ${path.relative(root, outputPath)} (${encoded.width}x${encoded.height}, ${source.length} -> ${optimized.length} bytes, -${reduction}%).`);
  }
} finally {
  await browser.close();
}
