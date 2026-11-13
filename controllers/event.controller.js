const Event = require('../models/Event');

// RF-07 a RF-11: Crear celebración genérica
// Crear evento protegido por rol de organizador/anfitrión
exports.crearEvent = async (req, res) => {
    try {
        const { 
            tipo_evento, fecha, hora, lugar, direccion, mensajeBienvenida, 
            descripcion, configVisual, modulos_activos 
        } = req.body;

        // 🌟 MAGIA: Si Nicolás (Frontend) no envía los módulos, el Backend los autocompleta según el tipo
        let modulosParaGuardar = modulos_activos || [];

        if (modulosParaGuardar.length === 0) {
            if (tipo_evento === 'matrimonio') modulosParaGuardar = ['regalos', 'asistencia', 'mesas', 'incidencias', 'itinerario', 'menu', 'galeria', 'musica'];
            else if (tipo_evento === 'asado') modulosParaGuardar = ['cuota', 'asistencia', 'insumos', 'incidencias', 'menu', 'galeria', 'musica'];
            else if (tipo_evento === 'cumpleanos') modulosParaGuardar = ['regalos', 'asistencia', 'incidencias', 'itinerario', 'menu', 'galeria', 'musica'];
            else if (tipo_evento === 'babyshower') modulosParaGuardar = ['regalos', 'asistencia', 'juegos', 'incidencias', 'itinerario', 'menu', 'galeria'];
            // Si es 'personalizado' y no manda nada, quedará vacío hasta que encienda los interruptores
        }

        // Generar un slug único
        const slugBase = `${tipo_evento}-${Date.now().toString().slice(-6)}`;

        const nuevoEvento = new Event({
            organizadorId: req.usuario.id, // Viene del token JWT
            tipo_evento: tipo_evento || 'personalizado',
            fecha,
            hora,
            lugar,
            direccion,
            mensajeBienvenida,
            descripcion,
            configVisual,
            slug: slugBase,
            modulos_activos: modulosParaGuardar // Lo guardamos en la base de datos
        });

        await nuevoEvento.save();
        res.status(201).json({ mensaje: 'Evento creado con éxito', evento: nuevoEvento });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al crear evento', error: error.message });
    }
};

// RF-11: Obtener Baby Shower por Slug (Ruta Pública para invitados)
exports.obtenerPorSlug = async (req, res) => {
    try {
        const { slug } = req.params;
        const evento = await Event.findOne({ slug }).populate('organizadorId', 'nombre');

        if (!evento) {
            return res.status(404).json({ mensaje: 'Lo sentimos, esta página de Baby Shower no existe.' });
        }

        // RF-13: Regla de negocio actualizada
        if (evento.estado === 'cerrado') {
            return res.status(403).json({ mensaje: 'Esta celebración ha finalizado o ha sido cerrada por el anfitrión.' });
        }
        
        // Mantenemos 'oculto' por si a futuro deciden usar un modo borrador
        if (evento.estado === 'oculto') {
            return res.status(403).json({ mensaje: 'Esta celebración se encuentra privada u oculta temporalmente.' });
        }

        res.json(evento);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al cargar la página pública', error: error.message });
    }
};

// RF-12, RF-13 y RF-14: Editar información, estado y aspecto visual (Solo Organizador)
exports.actualizarEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const datosActualizados = req.body;

        // Buscamos y actualizamos de inmediato en MongoDB
        const eventoActualizado = await Event.findByIdAndUpdate(
            id,
            datosActualizados,
            { new: true, runValidators: true }
        );

        if (!eventoActualizado) {
            return res.status(404).json({ mensaje: 'No se encontró la celebración a modificar.' });
        }

        res.json({ mensaje: '¡Configuración actualizada con éxito!', evento: eventoActualizado });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al actualizar los datos', error: error.message });
    }
};

