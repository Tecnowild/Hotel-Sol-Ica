import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import HotelLogo from "../components/HotelLogo";
import { cerrarSesion, obtenerSesion } from "../services/authSession";
import {
    crearSolicitudReserva,
    eliminarBorradorReserva,
    obtenerBorradorReserva,
    obtenerSolicitudesCliente
} from "../services/portalPublicoService";

const fechaLocal = (fecha) => {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");
    return `${anio}-${mes}-${dia}`;
};

const sumarDia = (valor) => {
    const fecha = valor ? new Date(`${valor}T12:00:00`) : new Date();
    fecha.setDate(fecha.getDate() + 1);
    return fechaLocal(fecha);
};

const ESTADOS = {
    PENDIENTE: "Pendiente de revisión",
    ATENDIDA: "Atendida por el hotel",
    RECHAZADA: "No disponible"
};

const claseEstado = {
    PENDIENTE: "bg-amber-100 text-amber-900",
    ATENDIDA: "bg-emerald-100 text-emerald-900",
    RECHAZADA: "bg-slate-100 text-slate-700"
};

const CuentaCliente = () => {
    const navigate = useNavigate();
    const usuario = obtenerSesion()?.usuario;
    const [borrador, setBorrador] = useState(() => obtenerBorradorReserva());
    const [solicitudes, setSolicitudes] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");
    const [enviando, setEnviando] = useState(false);

    const cargarSolicitudes = useCallback(async () => {
        setCargando(true);
        setError("");
        try {
            setSolicitudes(await obtenerSolicitudesCliente());
        } catch (errorCarga) {
            setError(errorCarga.message);
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargarSolicitudes();
    }, [cargarSolicitudes]);

    const cambiarBorrador = (event) => {
        const { name, value } = event.target;
        setBorrador((actual) => {
            const siguiente = { ...actual, [name]: value };
            if (name === "f_entrada" && siguiente.f_salida <= value) {
                siguiente.f_salida = sumarDia(value);
            }
            return siguiente;
        });
        setMensaje("");
        setError("");
    };

    const enviarSolicitud = async (event) => {
        event.preventDefault();
        if (!borrador) return;
        setEnviando(true);
        setError("");
        setMensaje("");
        try {
            const resultado = await crearSolicitudReserva({
                id_categoria: borrador.id_categoria,
                f_entrada: borrador.f_entrada,
                f_salida: borrador.f_salida,
                cantidad_huespedes: Number(borrador.cantidad_huespedes),
                nombre_contacto: borrador.nombre_contacto,
                email_contacto: borrador.email_contacto || usuario?.email,
                telefono_contacto: borrador.telefono_contacto,
                mensaje: borrador.mensaje
            });
            eliminarBorradorReserva();
            setBorrador(null);
            setMensaje(
                `Solicitud #${resultado.solicitud.id_solicitud} enviada. Aún no es una reserva confirmada; el hotel revisará la disponibilidad.`
            );
            await cargarSolicitudes();
        } catch (errorEnvio) {
            setError(errorEnvio.message);
        } finally {
            setEnviando(false);
        }
    };

    const salir = () => {
        cerrarSesion();
        navigate("/", { replace: true });
    };

    const inputClass = "mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100";

    return (
        <main className="account-page min-h-screen">
            <header className="border-b border-slate-200 bg-white">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
                    <Link to="/" aria-label="Volver al portal">
                        <HotelLogo />
                    </Link>
                    <div className="flex items-center gap-3">
                        <span className="hidden text-sm text-slate-600 sm:inline">{usuario?.logeo}</span>
                        <button type="button" onClick={salir} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                            Cerrar sesión
                        </button>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div>
                        <p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">Área de huéspedes</p>
                        <h1 className="mt-2 font-['Playfair_Display'] text-3xl font-bold text-slate-950 sm:text-4xl">Mi cuenta</h1>
                        <p className="mt-2 text-sm text-slate-600">Consulta tus solicitudes y su estado de atención.</p>
                    </div>
                    <Link to="/" className="text-sm font-semibold text-blue-900 hover:underline">Volver a habitaciones</Link>
                </div>

                <div className="mt-7 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm leading-6 text-blue-950">
                    Las solicitudes no bloquean habitaciones ni quedan confirmadas automáticamente. El hotel verificará disponibilidad y se pondrá en contacto con los datos que ingreses al reservar.
                </div>

                {error && <p role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
                {mensaje && <p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">{mensaje}</p>}

                {borrador && (
                    <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h2 className="font-['Playfair_Display'] text-2xl font-bold">Enviar solicitud de habitación</h2>
                        <p className="mt-2 text-sm text-slate-600">
                            Categoría seleccionada: <strong>{borrador.categoria || `#${borrador.id_categoria}`}</strong>
                        </p>
                        <form onSubmit={enviarSolicitud} className="mt-5 grid gap-4 sm:grid-cols-2">
                            <label className="text-sm font-semibold text-slate-700">
                                Entrada *
                                <input type="date" name="f_entrada" value={borrador.f_entrada || ""} min={fechaLocal(new Date())} onChange={cambiarBorrador} required className={inputClass} />
                            </label>
                            <label className="text-sm font-semibold text-slate-700">
                                Salida *
                                <input type="date" name="f_salida" value={borrador.f_salida || ""} min={borrador.f_entrada || fechaLocal(new Date())} onChange={cambiarBorrador} required className={inputClass} />
                            </label>
                            <label className="text-sm font-semibold text-slate-700">
                                Cantidad de huéspedes *
                                <input type="number" name="cantidad_huespedes" value={borrador.cantidad_huespedes || 1} min="1" max="100" onChange={cambiarBorrador} required className={inputClass} />
                                <span className="mt-1 block text-xs font-normal text-slate-500">La capacidad se confirmará con el hotel.</span>
                            </label>
                            <label className="text-sm font-semibold text-slate-700">
                                Nombre del huésped *
                                <input
                                    type="text"
                                    name="nombre_contacto"
                                    value={borrador.nombre_contacto || ""}
                                    minLength={2}
                                    maxLength={120}
                                    autoComplete="name"
                                    onChange={cambiarBorrador}
                                    required
                                    className={inputClass}
                                />
                            </label>
                            <label className="text-sm font-semibold text-slate-700">
                                Correo de contacto *
                                <input
                                    type="email"
                                    name="email_contacto"
                                    value={borrador.email_contacto || usuario?.email || ""}
                                    maxLength={254}
                                    autoComplete="email"
                                    onChange={cambiarBorrador}
                                    required
                                    className={inputClass}
                                />
                            </label>
                            <label className="text-sm font-semibold text-slate-700">
                                Teléfono (opcional)
                                <input
                                    type="tel"
                                    name="telefono_contacto"
                                    value={borrador.telefono_contacto || ""}
                                    maxLength={30}
                                    autoComplete="tel"
                                    onChange={cambiarBorrador}
                                    className={inputClass}
                                />
                            </label>
                            <label className="text-sm font-semibold text-slate-700 sm:col-span-2">
                                Comentario (opcional)
                                <textarea name="mensaje" value={borrador.mensaje || ""} maxLength={1000} rows={3} onChange={cambiarBorrador} className={inputClass} />
                            </label>
                            <div className="flex flex-wrap gap-3 sm:col-span-2">
                                <button type="submit" disabled={enviando} className="rounded-lg bg-blue-900 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-950 disabled:opacity-60">
                                    {enviando ? "Enviando solicitud..." : "Enviar solicitud"}
                                </button>
                                <button type="button" onClick={() => { eliminarBorradorReserva(); setBorrador(null); }} className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                                    Cancelar
                                </button>
                            </div>
                        </form>
                    </section>
                )}

                <section className="mt-10">
                    <div className="flex items-center justify-between gap-4">
                        <h2 className="font-['Playfair_Display'] text-2xl font-bold">Mis solicitudes</h2>
                        <button type="button" onClick={cargarSolicitudes} disabled={cargando} className="text-sm font-semibold text-blue-900 hover:underline disabled:opacity-50">
                            Actualizar
                        </button>
                    </div>
                    {cargando ? (
                        <p role="status" className="mt-5 text-sm text-slate-500">Cargando solicitudes...</p>
                    ) : solicitudes.length === 0 ? (
                        <p className="mt-5 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                            Aún no has enviado solicitudes de reserva. <Link to="/#habitaciones" className="font-semibold text-blue-900 hover:underline">Explorar habitaciones</Link>
                        </p>
                    ) : (
                        <div className="mt-5 space-y-4">
                            {solicitudes.map((solicitud) => (
                                <article key={solicitud.id_solicitud} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <p className="font-semibold text-slate-900">
                                                Solicitud #{solicitud.id_solicitud}
                                                {solicitud.tipo === "RESERVA" ? ` · ${solicitud.categoria || "Habitación"}` : " · Contacto"}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Enviada: {new Date(solicitud.fecha_creacion).toLocaleString("es-PE")}
                                            </p>
                                        </div>
                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${claseEstado[solicitud.estado] || "bg-slate-100 text-slate-700"}`}>
                                            {ESTADOS[solicitud.estado] || solicitud.estado}
                                        </span>
                                    </div>
                                    {solicitud.tipo === "RESERVA" && (
                                        <p className="mt-3 text-sm text-slate-700">
                                            {solicitud.f_entrada} al {solicitud.f_salida} · {solicitud.cantidad_huespedes} huésped(es)
                                        </p>
                                    )}
                                    {solicitud.mensaje && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{solicitud.mensaje}</p>}
                                    {solicitud.estado === "ATENDIDA" && (
                                        <p className="mt-3 text-xs leading-5 text-slate-500">
                                            El hotel marcó esta solicitud como atendida. Esta marca no sustituye la confirmación de una reserva.
                                        </p>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
};

export default CuentaCliente;
