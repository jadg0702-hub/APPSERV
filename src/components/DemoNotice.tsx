import { api } from '../lib/api';
export function DemoNotice() {
  if (api.mode !== 'demo') return null;
  return <div className="notice">Modo demo: los comercios son de ejemplo y los datos se guardan solo en este celular.</div>;
}