// 🗑️ ELIMINAR CELEBRACIÓN (Versión Segura y Definitiva para QA)
exports.eliminarEvent = async (req, res) => {
    try {
        const { id } = req.params;
        const usuarioDecodificado = req.usuario || req.user;

        if (!usuarioDecodificado) {
            return res.status(401).json({ mensaje: 'No autorizado. Token inválido.' });
        }

        const userId = usuarioDecodificado.id || usuarioDecodificado._id;
        const userRol = usuarioDecodificado.rol; // Asumiendo que guardas el rol en el token

        let eventoEliminado;

        // Si es administrador, borra cualquier evento por ID directamente
        if (userRol === 'administrador') {
            eventoEliminado = await Event.findByIdAndDelete(id);
        } else {
            // Si es anfitrión, solo puede borrar el evento si le pertenece
            eventoEliminado = await Event.findOneAndDelete({ _id: id, organizadorId: userId });
        }

        if (!eventoEliminado) {
            console.log("❌ [Node] No se encontró el evento o no tienes permisos para eliminarlo.");
            return res.status(404).json({ mensaje: 'No se encontró la celebración o no tienes autorización para eliminarla.' });
        }

        console.log(`✅ [Node] ¡Celebración ID: ${id} eliminada con éxito!`);
        res.status(200).json({ mensaje: '¡Celebración eliminada correctamente! 🚀' });

    } catch (error) {
        console.error("❌ Error crítico en eliminarEvent:", error);
        res.status(500).json({ mensaje: 'Error interno en el servidor al intentar eliminar la celebración.' });
    }
};

// Obtener TODOS los baby showers registrados (Solo para Administradores)
exports.obtenerTodosLosEvents = async (req, res) => {
    try {
        // Buscamos todos los eventos y traemos el nombre y correo de su organizador
        const lista = await Event.find().populate('organizadorId', 'nombre correo');
        res.json(lista);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener las celebraciones', error: error.message });
    }
};

// Obtener ÚNICAMENTE el evento del anfitrión logueado
exports.obtenerMiEvent = async (req, res) => {
    try {
        // req.usuario viene decodificado de tu middleware de autenticación (JWT)
        const userId = req.usuario.id || req.usuario._id; 

        // Buscamos en MongoDB un solo evento que le pertenezca a este ID
        const evento = await Event.findOne({ organizadorId: userId });

        if (!evento) {
            // Si no tiene evento, devolvemos un estado exitoso pero vacío (204 o null)
            return res.status(200).json(null);
        }

        res.status(200).json(evento);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener tu celebración.' });
    }
};

// Obtener TODOS los eventos de un anfitrión logueado (Para vista de tarjetas múltiples)
exports.obtenerMisEventos = async (req, res) => {
    try {
        const userId = req.usuario.id || req.usuario._id;
        // Filtramos directamente en MongoDB por el organizador y ordenamos por fecha de creación
        const misEventos = await Event.find({ organizadorId: userId }).sort({ createdAt: -1 });

        res.json({ eventos: misEventos });
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener tus celebraciones', error: error.message });
    }
};

// VER/LISTAR INVITADOS (RF-15)
exports.obtenerInvitados = async (req, res) => {
    try {
        //Detectamos de forma segura cómo inyecta tu middleware el JWT decodificado
        const usuarioDecodificado = req.usuario || req.user;
        
        if (!usuarioDecodificado) {
            console.log("❌ Error Auth: El middleware no inyectó el usuario en req.usuario ni en req.user");
            return res.status(401).json({ mensaje: 'No autorizado. Verifica el objeto del token.' });
        }

        const userId = usuarioDecodificado.id || usuarioDecodificado._id;
        console.log("🔍 [Node] Buscando invitados para el organizador ID:", userId);

        const evento = await Event.findOne({ organizadorId: userId });
        
        if (!evento) {
            console.log("⚠️ [Node] No se encontró ningún Baby Shower vinculado al ID:", userId);
            return res.status(200).json([]); 
        }

        console.log(`✅ [Node] Éxito: Enviando ${evento.invitados.length} invitados a Laravel.`);
        res.status(200).json(evento.invitados);
    } catch (error) {
        console.error("❌ Error en obtenerInvitados:", error);
        res.status(500).json({ mensaje: 'Error interno en el servidor de Node.' });
    }
};

