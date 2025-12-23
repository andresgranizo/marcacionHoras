const API_URL = '/api';
let token = localStorage.getItem('token');
let usuario = JSON.parse(localStorage.getItem('usuario') || '{}');
let todosLosUsuarios = []; // Variable global para almacenar todos los usuarios

// Verificar si es admin
if (!token || !usuario.es_admin) {
    window.location.href = 'dashboard.html';
}

// Cargar estadísticas
async function cargarEstadisticas() {
    try {
        const response = await fetch(`${API_URL}/admin/dashboard`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();

        document.getElementById('totalUsuarios').textContent = data.total_usuarios_activos;
        document.getElementById('marcacionesHoy').textContent = data.marcaciones_hoy;
        document.getElementById('usuariosMarcaron').textContent = data.usuarios_marcaron_hoy;

    } catch (error) {
        console.error('Error al cargar estadísticas:', error);
    }
}

// Cargar usuarios
async function cargarUsuarios() {
    try {
        const response = await fetch(`${API_URL}/admin/usuarios`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        todosLosUsuarios = data.usuarios; // Guardar en variable global

        // Renderizar todos los usuarios inicialmente
        renderizarUsuarios(todosLosUsuarios);

        // Actualizar contador
        document.getElementById('totalEncontrados').textContent = todosLosUsuarios.length;

    } catch (error) {
        console.error('Error al cargar usuarios:', error);
    }
}

// Renderizar usuarios en la tabla
function renderizarUsuarios(usuarios) {
    const tbody = document.getElementById('usuariosTable');

    if (usuarios.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No se encontraron usuarios</td></tr>';
        return;
    }

    tbody.innerHTML = usuarios.map(u => `
        <tr>
            <td>${u.cedula}</td>
            <td>${u.nombre} ${u.apellido}</td>
            <td>${u.email || 'N/A'}</td>
            <td>${u.es_admin ? '<span class="badge badge-danger">Admin</span>' : '<span class="badge badge-success">Usuario</span>'}</td>
            <td>${u.activo ? '✅ Activo' : '❌ Inactivo'}</td>
            <td>
                <button class="btn btn-primary" style="padding: 5px 10px; margin: 2px;" onclick="resetPassword(${u.id})">🔑 Reset Password</button>
                <button class="btn btn-${u.activo ? 'danger' : 'success'}" style="padding: 5px 10px; margin: 2px;" onclick="toggleEstado(${u.id}, ${!u.activo})">${u.activo ? '❌ Desactivar' : '✅ Activar'}</button>
            </td>
        </tr>
    `).join('');
}

// Filtrar usuarios
function filtrarUsuarios() {
    const busqueda = document.getElementById('busquedaUsuarios').value.toLowerCase().trim();
    const filtroEstado = document.getElementById('filtroEstado').value;
    const filtroRol = document.getElementById('filtroRol').value;

    let usuariosFiltrados = todosLosUsuarios.filter(u => {
        // Filtro de búsqueda por texto
        const coincideBusqueda = busqueda === '' ||
            u.cedula.toLowerCase().includes(busqueda) ||
            u.nombre.toLowerCase().includes(busqueda) ||
            u.apellido.toLowerCase().includes(busqueda) ||
            (u.email && u.email.toLowerCase().includes(busqueda));

        // Filtro de estado
        const coincideEstado = filtroEstado === 'todos' ||
            (filtroEstado === 'activo' && u.activo) ||
            (filtroEstado === 'inactivo' && !u.activo);

        // Filtro de rol
        const coincideRol = filtroRol === 'todos' ||
            (filtroRol === 'admin' && u.es_admin) ||
            (filtroRol === 'usuario' && !u.es_admin);

        return coincideBusqueda && coincideEstado && coincideRol;
    });

    renderizarUsuarios(usuariosFiltrados);
    document.getElementById('totalEncontrados').textContent = usuariosFiltrados.length;
}

// Crear nuevo usuario
document.getElementById('formNuevoUsuario')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nuevoUsuario = {
        cedula: document.getElementById('nuevaCedula').value,
        nombre: document.getElementById('nuevoNombre').value,
        apellido: document.getElementById('nuevoApellido').value,
        email: document.getElementById('nuevoEmail').value,
        password: document.getElementById('nuevaPassword').value,
        es_admin: document.getElementById('nuevoEsAdmin').checked
    };

    try {
        const response = await fetch(`${API_URL}/admin/usuarios`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(nuevoUsuario)
        });

        const data = await response.json();

        if (!response.ok) {
            // Mostrar errores específicos del servidor
            if (data.errores && Array.isArray(data.errores)) {
                const mensajeErrores = data.errores.join('\n• ');
                alert(`${data.error}:\n• ${mensajeErrores}`);
            } else {
                throw new Error(data.error || 'Error al crear usuario');
            }
            return;
        }

        showAlert('Usuario creado exitosamente', 'success');
        document.getElementById('nuevoUsuarioForm').style.display = 'none';
        document.getElementById('formNuevoUsuario').reset();
        cargarUsuarios();
        cargarEstadisticas();

    } catch (error) {
        showAlert(error.message, 'danger');
    }
});

