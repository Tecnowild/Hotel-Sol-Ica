# Guía completa del Sistema de Gestión Hotel Sol Ica

Este documento describe las funciones implementadas y cómo utilizarlas. Está
dirigido al personal del hotel, a huéspedes que usan el portal público y a
quienes instalan o mantienen el sistema.

> **Importante:** algunas opciones dependen de la configuración de Supabase,
> de que el backend esté disponible y de las migraciones SQL instaladas. Las
> solicitudes hechas por el portal público no son reservas confirmadas.

## Contenido

1. [Qué es el sistema](#1-qué-es-el-sistema)
2. [Tipos de acceso y roles](#2-tipos-de-acceso-y-roles)
3. [Portal público y cuenta de huésped](#3-portal-público-y-cuenta-de-huésped)
4. [Uso diario del panel del hotel](#4-uso-diario-del-panel-del-hotel)
5. [Administración de datos y usuarios](#5-administración-de-datos-y-usuarios)
6. [Guía de los módulos](#6-guía-de-los-módulos)
7. [Procedimientos recomendados](#7-procedimientos-recomendados)
8. [Instalación y configuración técnica](#8-instalación-y-configuración-técnica)
9. [Copias de seguridad y protección de datos](#9-copias-de-seguridad-y-protección-de-datos)
10. [Limitaciones y solución de problemas](#10-limitaciones-y-solución-de-problemas)
11. [Mapa técnico del proyecto](#11-mapa-técnico-del-proyecto)

## 1. Qué es el sistema

Hotel Sol Ica es una aplicación web con dos áreas:

- **Portal público:** permite a visitantes consultar las categorías de
  habitaciones y adicionales publicados, revisar disponibilidad orientativa,
  crear una cuenta de huésped, enviar solicitudes y consultar su estado.
- **Panel interno:** permite al personal autorizado gestionar recepción,
  habitaciones, huéspedes, caja, ventas, comprobantes, reportes y datos
  administrativos.

La aplicación tiene una interfaz React, un backend Node.js/Express y una base
de datos Supabase/PostgreSQL. El panel interno se muestra como una aplicación
de una sola página: los módulos se abren desde el menú lateral y no tienen
necesariamente una URL propia.

Rutas de la aplicación:

| Ruta | Uso |
| --- | --- |
| `/` | Portal público del hotel |
| `/registro` | Registro de una cuenta de huésped |
| `/login` | Inicio de sesión para huéspedes y personal |
| `/mi-cuenta` | Solicitudes del huésped autenticado |
| `/dashboard` | Panel del personal autenticado |

El botón de instalación puede ofrecer la aplicación como PWA en navegadores
compatibles. La caché sin conexión cubre los recursos de la interfaz, no las
consultas ni los datos operativos; las funciones requieren conexión.

## 2. Tipos de acceso y roles

### Huésped o cliente público

La cuenta pública se crea con nombre de usuario, correo y contraseña. No es
personal del hotel, no necesita un perfil de persona/cliente en la base de
datos y **no recibe un rol interno**. Su espacio está limitado al portal y a
`Mi cuenta`; no debe poder entrar al dashboard del hotel.

### Personal del hotel

Cada cuenta del personal debe asociarse a un empleado y tener un solo rol
activo. El menú muestra las áreas permitidas para ese rol:

| Rol | Módulos operativos habilitados |
| --- | --- |
| Administrador | Todos, incluidos usuarios y configuración administrativa |
| Gerente | Clientes, recepción, habitaciones, caja, ventas y reportes |
| Supervisor | Clientes, recepción, habitaciones, caja y ventas |
| Recepcionista | Clientes, recepción y habitaciones |
| Cajero | Clientes, recepción, caja y ventas |
| Operaciones/Limpieza | Habitaciones |

El Centro de ayuda está disponible desde el panel. Si un módulo operativo no
aparece, solicita al administrador que revise el rol asignado. Un usuario
CLIENTE no se configura como rol del personal.

El sistema aplica restricciones administrativas: las asignaciones vigentes
deben ser únicas por usuario, se permiten como máximo tres administradores
activos y no se permite quitar al último administrador. Los catálogos de roles
y módulos no constituyen por sí solos una forma de redefinir la política de
permisos; esta se configura en el backend.

## 3. Portal público y cuenta de huésped

### Consultar habitaciones

1. Abre `/` y entra a **Habitaciones**.
2. Selecciona fecha de entrada y salida.
3. Pulsa **Consultar disponibilidad**.
4. Revisa las categorías, su tarifa publicada y los resultados de disponibilidad.
5. Pulsa **Solicitar habitación** para iniciar una solicitud.

La consulta es orientativa. No aparta una habitación, no bloquea inventario y
no confirma una estadía. El equipo del hotel debe revisar la solicitud y
confirmar directamente la disponibilidad.

### Crear una cuenta

1. Pulsa **Crear cuenta** o abre `/registro`.
2. Completa usuario, correo y una contraseña de 10 a 128 caracteres.
3. Confirma la contraseña y envía el formulario.
4. Inicia sesión desde `/login`.

El registro no verifica que la persona controle el correo electrónico. Los
datos de huésped (nombre y contacto) se solicitan al enviar una solicitud de
habitación, no al crear la cuenta.

### Enviar una solicitud y revisar su estado

1. Desde el portal, selecciona una habitación y fechas. Si no has iniciado
   sesión, el sistema te lleva al inicio de sesión; la selección se conserva
   como borrador en el navegador.
2. En **Mi cuenta**, revisa o completa fechas, número de huéspedes, nombre,
   correo de contacto, teléfono opcional y comentario opcional.
3. Pulsa **Enviar solicitud**.
4. Consulta **Mis solicitudes** y usa **Actualizar** para volver a cargar los
   estados.

Estados posibles:

- **Pendiente:** el hotel aún no ha atendido la solicitud.
- **Atendida:** el equipo marcó que la revisó; esto no confirma la reserva.
- **No disponible/Rechazada:** el hotel indicó que no puede atenderla.

El personal revisa estas solicitudes en **Recepción y reservas → Solicitudes
web**. Puede marcar una solicitud pendiente como atendida o rechazada. Marcarla
como atendida **no crea** una reserva interna: el personal aún debe verificar
disponibilidad, contactar al huésped y registrar la estadía en el flujo de
recepción.

### Contactar al hotel

El formulario público de contacto pide nombre, correo, teléfono opcional y
mensaje. No exige una cuenta. El mensaje queda en la bandeja de solicitudes
para que el equipo lo revise. Actualmente no hay un teléfono o correo público
configurado ni una función que envíe automáticamente el mensaje por correo.

### Qué aparece en el catálogo público

El portal solo muestra categorías de habitación y productos/adicionales que
un administrador haya publicado. Los elementos nuevos quedan ocultos hasta
que se habiliten en **Administración del sistema → Contenido público**.

## 4. Uso diario del panel del hotel

### Inicio de sesión

1. Abre `/login`.
2. Ingresa usuario y contraseña.
3. Si la cuenta es del personal, el sistema abre el dashboard; si es una
   cuenta de huésped, abre **Mi cuenta**.
4. **Recordarme** conserva la sesión firmada solo durante su vigencia, que es
   de ocho horas.
5. Pulsa el nombre de usuario para ver la identificación y cerrar sesión al
   terminar.

El backend permite hasta cinco intentos fallidos por dirección IP en 15
minutos antes de limitar nuevos intentos. El registro de cuentas también
tiene un límite de solicitudes. Si una cuenta del personal no puede acceder,
comprueba el usuario, el estado activo, la conexión con el backend y la
asignación del rol.

### Dashboard

El inicio presenta indicadores del hotel, ingresos de caja de los últimos
seis meses, estado de habitaciones, reservas recientes y actividad operativa.
Los datos se consultan desde Supabase. El resumen se actualiza al entrar,
puede actualizarse con el botón **Actualizar** y se vuelve a consultar
periódicamente mientras la página está visible.

### Navegación y listados

El menú agrupa las áreas en Finanzas y caja, Habitaciones y servicios,
Recepción y reservas, Ventas y comprobantes, Reportes y auditoría,
Organización y Administración del sistema. Solo aparecen las áreas permitidas
para la cuenta.

En los CRUD genéricos:

1. Usa la búsqueda, los filtros y la paginación para localizar registros.
2. Pulsa **Nuevo** para crear un registro; completa los campos obligatorios y
   selecciona las referencias (por ejemplo, categoría, habitación o empleado).
3. Usa **Editar** para actualizarlo.
4. Usa la acción de baja para retirar un elemento de uso. En general es una
   **baja lógica**, no un borrado físico; las relaciones existentes también
   pueden impedir una operación.
5. Revisa los mensajes de validación. Los nombres, documentos, fechas y
   relaciones deben coincidir con los catálogos del hotel.

Algunos listados son de solo lectura porque sus registros se generan desde un
flujo transaccional, como ventas, detalle de ventas, comprobantes, movimientos
de caja, reservas o auditoría. No intentes recrear manualmente esos datos
desde otro módulo.

### Reservas y recepción

**Reservas** permite consultar disponibilidad por fechas y cantidad de
huéspedes. Una vez seleccionada una habitación, el personal elige el huésped
principal y registra los acompañantes requeridos, método de pago previsto y
tipo de comprobante. Se calcula el importe según la tarifa y las noches; al
guardar se registra la operación de recepción y se prepara la impresión del
comprobante interno.

Para solicitar una factura desde ese flujo, el documento del huésped principal
debe ser un RUC de 11 dígitos. Los huéspedes deben existir en el catálogo
correspondiente. El módulo **Huéspedes** permite registrar sus datos; la
consulta de DNI solo completa campos y requiere iniciar sesión y que Factiliza
esté configurado en el backend. Revisa los datos devueltos y guarda el huésped
manualmente; consultar no crea el registro.

**Check-in / Check-out** permite confirmar el ingreso de una reserva existente
o registrar un ingreso sin reserva. También muestra habitaciones pendientes
de limpieza para que se marquen limpias cuando estén listas.

Para un check-out:

1. Busca la recepción por huésped, documento, habitación o número.
2. Abre el detalle y revisa fechas, huéspedes y consumos.
3. Genera la pre-cuenta si se necesita.
4. Confirma el check-out. La pre-cuenta es informativa; no registra el pago ni
   reemplaza una boleta o factura.
5. Si existe un saldo pendiente, el sistema solicita confirmación antes de
   enviar la habitación a limpieza.

### Consumos

**Registro de consumo** asocia productos o servicios a una recepción activa.
Selecciona el huésped/estadía, busca productos, especifica cantidades,
prepara el detalle y registra el consumo. Esto aumenta el saldo de la
estadía; **no** registra un pago ni modifica la caja. El detalle disponible
depende de los productos configurados. Las tablas actuales no guardan un
campo de observación ni desglose de IGV para cada consumo.

### Caja, pagos y turnos

En **Pagos y caja**:

1. Abre un turno seleccionando caja, jornada y fondo inicial contado. Compara
   el valor con el cierre anterior si existe.
2. Registra pagos usando un turno abierto, concepto, método, monto y datos de
   referencia. El pago puede asociarse a una recepción con saldo o registrarse
   sin una recepción.
3. Para cerrar, inicia el arqueo del turno. Compara lo esperado por el sistema
   con lo contado/verificado para **cada** método de pago; ingresa también
   `0.00` cuando no haya importe para un método.
4. El efectivo contado se usa como monto declarado. Indica el fondo que queda
   para el siguiente turno (no puede superar el efectivo contado) y agrega
   observaciones si corresponde.
5. Confirma el cierre y descarga el reporte PDF si se necesita. Si se
   registraron movimientos mientras se hacía el arqueo, el sistema actualizará
   los importes esperados y pedirá volver a contar los métodos.

El sistema genera una constancia PDF de pago para uso interno; esta no
reemplaza una boleta o factura. Hay como máximo un turno abierto por caja. Los
catálogos **Cajas**, **Conceptos de caja** y **Tipos de movimiento** deben
mantenerse antes de registrar operaciones.

### Ventas y comprobantes

**Registro de consumo** genera las ventas y sus detalles. **Facturación**
permite seleccionar una recepción, elegir boleta o factura y emitir un
comprobante para el hotel; también muestra comprobantes emitidos con búsqueda
y filtros.

**Aviso tributario:** la numeración y el registro de este módulo son internos.
No se envían ni validan ante SUNAT. Verifica los requisitos legales y usa el
sistema tributario autorizado que corresponda; no presentes estos documentos
como comprobantes electrónicos validados.

### Reportes y auditoría

**Reportes** permite elegir entre:

- **Generales:** resumen ejecutivo y auditoría/trazabilidad.
- **Operativos:** reservas y check-in, ocupación, caja y comprobantes.
- **Estadísticos:** ventas por producto/categoría, ranking de clientes y
  empresas, tendencias y estacionalidad.
- **Personalizados:** seleccionar conjunto de datos, métrica, agrupación,
  filtros y tipo de gráfico.

Según el reporte, se pueden filtrar fechas, periodo, cliente, empresa,
responsable, habitación, categoría, estado, caja, método de pago, concepto u
otras dimensiones. Los resultados pueden exportarse a Excel o PDF.

**Historial y trazabilidad** es un registro de consulta. Permite buscar
eventos por fechas, usuario, tabla o acción y revisar los valores anteriores y
nuevos disponibles, además de terminal/IP cuando estén registrados. No debe
usarse como editor de datos.

### Organización y administración

Los módulos disponibles para administración incluyen:

- **Huéspedes:** personas y documentos.
- **Empleados:** datos personales y laborales del personal.
- **Empresas:** razón social y RUC para facturación/convenios.
- **Habitaciones:** número, categoría, piso, estado y tarifa; la tarifa se
  completa desde la categoría.
- **Productos y servicios:** catálogo y precios de adicionales.
- **Departamentos y provincias:** catálogos geográficos.
- **Tipos de usuario:** tipos de cuenta, entre ellos CLIENTE.
- **Usuarios:** cuentas de personal y de huéspedes.
- **Roles, módulos, permisos por rol y roles de usuarios:** catálogos y
  asignaciones; las listas sensibles se muestran de solo lectura o se
  administran desde Usuarios según corresponda.
- **Contenido público:** publicación de categorías/adicionales y descripción
  pública de categorías.
- **Copias de seguridad:** descarga de datos en JSON.
- **Centro de ayuda:** manual de usuario, manual del programador y orientación
  para solicitar soporte.

En los formularios de **Huéspedes**, **Empleados** y **Empresas**, la consulta
de documento a Factiliza (DNI para personas y RUC para empresas) solo completa
los campos; no crea ni guarda el registro. Revisa el resultado y completa lo
que falte antes de guardar. La consulta requiere conexión con el backend, una
sesión activa y un `FACTILIZA_TOKEN` válido configurado únicamente en el
backend. Si Factiliza devuelve **“Token con falta de pago”**, revisa el estado
de pago de la cuenta a la que pertenece el token y contacta al proveedor por
un canal oficial. Es un rechazo del proveedor, no un fallo de autocompletado;
cambiar el código o repetir la consulta no regulariza la cuenta.

## 5. Administración de datos y usuarios

### Diferencia entre cuenta de huésped y cuenta del personal

| Cuenta | Datos necesarios | Empleado | Rol interno |
| --- | --- | --- | --- |
| CLIENTE | Usuario, correo y contraseña | No | No |
| Personal | Usuario, tipo, empleado, rol y contraseña inicial | Sí | Sí, uno activo |

La contraseña debe tener al menos 10 caracteres. Al editar una cuenta, deja
vacío el campo de contraseña para conservar la contraseña actual. Las
contraseñas nuevas se guardan como hashes; no se muestran en el listado.

Al cambiar una cuenta de personal a CLIENTE, se quitan las asignaciones de
empleado y rol. Para cambiar una cuenta de CLIENTE a personal, el formulario
requiere empleado y rol. No hace falta crear primero una fila de cliente o
persona para que una cuenta CLIENTE pueda registrarse e iniciar sesión.

### Cambios en catálogos

Los catálogos relacionados alimentan los selectores de otros módulos. Antes de
retirar una categoría, producto, habitación, tipo o usuario, revisa si tiene
registros asociados y si el cambio afectaría operaciones o reportes. La baja
lógica conserva el historial y puede dejar el registro fuera de nuevos
selectores.

Los roles y permisos no deben modificarse sin autorización del responsable
técnico: la matriz principal de módulos permitidos se implementa en el
backend, no se redefine automáticamente al cambiar una fila de catálogo.

## 6. Guía de los módulos

| Área del menú | Módulos y propósito |
| --- | --- |
| Finanzas y caja | Pagos y caja, aperturas de caja, movimientos, cajas, conceptos y tipos de movimiento |
| Habitaciones y servicios | Inventario de habitaciones, categorías, estados y productos/adicionales |
| Recepción y reservas | Check-in/check-out, consulta y registro de reservas, solicitudes web, consumos, historial y huéspedes |
| Ventas y comprobantes | Facturación, ventas, detalle de ventas, facturas y boletas |
| Reportes y auditoría | Consultas estadísticas/operativas y trazabilidad |
| Personal y organización | Empleados y empresas |
| Administración del sistema | Departamentos, provincias, tipos de usuario, módulos, roles, asignaciones, usuarios, contenido público y respaldos |

El dashboard y el menú son la referencia para saber qué módulos están
habilitados para cada rol. Algunas funciones especializadas aparecen como
pantallas completas; otras usan el CRUD genérico.

## 7. Procedimientos recomendados

### Preparar una habitación nueva

1. Confirma que existan la categoría, el piso y los estados necesarios.
2. Añade la habitación con número compatible con el piso, categoría y estado.
3. Verifica que la tarifa corresponda a la categoría.
4. Si debe aparecer en el portal, publica la categoría en **Contenido público**
   y escribe una descripción clara para visitantes.

### Atender una solicitud pública

1. En **Solicitudes web**, filtra pendientes y revisa fechas, categoría,
   número de huéspedes y datos de contacto.
2. Confirma disponibilidad real en el módulo interno; el conteo del portal no
   bloquea inventario.
3. Contacta al huésped para acordar disponibilidad y condiciones.
4. Registra la reserva real desde **Reservas** y usa **Atendida** solo para
   indicar que la solicitud fue revisada. Usa **Rechazada** si no es posible
   atenderla.

### Mantener un turno de caja

1. Antes de cobrar, verifica caja, fondo, turno y conceptos configurados.
2. Asocia cada pago a su recepción cuando corresponda y guarda el número del
   voucher como referencia, no como documento de identidad.
3. Al cierre, cuenta/verifica cada medio y registra cualquier diferencia en
   observaciones; no uses la pre-cuenta como sustituto del pago.
4. Descarga y guarda el reporte de cierre según el procedimiento interno.

### Resolver un error

Registra el módulo, la operación, el mensaje literal, la hora y los pasos para
reproducirlo. Oculta contraseñas, tokens, datos bancarios y documentos antes de
compartir capturas o logs. Para errores de datos, comprueba primero los
catálogos, relaciones y migraciones; no cambies nombres de columnas ni
ejecutes SQL sin respaldo y revisión.

## 8. Instalación y configuración técnica

### Requisitos y ejecución local

Se necesita Node.js/npm, conexión a internet para instalar dependencias y
acceso configurado a Supabase. Desde la raíz del proyecto:

```powershell
npm ci
npm --prefix backend ci
Copy-Item backend\.env.example backend\.env
```

Completa `backend/.env` con los valores reales (no uses los valores de ejemplo)
y crea/configura el `.env` del frontend con:

- `REACT_APP_SUPABASE_URL`
- `REACT_APP_SUPABASE_PUBLISHABLE_KEY`
- `REACT_APP_API_URL=http://localhost:5000/api`

Luego inicia frontend y backend juntos:

```powershell
npm start
```

El frontend abre normalmente en `http://localhost:3000` y la API en
`http://localhost:5000`. La raíz de la API (`http://localhost:5000/`) responde
con un mensaje de salud cuando Express está activo.

Comandos útiles:

```powershell
npm test -- --watchAll=false --runInBand
npm --prefix backend test
npm run build
```

### Variables y despliegue

El frontend necesita `REACT_APP_SUPABASE_URL` y
`REACT_APP_SUPABASE_PUBLISHABLE_KEY` durante la compilación. La variable
`REACT_APP_API_URL` define la base de la API. En producción, si no se
configura, el frontend asume que el servidor que sirve la web también
reenviará `/api` al backend.

En despliegues donde frontend y backend están en dominios distintos (por
ejemplo, frontend estático en Vercel), configura `REACT_APP_API_URL` con la URL
pública del backend terminada en `/api` y vuelve a compilar/desplegar. En el
backend configura `CORS_ORIGINS` con el origen exacto del frontend, como
`https://hotel-sol-ica.vercel.app`.

Variables que solo deben estar en el backend:

- `SUPABASE_SERVICE_ROLE_KEY`: necesaria para ciertas operaciones
  administrativas protegidas.
- `SESSION_SECRET`: secreto aleatorio, largo y estable entre reinicios.
- `FACTILIZA_TOKEN`: necesario para consultas de DNI/RUC si se usa esa
  integración.
- `CORS_ORIGINS` y, si aplica, `TRUST_PROXY_HOPS`.

Nunca publiques claves privadas en el frontend ni compartas archivos `.env`.
La clave publicable de Supabase se envía al navegador; la seguridad de los
datos sigue dependiendo de políticas de acceso correctamente configuradas.

### Migraciones de base de datos

Las migraciones SQL están en `backend/migrations/` y **no se ejecutan
automáticamente**. Revísalas, respalda la base de datos y aplícalas en el
Editor SQL de Supabase conforme al README del proyecto y al esquema real:

- `20261112_usuarios_roles_seguridad.sql`: credenciales privadas, asignación
  única de rol y protecciones de administración.
- `20261204_usuarios_clientes.sql`: cuentas CLIENTE sin empleado.
- `20261205_solicitudes_portal_publico.sql`: bandeja de solicitudes y
  controles de publicación del catálogo.
- `20261206_cuentas_cliente_email.sql`: correo opcional/único para cuentas.
- `20261114_caja_transacciones.sql`: aperturas, cierres y operaciones de caja
  atómicas.
- `20261205_caja_observacion_text.sql`: amplía las observaciones de caja a
  texto para conservar el detalle acumulado del arqueo; se aplica después de
  `20261114_caja_transacciones.sql`. Es necesaria para cierres que concatenan
  las observaciones de apertura, las notas del cierre y el detalle del arqueo.

Para habilitar cuentas públicas, aplica las migraciones de seguridad y
clientes/portal en el orden indicado en [README.md](./README.md). La migración
de caja es necesaria para los flujos de apertura, cierre y pagos que la
utilizan.

### Consideraciones de seguridad de datos

El personal inicia sesión mediante sesiones firmadas por Express; no son
sesiones de Supabase Auth. Algunas consultas del frontend usan la clave
publicable de Supabase. La visibilidad del menú no sustituye las políticas RLS
de la base de datos: el administrador técnico debe revisar las políticas por
tabla y el acceso anónimo antes de poner datos reales en producción.

## 9. Copias de seguridad y protección de datos

**Copias de seguridad** descarga un archivo JSON con los datos exportables de
las tablas, incluidos registros inactivos. Puede contener información personal
y hashes de contraseñas; el campo heredado `usuario.clave` se entrega vacío.
Trata el archivo como información confidencial: guárdalo en una ubicación
protegida, limita quién lo recibe y no lo subas a servicios públicos.

El archivo no incluye la estructura completa de la base de datos ni archivos
guardados fuera de las tablas. Por tanto, no sustituye una estrategia de
respaldo y recuperación de Supabase. Prueba la restauración en un entorno de
pruebas antes de depender del archivo para recuperación.

## 10. Limitaciones y solución de problemas

| Síntoma | Qué revisar |
| --- | --- |
| “No se pudo conectar con el servidor” al iniciar sesión | Que el backend esté activo; que `REACT_APP_API_URL` apunte al host correcto y termine en `/api`; que se haya vuelto a desplegar el frontend; y que `CORS_ORIGINS` permita el dominio publicado. |
| Un huésped no puede entrar al dashboard | Es normal: las cuentas CLIENTE no tienen rol del personal. Debe usar el portal y **Mi cuenta**. |
| Un empleado no ve un módulo | Revisa que la cuenta esté activa, tenga un único rol vigente y que ese rol incluya el módulo. |
| El portal no muestra una habitación o servicio | Revisa que el catálogo esté activo, publicado y tenga tarifa/datos públicos adecuados. |
| Una solicitud web no aparece como reserva | Es el comportamiento previsto. La solicitud debe revisarse y la reserva real debe registrarse desde recepción. |
| No se puede registrar un pago o comprobante | Comprueba que exista un turno de caja abierto y que los conceptos, métodos y recepciones estén configurados. |
| El cierre muestra que no encuentra `cerrar_turno_caja` en el schema cache | Comprueba que `20261114_caja_transacciones.sql` se aplicó en el proyecto Supabase al que se conecta la aplicación; si la función ya existe, recarga el esquema de PostgREST. |
| El cierre muestra `value too long for type character varying(200)` | Aplica `20261205_caja_observacion_text.sql` después de la migración transaccional de caja. Esta amplía `apertura_caja.observacion` a `text` para almacenar el arqueo acumulado. |
| Aparece un error de tabla o columna inexistente | Comprueba si falta una migración o si la base de datos no coincide con el código. Aplica cambios solo después de revisar el SQL y el esquema. |
| La consulta de DNI/RUC no completa el formulario | Comprueba que el número tenga 8 dígitos (DNI) o 11 (RUC), que haya sesión activa, que la API del frontend apunte al backend y que el token Factiliza del backend sea válido. Si frontend y backend están separados, revisa `REACT_APP_API_URL` y `CORS_ORIGINS`; inspecciona el código HTTP y mensaje, sin compartir el documento ni el token. |
| Factiliza muestra “Token con falta de pago” | La API recibió el token y rechazó la consulta por el estado de pago de la cuenta asociada. El titular debe revisar su cuenta y comunicarse con Factiliza usando un canal oficial verificado. Cambiar el código no resuelve este estado. Al cambiar el token local, reinicia el backend; en producción, actualiza la variable del backend y reinicia o redespliega ese servicio. |
| La web instalada abre, pero no carga datos | La PWA solo conserva los recursos estáticos. Verifica conexión a internet, Supabase y disponibilidad del backend. |

Las boletas/facturas generadas por el sistema no son documentos validados ante
SUNAT; las solicitudes públicas no confirman ni apartan habitaciones; el
formulario de contacto no envía correos automáticos; y las cuentas nuevas no
verifican automáticamente la propiedad del correo.

## 11. Mapa técnico del proyecto

- [`src/App.js`](./src/App.js): rutas públicas y protegidas, separación entre
  cuentas de huésped y personal.
- [`src/views/Dashboard.jsx`](./src/views/Dashboard.jsx): menú interno y
  visibilidad por rol.
- [`src/config/entidades.js`](./src/config/entidades.js) y
  [`src/components/CrudModule.jsx`](./src/components/CrudModule.jsx):
  definición y presentación de los CRUD reutilizables.
- `src/services/`: acceso a Supabase y a los endpoints de Express.
- `src/views/`: portal público, cuenta de huésped, dashboard y módulos
  operativos.
- [`backend/server.js`](./backend/server.js): configuración de Express,
  CORS y montaje de rutas.
- `backend/routes/`, `controllers/`, `services/`, `models/` y `middleware/`:
  endpoints, reglas de negocio, consultas y autorización.
- `backend/migrations/`: cambios manuales de esquema y seguridad.
- [`README.md`](./README.md): notas técnicas ampliadas, variables, despliegue,
  seguridad y pruebas.

El Centro de ayuda integrado también contiene un manual breve para el usuario
y otro para el programador. Esta guía amplía ambos con los flujos de huéspedes,
límites operativos y procedimientos de despliegue.
