const { obtenerSupabaseAdmin } = require("../config/supabaseAdmin");
const { obtenerPermisosUsuario } = require("../models/permisosModel");
const { MENSAJE_MIGRACION } = require("../services/portalPublicoService");

const requireCliente = async (req, res, next) => {
    const idUsuario = req.sesion?.usuario?.id_usuario;
    try {
        const db = obtenerSupabaseAdmin();
        const { data: usuario, error } = await db.from("usuario")
            .select("id_usuario,id_tipousuario,id_empleado,estado")
            .eq("id_usuario", idUsuario)
            .eq("estado", "1")
            .maybeSingle();

        if (error?.code === "42703" || error?.code === "PGRST204") {
            return res.status(503).json({
                success: false,
                message: MENSAJE_MIGRACION
            });
        }
        if (error) throw error;
        if (!usuario || usuario.id_empleado) {
            return res.status(403).json({
                success: false,
                message: "Esta función está disponible únicamente para cuentas de cliente."
            });
        }

        const { data: tipoUsuario, error: errorTipo } = await db.from("tipo_usuario")
            .select("n_tipousuario")
            .eq("id_tipousuario", usuario.id_tipousuario)
            .eq("estado", "1")
            .maybeSingle();
        if (errorTipo) throw errorTipo;
        if (String(tipoUsuario?.n_tipousuario || "").trim().toUpperCase() !== "CLIENTE") {
            return res.status(403).json({
                success: false,
                message: "La cuenta no tiene un tipo de usuario cliente."
            });
        }

        const permisos = await obtenerPermisosUsuario(idUsuario);
        if (permisos.roles.length > 0) {
            return res.status(403).json({
                success: false,
                message: "Las cuentas cliente no pueden tener roles del personal."
            });
        }

        return next();
    } catch (error) {
        console.error("No se pudo validar la cuenta cliente:", error);
        return res.status(error.status || 503).json({
            success: false,
            message: error.status ? error.message : "No se pudo validar la cuenta cliente."
        });
    }
};

module.exports = requireCliente;
