const CheckIn = require('../models/CheckIn');
const Event = require('../models/Event');

exports.obtenerListaPuerta = async (req, res) => {
    try {
        const lista = await CheckIn.find({ eventoId: req.params.eventoId }).sort({ hora_ingreso: -1 });
        res.json(lista);
    } catch (error) { res.status(500).json({ error: error.message }); }
};

exports.escanearQR = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { invitadoId, nombre_invitado } = req.body;

        // Evitar que escaneen el mismo pase 2 veces
        const yaEntro = await CheckIn.findOne({ eventoId, invitadoId });
        if (yaEntro) return res.status(400).json({ mensaje: '¡ALERTA! Este invitado ya ingresó.' });

        const ingreso = new CheckIn({ eventoId, invitadoId, nombre_invitado });
        await ingreso.save();

        res.status(201).json({ mensaje: 'Acceso Permitido. ¡Bienvenido!', checkin: ingreso });
    } catch (error) { res.status(400).json({ error: error.message }); }
};
