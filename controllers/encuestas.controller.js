const Encuesta = require('../models/Encuesta');
const Event = require('../models/Event');

// 1. VER TODAS LAS ENCUESTAS DEL EVENTO (Público)
exports.obtenerEncuestas = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const encuestas = await Encuesta.find({ eventoId }).sort({ createdAt: -1 });
        res.json(encuestas);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener encuestas', error: error.message });
    }
};

// 2. CREAR UNA ENCUESTA (Solo Anfitriones)
exports.crearEncuesta = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { pregunta, opciones } = req.body; // opciones llega como array: ["Pisco", "Ron", "Vodka"]

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado.' });

        // Transformamos el array de textos en objetos para que empiecen con 0 votos
        const opcionesFormateadas = opciones.map(opt => ({ texto: opt, votos: 0 }));

        const nuevaEncuesta = new Encuesta({
            eventoId,
            pregunta,
            opciones: opcionesFormateadas
        });

        await nuevaEncuesta.save();
        res.status(201).json({ mensaje: 'Encuesta creada con éxito', encuesta: nuevaEncuesta });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al crear la encuesta', error: error.message });
    }
};

// 3. REGISTRAR UN VOTO (Público)
exports.votar = async (req, res) => {
    try {
        const { encuestaId } = req.params;
        const { nombre_invitado, opcionId } = req.body;

        const encuesta = await Encuesta.findById(encuestaId);
        if (!encuesta) return res.status(404).json({ mensaje: 'Encuesta no encontrada.' });

        // Validaciones de seguridad
        if (encuesta.estado === 'cerrada') return res.status(400).json({ mensaje: 'Esta encuesta ya fue cerrada.' });
        
        const yaVoto = encuesta.votantes.some(v => v.nombre_invitado === nombre_invitado);
        if (yaVoto) return res.status(400).json({ mensaje: 'Solo puedes votar una vez por encuesta.' });

        // Buscamos la opción exacta por la que votó y le sumamos 1
        const opcion = encuesta.opciones.id(opcionId);
        if (!opcion) return res.status(404).json({ mensaje: 'Esa opción no existe.' });

        opcion.votos += 1;
        encuesta.votantes.push({ nombre_invitado, opcionId });

        await encuesta.save();
        res.json({ mensaje: '¡Voto registrado!', encuesta });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al votar', error: error.message });
    }
};

// 4. CERRAR O ABRIR ENCUESTA (Solo Anfitriones)
exports.cambiarEstado = async (req, res) => {
    try {
        const { encuestaId } = req.params;
        const { estado } = req.body; // 'abierta' o 'cerrada'
        
        const encuesta = await Encuesta.findByIdAndUpdate(encuestaId, { estado }, { new: true });
        res.json({ mensaje: `La encuesta ahora está ${estado}`, encuesta });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al cambiar estado', error: error.message });
    }
};

// 5. ELIMINAR ENCUESTA (Solo Anfitriones)
exports.eliminarEncuesta = async (req, res) => {
    try {
        await Encuesta.findByIdAndDelete(req.params.encuestaId);
        res.json({ mensaje: 'Encuesta eliminada correctamente.' });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar', error: error.message });
    }
};
