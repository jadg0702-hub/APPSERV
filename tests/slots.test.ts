import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeSlots } from '../src/lib/slots.ts';
import { atLocal, dayKey, formatTime, addDays, weekdayOf } from '../src/lib/time.ts';

const rules = { min_notice_minutes: 60, max_days_ahead: 14, buffer_minutes: 0, slot_step_minutes: 30 };
const allWeek = (id: string, start = '08:00', end = '12:00') =>
  [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ staff_id: id, weekday, start_time: start, end_time: end }));
const staff = [
  { id: 'a', business_id: 'b', name: 'Ana', active: true, sort: 0, hours: allWeek('a') },
  { id: 'c', business_id: 'b', name: 'Carlos', active: true, sort: 1, hours: allWeek('c', '10:00', '12:00') },
];

test('hora de El Salvador', () => {
  const d = atLocal('2027-01-15', 9 * 60);
  assert.equal(d.toISOString(), '2027-01-15T15:00:00.000Z');
  assert.equal(dayKey(new Date('2027-01-16T05:59:00Z')), '2027-01-15');
  assert.equal(formatTime(d), '9:00 a. m.');
  assert.equal(addDays('2027-12-31', 1), '2028-01-01');
  assert.equal(weekdayOf('2027-01-17'), 0);
});

test('horas libres respetan duración, ocupado y anticipación', () => {
  const day = '2027-01-15';
  const now = atLocal(day, 7 * 60 + 30); // 7:30, primera hora posible 8:30
  const busy = [{ staff_id: 'a', starts_at: atLocal(day, 600).toISOString(), ends_at: atLocal(day, 660).toISOString() }];
  const slots = computeSlots({ rules, staff, service: { duration_minutes: 60 }, busy, day, now, staffId: 'a' });
  assert.deepEqual(slots.map((s) => formatTime(s.start)), ['8:30 a. m.', '9:00 a. m.', '11:00 a. m.']);
});

test('"cualquiera" junta agendas sin repetir horas', () => {
  const day = '2027-01-15';
  const now = atLocal(day, 0);
  const busy = [{ staff_id: 'a', starts_at: atLocal(day, 600).toISOString(), ends_at: atLocal(day, 720).toISOString() }];
  const slots = computeSlots({ rules, staff, service: { duration_minutes: 60 }, busy, day, now });
  const times = slots.map((s) => `${formatTime(s.start)}-${s.staff_id}`);
  assert.deepEqual(times, ['8:00 a. m.-a', '8:30 a. m.-a', '9:00 a. m.-a', '10:00 a. m.-c', '10:30 a. m.-c', '11:00 a. m.-c']);
});

test('no ofrece días pasados ni más allá del límite', () => {
  const now = atLocal('2027-01-15', 0);
  assert.equal(computeSlots({ rules, staff, service: { duration_minutes: 30 }, busy: [], day: '2027-01-14', now }).length, 0);
  assert.equal(computeSlots({ rules, staff, service: { duration_minutes: 30 }, busy: [], day: '2027-01-30', now }).length, 0);
});

test('descanso entre citas', () => {
  const day = '2027-01-15';
  const now = atLocal(day, 0);
  const busy = [{ staff_id: 'a', starts_at: atLocal(day, 540).toISOString(), ends_at: atLocal(day, 600).toISOString() }];
  const slots = computeSlots({ rules: { ...rules, buffer_minutes: 15 }, staff, service: { duration_minutes: 30 }, busy, day, now, staffId: 'a' });
  assert.deepEqual(slots.map((s) => formatTime(s.start)).slice(0, 3), ['8:00 a. m.', '10:30 a. m.', '11:00 a. m.']);
});
