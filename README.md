# 🕐 Sistema de Marcación de Personal

Sistema completo de marcación de entrada/salida para personal con panel administrativo.

## 🚀 Características

- ✅ Login con cédula y contraseña
- ✅ Cambio de contraseña obligatorio en primer ingreso
- ✅ Marcación de entrada/salida
- ✅ Historial de marcaciones personal
- ✅ Panel administrativo completo
- ✅ Gestión de usuarios (CRUD)
- ✅ Reportes por fecha
- ✅ Dashboard con estadísticas
- ✅ 100% Responsive (móvil y desktop)
- ✅ Docker Compose (fácil instalación)

## 📋 Requisitos

- Docker
- Docker Compose
- pgAdmin (opcional, para administrar la BD)

## ⚡ Instalación Rápida

1. **Navegar al proyecto:**
```bash
cd ~/sistema-marcacion
```

2. **Iniciar todos los servicios:**
```bash
docker-compose up -d
```

3. **Verificar que todo esté corriendo:**
```bash
docker-compose ps
```

Deberías ver 3 contenedores corriendo:
- `marcacion-db` (PostgreSQL)
- `marcacion-backend` (Node.js)
- `marcacion-frontend` (Nginx)

4. **Acceder al sistema:**
- Frontend: http://localhost
- Backend API: http://localhost:3000
- PostgreSQL: localhost:5432

## 👤 Usuarios de Prueba

### Admin:
- **Cédula:** 0912345678
- **Contraseña:** 123456

### Usuario Regular:
- **Cédula:** 0923456789
- **Contraseña:** 123456

**IMPORTANTE:** Al primer login te pedirá cambiar la contraseña.

## 🗄️ Conectar pgAdmin a la Base de Datos

1. Abrir pgAdmin
2. Crear nueva conexión:
   - **Host:** localhost
   - **Puerto:** 5432
   - **Base de datos:** marcaciones_db
   - **Usuario:** marcacion_user
   - **Contraseña:** marcacion_pass_2024

## 🔧 Comandos Útiles

### Ver logs:
```bash
docker-compose logs -f
```

### Reiniciar servicios:
```bash
docker-compose restart
```

### Detener todo:
```bash
docker-compose down
```

### Limpiar y reiniciar (CUIDADO: borra la BD):
```bash
docker-compose down -v
docker-compose up -d
```

## 📱 Uso del Sistema

### Usuario Regular:
1. Login con cédula
2. Cambiar contraseña (primera vez)
3. Marcar entrada/salida
4. Ver historial personal

### Administrador:
1. Login con cédula de admin
2. Acceder al panel de administración
3. Gestionar usuarios (crear, editar, desactivar)
4. Ver reportes de marcaciones
5. Ver estadísticas generales

## 🔒 Seguridad

- ✅ Contraseñas hasheadas con bcrypt
- ✅ Autenticación JWT
- ✅ Validación de inputs
- ✅ Helmet.js para headers de seguridad
- ✅ CORS configurado

## 🐛 Troubleshooting

### Backend no conecta a PostgreSQL:
```bash
# Esperar 10-15 segundos después de iniciar
docker-compose logs postgres
```

### Frontend no carga:
```bash
docker-compose up -d --build frontend
```

## 📝 Licencia

MIT
