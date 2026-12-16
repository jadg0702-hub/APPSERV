import type { Category } from './types.ts';

export const CATEGORIES: { id: Category; label: string; agenda: string; agendas: string }[] = [
  { id: 'salon', label: 'Salones', agenda: 'Estilista', agendas: 'Estilistas' },
  { id: 'barberia', label: 'Barberías', agenda: 'Barbero', agendas: 'Barberos' },
  { id: 'unas', label: 'Uñas', agenda: 'Manicurista', agendas: 'Manicuristas' },
  { id: 'spa', label: 'Spa', agenda: 'Terapeuta', agendas: 'Terapeutas' },
  { id: 'taller', label: 'Talleres', agenda: 'Bahía', agendas: 'Bahías' },
  { id: 'dentista', label: 'Dentistas', agenda: 'Consultorio', agendas: 'Consultorios' },
];

export function categoryInfo(c: Category) {
  return CATEGORIES.find((x) => x.id === c) ?? CATEGORIES[0];
}

export const PLANS = [
  { id: 'gratis', name: 'Gratis', price: '$0', features: ['1 agenda', 'Hasta 30 citas al mes', 'Aparecés en el buscador'] },
  { id: 'negocio', name: 'Negocio', price: '$9.99/mes', features: ['Hasta 3 agendas', 'Citas sin límite', 'Recordatorios por WhatsApp', 'Anticipos'] },
  { id: 'pro', name: 'Pro', price: '$14.99/mes', features: ['Agendas sin límite', 'Todo lo de Negocio', 'Reportes de ventas', 'Apoyo prioritario'] },
] as const;

export const PLAN_LIMITS: Record<string, { staff: number; monthly: number }> = {
  gratis: { staff: 1, monthly: 30 },
  negocio: { staff: 3, monthly: Infinity },
  pro: { staff: Infinity, monthly: Infinity },
};
