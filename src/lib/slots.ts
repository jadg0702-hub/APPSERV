import type { Business, Busy, Service, Staff } from './types.ts';
import { DAY_MS, addDays, atLocal, dayKey, parseTime, weekdayOf } from './time.ts';

export interface Slot {
  staff_id: string;
  start: Date;
  end: Date;
}

type Rules = Pick<Business, 'min_notice_minutes' | 'max_days_ahead' | 'buffer_minutes' | 'slot_step_minutes'>;

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && aEnd > bStart;
}

/**
 * Horas libres de un día para un servicio.
 * staffId = null significa "cualquiera": se devuelve una sola opción por hora (la primera agenda libre).
 */
export function computeSlots(opts: {
  rules: Rules;
  staff: Staff[];
  service: Pick<Service, 'duration_minutes'>;
  busy: Pick<Busy, 'staff_id' | 'starts_at' | 'ends_at'>[];
  day: string;
  now?: Date;
  staffId?: string | null;
}): Slot[] {
  const { rules, service, busy, day } = opts;
  const now = opts.now ?? new Date();
  const today = dayKey(now);
  if (day < today || day > addDays(today, rules.max_days_ahead)) return [];

  const earliest = now.getTime() + rules.min_notice_minutes * 60000;
  const step = Math.max(5, rules.slot_step_minutes || 30);
  const buffer = (rules.buffer_minutes || 0) * 60000;
  const dur = service.duration_minutes * 60000;
  const wd = weekdayOf(day);

  const staffList = opts.staff.filter((s) => s.active && (!opts.staffId || s.id === opts.staffId));
  const out: Slot[] = [];
  for (const s of staffList) {
    const busyHere = busy
      .filter((b) => b.staff_id === s.id)
      .map((b) => [new Date(b.starts_at).getTime() - buffer, new Date(b.ends_at).getTime() + buffer]);
    for (const h of s.hours.filter((h) => h.weekday === wd)) {
      const startMin = parseTime(h.start_time);
      const endMin = parseTime(h.end_time);
      for (let t = startMin; t + service.duration_minutes <= endMin; t += step) {
        const st = atLocal(day, t).getTime();
        const en = st + dur;
        if (st < earliest) continue;
        if (busyHere.some(([bs, be]) => overlaps(st, en, bs, be))) continue;
        out.push({ staff_id: s.id, start: new Date(st), end: new Date(en) });
      }
    }
  }
  out.sort((a, b) => a.start.getTime() - b.start.getTime());
  if (opts.staffId) return out;
  const seen = new Set<number>();
  return out.filter((s) => {
    const k = s.start.getTime();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** Rango [desde, hasta) que cubre los próximos n días, para pedir horas ocupadas. */
export function rangeForDays(fromDay: string, n: number): [Date, Date] {
  const from = atLocal(fromDay, 0);
  return [from, new Date(from.getTime() + n * DAY_MS)];
}
