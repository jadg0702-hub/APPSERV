// El celular del cliente guarda los códigos de sus citas (no necesita crear cuenta).
const KEY = 'cerquita.mis-citas';
const PROFILE = 'cerquita.mis-datos';

export function getTokens(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
}

export function addToken(token: string) {
  const t = getTokens().filter((x) => x !== token);
  t.unshift(token);
  localStorage.setItem(KEY, JSON.stringify(t.slice(0, 50)));
}

export function getProfile(): { name: string; phone: string } {
  try {
    return { name: '', phone: '', ...JSON.parse(localStorage.getItem(PROFILE) || '{}') };
  } catch {
    return { name: '', phone: '' };
  }
}

export function saveProfile(p: { name: string; phone: string }) {
  localStorage.setItem(PROFILE, JSON.stringify(p));
}
