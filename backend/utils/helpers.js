const bcrypt = require('bcrypt');

async function generarHash(password) {
    const hash = await bcrypt.hash(password, 10);
    console.log(`Password: ${password}`);
    console.log(`Hash: ${hash}`);
    return hash;
}

// Obtener fecha y hora en zona horaria de Ecuador (UTC-5)
function obtenerFechaHoraEcuador() {
    // Crear fecha en UTC
    const ahora = new Date();

    // Convertir a hora de Ecuador (UTC-5)
    const offsetEcuador = -5 * 60; // -5 horas en minutos
    const offsetLocal = ahora.getTimezoneOffset(); // offset del sistema en minutos
    const diferenciaMinutos = offsetEcuador - offsetLocal;

    // Ajustar la fecha
    const fechaEcuador = new Date(ahora.getTime() + diferenciaMinutos * 60 * 1000);

    // Formatear fecha YYYY-MM-DD
    const año = fechaEcuador.getFullYear();
    const mes = String(fechaEcuador.getMonth() + 1).padStart(2, '0');
    const dia = String(fechaEcuador.getDate()).padStart(2, '0');
    const fecha = `${año}-${mes}-${dia}`;

    // Formatear hora HH:MM:SS
    const horas = String(fechaEcuador.getHours()).padStart(2, '0');
    const minutos = String(fechaEcuador.getMinutes()).padStart(2, '0');
    const segundos = String(fechaEcuador.getSeconds()).padStart(2, '0');
    const hora = `${horas}:${minutos}:${segundos}`;

    return { fecha, hora };
}

// Convertir array de marcaciones a CSV
function convertirMarcacionesACSV(marcaciones) {
    if (!marcaciones || marcaciones.length === 0) {
        return 'No hay datos para exportar';
    }

    // Headers del CSV
    const headers = ['Fecha', 'Hora', 'Cédula', 'Nombre', 'Apellido', 'Tipo', 'IP'];

    // Convertir datos a filas
    const filas = marcaciones.map(m => [
        m.fecha,
        m.hora,
        m.cedula,
        m.nombre,
        m.apellido,
        m.tipo.toUpperCase(),
        m.ip_address || 'N/A'
    ]);

    // Combinar headers y filas
    const csv = [
        headers.join(','),
        ...filas.map(fila => fila.join(','))
    ].join('\n');

    return csv;
}

// Validar que la contraseña sea fuerte
function validarPasswordFuerte(password) {
    const errores = [];

    // Mínimo 8 caracteres
    if (password.length < 8) {
        errores.push('La contraseña debe tener al menos 8 caracteres');
    }

    // Al menos una mayúscula
    if (!/[A-Z]/.test(password)) {
        errores.push('La contraseña debe contener al menos una letra mayúscula');
    }

    // Al menos un carácter especial
    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        errores.push('La contraseña debe contener al menos un carácter especial (!@#$%^&*...)');
    }

    // Al menos un número (opcional pero recomendado)
    if (!/[0-9]/.test(password)) {
        errores.push('La contraseña debe contener al menos un número');
    }

    return {
        valida: errores.length === 0,
        errores: errores
    };
}

// Si ejecutas este archivo directamente
if (require.main === module) {
    generarHash('123456');
    console.log('\n--- Fecha y Hora Ecuador ---');
    console.log(obtenerFechaHoraEcuador());
    console.log('\n--- Validación de Contraseña ---');
    console.log('123456:', validarPasswordFuerte('123456'));
    console.log('Password123!:', validarPasswordFuerte('Password123!'));
}

module.exports = { generarHash, obtenerFechaHoraEcuador, convertirMarcacionesACSV, validarPasswordFuerte };
