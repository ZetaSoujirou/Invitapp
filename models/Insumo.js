const mongoose = require('mongoose');

const insumoSchema = new mongoose.Schema({
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    // Lo que se necesita (Ej: "Hielo", "Cervezas", "Carne")
    nombre: {
        type: String,
        required: true,
        trim: true
    },
    // Cuánto se necesita (Ej: "3 bolsas", "2 packs", "2 kilos")
    cantidad_requerida: {
        type: String,
        required: true,
        trim: true
    },
    // Para saber si ya se juntó todo
    estado: {
        type: String,
        enum: ['pendiente', 'completado'],
        default: 'pendiente'
    },
    // Lista de los héroes que se ofrecen a llevarlo
    responsables: [{
        nombre_invitado: { 
            type: String, 
            required: true 
        },
        cantidad_aportada: { 
            type: String, 
            required: true // Ej: "Yo llevo 1 pack"
        },
        fecha_compromiso: { 
            type: Date, 
            default: Date.now 
        }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Insumo', insumoSchema);
