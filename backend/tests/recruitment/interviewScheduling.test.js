import {
  getVietnamDateKey,
  parseInterviewStartMinutes,
  suggestInterviewSlots,
} from '../../src/services/interviewScheduling.js';

describe('internal interview slot suggestions', () => {
  it('parses stored 12-hour and 24-hour times and rejects malformed values', () => {
    expect(parseInterviewStartMinutes('2026-12-14', '12:00 AM')).toBe(0);
    expect(parseInterviewStartMinutes('2026-12-14', '12:30 PM')).toBe(750);
    expect(parseInterviewStartMinutes('2026-12-14', '16:45')).toBe(1005);
    expect(parseInterviewStartMinutes('2026-02-30', '09:00 AM')).toBeNull();
    expect(parseInterviewStartMinutes('2026-12-14', '13:00 PM')).toBeNull();
    expect(parseInterviewStartMinutes('2026-12-14', 'not a time')).toBeNull();
  });

  it('uses Vietnam calendar dates and skips weekends and overlapping saved interviews', () => {
    const now = new Date('2026-12-11T03:00:00.000Z'); // Friday, 10:00 in Vietnam
    expect(getVietnamDateKey(now)).toBe('2026-12-11');
    const suggestions = suggestInterviewSlots({
      now,
      limit: 4,
      interviews: [{ date: '2026-12-14', time: '09:30 AM' }],
    });

    expect(suggestions).toHaveLength(4);
    expect(suggestions[0]).toEqual({ date: '2026-12-14', time: '10:30 AM', durationMinutes: 60 });
    expect(suggestions.every((slot) => !['2026-12-12', '2026-12-13'].includes(slot.date))).toBe(true);
    for (const slot of suggestions.filter((entry) => entry.date === '2026-12-14')) {
      const start = parseInterviewStartMinutes(slot.date, slot.time);
      expect(start >= 630 || start + 60 <= 570).toBe(true);
    }
  });
});
