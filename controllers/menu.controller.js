const Menu = require('../models/Menu');
const Event = require('../models/Event');

// 1. OBTENER LAS OPCIONES Y SELECCIONES DEL MENÚ (Público/Anfitriones)
exports.obtenerMenu = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const menu = await Menu.findOne({ eventoId });
        
        if (!menu) {
            // Si el anfitrión no ha configurado nada, devolvemos un esquema vacío
            return res.json({ opciones_platos: [], selecciones: [] });
        }
        
        res.json(menu);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener el menú', error: error.message });
    }
};

// 2. CONFIGURAR LAS OPCIONES DE PLATOS (Solo Anfitriones)
exports.configurarOpciones = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { opciones_platos } = req.body; // Recibe un array de strings, ej: ["Carne", "Vegetariano"]

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado.' });

        let menu = await Menu.findOne({ eventoId });

        if (menu) {
            menu.opciones_platos = opciones_platos;
            await menu.save();
        } else {
            menu = new Menu({
                eventoId,
                opciones_platos,
                selecciones: []
            });
            await menu.save();
        }

        res.json({ mensaje: 'Opciones de menú actualizadas', menu });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al configurar menú', error: error.message });
    }
};

// 3. REGISTRAR LA ELECCIÓN DE UN INVITADO (Público)
exports.registrarEleccion = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { nombre_invitado, opcion_elegida, restricciones_alergias } = req.body;

        const menu = await Menu.findOne({ eventoId });
        if (!menu) return res.status(404).json({ mensaje: 'El menú no ha sido configurado para este evento.' });

        // Validamos que la opción que eligió exista en las opciones disponibles
        if (!menu.opciones_platos.includes(opcion_elegida)) {
            return res.status(400).json({ mensaje: 'La opción elegida no está en el menú.' });
        }

        // Agregamos la elección a la lista
        menu.selecciones.push({
            nombre_invitado,
            opcion_elegida,
            restricciones_alergias
        });

        await menu.save();
        res.json({ mensaje: 'Tu elección de menú ha sido guardada', menu });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al registrar elección', error: error.message });
    }
};
