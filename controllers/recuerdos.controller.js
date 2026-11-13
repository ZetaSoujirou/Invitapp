const Recuerdo = require('../models/Recuerdo');
const Event = require('../models/Event');

// 1. VER TODAS LAS FOTOS DEL EVENTO (Público)
exports.obtenerRecuerdos = async (req, res) => {
    try {
        const { eventoId } = req.params;
        // Ordenamos para que las fotos más nuevas salgan primero
        const recuerdos = await Recuerdo.find({ eventoId }).sort({ createdAt: -1 });
        res.json(recuerdos);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener la galería', error: error.message });
    }
};

// 2. SUBIR UNA NUEVA FOTO (Público para invitados)
exports.subirRecuerdo = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { nombre_invitado, url_imagen, mensaje } = req.body;

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado.' });

        const nuevoRecuerdo = new Recuerdo({
            eventoId,
            nombre_invitado,
            url_imagen,
            mensaje
        });

        await nuevoRecuerdo.save();
        res.status(201).json({ mensaje: '¡Foto subida a la galería con éxito!', recuerdo: nuevoRecuerdo });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al subir la foto', error: error.message });
    }
};

// 3. DARLE LIKE A UNA FOTO (Público)
exports.darLike = async (req, res) => {
    try {
        const { recuerdoId } = req.params;
        
        // Buscamos la foto y le sumamos 1 al contador de likes atómicamente
        const recuerdo = await Recuerdo.findByIdAndUpdate(
            recuerdoId,
            { $inc: { likes: 1 } },
            { new: true }
        );

        if (!recuerdo) return res.status(404).json({ mensaje: 'Foto no encontrada.' });

        res.json({ mensaje: '¡Like registrado!', likes: recuerdo.likes });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al dar like', error: error.message });
    }
};

// 4. ELIMINAR FOTO (Solo Anfitriones pueden borrar fotos inapropiadas)
exports.eliminarRecuerdo = async (req, res) => {
    try {
        const { recuerdoId } = req.params;
        await Recuerdo.findByIdAndDelete(recuerdoId);
        res.json({ mensaje: 'Foto eliminada de la galería' });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar la foto', error: error.message });
    }
};
