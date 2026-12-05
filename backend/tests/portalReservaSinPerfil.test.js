const test = require("node:test");
const assert = require("node:assert/strict");

const filas = {
    habitacion: [{
        id_habitacion: 10,
        id_categoria: 3,
        id_estadohabitacion: 1,
        precio: 120,
        estado: "1"
    }],
    estado_habitacion: [{ id_estadohabitacion: 1, descripcion: "DISPONIBLE" }],
    categoria_habitacion: [{
        id_categoria: 3,
        descripcion: "Simple",
        estado: "1",
        publicar_en_portal: true,
        descripcion_portal: "Habitación simple"
    }],
    recepcion: []
};
const llamadas = [];
let solicitudInsertada;

const clienteSimulado = {
    from(tabla) {
        const consulta = { tabla, filtros: [], insercion: null };
        llamadas.push(tabla);
        const builder = {
            select() { return this; },
            insert(fila) {
                consulta.insercion = fila;
                solicitudInsertada = fila;
                return this;
            },
            eq(campo, valor) {
                consulta.filtros.push([campo, valor]);
                return this;
            },
            is(campo, valor) {
                consulta.filtros.push([campo, valor]);
                return this;
            },
            single() {
                return Promise.resolve({
                    data: {
                        id_solicitud: 12,
                        fecha_creacion: "2099-12-01T12:00:00.000Z",
                        ...consulta.insercion
                    },
                    error: null
                });
            },
            then(resolve, reject) {
                return Promise.resolve({
                    data: consulta.insercion ? [] : filas[tabla] || [],
                    error: null
                }).then(resolve, reject);
            }
        };
        return builder;
    }
};

const rutaSupabaseAdmin = require.resolve("../config/supabaseAdmin");
require.cache[rutaSupabaseAdmin] = {
    exports: { obtenerSupabaseAdmin: () => clienteSimulado }
};

const { crearSolicitudReserva } = require("../services/portalPublicoService");

test("stores reservation contact details on the customer request without a client profile", async () => {
    llamadas.length = 0;
    solicitudInsertada = null;

    await crearSolicitudReserva(14, {
        id_categoria: 3,
        f_entrada: "2099-12-10",
        f_salida: "2099-12-12",
        cantidad_huespedes: 2,
        nombre_contacto: "Luis Huamán",
        email_contacto: "LUIS@example.com",
        telefono_contacto: "987654321",
        mensaje: "Llegaremos por la noche."
    });

    assert.deepEqual(solicitudInsertada, {
        tipo: "RESERVA",
        id_usuario: 14,
        id_cliente: null,
        id_categoria: 3,
        f_entrada: "2099-12-10",
        f_salida: "2099-12-12",
        cantidad_huespedes: 2,
        nombre_contacto: "Luis Huamán",
        email_contacto: "luis@example.com",
        telefono_contacto: "987654321",
        mensaje: "Llegaremos por la noche.",
        estado: "PENDIENTE"
    });
    assert.equal(llamadas.includes("cliente"), false);
    assert.equal(llamadas.includes("persona"), false);
});
