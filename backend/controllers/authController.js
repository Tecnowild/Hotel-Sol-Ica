const {
    autenticarUsuario
} = require("../services/authService");
const {
    registrarCliente
} = require("../services/registroClienteService");

const login = async (req, res) => {

    try {
        res.set("Cache-Control", "no-store");

        const { logeo, clave } = req.body || {};

        // Validación
        if (typeof logeo !== "string" || !logeo.trim()) {
            return res.status(400).json({
                success: false,
                message: "El usuario es obligatorio."
            });
        }

        if (typeof clave !== "string" || !clave.trim()) {
            return res.status(400).json({
                success: false,
                message: "La contraseña es obligatoria."
            });
        }

        if (logeo.length > 128 || clave.length > 1024) {
            return res.status(400).json({
                success: false,
                message: "El usuario o la contraseña exceden el tamaño permitido."
            });
        }

        const resultado = await autenticarUsuario(
            logeo.trim(),
            clave
        );

        if (!resultado.success) {
            return res.status(401).json(resultado);
        }

        return res.status(200).json(resultado);

    } catch (error) {

        console.error(
            "Error en login:",
            error
        );

        return res.status(500).json({
            success: false,
            message: "Ocurrió un error al procesar el inicio de sesión."
        });
    }
};

const obtenerSesion = (req, res) => {
    res.set("Cache-Control", "no-store");
    const { sesion } = req;
    return res.status(200).json({
        success: true,
        usuario: sesion.usuario,
        roles: sesion.roles,
        modulos: sesion.modulos,
        expiraEn: sesion.exp * 1000
    });
};

const registroCliente = async (req, res) => {
    res.set("Cache-Control", "no-store");
    try {
        await registrarCliente(req.body || {});
        return res.status(201).json({
            success: true,
            message: "Cuenta de cliente creada correctamente."
        });
    } catch (error) {
        console.error("Error al registrar cuenta de cliente:", error);
        const status = error.status || 500;
        return res.status(status).json({
            success: false,
            message: status === 503
                ? error.message
                : status >= 500
                ? "No se pudo completar el registro."
                : error.message
        });
    }
};

module.exports = {
    login,
    obtenerSesion,
    registroCliente
};