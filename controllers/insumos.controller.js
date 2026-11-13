const Insumo = require('../models/Insumo');
const Event = require('../models/Event');

// 1. VER LA LISTA DE LO QUE FALTA (Público)
exports.obtenerInsumos = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const insumos = await Insumo.find({ eventoId });
        res.json(insumos);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener los insumos', error: error.message });
    }
};

// 2. AGREGAR ALGO A LA LISTA DE COMPRAS (Solo Anfitriones)
exports.crearInsumo = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { nombre, cantidad_requerida } = req.body;

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado.' });

        const nuevoInsumo = new Insumo({ eventoId, nombre, cantidad_requerida });
        await nuevoInsumo.save();
        
        res.status(201).json({ mensaje: 'Insumo agregado a la lista', insumo: nuevoInsumo });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al agregar el insumo', error: error.message });
    }
};

// 3. YO LO LLEVO (El invitado se ofrece)
exports.ofrecerseLlevar = async (req, res) => {
    try {
        const { insumoId } = req.params;
        const { nombre_invitado, cantidad_aportada, completado } = req.body;

        const insumo = await Insumo.findById(insumoId);
        if (!insumo) return res.status(404).json({ mensaje: 'Insumo no encontrado.' });

        insumo.responsables.push({ nombre_invitado, cantidad_aportada });
        
        // Si el invitado avisa que con lo suyo ya se cubre todo, marcamos como completado
        if (completado) {
            insumo.estado = 'completado';
        }

        await insumo.save();
        res.json({ mensaje: '¡Gracias por apañar!', insumo });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al registrarse para llevar', error: error.message });
    }
};

// 4. ELIMINAR DE LA LISTA (Solo Anfitriones)
exports.eliminarInsumo = async (req, res) => {
    try {
        const { insumoId } = req.params;
        await Insumo.findByIdAndDelete(insumoId);
        res.json({ mensaje: 'Insumo eliminado de la lista' });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar', error: error.message });
    }
};
