import type { AppointmentStatus } from '../lib/types';
const MAP: Record<AppointmentStatus, [string, string]> = {
  pendiente: ['Por confirmar', 'mango'],
  confirmada: ['Confirmada', 'blue'],
  llego: ['Llegó', 'green'],
  no_vino: ['No vino', 'red'],
  cancelada: ['Cancelada', ''],
};
export function StatusBadge({ status }: { status: AppointmentStatus }) {
  const [label, cls] = MAP[status];
  return <span className={'badge ' + cls}>{label}</span>;
}
