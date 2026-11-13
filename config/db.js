const mongoose = require('mongoose');

const conectarDB = async () => {
    try {
        // Mongoose se conecta usando la URL secreta de tu .env
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Base de datos Invitapp conectada con éxito en la nube');
    } catch (error) {
        console.error('❌ Error fatal conectando a MongoDB:', error.message);
        process.exit(1); // Detiene el servidor si la base de datos se cae
    }
};

module.exports = conectarDB;
