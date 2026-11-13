const nodemailer = require('nodemailer');

// 1. Configuramos el "Cartero"
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

// 2. Función para enviar la confirmación (Universal)
const enviarCorreoConfirmacion = async (correoInvitado, nombreInvitado, estado, nombreEvento) => {
    console.log(`[Mailer] Intentando enviar a: ${correoInvitado}`);
    
    try {
        if (!correoInvitado || correoInvitado.trim() === '') {
             console.log("[Mailer] ❌ Cancelado: El invitado no tiene correo registrado.");
             return;
        }

        const mensajeAsistencia = estado === 'confirmado' 
            ? `¡Qué emoción! Hemos registrado que SÍ asistirás a <strong>${nombreEvento}</strong>.` 
            : `Qué lástima que no puedas venir a <strong>${nombreEvento}</strong>. Hemos registrado tu respuesta.`;

        const mailOptions = {
            from: `"${nombreEvento} - Invitapp" <${process.env.EMAIL_USER}>`,
            to: correoInvitado,
            subject: `Confirmación de Asistencia: ${nombreEvento} ✨`,
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                    <h2>Hola ${nombreInvitado},</h2>
                    <p>${mensajeAsistencia}</p>
                    <p>Gracias por avisarnos.</p>
                    <hr>
                    <p style="font-size: 12px; color: #777;">Este es un mensaje automático generado por Invitapp.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`✉️ Correo de confirmación enviado a: ${correoInvitado}`);
        
    } catch (error) {
        console.error(`❌ Error al enviar correo a ${correoInvitado}:`, error.message);
    }
};

// 3. Función para enviar invitaciones/recordatorios con MAGIC LINK (Universal)
const enviarCorreoRecordatorio = async (correo, nombre, token, tipoCorreo, nombreEvento) => {
    let asunto, htmlContent;
    
    // 👇 URL de tu Frontend en Laravel
    const urlPrivada = `http://localhost:8000/invitacion/${token}`;

    if (tipoCorreo === 'asistencia') {
        asunto = `¡Estás invitado a ${nombreEvento}! Confirma tu asistencia 🎉`;
        htmlContent = `
            <div style="text-align: center; font-family: Arial, sans-serif; padding: 30px; color: #333;">
                <h2>¡Hola ${nombre}!</h2>
                <p style="font-size: 16px; margin-bottom: 20px;">Tienes una invitación VIP para <strong>${nombreEvento}</strong>.</p>
                <p style="font-size: 14px; margin-bottom: 30px;">Hemos creado un panel privado para ti donde podrás confirmar tu asistencia y ver los detalles del evento, sin necesidad de crear contraseñas.</p>
                
                <a href="${urlPrivada}" 
                   style="padding: 15px 30px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px; display: inline-block;">
                    👉 Abrir mi Invitación Privada
                </a>
                
                <p style="font-size: 12px; color: #888; margin-top: 30px;">Este enlace es personal e intransferible. No lo compartas con nadie.</p>
            </div>
        `;
    } else if (tipoCorreo === 'regalo') {
        asunto = `¡Gracias por confirmar! ¿Has visto los regalos de ${nombreEvento}? 🎁`;
        htmlContent = `
            <div style="text-align: center; font-family: sans-serif; padding: 30px; color: #333;">
                <h2>Hola ${nombre},</h2>
                <p>Sabemos que confirmaste tu invitación para <strong>${nombreEvento}</strong> (¡y nos alegra muchísimo!), pero notamos que aún no reservas tu regalo.</p>
                <p>Entra a tu panel privado para elegir uno antes de que se agoten.</p>
                <br>
                <a href="${urlPrivada}" 
                   style="padding: 15px 30px; background-color: #6366f1; color: white; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px; display: inline-block;">
                    🎁 Ver Lista de Regalos
                </a>
            </div>
        `;
    }

    try {
        await transporter.sendMail({
            from: `"Invitapp" <${process.env.EMAIL_USER}>`,
            to: correo,
            subject: asunto,
            html: htmlContent
        });
        console.log(`[Mailer] Magic Link (${tipoCorreo}) enviado a: ${correo}`);
    } catch (error) {
        console.error(`[Mailer] Error al enviar Magic Link a ${correo}:`, error);
    }
};

