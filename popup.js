/**
 * Storage Inspector - Popup Script
 * Handles UI interactions, tab switching, and communication with content scripts
 * No external dependencies, no tracking, fully local
 */

// ===========================
// Global State
// ===========================
let currentTab = 'cookies';
let currentEditItem = null;
let currentStorageData = {
  cookies: [],
  localStorage: [],
  sessionStorage: []
};

// ===========================
// Initialization
// ===========================
document.addEventListener('DOMContentLoaded', () => {
  initializeTabs();
  initializeButtons();
  initializeModal();
  initializeSearch();
  initImagePreview();

  // Load initial data
  loadCookies();
});

// ===========================
// Tab Management
// ===========================
function initializeTabs() {
  // Only attach listeners to buttons that actually have a data-tab attribute
  const tabButtons = document.querySelectorAll('.tab-btn[data-tab]');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      if (tabName) switchTab(tabName);
    });
  });
}

function switchTab(tabName) {
  // Guard: never process a null/undefined tab name
  if (!tabName) return;

  try {
    // ── Image tool: inject into page then close popup (no tab pane needed) ──
    if (tabName === 'imagePreview') {
      startImageInspecting();
      window.close();
      return;
    }

    // ── Inspect tool: same pattern ──
    if (tabName === 'inspect') {
      startInspecting();
      window.close();
      return;
    }

    // Update active button highlight
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    const activeBtn = document.querySelector(`[data-tab="${tabName}"]`);
    if (activeBtn) activeBtn.classList.add('active');

    // Update visible tab pane
    document.querySelectorAll('.tab-pane').forEach(pane => {
      pane.classList.remove('active');
    });
    const paneEl = document.getElementById(tabName);
    if (paneEl) paneEl.classList.add('active');

    currentTab = tabName;

    if (tabName === 'cookies') {
      if (isInspecting) stopInspecting();
      loadCookies();
    } else if (tabName === 'localStorage') {
      if (isInspecting) stopInspecting();
      loadLocalStorage();
    } else if (tabName === 'sessionStorage') {
      if (isInspecting) stopInspecting();
      loadSessionStorage();
    }
  } catch (err) {
    console.error('[Storage Inspector] switchTab error for tab:', tabName, err);
  }
}

// ===========================
// Button Event Handlers
// ===========================
function initializeButtons() {
  // Cookies
  document.getElementById('refreshCookies').addEventListener('click', loadCookies);
  document.getElementById('clearAllCookies').addEventListener('click', clearAllCookies);

  // Local Storage
  document.getElementById('refreshLocalStorage').addEventListener('click', loadLocalStorage);
  document.getElementById('clearAllLocalStorage').addEventListener('click', clearAllLocalStorage);

  // Session Storage
  document.getElementById('refreshSessionStorage').addEventListener('click', loadSessionStorage);
  document.getElementById('clearAllSessionStorage').addEventListener('click', clearAllSessionStorage);
}

// ===========================
// Search Functionality
// ===========================
function initializeSearch() {
  document.getElementById('cookieSearch').addEventListener('input', (e) => {
    filterDisplay('cookies', e.target.value);
  });

  document.getElementById('localStorageSearch').addEventListener('input', (e) => {
    filterDisplay('localStorage', e.target.value);
  });

  document.getElementById('sessionStorageSearch').addEventListener('input', (e) => {
    filterDisplay('sessionStorage', e.target.value);
  });
}

function filterDisplay(storageType, searchTerm) {
  const data = currentStorageData[storageType];
  const filtered = data.filter(item => {
    const key = item.name || item.key || '';
    const value = item.value || '';
    const searchLower = searchTerm.toLowerCase();
    return key.toLowerCase().includes(searchLower) ||
      value.toLowerCase().includes(searchLower);
  });

  if (storageType === 'cookies') {
    displayCookies(filtered);
  } else if (storageType === 'localStorage') {
    displayLocalStorage(filtered);
  } else if (storageType === 'sessionStorage') {
    displaySessionStorage(filtered);
  }
}

// ===========================
// Cookies Management
// ===========================
async function loadCookies() {
  const container = document.getElementById('cookiesContainer');
  container.innerHTML = '<p class="loading">Loading cookies...</p>';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const cookies = await chrome.cookies.getAll({ url: tab.url });

    currentStorageData.cookies = cookies;
    displayCookies(cookies);
  } catch (error) {
    container.innerHTML = `<p class="empty-state">Error loading cookies: ${error.message}</p>`;
  }
}

function displayCookies(cookies) {
  const container = document.getElementById('cookiesContainer');

  if (!cookies || cookies.length === 0) {
    container.innerHTML = '<p class="empty-state">No cookies found for this site.</p>';
    return;
  }

  container.innerHTML = cookies.map((cookie, index) => {
    const isBearer = cookie.name.toLowerCase().includes('token') ||
      cookie.name.toLowerCase().includes('bearer') ||
      cookie.value.toLowerCase().startsWith('bearer');
    const isImg = isImageValue(cookie.value);
    const imgAttr = isImg
      ? `data-img-src="${encodeURIComponent(cookie.value)}" data-img-source="Cookie: ${escapeHtml(cookie.name)}"`
      : '';

    return `
      <div class="storage-item ${isBearer ? 'bearer-token' : ''}" data-type="cookie" data-index="${index}">
        <div class="item-header">
          <span class="item-key">
            ${escapeHtml(cookie.name)}
            ${isBearer ? '<span class="bearer-badge">🔑 TOKEN</span>' : ''}
            ${isImg ? '<span class="img-badge">🖼️ IMAGE</span>' : ''}
          </span>
          <div class="item-actions">
            <button class="btn btn-warning btn-small btn-edit" data-type="cookie" data-index="${index}">✏️ Edit</button>
            <button class="btn btn-danger btn-small btn-delete" data-type="cookie" data-index="${index}">🗑️</button>
          </div>
        </div>
        <div class="item-value${isImg ? ' has-image' : ''}" ${imgAttr}
          title="${isImg ? 'Click to preview image' : ''}">${escapeHtml(cookie.value)}</div>
        <div class="item-meta">
          <span class="meta-item">📍 Domain: ${escapeHtml(cookie.domain)}</span>
          <span class="meta-item">📁 Path: ${escapeHtml(cookie.path)}</span>
          <span class="meta-item">${cookie.secure ? '🔒 Secure' : '🔓 Not Secure'}</span>
          <span class="meta-item">${cookie.httpOnly ? '🚫 HttpOnly' : '✅ Accessible'}</span>
        </div>
      </div>
    `;
  }).join('');

  // Add event listeners for edit and delete buttons
  attachButtonListeners();
  attachImageHoverListeners();
}

