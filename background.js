/**
 * ============================================
 * YouTube Shorts Blocker - Background Service Worker
 * ============================================
 * 
 * This service worker handles:
 * 1. Managing declarativeNetRequest rules for URL redirection
 * 2. Enabling/disabling the redirect rule based on user preference
 * 
 * The declarativeNetRequest API is used for efficient URL blocking
 * that works even before the page loads.
 */

// ============================================
// CONFIGURATION
// ============================================

// Storage key for the enabled state (must match content.js)
const STORAGE_KEY = 'shortsBlockerEnabled';

// Rule ID for the Shorts redirect rule
const REDIRECT_RULE_ID = 1;

// ============================================
// RULE MANAGEMENT
// ============================================

/**
 * Update the declarativeNetRequest rules based on enabled state
 * @param {boolean} enabled - Whether blocking should be enabled
 */
async function updateRedirectRule(enabled) {
  try {
    if (enabled) {
      // Add the redirect rule
      await chrome.declarativeNetRequest.updateDynamicRules({
        addRules: [{
          id: REDIRECT_RULE_ID,
          priority: 1,
          action: {
            type: 'redirect',
            redirect: {
              url: 'https://www.youtube.com/'
            }
          },
          condition: {
            // Match any /shorts/ URL on YouTube
            regexFilter: '^https?://(?:www\\.)?youtube\\.com/shorts/.*',
            resourceTypes: ['main_frame']
          }
        }],
        removeRuleIds: [REDIRECT_RULE_ID]
      });
      console.log('[Shorts Blocker] Redirect rule enabled');
    } else {
      // Remove the redirect rule
      await chrome.declarativeNetRequest.updateDynamicRules({
        removeRuleIds: [REDIRECT_RULE_ID]
      });
      console.log('[Shorts Blocker] Redirect rule disabled');
    }
  } catch (error) {
    console.error('[Shorts Blocker] Error updating rules:', error);
  }
}

// ============================================
// EVENT LISTENERS
// ============================================

/**
 * Handle extension installation or update
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[Shorts Blocker] Extension installed/updated:', details.reason);
  
  // Set default state to enabled on first install
  if (details.reason === 'install') {
    await chrome.storage.sync.set({ [STORAGE_KEY]: true });
  }
  
  // Get current state and update rules
  const result = await chrome.storage.sync.get(STORAGE_KEY);
  const enabled = result[STORAGE_KEY] !== false;
  await updateRedirectRule(enabled);
});

/**
 * Listen for storage changes to update rules
 */
chrome.storage.onChanged.addListener(async (changes, namespace) => {
  if (namespace === 'sync' && changes[STORAGE_KEY]) {
    const enabled = changes[STORAGE_KEY].newValue !== false;
    await updateRedirectRule(enabled);
  }
});

/**
 * Handle extension startup (browser restart)
 */
chrome.runtime.onStartup.addListener(async () => {
  console.log('[Shorts Blocker] Extension started');
  
  // Get current state and ensure rules are set
  const result = await chrome.storage.sync.get(STORAGE_KEY);
  const enabled = result[STORAGE_KEY] !== false;
  await updateRedirectRule(enabled);
});
