const Event = require('../models/Event');

/**
 * Middleware para verificar si un módulo específico (ej: 'regalos', 'cuotas') 
 * está activado en la base de datos para el evento actual.
 */
const verificarModuloActivo = (moduloRequerido) => {
    return async (req, res, next) => {
        try {
            // Obtenemos el ID del evento desde los parámetros de la URL
            const eventoId = req.params.eventoId || req.params.id;

            if (!eventoId) {
                return res.status(400).json({ mensaje: 'ID de evento no proporcionado en la ruta.' });
            }

            // Buscamos el evento en la base de datos
            const evento = await Event.findById(eventoId);

            if (!evento) {
                return res.status(404).json({ mensaje: 'Evento no encontrado.' });
            }

            // 🌟 LA MAGIA DINÁMICA: Verificamos si el usuario encendió este módulo
            if (evento.modulos_activos && evento.modulos_activos.includes(moduloRequerido)) {
                return next(); // ¡Luz verde! El módulo está activado
            } else {
                return res.status(403).json({ 
                    mensaje: `Acceso denegado. El módulo '${moduloRequerido}' no está activado para este evento.` 
                });
            }
        } catch (error) {
            return res.status(500).json({ 
                mensaje: 'Error de servidor al verificar los módulos del evento', 
                error: error.message 
            });
        }
    };
};

module.exports = { verificarModuloActivo };
