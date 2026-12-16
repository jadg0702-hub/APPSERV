const COLORS = [['#E8EEFB', '#1446A0'], ['#FFF4D6', '#6B4B00'], ['#E3F5EC', '#137A4B'], ['#F3E8FB', '#6B2FA0'], ['#FDECEA', '#9A2A1E']];
export function Avatar({ name, lg }: { name: string; lg?: boolean }) {
  const initials = name.replace(/\(.*?\)/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const [bg, fg] = COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
  return <div className={'avatar' + (lg ? ' lg' : '')} style={{ background: bg, color: fg }} aria-hidden="true">{initials}</div>;
}
