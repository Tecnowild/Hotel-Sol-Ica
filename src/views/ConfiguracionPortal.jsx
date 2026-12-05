import { useCallback, useEffect, useMemo, useState } from "react";

import {
    actualizarPublicacionPortal,
    actualizarDescripcionCategoriaPortal,
    obtenerCatalogoPortalAdmin
} from "../services/portalPublicoService";

const soles = (valor) => new Intl.NumberFormat("es-PE", {
    style: "currency",
    currency: "PEN",
    maximumFractionDigits: 2
}).format(Number(valor) || 0);

const ConfiguracionPortal = () => {
    const [catalogo, setCatalogo] = useState({ habitaciones: [], servicios: [] });
    const [seccion, setSeccion] = useState("habitaciones");
    const [busqueda, setBusqueda] = useState("");
    const [cargando, setCargando] = useState(true);
    const [actualizando, setActualizando] = useState("");
    const [guardandoDescripcion, setGuardandoDescripcion] = useState("");
    const [error, setError] = useState("");
    const [mensaje, setMensaje] = useState("");

    const cargar = useCallback(async () => {
        setCargando(true);
        setError("");
        try {
            setCatalogo(await obtenerCatalogoPortalAdmin());
        } catch (errorCarga) {
            setError(errorCarga.message);
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        cargar();
    }, [cargar]);

    const elementos = catalogo[seccion];
    const elementosFiltrados = useMemo(() => {
        const termino = busqueda.trim().toLocaleLowerCase("es");
        return elementos.filter((elemento) =>
            `${elemento.nombre} ${elemento.categoria || ""} ${elemento.detalle || ""} ${elemento.descripcion_portal || ""}`
                .toLocaleLowerCase("es")
                .includes(termino)
        );
    }, [busqueda, elementos]);

    const cambiarPublicacion = async (elemento) => {
        const tipo = seccion === "habitaciones" ? "categoria" : "servicio";
        const id = seccion === "habitaciones" ? elemento.id_categoria : elemento.id_producto;
        const clave = `${tipo}-${id}`;
        const publicar = !elemento.publicar_en_portal;
        setActualizando(clave);
        setError("");
        setMensaje("");
        try {
            await actualizarPublicacionPortal(tipo, id, publicar);
            setCatalogo((actual) => ({
                ...actual,
                [seccion]: actual[seccion].map((fila) =>
                    String(seccion === "habitaciones" ? fila.id_categoria : fila.id_producto) === String(id)
                        ? { ...fila, publicar_en_portal: publicar }
                        : fila
                )
            }));
            setMensaje(
                `${elemento.nombre} ${publicar ? "ya aparece" : "ya no aparece"} en el portal público.`
            );
        } catch (errorActualizacion) {
            setError(errorActualizacion.message);
        } finally {
            setActualizando("");
        }
    };

    const guardarDescripcion = async (elemento) => {
        setGuardandoDescripcion(String(elemento.id_categoria));
        setError("");
        setMensaje("");
        try {
            await actualizarDescripcionCategoriaPortal(
                elemento.id_categoria,
                elemento.descripcion_portal || ""
            );
            setMensaje(`Se guardó la descripción pública de ${elemento.nombre}.`);
        } catch (errorGuardado) {
            setError(errorGuardado.message);
        } finally {
            setGuardandoDescripcion("");
        }
    };

    return (
        <section className="space-y-5">
            <header className="module-workbench-header flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-800">Portal público</p>
                    <h2 className="mt-1 font-['Playfair_Display'] text-2xl font-bold text-slate-950">Contenido publicado</h2>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                        Elige qué categorías de habitación y productos adicionales pueden ver los visitantes. Los elementos nuevos quedan ocultos hasta que un administrador los publique.
                    </p>
                </div>
                <button type="button" onClick={cargar} disabled={cargando} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                    Actualizar lista
                </button>
            </header>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                Revisa la descripción y tarifa antes de publicar. Las solicitudes de reserva siguen pendientes de confirmación y no bloquean inventario.
            </div>

            <div className="flex flex-wrap gap-2">
                {[
                    ["habitaciones", "Categorías de habitación"],
                    ["servicios", "Productos y adicionales"]
                ].map(([valor, etiqueta]) => (
                    <button
                        key={valor}
                        type="button"
                        onClick={() => { setSeccion(valor); setBusqueda(""); }}
                        aria-pressed={seccion === valor}
                        className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                            seccion === valor
                                ? "bg-blue-900 text-white"
                                : "bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
                        }`}
                    >
                        {etiqueta}
                    </button>
                ))}
            </div>

            <label className="block max-w-lg text-sm font-semibold text-slate-700">
                Buscar
                <input
                    type="search"
                    value={busqueda}
                    onChange={(event) => setBusqueda(event.target.value)}
                    placeholder="Nombre o descripción"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                />
            </label>

            {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
            {mensaje && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{mensaje}</p>}

            {cargando ? (
                <p role="status" className="rounded-xl bg-white p-6 text-sm text-slate-500">Cargando catálogo...</p>
            ) : elementosFiltrados.length === 0 ? (
                <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
                    No hay elementos que coincidan con la búsqueda.
                </p>
            ) : (
                <div className="grid gap-3 lg:grid-cols-2">
                    {elementosFiltrados.map((elemento) => {
                        const id = seccion === "habitaciones" ? elemento.id_categoria : elemento.id_producto;
                        const tipo = seccion === "habitaciones" ? "categoria" : "servicio";
                        const clave = `${tipo}-${id}`;
                        return (
                            <article key={id} className="flex items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-semibold text-slate-900">{elemento.nombre}</h3>
                                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                                            elemento.publicar_en_portal
                                                ? "bg-emerald-100 text-emerald-800"
                                                : "bg-slate-100 text-slate-600"
                                        }`}>
                                            {elemento.publicar_en_portal ? "Publicado" : "Oculto"}
                                        </span>
                                    </div>
                                    {seccion === "habitaciones" ? (
                                        <>
                                            <p className="mt-1 text-sm text-slate-600">
                                                {elemento.cantidad_habitaciones} habitación(es) · {elemento.precio == null ? "Tarifa sin definir" : `Desde ${soles(elemento.precio)} por noche`}
                                            </p>
                                            <label className="mt-3 block text-xs font-semibold text-slate-700">
                                                Descripción para visitantes
                                                <textarea
                                                    value={elemento.descripcion_portal || ""}
                                                    maxLength={1000}
                                                    rows={3}
                                                    onChange={(event) => setCatalogo((actual) => ({
                                                        ...actual,
                                                        habitaciones: actual.habitaciones.map((fila) =>
                                                            String(fila.id_categoria) === String(id)
                                                                ? { ...fila, descripcion_portal: event.target.value }
                                                                : fila
                                                        )
                                                    }))}
                                                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
                                                />
                                            </label>
                                            <button
                                                type="button"
                                                disabled={guardandoDescripcion === String(id)}
                                                onClick={() => guardarDescripcion(elemento)}
                                                className="mt-2 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-900 hover:bg-blue-50 disabled:opacity-50"
                                            >
                                                {guardandoDescripcion === String(id) ? "Guardando..." : "Guardar descripción"}
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">{elemento.categoria || "Adicional"}</p>
                                            {elemento.detalle && <p className="mt-2 text-sm leading-5 text-slate-600">{elemento.detalle}</p>}
                                            <p className="mt-2 text-sm font-semibold text-slate-800">{soles(elemento.precio)}</p>
                                        </>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={elemento.publicar_en_portal}
                                    aria-label={`${elemento.publicar_en_portal ? "Ocultar" : "Publicar"} ${elemento.nombre}`}
                                    disabled={actualizando === clave}
                                    onClick={() => cambiarPublicacion(elemento)}
                                    className={`relative mt-1 h-7 w-12 shrink-0 rounded-full transition ${
                                        elemento.publicar_en_portal ? "bg-emerald-600" : "bg-slate-300"
                                    } disabled:opacity-50`}
                                >
                                    <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                                        elemento.publicar_en_portal ? "left-6" : "left-1"
                                    }`} />
                                </button>
                            </article>
                        );
                    })}
                </div>
            )}
        </section>
    );
};

export default ConfiguracionPortal;
