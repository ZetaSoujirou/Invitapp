const Mesa = require('../models/Mesa');
const Event = require('../models/Event');

// 1. OBTENER TODAS LAS MESAS DEL EVENTO
exports.obtenerMesas = async (req, res) => {
    try {
        const { eventoId } = req.params;
        // El "populate" es clave: cambia los IDs por los datos reales del invitado
        const mesas = await Mesa.find({ eventoId }).populate('invitados_asignados');
        res.json(mesas);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener las mesas', error: error.message });
    }
};

// 2. CREAR UNA MESA NUEVA (Solo Anfitrión/Co-organizador)
exports.crearMesa = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { nombre, capacidad } = req.body;

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'El evento no existe.' });

        const nuevaMesa = new Mesa({
            eventoId,
            nombre,
            capacidad,
            invitados_asignados: []
        });

        await nuevaMesa.save();
        res.status(201).json({ mensaje: 'Mesa creada con éxito', mesa: nuevaMesa });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al crear la mesa', error: error.message });
    }
};

// 3. ASIGNAR UN INVITADO A UNA MESA
exports.asignarInvitado = async (req, res) => {
    try {
        const { mesaId } = req.params;
        const { invitadoId } = req.body;

        const mesa = await Mesa.findById(mesaId);
        if (!mesa) return res.status(404).json({ mensaje: 'Mesa no encontrada.' });

        // Evitamos duplicar al invitado en la misma mesa
        if (!mesa.invitados_asignados.includes(invitadoId)) {
            mesa.invitados_asignados.push(invitadoId);
            await mesa.save(); // ¡Aquí el modelo validará automáticamente si la mesa se llenó!
        }

        res.json({ mensaje: 'Invitado asignado a la mesa correctamente', mesa });
    } catch (error) {
        // Si el modelo lanza el error de capacidad máxima, lo atrapamos aquí
        res.status(400).json({ mensaje: error.message || 'Error al asignar invitado' });
    }
};
