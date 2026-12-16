# Cerquita

Citas de servicios cerca de vos: salones, barberías, uñas, spa, talleres y dentistas en El Salvador.
Es una web para celular que se puede instalar como app (PWA). Más adelante se empaqueta para
Play Store y App Store con el mismo código.

## Qué hace esta primera versión

**Clientes** (sin crear cuenta)
- Buscan por categoría o por palabra y ven los comercios ordenados por cercanía (lista o mapa).
- Ven las próximas horas libres de cada comercio.
- Eligen servicio, persona (o "cualquiera"), día y hora, y reservan con nombre y WhatsApp.
- Si el comercio pide anticipo, ven cómo pagarlo (Tigo Money o transferencia) y mandan el comprobante por WhatsApp.
- En "Mis citas" ven y cancelan sus citas (se guardan en su celular).

**Comercios** (con correo y contraseña)
- Registran su comercio en unos minutos (nombre, tipo, WhatsApp, ubicación, anticipo).
- Agenda del día por persona, bahía o consultorio. Tocan una hora libre para agregar una cita de teléfono o bloquear tiempo.
- Marcan cada cita como confirmada, llegó, no vino o cancelada, y el anticipo como recibido.
- Mandan confirmación y recordatorio por WhatsApp con un toque (mensaje ya escrito).
- Manejan servicios (precio y duración), equipo y horarios, reglas de reserva y ven sus ventas del día.
- Planes Gratis (1 agenda, 30 citas al mes), Negocio $9.99 y Pro $14.99. El plan solo lo cambia el administrador.

**Modo demo**: si la app no tiene base de datos conectada, funciona con comercios de ejemplo guardados en el
navegador. En el panel se entra con `demo@cerquita.app` y cualquier contraseña de 6 letras.

## Cómo ponerla en internet (paso a paso)

### 1. Publicar la app (Vercel, gratis)
1. Entrá a [vercel.com](https://vercel.com) y creá tu cuenta con el botón **Continue with GitHub**.
2. Tocá **Add New… > Project**, elegí el repositorio `appserv` y tocá **Import**.
3. No cambies nada y tocá **Deploy**. En un minuto te da un enlace tipo `appserv.vercel.app`.
   Ya funciona en **modo demo**.

### 2. Crear la base de datos (Supabase, gratis)
1. Entrá a [supabase.com](https://supabase.com), creá tu cuenta y tocá **New project**.
   Nombre: `cerquita`. Región: la más cercana (por ejemplo *East US*). Guardá la contraseña que te pide.
2. Cuando termine de crearse, en el menú de la izquierda abrí **SQL Editor**, tocá **New query**,
   pegá todo el contenido del archivo [`supabase/schema.sql`](supabase/schema.sql) y tocá **Run**.
3. En **Project Settings > API** copiá dos datos: **Project URL** y la clave **anon public**
   (en proyectos nuevos se llama **publishable key**).
4. En **Authentication > URL Configuration**, en **Site URL** pegá el enlace de Vercel del paso 1
   (por ejemplo `https://appserv.vercel.app`).

### 3. Conectar la app con la base de datos
1. En Vercel abrí tu proyecto > **Settings > Environment Variables** y agregá:
   - `VITE_SUPABASE_URL` = el Project URL
   - `VITE_SUPABASE_ANON_KEY` = la clave anon/publishable
2. Andá a **Deployments**, tocá los tres puntos del último y **Redeploy**.
3. Listo: el aviso de "modo demo" desaparece y los comercios se registran de verdad.

### Cambiar el plan de un comercio
En Supabase abrí **Table Editor > businesses**, buscá el comercio y cambiá la columna `plan`
a `gratis`, `negocio` o `pro`.

### Instalarla en el celular
Abrí el enlace en Chrome (Android) o Safari (iPhone) y elegí **Agregar a pantalla de inicio**.

## Para programadores

- React 18 + TypeScript + Vite, PWA con `vite-plugin-pwa`, mapa con Leaflet y OpenStreetMap.
- Base de datos Supabase (PostgreSQL) con Row Level Security. Los clientes reservan por funciones
  `security definer` (`book_appointment`, `get_busy`, `get_my_appointments`, `cancel_my_appointment`),
  así nunca ven datos de otros clientes. Una restricción `exclude` impide dos citas a la misma hora.
- Todo el horario se maneja en hora de El Salvador (UTC-6).
- `src/lib/api.ts` elige entre `supabaseApi.ts` y `demoApi.ts` según las variables de entorno.

```bash
npm install
cp .env.example .env   # opcional: sin datos corre en modo demo
npm run dev            # http://localhost:5173
npm test               # pruebas del cálculo de horas libres
npm run build
```

### Próximos pasos
- Empaquetar con Capacitor para Play Store y App Store.
- Recordatorios automáticos por WhatsApp Business API.
- Fotos del comercio, reseñas verificadas y pago con tarjeta (Wompi).
