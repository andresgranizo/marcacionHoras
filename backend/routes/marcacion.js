const express = require('express');
const pool = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const { obtenerFechaHoraEcuador } = require('../utils/helpers');

const router = express.Router();

// MARCAR ENTRADA O SALIDA
router.post('/marcar', verifyToken, async (req, res) => {
    const { tipo, ubicacion_lat, ubicacion_lon, observaciones } = req.body;
    const usuario_id = req.user.id;

    if (!tipo || !['entrada', 'salida'].includes(tipo)) {
        return res.status(400).json({ error: 'Tipo de marcación inválido (debe ser "entrada" o "salida")' });
    }

    try {
        // Obtener fecha y hora en zona horaria de Ecuador
        const { fecha, hora } = obtenerFechaHoraEcuador();

        const result = await pool.query(
            `INSERT INTO marcaciones (usuario_id, tipo, fecha, hora, ip_address, ubicacion_lat, ubicacion_lon, observaciones)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [usuario_id, tipo, fecha, hora, req.ip, ubicacion_lat, ubicacion_lon, observaciones]
        );

        // Log de actividad
        await pool.query(
            'INSERT INTO logs_actividad (usuario_id, accion, detalles, ip_address) VALUES ($1, $2, $3, $4)',
            [usuario_id, `Marcación de ${tipo}`, `Fecha: ${fecha}, Hora: ${hora}`, req.ip]
        );

        res.json({
            message: `Marcación de ${tipo} registrada exitosamente`,
            marcacion: result.rows[0]
        });

    } catch (error) {
        console.error('Error al registrar marcación:', error);
        res.status(500).json({ error: 'Error al registrar marcación' });
    }
});

// OBTENER MARCACIONES DEL USUARIO
router.get('/mis-marcaciones', verifyToken, async (req, res) => {
    const usuario_id = req.user.id;
    const { fecha_inicio, fecha_fin } = req.query;

    try {
        let query = 'SELECT * FROM marcaciones WHERE usuario_id = $1';
        let params = [usuario_id];

        if (fecha_inicio && fecha_fin) {
            query += ' AND fecha BETWEEN $2 AND $3';
            params.push(fecha_inicio, fecha_fin);
        }

        query += ' ORDER BY fecha DESC, hora DESC';

        const result = await pool.query(query, params);

        res.json({ marcaciones: result.rows });

    } catch (error) {
        console.error('Error al obtener marcaciones:', error);
        res.status(500).json({ error: 'Error al obtener marcaciones' });
    }
});

// OBTENER MARCACIONES DEL DÍA
router.get('/hoy', verifyToken, async (req, res) => {
    const usuario_id = req.user.id;
    // Obtener fecha en zona horaria de Ecuador
    const { fecha } = obtenerFechaHoraEcuador();

    try {
        const result = await pool.query(
            'SELECT * FROM marcaciones WHERE usuario_id = $1 AND fecha = $2 ORDER BY hora ASC',
            [usuario_id, fecha]
        );

        res.json({ marcaciones: result.rows });

    } catch (error) {
        console.error('Error al obtener marcaciones del día:', error);
        res.status(500).json({ error: 'Error al obtener marcaciones' });
    }
});

module.exports = router;
