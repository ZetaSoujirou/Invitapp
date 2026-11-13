const Regalo = require('../models/Regalo');
const Event = require('../models/Event');
const nodemailer = require('nodemailer');
const { enviarAvisoOrganizador } = require('../utils/mailer');

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// 1. VER TODOS LOS REGALOS DEL EVENTO ACTUAL (RF-35)
exports.obtenerRegalos = async (req, res) => {
    try {
        // 🛡️ Filtramos para que solo traiga los regalos del evento de la URL
        const lista = await Regalo.find({ eventoId: req.params.eventoId });
        res.json(lista);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener regalos', error: error.message });
    }
};

// 2. CREAR UN REGALO NUEVO EN UN EVENTO (RF-23 al RF-35)
exports.crearRegalo = async (req, res) => {
    try {
        const { nombre, tipo } = req.body;
        const { eventoId } = req.params;

        // Validamos que el evento exista antes de meterle un regalo
        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'El evento no existe.' });

        if (!nombre || nombre.trim() === '') {
            return res.status(400).json({ mensaje: 'El nombre del regalo es obligatorio.' });
        }

        if (tipo === 'unico') {
            req.body.cantidad_solicitada = 1;
        }

        req.body.cantidad_disponible = req.body.cantidad_solicitada || 1;
        req.body.estado = 'disponible';
        req.body.lista_invitados = []; 
        
        // 🌟 CLAVE: Le pegamos la etiqueta del evento al regalo
        req.body.eventoId = eventoId; 

        const nuevo = new Regalo(req.body);
        await nuevo.save();
        res.status(201).json(nuevo);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al crear regalo', error: error.message });
    }
};

