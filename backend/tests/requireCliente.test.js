const test = require("node:test");
const assert = require("node:assert/strict");

let usuarioActual = {
    id_usuario: 14,
    id_tipousuario: 3,
    id_empleado: null,
    id_cliente: 27,
    estado: "1"
};
let tipoActual = "CLIENTE";
let rolesActuales = [];

const clienteSimulado = {
    from(tabla) {
        const filtros = [];
        return {
            select() { return this; },
            eq(campo, valor) {
                filtros.push([campo, valor]);
                return this;
            },
            maybeSingle: async () => {
                if (tabla === "usuario") return { data: usuarioActual, error: null };
                return { data: { n_tipousuario: tipoActual }, error: null };
            }
        };
    }
};

const rutaSupabaseAdmin = require.resolve("../config/supabaseAdmin");
const rutaPermisos = require.resolve("../models/permisosModel");
require.cache[rutaSupabaseAdmin] = {
    exports: { obtenerSupabaseAdmin: () => clienteSimulado }
};
require.cache[rutaPermisos] = {
    exports: {
        obtenerPermisosUsuario: async () => ({ roles: rolesActuales, modulos: [] })
    }
};

const requireCliente = require("../middleware/requireCliente");

const crearRespuesta = () => ({
    statusCode: null,
    contenido: null,
    status(codigo) {
        this.statusCode = codigo;
        return this;
    },
    json(contenido) {
        this.contenido = contenido;
        return this;
    }
});

test("allows a roleless customer account without a linked personal profile", async () => {
    usuarioActual = {
        id_usuario: 14,
        id_tipousuario: 3,
        id_empleado: null,
        estado: "1"
    };
    tipoActual = "CLIENTE";
    rolesActuales = [];
    const req = { sesion: { usuario: { id_usuario: 14 } } };
    const res = crearRespuesta();
    let continuo = false;

    await requireCliente(req, res, () => { continuo = true; });

    assert.equal(continuo, true);
    assert.equal(req.cliente, undefined);
});

test("rejects staff or role-bearing accounts even when a client id is present", async () => {
    const req = { sesion: { usuario: { id_usuario: 14 } } };
    const staffResponse = crearRespuesta();
    let continuo = false;
    usuarioActual = { ...usuarioActual, id_empleado: 4 };

    await requireCliente(req, staffResponse, () => { continuo = true; });
    assert.equal(staffResponse.statusCode, 403);
    assert.equal(continuo, false);

    usuarioActual = { ...usuarioActual, id_empleado: null };
    rolesActuales = ["RECEPCIONISTA"];
    const rolesResponse = crearRespuesta();
    await requireCliente(req, rolesResponse, () => assert.fail("role-bearing client must be rejected"));
    assert.equal(rolesResponse.statusCode, 403);
});
