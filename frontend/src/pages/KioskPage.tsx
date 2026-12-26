/**
 * [Chấm công & FaceID Kiosk] Màn hình Kiosk điểm danh toàn màn hình tích hợp MediaPipe Liveness 2 tầng và đối khớp vector khuôn mặt.
 * @author nat
 */
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
// Nạp thư viện nhận diện theo nhu cầu để trang thường không phải tải mô hình camera ngay từ đầu.
const loadFaceApi = () => import('@vladmandic/face-api');
// Nhận diện thiết bị nhỏ để đổi cách bố trí và cấu hình camera phù hợp với màn hình kiosk.
const isMobileKioskDevice = () => typeof window !== 'undefined' && (
  window.matchMedia('(max-width: 639px)').matches || /iPhone|iPod|Android/i.test(navigator.userAgent)
);
import axios from 'axios';
import {
  AlertTriangle,
  RefreshCw,
  Clock,
  Building2,
  Lock,
  ArrowLeft,
  Settings,
  Camera,
  CameraOff,
  X,
  Sliders,
  Check,
  UserCheck,
  Maximize2,
  Minimize2,
  Sparkles,
  Zap,
  Activity,
  Radio,
  Fingerprint,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

import { BrandWallpaper } from '../components/common/BrandWallpaper';
import { attendanceApi } from '../api/attendance';
import { checkFacePresentation } from '../services/facePad';

const pendingPunchKey = 'kiosk_pending_punch';

const resolutions = [
  { width: 640, height: 480, label: '640x480 (VGA)' },
  { width: 1280, height: 720, label: '1280x720 (HD)' },
  { width: 1920, height: 1080, label: '1920x1080 (FHD)' },
];

function matchesPreviousFace(descriptor: Float32Array, previous: Float32Array) {
  const distanceSquared = descriptor.reduce((sum, value, index) => sum + (value - previous[index]) ** 2, 0);
  return distanceSquared <= 0.60 ** 2;
}

function readCameraConfig() {
  const defaults = { deviceId: '', resolution: resolutions[0], isMirrored: true, minConfidence: 0.5 };
  try {
    const saved = JSON.parse(localStorage.getItem('kiosk_camera') || '{}');
    return {
      deviceId: typeof saved.deviceId === 'string' ? saved.deviceId as string : '',
      resolution: resolutions.find(item => item.width === saved.resolution?.width) ?? defaults.resolution,
      isMirrored: typeof saved.isMirrored === 'boolean' ? saved.isMirrored as boolean : true,
      minConfidence: Number.isFinite(saved.minConfidence) && saved.minConfidence >= 0.3 && saved.minConfidence <= 0.8
        ? saved.minConfidence as number : defaults.minConfidence,
    };
  } catch {
    return defaults;
  }
}

// [nat] Component giao diện KioskPage (máy chấm công Kiosk trang giao diện)
export const KioskPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, hasRole } = useAuth();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Kiosk Device Configuration
  const [kioskToken, setKioskToken] = useState<string>(
    localStorage.getItem('kiosk_token') || ''
  );
  const [activeLocation, setActiveLocation] = useState<{ locationId: string; name: string } | null>(null);
  const [connection, setConnection] = useState<'checking' | 'online' | 'denied' | 'offline'>('checking');
  const isConnected = connection === 'online';
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>('');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Camera & Model States
  const [modelsLoaded, setModelsLoaded] = useState<boolean>(false);
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraAccessError, setCameraAccessError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('Đang khởi tạo máy chấm công...');

  // Camera Customization Settings (Dành riêng cho CEO & HR Manager)
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [cameraConfig, setCameraConfig] = useState(readCameraConfig);
  const [draft, setDraft] = useState(cameraConfig);
  const { isMirrored, minConfidence, deviceId, resolution } = cameraConfig;
  const [cameraWanted, setCameraWanted] = useState(() => !isMobileKioskDevice());
  const cameraGeneration = useRef(0);
  const [recheck, setRecheck] = useState(0);
  const [tokenInput, setTokenInput] = useState('');
  const [attendanceMode, setAttendanceMode] = useState<'AUTO' | 'CHECK_IN' | 'CHECK_OUT'>('AUTO');

  // Direct Face Recognition & Scanning States
  const [waitingForExit, setWaitingForExit] = useState(false);
  const emptyFrames = useRef(0);
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const completedFaceBoxRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const scanDescriptorRef = useRef<Float32Array | null>(null);
  const changedFaceFramesRef = useRef(0);
  const completedFaceDescriptorRef = useRef<Float32Array | null>(null);
  const completedFaceMissingFramesRef = useRef(0);
  const challengeFaceBoxRef = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
  const stableFramesRef = useRef<number>(0);
  const [faceCount, setFaceCount] = useState<number>(0);
  const faceCountRef = useRef<number>(0);
  const retryAfterRef = useRef(0);
  const faceScanEpochRef = useRef<number>(0);
  const [selectedFaceRect, setSelectedFaceRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null);
  const [mismatchFeedback, setMismatchFeedback] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const [scanProgress, setScanProgress] = useState<number>(0);
  const [liveInstruction, setLiveInstruction] = useState('');
  const challengeRef = useRef<{
    nonce: string;
    startVector: number[];
    padFrames: string[][];
    spoofFrames: number;
    uncertainFrames: number;
    lastPadAt: number;
    expiresAt: number;
  } | null>(null);
  const requestingChallengeRef = useRef(false);
  const automaticRetryCountRef = useRef(0);

  // Trạng thái Điểm danh (Server-side 1:N Matching & AttendanceLog)
  const [attendanceResult, setAttendanceResult] = useState<{
    actionType: 'CHECK_IN' | 'CHECK_OUT';
    employee: {
      userId: string;
      employeeCode: string;
      fullName: string;
      departmentName?: string;
      role?: string;
      avatarUrl?: string;
    };
    attendance: {
      date: string;
      time: string;
      checkInTime?: string | null;
      checkOutTime?: string | null;
      isLate?: boolean;
      lateMinutes?: number;
      workDurationMinutes?: number;
      method: string;
    };
  } | null>(null);

  const [checkInError, setCheckInError] = useState<{
    message: string;
    fallbackTo1To1?: boolean;
  } | null>(null);
  // Kết quả chưa đăng ký được ghim dưới khung mặt đến khi người đó rời camera.
  const [faceNotice, setFaceNotice] = useState<string | null>(null);

  const [isVerifying, setIsVerifying] = useState<boolean>(false);

  // Lịch sử lượt chấm công gần nhất vừa ghi nhận tại Kiosk
  const [recentAttendances, setRecentAttendances] = useState<
    Array<{
      id: string;
      fullName: string;
      employeeCode: string;
      departmentName?: string;
      actionType: 'CHECK_IN' | 'CHECK_OUT';
      time: string;
      date: string;
      isLate?: boolean;
      lateMinutes?: number;
      workDurationMinutes?: number;
    }>
  >([]);

  const [summary, setSummary] = useState<Awaited<ReturnType<typeof attendanceApi.getCompanyTodaySummary>>['data'] | null>(null);
  useEffect(() => {
    if (user?.role !== 'CEO') return;
    let active = true;
    let pending = false;
    const refresh = async () => {
      if (pending) return;
      pending = true;
      try {
        const { data } = await attendanceApi.getCompanyTodaySummary();
        if (active) setSummary(Number.isFinite(data?.activeEmployees) ? data : null);
      } catch {
        if (active) setSummary(null);
      } finally {
        pending = false;
      }
    };
    void refresh();
    const timer = window.setInterval(refresh, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, [user?._id, user?.role, recentAttendances]);

  // 1. Cập nhật đồng hồ thời gian thực
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
      setCurrentDate(
        now.toLocaleDateString('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          weekday: 'long',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  const pauseOnConnectionError = useCallback((error: unknown) => {
    if (!axios.isAxiosError(error)) return false;
    const status = error.response?.status;
    const denied = status === 401 || status === 403;
    if (status && !denied && status < 500) return false;
    setConnection(denied ? 'denied' : 'offline');
    setActiveLocation(null);
    setStatusMessage(denied
      ? 'Mã Kiosk bị từ chối. Kiểm tra mã hoặc trạng thái thiết bị.'
      : 'Mất kết nối máy chủ. Kiosk tạm dừng và sẽ tự kết nối lại.');
    return true;
  }, []);

  // 1.5. Đồng bộ thông tin Kiosk & Địa điểm hiện tại từ máy chủ
  useEffect(() => {
    if (!kioskToken) {
      setConnection('denied');
      setStatusMessage('Thiết bị Kiosk chưa được cấu hình. Hãy cài mã thiết bị hoặc dùng chấm công GPS.');
      return;
    }
    const controller = new AbortController();
    let version = 0;
    const offline = () => {
      version++;
      setConnection('offline');
      setActiveLocation(null);
      setStatusMessage('Mất kết nối. Kiosk đã tạm dừng và sẽ tự kiểm tra lại.');
    };
    const fetchKioskInfo = async () => {
      if (!navigator.onLine) return offline();
      const request = ++version;
      try {
        const { data } = await axios.get('/api/kiosk/info', {
          headers: { 'x-kiosk-token': kioskToken },
          signal: controller.signal,
          timeout: 10000,
        });
        if (controller.signal.aborted || request !== version) return;
        if (!data.success || !data.data) throw new Error('Invalid kiosk response');
        setActiveLocation(data.data.activeLocation ?? null);
        setConnection('online');
      } catch (error) {
        if (controller.signal.aborted || request !== version) return;
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        setActiveLocation(null);
        setConnection(status === 401 || status === 403 ? 'denied' : 'offline');
        setStatusMessage(status === 401 || status === 403
          ? 'Mã thiết bị Kiosk không hợp lệ. Hãy nhờ quản trị viên kiểm tra cấu hình.'
          : 'Chưa kết nối được máy chủ Kiosk. Hãy kiểm tra mạng rồi thử lại.');
      }
    };
    void fetchKioskInfo();
    window.addEventListener('offline', offline);
    window.addEventListener('online', fetchKioskInfo);
    const timer = setInterval(fetchKioskInfo, 20000);
    return () => {
      controller.abort();
      window.removeEventListener('offline', offline);
      window.removeEventListener('online', fetchKioskInfo);
      clearInterval(timer);
    };
  }, [kioskToken, recheck]);

  // Fullscreen Listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.warn('Lỗi bật toàn màn hình:', err);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  // 2. Liệt kê danh sách thiết bị Camera
  const enumerateCameras = useCallback(async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cameras = devices.filter((d) => d.kind === 'videoinput');
      setVideoDevices(cameras);
    } catch (err: any) {
      console.warn('Không thể liệt kê danh sách camera:', err.message);
    }
  }, []);

  const cancelScan = useCallback(() => {
    faceScanEpochRef.current += 1;
    scanDescriptorRef.current = null;
    changedFaceFramesRef.current = 0;
    stableFramesRef.current = 0;
    challengeRef.current = null;
    challengeFaceBoxRef.current = null;
    requestingChallengeRef.current = false;
    setScanProgress(0);
    automaticRetryCountRef.current = 0;
    setLiveInstruction('');
    if (!waitingForExit) setFaceNotice(null);
  }, [waitingForExit]);

  const changeMode = (mode: typeof attendanceMode) => {
    if (isVerifying || mode === attendanceMode) return;
    cancelScan();
    setAttendanceMode(mode);
    if (cameraActive && !waitingForExit) setStatusMessage('Đã đổi chế độ. Vui lòng nhìn vào camera để quét lại.');
  };

  const openSettings = useCallback(() => {
    cancelScan();
    setDraft(cameraConfig);
    setIsSettingsOpen(true);
    void enumerateCameras();
  }, [cameraConfig, enumerateCameras, cancelScan]);

  // 3. Tải model nhận diện khuôn mặt cục bộ từ /models
  useEffect(() => {
    const loadModels = async () => {
      try {
        setStatusMessage('Đang nạp mô hình nhận diện khuôn mặt...');
        const MODEL_URL = '/models';
        const faceapi = await loadFaceApi();
        await Promise.all([
          faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
          faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
          faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
        ]);
        setModelsLoaded(true);
        setStatusMessage('Hệ thống camera sẵn sàng nhận diện!');
      } catch (err: any) {
        console.error('Lỗi nạp model:', err);
        setStatusMessage('Không tải được nhận diện. Hãy tải lại hoặc dùng GPS.');
      }
    };
    loadModels();
  }, []);

  // 3.5. Dừng Camera và giải phóng toàn bộ MediaStream tracks triệt để
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          console.warn('Lỗi dừng camera track:', e);
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current && videoRef.current.srcObject) {
      const currentStream = videoRef.current.srcObject as MediaStream;
      currentStream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          console.warn('Lỗi dừng video track:', e);
        }
      });
      videoRef.current.srcObject = null;
    }
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    cameraGeneration.current += 1;
    faceScanEpochRef.current += 1;
    scanDescriptorRef.current = null;
    changedFaceFramesRef.current = 0;
    stableFramesRef.current = 0;
    challengeFaceBoxRef.current = null;
    setSelectedFaceRect(null);
    setFaceNotice(null);
    setCheckInError(null);
    setIsVerifying(false);
    setAttendanceResult(null);
    setWaitingForExit(false);
    completedFaceBoxRef.current = null;
    completedFaceDescriptorRef.current = null;
    faceCountRef.current = 0;
    setFaceCount(0);
    setScanProgress(0);
    challengeRef.current = null;
    requestingChallengeRef.current = false;
    setLiveInstruction('');
    setRecoveryMessage('');
    emptyFrames.current = 0;
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(
    async () => {
      const generation = ++cameraGeneration.current;
      const { width, height } = resolution;
      try {
        setCameraAccessError(null);
        if (!window.isSecureContext) throw new Error('INSECURE_CONTEXT');
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('CAMERA_UNAVAILABLE');

        const videoConstraints: MediaTrackConstraints = {
          width: { ideal: width },
          height: { ideal: height },
          facingMode: deviceId ? undefined : 'user',
          deviceId: deviceId ? { exact: deviceId } : undefined,
        };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });

        if (generation !== cameraGeneration.current || !videoRef.current) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          if (generation !== cameraGeneration.current) return;
          // Tra cứu trước khi bật vòng nhận diện. Không gửi lại thao tác AUTO khi chưa biết kết quả.
          const nonce = sessionStorage.getItem(pendingPunchKey);
          if (nonce) {
            setStatusMessage('Đang kiểm tra kết quả lượt chấm công trước…');
            const { data } = await axios.post('/api/kiosk/receipt', { nonce }, {
              headers: { 'x-kiosk-token': kioskToken }, timeout: 10000,
            });
            if (generation !== cameraGeneration.current) return;
            const receipt = data?.data;
            const result = receipt?.time
              ? 'Đã ghi ' + (receipt.actionType === 'CHECK_IN' ? 'vào ca' : 'tan ca') + ' lúc ' +
                new Date(receipt.time).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) + '.'
              : 'Chưa xác nhận được lượt trước. Hãy kiểm tra bảng công trước khi quét lại.';
            setRecoveryMessage(result + ' Vui lòng rời khung hình.');
            setStatusMessage(result);
          } else {
            setStatusMessage('Camera sẵn sàng. Vui lòng nhìn thẳng vào ống kính.');
          }
          setCameraActive(true);
          await enumerateCameras();
        }
      } catch (err: any) {
        if (generation !== cameraGeneration.current) return;
        if (pauseOnConnectionError(err)) return;
        setCameraWanted(false);
        console.error('Lỗi mở camera:', err);
        const message = err?.message === 'INSECURE_CONTEXT'
          ? 'Camera cần trang HTTPS. Hãy mở đường dẫn bảo mật của hệ thống.'
          : err?.message === 'CAMERA_UNAVAILABLE'
            ? 'Trình duyệt này không hỗ trợ camera. Hãy dùng Safari hoặc Chrome đầy đủ.'
            : err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
              ? 'Camera chưa được cấp quyền. Hãy mở bằng Safari hoặc Chrome, cho phép Camera trong cài đặt trang web rồi thử lại.'
              : err?.name === 'OverconstrainedError'
                ? 'Camera đã lưu không còn khả dụng. Hãy mở Cài đặt cam để chọn lại.'
              : err?.name === 'NotFoundError'
                ? 'Không tìm thấy camera trên thiết bị này.'
                : err?.name === 'NotReadableError'
                  ? 'Camera đang được ứng dụng khác sử dụng. Hãy đóng ứng dụng gọi video rồi thử lại.'
                  : 'Chưa mở được camera. Hãy kiểm tra quyền camera hoặc thử bằng trình duyệt Safari/Chrome.';
        setCameraAccessError(message);
      }
    },
    [resolution, deviceId, enumerateCameras, kioskToken, pauseOnConnectionError]
  );

  // Giữ ý định bật/tắt của người dùng qua các lần mất mạng và khóa thiết bị.
  useEffect(() => {
    if (!isConnected || !modelsLoaded || !cameraWanted) return;
    void startCamera();
    return stopCamera;
  }, [isConnected, modelsLoaded, cameraWanted, startCamera, stopCamera]);

  const toggleCamera = useCallback(() => {
    if (!isConnected) {
      if (!kioskToken || connection === 'denied') openSettings();
      else setRecheck(n => n + 1);
      return;
    }
    setCameraWanted(!cameraWanted);
    if (cameraWanted) setStatusMessage('Camera đang tạm tắt');
  }, [cameraWanted, isConnected, connection, kioskToken, openSettings]);

  // Phím tắt C trên bàn phím để bật / tắt Camera nhanh
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        toggleCamera();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleCamera]);

  // 5. Hàm Chấm công Trực tiếp theo Khuôn mặt (Tự động nhận diện khi người đứng trước cam)
  const performDirectCheckIn = useCallback(
    async (nonce: string, vStart: number[], descriptor: Float32Array, faceBox: { x: number; y: number; width: number; height: number }, detectedFaceCount: number, padFrames: string[][]) => {
      if (!isConnected) {
        setCheckInError({
          message: !kioskToken
            ? 'Thiết bị này chưa được cài mã Kiosk nên chưa thể ghi công bằng FaceID.'
            : connection === 'denied'
              ? 'Mã Kiosk không được máy chủ chấp nhận. Hãy nhờ quản trị viên kiểm tra thiết bị.'
              : 'Kiosk chưa kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.',
        });
        setStatusMessage('Chưa thể chấm công bằng Kiosk. Hãy cấu hình thiết bị hoặc chuyển sang GPS.');
        return;
      }
      if (isVerifying || attendanceResult || checkInError || faceNotice) return;

      const generation = cameraGeneration.current;
      try {
        setIsVerifying(true);
        setStatusMessage('Đang so khớp danh tính và ghi nhận giờ ra vào...');

        const vecArray = Array.from(descriptor);
        // Chỉ giữ mã lượt trong tab, không lưu ảnh hoặc vector khuôn mặt.
        sessionStorage.setItem(pendingPunchKey, nonce);

        const res = await axios.post(
          '/api/kiosk/check-in',
          {
            nonce,
            vStart,
            vEnd: vecArray,
            mode: attendanceMode,
            faceCount: detectedFaceCount,
            padFrames,
          },
          {
            headers: {
              'x-kiosk-token': kioskToken,
            },
            // Ngăn Kiosk mắc kẹt vô hạn khi API hoặc kết nối mạng không phản hồi.
            timeout: 15000,
          }
        );

        if (generation !== cameraGeneration.current) return;
        if (res.data.success) {
          const result = res.data.data;
          emptyFrames.current = 0;
          completedFaceBoxRef.current = faceBox;
          completedFaceDescriptorRef.current = descriptor;
          completedFaceMissingFramesRef.current = 0;
          challengeFaceBoxRef.current = null;
          setWaitingForExit(true);
          setAttendanceResult(result);
          setFaceNotice(null);
          automaticRetryCountRef.current = 0;
          setMismatchFeedback('idle');
          challengeRef.current = null;
          requestingChallengeRef.current = false;
          setLiveInstruction('');
          setStatusMessage(
            result.actionType === 'CHECK_IN'
              ? `Đã ghi giờ vào ca cho ${result.employee.fullName} lúc ${result.attendance.checkInTime || result.attendance.time}. Rời camera không kết thúc ca; hãy nhận diện lại lúc tan ca.`
              : `Đã ghi giờ tan ca cho ${result.employee.fullName} lúc ${result.attendance.checkOutTime || result.attendance.time}.`
          );

          // Ghi nhận vào lịch sử gần đây của Kiosk
          setRecentAttendances((prev) => [
            {
              id: Date.now().toString(),
              fullName: result.employee.fullName,
              employeeCode: result.employee.employeeCode,
              departmentName: result.employee.departmentName,
              actionType: result.actionType,
              time: result.attendance.time || new Date().toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
              date: result.attendance.date || new Date().toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }),
              isLate: result.attendance.isLate,
              lateMinutes: result.attendance.lateMinutes,
              workDurationMinutes: result.attendance.workDurationMinutes,
            },
            ...prev.slice(0, 5), // Lưu tối đa 6 lượt gần nhất
          ]);

          // Giữ kết quả đủ lâu để nhân viên đọc, sau đó sẵn sàng lượt kế tiếp
          setTimeout(() => {
            if (generation !== cameraGeneration.current) return;
            setAttendanceResult(null);
            setIsVerifying(false);
            stableFramesRef.current = 0;
            setScanProgress(0);
          }, 5000);
        }
      } catch (err: any) {
        if (generation !== cameraGeneration.current) return;
        if (err.response?.status !== 403 && pauseOnConnectionError(err)) return;
        if (err.response?.status >= 400 && err.response.status < 500) {
          sessionStorage.removeItem(pendingPunchKey);
        }
        const errorData = err.response?.data;
        const errorCode = errorData?.code;
        // Máy chủ chặn ghi trùng là điều đúng; Kiosk không được biến việc đó
        // thành hộp thoại bắt nhân viên bấm nút. Ghim trạng thái cho khuôn mặt
        // hiện tại và tự chờ họ rời camera trước khi nhận lượt tiếp theo.
        if (errorCode === 'ATTENDANCE_CONFLICT') {
          const message = errorData?.message || errorData?.error || 'Vui lòng kiểm tra lại ca làm việc.';
          completedFaceBoxRef.current = faceBox;
          completedFaceDescriptorRef.current = descriptor;
          completedFaceMissingFramesRef.current = 0;
          setWaitingForExit(true);
          setFaceNotice(message);
          setCheckInError(null);
          setIsVerifying(false);
          stableFramesRef.current = 0;
          setScanProgress(0);
          setStatusMessage(message);
          challengeRef.current = null;
          challengeFaceBoxRef.current = null;
          requestingChallengeRef.current = false;
          setLiveInstruction('');
          return;
        }
        scanDescriptorRef.current = descriptor;
        if (['NO_TEMPLATES_FOUND', 'NO_TEMPLATES_REGISTERED'].includes(errorCode)) {
          setFaceNotice('Công ty chưa có mẫu khuôn mặt FaceID được đăng ký');
          setCheckInError(null);
          setIsVerifying(false);
          stableFramesRef.current = 0;
          setScanProgress(0);
          setStatusMessage('Khuôn mặt chưa được đăng ký FaceID. Chấm công chưa được ghi.');
          challengeRef.current = null;
          challengeFaceBoxRef.current = null;
          requestingChallengeRef.current = false;
          setLiveInstruction('');
          return;
        }
        if (errorCode === 'NO_MATCH_FOUND' || errorData?.fallbackTo1To1) {
          automaticRetryCountRef.current += 1;
          setCheckInError(null);
          setIsVerifying(false);
          stableFramesRef.current = 0;
          setScanProgress(0);
          challengeRef.current = null;
          challengeFaceBoxRef.current = null;
          requestingChallengeRef.current = false;
          setLiveInstruction('');
          if (automaticRetryCountRef.current <= 3) {
            setStatusMessage(`Chưa khớp đủ chắc chắn. Kiosk đang tự quét lại (${automaticRetryCountRef.current}/3)…`);
          } else {
            setFaceNotice('Chưa khớp chắc chắn với hồ sơ FaceID. Không ghi công; HR cần kiểm tra đăng ký.');
            setStatusMessage('Kiosk đã tự thử lại 3 lần nhưng chưa xác minh được.');
          }
          return;
        }
        const fallback = errorData?.fallbackTo1To1 || false;
        const msg =
          errorData?.error ||
          errorData?.message ||
          err.message ||
          'Không tìm thấy khuôn mặt phù hợp trong hệ thống';
        const normalizedMessage = String(msg).toLowerCase();
        const friendlyMessage = fallback
          ? 'Khuôn mặt chưa đủ rõ để xác minh chắc chắn.'
          : /liveness|continuity|challenge|thử thách|chớp mắt/.test(normalizedMessage)
            ? 'Chưa xác minh được người thật hoặc khuôn mặt chưa đủ rõ. Hãy nhìn camera tự nhiên, đủ sáng rồi thử lại.'
            : /khuôn mặt|face|match|nhận diện/.test(normalizedMessage)
              ? 'Camera chưa nhận diện rõ khuôn mặt. Hãy đứng gần hơn, nhìn thẳng và chọn nơi đủ sáng.'
              : 'Chưa thể ghi nhận công lúc này. Vui lòng thử lại hoặc nhờ HR hỗ trợ.';

        setCheckInError({
          message: friendlyMessage,
          fallbackTo1To1: fallback,
        });
        // Luôn mở khóa vòng quét kể cả khi server trả lỗi hoặc request hết thời gian chờ.
        setIsVerifying(false);
        stableFramesRef.current = 0;
        setScanProgress(0);
        setStatusMessage(`Nhận diện thất bại: ${msg}`);
        challengeRef.current = null;
        challengeFaceBoxRef.current = null;
        requestingChallengeRef.current = false;
        setLiveInstruction('');

        // Giữ lỗi cho đến khi nhân viên chủ động thử lại hoặc chọn GPS.
      }
    },
    [pauseOnConnectionError, isConnected, isVerifying, attendanceResult, checkInError, faceNotice, kioskToken, attendanceMode, connection]
  );

  const reportIncorrectMatch = async () => {
    if (!attendanceResult || mismatchFeedback === 'sending' || mismatchFeedback === 'sent') return;
    setMismatchFeedback('sending');
    try {
      await axios.post('/api/kiosk/feedback', {
        outcome: 'MISMATCH_REPORTED',
        eventId: crypto.randomUUID(),
        employeeId: attendanceResult.employee.userId,
        faceCount: Math.max(faceCount, 1),
      }, { headers: { 'x-kiosk-token': kioskToken } });
      setMismatchFeedback('sent');
    } catch (error) {
      console.error('Không gửi được phản hồi nhận diện kiosk:', error);
      setMismatchFeedback('failed');
    }
  };

  // Mỗi khung hình tìm khuôn mặt, áp dụng giới hạn một người và giữ lượt quét cho đến khi người cũ rời khung.
  useEffect(() => {
    if (!isConnected || !modelsLoaded || !cameraActive || isSettingsOpen) return;

    let animId: number;
    let stopped = false;
    const loop = async () => {
      try {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState === 4) {
        const faceapi = await loadFaceApi();
        const detections = await faceapi
          .detectAllFaces(video, new faceapi.SsdMobilenetv1Options({ minConfidence }))
          .withFaceLandmarks()
          .withFaceDescriptors();

        if (stopped) return;
        const count = detections.length;
        faceCountRef.current = count;
        setFaceCount(count);

        if (recoveryMessage) {
          emptyFrames.current = count === 0 ? emptyFrames.current + 1 : 0;
          if (emptyFrames.current >= 3) {
            sessionStorage.removeItem(pendingPunchKey);
            setRecoveryMessage('');
            setStatusMessage('Sẵn sàng cho lượt tiếp theo.');
          }
          if (!stopped) animId = requestAnimationFrame(loop);
          return;
        }

        // Khi người lạ rời đi, nhân viên tiếp theo có thể đứng ngay cùng vị trí.
        // Chờ ba khung để tránh đặt lại lượt do một khung hình nhiễu.
        const previousScan = scanDescriptorRef.current;
        if (count !== 1 || waitingForExit) {
          scanDescriptorRef.current = null;
          changedFaceFramesRef.current = 0;
        } else if (!isVerifying && previousScan && !matchesPreviousFace(detections[0].descriptor, previousScan)) {
          changedFaceFramesRef.current += 1;
          if (changedFaceFramesRef.current >= 3) {
            faceScanEpochRef.current += 1;
            scanDescriptorRef.current = null;
            changedFaceFramesRef.current = 0;
            challengeRef.current = null;
            challengeFaceBoxRef.current = null;
            requestingChallengeRef.current = false;
            stableFramesRef.current = 0;
            automaticRetryCountRef.current = 0;
            setFaceNotice(null);
            setScanProgress(0);
            setLiveInstruction('');
            setStatusMessage('Đang nhận diện người tiếp theo…');
          }
        } else {
          changedFaceFramesRef.current = 0;
        }

        // Không tự chọn mặt lớn nhất trong khung hình đông người: đó có thể là
        // người lạ đứng gần camera, khiến kết quả của nhân viên bị ghim sai.
        // Từ chối khung có nhiều mặt để không gán nhầm giờ công cho người đứng gần camera hơn.
        if (!waitingForExit && count > 1) {
          faceScanEpochRef.current += 1;
          challengeRef.current = null;
          challengeFaceBoxRef.current = null;
          requestingChallengeRef.current = false;
          stableFramesRef.current = 0;
          setScanProgress(0);
          setSelectedFaceRect(null);
          setFaceNotice(null);
          setStatusMessage('Có nhiều khuôn mặt trong khung hình. Mỗi lượt vui lòng để một người đứng trước camera.');
        }

        let targetDetection: (typeof detections)[number] | undefined;
        // Sau khi ghi nhận, đợi mặt cũ rời khung; chỉ bắt đầu lượt tiếp theo khi đã vắng vài frame.
        if (waitingForExit && completedFaceBoxRef.current) {
          const samePersonStillVisible = detections.some(({ descriptor }) => {
            const previousDescriptor = completedFaceDescriptorRef.current;
            return previousDescriptor && matchesPreviousFace(descriptor, previousDescriptor);
          });
          completedFaceMissingFramesRef.current = samePersonStillVisible ? 0 : completedFaceMissingFramesRef.current + 1;
          if (completedFaceMissingFramesRef.current >= 3) {
            sessionStorage.removeItem(pendingPunchKey);
            completedFaceBoxRef.current = null;
            completedFaceDescriptorRef.current = null;
            completedFaceMissingFramesRef.current = 0;
            setWaitingForExit(false);
            setFaceNotice(null);
            if (count === 1) targetDetection = detections[0];
          }
        } else if (!waitingForExit && count === 1) {
          targetDetection = detections[0];
        }

        const displaySize = { width: video.videoWidth, height: video.videoHeight };
        faceapi.matchDimensions(canvas, displaySize);
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Chuyển tọa độ khuôn mặt theo vùng video bị cắt để khung vẽ khớp hình người dùng thấy.
        if (targetDetection) {
          const targetBox = targetDetection.detection.box;
          const frameRect = canvas.getBoundingClientRect();
          const coverScale = Math.max(frameRect.width / video.videoWidth, frameRect.height / video.videoHeight);
          const cropX = (video.videoWidth * coverScale - frameRect.width) / 2;
          const cropY = (video.videoHeight * coverScale - frameRect.height) / 2;
          const drawnWidth = targetBox.width * coverScale;
          const drawnHeight = targetBox.height * coverScale;
          const drawnLeft = targetBox.x * coverScale - cropX;
          const drawnTop = targetBox.y * coverScale - cropY;
          const rectLeft = isMirrored ? frameRect.width - drawnLeft - drawnWidth : drawnLeft;
          const nextRect = {
            left: (rectLeft / frameRect.width) * 100,
            top: (drawnTop / frameRect.height) * 100,
            width: (drawnWidth / frameRect.width) * 100,
            height: (drawnHeight / frameRect.height) * 100,
          };
          setSelectedFaceRect((previous) => previous &&
            Math.abs(previous.left - nextRect.left) < 0.8 &&
            Math.abs(previous.top - nextRect.top) < 0.8 &&
            Math.abs(previous.width - nextRect.width) < 0.8 &&
            Math.abs(previous.height - nextRect.height) < 0.8 ? previous : nextRect);
          if (challengeFaceBoxRef.current) {
            const prev = challengeFaceBoxRef.current;
            const distance = Math.hypot(
              prev.x + prev.width / 2 - (targetBox.x + targetBox.width / 2),
              prev.y + prev.height / 2 - (targetBox.y + targetBox.height / 2)
            ) / Math.max(prev.width, prev.height, targetBox.width, targetBox.height, 1);
            if (distance >= 0.45) {
              challengeRef.current = null;
              requestingChallengeRef.current = false;
              challengeFaceBoxRef.current = null;
              stableFramesRef.current = 0;
              setLiveInstruction('');
            }
          }
          const resized = faceapi.resizeResults(targetDetection, displaySize);
          faceapi.draw.drawDetections(canvas, resized);
          faceapi.draw.drawFaceLandmarks(canvas, resized);

          // Ưu tiên tìm nhân viên đã đăng ký trước; chỉ người đã khớp mới chạy PAD.
          if (changedFaceFramesRef.current === 0 && !waitingForExit && !isVerifying && !attendanceResult && !checkInError && !faceNotice && Date.now() >= retryAfterRef.current) {
            stableFramesRef.current += 1;
            const pct = Math.min(100, Math.round((stableFramesRef.current / 6) * 100));
            setScanProgress(pct);

            if (stableFramesRef.current >= 6 && !challengeRef.current && !requestingChallengeRef.current) {
              requestingChallengeRef.current = true;
              const scanEpoch = faceScanEpochRef.current;
              scanDescriptorRef.current = targetDetection.descriptor;
              const startVector = Array.from(targetDetection.descriptor);
              setStatusMessage('Đang kiểm tra khuôn mặt đã đăng ký…');
              axios.post('/api/kiosk/identify', { descriptor: startVector }, {
                headers: { 'x-kiosk-token': kioskToken },
                timeout: 10000,
              })
                .then(({ data: identityData }) => {
                  if (scanEpoch !== faceScanEpochRef.current || faceCountRef.current !== 1) {
                    const cancelled = new Error('Kiosk đã hủy lượt vì có nhiều khuôn mặt trong khung hình.');
                    (cancelled as Error & { code?: string }).code = 'FACE_SCAN_CANCELLED';
                    throw cancelled;
                  }
                  const matchedEmployee = identityData?.data?.employee;
                  if (!identityData?.success || !matchedEmployee?.userId) {
                    throw new Error('Khuôn mặt này chưa được đăng ký FaceID.');
                  }
                  setStatusMessage(`Đã tìm thấy hồ sơ ${matchedEmployee.fullName}. Đang kiểm tra người thật…`);
                  return axios.get('/api/kiosk/challenge?challengeType=PASSIVE_PAD', {
                    headers: { 'x-kiosk-token': kioskToken },
                    timeout: 10000,
                  }).then(({ data }) => ({ data, matchedEmployee }));
                })
                .then(({ data, matchedEmployee }) => {
                  if (scanEpoch !== faceScanEpochRef.current || faceCountRef.current !== 1) return;
                  const challenge = data?.data;
                  if (!challenge?.nonce) throw new Error('Không nhận được thử thách xác thực.');
                  challengeRef.current = {
                    nonce: challenge.nonce,
                    startVector,
                    padFrames: [],
                    spoofFrames: 0,
                    uncertainFrames: 0,
                    lastPadAt: 0,
                    expiresAt: Date.now() + 55_000,
                  };
                  challengeFaceBoxRef.current = targetBox;
                  // Không bắt nhân viên chớp mắt theo yêu cầu; tự lấy mẫu ổn định tiếp theo.
                  setLiveInstruction('');
                  setStatusMessage(`Đang kiểm tra người thật của ${matchedEmployee.fullName}…`);
                })
                .catch((error) => {
                  if ((error as Error & { code?: string }).code === 'FACE_SCAN_CANCELLED' || scanEpoch !== faceScanEpochRef.current) return;
                  requestingChallengeRef.current = false;
                  stableFramesRef.current = 0;
                  if (pauseOnConnectionError(error)) return;
                  const errorCode = error.response?.data?.code;
                  if (error.response?.status === 429) {
                    retryAfterRef.current = Date.now() + (Number(error.response.headers?.['retry-after']) || 60) * 1000;
                    setStatusMessage(error.response.data?.message || error.response.data?.error || 'Kiosk tạm khóa. Vui lòng đợi.');
                  } else if (errorCode === 'NO_MATCH_FOUND' || errorCode === 'NO_TEMPLATES_FOUND' || /chưa được đăng ký/i.test(error.message || '')) {
                    setFaceNotice('Khuôn mặt này chưa được đăng ký FaceID. Chưa ghi nhận chấm công.');
                    setStatusMessage('Không tìm thấy khuôn mặt đã đăng ký.');
                    setCheckInError(null);
                  } else if (errorCode === 'AMBIGUOUS_MATCH') {
                    setFaceNotice('Chưa thể xác định chắc chắn hồ sơ khuôn mặt này. Không ghi công; HR cần kiểm tra.');
                    setStatusMessage('Có nhiều hồ sơ khuôn mặt gần giống nhau.');
                  } else {
                    setStatusMessage(error.response?.data?.message || error.message || 'Không thể bắt đầu xác thực FaceID.');
                  }
                });
            }

            const challenge = challengeRef.current;
            if (challenge) {
              if (Date.now() >= challenge.expiresAt) {
                challengeRef.current = null;
                requestingChallengeRef.current = false;
                stableFramesRef.current = 0;
                setLiveInstruction('');
                setStatusMessage('Thử thách đã hết hạn. Đang chuẩn bị lượt mới...');
              } else {
              // PAD chạy thụ động trên các khung hình camera, không yêu cầu nhân viên làm động tác.
              if (Date.now() - challenge.lastPadAt >= 350) {
                challenge.lastPadAt = Date.now();
                try {
                  const pad = await checkFacePresentation(video, targetBox);
                  if (stopped || challengeRef.current !== challenge) return;
                  if (pad.isLive) {
                    challenge.padFrames.push(pad.crops);
                    challenge.spoofFrames = 0;
                    challenge.uncertainFrames = 0;
                    setStatusMessage(`Đã xác nhận người thật (${Math.round(pad.realScore * 100)}%). Đang đối chiếu danh tính…`);
                  } else if (pad.isSpoof) {
                    challenge.padFrames = [];
                    challenge.spoofFrames += 1;
                    challenge.uncertainFrames = 0;
                    setStatusMessage('PAD đang kiểm tra thêm tín hiệu chưa khớp…');
                  } else {
                    challenge.padFrames = [];
                    challenge.spoofFrames = 0;
                    challenge.uncertainFrames += 1;
                    setStatusMessage('PAD chưa đủ chắc chắn. Hãy nhìn thẳng camera và đảm bảo đủ sáng…');
                  }

                  if (challenge.spoofFrames >= 3 || challenge.uncertainFrames >= 6) {
                    challengeRef.current = null;
                    requestingChallengeRef.current = false;
                    challengeFaceBoxRef.current = null;
                    stableFramesRef.current = 0;
                    setScanProgress(0);
                    if (challenge.spoofFrames >= 3) {
                      void axios.post('/api/kiosk/pad-failed', { nonce: challenge.nonce }, {
                        headers: { 'x-kiosk-token': kioskToken }, timeout: 5000,
                      }).catch(() => setStatusMessage('Không gửi được kết quả PAD. Lượt này không ghi công.'));
                      automaticRetryCountRef.current = 0;
                      setFaceNotice('Hai mô hình liên tục nghi ngờ ảnh hoặc video trước camera. Không ghi công; nếu đây là nhận nhầm, HR cần kiểm tra thiết bị.');
                      setStatusMessage('PAD cần HR kiểm tra lại vì tín hiệu giả mạo lặp lại.');
                    } else {
                      automaticRetryCountRef.current += 1;
                      if (automaticRetryCountRef.current <= 3) {
                        setStatusMessage(`PAD chưa đủ chắc chắn. Kiosk đang tự kiểm tra lại (${automaticRetryCountRef.current}/3)…`);
                      } else {
                        setFaceNotice('Chưa thể xác nhận người thật sau 3 lần tự kiểm tra. Không ghi công; HR cần xác minh.');
                        setStatusMessage('PAD chưa thể xác nhận người thật sau khi tự thử lại.');
                      }
                    }
                  } else if (challenge.padFrames.length >= 3) {
                    challengeRef.current = null;
                    performDirectCheckIn(challenge.nonce, challenge.startVector, targetDetection.descriptor, targetBox, count, challenge.padFrames);
                  }
                } catch (padError) {
                  if (stopped || challengeRef.current !== challenge) return;
                  console.error('Không chạy được kiểm tra PAD:', padError);
                  challengeRef.current = null;
                  requestingChallengeRef.current = false;
                  challengeFaceBoxRef.current = null;
                  stableFramesRef.current = 0;
                  setScanProgress(0);
                  setCheckInError({ message: 'Không tải được mô hình chống giả mạo. Chấm công FaceID đã bị khóa; hãy thử lại hoặc liên hệ HR.' });
                }
              }
              }
            }
          }
        } else {
          if (count === 0) faceScanEpochRef.current += 1;
          if (!waitingForExit) setFaceNotice(null);
          automaticRetryCountRef.current = 0;
          setSelectedFaceRect(null);
          stableFramesRef.current = 0;
          setScanProgress(0);
          challengeRef.current = null;
          requestingChallengeRef.current = false;
          setLiveInstruction('');
          challengeFaceBoxRef.current = null;
        }
      }

      } catch (error) {
        console.error('Lỗi xử lý khung hình camera kiosk:', error);
        setStatusMessage('Camera đang gặp trục trặc tạm thời. Hệ thống sẽ thử quét lại.');
      }
      if (!stopped) animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => {
      stopped = true;
      cancelAnimationFrame(animId);
    };
  }, [recoveryMessage, pauseOnConnectionError, isConnected, isSettingsOpen, waitingForExit, modelsLoaded, cameraActive, minConfidence, isMirrored, isVerifying, attendanceResult, checkInError, faceNotice, performDirectCheckIn, kioskToken]);

  const handleSaveCameraConfig = () => {
    const nextToken = tokenInput.trim() || kioskToken;
    localStorage.setItem('kiosk_camera', JSON.stringify(draft));
    localStorage.setItem('kiosk_token', nextToken);
    setCameraConfig(draft);
    setTokenInput('');
    if (nextToken !== kioskToken || !isConnected) {
      setConnection(nextToken ? 'checking' : 'denied');
      setStatusMessage(nextToken ? 'Đang kiểm tra mã thiết bị…' : 'Chưa nhập mã thiết bị Kiosk.');
      setActiveLocation(null);
      retryAfterRef.current = 0;
    }
    setKioskToken(nextToken);
    setRecheck(n => n + 1);
    setIsSettingsOpen(false);
  };

  return (
    <div
      ref={containerRef}
      className="min-h-screen bg-slate-950 text-white flex flex-col font-sans select-none relative overflow-x-hidden"
    >
      {/* Kiosk Top Bar */}
      <header className="relative isolate min-h-14 sm:h-16 overflow-hidden bg-slate-900/90 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 sticky top-0 z-40">
        <BrandWallpaper variant="teal" className="absolute inset-0 z-0 opacity-[0.14]" />
        <div className="relative z-10 flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-gradient-to-br from-teal-500/20 to-emerald-500/20 border border-teal-500/30 text-teal-400 flex items-center justify-center shadow-lg shadow-teal-500/10">
            <Fingerprint className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                Kiosk FaceID
              </h1>
              <span className="hidden sm:inline-flex text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 font-semibold border border-emerald-500/30 items-center gap-1 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                Live AI
              </span>
            </div>
            <div className="hidden sm:flex text-[11px] text-slate-400 items-center gap-2">
              <span className="flex items-center gap-1.5 text-teal-300 font-medium truncate">
                <Building2 className="w-3.5 h-3.5 text-teal-400 shrink-0" />
                <span className="truncate">{activeLocation?.name ?? (isConnected ? 'Văn phòng chính' : 'Kiosk')}</span>
              </span>
              <span className="text-slate-600">•</span>
              <span role="status" className={isConnected ? "flex items-center gap-1 text-emerald-400" : "flex items-center gap-1 text-amber-300"}>
                <Radio className="w-3 h-3 animate-pulse" />
                {!kioskToken ? 'Cài đặt cam để nhập mã Kiosk' : isConnected ? 'Máy chủ trực tuyến' : connection === 'denied' ? 'Mã Kiosk bị từ chối' : connection === 'checking' ? 'Đang kết nối' : 'Ngoại tuyến'}
              </span>
            </div>
          </div>
        </div>

        {/* Đồng hồ lớn & Nút điều khiển */}
        <div className="relative z-10 flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div className="text-right hidden sm:block">
            <div className="text-xl font-mono font-bold tracking-wider text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.3)]">
              {currentTime || '--:--:--'}
            </div>
            <div className="text-[10px] text-slate-400 capitalize">{currentDate || 'Giờ Việt Nam (GMT+7)'}</div>
          </div>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
            className="hidden min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-800/80 p-2 text-xs font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white sm:flex sm:px-3 sm:py-2"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden md:inline">{isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}</span>
          </button>

          {/* Nút Bật / Tắt Camera Trên Header */}
          <button
            onClick={toggleCamera}
            title="Bấm để Bật hoặc Tắt Camera (Phím tắt: C)"
            className={`flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 py-2 text-xs font-bold transition shadow-md cursor-pointer border ${
              cameraActive
                ? 'bg-rose-500/20 hover:bg-rose-600 hover:text-white text-rose-300 border-rose-500/40'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-500 shadow-emerald-600/30 animate-pulse'
            }`}
          >
            {cameraActive ? (
              <>
                <CameraOff className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="hidden sm:inline">Tắt Camera (C)</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4 text-white shrink-0" />
                <span className="hidden sm:inline">Bật Camera (C)</span>
              </>
            )}
          </button>

          {/* Nút Cài Đặt Camera — CHỈ CEO & HR MANAGER */}
          {hasRole(['CEO', 'HR_MANAGER']) && (
            <button
              type="button"
              aria-label="Cài đặt camera Kiosk"
              onClick={openSettings}
              className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-teal-700/20 transition hover:bg-teal-800"
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Cài đặt cam</span>
            </button>
          )}

          <button
            type="button"
            aria-label="Về hệ thống"
            onClick={() => navigate('/attendance')}
            className="flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/90 px-3 py-2 text-xs font-semibold text-slate-200 shadow-sm transition hover:bg-slate-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Về Hệ Thống</span>
          </button>
        </div>
      </header>

      {/* Main Kiosk Body */}
      <main className="flex-1 flex flex-col items-center justify-center p-3 sm:p-6 max-w-5xl mx-auto w-full gap-4 relative z-10">
        <div className="sm:hidden w-full rounded-2xl border border-emerald-700 bg-emerald-950/70 p-4 text-sm leading-relaxed text-emerald-50">
          <p className="font-bold">Bạn đang ở trang Kiosk FaceID</p>
          <p className="mt-1 text-emerald-100/80">Đây là trang riêng cho camera dùng chung tại văn phòng. Nếu muốn chấm công cá nhân bằng vị trí, hãy mở trang GPS bên dưới.</p>
          <button type="button" onClick={() => navigate('/attendance')} className="mt-3 min-h-11 w-full rounded-xl bg-emerald-600 px-4 text-sm font-bold text-white">Mở trang chấm công GPS</button>
        </div>

        {/* Status ticker pill */}
        <div className="w-full max-w-4xl flex items-center justify-between text-xs px-2">
          <div className="flex items-center gap-2 text-slate-400">
            <Activity className="w-3.5 h-3.5 text-teal-400 animate-pulse" />
            <span className="break-words max-w-xs sm:max-w-md">{statusMessage}</span>
            {liveInstruction && <span className="font-semibold text-amber-300">{liveInstruction}</span>}
          </div>
        </div>

        {/* Thanh Điều Khiển Chế Độ Ghi Nhận Ra/Vào */}
        <div className="flex w-full max-w-4xl flex-col items-center justify-between gap-3 px-2 sm:flex-row">
          <div className="flex w-full flex-col items-start gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              Chế độ điểm danh:
            </span>
            <div className="flex w-full items-center bg-slate-900/90 p-1 rounded-xl border border-slate-800 shadow-sm sm:w-auto">
              <button
                type="button"
                disabled={isVerifying}
                onClick={() => changeMode('AUTO')}
                className={`min-h-11 flex-1 justify-center px-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 sm:flex-none sm:px-3 ${
                  attendanceMode === 'AUTO'
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span>⚡ Tự Động</span>
              </button>
              <button
                type="button"
                disabled={isVerifying}
                onClick={() => changeMode('CHECK_IN')}
                className={`min-h-11 flex-1 justify-center px-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 sm:flex-none sm:px-3 ${
                  attendanceMode === 'CHECK_IN'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-emerald-300'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span>Vào Ca</span>
              </button>
              <button
                type="button"
                disabled={isVerifying}
                onClick={() => changeMode('CHECK_OUT')}
                className={`min-h-11 flex-1 justify-center px-2 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 sm:flex-none sm:px-3 ${
                  attendanceMode === 'CHECK_OUT'
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-sky-300'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-sky-400" />
                <span>Tan Ca</span>
              </button>
            </div>
          </div>

          <div className="text-xs text-slate-400 hidden sm:block">
            {attendanceMode === 'AUTO' && '💡 Quét lại khi hết ca để ghi giờ ra. Nếu về sớm, chọn Tan Ca.'}
            {attendanceMode === 'CHECK_IN' && '🟢 Đang cố định: Chấm công vào ca'}
            {attendanceMode === 'CHECK_OUT' && '🔵 Đang cố định: Chấm công tan ca'}
          </div>
        </div>

        <p className="text-xs text-slate-400 text-center">
          Kiosk gửi vùng ảnh 80×80 đến máy chủ để kiểm tra người thật. Ảnh chỉ được xử lý trong bộ nhớ.
        </p>
        {/* Khung quét Camera Lớn chiếm trọn trung tâm */}
        <div
          className={`relative w-full max-w-4xl aspect-[16/10] sm:aspect-[16/9] ${!cameraActive ? 'min-h-72' : ''} rounded-3xl overflow-hidden bg-slate-900 border-2 transition-all duration-300 shadow-2xl flex items-center justify-center ${
            faceCount > 1
              ? 'border-amber-400 shadow-amber-500/30 ring-4 ring-amber-500/15'
              : scanProgress > 50
              ? 'border-emerald-500/80 shadow-emerald-500/30 ring-4 ring-emerald-500/20'
              : 'border-teal-500/40 shadow-teal-500/20'
          }`}
        >
          {/* Màn Hình Khi Camera Đang Tắt */}
          {!cameraActive && (
            <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center p-6 text-center z-20 animate-fade-in">
              <div className="w-20 h-20 rounded-3xl bg-slate-900 border-2 border-slate-800 flex items-center justify-center mb-4 text-slate-400 shadow-2xl">
                <CameraOff className="w-10 h-10 text-slate-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1.5">Camera đang tạm tắt</h3>
              <p className="text-xs text-slate-400 max-w-sm mb-5 leading-relaxed">
                {connection === 'offline'
                  ? 'Mất kết nối. Kiosk sẽ tự kiểm tra lại khi có mạng.'
                  : connection === 'denied'
                    ? 'Hãy kiểm tra mã Kiosk hoặc nhờ quản trị viên mở khóa thiết bị.'
                    : cameraWanted ? 'Đang chuẩn bị camera…' : 'Bấm nút bên dưới hoặc phím C để mở lại camera.'}
              </p>
              {cameraAccessError && <p role="alert" className="mb-4 max-w-sm rounded-xl border border-rose-700 bg-rose-950/70 p-3 text-left text-xs leading-relaxed text-rose-100">{cameraAccessError}</p>}
              <button
                type="button"
                onClick={toggleCamera}
                className="min-h-12 rounded-2xl bg-emerald-600 px-6 py-3 text-white text-sm font-bold shadow-xl shadow-emerald-600/30 transition flex items-center gap-2.5 cursor-pointer ring-4 ring-emerald-500/20"
              >
                <Camera className="w-5 h-5" />
                {connection === 'offline' ? 'Kết nối lại' : connection === 'denied' ? 'Cài đặt cam' : 'Bật Camera Ngay (Phím C)'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/attendance')}
                className="mt-3 min-h-12 px-5 rounded-xl border border-slate-600 text-slate-200 hover:bg-slate-800 text-sm font-semibold transition"
              >
                Chuyển sang chấm công GPS
              </button>
            </div>
          )}

          <video
            ref={videoRef}
            playsInline
            muted
            className={`w-full h-full object-cover ${isMirrored ? '-scale-x-100' : ''}`}
          />
          <canvas
            ref={canvasRef}
            className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${isMirrored ? '-scale-x-100' : ''}`}
          />

          {selectedFaceRect && cameraActive && !waitingForExit && !attendanceResult && (
            <div
              aria-label="Khuôn mặt đang được kiosk xác minh"
              className="absolute z-10 pointer-events-none rounded-xl border-[3px] border-emerald-400 transition-all duration-150"
              style={{ left: `${selectedFaceRect.left}%`, top: `${selectedFaceRect.top}%`, width: `${selectedFaceRect.width}%`, height: `${selectedFaceRect.height}%` }}
            >
              <span className="absolute -top-7 left-0 whitespace-nowrap rounded-md bg-emerald-500 px-2 py-1 text-[10px] font-bold text-slate-950 shadow">
                ĐANG XÁC MINH NGƯỜI NÀY
              </span>
            </div>
          )}

          {/* Viền góc định vị khuôn mặt (Biometric Corner Brackets) */}
          <div className="absolute inset-0 pointer-events-none">
            <div
              className={`absolute top-6 left-6 w-16 h-16 border-t-4 border-l-4 rounded-tl-2xl opacity-90 shadow-lg transition-colors duration-300 ${
                faceCount > 1
                  ? 'border-amber-400 shadow-amber-500/50'
                  : scanProgress > 50
                  ? 'border-emerald-400 shadow-emerald-400/60'
                  : 'border-teal-500 shadow-teal-500/50'
              }`}
            />
            <div
              className={`absolute top-6 right-6 w-16 h-16 border-t-4 border-r-4 rounded-tr-2xl opacity-90 shadow-lg transition-colors duration-300 ${
                faceCount > 1
                  ? 'border-amber-400 shadow-amber-500/50'
                  : scanProgress > 50
                  ? 'border-emerald-400 shadow-emerald-400/60'
                  : 'border-teal-500 shadow-teal-500/50'
              }`}
            />
            <div
              className={`absolute bottom-6 left-6 w-16 h-16 border-b-4 border-l-4 rounded-bl-2xl opacity-90 shadow-lg transition-colors duration-300 ${
                faceCount > 1
                  ? 'border-amber-400 shadow-amber-500/50'
                  : scanProgress > 50
                  ? 'border-emerald-400 shadow-emerald-400/60'
                  : 'border-teal-500 shadow-teal-500/50'
              }`}
            />
            <div
              className={`absolute bottom-6 right-6 w-16 h-16 border-b-4 border-r-4 rounded-br-2xl opacity-90 shadow-lg transition-colors duration-300 ${
                faceCount > 1
                  ? 'border-amber-400 shadow-amber-500/50'
                  : scanProgress > 50
                  ? 'border-emerald-400 shadow-emerald-400/60'
                  : 'border-teal-500 shadow-teal-500/50'
              }`}
            />

            {/* Glowing Scanline Animation */}
            {cameraActive && !attendanceResult && !checkInError && (
              <div
                className={`w-full h-1 bg-gradient-to-r opacity-80 animate-pulse ${
                    faceCount > 1
                    ? 'from-transparent via-amber-400 to-transparent'
                    : 'from-transparent via-emerald-400 to-transparent'
                }`}
              />
            )}
          </div>

          {/* Hướng dẫn nhìn thẳng phía trên */}
          {cameraActive && modelsLoaded && !attendanceResult && !checkInError && !isVerifying && (
            <div className="absolute top-6 inset-x-0 mx-auto w-fit z-20 pointer-events-none">
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-slate-950/85 backdrop-blur-md border border-slate-700/80 text-slate-200 text-xs font-medium shadow-2xl">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>{recoveryMessage || (waitingForExit ? (faceNotice || 'Vui lòng rời khung hình để đón lượt tiếp theo.') : faceCount > 1 ? 'Tạm dừng quét. Mỗi lượt chỉ một người trước camera.' : 'Vui lòng nhìn thẳng vào ống kính để ghi nhận công')}</span>
              </div>
            </div>
          )}

          {/* Thanh Tiến Độ Nhận Diện Tức Thì Khi Có Mặt */}
          {scanProgress > 0 && !attendanceResult && !checkInError && faceCount > 0 && !waitingForExit && (
            <div className="absolute top-18 inset-x-0 mx-auto w-fit z-20 pointer-events-none animate-fade-in">
              <div className="flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-emerald-950/90 backdrop-blur-md border border-emerald-500/50 text-emerald-300 text-xs font-semibold shadow-xl">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                <span>{isVerifying ? 'Đang ghi nhận chấm công' : challengeRef.current ? 'Đang đối chiếu danh tính' : 'Đang nhận diện khuôn mặt'}... {scanProgress}%</span>
              </div>
            </div>
          )}

          {/* Overlay Đang Xử Lý So Khớp Danh Tính */}
          {isVerifying && !attendanceResult && !checkInError && (
            <div className="absolute top-6 inset-x-0 mx-auto w-fit z-20 pointer-events-none animate-fade-in">
              <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-teal-950/90 backdrop-blur-md border border-teal-500/60 text-teal-200 text-xs font-semibold shadow-2xl">
                <RefreshCw className="w-4 h-4 animate-spin text-teal-400" />
                <span>Đang so khớp danh tính và lưu log chấm công...</span>
              </div>
            </div>
          )}

          {/* Kết quả nhận diện hiển thị gọn ngay dưới khuôn mặt */}
          {attendanceResult && selectedFaceRect && (
            <div
              role="status"
              className="absolute z-30 max-w-[82%] -translate-x-1/2 rounded-lg border border-emerald-400/60 bg-slate-950/90 px-2.5 py-1.5 text-center text-[10px] leading-snug text-white shadow-lg backdrop-blur-sm"
              style={{
                left: `${Math.min(82, Math.max(18, selectedFaceRect.left + selectedFaceRect.width / 2))}%`,
                top: `${Math.min(88, selectedFaceRect.top + selectedFaceRect.height + 1)}%`,
              }}
            >
              <span className="font-bold text-emerald-300">{attendanceResult.employee.fullName}</span>
              {attendanceResult.employee.role && <span className="text-slate-300"> · {attendanceResult.employee.role === 'CEO' ? 'Tổng Giám đốc' : attendanceResult.employee.role === 'HR_MANAGER' ? 'Trưởng phòng Nhân sự' : attendanceResult.employee.role === 'MANAGER' ? 'Quản lý' : 'Nhân viên'}</span>}
              <span className="text-slate-300">
                {' · '}{attendanceResult.actionType === 'CHECK_IN'
                  ? `${attendanceResult.attendance.isLate ? 'Vào ca muộn' : 'Vào ca'} ${attendanceResult.attendance.checkInTime || attendanceResult.attendance.time || currentTime}`
                  : `Vào ${attendanceResult.attendance.checkInTime || '—'} · Ra ${attendanceResult.attendance.checkOutTime || attendanceResult.attendance.time || currentTime}`}
                {attendanceResult.actionType === 'CHECK_IN' && attendanceResult.attendance.isLate && ` (${attendanceResult.attendance.lateMinutes || 0} phút)`}
              </span>
              <div className="mt-0.5">
                {mismatchFeedback === 'sent' ? <span className="text-emerald-300">Đã gửi cho quản trị viên kiểm tra</span> : <button type="button" onClick={reportIncorrectMatch} disabled={mismatchFeedback === 'sending'} className="min-h-6 text-amber-200 underline underline-offset-2 disabled:opacity-60">{mismatchFeedback === 'sending' ? 'Đang gửi…' : mismatchFeedback === 'failed' ? 'Gửi lại báo cáo sai người' : 'Sai người? Báo quản trị viên'}</button>}
              </div>
            </div>
          )}
          {faceNotice && selectedFaceRect && cameraActive && (
            <div
              role="status"
              className="absolute z-30 pointer-events-none max-w-[82%] -translate-x-1/2 rounded-lg border border-amber-400/60 bg-slate-950/90 px-2.5 py-1.5 text-center text-[10px] font-semibold leading-snug text-amber-200 shadow-lg backdrop-blur-sm"
              style={{
                left: `${Math.min(82, Math.max(18, selectedFaceRect.left + selectedFaceRect.width / 2))}%`,
                top: `${Math.min(88, selectedFaceRect.top + selectedFaceRect.height + 1)}%`,
              }}
            >
              {faceNotice}
            </div>
          )}
          {/* THÔNG BÁO THẤT BẠI */}
          {checkInError && (
            <div role="alert" className="absolute bottom-4 inset-x-4 max-w-xl mx-auto bg-slate-950/95 backdrop-blur-xl border border-rose-500/70 rounded-2xl p-4 shadow-[0_0_30px_rgba(244,63,94,0.3)] z-30 animate-fade-in">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-rose-500/20 border border-rose-500 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-6 h-6 text-rose-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-bold text-rose-400 uppercase tracking-wide">
                    {checkInError.fallbackTo1To1 ? 'Chưa xác minh được khuôn mặt' : 'Chưa chấm công được'}
                  </div>
                  <p className="text-sm text-white font-medium">{checkInError.message}</p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    {checkInError.fallbackTo1To1
                      ? 'Bạn có thể chuyển sang chấm công GPS hoặc nhờ HR hỗ trợ.'
                      : 'Hãy thử lại một lần. Nếu camera vẫn không nhận diện được, chuyển sang chấm công GPS hoặc nhờ HR hỗ trợ.'}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCheckInError(null);
                      setIsVerifying(false);
                      stableFramesRef.current = 0;
                      setScanProgress(0);
                      challengeRef.current = null;
                      requestingChallengeRef.current = false;
                    }}
                    className="min-h-11 rounded-xl bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/15"
                  >
                    Thử lại
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/attendance')}
                    className="min-h-11 rounded-xl bg-emerald-600/20 px-3 text-xs font-bold text-emerald-200 hover:bg-emerald-600/30"
                  >
                    Chấm công bằng GPS
                  </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* CẢNH BÁO NHIỀU KHUÔN MẶT */}
          {faceCount > 1 && !attendanceResult && !checkInError && !waitingForExit && (
            <div className="absolute bottom-4 inset-x-4 max-w-xl mx-auto bg-slate-950/95 backdrop-blur-xl border border-amber-400/60 rounded-2xl p-4 shadow-2xl z-30 animate-fade-in">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/60 flex items-center justify-center shrink-0">
                  <UserCheck className="w-6 h-6 text-amber-300" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-amber-200 uppercase tracking-wider flex items-center gap-1.5">
                    <span>{faceCount} người trong khung hình</span>
                  </div>
                  <p className="text-xs text-white font-medium mt-0.5">
                    Kiosk tạm dừng quét để tránh nhận nhầm người.
                  </p>
                  <p className="text-[10px] text-slate-300 mt-0.5">
                    Vui lòng để từng người đứng trước camera; hệ thống sẽ tự quét lại khi chỉ còn một khuôn mặt.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {user?.role === 'CEO' && summary && (
          <section className="w-full max-w-4xl rounded-2xl border border-slate-800 bg-slate-900 p-4" aria-label="Tổng hợp hôm nay">
            <h2 className="font-semibold text-teal-300">Chấm công hôm nay · {summary.date}</h2>
            <div className="mt-3 h-2 rounded-full bg-slate-700 overflow-hidden">
              <div className="h-full bg-teal-400" style={{width: Math.min(100, 100 * summary.checkedIn / Math.max(1, summary.activeEmployees)) + '%'}} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              {[['Đã vào ca', summary.checkedIn], ['Đã tan ca', summary.checkedOut], ['Đi muộn', summary.late], ['Chưa ghi nhận', summary.withoutCheckInRecord]].map(([label, count]) => (
                <div key={label}><dt className="text-slate-300">{label}</dt><dd className="text-xl font-semibold">{count}</dd></div>
              ))}
            </dl>
          </section>
        )}

        {/* Băng Chuyền Hiển Thị Lịch Sử Lượt Chấm Công Vừa Xong */}
        <div className="w-full max-w-4xl bg-slate-900/80 border border-slate-800/90 rounded-2xl p-4 shadow-xl">
          <div className="flex items-center justify-between mb-3 border-b border-slate-800/80 pb-2.5">
            <span className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-teal-400" />
              Lượt Chấm Công Vừa Ghi Nhận Tại Kiosk
            </span>
            <span className="text-[11px] text-slate-400">
              {recentAttendances.length > 0 ? `${recentAttendances.length} lượt gần nhất` : 'Đang chờ lượt điểm danh...'}
            </span>
          </div>

          {recentAttendances.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {recentAttendances.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-slate-950/70 border border-slate-800/80 rounded-xl flex flex-col justify-between text-xs hover:border-slate-700 transition"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-slate-100 truncate max-w-[140px]" title={item.fullName}>
                      {item.fullName}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        item.actionType === 'CHECK_IN'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {item.actionType === 'CHECK_IN' ? 'VÀO' : 'RA'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-400 text-[11px] font-mono">
                    <span>{item.time}</span>
                    {item.actionType === 'CHECK_IN' ? (
                      item.isLate ? (
                        <span className="text-amber-400">Muộn {item.lateMinutes}p</span>
                      ) : (
                        <span className="text-emerald-400">Đúng giờ ✓</span>
                      )
                    ) : (
                      <span className="text-sky-400">
                        {Math.floor((item.workDurationMinutes || 0) / 60)}h{(item.workDurationMinutes || 0) % 60}m
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-4 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-400" />
              <span>Chưa có lượt điểm danh nào trong phiên này. Hãy bước vào trước camera để hệ thống tự động ghi nhận!</span>
            </div>
          )}
        </div>
      </main>

      {/* MODAL CẤU HÌNH & HIỆU CHỈNH CAMERA */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 sm:p-8 shadow-2xl relative animate-fade-in text-white">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-teal-400">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold">Cấu Hình & Hiệu Chỉnh Camera Kiosk</h3>
                  <p className="text-xs text-slate-400">
                    Đặc quyền Quản trị viên: <span className="text-teal-400 font-semibold">{user?.fullName} ({user?.role})</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setTokenInput(''); setIsSettingsOpen(false); }}
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-5 text-xs">
              {/* 1. Chọn Camera đầu vào */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5 flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-teal-400" />
                  Chọn Thiết Bị Camera:
                </label>
                <select
                  value={draft.deviceId}
                  onChange={(e) => setDraft({ ...draft, deviceId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 focus:outline-none focus:border-teal-500 cursor-pointer"
                >
                  <option value="">Camera mặc định</option>
                  {draft.deviceId && !videoDevices.some(d => d.deviceId === draft.deviceId) && (
                    <option value={draft.deviceId}>Camera đã lưu (không tìm thấy)</option>
                  )}
                  {videoDevices.filter(d => d.deviceId).map((d, idx) => (
                    <option key={d.deviceId || idx} value={d.deviceId}>
                      {d.label || `Camera ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Chọn Độ phân giải */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1.5">
                  Độ Phân Giải Thu Hình:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {resolutions.map((res) => (
                    <button
                      key={res.label}
                      type="button"
                      onClick={() => setDraft({ ...draft, resolution: res })}
                      className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                        draft.resolution.width === res.width
                          ? 'border-indigo-500 bg-indigo-500/20 text-teal-300 font-bold'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      {res.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. Lật gương hình ảnh */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-950 border border-slate-800">
                <div>
                  <div className="font-semibold text-slate-200">Lật Gương Hình Ảnh (Mirror Camera)</div>
                  <div className="text-[11px] text-slate-400">Giúp nhân viên soi gương tự nhiên khi đứng trước Kiosk</div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.isMirrored}
                  onChange={(e) => setDraft({ ...draft, isMirrored: e.target.checked })}
                  className="w-4 h-4 rounded text-teal-600 focus:ring-teal-500 bg-slate-800 border-slate-700 cursor-pointer"
                />
              </div>

              {/* 4. Điều chỉnh độ nhạy nhận diện (minConfidence) */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <span className="font-semibold text-slate-300">Độ Nhạy Nhận Diện (minConfidence):</span>
                  <span className="font-mono text-teal-400 font-bold">{draft.minConfidence}</span>
                </div>
                <input
                  type="range"
                  min="0.3"
                  max="0.8"
                  step="0.05"
                  value={draft.minConfidence}
                  onChange={(e) => setDraft({ ...draft, minConfidence: parseFloat(e.target.value) })}
                  className="w-full accent-teal-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                  <span>0.3 (Nhạy hơn)</span>
                  <span>0.5 (Chuẩn khuyến nghị)</span>
                  <span>0.8 (Khắt khe)</span>
                </div>
              </div>

              {/* 5. Cập nhật Kiosk Secret Token */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  Mã Bí Mật Kiosk Device (Token):
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  aria-label="Mã thiết bị Kiosk"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder={kioskToken ? 'Để trống để giữ mã hiện tại' : 'Dán mã thiết bị Kiosk'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 font-mono focus:outline-none focus:border-teal-500"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  CEO hoặc HR Manager cấp mã tại <a href="/settings?tab=kiosk" className="text-teal-300 underline">Cấu hình Tham số → Thiết bị Kiosk</a>. Mỗi máy dùng một mã riêng.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-8 pt-4 border-t border-slate-800">
              <button
                type="button"
                onClick={() => { setTokenInput(''); setIsSettingsOpen(false); }}
                className="px-4 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-semibold transition cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSaveCameraConfig}
                className="px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-lg shadow-teal-700/30 cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Áp Dụng Cấu Hình
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default KioskPage;
