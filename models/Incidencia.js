const mongoose = require('mongoose');

const incidenciaSchema = new mongoose.Schema({
  anfitrion: { 
    type: String, 
    required: true 
  },
  mensaje: { 
    type: String, 
    required: true 
  },
  estado: { 
    type: String, 
    enum: ['pendiente', 'resuelto'], 
    default: 'pendiente' 
  }
  
}, { timestamps: true });

module.exports = mongoose.model('Incidencia', incidenciaSchema);