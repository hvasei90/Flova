import { Language } from '../types/flowtask';

export interface JalaliDate {
  jy: number;
  jm: number; // 1-12
  jd: number; // 1-31
}

export interface GregorianDate {
  gy: number;
  gm: number; // 1-12
  gd: number; // 1-31
}

export const JALALI_MONTHS_FA = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export const JALALI_MONTHS_EN = [
  'Farvardin',
  'Ordibehesht',
  'Khordad',
  'Tir',
  'Mordad',
  'Shahrivar',
  'Mehr',
  'Aban',
  'Azar',
  'Dey',
  'Bahman',
  'Esfand',
];

export const GREGORIAN_MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAYS_SHORT_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج']; // Saturday -> Friday
export const WEEKDAYS_FULL_FA = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنج‌شنبه',
  'جمعه',
];

export const WEEKDAYS_SHORT_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_FULL_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatNumber(value: number | string, lang: Language): string {
  const str = typeof value === 'number' ? value.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US') : value;
  return lang === 'fa' ? toPersianDigits(str) : str;
}

export function formatMinutes(totalMinutes: number, lang: Language): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  if (lang === 'fa') {
    if (hours === 0) return `${toPersianDigits(rem)} دقیقه`;
    if (rem === 0) return `${toPersianDigits(hours)} ساعت`;
    return `${toPersianDigits(hours)} ساعت و ${toPersianDigits(rem)} دقیقه`;
  }
  if (hours === 0) return `${rem}m`;
  if (rem === 0) return `${hours}h`;
  return `${hours}h ${rem}m`;
}

export function formatDurationClock(totalSeconds: number, lang: Language): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const raw = hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  return lang === 'fa' ? toPersianDigits(raw) : raw;
}

