// Todo el horario de la app es hora de El Salvador (UTC-6, sin horario de verano).
const OFFSET_MS = 6 * 60 * 60 * 1000;
export const DAY_MS = 24 * 60 * 60 * 1000;

export const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const WEEKDAYS_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "YYYY-MM-DD" del día en El Salvador para una fecha. */
export function dayKey(d: Date): string {
  return new Date(d.getTime() - OFFSET_MS).toISOString().slice(0, 10);
}

/** Fecha real (instante) para un día "YYYY-MM-DD" y minutos desde la medianoche en El Salvador. */
export function atLocal(day: string, minutes: number): Date {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, minutes) + OFFSET_MS);
}

export function addDays(day: string, n: number): string {
  return dayKey(new Date(atLocal(day, 12 * 60).getTime() + n * DAY_MS));
}

export function weekdayOf(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Minutos desde la medianoche (hora SV) de un instante. */
export function localMinutes(d: Date): number {
  const s = new Date(d.getTime() - OFFSET_MS);
  return s.getUTCHours() * 60 + s.getUTCMinutes();
}

/** "08:30" o "08:30:00" -> 510 */
export function parseTime(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
}

export function minutesToHHMM(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** 510 -> "8:30 a. m." */
export function formatMinutes(min: number): string {
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  const suf = h < 12 ? 'a. m.' : 'p. m.';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suf}`;
}

export function formatTime(d: Date | string): string {
  return formatMinutes(localMinutes(new Date(d)));
}

export function formatDay(day: string, today = dayKey(new Date())): string {
  if (day === today) return 'Hoy';
  if (day === addDays(today, 1)) return 'Mañana';
  const [, m, d] = day.split('-').map(Number);
  return `${WEEKDAYS[weekdayOf(day)]} ${d} ${MONTHS[m - 1]}`;
}

export function formatDayShort(day: string): { wd: string; num: number; month: string } {
  const [, m, d] = day.split('-').map(Number);
  return { wd: WEEKDAYS_SHORT[weekdayOf(day)], num: d, month: MONTHS[m - 1] };
}

export function formatDateTime(d: Date | string): string {
  const date = new Date(d);
  return `${formatDay(dayKey(date))}, ${formatTime(date)}`;
}
