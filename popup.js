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
  
  // Load initial data
  loadCookies();
});

// ===========================
// Tab Management
// ===========================
function initializeTabs() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tabName = btn.getAttribute('data-tab');
      switchTab(tabName);
    });
  });
}

function switchTab(tabName) {
  // Update buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
  
  // Update content
  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.remove('active');
  });
  document.getElementById(tabName).classList.add('active');
  
  currentTab = tabName;
  
  // Load data for the selected tab
  if (tabName === 'cookies') {
    loadCookies();
  } else if (tabName === 'localStorage') {
    loadLocalStorage();
  } else if (tabName === 'sessionStorage') {
    loadSessionStorage();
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
  
  container.innerHTML = cookies.map(cookie => {
    const isBearer = cookie.name.toLowerCase().includes('token') || 
                     cookie.name.toLowerCase().includes('bearer') ||
                     cookie.value.toLowerCase().startsWith('bearer');
    
    return `
      <div class="storage-item ${isBearer ? 'bearer-token' : ''}">
        <div class="item-header">
          <span class="item-key">
            ${escapeHtml(cookie.name)}
            ${isBearer ? '<span class="bearer-badge">🔑 TOKEN</span>' : ''}
          </span>
          <div class="item-actions">
            <button class="btn btn-warning btn-small" onclick="editCookie('${escapeHtml(cookie.name)}')">✏️ Edit</button>
            <button class="btn btn-danger btn-small" onclick="deleteCookie('${escapeHtml(cookie.name)}', '${escapeHtml(cookie.domain)}', '${escapeHtml(cookie.path)}')">🗑️</button>
          </div>
        </div>
        <div class="item-value">${escapeHtml(cookie.value)}</div>
        <div class="item-meta">
          <span class="meta-item">📍 Domain: ${escapeHtml(cookie.domain)}</span>
          <span class="meta-item">📁 Path: ${escapeHtml(cookie.path)}</span>
          <span class="meta-item">${cookie.secure ? '🔒 Secure' : '🔓 Not Secure'}</span>
          <span class="meta-item">${cookie.httpOnly ? '🚫 HttpOnly' : '✅ Accessible'}</span>
        </div>
      </div>
    `;
  }).join('');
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
  
  container.innerHTML = items.map(item => {
    const isBearer = item.key.toLowerCase().includes('token') || 
                     item.key.toLowerCase().includes('bearer') ||
                     (item.value && item.value.toLowerCase().includes('bearer'));
    
    return `
      <div class="storage-item ${isBearer ? 'bearer-token' : ''}">
        <div class="item-header">
          <span class="item-key">
            ${escapeHtml(item.key)}
            ${isBearer ? '<span class="bearer-badge">🔑 TOKEN</span>' : ''}
          </span>
          <div class="item-actions">
            <button class="btn btn-warning btn-small" onclick="editLocalStorage('${escapeHtml(item.key)}')">✏️ Edit</button>
            <button class="btn btn-danger btn-small" onclick="deleteLocalStorage('${escapeHtml(item.key)}')">🗑️</button>
          </div>
        </div>
        <div class="item-value">${escapeHtml(item.value)}</div>
      </div>
    `;
  }).join('');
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
  
  container.innerHTML = items.map(item => {
    const isBearer = item.key.toLowerCase().includes('token') || 
                     item.key.toLowerCase().includes('bearer') ||
                     (item.value && item.value.toLowerCase().includes('bearer'));
    
    return `
      <div class="storage-item ${isBearer ? 'bearer-token' : ''}">
        <div class="item-header">
          <span class="item-key">
            ${escapeHtml(item.key)}
            ${isBearer ? '<span class="bearer-badge">🔑 TOKEN</span>' : ''}
          </span>
          <div class="item-actions">
            <button class="btn btn-warning btn-small" onclick="editSessionStorage('${escapeHtml(item.key)}')">✏️ Edit</button>
            <button class="btn btn-danger btn-small" onclick="deleteSessionStorage('${escapeHtml(item.key)}')">🗑️</button>
          </div>
        </div>
        <div class="item-value">${escapeHtml(item.value)}</div>
      </div>
    `;
  }).join('');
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

// Make functions globally accessible for onclick handlers
window.editCookie = editCookie;
window.deleteCookie = deleteCookie;
window.editLocalStorage = editLocalStorage;
window.deleteLocalStorage = deleteLocalStorage;
window.editSessionStorage = editSessionStorage;
window.deleteSessionStorage = deleteSessionStorage;