async function deleteCookie(name, domain, path) {
  if (!confirm(`Delete cookie "${name}"?`)) return;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    await chrome.cookies.remove({
      url: tab.url,
      name: name
    });
    loadCookies();
  } catch (error) {
    alert('Error deleting cookie: ' + error.message);
  }
}

async function clearAllCookies() {
  if (!confirm('Clear ALL cookies for this site? This cannot be undone.')) return;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const cookies = await chrome.cookies.getAll({ url: tab.url });

    for (const cookie of cookies) {
      await chrome.cookies.remove({
        url: tab.url,
        name: cookie.name
      });
    }

    loadCookies();
  } catch (error) {
    alert('Error clearing cookies: ' + error.message);
  }
}

function editCookie(name) {
  const cookie = currentStorageData.cookies.find(c => c.name === name);
  if (!cookie) return;

  currentEditItem = { type: 'cookie', data: cookie };
  openModal(cookie.name, cookie.value);
}

// ===========================
// Local Storage Management
// ===========================
async function loadLocalStorage() {
  const container = document.getElementById('localStorageContainer');
  container.innerHTML = '<p class="loading">Loading localStorage...</p>';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const items = [];
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          items.push({
            key: key,
            value: localStorage.getItem(key)
          });
        }
        return items;
      }
    });

    const items = results[0].result;
    currentStorageData.localStorage = items;
    displayLocalStorage(items);
  } catch (error) {
    container.innerHTML = `<p class="empty-state">Error loading localStorage: ${error.message}</p>`;
  }
}

function displayLocalStorage(items) {
  const container = document.getElementById('localStorageContainer');

  if (!items || items.length === 0) {
    container.innerHTML = '<p class="empty-state">No localStorage items found.</p>';
    return;
  }

  container.innerHTML = items.map((item, index) => {
    const isBearer = item.key.toLowerCase().includes('token') ||
      item.key.toLowerCase().includes('bearer') ||
      (item.value && item.value.toLowerCase().includes('bearer'));
    const isImg = isImageValue(item.value);
    const imgAttr = isImg
      ? `data-img-src="${encodeURIComponent(item.value)}" data-img-source="Local Storage: ${escapeHtml(item.key)}"`
      : '';

    return `
      <div class="storage-item ${isBearer ? 'bearer-token' : ''}" data-type="localStorage" data-index="${index}">
        <div class="item-header">
          <span class="item-key">
            ${escapeHtml(item.key)}
            ${isBearer ? '<span class="bearer-badge">🔑 TOKEN</span>' : ''}
            ${isImg ? '<span class="img-badge">🖼️ IMAGE</span>' : ''}
          </span>
          <div class="item-actions">
            <button class="btn btn-warning btn-small btn-edit" data-type="localStorage" data-index="${index}">✏️ Edit</button>
            <button class="btn btn-danger btn-small btn-delete" data-type="localStorage" data-index="${index}">🗑️</button>
          </div>
        </div>
        <div class="item-value${isImg ? ' has-image' : ''}" ${imgAttr}
          title="${isImg ? 'Click to preview image' : ''}">${escapeHtml(item.value)}</div>
      </div>
    `;
  }).join('');

  attachButtonListeners();
  attachImageHoverListeners();
}

async function deleteLocalStorage(key) {
  if (!confirm(`Delete localStorage item "${key}"?`)) return;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (key) => {
        localStorage.removeItem(key);
      },
      args: [key]
    });

    loadLocalStorage();
  } catch (error) {
    alert('Error deleting localStorage item: ' + error.message);
  }
}

async function clearAllLocalStorage() {
  if (!confirm('Clear ALL localStorage? This cannot be undone.')) return;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        localStorage.clear();
      }
    });

    loadLocalStorage();
  } catch (error) {
    alert('Error clearing localStorage: ' + error.message);
  }
}

function editLocalStorage(key) {
  const item = currentStorageData.localStorage.find(i => i.key === key);
  if (!item) return;

  currentEditItem = { type: 'localStorage', data: item };
  openModal(item.key, item.value);
}

// ===========================
// Session Storage Management
// ===========================
async function loadSessionStorage() {
  const container = document.getElementById('sessionStorageContainer');
  container.innerHTML = '<p class="loading">Loading sessionStorage...</p>';

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const items = [];
        for (let i = 0; i < sessionStorage.length; i++) {
          const key = sessionStorage.key(i);
          items.push({
            key: key,
            value: sessionStorage.getItem(key)
          });
        }
        return items;
      }
    });

    const items = results[0].result;
    currentStorageData.sessionStorage = items;
    displaySessionStorage(items);
  } catch (error) {
    container.innerHTML = `<p class="empty-state">Error loading sessionStorage: ${error.message}</p>`;
  }
}

function displaySessionStorage(items) {
  const container = document.getElementById('sessionStorageContainer');

  if (!items || items.length === 0) {
    container.innerHTML = '<p class="empty-state">No sessionStorage items found.</p>';
    return;
  }

  container.innerHTML = items.map((item, index) => {
    const isBearer = item.key.toLowerCase().includes('token') ||
      item.key.toLowerCase().includes('bearer') ||
      (item.value && item.value.toLowerCase().includes('bearer'));
    const isImg = isImageValue(item.value);
    const imgAttr = isImg
      ? `data-img-src="${encodeURIComponent(item.value)}" data-img-source="Session Storage: ${escapeHtml(item.key)}"`
      : '';

    return `
      <div class="storage-item ${isBearer ? 'bearer-token' : ''}" data-type="sessionStorage" data-index="${index}">
        <div class="item-header">
          <span class="item-key">
            ${escapeHtml(item.key)}
            ${isBearer ? '<span class="bearer-badge">🔑 TOKEN</span>' : ''}
            ${isImg ? '<span class="img-badge">🖼️ IMAGE</span>' : ''}
          </span>
          <div class="item-actions">
            <button class="btn btn-warning btn-small btn-edit" data-type="sessionStorage" data-index="${index}">✏️ Edit</button>
            <button class="btn btn-danger btn-small btn-delete" data-type="sessionStorage" data-index="${index}">🗑️</button>
          </div>
        </div>
        <div class="item-value${isImg ? ' has-image' : ''}" ${imgAttr}
          title="${isImg ? 'Click to preview image' : ''}">${escapeHtml(item.value)}</div>
      </div>
    `;
  }).join('');

  attachButtonListeners();
  attachImageHoverListeners();
}

