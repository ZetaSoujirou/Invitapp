const mongoose = require('mongoose');

// ========================================================
// SUBESQUEMA: Estructura interna para cada Invitado (Universal)
// ========================================================
const InvitadoSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: true,
        trim: true
    },
    correo: {
        type: String,
        default: '',
        trim: true,
        lowercase: true
    },
    estadoConfirmacion: {
        type: String,
        enum: ['pendiente', 'confirmado', 'rechazado', 'sin respuesta'],
        default: 'pendiente'
    },
    // 🌟 NUEVO CAMPO: Registra la hora exacta en que la cámara lee el QR
    horaLlegada: {
        type: Date,
        default: null
    }
});

// ========================================================
// ESQUEMA PRINCIPAL: Evento Universal y Modular
// ========================================================
const EventSchema = new mongoose.Schema({
    organizadorId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true
    },

    // Múltiples dueños y personal de apoyo
    co_organizadores: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario'
    }],
    proveedores: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario'
    }],
    
    // 🌟 ACTUALIZADO: Se agregó 'personalizado' para abarcar cualquier celebración
    tipo_evento: {
        type: String,
        enum: ['babyshower', 'matrimonio', 'asado', 'cumpleanos', 'personalizado'],
        required: true
    },

    // Datos comunes para cualquier evento
    fecha: { type: Date, required: true },
    hora: { type: String, required: true },
    lugar: { type: String, required: true },
    direccion: { type: String, required: true },
    mensajeBienvenida: { type: String },
    descripcion: { type: String },

    // URL Única (Slug de acceso público)
    slug: { 
        type: String, 
        required: true, 
        unique: true 
    },

    // Estado de la página
    estado: { 
        type: String, 
        enum: ['publicado', 'oculto', 'cerrado'], 
        default: 'publicado' // 🌟 CAMBIO: Ahora todo evento nace público por defecto
    },

    // Personalización básica
    configVisual: {
        imagenPrincipal: { type: String, default: '' },
        colorTema: { type: String, default: '#4f46e5' } 
    },

    // Colección de invitados embebida
    invitados: [InvitadoSchema],

    // El motor dinámico del Backend (Caja comodín NoSQL)
    configuracion_modulos: {
        type: mongoose.Schema.Types.Mixed,
        default: {}
    },

    // 🌟 NUEVO Y EN SU LUGAR: Los interruptores que el usuario enciende en su evento
    modulos_activos: [{
        type: String,
        enum: ['regalos', 'cuota', 'mesas', 'itinerario', 'menu', 'avisos', 'musica', 'insumos', 'galeria', 'transporte', 'encuestas']
    }]

}, { timestamps: true });

// Exportamos el modelo
module.exports = mongoose.model('Event', EventSchema);

