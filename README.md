# YouTube Shorts Blocker

A Chrome extension that hides YouTube Shorts completely from your YouTube experience.

## Installation

1. Go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in the top right corner)
3. Click **Load unpacked**
4. Select the `youtube-shorts-blocker` folder
5. Done. The extension is now active on YouTube

## Usage

Click the extension icon in your Chrome toolbar to open the popup. Toggle the switch to enable or disable Shorts blocking. Changes apply immediately on YouTube pages (you may need to refresh the page to see them take effect).

## What It Does

- **Hides Shorts shelf** on the YouTube home page
- **Removes Shorts from search results** when you search for videos
- **Hides Shorts in recommendations** and the sidebar
- **Removes the Shorts tab** from channel pages
- **Removes "Shorts" from the left navigation menu** completely
- **Redirects /shorts/ URLs** to the YouTube homepage if you navigate directly
- **Provides a toggle** in the popup to turn blocking on/off

The extension works on YouTube in all contexts - your subscriptions feed, notifications, anywhere Shorts appear.

## How It Works

The extension uses a few different approaches to block Shorts:

### CSS Hiding (styles.css)
Most Shorts content is hidden through CSS selectors. When the blocker is enabled, a class called `shorts-blocker-enabled` is added to the `<body>` tag, which activates CSS rules that hide various Shorts containers with `display: none`. This is efficient because it doesn't require DOM manipulation.

The selectors target specific YouTube components:
- `ytd-rich-shelf-renderer[is-shorts]` - the Shorts shelf on home
- `ytd-reel-shelf-renderer` - Shorts carousels
- `ytd-guide-entry-renderer` - sidebar navigation items
- `ytd-reel-video-renderer` - individual Shorts players

This approach catches most Shorts, but since YouTube is a single-page application (SPA) with dynamic content loading, we need additional handling.

### Dynamic Content Detection (content.js)
YouTube loads content dynamically as you scroll or navigate. The content script uses a `MutationObserver` to watch for DOM changes and re-apply the blocker class when the body is modified. This ensures new Shorts that get injected into the page are also hidden.

The script also intercepts the History API (`pushState` and `replaceState`) to catch SPA navigation events, since YouTube doesn't do full page refreshes.

### URL Redirection (background.js + rules.json)
If you try to visit a `/shorts/` URL directly, the extension handles this in two ways:

1. **Declarative Net Request** (rules.json) - Redirects requests at the network level before the page even loads
2. **Content Script fallback** (content.js) - If the network rule doesn't catch it, the content script detects the URL and uses `window.location.replace()` to redirect to the home page

### Storage & Toggle (popup.js + popup.html)
The enabled/disabled state is stored in `chrome.storage.sync`, which means it syncs across your Chrome devices. The popup provides a simple UI to toggle this state. When you change the toggle, the content script listens for storage changes and updates the DOM accordingly.

## File Structure

- **manifest.json** - Extension configuration (Manifest V3)
- **content.js** - Runs on YouTube pages; handles the blocking logic, observers, and redirects
- **background.js** - Service worker; manages the declarative net request rules
- **styles.css** - CSS rules that hide Shorts elements
- **popup.html** - The popup UI (toggle switch)
- **popup.js** - Handles popup interactions and storage sync
- **rules.json** - Declarative net request rules for URL redirection

## Why This Approach

YouTube's structure uses web components (custom HTML elements like `ytd-rich-shelf-renderer`) and dynamically loads content. A simple content script that runs once wouldn't catch all Shorts. By combining:

1. Early CSS injection (`run_at: document_start`) for instant hiding
2. MutationObserver for dynamic content
3. History API interception for SPA navigation
4. Network-level redirection for direct /shorts/ links

...we ensure Shorts are blocked everywhere on YouTube.

The approach is performant because most blocking is done via CSS, not JavaScript DOM traversal. The MutationObserver is debounced implicitly by browser rendering cycles, so it's not constantly firing.

## Notes

- The extension only works on YouTube (`youtube.com` and `www.youtube.com`)
- Your preference is synced to all logged-in Chrome devices
- To see changes, you may need to refresh the YouTube page after toggling
- If YouTube changes their component structure, the CSS selectors might need updating
