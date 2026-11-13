const { enviarCorreoConfirmacion } = require('../utils/mailer');
const Invitado = require('../models/Invitado'); 
const Event = require('../models/Event'); 

// RF-50: Confirmar Asistencia y Enviar Correo
exports.actualizarAsistencia = async (req, res) => {
    try {
        const { id } = req.params;
        const { estadoAsistencia } = req.body;

        // ESPÍA 1: Verificamos qué llega exactamente desde Laravel
        console.log(`\n[Backend] Petición recibida para el invitado ID: ${id}`);
        console.log(`[Backend] Estado recibido: [${estadoAsistencia}]`);

        const invitadoActualizado = await Invitado.findByIdAndUpdate(
            id,
            { estadoAsistencia: estadoAsistencia },
            { returnDocument: 'after' } // ¡Esto arregla la advertencia amarilla!
        );

        if (!invitadoActualizado) {
            console.log(`[Backend] ❌ Invitado no encontrado en la base de datos.`);
            return res.status(404).json({ mensaje: "Invitado no encontrado" });
        }

        console.log(`[Backend] BD actualizada. Invitado: ${invitadoActualizado.nombre}, Correo: ${invitadoActualizado.correo}`);

        // =========================================================================
        // 🔥 INTEGRACIÓN EN TIEMPO REAL (SOCKET.IO) 
        // =========================================================================
        try {
            // Buscamos el Evento en MongoDB usando el modelo Evento (guardado en la variable Evento)
            const elEvento = await Event.findById(invitadoActualizado.eventoId);
            const slugCelebracion = elEvento ? elEvento.slug : '';

            // Armamos el objeto exacto que los JS del Admin están esperando leer
            const datosParaRealTime = {
                eventoId: invitadoActualizado.eventoId,
                slug: slugCelebracion,
                nombre: invitadoActualizado.nombre,
                correo: invitadoActualizado.correo,
                estadoAsistencia: invitadoActualizado.estadoAsistencia
            };

            // Emitimos por el canal global de sockets
            if (req.io) {
                req.io.emit('nuevo-invitado', datosParaRealTime);
                console.log(`[Backend] 🚀 [Socket.io] Notificación enviada al Admin para el evento: /e/${slugCelebracion}`);
            } else {
                console.log(`[Backend] ⚠️ [Socket.io] req.io no está disponible en esta petición.`);
            }
        } catch (socketError) {
            console.error("❌ Error interno al procesar el Socket.io:", socketError.message);
        }
        // =========================================================================

        // Verificamos si entra al bloque del correo (Se mantiene intacto)
        if (estadoAsistencia === 'confirmado' || estadoAsistencia === 'rechazado') {
            console.log(`[Backend] 🚀 Estado válido. Disparando función de correo...`);
            enviarCorreoConfirmacion(
                invitadoActualizado.correo, 
                invitadoActualizado.nombre, 
                estadoAsistencia
            );
        } else {
            console.log(`[Backend] ⚠️ No se manda correo porque el estado es: ${estadoAsistencia}`);
        }

        res.status(200).json({
            mensaje: "Asistencia actualizada",
            invitado: invitadoActualizado
        });

    } catch (error) {
        console.error("❌ Error en el servidor:", error.message);
        res.status(500).json({ mensaje: "Error en el servidor", error: error.message });
    }
};