async function deleteSessionStorage(key) {
  if (!confirm(`Delete sessionStorage item "${key}"?`)) return;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (key) => {
        sessionStorage.removeItem(key);
      },
      args: [key]
    });

    loadSessionStorage();
  } catch (error) {
    alert('Error deleting sessionStorage item: ' + error.message);
  }
}

async function clearAllSessionStorage() {
  if (!confirm('Clear ALL sessionStorage? This cannot be undone.')) return;

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        sessionStorage.clear();
      }
    });

    loadSessionStorage();
  } catch (error) {
    alert('Error clearing sessionStorage: ' + error.message);
  }
}

function editSessionStorage(key) {
  const item = currentStorageData.sessionStorage.find(i => i.key === key);
  if (!item) return;

  currentEditItem = { type: 'sessionStorage', data: item };
  openModal(item.key, item.value);
}

// ===========================
// Modal Management
// ===========================
function initializeModal() {
  document.getElementById('closeModal').addEventListener('click', closeModal);
  document.getElementById('cancelEdit').addEventListener('click', closeModal);
  document.getElementById('saveEdit').addEventListener('click', saveEdit);

  // Close modal on background click
  document.getElementById('editModal').addEventListener('click', (e) => {
    if (e.target.id === 'editModal') {
      closeModal();
    }
  });
}

function openModal(key, value) {
  document.getElementById('editKey').value = key;
  document.getElementById('editValue').value = value;
  document.getElementById('editModal').classList.add('active');
}

function closeModal() {
  document.getElementById('editModal').classList.remove('active');
  currentEditItem = null;
}

async function saveEdit() {
  if (!currentEditItem) return;

  const newValue = document.getElementById('editValue').value;

  try {
    if (currentEditItem.type === 'cookie') {
      const cookie = currentEditItem.data;
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      await chrome.cookies.set({
        url: tab.url,
        name: cookie.name,
        value: newValue,
        domain: cookie.domain,
        path: cookie.path,
        secure: cookie.secure,
        httpOnly: cookie.httpOnly,
        sameSite: cookie.sameSite,
        expirationDate: cookie.expirationDate
      });

      loadCookies();
    } else if (currentEditItem.type === 'localStorage') {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (key, value) => {
          localStorage.setItem(key, value);
        },
        args: [currentEditItem.data.key, newValue]
      });

      loadLocalStorage();
    } else if (currentEditItem.type === 'sessionStorage') {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: (key, value) => {
          sessionStorage.setItem(key, value);
        },
        args: [currentEditItem.data.key, newValue]
      });

      loadSessionStorage();
    }

    closeModal();
  } catch (error) {
    alert('Error saving: ' + error.message);
  }
}

// ===========================
// Utility Functions
// ===========================
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Event delegation for edit and delete buttons
function attachButtonListeners() {
  // Remove old listeners if any
  const containers = document.querySelectorAll('.storage-container');

  containers.forEach(container => {
    // Use event delegation
    container.addEventListener('click', handleButtonClick);
  });
}

function handleButtonClick(e) {
  const button = e.target.closest('button');
  if (!button) return;

  const type = button.dataset.type;
  const index = parseInt(button.dataset.index);

  if (button.classList.contains('btn-edit')) {
    // Handle edit
    if (type === 'cookie') {
      const cookie = currentStorageData.cookies[index];
      if (cookie) editCookie(cookie.name);
    } else if (type === 'localStorage') {
      const item = currentStorageData.localStorage[index];
      if (item) editLocalStorage(item.key);
    } else if (type === 'sessionStorage') {
      const item = currentStorageData.sessionStorage[index];
      if (item) editSessionStorage(item.key);
    }
  } else if (button.classList.contains('btn-delete')) {
    // Handle delete
    if (type === 'cookie') {
      const cookie = currentStorageData.cookies[index];
      if (cookie) deleteCookie(cookie.name, cookie.domain, cookie.path);
    } else if (type === 'localStorage') {
      const item = currentStorageData.localStorage[index];
      if (item) deleteLocalStorage(item.key);
    } else if (type === 'sessionStorage') {
      const item = currentStorageData.sessionStorage[index];
      if (item) deleteSessionStorage(item.key);
    }
  }
}

// ===========================
// Inspect Element Functionality
// ===========================
let isInspecting = false;

async function startInspecting() {
  if (isInspecting) return; // Already inspecting

  try {
    // Check if chrome.tabs is available
    if (!chrome || !chrome.tabs) {
      console.warn('Chrome tabs API not available');
      alert('Error: Extension APIs not available. Please reload the extension.');
      return;
    }

    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || tabs.length === 0) {
      alert('No active tab found');
      return;
    }

    const tab = tabs[0];
    const url = tab.url || '';

    // Guard against browser-restricted pages where script injection is prohibited
    if (url.startsWith('chrome://') || url.startsWith('chrome-extension://') || url.startsWith('about:') || url.startsWith('edge://') || url.startsWith('https://chromewebstore.google.com/')) {
      alert('Inspection is not allowed on this browser system page.');
      return;
    }

    // Inject inspect mode into the page
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: enableInspectMode,
    });

    // Update UI
    const boxModelDisplay = document.getElementById('boxModelDisplay');
    if (boxModelDisplay) {
      boxModelDisplay.style.display = 'block';
    }

    isInspecting = true;

    // Listen for messages from content script
    // Remove first to prevent duplicate listeners if startInspecting is called multiple times
    chrome.runtime.onMessage.removeListener(handleInspectMessage);
    chrome.runtime.onMessage.addListener(handleInspectMessage);
  } catch (error) {
    console.warn('Error starting inspect mode:', error);
    alert('Error starting inspect mode: ' + error.message);
  }
}

async function stopInspecting() {
  if (!isInspecting) return; // Not inspecting

  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs.length > 0) {
      const tab = tabs[0];

      // Remove inspect mode from the page
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: disableInspectMode
      });
    }

    // Update UI
    const boxModelDisplay = document.getElementById('boxModelDisplay');
    if (boxModelDisplay) {
      boxModelDisplay.style.display = 'none';
    }

    isInspecting = false;

    // Remove message listener
    chrome.runtime.onMessage.removeListener(handleInspectMessage);
  } catch (error) {
    console.error('Error stopping inspect mode:', error);
  }
}

