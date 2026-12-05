import { API_URL } from "../config/api";
import { obtenerTokenSesion } from "./authSession";

const CLAVE_BORRADOR_RESERVA = "hotel-sol-ica:solicitud-publica-pendiente";

const solicitar = async (ruta, {
    base = "portal",
    metodo = "GET",
    cuerpo,
    autenticado = false
} = {}) => {
    const headers = {};
    if (cuerpo !== undefined) headers["Content-Type"] = "application/json";
    if (autenticado) {
        const token = obtenerTokenSesion();
        if (!token) throw new Error("Inicia sesión con tu cuenta de cliente para continuar.");
        headers.Authorization = `Bearer ${token}`;
    }

    let response;
    try {
        response = await fetch(`${API_URL}/${base}${ruta}`, {
            method: metodo,
            headers,
            ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) })
        });
    } catch (error) {
        console.error("No se pudo conectar con el portal:", error);
        throw new Error("No se pudo conectar con el servidor. Inténtalo nuevamente.");
    }

    let data;
    try {
        data = await response.json();
    } catch (error) {
        console.error("Respuesta inválida del portal:", error);
        throw new Error("El servidor devolvió una respuesta inválida.");
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw new Error("El servidor devolvió una respuesta inválida.");
    }
    if (!response.ok || !data.success) {
        throw new Error(data.message || "No se pudo completar la solicitud.");
    }
    return data;
};

export const obtenerCatalogoPublico = async () => {
    const { habitaciones, servicios } = await solicitar("/catalogo");
    return { habitaciones: habitaciones || [], servicios: servicios || [] };
};

export const obtenerDisponibilidadPublica = async (fEntrada, fSalida) => {
    const parametros = new URLSearchParams({
        f_entrada: fEntrada,
        f_salida: fSalida
    });
    const { habitaciones } = await solicitar(`/disponibilidad?${parametros}`);
    return habitaciones || [];
};

export const guardarConsultaContacto = async (datos) => solicitar("/contacto", {
    metodo: "POST",
    cuerpo: datos
});

export const crearSolicitudReserva = async (datos) => solicitar("/cliente/reservas", {
    metodo: "POST",
    cuerpo: datos,
    autenticado: true
});

export const obtenerSolicitudesCliente = async () => {
    const { solicitudes } = await solicitar("/cliente/solicitudes", { autenticado: true });
    return solicitudes || [];
};

export const obtenerSolicitudesPersonal = async () => {
    const { solicitudes } = await solicitar("/personal/solicitudes", { autenticado: true });
    return solicitudes || [];
};

export const actualizarEstadoSolicitudWeb = async (idSolicitud, estado) =>
    solicitar(`/personal/solicitudes/${encodeURIComponent(idSolicitud)}/estado`, {
        metodo: "PATCH",
        cuerpo: { estado },
        autenticado: true
    });

export const obtenerCatalogoPortalAdmin = async () => {
    const { habitaciones, servicios } = await solicitar("/catalogo", {
        base: "admin/portal-publico",
        autenticado: true
    });
    return { habitaciones: habitaciones || [], servicios: servicios || [] };
};

export const actualizarPublicacionPortal = async (tipo, id, publicar) =>
    solicitar(`/${encodeURIComponent(tipo)}/${encodeURIComponent(id)}/publicacion`, {
        base: "admin/portal-publico",
        metodo: "PATCH",
        cuerpo: { publicar_en_portal: publicar },
        autenticado: true
    });

export const actualizarDescripcionCategoriaPortal = async (id, descripcion) =>
    solicitar(`/categorias/${encodeURIComponent(id)}/descripcion`, {
        base: "admin/portal-publico",
        metodo: "PATCH",
        cuerpo: { descripcion_portal: descripcion },
        autenticado: true
    });

export const guardarBorradorReserva = (borrador) => {
    sessionStorage.setItem(CLAVE_BORRADOR_RESERVA, JSON.stringify(borrador));
};

export const obtenerBorradorReserva = () => {
    try {
        const borrador = JSON.parse(sessionStorage.getItem(CLAVE_BORRADOR_RESERVA) || "null");
        return borrador && typeof borrador === "object" ? borrador : null;
    } catch {
        return null;
    }
};

export const eliminarBorradorReserva = () => {
    sessionStorage.removeItem(CLAVE_BORRADOR_RESERVA);
};
