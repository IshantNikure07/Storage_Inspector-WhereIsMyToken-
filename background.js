/**
 * Background Service Worker for Storage Inspector
 * Manifest V3 requires a service worker instead of a background page
 * This handles extension lifecycle events and background tasks
 */

// Extension installation/update handler
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('Storage Inspector installed successfully!');

        // Open welcome page or show notification (optional)
        // chrome.tabs.create({ url: 'welcome.html' });
    } else if (details.reason === 'update') {
        console.log('Storage Inspector updated to version', chrome.runtime.getManifest().version);
    }
});

// Handle messages from popup or content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    // Add any background processing logic here if needed
    // For now, this extension primarily uses direct API calls from popup

    if (request.action === 'ping') {
        sendResponse({ status: 'alive' });
    }

    return true; // Keep message channel open
});

// Optional: Add context menu items for quick access
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'inspectStorage',
        title: 'Inspect Storage',
        contexts: ['page']
    });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'inspectStorage') {
        // Open the popup programmatically
        chrome.action.openPopup();
    }
});

// Log service worker activation
console.log('Storage Inspector service worker activated');