function handleInspectMessage(message, sender, sendResponse) {
  if (message.action === 'updateBoxModel' && isInspecting) {
    updateBoxModelDisplay(message.data);
  } else if (message.action === 'stopInspection') {
    // User clicked on the page, stop inspection
    stopInspecting();
    // Switch back to cookies tab
    switchTab('cookies');
  }
}

function updateBoxModelDisplay(data) {
  // Update margin values
  document.getElementById('margin-top').textContent = data.margin.top;
  document.getElementById('margin-right').textContent = data.margin.right;
  document.getElementById('margin-bottom').textContent = data.margin.bottom;
  document.getElementById('margin-left').textContent = data.margin.left;

  // Update border values
  document.getElementById('border-top').textContent = data.border.top;
  document.getElementById('border-right').textContent = data.border.right;
  document.getElementById('border-bottom').textContent = data.border.bottom;
  document.getElementById('border-left').textContent = data.border.left;

  // Update padding values
  document.getElementById('padding-top').textContent = data.padding.top;
  document.getElementById('padding-right').textContent = data.padding.right;
  document.getElementById('padding-bottom').textContent = data.padding.bottom;
  document.getElementById('padding-left').textContent = data.padding.left;

  // Update content size
  document.getElementById('content-size').textContent = `${data.content.width} × ${data.content.height}`;

  // Update element info
  document.getElementById('element-tag').textContent = data.element.tag;
  document.getElementById('element-class').textContent = data.element.class || '-';
  document.getElementById('element-id').textContent = data.element.id || '-';
}

