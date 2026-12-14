import { attendanceDay, shiftTiming } from '../../src/services/attendanceClock.js';

describe('Ngày công tại Việt Nam', () => {
  test('đổi ngày đúng 00:00, gồm ngày đầu năm', () => {
    expect(attendanceDay(new Date('2026-12-31T16:59:59Z'))).toBe('2026-12-31');
    const midnight = new Date('2026-12-31T17:00:00Z');
    expect(shiftTiming(midnight, {startTime:'00:00'})).toMatchObject({todayStr:'2027-01-01',currentMinutes:0,isLate:false});
  });

  test('giữ đúng số phút được phép muộn, kể cả 0', () => {
    const time = new Date('2026-12-14T01:31:00Z');
    expect(shiftTiming(time, {startTime:'08:30',gracePeriodMinutes:0}).isLate).toBe(true);
    expect(shiftTiming(time, {startTime:'08:30',gracePeriodMinutes:1}).isLate).toBe(false);
    expect(shiftTiming(time, {startTime:'08:30'}).isLate).toBe(false);
  });
});
