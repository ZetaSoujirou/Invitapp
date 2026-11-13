const express = require('express');
// 🌟 CLAVE: mergeParams en true permite que esta ruta lea el eventoId de la URL principal
const router = express.Router({ mergeParams: true });
const regalosController = require('../controllers/regalos.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const { verificarPermisosEvento } = require('../middlewares/eventRole.middleware');
const { verificarModuloActivo } = require('../middlewares/moduleValidator');

// ==========================================
// 🛡️ ESCUDO DE MÓDULO ACTIVADO AQUÍ
// ==========================================
// Exige que el evento actual soporte "regalos" (ej: bloquea asados)
router.use(verificarModuloActivo('regalos'));

// 1. RUTAS PÚBLICAS
// Ver catálogo completo (RF-35)
router.get('/', regalosController.obtenerRegalos);

// 2. RUTAS DE INTERACCIÓN (INVITADOS Y ANFITRIONES)
// Reservar unidades con descuento automático de stock (RF-31 y RF-32)
router.put('/:id/reservar', verificarRol(['invitado', 'anfitrion', 'administrador']), regalosController.reservarRegalo);

// 3. RUTAS PROTEGIDAS / ADMINISTRATIVAS (SOLO ANFITRIÓN, CO-ORGANIZADORES Y ADMIN)
// Crear nuevo regalo sugerido (RF-23)
router.post('/', 
    verificarRol(['administrador', 'anfitrion']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    regalosController.crearRegalo
);

// Editar datos básicos si no posee reservas activas (RF-33)
router.put('/:id/editar', 
    verificarRol(['administrador', 'anfitrion']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    regalosController.editarRegalo
);

// Eliminar regalos que no estén reservados (RF-34)
router.delete('/:id', 
    verificarRol(['administrador', 'anfitrion']), 
    verificarPermisosEvento(['anfitrion', 'co_organizador']), 
    regalosController.eliminarRegalo
);

module.exports = router;
