const mongoose = require('mongoose');

const checkInSchema = new mongoose.Schema({
    eventoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    invitadoId: { type: String, required: true }, // El ID del invitado embebido
    nombre_invitado: { type: String, required: true },
    hora_ingreso: { type: Date, default: Date.now }
});

module.exports = mongoose.model('CheckIn', checkInSchema);