// 3. RESERVAR O LIBERAR UN REGALO (RF-31, RF-32 + Automatización de Email)
exports.reservarRegalo = async (req, res) => {
    try {
        const { id, eventoId } = req.params;
        const { estado, guest_name, guest_email } = req.body; 

        // 🛡️ Buscamos el regalo asegurándonos que pertenezca a este evento
        const regalo = await Regalo.findOne({ _id: id, eventoId: eventoId });
        if (!regalo) {
            return res.status(404).json({ mensaje: 'Regalo no encontrado en este evento' });
        }

        // ACCIÓN: SI EL ADMIN O ANFITRIÓN SOLICITA LIBERAR EL REGALO (RF-31)
        if (estado === 'disponible') {
            const { reservaId } = req.body; 
            if (reservaId) {
                console.log(`🔍 [Node] Intentando liberar la reserva ID: ${reservaId}`);
                const reservaExiste = regalo.lista_invitados.id(reservaId);
                if (!reservaExiste) {
                    return res.status(404).json({ mensaje: 'No se encontró el registro de esa reserva específica.' });
                }
                regalo.lista_invitados.pull(reservaId);
                regalo.cantidad_disponible += 1;
            } else {
                regalo.cantidad_disponible = regalo.cantidad_solicitada;
                regalo.lista_invitados = [];
            }

            regalo.estado = regalo.cantidad_disponible === 0 ? 'reservado' : 'disponible';
            
            if (regalo.lista_invitados && regalo.lista_invitados.length > 0) {
                regalo.invitado = regalo.lista_invitados[regalo.lista_invitados.length - 1].nombre || '';
            } else {
                regalo.invitado = '';
            }

            await regalo.save();
            return res.json({ mensaje: 'La reserva seleccionada fue liberada con éxito del inventario.', regalo });
        }

        // RF-32: Bloqueo estricto
        if (regalo.cantidad_disponible <= 0 || regalo.estado === 'reservado') {
            return res.status(400).json({ mensaje: 'Denegado: Este regalo ya se encuentra completamente agotado o reservado.' });
        }

        regalo.cantidad_disponible -= 1;
        
        if (guest_name) {
            regalo.lista_invitados.push({ nombre: guest_name, correo: guest_email || '' });
            regalo.invitado = guest_name; 
        }

        if (regalo.cantidad_disponible === 0) {
            regalo.estado = 'reservado';
        }

        await regalo.save();

        // AUTOMATIZACIÓN DE CORREO
        if (guest_email) {
            const mailOptions = {
                from: `"Invitapp Eventos ✨" <${process.env.EMAIL_USER}>`,
                to: guest_email,
                subject: '✨ ¡Gracias por reservar tu regalo! ✨',
                html: `
                    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; padding: 24px; border-radius: 16px; background-color: #ffffff;">
                        <h2 style="color: #047857; text-align: center; margin-bottom: 8px;">¡Hola, ${guest_name}!</h2>
                        <p style="font-size: 16px; color: #334155; text-align: center; line-height: 1.5; margin-top: 0;">
                            Queremos agradecerte de todo corazón por confirmar tu presente.
                        </p>
                        <div style="background-color: #f8fafc; padding: 16px; border-radius: 12px; margin: 24px 0; border-left: 4px solid #047857;">
                            <p style="margin: 0; font-weight: bold; color: #1e293b; text-transform: uppercase; font-size: 12px; letter-spacing: 1px;">Regalo Registrado:</p>
                            <p style="margin: 6px 0 0 0; color: #047857; font-size: 20px; font-weight: bold;">🎁 ${regalo.nombre}</p>
                            <p style="margin: 4px 0 0 0; color: #64748b; font-size: 14px;">Descripción: ${regalo.descripcion || 'Sin descripción adicional'}</p>
                        </div>
                        <p style="font-size: 15px; color: #475569; text-align: center;">
                            Tu selección ha quedado guardada en el sistema para control de stock. ¡Nos vemos muy pronto para celebrar juntos!
                        </p>
                        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
                        <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
                            Sistema de Notificaciones Automáticas - Invitapp.
                        </p>
                    </div>
                `
            };

            transporter.sendMail(mailOptions, (error, info) => {
                if (error) console.error('❌ Error en Nodemailer:', error.message);
                else console.log('📧 Notificación enviada con éxito a:', guest_email);
            });
        }

        enviarAvisoOrganizador(process.env.EMAIL_USER, 'nueva_reserva');
        res.json({ mensaje: 'Regalo reservado con éxito', regalo });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al procesar la acción', error: error.message });
    }
};

// 4. EDITAR UN REGALO EXISTENTE (RF-33)
exports.editarRegalo = async (req, res) => {
    try {
        const { id, eventoId } = req.params;
        const regalo = await Regalo.findOne({ _id: id, eventoId: eventoId });

        if (!regalo) return res.status(404).json({ mensaje: 'Regalo no encontrado' });

        if (regalo.estado === 'reservado' || regalo.cantidad_disponible < regalo.cantidad_solicitada) {
            return res.status(400).json({ mensaje: 'No es posible modificar este regalo porque ya posee unidades comprometidas con invitados.' });
        }

        const regaloActualizado = await Regalo.findByIdAndUpdate(id, req.body, { new: true });
        res.json({ mensaje: 'El regalo se actualizó correctamente', regalo: regaloActualizado });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al intentar editar el artículo', error: error.message });
    }
};

// 5. ELIMINAR UN REGALO (RF-34)
exports.eliminarRegalo = async (req, res) => {
    try {
        const { id, eventoId } = req.params;
        const regalo = await Regalo.findOne({ _id: id, eventoId: eventoId });

        if (!regalo) return res.status(404).json({ mensaje: 'Regalo no encontrado' });

        if (regalo.estado === 'reservado' || regalo.cantidad_disponible < regalo.cantidad_solicitada) {
            return res.status(400).json({ mensaje: 'Operación denegada: No puedes eliminar artículos que ya han sido elegidos por invitados.' });
        }

        await Regalo.findByIdAndDelete(id);
        res.json({ mensaje: 'Regalo eliminado correctamente' });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar', error: error.message });
    }
};
