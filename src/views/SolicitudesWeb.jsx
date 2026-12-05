import { useCallback, useEffect, useState } from "react";

import {
    actualizarEstadoSolicitudWeb,
    obtenerSolicitudesPersonal
} from "../services/portalPublicoService";

const ETIQUETAS = {
    PENDIENTE: "Pendiente",
    ATENDIDA: "Atendida",
    RECHAZADA: "Rechazada",
    RESERVA: "Solicitud de reserva",
    CONTACTO: "Mensaje de contacto"
};

const SolicitudesWeb = ({ onIrAReservas }) => {
    const [solicitudes, setSolicitudes] = useState([]);
    const [filtro, setFiltro] = useState("PENDIENTE");
    const [cargando, setCargando] = useState(true);
    const [actualizando, setActualizando] = useState(null);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    const cargar = useCallback(async () => {
        setCargando(true);
        setError("");
        try {
            setSolicitudes(await obtenerSolicitudesPersonal());
        } catch (errorCarga) {
            setError(errorCarga.message);
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargar();
    }, [cargar]);

    const cambiarEstado = async (solicitud, estado) => {
        setActualizando(solicitud.id_solicitud);
        setError("");
        setMensaje("");
        try {
            await actualizarEstadoSolicitudWeb(solicitud.id_solicitud, estado);
            setMensaje(`La solicitud #${solicitud.id_solicitud} fue marcada como ${ETIQUETAS[estado].toLowerCase()}.`);
            await cargar();
        } catch (errorActualizacion) {
            setError(errorActualizacion.message);
        } finally {
            setActualizando(null);
        }
    };

    const visibles = solicitudes.filter((solicitud) =>
        filtro === "TODAS" || solicitud.estado === filtro
    );

    return (
        <section className="space-y-5">
            <header className="module-workbench-header flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Portal público</p>
                    <h2 className="mt-1 font-['Playfair_Display'] text-2xl font-bold text-slate-950">Solicitudes web</h2>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                        Revisa solicitudes de reserva y mensajes enviados desde el sitio público. Marcar una solicitud como atendida no crea una reserva: confirma disponibilidad con el huésped y registra la estadía desde Recepción.
                    </p>
                </div>
                <button type="button" onClick={cargar} disabled={cargando} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                    Actualizar lista
                </button>
            </header>

            <div className="flex flex-wrap items-center gap-2">
                {[
                    ["PENDIENTE", "Pendientes"],
                    ["ATENDIDA", "Atendidas"],
                    ["RECHAZADA", "Rechazadas"],
                    ["TODAS", "Todas"]
                ].map(([valor, etiqueta]) => (
                    <button
                        key={valor}
                        type="button"
                        onClick={() => setFiltro(valor)}
                        aria-pressed={filtro === valor}
                        className={`rounded-full px-4 py-2 text-sm font-semibold ${
                            filtro === valor
                                ? "bg-blue-900 text-white"
                                : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                        }`}
                    >
                        {etiqueta}
                    </button>
                ))}
            </div>

            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
            {mensaje && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{mensaje}</p>}

            {cargando ? (
                <p role="status" className="rounded-xl bg-white p-6 text-sm text-slate-500">Cargando solicitudes...</p>
            ) : visibles.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No hay solicitudes en esta categoría.</p>
            ) : (
                <div className="space-y-4">
                    {visibles.map((solicitud) => (
                        <article key={solicitud.id_solicitud} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-semibold text-slate-900">
                                            #{solicitud.id_solicitud} · {ETIQUETAS[solicitud.tipo] || solicitud.tipo}
                                        </h3>
                                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                            solicitud.estado === "PENDIENTE"
                                                ? "bg-amber-100 text-amber-900"
                                                : solicitud.estado === "ATENDIDA"
                                                    ? "bg-emerald-100 text-emerald-900"
                                                    : "bg-slate-100 text-slate-700"
                                        }`}>
                                            {ETIQUETAS[solicitud.estado] || solicitud.estado}
                                        </span>
                                    </div>
                                    <p className="mt-2 text-sm font-medium text-slate-800">{solicitud.nombre_contacto}</p>
                                    <p className="mt-1 text-sm text-slate-600">
                                        <a className="text-blue-800 hover:underline" href={`mailto:${solicitud.email_contacto}`}>
                                            {solicitud.email_contacto}
                                        </a>
                                        {solicitud.telefono_contacto && <span> · {solicitud.telefono_contacto}</span>}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Recibida: {new Date(solicitud.fecha_creacion).toLocaleString("es-PE")}
                                    </p>
                                </div>
                                {solicitud.tipo === "RESERVA" && (
                                    <div className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-950">
                                        <p className="font-semibold">{solicitud.categoria || "Habitación"}</p>
                                        <p className="mt-1">{solicitud.f_entrada} al {solicitud.f_salida}</p>
                                        <p className="mt-1">{solicitud.cantidad_huespedes} huésped(es)</p>
                                    </div>
                                )}
                            </div>

                            {solicitud.mensaje && (
                                <p className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                                    {solicitud.mensaje}
                                </p>
                            )}

                            {solicitud.estado === "PENDIENTE" && (
                                <div className="mt-4 flex flex-wrap gap-2">
                                    {solicitud.tipo === "RESERVA" && (
                                        <button type="button" onClick={onIrAReservas} className="rounded-lg bg-blue-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-950">
                                            Abrir reservas internas
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        disabled={actualizando === solicitud.id_solicitud}
                                        onClick={() => cambiarEstado(solicitud, "ATENDIDA")}
                                        className="rounded-lg border border-emerald-300 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                                    >
                                        Marcar atendida
                                    </button>
                                    <button
                                        type="button"
                                        disabled={actualizando === solicitud.id_solicitud}
                                        onClick={() => cambiarEstado(solicitud, "RECHAZADA")}
                                        className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                                    >
                                        {solicitud.tipo === "RESERVA" ? "Marcar no disponible" : "Cerrar solicitud"}
                                    </button>
                                </div>
                            )}
                        </article>
                    ))}
                </div>
            )}
        </section>
    );
};

export default SolicitudesWeb;
