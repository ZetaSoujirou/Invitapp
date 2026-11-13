const Transporte = require('../models/Transporte');
const Event = require('../models/Event');

// 1. VER TODOS LOS AUTOS DISPONIBLES (Público)
exports.obtenerAutos = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const autos = await Transporte.find({ eventoId });
        res.json(autos);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener los transportes', error: error.message });
    }
};

// 2. OFRECER UN AUTO (Público/Invitado)
exports.ofrecerAuto = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { nombre_conductor, punto_partida, hora_salida, cupos_totales } = req.body;

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'Evento no encontrado.' });

        const nuevoAuto = new Transporte({
            eventoId,
            nombre_conductor,
            punto_partida,
            hora_salida,
            cupos_totales,
            cupos_disponibles: cupos_totales // Al principio están todos vacíos
        });

        await nuevoAuto.save();
        res.status(201).json({ mensaje: '¡Gracias por apañar con tu auto!', auto: nuevoAuto });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al ofrecer el auto', error: error.message });
    }
};

// 3. PEDIR UN ASIENTO (Público/Invitado)
exports.pedirAsiento = async (req, res) => {
    try {
        const { autoId } = req.params;
        const { nombre_invitado } = req.body;

        const auto = await Transporte.findById(autoId);
        if (!auto) return res.status(404).json({ mensaje: 'Auto no encontrado.' });

        // Verificamos si caben
        if (auto.cupos_disponibles <= 0) {
            return res.status(400).json({ mensaje: 'Pucha, este auto ya va lleno.' });
        }

        // Verificamos que no se haya subido ya
        const yaSubido = auto.pasajeros.some(p => p.nombre_invitado === nombre_invitado);
        if (yaSubido) {
            return res.status(400).json({ mensaje: 'Ya tienes un asiento reservado en este auto.' });
        }

        // Lo subimos y restamos un cupo
        auto.pasajeros.push({ nombre_invitado });
        auto.cupos_disponibles -= 1;

        await auto.save();
        res.json({ mensaje: '¡Asiento asegurado!', auto });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al pedir asiento', error: error.message });
    }
};

// 4. BAJARSE DEL AUTO (Público/Invitado)
exports.cancelarAsiento = async (req, res) => {
    try {
        const { autoId } = req.params;
        const { nombre_invitado } = req.body;

        const auto = await Transporte.findById(autoId);
        if (!auto) return res.status(404).json({ mensaje: 'Auto no encontrado.' });

        // Filtramos para sacar al pasajero
        const cantidadOriginal = auto.pasajeros.length;
        auto.pasajeros = auto.pasajeros.filter(p => p.nombre_invitado !== nombre_invitado);

        // Si realmente lo sacamos, le devolvemos el cupo al auto
        if (auto.pasajeros.length < cantidadOriginal) {
            auto.cupos_disponibles += 1;
            await auto.save();
            res.json({ mensaje: 'Te has bajado del auto exitosamente.', auto });
        } else {
            res.status(400).json({ mensaje: 'No estabas en este auto.' });
        }
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al cancelar asiento', error: error.message });
    }
};

// 5. ELIMINAR EL AUTO COMPLETO (Protegido o para el mismo conductor)
exports.eliminarAuto = async (req, res) => {
    try {
        const { autoId } = req.params;
        await Transporte.findByIdAndDelete(autoId);
        res.json({ mensaje: 'Auto eliminado de la lista' });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al eliminar el auto', error: error.message });
    }
};