// AGREGAR INVITADO MANUALMENTE (RF-16)
exports.agregarInvitado = async (req, res) => {
    try {
        const { nombre, correo } = req.body;
        const usuarioDecodificado = req.usuario || req.user;

        if (!usuarioDecodificado) {
            return res.status(401).json({ mensaje: 'No autorizado.' });
        }

        const userId = usuarioDecodificado.id || usuarioDecodificado._id;
        const evento = await Event.findOne({ organizadorId: userId });

        if (!evento) {
            return res.status(404).json({ mensaje: 'No tienes una celebración configurada.' });
        }

        // Insertamos el subdocumento en MongoDB
        evento.invitados.push({ nombre, correo });
        await evento.save();

        console.log(`➕ [Node] ¡Invitado "${nombre}" guardado con éxito en MongoDB Atlas!`);

        // =========================================================================
        // 🔥 INTEGRACIÓN EN TIEMPO REAL ULTRA-SEGURA (Datos directos del Request)
        // =========================================================================
        try {
            if (req.io) {
                req.io.emit('nuevo-invitado', {
                    eventoId: evento._id,
                    slug: evento.slug,
                    nombre: nombre.trim(),
                    correo: correo ? correo.trim() : '',
                    estadoAsistencia: 'pendiente' // Al ser manual siempre inicia como pendiente
                });
                console.log(`[Socket.io] 🚀 Envío exitoso al Admin por adición manual de: ${nombre}`);
            }
        } catch (socketErr) {
            console.error("⚠️ Error Socket en adición manual:", socketErr.message);
        }
        // =========================================================================

        res.status(201).json({ mensaje: 'Invitado registrado con éxito.' });
    } catch (error) {
        console.error("❌ Error en agregarInvitado:", error);
        res.status(500).json({ mensaje: 'Error al insertar el invitado.' });
    }
};;

//EDITAR DATOS O ESTADO DE CONFIRMACIÓN (RF-18 y RF-20)
exports.actualizarInvitado = async (req, res) => {
    try {
        const { nombre, correo, estadoConfirmacion } = req.body;
        const usuarioDecodificado = req.usuario || req.user;

        if (!usuarioDecodificado) {
            return res.status(401).json({ mensaje: 'No autorizado.' });
        }

        const userId = usuarioDecodificado.id || usuarioDecodificado._id;
        const evento = await Event.findOne({ organizadorId: userId });

        if (!evento) {
            return res.status(404).json({ mensaje: 'Celebración no encontrada.' });
        }

        // 🛠️ Sincronización exacta con tu ruta :invitadoId
        const idBuscar = req.params.invitadoId || req.params.id;
        
        console.log(`🔍 [Node] Procesando actualización para invitado ID: ${idBuscar}`);

        // Buscamos al invitado
        const invitado = evento.invitados.id(idBuscar);
        if (!invitado) {
            console.log("❌ [Node] El ID del invitado no existe en este evento.");
            return res.status(404).json({ mensaje: 'El invitado solicitado no existe.' });
        }

        // 🛡️ FILTRO ULTRA-DEFENSIVO: Solo actualiza si el dato existe, no es null y no está vacío.
        if (nombre !== undefined && nombre !== null && nombre.trim() !== '') {
            invitado.nombre = nombre.trim();
        }
        
        if (correo !== undefined && correo !== null) {
            invitado.correo = correo.trim();
        }
        
        if (estadoConfirmacion !== undefined && estadoConfirmacion !== null && estadoConfirmacion.trim() !== '') {
            invitado.estadoConfirmacion = estadoConfirmacion.trim();
        }

        // Guardamos los cambios en Base de Datos
        await evento.save();
        console.log("✅ [Node] ¡Invitado actualizado con éxito sin alterar otros campos!");

        // =========================================================================
        // 🔥 INTEGRACIÓN EN TIEMPO REAL AL ACTUALIZAR O CONFIRMAR INVITADO
        // =========================================================================
        try {
            if (req.io) {
                req.io.emit('nuevo-invitado', {
                    eventoId: evento._id,
                    slug: evento.slug,
                    nombre: invitado.nombre,
                    correo: invitado.correo,
                    estadoAsistencia: invitado.estadoConfirmacion // Transmitimos el estado actual del invitado
                });
                console.log(`[Socket.io] 🚀 Envío exitoso al Admin por actualización de estado.`);
            }
        } catch (socketErr) {
            console.error("⚠️ Error Socket en actualización:", socketErr.message);
        }
        // =========================================================================
        
        res.status(200).json({ mensaje: 'Invitado modified correctamente.' });

    } catch (error) {
        console.error("❌ Error crítico en actualizarInvitado:", error);
        res.status(500).json({ mensaje: 'Error interno en el servidor al actualizar el invitado.' });
    }
};

