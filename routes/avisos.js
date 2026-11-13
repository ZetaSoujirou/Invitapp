const express = require('express');
const router = express.Router({ mergeParams: true });
const avisosController = require('../controllers/avisos.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Requiere que el evento soporte el módulo "avisos"
router.use(verificarModuloActivo('avisos'));

// Leer el muro de avisos (Público)
router.get('/', avisosController.obtenerAvisos);

// Publicar en el muro (Protegido)
router.post('/', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    avisosController.crearAviso
);

// Borrar un aviso (Protegido)
router.delete('/:avisoId', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    avisosController.eliminarAviso
);

module.exports = router;
