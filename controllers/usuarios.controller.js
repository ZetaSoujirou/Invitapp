const Usuario = require('../models/Usuario');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');

// 🚀 TRANSPORTER CONFIGURADO PARA INVITA APP
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.MAIL_USER || 'invitapp.webmaster@gmail.com',
        pass: process.env.MAIL_PASS || 'Webmaster2026'
    }
});

// ==========================================
// RF-01: Registro de Usuario
// ==========================================
exports.registrarUsuario = async (req, res) => {
    try {
        const correoRaw = req.body.correo || req.body.email;
        const contrasenaRaw = req.body.contrasena || req.body.password;
        const { nombre, rol } = req.body;

        if (!correoRaw || !contrasenaRaw || !nombre) {
            return res.status(400).json({ mensaje: "Nombre, correo y contraseña son obligatorios" });
        }

        const correoLimpio = String(correoRaw).trim().toLowerCase();

        // Validar si el correo ya existe
        const existe = await Usuario.findOne({ 
            $or: [{ correo: correoLimpio }, { email: correoLimpio }] 
        });

        if (existe) {
            return res.status(400).json({ mensaje: "El correo ya está en uso" });
        }

        // Generar salt y encriptar la contraseña
        const salt = await bcrypt.genSalt(10);
        const contrasenaEncriptada = await bcrypt.hash(contrasenaRaw.trim(), salt);

        const nuevo = new Usuario({ 
            nombre: nombre.trim(), 
            correo: correoLimpio, 
            contrasena: contrasenaEncriptada, 
            rol: rol || 'anfitrion' 
        });

        await nuevo.save();

        console.log("✅ Usuario registrado en MongoDB:", nuevo.correo);

        const datosPublicos = nuevo.toObject ? nuevo.toObject() : { ...nuevo };
        delete datosPublicos.contrasena;
        delete datosPublicos.password;

        res.status(201).json({ 
            mensaje: "Usuario creado con éxito", 
            usuario: datosPublicos 
        });

    } catch (error) {
        console.error("❌ Error en el registro:", error.message);
        res.status(500).json({ mensaje: "Error al registrar usuario", error: error.message });
    }
};

// ==========================================
// RF-02: Inicio de Sesión (BLINDADO)
// ==========================================
exports.loginUsuario = async (req, res) => {
    try {
        const correoRaw = req.body.correo || req.body.email;
        const contrasenaRaw = req.body.contrasena || req.body.password;

        if (!correoRaw || !contrasenaRaw) {
            return res.status(400).json({ mensaje: "Correo y contraseña son requeridos" });
        }

        const correoLimpio = String(correoRaw).trim().toLowerCase();
        const contrasenaLimpia = String(contrasenaRaw).trim();

        console.log(`Intentando login con: [${correoLimpio}]`);

        // Buscamos al usuario en MongoDB por correo o email
        const usuario = await Usuario.findOne({ 
            $or: [{ correo: correoLimpio }, { email: correoLimpio }] 
        });

        if (!usuario) {
            console.log(`❌ Usuario [${correoLimpio}] no existe en Mongo.`);
            return res.status(401).json({ mensaje: "Correo o contraseña incorrectos" });
        }

        const hashGuardado = usuario.contrasena || usuario.password;
        if (!hashGuardado) {
            return res.status(401).json({ mensaje: "Correo o contraseña incorrectos" });
        }

        // Comparamos la contraseña encriptada
        const contrasenaValida = await bcrypt.compare(contrasenaLimpia, hashGuardado);
        if (!contrasenaValida) {
            console.log(`❌ Contraseña incorrecta para [${correoLimpio}]`);
            return res.status(401).json({ mensaje: "Correo o contraseña incorrectos" });
        }

        // 🚀 FALLBACK PARA JWT_SECRET SI NO ESTÁ EN EL .ENV
        const jwtSecret = process.env.JWT_SECRET || 'secreto_super_seguro_invitapp_2026';

        const token = jwt.sign(
            { id: usuario._id, rol: usuario.rol || 'anfitrion' }, 
            jwtSecret, 
            { expiresIn: '24h' } 
        );

        // Convertir Mongoose document a objeto JS plano de forma segura
        const datosPublicos = usuario.toObject ? usuario.toObject() : { ...usuario };
        delete datosPublicos.contrasena;
        delete datosPublicos.password;

        console.log(`✅ Login exitoso: [${correoLimpio}] (Rol: ${usuario.rol || 'anfitrion'})`);

        res.status(200).json({ 
            mensaje: "Login exitoso",
            usuario: datosPublicos,
            token: token 
        });

    } catch (error) {
        console.error("❌ Error en el servidor al intentar login:", error);
        res.status(500).json({ mensaje: "Error en el servidor", error: error.message });
    }
};

