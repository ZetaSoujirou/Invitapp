const express = require('express');
const router = express.Router({ mergeParams: true });
const encuestasController = require('../controllers/encuestas.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Requiere que el módulo esté activo
router.use(verificarModuloActivo('encuestas'));

// Ver encuestas (Público)
router.get('/', encuestasController.obtenerEncuestas);

// Votar (Público)
router.put('/:encuestaId/votar', encuestasController.votar);

// RUTAS PRIVADAS (Anfitrión y Co-organizador)
router.use(verificarRol(['anfitrion', 'administrador']), verificarPermisosEvento(['anfitrion', 'co_organizador']));

// Crear encuesta
router.post('/', encuestasController.crearEncuesta);

// Abrir/Cerrar
router.put('/:encuestaId/estado', encuestasController.cambiarEstado);

// Eliminar
router.delete('/:encuestaId', encuestasController.eliminarEncuesta);

module.exports = router;
