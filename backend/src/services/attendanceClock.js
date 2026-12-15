/**
 * [Chấm công] Xử lý nghiệp vụ bấm giờ vào/ra (check-in/check-out), kiểm tra ca làm việc và tính toán đi muộn/về sớm.
 * @author nat
 */
// Match the timezone used by the attendance scheduler regardless of server TZ.
export const ATTENDANCE_ZONE = 'Asia/Ho_Chi_Minh';
const day = new Intl.DateTimeFormat('sv-SE', { timeZone: ATTENDANCE_ZONE });
const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: ATTENDANCE_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export const attendanceDay = (instant = new Date()) => day.format(instant);

function minutesSinceMidnight(value) {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

// [nat] Xử lý ca làm việc timing (shiftTiming)
export function shiftTiming(instant, shift) {
  const currentMinutes = minutesSinceMidnight(clock.format(instant));
  const shiftStartMinutes = minutesSinceMidnight(shift.startTime);
  return {
    todayStr: attendanceDay(instant),
    currentMinutes,
    shiftStartMinutes,
    isLate: currentMinutes > shiftStartMinutes + (shift.gracePeriodMinutes ?? 15),
  };
}
