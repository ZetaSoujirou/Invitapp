const express = require('express');
const router = express.Router({ mergeParams: true });
const mesasController = require('../controllers/mesas.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Solo funciona en eventos que soporten el módulo "mesas" (ej: matrimonios)
router.use(verificarModuloActivo('mesas'));

// Ver el plano de mesas (Público/Anfitriones)
router.get('/', mesasController.obtenerMesas);

// Crear una mesa (Protegido)
router.post('/', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    mesasController.crearMesa
);

// Sentar a un invitado en la mesa (Protegido)
router.put('/:mesaId/asignar', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    mesasController.asignarInvitado
);

module.exports = router;
