# Getting Started with Create React App

## Configuración de la API

El frontend usa `http://localhost:5000/api` durante el desarrollo local. En
producción usa `/api` en el mismo dominio que sirve el frontend, por lo que el
servidor web debe reenviar esa ruta al backend. Si el backend tiene otro dominio,
define `REACT_APP_API_URL` con la URL completa, por ejemplo
`https://api.ejemplo.com/api`.

Create React App incorpora las variables `REACT_APP_*` al compilar. Configura
`REACT_APP_API_URL` en el entorno de compilación y vuelve a generar y publicar
el frontend después de cambiarla. No uses `localhost` para el backend de una
aplicación publicada: desde el navegador de cada visitante apuntaría a su propio
equipo.

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## PWA y aplicación móvil

La compilación de producción incluye un service worker que guarda los recursos
estáticos de la aplicación para abrir su estructura sin conexión. No se
almacenan respuestas de la API ni datos de huéspedes o sesiones en la caché;
las funciones que necesitan el backend requieren conexión. El service worker
se registra únicamente en producción y mediante HTTPS (o `localhost`).

Publica `npm run build` en un dominio HTTPS y luego:

- **Computadora (Chrome/Edge):** después de iniciar sesión, pulsa **Instalar**
  en la barra superior y confirma la instalación. Después podrás abrir Hotel
  Sol Ica desde el menú Inicio o Aplicaciones. En Safari para macOS, usa
  **Archivo > Añadir al Dock**.
- **Android:** abre el sitio en Chrome y elige **Instalar aplicación** o
  **Agregar a pantalla principal** en el menú.
- **iPhone/iPad:** abre el sitio en Safari, toca **Compartir** y elige
  **Agregar a pantalla de inicio**. iOS no instala archivos APK.
- **APK Android (WebIntoApp):** primero publica el sitio y usa su URL HTTPS
  pública en WebIntoApp para crear el paquete Android. Revisa permisos,
  privacidad, firma y política de publicación antes de distribuirlo. No subas
  archivos `.env`, claves de Supabase ni credenciales al servicio. Esta
  conversión requiere que el sitio publicado y su API sigan disponibles.

El Login también ofrece un enlace para descargar el APK Android desde Google
Drive. El archivo debe permitir acceso de lector a cualquier persona con el
enlace; Drive puede mostrar un aviso de seguridad antes de descargarlo.

La instalación PWA desde el navegador no requiere convertir ni subir el
proyecto a un servicio externo.

## Available Scripts

In the project directory, you can run:

### `npm start`

