# 🔍 Storage Inspector – Where Is My Token?

A powerful Chrome Extension for developers to view, edit, and manage browser storage including **Cookies**, **localStorage**, **sessionStorage**, and **Bearer tokens**.

## ✨ Features

- 🍪 **Cookie Management**: View, edit, delete, and clear cookies
- 💾 **localStorage Viewer**: Full CRUD operations on localStorage
- 📦 **sessionStorage Viewer**: Full CRUD operations on sessionStorage
- 🔑 **Token Detection**: Automatically highlights Bearer tokens and auth-related storage
- 🔍 **Search Functionality**: Quickly find specific keys or values
- 🎨 **Modern UI**: Clean, gradient-based design with smooth animations
- 🔒 **Privacy First**: No external APIs, no tracking, all data stays local
- ⚡ **Manifest V3**: Built with the latest Chrome Extension standards

## 📁 Folder Structure

```
Storage_inspector/
├── manifest.json          # Extension configuration (Manifest V3)
├── popup.html            # Main UI layout
├── popup.js              # UI logic and storage operations
├── contentScript.js      # Injected script for localStorage/sessionStorage access
├── background.js         # Service worker for background tasks
├── styles.css            # Modern, gradient-based styling
├── icons/                # Extension icons (you need to add these)
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md             # This file
```

## 🚀 Installation

### For Development

1. **Clone or download** this repository
2. **Add icons**: Create a `icons` folder and add icon images (16x16, 48x48, 128x128 pixels)
3. Open Chrome and navigate to `chrome://extensions/`
4. Enable **Developer mode** (toggle in top right)
5. Click **Load unpacked**
6. Select the `Storage_inspector` folder
7. The extension is now installed! 🎉

### For Chrome Web Store Publishing

1. Ensure all icons are added
2. Test thoroughly on multiple websites
3. Create a ZIP file of the entire folder
4. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
5. Upload the ZIP file
6. Fill in store listing details
7. Submit for review

## 🎯 Usage

1. **Click the extension icon** in your Chrome toolbar
2. **Select a tab**: Cookies, Local Storage, or Session Storage
3. **View items**: All storage items for the current tab are displayed
4. **Search**: Use the search box to filter by key or value (e.g., "Bearer", "token")
5. **Edit**: Click the ✏️ button to modify values
6. **Delete**: Click the 🗑️ button to remove individual items
7. **Clear All**: Use the "Clear All" button to wipe all items in that storage type

### Token Detection

The extension automatically detects and highlights items that contain:
- Keys with "token" or "bearer" in the name
- Values starting with "Bearer"
- Common authentication patterns

These items get a special 🔑 TOKEN badge and green highlight.

## 🔐 Permissions Explained

- **activeTab**: Access the currently active tab's URL
- **cookies**: Read and modify cookies for the active tab
- **storage**: Access chrome.storage API (for future features)
- **scripting**: Inject content scripts to access localStorage/sessionStorage
- **host_permissions**: Required to access cookies and storage on all websites

## 🛠️ Technical Details

- **Framework**: Vanilla JavaScript (no dependencies)
- **Manifest Version**: V3 (latest standard)
- **Storage Access**: Uses chrome.cookies API and content script injection
- **Security**: No external requests, no data collection, CSP compliant
- **Browser Support**: Chrome, Edge, and other Chromium-based browsers

## 📝 Development Notes

### File Responsibilities

- **manifest.json**: Defines extension metadata, permissions, and entry points
- **popup.html**: Provides the UI structure with tabs and modals
- **popup.js**: Handles all user interactions and storage operations
- **contentScript.js**: Runs in page context to access localStorage/sessionStorage
- **background.js**: Service worker for lifecycle events and context menus
- **styles.css**: Modern styling with gradients, animations, and responsive design

### Adding New Features

1. Update `manifest.json` if new permissions are needed
2. Add UI elements in `popup.html`
3. Implement logic in `popup.js`
4. Update styles in `styles.css`
5. Test on multiple websites

## 🐛 Troubleshooting

**Extension doesn't show storage:**
- Make sure you're on a website (not chrome:// pages)
- Check if the site has any storage items
- Try refreshing the extension

**Can't edit cookies:**
- Some cookies are HttpOnly and can't be modified via JavaScript
- Secure cookies require HTTPS

**Content script errors:**
- Some sites have strict CSP that may block content scripts
- Try reloading the page

## 📄 License

This project is open source and available for personal and commercial use.

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest features
- Submit pull requests

## 📧 Support

For issues or questions, please create an issue in the repository.

---

**Made with ❤️ for developers who need to inspect storage quickly and efficiently.**
