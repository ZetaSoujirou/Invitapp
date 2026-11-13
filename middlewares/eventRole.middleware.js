const Event = require('../models/Event');

exports.verificarPermisosEvento = (rolesPermitidos) => {
    return async (req, res, next) => {
        try {
            const eventoId = req.params.eventoId || req.params.id || req.body.eventoId;
            const userId = req.usuario.id || req.usuario._id;

            // Si el validador de módulos ya buscó el evento, lo reusamos. Si no, lo buscamos.
            const evento = req.eventoValidado || await Event.findById(eventoId);
            
            if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado.' });

            let rolUsuarioEnEvento = 'invitado'; // Rol base

            // Evaluamos la jerarquía del usuario en este evento específico
            if (evento.organizadorId.toString() === userId.toString()) {
                rolUsuarioEnEvento = 'anfitrion';
            } else if (evento.co_organizadores && evento.co_organizadores.includes(userId)) {
                rolUsuarioEnEvento = 'co_organizador';
            } else if (evento.proveedores && evento.proveedores.includes(userId)) {
                rolUsuarioEnEvento = 'proveedor';
            }

            // ¿El rol actual tiene permitido usar esta ruta?
            if (!rolesPermitidos.includes(rolUsuarioEnEvento)) {
                return res.status(403).json({ 
                    mensaje: `Tu rol de '${rolUsuarioEnEvento}' no tiene permisos suficientes en esta celebración.` 
                });
            }

            // Guardamos el rol en la request por si el controlador lo necesita
            req.rolEnEvento = rolUsuarioEnEvento;
            next();
        } catch (error) {
            console.error("❌ Error en control de roles:", error);
            res.status(500).json({ mensaje: 'Error interno al verificar permisos del evento.' });
        }
    };
};
