/**
 * ============================================
 * YouTube Shorts Blocker - Popup Script
 * ============================================
 * 
 * This script handles the popup UI functionality:
 * 1. Loading the current enabled/disabled state
 * 2. Handling toggle switch changes
 * 3. Updating the UI to reflect current state
 */

(function() {
  'use strict';

  // ============================================
  // CONFIGURATION
  // ============================================
  
  // Storage key for the enabled state (must match other files)
  const STORAGE_KEY = 'shortsBlockerEnabled';

  // ============================================
  // DOM ELEMENTS
  // ============================================
  
  const toggleCheckbox = document.getElementById('toggle');
  const statusElement = document.getElementById('status');

  // ============================================
  // UI UPDATE FUNCTIONS
  // ============================================
  
  /**
   * Update the status message based on enabled state
   * @param {boolean} enabled - Whether blocking is enabled
   */
  function updateStatus(enabled) {
    if (enabled) {
      statusElement.textContent = '🚫 Shorts are being blocked';
      statusElement.className = 'status enabled';
    } else {
      statusElement.textContent = '✓ Shorts are visible';
      statusElement.className = 'status disabled';
    }
  }

  // ============================================
  // STATE MANAGEMENT
  // ============================================
  
  /**
   * Load the current state from storage and update UI
   */
  async function loadState() {
    try {
      const result = await chrome.storage.sync.get(STORAGE_KEY);
      // Default to enabled if not set
      const enabled = result[STORAGE_KEY] !== false;
      
      // Update checkbox and status
      toggleCheckbox.checked = enabled;
      updateStatus(enabled);
    } catch (error) {
      console.error('[Shorts Blocker] Error loading state:', error);
      // Default to enabled on error
      toggleCheckbox.checked = true;
      updateStatus(true);
    }
  }

  /**
   * Save the new state to storage
   * @param {boolean} enabled - Whether blocking should be enabled
   */
  async function saveState(enabled) {
    try {
      await chrome.storage.sync.set({ [STORAGE_KEY]: enabled });
      updateStatus(enabled);
      console.log('[Shorts Blocker] State saved:', enabled);
    } catch (error) {
      console.error('[Shorts Blocker] Error saving state:', error);
    }
  }

  // ============================================
  // EVENT LISTENERS
  // ============================================
  
  /**
   * Handle toggle switch changes
   */
  toggleCheckbox.addEventListener('change', (event) => {
    const enabled = event.target.checked;
    saveState(enabled);
  });

  // ============================================
  // INITIALIZATION
  // ============================================
  
  // Load state when popup opens
  loadState();

})();
