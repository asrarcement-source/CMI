/*
 * storage.js
 *
 * Simple wrapper around localStorage operations. This module exposes
 * helper functions to persist and retrieve JSON-serializable data and
 * facilitates downloading JSON files. It is intentionally lightweight
 * and does not impose structure on the stored data; higher-level modules
 * should define keys and handle validation.
 */

(() => {
  const Storage = {};

  /**
   * Retrieve a value from localStorage and parse it as JSON.
   * @param {string} key
   * @returns {any|null}
   */
  function getJSON(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      console.warn('Error parsing localStorage key:', key, err);
      return null;
    }
  }

  /**
   * Stringify and store a value in localStorage.
   * @param {string} key
   * @param {any} value
   */
  function setJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      console.warn('Error saving to localStorage key:', key, err);
    }
  }

  /**
   * Remove an item from localStorage.
   * @param {string} key
   */
  function remove(key) {
    localStorage.removeItem(key);
  }

  /**
   * Download a JSON object as a file (client-side) by creating a blob and a temporary link.
   * @param {Object} jsonObject
   * @param {string} filename
   */
  function downloadJSON(jsonObject, filename) {
    const dataStr = JSON.stringify(jsonObject, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }

  // Expose API
  Storage.getJSON = getJSON;
  Storage.setJSON = setJSON;
  Storage.remove = remove;
  Storage.downloadJSON = downloadJSON;

  window.Storage = Storage;
})();