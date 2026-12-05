const portalPublicoService = require("../services/portalPublicoService");

const responder = (mensajeError, handler, exponerErrorOperativo = false) => async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
        const datos = await handler(req);
        return res.status(200).json({ success: true, ...datos });
    } catch (error) {
        if (error.status >= 500 || !error.status) {
            console.error(`${mensajeError}:`, error);
        }
        return res.status(error.status || 500).json({
            success: false,
            message: error.status && (error.status < 500 || exponerErrorOperativo)
                ? error.message
                : mensajeError
        });
    }
};

const obtenerCatalogo = responder(
    "No se pudo cargar el catálogo público.",
    async () => ({ ...await portalPublicoService.obtenerCatalogoPublico() })
);

const obtenerDisponibilidad = responder(
    "No se pudo consultar la disponibilidad.",
    async (req) => ({
        habitaciones: await portalPublicoService.obtenerDisponibilidadPublica(
            req.query.f_entrada,
            req.query.f_salida
        )
    })
);

const crearContacto = responder(
    "No se pudo guardar el mensaje de contacto.",
    async (req) => ({
        solicitud: await portalPublicoService.crearConsultaContacto(req.body || {})
    })
);

const crearReserva = responder(
    "No se pudo registrar la solicitud de reserva.",
    async (req) => ({
        solicitud: await portalPublicoService.crearSolicitudReserva(
            req.sesion.usuario.id_usuario,
            req.body || {}
        )
    })
);

const obtenerSolicitudesCliente = responder(
    "No se pudieron cargar tus solicitudes.",
    async (req) => ({
        solicitudes: await portalPublicoService.obtenerSolicitudesCliente(
            req.sesion.usuario.id_usuario
        )
    })
);

const obtenerSolicitudesPersonal = responder(
    "No se pudieron cargar las solicitudes web.",
    async () => ({
        solicitudes: await portalPublicoService.listarSolicitudesPersonal()
    }),
    true
);

const obtenerCatalogoAdministracion = responder(
    "No se pudo cargar la configuración del catálogo público.",
    async () => ({
        ...await portalPublicoService.obtenerCatalogoAdministracion()
    }),
    true
);

const actualizarPublicacionPortal = responder(
    "No se pudo actualizar la publicación del elemento.",
    async (req) => ({
        elemento: await portalPublicoService.actualizarPublicacionPortal(
            req.params.tipo,
            req.params.id,
            req.body?.publicar_en_portal
        )
    }),
    true
);

const actualizarDescripcionCategoriaPortal = responder(
    "No se pudo actualizar la descripción pública.",
    async (req) => ({
        elemento: await portalPublicoService.actualizarDescripcionCategoriaPortal(
            req.params.id,
            req.body?.descripcion_portal
        )
    }),
    true
);

const actualizarEstadoSolicitud = responder(
    "No se pudo actualizar la solicitud.",
    async (req) => ({
        solicitud: await portalPublicoService.actualizarEstadoSolicitud(
            req.params.id,
            req.body?.estado,
            req.sesion.usuario.id_usuario
        )
    }),
    true
);

module.exports = {
    actualizarEstadoSolicitud,
    actualizarDescripcionCategoriaPortal,
    actualizarPublicacionPortal,
    crearContacto,
    crearReserva,
    obtenerCatalogoAdministracion,
    obtenerCatalogo,
    obtenerDisponibilidad,
    obtenerSolicitudesCliente,
    obtenerSolicitudesPersonal
};
