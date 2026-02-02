# 🚀 Quick Installation Guide

## Install the Extension in Chrome

### Step 1: Open Chrome Extensions Page
1. Open Google Chrome
2. Type `chrome://extensions/` in the address bar and press Enter
3. OR click the three dots menu → More Tools → Extensions

### Step 2: Enable Developer Mode
1. Look for the **Developer mode** toggle in the top-right corner
2. Click to enable it (it should turn blue/on)

### Step 3: Load the Extension
1. Click the **Load unpacked** button (appears after enabling Developer mode)
2. Navigate to the `C:\Storage_inspector` folder
3. Select the folder and click **Select Folder**

### Step 4: Verify Installation
1. You should see "Storage Inspector – Where Is My Token?" in your extensions list
2. The extension icon should appear in your Chrome toolbar
3. If you don't see it, click the puzzle piece icon and pin it

## 🎯 How to Use

1. **Navigate to any website** (e.g., https://example.com)
2. **Click the extension icon** in your toolbar
3. **Browse storage**:
   - 🍪 **Cookies Tab**: View all cookies for the current site
   - 💾 **Local Storage Tab**: View localStorage items
   - 📦 **Session Storage Tab**: View sessionStorage items

4. **Search for tokens**:
   - Type "Bearer" or "token" in the search box
   - Items containing these keywords will be highlighted with a 🔑 TOKEN badge

5. **Manage storage**:
   - ✏️ **Edit**: Click the edit button to modify values
   - 🗑️ **Delete**: Remove individual items
   - 🔄 **Refresh**: Reload the current storage view
   - 🗑️ **Clear All**: Remove all items of that type

## 🔍 Finding Bearer Tokens

Bearer tokens are automatically detected if:
- The key contains "token" or "bearer"
- The value starts with "Bearer"
- Common auth patterns are found

These items get a special green highlight and 🔑 badge.

## ⚠️ Troubleshooting

**Extension doesn't appear:**
- Make sure Developer mode is enabled
- Try reloading the extension (click the refresh icon)

**No storage items shown:**
- Make sure you're on a regular website (not chrome:// pages)
- Try refreshing the page
- Check if the site actually uses cookies/storage

**Can't edit some cookies:**
- HttpOnly cookies cannot be edited via JavaScript
- Secure cookies require HTTPS sites

## 📝 Notes

- ✅ All data stays local - no external requests
- ✅ No tracking or analytics
- ✅ Works only on the active tab
- ✅ Minimal permissions required

---

**Need help?** Check the README.md for detailed documentation.
