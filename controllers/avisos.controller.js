const Aviso = require('../models/Aviso');
const Event = require('../models/Event');

// 1. OBTENER TODOS LOS AVISOS DEL EVENTO (Público)
exports.obtenerAvisos = async (req, res) => {
    try {
        const { eventoId } = req.params;
        // El .sort({ createdAt: -1 }) hace que los avisos más nuevos salgan de los primeros
        const avisos = await Aviso.find({ eventoId }).sort({ createdAt: -1 });
        res.json(avisos);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener avisos', error: error.message });
    }
};

// 2. PUBLICAR UN NUEVO AVISO (Solo Anfitriones)
exports.crearAviso = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { titulo, mensaje, importancia } = req.body;

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado.' });

        const nuevoAviso = new Aviso({ eventoId, titulo, mensaje, importancia });
        await nuevoAviso.save();
        
        res.status(201).json({ mensaje: 'Aviso publicado con éxito', aviso: nuevoAviso });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al publicar el aviso', error: error.message });
    }
};

// 3. ELIMINAR UN AVISO (Solo Anfitriones)
exports.eliminarAviso = async (req, res) => {
    try {
        const { avisoId } = req.params;
        const avisoEliminado = await Aviso.findByIdAndDelete(avisoId);
        
        if (!avisoEliminado) return res.status(404).json({ mensaje: 'Aviso no encontrado' });

        res.json({ mensaje: 'Aviso eliminado correctamente' });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar el aviso', error: error.message });
    }
};
