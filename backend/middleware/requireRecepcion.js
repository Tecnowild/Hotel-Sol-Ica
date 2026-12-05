const { obtenerPermisosUsuario } = require("../models/permisosModel");

const requireRecepcion = async (req, res, next) => {
    const idUsuario = req.sesion?.usuario?.id_usuario;
    try {
        const permisos = await obtenerPermisosUsuario(idUsuario);
        const roles = (permisos.roles || []).map((rol) =>
            String(rol).trim().toUpperCase()
        );
        const modulos = (permisos.modulos || []).map((modulo) =>
            String(modulo).trim().toUpperCase()
        );
        if (!modulos.includes("RECEPCION")) {
            return res.status(403).json({
                success: false,
                message: "No tienes permiso para gestionar solicitudes del portal."
            });
        }

        req.sesion.roles = permisos.roles;
        req.sesion.modulos = permisos.modulos;
        return next();
    } catch (error) {
        console.error("No se pudo verificar el acceso a solicitudes del portal:", error);
        return res.status(503).json({
            success: false,
            message: "No se pudo verificar el permiso de recepción."
        });
    }
};

module.exports = requireRecepcion;
