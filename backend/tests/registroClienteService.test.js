const { test } = require("node:test");
const assert = require("node:assert/strict");

const tablas = {};
const llamadasTablas = [];
const siguienteId = {};

const supabaseSimulado = {
    from(nombreTabla) {
        llamadasTablas.push(nombreTabla);
        const consulta = { tabla: nombreTabla, filtros: [], insercion: null, borrado: false };
        const builder = {
            select() { return this; },
            insert(filas) {
                consulta.insercion = filas;
                return this;
            },
            delete() {
                consulta.borrado = true;
                return this;
            },
            eq(campo, valor) {
                consulta.filtros.push({ campo, valor, tipo: "eq" });
                return this;
            },
            ilike(campo, valor) {
                consulta.filtros.push({ campo, valor: valor.replace(/%/g, "").toLowerCase(), tipo: "ilike" });
                return this;
            },
            maybeSingle() {
                return Promise.resolve({ data: ejecutar().data[0] || null, error: null });
            },
            single() {
                return Promise.resolve({ data: ejecutar().data[0] || null, error: null });
            },
            then(resolve, reject) {
                return Promise.resolve(ejecutar()).then(resolve, reject);
            }
        };

        const ejecutar = () => {
            const filas = tablas[nombreTabla] || (tablas[nombreTabla] = []);
            if (consulta.borrado) {
                const coincidencias = filas.filter(coincide);
                coincidencias.forEach((fila) => filas.splice(filas.indexOf(fila), 1));
                return { data: [], error: null };
            }
            if (consulta.insercion) {
                const insertadas = consulta.insercion.map((fila) => {
                    siguienteId[nombreTabla] = (siguienteId[nombreTabla] || 0) + 1;
                    const llave = nombreTabla === "usuario" ? "id_usuario" : null;
                    const guardada = { ...fila, ...(llave ? { [llave]: siguienteId[nombreTabla] } : {}) };
                    filas.push(guardada);
                    return guardada;
                });
                return { data: insertadas, error: null };
            }
            return { data: filas.filter(coincide), error: null };
        };
        const coincide = (fila) => consulta.filtros.every((filtro) => {
            const valor = fila[filtro.campo];
            return filtro.tipo === "eq"
                ? String(valor) === String(filtro.valor)
                : String(valor || "").toLowerCase() === filtro.valor;
        });
        return builder;
    }
};

const rutaSupabaseAdmin = require.resolve("../config/supabaseAdmin");
require.cache[rutaSupabaseAdmin] = {
    exports: { obtenerSupabaseAdmin: () => supabaseSimulado }
};

const { registrarCliente, validarRegistro } = require("../services/registroClienteService");

const registro = {
    logeo: "cliente-ica",
    clave: "clave-segura-123",
    email: "  LUIS@example.com "
};

const prepararTablas = () => {
    Object.keys(tablas).forEach((tabla) => delete tablas[tabla]);
    Object.keys(siguienteId).forEach((tabla) => delete siguienteId[tabla]);
    llamadasTablas.length = 0;
    tablas.tipo_usuario = [{ id_tipousuario: 7, n_tipousuario: "CLIENTE", estado: "1" }];
    tablas.usuario = [];
    tablas.usuario_credencial = [];
};

test("validates and normalizes only the credentials required for a customer account", () => {
    assert.deepEqual(validarRegistro(registro), {
        logeo: "cliente-ica",
        clave: "clave-segura-123",
        email: "luis@example.com"
    });
    assert.throws(
        () => validarRegistro({ ...registro, clave: "corta" }),
        /contraseña debe tener entre 10 y 128/
    );
    assert.throws(
        () => validarRegistro({ ...registro, email: "" }),
        /correo electrónico válido/
    );
});

test("creates a roleless customer account without a person or client profile", async () => {
    prepararTablas();

    const resultado = await registrarCliente(registro);

    assert.deepEqual(resultado, { id_usuario: 1 });
    assert.equal(tablas.usuario[0].id_tipousuario, 7);
    assert.equal(tablas.usuario[0].id_empleado, null);
    assert.equal(tablas.usuario[0].email, "luis@example.com");
    assert.equal(Object.prototype.hasOwnProperty.call(tablas.usuario[0], "id_cliente"), false);
    assert.equal(tablas.usuario_credencial.length, 1);
    assert.notEqual(tablas.usuario_credencial[0].clave_hash, registro.clave);
    assert.deepEqual(llamadasTablas, ["tipo_usuario", "usuario", "usuario_credencial"]);
});

test("does not create an account when the active customer type is not configured", async () => {
    prepararTablas();
    tablas.tipo_usuario = [];

    await assert.rejects(registrarCliente(registro), {
        status: 503,
        message: /tipo de usuario CLIENTE activo/
    });
    assert.equal(tablas.usuario.length, 0);
});
