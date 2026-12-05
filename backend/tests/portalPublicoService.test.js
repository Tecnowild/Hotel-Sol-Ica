const test = require("node:test");
const assert = require("node:assert/strict");

const {
    actualizarDescripcionCategoriaPortal,
    actualizarPublicacionPortal,
    habitacionAptaParaConsulta,
    validarDatosContacto,
    validarDatosHuesped,
    validarFechasReserva
} = require("../services/portalPublicoService");

test("validates public booking dates and requires an actual future stay", () => {
    assert.doesNotThrow(() =>
        validarFechasReserva("2026-12-10", "2026-12-12", "2026-12-01")
    );
    assert.throws(
        () => validarFechasReserva("2026-02-30", "2026-03-02", "2026-02-01"),
        /fechas válidas/
    );
    assert.throws(
        () => validarFechasReserva("2026-11-30", "2026-12-02", "2026-12-01"),
        /no puede ser anterior/
    );
    assert.throws(
        () => validarFechasReserva("2026-12-10", "2026-12-10", "2026-12-01"),
        /posterior a la entrada/
    );
});

test("checks half-open date overlaps and excludes rooms under maintenance", () => {
    const habitacion = {
        id_habitacion: 7,
        estado_nombre: "DISPONIBLE"
    };
    const estanciaActiva = [{
        id_habitacion: 7,
        f_entrada: "2026-12-10",
        f_salida: "2026-12-12",
        f_salidac: null
    }];

    assert.equal(
        habitacionAptaParaConsulta(habitacion, estanciaActiva, "2026-12-12", "2026-12-14"),
        true
    );
    assert.equal(
        habitacionAptaParaConsulta(habitacion, estanciaActiva, "2026-12-11", "2026-12-13"),
        false
    );
    assert.equal(
        habitacionAptaParaConsulta(
            { ...habitacion, estado_nombre: "MANTENIMIENTO" },
            [],
            "2026-12-11",
            "2026-12-13"
        ),
        false
    );
});

test("validates anonymous contact form data before storage", () => {
    assert.deepEqual(
        validarDatosContacto({
            nombre: "Ana Huamán",
            email: "ana@example.com",
            telefono: "987654321",
            mensaje: "Quisiera consultar una fecha."
        }),
        {
            nombre: "Ana Huamán",
            email: "ana@example.com",
            telefono: "987654321",
            mensaje: "Quisiera consultar una fecha."
        }
    );
    assert.throws(
        () => validarDatosContacto({
            nombre: "A",
            email: "correo-inválido",
            mensaje: "Hola"
        }),
        /nombre de entre/
    );
});

test("validates guest contact details on a reservation independently from account profile data", () => {
    assert.deepEqual(
        validarDatosHuesped({
            nombre_contacto: "  Ana Huamán  ",
            email_contacto: " ANA@example.com ",
            telefono_contacto: "987654321",
            mensaje: "Llegaremos por la noche."
        }),
        {
            nombre_contacto: "Ana Huamán",
            email_contacto: "ana@example.com",
            telefono_contacto: "987654321",
            mensaje: "Llegaremos por la noche."
        }
    );
    assert.throws(
        () => validarDatosHuesped({
            nombre_contacto: "",
            email_contacto: "ana@example.com"
        }),
        /nombre de huésped/
    );
    assert.throws(
        () => validarDatosHuesped({
            nombre_contacto: "Ana Huamán",
            email_contacto: "correo-inválido"
        }),
        /correo electrónico válido para el huésped/
    );
});

test("validates administrator publication changes before issuing database writes", async () => {
    await assert.rejects(
        actualizarPublicacionPortal("servicio", 1, "true"),
        /debe ser verdadero o falso/
    );
    await assert.rejects(
        actualizarPublicacionPortal("usuario", 1, true),
        /tipo de elemento indicado no es válido/
    );
    await assert.rejects(
        actualizarDescripcionCategoriaPortal(1, "x".repeat(1001)),
        /no puede superar los 1000 caracteres/
    );
});