export function gregorianToJalali(gy: number, gm: number, gd: number): JalaliDate {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) +
    gd +
    g_d_m[gm - 1];
  let jy = -1595 + 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): GregorianDate {
  const jy2 = jy + 1595;
  let days =
    -355668 +
    365 * jy2 +
    Math.floor(jy2 / 33) * 8 +
    Math.floor(((jy2 % 33) + 3) / 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.floor(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const sal_a = [0, 31, (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (gm = 1; gm <= 12 && gd > sal_a[gm]; gm++) {
    gd -= sal_a[gm];
  }
  return { gy, gm, gd };
}

export function isJalaliLeapYear(jy: number): boolean {
  const breaks = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  let bl = breaks.length;
  let jp = breaks[0];
  let jump = 0;
  for (let i = 1; i < bl; i++) {
    const jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    jp = jm;
  }
  let n = jy - jp;
  if (jump - n < 6) n = n - jump + Math.floor((jump + 4) / 33) * 33;
  let leap = (((n + 1) % 33) - 1) % 4;
  if (leap === -1) leap = 4;
  return leap === 0;
}

export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

export function getGregorianMonthLength(gy: number, gm: number): number {
  return new Date(gy, gm, 0).getDate();
}

export function parseIsoDate(isoDate: string): GregorianDate | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!m) return null;
  return { gy: Number(m[1]), gm: Number(m[2]), gd: Number(m[3]) };
}

export function toIsoDate(gy: number, gm: number, gd: number): string {
  return `${String(gy).padStart(4, '0')}-${String(gm).padStart(2, '0')}-${String(gd).padStart(2, '0')}`;
}

export function getTodayIso(): string {
  const now = new Date();
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

export function addDaysIso(isoDate: string, delta: number): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return getTodayIso();
  const d = new Date(parsed.gy, parsed.gm - 1, parsed.gd + delta);
  return toIsoDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function isoToJalali(isoDate: string): JalaliDate | null {
  const g = parseIsoDate(isoDate);
  if (!g) return null;
  return gregorianToJalali(g.gy, g.gm, g.gd);
}

export function jalaliToIso(jy: number, jm: number, jd: number): string {
  const g = jalaliToGregorian(jy, jm, jd);
  return toIsoDate(g.gy, g.gm, g.gd);
}

export function formatDateLocale(
  isoDate: string,
  lang: Language,
  style: 'short' | 'long' | 'full' = 'short'
): string {
  const g = parseIsoDate(isoDate);
  if (!g) return isoDate;

  if (lang === 'fa') {
    const j = gregorianToJalali(g.gy, g.gm, g.gd);
    const monthName = JALALI_MONTHS_FA[j.jm - 1] ?? '';
    const jsDate = new Date(g.gy, g.gm - 1, g.gd);
    const persianWeekIdx = (jsDate.getDay() + 1) % 7; // Sat=0 .. Fri=6
    const dayName = WEEKDAYS_FULL_FA[persianWeekIdx] ?? '';
    if (style === 'short') {
      return `${toPersianDigits(j.jd)} ${monthName}`;
    }
    if (style === 'long') {
      return `${toPersianDigits(j.jd)} ${monthName} ${toPersianDigits(j.jy)}`;
    }
    return `${dayName}، ${toPersianDigits(j.jd)} ${monthName} ${toPersianDigits(j.jy)}`;
  }

  const jsDate = new Date(g.gy, g.gm - 1, g.gd);
  const monthShort = GREGORIAN_MONTHS_EN[g.gm - 1]?.slice(0, 3) ?? '';
  const monthFull = GREGORIAN_MONTHS_EN[g.gm - 1] ?? '';
  if (style === 'short') {
    return `${monthShort} ${g.gd}`;
  }
  if (style === 'long') {
    return `${monthShort} ${g.gd}, ${g.gy}`;
  }
  return `${WEEKDAYS_FULL_EN[jsDate.getDay()]}, ${monthFull} ${g.gd}, ${g.gy}`;
}

export function getWeekdayName(isoDate: string, lang: Language, short = false): string {
  const g = parseIsoDate(isoDate);
  if (!g) return '';
  const jsDate = new Date(g.gy, g.gm - 1, g.gd);
  if (lang === 'fa') {
    const idx = (jsDate.getDay() + 1) % 7;
    return short ? WEEKDAYS_SHORT_FA[idx] : WEEKDAYS_FULL_FA[idx];
  }
  return short ? WEEKDAYS_SHORT_EN[jsDate.getDay()] : WEEKDAYS_FULL_EN[jsDate.getDay()];
}

export interface CalendarCell {
  isoDate: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export function getMonthGrid(
  year: number,
  month: number, // 1-12 (Jalali if lang==='fa', Gregorian if lang==='en')
  lang: Language
): CalendarCell[] {
  const todayIso = getTodayIso();
  const cells: CalendarCell[] = [];

  if (lang === 'fa') {
    const firstIso = jalaliToIso(year, month, 1);
    const firstG = parseIsoDate(firstIso)!;
    const firstJs = new Date(firstG.gy, firstG.gm - 1, firstG.gd);
    const startOffset = (firstJs.getDay() + 1) % 7; // Sat=0
    const daysInMonth = getJalaliMonthLength(year, month);

    const prevMonth = month === 1 ? 12 : month - 1;
    const prevYear = month === 1 ? year - 1 : year;
    const daysInPrev = getJalaliMonthLength(prevYear, prevMonth);

    for (let i = startOffset - 1; i >= 0; i--) {
      const jd = daysInPrev - i;
      const iso = jalaliToIso(prevYear, prevMonth, jd);
      cells.push({
        isoDate: iso,
        dayNumber: jd,
        isCurrentMonth: false,
        isToday: iso === todayIso,
      });
    }

    for (let jd = 1; jd <= daysInMonth; jd++) {
      const iso = jalaliToIso(year, month, jd);
      cells.push({
        isoDate: iso,
        dayNumber: jd,
        isCurrentMonth: true,
        isToday: iso === todayIso,
      });
    }

    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    let nextDay = 1;
    while (cells.length % 7 !== 0 || cells.length < 35) {
      const iso = jalaliToIso(nextYear, nextMonth, nextDay);
      cells.push({
        isoDate: iso,
        dayNumber: nextDay,
        isCurrentMonth: false,
        isToday: iso === todayIso,
      });
      nextDay++;
    }
    return cells;
  }

  // Gregorian
  const firstJs = new Date(year, month - 1, 1);
  const startOffset = firstJs.getDay(); // Sun=0
  const daysInMonth = getGregorianMonthLength(year, month);

  const prevMonth = month === 1 ? 12 : month - 1;
  const prevYear = month === 1 ? year - 1 : year;
  const daysInPrev = getGregorianMonthLength(prevYear, prevMonth);

  for (let i = startOffset - 1; i >= 0; i--) {
    const gd = daysInPrev - i;
    const iso = toIsoDate(prevYear, prevMonth, gd);
    cells.push({
      isoDate: iso,
      dayNumber: gd,
      isCurrentMonth: false,
      isToday: iso === todayIso,
    });
  }

  for (let gd = 1; gd <= daysInMonth; gd++) {
    const iso = toIsoDate(year, month, gd);
    cells.push({
      isoDate: iso,
      dayNumber: gd,
      isCurrentMonth: true,
      isToday: iso === todayIso,
    });
  }

  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  let nextDay = 1;
  while (cells.length % 7 !== 0 || cells.length < 35) {
    const iso = toIsoDate(nextYear, nextMonth, nextDay);
    cells.push({
      isoDate: iso,
      dayNumber: nextDay,
      isCurrentMonth: false,
      isToday: iso === todayIso,
    });
    nextDay++;
  }
  return cells;
}

export function formatTimeDisplay(hhmm: string, lang: Language): string {
  if (!hhmm) return '';
  return lang === 'fa' ? toPersianDigits(hhmm) : hhmm;
}
