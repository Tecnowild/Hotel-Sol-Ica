const { test } = require("node:test");
const assert = require("node:assert/strict");

const filas = {};
const llamadas = [];
const seleccionesUsuario = [];
let usuarioSinIdCliente = false;

const coincide = (registro, consulta) => consulta.filtros.every(([tipo, campo, valor]) => {
    if (tipo === "eq") return String(registro[campo]) === String(valor);
    if (tipo === "ilike") {
        const patron = String(valor).replace(/%/g, "").toLowerCase();
        return String(registro[campo] || "").toLowerCase().includes(patron);
    }
    if (tipo === "in") return valor.some((item) => String(item) === String(registro[campo]));
    return true;
});

const supabaseSimulado = {
    from(tabla) {
        llamadas.push(tabla);
        const consulta = { tabla, filtros: [], valores: null };
        const builder = {
            select(columnas) {
                if (tabla === "usuario") seleccionesUsuario.push(columnas);
                consulta.columnas = columnas;
                return this;
            },
            insert(valores) {
                consulta.valores = valores;
                return this;
            },
            update(valores) {
                consulta.actualizacion = valores;
                return this;
            },
            eq(campo, valor) {
                consulta.filtros.push(["eq", campo, valor]);
                return this;
            },
            ilike(campo, valor) {
                consulta.filtros.push(["ilike", campo, valor]);
                return this;
            },
            in(campo, valores) {
                consulta.filtros.push(["in", campo, valores]);
                return this;
            },
            order() { return this; },
            range() { return this; },
            maybeSingle() {
                const fila = (filas[tabla] || []).find((registro) => coincide(registro, consulta));
                return Promise.resolve({ data: fila || null, error: null });
            },
            single() {
                const registro = consulta.valores[0];
                if (tabla === "usuario") registro.id_usuario = 41;
                filas[tabla].push(registro);
                return Promise.resolve({
                    data: { id_usuario: registro.id_usuario },
                    error: null
                });
            },
            then(resolve, reject) {
                if (
                    tabla === "usuario" &&
                    usuarioSinIdCliente &&
                    String(consulta.columnas || "").includes("id_cliente")
                ) {
                    return Promise.resolve({
                        data: null,
                        error: { code: "42703", message: "column usuario.id_cliente does not exist" }
                    }).then(resolve, reject);
                }
                if (consulta.valores) filas[tabla].push(...consulta.valores);
                if (consulta.actualizacion) {
                    (filas[tabla] || []).filter((registro) => coincide(registro, consulta))
                        .forEach((registro) => Object.assign(registro, consulta.actualizacion));
                }
                const data = (filas[tabla] || []).filter((registro) => coincide(registro, consulta));
                return Promise.resolve({
                    data: consulta.valores || consulta.actualizacion ? null : data,
                    error: null,
                    count: data.length
                }).then(resolve, reject);
            }
        };
        return builder;
    }
};

const rutaSupabaseAdmin = require.resolve("../config/supabaseAdmin");
const rutaSupabase = require.resolve("../config/supabase");
require.cache[rutaSupabase] = { exports: {} };
require.cache[rutaSupabaseAdmin] = {
    exports: { obtenerSupabaseAdmin: () => supabaseSimulado }
};

const {
    actualizarUsuario,
    crearUsuario,
    listarUsuarios
} = require("../services/adminUsuariosService");

const preparar = () => {
    Object.assign(filas, {
        tipo_usuario: [
            { id_tipousuario: 2, n_tipousuario: "CLIENTE", estado: "1" },
            { id_tipousuario: 1, n_tipousuario: "PERSONAL", estado: "1" }
        ],
        empleado: [],
        rol: [{ id_rol: 4, n_rol: "RECEPCIONISTA", estado: "1" }],
        usuario_rol: [],
        usuario: [],
        usuario_credencial: []
    });
    llamadas.length = 0;
    seleccionesUsuario.length = 0;
    usuarioSinIdCliente = false;
};

test("creates a customer account with email and no guest profile", async () => {
    preparar();
    await crearUsuario({
        logeo: "cliente-ica",
        clave: "clave-segura-123",
        id_tipousuario: 2,
        id_empleado: null,
        id_rol: null,
        email: "luis@example.com"
    });

    assert.equal(filas.usuario[0].email, "luis@example.com");
    assert.equal(filas.usuario[0].id_cliente, undefined);
    assert.equal(filas.usuario[0].id_empleado, null);
    assert.equal(filas.usuario_credencial.length, 1);
    assert.equal(llamadas.includes("usuario_rol"), false);
});

test("requires email for a customer account", async () => {
    preparar();

    await assert.rejects(
        crearUsuario({
            logeo: "cliente-ica",
            clave: "clave-segura-123",
            id_tipousuario: 2,
            id_empleado: null,
            id_rol: null
        }),
        { status: 400, message: /correo electrónico es obligatorio/ }
    );
    assert.equal(llamadas.includes("usuario"), false);
});

test("updates a customer email without linking a guest profile", async () => {
    preparar();
    filas.usuario.push({
        id_usuario: 41,
        id_tipousuario: 2,
        id_cliente: 8,
        email: "luis@example.com",
        logeo: "cliente-ica",
        estado: "1"
    });

    await actualizarUsuario(41, {
        logeo: "luis-ica",
        id_tipousuario: 2,
        id_empleado: null,
        id_rol: null,
        email: "luis.nuevo@example.com"
    });

    assert.equal(filas.usuario[0].email, "luis.nuevo@example.com");
    assert.equal(filas.usuario[0].id_cliente, null);
    assert.equal(filas.usuario[0].logeo, "luis-ica");
});

test("creates a staff account without requiring customer or email columns", async () => {
    preparar();
    filas.empleado.push({ id_empleado: 5, estado: "1" });

    await crearUsuario({
        logeo: "recepcion",
        clave: "clave-segura-123",
        id_tipousuario: 1,
        id_empleado: 5,
        id_cliente: null,
        id_rol: 4,
        email: null
    });

    assert.equal(filas.usuario[0].id_empleado, 5);
    assert.equal(Object.prototype.hasOwnProperty.call(filas.usuario[0], "id_cliente"), false);
    assert.equal(Object.prototype.hasOwnProperty.call(filas.usuario[0], "email"), false);
    assert.equal(filas.usuario_rol.length, 1);
});

test("returns the account email for editing a client", async () => {
    preparar();
    filas.usuario.push({
        id_usuario: 41,
        id_tipousuario: 2,
        id_cliente: null,
        email: "luis@example.com",
        logeo: "cliente-ica",
        estado: "1"
    });

    const resultado = await listarUsuarios();

    assert.equal(resultado.data[0].email, "luis@example.com");
});

test("keeps the staff users list working when the customer migration is not installed", async () => {
    preparar();
    usuarioSinIdCliente = true;
    filas.usuario.push({
        id_usuario: 41,
        id_tipousuario: 1,
        id_empleado: 5,
        logeo: "recepcion",
        estado: "1"
    });

    const resultado = await listarUsuarios();

    assert.equal(resultado.data[0].logeo, "recepcion");
    assert.equal(resultado.data[0].id_cliente, undefined);
    assert.equal(seleccionesUsuario.length, 3);
    assert.equal(String(seleccionesUsuario[2]).includes("id_cliente"), false);
});
