import type {
  Appointment, Block, BookingInput, Business, BusinessFull, BusinessInput, Busy, MyAppointment,
  Service, SessionUser, Staff, StaffHours,
} from './types.ts';
import { createDemoApi } from './demoApi.ts';
import { createSupabaseApi } from './supabaseApi.ts';

export interface Api {
  mode: 'demo' | 'supabase';
  // Clientes
  listBusinesses(): Promise<BusinessFull[]>;
  getBusiness(id: string): Promise<BusinessFull | null>;
  getBusy(businessIds: string[], from: Date, to: Date): Promise<Busy[]>;
  book(input: BookingInput): Promise<{ id: string; customer_token: string }>;
  myAppointments(tokens: string[]): Promise<MyAppointment[]>;
  cancelMine(token: string): Promise<void>;
  // Cuenta del comercio
  getUser(): Promise<SessionUser | null>;
  onAuthChange(cb: (u: SessionUser | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }>;
  signOut(): Promise<void>;
  // Panel del comercio
  myBusiness(): Promise<BusinessFull | null>;
  createBusiness(data: BusinessInput): Promise<Business>;
  updateBusiness(id: string, patch: Partial<BusinessInput>): Promise<void>;
  saveService(s: Partial<Service> & { business_id: string }): Promise<void>;
  saveStaff(s: Partial<Staff> & { business_id: string }, hours: StaffHours[]): Promise<void>;
  listAppointments(businessId: string, from: Date, to: Date): Promise<Appointment[]>;
  createAppointment(a: Omit<Appointment, 'id' | 'customer_token'>): Promise<void>;
  updateAppointment(id: string, patch: Partial<Appointment>): Promise<void>;
  listBlocks(businessId: string, from: Date, to: Date): Promise<Block[]>;
  createBlock(b: Omit<Block, 'id'>): Promise<void>;
  deleteBlock(id: string): Promise<void>;
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const api: Api = url && key ? createSupabaseApi(url, key) : createDemoApi();

const MESSAGES: Record<string, string> = {
  HORA_OCUPADA: 'Esa hora ya se ocupó. Elegí otra, por favor.',
  MUY_PRONTO: 'Esa hora ya está muy cerca. Elegí una más tarde.',
  MUY_LEJOS: 'Ese día todavía no está abierto para reservar.',
  FUERA_DE_HORARIO: 'Esa hora está fuera del horario del comercio.',
  DATOS_INCOMPLETOS: 'Escribí tu nombre y un número de WhatsApp válido.',
  LIMITE_PLAN: 'Este comercio llegó a su límite de citas del mes. Escribile por WhatsApp.',
  NO_SE_PUEDE_CANCELAR: 'Esta cita ya no se puede cancelar desde la app.',
  'Invalid login credentials': 'Correo o contraseña incorrectos.',
  'User already registered': 'Ese correo ya tiene cuenta. Entrá con tu contraseña.',
  'Email not confirmed': 'Primero confirmá tu correo con el enlace que te enviamos.',
};

export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e);
  for (const k of Object.keys(MESSAGES)) if (msg.includes(k)) return MESSAGES[k];
  if (msg.includes('appointments_no_overlap')) return MESSAGES.HORA_OCUPADA;
  if (msg.toLowerCase().includes('password')) return 'La contraseña debe tener al menos 6 caracteres.';
  return 'Algo salió mal. Revisá tu internet e intentá otra vez.';
}
