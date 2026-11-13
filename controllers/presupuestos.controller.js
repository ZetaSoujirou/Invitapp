const Presupuesto = require('../models/Presupuesto');

exports.obtenerPresupuesto = async (req, res) => {
    try {
        let presupuesto = await Presupuesto.findOne({ eventoId: req.params.eventoId });
        if (!presupuesto) {
            presupuesto = new Presupuesto({ eventoId: req.params.eventoId });
            await presupuesto.save();
        }
        res.json(presupuesto);
    } catch (error) { res.status(500).json({ error: error.message }); }
};

exports.actualizarTotal = async (req, res) => {
    try {
        const { presupuesto_total } = req.body;
        const p = await Presupuesto.findOneAndUpdate(
            { eventoId: req.params.eventoId }, 
            { presupuesto_total }, 
            { new: true, upsert: true }
        );
        res.json({ mensaje: 'Presupuesto actualizado', presupuesto: p });
    } catch (error) { res.status(400).json({ error: error.message }); }
};

exports.agregarGasto = async (req, res) => {
    try {
        const p = await Presupuesto.findOne({ eventoId: req.params.eventoId });
        p.gastos.push(req.body); // { descripcion, monto, categoria }
        await p.save();
        res.json({ mensaje: 'Gasto registrado', presupuesto: p });
    } catch (error) { res.status(400).json({ error: error.message }); }
};

exports.eliminarGasto = async (req, res) => {
    try {
        const p = await Presupuesto.findOne({ eventoId: req.params.eventoId });
        p.gastos = p.gastos.filter(g => g._id.toString() !== req.params.gastoId);
        await p.save();
        res.json({ mensaje: 'Gasto eliminado', presupuesto: p });
    } catch (error) { res.status(400).json({ error: error.message }); }
};
