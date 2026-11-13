const express = require('express');
const router = express.Router({ mergeParams: true });
const itinerariosController = require('../controllers/itinerarios.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Exige que el evento soporte el módulo "itinerario"
router.use(verificarModuloActivo('itinerario'));

// Ver la línea de tiempo (Público para los invitados)
router.get('/', itinerariosController.obtenerItinerario);

// Agregar una nueva actividad al cronograma (Protegido: Anfitriones y Co-organizadores)
router.post('/', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    itinerariosController.agregarActividad
);

// Eliminar una actividad (Protegido)
router.delete('/:actividadId', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    itinerariosController.eliminarActividad
);

module.exports = router;
