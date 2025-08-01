import { useCallback, useEffect, useRef } from 'react';

/**
 * Custom hook for handling keyboard shortcuts
 * @param {string|Array<string>} keys - The key or keys to listen for (e.g., 'Escape', ['Control', 's'])
 * @param {Function} callback - The function to call when the shortcut is pressed
 * @param {Object} options - Configuration options
 * @param {boolean} options.ctrlKey - Whether the Control key must be pressed
 * @param {boolean} options.shiftKey - Whether the Shift key must be pressed
 * @param {boolean} options.altKey - Whether the Alt/Option key must be pressed
 * @param {boolean} options.metaKey - Whether the Meta/Command key must be pressed
 * @param {boolean} options.preventDefault - Whether to prevent default behavior (default: true)
 * @param {boolean} options.enabled - Whether the shortcut is enabled (default: true)
 * @param {HTMLElement|Window} options.target - The target element to listen on (default: window)
 */
const useKeyboardShortcut = (
  keys,
  callback,
  {
    ctrlKey = false,
    shiftKey = false,
    altKey = false,
    metaKey = false,
    preventDefault = true,
    enabled = true,
    target = typeof window !== 'undefined' ? window : null,
  } = {}
) => {
  const callbackRef = useRef(callback);
  const keysArray = Array.isArray(keys) ? keys : [keys];
  
  // Update callback ref if callback changes
  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  // Handle keydown event
  const handleKeyDown = useCallback(
    (event) => {
      // Check if the shortcut is enabled
      if (!enabled) return;
      
      // Check modifier keys
      if (
        event.ctrlKey !== ctrlKey ||
        event.shiftKey !== shiftKey ||
        event.altKey !== altKey ||
        event.metaKey !== metaKey
      ) {
        return;
      }

      // Check if the pressed key matches any of the specified keys
      const keyPressed = event.key;
      const isKeyMatch = keysArray.some(
        (key) => key.toLowerCase() === keyPressed.toLowerCase()
      );

      if (isKeyMatch) {
        if (preventDefault) {
          event.preventDefault();
          event.stopPropagation();
        }
        callbackRef.current(event);
      }
    },
    [keysArray, ctrlKey, shiftKey, altKey, metaKey, preventDefault, enabled]
  );

  // Set up event listener
  useEffect(() => {
    if (!target || !enabled) return;

    target.addEventListener('keydown', handleKeyDown);
    
    return () => {
      target.removeEventListener('keydown', handleKeyDown);
    };
  }, [target, handleKeyDown, enabled]);
};

export default useKeyboardShortcut;

// Common keyboard shortcuts for reference
export const KEYBOARD_SHORTCUTS = {
  // Navigation
  ESCAPE: 'Escape',
  ENTER: 'Enter',
  SPACE: ' ',
  TAB: 'Tab',
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  
  // Modifiers
  CONTROL: 'Control',
  SHIFT: 'Shift',
  ALT: 'Alt',
  META: 'Meta',
  
  // Common application shortcuts
  SAVE: ['Control', 's'],
  SAVE_MAC: ['Meta', 's'],
  COPY: ['Control', 'c'],
  COPY_MAC: ['Meta', 'c'],
  PASTE: ['Control', 'v'],
  PASTE_MAC: ['Meta', 'v'],
  CUT: ['Control', 'x'],
  CUT_MAC: ['Meta', 'x'],
  SELECT_ALL: ['Control', 'a'],
  SELECT_ALL_MAC: ['Meta', 'a'],
  UNDO: ['Control', 'z'],
  UNDO_MAC: ['Meta', 'z'],
  REDO: ['Control', 'y'],
  REDO_MAC: ['Meta', 'Shift', 'z'],
  FIND: ['Control', 'f'],
  FIND_MAC: ['Meta', 'f'],
  REFRESH: ['Control', 'r'],
  REFRESH_MAC: ['Meta', 'r'],
  NEW_TAB: ['Control', 't'],
  NEW_TAB_MAC: ['Meta', 't'],
  CLOSE_TAB: ['Control', 'w'],
  CLOSE_TAB_MAC: ['Meta', 'w'],
  
  // Application-specific shortcuts
  NEW_EMAIL: ['Control', 'n'],
  NEW_EMAIL_MAC: ['Meta', 'n'],
  REPLY: 'r',
  REPLY_ALL: ['Shift', 'r'],
  FORWARD: 'f',
  DELETE: ['Delete'],
  ARCHIVE: 'e',
  MARK_AS_READ: ['Shift', 'i'],
  MARK_AS_UNREAD: ['Shift', 'u'],
  SEARCH: '/',
  COMPOSE: 'c',
  NEXT_MESSAGE: 'j',
  PREVIOUS_MESSAGE: 'k',
  GO_TO_INBOX: 'g i',
  GO_TO_SENT: 'g t',
  GO_TO_DRAFTS: 'g d',
  GO_TO_TRASH: 'g b',
};

// Helper function to create platform-aware shortcuts
const isMac = typeof window !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.platform);

export const getShortcut = (shortcut) => {
  if (typeof shortcut === 'string') return shortcut;
  
  if (isMac) {
    return shortcut.MAC || shortcut.WIN || shortcut;
  }
  
  return shortcut.WIN || shortcut.MAC || shortcut;
};

// Example usage:
/*
// Single key
useKeyboardShortcut('Escape', () => {
  console.log('Escape pressed');
});

// Key combination (Ctrl+S or Cmd+S)
useKeyboardShortcut(
  isMac ? KEYBOARD_SHORTCUTS.SAVE_MAC : KEYBOARD_SHORTCUTS.SAVE,
  (event) => {
    event.preventDefault();
    handleSave();
  },
  { preventDefault: true }
);
*/