// 4. ELIMINAR INVITADO (RF-19)
exports.eliminarInvitado = async (req, res) => {
    try {
        // Detectamos el usuario decodificado (JWT) de forma segura (soporta req.usuario o req.user)
        const usuarioDecodificado = req.usuario || req.user;
        
        if (!usuarioDecodificado) {
            return res.status(401).json({ mensaje: 'No autorizado. Token inválido.' });
        }

        const userId = usuarioDecodificado.id || usuarioDecodificado._id;
        const evento = await Event.findOne({ organizadorId: userId });
        
        if (!evento) {
            return res.status(404).json({ mensaje: 'Celebración no encontrada para este anfitrión.' });
        }

        // 🛠️ COMODÍN DE RUTA: Captura el ID dinámicamente si tu ruta usa :id o :invitadoId
        const idEliminar = req.params.invitadoId || req.params.id;
        
        console.log(`🗑️ [Node] Intentando remover invitado ID: ${idEliminar} del evento`);

        // Verificamos si el subdocumento existe antes de aplicar el cambio
        const invitado = evento.invitados.id(idEliminar);
        if (!invitado) {
            console.log("❌ [Node] El invitado solicitado no existe en la lista de MongoDB.");
            return res.status(404).json({ mensaje: 'El invitado no existe en la lista.' });
        }

        // Removemos el subdocumento de forma segura usando el método nativo .pull() de Mongoose
        evento.invitados.pull(idEliminar);
        
        // Persistimos la mutación del documento principal Base de Datos
        await evento.save();

        console.log("✅ [Node] Invitado removido con éxito de MongoDB Atlas de forma atómica.");
        res.status(200).json({ mensaje: 'Invitado removido de la lista exitosamente.' });
    } catch (error) {
        console.error("❌ Error crítico en eliminarInvitado:", error);
        res.status(500).json({ mensaje: 'Error interno en el servidor al intentar eliminar el invitado.' });
    }
};


// IMPORTACIÓN MASIVA DE INVITADOS (RF-17)
exports.importarInvitados = async (req, res) => {
    try {
        const { invitados } = req.body; // Esperamos: [{nombre, correo}, ...]
        
        if (!Array.isArray(invitados) || invitados.length === 0) {
            return res.status(400).json({ mensaje: 'El formato de la lista es inválido o viene vacío.' });
        }

        const usuarioDecodificado = req.usuario || req.user;
        const userId = usuarioDecodificado.id || usuarioDecodificado._id;

        const evento = await Event.findOne({ organizadorId: userId });
        if (!evento) {
            return res.status(404).json({ mensaje: 'No tienes una celebración configurada para importar invitados.' });
        }

        // Filtramos filas rotas o sin nombre
        const invitadosFiltrados = invitados
            .filter(i => i.nombre && i.nombre.trim() !== '')
            .map(i => ({
                nombre: i.nombre.trim(),
                correo: i.correo ? i.correo.trim() : '',
                estadoConfirmacion: 'pendiente' // Todos inician pendientes (RF-20)
            }));

        if (invitadosFiltrados.length === 0) {
            return res.status(400).json({ mensaje: 'El archivo no contiene registros de invitados válidos.' });
        }

        // Enviamos todo el lote a MongoDB
        evento.invitados.push(...invitadosFiltrados);
        await evento.save();

        console.log(`📊 [Node] ¡Éxito! Se importaron masivamente ${invitadosFiltrados.length} invitados.`);

        // =========================================================================
        // 🔥 INTEGRACIÓN EN TIEMPO REAL ULTRA-SEGURA EN LOTE (Mapeo directo)
        // =========================================================================
        try {
            if (req.io) {
                invitadosFiltrados.forEach(inv => {
                    req.io.emit('nuevo-invitado', {
                        eventoId: evento._id,
                        slug: evento.slug,
                        nombre: inv.nombre,
                        correo: inv.correo,
                        estadoAsistencia: 'pendiente'
                    });
                });
                console.log(`[Socket.io] 🚀 Transmitidos ${invitadosFiltrados.length} registros del lote al panel administrador.`);
            }
        } catch (socketErr) {
            console.error("⚠️ Error Socket en importación masiva:", socketErr.message);
        }
        // =========================================================================

        res.status(200).json({ mensaje: `¡Se han importado exitosamente ${invitadosFiltrados.length} invitados a tu lista! 🎉` });
    } catch (error) {
        console.error("❌ Error en importarInvitados masivo:", error);
        res.status(500).json({ mensaje: 'Error interno en el servidor al procesar la lista masiva.' });
    }
}
    exports.obtenerInvitadosPorId = async (req, res) => {
    try {
        const evento = await Event.findById(req.params.id);
        if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado' });
        
        // Respondemos exactamente con el array de invitados que Laravel espera
        res.json(evento.invitados || []);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener invitados', error: error.message });
    }
};