Starts both the backend API (`http://localhost:5000`) and the frontend
(`http://localhost:3000`). Open [http://localhost:3000](http://localhost:3000)
in your browser. Both services use this terminal; press Ctrl+C to stop them.
If the frontend reports that port 3000 is already in use, the backend remains
running so an existing frontend can continue using the API. Stop the other
frontend instance before starting another one.

The backend requires `backend/.env` with valid Supabase settings. To run only
one service, use `npm run start:backend` or `npm run start:frontend` in the
project directory.

The API uses Helmet security headers, limits JSON request bodies to 100 KB,
and allows cross-origin browser requests only from `CORS_ORIGINS` (a
comma-separated list). Development defaults to `http://localhost:3000`;
production has no cross-origin origins enabled by default, which still permits
same-origin deployment. Failed login attempts are limited to five per IP per
15 minutes, customer registrations to five per IP per hour, and document
lookups to 20 per IP per minute. If the backend is
behind a reverse proxy, set `TRUST_PROXY_HOPS` to the exact number of trusted
proxy hops so IP-based limits use the client address; do not trust arbitrary
forwarded headers. The default rate-limit store is per process; deployments
with multiple backend instances need a shared rate-limit store for a global
limit.

The backend signs login sessions for eight hours. In production,
`backend/.env` must define a long, random `SESSION_SECRET` that is stable across
backend restarts and instances. “Remember me” stores the signed session
persistently only for its remaining eight-hour lifetime.
Protected backend requests, including session restoration, also verify that
the account is still active in Supabase; deactivating an account prevents
further use of its existing session token.

The login reads each staff user's active role from `usuario_rol` and applies
the hotel's role-to-module policy in the backend. Each staff account must have
one active role. Customer accounts use the active `CLIENTE` user type, have no
employee or staff role, and do not require a linked `cliente` or `persona`
profile. They cannot access the internal dashboard. `ADMINISTRADOR`
receives every active module; `GERENTE` receives
`CLIENTES`, `RECEPCION`, `HABITACIONES`, `CAJA`, `VENTAS`, and `REPORTES`;
`SUPERVISOR` receives `CLIENTES`, `RECEPCION`, `HABITACIONES`, `CAJA`, and
`VENTAS`; `RECEPCIONISTA` receives `CLIENTES`, `RECEPCION`, and `HABITACIONES`;
`CAJERO` receives `CLIENTES`, `RECEPCION`, `CAJA`, and `VENTAS`; and
`OPERACIONES/LIMPIEZA` receives `HABITACIONES`. Unknown roles receive no
modules. Customer accounts do not use a `CLIENTE` role.

Supabase data queries continue using the project's existing publishable-key
connection so the current hotel workflows keep working. Navigation and session
claims enforce the application role policy, but they do not prevent direct
Supabase requests if the current anonymous/RLS policies allow them. Database
policies must also be reviewed for data-level enforcement.

The current frontend sends Supabase requests directly with the publishable
key, while staff sessions are signed by the Express backend and are not
Supabase Auth sessions. As a result, Supabase RLS policies cannot safely use
the app's backend roles as `auth.uid()` claims. Before tightening business-table
RLS, first move those browser queries behind authenticated backend routes or
integrate Supabase Auth, then validate each table's required operations and
access rules against a staging database. Do not apply a blanket RLS migration:
it can either break existing hotel workflows or leave broad anonymous access.

The staff Users CRUD uses authenticated backend routes and a server-only
`SUPABASE_SERVICE_ROLE_KEY`; never expose this key in frontend variables or
send it in chat. Password hashes are kept in the private `usuario_credencial`
table, which denies access to public and authenticated client roles. Existing
plaintext passwords are upgraded to salted scrypt hashes after a successful
login once the database migration and server key are configured. New staff
passwords are stored as hashes.

The public portal is available at `/`; it lists room categories, configured
nightly rates and only the products/services an administrator has explicitly
published. It checks indicative availability and accepts contact messages. A
customer account is required to send a reservation request and review its
status at `/mi-cuenta`. Requests remain pending until hotel staff reviews them;
they do not block inventory or create a confirmed `recepcion` record. Staff can
review requests in Dashboard → Recepción y reservas → Solicitudes web, contact
the guest, and create a real reservation through the existing reception
workflow after verifying availability. Administrators control the public
catalog from Dashboard → Administración del sistema → Contenido público. The
contact form stores messages in the same staff inbox because no public hotel
email or phone is configured.

Customer registration asks only for a username, email, and password and does
not verify email ownership. The reservation request separately asks for the
guest's name, contact email, and optional phone number; these details are stored
with that request and do not create or require a `cliente` profile.

Before deploying the staff Users CRUD, review and manually run
[`backend/migrations/20261112_usuarios_roles_seguridad.sql`](./backend/migrations/20261112_usuarios_roles_seguridad.sql)
in the Supabase SQL Editor. It creates private password storage, enforces one
active role per account, caps active administrators at three, and prevents
removing the last administrator. The script aborts if it finds duplicate
active role assignments. Configure `SUPABASE_SERVICE_ROLE_KEY` in the backend
environment only, then restart the backend. The application does not run this
migration automatically.

Before deploying customer registration and the customer type in the Users CRUD,
review and manually run
[`backend/migrations/20261204_usuarios_clientes.sql`](./backend/migrations/20261204_usuarios_clientes.sql)
after the roles/security migration. It adds the nullable customer relationship
to `usuario` and permits customer accounts without an employee. The application
does not run this migration automatically. Existing staff login and user
management continue to work if it has not been applied; customer account
creation requires it.

Before deploying the public reservation and contact forms, review and manually
run [`backend/migrations/20261205_solicitudes_portal_publico.sql`](./backend/migrations/20261205_solicitudes_portal_publico.sql)
after `20261204_usuarios_clientes.sql`. It creates the private request inbox
used by the public portal, adds opt-in publication flags (defaulting to hidden)
and a public room description to room categories, adds an opt-in publication
flag to products, and requires the backend-only
`SUPABASE_SERVICE_ROLE_KEY`. The migration enables row-level security and
grants table access only to the backend service role; the browser never writes
directly to this table.

After the customer and public-request migrations, review and manually run
[`backend/migrations/20261206_cuentas_cliente_email.sql`](./backend/migrations/20261206_cuentas_cliente_email.sql).
It adds an optional account email with a case-insensitive unique index. Apply
this migration after `20261204_usuarios_clientes.sql` and before enabling
customer registration or editing CLIENTE accounts. In both public registration
and the administrative Users form, a CLIENTE account needs only a username,
email, and password. Switching a staff account to CLIENTE removes its employee
and staff-role assignment; switching a CLIENTE account to staff requires an
employee and role. Guest name and contact details are collected when making a
reservation request.

Before using cash opening, closing, and payments, review and manually run
[`backend/migrations/20261114_caja_transacciones.sql`](./backend/migrations/20261114_caja_transacciones.sql)
in the Supabase SQL Editor. It stores the next-shift float separately, prevents
more than one open shift per register, and makes opening, closing, and payment
updates atomic. The RPC functions run with the caller's database permissions
and continue to depend on the project's RLS policies.

After that, run
[`backend/migrations/20261205_caja_observacion_text.sql`](./backend/migrations/20261205_caja_observacion_text.sql)
to allow the accumulated opening and closing notes to retain the full cash
count details without exceeding the previous 200-character column limit.

Factiliza is used to look up DNI and RUC data when creating a person or company,
and when entering a new person or company in a reservation. Configure
`FACTILIZA_TOKEN` in `backend/.env` (see `backend/.env.example`); keep this token
on the backend and do not add it to frontend `REACT_APP_*` variables. The lookup
only fills the form: review the returned information and save the record
separately.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run test:e2e`

Ejecuta pruebas de extremo a extremo en Chromium para el inicio/cierre de sesión
y la visibilidad de módulos por rol. La API de autenticación se simula para no
depender de credenciales ni modificar datos reales. La primera vez, instala el
navegador con `npx playwright install chromium`.

Si una prueba falla, Playwright conserva capturas, video y trazas en
`test-results/`; los errores de consola y de red aparecen como adjuntos. Para
abrir el reporte HTML, ejecuta `npx playwright show-report`.

### Lighthouse y PageSpeed Insights

El dashboard es una SPA: los módulos se muestran dentro de `/dashboard` y no
tienen una URL independiente. Para medir el cambio de vista de un módulo,
inicia sesión en una cuenta de prueba, abre el módulo en Chrome DevTools >
Lighthouse y usa el modo **Timespan**: inicia la medición antes de abrir el
módulo y termínala cuando termine de cargar. Este modo mide interacciones, pero
no produce una puntuación general ni métricas como LCP. El modo **Snapshot**
sirve para revisar accesibilidad y buenas prácticas del estado visible, no para
medir rendimiento.

El Dashboard y sus vistas se cargan bajo demanda para que la pantalla de login
no descargue código de módulos que aún no se usan. `vercel.json` configura una
caché de un año para los recursos versionados de `/static`; este encabezado se
aplica al publicar la nueva versión en Vercel.

PageSpeed Insights se debe usar con la URL pública desplegada, en móvil y
escritorio. No puede acceder a los módulos privados detrás del inicio de sesión;
para ellos se usa Lighthouse con la sesión abierta. Como referencia de Core Web
Vitals, busca LCP ≤ 2.5 s, INP ≤ 200 ms y CLS ≤ 0.1. Consulta la
[guía de flujos de Lighthouse](https://github.com/GoogleChrome/lighthouse/blob/main/docs/user-flows.md)
y [PageSpeed Insights](https://pagespeed.web.dev/).

### Copias de seguridad desde el panel

Un administrador puede abrir **Administración > Copias de seguridad** y
descargar un archivo JSON con los registros de las tablas configuradas para el
sistema, incluidos los inactivos. La API vuelve a validar la sesión y el rol de
administrador; configura `SUPABASE_SERVICE_ROLE_KEY` únicamente en el entorno
del backend (`backend/.env` en desarrollo), nunca en el frontend.

El archivo contiene datos personales y hashes de credenciales. El campo
heredado `usuario.clave` se entrega vacío. Protege el archivo y limita su acceso
a personal autorizado. Este JSON sirve como exportación de datos, pero no es un
dump restaurable de PostgreSQL: no incluye esquema, funciones, políticas ni
archivos de Supabase Storage, y el proyecto no ofrece una función para
restaurarlo. La tabla opcional `usuario_credencial` se omite si todavía no
existe; los demás errores detienen la exportación para evitar una copia parcial.

### Respaldos de Supabase

Respalda la base de datos completa, no solo el usuario administrador, para
conservar usuarios, hashes de contraseñas, roles, permisos y sus relaciones.
Supabase ofrece respaldos diarios automáticos en planes Pro, Team y Enterprise;
la disponibilidad y retención dependen del plan. Revisa **Database > Backups**
en el Dashboard y prueba la restauración en un proyecto separado antes de
restaurar producción. Una restauración reemplaza datos y puede causar
indisponibilidad.

En el plan Free, exporta la base periódicamente con
[Supabase CLI `db dump`](https://supabase.com/docs/reference/cli/supabase-db-dump)
y guarda la copia en un destino seguro fuera del repositorio. Los respaldos de
base de datos no incluyen los archivos de Supabase Storage; respáldalos por
separado si el sistema los utiliza. No guardes contraseñas, tokens ni copias de
la base en Git.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
