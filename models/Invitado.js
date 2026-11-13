const mongoose = require('mongoose');

const invitadoSchema = new mongoose.Schema({
  nombre: { 
    type: String, 
    required: true 
  },
  correo: { 
    type: String, 
    required: true, 
    unique: true // Evita que el mismo correo llene la lista de asistencia múltiples veces
  },

  tokenAcceso: { 
        type: String, 
        unique: true, 
        sparse: true // Permite que invitados antiguos no choquen si no tienen token
    },
    passwordOpcional: { 
        type: String, 
        default: null 
    },
  
  // 📊 EVOLUCIONADO (RF-51): Reemplaza al booleano para soportar: Confirmados, Rechazados y Pendientes
  estadoAsistencia: { 
    type: String, 
    enum: ['confirmado', 'rechazado', 'pendiente'], 
    default: 'pendiente' // Al crearse la lista, todos parten en espera
  },
  
  // 🔗 MANTENIDO INTACTO: Tu excelente conexión con la tabla de regalos
  regaloSeleccionado: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: 'Regalo', 
    default: null 
  },

  // 📢 NUEVO (RF-54): Flag de control para saber a quién ya se le despachó el recordatorio
  recordatorioEnviado: {
    type: Boolean,
    default: false
  }
}, { 
  timestamps: true // Nos da 'createdAt' y 'updatedAt' de forma nativa para auditoría cronológica
});

module.exports = mongoose.model('Invitado', invitadoSchema);