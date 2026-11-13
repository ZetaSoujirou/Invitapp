const mongoose = require('mongoose');

const mesaSchema = new mongoose.Schema({
    // Enlace obligatorio al evento (el matrimonio/fiesta)
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    
    // Nombre de la mesa (ej: "Familia Novia", "Amigos de la U")
    nombre: {
        type: String,
        required: true,
        trim: true
    },
    
    // Capacidad máxima de sillas en esta mesa
    capacidad: {
        type: Number,
        required: true,
        default: 8
    },

    // Lista de invitados sentados en esta mesa
    invitados_asignados: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Invitado' // Suponiendo que tienes un modelo Invitado
    }]

}, { timestamps: true });

// Validación automática: No se puede asignar más gente que la capacidad de la mesa
mesaSchema.pre('save', function(next) {
    if (this.invitados_asignados.length > this.capacidad) {
        return next(new Error('La cantidad de invitados supera la capacidad de la mesa.'));
    }
    next();
});

module.exports = mongoose.model('Mesa', mesaSchema);
