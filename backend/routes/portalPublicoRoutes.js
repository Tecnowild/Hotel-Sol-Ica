const express = require("express");
const { rateLimit } = require("express-rate-limit");

const controller = require("../controllers/portalPublicoController");
const requireAuth = require("../middleware/requireAuth");
const requireCliente = require("../middleware/requireCliente");
const requireRecepcion = require("../middleware/requireRecepcion");

const router = express.Router();

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
});

router.get("/catalogo", rateLimit({
    windowMs: 60 * 1000,
    limit: 60,
    standardHeaders: "draft-8",
    legacyHeaders: false
}), controller.obtenerCatalogo);

router.get("/disponibilidad", rateLimit({
    windowMs: 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false
}), controller.obtenerDisponibilidad);

router.post("/contacto", rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Se alcanzó el límite de mensajes. Inténtalo nuevamente más tarde."
    }
}), controller.crearContacto);

router.post("/cliente/reservas", requireAuth, requireCliente, rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false
}), controller.crearReserva);

router.get(
    "/cliente/solicitudes",
    requireAuth,
    requireCliente,
    controller.obtenerSolicitudesCliente
);

router.get(
    "/personal/solicitudes",
    requireAuth,
    requireRecepcion,
    controller.obtenerSolicitudesPersonal
);

router.patch(
    "/personal/solicitudes/:id/estado",
    requireAuth,
    requireRecepcion,
    controller.actualizarEstadoSolicitud
);

module.exports = router;
