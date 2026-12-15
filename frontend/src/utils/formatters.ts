/**
 * [Tiện ích dùng chung] Các hàm định dạng tiền tệ VNĐ, ngày giờ Việt Nam và số thập phân.
 * @author nat
 */
/**
 * Bộ hàm tiện ích định dạng dữ liệu và tính khoảng cách địa lý dùng chung toàn hệ thống.
 * Tránh viết lặp lại các hàm định dạng tiền tệ, ngày tháng ở nhiều component.
 */

/**
 * Định dạng số tiền theo đơn vị Việt Nam Đồng (VNĐ).
 * e.g., 15500000 -> "15.500.000 ₫"
 */
export const formatVND = (amount?: number | null): string => {
  if (amount === undefined || amount === null || isNaN(amount)) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
};

/**
 * Định dạng ngày tháng theo chuẩn Việt Nam (DD/MM/YYYY).
 */
export const formatDate = (date?: string | Date | null): string => {
  if (!date) return '—';
  try {
    const d = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
};

/**
 * Công thức Haversine tính khoảng cách đường chim bay (mét) giữa hai tọa độ GPS.
 */
export const calculateHaversineDistanceMeters = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number => {
  const R = 6371e3; // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const deltaPhi = toRad(lat2 - lat1);
  const deltaLambda = toRad(lon2 - lon1);

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c);
};

/**
 * Định dạng khoảng cách thân thiện với người dùng (ví dụ: "45 m" hoặc "1.2 km").
 */
export const formatDistance = (meters?: number | null): string => {
  if (meters === undefined || meters === null || isNaN(meters)) return '—';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
};
