/**
 * MD Collector - generate-icons.js
 * Script utilitario para generar los iconos de la extensión en 16x16, 48x48 y 128x128.
 * Puede ejecutarse con Node.js (usando canvas si está instalado) o abriendo en un navegador.
 */

const fs = require('fs');
const path = require('path');

// SVG fuente del icono de MD Collector
function getSvgIcon(size) {
  const strokeWidth = size <= 16 ? 2.5 : size <= 48 ? 3 : 4;
  const radius = Math.round(size * 0.2);
  
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0ea5e9"/>
      <stop offset="100%" stop-color="#6366f1"/>
    </linearGradient>
  </defs>
  <rect width="${size}" height="${size}" rx="${radius}" fill="url(#bgGrad)"/>
  <path d="M${size*0.2} ${size*0.2}H${size*0.8}V${size*0.8}H${size*0.2}V${size*0.2}Z" fill="none" stroke="#ffffff" stroke-width="${strokeWidth}" stroke-linejoin="round"/>
  <path d="M${size*0.3} ${size*0.65}V${size*0.35}L${size*0.45} ${size*0.5}L${size*0.6} ${size*0.35}V${size*0.65}" fill="none" stroke="#ffffff" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}

// Generador HTML / Canvas para navegador o uso directo
const htmlGenerator = `
<!DOCTYPE html>
<html>
<head><title>Generador de Iconos MD Collector</title></head>
<body style="background:#111; color:#fff; font-family:sans-serif; padding:30px;">
  <h2>Iconos generados para MD Collector</h2>
  <div id="canvases" style="display:flex; gap:20px; align-items:center;"></div>
  <p>Haz clic derecho en cada icono y selecciona "Guardar imagen como..." en la carpeta <code>icons/</code>.</p>
  <script>
    const sizes = [16, 48, 128];
    const container = document.getElementById('canvases');

    sizes.forEach(size => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');

      const img = new Image();
      const svgBlob = new Blob([\`${getSvgIcon(128)}\`], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);

      img.onload = () => {
        ctx.drawImage(img, 0, 0, size, size);
        URL.revokeObjectURL(url);
      };
      img.src = url;

      const wrap = document.createElement('div');
      wrap.style.textAlign = 'center';
      wrap.appendChild(canvas);
      wrap.innerHTML += \`<p>\${size}x\${size}</p>\`;
      container.appendChild(wrap);
    });
  </script>
</body>
</html>
`;

const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir, { recursive: true });
}

// Guardar los SVGs individuales por si se requieren editar
[16, 48, 128].forEach(size => {
  fs.writeFileSync(path.join(iconsDir, `icon${size}.svg`), getSvgIcon(size));
});

console.log('Iconos SVG generados en carpeta icons/ (16, 48, 128).');
console.log('Los archivos PNG existentes ya se encuentran en icons/icon16.png, icons/icon48.png, icons/icon128.png.');
