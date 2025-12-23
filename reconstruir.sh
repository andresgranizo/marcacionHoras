#!/bin/bash

# Script para reconstruir completamente el sistema de marcación

echo "🔧 Reconstruyendo Sistema de Marcación..."
echo "=========================================="

# 1. Detener y eliminar contenedores
echo "1. Deteniendo contenedores..."
docker-compose down

# 2. Eliminar imágenes antiguas (opcional)
echo "2. Limpiando imágenes antiguas..."
docker rmi sistema-marcacion-backend sistema-marcacion-frontend 2>/dev/null || true

# 3. Reconstruir todo desde cero
echo "3. Reconstruyendo contenedores..."
docker-compose build --no-cache

# 4. Levantar servicios
echo "4. Levantando servicios..."
docker-compose up -d

# 5. Esperar a que los servicios inicien
echo "5. Esperando inicialización..."
sleep 8

# 6. Arreglar permisos del frontend
echo "6. Arreglando permisos..."
docker exec marcacion-frontend sh -c "chmod 644 /usr/share/nginx/html/*.html"
docker exec marcacion-frontend sh -c "chmod -R 644 /usr/share/nginx/html/css/* 2>/dev/null || true"
docker exec marcacion-frontend sh -c "chmod -R 644 /usr/share/nginx/html/js/* 2>/dev/null || true"
docker exec marcacion-frontend sh -c "chmod -R 644 /usr/share/nginx/html/img/* 2>/dev/null || true"
docker exec marcacion-frontend sh -c "chmod 755 /usr/share/nginx/html /usr/share/nginx/html/css /usr/share/nginx/html/js /usr/share/nginx/html/img 2>/dev/null || true"

# 7. Recargar nginx
echo "7. Recargando nginx..."
docker exec marcacion-frontend nginx -s reload

# 8. Verificar estado
echo "8. Verificando servicios..."
docker-compose ps

# 9. Probar acceso
echo ""
echo "9. Probando acceso..."
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost/login.html)

if [ "$HTTP_CODE" = "200" ]; then
    echo "✅ Sistema funcionando correctamente!"
    echo ""
    echo "🌐 URLs disponibles:"
    echo "   - Login: http://localhost/login.html"
    echo "   - Dashboard: http://localhost/dashboard.html"
    echo "   - Admin: http://localhost/admin.html"
    echo ""
    echo "🔐 Credenciales de prueba:"
    echo "   - Admin: 0912345678 / Password123!"
    echo "   - Usuario: 0923456789 / Password123!"
else
    echo "❌ Error: El frontend no responde correctamente (HTTP $HTTP_CODE)"
    echo "Revisa los logs con: docker-compose logs frontend"
fi

echo ""
echo "=========================================="
echo "✅ Reconstrucción completada!"