// ==========================================
// RF-03: Recuperación de Contraseña
// ==========================================
exports.recuperarContrasena = async (req, res) => {
    try {
        const correoRaw = req.body.correo || req.body.email;
        if (!correoRaw) {
            return res.status(400).json({ mensaje: "El correo es obligatorio" });
        }

        const correoLimpio = String(correoRaw).trim().toLowerCase();

        const usuario = await Usuario.findOne({ 
            $or: [{ correo: correoLimpio }, { email: correoLimpio }] 
        });

        if (!usuario) {
            return res.status(404).json({ mensaje: "El correo no está registrado" });
        }

        const contrasenaTemporal = Math.random().toString(36).substring(2, 8); 

        const salt = await bcrypt.genSalt(10);
        const contrasenaEncriptada = await bcrypt.hash(contrasenaTemporal, salt);

        usuario.contrasena = contrasenaEncriptada;
        await usuario.save();

        const mailOptions = {
            from: '"Invita App ✨" <invitapp.webmaster@gmail.com>',
            to: usuario.correo || usuario.email,
            subject: 'Restablecimiento de Contraseña - Invita App ✨',
            html: `
                <div style="font-family: sans-serif; padding: 20px; color: #333;">
                    <h2>Hola, ${usuario.nombre}</h2>
                    <p>Has solicitado restablecer tu contraseña para acceder a <strong>Invita App</strong>.</p>
                    <p>Tu clave temporal de acceso es: <strong>${contrasenaTemporal}</strong></p>
                    <p>Por seguridad, te recomendamos cambiarla al ingresar a tu perfil.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);

        res.status(200).json({ mensaje: "Correo de recuperación enviado con éxito" });

    } catch (error) {
        console.error("❌ Error al recuperar contraseña:", error.message);
        res.status(500).json({ mensaje: "Error al procesar la solicitud", error: error.message });
    }
};

// ==========================================
// RF-04: Cambiar Contraseña
// ==========================================
exports.cambiarContrasena = async (req, res) => {
    try {
        const correoRaw = req.body.correo || req.body.email;
        const { contrasenaActual, nuevaContrasena } = req.body;

        if (!correoRaw || !contrasenaActual || !nuevaContrasena) {
            return res.status(400).json({ mensaje: "Todos los campos son requeridos" });
        }

        const correoLimpio = String(correoRaw).trim().toLowerCase();
        const usuario = await Usuario.findOne({ 
            $or: [{ correo: correoLimpio }, { email: correoLimpio }] 
        });

        if (!usuario) return res.status(404).json({ mensaje: "Usuario no encontrado" });

        const hashGuardado = usuario.contrasena || usuario.password;
        const esValida = await bcrypt.compare(contrasenaActual, hashGuardado);
        if (!esValida) return res.status(400).json({ mensaje: "Contraseña actual incorrecta" });

        const salt = await bcrypt.genSalt(10);
        usuario.contrasena = await bcrypt.hash(nuevaContrasena, salt);
        await usuario.save();

        res.status(200).json({ mensaje: "¡Contraseña actualizada!" });
    } catch (error) {
        res.status(500).json({ mensaje: "Error en el servidor", error: error.message });
    }
};

// ==========================================
// RF-04: Editar Perfil
// ==========================================
exports.editarUsuario = async (req, res) => {
    try {
        const { id } = req.params;
        let datosActualizados = { ...req.body }; 

        if (datosActualizados.contrasena || datosActualizados.password) {
            const pass = datosActualizados.contrasena || datosActualizados.password;
            const salt = await bcrypt.genSalt(10);
            datosActualizados.contrasena = await bcrypt.hash(pass, salt);
            delete datosActualizados.password;
        }

        const usuarioEditado = await Usuario.findByIdAndUpdate(
            id, 
            datosActualizados, 
            { returnDocument: 'after' }
        );

        if (!usuarioEditado) {
            return res.status(404).json({ mensaje: "Usuario no encontrado" });
        }

        const datosPublicos = usuarioEditado.toObject ? usuarioEditado.toObject() : { ...usuarioEditado };
        delete datosPublicos.contrasena;
        delete datosPublicos.password;

        res.status(200).json({ mensaje: "Perfil actualizado", usuario: datosPublicos }); 
    } catch (error) {
        res.status(400).json({ mensaje: "Error al actualizar", error: error.message });
    }
};
