/**
 * ============================================
 * YouTube Shorts Blocker - Content Script
 * ============================================
 * 
 * This script runs on every YouTube page and handles:
 * 1. Adding/removing the blocking class based on user preference
 * 2. Using MutationObserver to catch dynamically loaded Shorts
 * 3. Redirecting /shorts/ URLs to the homepage
 * 
 * The script works in conjunction with styles.css which does
 * the actual hiding via CSS selectors.
 */

(function() {
  'use strict';

  // ============================================
  // CONFIGURATION
  // ============================================
  
  // The CSS class that enables Shorts blocking (used by styles.css)
  const BLOCKER_CLASS = 'shorts-blocker-enabled';
  
  // Storage key for the enabled state
  const STORAGE_KEY = 'shortsBlockerEnabled';
  
  // URL pattern for Shorts pages
  const SHORTS_URL_PATTERN = /youtube\.com\/shorts\//;

  // ============================================
  // STATE MANAGEMENT
  // ============================================
  
  /**
   * Check if the blocker is currently enabled
   * @returns {Promise<boolean>} Whether blocking is enabled
   */
  async function isBlockerEnabled() {
    try {
      const result = await chrome.storage.sync.get(STORAGE_KEY);
      // Default to enabled if not set
      return result[STORAGE_KEY] !== false;
    } catch (error) {
      console.error('[Shorts Blocker] Error reading storage:', error);
      return true; // Default to enabled on error
    }
  }

  /**
   * Apply or remove the blocker class based on enabled state
   * @param {boolean} enabled - Whether to enable blocking
   */
  function applyBlockerState(enabled) {
    if (enabled) {
      document.documentElement.classList.add(BLOCKER_CLASS);
      document.body?.classList.add(BLOCKER_CLASS);
    } else {
      document.documentElement.classList.remove(BLOCKER_CLASS);
      document.body?.classList.remove(BLOCKER_CLASS);
    }
  }

  // ============================================
  // URL REDIRECT HANDLING
  // ============================================
  
  /**
   * Check if current page is a Shorts page and redirect if needed
   * This handles client-side navigation that bypasses declarativeNetRequest
   */
  async function handleShortsRedirect() {
    const enabled = await isBlockerEnabled();
    
    if (enabled && SHORTS_URL_PATTERN.test(window.location.href)) {
      // Redirect to YouTube homepage
      window.location.replace('https://www.youtube.com/');
    }
  }

  // ============================================
  // MUTATION OBSERVER
  // ============================================
  
  /**
   * Set up a MutationObserver to handle dynamically loaded content
   * YouTube is a Single Page Application (SPA), so content loads dynamically
   */
  function setupMutationObserver() {
    // Observer callback - re-apply blocker class when body changes
    const observer = new MutationObserver(async (mutations) => {
      const enabled = await isBlockerEnabled();
      
      // Ensure body has the blocker class (it might get removed during navigation)
      if (enabled && document.body && !document.body.classList.contains(BLOCKER_CLASS)) {
        document.body.classList.add(BLOCKER_CLASS);
      }
      
      // Check for Shorts URL navigation (SPA navigation)
      handleShortsRedirect();
    });

    // Start observing once body is available
    function startObserving() {
      if (document.body) {
        observer.observe(document.body, {
          childList: true,
          subtree: true
        });
      } else {
        // Body not ready yet, wait for it
        requestAnimationFrame(startObserving);
      }
    }

    startObserving();
  }

  // ============================================
  // HISTORY API INTERCEPTION
  // ============================================
  
  /**
   * Intercept History API calls to catch SPA navigation
   * YouTube uses pushState/replaceState for navigation
   */
  function interceptHistoryAPI() {
    // Store original methods
    const originalPushState = history.pushState;
    const originalReplaceState = history.replaceState;

    // Override pushState
    history.pushState = function(...args) {
      originalPushState.apply(this, args);
      handleShortsRedirect();
    };

    // Override replaceState
    history.replaceState = function(...args) {
      originalReplaceState.apply(this, args);
      handleShortsRedirect();
    };

    // Listen for popstate (back/forward navigation)
    window.addEventListener('popstate', handleShortsRedirect);
  }

  // ============================================
  // STORAGE CHANGE LISTENER
  // ============================================
  
  /**
   * Listen for changes to the blocker state from the popup
   */
  function setupStorageListener() {
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'sync' && changes[STORAGE_KEY]) {
        const enabled = changes[STORAGE_KEY].newValue !== false;
        applyBlockerState(enabled);
        
        // If just enabled, check if we need to redirect
        if (enabled) {
          handleShortsRedirect();
        }
      }
    });
  }

  // ============================================
  // INITIALIZATION
  // ============================================
  
  /**
   * Initialize the content script
   */
  async function init() {
    // Get initial state and apply it immediately
    const enabled = await isBlockerEnabled();
    
    // Apply to html element immediately (before body exists)
    applyBlockerState(enabled);
    
    // Wait for body to be available
    if (document.body) {
      applyBlockerState(enabled);
    } else {
      // Apply again once body is available
      document.addEventListener('DOMContentLoaded', () => {
        applyBlockerState(enabled);
      });
    }

    // Set up observers and listeners
    setupMutationObserver();
    interceptHistoryAPI();
    setupStorageListener();
    
    // Handle initial Shorts URL redirect
    handleShortsRedirect();

    console.log('[Shorts Blocker] Initialized, blocking:', enabled);
  }

  // Start the extension
  init();

})();
