const express = require("express");

const requireAuth = require("../middleware/requireAuth");
const requireAdmin = require("../middleware/requireAdmin");
const { descargar } = require("../controllers/adminRespaldosController");

const router = express.Router();

router.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
}, requireAuth, requireAdmin);
router.get("/", descargar);

module.exports = router;
