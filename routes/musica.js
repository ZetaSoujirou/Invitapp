const express = require('express');
const router = express.Router({ mergeParams: true });
const musicaController = require('../controllers/musica.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Requiere que el evento soporte el módulo "musica"
router.use(verificarModuloActivo('musica'));

// Ver todas las sugerencias (Público)
router.get('/', musicaController.obtenerPlaylist);

// Sugerir una canción (Público)
router.post('/sugerir', musicaController.sugerirCancion);

// Aprobar o rechazar canción (Protegido)
router.put('/:cancionId/estado', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    musicaController.gestionarCancion
);

// Borrar canción (Protegido)
router.delete('/:cancionId', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    musicaController.eliminarCancion
);

module.exports = router;
