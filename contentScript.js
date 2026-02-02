/**
 * Content Script for Storage Inspector
 * This script runs in the context of web pages to access localStorage and sessionStorage
 * It communicates with the popup via chrome.runtime messaging
 */

// Listen for messages from popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    try {
        if (request.action === 'getLocalStorage') {
            const items = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                items.push({
                    key: key,
                    value: localStorage.getItem(key)
                });
            }
            sendResponse({ success: true, data: items });
        }

        else if (request.action === 'getSessionStorage') {
            const items = [];
            for (let i = 0; i < sessionStorage.length; i++) {
                const key = sessionStorage.key(i);
                items.push({
                    key: key,
                    value: sessionStorage.getItem(key)
                });
            }
            sendResponse({ success: true, data: items });
        }

        else if (request.action === 'setLocalStorage') {
            localStorage.setItem(request.key, request.value);
            sendResponse({ success: true });
        }

        else if (request.action === 'setSessionStorage') {
            sessionStorage.setItem(request.key, request.value);
            sendResponse({ success: true });
        }

        else if (request.action === 'removeLocalStorage') {
            localStorage.removeItem(request.key);
            sendResponse({ success: true });
        }

        else if (request.action === 'removeSessionStorage') {
            sessionStorage.removeItem(request.key);
            sendResponse({ success: true });
        }

        else if (request.action === 'clearLocalStorage') {
            localStorage.clear();
            sendResponse({ success: true });
        }

        else if (request.action === 'clearSessionStorage') {
            sessionStorage.clear();
            sendResponse({ success: true });
        }
    } catch (error) {
        sendResponse({ success: false, error: error.message });
    }

    return true; // Keep the message channel open for async response
});

// Log that content script is loaded (for debugging)
console.log('Storage Inspector content script loaded');
