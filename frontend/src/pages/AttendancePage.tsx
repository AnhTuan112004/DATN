/**
 * [Chấm công & FaceID Kiosk] Trang chấm công GPS Geofencing cho nhân viên và bảng theo dõi nhật ký vào/ra ca toàn công ty.
 * @author nat
 */
import React, { useState, useEffect, useCallback } from 'react';
import {
  MapPin,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Navigation,
  Calendar,
  ChevronRight,
  Loader2,
  AlertCircle,
  Building2,
  Check,
  ScanFace,
  QrCode,
  ArrowUpRight,
  Activity,
  History,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { attendanceApi } from '../api/attendance';
import { companiesApi, LocationItem } from '../api/companies';
import {
  TodayAttendanceData,
  AttendanceHistoryItem,
  GpsCheckInResponse,
} from '../types/attendance';
import { calculateHaversineDistanceMeters, formatDistance } from '../utils/formatters';

// [nat] Component giao diện AttendancePage (chấm công trang giao diện)
export const AttendancePage: React.FC = () => {
  const { user, hasRole } = useAuth();
  const canManageLocations = hasRole(['CEO', 'HR_MANAGER']);

  // Trạng thái định vị GPS hiện tại
  const [gpsLoading, setGpsLoading] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  // Danh sách địa điểm công ty và địa điểm đang hoạt động
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);
  const [locationsError, setLocationsError] = useState(false);

  // Attendance state
  const [todayData, setTodayData] = useState<TodayAttendanceData | null>(null);
  const [history, setHistory] = useState<AttendanceHistoryItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [attendanceDataError, setAttendanceDataError] = useState(false);

  // Trạng thái thao tác bấm chấm công
  const [submittingGps, setSubmittingGps] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<GpsCheckInResponse | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Realtime clock
  const [currentTime, setCurrentTime] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // 1. Tải danh sách địa điểm văn phòng
  // Nạp các địa điểm được phép chấm GPS để kiểm tra tọa độ trước khi gửi bản ghi công.
  const fetchLocations = useCallback(async () => {
    setLoadingLocations(true);
    setLocationsError(false);
    try {
      const res = await companiesApi.getLocations();
      setLocations(res.data);
    } catch (err) {
      console.error('Lỗi tải danh sách địa điểm GPS:', err);
      setLocationsError(true);
    } finally {
      setLoadingLocations(false);
    }
  }, []);

  // 2. Tải thông tin chấm công hôm nay & lịch sử
  // Lấy trạng thái ca hiện tại; giao diện dựa vào đây để quyết định nút vào ca hay ra ca.
  const fetchAttendanceStatus = useCallback(async () => {
    setLoadingData(true);
    setAttendanceDataError(false);
    try {
      const [todayRes, historyRes] = await Promise.all([
        attendanceApi.getTodayAttendance(),
        attendanceApi.getMyAttendanceHistory(15),
      ]);
      setTodayData(todayRes.data);
      setHistory(historyRes.data);
    } catch (err) {
      console.error('Lỗi tải dữ liệu chấm công:', err);
      setAttendanceDataError(true);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    fetchLocations();
    fetchAttendanceStatus();
  }, [fetchLocations, fetchAttendanceStatus]);

  // 3. Lấy vị trí GPS từ thiết bị (HTML5 Geolocation API)
  const [gpsDenied, setGpsDenied] = useState(false);
  const acquireDeviceGps = useCallback(() => {
    setGpsDenied(false);
    setCoords(null);
    if (!window.isSecureContext) {
      setGpsError('Hãy mở trang chấm công qua HTTPS để sử dụng vị trí.');
      return;
    }
    if (!navigator.geolocation) {
      setGpsError('Trình duyệt hoặc thiết bị của bạn không hỗ trợ định vị Geolocation.');
      return;
    }

    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGpsLoading(false);
      },
      (err) => {
        let msg = 'Không thể lấy tọa độ vị trí.';
        if (err.code === err.PERMISSION_DENIED) {
          setGpsDenied(true);
          msg = 'Quyền truy cập vị trí GPS bị từ chối. Vui lòng cấp quyền trong cài đặt trình duyệt / điện thoại để điểm danh.';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          msg = 'Tín hiệu vệ tinh vị trí hiện không khả dụng. Vui lòng bật GPS trên thiết bị.';
        } else if (err.code === err.TIMEOUT) {
          msg = 'Quá thời gian lấy tín hiệu định vị GPS. Vui lòng thử lại.';
        }
        setGpsError(msg);
        setGpsLoading(false);
      },
      {
        enableHighAccuracy: true,
        // GPS trên điện thoại có thể cần hơn 10 giây để xác định vị trí sau khi người dùng bật.
        timeout: 20000,
        maximumAge: 0,
      }
    );
  }, []);

  // Chỉ tự làm mới khi người dùng đã cấp quyền cho trang này.
  useEffect(() => {
    let active = true;
    navigator.permissions?.query({ name: 'geolocation' }).then(permission => {
      if (active && permission.state === 'granted') acquireDeviceGps();
    }).catch(() => { /* Trình duyệt không hỗ trợ truy vấn quyền vẫn dùng nút thủ công. */ });
    return () => { active = false; };
  }, [acquireDeviceGps]);

  // 4. Tính toán khoảng cách đến địa điểm văn phòng hiện tại (hoặc gần nhất)
  const activeLocation = locations.find((l) => l.isPrimary) || locations[0] || null;

  let closestLocation: LocationItem | null = activeLocation;
  let minDistanceMeters = Infinity;
  let isWithinGeofence = false;

  if (coords && locations.length > 0) {
    if (activeLocation) {
      closestLocation = activeLocation;
      minDistanceMeters = calculateHaversineDistanceMeters(
        coords.lat,
        coords.lng,
        activeLocation.latitude,
        activeLocation.longitude
      );
      const allowedRadius = activeLocation.radiusMeters || 100;
      isWithinGeofence = minDistanceMeters <= allowedRadius;
    } else {
      for (const loc of locations) {
        const dist = calculateHaversineDistanceMeters(
          coords.lat,
          coords.lng,
          loc.latitude,
          loc.longitude
        );
        if (dist < minDistanceMeters) {
          minDistanceMeters = dist;
          closestLocation = loc;
        }
        const allowedRadius = loc.radiusMeters || 100;
        if (dist <= allowedRadius) {
          isWithinGeofence = true;
        }
      }
    }
  }

  // 5. Thực hiện điểm danh GPS
  // Xin vị trí từ trình duyệt, gửi tọa độ đến backend để kiểm tra geofence và ghi nhận giờ công.
  const handleGpsCheckIn = async () => {
    if (!coords) {
      acquireDeviceGps();
      return;
    }

    setSubmittingGps(true);
    setActionError(null);
    setActionSuccess(null);

    try {
      const res = await attendanceApi.checkInGps({
        expectedAction: todayData?.hasCheckIn ? 'CHECK_OUT' : 'CHECK_IN',
        latitude: coords.lat,
        longitude: coords.lng,
        accuracy: coords.accuracy,
        deviceId: navigator.userAgent.includes('Mobile') ? 'mobile_browser' : 'desktop_browser',
      });

      setActionSuccess(res);
      await fetchAttendanceStatus();
    } catch (err: unknown) {
      console.error('Lỗi điểm danh GPS:', err);
      const errMsg =
        err instanceof Error
          ? err.message
          : 'Không thể thực hiện điểm danh GPS vào lúc này';
      setActionError(errMsg);
      await fetchAttendanceStatus();
    } finally {
      setSubmittingGps(false);
    }
  };

  const isLateShift = todayData?.isLate;
  const isCheckedIn = todayData?.hasCheckIn;
  const isCheckedOut = todayData?.hasCheckOut;
  const blocked = submittingGps || gpsLoading || loadingData || attendanceDataError ||
    !todayData || isCheckedOut || (!!coords && !isWithinGeofence);

  // Trang lịch công kết hợp thao tác chấm công, lịch sử, bộ lọc và phần giải trình/duyệt.
  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-14 font-sans select-none animate-fadeIn text-fg">
      {/* 1. Header & Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-2 pb-4 border-b border-line">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold text-muted bg-surface-2 border border-line px-2 py-0.5 rounded uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Cổng Chấm Công Đa Kênh
            </span>
            <span className="text-muted">·</span>
            <span className="text-xs text-muted font-medium">Định vị GPS • Kiosk FaceID</span>
          </div>
          <h1 className="text-2xl sm:text-[1.75rem] font-bold text-fg leading-tight font-display">
            Điểm Danh & Ghi Nhận Công
          </h1>
          <p className="text-xs sm:text-sm text-muted max-w-xl leading-relaxed">
            Xin chào, <strong className="text-fg font-semibold">{user?.fullName}</strong> ({user?.employeeCode}). Ca hành chính: <span className="font-mono text-fg font-bold">08:30 — 17:30</span>.
          </p>
        </div>

        {/* Đồng hồ số thời gian thực & Phím tắt FaceID Kiosk (chỉ hiện với CEO / HR) */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-surface border border-line shadow-sm flex items-center gap-2.5">
            <Clock className="w-4 h-4 text-primary shrink-0" />
            <div>
              <div className="text-base font-bold font-mono text-fg leading-none">
                {currentTime.toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
              </div>
              <div className="text-[10px] text-muted capitalize mt-0.5">
                {currentTime.toLocaleDateString('vi-VN', {
                  timeZone: 'Asia/Ho_Chi_Minh',
                  weekday: 'short',
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                })}
              </div>
            </div>
          </div>

          {canManageLocations && (
            <Link
              to="/kiosk"
              className="px-4 py-2.5 rounded-xl bg-primary hover:bg-blue-700 text-white border border-transparent shadow-sm text-xs font-semibold transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <ScanFace className="w-4 h-4 text-current" strokeWidth={2.5} />
              <span>Mở Kiosk FaceID</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-current" />
            </Link>
          )}
        </div>
      </div>

      <div className="sm:hidden rounded-xl border border-primary/20 bg-primary/5 px-3 py-3 text-sm leading-relaxed text-fg">
        <strong>Điểm danh trên điện thoại bằng GPS.</strong> Bấm nút bên dưới để lấy vị trí; Kiosk FaceID chỉ dùng trên camera chung tại văn phòng.
      </div>

      {/* 2. Khu vực tương tác chấm công chính */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Chấm công định vị GPS (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl bg-surface border border-line p-4 sm:p-7 shadow-sm relative overflow-hidden space-y-5 sm:space-y-6">
            {/* Header inside Radar Card */}
            <div className="flex items-center justify-between border-b border-line pb-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Navigation className="w-4 h-4 text-emerald-400" />
                <span>Vị trí để chấm công</span>
              </div>
              <button
                type="button"
                onClick={acquireDeviceGps}
                disabled={gpsLoading}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-line bg-surface-2 px-3 text-xs text-fg shadow-sm transition hover:bg-line/40"
                title="Lấy lại tọa độ GPS hiện tại"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${gpsLoading ? 'animate-spin text-emerald-400' : ''}`} />
                <span>{gpsLoading ? 'Đang định vị...' : 'Làm mới vị trí'}</span>
              </button>
            </div>

            {/* Nút chính được đặt lên đầu để không phải cuộn mới chấm công */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                disabled={blocked}
                onClick={coords ? handleGpsCheckIn : acquireDeviceGps}
                className={`min-h-12 w-full rounded-xl px-5 py-3.5 text-sm font-bold flex items-center justify-center gap-2 transition shadow-sm cursor-pointer ${!blocked
                  ? 'bg-primary hover:bg-blue-700 text-white active:scale-[0.99]'
                  : 'bg-surface-2 text-muted border border-line cursor-not-allowed'
                  }`}
              >
                {submittingGps ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /><span>Đang ghi nhận chấm công…</span></>
                ) : loadingData ? (
                  <span>Đang kiểm tra ca làm…</span>
                ) : attendanceDataError || !todayData ? (
                  <span>Chưa tải được ca làm</span>
                ) : isCheckedOut ? (
                  <span>Đã kết thúc ca hôm nay</span>
                ) : !coords && !gpsLoading ? (
                  <span>{gpsError ? 'Thử lại vị trí' : 'Cho phép vị trí để chấm công'}</span>
                ) : !coords ? (
                  <><RefreshCw className="w-5 h-5 animate-spin" /><span>Đang xác định vị trí…</span></>
                ) : !isWithinGeofence ? (
                  <><AlertTriangle className="w-5 h-5" /><span>Chưa ở trong phạm vi văn phòng</span></>
                ) : isCheckedIn && !isCheckedOut ? (
                  <><Clock className="w-5 h-5" /><span>Tan ca</span></>
                ) : (
                  <><Check className="w-5 h-5" /><span>Vào ca</span></>
                )}
              </button>
              <p className="text-center text-xs leading-relaxed text-muted">
                Chỉ ghi nhận khi bạn ở trong phạm vi văn phòng đã đăng ký.
              </p>
            </div>

            {/* Radar Animation & Distance Badge */}
            <div className="py-6 flex flex-col items-center justify-center relative">
              <div className="relative flex items-center justify-center w-40 h-40">
                {/* Outer Pulsing Geofence Ring */}
                <div
                  className={`absolute inset-0 rounded-full border-2 transition-all duration-700 ${isWithinGeofence
                    ? 'border-emerald-500/40 bg-emerald-500/10 animate-ping'
                    : coords
                      ? 'border-rose-500/30 bg-rose-500/5'
                      : 'border-line bg-surface-2'
                    }`}
                />
                {/* Intermediate Concentric Ring */}
                <div
                  className={`absolute inset-4 rounded-full border border-dashed transition-all ${isWithinGeofence
                    ? 'border-emerald-400/60 bg-emerald-500/10'
                    : coords
                      ? 'border-rose-400/40 bg-rose-500/10'
                      : 'border-slate-700'
                    }`}
                />
                {/* Central Radar Target */}
                <div
                  className={`relative z-10 w-16 h-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 ${isWithinGeofence
                    ? 'bg-primary text-white shadow-blue-600/30 scale-105'
                    : coords
                      ? 'bg-rose-600 text-white shadow-rose-600/40'
                      : 'bg-surface-2 text-muted'
                    }`}
                >
                  <MapPin className="w-8 h-8" />
                </div>
              </div>

              {/* Status Pill */}
              <div className="mt-5 text-center space-y-1">
                {gpsLoading ? (
                  <div className="flex items-center justify-center gap-2 text-xs text-muted">
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                    <span>Đang kết nối tín hiệu vệ tinh GPS độ chính xác cao...</span>
                  </div>
                ) : isWithinGeofence && closestLocation ? (
                  <div className="space-y-1.5 animate-fade-in">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold text-xs shadow-md">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      HỢP LỆ — TRONG VÙNG CHẤM CÔNG VĂN PHÒNG
                    </span>
                    <p className="text-xs text-fg">
                      Vị trí hiện tại cách <strong>{closestLocation.name}</strong>:{' '}
                      <span className="font-mono text-emerald-400 font-bold">{formatDistance(minDistanceMeters)}</span>{' '}
                      (Bán kính cho phép: {formatDistance(closestLocation.radiusMeters || 100)})
                    </p>
                  </div>
                ) : coords && closestLocation ? (
                  <div className="space-y-1.5 animate-fade-in">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 font-bold text-xs shadow-md">
                      <AlertTriangle className="w-4 h-4 text-rose-400" />
                      NGOÀI VÙNG CHẤM CÔNG VĂN PHÒNG
                    </span>
                    <p className="text-xs text-fg">
                      Cách văn phòng <strong className="text-rose-400">{formatDistance(minDistanceMeters)}</strong> (yêu cầu ≤{' '}
                      {formatDistance(closestLocation.radiusMeters || 100)})
                    </p>
                  </div>
                ) : (
                  <span className="text-xs text-muted">Vị trí dùng để kiểm tra phạm vi chấm công.</span>
                )}
              </div>
            </div>

            {/* GPS Metrics Bar */}
            <div className="p-3.5 rounded-2xl border border-line bg-surface-2 text-xs grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
              <div className="hidden sm:block">
                <span className="text-[11px] text-muted font-medium">Vĩ độ (Latitude)</span>
                <p className="font-mono text-fg font-semibold mt-0.5 truncate">
                  {coords ? coords.lat.toFixed(5) : '—'}
                </p>
              </div>
              <div className="hidden sm:block">
                <span className="text-[11px] text-muted font-medium">Kinh độ (Longitude)</span>
                <p className="font-mono text-fg font-semibold mt-0.5 truncate">
                  {coords ? coords.lng.toFixed(5) : '—'}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-muted font-medium">Độ sai số vệ tinh</span>
                <p
                  className={`font-mono font-bold mt-0.5 ${coords && coords.accuracy < 50
                    ? 'text-emerald-400'
                    : coords
                      ? 'text-amber-400'
                      : 'text-muted'
                    }`}
                >
                  {coords ? `±${coords.accuracy.toFixed(1)}m` : '—'}
                </p>
              </div>
            </div>

            {/* Thông báo kết quả thành công hoặc lỗi */}
            {gpsError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5 animate-fade-in">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1 leading-relaxed" role="alert">
                  {gpsError}
                  {gpsDenied && (
                    <details className="mt-2">
                      <summary className="cursor-pointer font-semibold underline">Cách bật quyền vị trí</summary>
                      <p className="mt-1">Mở trang bằng Safari hoặc Chrome đầy đủ, không dùng cửa sổ xem nhanh trong ứng dụng. Trong cài đặt trang web, cho phép Vị trí; trên iPhone hãy bật Vị trí chính xác. Bật định vị của máy rồi chọn Thử lại vị trí.</p>
                    </details>
                  )}
                </div>
              </div>
            )}

            {actionError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5 animate-fade-in">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed">{actionError}</div>
              </div>
            )}

            {actionSuccess && (
              <div className="p-4 rounded-2xl bg-surface-2 border border-emerald-500/40 text-xs text-fg space-y-1.5 animate-fade-in shadow-lg shadow-emerald-500/10">
                <div className="flex items-center gap-2 font-bold text-fg">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  <span className="text-sm">{actionSuccess.message}</span>
                </div>
                <div className="text-xs text-fg">
                  Thời gian ghi nhận: <span className="font-mono font-bold text-fg">{actionSuccess.data.formattedTime}</span> • Địa điểm: {actionSuccess.data.matchedLocation.name}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Right Column: Today Status & Office Locations (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {/* Today Attendance Card */}
          <div className="rounded-2xl bg-surface border border-line p-6 shadow-sm space-y-4 text-fg">
            <div className="flex items-center justify-between border-b border-line pb-3.5">
              <span className="text-xs font-bold text-fg flex items-center gap-2 uppercase tracking-wider">
                <Calendar className="w-4 h-4 text-emerald-400" />
                Trạng thái hôm nay
              </span>
              <span className="text-xs font-mono text-muted">
                {currentTime.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
              </span>
            </div>

            {loadingData ? (
              <div className="py-8 flex flex-col items-center justify-center text-xs text-muted gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-emerald-400" />
                <span>Đang tải thông tin điểm danh...</span>
              </div>
            ) : attendanceDataError && !todayData ? (
              <div role="status" className="space-y-3 py-6 text-center">
                <p className="text-sm font-semibold text-fg">Chưa tải được trạng thái chấm công hôm nay.</p>
                <p className="text-xs text-muted">Chưa thể xác nhận bạn đã vào ca hay chưa.</p>
                <button type="button" onClick={() => void fetchAttendanceStatus()} className="min-h-11 rounded-xl bg-surface-2 px-4 text-sm font-semibold text-primary hover:bg-primary/10">Thử tải lại</button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Giờ vào */}
                <div className="p-3.5 rounded-2xl border border-line bg-surface-2 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-muted">Giờ vào (Check-in)</span>
                    <p className="mt-0.5">
                      {todayData?.checkInTime ? (
                        <span className="text-base font-bold font-mono text-fg">
                          {new Date(todayData.checkInTime).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                        </span>
                      ) : (
                        <span className="text-xs text-muted italic">
                          Chưa ghi nhận vào ca
                        </span>
                      )}
                    </p>
                  </div>
                  {todayData?.hasCheckIn && (
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${isLateShift
                        ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                        }`}
                    >
                      {isLateShift ? 'Đi muộn' : 'Đúng giờ ✓'}
                    </span>
                  )}
                </div>

                {/* Giờ ra */}
                <div className="p-3.5 rounded-2xl border border-line bg-surface-2 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-muted">Giờ ra (Check-out)</span>
                    <p className="mt-0.5">
                      {todayData?.checkOutTime ? (
                        <span className="text-base font-bold font-mono text-fg">
                          {new Date(todayData.checkOutTime).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}
                        </span>
                      ) : (
                        <span className="text-xs text-muted italic">
                          Chưa ghi nhận tan ca
                        </span>
                      )}
                    </p>
                  </div>
                  {todayData?.hasCheckOut && (
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                      Đã hoàn thành ca
                    </span>
                  )}
                </div>

                {/* Tổng thời lượng làm việc */}
                {todayData?.workDurationMinutes ? (
                  <div className="p-3 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs flex items-center justify-between">
                    <span className="text-primary font-medium flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-indigo-400" />
                      Thời gian làm việc hôm nay:
                    </span>
                    <span className="font-mono font-bold text-fg text-sm">
                      {Math.floor(todayData.workDurationMinutes / 60)}h {todayData.workDurationMinutes % 60}p
                    </span>
                  </div>
                ) : null}

                {/* Phương thức */}
                {todayData?.method && (
                  <div className="flex items-center justify-between text-xs text-muted pt-1 border-t border-line">
                    <span>Phương thức ghi nhận:</span>
                    <span className="font-semibold text-fg flex items-center gap-1">
                      {{ GPS: 'GPS Geofencing', FACE: 'Kiosk FaceID', QR: 'Mã QR', MANUAL_ADJUSTMENT: 'Điều chỉnh / Đơn từ' }[todayData.method] ?? 'Chưa rõ phương thức'}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Danh Sách Địa Điểm Hợp Lệ Của Doanh Nghiệp */}
          <div className="rounded-2xl bg-surface border border-line p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div>
                <span className="text-xs font-bold text-fg flex items-center gap-2 uppercase tracking-wider">
                  <Building2 className="w-4 h-4 text-primary" />
                  Văn phòng chấm công ({loadingLocations || locationsError ? '—' : locations.length})
                </span>
                <p className="text-[11px] text-muted mt-0.5">
                  Địa điểm hiện tại đang liên kết trực tiếp với máy Kiosk FaceID &amp; GPS
                </p>
              </div>
              {canManageLocations && (
                <Link
                  to="/locations"
                  className="text-xs text-primary hover:underline font-semibold flex items-center gap-1 shrink-0"
                >
                  Cấu hình <ChevronRight className="w-3 h-3" />
                </Link>
              )}
            </div>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {loadingLocations ? (
                <div className="text-xs text-muted text-center py-4">Đang tải danh sách địa điểm...</div>
              ) : locationsError ? (
                <div role="status" className="space-y-2 py-4 text-center">
                  <p className="text-sm font-semibold text-fg">Chưa tải được danh sách địa điểm.</p>
                  <p className="text-xs text-muted">Không thể xác định phạm vi văn phòng lúc này.</p>
                  <button type="button" onClick={() => void fetchLocations()} className="min-h-11 rounded-xl bg-surface-2 px-4 text-sm font-semibold text-primary hover:bg-primary/10">Thử tải lại</button>
                </div>
              ) : locations.length === 0 ? (
                <div className="text-xs text-muted text-center py-4">
                  Chưa có địa điểm nào được cấu hình trong hệ thống.
                </div>
              ) : (
                locations.map((loc) => {
                  let dist: number | null = null;
                  let inRange = false;
                  if (coords) {
                    dist = calculateHaversineDistanceMeters(
                      coords.lat,
                      coords.lng,
                      loc.latitude,
                      loc.longitude
                    );
                    inRange = dist <= (loc.radiusMeters || 100);
                  }

                  const isCurrentActive = Boolean(loc.isPrimary);

                  return (
                    <div
                      key={loc.locationId}
                      className={`p-3 rounded-2xl border text-xs transition ${isCurrentActive
                        ? 'border-primary bg-blue-50/70 dark:bg-blue-950/30 border-primary/50'
                        : inRange
                          ? 'border-emerald-500/60 bg-emerald-500/10 shadow-sm'
                          : 'border-line bg-surface-2 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 truncate">
                          <strong className="font-bold text-fg truncate">
                            {loc.name}
                          </strong>
                          {isCurrentActive && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900 shrink-0">
                              ★ Hiện tại (Kiosk &amp; GPS)
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${inRange
                            ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                            : 'bg-surface-2 text-muted'
                            }`}
                        >
                          Bán kính {formatDistance(loc.radiusMeters || 100)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                        <span className="font-mono text-[10px]">
                          {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
                        </span>
                        <div className="flex items-center gap-2">
                          {dist !== null && (
                            <span
                              className={`font-semibold ${inRange ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted'
                                }`}
                            >
                              Cách: {formatDistance(dist)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Bottom Section: Lịch Sử Chấm Công Hiện Đại */}
      <div className="rounded-2xl bg-surface border border-line p-5 sm:p-6 shadow-sm space-y-4 text-fg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 flex items-center justify-center text-primary">
              <History className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-fg">Nhật Ký Điểm Danh Gần Đây</h3>
              <p className="text-[11px] text-muted">
                15 lượt ghi nhận công gần nhất của {user?.fullName} ({user?.employeeCode})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] px-2.5 py-1 rounded-lg bg-surface-2 border border-line text-muted font-mono">
              Tổng số: {history.length} bản ghi
            </span>
          </div>
        </div>
        {!!history.length && <section aria-label="Tóm tắt các bản ghi gần đây" className="mb-4 rounded-2xl border border-line bg-surface p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <strong>{history.length} bản ghi gần nhất</strong>
            <span>{history.filter(row=>row.isLate).length} đi muộn · {history.filter(row=>row.status==='SUSPICIOUS').length} cần kiểm tra · {history.filter(row=>row.status==='ABSENT').length} vắng</span>
          </div>
          <div className="my-3 flex gap-1" aria-hidden="true">
            {[...history].reverse().map(row=><span key={row._id} title={row.date} className={'h-2 flex-1 rounded-full '+(row.status==='ABSENT'?'bg-slate-400':row.status==='SUSPICIOUS'?'bg-rose-500':row.isLate?'bg-amber-400':'bg-emerald-500')}/>)}
          </div>
          <p className="text-xs text-muted">Từ cũ đến mới · Xanh đúng giờ · Vàng đi muộn · Đỏ cần kiểm tra · Xám vắng</p>
        </section>}
        {attendanceDataError && (todayData || history.length > 0) && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <span>Chưa làm mới được dữ liệu chấm công. Đang giữ lại dữ liệu đã tải trước đó.</span>
          <button type="button" onClick={() => void fetchAttendanceStatus()} className="min-h-10 font-semibold underline underline-offset-4">Thử lại</button>
        </div>}
        {attendanceDataError && !todayData && history.length === 0 && <div role="status" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-900">
          Không tải được nhật ký chấm công nên chưa thể xác định có bản ghi nào. <button type="button" onClick={() => void fetchAttendanceStatus()} className="min-h-10 font-semibold underline underline-offset-4">Thử tải lại</button>
        </div>}

        {/* Giao diện điện thoại: hiển thị dạng thẻ xếp dọc */}
        <div className="space-y-3 sm:hidden">
          {loadingData ? (
            <div role="status" className="py-8 text-center text-sm text-muted">Đang tải nhật ký chấm công…</div>
          ) : attendanceDataError && history.length === 0 ? null : history.length === 0 ? (
            <div className="py-8 text-center text-muted text-xs">
              Chưa có nhật ký chấm công nào được lưu trong hệ thống.
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item._id}
                className={`p-3.5 rounded-xl bg-surface-2 border border-line space-y-2 border-l-2 ${item.isLate ? 'border-l-amber-500' : 'border-l-teal-500'
                  }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-fg">{item.date}</span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-medium ${item.isLate
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900'
                      : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                      }`}
                  >
                    {item.isLate ? 'Đi muộn' : 'Hợp lệ ✓'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t border-line font-mono">
                  <div>
                    <span className="text-[10px] text-muted block font-sans">Giờ vào / ra:</span>
                    <span className="text-fg">
                      {item.checkInTime ? new Date(item.checkInTime).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—'}
                    </span>
                    <span className="text-muted mx-1">→</span>
                    <span className="text-fg">
                      {item.checkOutTime ? new Date(item.checkOutTime).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-muted block font-sans">Thời lượng:</span>
                    <span className="text-primary">
                      {item.workDurationMinutes
                        ? `${Math.floor(item.workDurationMinutes / 60)}h ${item.workDurationMinutes % 60}p`
                        : item.method === 'MANUAL_ADJUSTMENT'
                          ? 'Theo đơn'
                          : '—'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] pt-1 border-t border-line">
                  <span className="inline-flex items-center gap-1 text-fg">
                    {item.method === 'GPS' ? (
                      <>
                        <MapPin className="w-3 h-3 text-indigo-400" /> GPS
                      </>
                    ) : item.method === 'FACE' ? (
                      <>
                        <ScanFace className="w-3 h-3 text-teal-400" /> FaceID Kiosk
                      </>
                    ) : item.method === 'QR' ? (
                      <>
                        <QrCode className="w-3 h-3 text-sky-400" /> Mã QR
                      </>
                    ) : item.method === 'MANUAL_ADJUSTMENT' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3 text-amber-500" /> Điều chỉnh / Đơn từ
                      </>
                    ) : (
                      item.method
                    )}
                  </span>
                  <span className="text-muted font-mono text-[10px]">
                    {item.location?.distanceMeters !== undefined && item.location?.distanceMeters !== null
                      ? formatDistance(item.location.distanceMeters)
                      : item.method === 'FACE'
                        ? 'Tại Kiosk'
                        : item.method === 'MANUAL_ADJUSTMENT'
                          ? 'Theo đơn'
                          : '—'}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Giao diện máy tính: hiển thị bảng đầy đủ */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-line text-muted text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-3">Ngày</th>
                <th className="py-3 px-3">Giờ vào</th>
                <th className="py-3 px-3">Giờ ra</th>
                <th className="py-3 px-3">Thời lượng</th>
                <th className="py-3 px-3">Phương thức</th>
                <th className="py-3 px-3">Trạng thái</th>
                <th className="py-3 px-3 text-right">Khoảng cách</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loadingData ? (
                <tr><td colSpan={7} role="status" className="py-10 text-center text-muted">Đang tải nhật ký chấm công…</td></tr>
              ) : attendanceDataError && history.length === 0 ? null : history.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-muted">
                    Chưa có nhật ký chấm công nào được lưu trong hệ thống.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr key={item._id} className="hover:bg-surface-2/60 transition">
                    <td className="py-3.5 px-3 font-mono font-bold text-fg">
                      {item.date}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-fg">
                      {item.checkInTime
                        ? new Date(item.checkInTime).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
                        : item.method === 'MANUAL_ADJUSTMENT'
                          ? 'Theo đơn'
                          : '—'}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-fg">
                      {item.checkOutTime
                        ? new Date(item.checkOutTime).toLocaleTimeString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })
                        : item.method === 'MANUAL_ADJUSTMENT'
                          ? 'Theo đơn'
                          : '—'}
                    </td>
                    <td className="py-3.5 px-3 font-mono text-fg font-medium">
                      {item.workDurationMinutes
                        ? `${Math.floor(item.workDurationMinutes / 60)}h ${item.workDurationMinutes % 60}p`
                        : item.method === 'MANUAL_ADJUSTMENT'
                          ? 'Cả ngày'
                          : '—'}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                        {item.method === 'GPS' ? (
                          <>
                            <MapPin className="w-3.5 h-3.5 text-indigo-400" /> GPS
                          </>
                        ) : item.method === 'FACE' ? (
                          <>
                            <ScanFace className="w-3.5 h-3.5 text-emerald-400" /> FaceID Kiosk
                          </>
                        ) : item.method === 'QR' ? (
                          <>
                            <QrCode className="w-3.5 h-3.5 text-sky-400" /> Mã QR
                          </>
                        ) : item.method === 'MANUAL_ADJUSTMENT' ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-amber-500" /> Điều chỉnh / Đơn từ
                          </>
                        ) : (
                          item.method
                        )}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${item.isLate
                          ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-900'
                          : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                          }`}
                      >
                        {item.isLate ? 'Đi muộn' : 'Hợp lệ ✓'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right text-muted font-mono">
                      {item.location?.distanceMeters !== undefined && item.location?.distanceMeters !== null
                        ? formatDistance(item.location.distanceMeters)
                        : item.method === 'FACE'
                          ? 'Tại Kiosk'
                          : item.method === 'MANUAL_ADJUSTMENT'
                            ? 'Nội bộ'
                            : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AttendancePage;
