const supabase = require("../config/supabase");
const { obtenerSupabaseAdmin } = require("../config/supabaseAdmin");

let avisoTablaCredencialEmitido = false;

const esTablaCredencialNoDisponible = (error) =>
    error?.code === "42P01" ||
    (
        error?.code === "PGRST205" &&
        String(error.message || "").includes("usuario_credencial")
    );

const obtenerClienteUsuario = () => {
    try {
        return {
            cliente: obtenerSupabaseAdmin(),
            privado: true
        };
    } catch (error) {
        if (error.status !== 503) throw error;
        return {
            cliente: supabase,
            privado: false
        };
    }
};

const esColumnaClienteNoDisponible = (error) =>
    ["42703", "PGRST204"].includes(error?.code) &&
    String(error.message || "").includes("id_cliente");
const esColumnaEmailNoDisponible = (error) =>
    ["42703", "PGRST204"].includes(error?.code) &&
    String(error.message || "").includes("email");

const buscarUsuarioPorLogeo = async (logeo) => {
    const { cliente, privado } = obtenerClienteUsuario();
    const consultaUsuario = ({ incluirCliente, incluirEmail }) => {
        const columnas = [
            "id_usuario",
            "id_tipousuario",
            "id_empleado",
            ...(incluirCliente ? ["id_cliente"] : []),
            ...(incluirEmail ? ["email"] : []),
            "logeo",
            "clave",
            "estado"
        ].join(",");
        return cliente
            .from("usuario")
            .select(columnas)
            .eq("logeo", logeo)
            .maybeSingle();
    };

    let resultado;
    for (const opciones of [
        { incluirCliente: true, incluirEmail: true },
        { incluirCliente: true, incluirEmail: false },
        { incluirCliente: false, incluirEmail: true },
        { incluirCliente: false, incluirEmail: false }
    ]) {
        resultado = await consultaUsuario(opciones);
        if (!resultado.error) break;
        if (
            !esColumnaClienteNoDisponible(resultado.error)
            && !esColumnaEmailNoDisponible(resultado.error)
        ) throw resultado.error;
    }
    const { data: usuario, error } = resultado;
    if (error) throw error;
    if (!usuario) return null;

    const { data: tipoUsuario, error: errorTipo } = await cliente
        .from("tipo_usuario")
        .select("n_tipousuario,estado")
        .eq("id_tipousuario", usuario.id_tipousuario)
        .maybeSingle();
    if (errorTipo) throw errorTipo;
    if (!privado) {
        return {
            ...usuario,
            tipo_usuario: tipoUsuario?.n_tipousuario || "",
            tipo_usuario_estado: tipoUsuario?.estado || null,
            clave_hash: null,
            credencialDisponible: false
        };
    }

    const { data: credencial, error: errorCredencial } = await cliente
        .from("usuario_credencial")
        .select("clave_hash")
        .eq("id_usuario", usuario.id_usuario)
        .maybeSingle();
    if (errorCredencial && !esTablaCredencialNoDisponible(errorCredencial)) {
        throw errorCredencial;
    }
    if (errorCredencial && !avisoTablaCredencialEmitido) {
        console.warn(
            "La tabla usuario_credencial todavía no está disponible en Supabase. Se usará la contraseña heredada; aplica la migración para habilitar el almacenamiento seguro de hashes."
        );
        avisoTablaCredencialEmitido = true;
    }

    return {
        ...usuario,
        tipo_usuario: tipoUsuario?.n_tipousuario || "",
        tipo_usuario_estado: tipoUsuario?.estado || null,
        clave_hash: credencial?.clave_hash || null,
        credencialDisponible: !errorCredencial
    };
};

const buscarUsuarioActivoPorId = async (idUsuario) => {
    const { cliente } = obtenerClienteUsuario();
    const { data: usuario, error } = await cliente
        .from("usuario")
        .select("id_usuario")
        .eq("id_usuario", idUsuario)
        .eq("estado", "1")
        .maybeSingle();

    if (error) throw error;
    return Boolean(usuario);
};

const guardarHashClave = async (idUsuario, claveHash) => {
    const supabasePrivado = obtenerSupabaseAdmin();
    const { error: errorHash } = await supabasePrivado
        .from("usuario_credencial")
        .upsert({
            id_usuario: idUsuario,
            clave_hash: claveHash
        }, { onConflict: "id_usuario" });

    if (errorHash) throw errorHash;

    const { error } = await supabasePrivado
        .from("usuario")
        .update({ clave: "" })
        .eq("id_usuario", idUsuario);

    if (error) throw error;
};

module.exports = {
    buscarUsuarioActivoPorId,
    buscarUsuarioPorLogeo,
    esColumnaClienteNoDisponible,
    guardarHashClave
};