const express = require("express");

const controller = require("../controllers/portalPublicoController");
const requireAuth = require("../middleware/requireAuth");
const requireAdmin = require("../middleware/requireAdmin");

const router = express.Router();
router.use(requireAuth, requireAdmin);
router.get("/catalogo", controller.obtenerCatalogoAdministracion);
router.patch("/:tipo/:id/publicacion", controller.actualizarPublicacionPortal);
router.patch(
    "/categorias/:id/descripcion",
    controller.actualizarDescripcionCategoriaPortal
);

module.exports = router;
