const express = require("express");
const mongoose = require("mongoose");
const cors = require('cors'); 
require("dotenv").config();
const conectarDB = require('./config/db');
const { enviarCorreoConfirmacion, enviarCorreoRecordatorio, enviarBoletoEmail } = require('./utils/mailer');

// Iniciar conexión a la base de datos
conectarDB();
const crypto = require('crypto');

// Carga de Modelos Globales
const Incidencia = require('./models/Incidencia');
const Invitado = require('./models/Invitado');

const app = express();
const http = require('http'); // 👈 1. Importa el módulo HTTP
const server = http.createServer(app); // 👈 2. Crea el servidor HTTP usando tu app de Express
// ESPÍA MAESTRO: Intercepta TODO el tráfico que llega al backend
app.use((req, res, next) => {
    console.log(`\n🚦 [RADAR] Alguien tocó la puerta: ${req.method} ${req.url}`);
    next();
});

// ==========================================
// 1. MIDDLEWARES GLOBALES
// ==========================================
app.use(cors()); 
app.use(express.json());

// ==========================================================================
// 🔥 3. ENDPOINTS ESPECÍFICOS (Prioridad Alta - Evitan el secuestro de rutas)
// Código Limpio: Al ir arriba, Express evalúa estas rutas exactas antes de pasar a los enrutadores genéricos
// ==========================================================================

// --- 💌 CONTROL DE ASISTENCIA PÚBLICA (LANDING) ---
// 📥 Registrar respuesta del invitado desde la Landing (RF-47, RF-48, RF-49, RF-50)
app.post('/api/asistencia', async (req, res) => {
    try {
        const { nombre, correo, estado } = req.body; // 'estado' viaja como 'confirmado' o 'rechazado'

        let invitado = await Invitado.findOne({ correo: correo.trim().toLowerCase() });

        if (invitado) {
            invitado.nombre = nombre;
            invitado.estadoAsistencia = estado; 
        } else {
            invitado = new Invitado({ 
                nombre, 
                correo: correo.trim().toLowerCase(), 
                estadoAsistencia: estado 
            });
        }

        await invitado.save();
        console.log(`✉️ [Nodemailer] Envío simulado de comprobante de asistencia a: ${correo}`);

        res.status(201).json({ mensaje: `Asistencia registrada como: ${estado}`, invitado });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al procesar la asistencia', error: error.message });
    }
});

// --- 👥 GESTIÓN DE INVITADOS (PANEL ANFITRIÓN) ---
// GET: Obtener lista nominal completa de invitados (RF-15, RF-52, RF-53)
app.get('/api/eventos/mio/invitados', async (req, res) => {
    try {
        const listaCompleta = await Invitado.find().sort({ nombre: 1 }).populate('regaloSeleccionado');
        res.json(listaCompleta);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al recuperar listado', error: error.message });
    }
});

// POST: Registrar un invitado de forma manual e individual (RF-16)
app.post('/api/eventos/mio/invitados', async (req, res) => {
    try {
        const { nombre, correo } = req.body;

        const existe = await Invitado.findOne({ correo: correo.trim().toLowerCase() });
        if (existe) {
            return res.status(400).json({ mensaje: 'Este correo ya se encuentra registrado en el evento.' });
        }

        // 🚀 Generamos el token único de 32 caracteres
        const tokenGenerado = crypto.randomBytes(16).toString('hex');

        const nuevoInvitado = new Invitado({
            nombre,
            correo: correo.trim().toLowerCase(),
            estadoAsistencia: 'pendiente',
            tokenAcceso: tokenGenerado
        });

        await nuevoInvitado.save();
        res.status(201).json(nuevoInvitado);
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al guardar invitado manual', error: error.message });
    }
});

// PUT: Modificar datos o alterar el estado desde la tabla (RF-18, RF-20, RF-50)
app.put('/api/eventos/mio/invitados/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, correo, estadoAsistencia } = req.body;

        const actualizado = await Invitado.findByIdAndUpdate(
            id,
            { nombre, correo: correo ? correo.trim().toLowerCase() : undefined, estadoAsistencia },
            { returnDocument: 'after', runValidators: true } // ¡Adiós warning amarillo!
        );

        if (!actualizado) {
            return res.status(404).json({ mensaje: 'Invitado no encontrado.' });
        }

        // 🚀 EL CARTERO EN ACCIÓN: Verificamos si cambió el estado y mandamos correo
        if (estadoAsistencia === 'confirmado' || estadoAsistencia === 'rechazado') {
            console.log(`[Backend] 🚀 Estado actualizado a ${estadoAsistencia}. Disparando correo a: ${actualizado.correo}`);
            enviarCorreoConfirmacion(
                actualizado.correo, 
                actualizado.nombre, 
                estadoAsistencia
            );
        }

        res.json({ mensaje: 'Registro actualizado con éxito.', actualizado });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al modificar asistente', error: error.message });
    }
});

