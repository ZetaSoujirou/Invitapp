const express = require('express');
const router = express.Router({ mergeParams: true });
const recuerdosController = require('../controllers/recuerdos.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Requiere que el evento soporte el módulo "galeria"
router.use(verificarModuloActivo('galeria'));

// Ver la galería (Público)
router.get('/', recuerdosController.obtenerRecuerdos);

// Subir foto (Público)
router.post('/', recuerdosController.subirRecuerdo);

// Dar like a una foto (Público)
router.put('/:recuerdoId/like', recuerdosController.darLike);

// Borrar foto (Protegido para moderación)
router.delete('/:recuerdoId', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    recuerdosController.eliminarRecuerdo
);

module.exports = router;
