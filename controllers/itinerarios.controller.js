const Itinerario = require('../models/Itinerario');
const Event = require('../models/Event');

// 1. VER EL ITINERARIO COMPLETO (Público para invitados)
exports.obtenerItinerario = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const itinerario = await Itinerario.findOne({ eventoId });
        
        if (!itinerario) {
            return res.json({ actividades: [] }); // Retorna vacío si aún no arman el cronograma
        }
        
        // Ordenamos las actividades por hora (alfabéticamente funcionará bien para formatos 24h como "19:00")
        itinerario.actividades.sort((a, b) => a.hora.localeCompare(b.hora));
        
        res.json(itinerario);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener el itinerario', error: error.message });
    }
};

// 2. AGREGAR UNA ACTIVIDAD AL CRONOGRAMA (Solo anfitriones)
exports.agregarActividad = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const nuevaActividad = req.body; // { hora, titulo, descripcion, icono }

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado.' });

        let itinerario = await Itinerario.findOne({ eventoId });

        // Si es la primera vez que agregan algo, creamos el documento
        if (!itinerario) {
            itinerario = new Itinerario({ eventoId, actividades: [] });
        }

        itinerario.actividades.push(nuevaActividad);
        await itinerario.save();

        res.status(201).json({ mensaje: 'Actividad agregada al cronograma', itinerario });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al agregar actividad', error: error.message });
    }
};

// 3. ELIMINAR UNA ACTIVIDAD DEL CRONOGRAMA
exports.eliminarActividad = async (req, res) => {
    try {
        const { eventoId, actividadId } = req.params;
        
        const itinerario = await Itinerario.findOne({ eventoId });
        if (!itinerario) return res.status(404).json({ mensaje: 'Itinerario no encontrado.' });

        // Filtramos para quitar la actividad que coincide con el ID
        itinerario.actividades = itinerario.actividades.filter(
            act => act._id.toString() !== actividadId
        );

        await itinerario.save();
        res.json({ mensaje: 'Actividad eliminada del cronograma', itinerario });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar actividad', error: error.message });
    }
};
