const test = require("node:test");
const assert = require("node:assert/strict");

const usuarioDePrueba = {
    id_usuario: 9,
    id_tipousuario: 1,
    id_empleado: 3,
    logeo: "administracion",
    clave: "clave-heredada",
    estado: "1"
};

let respuestaUsuario;
let respuestaCredencial;
let respuestaTipoUsuario;
let ultimaConsulta;
let columnaClienteNoDisponible = false;
let columnaEmailNoDisponible = false;
let consultasUsuario = 0;
const crearClienteSimulado = () => ({
    from(tabla) {
        ultimaConsulta = { tabla, filtros: [], columnas: "" };
        return {
            select(columnas) {
                ultimaConsulta.columnas = columnas || "";
                return this;
            },
            eq(campo, valor) {
                ultimaConsulta.filtros.push([campo, valor]);
                return this;
            },
            maybeSingle: async () => {
                if (tabla === "usuario") {
                    consultasUsuario += 1;
                    if (columnaClienteNoDisponible && ultimaConsulta.columnas.includes("id_cliente")) {
                        return {
                            data: null,
                            error: { code: "42703", message: "column usuario.id_cliente does not exist" }
                        };
                    }
                    if (columnaEmailNoDisponible && ultimaConsulta.columnas.includes("email")) {
                        return {
                            data: null,
                            error: { code: "PGRST204", message: "Could not find the email column of usuario" }
                        };
                    }
                    return respuestaUsuario;
                }
                if (tabla === "tipo_usuario") return respuestaTipoUsuario;
                return respuestaCredencial;
            }
        };
    }
});

const rutaSupabase = require.resolve("../config/supabase");
const rutaSupabaseAdmin = require.resolve("../config/supabaseAdmin");
require.cache[rutaSupabase] = {
    exports: crearClienteSimulado()
};
require.cache[rutaSupabaseAdmin] = {
    exports: {
        obtenerSupabaseAdmin: () => crearClienteSimulado()
    }
};

const {
    buscarUsuarioActivoPorId,
    buscarUsuarioPorLogeo
} = require("../models/usuarioModel");

test("only treats an active user row as an active account", async () => {
    respuestaUsuario = { data: { id_usuario: 9 }, error: null };

    assert.equal(await buscarUsuarioActivoPorId(9), true);
    assert.equal(ultimaConsulta.tabla, "usuario");
    assert.deepEqual(ultimaConsulta.filtros, [
        ["id_usuario", 9],
        ["estado", "1"]
    ]);

    respuestaUsuario = { data: null, error: null };
    assert.equal(await buscarUsuarioActivoPorId(9), false);
});

test("uses the legacy password while the private credential table is not published", async () => {
    respuestaUsuario = { data: usuarioDePrueba, error: null };
    respuestaTipoUsuario = { data: { n_tipousuario: "PERSONAL", estado: "1" }, error: null };
    respuestaCredencial = {
        data: null,
        error: {
            code: "PGRST205",
            message: "Could not find the table public.usuario_credencial in the schema cache"
        }
    };
    const advertenciaOriginal = console.warn;
    const advertencias = [];
    console.warn = (mensaje) => advertencias.push(mensaje);

    try {
        const usuario = await buscarUsuarioPorLogeo("administracion");

        assert.equal(usuario.clave, "clave-heredada");
        assert.equal(usuario.clave_hash, null);
        assert.equal(usuario.credencialDisponible, false);
        assert.equal(usuario.tipo_usuario, "PERSONAL");
        assert.equal(advertencias.length, 1);
        assert.match(advertencias[0], /aplica la migración/i);
    } finally {
        console.warn = advertenciaOriginal;
    }
});

test("retries staff login without id_cliente when the customer migration is absent", async () => {
    respuestaUsuario = { data: usuarioDePrueba, error: null };
    respuestaTipoUsuario = { data: { n_tipousuario: "PERSONAL", estado: "1" }, error: null };
    columnaClienteNoDisponible = true;
    consultasUsuario = 0;

    try {
        const usuario = await buscarUsuarioPorLogeo("administracion");

        assert.equal(usuario.id_usuario, 9);
        assert.equal(usuario.id_cliente, undefined);
        assert.equal(consultasUsuario, 3);
    } finally {
        columnaClienteNoDisponible = false;
    }
});

test("retries login without email when the customer email migration is absent", async () => {
    respuestaUsuario = { data: usuarioDePrueba, error: null };
    respuestaTipoUsuario = { data: { n_tipousuario: "PERSONAL", estado: "1" }, error: null };
    columnaEmailNoDisponible = true;
    consultasUsuario = 0;

    try {
        const usuario = await buscarUsuarioPorLogeo("administracion");

        assert.equal(usuario.id_usuario, 9);
        assert.equal(usuario.email, undefined);
        assert.equal(consultasUsuario, 2);
    } finally {
        columnaEmailNoDisponible = false;
    }
});

test("does not hide errors other than the missing credential table", async () => {
    respuestaUsuario = { data: usuarioDePrueba, error: null };
    respuestaTipoUsuario = { data: { n_tipousuario: "PERSONAL" }, error: null };
    respuestaCredencial = {
        data: null,
        error: { code: "42501", message: "permission denied" }
    };

    await assert.rejects(
        buscarUsuarioPorLogeo("administracion"),
        (error) => error?.code === "42501" && error.message === "permission denied"
    );
});
