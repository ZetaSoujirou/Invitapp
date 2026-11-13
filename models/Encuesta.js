const mongoose = require('mongoose');

const encuestaSchema = new mongoose.Schema({
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    pregunta: {
        type: String,
        required: true,
        trim: true // Ej: "¿Qué destilado prefieren para la barra?"
    },
    estado: {
        type: String,
        enum: ['abierta', 'cerrada'],
        default: 'abierta' // El anfitrión puede cerrarla cuando ya no quiera más votos
    },
    // Las opciones disponibles y su contador
    opciones: [{
        texto: { type: String, required: true },
        votos: { type: Number, default: 0 }
    }],
    // Registro de quién ya votó (para que no hagan trampa)
    votantes: [{
        nombre_invitado: { type: String, required: true },
        opcionId: { type: mongoose.Schema.Types.ObjectId },
        fecha_voto: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Encuesta', encuestaSchema);
