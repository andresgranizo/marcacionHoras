const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const { validarPasswordFuerte } = require('../utils/helpers');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'tu_secreto_super_seguro_2024';

// LOGIN
router.post('/login', [
    body('cedula').notEmpty().isLength({ min: 10, max: 10 }).withMessage('Cédula debe tener 10 dígitos'),
    body('password').notEmpty().withMessage('Contraseña es requerida')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }

    const { cedula, password } = req.body;

    try {
        // Buscar usuario
        const result = await pool.query(
            'SELECT * FROM usuarios WHERE cedula = $1 AND activo = TRUE',
            [cedula]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        const usuario = result.rows[0];

        // Verificar contraseña
        const passwordMatch = await bcrypt.compare(password, usuario.password_hash);

        if (!passwordMatch) {
            return res.status(401).json({ error: 'Credenciales inválidas' });
        }

        // Generar JWT token
        const token = jwt.sign(
            {
                id: usuario.id,
                cedula: usuario.cedula,
                es_admin: usuario.es_admin
            },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        // Log de actividad
        await pool.query(
            'INSERT INTO logs_actividad (usuario_id, accion, ip_address) VALUES ($1, $2, $3)',
            [usuario.id, 'Login exitoso', req.ip]
        );

        res.json({
            token,
            usuario: {
                id: usuario.id,
                cedula: usuario.cedula,
                nombre: usuario.nombre,
                apellido: usuario.apellido,
                es_admin: usuario.es_admin,
                debe_cambiar_password: usuario.debe_cambiar_password
            }
        });

    } catch (error) {
        console.error('Error en login:', error);
        res.status(500).json({ error: 'Error al iniciar sesión' });
    }
});

// CAMBIAR CONTRASEÑA
router.post('/cambiar-password', verifyToken, [
    body('password_actual').notEmpty().withMessage('Contraseña actual es requerida'),
    body('password_nueva').isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            error: 'Errores de validación',
            errores: errors.array().map(e => e.msg)
        });
    }

    const { password_actual, password_nueva } = req.body;
    const usuario_id = req.user.id;

    try {
        // Validar que la nueva contraseña sea fuerte
        const validacion = validarPasswordFuerte(password_nueva);
        if (!validacion.valida) {
            return res.status(400).json({
                error: 'La contraseña no cumple con los requisitos de seguridad',
                errores: validacion.errores
            });
        }

        // Obtener usuario
        const result = await pool.query('SELECT * FROM usuarios WHERE id = $1', [usuario_id]);
        const usuario = result.rows[0];

        // Verificar contraseña actual
        const passwordMatch = await bcrypt.compare(password_actual, usuario.password_hash);
        if (!passwordMatch) {
            return res.status(401).json({
                error: 'Contraseña actual incorrecta',
                errores: ['La contraseña actual que ingresaste no es correcta']
            });
        }

        // Hash nueva contraseña
        const password_hash = await bcrypt.hash(password_nueva, 10);

        // Actualizar contraseña
        await pool.query(
            'UPDATE usuarios SET password_hash = $1, debe_cambiar_password = FALSE, actualizado_en = CURRENT_TIMESTAMP WHERE id = $2',
            [password_hash, usuario_id]
        );

        // Log de actividad
        await pool.query(
            'INSERT INTO logs_actividad (usuario_id, accion, ip_address) VALUES ($1, $2, $3)',
            [usuario_id, 'Cambio de contraseña', req.ip]
        );

        res.json({ message: 'Contraseña actualizada exitosamente' });

    } catch (error) {
        console.error('Error al cambiar contraseña:', error);
        res.status(500).json({
            error: 'Error al cambiar contraseña',
            errores: ['Ocurrió un error al procesar su solicitud']
        });
    }
});

module.exports = router;
