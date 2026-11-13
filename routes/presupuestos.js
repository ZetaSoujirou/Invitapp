const express = require('express');
const router = express.Router({ mergeParams: true });
const ppController = require('../controllers/presupuestos.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

router.use(verificarModuloActivo('presupuesto'));

// TODO ES PRIVADO SOLO PARA ANFITRIONES
router.use(verificarRol(['anfitrion', 'administrador']), verificarPermisosEvento(['anfitrion', 'co_organizador']));

router.get('/', ppController.obtenerPresupuesto);
router.put('/total', ppController.actualizarTotal);
router.post('/gasto', ppController.agregarGasto);
router.delete('/gasto/:gastoId', ppController.eliminarGasto);

module.exports = router;