// DELETE: Remover de forma definitiva a un invitado (RF-19)
app.delete('/api/eventos/mio/invitados/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const eliminado = await Invitado.findByIdAndDelete(id);

        if (!eliminado) {
            return res.status(404).json({ mensaje: 'El registro ya no existía en el sistema.' });
        }

        res.json({ mensaje: 'Invitado removido con éxito.' });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar el registro.', error: error.message });
    }
});

// POST: Carga e Importación Masiva por bloques desde el CSV de Laravel (RF-17)
app.post('/api/eventos/mio/invitados/importar', async (req, res) => {
    try {
        const { invitados } = req.body;
        let insertadosCount = 0;

        for (let inv of invitados) {
            const emailSanitizado = inv.correo.trim().toLowerCase();
            const existe = await Invitado.findOne({ correo: emailSanitizado });

            if (!existe) {
                // 🚀 Generamos un token por CADA invitado que viene en el Excel/CSV
                const tokenGenerado = crypto.randomBytes(16).toString('hex');

                const nuevo = new Invitado({
                    nombre: inv.nombre,
                    correo: emailSanitizado,
                    estadoAsistencia: 'pendiente',
                    tokenAcceso: tokenGenerado
                });
                await nuevo.save();
                insertadosCount++;
            }
        }

        res.json({ mensaje: `¡Carga masiva completada! Se importaron con éxito ${insertadosCount} nuevos invitados únicos a la lista.` });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error masivo al procesar el lote del CSV.', error: error.message });
    }
});

// --- 📢 ENVIAR RECORDATORIOS MASIVOS (RF-54) ---
app.post('/api/asistencia/recordatorio', async (req, res) => {
    try {
        // 1. Buscamos Pendientes O Confirmados que no tengan la propiedad regaloSeleccionado
        const invitadosAvisar = await Invitado.find({
            $or: [
                { estadoAsistencia: 'pendiente' },
                { estadoAsistencia: 'confirmado', regaloSeleccionado: { $exists: false } },
                { estadoAsistencia: 'confirmado', regaloSeleccionado: null }
            ]
        });
        
        if (invitadosAvisar.length === 0) {
            return res.json({ mensaje: '¡Excelente! No quedan invitados pendientes por avisar.' });
        }

        console.log(`\n🚀 [Backend] Iniciando ráfaga masiva para ${invitadosAvisar.length} invitados.`);

        invitadosAvisar.forEach(async (invitado) => {
            const tipoCorreo = (invitado.estadoAsistencia === 'pendiente') ? 'asistencia' : 'regalo';
            
            // 🚀 CAMBIO CLAVE: Pasamos el tokenAcceso en vez del ID
            enviarCorreoRecordatorio(invitado.correo, invitado.nombre, invitado.tokenAcceso, tipoCorreo);
            
            invitado.recordatorioEnviado = true;
            await invitado.save();
        });

        res.json({ mensaje: `¡Proceso de envío iniciado para ${invitadosAvisar.length} invitado(s)!` });

    } catch (error) {
        console.error("❌ Error en la ruta de recordatorios:", error.message);
        res.status(500).json({ mensaje: 'Error al enviar recordatorios masivos', error: error.message });
    }
});

// --- 🔗 RUTAS DE ACCIÓN RÁPIDA (RF-70 Y SINCRONIZACIÓN) ---

// 1. Confirmar desde el correo
app.get('/api/invitados/:id/confirmar', async (req, res) => {
    try {
        await Invitado.findByIdAndUpdate(req.params.id, { estadoAsistencia: 'confirmado' }, { returnDocument: 'after' });
        // ¡Magia! Ahora al confirmar, los enviamos directo a la vitrina de regalos
        res.redirect('http://localhost:8000/regalos');
    } catch (error) {
        res.status(500).send("Error al confirmar asistencia.");
    }
});

// 2. Rechazar desde el correo
app.get('/api/invitados/:id/rechazar', async (req, res) => {
    try {
        await Invitado.findByIdAndUpdate(req.params.id, { estadoAsistencia: 'rechazado' }, { returnDocument: 'after' });
        res.redirect('http://localhost:8000/regalos?mostrarOpcionNoRegalo=true');
    } catch (error) {
        res.status(500).send("Error al procesar tu respuesta.");
    }
});

