/**
 * [Tuyển dụng & Cổng công khai] Chuẩn hóa lịch hẹn phỏng vấn, sinh tệp lịch .ics và quản lý trạng thái xác nhận của ứng viên.
 * @author nat
 */
const VIETNAM_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const DEFAULT_DURATION_MINUTES = 60;

export const getVietnamDateKey = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: VIETNAM_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date).reduce((result, part) => ({ ...result, [part.type]: part.value }), {});
  return `${parts.year}-${parts.month}-${parts.day}`;
};

// Chuyển thời điểm bắt đầu phỏng vấn thành số phút để kiểm tra lịch trùng.
export const parseInterviewStartMinutes = (dateValue, timeValue) => {
  const date = String(dateValue || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [year, month, day] = date.split('-').map(Number);
  const parsedDate = new Date(Date.UTC(year, month - 1, day));
  if (parsedDate.toISOString().slice(0, 10) !== date) return null;

  const match = String(timeValue || '').trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2] || 0);
  const meridiem = match[3]?.toUpperCase();
  if (minute > 59) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (meridiem === 'PM' ? 12 : 0);
  } else if (hour > 23) return null;
  return hour * 60 + minute;
};

const formatTime = (minutes) => {
  const hour24 = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const meridiem = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 || 12;
  return `${String(hour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${meridiem}`;
};

/**
 * Đề xuất các khung giờ hành chính tại Việt Nam không trùng với lịch phỏng vấn đã lưu của công ty.
 * Các khung giờ chỉ mang tính gợi ý vì hệ thống chưa đồng bộ lịch ngoài (Google/Outlook).
 */
export const suggestInterviewSlots = ({
  interviews = [],
  now = new Date(),
  limit = 8,
  durationMinutes = DEFAULT_DURATION_MINUTES,
  intervalMinutes = 30,
} = {}) => {
  const busyByDate = new Map();
  for (const interview of interviews) {
    const date = String(interview?.date || '').slice(0, 10);
    const start = parseInterviewStartMinutes(date, interview?.time);
    if (start === null) continue;
    const entries = busyByDate.get(date) || [];
    entries.push({ start, end: start + durationMinutes });
    busyByDate.set(date, entries);
  }

  const today = getVietnamDateKey(now);
  const [year, month, day] = today.split('-').map(Number);
  const suggestions = [];
  for (let offset = 1; offset <= 21 && suggestions.length < limit; offset += 1) {
    const date = new Date(Date.UTC(year, month - 1, day + offset));
    const weekday = date.getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    const dateKey = date.toISOString().slice(0, 10);
    const busy = busyByDate.get(dateKey) || [];
    for (let start = 9 * 60; start + durationMinutes <= 17 * 60 && suggestions.length < limit; start += intervalMinutes) {
      const end = start + durationMinutes;
      if (busy.some((block) => start < block.end && end > block.start)) continue;
      suggestions.push({ date: dateKey, time: formatTime(start), durationMinutes });
    }
  }
  return suggestions;
};