// AGREGAR INVITADO DESDE LA VISTA PÚBLICA (RSVP) -- ENVIAR A PATO SI FUNCIONA --
exports.registroPublicoInvitado = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { nombre, correo, estadoConfirmacion } = req.body;

        const evento = await Event.findById(eventoId);

        if (!evento) {
            return res.status(404).json({ mensaje: 'No se encontró el evento.' });
        }

        // Si el usuario ya existe por correo, podríamos actualizarlo (Opcional)
        // Por ahora lo insertamos como nuevo invitado
        evento.invitados.push({ 
            nombre: nombre.trim(), 
            correo: correo ? correo.trim() : '',
            estadoConfirmacion: estadoConfirmacion || 'confirmado'
        });

        await evento.save();

        // Si tienes Socket.io activo, avísale al Dashboard en vivo
        if (req.io) {
            req.io.emit('nuevo-invitado', {
                eventoId: evento._id,
                slug: evento.slug,
                nombre: nombre.trim(),
                correo: correo ? correo.trim() : '',
                estadoAsistencia: estadoConfirmacion || 'confirmado'
            });
        }

        res.status(201).json({ mensaje: 'Asistencia registrada con éxito.' });
    } catch (error) {
        console.error("❌ Error en registroPublicoInvitado:", error);
        res.status(500).json({ mensaje: 'Error al procesar el registro público.' });
    }
};

// ========================================================
// MÓDULO CHECK-IN: Validar QR en Puerta y Marcar Asistencia
// ========================================================
exports.registrarCheckIn = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { qr_data } = req.body; // Llega algo como: "juan@correo.com|ID_EVENTO"

        // 1. Separar los datos del QR
        const [correoExtraido, idDelEventoQR] = qr_data.split('|');

        // 2. Seguridad: Verificar que el QR pertenece a ESTE evento
        if (eventoId !== idDelEventoQR) {
             return res.status(400).json({ mensaje: '❌ Este código QR pertenece a otra celebración.' });
        }

        // 3. Buscar el evento en Mongo
        const evento = await Event.findById(eventoId);
        if (!evento) {
            return res.status(404).json({ mensaje: 'Celebración no encontrada.' });
        }

        // 4. Buscar al invitado específico dentro del arreglo 'invitados' del evento
        const invitado = evento.invitados.find(inv => inv.correo === correoExtraido.toLowerCase());
        
        if (!invitado) {
            return res.status(404).json({ mensaje: 'Invitado no encontrado en la lista de este evento.' });
        }

        // 5. REGLA DE ORO: Evitar el doble Check-in
        if (invitado.horaLlegada !== null) {
             return res.status(409).json({ 
                 mensaje: '⚠️ Ticket ya utilizado.',
                 horaOriginal: invitado.horaLlegada 
             });
        }

        // 6. ¡Éxito! Marcamos la hora real de ingreso
        invitado.horaLlegada = new Date();
        await evento.save();

        console.log(`✅ [Check-In] Acceso autorizado para: ${invitado.nombre}`);

        res.status(200).json({ 
            mensaje: 'Ingreso autorizado', 
            nombre: invitado.nombre,
            correo: invitado.correo
        });

    } catch (error) {
        console.error("❌ Error en registrarCheckIn:", error);
        res.status(500).json({ mensaje: 'Error interno del servidor al procesar el QR.' });
    }
};