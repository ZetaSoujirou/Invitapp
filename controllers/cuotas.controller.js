const Cuota = require('../models/Cuota');
const Event = require('../models/Event');

// 1. OBTENER LA CUOTA DEL EVENTO (Público para los invitados)
exports.obtenerCuota = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const cuota = await Cuota.findOne({ eventoId: eventoId });
        
        if (!cuota) {
            return res.status(404).json({ mensaje: 'No hay información de cuotas configurada para este evento.' });
        }
        
        res.json(cuota);
    } catch (error) {
        res.status(500).json({ mensaje: 'Error al obtener la cuota', error: error.message });
    }
};

// 2. CREAR O ACTUALIZAR LA CUOTA (Solo Anfitrión/Co-organizador)
exports.configurarCuota = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { monto_total, monto_por_persona, datos_bancarios } = req.body;

        const evento = await Event.findById(eventoId);
        if (!evento) return res.status(404).json({ mensaje: 'El evento no existe.' });

        // Buscamos si ya existe una cuota. Si existe, la actualizamos; si no, la creamos.
        let cuota = await Cuota.findOne({ eventoId: eventoId });

        if (cuota) {
            cuota.monto_total = monto_total || cuota.monto_total;
            cuota.monto_por_persona = monto_por_persona || cuota.monto_por_persona;
            cuota.datos_bancarios = datos_bancarios || cuota.datos_bancarios;
            await cuota.save();
            return res.json({ mensaje: 'Configuración de cuota actualizada con éxito', cuota });
        } else {
            const nuevaCuota = new Cuota({
                eventoId,
                monto_total,
                monto_por_persona,
                datos_bancarios,
                aportantes: []
            });
            await nuevaCuota.save();
            return res.status(201).json({ mensaje: 'Cuota configurada con éxito', cuota: nuevaCuota });
        }
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al configurar la cuota', error: error.message });
    }
};

// 3. REGISTRAR UN PAGO (Añadir a un invitado a la lista de aportantes)
exports.registrarPago = async (req, res) => {
    try {
        const { eventoId } = req.params;
        const { nombre, monto_pagado } = req.body;

        const cuota = await Cuota.findOne({ eventoId: eventoId });
        if (!cuota) return res.status(404).json({ mensaje: 'Configuración de cuota no encontrada.' });

        // Evaluamos si pagó todo o solo una parte
        let estado = 'pendiente';
        if (monto_pagado >= cuota.monto_por_persona) {
            estado = 'pagado';
        } else if (monto_pagado > 0) {
            estado = 'parcial';
        }

        // Agregamos al aportante
        cuota.aportantes.push({
            nombre: nombre,
            monto_pagado: monto_pagado,
            estado_pago: estado,
            fecha_pago: new Date()
        });

        await cuota.save();
        res.json({ mensaje: 'Pago registrado con éxito', cuota });
    } catch (error) {
        res.status(400).json({ mensaje: 'Error al registrar el pago', error: error.message });
    }
};
