const express = require('express');
const router = express.Router();
const usuariosController = require('../controllers/usuarios.controller');
const { verificarRol } = require('../middlewares/auth.middleware'); // Importamos tu nuevo middleware

// RF-01: Registro
router.post('/registro', usuariosController.registrarUsuario);

// RF-02: Login
router.post('/login', usuariosController.loginUsuario);

// 🚀 RF-03: RECUPERACIÓN DE CONTRASEÑA (¡Esta es la que debes agregar!)
router.post('/recuperar', usuariosController.recuperarContrasena);


// RF-04: Editar Perfil
router.put('/:id', usuariosController.editarUsuario);

// RF-04: Ruta Protegida (¡SOLO EL ADMIN PUEDE ENTRAR!)
// Agregamos el middleware antes del controlador
router.put('/editar/:id', verificarRol(['administrador']), usuariosController.editarUsuario);


module.exports = router;

