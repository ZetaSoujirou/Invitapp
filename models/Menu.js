const mongoose = require('mongoose');

const menuSchema = new mongoose.Schema({
    // Enlace al evento
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    
    // Las opciones que el anfitrión ofrece (ej: ["Asado tradicional", "Menú Vegano", "Menú Infantil"])
    opciones_platos: [{
        type: String,
        trim: true
    }],

    // La lista de lo que eligió cada invitado
    selecciones: [{
        nombre_invitado: { 
            type: String, 
            required: true 
        },
        opcion_elegida: { 
            type: String,
            required: true
        },
        restricciones_alergias: { 
            type: String, 
            default: 'Ninguna' 
        },
        fecha_eleccion: { 
            type: Date, 
            default: Date.now 
        }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Menu', menuSchema);
