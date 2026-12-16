type P = { size?: number };
const base = (size = 20) => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true,
});
export const IconSearch = ({ size }: P) => (<svg {...base(size)}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>);
export const IconPin = ({ size }: P) => (<svg {...base(size)}><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>);
export const IconHome = ({ size }: P) => (<svg {...base(size)}><path d="M3 11 12 4l9 7" /><path d="M5 10v10h14V10" /></svg>);
export const IconCalendar = ({ size }: P) => (<svg {...base(size)}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>);
export const IconStore = ({ size }: P) => (<svg {...base(size)}><path d="M4 9 5.5 4h13L20 9" /><path d="M4 9v11h16V9" /><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0" /></svg>);
export const IconBack = ({ size }: P) => (<svg {...base(size)}><path d="M15 18 9 12l6-6" /></svg>);
export const IconNext = ({ size }: P) => (<svg {...base(size)}><path d="m9 18 6-6-6-6" /></svg>);
export const IconClock = ({ size }: P) => (<svg {...base(size)}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>);
export const IconCheck = ({ size }: P) => (<svg {...base(size)}><path d="m5 12 5 5 9-10" /></svg>);
export const IconMap = ({ size }: P) => (<svg {...base(size)}><path d="m9 4-6 2v14l6-2 6 2 6-2V4l-6 2-6-2z" /><path d="M9 4v14M15 6v14" /></svg>);
export const IconList = ({ size }: P) => (<svg {...base(size)}><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></svg>);
export const IconWhatsApp = ({ size }: P) => (<svg {...base(size)}><path d="M3.5 20.5 5 16a8.5 8.5 0 1 1 3 3z" /><path d="M9 9.5c.5 2.5 2.5 4.5 5 5l1.3-1.3 2 1-.5 1.8c-4 .5-8.8-4.3-8.3-8.3l1.8-.5 1 2z" /></svg>);
export const IconPlus = ({ size }: P) => (<svg {...base(size)}><path d="M12 5v14M5 12h14" /></svg>);
export const IconClose = ({ size }: P) => (<svg {...base(size)}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const Logo = () => (
  <svg className="brand-dot" viewBox="0 0 512 512" aria-hidden="true"><path d="M256 60c-80 0-144 63-144 142 0 105 144 250 144 250s144-145 144-250c0-79-64-142-144-142z" fill="#FFC93C" /><circle cx="256" cy="200" r="58" fill="#0E1B33" /></svg>
);
