/**
 * [Chấm công & FaceID Kiosk] Hộp thoại HR trực tiếp thu thập 3–5 mẫu khuôn mặt bằng camera và lưu vector mã hóa AES-256-GCM.
 * @author nat
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
// Chỉ tải thư viện trích xuất đặc trưng khi mở quy trình đăng ký khuôn mặt.
const loadFaceApi = () => import('@vladmandic/face-api');
import {
  X,
  ShieldCheck,
  Camera,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Loader2,
  FileText,
  UserCheck,
  Lock,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { faceApi } from '../../api/face';
import { UserItem } from '../../types/user';
import { useDialogA11y } from '../../hooks/useDialogA11y';

interface FaceEnrollmentModalProps {
  user: UserItem | null;
  isOpen: boolean;
  onClose: () => void;
  onEnrollmentSuccess: () => void;
}

type EnrollmentStep = 'CONSENT' | 'CAPTURE' | 'SUCCESS';

interface SampleItem {
  index: number;
  label: string;
  descriptor: number[];
  capturedAt: string;
  previewDataUrl?: string;
}

interface FaceFrameQuality {
  acceptable: boolean;
  guidance: string;
}

// Kiểm tra khung hình trước khi lưu mẫu: mặt đủ lớn, đủ sáng và đủ nét.
const inspectFaceFrame = (
  video: HTMLVideoElement,
  box: { x: number; y: number; width: number; height: number }
): FaceFrameQuality => {
  if (!video.videoWidth || !video.videoHeight) return { acceptable: false, guidance: 'Đang chờ hình ảnh từ camera.' };
  if (box.height / video.videoHeight < 0.22) return { acceptable: false, guidance: 'Hãy tiến gần camera hơn để khuôn mặt rõ hơn.' };

  // Đo độ sáng trên vùng khuôn mặt đã phát hiện; không tính nền tối phía sau,
  // vì nền có thể làm độ sáng trung bình thấp giả, nhất là với camera trước điện thoại.
  const insetX = box.width * 0.06;
  const insetY = box.height * 0.04;
  const sourceWidth = Math.max(1, Math.min(video.videoWidth - box.x - insetX, box.width - insetX * 2));
  const sourceHeight = Math.max(1, Math.min(video.videoHeight - box.y - insetY, box.height - insetY * 2));
  const sourceX = Math.max(0, Math.min(video.videoWidth - sourceWidth, box.x + insetX));
  const sourceY = Math.max(0, Math.min(video.videoHeight - sourceHeight, box.y + insetY));
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return { acceptable: false, guidance: 'Không kiểm tra được chất lượng hình. Hãy thử lại camera.' };

  context.drawImage(video, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, 64, 64);
  const { data } = context.getImageData(0, 0, 64, 64);
  // Thu nhỏ vùng mặt về 64×64 để đo sáng và độ nét với chi phí xử lý thấp.
  const luminance = new Float32Array(64 * 64);
  let totalLight = 0;
  for (let i = 0; i < luminance.length; i += 1) {
    const pixel = i * 4;
    const value = 0.299 * data[pixel] + 0.587 * data[pixel + 1] + 0.114 * data[pixel + 2];
    luminance[i] = value;
    totalLight += value;
  }
  const averageLight = totalLight / luminance.length;
  if (averageLight < 48) return { acceptable: false, guidance: 'Khuôn mặt còn tối. Hãy quay mặt về phía đèn hoặc cửa sổ rồi chờ camera tự điều chỉnh.' };
  if (averageLight > 245) return { acceptable: false, guidance: 'Khuôn mặt bị lóa. Hãy tránh để đèn chiếu thẳng vào camera.' };

  // Phương sai Laplacian ước lượng độ nét; giá trị thấp thường là ảnh bị nhòe.
  let laplacianTotal = 0;
  let laplacianSquaredTotal = 0;
  let samples = 0;
  for (let y = 1; y < 63; y += 1) {
    for (let x = 1; x < 63; x += 1) {
      const i = y * 64 + x;
      const laplacian = 4 * luminance[i] - luminance[i - 1] - luminance[i + 1] - luminance[i - 64] - luminance[i + 64];
      laplacianTotal += laplacian;
      laplacianSquaredTotal += laplacian * laplacian;
      samples += 1;
    }
  }
  const sharpness = laplacianSquaredTotal / samples - (laplacianTotal / samples) ** 2;
  if (sharpness < 22) return { acceptable: false, guidance: 'Ảnh đang mờ. Hãy giữ đầu và camera yên một chút.' };
  return { acceptable: true, guidance: 'Ánh sáng và độ rõ phù hợp.' };
};

export const FaceEnrollmentModal: React.FC<FaceEnrollmentModalProps> = ({
  user,
  isOpen,
  onClose,
  onEnrollmentSuccess,
}) => {
  const { user: currentUser } = useAuth();
  // HR/CEO đăng ký trực tiếp; nhân viên tự gửi yêu cầu cần người HR chứng kiến và duyệt.
  const isHrOrCeo = ['CEO', 'HR_MANAGER'].includes(currentUser?.role || '');
  const isSelfSubmission = currentUser?._id === user?._id && !isHrOrCeo;

  // Stepper state
  const [step, setStep] = useState<EnrollmentStep>('CONSENT');

  // Consent checkbox
  const [hasSubjectConsent, setHasSubjectConsent] = useState(false);
  const [hasHrWitnessedConsent, setHasHrWitnessedConsent] = useState(false);
  // Chỉ cho thu mẫu khi có đồng ý của chủ thể và đủ điều kiện chứng kiến theo vai trò.
  const hasAgreedConsent = hasSubjectConsent && (isSelfSubmission || hasHrWitnessedConsent);

  // Model loading & Camera states
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectionFailedRef = useRef(false);

  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [detectionError, setDetectionError] = useState<string | null>(null);

  // Realtime Detection metrics
  const [facesCount, setFacesCount] = useState<number>(0);
  const [currentFaceDescriptor, setCurrentFaceDescriptor] = useState<Float32Array | null>(null);
  const [poseReady, setPoseReady] = useState(false);
  const [faceQuality, setFaceQuality] = useState<FaceFrameQuality>({ acceptable: false, guidance: 'Đưa khuôn mặt vào giữa khung hình.' });
  const [currentFaceBox, setCurrentFaceBox] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const [poseProgress, setPoseProgress] = useState(0);
  const poseSideRef = useRef<number>(0);
  const poseStableFramesRef = useRef(0);
  const autoCapturedStageRef = useRef(-1);

  // Samples collection (Target: 3 samples)
  const [samples, setSamples] = useState<SampleItem[]>([]);
  const targetSampleCount = 3;

  // Submitting state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Dừng camera và giải phóng toàn bộ MediaStream tracks
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          console.warn('Lỗi stop stream track:', e);
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const s = videoRef.current.srcObject as MediaStream;
      s.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch (e) {
          console.warn('Lỗi stop video track:', e);
        }
      });
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCurrentFaceDescriptor(null);
    setFacesCount(0);
  }, []);

  const dialogRef = useDialogA11y<HTMLDivElement>(isOpen && Boolean(user), () => {
    stopCamera();
    onClose();
  });

  // Tự động tắt Camera khi component unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Đặt lại trạng thái khi mở hoặc đóng hộp thoại lấy mẫu
  useEffect(() => {
    if (isOpen) {
      setStep('CONSENT');
      setHasSubjectConsent(false);
      setHasHrWitnessedConsent(false);
      setSamples([]);
      setFaceQuality({ acceptable: false, guidance: 'Đưa khuôn mặt vào giữa khung hình.' });
      setCurrentFaceBox(null);
      poseSideRef.current = 0;
      poseStableFramesRef.current = 0;
      autoCapturedStageRef.current = -1;
      setPoseProgress(0);
      setSubmitError(null);
      setCameraError(null);
      setDetectionError(null);
    } else {
      stopCamera();
    }
  }, [isOpen, stopCamera]);

  // Khởi động Camera & Nạp Models FaceAPI
  const startCameraAndModels = useCallback(async () => {
    setLoadingModels(true);
    setCameraError(null);
    setDetectionError(null);
    detectionFailedRef.current = false;
    let acquiredStream: MediaStream | null = null;

    try {
      if (!window.isSecureContext) {
        throw new Error('INSECURE_CONTEXT');
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('CAMERA_UNAVAILABLE');
      }

      // Xin quyền camera ngay sau thao tác chạm của nhân viên; tải mô hình trước
      // có thể làm trình duyệt di động mất ngữ cảnh xin quyền.
      const cameraPromise = navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: { ideal: 'user' },
        },
        audio: false,
      }).then((stream) => {
        acquiredStream = stream;
        return stream;
      });

      const stream = await cameraPromise;
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Chỉ tải mô hình sau khi đã hiện yêu cầu cấp quyền và khung xem trực tiếp sẵn sàng.
      if (!modelsLoaded) {
        const faceapi = await loadFaceApi();
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri('/models'),
          faceapi.nets.tinyFaceDetector.loadFromUri('/models'),
          faceapi.nets.faceLandmark68Net.loadFromUri('/models'),
          faceapi.nets.faceRecognitionNet.loadFromUri('/models'),
        ]);
        setModelsLoaded(true);
      }
      setDetectionError(null);
      setCameraActive(true);
    } catch (err: unknown) {
      console.error('Lỗi khởi động camera hoặc nạp model FaceAPI:', err);
      if (streamRef.current || acquiredStream) stopCamera();
      const errorName = err instanceof Error ? err.name : '';
      const errorMessage = err instanceof Error ? err.message : '';
      const friendlyMessage = errorMessage === 'INSECURE_CONTEXT'
        ? 'Trang hiện không chạy bằng HTTPS nên trình duyệt chặn camera. Hãy mở liên kết HTTPS của hệ thống.'
        : errorMessage === 'CAMERA_UNAVAILABLE'
          ? 'Trình duyệt này chưa hỗ trợ camera. Hãy mở trang bằng Safari hoặc Chrome đầy đủ, không mở trong trình duyệt bên trong ứng dụng.'
          : errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError'
            ? 'Camera chưa được cho phép. Hãy mở trang bằng Safari hoặc Chrome, vào Cài đặt trang web và cho phép Camera rồi bấm Thử lại.'
            : errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError'
              ? 'Không tìm thấy camera trước trên thiết bị này. Hãy kiểm tra camera hoặc dùng máy tính tại văn phòng.'
              : errorName === 'NotReadableError' || errorName === 'TrackStartError'
                ? 'Camera đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng gọi video rồi thử lại.'
                : errorName === 'OverconstrainedError'
                  ? 'Camera không hỗ trợ độ phân giải yêu cầu. Hãy thử lại hoặc dùng thiết bị khác.'
                  : 'Chưa mở được camera. Hãy thử Safari hoặc Chrome, kiểm tra quyền Camera và đóng ứng dụng khác đang dùng camera.';
      setCameraError(friendlyMessage);
    } finally {
      setLoadingModels(false);
    }
  }, [modelsLoaded, stopCamera]);

  const recordSample = useCallback((descriptor: Float32Array, sampleIndex: number, faceBox: { x: number; y: number; width: number; height: number }) => {
    poseStableFramesRef.current = 0;
    setPoseReady(false);
    setCurrentFaceDescriptor(null);
    setPoseProgress(0);
    let previewUrl: string | undefined;
    if (videoRef.current) {
      const snapCanvas = document.createElement('canvas');
      snapCanvas.width = 256;
      snapCanvas.height = 256;
      const ctx = snapCanvas.getContext('2d');
      if (ctx) {
        const video = videoRef.current;
        const cropSize = Math.max(faceBox.width, faceBox.height) * 1.25;
        const sourceX = Math.max(0, Math.min(video.videoWidth - cropSize, faceBox.x + faceBox.width / 2 - cropSize / 2));
        const sourceY = Math.max(0, Math.min(video.videoHeight - cropSize, faceBox.y + faceBox.height / 2 - cropSize / 2));
        ctx.drawImage(video, sourceX, sourceY, cropSize, cropSize, 0, 0, snapCanvas.width, snapCanvas.height);
        previewUrl = snapCanvas.toDataURL('image/jpeg', 0.6);
      }
    }
    const sampleLabels = [
      'Mẫu 1: Nhìn thẳng chính diện',
      'Mẫu 2: Nghiêng đầu nhẹ sang một bên',
      'Mẫu 3: Nghiêng đầu nhẹ sang bên còn lại',
    ];
    setSamples((prev) => {
      if (prev.length !== sampleIndex || prev.length >= targetSampleCount) return prev;
      return [...prev, {
        index: sampleIndex + 1,
        label: sampleLabels[sampleIndex] || `Mẫu số ${sampleIndex + 1}`,
        descriptor: Array.from(descriptor),
        capturedAt: new Date().toLocaleTimeString('vi-VN'),
        previewDataUrl: previewUrl,
      }];
    });
  }, []);

  // Vòng lặp phát hiện khuôn mặt thời gian thực khi Camera active
  useEffect(() => {
    let animationFrameId: number;
    let isDetecting = false;

    const detectLoop = async () => {
      if (
        modelsLoaded &&
        cameraActive &&
        !detectionFailedRef.current &&
        videoRef.current &&
        !videoRef.current.paused &&
        !videoRef.current.ended &&
        step === 'CAPTURE'
      ) {
        if (!isDetecting) {
          isDetecting = true;
          try {
            const video = videoRef.current;
            if (!video) return;
            const faceapi = await loadFaceApi();
            let faceTasks = faceapi.detectAllFaces(
              video,
              new faceapi.SsdMobilenetv1Options({ minConfidence: 0.35 })
            );
            let faceDetections = await faceTasks;
            // Dùng TinyFaceDetector dự phòng cho webcam độ nét thấp.
            if (faceDetections.length === 0) {
              faceTasks = faceapi.detectAllFaces(
                video,
                new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.25 })
              );
              faceDetections = await faceTasks;
            }
            const detections = await faceTasks.withFaceLandmarks().withFaceDescriptors();

            setDetectionError(null);
            setFacesCount(detections.length);

            if (detections.length === 1) {
              const single = detections[0];
              const box = single.detection.box;
              const quality = inspectFaceFrame(video, box);
              setCurrentFaceBox(box);
              setFaceQuality((previous) => previous.acceptable === quality.acceptable && previous.guidance === quality.guidance ? previous : quality);
              setCurrentFaceDescriptor(single.descriptor);
              const points = single.landmarks.positions;
              const eyeCenter = (points[36].x + points[39].x + points[42].x + points[45].x) / 4;
              const eyeWidth = (Math.abs(points[39].x - points[36].x) + Math.abs(points[45].x - points[42].x)) / 2;
              const yaw = eyeWidth > 0 ? (points[30].x - eyeCenter) / eyeWidth : 0;
              // [nat] Ngưỡng nghiêng nhẹ 0.13 và giảm dần 1 bậc khi rung tay để tự chụp mượt trên cả điện thoại
              const poseAligned = samples.length === 0
                ? Math.abs(yaw) < 0.18
                : samples.length === 1
                  ? Math.abs(yaw) > 0.13
                  : poseSideRef.current !== 0
                    ? yaw * poseSideRef.current < -0.13
                    : Math.abs(yaw) > 0.13;
              const ready = poseAligned && quality.acceptable;
              if (samples.length === 1 && ready && poseSideRef.current === 0) poseSideRef.current = Math.sign(yaw);
              setPoseReady(ready);
              const requiredFrames = 3;
              poseStableFramesRef.current = ready
                ? poseStableFramesRef.current + 1
                : Math.max(0, poseStableFramesRef.current - 1);
              setPoseProgress(Math.min(100, Math.round((poseStableFramesRef.current / requiredFrames) * 100)));
              if (ready && poseStableFramesRef.current >= requiredFrames && autoCapturedStageRef.current !== samples.length) {
                autoCapturedStageRef.current = samples.length;
                recordSample(single.descriptor, samples.length, box);
              }
            } else {
              setCurrentFaceDescriptor(null);
              setCurrentFaceBox(null);
              setFaceQuality({ acceptable: false, guidance: detections.length > 1 ? 'Chỉ để một người trước camera khi đăng ký.' : 'Chưa thấy khuôn mặt. Hãy đưa mặt vào giữa khung và đảm bảo không bị che.' });
              setPoseReady(false);
              poseStableFramesRef.current = 0;
              setPoseProgress(0);
            }
          } catch (e) {
            console.error('Lỗi vòng lặp phát hiện khuôn mặt:', e);
            detectionFailedRef.current = true;
            setDetectionError('Bộ nhận diện khuôn mặt chưa phản hồi. Hãy đóng form, mở lại và thử camera lần nữa.');
          } finally {
            isDetecting = false;
          }
        }
      }
      animationFrameId = requestAnimationFrame(detectLoop);
    };

    if (modelsLoaded && cameraActive && step === 'CAPTURE') {
      detectLoop();
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [cameraActive, modelsLoaded, step, samples.length, recordSample]);

  // Dọn dẹp stream khi unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  // Đồng bộ luồng camera vào thẻ video bất cứ khi nào video element sẵn sàng
  useEffect(() => {
    if (step === 'CAPTURE' && videoRef.current && streamRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current
          .play()
          .then(() => setCameraActive(true))
          .catch((e) => console.warn('Lỗi video play khi sync:', e));
      }
    }
  }, [step, loadingModels]);

  // Chuyển sang bước lấy mẫu sau khi đồng ý
  const handleProceedToCapture = async () => {
    if (!hasAgreedConsent) return;
    setStep('CAPTURE');
    // Chờ 1 tick để DOM mount thẻ video trước khi nạp model và stream
    setTimeout(() => {
      startCameraAndModels();
    }, 100);
  };

  // Chụp mẫu khuôn mặt hiện tại
  const handleCaptureSample = (allowAnyPose = false) => {
    if (!currentFaceDescriptor || !currentFaceBox || facesCount !== 1 || !faceQuality.acceptable) return;
    if (!allowAnyPose && !poseReady) return;
    if (samples.length >= targetSampleCount) return;
    autoCapturedStageRef.current = samples.length;
    recordSample(currentFaceDescriptor, samples.length, currentFaceBox);
  };

  // Xóa làm lại toàn bộ mẫu
  const handleResetSamples = () => {
    setSamples([]);
    poseSideRef.current = 0;
    setPoseReady(false);
    setCurrentFaceDescriptor(null);
    poseStableFramesRef.current = 0;
    autoCapturedStageRef.current = -1;
    setPoseProgress(0);
    setSubmitError(null);
  };

  const handleRetakeSample = (index: number) => {
    setSamples((previous) => previous.slice(0, index));
    if (index <= 1) poseSideRef.current = 0;
    poseStableFramesRef.current = 0;
    autoCapturedStageRef.current = -1;
    setPoseReady(false);
    setCurrentFaceDescriptor(null);
    setPoseProgress(0);
  };

  // Hoàn tất lưu trữ và gửi API
  const handleSubmitEnrollment = async () => {
    if (!user || samples.length < targetSampleCount) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const payloadDescriptors = samples.map((s) => s.descriptor);
      await faceApi.enrollFace(user._id, {
        descriptors: payloadDescriptors,
        hasConsent: true,
        subjectConsentConfirmed: true,
        hrWitnessConfirmed: isHrOrCeo,
        consentPolicyVersion: 'v2026.1',
        modelName: 'face-api-ssd-mobilenetv1',
        modelVersion: '1.0',
      });

      stopCamera();
      setStep('SUCCESS');
      onEnrollmentSuccess();
    } catch (err: unknown) {
      console.error('Lỗi gửi API lấy mẫu FaceID:', err);
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Không thể lưu trữ mẫu sinh trắc học vào hệ thống';
      setSubmitError(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen || !user) return null;

  return createPortal(
      <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm animate-fadeIn sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="face-enrollment-dialog-title"
      ref={dialogRef}
    >
      <div className="relative flex max-h-[100dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-surface pb-[env(safe-area-inset-bottom)] text-fg shadow-md sm:max-h-[92vh] sm:rounded-3xl sm:pb-0 max-w-3xl">
        {/* Phần đầu hộp thoại */}
        <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-4 bg-surface shrink-0 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-line text-fg shadow-sm sm:h-11 sm:w-11">
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 id="face-enrollment-dialog-title" className="flex flex-col items-start gap-1 text-sm font-black text-fg font-display sm:flex-row sm:items-center sm:gap-2 sm:text-base">
                Đăng Ký Sinh Trắc Học Khuôn Mặt (FaceID)
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-primary text-white border border-line font-bold uppercase tracking-wider sm:text-[11px] sm:px-2.5">
                  Luật BVDLCN 91/2025
                </span>
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted font-medium">
                Nhân sự: <span className="text-fg font-bold">{user.fullName}</span> ({user.employeeCode}) • Giám sát trực tiếp bởi HR
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Đóng đăng ký FaceID"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-line p-2 text-fg shadow-sm transition hover:bg-surface-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Stepper Progress Bar */}
        <div className="grid grid-cols-3 items-center gap-2 border-b border-line bg-surface-2 px-3 py-3 text-[10px] font-bold sm:flex sm:justify-between sm:px-6 sm:text-xs">
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span
              className={`flex items-center justify-center w-6 h-6 rounded-lg font-black text-xs border border-line ${
                step === 'CONSENT'
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface text-fg'
              }`}
            >
              1
            </span>
            <span className={`leading-tight ${step === 'CONSENT' ? 'font-black text-fg' : 'text-muted'}`}>
              <span className="sm:hidden">Đồng ý</span>
              <span className="hidden sm:inline">Chấp thuận BVDLCN</span>
            </span>
          </div>
          <ArrowRight className="hidden h-4 w-4 justify-self-center text-muted sm:block" />
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span
              className={`flex items-center justify-center w-6 h-6 rounded-lg font-black text-xs border border-line ${
                step === 'CAPTURE'
                  ? 'bg-primary text-white shadow-sm'
                  : step === 'SUCCESS'
                  ? 'bg-surface text-fg'
                  : 'bg-surface-2 text-muted'
              }`}
            >
              2
            </span>
            <span className={`leading-tight ${step === 'CAPTURE' ? 'font-black text-fg' : 'text-muted'}`}>
              <span className="sm:hidden">Chụp 3 mẫu</span>
              <span className="hidden sm:inline">Thu thập 3 mẫu có HR</span>
            </span>
          </div>
          <ArrowRight className="hidden h-4 w-4 justify-self-center text-muted sm:block" />
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <span
              className={`flex items-center justify-center w-6 h-6 rounded-lg font-black text-xs border border-line ${
                step === 'SUCCESS'
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-2 text-muted'
              }`}
            >
              3
            </span>
            <span className={`leading-tight ${step === 'SUCCESS' ? 'font-black text-fg' : 'text-muted'}`}>
              <span className="sm:hidden">Lưu mẫu</span>
              <span className="hidden sm:inline">Mã hóa & Lưu trữ</span>
            </span>
          </div>
        </div>

        {/* Nội dung chính hộp thoại */}
        <div className="min-h-0 overflow-y-auto space-y-4 p-4 pb-5 sm:p-6">
          {/* ===================== STEP 1: CONSENT VIEW ===================== */}
          {step === 'CONSENT' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl border border-line bg-amber-500/10 flex items-start gap-3">
                <FileText className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-fg leading-relaxed">
                  <span className="font-bold text-amber-700">Căn cứ pháp lý:</span> Khoản 1 Điều 11 & Điều 13 Luật Bảo vệ Dữ liệu Cá nhân số 91/2025/QH15. Dữ liệu sinh trắc học khuôn mặt là dữ liệu cá nhân nhạy cảm, chỉ được thu thập khi có sự đồng ý minh thị tự nguyện của chủ thể dữ liệu và phải được bảo vệ nghiêm ngặt.
                </div>
              </div>

              {/* Thông tin xác lập */}
              <div className="grid grid-cols-1 gap-3 text-xs bg-surface-2 p-3.5 rounded-2xl border border-line sm:grid-cols-2">
                <div>
                  <span className="text-muted font-bold">Chủ thể dữ liệu (Người lao động):</span>
                  <p className="font-black text-fg mt-0.5 text-sm">
                    {user.fullName} ({user.employeeCode})
                  </p>
                </div>
                <div>
                  <span className="text-muted font-bold">Cán bộ Nhân sự giám sát lấy mẫu:</span>
                  <p className="font-black text-accent mt-0.5 text-sm">
                    {currentUser?.fullName} ({currentUser?.role})
                  </p>
                </div>
              </div>

              {/* 4 Điều khoản cam kết minh thị */}
              <div className="space-y-3">
                <h4 className="text-xs font-black uppercase tracking-wider text-fg font-display">
                  Điều khoản Xử lý Dữ liệu Sinh trắc học (Phiên bản v2026.1)
                </h4>

                <div className="space-y-2 text-xs text-fg">
                  <div className="p-3 rounded-xl bg-surface border border-line flex gap-2.5 shadow-sm">
                    <span className="font-black text-accent">1.</span>
                    <div>
                      <strong className="text-fg font-bold">Bản chất dữ liệu thu thập:</strong> Hệ thống chỉ trích xuất và lưu trữ dữ liệu đặc trưng khuôn mặt đã mã hóa.{' '}
                      <span className="text-emerald-600 font-bold">
                        Tuyệt đối KHÔNG lưu trữ hình ảnh khuôn mặt gốc trên máy chủ.
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-surface border border-line flex gap-2.5 shadow-sm">
                    <span className="font-black text-accent">2.</span>
                    <div>
                      <strong className="text-fg font-bold">Mục đích sử dụng duy nhất:</strong> Phục vụ điểm danh, xác thực danh tính chấm công hàng ngày tại thiết bị Kiosk nội bộ. Tuyệt đối không dùng cho mục đích thương mại, theo dõi ngoài giờ làm việc hoặc chia sẻ cho bên thứ ba.
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-surface border border-line flex gap-2.5 shadow-sm">
                    <span className="font-black text-accent">3.</span>
                    <div>
                      <strong className="text-fg font-bold">Mã hóa bảo mật đa tầng:</strong> Dữ liệu sinh trắc học được mã hóa an toàn trước khi lưu trữ và tách biệt hoàn toàn theo từng doanh nghiệp.
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-surface border border-line flex gap-2.5 shadow-sm">
                    <span className="font-black text-accent">4.</span>
                    <div>
                      <strong className="text-fg font-bold">Quyền rút lại sự đồng ý:</strong> Theo Khoản 2 Điều 14 Luật BVDLCN, chủ thể dữ liệu có quyền rút lại đồng ý bất cứ lúc nào. Khi rút lại đồng ý, hệ thống sẽ{' '}
                      <span className="text-rose-600 font-bold">
                        xóa vĩnh viễn dữ liệu khuôn mặt ngay lập tức
                      </span>{' '}
                      và chuyển hình thức chấm công sang định vị GPS.
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-surface-2 p-4 space-y-3">
                <p className="text-sm font-bold text-fg">{user?.fullName || 'Nhân viên'} vui lòng đọc và tự xác nhận trên màn hình này.</p>
                <label className="flex min-h-11 items-start gap-3 cursor-pointer py-1">
                  <input type="checkbox" checked={hasSubjectConsent} onChange={(event) => setHasSubjectConsent(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-lime" />
                  <span className="text-sm leading-relaxed text-fg">Tôi đồng ý cho PeopleInsight AI sử dụng dữ liệu đặc trưng khuôn mặt để xác minh chấm công theo nội dung ở trên. Tôi có thể yêu cầu rút lại sự đồng ý.</span>
                </label>
                {!isSelfSubmission && <label className="flex min-h-11 items-start gap-3 cursor-pointer py-1">
                  <input type="checkbox" checked={hasHrWitnessedConsent} onChange={(event) => setHasHrWitnessedConsent(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-lime" />
                  <span className="text-sm leading-relaxed text-fg">Tôi, {currentUser?.fullName || 'cán bộ nhân sự'}, xác nhận đã giải thích mục đích và trực tiếp chứng kiến nhân viên xác nhận.</span>
                </label>}
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs leading-relaxed text-sky-950" role="note">
                <strong>Dùng điện thoại?</strong> Hãy mở trang bằng Safari trên iPhone hoặc Chrome trên Android. Tránh mở từ cửa sổ xem nhanh bên trong Zalo, Facebook hay ứng dụng khác; khi được hỏi, chọn <strong>Cho phép Camera</strong>.
              </div>

              {/* Action Button */}
              <div className="grid grid-cols-1 gap-2 pt-2 sm:flex sm:justify-end sm:gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-11 w-full px-4 py-2 text-sm font-bold text-fg border border-line rounded-xl hover:bg-surface-2 transition cursor-pointer shadow-sm sm:w-auto"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  disabled={!hasAgreedConsent}
                  onClick={handleProceedToCapture}
                  className={`min-h-12 w-full px-5 py-2.5 text-sm font-black rounded-xl border border-line flex items-center justify-center gap-2 transition cursor-pointer uppercase tracking-wider sm:w-auto ${
                    hasAgreedConsent
                      ? 'bg-primary text-white shadow-sm'
                      : 'bg-surface-2 text-muted border-line/50 cursor-not-allowed opacity-50'
                  }`}
                >
                  Xác nhận & Bắt đầu Lấy mẫu trực tiếp
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ===================== STEP 2: CAMERA CAPTURE ===================== */}
          {step === 'CAPTURE' && (
            <div className="space-y-4">
              {/* Hướng dẫn lấy mẫu trực tiếp */}
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-amber-400/20 border border-line text-xs text-fg font-bold shadow-sm">
                <div className="flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-amber-700 shrink-0" />
                  <span>
                    {isSelfSubmission
                      ? 'YÊU CẦU CHỜ DUYỆT: Mẫu được mã hóa và gửi CEO/HR xem xét; chưa dùng để chấm công cho đến khi được duyệt.'
                      : 'HR GIÁM SÁT TRỰC TIẾP: Lấy mẫu bằng camera tại văn phòng; không tải ảnh lên hay gửi ảnh từ xa.'}
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-xl bg-surface border border-line text-fg font-mono font-black text-xs shadow-sm">
                  {samples.length}/{targetSampleCount} Mẫu
                </span>
              </div>

              {/* Lỗi Camera */}
              {cameraError && (
                <div role="alert" className="p-3.5 rounded-2xl bg-rose-500/10 border border-line text-rose-700 text-xs flex flex-col sm:flex-row sm:items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{cameraError}</span>
                  <button
                    onClick={startCameraAndModels}
                    className="ml-auto inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 underline font-bold hover:text-rose-900 cursor-pointer"
                  >
                    Thử lại
                  </button>
                </div>
              )}

              {detectionError && (
                <div role="alert" className="p-3 rounded-xl bg-rose-500/10 border border-line text-rose-700 text-xs flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{detectionError}</span>
                </div>
              )}

              {/* Lỗi Submit */}
              {submitError && (
                <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-line text-rose-700 text-xs flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Khung Camera View & Detections */}
              <div className="relative aspect-video w-full max-h-[340px] rounded-2xl overflow-hidden bg-black border border-line flex items-center justify-center shadow-sm">
                {/* Thẻ Video luôn luôn hiện diện trong DOM để sẵn sàng nhận luồng camera */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover -scale-x-100"
                />

                {/* Overlay khi đang nạp mô hình AI */}
                {loadingModels && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-black/80 backdrop-blur-sm text-white text-xs font-bold">
                    <Loader2 className="w-8 h-8 animate-spin text-lime" />
                    <span>Đang nạp mạng nơ-ron MobileNet & khởi động camera...</span>
                  </div>
                )}

                {/* Vùng hướng dẫn định vị khuôn mặt (Oval Target) */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div
                    className={`w-48 h-64 rounded-[999px] border-4 border-dashed transition-all duration-300 ${
                      facesCount === 1 && poseReady
                        ? 'border-lime shadow-[0_0_25px_rgba(204,255,0,0.6)]'
                        : facesCount > 1
                        ? 'border-rose-500 shadow-[0_0_25px_rgba(244,63,94,0.6)]'
                        : 'border-white/50'
                    }`}
                  />
                </div>

                {/* Badge trạng thái khuôn mặt thời gian thực */}
                <div className="absolute top-3 left-3 flex items-center gap-2 pointer-events-none">
                    {facesCount === 1 ? (
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary text-white border border-line text-xs font-black shadow-sm">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {!faceQuality.acceptable ? 'Đang kiểm tra ánh sáng' : poseReady ? 'Đúng tư thế · có thể lấy mẫu' : 'Đang căn chỉnh tư thế'}
                    </span>
                  ) : facesCount > 1 ? (
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500 text-white border border-line text-xs font-black shadow-sm">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Cảnh báo: Có {facesCount} người (chỉ cho phép 1)
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-surface border border-line text-fg text-xs font-bold shadow-sm">
                      <RefreshCw className="w-3 h-3 animate-spin text-accent" />
                      {cameraActive ? 'Đang tìm khuôn mặt...' : 'Đang bật camera...'}
                    </span>
                  )}
                </div>

                {/* Gợi ý góc chụp theo mẫu hiện tại */}
                <div className="absolute bottom-3 inset-x-0 mx-auto w-fit pointer-events-none">
                  <div className="px-4 py-1.5 rounded-full bg-surface border border-line text-fg text-xs font-black shadow-sm">
                    <span className="inline-flex items-center gap-2">
                      {samples.length === 1 ? <ArrowLeft className="w-4 h-4" /> : samples.length === 2 ? <ArrowRight className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                      {samples.length === 0 && 'Nhìn thẳng vào camera'}
                      {samples.length === 1 && 'Từ từ nghiêng đầu sang một bên'}
                      {samples.length === 2 && 'Nghiêng đầu sang bên còn lại'}
                      {samples.length < 3 && '· giữ yên khi thấy thanh tiến độ đầy'}
                    </span>
                    {samples.length >= 3 && 'Đã lấy đủ 3 góc nhìn · Có thể lưu đăng ký'}
                  </div>
                </div>
              </div>

              {samples.length < targetSampleCount && (
                <div className="space-y-1" role="status" aria-live="polite">
                  <div className="flex flex-wrap justify-between gap-x-2 text-xs text-muted">
                    <span>{facesCount !== 1 || !faceQuality.acceptable ? faceQuality.guidance : poseReady ? 'Tư thế phù hợp · đang giữ ổn định' : 'Điều chỉnh nhẹ theo hướng dẫn'}</span>
                    <span className="shrink-0">{facesCount !== 1 ? 'Chờ khuôn mặt' : !faceQuality.acceptable ? 'Chờ đủ sáng' : `${poseProgress}%`}</span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-2 overflow-hidden" role="progressbar" aria-valuenow={poseProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Độ ổn định tư thế khuôn mặt">
                    <div className="h-full bg-primary transition-[width] duration-150" style={{ width: `${poseProgress}%` }} />
                  </div>
                </div>
              )}

              {/* Danh sách 3 mẫu đã chụp & nút Chụp */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:gap-3">
                {[0, 1, 2].map((idx) => {
                  const sample = samples[idx];
                  return (
                    <div
                      key={idx}
                      className={`relative p-3 rounded-2xl border border-line transition-all shadow-sm ${
                        sample
                          ? 'bg-emerald-50/50 dark:bg-emerald-950/20'
                          : idx === samples.length
                          ? 'bg-accent/10 ring-2 ring-accent'
                          : 'bg-surface-2 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-black text-fg font-display">
                          Mẫu #{idx + 1}
                        </span>
                        {sample ? (
                          <span className="text-[10px] text-white font-bold flex items-center gap-1 bg-primary px-2 py-0.5 rounded-md border border-line">
                            <CheckCircle2 className="w-3 h-3 text-current" /> Đã lấy
                          </span>
                        ) : (
                          <span className="text-[10px] text-muted font-bold">Chờ chụp</span>
                        )}
                      </div>

                      {sample?.previewDataUrl ? (
                        <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-line mb-1">
                          <img
                            src={sample.previewDataUrl}
                            alt={`Mẫu ${idx + 1}`}
                            className="w-full h-full object-cover -scale-x-100"
                          />
                          <div className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/80 text-[10px] font-mono font-bold text-white">
                            {sample.capturedAt}
                          </div>
                        </div>
                      ) : (
                        <div className="aspect-[4/3] rounded-xl border-2 border-dashed border-line bg-surface flex items-center justify-center text-muted text-xs font-bold">
                          {idx === samples.length ? 'Đang chờ chụp' : 'Trống'}
                        </div>
                      )}
                      {sample && (
                        <button
                          type="button"
                          onClick={() => handleRetakeSample(idx)}
                          disabled={submitting}
                          className="mt-1 inline-flex min-h-10 items-center px-2 text-xs font-semibold text-accent underline underline-offset-2 disabled:opacity-50"
                        >
                          Chụp lại góc này
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 border-t border-line pt-3 sm:flex sm:items-center sm:justify-between">
                <div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1 sm:flex sm:items-center">
                  {samples.length < targetSampleCount && (
                    <button
                      type="button"
                      onClick={() => handleCaptureSample(true)}
                      disabled={!currentFaceDescriptor || facesCount !== 1 || !faceQuality.acceptable || submitting}
                      className="col-span-2 min-h-11 px-3.5 text-xs font-bold text-white bg-primary border border-line rounded-xl shadow-sm transition cursor-pointer disabled:opacity-40 sm:col-span-1 flex items-center justify-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Chụp mẫu #{samples.length + 1} ngay</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetSamples}
                    disabled={samples.length === 0 || submitting}
                    className="min-h-11 px-2 text-[11px] font-bold text-fg border border-line rounded-xl hover:bg-surface-2 transition cursor-pointer shadow-sm disabled:opacity-40 sm:px-3.5 sm:text-xs"
                  >
                    Chụp lại từ đầu
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setStep('CONSENT');
                    }}
                    className="min-h-11 px-2 text-[11px] font-bold text-fg border border-line rounded-xl hover:bg-surface-2 transition cursor-pointer shadow-sm sm:px-3.5 sm:text-xs"
                  >
                    Xem lại điều khoản
                  </button>
                </div>

                <div className="col-span-2 grid grid-cols-2 gap-2 sm:col-span-1 sm:flex sm:items-center sm:gap-3">
                  {samples.length < targetSampleCount ? (
                    <button
                      type="button"
                      disabled={facesCount !== 1 || !currentFaceDescriptor || !poseReady}
                      onClick={() => handleCaptureSample()}
                      className={`min-h-11 px-3 py-2.5 text-xs font-black rounded-xl border border-line flex items-center justify-center gap-2 transition cursor-pointer uppercase tracking-wider ${facesCount === 1 && currentFaceDescriptor && faceQuality.acceptable && !poseReady ? 'col-span-1' : 'col-span-2'} sm:col-span-1 ${
                        facesCount === 1 && currentFaceDescriptor && poseReady
                          ? 'bg-primary text-white shadow-sm'
                          : 'bg-surface-2 text-muted border-line/50 cursor-not-allowed opacity-50'
                      }`}
                    >
                      <Camera className="w-4 h-4" />
                      {poseReady ? `Lấy mẫu ${samples.length + 1}` : 'Điều chỉnh tư thế'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleSubmitEnrollment}
                      className="col-span-2 min-h-11 px-4 py-2.5 text-xs font-black text-white bg-primary border border-line rounded-xl shadow-sm flex items-center justify-center gap-2 transition cursor-pointer uppercase tracking-wider sm:col-span-1"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-current" />
                          Đang mã hóa &amp; Lưu trữ an toàn...
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4 text-current" />
                          Hoàn tất Đăng ký & Mã hóa Dữ liệu
                        </>
                      )}
                    </button>
                  )}
                  {samples.length < targetSampleCount && facesCount === 1 && currentFaceDescriptor && faceQuality.acceptable && !poseReady && (
                    <button
                      type="button"
                      onClick={() => handleCaptureSample(true)}
                      className="min-h-11 px-2 text-xs font-semibold text-fg underline underline-offset-2 cursor-pointer"
                    >
                      Chụp thủ công
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ===================== BƯỚC 3: HOÀN TẤT LẤY MẪU ===================== */}
          {step === 'SUCCESS' && (
            <div className="py-6 flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-primary border border-line flex items-center justify-center text-white shadow-sm">
                <ShieldCheck className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl font-black text-fg font-display">
                  {isSelfSubmission ? 'Đã Gửi Yêu Cầu Đăng Ký FaceID' : 'Đăng Ký Sinh Trắc Học Thành Công!'}
                </h3>
                <p className="text-xs text-muted mt-1 max-w-md mx-auto font-medium">
                  {isSelfSubmission ? 'Đã thu thập 3 mẫu khuôn mặt cho' : 'Đã thu thập 3 mẫu khuôn mặt cho nhân sự'}{' '}
                  <span className="text-fg font-bold">{user.fullName}</span>, hoàn tất mã hóa bảo mật và lưu hồ sơ theo quy định.
                </p>
              </div>

              <div className="w-full max-w-md p-4 rounded-2xl border border-line bg-surface-2 text-xs space-y-2 text-left shadow-sm">
                <div className="flex justify-between">
                  <span className="text-muted font-bold">Số lượng mẫu khuôn mặt:</span>
                  <span className="font-bold text-emerald-600">3 mẫu</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted font-bold">Trạng thái bảo mật:</span>
                  <span className="font-bold text-emerald-600">Đã mã hóa an toàn</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted font-bold">Trạng thái duyệt:</span>
                  <span className="font-black text-fg">{isSelfSubmission ? 'Đang chờ CEO/HR duyệt' : `Đã duyệt bởi ${currentUser?.fullName || 'quản trị viên'}`}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted font-bold">Phiên bản điều khoản BVDLCN:</span>
                  <span className="font-mono font-bold text-fg">v2026.1 (Hiệu lực 01/01/2026)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted font-bold">Khả năng chấm công FaceID:</span>
                  <span className={`font-black ${isSelfSubmission ? 'text-amber-600' : 'text-emerald-600'}`}>{isSelfSubmission ? 'Chưa kích hoạt — chờ duyệt' : 'Sẵn sàng tại Kiosk văn phòng'}</span>
                </div>
              </div>

              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                  }}
                  className="px-6 py-2.5 text-xs font-black bg-primary text-white border border-line rounded-xl shadow-sm transition cursor-pointer uppercase tracking-wider"
                >
                  Đóng cửa sổ
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
