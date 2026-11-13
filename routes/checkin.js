const express = require('express');
const router = express.Router({ mergeParams: true });
const checkinController = require('../controllers/checkin.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

router.use(verificarModuloActivo('checkin'));

// Solo los organizadores o porteros pueden ver la lista y escanear QRs
router.get('/', verificarRol(['anfitrion']), verificarPermisosEvento(['anfitrion', 'co_organizador', 'proveedor']), checkinController.obtenerListaPuerta);
router.post('/escanear', verificarRol(['anfitrion']), verificarPermisosEvento(['anfitrion', 'co_organizador', 'proveedor']), checkinController.escanearQR);

module.exports = router;
