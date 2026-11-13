const mongoose = require('mongoose');

const regaloSchema = new mongoose.Schema({
  // 🌟 CLAVE: Referencia obligatoria para saber a qué evento pertenece este regalo
  eventoId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },

  // RF-24: Nombre del regalo obligatorio (Unificado con Laravel)
  nombre: { 
    type: String, 
    required: true,
    trim: true 
  },
  
  // RF-25: Descripción detallada
  descripcion: { 
    type: String, 
    default: '' 
  },
  
  // RF-26: Imagen referencial del regalo
  url_imagen: { 
    type: String, 
    default: '' 
  },

  // RF-27: Link externo de referencia para la compra
  link_referencia: { 
    type: String, 
    default: '' 
  },

  // RF-29 y RF-30: Clasificación del artículo
  tipo: { 
    type: String, 
    enum: ['unico', 'repetible'], 
    default: 'unico' 
  },

  // RF-28: Cantidad total requerida
  cantidad_solicitada: { 
    type: Number, 
    default: 1 
  },

  // RF-31: Stock disponible en tiempo real
  cantidad_disponible: { 
    type: Number, 
    default: 1 
  },

  // RF-35: Categorías globales del sistema
  categoria: { 
    type: String, 
    default: 'General' 
  },

  // RF-32: Estado global para el bloqueo automático
  estado: { 
    type: String, 
    enum: ['disponible', 'reservado'], 
    default: 'disponible' 
  },

  // Historial de reservas (Soporta múltiples invitados si el regalo es repetible)
  invitado: { type: String, default: '' }, // Compatibilidad simple con Laravel
  lista_invitados: [
    {
      nombre: { type: String },
      correo: { type: String },
      fecha_reserva: { type: Date, default: Date.now }
    }
  ]
}, { timestamps: true });

module.exports = mongoose.model('Regalo', regaloSchema);