// Function to be injected into the page
function enableInspectMode() {
  if (window.__inspectModeEnabled) return;
  window.__inspectModeEnabled = true;

  // Create overlay elements for box model visualization
  const overlay = document.createElement('div');
  overlay.id = '__storage-inspector-overlay';
  overlay.style.cssText = `
    position: absolute;
    pointer-events: none;
    z-index: 2147483647;
    top: 0;
    left: 0;
  `;

  const marginBox = document.createElement('div');
  marginBox.id = '__inspector-margin';
  marginBox.style.cssText = `
    position: absolute;
    background: rgba(246, 178, 107, 0.2);
    border: 1px solid rgba(246, 178, 107, 0.7);
    pointer-events: none;
  `;

  const borderBox = document.createElement('div');
  borderBox.id = '__inspector-border';
  borderBox.style.cssText = `
    position: absolute;
    background: rgba(255, 229, 100, 0.2);
    border: 1px solid rgba(255, 229, 100, 0.7);
    pointer-events: none;
  `;

  const paddingBox = document.createElement('div');
  paddingBox.id = '__inspector-padding';
  paddingBox.style.cssText = `
    position: absolute;
    background: rgba(147, 196, 125, 0.2);
    border: 1px solid rgba(147, 196, 125, 0.7);
    pointer-events: none;
  `;

  const contentBox = document.createElement('div');
  contentBox.id = '__inspector-content';
  contentBox.style.cssText = `
    position: absolute;
    background: rgba(111, 168, 220, 0.2);
    border: 1px solid rgba(111, 168, 220, 0.7);
    pointer-events: none;
  `;

  // Create label elements for displaying values
  const createLabel = (id, color) => {
    const label = document.createElement('div');
    label.id = id;
    label.style.cssText = `
      position: absolute;
      background: ${color};
      color: white;
      font-size: 10px;
      font-weight: bold;
      padding: 2px 4px;
      border-radius: 2px;
      font-family: Arial, sans-serif;
      pointer-events: none;
      white-space: nowrap;
      text-shadow: 0 1px 2px rgba(0,0,0,0.3);
    `;
    return label;
  };

  // Margin labels
  const marginTop = createLabel('__inspector-margin-top', '#e67e22');
  const marginRight = createLabel('__inspector-margin-right', '#e67e22');
  const marginBottom = createLabel('__inspector-margin-bottom', '#e67e22');
  const marginLeft = createLabel('__inspector-margin-left', '#e67e22');

  // Border labels
  const borderTop = createLabel('__inspector-border-top', '#f39c12');
  const borderRight = createLabel('__inspector-border-right', '#f39c12');
  const borderBottom = createLabel('__inspector-border-bottom', '#f39c12');
  const borderLeft = createLabel('__inspector-border-left', '#f39c12');

  // Padding labels
  const paddingTop = createLabel('__inspector-padding-top', '#27ae60');
  const paddingRight = createLabel('__inspector-padding-right', '#27ae60');
  const paddingBottom = createLabel('__inspector-padding-bottom', '#27ae60');
  const paddingLeft = createLabel('__inspector-padding-left', '#27ae60');

  overlay.appendChild(marginBox);
  overlay.appendChild(borderBox);
  overlay.appendChild(paddingBox);
  overlay.appendChild(contentBox);

  // Append all labels
  overlay.appendChild(marginTop);
  overlay.appendChild(marginRight);
  overlay.appendChild(marginBottom);
  overlay.appendChild(marginLeft);
  overlay.appendChild(borderTop);
  overlay.appendChild(borderRight);
  overlay.appendChild(borderBottom);
  overlay.appendChild(borderLeft);
  overlay.appendChild(paddingTop);
  overlay.appendChild(paddingRight);
  overlay.appendChild(paddingBottom);
  overlay.appendChild(paddingLeft);

  document.body.appendChild(overlay);

  // Click handler to stop inspection
  window.__inspectClick = function (e) {
    e.preventDefault();
    e.stopPropagation();

    // Send message to stop inspection
    chrome.runtime.sendMessage({ action: 'stopInspection' });

    // Clean up immediately
    if (window.__inspectModeEnabled) {
      const overlay = document.getElementById('__storage-inspector-overlay');
      if (overlay) overlay.remove();

      document.removeEventListener('mousemove', window.__inspectMouseMove);
      document.removeEventListener('click', window.__inspectClick, true);

      window.__inspectModeEnabled = false;
      window.__inspectMouseMove = null;
      window.__inspectClick = null;
    }
  };

  // Mouse move handler
  window.__inspectMouseMove = function (e) {
    const element = document.elementFromPoint(e.clientX, e.clientY);
    if (!element || element.id?.startsWith('__inspector') || element.id === '__storage-inspector-overlay') return;

    const rect = element.getBoundingClientRect();
    const computed = window.getComputedStyle(element);

    // Get box model values
    const margin = {
      top: computed.marginTop,
      right: computed.marginRight,
      bottom: computed.marginBottom,
      left: computed.marginLeft
    };

    const border = {
      top: computed.borderTopWidth,
      right: computed.borderRightWidth,
      bottom: computed.borderBottomWidth,
      left: computed.borderLeftWidth
    };

    const padding = {
      top: computed.paddingTop,
      right: computed.paddingRight,
      bottom: computed.paddingBottom,
      left: computed.paddingLeft
    };

    // Parse values to numbers
    const parseValue = (val) => parseFloat(val) || 0;

    const mt = parseValue(margin.top);
    const mr = parseValue(margin.right);
    const mb = parseValue(margin.bottom);
    const ml = parseValue(margin.left);

    const bt = parseValue(border.top);
    const br = parseValue(border.right);
    const bb = parseValue(border.bottom);
    const bl = parseValue(border.left);

    const pt = parseValue(padding.top);
    const pr = parseValue(padding.right);
    const pb = parseValue(padding.bottom);
    const pl = parseValue(padding.left);

    // Position boxes
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    // Get label elements
    const marginTopLabel = document.getElementById('__inspector-margin-top');
    const marginRightLabel = document.getElementById('__inspector-margin-right');
    const marginBottomLabel = document.getElementById('__inspector-margin-bottom');
    const marginLeftLabel = document.getElementById('__inspector-margin-left');

    const borderTopLabel = document.getElementById('__inspector-border-top');
    const borderRightLabel = document.getElementById('__inspector-border-right');
    const borderBottomLabel = document.getElementById('__inspector-border-bottom');
    const borderLeftLabel = document.getElementById('__inspector-border-left');

    const paddingTopLabel = document.getElementById('__inspector-padding-top');
    const paddingRightLabel = document.getElementById('__inspector-padding-right');
    const paddingBottomLabel = document.getElementById('__inspector-padding-bottom');
    const paddingLeftLabel = document.getElementById('__inspector-padding-left');

    // Margin box
    marginBox.style.left = (rect.left + scrollX - ml) + 'px';
    marginBox.style.top = (rect.top + scrollY - mt) + 'px';
    marginBox.style.width = (rect.width + ml + mr) + 'px';
    marginBox.style.height = (rect.height + mt + mb) + 'px';

    // Border box
    borderBox.style.left = (rect.left + scrollX) + 'px';
    borderBox.style.top = (rect.top + scrollY) + 'px';
    borderBox.style.width = rect.width + 'px';
    borderBox.style.height = rect.height + 'px';

    // Padding box
    paddingBox.style.left = (rect.left + scrollX + bl) + 'px';
    paddingBox.style.top = (rect.top + scrollY + bt) + 'px';
    paddingBox.style.width = (rect.width - bl - br) + 'px';
    paddingBox.style.height = (rect.height - bt - bb) + 'px';

    // Content box
    contentBox.style.left = (rect.left + scrollX + bl + pl) + 'px';
    contentBox.style.top = (rect.top + scrollY + bt + pt) + 'px';
    contentBox.style.width = (rect.width - bl - br - pl - pr) + 'px';
    contentBox.style.height = (rect.height - bt - bb - pt - pb) + 'px';

    // Position and update margin labels (only show if value > 0)
    if (mt > 0) {
      marginTopLabel.textContent = Math.round(mt) + 'px';
      marginTopLabel.style.left = (rect.left + scrollX + rect.width / 2 - 10) + 'px';
      marginTopLabel.style.top = (rect.top + scrollY - mt / 2 - 8) + 'px';
      marginTopLabel.style.display = 'block';
    } else {
      marginTopLabel.style.display = 'none';
    }

    if (mr > 0) {
      marginRightLabel.textContent = Math.round(mr) + 'px';
      marginRightLabel.style.left = (rect.left + scrollX + rect.width + mr / 2 - 10) + 'px';
      marginRightLabel.style.top = (rect.top + scrollY + rect.height / 2 - 8) + 'px';
      marginRightLabel.style.display = 'block';
    } else {
      marginRightLabel.style.display = 'none';
    }

    if (mb > 0) {
      marginBottomLabel.textContent = Math.round(mb) + 'px';
      marginBottomLabel.style.left = (rect.left + scrollX + rect.width / 2 - 10) + 'px';
      marginBottomLabel.style.top = (rect.top + scrollY + rect.height + mb / 2 - 8) + 'px';
      marginBottomLabel.style.display = 'block';
    } else {
      marginBottomLabel.style.display = 'none';
    }

    if (ml > 0) {
      marginLeftLabel.textContent = Math.round(ml) + 'px';
      marginLeftLabel.style.left = (rect.left + scrollX - ml / 2 - 10) + 'px';
      marginLeftLabel.style.top = (rect.top + scrollY + rect.height / 2 - 8) + 'px';
      marginLeftLabel.style.display = 'block';
    } else {
      marginLeftLabel.style.display = 'none';
    }

    // Position and update border labels
    if (bt > 0) {
      borderTopLabel.textContent = Math.round(bt) + 'px';
      borderTopLabel.style.left = (rect.left + scrollX + rect.width / 2 - 10) + 'px';
      borderTopLabel.style.top = (rect.top + scrollY + bt / 2 - 8) + 'px';
      borderTopLabel.style.display = 'block';
    } else {
      borderTopLabel.style.display = 'none';
    }

    if (br > 0) {
      borderRightLabel.textContent = Math.round(br) + 'px';
      borderRightLabel.style.left = (rect.left + scrollX + rect.width - br / 2 - 10) + 'px';
      borderRightLabel.style.top = (rect.top + scrollY + rect.height / 2 - 8) + 'px';
      borderRightLabel.style.display = 'block';
    } else {
      borderRightLabel.style.display = 'none';
    }

    if (bb > 0) {
      borderBottomLabel.textContent = Math.round(bb) + 'px';
      borderBottomLabel.style.left = (rect.left + scrollX + rect.width / 2 - 10) + 'px';
      borderBottomLabel.style.top = (rect.top + scrollY + rect.height - bb / 2 - 8) + 'px';
      borderBottomLabel.style.display = 'block';
    } else {
      borderBottomLabel.style.display = 'none';
    }

    if (bl > 0) {
      borderLeftLabel.textContent = Math.round(bl) + 'px';
      borderLeftLabel.style.left = (rect.left + scrollX + bl / 2 - 10) + 'px';
      borderLeftLabel.style.top = (rect.top + scrollY + rect.height / 2 - 8) + 'px';
      borderLeftLabel.style.display = 'block';
    } else {
      borderLeftLabel.style.display = 'none';
    }

    // Position and update padding labels
    if (pt > 0) {
      paddingTopLabel.textContent = Math.round(pt) + 'px';
      paddingTopLabel.style.left = (rect.left + scrollX + bl + (rect.width - bl - br) / 2 - 10) + 'px';
      paddingTopLabel.style.top = (rect.top + scrollY + bt + pt / 2 - 8) + 'px';
      paddingTopLabel.style.display = 'block';
    } else {
      paddingTopLabel.style.display = 'none';
    }

    if (pr > 0) {
      paddingRightLabel.textContent = Math.round(pr) + 'px';
      paddingRightLabel.style.left = (rect.left + scrollX + rect.width - br - pr / 2 - 10) + 'px';
      paddingRightLabel.style.top = (rect.top + scrollY + bt + (rect.height - bt - bb) / 2 - 8) + 'px';
      paddingRightLabel.style.display = 'block';
    } else {
      paddingRightLabel.style.display = 'none';
    }

    if (pb > 0) {
      paddingBottomLabel.textContent = Math.round(pb) + 'px';
      paddingBottomLabel.style.left = (rect.left + scrollX + bl + (rect.width - bl - br) / 2 - 10) + 'px';
      paddingBottomLabel.style.top = (rect.top + scrollY + rect.height - bb - pb / 2 - 8) + 'px';
      paddingBottomLabel.style.display = 'block';
    } else {
      paddingBottomLabel.style.display = 'none';
    }

    if (pl > 0) {
      paddingLeftLabel.textContent = Math.round(pl) + 'px';
      paddingLeftLabel.style.left = (rect.left + scrollX + bl + pl / 2 - 10) + 'px';
      paddingLeftLabel.style.top = (rect.top + scrollY + bt + (rect.height - bt - bb) / 2 - 8) + 'px';
      paddingLeftLabel.style.display = 'block';
    } else {
      paddingLeftLabel.style.display = 'none';
    }

    // Send data to popup
    chrome.runtime.sendMessage({
      action: 'updateBoxModel',
      data: {
        margin: margin,
        border: border,
        padding: padding,
        content: {
          width: Math.round(rect.width - bl - br - pl - pr) + 'px',
          height: Math.round(rect.height - bt - bb - pt - pb) + 'px'
        },
        element: {
          tag: element.tagName.toLowerCase(),
          class: element.className,
          id: element.id
        }
      }
    });
  };

  document.addEventListener('mousemove', window.__inspectMouseMove);
  // Use capture phase to catch click before other handlers
  document.addEventListener('click', window.__inspectClick, true);
}

