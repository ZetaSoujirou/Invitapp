const express = require('express');
const router = express.Router();
const invitadosController = require('../controllers/invitados.controller');

router.put('/:id/asistencia', invitadosController.actualizarAsistencia);

module.exports = router;
