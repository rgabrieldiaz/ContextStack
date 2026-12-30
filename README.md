# Context Stack ⚡ — Web to Markdown for LLMs (Chrome Extension MV3)

> Extensión de Google Chrome (**Manifest V3**) que unifica lo mejor de **Context Stack** y **MD Collector**: recolecta URLs con **Jina Reader** (`https://r.jina.ai/`), extrae contenido web profundo en **Markdown estructurado** y limpia texto por dominio o pestaña activa, listo para **NotebookLM, ChatGPT, Claude, Gemini, DeepSeek** y otros LLMs.

[![Invitame un café en cafecito.app](https://cdn.cafecito.app/imgs/buttons/button_1.svg)](https://cafecito.app/rgabrieldiaz)

---

## 🌟 Características Principales (v2.0)

### 1. 🛡️ Semáforo Inteligente de Auditoría (Detección de Riesgo)
Al abrir el popup, analiza el DOM en tiempo real y recomienda el mejor método de captura:
- 🟢 **Verde (Apto para Jina):** Artículos estáticos, blogs o documentación pública estándar.
- 🟡 **Amarillo (Riesgo de Omisión):** Detecta elementos colapsados (`<details>`, `.notion-toggle-block`, acordeones `aria-expanded="false"`). Sugiere Extracción Profunda.
- 🔴 **Rojo (Incompatible con Jina):** Aplicaciones privadas o con autenticación (Notion, Google Docs, dashboards, Jira, SPAs). Te alerta para usar Extracción Profunda.

### 2. 🔗 Vía 1: "URLs Jina" (Captura Ligera en Lote)
- **Agregar Pestaña Actual:** Prefija instantáneamente `https://r.jina.ai/<URL>`.
- **Selector de Pestañas:** Modal interactivo con buscador y selección múltiple de pestañas abiertas para añadirlas en lote.
- **3 Formatos de Salida:**
  - *Solo URLs:* `https://r.jina.ai/...`
  - *Markdown Links:* `[Título](https://r.jina.ai/...)`
  - *Prompt LLM Listo:* Con instrucción previa (*"Analiza la siguiente documentación estructurada en Markdown:"*).
- **Bloc Sincronizado:** Área de texto editable con persistencia automática en `chrome.storage.local`.

### 3. 📚 Vía 2: "Stack de Documentos" (Captura Profunda y Exportador)
- **Motor de Extracción DOM (`extractor.js`):**
  - **Auto-Despliegue:** Abre `<details>`, toggles de Notion y acordeones `[aria-expanded="false"]`.
  - **Auto-Scroll Suave:** Activa imágenes y bloques con *lazy loading*.
  - **Aislamiento Readability:** Elimina scripts, navbars, banners de cookies y anuncios. Prioriza `<article>`, `<main>`, `.markdown-body` o `.notion-page-content`.
  - **Conversor HTML → GFM Markdown:** Tablas, bloques de código con lenguaje, citas, listas anidadas, checklists y encabezados.
  - **YAML Frontmatter** opcional (`title`, `source`, `date`, `words`, `estimated_tokens`).
  - **Limpiador de Enlaces** opcional para ahorrar tokens.
- **Gestión del Stack:** Buscador en tiempo real, visualizador/editor integrado de Markdown con conteo de palabras y tokens, y acciones por tarjeta.
- **Exportaciones Avanzadas:**
  - 📦 **Descargar `.ZIP`:** Un `.md` individual por cada tarjeta (ideal para NotebookLM).
  - 📄 **Descargar `.MD` Unificado:** Todas las tarjetas concatenadas en un único archivo.
  - 📋 **NotebookLM:** Copia al portapapeles con delimitadores multi-fuente.

### 4. 🌐 Vía 3: "Texto" (Extracción Limpia por Dominio / Pestaña Actual)
- **Búsqueda por Dominio:** Extrae texto limpio de todas las pestañas abiertas que coincidan con un dominio (ej. `linkedin.com`, `wikipedia.org`).
- **Pestaña Actual:** Extrae rápidamente el texto de la pestaña activa expandiendo botones *"Ver más"* y excluyendo menús, header y footer.
- **Copiar y Descargar `.MD`:** Botones para **Copiar Texto** al portapapeles o **Descargar `.MD`** directamente (`MD_Collector_<dominio>_<timestamp>.md`).

### 5. 🖱️ Captura de Precisión (Menú Contextual)
- Clic derecho sobre cualquier selección de texto → **"Context Stack: Extraer selección a Markdown"**.
- Guarda el fragmento directamente en el Stack sin abrir el popup.

---

## ⌨️ Atajos de Teclado

| Acción | Windows / Linux | macOS |
| :--- | :--- | :--- |
| **Abrir Context Stack** | `Alt + J` | `Command + Shift + J` |
| **Extracción Rápida Inmediata** | `Alt + E` | `Command + Shift + E` |

> 💡 Podés personalizarlos en `chrome://extensions/shortcuts`.

---

## 📥 Instalación en Google Chrome (Modo Desarrollador)

1. Cloná este repositorio:
   ```bash
   git clone https://github.com/rgabrieldiaz/ContextStack.git
   ```
2. Abrí Google Chrome y entrá a `chrome://extensions/`.
3. Activá **"Modo de desarrollador"** arriba a la derecha.
4. Hacé clic en **"Cargar descomprimida"** y seleccioná la carpeta `ContextStack`.
5. ¡Listo! Fijá la extensión en la barra de herramientas.

---

## 📂 Estructura del Proyecto

```text
ContextStack/
├── manifest.json         # Configuración Manifest V3
├── background.js         # Service Worker (menú contextual, commands, badge)
├── popup.html            # Interfaz de usuario (3 vías, semáforo, modales)
├── popup.css             # Estilos Dark Mode
├── popup.js              # Controlador de UI, Jina, Stack, Texto y exportador
├── extractor.js          # Inyectado en DOM (auditoría, despliegue, conversor MD)
├── zip-util.js           # Generador ZIP puro en JS (sin dependencias)
├── generate-icons.js     # Script de generación de iconos
├── icons/                # Iconos (16x16, 48x48, 128x128)
├── CHROMEWEBSTORE.md     # Documentación para Chrome Web Store
└── README.md             # Esta documentación
```

---

## ☕ Apoyar el Proyecto

[![Invitame un café en cafecito.app](https://cdn.cafecito.app/imgs/buttons/button_1.svg)](https://cafecito.app/rgabrieldiaz)

---

## 🔒 Privacidad y Licencia
- **100% local:** Sin dependencias remotas ni servidores externos.
- **Licencia:** MIT.
