const express = require('express');
const router = express.Router({ mergeParams: true });
const cuotasController = require('../controllers/cuotas.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Solo funciona en eventos que soporten el módulo "cuota" (ej: asados)
router.use(verificarModuloActivo('cuota'));

// Ver los datos de la cuota y el banco (Público para invitados)
router.get('/', cuotasController.obtenerCuota);

// Crear o editar la configuración del banco y montos (Solo dueños del evento)
router.post('/', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    cuotasController.configurarCuota
);

// Registrar que un invitado ya transfirió (Puede hacerlo el invitado o el anfitrión)
router.put('/pagar', cuotasController.registrarPago);

module.exports = router;
