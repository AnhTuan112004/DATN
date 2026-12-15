/**
 * [Tiện ích dùng chung] Tiện ích tạo tệp lịch hẹn phỏng vấn chuẩn iCalendar (.ics) để ứng viên thêm vào Google/Outlook Calendar.
 * @author nat
 */
export type InterviewCalendarDetails = {
  jobId: string;
  candidateId: string;
  jobTitle: string;
  candidateName: string;
  candidateEmail?: string;
  interviewDate: string;
  interviewTime: string;
  interviewType?: string;
  interviewLocation?: string;
  publicInterviewer?: string;
  notes?: string;
};

const escapeIcsText = (value: string) => value
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
  .replace(/\\/g, '\\\\')
  .replace(/\r\n|\r|\n/g, '\\n')
  .replace(/,/g, '\\,')
  .replace(/;/g, '\\;');

const parseInterviewStart = (date: string, time: string) => {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.slice(0, 10));
  const timeMatch = /^(\d{1,2}):(\d{2})(?:\s*([AP]M))?$/i.exec(time.trim());
  if (!dateMatch || !timeMatch) return null;

  const [, yearText, monthText, dayText] = dateMatch;
  let hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const meridiem = timeMatch[3]?.toUpperCase();
  if (minute > 59) return null;
  if (meridiem) {
    if (hour < 1 || hour > 12) return null;
    hour = (hour % 12) + (meridiem === 'PM' ? 12 : 0);
  } else if (hour > 23) return null;

  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const localDate = new Date(Date.UTC(year, month - 1, day));
  if (localDate.getUTCFullYear() !== year || localDate.getUTCMonth() !== month - 1 || localDate.getUTCDate() !== day) return null;

  // Lịch phỏng vấn lưu theo giờ Việt Nam (UTC+7); tệp lịch ICS chuyển sang UTC để không lệch múi giờ thiết bị.
  return Date.UTC(year, month - 1, day, hour, minute) - 7 * 60 * 60 * 1000;
};

const toIcsUtc = (timestamp: number) => new Date(timestamp)
  .toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');

const foldIcsLine = (line: string) => {
  let folded = '';
  let byteLength = 0;
  for (const character of line) {
    const characterBytes = new TextEncoder().encode(character).length;
    if (byteLength + characterBytes > 75) {
      folded += '\r\n ';
      byteLength = 1;
    }
    folded += character;
    byteLength += characterBytes;
  }
  return folded;
};

export const buildInterviewCalendar = (details: InterviewCalendarDetails, now = new Date()) => {
  const start = parseInterviewStart(details.interviewDate, details.interviewTime);
  if (start === null) return null;

  // Mặc định thời lượng lịch phỏng vấn là 60 phút (có thể chỉnh tay) vì hệ thống không lưu trường thời lượng riêng.
  const end = start + 60 * 60 * 1000;
  const summary = `Phỏng vấn: ${details.jobTitle} — ${details.candidateName}`;
  const description = [
    details.interviewType ? `Hình thức: ${details.interviewType}` : '',
    details.publicInterviewer ? `Người phỏng vấn: ${details.publicInterviewer}` : '',
    details.candidateEmail ? `Ứng viên: ${details.candidateEmail}` : '',
    details.notes ? `Ghi chú: ${details.notes}` : '',
  ].filter(Boolean).join('\n');
  const uid = `interview-${details.jobId}-${details.candidateId}@peopleinsight.ai`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PeopleInsight AI//Interview Calendar//VI',
    'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${escapeIcsText(uid)}`,
    `DTSTAMP:${toIcsUtc(now.getTime())}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(details.interviewLocation || '')}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].map(foldIcsLine).join('\r\n');
};

// [nat] Tải tệp xuống interview calendar (downloadInterviewCalendar)
export const downloadInterviewCalendar = (details: InterviewCalendarDetails) => {
  const content = buildInterviewCalendar(details);
  if (!content) return false;
  const safeName = `${details.candidateName}-${details.interviewDate}`
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'interview';
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${safeName}.ics`;
  anchor.style.display = 'none';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
};
