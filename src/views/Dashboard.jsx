import { lazy, Suspense, useState } from "react";
import { useNavigate } from "react-router-dom";

import HotelLogo from "../components/HotelLogo";
import PwaInstallButton from "../components/PwaInstallButton";

import { ENTIDADES } from "../config/entidades";

import { cerrarSesion as limpiarSesion, obtenerSesion } from "../services/authSession";
import DashboardResumen from "./DashboardResumen";

const CrudModule = lazy(() => import("../components/CrudModule"));
const CheckInOut = lazy(() => import("./CheckInOut"));
const Reservas = lazy(() => import("./Reservas"));
const Pagos = lazy(() => import("./Pagos"));
const Facturacion = lazy(() => import("./Facturacion"));
const Reportes = lazy(() => import("./Reportes"));
const Consumos = lazy(() => import("./Consumos"));
const SolicitudesWeb = lazy(() => import("./SolicitudesWeb"));
const ConfiguracionPortal = lazy(() => import("./ConfiguracionPortal"));
const HistorialTrazabilidad = lazy(() => import("./HistorialTrazabilidad"));
const CentroAyuda = lazy(() => import("./CentroAyuda"));
const Respaldos = lazy(() => import("./Respaldos"));

const MODULO_POR_VISTA = {
    checkinout: "RECEPCION",
    reservas: "RECEPCION",
    reservas_lista: "RECEPCION",
    solicitudes_web: "RECEPCION",
    configuracion_portal: "USUARIOS",
    consumos: "RECEPCION",
    huespedes: "CLIENTES",
    habitaciones: "HABITACIONES",
    servicios: "HABITACIONES",
    pagos: "CAJA",
    apertura_caja: "CAJA",
    movimiento_caja: "CAJA",
    caja: "CAJA",
    concepto_caja: "CAJA",
    tipo_movimiento_caja: "CAJA",
    facturacion: "VENTAS",
    venta: "VENTAS",
    detalle_venta: "VENTAS",
    factura: "VENTAS",
    boleta: "VENTAS",
    reportes: "REPORTES",
    auditoria: "REPORTES",
    empresa: "CLIENTES",
    empleados: "USUARIOS",
    departamento: "USUARIOS",
    provincia: "USUARIOS",
    tipo_usuario: "USUARIOS",
    modulo: "USUARIOS",
    rol: "USUARIOS",
    rol_permiso: "USUARIOS",
    usuario_rol: "USUARIOS",
    usuarios: "USUARIOS",
    respaldos: "USUARIOS"
};

const TEMA_POR_VISTA = {
    checkinout: "operations",
    reservas: "operations",
    reservas_lista: "operations",
    solicitudes_web: "operations",
    consumos: "comfort",
    huespedes: "comfort",
    habitaciones: "comfort",
    servicios: "comfort",
    pagos: "finance",
    apertura_caja: "finance",
    movimiento_caja: "finance",
    caja: "finance",
    concepto_caja: "finance",
    tipo_movimiento_caja: "finance",
    facturacion: "sales",
    venta: "sales",
    detalle_venta: "sales",
    factura: "sales",
    boleta: "sales",
    reportes: "reports",
    auditoria: "reports",
    empleados: "people",
    empresa: "people",
    departamento: "people",
    provincia: "people",
    tipo_usuario: "admin",
    modulo: "admin",
    rol: "admin",
    rol_permiso: "admin",
    usuario_rol: "admin",
    usuarios: "admin",
    configuracion_portal: "admin",
    respaldos: "admin",
    ayuda: "support"
};

