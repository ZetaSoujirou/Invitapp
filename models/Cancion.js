const mongoose = require('mongoose');

const cancionSchema = new mongoose.Schema({
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    invitado_nombre: {
        type: String,
        required: true,
        trim: true
    },
    titulo: {
        type: String,
        required: true,
        trim: true
    },
    artista: {
        type: String,
        required: true,
        trim: true
    },
    enlace: {
        type: String,
        default: '' // Opcional: Link de Spotify o YouTube
    },
    estado: {
        type: String,
        enum: ['pendiente', 'aprobada', 'rechazada'],
        default: 'pendiente' // El DJ o anfitrión decide si la pone o no
    }
}, { timestamps: true });

module.exports = mongoose.model('Cancion', cancionSchema);