// Function to be injected to disable inspect mode
function disableInspectMode() {
  if (!window.__inspectModeEnabled) return;
  window.__inspectModeEnabled = false;

  const overlay = document.getElementById('__storage-inspector-overlay');
  if (overlay) {
    overlay.remove();
  }

  if (window.__inspectMouseMove) {
    document.removeEventListener('mousemove', window.__inspectMouseMove);
    window.__inspectMouseMove = null;
  }

  if (window.__inspectClick) {
    document.removeEventListener('click', window.__inspectClick, true);
    window.__inspectClick = null;
  }
}

// ===========================
// Image Inspect Tool
// (works exactly like Inspect — closes popup, runs on the page)
// ===========================
let isImageInspecting = false;

async function startImageInspecting() {
  if (isImageInspecting) return;
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tabs || tabs.length === 0) return;

    const tab = tabs[0];
    const url = tab.url || '';

    // Guard against browser-restricted pages where script injection is prohibited
    if (url.startsWith('chrome://') || url.startsWith('chrome-extension://') || url.startsWith('about:') || url.startsWith('edge://') || url.startsWith('https://chromewebstore.google.com/')) {
      alert('Image preview is not allowed on this browser system page.');
      return;
    }

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: enableImageInspectMode
    });
    isImageInspecting = true;
    chrome.runtime.onMessage.removeListener(handleImageInspectMessage);
    chrome.runtime.onMessage.addListener(handleImageInspectMessage);
  } catch (err) {
    console.warn('Error starting image inspect mode:', err);
  }
}

async function stopImageInspecting() {
  if (!isImageInspecting) return;
  isImageInspecting = false;
  chrome.runtime.onMessage.removeListener(handleImageInspectMessage);
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs.length > 0) {
      await chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        func: disableImageInspectMode
      });
    }
  } catch (e) {}
}

function handleImageInspectMessage(message) {
  if (message.action === 'stopImageInspection') {
    stopImageInspecting();
  }
}

