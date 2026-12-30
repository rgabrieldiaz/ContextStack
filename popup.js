/**
 * Context Stack - popup.js
 * Controlador de interfaz de usuario, gestión de estado,
 * motor de lotes Jina, orquestador de extracción profunda y exportación.
 */

document.addEventListener('DOMContentLoaded', async () => {
  // ==========================================
  // ESTADO GLOBAL DE LA APLICACIÓN
  // ==========================================
  let currentActiveTab = null;
  let allOpenTabs = [];
  let documentsStack = [];
  let currentEditingDocId = null;
  let settings = {
    includeFrontmatter: true,
    stripInternalLinks: false,
    preserveImages: true,
    jinaFormat: 'urls'
  };

  // ==========================================
  // SELECTORES DOM
  // ==========================================
  // Header
  const headerStackCount = document.getElementById('header-stack-count');
  const btnOpenSettings = document.getElementById('btn-open-settings');

  // Semáforo de Auditoría
  const auditBanner = document.getElementById('audit-banner');
  const auditLight = document.getElementById('audit-light');
  const auditTitle = document.getElementById('audit-title');
  const auditMessage = document.getElementById('audit-message');
  const auditActionContainer = document.getElementById('audit-action-container');

  // Tabs de navegación
  const tabBtnJina = document.getElementById('tab-btn-jina');
  const tabBtnStack = document.getElementById('tab-btn-stack');
  const tabBtnDomain = document.getElementById('tab-btn-domain');
  const tabStackCount = document.getElementById('tab-stack-count');
  const viewJina = document.getElementById('view-jina');
  const viewStack = document.getElementById('view-stack');
  const viewDomain = document.getElementById('view-domain');

  // Vía 3: Texto por Dominio / Actual
  const domainSearchInput = document.getElementById('domain-search-input');
  const btnExtractDomain = document.getElementById('btn-extract-domain');
  const btnExtractCurrentText = document.getElementById('btn-extract-current-text');
  const domainMatchInfo = document.getElementById('domain-match-info');
  const domainTextStats = document.getElementById('domain-text-stats');
  const domainTextWorkspace = document.getElementById('domain-text-workspace');
  const btnClearDomainText = document.getElementById('btn-clear-domain-text');
  const btnCopyDomainText = document.getElementById('btn-copy-domain-text');
  const btnDownloadDomainMd = document.getElementById('btn-download-domain-md');

  // Vía 1: Jina URLs
  const btnAddCurrentTab = document.getElementById('btn-add-current-tab');
  const btnOpenTabSelector = document.getElementById('btn-open-tab-selector');
  const jinaFormatRadios = document.querySelectorAll('input[name="jina-format"]');
  const jinaWorkspace = document.getElementById('jina-workspace');
  const jinaStats = document.getElementById('jina-stats');
  const btnClearJina = document.getElementById('btn-clear-jina');
  const btnCopyJina = document.getElementById('btn-copy-jina');

  // Vía 2: Stack de Documentos
  const btnExtractDeep = document.getElementById('btn-extract-deep');
  const extractSpinner = document.getElementById('extract-spinner');
  const stackSearchInput = document.getElementById('stack-search-input');
  const btnClearSearch = document.getElementById('btn-clear-search');
  const stackTotalStats = document.getElementById('stack-total-stats');
  const stackCardsContainer = document.getElementById('stack-cards-container');
  const stackEmptyState = document.getElementById('stack-empty-state');
  const exportDock = document.getElementById('export-dock');
  const btnExportZip = document.getElementById('btn-export-zip');
  const btnExportUnifiedMd = document.getElementById('btn-export-unified-md');
  const btnExportNotebooklm = document.getElementById('btn-export-notebooklm');

  // Modales
  // Modal Tab Selector
  const modalTabSelector = document.getElementById('modal-tab-selector');
  const btnCloseTabModal = document.getElementById('btn-close-tab-modal');
  const modalTabCountLabel = document.getElementById('modal-tab-count-label');
  const chkSelectAllTabs = document.getElementById('chk-select-all-tabs');
  const selectedTabsCount = document.getElementById('selected-tabs-count');
  const tabFilterInput = document.getElementById('tab-filter-input');
  const tabListScroll = document.getElementById('tab-list-scroll');
  const btnCancelTabSelection = document.getElementById('btn-cancel-tab-selection');
  const btnConfirmAddTabs = document.getElementById('btn-confirm-add-tabs');
  const btnStackBatchTabs = document.getElementById('btn-stack-batch-tabs');
  let tabSelectorMode = 'jina';

  // Modal Doc Viewer / Editor
  const modalDocViewer = document.getElementById('modal-doc-viewer');
  const btnCloseDocModal = document.getElementById('btn-close-doc-modal');
  const docEditorTitle = document.getElementById('doc-editor-title');
  const docEditorMeta = document.getElementById('doc-editor-meta');
  const docEditorStats = document.getElementById('doc-editor-stats');
  const docEditorTextarea = document.getElementById('doc-editor-textarea');
  const btnCopySingleDoc = document.getElementById('btn-copy-single-doc');
  const btnCancelDocEdit = document.getElementById('btn-cancel-doc-edit');
  const btnSaveDocEdit = document.getElementById('btn-save-doc-edit');

  // Modal Configuración
  const modalSettings = document.getElementById('modal-settings');
  const btnCloseSettingsModal = document.getElementById('btn-close-settings-modal');
  const settingFrontmatter = document.getElementById('setting-frontmatter');
  const settingStripLinks = document.getElementById('setting-strip-links');
  const settingPreserveImages = document.getElementById('setting-preserve-images');
  const btnPurgeStack = document.getElementById('btn-purge-stack');
  const btnSaveSettings = document.getElementById('btn-save-settings');

  // Toast
  const toastNotification = document.getElementById('toast-notification');
  const toastIcon = document.getElementById('toast-icon');
  const toastMessage = document.getElementById('toast-message');

  // ==========================================
  // INICIALIZACIÓN
  // ==========================================
  await loadStoredData();
  await identifyActiveTabAndAudit();
  setupEventListeners();

  // ==========================================
  // CARGA DE DATOS DESDE STORAGE
  // ==========================================
  async function loadStoredData() {
    try {
      const data = await chrome.storage.local.get([
        'jinaWorkspaceContent',
        'jinaFormat',
        'documentsStack',
        'settings',
        'lastDomainQuery',
        'domainTextWorkspace'
      ]);

      if (data.settings) {
        settings = { ...settings, ...data.settings };
      }

      // Sincronizar checkboxes de configuración
      settingFrontmatter.checked = settings.includeFrontmatter !== false;
      settingStripLinks.checked = settings.stripInternalLinks === true;
      settingPreserveImages.checked = settings.preserveImages !== false;

      // Sincronizar Formato Jina
      const formatToSet = data.jinaFormat || settings.jinaFormat || 'urls';
      const radio = document.querySelector(`input[name="jina-format"][value="${formatToSet}"]`);
      if (radio) radio.checked = true;

      // Sincronizar Textarea Jina
      if (data.jinaWorkspaceContent !== undefined) {
        jinaWorkspace.value = data.jinaWorkspaceContent;
      }
      updateJinaStats();

      // Sincronizar Stack de Documentos
      documentsStack = data.documentsStack || [];
      renderStackCards();
      updateStackCounters();

      // Sincronizar Vía 3: Texto por Dominio
      if (data.lastDomainQuery !== undefined) {
        domainSearchInput.value = data.lastDomainQuery;
      }
      if (data.domainTextWorkspace !== undefined) {
        domainTextWorkspace.value = data.domainTextWorkspace;
      }
      updateDomainTextStats();
    } catch (err) {
      console.error('Error al cargar datos desde chrome.storage:', err);
    }
  }

  // ==========================================
  // AUDITORÍA Y SEMÁFORO INTELIGENTE
  // ==========================================
  async function identifyActiveTabAndAudit() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      currentActiveTab = tab;

      if (!tab || !tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:')) {
        renderAuditStatus({
          status: 'yellow',
          icon: '⚪',
          title: 'Pestaña del Sistema',
          message: 'Esta es una página interna del navegador. Abre una web para auditar.',
          recommendation: 'none'
        });
        return;
      }

      // Intentar inyectar extractor.js
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['extractor.js']
      });

      // Solicitar auditoría al content script
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'AUDIT_PAGE' });
      if (response && response.success && response.audit) {
        renderAuditStatus(response.audit);
      } else {
        renderAuditFallback();
      }
    } catch (err) {
      console.warn('Auditoría remota no disponible, usando heurística de URL:', err);
      renderAuditFallback();
    }
  }

  function renderAuditFallback() {
    if (!currentActiveTab || !currentActiveTab.url) return;
    const url = currentActiveTab.url.toLowerCase();
    if (url.includes('notion.so') || url.includes('docs.google.com') || url.includes('jira') || url.includes('app.')) {
      renderAuditStatus({
        status: 'red',
        icon: '🔴',
        title: 'Aplicación Privada Detectada',
        message: '🛑 Requiere sesión activa. Jina Reader fallará. Utiliza Extracción Profunda.',
        recommendation: 'deep_extract'
      });
    } else {
      renderAuditStatus({
        status: 'green',
        icon: '🟢',
        title: 'Apto para Jina Reader',
        message: '✅ Página pública estándar. Lista para capturar.',
        recommendation: 'jina_or_deep'
      });
    }
  }

  function renderAuditStatus(audit) {
    auditBanner.className = `audit-banner status-${audit.status}`;
    auditLight.textContent = audit.icon;
    auditLight.className = `traffic-light ${audit.status !== 'green' ? 'pulse' : ''}`;
    auditTitle.textContent = audit.title;
    auditMessage.textContent = audit.message;
    auditMessage.title = audit.message;

    auditActionContainer.innerHTML = '';
    if (audit.recommendation === 'deep_extract') {
      const btn = document.createElement('button');
      btn.className = 'btn-audit-quick';
      btn.textContent = '⚡ Extraer';
      btn.title = 'Ir a Extracción Profunda';
      btn.addEventListener('click', () => {
        switchTab('view-stack');
        triggerDeepExtraction();
      });
      auditActionContainer.appendChild(btn);
    } else if (audit.recommendation === 'jina_or_deep') {
      const btn = document.createElement('button');
      btn.className = 'btn-audit-quick';
      btn.textContent = '➕ A Jina';
      btn.title = 'Agregar URL actual a Vía Jina';
      btn.addEventListener('click', () => {
        switchTab('view-jina');
        addCurrentTabToJina();
      });
      auditActionContainer.appendChild(btn);
    }
  }

  // ==========================================
  // NAVEGACIÓN DE PESTAÑAS (TABS UI)
  // ==========================================
  function switchTab(targetViewId) {
    const isJina = targetViewId === 'view-jina';
    const isStack = targetViewId === 'view-stack';
    const isDomain = targetViewId === 'view-domain';

    tabBtnJina.classList.toggle('active', isJina);
    tabBtnStack.classList.toggle('active', isStack);
    if (tabBtnDomain) tabBtnDomain.classList.toggle('active', isDomain);

    viewJina.classList.toggle('active', isJina);
    viewStack.classList.toggle('active', isStack);
    if (viewDomain) viewDomain.classList.toggle('active', isDomain);
  }

  tabBtnJina.addEventListener('click', () => switchTab('view-jina'));
  tabBtnStack.addEventListener('click', () => switchTab('view-stack'));
  if (tabBtnDomain) tabBtnDomain.addEventListener('click', () => switchTab('view-domain'));

  // ==========================================
  // VÍA 1: LÓGICA DE JINA READER
  // ==========================================
  function getSelectedJinaFormat() {
    const selected = document.querySelector('input[name="jina-format"]:checked');
    return selected ? selected.value : 'urls';
  }

  function formatJinaUrl(url, title, format) {
    // Normalizar URL con o sin prefijo Jina
    const rawUrl = url.replace(/^https:\/\/r\.jina\.ai\//, '');
    const cleanUrl = url.startsWith('https://r.jina.ai/') ? url : `https://r.jina.ai/${url}`;
    const cleanTitle = (title || 'Documento').replace(/[\[\]]/g, '');

    switch (format) {
      case 'raw':
        return rawUrl;
      case 'markdown':
        return `[${cleanTitle}](${cleanUrl})`;
      case 'prompt':
        return cleanUrl;
      case 'urls':
      default:
        return cleanUrl;
    }
  }

  async function addCurrentTabToJina() {
    if (!currentActiveTab || !currentActiveTab.url) {
      showToast('No hay una pestaña válida activa', '❌');
      return;
    }

    if (currentActiveTab.url.startsWith('chrome://') || currentActiveTab.url.startsWith('edge://')) {
      showToast('No se pueden capturar páginas del sistema', '⚠️');
      return;
    }

    const format = getSelectedJinaFormat();
    const formatted = formatJinaUrl(currentActiveTab.url, currentActiveTab.title, format);

    let currentText = jinaWorkspace.value.trim();

    if (format === 'prompt') {
      const promptHeader = 'Analiza la siguiente documentación estructurada en Markdown:';
      if (!currentText.includes(promptHeader)) {
        currentText = currentText ? `${promptHeader}\n\n${currentText}\n${formatted}` : `${promptHeader}\n\n${formatted}`;
      } else {
        currentText += `\n${formatted}`;
      }
    } else {
      currentText = currentText ? `${currentText}\n${formatted}` : formatted;
    }

    jinaWorkspace.value = currentText;
    await chrome.storage.local.set({ jinaWorkspaceContent: currentText });
    updateJinaStats();
    showToast('Pestaña agregada al bloc Jina', '🔗');
  }

  function updateJinaStats() {
    const text = jinaWorkspace.value.trim();
    if (!text) {
      jinaStats.textContent = '0 URLs · 0 palabras';
      return;
    }

    const lines = text.split('\n').filter(l => l.trim().length > 0);
    const urlMatches = text.match(/https?:\/\/[^\s\)]+/g) || [];
    const words = text.split(/\s+/).filter(Boolean);
    const estTokens = Math.ceil(text.length / 4);

    jinaStats.textContent = `${urlMatches.length} URLs · ${words.length} palabras (~${estTokens} tok)`;
  }

  jinaWorkspace.addEventListener('input', async () => {
    updateJinaStats();
    await chrome.storage.local.set({ jinaWorkspaceContent: jinaWorkspace.value });
  });

  jinaFormatRadios.forEach(radio => {
    radio.addEventListener('change', async () => {
      const format = getSelectedJinaFormat();
      settings.jinaFormat = format;
      await chrome.storage.local.set({ jinaFormat: format });
      showToast(`Formato cambiado a: ${radio.parentElement.textContent.trim()}`, '⚙️');
    });
  });

  btnClearJina.addEventListener('click', async () => {
    if (!jinaWorkspace.value.trim()) return;
    jinaWorkspace.value = '';
    updateJinaStats();
    await chrome.storage.local.set({ jinaWorkspaceContent: '' });
    showToast('Bloc de URLs vaciado', '🗑️');
  });

  btnCopyJina.addEventListener('click', async () => {
    const text = jinaWorkspace.value.trim();
    if (!text) {
      showToast('El bloc está vacío', '⚠️');
      return;
    }

    await navigator.clipboard.writeText(text);
    showToast('¡Lote copiado al portapapeles!', '📋');
  });

  // ==========================================
  // MODAL: SELECTOR DE PESTAÑAS
  // ==========================================
  btnOpenTabSelector.addEventListener('click', async () => {
    try {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      // Filtrar pestañas especiales de sistema
      allOpenTabs = tabs.filter(t => t.url && !t.url.startsWith('chrome://') && !t.url.startsWith('edge://') && !t.url.startsWith('about:'));
      renderTabSelectorList(allOpenTabs);
      modalTabSelector.classList.remove('hidden');
    } catch (err) {
      showToast('Error al obtener pestañas', '❌');
    }
  });

  function renderTabSelectorList(tabsToRender) {
    modalTabCountLabel.textContent = `${tabsToRender.length} pestañas disponibles`;
    tabListScroll.innerHTML = '';

    if (tabsToRender.length === 0) {
      tabListScroll.innerHTML = '<div class="empty-desc" style="padding: 20px; text-align: center;">No se encontraron pestañas.</div>';
      updateSelectedTabsCount();
      return;
    }

    tabsToRender.forEach(tab => {
      const item = document.createElement('div');
      item.className = 'tab-item selected';
      item.dataset.tabId = tab.id;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = true;
      checkbox.className = 'tab-checkbox';

      const favImg = document.createElement('img');
      favImg.className = 'tab-fav';
      favImg.src = tab.favIconUrl || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="%23475569"/></svg>';
      favImg.onerror = () => { favImg.style.visibility = 'hidden'; };

      const info = document.createElement('div');
      info.className = 'tab-info';

      const titleEl = document.createElement('span');
      titleEl.className = 'tab-item-title';
      titleEl.textContent = tab.title || 'Sin título';

      const urlEl = document.createElement('span');
      urlEl.className = 'tab-item-url';
      urlEl.textContent = tab.url;

      info.appendChild(titleEl);
      info.appendChild(urlEl);

      item.appendChild(checkbox);
      item.appendChild(favImg);
      item.appendChild(info);

      // Evento de clic en el contenedor de pestaña
      item.addEventListener('click', (e) => {
        if (e.target !== checkbox) {
          checkbox.checked = !checkbox.checked;
        }
        item.classList.toggle('selected', checkbox.checked);
        updateSelectedTabsCount();
      });

      tabListScroll.appendChild(item);
    });

    updateSelectedTabsCount();
  }

  function updateSelectedTabsCount() {
    const checked = tabListScroll.querySelectorAll('.tab-checkbox:checked').length;
    selectedTabsCount.textContent = `${checked} seleccionadas`;
    chkSelectAllTabs.checked = checked > 0 && checked === tabListScroll.querySelectorAll('.tab-checkbox').length;
  }

  chkSelectAllTabs.addEventListener('change', () => {
    const checkboxes = tabListScroll.querySelectorAll('.tab-checkbox');
    checkboxes.forEach(cb => {
      cb.checked = chkSelectAllTabs.checked;
      cb.closest('.tab-item').classList.toggle('selected', chkSelectAllTabs.checked);
    });
    updateSelectedTabsCount();
  });

  tabFilterInput.addEventListener('input', () => {
    const query = tabFilterInput.value.toLowerCase().trim();
    const filtered = allOpenTabs.filter(t => 
      (t.title && t.title.toLowerCase().includes(query)) ||
      (t.url && t.url.toLowerCase().includes(query))
    );
    renderTabSelectorList(filtered);
  });

  btnCloseTabModal.addEventListener('click', () => modalTabSelector.classList.add('hidden'));
  btnCancelTabSelection.addEventListener('click', () => modalTabSelector.classList.add('hidden'));

  btnConfirmAddTabs.addEventListener('click', async () => {
    const checkedItems = tabListScroll.querySelectorAll('.tab-item.selected');
    if (checkedItems.length === 0) {
      showToast('Selecciona al menos una pestaña', '⚠️');
      return;
    }

    if (tabSelectorMode === 'stack') {
      modalTabSelector.classList.add('hidden');
      const selectedTabs = [];
      checkedItems.forEach(item => {
        const tabId = parseInt(item.dataset.tabId, 10);
        const tab = allOpenTabs.find(t => t.id === tabId);
        if (tab && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
          selectedTabs.push(tab);
        }
      });

      if (selectedTabs.length === 0) {
        showToast('No hay pestañas web válidas seleccionadas', '⚠️');
        return;
      }

      btnExtractDeep.disabled = true;
      if (btnStackBatchTabs) btnStackBatchTabs.disabled = true;
      extractSpinner.classList.remove('hidden');

      let okCount = 0;
      let skipCount = 0;
      const newDocs = [];

      for (let i = 0; i < selectedTabs.length; i++) {
        const tab = selectedTabs[i];
        showToast(`Extrayendo ${i + 1}/${selectedTabs.length}...`, '⚡');
        try {
          await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ['extractor.js']
          });

          const response = await chrome.tabs.sendMessage(tab.id, {
            action: 'EXTRACT_DOCUMENT',
            options: {
              includeFrontmatter: settings.includeFrontmatter !== false,
              stripInternalLinks: settings.stripInternalLinks === true,
              preserveImages: settings.preserveImages !== false,
              autoExpand: true,
              microScroll: false
            }
          });

          if (response && response.success && response.document) {
            newDocs.push(response.document);
            okCount++;
          } else {
            skipCount++;
          }
        } catch (err) {
          console.warn('No se pudo extraer pestaña en lote:', tab.url, err);
          skipCount++;
        }
      }

      if (newDocs.length > 0) {
        documentsStack = [...newDocs, ...documentsStack];
        await chrome.storage.local.set({ documentsStack });
        renderStackCards();
        updateStackCounters();
      }

      btnExtractDeep.disabled = false;
      if (btnStackBatchTabs) btnStackBatchTabs.disabled = false;
      extractSpinner.classList.add('hidden');
      tabSelectorMode = 'jina';

      switchTab('view-stack');
      const skipMsg = skipCount > 0 ? ` · ${skipCount} omitida(s)` : '';
      showToast(`¡${okCount}/${selectedTabs.length} capturada(s) al Stack!${skipMsg}`, okCount > 0 ? '✓' : '⚠️');
      return;
    }

    const format = getSelectedJinaFormat();
    const urlsToAdd = [];

    checkedItems.forEach(item => {
      const tabId = parseInt(item.dataset.tabId, 10);
      const tab = allOpenTabs.find(t => t.id === tabId);
      if (tab) {
        urlsToAdd.push(formatJinaUrl(tab.url, tab.title, format));
      }
    });

    let currentText = jinaWorkspace.value.trim();
    const newBlock = urlsToAdd.join('\n');

    if (format === 'prompt') {
      const promptHeader = 'Analiza la siguiente documentación estructurada en Markdown:';
      if (!currentText.includes(promptHeader)) {
        currentText = currentText ? `${promptHeader}\n\n${currentText}\n${newBlock}` : `${promptHeader}\n\n${newBlock}`;
      } else {
        currentText += `\n${newBlock}`;
      }
    } else {
      currentText = currentText ? `${currentText}\n${newBlock}` : newBlock;
    }

    jinaWorkspace.value = currentText;
    await chrome.storage.local.set({ jinaWorkspaceContent: currentText });
    updateJinaStats();

    modalTabSelector.classList.add('hidden');
    switchTab('view-jina');
    showToast(`¡${urlsToAdd.length} pestañas agregadas a Jina & Texto!`, '✓');
  });

  // ==========================================
  // VÍA 2: EXTRACCIÓN PROFUNDA (STACK ENGINE)
  // ==========================================
  async function triggerDeepExtraction() {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (activeTab) currentActiveTab = activeTab;

    if (!currentActiveTab || !currentActiveTab.id) {
      showToast('No hay pestaña activa para extraer', '❌');
      return;
    }

    if (currentActiveTab.url.startsWith('chrome://') || currentActiveTab.url.startsWith('edge://')) {
      showToast('No se puede extraer de pestañas internas del navegador', '⚠️');
      return;
    }

    btnExtractDeep.disabled = true;
    extractSpinner.classList.remove('hidden');

    try {
      // Inyectar extractor.js
      await chrome.scripting.executeScript({
        target: { tabId: currentActiveTab.id },
        files: ['extractor.js']
      });

      const response = await chrome.tabs.sendMessage(currentActiveTab.id, {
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
        const newDoc = response.document;
        // Agregar al inicio del stack
        documentsStack = [newDoc, ...documentsStack];
        await chrome.storage.local.set({ documentsStack });

        renderStackCards();
        updateStackCounters();

        const toggleInfo = newDoc.togglesExpanded > 0 ? ` (${newDoc.togglesExpanded} toggles desplegados)` : '';
        showToast(`¡Extracción completada! ~${newDoc.stats.estimatedTokens} tokens${toggleInfo}`, '⚡');
      } else {
        showToast(response?.error || 'Error durante la extracción', '❌');
      }
    } catch (err) {
      console.error('Fallo en triggerDeepExtraction:', err);
      showToast('Error al conectar con la página', '❌');
    } finally {
      btnExtractDeep.disabled = false;
      extractSpinner.classList.add('hidden');
    }
  }

  btnExtractDeep.addEventListener('click', triggerDeepExtraction);

  // ==========================================
  // RENDERIZADO Y GESTIÓN DE TARJETAS DEL STACK
  // ==========================================
  function updateStackCounters() {
    const totalDocs = documentsStack.length;
    const totalTokens = documentsStack.reduce((acc, doc) => acc + (doc.stats?.estimatedTokens || 0), 0);

    headerStackCount.textContent = totalDocs;
    tabStackCount.textContent = totalDocs;
    stackTotalStats.textContent = `${totalDocs} doc${totalDocs === 1 ? '' : 's'} · ~${totalTokens.toLocaleString()} tokens est.`;

    exportDock.classList.toggle('hidden', totalDocs === 0);
    stackEmptyState.classList.toggle('hidden', totalDocs > 0);
  }

  function renderStackCards(query = '') {
    stackCardsContainer.innerHTML = '';
    const filter = query.toLowerCase().trim();

    const filtered = documentsStack.filter(doc => {
      if (!filter) return true;
      const titleMatch = doc.title && doc.title.toLowerCase().includes(filter);
      const domainMatch = doc.domain && doc.domain.toLowerCase().includes(filter);
      const contentMatch = doc.content && doc.content.toLowerCase().includes(filter);
      return titleMatch || domainMatch || contentMatch;
    });

    if (documentsStack.length === 0) {
      stackEmptyState.classList.remove('hidden');
      return;
    }

    stackEmptyState.classList.add('hidden');

    if (filtered.length === 0) {
      stackCardsContainer.innerHTML = '<div class="empty-desc" style="padding: 20px; text-align: center;">No hay documentos que coincidan con la búsqueda.</div>';
      return;
    }

    filtered.forEach(doc => {
      const card = document.createElement('div');
      card.className = 'doc-card';
      card.dataset.id = doc.id;

      // Header de la tarjeta
      const cardHeader = document.createElement('div');
      cardHeader.className = 'card-header';

      const titleEl = document.createElement('span');
      titleEl.className = 'card-title';
      titleEl.textContent = doc.title || 'Documento sin título';
      titleEl.title = 'Haz clic para ver y editar';
      titleEl.addEventListener('click', () => openDocEditor(doc.id));

      cardHeader.appendChild(titleEl);

      // Meta row
      const metaRow = document.createElement('div');
      metaRow.className = 'card-meta-row';

      const domainPill = document.createElement('span');
      domainPill.className = 'domain-pill';
      domainPill.textContent = doc.domain || 'web';

      const dateText = document.createElement('span');
      dateText.className = 'date-text';
      dateText.textContent = doc.date || '';

      metaRow.appendChild(domainPill);
      metaRow.appendChild(dateText);

      // Stats row
      const statsRow = document.createElement('div');
      statsRow.className = 'card-stats-row';

      const tokenPill = document.createElement('span');
      tokenPill.className = 'token-pill';
      tokenPill.textContent = `~${(doc.stats?.estimatedTokens || 0).toLocaleString()} tok`;

      const wordsSpan = document.createElement('span');
      wordsSpan.textContent = `${(doc.stats?.wordCount || 0).toLocaleString()} palabras`;

      statsRow.appendChild(tokenPill);
      statsRow.appendChild(wordsSpan);

      if (doc.togglesExpanded > 0) {
        const toggleSpan = document.createElement('span');
        toggleSpan.textContent = `· 🔽 ${doc.togglesExpanded} toggles`;
        statsRow.appendChild(toggleSpan);
      }

      // Actions row
      const actionsRow = document.createElement('div');
      actionsRow.className = 'card-actions';

      const btnPreview = document.createElement('button');
      btnPreview.className = 'card-btn';
      btnPreview.innerHTML = '👁️ Ver';
      btnPreview.title = 'Previsualizar y editar';
      btnPreview.addEventListener('click', () => openDocEditor(doc.id));

      const btnCopy = document.createElement('button');
      btnCopy.className = 'card-btn';
      btnCopy.innerHTML = '📋 Copiar';
      btnCopy.title = 'Copiar Markdown al portapapeles';
      btnCopy.addEventListener('click', async () => {
        await navigator.clipboard.writeText(doc.content || doc.rawMarkdown || '');
        showToast('¡Markdown copiado!', '📋');
      });

      const btnDelete = document.createElement('button');
      btnDelete.className = 'card-btn card-btn-danger';
      btnDelete.innerHTML = '🗑️';
      btnDelete.title = 'Eliminar del Stack';
      btnDelete.addEventListener('click', async () => {
        documentsStack = documentsStack.filter(d => d.id !== doc.id);
        await chrome.storage.local.set({ documentsStack });
        renderStackCards(stackSearchInput.value);
        updateStackCounters();
        showToast('Documento eliminado', '🗑️');
      });

      actionsRow.appendChild(btnPreview);
      actionsRow.appendChild(btnCopy);
      actionsRow.appendChild(btnDelete);

      card.appendChild(cardHeader);
      card.appendChild(metaRow);
      card.appendChild(statsRow);
      card.appendChild(actionsRow);

      // Drag & Drop para reordenar el Stack
      card.draggable = true;
      card.dataset.docId = doc.id;
      card.addEventListener('dragstart', (e) => {
        card.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', doc.id);
      });
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        stackCardsContainer.querySelectorAll('.drag-over').forEach(el => el.classList.remove('drag-over'));
      });
      card.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        card.classList.add('drag-over');
      });
      card.addEventListener('dragleave', () => {
        card.classList.remove('drag-over');
      });
      card.addEventListener('drop', async (e) => {
        e.preventDefault();
        card.classList.remove('drag-over');
        const draggedId = e.dataTransfer.getData('text/plain');
        if (!draggedId || draggedId === doc.id) return;

        const fromIdx = documentsStack.findIndex(d => d.id === draggedId);
        const toIdx = documentsStack.findIndex(d => d.id === doc.id);
        if (fromIdx === -1 || toIdx === -1) return;

        const [moved] = documentsStack.splice(fromIdx, 1);
        documentsStack.splice(toIdx, 0, moved);
        await chrome.storage.local.set({ documentsStack });
        renderStackCards(stackSearchInput.value);
      });

      stackCardsContainer.appendChild(card);
    });
  }

  // Buscador de Stack en tiempo real
  stackSearchInput.addEventListener('input', () => {
    const val = stackSearchInput.value;
    btnClearSearch.classList.toggle('hidden', !val);
    renderStackCards(val);
  });

  btnClearSearch.addEventListener('click', () => {
    stackSearchInput.value = '';
    btnClearSearch.classList.add('hidden');
    renderStackCards('');
  });

  // ==========================================
  // MODAL: VISOR Y EDITOR DE DOCUMENTO INDIVIDUAL
  // ==========================================
  function openDocEditor(docId) {
    const doc = documentsStack.find(d => d.id === docId);
    if (!doc) return;

    currentEditingDocId = docId;
    docEditorTitle.value = doc.title || '';
    docEditorMeta.textContent = `${doc.domain} · ${doc.url}`;
    docEditorTextarea.value = doc.content || doc.rawMarkdown || '';
    updateDocEditorStats();

    modalDocViewer.classList.remove('hidden');
  }

  function updateDocEditorStats() {
    const text = docEditorTextarea.value;
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const tokens = Math.ceil(text.length / 4);
    docEditorStats.textContent = `${words.toLocaleString()} palabras · ~${tokens.toLocaleString()} tokens`;
  }

  docEditorTextarea.addEventListener('input', updateDocEditorStats);

  btnCopySingleDoc.addEventListener('click', async () => {
    await navigator.clipboard.writeText(docEditorTextarea.value);
    showToast('¡Markdown copiado al portapapeles!', '📋');
  });

  btnSaveDocEdit.addEventListener('click', async () => {
    if (!currentEditingDocId) return;

    const docIndex = documentsStack.findIndex(d => d.id === currentEditingDocId);
    if (docIndex !== -1) {
      const newTitle = docEditorTitle.value.trim() || 'Sin Título';
      const newContent = docEditorTextarea.value;
      const words = newContent.trim().split(/\s+/).filter(Boolean).length;
      const estimatedTokens = Math.ceil(newContent.length / 4);

      documentsStack[docIndex].title = newTitle;
      documentsStack[docIndex].content = newContent;
      documentsStack[docIndex].stats = {
        charCount: newContent.length,
        wordCount: words,
        estimatedTokens
      };

      await chrome.storage.local.set({ documentsStack });
      renderStackCards(stackSearchInput.value);
      updateStackCounters();
      modalDocViewer.classList.add('hidden');
      showToast('Documento guardado con éxito', '✅');
    }
  });

  btnCloseDocModal.addEventListener('click', () => modalDocViewer.classList.add('hidden'));
  btnCancelDocEdit.addEventListener('click', () => modalDocViewer.classList.add('hidden'));

  // ==========================================
  // EXPORTACIONES DEL STACK
  // ==========================================
  
  // 1. Descargar como .ZIP (Archivos .md individuales)
  btnExportZip.addEventListener('click', async () => {
    if (documentsStack.length === 0) {
      showToast('El Stack está vacío', '⚠️');
      return;
    }

    try {
      const fileList = documentsStack.map((doc, idx) => {
        // Sanitizar nombre de archivo seguro
        const safeTitle = (doc.title || `documento_${idx + 1}`)
          .toLowerCase()
          .replace(/[\\/:*?"<>|]+/g, '')
          .replace(/\s+/g, '_')
          .substring(0, 50);

        const filename = `${String(idx + 1).padStart(2, '0')}_${safeTitle}.md`;
        return {
          filename,
          content: doc.content || doc.rawMarkdown || ''
        };
      });

      const zipBlob = createZip(fileList);
      const url = URL.createObjectURL(zipBlob);
      const timestamp = new Date().toISOString().replace(/[-:T]/g, '').substring(0, 12);
      const filename = `MD_Collector_Export_${timestamp}.zip`;

      await chrome.downloads.download({
        url,
        filename,
        saveAs: false
      });

      showToast('¡Archivo ZIP generado y descargado!', '📦');
    } catch (err) {
      console.error('Error al exportar ZIP:', err);
      showToast('Error al generar archivo ZIP', '❌');
    }
  });

  // 2. Descargar como .MD Unificado
  btnExportUnifiedMd.addEventListener('click', async () => {
    if (documentsStack.length === 0) {
      showToast('El Stack está vacío', '⚠️');
      return;
    }

    try {
      const unifiedParts = [
        `# Recopilación Context Stack`,
        `> Generado el ${new Date().toLocaleString()} · Total: ${documentsStack.length} documentos`,
        '',
        '---',
        ''
      ];

      documentsStack.forEach((doc, idx) => {
        unifiedParts.push(`\n\n## [${idx + 1}] ${doc.title}\n`);
        unifiedParts.push(`**Fuente:** ${doc.url}  \n**Fecha:** ${doc.date}  \n**Tokens Est.:** ~${doc.stats.estimatedTokens}\n`);
        unifiedParts.push(doc.content || doc.rawMarkdown || '');
        unifiedParts.push('\n\n---\n');
      });

      const fullContent = unifiedParts.join('\n');
      const blob = new Blob([fullContent], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const timestamp = new Date().toISOString().replace(/[-:T]/g, '').substring(0, 12);
      const filename = `MD_Collector_Unified_${timestamp}.md`;

      await chrome.downloads.download({
        url,
        filename,
        saveAs: false
      });

      showToast('¡Archivo .MD unificado descargado!', '📄');
    } catch (err) {
      console.error('Error al exportar MD unificado:', err);
      showToast('Error al descargar MD', '❌');
    }
  });

  // 3. Copiar para NotebookLM (Multi-Source Delimiters)
  btnExportNotebooklm.addEventListener('click', async () => {
    if (documentsStack.length === 0) {
      showToast('El Stack está vacío', '⚠️');
      return;
    }

    const nlmParts = [];
    documentsStack.forEach((doc, idx) => {
      nlmParts.push(`=== INICIO FUENTE ${idx + 1}: ${doc.title} ===`);
      nlmParts.push(`Fuente: ${doc.url}`);
      nlmParts.push(`Fecha de Extracción: ${doc.date}`);
      nlmParts.push(`Tokens Estimados: ~${doc.stats.estimatedTokens}`);
      nlmParts.push('');
      nlmParts.push(doc.content || doc.rawMarkdown || '');
      nlmParts.push(`=== FIN FUENTE ${idx + 1} ===\n`);
    });

    const fullNlmText = nlmParts.join('\n');
    await navigator.clipboard.writeText(fullNlmText);
    showToast('¡Copiado con delimitadores para NotebookLM!', '📋');
  });

  // ==========================================
  // CONFIGURACIÓN Y PREFERENCIAS
  // ==========================================
  btnOpenSettings.addEventListener('click', () => modalSettings.classList.remove('hidden'));
  btnCloseSettingsModal.addEventListener('click', () => modalSettings.classList.add('hidden'));

  btnSaveSettings.addEventListener('click', async () => {
    settings.includeFrontmatter = settingFrontmatter.checked;
    settings.stripInternalLinks = settingStripLinks.checked;
    settings.preserveImages = settingPreserveImages.checked;

    await chrome.storage.local.set({ settings });
    modalSettings.classList.add('hidden');
    showToast('Configuración guardada', '⚙️');
  });

  btnPurgeStack.addEventListener('click', async () => {
    if (confirm('¿Estás seguro de que deseas vaciar todas las tarjetas del Stack? Esta acción no se puede deshacer.')) {
      documentsStack = [];
      await chrome.storage.local.set({ documentsStack: [] });
      renderStackCards();
      updateStackCounters();
      modalSettings.classList.add('hidden');
      showToast('Stack vaciado por completo', '🗑️');
    }
  });

  // ==========================================
  // VÍA 3: TEXTO LIMPIO POR DOMINIO / ACTUAL
  // ==========================================
  function normalizeDomain(input) {
    if (!input) return '';
    let cleaned = input.trim().toLowerCase();
    cleaned = cleaned.replace(/^https?:\/\//, '');
    cleaned = cleaned.replace(/^www\./, '');
    cleaned = cleaned.split('/')[0].split('?')[0].split('#')[0];
    return cleaned;
  }

  function updateDomainTextStats() {
    const text = domainTextWorkspace.value.trim();
    if (!text) {
      domainTextStats.textContent = '0 palabras · 0 tokens';
      return;
    }
    const words = text.split(/\s+/).filter(Boolean).length;
    const tokens = Math.ceil(text.length / 4);
    domainTextStats.textContent = `${words.toLocaleString()} palabras · ~${tokens.toLocaleString()} tok`;
  }

  async function extractPlainTextFromTab(tab) {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['extractor.js']
    });
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'EXTRACT_PLAIN_TEXT',
      options: { autoExpand: true, microScroll: true }
    });
    if (response && response.success && response.result) {
      return response.result;
    }
    throw new Error(response?.error || 'No se pudo extraer texto');
  }

  btnExtractDomain.addEventListener('click', async () => {
    const domain = normalizeDomain(domainSearchInput.value);
    if (!domain) {
      showToast('Ingresa un dominio válido', '⚠️');
      domainSearchInput.focus();
      return;
    }

    await chrome.storage.local.set({ lastDomainQuery: domainSearchInput.value.trim() });
    btnExtractDomain.disabled = true;
    domainMatchInfo.textContent = `Buscando pestañas de "${domain}"...`;

    try {
      const allTabs = await chrome.tabs.query({});
      const matchingTabs = allTabs.filter(tab => {
        if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://') || tab.url.startsWith('about:')) {
          return false;
        }
        try {
          const hostname = new URL(tab.url).hostname.toLowerCase().replace(/^www\./, '');
          return hostname === domain || hostname.endsWith('.' + domain);
        } catch (e) {
          return false;
        }
      });

      if (matchingTabs.length === 0) {
        domainMatchInfo.textContent = `No se encontraron pestañas abiertas para "${domain}".`;
        showToast(`Sin pestañas para ${domain}`, '⚠️');
        return;
      }

      const chunks = [];
      let totalExpanded = 0;
      let okCount = 0;

      for (const tab of matchingTabs) {
        domainMatchInfo.textContent = `Extrayendo (${okCount + 1}/${matchingTabs.length}): ${tab.title || tab.url}`;
        try {
          const res = await extractPlainTextFromTab(tab);
          totalExpanded += res.expandedCount || 0;
          chunks.push(`=== ${res.title} | ${res.url} ===\n\n${res.text}`);
          okCount++;
        } catch (err) {
          chunks.push(`=== ${tab.title || 'Pestaña'} | ${tab.url} ===\n\n[No se pudo extraer: ${err.message}]`);
        }
      }

      const finalOutput = chunks.join('\n\n---\n\n');
      domainTextWorkspace.value = finalOutput;
      jinaWorkspace.value = finalOutput;
      await chrome.storage.local.set({ domainTextWorkspace: finalOutput, jinaWorkspaceContent: finalOutput });
      updateDomainTextStats();
      updateJinaStats();

      const expandedNote = totalExpanded > 0 ? ` · ${totalExpanded} bloque(s) expandido(s)` : '';
      domainMatchInfo.textContent = `✅ ${okCount}/${matchingTabs.length} pestaña(s) de "${domain}" extraída(s)${expandedNote}.`;
      showToast(`¡${okCount} pestaña(s) extraída(s)!`, '🌐');
    } catch (err) {
      console.error('Error en extracción por dominio:', err);
      domainMatchInfo.textContent = 'Error al buscar o extraer pestañas.';
      showToast('Error al extraer por dominio', '❌');
    } finally {
      btnExtractDomain.disabled = false;
    }
  });

  btnExtractCurrentText.addEventListener('click', async () => {
    if (!currentActiveTab || !currentActiveTab.id || currentActiveTab.url.startsWith('chrome://') || currentActiveTab.url.startsWith('edge://')) {
      showToast('Abre una página web válida primero', '⚠️');
      return;
    }

    btnExtractCurrentText.disabled = true;
    domainMatchInfo.textContent = 'Extrayendo texto limpio de la pestaña actual...';

    try {
      const res = await extractPlainTextFromTab(currentActiveTab);
      const output = `=== ${res.title} | ${res.url} ===\n\n${res.text}`;
      domainTextWorkspace.value = output;
      jinaWorkspace.value = output;
      await chrome.storage.local.set({ domainTextWorkspace: output, jinaWorkspaceContent: output });
      updateDomainTextStats();
      updateJinaStats();

      const expandedNote = res.expandedCount > 0 ? ` · ${res.expandedCount} bloque(s) expandido(s)` : '';
      domainMatchInfo.textContent = `✅ Pestaña actual extraída${expandedNote}.`;
      showToast('¡Texto limpio extraído!', '⚡');
    } catch (err) {
      console.error('Error extrayendo texto de pestaña actual:', err);
      domainMatchInfo.textContent = 'No se pudo extraer texto de esta pestaña.';
      showToast('Error al extraer texto', '❌');
    } finally {
      btnExtractCurrentText.disabled = false;
    }
  });

  domainTextWorkspace.addEventListener('input', async () => {
    updateDomainTextStats();
    await chrome.storage.local.set({ domainTextWorkspace: domainTextWorkspace.value });
  });

  btnClearDomainText.addEventListener('click', async () => {
    if (!domainTextWorkspace.value.trim()) return;
    domainTextWorkspace.value = '';
    updateDomainTextStats();
    await chrome.storage.local.set({ domainTextWorkspace: '' });
    domainMatchInfo.textContent = 'Texto limpiado.';
    showToast('Texto vaciado', '🗑️');
  });

  btnCopyDomainText.addEventListener('click', async () => {
    const text = domainTextWorkspace.value.trim();
    if (!text) {
      showToast('No hay texto para copiar', '⚠️');
      return;
    }
    await navigator.clipboard.writeText(text);
    showToast('¡Texto copiado al portapapeles!', '📋');
  });

  btnDownloadDomainMd.addEventListener('click', async () => {
    const text = (jinaWorkspace.value || domainTextWorkspace.value || '').trim();
    if (!text) {
      showToast('No hay texto para descargar', '⚠️');
      return;
    }

    try {
      const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const timestamp = new Date().toISOString().replace(/[-:T]/g, '').substring(0, 12);
      const domainHint = domainSearchInput.value.trim().replace(/[^a-zA-Z0-9.-]/g, '_');
      const filename = domainHint
        ? `MD_Collector_${domainHint}_${timestamp}.md`
        : `MD_Collector_Texto_${timestamp}.md`;

      await chrome.downloads.download({
        url,
        filename,
        saveAs: false
      });

      showToast('¡Archivo .MD descargado!', '📄');
    } catch (err) {
      console.error('Error al descargar MD:', err);
      showToast('Error al descargar MD', '❌');
    }
  });

  // ==========================================
  // HELPERS GLOBALES Y EVENT LISTENERS
  // ==========================================
  let toastTimer = null;
  function showToast(msg, icon = '✅') {
    if (toastTimer) clearTimeout(toastTimer);
    toastIcon.textContent = icon;
    toastMessage.textContent = msg;
    toastNotification.classList.remove('hidden');

    toastTimer = setTimeout(() => {
      toastNotification.classList.add('hidden');
    }, 2500);
  }

  function setupEventListeners() {
    btnAddCurrentTab.addEventListener('click', addCurrentTabToJina);

    // Vaciar Stack inline
    const btnClearStackInline = document.getElementById('btn-clear-stack-inline');
    if (btnClearStackInline) {
      btnClearStackInline.addEventListener('click', async () => {
        if (documentsStack.length === 0) return;
        documentsStack = [];
        await chrome.storage.local.set({ documentsStack });
        renderStackCards();
        updateStackCounters();
        showToast('Stack vaciado', '🗑️');
      });
    }

    // Asegurar que el selector desde Jina use modo 'jina'
    btnOpenTabSelector.addEventListener('click', () => {
      tabSelectorMode = 'jina';
      btnConfirmAddTabs.textContent = 'Agregar a Jina';
    }, true);

    // Botón Lote en Stack: reutiliza el mismo modal selector en modo 'stack'
    if (btnStackBatchTabs) {
      btnStackBatchTabs.addEventListener('click', () => {
        tabSelectorMode = 'stack';
        btnConfirmAddTabs.textContent = 'Extraer al Stack';
        btnOpenTabSelector.click();
        tabSelectorMode = 'stack';
        btnConfirmAddTabs.textContent = 'Extraer al Stack';
      });
    }

    // Sincronizar selector <select> de formato Jina con los radios internos
    const jinaFormatSelect = document.getElementById('jina-format-select');
    if (jinaFormatSelect) {
      jinaFormatSelect.addEventListener('change', () => {
        const targetRadio = document.querySelector(`input[name="jina-format"][value="${jinaFormatSelect.value}"]`);
        if (targetRadio) {
          targetRadio.checked = true;
          targetRadio.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }

    // Menú desplegable "Abrir en LLM" (ContextStack)
    const btnOpenLlm = document.getElementById('btn-open-llm');
    const llmMenu = document.getElementById('llm-menu');
    if (btnOpenLlm && llmMenu) {
      btnOpenLlm.addEventListener('click', (e) => {
        e.stopPropagation();
        llmMenu.classList.toggle('hidden');
      });

      llmMenu.querySelectorAll('.llm-menu-item').forEach(item => {
        item.addEventListener('click', async () => {
          const url = item.dataset.url;
          const text = (jinaWorkspace.value || domainTextWorkspace.value || '').trim();
          if (text) {
            await navigator.clipboard.writeText(text);
            showToast('¡Contexto copiado! Abriendo LLM...', '✓');
          }
          llmMenu.classList.add('hidden');
          if (url) chrome.tabs.create({ url });
        });
      });

      document.addEventListener('click', () => {
        llmMenu.classList.add('hidden');
      });
    }

    // Cerrar modales con tecla Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        modalTabSelector.classList.add('hidden');
        modalDocViewer.classList.add('hidden');
        modalSettings.classList.add('hidden');
        if (llmMenu) llmMenu.classList.add('hidden');
      }
    });
  }
});