// 4. Función secreta para avisar al organizador (Universal)
const enviarAvisoOrganizador = async (correoOrganizador, tipoAviso, nombreEvento) => {
    let asunto, htmlContent;

    if (tipoAviso === 'nueva_reserva') {
        asunto = `¡Sorpresa! Alguien reservó un regalo para ${nombreEvento} 🎁`;
        htmlContent = `
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333; text-align: center;">
                <h2>¡Tienes una nueva actualización en tu evento!</h2>
                <p>Te avisamos que uno de tus invitados acaba de reservar un regalo en tu lista de <strong>${nombreEvento}</strong>.</p>
                <p style="background-color: #f8f9fa; padding: 15px; border-left: 4px solid #4CAF50; font-style: italic;">
                    🤫 <strong>Secreto guardado:</strong> Por reglas del evento, no te diremos quién fue ni qué reservó para no arruinarte la sorpresa.
                </p>
                <p>¡Sigue revisando tu panel para ver cuántos regalos van quedando!</p>
            </div>
        `;
    }

    try {
        await transporter.sendMail({
            from: `"Notificaciones Invitapp" <${process.env.EMAIL_USER}>`,
            to: correoOrganizador,
            subject: asunto,
            html: htmlContent
        });
        console.log(`[Mailer] Aviso de organizador enviado con éxito.`);
    } catch (error) {
        console.error(`[Mailer] Error al avisar al organizador:`, error);
    }
};

// 5. Función para enviar el "Boleto Oficial" con Código QR (Universal)
const enviarBoletoEmail = async (correoInvitado, nombreInvitado, nombreEvento, linkEvento, idInvitado) => {
    try {
        if (!correoInvitado || correoInvitado.trim() === '') return;

        // Generamos un QR que contiene el ID del invitado (Para que el escáner en la puerta lo lea)
        const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${idInvitado}`;

        const mailOptions = {
            from: `"Invitapp Entradas" <${process.env.EMAIL_USER}>`,
            to: correoInvitado,
            subject: `🎟️ Tu entrada para: ${nombreEvento}`,
            html: `
                <div style="font-family: Arial, sans-serif; text-align: center; color: #333; padding: 20px; max-width: 600px; margin: 0 auto; border: 1px solid #eaeaea; border-radius: 10px;">
                    <h2>¡Hola ${nombreInvitado}!</h2>
                    <p>Tu asistencia ha sido confirmada para <strong>${nombreEvento}</strong>.</p>
                    <p>Guarda este correo. En la puerta del evento, muestra el siguiente Código QR para ingresar:</p>
                    
                    <img src="${qrCodeUrl}" alt="Tu Código QR de Acceso" style="margin: 20px 0; border: 2px solid #4f46e5; border-radius: 10px; padding: 10px;" />
                    
                    <p>Puedes ver el itinerario, la ubicación y más detalles del evento aquí:</p>
                    <a href="${linkEvento}" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block; margin-top: 10px; font-weight: bold;">Ver Detalles del Evento</a>
                    
                    <p style="margin-top: 40px; font-size: 12px; color: #999;">Generado por Invitapp - Tu pase digital seguro</p>
                </div>
            `
        };

        const info = await transporter.sendMail(mailOptions);
        console.log('[Mailer] 🎟️ Boleto QR enviado con éxito a: ', correoInvitado);
        return true;
    } catch (error) {
        console.error('[Mailer] ❌ Error al enviar el boleto QR: ', error.message);
        return false;
    }
};

// Exportamos las CUATRO funciones
module.exports = { 
    enviarCorreoConfirmacion, 
    enviarCorreoRecordatorio, 
    enviarAvisoOrganizador,
    enviarBoletoEmail
};
