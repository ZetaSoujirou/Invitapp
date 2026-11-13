const mongoose = require('mongoose');

const cuotaSchema = new mongoose.Schema({
    // Enlace obligatorio al evento (el asado)
    eventoId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
        required: true
    },
    
    // El presupuesto total que se necesita juntar
    monto_total: {
        type: Number,
        required: true,
        default: 0
    },
    
    // Lo que debe pagar cada invitado (puede ser automático o manual)
    monto_por_persona: {
        type: Number,
        required: true,
        default: 0
    },

    // Dónde deben depositar los invitados
    datos_bancarios: {
        banco: { type: String, required: true },
        tipo_cuenta: { type: String, required: true },
        numero_cuenta: { type: String, required: true },
        rut: { type: String, required: true },
        correo: { type: String }
    },

    // La lista de quién ya pagó y quién debe
    aportantes: [
        {
            invitadoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Invitado' },
            nombre: { type: String, required: true },
            monto_pagado: { type: Number, default: 0 },
            estado_pago: { 
                type: String, 
                enum: ['pendiente', 'pagado', 'parcial'], 
                default: 'pendiente' 
            },
            fecha_pago: { type: Date }
        }
    ]
}, { timestamps: true });

module.exports = mongoose.model('Cuota', cuotaSchema);