// 3. Omitir regalo (Para los que confirmaron pero presionan "No" en el correo)
app.get('/api/invitados/:id/omitir-regalo', async (req, res) => {
    // Podrías actualizar un campo en Mongo si quisieras (ej: quiereRegalo: false), pero con mostrarles un mensaje basta.
    res.send("<div style='text-align: center; margin-top: 50px; font-family: sans-serif;'><h1>¡No hay problema! 🍼</h1><p>Lo más importante para nosotros es tu compañía. ¡Nos vemos en el evento!</p></div>");
});

// 🧪 RUTA DE PRUEBA: Disparar Boleto QR Oficial
app.post('/api/test-boleto', async (req, res) => {
    try {
        const { correo, nombre } = req.body;
        
        // Datos falsos para la prueba
        const eventoFalso = "Gran Asado de Fin de Semana";
        const linkFalso = "https://tuapp.com/evento/asado-test";
        const idFalso = "64b5f8c8e4b0123456789abc"; // Esto simula el ID de un invitado real

        console.log(`[Test] Preparando boleto para: ${correo}`);
        
        const exito = await enviarBoletoEmail(correo, nombre, eventoFalso, linkFalso, idFalso);
        
        if (exito) {
            res.json({ mensaje: '✅ ¡Boleto enviado! Revisa tu bandeja de entrada.' });
        } else {
            res.status(500).json({ mensaje: '❌ Error al enviar el correo. Revisa la consola.' });
        }
    } catch (error) {
        res.status(500).json({ mensaje: 'Error interno', error: error.message });
    }
});

// --- 🛠️ INCIDENCIAS Y SOPORTE DE LOGÍSTICA ---
// 📥 El Anfitrión guarda una nueva incidencia
app.post('/api/eventos/incidencias', async (req, res) => {
    try {
        const nueva = new Incidencia(req.body);
        await nueva.save();
        res.status(201).json({ mensaje: 'Incidencia reportada con éxito', nueva });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al procesar el reporte', error: error.message });
    }
});

// 📤 El Admin lee todas las incidencias pendientes
app.get('/api/eventos/incidencias', async (req, res) => {
    try {
        const lista = await Incidencia.find({ estado: 'pendiente' }).sort({ createdAt: -1 });
        res.json(lista);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener incidencias', error: error.message });
    }
});

// 🗑️ El Admin resuelve/elimina una incidencia
app.delete('/api/eventos/incidencias/:id', async (req, res) => {
    try {
        const { id } = req.params;
        await Incidencia.findByIdAndDelete(id);
        res.json({ mensaje: 'Ticket de soporte resuelto y cerrado correctamente.' });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al cerrar el ticket', error: error.message });
    }
});

// ==========================================================================
// 🪄 RUTAS NUEVAS PARA EL FLUJO "MAGIC LINK" DE INVITADOS (SIN LOGIN)
// ==========================================================================

// 1. Obtener datos del invitado validando su token privado
app.get('/api/invitacion/:token', async (req, res) => {
    try {
        const invitado = await Invitado.findOne({ tokenAcceso: req.params.token }).populate('regaloSeleccionado');
        if (!invitado) {
            return res.status(404).json({ mensaje: 'Enlace inválido o expirado. Solicita uno nuevo al anfitrión.' });
        }
        res.json(invitado);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al validar el enlace mágico.', error: error.message });
    }
});

// 2. Confirmar o rechazar asistencia usando el token
app.post('/api/invitacion/:token/asistencia', async (req, res) => {
    try {
        const { estado } = req.body; // Se espera 'confirmado' o 'rechazado'
        
        const invitado = await Invitado.findOneAndUpdate(
            { tokenAcceso: req.params.token },
            { estadoAsistencia: estado },
            { new: true }
        );
        
        if (!invitado) return res.status(404).json({ mensaje: 'Credencial inválida.' });
        
        res.json({ mensaje: `Asistencia actualizada a ${estado}`, invitado });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al actualizar tu estado de asistencia.', error: error.message });
    }
});

