const express = require('express');
const router = express.Router();
const eventController = require('../controllers/event.controller');
const { verificarRol } = require('../middlewares/auth.middleware');
const regalosRoutes = require('./regalos');
const cuotasRoutes = require('./cuotas');
const mesasRoutes = require('./mesas');
const itinerariosRoutes = require('./itinerarios');
const menuRoutes = require('./menu');
const avisosRoutes = require('./avisos');
const musicaRoutes = require('./musica');
const insumosRoutes = require('./insumos');
const recuerdosRoutes = require('./recuerdos');
const presupuestosRoutes = require('./presupuestos');
const checkinRoutes = require('./checkin');
const transporteRoutes = require('./transporte');
const encuestasRoutes = require('./encuestas');

// 🔒 BLOQUEADO: /todos vuelve a ser exclusivo del administrador global
router.get('/todos', verificarRol(['administrador']), eventController.obtenerTodosLosEvents);

// 🛡️ SEGURO: El anfitrión solo pide el suyo, Node filtra por su JWT en el servidor
router.get('/mio', verificarRol(['anfitrion']), eventController.obtenerMiEvent);

// Crear evento protegido por rol de organizador/anfitrión
router.post('/', verificarRol(['anfitrion', 'administrador']), eventController.crearEvent);

// RF-12, RF-13, RF-14: Ruta protegida para editar datos/estados
router.put('/:id', verificarRol(['anfitrion', 'administrador']), eventController.actualizarEvent);

// 🗑️ ELIMINAR EVENTO (Para que funcione el botón que tu colega pondrá en el Frontend)
router.delete('/:id', verificarRol(['anfitrion', 'administrador']), eventController.eliminarEvent);

// RF-11: RUTA PÚBLICA - Cualquier invitado con el link (slug) puede entrar
router.get('/publico/:slug', eventController.obtenerPorSlug);

// NUEVO: RUTA PÚBLICA para que el invitado confirme su asistencia (Genera el QR en el Front)
router.post('/publico/:eventoId/registro', eventController.registroPublicoInvitado);

// NUEVO: RUTA PÚBLICA para registrar el check-in del invitado (Valida el QR)
router.post('/publico/:eventoId/checkin', eventController.registrarCheckIn);


// --- GESTIÓN DE INVITADOS (RF-15 al RF-20) ---
// Obtener todos los invitados del evento del usuario logueado
router.get('/mio/invitados', verificarRol(['anfitrion']), eventController.obtenerInvitados);

// Agregar un invitado manualmente uno por uno (RF-16)
router.post('/mio/invitados', verificarRol(['anfitrion']), eventController.agregarInvitado);

// Editar datos o estado de confirmación de un invitado (RF-18 y RF-20)
router.put('/mio/invitados/:invitadoId', verificarRol(['anfitrion']), eventController.actualizarInvitado);

// Eliminar un invitado de la lista (RF-19)
router.delete('/mio/invitados/:invitadoId', verificarRol(['anfitrion']), eventController.eliminarInvitado);

// 📊 RF-17: Importación masiva de invitados desde un array JSON procesado
router.post('/mio/invitados/importar', verificarRol(['anfitrion']), eventController.importarInvitados);

// Obtener todos los eventos de un anfitrión logueado
router.get('/mis-eventos/todos', verificarRol(['anfitrion']), eventController.obtenerMisEventos);

// ==========================================
// 🔌 CONEXIÓN DE MÓDULOS DINÁMICOS
// ==========================================
router.use('/:eventoId/regalos', regalosRoutes);
router.use('/:eventoId/cuotas', cuotasRoutes);
router.use('/:eventoId/mesas', mesasRoutes); 
router.use('/:eventoId/itinerarios', itinerariosRoutes);
router.use('/:eventoId/menu', menuRoutes);
router.use('/:eventoId/avisos', avisosRoutes);
router.use('/:eventoId/musica', musicaRoutes);
router.use('/:eventoId/insumos', insumosRoutes);
router.use('/:eventoId/recuerdos', recuerdosRoutes);
router.use('/:eventoId/presupuestos', presupuestosRoutes);
router.use('/:eventoId/checkin', checkinRoutes);
router.use('/:eventoId/transporte', transporteRoutes);
router.use('/:eventoId/encuestas', encuestasRoutes);

// Agrega esta línea para que Laravel pueda consultar invitados por ID
router.get('/:id/invitados', verificarRol(['administrador']), eventController.obtenerInvitadosPorId);

// 🚀 EXPORTACIÓN AL FINAL DE TODO (Muy importante)
module.exports = router;
