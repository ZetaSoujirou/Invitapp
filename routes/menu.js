const express = require('express');
const router = express.Router({ mergeParams: true });
const menuController = require('../controllers/menu.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// 🛡️ ESCUDO: Solo funciona en eventos que soporten el módulo "menu"
router.use(verificarModuloActivo('menu'));

// Ver las opciones del menú (Público para los invitados)
router.get('/', menuController.obtenerMenu);

// Configurar los platos disponibles (Protegido: Anfitriones y Co-organizadores)
router.post('/configurar', 
    verificarRol(['anfitrion', 'administrador']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    menuController.configurarOpciones
);

// Registrar la elección de un invitado y sus alergias (Público)
router.post('/eleccion', menuController.registrarEleccion);

module.exports = router;