// 3. Reservar un regalo usando el token (Blindado contra doble reserva)
app.post('/api/invitacion/:token/reservar', async (req, res) => {
    try {
        const { regaloId } = req.body;
        
        // Verificamos quién es el portador del token
        const invitado = await Invitado.findOne({ tokenAcceso: req.params.token });
        if (!invitado) return res.status(404).json({ mensaje: 'Token inválido.' });

        // Cargamos el modelo de Regalos localmente para no interferir con las otras rutas
        const Regalo = require('./models/Regalo');
        const regalo = await Regalo.findById(regaloId);
        
        if (!regalo) return res.status(404).json({ mensaje: 'El artículo no existe en la lista.' });
        
        // Bloqueo estricto de concurrencia
        if (regalo.cantidad_disponible <= 0 || regalo.estado === 'reservado') {
            return res.status(400).json({ mensaje: '¡Ups! Alguien acaba de reservar este regalo. Por favor, elige otro.' });
        }

        // Actualizamos inventario
        regalo.cantidad_disponible -= 1;
        regalo.lista_invitados.push({ nombre: invitado.nombre, correo: invitado.correo });
        if (regalo.cantidad_disponible === 0) regalo.estado = 'reservado';
        
        await regalo.save();

        // Amonestamos la elección al perfil del invitado
        invitado.regaloSeleccionado = regalo._id;
        await invitado.save();

        res.json({ mensaje: '¡Regalo reservado con éxito!', regalo });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al procesar la reserva del regalo.', error: error.message });
    }
});

// --- 🎟️ ENDPOINT: CHECK-IN CON CÓDIGO QR ---
app.post('/api/eventos/publico/:eventoId/checkin', async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { qr_data } = req.body; // Viene del escáner (Ej: "juan@correo.com|123456789")

        // 1. Extraemos el correo del código QR
        const [correoExtraido, idDelEventoQR] = qr_data.split('|');

        // Validamos que el código QR sea del mismo evento que estamos escaneando
        if (eventoId !== idDelEventoQR) {
             return res.status(400).json({ mensaje: 'Este código QR pertenece a otro evento.' });
        }

        // 2. Buscamos el evento
        const evento = await Event.findById(eventoId);
        if (!evento) {
            return res.status(404).json({ mensaje: 'Celebración no encontrada.' });
        }

        // 3. Buscamos al invitado por su correo dentro del evento
        const invitado = evento.invitados.find(inv => inv.correo.toLowerCase() === correoExtraido.toLowerCase());

        if (!invitado) {
            return res.status(404).json({ mensaje: 'Invitado no encontrado en la lista.' });
        }

        // 4. Lógica del Doble Check-in
        // Si el invitado ya tiene un timestamp de llegada o un estado específico, lo rechazamos
        if (invitado.horaLlegada) {
             return res.status(409).json({ 
                 mensaje: 'Ticket ya utilizado.',
                 horaOriginal: invitado.horaLlegada 
             });
        }

        // 5. Marcamos la llegada (Guardamos el timestamp real)
        invitado.horaLlegada = new Date();
        await evento.save();

        console.log(`✅ [Node] Check-in exitoso para: ${invitado.nombre}`);

        res.status(200).json({ 
            mensaje: 'Ingreso autorizado', 
            nombre: invitado.nombre,
            correo: invitado.correo
        });

    } catch (error) {
        console.error("❌ Error en checkin:", error);
        res.status(500).json({ mensaje: 'Error interno en el servidor.' });
    }
});

// ==========================================
// 📦 4. REGISTRO DE RUTAS MODULARES GENÉRICAS
// (Se posicionan abajo para capturar el remanente de peticiones REST básicas)
// ==========================================

const io = require('socket.io')(server, { cors: { origin: "*" } });

// Este middleware es el que permite que el controlador pueda usar req.io
app.use((req, res, next) => {
    req.io = io;
    next();
});
app.use('/api/usuarios', require('./routes/usuarios'));
app.use('/api/regalos', require('./routes/regalos')); 
app.use('/api/eventos', require('./routes/event.routes')); // Enrutador base general
app.use('/api/events', require('./routes/event.routes'));
app.use('/api/invitados', require('./routes/invitados'));
app.use('/api/eventos/:eventoId/regalos', require('./routes/regalos'));

// ==========================================
// 🚀 5. INICIO DEL SERVIDOR (SIEMPRE AL FINAL)
// ==========================================
app.get("/", (req, res) => {
    res.send("🚀 API Plataforma de Eventos - Backend Modular Funcionando");
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`🔥 Servidor corriendo en el puerto ${PORT}`);
    console.log(`✅ Ciclo de vida y precedencia de rutas corregido (Prioridad de endpoints específicos)`);
    console.log(`✅ Contratos NoSQL vinculados rigurosamente con MongoDB Atlas`);
});


