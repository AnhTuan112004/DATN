import * as ort from 'onnxruntime-web/wasm';
import wasmUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url';
import wasmModuleUrl from 'onnxruntime-web/ort-wasm-simd-threaded.mjs?url';

/** Kết quả kiểm tra PAD trên khung hình camera hiện tại. */
export type FacePadResult = {
  crops: string[];
  isLive: boolean;
  isSpoof: boolean;
  realScore: number;
  spoofScore: number;
};

type PadModel = { session: ort.InferenceSession; scale: number };

const MODEL_PATHS = [
  { path: '/models/pad/2.7_80x80_MiniFASNetV2.onnx', scale: 2.7 },
  { path: '/models/pad/4_0_0_80x80_MiniFASNetV1SE.onnx', scale: 4.0 },
];
const IMAGE_SIZE = 80;
let modelsPromise: Promise<PadModel[]> | null = null;

const loadModels = (): Promise<PadModel[]> => {
  if (!modelsPromise) {
    // Để Vite đóng gói các tệp runtime đúng phiên bản thành tài nguyên tĩnh.
    // Trỏ wasmPaths vào /public khiến Vite dev cố biến đổi worker .mjs và gây lỗi.
    ort.env.wasm.wasmPaths = { wasm: wasmUrl, mjs: wasmModuleUrl };
    modelsPromise = Promise.all(MODEL_PATHS.map(async ({ path, scale }) => ({
      session: await ort.InferenceSession.create(path, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      }),
      scale,
    }))).catch((error) => {
      modelsPromise = null;
      throw error;
    });
  }
  return modelsPromise;
};

/** Cắt vùng mặt theo đúng tỉ lệ và thứ tự màu BGR của MiniFASNet. */
const makeInput = (
  video: HTMLVideoElement,
  face: { x: number; y: number; width: number; height: number },
  scale: number,
): ort.Tensor => {
  const sourceWidth = video.videoWidth;
  const sourceHeight = video.videoHeight;
  if (!sourceWidth || !sourceHeight || face.width <= 0 || face.height <= 0) {
    throw new Error('Camera chưa cung cấp khung hình hợp lệ cho kiểm tra PAD.');
  }

  const boundedScale = Math.min(scale, (sourceHeight - 1) / face.height, (sourceWidth - 1) / face.width);
  const cropWidth = face.width * boundedScale;
  const cropHeight = face.height * boundedScale;
  const centerX = face.x + face.width / 2;
  const centerY = face.y + face.height / 2;
  // Giống bộ cắt tham chiếu: nếu crop chạm mép, dịch cả vùng vào trong thay vì
  // làm hẹp vùng crop. Việc này giữ khuôn mặt ở cùng tỷ lệ với dữ liệu huấn luyện.
  let left = centerX - cropWidth / 2;
  let top = centerY - cropHeight / 2;
  let right = centerX + cropWidth / 2;
  let bottom = centerY + cropHeight / 2;
  if (left < 0) { right -= left; left = 0; }
  if (top < 0) { bottom -= top; top = 0; }
  if (right > sourceWidth - 1) { left -= right - sourceWidth + 1; right = sourceWidth - 1; }
  if (bottom > sourceHeight - 1) { top -= bottom - sourceHeight + 1; bottom = sourceHeight - 1; }
  left = Math.max(0, Math.floor(left));
  top = Math.max(0, Math.floor(top));
  right = Math.min(sourceWidth, Math.ceil(right) + 1);
  bottom = Math.min(sourceHeight, Math.ceil(bottom) + 1);

  const canvas = document.createElement('canvas');
  canvas.width = IMAGE_SIZE;
  canvas.height = IMAGE_SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Không khởi tạo được vùng xử lý ảnh PAD.');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(video, left, top, right - left, bottom - top, 0, 0, IMAGE_SIZE, IMAGE_SIZE);
  const pixels = context.getImageData(0, 0, IMAGE_SIZE, IMAGE_SIZE).data;
  const tensorData = new Float32Array(3 * IMAGE_SIZE * IMAGE_SIZE);
  const planeSize = IMAGE_SIZE * IMAGE_SIZE;

  for (let index = 0; index < planeSize; index += 1) {
    const rgbaIndex = index * 4;
    // Bộ ONNX MiniFASNet được dùng ở đây nhận BGR float32 giữ dải pixel 0..255.
    // Không chia 255: mã kiểm thử ONNX tham chiếu chuyển trực tiếp ảnh OpenCV sang float32.
    tensorData[index] = pixels[rgbaIndex + 2];
    tensorData[planeSize + index] = pixels[rgbaIndex + 1];
    tensorData[planeSize * 2 + index] = pixels[rgbaIndex];
  }
  return new ort.Tensor('float32', tensorData, [1, 3, IMAGE_SIZE, IMAGE_SIZE]);
};

const softmax = (logits: ArrayLike<number>): [number, number, number] => {
  if (logits.length < 3) throw new Error('Mô hình PAD trả về dữ liệu không hợp lệ.');
  const max = Math.max(logits[0], logits[1], logits[2]);
  const values = [0, 1, 2].map((index) => Math.exp(logits[index] - max));
  const sum = values.reduce((total, value) => total + value, 0);
  return [values[0] / sum, values[1] / sum, values[2] / sum];
};

/**
 * Chạy ensemble PAD trên một khung hình trong RAM của trình duyệt.
 * MiniFASNet gốc dùng lớp 1 cho người thật; lớp 0 và 2 là nhóm giả mạo.
 * Không suy diễn lớp 0/2 riêng thành ảnh giấy hay video nếu model không công bố nhãn đó.
 */
export const checkFacePresentation = async (
  video: HTMLVideoElement,
  face: { x: number; y: number; width: number; height: number },
): Promise<FacePadResult> => {
  const models = await loadModels();
  const inputs = models.map(({ scale }) => makeInput(video, face, scale));
  const results = await Promise.all(models.map(async ({ session }, index) => {
    const input = inputs[index];
    const output = await session.run({ [session.inputNames[0]]: input });
    return softmax(output[session.outputNames[0]].data as ArrayLike<number>);
  }));

  const average = (index: number) => results.reduce((sum, scores) => sum + scores[index], 0) / results.length;
  const realScore = average(1);
  const spoofScore = average(0) + average(2);
  const modelsAgreeOnSpoof = results.length === MODEL_PATHS.length && results.every((scores) => {
    const modelSpoofScore = scores[0] + scores[2];
    return modelSpoofScore >= 0.95 && modelSpoofScore - scores[1] >= 0.55;
  });

  // Chỉ coi là tấn công khi cả hai model cùng có điểm giả mạo rất cao.
  // Khi model bất đồng/điểm trung gian, trả về trạng thái chưa chắc chắn để Kiosk tự thử lại.
  return {
    crops: inputs.map(input => btoa(String.fromCharCode(...(input.data as Float32Array)))),
    isLive: realScore >= 0.82 && realScore - spoofScore >= 0.25,
    isSpoof: modelsAgreeOnSpoof,
    realScore,
    spoofScore,
  };
};
