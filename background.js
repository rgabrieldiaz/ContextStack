/**
 * Context Stack - background.js
 * Service Worker para Manifest V3:
 * - Menús contextuales de captura de selección
 * - Atajos de teclado (Commands)
 * - Sincronización del badge numérico en el icono
 * - Inyección y comunicación segura con pestañas
 */

// Abrir como Side Panel fijo al hacer clic en el ícono de la extensión
if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
}

// Inicialización de Menús Contextuales al instalar o actualizar
chrome.runtime.onInstalled.addListener(async () => {
  await setupContextMenus();
  await updateBadge();
});

chrome.runtime.onStartup.addListener(async () => {
  await updateBadge();
});

// Mantener el badge sincronizado automáticamente con los cambios en storage
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.documentsStack) {
    const stack = changes.documentsStack.newValue || [];
    setBadgeCount(stack.length);
  }
});

/**
 * Configura los elementos del menú contextual
 */
async function setupContextMenus() {
  try {
    await chrome.contextMenus.removeAll();
    chrome.contextMenus.create({
      id: 'md_collector_extract_selection',
      title: 'Context Stack: Extraer selección a Markdown',
      contexts: ['selection']
    });
  } catch (err) {
    console.error('Error al registrar menú contextual:', err);
  }
}

/**
 * Actualiza el contador numérico del badge del icono
 */
async function updateBadge() {
  try {
    const { documentsStack = [] } = await chrome.storage.local.get('documentsStack');
    await setBadgeCount(documentsStack.length);
  } catch (err) {
    console.error('Error al leer storage para badge:', err);
  }
}

/**
 * Asigna el texto y color del badge
 * @param {number} count
 */
async function setBadgeCount(count) {
  const text = count > 0 ? String(count) : '';
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color: '#38bdf8' }); // Cian moderno
  await chrome.action.setBadgeTextColor({ color: '#0f172a' }); // Texto oscuro legible
}

/**
 * Muestra una notificación visual tipo Toast inyectada en la pestaña activa
 * @param {number} tabId
 * @param {string} message
 * @param {string} type - 'success' | 'info' | 'error'
 */
async function showTabToast(tabId, message, type = 'success') {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      func: (msg, toastType) => {
        const existing = document.getElementById('md-collector-toast');
        if (existing) existing.remove();

        const toast = document.createElement('div');
        toast.id = 'md-collector-toast';
        toast.style.cssText = `
          position: fixed;
          bottom: 24px;
          right: 24px;
          background: #1e1e1e;
          color: #f8fafc;
          border: 1px solid ${toastType === 'success' ? '#22c55e' : toastType === 'error' ? '#ef4444' : '#38bdf8'};
          border-left: 5px solid ${toastType === 'success' ? '#22c55e' : toastType === 'error' ? '#ef4444' : '#38bdf8'};
          padding: 12px 18px;
          border-radius: 8px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          font-size: 13px;
          font-weight: 500;
          box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5);
          z-index: 2147483647;
          display: flex;
          align-items: center;
          gap: 10px;
          animation: mdCollectorFadeIn 0.25s ease-out;
          transition: opacity 0.3s ease, transform 0.3s ease;
        `;

        const icon = toastType === 'success' ? '✅' : toastType === 'error' ? '❌' : 'ℹ️';
        toast.innerHTML = `<span>${icon}</span> <span>${msg}</span>`;

        const styleEl = document.createElement('style');
        styleEl.textContent = `
          @keyframes mdCollectorFadeIn {
            from { opacity: 0; transform: translateY(12px); }
            to { opacity: 1; transform: translateY(0); }
          }
        `;
        document.head.appendChild(styleEl);
        document.body.appendChild(toast);

        setTimeout(() => {
          toast.style.opacity = '0';
          toast.style.transform = 'translateY(12px)';
          setTimeout(() => {
            toast.remove();
            styleEl.remove();
          }, 300);
        }, 3000);
      },
      args: [message, type]
    });
  } catch (err) {
    // Si la pestaña no permite scripting (ej. chrome:// o Web Store), ignorar silenciosamente
  }
}

/**
 * Asegura que extractor.js esté inyectado en la pestaña antes de comunicarse
 * @param {number} tabId
 */
async function ensureExtractorInjected(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['extractor.js']
    });
  } catch (err) {
    console.warn('No se pudo inyectar extractor.js automáticamente:', err);
  }
}

/**
 * Manejo del clic en el menú contextual
 */
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'md_collector_extract_selection' && tab && tab.id) {
    try {
      await ensureExtractorInjected(tab.id);

      // Obtener preferencias de usuario
      const { settings = {} } = await chrome.storage.local.get('settings');

      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'EXTRACT_SELECTION',
        options: {
          includeFrontmatter: settings.includeFrontmatter !== false,
          stripInternalLinks: settings.stripInternalLinks === true
        }
      });

      if (response && response.success && response.document) {
        const { documentsStack = [] } = await chrome.storage.local.get('documentsStack');
        const updatedStack = [response.document, ...documentsStack];
        await chrome.storage.local.set({ documentsStack: updatedStack });

        await showTabToast(tab.id, `¡Fragmento guardado en el Stack! (${response.document.stats.estimatedTokens} tokens)`, 'success');
      } else {
        await showTabToast(tab.id, 'No se pudo extraer la selección.', 'error');
      }
    } catch (err) {
      console.error('Error al capturar selección:', err);
      if (tab && tab.id) {
        await showTabToast(tab.id, 'Error al capturar selección en esta página.', 'error');
      }
    }
  }
});

/**
 * Manejo de Atajos de Teclado (Commands)
 */
chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'quick_extract') {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://')) {
      return;
    }

    try {
      await ensureExtractorInjected(tab.id);
      const { settings = {} } = await chrome.storage.local.get('settings');

      const response = await chrome.tabs.sendMessage(tab.id, {
        action: 'EXTRACT_DOCUMENT',
        options: {
          includeFrontmatter: settings.includeFrontmatter !== false,
          stripInternalLinks: settings.stripInternalLinks === true,
          preserveImages: settings.preserveImages !== false,
          autoExpand: true,
          microScroll: true
        }
      });

      if (response && response.success && response.document) {
        const { documentsStack = [] } = await chrome.storage.local.get('documentsStack');
        const updatedStack = [response.document, ...documentsStack];
        await chrome.storage.local.set({ documentsStack: updatedStack });

        const toggleNotice = response.document.togglesExpanded > 0 ? ` (${response.document.togglesExpanded} toggles abiertos)` : '';
        await showTabToast(tab.id, `¡Página extraída con éxito!${toggleNotice}`, 'success');
      } else {
        await showTabToast(tab.id, 'No se pudo extraer el contenido.', 'error');
      }
    } catch (err) {
      console.error('Error en quick_extract:', err);
      await showTabToast(tab.id, 'Error al ejecutar extracción rápida.', 'error');
    }
  }
});
