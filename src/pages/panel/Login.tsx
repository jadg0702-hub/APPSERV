import { useState } from 'react';
import { api, friendlyError } from '../../lib/api';
import { DEMO_EMAIL } from '../../lib/demoApi';
import { Logo } from '../../components/Icons';

export function Login() {
  const [mode, setMode] = useState<'entrar' | 'crear'>('entrar');
  const [email, setEmail] = useState(api.mode === 'demo' ? DEMO_EMAIL : '');
  const [password, setPassword] = useState(api.mode === 'demo' ? 'demo1234' : '');
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setBusy(true);
    try {
      if (mode === 'entrar') await api.signIn(email, password);
      else {
        const r = await api.signUp(email, password);
        if (r.needsConfirmation) setMsg('Te mandamos un correo. Abrí el enlace para activar tu cuenta y luego entrá aquí.');
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page" style={{ maxWidth: 440, margin: '0 auto' }}>
      <div className="row" style={{ marginTop: 16 }}><Logo /><h1>Cerquita para comercios</h1></div>
      <p className="muted">Llevá tu agenda desde el celular y recibí citas de clientes cerca de vos.</p>
      <div className="seg" role="group">
        <button className={mode === 'entrar' ? 'on' : ''} onClick={() => setMode('entrar')}>Ya tengo cuenta</button>
        <button className={mode === 'crear' ? 'on' : ''} onClick={() => setMode('crear')}>Crear cuenta</button>
      </div>
      <form className="card" onSubmit={submit}>
        <div className="field">
          <label htmlFor="em">Correo</label>
          <input id="em" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="pw">Contraseña</label>
          <input id="pw" type="password" minLength={6} autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} required value={password} onChange={(e) => setPassword(e.target.value)} />
          {mode === 'crear' && <span className="hint">Al menos 6 caracteres.</span>}
        </div>
        {error && <div className="error">{error}</div>}
        {msg && <div className="ok">{msg}</div>}
        <button className="btn mango block" disabled={busy}>{mode === 'entrar' ? 'Entrar' : 'Crear cuenta'}</button>
      </form>
      {api.mode === 'demo' && (
        <div className="notice">Modo demo: entrá con <b>{DEMO_EMAIL}</b> para ver un comercio de ejemplo, o usá otro correo para registrar uno nuevo.</div>
      )}
    </div>
  );
}
