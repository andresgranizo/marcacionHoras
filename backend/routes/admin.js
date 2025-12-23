const express = require('express');
const bcrypt = require('bcrypt');
const { body, validationResult } = require('express-validator');
const pool = require('../config/database');
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const { convertirMarcacionesACSV, validarPasswordFuerte } = require('../utils/helpers');
const multer = require('multer');
const xlsx = require('xlsx');

const router = express.Router();

// Configurar multer para subir archivos
const upload = multer({
    dest: '/tmp/',
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB máximo
});

// Middleware: todas las rutas requieren admin
router.use(verifyToken);
router.use(verifyAdmin);

// LISTAR TODOS LOS USUARIOS
router.get('/usuarios', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, cedula, nombre, apellido, email, es_admin, activo, creado_en FROM usuarios ORDER BY creado_en DESC'
        );

        res.json({ usuarios: result.rows });
    } catch (error) {
        console.error('Error al listar usuarios:', error);
        res.status(500).json({ error: 'Error al obtener usuarios' });
    }
});

// CREAR NUEVO USUARIO
router.post('/usuarios', [
    body('cedula').isLength({ min: 10, max: 10 }).withMessage('La cédula debe tener 10 dígitos'),
    body('nombre').notEmpty().withMessage('El nombre es requerido'),
    body('apellido').notEmpty().withMessage('El apellido es requerido'),
    body('password').isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            error: 'Errores de validación',
            errores: errors.array().map(e => e.msg)
        });
    }

    const { cedula, nombre, apellido, email, password, es_admin } = req.body;

    try {
        // Validar que la contraseña sea fuerte
        const validacion = validarPasswordFuerte(password);
        if (!validacion.valida) {
            return res.status(400).json({
                error: 'La contraseña no cumple con los requisitos de seguridad',
                errores: validacion.errores
            });
        }

        // Verificar si ya existe
        const existente = await pool.query('SELECT id FROM usuarios WHERE cedula = $1', [cedula]);
        if (existente.rows.length > 0) {
            return res.status(400).json({
                error: 'Ya existe un usuario con esa cédula',
                errores: ['Un usuario con la cédula ' + cedula + ' ya está registrado']
            });
        }

        // Hash password
        const password_hash = await bcrypt.hash(password, 10);

        const result = await pool.query(
            `INSERT INTO usuarios (cedula, nombre, apellido, email, password_hash, es_admin)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, cedula, nombre, apellido, email, es_admin, activo`,
            [cedula, nombre, apellido, email, password_hash, es_admin || false]
        );

        res.status(201).json({
            message: 'Usuario creado exitosamente',
            usuario: result.rows[0]
        });

    } catch (error) {
        console.error('Error al crear usuario:', error);
        res.status(500).json({
            error: 'Error al crear usuario',
            errores: ['Ocurrió un error al crear el usuario']
        });
    }
});

