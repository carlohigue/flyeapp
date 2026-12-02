# Flyeapp

Creador web liviano y minimalista de flyers para eventos de música, canto, danza y actividades culturales. Corre **100% en el navegador** (sin backend, sin frameworks y sin pasos de compilación).

---

## Características principales

* **Imágenes y proporciones flexibles:** soporta de **0 a 3 imágenes** apiladas verticalmente con proporciones rápidas (`1/3`, `1/2`, `2/3`, `100%`), ubicación superior o inferior y control fino de espacio relativo.
* **Transiciones con degradado:** degradado suave entre la zona fotográfica y el color de fondo, además de fusión degradada entre múltiples fotos apiladas.
* **Edición y recorte en vivo:** arrastrar y hacer zoom directo sobre el lienzo (o con controles), más ajustes de brillo (oscurecer/aclarar para usar fotos como fondo), contraste, saturación, tinte de color y viñeta.
* **Secciones modulares activables y reordenables:**
  * Nombre del evento
  * Subtítulo / Temática
  * Artistas / Lineup (soporta formato `Etiqueta: descripción` para destacar títulos en negrita)
  * Fecha y hora (texto limpio o etiqueta tipo *pill*)
  * Ubicación del evento (con ícono opcional y detalle de sala/piso)
  * Detalles adicionales
  * Entradas / Llamado a la acción (texto o botón destacado)
  * Redes sociales (Instagram, WhatsApp, TikTok y Web con íconos vectoriales)
  * Código QR (subida de imagen con marco blanco opcional para escaneo)
  * Separador visual y pie con organizadores + hasta 2 logos PNG
* **Consistencia visual:** 4 plantillas base, 8 paletas de color prearmadas + colores personalizados, 5 parejas tipográficas (incluyendo **Garamond**) y guardado de **Mis estilos** en `localStorage` o respaldo completo en `.flyeapp.json`.
* **Exportación lista para redes y WhatsApp:** formatos `4:5` (Post), `9:16` (Historia / WhatsApp Status), `1:1` (Cuadrado) y `16:9` (Banner) en **PNG**, **JPG** o **WebP** (1×, 1.5× y 2×), más copiado directo al portapapeles.

---

## Uso rápido (sin servidor)

1. Descarga o clona este repositorio.
2. Haz doble clic en `index.html` para abrirlo directamente en Chrome, Safari o Firefox.

No requiere instalar Node.js ni levantar un servidor local.

---

## Estructura del proyecto

```text
Flyeapp/
├── index.html          # Estructura principal del editor y modales
├── favicon.svg         # Ícono vectorial (> + clave de sol)
├── css/
│   └── styles.css      # Estilos de la interfaz
└── js/
    ├── presets.js      # Formatos, paletas, tipografías y plantillas base
    ├── state.js        # Estado, persistencia en localStorage y estilos guardados
    ├── renderer.js     # Motor Canvas 2D (fotos, degradados, tipografía, QR y logos)
    ├── ui.js           # Paneles laterales y controles interactivos
    └── app.js          # Arranque, encuadre interactivo en lienzo y exportación
```

---

## Configuración opcional

* **Botón "Reportar problema":** para enlazar un formulario propio (por ejemplo, Google Forms), reemplaza `href="#"` en el elemento `#btn-report-issue` dentro de `index.html`.

---

## Publicación gratuita

Al ser un sitio estático puro, puedes publicarlo gratis con HTTPS en:

* **GitHub Pages:** en el repositorio ve a **Settings → Pages → Branch: `main` (`/ root`) → Save**.
* **Cloudflare Pages:** **Workers & Pages → Create → Pages → Direct Upload** (o conectando este repositorio de GitHub).
* **Netlify:** conecta el repositorio o arrastra la carpeta en **Netlify Drop**.