// Reset password
async function resetPassword(id) {
    const mensaje = 'Ingrese la nueva contraseña:\n\nRequisitos:\n• Mínimo 8 caracteres\n• Al menos 1 mayúscula\n• Al menos 1 número\n• Al menos 1 carácter especial (!@#$%...)\n\nEjemplo: Password123!';
    const nuevaPassword = prompt(mensaje);

    if (!nuevaPassword) {
        return;
    }

    if (nuevaPassword.length < 8) {
        alert('La contraseña debe tener al menos 8 caracteres');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/admin/usuarios/${id}/reset-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ nueva_password: nuevaPassword })
        });

        const data = await response.json();

        if (!response.ok) {
            // Mostrar errores específicos
            if (data.errores && Array.isArray(data.errores)) {
                const mensajeErrores = data.errores.join('\n• ');
                alert(`${data.error}:\n• ${mensajeErrores}`);
            } else {
                throw new Error(data.error);
            }
            return;
        }

        alert('Contraseña reseteada exitosamente.\nEl usuario deberá cambiarla en el próximo login.');

    } catch (error) {
        alert(error.message);
    }
}

// Toggle estado usuario
async function toggleEstado(id, nuevoEstado) {
    try {
        const response = await fetch(`${API_URL}/admin/usuarios/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ activo: nuevoEstado })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error);
        }

        cargarUsuarios();

    } catch (error) {
        alert(error.message);
    }
}

// Generar reporte
async function generarReporte() {
    const fechaInicio = document.getElementById('fechaInicio').value;
    const fechaFin = document.getElementById('fechaFin').value;

    if (!fechaInicio || !fechaFin) {
        alert('Debe seleccionar ambas fechas');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/admin/reportes/marcaciones?fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const data = await response.json();
        const tbody = document.getElementById('reporteTable');

        if (data.marcaciones.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No hay marcaciones en este rango</td></tr>';
            // Ocultar botón de descarga
            document.getElementById('btnDescargarReporte').style.display = 'none';
            return;
        }

        tbody.innerHTML = data.marcaciones.map(m => `
            <tr>
                <td>${m.fecha}</td>
                <td>${m.hora}</td>
                <td>${m.cedula}</td>
                <td>${m.nombre} ${m.apellido}</td>
                <td><span class="badge badge-${m.tipo === 'entrada' ? 'success' : 'danger'}">${m.tipo.toUpperCase()}</span></td>
                <td>${m.ip_address || 'N/A'}</td>
            </tr>
        `).join('');

        // Mostrar botón de descarga
        document.getElementById('btnDescargarReporte').style.display = 'inline-block';

    } catch (error) {
        console.error('Error al generar reporte:', error);
    }
}

// Descargar reporte en CSV/Excel
function descargarReporte() {
    const fechaInicio = document.getElementById('fechaInicio').value;
    const fechaFin = document.getElementById('fechaFin').value;

    if (!fechaInicio || !fechaFin) {
        alert('Debe seleccionar ambas fechas primero');
        return;
    }

    // Crear URL de descarga
    const url = `${API_URL}/admin/reportes/descargar?fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`;

    // Agregar token de autorización mediante fetch y blob
    fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
    })
    .then(async response => {
        if (!response.ok) {
            // Si hay error, leer el JSON de error
            const data = await response.json();
            throw new Error(data.error || 'Error al descargar el reporte');
        }
        return response.blob();
    })
    .then(blob => {
        // Crear enlace de descarga
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `reporte_${fechaInicio}_${fechaFin}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        showAlert('Reporte descargado exitosamente', 'success');
    })
    .catch(error => {
        console.error('Error al descargar:', error);
        alert('Error al descargar el reporte: ' + error.message);
    });
}

