const API_URL = '/api';
let token = localStorage.getItem('token');
let usuario = JSON.parse(localStorage.getItem('usuario') || '{}');

// Verificar autenticación
if (!token) {
    window.location.href = 'login.html';
}

// Mostrar nombre del usuario
document.getElementById('userName').textContent = `${usuario.nombre} ${usuario.apellido}`;

// Mostrar botón admin si es admin
if (usuario.es_admin) {
    document.getElementById('adminBtn').style.display = 'inline-block';
}

// Actualizar fecha y hora
function updateDateTime() {
    const now = new Date();
    document.getElementById('currentDate').textContent = now.toLocaleDateString('es-ES', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
    document.getElementById('currentTime').textContent = now.toLocaleTimeString('es-ES');
}
updateDateTime();
setInterval(updateDateTime, 1000);

// Verificar si debe cambiar contraseña
if (usuario.debe_cambiar_password) {
    document.getElementById('cambioPasswordModal').style.display = 'block';
    document.getElementById('marcacionSection').style.display = 'none';
} else {
    document.getElementById('cambioPasswordModal').style.display = 'none';
    document.getElementById('marcacionSection').style.display = 'block';
    cargarMarcacionesHoy();
}

// Cambiar contraseña
document.getElementById('cambioPasswordForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();

    const passwordActual = document.getElementById('passwordActual').value;
    const passwordNueva = document.getElementById('passwordNueva').value;
    const passwordConfirmar = document.getElementById('passwordConfirmar').value;

    if (passwordNueva !== passwordConfirmar) {
        showAlert('Las contraseñas no coinciden', 'danger');
        return;
    }

    // Validación en frontend
    if (passwordNueva.length < 8) {
        showAlert('La contraseña debe tener al menos 8 caracteres', 'danger');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/cambiar-password`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                password_actual: passwordActual,
                password_nueva: passwordNueva
            })
        });

        const data = await response.json();

        if (!response.ok) {
            // Mostrar errores específicos del servidor
            if (data.errores && Array.isArray(data.errores)) {
                const mensajeErrores = data.errores.join('<br>• ');
                showAlert(`${data.error}:<br>• ${mensajeErrores}`, 'danger');
            } else {
                throw new Error(data.error || 'Error al cambiar contraseña');
            }
            return;
        }

        showAlert('Contraseña cambiada exitosamente', 'success');

        // Actualizar estado
        usuario.debe_cambiar_password = false;
        localStorage.setItem('usuario', JSON.stringify(usuario));

        // Mostrar sección de marcación
        setTimeout(() => {
            document.getElementById('cambioPasswordModal').style.display = 'none';
            document.getElementById('marcacionSection').style.display = 'block';
            cargarMarcacionesHoy();
        }, 1000);

    } catch (error) {
        showAlert(error.message, 'danger');
    }
});

// Marcar entrada/salida
async function marcar(tipo) {
    try {
        const response = await fetch(`${API_URL}/marcacion/marcar`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ tipo })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'Error al registrar marcación');
        }

        showAlert(`Marcación de ${tipo} registrada exitosamente`, 'success');
        cargarMarcacionesHoy();

    } catch (error) {
        showAlert(error.message, 'danger');
    }
}

// Cargar marcaciones del día
async function cargarMarcacionesHoy() {
    try {
        const response = await fetch(`${API_URL}/marcacion/hoy`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        const data = await response.json();

        const tbody = document.getElementById('marcacionesHoy');

        if (data.marcaciones.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" style="text-align: center;">No hay marcaciones hoy</td></tr>';
            return;
        }

        tbody.innerHTML = data.marcaciones.map(m => `
            <tr>
                <td><span class="badge badge-${m.tipo === 'entrada' ? 'success' : 'danger'}">${m.tipo.toUpperCase()}</span></td>
                <td>${m.hora}</td>
                <td>${m.ip_address || 'N/A'}</td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('Error al cargar marcaciones:', error);
    }
}

// Cerrar sesión
function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = 'login.html';
}

// Alert helper
function showAlert(message, type) {
    const alertContainer = document.getElementById('alert-container');
    alertContainer.innerHTML = `
        <div class="alert alert-${type}">
            ${message}
        </div>
    `;

    setTimeout(() => {
        alertContainer.innerHTML = '';
    }, 5000);
}
