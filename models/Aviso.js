const mongoose = require('mongoose');

const avisoSchema = new mongoose.Schema({
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    titulo: {
        type: String,
        required: true,
        trim: true
    },
    mensaje: {
        type: String,
        required: true,
        trim: true
    },
    importancia: {
        type: String,
        enum: ['normal', 'urgente'],
        default: 'normal' // Ayuda al frontend a saber si usar color normal o alerta roja
    }
}, { timestamps: true });

module.exports = mongoose.model('Aviso', avisoSchema);