// Tabs
function openTab(tabName) {
    const tabs = document.querySelectorAll('.tab');
    const contents = document.querySelectorAll('.tab-content');

    tabs.forEach(t => t.classList.remove('active'));
    contents.forEach(c => c.classList.remove('active'));

    event.target.classList.add('active');
    document.getElementById(tabName).classList.add('active');
}

// Show/hide forms
function showNuevoUsuarioForm() {
    document.getElementById('nuevoUsuarioForm').style.display = 'block';
    document.getElementById('cargaMasivaForm').style.display = 'none';
}

function showCargaMasivaForm() {
    document.getElementById('cargaMasivaForm').style.display = 'block';
    document.getElementById('nuevoUsuarioForm').style.display = 'none';
    document.getElementById('resultadosCarga').style.display = 'none';
}

// Alert helper
function showAlert(message, type) {
    const alertContainer = document.getElementById('alert-container');
    alertContainer.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
    setTimeout(() => { alertContainer.innerHTML = ''; }, 5000);
}

// Carga masiva de usuarios
document.getElementById('formCargaMasiva')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const archivo = document.getElementById('archivoExcel').files[0];

    if (!archivo) {
        alert('Debe seleccionar un archivo Excel');
        return;
    }

    // Crear FormData
    const formData = new FormData();
    formData.append('archivo', archivo);

    try {
        // Mostrar loader
        const btnSubmit = e.target.querySelector('button[type="submit"]');
        const textoOriginal = btnSubmit.textContent;
        btnSubmit.disabled = true;
        btnSubmit.textContent = 'Procesando...';

        const response = await fetch(`${API_URL}/admin/usuarios/carga-masiva`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json();

        // Restaurar botón
        btnSubmit.disabled = false;
        btnSubmit.textContent = textoOriginal;

        if (!response.ok) {
            throw new Error(data.error || 'Error al cargar el archivo');
        }

        // Mostrar resultados
        document.getElementById('totalProcesados').textContent = data.resultados.total;
        document.getElementById('totalExitosos').textContent = data.resultados.exitosos;
        document.getElementById('totalErrores').textContent = data.resultados.errores.length;

        const listaErrores = document.getElementById('listaErrores');
        if (data.resultados.errores.length > 0) {
            listaErrores.innerHTML = '<h5 style="margin-top: 15px;">Detalles de errores:</h5><ul style="color: red; font-size: 13px;">' +
                data.resultados.errores.map(err =>
                    `<li>Fila ${err.fila} - Cédula: ${err.cedula} - ${err.error}</li>`
                ).join('') + '</ul>';
        } else {
            listaErrores.innerHTML = '<p style="color: green;">✓ Todos los usuarios fueron cargados exitosamente</p>';
        }

        document.getElementById('resultadosCarga').style.display = 'block';

        // Recargar tabla de usuarios
        cargarUsuarios();
        cargarEstadisticas();

        // Limpiar formulario
        document.getElementById('formCargaMasiva').reset();

        showAlert(`Carga completada: ${data.resultados.exitosos} usuarios creados`, 'success');

    } catch (error) {
        alert('Error al cargar el archivo: ' + error.message);
    }
});

// Init
cargarEstadisticas();
cargarUsuarios();
