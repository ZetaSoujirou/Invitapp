const express = require('express');
const router = express.Router({ mergeParams: true });
const insumosController = require('../controllers/insumos.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Requiere que el evento soporte el módulo "insumos"
router.use(verificarModuloActivo('insumos'));

// Ver qué falta llevar (Público)
router.get('/', insumosController.obtenerInsumos);

// Pedir que traigan algo (Protegido)
router.post('/', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    insumosController.crearInsumo
);

// Comprometerse a llevar algo (Público)
router.put('/:insumoId/yo-llevo', insumosController.ofrecerseLlevar);

// Eliminar petición (Protegido)
router.delete('/:insumoId', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    insumosController.eliminarInsumo
);

module.exports = router;
