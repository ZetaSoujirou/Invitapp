const mongoose = require('mongoose');

const transporteSchema = new mongoose.Schema({
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    nombre_conductor: {
        type: String,
        required: true,
        trim: true
    },
    punto_partida: {
        type: String,
        required: true,
        trim: true // Ej: "Metro Plaza Egaña", "Centro de Viña"
    },
    hora_salida: {
        type: String,
        required: true // Ej: "19:30"
    },
    cupos_totales: {
        type: Number,
        required: true,
        min: 1
    },
    cupos_disponibles: {
        type: Number,
        required: true
    },
    pasajeros: [{
        nombre_invitado: { 
            type: String, 
            required: true 
        },
        fecha_reserva: { 
            type: Date, 
            default: Date.now 
        }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Transporte', transporteSchema);
