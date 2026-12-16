/** Deja solo dígitos y agrega 503 si es un número salvadoreño de 8 dígitos. */
export function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 8 ? `503${digits}` : digits;
}

export function waLink(phone: string, text: string): string {
  return `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(text)}`;
}

export function money(n: number): string {
  return `$${Number(n).toFixed(2)}`;
}
