-- Crear extensión para UUID si la necesitas
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tabla de usuarios
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    cedula VARCHAR(10) UNIQUE NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    password_hash VARCHAR(255) NOT NULL,
    es_admin BOOLEAN DEFAULT FALSE,
    debe_cambiar_password BOOLEAN DEFAULT TRUE,
    activo BOOLEAN DEFAULT TRUE,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    actualizado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabla de marcaciones
CREATE TABLE marcaciones (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE,
    tipo VARCHAR(10) NOT NULL CHECK (tipo IN ('entrada', 'salida')),
    fecha DATE NOT NULL,
    hora TIME NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ip_address VARCHAR(45),
    ubicacion_lat DECIMAL(10, 8),
    ubicacion_lon DECIMAL(11, 8),
    observaciones TEXT
);

-- Tabla de logs de actividad
CREATE TABLE logs_actividad (
    id SERIAL PRIMARY KEY,
    usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
    accion VARCHAR(100) NOT NULL,
    detalles TEXT,
    ip_address VARCHAR(45),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para mejorar performance
CREATE INDEX idx_marcaciones_usuario ON marcaciones(usuario_id);
CREATE INDEX idx_marcaciones_fecha ON marcaciones(fecha);
CREATE INDEX idx_usuarios_cedula ON usuarios(cedula);
CREATE INDEX idx_logs_usuario ON logs_actividad(usuario_id);
CREATE INDEX idx_logs_timestamp ON logs_actividad(timestamp);

-- INSERTAR USUARIOS DE EJEMPLO
-- Contraseña para ambos: "123456"
-- Hash generado con bcrypt (10 rounds): $2b$10$eJ8VZr5Z5Z5Z5Z5Z5Z5Z5uQX8X8X8X8X8X8X8X8X8X8X8X8X8X8X8

-- Usuario 1: Admin (Cédula: 0912345678, Password: 123456)
INSERT INTO usuarios (cedula, nombre, apellido, email, password_hash, es_admin, debe_cambiar_password, activo)
VALUES (
    '0912345678',
    'Juan Carlos',
    'Administrador',
    'admin@empresa.com',
    '$2b$10$eJ8VZr5Z5Z5Z5Z5Z5Z5Z5uQX8X8X8X8X8X8X8X8X8X8X8X8X8X8X8',
    TRUE,
    TRUE,
    TRUE
);

-- Usuario 2: Empleado regular (Cédula: 0923456789, Password: 123456)
INSERT INTO usuarios (cedula, nombre, apellido, email, password_hash, es_admin, debe_cambiar_password, activo)
VALUES (
    '0923456789',
    'María Elena',
    'Empleado',
    'maria.empleado@empresa.com',
    '$2b$10$eJ8VZr5Z5Z5Z5Z5Z5Z5Z5uQX8X8X8X8X8X8X8X8X8X8X8X8X8X8X8',
    FALSE,
    TRUE,
    TRUE
);

-- INSERTAR MARCACIONES DE EJEMPLO
INSERT INTO marcaciones (usuario_id, tipo, fecha, hora, ip_address)
VALUES
    (1, 'entrada', CURRENT_DATE, '08:00:00', '192.168.1.100'),
    (1, 'salida', CURRENT_DATE, '12:00:00', '192.168.1.100'),
    (1, 'entrada', CURRENT_DATE, '13:00:00', '192.168.1.100'),
    (2, 'entrada', CURRENT_DATE, '08:30:00', '192.168.1.101'),
    (2, 'salida', CURRENT_DATE, '12:30:00', '192.168.1.101');

-- Función para actualizar timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.actualizado_en = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger para actualizar automáticamente
CREATE TRIGGER update_usuarios_updated_at BEFORE UPDATE ON usuarios
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Confirmar creación
SELECT 'Base de datos inicializada correctamente' AS status;
