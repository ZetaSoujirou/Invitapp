const mongoose = require('mongoose');

const itinerarioSchema = new mongoose.Schema({
    // Enlace al evento principal
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    
    // Lista de momentos del evento ordenados
    actividades: [{
        hora: { 
            type: String, 
            required: true,
            trim: true // Ej: "19:00" o "19:00 hrs"
        },
        titulo: { 
            type: String, 
            required: true,
            trim: true
        },
        descripcion: { 
            type: String, 
            default: '' 
        },
        icono: { 
            type: String, 
            default: 'clock' // Le damos una pista a Laravel de qué ícono usar
        }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Itinerario', itinerarioSchema);
