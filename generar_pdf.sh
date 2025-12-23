#!/bin/bash

# Script para generar el PDF del manual usando Chrome

echo "📚 Generador de Manual en PDF"
echo "=============================="
echo ""

HTML_FILE="/Users/andresgranizo/sistema-marcacion/manual_template.html"
PDF_FILE="/Users/andresgranizo/sistema-marcacion/MANUAL_USUARIO.pdf"

# Verificar que existe el archivo HTML
if [ ! -f "$HTML_FILE" ]; then
    echo "❌ Error: No se encuentra el archivo HTML"
    exit 1
fi

echo "Abriendo Chrome para generar el PDF..."
echo ""
echo "Por favor:"
echo "1. Presiona Cmd + P (o Ctrl + P)"
echo "2. Selecciona 'Guardar como PDF' en destino"
echo "3. Haz clic en 'Guardar'"
echo "4. Guarda el archivo como: MANUAL_USUARIO.pdf"
echo ""

# Abrir el archivo HTML en Chrome
if [ -d "/Applications/Google Chrome.app" ]; then
    open -a "Google Chrome" "$HTML_FILE"
elif [ -d "/Applications/Firefox.app" ]; then
    open -a "Firefox" "$HTML_FILE"
else
    open "$HTML_FILE"
fi

echo ""
echo "✅ El navegador se ha abierto con el manual"
echo ""
echo "Instrucciones para guardar como PDF:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "1. Presiona: Cmd + P (Mac) o Ctrl + P (Windows)"
echo "2. En 'Destino' selecciona: 'Guardar como PDF'"
echo "3. Haz clic en 'Guardar'"
echo "4. Elige la ubicación y guarda como: MANUAL_USUARIO.pdf"
echo ""
echo "El manual se verá perfecto en PDF con:"
echo "  ✓ Colores institucionales"
echo "  ✓ Logo del instituto"
echo "  ✓ Formato profesional"
echo "  ✓ Tabla de contenidos"
echo ""
