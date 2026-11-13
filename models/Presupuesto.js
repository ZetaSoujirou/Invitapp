const mongoose = require('mongoose');

const presupuestoSchema = new mongoose.Schema({
    eventoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    presupuesto_total: { type: Number, default: 0 },
    gastos: [{
        descripcion: { type: String, required: true },
        monto: { type: Number, required: true },
        categoria: { type: String, default: 'General' }, // Ej: "Comida", "Local", "Música"
        fecha: { type: Date, default: Date.now }
    }]
}, { timestamps: true });

module.exports = mongoose.model('Presupuesto', presupuestoSchema);
