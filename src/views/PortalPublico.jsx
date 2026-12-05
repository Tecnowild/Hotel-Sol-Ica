import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import HotelLogo from "../components/HotelLogo";
import { obtenerSesion } from "../services/authSession";
import {
    guardarBorradorReserva,
    guardarConsultaContacto,
    obtenerCatalogoPublico,
    obtenerDisponibilidadPublica
} from "../services/portalPublicoService";

const fechaLocal = (fecha) => {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");
    return `${anio}-${mes}-${dia}`;
};

const sumarDias = (fecha, cantidad) => {
    const resultado = new Date(fecha);
    resultado.setDate(resultado.getDate() + cantidad);
    return fechaLocal(resultado);
};

const HOY = fechaLocal(new Date());
const PRECIO = new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    maximumFractionDigits: 2
});

const PortalPublico = () => {
    const navigate = useNavigate();
    const sesion = obtenerSesion();
    const esCliente = typeof sesion?.usuario?.es_cliente === "boolean"
        ? sesion.usuario.es_cliente
        : Boolean(sesion?.usuario?.id_cliente);
    const cuentaCliente = esCliente && !sesion.roles?.length;
    const [catalogo, setCatalogo] = useState({ habitaciones: [], servicios: [] });
    const [categoriaServicio, setCategoriaServicio] = useState("TODOS");
    const [busquedaServicio, setBusquedaServicio] = useState("");
    const [mostrarTodosServicios, setMostrarTodosServicios] = useState(false);
    const [cargando, setCargando] = useState(true);
    const [errorCatalogo, setErrorCatalogo] = useState("");
    const [fechas, setFechas] = useState({
        f_entrada: HOY,
        f_salida: sumarDias(new Date(), 1)
    });
    const [disponibilidad, setDisponibilidad] = useState(null);
    const [consultando, setConsultando] = useState(false);
    const [errorDisponibilidad, setErrorDisponibilidad] = useState("");
    const [contacto, setContacto] = useState({
        nombre: "",
        email: "",
        telefono: "",
        mensaje: ""
    });
    const [enviandoContacto, setEnviandoContacto] = useState(false);
    const [estadoContacto, setEstadoContacto] = useState({ error: "", exito: "" });

    useEffect(() => {
        let activa = true;
        obtenerCatalogoPublico()
            .then((datos) => {
                if (activa) setCatalogo(datos);
            })
            .catch((errorCarga) => {
                if (activa) setErrorCatalogo(errorCarga.message);
            })
            .finally(() => {
                if (activa) setCargando(false);
            });
        return () => {
            activa = false;
        };
    }, []);

    const disponibilidadPorCategoria = useMemo(
        () => new Map((disponibilidad || []).map((fila) => [
            String(fila.id_categoria),
            fila.disponibles
        ])),
        [disponibilidad]
    );
    const categoriasServicios = useMemo(
        () => [...new Set(catalogo.servicios.map((servicio) => servicio.categoria).filter(Boolean))],
        [catalogo.servicios]
    );
    const serviciosFiltrados = useMemo(() => {
        const termino = busquedaServicio.trim().toLocaleLowerCase("es");
        return catalogo.servicios.filter((servicio) => {
            const coincideCategoria = categoriaServicio === "TODOS"
                || servicio.categoria === categoriaServicio;
            const coincideTexto = !termino
                || `${servicio.nombre} ${servicio.detalle} ${servicio.categoria}`
                    .toLocaleLowerCase("es")
                    .includes(termino);
            return coincideCategoria && coincideTexto;
        });
    }, [busquedaServicio, categoriaServicio, catalogo.servicios]);

    const cambiarFecha = (event) => {
        const { name, value } = event.target;
        setFechas((actuales) => ({ ...actuales, [name]: value }));
        setDisponibilidad(null);
        setErrorDisponibilidad("");
    };

    const consultarDisponibilidad = async (event) => {
        event.preventDefault();
        setConsultando(true);
        setErrorDisponibilidad("");
        try {
            setDisponibilidad(await obtenerDisponibilidadPublica(
                fechas.f_entrada,
                fechas.f_salida
            ));
        } catch (error) {
            setDisponibilidad(null);
            setErrorDisponibilidad(error.message);
        } finally {
            setConsultando(false);
        }
    };

    const solicitarReserva = (habitacion) => {
        guardarBorradorReserva({
            id_categoria: habitacion.id_categoria,
            categoria: habitacion.nombre,
            f_entrada: fechas.f_entrada,
            f_salida: fechas.f_salida,
            cantidad_huespedes: 1,
            mensaje: ""
        });
        navigate(cuentaCliente ? "/mi-cuenta" : "/login");
    };

    const cambiarContacto = (event) => {
        const { name, value } = event.target;
        setContacto((actual) => ({ ...actual, [name]: value }));
        setEstadoContacto({ error: "", exito: "" });
    };

    const enviarContacto = async (event) => {
        event.preventDefault();
        setEnviandoContacto(true);
        setEstadoContacto({ error: "", exito: "" });
        try {
            await guardarConsultaContacto(contacto);
            setContacto({ nombre: "", email: "", telefono: "", mensaje: "" });
            setEstadoContacto({
                error: "",
                exito: "Recibimos tu mensaje. El equipo del hotel lo revisará."
            });
        } catch (error) {
            setEstadoContacto({ error: error.message, exito: "" });
        } finally {
            setEnviandoContacto(false);
        }
    };

    const inputClass = "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100";

    return (
        <main className="min-h-screen bg-white text-slate-900">
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-3 sm:px-8">
                    <a href="#inicio" aria-label="Hotel Sol Ica, inicio">
                        <HotelLogo />
                    </a>
                    <nav aria-label="Navegación pública" className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
                        <a href="#habitaciones" className="hover:text-blue-800">Habitaciones</a>
                        <a href="#servicios" className="hover:text-blue-800">Servicios</a>
                        <a href="#contacto" className="hover:text-blue-800">Contacto</a>
                    </nav>
                    {cuentaCliente ? (
                        <Link to="/mi-cuenta" className="rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-950">
                            Mi cuenta
                        </Link>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link to="/login" className="rounded-lg px-3 py-2.5 text-sm font-semibold text-blue-900 hover:bg-blue-50">
                                Iniciar sesión
                            </Link>
                            <Link to="/registro" className="hidden rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-950 sm:inline-flex">
                                Crear cuenta
                            </Link>
                        </div>
                    )}
                </div>
            </header>

            <section id="inicio" className="portal-hero relative overflow-hidden bg-slate-950">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_rgba(201,165,94,0.28),_transparent_55%)]" />
                <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.2fr_0.8fr]">
                    <div className="max-w-3xl">
                        <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-amber-200">
                            <i className="bi bi-sun" aria-hidden="true" />
                            Hotel Sol Ica
                        </p>
                        <h1 className="font-['Playfair_Display'] text-4xl font-bold leading-tight text-white sm:text-6xl">
                            Tu próxima estadía en Ica comienza aquí.
                        </h1>
                        <p className="mt-6 max-w-2xl text-base leading-7 text-slate-300 sm:text-lg">
                            Explora nuestras habitaciones, consulta disponibilidad y envía tu solicitud directamente al hotel.
                        </p>
                        <div className="mt-9 flex flex-wrap gap-3">
                            <a href="#habitaciones" className="rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-amber-300">
                                Ver habitaciones
                            </a>
                            <a href="#contacto" className="rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
                                Contactar al hotel
                            </a>
                        </div>
                    </div>
                    <div className="portal-hero-art mx-auto h-64 w-full max-w-md sm:h-80">
                        <div aria-hidden="true">
                            <span className="portal-art-sun"></span>
                            <span className="portal-art-dune portal-art-dune-back"></span>
                            <span className="portal-art-dune portal-art-dune-front"></span>
                        </div>
                        <div className="relative z-10 mb-7 max-w-xs px-5 text-center">
                            <p className="font-['Playfair_Display'] text-2xl font-semibold text-white">Descanso y hospitalidad</p>
                            <p className="mt-2 text-sm text-white/75">Información y solicitudes atendidas por nuestro equipo.</p>
                            <p className="portal-art-label">Ica · Perú</p>
                        </div>
                    </div>
                </div>
            </section>

            <section id="habitaciones" className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Alojamiento</p>
                        <h2 className="mt-2 font-['Playfair_Display'] text-3xl font-bold sm:text-4xl">Habitaciones</h2>
                        <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                            Consulta las categorías y tarifas registradas por el hotel. La solicitud queda pendiente hasta que el equipo confirme la reserva.
                        </p>
                    </div>
                </div>

                <form onSubmit={consultarDisponibilidad} className="mt-8 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <label className="text-sm font-semibold text-slate-700">
                        Entrada
                        <input type="date" name="f_entrada" value={fechas.f_entrada} min={HOY} onChange={cambiarFecha} required className={inputClass} />
                    </label>
                    <label className="text-sm font-semibold text-slate-700">
                        Salida
                        <input type="date" name="f_salida" value={fechas.f_salida} min={fechas.f_entrada || HOY} onChange={cambiarFecha} required className={inputClass} />
                    </label>
                    <button type="submit" disabled={consultando} className="rounded-lg bg-blue-900 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-950 disabled:opacity-60">
                        {consultando ? "Consultando..." : "Consultar disponibilidad"}
                    </button>
                </form>

                {errorDisponibilidad && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{errorDisponibilidad}</p>}
                {disponibilidad && (
                    <p role="status" className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                        Disponibilidad consultada para las fechas indicadas. La asignación y tarifa final serán confirmadas por el hotel.
                    </p>
                )}
                {errorCatalogo && <p role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{errorCatalogo}</p>}
                {cargando ? (
                    <p role="status" className="mt-8 text-sm text-slate-500">Cargando habitaciones...</p>
                ) : catalogo.habitaciones.length === 0 && !errorCatalogo ? (
                    <p className="mt-8 rounded-xl bg-slate-50 p-6 text-sm text-slate-600">No hay habitaciones publicadas en este momento.</p>
                ) : (
                    <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                        {catalogo.habitaciones.map((habitacion) => {
                            const disponibles = disponibilidad
                                ? disponibilidadPorCategoria.get(String(habitacion.id_categoria)) || 0
                                : null;
                            return (
                                <article key={habitacion.id_categoria} className="portal-room-card flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                                        <i className="bi bi-door-open text-2xl" aria-hidden="true" />
                                    </div>
                                    <h3 className="mt-5 font-['Playfair_Display'] text-2xl font-bold">{habitacion.nombre}</h3>
                                    {habitacion.descripcion_portal && (
                                        <p className="mt-2 text-sm leading-6 text-slate-600">
                                            {habitacion.descripcion_portal}
                                        </p>
                                    )}
                                    <p className="mt-2 text-sm text-slate-500">
                                        {habitacion.cantidad_habitaciones} habitación(es) registradas
                                    </p>
                                    <div className="mt-auto border-t border-slate-100 pt-5">
                                        <p className="text-xs text-slate-500">Tarifa desde por noche</p>
                                        <p className="mt-1 text-xl font-bold text-blue-950">
                                            {habitacion.precio == null ? "Consultar tarifa" : PRECIO.format(habitacion.precio)}
                                        </p>
                                        {disponibles !== null && (
                                            <p className={`mt-2 text-sm font-semibold ${disponibles > 0 ? "text-emerald-700" : "text-slate-500"}`}>
                                                {disponibles > 0 ? `${disponibles} disponible(s) para estas fechas` : "Sin disponibilidad para estas fechas"}
                                            </p>
                                        )}
                                        <button
                                            type="button"
                                            disabled={disponibles === 0}
                                            onClick={() => solicitarReserva(habitacion)}
                                            className="mt-4 w-full rounded-lg bg-blue-900 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-950 disabled:cursor-not-allowed disabled:bg-slate-300"
                                        >
                                            {disponibles === 0 ? "No disponible" : "Solicitar habitación"}
                                        </button>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
                <p className="mt-5 text-xs leading-5 text-slate-500">
                    La consulta no bloquea habitaciones ni confirma una reserva. El equipo verificará disponibilidad al revisar la solicitud.
                </p>
            </section>

            <section id="servicios" className="bg-slate-50">
                <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-20">
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Para tu estadía</p>
                    <h2 className="mt-2 font-['Playfair_Display'] text-3xl font-bold sm:text-4xl">Servicios y adicionales</h2>
                    <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                        Consulta los adicionales registrados por el hotel. Su disponibilidad se confirma durante la atención.
                    </p>
                    {catalogo.servicios.length > 0 ? (
                        <>
                            <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_1fr]">
                                <label className="text-sm font-semibold text-slate-700">
                                    Buscar adicional
                                    <input
                                        type="search"
                                        value={busquedaServicio}
                                        onChange={(event) => {
                                            setBusquedaServicio(event.target.value);
                                            setMostrarTodosServicios(false);
                                        }}
                                        placeholder="Nombre o descripción"
                                        className={inputClass}
                                    />
                                </label>
                                <label className="text-sm font-semibold text-slate-700">
                                    Categoría
                                    <select
                                        value={categoriaServicio}
                                        onChange={(event) => {
                                            setCategoriaServicio(event.target.value);
                                            setMostrarTodosServicios(false);
                                        }}
                                        className={inputClass}
                                    >
                                        <option value="TODOS">Todas las categorías</option>
                                        {categoriasServicios.map((categoria) => (
                                            <option key={categoria} value={categoria}>{categoria}</option>
                                        ))}
                                    </select>
                                </label>
                            </div>
                            <p className="mt-4 text-xs text-slate-500">
                                {serviciosFiltrados.length} adicional(es) disponibles en el catálogo.
                            </p>
                            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {serviciosFiltrados.slice(0, mostrarTodosServicios ? undefined : 12).map((servicio) => (
                                <article key={servicio.id_producto} className="portal-service-card rounded-xl border border-slate-200 bg-white p-5">
                                    <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">{servicio.categoria || "Adicional"}</p>
                                    <h3 className="mt-2 font-semibold text-slate-900">{servicio.nombre}</h3>
                                    {servicio.detalle && <p className="mt-2 text-sm leading-6 text-slate-600">{servicio.detalle}</p>}
                                    <p className="mt-4 font-bold text-blue-950">{PRECIO.format(servicio.precio)}</p>
                                </article>
                            ))}
                            </div>
                            {serviciosFiltrados.length > 12 && (
                                <button
                                    type="button"
                                    onClick={() => setMostrarTodosServicios((actual) => !actual)}
                                    className="mt-5 rounded-lg border border-blue-900 px-4 py-2.5 text-sm font-semibold text-blue-900 hover:bg-blue-50"
                                >
                                    {mostrarTodosServicios ? "Mostrar menos" : "Ver todos"}
                                </button>
                            )}
                        </>
                    ) : !cargando && !errorCatalogo ? (
                        <p className="mt-6 text-sm text-slate-500">Consulta los servicios adicionales al contactar al hotel.</p>
                    ) : null}
                </div>
            </section>

            <section id="contacto" className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.8fr_1.2fr]">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Estamos para ayudarte</p>
                    <h2 className="mt-2 font-['Playfair_Display'] text-3xl font-bold sm:text-4xl">Contacta al hotel</h2>
                    <p className="mt-4 text-sm leading-6 text-slate-600">
                        Envíanos una consulta y el personal del hotel podrá revisarla desde el sistema. Incluye un correo válido para que puedan responderte.
                    </p>
                    <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                        <i className="bi bi-info-circle mr-2" aria-hidden="true" />
                        No hay un teléfono o correo público configurado; este formulario guarda el mensaje en la bandeja del hotel.
                    </div>
                </div>
                <form onSubmit={enviarContacto} className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:grid-cols-2">
                    <label className="text-sm font-semibold text-slate-700">
                        Nombre *
                        <input name="nombre" value={contacto.nombre} onChange={cambiarContacto} minLength={2} maxLength={120} required className={inputClass} />
                    </label>
                    <label className="text-sm font-semibold text-slate-700">
                        Correo electrónico *
                        <input type="email" name="email" value={contacto.email} onChange={cambiarContacto} maxLength={254} required className={inputClass} />
                    </label>
                    <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                        Teléfono
                        <input type="tel" name="telefono" value={contacto.telefono} onChange={cambiarContacto} maxLength={30} className={inputClass} />
                    </label>
                    <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                        Mensaje *
                        <textarea name="mensaje" value={contacto.mensaje} onChange={cambiarContacto} minLength={5} maxLength={2000} rows={4} required className={inputClass} />
                    </label>
                    {estadoContacto.error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{estadoContacto.error}</p>}
                    {estadoContacto.exito && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800 sm:col-span-2">{estadoContacto.exito}</p>}
                    <button type="submit" disabled={enviandoContacto} className="rounded-lg bg-blue-900 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-950 disabled:opacity-60 sm:col-span-2">
                        {enviandoContacto ? "Enviando..." : "Enviar mensaje"}
                    </button>
                </form>
            </section>

            <footer className="bg-slate-950 px-5 py-8 text-center text-xs text-slate-400">
                <p>© {new Date().getFullYear()} Hotel Sol Ica</p>
                <p className="mt-2">Las solicitudes de reserva requieren confirmación del hotel.</p>
            </footer>
        </main>
    );
};

export default PortalPublico;
