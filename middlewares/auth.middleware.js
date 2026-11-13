const jwt = require('jsonwebtoken');

// Exportamos UNA sola función maestra que verifique el token y el rol al mismo tiempo
exports.verificarRol = (rolesPermitidos) => {
    return (req, res, next) => {
        
        // 1. Obtener el token del header de manera tolerante a mayúsculas/minúsculas
        const authHeader = req.headers['authorization'] || req.headers['Authorization'];

        if (!authHeader) {
            return res.status(401).json({ mensaje: "No se proporcionó un token de autenticación." });
        }

        // 2. Extraer el token quitando el prefijo 'Bearer '
        const token = authHeader.startsWith('Bearer ') 
            ? authHeader.slice(7, authHeader.length).trim() 
            : authHeader.trim();

        if (!token) {
            return res.status(401).json({ mensaje: "Formato de token inválido." });
        }

        try {
            // 3. Fallback de seguridad vital: usar una clave por defecto si falla el .env
            const jwtSecret = process.env.JWT_SECRET || 'secreto_super_seguro_invitapp_2026';

            // 4. Verificar el token
            const cifrado = jwt.verify(token, jwtSecret);
            
            // 5. Guardar datos en el request para el controlador
            req.usuario = cifrado;
            req.user = cifrado; // (Guardamos como req.user también por compatibilidad con otros módulos)

            // 6. Validar rol dinámico
            if (rolesPermitidos && rolesPermitidos.length > 0) {
                if (!rolesPermitidos.includes(req.usuario.rol)) {
                    return res.status(403).json({ 
                        mensaje: "Acceso denegado: No tienes los permisos requeridos para esta acción." 
                    });
                }
            }

            next();
        } catch (error) {
            console.error("❌ Error de JWT Auth:", error.message);
            return res.status(401).json({ mensaje: "Token no es válido o ha expirado" });
        }
    };
};

// Middleware para verificar SOLO la sesión (sin requerir un rol en específico)
exports.verificarToken = exports.verificarRol([]);
