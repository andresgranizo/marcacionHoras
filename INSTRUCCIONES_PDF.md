# 📚 Cómo Generar el Manual en PDF

## Método 1: Usando el Script Automático (Recomendado)

```bash
cd /Users/andresgranizo/sistema-marcacion
./generar_pdf.sh
```

Esto abrirá el manual en tu navegador. Luego:
1. Presiona **Cmd + P** (Mac) o **Ctrl + P** (Windows)
2. En "Destino" selecciona: **"Guardar como PDF"**
3. Haz clic en **"Guardar"**
4. Guarda como: `MANUAL_USUARIO.pdf`

---

## Método 2: Manualmente desde el Navegador

1. **Abrir el archivo HTML:**
   ```bash
   open /Users/andresgranizo/sistema-marcacion/manual_template.html
   ```

2. **O navega a:**
   ```
   /Users/andresgranizo/sistema-marcacion/manual_template.html
   ```
   Y ábrelo con tu navegador (Chrome, Firefox, Safari)

3. **Imprimir a PDF:**
   - **Mac:** Cmd + P
   - **Windows:** Ctrl + P
   - **Linux:** Ctrl + P

4. **Configuración de impresión:**
   - Destino: **Guardar como PDF**
   - Diseño: **Vertical**
   - Márgenes: **Predeterminados**
   - Opciones: Dejar todo marcado
   - Escala: **100%**

5. **Guardar:**
   - Haz clic en "Guardar"
   - Nombre: `MANUAL_USUARIO.pdf`

---

## Método 3: Usando Chrome desde la Terminal

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --headless \
  --disable-gpu \
  --print-to-pdf="/Users/andresgranizo/sistema-marcacion/MANUAL_USUARIO.pdf" \
  "/Users/andresgranizo/sistema-marcacion/manual_template.html"
```

Este comando genera el PDF automáticamente sin abrir el navegador.

---

## ✨ Características del Manual

El manual generado incluye:

- ✅ **Portada profesional** con logo del instituto
- ✅ **Colores institucionales** (azul marino #1e3a5f y rojo #b23a48)
- ✅ **Tabla de contenidos** completa
- ✅ **8 secciones detalladas:**
  1. Introducción
  2. Acceso al Sistema
  3. Primer Ingreso
  4. Usuario Regular
  5. Panel de Administración
  6. Preguntas Frecuentes
  7. Solución de Problemas
  8. Seguridad

- ✅ **Guías paso a paso** con números
- ✅ **Ejemplos prácticos** con código
- ✅ **Tablas informativas**
- ✅ **Cajas de información** (info, importante, peligro, éxito)
- ✅ **Badges de estado** (Activo, Inactivo, Admin, Usuario)
- ✅ **Formato optimizado** para impresión
- ✅ **Total: ~40 páginas** de documentación completa

---

## 🎨 Personalización

Si deseas modificar el manual:

1. Edita el archivo:
   ```
   /Users/andresgranizo/sistema-marcacion/manual_template.html
   ```

2. Busca y modifica:
   - Textos: Dentro de las etiquetas HTML
   - Colores: En la sección `<style>`
   - Logo: Sección `.portada-logo`

3. Regenera el PDF usando cualquiera de los métodos anteriores

---

## 📧 Distribución

Una vez generado el PDF, puedes:

- 📧 Enviarlo por email a los empleados
- 📤 Subirlo al sistema de archivos institucional
- 🖨️ Imprimirlo para distribuir copias físicas
- 📱 Compartirlo por WhatsApp o Teams

---

## ⚙️ Solución de Problemas

### El navegador no se abre
```bash
# Intenta abrir manualmente
open /Users/andresgranizo/sistema-marcacion/manual_template.html
```

### Chrome no está instalado
- Usa Firefox, Safari o cualquier navegador moderno
- Todos soportan "Guardar como PDF"

### El PDF se ve mal
- Asegúrate de seleccionar escala 100%
- Verifica que los colores de fondo estén activados
- Usa Chrome para mejores resultados

---

**¡Listo!** Tu manual profesional estará disponible en PDF para distribución.
