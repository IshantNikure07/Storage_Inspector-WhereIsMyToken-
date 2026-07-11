# 🔍 Storage Inspector – Where Is My Token?

A powerful Chrome Extension for developers to view, edit, and manage browser storage including **Cookies**, **localStorage**, **sessionStorage**, and **Bearer tokens**.

## ✨ Features

- 🍪 **Cookie Management**: View, edit, delete, and clear cookies
- 💾 **localStorage Viewer**: Full CRUD operations on localStorage
- 📦 **sessionStorage Viewer**: Full CRUD operations on sessionStorage
- 🔑 **Token Detection**: Automatically highlights Bearer tokens and auth-related storage
- 🔍 **Search Functionality**: Quickly find specific keys or values
- 🎯 **Inspect Element**: Hover over page elements to see their box model (margin, border, padding, content)
- 🎨 **Modern UI**: Clean, gradient-based design with smooth animations
- 🔒 **Privacy First**: No external APIs, no tracking, all data stays local
- ⚡ **Manifest V3**: Built with the latest Chrome Extension standards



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

### Inspect Element

1. Click the **🔍 Inspect** tab (icon-only tab on the right)
2. Click **"Start Inspecting"** button
3. Hover over any element on the webpage
4. See the **box model visualization** with:
   - **Margin** (orange) - Outer spacing
   - **Border** (yellow) - Element border
   - **Padding** (green) - Inner spacing
   - **Content** (blue) - Actual content area
5. View exact pixel values for each side (top, right, bottom, left)
6. See element details (tag name, class, ID)
7. Click **"Stop Inspecting"** when done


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



### Adding New Features

1. Update `manifest.json` if new permissions are needed
2. Add UI elements in `popup.html`
3. Implement logic in `popup.js`
4. Update styles in `styles.css`
5. Test on multiple websites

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