const MENU_CATEGORIAS = [
    {
        clave: "finanzas",
        nombre: "Finanzas y caja",
        icono: "bi-cash-coin",
        opciones: [
            { clave: "pagos", nombre: "Pagos y caja", icono: "bi-cash-coin" },
            { clave: "apertura_caja", nombre: "Aperturas de caja", icono: "bi-box-arrow-in-right" },
            { clave: "movimiento_caja", nombre: "Movimientos de caja", icono: "bi-arrow-left-right" },
            { clave: "caja", nombre: "Cajas", icono: "bi-cash-stack" },
            { clave: "concepto_caja", nombre: "Conceptos de caja", icono: "bi-tags" },
            { clave: "tipo_movimiento_caja", nombre: "Tipos de movimiento", icono: "bi-arrow-left-right" },
        ],
    },
    {
        clave: "habitaciones",
        nombre: "Habitaciones y servicios",
        icono: "bi-building",
        opciones: [
            { clave: "habitaciones", nombre: "Habitaciones", icono: "bi-door-open" },
            { clave: "servicios", nombre: "Servicios", icono: "bi-cup-hot" },
        ],
    },
    {
        clave: "principal",
        nombre: "Recepción y reservas",
        icono: "bi-calendar-check",
        opciones: [
            { clave: "checkinout", nombre: "Check-in / Check-out", icono: "bi-door-open" },
            { clave: "reservas", nombre: "Reservas", icono: "bi-calendar-check" },
            { clave: "solicitudes_web", nombre: "Solicitudes web", icono: "bi-inbox" },
            { clave: "consumos", nombre: "Registro de consumo", icono: "bi-bag-plus" },
            { clave: "reservas_lista", nombre: "Historial de reservas", icono: "bi-list-ul" },
            { clave: "huespedes", nombre: "Huéspedes", icono: "bi-people" },
        ],
    },
    {
        clave: "facturacion",
        nombre: "Ventas y comprobantes",
        icono: "bi-receipt",
        opciones: [
            { clave: "facturacion", nombre: "Facturación", icono: "bi-receipt" },
            { clave: "venta", nombre: "Ventas", icono: "bi-bag-check" },
            { clave: "detalle_venta", nombre: "Detalle de ventas", icono: "bi-list-check" },
            { clave: "factura", nombre: "Facturas", icono: "bi-file-earmark-text" },
            { clave: "boleta", nombre: "Boletas", icono: "bi-receipt" },
        ],
    },
    {
        clave: "reportes",
        nombre: "Reportes y auditoría",
        icono: "bi-bar-chart",
        opciones: [
            { clave: "reportes", nombre: "Reportes", icono: "bi-bar-chart" },
            { clave: "auditoria", nombre: "Historial y trazabilidad", icono: "bi-clock-history" },
        ],
    },
    {
        clave: "organizacion",
        nombre: "Personal y organización",
        icono: "bi-people",
        opciones: [
            { clave: "empleados", nombre: "Empleados", icono: "bi-person-badge" },
            { clave: "empresa", nombre: "Empresas", icono: "bi-building" },
        ],
    },
    {
        clave: "administracion",
        nombre: "Administración del sistema",
        icono: "bi-gear",
        opciones: [
            { clave: "departamento", nombre: "Departamentos", icono: "bi-geo-alt" },
            { clave: "provincia", nombre: "Provincias", icono: "bi-map" },
            { clave: "tipo_usuario", nombre: "Tipos de usuario", icono: "bi-person-vcard" },
            { clave: "modulo", nombre: "Módulos", icono: "bi-grid" },
            { clave: "rol", nombre: "Roles", icono: "bi-shield-lock" },
            { clave: "rol_permiso", nombre: "Permisos por rol", icono: "bi-key" },
            { clave: "usuario_rol", nombre: "Roles de usuarios", icono: "bi-person-check" },
            { clave: "usuarios", nombre: "Usuarios", icono: "bi-person-gear" },
            { clave: "configuracion_portal", nombre: "Contenido público", icono: "bi-globe2" },
            { clave: "respaldos", nombre: "Copias de seguridad", icono: "bi-database-down" },
        ],
    },
];

