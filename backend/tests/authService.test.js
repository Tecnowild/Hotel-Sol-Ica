const test = require("node:test");
const assert = require("node:assert/strict");
const { hashearClave } = require("../utils/password");
const hashCredencial = hashearClave("clave-segura-123");
let usarClaveHeredada = false;
let usuarioInactivo = false;
let cuentaCliente = false;
let hashCalls = 0;

const usuarioModelo = {
    buscarUsuarioPorLogeo: async () => {
        if (cuentaCliente) {
            return {
                id_usuario: 14,
                id_tipousuario: 3,
                id_empleado: null,
                id_cliente: null,
                email: "luis@example.com",
                tipo_usuario: "CLIENTE",
                tipo_usuario_estado: "1",
                logeo: "cliente-ica",
                clave: "",
                clave_hash: await hashCredencial,
                estado: "1"
            };
        }
        const usuario = usarClaveHeredada
            ? {
                id_usuario: 9,
                id_tipousuario: 1,
                id_empleado: 3,
                logeo: "recepcion",
                clave: "clave-heredada",
                clave_hash: null,
                credencialDisponible: false,
                estado: "1"
            }
            : {
                id_usuario: 9,
                id_tipousuario: 1,
                id_empleado: 3,
                logeo: "recepcion",
                clave: "",
                clave_hash: await hashCredencial,
                estado: "1"
            };
        return usuarioInactivo ? { ...usuario, estado: "0" } : usuario;
    },
    guardarHashClave: async () => { hashCalls += 1; }
};

const rutaUsuario = require.resolve("../models/usuarioModel");
const rutaPermisos = require.resolve("../models/permisosModel");
require.cache[rutaUsuario] = { exports: usuarioModelo };
require.cache[rutaPermisos] = {
    exports: {
        obtenerPermisosUsuario: async () => ({
            roles: cuentaCliente ? [] : ["RECEPCIONISTA"],
            modulos: cuentaCliente ? [] : ["CLIENTES", "RECEPCION", "HABITACIONES"]
        })
    }
};

const { autenticarUsuario } = require("../services/authService");

test("authenticates staff accounts using the stored password hash", async () => {
    const resultado = await autenticarUsuario("recepcion", "clave-segura-123");

    assert.equal(resultado.success, true);
    assert.deepEqual(resultado.roles, ["RECEPCIONISTA"]);
    assert.ok(resultado.token);
});

test("identifies a profile-less customer account without adding any staff role", async () => {
    cuentaCliente = true;
    try {
        const resultado = await autenticarUsuario("cliente-ica", "clave-segura-123");

        assert.equal(resultado.success, true);
        assert.equal(resultado.usuario.id_cliente, null);
        assert.equal(resultado.usuario.email, "luis@example.com");
        assert.equal(resultado.usuario.es_cliente, true);
        assert.deepEqual(resultado.roles, []);
        assert.deepEqual(resultado.modulos, []);
    } finally {
        cuentaCliente = false;
    }
});

test("rejects passwords that do not match the stored hash", async () => {
    const resultado = await autenticarUsuario("recepcion", "clave-incorrecta");

    assert.equal(resultado.success, false);
    assert.equal(resultado.message, "El usuario o la contraseña son incorrectos.");
});

test("does not reveal whether an account is inactive during login", async () => {
    usuarioInactivo = true;

    try {
        const resultado = await autenticarUsuario("recepcion", "clave-segura-123");

        assert.equal(resultado.success, false);
        assert.equal(resultado.message, "El usuario o la contraseña son incorrectos.");
    } finally {
        usuarioInactivo = false;
    }
});

test("authenticates with the legacy password without trying to hash it before migration", async () => {
    usarClaveHeredada = true;
    hashCalls = 0;

    try {
        const resultado = await autenticarUsuario("recepcion", "clave-heredada");

        assert.equal(resultado.success, true);
        assert.equal(hashCalls, 0);
    } finally {
        usarClaveHeredada = false;
    }
});