// ─── Injected into the page: enables image hover overlay ───────────────────
function enableImageInspectMode() {
  if (window.__imageInspectModeEnabled) return;
  window.__imageInspectModeEnabled = true;

  // ── Floating info panel ──────────────────────────────────────────────────
  const panel = document.createElement('div');
  panel.id = '__img-inspect-panel';
  panel.style.cssText = [
    'position:fixed',
    'z-index:2147483647',
    'background:rgba(10,10,20,0.94)',
    'border:1.5px solid rgba(99,102,241,0.7)',
    'border-radius:14px',
    'padding:14px 16px',
    'max-width:330px',
    'min-width:220px',
    'box-shadow:0 12px 40px rgba(0,0,0,0.6),0 0 0 1px rgba(99,102,241,0.15)',
    'display:none',
    'pointer-events:none',
    'font-family:-apple-system,BlinkMacSystemFont,\'Segoe UI\',sans-serif',
    'backdrop-filter:blur(12px)',
    '-webkit-backdrop-filter:blur(12px)'
  ].join(';');
  document.body.appendChild(panel);

  // ── Blue highlight ring around hovered image ─────────────────────────────
  const ring = document.createElement('div');
  ring.id = '__img-inspect-ring';
  ring.style.cssText = [
    'position:fixed',
    'z-index:2147483646',
    'border:2.5px solid rgba(99,102,241,0.95)',
    'border-radius:4px',
    'pointer-events:none',
    'display:none',
    'box-shadow:0 0 0 3px rgba(99,102,241,0.25)'
  ].join(';');
  document.body.appendChild(ring);

  let currentImg = null;

  function fmtBytes(b) {
    if (!b || isNaN(b)) return '—';
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(2) + ' MB';
  }

  function position(x, y) {
    const pw = panel.offsetWidth || 330;
    const ph = panel.offsetHeight || 180;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 18;
    let left = x + gap;
    let top  = y + gap;
    if (left + pw > vw - 8) left = x - pw - gap;
    if (top  + ph > vh - 8) top  = y - ph - gap;
    if (left < 8) left = 8;
    if (top  < 8) top  = 8;
    panel.style.left = left + 'px';
    panel.style.top  = top  + 'px';
  }

  function showPanel(img, x, y) {
    const rect = img.getBoundingClientRect();
    const natW = img.naturalWidth;
    const natH = img.naturalHeight;
    const dispW = Math.round(rect.width);
    const dispH = Math.round(rect.height);
    const src = img.src || img.currentSrc || '';
    const srcShort = src.length > 55 ? src.slice(0, 52) + '\u2026' : src;
    const altText = img.alt ? img.alt : '<em style="color:#64748b">none</em>';
    const isB64 = src.startsWith('data:image');
    const mimeMatch = src.match(/^data:(image\/[\w+.-]+)/) || src.match(/\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)/i);
    const fileType = isB64
      ? (mimeMatch ? mimeMatch[1].replace('image/', '').toUpperCase() : 'Unknown')
      : (mimeMatch ? mimeMatch[1].toUpperCase().replace('JPE','JPEG').replace('JPG','JPEG') : '—');
    const b64Size = isB64 ? fmtBytes(Math.floor((src.length - src.indexOf(',') - 1) * 0.75)) : null;

    panel.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.08)">
        <img src="${src}" alt="" style="width:48px;height:48px;object-fit:contain;border-radius:8px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);padding:3px;flex-shrink:0" />
        <div style="overflow:hidden;flex:1">
          <div style="color:#a5b4fc;font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:3px">\uD83D\uDDBC\uFE0F Image Inspector</div>
          <div style="color:#cbd5e1;font-size:10.5px;font-weight:500;word-break:break-all;line-height:1.4">${srcShort}</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
        <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:8px 10px">
          <div style="color:#64748b;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:2px">\uD83D\uDCCF Natural</div>
          <div style="color:#f1f5f9;font-size:12px;font-weight:600">${natW > 0 ? natW + ' \xD7 ' + natH : '\u2014'} px</div>
        </div>
        <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:8px 10px">
          <div style="color:#64748b;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:2px">\uD83D\uDCCF Displayed</div>
          <div style="color:#f1f5f9;font-size:12px;font-weight:600">${dispW} \xD7 ${dispH} px</div>
        </div>
        <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:8px 10px">
          <div style="color:#64748b;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:2px">\uD83D\uDDC2\uFE0F Type</div>
          <div style="color:#f1f5f9;font-size:12px;font-weight:600">${fileType}</div>
        </div>
        <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:8px 10px" id="__img-size-cell">
          <div style="color:#64748b;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:2px">\uD83D\uDCE6 Size</div>
          <div style="color:#f1f5f9;font-size:12px;font-weight:600" id="__img-size-val">${b64Size || '\u2026'}</div>
        </div>
      </div>
      <div style="background:rgba(255,255,255,0.05);border-radius:8px;padding:8px 10px;margin-top:7px">
        <div style="color:#64748b;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-bottom:2px">\uD83D\uDCAC Alt</div>
        <div style="color:#f1f5f9;font-size:11px;font-weight:500">${altText}</div>
      </div>
      <div style="margin-top:9px;font-size:9.5px;color:#475569;text-align:center">Click anywhere to disable image tool</div>
    `;

    // Try to get file size for URL images
    if (!isB64 && src) {
      fetch(src, { method: 'HEAD', cache: 'force-cache' })
        .then(r => {
          const cl = r.headers.get('content-length');
          const el = document.getElementById('__img-size-val');
          if (cl && el) el.textContent = fmtBytes(parseInt(cl));
        })
        .catch(() => {
          const el = document.getElementById('__img-size-val');
          if (el) el.textContent = '—';
        });
    }

    // Highlight ring
    ring.style.left   = rect.left + 'px';
    ring.style.top    = rect.top  + 'px';
    ring.style.width  = rect.width  + 'px';
    ring.style.height = rect.height + 'px';
    ring.style.display = 'block';
    panel.style.display = 'block';
    position(x, y);
  }

  function hidePanel() {
    panel.style.display = 'none';
    ring.style.display  = 'none';
    currentImg = null;
  }

  window.__imageInspectMove = function(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const img = el && (el.tagName === 'IMG' ? el : el.closest('img'));
    if (img && img !== currentImg) {
      currentImg = img;
      showPanel(img, e.clientX, e.clientY);
    } else if (img === currentImg && img) {
      position(e.clientX, e.clientY);
    } else if (!img) {
      hidePanel();
    }
  };

  window.__imageInspectClick = function(e) {
    // NOTE: disableImageInspectMode() is NOT in page scope — do inline cleanup.
    // Also: do NOT preventDefault so normal page interactions still work after disabling.
    window.__imageInspectModeEnabled = false;

    const panel = document.getElementById('__img-inspect-panel');
    if (panel) panel.remove();
    const ring = document.getElementById('__img-inspect-ring');
    if (ring) ring.remove();

    if (window.__imageInspectMove) {
      document.removeEventListener('mousemove', window.__imageInspectMove);
      window.__imageInspectMove = null;
    }

    // Remove self
    document.removeEventListener('click', window.__imageInspectClick, true);
    window.__imageInspectClick = null;

    // Notify background/popup that image inspection stopped
    chrome.runtime.sendMessage({ action: 'stopImageInspection' });
  };

  document.addEventListener('mousemove', window.__imageInspectMove);
  document.addEventListener('click',     window.__imageInspectClick, true);
}

// ─── Injected into the page: disables image hover overlay ──────────────────
function disableImageInspectMode() {
  if (!window.__imageInspectModeEnabled) return;
  window.__imageInspectModeEnabled = false;
  const panel = document.getElementById('__img-inspect-panel');
  if (panel) panel.remove();
  const ring = document.getElementById('__img-inspect-ring');
  if (ring) ring.remove();
  if (window.__imageInspectMove) {
    document.removeEventListener('mousemove', window.__imageInspectMove);
    window.__imageInspectMove = null;
  }
  if (window.__imageInspectClick) {
    document.removeEventListener('click', window.__imageInspectClick, true);
    window.__imageInspectClick = null;
  }
}

// ===========================
// Image Preview Feature
// (for storage value previews inside the popup)
// ===========================

/**
 * Detects whether a value string looks like an image.
 * Handles: base64 data URIs, plain base64 blobs, and URL-based images.
 */
function isImageValue(value) {
  if (!value || typeof value !== 'string') return false;
  const v = value.trim();

  // data URI
  if (/^data:image\//i.test(v)) return true;

  // URL ending in a known image extension
  if (/\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)(\?.*)?$/i.test(v)) return true;

  // HTTP URL with image extension anywhere in path
  if (/^https?:\/\/.+\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)/i.test(v)) return true;

  // Plain base64 blob — check for well-known image magic byte prefixes
  if (/^[A-Za-z0-9+/]{100,}={0,2}$/.test(v)) {
    const imgBase64Prefixes = [
      '/9j/',         // JPEG
      'iVBORw0KGgo',  // PNG
      'R0lGOD',       // GIF
      'UklGR',        // WEBP
      'PHN2Zy',       // SVG
      'Qk0',          // BMP
    ];
    return imgBase64Prefixes.some(p => v.startsWith(p));
  }

  return false;
}

/**
 * Returns a user-friendly image type label.
 */
function detectImageType(value) {
  const v = value.trim();

  if (/^data:image\/(\w+)/i.test(v)) {
    return RegExp.$1.toUpperCase();
  }

  if (v.startsWith('/9j/')) return 'JPEG';
  if (v.startsWith('iVBORw0KGgo')) return 'PNG';
  if (v.startsWith('R0lGOD')) return 'GIF';
  if (v.startsWith('UklGR')) return 'WEBP';
  if (v.startsWith('PHN2Zy')) return 'SVG';

  const ext = v.match(/\.(png|jpe?g|gif|webp|svg|bmp|ico|avif)(\?.*)?$/i);
  if (ext) {
    return ext[1].toUpperCase()
      .replace('JPE', 'JPEG')
      .replace('JPG', 'JPEG');
  }

  return 'Unknown';
}

/**
 * Returns the MIME type string for a value.
 */
function getMimeType(value) {
  const v = value.trim();

  if (/^data:(image\/[\w+.-]+)/i.test(v)) {
    return RegExp.$1.toLowerCase();
  }

  const typeMap = {
    'PNG': 'image/png',
    'JPEG': 'image/jpeg',
    'GIF': 'image/gif',
    'WEBP': 'image/webp',
    'SVG': 'image/svg+xml',
    'BMP': 'image/bmp',
    'ICO': 'image/x-icon',
    'AVIF': 'image/avif',
  };

  const t = detectImageType(value);
  return typeMap[t] || 'image/*';
}

/**
 * Converts a byte count to a human-readable size string.
 */
function getFileSizeLabel(bytes) {
  if (bytes === null || bytes === undefined || isNaN(bytes)) return '—';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

/**
 * Estimates byte size from a raw base64 string (no data-URI prefix).
 */
function base64ByteSize(b64) {
  const padding = (b64.match(/={1,2}$/) || [''])[0].length;
  return Math.floor((b64.length * 3) / 4) - padding;
}

/**
 * Converts a plain base64 string to a data URI using detected MIME type.
 */
function toDataUri(value) {
  const v = value.trim();
  if (/^data:image\//i.test(v)) return v;
  const mime = getMimeType(v);
  return `data:${mime};base64,${v}`;
}

/**
 * Opens the image preview modal for a given value and source label.
 */
function showImagePreview(value, sourceLabel) {
  const modal = document.getElementById('imagePreviewModal');
  const img = document.getElementById('previewImage');
  const loader = document.getElementById('previewLoader');
  const errorEl = document.getElementById('previewError');

  // Reset state
  img.classList.remove('loaded');
  img.src = '';
  loader.style.display = 'flex';
  errorEl.style.display = 'none';

  // Reset metadata fields
  document.getElementById('previewDimensions').textContent = '—';
  document.getElementById('previewSize').textContent = '—';
  document.getElementById('previewMime').textContent = '—';
  document.getElementById('previewType').textContent = '—';
  document.getElementById('previewSource').textContent = sourceLabel || '—';

  modal.classList.add('active');

  const imgType = detectImageType(value);
  const mimeType = getMimeType(value);
  document.getElementById('previewType').textContent = imgType;
  document.getElementById('previewMime').textContent = mimeType;

  // Estimate size from base64 if available
  const v = value.trim();
  const isDataUri = /^data:image\/.+;base64,/.test(v);
  const isRawBase64 = !isDataUri && /^[A-Za-z0-9+/]{100,}={0,2}$/.test(v);

  if (isDataUri) {
    const b64Part = v.split(',')[1] || '';
    document.getElementById('previewSize').textContent = getFileSizeLabel(base64ByteSize(b64Part));
  } else if (isRawBase64) {
    document.getElementById('previewSize').textContent = getFileSizeLabel(base64ByteSize(v));
  }

  // Resolve image src
  const isUrl = /^https?:\/\//i.test(v);
  const src = (isDataUri || isUrl) ? v : toDataUri(v);

  img.onload = function () {
    loader.style.display = 'none';
    errorEl.style.display = 'none';
    img.classList.add('loaded');
    document.getElementById('previewDimensions').textContent =
      `${img.naturalWidth} × ${img.naturalHeight} px`;
  };

  img.onerror = function () {
    loader.style.display = 'none';
    errorEl.style.display = 'flex';
    img.classList.remove('loaded');
  };

  img.src = src;
}

/**
 * Closes the image preview modal and resets the image src.
 */
function closeImagePreview() {
  const modal = document.getElementById('imagePreviewModal');
  modal.classList.remove('active');
  document.getElementById('previewImage').src = '';
}

/**
 * Wires up all image preview modal event listeners.
 * Called once on DOMContentLoaded.
 */
function initImagePreview() {
  document.getElementById('closeImagePreview').addEventListener('click', closeImagePreview);

  document.getElementById('imagePreviewModal').addEventListener('click', (e) => {
    if (e.target.id === 'imagePreviewModal') closeImagePreview();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = document.getElementById('imagePreviewModal');
      if (modal.classList.contains('active')) closeImagePreview();
    }
  });
}

/**
 * Attaches click-to-preview listeners on storage .item-value elements
 * that contain image data. Clicking the value opens the in-popup modal.
 */
function attachImageHoverListeners() {
  document.querySelectorAll('.item-value[data-img-src]').forEach(el => {
    if (el._imgListenerAttached) return;
    el._imgListenerAttached = true;
    el.addEventListener('click', function () {
      const raw = this.getAttribute('data-img-src');
      const source = this.getAttribute('data-img-source');
      if (raw) showImagePreview(decodeURIComponent(raw), source);
    });
  });
}
