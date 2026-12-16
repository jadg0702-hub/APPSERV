export type Category = 'salon' | 'barberia' | 'unas' | 'taller' | 'dentista' | 'spa';
export type Plan = 'gratis' | 'negocio' | 'pro';
export type AppointmentStatus = 'pendiente' | 'confirmada' | 'llego' | 'no_vino' | 'cancelada';
export type DepositStatus = 'no_aplica' | 'pendiente' | 'recibido';

export interface Business {
  id: string;
  owner_id: string;
  name: string;
  category: Category;
  description: string;
  address: string;
  lat: number | null;
  lng: number | null;
  whatsapp: string;
  deposit_amount: number;
  payment_info: string;
  min_notice_minutes: number;
  max_days_ahead: number;
  buffer_minutes: number;
  slot_step_minutes: number;
  plan: Plan;
  active: boolean;
}

export interface StaffHours {
  id?: string;
  staff_id?: string;
  weekday: number; // 0 = domingo
  start_time: string; // "08:00" o "08:00:00"
  end_time: string;
}

export interface Staff {
  id: string;
  business_id: string;
  name: string;
  active: boolean;
  sort: number;
  hours: StaffHours[];
}

export interface Service {
  id: string;
  business_id: string;
  name: string;
  duration_minutes: number;
  price: number;
  active: boolean;
  sort: number;
}

export interface BusinessFull extends Business {
  staff: Staff[];
  services: Service[];
}

export interface Busy {
  business_id: string;
  staff_id: string;
  starts_at: string;
  ends_at: string;
}

export interface Appointment {
  id: string;
  business_id: string;
  staff_id: string;
  service_id: string | null;
  service_name: string;
  price: number;
  customer_name: string;
  customer_phone: string;
  notes: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  deposit_status: DepositStatus;
  source: 'app' | 'telefono';
  customer_token?: string;
}

export interface Block {
  id: string;
  business_id: string;
  staff_id: string;
  starts_at: string;
  ends_at: string;
  reason: string;
}

export interface MyAppointment {
  id: string;
  customer_token: string;
  business_id: string;
  business_name: string;
  business_whatsapp: string;
  business_address: string;
  payment_info: string;
  deposit_amount: number;
  staff_name: string;
  service_name: string;
  price: number;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
  deposit_status: DepositStatus;
}

export interface BookingInput {
  business_id: string;
  staff_id: string;
  service_id: string;
  starts_at: string;
  name: string;
  phone: string;
  notes?: string;
}

export type BusinessInput = Omit<Business, 'id' | 'owner_id' | 'plan' | 'active'>;

export interface SessionUser {
  id: string;
  email: string;
}
