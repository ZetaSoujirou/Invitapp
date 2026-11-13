const mongoose = require('mongoose');

const recuerdoSchema = new mongoose.Schema({
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    nombre_invitado: {
        type: String,
        required: true,
        trim: true
    },
    url_imagen: {
        type: String,
        required: true // El frontend nos mandará el link de la foto ya subida
    },
    mensaje: {
        type: String,
        trim: true,
        default: '' // Un mensajito opcional, ej: "¡Qué gran noche!"
    },
    likes: {
        type: Number,
        default: 0 // Para que los invitados puedan darle "corazón" a las fotos
    }
}, { timestamps: true });

module.exports = mongoose.model('Recuerdo', recuerdoSchema);
