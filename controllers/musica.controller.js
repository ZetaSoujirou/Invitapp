const Cancion = require('../models/Cancion');
const Event = require('../models/Event');

// 1. VER LA PLAYLIST DEL EVENTO (Público)
exports.obtenerPlaylist = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const playlist = await Cancion.find({ eventoId }).sort({ createdAt: 1 });
        res.json(playlist);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener la playlist', error: error.message });
    }
};

// 2. SUGERIR UNA CANCIÓN (Público para invitados)
exports.sugerirCancion = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { invitado_nombre, titulo, artista, enlace } = req.body;

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado.' });

        const nuevaCancion = new Cancion({
            eventoId,
            invitado_nombre,
            titulo,
            artista,
            enlace
        });

        await nuevaCancion.save();
        res.status(201).json({ mensaje: '¡Canción sugerida con éxito!', cancion: nuevaCancion });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al sugerir la canción', error: error.message });
    }
};

// 3. CAMBIAR ESTADO DE LA CANCIÓN (Solo Anfitrión/DJ)
exports.gestionarCancion = async (req, res) => {
    try {
        const { cancionId } = req.params;
        const { estado } = req.body; // 'aprobada' o 'rechazada'

        const cancionActualizada = await Cancion.findByIdAndUpdate(
            cancionId, 
            { estado }, 
            { new: true }
        );

        if (!cancionActualizada) return res.status(404).json({ mensaje: 'Canción no encontrada' });

        res.json({ mensaje: 'Estado de la canción actualizado', cancion: cancionActualizada });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al gestionar la canción', error: error.message });
    }
};

// 4. ELIMINAR UNA CANCIÓN (Solo Anfitrión/DJ)
exports.eliminarCancion = async (req, res) => {
    try {
        const { cancionId } = req.params;
        await Cancion.findByIdAndDelete(cancionId);
        res.json({ mensaje: 'Canción eliminada de la lista' });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar', error: error.message });
    }
};
