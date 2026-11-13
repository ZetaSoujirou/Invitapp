const express = require('express');
const router = express.Router({ mergeParams: true });
const transporteController = require('../controllers/transporte.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Requiere módulo activo
router.use(verificarModuloActivo('transporte'));

// Ver autos (Público)
router.get('/', transporteController.obtenerAutos);

// Ofrecer un auto (Público)
router.post('/', transporteController.ofrecerAuto);

// Pedir asiento (Público)
router.put('/:autoId/asiento', transporteController.pedirAsiento);

// Bajarse del auto (Público)
router.delete('/:autoId/asiento', transporteController.cancelarAsiento);

// Eliminar el auto (Protegido para organizadores)
router.delete('/:autoId', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    transporteController.eliminarAuto
);

module.exports = router;