const Dashboard = () => {

    const navigate = useNavigate();

    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [perfilAbierto, setPerfilAbierto] = useState(false);
    const [categoriasAbiertas, setCategoriasAbiertas] = useState({
        principal: true,
    });

    const sesion = obtenerSesion();
    const usuario = sesion?.usuario || null;
    const normalizarPermiso = (valor) => String(valor || "").trim().toUpperCase();
    const modulosPermitidos = new Set(
        (sesion?.modulos || []).map(normalizarPermiso)
    );
    const rolesUsuario = new Set(
        (sesion?.roles || []).map(normalizarPermiso)
    );
    const puedeAcceder = (clave) => {
        const modulo = MODULO_POR_VISTA[clave];
        if (clave === "usuarios" || clave === "respaldos" || clave === "configuracion_portal") {
            return rolesUsuario.has("ADMINISTRADOR");
        }
        if (!modulo || !modulosPermitidos.has(modulo)) {
            return false;
        }

        return modulo !== "USUARIOS" || rolesUsuario.has("ADMINISTRADOR");
    };

    // Vista actual: "dashboard" o la clave de un CRUD (ver config/entidades.js)
    const [vista, setVista] = useState("dashboard");

    const abrirVista = (clave) => {
        if (clave !== "dashboard" && clave !== "ayuda" && !puedeAcceder(clave)) {
            return;
        }

        setVista(clave);
        setSidebarOpen(false);

        const categoria = MENU_CATEGORIAS.find((grupo) =>
            grupo.opciones.some((opcion) => opcion.clave === clave)
        );
        if (categoria) {
            setCategoriasAbiertas((abiertas) => ({
                ...abiertas,
                [categoria.clave]: true,
            }));
        }
    };

    const claseItem = (clave) =>
        vista === clave
            ? "sidebar-item sidebar-item-active"
            : "sidebar-item";


    // Si no existe sesión, volver al Login
    if (!usuario) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-100">

                <div className="text-center">

                    <i className="bi bi-shield-lock text-5xl text-blue-800"></i>

                    <h2 className="mt-4 text-xl font-semibold text-slate-800">
                       <span>
                           Sesión no encontrada
                       </span>
                    </h2>

                    <p className="mt-2 text-sm text-gray-500">
                       <span>
                           Debes iniciar sesión para acceder al sistema.
                       </span>
                    </p>

                    <button
                        onClick={() => navigate("/login")}
                        className="mt-5 rounded-xl bg-blue-800 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-900"
                    >
                       <span>
                           Ir al inicio de sesión
                       </span>
                    </button>

                </div>

            </div>
        );
    }


    const cerrarSesion = () => {

        limpiarSesion();

        navigate("/login", {
            replace: true
        });
    };


    const modulos = [
        {
            clave: "reservas",
            nombre: "Reservas",
            icono: "bi-calendar-check",
            descripcion: "Gestiona las reservas y recepciones del hotel.",
            color: "blue"
        },
        {
            clave: "huespedes",
            nombre: "Huéspedes",
            icono: "bi-people",
            descripcion: "Administra la información de los huéspedes.",
            color: "emerald"
        },
        {
            clave: "habitaciones",
            nombre: "Habitaciones",
            icono: "bi-door-open",
            descripcion: "Consulta y administra las habitaciones.",
            color: "amber"
        },
        {
            clave: "empleados",
            nombre: "Empleados",
            icono: "bi-person-badge",
            descripcion: "Gestiona el personal, cargos y contratos.",
            color: "indigo"
        },
        {
            clave: "servicios",
            nombre: "Servicios",
            icono: "bi-cup-hot",
            descripcion: "Administra productos y servicios adicionales.",
            color: "green"
        },
        {
            clave: "facturacion",
            nombre: "Facturación",
            icono: "bi-receipt",
            descripcion: "Gestiona documentos y pagos.",
            color: "cyan"
        }
    ];


    return (

        <div className="dashboard-app min-h-screen">


            {/* =========================================
                SIDEBAR
            ========================================== */}

            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-30 bg-black/40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                ></div>
            )}


            <aside
                className={`
                    fixed
                    left-0
                    top-0
                    z-40
                    flex
                    h-screen
                    w-72
                    flex-col
                    dashboard-sidebar
                    text-white
                    transition-transform
                    duration-300
                    lg:translate-x-0
                    ${sidebarOpen
                        ? "translate-x-0"
                        : "-translate-x-full"
                    }
                `}
            >

                {/* Logo */}

                <div className="border-b border-white/10 p-6">

                    <HotelLogo light />

                </div>


                {/* Menú */}

                <div className="flex-1 overflow-y-auto px-4 py-6">

                    <nav aria-label="Menú lateral" className="space-y-2">
                        <button
                            type="button"
                            onClick={() => abrirVista("dashboard")}
                            className={claseItem("dashboard")}
                            aria-current={vista === "dashboard" ? "page" : undefined}
                        >
                            <i className="bi bi-grid-1x2-fill" aria-hidden="true"></i>
                            <span>Dashboard</span>
                        </button>

                        {MENU_CATEGORIAS.map((categoria) => {
                            const opcionesPermitidas = categoria.opciones.filter(
                                (opcion) => puedeAcceder(opcion.clave)
                            );
                            if (opcionesPermitidas.length === 0) {
                                return null;
                            }

                            const abierta = Boolean(categoriasAbiertas[categoria.clave]);
                            const contenidoId = `menu-${categoria.clave}`;

                            return (
                                <section key={categoria.clave} className="pt-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setCategoriasAbiertas((abiertasActuales) => ({
                                                ...abiertasActuales,
                                                [categoria.clave]: !abierta,
                                            }))
                                        }
                                        className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400 transition hover:bg-white/5 hover:text-white"
                                        aria-expanded={abierta}
                                        aria-controls={contenidoId}
                                    >
                                        <i className={`bi ${categoria.icono}`} aria-hidden="true"></i>
                                        <span className="flex-1">{categoria.nombre}</span>
                                        <i
                                            className={`bi bi-chevron-down transition-transform duration-200 ${
                                                abierta ? "rotate-180" : ""
                                            }`}
                                            aria-hidden="true"
                                        ></i>
                                    </button>

                                    {abierta && (
                                        <nav
                                            id={contenidoId}
                                            aria-label={categoria.nombre}
                                            className="ml-3 mt-1 space-y-1 border-l border-white/10 pl-2"
                                        >
                                            {opcionesPermitidas.map((opcion) => (
                                                <button
                                                    key={opcion.clave}
                                                    type="button"
                                                    onClick={() => abrirVista(opcion.clave)}
                                                    className={claseItem(opcion.clave)}
                                                    aria-current={
                                                        vista === opcion.clave ? "page" : undefined
                                                    }
                                                >
                                                    <i
                                                        className={`bi ${opcion.icono}`}
                                                        aria-hidden="true"
                                                    ></i>
                                                    <span>{opcion.nombre}</span>
                                                </button>
                                            ))}
                                        </nav>
                                    )}
                                </section>
                            );
                        })}

                    </nav>

                </div>


                {/* Cerrar sesión */}

                <div className="border-t border-white/10 p-4">

                    <button
                        type="button"
                        onClick={() => abrirVista("ayuda")}
                        className={`${claseItem("ayuda")} mb-2 w-full`}
                        aria-current={vista === "ayuda" ? "page" : undefined}
                    >
                        <i className="bi bi-question-circle" aria-hidden="true"></i>
                        <span>Ayuda</span>
                    </button>

                    <button
                        onClick={cerrarSesion}
                        className="
                            flex
                            w-full
                            items-center
                            gap-3
                            rounded-xl
                            px-4
                            py-3
                            text-sm
                            text-slate-300
                            transition
                            hover:bg-red-500/10
                            hover:text-red-400
                        "
                    >

                        <i className="bi bi-box-arrow-left"></i>

                      <span>
                          Cerrar sesión
                      </span>
                    </button>

                </div>

            </aside>



            {/* =========================================
                CONTENIDO PRINCIPAL
            ========================================== */}

            <div className="lg:ml-72">


                {/* NAVBAR */}

                <header className="dashboard-topbar sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-200 px-5 backdrop-blur sm:px-8">

                    <div className="flex items-center gap-4">

                        <button
                            onClick={() =>
                                setSidebarOpen(true)
                            }
                            className="flex h-10 w-10 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 lg:hidden"
                        >
                            <i className="bi bi-list text-2xl" aria-hidden="true"></i>
                            <span className="sr-only">Abrir menú</span>
                        </button>


                        <div>

                            <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
                               <span>
                                   Sistema de Gestión Hotelera
                               </span>
                            </p>

                            <h1 className="font-['Playfair_Display'] text-xl font-bold text-slate-900 sm:text-2xl">
                               <span>
                                   Hotel Sol Ica
                               </span>
                            </h1>

                        </div>

                    </div>


                    <div className="relative flex items-center gap-3">

                        <PwaInstallButton />

                        <button
                            className="
                                hidden
                                h-10
                                w-10
                                items-center
                                justify-center
                                rounded-xl
                                text-gray-500
                                hover:bg-gray-100
                                sm:flex
                            "
                            title="Notificaciones"
                        >

                            <i className="bi bi-bell"></i>

                        </button>


                        <div className="hidden h-8 w-px bg-gray-200 sm:block"></div>


                        <button
                            type="button"
                            onClick={() => setPerfilAbierto((abierto) => !abierto)}
                            className="flex items-center gap-3 rounded-xl p-1 text-left transition hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-700"
                            aria-label="Identificación de usuario"
                            aria-expanded={perfilAbierto}
                            aria-controls="identificacion-usuario"
                        >
                            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-800">
                                <i className="bi bi-person-fill" aria-hidden="true"></i>
                            </span>
                            <span className="hidden sm:block">
                                <span className="block text-sm font-semibold text-slate-800">
                                    {usuario.logeo}
                                </span>
                                <span className="block text-xs text-gray-400">
                                    Mi cuenta
                                </span>
                            </span>
                        </button>

                        {perfilAbierto && (
                            <section
                                id="identificacion-usuario"
                                aria-label="Identificación del usuario"
                                className="absolute right-0 top-full z-30 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-5 text-sm shadow-xl"
                            >
                                <div className="mb-4 flex items-center gap-3">
                                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-blue-800">
                                        <i className="bi bi-person-fill text-lg" aria-hidden="true"></i>
                                    </span>
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold text-slate-900">
                                            {usuario.logeo}
                                        </p>
                                        <p className="text-xs text-slate-500">Identificación de usuario</p>
                                    </div>
                                </div>

                                <div className="space-y-3 border-t border-slate-100 pt-3">
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                            Roles
                                        </p>
                                        <p className="mt-1 text-slate-800">
                                            {sesion.roles?.length
                                                ? sesion.roles.join(", ")
                                                : "Sin rol asignado"}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                                            Módulos habilitados
                                        </p>
                                        <p className="mt-1 break-words text-slate-800">
                                            {sesion.modulos?.length
                                                ? sesion.modulos.join(", ")
                                                : "Sin módulos asignados"}
                                        </p>
                                    </div>
                                </div>
                            </section>
                        )}

                    </div>

                </header>



                {/* CONTENIDO */}

                <main
                    className="dashboard-workspace p-5 sm:p-8"
                    data-theme={TEMA_POR_VISTA[vista] || "operations"}
                >

                    <Suspense
                        fallback={
                            <p role="status" className="text-sm text-slate-600">
                                Cargando módulo...
                            </p>
                        }
                    >
                    {vista === "ayuda" && <CentroAyuda />}

                    {vista === "checkinout" && puedeAcceder(vista) && <CheckInOut />}

                    {vista === "reservas" && puedeAcceder(vista) && <Reservas onVerReservas={() => abrirVista("reservas_lista")} />}

                    {vista === "solicitudes_web" && puedeAcceder(vista) && (
                        <SolicitudesWeb onIrAReservas={() => abrirVista("reservas")} />
                    )}

                    {vista === "configuracion_portal" && puedeAcceder(vista) && <ConfiguracionPortal />}

                    {vista === "consumos" && puedeAcceder(vista) && <Consumos />}

                    {vista === "pagos" && puedeAcceder(vista) && <Pagos />}

                    {vista === "facturacion" && puedeAcceder(vista) && <Facturacion />}

                    {vista === "reportes" && puedeAcceder(vista) && <Reportes />}

                    {vista === "auditoria" && puedeAcceder(vista) && <HistorialTrazabilidad />}

                    {vista === "respaldos" && puedeAcceder(vista) && <Respaldos />}

                    {vista !== "dashboard" && vista !== "auditoria" && puedeAcceder(vista) && ENTIDADES[vista] && (
                        <CrudModule
                            key={vista}
                            entidadKey={vista}
                            onCurrentUserDeleted={() => {
                                limpiarSesion();
                                navigate("/login", { replace: true });
                            }}
                        />
                    )}

                    {vista === "reservas_lista" && puedeAcceder(vista) && (
                        <CrudModule key="reservas" entidadKey="reservas" />
                    )}

                    {vista === "dashboard" && (
                    <>


                    {/* HERO */}

                    <section
                        className="dashboard-hero p-7 sm:p-10"
                    >

                        {/* Decoraciones */}

                        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl"></div>

                        <div className="absolute -bottom-24 right-40 h-64 w-64 rounded-full bg-hotel-gold/10 blur-3xl"></div>
                        <div className="dashboard-hero-art" aria-hidden="true">
                            <span className="dashboard-hero-sun"></span>
                            <span className="dashboard-hero-dune dashboard-hero-dune-back"></span>
                            <span className="dashboard-hero-dune dashboard-hero-dune-front"></span>
                        </div>


                        <div className="relative z-10 max-w-3xl">

                            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-medium text-blue-100">

                                <i className="bi bi-speedometer2 text-hotel-gold"></i>

                              <span>
                                  Resumen operativo
                              </span>
                            </div>


                            <h2 className="font-['Playfair_Display'] text-3xl font-bold leading-tight text-white sm:text-4xl lg:text-5xl">
                                Controla la operación
                                <span className="block text-hotel-gold">
                                    de tu hotel
                                </span>
                            </h2>


                            <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">

                              <span>
                                  Revisa los indicadores del hotel y accede rápidamente a reservas y habitaciones desde este panel.
                              </span>
                            </p>


                            <div className="mt-7 flex flex-wrap gap-3">

                                <button
                                    onClick={() => abrirVista("reservas")}
                                    className="
                                        rounded-xl
                                        bg-hotel-gold
                                        px-5
                                        py-3
                                        text-sm
                                        font-semibold
                                        text-slate-950
                                        transition
                                        hover:-translate-y-0.5
                                        hover:bg-yellow-400
                                    "
                                >

                                    <i className="bi bi-calendar-plus mr-2"></i>

                                  <span>
                                      Nueva reserva
                                  </span>
                                </button>


                                <button
                                    onClick={() => abrirVista("habitaciones")}
                                    className="
                                        rounded-xl
                                        border
                                        border-white/20
                                        bg-white/10
                                        px-5
                                        py-3
                                        text-sm
                                        font-medium
                                        text-white
                                        backdrop-blur
                                        transition
                                        hover:bg-white/20
                                    "
                                >

                                    <i className="bi bi-bar-chart mr-2"></i>

                                  <span>
                                      Ver habitaciones
                                  </span>
                                </button>

                            </div>

                        </div>

                    </section>



                    {/* INDICADORES */}

                    <DashboardResumen />





                    {/* MÓDULOS */}

                    <section className="mt-10">

                        <div className="mb-5">

                            <h2 className="text-lg font-bold text-slate-900">
                               <span>
                                   Módulos principales
                               </span>
                            </h2>

                            <p className="text-sm text-gray-500">
                               <span>
                                   Accede rápidamente a las áreas del sistema.
                               </span>
                            </p>

                        </div>


                        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

                            {modulos.filter((modulo) => puedeAcceder(modulo.clave)).map((modulo) => (

                                <button
                                    key={modulo.nombre}
                                    onClick={() => modulo.clave && abrirVista(modulo.clave)}
                                    className="module-card text-left"
                                    data-color={modulo.color}
                                >

                                    <div className="flex items-start justify-between">

                                        <div className="module-icon">

                                            <i
                                                className={`bi ${modulo.icono}`}
                                            ></i>

                                        </div>


                                        <i
                                            className="
                                                bi
                                                bi-arrow-up-right
                                                module-arrow
                                            "
                                        ></i>

                                    </div>


                                    <h3 className="mt-5 font-semibold text-slate-900">
                                        <span>
                                            {modulo.nombre}
                                        </span>
                                    </h3>


                                    <p className="mt-2 text-sm leading-6 text-gray-500">
                                        <span>
                                            {modulo.descripcion}
                                        </span>
                                    </p>

                                </button>

                            ))}

                            {modulosPermitidos.size === 0 &&
                                !rolesUsuario.has("ADMINISTRADOR") && (
                                <p className="text-sm text-slate-500">
                                    Tu usuario no tiene módulos habilitados. Solicita acceso al administrador.
                                </p>
                            )}

                        </div>

                    </section>



                    {/* ACTIVIDAD */}

                    <section className="mt-10 grid gap-6 xl:grid-cols-1">


                        {/* TARJETA USUARIO */}

                        <div className="rounded-2xl bg-gradient-to-br from-blue-900 to-slate-950 p-6 text-white shadow-lg">

                            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10">

                                <i className="bi bi-person-check text-xl"></i>

                            </div>


                            <h2 className="mt-6 font-['Playfair_Display'] text-2xl font-bold">
                               <span>
                                   Sesión activa
                               </span>
                            </h2>


                            <p className="mt-2 text-sm leading-6 text-slate-300">
                               <span>
                                   Actualmente estás conectado al
                                   sistema como:
                               </span>
                            </p>


                            <div className="mt-5 rounded-xl border border-white/10 bg-white/5 p-4">

                                <p className="text-lg font-semibold">
                                    <span>
                                        {usuario.logeo}
                                    </span>
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                   <span>
                                       ID de usuario:
                                   </span> 
                                   <span>
                                       {usuario.id_usuario}
                                   </span>
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                   <span>
                                       Tipo de usuario:
                                   </span> 
                                   <span>
                                       {usuario.id_tipousuario}
                                   </span>
                                </p>

                            </div>


                            <button
                                onClick={cerrarSesion}
                                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-medium transition hover:bg-white/20"
                            >

                                <i className="bi bi-box-arrow-left"></i>

                              <span>
                                  Cerrar sesión
                              </span>
                            </button>

                        </div>

                    </section>

                    </>
                    )}
                    </Suspense>

                </main>

            </div>

        </div>
    );
};

export default Dashboard;