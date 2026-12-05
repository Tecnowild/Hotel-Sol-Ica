const { obtenerSupabaseAdmin } = require("../config/supabaseAdmin");
const { hashearClave } = require("../utils/password");

const AUDITORIA = { usuario: "REGISTRO_WEB", pc: "WEB_PUBLICA" };

const errorCliente = (mensaje, status = 400) => {
    const error = new Error(mensaje);
    error.status = status;
    return error;
};

const errorBaseDatos = (error) => {
    if (
        error?.code === "23502"
        && String(error.message || "").includes("id_empleado")
    ) {
        return errorCliente(
            "Para crear cuentas cliente sin perfil de personal, aplica primero la migración 20261204_usuarios_clientes.sql en Supabase.",
            503
        );
    }
    if (
        ["42703", "PGRST204"].includes(error?.code)
        && String(error.message || "").includes("email")
    ) {
        return errorCliente(
            "El sistema aún no tiene habilitado el correo de las cuentas cliente. Aplica la migración 20261206_cuentas_cliente_email.sql en Supabase.",
            503
        );
    }
    if (
        ["42P01", "PGRST205"].includes(error?.code)
        && String(error.message || "").includes("usuario_credencial")
    ) {
        return errorCliente(
            "El almacenamiento seguro de contraseñas no está habilitado. Aplica la migración 20261112_usuarios_roles_seguridad.sql en Supabase.",
            503
        );
    }
    if (error?.code === "23505") {
        return errorCliente("El usuario o correo electrónico ya está registrado.", 409);
    }
    if (error?.code === "23503") {
        return errorCliente("El tipo de usuario CLIENTE ya no está disponible.", 400);
    }
    return error;
};

const validarRegistro = (entrada) => {
    const logeo = String(entrada.logeo || "").trim();
    const clave = String(entrada.clave || "");
    const email = String(entrada.email || "").trim().toLowerCase();

    if (logeo.length < 3 || logeo.length > 50 || /[\u0000-\u001f]/.test(logeo)) {
        throw errorCliente("El usuario debe tener entre 3 y 50 caracteres.");
    }
    if (clave.length < 10 || clave.length > 128) {
        throw errorCliente("La contraseña debe tener entre 10 y 128 caracteres.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
        throw errorCliente("Ingresa un correo electrónico válido.");
    }

    return { logeo, clave, email };
};

const registrarCliente = async (entrada) => {
    const datos = validarRegistro(entrada);
    const supabase = obtenerSupabaseAdmin();
    const { data: tipoCliente, error: errorTipo } = await supabase
        .from("tipo_usuario")
        .select("id_tipousuario")
        .eq("estado", "1")
        .ilike("n_tipousuario", "CLIENTE")
        .maybeSingle();
    if (errorTipo) throw errorBaseDatos(errorTipo);
    if (!tipoCliente) {
        throw errorCliente("No está configurado el tipo de usuario CLIENTE activo.", 503);
    }

    const ahora = new Date().toISOString();
    let idUsuario;
    try {
        const { data: usuario, error: errorUsuario } = await supabase
            .from("usuario")
            .insert([{
                id_tipousuario: tipoCliente.id_tipousuario,
                id_empleado: null,
                email: datos.email,
                logeo: datos.logeo,
                clave: "",
                usucre: AUDITORIA.usuario,
                pccre: AUDITORIA.pc,
                feccre: ahora,
                estado: "1"
            }])
            .select("id_usuario")
            .single();
        if (errorUsuario) throw errorUsuario;
        idUsuario = usuario.id_usuario;

        const { error: errorCredencial } = await supabase
            .from("usuario_credencial")
            .insert([{
                id_usuario: idUsuario,
                clave_hash: await hashearClave(datos.clave)
            }]);
        if (errorCredencial) throw errorCredencial;

        return { id_usuario: idUsuario };
    } catch (error) {
        let errorLimpieza = null;
        if (idUsuario) {
            const { error: errorBaja } = await supabase
                .from("usuario")
                .delete()
                .eq("id_usuario", idUsuario);
            errorLimpieza = errorBaja;
        }
        const errorOriginal = errorBaseDatos(error);
        if (errorLimpieza) {
            throw new Error(
                `${errorOriginal.message || "No se pudo completar el registro."} Tampoco se pudo limpiar la cuenta incompleta: ${errorLimpieza.message}`
            );
        }
        throw errorOriginal;
    }
};

module.exports = {
    registrarCliente,
    validarRegistro
};
