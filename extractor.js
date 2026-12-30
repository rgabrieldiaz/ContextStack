/**
 * MD Collector - extractor.js
 * Motor avanzado de auditoría DOM, despliegue dinámico, aislamiento de contenido
 * y conversión nativa de HTML a Markdown estructurado para LLMs.
 */

(function () {
  // Evitar redeclaraciones si se inyecta múltiples veces en la misma pestaña
  if (window.__MD_COLLECTOR_LOADED__) {
    return;
  }
  window.__MD_COLLECTOR_LOADED__ = true;

  const ExtractorEngine = {
    /**
     * 1. SEMÁFORO DE AUDITORÍA Y DETECCIÓN DE RIESGO
     * Analiza el DOM y clasifica la página según su idoneidad para Jina Reader o Extracción Profunda.
     */
    auditPage() {
      const url = window.location.href;
      const hostname = window.location.hostname.toLowerCase();
      const pathname = window.location.pathname.toLowerCase();

      // Indicadores de aplicaciones privadas / SPAs autenticadas (ROJO 🔴)
      const isPrivateDomain = (
        hostname.includes('notion.so') ||
        hostname.includes('docs.google.com') ||
        hostname.includes('drive.google.com') ||
        hostname.includes('jira.') ||
        hostname.includes('atlassian.net') ||
        hostname.includes('confluence.') ||
        hostname.includes('trello.com') ||
        hostname.includes('app.slack.com') ||
        hostname.includes('figma.com') ||
        hostname.includes('linear.app') ||
        hostname.includes('airtable.com') ||
        hostname.includes('clickup.com')
      );

      const hasPasswordFields = !!document.querySelector('input[type="password"]');
      const hasAuthHeaders = !!document.querySelector('[data-testid*="user-profile"], [aria-label*="Account"], [class*="avatar-button"], #user-menu');
      const isDashboardRoute = pathname.includes('/dashboard') || pathname.includes('/admin') || pathname.includes('/app/') || pathname.includes('/workspace');

      const isPrivateOrSPA = isPrivateDomain || (hasPasswordFields && hasAuthHeaders) || (isDashboardRoute && hasAuthHeaders);

      // Indicadores de contenido colapsado / toggles / acordeones (AMARILLO 🟡)
      const detailsCount = document.querySelectorAll('details:not([open])').length;
      const notionTogglesCount = document.querySelectorAll('.notion-toggle-block, [data-block-id][class*="toggle"]').length;
      const ariaCollapsedCount = document.querySelectorAll('[aria-expanded="false"], [data-state="closed"], [data-accordion="closed"], .accordion-button.collapsed').length;
      const totalCollapsed = detailsCount + notionTogglesCount + ariaCollapsedCount;

      if (isPrivateOrSPA) {
        return {
          status: 'red',
          icon: '🔴',
          title: 'Incompatible con Jina (Privada / SPA)',
          message: '🛑 Aplicación privada/SPA detectada. Jina devolverá pantalla vacía o login. Utiliza Extracción Profunda.',
          recommendation: 'deep_extract',
          details: {
            isPrivateDomain,
            collapsedCount: totalCollapsed
          }
        };
      }

      if (totalCollapsed > 0) {
        return {
          status: 'yellow',
          icon: '🟡',
          title: 'Riesgo de Omisión de Texto',
          message: `⚠️ ${totalCollapsed} bloque(s) colapsado(s) detectado(s). Se recomienda Extracción Profunda para incluir todo el contenido.`,
          recommendation: 'deep_extract',
          details: {
            collapsedCount: totalCollapsed
          }
        };
      }

      return {
        status: 'green',
        icon: '🟢',
        title: 'Sin bloqueos obvios',
        message: 'No se detectaron logins ni bloques colapsados. Podés probar con Jina o usar Extracción Profunda.',
        recommendation: 'jina_or_deep',
        details: {
          collapsedCount: 0
        }
      };
    },

    /**
     * 2. AUTO-DESPLIEGUE DE ELEMENTOS COLAPSADOS
     * Abre todas las etiquetas <details>, toggles de Notion y elementos con aria-expanded="false".
     */
    expandAllToggles() {
      let expandedCount = 0;

      // 1. Elementos <details>
      const details = document.querySelectorAll('details:not([open])');
      details.forEach(d => {
        d.open = true;
        expandedCount++;
      });

      // 2. Elementos con aria-expanded="false" (acordeones, menús de contenido, pestañas)
      const ariaCollapses = document.querySelectorAll('[aria-expanded="false"]');
      ariaCollapses.forEach(el => {
        try {
          el.setAttribute('aria-expanded', 'true');
          // Si tiene botón disparador o clase colapsada
          if (el.classList.contains('collapsed')) {
            el.classList.remove('collapsed');
          }
          const controlsId = el.getAttribute('aria-controls');
          if (controlsId) {
            const target = document.getElementById(controlsId);
            if (target) {
              target.classList.add('show', 'is-open', 'expanded');
              target.style.display = '';
            }
          }
          expandedCount++;
        } catch (e) {
          // Ignorar fallos de manipulación individual
        }
      });

      // 3. Toggles de Notion
      const notionToggles = document.querySelectorAll('.notion-toggle-block, [data-block-id]');
      notionToggles.forEach(toggle => {
        const toggleBtn = toggle.querySelector('[role="button"][aria-expanded="false"], .notion-triangle');
        if (toggleBtn) {
          try {
            toggleBtn.click();
            expandedCount++;
          } catch (e) {}
        }
      });

      return expandedCount;
    },

    /**
     * 2b. AUTO-EXPANSIÓN DE BOTONES "VER MÁS" / "SEE MORE"
     * Detecta y hace clic en controles que revelan texto oculto sin navegar fuera de la página.
     */
    async expandSeeMoreButtons() {
      const patterns = [
        /^(ver\s+m[aá]s|leer\s+m[aá]s|mostrar\s+m[aá]s|cargar\s+m[aá]s|seguir\s+leyendo|ver\s+todo|desplegar|ampliar|leer\s+descripci[oó]n\s+completa|ver\s+descripci[oó]n\s+completa|mostrar\s+descripci[oó]n\s+completa|ver\s+descripci[oó]n)(\s*\.{3}|…|\s*\+)*$/i,
        /^(see\s+more|read\s+more|show\s+more|load\s+more|view\s+more|expand|continue\s+reading|read\s+full\s+description)(\s*\.{3}|…|\s*\+)*$/i
      ];

      const candidates = document.querySelectorAll(
        'button, a, [role="button"], span[onclick], div[onclick], .see-more, .read-more, .show-more, [class*="see-more"], [class*="show-more"], [class*="read-more"]'
      );

      let clickedCount = 0;

      candidates.forEach(el => {
        try {
          if (el.offsetParent === null) return; // Elemento oculto
          const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
          if (!text || text.length > 40) return;

          const matchesText = patterns.some(re => re.test(text));
          if (!matchesText) return;

          // Evitar enlaces que naveguen a otra URL
          if (el.tagName.toLowerCase() === 'a') {
            const href = (el.getAttribute('href') || '').trim();
            if (href && !href.startsWith('#') && !href.startsWith('javascript:')) {
              return;
            }
          }

          el.click();
          clickedCount++;
        } catch (e) {
          // Ignorar errores individuales
        }
      });

      if (clickedCount > 0) {
        await new Promise(r => setTimeout(r, 250));
      }

      return clickedCount;
    },

    /**
     * 3. AUTO-SCROLL SUAVE
     * Ejecuta un micro-scroll para activar IntersectionObservers de imágenes y texto lazy loading.
     */
    async microScroll() {
      const originalY = window.scrollY;
      const scrollStep = Math.min(window.innerHeight * 0.8, 600);

      try {
        window.scrollBy({ top: scrollStep, behavior: 'smooth' });
        await new Promise(r => setTimeout(r, 200));
        window.scrollBy({ top: -scrollStep, behavior: 'smooth' });
        await new Promise(r => setTimeout(r, 100));
        window.scrollTo({ top: originalY, behavior: 'instant' });
      } catch (e) {
        window.scrollTo(0, originalY);
      }
    },

    /**
     * 4. AISLAMIENTO DE CONTENIDO SEMÁNTICO (Readability Heurística)
     * Encuentra el contenedor principal y limpia ruido publicitario, headers y banners.
     */
    getMainContentElement() {
      // Prioridad a selectores semánticos de contenido
      const candidates = [
        'article',
        'main',
        '[role="main"]',
        '.notion-page-content',
        '.markdown-body',
        '.entry-content',
        '.post-content',
        '.article-body',
        '.documentation-content',
        '#content',
        '#main-content'
      ];

      for (const selector of candidates) {
        const el = document.querySelector(selector);
        if (el && el.innerText && el.innerText.trim().length > 200) {
          return el.cloneNode(true);
        }
      }

      // Heurística de densidad de párrafos si no hay selector directo
      const bodyClone = document.body.cloneNode(true);
      return bodyClone;
    },

    /**
     * Limpia un nodo DOM clonado eliminando elementos no textuales y de navegación
     */
    cleanDOMNode(rootNode) {
      if (!rootNode) return;

      const selectorsToRemove = [
        'script',
        'style',
        'noscript',
        'template',
        'svg',
        'canvas',
        'nav',
        'footer',
        'header:not(article header)',
        'aside',
        '.top-menu',
        '.topmenu',
        '.topbar',
        '#topmenu',
        '#topbar',
        '.navbar',
        '#navbar',
        '.menu',
        '.breadcrumb',
        '.breadcrumbs',
        '.pagination',
        '.related-posts',
        '[role="navigation"]',
        '[role="menu"]',
        '[role="menubar"]',
        '.cookie-banner',
        '.cookie-consent',
        '#cookie-notice',
        '.advertisement',
        '.ad-container',
        '.social-share',
        '.sidebar',
        '.newsletter-signup',
        '[role="banner"]',
        '[role="complementary"]',
        '[aria-hidden="true"]:not(details *)'
      ];

      selectorsToRemove.forEach(sel => {
        rootNode.querySelectorAll(sel).forEach(el => el.remove());
      });

      // Limpiar comentarios HTML
      const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_COMMENT, null, false);
      const comments = [];
      while (walker.nextNode()) comments.push(walker.currentNode);
      comments.forEach(c => c.remove());
    },

    /**
     * 5. CONVERSOR NATIVO DE HTML A MARKDOWN (GFM)
     * Procesa recursivamente el árbol de nodos DOM y genera Markdown estandarizado.
     */
    convertNodeToMarkdown(node, options = {}) {
      if (!node) return '';

      // Nodo de Texto
      if (node.nodeType === Node.TEXT_NODE) {
        const text = node.textContent;
        // Si el padre inmediato es un bloque de código, preservar exactamente
        const parentTag = node.parentElement ? node.parentElement.tagName.toLowerCase() : '';
        if (parentTag === 'code' || parentTag === 'pre') {
          return text;
        }
        // Normalizar espacios pero preservar palabras
        return text.replace(/[\r\n\t]+/g, ' ');
      }

      // Si no es un elemento, ignorar
      if (node.nodeType !== Node.ELEMENT_NODE) {
        return '';
      }

      const tag = node.tagName.toLowerCase();

      // Procesar hijos
      const getChildrenMarkdown = () => {
        let result = '';
        for (const child of node.childNodes) {
          result += this.convertNodeToMarkdown(child, options);
        }
        return result;
      };

      switch (tag) {
        // Encabezados
        case 'h1': return `\n\n# ${getChildrenMarkdown().trim()}\n\n`;
        case 'h2': return `\n\n## ${getChildrenMarkdown().trim()}\n\n`;
        case 'h3': return `\n\n### ${getChildrenMarkdown().trim()}\n\n`;
        case 'h4': return `\n\n#### ${getChildrenMarkdown().trim()}\n\n`;
        case 'h5': return `\n\n##### ${getChildrenMarkdown().trim()}\n\n`;
        case 'h6': return `\n\n###### ${getChildrenMarkdown().trim()}\n\n`;

        // Párrafos y bloques
        case 'p': {
          const content = getChildrenMarkdown().trim();
          return content ? `\n\n${content}\n\n` : '';
        }
        case 'div':
        case 'section':
        case 'article': {
          const content = getChildrenMarkdown();
          return `\n${content}\n`;
        }
        case 'br': return '  \n';
        case 'hr': return '\n\n---\n\n';

        // Estilos de texto
        case 'strong':
        case 'b': {
          const content = getChildrenMarkdown().trim();
          return content ? `**${content}**` : '';
        }
        case 'em':
        case 'i': {
          const content = getChildrenMarkdown().trim();
          return content ? `*${content}*` : '';
        }
        case 'del':
        case 's':
        case 'strike': {
          const content = getChildrenMarkdown().trim();
          return content ? `~~${content}~~` : '';
        }

        // Código inline vs bloque de código
        case 'code': {
          const isBlock = node.parentElement && node.parentElement.tagName.toLowerCase() === 'pre';
          if (isBlock) {
            return node.textContent;
          }
          const text = node.textContent.trim();
          return text ? `\`${text}\`` : '';
        }

        case 'pre': {
          const codeEl = node.querySelector('code');
          let lang = '';
          let codeText = '';

          if (codeEl) {
            // Intentar detectar lenguaje de clase (ej. language-javascript, lang-python)
            const classList = Array.from(codeEl.classList).concat(Array.from(node.classList));
            for (const cls of classList) {
              const match = cls.match(/(?:language|lang|brush)-([a-zA-Z0-9_\+#]+)/i);
              if (match) {
                lang = match[1];
                break;
              }
            }
            if (!lang && codeEl.getAttribute('data-language')) {
              lang = codeEl.getAttribute('data-language');
            }
            codeText = codeEl.textContent;
          } else {
            codeText = node.textContent;
          }

          return `\n\n\`\`\`${lang}\n${codeText.replace(/\n+$/, '')}\n\`\`\`\n\n`;
        }

        // Citas (Blockquotes)
        case 'blockquote': {
          const inner = getChildrenMarkdown().trim();
          const quoted = inner.split('\n').map(line => `> ${line}`).join('\n');
          return `\n\n${quoted}\n\n`;
        }

        // Listas
        case 'ul': {
          let listItems = '';
          for (const li of node.children) {
            if (li.tagName.toLowerCase() === 'li') {
              const isTask = li.querySelector('input[type="checkbox"]');
              if (isTask) {
                const checked = isTask.checked ? '[x]' : '[ ]';
                const itemClone = li.cloneNode(true);
                const cb = itemClone.querySelector('input[type="checkbox"]');
                if (cb) cb.remove();
                const text = this.convertNodeToMarkdown(itemClone, options).trim();
                listItems += `- ${checked} ${text}\n`;
              } else {
                const text = this.convertNodeToMarkdown(li, options).trim();
                listItems += `- ${text}\n`;
              }
            }
          }
          return `\n\n${listItems}\n`;
        }

        case 'ol': {
          let listItems = '';
          let index = parseInt(node.getAttribute('start') || '1', 10);
          for (const li of node.children) {
            if (li.tagName.toLowerCase() === 'li') {
              const text = this.convertNodeToMarkdown(li, options).trim();
              listItems += `${index}. ${text}\n`;
              index++;
            }
          }
          return `\n\n${listItems}\n`;
        }

        case 'li': {
          return getChildrenMarkdown();
        }

        // Enlaces
        case 'a': {
          const href = node.getAttribute('href') || '';
          const text = getChildrenMarkdown().trim();
          if (!text) return '';

          // Opción para limpiar enlaces internos o dejar texto puro
          if (options.stripInternalLinks) {
            return text;
          }

          // Si es ancla interna (#) o javascript:
          if (href.startsWith('#') || href.startsWith('javascript:')) {
            return text;
          }

          // Resolver URL absoluta si es relativa
          let absoluteHref = href;
          try {
            absoluteHref = new URL(href, window.location.href).href;
          } catch (e) {}

          return `[${text}](${absoluteHref})`;
        }

        // Imágenes
        case 'img': {
          if (!options.preserveImages) return '';
          const src = node.getAttribute('src') || node.getAttribute('data-src') || node.getAttribute('data-original') || '';
          const alt = node.getAttribute('alt') || 'image';
          if (!src || src.startsWith('data:image')) return '';

          let absoluteSrc = src;
          try {
            absoluteSrc = new URL(src, window.location.href).href;
          } catch (e) {}

          return `\n\n![${alt}](${absoluteSrc})\n\n`;
        }

        // Tablas estilo GFM
        case 'table': {
          return `\n\n${this._convertTableToMarkdown(node, options)}\n\n`;
        }

        // Detalles desplegables
        case 'details': {
          const summary = node.querySelector('summary');
          const summaryText = summary ? summary.textContent.trim() : 'Detalles';
          const clone = node.cloneNode(true);
          const s = clone.querySelector('summary');
          if (s) s.remove();
          const bodyText = this.convertNodeToMarkdown(clone, options).trim();
          return `\n\n### 🔽 ${summaryText}\n\n${bodyText}\n\n`;
        }

        default:
          return getChildrenMarkdown();
      }
    },

    /**
     * Convierte un elemento <table> a formato Markdown GFM con separadores
     * @private
     */
    _convertTableToMarkdown(tableNode, options) {
      const rows = Array.from(tableNode.querySelectorAll('tr'));
      if (rows.length === 0) return '';

      const matrix = [];
      let maxCols = 0;

      rows.forEach(row => {
        const cells = Array.from(row.querySelectorAll('th, td'));
        const rowData = cells.map(cell => {
          // Limpiar saltos de línea internos en celdas para no romper la tabla GFM
          const cellMd = this.convertNodeToMarkdown(cell, options)
            .replace(/[\r\n]+/g, ' ')
            .replace(/\|/g, '\\|')
            .trim();
          return cellMd || '-';
        });
        if (rowData.length > maxCols) maxCols = rowData.length;
        matrix.push(rowData);
      });

      if (maxCols === 0) return '';

      // Rellenar filas desiguales
      matrix.forEach(row => {
        while (row.length < maxCols) row.push('-');
      });

      // Cabecera
      const headerRow = matrix[0];
      const headerLine = `| ${headerRow.join(' | ')} |`;
      const separatorLine = `| ${new Array(maxCols).fill('---').join(' | ')} |`;

      const bodyLines = matrix.slice(1).map(row => `| ${row.join(' | ')} |`);

      return [headerLine, separatorLine, ...bodyLines].join('\n');
    },

    /**
     * Limpia y normaliza el texto Markdown resultante
     */
    cleanMarkdown(markdown) {
      return markdown
        .replace(/\n{3,}/g, '\n\n') // Máximo 2 saltos de línea continuos
        .replace(/[ \t]+$/gm, '')  // Eliminar espacios al final de líneas
        .trim();
    },

    /**
     * Calcula estadísticas de palabras y tokens estimados (~4 caracteres = 1 token)
     */
    calculateStats(text) {
      const charCount = text.length;
      const words = text.trim().split(/\s+/).filter(Boolean);
      const wordCount = words.length;
      const estimatedTokens = Math.ceil(charCount / 4);

      return {
        charCount,
        wordCount,
        estimatedTokens
      };
    },

    /**
     * Genera bloque YAML Frontmatter para cabecera del documento
     */
    buildFrontmatter(meta) {
      const escapedTitle = (meta.title || 'Sin Título').replace(/"/g, '\\"');
      return [
        '---',
        `title: "${escapedTitle}"`,
        `source: "${meta.url}"`,
        `domain: "${meta.domain}"`,
        `date: "${meta.date}"`,
        `words: ${meta.stats.wordCount}`,
        `estimated_tokens: ${meta.stats.estimatedTokens}`,
        '---',
        '',
        ''
      ].join('\n');
    },

    /**
     * 6. PIPELINE PRINCIPAL DE EXTRACCIÓN PROFUNDA
     */
    async extractDocument(options = {}) {
      const defaultOptions = {
        includeFrontmatter: true,
        stripInternalLinks: false,
        preserveImages: true,
        autoExpand: true,
        microScroll: true
      };
      const opts = { ...defaultOptions, ...options };

      let togglesExpanded = 0;
      if (opts.autoExpand) {
        togglesExpanded = this.expandAllToggles();
        togglesExpanded += await this.expandSeeMoreButtons();
      }

      if (opts.microScroll) {
        await this.microScroll();
      }

      const title = document.title || 'Documento Web';
      const url = window.location.href;
      const domain = window.location.hostname;
      const date = new Date().toISOString().replace('T', ' ').substring(0, 19);

      // Obtener y limpiar DOM
      const contentContainer = this.getMainContentElement();
      this.cleanDOMNode(contentContainer);

      // Convertir a Markdown
      let rawMarkdown = this.convertNodeToMarkdown(contentContainer, opts);
      let cleanMd = this.cleanMarkdown(rawMarkdown);

      // Si el resultado quedó vacío, fallback a texto plano limpio de body
      if (!cleanMd || cleanMd.length < 50) {
        cleanMd = document.body.innerText.trim();
      }

      const stats = this.calculateStats(cleanMd);

      const metadata = {
        id: 'doc_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        title,
        url,
        domain,
        date,
        stats,
        togglesExpanded
      };

      let finalMarkdown = cleanMd;
      if (opts.includeFrontmatter) {
        finalMarkdown = this.buildFrontmatter(metadata) + cleanMd;
      }

      return {
        ...metadata,
        content: finalMarkdown,
        rawMarkdown: cleanMd
      };
    },

    /**
     * 7. EXTRACCIÓN DE SELECCIÓN DE TEXTO (Para Menú Contextual)
     */
    extractSelection(options = {}) {
      const selection = window.getSelection();
      let html = '';
      let text = '';

      if (selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const container = document.createElement('div');
        container.appendChild(range.cloneContents());
        html = container.innerHTML;
        text = selection.toString().trim();
      }

      if (!text) {
        return null;
      }

      const title = (document.title || 'Selección Web') + ' (Fragmento)';
      const url = window.location.href;
      const domain = window.location.hostname;
      const date = new Date().toISOString().replace('T', ' ').substring(0, 19);

      let markdown = '';
      if (html) {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        this.cleanDOMNode(tempDiv);
        markdown = this.cleanMarkdown(this.convertNodeToMarkdown(tempDiv, options));
      }

      if (!markdown) {
        markdown = text;
      }

      const stats = this.calculateStats(markdown);
      const metadata = {
        id: 'sel_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
        title,
        url,
        domain,
        date,
        stats,
        togglesExpanded: 0
      };

      const finalMarkdown = options.includeFrontmatter !== false
        ? this.buildFrontmatter(metadata) + markdown
        : markdown;

      return {
        ...metadata,
        content: finalMarkdown,
        rawMarkdown: markdown
      };
    },

    /**
     * 8. EXTRACCIÓN DE TEXTO PLANO LIMPIO (Con expansión de "Ver más")
     * Extrae únicamente el contenido principal en modo texto, sin header, topmenu, menú ni footer.
     */
    async extractPlainText(options = {}) {
      const opts = {
        autoExpand: true,
        microScroll: true,
        ...options
      };

      let expandedCount = 0;
      if (opts.autoExpand) {
        expandedCount += this.expandAllToggles();
        expandedCount += await this.expandSeeMoreButtons();
      }

      if (opts.microScroll) {
        await this.microScroll();
      }

      const title = document.title || 'Sin título';
      const url = window.location.href;
      const domain = window.location.hostname;

      const contentContainer = this.getMainContentElement();
      this.cleanDOMNode(contentContainer);

      // Para que innerText respete saltos de línea correctamente, adjuntamos un contenedor oculto temporal
      const tempHost = document.createElement('div');
      tempHost.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;width:1000px;';
      tempHost.appendChild(contentContainer);
      document.body.appendChild(tempHost);

      let plainText = '';
      try {
        plainText = contentContainer.innerText || contentContainer.textContent || '';
      } finally {
        tempHost.remove();
      }

      // Normalizar líneas vacías y espacios
      plainText = plainText
        .replace(/\r\n/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();

      if (!plainText || plainText.length < 30) {
        plainText = (document.body.innerText || '').replace(/\n{3,}/g, '\n\n').trim();
      }

      const stats = this.calculateStats(plainText);

      return {
        title,
        url,
        domain,
        text: plainText,
        wordCount: stats.wordCount,
        estimatedTokens: stats.estimatedTokens,
        expandedCount
      };
    }
  };

  // Exponer API en ventana y objeto global
  window.ExtractorEngine = ExtractorEngine;

  // Escuchar mensajes directos desde el Popup o Service Worker
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'AUDIT_PAGE') {
      const audit = ExtractorEngine.auditPage();
      sendResponse({ success: true, audit });
      return false;
    }

    if (request.action === 'EXTRACT_DOCUMENT') {
      (async () => {
        try {
          const doc = await ExtractorEngine.extractDocument(request.options || {});
          sendResponse({ success: true, document: doc });
        } catch (err) {
          sendResponse({ success: false, error: err.message });
        }
      })();
      return true; // async response
    }

    if (request.action === 'EXTRACT_SELECTION') {
      try {
        const doc = ExtractorEngine.extractSelection(request.options || {});
        sendResponse({ success: true, document: doc });
      } catch (err) {
        sendResponse({ success: false, error: err.message });
      }
      return false;
    }

    if (request.action === 'EXTRACT_PLAIN_TEXT') {
      (async () => {
        try {
          const result = await ExtractorEngine.extractPlainText(request.options || {});
          sendResponse({ success: true, result });
        } catch (err) {
          sendResponse({ success: false, error: err.message });
        }
      })();
      return true; // async response
    }
  });
})();