// ACTUALIZAR USUARIO
router.put('/usuarios/:id', async (req, res) => {
    const { id } = req.params;
    const { nombre, apellido, email, activo } = req.body;

    try {
        const result = await pool.query(
            `UPDATE usuarios
             SET nombre = COALESCE($1, nombre),
                 apellido = COALESCE($2, apellido),
                 email = COALESCE($3, email),
                 activo = COALESCE($4, activo),
                 actualizado_en = CURRENT_TIMESTAMP
             WHERE id = $5
             RETURNING id, cedula, nombre, apellido, email, activo`,
            [nombre, apellido, email, activo, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Usuario no encontrado' });
        }

        res.json({
            message: 'Usuario actualizado exitosamente',
            usuario: result.rows[0]
        });

    } catch (error) {
        console.error('Error al actualizar usuario:', error);
        res.status(500).json({ error: 'Error al actualizar usuario' });
    }
});

// RESETEAR CONTRASEÑA
router.post('/usuarios/:id/reset-password', async (req, res) => {
    const { id } = req.params;
    const { nueva_password } = req.body;

    if (!nueva_password || nueva_password.length < 8) {
        return res.status(400).json({
            error: 'Contraseña debe tener al menos 8 caracteres',
            errores: ['La contraseña debe tener al menos 8 caracteres']
        });
    }

    try {
        // Validar que la contraseña sea fuerte
        const validacion = validarPasswordFuerte(nueva_password);
        if (!validacion.valida) {
            return res.status(400).json({
                error: 'La contraseña no cumple con los requisitos de seguridad',
                errores: validacion.errores
            });
        }

        const password_hash = await bcrypt.hash(nueva_password, 10);

        await pool.query(
            'UPDATE usuarios SET password_hash = $1, debe_cambiar_password = TRUE WHERE id = $2',
            [password_hash, id]
        );

        res.json({ message: 'Contraseña reseteada exitosamente' });

    } catch (error) {
        console.error('Error al resetear contraseña:', error);
        res.status(500).json({
            error: 'Error al resetear contraseña',
            errores: ['Ocurrió un error al resetear la contraseña']
        });
    }
});

// REPORTE: Todas las marcaciones
router.get('/reportes/marcaciones', async (req, res) => {
    const { fecha_inicio, fecha_fin, usuario_id } = req.query;

    try {
        let query = `
            SELECT m.*, u.cedula, u.nombre, u.apellido
            FROM marcaciones m
            JOIN usuarios u ON m.usuario_id = u.id
            WHERE 1=1
        `;
        let params = [];
        let paramCount = 1;

        if (fecha_inicio && fecha_fin) {
            query += ` AND m.fecha BETWEEN $${paramCount} AND $${paramCount + 1}`;
            params.push(fecha_inicio, fecha_fin);
            paramCount += 2;
        }

        if (usuario_id) {
            query += ` AND m.usuario_id = $${paramCount}`;
            params.push(usuario_id);
        }

        query += ' ORDER BY m.fecha DESC, m.hora DESC';

        const result = await pool.query(query, params);

        res.json({ marcaciones: result.rows });

    } catch (error) {
        console.error('Error al generar reporte:', error);
        res.status(500).json({ error: 'Error al generar reporte' });
    }
});

// DASHBOARD: Estadísticas
router.get('/dashboard', async (req, res) => {
    try {
        const fecha_hoy = new Date().toISOString().split('T')[0];

        // Total usuarios activos
        const usuarios = await pool.query('SELECT COUNT(*) as total FROM usuarios WHERE activo = TRUE');

        // Marcaciones de hoy
        const marcaciones_hoy = await pool.query('SELECT COUNT(*) as total FROM marcaciones WHERE fecha = $1', [fecha_hoy]);

        // Usuarios que marcaron hoy
        const usuarios_marcaron = await pool.query(
            'SELECT COUNT(DISTINCT usuario_id) as total FROM marcaciones WHERE fecha = $1',
            [fecha_hoy]
        );

        res.json({
            total_usuarios_activos: parseInt(usuarios.rows[0].total),
            marcaciones_hoy: parseInt(marcaciones_hoy.rows[0].total),
            usuarios_marcaron_hoy: parseInt(usuarios_marcaron.rows[0].total)
        });

    } catch (error) {
        console.error('Error al obtener dashboard:', error);
        res.status(500).json({ error: 'Error al obtener estadísticas' });
    }
});

// DESCARGAR REPORTE EN CSV
router.get('/reportes/descargar', async (req, res) => {
    const { fecha_inicio, fecha_fin, usuario_id } = req.query;

    try {
        // Validar que se proporcionen fechas
        if (!fecha_inicio || !fecha_fin) {
            return res.status(400).json({
                error: 'Debe proporcionar fecha_inicio y fecha_fin'
            });
        }

        let query = `
            SELECT m.*, u.cedula, u.nombre, u.apellido
            FROM marcaciones m
            JOIN usuarios u ON m.usuario_id = u.id
            WHERE 1=1
        `;
        let params = [];
        let paramCount = 1;

        if (fecha_inicio && fecha_fin) {
            query += ` AND m.fecha BETWEEN $${paramCount} AND $${paramCount + 1}`;
            params.push(fecha_inicio, fecha_fin);
            paramCount += 2;
        }

        if (usuario_id) {
            query += ` AND m.usuario_id = $${paramCount}`;
            params.push(usuario_id);
        }

        query += ' ORDER BY m.fecha DESC, m.hora DESC';

        const result = await pool.query(query, params);

        // Validar que haya datos
        if (!result.rows || result.rows.length === 0) {
            return res.status(404).json({
                error: 'No hay marcaciones en el rango de fechas seleccionado'
            });
        }

        // Convertir a CSV
        const csv = convertirMarcacionesACSV(result.rows);

        // Nombre del archivo con fechas
        const nombreArchivo = `reporte_marcaciones_${fecha_inicio}_${fecha_fin}.csv`;

        // Enviar como descarga con BOM para Excel UTF-8
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');

        // Enviar CSV con BOM
        res.send('\uFEFF' + csv);

    } catch (error) {
        console.error('Error al generar CSV:', error);
        res.status(500).json({
            error: 'Error al generar reporte',
            detalle: error.message
        });
    }
});

// CARGA MASIVA DE USUARIOS DESDE EXCEL
router.post('/usuarios/carga-masiva', upload.single('archivo'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Debe proporcionar un archivo Excel' });
        }

        // Leer archivo Excel
        const workbook = xlsx.readFile(req.file.path);
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];

        // Convertir a JSON (saltando la primera fila de encabezados)
        const data = xlsx.utils.sheet_to_json(worksheet, {
            header: ['cedula', 'apellidos_nombres', 'password'],
            range: 2 // Empieza desde la fila 3 (índice 2)
        });

        if (data.length === 0) {
            return res.status(400).json({
                error: 'El archivo está vacío o no tiene el formato correcto'
            });
        }

        const resultados = {
            exitosos: 0,
            errores: [],
            total: data.length
        };

        // Procesar cada usuario
        for (let i = 0; i < data.length; i++) {
            const fila = data[i];
            const numeroFila = i + 3; // Número de fila real en Excel

            try {
                // Validar que tenga cédula
                if (!fila.cedula) {
                    resultados.errores.push({
                        fila: numeroFila,
                        error: 'Falta la cédula'
                    });
                    continue;
                }

                // Limpiar y validar cédula
                const cedula = String(fila.cedula).trim();

                if (cedula.length !== 10) {
                    resultados.errores.push({
                        fila: numeroFila,
                        cedula: cedula,
                        error: 'La cédula debe tener 10 dígitos'
                    });
                    continue;
                }

                // Extraer nombre y apellido
                const nombreCompleto = String(fila.apellidos_nombres || '').trim();
                if (!nombreCompleto) {
                    resultados.errores.push({
                        fila: numeroFila,
                        cedula: cedula,
                        error: 'Falta el nombre completo'
                    });
                    continue;
                }

                // Separar apellidos y nombres (formato: "APELLIDO1 APELLIDO2 NOMBRE1 NOMBRE2")
                const partes = nombreCompleto.split(' ').filter(p => p.length > 0);

                let apellido, nombre;
                if (partes.length >= 3) {
                    // Asumimos primeros 2 son apellidos, resto son nombres
                    apellido = partes.slice(0, 2).join(' ');
                    nombre = partes.slice(2).join(' ');
                } else if (partes.length === 2) {
                    apellido = partes[0];
                    nombre = partes[1];
                } else {
                    apellido = partes[0];
                    nombre = partes[0];
                }

                // Verificar si ya existe
                const existente = await pool.query(
                    'SELECT id FROM usuarios WHERE cedula = $1',
                    [cedula]
                );

                if (existente.rows.length > 0) {
                    resultados.errores.push({
                        fila: numeroFila,
                        cedula: cedula,
                        error: 'Usuario ya existe'
                    });
                    continue;
                }

                // La contraseña es la cédula (debe cambiarla en el primer login)
                const password_hash = await bcrypt.hash(cedula, 10);

                // Insertar usuario
                await pool.query(
                    `INSERT INTO usuarios (cedula, nombre, apellido, password_hash, es_admin, debe_cambiar_password, activo)
                     VALUES ($1, $2, $3, $4, FALSE, TRUE, TRUE)`,
                    [cedula, nombre, apellido, password_hash]
                );

                resultados.exitosos++;

            } catch (error) {
                console.error(`Error procesando fila ${numeroFila}:`, error);
                resultados.errores.push({
                    fila: numeroFila,
                    cedula: fila.cedula || 'N/A',
                    error: error.message
                });
            }
        }

        // Eliminar archivo temporal
        const fs = require('fs');
        fs.unlinkSync(req.file.path);

        res.json({
            message: 'Carga masiva completada',
            resultados: resultados
        });

    } catch (error) {
        console.error('Error en carga masiva:', error);
        res.status(500).json({
            error: 'Error al procesar el archivo',
            detalle: error.message
        });
    }
});

module.exports = router;
