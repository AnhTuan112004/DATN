/**
 * [Tuyển dụng & Cổng công khai] Công cụ kiểm tra camera và micro cho ứng viên trên Candidate Portal trước buổi phỏng vấn trực tuyến.
 * @author nat
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Mic, Square } from 'lucide-react';

// [nat] Component giao diện InterviewDeviceCheck (Interview thiết bị Check)
export const InterviewDeviceCheck: React.FC = () => {
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState('');
  const [microphoneError, setMicrophoneError] = useState('');
  const [microphoneRunning, setMicrophoneRunning] = useState(false);
  const [microphoneLevel, setMicrophoneLevel] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const microphoneStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isMountedRef = useRef(false);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = cameraStream;
  }, [cameraStream]);

  const stopCamera = useCallback(() => {
    cameraStream?.getTracks().forEach((track) => track.stop());
    setCameraStream(null);
  }, [cameraStream]);

  const stopMicrophone = useCallback(() => {
    if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = null;
    microphoneStreamRef.current?.getTracks().forEach((track) => track.stop());
    microphoneStreamRef.current = null;
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') void audioContextRef.current.close();
    audioContextRef.current = null;
    setMicrophoneRunning(false);
    setMicrophoneLevel(0);
  }, []);

  useEffect(() => () => cameraStream?.getTracks().forEach((track) => track.stop()), [cameraStream]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      microphoneStreamRef.current?.getTracks().forEach((track) => track.stop());
      if (animationFrameRef.current !== null) cancelAnimationFrame(animationFrameRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') void audioContextRef.current.close();
    };
  }, []);

  const startCamera = async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Trình duyệt hoặc kết nối hiện tại không hỗ trợ kiểm tra camera.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      setCameraStream(stream);
    } catch {
      if (isMountedRef.current) setCameraError("Chưa thể mở camera. Hãy kiểm tra quyền trình duyệt hoặc thiết bị.");
    }
  };

  const startMicrophone = async () => {
    setMicrophoneError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicrophoneError("Trình duyệt hoặc kết nối hiện tại không hỗ trợ kiểm tra microphone.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      microphoneStreamRef.current = stream;
      const AudioContextConstructor = window.AudioContext;
      const context = new AudioContextConstructor();
      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      audioContextRef.current = context;
      setMicrophoneRunning(true);
      const sample = () => {
        analyser.getByteTimeDomainData(samples);
        const rms = Math.sqrt(samples.reduce((total, value) => total + ((value - 128) / 128) ** 2, 0) / samples.length);
        setMicrophoneLevel(Math.min(100, Math.round(rms * 240)));
        animationFrameRef.current = requestAnimationFrame(sample);
      };
      sample();
    } catch {
      if (isMountedRef.current) {
        setMicrophoneError("Chưa thể mở microphone. Hãy kiểm tra quyền trình duyệt hoặc thiết bị.");
        stopMicrophone();
      }
    }
  };

  return <section aria-labelledby="interview-device-check-title" className="mt-5 rounded-xl border border-line bg-surface p-4">
    <div className="flex items-start gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><Camera size={17} /></span><div><h3 id="interview-device-check-title" className="text-sm font-semibold">Chuẩn bị thiết bị</h3><p className="mt-1 text-xs leading-5 text-muted">Chỉ kiểm tra khi bạn bấm nút. Hình và âm thanh chỉ xử lý trên thiết bị, không ghi hoặc gửi đi.</p></div></div>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <div className="min-w-0 rounded-lg bg-bg p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="inline-flex items-center gap-2 text-sm font-medium"><Camera size={15} /> Camera</p>{cameraStream ? <button type="button" onClick={stopCamera} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-semibold"><Square size={12} /> Dừng</button> : <button type="button" onClick={() => void startCamera()} className="min-h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-white">Kiểm tra camera</button>}</div>{cameraStream && <video ref={videoRef} autoPlay muted playsInline aria-label="Xem trước camera trên thiết bị" className="mt-3 max-h-40 w-full rounded-lg bg-black object-cover" />}{cameraError && <p role="alert" className="mt-2 text-xs text-rose-700">{cameraError}</p>}</div>
      <div className="min-w-0 rounded-lg bg-bg p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="inline-flex items-center gap-2 text-sm font-medium"><Mic size={15} /> Microphone</p>{microphoneRunning ? <button type="button" onClick={stopMicrophone} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-semibold"><Square size={12} /> Dừng kiểm tra</button> : <button type="button" onClick={() => void startMicrophone()} className="min-h-9 rounded-lg bg-primary px-3 text-xs font-semibold text-white">Kiểm tra microphone</button>}</div>{microphoneRunning && <div className="mt-3"><label htmlFor="microphone-level" className="text-xs text-muted">Mức âm thanh đầu vào</label><progress id="microphone-level" aria-label="Mức âm thanh đầu vào" max={100} value={microphoneLevel} className="mt-1 block h-2 w-full accent-emerald-600" /><p role="status" className="mt-1 text-xs text-muted">{microphoneLevel > 5 ? "Microphone đang nhận âm thanh." : "Hãy nói thử để kiểm tra."}</p></div>}{microphoneError && <p role="alert" className="mt-2 text-xs text-rose-700">{microphoneError}</p>}</div>
    </div>
  </section>;
};
