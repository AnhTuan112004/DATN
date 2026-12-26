import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const models = ['2.7_80x80_MiniFASNetV2.onnx', '4_0_0_80x80_MiniFASNetV1SE.onnx'];
let runtime;
async function loadRuntime() {
  const ort = await import('onnxruntime-web');
  ort.env.wasm.numThreads = 1;
  const sessions = await Promise.all(models.map(async name => {
    const bytes = await readFile(new URL('../../../frontend/public/models/pad/' + name, import.meta.url));
    return ort.InferenceSession.create(bytes, { executionProviders: ['wasm'] });
  }));
  return { ort, sessions };
}

// Không ghi ảnh ra đĩa. Chỉ giữ dấu vân tay của các khung đã dùng trong thời hạn thử thách.
const recent = new Set();
export const kioskPad = {
  async verify(frames) {
    const keys = frames.map(([crop]) => createHash('sha256').update(crop).digest('hex'));
    if (new Set(keys).size !== 3 || keys.some(key => recent.has(key))) return false;
    runtime ??= loadRuntime().catch(error => { runtime = undefined; throw error; });
    const { ort, sessions } = await runtime;
    for (const frame of frames) {
      let total = 0;
      for (const [i, session] of sessions.entries()) {
        const data = Float32Array.from(Buffer.from(frame[i], 'base64'));
        const input = new ort.Tensor('float32', data, [1, 3, 80, 80]);
        const output = await session.run({ [session.inputNames[0]]: input });
        const [a, live, b] = output[session.outputNames[0]].data;
        total += 1 / (1 + Math.exp(a - live) + Math.exp(b - live));
      }
      if (!(total / sessions.length >= 0.82)) return false;
    }
    if (keys.some(key => recent.has(key))) return false;
    for (const key of keys) recent.add(key);
    setTimeout(() => keys.forEach(key => recent.delete(key)), 60_000).unref();
    return true;
  },
};
