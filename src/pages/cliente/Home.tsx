import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import type { BusinessFull, Busy, Category } from '../../lib/types';
import { CATEGORIES, categoryInfo } from '../../lib/categories';
import { DEFAULT_LOCATION, distanceKm, formatKm, getLocation, type LatLng } from '../../lib/geo';
import { computeSlots, rangeForDays } from '../../lib/slots';
import { addDays, dayKey, formatTime } from '../../lib/time';
import { IconList, IconMap, IconPin, IconSearch, Logo } from '../../components/Icons';
import { Avatar } from '../../components/Avatar';
import { TabBar } from '../../components/TabBar';
import { DemoNotice } from '../../components/DemoNotice';
import { MapView } from '../../components/MapView';

function nextSlots(b: BusinessFull, busy: Busy[]) {
  const svc = b.services.filter((s) => s.active).sort((a, z) => a.duration_minutes - z.duration_minutes)[0];
  if (!svc) return { label: 'Sin servicios', times: [] as string[] };
  const mine = busy.filter((x) => x.business_id === b.id);
  const today = dayKey(new Date());
  for (const [i, day] of [today, addDays(today, 1), addDays(today, 2)].entries()) {
    const s = computeSlots({ rules: b, staff: b.staff, service: svc, busy: mine, day });
    if (s.length) {
      return {
        label: i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : 'Pasado mañana',
        times: s.slice(0, i === 0 ? 4 : 2).map((x) => formatTime(x.start)),
      };
    }
  }
  return { label: 'Sin horas en los próximos días', times: [] };
}

export function Home() {
  const [list, setList] = useState<BusinessFull[] | null>(null);
  const [busy, setBusy] = useState<Busy[]>([]);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | 'todos'>('todos');
  const [view, setView] = useState<'lista' | 'mapa'>('lista');
  const [loc, setLoc] = useState<LatLng>(() => {
    const s = sessionStorage.getItem('cerquita.loc');
    return s ? JSON.parse(s) : DEFAULT_LOCATION;
  });
  const [hasLoc, setHasLoc] = useState(() => !!sessionStorage.getItem('cerquita.loc'));

  const askLocation = async () => {
    const l = await getLocation();
    if (l) {
      sessionStorage.setItem('cerquita.loc', JSON.stringify(l));
      setLoc(l);
      setHasLoc(true);
    }
  };

  useEffect(() => {
    if (!hasLoc) askLocation();
    (async () => {
      try {
        const bs = await api.listBusinesses();
        setList(bs);
        const [from, to] = rangeForDays(dayKey(new Date()), 3);
        setBusy(await api.getBusy(bs.map((b) => b.id), from, to));
      } catch (e) {
        console.error(e);
        setError('No pudimos cargar los comercios. Revisá tu internet.');
        setList([]);
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const results = useMemo(() => {
    if (!list) return [];
    const words = q.trim().toLowerCase();
    return list
      .filter((b) => cat === 'todos' || b.category === cat)
      .filter((b) =>
        !words ||
        [b.name, b.address, b.description, categoryInfo(b.category).label, ...b.services.map((s) => s.name)]
          .join(' ').toLowerCase().includes(words),
      )
      .map((b) => ({ b, km: b.lat != null && b.lng != null ? distanceKm(loc, { lat: b.lat, lng: b.lng }) : 9999 }))
      .sort((x, y) => x.km - y.km);
  }, [list, q, cat, loc]);

  return (
    <>
      <div className="app">
        <header className="top">
          <div className="top-row">
            <Link to="/" className="brand"><Logo />Cerquita</Link>
            <button className="loc-chip" onClick={askLocation}>
              <IconPin size={16} />{hasLoc ? 'Cerca de vos' : 'San Salvador'}
            </button>
          </div>
          <div>
            <h1 style={{ color: '#fff' }}>¿Qué necesitás hoy?</h1>
            <small>Citas en salones, barberías, talleres y más, cerca de vos.</small>
          </div>
          <label className="search">
            <IconSearch />
            <span className="sr-only">Buscar</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscá un servicio o comercio" />
          </label>
          <div className="chips" role="group" aria-label="Categorías">
            <button className={'chip' + (cat === 'todos' ? ' on' : '')} onClick={() => setCat('todos')}>Todos</button>
            {CATEGORIES.map((c) => (
              <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>{c.label}</button>
            ))}
          </div>
        </header>

        <main className="page">
          <DemoNotice />
          <div className="row between">
            <h2>{results.length ? `${results.length} cerca de vos` : 'Cerca de vos'}</h2>
            <div className="seg" role="group" aria-label="Vista">
              <button className={view === 'lista' ? 'on' : ''} onClick={() => setView('lista')} aria-label="Ver lista"><IconList size={18} /></button>
              <button className={view === 'mapa' ? 'on' : ''} onClick={() => setView('mapa')} aria-label="Ver mapa"><IconMap size={18} /></button>
            </div>
          </div>
          {error && <div className="error">{error}</div>}
          {!list && <div className="spinner" aria-label="Cargando" />}
          {list && view === 'mapa' && (
            <MapView
              center={loc}
              items={results.filter(({ b }) => b.lat != null && b.lng != null).map(({ b }) => ({ id: b.id, name: b.name, lat: b.lat!, lng: b.lng! }))}
            />
          )}
          {list && results.length === 0 && !error && (
            <div className="empty">No encontramos comercios con esa búsqueda.</div>
          )}
          {results.map(({ b, km }) => {
            const next = nextSlots(b, busy);
            return (
              <Link key={b.id} to={`/c/${b.id}`} className="card">
                <div className="biz-head">
                  <Avatar name={b.name} />
                  <div className="grow">
                    <h3 className="ellipsis">{b.name}</h3>
                    <p className="muted ellipsis">
                      {categoryInfo(b.category).label} · {km < 9999 ? formatKm(km) : 'sin ubicación'} · {b.address}
                    </p>
                  </div>
                </div>
                <div className="row wrap">
                  <span className="muted small">{next.label}:</span>
                  {next.times.map((t) => <span key={t} className="slot-mini">{t}</span>)}
                </div>
              </Link>
            );
          })}
        </main>
      </div>
      <TabBar />
    </>
  );
}
